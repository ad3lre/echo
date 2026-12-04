/**
 * ISO timestamps ↔ Echo Modern display `time` / `day` labels.
 */

const DAY_MS = 86_400_000;

/** Anchor “Today” for mock seeds (local calendar day of this instant). */
export const SEED_TODAY_ISO = '2026-01-15T12:00:00.000Z';

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Format ISO → Discord-ish clock label (`9:12 AM`). */
export function formatMessageClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '12:00 AM';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/**
 * Bucket label relative to an optional “now” (defaults to device now).
 * Seeds should pass a frozen `now` so day labels stay stable in demos.
 */
export function formatMessageDay(
  iso: string,
  nowIso: string = new Date().toISOString(),
): string {
  const date = new Date(iso);
  const now = new Date(nowIso);
  if (Number.isNaN(date.getTime()) || Number.isNaN(now.getTime()))
    return 'Today';

  const day = startOfLocalDay(date).getTime();
  const today = startOfLocalDay(now).getTime();
  const deltaDays = Math.round((today - day) / DAY_MS);

  if (deltaDays === 0) return 'Today';
  if (deltaDays === 1) return 'Yesterday';
  if (deltaDays > 1 && deltaDays < 8) return 'Last week';

  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

/** Parse demo clock + day bucket into an ISO timestamp (for migrating legacy seeds). */
export function displayTimeToIso(
  time: string,
  day: string,
  todayIso: string = SEED_TODAY_ISO,
): string {
  const today = new Date(todayIso);
  const base = startOfLocalDay(today);
  const lower = day.trim().toLowerCase();

  if (lower === 'yesterday') base.setDate(base.getDate() - 1);
  else if (lower === 'last week') base.setDate(base.getDate() - 7);
  else if (lower !== 'today') {
    const parsed = Date.parse(`${day} ${today.getFullYear()}`);
    if (!Number.isNaN(parsed)) {
      const d = startOfLocalDay(new Date(parsed));
      base.setTime(d.getTime());
    }
  }

  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hours = 12;
  let minutes = 0;
  if (match) {
    hours = Number(match[1]);
    minutes = Number(match[2]);
    const period = match[3]!.toUpperCase();
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
  }
  base.setHours(hours, minutes, 0, 0);
  return base.toISOString();
}

/** Prefer ISO delta for grouping; fall back to clock labels. */
export function messageGroupDeltaMinutes(
  aIso: string | undefined,
  bIso: string | undefined,
  aTime: string,
  bTime: string,
): number | null {
  if (aIso && bIso) {
    const a = Date.parse(aIso);
    const b = Date.parse(bIso);
    if (!Number.isNaN(a) && !Number.isNaN(b)) {
      return Math.abs(b - a) / 60_000;
    }
  }
  const prev = minutesOfDay(aTime);
  const next = minutesOfDay(bTime);
  if (prev === null || next === null) return null;
  return Math.abs(next - prev);
}

function minutesOfDay(time: string): number | null {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]!.toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}
