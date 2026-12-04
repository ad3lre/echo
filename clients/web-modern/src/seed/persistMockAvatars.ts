/**
 * Keep mock faces stable across soft ids and Discord seed snowflakes.
 * Soft history / voice still use short ids (adel, lucy…); the live Echo
 * snapshot registers Discord snowflakes with real PFPs — bridge them so
 * both resolve to the same Discord seed avatar. Always pin Dev User to
 * profile-self.jpg.
 */
import type { ChatMember } from '../chat/types';
import { ECHO_MEMBERS } from '../chat/echoServerSeed';
import { publicAsset } from '../media';
import { listRegisteredMembers, registerSeedMembers } from './memberRegistry';

export const SELF_AVATAR_SRC = publicAsset('profile-self.jpg');

function softAvatar(id: string): string {
  return publicAsset(`avatars/soft/${id}.webp`);
}

function isSoftAvatarSrc(src: string | undefined): boolean {
  return !src || /\/avatars\/soft\//i.test(src);
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^[\s\-_.·☆ﾟ･]+|[\s\-_.·☆ﾟ･]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Prefer an imported Discord seed face that matches a soft roster row. */
function discordAvatarForSoft(
  soft: ChatMember,
  pool: ChatMember[],
): string | undefined {
  const softName = normalizeName(soft.name);
  const softEmail = soft.email.toLowerCase();
  const scored: { score: number; src: string }[] = [];

  for (const member of pool) {
    if (member.id === soft.id || member.id === 'self') continue;
    if (isSoftAvatarSrc(member.avatarSrc)) continue;
    const name = normalizeName(member.name);
    const email = member.email.toLowerCase();
    let score = 0;
    if (name === softName) score = 100;
    else if (email === softEmail) score = 90;
    else if (name.includes(softName) || softName.includes(name)) score = 70;
    else continue;
    scored.push({ score, src: member.avatarSrc! });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.src;
}

/**
 * Register soft-id aliases with Discord PFPs when available, and force
 * the Dev User face onto profile-self.jpg. Safe to call after every hydrate.
 */
export function persistMockAvatars(
  imported: ChatMember[] = listRegisteredMembers(),
): void {
  const aliases: ChatMember[] = ECHO_MEMBERS.map((soft) => {
    if (soft.id === 'self') {
      return { ...soft, avatarSrc: SELF_AVATAR_SRC };
    }
    const discordSrc = discordAvatarForSoft(soft, imported);
    return {
      ...soft,
      avatarSrc: discordSrc ?? soft.avatarSrc ?? softAvatar(soft.id),
    };
  });
  registerSeedMembers(aliases);

  const importedSelf = imported.find((member) => member.id === 'self');
  registerSeedMembers([
    {
      id: 'self',
      name: importedSelf?.name ?? 'You',
      email: importedSelf?.email ?? 'you',
      status: importedSelf?.status ?? 'ONLINE',
      role: importedSelf?.role ?? 'you',
      avatarSrc: SELF_AVATAR_SRC,
    },
  ]);
}
