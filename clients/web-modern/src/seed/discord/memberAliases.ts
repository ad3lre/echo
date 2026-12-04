/**
 * Map Discord usernames from the Echo Official export onto soft-mock member ids
 * so curated message history authors still resolve.
 */
import type { ChatMember } from '../../chat/types';
import { ECHO_MEMBERS } from '../../chat/echoServerSeed';
import { publicAsset } from '../../media';
import type { PresenceStatus } from '../../avatars';

/** Discord username (lowercase) → soft seed member id. */
export const DISCORD_USERNAME_TO_SOFT_ID: Record<string, string> = {
  adel8927: 'adel',
  madam_julia: 'julia',
  sebbje: 'sebbie',
  theclusterman: 'cluster',
  'straume.': 'straum',
  ixywas: 'ixywas',
  'aqualett.x': 'aqualett',
  debuggingpsyche: 'debug',
};

function softAvatar(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

export function softMemberById(id: string): ChatMember | undefined {
  return ECHO_MEMBERS.find((m) => m.id === id);
}

export function displayNameForDiscordMember(input: {
  nick?: string | null;
  username?: string;
  globalName?: string | null;
}): string {
  const nick = input.nick?.trim();
  if (nick) return nick;
  const global = input.globalName?.trim();
  if (global) return global.replace(/^-\s*|\s*-$/g, '').trim() || global;
  return input.username?.trim() || 'Unknown';
}

export function seedIdForDiscordUser(input: {
  discordUserId: string;
  username: string;
}): string {
  const soft = DISCORD_USERNAME_TO_SOFT_ID[input.username.toLowerCase()];
  if (soft) return soft;
  // Stable, filesystem-safe id from Discord username.
  const slug = input.username
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || `u-${input.discordUserId.slice(-6)}`;
}

export function presenceForImport(
  index: number,
  isBot: boolean,
): PresenceStatus {
  if (isBot) return 'ONLINE';
  const cycle: PresenceStatus[] = [
    'ONLINE',
    'ONLINE',
    'AWAY',
    'DND',
    'OFFLINE',
  ];
  return cycle[index % cycle.length]!;
}

/** Soft members that appear in curated history but may be missing from the export. */
export function curatedExtrasNotInExport(
  importedIds: Set<string>,
): ChatMember[] {
  return ECHO_MEMBERS.filter((m) => !importedIds.has(m.id)).map((m) => ({
    ...m,
    avatarSrc: m.avatarSrc ?? softAvatar(m.id),
  }));
}

export { softAvatar };
