import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Vite-less shim for publicAsset during seed dump.
(globalThis as { __VITE_ENV__?: { BASE_URL: string } }).__VITE_ENV__ = {
  BASE_URL: '/echo/',
};

// Patch import.meta.env via tsx is awkward; use dynamic compile through Vite instead.
import { createServer } from 'vite';
import path from 'node:path';

const root = process.cwd();
const server = await createServer({
  root,
  configFile: path.join(root, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false },
});
try {
  const mod = await server.ssrLoadModule('/src/seed/echo/buildEchoSnapshot.ts');
  const snap = mod.buildEchoSnapshot();
  mkdirSync(path.join(root, 'public/seed'), { recursive: true });
  const out = path.join(root, 'public/seed/echo-s5.json');
  writeFileSync(out, JSON.stringify(snap, null, 2));
  const msgCount = snap.channels.reduce(
    (n: number, c: { messages: unknown[] }) => n + c.messages.length,
    0,
  );
  console.log(
    `Wrote ${out} (${snap.members.length} members, ${snap.channels.length} channels, ${msgCount} messages)`,
  );
} finally {
  await server.close();
}
