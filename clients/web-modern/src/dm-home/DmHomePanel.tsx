import {
  Bell,
  Eye,
  EyeOff,
  Inbox,
  MoreHorizontal,
  Phone,
  Star,
  Users,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import type { LucideProps } from 'lucide-react';
import {
  GroupAvatarCollage,
  PresenceAvatar,
  StatusGlyph,
  UserAvatar,
} from '../avatars';
import {
  getActiveDmCallConversationId,
  subscribeActiveDmCall,
} from '../dm-call';
import { SoftImage } from '../media';
import { ServerPanelSearch } from '../server-panel/ServerPanelSearch';
import '../server-panel/server-panel.css';
import { densityAvatars, useDensity } from '../theme';
import {
  conversationFromRequest,
  dmConversationList,
  dmMessageRequests,
  dmNotifications,
  messageRequestByConversationId,
} from './demoData';
import {
  getDmConversationStoreVersion,
  mergeDmConversations,
  subscribeDmConversations,
} from './dmConversationStore';
import { getLiveDmState, subscribeLiveDm } from './liveDmStore';
import {
  getDmInboxPrefs,
  hideDmConversation,
  isDmFavorite,
  reorderDmInbox,
  subscribeDmInboxPrefs,
  toggleDmFavorite,
  unhideDmConversation,
} from './dmInboxPrefs';
import type { DmConversation, DmPane, DmSurface } from './types';
import './dm-home.css';

const DM_REORDER_MIME = 'application/x-echo-dm-reorder';

type DmHomePanelProps = {
  surface: DmSurface;
  onSurfaceChange: (next: DmSurface) => void;
  displayName: string;
  username: string;
  customStatus?: string;
  avatarSrc?: string;
  bannerSrc?: string;
  status?: 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE';
  onOpenProfile?: () => void;
};

type ShortcutPane = Extract<DmPane, 'friends' | 'requests' | 'notifications'>;

const SHORTCUTS: Array<{
  pane: ShortcutPane;
  label: string;
  Icon: ComponentType<LucideProps>;
}> = [
  { pane: 'friends', label: 'Friends', Icon: Users },
  { pane: 'requests', label: 'Message requests', Icon: Inbox },
  { pane: 'notifications', label: 'Notifications', Icon: Bell },
];

function RowAvatar({
  conversation,
  ringColor,
  size,
}: {
  conversation: DmConversation;
  ringColor: string;
  size: number;
}) {
  if (conversation.kind === 'group') {
    return (
      <GroupAvatarCollage
        faces={(conversation.members ?? []).map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          avatarSrc: m.avatarSrc,
        }))}
        size={size}
        gutterColor={ringColor}
      />
    );
  }
  if (conversation.kind === 'notes') {
    return (
      <UserAvatar
        name={conversation.name}
        email={conversation.email}
        size={size}
        src={conversation.avatarSrc}
      />
    );
  }
  return (
    <PresenceAvatar
      name={conversation.name}
      email={conversation.email}
      size={size}
      status={conversation.status}
      ringColor={ringColor}
      src={conversation.avatarSrc}
    />
  );
}

type RowMenuState = {
  conversationId: string;
  x: number;
  y: number;
};

function isPinnedRow(conversation: DmConversation): boolean {
  return conversation.kind === 'notes' || !!conversation.isRequest;
}

function canReorderRow(conversation: DmConversation): boolean {
  return !isPinnedRow(conversation) && !isDmFavorite(conversation.id);
}

function sortInbox(rows: DmConversation[], order: string[]): DmConversation[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  const byOrder = (a: DmConversation, b: DmConversation) => {
    const ai = rank.has(a.id)
      ? (rank.get(a.id) as number)
      : Number.MAX_SAFE_INTEGER;
    const bi = rank.has(b.id)
      ? (rank.get(b.id) as number)
      : Number.MAX_SAFE_INTEGER;
    if (ai !== bi) return ai - bi;
    return 0;
  };

  const notes = rows.filter((row) => row.kind === 'notes');
  const requests = rows.filter((row) => row.kind !== 'notes' && row.isRequest);
  const favorites = rows
    .filter(
      (row) => row.kind !== 'notes' && !row.isRequest && isDmFavorite(row.id),
    )
    .sort(byOrder);
  const rest = rows
    .filter(
      (row) => row.kind !== 'notes' && !row.isRequest && !isDmFavorite(row.id),
    )
    .sort(byOrder);

  return [...notes, ...requests, ...favorites, ...rest];
}

export function DmHomePanel({
  surface,
  onSurfaceChange,
  displayName,
  username,
  customStatus,
  avatarSrc,
  bannerSrc,
  status = 'OFFLINE',
  onOpenProfile,
}: DmHomePanelProps) {
  const density = useDensity();
  const rowAvatar = densityAvatars(density).dm;
  const activeCallId = useSyncExternalStore(
    subscribeActiveDmCall,
    getActiveDmCallConversationId,
    () => null,
  );
  const storeVersion = useSyncExternalStore(
    subscribeDmConversations,
    getDmConversationStoreVersion,
    () => 0,
  );
  const liveDmEpoch = useSyncExternalStore(
    subscribeLiveDm,
    () => `${getLiveDmState().status}:${getLiveDmState().threads.length}`,
    () => '0',
  );
  const prefs = useSyncExternalStore(
    subscribeDmInboxPrefs,
    getDmInboxPrefs,
    getDmInboxPrefs,
  );

  const [query, setQuery] = useState('');
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const [menu, setMenu] = useState<RowMenuState | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [unreadById, setUnreadById] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      mergeDmConversations(dmConversationList())
        .filter((c) => c.unread)
        .map((c) => [c.id, c.unread ?? 0]),
    ),
  );

  const searching = query.trim().length > 0;
  const conversations = useMemo(() => {
    void storeVersion;
    void liveDmEpoch;
    return mergeDmConversations(dmConversationList());
  }, [storeVersion, liveDmEpoch, surface.pane, surface.conversationId]);

  /** Preview request threads mount temporarily in the DM list while open. */
  const previewRequest = useMemo(() => {
    if (surface.pane !== 'thread' || !surface.conversationId) return null;
    const req = messageRequestByConversationId(surface.conversationId);
    return req ? conversationFromRequest(req) : null;
  }, [surface.pane, surface.conversationId]);

  const { visible, hidden } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (c: DmConversation) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.username?.toLowerCase().includes(q) ?? false) ||
      c.snippet.toLowerCase().includes(q) ||
      (c.members?.some((m) => m.name.toLowerCase().includes(q)) ?? false);

    const all = conversations.filter(match);
    let visibleRows = all.filter((c) => !prefs.hidden.includes(c.id));
    const hiddenRows = all.filter((c) => prefs.hidden.includes(c.id));

    if (previewRequest && !prefs.hidden.includes(previewRequest.id)) {
      if (!visibleRows.some((row) => row.id === previewRequest.id)) {
        if (match(previewRequest)) {
          visibleRows = [previewRequest, ...visibleRows];
        }
      }
    }

    return {
      visible: sortInbox(visibleRows, prefs.order),
      hidden: hiddenRows,
    };
  }, [
    query,
    previewRequest,
    conversations,
    prefs.hidden,
    prefs.order,
    prefs.favorites,
  ]);

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const counts: Record<ShortcutPane, number> = {
    friends: 0,
    requests: dmMessageRequests().length,
    notifications: dmNotifications().filter((n) => n.unread).length,
  };

  const openThread = (conversation: DmConversation) => {
    setUnreadById((map) => {
      const next = { ...map };
      delete next[conversation.id];
      return next;
    });
    setMenu(null);
    onSurfaceChange({ pane: 'thread', conversationId: conversation.id });
  };

  const toggleShortcut = (pane: ShortcutPane) =>
    onSurfaceChange(
      surface.pane === pane
        ? { pane: 'idle' }
        : pane === 'friends'
          ? { pane: 'friends', friendsTab: 'online' }
          : { pane },
    );

  const openRowMenu = (
    conversation: DmConversation,
    event: ReactMouseEvent | ReactKeyboardEvent,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (conversation.kind === 'notes') return;
    let x = 0;
    let y = 0;
    if ('clientX' in event && (event.clientX !== 0 || event.clientY !== 0)) {
      x = event.clientX;
      y = event.clientY;
    } else {
      const el = event.currentTarget as HTMLElement;
      const rect = el.getBoundingClientRect();
      x = rect.right;
      y = rect.bottom;
    }
    setMenu({
      conversationId: conversation.id,
      x,
      y,
    });
  };

  const menuConversation =
    menu &&
    [...visible, ...hidden].find((row) => row.id === menu.conversationId);

  const clearDrag = () => {
    setDraggingId(null);
    setDropTargetId(null);
  };

  const reorderableIds = useMemo(
    () => visible.filter(canReorderRow).map((row) => row.id),
    [visible, prefs.favorites],
  );

  const onRowDragStart = (
    conversation: DmConversation,
    event: ReactDragEvent,
  ) => {
    if (!canReorderRow(conversation) || searching) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(DM_REORDER_MIME, conversation.id);
    event.dataTransfer.setData('text/plain', conversation.id);
    setDraggingId(conversation.id);
    setMenu(null);
  };

  const onRowDragOver = (
    conversation: DmConversation,
    event: ReactDragEvent,
  ) => {
    if (!draggingId || !canReorderRow(conversation)) return;
    if (draggingId === conversation.id) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDropTargetId(conversation.id);
  };

  const onRowDrop = (conversation: DmConversation, event: ReactDragEvent) => {
    event.preventDefault();
    const fromId =
      event.dataTransfer.getData(DM_REORDER_MIME) ||
      event.dataTransfer.getData('text/plain') ||
      draggingId;
    if (!fromId || !canReorderRow(conversation) || fromId === conversation.id) {
      clearDrag();
      return;
    }
    const base =
      reorderableIds.length > 0
        ? reorderableIds
        : prefs.order.length > 0
          ? prefs.order
          : visible.filter(canReorderRow).map((row) => row.id);
    reorderDmInbox(fromId, conversation.id, base);
    clearDrag();
  };

  return (
    <aside className="sp dm-panel" aria-label="Direct messages">
      <button
        type="button"
        className="dm-hero"
        onClick={onOpenProfile}
        aria-label="Open your profile"
      >
        <span className="dm-hero-banner">
          {bannerSrc ? (
            <SoftImage
              className="dm-hero-banner-img"
              src={bannerSrc}
              alt=""
              displaySize={640}
              draggable={false}
            />
          ) : null}
        </span>
        <span className="dm-hero-avatar">
          {avatarSrc ? (
            <SoftImage
              className="dm-hero-avatar-img"
              src={avatarSrc}
              alt=""
              displaySize={128}
              draggable={false}
            />
          ) : (
            <UserAvatar
              className="dm-hero-avatar-img"
              name={displayName}
              email={username}
              size={64}
            />
          )}
          <StatusGlyph
            status={status}
            size={14}
            ring={3}
            ringColor="var(--bg-panel)"
            className="dm-hero-status"
          />
        </span>
      </button>

      <div className="sp-top dm-top">
        <div className="sp-header">
          <span className="sp-header-name">{displayName}</span>
          <p className="sp-header-subtitle">
            {customStatus ? customStatus : `@${username}`}
          </p>
        </div>
        <ServerPanelSearch
          value={query}
          onChange={setQuery}
          placeholder="Find a conversation"
        />
      </div>

      <div className="sp-scroll">
        {!searching ? (
          <nav className="sp-utility" aria-label="Direct message shortcuts">
            {SHORTCUTS.map(({ pane, label, Icon }) => {
              const active = surface.pane === pane;
              const count = counts[pane];
              return (
                <button
                  key={pane}
                  type="button"
                  className={`sp-row ${active ? 'is-active' : ''}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => toggleShortcut(pane)}
                >
                  <span className="sp-row-icon">
                    <Icon className="sp-icon" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="sp-row-label">{label}</span>
                  {count > 0 ? (
                    <span className="dm-count" aria-label={`${count} new`}>
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        ) : null}

        {visible.length === 0 ? (
          <p className="dm-list-empty">
            {searching ? 'No conversations found.' : 'No conversations yet.'}
          </p>
        ) : (
          <ul className="dm-list">
            {visible.map((conversation) => {
              const active =
                surface.pane === 'thread' &&
                surface.conversationId === conversation.id;
              const unread = unreadById[conversation.id] ?? 0;
              const inCall = activeCallId === conversation.id;
              const favorite = prefs.favorites.includes(conversation.id);
              const reorderable = canReorderRow(conversation) && !searching;
              const dragging = draggingId === conversation.id;
              const dropTarget =
                dropTargetId === conversation.id &&
                draggingId !== conversation.id;
              return (
                <li
                  key={conversation.id}
                  className={[
                    'dm-convo-item',
                    reorderable ? 'is-reorderable' : '',
                    dragging ? 'is-dragging' : '',
                    dropTarget ? 'is-drop-target' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  draggable={reorderable}
                  onDragStart={(event) => onRowDragStart(conversation, event)}
                  onDragOver={(event) => onRowDragOver(conversation, event)}
                  onDragLeave={() => {
                    setDropTargetId((id) =>
                      id === conversation.id ? null : id,
                    );
                  }}
                  onDrop={(event) => onRowDrop(conversation, event)}
                  onDragEnd={clearDrag}
                >
                  <button
                    type="button"
                    className={`sp-row sp-dm dm-convo-row ${active ? 'is-active' : ''} ${unread > 0 ? 'is-unread' : ''} ${inCall ? 'is-in-call' : ''} ${favorite ? 'is-favorite' : ''}`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => openThread(conversation)}
                    onContextMenu={(event) => openRowMenu(conversation, event)}
                  >
                    <RowAvatar
                      conversation={conversation}
                      ringColor={active ? 'var(--row)' : 'var(--bg-panel)'}
                      size={rowAvatar}
                    />
                    <span className="sp-dm-copy">
                      <span className="sp-dm-top">
                        <span className="sp-dm-name">
                          {favorite ? (
                            <Star
                              className="dm-fav-glyph"
                              strokeWidth={2.25}
                              aria-hidden
                            />
                          ) : null}
                          {conversation.name}
                        </span>
                        {inCall ? (
                          <span className="dm-row-call" title="In a call">
                            <Phone strokeWidth={2.25} aria-hidden />
                          </span>
                        ) : (
                          <span className="sp-dm-time">
                            {conversation.time}
                          </span>
                        )}
                      </span>
                      <span className="dm-row-bottom">
                        <span className="sp-dm-snippet">
                          {inCall
                            ? 'In a call'
                            : conversation.isRequest
                              ? `Request · ${conversation.snippet}`
                              : conversation.snippet}
                        </span>
                        {unread > 0 && !inCall ? (
                          <span className="dm-count is-strong">{unread}</span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                  {conversation.kind !== 'notes' ? (
                    <button
                      type="button"
                      className="dm-row-more"
                      aria-label="Conversation actions"
                      onClick={(event) => openRowMenu(conversation, event)}
                    >
                      <MoreHorizontal strokeWidth={2.25} aria-hidden />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {hidden.length > 0 ? (
          <div className="dm-hidden-block">
            <button
              type="button"
              className="dm-hidden-toggle"
              aria-expanded={hiddenOpen}
              onClick={() => setHiddenOpen((v) => !v)}
            >
              <EyeOff strokeWidth={2} aria-hidden />
              Hidden
              <span className="dm-tab-count">{hidden.length}</span>
            </button>
            {hiddenOpen ? (
              <ul className="dm-list dm-hidden-list">
                {hidden.map((conversation) => (
                  <li key={conversation.id}>
                    <div className="dm-hidden-row">
                      <button
                        type="button"
                        className="sp-row sp-dm dm-convo-row is-hidden-row"
                        onClick={() => openThread(conversation)}
                      >
                        <RowAvatar
                          conversation={conversation}
                          ringColor="var(--bg-panel)"
                          size={rowAvatar}
                        />
                        <span className="sp-dm-copy">
                          <span className="sp-dm-top">
                            <span className="sp-dm-name">
                              {conversation.name}
                            </span>
                          </span>
                          <span className="sp-dm-snippet">
                            {conversation.snippet}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="dm-icon-btn"
                        aria-label={`Unhide ${conversation.name}`}
                        title="Unhide"
                        onClick={() => unhideDmConversation(conversation.id)}
                      >
                        <Eye strokeWidth={2} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      {menu && menuConversation ? (
        <div
          ref={menuRef}
          className="dm-row-menu"
          style={{ left: menu.x, top: menu.y }}
          role="menu"
        >
          <button
            type="button"
            className="dm-row-menu-item"
            role="menuitem"
            onClick={() => {
              toggleDmFavorite(menuConversation.id);
              setMenu(null);
            }}
          >
            <Star strokeWidth={2} aria-hidden />
            {prefs.favorites.includes(menuConversation.id)
              ? 'Unfavorite'
              : 'Favorite'}
          </button>
          {prefs.hidden.includes(menuConversation.id) ? (
            <button
              type="button"
              className="dm-row-menu-item"
              role="menuitem"
              onClick={() => {
                unhideDmConversation(menuConversation.id);
                setMenu(null);
              }}
            >
              <Eye strokeWidth={2} aria-hidden />
              Unhide
            </button>
          ) : (
            <button
              type="button"
              className="dm-row-menu-item"
              role="menuitem"
              onClick={() => {
                hideDmConversation(menuConversation.id);
                if (
                  surface.pane === 'thread' &&
                  surface.conversationId === menuConversation.id
                ) {
                  onSurfaceChange({ pane: 'idle' });
                }
                setMenu(null);
              }}
            >
              <EyeOff strokeWidth={2} aria-hidden />
              Hide
            </button>
          )}
        </div>
      ) : null}
    </aside>
  );
}
