import { PresenceAvatar } from '../avatars';
import { densityAvatars, useDensity } from '../theme';
import type { DmPreview } from './types';

type DmListItemProps = {
  dm: DmPreview;
  active?: boolean;
  onSelect: (id: string) => void;
};

/** Port of leo-bots Messages `PersonRow` + `PresenceAvatar`. */
export function DmListItem({ dm, active = false, onSelect }: DmListItemProps) {
  const avatarSize = densityAvatars(useDensity()).dmSidebar;
  return (
    <button
      type="button"
      className={`sp-row sp-dm ${active ? 'is-active' : ''}`}
      aria-current={active ? 'true' : undefined}
      onClick={() => onSelect(dm.id)}
    >
      <PresenceAvatar
        name={dm.name}
        email={dm.email}
        size={avatarSize}
        status={dm.status ?? 'ONLINE'}
        ringColor={active ? 'var(--row)' : 'var(--bg-panel)'}
        src={dm.avatarSrc}
      />
      <span className="sp-dm-copy">
        <span className="sp-dm-top">
          <span className="sp-dm-name">{dm.name}</span>
          <span className="sp-dm-time">{dm.time}</span>
        </span>
        <span className="sp-dm-snippet">{dm.snippet}</span>
      </span>
    </button>
  );
}
