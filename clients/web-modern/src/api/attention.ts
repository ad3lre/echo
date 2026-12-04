import { echoFetch } from './http';
import type { ServerPingBubble } from '../shell/demoRailAttention';
import type { ServerNotificationLevel } from '../server-settings/types';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

export type AttentionSnapshot = {
  pingBubbles: Record<string, ServerPingBubble>;
  plainUnread: Record<string, true>;
  notificationLevels: Record<string, ServerNotificationLevel>;
  activeVoice: Record<string, true>;
};

function mapPingKind(raw: unknown): ServerPingBubble['kind'] | null {
  if (raw === 'personal' || raw === 'mention' || raw === '@') return 'personal';
  if (raw === 'role') return 'role';
  if (raw === 'broadcast' || raw === 'everyone') return 'broadcast';
  return null;
}

export async function fetchAttentionSummary(): Promise<AttentionSnapshot> {
  const raw = asRecord(await echoFetch('/attention/summary'));
  const byServer = asRecord(raw.serverAttentionByServerId);
  const levels = asRecord(raw.serverNotificationLevelByServerId);

  const pingBubbles: Record<string, ServerPingBubble> = {};
  const plainUnread: Record<string, true> = {};
  const notificationLevels: Record<string, ServerNotificationLevel> = {};

  for (const [serverId, value] of Object.entries(byServer)) {
    const row = asRecord(value);
    const unread =
      typeof row.unread === 'number'
        ? row.unread
        : typeof row.unreadCount === 'number'
          ? row.unreadCount
          : 0;
    const kind = mapPingKind(row.pingKind ?? row.kind);
    if (kind && unread > 0) {
      pingBubbles[serverId] = { kind, count: unread };
    } else if (unread > 0) {
      plainUnread[serverId] = true;
    }
  }

  for (const [serverId, value] of Object.entries(levels)) {
    if (
      value === 'all' ||
      value === 'all_messages' ||
      value === 'mentions' ||
      value === 'mentions_direct' ||
      value === 'none'
    ) {
      notificationLevels[serverId] = value;
    } else if (typeof value === 'string') {
      const lower = value.toLowerCase();
      if (lower.includes('mention')) notificationLevels[serverId] = 'mentions';
      else if (
        lower.includes('mute') ||
        lower.includes('nothing') ||
        lower.includes('none')
      ) {
        notificationLevels[serverId] = 'none';
      } else notificationLevels[serverId] = 'all';
    }
  }

  return {
    pingBubbles,
    plainUnread,
    notificationLevels,
    activeVoice: {},
  };
}

export async function putChannelReadState(
  channelId: string,
  lastReadMessageId: string,
): Promise<void> {
  await echoFetch(`/channels/${encodeURIComponent(channelId)}/read-state`, {
    method: 'PUT',
    body: JSON.stringify({ lastReadMessageId }),
  });
}
