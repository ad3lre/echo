import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { toast } from '../toast';
import {
  MODERATION_ACTION_CONSEQUENCE,
  MODERATION_ACTION_LABEL,
  type ModerationAction,
} from './moderationCopy';
import './safety.css';

export type ModerationActionModalProps = {
  open: boolean;
  action: ModerationAction | null;
  memberName: string;
  onClose: () => void;
  onConfirm?: (action: ModerationAction) => void;
};

export function ModerationActionModal({
  open,
  action,
  memberName,
  onClose,
  onConfirm,
}: ModerationActionModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !action) return null;

  const label = MODERATION_ACTION_LABEL[action];
  const consequence = MODERATION_ACTION_CONSEQUENCE[action];

  const confirm = () => {
    onConfirm?.(action);
    toast(`${label} applied to ${memberName}`, 'success', {
      subtitle: 'Demo only — nothing was sent to a server.',
    });
    onClose();
  };

  return createPortal(
    <div className="sf-root" role="presentation" onClick={onClose}>
      <div
        className="sf-sheet"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="sf-title">
          {label} {memberName}?
        </h2>
        <p className="sf-sub sf-confirm-copy">{consequence}</p>

        <div className="sf-stack">
          <div className="sf-actions">
            <button
              type="button"
              className="sf-btn sf-btn-ghost"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="sf-btn sf-btn-danger"
              onClick={confirm}
            >
              Confirm {label.toLowerCase()}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
