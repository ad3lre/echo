import { useEffect, useState } from 'react';
import { emitChannelTyping, type TypingEvent } from '../api';
import { isLiveEchoActive, subscribeLiveTyping } from '../live';
import type { ChatMember } from './types';

const TYPING_TTL_MS = 4500;

/**
 * Live socket typing for the active channel. Emits local typing pulses when
 * `emitOnInput` is called from the composer.
 */
export function useLiveChannelTyping(
  channelId: string,
  members: ChatMember[],
  enabled = true,
): {
  typers: ChatMember[];
  emitTyping: () => void;
} {
  const [events, setEvents] = useState<TypingEvent[]>([]);

  useEffect(() => {
    setEvents([]);
    if (!enabled || !isLiveEchoActive() || !channelId) return;
    return subscribeLiveTyping((event) => {
      if (event.channelId !== channelId) return;
      setEvents((current) => {
        const without = current.filter((row) => row.userId !== event.userId);
        return [...without, event];
      });
      window.setTimeout(() => {
        setEvents((current) =>
          current.filter((row) => row.userId !== event.userId),
        );
      }, TYPING_TTL_MS);
    });
  }, [channelId, enabled]);

  const typers: ChatMember[] = events
    .map((event) => {
      const known = members.find((m) => m.id === event.userId);
      if (known) return known;
      return {
        id: event.userId,
        name: event.displayName,
        email: event.displayName,
        status: 'ONLINE' as const,
        avatarSrc: event.avatarUrl,
      };
    })
    .filter((row) => row.id !== 'self');

  const emitTyping = () => {
    if (!enabled || !isLiveEchoActive() || !channelId) return;
    emitChannelTyping(channelId);
  };

  return { typers, emitTyping };
}
