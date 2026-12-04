function echoApiPath(rawUrl: string): string {
  const path = (rawUrl.split('?')[0] ?? '').replace(/\/{2,}/g, '/');
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1);
  }
  return path;
}

/**
 * PUT /api/v1/echo/channels/:channelId/read-state — high-frequency cursor persistence.
 * Exempt from the tight global mutation bucket; uses a dedicated per-route limit instead.
 */
export function isEchoReadStateWriteRequest(
  method: string,
  rawUrl: string,
): boolean {
  if (method !== 'PUT') return false;
  const path = echoApiPath(rawUrl);
  return /^\/api\/v1\/echo\/channels\/[^/]+\/read-state$/.test(path);
}

/**
 * GET /api/v1/echo/* uses a dedicated higher bucket (see registerRoutes echo scope).
 * Global rate limit skips these so Echo reads are not double-counted.
 */
export function isEchoApiReadRequest(method: string, rawUrl: string): boolean {
  if (method !== 'GET') return false;
  const path = echoApiPath(rawUrl);
  return path === '/api/v1/echo' || path.startsWith('/api/v1/echo/');
}

/** Requests that should not consume the global 150/min mutation budget. */
export function isAuthSessionReadRequest(
  method: string,
  rawUrl: string,
): boolean {
  if (method !== 'GET') return false;
  const path = echoApiPath(rawUrl);
  return path === '/api/v1/auth/me';
}

/** Public instance policy — fetched on every client boot; must not share the mutation bucket. */
export function isInstancePolicyReadRequest(
  method: string,
  rawUrl: string,
): boolean {
  if (method !== 'GET') return false;
  const path = echoApiPath(rawUrl);
  return path === '/api/v1/system/instance-policy';
}

/**
 * Liveness + Prometheus scrape — must not share the global mutation bucket.
 * Scrapers poll `/metrics` on a fixed interval; folding them into the 150/min
 * budget causes false 429s and can leave hung `metrics()` work queued behind RL.
 */
export function isHealthOrMetricsRequest(
  method: string,
  rawUrl: string,
): boolean {
  if (method !== 'GET') return false;
  const path = echoApiPath(rawUrl);
  return path === '/api/v1/health' || path === '/api/v1/metrics';
}

/** Requests that should not consume the global 150/min mutation budget. */
export function isEchoApiGlobalRateLimitExempt(
  method: string,
  rawUrl: string,
): boolean {
  return (
    isEchoApiReadRequest(method, rawUrl) ||
    isEchoReadStateWriteRequest(method, rawUrl) ||
    isAuthSessionReadRequest(method, rawUrl) ||
    isInstancePolicyReadRequest(method, rawUrl) ||
    isHealthOrMetricsRequest(method, rawUrl)
  );
}
