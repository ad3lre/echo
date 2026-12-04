import { promises as fs } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd(), 'dist');
const banned = [
  'Dev User',
  'dev@echo.local',
  'demo-only',
  'demo ceremony',
  'Bridge idle — demo chrome only',
  'demo rows are still under All',
];

async function listFiles(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listFiles(abs)));
      continue;
    }
    if (!/\.(html|js|css)$/i.test(entry.name)) continue;
    out.push(abs);
  }
  return out;
}

async function main() {
  const files = await listFiles(root);
  const hits = [];
  for (const file of files) {
    const text = await fs.readFile(file, 'utf8');
    for (const needle of banned) {
      if (text.includes(needle)) hits.push({ file, needle });
    }
  }
  if (hits.length) {
    console.error('Production purity check failed. Banned demo markers found:');
    for (const hit of hits) {
      console.error(`- ${path.relative(root, hit.file)} :: "${hit.needle}"`);
    }
    process.exit(1);
  }
  console.log(
    `Production purity check passed (${files.length} assets scanned).`,
  );
}

void main();
