/**
 * Discord export bundle shape (EXPORT_CONTRACT.md) — pure parse helpers.
 * File I/O lives in `scripts/import-discord-export.mts`.
 */

export type DiscordRawChannel = {
  id?: string | number;
  name?: string;
  type?: number | string;
  parent_id?: string | null;
  parentId?: string | null;
  position?: number;
  rawPosition?: number;
  rate_limit_per_user?: number;
  user_limit?: number;
  bitrate?: number;
  nsfw?: boolean;
  available_tags?: unknown;
  availableTags?: unknown;
  topic?: string;
  messages?: unknown;
};

export type DiscordRawForumPost = {
  id?: string | number;
  name?: string;
  parent_id?: string | null;
  parentId?: string | null;
  ownerId?: string | number;
  locked?: boolean;
  pinned?: boolean;
  archived?: boolean;
  messageCount?: number;
  message_count?: number;
  appliedTags?: string[];
  applied_tags?: string[];
  createdTimestamp?: number;
  archiveTimestamp?: number;
  thread_metadata?: Record<string, unknown>;
  threadMetadata?: Record<string, unknown>;
};

export type DiscordRawRole = {
  id?: string | number;
  name?: string;
  color?: number;
  hoist?: boolean;
  position?: number;
  managed?: boolean;
  permissions?: string | number;
};

export type DiscordRawMemberLine = {
  nick?: string | null;
  roles?: Array<string | number>;
  user?: {
    id?: string | number;
    username?: string;
    global_name?: string | null;
    globalName?: string | null;
    bot?: boolean;
    avatar?: string | null;
  };
};

export type DiscordRawOverwrite = {
  channelId?: string;
  channel_id?: string;
  id?: string | number;
  type?: number | string;
  allow?: string | number;
  deny?: string | number;
};

export type DiscordExportBundle = {
  dir: string;
  guild: Record<string, unknown>;
  roles: DiscordRawRole[];
  channels: DiscordRawChannel[];
  members: DiscordRawMemberLine[];
  overwrites: DiscordRawOverwrite[];
  forumPosts: DiscordRawForumPost[];
  manifest: Record<string, unknown>;
  guildIconPath?: string;
};

export type DiscordBundleFiles = {
  dir: string;
  guild: Record<string, unknown>;
  roles: DiscordRawRole[];
  channels: DiscordRawChannel[];
  membersJsonl: string;
  overwritesJsonl: string;
  forumPosts?: DiscordRawForumPost[];
  manifest: Record<string, unknown>;
  guildIconPath?: string;
};

function parseJsonl<T>(text: string): T[] {
  const out: T[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    out.push(JSON.parse(trimmed) as T);
  }
  return out;
}

/** Assemble a bundle from already-read files (no Node fs). */
export function assembleDiscordBundle(
  files: DiscordBundleFiles,
): DiscordExportBundle {
  const completeness = files.manifest.completeness as
    | { echoCoreOk?: boolean }
    | undefined;
  if (completeness && completeness.echoCoreOk === false) {
    throw new Error(
      `Discord export completeness.echoCoreOk is false: ${files.dir}`,
    );
  }
  return {
    dir: files.dir,
    guild: files.guild,
    roles: files.roles,
    channels: files.channels,
    members: parseJsonl(files.membersJsonl),
    overwrites: parseJsonl(files.overwritesJsonl),
    forumPosts: files.forumPosts ?? [],
    manifest: files.manifest,
    guildIconPath: files.guildIconPath,
  };
}
