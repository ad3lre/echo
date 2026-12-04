import { useEffect, useState } from 'react';

/** Layout matrix for the app chrome (independent of density). */
export type ShellMode = 'tri' | 'dual' | 'phone';

/** Which surface is focused in dual / phone shells. */
export type ShellSurface = 'nav' | 'stage';

/** Phone bottom-tab targets. */
export type PhoneTab = 'servers' | 'channels' | 'chat';

const PHONE_MAX = 719;
const DUAL_MAX = 1099;

export function shellModeFromWidth(width: number): ShellMode {
  if (width <= PHONE_MAX) return 'phone';
  if (width <= DUAL_MAX) return 'dual';
  return 'tri';
}

export function useShellMode(): ShellMode {
  const [mode, setMode] = useState<ShellMode>(() =>
    typeof window === 'undefined'
      ? 'tri'
      : shellModeFromWidth(window.innerWidth),
  );

  useEffect(() => {
    const sync = () => setMode(shellModeFromWidth(window.innerWidth));
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  return mode;
}

export function dualLayoutClass(
  surface: ShellSurface,
): 'is-dual-rail-stage' | 'is-dual-panel-stage' {
  return surface === 'stage' ? 'is-dual-rail-stage' : 'is-dual-panel-stage';
}
