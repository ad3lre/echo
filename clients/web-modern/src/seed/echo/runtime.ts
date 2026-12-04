import { hydrateSeedSnapshot } from '../hydrate';
import type { HydratedSeed, SeedSnapshot } from '../types';
import { buildEchoSnapshot } from './buildEchoSnapshot';

let cachedSnapshot: SeedSnapshot | null = null;
let cachedHydrated: HydratedSeed | null = null;

/** Active Echo mock snapshot (TS-built; replaceable via loadEchoSnapshot). */
export function getEchoSnapshot(): SeedSnapshot {
  if (!cachedSnapshot) cachedSnapshot = buildEchoSnapshot();
  return cachedSnapshot;
}

export function getEchoHydrated(): HydratedSeed {
  if (!cachedHydrated) {
    cachedHydrated = hydrateSeedSnapshot(getEchoSnapshot());
  }
  return cachedHydrated;
}

/** Low-level cache write (used by applyEchoImport to avoid cycles). */
export function setEchoSnapshotCache(
  snapshot: SeedSnapshot,
  hydrated?: HydratedSeed,
) {
  cachedSnapshot = snapshot;
  cachedHydrated = hydrated ?? hydrateSeedSnapshot(snapshot);
  return cachedHydrated;
}

/** Swap in an external JSON snapshot. */
export function loadEchoSnapshot(snapshot: SeedSnapshot) {
  return setEchoSnapshotCache(snapshot);
}

function isSeedSnapshot(json: unknown): json is SeedSnapshot {
  if (!json || typeof json !== 'object') return false;
  const row = json as SeedSnapshot;
  return (
    (row.version === 1 || row.version === 2) &&
    Array.isArray(row.members) &&
    Array.isArray(row.channels)
  );
}

/**
 * Fetch `/seed/echo-s5.json` when present.
 * v2 (Discord import) also rewires panel / forums / roles via applyEchoImport.
 */
export async function loadEchoSnapshotFromPublic(
  url = `${import.meta.env.BASE_URL}seed/echo-s5.json`,
): Promise<HydratedSeed> {
  try {
    const response = await fetch(url);
    if (!response.ok) return getEchoHydrated();
    const json: unknown = await response.json();
    if (!isSeedSnapshot(json)) return getEchoHydrated();
    if (json.version === 2) {
      const { applyEchoImport } = await import('../applyEchoImport');
      return applyEchoImport(json).hydrated;
    }
    return loadEchoSnapshot(json);
  } catch {
    return getEchoHydrated();
  }
}
