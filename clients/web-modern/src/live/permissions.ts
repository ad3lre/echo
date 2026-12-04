import { allowDemoFallback } from './demoGuard';
import { selfCanManageChannels as demoCanManageChannels } from '../profile/demoProfiles';
import {
  ensureLiveRoles,
  getLiveRoleUi,
  liveCanAssignRoles,
  liveCanManageChannels,
} from './liveRolesStore';

/** Channel create / manage chrome — live ACL when available. */
export function canManageChannels(serverId?: string): boolean {
  if (!serverId) return false;
  void ensureLiveRoles(serverId);
  if (getLiveRoleUi(serverId)) return liveCanManageChannels(serverId);
  if (allowDemoFallback()) return demoCanManageChannels(serverId);
  return false;
}

/** Role assign UI in member profile — live ACL when available. */
export function canAssignRoles(serverId?: string): boolean {
  if (!serverId) return false;
  void ensureLiveRoles(serverId);
  if (getLiveRoleUi(serverId)) return liveCanAssignRoles(serverId);
  return allowDemoFallback();
}
