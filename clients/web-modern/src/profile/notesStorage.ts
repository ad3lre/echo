const KEY = 'echo-modern-profile-notes-v1';

function load(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (typeof value === 'string') out[id] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function readProfileNote(memberId: string): string {
  return load()[memberId] ?? '';
}

export function writeProfileNote(memberId: string, note: string) {
  const next = load();
  const trimmed = note.trim();
  if (!trimmed) delete next[memberId];
  else next[memberId] = trimmed.slice(0, 256);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
