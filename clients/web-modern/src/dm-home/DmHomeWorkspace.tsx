import {
  Bell,
  CheckCheck,
  MessageSquarePlus,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import { PresenceAvatar, UserAvatar, statusLabel } from '../avatars';
import { allowDemoFallback } from '../live';
import { SoftImage } from '../media';
import { toast } from '../toast';
import { DmConversationView } from './DmConversationView';
import {
  conversationFromRequest,
  DM_CONVERSATIONS,
  DM_DIRECTORY,
  dmConversationList,
  dmFriendsList,
  dmMessageRequests,
  dmNotifications,
  findDirectoryMember,
  messageRequestByConversationId,
  promoteMessageRequest,
  requestConversationId,
  suggestDirectoryMembers,
} from './demoData';
import {
  createGroupConversation,
  getDmConversationStoreVersion,
  resolveDmConversation,
  subscribeDmConversations,
} from './dmConversationStore';
import { getLiveDmState, subscribeLiveDm } from './liveDmStore';
import { GroupDMCreateModal } from './GroupDMCreateModal';
import {
  conversationIdForMember,
  resolveOrCreateDmConversation,
} from './openDm';
import type {
  DmConversation,
  DmFriend,
  DmFriendsTab,
  DmNotification,
  DmNotificationTarget,
  DmSurface,
} from './types';

type DmHomeWorkspaceProps = {
  surface: DmSurface;
  onSurfaceChange: (next: DmSurface) => void;
  onOpenNotification?: (target: DmNotificationTarget) => void;
};

function IdlePane() {
  return (
    <div className="dm-idle">
      <MessageSquarePlus
        className="dm-idle-icon"
        strokeWidth={1.75}
        aria-hidden
      />
      <h2 className="dm-idle-title">Your messages</h2>
      <p className="dm-idle-copy">
        Direct messages and group chats live here — separate from servers.
      </p>
    </div>
  );
}

function friendSubtitle(friend: DmFriend): string {
  if (friend.pending) {
    return friend.outgoing
      ? 'Outgoing friend request'
      : 'Incoming friend request';
  }
  if (friend.activity) return friend.activity;
  return statusLabel(friend.status);
}

function FriendsPane({
  tab,
  onTabChange,
  onOpenFriend,
  onCreatedGroup,
}: {
  tab: DmFriendsTab;
  onTabChange: (tab: DmFriendsTab) => void;
  onOpenFriend: (friendId: string, name: string) => void;
  onCreatedGroup: (conversationId: string) => void;
}) {
  const [addQuery, setAddQuery] = useState('');
  const [addHint, setAddHint] = useState<string | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const liveDmEpoch = useSyncExternalStore(
    subscribeLiveDm,
    () =>
      `${getLiveDmState().status}:${getLiveDmState().friends.length}:${getLiveDmState().threads.length}`,
    () => '0',
  );
  const [friends, setFriends] = useState(() => dmFriendsList());
  useEffect(() => {
    void liveDmEpoch;
    setFriends(dmFriendsList());
  }, [liveDmEpoch]);
  const addInputRef = useRef<HTMLInputElement>(null);

  const pendingCount = friends.filter((f) => f.pending).length;
  const onlineCount = friends.filter(
    (f) => !f.pending && f.status === 'ONLINE',
  ).length;

  const rows = useMemo(() => {
    if (tab === 'pending') return friends.filter((f) => f.pending);
    if (tab === 'online')
      return friends.filter((f) => !f.pending && f.status === 'ONLINE');
    return friends.filter((f) => !f.pending);
  }, [tab, friends]);

  const suggestions = useMemo(
    () => suggestDirectoryMembers(addQuery),
    [addQuery],
  );

  const acceptPending = (id: string) => {
    const finish = () => {
      setFriends((prev) =>
        prev.map((row) =>
          row.id === id ? { ...row, pending: false, outgoing: undefined } : row,
        ),
      );
      toast('Friend request accepted', 'success');
    };
    if (!allowDemoFallback()) {
      void import('../api').then(({ acceptFriend }) =>
        acceptFriend(id)
          .then(async () => {
            const { refreshLiveDm } = await import('./liveDmStore');
            await refreshLiveDm();
            finish();
          })
          .catch(() => toast('Couldn’t accept request', 'error')),
      );
      return;
    }
    finish();
  };

  const ignorePending = (id: string) => {
    if (!allowDemoFallback()) {
      void import('../api').then(({ declineFriend }) =>
        declineFriend(id)
          .then(async () => {
            const { refreshLiveDm } = await import('./liveDmStore');
            await refreshLiveDm();
            setFriends((prev) => prev.filter((row) => row.id !== id));
          })
          .catch(() => toast('Couldn’t decline request', 'error')),
      );
      return;
    }
    setFriends((prev) => prev.filter((row) => row.id !== id));
  };

  const sendAdd = (raw?: string) => {
    const value = (raw ?? addQuery).trim();
    if (value.length < 2) return;

    const match = findDirectoryMember(value);
    if (!match) {
      const tip =
        DM_DIRECTORY.slice(0, 3)
          .map((row) => `@${row.username}`)
          .join(', ') || 'a demo username';
      setAddHint(`No match — try ${tip}.`);
      toast(`Couldn't find “${value.replace(/^@/, '')}”`, 'warning');
      return;
    }

    const existing = friends.find((row) => row.id === match.id);
    if (existing && !existing.pending) {
      setAddHint(`You're already friends with ${match.name}.`);
      toast(`Already friends with ${match.name}`, 'info');
      setAddQuery('');
      setSuggestOpen(false);
      return;
    }
    if (existing?.pending) {
      setAddHint(
        existing.outgoing
          ? `Outgoing request to ${match.name} is already pending.`
          : `${match.name} already sent you a request — check Pending.`,
      );
      toast(`Request with ${match.name} is already pending`, 'info');
      onTabChange('pending');
      setAddQuery('');
      setSuggestOpen(false);
      return;
    }

    const next: DmFriend = {
      ...match,
      pending: true,
      outgoing: true,
      activity: undefined,
    };
    setFriends((prev) => [next, ...prev]);
    setAddQuery('');
    setSuggestOpen(false);
    setAddHint(`Friend request sent to ${match.name}.`);
    toast(`Friend request sent to ${match.name}`, 'success', {
      title: 'Request pending',
    });
    onTabChange('pending');
  };

  const onAddSubmit = (event: FormEvent) => {
    event.preventDefault();
    sendAdd();
  };

  return (
    <div className="dm-detail dm-friends">
      <header className="dm-detail-head">
        <div className="dm-friends-head-row">
          <h2 className="dm-detail-title">Friends</h2>
          <button
            type="button"
            className="dm-icon-btn dm-new-group"
            aria-label="New group DM"
            title="New group DM"
            onClick={() => setCreateOpen(true)}
          >
            <UsersRound strokeWidth={2} />
          </button>
        </div>
        <p className="dm-detail-sub">
          Message anyone here directly — online now, your full list, or pending
          requests.
        </p>
        <form className="dm-add is-inline" onSubmit={onAddSubmit}>
          <label className="dm-field-label" htmlFor="dm-add-user">
            Add friend
          </label>
          <div className="dm-add-row">
            <div className="dm-add-field">
              <input
                ref={addInputRef}
                id="dm-add-user"
                className="dm-input"
                placeholder="Username — try harper, julia, sebbie…"
                value={addQuery}
                autoComplete="off"
                aria-label="Add a friend by username"
                aria-autocomplete="list"
                aria-expanded={suggestOpen && suggestions.length > 0}
                aria-controls="dm-add-suggest"
                onChange={(e) => {
                  setAddQuery(e.target.value);
                  setAddHint(null);
                  setSuggestOpen(true);
                }}
                onFocus={() => setSuggestOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setSuggestOpen(false), 140);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSuggestOpen(false);
                    addInputRef.current?.blur();
                  }
                }}
              />
              {suggestOpen && suggestions.length > 0 ? (
                <ul
                  id="dm-add-suggest"
                  className="dm-add-suggest"
                  role="listbox"
                  aria-label="Matching members"
                >
                  {suggestions.map((row) => {
                    const already = friends.find((f) => f.id === row.id);
                    const meta = already
                      ? already.pending
                        ? 'Pending'
                        : 'Friends'
                      : row.mutualServers
                        ? `${row.mutualServers} mutual`
                        : 'Demo member';
                    return (
                      <li key={row.id} role="option">
                        <button
                          type="button"
                          className="dm-add-suggest-row"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => sendAdd(row.username)}
                        >
                          <PresenceAvatar
                            name={row.name}
                            email={row.email}
                            size={32}
                            status={row.status}
                            ringColor="var(--bg-stage, var(--bg-panel))"
                            src={row.avatarSrc}
                          />
                          <span className="dm-add-suggest-copy">
                            <span className="dm-add-suggest-name">
                              {row.name}
                            </span>
                            <span className="dm-add-suggest-meta">
                              @{row.username} · {meta}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
            <button
              type="submit"
              className="dm-btn dm-btn-primary"
              disabled={addQuery.trim().length < 2}
            >
              <UserPlus aria-hidden strokeWidth={2.25} />
              Add
            </button>
          </div>
          <p className="dm-hint">
            {addHint ??
              'Use a username to send a friend request. New requests land under Pending.'}
          </p>
        </form>
        <div className="dm-tabs" role="tablist" aria-label="Friends">
          {(
            [
              ['online', 'Online', onlineCount],
              ['all', 'All', friends.filter((f) => !f.pending).length],
              ['pending', 'Pending', pendingCount],
            ] as const
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`dm-tab ${tab === id ? 'is-active' : ''}`}
              onClick={() => onTabChange(id)}
            >
              {label}
              {count > 0 ? <span className="dm-tab-count">{count}</span> : null}
            </button>
          ))}
        </div>
      </header>

      {rows.length === 0 ? (
        <div className="dm-friends-empty">
          <p className="dm-idle-title">
            {tab === 'pending'
              ? 'No pending requests'
              : tab === 'online'
                ? "Nobody's online"
                : 'No friends yet'}
          </p>
          <p className="dm-idle-copy">
            {tab === 'pending'
              ? 'Incoming and outgoing friend requests will gather here.'
              : 'Add someone above, or wait for a request to land.'}
          </p>
        </div>
      ) : (
        <ul className="dm-detail-list dm-friends-list">
          {rows.map((friend) => (
            <li key={friend.id}>
              <div
                className={`dm-friend-card${friend.pending ? ' is-pending' : ''}`}
              >
                <button
                  type="button"
                  className="dm-friend-main"
                  onClick={() => {
                    if (friend.pending) return;
                    onOpenFriend(friend.id, friend.name);
                  }}
                  disabled={!!friend.pending}
                >
                  <PresenceAvatar
                    name={friend.name}
                    email={friend.email}
                    size={44}
                    status={friend.status}
                    ringColor="var(--bg-stage, var(--bg-panel))"
                    src={friend.avatarSrc}
                  />
                  <span className="dm-detail-copy">
                    <span className="dm-row-name">{friend.name}</span>
                    <span className="dm-row-snippet">
                      @{friend.username}
                      {friend.mutualServers
                        ? ` · ${friend.mutualServers} mutual`
                        : ''}
                    </span>
                    <span className="dm-friend-activity">
                      {friendSubtitle(friend)}
                    </span>
                  </span>
                </button>
                {friend.pending ? (
                  <div className="dm-friend-actions">
                    {friend.outgoing ? (
                      <button
                        type="button"
                        className="dm-btn dm-btn-ghost"
                        onClick={() => ignorePending(friend.id)}
                      >
                        Cancel
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="dm-btn dm-btn-primary"
                          onClick={() => acceptPending(friend.id)}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="dm-btn dm-btn-ghost"
                          onClick={() => ignorePending(friend.id)}
                        >
                          Ignore
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="dm-btn dm-btn-ghost dm-friend-message"
                    onClick={() => onOpenFriend(friend.id, friend.name)}
                  >
                    Message
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <GroupDMCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={({ name, memberIds }) => {
          const created = createGroupConversation({ name, memberIds });
          onCreatedGroup(created.id);
        }}
      />
    </div>
  );
}

type NotifFilter = 'all' | 'mentions' | 'replies' | 'roles';

const NOTIF_FILTERS: Array<{ id: NotifFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'mentions', label: 'Mentions' },
  { id: 'replies', label: 'Replies' },
  { id: 'roles', label: 'Roles' },
];

const GROUP_LABEL: Record<DmNotification['group'], string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  earlier: 'Earlier',
};

function matchesNotifFilter(
  item: DmNotification,
  filter: NotifFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'mentions') return item.kind === 'mention';
  if (filter === 'replies') return item.kind === 'reply';
  if (filter === 'roles') return item.kind === 'role';
  return true;
}

function notifKindLabel(kind: DmNotification['kind']): string {
  switch (kind) {
    case 'mention':
      return 'Mention';
    case 'reply':
      return 'Reply';
    case 'role':
      return 'Role';
    case 'reaction':
      return 'Reaction';
    case 'friend':
      return 'Friend request';
    case 'invite':
      return 'Invite';
    case 'system':
      return 'Update';
    default:
      return 'Notice';
  }
}

function NotificationCard({
  item,
  onOpen,
}: {
  item: DmNotification;
  onOpen: () => void;
}) {
  const face = item.actorName ? (
    <UserAvatar
      name={item.actorName}
      email={item.actorEmail ?? item.actorName}
      size={44}
      src={item.actorAvatarSrc}
    />
  ) : item.serverIconSrc ? (
    <SoftImage
      className="dm-notif-server-face"
      src={item.serverIconSrc}
      alt=""
      displaySize={96}
      draggable={false}
    />
  ) : (
    <UserAvatar name={item.title} email={item.title} size={44} />
  );

  const meta = [
    notifKindLabel(item.kind),
    item.serverName,
    item.channelName ? `#${item.channelName}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <button
      type="button"
      className={`dm-notif-card ${item.unread ? 'is-unread' : ''}`}
      onClick={onOpen}
    >
      <span className="dm-notif-face">{face}</span>
      <span className="dm-notif-copy">
        <span className="dm-notif-body">
          {item.reaction ? (
            <span className="dm-notif-reaction" aria-hidden>
              {item.reaction}
            </span>
          ) : null}
          {item.body}
        </span>
        <span className="dm-notif-top">
          <span className="dm-notif-title">{item.title}</span>
          <span className="dm-notif-when">{item.when}</span>
        </span>
        {meta ? <span className="dm-notif-meta">{meta}</span> : null}
      </span>
    </button>
  );
}

function NotificationsPane({
  onOpenNotification,
}: {
  onOpenNotification?: (target: DmNotificationTarget) => void;
}) {
  const [filter, setFilter] = useState<NotifFilter>('all');
  const [items, setItems] = useState(dmNotifications);

  const filtered = useMemo(
    () => items.filter((item) => matchesNotifFilter(item, filter)),
    [items, filter],
  );

  const groups = useMemo(() => {
    const order: Array<DmNotification['group']> = [
      'today',
      'yesterday',
      'earlier',
    ];
    return order
      .map((key) => ({
        key,
        label: GROUP_LABEL[key],
        rows: filtered.filter((item) => item.group === key),
      }))
      .filter((g) => g.rows.length > 0);
  }, [filtered]);

  const unreadCount = items.filter((i) => i.unread).length;

  const markAllRead = () =>
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));

  const openItem = (item: DmNotification) => {
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, unread: false } : row)),
    );
    onOpenNotification?.({
      kind: item.kind,
      serverId: item.serverId,
      channelId: item.channelId,
      channelName: item.channelName,
      messageId: item.messageId,
    });
  };

  return (
    <div className="dm-detail dm-notif">
      <header className="dm-detail-head dm-notif-head">
        <div className="dm-notif-head-row">
          <div>
            <h2 className="dm-detail-title">Notifications</h2>
            <p className="dm-detail-sub">
              Mentions, replies, and pings across your servers.
            </p>
          </div>
          {unreadCount > 0 ? (
            <button
              type="button"
              className="dm-btn dm-btn-ghost"
              onClick={markAllRead}
            >
              <CheckCheck aria-hidden strokeWidth={2.25} />
              Mark all read
            </button>
          ) : null}
        </div>
        <div
          className="dm-tabs"
          role="tablist"
          aria-label="Notification filters"
        >
          {NOTIF_FILTERS.map(({ id, label }) => {
            const count =
              id === 'all'
                ? unreadCount
                : items.filter(
                    (item) => item.unread && matchesNotifFilter(item, id),
                  ).length;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                className={`dm-tab ${filter === id ? 'is-active' : ''}`}
                onClick={() => setFilter(id)}
              >
                {label}
                {count > 0 ? (
                  <span className="dm-tab-count">{count}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {groups.length === 0 ? (
        <div className="dm-notif-empty">
          <Bell className="dm-idle-icon" strokeWidth={1.75} aria-hidden />
          <p className="dm-idle-title">
            {filter === 'all'
              ? "You're all caught up"
              : `No ${filter} right now`}
          </p>
          <p className="dm-idle-copy">
            {filter === 'all'
              ? 'Mentions, replies, and role pings will land here when someone needs you.'
              : 'Try another filter or check back soon.'}
          </p>
        </div>
      ) : (
        <div className="dm-notif-scroll">
          {groups.map((group) => (
            <section key={group.key} className="dm-notif-group">
              <h3 className="dm-notif-group-label">{group.label}</h3>
              <ul className="dm-notif-list">
                {group.rows.map((item) => (
                  <li key={item.id}>
                    <NotificationCard
                      item={item}
                      onOpen={() => openItem(item)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function RequestsPane({
  hiddenIds,
  onOpen,
}: {
  hiddenIds: Set<string>;
  onOpen: (id: string) => void;
}) {
  const rows = dmMessageRequests().filter((r) => !hiddenIds.has(r.id));

  return (
    <div className="dm-detail dm-requests">
      <header className="dm-detail-head">
        <h2 className="dm-detail-title">Message requests</h2>
        <p className="dm-detail-sub">
          Preview the thread before you accept — it shows up in your DM list
          while you look, then leaves if you go elsewhere.
        </p>
      </header>
      {rows.length === 0 ? (
        <div className="dm-friends-empty">
          <p className="dm-idle-title">You're caught up</p>
          <p className="dm-idle-copy">
            New DMs from people who aren't friends yet will wait here.
          </p>
        </div>
      ) : (
        <ul className="dm-detail-list dm-requests-list">
          {rows.map((req) => (
            <li key={req.id}>
              <button
                type="button"
                className="dm-request-card"
                onClick={() => onOpen(req.id)}
              >
                <PresenceAvatar
                  name={req.name}
                  email={req.email}
                  size={48}
                  status={req.status ?? 'ONLINE'}
                  ringColor="var(--bg-stage, var(--bg-panel))"
                  src={req.avatarSrc}
                />
                <span className="dm-detail-copy">
                  <span className="dm-row-name">{req.name}</span>
                  <span className="dm-row-snippet">
                    @{req.username}
                    {typeof req.mutualServers === 'number'
                      ? ` · ${req.mutualServers} mutual`
                      : ''}
                    {` · ${req.when}`}
                  </span>
                  <span className="dm-request-preview">{req.preview}</span>
                </span>
                <span className="dm-chip is-quiet">View</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 ? (
        <p className="dm-requests-foot">
          Open a request to read the thread and their profile. Accept or ignore
          from inside — leaving clears it from your DM list until you come back.
        </p>
      ) : null}
    </div>
  );
}

function resolveConversation(
  conversationId: string,
  options?: { acceptedRequestIds?: Set<string> },
): DmConversation | null {
  const fromStore = resolveDmConversation(conversationId, dmConversationList());
  if (fromStore) return fromStore;

  const known = DM_CONVERSATIONS.find((c) => c.id === conversationId);
  if (allowDemoFallback() && known) return known;

  const req = messageRequestByConversationId(conversationId);
  if (req) {
    // Still on the preview id — keep request chrome until Accept promotes it.
    if (options?.acceptedRequestIds?.has(req.id)) {
      return conversationFromRequest(req, { accepted: true });
    }
    return conversationFromRequest(req);
  }

  // Accepted request promoted to a regular dm-* id.
  const acceptedFromUsername = dmMessageRequests().find(
    (row) =>
      options?.acceptedRequestIds?.has(row.id) &&
      conversationId === `dm-${row.username}`,
  );
  if (acceptedFromUsername) {
    return conversationFromRequest(acceptedFromUsername, { accepted: true });
  }

  return resolveOrCreateDmConversation(conversationId);
}

export function DmHomeWorkspace({
  surface,
  onSurfaceChange,
  onOpenNotification,
}: DmHomeWorkspaceProps) {
  const storeVersion = useSyncExternalStore(
    subscribeDmConversations,
    getDmConversationStoreVersion,
    () => 0,
  );
  const [hiddenRequestIds, setHiddenRequestIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [acceptedRequestIds, setAcceptedRequestIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Keep thread chrome in sync with rename / member edits / leave.
  void storeVersion;

  const ignoreRequest = (id: string) => {
    setHiddenRequestIds((prev) => new Set(prev).add(id));
    if (
      surface.pane === 'thread' &&
      surface.conversationId === requestConversationId(id)
    ) {
      onSurfaceChange({ pane: 'requests' });
    }
  };

  const acceptRequest = (id: string) => {
    const promoted = promoteMessageRequest(id);
    if (!promoted) return;
    setAcceptedRequestIds((prev) => new Set(prev).add(id));
    setHiddenRequestIds((prev) => new Set(prev).add(id));
    onSurfaceChange({
      pane: 'thread',
      conversationId: promoted.id,
    });
  };

  const openRequest = (id: string) => {
    onSurfaceChange({
      pane: 'thread',
      conversationId: requestConversationId(id),
    });
  };

  if (surface.pane === 'friends') {
    const tab =
      surface.friendsTab === 'online' ||
      surface.friendsTab === 'all' ||
      surface.friendsTab === 'pending'
        ? surface.friendsTab
        : 'online';
    return (
      <FriendsPane
        tab={tab}
        onTabChange={(friendsTab) =>
          onSurfaceChange({ pane: 'friends', friendsTab })
        }
        onOpenFriend={(friendId) => {
          onSurfaceChange({
            pane: 'thread',
            conversationId: conversationIdForMember(friendId),
          });
        }}
        onCreatedGroup={(conversationId) => {
          onSurfaceChange({ pane: 'thread', conversationId });
        }}
      />
    );
  }

  if (surface.pane === 'notifications') {
    return <NotificationsPane onOpenNotification={onOpenNotification} />;
  }

  if (surface.pane === 'requests') {
    return <RequestsPane hiddenIds={hiddenRequestIds} onOpen={openRequest} />;
  }

  if (surface.pane === 'thread' && surface.conversationId) {
    const conversation = resolveConversation(surface.conversationId, {
      acceptedRequestIds,
    });
    if (!conversation) {
      return <IdlePane />;
    }
    const requestId =
      conversation.requestId ??
      messageRequestByConversationId(conversation.id)?.id;
    return (
      <div className="dm-thread">
        <DmConversationView
          key={conversation.id}
          conversation={conversation}
          onAcceptRequest={
            requestId ? () => acceptRequest(requestId) : undefined
          }
          onIgnoreRequest={
            requestId ? () => ignoreRequest(requestId) : undefined
          }
          onLeftConversation={() => onSurfaceChange({ pane: 'idle' })}
          onOpenConversation={(conversationId) =>
            onSurfaceChange({ pane: 'thread', conversationId })
          }
        />
      </div>
    );
  }

  return <IdlePane />;
}
