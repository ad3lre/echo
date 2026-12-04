/**
 * Twemoji helpers — local WebP under public/twemoji (Echo parity).
 */
import twemoji from 'twemoji';

export function publicAssetUrl(path: string): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  const normalized = path.replace(/^\//, '');
  if (base.startsWith('./') || base.startsWith('../')) {
    return `/${normalized}`;
  }
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}${normalized}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const TWEMOJI_CODEPOINT_ALIASES: Readonly<Record<string, string>> = {
  '1f642-200d-2194-fe0f': '1fae8',
  '1f642-200d-2194': '1fae8',
  '1f642-200d-2195-fe0f': '1fae9',
  '1f642-200d-2195': '1fae9',
};

function resolveTwemojiIconForAsset(hexFromConvert: string): string {
  const lower = hexFromConvert.toLowerCase();
  return TWEMOJI_CODEPOINT_ALIASES[lower] ?? lower;
}

const twemojiApi = twemoji as {
  test?: (s: string) => boolean;
  parse: (s: string, opts?: unknown) => string;
  convert?: { toCodePoint: (s: string) => string };
};

const TWEMOJI_ICON_CACHE = new Map<string, string | null>();
const TWEMOJI_ICON_CACHE_MAX = 2048;

function toCodePointFallback(input: string): string {
  const points: string[] = [];
  for (let i = 0; i < input.length; ) {
    const cp = input.codePointAt(i);
    if (cp == null) break;
    points.push(cp.toString(16));
    i += cp > 0xffff ? 2 : 1;
  }
  return points.join('-');
}

function setTwemojiIconCache(emoji: string, icon: string | null): void {
  if (TWEMOJI_ICON_CACHE.size >= TWEMOJI_ICON_CACHE_MAX) {
    const oldest = TWEMOJI_ICON_CACHE.keys().next().value as string | undefined;
    if (oldest !== undefined) TWEMOJI_ICON_CACHE.delete(oldest);
  }
  TWEMOJI_ICON_CACHE.set(emoji, icon);
}

function parseTwemojiIconFromEmoji(emoji: string): string | null {
  const parsed = twemojiApi.parse(emoji, {
    callback: (icon: string) => icon,
    attributes: () => ({ draggable: 'false' }),
  });
  if (!parsed || parsed === emoji) return null;
  const match = /<img\b[^>]*\bsrc="([^"]+)"/i.exec(parsed);
  return match?.[1]?.toLowerCase() ?? null;
}

function resolveTwemojiIconForEmoji(emoji: string): string | null {
  const cached = TWEMOJI_ICON_CACHE.get(emoji);
  if (cached !== undefined) return cached;
  const rawIcon = (
    twemojiApi.convert?.toCodePoint(emoji)?.toLowerCase() ??
    toCodePointFallback(emoji).toLowerCase()
  ).trim();
  if (!rawIcon) {
    setTwemojiIconCache(emoji, null);
    return null;
  }
  const aliased = TWEMOJI_CODEPOINT_ALIASES[rawIcon];
  if (aliased) {
    setTwemojiIconCache(emoji, aliased);
    return aliased;
  }
  const parsedIcon =
    parseTwemojiIconFromEmoji(emoji) ?? resolveTwemojiIconForAsset(rawIcon);
  setTwemojiIconCache(emoji, parsedIcon);
  return parsedIcon;
}

function isAllAscii(segment: string): boolean {
  for (let i = 0; i < segment.length; i++) {
    if (segment.charCodeAt(i) > 0x7f) return false;
  }
  return true;
}

function isEmojiGrapheme(segment: string): boolean {
  if (!segment) return false;
  if (isAllAscii(segment)) return false;
  if (typeof twemojiApi.test === 'function') {
    return twemojiApi.test(segment);
  }
  return twemojiApi.parse(segment) !== segment;
}

const EMOJI_CANDIDATE_RE = /[\u{2600}-\u{27BF}\u{1F000}-\u{1FAFF}]/u;
const HTML_TAG_OR_COMMENT_RE = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>/g;

/** Apply Twemoji to plain-text runs in an HTML string (no DOM). */
export function applyTwemojiToHtmlString(html: string): string {
  if (!html.trim() || !EMOJI_CANDIDATE_RE.test(html)) return html;
  const out: string[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const re = new RegExp(HTML_TAG_OR_COMMENT_RE.source, 'g');
  while ((m = re.exec(html)) !== null) {
    const text = html.slice(last, m.index);
    if (text && EMOJI_CANDIDATE_RE.test(text)) {
      out.push(parseTextWithTwemoji(text));
    } else {
      out.push(text);
    }
    out.push(m[0]!);
    last = m.index + m[0]!.length;
  }
  const tail = html.slice(last);
  if (tail && EMOJI_CANDIDATE_RE.test(tail)) {
    out.push(parseTextWithTwemoji(tail));
  } else {
    out.push(tail);
  }
  return out.join('');
}

export function getTwemojiSrc(emoji: string): string | null {
  const icon = resolveTwemojiIconForEmoji(emoji);
  if (!icon) return null;
  return publicAssetUrl(`twemoji/${icon}.webp`);
}

function emojiGlyphToImgHtml(emoji: string): string {
  const src = getTwemojiSrc(emoji);
  if (!src) return escapeHtml(emoji);
  /* Local WebP + icon cache; async decode keeps scroll buttery (Echo parity). */
  return `<img class="emoji" draggable="false" alt="${escapeHtml(emoji)}" data-echo-unicode-emoji="${escapeHtml(emoji)}" src="${escapeHtml(src)}" loading="lazy" decoding="async" width="64" height="64"/>`;
}

export function parseSingleEmoji(emoji: string): string {
  return emojiGlyphToImgHtml(emoji);
}

export function parseTextWithTwemoji(text: string): string {
  return splitTextWithEmoji(text)
    .map((seg) =>
      seg.type === 'text'
        ? escapeHtml(seg.value)
        : emojiGlyphToImgHtml(seg.value),
    )
    .join('');
}

const EMOJI_SEQUENCE_FALLBACK =
  /\p{Extended_Pictographic}(?:\u200D\p{Extended_Pictographic}|\uFE0F|\p{Emoji_Modifier})*/gu;

export type TextSegment =
  | { type: 'emoji'; value: string }
  | { type: 'text'; value: string };

export function splitTextWithEmoji(text: string): TextSegment[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segments: TextSegment[] = [];
    let textBuf = '';
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    for (const { segment } of seg.segment(text)) {
      if (isEmojiGrapheme(segment)) {
        if (textBuf) {
          segments.push({ type: 'text', value: textBuf });
          textBuf = '';
        }
        segments.push({ type: 'emoji', value: segment });
      } else {
        textBuf += segment;
      }
    }
    if (textBuf) segments.push({ type: 'text', value: textBuf });
    return segments;
  }

  const legacy: TextSegment[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  const re = new RegExp(EMOJI_SEQUENCE_FALLBACK.source, 'gu');
  while ((m = re.exec(text)) !== null) {
    if (m.index > lastIndex) {
      legacy.push({ type: 'text', value: text.slice(lastIndex, m.index) });
    }
    legacy.push({ type: 'emoji', value: m[0]! });
    lastIndex = m.index + m[0]!.length;
  }
  if (lastIndex < text.length) {
    legacy.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return legacy;
}
