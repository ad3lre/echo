import { API_BASE } from '@/config';
import {
  authTryCookieRefresh,
  echoAuthDebugLog,
  getLastCookieRefreshOutcome,
} from '@/api/authClient';
import {
  captureAuthStateGeneration,
  finalizeAuthSession401,
} from '@/api/authSessionBridge';
import { useAuthSessionStore } from '@/features/auth/authSession';
import { assertEchoApiAllowed } from '@/echoMode';
import { echoCsrfHeaders } from '@/features/layout/ids/echoCsrf';
import type { ApiErrorBody } from '@shared/types/api';
import {
  translateApiErrorBody,
  translateApiErrorToken,
} from '@/i18n/apiErrors';
import { echoT } from '@/i18n';
import {
  isBugHunterRecordingEnabled,
  pushBugHunterEntry,
} from '@/observability/bugHunterTrace';
import {
  emitDiagnostic,
  newSpanId,
  newTraceId,
} from '@/observability/sessionDiagnostics';

const ECHO = `${API_BASE.replace(/\/$/, '')}/api/v1/echo`;

const ECHO_FETCH_MAX_CONCURRENT = 8;
let echoFetchInFlight = 0;
const echoFetchWaitQueue: Array<() => void> = [];

export class EchoApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiErrorBody,
  ) {
    const serverMessage = body.message?.trim();
    let baseMessage =
      serverMessage &&
      (body.code === 'RATE_LIMITED' || body.code === 'SERVER_BUSY')
        ? serverMessage
        : translateApiErrorBody(body);
    const placeholderCode = body.code === 'UNKNOWN' || !body.code;
    if (
      placeholderCode &&
      !body.message?.trim() &&
      baseMessage === echoT('errors.api.unknown') &&
      status > 0
    ) {
      baseMessage =
        status >= 500
          ? echoT('errors.api.serverUnavailable')
          : echoT('errors.api.requestFailed');
    }
    const msg = translateApiErrorToken(body.detail) ?? baseMessage;
    super(msg);
    this.name = 'EchoApiError';
  }
}

function monotonicNowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

const ECHO_FETCH_DEFAULT_TIMEOUT_MS = 30_000;

function acquireEchoFetchSlot(signal?: AbortSignal | null): Promise<{
  waitMs: number;
  queueDepthAtEnqueue: number;
}> {
  if (signal?.aborted) {
    return Promise.reject(
      signal.reason ?? new DOMException('Aborted', 'AbortError'),
    );
  }
  if (echoFetchInFlight < ECHO_FETCH_MAX_CONCURRENT) {
    echoFetchInFlight += 1;
    return Promise.resolve({ waitMs: 0, queueDepthAtEnqueue: 0 });
  }
  const queuedAtMs = monotonicNowMs();
  const queueDepthAtEnqueue = echoFetchWaitQueue.length + 1;
  return new Promise<{ waitMs: number; queueDepthAtEnqueue: number }>(
    (resolve, reject) => {
      const waiter = () => {
        if (signal) signal.removeEventListener('abort', onAbort);
        echoFetchInFlight += 1;
        resolve({
          waitMs: Math.max(0, Math.round(monotonicNowMs() - queuedAtMs)),
          queueDepthAtEnqueue,
        });
      };
      const onAbort = () => {
        const idx = echoFetchWaitQueue.indexOf(waiter);
        if (idx >= 0) echoFetchWaitQueue.splice(idx, 1);
        reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
      };
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
      echoFetchWaitQueue.push(waiter);
    },
  );
}

function releaseEchoFetchSlot(): void {
  echoFetchInFlight -= 1;
  const next = echoFetchWaitQueue.shift();
  if (next) next();
}

const ECHO_FETCH_429_MAX_RETRIES = 3;

function parseRetryAfterMs(
  headerVal: string | null,
  attemptIndex: number,
): number {
  if (!headerVal) return Math.min(1000 * 2 ** attemptIndex, 10_000);
  const n = Number(headerVal.trim());
  if (Number.isFinite(n) && n >= 0) return Math.min(n * 1000, 30_000);
  const httpDate = Date.parse(headerVal);
  if (Number.isFinite(httpDate))
    return Math.min(Math.max(0, httpDate - Date.now()), 30_000);
  return Math.min(1000 * 2 ** attemptIndex, 10_000);
}

function echoMutatingMethod(method: string | undefined): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(
    (method ?? 'GET').toUpperCase(),
  );
}

/** Trim whitespace on ids in Echo REST paths/query (parity with backend `trimEchoPathParam`). */
export function trimEchoPathSegment(raw: string): string {
  return raw.trim();
}

function normalizeHeadersToRecord(raw?: HeadersInit): Record<string, string> {
  if (!raw) return {};
  if (typeof Headers !== 'undefined' && raw instanceof Headers) {
    const out: Record<string, string> = {};
    raw.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }
  if (Array.isArray(raw)) {
    const out: Record<string, string> = {};
    for (const pair of raw) {
      if (Array.isArray(pair) && pair.length >= 2) {
        out[String(pair[0])] = String(pair[1]);
      }
    }
    return out;
  }
  return { ...(raw as Record<string, string>) };
}

function getHeaderCaseInsensitive(
  headers: Record<string, string>,
  name: string,
): string | undefined {
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return undefined;
}

function isNonJsonBody(body: unknown): boolean {
  if (!body) return false;
  if (typeof FormData !== 'undefined' && body instanceof FormData) return true;
  if (typeof Blob !== 'undefined' && body instanceof Blob) return true;
  if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams)
    return true;
  if (typeof ArrayBuffer !== 'undefined' && body instanceof ArrayBuffer)
    return true;
  return ArrayBuffer.isView(body);
}

/** Cookie session auth; `_token` kept for call-site compatibility but ignored (BFF cookies). */
export async function echoFetch<T>(
  _token: string | null | undefined,
  path: string,
  init?: RequestInit,
): Promise<T> {
  assertEchoApiAllowed();
  const authSession = useAuthSessionStore();
  const authGenAtStart = captureAuthStateGeneration();
  const method = (init?.method ?? 'GET').toUpperCase();
  const csrf = echoMutatingMethod(method) ? echoCsrfHeaders() : {};
  const headers: Record<string, string> = {
    ...csrf,
    ...normalizeHeadersToRecord(init?.headers),
  };
  const traceId =
    getHeaderCaseInsensitive(headers, 'x-diag-trace-id') ?? newTraceId();
  const spanId = newSpanId();
  headers['x-diag-trace-id'] = traceId;
  headers['x-diag-span-id'] = spanId;
  if (
    init?.body &&
    !isNonJsonBody(init.body) &&
    !getHeaderCaseInsensitive(headers, 'content-type')
  ) {
    headers['Content-Type'] = 'application/json';
  }

  const slot = await acquireEchoFetchSlot(init?.signal);
  const t0 = monotonicNowMs();
  emitDiagnostic({
    level: 'info',
    domain: 'api',
    event: 'echo_fetch',
    stage: 'start',
    traceId,
    spanId,
    context: {
      method,
      path,
      queueWaitMs: slot.waitMs,
      queueDepthAtEnqueue: slot.queueDepthAtEnqueue,
      maxConcurrent: ECHO_FETCH_MAX_CONCURRENT,
    },
  });
  if (slot.waitMs > 0) {
    emitDiagnostic({
      level: 'info',
      domain: 'perf',
      event: 'echo_fetch_slot_wait',
      stage: 'success',
      traceId,
      spanId,
      durationMs: slot.waitMs,
      context: {
        method,
        path,
        queueWaitMs: slot.waitMs,
        queueDepthAtEnqueue: slot.queueDepthAtEnqueue,
        maxConcurrent: ECHO_FETCH_MAX_CONCURRENT,
      },
    });
  }
  try {
    let didHttpTraceLog = false;
    try {
      let res: Response | undefined;
      let refreshOutcomeStatus:
        | 'refreshed'
        | 'invalid'
        | 'transient_error'
        | null = null;
      const canRetry429 =
        !echoMutatingMethod(method) ||
        method === 'PUT' ||
        Boolean(getHeaderCaseInsensitive(headers, 'idempotency-key')) ||
        Boolean(getHeaderCaseInsensitive(headers, 'x-idempotency-key'));
      const max429Retries = canRetry429 ? ECHO_FETCH_429_MAX_RETRIES : 0;
      for (let attempt = 0; attempt <= max429Retries; attempt++) {
        let innerAttempt = 0;
        while (innerAttempt < 2) {
          const timeoutSignal =
            typeof AbortSignal !== 'undefined' &&
            typeof AbortSignal.timeout === 'function'
              ? AbortSignal.timeout(ECHO_FETCH_DEFAULT_TIMEOUT_MS)
              : undefined;
          const fetchSignal =
            init?.signal &&
            timeoutSignal &&
            typeof AbortSignal.any === 'function'
              ? AbortSignal.any([init.signal, timeoutSignal])
              : (init?.signal ?? timeoutSignal);
          res = await fetch(`${ECHO}${path}`, {
            ...init,
            ...(fetchSignal ? { signal: fetchSignal } : {}),
            credentials: 'include',
            headers: { ...headers },
          });
          if (res.status === 401 && innerAttempt === 0) {
            const u = await authTryCookieRefresh();
            refreshOutcomeStatus = u
              ? 'refreshed'
              : getLastCookieRefreshOutcome();
            if (u) {
              authSession.applyRestoredProfile(u);
              /* `authTryCookieRefresh` rotates the CSRF cookie + memory token (see `applyEchoCsrfFromAuthJson`).
               * Reusing the pre-refresh `headers` would send the stale `X-CSRF-Token`, causing the
               * retry to fail with `CSRF_REQUIRED`. Re-derive the CSRF header for mutating methods. */
              if (echoMutatingMethod(method)) {
                const fresh = echoCsrfHeaders();
                for (const k of Object.keys(headers)) {
                  if (k.toLowerCase() === 'x-csrf-token') delete headers[k];
                }
                Object.assign(headers, fresh);
              }
              innerAttempt += 1;
              continue;
            }
          }
          break;
        }
        if (!res) throw new Error('Echo request failed');
        if (res.status === 429 && attempt < max429Retries) {
          const waitMs = parseRetryAfterMs(
            res.headers.get('Retry-After'),
            attempt,
          );
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        break;
      }
      if (!res) throw new Error('Echo request failed');

      const text = await res.text();
      const trimmedBody = text.trim();
      let data: Record<string, unknown> = {};
      if (trimmedBody) {
        try {
          data = JSON.parse(text) as Record<string, unknown>;
        } catch {
          if (res.ok) {
            throw new Error(
              'Echo API returned a non-JSON response (check network, CDN, or proxy).',
            );
          }
          data = {};
        }
      }
      const ms = Math.round(monotonicNowMs() - t0);
      if (isBugHunterRecordingEnabled()) {
        const errHint =
          res.ok || typeof data.message !== 'string'
            ? undefined
            : data.message.slice(0, 320);
        pushBugHunterEntry({
          kind: 'http',
          event: 'echoFetch',
          meta: {
            method,
            path,
            status: res.status,
            ms,
            ok: res.ok,
            ...(errHint ? { err: errHint } : {}),
          },
        });
        didHttpTraceLog = true;
      }
      emitDiagnostic({
        level: res.ok ? 'info' : res.status >= 500 ? 'error' : 'warn',
        domain: 'api',
        event: 'echo_fetch',
        stage: res.ok ? 'success' : 'fail',
        traceId,
        spanId,
        status: String(res.status),
        durationMs: ms,
        context: {
          method,
          path,
          statusCode: res.status,
          ok: res.ok,
          queueWaitMs: slot.waitMs,
          queueDepthAtEnqueue: slot.queueDepthAtEnqueue,
          maxConcurrent: ECHO_FETCH_MAX_CONCURRENT,
        },
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          echoAuthDebugLog('echoFetch auth-related failure', {
            method,
            path,
            url: res.url,
            httpStatus: res.status,
            apiCode: typeof data.code === 'string' ? data.code : undefined,
            apiMessage:
              typeof data.message === 'string' ? data.message : undefined,
            apiDetail:
              typeof data.detail === 'string' ? data.detail : undefined,
            hint:
              res.status === 401
                ? 'Cookie session invalid or expired; client may retry after refresh (see auth logs).'
                : 'Often CSRF mismatch (echo_csrf / x-csrf-token) or permission.',
          });
        }
        if (res.status === 401) {
          const invalidated =
            refreshOutcomeStatus === 'transient_error'
              ? false
              : finalizeAuthSession401({
                  authGenAtStart,
                  message:
                    'Your session expired or is no longer valid. Sign in again.',
                });
          if (!invalidated) {
            echoAuthDebugLog(
              'echoFetch: ignored stale or transient 401 after auth rotation/network error',
              { method, path, authGenAtStart, refreshOutcomeStatus },
            );
          }
        }
        throw new EchoApiError(res.status, {
          code: typeof data.code === 'string' ? data.code : 'UNKNOWN',
          message:
            typeof data.message === 'string' ? data.message : res.statusText,
          ...(typeof data.detail === 'string' ? { detail: data.detail } : {}),
        });
      }
      return data as T;
    } catch (e) {
      // HTTP API failures are already emitted above as warn/error diagnostics.
      // Only log unexpected transport/parse failures here — otherwise every
      // handled 4xx (invite 404, permission 403, …) spams the browser console.
      if (e instanceof EchoApiError) {
        throw e;
      }
      const customHeaders = Object.keys(headers).filter(
        (k) =>
          ![
            'content-type',
            'accept',
            'accept-language',
            'content-language',
          ].includes(k.toLowerCase()),
      );
      const contentType =
        typeof headers['Content-Type'] === 'string'
          ? headers['Content-Type']
          : undefined;
      const normalizedContentType = contentType
        ?.toLowerCase()
        .split(';', 1)[0]
        ?.trim();
      const likelyPreflight =
        !['GET', 'HEAD', 'POST'].includes(method) ||
        customHeaders.length > 0 ||
        (method === 'POST' &&
          !!normalizedContentType &&
          ![
            'application/x-www-form-urlencoded',
            'multipart/form-data',
            'text/plain',
          ].includes(normalizedContentType));
      console.error('[echo][api][network]', {
        traceId,
        spanId,
        method,
        path,
        apiBase: API_BASE,
        href: typeof window !== 'undefined' ? window.location.href : undefined,
        origin:
          typeof window !== 'undefined' ? window.location.origin : undefined,
        contentType,
        customHeaders,
        likelyPreflight,
        error: e instanceof Error ? e.message : String(e),
      });
      emitDiagnostic({
        level: 'error',
        domain: 'api',
        event: 'echo_fetch_exception',
        stage: 'fail',
        traceId,
        spanId,
        durationMs: Math.round(
          (typeof performance !== 'undefined'
            ? performance.now()
            : Date.now()) - t0,
        ),
        context: { method, path },
        error: {
          message: e instanceof Error ? e.message : String(e),
        },
      });
      if (isBugHunterRecordingEnabled() && !didHttpTraceLog) {
        const ms = Math.round(
          (typeof performance !== 'undefined'
            ? performance.now()
            : Date.now()) - t0,
        );
        pushBugHunterEntry({
          kind: 'http',
          event: 'echoFetch_exception',
          meta: {
            method,
            path,
            ms,
            err:
              e instanceof Error
                ? e.message.slice(0, 400)
                : String(e).slice(0, 400),
          },
        });
      }
      throw e;
    }
  } finally {
    releaseEchoFetchSlot();
  }
}
