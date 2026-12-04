const CSRF_COOKIES = ['__Host-echo_csrf', 'echo_csrf'];
const CSRF_SESSION_STORAGE_KEY = 'echo_csrf_submit_v1';

let memoryToken: string | null = null;

function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  for (const part of document.cookie.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    if (part.slice(0, idx).trim() !== name) continue;
    const raw = part.slice(idx + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

export function applyCsrfFromAuthJson(data: unknown): void {
  if (!data || typeof data !== 'object') return;
  const token = (data as { csrfToken?: unknown }).csrfToken;
  if (typeof token !== 'string' || !token.trim()) return;
  memoryToken = token.trim();
  try {
    sessionStorage.setItem(CSRF_SESSION_STORAGE_KEY, memoryToken);
  } catch {
    /* ignore */
  }
}

export function csrfHeaders(): Record<string, string> {
  let token = memoryToken?.trim() || undefined;
  if (!token) {
    try {
      token =
        sessionStorage.getItem(CSRF_SESSION_STORAGE_KEY)?.trim() || undefined;
    } catch {
      /* ignore */
    }
  }
  if (!token) {
    for (const name of CSRF_COOKIES) {
      token = readCookie(name);
      if (token) break;
    }
  }
  return token ? { 'X-CSRF-Token': token } : {};
}
