import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { canAssignRoles } from '../live/permissions';
import {
  ensureLiveRoles,
  getLiveRoleUi,
  getLiveRolesVersion,
  liveMemberRoleIds,
  liveRoleGroups,
  liveRolesCatalog,
  subscribeLiveRoles,
} from '../live/liveRolesStore';
import { ExpandedProfileModal } from './ExpandedProfileModal';
import { MemberProfilePopout } from './MemberProfilePopout';
import {
  buildExpandedProfile,
  buildMemberProfile,
  roleGroupsForServer,
  rolesForServer,
} from './demoProfiles';
import { readProfileNote, writeProfileNote } from './notesStorage';
import type {
  ExpandedProfile,
  MemberProfile,
  OpenProfileRequest,
  PopoutAnchor,
} from './types';

export type SelfProfileOverrides = {
  displayName?: string;
  username?: string;
  avatarSrc?: string;
  bannerSrc?: string;
  bannerColor?: string;
  bio?: string;
  customStatus?: string;
};

type ProfileContextValue = {
  openProfile: (request: OpenProfileRequest) => void;
  openProfileFromEvent: (
    event: MouseEvent<HTMLElement>,
    memberId: string,
    serverId: string,
    source: PopoutAnchor['source'],
  ) => void;
  closeProfile: () => void;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

function anchorFromEvent(
  event: MouseEvent<HTMLElement>,
  source: PopoutAnchor['source'],
): PopoutAnchor {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
    source,
  };
}

function applySelfOverrides<T extends MemberProfile | ExpandedProfile>(
  profile: T | null,
  self: SelfProfileOverrides | undefined,
): T | null {
  if (!profile || profile.id !== 'self' || !self) return profile;
  return {
    ...profile,
    displayName: self.displayName?.trim() || profile.displayName,
    username: self.username?.trim() || profile.username,
    avatarSrc: self.avatarSrc || profile.avatarSrc,
    bannerImage: self.bannerSrc || profile.bannerImage,
    bannerColor: self.bannerColor || profile.bannerColor,
    bio: self.bio ?? profile.bio,
    customStatus: self.customStatus ?? profile.customStatus,
  };
}

export type OpenDmRequest = {
  memberId: string;
  draft?: string;
};

export function ProfileProvider({
  children,
  self,
  onOpenDm,
  onOpenServer,
}: {
  children: ReactNode;
  self?: SelfProfileOverrides;
  /** Navigate into a 1:1 DM with this member (optional draft seeds the thread). */
  onOpenDm?: (request: OpenDmRequest) => void;
  /** Jump to a mutual server from the expanded profile. */
  onOpenServer?: (serverId: string) => void;
}) {
  const [request, setRequest] = useState<OpenProfileRequest | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState('');
  const [roleOverrides, setRoleOverrides] = useState<Record<string, string[]>>(
    {},
  );

  const closeProfile = useCallback(() => {
    setRequest(null);
    setExpanded(false);
  }, []);

  const openProfile = useCallback((next: OpenProfileRequest) => {
    setRequest(next);
    setExpanded(false);
    setNote(readProfileNote(next.memberId));
  }, []);

  const openProfileFromEvent = useCallback(
    (
      event: MouseEvent<HTMLElement>,
      memberId: string,
      serverId: string,
      source: PopoutAnchor['source'],
    ) => {
      event.preventDefault();
      event.stopPropagation();
      openProfile({
        memberId,
        serverId,
        anchor: anchorFromEvent(event, source),
      });
    },
    [openProfile],
  );

  const rolesVersion = useSyncExternalStore(
    subscribeLiveRoles,
    getLiveRolesVersion,
    () => 0,
  );

  useEffect(() => {
    if (!request?.serverId) return;
    void ensureLiveRoles(request.serverId);
  }, [request?.serverId]);

  const roleKey = request ? `${request.serverId}:${request.memberId}` : '';
  const liveBoot = request ? getLiveRoleUi(request.serverId) : null;
  const liveAssigned = request
    ? liveMemberRoleIds(request.serverId, request.memberId)
    : [];
  const demoAssigned =
    (request
      ? buildMemberProfile(request.memberId, request.serverId)?.roleIds
      : undefined) || [];
  const baseAssigned = liveBoot ? liveAssigned : demoAssigned;
  const assignedRoleIds =
    (roleKey && roleOverrides[roleKey]) || baseAssigned || [];

  const profile = applySelfOverrides(
    request
      ? buildMemberProfile(
          request.memberId,
          request.serverId,
          roleOverrides[roleKey] ?? (liveBoot ? liveAssigned : undefined),
        )
      : null,
    self,
  );

  const expandedProfile = applySelfOverrides(
    request
      ? buildExpandedProfile(
          request.memberId,
          request.serverId,
          roleOverrides[roleKey] ?? (liveBoot ? liveAssigned : undefined),
        )
      : null,
    self,
  );

  void rolesVersion; // re-render when bootstrap arrives
  const catalog = request
    ? liveBoot
      ? liveRolesCatalog(request.serverId)
      : rolesForServer(request.serverId)
    : [];
  const groups = request
    ? liveBoot
      ? liveRoleGroups(request.serverId)
      : roleGroupsForServer(request.serverId)
    : [];
  const manageRoles = request ? canAssignRoles(request.serverId) : false;

  const toggleRole = (roleId: string) => {
    if (!request) return;
    const key = `${request.serverId}:${request.memberId}`;
    const current =
      roleOverrides[key] ??
      (liveBoot
        ? liveMemberRoleIds(request.serverId, request.memberId)
        : buildMemberProfile(request.memberId, request.serverId)?.roleIds) ??
      [];
    const next = current.includes(roleId)
      ? current.filter((id) => id !== roleId)
      : [...current, roleId];
    setRoleOverrides((map) => ({ ...map, [key]: next }));
  };

  const onNoteChange = (value: string) => {
    setNote(value);
    if (request) writeProfileNote(request.memberId, value);
  };

  const value = useMemo(
    () => ({ openProfile, openProfileFromEvent, closeProfile }),
    [openProfile, openProfileFromEvent, closeProfile],
  );

  return (
    <ProfileContext.Provider value={value}>
      {children}
      <MemberProfilePopout
        open={!!request && !expanded && !!profile}
        profile={profile}
        anchor={request?.anchor ?? null}
        note={note}
        serverRoles={catalog}
        roleGroups={groups}
        assignedRoleIds={assignedRoleIds}
        canManageRoles={manageRoles}
        onClose={closeProfile}
        onNoteChange={onNoteChange}
        onToggleRole={toggleRole}
        onOpenFull={() => setExpanded(true)}
        onMessage={(draft) => {
          const memberId = request?.memberId;
          closeProfile();
          if (memberId && memberId !== 'self') {
            onOpenDm?.({ memberId, draft });
          }
        }}
      />
      <ExpandedProfileModal
        open={!!request && expanded && !!expandedProfile}
        profile={expandedProfile}
        note={note}
        onClose={closeProfile}
        onNoteChange={onNoteChange}
        onMessage={() => {
          const memberId = request?.memberId;
          closeProfile();
          if (memberId && memberId !== 'self') {
            onOpenDm?.({ memberId });
          }
        }}
        onOpenServer={(serverId) => {
          closeProfile();
          onOpenServer?.(serverId);
        }}
        onOpenFriend={(memberId) => {
          if (!request) return;
          setRequest({
            memberId,
            serverId: request.serverId,
            anchor: request.anchor,
          });
          setExpanded(true);
          setNote(readProfileNote(memberId));
        }}
      />
    </ProfileContext.Provider>
  );
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error('useProfile must be used within ProfileProvider');
  }
  return ctx;
}

/** Safe for optional wiring — returns no-ops outside provider. */
export function useProfileOptional(): ProfileContextValue | null {
  return useContext(ProfileContext);
}
