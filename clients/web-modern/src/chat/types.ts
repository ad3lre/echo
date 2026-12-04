import type { PresenceStatus } from '../avatars';
import type { MessageReaction } from './reactions/types';

export type { MessageReaction };

export type ChatMember = {
  id: string;
  name: string;
  email: string;
  status: PresenceStatus;
  role?: string;
  /** Live guild role ids (from role-ui-bootstrap assignments). */
  roleIds?: string[];
  /** Optional real profile image (Echo seed PFPs). */
  avatarSrc?: string;
  /** Discord shadow / import-only identity. */
  isDiscordShadow?: boolean;
  /** @deprecated Prefer isDiscordShadow */
  authorIsDiscordShadow?: boolean;
  /** Linked Discord account (migration / settings chrome). */
  discordLinked?: boolean;
};

export type ChatAttachmentKind =
  | 'image'
  | 'gif'
  | 'video'
  | 'audio'
  | 'document';

/** Echo-parity attachment payload for message media. */
export type ChatAttachment = {
  id: string;
  url: string;
  kind: ChatAttachmentKind;
  filename?: string;
  mimeType?: string;
  fileSize?: number;
  spoiler?: boolean;
  width?: number;
  height?: number;
};

/** Discord-style link unfurl / rich embed shown under message text. */
export type ChatLinkEmbed = {
  id: string;
  url: string;
  /** Site / provider label (e.g. “Figma”, “GitHub”). */
  siteName?: string;
  title?: string;
  description?: string;
  /** Small square thumb (right side). */
  thumbnailUrl?: string;
  /** Large preview image below the copy. */
  imageUrl?: string;
  /** Left accent bar. */
  color?: string;
  /** Override favicon; defaults to Google s2 for the URL host. */
  faviconUrl?: string;
};

export type PollOption = {
  id: string;
  text: string;
  emoji?: string;
  votes: number;
  voterIds: string[];
};

export type PollData = {
  question: string;
  options: PollOption[];
  endsAt?: string;
  anonymous?: boolean;
};

export type ForwardedFrom = {
  messageId: string;
  channelId: string;
  channelName: string;
  authorId: string;
  authorName: string;
  contentPreview: string;
};

/** Soft in-message jump chip — scroll + flash a target message. */
export type ChatJumpEmbed = {
  id: string;
  targetMessageId: string;
  label?: string;
  preview?: string;
  authorName?: string;
};

export type ChatMessage = {
  id: string;
  authorId: string;
  text: string;
  /** Display clock (`9:12 AM`) — derived from `timestamp` when present. */
  time: string;
  /** Display day bucket (`Today`) — derived from `timestamp` when present. */
  day: string;
  /** ISO-8601 source time for ordering / grouping (seed import). */
  timestamp?: string;
  edited?: boolean;
  replyToId?: string;
  attachments?: ChatAttachment[];
  embeds?: ChatLinkEmbed[];
  /** Soft jump chips (demo message-to-message links). */
  jumpEmbeds?: ChatJumpEmbed[];
  reactions?: MessageReaction[];
  poll?: PollData;
  forwardedFrom?: ForwardedFrom;
  /** Soft Discord-bridge badge — message mirrored from Discord. */
  discordSynced?: boolean;
  /** Author is a Discord shadow / import-only identity. */
  authorIsDiscordShadow?: boolean;
  /** Centered system row (DM call log, etc.). */
  system?: boolean;
  systemKind?: 'call';
};

export type ComposerMode =
  | { kind: 'compose' }
  | { kind: 'reply'; messageId: string }
  | { kind: 'edit'; messageId: string };

export type PendingAttachment = {
  id: string;
  /** Present for local file picks; omitted for catalog / remote media. */
  file?: File;
  kind: ChatAttachmentKind;
  previewUrl: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  /** Seeded / remote URL — do not revokeObjectURL. */
  remote?: boolean;
};
