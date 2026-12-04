import { io, type Socket } from 'socket.io-client';
import { apiBase } from './config';
import type { MessageReaction } from './messages';

export type RealtimeHandlers = {
  onMessage?: (payload: unknown) => void;
  onWorkspace?: (payload: unknown) => void;
  onAttention?: (payload: unknown) => void;
  onTyping?: (payload: unknown) => void;
  onMessageUpdated?: (payload: unknown) => void;
  onMessageDeleted?: (payload: unknown) => void;
  onReactions?: (payload: unknown) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
};

let socket: Socket | null = null;
let handlersRef: RealtimeHandlers = {};

export function connectEchoRealtime(handlers: RealtimeHandlers = {}): Socket {
  handlersRef = handlers;
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  socket = io(apiBase() || undefined, {
    path: '/socket.io',
    withCredentials: true,
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });
  socket.on('connect', () => handlersRef.onConnect?.());
  socket.on('disconnect', () => handlersRef.onDisconnect?.());
  socket.on('message', (payload) => handlersRef.onMessage?.(payload));
  socket.on('workspace', (payload) => handlersRef.onWorkspace?.(payload));
  socket.on('echo:workspace', (payload) => handlersRef.onWorkspace?.(payload));
  socket.on('echo:workspace_event', (payload) =>
    handlersRef.onWorkspace?.(payload),
  );
  socket.on('attention:update', (payload) =>
    handlersRef.onAttention?.(payload),
  );
  socket.on('channel:typing', (payload) => handlersRef.onTyping?.(payload));
  socket.on('message:updated', (payload) =>
    handlersRef.onMessageUpdated?.(payload),
  );
  socket.on('message:deleted', (payload) =>
    handlersRef.onMessageDeleted?.(payload),
  );
  socket.on('message:reactions', (payload) =>
    handlersRef.onReactions?.(payload),
  );
  return socket;
}

export function disconnectEchoRealtime(): void {
  socket?.disconnect();
  socket = null;
}

export function getEchoRealtime(): Socket | null {
  return socket;
}

export function emitChannelTyping(channelId: string): void {
  if (!socket || !channelId) return;
  socket.emit('channel:typing', { channelId });
}

export function emitReactionToggle(
  channelId: string,
  messageId: string,
  emoji: string,
): void {
  if (!socket || !channelId || !messageId || !emoji) return;
  socket.emit('message:reaction_toggle', { channelId, messageId, emoji });
}

export function emitMessageEdit(
  channelId: string,
  messageId: string,
  content: string,
): void {
  if (!socket || !channelId || !messageId) return;
  socket.emit('message:edit', { channelId, messageId, content });
}

export function emitMessageDelete(channelId: string, messageId: string): void {
  if (!socket || !channelId || !messageId) return;
  socket.emit('message:delete', { channelId, messageId });
}

export type TypingEvent = {
  channelId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
};

export function parseTypingEvent(payload: unknown): TypingEvent | null {
  if (!payload || typeof payload !== 'object') return null;
  const rec = payload as Record<string, unknown>;
  const channelId = typeof rec.channelId === 'string' ? rec.channelId : '';
  const userId = typeof rec.userId === 'string' ? rec.userId : '';
  if (!channelId || !userId) return null;
  return {
    channelId,
    userId,
    displayName:
      (typeof rec.displayName === 'string' && rec.displayName) ||
      (typeof rec.username === 'string' && rec.username) ||
      'Someone',
    avatarUrl:
      typeof rec.avatarUrl === 'string'
        ? rec.avatarUrl
        : typeof rec.pfp === 'string'
          ? rec.pfp
          : undefined,
  };
}

export type ReactionsEvent = {
  channelId: string;
  messageId: string;
  reactions: MessageReaction[];
};

export function parseReactionsEvent(payload: unknown): ReactionsEvent | null {
  if (!payload || typeof payload !== 'object') return null;
  const rec = payload as Record<string, unknown>;
  const channelId = typeof rec.channelId === 'string' ? rec.channelId : '';
  const messageId = typeof rec.messageId === 'string' ? rec.messageId : '';
  if (!channelId || !messageId) return null;
  const reactions = Array.isArray(rec.reactions)
    ? rec.reactions
        .map((row) => {
          if (!row || typeof row !== 'object') return null;
          const r = row as Record<string, unknown>;
          const emoji = typeof r.emoji === 'string' ? r.emoji : '';
          if (!emoji) return null;
          const userIds = Array.isArray(r.userIds)
            ? r.userIds.filter((id): id is string => typeof id === 'string')
            : [];
          const count = typeof r.count === 'number' ? r.count : userIds.length;
          return { emoji, count, userIds };
        })
        .filter((row): row is MessageReaction => Boolean(row))
    : [];
  return { channelId, messageId, reactions };
}
