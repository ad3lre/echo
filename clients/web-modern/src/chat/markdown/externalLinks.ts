/**
 * Echo-parity external links: clean host/path labels + Google favicons
 * (same treatment as profile bios / message-md-external-link).
 */

export const BIO_URL_RE = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;

const TRAILING_URL_PUNCT = /[.,;:!?)]+$/;

export type BioTextSegment =
  | { type: 'text'; value: string }
  | { type: 'link'; href: string; display: string; faviconDomain: string };

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function trimBioUrlTrailingPunctuation(raw: string): {
  url: string;
  trailing: string;
} {
  let url = raw;
  let trailing = '';
  for (;;) {
    const match = url.match(TRAILING_URL_PUNCT);
    if (!match) break;
    const punct = match[0]!;
    if (
      punct.includes(')') &&
      (url.match(/\(/g)?.length ?? 0) >= (url.match(/\)/g)?.length ?? 0)
    ) {
      break;
    }
    trailing = punct + trailing;
    url = url.slice(0, -punct.length);
  }
  return { url, trailing };
}

/** Returns normalized http(s) href or null when the token is not a safe external URL. */
export function normalizeBioLinkHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** Visible label: host + path (+ query/hash), no scheme; truncated when long. */
export function formatBioLinkDisplay(href: string, maxLength = 56): string {
  try {
    const url = new URL(href);
    let path = url.pathname;
    if (path === '/') path = '';
    else if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    const display = `${url.host}${path}${url.search}${url.hash}`;
    if (display.length <= maxLength) return display;
    return `${display.slice(0, Math.max(1, maxLength - 1))}…`;
  } catch {
    const stripped = href.replace(/^https?:\/\//i, '');
    if (stripped.length <= maxLength) return stripped;
    return `${stripped.slice(0, Math.max(1, maxLength - 1))}…`;
  }
}

/** Google favicon service; null when hostname cannot be resolved. */
export function bioLinkFaviconUrl(href: string): string | null {
  try {
    const host = new URL(href).hostname;
    if (!host) return null;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`;
  } catch {
    return null;
  }
}

export function parseBioTextSegments(text: string): BioTextSegment[] {
  if (!text) return [];
  const segments: BioTextSegment[] = [];
  const re = new RegExp(BIO_URL_RE.source, BIO_URL_RE.flags);
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const start = match.index;
    if (start > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, start) });
    }
    const raw = match[0];
    const { url, trailing } = trimBioUrlTrailingPunctuation(raw);
    const href = normalizeBioLinkHref(url);
    if (href) {
      segments.push({
        type: 'link',
        href,
        display: formatBioLinkDisplay(href),
        faviconDomain: new URL(href).hostname,
      });
      if (trailing) segments.push({ type: 'text', value: trailing });
    } else {
      segments.push({ type: 'text', value: raw });
    }
    lastIndex = start + raw.length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return segments.length > 0 ? segments : [{ type: 'text', value: text }];
}

function anchorLinkTextIsOnlyUrl(
  href: string,
  anchor: HTMLAnchorElement,
): boolean {
  let text = '';
  for (const node of anchor.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += (node as Text).data ?? '';
    } else {
      return false;
    }
  }
  text = text.trim();
  if (!text) return false;
  if (text === href) return true;
  try {
    const hrefUrl = new URL(href);
    if (hrefUrl.protocol !== 'http:' && hrefUrl.protocol !== 'https:') {
      return false;
    }
    const textUrl = new URL(text);
    return textUrl.href === hrefUrl.href;
  } catch {
    return false;
  }
}

/** Ensure http(s) anchors open safely in a new tab. */
export function ensureExternalLinkTargets(html: string): string {
  if (!html.includes('<a')) return html;
  return html.replace(
    /<a\s+href=/gi,
    '<a target="_blank" rel="noopener noreferrer" href=',
  );
}

/**
 * When link text is the URL itself (GFM autolinks), show host/path + favicon.
 */
export function applyMessageExternalLinkBioPresentation(html: string): string {
  if (!html.includes('<a') && !html.includes('<A')) return html;
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html;
  }
  try {
    const doc = new DOMParser().parseFromString(
      `<div id="echo-md-external-links">${html}</div>`,
      'text/html',
    );
    const root = doc.getElementById('echo-md-external-links');
    if (!root) return html;
    const anchors = root.querySelectorAll(
      'a[href^="http://"], a[href^="https://"]',
    );
    for (const node of anchors) {
      const anchor = node as HTMLAnchorElement;
      const href = anchor.getAttribute('href');
      if (!href) continue;
      try {
        const parsed = new URL(href);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          continue;
        }
      } catch {
        continue;
      }
      if (!anchorLinkTextIsOnlyUrl(href, anchor)) continue;
      const fav = bioLinkFaviconUrl(href);
      const label = escapeHtml(formatBioLinkDisplay(href));
      const favSafe = fav ? escapeAttr(fav) : '';
      const imgHtml = favSafe
        ? `<img class="message-md-external-link__favicon" src="${favSafe}" alt="" loading="lazy" decoding="async" width="14" height="14" />`
        : '';
      const existing = anchor.getAttribute('class')?.trim();
      anchor.setAttribute(
        'class',
        [existing, 'message-md-external-link'].filter(Boolean).join(' '),
      );
      if (!anchor.getAttribute('target')) {
        anchor.setAttribute('target', '_blank');
      }
      if (!anchor.getAttribute('rel')) {
        anchor.setAttribute('rel', 'noopener noreferrer');
      }
      anchor.innerHTML = `${imgHtml}<span class="message-md-external-link__label">${label}</span>`;
    }
    return root.innerHTML;
  } catch {
    return html;
  }
}
