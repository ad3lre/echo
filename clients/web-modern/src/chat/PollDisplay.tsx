import { useEffect, useMemo, useState } from 'react';
import { isPollEnded } from './polls';
import type { PollData, PollOption } from './types';

type PollDisplayProps = {
  poll: PollData;
  currentUserId?: string;
  onVote: (optionId: string) => void;
};

function formatRemaining(endsAt: string, now: number): string {
  const end = Date.parse(endsAt);
  if (!Number.isFinite(end)) return '';
  const diff = end - now;
  if (diff <= 0) return 'Ended';
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `${mins}m left`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h left`;
  return `${Math.round(hours / 24)}d left`;
}

export function PollDisplay({
  poll,
  currentUserId = 'self',
  onVote,
}: PollDisplayProps) {
  const [now, setNow] = useState(() => Date.now());
  const ended = isPollEnded(poll.endsAt, now);

  useEffect(() => {
    if (!poll.endsAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [poll.endsAt]);

  const totalVotes = useMemo(
    () => poll.options.reduce((sum, opt) => sum + opt.votes, 0),
    [poll.options],
  );

  const userVoted = poll.options.some((opt) =>
    opt.voterIds.includes(currentUserId),
  );
  const showTallies = ended || userVoted || !currentUserId;

  const percent = (opt: PollOption) => {
    if (totalVotes === 0) return 0;
    return Math.round((opt.votes / totalVotes) * 100);
  };

  const votedOn = (opt: PollOption) => opt.voterIds.includes(currentUserId);

  return (
    <div className="ch-poll">
      <div className="ch-poll-head">
        <h3 className="ch-poll-question">{poll.question}</h3>
        {poll.endsAt ? (
          <span className="ch-poll-time">
            {formatRemaining(poll.endsAt, now)}
          </span>
        ) : null}
      </div>
      <div className="ch-poll-options" role="list">
        {poll.options.map((opt) => {
          const selected = votedOn(opt);
          const pct = percent(opt);
          return (
            <button
              key={opt.id}
              type="button"
              role="listitem"
              className={`ch-poll-option ${selected ? 'is-selected' : ''} ${ended ? 'is-ended' : ''}`}
              disabled={ended}
              onClick={() => onVote(opt.id)}
              aria-pressed={selected}
            >
              {showTallies ? (
                <span
                  className="ch-poll-option-fill"
                  style={{ width: `${pct}%` }}
                  aria-hidden
                />
              ) : null}
              <span className="ch-poll-option-row">
                <span className="ch-poll-option-label">
                  {opt.emoji ? (
                    <span className="ch-poll-option-emoji" aria-hidden>
                      {opt.emoji}
                    </span>
                  ) : null}
                  {opt.text}
                </span>
                {showTallies ? (
                  <span className="ch-poll-option-pct">{pct}%</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      <div className="ch-poll-foot">
        <span>
          {totalVotes} vote{totalVotes === 1 ? '' : 's'}
          {poll.anonymous ? ' · anonymous' : ''}
        </span>
        {!ended && userVoted ? (
          <span className="ch-poll-hint">Tap again to change</span>
        ) : null}
      </div>
    </div>
  );
}
