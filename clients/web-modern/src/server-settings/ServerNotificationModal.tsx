import { Bell, BellOff, Hash, User } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  SERVER_NOTIFICATION_OPTIONS,
  type ServerNotificationLevel,
} from './types';
import '../channel-settings/channel-settings.css';
import './server-notification-modal.css';

type ServerNotificationModalProps = {
  open: boolean;
  serverName: string;
  level: ServerNotificationLevel;
  onClose: () => void;
  onSave: (level: ServerNotificationLevel) => void;
};

function LevelIcon({ level }: { level: ServerNotificationLevel }): ReactNode {
  if (level === 'all' || level === 'all_messages') {
    return <Bell strokeWidth={2} aria-hidden />;
  }
  if (level === 'mentions') return <Hash strokeWidth={2} aria-hidden />;
  if (level === 'mentions_direct') return <User strokeWidth={2} aria-hidden />;
  return <BellOff strokeWidth={2} aria-hidden />;
}

export function ServerNotificationModal({
  open,
  serverName,
  level,
  onClose,
  onSave,
}: ServerNotificationModalProps) {
  const [draft, setDraft] = useState(level);

  useEffect(() => {
    if (open) setDraft(level);
  }, [open, level]);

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
    <div className="cs-root" role="presentation" onClick={onClose}>
      <div
        className="snm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="snm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="snm-title" className="snm-title">
          Notification settings
        </h2>
        <p className="snm-body">
          Choose when Echo notifies you for <strong>{serverName}</strong>.
        </p>
        <ul className="snm-list" role="radiogroup" aria-labelledby="snm-title">
          {SERVER_NOTIFICATION_OPTIONS.map((option) => {
            const active = draft === option.value;
            return (
              <li key={option.value}>
                <button
                  type="button"
                  className={`snm-option ${active ? 'is-active' : ''}`}
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setDraft(option.value);
                    onSave(option.value);
                  }}
                >
                  <span className="snm-option-icon">
                    <LevelIcon level={option.value} />
                  </span>
                  <span className="snm-option-copy">
                    <strong>{option.label}</strong>
                    <span>{option.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="snm-footer">
          <button
            type="button"
            className="cs-btn cs-btn-primary"
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
