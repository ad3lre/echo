import { isLiveEchoActive } from './liveEchoStore';

/** Production Echo host — never serve mock seeds here. */
export function isLiveDeploymentHost(): boolean {
  try {
    const host = window.location.hostname.toLowerCase();
    return host === 'chat-echo.com' || host.endsWith('.chat-echo.com');
  } catch {
    return false;
  }
}

function demoQueryEnabled(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1';
  } catch {
    return false;
  }
}

/**
 * When false, UI must not read demoChat / SERVER_PANELS / explore seeds.
 * Demo is opt-in only via `?demo=1` for offline local preview — never on a
 * live session or the production host.
 */
export function allowDemoFallback(): boolean {
  if (!__ECHO_DEMO_ENABLED__) return false;
  if (isLiveEchoActive()) return false;
  if (isLiveDeploymentHost()) return false;
  return demoQueryEnabled();
}
