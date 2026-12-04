import type { ChannelKindForIcon } from './channelIcons';

export type ChannelDirectoryEntry = {
  id: string;
  name: string;
  type: ChannelKindForIcon;
  iconKey?: string;
};

const byName = new Map<string, ChannelDirectoryEntry>();

function norm(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-');
}

/** Replace the live channel name → icon lookup used by mention glyphs. */
export function setChannelDirectory(entries: ChannelDirectoryEntry[]) {
  byName.clear();
  for (const entry of entries) {
    byName.set(norm(entry.name), entry);
    byName.set(norm(entry.name.replace(/-/g, ' ')), entry);
  }
}

export function lookupChannelByName(
  name: string,
): ChannelDirectoryEntry | undefined {
  const key = norm(name);
  return (
    byName.get(key) ??
    byName.get(norm(name.replace(/-/g, ' '))) ??
    byName.get(norm(name.replace(/\s+/g, '-')))
  );
}

export function listChannelDirectory(): ChannelDirectoryEntry[] {
  const seen = new Set<string>();
  const out: ChannelDirectoryEntry[] = [];
  for (const entry of byName.values()) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    out.push(entry);
  }
  return out;
}
