/**
 * Apply a SeedSnapshot to mutable demo registries (panel, forums, roles).
 */
import type { MemberRole, RoleGroup } from '../profile/types';
import type { ForumPost } from '../forum/types';
import { FORUM_CHANNELS, replaceForumSeedPosts } from '../forum/demoForum';
import { SERVER_ROLE_GROUPS, SERVER_ROLES } from '../profile/demoProfiles';
import { SERVER_PANELS } from '../server-panel/demoData';
import { buildServerPanelFromSnapshot } from './buildServerPanelFromSnapshot';
import { filterSnapshotForNormalViewer } from './channelVisibility';
import { setEchoSnapshotCache } from './echo/runtime';
import { hydrateSeedSnapshot } from './hydrate';
import { lookupRegisteredMember } from './memberRegistry';
import type { SeedForumPost, SeedSnapshot } from './types';

/** Soft roster friends kept in the Echo DM rail (Discord faces after hydrate). */
const ECHO_DM_SOFT_IDS = [
  'adel',
  'lucy',
  'ixywas',
  'julia',
  'cluster',
] as const;

function forumPostsToRuntime(posts: SeedForumPost[]): ForumPost[] {
  return posts.map((post) => ({
    id: post.id,
    forumChannelId: post.forumChannelId,
    title: post.title,
    preview: post.preview ?? post.title,
    authorId: post.authorId ?? 'adel',
    createdAt: post.createdAt ?? '2026-05-01T00:00:00.000Z',
    lastActivityAt:
      post.lastActivityAt ?? post.createdAt ?? '2026-05-01T00:00:00.000Z',
    messageCount: post.messageCount ?? 0,
    pinned: post.pinned,
    locked: post.locked,
    archived: post.archived,
  }));
}

function rolesToMemberRoles(snapshot: SeedSnapshot): {
  roles: MemberRole[];
  groups: RoleGroup[];
} {
  const seedRoles = (snapshot.roles ?? []).filter((r) => !r.managed);
  const groups: RoleGroup[] = [
    { id: 's5-g-staff', name: 'Staff', position: 0 },
    { id: 's5-g-community', name: 'Community', position: 1 },
  ];
  const staffNames = new Set(['founder', 'team', 'partners', 'bot']);
  const roles: MemberRole[] = seedRoles.map((role, index) => {
    const isStaff = staffNames.has(role.name.toLowerCase());
    return {
      id: role.id,
      name: role.name,
      color: role.color ?? '#99aab5',
      position: role.position ?? index,
      hoist: role.hoist === true,
      groupId: isStaff ? 's5-g-staff' : 's5-g-community',
    };
  });
  return { roles, groups };
}

/**
 * Hydrate chat + replace s5 panel / forums / roles from snapshot.
 * Panel / forums / mentions use the normal-member (@everyone) view —
 * team, partner, and log channels stay out of the sidebar.
 */
export function applyEchoImport(snapshot: SeedSnapshot) {
  const visible = filterSnapshotForNormalViewer(snapshot);
  const hydrated = hydrateSeedSnapshot(visible);
  setEchoSnapshotCache(visible, hydrated);

  const softDms = ECHO_DM_SOFT_IDS.map((id) =>
    lookupRegisteredMember(id),
  ).filter((m): m is NonNullable<typeof m> => Boolean(m?.avatarSrc));
  const fallbackDms = visible.members.filter(
    (m) => m.id !== 'self' && m.avatarSrc,
  );
  const dmsSource = softDms.length ? softDms : fallbackDms;
  const dmsFromRoster = dmsSource.slice(0, 5).map((m, index) => ({
    id: `s5-dm-${m.id}`,
    name: m.name,
    email: m.email,
    snippet:
      (SERVER_PANELS.s5?.dms ?? []).find((row) => row.email === m.email)
        ?.snippet ?? (index === 0 ? 'Latest from Echo' : 'Soft presence'),
    time:
      (SERVER_PANELS.s5?.dms ?? []).find((row) => row.email === m.email)
        ?.time ?? (index === 0 ? 'Now' : 'Recently'),
    status: m.status,
    avatarSrc: m.avatarSrc,
  }));
  const panel = buildServerPanelFromSnapshot(visible, {
    dms: dmsFromRoster.length ? dmsFromRoster : (SERVER_PANELS.s5?.dms ?? []),
    self: SERVER_PANELS.s5?.self,
  });
  SERVER_PANELS.s5 = panel;

  FORUM_CHANNELS.s5 = (visible.channels ?? [])
    .filter((c) => c.type === 'forum')
    .map((c) => ({ id: c.id, name: c.name, iconKey: c.iconKey }));

  if (visible.forumPosts?.length) {
    replaceForumSeedPosts(forumPostsToRuntime(visible.forumPosts));
  }

  const { roles, groups } = rolesToMemberRoles(snapshot);
  if (roles.length) {
    SERVER_ROLES.s5 = roles;
    SERVER_ROLE_GROUPS.s5 = groups;
  }

  return { hydrated, panel };
}
