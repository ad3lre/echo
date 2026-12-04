/**
 * Demo server-rail attention — Echo personal / role / broadcast pings,
 * plain unread slivers, and sparse active-voice tags.
 */

import { occupantsForChannel } from '../voice/demoVoice';
import type { ServerNotificationLevel } from '../server-settings/types';

export type ServerPingKind = 'personal' | 'role' | 'broadcast';

export type ServerPingBubble = {
  kind: ServerPingKind;
  count: number;
};

/** Sparse mention-tier badges — not every server. */
export const DEMO_PING_BUBBLES: Record<string, ServerPingBubble> = {
  s1: { kind: 'personal', count: 3 },
  s3: { kind: 'role', count: 2 },
  s4: { kind: 'broadcast', count: 12 },
};

/** Non-mention unread (activity sliver) — only when no ping bubble. */
export const DEMO_PLAIN_UNREAD: Record<string, true> = {
  s2: true,
};

/**
 * Voice channels that should show the rail “active voice” tag.
 * Kept intentionally sparse — do not treat every OCCUPANTS room as a rail tag.
 */
const RAIL_VOICE_CHANNEL_IDS = ['s2-v-pier', 's5-v-vc'] as const;

export function demoActiveVoiceByServerId(
  joinedServerId?: string | null,
): Record<string, true> {
  const out: Record<string, true> = {};
  for (const channelId of RAIL_VOICE_CHANNEL_IDS) {
    if (occupantsForChannel(channelId).length === 0) continue;
    const serverId = channelId.split('-')[0];
    if (serverId) out[serverId] = true;
  }
  if (joinedServerId) out[joinedServerId] = true;
  return out;
}

/** Sparse demo levels so rail glyphs (M / @ / −) show without setup. */
export const DEMO_NOTIF_LEVELS: Record<string, ServerNotificationLevel> = {
  s5: 'all',
  s6: 'mentions_direct',
  s2: 'none',
};

export type NotifRailGlyph = 'M' | '@' | '−';

export function notifGlyphForLevel(
  level: ServerNotificationLevel | undefined,
): NotifRailGlyph | null {
  if (level === 'all' || level === 'all_messages') return 'M';
  if (level === 'mentions_direct') return '@';
  if (level === 'none') return '−';
  return null;
}

export function notifGlyphLabel(glyph: NotifRailGlyph): string {
  if (glyph === 'M') return 'All messages';
  if (glyph === '@') return 'Direct mentions only';
  return 'Notifications muted';
}

export function notifGlyphClass(glyph: NotifRailGlyph): string {
  if (glyph === 'M') return 'is-all';
  if (glyph === '@') return 'is-mentions';
  return 'is-muted';
}

export function pingBubbleLabel(bubble: ServerPingBubble): string {
  const noun =
    bubble.kind === 'personal'
      ? 'direct mention'
      : bubble.kind === 'role'
        ? 'role mention'
        : 'broadcast mention';
  return `${bubble.count} ${noun}${bubble.count === 1 ? '' : 's'}`;
}
