import { Check, Plus, Search, X } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { useDensity } from '../theme';
import type { MemberRole, RoleGroup } from './types';

export function RoleChip({ role }: { role: MemberRole }) {
  return (
    <span className="mp-role-chip">
      <span
        className="mp-role-dot"
        style={{ backgroundColor: role.color || 'var(--ink-muted)' }}
        aria-hidden
      />
      {role.name}
    </span>
  );
}

type RoleManagePopoutProps = {
  open: boolean;
  /** Profile card element — role panel pins to its left edge. */
  profileRef: RefObject<HTMLElement | null>;
  displayName: string;
  roles: MemberRole[];
  groups: RoleGroup[];
  assignedRoleIds: string[];
  onToggle: (roleId: string) => void;
  onClose: () => void;
};

type GroupTab = 'all' | 'uncategorized' | string;

export function RoleManagePopout({
  open,
  profileRef,
  displayName,
  roles,
  groups,
  assignedRoleIds,
  onToggle,
  onClose,
}: RoleManagePopoutProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const density = useDensity();
  const [placement, setPlacement] = useState<CSSProperties>({});
  const [query, setQuery] = useState('');
  const [groupTab, setGroupTab] = useState<GroupTab>('all');

  const sortedGroups = useMemo(
    () => [...groups].sort((a, b) => a.position - b.position),
    [groups],
  );

  const hasUncategorized = useMemo(
    () => roles.some((role) => !(role.groupId ?? '').trim()),
    [roles],
  );

  const filtered = useMemo(() => {
    let list = roles;
    if (sortedGroups.length > 0 && groupTab !== 'all') {
      if (groupTab === 'uncategorized') {
        list = list.filter((role) => !(role.groupId ?? '').trim());
      } else {
        list = list.filter((role) => (role.groupId ?? '').trim() === groupTab);
      }
    }
    const needle = query.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((role) => role.name.toLowerCase().includes(needle));
  }, [roles, sortedGroups.length, groupTab, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setGroupTab('all');
      return;
    }
    queueMicrotask(() => searchRef.current?.focus());
  }, [open, displayName]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const preferred =
        Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            '--density-role-popout-width',
          ),
        ) || 304;
      const width = Math.min(preferred, window.innerWidth - 24);
      const padding = 12;
      const gap = 10;
      const profile = profileRef.current?.getBoundingClientRect();
      const height = panelRef.current?.offsetHeight ?? 360;
      const maxHeight = Math.min(480, window.innerHeight - padding * 2);

      if (!profile) {
        setPlacement({
          left: padding,
          top: padding,
          width,
          maxHeight,
        });
        return;
      }

      let left = profile.left - width - gap;
      if (left < padding) {
        // Prefer left; if clipped, sit to the right of the profile.
        left = Math.min(
          profile.right + gap,
          window.innerWidth - width - padding,
        );
      }
      left = Math.max(padding, left);

      let top = profile.top;
      if (top + Math.min(height, maxHeight) > window.innerHeight - padding) {
        top = window.innerHeight - padding - Math.min(height, maxHeight);
      }
      top = Math.max(padding, top);

      setPlacement({ left, top, width, maxHeight });
    };
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, profileRef, filtered.length, groupTab, query, density]);

  if (!open) return null;

  const emptyHint = query.trim()
    ? 'No matching roles'
    : groupTab !== 'all'
      ? 'No roles in this group'
      : 'No roles yet';

  return (
    <div
      ref={panelRef}
      className="mp-role-popout"
      style={placement}
      role="dialog"
      aria-label="Manage roles"
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="mp-role-popout-surface">
        <div className="mp-role-popout-head">
          <div className="mp-role-popout-head-copy">
            <div className="mp-section-label">Manage roles</div>
            <p className="mp-role-popout-sub">Assign for {displayName}</p>
          </div>
          <button
            type="button"
            className="mp-role-panel-close"
            aria-label="Close roles"
            onClick={onClose}
          >
            <X strokeWidth={2.25} />
          </button>
        </div>

        <label className="mp-role-search">
          <Search className="mp-role-search-icon" strokeWidth={2} aria-hidden />
          <input
            ref={searchRef}
            type="search"
            value={query}
            placeholder="Search roles"
            aria-label="Search roles"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        {sortedGroups.length > 0 ? (
          <div
            className="mp-role-group-tabs"
            role="tablist"
            aria-label="Role groups"
          >
            <button
              type="button"
              role="tab"
              aria-selected={groupTab === 'all'}
              className={`mp-role-group-tab ${groupTab === 'all' ? 'is-active' : ''}`}
              onClick={() => setGroupTab('all')}
            >
              All
            </button>
            {sortedGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={groupTab === group.id}
                className={`mp-role-group-tab ${groupTab === group.id ? 'is-active' : ''}`}
                title={group.name}
                onClick={() => setGroupTab(group.id)}
              >
                <span className="mp-role-group-tab-label">{group.name}</span>
              </button>
            ))}
            {hasUncategorized ? (
              <button
                type="button"
                role="tab"
                aria-selected={groupTab === 'uncategorized'}
                className={`mp-role-group-tab ${groupTab === 'uncategorized' ? 'is-active' : ''}`}
                onClick={() => setGroupTab('uncategorized')}
              >
                Other
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="mp-role-popout-list">
          {filtered.length === 0 ? (
            <p className="mp-role-empty">{emptyHint}</p>
          ) : (
            filtered.map((role) => {
              const on = assignedRoleIds.includes(role.id);
              return (
                <button
                  key={role.id}
                  type="button"
                  className={`mp-role-option ${on ? 'is-on' : ''}`}
                  onClick={() => onToggle(role.id)}
                >
                  <span className="mp-role-option-main">
                    <span
                      className="mp-role-dot"
                      style={{ backgroundColor: role.color }}
                      aria-hidden
                    />
                    <span className="mp-role-option-name">{role.name}</span>
                  </span>
                  <span className="mp-role-option-state">
                    {on ? (
                      <>
                        <Check strokeWidth={2.5} />
                        Added
                      </>
                    ) : (
                      <>
                        <Plus strokeWidth={2} />
                        Add
                      </>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
