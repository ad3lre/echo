/** Soft discovery tags — shared with server settings Overview. */
export const DISCOVERY_TAGS = [
  'community',
  'gaming',
  'art',
  'music',
  'tech',
  'friends',
] as const;

export type DiscoveryTag = (typeof DISCOVERY_TAGS)[number];

export function formatDiscoveryTag(tag: string): string {
  if (!tag) return tag;
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}
