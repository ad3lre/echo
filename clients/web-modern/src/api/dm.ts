import { echoFetch } from './http';
import { resolveMediaUrl } from '../media';
import type { PresenceStatus } from '../avatars';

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

export type LiveDmThread = {
  id: string;
  channelId: string;
  name: string;
  avatarSrc?: string;
  peerUserId?: string;
  peerDiscordId?: string;
  isGroup: boolean;
  preview?: string;
  updatedAt?: string;
  status?: PresenceStatus;
};

export type LiveFriend = {
  peerId: string;
  status: PresenceStatus;
  name?: string;
  avatarSrc?: string;
  username?: string;
};

function normalizePresence(value: unknown): PresenceStatus {
  const raw = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (
    raw === 'ONLINE' ||
    raw === 'AWAY' ||
    raw === 'DND' ||
    raw === 'OFFLINE'
  ) {
    return raw;
  }
  return 'OFFLINE';
}

export async function fetchDmThreads(): Promise<LiveDmThread[]> {
  const raw = asRecord(await echoFetch('/dm/threads'));
  const list = Array.isArray(raw.threads) ? raw.threads : [];
  const out: LiveDmThread[] = [];
  for (const row of list) {
    const rec = asRecord(row);
    const channelId = readString(rec, 'channelId', 'id');
    if (!channelId) continue;
    const peer = asRecord(rec.peer ?? rec.user);
    const name =
      readString(rec, 'name', 'displayName', 'title') ||
      readString(peer, 'displayName', 'username', 'name') ||
      'Direct message';
    out.push({
      id: channelId,
      channelId,
      name,
      avatarSrc: resolveMediaUrl(
        readString(rec, 'pfp', 'iconUrl', 'avatarUrl', 'avatarSrc') ||
          readString(peer, 'pfp', 'avatarUrl', 'imageUrl'),
      ),
      peerUserId:
        readString(rec, 'peerUserId', 'peerId') ||
        readString(peer, 'id') ||
        undefined,
      peerDiscordId:
        readString(rec, 'peerDiscordId', 'peer_discord_id') ||
        readString(peer, 'discordId', 'discord_id') ||
        undefined,
      isGroup: Boolean(rec.isGroup || rec.group || rec.kind === 'group'),
      preview:
        readString(rec, 'preview', 'lastMessage', 'snippet') || undefined,
      updatedAt:
        readString(rec, 'updatedAt', 'lastMessageAt', 'createdAt') || undefined,
      status: normalizePresence(
        rec.presence ??
          rec.presenceStatus ??
          rec.presence_status ??
          rec.status ??
          peer.presence ??
          peer.status,
      ),
    });
  }
  return out;
}

export async function openDm(
  peerUserId: string,
): Promise<{ channelId: string; peerUserId: string }> {
  const raw = asRecord(
    await echoFetch('/dm/open', {
      method: 'POST',
      body: JSON.stringify({ peerUserId }),
    }),
  );
  return {
    channelId: readString(raw, 'channelId'),
    peerUserId: readString(raw, 'peerUserId') || peerUserId,
  };
}

export async function fetchFriends(): Promise<LiveFriend[]> {
  const raw = asRecord(await echoFetch('/friends'));
  const list = Array.isArray(raw.friends) ? raw.friends : [];
  const out: LiveFriend[] = [];
  for (const row of list) {
    const rec = asRecord(row);
    const peerId = readString(rec, 'peerId', 'id', 'userId');
    if (!peerId) continue;
    out.push({
      peerId,
      status: normalizePresence(
        rec.presence ?? rec.presenceStatus ?? rec.presence_status ?? rec.status,
      ),
      name: readString(rec, 'name', 'displayName', 'username') || undefined,
      username: readString(rec, 'username') || undefined,
      avatarSrc: resolveMediaUrl(
        readString(rec, 'pfp', 'avatarUrl', 'imageUrl'),
      ),
    });
  }
  return out;
}

export async function fetchFriendRequests(): Promise<{
  incoming: { id: string; fromUserId: string }[];
  outgoing: { id: string; toUserId: string }[];
}> {
  const raw = asRecord(await echoFetch('/friends/requests'));
  const incoming = Array.isArray(raw.incoming)
    ? raw.incoming
        .map((row) => {
          const rec = asRecord(row);
          const id = readString(rec, 'id');
          const fromUserId = readString(rec, 'fromUserId', 'from_user_id');
          return id && fromUserId ? { id, fromUserId } : null;
        })
        .filter((row): row is { id: string; fromUserId: string } =>
          Boolean(row),
        )
    : [];
  const outgoing = Array.isArray(raw.outgoing)
    ? raw.outgoing
        .map((row) => {
          const rec = asRecord(row);
          const id = readString(rec, 'id');
          const toUserId = readString(rec, 'toUserId', 'to_user_id');
          return id && toUserId ? { id, toUserId } : null;
        })
        .filter((row): row is { id: string; toUserId: string } => Boolean(row))
    : [];
  return { incoming, outgoing };
}

async function friendAction(path: string, peerId: string): Promise<void> {
  await echoFetch(path, {
    method: 'POST',
    body: JSON.stringify({ peerId }),
  });
}

export const requestFriend = (peerId: string) =>
  friendAction('/friends/request', peerId);
export const acceptFriend = (peerId: string) =>
  friendAction('/friends/accept', peerId);
export const declineFriend = (peerId: string) =>
  friendAction('/friends/decline', peerId);
export const cancelFriendRequest = (peerId: string) =>
  friendAction('/friends/cancel', peerId);
export const removeFriend = (peerId: string) =>
  friendAction('/friends/remove', peerId);

export type MentionInboxRow = {
  id: string;
  serverId?: string;
  channelId?: string;
  messageId?: string;
  preview?: string;
  createdAt?: string;
  actorName?: string;
};

export async function fetchMentionInbox(
  limit = 40,
): Promise<MentionInboxRow[]> {
  const raw = asRecord(
    await echoFetch(
      `/attention/mentions?limit=${encodeURIComponent(String(limit))}`,
    ),
  );
  const list = Array.isArray(raw.rows) ? raw.rows : [];
  const out: MentionInboxRow[] = [];
  for (const row of list) {
    const rec = asRecord(row);
    const id = readString(rec, 'id', 'messageId');
    if (!id) continue;
    out.push({
      id,
      serverId: readString(rec, 'serverId') || undefined,
      channelId: readString(rec, 'channelId') || undefined,
      messageId: readString(rec, 'messageId') || undefined,
      preview: readString(rec, 'preview', 'content', 'body') || undefined,
      createdAt: readString(rec, 'createdAt', 'timestamp') || undefined,
      actorName:
        readString(rec, 'actorName', 'authorName', 'displayName') || undefined,
    });
  }
  return out;
}
