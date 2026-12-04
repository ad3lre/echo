import {
  fetchRoleUiBootstrap,
  type LiveRoleUiBootstrap,
  type LiveServerCapabilities,
  type LiveServerRole,
} from '../api/roles';
import type { MemberRole, RoleGroup } from '../profile/types';
import { allowDemoFallback } from './demoGuard';
import { getLiveEchoState } from './liveEchoStore';

type Listener = () => void;

const cache = new Map<string, LiveRoleUiBootstrap>();
const inflight = new Map<string, Promise<LiveRoleUiBootstrap | null>>();
const listeners = new Set<Listener>();
let version = 0;

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeLiveRoles(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLiveRolesVersion(): number {
  return version;
}

export function getLiveRoleUi(serverId?: string): LiveRoleUiBootstrap | null {
  if (!serverId) return null;
  return cache.get(serverId) ?? null;
}

export function liveRolesCatalog(serverId?: string): MemberRole[] {
  const boot = getLiveRoleUi(serverId);
  if (!boot) return [];
  // Echo hierarchy: higher position = higher rank. Catalog keeps API order.
  return boot.roles.map(
    (role): MemberRole => ({
      id: role.id,
      name: role.name,
      color: role.color,
      position: role.position,
      hoist: role.hoist,
      groupId: role.groupId,
    }),
  );
}

export function liveRoleGroups(serverId?: string): RoleGroup[] {
  const boot = getLiveRoleUi(serverId);
  if (!boot) return [];
  return boot.roleCategories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    position: cat.position,
  }));
}

/** Map UI alias `self` → live auth user id for assignment lookups. */
export function resolveLiveMemberId(memberId: string): string {
  if (memberId !== 'self') return memberId;
  return getLiveEchoState().user?.id ?? memberId;
}

export function liveMemberRoleIds(
  serverId: string | undefined,
  memberId: string,
): string[] {
  if (!serverId) return [];
  const boot = getLiveRoleUi(serverId);
  if (!boot) return [];
  const uid = resolveLiveMemberId(memberId);
  return boot.assignments[uid] ?? boot.assignments[memberId] ?? [];
}

export function liveTopRole(
  serverId: string | undefined,
  roleIds: string[],
  opts?: { hoistOnly?: boolean },
): MemberRole | null {
  if (!serverId || roleIds.length === 0) return null;
  const catalog = liveRolesCatalog(serverId);
  const owned = catalog.filter(
    (role) =>
      roleIds.includes(role.id) && (!opts?.hoistOnly || Boolean(role.hoist)),
  );
  if (owned.length === 0) return null;
  // Echo: highest position wins (classic pickEchoMemberListSectionRole).
  return [...owned].sort((a, b) => b.position - a.position)[0] ?? null;
}

export function liveServerCapabilities(
  serverId?: string,
): LiveServerCapabilities | null {
  return getLiveRoleUi(serverId)?.capabilities ?? null;
}

/** True when self can create/manage channels — live ACL, not demo guess. */
export function liveCanManageChannels(serverId?: string): boolean {
  const caps = liveServerCapabilities(serverId);
  if (caps) return caps.canCreateChannel;
  // Unknown live guild: deny until bootstrap arrives (demo keeps old helper).
  return allowDemoFallback();
}

export function liveCanAssignRoles(serverId?: string): boolean {
  const caps = liveServerCapabilities(serverId);
  if (caps) return caps.canAssignRoles || caps.canManageRoles;
  return allowDemoFallback();
}

export async function ensureLiveRoles(
  serverId: string,
): Promise<LiveRoleUiBootstrap | null> {
  if (!serverId) return null;
  if (allowDemoFallback() && /^(s[1-8]|u-)/.test(serverId)) {
    return null;
  }
  const hit = cache.get(serverId);
  if (hit) return hit;
  const pending = inflight.get(serverId);
  if (pending) return pending;

  const task = (async () => {
    try {
      const boot = await fetchRoleUiBootstrap(serverId);
      cache.set(serverId, boot);
      emit();
      return boot;
    } catch {
      return null;
    } finally {
      inflight.delete(serverId);
    }
  })();
  inflight.set(serverId, task);
  return task;
}

export function clearLiveRoles(serverId?: string) {
  if (serverId) {
    cache.delete(serverId);
    inflight.delete(serverId);
  } else {
    cache.clear();
    inflight.clear();
  }
  emit();
}

export function liveRoleToMemberRole(role: LiveServerRole): MemberRole {
  return {
    id: role.id,
    name: role.name,
    color: role.color,
    position: role.position,
    hoist: role.hoist,
    groupId: role.groupId,
  };
}
