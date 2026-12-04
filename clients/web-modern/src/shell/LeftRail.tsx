import { Compass, Star, Volume2 } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type DragEvent,
  type MouseEvent,
} from 'react';
import { StatusGlyph, type PresenceStatus } from '../avatars/PresenceAvatar';
import { dmConversationList } from '../dm-home/demoData';
import {
  dmIncomingAttentionFromList,
  getDmConversationStoreVersion,
  mergeDmConversations,
  subscribeDmConversations,
} from '../dm-home/dmConversationStore';
import {
  getDmInboxPrefs,
  subscribeDmInboxPrefs,
} from '../dm-home/dmInboxPrefs';
import { EXTRA_SERVERS } from '../explore/demoExplore';
import { allowDemoFallback } from '../live';
import '../explore/explore.css';
import { UserAvatar } from '../avatars/UserAvatar';
import { SoftImage, publicAsset, sizedAssetUrl } from '../media';
import type { ServerNotificationLevel } from '../server-settings/types';
import {
  notifGlyphClass,
  notifGlyphForLevel,
  notifGlyphLabel,
  pingBubbleLabel,
  type ServerPingBubble,
} from './demoRailAttention';
import { loadPalette, type PfpPalette } from './pfpPalette';
import { readRailDrag, writeRailDrag } from './railSoftDrag';
import { SelfProfilePopout, type PopoutAnchor } from './SelfProfilePopout';
import { ServerFace } from './ServerFace';

const PROFILE_SRC = publicAsset('profile-self.jpg');
const LOGO_SRC = sizedAssetUrl(publicAsset('echo-mark.png'), 96);
const PROFILE_NAME = 'You';

/** Server id, DM hub, or Explore / more-servers. */
export type RailSelection = string | 'home' | 'explore';

export const RAIL_SERVERS = [
  {
    id: 's5',
    name: 'Echo',
    src: publicAsset('server-echo.png'),
  },
  {
    id: 's1',
    name: 'Atlas',
    src: publicAsset('server-atlas.jpg'),
  },
  {
    id: 's2',
    name: 'Harbor',
    src: publicAsset('server-harbor.jpg'),
  },
  {
    id: 's4',
    name: 'Drift',
    src: publicAsset('server-drift.jpg'),
  },
  {
    id: 's6',
    name: 'Pulse',
    src: publicAsset('server-pulse.jpg'),
  },
] as const;

export type RailServer = {
  id: string;
  name: string;
  src: string;
};

type LeftRailProps = {
  servers?: readonly RailServer[];
  /** Peek faces under the Explore control (extra / overflow servers). */
  explorePeekServers?: readonly RailServer[];
  activeId: RailSelection;
  onSelect: (id: RailSelection) => void;
  onServerContextMenu?: (
    server: RailServer,
    event: MouseEvent<HTMLButtonElement>,
  ) => void;
  onOpenUserSettings?: (
    section?: 'Profile' | 'Voice & Video' | 'Account',
  ) => void;
  customStatus?: string;
  onCustomStatusChange?: (value: string) => void;
  profileName?: string;
  /** Self avatar — beam fallback when empty / broken (live). */
  profileSrc?: string;
  /** Echo logo → DM hub (Mac Chat / web selectDMTab). */
  onOpenHome?: () => void;
  /** Echo Appearance → Action rail: left column or top strip. */
  placement?: 'left' | 'top';
  /** Echo-style mention ping bubbles (personal / role / broadcast). */
  pingBubbles?: Record<string, ServerPingBubble>;
  /** Non-mention unread activity (sliver on the selection pill). */
  plainUnread?: Record<string, true>;
  /** Servers with someone in a voice channel. */
  activeVoice?: Record<string, true>;
  /** Per-server notification level — drives M / @ / − glyphs. */
  notificationLevels?: Record<string, ServerNotificationLevel>;
  /** User setting: show unread / ping chrome on the rail. */
  showUnreadBadges?: boolean;
  /** Starred / pinned server ids (badge only; order comes from the parent). */
  starredIds?: readonly string[];
  /** Fifth face: latest server opened that is not already in the four slots. */
  recencyId?: string | null;
  /** Persist drag reorder — `fromId` dropped onto `toId`. */
  onReorder?: (fromId: string, toId: string) => void;
  /** Soft app mark (Style → App icon). */
  logoSrc?: string;
  /** i18n chrome labels. */
  labels?: {
    servers?: string;
    serverList?: string;
    directMessages?: string;
    explore?: string;
    yourProfile?: string;
  };
};

export function LeftRail({
  servers = RAIL_SERVERS,
  explorePeekServers = EXTRA_SERVERS,
  activeId,
  onSelect,
  onServerContextMenu,
  onOpenUserSettings,
  customStatus: customStatusProp,
  onCustomStatusChange,
  profileName = PROFILE_NAME,
  profileSrc,
  onOpenHome,
  placement = 'left',
  logoSrc,
  labels,
  pingBubbles = {},
  plainUnread = {},
  activeVoice = {},
  notificationLevels = {},
  showUnreadBadges = true,
  starredIds = [],
  recencyId = null,
  onReorder,
}: LeftRailProps) {
  const top = placement === 'top';
  const [palettes, setPalettes] = useState<Record<string, PfpPalette>>({});
  const [status, setStatus] = useState<PresenceStatus>('ONLINE');
  const [customStatusLocal, setCustomStatusLocal] = useState('');
  const customStatus = customStatusProp ?? customStatusLocal;
  const setCustomStatus = onCustomStatusChange ?? setCustomStatusLocal;
  const [popoutOpen, setPopoutOpen] = useState(false);
  const [anchor, setAnchor] = useState<PopoutAnchor | null>(null);
  const profileRef = useRef<HTMLButtonElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropOverId, setDropOverId] = useState<string | null>(null);
  const skipClickRef = useRef(false);
  const starredSet = new Set(starredIds);
  const reorderable = typeof onReorder === 'function';

  const dmStoreVersion = useSyncExternalStore(
    subscribeDmConversations,
    getDmConversationStoreVersion,
    () => 0,
  );
  const dmPrefs = useSyncExternalStore(
    subscribeDmInboxPrefs,
    getDmInboxPrefs,
    getDmInboxPrefs,
  );
  const dmUnreadCount = useMemo(() => {
    void dmStoreVersion;
    if (!allowDemoFallback()) return 0;
    const list = mergeDmConversations(dmConversationList()).filter(
      (row) => !dmPrefs.hidden.includes(row.id),
    );
    return dmIncomingAttentionFromList(list, 1).totalUnread;
  }, [dmStoreVersion, dmPrefs.hidden]);
  const showDmBadge =
    showUnreadBadges && activeId !== 'home' && dmUnreadCount > 0;

  useEffect(() => {
    let cancelled = false;
    const run = () => {
      const faces = allowDemoFallback() ? RAIL_SERVERS : servers;
      void Promise.all(
        faces.map(async (server) => {
          if (!server.src?.trim()) return [server.id, null] as const;
          const palette = await loadPalette(sizedAssetUrl(server.src, 96));
          return [server.id, palette] as const;
        }),
      ).then((entries) => {
        if (cancelled) return;
        setPalettes(
          Object.fromEntries(
            entries.filter((entry): entry is readonly [string, PfpPalette] =>
              Boolean(entry[1]),
            ),
          ),
        );
      });
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 1200 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const t = window.setTimeout(run, 1);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [servers]);

  const openSelfPopout = () => {
    const el = profileRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setAnchor({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
    });
    setPopoutOpen(true);
  };

  const chrome = {
    servers: labels?.servers ?? 'Servers',
    serverList: labels?.serverList ?? 'Server list',
    directMessages: labels?.directMessages ?? 'Direct messages',
    explore: labels?.explore ?? 'Explore',
    yourProfile: labels?.yourProfile ?? 'Your profile',
  };
  const homeLogo = logoSrc ?? LOGO_SRC;

  return (
    <aside
      className={`rail ${top ? 'is-top' : 'is-left'}`}
      aria-label={chrome.servers}
    >
      <div className="rail-top">
        <button
          type="button"
          className={`logo ${activeId === 'home' ? 'is-active' : ''}`}
          aria-label={
            showDmBadge
              ? `${chrome.directMessages} — ${dmUnreadCount} unread`
              : chrome.directMessages
          }
          aria-current={activeId === 'home' ? 'true' : undefined}
          title={
            showDmBadge
              ? `${chrome.directMessages} — ${dmUnreadCount} unread`
              : chrome.directMessages
          }
          onClick={() => {
            onOpenHome?.();
            onSelect('home');
          }}
        >
          <SoftImage
            className="logo-img"
            src={homeLogo}
            alt=""
            width={44}
            height={44}
            loading="eager"
            fetchPriority="low"
            draggable={false}
          />
          {showDmBadge ? (
            <span className="logo-ping server-ping is-personal" aria-hidden>
              {dmUnreadCount > 99 ? '99+' : dmUnreadCount}
            </span>
          ) : null}
        </button>
      </div>

      <nav className="rail-servers" aria-label={chrome.serverList}>
        {servers.map((server) => {
          const active = activeId === server.id;
          const palette = palettes[server.id];
          const pillStyle = {
            ['--pill-solid' as string]: palette?.solid ?? '#2a3340',
          } as CSSProperties;
          const ping = showUnreadBadges ? pingBubbles[server.id] : undefined;
          const unread =
            showUnreadBadges && !active && !ping && !!plainUnread[server.id];
          const voice = !!activeVoice[server.id];
          const starred = starredSet.has(server.id);
          const notif = showUnreadBadges
            ? notifGlyphForLevel(notificationLevels[server.id])
            : null;
          const recent = recencyId === server.id;
          const titleBits = [
            server.name,
            starred ? 'Starred' : '',
            voice ? 'Active voice' : '',
            ping ? pingBubbleLabel(ping) : '',
            unread ? 'Unread messages' : '',
            notif ? notifGlyphLabel(notif) : '',
            reorderable ? 'Drag to reorder' : '',
            recent ? 'Recent' : '',
          ].filter(Boolean);
          const isDragging = draggingId === server.id;
          const isDropTarget =
            dropOverId === server.id &&
            draggingId !== null &&
            draggingId !== server.id;

          const clearRailDrag = () => {
            setDraggingId(null);
            setDropOverId(null);
          };

          return (
            <button
              key={server.id}
              type="button"
              className={[
                'server',
                active ? 'is-active' : '',
                unread ? 'has-unread' : '',
                starred ? 'is-starred' : '',
                reorderable ? 'is-reorderable' : '',
                recent ? 'is-recent' : '',
                isDragging ? 'is-dragging' : '',
                isDropTarget ? 'is-drop-target' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={titleBits.join(' — ')}
              title={titleBits.join(' — ')}
              aria-current={active ? 'true' : undefined}
              aria-grabbed={reorderable ? isDragging : undefined}
              style={pillStyle}
              draggable={reorderable}
              onClick={() => {
                if (skipClickRef.current) {
                  skipClickRef.current = false;
                  return;
                }
                onSelect(server.id);
              }}
              onContextMenu={(event) => {
                onServerContextMenu?.(server, event);
              }}
              onDragStart={
                reorderable
                  ? (event: DragEvent<HTMLButtonElement>) => {
                      writeRailDrag(event, server.id);
                      setDraggingId(server.id);
                      setDropOverId(null);
                    }
                  : undefined
              }
              onDragOver={
                reorderable
                  ? (event: DragEvent<HTMLButtonElement>) => {
                      if (!draggingId || draggingId === server.id) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = 'move';
                      setDropOverId(server.id);
                    }
                  : undefined
              }
              onDragLeave={
                reorderable
                  ? () => {
                      setDropOverId((id) => (id === server.id ? null : id));
                    }
                  : undefined
              }
              onDrop={
                reorderable
                  ? (event: DragEvent<HTMLButtonElement>) => {
                      event.preventDefault();
                      const fromId = readRailDrag(event) || draggingId;
                      if (fromId && fromId !== server.id) {
                        skipClickRef.current = true;
                        onReorder?.(fromId, server.id);
                      }
                      clearRailDrag();
                    }
                  : undefined
              }
              onDragEnd={reorderable ? clearRailDrag : undefined}
            >
              <span className="server-pill" aria-hidden="true" />
              {unread ? (
                <span className="server-unread-sliver" aria-hidden="true" />
              ) : null}
              <span className="server-face-wrap">
                <ServerFace
                  className="server-face"
                  name={server.name}
                  src={server.src}
                  size={44}
                  priority={active}
                />
                {starred ? (
                  <span className="server-star-tag" aria-hidden="true">
                    <Star strokeWidth={2.5} />
                  </span>
                ) : null}
                {/* One bottom-right badge only — priority: ping > voice > notif/mute */}
                {ping ? (
                  <span className="server-corner-tags" aria-hidden="true">
                    <span className={`server-ping is-${ping.kind}`}>
                      {ping.count > 99 ? '99+' : ping.count}
                    </span>
                  </span>
                ) : voice ? (
                  <span className="server-corner-tags" aria-hidden="true">
                    <span className="server-voice-tag">
                      <Volume2 strokeWidth={2.5} />
                    </span>
                  </span>
                ) : notif ? (
                  <span className="server-corner-tags" aria-hidden="true">
                    <span
                      className={`server-notif-tag ${notifGlyphClass(notif)}`}
                    >
                      {notif}
                    </span>
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          className={`rail-explore ${
            activeId === 'explore' ||
            explorePeekServers.some((row) => row.id === activeId)
              ? 'is-active'
              : ''
          }`}
          aria-label={chrome.explore}
          aria-current={
            activeId === 'explore' ||
            explorePeekServers.some((row) => row.id === activeId)
              ? 'true'
              : undefined
          }
          title={chrome.explore}
          onClick={() => onSelect('explore')}
        >
          <span className="rail-explore-pill" aria-hidden="true" />
          <span className="rail-explore-disk">
            <span className="rail-explore-stack" aria-hidden="true">
              {explorePeekServers.slice(0, 3).map((server) => (
                <ServerFace
                  key={server.id}
                  className="rail-explore-face"
                  name={server.name}
                  src={server.src}
                  size={28}
                />
              ))}
            </span>
            <span className="rail-explore-veil" aria-hidden="true" />
            <Compass className="rail-explore-glyph" strokeWidth={2.25} />
          </span>
        </button>
      </nav>

      <div className="rail-bottom">
        <button
          ref={profileRef}
          type="button"
          className={`profile ${popoutOpen ? 'is-open' : ''}`}
          aria-label={chrome.yourProfile}
          aria-haspopup="dialog"
          aria-expanded={popoutOpen}
          onClick={() => {
            if (popoutOpen) setPopoutOpen(false);
            else openSelfPopout();
          }}
        >
          <UserAvatar
            className="profile-face"
            name={profileName}
            email={profileName}
            src={profileSrc || (allowDemoFallback() ? PROFILE_SRC : undefined)}
            size={44}
            priority
          />
          <StatusGlyph
            status={status}
            size={14}
            ring={2.5}
            ringColor="var(--bg-rail)"
            className="profile-status"
          />
        </button>
      </div>

      <SelfProfilePopout
        open={popoutOpen}
        anchor={anchor}
        status={status}
        customStatus={customStatus}
        profileName={profileName}
        profileSrc={
          profileSrc || (allowDemoFallback() ? PROFILE_SRC : undefined)
        }
        preferBelow={top}
        onClose={() => setPopoutOpen(false)}
        onStatusChange={setStatus}
        onCustomStatusChange={setCustomStatus}
        onOpenSettings={() => onOpenUserSettings?.('Profile')}
      />
    </aside>
  );
}
