import {
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Link2,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { UserAvatar } from '../avatars';
import { SoftImage } from '../media';
import { SoftSelect } from '../ui/SoftSelect';
import { SoftCalendar } from './SoftCalendar';
import { ViewShell } from './ViewShell';
import { eventsForServer, type SoftEvent } from './demoContent';

type EventsViewProps = {
  serverId: string;
  serverName: string;
  /** Admins / create-events capability — demo uses manage-channels. */
  canCreate?: boolean;
};

type Rsvp = 'none' | 'going' | 'maybe' | 'not';

const RSVP_STORAGE_KEY = 'echo-modern:event-rsvp-v1';

type RsvpStore = Record<string, Record<string, Rsvp>>;

function readRsvpStore(): RsvpStore {
  try {
    const raw = localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as RsvpStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRsvpStore(store: RsvpStore) {
  try {
    localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* demo — ignore quota */
  }
}

function normalizeRsvp(value: unknown): Rsvp {
  if (value === 'going' || value === 'maybe' || value === 'not') return value;
  // Migrate older “interested” demo state → Maybe
  if (value === 'interested') return 'maybe';
  return 'none';
}

function rsvpLabel(rsvp: Rsvp): string {
  if (rsvp === 'going') return 'Going';
  if (rsvp === 'maybe') return 'Maybe';
  if (rsvp === 'not') return 'Not going';
  return 'RSVP';
}

type MonthCursor = { year: number; month: number };

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseStamp(date: string): MonthCursor & { day: number } {
  const [y, m, d] = date.split('-').map(Number);
  return { year: y ?? 2026, month: (m ?? 12) - 1, day: d ?? 1 };
}

function shiftMonth(cursor: MonthCursor, delta: number): MonthCursor {
  const next = new Date(cursor.year, cursor.month + delta, 1);
  return { year: next.getFullYear(), month: next.getMonth() };
}

function monthLabel(cursor: MonthCursor): string {
  return new Date(cursor.year, cursor.month, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function stampPrefix(cursor: MonthCursor): string {
  return `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;
}

function monthKey(cursor: MonthCursor): string {
  return `${cursor.year}-${cursor.month}`;
}

function compareMonth(a: MonthCursor, b: MonthCursor): number {
  return a.year - b.year || a.month - b.month;
}

/** Soft cap for stacked month calendars (focused + upcoming). */
const CALENDAR_STACK_SOFT_LIMIT = 4;

function initialCursor(events: SoftEvent[]): MonthCursor {
  const first = events[0];
  if (first) {
    const parsed = parseStamp(first.date);
    return { year: parsed.year, month: parsed.month };
  }
  return { year: 2026, month: 11 };
}

function markedDaysForMonth(
  events: SoftEvent[],
  cursor: MonthCursor,
): number[] {
  const prefix = stampPrefix(cursor);
  return events
    .filter((event) => event.date.startsWith(prefix))
    .map((event) => Number(event.date.slice(8, 10)));
}

/**
 * Focused month, then only later months that actually have events —
 * empty months in between are skipped. Soft-capped so we don’t stack forever.
 */
function monthsToStack(
  cursor: MonthCursor,
  events: SoftEvent[],
): MonthCursor[] {
  const out: MonthCursor[] = [cursor];
  const seen = new Set([monthKey(cursor)]);

  for (const event of events) {
    if (out.length >= CALENDAR_STACK_SOFT_LIMIT) break;
    const parsed = parseStamp(event.date);
    const month: MonthCursor = { year: parsed.year, month: parsed.month };
    if (compareMonth(month, cursor) <= 0) continue;
    const key = monthKey(month);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(month);
  }

  return out;
}

const TIME_OPTIONS = [
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '4:00 PM',
  '5:00 PM',
  '6:00 PM',
  '7:00 PM',
  '8:00 PM',
].map((value) => ({ value, label: value }));

const LOCATION_PRESETS = [
  { value: 'voice-lounge', label: 'Voice lounge' },
  { value: 'stage', label: 'Stage' },
  { value: 'general', label: '# general' },
  { value: 'somewhere-else', label: 'Somewhere else' },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function defaultCreateStamp(): { year: number; month: number; day: number } {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {
    year: next.getFullYear(),
    month: next.getMonth(),
    day: next.getDate(),
  };
}

export function EventsView({
  serverId,
  serverName,
  canCreate = false,
}: EventsViewProps) {
  const [extras, setExtras] = useState<SoftEvent[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);

  const sorted = useMemo(
    () =>
      [...eventsForServer(serverId), ...extras].sort(
        (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
      ),
    [serverId, extras],
  );

  const earliest = useMemo(() => {
    if (sorted[0]) {
      const parsed = parseStamp(sorted[0].date);
      return { year: parsed.year, month: parsed.month };
    }
    return { year: 2026, month: 11 };
  }, [sorted]);

  const latest = useMemo(() => {
    const last = sorted[sorted.length - 1];
    if (last) {
      const parsed = parseStamp(last.date);
      return { year: parsed.year, month: parsed.month };
    }
    return null;
  }, [sorted]);

  const [cursor, setCursor] = useState<MonthCursor>(() =>
    initialCursor(sorted),
  );
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [rsvpById, setRsvpById] = useState<Record<string, Rsvp>>(() => {
    const bag = readRsvpStore()[serverId] ?? {};
    const next: Record<string, Rsvp> = {};
    for (const [id, value] of Object.entries(bag)) {
      next[id] = normalizeRsvp(value);
    }
    return next;
  });
  const [notifyById, setNotifyById] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setExtras([]);
    setComposerOpen(false);
    setCursor(initialCursor(eventsForServer(serverId)));
    setSelectedDay(null);
    const bag = readRsvpStore()[serverId] ?? {};
    const next: Record<string, Rsvp> = {};
    for (const [id, value] of Object.entries(bag)) {
      next[id] = normalizeRsvp(value);
    }
    setRsvpById(next);
    setNotifyById({});
    setCopiedId(null);
  }, [serverId]);

  useEffect(() => {
    const store = readRsvpStore();
    store[serverId] = rsvpById;
    writeRsvpStore(store);
  }, [serverId, rsvpById]);

  const prefix = stampPrefix(cursor);

  const stack = useMemo(() => monthsToStack(cursor, sorted), [cursor, sorted]);

  const visible = useMemo(() => {
    return sorted.filter((event) => {
      if (!event.date.startsWith(prefix)) return false;
      if (selectedDay === null) return true;
      return Number(event.date.slice(8, 10)) === selectedDay;
    });
  }, [sorted, prefix, selectedDay]);

  const canPrev =
    cursor.year > earliest.year ||
    (cursor.year === earliest.year && cursor.month > earliest.month);

  const canNext =
    !latest ||
    cursor.year < latest.year ||
    (cursor.year === latest.year && cursor.month < latest.month);

  const moveMonth = (delta: number) => {
    setCursor((current) => shiftMonth(current, delta));
    setSelectedDay(null);
  };

  const selectDayInMonth = (month: MonthCursor, day: number) => {
    const same = month.year === cursor.year && month.month === cursor.month;
    if (!same) {
      setCursor(month);
      setSelectedDay(day);
      return;
    }
    setSelectedDay((current) => (current === day ? null : day));
  };

  const selectEventDay = (event: SoftEvent) => {
    const parsed = parseStamp(event.date);
    if (parsed.year !== cursor.year || parsed.month !== cursor.month) {
      setCursor({ year: parsed.year, month: parsed.month });
      setSelectedDay(parsed.day);
      return;
    }
    setSelectedDay((current) => (current === parsed.day ? null : parsed.day));
  };

  const setRsvp = (id: string, next: Rsvp) => {
    setRsvpById((current) => {
      const prev = current[id] ?? 'none';
      const value = prev === next ? 'none' : next;
      if (value === 'none') {
        const { [id]: _drop, ...rest } = current;
        return rest;
      }
      return { ...current, [id]: value };
    });
  };

  const toggleNotify = (id: string) => {
    setNotifyById((current) => ({ ...current, [id]: !current[id] }));
  };

  const shareEvent = (id: string) => {
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1600);
  };

  const label = monthLabel(cursor);
  const sectionLabel =
    selectedDay !== null
      ? `${MONTHS[cursor.month]} ${selectedDay} — ${visible.length}`
      : `${label} — ${visible.length}`;

  const createEvent = (event: SoftEvent) => {
    setExtras((prev) => [...prev, event]);
    const parsed = parseStamp(event.date);
    setCursor({ year: parsed.year, month: parsed.month });
    setSelectedDay(parsed.day);
    setComposerOpen(false);
  };

  return (
    <ViewShell
      eyebrow={serverName}
      title="Events"
      subtitle="A quiet calendar — move months, pick a day, or browse what’s coming."
      actions={
        canCreate ? (
          <button
            type="button"
            className={`ev-create-btn ${composerOpen ? 'is-open' : ''}`}
            onClick={() => setComposerOpen((open) => !open)}
          >
            {composerOpen ? (
              <>
                <X strokeWidth={2.25} aria-hidden />
                Close
              </>
            ) : (
              <>
                <CalendarPlus strokeWidth={2.25} aria-hidden />
                Create event
              </>
            )}
          </button>
        ) : null
      }
    >
      <div className="ev">
        <div className="ev-list-col">
          {composerOpen && canCreate ? (
            <CreateEventComposer
              defaultDay={selectedDay}
              defaultMonth={cursor}
              onCancel={() => setComposerOpen(false)}
              onCreate={createEvent}
            />
          ) : null}
          <h2 className="ev-section-label">{sectionLabel}</h2>
          {visible.length === 0 ? (
            <EventsEmpty
              monthLabel={label}
              selectedDay={selectedDay}
              monthIndex={cursor.month}
              year={cursor.year}
              canCreate={canCreate}
              onClearDay={() => setSelectedDay(null)}
              onNextMonth={() => moveMonth(1)}
              onCreate={() => setComposerOpen(true)}
            />
          ) : (
            <ul className="ev-list">
              {visible.map((event) => (
                <li key={event.id}>
                  <EventCard
                    event={event}
                    active={
                      selectedDay !== null &&
                      Number(event.date.slice(8, 10)) === selectedDay &&
                      event.date.startsWith(prefix)
                    }
                    rsvp={rsvpById[event.id] ?? 'none'}
                    notified={!!notifyById[event.id]}
                    copied={copiedId === event.id}
                    onSelect={() => selectEventDay(event)}
                    onRsvp={(next) => setRsvp(event.id, next)}
                    onNotify={() => toggleNotify(event.id)}
                    onShare={() => shareEvent(event.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="ev-cal-col">
          <div className="ev-cal-stack">
            {stack.map((month, index) => {
              const focused =
                month.year === cursor.year && month.month === cursor.month;
              const marked = markedDaysForMonth(sorted, month);
              return (
                <SoftCalendar
                  key={monthKey(month)}
                  className={index > 0 ? 'is-upcoming' : undefined}
                  year={month.year}
                  month={month.month}
                  markedDays={marked}
                  selectedDay={focused ? selectedDay : null}
                  showNav={index === 0}
                  canPrev={canPrev}
                  canNext={canNext}
                  onPrevMonth={() => moveMonth(-1)}
                  onNextMonth={() => moveMonth(1)}
                  onSelectDay={(day) => selectDayInMonth(month, day)}
                />
              );
            })}
          </div>
          <p className="ev-cal-hint">
            Bluish rings mark event days. Extra months appear below only when
            something’s booked further out — empty months are skipped.
          </p>
        </aside>
      </div>
    </ViewShell>
  );
}

function CreateEventComposer({
  defaultDay,
  defaultMonth,
  onCancel,
  onCreate,
}: {
  defaultDay: number | null;
  defaultMonth: MonthCursor;
  onCancel: () => void;
  onCreate: (event: SoftEvent) => void;
}) {
  const seed = defaultCreateStamp();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [year, setYear] = useState(defaultMonth.year || seed.year);
  const [month, setMonth] = useState(defaultMonth.month);
  const [day, setDay] = useState(
    defaultDay ?? Math.min(seed.day, daysInMonth(year, defaultMonth.month)),
  );
  const [time, setTime] = useState('6:00 PM');
  const [location, setLocation] = useState(LOCATION_PRESETS[0]!.value);
  const [customWhere, setCustomWhere] = useState('');

  const maxDay = daysInMonth(year, month);
  const dayOptions = Array.from({ length: maxDay }, (_, i) => {
    const value = i + 1;
    return { value, label: String(value) };
  });
  const monthOptions = MONTHS.map((label, index) => ({
    value: index,
    label,
  }));
  const yearOptions = [year - 1, year, year + 1, year + 2].map((value) => ({
    value,
    label: String(value),
  }));

  const whereLabel =
    location === 'somewhere-else'
      ? customWhere.trim() || 'Somewhere else'
      : (LOCATION_PRESETS.find((opt) => opt.value === location)?.label ??
        location);

  const submit = () => {
    const clean = title.trim();
    if (!clean) return;
    const safeDay = Math.min(day, maxDay);
    onCreate({
      id: `local-${Date.now().toString(36)}`,
      title: clean,
      date: `${year}-${pad2(month + 1)}-${pad2(safeDay)}`,
      time,
      where: whereLabel,
      note: note.trim() || 'Community gathering.',
      going: [],
      interestedCount: 0,
    });
  };

  return (
    <form
      className="ev-composer"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="ev-composer-head">
        <p className="ev-composer-title">
          <CalendarPlus strokeWidth={2} aria-hidden />
          New event
        </p>
        <p className="ev-composer-hint">
          Soft picks only — no native date chrome. Creates locally for this
          demo.
        </p>
      </div>

      <label className="ev-composer-label" htmlFor="ev-title">
        Title
      </label>
      <input
        id="ev-title"
        className="ev-composer-input"
        value={title}
        maxLength={100}
        placeholder="Movie night, AMA, launch party…"
        autoFocus
        onChange={(event) => setTitle(event.target.value)}
      />

      <label className="ev-composer-label" htmlFor="ev-note">
        Description
      </label>
      <textarea
        id="ev-note"
        className="ev-composer-textarea"
        rows={3}
        maxLength={280}
        value={note}
        placeholder="What should people expect?"
        onChange={(event) => setNote(event.target.value)}
      />

      <p className="ev-composer-label">Starts</p>
      <div className="ev-composer-date-row">
        <SoftSelect
          aria-label="Month"
          value={month}
          options={monthOptions}
          onChange={(next) => {
            setMonth(next);
            setDay((current) => Math.min(current, daysInMonth(year, next)));
          }}
        />
        <SoftSelect
          aria-label="Day"
          value={Math.min(day, maxDay)}
          options={dayOptions}
          onChange={setDay}
        />
        <SoftSelect
          aria-label="Year"
          value={year}
          options={yearOptions}
          onChange={(next) => {
            setYear(next);
            setDay((current) => Math.min(current, daysInMonth(next, month)));
          }}
        />
        <SoftSelect
          aria-label="Time"
          value={time}
          options={TIME_OPTIONS}
          onChange={setTime}
        />
      </div>

      <p className="ev-composer-label">Location</p>
      <SoftSelect
        aria-label="Location"
        value={location}
        options={LOCATION_PRESETS}
        onChange={setLocation}
      />
      {location === 'somewhere-else' ? (
        <input
          className="ev-composer-input ev-composer-input-follow"
          value={customWhere}
          maxLength={80}
          placeholder="Custom place or link"
          onChange={(event) => setCustomWhere(event.target.value)}
        />
      ) : null}

      <div className="ev-composer-actions">
        <button
          type="submit"
          className="ev-empty-btn is-accent"
          disabled={!title.trim()}
        >
          Create event
        </button>
        <button type="button" className="ev-empty-btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function EventsEmpty({
  monthLabel,
  selectedDay,
  monthIndex,
  year,
  canCreate,
  onClearDay,
  onNextMonth,
  onCreate,
}: {
  monthLabel: string;
  selectedDay: number | null;
  monthIndex: number;
  year: number;
  canCreate: boolean;
  onClearDay: () => void;
  onNextMonth: () => void;
  onCreate: () => void;
}) {
  const dayFocused = selectedDay !== null;
  const title = dayFocused
    ? `Nothing on ${MONTHS[monthIndex]} ${selectedDay}`
    : `Quiet ${monthLabel}`;
  const body = dayFocused
    ? 'This day is clear. Soft open space — pick another day, or keep browsing the month.'
    : 'No gatherings on the books for this month. Peek ahead, or leave the calendar soft and empty for now.';

  return (
    <div className="ev-empty" role="status">
      <div className="ev-empty-stage" aria-hidden="true">
        <span className="ev-empty-orb ev-empty-orb-a" />
        <span className="ev-empty-orb ev-empty-orb-b" />
        <span className="ev-empty-orb ev-empty-orb-c" />
        <div className="ev-empty-card">
          <CalendarDays className="ev-empty-icon" strokeWidth={1.75} />
          <div className="ev-empty-mini-cal">
            <span className="ev-empty-mini-month">{MONTHS[monthIndex]}</span>
            <span className="ev-empty-mini-day">{selectedDay ?? '·'}</span>
            <span className="ev-empty-mini-year">{year}</span>
          </div>
        </div>
      </div>
      <div className="ev-empty-copy">
        <h3 className="ev-empty-title">{title}</h3>
        <p className="ev-empty-text">{body}</p>
        <div className="ev-empty-actions">
          {canCreate ? (
            <button
              type="button"
              className="ev-empty-btn is-accent"
              onClick={onCreate}
            >
              <CalendarPlus
                className="ev-empty-btn-icon"
                strokeWidth={2.25}
                aria-hidden
              />
              Create event
            </button>
          ) : null}
          {dayFocused ? (
            <button type="button" className="ev-empty-btn" onClick={onClearDay}>
              Show whole month
            </button>
          ) : null}
          <button
            type="button"
            className={`ev-empty-btn ${canCreate ? '' : 'is-accent'}`}
            onClick={onNextMonth}
          >
            Next month
            <ChevronRight
              className="ev-empty-btn-icon"
              strokeWidth={2.25}
              aria-hidden
            />
          </button>
        </div>
      </div>
    </div>
  );
}

function EventCard({
  event,
  active,
  rsvp,
  notified,
  copied,
  onSelect,
  onRsvp,
  onNotify,
  onShare,
}: {
  event: SoftEvent;
  active: boolean;
  rsvp: Rsvp;
  notified: boolean;
  copied: boolean;
  onSelect: () => void;
  onRsvp: (next: Rsvp) => void;
  onNotify: () => void;
  onShare: () => void;
}) {
  const day = Number(event.date.slice(8, 10));
  const month = MONTHS[Number(event.date.slice(5, 7)) - 1] ?? '';
  const year = event.date.slice(0, 4);
  const preview = event.going.slice(0, 4);
  const extraGoing = Math.max(0, event.going.length - preview.length);
  const goingCount = event.going.length + (rsvp === 'going' ? 1 : 0);
  const maybeCount = event.interestedCount + (rsvp === 'maybe' ? 1 : 0);

  const goingLabel = (() => {
    if (goingCount === 0) return 'No one going yet';
    const names = event.going.slice(0, 2).map((guest) => guest.name);
    if (rsvp === 'going') names.unshift('You');
    const shown = names.slice(0, 2);
    const rest = goingCount - shown.length;
    if (rest > 0) return `${shown.join(', ')} +${rest} going`;
    if (shown.length === 1) return `${shown[0]} is going`;
    return `${shown.join(' & ')} are going`;
  })();

  const stop = (eventHandler: () => void) => (e: MouseEvent) => {
    e.stopPropagation();
    eventHandler();
  };

  const yourRsvp = rsvpLabel(rsvp);

  return (
    <article
      className={`ev-card ${active ? 'is-active' : ''} ${rsvp !== 'none' ? 'has-rsvp' : ''}`}
      data-rsvp={rsvp}
    >
      {event.bannerSrc ? (
        <button
          type="button"
          className="ev-banner"
          onClick={onSelect}
          aria-label={`Select ${event.title} on calendar`}
        >
          <SoftImage
            className="ev-banner-img"
            src={event.bannerSrc}
            alt=""
            displaySize={640}
            draggable={false}
          />
          <span className="ev-banner-wash" aria-hidden="true" />
          <span className="ev-date ev-date-on-banner" aria-hidden="true">
            <span className="ev-date-month">{month}</span>
            <span className="ev-date-day">{day}</span>
            <span className="ev-date-year">{year}</span>
          </span>
        </button>
      ) : null}

      <div className="ev-card-body">
        <div className="ev-card-main">
          {event.bannerSrc ? null : (
            <button
              type="button"
              className="ev-date"
              onClick={onSelect}
              aria-label={`${month} ${day}, ${year}`}
            >
              <span className="ev-date-month">{month}</span>
              <span className="ev-date-day">{day}</span>
              <span className="ev-date-year">{year}</span>
            </button>
          )}

          <button type="button" className="ev-copy" onClick={onSelect}>
            <span className="ev-title-row">
              <span className="ev-title">{event.title}</span>
              {rsvp !== 'none' ? (
                <span className={`ev-rsvp-pill is-${rsvp}`}>{yourRsvp}</span>
              ) : null}
            </span>
            <span className="ev-meta">
              <span>{event.time}</span>
              <span className="ev-dot" aria-hidden="true" />
              <span className="ev-where">
                <MapPin className="ev-where-icon" strokeWidth={2} aria-hidden />
                {event.where}
              </span>
            </span>
            <span className="ev-note">{event.note}</span>
          </button>
        </div>

        <div className="ev-footer">
          <div className="ev-rsvp" role="group" aria-label="RSVP">
            <button
              type="button"
              className={`ev-action is-going ${rsvp === 'going' ? 'is-on' : ''}`}
              aria-pressed={rsvp === 'going'}
              onClick={stop(() => onRsvp('going'))}
            >
              <Check
                className="ev-action-icon"
                strokeWidth={2.25}
                aria-hidden
              />
              Going
            </button>
            <button
              type="button"
              className={`ev-action is-maybe ${rsvp === 'maybe' ? 'is-on' : ''}`}
              aria-pressed={rsvp === 'maybe'}
              onClick={stop(() => onRsvp('maybe'))}
            >
              Maybe
            </button>
            <button
              type="button"
              className={`ev-action is-not ${rsvp === 'not' ? 'is-on' : ''}`}
              aria-pressed={rsvp === 'not'}
              onClick={stop(() => onRsvp('not'))}
            >
              <X className="ev-action-icon" strokeWidth={2.25} aria-hidden />
              Not
            </button>
          </div>

          <div className="ev-actions">
            <button
              type="button"
              className={`ev-action ${notified ? 'is-on' : ''}`}
              onClick={stop(onNotify)}
              aria-pressed={notified}
            >
              <Bell className="ev-action-icon" strokeWidth={2} aria-hidden />
              {notified ? 'Reminded' : 'Remind'}
            </button>
            <button
              type="button"
              className={`ev-action ${copied ? 'is-on' : ''}`}
              onClick={stop(onShare)}
            >
              <Link2 className="ev-action-icon" strokeWidth={2} aria-hidden />
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>

          <div className="ev-going" title={goingLabel}>
            <div className="ev-going-faces" aria-hidden="true">
              {preview.map((guest) => (
                <span key={guest.email} className="ev-going-face">
                  <UserAvatar name={guest.name} email={guest.email} size={26} />
                </span>
              ))}
              {extraGoing > 0 ? (
                <span className="ev-going-more">+{extraGoing}</span>
              ) : null}
            </div>
            <span className="ev-going-count">
              <Users
                className="ev-going-sub-icon"
                strokeWidth={2}
                aria-hidden
              />
              <span className="ev-going-stat" title="Going">
                {goingCount}
              </span>
              <span className="ev-going-count-sep" aria-hidden="true">
                ·
              </span>
              <span className="ev-going-stat is-muted" title="Maybe">
                {maybeCount}
              </span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
