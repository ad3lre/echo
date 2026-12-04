import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { PresenceAvatar } from '../avatars';
import { allowDemoFallback, useLiveEcho } from '../live';
import {
  ensureLiveRoles,
  getLiveRoleUi,
  getLiveRolesVersion,
  liveMemberRoleIds,
  liveTopRole,
  subscribeLiveRoles,
} from '../live/liveRolesStore';
import {
  memberRoleIds as demoMemberRoleIds,
  topHoistedRoleForIds as demoTopHoisted,
  topRoleForIds as demoTopRole,
} from '../profile/demoProfiles';
import { useProfile } from '../profile/ProfileContext';
import type { MemberRole } from '../profile/types';
import { densityAvatars, useDensity } from '../theme';
import type { ChatMember } from './types';

type MemberPanelProps = {
  members: ChatMember[];
  serverId?: string;
};

type MemberSection = {
  id: string;
  title: string;
  color?: string;
  offline?: boolean;
  members: ChatMember[];
};

function sortByName(list: ChatMember[]): ChatMember[] {
  return [...list].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

function roleIdsForMember(serverId: string, member: ChatMember): string[] {
  if (getLiveRoleUi(serverId)) {
    return liveMemberRoleIds(serverId, member.id);
  }
  if (!allowDemoFallback()) {
    return member.roleIds ?? [];
  }
  return demoMemberRoleIds(serverId, member.id, member.role);
}

function topRole(
  serverId: string,
  roleIds: string[],
  hoistOnly = false,
): MemberRole | null {
  if (getLiveRoleUi(serverId) || !allowDemoFallback()) {
    return liveTopRole(serverId, roleIds, { hoistOnly });
  }
  return hoistOnly
    ? demoTopHoisted(serverId, roleIds)
    : demoTopRole(serverId, roleIds);
}

function buildSections(
  members: ChatMember[],
  serverId: string,
): MemberSection[] {
  const online = members.filter((member) => member.status !== 'OFFLINE');
  const offline = members.filter((member) => member.status === 'OFFLINE');

  const roleIdsByMember = new Map(
    members.map((member) => [member.id, roleIdsForMember(serverId, member)]),
  );

  const hoistOf = (member: ChatMember): MemberRole | null =>
    topRole(serverId, roleIdsByMember.get(member.id) ?? [], true);

  const hoistOrder: MemberRole[] = [];
  const seen = new Set<string>();
  for (const member of members) {
    const hoist = hoistOf(member);
    if (hoist && !seen.has(hoist.id)) {
      seen.add(hoist.id);
      hoistOrder.push(hoist);
    }
  }
  // Echo: higher position = higher rank → sections top-down by position DESC.
  // Demo seeds use lower position = higher rank → ASC.
  const live = Boolean(getLiveRoleUi(serverId));
  hoistOrder.sort((a, b) =>
    live ? b.position - a.position : a.position - b.position,
  );

  const sections: MemberSection[] = [];

  for (const role of hoistOrder) {
    const group = members.filter((member) => hoistOf(member)?.id === role.id);
    if (group.length === 0) continue;
    const onlineInRole = group
      .filter((member) => member.status !== 'OFFLINE')
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
    const offlineInRole = group
      .filter((member) => member.status === 'OFFLINE')
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
    sections.push({
      id: `role-${role.id}`,
      title: `${role.name} — ${group.length}`,
      color: role.color,
      members: [...onlineInRole, ...offlineInRole],
    });
  }

  const ungrouped = online.filter((member) => !hoistOf(member));
  if (ungrouped.length > 0) {
    sections.push({
      id: 'online',
      title: `Online — ${ungrouped.length}`,
      members: sortByName(ungrouped),
    });
  }

  const ungroupedOffline = offline.filter((member) => !hoistOf(member));
  if (ungroupedOffline.length > 0) {
    sections.push({
      id: 'offline',
      title: `Offline — ${ungroupedOffline.length}`,
      offline: true,
      members: sortByName(ungroupedOffline),
    });
  }

  return sections;
}

function normalizeMemberStatuses(
  members: ChatMember[],
  selfId: string | null,
  selfStatus: ChatMember['status'] | null,
): ChatMember[] {
  if (!selfId || !selfStatus) return members;
  let changed = false;
  const next = members.map((member) => {
    if (member.id !== selfId && member.id !== 'self') return member;
    if (member.status === selfStatus) return member;
    changed = true;
    return { ...member, status: selfStatus };
  });
  return changed ? next : members;
}

export function MemberPanel({ members, serverId = 's1' }: MemberPanelProps) {
  const live = useLiveEcho();
  const rolesVersion = useSyncExternalStore(
    subscribeLiveRoles,
    getLiveRolesVersion,
    () => 0,
  );

  useEffect(() => {
    if (!serverId || allowDemoFallback()) return;
    void ensureLiveRoles(serverId);
  }, [serverId]);

  const normalizedMembers = useMemo(() => {
    const selfId = live.user?.id ?? null;
    // Keep "me" in lockstep with auth/live state to avoid stale roster status.
    const selfStatus = live.user?.status ?? (live.active ? 'ONLINE' : null);
    return normalizeMemberStatuses(members, selfId, selfStatus);
  }, [live.active, live.user?.id, live.user?.status, members]);

  const sections = useMemo(
    () => buildSections(normalizedMembers, serverId),
    // rolesVersion re-runs grouping when bootstrap arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [normalizedMembers, serverId, rolesVersion],
  );

  return (
    <aside className="ch-members" aria-label="Members">
      {sections.map((section) => (
        <MemberGroup key={section.id} section={section} serverId={serverId} />
      ))}
    </aside>
  );
}

function MemberGroup({
  section,
  serverId,
}: {
  section: MemberSection;
  serverId: string;
}) {
  const { openProfileFromEvent } = useProfile();
  const memberAvatar = densityAvatars(useDensity()).member;
  if (section.members.length === 0) return null;

  return (
    <section
      className={`ch-member-group${section.offline ? ' is-offline' : ''}`}
    >
      <h2
        className="ch-member-heading"
        style={section.color ? { color: section.color } : undefined}
      >
        {section.title}
      </h2>
      <ul className="ch-member-list">
        {section.members.map((member) => {
          const roleIds = roleIdsForMember(serverId, member);
          const colorRole = topRole(serverId, roleIds, false);
          const nameColor = section.offline ? undefined : colorRole?.color;
          return (
            <li key={member.id}>
              <button
                type="button"
                className={`ch-member-row${section.offline ? ' is-offline' : ''}`}
                onClick={(event) =>
                  openProfileFromEvent(
                    event,
                    member.id,
                    serverId,
                    'member-list',
                  )
                }
              >
                <PresenceAvatar
                  name={member.name}
                  email={member.email}
                  size={memberAvatar}
                  status={member.status}
                  ringColor="var(--bg-members)"
                  src={member.avatarSrc}
                />
                <span className="ch-member-copy">
                  <span
                    className="ch-member-name"
                    style={nameColor ? { color: nameColor } : undefined}
                  >
                    {member.name}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
