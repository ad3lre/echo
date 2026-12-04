import { Bell, Pin, Users } from 'lucide-react';
import { useRef, useState } from 'react';
import { ChannelGlyph } from '../channel-icons';
import type { PinnedMessagePreview } from './pinnedMessages';
import { PinsPopover } from './PinsPopover';

type ChannelHeaderProps = {
  name: string;
  kind: 'text' | 'voice' | 'forum';
  topic: string;
  memberCount: number;
  membersOpen: boolean;
  onToggleMembers: () => void;
  iconKey?: string;
  pins?: PinnedMessagePreview[];
  onJumpToPin?: (messageId: string) => void;
};

export function ChannelHeader({
  name,
  kind,
  topic,
  memberCount,
  membersOpen,
  onToggleMembers,
  iconKey,
  pins = [],
  onJumpToPin,
}: ChannelHeaderProps) {
  const pinBtnRef = useRef<HTMLButtonElement>(null);
  const [pinsOpen, setPinsOpen] = useState(false);

  return (
    <div className="ch-header">
      <div className="ch-header-main">
        <span className="ch-header-mark" aria-hidden="true">
          <ChannelGlyph
            channel={{ name, type: kind, iconKey }}
            className="ch-header-mark-icon"
            size={20}
          />
        </span>
        <div className="ch-header-copy">
          <h1 className="ch-header-name">{name}</h1>
          <p className="ch-header-topic">{topic}</p>
        </div>
      </div>
      <div className="ch-header-actions">
        <button
          ref={pinBtnRef}
          type="button"
          className={`ch-icon-btn ${pinsOpen ? 'is-active' : ''}`}
          aria-label="Pinned messages"
          aria-expanded={pinsOpen}
          onClick={() => setPinsOpen((open) => !open)}
        >
          <Pin className="ch-action-icon" strokeWidth={2} />
          {pins.length > 0 ? (
            <span className="ch-member-count">{pins.length}</span>
          ) : null}
        </button>
        <button
          type="button"
          className="ch-icon-btn"
          aria-label="Notifications"
        >
          <Bell className="ch-action-icon" strokeWidth={2} />
        </button>
        {kind !== 'forum' ? (
          <button
            type="button"
            className={`ch-icon-btn ${membersOpen ? 'is-active' : ''}`}
            aria-label="Members"
            aria-pressed={membersOpen}
            onClick={onToggleMembers}
          >
            <Users className="ch-action-icon" strokeWidth={2} />
            <span className="ch-member-count">{memberCount}</span>
          </button>
        ) : null}
      </div>
      <PinsPopover
        open={pinsOpen}
        anchorEl={pinBtnRef.current}
        pins={pins}
        onClose={() => setPinsOpen(false)}
        onJump={(messageId) => onJumpToPin?.(messageId)}
      />
    </div>
  );
}
