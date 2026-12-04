/**
 * Emoji detection helpers — Echo parity for jumbo emoji-only messages.
 */

const CUSTOM_EMOJI_TOKEN_RE = /<a?:[^:>]+:\d+>/g;
const APP_ICON_TOKEN_RE = /<icon:[^>\n]{1,200}>/g;
const HAS_EMOJI_RE = /\p{Extended_Pictographic}/u;
const GRAPHEME_SEGMENTER: Intl.Segmenter | null =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

type TokenStrip = { tokenCount: number; remainder: string };

function stripEmojiLikeIdTokens(trimmed: string): TokenStrip {
  const custom = trimmed.match(CUSTOM_EMOJI_TOKEN_RE) ?? [];
  const icons = trimmed.match(APP_ICON_TOKEN_RE) ?? [];
  const remainder = trimmed
    .replace(CUSTOM_EMOJI_TOKEN_RE, '')
    .replace(APP_ICON_TOKEN_RE, '');
  return { tokenCount: custom.length + icons.length, remainder };
}

function countUnicodeEmojiOnlyWithSegmenter(
  trimmed: string,
  max: number,
): number | null {
  if (!GRAPHEME_SEGMENTER) return null;
  let count = 0;
  for (const part of GRAPHEME_SEGMENTER.segment(trimmed)) {
    const seg = part.segment;
    if (/^\s*$/.test(seg)) continue;
    count += 1;
    if (count > max) return null;
    if (!HAS_EMOJI_RE.test(seg)) return null;
  }
  return count > 0 ? count : 0;
}

function countUnicodeEmojiOnlyFallback(
  trimmed: string,
  max: number,
): number | null {
  const emojiSequence =
    /\p{Extended_Pictographic}(?:\u200D\p{Extended_Pictographic}|\uFE0F|\p{Emoji_Modifier})*/gu;
  const emojiMatches = trimmed.match(emojiSequence) ?? [];
  const withoutEmojiAndSpace = trimmed
    .replace(emojiSequence, '')
    .replace(/\s/g, '');
  if (withoutEmojiAndSpace.length > 0) return null;
  if (emojiMatches.length === 0 || emojiMatches.length > max) return null;
  return emojiMatches.length;
}

/** Count custom/app-icon tokens plus unicode emoji graphemes. */
export function countEmojiLikeGraphemes(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  const { tokenCount, remainder } = stripEmojiLikeIdTokens(trimmed);
  const remainderTrimmed = remainder.replace(/\s/g, '');
  if (!remainderTrimmed) return tokenCount;
  try {
    if (GRAPHEME_SEGMENTER) {
      let unicodeCount = 0;
      for (const part of GRAPHEME_SEGMENTER.segment(remainder)) {
        const seg = part.segment;
        if (/^\s*$/.test(seg)) continue;
        if (HAS_EMOJI_RE.test(seg)) unicodeCount += 1;
      }
      return tokenCount + unicodeCount;
    }
    const emojiSequence =
      /\p{Extended_Pictographic}(?:\u200D\p{Extended_Pictographic}|\uFE0F|\p{Emoji_Modifier})*/gu;
    const emojiMatches = remainder.match(emojiSequence) ?? [];
    return tokenCount + emojiMatches.length;
  } catch {
    return tokenCount;
  }
}

/**
 * True when content is emoji-only (1–12 graphemes).
 * Used to render jumbo 48px Twemoji in the chat UI (Echo parity).
 */
export function isEmojiOnlyUpTo12(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) return false;
  const { tokenCount, remainder } = stripEmojiLikeIdTokens(trimmed);
  const remainderHasNonSpace = remainder.replace(/\s/g, '').length > 0;
  if (!remainderHasNonSpace) return tokenCount > 0 && tokenCount <= 12;
  const remainingBudget = 12 - tokenCount;
  if (remainingBudget <= 0) return false;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      const n = countUnicodeEmojiOnlyWithSegmenter(remainder, remainingBudget);
      return n !== null && tokenCount + n > 0;
    }
    const n = countUnicodeEmojiOnlyFallback(remainder, remainingBudget);
    return n !== null && tokenCount + n > 0;
  } catch {
    try {
      const n = countUnicodeEmojiOnlyFallback(remainder, remainingBudget);
      return n !== null && tokenCount + n > 0;
    } catch {
      return false;
    }
  }
}
