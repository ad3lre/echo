import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { UserAvatar } from '../../avatars';
import { membersForServer } from '../../chat/demoChat';
import { allowDemoFallback, liveMembersForServer } from '../../live';
import { SoftSelect } from '../../ui/SoftSelect';
import { EmptyState } from './controls';

type AuditTab =
  | 'All'
  | 'General'
  | 'Join / leave'
  | 'Message changes'
  | 'Mod: user actions'
  | 'Mod: general actions';

type TimeFilter =
  | 'All'
  | '1h'
  | '6h'
  | '12h'
  | '24h'
  | '3d'
  | '7d'
  | '30d'
  | '90d';

type AuditEntry = {
  id: string;
  actorId: string;
  tab: Exclude<AuditTab, 'All'>;
  actor: string;
  action: string;
  createdAt: number;
};

const AUDIT_TABS: AuditTab[] = [
  'All',
  'General',
  'Join / leave',
  'Message changes',
  'Mod: user actions',
  'Mod: general actions',
];

const TIME_OPTIONS: Array<{ value: TimeFilter; label: string }> = [
  { value: 'All', label: 'All time' },
  { value: '1h', label: 'Last 1 hour' },
  { value: '6h', label: 'Last 6 hours' },
  { value: '12h', label: 'Last 12 hours' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '3d', label: 'Last 3 days' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

const TIME_MS: Record<Exclude<TimeFilter, 'All'>, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '12h': 12 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '3d': 3 * 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000,
};

function formatRelative(createdAt: number, now: number): string {
  const sec = Math.max(0, Math.floor((now - createdAt) / 1000));
  if (sec < 45) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 14) return `${d}d ago`;
  return new Date(createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function splitActionParts(
  action: string,
): Array<{ type: 'text' | 'mention'; value: string }> {
  const out: Array<{ type: 'text' | 'mention'; value: string }> = [];
  const regex = /@([A-Za-z0-9_]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(action))) {
    if (match.index > lastIndex) {
      out.push({ type: 'text', value: action.slice(lastIndex, match.index) });
    }
    out.push({ type: 'mention', value: match[1]! });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < action.length) {
    out.push({ type: 'text', value: action.slice(lastIndex) });
  }
  return out;
}

function buildSeed(serverName: string, now: number): AuditEntry[] {
  const h = 60 * 60 * 1000;
  const d = 24 * h;
  return [
    {
      id: 'ae-1',
      actorId: 'mia',
      tab: 'Mod: general actions',
      actor: 'Mia',
      action: `updated ${serverName} description`,
      createdAt: now - 2 * 60 * 1000,
    },
    {
      id: 'ae-2',
      actorId: 'jonas',
      tab: 'Mod: general actions',
      actor: 'Jonas',
      action: 'created an invite link for @Lea',
      createdAt: now - 34 * 60 * 1000,
    },
    {
      id: 'ae-3',
      actorId: 'lea',
      tab: 'Mod: general actions',
      actor: 'Lea',
      action: 'changed verification level',
      createdAt: now - 2 * h,
    },
    {
      id: 'ae-4',
      actorId: 'noah',
      tab: 'Mod: user actions',
      actor: 'Noah',
      action: 'edited role permissions for @Jonas',
      createdAt: now - 26 * h,
    },
    {
      id: 'ae-5',
      actorId: 'aria',
      tab: 'Message changes',
      actor: 'Aria',
      action: 'deleted a message by @Rio in #general',
      createdAt: now - 3 * d,
    },
    {
      id: 'ae-6',
      actorId: 'mia',
      tab: 'Mod: general actions',
      actor: 'Mia',
      action: 'deleted channel #old-lounge',
      createdAt: now - 12 * d,
    },
    {
      id: 'ae-7',
      actorId: 'sam',
      tab: 'Join / leave',
      actor: 'Sam',
      action: 'joined the server',
      createdAt: now - 18 * d,
    },
    {
      id: 'ae-8',
      actorId: 'rio',
      tab: 'Mod: user actions',
      actor: 'Rio',
      action: 'timed out @Ken for 10 minutes',
      createdAt: now - 5 * h,
    },
    {
      id: 'ae-9',
      actorId: 'jonas',
      tab: 'General',
      actor: 'Jonas',
      action: 'renamed #chat to #general',
      createdAt: now - 40 * d,
    },
    {
      id: 'ae-10',
      actorId: 'lea',
      tab: 'Mod: user actions',
      actor: 'Lea',
      action: 'banned RaidAlt_902',
      createdAt: now - 72 * h,
    },
  ];
}

function ActionText({ action }: { action: string }): ReactNode {
  return (
    <>
      {splitActionParts(action).map((part, index) =>
        part.type === 'mention' ? (
          <span key={`${part.value}-${index}`} className="ss-audit-mention">
            @{part.value}
          </span>
        ) : (
          <span key={`t-${index}`}>{part.value}</span>
        ),
      )}
    </>
  );
}

export type AuditLogSectionProps = {
  serverId: string;
  serverName: string;
};

export function AuditLogSection({
  serverId,
  serverName,
}: AuditLogSectionProps) {
  const [tab, setTab] = useState<AuditTab>('All');
  const [actor, setActor] = useState('All');
  const [range, setRange] = useState<TimeFilter>('30d');
  const now = useMemo(() => Date.now(), []);

  const members = useMemo(
    () =>
      allowDemoFallback()
        ? membersForServer(serverId)
        : liveMembersForServer(serverId),
    [serverId],
  );
  const [liveEntries, setLiveEntries] = useState(() =>
    allowDemoFallback() ? buildSeed(serverName, now) : [],
  );
  useEffect(() => {
    if (allowDemoFallback()) {
      setLiveEntries(buildSeed(serverName, now));
      return;
    }
    void import('../../api').then(({ fetchAuditLog }) =>
      fetchAuditLog(serverId)
        .then((rows) =>
          setLiveEntries(
            rows.map((row) => ({
              id: row.id,
              tab: 'General' as const,
              actorId: row.actorId || 'system',
              actor: row.actorId || 'System',
              action: row.summary || row.action,
              createdAt: row.createdAt
                ? Date.parse(row.createdAt) || Date.now()
                : Date.now(),
            })),
          ),
        )
        .catch(() => setLiveEntries([])),
    );
  }, [serverId, serverName, now]);
  const entries = liveEntries;

  const actorById = useMemo(() => {
    const map = new Map(members.map((member) => [member.id, member]));
    return map;
  }, [members]);

  const actorOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const entry of entries) {
      if (!seen.has(entry.actorId)) seen.set(entry.actorId, entry.actor);
    }
    return [
      { value: 'All', label: 'All actors' },
      ...[...seen.entries()]
        .sort((a, b) => a[1].localeCompare(b[1]))
        .map(([value, label]) => ({ value, label })),
    ];
  }, [entries]);

  const rows = useMemo(() => {
    const minTs = range === 'All' ? -Infinity : now - TIME_MS[range];
    return entries
      .filter((entry) => {
        if (tab !== 'All' && entry.tab !== tab) return false;
        if (actor !== 'All' && entry.actorId !== actor) return false;
        if (entry.createdAt < minTs) return false;
        return true;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, tab, actor, range, now]);

  const filtersActive = tab !== 'All' || actor !== 'All' || range !== 'All';

  const clearFilters = () => {
    setTab('All');
    setActor('All');
    setRange('All');
  };

  return (
    <div className="cs-stack ss-soft-stack ss-audit">
      <section>
        <div className="ss-audit-head">
          <div className="ss-grow">
            <p className="ss-overview-subtitle">Filters</p>
            <p className="cs-hint">
              Narrow by category, actor, or time window.
            </p>
          </div>
          <button
            type="button"
            className="cs-btn cs-btn-ghost ss-btn-sm"
            disabled={!filtersActive}
            onClick={clearFilters}
          >
            Clear
          </button>
        </div>

        <div
          className="ss-audit-tabs"
          role="tablist"
          aria-label="Audit categories"
        >
          {AUDIT_TABS.map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={tab === option}
              className={`ss-audit-tab ${tab === option ? 'is-active' : ''}`}
              onClick={() => setTab(option)}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="ss-audit-filters">
          <div>
            <label className="cs-field-label" htmlFor="ss-audit-actor">
              Actor
            </label>
            <SoftSelect
              id="ss-audit-actor"
              aria-label="Actor"
              value={actor}
              options={actorOptions}
              onChange={setActor}
            />
          </div>
          <div>
            <label className="cs-field-label" htmlFor="ss-audit-time">
              Time window
            </label>
            <SoftSelect
              id="ss-audit-time"
              aria-label="Time window"
              value={range}
              options={TIME_OPTIONS}
              onChange={setRange}
            />
          </div>
        </div>
      </section>

      <section>
        <div className="ss-audit-head">
          <div className="ss-grow">
            <p className="ss-overview-subtitle">Feed</p>
            <p className="cs-hint">
              Recent administrative actions and moderation events.
            </p>
          </div>
          <span className="ss-feed-count">
            {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No matching entries"
            body="Try clearing filters or widening the time window."
          />
        ) : (
          <ul className="ss-audit-list">
            {rows.map((entry) => {
              const member = actorById.get(entry.actorId);
              return (
                <li key={entry.id} className="ss-audit-row">
                  <UserAvatar
                    name={entry.actor}
                    email={member?.email ?? entry.actor}
                    src={member?.avatarSrc}
                    size={32}
                  />
                  <div className="ss-grow ss-audit-body">
                    <span className="ss-audit-category">{entry.tab}</span>
                    <p className="ss-audit-action">
                      <span className="ss-audit-actor">{entry.actor}</span>{' '}
                      <ActionText action={entry.action} />
                    </p>
                  </div>
                  <time
                    className="ss-audit-time"
                    dateTime={new Date(entry.createdAt).toISOString()}
                  >
                    {formatRelative(entry.createdAt, now)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
