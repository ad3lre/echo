import type { PresenceStatus } from '../avatars';

export type UtilityNavId = 'home' | 'events' | 'rules';

export type TextChannel = {
  id: string;
  name: string;
  /** Echo iconKey: `emoji:…`, curated key, or catalog filename e.g. `sparkle.svg`. */
  iconKey?: string;
};

export type ForumChannel = {
  id: string;
  name: string;
  iconKey?: string;
};

export type VoiceChannel = {
  id: string;
  name: string;
  iconKey?: string;
};

/** Optional server-specific category layout (Echo-style Info / General / …). */
export type ChannelCategoryGroup = {
  id: string;
  title: string;
  textChannels?: TextChannel[];
  forumChannels?: ForumChannel[];
  voiceChannels?: VoiceChannel[];
};

/** DM row shaped like leo-bots Messages `PersonRow`. */
export type DmPreview = {
  id: string;
  name: string;
  email: string;
  snippet: string;
  time: string;
  status?: PresenceStatus;
  avatarSrc?: string;
};

export type ServerPanelModel = {
  id: string;
  name: string;
  subtitle: string;
  bannerSrc?: string;
  /** Circular server mark used in Server Guide / about card. */
  iconSrc?: string;
  textChannels: TextChannel[];
  forumChannels?: ForumChannel[];
  voiceChannels: VoiceChannel[];
  /** When set, panel renders these instead of the default Text/Voice buckets. */
  channelCategories?: ChannelCategoryGroup[];
  dms: DmPreview[];
  self: {
    name: string;
    email: string;
  };
};

/** Toggle which composed sections render — omit/false to hide without deleting components. */
export type ServerPanelSections = {
  banner?: boolean;
  header?: boolean;
  search?: boolean;
  utilityNav?: boolean;
  textChannels?: boolean;
  voiceChannels?: boolean;
  directMessages?: boolean;
  footer?: boolean;
};

export type ChannelCategoryKind = 'text' | 'voice' | 'dms';

export const DEFAULT_SERVER_PANEL_SECTIONS: Required<ServerPanelSections> = {
  banner: true,
  header: true,
  search: false,
  utilityNav: true,
  textChannels: true,
  voiceChannels: true,
  directMessages: false,
  footer: false,
};
