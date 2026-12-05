import { useEffect, useMemo, useState } from 'react';
import { fetchServerEmojiLibrary, type LiveEmojiLibraryPack } from '../../api';
import { echoApiRoot } from '../../api/config';
import type { EmojiCategory, EmojiEntry } from './emojiTypes';

const TOKEN_WHOLE_RE = /^<(a?):([^:>]+):([\w.-]{1,128})>$/;
const TOKEN_IN_TEXT_RE = /<(a?):([^:>]+):([\w.-]{1,128})>/g;
const TOKEN_IN_TEXT_ESCAPED_RE = /&lt;(a?):([^:>&]+):([\w.-]{1,128})&gt;/g;

type CustomEmojiToken = {
  animated: boolean;
  name: string;
  id: string;
};

export function parseCustomEmojiToken(value: string): CustomEmojiToken | null {
  const m = value.trim().match(TOKEN_WHOLE_RE);
  if (!m) return null;
  return { animated: m[1] === 'a', name: m[2] ?? '', id: m[3] ?? '' };
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function customEmojiAssetUrl(id: string): string {
  return `${echoApiRoot()}/public/emojis/${encodeURIComponent(id)}`;
}

function discordFallbackUrl(id: string, animated: boolean): string {
  return `https://cdn.discordapp.com/emojis/${encodeURIComponent(id)}.${animated ? 'gif' : 'png'}`;
}

export function formatCustomEmojiToken(
  name: string,
  id: string,
  animated: boolean,
): string {
  return `<${animated ? 'a' : ''}:${name}:${id}>`;
}

export function customEmojiImgHtml(
  token: CustomEmojiToken,
  imageUrl?: string,
): string {
  const src = imageUrl || customEmojiAssetUrl(token.id);
  const alt = `:${token.name}:`;
  return `<img class="emoji custom-emoji" draggable="false" alt="${escapeAttr(alt)}" src="${escapeAttr(src)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${escapeAttr(discordFallbackUrl(token.id, token.animated))}'"/>`;
}

export function applyCustomEmojiToHtmlString(
  html: string,
  imageById?: ReadonlyMap<string, string>,
): string {
  const replace = (
    _match: string,
    aFlag: string,
    name: string,
    id: string,
  ): string => {
    const token: CustomEmojiToken = {
      animated: aFlag === 'a',
      name,
      id,
    };
    return customEmojiImgHtml(token, imageById?.get(id));
  };
  return html
    .replace(TOKEN_IN_TEXT_ESCAPED_RE, replace)
    .replace(TOKEN_IN_TEXT_RE, replace);
}

function customEmojiEntry(
  pack: LiveEmojiLibraryPack,
  emoji: LiveEmojiLibraryPack['emojis'][number],
): EmojiEntry {
  return {
    kind: 'custom',
    id: emoji.id,
    emoji: formatCustomEmojiToken(emoji.name, emoji.id, emoji.animated),
    skin_tone_support: false,
    name: emoji.name,
    slug: emoji.name.toLowerCase(),
    html: customEmojiImgHtml(
      { id: emoji.id, name: emoji.name, animated: emoji.animated },
      emoji.imageUrl || customEmojiAssetUrl(emoji.id),
    ),
    animated: emoji.animated,
    imageUrl: emoji.imageUrl || customEmojiAssetUrl(emoji.id),
    categorySlug: `custom-pack-${pack.id}`,
  };
}

const cache = new Map<string, LiveEmojiLibraryPack[]>();

export function useServerCustomEmoji(serverId?: string): {
  entries: EmojiEntry[];
  categories: EmojiCategory[];
  imageById: ReadonlyMap<string, string>;
} {
  const sid = (serverId ?? '').trim();
  const [packs, setPacks] = useState<LiveEmojiLibraryPack[]>(
    () => cache.get(sid) ?? [],
  );

  useEffect(() => {
    if (!sid) {
      setPacks([]);
      return;
    }
    const cached = cache.get(sid);
    if (cached) {
      setPacks(cached);
      return;
    }
    let cancelled = false;
    void fetchServerEmojiLibrary(sid)
      .then((res) => {
        if (cancelled) return;
        const next = Array.isArray(res.packs) ? res.packs : [];
        cache.set(sid, next);
        setPacks(next);
      })
      .catch(() => {
        if (cancelled) return;
        setPacks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [sid]);

  return useMemo(() => {
    const entries: EmojiEntry[] = [];
    const categories: EmojiCategory[] = [];
    const imageById = new Map<string, string>();
    for (const pack of packs) {
      const catRows: EmojiEntry[] = [];
      for (const emoji of pack.emojis ?? []) {
        const row = customEmojiEntry(pack, emoji);
        catRows.push(row);
        entries.push(row);
        if (row.imageUrl) imageById.set(emoji.id, row.imageUrl);
        const sourceId = emoji.sourceDiscordEmojiId?.trim();
        if (sourceId && row.imageUrl) imageById.set(sourceId, row.imageUrl);
      }
      if (catRows.length) {
        categories.push({
          name: pack.name,
          slug: `custom-pack-${pack.id}`,
          emojis: catRows,
          navIconHtml: catRows[0]?.html ?? '',
        });
      }
    }
    return { entries, categories, imageById };
  }, [packs]);
}
