import { messageLooksDiscordSynced } from '../discord-bridge';
import type { ChatMember, ChatMessage } from './types';
import { attachmentsForSeed } from './demoChatAttachments';
import { resolveMessageMedia } from './messageMedia';
import {
  BY_NAME,
  FALLBACK,
  GENERAL_BY_SERVER,
  VOICE_SIDE_BY_SERVER,
  type ChatSeed,
} from './demoChatSeeds';
import {
  ECHO_MEMBERS,
  ECHO_TOPICS,
  ECHO_VOICE_WELCOMES,
  ECHO_WELCOMES,
  echoChannelKey,
} from './echoServerSeed';
import {
  displayTimeToIso,
  getEchoHydrated,
  lookupRegisteredMember,
  messageGroupDeltaMinutes,
  registerSeedMembers,
  resolveMember,
  SEED_TODAY_ISO,
} from '../seed';
import { publicAsset } from '../media';
import { setMentionCatalogs } from './markdown/mentions';
import { seedDemoPoll } from './polls';

function softPfp(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

export const CHAT_MEMBERS: ChatMember[] = [
  {
    id: 'self',
    name: 'You',
    email: 'you',
    status: 'ONLINE',
    role: 'you',
    avatarSrc: publicAsset('profile-self.jpg'),
  },
  {
    id: 'mia',
    name: 'Mia',
    email: 'mia.design',
    status: 'ONLINE',
    role: 'design',
    avatarSrc: softPfp('mia'),
  },
  {
    id: 'jonas',
    name: 'Jonas',
    email: 'Jonas',
    status: 'ONLINE',
    role: 'product',
    avatarSrc: softPfp('jonas'),
  },
  {
    id: 'lea',
    name: 'Lea',
    email: 'Lea',
    status: 'AWAY',
    role: 'design',
    avatarSrc: softPfp('lea'),
  },
  {
    id: 'noah',
    name: 'Noah',
    email: 'Noah',
    status: 'ONLINE',
    role: 'eng',
    avatarSrc: softPfp('noah'),
  },
  {
    id: 'aria',
    name: 'Aria',
    email: 'aria.soft',
    status: 'OFFLINE',
    role: 'ops',
    avatarSrc: softPfp('aria'),
  },
  {
    id: 'ken',
    name: 'Ken',
    email: 'ken.maps',
    status: 'OFFLINE',
    role: 'research',
    avatarSrc: softPfp('ken'),
  },
  {
    id: 'rio',
    name: 'Rio',
    email: 'rio.notes',
    status: 'ONLINE',
    role: 'community',
    avatarSrc: softPfp('rio'),
  },
  {
    id: 'sam',
    name: 'Sam',
    email: 'sam.ship',
    status: 'AWAY',
    role: 'eng',
    avatarSrc: softPfp('sam'),
  },
];

/** Mirror demoGuard without importing live (avoids module-cycle at boot). */
function demoSeedAllowed(): boolean {
  try {
    const host = window.location.hostname.toLowerCase();
    if (host === 'chat-echo.com' || host.endsWith('.chat-echo.com')) {
      return false;
    }
    return new URLSearchParams(window.location.search).get('demo') === '1';
  } catch {
    return false;
  }
}

if (demoSeedAllowed()) {
  registerSeedMembers(CHAT_MEMBERS);
  registerSeedMembers(ECHO_MEMBERS);
  /* Keep the global self face on the chat/profile-self asset — Echo's soft
     mascot roster must not overwrite the live Dev User avatar used everywhere. */
  registerSeedMembers(CHAT_MEMBERS.filter((member) => member.id === 'self'));
  const echoHydrated = getEchoHydrated();
  setMentionCatalogs({
    userNames: [
      ...CHAT_MEMBERS.map((m) => m.name),
      ...ECHO_MEMBERS.map((m) => m.name),
    ],
    channelNames: echoHydrated.directory.map((row) => row.name),
    viewerNames: ['You'],
  });
}

const TOPICS: Record<string, string> = {
  general: 'Day-to-day chatter — keep it light.',
  trailheads: 'First drafts and wayfinding notes.',
  peaks: 'Big bets and summit reviews.',
  cartography: 'Maps, flows, and how things connect.',
  resources: 'Kits, tokens, and bookmarks.',
  docks: 'Arrivals, handoffs, who’s on deck.',
  shipping: 'Release notes and go/no-go calls.',
  beacons: 'Signals worth amplifying.',
  runbooks: 'Calm ops templates.',
  orbit: 'Weekly loops and product pull.',
  sparks: 'Tiny experiments and bright takes.',
  constellations: 'Themes and roadmap patterns.',
  product: 'Specs, bets, and soft launches.',
  clouds: 'Light daydreams and soft check-ins.',
  quiet: 'Low-volume thoughts for deep work.',
  floats: 'Ideas drifting until they land.',
  sketchbook: 'Loose pages and soft sketches.',
  rhythm: 'Cadence and energy for the week.',
  launches: 'Ship-day HQ.',
  afterglow: 'Post-launch notes and cheers.',
  stage: 'Demos and spotlight moments.',
  ...ECHO_TOPICS,
};

const WELCOMES: Record<string, string> = {
  general: 'This is where the day begins. Soft check-ins welcome.',
  trailheads: 'Drop first drafts, questions, and wayfinding notes.',
  peaks: 'For the big bets — summit reviews and wins.',
  cartography: 'Diagrams, flows, and how things connect.',
  resources: 'Kits, tokens, and bookmarks live here.',
  docks: 'Arrivals, handoffs, and who’s on deck.',
  shipping: 'Release notes and go/no-go calls.',
  beacons: 'Signals worth amplifying.',
  runbooks: 'Calm ops templates for choppy water.',
  orbit: 'Weekly loops, gravity wells, and product pull.',
  sparks: 'Tiny experiments and bright half-formed stars.',
  constellations: 'Themes, roadmaps, and patterns across the sky.',
  product: 'Specs, bets, and soft launches.',
  clouds: 'Light daydreams — nothing heavy, nothing rushed.',
  quiet: 'A hush room for deep work notes.',
  floats: 'Ideas drifting until they land.',
  sketchbook: 'Loose pages — share when it feels ready.',
  rhythm: 'The beat of the week.',
  launches: 'Ship-day HQ. Countdowns and liftoff chatter.',
  afterglow: 'Post-launch notes and soft cheers.',
  stage: 'Show-and-tell. Demos and spotlight moments.',
  ...ECHO_WELCOMES,
};

const VOICE_WELCOMES: Record<string, string> = {
  'summit-lounge': 'Atlas hang room — soft syncs and summit aftertalk.',
  'trail-sync': 'Quick trail check-ins. Cameras optional.',
  'ridge-focus': 'Quiet ridge for deep work with company.',
  'pier-lounge': 'Harbor hang — arrivals and soft watercooler chat.',
  'bridge-sync': 'Bridge calls. Keep it short, keep it kind.',
  'calm-focus': 'Headphones on. Soft presence only.',
  'comet-lounge': 'Nova lounge — sparks welcome, pressure optional.',
  'orbit-sync': 'Weekly gravity. Pull the week into place.',
  'void-focus': 'Deep space focus. Mute preferred.',
  'breeze-lounge': 'Drift hang — light air, no agenda.',
  'drift-sync': 'Slow syncs for when things need room.',
  'soft-focus': 'Quiet company for deep work.',
  ...ECHO_VOICE_WELCOMES,
};

export function topicForChannel(name: string, kind: 'text' | 'voice'): string {
  const echo = getEchoHydrated();
  const key = echoChannelKey(name);
  if (kind === 'voice') {
    return (
      echo.voiceWelcomes[name] ??
      echo.voiceWelcomes[key] ??
      VOICE_WELCOMES[name] ??
      'Soft hangout space — hop in when it feels right.'
    );
  }
  return (
    echo.topics[name] ??
    echo.topics[key] ??
    TOPICS[name] ??
    'Channel open. Keep it kind.'
  );
}

export function welcomeForChannel(
  name: string,
  kind: 'text' | 'voice',
): string {
  const echo = getEchoHydrated();
  const key = echoChannelKey(name);
  if (kind === 'voice') {
    return (
      echo.voiceWelcomes[name] ??
      echo.voiceWelcomes[key] ??
      VOICE_WELCOMES[name] ??
      'This is the start of the voice room. Soft hangout energy only.'
    );
  }
  return (
    echo.welcomes[name] ??
    echo.welcomes[key] ??
    WELCOMES[name] ??
    'This is the start of the channel. Keep it light.'
  );
}
function serverIdFromChannelId(channelId: string): string | undefined {
  const match = /(s\d+)/.exec(channelId);
  return match?.[1];
}

function seedsFor(
  channelId: string,
  channelName?: string,
  serverId?: string,
): ChatSeed[] {
  const server = serverId ?? serverIdFromChannelId(channelId) ?? 's1';

  if (channelId.includes('-v-') || channelId.startsWith('voice-')) {
    return VOICE_SIDE_BY_SERVER[server] ?? VOICE_SIDE_BY_SERVER.s1;
  }

  const name =
    channelName ??
    channelId
      .replace(/^s\d+-/, '')
      .replace(/^c-/, '')
      .replace(/^voice-/, '');

  if (name === 'general') {
    return GENERAL_BY_SERVER[server] ?? GENERAL_BY_SERVER.s1;
  }

  return BY_NAME[name] ?? FALLBACK;
}

function resolveEchoChannelId(
  channelId: string,
  channelName?: string,
): string | undefined {
  const hydrated = getEchoHydrated();
  if (hydrated.messagesByChannelId[channelId]) return channelId;

  const sideId = channelId.startsWith('voice-')
    ? channelId
    : channelId.includes('-v-')
      ? `voice-${channelId}`
      : null;
  if (sideId && hydrated.messagesByChannelId[sideId]) return sideId;

  const name =
    channelName ??
    channelId
      .replace(/^s\d+-/, '')
      .replace(/^c-/, '')
      .replace(/^voice-/, '');
  const key = echoChannelKey(name);
  return hydrated.channelIdByKey[key] ?? hydrated.channelIdByKey[name];
}

/** Members shown in the right panel for a given server. */
export function membersForServer(serverId?: string): ChatMember[] {
  if (!demoSeedAllowed()) return [];
  const roster = serverId === 's5' ? getEchoHydrated().members : CHAT_MEMBERS;
  const self = lookupRegisteredMember('self');
  if (!self) return roster;
  return roster.map((member) => (member.id === 'self' ? self : member));
}

export function messagesForChannel(
  channelId: string,
  channelName?: string,
  serverId?: string,
): ChatMessage[] {
  if (!demoSeedAllowed()) return [];
  const server = serverId ?? serverIdFromChannelId(channelId) ?? 's1';

  if (server === 's5') {
    const hydrated = getEchoHydrated();
    const echoId = resolveEchoChannelId(channelId, channelName);
    if (echoId && hydrated.messagesByChannelId[echoId]) {
      return hydrated.messagesByChannelId[echoId]!.map((row, index) => ({
        ...row,
        discordSynced: messageLooksDiscordSynced(
          channelId,
          row.id,
          row.authorId,
          index,
        ),
      }));
    }
    // Unknown Echo channel → empty history (do not fall back to #chat).
    return [];
  }

  const name =
    channelName ??
    channelId
      .replace(/^s\d+-/, '')
      .replace(/^c-/, '')
      .replace(/^voice-/, '');

  const seeds = seedsFor(channelId, channelName, serverId);
  const ids = seeds.map(
    (_, index) => `${channelId}__${String(index).padStart(4, '0')}`,
  );

  const rows: ChatMessage[] = seeds.map((pick, index) => {
    const seedAtts = attachmentsForSeed(server, name, index);
    const reactions = seedReactionsFor(server, name, index);
    const media = resolveMessageMedia(pick.text, seedAtts);
    const timestamp = displayTimeToIso(pick.time, pick.day, SEED_TODAY_ISO);
    const id = ids[index]!;
    return {
      id,
      authorId: pick.authorId,
      text: media.text,
      timestamp,
      time: pick.time,
      day: pick.day,
      replyToId:
        pick.replyToIndex !== undefined ? ids[pick.replyToIndex] : undefined,
      ...(media.attachments?.length ? { attachments: media.attachments } : {}),
      ...(media.embeds?.length ? { embeds: media.embeds } : {}),
      ...(reactions?.length ? { reactions } : {}),
      ...(messageLooksDiscordSynced(channelId, id, pick.authorId, index)
        ? { discordSynced: true }
        : {}),
    };
  });

  if (name === 'general' || name === 'peaks' || name === 'shipping') {
    const stamp = displayTimeToIso('10:48 AM', 'Today', SEED_TODAY_ISO);
    rows.push({
      id: `${channelId}__poll_seed`,
      authorId: 'jonas',
      text: '',
      timestamp: stamp,
      time: '10:48 AM',
      day: 'Today',
      poll: seedDemoPoll(),
    });
  }

  if (name === 'cartography' || name === 'resources') {
    const stamp = displayTimeToIso('11:58 AM', 'Today', SEED_TODAY_ISO);
    rows.push({
      id: `${channelId}__math_seed`,
      authorId: 'noah',
      text: 'Soft KaTeX check — inline $e^{i\\pi} + 1 = 0$ and a display block:\n\n$$\\int_0^1 x^2\\,dx = \\tfrac{1}{3}$$',
      timestamp: stamp,
      time: '11:58 AM',
      day: 'Today',
    });
  }

  // Soft jump chips for demo scroll+highlight (Atlas #general).
  if (name === 'general' && rows.length > 12) {
    const tokenMsg = rows[10];
    const coralMsg = rows[6];
    const late = rows[rows.length - 2];
    if (tokenMsg && late && !late.poll) {
      late.jumpEmbeds = [
        {
          id: `${late.id}__jump-tokens`,
          targetMessageId: tokenMsg.id,
          authorName: 'Noah',
          preview: 'Map tokens exported — --ink, --muted…',
        },
      ];
    }
    if (coralMsg && rows[13] && !rows[13].jumpEmbeds) {
      rows[13].jumpEmbeds = [
        {
          id: `${rows[13].id}__jump-coral`,
          targetMessageId: coralMsg.id,
          authorName: 'Mia',
          label: 'Earlier wash',
          preview: 'Warm coral wash + a little slate…',
        },
      ];
    }
  }

  return rows;
}

/** Demo reaction pills still index-based for non-Echo mock servers only. */
function seedReactionsFor(
  serverId: string,
  channelName: string,
  index: number,
): ChatMessage['reactions'] | undefined {
  if (channelName === 'general' && index === 10) {
    return [
      {
        emoji: '✨',
        count: 2,
        userIds: ['mia', 'jonas'],
        firstReactionAt: '2026-01-01T09:22:00.000Z',
      },
    ];
  }
  if (channelName === 'docks' && index === 6) {
    return [
      {
        emoji: '✨',
        count: 1,
        userIds: ['noah'],
        firstReactionAt: '2026-12-02T09:20:00.000Z',
      },
    ];
  }
  void serverId;
  return undefined;
}

export function memberById(id: string): ChatMember | undefined {
  const registered = lookupRegisteredMember(id);
  if (registered) return registered;
  if (!demoSeedAllowed()) return undefined;
  return (
    CHAT_MEMBERS.find((member) => member.id === id) ??
    ECHO_MEMBERS.find((member) => member.id === id)
  );
}

/** Always resolve — unknown authors become offline stubs (import-safe). */
export function memberByIdOrStub(id: string): ChatMember {
  return memberById(id) ?? resolveMember(id);
}

/** Discord cozy grouping window — consecutive same-author messages. */
const GROUP_WINDOW_MINUTES = 5;

/**
 * Discord message blocks: same author, same day, within ~5 minutes,
 * and the current message is not a reply (replies always start a block).
 */
export function isGroupedWithPrevious(
  message: ChatMessage,
  previous: ChatMessage | undefined,
): boolean {
  if (!previous) return false;
  if (message.system || previous.system) return false;
  if (message.replyToId) return false;
  if (previous.authorId !== message.authorId) return false;
  if (previous.day !== message.day) return false;

  const delta = messageGroupDeltaMinutes(
    previous.timestamp,
    message.timestamp,
    previous.time,
    message.time,
  );
  if (delta === null) return previous.time === message.time;
  return delta <= GROUP_WINDOW_MINUTES;
}
