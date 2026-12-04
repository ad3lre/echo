export type MessageReaction = {
  emoji: string;
  count: number;
  userIds: string[];
  firstReactionAt?: string;
};
