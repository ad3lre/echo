import { Plus, Search, Trash2, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { UserAvatar } from '../avatars';
import { groupPermissionDefs, permissionDefsForKind } from './permissionDefs';
import { PermissionIcon } from './permissionIcons';
import type {
  ChannelPermissionKey,
  ChannelPermissionOverride,
  PermissionSubjectOption,
  PermissionTriState,
} from './types';
import { overwriteRowKey } from './types';
import type { PermissionSurface } from './permissionDefs';

const MAX_ADDS = 8;
const MEMBERS_VIRTUAL: ChannelPermissionOverride = {
  targetType: 'members',
  values: {},
};

type PermissionOverwriteEditorProps = {
  kind: PermissionSurface;
  disabled?: boolean;
  rows: ChannelPermissionOverride[];
  roles: PermissionSubjectOption[];
  members: PermissionSubjectOption[];
  onChange: (rows: ChannelPermissionOverride[]) => void;
};

function explicitCount(values: ChannelPermissionOverride['values']): number {
  return Object.values(values).filter(
    (value) => value === 'allow' || value === 'deny',
  ).length;
}

export function PermissionOverwriteEditor({
  kind,
  disabled = false,
  rows,
  roles,
  members,
  onChange,
}: PermissionOverwriteEditorProps) {
  const [tab, setTab] = useState<'roles' | 'members'>('roles');
  const [query, setQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string>('members');
  const [addOpen, setAddOpen] = useState(false);

  const defs = useMemo(() => permissionDefsForKind(kind), [kind]);
  const groups = useMemo(() => groupPermissionDefs(defs), [defs]);
  const needle = query.trim().toLowerCase();

  const roleMap = useMemo(
    () => new Map(roles.map((role) => [role.id, role])),
    [roles],
  );
  const memberMap = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );

  const roleSidebarRows = useMemo(() => {
    const existing = rows.filter(
      (row) => row.targetType === 'members' || row.targetType === 'role',
    );
    const hasMembers = existing.some((row) => row.targetType === 'members');
    const list = hasMembers ? existing : [MEMBERS_VIRTUAL, ...existing];
    return list
      .slice()
      .sort((a, b) => {
        if (a.targetType === 'members') return -1;
        if (b.targetType === 'members') return 1;
        const aIndex = roles.findIndex((role) => role.id === a.targetId);
        const bIndex = roles.findIndex((role) => role.id === b.targetId);
        return (aIndex < 0 ? 9999 : aIndex) - (bIndex < 0 ? 9999 : bIndex);
      })
      .filter((row) => {
        if (!needle) return true;
        const label =
          row.targetType === 'members'
            ? '@members'
            : (roleMap.get(row.targetId ?? '')?.label ?? '');
        return label.toLowerCase().includes(needle);
      });
  }, [rows, roles, roleMap, needle]);

  const memberSidebarRows = useMemo(
    () =>
      rows
        .filter((row) => row.targetType === 'member')
        .slice()
        .sort((a, b) => {
          const aLabel = memberMap.get(a.targetId ?? '')?.label ?? '';
          const bLabel = memberMap.get(b.targetId ?? '')?.label ?? '';
          return aLabel.localeCompare(bLabel);
        })
        .filter((row) => {
          if (!needle) return true;
          const label = memberMap.get(row.targetId ?? '')?.label ?? '';
          return label.toLowerCase().includes(needle);
        }),
    [rows, memberMap, needle],
  );

  const availableRoles = useMemo(
    () =>
      roles
        .filter(
          (role) =>
            !rows.some(
              (row) => row.targetType === 'role' && row.targetId === role.id,
            ),
        )
        .filter((role) =>
          needle
            ? `${role.label} ${role.subtitle ?? ''}`
                .toLowerCase()
                .includes(needle)
            : true,
        )
        .slice(0, MAX_ADDS),
    [roles, rows, needle],
  );

  const availableMembers = useMemo(
    () =>
      members
        .filter(
          (member) =>
            !rows.some(
              (row) =>
                row.targetType === 'member' && row.targetId === member.id,
            ),
        )
        .filter((member) =>
          needle
            ? `${member.label} ${member.subtitle ?? ''}`
                .toLowerCase()
                .includes(needle)
            : true,
        )
        .slice(0, MAX_ADDS),
    [members, rows, needle],
  );

  useEffect(() => {
    setAddOpen(false);
    if (tab === 'roles') {
      const valid =
        selectedKey === 'members' ||
        roleSidebarRows.some((row) => overwriteRowKey(row) === selectedKey);
      if (!valid) setSelectedKey('members');
      return;
    }
    const valid = memberSidebarRows.some(
      (row) => overwriteRowKey(row) === selectedKey,
    );
    if (!valid) {
      setSelectedKey(
        memberSidebarRows[0] ? overwriteRowKey(memberSidebarRows[0]) : '',
      );
    }
  }, [tab, roleSidebarRows, memberSidebarRows, selectedKey]);

  const selectedRow = useMemo(() => {
    if (!selectedKey) return null;
    if (selectedKey === 'members') {
      return (
        rows.find((row) => row.targetType === 'members') ?? MEMBERS_VIRTUAL
      );
    }
    return rows.find((row) => overwriteRowKey(row) === selectedKey) ?? null;
  }, [rows, selectedKey]);

  const describe = (row: ChannelPermissionOverride) => {
    if (row.targetType === 'members') {
      return {
        label: '@members',
        subtitle: 'Base overwrite for all members',
        color: undefined as string | undefined,
        avatarSrc: undefined as string | undefined,
      };
    }
    if (row.targetType === 'role') {
      const role = roleMap.get(row.targetId ?? '');
      return {
        label: role?.label ?? 'Role',
        subtitle: role?.subtitle ?? 'Role overwrite',
        color: role?.color,
        avatarSrc: undefined as string | undefined,
      };
    }
    const member = memberMap.get(row.targetId ?? '');
    return {
      label: member?.label ?? 'Member',
      subtitle: member?.subtitle ?? 'Member overwrite',
      color: member?.color,
      avatarSrc: member?.avatarSrc,
    };
  };

  const upsertRow = (next: ChannelPermissionOverride) => {
    const key = overwriteRowKey(next);
    const exists = rows.some((row) => overwriteRowKey(row) === key);
    if (!exists) {
      onChange([...rows, next]);
      return;
    }
    onChange(rows.map((row) => (overwriteRowKey(row) === key ? next : row)));
  };

  const setTri = (key: ChannelPermissionKey, state: PermissionTriState) => {
    if (!selectedRow || disabled) return;
    const values = { ...selectedRow.values };
    if (state === 'inherit') delete values[key];
    else values[key] = state;

    const next: ChannelPermissionOverride = {
      ...selectedRow,
      values,
    };
    upsertRow(next);
  };

  const addRole = (roleId: string) => {
    if (disabled) return;
    const next: ChannelPermissionOverride = {
      targetType: 'role',
      targetId: roleId,
      values: {},
    };
    onChange([...rows, next]);
    setSelectedKey(overwriteRowKey(next));
    setAddOpen(false);
  };

  const addMember = (memberId: string) => {
    if (disabled) return;
    const next: ChannelPermissionOverride = {
      targetType: 'member',
      targetId: memberId,
      values: {},
    };
    onChange([...rows, next]);
    setSelectedKey(overwriteRowKey(next));
    setAddOpen(false);
  };

  const removeSelected = () => {
    if (!selectedRow || selectedRow.targetType === 'members' || disabled) {
      return;
    }
    const key = overwriteRowKey(selectedRow);
    onChange(rows.filter((row) => overwriteRowKey(row) !== key));
    setSelectedKey(tab === 'roles' ? 'members' : '');
  };

  const sidebarRows = tab === 'roles' ? roleSidebarRows : memberSidebarRows;
  const selectedMeta = selectedRow ? describe(selectedRow) : null;
  const addOptions = tab === 'roles' ? availableRoles : availableMembers;

  return (
    <div className={`poe ${disabled ? 'is-disabled' : ''}`}>
      <aside className="poe-sidebar">
        <label className="poe-search">
          <Search className="poe-search-icon" strokeWidth={2} aria-hidden />
          <input
            type="search"
            value={query}
            placeholder={tab === 'roles' ? 'Search roles' : 'Search members'}
            aria-label={tab === 'roles' ? 'Search roles' : 'Search members'}
            disabled={disabled}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="poe-tabs" role="tablist" aria-label="Overwrite targets">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'roles'}
            className={`poe-tab ${tab === 'roles' ? 'is-active' : ''}`}
            disabled={disabled}
            onClick={() => {
              setTab('roles');
              setQuery('');
              setAddOpen(false);
            }}
          >
            Roles
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'members'}
            className={`poe-tab ${tab === 'members' ? 'is-active' : ''}`}
            disabled={disabled}
            onClick={() => {
              setTab('members');
              setQuery('');
              setAddOpen(false);
            }}
          >
            Members
          </button>
        </div>

        <div className="poe-subject-list" role="listbox">
          {sidebarRows.map((row) => {
            const key = overwriteRowKey(row);
            const meta = describe(row);
            const active = selectedKey === key;
            return (
              <button
                key={key}
                type="button"
                role="option"
                aria-selected={active}
                className={`poe-subject ${active ? 'is-active' : ''}`}
                disabled={disabled}
                onClick={() => {
                  setSelectedKey(key);
                  setAddOpen(false);
                }}
              >
                {row.targetType === 'members' ? (
                  <span className="poe-dot poe-dot--members" aria-hidden>
                    <Users strokeWidth={2} />
                  </span>
                ) : row.targetType === 'role' ? (
                  <span
                    className="poe-dot"
                    style={{ background: meta.color ?? 'var(--ink-muted)' }}
                    aria-hidden
                  />
                ) : (
                  <span className="poe-avatar">
                    <UserAvatar
                      name={meta.label}
                      email={meta.subtitle ?? meta.label}
                      size={28}
                      src={meta.avatarSrc}
                    />
                  </span>
                )}
                <span className="poe-subject-copy">
                  <span className="poe-subject-label">{meta.label}</span>
                  <span className="poe-subject-sub">
                    {explicitCount(row.values)
                      ? `${explicitCount(row.values)} set`
                      : meta.subtitle}
                  </span>
                </span>
              </button>
            );
          })}

          {tab === 'members' && sidebarRows.length === 0 ? (
            <p className="poe-empty-hint">No member overwrites yet</p>
          ) : null}
        </div>

        <div className="poe-add-wrap">
          <button
            type="button"
            className="poe-add"
            disabled={disabled || addOptions.length === 0}
            onClick={() => setAddOpen((value) => !value)}
          >
            <Plus strokeWidth={2.25} />
            {tab === 'roles' ? 'Add role overwrite' : 'Add member overwrite'}
          </button>
          {addOpen && addOptions.length > 0 ? (
            <div className="poe-add-menu" role="menu">
              {addOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="menuitem"
                  className="poe-add-option"
                  onClick={() =>
                    tab === 'roles' ? addRole(option.id) : addMember(option.id)
                  }
                >
                  {tab === 'roles' ? (
                    <span
                      className="poe-dot"
                      style={{
                        background: option.color ?? 'var(--ink-muted)',
                      }}
                      aria-hidden
                    />
                  ) : (
                    <span className="poe-avatar">
                      <UserAvatar
                        name={option.label}
                        email={option.subtitle ?? option.label}
                        size={28}
                        src={option.avatarSrc}
                      />
                    </span>
                  )}
                  <span className="poe-subject-copy">
                    <span className="poe-subject-label">{option.label}</span>
                    {option.subtitle ? (
                      <span className="poe-subject-sub">{option.subtitle}</span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </aside>

      <div className="poe-panel">
        {!selectedRow || !selectedMeta ? (
          <p className="poe-empty-hint">
            {tab === 'members'
              ? 'Select or add a member overwrite'
              : 'Select a role'}
          </p>
        ) : (
          <>
            <div className="poe-panel-head">
              <div className="poe-panel-head-copy">
                <h4 className="poe-panel-title">{selectedMeta.label}</h4>
                <p className="poe-panel-sub">{selectedMeta.subtitle}</p>
              </div>
              {selectedRow.targetType !== 'members' ? (
                <button
                  type="button"
                  className="poe-remove"
                  disabled={disabled}
                  onClick={removeSelected}
                >
                  <Trash2 strokeWidth={2} />
                  Remove
                </button>
              ) : null}
            </div>

            <div className="poe-bits">
              {groups.map(([group, list]) => (
                <section key={group} className="poe-group">
                  <h5 className="poe-group-title">{group}</h5>
                  <ul className="poe-bit-list">
                    {list.map((def) => {
                      const value = selectedRow.values[def.key] ?? 'inherit';
                      return (
                        <li key={def.key} className="poe-bit-row">
                          <span className="poe-bit-main">
                            <span className="poe-bit-icon">
                              <PermissionIcon permKey={def.key} />
                            </span>
                            <span className="poe-bit-label">{def.label}</span>
                          </span>
                          <div
                            className="poe-tri"
                            role="group"
                            aria-label={def.label}
                          >
                            {(
                              [
                                ['deny', 'Deny'],
                                ['inherit', 'Inherit'],
                                ['allow', 'Allow'],
                              ] as const
                            ).map(([state, label]) => (
                              <button
                                key={state}
                                type="button"
                                disabled={disabled}
                                className={`poe-tri-btn ${state === 'allow' ? 'is-allow' : ''} ${state === 'deny' ? 'is-deny' : ''} ${value === state ? 'is-on' : ''}`}
                                onClick={() => setTri(def.key, state)}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
