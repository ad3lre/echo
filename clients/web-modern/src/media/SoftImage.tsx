import {
  useEffect,
  useState,
  type CSSProperties,
  type ImgHTMLAttributes,
  type SyntheticEvent,
} from 'react';
import { fullAssetUrl, sizedAssetUrl, type ImageDisplaySize } from './assetUrl';
import { SoftMissingMedia } from './SoftMissingMedia';

type SoftImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'loading' | 'decoding'
> & {
  src: string;
  /** Display-sized WebP for local public assets. */
  displaySize?: ImageDisplaySize;
  /** Use lightbox / full derivative instead of displaySize. */
  full?: boolean;
  loading?: 'lazy' | 'eager';
  decoding?: 'async' | 'auto' | 'sync';
  fetchPriority?: 'high' | 'low' | 'auto';
  /** Soft Atlas placeholder after both sized + original fail. */
  missingLabel?: string;
  /** Compact missing tile (no caption chip). */
  missingCompact?: boolean;
  /**
   * How the missing tile sizes itself.
   * `fill` for parents that already own width×height (forum covers, thumbs).
   */
  missingFit?: 'intrinsic' | 'fill';
  /** Disable soft missing UI (keep broken img / caller onError only). */
  showMissing?: boolean;
};

/**
 * Soft image delivery — sized WebP when available, async decode,
 * lazy by default. Falls back to original URL, then a soft Atlas missing tile.
 */
export function SoftImage({
  src,
  displaySize,
  full = false,
  alt = '',
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  onError,
  className,
  style,
  missingLabel,
  missingCompact,
  missingFit,
  showMissing = true,
  ...rest
}: SoftImageProps) {
  const trimmed = typeof src === 'string' ? src.trim() : '';
  // Live/API media (absolute, data, root paths outside /modern) — never rewrite
  // into Vite public WebP derivatives.
  const localOnly =
    Boolean(trimmed) &&
    !/^https?:\/\//i.test(trimmed) &&
    !trimmed.startsWith('data:') &&
    !trimmed.startsWith('blob:') &&
    !trimmed.startsWith('//') &&
    (trimmed.startsWith(import.meta.env.BASE_URL) ||
      (!trimmed.startsWith('/') &&
        !trimmed.startsWith('v1/') &&
        !trimmed.startsWith('api/') &&
        !trimmed.startsWith('uploads/')));

  const preferred = !trimmed
    ? ''
    : full && localOnly
      ? fullAssetUrl(trimmed)
      : displaySize && localOnly
        ? sizedAssetUrl(trimmed, displaySize)
        : trimmed;
  const [current, setCurrent] = useState(preferred);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setCurrent(preferred);
    setMissing(false);
  }, [preferred]);

  if (!trimmed) {
    if (!showMissing) return null;
    return (
      <SoftMissingMedia
        className={className}
        compact={missingCompact ?? true}
        fit={missingFit ?? 'fill'}
        label={missingLabel ?? (alt ? `Missing: ${alt}` : 'Image unavailable')}
        style={style as CSSProperties | undefined}
      />
    );
  }

  const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
    if (current !== trimmed) {
      setCurrent(trimmed);
      onError?.(event);
      return;
    }
    if (showMissing) setMissing(true);
    onError?.(event);
  };

  if (missing && showMissing) {
    const classes = className ?? '';
    const isThumb = /\bch-embed-thumb-img\b/.test(classes);
    const isAtt = /\bch-att-img\b/.test(classes);
    const isEmbedHero = /\bch-embed-image-img\b/.test(classes);
    const isCoverFill =
      /\bforum-card-cover-img\b|\bforum-aside-thumb-img\b/.test(classes);
    const compact = missingCompact ?? (isThumb || isCoverFill);
    /* Don't forward img sizing utilities — they stretch the placeholder oddly. */
    const missingClass = [isAtt || isEmbedHero ? '' : classes]
      .filter(Boolean)
      .join(' ');
    const fit = missingFit ?? (isThumb || isCoverFill ? 'fill' : 'intrinsic');

    return (
      <SoftMissingMedia
        className={missingClass}
        compact={compact}
        fit={fit}
        media={isAtt || isEmbedHero}
        label={missingLabel ?? (alt ? `Missing: ${alt}` : 'Image unavailable')}
        style={style as CSSProperties | undefined}
      />
    );
  }

  return (
    <img
      {...rest}
      className={className}
      style={style}
      src={current}
      alt={alt}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      onError={handleError}
    />
  );
}
