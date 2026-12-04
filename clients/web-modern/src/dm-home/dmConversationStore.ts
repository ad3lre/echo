/**
 * Local mutable overlay on demo DM conversations: create / rename / leave groups.
 * Consumers merge this over `dmConversationList()` so promoted requests stay in demoData.
 */

import { dmFriendsList } from './demoData';
import type { DmConversation, DmFriend, DmParticipant } from './types';

type Listener = () => void;

const listeners = new Set<Listener>();
const created: DmConversation[] = [];
const removedIds = new Set<string>();
const patches = new Map<string, Partial<DmConversation>>();

/** Version bump for useSyncExternalStore getSnapshot (stable number until change). */
let version = 0;

function friendToParticipant(friend: DmFriend): DmParticipant {
  return {
    id: friend.id,
    name: friend.name,
    username: friend.username,
    email: friend.email,
    status: friend.status,
    avatarSrc: friend.avatarSrc,
  };
}

export function defaultGroupName(members: DmParticipant[]): string {
  if (members.length === 0) return 'New group';
  if (members.length === 1) return `Group with ${members[0]!.name}`;
  if (members.length === 2) {
    return `Group with ${members[0]!.name} and ${members[1]!.name}`;
  }
  return `Group with ${members[0]!.name}, ${members[1]!.name}, and ${members.length - 2} more`;
}

function applyPatch(row: DmConversation): DmConversation {
  const patch = patches.get(row.id);
  if (!patch) return row;
  return {
    ...row,
    ...patch,
    members: patch.members ?? row.members,
  };
}

function notify() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribeDmConversations(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDmConversationStoreVersion(): number {
  return version;
}

/** Merge created / patches / removals over a base list (e.g. dmConversationList()). */
export function mergeDmConversations(base: DmConversation[]): DmConversation[] {
  const seen = new Set<string>();
  const out: DmConversation[] = [];

  for (const row of created) {
    if (removedIds.has(row.id) || seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(applyPatch(row));
  }

  for (const row of base) {
    if (removedIds.has(row.id) || seen.has(row.id)) continue;
    seen.add(row.id);
    out.push(applyPatch(row));
  }

  return out;
}

export function resolveDmConversation(
  conversationId: string,
  base: DmConversation[],
): DmConversation | undefined {
  return mergeDmConversations(base).find((row) => row.id === conversationId);
}

export function createGroupConversation(input: {
  name?: string;
  memberIds: string[];
}): DmConversation {
  const friendPool = dmFriendsList();
  const members = input.memberIds
    .map((id) => friendPool.find((f) => f.id === id && !f.pending))
    .filter((f): f is DmFriend => !!f)
    .map(friendToParticipant);

  const trimmed = input.name?.trim() ?? '';
  const name = trimmed || defaultGroupName(members);
  const id = `gdm-local-${Date.now().toString(36)}`;
  const conversation: DmConversation = {
    id,
    kind: 'group',
    name,
    email: `group-${id}`,
    snippet: 'Group created',
    time: 'Now',
    status: 'ONLINE',
    description: defaultGroupName(members),
    members,
  };

  created.unshift(conversation);
  notify();
  return conversation;
}

export function renameGroupConversation(
  conversationId: string,
  name: string,
): void {
  const trimmed = name.trim();
  if (!trimmed) return;
  const nextName = trimmed.slice(0, 100);
  const existing = patches.get(conversationId) ?? {};
  patches.set(conversationId, { ...existing, name: nextName });
  const createdRow = created.find((row) => row.id === conversationId);
  if (createdRow) createdRow.name = nextName;
  notify();
}

export function leaveGroupConversation(conversationId: string): void {
  removedIds.add(conversationId);
  const idx = created.findIndex((row) => row.id === conversationId);
  if (idx >= 0) created.splice(idx, 1);
  patches.delete(conversationId);
  notify();
}

export function setGroupMembers(
  conversationId: string,
  members: DmParticipant[],
): void {
  const existing = patches.get(conversationId) ?? {};
  patches.set(conversationId, {
    ...existing,
    members,
    description: defaultGroupName(members),
  });
  const createdRow = created.find((row) => row.id === conversationId);
  if (createdRow) {
    createdRow.members = members;
    createdRow.description = defaultGroupName(members);
  }
  notify();
}

export function removeGroupMember(
  conversationId: string,
  memberId: string,
  currentMembers: DmParticipant[],
): void {
  setGroupMembers(
    conversationId,
    currentMembers.filter((m) => m.id !== memberId),
  );
}

export function addGroupMembers(
  conversationId: string,
  memberIds: string[],
  currentMembers: DmParticipant[],
): void {
  const friendPool = dmFriendsList();
  const existingIds = new Set(currentMembers.map((m) => m.id));
  const additions = memberIds
    .map((id) => friendPool.find((f) => f.id === id && !f.pending))
    .filter((f): f is DmFriend => !!f && !existingIds.has(f.id))
    .map(friendToParticipant);
  if (additions.length === 0) return;
  setGroupMembers(conversationId, [...currentMembers, ...additions]);
}

/** Unread DM attention — count for the home logo badge (faces optional). */
export function dmIncomingAttentionFromList(
  list: DmConversation[],
  limit = 3,
): {
  faces: Array<{
    id: string;
    name: string;
    email: string;
    avatarSrc?: string;
  }>;
  overflow: number;
  totalUnread: number;
} {
  const unread = list.filter(
    (row) =>
      row.kind !== 'notes' &&
      typeof row.unread === 'number' &&
      row.unread > 0 &&
      !removedIds.has(row.id),
  );
  const faces: Array<{
    id: string;
    name: string;
    email: string;
    avatarSrc?: string;
  }> = [];

  for (const row of unread) {
    if (faces.length >= limit) break;
    if (row.kind === 'group') {
      const member = row.members?.[0];
      if (member) {
        faces.push({
          id: `${row.id}-${member.id}`,
          name: member.name,
          email: member.email,
          avatarSrc: member.avatarSrc,
        });
        continue;
      }
    }
    faces.push({
      id: row.id,
      name: row.name,
      email: row.email,
      avatarSrc: row.avatarSrc,
    });
  }

  const totalUnread = unread.reduce((sum, row) => sum + (row.unread ?? 0), 0);
  return {
    faces,
    overflow: Math.max(0, unread.length - faces.length),
    totalUnread,
  };
}
