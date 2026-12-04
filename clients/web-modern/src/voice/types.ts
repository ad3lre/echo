export type VoiceParticipant = {
  id: string;
  name: string;
  email: string;
  muted?: boolean;
  deafened?: boolean;
  speaking?: boolean;
  streaming?: boolean;
  self?: boolean;
  avatarSrc?: string;
  /** Soft Discord-bridge mirror row — display only. */
  discordMirror?: boolean;
  /** Discord tag shown under mirror name. */
  discordTag?: string;
};

export type JoinedVoice = {
  serverId: string;
  channelId: string;
  name: string;
};
