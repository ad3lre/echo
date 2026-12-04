/**
 * Dev/preview middleware: resolve Tenor / Klipy share URLs → direct GIF media.
 * Mounted at `${base}api/gif-unfurl?url=…`
 */
import type { Plugin, Connect } from 'vite';

function tenorGifFromThumbnail(thumbnailUrl: string): string | null {
  try {
    const u = new URL(thumbnailUrl);
    u.pathname = u.pathname
      .replace(/AAAAN/i, 'AAAAC')
      .replace(/AAAAe/i, 'AAAAC')
      .replace(/\.png$/i, '.gif');
    if (!/\.gif$/i.test(u.pathname)) {
      u.pathname = u.pathname.replace(/\.[a-z0-9]+$/i, '.gif');
    }
    return u.href;
  } catch {
    return null;
  }
}

async function resolveTenor(shareUrl: string): Promise<string | null> {
  const res = await fetch(
    `https://tenor.com/oembed?url=${encodeURIComponent(shareUrl)}`,
    { headers: { 'User-Agent': 'EchoModernGifUnfurl/1.0' } },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { thumbnail_url?: string };
  if (!data.thumbnail_url) return null;
  return tenorGifFromThumbnail(data.thumbnail_url);
}

async function resolveKlipy(shareUrl: string): Promise<string | null> {
  const res = await fetch(shareUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    redirect: 'follow',
  });
  if (!res.ok) return null;
  const html = await res.text();
  // Prefer explicit gif og:image
  const gifMeta =
    html.match(
      /property=["']og:image["'][^>]+content=["']([^"']+\.gif[^"']*)["']/i,
    ) ||
    html.match(
      /content=["']([^"']+\.gif[^"']*)["'][^>]+property=["']og:image["']/i,
    ) ||
    html.match(
      /property=["']og:image["']\s+content=["']([^"']+\.gif[^"']*)["']/i,
    );
  if (gifMeta?.[1]) return gifMeta[1];
  const anyGif = html.match(/https:\/\/static\d*\.klipy\.com\/[^"'<\s]+\.gif/i);
  return anyGif?.[0] ?? null;
}

async function resolveShare(shareUrl: string): Promise<{
  mediaUrl: string | null;
  provider: string | null;
}> {
  let parsed: URL;
  try {
    parsed = new URL(shareUrl);
  } catch {
    return { mediaUrl: null, provider: null };
  }
  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  if (host === 'tenor.com' || host.endsWith('.tenor.com')) {
    return { mediaUrl: await resolveTenor(shareUrl), provider: 'tenor' };
  }
  if (host === 'klipy.com' || host.endsWith('.klipy.com')) {
    return { mediaUrl: await resolveKlipy(shareUrl), provider: 'klipy' };
  }
  if (
    host === 'giphy.com' ||
    host.endsWith('.giphy.com') ||
    host === 'gph.is'
  ) {
    const leaf = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    const idMatch = leaf.match(/([A-Za-z0-9]+)$/);
    if (idMatch?.[1]) {
      return {
        mediaUrl: `https://media.giphy.com/media/${idMatch[1]}/giphy.gif`,
        provider: 'giphy',
      };
    }
  }
  return { mediaUrl: null, provider: null };
}

function createHandler(basePath: string): Connect.NextHandleFunction {
  const route = `${basePath.replace(/\/?$/, '/')}api/gif-unfurl`;
  return async (req, res, next) => {
    try {
      const rawUrl = req.url ?? '';
      if (!rawUrl.startsWith(route) && !rawUrl.startsWith('/api/gif-unfurl')) {
        next();
        return;
      }
      const full = new URL(rawUrl, 'http://127.0.0.1');
      const target = full.searchParams.get('url');
      if (!target) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'missing url' }));
        return;
      }
      const result = await resolveShare(target);
      res.statusCode = result.mediaUrl ? 200 : 404;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(JSON.stringify(result));
    } catch (error) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: error instanceof Error ? error.message : 'unfurl failed',
        }),
      );
    }
  };
}

export function gifUnfurlPlugin(): Plugin {
  return {
    name: 'echo-gif-unfurl',
    configureServer(server) {
      const base = server.config.base || '/';
      server.middlewares.use(createHandler(base));
    },
    configurePreviewServer(server) {
      const base = server.config.base || '/';
      server.middlewares.use(createHandler(base));
    },
  };
}
