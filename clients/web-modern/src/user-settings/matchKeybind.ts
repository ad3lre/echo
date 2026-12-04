/**
 * Match a keyboard event against a persisted KeybindsSection combo string
 * (`Ctrl+Shift+M`, `Ctrl+K`, `Escape`, etc.). Meta (Cmd) counts as Ctrl.
 */
export function eventMatchesKeybind(
  binding: string | undefined | null,
  event: KeyboardEvent,
): boolean {
  const raw = binding?.trim();
  if (!raw) return false;

  const parts = raw
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.length) return false;

  let wantCtrl = false;
  let wantAlt = false;
  let wantShift = false;
  let keyToken = '';

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (
      lower === 'ctrl' ||
      lower === 'control' ||
      lower === 'cmd' ||
      lower === 'meta'
    ) {
      wantCtrl = true;
      continue;
    }
    if (lower === 'alt' || lower === 'option') {
      wantAlt = true;
      continue;
    }
    if (lower === 'shift') {
      wantShift = true;
      continue;
    }
    keyToken = part;
  }

  if (!keyToken) return false;

  const ctrlDown = event.ctrlKey || event.metaKey;
  if (wantCtrl !== ctrlDown) return false;
  if (wantAlt !== event.altKey) return false;
  if (wantShift !== event.shiftKey) return false;

  const eventKey = event.key;
  if (keyToken.toLowerCase() === 'space') {
    return eventKey === ' ' || eventKey === 'Spacebar';
  }
  if (keyToken.length === 1) {
    return eventKey.toLowerCase() === keyToken.toLowerCase();
  }
  return eventKey.toLowerCase() === keyToken.toLowerCase();
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}
