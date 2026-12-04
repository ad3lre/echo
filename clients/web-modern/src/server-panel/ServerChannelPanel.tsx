import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type DragEvent,
} from 'react';
import { ensureIconCatalogLoaded, setChannelDirectory } from '../channel-icons';
import { setMentionCatalogs } from '../chat/markdown/mentions';
import {
  defaultCategorySettings,
  defaultChannelSettings,
  type CategorySettingsState,
  type CategorySettingsTarget,
  type ChannelKind,
  type ChannelSettingsState,
  type ChannelSettingsTarget,
} from '../channel-settings/types';

const CategorySettingsModal = lazy(() =>
  import('../channel-settings/CategorySettingsModal').then((m) => ({
    default: m.CategorySettingsModal,
  })),
);
const ChannelSettingsModal = lazy(() =>
  import('../channel-settings/ChannelSettingsModal').then((m) => ({
    default: m.ChannelSettingsModal,
  })),
);
const CreateCategoryModal = lazy(() =>
  import('../channel-settings/CreateCategoryModal').then((m) => ({
    default: m.CreateCategoryModal,
  })),
);
const CreateChannelModal = lazy(() =>
  import('../channel-settings/CreateChannelModal').then((m) => ({
    default: m.CreateChannelModal,
  })),
);
import {
  createCategory,
  createChannel,
  deleteCategory,
  deleteChannel,
  patchChannel,
  patchCategory,
} from '../api';
import { membersForServer } from '../chat/demoChat';
import {
  allowDemoFallback,
  liveMembersForServer,
  refreshLiveWorkspace,
} from '../live';
import { rolesForServer } from '../profile/demoProfiles';
import { canManageChannels } from '../live/permissions';
import {
  ensureLiveRoles,
  getLiveRoleUi,
  getLiveRolesVersion,
  liveRolesCatalog,
  subscribeLiveRoles,
} from '../live/liveRolesStore';
import type { ServerQuickMenuAction } from '../server-settings/ServerQuickMenu';

const ServerQuickMenu = lazy(() =>
  import('../server-settings/ServerQuickMenu').then((m) => ({
    default: m.ServerQuickMenu,
  })),
);
import type { WorkspaceView } from '../views';
import { discordMirrorsForChannel } from '../discord-bridge';
import { toast } from '../toast';
import { lookupRegisteredMember } from '../seed';
import {
  getVoiceOccupancyEpoch,
  moveVoiceOccupant,
  occupantsForChannel,
  SELF_VOICE,
  subscribeVoiceOccupancy,
  VoiceConnectionBar,
  type JoinedVoice,
} from '../voice';
import { ChannelCategory } from './ChannelCategory';
import type { ChannelAttention } from './demoChannelAttention';
import { DmAddPeopleItem } from './DmAddPeopleItem';
import { DmListItem } from './DmListItem';
import { ForumChannelItem } from './ForumChannelItem';
import { ServerPanelBanner } from './ServerPanelBanner';
import { ServerPanelFooter } from './ServerPanelFooter';
import { ServerPanelHeader, type ServerMenuAnchor } from './ServerPanelHeader';
import { ServerPanelSearch } from './ServerPanelSearch';
import { ServerUtilityNav } from './ServerUtilityNav';
import {
  moveIdBefore,
  orderByIds,
  writeSoftDrag,
  type SoftDndBind,
  type SoftDragPayload,
} from './softDrag';
import { TextChannelItem } from './TextChannelItem';
import { VoiceChannelItem } from './VoiceChannelItem';
import {
  readVoiceOccupantDrag,
  type VoiceOccupantPayload,
} from './voiceOccupantDrag';
import {
  DEFAULT_SERVER_PANEL_SECTIONS,
  type ChannelCategoryGroup,
  type ForumChannel,
  type ServerPanelModel,
  type ServerPanelSections,
  type TextChannel,
  type UtilityNavId,
  type VoiceChannel,
} from './types';

type ServerChannelPanelProps = {
  server: ServerPanelModel;
  /** Flip any key to false to hide that section without deleting its component. */
  sections?: ServerPanelSections;
  view: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  onOpenServerMenu?: (anchor: ServerMenuAnchor) => void;
  onCloseServerMenu?: () => void;
  onServerMenuAction?: (action: ServerQuickMenuAction) => void;
  serverMenuOpen?: boolean;
  createRequest?: { kind: 'channel' | 'category'; nonce: number } | null;
  onCreateRequestHandled?: () => void;
  joinedVoice: JoinedVoice | null;
  muted: boolean;
  deafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeaveVoice: () => void;
};

type CreateTarget = {
  categoryId: string;
  categoryLabel: string;
  defaultKind: ChannelKind;
};

type LiveChannel =
  | { kind: 'text'; channel: TextChannel }
  | { kind: 'forum'; channel: ForumChannel }
  | { kind: 'voice'; channel: VoiceChannel };

type CategoryBucket = {
  id: string;
  title: string;
  textChannels: TextChannel[];
  forumChannels: ForumChannel[];
  voiceChannels: VoiceChannel[];
};

type LiveCategory = CategoryBucket & {
  /** Flat display order (text / forum / voice interleaved after reorder). */
  ordered: LiveChannel[];
};

type DropHint = SoftDragPayload & { overId: string };

function seedSettings(
  channel: { id: string; name: string; iconKey?: string },
  kind: ChannelKind,
  categoryId: string,
  store: Record<string, ChannelSettingsState>,
): ChannelSettingsState {
  return (
    store[channel.id] ??
    defaultChannelSettings({
      id: channel.id,
      name: channel.name,
      kind,
      categoryId,
      iconKey: channel.iconKey,
    })
  );
}

export function ServerChannelPanel({
  server,
  sections: sectionOverrides,
  view,
  onViewChange,
  onOpenServerMenu,
  onCloseServerMenu,
  onServerMenuAction,
  serverMenuOpen = false,
  createRequest = null,
  onCreateRequestHandled,
  joinedVoice,
  muted,
  deafened,
  onToggleMute,
  onToggleDeafen,
  onLeaveVoice,
}: ServerChannelPanelProps) {
  const sections = { ...DEFAULT_SERVER_PANEL_SECTIONS, ...sectionOverrides };
  const rolesVersion = useSyncExternalStore(
    subscribeLiveRoles,
    getLiveRolesVersion,
    () => 0,
  );
  useEffect(() => {
    void ensureLiveRoles(server.id);
  }, [server.id]);
  const canManage = canManageChannels(server.id);
  void rolesVersion;
  const [query, setQuery] = useState('');
  const [settingsById, setSettingsById] = useState<
    Record<string, ChannelSettingsState>
  >({});
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [createdTexts, setCreatedTexts] = useState<
    Array<TextChannel & { categoryId: string }>
  >([]);
  const [createdForums, setCreatedForums] = useState<
    Array<ForumChannel & { categoryId: string }>
  >([]);
  const [createdVoices, setCreatedVoices] = useState<
    Array<VoiceChannel & { categoryId: string }>
  >([]);
  const [extraCategories, setExtraCategories] = useState<
    ChannelCategoryGroup[]
  >([]);
  const [categorySettingsById, setCategorySettingsById] = useState<
    Record<string, CategorySettingsState>
  >({});
  const [deletedCategoryIds, setDeletedCategoryIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [settingsTarget, setSettingsTarget] =
    useState<ChannelSettingsTarget | null>(null);
  const [categorySettingsTarget, setCategorySettingsTarget] =
    useState<CategorySettingsTarget | null>(null);
  const [createTarget, setCreateTarget] = useState<CreateTarget | null>(null);
  const [createCategoryOpen, setCreateCategoryOpen] = useState(false);
  const [, setIconCatalogEpoch] = useState(0);
  const [channelAttention, setChannelAttention] = useState<
    Record<string, ChannelAttention>
  >(() => ({}));
  /** Session-local category id order (null = seed order). */
  const [categoryOrder, setCategoryOrder] = useState<string[] | null>(null);
  /** Session-local channel id order per category. */
  const [channelOrders, setChannelOrders] = useState<Record<string, string[]>>(
    {},
  );
  const [dragging, setDragging] = useState<SoftDragPayload | null>(null);
  const [dropHint, setDropHint] = useState<DropHint | null>(null);
  const occupancyEpoch = useSyncExternalStore(
    subscribeVoiceOccupancy,
    getVoiceOccupancyEpoch,
    getVoiceOccupancyEpoch,
  );
  const [occupantDrag, setOccupantDrag] = useState<VoiceOccupantPayload | null>(
    null,
  );
  const [occupantDropChannelId, setOccupantDropChannelId] = useState<
    string | null
  >(null);

  const clearChannelAttention = (channelId: string) => {
    setChannelAttention((map) => {
      if (!map[channelId]) return map;
      const next = { ...map };
      delete next[channelId];
      return next;
    });
  };

  useEffect(() => {
    setQuery('');
    setSettingsById({});
    setCategorySettingsById({});
    setDeletedIds(new Set());
    setDeletedCategoryIds(new Set());
    setCreatedTexts([]);
    setCreatedForums([]);
    setCreatedVoices([]);
    setExtraCategories([]);
    setSettingsTarget(null);
    setCategorySettingsTarget(null);
    setCreateTarget(null);
    setCreateCategoryOpen(false);
    setChannelAttention({});
    setCategoryOrder(null);
    setChannelOrders({});
    setDragging(null);
    setDropHint(null);
  }, [server.id]);

  // Filename iconKeys (moon.svg, hashtag.svg, …) need the catalog chunk.
  useEffect(() => {
    let cancelled = false;
    void ensureIconCatalogLoaded().then(() => {
      if (!cancelled) setIconCatalogEpoch((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!createRequest) return;
    if (createRequest.kind === 'channel') {
      const first = server.channelCategories?.[0] ?? {
        id: `${server.id}-text`,
        title: 'Text Channels',
      };
      setCreateTarget({
        categoryId: first.id,
        categoryLabel: first.title,
        defaultKind: 'text',
      });
    } else {
      setCreateCategoryOpen(true);
    }
    onCreateRequestHandled?.();
    // Intentionally keyed by nonce so App can re-fire the same kind.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createRequest?.nonce]);

  const utilityId = view.kind === 'utility' ? view.id : null;
  const activeChannelId =
    view.kind === 'text' || view.kind === 'voice' || view.kind === 'forum'
      ? view.channelId
      : null;
  const [activeDmId, setActiveDmId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const liveCategories = useMemo((): LiveCategory[] => {
    const base: CategoryBucket[] = server.channelCategories?.length
      ? server.channelCategories.map((group: ChannelCategoryGroup) => ({
          id: group.id,
          title: group.title,
          textChannels: [...(group.textChannels ?? [])],
          forumChannels: [...(group.forumChannels ?? [])],
          voiceChannels: [...(group.voiceChannels ?? [])],
        }))
      : [
          {
            id: `${server.id}-text`,
            title: 'Text Channels',
            textChannels: [...server.textChannels],
            forumChannels: [...(server.forumChannels ?? [])],
            voiceChannels: [],
          },
          {
            id: `${server.id}-voice`,
            title: 'Voice Channels',
            textChannels: [],
            forumChannels: [],
            voiceChannels: [...server.voiceChannels],
          },
        ];

    for (const channel of createdTexts) {
      const bucket =
        base.find((row) => row.id === channel.categoryId) ?? base[0];
      if (bucket && !bucket.textChannels.some((row) => row.id === channel.id)) {
        bucket.textChannels.push({
          id: channel.id,
          name: channel.name,
          iconKey: channel.iconKey,
        });
      }
    }
    for (const channel of createdForums) {
      const bucket =
        base.find((row) => row.id === channel.categoryId) ?? base[0];
      if (
        bucket &&
        !bucket.forumChannels.some((row) => row.id === channel.id)
      ) {
        bucket.forumChannels.push({
          id: channel.id,
          name: channel.name,
          iconKey: channel.iconKey,
        });
      }
    }
    for (const channel of createdVoices) {
      const bucket =
        base.find((row) => row.id === channel.categoryId) ??
        base[base.length - 1];
      if (
        bucket &&
        !bucket.voiceChannels.some((row) => row.id === channel.id)
      ) {
        bucket.voiceChannels.push({
          id: channel.id,
          name: channel.name,
          iconKey: channel.iconKey,
        });
      }
    }

    for (const group of extraCategories) {
      if (!base.some((row) => row.id === group.id)) {
        base.push({
          id: group.id,
          title: group.title,
          textChannels: [...(group.textChannels ?? [])],
          forumChannels: [...(group.forumChannels ?? [])],
          voiceChannels: [...(group.voiceChannels ?? [])],
        });
      }
    }

    const kept = base.filter((group) => !deletedCategoryIds.has(group.id));
    const removed = base.filter((group) => deletedCategoryIds.has(group.id));
    const fallback = kept[0];
    if (fallback) {
      for (const group of removed) {
        fallback.textChannels.push(...group.textChannels);
        fallback.forumChannels.push(...group.forumChannels);
        fallback.voiceChannels.push(...group.voiceChannels);
      }
    }

    const mapped = kept
      .map((group) => {
        const textChannels = group.textChannels
          .filter((channel) => !deletedIds.has(channel.id))
          .map((channel) => ({
            ...channel,
            name: settingsById[channel.id]?.name ?? channel.name,
            iconKey: settingsById[channel.id]?.iconKey ?? channel.iconKey ?? '',
          }))
          .filter((channel) =>
            q ? channel.name.toLowerCase().includes(q) : true,
          );
        const forumChannels = group.forumChannels
          .filter((channel) => !deletedIds.has(channel.id))
          .map((channel) => ({
            ...channel,
            name: settingsById[channel.id]?.name ?? channel.name,
            iconKey: settingsById[channel.id]?.iconKey ?? channel.iconKey ?? '',
          }))
          .filter((channel) =>
            q ? channel.name.toLowerCase().includes(q) : true,
          );
        const voiceChannels = group.voiceChannels
          .filter((channel) => !deletedIds.has(channel.id))
          .map((channel) => ({
            ...channel,
            name: settingsById[channel.id]?.name ?? channel.name,
            iconKey: settingsById[channel.id]?.iconKey ?? channel.iconKey ?? '',
          }))
          .filter((channel) =>
            q ? channel.name.toLowerCase().includes(q) : true,
          );

        const flat: LiveChannel[] = [
          ...textChannels.map((channel) => ({
            kind: 'text' as const,
            channel,
          })),
          ...forumChannels.map((channel) => ({
            kind: 'forum' as const,
            channel,
          })),
          ...voiceChannels.map((channel) => ({
            kind: 'voice' as const,
            channel,
          })),
        ];
        const ordered = orderByIds(
          flat,
          channelOrders[group.id],
          (row) => row.channel.id,
        );

        return {
          id: group.id,
          title: categorySettingsById[group.id]?.name ?? group.title,
          textChannels,
          forumChannels,
          voiceChannels,
          ordered,
        };
      })
      .filter(
        (group) =>
          group.textChannels.length > 0 ||
          group.forumChannels.length > 0 ||
          group.voiceChannels.length > 0 ||
          (canManage && !q),
      );

    return orderByIds(mapped, categoryOrder ?? undefined, (group) => group.id);
  }, [
    server,
    createdTexts,
    createdForums,
    createdVoices,
    extraCategories,
    deletedIds,
    deletedCategoryIds,
    settingsById,
    categorySettingsById,
    categoryOrder,
    channelOrders,
    q,
    canManage,
  ]);

  useEffect(() => {
    const entries = liveCategories.flatMap((group) => [
      ...group.textChannels.map((channel) => ({
        id: channel.id,
        name: channel.name,
        type: 'text' as const,
        iconKey: channel.iconKey,
      })),
      ...group.forumChannels.map((channel) => ({
        id: channel.id,
        name: channel.name,
        type: 'forum' as const,
        iconKey: channel.iconKey,
      })),
      ...group.voiceChannels.map((channel) => ({
        id: channel.id,
        name: channel.name,
        type: 'voice' as const,
        iconKey: channel.iconKey,
      })),
    ]);
    setChannelDirectory(entries);
    setMentionCatalogs({
      channelNames: entries.map((row) => row.name),
    });
  }, [liveCategories]);

  const categoryOptions = useMemo(() => {
    const seed = server.channelCategories?.length
      ? server.channelCategories
      : [
          { id: `${server.id}-text`, title: 'Text Channels' },
          { id: `${server.id}-voice`, title: 'Voice Channels' },
        ];
    const merged = [
      ...seed,
      ...extraCategories.filter(
        (group) => !seed.some((row) => row.id === group.id),
      ),
    ].filter((group) => !deletedCategoryIds.has(group.id));
    return merged.map((group) => ({
      id: group.id,
      label: categorySettingsById[group.id]?.name ?? group.title,
    }));
  }, [server, extraCategories, deletedCategoryIds, categorySettingsById]);

  const roleOptions = useMemo(() => {
    void rolesVersion;
    const catalog = getLiveRoleUi(server.id)
      ? liveRolesCatalog(server.id)
      : rolesForServer(server.id);
    return catalog.map((role) => ({
      id: role.id,
      label: role.name,
      color: role.color,
      subtitle: 'Role',
    }));
  }, [server.id, rolesVersion]);

  const memberOptions = useMemo(() => {
    const roster = allowDemoFallback()
      ? membersForServer(server.id)
      : liveMembersForServer(server.id);
    return roster
      .filter((member) => member.id !== 'self')
      .map((member) => ({
        id: member.id,
        label: member.name,
        subtitle: `@${member.email}`,
        avatarSrc: member.avatarSrc,
      }));
  }, [server.id]);

  const dms = useMemo(() => {
    if (!q) return server.dms;
    return server.dms.filter(
      (dm) =>
        dm.name.toLowerCase().includes(q) ||
        dm.snippet.toLowerCase().includes(q),
    );
  }, [q, server.dms]);

  const joinedHere =
    joinedVoice && joinedVoice.serverId === server.id ? joinedVoice : null;

  const openSettings = (
    channel: { id: string; name: string },
    kind: ChannelKind,
    categoryId: string,
  ) => {
    const channelState = seedSettings(channel, kind, categoryId, settingsById);
    setSettingsTarget({
      serverId: server.id,
      serverName: server.name,
      channel: channelState,
      categories: categoryOptions,
      roleOptions,
      memberOptions,
    });
  };

  const openCategorySettings = (group: LiveCategory) => {
    const channelCount =
      group.textChannels.length +
      group.forumChannels.length +
      group.voiceChannels.length;
    const category =
      categorySettingsById[group.id] ??
      defaultCategorySettings({ id: group.id, name: group.title });
    setCategorySettingsTarget({
      serverId: server.id,
      serverName: server.name,
      category: { ...category, name: group.title },
      channelCount,
      roleOptions,
      memberOptions,
    });
  };

  const onSaveCategorySettings = (next: CategorySettingsState) => {
    setCategorySettingsById((map) => ({ ...map, [next.id]: next }));
    setExtraCategories((list) =>
      list.map((group) =>
        group.id === next.id ? { ...group, title: next.name } : group,
      ),
    );
    if (!allowDemoFallback()) {
      void patchCategory(server.id, next.id, { name: next.name })
        .then(() => refreshLiveWorkspace())
        .catch(() => toast('Couldn’t save category', 'error'));
    }
  };

  const onDeleteCategory = (categoryId: string) => {
    const applyLocal = () => {
      setDeletedCategoryIds((set) => new Set(set).add(categoryId));
      setExtraCategories((list) =>
        list.filter((group) => group.id !== categoryId),
      );
      setCategorySettingsById((map) => {
        const next = { ...map };
        delete next[categoryId];
        return next;
      });
    };
    if (!allowDemoFallback()) {
      void deleteCategory(server.id, categoryId)
        .then(async () => {
          applyLocal();
          await refreshLiveWorkspace();
        })
        .catch(() => toast('Couldn’t delete category', 'error'));
      return;
    }
    applyLocal();
  };

  const onSaveSettings = (next: ChannelSettingsState) => {
    setSettingsById((map) => ({ ...map, [next.id]: next }));
    if (!allowDemoFallback()) {
      void patchChannel(next.id, {
        name: next.name,
        categoryId: next.categoryId,
      })
        .then(() => refreshLiveWorkspace())
        .catch(() => toast('Couldn’t save channel', 'error'));
    }

    // Move across categories when needed.
    setCreatedTexts((list) => {
      const without = list.filter((row) => row.id !== next.id);
      if (next.kind !== 'text') return without;
      const hit = list.find((row) => row.id === next.id);
      if (hit) {
        return [
          ...without,
          {
            id: next.id,
            name: next.name,
            categoryId: next.categoryId,
            iconKey: next.iconKey,
          },
        ];
      }
      // Seed channel moved into another category via created overlay.
      const seedText = [
        ...server.textChannels,
        ...(server.channelCategories ?? []).flatMap(
          (group) => group.textChannels ?? [],
        ),
      ].find((row) => row.id === next.id);
      if (
        seedText &&
        next.categoryId !==
          (server.channelCategories?.find((group) =>
            group.textChannels?.some((channel) => channel.id === next.id),
          )?.id ?? `${server.id}-text`)
      ) {
        return [
          ...without,
          {
            id: next.id,
            name: next.name,
            categoryId: next.categoryId,
            iconKey: next.iconKey,
          },
        ];
      }
      return without;
    });

    setCreatedForums((list) => {
      const without = list.filter((row) => row.id !== next.id);
      if (next.kind !== 'forum') return without;
      const hit = list.find((row) => row.id === next.id);
      if (hit) {
        return [
          ...without,
          {
            id: next.id,
            name: next.name,
            categoryId: next.categoryId,
            iconKey: next.iconKey,
          },
        ];
      }
      const seedForum = [
        ...(server.forumChannels ?? []),
        ...(server.channelCategories ?? []).flatMap(
          (group) => group.forumChannels ?? [],
        ),
      ].find((row) => row.id === next.id);
      if (
        seedForum &&
        next.categoryId !==
          (server.channelCategories?.find((group) =>
            group.forumChannels?.some((channel) => channel.id === next.id),
          )?.id ?? `${server.id}-text`)
      ) {
        return [
          ...without,
          {
            id: next.id,
            name: next.name,
            categoryId: next.categoryId,
            iconKey: next.iconKey,
          },
        ];
      }
      return without;
    });

    setCreatedVoices((list) => {
      const without = list.filter((row) => row.id !== next.id);
      if (next.kind !== 'voice') return without;
      const hit = list.find((row) => row.id === next.id);
      if (hit) {
        return [
          ...without,
          {
            id: next.id,
            name: next.name,
            categoryId: next.categoryId,
            iconKey: next.iconKey,
          },
        ];
      }
      return without;
    });

    if (
      (view.kind === 'text' ||
        view.kind === 'voice' ||
        view.kind === 'forum') &&
      view.channelId === next.id
    ) {
      onViewChange({
        kind: next.kind,
        channelId: next.id,
        name: next.name,
        iconKey: next.iconKey || undefined,
        ...(next.kind === 'forum' && view.kind === 'forum' && view.postId
          ? { postId: view.postId }
          : {}),
      });
    }
  };

  const onDeleteChannel = (channelId: string) => {
    const applyLocal = () => {
      setDeletedIds((set) => new Set(set).add(channelId));
      setCreatedTexts((list) => list.filter((row) => row.id !== channelId));
      setCreatedForums((list) => list.filter((row) => row.id !== channelId));
      setCreatedVoices((list) => list.filter((row) => row.id !== channelId));
      setSettingsById((map) => {
        const next = { ...map };
        delete next[channelId];
        return next;
      });
      if (
        (view.kind === 'text' ||
          view.kind === 'voice' ||
          view.kind === 'forum') &&
        view.channelId === channelId
      ) {
        onViewChange({ kind: 'utility', id: 'home' });
      }
    };
    if (!allowDemoFallback()) {
      void deleteChannel(channelId)
        .then(async () => {
          applyLocal();
          await refreshLiveWorkspace();
        })
        .catch(() => toast('Couldn’t delete channel', 'error'));
      return;
    }
    applyLocal();
  };

  const clearDrag = () => {
    setDragging(null);
    setDropHint(null);
  };

  const categoryIdsSnapshot = () => liveCategories.map((group) => group.id);

  const channelIdsSnapshot = (categoryId: string) => {
    const group = liveCategories.find((row) => row.id === categoryId);
    return group ? group.ordered.map((row) => row.channel.id) : [];
  };

  const bindCategoryDnd = (categoryId: string): SoftDndBind | undefined => {
    if (!canManage) return undefined;
    return {
      enabled: true,
      dragging: dragging?.kind === 'category' && dragging.id === categoryId,
      dropTarget:
        dropHint?.kind === 'category' && dropHint.overId === categoryId,
      onDragStart: (event: DragEvent) => {
        writeSoftDrag(event, { kind: 'category', id: categoryId });
        setDragging({ kind: 'category', id: categoryId });
      },
      onDragOver: (event: DragEvent) => {
        if (!dragging || dragging.kind !== 'category') return;
        if (dragging.id === categoryId) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDropHint({
          kind: 'category',
          id: dragging.id,
          overId: categoryId,
        });
      },
      onDragLeave: () => {
        setDropHint((hint) =>
          hint?.kind === 'category' && hint.overId === categoryId ? null : hint,
        );
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        if (!dragging || dragging.kind !== 'category') {
          clearDrag();
          return;
        }
        if (dragging.id === categoryId) {
          clearDrag();
          return;
        }
        const base = categoryOrder ?? categoryIdsSnapshot();
        setCategoryOrder(moveIdBefore(base, dragging.id, categoryId));
        clearDrag();
      },
      onDragEnd: clearDrag,
    };
  };

  const bindChannelDnd = (
    categoryId: string,
    channelId: string,
  ): SoftDndBind | undefined => {
    if (!canManage) return undefined;
    return {
      enabled: true,
      dragging:
        dragging?.kind === 'channel' &&
        dragging.id === channelId &&
        dragging.categoryId === categoryId,
      dropTarget:
        dropHint?.kind === 'channel' &&
        dropHint.overId === channelId &&
        dropHint.categoryId === categoryId,
      onDragStart: (event: DragEvent) => {
        writeSoftDrag(event, {
          kind: 'channel',
          id: channelId,
          categoryId,
        });
        setDragging({ kind: 'channel', id: channelId, categoryId });
      },
      onDragOver: (event: DragEvent) => {
        if (!dragging || dragging.kind !== 'channel') return;
        if (dragging.categoryId !== categoryId) return;
        if (dragging.id === channelId) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDropHint({
          kind: 'channel',
          id: dragging.id,
          categoryId,
          overId: channelId,
        });
      },
      onDragLeave: () => {
        setDropHint((hint) =>
          hint?.kind === 'channel' &&
          hint.overId === channelId &&
          hint.categoryId === categoryId
            ? null
            : hint,
        );
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        if (
          !dragging ||
          dragging.kind !== 'channel' ||
          dragging.categoryId !== categoryId
        ) {
          clearDrag();
          return;
        }
        if (dragging.id === channelId) {
          clearDrag();
          return;
        }
        const base =
          channelOrders[categoryId] ?? channelIdsSnapshot(categoryId);
        setChannelOrders((map) => ({
          ...map,
          [categoryId]: moveIdBefore(base, dragging.id, channelId),
        }));
        clearDrag();
      },
      onDragEnd: clearDrag,
    };
  };

  const renderText = (channel: TextChannel, categoryId: string) => (
    <TextChannelItem
      key={channel.id}
      channel={channel}
      active={activeChannelId === channel.id && activeDmId === null}
      canManage={canManage}
      attention={channelAttention[channel.id]}
      dnd={bindChannelDnd(categoryId, channel.id)}
      onSelect={(id) => {
        setActiveDmId(null);
        clearChannelAttention(id);
        onViewChange({
          kind: 'text',
          channelId: id,
          name: channel.name,
          iconKey: channel.iconKey || undefined,
        });
      }}
      onOpenSettings={() => openSettings(channel, 'text', categoryId)}
    />
  );

  const renderForum = (channel: ForumChannel, categoryId: string) => (
    <ForumChannelItem
      key={channel.id}
      channel={channel}
      active={activeChannelId === channel.id && activeDmId === null}
      canManage={canManage}
      attention={channelAttention[channel.id]}
      dnd={bindChannelDnd(categoryId, channel.id)}
      onSelect={(id) => {
        setActiveDmId(null);
        clearChannelAttention(id);
        onViewChange({
          kind: 'forum',
          channelId: id,
          name: channel.name,
          iconKey: channel.iconKey || undefined,
        });
      }}
      onOpenSettings={() => openSettings(channel, 'forum', categoryId)}
    />
  );

  const clearOccupantDrag = () => {
    setOccupantDrag(null);
    setOccupantDropChannelId(null);
  };

  const handleOccupantDrop = (channelId: string, event: DragEvent) => {
    const payload = readVoiceOccupantDrag(event) ?? occupantDrag;
    clearOccupantDrag();
    if (!payload) return;
    if (payload.serverId !== server.id) return;
    if (payload.fromChannelId === channelId) return;
    const name =
      occupantsForChannel(payload.fromChannelId).find(
        (row) => row.id === payload.userId,
      )?.name ?? 'Member';
    if (moveVoiceOccupant(payload.userId, channelId)) {
      toast(`Moved ${name}`, 'info');
    }
  };

  const renderVoice = (channel: VoiceChannel, categoryId: string) => {
    void occupancyEpoch;
    const base = occupantsForChannel(channel.id);
    const seedSelf = lookupRegisteredMember('self');
    const selfVoice = seedSelf
      ? {
          ...SELF_VOICE,
          name: seedSelf.name,
          email: seedSelf.email,
          avatarSrc: seedSelf.avatarSrc,
          muted,
          deafened,
        }
      : {
          ...SELF_VOICE,
          muted,
          deafened,
        };
    const withSelf =
      joinedHere?.channelId === channel.id
        ? [...base.filter((person) => person.id !== 'self'), selfVoice]
        : base;

    return (
      <VoiceChannelItem
        key={channel.id}
        channel={channel}
        serverId={server.id}
        active={activeChannelId === channel.id && activeDmId === null}
        showStatus={joinedHere?.channelId === channel.id}
        canManage={canManage}
        attention={channelAttention[channel.id]}
        dnd={bindChannelDnd(categoryId, channel.id)}
        occupants={withSelf}
        discordMirrors={discordMirrorsForChannel(channel.id)}
        draggingOccupantId={occupantDrag?.userId ?? null}
        occupantDropTarget={
          !!occupantDrag &&
          occupantDropChannelId === channel.id &&
          occupantDrag.fromChannelId !== channel.id
        }
        onOccupantDragStart={(payload) => {
          setOccupantDrag(payload);
          setOccupantDropChannelId(null);
        }}
        onOccupantDragEnd={clearOccupantDrag}
        onOccupantDragOver={(id) => {
          if (!occupantDrag) return;
          if (occupantDrag.fromChannelId === id) {
            setOccupantDropChannelId(null);
            return;
          }
          setOccupantDropChannelId(id);
        }}
        onOccupantDragLeave={(id) => {
          setOccupantDropChannelId((current) =>
            current === id ? null : current,
          );
        }}
        onOccupantDrop={handleOccupantDrop}
        onSelect={(id) => {
          setActiveDmId(null);
          clearChannelAttention(id);
          onViewChange({
            kind: 'voice',
            channelId: id,
            name: channel.name,
            iconKey: channel.iconKey || undefined,
          });
        }}
        onOpenSettings={() => openSettings(channel, 'voice', categoryId)}
      />
    );
  };

  const renderOrdered = (row: LiveChannel, categoryId: string) => {
    if (row.kind === 'text') return renderText(row.channel, categoryId);
    if (row.kind === 'forum') return renderForum(row.channel, categoryId);
    return renderVoice(row.channel, categoryId);
  };

  return (
    <aside className="sp" aria-label={`${server.name} channels`}>
      <div className="sp-scroll">
        {sections.banner && server.bannerSrc ? (
          <ServerPanelBanner src={server.bannerSrc} alt="" />
        ) : null}

        <div className="sp-top">
          {sections.header ? (
            <div className="sp-header-slot">
              <ServerPanelHeader
                name={server.name}
                subtitle={server.subtitle}
                menuOpen={serverMenuOpen}
                onOpenMenu={onOpenServerMenu}
              />
              {serverMenuOpen ? (
                <div className="sp-server-menu">
                  <Suspense fallback={null}>
                    <ServerQuickMenu
                      open
                      variant="header"
                      placement="panel"
                      serverName={server.name}
                      canManage={canManage}
                      canInvite
                      canLeave
                      showDevIds
                      onClose={() => onCloseServerMenu?.()}
                      onAction={(action) => onServerMenuAction?.(action)}
                    />
                  </Suspense>
                </div>
              ) : null}
            </div>
          ) : null}
          {sections.search ? (
            <ServerPanelSearch value={query} onChange={setQuery} />
          ) : null}
        </div>

        {sections.utilityNav ? (
          <ServerUtilityNav
            activeId={utilityId}
            onSelect={(id: UtilityNavId) => {
              setActiveDmId(null);
              onViewChange({ kind: 'utility', id });
            }}
          />
        ) : null}

        {liveCategories.map((group) => {
          if (
            !server.channelCategories?.length &&
            group.id.endsWith('-text') &&
            !sections.textChannels
          ) {
            return null;
          }
          if (
            !server.channelCategories?.length &&
            group.id.endsWith('-voice') &&
            !sections.voiceChannels
          ) {
            return null;
          }

          const defaultKind: ChannelKind =
            group.voiceChannels.length > 0 &&
            group.textChannels.length === 0 &&
            group.forumChannels.length === 0
              ? 'voice'
              : 'text';

          return (
            <ChannelCategory
              key={group.id}
              title={group.title}
              dnd={bindCategoryDnd(group.id)}
              onAdd={
                canManage
                  ? () =>
                      setCreateTarget({
                        categoryId: group.id,
                        categoryLabel: group.title,
                        defaultKind,
                      })
                  : undefined
              }
              onOpenSettings={
                canManage ? () => openCategorySettings(group) : undefined
              }
            >
              {group.ordered.map((row) => renderOrdered(row, group.id))}
            </ChannelCategory>
          );
        })}

        {sections.directMessages ? (
          <ChannelCategory title="Direct Messages">
            {dms.map((dm) => (
              <DmListItem
                key={dm.id}
                dm={dm}
                active={activeDmId === dm.id}
                onSelect={(id) => {
                  setActiveDmId(id);
                }}
              />
            ))}
            <DmAddPeopleItem />
          </ChannelCategory>
        ) : null}
      </div>

      {joinedHere ? (
        <VoiceConnectionBar
          joined={joinedHere}
          muted={muted}
          deafened={deafened}
          onToggleMute={onToggleMute}
          onToggleDeafen={onToggleDeafen}
          onLeave={onLeaveVoice}
          onFocusChannel={() =>
            onViewChange({
              kind: 'voice',
              channelId: joinedHere.channelId,
              name: joinedHere.name,
            })
          }
        />
      ) : null}

      {sections.footer ? (
        <ServerPanelFooter name={server.self.name} email={server.self.email} />
      ) : null}

      <Suspense fallback={null}>
        <ChannelSettingsModal
          target={settingsTarget}
          onClose={() => setSettingsTarget(null)}
          onSave={onSaveSettings}
          onDelete={onDeleteChannel}
        />

        <CreateChannelModal
          open={!!createTarget}
          serverName={server.name}
          categoryId={createTarget?.categoryId ?? ''}
          categoryOptions={categoryOptions}
          defaultKind={createTarget?.defaultKind ?? 'text'}
          onClose={() => setCreateTarget(null)}
          onCreate={(payload) => {
            if (payload.mode === 'category') {
              if (!allowDemoFallback()) {
                void createCategory(server.id, { name: payload.name })
                  .then(async (created) => {
                    await refreshLiveWorkspace();
                    setCategorySettingsById((map) => ({
                      ...map,
                      [created.categoryId]: defaultCategorySettings({
                        id: created.categoryId,
                        name: payload.name,
                      }),
                    }));
                    toast('Category created', 'success');
                  })
                  .catch(() => toast('Couldn’t create category', 'error'));
                return;
              }
              const id = `${server.id}-cat-${Date.now()}`;
              setExtraCategories((list) => [
                ...list,
                {
                  id,
                  title: payload.name,
                  textChannels: [],
                  forumChannels: [],
                  voiceChannels: [],
                },
              ]);
              setCategorySettingsById((map) => ({
                ...map,
                [id]: defaultCategorySettings({ id, name: payload.name }),
              }));
              return;
            }
            const { name, kind, categoryId, iconKey } = payload;
            if (!allowDemoFallback()) {
              void createChannel(server.id, {
                name,
                type:
                  kind === 'voice'
                    ? 'voice'
                    : kind === 'forum'
                      ? 'forum'
                      : 'text',
                categoryId,
                iconKey,
              })
                .then(async (created) => {
                  await refreshLiveWorkspace();
                  onViewChange({
                    kind,
                    channelId: created.channelId,
                    name,
                    iconKey: iconKey || undefined,
                  });
                  toast('Channel created', 'success');
                })
                .catch(() => toast('Couldn’t create channel', 'error'));
              return;
            }
            const id = `${server.id}-created-${kind}-${Date.now()}`;
            const settings = defaultChannelSettings({
              id,
              name,
              kind,
              categoryId,
              iconKey,
            });
            setSettingsById((map) => ({ ...map, [id]: settings }));
            if (kind === 'text') {
              setCreatedTexts((list) => [
                ...list,
                { id, name, categoryId, iconKey: settings.iconKey },
              ]);
            } else if (kind === 'forum') {
              setCreatedForums((list) => [
                ...list,
                { id, name, categoryId, iconKey: settings.iconKey },
              ]);
            } else {
              setCreatedVoices((list) => [
                ...list,
                { id, name, categoryId, iconKey: settings.iconKey },
              ]);
            }
            onViewChange({
              kind,
              channelId: id,
              name,
              iconKey: settings.iconKey || undefined,
            });
          }}
        />

        <CreateCategoryModal
          open={createCategoryOpen}
          serverName={server.name}
          existingNames={categoryOptions.map((row) => row.label)}
          onClose={() => setCreateCategoryOpen(false)}
          onCreate={({ name }) => {
            if (!allowDemoFallback()) {
              void createCategory(server.id, { name })
                .then(async (created) => {
                  await refreshLiveWorkspace();
                  setCategorySettingsById((map) => ({
                    ...map,
                    [created.categoryId]: defaultCategorySettings({
                      id: created.categoryId,
                      name,
                    }),
                  }));
                  toast('Category created', 'success');
                })
                .catch(() => toast('Couldn’t create category', 'error'));
              return;
            }
            const id = `${server.id}-cat-${Date.now()}`;
            setExtraCategories((list) => [
              ...list,
              {
                id,
                title: name,
                textChannels: [],
                forumChannels: [],
                voiceChannels: [],
              },
            ]);
            setCategorySettingsById((map) => ({
              ...map,
              [id]: defaultCategorySettings({ id, name }),
            }));
          }}
        />

        <CategorySettingsModal
          target={categorySettingsTarget}
          onClose={() => setCategorySettingsTarget(null)}
          onSave={onSaveCategorySettings}
          onDelete={onDeleteCategory}
        />
      </Suspense>
    </aside>
  );
}
