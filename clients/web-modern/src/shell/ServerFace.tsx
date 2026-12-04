import { useEffect, useState } from 'react';
import { SoftImage, resolveMediaUrl } from '../media';

type ServerFaceProps = {
  name: string;
  src?: string;
  size?: number;
  className?: string;
  priority?: boolean;
};

/** Rail / explore server mark — live icon or soft letter tile, never a dead ?. */
export function ServerFace({
  name,
  src,
  size = 44,
  className,
  priority = false,
}: ServerFaceProps) {
  const resolved = resolveMediaUrl(src);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  const letter = (name.trim().charAt(0) || '#').toLocaleUpperCase();
  const classes = ['server-face', className].filter(Boolean).join(' ');

  if (resolved && !failed) {
    return (
      <SoftImage
        className={classes}
        src={resolved}
        alt=""
        width={size}
        height={size}
        displaySize={size <= 48 ? 96 : 128}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'low' : 'auto'}
        showMissing={false}
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className={`${classes} is-letter`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {letter}
    </span>
  );
}
