/** Tiny pub/sub so the DM list can show an in-call phone badge. */

type Listener = () => void;

let activeConversationId: string | null = null;
const listeners = new Set<Listener>();

export function getActiveDmCallConversationId(): string | null {
  return activeConversationId;
}

export function setActiveDmCallConversationId(id: string | null): void {
  if (activeConversationId === id) return;
  activeConversationId = id;
  for (const listener of listeners) listener();
}

export function subscribeActiveDmCall(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
