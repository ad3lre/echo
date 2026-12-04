import { CHAT_MEMBERS, memberByIdOrStub } from './demoChat';
import type { MessageReaction } from './reactions/types';
import type { ChatMember } from './types';

/** Stable hash so the same emoji always maps to the same demo voters. */
function emojiSeed(emoji: string): number {
  let hash = 0;
  for (let i = 0; i < emoji.length; i += 1) {
    hash = (hash * 31 + emoji.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pickDemoMembers(
  pool: ChatMember[],
  count: number,
  seed: number,
  exclude: Set<string>,
): ChatMember[] {
  if (count <= 0 || pool.length === 0) return [];
  const candidates = pool.filter((member) => !exclude.has(member.id));
  if (candidates.length === 0) return [];
  const start = seed % candidates.length;
  const out: ChatMember[] = [];
  for (let i = 0; i < candidates.length && out.length < count; i += 1) {
    out.push(candidates[(start + i) % candidates.length]!);
  }
  return out;
}

/**
 * Resolve who reacted for the voters modal.
 * Prefers real `userIds` on the reaction; pads with a deterministic
 * CHAT_MEMBERS / channel-member subset keyed by emoji (local demo only).
 */
export function resolveReactionVoters(
  reaction: MessageReaction,
  members: ChatMember[] = [],
): ChatMember[] {
  const pool =
    members.length > 0
      ? members
      : CHAT_MEMBERS.filter((member) => member.id !== 'self');
  const seen = new Set<string>();
  const fromIds: ChatMember[] = [];

  for (const id of reaction.userIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    fromIds.push(memberByIdOrStub(id));
  }

  const target = Math.max(reaction.count, fromIds.length);
  if (fromIds.length >= target) return fromIds.slice(0, target);

  const pad = pickDemoMembers(
    pool,
    target - fromIds.length,
    emojiSeed(reaction.emoji),
    seen,
  );
  return [...fromIds, ...pad];
}
