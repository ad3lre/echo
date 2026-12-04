/**
 * Pull latest Discord PFPs for Official Echo members still on default / import stubs.
 *
 * Uses DISCORD_BOT_TOKEN from ../echo/.env, fetches guild members from the Official
 * Echo Discord server, downloads custom avatars into public/seed/avatars/, and
 * updates auth_users.pfp + echo-s5.json.
 *
 *   bun scripts/refresh-discord-pfps.mts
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
const SEED_PATH = path.join(OUT_DIR, 'echo-s5.json');
/** Echo app server snowflake (vanity=echo). */
const ECHO_SERVER_ID = '1499816749103710208';
/** Discord guild bridged to Official Echo. */
const DISCORD_GUILD_ID = '1474893318419775539';

function loadEnvToken(): string {
  if (process.env.DISCORD_BOT_TOKEN?.trim()) {
    return process.env.DISCORD_BOT_TOKEN.trim();
  }
  const envPath = path.resolve(root, '../echo/.env');
  if (!existsSync(envPath)) throw new Error('DISCORD_BOT_TOKEN missing');
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*DISCORD_BOT_TOKEN\s*=\s*(.+)\s*$/);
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
  throw new Error('DISCORD_BOT_TOKEN not found in ../echo/.env');
}

function loadDatabaseUrl(): string {
  if (process.env.DATABASE_URL?.trim()) return process.env.DATABASE_URL.trim();
  const envPath = path.resolve(root, '../echo/.env');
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
  throw new Error('DATABASE_URL missing');
}

function parseDatabaseUrl(url: string) {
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
  process.env.PGPASSWORD = db.password;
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
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  ).trim();
  return JSON.parse(out || 'null') as T;
}

function sqlExec(db: ReturnType<typeof parseDatabaseUrl>, query: string) {
  process.env.PGPASSWORD = db.password;
  execFileSync(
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
      '-c',
      query,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
}

function isDefaultishPfp(pfp: string | null | undefined): boolean {
  const raw = (pfp ?? '').trim();
  if (!raw) return true;
  if (raw.startsWith('data:')) return true;
  if (/embed\/avatars/i.test(raw)) return true;
  if (/\/avatars\/soft\//i.test(raw)) return true;
  // Import-time Discord mirrors — refresh to latest Discord CDN.
  if (/discord-import/i.test(raw)) return true;
  return false;
}

function discordAvatarCdn(
  discordUserId: string,
  avatarHash: string,
  size = 256,
): string {
  const ext = avatarHash.startsWith('a_') ? 'gif' : 'webp';
  return `https://cdn.discordapp.com/avatars/${discordUserId}/${avatarHash}.${ext}?size=${size}`;
}

async function discordGet<T>(
  token: string,
  apiPath: string,
): Promise<
  { ok: true; data: T } | { ok: false; status: number; body: string }
> {
  const res = await fetch(`https://discord.com/api/v10${apiPath}`, {
    headers: {
      Authorization: `Bot ${token}`,
      'User-Agent': 'EchoModernPfpRefresh/1.0',
    },
  });
  const body = await res.text();
  if (!res.ok)
    return { ok: false, status: res.status, body: body.slice(0, 400) };
  return { ok: true, data: JSON.parse(body) as T };
}

type DiscordUser = {
  id: string;
  username: string;
  global_name?: string | null;
  avatar: string | null;
};

async function fetchAllGuildMembers(
  token: string,
  guildId: string,
): Promise<DiscordUser[]> {
  const all: DiscordUser[] = [];
  let after: string | undefined;
  for (let page = 0; page < 50; page++) {
    const qs = new URLSearchParams({ limit: '1000' });
    if (after) qs.set('after', after);
    const result = await discordGet<Array<{ user: DiscordUser }>>(
      token,
      `/guilds/${guildId}/members?${qs}`,
    );
    if (!result.ok) {
      throw new Error(`guild members failed ${result.status}: ${result.body}`);
    }
    const batch = result.data;
    if (!batch.length) break;
    for (const row of batch) all.push(row.user);
    after = batch[batch.length - 1]!.user.id;
    if (batch.length < 1000) break;
    await new Promise((r) => setTimeout(r, 350));
  }
  return all;
}

async function downloadAvatar(
  echoUserId: string,
  url: string,
): Promise<string | undefined> {
  mkdirSync(AVATAR_DIR, { recursive: true });
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'EchoModernPfpRefresh/1.0' },
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok || !res.body) return undefined;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > 400_000) return undefined;
    const ct = res.headers.get('content-type') || '';
    const ext = ct.includes('gif')
      ? '.gif'
      : ct.includes('png')
        ? '.png'
        : ct.includes('jpeg') || ct.includes('jpg')
          ? '.jpg'
          : '.webp';
    // Remove previous extensions for this user.
    for (const old of ['.webp', '.png', '.jpg', '.gif']) {
      const prev = path.join(AVATAR_DIR, `${echoUserId}${old}`);
      if (existsSync(prev) && old !== ext) {
        try {
          const { unlinkSync } = await import('node:fs');
          unlinkSync(prev);
        } catch {
          /* ignore */
        }
      }
    }
    const file = path.join(AVATAR_DIR, `${echoUserId}${ext}`);
    await pipeline(
      Readable.fromWeb(res.body as never),
      createWriteStream(file),
    );
    return `/echo/seed/avatars/${echoUserId}${ext}`;
  } catch {
    return undefined;
  }
}

type Candidate = {
  userId: string;
  pfp: string;
  displayName: string;
  username: string;
  discordUserId: string;
  shadowAvatar: string;
};

const token = loadEnvToken();
const db = parseDatabaseUrl(loadDatabaseUrl());

console.log('Validating bot token…');
const me = await discordGet<{ id: string; username: string }>(
  token,
  '/users/@me',
);
if (!me.ok) throw new Error(`Bot token invalid: ${me.status} ${me.body}`);
console.log(`  bot @${me.data.username} (${me.data.id})`);

console.log('Loading Discord-linked Official Echo members…');
const candidates =
  sqlJson<Candidate[] | null>(
    db,
    `SELECT COALESCE(json_agg(row_to_json(t)), '[]'::json) FROM (
       SELECT
         u.id::text AS "userId",
         TRIM(COALESCE(u.pfp, '')) AS pfp,
         COALESCE(NULLIF(TRIM(u.display_name), ''), NULLIF(TRIM(u.username), ''), 'user') AS "displayName",
         COALESCE(NULLIF(TRIM(u.username), ''), '') AS username,
         COALESCE(s.discord_user_id, l.discord_user_id)::text AS "discordUserId",
         TRIM(COALESCE(s.avatar_url, '')) AS "shadowAvatar"
       FROM auth_users u
       JOIN echo_server_members sm
         ON sm.user_id = u.id AND sm.server_id = '${ECHO_SERVER_ID}'
       LEFT JOIN echo_discord_shadow_users s ON s.shadow_user_id = u.id
       LEFT JOIN auth_discord_user_links l ON l.user_id = u.id
       WHERE COALESCE(s.discord_user_id, l.discord_user_id) IS NOT NULL
       ORDER BY u.id
     ) t;`,
  ) ?? [];

const seedMissingIds = new Set<string>();
if (existsSync(SEED_PATH)) {
  const seed = JSON.parse(readFileSync(SEED_PATH, 'utf8')) as {
    members: Array<{ id: string; avatarSrc?: string }>;
  };
  for (const m of seed.members ?? []) {
    if (!m.avatarSrc || /soft\/|embed\/avatars/i.test(m.avatarSrc)) {
      seedMissingIds.add(m.id);
    }
  }
}

const needing = candidates.filter(
  (row) =>
    isDefaultishPfp(row.pfp) ||
    !row.shadowAvatar ||
    seedMissingIds.has(row.userId),
);
console.log(
  `  ${candidates.length} discord-linked, ${needing.length} candidates for refresh`,
);

console.log(`Fetching Discord guild members for ${DISCORD_GUILD_ID}…`);
const guildUsers = await fetchAllGuildMembers(token, DISCORD_GUILD_ID);
const byDiscordId = new Map(guildUsers.map((u) => [u.id, u] as const));
const byUsername = new Map(
  guildUsers.map((u) => [u.username.toLowerCase(), u] as const),
);
console.log(
  `  ${guildUsers.length} guild members (${guildUsers.filter((u) => u.avatar).length} custom avatars)`,
);

let updatedDb = 0;
let mirrored = 0;
let stillDefault = 0;
let missingOnDiscord = 0;
let skippedNoCustom = 0;
const seedAvatarByUser = new Map<string, string>();

async function applyAvatar(
  echoUserId: string,
  discordUserId: string,
  avatarHash: string,
) {
  const cdn = discordAvatarCdn(discordUserId, avatarHash, 256);
  const esc = cdn.replace(/'/g, "''");
  sqlExec(
    db,
    `UPDATE auth_users SET pfp = '${esc}', updated_at = NOW() WHERE id = '${echoUserId}';`,
  );
  // Keep shadow hash in sync when present.
  sqlExec(
    db,
    `UPDATE echo_discord_shadow_users SET avatar_url = '${avatarHash.replace(/'/g, "''")}' WHERE shadow_user_id = '${echoUserId}';`,
  );
  updatedDb += 1;
  const local = await downloadAvatar(echoUserId, cdn);
  seedAvatarByUser.set(echoUserId, local ?? cdn);
  if (local) mirrored += 1;
}

for (const row of needing) {
  let discordUser = byDiscordId.get(row.discordUserId);
  if (!discordUser) {
    const userRes = await discordGet<DiscordUser>(
      token,
      `/users/${row.discordUserId}`,
    );
    if (userRes.ok) discordUser = userRes.data;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!discordUser) {
    missingOnDiscord += 1;
    continue;
  }
  if (!discordUser.avatar) {
    stillDefault += 1;
    skippedNoCustom += 1;
    continue;
  }
  await applyAvatar(row.userId, row.discordUserId, discordUser.avatar);
  await new Promise((r) => setTimeout(r, 80));
}

// Username match for seed members still missing avatars (guests without discord link).
if (existsSync(SEED_PATH)) {
  const seed = JSON.parse(readFileSync(SEED_PATH, 'utf8')) as {
    members: Array<{
      id: string;
      name?: string;
      email?: string;
      avatarSrc?: string;
    }>;
  };
  const linkedIds = new Set(candidates.map((c) => c.userId));
  let usernameMatched = 0;
  for (const member of seed.members ?? []) {
    if (member.id === 'self') continue;
    if (member.avatarSrc && !/soft\//i.test(member.avatarSrc)) continue;
    if (linkedIds.has(member.id) && seedAvatarByUser.has(member.id)) continue;

    const dbUser = sqlJson<{ username: string; display_name: string } | null>(
      db,
      `SELECT row_to_json(t) FROM (
         SELECT username, display_name FROM auth_users WHERE id = '${member.id}' LIMIT 1
       ) t;`,
    );
    const uname = (dbUser?.username || '').replace(/^guest_/, '').toLowerCase();
    const guesses = [
      uname,
      (member.name || '').toLowerCase().replace(/\s+/g, ''),
      (dbUser?.display_name || '').toLowerCase().replace(/\s+/g, ''),
    ].filter(Boolean);

    let hit: DiscordUser | undefined;
    for (const g of guesses) {
      hit = byUsername.get(g);
      if (hit?.avatar) break;
      hit = undefined;
    }
    if (!hit?.avatar) continue;

    await applyAvatar(member.id, hit.id, hit.avatar);
    usernameMatched += 1;
    await new Promise((r) => setTimeout(r, 80));
  }
  console.log(`Username-matched ${usernameMatched} seed members without links`);
}

console.log(
  `DB updated ${updatedDb}, mirrored ${mirrored}, still Discord-default ${stillDefault}, not visible ${missingOnDiscord}`,
);

if (existsSync(SEED_PATH) && seedAvatarByUser.size) {
  const seed = JSON.parse(readFileSync(SEED_PATH, 'utf8')) as {
    members: Array<{ id: string; avatarSrc?: string }>;
  };
  let patched = 0;
  for (const member of seed.members ?? []) {
    const next = seedAvatarByUser.get(member.id);
    if (!next) continue;
    if (member.avatarSrc === next) continue;
    member.avatarSrc = next;
    patched += 1;
  }
  writeFileSync(SEED_PATH, JSON.stringify(seed));
  console.log(`Patched ${patched} members in echo-s5.json`);
}

console.log('Done.');
