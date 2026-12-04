import { echoFetch } from './http';

export type LiveServerCapabilities = {
  canManageRoles: boolean;
  canAssignRoles: boolean;
  canManageServer: boolean;
  canCreateChannel: boolean;
  canModerateMembers: boolean;
  canKickMembers: boolean;
  canBanMembers: boolean;
  canTimeoutMembers: boolean;
  canManageMessages: boolean;
  canCreateInvite: boolean;
};

export type LiveServerRole = {
  id: string;
  name: string;
  color: string;
  position: number;
  hoist: boolean;
  roleType?: string;
  groupId?: string | null;
  permissions: string[];
};

export type LiveRoleCategory = {
  id: string;
  name: string;
  position: number;
};

export type LiveRoleUiBootstrap = {
  capabilities: LiveServerCapabilities;
  roles: LiveServerRole[];
  /** userId → roleIds */
  assignments: Record<string, string[]>;
  roleCategories: LiveRoleCategory[];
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

function readBool(rec: Record<string, unknown>, key: string): boolean {
  return rec[key] === true;
}

function normalizeCapabilities(raw: unknown): LiveServerCapabilities {
  const rec = asRecord(raw);
  return {
    canManageRoles: readBool(rec, 'canManageRoles'),
    canAssignRoles: readBool(rec, 'canAssignRoles'),
    canManageServer: readBool(rec, 'canManageServer'),
    canCreateChannel: readBool(rec, 'canCreateChannel'),
    canModerateMembers: readBool(rec, 'canModerateMembers'),
    canKickMembers: readBool(rec, 'canKickMembers'),
    canBanMembers: readBool(rec, 'canBanMembers'),
    canTimeoutMembers: readBool(rec, 'canTimeoutMembers'),
    canManageMessages: readBool(rec, 'canManageMessages'),
    canCreateInvite: readBool(rec, 'canCreateInvite'),
  };
}

function normalizeRole(raw: unknown): LiveServerRole | null {
  const rec = asRecord(raw);
  const id = readString(rec, 'id');
  if (!id) return null;
  const permissions = Array.isArray(rec.permissions)
    ? rec.permissions.filter((p): p is string => typeof p === 'string')
    : [];
  const groupRaw = rec.roleCategoryId ?? rec.groupId;
  return {
    id,
    name: readString(rec, 'name') || 'Role',
    color: readString(rec, 'color') || '#94a3b8',
    position: typeof rec.position === 'number' ? rec.position : 0,
    hoist: rec.hoist === true,
    roleType: readString(rec, 'roleType', 'role_type') || undefined,
    groupId:
      typeof groupRaw === 'string' && groupRaw.trim() ? groupRaw.trim() : null,
    permissions,
  };
}

function normalizeAssignments(raw: unknown): Record<string, string[]> {
  const rec = asRecord(raw);
  const out: Record<string, string[]> = {};
  for (const [userId, value] of Object.entries(rec)) {
    if (!userId) continue;
    if (!Array.isArray(value)) continue;
    out[userId] = value.filter((id): id is string => typeof id === 'string');
  }
  return out;
}

/** Roles + assignments + self capabilities for member list / manage chrome. */
export async function fetchRoleUiBootstrap(
  serverId: string,
): Promise<LiveRoleUiBootstrap> {
  const raw = asRecord(
    await echoFetch(
      `/servers/${encodeURIComponent(serverId)}/role-ui-bootstrap`,
    ),
  );
  // Keep API hierarchy order (Echo: higher `position` = higher rank).
  const roles = (Array.isArray(raw.roles) ? raw.roles : [])
    .map(normalizeRole)
    .filter((row): row is LiveServerRole => Boolean(row));
  const roleCategories = (
    Array.isArray(raw.roleCategories) ? raw.roleCategories : []
  )
    .map((row) => {
      const rec = asRecord(row);
      const id = readString(rec, 'id');
      if (!id) return null;
      return {
        id,
        name: readString(rec, 'name') || 'Group',
        position: typeof rec.position === 'number' ? rec.position : 0,
      } satisfies LiveRoleCategory;
    })
    .filter((row): row is LiveRoleCategory => Boolean(row))
    .sort((a, b) => a.position - b.position);
  return {
    capabilities: normalizeCapabilities(raw.capabilities),
    roles,
    assignments: normalizeAssignments(raw.assignments),
    roleCategories,
  };
}
