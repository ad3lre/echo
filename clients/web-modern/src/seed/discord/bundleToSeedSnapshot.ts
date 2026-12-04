/**
 * Convert an Echo Discord export bundle → SeedSnapshot v2,
 * overlaying curated mock message history onto matching channel names.
 */
import type { ChatSeed } from '../../chat/demoChatSeeds';
import {
  ANNOUNCEMENTS,
  ARCHIVED_CHAT,
  CHAT_ECHO,
  ECHO_TOPICS,
  ECHO_VOICE_WELCOMES,
  ECHO_WELCOMES,
  MISSION,
  POLLS,
  UPTIME,
  VOICE_SIDE_ECHO,
  echoChannelKey,
} from '../../chat/echoServerSeed';
import type { MessageReaction } from '../../chat/types';
import { publicAsset } from '../../media';
import { displayTimeToIso, SEED_TODAY_ISO } from '../messageTime';
import type {
  SeedCategory,
  SeedChannel,
  SeedForumPost,
  SeedMember,
  SeedMessage,
  SeedPermissionOverwrite,
  SeedRole,
  SeedSnapshot,
} from '../types';
import {
  buildChannelDiscordIdToCategoryId,
  buildDiscordTopLevelSidebarOrder,
  discordColorToHex,
  normalizeDiscordCategories,
  normalizeDiscordChannels,
  normalizeDiscordForumPosts,
  normalizeDiscordOverwrites,
  sortDiscordRoles,
} from './discordNormalize';
import {
  displayCategoryTitle,
  iconKeyForImportedChannel,
  OFFICIAL_ECHO_ICON_KEYS,
} from './iconHeuristics';
import type { DiscordExportBundle } from './loadDiscordBundle';
import {
  curatedExtrasNotInExport,
  displayNameForDiscordMember,
  presenceForImport,
  seedIdForDiscordUser,
  softMemberById,
} from './memberAliases';

const CURATED_BY_KEY: Record<string, ChatSeed[]> = {
  announcements: ANNOUNCEMENTS,
  uptime: UPTIME,
  mission: MISSION,
  chat: CHAT_ECHO,
  polls: POLLS,
  'archived-chat': ARCHIVED_CHAT,
  'archived chat': ARCHIVED_CHAT,
};

const CURATED_REACTIONS: Record<string, Record<number, MessageReaction[]>> = {
  chat: {
    15: [
      {
        emoji: '😀',
        count: 3,
        userIds: ['adel', 'lucy', 'self'],
        firstReactionAt: '2026-01-14T01:20:00.000Z',
      },
    ],
    16: [
      {
        emoji: '🔥',
        count: 4,
        userIds: ['lucy', 'ixywas', 'cluster', 'self'],
        firstReactionAt: '2026-01-15T14:05:00.000Z',
      },
      {
        emoji: '❤️',
        count: 2,
        userIds: ['adel', 'julia'],
        firstReactionAt: '2026-01-15T14:06:00.000Z',
      },
    ],
  },
};

function stableMessageId(channelId: string, index: number): string {
  return `${channelId}__${String(index).padStart(4, '0')}`;
}

function seedsToMessages(
  channelId: string,
  seeds: ChatSeed[],
  reactionsByIndex?: Record<number, MessageReaction[]>,
): SeedMessage[] {
  const ids = seeds.map((_, index) => stableMessageId(channelId, index));
  return seeds.map((seed, index) => {
    const replyToId =
      seed.replyToIndex !== undefined ? ids[seed.replyToIndex] : undefined;
    const reactions = reactionsByIndex?.[index];
    return {
      id: ids[index]!,
      authorId: seed.authorId,
      text: seed.text,
      timestamp: displayTimeToIso(seed.time, seed.day, SEED_TODAY_ISO),
      ...(replyToId ? { replyToId } : {}),
      ...(reactions?.length ? { reactions } : {}),
    };
  });
}

function topicFor(name: string): string | undefined {
  return ECHO_TOPICS[name] ?? ECHO_TOPICS[echoChannelKey(name)];
}

function welcomeFor(name: string, voice = false): string | undefined {
  if (voice) {
    return (
      ECHO_VOICE_WELCOMES[name] ?? ECHO_VOICE_WELCOMES[echoChannelKey(name)]
    );
  }
  return ECHO_WELCOMES[name] ?? ECHO_WELCOMES[echoChannelKey(name)];
}

function seedChannelId(
  kind: 'text' | 'voice' | 'stage' | 'forum',
  name: string,
  discordId: string,
): string {
  const key = echoChannelKey(name) || discordId.slice(-6);
  if (kind === 'voice' || kind === 'stage') return `s5-v-${key}`;
  if (kind === 'forum') return `s5-forum-${key}`;
  return `s5-${key}`;
}

function seedCategoryId(discordId: string, name: string): string {
  const key = echoChannelKey(displayCategoryTitle(name)) || discordId.slice(-6);
  return `s5-cat-${key}`;
}

export type BundleToSeedOptions = {
  serverId?: string;
  /** Public URL for guild icon after copy into /public. */
  guildIconPublicSrc?: string;
  /** Keep curated soft members missing from the export (message authors). */
  keepCuratedExtras?: boolean;
  /** Attach curated message histories by channel name. */
  mergeCuratedMessages?: boolean;
};

/** Build SeedSnapshot v2 from a loaded Discord export bundle. */
export function discordBundleToSeedSnapshot(
  bundle: DiscordExportBundle,
  options: BundleToSeedOptions = {},
): SeedSnapshot {
  const serverId = options.serverId ?? 's5';
  const keepCurated = options.keepCuratedExtras !== false;
  const mergeMessages = options.mergeCuratedMessages !== false;
  const warnings: string[] = [];

  const guildDiscordId =
    bundle.guild.id != null ? String(bundle.guild.id) : undefined;
  const guildName =
    typeof bundle.guild.name === 'string' && bundle.guild.name.trim()
      ? bundle.guild.name.trim().replace(/\s*\|\s*/g, ' — ')
      : 'Echo';

  const categoriesNorm = normalizeDiscordCategories(bundle.channels);
  const channelsNorm = normalizeDiscordChannels(bundle.channels);
  const categoryDiscordIds = new Set(categoriesNorm.map((c) => c.discordId));
  const channelToCategory = buildChannelDiscordIdToCategoryId(
    channelsNorm,
    categoryDiscordIds,
  );
  const topOrder = buildDiscordTopLevelSidebarOrder(bundle.channels);
  const forumPostsNorm = normalizeDiscordForumPosts(bundle.forumPosts);
  const overwritesNorm = normalizeDiscordOverwrites(
    bundle.overwrites,
    guildDiscordId,
  );

  // ——— Roles ———
  const rolesSorted = sortDiscordRoles(bundle.roles).filter((r) => {
    const name = typeof r.name === 'string' ? r.name : '';
    if (name === '@everyone') return false;
    return true;
  });
  const discordRoleToSeed: Record<string, string> = {};
  const roles: SeedRole[] = rolesSorted.map((role, index) => {
    const discordId = String(role.id);
    const name =
      typeof role.name === 'string' && role.name.trim()
        ? role.name.trim()
        : `role-${index}`;
    const id = `s5-role-${echoChannelKey(name) || discordId.slice(-6)}`;
    discordRoleToSeed[discordId] = id;
    return {
      id,
      discordId,
      name,
      color: discordColorToHex(
        typeof role.color === 'number' ? role.color : undefined,
      ),
      hoist: role.hoist === true && !role.managed,
      position: index,
      managed: role.managed === true,
      permissions: [],
    };
  });

  // ——— Members ———
  const discordUserToSeed: Record<string, string> = {};
  const members: SeedMember[] = [];
  const importedIds = new Set<string>();

  bundle.members.forEach((row, index) => {
    const user = row.user;
    if (!user?.id) return;
    const discordUserId = String(user.id);
    const username = typeof user.username === 'string' ? user.username : '';
    const isBot = user.bot === true;
    const id = seedIdForDiscordUser({ discordUserId, username });
    discordUserToSeed[discordUserId] = id;
    importedIds.add(id);

    const soft = softMemberById(id);
    const displayName = soft
      ? soft.name
      : displayNameForDiscordMember({
          nick: row.nick,
          username,
          globalName: user.globalName ?? user.global_name,
        });

    const roleIds = (row.roles ?? [])
      .map((rid) => discordRoleToSeed[String(rid)])
      .filter((x): x is string => !!x);

    // Prefer highest (lowest position index) role name for display hint.
    const topRole = roleIds
      .map((rid) => roles.find((r) => r.id === rid))
      .filter(Boolean)
      .sort((a, b) => (a!.position ?? 0) - (b!.position ?? 0))[0];

    const avatarHash =
      typeof user.avatar === 'string' && user.avatar.trim()
        ? user.avatar.trim()
        : null;
    const mirroredAvatar = publicAsset(`seed/avatars/${discordUserId}.webp`);
    members.push({
      id,
      name: displayName,
      email: soft?.email ?? (username.toLowerCase() || id),
      status: soft?.status ?? presenceForImport(index, isBot),
      role: soft?.role ?? (isBot ? 'bot' : topRole?.name.toLowerCase()),
      roleIds,
      discordUserId,
      /* Prefer mirrored Discord seed face over soft mascot placeholders. */
      avatarSrc: avatarHash ? mirroredAvatar : soft?.avatarSrc,
    });
  });

  // Ensure self is present as first member.
  if (!importedIds.has('self')) {
    const self = softMemberById('self');
    if (self) {
      members.unshift({
        id: self.id,
        name: self.name,
        email: self.email,
        status: self.status,
        role: self.role,
        roleIds: [],
        avatarSrc: publicAsset('profile-self.jpg'),
      });
      importedIds.add('self');
    }
  }

  if (keepCurated) {
    for (const extra of curatedExtrasNotInExport(importedIds)) {
      members.push({
        id: extra.id,
        name: extra.name,
        email: extra.email,
        status: extra.status,
        role: extra.role,
        roleIds: [],
        avatarSrc: extra.avatarSrc,
      });
      importedIds.add(extra.id);
    }
  }

  // ——— Categories ———
  const discordCategoryToSeed: Record<string, string> = {};
  const categories: SeedCategory[] = categoriesNorm.map((cat) => {
    const id = seedCategoryId(cat.discordId, cat.name);
    discordCategoryToSeed[cat.discordId] = id;
    const ows = overwritesNorm
      .filter((o) => o.channelDiscordId === cat.discordId)
      .map(mapOverwrite);
    return {
      id,
      discordId: cat.discordId,
      name: displayCategoryTitle(cat.name),
      position: topOrder.get(cat.discordId) ?? cat.position,
      ...(ows.length ? { overwrites: ows } : {}),
    };
  });

  // ——— Channels ———
  const discordChannelToSeed: Record<string, string> = {};
  const channels: SeedChannel[] = [];

  for (const ch of channelsNorm) {
    if (ch.kind === 'unsupported') continue;
    const kind = ch.kind;
    const seedType: SeedChannel['type'] =
      kind === 'forum'
        ? 'forum'
        : kind === 'voice' || kind === 'stage'
          ? 'voice'
          : 'text';
    const id = seedChannelId(kind, ch.name, ch.discordId);
    discordChannelToSeed[ch.discordId] = id;

    const categoryDiscordId = channelToCategory.get(ch.discordId) ?? null;
    const categoryId = categoryDiscordId
      ? discordCategoryToSeed[categoryDiscordId]
      : null;

    const key = echoChannelKey(ch.name);
    const curated = mergeMessages
      ? (CURATED_BY_KEY[key] ?? CURATED_BY_KEY[ch.name])
      : undefined;
    const reactions = CURATED_REACTIONS[key];
    const messages = curated ? seedsToMessages(id, curated, reactions) : [];

    const ows = overwritesNorm
      .filter((o) => o.channelDiscordId === ch.discordId)
      .map(mapOverwrite);

    const position =
      categoryId == null
        ? (topOrder.get(ch.discordId) ?? ch.position)
        : ch.position;

    channels.push({
      id,
      name: ch.name,
      type: seedType,
      discordId: ch.discordId,
      categoryId: categoryId ?? null,
      position,
      kind,
      iconKey: iconKeyForImportedChannel(ch.name, kind, ch.iconKey),
      topic: ch.topic ?? topicFor(ch.name),
      welcome: welcomeFor(ch.name, seedType === 'voice'),
      ...(ch.slowmodeSeconds != null
        ? { slowmodeSeconds: ch.slowmodeSeconds }
        : {}),
      ...(ch.nsfw != null ? { nsfw: ch.nsfw } : {}),
      ...(ch.userLimit != null ? { userLimit: ch.userLimit } : {}),
      ...(ch.bitrateBps != null ? { bitrateBps: ch.bitrateBps } : {}),
      ...(ch.forumAvailableTags
        ? { forumAvailableTags: ch.forumAvailableTags }
        : {}),
      ...(ows.length ? { overwrites: ows } : {}),
      messages,
    });
  }

  // Curated-only channels missing from Discord (e.g. archived chat, Stage).
  if (
    mergeMessages &&
    !channels.some((c) => echoChannelKey(c.name) === 'archived-chat')
  ) {
    channels.push({
      id: 's5-archived-chat',
      name: 'archived chat',
      type: 'text',
      categoryId: null,
      position: 900,
      iconKey:
        OFFICIAL_ECHO_ICON_KEYS['archived-chat'] ??
        iconKeyForImportedChannel('archived chat', 'text'),
      topic: topicFor('archived chat'),
      welcome: welcomeFor('archived chat'),
      messages: seedsToMessages('s5-archived-chat', ARCHIVED_CHAT),
    });
    warnings.push(
      "Added curated channel 'archived chat' (not in Discord export).",
    );
  }
  if (
    mergeMessages &&
    !channels.some((c) => echoChannelKey(c.name) === 'stage')
  ) {
    channels.push({
      id: 's5-v-stage',
      name: 'Stage',
      type: 'voice',
      kind: 'stage',
      categoryId:
        discordCategoryToSeed[
          categoriesNorm.find((c) => c.name === 'vc')?.discordId ?? ''
        ] ?? null,
      position: 901,
      iconKey:
        OFFICIAL_ECHO_ICON_KEYS.stage ??
        iconKeyForImportedChannel('Stage', 'stage'),
      welcome: welcomeFor('Stage', true),
      messages: [],
    });
    warnings.push('Added curated Stage channel (not in Discord export).');
  }

  // ——— Forum posts ———
  const forumPosts: SeedForumPost[] = forumPostsNorm.map((post) => {
    const forumChannelId =
      discordChannelToSeed[post.parentDiscordId] ??
      `s5-forum-${post.parentDiscordId.slice(-6)}`;
    const authorId = post.ownerDiscordId
      ? discordUserToSeed[post.ownerDiscordId]
      : undefined;
    return {
      id: `s5-fp-${post.discordId.slice(-8)}`,
      discordId: post.discordId,
      forumChannelId,
      title: post.title,
      preview: post.title,
      authorId: authorId ?? 'adel',
      createdAt: post.createdAt,
      lastActivityAt: post.lastActivityAt ?? post.createdAt,
      pinned: post.pinned,
      locked: post.locked,
      archived: post.archived,
      messageCount: post.messageCount,
      appliedTagIds: post.appliedTagIds,
      messages: [],
    };
  });

  // Keep curated bug posts if bug-reports exists and export posts don't cover soft demos.
  const bugForum = channels.find(
    (c) => echoChannelKey(c.name) === 'bug-reports',
  );
  if (bugForum && mergeMessages) {
    const hasLight = forumPosts.some((p) =>
      p.title.toLowerCase().includes('light mode'),
    );
    if (!hasLight) {
      forumPosts.push({
        id: 's5-fp-light',
        forumChannelId: bugForum.id,
        title: 'Light mode burns on banners',
        preview: 'Still too bright on Echo banners in light theme.',
        authorId: 'lucy',
        createdAt: '2026-11-25T20:00:00.000Z',
        lastActivityAt: '2026-12-01T14:00:00.000Z',
        messageCount: 7,
        pinned: true,
      });
    }
  }

  const voiceChannels = channels.filter((c) => c.type === 'voice');
  const voiceSide = seedsToMessages(
    voiceChannels[0]?.id ?? 's5-v-vc',
    VOICE_SIDE_ECHO,
  );
  const voiceSideChats: Record<string, SeedMessage[]> = {};
  for (const vc of voiceChannels) {
    voiceSideChats[vc.id] = voiceSide;
  }

  if (
    channelsNorm.length <
    bundle.channels.filter((c) => {
      const t = typeof c.type === 'number' ? c.type : Number(c.type);
      return t !== 4;
    }).length
  ) {
    warnings.push('Some Discord channels were skipped as unsupported.');
  }

  return {
    version: 2,
    serverId,
    serverName: guildName.includes('Echo') ? 'Echo' : guildName,
    guild: {
      discordGuildId: guildDiscordId,
      description:
        typeof bundle.guild.description === 'string'
          ? bundle.guild.description
          : 'Official Echo Server — private communication should stay private.',
      iconSrc:
        options.guildIconPublicSrc ?? publicAsset('seed/echo-guild-icon.png'),
      bannerSrc: publicAsset('banner-echo.jpg'),
    },
    roles,
    categories,
    members,
    channels,
    forumPosts,
    voiceSideChats,
    mentionChannelNames: channels.map((c) => c.name),
    importWarnings: warnings.length ? warnings : undefined,
    idMaps: {
      discordRoleToSeed,
      discordChannelToSeed,
      discordCategoryToSeed,
      discordUserToSeed,
    },
  };
}

function mapOverwrite(o: {
  targetType: 'role' | 'member' | 'everyone';
  targetDiscordId: string;
  allow: string;
  deny: string;
}): SeedPermissionOverwrite {
  return {
    targetType: o.targetType,
    targetId: o.targetDiscordId,
    allow: o.allow,
    deny: o.deny,
  };
}
