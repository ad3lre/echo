/**
 * Channel icon keys for Echo Official + Discord import.
 * Official keys come from live `echo_channels.icon_key` on server vanity `echo`.
 */
import {
  getChannelIconKeyForEdit,
  type ChannelKindForIcon,
} from '../../channel-icons/channelIcons';

/**
 * Exact `icon_key` values from Official Echo (Postgres, vanity `echo`).
 * Matched by normalized channel name (lowercase, spaces → `-`).
 */
export const OFFICIAL_ECHO_ICON_KEYS: Record<string, string> = {
  announcements: 'globe.svg',
  uptime: 'moon.svg',
  mission: 'ROCKET-LAUNCH-SKELETON.svg',
  chat: 'message',
  polls: 'MENU-BURGER-STYLISH.svg',
  vc: 'volume up.svg',
  stage: 'sofa.svg',
  'archived-chat': 'message-filled.svg',
  'archived chat': 'message-filled.svg',
  /** Paper skipped in modern — kept for reference. */
  paper: 'file.svg',
};

function normalizeNameKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-');
}

export function iconKeyForImportedChannel(
  name: string,
  kind: 'text' | 'voice' | 'stage' | 'forum',
  existing?: string,
): string | undefined {
  const key = normalizeNameKey(name);
  const official =
    OFFICIAL_ECHO_ICON_KEYS[key] ??
    OFFICIAL_ECHO_ICON_KEYS[name.trim().toLowerCase()];
  // Official Echo DB keys win over Discord-import defaults.
  if (official) return official;

  if (existing) {
    // Normalize legacy curated key from Discord stage import.
    if (existing === 'sofa') return 'sofa.svg';
    return existing;
  }

  if (kind === 'stage') return 'sofa.svg';

  const type: ChannelKindForIcon =
    kind === 'forum' ? 'forum' : kind === 'text' ? 'text' : 'voice';

  // Name-matched / type glyphs for the editor — but leave plain text defaults
  // empty so the shell can show the Lucide # instead of baking in "message".
  const inferred = getChannelIconKeyForEdit({ name, type });
  if (
    type === 'text' &&
    (inferred === 'message' ||
      inferred === 'hashtag' ||
      inferred === 'hashtag.svg')
  ) {
    return undefined;
  }
  return inferred;
}

/** Soft display title for Discord spacer categories named "-" etc. */
export function displayCategoryTitle(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '–') {
    return 'Community';
  }
  return trimmed;
}
