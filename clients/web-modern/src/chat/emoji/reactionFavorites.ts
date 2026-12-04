/**
 * Quick-reaction bar: last 3 distinct reaction emojis (MRU).
 * Empty history falls back to unicode picker recents, then defaults.
 */

import { getRecentlyUsedEntries, subscribeRecentlyUsed } from './recentlyUsed';

const STORAGE_KEY = 'echo-modern-reaction-favorites-v1';
const TOP_COUNT = 3;

export const DEFAULT_QUICK_REACTION_EMOJIS = ['👍', '❤️', '😂'] as const;

type Listener = () => void;

let mru: string[] = load();
const listeners = new Set<Listener>();
/** Stable snapshot for useSyncExternalStore — same ref until contents change. */
let snapshot: string[] = computeQuickReactionEmojis();

function load(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((row): row is string => typeof row === 'string' && row.length > 0)
      .slice(0, TOP_COUNT);
  } catch {
    return [];
  }
}

function sameList(a: string[], b: string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

function computeQuickReactionEmojis(): string[] {
  if (mru.length > 0) return mru.slice(0, TOP_COUNT);
  const fromRecent = fromPickerRecents();
  if (fromRecent.length > 0) return fromRecent;
  return [...DEFAULT_QUICK_REACTION_EMOJIS];
}

function refreshSnapshot() {
  const next = computeQuickReactionEmojis();
  if (!sameList(snapshot, next)) snapshot = next;
}

function persist(next: string[]) {
  mru = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  refreshSnapshot();
  for (const listener of listeners) listener();
}

function pushMru(current: string[], emoji: string): string[] {
  return [emoji, ...current.filter((row) => row !== emoji)].slice(0, TOP_COUNT);
}

function fromPickerRecents(): string[] {
  const recent = getRecentlyUsedEntries();
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = recent.length - 1; i >= 0 && out.length < TOP_COUNT; i--) {
    const emoji = recent[i]?.emoji;
    if (!emoji || seen.has(emoji)) continue;
    seen.add(emoji);
    out.push(emoji);
  }
  return out;
}

export function subscribeReactionFavorites(listener: Listener): () => void {
  listeners.add(listener);
  const unsubRecent = subscribeRecentlyUsed(() => {
    refreshSnapshot();
    listener();
  });
  return () => {
    listeners.delete(listener);
    unsubRecent();
  };
}

/** Cached list — safe for useSyncExternalStore getSnapshot. */
export function getQuickReactionEmojis(): string[] {
  return snapshot;
}

export function recordReactionFavorite(emoji: string) {
  if (!emoji) return;
  persist(pushMru(mru, emoji));
}

export function removeReactionFavorite(emoji: string) {
  if (!emoji) return;
  const next = mru.filter((row) => row !== emoji);
  if (next.length === mru.length) return;
  persist(next);
}
