import type { DmConversation, DmParticipant } from '../dm-home/types';

/** In-thread DM / group call lifecycle (Echo `ActiveDmThreadCallUi` parity). */
export type DmCallPhase =
  | 'outgoing'
  | 'incoming'
  | 'connected'
  | 'lobby'
  | 'vanishing';

export type DmCallParticipant = {
  id: string;
  name: string;
  email: string;
  avatarSrc?: string;
  muted?: boolean;
  deafened?: boolean;
  speaking?: boolean;
  /** Local screenshare preview (demo remotes stay fake). */
  streaming?: boolean;
  self?: boolean;
  /** Ringing peers still pending join. */
  pending?: boolean;
};

export type DmCallSession = {
  conversationId: string;
  isGroup: boolean;
  partnerName: string;
  partnerId: string;
  partnerAvatarSrc?: string;
  partnerEmail: string;
  groupMembers: DmParticipant[];
  phase: DmCallPhase;
  fullscreen: boolean;
  muted: boolean;
  deafened: boolean;
  startedAt: number;
};

export type DmCallConversationSlice = Pick<
  DmConversation,
  'id' | 'kind' | 'name' | 'email' | 'username' | 'avatarSrc' | 'members'
>;
