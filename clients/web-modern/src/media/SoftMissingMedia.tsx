import type { CSSProperties } from 'react';
import { publicAsset, sizedAssetUrl } from './assetUrl';
import './soft-missing.css';

type SoftMissingMediaProps = {
  className?: string;
  /** Hide the “Image unavailable” chip (thumbnails / tight cells). */
  compact?: boolean;
  /**
   * `intrinsic` — landscape card with fixed aspect (attachments / heroes).
   * `fill` — stretch to a parent that already owns width×height (thumbs).
   */
  fit?: 'intrinsic' | 'fill';
  /** Attachment / embed media chrome (border + calmer art scale). */
  media?: boolean;
  label?: string;
  style?: CSSProperties;
};

/**
 * Soft missing-image placeholder — Atlas mascot art + CSS map marks.
 * Depth from mist gradients / blur only (no light-mode shadows).
 */
export function SoftMissingMedia({
  className = '',
  compact = false,
  fit = 'intrinsic',
  media = false,
  label = 'Image unavailable',
  style,
}: SoftMissingMediaProps) {
  const art = sizedAssetUrl(publicAsset('missing-image-atlas.webp'), 192);

  return (
    <div
      className={[
        'soft-missing',
        compact ? 'is-compact' : '',
        fit === 'fill' ? 'is-fill' : '',
        media ? 'is-media' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      role="img"
      aria-label={label}
    >
      <svg
        className="soft-missing__marks"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <path
          className="soft-missing__path"
          d="M18 72 C 28 58, 36 54, 48 48 S 70 30, 82 22"
        />
        <path
          className="soft-missing__path"
          d="M22 28 C 34 36, 44 52, 52 64 S 70 78, 84 70"
          style={{ animationDuration: '18s' }}
        />
        <circle className="soft-missing__dot" cx="18" cy="72" r="1.6" />
        <circle className="soft-missing__dot" cx="48" cy="48" r="1.3" />
        <circle className="soft-missing__dot" cx="82" cy="22" r="1.6" />
        <circle className="soft-missing__dot" cx="52" cy="64" r="1.2" />
        <g opacity="0.55" transform="translate(78 78)">
          <circle
            cx="0"
            cy="0"
            r="5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
          />
          <path d="M0 -4.2 L1.1 0 L0 4.2 L-1.1 0 Z" fill="currentColor" />
          <path
            d="M-4.2 0 L0 -1.1 L4.2 0 L0 1.1 Z"
            fill="currentColor"
            opacity="0.55"
          />
        </g>
      </svg>
      <div className="soft-missing__stage">
        <img
          className="soft-missing__art"
          src={art}
          alt=""
          width={128}
          height={128}
          draggable={false}
          loading="lazy"
          decoding="async"
        />
        {!compact ? <p className="soft-missing__label">{label}</p> : null}
      </div>
    </div>
  );
}
