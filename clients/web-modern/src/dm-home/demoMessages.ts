import { CHAT_MEMBERS, memberById } from '../chat/demoChat';
import { resolveMessageMedia } from '../chat/messageMedia';
import type { ChatMember, ChatMessage } from '../chat/types';
import { allowDemoFallback } from '../live/demoGuard';
import {
  conversationById,
  conversationFromRequest,
  DM_MESSAGE_REQUESTS,
  messageRequestByConversationId,
  requestConversationId,
} from './demoData';
import type { DmConversation } from './types';

type Seed = {
  authorId: string;
  text: string;
  time: string;
  day: string;
  replyToIndex?: number;
};

const SEEDS: Record<string, Seed[]> = {
  'dm-notes': [
    {
      authorId: 'self',
      text: 'Personal scratchpad — not a channel.',
      time: '9:12 AM',
      day: 'Today',
    },
    {
      authorId: 'self',
      text: 'Ship soft DM home · Mac parity pass\n- no # channel chrome\n- group DMs with stacked faces\n- composer without @everyone / #suggest',
      time: '9:14 AM',
      day: 'Today',
    },
  ],
  'dm-mia': [
    {
      authorId: 'mia',
      text: 'hey — pulling the DM thread out of ChannelChatView',
      time: '11:40 AM',
      day: 'Today',
    },
    {
      authorId: 'self',
      text: 'yeah, it was still showing Welcome to #Mia and the member rail',
      time: '11:41 AM',
      day: 'Today',
    },
    {
      authorId: 'mia',
      text: 'That empty state feels quieter now',
      time: '11:48 AM',
      day: 'Today',
    },
  ],
  'dm-jonas': [
    {
      authorId: 'jonas',
      text: 'Can we keep DMs off the channel chrome?',
      time: '10:02 AM',
      day: 'Today',
    },
    {
      authorId: 'self',
      text: 'Keeping DMs off the channel chrome — dedicated header + no server roles',
      time: '10:05 AM',
      day: 'Today',
    },
  ],
  'dm-lea': [
    {
      authorId: 'lea',
      text: 'got the rail wash tokens?',
      time: '4:20 PM',
      day: 'Yesterday',
    },
    {
      authorId: 'self',
      text: 'Sending the rail wash tokens',
      time: '4:22 PM',
      day: 'Yesterday',
    },
  ],
  'dm-noah': [
    {
      authorId: 'noah',
      text: 'Voice gate feels better at 40%',
      time: '2:11 PM',
      day: 'Monday',
    },
  ],
  'gdm-design': [
    {
      authorId: 'mia',
      text: 'soft shell desk — drop avatar stacks for groups?',
      time: '10:18 AM',
      day: 'Today',
    },
    {
      authorId: 'jonas',
      text: 'yes — Mac shows stacked faces, not a # glyph',
      time: '10:20 AM',
      day: 'Today',
    },
    {
      authorId: 'lea',
      text: 'Dropping the avatar stack tonight',
      time: '10:22 AM',
      day: 'Today',
    },
  ],
  'gdm-weekend': [
    {
      authorId: 'noah',
      text: 'still free Saturday?',
      time: '8:01 AM',
      day: 'Today',
    },
    {
      authorId: 'rio',
      text: 'brunch still on?',
      time: '8:04 AM',
      day: 'Today',
    },
  ],
  'dm-req-req-1': [
    {
      authorId: 'harper',
      text: 'Hey — saw your work on Echo Modern. The soft shell feels really considered.',
      time: '11:04 AM',
      day: 'Today',
    },
    {
      authorId: 'harper',
      text: "Curious how you're thinking about DM home vs the server stage. Happy to share notes if useful.",
      time: '11:06 AM',
      day: 'Today',
    },
  ],
  'dm-req-req-2': [
    {
      authorId: 'quinn',
      text: "Mind if I ask about the soft rail? We're wrestling with density on a similar strip.",
      time: '4:18 PM',
      day: 'Yesterday',
    },
    {
      authorId: 'quinn',
      text: 'No rush — just admired the unread treatment and wondered what survived from Discord.',
      time: '4:22 PM',
      day: 'Yesterday',
    },
  ],
};

function fallbackSeed(conversation: DmConversation): Seed[] {
  if (conversation.kind === 'notes') {
    return [
      {
        authorId: 'self',
        text: 'This is your private notes space.',
        time: 'Just now',
        day: 'Today',
      },
    ];
  }
  if (conversation.kind === 'group') {
    const other = conversation.members?.[0]?.id ?? 'mia';
    return [
      {
        authorId: other,
        text: `Welcome to ${conversation.name}.`,
        time: 'Just now',
        day: 'Today',
      },
    ];
  }
  const peer =
    CHAT_MEMBERS.find((m) => m.name === conversation.name)?.id ?? 'mia';
  return [
    {
      authorId: peer,
      text: `Hey — this is a direct message with ${conversation.name}.`,
      time: 'Just now',
      day: 'Today',
    },
  ];
}

/** Private DM / group / notes history — never pulls server channel seeds. */
export function messagesForDm(conversationId: string): ChatMessage[] {
  if (!allowDemoFallback()) return [];
  const request = messageRequestByConversationId(conversationId);
  const acceptedRequest = DM_MESSAGE_REQUESTS.find(
    (row) => conversationId === `dm-${row.username}`,
  );
  const conversation =
    conversationById(conversationId) ??
    (request
      ? conversationFromRequest(request)
      : acceptedRequest
        ? conversationFromRequest(acceptedRequest, { accepted: true })
        : undefined);
  const seedKey = SEEDS[conversationId]
    ? conversationId
    : acceptedRequest
      ? requestConversationId(acceptedRequest.id)
      : conversationId;
  const seeds =
    SEEDS[seedKey] ?? (conversation ? fallbackSeed(conversation) : []);

  return seeds.map((pick, index) => {
    const media = resolveMessageMedia(pick.text);
    return {
      id: `${conversationId}-m${index}`,
      authorId: pick.authorId,
      text: media.text,
      time: pick.time,
      day: pick.day,
      replyToId:
        pick.replyToIndex !== undefined
          ? `${conversationId}-m${pick.replyToIndex}`
          : undefined,
      ...(media.attachments?.length ? { attachments: media.attachments } : {}),
      ...(media.embeds?.length ? { embeds: media.embeds } : {}),
    };
  });
}

/** Participants for composer @-mentions (excludes server roster). */
export function membersForDm(conversation: DmConversation): ChatMember[] {
  const self = memberById('self');
  const base: ChatMember[] = self ? [self] : [];

  if (conversation.kind === 'notes') return base;

  if (conversation.kind === 'group' && conversation.members?.length) {
    return [
      ...base,
      ...conversation.members.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        status: m.status,
        avatarSrc: m.avatarSrc,
      })),
    ];
  }

  if (conversation.isRequest || conversation.id.startsWith('dm-req-')) {
    const id = conversation.username || conversation.requestId || 'peer';
    return [
      ...base,
      {
        id,
        name: conversation.name,
        email: conversation.email,
        status: conversation.status,
        avatarSrc: conversation.avatarSrc,
      } satisfies ChatMember,
    ];
  }

  const peer =
    CHAT_MEMBERS.find((m) => m.name === conversation.name) ??
    ({
      id: conversation.id.replace(/^dm-/, '') || 'peer',
      name: conversation.name,
      email: conversation.email,
      status: conversation.status,
      avatarSrc: conversation.avatarSrc,
    } satisfies ChatMember);

  return [...base, peer];
}
