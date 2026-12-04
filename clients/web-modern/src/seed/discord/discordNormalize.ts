/**
 * Pure Discord-export normalizers mirrored from Echo's discordImport.ts
 * (no DB — mock import only).
 */
import type {
  DiscordRawChannel,
  DiscordRawForumPost,
  DiscordRawOverwrite,
  DiscordRawRole,
} from './loadDiscordBundle';

export type ChannelKindKey =
  | 'category'
  | 'text'
  | 'voice'
  | 'stage'
  | 'forum'
  | 'unsupported';

export type NormalizedCategory = {
  discordId: string;
  name: string;
  position: number;
};

export type NormalizedChannel = {
  discordId: string;
  kind: 'text' | 'voice' | 'stage' | 'forum' | 'unsupported';
  name: string;
  parentDiscordId: string | null;
  position: number;
  iconKey?: string;
  topic?: string;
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
};

export type NormalizedForumPost = {
  discordId: string;
  parentDiscordId: string;
  title: string;
  ownerDiscordId?: string;
  locked: boolean;
  pinned: boolean;
  archived: boolean;
  messageCount: number;
  appliedTagIds: string[];
  createdAt?: string;
  lastActivityAt?: string;
};

export type NormalizedOverwrite = {
  channelDiscordId: string;
  targetType: 'role' | 'member' | 'everyone';
  targetDiscordId: string;
  allow: string;
  deny: string;
};

export function normalizeDiscordParentId(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim();
  if (s === '' || s === '0') return null;
  return s;
}

export function channelTypeKey(raw: unknown): ChannelKindKey {
  const type =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && /^\d+$/.test(raw)
        ? Number(raw)
        : null;
  if (type === 4) return 'category';
  if (
    type === 0 ||
    type === 5 ||
    type === 10 ||
    type === 11 ||
    type === 12 ||
    type === 16
  )
    return 'text';
  if (type === 2) return 'voice';
  if (type === 13) return 'stage';
  if (type === 15) return 'forum';
  return 'unsupported';
}

function safePosition(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0)
    return Math.floor(raw);
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim()))
    return Number(raw.trim());
  return fallback;
}

function normalizeForumTags(
  raw: unknown,
): NormalizedChannel['forumAvailableTags'] {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out: NonNullable<NormalizedChannel['forumAvailableTags']> = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const o = entry as Record<string, unknown>;
    const id = typeof o.id === 'string' ? o.id.trim() : '';
    const name = typeof o.name === 'string' ? o.name.trim() : '';
    if (!id || !name) continue;
    const emoji =
      typeof o.emoji_name === 'string'
        ? o.emoji_name.trim()
        : typeof o.emojiName === 'string'
          ? o.emojiName.trim()
          : '';
    out.push({
      id,
      name,
      ...(emoji ? { emoji } : {}),
      ...(o.moderated === true ? { moderated: true } : {}),
    });
  }
  return out.length ? out : undefined;
}

export function normalizeDiscordCategories(
  channels: DiscordRawChannel[],
): NormalizedCategory[] {
  return channels
    .map((channel, index) => ({ channel, index }))
    .filter(({ channel }) => channelTypeKey(channel.type) === 'category')
    .map(({ channel, index }) => ({
      discordId: channel.id != null ? String(channel.id).trim() : '',
      name:
        typeof channel.name === 'string' && channel.name.trim()
          ? channel.name.trim()
          : 'Imported Category',
      position: safePosition(channel.position ?? channel.rawPosition, index),
    }))
    .filter((c) => !!c.discordId)
    .sort(
      (a, b) =>
        a.position - b.position ||
        a.name.localeCompare(b.name) ||
        a.discordId.localeCompare(b.discordId),
    );
}

export function normalizeDiscordChannels(
  channels: DiscordRawChannel[],
): NormalizedChannel[] {
  return channels
    .map((channel, index) => ({ channel, index }))
    .filter(({ channel }) => channelTypeKey(channel.type) !== 'category')
    .map(({ channel, index }) => {
      const typeKey = channelTypeKey(channel.type);
      const kind: NormalizedChannel['kind'] =
        typeKey === 'voice'
          ? 'voice'
          : typeKey === 'stage'
            ? 'stage'
            : typeKey === 'forum'
              ? 'forum'
              : typeKey === 'text'
                ? 'text'
                : 'unsupported';
      const normalized: NormalizedChannel = {
        discordId: channel.id != null ? String(channel.id).trim() : '',
        kind,
        name:
          typeof channel.name === 'string' && channel.name.trim()
            ? channel.name.trim()
            : 'imported-channel',
        parentDiscordId: normalizeDiscordParentId(
          channel.parent_id ?? channel.parentId,
        ),
        position: safePosition(channel.position ?? channel.rawPosition, index),
      };
      if (typeKey === 'stage') normalized.iconKey = 'sofa';
      if (typeof channel.topic === 'string' && channel.topic.trim()) {
        normalized.topic = channel.topic.trim();
      }
      if (typeof channel.rate_limit_per_user === 'number') {
        normalized.slowmodeSeconds = Math.max(
          0,
          Math.floor(channel.rate_limit_per_user),
        );
      }
      if (typeof channel.user_limit === 'number') {
        normalized.userLimit = Math.max(0, Math.floor(channel.user_limit));
      }
      if (typeof channel.bitrate === 'number') {
        normalized.bitrateBps = Math.max(8_000, Math.floor(channel.bitrate));
      }
      if (typeof channel.nsfw === 'boolean') normalized.nsfw = channel.nsfw;
      if (typeKey === 'forum') {
        const tags = normalizeForumTags(
          channel.available_tags ?? channel.availableTags,
        );
        if (tags) normalized.forumAvailableTags = tags;
      }
      return normalized;
    })
    .filter((c) => !!c.discordId && c.kind !== 'unsupported')
    .sort((a, b) => {
      const aParent = a.parentDiscordId ?? '';
      const bParent = b.parentDiscordId ?? '';
      return (
        aParent.localeCompare(bParent) ||
        a.position - b.position ||
        a.name.localeCompare(b.name) ||
        a.discordId.localeCompare(b.discordId)
      );
    });
}

/** Top-level sidebar order: categories + root channels interleaved by position. */
export function buildDiscordTopLevelSidebarOrder(
  channels: DiscordRawChannel[],
): Map<string, number> {
  type Row = { discordId: string; discordPos: number; fileOrder: number };
  const rows: Row[] = [];
  for (let fileOrder = 0; fileOrder < channels.length; fileOrder++) {
    const channel = channels[fileOrder]!;
    const tk = channelTypeKey(channel.type);
    const id = channel.id != null ? String(channel.id).trim() : '';
    if (!id) continue;
    const parent = normalizeDiscordParentId(
      channel.parent_id ?? channel.parentId,
    );
    if (tk === 'category') {
      rows.push({
        discordId: id,
        discordPos: safePosition(
          channel.position ?? channel.rawPosition,
          fileOrder,
        ),
        fileOrder,
      });
      continue;
    }
    if (
      (tk === 'text' || tk === 'voice' || tk === 'stage' || tk === 'forum') &&
      !parent
    ) {
      rows.push({
        discordId: id,
        discordPos: safePosition(
          channel.position ?? channel.rawPosition,
          fileOrder,
        ),
        fileOrder,
      });
    }
  }
  rows.sort(
    (a, b) =>
      a.discordPos - b.discordPos ||
      a.fileOrder - b.fileOrder ||
      a.discordId.localeCompare(b.discordId),
  );
  const map = new Map<string, number>();
  rows.forEach((row, i) => map.set(row.discordId, i));
  return map;
}

export function buildChannelDiscordIdToCategoryId(
  normalizedChannels: NormalizedChannel[],
  categoryDiscordIds: Set<string>,
): Map<string, string | null> {
  const idToParent = new Map<string, string | null>();
  for (const ch of normalizedChannels) {
    idToParent.set(ch.discordId, ch.parentDiscordId);
  }
  const result = new Map<string, string | null>();
  for (const ch of normalizedChannels) {
    let p: string | null = ch.parentDiscordId;
    const seen = new Set<string>();
    let resolved: string | null = null;
    while (p) {
      if (categoryDiscordIds.has(p)) {
        resolved = p;
        break;
      }
      if (seen.has(p)) break;
      seen.add(p);
      p = idToParent.get(p) ?? null;
    }
    result.set(ch.discordId, resolved);
  }
  return result;
}

function isoFromMs(ms: number | undefined): string | undefined {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return undefined;
  return new Date(ms).toISOString();
}

export function normalizeDiscordForumPosts(
  posts: DiscordRawForumPost[],
): NormalizedForumPost[] {
  const out: NormalizedForumPost[] = [];
  for (const post of posts) {
    const id = post.id != null ? String(post.id).trim() : '';
    if (!id) continue;
    const parent = normalizeDiscordParentId(post.parent_id ?? post.parentId);
    if (!parent) continue;
    const title =
      typeof post.name === 'string' && post.name.trim()
        ? post.name.trim()
        : 'Imported Post';
    const appliedRaw = post.applied_tags ?? post.appliedTags;
    const appliedTagIds = Array.isArray(appliedRaw)
      ? appliedRaw
          .filter((x): x is string => typeof x === 'string')
          .map((x) => x.trim())
          .filter(Boolean)
      : [];
    const createdAt = isoFromMs(post.createdTimestamp);
    const archiveAt = isoFromMs(post.archiveTimestamp);
    out.push({
      discordId: id,
      parentDiscordId: parent,
      title,
      ownerDiscordId:
        post.ownerId != null ? String(post.ownerId).trim() : undefined,
      locked: post.locked === true,
      pinned: post.pinned === true,
      archived: post.archived === true,
      messageCount:
        typeof post.messageCount === 'number'
          ? post.messageCount
          : typeof post.message_count === 'number'
            ? post.message_count
            : 0,
      appliedTagIds,
      createdAt,
      lastActivityAt: archiveAt ?? createdAt,
    });
  }
  return out;
}

export function overwriteTargetType(raw: unknown): 'role' | 'member' | null {
  if (raw === 0 || raw === '0' || raw === 'role') return 'role';
  if (raw === 1 || raw === '1' || raw === 'member') return 'member';
  return null;
}

export function normalizeDiscordOverwrites(
  rows: DiscordRawOverwrite[],
  guildDiscordId: string | undefined,
): NormalizedOverwrite[] {
  const out: NormalizedOverwrite[] = [];
  for (const row of rows) {
    const channelDiscordId = String(
      row.channelId ?? row.channel_id ?? '',
    ).trim();
    const targetDiscordId = row.id != null ? String(row.id).trim() : '';
    if (!channelDiscordId || !targetDiscordId) continue;
    const mapped = overwriteTargetType(row.type);
    if (!mapped) continue;
    const targetType: NormalizedOverwrite['targetType'] =
      guildDiscordId && targetDiscordId === guildDiscordId
        ? 'everyone'
        : mapped;
    out.push({
      channelDiscordId,
      targetType,
      targetDiscordId,
      allow: String(row.allow ?? '0'),
      deny: String(row.deny ?? '0'),
    });
  }
  return out;
}

export function discordColorToHex(
  color: number | undefined,
): string | undefined {
  if (typeof color !== 'number' || !Number.isFinite(color) || color <= 0)
    return undefined;
  return `#${color.toString(16).padStart(6, '0')}`;
}

export function sortDiscordRoles(roles: DiscordRawRole[]): DiscordRawRole[] {
  return [...roles].sort((a, b) => {
    const pa = typeof a.position === 'number' ? a.position : 0;
    const pb = typeof b.position === 'number' ? b.position : 0;
    // Discord: higher position = higher in hierarchy
    return pb - pa || String(a.id).localeCompare(String(b.id));
  });
}
