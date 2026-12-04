import { lookupChannelByName } from '../../channel-icons/channelDirectory';
import {
  getChannelIconVisual,
  type ChannelKindForIcon,
} from '../../channel-icons/channelIcons';
import { getTwemojiSrc } from '../emoji/twemoji';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function channelMentionInnerHtml(displayName: string): string {
  const entry = lookupChannelByName(displayName);
  const channel = {
    name: entry?.name ?? displayName,
    type: (entry?.type ?? 'text') as ChannelKindForIcon,
    iconKey: entry?.iconKey,
  };
  const visual = getChannelIconVisual(channel);
  const label = escapeHtml(displayName);
  if (visual.kind === 'emoji') {
    const src = getTwemojiSrc(visual.emoji);
    if (src) {
      return `<img class="ch-mention-glyph" src="${escapeHtml(src)}" alt="" draggable="false" />${label}`;
    }
    return `<span class="ch-mention-glyph is-emoji">${escapeHtml(visual.emoji)}</span>${label}`;
  }
  const invert = visual.kind === 'svg' ? ' is-invert' : '';
  return `<img class="ch-mention-glyph${invert}" src="${escapeHtml(visual.url)}" alt="" draggable="false" />${label}`;
}

/** Baseline demo names — extended at runtime via setMentionCatalogs. */
const BASE_USERS = [
  'Real Adel',
  'Madam Julia',
  'Moss Seeker',
  'RegulatorRift',
  'Bebofireboy',
  'You',
  'ixywas',
  'Cluster',
  'Aqualett',
  'Weenis',
  'Straum',
  'sebbie',
  'echote',
  'Danny',
  'debug',
  'yurik',
  'rakan',
  'Lucy',
  'Jonas',
  'Noah',
  'Mia',
  'Lea',
  'Aria',
  'Ken',
  'Rio',
  'Sam',
  'x2y',
];

const BASE_CHANNELS = [
  'archived chat',
  'Announcements',
  'announcements',
  'trailheads',
  'cartography',
  'constellations',
  'resources',
  'sketchbook',
  'afterglow',
  'launches',
  'shipping',
  'beacons',
  'runbooks',
  'mission',
  'Uptime',
  'uptime',
  'general',
  'polls',
  'Stage',
  'stage',
  'peaks',
  'orbit',
  'sparks',
  'product',
  'clouds',
  'quiet',
  'floats',
  'rhythm',
  'docks',
  'chat',
  'vc',
];

let userNames = [...BASE_USERS];
let channelNames = [...BASE_CHANNELS];
let viewerNames = ['You'];
let USER_RE = buildUserRe(userNames);
let CHANNEL_RE = buildChannelRe(channelNames);
let viewerRe = buildViewerRe(viewerNames);

function uniqueLongestFirst(names: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out.sort((a, b) => b.length - a.length);
}

function buildUserRe(names: string[]): RegExp {
  const alts = uniqueLongestFirst(names).map(escapeRegExp);
  const body = alts.length
    ? `Everyone|everyone|Here|here|Active|active|${alts.join('|')}`
    : 'Everyone|everyone|Here|here|Active|active';
  return new RegExp(`@(${body})\\b`, 'g');
}

function buildChannelRe(names: string[]): RegExp {
  const alts = uniqueLongestFirst(names).map(escapeRegExp);
  if (!alts.length) return /$unmatchable^/gi;
  return new RegExp(`#(${alts.join('|')})\\b`, 'gi');
}

function buildViewerRe(names: string[]): RegExp {
  const alts = uniqueLongestFirst(['everyone', 'here', 'active', ...names]).map(
    escapeRegExp,
  );
  return new RegExp(`@(${alts.join('|')})\\b`, 'i');
}

export type MentionCatalogInput = {
  userNames?: string[];
  channelNames?: string[];
  /** Display names that count as “you were mentioned”. */
  viewerNames?: string[];
};

/** Merge runtime roster / channel names into mention highlighters. */
export function setMentionCatalogs(input: MentionCatalogInput) {
  if (input.userNames?.length) {
    userNames = uniqueLongestFirst([...BASE_USERS, ...input.userNames]);
    USER_RE = buildUserRe(userNames);
  }
  if (input.channelNames?.length) {
    channelNames = uniqueLongestFirst([
      ...BASE_CHANNELS,
      ...input.channelNames,
    ]);
    CHANNEL_RE = buildChannelRe(channelNames);
  }
  if (input.viewerNames?.length) {
    viewerNames = uniqueLongestFirst(input.viewerNames);
    viewerRe = buildViewerRe(viewerNames);
  }
}

function isSpecialMention(name: string): boolean {
  const lower = name.toLowerCase();
  return lower === 'everyone' || lower === 'here' || lower === 'active';
}

/** Wrap @tags / #channels in already-safe HTML text (no further escaping). */
function wrapMentionsInText(text: string): string {
  if (!text.includes('@') && !text.includes('#')) return text;

  USER_RE.lastIndex = 0;
  CHANNEL_RE.lastIndex = 0;

  let out = text.replace(USER_RE, (full, name: string) => {
    const kind = isSpecialMention(name) ? 'special' : 'user';
    return `<span class="ch-mention ch-mention--${kind}">${full}</span>`;
  });

  out = out.replace(CHANNEL_RE, (_full, name: string) => {
    return `<span class="ch-mention ch-mention--channel">${channelMentionInnerHtml(name)}</span>`;
  });

  return out;
}

/**
 * After markdown/sanitize, turn plain `@tags` into highlights and `#channels`
 * into bubbles. Skips code/pre so fences stay literal.
 */
export function decorateMentionsInHtml(html: string): string {
  if (!html.includes('@') && !html.includes('#')) return html;

  const slots: string[] = [];
  let s = html.replace(/<(code|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, (match) => {
    const i = slots.length;
    slots.push(match);
    return `\0C${i}\0`;
  });

  s = s.replace(/>([^<]+)</g, (_, text: string) => {
    return `>${wrapMentionsInText(text)}<`;
  });

  return s.replace(/\0C(\d+)\0/g, (_, idx: string) => {
    const i = Number(idx);
    return slots[i] ?? '';
  });
}

/** True when the message should get the amber “you were mentioned” wash. */
export function messageMentionsViewer(text: string): boolean {
  return viewerRe.test(text);
}
