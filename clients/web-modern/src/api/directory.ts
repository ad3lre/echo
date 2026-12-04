import { echoFetch } from './http';
import { resolveMediaUrl } from '../media';
import type { ExploreListing } from '../explore/demoExplore';

export type DirectoryServer = {
  id: string;
  name: string;
  iconUrl: string;
  bannerUrl: string;
  description: string;
  tags: string[];
  createdAt?: string;
  memberCount: number;
  voiceParticipantCount: number;
  lastVoiceActivityAt?: string;
  lastChatActivityAt?: string;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function readString(rec: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function readNumber(rec: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      const n = Number(value);
      if (Number.isFinite(n)) return n;
    }
  }
  return 0;
}

function normalizeDirectoryServer(raw: unknown): DirectoryServer | null {
  const rec = asRecord(raw);
  const id = readString(rec, 'id');
  if (!id) return null;
  const tags = Array.isArray(rec.tags)
    ? rec.tags.filter((t): t is string => typeof t === 'string' && !!t.trim())
    : [];
  return {
    id,
    name: readString(rec, 'name') || 'Server',
    iconUrl: readString(rec, 'iconUrl', 'icon_url', 'imageUrl', 'pfp'),
    bannerUrl: readString(rec, 'bannerUrl', 'banner_url', 'bannerImageUrl'),
    description: readString(rec, 'description'),
    tags,
    createdAt: readString(rec, 'createdAt', 'created_at') || undefined,
    memberCount: readNumber(rec, 'memberCount', 'member_count'),
    voiceParticipantCount: readNumber(
      rec,
      'voiceParticipantCount',
      'voice_participant_count',
    ),
    lastVoiceActivityAt:
      readString(rec, 'lastVoiceActivityAt', 'last_voice_activity_at') ||
      undefined,
    lastChatActivityAt:
      readString(rec, 'lastChatActivityAt', 'last_chat_activity_at') ||
      undefined,
  };
}

export async function fetchDirectoryServers(): Promise<DirectoryServer[]> {
  const raw = asRecord(await echoFetch('/directory/servers'));
  const list = Array.isArray(raw.servers) ? raw.servers : [];
  return list
    .map(normalizeDirectoryServer)
    .filter((row): row is DirectoryServer => Boolean(row));
}

/** Map live directory rows into Explore UI listings. */
export function directoryToExploreListings(
  rows: DirectoryServer[],
  joinedIds: ReadonlySet<string> | readonly string[] = [],
): ExploreListing[] {
  const joined =
    joinedIds instanceof Set
      ? joinedIds
      : new Set([...joinedIds].filter(Boolean));
  const ranked = [...rows].sort((a, b) => b.memberCount - a.memberCount);
  const featuredId = ranked[0]?.id;

  return rows.map((row) => {
    const activity =
      row.memberCount +
      row.voiceParticipantCount * 12 +
      (row.lastChatActivityAt ? 40 : 0) +
      (row.lastVoiceActivityAt ? 80 : 0);
    return {
      id: row.id,
      name: row.name,
      blurb: row.description || 'Community on Echo.',
      tags: row.tags,
      memberCount: row.memberCount,
      onlineCount: undefined,
      activity,
      voiceOccupancy: row.voiceParticipantCount,
      joinedAt:
        row.lastChatActivityAt ||
        row.lastVoiceActivityAt ||
        row.createdAt ||
        undefined,
      iconSrc: resolveMediaUrl(row.iconUrl) || '',
      bannerSrc: resolveMediaUrl(row.bannerUrl) || '',
      joined: joined.has(row.id),
      featured: row.id === featuredId,
      recommended: row.memberCount >= 20 || row.id === featuredId,
    };
  });
}
