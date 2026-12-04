import { applyCsrfFromAuthJson, csrfHeaders } from './csrf';
import { authApiRoot, echoApiRoot } from './config';

export class EchoHttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`HTTP ${status}`);
    this.name = 'EchoHttpError';
  }
}

async function parseJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return {};
  }
}

export async function authFetch(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== 'GET' && method !== 'HEAD') {
    for (const [k, v] of Object.entries(csrfHeaders())) headers.set(k, v);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${authApiRoot()}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });
  const data = await parseJson(res);
  applyCsrfFromAuthJson(data);
  if (!res.ok) throw new EchoHttpError(res.status, data);
  return data;
}

export async function echoFetch(
  path: string,
  init: RequestInit = {},
): Promise<unknown> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== 'GET' && method !== 'HEAD') {
    for (const [k, v] of Object.entries(csrfHeaders())) headers.set(k, v);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  let res = await fetch(`${echoApiRoot()}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });
  if (res.status === 401) {
    try {
      await authFetch('/refresh', { method: 'POST', body: '{}' });
      for (const [k, v] of Object.entries(csrfHeaders())) headers.set(k, v);
      res = await fetch(`${echoApiRoot()}${path}`, {
        ...init,
        credentials: 'include',
        headers,
      });
    } catch {
      /* fall through */
    }
  }
  const data = await parseJson(res);
  if (!res.ok) throw new EchoHttpError(res.status, data);
  return data;
}
