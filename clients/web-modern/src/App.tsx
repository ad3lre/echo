import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ProfileProvider } from './profile/ProfileContext';
import { canManageChannels } from './live/permissions';
import {
  ensureLiveRoles,
  getLiveRolesVersion,
  subscribeLiveRoles,
} from './live/liveRolesStore';
import { ECHO_FOCUS_CHANNEL_SEARCH } from './chat/ChatSearchBar';
import { CHAT_MEMBERS } from './chat/demoChat';
import { loadEchoSnapshotFromPublic, registerSeedMembers } from './seed';
import { SERVER_PANELS, ServerChannelPanel } from './server-panel';
import type {
  ServerNotificationLevel,
  ServerSettingsState,
} from './server-settings/types';
import type {
  ServerQuickMenuAction,
  ServerQuickMenuVariant,
} from './server-settings/ServerQuickMenu';
import { DmHomePanel, DmHomeWorkspace } from './dm-home';
import { conversationIdForMember, queueDmDraft } from './dm-home/openDm';
import type { DmNotificationTarget, DmSurface } from './dm-home/types';
import {
  EXTRA_SERVERS,
  listingForInviteCode,
  markListingJoined,
  railServerFromCreate,
  railServerFromListing,
  type ExploreListing,
} from './explore';
import {
  createServer,
  deleteServer as deleteServerApi,
  fetchInvitePreview,
  invitePreviewToListing,
  joinDirectoryServer,
  joinInvite,
  leaveServer as leaveServerApi,
  patchAuthMe,
  patchServerPreferences,
  putServerNotificationLevel,
} from './api';
import { publicAsset, resolveMediaUrl } from './media';
import {
  DEMO_NOTIF_LEVELS,
  DEMO_PING_BUBBLES,
  DEMO_PLAIN_UNREAD,
  demoActiveVoiceByServerId,
} from './shell/demoRailAttention';
import {
  DICTIONARIES,
  formatChrome,
  I18nProvider,
  localeFromLanguage,
} from './i18n';
import { BootLoadingScreen } from './shell/BootLoadingScreen';
import { DeployCountdown } from './shell/DeployCountdown';
import {
  parseLocation,
  replaceAppUrl,
  viewForChannelId,
} from './shell/history';
import { LeftRail, RAIL_SERVERS, type RailSelection } from './shell/LeftRail';
import type { RailServer } from './shell/LeftRail';
import type { ServerPingBubble } from './shell/demoRailAttention';
import { setLiveMode } from './shell/liveModeStore';
import {
  allowDemoFallback,
  bootLiveEcho,
  emptyServerPanel,
  isLiveDeploymentHost,
  refreshLiveWorkspace,
  subscribeLiveWorkspaceRefresh,
  teardownLiveEcho,
  useLiveEcho,
} from './live';
import type { ServerPanelModel } from './server-panel/types';
import { PhoneTabBar } from './shell/PhoneTabBar';
import {
  dualLayoutClass,
  useShellMode,
  type PhoneTab,
  type ShellSurface,
} from './shell/shellLayout';
import { ServerDownGate } from './shell/ServerDownGate';
import {
  WelcomeBackStrip,
  type ShellStatusKind,
} from './shell/WelcomeBackStrip';
import {
  getRailPrefs,
  noteServerOpened,
  pinToActionRail,
  removeServerFromRailPrefs,
  reorderActionRail,
  resolveActionRail,
  subscribeRailPrefs,
  unpinFromActionRail,
} from './shell/railPrefs';
import type { ServerSettingsSection } from './server-settings/types';
import {
  appIconById,
  applyAccent,
  applyDensity,
  applyThemePreference,
  isThemeHotkey,
  persistSyncSystemTheme,
  persistThemePreference,
  readStoredDensity,
  readStoredSyncSystemTheme,
  readStoredTheme,
  resolveEffectivePreference,
  systemThemePreference,
  toggleTheme,
} from './theme';
import { toast, ToastProvider } from './toast';
import {
  eventMatchesKeybind,
  isTypingTarget,
} from './user-settings/matchKeybind';
import {
  defaultUserSettings,
  type UserSettingsSection,
  type UserSettingsState,
} from './user-settings/types';
import {
  getVoiceOccupancyEpoch,
  subscribeVoiceOccupancy,
  useLocalVoiceMedia,
  VoiceGuildPip,
  type JoinedVoice,
} from './voice';
import { Workspace, type WorkspaceView } from './views';
import {
  clearWelcomeSessionFlags,
  consumeNewDeviceAlert,
  markWelcomeBackShown,
  readSignedIn,
  readWelcomeBackPending,
  WelcomeGate,
  writeSignedIn,
} from './welcome';
import './shell/shell-layout.css';

const UserSettingsModal = lazy(() =>
  import('./user-settings/UserSettingsModal').then((m) => ({
    default: m.UserSettingsModal,
  })),
);
const ServerSettingsModal = lazy(() =>
  import('./server-settings/ServerSettingsModal').then((m) => ({
    default: m.ServerSettingsModal,
  })),
);
const ServerQuickMenu = lazy(() =>
  import('./server-settings/ServerQuickMenu').then((m) => ({
    default: m.ServerQuickMenu,
  })),
);
const ServerNotificationModal = lazy(() =>
  import('./server-settings/ServerNotificationModal').then((m) => ({
    default: m.ServerNotificationModal,
  })),
);
const ExploreView = lazy(() =>
  import('./explore/ExploreView').then((m) => ({ default: m.ExploreView })),
);
const ExtraServersPanel = lazy(() =>
  import('./explore/ExtraServersPanel').then((m) => ({
    default: m.ExtraServersPanel,
  })),
);
const AddServerModal = lazy(() =>
  import('./explore/AddServerModal').then((m) => ({
    default: m.AddServerModal,
  })),
);
const InviteLandingModal = lazy(() =>
  import('./explore/InviteLandingModal').then((m) => ({
    default: m.InviteLandingModal,
  })),
);

function defaultViewForServer(): WorkspaceView {
  return { kind: 'utility', id: 'home' };
}

type QuickMenuState = {
  serverId: string;
  serverName: string;
  x: number;
  y: number;
  variant: ServerQuickMenuVariant;
};

function readQueryFlag(key: string): boolean {
  try {
    return new URLSearchParams(window.location.search).get(key) === '1';
  } catch {
    return false;
  }
}

function clearQueryFlag(key: string) {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(key)) return;
    url.searchParams.delete(key);
    window.history.replaceState(
      {},
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  } catch {
    /* ignore */
  }
}

export function App() {
  const bootLocation = useMemo(() => parseLocation(), []);
  const live = useLiveEcho();
  const [signedIn, setSignedIn] = useState(() => readSignedIn());
  const [authBootstrapped, setAuthBootstrapped] = useState(() =>
    readSignedIn(),
  );
  const shellMode = useShellMode();
  const [shellSurface, setShellSurface] = useState<ShellSurface>('nav');
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('chat');
  const [welcomeBackOpen, setWelcomeBackOpen] = useState(false);
  const [connFlash, setConnFlash] = useState<ShellStatusKind | null>(null);
  const socketWasDownRef = useRef(false);
  const connIntroShownRef = useRef(false);
  const [serverDownOpen, setServerDownOpen] = useState(() =>
    readQueryFlag('down'),
  );
  const [deployOpen, setDeployOpen] = useState(() => readQueryFlag('deploy'));
  const railPrefs = useSyncExternalStore(
    subscribeRailPrefs,
    getRailPrefs,
    getRailPrefs,
  );
  const voiceOccupancyEpoch = useSyncExternalStore(
    subscribeVoiceOccupancy,
    getVoiceOccupancyEpoch,
    getVoiceOccupancyEpoch,
  );
  const liveRolesVersion = useSyncExternalStore(
    subscribeLiveRoles,
    getLiveRolesVersion,
    () => 0,
  );
  void liveRolesVersion;
  const [sessionServers, setSessionServers] = useState<RailServer[]>([]);
  const [extraServers, setExtraServers] = useState<RailServer[]>(() =>
    allowDemoFallback() ? [...EXTRA_SERVERS] : [],
  );
  const [activeId, setActiveId] = useState<RailSelection>(
    () => bootLocation.activeId || 'home',
  );
  useEffect(() => {
    if (
      typeof activeId === 'string' &&
      activeId !== 'home' &&
      activeId !== 'explore'
    ) {
      void ensureLiveRoles(activeId);
    }
  }, [activeId]);
  /** Bumps after Discord seed JSON import so SERVER_PANELS.s5 re-reads. */
  const [seedEpoch, setSeedEpoch] = useState(0);
  const isDmHome = activeId === 'home';
  const isExplore = activeId === 'explore';
  const [exploreFocusId, setExploreFocusId] = useState<string | null>(null);

  const demoOk = allowDemoFallback();
  const primaryServers = live.active
    ? live.railServers
    : demoOk
      ? [...RAIL_SERVERS]
      : live.railServers;

  const resolvePanel = useCallback(
    (serverId: string): ServerPanelModel | undefined => {
      if (live.panels[serverId]) return live.panels[serverId];
      if (!demoOk) return undefined;
      return SERVER_PANELS[serverId];
    },
    [demoOk, live.panels],
  );

  const server = useMemo(() => {
    void seedEpoch;
    if (isDmHome || isExplore) {
      if (live.active && live.railServers[0]) {
        return (
          live.panels[live.railServers[0].id] ??
          emptyServerPanel({
            id: live.railServers[0].id,
            name: live.railServers[0].name,
          })
        );
      }
      return demoOk ? SERVER_PANELS.s1 : emptyServerPanel();
    }
    return (
      resolvePanel(activeId) ??
      (demoOk ? SERVER_PANELS.s1 : emptyServerPanel({ id: activeId }))
    );
  }, [
    activeId,
    isDmHome,
    isExplore,
    seedEpoch,
    live.active,
    live.railServers,
    live.panels,
    resolvePanel,
    demoOk,
  ]);
  const [view, setView] = useState<WorkspaceView>(() => {
    if (
      bootLocation.channelId &&
      bootLocation.activeId !== 'home' &&
      bootLocation.activeId !== 'explore'
    ) {
      const panel = allowDemoFallback()
        ? (SERVER_PANELS[bootLocation.activeId] ?? SERVER_PANELS.s1)
        : emptyServerPanel({ id: bootLocation.activeId });
      return (
        viewForChannelId(bootLocation.channelId, panel) ??
        defaultViewForServer()
      );
    }
    return defaultViewForServer();
  });
  /** When set, next server switch uses this view instead of the utility home default. */
  const pendingServerViewRef = useRef<WorkspaceView | null>(
    bootLocation.channelId &&
      bootLocation.activeId !== 'home' &&
      bootLocation.activeId !== 'explore' &&
      allowDemoFallback()
      ? viewForChannelId(
          bootLocation.channelId,
          SERVER_PANELS[bootLocation.activeId] ?? SERVER_PANELS.s1,
        )
      : bootLocation.channelId &&
          bootLocation.activeId !== 'home' &&
          bootLocation.activeId !== 'explore'
        ? {
            kind: 'text' as const,
            channelId: bootLocation.channelId,
            name: bootLocation.channelId,
          }
        : null,
  );
  const skippingUrlSyncRef = useRef(false);
  const [dmSurface, setDmSurface] = useState<DmSurface>({ pane: 'idle' });
  const [joinedVoice, setJoinedVoice] = useState<JoinedVoice | null>(null);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);

  // Keep guild mic alive while joined even if VoiceCallView unmounts.
  useLocalVoiceMedia({
    sessionKey: 'guild',
    active: Boolean(joinedVoice),
    muted,
    deafened,
  });

  const [quickMenu, setQuickMenu] = useState<QuickMenuState | null>(null);
  const [notifServerId, setNotifServerId] = useState<string | null>(null);
  const [settingsServerId, setSettingsServerId] = useState<string | null>(() =>
    bootLocation.guildSettings &&
    bootLocation.activeId !== 'home' &&
    bootLocation.activeId !== 'explore'
      ? bootLocation.activeId
      : null,
  );
  const [guildSettingsSection, setGuildSettingsSection] =
    useState<ServerSettingsSection>(
      () => bootLocation.guildSettings ?? 'Overview',
    );
  const [userSettingsOpen, setUserSettingsOpen] = useState(() =>
    Boolean(bootLocation.settings),
  );
  const [userSettingsSection, setUserSettingsSection] =
    useState<UserSettingsSection>(() => bootLocation.settings ?? 'Profile');
  const [addServerOpen, setAddServerOpen] = useState(false);
  const [addServerTab, setAddServerTab] = useState<'create' | 'join'>('create');
  const [inviteListing, setInviteListing] = useState<ExploreListing | null>(
    null,
  );
  const [inviteUnresolved, setInviteUnresolved] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  /** Bumps when demo directory join flags mutate so Explore re-renders. */
  const [joinEpoch, setJoinEpoch] = useState(0);
  const [userSettings, setUserSettings] = useState<UserSettingsState>(() => {
    const base = defaultUserSettings({
      avatarSrc: allowDemoFallback()
        ? publicAsset('profile-self.jpg')
        : undefined,
      bannerSrc: allowDemoFallback()
        ? publicAsset('banner-echo.jpg')
        : undefined,
    });
    const storedTheme = readStoredTheme();
    const storedSync = readStoredSyncSystemTheme();
    const storedDensity = readStoredDensity();
    return {
      ...base,
      theme: storedTheme ?? systemThemePreference(),
      // First visit → sync on. Returning users keep their stored flag (or off if unset).
      syncSystemTheme: storedSync ?? storedTheme == null,
      density: storedDensity ?? base.density,
    };
  });
  const [notifByServer, setNotifByServer] = useState<
    Record<string, ServerNotificationLevel>
  >(() => (allowDemoFallback() ? { ...DEMO_NOTIF_LEVELS } : {}));
  const [pingBubbles, setPingBubbles] = useState<
    Record<string, ServerPingBubble>
  >(() => (allowDemoFallback() ? { ...DEMO_PING_BUBBLES } : {}));
  const [plainUnread, setPlainUnread] = useState<Record<string, true>>(() =>
    allowDemoFallback() ? { ...DEMO_PLAIN_UNREAD } : {},
  );
  const [settingsByServer, setSettingsByServer] = useState<
    Record<string, ServerSettingsState>
  >({});
  const [createRequest, setCreateRequest] = useState<{
    serverId: string;
    kind: 'channel' | 'category';
    nonce: number;
  } | null>(null);

  const serverCatalog = useMemo(() => {
    const map = new Map<string, RailServer>();
    for (const row of primaryServers) map.set(row.id, row);
    if (!live.active) {
      for (const row of extraServers) map.set(row.id, row);
    }
    for (const row of sessionServers) map.set(row.id, row);
    return map;
  }, [extraServers, live.active, primaryServers, sessionServers]);

  const selfPresence = useMemo((): 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE' => {
    if (!live.user) return 'OFFLINE';
    const fromAuth = live.user.status;
    if (fromAuth) return fromAuth;
    for (const rows of Object.values(live.membersByServer)) {
      const me = rows.find((row) => row.id === live.user?.id);
      if (me?.status) return me.status;
    }
    return live.active ? 'ONLINE' : 'OFFLINE';
  }, [live.active, live.membersByServer, live.user]);

  const joinedRailIds = useMemo(() => {
    const ids: string[] = primaryServers.map((row) => row.id);
    for (const row of sessionServers) {
      if (!ids.includes(row.id)) ids.push(row.id);
    }
    return ids;
  }, [primaryServers, sessionServers]);

  const railLayout = useMemo(
    () => resolveActionRail(railPrefs, joinedRailIds),
    [railPrefs, joinedRailIds],
  );

  const visibleServers = useMemo(() => {
    const ids = [...railLayout.slotIds];
    if (
      railLayout.recencyId &&
      serverCatalog.has(railLayout.recencyId) &&
      !ids.includes(railLayout.recencyId)
    ) {
      ids.push(railLayout.recencyId);
    }
    return ids
      .map((id) => serverCatalog.get(id))
      .filter((row): row is RailServer => Boolean(row));
  }, [railLayout, serverCatalog]);

  const explorePeekServers = useMemo(() => {
    const onRail = new Set(visibleServers.map((row) => row.id));
    const overflow = [
      ...primaryServers,
      ...sessionServers,
      ...(live.active ? [] : extraServers),
    ].filter((row) => !onRail.has(row.id));
    // Dedupe by id while preserving order.
    const seen = new Set<string>();
    return overflow.filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });
  }, [
    extraServers,
    live.active,
    primaryServers,
    sessionServers,
    visibleServers,
  ]);

  const activeVoiceByServer = useMemo(() => {
    void voiceOccupancyEpoch;
    if (!allowDemoFallback()) {
      const fromAttention = live.attention?.activeVoice ?? {};
      if (joinedVoice?.serverId) {
        return { ...fromAttention, [joinedVoice.serverId]: true as const };
      }
      return fromAttention;
    }
    return demoActiveVoiceByServerId(joinedVoice?.serverId);
  }, [joinedVoice?.serverId, live.attention?.activeVoice, voiceOccupancyEpoch]);

  useEffect(() => {
    if (activeId === 'home' || activeId === 'explore') return;
    if (!visibleServers.some((row) => row.id === activeId)) {
      // Extra / session servers are allowed even when not on the primary rail.
      if (serverCatalog.has(activeId)) return;
      if (resolvePanel(activeId)) return;
      const next = visibleServers[0]?.id;
      if (next) setActiveId(next);
    }
  }, [visibleServers, activeId, serverCatalog, resolvePanel]);

  useEffect(() => {
    void bootLiveEcho().finally(() => setAuthBootstrapped(true));
  }, []);

  useEffect(() => {
    if (live.status !== 'anonymous') return;
    if (!isLiveDeploymentHost()) return;
    // Real login lives on classic; don't stay on the mock WelcomeGate in prod.
    window.location.replace('/?shell=stay');
  }, [live.status]);

  useEffect(() => {
    if (live.status !== 'ready' || !live.user) return;
    writeSignedIn(true);
    setSignedIn(true);
    setAuthBootstrapped(true);
    setExtraServers([]);
    if (live.attention) {
      setPingBubbles(live.attention.pingBubbles);
      setPlainUnread(live.attention.plainUnread);
      setNotifByServer(live.attention.notificationLevels);
    }
    const displayName = live.user.displayName || live.user.username || 'You';
    const username = live.user.username || 'you';
    const avatarSrc = resolveMediaUrl(live.user.avatarUrl);
    setUserSettings((prev) => ({
      ...prev,
      displayName,
      username,
      // Live face only — don't keep the demo profile-self.jpg stand-in.
      avatarSrc: avatarSrc || undefined,
      bio: live.user?.bio || '',
      bannerSrc: resolveMediaUrl(live.user?.bannerImage) || undefined,
      bannerColor: live.user?.bannerColor || '',
      customStatus: live.user?.customStatus || '',
    }));
    registerSeedMembers([
      {
        id: 'self',
        name: displayName,
        email: username,
        status: 'ONLINE',
        role: 'you',
        avatarSrc,
      },
      {
        id: live.user.id,
        name: displayName,
        email: username,
        status: 'ONLINE',
        role: 'you',
        avatarSrc,
      },
    ]);
  }, [live.status, live.user, live.attention]);

  useEffect(() => {
    if (!live.active || !live.attention) return;
    setPingBubbles(live.attention.pingBubbles);
    setPlainUnread(live.attention.plainUnread);
    setNotifByServer((prev) => ({
      ...prev,
      ...live.attention.notificationLevels,
    }));
  }, [live.active, live.attention]);

  const openLiveServer = useCallback(
    (serverId: string) => {
      const panel = live.panels[serverId];
      const firstText = panel?.textChannels[0];
      if (firstText) {
        pendingServerViewRef.current = {
          kind: 'text',
          channelId: firstText.id,
          name: firstText.name,
          iconKey: firstText.iconKey,
        };
      } else {
        pendingServerViewRef.current = defaultViewForServer();
      }
      setActiveId(serverId);
    },
    [live.panels],
  );

  useEffect(() => {
    if (!live.active || !live.railServers.length) return;
    const ids = new Set(live.railServers.map((row) => row.id));
    if (activeId === 'home' || activeId === 'explore') return;
    if (!ids.has(activeId)) openLiveServer(live.railServers[0]!.id);
  }, [live.active, live.railServers, activeId, openLiveServer]);

  useEffect(() => {
    if (!live.active) return;
    void import('./dm-home/liveDmStore').then((mod) => mod.bootLiveDm());
  }, [live.active]);

  useEffect(() => {
    if (!live.active) return;
    return subscribeLiveWorkspaceRefresh(() => {
      void import('./dm-home/liveDmStore').then((mod) => mod.refreshLiveDm());
    });
  }, [live.active]);

  useEffect(() => {
    if (activeId === 'home' || activeId === 'explore') return;
    if (pendingServerViewRef.current) {
      setView(pendingServerViewRef.current);
      pendingServerViewRef.current = null;
      return;
    }
    if (live.active) {
      const panel = live.panels[activeId];
      const firstText = panel?.textChannels[0];
      if (firstText) {
        setView({
          kind: 'text',
          channelId: firstText.id,
          name: firstText.name,
          iconKey: firstText.iconKey,
        });
        return;
      }
    }
    setView(defaultViewForServer());
    // Only when switching servers — not on every workspace panel refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [activeId]);

  // Eagerly correct any placeholder `name: channelId` fallback once the live
  // panel arrives (avoids “IDs stuck as names” after fast navigation).
  useEffect(() => {
    if (!live.active) return;
    if (activeId === 'home' || activeId === 'explore') return;
    if (view.kind === 'utility') return;

    const panel = live.panels[activeId];
    if (!panel) return;

    const update = (() => {
      if (view.kind === 'text') {
        return panel.textChannels.find((c) => c.id === view.channelId);
      }
      if (view.kind === 'voice') {
        return panel.voiceChannels.find((c) => c.id === view.channelId);
      }
      return panel.forumChannels?.find((c) => c.id === view.channelId);
    })();

    if (!update || !update.name) return;
    if (update.name === view.name && update.iconKey === view.iconKey) return;

    setView((prev) => {
      if (
        prev.kind !== view.kind ||
        prev.channelId !== view.channelId ||
        prev.name === update.name
      ) {
        return prev;
      }
      // Preserve view-specific fields (highlightMessageId/postId).
      if (prev.kind === 'text') {
        return {
          ...prev,
          name: update.name,
          iconKey: update.iconKey ?? prev.iconKey,
        };
      }
      if (prev.kind === 'voice') {
        return {
          ...prev,
          name: update.name,
          iconKey: update.iconKey ?? prev.iconKey,
        };
      }
      return {
        ...prev,
        name: update.name,
        iconKey: update.iconKey ?? prev.iconKey,
      };
    });
  }, [live.active, activeId, live.panels, view]);

  const selectRail = useCallback(
    (id: RailSelection) => {
      setInviteOpen(false);
      if (id !== 'home' && id !== 'explore' && live.active) {
        openLiveServer(id);
      } else {
        setActiveId(id);
      }
      setPhoneTab(id === 'home' || id === 'explore' ? 'channels' : 'channels');
      setShellSurface('nav');
    },
    [live.active, openLiveServer],
  );

  const openInviteForListing = useCallback((listing: ExploreListing) => {
    setInviteListing(listing);
    setInviteUnresolved(null);
    setInviteOpen(true);
  }, []);

  const openInviteForCode = useCallback(
    (code: string, historyMode: 'push' | 'replace' | 'none' = 'push') => {
      const trimmed = code.trim();
      const listing = listingForInviteCode(trimmed);
      if (listing) {
        setInviteListing(listing);
        setInviteUnresolved(null);
        setInviteOpen(true);
      } else {
        setInviteListing(null);
        setInviteUnresolved(trimmed);
        setInviteOpen(true);
        void fetchInvitePreview(trimmed).then((preview) => {
          if (!preview) return;
          setInviteListing(invitePreviewToListing(preview));
          setInviteUnresolved(null);
        });
      }
      if (historyMode !== 'none') {
        replaceAppUrl(
          {
            activeId: 'explore',
            inviteCode: trimmed,
          },
          historyMode,
        );
      }
    },
    [],
  );

  const placeServerOnRail = useCallback((serverRow: RailServer) => {
    setSessionServers((rows) =>
      rows.some((row) => row.id === serverRow.id) ? rows : [...rows, serverRow],
    );
    markListingJoined(serverRow.id);
    setJoinEpoch((n) => n + 1);
    setActiveId(serverRow.id);
  }, []);

  /** Pin overflow server onto the primary rail without leaving Explore. */
  const pinServerToRail = useCallback(
    (serverRow: RailServer) => {
      setSessionServers((rows) =>
        rows.some((row) => row.id === serverRow.id)
          ? rows
          : [...rows, serverRow],
      );
      if (railLayout.slotIds.includes(serverRow.id)) {
        unpinFromActionRail(serverRow.id, joinedRailIds);
        toast(`Unpinned ${serverRow.name}`, 'info');
        return;
      }
      pinToActionRail(serverRow.id, joinedRailIds);
      toast(`Pinned ${serverRow.name} to the action rail`, 'info');
    },
    [joinedRailIds, railLayout.slotIds],
  );

  const confirmInviteJoin = useCallback(async () => {
    if (!inviteListing) {
      setInviteOpen(false);
      setInviteUnresolved(null);
      return;
    }
    if (inviteListing.joined || serverCatalog.has(inviteListing.id)) {
      if (live.active) openLiveServer(inviteListing.id);
      else setActiveId(inviteListing.id);
      setInviteOpen(false);
      toast(`Opened ${inviteListing.name}`, 'info');
      return;
    }

    if (!live.active && allowDemoFallback()) {
      const rail = railServerFromListing(inviteListing);
      placeServerOnRail(rail);
      setInviteOpen(false);
      toast(`Joined ${inviteListing.name}`, 'success', {
        title: 'Server joined',
      });
      return;
    }

    try {
      const fromCode = inviteUnresolved?.trim();
      const result = fromCode
        ? await joinInvite(fromCode)
        : await joinDirectoryServer(inviteListing.id);
      await refreshLiveWorkspace();
      setInviteOpen(false);
      setInviteUnresolved(null);
      setJoinEpoch((n) => n + 1);
      openLiveServer(result.serverId || inviteListing.id);
      toast(
        result.alreadyMember
          ? `Opened ${inviteListing.name}`
          : `Joined ${inviteListing.name}`,
        'success',
        { title: result.alreadyMember ? 'Already a member' : 'Server joined' },
      );
    } catch {
      toast('Couldn’t join that community', 'error');
    }
  }, [
    inviteListing,
    inviteUnresolved,
    live.active,
    openLiveServer,
    placeServerOnRail,
    serverCatalog,
  ]);

  const openAddServer = useCallback((tab: 'create' | 'join' = 'create') => {
    setAddServerTab(tab);
    setAddServerOpen(true);
  }, []);

  const applyLocation = useCallback(
    (loc: ReturnType<typeof parseLocation>) => {
      skippingUrlSyncRef.current = true;
      if (loc.inviteCode) {
        openInviteForCode(loc.inviteCode, 'none');
        setActiveId('explore');
      } else {
        setInviteOpen(false);
        setActiveId(loc.activeId);
        if (
          loc.channelId &&
          loc.activeId !== 'home' &&
          loc.activeId !== 'explore'
        ) {
          const panel = resolvePanel(loc.activeId);
          if (panel) {
            const nextView = viewForChannelId(loc.channelId, panel);
            if (nextView) pendingServerViewRef.current = nextView;
          }
        }
      }
      if (loc.settings) {
        setUserSettingsSection(loc.settings);
        setUserSettingsOpen(true);
      } else {
        setUserSettingsOpen(false);
      }
      if (
        loc.guildSettings &&
        loc.activeId !== 'home' &&
        loc.activeId !== 'explore'
      ) {
        setGuildSettingsSection(loc.guildSettings);
        setSettingsServerId(loc.activeId);
      } else if (!loc.guildSettings) {
        setSettingsServerId(null);
      }
      window.requestAnimationFrame(() => {
        skippingUrlSyncRef.current = false;
      });
    },
    [openInviteForCode, resolvePanel],
  );

  /* Boot invite deep-link once signed in. */
  useEffect(() => {
    if (!signedIn) return;
    if (bootLocation.inviteCode) {
      openInviteForCode(bootLocation.inviteCode, 'none');
    }
  }, [signedIn, bootLocation.inviteCode, openInviteForCode]);

  useEffect(() => {
    if (!signedIn) return;
    if (skippingUrlSyncRef.current) return;
    const channelId =
      !isDmHome &&
      !isExplore &&
      (view.kind === 'text' || view.kind === 'voice' || view.kind === 'forum')
        ? view.channelId
        : null;
    replaceAppUrl(
      {
        activeId,
        channelId,
        settings: userSettingsOpen ? userSettingsSection : null,
        guildSettings: settingsServerId ? guildSettingsSection : null,
      },
      'replace',
    );
  }, [
    signedIn,
    activeId,
    view,
    isDmHome,
    isExplore,
    userSettingsOpen,
    userSettingsSection,
    settingsServerId,
    guildSettingsSection,
  ]);

  useEffect(() => {
    const onPop = () => {
      applyLocation(parseLocation());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [applyLocation]);

  useEffect(() => {
    if (activeId === 'home' || activeId === 'explore') return;
    noteServerOpened(activeId, joinedRailIds);
  }, [activeId, joinedRailIds]);

  const openDmHome = useCallback((surface: DmSurface = { pane: 'idle' }) => {
    setActiveId('home');
    setDmSurface(surface);
  }, []);

  const openDmForMember = useCallback(
    (request: { memberId: string; draft?: string }) => {
      const conversationId = conversationIdForMember(request.memberId);
      if (request.draft?.trim()) {
        queueDmDraft(conversationId, request.draft);
      }
      openDmHome({ pane: 'thread', conversationId });
    },
    [openDmHome],
  );

  useEffect(() => {
    persistThemePreference(userSettings.theme);
    persistSyncSystemTheme(userSettings.syncSystemTheme);
    const effective = resolveEffectivePreference(
      userSettings.theme,
      userSettings.syncSystemTheme,
    );
    applyThemePreference(effective, { persist: false });
  }, [userSettings.theme, userSettings.syncSystemTheme]);

  useEffect(() => {
    applyDensity(userSettings.density);
  }, [userSettings.density]);

  useEffect(() => {
    applyAccent(userSettings.accentId, {
      saturate: userSettings.saturateAccents,
    });
  }, [userSettings.accentId, userSettings.saturateAccents]);

  useEffect(() => {
    setLiveMode(userSettings.liveMode);
  }, [userSettings.liveMode]);

  // Pack connection state into the welcome-back strip (better chrome).
  useEffect(() => {
    if (!live.active) {
      socketWasDownRef.current = false;
      return;
    }
    if (!live.socketConnected) {
      socketWasDownRef.current = true;
      setConnFlash('reconnecting');
      return;
    }
    if (socketWasDownRef.current) {
      socketWasDownRef.current = false;
      setConnFlash('connected');
      const hide = window.setTimeout(() => setConnFlash(null), 2200);
      return () => window.clearTimeout(hide);
    }
    // Fresh session: verify connection with the soft welcome strip when
    // the dedicated welcome-back ceremony isn't already pending.
    if (
      !connIntroShownRef.current &&
      !welcomeBackOpen &&
      !readWelcomeBackPending()
    ) {
      connIntroShownRef.current = true;
      setConnFlash('welcome');
      const hide = window.setTimeout(() => setConnFlash(null), 3200);
      return () => window.clearTimeout(hide);
    }
  }, [live.active, live.socketConnected, welcomeBackOpen]);

  useEffect(() => {
    if (userSettings.demoServerDown) setServerDownOpen(true);
  }, [userSettings.demoServerDown]);

  useEffect(() => {
    if (!signedIn) return;
    if (!readWelcomeBackPending()) return;
    const t = window.setTimeout(() => setWelcomeBackOpen(true), 420);
    return () => window.clearTimeout(t);
  }, [signedIn]);

  /* Keep chat / member-list / profile registry in sync with the live self face. */
  useEffect(() => {
    const avatarSrc =
      resolveMediaUrl(userSettings.avatarSrc) ||
      (allowDemoFallback() ? publicAsset('profile-self.jpg') : undefined);
    const next = {
      id: 'self',
      name: userSettings.displayName || 'You',
      email: userSettings.username || 'you',
      status: 'ONLINE' as const,
      role: 'you',
      avatarSrc,
    };
    const index = CHAT_MEMBERS.findIndex((member) => member.id === 'self');
    if (index >= 0) CHAT_MEMBERS[index] = next;
    registerSeedMembers([next]);
  }, [userSettings.avatarSrc, userSettings.displayName, userSettings.username]);

  useEffect(() => {
    if (!userSettings.syncSystemTheme) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => {
      applyThemePreference(
        resolveEffectivePreference(userSettings.theme, true),
        { persist: false },
      );
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [userSettings.syncSystemTheme, userSettings.theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isThemeHotkey(event)) return;
      event.preventDefault();
      const next = toggleTheme();
      setUserSettings((prev) =>
        prev.theme === next && !prev.syncSystemTheme
          ? prev
          : { ...prev, theme: next, syncSystemTheme: false },
      );
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /* Global keybinds from KeybindsSection — Cmd/Ctrl treated as Ctrl. */
  useEffect(() => {
    if (!signedIn) return;
    const binds = userSettings.keybinds;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;

      // Esc closes the topmost shell overlay (settings / menus / invite).
      if (event.key === 'Escape') {
        if (userSettingsOpen) {
          event.preventDefault();
          setUserSettingsOpen(false);
          return;
        }
        if (settingsServerId) {
          event.preventDefault();
          setSettingsServerId(null);
          return;
        }
        if (notifServerId) {
          event.preventDefault();
          setNotifServerId(null);
          return;
        }
        if (addServerOpen) {
          event.preventDefault();
          setAddServerOpen(false);
          return;
        }
        if (inviteOpen) {
          event.preventDefault();
          setInviteOpen(false);
          return;
        }
        if (quickMenu) {
          event.preventDefault();
          setQuickMenu(null);
          return;
        }
        return;
      }

      const typing = isTypingTarget(event.target);

      if (
        !typing &&
        (eventMatchesKeybind(binds['navigation.openSearch'], event) ||
          eventMatchesKeybind(binds['navigation.quickSwitcher'], event))
      ) {
        event.preventDefault();
        // Ensure channel chrome (search) is visible, then focus.
        window.dispatchEvent(new Event(ECHO_FOCUS_CHANNEL_SEARCH));
        return;
      }

      if (!typing && eventMatchesKeybind(binds['voice.toggleMute'], event)) {
        event.preventDefault();
        toggleMute();
        return;
      }

      if (!typing && eventMatchesKeybind(binds['voice.toggleDeafen'], event)) {
        event.preventDefault();
        toggleDeafen();
        return;
      }

      if (!typing) {
        const railSlots: Array<{
          id: keyof typeof binds;
          index: number;
        }> = [
          { id: 'navigation.selectRailServer1', index: 0 },
          { id: 'navigation.selectRailServer2', index: 1 },
          { id: 'navigation.selectRailServer3', index: 2 },
          { id: 'navigation.selectRailServer4', index: 3 },
          { id: 'navigation.selectRailServer5', index: 4 },
        ];
        const railIds = visibleServers.map((row) => row.id);
        for (const slot of railSlots) {
          if (!eventMatchesKeybind(binds[slot.id], event)) continue;
          const serverId = railIds[slot.index];
          if (!serverId) return;
          event.preventDefault();
          selectRail(serverId as RailSelection);
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    signedIn,
    userSettings.keybinds,
    userSettingsOpen,
    settingsServerId,
    notifServerId,
    addServerOpen,
    inviteOpen,
    quickMenu,
    visibleServers,
    selectRail,
    // toggleMute / toggleDeafen are stable enough via state setters; re-bind on mute flags.
    muted,
    deafened,
  ]);

  useEffect(() => {
    if (!allowDemoFallback()) return;
    let cancelled = false;
    const run = () => {
      void loadEchoSnapshotFromPublic().then(() => {
        if (!cancelled) setSeedEpoch((n) => n + 1);
      });
    };
    // Keep the large seed JSON off the critical path.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 2500 });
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
  }, []);

  const chromeT = DICTIONARIES[localeFromLanguage(userSettings.language)];
  const appIcon = appIconById(userSettings.appIconId);

  const enterApp = useCallback(
    (opts?: { viaPasskey?: boolean }) => {
      writeSignedIn(true);
      setSignedIn(true);
      setWelcomeBackOpen(false);
      window.setTimeout(() => {
        toast(
          opts?.viaPasskey
            ? 'Passkey verified — Echo is online'
            : 'Welcome back — Echo is online',
          'success',
          { title: 'Signed in' },
        );
        if (consumeNewDeviceAlert()) {
          window.setTimeout(() => {
            toast(chromeT.newDeviceBody, 'warning', {
              title: chromeT.newDeviceTitle,
            });
          }, 500);
        }
        window.setTimeout(() => {
          toast('Shipping soft surfaces later today?', 'info', {
            variant: 'message',
            title: 'Mia',
            subtitle: 'Direct message',
            imageUrl: publicAsset('avatars/soft/mia.webp'),
            badge: '1',
            quickReply: {
              placeholder: 'Quick reply to Mia…',
              openLabel: 'Open',
              submitLabel: 'Send',
              onOpen: () => openDmForMember({ memberId: 'mia' }),
              onSubmit: () => openDmForMember({ memberId: 'mia' }),
            },
          });
        }, 900);
      }, 240);
    },
    [chromeT.newDeviceBody, chromeT.newDeviceTitle, openDmForMember],
  );

  const logOut = useCallback(() => {
    writeSignedIn(false);
    clearWelcomeSessionFlags();
    setSignedIn(false);
    setUserSettingsOpen(false);
    setWelcomeBackOpen(false);
    toast('Signed out on this device', 'info');
  }, []);

  const leaveVoice = () => {
    void import('./voice/liveKitSession').then((mod) =>
      mod.disconnectLiveKitVoice(),
    );
    setJoinedVoice(null);
    setMuted(false);
    setDeafened(false);
    if (view.kind === 'voice') {
      setView(defaultViewForServer());
    }
    toast('Left the voice channel', 'info');
  };

  const toggleMute = () => {
    if (deafened) {
      setDeafened(false);
      setMuted(false);
      toast('Microphone unmuted', 'info');
      return;
    }
    setMuted((value) => {
      const next = !value;
      toast(next ? 'Microphone muted' : 'Microphone unmuted', 'info');
      return next;
    });
  };

  const toggleDeafen = () => {
    setDeafened((value) => {
      const next = !value;
      if (next) setMuted(true);
      toast(next ? 'Deafened' : 'Undeafened', 'info');
      return next;
    });
  };

  const leaveServer = useCallback(
    (serverId: string, mode: 'leave' | 'delete' = 'leave') => {
      const finishLocal = () => {
        removeServerFromRailPrefs(serverId);
        setSessionServers((rows) => rows.filter((row) => row.id !== serverId));
        setExtraServers((rows) => rows.filter((row) => row.id !== serverId));
        setQuickMenu(null);
        setSettingsServerId((id) => (id === serverId ? null : id));
        setNotifServerId((id) => (id === serverId ? null : id));
        if (joinedVoice?.serverId === serverId) {
          setJoinedVoice(null);
          setMuted(false);
          setDeafened(false);
        }
      };

      if (!live.active && allowDemoFallback()) {
        finishLocal();
        return;
      }

      void (async () => {
        try {
          if (mode === 'delete') await deleteServerApi(serverId);
          else await leaveServerApi(serverId);
          finishLocal();
          await refreshLiveWorkspace();
          toast(
            mode === 'delete' ? 'Server deleted' : 'Left server',
            'success',
          );
        } catch {
          toast(
            mode === 'delete'
              ? 'Couldn’t delete server'
              : 'Couldn’t leave server',
            'error',
          );
        }
      })();
    },
    [joinedVoice?.serverId, live.active],
  );

  const openQuickMenu = useCallback((next: QuickMenuState) => {
    setQuickMenu(next);
  }, []);

  const onQuickAction = useCallback(
    (action: ServerQuickMenuAction, serverId: string, serverName: string) => {
      if (action === 'settings') {
        if (!canManageChannels(serverId)) return;
        setGuildSettingsSection('Overview');
        setSettingsServerId(serverId);
        return;
      }
      if (action === 'notifications') {
        setNotifServerId(serverId);
        return;
      }
      if (action === 'leave') {
        leaveServer(serverId);
        return;
      }
      if (action === 'star' || action === 'unstar') {
        if (railLayout.slotIds.includes(serverId)) {
          unpinFromActionRail(serverId, joinedRailIds);
          toast(`Unpinned ${serverName}`, 'info');
        } else {
          pinToActionRail(serverId, joinedRailIds);
          toast(`Pinned ${serverName} to the action rail`, 'success');
        }
        return;
      }
      if (action === 'mark-read') {
        setPingBubbles((map) => {
          if (!(serverId in map)) return map;
          const next = { ...map };
          delete next[serverId];
          return next;
        });
        setPlainUnread((map) => {
          if (!(serverId in map)) return map;
          const next = { ...map };
          delete next[serverId];
          return next;
        });
        return;
      }
      if (action === 'copy-id') {
        void navigator.clipboard?.writeText(serverId);
        return;
      }
      if (action === 'invite') {
        const link = `https://echo.app/invite/${serverName
          .toLowerCase()
          .replace(/\s+/g, '-')}`;
        void navigator.clipboard?.writeText(link);
        return;
      }
      if (action === 'create-channel') {
        setCreateRequest({
          serverId,
          kind: 'channel',
          nonce: Date.now(),
        });
        return;
      }
      if (action === 'create-category') {
        setCreateRequest({
          serverId,
          kind: 'category',
          nonce: Date.now(),
        });
      }
    },
    [joinedRailIds, leaveServer, railLayout.slotIds],
  );

  const settingsServer = settingsServerId
    ? (resolvePanel(settingsServerId) ?? null)
    : null;
  const settingsOverlay = settingsServer
    ? {
        ...settingsServer,
        name: settingsByServer[settingsServer.id]?.name ?? settingsServer.name,
        subtitle:
          settingsByServer[settingsServer.id]?.subtitle ??
          settingsServer.subtitle,
      }
    : null;

  const panelServer = {
    ...server,
    name: settingsByServer[server.id]?.name ?? server.name,
    subtitle: settingsByServer[server.id]?.subtitle ?? server.subtitle,
  };

  const notifTarget = notifServerId
    ? (resolvePanel(notifServerId) ?? null)
    : null;

  const menuCanManage = quickMenu
    ? canManageChannels(quickMenu.serverId)
    : false;

  const shellClass = [
    'shell',
    userSettings.railPlacement === 'top' ? 'is-rail-top' : '',
    `is-shell-${shellMode}`,
    shellMode === 'dual' ? dualLayoutClass(shellSurface) : '',
    shellMode === 'phone' ? `is-phone-${phoneTab}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (
    !authBootstrapped ||
    live.status === 'loading' ||
    live.status === 'idle' ||
    live.status === 'error'
  ) {
    const bootPhase =
      live.status === 'error'
        ? 'error'
        : live.status === 'idle'
          ? 'idle'
          : 'loading';
    return (
      <I18nProvider language={userSettings.language}>
        <ToastProvider>
          <BootLoadingScreen
            phase={bootPhase}
            error={live.error}
            onRetry={
              bootPhase === 'error'
                ? () => {
                    teardownLiveEcho();
                    setAuthBootstrapped(false);
                    void bootLiveEcho().finally(() =>
                      setAuthBootstrapped(true),
                    );
                  }
                : undefined
            }
            labels={{
              brand: chromeT.bootBrand,
              connecting: chromeT.bootConnecting,
              workspace: chromeT.bootWorkspace,
              errorTitle: chromeT.bootErrorTitle,
              retry: chromeT.bootRetry,
            }}
          />
        </ToastProvider>
      </I18nProvider>
    );
  }

  if (!signedIn) {
    return (
      <I18nProvider language={userSettings.language}>
        <ToastProvider>
          {serverDownOpen || userSettings.demoServerDown ? (
            <ServerDownGate
              title={chromeT.serverDownTitle}
              body={chromeT.serverDownBody}
              retryLabel={chromeT.serverDownRetry}
              onRetry={() => {
                setServerDownOpen(false);
                clearQueryFlag('down');
                setUserSettings((prev) =>
                  prev.demoServerDown
                    ? { ...prev, demoServerDown: false }
                    : prev,
                );
              }}
            />
          ) : null}
          {deployOpen ? (
            <DeployCountdown
              onDone={() => {
                setDeployOpen(false);
                clearQueryFlag('deploy');
              }}
            />
          ) : null}
          <WelcomeGate
            onEnter={enterApp}
            labels={{
              passkeyContinue: chromeT.passkeyContinue,
              passkeyWaiting: chromeT.passkeyWaiting,
              passkeySuccess: chromeT.passkeySuccess,
            }}
          />
        </ToastProvider>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider language={userSettings.language}>
      <ToastProvider>
        <ProfileProvider
          self={{
            displayName: userSettings.displayName,
            username: userSettings.username,
            avatarSrc:
              resolveMediaUrl(userSettings.avatarSrc) ||
              (allowDemoFallback()
                ? publicAsset('profile-self.jpg')
                : undefined),
            bannerSrc: userSettings.bannerSrc,
            bannerColor: userSettings.bannerColor,
            bio: userSettings.bio,
            customStatus: userSettings.customStatus,
          }}
          onOpenDm={openDmForMember}
          onOpenServer={(serverId) => setActiveId(serverId as RailSelection)}
        >
          {serverDownOpen || userSettings.demoServerDown ? (
            <ServerDownGate
              title={chromeT.serverDownTitle}
              body={chromeT.serverDownBody}
              retryLabel={chromeT.serverDownRetry}
              onRetry={() => {
                setServerDownOpen(false);
                clearQueryFlag('down');
                setUserSettings((prev) =>
                  prev.demoServerDown
                    ? { ...prev, demoServerDown: false }
                    : prev,
                );
              }}
            />
          ) : null}
          {deployOpen ? (
            <DeployCountdown
              onDone={() => {
                setDeployOpen(false);
                clearQueryFlag('deploy');
              }}
            />
          ) : null}
          <div className={shellClass}>
            {welcomeBackOpen ? (
              <WelcomeBackStrip
                kind="welcome"
                name={userSettings.displayName || 'there'}
                message={formatChrome(chromeT.welcomeBack, {
                  name: userSettings.displayName || 'there',
                })}
                dismissLabel={chromeT.dismiss}
                onDismiss={() => {
                  setWelcomeBackOpen(false);
                  markWelcomeBackShown();
                  setConnFlash(null);
                }}
              />
            ) : connFlash ? (
              <WelcomeBackStrip
                kind={connFlash}
                name={userSettings.displayName || 'there'}
                message={
                  connFlash === 'welcome'
                    ? formatChrome(chromeT.welcomeBack, {
                        name: userSettings.displayName || 'there',
                      })
                    : connFlash === 'reconnecting'
                      ? chromeT.reconnecting
                      : chromeT.connected
                }
                dismissLabel={chromeT.dismiss}
                onDismiss={
                  connFlash === 'reconnecting'
                    ? undefined
                    : () => setConnFlash(null)
                }
              />
            ) : null}
            {shellMode === 'dual' ? (
              <button
                type="button"
                className="shell-dual-chip"
                onClick={() =>
                  setShellSurface((prev) => (prev === 'nav' ? 'stage' : 'nav'))
                }
              >
                {shellSurface === 'nav'
                  ? chromeT.dualShowChat
                  : chromeT.dualShowChannels}
              </button>
            ) : null}
            <LeftRail
              servers={visibleServers}
              explorePeekServers={
                explorePeekServers.length > 0
                  ? explorePeekServers
                  : allowDemoFallback()
                    ? EXTRA_SERVERS
                    : []
              }
              activeId={activeId}
              onSelect={selectRail}
              placement={userSettings.railPlacement}
              logoSrc={appIcon.src}
              labels={{
                servers: chromeT.railServers,
                serverList: chromeT.railServerList,
                directMessages: chromeT.railDirectMessages,
                explore: chromeT.railExplore,
                yourProfile: chromeT.railYourProfile,
              }}
              onOpenHome={() => {
                openDmHome({ pane: 'idle' });
                setPhoneTab('channels');
                setShellSurface('nav');
              }}
              profileName={userSettings.displayName}
              profileSrc={
                resolveMediaUrl(userSettings.avatarSrc) ||
                (allowDemoFallback()
                  ? publicAsset('profile-self.jpg')
                  : undefined)
              }
              customStatus={userSettings.customStatus}
              onCustomStatusChange={(customStatus) =>
                setUserSettings((prev) => ({ ...prev, customStatus }))
              }
              onOpenUserSettings={(section) => {
                setUserSettingsSection(section ?? 'Profile');
                setUserSettingsOpen(true);
              }}
              onServerContextMenu={(server, event) => {
                event.preventDefault();
                openQuickMenu({
                  serverId: server.id,
                  serverName: server.name,
                  x: event.clientX,
                  y: event.clientY,
                  variant: 'rail',
                });
              }}
              pingBubbles={pingBubbles}
              plainUnread={plainUnread}
              activeVoice={activeVoiceByServer}
              notificationLevels={notifByServer}
              showUnreadBadges={userSettings.unreadBadge}
              starredIds={railPrefs.starred}
              recencyId={railLayout.recencyId}
              onReorder={(fromId, toId) => {
                reorderActionRail(fromId, toId, joinedRailIds);
              }}
            />
            {isDmHome ? (
              <DmHomePanel
                surface={dmSurface}
                onSurfaceChange={setDmSurface}
                displayName={userSettings.displayName}
                username={userSettings.username}
                customStatus={userSettings.customStatus}
                avatarSrc={userSettings.avatarSrc}
                bannerSrc={userSettings.bannerSrc}
                status={selfPresence}
                onOpenProfile={() => {
                  setUserSettingsSection('Profile');
                  setUserSettingsOpen(true);
                }}
              />
            ) : isExplore ? (
              <Suspense fallback={null}>
                <ExtraServersPanel
                  servers={explorePeekServers}
                  onSelectServer={(id) => selectRail(id)}
                  onPinToRail={pinServerToRail}
                  railSlotIds={railLayout.slotIds}
                  onCreateServer={() => openAddServer('create')}
                  onOpenListing={(listing) => {
                    setExploreFocusId(listing.id);
                    window.requestAnimationFrame(() => {
                      document
                        .getElementById(`exv-${listing.id}`)
                        ?.scrollIntoView({
                          block: 'center',
                          behavior: 'smooth',
                        });
                    });
                  }}
                  onJoinListing={(listing) => openInviteForListing(listing)}
                />
              </Suspense>
            ) : (
              <ServerChannelPanel
                key={server.id}
                server={panelServer}
                view={view}
                onViewChange={(next) => {
                  setView(next);
                  if (
                    next.kind === 'text' ||
                    next.kind === 'voice' ||
                    next.kind === 'forum'
                  ) {
                    setPhoneTab('chat');
                    setShellSurface('stage');
                  }
                }}
                joinedVoice={joinedVoice}
                muted={muted}
                deafened={deafened}
                onToggleMute={toggleMute}
                onToggleDeafen={toggleDeafen}
                onLeaveVoice={leaveVoice}
                createRequest={
                  createRequest?.serverId === server.id ? createRequest : null
                }
                onCreateRequestHandled={() => setCreateRequest(null)}
                serverMenuOpen={
                  quickMenu?.variant === 'header' &&
                  quickMenu.serverId === server.id
                }
                onCloseServerMenu={() => setQuickMenu(null)}
                onServerMenuAction={(action) => {
                  const name = settingsByServer[server.id]?.name ?? server.name;
                  onQuickAction(action, server.id, name);
                  setQuickMenu(null);
                }}
                onOpenServerMenu={(anchor) => {
                  if (
                    quickMenu?.variant === 'header' &&
                    quickMenu.serverId === server.id
                  ) {
                    setQuickMenu(null);
                    return;
                  }
                  openQuickMenu({
                    serverId: server.id,
                    serverName:
                      settingsByServer[server.id]?.name ?? server.name,
                    x: anchor.x,
                    y: anchor.y,
                    variant: 'header',
                  });
                }}
              />
            )}
            <main
              className="stage"
              aria-label={
                isDmHome
                  ? 'Direct messages'
                  : isExplore
                    ? 'Explore'
                    : 'Workspace'
              }
            >
              <div className="stage-haze" />
              {isDmHome ? (
                <DmHomeWorkspace
                  surface={dmSurface}
                  onSurfaceChange={setDmSurface}
                  onOpenNotification={(target: DmNotificationTarget) => {
                    if (target.kind === 'friend') {
                      setDmSurface({ pane: 'friends', friendsTab: 'pending' });
                      return;
                    }
                    if (!target.serverId) return;
                    const nextView: WorkspaceView =
                      target.channelId && target.channelName
                        ? {
                            kind: 'text',
                            channelId: target.channelId,
                            name: target.channelName,
                            highlightMessageId: target.messageId,
                          }
                        : defaultViewForServer();
                    if (activeId === target.serverId) {
                      setView(nextView);
                      return;
                    }
                    pendingServerViewRef.current = nextView;
                    setActiveId(target.serverId as RailSelection);
                  }}
                />
              ) : isExplore ? (
                <Suspense fallback={null}>
                  <ExploreView
                    key={joinEpoch}
                    focusListingId={exploreFocusId}
                    joinedIds={visibleServers.map((row) => row.id)}
                    onOpenJoined={(id) => selectRail(id)}
                    onJoin={(listing) => openInviteForListing(listing)}
                    onOpenAddServer={openAddServer}
                  />
                </Suspense>
              ) : (
                <Workspace
                  server={panelServer}
                  view={view}
                  onViewChange={(next) => {
                    setView(next);
                    if (
                      next.kind === 'text' ||
                      next.kind === 'voice' ||
                      next.kind === 'forum'
                    ) {
                      setPhoneTab('chat');
                      setShellSurface('stage');
                    }
                  }}
                  joinedVoice={joinedVoice}
                  onJoinVoice={setJoinedVoice}
                  onLeaveVoice={leaveVoice}
                  muted={muted}
                  deafened={deafened}
                  onToggleMute={toggleMute}
                  onToggleDeafen={toggleDeafen}
                />
              )}
            </main>
            {shellMode === 'phone' ? (
              <PhoneTabBar
                active={phoneTab}
                onSelect={(tab) => {
                  setPhoneTab(tab);
                  if (tab === 'chat') setShellSurface('stage');
                  else setShellSurface('nav');
                }}
                labels={{
                  servers: chromeT.phoneServers,
                  channels: chromeT.phoneChannels,
                  chat: chromeT.phoneChat,
                }}
              />
            ) : null}
          </div>

          {joinedVoice &&
          (isDmHome || isExplore || activeId !== joinedVoice.serverId) ? (
            <VoiceGuildPip
              joined={joinedVoice}
              muted={muted}
              deafened={deafened}
              onReturn={() => {
                const serverId = joinedVoice.serverId;
                pendingServerViewRef.current = {
                  kind: 'voice',
                  channelId: joinedVoice.channelId,
                  name: joinedVoice.name,
                };
                setActiveId(serverId as RailSelection);
              }}
              onLeave={leaveVoice}
            />
          ) : null}

          <Suspense fallback={null}>
            {quickMenu?.variant === 'rail' ? (
              <ServerQuickMenu
                open
                variant="rail"
                placement="float"
                serverName={quickMenu.serverName}
                x={quickMenu.x}
                y={quickMenu.y}
                canManage={menuCanManage}
                canInvite={true}
                canLeave={true}
                showDevIds={true}
                starred={railLayout.slotIds.includes(quickMenu.serverId)}
                onClose={() => setQuickMenu(null)}
                onAction={(action) => {
                  onQuickAction(
                    action,
                    quickMenu.serverId,
                    quickMenu.serverName,
                  );
                }}
              />
            ) : null}

            {notifTarget ? (
              <ServerNotificationModal
                open
                serverName={notifTarget.name}
                level={notifByServer[notifTarget.id] ?? 'all'}
                onClose={() => setNotifServerId(null)}
                onSave={(level) => {
                  setNotifByServer((map) => ({
                    ...map,
                    [notifTarget.id]: level,
                  }));
                  if (live.active) {
                    void putServerNotificationLevel(
                      notifTarget.id,
                      level,
                    ).catch(() =>
                      toast('Couldn’t save notification prefs', 'error'),
                    );
                  }
                  toast('Notification preferences updated', 'success');
                }}
              />
            ) : null}

            {settingsOverlay ? (
              <ServerSettingsModal
                server={settingsOverlay}
                structure={settingsOverlay.channelCategories}
                initialSection={guildSettingsSection}
                canManage={
                  settingsServerId ? canManageChannels(settingsServerId) : false
                }
                canLeave={true}
                onClose={() => setSettingsServerId(null)}
                onSave={(next) => {
                  setSettingsByServer((map) => ({ ...map, [next.id]: next }));
                  if (live.active) {
                    void patchServerPreferences(next.id, {
                      name: next.name,
                      description: next.subtitle,
                      iconUrl: next.iconSrc,
                      bannerUrl: next.bannerSrc,
                    }).catch(() =>
                      toast('Couldn’t save server settings', 'error'),
                    );
                  }
                }}
                onLeave={(id) => leaveServer(id, 'leave')}
                onDelete={(id) => leaveServer(id, 'delete')}
              />
            ) : null}

            {userSettingsOpen ? (
              <UserSettingsModal
                open
                initialSection={userSettingsSection}
                hasActiveSubscription={
                  userSettings.plan === 'plus' || userSettings.plan === 'black'
                }
                value={userSettings}
                onClose={() => setUserSettingsOpen(false)}
                onSave={(next) => {
                  const prev = userSettings;
                  setUserSettings(next);
                  if (live.active) {
                    void patchAuthMe({
                      displayName: next.displayName,
                      username: next.username,
                      pfp: next.avatarSrc,
                      bio: next.bio,
                      bannerImage: next.bannerSrc,
                      bannerColor: next.bannerColor,
                    })
                      .then((user) => {
                        if (!user) return;
                        setUserSettings((cur) => ({
                          ...cur,
                          displayName:
                            user.displayName ||
                            user.username ||
                            cur.displayName,
                          username: user.username || cur.username,
                          avatarSrc:
                            resolveMediaUrl(user.avatarUrl) || cur.avatarSrc,
                        }));
                      })
                      .catch(() => {
                        setUserSettings(prev);
                        toast('Couldn’t save profile', 'error');
                      });
                  }
                }}
                onLogOut={logOut}
              />
            ) : null}

            <AddServerModal
              open={addServerOpen}
              initialFocus={addServerTab}
              onClose={() => setAddServerOpen(false)}
              onCreate={(payload) => {
                if (!live.active && allowDemoFallback()) {
                  const rail = railServerFromCreate(payload);
                  placeServerOnRail(rail);
                  toast(`Created ${rail.name}`, 'success', {
                    title: 'Server ready',
                  });
                  return;
                }
                void createServer({
                  name: payload.name.trim(),
                  iconUrl: payload.iconSrc || undefined,
                })
                  .then(async (created) => {
                    await refreshLiveWorkspace();
                    setAddServerOpen(false);
                    openLiveServer(created.serverId);
                    toast(`Created ${payload.name.trim()}`, 'success', {
                      title: 'Server ready',
                    });
                  })
                  .catch(() => toast('Couldn’t create server', 'error'));
              }}
              onJoinCode={(code) => openInviteForCode(code)}
            />

            <InviteLandingModal
              open={inviteOpen}
              listing={inviteListing}
              unresolvedCode={inviteUnresolved}
              onConfirm={confirmInviteJoin}
              onCancel={() => {
                setInviteOpen(false);
                setInviteUnresolved(null);
                replaceAppUrl(
                  {
                    activeId,
                    settings: userSettingsOpen ? userSettingsSection : null,
                    guildSettings: settingsServerId
                      ? guildSettingsSection
                      : null,
                  },
                  'replace',
                );
              }}
            />
          </Suspense>
        </ProfileProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
