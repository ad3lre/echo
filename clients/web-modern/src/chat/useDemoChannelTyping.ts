import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { allowDemoFallback } from '../live/demoGuard';
import { getLiveMode, subscribeLiveMode } from '../shell/liveModeStore';
import type { ChatMember } from './types';

const SELF_IDS = new Set(['self']);

function eligibleTypers(members: ChatMember[]): ChatMember[] {
  return members.filter(
    (member) =>
      !SELF_IDS.has(member.id) &&
      member.status !== 'OFFLINE' &&
      member.name.trim().length > 0,
  );
}

function pickTypers(pool: ChatMember[], count: number): ChatMember[] {
  if (pool.length === 0 || count <= 0) return [];
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

function idleMs(live: boolean): number {
  if (live) return 1600 + Math.floor(Math.random() * 2200);
  return 5000 + Math.floor(Math.random() * 9000);
}

function typingMs(live: boolean): number {
  if (live) return 1800 + Math.floor(Math.random() * 1800);
  return 2400 + Math.floor(Math.random() * 3200);
}

/**
 * Demo-only typing pulses for the active channel / DM.
 * Never runs on the live host / live session — realtime typing is separate.
 */
export function useDemoChannelTyping(
  channelId: string,
  members: ChatMember[],
  enabled = true,
): ChatMember[] {
  const live = useSyncExternalStore(
    subscribeLiveMode,
    getLiveMode,
    () => false,
  );
  const demoOk = allowDemoFallback();
  const pool = useMemo(() => eligibleTypers(members), [members]);
  const [typers, setTypers] = useState<ChatMember[]>([]);

  useEffect(() => {
    setTypers([]);
    if (!demoOk || !enabled || pool.length === 0) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = () => {
      if (timer == null) return;
      clearTimeout(timer);
      timer = null;
    };

    const scheduleIdle = () => {
      clearTimer();
      timer = setTimeout(() => {
        if (cancelled) return;
        const multiChance = live ? 0.42 : 0.28;
        const count = pool.length > 2 && Math.random() < multiChance ? 2 : 1;
        const next = pickTypers(pool, count);
        setTypers(next);
        scheduleTyping();
      }, idleMs(live));
    };

    const scheduleTyping = () => {
      clearTimer();
      timer = setTimeout(() => {
        if (cancelled) return;
        setTypers([]);
        scheduleIdle();
      }, typingMs(live));
    };

    // First pulse after a short settle so channel switches don’t flash.
    const settle = live
      ? 500 + Math.floor(Math.random() * 700)
      : 1800 + Math.floor(Math.random() * 2200);
    timer = setTimeout(() => {
      if (cancelled) return;
      scheduleIdle();
    }, settle);

    return () => {
      cancelled = true;
      clearTimer();
    };
  }, [channelId, demoOk, enabled, live, pool]);

  return typers;
}
