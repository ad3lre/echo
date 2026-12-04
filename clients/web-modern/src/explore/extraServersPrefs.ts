/**
 * Soft folders + in-panel pins for Other servers (ExtraServersPanel).
 * localStorage + subscribe — same pattern as dmInboxPrefs.
 */

const STORAGE_KEY = 'echo-modern-extra-servers-prefs-v1';

export type ExtraServerFolder = {
  id: string;
  name: string;
  /** Server ids grouped into this folder. */
  serverIds: string[];
};

type Prefs = {
  folders: ExtraServerFolder[];
  /** Soft-pinned overflow faces shown in the ExtraServersPanel strip. */
  pinnedIds: string[];
  /** Collapsed folder ids. */
  collapsedIds: string[];
  /** Ungrouped row order. Missing ids append in catalog order. */
  looseOrder: string[];
};

type Listener = () => void;

const listeners = new Set<Listener>();

/** Soft demo seed so folders / pin strip are visible on first open. */
const SEED: Prefs = {
  folders: [
    {
      id: 'f-studio',
      name: 'Studio',
      serverIds: ['s8'],
    },
  ],
  pinnedIds: ['s3'],
  collapsedIds: [],
  looseOrder: [],
};

function sanitizeFolders(raw: unknown): ExtraServerFolder[] {
  if (!Array.isArray(raw)) return [...SEED.folders];
  const out: ExtraServerFolder[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const id = typeof row.id === 'string' ? row.id : '';
    const name = typeof row.name === 'string' ? row.name.trim() : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const serverIds = Array.isArray(row.serverIds)
      ? row.serverIds.filter(
          (sid): sid is string => typeof sid === 'string' && sid.length > 0,
        )
      : [];
    out.push({ id, name, serverIds });
  }
  return out;
}

function sanitizeIds(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  return raw.filter(
    (id): id is string => typeof id === 'string' && id.length > 0,
  );
}

function load(): Prefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(SEED);
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return structuredClone(SEED);
    const record = parsed as Record<string, unknown>;
    return {
      folders: sanitizeFolders(record.folders),
      pinnedIds: sanitizeIds(record.pinnedIds, SEED.pinnedIds),
      collapsedIds: sanitizeIds(record.collapsedIds, []),
      looseOrder: sanitizeIds(record.looseOrder, []),
    };
  } catch {
    return structuredClone(SEED);
  }
}

let prefs: Prefs = load();
let snapshot: Prefs = {
  folders: prefs.folders.map((folder) => ({
    ...folder,
    serverIds: [...folder.serverIds],
  })),
  pinnedIds: [...prefs.pinnedIds],
  collapsedIds: [...prefs.collapsedIds],
  looseOrder: [...prefs.looseOrder],
};

function refreshSnapshot() {
  snapshot = {
    folders: prefs.folders.map((folder) => ({
      ...folder,
      serverIds: [...folder.serverIds],
    })),
    pinnedIds: [...prefs.pinnedIds],
    collapsedIds: [...prefs.collapsedIds],
    looseOrder: [...prefs.looseOrder],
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

export function subscribeExtraServersPrefs(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Stable snapshot for useSyncExternalStore. */
export function getExtraServersPrefs(): Prefs {
  return snapshot;
}

function makeFolderId(): string {
  return `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createExtraServerFolder(
  name: string,
): ExtraServerFolder | null {
  const trimmed = name.trim().slice(0, 28);
  if (!trimmed) return null;
  const folder: ExtraServerFolder = {
    id: makeFolderId(),
    name: trimmed,
    serverIds: [],
  };
  persist({
    ...prefs,
    folders: [...prefs.folders, folder],
  });
  return folder;
}

export function renameExtraServerFolder(folderId: string, name: string): void {
  const trimmed = name.trim().slice(0, 28);
  if (!trimmed) return;
  persist({
    ...prefs,
    folders: prefs.folders.map((folder) =>
      folder.id === folderId ? { ...folder, name: trimmed } : folder,
    ),
  });
}

export function deleteExtraServerFolder(folderId: string): void {
  persist({
    ...prefs,
    folders: prefs.folders.filter((folder) => folder.id !== folderId),
    collapsedIds: prefs.collapsedIds.filter((id) => id !== folderId),
  });
}

/** Move a server into a folder (or clear folder membership with null). */
export function assignServerToFolder(
  serverId: string,
  folderId: string | null,
): void {
  persist({
    ...prefs,
    folders: prefs.folders.map((folder) => {
      const without = folder.serverIds.filter((id) => id !== serverId);
      if (folderId && folder.id === folderId) {
        return { ...folder, serverIds: [...without, serverId] };
      }
      return { ...folder, serverIds: without };
    }),
  });
}

export function toggleExtraServerSoftPin(serverId: string): boolean {
  const has = prefs.pinnedIds.includes(serverId);
  const pinnedIds = has
    ? prefs.pinnedIds.filter((id) => id !== serverId)
    : [...prefs.pinnedIds, serverId];
  persist({ ...prefs, pinnedIds });
  return !has;
}

export function setExtraServerSoftPinned(
  serverId: string,
  pinned: boolean,
): void {
  const has = prefs.pinnedIds.includes(serverId);
  if (has === pinned) return;
  persist({
    ...prefs,
    pinnedIds: pinned
      ? [...prefs.pinnedIds, serverId]
      : prefs.pinnedIds.filter((id) => id !== serverId),
  });
}

export function toggleExtraServerFolderCollapsed(folderId: string): void {
  const has = prefs.collapsedIds.includes(folderId);
  persist({
    ...prefs,
    collapsedIds: has
      ? prefs.collapsedIds.filter((id) => id !== folderId)
      : [...prefs.collapsedIds, folderId],
  });
}

/** Drop stale server ids that no longer exist in overflow. */
export function pruneExtraServersPrefs(validIds: ReadonlySet<string>): void {
  const nextFolders = prefs.folders.map((folder) => ({
    ...folder,
    serverIds: folder.serverIds.filter((id) => validIds.has(id)),
  }));
  const nextPinned = prefs.pinnedIds.filter((id) => validIds.has(id));
  const nextLoose = prefs.looseOrder.filter((id) => validIds.has(id));
  const foldersChanged =
    nextFolders.length !== prefs.folders.length ||
    nextFolders.some(
      (folder, index) =>
        folder.serverIds.join(',') !==
        prefs.folders[index]!.serverIds.join(','),
    );
  const pinnedChanged = nextPinned.join(',') !== prefs.pinnedIds.join(',');
  const looseChanged = nextLoose.join(',') !== prefs.looseOrder.join(',');
  if (!foldersChanged && !pinnedChanged && !looseChanged) return;
  persist({
    ...prefs,
    folders: nextFolders,
    pinnedIds: nextPinned,
    looseOrder: nextLoose,
  });
}

/**
 * Move a server into a folder or the ungrouped list.
 * `orderedIds` is the destination list after the move, including `serverId`.
 */
export function placeExtraServer(
  serverId: string,
  folderId: string | null,
  orderedIds: readonly string[],
): void {
  const nextOrder = orderedIds.filter(
    (id, index) => id.length > 0 && orderedIds.indexOf(id) === index,
  );
  const withServer = nextOrder.includes(serverId)
    ? nextOrder
    : [...nextOrder, serverId];
  persist({
    ...prefs,
    folders: prefs.folders.map((folder) => {
      const without = folder.serverIds.filter((id) => id !== serverId);
      if (folderId && folder.id === folderId) {
        return { ...folder, serverIds: withServer };
      }
      return { ...folder, serverIds: without };
    }),
    looseOrder: folderId
      ? prefs.looseOrder.filter((id) => id !== serverId)
      : withServer,
  });
}
