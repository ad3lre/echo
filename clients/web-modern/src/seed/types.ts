/**
 * Echo mock seed snapshot — static import artifact shape.
 * Can be authored as TS, loaded from JSON, or built from a Discord export bundle.
 */
import type {
  ChatAttachment,
  ChatLinkEmbed,
  ChatMember,
  MessageReaction,
} from '../chat/types';
import type { ChannelDirectoryEntry } from '../channel-icons/channelDirectory';
import type { PresenceStatus } from '../avatars';

/** One message in a seed channel — stable id + ISO time. */
export type SeedMessage = {
  id: string;
  authorId: string;
  text: string;
  /** ISO-8601 timestamp (source of truth for ordering / grouping). */
  timestamp: string;
  replyToId?: string;
  edited?: boolean;
  attachments?: ChatAttachment[];
  reactions?: MessageReaction[];
  /** Optional precomputed embeds; otherwise resolved from text at hydrate. */
  embeds?: ChatLinkEmbed[];
};

export type SeedPermissionOverwrite = {
  targetType: 'role' | 'member' | 'everyone';
  targetId?: string;
  /** Discord allow bitfield as decimal string (optional). */
  allow?: string;
  /** Discord deny bitfield as decimal string (optional). */
  deny?: string;
};

export type SeedCategory = {
  id: string;
  discordId?: string;
  name: string;
  position: number;
  overwrites?: SeedPermissionOverwrite[];
};

export type SeedRole = {
  id: string;
  discordId?: string;
  name: string;
  /** CSS hex color, e.g. #ed4245. */
  color?: string;
  hoist?: boolean;
  position: number;
  managed?: boolean;
  permissions?: string[];
};

export type SeedChannel = {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'forum';
  /** Discord snowflake when imported. */
  discordId?: string;
  categoryId?: string | null;
  position?: number;
  /** Stage channels map to voice + sofa iconKey. */
  kind?: 'text' | 'voice' | 'stage' | 'forum';
  iconKey?: string;
  topic?: string;
  welcome?: string;
  slowmodeSeconds?: number;
  nsfw?: boolean;
  userLimit?: number;
  bitrateBps?: number;
  forumAvailableTags?: Array<{
    id: string;
    name: string;
    emoji?: string;
    moderated?: boolean;
  }>;
  overwrites?: SeedPermissionOverwrite[];
  messages: SeedMessage[];
};

export type SeedForumPost = {
  id: string;
  discordId?: string;
  forumChannelId: string;
  title: string;
  preview?: string;
  authorId?: string;
  createdAt?: string;
  lastActivityAt?: string;
  pinned?: boolean;
  locked?: boolean;
  archived?: boolean;
  messageCount?: number;
  appliedTagIds?: string[];
  messages?: SeedMessage[];
};

export type SeedMember = {
  id: string;
  name: string;
  email: string;
  status: PresenceStatus;
  /** Display / hoist hint (legacy). */
  role?: string;
  /** Imported Discord → seed role ids. */
  roleIds?: string[];
  discordUserId?: string;
  avatarSrc?: string;
};

export type SeedGuildMeta = {
  discordGuildId?: string;
  description?: string;
  iconSrc?: string;
  bannerSrc?: string;
};

export type SeedSnapshot = {
  /** Schema version — 1 curated, 2 Discord-import shaped. */
  version: 1 | 2;
  serverId: string;
  serverName: string;
  guild?: SeedGuildMeta;
  roles?: SeedRole[];
  categories?: SeedCategory[];
  members: SeedMember[];
  channels: SeedChannel[];
  forumPosts?: SeedForumPost[];
  /** Voice side-chat histories keyed by voice channel id. */
  voiceSideChats?: Record<string, SeedMessage[]>;
  /** Extra channel names for mention chips (beyond `channels`). */
  mentionChannelNames?: string[];
  importWarnings?: string[];
  idMaps?: {
    discordRoleToSeed?: Record<string, string>;
    discordChannelToSeed?: Record<string, string>;
    discordCategoryToSeed?: Record<string, string>;
    discordUserToSeed?: Record<string, string>;
  };
};

export type HydratedSeed = {
  members: ChatMember[];
  /** channelId → messages */
  messagesByChannelId: Record<string, import('../chat/types').ChatMessage[]>;
  /** normalized channel name key → channelId */
  channelIdByKey: Record<string, string>;
  topics: Record<string, string>;
  welcomes: Record<string, string>;
  voiceWelcomes: Record<string, string>;
  directory: ChannelDirectoryEntry[];
  roles: SeedRole[];
  categories: SeedCategory[];
  forumPosts: SeedForumPost[];
  guild?: SeedGuildMeta;
  memberRoleIds: Record<string, string[]>;
};
