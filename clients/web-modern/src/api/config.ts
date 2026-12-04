/** Same-origin API on chat-echo.com; Vite proxies in local dev. */
export function apiBase(): string {
  const env = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (env) return env.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function echoApiRoot(): string {
  return `${apiBase()}/api/v1/echo`;
}

export function authApiRoot(): string {
  return `${apiBase()}/api/v1/auth`;
}
