/**
 * Discord export → public/seed/echo-s5.json (SeedSnapshot v2).
 *
 * Usage:
 *   npm run seed:discord-import
 *   npm run seed:discord-import -- --bundle path/to/export
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const root = process.cwd();
const args = process.argv.slice(2);
const bundleFlag = args.indexOf('--bundle');
const bundleArg =
  bundleFlag >= 0 && args[bundleFlag + 1]
    ? path.resolve(args[bundleFlag + 1]!)
    : null;

const defaultFixture = path.join(root, 'fixtures/discord/echo-official');
const defaultEchoExport = path.resolve(
  root,
  '../echo/bot/exports/Echo _ The Better Discord_1474893318419775539',
);

function resolveBundleDir(): string {
  if (bundleArg) {
    if (!existsSync(path.join(bundleArg, 'manifest.json'))) {
      throw new Error(`No manifest.json in --bundle ${bundleArg}`);
    }
    return bundleArg;
  }
  for (const candidate of [defaultFixture, defaultEchoExport]) {
    if (existsSync(path.join(candidate, 'manifest.json'))) return candidate;
  }
  throw new Error(
    'No Discord export found. Pass --bundle <dir> or add fixtures/discord/echo-official.',
  );
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false },
});

try {
  const bundleDir = resolveBundleDir();
  const loadMod = await server.ssrLoadModule(
    '/src/seed/discord/loadDiscordBundle.ts',
  );
  const convertMod = await server.ssrLoadModule(
    '/src/seed/discord/bundleToSeedSnapshot.ts',
  );

  const guildIconCandidate = path.join(bundleDir, 'assets', 'guild_icon.png');
  const forumPath = path.join(bundleDir, 'forum_posts.json');
  const bundle = loadMod.assembleDiscordBundle({
    dir: bundleDir,
    guild: readJson(path.join(bundleDir, 'guild.json')),
    roles: readJson(path.join(bundleDir, 'roles.json')),
    channels: readJson(path.join(bundleDir, 'channels.json')),
    membersJsonl: readFileSync(path.join(bundleDir, 'members.jsonl'), 'utf8'),
    overwritesJsonl: existsSync(path.join(bundleDir, 'overwrites.jsonl'))
      ? readFileSync(path.join(bundleDir, 'overwrites.jsonl'), 'utf8')
      : '',
    forumPosts: existsSync(forumPath) ? readJson(forumPath) : [],
    manifest: readJson(path.join(bundleDir, 'manifest.json')),
    guildIconPath: existsSync(guildIconCandidate)
      ? guildIconCandidate
      : undefined,
  });

  const snap = convertMod.discordBundleToSeedSnapshot(bundle, {
    guildIconPublicSrc: '/echo/seed/echo-guild-icon.png',
    keepCuratedExtras: true,
    mergeCuratedMessages: true,
  });

  const outDir = path.join(root, 'public/seed');
  mkdirSync(outDir, { recursive: true });

  if (bundle.guildIconPath && existsSync(bundle.guildIconPath)) {
    copyFileSync(
      bundle.guildIconPath,
      path.join(outDir, 'echo-guild-icon.png'),
    );
  }

  const out = path.join(outDir, 'echo-s5.json');
  writeFileSync(out, JSON.stringify(snap, null, 2));

  const msgCount = snap.channels.reduce(
    (n: number, c: { messages: unknown[] }) => n + c.messages.length,
    0,
  );
  console.log(
    `Imported Discord bundle → ${out}\n` +
      `  source: ${bundleDir}\n` +
      `  members: ${snap.members.length}\n` +
      `  roles: ${snap.roles?.length ?? 0}\n` +
      `  categories: ${snap.categories?.length ?? 0}\n` +
      `  channels: ${snap.channels.length}\n` +
      `  forumPosts: ${snap.forumPosts?.length ?? 0}\n` +
      `  messages: ${msgCount}\n` +
      `  warnings: ${(snap.importWarnings ?? []).join('; ') || 'none'}`,
  );
} finally {
  await server.close();
}
