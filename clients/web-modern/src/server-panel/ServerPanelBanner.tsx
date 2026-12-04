import { SoftImage } from '../media';

type ServerPanelBannerProps = {
  src: string;
  alt?: string;
};

export function ServerPanelBanner({ src, alt = '' }: ServerPanelBannerProps) {
  return (
    <div className="sp-banner">
      <SoftImage
        className="sp-banner-img"
        src={src}
        alt={alt}
        width={640}
        height={192}
        displaySize={640}
        /* Guide banner is the LCP candidate — keep this secondary. */
        loading="lazy"
        fetchPriority="low"
        draggable={false}
      />
    </div>
  );
}
