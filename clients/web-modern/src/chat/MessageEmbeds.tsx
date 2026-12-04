import { SoftImage } from '../media';
import {
  bioLinkFaviconUrl,
  formatBioLinkDisplay,
} from './markdown/externalLinks';
import type { ChatLinkEmbed } from './types';

type MessageEmbedsProps = {
  embeds: ChatLinkEmbed[];
};

function EmbedCard({ embed }: { embed: ChatLinkEmbed }) {
  const favicon = embed.faviconUrl ?? bioLinkFaviconUrl(embed.url);
  const site =
    embed.siteName ??
    (() => {
      try {
        return new URL(embed.url).hostname.replace(/^www\./i, '');
      } catch {
        return formatBioLinkDisplay(embed.url, 40);
      }
    })();
  const accent = embed.color ?? 'var(--accent, #5865f2)';
  const hasCopy = Boolean(embed.title || embed.description || site);

  return (
    <article
      className={`ch-embed${embed.thumbnailUrl ? ' has-thumb' : ''}${embed.imageUrl ? ' has-image' : ''}`}
      style={{ ['--ch-embed-accent' as string]: accent }}
    >
      <div className="ch-embed-accent" aria-hidden="true" />
      <div className="ch-embed-body">
        {hasCopy ? (
          <div className="ch-embed-copy">
            {site ? (
              <a
                className="ch-embed-provider"
                href={embed.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {favicon ? (
                  <img
                    className="ch-embed-favicon"
                    src={favicon}
                    alt=""
                    width={16}
                    height={16}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                ) : null}
                <span>{site}</span>
              </a>
            ) : null}
            {embed.title ? (
              <a
                className="ch-embed-title"
                href={embed.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {embed.title}
              </a>
            ) : null}
            {embed.description ? (
              <p className="ch-embed-desc">{embed.description}</p>
            ) : null}
          </div>
        ) : null}

        {embed.thumbnailUrl ? (
          <a
            className="ch-embed-thumb"
            href={embed.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={embed.title ? `Open ${embed.title}` : 'Open link'}
          >
            <SoftImage
              className="ch-embed-thumb-img"
              src={embed.thumbnailUrl}
              alt=""
              displaySize={128}
              sizes="80px"
              draggable={false}
            />
          </a>
        ) : null}

        {embed.imageUrl ? (
          <a
            className="ch-embed-image"
            href={embed.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={embed.title ? `Open ${embed.title}` : 'Open link'}
          >
            <SoftImage
              className="ch-embed-image-img"
              src={embed.imageUrl}
              alt=""
              displaySize={520}
              sizes="(max-width: 520px) 100vw, 520px"
              draggable={false}
            />
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function MessageEmbeds({ embeds }: MessageEmbedsProps) {
  if (!embeds.length) return null;
  return (
    <div className="ch-embeds" aria-label="Link embeds">
      {embeds.map((embed) => (
        <EmbedCard key={embed.id} embed={embed} />
      ))}
    </div>
  );
}
