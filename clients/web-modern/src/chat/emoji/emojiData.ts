import { getTwemojiSrc } from './twemoji';
import type { EmojiCategory, EmojiEntry } from './emojiTypes';

const CACHE_KEY = 'echo-modern-emoji-v3';

const categoryNavEmoji: Record<string, string> = {
  'Smileys & Emotion': '😀',
  'People & Body': '👋',
  'Animals & Nature': '🐶',
  'Food & Drink': '🍕',
  'Travel & Places': '✈️',
  Activities: '⚽',
  Objects: '💡',
  Symbols: '❤️',
  Flags: '🏳️',
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseEmoji(emoji: string): string {
  const src = getTwemojiSrc(emoji);
  if (!src) return emoji;
  const alt = escapeHtml(emoji);
  /* Precomputed HTML for the picker — avoids parse-on-render lag (Echo parity). */
  return `<img class="emoji" draggable="false" alt="${alt}" src="${escapeHtml(src)}" loading="lazy" decoding="async" width="64" height="64"/>`;
}

export function buildCategories(
  raw: Array<{
    name: string;
    slug: string;
    emojis: Omit<EmojiEntry, 'html'>[];
  }>,
): EmojiCategory[] {
  return raw.map((cat) => ({
    name: cat.name,
    slug: cat.slug,
    navIconHtml: parseEmoji(
      categoryNavEmoji[cat.name] ?? cat.emojis[0]?.emoji ?? '❓',
    ),
    emojis: cat.emojis.map((e) => ({
      ...e,
      kind: 'unicode',
      html: parseEmoji(e.emoji),
    })),
  }));
}

let categories: EmojiCategory[] = [];
let loadPromise: Promise<void> | null = null;

function loadFromCache(): EmojiCategory[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed as EmojiCategory[];
  } catch {
    return null;
  }
}

function writeCache(next: EmojiCategory[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
}

export async function ensureEmojiCategoriesLoaded(): Promise<EmojiCategory[]> {
  if (categories.length > 0) return categories;
  const cached = loadFromCache();
  if (cached?.length) {
    categories = cached;
    return categories;
  }
  if (!loadPromise) {
    loadPromise = (async () => {
      const mod = await import('unicode-emoji-json/data-by-group.json');
      const raw = mod.default as unknown as Array<{
        name: string;
        slug: string;
        emojis: Omit<EmojiEntry, 'html'>[];
      }>;
      categories = buildCategories(raw);
      writeCache(categories);
    })();
  }
  await loadPromise;
  return categories;
}

export function getEmojiCategories(): EmojiCategory[] {
  return categories;
}

/** Simple name/slug search over loaded unicode categories. */
export function searchEmojis(query: string, limit = 80): EmojiEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const out: EmojiEntry[] = [];
  for (const cat of categories) {
    for (const e of cat.emojis) {
      const hay = `${e.name} ${e.slug}`.toLowerCase();
      if (tokens.every((t) => hay.includes(t))) {
        out.push(e);
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}
