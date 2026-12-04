import { parseSingleEmoji } from './twemoji';
import type { EmojiEntry } from './emojiTypes';

const KEY = 'echo-modern-emoji-recent-v1';
const MAX = 30;

type Stored = {
  emoji: string;
  name: string;
  slug: string;
};

type Listener = () => void;

let rows: Stored[] = load();
const listeners = new Set<Listener>();

function load(): Stored[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (row): row is Stored =>
          !!row &&
          typeof row === 'object' &&
          typeof (row as Stored).emoji === 'string',
      )
      .slice(-MAX);
  } catch {
    return [];
  }
}

function persist(next: Stored[]) {
  rows = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  for (const listener of listeners) listener();
}

export function subscribeRecentlyUsed(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getRecentlyUsedEntries(): EmojiEntry[] {
  return rows.map((row) => ({
    emoji: row.emoji,
    name: row.name,
    slug: row.slug,
    skin_tone_support: false,
    html: parseSingleEmoji(row.emoji),
  }));
}

export function addRecentlyUsed(emojiOrEntry: string | EmojiEntry) {
  const entry =
    typeof emojiOrEntry === 'string'
      ? {
          emoji: emojiOrEntry,
          name: emojiOrEntry,
          slug: `recent-${emojiOrEntry.codePointAt(0) ?? 0}`,
        }
      : {
          emoji: emojiOrEntry.emoji,
          name: emojiOrEntry.name,
          slug: emojiOrEntry.slug,
        };
  if (!entry.emoji) return;
  const without = rows.filter((row) => row.emoji !== entry.emoji);
  persist([...without, entry].slice(-MAX));
}
