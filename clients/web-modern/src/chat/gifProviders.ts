/**
 * Tenor / Klipy / Giphy share links → playable GIF media.
 * Discord-style: show as GIF attachments, not empty link embeds.
 */
import {
  BIO_URL_RE,
  normalizeBioLinkHref,
  trimBioUrlTrailingPunctuation,
} from './markdown/externalLinks';
import type { ChatAttachment, ChatLinkEmbed, ChatMessage } from './types';

const MAX_GIF_LINKS = 3;

/** Seed + known share → media map (avoids network on hydrate). */
const KNOWN_GIF_MEDIA: Record<string, string> = {
  'https://tenor.com/view/yatta-caption-japanese-anime-deer-gif-14776303691899416638':
    'https://media.tenor.com/zQ_562j1MD4AAAAC/yatta-caption.gif',
  'https://tenor.com/view/miside-mita-tiny-mita-tiny-r3d-momo-gif-8551580972934588801':
    'https://media.tenor.com/dq1Rli_BaYEAAAAC/miside-mita.gif',
  'https://tenor.com/view/rb-gif-13678704695843868263':
    'https://media.tenor.com/vdSFcq89zmcAAAAC/rb.gif',
  'https://klipy.com/gifs/always-has-been-among-us':
    'https://static2.klipy.com/ii/39f2394ae36df6e199be9eb7c9fa1012/16/b9/Cd5uIpRL.gif',
  'https://klipy.com/gifs/festthefestivefest-morgone-jones':
    'https://static2.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/94/44/eVPMMn9eQR4F1vO.gif',
  'https://klipy.com/gifs/festthefestivefest':
    'https://static2.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/94/44/eVPMMn9eQR4F1vO.gif',
};

export type GifProvider = 'tenor' | 'klipy' | 'giphy';

const memoryCache = new Map<string, string>(
  Object.entries(KNOWN_GIF_MEDIA).map(([k, v]) => [normalizeShareKey(k), v]),
);

function normalizeShareKey(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return parsed.href.replace(/\/$/, '').toLowerCase();
  } catch {
    return url.trim().toLowerCase().replace(/\/$/, '');
  }
}

function extractUrls(text: string): string[] {
  if (!text) return [];
  const stripped = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ');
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
    if (found.length >= MAX_GIF_LINKS) break;
  }
  return found;
}

export function rememberGifMedia(shareUrl: string, mediaUrl: string): void {
  memoryCache.set(normalizeShareKey(shareUrl), mediaUrl);
}

export function gifProviderForUrl(url: string | URL): GifProvider | null {
  let parsed: URL;
  try {
    parsed = typeof url === 'string' ? new URL(url) : url;
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  if (host === 'tenor.com' || host.endsWith('.tenor.com')) {
    if (/^media\d*\.tenor\.com$/i.test(host) || host === 'c.tenor.com') {
      return 'tenor';
    }
    if (
      /\/view\//i.test(parsed.pathname) ||
      /\/embed\//i.test(parsed.pathname)
    ) {
      return 'tenor';
    }
    return null;
  }
  if (host === 'klipy.com' || host.endsWith('.klipy.com')) {
    if (/^static\d*\.klipy\.com$/i.test(host)) return 'klipy';
    if (/\/gifs?\//i.test(parsed.pathname)) return 'klipy';
    return null;
  }
  if (
    host === 'giphy.com' ||
    host.endsWith('.giphy.com') ||
    host === 'gph.is'
  ) {
    return 'giphy';
  }
  return null;
}

/** True when this URL is a share/view page (not a direct media CDN file). */
export function isGifProviderShareUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  if (host === 'tenor.com') {
    return (
      /\/view\//i.test(parsed.pathname) || /\/embed\//i.test(parsed.pathname)
    );
  }
  if (host === 'klipy.com') {
    return /\/gifs?\//i.test(parsed.pathname);
  }
  if (host === 'giphy.com' || host === 'gph.is') {
    return /\/gifs?\//i.test(parsed.pathname) || host === 'gph.is';
  }
  return false;
}

export function isDirectGifMediaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (/^media\d*\.tenor\.com$/i.test(host) || host === 'c.tenor.com') {
      return /\.(gif|mp4|webp)(?:$|\?)/i.test(parsed.pathname);
    }
    if (/^static\d*\.klipy\.com$/i.test(host)) {
      return /\.(gif|mp4|webp)(?:$|\?)/i.test(parsed.pathname);
    }
    if (/^(media|i)\.giphy\.com$/i.test(host)) return true;
  } catch {
    /* ignore */
  }
  return /\.gif(?:$|\?)/i.test(url);
}

function titleFromShareUrl(url: URL, provider: GifProvider): string {
  const raw = decodeURIComponent(
    url.pathname.split('/').filter(Boolean).pop() ?? '',
  );
  if (provider === 'tenor') {
    return (
      raw
        .replace(/-gif-\d+$/i, '')
        .replace(/-/g, ' ')
        .trim() || 'Tenor GIF'
    );
  }
  if (provider === 'klipy') {
    return raw.replace(/-/g, ' ').trim() || 'Klipy GIF';
  }
  return raw.replace(/-/g, ' ').trim() || 'Giphy GIF';
}

/** Sync resolve: cache + direct media + Giphy id rewrite. */
export function syncResolveGifMediaUrl(shareUrl: string): string | null {
  const key = normalizeShareKey(shareUrl);
  const cached = memoryCache.get(key);
  if (cached) return cached;
  if (isDirectGifMediaUrl(shareUrl)) return shareUrl;

  let parsed: URL;
  try {
    parsed = new URL(shareUrl);
  } catch {
    return null;
  }

  if (gifProviderForUrl(parsed) === 'giphy') {
    const leaf = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    const idMatch = leaf.match(/([A-Za-z0-9]+)$/);
    if (idMatch?.[1] && idMatch[1].length >= 4) {
      const media = `https://media.giphy.com/media/${idMatch[1]}/giphy.gif`;
      rememberGifMedia(shareUrl, media);
      return media;
    }
  }

  return null;
}

function tenorGifFromOembedThumbnail(thumbnailUrl: string): string | null {
  try {
    const u = new URL(thumbnailUrl);
    u.pathname = u.pathname
      .replace(/AAAAN/i, 'AAAAC')
      .replace(/AAAAe/i, 'AAAAC')
      .replace(/\.png$/i, '.gif');
    if (!/\.gif$/i.test(u.pathname)) {
      u.pathname = u.pathname.replace(/\.[a-z0-9]+$/i, '.gif');
    }
    return u.href;
  } catch {
    return null;
  }
}

async function resolveViaUnfurlApi(shareUrl: string): Promise<string | null> {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const endpoint = `${base}api/gif-unfurl?url=${encodeURIComponent(shareUrl)}`;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const data = (await res.json()) as { mediaUrl?: string };
    if (data.mediaUrl) {
      rememberGifMedia(shareUrl, data.mediaUrl);
      return data.mediaUrl;
    }
  } catch {
    /* proxy missing on some hosts */
  }
  return null;
}

async function resolveTenorViaOembed(shareUrl: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://tenor.com/oembed?url=${encodeURIComponent(shareUrl)}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { thumbnail_url?: string };
    if (!data.thumbnail_url) return null;
    const media = tenorGifFromOembedThumbnail(data.thumbnail_url);
    if (media) rememberGifMedia(shareUrl, media);
    return media;
  } catch {
    return null;
  }
}

/** Resolve a share/view URL to a direct GIF media URL. */
export async function resolveGifMediaUrl(
  shareUrl: string,
): Promise<string | null> {
  const sync = syncResolveGifMediaUrl(shareUrl);
  if (sync) return sync;
  if (!isGifProviderShareUrl(shareUrl)) {
    return isDirectGifMediaUrl(shareUrl) ? shareUrl : null;
  }
  const viaApi = await resolveViaUnfurlApi(shareUrl);
  if (viaApi) return viaApi;
  if (gifProviderForUrl(shareUrl) === 'tenor') {
    return resolveTenorViaOembed(shareUrl);
  }
  return null;
}

export function gifAttachmentForShare(
  shareUrl: string,
  index: number,
  mediaUrl?: string | null,
): ChatAttachment {
  let parsed: URL | null = null;
  try {
    parsed = new URL(shareUrl);
  } catch {
    /* ignore */
  }
  const provider = parsed ? gifProviderForUrl(parsed) : null;
  const title =
    parsed && provider ? titleFromShareUrl(parsed, provider) : 'GIF';
  const resolved = mediaUrl ?? syncResolveGifMediaUrl(shareUrl) ?? shareUrl;
  return {
    id: `gif-${provider ?? 'link'}-${index}-${normalizeShareKey(shareUrl).slice(-24)}`,
    url: resolved,
    kind: 'gif',
    filename: `${title.replace(/\s+/g, '-').slice(0, 48)}.gif`,
    mimeType: 'image/gif',
  };
}

/** Extract GIF share URLs from message text. */
export function extractGifShareUrls(text: string): string[] {
  return extractUrls(text).filter(isGifProviderShareUrl);
}

/**
 * If the message is only GIF provider share link(s) (plus whitespace),
 * hide the raw URL text — Discord-style GIF drop.
 */
export function stripStandaloneGifShareText(
  text: string,
  shareUrls: string[],
): string {
  if (!text.trim() || shareUrls.length === 0) return text;
  let next = text;
  for (const url of shareUrls) {
    next = next.split(url).join(' ');
  }
  return next.replace(/\s+/g, ' ').trim();
}

/** Attach GIF media + drop empty provider embeds for a message payload. */
export function applyGifProvidersToMessage<
  T extends {
    text: string;
    attachments?: ChatAttachment[];
    embeds?: ChatLinkEmbed[];
  },
>(message: T): T {
  const shareUrls = extractGifShareUrls(message.text);
  const embedsFiltered = (message.embeds ?? []).filter((embed) => {
    try {
      return !isGifProviderShareUrl(embed.url);
    } catch {
      return true;
    }
  });

  if (!shareUrls.length) {
    if (!message.embeds?.length) return message;
    if (embedsFiltered.length === message.embeds.length) return message;
    if (!embedsFiltered.length) {
      const { embeds: _drop, ...rest } = message;
      return rest as T;
    }
    return { ...message, embeds: embedsFiltered };
  }

  const existing = message.attachments ?? [];
  const existingUrls = new Set(
    existing.map((row) => normalizeShareKey(row.url)),
  );
  const gifAtts: ChatAttachment[] = [];
  shareUrls.forEach((share, index) => {
    const media = syncResolveGifMediaUrl(share);
    const att = gifAttachmentForShare(share, index, media);
    if (existingUrls.has(normalizeShareKey(att.url))) return;
    if (existingUrls.has(normalizeShareKey(share))) return;
    gifAtts.push(att);
    existingUrls.add(normalizeShareKey(att.url));
  });

  const attachments = [...existing, ...gifAtts];
  const displayText = stripStandaloneGifShareText(message.text, shareUrls);

  const next: T = {
    ...message,
    text: displayText,
  };
  if (attachments.length) next.attachments = attachments;
  else delete (next as { attachments?: ChatAttachment[] }).attachments;

  if (embedsFiltered.length) next.embeds = embedsFiltered;
  else delete (next as { embeds?: ChatLinkEmbed[] }).embeds;

  return next;
}

/** Resolve any still-unresolved GIF share attachments / text links. */
export async function enrichMessageGifs(
  message: ChatMessage,
): Promise<ChatMessage> {
  const shares = new Set(extractGifShareUrls(message.text));
  for (const att of message.attachments ?? []) {
    if (att.kind === 'gif' && isGifProviderShareUrl(att.url)) {
      shares.add(att.url);
    }
  }

  if (shares.size) {
    await Promise.all(
      [...shares].map(async (share) => {
        if (syncResolveGifMediaUrl(share)) return;
        await resolveGifMediaUrl(share);
      }),
    );
  }

  // Re-apply with caches warm. Restore share URLs into a working text if
  // they were already stripped but attachments still point at share pages.
  let workingText = message.text;
  if (!extractGifShareUrls(workingText).length) {
    for (const att of message.attachments ?? []) {
      if (att.kind === 'gif' && isGifProviderShareUrl(att.url)) {
        workingText = `${workingText} ${att.url}`.trim();
      }
    }
    // Also re-inject from known shares we collected
    for (const share of shares) {
      if (!workingText.includes(share)) {
        workingText = `${workingText} ${share}`.trim();
      }
    }
  }

  const nonGifShareAtts = (message.attachments ?? []).filter(
    (row) => !(row.kind === 'gif' && isGifProviderShareUrl(row.url)),
  );

  return applyGifProvidersToMessage({
    ...message,
    text: workingText,
    attachments: nonGifShareAtts,
  }) as ChatMessage;
}
