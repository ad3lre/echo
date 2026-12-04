/** Shared public-asset URLs + sized WebP derivatives (`public/img/{w}/…`). */

export const ASSET_VERSION = 'v16';

export type ImageDisplaySize =
  | 64
  | 96
  | 128
  | 160
  | 192
  | 280
  | 520
  | 640
  | 960
  | 1280;

const base = () => import.meta.env.BASE_URL;

function stripQuery(path: string): string {
  return path.split('?')[0] ?? path;
}

/**
 * Normalize to a path relative to web-modern `public/` (no leading slash, no query).
 * Returns null for remote / API / media-cdn URLs so callers leave them untouched.
 */
export function publicPathFromUrl(url: string): string | null {
  const cleaned = stripQuery(url).trim();
  if (!cleaned || cleaned.startsWith('blob:') || cleaned.startsWith('data:')) {
    return null;
  }
  const prefix = base();
  const prefixNoSlash = prefix.replace(/\/$/, '');
  try {
    if (/^https?:\/\//i.test(cleaned)) {
      const parsed = new URL(cleaned);
      if (parsed.pathname.startsWith(`${prefixNoSlash}/`)) {
        return parsed.pathname.slice(prefixNoSlash.length + 1);
      }
      if (parsed.pathname === prefixNoSlash) {
        return '';
      }
      // Same-origin API/media paths are not Vite public assets.
      return null;
    }
  } catch {
    return null;
  }
  if (cleaned.startsWith(prefix)) {
    return cleaned.slice(prefix.length).replace(/^\//, '');
  }
  // Root-relative site paths (`/v1/o/…`, `/api/…`) — not the modern bundle.
  if (cleaned.startsWith('/')) return null;
  // Bare relative keys from the API are media paths, not `public/` files.
  if (
    cleaned.startsWith('v1/') ||
    cleaned.startsWith('api/') ||
    cleaned.startsWith('uploads/') ||
    cleaned.includes('://')
  ) {
    return null;
  }
  return cleaned;
}

/** Absolute public URL with a stable cache-bust query. */
export function publicAsset(path: string): string {
  const rel = path.replace(/^\//, '');
  return `${base()}${rel}?${ASSET_VERSION}`;
}

function sizedDerivativePath(relPath: string, size: ImageDisplaySize): string {
  const stem = stripQuery(relPath).replace(/\.[^.]+$/, '');
  return `img/${size}/${stem}.webp`;
}

/**
 * Prefer a prebuilt WebP at `size` when the source is a local public asset.
 * Falls back to the original URL (still cache-busted when local).
 */
export function sizedAssetUrl(source: string, size: ImageDisplaySize): string {
  const rel = publicPathFromUrl(source);
  if (!rel) return source;
  // Already a derivative.
  if (rel.startsWith('img/')) return publicAsset(rel);
  return publicAsset(sizedDerivativePath(rel, size));
}

/** Full / lightbox-quality local asset (960 WebP when available). */
export function fullAssetUrl(source: string): string {
  const rel = publicPathFromUrl(source);
  if (!rel) return source;
  if (rel.startsWith('img/')) return publicAsset(rel);
  // Keep animated GIFs as originals for playback; still bust the query.
  if (/\.gif$/i.test(rel)) return publicAsset(rel);
  return publicAsset(sizedDerivativePath(rel, 960));
}

/** Pick a rail/avatar-friendly size from CSS pixel size. */
export function avatarAssetUrl(source: string, cssSize: number): string {
  const size: ImageDisplaySize = cssSize <= 40 ? 64 : cssSize <= 72 ? 128 : 192;
  return sizedAssetUrl(source, size);
}
