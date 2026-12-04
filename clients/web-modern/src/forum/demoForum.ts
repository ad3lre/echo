import { allowDemoFallback } from '../live/demoGuard';
import { publicAsset } from '../media';
import { resolveMessageMedia } from '../chat/messageMedia';
import type { ChatMessage } from '../chat/types';
import type { ForumPost } from './types';

const covers = {
  atlas: publicAsset('resource-atlas-trailheads.jpg'),
  summit: publicAsset('event-summit.jpg'),
  sparks: publicAsset('resource-nova-sparks.jpg'),
  sketch: publicAsset('resource-drift-sketchbook.jpg'),
  harbor: publicAsset('resource-harbor-shipping.jpg'),
  stage: publicAsset('resource-pulse-stage.jpg'),
};

/** Seed forum channels per server (id → display name). */
export const FORUM_CHANNELS: Record<
  string,
  Array<{ id: string; name: string; iconKey?: string }>
> = {
  s1: [
    { id: 's1-forum-ideas', name: 'ideas', iconKey: 'sparkle' },
    { id: 's1-forum-feedback', name: 'feedback', iconKey: 'message' },
  ],
  s2: [{ id: 's2-forum-shipping', name: 'ship-notes', iconKey: 'list' }],
  s3: [{ id: 's3-forum-bets', name: 'product-bets', iconKey: 'rocketLaunch' }],
  s4: [{ id: 's4-forum-sketches', name: 'sketches', iconKey: 'imageGallery' }],
  s5: [{ id: 's5-forum-bugs', name: 'bug-reports', iconKey: 'messageAlt' }],
};

const SEED_POSTS: ForumPost[] = [
  {
    id: 's1-fp-hero',
    forumChannelId: 's1-forum-ideas',
    title: 'Hero crop pass for trailheads',
    preview: 'Trying a full-bleed crop with soft wash — eyes welcome.',
    authorId: 'mia',
    createdAt: '2026-11-28T10:00:00',
    lastActivityAt: '2026-12-02T09:20:00',
    messageCount: 6,
    pinned: true,
    tags: ['design', 'layout'],
    coverImageUrl: covers.atlas,
  },
  {
    id: 's1-fp-grouping',
    forumChannelId: 's1-forum-ideas',
    title: 'Message grouping at 5 minutes?',
    preview: 'Discord cozy vs tighter — which feels more Echo?',
    authorId: 'jonas',
    createdAt: '2026-11-30T14:10:00',
    lastActivityAt: '2026-12-01T18:40:00',
    messageCount: 4,
    tags: ['chat', 'ux'],
    coverImageUrl: covers.summit,
  },
  {
    id: 's1-fp-empty',
    forumChannelId: 's1-forum-ideas',
    title: 'Empty events month nav',
    preview: 'Need a calm empty state when the month has no events.',
    authorId: 'lea',
    createdAt: '2026-12-01T08:00:00',
    lastActivityAt: '2026-12-01T11:15:00',
    messageCount: 3,
    tags: ['events', 'ux'],
  },
  {
    id: 's1-fp-guidelines',
    forumChannelId: 's1-forum-ideas',
    title: 'Forum guidelines (read-only)',
    preview: 'Keep posts focused — one topic per thread. Replies are off here.',
    authorId: 'mia',
    createdAt: '2026-11-20T09:00:00',
    lastActivityAt: '2026-11-20T09:00:00',
    messageCount: 1,
    pinned: true,
    repliesAllowed: false,
    tags: ['meta'],
  },
  {
    id: 's1-fp-legacy-nav',
    forumChannelId: 's1-forum-ideas',
    title: 'Old sidebar density notes',
    preview: 'Parked after the soft rail landed — kept for reference.',
    authorId: 'ken',
    createdAt: '2026-10-12T11:00:00',
    lastActivityAt: '2026-10-18T09:00:00',
    messageCount: 2,
    archived: true,
    tags: ['layout', 'meta'],
  },
  {
    id: 's1-fp-roles',
    forumChannelId: 's1-forum-feedback',
    title: 'Role colors in the member list',
    preview: 'Hoisted sections look good — offline greying feels right.',
    authorId: 'noah',
    createdAt: '2026-11-29T16:00:00',
    lastActivityAt: '2026-12-02T08:05:00',
    messageCount: 5,
    pinned: true,
    tags: ['roles', 'members'],
    coverImageUrl: covers.sparks,
  },
  {
    id: 's1-fp-composer',
    forumChannelId: 's1-forum-feedback',
    title: 'Composer GIF popout parity',
    preview: 'Tabs, favorites, and soft chrome — almost there.',
    authorId: 'rio',
    createdAt: '2026-12-01T19:00:00',
    lastActivityAt: '2026-12-01T20:30:00',
    messageCount: 2,
    tags: ['composer', 'ux'],
  },
  {
    id: 's1-fp-old-toast',
    forumChannelId: 's1-forum-feedback',
    title: 'Toast stack experiments (archived)',
    preview: 'Early toast layering — superseded by the soft banner.',
    authorId: 'lea',
    createdAt: '2026-09-08T15:00:00',
    lastActivityAt: '2026-09-20T12:00:00',
    messageCount: 3,
    archived: true,
    tags: ['ux'],
  },
  {
    id: 's2-fp-cut',
    forumChannelId: 's2-forum-shipping',
    title: 'v0.1 soft cut checklist',
    preview: 'Go/no-go for analytics and rollback notes.',
    authorId: 'sam',
    createdAt: '2026-11-27T12:00:00',
    lastActivityAt: '2026-12-01T15:00:00',
    messageCount: 4,
    pinned: true,
    tags: ['release', 'ops'],
    coverImageUrl: covers.harbor,
  },
  {
    id: 's2-fp-beacon',
    forumChannelId: 's2-forum-shipping',
    title: 'Beacon draft tone',
    preview: 'Keeping volume low on purpose — does it read calm?',
    authorId: 'aria',
    createdAt: '2026-11-30T09:00:00',
    lastActivityAt: '2026-11-30T17:20:00',
    messageCount: 3,
    tags: ['copy'],
  },
  {
    id: 's2-fp-rollback',
    forumChannelId: 's2-forum-shipping',
    title: 'Rollback drill from October',
    preview: 'Closed out after the soft cut — archive for ops history.',
    authorId: 'sam',
    createdAt: '2026-10-02T08:00:00',
    lastActivityAt: '2026-10-04T17:00:00',
    messageCount: 4,
    archived: true,
    tags: ['ops', 'release'],
  },
  {
    id: 's3-fp-orbit',
    forumChannelId: 's3-forum-bets',
    title: 'Orbit loop for the week',
    preview: 'Three bets, one spark — comment if something drifts.',
    authorId: 'jonas',
    createdAt: '2026-12-01T07:30:00',
    lastActivityAt: '2026-12-02T07:00:00',
    messageCount: 5,
    tags: ['product', 'planning'],
    coverImageUrl: covers.stage,
  },
  {
    id: 's4-fp-squircle',
    forumChannelId: 's4-forum-sketches',
    title: 'Squircle vs radius',
    preview: 'Soft landing on the middle card — pick a curve.',
    authorId: 'lea',
    createdAt: '2026-11-26T11:00:00',
    lastActivityAt: '2026-11-29T13:45:00',
    messageCount: 3,
    tags: ['design', 'shapes'],
    coverImageUrl: covers.sketch,
  },
  {
    id: 's4-fp-announce',
    forumChannelId: 's4-forum-sketches',
    title: 'Sketch drop schedule',
    preview: 'Fridays only — no replies needed, just the calendar.',
    authorId: 'jonas',
    createdAt: '2026-12-01T10:00:00',
    lastActivityAt: '2026-12-01T10:00:00',
    messageCount: 1,
    repliesAllowed: false,
    tags: ['schedule'],
    coverImageUrl: covers.stage,
  },
  {
    id: 's5-fp-light',
    forumChannelId: 's5-forum-bugs',
    title: 'Light mode burns on banners',
    preview: 'Still too bright on Echo banners in light theme.',
    authorId: 'lucy',
    createdAt: '2026-11-25T20:00:00',
    lastActivityAt: '2026-12-01T14:00:00',
    messageCount: 7,
    pinned: true,
    tags: ['theme', 'bugs'],
  },
  {
    id: 's5-fp-ios',
    forumChannelId: 's5-forum-bugs',
    title: 'iOS work starts this month',
    preview: 'Tracking soft surfaces for the Apple client.',
    authorId: 'adel',
    createdAt: '2026-12-01T22:00:00',
    lastActivityAt: '2026-12-02T01:10:00',
    messageCount: 4,
    tags: ['ios', 'mobile'],
  },
  {
    id: 's5-fp-shadow',
    forumChannelId: 's5-forum-bugs',
    title: 'Drop light-mode shadows',
    preview: 'Resolved — depth from soft color only. Kept in archive.',
    authorId: 'lucy',
    createdAt: '2026-08-14T19:00:00',
    lastActivityAt: '2026-09-01T10:00:00',
    messageCount: 5,
    archived: true,
    tags: ['theme', 'bugs'],
  },
];

function msg(
  id: string,
  authorId: string,
  text: string,
  time: string,
  day: string,
  extras: Partial<ChatMessage> = {},
): ChatMessage {
  const media = resolveMessageMedia(text, extras.attachments);
  return {
    id,
    authorId,
    text: media.text,
    time,
    day,
    ...extras,
    ...(media.attachments?.length ? { attachments: media.attachments } : {}),
    ...(media.embeds?.length ? { embeds: media.embeds } : {}),
  };
}

function coverAttachment(
  postId: string,
  url: string,
): NonNullable<ChatMessage['attachments']>[number] {
  return {
    id: `${postId}-cover`,
    url,
    kind: 'image',
    filename: url.split('/').pop() ?? 'cover.jpg',
  };
}

const POST_MESSAGES: Record<string, ChatMessage[]> = {
  's1-fp-hero': [
    msg(
      's1-fp-hero-0',
      'mia',
      'Opening this for a hero crop pass on trailheads — full-bleed, soft wash, no inset card.',
      '10:02 AM',
      'Nov 28',
      { attachments: [coverAttachment('s1-fp-hero', covers.atlas)] },
    ),
    msg(
      's1-fp-hero-1',
      'jonas',
      'Love the direction. Can we keep the brand mark from competing with the headline?',
      '10:18 AM',
      'Nov 28',
    ),
    msg(
      's1-fp-hero-2',
      'lea',
      'Tried a coral wash — feels warmer without going terracotta-default.',
      '11:05 AM',
      'Nov 28',
    ),
    msg(
      's1-fp-hero-3',
      'mia',
      'Updated crop in Figma. Drop notes if the first viewport feels busy.',
      '9:20 AM',
      'Today',
    ),
  ],
  's1-fp-grouping': [
    msg(
      's1-fp-grouping-0',
      'jonas',
      'Proposal: keep Discord’s ~5 minute grouping but break on replies.',
      '2:12 PM',
      'Nov 30',
      { attachments: [coverAttachment('s1-fp-grouping', covers.summit)] },
    ),
    msg(
      's1-fp-grouping-1',
      'noah',
      'Works for me — tighter stacks feel noisy in long Atlas threads.',
      '6:40 PM',
      'Yesterday',
    ),
  ],
  's1-fp-guidelines': [
    msg(
      's1-fp-guidelines-0',
      'mia',
      'Keep posts focused — one topic per thread.\nSearch before starting a duplicate.\nBe kind in critique. Replies are off on this post so it stays a sticky reference.',
      '9:00 AM',
      'Nov 20',
    ),
  ],
  's1-fp-roles': [
    msg(
      's1-fp-roles-0',
      'noah',
      'Hoisted Admin / Design / Engineering look solid. Offline should stay muted ink.',
      '4:05 PM',
      'Nov 29',
      { attachments: [coverAttachment('s1-fp-roles', covers.sparks)] },
    ),
    msg(
      's1-fp-roles-1',
      'ken',
      'Cartographer as a special hoist is a nice Atlas touch.',
      '8:05 AM',
      'Today',
    ),
  ],
  's4-fp-squircle': [
    msg(
      's4-fp-squircle-0',
      'lea',
      'Soft landing on the middle card — pick a curve. Squircle feels friendlier; plain radius reads cleaner in the grid.',
      '11:04 AM',
      'Nov 26',
      { attachments: [coverAttachment('s4-fp-squircle', covers.sketch)] },
    ),
    msg(
      's4-fp-squircle-1',
      'jonas',
      'I’d keep radius on cards and squircle only on avatars — less mixed chrome.',
      '2:10 PM',
      'Nov 27',
    ),
    msg(
      's4-fp-squircle-2',
      'mia',
      'Agreed — card radius matches the hub. Image must clip inside the card edge.',
      '1:45 PM',
      'Nov 29',
    ),
  ],
  's4-fp-announce': [
    msg(
      's4-fp-announce-0',
      'jonas',
      'Sketch drops land Fridays. No replies needed — pin this for the calendar.',
      '10:00 AM',
      'Dec 1',
      { attachments: [coverAttachment('s4-fp-announce', covers.stage)] },
    ),
  ],
  's5-fp-light': [
    msg(
      's5-fp-light-0',
      'lucy',
      'Light mode still burns on the Echo banner — need softer delivery.',
      '8:12 PM',
      'Nov 25',
    ),
    msg(
      's5-fp-light-1',
      'adel',
      'We shipped sized WebP thumbs — check banners again after refresh.',
      '2:00 PM',
      'Yesterday',
    ),
  ],
};

function ensureOpCover(post: ForumPost, list: ChatMessage[]): ChatMessage[] {
  if (!post.coverImageUrl || list.length === 0) return list;
  const [op, ...rest] = list;
  if (op.attachments?.some((row) => row.url === post.coverImageUrl)) {
    return list;
  }
  return [
    {
      ...op,
      attachments: [
        ...(op.attachments ?? []),
        coverAttachment(post.id, post.coverImageUrl),
      ],
    },
    ...rest,
  ];
}

function fallbackThread(post: ForumPost): ChatMessage[] {
  const op = msg(
    `${post.id}-0`,
    post.authorId,
    post.preview,
    '12:00 PM',
    'Recently',
    post.coverImageUrl
      ? { attachments: [coverAttachment(post.id, post.coverImageUrl)] }
      : {},
  );
  if (post.repliesAllowed === false || post.locked) {
    return [op];
  }
  return [
    op,
    msg(
      `${post.id}-1`,
      'self',
      'Noted — following along.',
      '12:08 PM',
      'Recently',
    ),
  ];
}

let runtimePosts: ForumPost[] = [...SEED_POSTS];
const runtimeMessages: Record<string, ChatMessage[]> = { ...POST_MESSAGES };

/** Replace s5 (and overlapping) forum posts after a Discord seed import. */
export function replaceForumSeedPosts(posts: ForumPost[]) {
  const importedForumIds = new Set(posts.map((p) => p.forumChannelId));
  runtimePosts = [
    ...posts,
    ...SEED_POSTS.filter((p) => !importedForumIds.has(p.forumChannelId)),
  ];
}

export function forumsForServer(serverId: string) {
  if (!allowDemoFallback()) return [];
  return FORUM_CHANNELS[serverId] ?? [];
}

export function postsForForum(forumChannelId: string): ForumPost[] {
  if (!allowDemoFallback()) return [];
  return runtimePosts.filter((post) => post.forumChannelId === forumChannelId);
}

export function postById(postId: string): ForumPost | undefined {
  if (!allowDemoFallback()) return undefined;
  return runtimePosts.find((post) => post.id === postId);
}

export function messagesForForumPost(postId: string): ChatMessage[] {
  if (!allowDemoFallback()) return [];
  const post = postById(postId);
  if (!post) return [];
  const list = runtimeMessages[postId] ?? fallbackThread(post);
  return ensureOpCover(post, list);
}

export function forumPostAcceptsReplies(post: ForumPost): boolean {
  if (post.locked) return false;
  if (post.repliesAllowed === false) return false;
  return true;
}

export function sortForumPosts(
  posts: ForumPost[],
  sort: 'latest_activity' | 'creation_date',
): ForumPost[] {
  const pinned = posts.filter((post) => post.pinned);
  const rest = posts.filter((post) => !post.pinned);
  const key =
    sort === 'creation_date'
      ? (post: ForumPost) => post.createdAt
      : (post: ForumPost) => post.lastActivityAt;
  const byTime = (a: ForumPost, b: ForumPost) => key(b).localeCompare(key(a));
  return [...pinned.sort(byTime), ...rest.sort(byTime)];
}

export function createForumPost(input: {
  forumChannelId: string;
  title: string;
  body: string;
  authorId?: string;
}): ForumPost {
  const id = `${input.forumChannelId}-fp-${Date.now()}`;
  const now = new Date().toISOString();
  const post: ForumPost = {
    id,
    forumChannelId: input.forumChannelId,
    title: input.title,
    preview: input.body.slice(0, 140),
    authorId: input.authorId ?? 'self',
    createdAt: now,
    lastActivityAt: now,
    messageCount: 1,
  };
  runtimePosts = [post, ...runtimePosts];
  runtimeMessages[id] = [
    msg(`${id}-0`, post.authorId, input.body, 'Just now', 'Today'),
  ];
  return post;
}

export function toggleForumPostPin(postId: string): ForumPost | undefined {
  runtimePosts = runtimePosts.map((post) =>
    post.id === postId ? { ...post, pinned: !post.pinned } : post,
  );
  return postById(postId);
}

export function appendForumPostMessage(
  postId: string,
  message: ChatMessage,
): void {
  const list = runtimeMessages[postId] ?? messagesForForumPost(postId);
  runtimeMessages[postId] = [...list, message];
  runtimePosts = runtimePosts.map((post) =>
    post.id === postId
      ? {
          ...post,
          messageCount: post.messageCount + 1,
          lastActivityAt: new Date().toISOString(),
          preview: message.text.slice(0, 140) || post.preview,
        }
      : post,
  );
}
