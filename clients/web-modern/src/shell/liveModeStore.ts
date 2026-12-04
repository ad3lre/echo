/** Soft live-mode flag — demo realtime without websockets. */

type Listener = () => void;

let liveMode = false;
const listeners = new Set<Listener>();

export function getLiveMode(): boolean {
  return liveMode;
}

export function setLiveMode(next: boolean): void {
  if (liveMode === next) return;
  liveMode = next;
  try {
    document.documentElement.dataset.liveMode = next ? '1' : '0';
  } catch {
    /* ignore */
  }
  for (const listener of listeners) listener();
}

export function subscribeLiveMode(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
