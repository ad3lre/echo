import { membersForServer } from '../chat/demoChat';
import { allowDemoFallback, liveMembersForServer } from '../live';
import { getLiveRoleUi, liveRolesCatalog } from '../live/liveRolesStore';
import { memberRoleIds, rolesForServer } from '../profile/demoProfiles';
import {
  defaultMemberPermissions,
  emptyRolePermissions,
  type RolePermissions,
} from './rolePermissions';

export type ManagedRoleType = 'mixed' | 'authority' | 'visual';

export type ManagedRole = {
  id: string;
  name: string;
  color: string;
  /** Optional dark-theme color when split is enabled. */
  darkColor: string;
  /** Optional light-theme color when split is enabled. */
  lightColor: string;
  /** Use separate dark/light colors. */
  separateThemeColors: boolean;
  /** Show members with this role in their own member-list section. */
  displaySeparately: boolean;
  defaultOnJoin: boolean;
  mentionable: boolean;
  memberCount: number;
  roleType: ManagedRoleType;
  permissions: RolePermissions;
  /** Pinned roles (@members) cannot be deleted or reordered. */
  pinned?: boolean;
};

export const MEMBERS_ROLE_ID_SUFFIX = 'members';

export const ROLE_COLOR_PRESETS = [
  '#ed4245',
  '#e67e22',
  '#f0b232',
  '#57f287',
  '#3ba55d',
  '#1abc9c',
  '#5865f2',
  '#3498db',
  '#9b59b6',
  '#eb459e',
  '#e91e63',
  '#99aab5',
] as const;

export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw
      .split('')
      .map((c) => c + c)
      .join('')
      .toLowerCase()}`;
  }
  if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw.toLowerCase()}`;
  return null;
}

export function seedManagedRoles(serverId: string): ManagedRole[] {
  const members = allowDemoFallback()
    ? membersForServer(serverId)
    : liveMembersForServer(serverId);
  const counts = new Map<string, number>();
  for (const member of members) {
    for (const id of memberRoleIds(serverId, member.id, member.role)) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }

  if (!allowDemoFallback()) {
    const boot = getLiveRoleUi(serverId);
    const catalog = liveRolesCatalog(serverId);
    if (boot && catalog.length > 0) {
      const assignmentCounts = new Map<string, number>();
      for (const ids of Object.values(boot.assignments)) {
        for (const id of ids) {
          assignmentCounts.set(id, (assignmentCounts.get(id) ?? 0) + 1);
        }
      }
      return [
        ...catalog.map<ManagedRole>((role, index) => {
          const isAdmin = /admin/i.test(role.name);
          const isMod = /mod/i.test(role.name);
          const permissions = defaultMemberPermissions();
          if (isAdmin) Object.assign(permissions, emptyRolePermissions(true));
          else if (isMod) {
            Object.assign(permissions, {
              kickMembers: true,
              banMembers: true,
              timeoutMembers: true,
              manageMessages: true,
              manageNicknames: true,
              manageTickets: true,
              viewAuditLog: true,
              muteDeafenMembers: true,
              moveMembers: true,
            } satisfies Partial<RolePermissions>);
          }
          return {
            id: role.id,
            name: role.name,
            color: role.color || '#99aab5',
            darkColor: role.color || '#99aab5',
            lightColor: role.color || '#99aab5',
            separateThemeColors: false,
            displaySeparately: !!role.hoist,
            defaultOnJoin: false,
            mentionable: index > 0 && !isAdmin,
            memberCount: assignmentCounts.get(role.id) ?? 0,
            roleType: isAdmin || isMod ? 'authority' : 'mixed',
            permissions,
          };
        }),
        {
          id: `${serverId}-${MEMBERS_ROLE_ID_SUFFIX}`,
          name: '@members',
          color: '#99aab5',
          darkColor: '#99aab5',
          lightColor: '#99aab5',
          separateThemeColors: false,
          displaySeparately: false,
          defaultOnJoin: true,
          mentionable: false,
          memberCount: members.length,
          roleType: 'mixed',
          permissions: defaultMemberPermissions(),
          pinned: true,
        },
      ];
    }
  }

  const seeded = rolesForServer(serverId).map<ManagedRole>((role, index) => {
    const isAdmin = /admin/i.test(role.name);
    const isMod = /mod/i.test(role.name);
    const permissions = defaultMemberPermissions();
    if (isAdmin) {
      Object.assign(permissions, emptyRolePermissions(true));
    } else if (isMod) {
      Object.assign(permissions, {
        kickMembers: true,
        banMembers: true,
        timeoutMembers: true,
        manageMessages: true,
        manageNicknames: true,
        manageTickets: true,
        viewAuditLog: true,
        muteDeafenMembers: true,
        moveMembers: true,
      } satisfies Partial<RolePermissions>);
    }
    return {
      id: role.id,
      name: role.name,
      color: role.color,
      darkColor: role.color,
      lightColor: role.color,
      separateThemeColors: false,
      displaySeparately: !!role.hoist,
      defaultOnJoin: false,
      mentionable: index > 0 && !isAdmin,
      memberCount: counts.get(role.id) ?? 0,
      roleType: isAdmin || isMod ? 'authority' : 'mixed',
      permissions,
    };
  });

  return [
    ...seeded,
    {
      id: `${serverId}-${MEMBERS_ROLE_ID_SUFFIX}`,
      name: '@members',
      color: '#99aab5',
      darkColor: '#99aab5',
      lightColor: '#99aab5',
      separateThemeColors: false,
      displaySeparately: false,
      defaultOnJoin: true,
      mentionable: false,
      memberCount: members.length,
      roleType: 'mixed',
      permissions: defaultMemberPermissions(),
      pinned: true,
    },
  ];
}

export function createBlankRole(n: number): ManagedRole {
  const color = ROLE_COLOR_PRESETS[n % ROLE_COLOR_PRESETS.length]!;
  return {
    id: `role-${Date.now().toString(36)}-${n}`,
    name: `New role ${n}`,
    color,
    darkColor: color,
    lightColor: color,
    separateThemeColors: false,
    displaySeparately: false,
    defaultOnJoin: false,
    mentionable: false,
    memberCount: 0,
    roleType: 'mixed',
    permissions: emptyRolePermissions(false),
  };
}
