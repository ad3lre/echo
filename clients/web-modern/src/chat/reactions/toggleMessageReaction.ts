import type { ChatMessage } from '../types';
import { sortMessageReactionsForDisplay } from './sortReactions';
import type { MessageReaction } from './types';

export function toggleMessageReaction(
  messages: ChatMessage[],
  messageId: string,
  emoji: string,
  userId: string,
): ChatMessage[] {
  return messages.map((message) => {
    if (message.id !== messageId) return message;

    const reactions = [...(message.reactions ?? [])];
    const existing = reactions.find((row) => row.emoji === emoji);
    let next: MessageReaction[];

    if (existing) {
      const hasReacted = existing.userIds.includes(userId);
      if (hasReacted) {
        const nextUserIds = existing.userIds.filter((id) => id !== userId);
        const nextCount = Math.max(0, existing.count - 1);
        if (nextCount === 0) {
          next = reactions.filter((row) => row.emoji !== emoji);
        } else {
          next = reactions.map((row) =>
            row.emoji === emoji
              ? { ...row, userIds: nextUserIds, count: nextCount }
              : row,
          );
        }
      } else {
        next = reactions.map((row) =>
          row.emoji === emoji
            ? {
                ...row,
                userIds: [...row.userIds, userId],
                count: row.count + 1,
              }
            : row,
        );
      }
    } else {
      next = [
        ...reactions,
        {
          emoji,
          count: 1,
          userIds: [userId],
          firstReactionAt: new Date().toISOString(),
        },
      ];
    }

    const ordered = sortMessageReactionsForDisplay(next) ?? next;
    return {
      ...message,
      reactions: ordered.length > 0 ? ordered : undefined,
    };
  });
}
