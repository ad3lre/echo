import { useSyncExternalStore } from 'react';
import {
  getLiveEchoState,
  isLiveEchoActive,
  subscribeLiveEcho,
  type LiveEchoState,
} from './liveEchoStore';

export function useLiveEcho(): LiveEchoState & { active: boolean } {
  const state = useSyncExternalStore(
    subscribeLiveEcho,
    getLiveEchoState,
    getLiveEchoState,
  );
  return { ...state, active: isLiveEchoActive() };
}
