/**
 * PM2 entry helper: free a TCP port (stale orphan from a previous PM2/daemon
 * lose-track) then exec the real process. Without this, echo-backend / echo-web
 * crash-loop on EADDRINUSE while an orphan keeps serving the old stack.
 *
 * Usage (from repo root or app cwd):
 *   bun server/ops/scripts/pm2-claim-and-run.mjs --port 3000 -- bun dist/.../index.js
 *   bun server/ops/scripts/pm2-claim-and-run.mjs --port 4173 -- bun x vite preview ...
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');

function parseArgs(argv) {
  const out = { port: null, cmd: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--') {
      out.cmd = argv.slice(i + 1);
      break;
    }
    if (a === '--port') {
      out.port = Number(argv[++i]);
      continue;
    }
    throw new Error(`[pm2-claim-and-run] unknown arg: ${a}`);
  }
  return out;
}

function claimPort(port) {
  const killer = path.join(here, 'kill-dev-ports.mjs');
  if (!fs.existsSync(killer)) {
    throw new Error(`[pm2-claim-and-run] missing ${killer}`);
  }
  console.log(`[pm2-claim-and-run] claiming TCP ${port}`);
  const r = spawnSync(process.execPath, [killer], {
    cwd: repoRoot,
    env: { ...process.env, ECHO_FREE_PORTS: String(port) },
    stdio: 'inherit',
  });
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(`[pm2-claim-and-run] kill-dev-ports exited ${r.status}`);
  }
}

function main() {
  const { port, cmd } = parseArgs(process.argv.slice(2));
  if (!Number.isFinite(port) || port <= 0) {
    throw new Error('[pm2-claim-and-run] --port <n> is required');
  }
  if (!cmd.length) {
    throw new Error('[pm2-claim-and-run] command after -- is required');
  }

  claimPort(port);

  const child = spawn(cmd[0], cmd.slice(1), {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
  });
  const forward = (sig) => {
    try {
      child.kill(sig);
    } catch {
      /* ignore */
    }
  };
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(sig, () => forward(sig));
  }
  child.on('error', (err) => {
    console.error('[pm2-claim-and-run] spawn failed', err);
    process.exit(1);
  });
  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 1);
  });
}

try {
  main();
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
