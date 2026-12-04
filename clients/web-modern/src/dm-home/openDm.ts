import { memberById } from '../chat/demoChat';
import { allowDemoFallback } from '../live';
import { DM_CONVERSATIONS, DM_FRIENDS } from './demoData';
import type { DmConversation } from './types';

const pendingDrafts = new Map<string, string>();

/** Find or synthesize a 1:1 DM conversation for a member / friend id. */
export function conversationIdForMember(memberId: string): string {
  if (memberId === 'self') return 'dm-notes';
  if (!allowDemoFallback()) return `dm-${memberId}`;

  const existing = DM_CONVERSATIONS.find(
    (row) =>
      row.kind === 'dm' &&
      (row.id === `dm-${memberId}` ||
        row.id === memberId ||
        row.username === memberId),
  );
  if (existing) return existing.id;

  const friend = DM_FRIENDS.find((row) => row.id === memberId);
  if (friend) return `dm-${friend.id}`;

  return `dm-${memberId}`;
}

export function resolveOrCreateDmConversation(
  conversationId: string,
): DmConversation | null {
  if (!allowDemoFallback()) return null;
  const known = DM_CONVERSATIONS.find((row) => row.id === conversationId);
  if (known) return known;

  const friend = DM_FRIENDS.find(
    (row) => `dm-${row.id}` === conversationId || row.id === conversationId,
  );
  if (friend) {
    return {
      id: conversationId.startsWith('dm-') ? conversationId : `dm-${friend.id}`,
      kind: 'dm',
      name: friend.name,
      username: friend.username,
      email: friend.email,
      snippet: '',
      time: '',
      status: friend.status,
      avatarSrc: friend.avatarSrc,
    };
  }

  const memberId = conversationId.replace(/^dm-/, '');
  const member = memberById(memberId);
  if (member) {
    const username =
      member.email.includes('@') || member.email.includes('.')
        ? (member.email.split('@')[0] ?? member.name.toLowerCase())
        : member.email || member.name.toLowerCase();
    return {
      id: conversationId.startsWith('dm-') ? conversationId : `dm-${member.id}`,
      kind: 'dm',
      name: member.name,
      username,
      email: member.email,
      snippet: '',
      time: '',
      status: member.status,
      avatarSrc: member.avatarSrc,
    };
  }

  return null;
}

/** Stash a draft to seed into a DM when the thread mounts. */
export function queueDmDraft(conversationId: string, text: string) {
  const trimmed = text.trim();
  if (!trimmed) {
    pendingDrafts.delete(conversationId);
    return;
  }
  pendingDrafts.set(conversationId, trimmed);
}

export function takeDmDraft(conversationId: string): string | null {
  const text = pendingDrafts.get(conversationId) ?? null;
  if (text != null) pendingDrafts.delete(conversationId);
  return text;
}

/** Peer member id for a 1:1 DM conversation. */
export function peerIdForDm(conversation: DmConversation): string | null {
  if (conversation.kind !== 'dm') return null;
  if (conversation.id.startsWith('dm-req-')) {
    return conversation.username ?? conversation.id.slice('dm-req-'.length);
  }
  if (conversation.id.startsWith('dm-')) {
    return conversation.id.slice(3);
  }
  const match = DM_CONVERSATIONS.find((row) => row.id === conversation.id);
  if (match?.username) {
    const byUser = DM_FRIENDS.find((row) => row.username === match.username);
    if (byUser) return byUser.id;
  }
  return conversation.username ?? conversation.id;
}
