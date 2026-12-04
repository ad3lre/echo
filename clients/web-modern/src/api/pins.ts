import { echoFetch } from './http';
import { getEchoRealtime } from './realtime';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

export async function fetchChannelPins(channelId: string): Promise<string[]> {
  const raw = asRecord(
    await echoFetch(`/channels/${encodeURIComponent(channelId)}/pins`),
  );
  return Array.isArray(raw.messageIds)
    ? raw.messageIds.filter((id): id is string => typeof id === 'string')
    : [];
}

export async function pinChannelMessage(
  channelId: string,
  messageId: string,
): Promise<void> {
  const socket = getEchoRealtime();
  if (socket) {
    socket.emit('message:pin', { channelId, messageId });
  }
  await echoFetch(`/channels/${encodeURIComponent(channelId)}/pins`, {
    method: 'POST',
    body: JSON.stringify({ messageId }),
  });
}

export async function unpinChannelMessage(
  channelId: string,
  messageId: string,
): Promise<void> {
  const socket = getEchoRealtime();
  if (socket) {
    socket.emit('message:unpin', { channelId, messageId });
  }
  await echoFetch(
    `/channels/${encodeURIComponent(channelId)}/pins/${encodeURIComponent(messageId)}`,
    { method: 'DELETE' },
  );
}
