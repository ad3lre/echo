import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { UserAvatar } from '../../avatars';
import { CHAT_MEMBERS } from '../../chat/demoChat';
import { allowDemoFallback } from '../../live';
import { publicAsset } from '../../media';
import { EmptyState, Segmented } from './controls';

type Ban = {
  id: string;
  name: string;
  email: string;
  avatarSrc: string;
  reason: string;
  bannedBy: string;
  bannedByAvatar?: string;
  /** Relative expiry label; absent = permanent. */
  expiresLabel?: string;
  createdAtLabel: string;
};

type Filter = 'all' | 'temp' | 'permanent';

const SOFT_KEYS = [
  'cluster',
  'debug',
  'regulator',
  'straum',
  'ween',
  'x2y',
  'yurik',
  'adel',
] as const;

function softAvatar(key: string): string {
  return publicAsset(`avatars/soft/${key}.webp`);
}

function moderatorAvatar(name: string): string | undefined {
  return CHAT_MEMBERS.find(
    (member) => member.name.toLowerCase() === name.toLowerCase(),
  )?.avatarSrc;
}

const SEED: Ban[] = [
  {
    id: 'b1',
    name: 'RaidAlt_902',
    email: 'raid.alt.902',
    avatarSrc: softAvatar(SOFT_KEYS[0]!),
    reason: 'Coordinated spam raid with repeated invite phishing.',
    bannedBy: 'Mia',
    bannedByAvatar: moderatorAvatar('Mia'),
    createdAtLabel: '2 days ago',
  },
  {
    id: 'b2',
    name: 'ShoutBotX',
    email: 'shout.bot',
    avatarSrc: softAvatar(SOFT_KEYS[1]!),
    reason: 'Automated mention spam in 4 channels.',
    bannedBy: 'Jonas',
    bannedByAvatar: moderatorAvatar('Jonas'),
    expiresLabel: 'in 5 days',
    createdAtLabel: '8 hours ago',
  },
  {
    id: 'b3',
    name: 'GhostPing77',
    email: 'ghost.ping',
    avatarSrc: softAvatar(SOFT_KEYS[2]!),
    reason: 'Targeted harassment and repeated evasion.',
    bannedBy: 'Lea',
    bannedByAvatar: moderatorAvatar('Lea'),
    createdAtLabel: 'Yesterday',
  },
  {
    id: 'b4',
    name: 'cooldown_chris',
    email: 'cooldown.chris',
    avatarSrc: softAvatar(SOFT_KEYS[3]!),
    reason: 'Heated argument — cooling off.',
    bannedBy: 'Noah',
    bannedByAvatar: moderatorAvatar('Noah'),
    expiresLabel: 'in 2 days',
    createdAtLabel: '1 day ago',
  },
];

export function BansSection({
  canManage,
  serverId,
}: {
  canManage: boolean;
  serverId?: string;
}) {
  const [bans, setBans] = useState<Ban[]>(() =>
    allowDemoFallback() ? SEED : [],
  );
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [unbanning, setUnbanning] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (allowDemoFallback() || !serverId) return;
    void import('../../api').then(({ fetchServerBans }) =>
      fetchServerBans(serverId)
        .then((rows) =>
          setBans(
            rows.map((row) => ({
              id: row.userId,
              name: row.userId,
              email: row.userId,
              avatarSrc: publicAsset('profile-self.jpg'),
              reason: row.reason || 'No reason',
              bannedBy: 'Moderator',
              createdAtLabel: row.createdAt
                ? new Date(row.createdAt).toLocaleDateString()
                : '—',
            })),
          ),
        )
        .catch(() => setBans([])),
    );
  }, [serverId]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bans.filter(
      (ban) =>
        (filter === 'all' ||
          (filter === 'temp' ? !!ban.expiresLabel : !ban.expiresLabel)) &&
        (!q ||
          ban.name.toLowerCase().includes(q) ||
          ban.reason.toLowerCase().includes(q) ||
          ban.bannedBy.toLowerCase().includes(q)),
    );
  }, [bans, query, filter]);

  const confirmUnban = (id: string) => {
    const finish = () => {
      setBans((prev) => prev.filter((ban) => ban.id !== id));
      setUnbanning(null);
      setReason('');
    };
    if (!allowDemoFallback() && serverId) {
      void import('../../api').then(({ postModerationAction }) =>
        postModerationAction(serverId, {
          action: 'unban',
          targetUserId: id,
          reason: reason || 'Unban',
        })
          .then(finish)
          .catch(() => {
            /* keep row */
          }),
      );
      return;
    }
    finish();
  };

  return (
    <div className="cs-stack ss-list-pane ss-bans">
      <div className="ss-toolbar">
        <label className="ss-search">
          <Search aria-hidden strokeWidth={2} />
          <input
            className="ss-search-input"
            placeholder="Search banned members"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <Segmented
          label="Ban type"
          value={filter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'temp', label: 'Temporary' },
            { value: 'permanent', label: 'Permanent' },
          ]}
          onChange={setFilter}
        />
      </div>

      <div className="ss-bans-head">
        <p className="ss-soft-label">Banned members</p>
        <span className="ss-feed-count">
          {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No bans found" body="Nobody matches this filter." />
      ) : (
        <ul className="ss-ban-list">
          {rows.map((ban) => {
            const isUnbanning = unbanning === ban.id;
            return (
              <li key={ban.id} className="ss-ban-item">
                <div className="ss-ban-row">
                  <UserAvatar
                    name={ban.name}
                    email={ban.email}
                    src={ban.avatarSrc}
                    size={36}
                  />
                  <div className="ss-grow ss-ban-copy">
                    <div className="ss-ban-title-row">
                      <span className="ss-member-name">{ban.name}</span>
                      <span
                        className={`ss-ban-pill ${ban.expiresLabel ? 'is-temp' : 'is-perm'}`}
                      >
                        {ban.expiresLabel ? 'Temporary' : 'Permanent'}
                      </span>
                    </div>
                    <p className="ss-ban-reason">{ban.reason}</p>
                    <p className="ss-ban-meta">
                      Banned by{' '}
                      <span className="ss-ban-mod">
                        {ban.bannedByAvatar ? (
                          <UserAvatar
                            name={ban.bannedBy}
                            email={ban.bannedBy}
                            src={ban.bannedByAvatar}
                            size={16}
                          />
                        ) : null}
                        {ban.bannedBy}
                      </span>
                      <span aria-hidden> · </span>
                      {ban.createdAtLabel}
                      {ban.expiresLabel ? (
                        <>
                          <span aria-hidden> · </span>
                          Expires {ban.expiresLabel}
                        </>
                      ) : null}
                    </p>
                  </div>
                  {canManage && !isUnbanning ? (
                    <button
                      type="button"
                      className="cs-btn cs-btn-ghost ss-btn-sm ss-ban-unban"
                      onClick={() => {
                        setUnbanning(ban.id);
                        setReason('');
                      }}
                    >
                      Unban
                    </button>
                  ) : null}
                </div>

                {isUnbanning ? (
                  <div className="ss-confirm-panel ss-ban-confirm">
                    <p className="ss-confirm-copy">
                      <strong>{ban.name}</strong> can rejoin with a valid
                      invite. A reason is required for the audit log.
                    </p>
                    <div className="ss-ban-confirm-form">
                      <input
                        className="cs-input"
                        placeholder="Reason for unban"
                        value={reason}
                        autoFocus
                        onChange={(event) => setReason(event.target.value)}
                      />
                      <button
                        type="button"
                        className="cs-btn cs-btn-primary ss-inline-btn"
                        disabled={!reason.trim()}
                        onClick={() => confirmUnban(ban.id)}
                      >
                        Confirm unban
                      </button>
                      <button
                        type="button"
                        className="cs-btn cs-btn-ghost ss-inline-btn"
                        onClick={() => setUnbanning(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
