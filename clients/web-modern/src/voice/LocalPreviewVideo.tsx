import { useEffect, useRef } from 'react';

type LocalPreviewVideoProps = {
  stream: MediaStream;
  /** Mirror selfie camera; leave false for screenshare. */
  mirror?: boolean;
  className?: string;
};

/** Soft local video element bound to a MediaStream (muted autoplay). */
export function LocalPreviewVideo({
  stream,
  mirror = false,
  className,
}: LocalPreviewVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => {});
    return () => {
      el.srcObject = null;
    };
  }, [stream]);

  return (
    <video
      ref={ref}
      className={className}
      autoPlay
      playsInline
      muted
      disablePictureInPicture
      style={mirror ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden
    />
  );
}
