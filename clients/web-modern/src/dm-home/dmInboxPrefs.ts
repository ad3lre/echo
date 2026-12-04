/**
 * Favorite + hide + manual order prefs for the DM inbox.
 * Pattern matches notesStorage / reactionFavorites (localStorage + subscribe).
 */

const STORAGE_KEY = 'echo-modern-dm-inbox-prefs-v1';

type Prefs = {
  favorites: string[];
  hidden: string[];
  /** Manual order for non-favorite visible rows (after favorites). */
  order: string[];
};

type Listener = () => void;

const listeners = new Set<Listener>();

/** Seed favorites from demo rows that ship with `favorite: true`. */
const SEED_FAVORITES = ['dm-mia'];

const EMPTY: Prefs = {
  favorites: [...SEED_FAVORITES],
  hidden: [],
  order: [],
};

function asIdList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback];
  return value.filter(
    (id): id is string => typeof id === 'string' && id.length > 0,
  );
}

function load(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY, favorites: [...SEED_FAVORITES] };
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { ...EMPTY, favorites: [...SEED_FAVORITES] };
    }
    const record = parsed as Record<string, unknown>;
    return {
      favorites: asIdList(record.favorites, SEED_FAVORITES),
      hidden: asIdList(record.hidden, []),
      order: asIdList(record.order, []),
    };
  } catch {
    return { ...EMPTY, favorites: [...SEED_FAVORITES] };
  }
}

let prefs: Prefs = load();
let snapshot: Prefs = {
  favorites: [...prefs.favorites],
  hidden: [...prefs.hidden],
  order: [...prefs.order],
};

function refreshSnapshot() {
  snapshot = {
    favorites: [...prefs.favorites],
    hidden: [...prefs.hidden],
    order: [...prefs.order],
  };
}

function persist(next: Prefs) {
  prefs = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota / private mode */
  }
  refreshSnapshot();
  for (const listener of listeners) listener();
}

export function subscribeDmInboxPrefs(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stable snapshot for useSyncExternalStore. */
export function getDmInboxPrefs(): Prefs {
  return snapshot;
}

export function isDmFavorite(conversationId: string): boolean {
  return snapshot.favorites.includes(conversationId);
}

export function isDmHidden(conversationId: string): boolean {
  return snapshot.hidden.includes(conversationId);
}

export function toggleDmFavorite(conversationId: string) {
  const set = new Set(prefs.favorites);
  if (set.has(conversationId)) set.delete(conversationId);
  else set.add(conversationId);
  persist({ ...prefs, favorites: [...set] });
}

export function setDmFavorite(conversationId: string, favorite: boolean) {
  const set = new Set(prefs.favorites);
  if (favorite) set.add(conversationId);
  else set.delete(conversationId);
  persist({ ...prefs, favorites: [...set] });
}

export function hideDmConversation(conversationId: string) {
  if (prefs.hidden.includes(conversationId)) return;
  const favorites = prefs.favorites.filter((id) => id !== conversationId);
  const order = prefs.order.filter((id) => id !== conversationId);
  persist({
    favorites,
    hidden: [...prefs.hidden, conversationId],
    order,
  });
}

export function unhideDmConversation(conversationId: string) {
  if (!prefs.hidden.includes(conversationId)) return;
  persist({
    ...prefs,
    hidden: prefs.hidden.filter((id) => id !== conversationId),
  });
}

/** Persist manual order for the non-favorite inbox section. */
export function setDmInboxOrder(order: string[]) {
  const cleaned = order.filter(
    (id, index, list) =>
      typeof id === 'string' && id.length > 0 && list.indexOf(id) === index,
  );
  const same =
    cleaned.length === prefs.order.length &&
    cleaned.every((id, index) => prefs.order[index] === id);
  if (same) return;
  persist({ ...prefs, order: cleaned });
}

/** Move `fromId` to the position of `toId` within the current order list. */
export function reorderDmInbox(fromId: string, toId: string, base?: string[]) {
  if (fromId === toId) return;
  const list = base ?? prefs.order;
  if (!list.includes(fromId) || !list.includes(toId)) {
    const merged = [...list];
    if (!merged.includes(fromId)) merged.push(fromId);
    if (!merged.includes(toId)) merged.push(toId);
    const without = merged.filter((id) => id !== fromId);
    const at = without.indexOf(toId);
    if (at < 0) {
      setDmInboxOrder([...without, fromId]);
      return;
    }
    without.splice(at, 0, fromId);
    setDmInboxOrder(without);
    return;
  }
  const without = list.filter((id) => id !== fromId);
  const at = without.indexOf(toId);
  if (at < 0) return;
  without.splice(at, 0, fromId);
  setDmInboxOrder(without);
}
