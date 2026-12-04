import type { ChatMessage, ChatMember } from '../chat/types';
import { resolveMessageMedia } from '../chat/messageMedia';
import {
  formatMessageClock,
  formatMessageDay,
  SEED_TODAY_ISO,
} from './messageTime';
import type { HydratedSeed, SeedMessage, SeedSnapshot } from './types';
import { registerSeedMembers } from './memberRegistry';
import { persistMockAvatars } from './persistMockAvatars';
import { setMentionCatalogs } from '../chat/markdown/mentions';

function hydrateMessage(seed: SeedMessage, todayIso: string): ChatMessage {
  const media = resolveMessageMedia(seed.text, seed.attachments);
  return {
    id: seed.id,
    authorId: seed.authorId,
    text: media.text,
    timestamp: seed.timestamp,
    time: formatMessageClock(seed.timestamp),
    day: formatMessageDay(seed.timestamp, todayIso),
    edited: seed.edited,
    replyToId: seed.replyToId,
    ...(media.attachments?.length ? { attachments: media.attachments } : {}),
    ...(media.embeds?.length ? { embeds: media.embeds } : {}),
    ...(seed.reactions?.length ? { reactions: seed.reactions } : {}),
  };
}

/** Turn a SeedSnapshot into runtime chat maps + register members/mentions. */
export function hydrateSeedSnapshot(
  snapshot: SeedSnapshot,
  options?: { todayIso?: string },
): HydratedSeed {
  const todayIso = options?.todayIso ?? SEED_TODAY_ISO;
  const members: ChatMember[] = snapshot.members.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status,
    role: row.role,
    avatarSrc: row.avatarSrc,
  }));
  registerSeedMembers(members);
  /* Soft history/voice ids (adel…) + Discord snowflake PFPs share one face;
     Dev User always keeps profile-self.jpg even when the snapshot still
     points at soft/self.webp. */
  persistMockAvatars(members);

  const messagesByChannelId: Record<string, ChatMessage[]> = {};
  const channelIdByKey: Record<string, string> = {};
  const topics: Record<string, string> = {};
  const welcomes: Record<string, string> = {};
  const voiceWelcomes: Record<string, string> = {};
  const memberRoleIds: Record<string, string[]> = {};

  for (const member of snapshot.members) {
    if (member.roleIds?.length) memberRoleIds[member.id] = [...member.roleIds];
  }

  for (const channel of snapshot.channels) {
    const key = channel.name.trim().toLowerCase().replace(/\s+/g, '-');
    channelIdByKey[key] = channel.id;
    channelIdByKey[channel.id] = channel.id;
    if (channel.topic) {
      topics[channel.name] = channel.topic;
      topics[key] = channel.topic;
    }
    if (channel.welcome) {
      if (channel.type === 'voice') {
        voiceWelcomes[channel.name] = channel.welcome;
        voiceWelcomes[key] = channel.welcome;
      } else {
        welcomes[channel.name] = channel.welcome;
        welcomes[key] = channel.welcome;
      }
    }
    messagesByChannelId[channel.id] = channel.messages.map((row) =>
      hydrateMessage(row, todayIso),
    );
  }

  if (snapshot.voiceSideChats) {
    for (const [voiceId, rows] of Object.entries(snapshot.voiceSideChats)) {
      const sideId = voiceId.startsWith('voice-')
        ? voiceId
        : `voice-${voiceId}`;
      messagesByChannelId[sideId] = rows.map((row) =>
        hydrateMessage(row, todayIso),
      );
    }
  }

  for (const post of snapshot.forumPosts ?? []) {
    if (!post.messages?.length) continue;
    messagesByChannelId[post.id] = post.messages.map((row) =>
      hydrateMessage(row, todayIso),
    );
  }

  const directory = snapshot.channels.map((channel) => ({
    id: channel.id,
    name: channel.name,
    type: channel.type,
    iconKey: channel.iconKey,
  }));

  setMentionCatalogs({
    userNames: members.map((m) => m.name),
    channelNames: [
      ...snapshot.channels.map((c) => c.name),
      ...(snapshot.mentionChannelNames ?? []),
    ],
    viewerNames: ['You'],
  });

  return {
    members,
    messagesByChannelId,
    channelIdByKey,
    topics,
    welcomes,
    voiceWelcomes,
    directory,
    roles: snapshot.roles ?? [],
    categories: snapshot.categories ?? [],
    forumPosts: snapshot.forumPosts ?? [],
    guild: snapshot.guild,
    memberRoleIds,
  };
}
