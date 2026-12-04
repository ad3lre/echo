import { MoreHorizontal, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { UserAvatar } from '../../avatars';
import { DiscordMark } from '../../brand/DiscordMark';
import { membersForServer } from '../../chat/demoChat';
import type { ChatMember } from '../../chat/types';
import { allowDemoFallback, liveMembersForServer } from '../../live';
import { useProfileOptional } from '../../profile/ProfileContext';
import {
  memberRoleIds,
  rolesForServer,
  topRoleForIds,
} from '../../profile/demoProfiles';
import {
  MODERATION_ACTION_CONSEQUENCE,
  MODERATION_ACTION_LABEL,
  type ModerationAction,
} from '../../safety';
import { EmptyState } from './controls';

type Action = ModerationAction;

/** Demo stand-in: some members look Discord-linked after a migration. */
function isDiscordLinked(memberId: string): boolean {
  return /[02468]$/.test(memberId) || memberId === 'self';
}

export type MembersSectionProps = {
  serverId: string;
  canManage: boolean;
  /** Called after a confirmed moderation action (optional integration hook). */
  onAction?: (action: Action, memberId: string) => void;
};

export function MembersSection({
  serverId,
  canManage,
  onAction,
}: MembersSectionProps) {
  const profile = useProfileOptional();
  const [query, setQuery] = useState('');
  const [removed, setRemoved] = useState<Record<string, Action>>({});
  const [timedOut, setTimedOut] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<{
    id: string;
    action: Action;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [menuId, setMenuId] = useState<string | null>(null);

  const roles = useMemo(() => rolesForServer(serverId), [serverId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!menuId) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest('[data-member-menu]')) setMenuId(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Close just the menu; don't let Escape dismiss the whole modal.
        event.stopPropagation();
        setMenuId(null);
      }
    };
    document.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [menuId]);

  const roster = useMemo(
    () =>
      allowDemoFallback()
        ? membersForServer(serverId)
        : liveMembersForServer(serverId),
    [serverId],
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const buckets = new Map<
      string,
      {
        label: string;
        color?: string;
        rows: ChatMember[];
      }
    >();
    for (const member of roster) {
      if (removed[member.id] === 'kick' || removed[member.id] === 'ban')
        continue;
      if (
        q &&
        !member.name.toLowerCase().includes(q) &&
        !member.email.toLowerCase().includes(q)
      )
        continue;
      const top = topRoleForIds(
        serverId,
        memberRoleIds(serverId, member.id, member.role),
      );
      const id = top?.id ?? 'none';
      const bucket = buckets.get(id) ?? {
        label: top?.name ?? 'Members',
        color: top?.color,
        rows: [],
      };
      bucket.rows.push(member);
      buckets.set(id, bucket);
    }
    const order = new Map(roles.map((role, index) => [role.id, index]));
    return [...buckets.entries()]
      .sort(([a], [b]) => (order.get(a) ?? 999) - (order.get(b) ?? 999))
      .map(([, bucket]) => bucket);
  }, [serverId, query, removed, roles, roster]);

  const confirm = () => {
    if (!pending) return;
    const { id, action } = pending;
    if (action === 'timeout') {
      setTimedOut((prev) => new Set(prev).add(id));
    } else {
      setRemoved((prev) => ({ ...prev, [id]: action }));
    }
    onAction?.(action, id);
    setPending(null);
  };

  return (
    <div className="cs-stack ss-list-pane">
      <p className="ss-note">
        Discord-linked members show a soft badge after a migration import.
        Profile and mod actions live in the row menu.
      </p>
      <label className="ss-search">
        <Search aria-hidden strokeWidth={2} />
        <input
          className="ss-search-input"
          placeholder="Search members"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {toast ? (
        <p className="ss-members-toast" role="status">
          {toast}
        </p>
      ) : null}

      {groups.length === 0 ? (
        <EmptyState title="No members found" body="Try a different search." />
      ) : null}

      {groups.map((group) => (
        <div key={group.label}>
          <p className="cs-field-label ss-group-label">
            {group.label} — {group.rows.length}
          </p>
          <ul className="ss-list">
            {group.rows.map((member) => {
              const isSelf = member.id === 'self';
              const isPending = pending?.id === member.id;
              return (
                <li key={member.id} className="ss-member-item">
                  <div className="ss-list-row ss-member-row">
                    <UserAvatar
                      name={member.name}
                      email={member.email}
                      src={member.avatarSrc}
                      size={32}
                    />
                    <div className="ss-grow">
                      <span
                        className="ss-member-name"
                        style={group.color ? { color: group.color } : undefined}
                      >
                        {member.name}
                      </span>
                      <span className="ss-member-sub">{member.email}</span>
                    </div>
                    {isDiscordLinked(member.id) ? (
                      <span
                        className="ss-discord-badge"
                        title="Imported from Discord"
                      >
                        <DiscordMark size={14} tone="blurple" />
                      </span>
                    ) : null}
                    {timedOut.has(member.id) ? (
                      <span className="cs-type-chip ss-chip-inline">
                        Timed out
                      </span>
                    ) : null}
                    <div className="ss-menu-wrap" data-member-menu>
                      <button
                        type="button"
                        className={`ss-icon-btn ${menuId === member.id ? 'is-open' : ''}`}
                        aria-label={`Actions for ${member.name}`}
                        aria-haspopup="menu"
                        aria-expanded={menuId === member.id}
                        onClick={() =>
                          setMenuId((prev) =>
                            prev === member.id ? null : member.id,
                          )
                        }
                      >
                        <MoreHorizontal strokeWidth={2.25} />
                      </button>
                      {menuId === member.id ? (
                        <div className="ss-menu" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            className="ss-menu-item"
                            onClick={(event) => {
                              const rect = (
                                event.currentTarget as HTMLElement
                              ).getBoundingClientRect();
                              profile?.openProfile({
                                memberId: member.id,
                                serverId,
                                anchor: {
                                  left: rect.left,
                                  top: rect.top,
                                  right: rect.right,
                                  bottom: rect.bottom,
                                  width: rect.width,
                                  height: rect.height,
                                  source: 'generic',
                                },
                              });
                              setMenuId(null);
                            }}
                          >
                            View profile
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="ss-menu-item"
                            onClick={() => {
                              void navigator.clipboard?.writeText(member.id);
                              setToast('Member ID copied');
                              setMenuId(null);
                            }}
                          >
                            Copy member ID
                          </button>
                          {isDiscordLinked(member.id) ? (
                            <button
                              type="button"
                              role="menuitem"
                              className="ss-menu-item"
                              onClick={() => {
                                setToast(
                                  'Discord account details arrive with live migration.',
                                );
                                setMenuId(null);
                              }}
                            >
                              Discord account…
                            </button>
                          ) : null}
                          {canManage && !isSelf ? (
                            <>
                              <div className="ss-menu-sep" role="separator" />
                              {timedOut.has(member.id) ? (
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="ss-menu-item"
                                  onClick={() => {
                                    setTimedOut((prev) => {
                                      const next = new Set(prev);
                                      next.delete(member.id);
                                      return next;
                                    });
                                    setMenuId(null);
                                  }}
                                >
                                  Remove timeout
                                </button>
                              ) : null}
                              {(['kick', 'timeout', 'ban'] as Action[])
                                .filter(
                                  (action) =>
                                    !(
                                      action === 'timeout' &&
                                      timedOut.has(member.id)
                                    ),
                                )
                                .map((action) => (
                                  <button
                                    key={action}
                                    type="button"
                                    role="menuitem"
                                    className={`ss-menu-item ${action === 'ban' ? 'is-danger' : ''}`}
                                    onClick={() => {
                                      setPending({ id: member.id, action });
                                      setMenuId(null);
                                    }}
                                  >
                                    {MODERATION_ACTION_LABEL[action]}
                                  </button>
                                ))}
                            </>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  {isPending ? (
                    <div className="ss-confirm-panel" role="alertdialog">
                      <p className="ss-confirm-copy">
                        <strong>
                          {MODERATION_ACTION_LABEL[pending.action]}{' '}
                          {member.name}?
                        </strong>{' '}
                        {MODERATION_ACTION_CONSEQUENCE[pending.action]}
                      </p>
                      <div className="ss-confirm-row">
                        <button
                          type="button"
                          className="cs-btn cs-btn-danger ss-btn-sm"
                          onClick={confirm}
                        >
                          Confirm{' '}
                          {MODERATION_ACTION_LABEL[
                            pending.action
                          ].toLowerCase()}
                        </button>
                        <button
                          type="button"
                          className="cs-btn cs-btn-ghost ss-btn-sm"
                          onClick={() => setPending(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
