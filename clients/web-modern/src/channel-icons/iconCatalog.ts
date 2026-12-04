/**
 * Full Echo icon set — Vite glob of SVGs under src/assets/icons/.
 * Loaded on demand via ensureIconCatalogLoaded() so the initial shell
 * does not pay for ~500 icon URL modules.
 */

import {
  registerIconCatalog,
  type IconCatalogEntry,
} from './iconCatalogBridge';

const modules = import.meta.glob('../assets/icons/**/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
}) as Record<string, string>;

let urlByFileName: Map<string, string> | null = null;
let fileNameByUrl: Map<string, string> | null = null;
let cachedEntries: IconCatalogEntry[] | null = null;

function buildMaps(): void {
  if (urlByFileName && urlByFileName.size > 0) return;
  const map = new Map<string, string>();
  const byUrl = new Map<string, string>();
  for (const [path, url] of Object.entries(modules)) {
    if (typeof url !== 'string' || !url) continue;
    const name = path.split('/').pop();
    if (!name) continue;
    map.set(name, url);
    byUrl.set(url, name);
  }
  urlByFileName = map;
  fileNameByUrl = byUrl;
  cachedEntries = null;
}

function ensureIconCatalogLoadedSync(): number {
  buildMaps();
  return urlByFileName?.size ?? 0;
}

function isCatalogLoaded(): boolean {
  return (urlByFileName?.size ?? 0) > 0;
}

function getIconUrlByFilename(filename: string): string | undefined {
  if (!urlByFileName) buildMaps();
  return urlByFileName?.get(filename);
}

function getIconFilenameByUrl(url: string): string | undefined {
  if (!url) return undefined;
  if (!fileNameByUrl) buildMaps();
  return fileNameByUrl?.get(url);
}

function filenameToLabel(name: string): string {
  return name.replace(/\.svg$/i, '').trim();
}

function getAllIconCatalogEntries(): IconCatalogEntry[] {
  if (!urlByFileName) buildMaps();
  if (!urlByFileName?.size) return [];
  if (cachedEntries) return cachedEntries;
  const list: IconCatalogEntry[] = [];
  for (const [fileName, url] of urlByFileName.entries()) {
    list.push({
      id: fileName,
      url,
      label: filenameToLabel(fileName),
    });
  }
  cachedEntries = list;
  return cachedEntries;
}

function searchIconCatalog(query: string, limit = 120): IconCatalogEntry[] {
  const q = query.trim().toLowerCase();
  const all = getAllIconCatalogEntries();
  if (!q) return all.slice(0, limit);
  const tokens = q.split(/\s+/).filter(Boolean);
  const out: IconCatalogEntry[] = [];
  for (const entry of all) {
    const hay = `${entry.label} ${entry.id}`.toLowerCase();
    if (tokens.every((t) => hay.includes(t))) {
      out.push(entry);
      if (out.length >= limit) break;
    }
  }
  return out;
}

registerIconCatalog({
  getIconUrlByFilename,
  getIconFilenameByUrl,
  isCatalogLoaded,
  getAllIconCatalogEntries,
  searchIconCatalog,
  ensureIconCatalogLoadedSync,
});

// Eagerly build maps once this chunk has been fetched.
ensureIconCatalogLoadedSync();

export {
  ensureIconCatalogLoadedSync,
  getAllIconCatalogEntries,
  getIconFilenameByUrl,
  getIconUrlByFilename,
  isCatalogLoaded,
  searchIconCatalog,
  type IconCatalogEntry,
};
