import {
  connectEchoRealtime,
  disconnectEchoRealtime,
  fetchAttentionSummary,
  fetchAuthMe,
  fetchLiveWorkspace,
  getEchoRealtime,
  parseReactionsEvent,
  parseTypingEvent,
  type EchoAuthUser,
  type LiveMember,
  type LiveMessage,
  type LiveWorkspace,
  type ReactionsEvent,
  type TypingEvent,
} from '../api';
import type { ChatMember } from '../chat/types';
import { resolveMediaUrl } from '../media';
import { clearSeedMembers, registerSeedMembers } from '../seed';
import type { ServerPingBubble } from '../shell/demoRailAttention';
import type { RailServer } from '../shell/LeftRail';
import type { ServerNotificationLevel } from '../server-settings/types';
import type { ServerPanelModel } from '../server-panel/types';
import { liveServersToRail, liveWorkspaceToPanels } from './mapWorkspace';
import { parseSocketMessage } from './messageMap';

type Listener = () => void;

export type LiveAttentionState = {
  pingBubbles: Record<string, ServerPingBubble>;
  plainUnread: Record<string, true>;
  notificationLevels: Record<string, ServerNotificationLevel>;
  activeVoice: Record<string, true>;
};

export type LiveEchoState = {
  status: 'idle' | 'loading' | 'ready' | 'anonymous' | 'error';
  user: EchoAuthUser | null;
  workspace: LiveWorkspace | null;
  railServers: RailServer[];
  panels: Record<string, ServerPanelModel>;
  membersByServer: Record<string, ChatMember[]>;
  attention: LiveAttentionState;
  error: string | null;
  socketConnected: boolean;
};

export type MessageLifecycleEvent =
  | { kind: 'updated'; channelId: string; messageId: string; content: string }
  | { kind: 'deleted'; channelId: string; messageId: string }
  | {
      kind: 'reactions';
      channelId: string;
      messageId: string;
      reactions: ReactionsEvent['reactions'];
    };

const emptyAttention = (): LiveAttentionState => ({
  pingBubbles: {},
  plainUnread: {},
  notificationLevels: {},
  activeVoice: {},
});

const listeners = new Set<Listener>();
const messageListeners = new Set<(message: LiveMessage) => void>();
const workspaceListeners = new Set<() => void>();
const typingListeners = new Set<(event: TypingEvent) => void>();
const lifecycleListeners = new Set<(event: MessageLifecycleEvent) => void>();
const attentionListeners = new Set<() => void>();

let state: LiveEchoState = {
  status: 'idle',
  user: null,
  workspace: null,
  railServers: [],
  panels: {},
  membersByServer: {},
  attention: emptyAttention(),
  error: null,
  socketConnected: false,
};

let bootPromise: Promise<void> | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function setState(patch: Partial<LiveEchoState>) {
  state = { ...state, ...patch };
  emit();
}

function selfFromUser(user: EchoAuthUser | null) {
  return {
    name: user?.displayName || user?.username || 'You',
    email: user?.username || user?.email || 'you',
  };
}

function toChatMembers(rows: LiveMember[]): ChatMember[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.username || row.name,
    status: row.status ?? 'ONLINE',
    avatarSrc: resolveMediaUrl(row.avatarUrl),
    isDiscordShadow: row.isDiscordShadow,
    roleIds: row.roleIds,
  }));
}

function deriveActiveVoice(
  workspace: LiveWorkspace | null,
): Record<string, true> {
  if (!workspace) return {};
  const active: Record<string, true> = {};
  for (const server of workspace.servers) {
    const cats = workspace.categoriesByServer[server.id] ?? [];
    for (const cat of cats) {
      const pools = [...(cat.channels ?? []), ...(cat.voiceChannels ?? [])];
      for (const ch of pools) {
        if (ch.voiceParticipantIds && ch.voiceParticipantIds.length > 0) {
          active[server.id] = true;
          break;
        }
      }
      if (active[server.id]) break;
    }
  }
  return active;
}

function applyWorkspace(workspace: LiveWorkspace, user: EchoAuthUser | null) {
  clearSeedMembers();
  const membersByServer: Record<string, ChatMember[]> = {};
  const allMembers: ChatMember[] = [];
  for (const [serverId, rows] of Object.entries(workspace.membersByServer)) {
    const mapped = toChatMembers(rows);
    membersByServer[serverId] = mapped;
    allMembers.push(...mapped);
  }
  if (user) {
    const self: ChatMember = {
      id: user.id,
      name: user.displayName || user.username,
      email: user.username || user.email || user.id,
      status: 'ONLINE',
      role: 'you',
      avatarSrc: resolveMediaUrl(user.avatarUrl),
    };
    registerSeedMembers([
      self,
      {
        ...self,
        id: 'self',
      },
    ]);
  }
  if (allMembers.length) registerSeedMembers(allMembers);

  const activeVoice = deriveActiveVoice(workspace);
  setState({
    workspace,
    railServers: liveServersToRail(workspace.servers),
    panels: liveWorkspaceToPanels(workspace, selfFromUser(user)),
    membersByServer,
    attention: {
      ...state.attention,
      activeVoice: {
        ...state.attention.activeVoice,
        ...activeVoice,
      },
    },
  });
}

async function loadAttention() {
  try {
    const snapshot = await fetchAttentionSummary();
    setState({
      attention: {
        ...snapshot,
        activeVoice: {
          ...snapshot.activeVoice,
          ...state.attention.activeVoice,
        },
      },
    });
    for (const listener of attentionListeners) listener();
  } catch {
    /* keep previous */
  }
}

async function refreshWorkspace() {
  if (!state.user) return;
  try {
    const workspace = await fetchLiveWorkspace();
    applyWorkspace(workspace, state.user);
    for (const listener of workspaceListeners) listener();
  } catch {
    /* keep previous */
  }
}

function wireSocket() {
  connectEchoRealtime({
    onConnect: () => {
      setState({ socketConnected: true });
      void loadAttention();
    },
    onDisconnect: () => setState({ socketConnected: false }),
    onMessage: (payload) => {
      const message = parseSocketMessage(payload);
      if (!message) return;
      for (const listener of messageListeners) listener(message);
    },
    onWorkspace: () => {
      void refreshWorkspace();
    },
    onAttention: () => {
      void loadAttention();
    },
    onTyping: (payload) => {
      const event = parseTypingEvent(payload);
      if (!event) return;
      for (const listener of typingListeners) listener(event);
    },
    onMessageUpdated: (payload) => {
      if (!payload || typeof payload !== 'object') return;
      const rec = payload as Record<string, unknown>;
      const channelId = typeof rec.channelId === 'string' ? rec.channelId : '';
      const messageId = typeof rec.messageId === 'string' ? rec.messageId : '';
      const content = typeof rec.content === 'string' ? rec.content : '';
      if (!channelId || !messageId) return;
      const event: MessageLifecycleEvent = {
        kind: 'updated',
        channelId,
        messageId,
        content,
      };
      for (const listener of lifecycleListeners) listener(event);
    },
    onMessageDeleted: (payload) => {
      if (!payload || typeof payload !== 'object') return;
      const rec = payload as Record<string, unknown>;
      const channelId = typeof rec.channelId === 'string' ? rec.channelId : '';
      const messageId = typeof rec.messageId === 'string' ? rec.messageId : '';
      if (!channelId || !messageId) return;
      const event: MessageLifecycleEvent = {
        kind: 'deleted',
        channelId,
        messageId,
      };
      for (const listener of lifecycleListeners) listener(event);
    },
    onReactions: (payload) => {
      const parsed = parseReactionsEvent(payload);
      if (!parsed) return;
      const event: MessageLifecycleEvent = {
        kind: 'reactions',
        channelId: parsed.channelId,
        messageId: parsed.messageId,
        reactions: parsed.reactions,
      };
      for (const listener of lifecycleListeners) listener(event);
    },
  });
}

export function getLiveEchoState(): LiveEchoState {
  return state;
}

export function subscribeLiveEcho(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function subscribeLiveMessages(
  listener: (message: LiveMessage) => void,
): () => void {
  messageListeners.add(listener);
  return () => messageListeners.delete(listener);
}

export function subscribeLiveWorkspaceRefresh(
  listener: () => void,
): () => void {
  workspaceListeners.add(listener);
  return () => workspaceListeners.delete(listener);
}

export function subscribeLiveTyping(
  listener: (event: TypingEvent) => void,
): () => void {
  typingListeners.add(listener);
  return () => typingListeners.delete(listener);
}

export function subscribeLiveMessageLifecycle(
  listener: (event: MessageLifecycleEvent) => void,
): () => void {
  lifecycleListeners.add(listener);
  return () => lifecycleListeners.delete(listener);
}

export function subscribeLiveAttention(listener: () => void): () => void {
  attentionListeners.add(listener);
  return () => attentionListeners.delete(listener);
}

export function joinLiveChannel(channelId: string): void {
  const socket = getEchoRealtime();
  if (!socket || !channelId) return;
  socket.emit('joinChannel', channelId);
}

export function isLiveEchoActive(): boolean {
  return state.status === 'ready' && Boolean(state.user);
}

export function liveMembersForServer(serverId?: string): ChatMember[] {
  if (!serverId) return [];
  return state.membersByServer[serverId] ?? [];
}

export async function refreshLiveWorkspace(): Promise<void> {
  await refreshWorkspace();
  await loadAttention();
}

export function setLiveUser(user: EchoAuthUser | null): void {
  setState({ user });
}

/** Boot once: cookie session → workspace → socket. */
export function bootLiveEcho(): Promise<void> {
  if (bootPromise) return bootPromise;
  bootPromise = (async () => {
    setState({ status: 'loading', error: null });
    try {
      const user = await fetchAuthMe();
      if (!user) {
        setState({
          status: 'anonymous',
          user: null,
          workspace: null,
          railServers: [],
          panels: {},
          membersByServer: {},
          attention: emptyAttention(),
        });
        return;
      }
      const workspace = await fetchLiveWorkspace();
      applyWorkspace(workspace, user);
      setState({ status: 'ready', user, error: null });
      wireSocket();
      void loadAttention();
    } catch (error) {
      setState({
        status: 'error',
        error: error instanceof Error ? error.message : 'Failed to load Echo',
      });
    }
  })();
  return bootPromise;
}

export function teardownLiveEcho(): void {
  disconnectEchoRealtime();
  bootPromise = null;
  setState({
    status: 'idle',
    user: null,
    workspace: null,
    railServers: [],
    panels: {},
    membersByServer: {},
    attention: emptyAttention(),
    error: null,
    socketConnected: false,
  });
}
