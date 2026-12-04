import { ListFilter, Search, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PresenceAvatar } from '../avatars';
import { membersForServer } from '../chat/demoChat';
import { allowDemoFallback, liveMembersForServer, useLiveEcho } from '../live';
import { memberRoleIds, topRoleForIds } from '../profile/demoProfiles';
import { useProfile } from '../profile/ProfileContext';
import type { ChatMember } from '../chat/types';
import { densityAvatars, useDensity } from '../theme';
import '../chat/chat.css';

type UtilityMembersShellProps = {
  serverId: string;
  children: ReactNode;
};

type PeekFilter = 'all' | 'online';

/**
 * Home / Events / Rules — circular top-right control opens a floating
 * members peek (search + filter). Does not dock the full member panel.
 */
export function UtilityMembersShell({
  serverId,
  children,
}: UtilityMembersShellProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PeekFilter>('all');
  const rootRef = useRef<HTMLDivElement>(null);
  const live = useLiveEcho();
  const members = allowDemoFallback()
    ? membersForServer(serverId)
    : (live.membersByServer[serverId] ?? liveMembersForServer(serverId));

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setFilter('all');
    }
  }, [open]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...members]
      .filter((member) => {
        if (filter === 'online' && member.status === 'OFFLINE') return false;
        if (!needle) return true;
        return (
          member.name.toLowerCase().includes(needle) ||
          member.email.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
  }, [members, query, filter]);

  return (
    <div className="util" data-members={open ? 'open' : 'closed'}>
      <div className="util-main" ref={rootRef}>
        <button
          type="button"
          className={`util-members-btn${open ? ' is-active' : ''}`}
          aria-label={open ? 'Hide members' : 'Show members'}
          aria-pressed={open}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Users strokeWidth={2} aria-hidden />
        </button>

        {open ? (
          <aside
            className="util-members-peek"
            aria-label="Members"
            role="dialog"
          >
            <header className="util-members-peek-head">
              <div className="util-members-peek-title-row">
                <h2 className="util-members-peek-title">Members</h2>
                <button
                  type="button"
                  className="util-members-peek-close"
                  aria-label="Close members"
                  onClick={() => setOpen(false)}
                >
                  <X strokeWidth={2.25} aria-hidden />
                </button>
              </div>
              <label className="util-members-search">
                <Search
                  className="util-members-search-icon"
                  strokeWidth={2}
                  aria-hidden
                />
                <input
                  type="search"
                  value={query}
                  placeholder="Search members"
                  aria-label="Search members"
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <div
                className="util-members-filters"
                role="group"
                aria-label="Filter members"
              >
                <button
                  type="button"
                  className={filter === 'all' ? 'is-active' : ''}
                  onClick={() => setFilter('all')}
                >
                  All
                </button>
                <button
                  type="button"
                  className={filter === 'online' ? 'is-active' : ''}
                  onClick={() => setFilter('online')}
                >
                  <ListFilter strokeWidth={2} aria-hidden />
                  Online
                </button>
              </div>
            </header>

            <div className="util-members-peek-scroll">
              {filtered.length === 0 ? (
                <p className="util-members-empty">No members match</p>
              ) : (
                <ul className="ch-member-list">
                  {filtered.map((member) => (
                    <PeekMemberRow
                      key={member.id}
                      member={member}
                      serverId={serverId}
                    />
                  ))}
                </ul>
              )}
            </div>
          </aside>
        ) : null}

        <div className="util-content">{children}</div>
      </div>
    </div>
  );
}

function PeekMemberRow({
  member,
  serverId,
}: {
  member: ChatMember;
  serverId: string;
}) {
  const { openProfileFromEvent } = useProfile();
  const memberAvatar = densityAvatars(useDensity()).member;
  const offline = member.status === 'OFFLINE';
  const roleIds = memberRoleIds(serverId, member.id, member.role);
  const colorRole = topRoleForIds(serverId, roleIds);
  const nameColor = offline ? undefined : colorRole?.color;

  return (
    <li>
      <button
        type="button"
        className={`ch-member-row${offline ? ' is-offline' : ''}`}
        onClick={(event) =>
          openProfileFromEvent(event, member.id, serverId, 'member-list')
        }
      >
        <PresenceAvatar
          name={member.name}
          email={member.email}
          size={memberAvatar}
          status={member.status}
          ringColor="var(--surface-strong, #fff)"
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
}
