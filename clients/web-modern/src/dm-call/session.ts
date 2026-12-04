import { SELF_AVATAR_SRC } from '../seed/persistMockAvatars';
import type {
  DmCallConversationSlice,
  DmCallParticipant,
  DmCallSession,
} from './types';

export const SELF_CALL = {
  id: 'self',
  name: 'You',
  email: 'you',
  avatarSrc: SELF_AVATAR_SRC,
} as const;

export function createDmCallSession(
  conversation: DmCallConversationSlice,
  mode: 'outgoing' | 'incoming',
): DmCallSession {
  const isGroup = conversation.kind === 'group';
  const members = conversation.members ?? [];
  return {
    conversationId: conversation.id,
    isGroup,
    partnerName: conversation.name,
    partnerId: isGroup ? conversation.id : (members[0]?.id ?? conversation.id),
    partnerAvatarSrc: conversation.avatarSrc ?? members[0]?.avatarSrc,
    partnerEmail: conversation.email,
    groupMembers: members,
    phase: mode,
    fullscreen: false,
    muted: false,
    deafened: false,
    startedAt: Date.now(),
  };
}

export function participantsForDmCall(
  session: DmCallSession,
  speakingPulse: number,
): DmCallParticipant[] {
  const self: DmCallParticipant = {
    ...SELF_CALL,
    self: true,
    muted: session.muted || session.deafened,
    deafened: session.deafened,
    speaking:
      session.phase === 'connected' &&
      !session.muted &&
      !session.deafened &&
      speakingPulse % 2 === 0,
  };

  if (session.phase === 'lobby' || session.phase === 'vanishing') {
    return [];
  }

  if (session.isGroup) {
    const peers = session.groupMembers.map((member, index) => {
      const pending =
        session.phase === 'outgoing' || session.phase === 'incoming';
      const live = session.phase === 'connected';
      return {
        id: member.id,
        name: member.name,
        email: member.email,
        avatarSrc: member.avatarSrc,
        pending,
        muted: false,
        speaking: live && !pending && (speakingPulse + index) % 3 === 0,
      } satisfies DmCallParticipant;
    });
    if (session.phase === 'outgoing' || session.phase === 'incoming') {
      return peers;
    }
    return [self, ...peers];
  }

  const peer: DmCallParticipant = {
    id: session.partnerId,
    name: session.partnerName,
    email: session.partnerEmail,
    avatarSrc: session.partnerAvatarSrc,
    pending: session.phase === 'outgoing' || session.phase === 'incoming',
    speaking: session.phase === 'connected' && speakingPulse % 3 === 0,
  };

  if (session.phase === 'outgoing' || session.phase === 'incoming') {
    return [peer];
  }

  return [self, peer];
}

export function dmCallHeaderTitle(session: DmCallSession): string {
  if (session.phase === 'vanishing') return 'No answer';
  if (session.phase === 'lobby') {
    return `Call active · ${session.partnerName}`;
  }
  if (session.phase === 'incoming') {
    return `Incoming call from ${session.partnerName}`;
  }
  if (session.phase === 'outgoing') {
    return `Calling ${session.partnerName}…`;
  }
  if (session.fullscreen) {
    return `In a call with ${session.partnerName}`;
  }
  return session.partnerName;
}

export function dmCallPeopleSummary(session: DmCallSession): string {
  if (
    session.phase === 'outgoing' ||
    session.phase === 'incoming' ||
    session.phase === 'vanishing'
  ) {
    return '';
  }
  if (session.isGroup) {
    const n = session.groupMembers.length + 1;
    if (session.phase === 'lobby') {
      return `${session.groupMembers.length} still in call`;
    }
    return `${n} ${n === 1 ? 'person' : 'people'}`;
  }
  return session.phase === 'lobby' ? '1 still in call' : '2 people';
}

export function dmCallStatusCopy(session: DmCallSession): string {
  if (session.phase === 'vanishing') {
    return "Didn't pick up — ending call…";
  }
  if (session.phase === 'lobby') {
    return 'You left — the call is still going. Rejoin anytime.';
  }
  if (session.phase === 'incoming') {
    return 'Waiting for you to answer…';
  }
  if (session.phase === 'outgoing') {
    return session.isGroup
      ? 'Calling the whole group…'
      : 'Waiting for response…';
  }
  return '';
}
