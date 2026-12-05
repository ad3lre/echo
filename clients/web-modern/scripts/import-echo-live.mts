/**
 * Import Official Echo (vanity `echo`) from local Postgres → public/seed/echo-s5.json.
 *
 * Pulls: categories, channels (skip paper), roles, members, messages, reactions,
 * attachments (remote URLs), and mirrors HTTP avatars into public/seed/avatars/.
 *
 * Usage:
 *   DATABASE_URL=... npm run seed:echo-live
 *   (defaults to reading /home/founder/prod/echo/.env)
 */
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const OUT_DIR = path.join(root, 'public/seed');
const AVATAR_DIR = path.join(OUT_DIR, 'avatars');
const OFFICIAL_VANITY = 'echo';

type SqlRow = Record<string, unknown>;

function loadDatabaseUrl(): string {
  if (process.env.DATABASE_URL?.trim()) return process.env.DATABASE_URL.trim();
  const envPath = path.resolve(root, '../echo/.env');
  if (!existsSync(envPath)) {
    throw new Error('DATABASE_URL missing and ../echo/.env not found');
  }
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/);
    if (!m) continue;
    let v = m[1]!.trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    return v;
  }
  throw new Error('DATABASE_URL not found in ../echo/.env');
}

function parseDatabaseUrl(url: string): {
  host: string;
  port: string;
  user: string;
  password: string;
  database: string;
} {
  const u = new URL(url);
  return {
    host: u.hostname || 'localhost',
    port: u.port || '5432',
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, '') || 'echo',
  };
}

function sqlJson<T>(db: ReturnType<typeof parseDatabaseUrl>, query: string): T {
  const out = execFileSync(
    'psql',
    [
      '-h',
      db.host,
      '-p',
      db.port,
      '-U',
      db.user,
      '-d',
      db.database,
      '-v',
      'ON_ERROR_STOP=1',
      '-t',
      '-A',
      '-c',
      query,
    ],
    {
      env: { ...process.env, PGPASSWORD: db.password },
      maxBuffer: 256 * 1024 * 1024,
      encoding: 'utf8',
    },
  ).trim();
  if (!out || out === '') return [] as T;
  return JSON.parse(out) as T;
}

function mapStatus(raw: unknown): 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE' {
  const s = String(raw || 'online').toLowerCase();
  if (s === 'idle' || s === 'away') return 'AWAY';
  if (s === 'do_not_disturb' || s === 'dnd') return 'DND';
  if (s === 'offline' || s === 'invisible') return 'OFFLINE';
  return 'ONLINE';
}

const R2_PUBLIC = 'https://pub-0959b88619c64eefbebae6c5eb2f23e3.r2.dev';
const R2_PUBLIC_HOST = 'pub-0959b88619c64eefbebae6c5eb2f23e3.r2.dev';

function isR2PublicUrl(url: string): boolean {
  try {
    return new URL(url).hostname === R2_PUBLIC_HOST;
  } catch {
    return false;
  }
}

/** Rewrite signed/CDN Echo media URLs onto the public R2 base (readable anonymously). */
function toPublicMediaUrl(url: string): string {
  if (!url) return url;
  let out = url;
  out = out.replace(
    /^https?:\/\/media\.chat-echo\.com\/v1\/o\//i,
    `${R2_PUBLIC}/`,
  );
  out = out.replace(
    /^https?:\/\/(?:www\.)?chat-echo\.com\/api\/v1\/echo\/uploads\/s3\//i,
    `${R2_PUBLIC}/`,
  );
  return out;
}

function extFromContentType(ct: string | null, url: string): string {
  const lower = (ct || '').toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('gif')) return 'gif';
  if (lower.includes('webp')) return 'webp';
  const m = url.match(/\.(webp|png|jpe?g|gif)(?:\?|$)/i);
  return m ? m[1]!.toLowerCase().replace('jpeg', 'jpg') : 'webp';
}

async function downloadAvatar(
  userId: string,
  pfp: string,
): Promise<string | undefined> {
  if (!pfp || pfp.startsWith('data:')) return undefined;
  if (!/^https?:\/\//i.test(pfp)) return undefined;
  const url = toPublicMediaUrl(pfp);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok || !res.body) return isR2PublicUrl(url) ? url : undefined;
    const len = Number(res.headers.get('content-length') || 0);
    // Keep huge animated PFPs on R2 instead of bloating public/seed.
    if (len > 400_000) return url;
    const ext = extFromContentType(res.headers.get('content-type'), url);
    const fileName = `${userId}.${ext}`;
    const dest = path.join(AVATAR_DIR, fileName);
    await pipeline(
      Readable.fromWeb(res.body as import('node:stream/web').ReadableStream),
      createWriteStream(dest),
    );
    return `/echo/seed/avatars/${fileName}`;
  } catch {
    return isR2PublicUrl(url) ? url : undefined;
  }
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]!, i);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return out;
}

const TOPICS: Record<string, string> = {
  announcements: 'Official news from the Echo team.',
  uptime: 'Status notes when Echo is up, down, or mid-upgrade.',
  mission: 'Why Echo exists — privacy, consent, and a better home.',
  chat: 'The main hangout. Say hi, report bugs, keep it human.',
  polls: 'Quick votes and community temperature checks.',
  'archived chat': 'Older threads kept for memory — quieter energy.',
};

const WELCOMES: Record<string, string> = {
  announcements: 'Announcements from the Echo team live here.',
  uptime: 'Status pings when the platform breathes — or hiccups.',
  mission: 'The mission statement that started it all.',
  chat: 'Welcome to Echo chat. Soft hangout, real people.',
  polls: 'Drop a poll or weigh in — one question at a time.',
  'archived chat': 'Archive of older chat. Scroll for lore.',
  vc: 'Echo voice — hop in when it feels right.',
  Stage: 'Stage for demos, town halls, and louder moments.',
};

function channelSeedId(name: string, type: string): string {
  const key = name.trim().toLowerCase().replace(/\s+/g, '-');
  if (type === 'voice' || type === 'stage') return `s5-v-${key}`;
  return `s5-${key}`;
}

function categorySeedId(name: string): string {
  const key = name.trim().toLowerCase().replace(/\s+/g, '-') || 'root';
  return `s5-cat-${key}`;
}

const db = parseDatabaseUrl(loadDatabaseUrl());
mkdirSync(AVATAR_DIR, { recursive: true });

console.log('Resolving Official Echo server…');
const servers = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(s)), '[]'::json)
   FROM (
     SELECT id, name, description, icon_url, banner_url, vanity_code
     FROM echo_servers
     WHERE lower(vanity_code) = '${OFFICIAL_VANITY}'
     LIMIT 1
   ) s;`,
);
const server = servers[0];
if (!server?.id)
  throw new Error('Official Echo server (vanity=echo) not found');
const serverId = String(server.id);
console.log(`  ${server.name} (${serverId})`);

const categories = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x) ORDER BY x.position, x.name), '[]'::json)
   FROM (
     SELECT id, name, position FROM echo_categories
     WHERE server_id = '${serverId}'
   ) x;`,
);

const channels = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x) ORDER BY x.cat_pos NULLS FIRST, x.position, x.name), '[]'::json)
   FROM (
     SELECT c.id, c.name, c.type, c.icon_key, c.position, c.category_id,
            cat.position AS cat_pos, cat.name AS category_name
     FROM echo_channels c
     LEFT JOIN echo_categories cat ON cat.id = c.category_id
     WHERE c.server_id = '${serverId}'
       AND c.type <> 'paper'
   ) x;`,
);

const roles = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x) ORDER BY x.position DESC), '[]'::json)
   FROM (
     SELECT id, name, color, hoist, position
     FROM echo_roles
     WHERE server_id = '${serverId}'
       AND lower(name) NOT IN ('@global', '@members', '@everyone')
   ) x;`,
);

console.log(
  `  ${categories.length} categories, ${channels.length} channels, ${roles.length} roles`,
);

const channelIds = channels.map((c) => String(c.id));
const channelIdSql = channelIds.map((id) => `'${id}'`).join(',');

console.log('Loading messages…');
const messages = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x) ORDER BY x.created_at ASC, x.id ASC), '[]'::json)
   FROM (
     SELECT id, channel_id, author_id, content, reply_to, created_at, edited_at,
            attachments, image_url, video_url, embeds
     FROM echo_messages
     WHERE channel_id IN (${channelIdSql})
       AND deleted_at IS NULL
       AND system_message IS NOT TRUE
   ) x;`,
);
console.log(`  ${messages.length} messages`);

const reactions = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x)), '[]'::json)
   FROM (
     SELECT message_id, user_id, emoji, created_at
     FROM echo_message_reactions
     WHERE message_id IN (
       SELECT id FROM echo_messages
       WHERE channel_id IN (${channelIdSql}) AND deleted_at IS NULL
     )
   ) x;`,
);

const authorIds = [...new Set(messages.map((m) => String(m.author_id)))];
console.log(`Loading members (authors + roster with real PFPs)…`);
const members = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x)), '[]'::json)
   FROM (
     SELECT DISTINCT u.id, u.username, u.display_name, u.pfp, u.status, u.email
     FROM auth_users u
     JOIN echo_server_members sm ON sm.user_id = u.id AND sm.server_id = '${serverId}'
     WHERE u.id IN (${authorIds.map((id) => `'${id}'`).join(',') || 'NULL'})
        OR (
          u.pfp LIKE 'http%'
          AND u.is_guest IS NOT TRUE
        )
     ORDER BY u.display_name, u.username
   ) x;`,
);

const memberRoles = sqlJson<SqlRow[]>(
  db,
  `SELECT COALESCE(json_agg(row_to_json(x)), '[]'::json)
   FROM (
     SELECT user_id, role_id FROM echo_member_roles
     WHERE server_id = '${serverId}'
   ) x;`,
);

const roleIdsByUser = new Map<string, string[]>();
for (const row of memberRoles) {
  const uid = String(row.user_id);
  const rid = String(row.role_id);
  const list = roleIdsByUser.get(uid) ?? [];
  list.push(rid);
  roleIdsByUser.set(uid, list);
}

const roleIdToSeed = new Map<string, string>();
const seedRoles = roles.map((role, index) => {
  const discordId = String(role.id);
  const name = String(role.name || `role-${index}`);
  const seedId = `s5-role-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  roleIdToSeed.set(discordId, seedId);
  return {
    id: seedId,
    discordId,
    name,
    color:
      typeof role.color === 'string' && role.color ? role.color : undefined,
    hoist: role.hoist === true,
    position: index,
    managed: false,
    permissions: [] as string[],
  };
});

console.log(`Mirroring avatars for ${members.length} members…`);
const avatarByUser = new Map<string, string>();
await mapPool(members, 8, async (row) => {
  const id = String(row.id);
  const local = await downloadAvatar(id, String(row.pfp || ''));
  if (local) avatarByUser.set(id, local);
  return null;
});
console.log(`  downloaded ${avatarByUser.size} avatars`);

const seedMembers = [
  {
    id: 'self',
    name: 'Dev User',
    email: 'dev@echo.local',
    status: 'ONLINE' as const,
    role: 'you',
    roleIds: [],
    avatarSrc: '/echo/profile-self.jpg',
  },
  ...members.map((row) => {
    const id = String(row.id);
    const username = String(row.username || id);
    const display =
      String(row.display_name || '').trim() || username.replace(/^dsh_/, '');
    const roleIds = (roleIdsByUser.get(id) ?? [])
      .map((rid) => roleIdToSeed.get(rid))
      .filter((x): x is string => !!x);
    const topRole = seedRoles.find((r) => roleIds.includes(r.id));
    return {
      id,
      name: display,
      email: String(row.email || username).toLowerCase(),
      status: mapStatus(row.status),
      role: topRole?.name.toLowerCase(),
      roleIds,
      discordUserId: id,
      avatarSrc: avatarByUser.get(id),
    };
  }),
];

const reactionsByMessage = new Map<
  string,
  Array<{ emoji: string; userId: string; at: string }>
>();
for (const row of reactions) {
  const mid = String(row.message_id);
  const list = reactionsByMessage.get(mid) ?? [];
  list.push({
    emoji: String(row.emoji),
    userId: String(row.user_id),
    at: new Date(String(row.created_at)).toISOString(),
  });
  reactionsByMessage.set(mid, list);
}

function collapseReactions(
  rows: Array<{ emoji: string; userId: string; at: string }>,
) {
  const byEmoji = new Map<
    string,
    { emoji: string; count: number; userIds: string[]; firstReactionAt: string }
  >();
  for (const row of rows) {
    const cur = byEmoji.get(row.emoji);
    if (!cur) {
      byEmoji.set(row.emoji, {
        emoji: row.emoji,
        count: 1,
        userIds: [row.userId],
        firstReactionAt: row.at,
      });
    } else {
      cur.count += 1;
      if (!cur.userIds.includes(row.userId)) cur.userIds.push(row.userId);
      if (row.at < cur.firstReactionAt) cur.firstReactionAt = row.at;
    }
  }
  return [...byEmoji.values()];
}

function mapAttachments(raw: unknown, imageUrl: unknown, videoUrl: unknown) {
  const out: Array<{
    id: string;
    url: string;
    kind: 'image' | 'gif' | 'video' | 'audio' | 'document';
    filename?: string;
    mimeType?: string;
  }> = [];
  if (Array.isArray(raw)) {
    raw.forEach((item, index) => {
      if (!item || typeof item !== 'object') return;
      const o = item as Record<string, unknown>;
      const url = typeof o.url === 'string' ? toPublicMediaUrl(o.url) : '';
      if (!url) return;
      const kindRaw = String(o.kind || 'image');
      const kind =
        kindRaw === 'gif' ||
        kindRaw === 'video' ||
        kindRaw === 'audio' ||
        kindRaw === 'document'
          ? kindRaw
          : 'image';
      out.push({
        id: String(o.id || `att-${index}`),
        url,
        kind,
        filename: typeof o.filename === 'string' ? o.filename : undefined,
        mimeType: typeof o.mimeType === 'string' ? o.mimeType : undefined,
      });
    });
  }
  if (typeof imageUrl === 'string' && imageUrl) {
    const url = toPublicMediaUrl(imageUrl);
    if (url && !out.some((a) => a.url === url)) {
      out.push({ id: 'image-url', url, kind: 'image' });
    }
  }
  if (typeof videoUrl === 'string' && videoUrl) {
    const url = toPublicMediaUrl(videoUrl);
    if (url && !out.some((a) => a.url === url)) {
      out.push({ id: 'video-url', url, kind: 'video' });
    }
  }
  return out;
}

const discordChannelToSeed: Record<string, string> = {};
const discordCategoryToSeed: Record<string, string> = {};

const seedCategories = categories.map((cat) => {
  const id = categorySeedId(String(cat.name));
  discordCategoryToSeed[String(cat.id)] = id;
  return {
    id,
    discordId: String(cat.id),
    name: String(cat.name),
    position: Number(cat.position) || 0,
  };
});

const messagesByChannel = new Map<string, SqlRow[]>();
for (const msg of messages) {
  const cid = String(msg.channel_id);
  const list = messagesByChannel.get(cid) ?? [];
  list.push(msg);
  messagesByChannel.set(cid, list);
}

const seedChannels = channels.map((ch) => {
  const name = String(ch.name);
  const typeRaw = String(ch.type);
  const seedType =
    typeRaw === 'forum'
      ? 'forum'
      : typeRaw === 'voice' || typeRaw === 'stage'
        ? 'voice'
        : 'text';
  const id = channelSeedId(name, typeRaw);
  discordChannelToSeed[String(ch.id)] = id;
  const catId = ch.category_id
    ? discordCategoryToSeed[String(ch.category_id)]
    : null;
  const rows = messagesByChannel.get(String(ch.id)) ?? [];
  const seedMessages = rows.map((msg) => {
    const reply = msg.reply_to as { messageId?: string } | null;
    const replyToId =
      reply && typeof reply.messageId === 'string'
        ? reply.messageId
        : undefined;
    const reactionRows = reactionsByMessage.get(String(msg.id));
    const attachments = mapAttachments(
      msg.attachments,
      msg.image_url,
      msg.video_url,
    );
    return {
      id: String(msg.id),
      authorId: String(msg.author_id),
      text: String(msg.content || ''),
      timestamp: new Date(String(msg.created_at)).toISOString(),
      ...(msg.edited_at ? { edited: true } : {}),
      ...(replyToId ? { replyToId } : {}),
      ...(attachments.length ? { attachments } : {}),
      ...(reactionRows?.length
        ? { reactions: collapseReactions(reactionRows) }
        : {}),
    };
  });

  const topicKey = name.toLowerCase();
  return {
    id,
    name,
    type: seedType as 'text' | 'voice' | 'forum',
    discordId: String(ch.id),
    categoryId: catId ?? null,
    position: Number(ch.position) || 0,
    kind:
      typeRaw === 'stage'
        ? ('stage' as const)
        : seedType === 'voice'
          ? ('voice' as const)
          : seedType === 'forum'
            ? ('forum' as const)
            : ('text' as const),
    iconKey: String(ch.icon_key || '') || undefined,
    topic: TOPICS[topicKey] ?? TOPICS[name],
    welcome:
      seedType === 'voice'
        ? (WELCOMES[name] ?? WELCOMES[topicKey])
        : (WELCOMES[topicKey] ?? WELCOMES[name]),
    messages: seedType === 'voice' ? [] : seedMessages,
  };
});

const voiceSideChats: Record<string, (typeof seedChannels)[0]['messages']> = {};
for (const ch of channels) {
  if (String(ch.type) !== 'voice' && String(ch.type) !== 'stage') continue;
  const seedId = discordChannelToSeed[String(ch.id)]!;
  const rows = messagesByChannel.get(String(ch.id)) ?? [];
  voiceSideChats[seedId] = rows.map((msg) => ({
    id: String(msg.id),
    authorId: String(msg.author_id),
    text: String(msg.content || ''),
    timestamp: new Date(String(msg.created_at)).toISOString(),
  }));
}

const snapshot = {
  version: 2 as const,
  serverId: 's5',
  serverName: 'Echo',
  guild: {
    discordGuildId: serverId,
    description:
      String(server.description || '').trim() ||
      'Official Echo Server — private communication should stay private.',
    iconSrc: '/echo/seed/echo-guild-icon.png',
    bannerSrc: '/echo/banner-echo.jpg',
  },
  roles: seedRoles,
  categories: seedCategories,
  members: seedMembers,
  channels: seedChannels,
  forumPosts: [],
  voiceSideChats,
  mentionChannelNames: seedChannels.map((c) => c.name),
  importWarnings: [
    'Imported from live Official Echo Postgres (vanity=echo).',
    'Paper channel skipped (no paper view in echo-modern).',
    'Attachment media left on Echo CDN URLs.',
  ],
  idMaps: {
    discordRoleToSeed: Object.fromEntries(roleIdToSeed),
    discordChannelToSeed,
    discordCategoryToSeed,
    discordUserToSeed: Object.fromEntries(
      seedMembers.filter((m) => m.id !== 'self').map((m) => [m.id, m.id]),
    ),
  },
};

mkdirSync(OUT_DIR, { recursive: true });
const outPath = path.join(OUT_DIR, 'echo-s5.json');
writeFileSync(outPath, JSON.stringify(snapshot));
const msgCount = snapshot.channels.reduce((n, c) => n + c.messages.length, 0);
const sideCount = Object.values(snapshot.voiceSideChats).reduce(
  (n, rows) => n + rows.length,
  0,
);
console.log(
  `Wrote ${outPath}\n` +
    `  members: ${snapshot.members.length}\n` +
    `  roles: ${snapshot.roles.length}\n` +
    `  categories: ${snapshot.categories.length}\n` +
    `  channels: ${snapshot.channels.length}\n` +
    `  messages: ${msgCount} (+ ${sideCount} voice side)\n` +
    `  avatars: ${avatarByUser.size}`,
);
