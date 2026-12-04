/**
 * Curated Echo (s5) SeedSnapshot — browser-safe.
 * Discord export → snapshot runs in `scripts/import-discord-export.mts`.
 */
import type { ChatSeed } from '../../chat/demoChatSeeds';
import {
  ANNOUNCEMENTS,
  ARCHIVED_CHAT,
  CHAT_ECHO,
  ECHO_MEMBERS,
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
import { displayTimeToIso, SEED_TODAY_ISO } from '../messageTime';
import type { SeedChannel, SeedMessage, SeedSnapshot } from '../types';

type ChannelSpec = {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'forum';
  iconKey?: string;
  seeds: ChatSeed[];
  reactionsByIndex?: Record<number, MessageReaction[]>;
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

const TEXT_CHANNELS: ChannelSpec[] = [
  {
    id: 's5-announcements',
    name: 'Announcements',
    type: 'text',
    iconKey: 'globe.svg',
    seeds: ANNOUNCEMENTS,
  },
  {
    id: 's5-uptime',
    name: 'Uptime',
    type: 'text',
    iconKey: 'moon.svg',
    seeds: UPTIME,
  },
  {
    id: 's5-mission',
    name: 'mission',
    type: 'text',
    iconKey: 'ROCKET-LAUNCH-SKELETON.svg',
    seeds: MISSION,
  },
  {
    id: 's5-chat',
    name: 'chat',
    type: 'text',
    iconKey: 'message',
    seeds: CHAT_ECHO,
    reactionsByIndex: {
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
  },
  {
    id: 's5-polls',
    name: 'polls',
    type: 'text',
    iconKey: 'MENU-BURGER-STYLISH.svg',
    seeds: POLLS,
  },
  {
    id: 's5-archived-chat',
    name: 'archived chat',
    type: 'text',
    iconKey: 'message-filled.svg',
    seeds: ARCHIVED_CHAT,
  },
  {
    id: 's5-forum-bugs',
    name: 'bug-reports',
    type: 'forum',
    iconKey: 'messageAlt',
    seeds: [],
  },
  {
    id: 's5-v-vc',
    name: 'vc',
    type: 'voice',
    iconKey: 'volume up.svg',
    seeds: [],
  },
  {
    id: 's5-v-stage',
    name: 'Stage',
    type: 'voice',
    iconKey: 'sofa.svg',
    seeds: [],
  },
];

function buildChannel(spec: ChannelSpec): SeedChannel {
  return {
    id: spec.id,
    name: spec.name,
    type: spec.type,
    iconKey: spec.iconKey,
    topic: topicFor(spec.name),
    welcome: welcomeFor(spec.name, spec.type === 'voice'),
    messages: seedsToMessages(spec.id, spec.seeds, spec.reactionsByIndex),
  };
}

/** Curated Echo snapshot (fallback when public JSON import is unavailable). */
export function buildEchoSnapshot(): SeedSnapshot {
  const channels = TEXT_CHANNELS.map(buildChannel);
  const voiceSide = seedsToMessages('s5-v-vc', VOICE_SIDE_ECHO);

  return {
    version: 1,
    serverId: 's5',
    serverName: 'Echo',
    members: ECHO_MEMBERS.map((row) => ({ ...row })),
    channels,
    voiceSideChats: {
      's5-v-vc': voiceSide,
      's5-v-stage': voiceSide,
    },
    mentionChannelNames: [
      'general',
      'trailheads',
      'peaks',
      'cartography',
      'resources',
    ],
  };
}

/** @deprecated Alias — use buildEchoSnapshot. */
export const buildCuratedEchoSnapshot = buildEchoSnapshot;
