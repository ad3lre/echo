import { useState } from 'react';
import {
  bioLinkFaviconUrl,
  parseBioTextSegments,
} from '../chat/markdown/externalLinks';

type BioTextProps = {
  text: string;
  className?: string;
};

function BioExternalLink({ href, display }: { href: string; display: string }) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const faviconSrc = faviconFailed ? null : bioLinkFaviconUrl(href);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="profile-bio-link"
      onClick={(event) => event.stopPropagation()}
    >
      {faviconSrc ? (
        <img
          src={faviconSrc}
          alt=""
          width={14}
          height={14}
          className="profile-bio-link__favicon"
          loading="lazy"
          decoding="async"
          onError={() => setFaviconFailed(true)}
        />
      ) : null}
      <span className="profile-bio-link__label">{display}</span>
    </a>
  );
}

/** Plain bio text with Echo-style favicon links. */
export function BioText({ text, className }: BioTextProps) {
  const segments = parseBioTextSegments(text);
  return (
    <p className={className}>
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <span key={index}>{segment.value}</span>;
        }
        return (
          <BioExternalLink
            key={`${segment.href}-${index}`}
            href={segment.href}
            display={segment.display}
          />
        );
      })}
    </p>
  );
}
