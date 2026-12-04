import type { PresenceStatus } from '../avatars';
import { searchEmojis } from './emoji/emojiData';
import type { EmojiEntry } from './emoji/emojiTypes';
import { getRecentlyUsedEntries } from './emoji/recentlyUsed';
import { filterSlashCommands, type SlashCommand } from './slashCommands';

export type MentionSuggestion = {
  id: string;
  name: string;
  kind: 'user' | 'role' | 'special';
  aliases?: string[];
  avatarSrc?: string;
  status?: PresenceStatus;
  roleColor?: string;
  email?: string;
};

export type ChannelSuggestion = {
  id: string;
  name: string;
  type?: 'text' | 'voice' | 'forum';
  iconKey?: string;
};

export type { SlashCommand };
export type { EmojiEntry };

export type ComposerSuggestMode = 'mention' | 'channel' | 'slash' | 'emoji';

export type ComposerSuggestState = {
  mode: ComposerSuggestMode;
  start: number;
  query: string;
};

const SUGGESTION_LIMIT = 8;
const MENTION_QUERY = /^[a-zA-Z0-9_]*$/;
const EMOJI_QUERY = /^[a-zA-Z0-9_+-]*$/;
const CHANNEL_TRIGGER = /(?:^|\s)#([a-zA-Z0-9][a-zA-Z0-9_-]*)$/;
const SLASH_TRIGGER = /^\/([a-zA-Z0-9_-]*)$/;
const QUERY_TAIL_MENTION = /[a-zA-Z0-9_]/;
const QUERY_TAIL_CHANNEL = /[a-zA-Z0-9_-]/;
const QUERY_TAIL_SLASH = /[a-zA-Z0-9_-]/;
const QUERY_TAIL_EMOJI = /[a-zA-Z0-9_+-]/;

function normalizeToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s._-]+/g, '');
}

export function findMentionTrigger(
  text: string,
  cursor: number,
): { start: number; query: string } | null {
  if (cursor < 0 || cursor > text.length) return null;
  const before = text.slice(0, cursor);
  const at = before.lastIndexOf('@');
  if (at < 0) return null;
  const query = before.slice(at + 1);
  if (!MENTION_QUERY.test(query)) return null;
  if (at === 0) return { start: at, query };
  const prev = before[at - 1]!;
  if (/\s/.test(prev)) return { start: at, query };
  return null;
}

export function findChannelTrigger(
  text: string,
  cursor: number,
): { start: number; query: string } | null {
  if (cursor < 0 || cursor > text.length) return null;
  const before = text.slice(0, cursor);
  const match = before.match(CHANNEL_TRIGGER);
  if (!match) return null;
  const leadingWhitespaceLength = match[0].startsWith('#') ? 0 : 1;
  const start = cursor - match[0].length + leadingWhitespaceLength;
  return { start, query: match[1] ?? '' };
}

/** Slash commands only when the whole field is `/query` (Echo-style). */
export function findSlashTrigger(
  text: string,
  cursor: number,
): { start: number; query: string } | null {
  if (cursor < 0 || cursor > text.length) return null;
  const before = text.slice(0, cursor);
  const match = before.match(SLASH_TRIGGER);
  if (!match) return null;
  if (cursor < text.length && !/\s/.test(text[cursor] ?? '')) return null;
  return { start: 0, query: match[1] ?? '' };
}

/** `:shortcode` / `:partial` emoji suggest (Discord-style). */
export function findEmojiTrigger(
  text: string,
  cursor: number,
): { start: number; query: string } | null {
  if (cursor < 0 || cursor > text.length) return null;
  const before = text.slice(0, cursor);
  const colon = before.lastIndexOf(':');
  if (colon < 0) return null;
  const query = before.slice(colon + 1);
  if (!EMOJI_QUERY.test(query)) return null;
  if (colon > 0) {
    const prev = before[colon - 1]!;
    if (!/\s/.test(prev)) return null;
  }
  return { start: colon, query };
}

export function detectComposerSuggest(
  text: string,
  cursor: number,
): ComposerSuggestState | null {
  const slash = findSlashTrigger(text, cursor);
  if (slash) {
    return { mode: 'slash', start: slash.start, query: slash.query };
  }
  // Prefer channel when both could match (rare); check channel first since
  // `#` is less ambiguous mid-word than bare `@`.
  const channel = findChannelTrigger(text, cursor);
  if (channel) {
    return { mode: 'channel', start: channel.start, query: channel.query };
  }
  const mention = findMentionTrigger(text, cursor);
  if (mention) {
    return { mode: 'mention', start: mention.start, query: mention.query };
  }
  const emoji = findEmojiTrigger(text, cursor);
  if (emoji) {
    return { mode: 'emoji', start: emoji.start, query: emoji.query };
  }
  return null;
}

function mentionMatches(option: MentionSuggestion, queryRaw: string): boolean {
  const q = normalizeToken(queryRaw);
  if (!q) return true;
  const candidates = [
    option.name,
    ...(option.aliases ?? []),
    option.email ?? '',
  ]
    .map((value) => value.trim())
    .filter(Boolean);
  return candidates.some((candidate) =>
    normalizeToken(candidate).startsWith(q),
  );
}

function channelMatches(option: ChannelSuggestion, queryRaw: string): boolean {
  const q = queryRaw.trim().toLowerCase();
  if (!q) return true;
  return (
    option.name.toLowerCase().includes(q) || option.id.toLowerCase().includes(q)
  );
}

export function filterMentionSuggestions(
  options: MentionSuggestion[],
  query: string,
): MentionSuggestion[] {
  const filtered = options.filter((option) => mentionMatches(option, query));
  const specials = filtered.filter((option) => option.kind === 'special');
  const roles = filtered
    .filter((option) => option.kind === 'role')
    .sort((a, b) => a.name.localeCompare(b.name));
  const users = filtered
    .filter((option) => option.kind === 'user')
    .sort((a, b) => {
      const aOff = a.status === 'OFFLINE';
      const bOff = b.status === 'OFFLINE';
      if (aOff !== bOff) return Number(aOff) - Number(bOff);
      return a.name.localeCompare(b.name);
    });
  return [...specials, ...roles, ...users].slice(0, SUGGESTION_LIMIT);
}

export function filterChannelSuggestions(
  options: ChannelSuggestion[],
  query: string,
): ChannelSuggestion[] {
  return options
    .filter((option) => channelMatches(option, query))
    .slice(0, SUGGESTION_LIMIT);
}

export function filterSlashSuggestions(query: string): SlashCommand[] {
  return filterSlashCommands(query).slice(0, SUGGESTION_LIMIT);
}

/** Empty query → recently used; otherwise name/slug search. */
export function filterEmojiSuggestions(
  query: string,
  limit = SUGGESTION_LIMIT,
  customEntries: EmojiEntry[] = [],
): EmojiEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    const recent = getRecentlyUsedEntries().slice(0, limit);
    if (recent.length >= limit || customEntries.length === 0) return recent;
    return [...recent, ...customEntries.slice(0, limit - recent.length)];
  }
  const custom = customEntries.filter((entry) => {
    const hay = `${entry.name} ${entry.slug}`.toLowerCase();
    return hay.includes(q);
  });
  if (custom.length >= limit) return custom.slice(0, limit);
  const unicode = searchEmojis(q, limit);
  const seen = new Set(custom.map((row) => row.emoji));
  const merged = [...custom];
  for (const entry of unicode) {
    if (seen.has(entry.emoji)) continue;
    merged.push(entry);
    if (merged.length >= limit) break;
  }
  return merged;
}

export function consumeQueryTail(
  text: string,
  cursor: number,
  mode: ComposerSuggestMode,
): number {
  if (mode === 'emoji') {
    let end = cursor;
    while (end < text.length && QUERY_TAIL_EMOJI.test(text[end] ?? '')) {
      end += 1;
    }
    if (text[end] === ':') end += 1;
    return end;
  }
  const re =
    mode === 'channel'
      ? QUERY_TAIL_CHANNEL
      : mode === 'slash'
        ? QUERY_TAIL_SLASH
        : QUERY_TAIL_MENTION;
  let end = cursor;
  while (end < text.length && re.test(text[end] ?? '')) end += 1;
  return end;
}

export const SPECIAL_MENTIONS: MentionSuggestion[] = [
  { id: '__everyone__', name: 'Everyone', kind: 'special' },
  { id: '__here__', name: 'Here', kind: 'special' },
  { id: '__active__', name: 'Active', kind: 'special' },
];
