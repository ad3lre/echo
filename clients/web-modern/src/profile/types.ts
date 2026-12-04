import type { PresenceStatus } from '../avatars';

export type PopoutAnchorSource =
  | 'member-list'
  | 'chat-avatar'
  | 'chat-name'
  | 'vc-panel'
  | 'generic';

export type PopoutAnchor = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  source: PopoutAnchorSource;
};

export type RoleGroup = {
  id: string;
  name: string;
  position: number;
};

export type MemberRole = {
  id: string;
  name: string;
  color: string;
  /** Lower = higher rank (Discord-style). */
  position: number;
  /** Show members with this role in their own member-list section. */
  hoist?: boolean;
  /** Role group / category id — omit for uncategorized. */
  groupId?: string | null;
};

export type MutualServer = {
  id: string;
  name: string;
  imageUrl: string;
};

export type MutualFriend = {
  id: string;
  displayName: string;
  username: string;
  avatarSrc?: string;
  status: PresenceStatus;
};

export type MemberProfile = {
  id: string;
  displayName: string;
  username: string;
  avatarSrc?: string;
  email: string;
  status: PresenceStatus;
  customStatus?: string;
  bio: string;
  bannerImage?: string;
  bannerColor: string;
  serverName: string;
  serverImageUrl?: string;
  joinedAt: string;
  roleIds: string[];
  badges?: string[];
};

export type ExpandedProfile = MemberProfile & {
  mutualServers: MutualServer[];
  mutualFriends: MutualFriend[];
  accountCreatedAt: string;
};

export type OpenProfileRequest = {
  memberId: string;
  serverId: string;
  anchor: PopoutAnchor;
};
