import { useEffect, useState, type CSSProperties } from 'react';
import { SoftImage, resolveMediaUrl } from '../media';
import { SoftBeamAvatar } from './SoftBeamAvatar';

/** Soft fallback beam — coral / slate / wash, not Leo/Activepieces purple. */
export const SOFT_AVATAR_COLORS = [
  '#eef1f5',
  '#b8c4d6',
  '#7c9deb',
  '#f0a58c',
  '#e8c361',
] as const;

/** @deprecated Use SOFT_AVATAR_COLORS */
export const LEO_AVATAR_COLORS = SOFT_AVATAR_COLORS;

type UserAvatarProps = {
  name: string;
  email: string;
  size?: number;
  className?: string;
  /** When set, show a soft character mark instead of the generated beam. */
  src?: string;
  /** Eager for above-the-fold faces (rail, active hero). */
  priority?: boolean;
  /** Square crop for collage cells (leo-bots group pfp). */
  square?: boolean;
};

export function UserAvatar({
  name,
  email,
  size = 32,
  className,
  src,
  priority = false,
  square = false,
}: UserAvatarProps) {
  const resolved = resolveMediaUrl(src);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  const classes = ['sp-user-avatar', square ? 'is-square' : '', className]
    .filter(Boolean)
    .join(' ');

  const frameStyle: CSSProperties = {
    width: size,
    height: size,
    borderRadius: square ? 0 : '50%',
    objectFit: 'cover',
  };

  if (resolved && !failed) {
    return (
      <SoftImage
        className={classes}
        src={resolved}
        alt=""
        width={size}
        height={size}
        displaySize={size <= 40 ? 64 : size <= 72 ? 128 : 192}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        showMissing={false}
        draggable={false}
        onError={() => setFailed(true)}
        style={frameStyle}
      />
    );
  }

  return (
    <SoftBeamAvatar
      name={email || name || 'user'}
      size={size}
      colors={[...SOFT_AVATAR_COLORS]}
      square={square}
      className={classes}
    />
  );
}
