/**
 * Action rail: four ordered slots, plus a recency slot.
 * The first four are the servers you keep (joined by default, pins, drag order).
 * Until those four are full, opening a server fills the next empty slot.
 * Once full, the fifth face is the latest open that isn’t already in the four.
 */

import { toast } from '../toast';

const STORAGE_KEY = 'echo-modern-rail-prefs-v1';

/** Fixed action-rail slots before the recency face. */
export const ACTION_RAIL_SLOT_COUNT = 4;

/** Matches `RAIL_SERVERS` seed ids in LeftRail (avoid circular import). */
const DEFAULT_JOINED = ['s5', 's1', 's2', 's4', 's6'];

type Prefs = {
  /** First four faces, in drag order. Shorter lists fill from joined servers. */
  slots: string[];
  /** Newest opened server first. */
  recent: string[];
  /** Joined servers the user removed from the four slots. */
  dismissed: string[];
  /** Explicit pins — star badge. Membership in the four is separate. */
  starred: string[];
};

type Listener = () => void;

const listeners = new Set<Listener>();

function sanitizeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const id = entry.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function load(): Prefs {
  const fallback: Prefs = {
    slots: DEFAULT_JOINED.slice(0, ACTION_RAIL_SLOT_COUNT),
    recent: DEFAULT_JOINED.slice(ACTION_RAIL_SLOT_COUNT),
    dismissed: [],
    starred: [],
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return fallback;
    const record = parsed as Record<string, unknown>;
    const legacyOrder = sanitizeIds(record.order);
    const slots = sanitizeIds(record.slots);
    const recent = sanitizeIds(record.recent);
    return {
      slots:
        slots.length > 0
          ? slots.slice(0, ACTION_RAIL_SLOT_COUNT)
          : (legacyOrder.length > 0 ? legacyOrder : fallback.slots).slice(
              0,
              ACTION_RAIL_SLOT_COUNT,
            ),
      recent:
        recent.length > 0
          ? recent
          : legacyOrder.slice(ACTION_RAIL_SLOT_COUNT).length > 0
            ? legacyOrder.slice(ACTION_RAIL_SLOT_COUNT)
            : fallback.recent,
      dismissed: sanitizeIds(record.dismissed),
      starred: sanitizeIds(record.starred),
    };
  } catch {
    return fallback;
  }
}

let prefs: Prefs = load();
let snapshot: Prefs = clonePrefs(prefs);

function clonePrefs(source: Prefs): Prefs {
  return {
    slots: [...source.slots],
    recent: [...source.recent],
    dismissed: [...source.dismissed],
    starred: [...source.starred],
  };
}

function refreshSnapshot() {
  snapshot = clonePrefs(prefs);
}

function persist(next: Prefs) {
  prefs = {
    slots: sanitizeIds(next.slots).slice(0, ACTION_RAIL_SLOT_COUNT),
    recent: sanitizeIds(next.recent).slice(0, 16),
    dismissed: sanitizeIds(next.dismissed),
    starred: sanitizeIds(next.starred),
  };
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...prefs,
        order: [...prefs.slots, ...prefs.recent],
      }),
    );
  } catch {
    /* ignore quota / private mode */
  }
  refreshSnapshot();
  for (const listener of listeners) listener();
}

export function subscribeRailPrefs(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Stable snapshot for useSyncExternalStore. */
export function getRailPrefs(): Prefs {
  return snapshot;
}

export type ActionRailLayout = {
  /** Up to four kept servers, in order. */
  slotIds: string[];
  /** Latest open that is not already in `slotIds`. */
  recencyId: string | null;
};

export function resolveActionRail(
  source: Prefs = prefs,
  joinedIds: readonly string[] = DEFAULT_JOINED,
): ActionRailLayout {
  const dismissed = new Set(source.dismissed);
  const joined = new Set(joinedIds);
  const restrictToJoined = joined.size > 0;
  const slotIds: string[] = [];
  const push = (id: string) => {
    if (!id || dismissed.has(id) || slotIds.includes(id)) return;
    // Drop stale seed/demo ids that aren’t in the current joined set.
    if (restrictToJoined && !joined.has(id)) return;
    if (slotIds.length >= ACTION_RAIL_SLOT_COUNT) return;
    slotIds.push(id);
  };
  for (const id of source.slots) push(id);
  for (const id of joinedIds) push(id);
  // Opened servers waiting for a kept slot fill empty faces before recency.
  for (const id of source.recent) push(id);
  const recencyId =
    source.recent.find(
      (id) =>
        id && !slotIds.includes(id) && (!restrictToJoined || joined.has(id)),
    ) ?? null;
  return { slotIds, recencyId };
}

export function isActionRailSlot(
  serverId: string,
  joinedIds: readonly string[] = DEFAULT_JOINED,
): boolean {
  return resolveActionRail(prefs, joinedIds).slotIds.includes(serverId);
}

/** @deprecated Use isActionRailSlot — kept for the rail star badge. */
export function isServerStarred(serverId: string): boolean {
  return prefs.starred.includes(serverId);
}

export function noteServerOpened(
  serverId: string,
  joinedIds: readonly string[] = DEFAULT_JOINED,
) {
  const id = serverId.trim();
  if (!id || id === 'home' || id === 'explore') return;

  const { slotIds } = resolveActionRail(prefs, joinedIds);
  const recent = [id, ...prefs.recent.filter((entry) => entry !== id)];

  // Fewer than four kept faces: open adds into the next empty slot.
  if (!slotIds.includes(id) && slotIds.length < ACTION_RAIL_SLOT_COUNT) {
    persist({
      ...prefs,
      slots: [...slotIds, id].slice(0, ACTION_RAIL_SLOT_COUNT),
      recent,
      dismissed: prefs.dismissed.filter((entry) => entry !== id),
    });
    return;
  }

  if (prefs.recent[0] === id) return;
  persist({
    ...prefs,
    recent,
  });
}

/**
 * Put `serverId` at the top of the four slots.
 * If the four were full, the last face is dismissed back to Other servers.
 * Returns false when it was already in the four.
 */
export function pinToActionRail(
  serverId: string,
  joinedIds: readonly string[] = DEFAULT_JOINED,
): boolean {
  const { slotIds } = resolveActionRail(prefs, joinedIds);
  if (slotIds.includes(serverId)) return false;
  const next = [serverId, ...slotIds.filter((id) => id !== serverId)].slice(
    0,
    ACTION_RAIL_SLOT_COUNT,
  );
  const evicted = slotIds.filter((id) => !next.includes(id));
  persist({
    ...prefs,
    slots: next,
    dismissed: [
      ...prefs.dismissed.filter((id) => id !== serverId && !next.includes(id)),
      ...evicted,
    ],
    starred: prefs.starred.includes(serverId)
      ? prefs.starred
      : [...prefs.starred, serverId],
  });
  return true;
}

/** Remove a server from the four. A dismissed joined server will not refill. */
export function unpinFromActionRail(
  serverId: string,
  joinedIds: readonly string[] = DEFAULT_JOINED,
): void {
  const { slotIds } = resolveActionRail(prefs, joinedIds);
  if (!slotIds.includes(serverId)) return;
  persist({
    ...prefs,
    slots: slotIds.filter((id) => id !== serverId),
    dismissed: prefs.dismissed.includes(serverId)
      ? prefs.dismissed
      : [...prefs.dismissed, serverId],
    starred: prefs.starred.filter((id) => id !== serverId),
  });
}

/**
 * Drag among the four slots.
 * Dropping the recency face onto a slot pins it there and shifts the rest.
 */
export function reorderActionRail(
  fromId: string,
  toId: string,
  joinedIds: readonly string[] = DEFAULT_JOINED,
): void {
  if (fromId === toId) return;
  const { slotIds, recencyId } = resolveActionRail(prefs, joinedIds);
  if (fromId === recencyId && slotIds.includes(toId)) {
    const without = slotIds.filter((id) => id !== fromId);
    const at = without.indexOf(toId);
    if (at < 0) return;
    without.splice(at, 0, fromId);
    const next = without.slice(0, ACTION_RAIL_SLOT_COUNT);
    const evicted = without.slice(ACTION_RAIL_SLOT_COUNT);
    persist({
      ...prefs,
      slots: next,
      dismissed: [
        ...prefs.dismissed.filter((id) => id !== fromId && !next.includes(id)),
        ...evicted,
      ],
      starred: prefs.starred.includes(fromId)
        ? prefs.starred
        : [...prefs.starred, fromId],
    });
    return;
  }
  if (!slotIds.includes(fromId) || !slotIds.includes(toId)) return;
  const without = slotIds.filter((id) => id !== fromId);
  const at = without.indexOf(toId);
  if (at < 0) return;
  without.splice(at, 0, fromId);
  persist({ ...prefs, slots: without });
}

export function removeServerFromRailPrefs(serverId: string) {
  persist({
    slots: prefs.slots.filter((id) => id !== serverId),
    recent: prefs.recent.filter((id) => id !== serverId),
    dismissed: prefs.dismissed.filter((id) => id !== serverId),
    starred: prefs.starred.filter((id) => id !== serverId),
  });
}

/** @deprecated Prefer pinToActionRail. */
export function appendServerToRailOrder(serverId: string) {
  pinToActionRail(serverId);
}

/** @deprecated Prefer reorderActionRail. */
export function reorderRailServers(fromId: string, toId: string): string[] {
  reorderActionRail(fromId, toId);
  return resolveActionRail().slotIds;
}

export function toggleStarredServer(
  serverId: string,
  joinedIds: readonly string[] = DEFAULT_JOINED,
): boolean {
  if (isActionRailSlot(serverId, joinedIds)) {
    unpinFromActionRail(serverId, joinedIds);
    return false;
  }
  const added = pinToActionRail(serverId, joinedIds);
  if (!added && !isActionRailSlot(serverId, joinedIds)) {
    toast('Could not pin that server to the action rail.', 'info');
  }
  return isActionRailSlot(serverId, joinedIds);
}
