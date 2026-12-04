/**
 * Soft link embeds — resolve demo OG previews for URLs in message text.
 * No network unfurl; known hosts get rich cards, everything else gets a soft fallback.
 */
import { publicAsset } from '../media';
import { isGifProviderShareUrl } from './gifProviders';
import {
  BIO_URL_RE,
  bioLinkFaviconUrl,
  formatBioLinkDisplay,
  normalizeBioLinkHref,
  trimBioUrlTrailingPunctuation,
} from './markdown/externalLinks';
import type { ChatLinkEmbed } from './types';

const MAX_EMBEDS = 3;

type EmbedRecipe = {
  match: (url: URL) => boolean;
  siteName?: string;
  title?: string | ((url: URL) => string);
  description?: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  color?: string;
  faviconUrl?: string;
};

const RECIPES: EmbedRecipe[] = [
  {
    match: (url) =>
      /(^|\.)chat-echo\.com$/i.test(url.hostname) ||
      /(^|\.)echo\.chat$/i.test(url.hostname),
    siteName: 'Echo',
    title: 'Echo — soft Discord-ish shell',
    description:
      'A calm light chat shell with glass surfaces, soft channels, and quiet product energy.',
    imageUrl: publicAsset('banner-echo.jpg'),
    color: '#5865f2',
  },
  {
    match: (url) =>
      /(^|\.)figma\.com$/i.test(url.hostname) &&
      /atlas-trailheads/i.test(`${url.pathname}${url.search}`),
    siteName: 'Figma',
    title: 'Atlas · trailheads',
    description:
      'Soft shell frames, coral wash, and the first-viewport composition for Atlas trailheads.',
    imageUrl: publicAsset('attachments/trailheads.jpg'),
    thumbnailUrl: publicAsset('server-atlas.jpg'),
    color: '#a259ff',
  },
  {
    match: (url) => /(^|\.)figma\.com$/i.test(url.hostname),
    siteName: 'Figma',
    title: 'Figma design file',
    description:
      'Open this file in Figma to review frames, components, and comments.',
    thumbnailUrl: publicAsset('server-drift.jpg'),
    color: '#a259ff',
  },
  {
    match: (url) =>
      /(^|\.)github\.com$/i.test(url.hostname) &&
      /\/echo\b/i.test(url.pathname),
    siteName: 'GitHub',
    title: 'ad3lre/echo',
    description:
      'Echo is open source — soft Discord-ish chat, channels, and community tooling.',
    imageUrl: publicAsset('banner-atlas.jpg'),
    color: '#6e7681',
  },
  {
    match: (url) => /(^|\.)github\.com$/i.test(url.hostname),
    siteName: 'GitHub',
    title: (url) => url.pathname.replace(/^\//, '') || 'GitHub',
    description: 'Repository on GitHub.',
    color: '#6e7681',
  },
  {
    match: (url) =>
      /(^|\.)youtube\.com$/i.test(url.hostname) ||
      /(^|\.)youtu\.be$/i.test(url.hostname),
    siteName: 'YouTube',
    title: 'YouTube video',
    description: 'Watch on YouTube.',
    color: '#ff5a5f',
    thumbnailUrl: publicAsset('server-nova.jpg'),
  },
];

function resolveTitle(
  title: EmbedRecipe['title'],
  url: URL,
): string | undefined {
  if (typeof title === 'function') return title(url);
  return title;
}

function stripCodeRegions(text: string): string {
  return text.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]+`/g, ' ');
}

/** Unique http(s) URLs from message text, code regions skipped. */
export function extractEmbeddableUrls(text: string): string[] {
  if (!text) return [];
  const stripped = stripCodeRegions(text);
  const found: string[] = [];
  const seen = new Set<string>();
  const re = new RegExp(BIO_URL_RE.source, BIO_URL_RE.flags);
  let match: RegExpExecArray | null;
  while ((match = re.exec(stripped)) !== null) {
    const { url: raw } = trimBioUrlTrailingPunctuation(match[0] ?? '');
    const href = normalizeBioLinkHref(raw);
    if (!href) continue;
    const key = href.replace(/\/$/, '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(href);
    if (found.length >= MAX_EMBEDS) break;
  }
  return found;
}

function fallbackEmbed(url: URL): Omit<ChatLinkEmbed, 'id'> {
  const host = url.hostname.replace(/^www\./i, '');
  const pathLabel = formatBioLinkDisplay(url.href, 72);
  return {
    url: url.href,
    siteName: host,
    title: pathLabel,
    description: undefined,
    color: '#7c9deb',
    faviconUrl: bioLinkFaviconUrl(url.href) ?? undefined,
  };
}

function recipeToEmbed(
  recipe: EmbedRecipe,
  url: URL,
): Omit<ChatLinkEmbed, 'id'> {
  return {
    url: url.href,
    siteName: recipe.siteName,
    title: resolveTitle(recipe.title, url),
    description:
      typeof recipe.description === 'string' ? recipe.description : undefined,
    thumbnailUrl: recipe.thumbnailUrl,
    imageUrl: recipe.imageUrl,
    color: recipe.color,
    faviconUrl: recipe.faviconUrl ?? bioLinkFaviconUrl(url.href) ?? undefined,
  };
}

/** Resolve soft embeds for every embeddable URL in `text`. */
export function resolveLinkEmbeds(text: string): ChatLinkEmbed[] {
  return (
    extractEmbeddableUrls(text)
      // Tenor / Klipy / Giphy become GIF attachments instead of empty cards.
      .filter((href) => !isGifProviderShareUrl(href))
      .map((href, index) => {
        let parsed: URL;
        try {
          parsed = new URL(href);
        } catch {
          return {
            id: `embed-${index}`,
            url: href,
            title: href,
            color: '#7c9deb',
          };
        }
        const recipe = RECIPES.find((row) => row.match(parsed));
        const base = recipe
          ? recipeToEmbed(recipe, parsed)
          : fallbackEmbed(parsed);
        return {
          id: `embed-${index}-${parsed.hostname}`,
          ...base,
        };
      })
  );
}

/** Attach embeds onto a message payload when the text has links. */
export function withResolvedEmbeds<
  T extends { text: string; embeds?: ChatLinkEmbed[] },
>(message: T): T {
  const embeds = resolveLinkEmbeds(message.text);
  if (!embeds.length) {
    if (!message.embeds?.length) return message;
    const { embeds: _drop, ...rest } = message;
    return rest as T;
  }
  return { ...message, embeds };
}
