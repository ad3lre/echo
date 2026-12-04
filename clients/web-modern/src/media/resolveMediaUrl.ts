/**
 * Normalize Echo avatar / media URLs for <img src>.
 * Unsigned media-cdn URLs 403 — rewrite to same-origin S3 read-through.
 * Also maps public `*.r2.dev/echo/…` objects onto that path (CORS-safe for canvas).
 */

const MEDIA_CDN_OBJECT_PREFIX = '/v1/o/';
const S3_READ_THROUGH_PREFIX = '/api/v1/echo/uploads/s3/';

function encodeStorageKeyPath(storageKey: string): string {
  return storageKey
    .split('/')
    .filter(Boolean)
    .map((seg) => {
      try {
        return encodeURIComponent(decodeURIComponent(seg));
      } catch {
        return encodeURIComponent(seg);
      }
    })
    .join('/');
}

function decodeStorageKeyPath(encoded: string): string | null {
  try {
    const parts = encoded.split('/').filter(Boolean);
    if (!parts.length) return null;
    return parts.map((seg) => decodeURIComponent(seg)).join('/');
  } catch {
    return null;
  }
}

function readThroughUrl(storageKey: string): string {
  return `${S3_READ_THROUGH_PREFIX}${encodeStorageKeyPath(storageKey)}`;
}

function storageKeyFromMediaCdnPath(pathname: string): string | null {
  if (!pathname.startsWith(MEDIA_CDN_OBJECT_PREFIX)) return null;
  return decodeStorageKeyPath(pathname.slice(MEDIA_CDN_OBJECT_PREFIX.length));
}

function storageKeyFromR2Path(pathname: string): string | null {
  const path = pathname.replace(/^\/+/, '');
  if (!path.startsWith('echo/')) return null;
  return decodeStorageKeyPath(path) ?? path;
}

/** When URL already carries a media-cdn token, leave it alone. */
function hasMediaCdnToken(url: string): boolean {
  return /[?&]t=/.test(url);
}

export function resolveMediaUrl(
  url: string | undefined | null,
): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  if (trimmed.startsWith('//')) {
    return resolveMediaUrl(`https:${trimmed}`);
  }

  // Already same-origin read-through / local upload.
  if (
    trimmed.startsWith(S3_READ_THROUGH_PREFIX) ||
    trimmed.startsWith('/api/v1/echo/uploads/files/')
  ) {
    return trimmed;
  }

  // Root-relative media-cdn path without host.
  if (trimmed.startsWith(MEDIA_CDN_OBJECT_PREFIX)) {
    if (hasMediaCdnToken(trimmed)) return trimmed;
    const key = storageKeyFromMediaCdnPath(trimmed.split('?')[0] ?? trimmed);
    return key ? readThroughUrl(key) : trimmed;
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();

      // media.chat-echo.com/v1/o/{key} — unsigned → API read-through
      if (
        (host === 'media.chat-echo.com' || host.startsWith('media.')) &&
        parsed.pathname.startsWith(MEDIA_CDN_OBJECT_PREFIX)
      ) {
        if (hasMediaCdnToken(trimmed)) return trimmed;
        const key = storageKeyFromMediaCdnPath(parsed.pathname);
        return key ? readThroughUrl(key) : trimmed;
      }

      // Absolute URL that is already the API read-through on any host.
      if (parsed.pathname.startsWith(S3_READ_THROUGH_PREFIX)) {
        return `${parsed.pathname}${parsed.search}`;
      }

      // Public R2 — prefer same-origin read-through (CORS + cookies).
      if (host.endsWith('.r2.dev')) {
        const key = storageKeyFromR2Path(parsed.pathname);
        if (key) return readThroughUrl(key);
      }

      return trimmed;
    } catch {
      return trimmed;
    }
  }

  // Bare storage / CDN object keys from the API.
  if (trimmed.startsWith('echo/')) {
    return readThroughUrl(trimmed.replace(/^\/+/, ''));
  }

  return `/${trimmed.replace(/^\/+/, '')}`;
}
