import { sleep } from './util/rateLimitQueue.js';

const GATEWAY_BOT_URL = 'https://discord.com/api/v10/gateway/bot';
const SESSION_LIMIT_RE =
  /not enough sessions remaining[\s\S]*?resets at\s+(\S+)/i;
const MAX_WAIT_MS = 24 * 60 * 60 * 1000;
const WAIT_BUFFER_MS = 5_000;
const MIN_WAIT_MS = 15_000;

export type SessionStartLimit = {
  total: number;
  remaining: number;
  resetAfterMs: number;
  maxConcurrency: number;
};

export function parseSessionLimitResetAt(err: unknown): Date | null {
  const message = err instanceof Error ? err.message : String(err ?? '');
  const match = SESSION_LIMIT_RE.exec(message);
  if (!match?.[1]) return null;
  const resetAt = new Date(match[1].replace(/[.;]+$/, ''));
  return Number.isNaN(resetAt.getTime()) ? null : resetAt;
}

export function isDiscordSessionStartLimitError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err ?? '');
  return /not enough sessions remaining/i.test(message);
}

export async function fetchSessionStartLimit(
  token: string,
): Promise<SessionStartLimit | null> {
  const res = await fetch(GATEWAY_BOT_URL, {
    headers: { Authorization: `Bot ${token}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.warn(
      `[serve] gateway/bot probe failed: HTTP ${res.status} ${res.statusText}`,
    );
    return null;
  }
  const body = (await res.json()) as {
    session_start_limit?: {
      total?: unknown;
      remaining?: unknown;
      reset_after?: unknown;
      max_concurrency?: unknown;
    };
  };
  const limit = body.session_start_limit;
  if (!limit) return null;
  const total = Number(limit.total);
  const remaining = Number(limit.remaining);
  const resetAfterMs = Number(limit.reset_after);
  const maxConcurrency = Number(limit.max_concurrency);
  if (
    !Number.isFinite(total) ||
    !Number.isFinite(remaining) ||
    !Number.isFinite(resetAfterMs)
  ) {
    return null;
  }
  return {
    total,
    remaining,
    resetAfterMs: Math.max(0, resetAfterMs),
    maxConcurrency: Number.isFinite(maxConcurrency) ? maxConcurrency : 1,
  };
}

export async function waitUntilSessionStartsAvailable(opts: {
  token: string;
  shardsNeeded?: number;
  logPrefix?: string;
}): Promise<void> {
  const shardsNeeded = Math.max(1, opts.shardsNeeded ?? 1);
  const logPrefix = opts.logPrefix ?? '[serve]';

  for (;;) {
    const limit = await fetchSessionStartLimit(opts.token);
    if (!limit) return;
    if (limit.remaining >= shardsNeeded) {
      return;
    }
    const waitMs = clampWaitMs(limit.resetAfterMs + WAIT_BUFFER_MS);
    const until = new Date(Date.now() + waitMs).toISOString();
    console.warn(
      `${logPrefix} Discord session start limit exhausted (${limit.remaining}/${limit.total} left for ${shardsNeeded} shard(s)); waiting ${Math.ceil(waitMs / 1000)}s until ~${until} instead of crash-looping`,
    );
    await sleep(waitMs);
  }
}

export async function waitForParsedSessionReset(opts: {
  err: unknown;
  logPrefix?: string;
}): Promise<boolean> {
  const resetAt = parseSessionLimitResetAt(opts.err);
  if (!resetAt) return false;
  const waitMs = clampWaitMs(resetAt.getTime() - Date.now() + WAIT_BUFFER_MS);
  const logPrefix = opts.logPrefix ?? '[serve]';
  console.warn(
    `${logPrefix} Discord refused the gateway connect (session start limit); waiting ${Math.ceil(waitMs / 1000)}s until ${resetAt.toISOString()} instead of exiting`,
  );
  await sleep(waitMs);
  return true;
}

function clampWaitMs(ms: number): number {
  if (!Number.isFinite(ms) || ms < MIN_WAIT_MS) return MIN_WAIT_MS;
  return Math.min(MAX_WAIT_MS, ms);
}
