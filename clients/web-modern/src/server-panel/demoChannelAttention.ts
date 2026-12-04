/**
 * Demo channel-list attention — Echo-ish unread / mention chrome.
 *
 * Text: soft unread hint + optional mention tag.
 * Voice / forum: mention (ping) only — never plain unread.
 */

export type ChannelAttention = {
  /** Plain unread activity (text channels only in the UI). */
  unread?: boolean;
  /** Mention / role ping count. */
  mentions?: number;
};

/** Sparse — not every channel. Keys are channel ids. */
export const DEMO_CHANNEL_ATTENTION: Record<string, ChannelAttention> = {
  /* Atlas */
  's1-trailheads': { unread: true },
  's1-cartography': { unread: true, mentions: 2 },
  's1-peaks': { unread: true },
  's1-v-summit': { mentions: 1 },
  's1-forum-ideas': { mentions: 1 },

  /* Harbor */
  's2-docks': { unread: true, mentions: 1 },
  's2-beacons': { unread: true },
  's2-v-pier': { mentions: 1 },
  's2-forum-shipping': { mentions: 3 },

  /* Nova */
  's3-product': { unread: true },
  's3-sparks': { unread: true, mentions: 1 },
  's3-forum-bets': { mentions: 1 },

  /* Drift */
  's4-sketchbook': { unread: true },

  /* Echo (Official) — chat + vc side-chat pings */
  's5-chat': { unread: true, mentions: 2 },
  's5-announcements': { unread: true },
  's5-v-vc': { mentions: 1 },
  's5-forum-bugs': { mentions: 4 },
};

export function attentionForChannel(
  channelId: string,
  map: Record<string, ChannelAttention> = DEMO_CHANNEL_ATTENTION,
): ChannelAttention | undefined {
  return map[channelId];
}
