import { ChevronLeft, ChevronRight } from 'lucide-react';

type SoftCalendarProps = {
  year: number;
  month: number; // 0-indexed
  markedDays: number[];
  selectedDay?: number | null;
  onSelectDay?: (day: number) => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  /** When false, previous is disabled (optional clamp). */
  canPrev?: boolean;
  canNext?: boolean;
  /** Hide month nav — used for stacked upcoming months. */
  showNav?: boolean;
  className?: string;
};

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function SoftCalendar({
  year,
  month,
  markedDays,
  selectedDay = null,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
  canPrev = true,
  canNext = true,
  showNav = true,
  className = '',
}: SoftCalendarProps) {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday-first offset
  const startOffset = (first.getDay() + 6) % 7;
  const label = first.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const marked = new Set(markedDays);
  const cells: Array<number | null> = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const eventCount = markedDays.length;
  const sub =
    eventCount > 0
      ? `${eventCount} day${eventCount === 1 ? '' : 's'} with events`
      : 'No events this month';

  return (
    <div className={['cal', className].filter(Boolean).join(' ')}>
      <div className="cal-head">
        <div className="cal-head-row">
          {showNav ? (
            <button
              type="button"
              className="cal-nav"
              aria-label="Previous month"
              disabled={!canPrev || !onPrevMonth}
              onClick={onPrevMonth}
            >
              <ChevronLeft strokeWidth={2.25} aria-hidden />
            </button>
          ) : (
            <span className="cal-nav-spacer" aria-hidden="true" />
          )}
          <div className="cal-head-copy">
            <h2 className="cal-title">{label}</h2>
            <p className="cal-sub">{sub}</p>
          </div>
          {showNav ? (
            <button
              type="button"
              className="cal-nav"
              aria-label="Next month"
              disabled={!canNext || !onNextMonth}
              onClick={onNextMonth}
            >
              <ChevronRight strokeWidth={2.25} aria-hidden />
            </button>
          ) : (
            <span className="cal-nav-spacer" aria-hidden="true" />
          )}
        </div>
      </div>
      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day} className="cal-weekday">
            {day}
          </span>
        ))}
      </div>
      <div className="cal-grid" role="grid" aria-label={label}>
        {cells.map((day, index) => {
          if (day === null) {
            return <span key={`e-${index}`} className="cal-cell is-empty" />;
          }
          const isMarked = marked.has(day);
          const isSelected = selectedDay === day;
          return (
            <button
              key={day}
              type="button"
              role="gridcell"
              className={[
                'cal-cell',
                isMarked ? 'is-marked' : '',
                isSelected ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-label={`${label} ${day}${isMarked ? ', has events' : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelectDay?.(day)}
            >
              <span className="cal-day">{day}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
