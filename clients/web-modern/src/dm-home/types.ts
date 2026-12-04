import type { PresenceStatus } from '../avatars';

/** Mac `homeSplitDetail` / web AppLayoutDmSection surfaces. */
export type DmPane =
  | 'idle'
  | 'thread'
  | 'friends'
  | 'notifications'
  | 'requests';

export type DmFriendsTab = 'all' | 'online' | 'pending';

export type DmConversationKind = 'dm' | 'group' | 'notes';

export type DmParticipant = {
  id: string;
  name: string;
  username: string;
  email: string;
  status: PresenceStatus;
  avatarSrc?: string;
};

export type DmConversation = {
  id: string;
  kind: DmConversationKind;
  /** Display title — person name, group name, or “Notes”. */
  name: string;
  /** @handle for 1:1; unused for groups. */
  username?: string;
  email: string;
  snippet: string;
  time: string;
  status: PresenceStatus;
  unread?: number;
  favorite?: boolean;
  avatarSrc?: string;
  /** Group members excluding self (Mac group DM). */
  members?: DmParticipant[];
  /** Optional group subtitle / description. */
  description?: string;
  /** True while previewing an unaccepted message request. */
  isRequest?: boolean;
  /** Underlying message-request id when `isRequest`. */
  requestId?: string;
};

export type DmFriend = {
  id: string;
  name: string;
  username: string;
  email: string;
  status: PresenceStatus;
  pending?: boolean;
  /** Pending request you sent (vs incoming). */
  outgoing?: boolean;
  avatarSrc?: string;
  /** Soft activity / custom status line. */
  activity?: string;
  mutualServers?: number;
};

export type DmMessageRequest = {
  id: string;
  name: string;
  username: string;
  email: string;
  preview: string;
  when: string;
  avatarSrc?: string;
  status?: PresenceStatus;
  mutualServers?: number;
};

export type DmNotificationKind =
  | 'mention'
  | 'reply'
  | 'role'
  | 'reaction'
  | 'friend'
  | 'invite'
  | 'system';

export type DmNotification = {
  id: string;
  kind: DmNotificationKind;
  /** Attribution — actor or role name, not a vague event label. */
  title: string;
  /** Actual message / invite / request content. */
  body: string;
  when: string;
  /** Bucket for grouping in the pane. */
  group: 'today' | 'yesterday' | 'earlier';
  unread?: boolean;
  actorName?: string;
  actorEmail?: string;
  actorAvatarSrc?: string;
  serverName?: string;
  serverIconSrc?: string;
  channelName?: string;
  /** Jump target when the row is opened. */
  serverId?: string;
  channelId?: string;
  /** Channel message to scroll + flash after jump. */
  messageId?: string;
  /** Compact reaction emoji when kind is reaction. */
  reaction?: string;
};

export type DmNotificationTarget = {
  kind: DmNotificationKind;
  serverId?: string;
  channelId?: string;
  channelName?: string;
  messageId?: string;
};

export type DmSurface = {
  pane: DmPane;
  conversationId?: string;
  friendsTab?: DmFriendsTab;
};
