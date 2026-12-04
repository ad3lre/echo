import {
  AtSign,
  Image,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { UserAvatar } from '../../avatars';
import { membersForServer } from '../../chat/demoChat';
import { allowDemoFallback, liveMembersForServer } from '../../live';
import { getLiveRoleUi } from '../../live/liveRolesStore';
import { memberRoleIds } from '../../profile/demoProfiles';
import { RoleColorField } from '../RoleColorField';
import {
  createBlankRole,
  type ManagedRole,
  type ManagedRoleType,
} from '../managedRoles';
import { RolePermissionIcon } from '../rolePermissionIcons';
import {
  applyPermissionToggle,
  emptyRolePermissions,
  groupedEchoPermissionDefs,
  type RolePermissionKey,
} from '../rolePermissions';
import { EmptyState, Segmented } from './controls';
import { FieldRow, Switch } from './shared';

type Tab = 'Overview' | 'Permissions' | 'Members';
const TABS: Tab[] = ['Overview', 'Permissions', 'Members'];

const ROLE_TYPES: Array<{
  value: ManagedRoleType;
  label: string;
  icon: ReactNode;
}> = [
  {
    value: 'mixed',
    label: 'Mixed',
    icon: <SlidersHorizontal strokeWidth={2} aria-hidden />,
  },
  {
    value: 'authority',
    label: 'Authority',
    icon: <Shield strokeWidth={2} aria-hidden />,
  },
  {
    value: 'visual',
    label: 'Visual',
    icon: <Image strokeWidth={2} aria-hidden />,
  },
];

/** memberId → role ids, derived from the demo directory. */
type RoleAssignments = Record<string, string[]>;

function seedAssignments(serverId: string): RoleAssignments {
  if (!allowDemoFallback()) {
    const boot = getLiveRoleUi(serverId);
    if (boot) return { ...boot.assignments };
  }
  const out: RoleAssignments = {};
  const roster = allowDemoFallback()
    ? membersForServer(serverId)
    : liveMembersForServer(serverId);
  for (const member of roster) {
    out[member.id] = memberRoleIds(serverId, member.id, member.role);
  }
  return out;
}

export type RolesSectionProps = {
  serverId: string;
  canManage: boolean;
  roles: ManagedRole[];
  onChange: (roles: ManagedRole[]) => void;
};

export function RolesSection({
  serverId,
  canManage,
  roles,
  onChange,
}: RolesSectionProps) {
  const [draft, setDraft] = useState<ManagedRole[]>(roles);
  const [selectedId, setSelectedId] = useState<string | null>(
    roles[0]?.id ?? null,
  );
  const [tab, setTab] = useState<Tab>('Overview');
  const [query, setQuery] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [addQuery, setAddQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [assignments, setAssignments] = useState<RoleAssignments>(() =>
    seedAssignments(serverId),
  );

  const rolesKey = JSON.stringify(roles);
  useEffect(() => {
    setAssignments(seedAssignments(serverId));
  }, [serverId, rolesKey]);

  useEffect(() => {
    setDraft(roles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolesKey]);

  useEffect(() => {
    setConfirmDelete(false);
    setAddOpen(false);
    setAddQuery('');
  }, [selectedId]);

  const liveRoles = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ids of Object.values(assignments)) {
      for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return draft.map((role) =>
      role.pinned ? role : { ...role, memberCount: counts.get(role.id) ?? 0 },
    );
  }, [draft, assignments]);

  useEffect(() => {
    if (!canManage) return;
    if (JSON.stringify(liveRoles) === rolesKey) return;
    onChange(liveRoles);
    // Parent onChange identity is unstable; compare against rolesKey instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage, liveRoles, rolesKey]);

  const selected =
    liveRoles.find((role) => role.id === selectedId) ?? liveRoles[0] ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? liveRoles.filter((role) => role.name.toLowerCase().includes(q))
      : liveRoles;
  }, [liveRoles, query]);

  const patchRole = (id: string, partial: Partial<ManagedRole>) => {
    setDraft((prev) =>
      prev.map((role) => (role.id === id ? { ...role, ...partial } : role)),
    );
  };

  const addRole = () => {
    const blank = createBlankRole(draft.length + 1);
    setDraft((prev) => {
      const pinnedAt = prev.findIndex((role) => role.pinned);
      if (pinnedAt < 0) return [...prev, blank];
      return [...prev.slice(0, pinnedAt), blank, ...prev.slice(pinnedAt)];
    });
    setSelectedId(blank.id);
    setTab('Overview');
  };

  const deleteRole = (id: string) => {
    const next = draft.filter((role) => role.id !== id);
    setDraft(next);
    setAssignments((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([memberId, ids]) => [
          memberId,
          ids.filter((roleId) => roleId !== id),
        ]),
      ),
    );
    setSelectedId(next[0]?.id ?? null);
  };

  const togglePermission = (key: RolePermissionKey, value: boolean) => {
    if (!selected) return;
    patchRole(selected.id, {
      permissions: applyPermissionToggle(selected.permissions, key, value),
      ...(key === 'mentionEveryone' ? { mentionable: value } : null),
    });
  };

  const setRoleType = (roleType: ManagedRoleType) => {
    if (!selected) return;
    if (roleType === 'visual') {
      patchRole(selected.id, {
        roleType,
        permissions: emptyRolePermissions(false),
      });
      if (tab === 'Permissions') setTab('Overview');
      return;
    }
    patchRole(selected.id, { roleType });
  };

  const selectedRoleId = selected?.id;
  const selectedPinned = !!selected?.pinned;

  const roster = useMemo(
    () =>
      allowDemoFallback()
        ? membersForServer(serverId)
        : liveMembersForServer(serverId),
    [serverId],
  );

  const assignedMembers = useMemo(() => {
    if (!selectedRoleId) return [];
    const q = memberQuery.trim().toLowerCase();
    return roster.filter((member) => {
      const has =
        selectedPinned || !!assignments[member.id]?.includes(selectedRoleId);
      if (!has) return false;
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q)
      );
    });
  }, [roster, selectedRoleId, selectedPinned, memberQuery, assignments]);

  const addCandidates = useMemo(() => {
    if (!selectedRoleId || selectedPinned) return [];
    const q = addQuery.trim().toLowerCase();
    return roster.filter((member) => {
      const has = !!assignments[member.id]?.includes(selectedRoleId);
      if (has) return false;
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q)
      );
    });
  }, [roster, selectedRoleId, selectedPinned, addQuery, assignments]);

  const setMemberHasRole = (memberId: string, roleId: string, on: boolean) => {
    setAssignments((prev) => {
      const current = prev[memberId] ?? [];
      const has = current.includes(roleId);
      if (on === has) return prev;
      return {
        ...prev,
        [memberId]: on
          ? [...current, roleId]
          : current.filter((id) => id !== roleId),
      };
    });
  };

  const disabled = !canManage;
  const adminOn = !!selected?.permissions.administrator;
  const isVisual = selected?.roleType === 'visual';

  return (
    <div className="ss-roles-wrap">
      <div className="ss-roles-layout">
        <aside className="ss-roles-list" aria-label="Roles">
          <div className="ss-roles-list-head">
            <label className="ss-search">
              <Search aria-hidden strokeWidth={2} />
              <input
                className="ss-search-input"
                placeholder="Search roles"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="cs-btn cs-btn-primary ss-btn-icon"
              disabled={disabled}
              onClick={addRole}
            >
              <Plus aria-hidden strokeWidth={2.25} />
              Create
            </button>
          </div>
          <ul className="ss-roles-rows">
            {filtered.map((role) => (
              <li key={role.id}>
                <button
                  type="button"
                  className={`ss-role-row ${role.id === selectedId ? 'is-active' : ''}`}
                  onClick={() => setSelectedId(role.id)}
                >
                  <span
                    className="ss-role-swatch"
                    style={{ background: role.color }}
                  />
                  <span className="ss-role-row-name">{role.name}</span>
                  <span className="ss-role-row-count">{role.memberCount}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 ? (
              <li className="cs-hint ss-roles-none">No roles match.</li>
            ) : null}
          </ul>
        </aside>

        <section className="ss-roles-editor">
          {!selected ? (
            <EmptyState
              title="No role selected"
              body="Create a role to start assigning permissions."
              action={
                <button
                  type="button"
                  className="cs-btn cs-btn-primary ss-btn-icon"
                  disabled={disabled}
                  onClick={addRole}
                >
                  <Plus aria-hidden strokeWidth={2.25} />
                  Create role
                </button>
              }
            />
          ) : (
            <>
              <div className="ss-roles-editor-head">
                <span
                  className="ss-role-swatch is-lg"
                  style={{ background: selected.color }}
                />
                <h4 className="ss-roles-editor-title">{selected.name}</h4>
                {selected.pinned ? (
                  <span className="cs-type-chip">Default</span>
                ) : null}
              </div>

              <div className="ss-tabs" role="tablist">
                {TABS.map((id) => {
                  if (id === 'Permissions' && isVisual) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      className={`ss-tab ${tab === id ? 'is-active' : ''}`}
                      onClick={() => setTab(id)}
                    >
                      {id}
                    </button>
                  );
                })}
              </div>

              {tab === 'Overview' ? (
                <div className="cs-stack ss-roles-pane">
                  <div>
                    <label className="cs-field-label" htmlFor="ss-role-name">
                      Role name
                    </label>
                    <input
                      id="ss-role-name"
                      className="cs-input"
                      value={selected.name}
                      maxLength={64}
                      disabled={disabled || selected.pinned}
                      onChange={(event) =>
                        patchRole(selected.id, { name: event.target.value })
                      }
                    />
                  </div>

                  <div>
                    <p className="cs-field-label">Role type</p>
                    <Segmented
                      className="ss-role-type"
                      label="Role type"
                      value={selected.roleType}
                      options={ROLE_TYPES}
                      disabled={disabled || selected.pinned}
                      onChange={setRoleType}
                    />
                  </div>

                  <RoleColorField
                    role={selected}
                    disabled={disabled}
                    onChange={(partial) => patchRole(selected.id, partial)}
                  />

                  <div className="ss-toggle-stack">
                    <FieldRow
                      label="Display separately"
                      hint="Show members with this role in their own member-list section."
                      icon={<Users strokeWidth={2} aria-hidden />}
                    >
                      <Switch
                        label="Display separately"
                        on={selected.displaySeparately}
                        disabled={disabled}
                        onToggle={() =>
                          patchRole(selected.id, {
                            displaySeparately: !selected.displaySeparately,
                          })
                        }
                      />
                    </FieldRow>
                    <FieldRow
                      label="Default on join"
                      hint="Automatically assigned to new members."
                      icon={<UserCheck strokeWidth={2} aria-hidden />}
                    >
                      <Switch
                        label="Default on join"
                        on={selected.defaultOnJoin}
                        disabled={disabled || selected.pinned}
                        onToggle={() =>
                          patchRole(selected.id, {
                            defaultOnJoin: !selected.defaultOnJoin,
                          })
                        }
                      />
                    </FieldRow>
                    <FieldRow
                      label="Allow anyone to @mention"
                      hint="Members can ping everyone with this role."
                      icon={<AtSign strokeWidth={2} aria-hidden />}
                    >
                      <Switch
                        label="Mentionable"
                        on={selected.mentionable}
                        disabled={disabled}
                        onToggle={() =>
                          patchRole(selected.id, {
                            mentionable: !selected.mentionable,
                          })
                        }
                      />
                    </FieldRow>
                  </div>

                  {!selected.pinned ? (
                    <div className="ss-roles-delete">
                      <p className="ss-overview-subtitle">Delete role</p>
                      <p className="cs-hint">
                        Members lose this role after you save.
                      </p>
                      {confirmDelete ? (
                        <div className="ss-confirm-row ss-gap-top">
                          <button
                            type="button"
                            className="cs-btn cs-btn-danger"
                            disabled={disabled}
                            onClick={() => deleteRole(selected.id)}
                          >
                            <Trash2 aria-hidden size={14} /> Confirm delete
                          </button>
                          <button
                            type="button"
                            className="cs-btn cs-btn-ghost"
                            onClick={() => setConfirmDelete(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="cs-btn cs-btn-danger ss-gap-top"
                          disabled={disabled}
                          onClick={() => setConfirmDelete(true)}
                        >
                          Delete role
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {tab === 'Permissions' && !isVisual ? (
                <div className="cs-stack ss-roles-pane ss-roles-perms">
                  {adminOn ? (
                    <p className="cs-perm-banner">
                      Administrator grants every permission and bypasses channel
                      overwrites.
                    </p>
                  ) : null}
                  {groupedEchoPermissionDefs().map(({ group, defs }) => (
                    <section key={group} className="ss-perm-group">
                      <p className="cs-field-label">{group}</p>
                      <div className="ss-perm-bits">
                        {defs.map((def) => {
                          const isAdmin = def.key === 'administrator';
                          const locked = adminOn && !isAdmin;
                          return (
                            <div key={def.key} className="ss-perm-bit">
                              <div className="ss-perm-bit-main">
                                <span className="ss-perm-bit-icon">
                                  <RolePermissionIcon permKey={def.key} />
                                </span>
                                <div className="ss-perm-bit-copy">
                                  <span className="ss-perm-bit-title">
                                    {def.label}
                                  </span>
                                  {isAdmin || locked ? (
                                    <span className="ss-perm-bit-hint">
                                      {isAdmin
                                        ? 'Grants every permission.'
                                        : 'Included with Administrator.'}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                              <Switch
                                label={def.label}
                                on={selected.permissions[def.key]}
                                disabled={disabled || locked}
                                onToggle={() =>
                                  togglePermission(
                                    def.key,
                                    !selected.permissions[def.key],
                                  )
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              ) : null}

              {tab === 'Members' ? (
                <div className="cs-stack ss-roles-pane">
                  <div className="ss-roles-members-head">
                    <label className="ss-search">
                      <Search aria-hidden strokeWidth={2} />
                      <input
                        className="ss-search-input"
                        placeholder="Search members"
                        value={memberQuery}
                        onChange={(event) => setMemberQuery(event.target.value)}
                      />
                    </label>
                    {!selected.pinned ? (
                      <button
                        type="button"
                        className="cs-btn cs-btn-primary ss-btn-icon"
                        disabled={disabled}
                        onClick={() => {
                          setAddQuery('');
                          setAddOpen(true);
                        }}
                      >
                        <UserPlus aria-hidden strokeWidth={2.25} />
                        Add members
                      </button>
                    ) : null}
                  </div>

                  {selected.pinned ? (
                    <p className="cs-hint">
                      Everyone in the server has the @members role.
                    </p>
                  ) : null}

                  <ul className="ss-role-member-list">
                    {assignedMembers.map((member) => (
                      <li key={member.id} className="ss-role-member-row">
                        <UserAvatar
                          name={member.name}
                          email={member.email}
                          src={member.avatarSrc}
                          size={32}
                        />
                        <div className="ss-grow">
                          <span className="ss-member-name">{member.name}</span>
                          <span className="ss-member-sub">{member.email}</span>
                        </div>
                        {selected.pinned ? (
                          <span className="cs-type-chip ss-chip-inline">
                            Everyone
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="cs-btn cs-btn-ghost ss-btn-sm"
                            disabled={disabled}
                            onClick={() =>
                              setMemberHasRole(member.id, selected.id, false)
                            }
                          >
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                    {assignedMembers.length === 0 ? (
                      <li className="cs-hint">
                        No members have this role yet.
                      </li>
                    ) : null}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>

      {addOpen && selected && !selected.pinned
        ? createPortal(
            <div
              className="cs-root"
              role="presentation"
              onClick={() => setAddOpen(false)}
            >
              <div
                className="cs-create ss-role-add-modal"
                role="dialog"
                aria-modal="true"
                aria-label="Add members"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="ss-role-add-head">
                  <h2 className="cs-create-title">Add members</h2>
                  <button
                    type="button"
                    className="ss-icon-btn"
                    aria-label="Close"
                    onClick={() => setAddOpen(false)}
                  >
                    <X strokeWidth={2.25} />
                  </button>
                </div>
                <p className="cs-hint">
                  Assign <strong>{selected.name}</strong> to people in this
                  server.
                </p>
                <label className="ss-search ss-gap-top">
                  <Search aria-hidden strokeWidth={2} />
                  <input
                    className="ss-search-input"
                    placeholder="Search members"
                    value={addQuery}
                    autoFocus
                    onChange={(event) => setAddQuery(event.target.value)}
                  />
                </label>
                <ul className="ss-role-add-list">
                  {addCandidates.map((member) => (
                    <li key={member.id} className="ss-role-member-row">
                      <UserAvatar
                        name={member.name}
                        email={member.email}
                        src={member.avatarSrc}
                        size={32}
                      />
                      <div className="ss-grow">
                        <span className="ss-member-name">{member.name}</span>
                        <span className="ss-member-sub">{member.email}</span>
                      </div>
                      <button
                        type="button"
                        className="cs-btn cs-btn-primary ss-btn-sm"
                        onClick={() =>
                          setMemberHasRole(member.id, selected.id, true)
                        }
                      >
                        Add
                      </button>
                    </li>
                  ))}
                  {addCandidates.length === 0 ? (
                    <li className="cs-hint">Everyone already has this role.</li>
                  ) : null}
                </ul>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
