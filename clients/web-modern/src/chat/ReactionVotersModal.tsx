import { X } from 'lucide-react';
import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { UserAvatar } from '../avatars';
import { TwemojiHtml } from './emoji/TwemojiHtml';
import type { ChatMember } from './types';

export type ReactionVotersModalProps = {
  open: boolean;
  emoji: string;
  voters: ChatMember[];
  onClose: () => void;
};

export function ReactionVotersModal({
  open,
  emoji,
  voters,
  onClose,
}: ReactionVotersModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="ch-modal-root" role="presentation" onClick={onClose}>
      <div
        className="ch-modal ch-reaction-voters"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ch-modal-head">
          <div>
            <h2 id={titleId} className="ch-modal-title">
              Reactions
            </h2>
            <p className="ch-modal-sub">
              Who reacted with{' '}
              <TwemojiHtml emoji={emoji} className="ch-reaction-voters-emoji" />
            </p>
          </div>
          <button
            type="button"
            className="ch-modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X strokeWidth={2} aria-hidden />
          </button>
        </div>

        {voters.length === 0 ? (
          <p className="ch-reaction-voters-empty">No one yet.</p>
        ) : (
          <ul className="ch-reaction-voters-list">
            {voters.map((member) => (
              <li key={member.id} className="ch-reaction-voters-row">
                <UserAvatar
                  name={member.name}
                  email={member.email}
                  size={32}
                  src={member.avatarSrc}
                />
                <span className="ch-reaction-voters-copy">
                  <span className="ch-reaction-voters-name">{member.name}</span>
                  {member.role ? (
                    <span className="ch-reaction-voters-role">
                      {member.role}
                    </span>
                  ) : (
                    <span className="ch-reaction-voters-role">
                      @{member.email}
                    </span>
                  )}
                </span>
                <TwemojiHtml
                  emoji={emoji}
                  className="ch-reaction-voters-row-emoji"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>,
    document.body,
  );
}
