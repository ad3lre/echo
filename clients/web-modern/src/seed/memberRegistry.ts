import type { ChatMember } from '../chat/types';

const byId = new Map<string, ChatMember>();

/** Replace / merge members into the global lookup used by chat UI. */
export function registerSeedMembers(members: ChatMember[]) {
  for (const member of members) {
    byId.set(member.id, member);
  }
}

export function clearSeedMembers() {
  byId.clear();
}

export function lookupRegisteredMember(id: string): ChatMember | undefined {
  return byId.get(id);
}

/** Always returns a member — unknown authors get a soft offline stub. */
export function resolveMember(id: string): ChatMember {
  const hit = byId.get(id);
  if (hit) return hit;
  return {
    id,
    name: id,
    email: id,
    status: 'OFFLINE',
    role: 'unknown',
  };
}

export function listRegisteredMembers(): ChatMember[] {
  return [...byId.values()];
}
