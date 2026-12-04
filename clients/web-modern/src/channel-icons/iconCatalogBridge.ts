/**
 * Thin bridge so channel glyph resolve does not pull the full 500+ SVG catalog
 * into the initial bundle. The real catalog registers itself when loaded.
 */

export type IconCatalogEntry = {
  id: string;
  url: string;
  label: string;
};

type CatalogApi = {
  getIconUrlByFilename: (filename: string) => string | undefined;
  getIconFilenameByUrl: (url: string) => string | undefined;
  isCatalogLoaded: () => boolean;
  getAllIconCatalogEntries: () => IconCatalogEntry[];
  searchIconCatalog: (query: string, limit?: number) => IconCatalogEntry[];
  ensureIconCatalogLoadedSync: () => number;
};

let api: CatalogApi | null = null;

export function registerIconCatalog(next: CatalogApi): void {
  api = next;
}

export function isCatalogLoaded(): boolean {
  return api?.isCatalogLoaded() ?? false;
}

export function getIconUrlByFilename(filename: string): string | undefined {
  return api?.getIconUrlByFilename(filename);
}

export function getIconFilenameByUrl(url: string): string | undefined {
  return api?.getIconFilenameByUrl(url);
}

export function getAllIconCatalogEntries(): IconCatalogEntry[] {
  return api?.getAllIconCatalogEntries() ?? [];
}

export function searchIconCatalog(
  query: string,
  limit = 120,
): IconCatalogEntry[] {
  return api?.searchIconCatalog(query, limit) ?? [];
}

export function ensureIconCatalogLoadedSync(): number {
  return api?.ensureIconCatalogLoadedSync() ?? 0;
}

/** Dynamically loads the full catalog chunk (picker / settings only). */
export async function ensureIconCatalogLoaded(): Promise<void> {
  if (api?.isCatalogLoaded()) return;
  await import('./iconCatalog');
}
