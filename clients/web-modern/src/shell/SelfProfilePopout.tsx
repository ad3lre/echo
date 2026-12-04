import { Check, Quote, Settings } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  StatusGlyph,
  statusLabel,
  type PresenceStatus,
} from '../avatars/PresenceAvatar';
import { postPresence } from '../api';
import { UserAvatar } from '../avatars/UserAvatar';
import { allowDemoFallback } from '../live';

export type PopoutAnchor = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

type SelfProfilePopoutProps = {
  open: boolean;
  anchor: PopoutAnchor | null;
  status: PresenceStatus;
  customStatus: string;
  profileName: string;
  profileSrc?: string;
  /** Top action rail: open under the avatar so it isn’t clipped by the window edge. */
  preferBelow?: boolean;
  onClose: () => void;
  onStatusChange: (status: PresenceStatus) => void;
  onCustomStatusChange: (value: string) => void;
  onOpenSettings?: () => void;
};

const SELECTABLE: Array<{
  id: PresenceStatus;
  description: string;
}> = [
  {
    id: 'ONLINE',
    description: 'Active and available.',
  },
  {
    id: 'AWAY',
    description: 'Idle — replies may take a moment.',
  },
  {
    id: 'DND',
    description: 'Busy — mute notifications.',
  },
];

const CUSTOM_MAX = 140;

export function SelfProfilePopout({
  open,
  anchor,
  status,
  customStatus,
  profileName,
  profileSrc,
  preferBelow = false,
  onClose,
  onStatusChange,
  onCustomStatusChange,
  onOpenSettings,
}: SelfProfilePopoutProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(customStatus);
  const [placement, setPlacement] = useState<CSSProperties>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) {
      setEditing(false);
      return;
    }
    setDraft(customStatus);
  }, [open, customStatus]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const width = Math.min(320, window.innerWidth - 24);
      const padding = 12;
      const gap = 10;
      const height = panelRef.current?.offsetHeight ?? 280;

      if (!anchor) {
        setPlacement({
          left: Math.max(padding, (window.innerWidth - width) / 2),
          bottom: padding,
          width,
        });
        return;
      }

      if (preferBelow) {
        const left = Math.min(
          Math.max(padding, anchor.right - width),
          window.innerWidth - width - padding,
        );
        const top = Math.min(
          anchor.bottom + gap,
          window.innerHeight - padding - 160,
        );
        const maxHeight = Math.max(160, window.innerHeight - top - padding);
        setPlacement({
          left,
          top,
          bottom: 'auto',
          width,
          maxHeight,
        });
        return;
      }

      let left = anchor.right + gap;
      if (left + width > window.innerWidth - padding) {
        left = Math.max(padding, anchor.left - width - gap);
      }

      const bottom = Math.max(padding, window.innerHeight - anchor.top + 8);
      const maxHeight = Math.max(160, anchor.top - padding - 8);

      setPlacement({
        left,
        bottom,
        width,
        maxHeight,
      });
      void height;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, anchor, preferBelow]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!editing) return;
    const field = inputRef.current;
    if (!field) return;
    field.focus();
    field.style.height = '0px';
    field.style.height = `${Math.min(field.scrollHeight, 120)}px`;
  }, [editing, draft]);

  if (!open) return null;

  const commitCustom = () => {
    onCustomStatusChange(draft.trim().slice(0, CUSTOM_MAX));
    setEditing(false);
  };

  const cancelCustom = () => {
    setDraft(customStatus);
    setEditing(false);
  };

  const onCustomKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelCustom();
      return;
    }
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      commitCustom();
    }
  };

  return createPortal(
    <div className="self-pop-root" role="presentation" onClick={onClose}>
      <article
        ref={panelRef}
        className="self-pop"
        style={placement}
        role="dialog"
        aria-label="Your status"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="self-pop-identity">
          <span className="self-pop-avatar">
            <UserAvatar
              name={profileName}
              email={profileName}
              src={profileSrc}
              size={44}
              priority
            />
            <StatusGlyph
              status={status}
              size={14}
              ring={2.5}
              ringColor="var(--surface-strong)"
            />
          </span>
          <div className="self-pop-identity-copy">
            <span className="self-pop-name">{profileName}</span>
            <span className="self-pop-presence">{statusLabel(status)}</span>
          </div>
          {onOpenSettings ? (
            <button
              type="button"
              className="self-pop-gear self-pop-gear-header"
              aria-label="Open user settings"
              title="User settings"
              onClick={() => {
                onOpenSettings();
                onClose();
              }}
            >
              <Settings
                className="self-pop-gear-icon"
                strokeWidth={2}
                aria-hidden
              />
            </button>
          ) : null}
        </header>

        <section
          className="self-pop-panel"
          onClick={() => {
            if (!editing) {
              setDraft(customStatus);
              setEditing(true);
            }
          }}
        >
          <div className="self-pop-label">Custom status</div>
          <div className="self-pop-status-row">
            <Quote className="self-pop-quote" strokeWidth={2} aria-hidden />
            {editing ? (
              <textarea
                ref={inputRef}
                className="self-pop-status-input"
                rows={1}
                maxLength={CUSTOM_MAX}
                value={draft}
                placeholder="Set a status…"
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commitCustom}
                onKeyDown={onCustomKeyDown}
                onClick={(event) => event.stopPropagation()}
              />
            ) : (
              <p
                className={`self-pop-status-text ${customStatus ? '' : 'is-empty'}`}
              >
                {customStatus || 'Set a status'}
              </p>
            )}
          </div>
        </section>

        <section className="self-pop-panel">
          <div className="self-pop-label">Online status</div>
          <div className="self-pop-options">
            {SELECTABLE.map((option) => {
              const active = status === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`self-pop-option ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    onStatusChange(option.id);
                    if (!allowDemoFallback()) {
                      void postPresence(option.id).catch(() => {
                        /* keep local glyph */
                      });
                    }
                  }}
                >
                  <span className="self-pop-option-glyph">
                    <StatusGlyph
                      status={option.id}
                      size={12}
                      ring={0}
                      ringColor="transparent"
                    />
                  </span>
                  <span className="self-pop-option-copy">
                    <span className="self-pop-option-title">
                      {statusLabel(option.id)}
                    </span>
                    <span className="self-pop-option-desc">
                      {option.description}
                    </span>
                  </span>
                  {active ? (
                    <Check
                      className="self-pop-check"
                      strokeWidth={2.75}
                      aria-hidden
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>
      </article>
    </div>,
    document.body,
  );
}
