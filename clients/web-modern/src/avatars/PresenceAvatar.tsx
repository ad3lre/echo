import { UserAvatar } from './UserAvatar';

export type PresenceStatus = 'ONLINE' | 'AWAY' | 'DND' | 'OFFLINE';

type PresenceAvatarProps = {
  name: string;
  email: string;
  size?: number;
  status?: PresenceStatus;
  /** Matches the row surface so the status ring blends (leo-bots `ringClassName`). */
  ringColor?: string;
  className?: string;
  src?: string;
};

export function PresenceAvatar({
  name,
  email,
  size = 40,
  status = 'ONLINE',
  ringColor = '#fafafa',
  className,
  src,
}: PresenceAvatarProps) {
  const dot = Math.max(9, Math.round(size * 0.3));
  const ring = Math.max(2, Math.round(size * 0.06));
  return (
    <span
      className={['sp-presence', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
    >
      <UserAvatar name={name} email={email} size={size} src={src} />
      {status ? (
        <StatusGlyph
          status={status}
          size={dot}
          ring={ring}
          ringColor={ringColor}
        />
      ) : null}
    </span>
  );
}

type StatusGlyphProps = {
  status: PresenceStatus;
  size: number;
  ring: number;
  ringColor: string;
  className?: string;
};

/** Shared status cut-in used by PresenceAvatar and the rail profile. */
export function StatusGlyph({
  status,
  size,
  ring,
  ringColor,
  className,
}: StatusGlyphProps) {
  const punched = status === 'OFFLINE' ? ringColor : undefined;

  return (
    <span
      className={['sp-status-dot', `is-${status.toLowerCase()}`, className]
        .filter(Boolean)
        .join(' ')}
      style={{
        width: size,
        height: size,
        borderWidth: ring,
        borderColor:
          status === 'OFFLINE' ? 'var(--sp-placeholder, #c4c4c8)' : ringColor,
        backgroundColor: punched,
      }}
      role="img"
      aria-label={statusLabel(status)}
      title={statusLabel(status)}
    >
      {status === 'DND' ? (
        <span className="sp-status-dash" aria-hidden />
      ) : null}
      {status === 'AWAY' ? (
        <svg className="sp-status-moon" viewBox="0 0 12 12" aria-hidden>
          {/* Surface-colored crescent punch — keeps the yellow circle full-size. */}
          <path
            d="M7.2 1.15a4.85 4.85 0 1 0 0 9.7 4.2 4.2 0 0 1 0-9.7z"
            fill={ringColor}
          />
        </svg>
      ) : null}
    </span>
  );
}

export function statusLabel(status: PresenceStatus): string {
  if (status === 'ONLINE') return 'Online';
  if (status === 'AWAY') return 'Away';
  if (status === 'DND') return 'Do Not Disturb';
  return 'Offline';
}
