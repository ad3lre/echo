import { publicAsset } from '../media';

/**
 * Soft Discord-bridge chrome flags — display-only, no real bridge.
 * Demo surfaces light up on the Echo server (`s5`) and a few Harbor channels.
 */

export const DISCORD_BRIDGE_CHROME_ENABLED = true;

export type DiscordMirrorParticipant = {
  id: string;
  name: string;
  /** Discord-style tag shown muted under the name. */
  tag?: string;
  avatarSrc?: string;
  muted?: boolean;
};

function softPfp(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

/** Display-only Discord VC mirrors keyed by Echo voice channel id. */
const DISCORD_MIRROR_BY_CHANNEL: Record<string, DiscordMirrorParticipant[]> = {
  's5-v-vc': [
    {
      id: 'dc-mirror-nova',
      name: 'Nova',
      tag: 'nova#4412',
      avatarSrc: softPfp('mia'),
    },
    {
      id: 'dc-mirror-kit',
      name: 'Kit',
      tag: 'kit#8821',
      avatarSrc: softPfp('ken'),
      muted: true,
    },
    {
      id: 'dc-mirror-reed',
      name: 'Reed',
      tag: 'reed#0199',
      avatarSrc: softPfp('rio'),
    },
  ],
  's5-v-stage': [
    {
      id: 'dc-mirror-opal',
      name: 'Opal',
      tag: 'opal#2201',
      avatarSrc: softPfp('lea'),
      muted: true,
    },
  ],
};

/** Channels that show the soft Discord import / sync strip in chat. */
const IMPORT_WIDGET_CHANNEL_IDS = new Set([
  's5-chat',
  's5-announcements',
  's2-shipping',
]);

/** Channels that expose the read-only Discord sync settings tab. */
const SYNC_SETTINGS_SERVER_IDS = new Set(['s5', 's2']);

export function discordMirrorsForChannel(
  channelId: string,
): DiscordMirrorParticipant[] {
  if (!DISCORD_BRIDGE_CHROME_ENABLED) return [];
  return DISCORD_MIRROR_BY_CHANNEL[channelId] ?? [];
}

export function channelShowsDiscordImportWidget(channelId: string): boolean {
  return (
    DISCORD_BRIDGE_CHROME_ENABLED && IMPORT_WIDGET_CHANNEL_IDS.has(channelId)
  );
}

export function channelSettingsShowDiscordSync(serverId: string): boolean {
  return (
    DISCORD_BRIDGE_CHROME_ENABLED && SYNC_SETTINGS_SERVER_IDS.has(serverId)
  );
}

/** Demo sync status for channel settings (read-only). */
export function demoDiscordSyncInfo(channelId: string): {
  linked: boolean;
  remoteName: string;
  status: 'idle' | 'synced' | 'paused';
  lastSyncLabel: string;
  messageCount: number;
} {
  const mirrored = Boolean(DISCORD_MIRROR_BY_CHANNEL[channelId]);
  const importish = IMPORT_WIDGET_CHANNEL_IDS.has(channelId);
  if (!mirrored && !importish && !channelId.startsWith('s5-')) {
    return {
      linked: false,
      remoteName: '',
      status: 'idle',
      lastSyncLabel: 'Never',
      messageCount: 0,
    };
  }
  return {
    linked: true,
    remoteName: mirrored
      ? `#${channelId.includes('stage') ? 'stage' : 'general'}`
      : `#${channelId.replace(/^s\d+-/, '').replace(/^c-/, '') || 'chat'}`,
    status: mirrored ? 'synced' : importish ? 'synced' : 'paused',
    lastSyncLabel: mirrored ? 'Just now' : '12 minutes ago',
    messageCount: mirrored ? 0 : importish ? 184 : 42,
  };
}

/**
 * Soft heuristic: mark a subset of demo messages as Discord-synced for badge chrome.
 */
export function messageLooksDiscordSynced(
  channelId: string,
  messageId: string,
  authorId: string,
  index: number,
): boolean {
  if (!DISCORD_BRIDGE_CHROME_ENABLED) return false;
  if (channelId.startsWith('s5-')) {
    return (
      authorId === 'adel' ||
      authorId === 'danny' ||
      index % 4 === 0 ||
      messageId.includes('000')
    );
  }
  if (channelId.includes('shipping') || channelId.includes('bridge')) {
    return index % 3 === 0;
  }
  return false;
}
