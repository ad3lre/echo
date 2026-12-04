import { useCallback, useSyncExternalStore } from 'react';
import type { MediaFavorite, MediaItem } from './types';

const STORAGE_KEY = 'echo-modern-media-favorites-v1';
const MAX_FAVORITES = 200;

type Listener = () => void;

let cache: MediaFavorite[] | null = null;
const listeners = new Set<Listener>();

function stableId(kind: MediaFavorite['kind'], sourceId: string, url: string) {
  const base = sourceId.trim() || url.trim();
  return `${kind}:${base}`;
}

function load(): MediaFavorite[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: MediaFavorite[] = [];
    for (const row of parsed) {
      if (!row || typeof row !== 'object') continue;
      const o = row as Partial<MediaFavorite>;
      if (o.kind !== 'gif' && o.kind !== 'image') continue;
      const url = typeof o.url === 'string' ? o.url.trim() : '';
      if (!url) continue;
      const thumbUrl =
        typeof o.thumbUrl === 'string' && o.thumbUrl.trim()
          ? o.thumbUrl.trim()
          : url;
      const id =
        typeof o.id === 'string' && o.id.trim()
          ? o.id.trim()
          : stableId(o.kind, '', url);
      out.push({
        id,
        kind: o.kind,
        url,
        thumbUrl,
        previewUrl:
          typeof o.previewUrl === 'string' && o.previewUrl.trim()
            ? o.previewUrl.trim()
            : undefined,
        title: typeof o.title === 'string' ? o.title : '',
        savedAt: typeof o.savedAt === 'number' ? o.savedAt : 0,
      });
    }
    return out.sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

function save(list: MediaFavorite[]) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(list.slice(0, MAX_FAVORITES)),
    );
  } catch {
    /* ignore quota */
  }
}

function getSnapshot(): MediaFavorite[] {
  if (!cache) cache = load();
  return cache;
}

function emit(next: MediaFavorite[]) {
  cache = next;
  save(next);
  for (const listener of listeners) listener();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function mediaItemToFavorite(item: MediaItem): MediaFavorite {
  return {
    id: stableId(item.kind, item.id, item.url),
    kind: item.kind,
    url: item.url,
    thumbUrl: item.thumbUrl || item.url,
    previewUrl: item.previewUrl || item.thumbUrl || item.url,
    title: item.title || (item.kind === 'gif' ? 'GIF' : 'Image'),
    savedAt: Date.now(),
  };
}

export function useMediaFavorites() {
  const items = useSyncExternalStore(subscribe, getSnapshot, () => []);

  const gifFavorites = items.filter((row) => row.kind === 'gif');
  const imageFavorites = items.filter((row) => row.kind === 'image');

  const isFavorite = useCallback(
    (id: string) => getSnapshot().some((row) => row.id === id),
    [items],
  );

  const toggleFavorite = useCallback((entry: MediaFavorite) => {
    const current = getSnapshot();
    if (current.some((row) => row.id === entry.id)) {
      emit(current.filter((row) => row.id !== entry.id));
      return;
    }
    emit(
      [
        { ...entry, savedAt: Date.now() },
        ...current.filter((row) => row.id !== entry.id),
      ].slice(0, MAX_FAVORITES),
    );
  }, []);

  return {
    items,
    gifFavorites,
    imageFavorites,
    isFavorite,
    toggleFavorite,
  };
}
