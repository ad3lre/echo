import { CHAT_MEMBERS, memberById } from '../chat/demoChat';
import { ECHO_MEMBERS } from '../chat/echoServerSeed';
import {
  getLiveRoleUi,
  liveMemberRoleIds,
  liveTopRole,
} from '../live/liveRolesStore';
import { publicAsset } from '../media';
import { getEchoHydrated } from '../seed/echo/runtime';
import { SERVER_PANELS } from '../server-panel/demoData';
import type { PresenceStatus } from '../avatars';
import type {
  ExpandedProfile,
  MemberProfile,
  MemberRole,
  MutualFriend,
  MutualServer,
  RoleGroup,
} from './types';

function asset(path: string): string {
  return publicAsset(path);
}

/** Role groups / categories per server — Add Role stays inactive when empty. */
export const SERVER_ROLE_GROUPS: Record<string, RoleGroup[]> = {
  s1: [
    { id: 's1-g-staff', name: 'Staff', position: 0 },
    { id: 's1-g-teams', name: 'Teams', position: 1 },
    { id: 's1-g-special', name: 'Special', position: 2 },
  ],
  s2: [
    { id: 's2-g-staff', name: 'Staff', position: 0 },
    { id: 's2-g-deck', name: 'Deck', position: 1 },
  ],
  s3: [
    { id: 's3-g-staff', name: 'Staff', position: 0 },
    { id: 's3-g-orbit', name: 'Orbit', position: 1 },
  ],
  s4: [
    { id: 's4-g-staff', name: 'Staff', position: 0 },
    { id: 's4-g-soft', name: 'Soft', position: 1 },
  ],
  s5: [
    { id: 's5-g-staff', name: 'Staff', position: 0 },
    { id: 's5-g-community', name: 'Community', position: 1 },
  ],
};

/** Guild roles available per server (manageable in the popout). */
export const SERVER_ROLES: Record<string, MemberRole[]> = {
  s1: [
    {
      id: 's1-admin',
      name: 'Admin',
      color: '#ed4245',
      position: 0,
      hoist: true,
      groupId: 's1-g-staff',
    },
    {
      id: 's1-design',
      name: 'Design',
      color: '#eb459e',
      position: 1,
      hoist: true,
      groupId: 's1-g-teams',
    },
    {
      id: 's1-product',
      name: 'Product',
      color: '#5865f2',
      position: 2,
      groupId: 's1-g-teams',
    },
    {
      id: 's1-eng',
      name: 'Engineering',
      color: '#57f287',
      position: 3,
      hoist: true,
      groupId: 's1-g-teams',
    },
    {
      id: 's1-ops',
      name: 'Ops',
      color: '#fee75c',
      position: 4,
      groupId: 's1-g-teams',
    },
    {
      id: 's1-research',
      name: 'Research',
      color: '#9b59b6',
      position: 5,
      groupId: 's1-g-teams',
    },
    {
      id: 's1-community',
      name: 'Community',
      color: '#00a8fc',
      position: 6,
      groupId: 's1-g-teams',
    },
    {
      id: 's1-cartographer',
      name: 'Cartographer',
      color: '#f0b232',
      position: 7,
      hoist: true,
      groupId: 's1-g-special',
    },
  ],
  s2: [
    {
      id: 's2-admin',
      name: 'Admin',
      color: '#ed4245',
      position: 0,
      hoist: true,
      groupId: 's2-g-staff',
    },
    {
      id: 's2-crew',
      name: 'Crew',
      color: '#00a8fc',
      position: 1,
      groupId: 's2-g-deck',
    },
    {
      id: 's2-shipping',
      name: 'Shipping',
      color: '#57f287',
      position: 2,
      hoist: true,
      groupId: 's2-g-deck',
    },
    {
      id: 's2-design',
      name: 'Design',
      color: '#eb459e',
      position: 3,
      hoist: true,
      groupId: 's2-g-deck',
    },
    {
      id: 's2-eng',
      name: 'Engineering',
      color: '#5865f2',
      position: 4,
      hoist: true,
      groupId: 's2-g-deck',
    },
  ],
  s3: [
    {
      id: 's3-admin',
      name: 'Admin',
      color: '#ed4245',
      position: 0,
      hoist: true,
      groupId: 's3-g-staff',
    },
    {
      id: 's3-product',
      name: 'Product',
      color: '#5865f2',
      position: 1,
      groupId: 's3-g-orbit',
    },
    {
      id: 's3-eng',
      name: 'Engineering',
      color: '#57f287',
      position: 2,
      hoist: true,
      groupId: 's3-g-orbit',
    },
    {
      id: 's3-spark',
      name: 'Spark',
      color: '#fee75c',
      position: 3,
      hoist: true,
      groupId: 's3-g-orbit',
    },
  ],
  s4: [
    {
      id: 's4-admin',
      name: 'Admin',
      color: '#ed4245',
      position: 0,
      hoist: true,
      groupId: 's4-g-staff',
    },
    {
      id: 's4-quiet',
      name: 'Quiet',
      color: '#b5bac1',
      position: 1,
      groupId: 's4-g-soft',
    },
    {
      id: 's4-design',
      name: 'Design',
      color: '#eb459e',
      position: 2,
      hoist: true,
      groupId: 's4-g-soft',
    },
    {
      id: 's4-drift',
      name: 'Drift',
      color: '#00a8fc',
      position: 3,
      hoist: true,
      groupId: 's4-g-soft',
    },
  ],
  s5: [
    {
      id: 's5-admin',
      name: 'Admin',
      color: '#ed4245',
      position: 0,
      hoist: true,
      groupId: 's5-g-staff',
    },
    {
      id: 's5-mod',
      name: 'Moderator',
      color: '#5865f2',
      position: 1,
      hoist: true,
      groupId: 's5-g-staff',
    },
    {
      id: 's5-og',
      name: 'OG',
      color: '#f0b232',
      position: 2,
      hoist: true,
      groupId: 's5-g-community',
    },
    {
      id: 's5-dev',
      name: 'Developer',
      color: '#57f287',
      position: 3,
      hoist: true,
      groupId: 's5-g-community',
    },
    {
      id: 's5-friend',
      name: 'Friend',
      color: '#eb459e',
      position: 4,
      groupId: 's5-g-community',
    },
  ],
};

type SeedExtras = {
  bio: string;
  bannerColor: string;
  bannerImage?: string;
  customStatus?: string;
  joinedAt: string;
  accountCreatedAt: string;
  roleKey: string;
  badges?: string[];
};

const EXTRAS: Record<string, SeedExtras> = {
  self: {
    bio: 'Building Echo Modern — soft shells, no hard edges.',
    bannerColor: 'linear-gradient(135deg, #5865f2, #00a8fc)',
    bannerImage: asset('banner-echo.jpg'),
    customStatus: 'Shipping soft surfaces',
    joinedAt: 'Jan 2, 2026',
    accountCreatedAt: 'Nov 12, 2025',
    roleKey: 'you',
    badges: ['OG'],
  },
  mia: {
    bio: 'Design systems, coral washes, and one composition — not a dashboard. https://chat-echo.com/',
    bannerColor: 'linear-gradient(135deg, #eb459e, #f0b232)',
    bannerImage: asset('banner-atlas.jpg'),
    customStatus: 'Hero crop pass',
    joinedAt: 'Oct 3, 2025',
    accountCreatedAt: 'Sep 1, 2025',
    roleKey: 'design',
  },
  jonas: {
    bio: 'Product bets, summit reviews, and poking holes in docs.',
    bannerColor: 'linear-gradient(135deg, #5865f2, #57f287)',
    bannerImage: asset('banner-pulse.jpg'),
    customStatus: 'Summit bet open',
    joinedAt: 'Sep 14, 2025',
    accountCreatedAt: 'Aug 20, 2025',
    roleKey: 'product',
  },
  lea: {
    bio: 'Flow lines, cartography boards, and quiet thicken passes.',
    bannerColor: 'linear-gradient(135deg, #00a8fc, #eb459e)',
    customStatus: 'Away — sketching',
    joinedAt: 'Nov 1, 2025',
    accountCreatedAt: 'Oct 10, 2025',
    roleKey: 'design',
  },
  noah: {
    bio: 'Tokens, flags, and soft surfaces in resources.',
    bannerColor: 'linear-gradient(135deg, #57f287, #00a8fc)',
    bannerImage: asset('banner-nova.jpg'),
    customStatus: 'Exporting map tokens',
    joinedAt: 'Aug 22, 2025',
    accountCreatedAt: 'Jul 4, 2025',
    roleKey: 'eng',
    badges: ['OG'],
  },
  aria: {
    bio: 'Ops templates and calm runbooks.',
    bannerColor: 'linear-gradient(135deg, #fee75c, #f0b232)',
    joinedAt: 'Dec 1, 2025',
    accountCreatedAt: 'Nov 18, 2025',
    roleKey: 'ops',
  },
  ken: {
    bio: 'Legends, ridges, and research rabbit holes.',
    bannerColor: 'linear-gradient(135deg, #eb459e, #5865f2)',
    bannerImage: asset('banner-atlas.jpg'),
    customStatus: 'Legend review ready',
    joinedAt: 'Jul 11, 2025',
    accountCreatedAt: 'Jun 2, 2025',
    roleKey: 'research',
  },
  rio: {
    bio: 'Community kits and soft amplification.',
    bannerColor: 'linear-gradient(135deg, #00a8fc, #57f287)',
    joinedAt: 'Oct 19, 2025',
    accountCreatedAt: 'Sep 30, 2025',
    roleKey: 'community',
  },
  sam: {
    bio: 'Ship-day energy and afterglow notes.',
    bannerColor: 'linear-gradient(135deg, #5865f2, #ed4245)',
    bannerImage: asset('banner-harbor.jpg'),
    joinedAt: 'Sep 8, 2025',
    accountCreatedAt: 'Aug 1, 2025',
    roleKey: 'eng',
  },
};

const ECHO_EXTRAS: Record<string, Partial<SeedExtras>> = {
  adel: {
    bio: 'Echo OG — soft panels and glassy evenings.',
    bannerColor: 'linear-gradient(135deg, #7c3aed, #2563eb)',
    bannerImage: asset('banner-echo.jpg'),
    customStatus: 'in the lounge',
    roleKey: 'og',
    badges: ['OG'],
  },
  ixywas: {
    bio: 'Quiet keys, loud ideas.',
    bannerColor: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
    roleKey: 'dev',
  },
  lucy: {
    bio: 'Keeping the channel moving.',
    bannerColor: 'linear-gradient(135deg, #f97316, #ef4444)',
    roleKey: 'friend',
  },
  julia: {
    bio: 'Mod energy with soft edges.',
    bannerColor: 'linear-gradient(135deg, #5865f2, #eb459e)',
    roleKey: 'mod',
    badges: ['OG'],
  },
};

/** Your role per server — admin only where you manage the guild (not everywhere). */
export const SELF_ROLE_KEY_BY_SERVER: Record<string, string> = {
  s1: 'admin',
  s2: 'design',
  s3: 'eng',
  s4: 'quiet',
  s5: 'friend',
};

/** Manage-channels capability — live ACL when bootstrapped; demo otherwise. */
export function selfCanManageChannels(serverId: string): boolean {
  // Live snowflake / real guilds: deny until role-ui-bootstrap says otherwise
  // (ServerChannelPanel / Workspace call ensureLiveRoles on mount).
  if (!/^(s[1-8]|u-)/.test(serverId)) {
    return false;
  }
  if (serverId === 's5') return false;
  return SELF_ROLE_KEY_BY_SERVER[serverId] === 'admin';
}

export function roleIdsFor(
  serverId: string,
  roleKey: string | undefined,
  memberId: string,
): string[] {
  // Official Echo seed: only use imported role assignments (no fake fallbacks).
  if (serverId === 's5') {
    const imported = getEchoHydrated().memberRoleIds?.[memberId];
    if (imported?.length) return [...imported];
    if (memberId === 'self') {
      // Keep self out of hoisted staff buckets unless granted.
      return [];
    }
    return [];
  }

  const roles = SERVER_ROLES[serverId] ?? [];
  const ids: string[] = [];
  const bySuffix = (suffix: string) =>
    roles.find((role) => role.id.endsWith(`-${suffix}`))?.id;

  const effectiveKey =
    memberId === 'self'
      ? (SELF_ROLE_KEY_BY_SERVER[serverId] ?? 'friend')
      : roleKey;

  const map: Record<string, string[]> = {
    you: ['admin'],
    owner: ['admin', 'og'],
    design: ['design'],
    product: ['product'],
    eng: ['eng'],
    ops: ['ops'],
    research: ['research'],
    community: ['community', 'friend'],
    og: ['og'],
    mod: ['mod'],
    dev: ['dev'],
    friend: ['friend'],
    crew: ['crew'],
    shipping: ['shipping'],
    spark: ['spark'],
    quiet: ['quiet'],
    drift: ['drift'],
  };
  const suffixes = effectiveKey ? (map[effectiveKey] ?? [effectiveKey]) : [];
  for (const suffix of suffixes) {
    const byId = bySuffix(suffix);
    const byName = roles.find((r) => r.name.toLowerCase().includes(suffix))?.id;
    const hit = byId ?? byName;
    if (hit && !ids.includes(hit)) {
      ids.push(hit);
      break;
    }
  }

  if (
    serverId === 's1' &&
    (effectiveKey === 'design' || effectiveKey === 'research')
  ) {
    const carto = bySuffix('cartographer');
    if (carto && !ids.includes(carto)) ids.push(carto);
  }

  // Prefer the lowest-ranked role over Admin when nothing matched.
  if (ids.length === 0 && roles.length > 0) {
    const ranked = [...roles].sort((a, b) => b.position - a.position);
    ids.push(ranked[0]!.id);
  }
  return ids;
}

function usernameFrom(member: { name: string; email: string }): string {
  const fromEmail = member.email.split('@')[0]?.replace(/\./g, '') ?? '';
  if (fromEmail && fromEmail.length > 1) return fromEmail.toLowerCase();
  return member.name.toLowerCase().replace(/\s+/g, '');
}

function extrasFor(memberId: string, roleHint?: string): SeedExtras {
  const echo = ECHO_EXTRAS[memberId];
  const baseExtras = EXTRAS[memberId];
  if (baseExtras && !echo) return baseExtras;
  return {
    bio: echo?.bio ?? baseExtras?.bio ?? 'Soft presence in the Echo shell.',
    bannerColor:
      echo?.bannerColor ??
      baseExtras?.bannerColor ??
      'linear-gradient(135deg, #5865f2, #00a8fc)',
    bannerImage: echo?.bannerImage ?? baseExtras?.bannerImage,
    customStatus: echo?.customStatus ?? baseExtras?.customStatus,
    joinedAt: echo?.joinedAt ?? baseExtras?.joinedAt ?? 'Jan 2026',
    accountCreatedAt:
      echo?.accountCreatedAt ?? baseExtras?.accountCreatedAt ?? '2025',
    roleKey: echo?.roleKey ?? baseExtras?.roleKey ?? roleHint ?? 'friend',
    badges: echo?.badges ?? baseExtras?.badges,
  };
}

function mutualServersFor(
  memberId: string,
  currentServerId: string,
): MutualServer[] {
  const servers = Object.values(SERVER_PANELS);
  const pool = servers.filter((server) => {
    if (server.id === currentServerId) return true;
    if (memberId === 'self') return true;
    const hash = (memberId.charCodeAt(0) + server.id.charCodeAt(1)) % 3;
    return hash !== 0;
  });
  return pool.slice(0, 4).map((server) => ({
    id: server.id,
    name: server.name,
    imageUrl: server.iconSrc ?? asset('server-echo.png'),
  }));
}

function mutualFriendsFor(memberId: string, serverId: string): MutualFriend[] {
  const roster =
    serverId === 's5'
      ? getEchoHydrated().members.length
        ? getEchoHydrated().members
        : ECHO_MEMBERS
      : CHAT_MEMBERS;
  return roster
    .filter((row) => row.id !== memberId && row.id !== 'self')
    .slice(0, 5)
    .map((row) => ({
      id: row.id,
      displayName: row.name,
      username: usernameFrom(row),
      avatarSrc: row.avatarSrc,
      status: row.status,
    }));
}

export function rolesForServer(serverId: string): MemberRole[] {
  const seeded = SERVER_ROLES[serverId];
  if (!seeded) return [];
  return [...seeded].sort((a, b) => a.position - b.position);
}

export function roleGroupsForServer(serverId: string): RoleGroup[] {
  const seeded = SERVER_ROLE_GROUPS[serverId];
  if (!seeded) return [];
  return [...seeded].sort((a, b) => a.position - b.position);
}

/** Highest-ranked (lowest position) role among the given ids. */
export function topRoleForIds(
  serverId: string,
  roleIds: string[],
): MemberRole | null {
  if (roleIds.length === 0) return null;
  const catalog = rolesForServer(serverId);
  const owned = catalog.filter((role) => roleIds.includes(role.id));
  return owned[0] ?? null;
}

/** Highest-ranked hoisted role — drives member-list section placement. */
export function topHoistedRoleForIds(
  serverId: string,
  roleIds: string[],
): MemberRole | null {
  if (roleIds.length === 0) return null;
  const catalog = rolesForServer(serverId);
  const owned = catalog.filter(
    (role) => role.hoist && roleIds.includes(role.id),
  );
  return owned[0] ?? null;
}

export function memberRoleIds(
  serverId: string,
  memberId: string,
  roleKey?: string,
): string[] {
  return roleIdsFor(serverId, roleKey, memberId);
}

/** Role color for names in chat / member list (always the top role). */
export function memberNameColor(
  serverId: string,
  memberId: string,
  roleKey?: string,
): string | undefined {
  if (getLiveRoleUi(serverId)) {
    return liveTopRole(serverId, liveMemberRoleIds(serverId, memberId))?.color;
  }
  if (!/^(s[1-8]|u-)/.test(serverId)) return undefined;
  return topRoleForIds(serverId, memberRoleIds(serverId, memberId, roleKey))
    ?.color;
}

export function buildMemberProfile(
  memberId: string,
  serverId: string,
  roleOverrides?: string[],
): MemberProfile | null {
  const member = memberById(memberId);
  if (!member) return null;
  const server = SERVER_PANELS[serverId];
  const extras = extrasFor(memberId, member.role);
  return {
    id: member.id,
    displayName: member.name,
    username: usernameFrom(member),
    avatarSrc: member.avatarSrc,
    email: member.email,
    status: member.status,
    customStatus: extras.customStatus,
    bio: extras.bio,
    bannerImage: extras.bannerImage,
    bannerColor: extras.bannerColor,
    serverName: server?.name ?? 'Server',
    serverImageUrl: server?.iconSrc,
    joinedAt: extras.joinedAt,
    roleIds: roleOverrides ?? roleIdsFor(serverId, extras.roleKey, memberId),
    badges: extras.badges,
  };
}

export function buildExpandedProfile(
  memberId: string,
  serverId: string,
  roleOverrides?: string[],
): ExpandedProfile | null {
  const profile = buildMemberProfile(memberId, serverId, roleOverrides);
  if (!profile) return null;
  const extras = extrasFor(memberId);
  return {
    ...profile,
    mutualServers: mutualServersFor(memberId, serverId),
    mutualFriends: mutualFriendsFor(memberId, serverId),
    accountCreatedAt: extras.accountCreatedAt,
  };
}

export function resolveRoles(
  serverId: string,
  roleIds: string[],
): MemberRole[] {
  const catalog = rolesForServer(serverId);
  return roleIds
    .map((id) => catalog.find((role) => role.id === id))
    .filter((role): role is MemberRole => !!role);
}

export function statusToPresenceLabel(status: PresenceStatus): string {
  if (status === 'ONLINE') return 'Online';
  if (status === 'AWAY') return 'Away';
  if (status === 'DND') return 'Do Not Disturb';
  return 'Offline';
}
