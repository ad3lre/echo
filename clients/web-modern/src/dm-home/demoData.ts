import { allowDemoFallback } from '../live/demoGuard';
import { getLiveEchoState } from '../live/liveEchoStore';
import { publicAsset } from '../media';
import { getLiveDmState } from './liveDmStore';
import type {
  DmConversation,
  DmFriend,
  DmMessageRequest,
  DmNotification,
} from './types';

function softPfp(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

export const DM_CONVERSATIONS: DmConversation[] = [
  {
    id: 'dm-notes',
    kind: 'notes',
    name: 'Notes',
    username: 'devuser',
    email: 'you',
    snippet: 'Ship soft DM home · Mac parity pass',
    time: 'Now',
    status: 'ONLINE',
    avatarSrc: publicAsset('profile-self.jpg'),
  },
  {
    id: 'dm-mia',
    kind: 'dm',
    name: 'Mia',
    username: 'mia.design',
    email: 'mia.design',
    snippet: 'That empty state feels quieter now',
    time: '12m',
    status: 'ONLINE',
    unread: 2,
    favorite: true,
    avatarSrc: softPfp('mia'),
  },
  {
    id: 'gdm-design',
    kind: 'group',
    name: 'Soft shell desk',
    email: 'group-design',
    snippet: 'Lea: Dropping the avatar stack tonight',
    time: '38m',
    status: 'ONLINE',
    unread: 1,
    description: 'Group with Mia, Lea, and Jonas',
    members: [
      {
        id: 'mia',
        name: 'Mia',
        username: 'mia.design',
        email: 'mia.design',
        status: 'ONLINE',
        avatarSrc: softPfp('mia'),
      },
      {
        id: 'lea',
        name: 'Lea',
        username: 'lea',
        email: 'Lea',
        status: 'AWAY',
        avatarSrc: softPfp('lea'),
      },
      {
        id: 'jonas',
        name: 'Jonas',
        username: 'jonas',
        email: 'Jonas',
        status: 'ONLINE',
        avatarSrc: softPfp('jonas'),
      },
    ],
  },
  {
    id: 'dm-jonas',
    kind: 'dm',
    name: 'Jonas',
    username: 'jonas',
    email: 'Jonas',
    snippet: 'You: Keeping DMs off the channel chrome',
    time: '1h',
    status: 'ONLINE',
    avatarSrc: softPfp('jonas'),
  },
  {
    id: 'gdm-weekend',
    kind: 'group',
    name: 'Group with Noah and Rio',
    email: 'group-weekend',
    snippet: 'Rio: brunch still on?',
    time: '3h',
    status: 'ONLINE',
    description: 'Group with Noah and Rio',
    members: [
      {
        id: 'noah',
        name: 'Noah',
        username: 'noah',
        email: 'Noah',
        status: 'ONLINE',
        avatarSrc: softPfp('noah'),
      },
      {
        id: 'rio',
        name: 'Rio',
        username: 'rio.notes',
        email: 'rio.notes',
        status: 'ONLINE',
        avatarSrc: softPfp('rio'),
      },
    ],
  },
  {
    id: 'dm-lea',
    kind: 'dm',
    name: 'Lea',
    username: 'lea',
    email: 'Lea',
    snippet: 'You: Sending the rail wash tokens',
    time: 'Yesterday',
    status: 'AWAY',
    avatarSrc: softPfp('lea'),
  },
  {
    id: 'dm-noah',
    kind: 'dm',
    name: 'Noah',
    username: 'noah',
    email: 'Noah',
    snippet: 'Voice gate feels better at 40%',
    time: 'Mon',
    status: 'ONLINE',
    avatarSrc: softPfp('noah'),
  },
];

export const DM_FRIENDS: DmFriend[] = [
  {
    id: 'mia',
    name: 'Mia',
    username: 'mia.design',
    email: 'mia.design',
    status: 'ONLINE',
    avatarSrc: softPfp('mia'),
    activity: 'Sketching banner crops',
    mutualServers: 3,
  },
  {
    id: 'jonas',
    name: 'Jonas',
    username: 'jonas',
    email: 'Jonas',
    status: 'ONLINE',
    avatarSrc: softPfp('jonas'),
    activity: 'In a voice call',
    mutualServers: 2,
  },
  {
    id: 'lea',
    name: 'Lea',
    username: 'lea',
    email: 'Lea',
    status: 'AWAY',
    avatarSrc: softPfp('lea'),
    activity: 'Away — shipping later',
    mutualServers: 4,
  },
  {
    id: 'noah',
    name: 'Noah',
    username: 'noah',
    email: 'Noah',
    status: 'ONLINE',
    avatarSrc: softPfp('noah'),
    activity: 'Listening to soft rails',
    mutualServers: 1,
  },
  {
    id: 'aria',
    name: 'Aria',
    username: 'aria.soft',
    email: 'aria.soft',
    status: 'OFFLINE',
    avatarSrc: softPfp('aria'),
    mutualServers: 2,
  },
  {
    id: 'rio',
    name: 'Rio',
    username: 'rio.notes',
    email: 'rio.notes',
    status: 'ONLINE',
    avatarSrc: softPfp('rio'),
    activity: 'Brunch planning',
    mutualServers: 2,
  },
  {
    id: 'sam',
    name: 'Sam',
    username: 'sam',
    email: 'sam.ops',
    status: 'ONLINE',
    pending: true,
    avatarSrc: softPfp('sam'),
    mutualServers: 1,
  },
  {
    id: 'ken',
    name: 'Ken',
    username: 'ken.maps',
    email: 'ken.maps',
    status: 'OFFLINE',
    pending: true,
    outgoing: true,
    avatarSrc: softPfp('ken'),
    mutualServers: 3,
  },
];

/**
 * Demo people you can look up by username in Add friend.
 * Non-friends only — friends are merged in at lookup time.
 */
export const DM_DIRECTORY: DmFriend[] = [
  {
    id: 'harper',
    name: 'Harper',
    username: 'harper',
    email: 'harper@echo.local',
    status: 'ONLINE',
    avatarSrc: softPfp('moss'),
    mutualServers: 1,
  },
  {
    id: 'quinn',
    name: 'Quinn',
    username: 'quinn',
    email: 'quinn@echo.local',
    status: 'ONLINE',
    avatarSrc: softPfp('danny'),
    mutualServers: 0,
  },
  {
    id: 'julia',
    name: 'Julia',
    username: 'julia',
    email: 'julia@echo.local',
    status: 'ONLINE',
    avatarSrc: softPfp('julia'),
    mutualServers: 2,
  },
  {
    id: 'adel',
    name: 'Adel',
    username: 'adel',
    email: 'adel@echo.local',
    status: 'AWAY',
    avatarSrc: softPfp('adel'),
    mutualServers: 1,
  },
  {
    id: 'sebbie',
    name: 'Sebbie',
    username: 'sebbie',
    email: 'sebbie@echo.local',
    status: 'ONLINE',
    avatarSrc: softPfp('sebbie'),
    mutualServers: 3,
  },
  {
    id: 'lucy',
    name: 'Lucy',
    username: 'lucy',
    email: 'lucy@echo.local',
    status: 'OFFLINE',
    avatarSrc: softPfp('lucy'),
    mutualServers: 1,
  },
];

export function dmFriendsList(): DmFriend[] {
  if (!allowDemoFallback()) {
    const live = getLiveDmState();
    const workspace = getLiveEchoState().workspace;
    const byId = new Map<
      string,
      {
        name: string;
        username?: string;
        avatarUrl?: string;
        status?: DmFriend['status'];
      }
    >();
    for (const rows of Object.values(workspace?.membersByServer ?? {})) {
      for (const member of rows) {
        if (!byId.has(member.id)) {
          byId.set(member.id, {
            name: member.name,
            username: member.username,
            avatarUrl: member.avatarUrl,
            status: member.status,
          });
        }
      }
    }
    return live.friends.map((friend) => ({
      id: friend.peerId,
      name: friend.name || byId.get(friend.peerId)?.name || friend.peerId,
      username:
        friend.username ||
        byId.get(friend.peerId)?.username ||
        friend.name ||
        friend.peerId,
      email: friend.peerId,
      status: friend.status,
      avatarSrc: friend.avatarSrc || byId.get(friend.peerId)?.avatarUrl,
    }));
  }
  return DM_FRIENDS;
}

export function dmMessageRequests(): DmMessageRequest[] {
  if (!allowDemoFallback()) return [];
  return DM_MESSAGE_REQUESTS;
}

export function dmNotifications(): DmNotification[] {
  if (!allowDemoFallback()) {
    return getLiveDmState().mentions.map((row) => ({
      id: row.id,
      kind: 'mention' as const,
      title: row.actorName || 'Mention',
      body: row.preview || 'New mention',
      when: row.createdAt
        ? new Date(row.createdAt).toLocaleString()
        : 'Recently',
      group: 'today' as const,
      unread: true,
      serverId: row.serverId,
      channelId: row.channelId,
      messageId: row.messageId,
    }));
  }
  return DM_NOTIFICATIONS;
}

export function findDirectoryMember(query: string): DmFriend | undefined {
  if (!allowDemoFallback()) return undefined;
  const q = query.trim().toLowerCase().replace(/^@/, '').split('#')[0] ?? '';
  if (!q) return undefined;
  const pool = [...DM_DIRECTORY, ...DM_FRIENDS];
  return (
    pool.find((row) => row.username.toLowerCase() === q) ??
    pool.find((row) => row.name.toLowerCase() === q) ??
    pool.find((row) => row.username.toLowerCase().startsWith(q))
  );
}

export function suggestDirectoryMembers(query: string, limit = 5): DmFriend[] {
  if (!allowDemoFallback()) return [];
  const q = query.trim().toLowerCase().replace(/^@/, '').split('#')[0] ?? '';
  if (q.length < 1) return [];
  const seen = new Set<string>();
  const out: DmFriend[] = [];
  for (const row of [...DM_DIRECTORY, ...DM_FRIENDS]) {
    if (seen.has(row.id)) continue;
    const hit =
      row.username.toLowerCase().includes(q) ||
      row.name.toLowerCase().includes(q);
    if (!hit) continue;
    seen.add(row.id);
    out.push(row);
    if (out.length >= limit) break;
  }
  return out;
}

export const DM_MESSAGE_REQUESTS: DmMessageRequest[] = [
  {
    id: 'req-1',
    name: 'Harper',
    username: 'harper',
    email: 'harper@echo.local',
    preview: 'Hey — saw your work on Echo Modern…',
    when: '2h',
    avatarSrc: softPfp('moss'),
    status: 'ONLINE',
    mutualServers: 1,
  },
  {
    id: 'req-2',
    name: 'Quinn',
    username: 'quinn',
    email: 'quinn@echo.local',
    preview: 'Mind if I ask about the soft rail?',
    when: 'Yesterday',
    avatarSrc: softPfp('danny'),
    status: 'ONLINE',
    mutualServers: 0,
  },
];

/** Accepted message requests promoted into the durable DM list. */
const promotedRequestConversations: DmConversation[] = [];

export function requestConversationId(requestId: string): string {
  return `dm-req-${requestId}`;
}

export function promoteMessageRequest(
  requestId: string,
): DmConversation | null {
  const request = DM_MESSAGE_REQUESTS.find((row) => row.id === requestId);
  if (!request) return null;
  const conversation = conversationFromRequest(request, { accepted: true });
  if (!promotedRequestConversations.some((row) => row.id === conversation.id)) {
    promotedRequestConversations.unshift(conversation);
  }
  return conversation;
}

/** Conversations shown in the left DM list (includes accepted requests). */
export function dmConversationList(): DmConversation[] {
  if (!allowDemoFallback()) {
    const workspace = getLiveEchoState().workspace;
    const byId = new Map<
      string,
      {
        name: string;
        username?: string;
        avatarUrl?: string;
        status?: DmFriend['status'];
      }
    >();
    for (const rows of Object.values(workspace?.membersByServer ?? {})) {
      for (const member of rows) {
        if (!byId.has(member.id)) {
          byId.set(member.id, {
            name: member.name,
            username: member.username,
            avatarUrl: member.avatarUrl,
            status: member.status,
          });
        }
      }
    }
    return getLiveDmState().threads.map((thread) => {
      const peer = thread.peerUserId ? byId.get(thread.peerUserId) : undefined;
      const name =
        thread.name && thread.name !== 'Direct message'
          ? thread.name
          : peer?.name || thread.peerUserId || thread.channelId;
      return {
        id: thread.channelId,
        kind: thread.isGroup ? ('group' as const) : ('dm' as const),
        name,
        email: thread.peerUserId || thread.channelId,
        snippet: thread.preview || '',
        time: thread.updatedAt
          ? new Date(thread.updatedAt).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            })
          : '',
        status: thread.status || peer?.status || 'OFFLINE',
        avatarSrc: thread.avatarSrc || peer?.avatarUrl,
        username: peer?.username || thread.peerUserId,
      };
    });
  }
  return [...promotedRequestConversations, ...DM_CONVERSATIONS];
}

export function messageRequestByConversationId(
  conversationId: string,
): DmMessageRequest | undefined {
  if (!conversationId.startsWith('dm-req-')) return undefined;
  const requestId = conversationId.slice('dm-req-'.length);
  return DM_MESSAGE_REQUESTS.find((row) => row.id === requestId);
}

/** Preview / accepted shape for a message request thread. */
export function conversationFromRequest(
  request: DmMessageRequest,
  options?: { accepted?: boolean },
): DmConversation {
  const accepted = options?.accepted === true;
  return {
    id: accepted ? `dm-${request.username}` : requestConversationId(request.id),
    kind: 'dm',
    name: request.name,
    username: request.username,
    email: request.email,
    snippet: request.preview,
    time: request.when,
    status: request.status ?? 'ONLINE',
    avatarSrc: request.avatarSrc,
    isRequest: !accepted,
    requestId: accepted ? undefined : request.id,
  };
}

export const DM_NOTIFICATIONS: DmNotification[] = [
  {
    id: 'n1',
    kind: 'mention',
    title: 'Mia',
    body: '@you banner crop looks right in light mode — can you peek?',
    when: '12m',
    group: 'today',
    unread: true,
    actorName: 'Mia',
    actorEmail: 'mia.design',
    actorAvatarSrc: softPfp('mia'),
    serverName: 'Atlas',
    serverIconSrc: publicAsset('server-atlas.jpg'),
    channelName: 'cartography',
    serverId: 's1',
    channelId: 's1-cartography',
    messageId: 's1-cartography__0004',
  },
  {
    id: 'n2',
    kind: 'reply',
    title: 'Lea',
    body: '@you love the circle cut-in. Shipping the avatar stack tonight.',
    when: '38m',
    group: 'today',
    unread: true,
    actorName: 'Lea',
    actorEmail: 'lea.ship',
    actorAvatarSrc: softPfp('lea'),
    serverName: 'Atlas',
    serverIconSrc: publicAsset('server-atlas.jpg'),
    channelName: 'trailheads',
    serverId: 's1',
    channelId: 's1-trailheads',
    messageId: 's1-trailheads__0012',
  },
  {
    id: 'n3',
    kind: 'role',
    title: 'Engineering',
    body: '@Engineering Soft DM home is ready for review — drop notes in thread.',
    when: '1h',
    group: 'today',
    unread: true,
    serverName: 'Echo',
    serverIconSrc: publicAsset('server-echo.png'),
    channelName: 'chat',
    serverId: 's5',
    channelId: 's5-chat',
  },
  {
    id: 'n4',
    kind: 'reaction',
    title: 'Noah',
    body: '@you voice gate feels better at 40% — keep that level?',
    when: '2h',
    group: 'today',
    unread: true,
    actorName: 'Noah',
    actorEmail: 'noah.wave',
    actorAvatarSrc: softPfp('noah'),
    serverName: 'Harbor',
    serverIconSrc: publicAsset('server-harbor.jpg'),
    channelName: 'docks',
    serverId: 's2',
    channelId: 's2-docks',
    messageId: 's2-docks__0006',
    reaction: '✨',
  },
  {
    id: 'n5',
    kind: 'friend',
    title: 'Harper',
    body: 'Hey — saw your work on Echo Modern. The soft shell feels really considered.',
    when: '3h',
    group: 'today',
    unread: true,
    actorName: 'Harper',
    actorEmail: 'harper@echo.local',
  },
  {
    id: 'n6',
    kind: 'mention',
    title: 'Rio',
    body: '@you empty state copy pass? The quieter one feels right.',
    when: 'Yesterday',
    group: 'yesterday',
    actorName: 'Rio',
    actorEmail: 'rio.notes',
    actorAvatarSrc: softPfp('rio'),
    serverName: 'Nova',
    serverIconSrc: publicAsset('server-nova.jpg'),
    channelName: 'product',
    serverId: 's3',
    channelId: 's3-product',
    messageId: 's3-product__0010',
  },
  {
    id: 'n7',
    kind: 'invite',
    title: 'Aria',
    body: "You're invited to Nova — orbit planning for next week if you want a seat.",
    when: 'Yesterday',
    group: 'yesterday',
    actorName: 'Aria',
    actorEmail: 'aria.star',
    actorAvatarSrc: softPfp('aria'),
    serverName: 'Nova',
    serverIconSrc: publicAsset('server-nova.jpg'),
    serverId: 's3',
  },
  {
    id: 'n8',
    kind: 'system',
    title: 'Atlas',
    body: 'Atlas hit Level 2 — new banner slot and emoji slots are live.',
    when: 'Mon',
    group: 'earlier',
    serverName: 'Atlas',
    serverIconSrc: publicAsset('server-atlas.jpg'),
    serverId: 's1',
  },
  {
    id: 'n9',
    kind: 'mention',
    title: 'Rio',
    body: '@you brunch still on? bringing the soft rail tokens either way',
    when: 'Mon',
    group: 'earlier',
    actorName: 'Rio',
    actorEmail: 'rio.tide',
    actorAvatarSrc: softPfp('rio'),
    serverName: 'Harbor',
    serverIconSrc: publicAsset('server-harbor.jpg'),
    channelName: 'beacons',
    serverId: 's2',
    channelId: 's2-beacons',
    messageId: 's2-beacons__0006',
  },
];

export function conversationById(id: string): DmConversation | undefined {
  if (!allowDemoFallback()) return undefined;
  return DM_CONVERSATIONS.find((row) => row.id === id);
}
