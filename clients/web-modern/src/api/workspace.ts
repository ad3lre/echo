import { echoFetch } from './http';

export type LiveServer = {
  id: string;
  name: string;
  iconUrl: string;
  bannerUrl: string;
  description?: string;
};

export type LiveChannel = {
  id: string;
  name: string;
  type?: string;
  voiceParticipantIds?: string[];
};

export type LiveCategory = {
  id: string;
  name: string;
  channels?: LiveChannel[];
  textChannels?: LiveChannel[];
  voiceChannels?: LiveChannel[];
  forumChannels?: LiveChannel[];
};

export type LiveMember = {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  status?: 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE';
  isDiscordShadow?: boolean;
  roleIds?: string[];
};

export type LiveWorkspace = {
  servers: LiveServer[];
  categoriesByServer: Record<string, LiveCategory[]>;
  membersByServer: Record<string, LiveMember[]>;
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

function normalizePresence(
  value: unknown,
): 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE' | undefined {
  const raw = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (
    raw === 'ONLINE' ||
    raw === 'AWAY' ||
    raw === 'DND' ||
    raw === 'OFFLINE'
  ) {
    return raw;
  }
  return undefined;
}

function normalizeChannel(raw: unknown): LiveChannel | null {
  const rec = asRecord(raw);
  const id = readString(rec, 'id');
  const name = readString(rec, 'name');
  if (!id || !name) return null;
  const voiceParticipantIds = Array.isArray(rec.voiceParticipantIds)
    ? rec.voiceParticipantIds.filter(
        (id): id is string => typeof id === 'string',
      )
    : Array.isArray(rec.voice_participant_ids)
      ? rec.voice_participant_ids.filter(
          (id): id is string => typeof id === 'string',
        )
      : undefined;
  return {
    id,
    name,
    type: readString(rec, 'type') || undefined,
    ...(voiceParticipantIds?.length ? { voiceParticipantIds } : {}),
  };
}

function normalizeCategory(raw: unknown): LiveCategory | null {
  const rec = asRecord(raw);
  const id = readString(rec, 'id');
  const name = readString(rec, 'name');
  if (!id) return null;
  const channels = Array.isArray(rec.channels)
    ? rec.channels.map(normalizeChannel).filter(Boolean)
    : [];
  const textChannels = Array.isArray(rec.textChannels)
    ? rec.textChannels.map(normalizeChannel).filter(Boolean)
    : channels.filter(
        (ch) => !ch?.type || ch.type === 'text' || ch.type === 'TEXT',
      );
  const voiceChannels = Array.isArray(rec.voiceChannels)
    ? rec.voiceChannels.map(normalizeChannel).filter(Boolean)
    : channels.filter((ch) => ch?.type === 'voice' || ch?.type === 'VOICE');
  const forumChannels = Array.isArray(rec.forumChannels)
    ? rec.forumChannels.map(normalizeChannel).filter(Boolean)
    : channels.filter((ch) => ch?.type === 'forum' || ch?.type === 'FORUM');
  return {
    id,
    name: name || 'Category',
    channels: channels as LiveChannel[],
    textChannels: textChannels as LiveChannel[],
    voiceChannels: voiceChannels as LiveChannel[],
    forumChannels: forumChannels as LiveChannel[],
  };
}

function normalizeMember(raw: unknown): LiveMember | null {
  const rec = asRecord(raw);
  const id = readString(rec, 'userId', 'user_id', 'id');
  if (!id) return null;
  const roleIds = Array.isArray(rec.roleIds)
    ? rec.roleIds.filter((id): id is string => typeof id === 'string')
    : Array.isArray(rec.role_ids)
      ? rec.role_ids.filter((id): id is string => typeof id === 'string')
      : undefined;
  return {
    id,
    name:
      readString(rec, 'name', 'displayName', 'display_name', 'username') || id,
    username: readString(rec, 'username') || undefined,
    avatarUrl: readString(rec, 'pfp', 'avatarUrl', 'avatar_url') || undefined,
    status:
      normalizePresence(
        rec.status ?? rec.presence ?? rec.presenceStatus ?? rec.presence_status,
      ) ?? 'OFFLINE',
    isDiscordShadow:
      rec.isDiscordShadow === true || rec.is_discord_shadow === true,
    ...(roleIds?.length ? { roleIds } : {}),
  };
}

export async function fetchLiveWorkspace(): Promise<LiveWorkspace> {
  const raw = asRecord(await echoFetch('/workspace?memberDetail=roster'));
  const serversRaw = Array.isArray(raw.servers) ? raw.servers : [];
  const catsRaw = asRecord(raw.categoriesByServer ?? raw.categories_by_server);
  const membersRaw = asRecord(raw.membersByServer ?? raw.members_by_server);
  const servers: LiveServer[] = serversRaw
    .map((row) => {
      const rec = asRecord(row);
      return {
        id: readString(rec, 'id'),
        name: readString(rec, 'name') || 'Server',
        iconUrl: readString(rec, 'iconUrl', 'icon_url', 'imageUrl', 'pfp'),
        bannerUrl: readString(rec, 'bannerUrl', 'banner_url', 'bannerImageUrl'),
        description: readString(rec, 'description') || undefined,
      };
    })
    .filter((row) => row.id);

  const categoriesByServer: Record<string, LiveCategory[]> = {};
  const membersByServer: Record<string, LiveMember[]> = {};
  for (const server of servers) {
    const list = Array.isArray(catsRaw[server.id]) ? catsRaw[server.id] : [];
    categoriesByServer[server.id] = (list as unknown[])
      .map(normalizeCategory)
      .filter((row): row is LiveCategory => Boolean(row));
    const members = Array.isArray(membersRaw[server.id])
      ? membersRaw[server.id]
      : [];
    membersByServer[server.id] = (members as unknown[])
      .map(normalizeMember)
      .filter((row): row is LiveMember => Boolean(row));
  }

  return { servers, categoriesByServer, membersByServer };
}
