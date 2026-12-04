import { Check, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { SoftImage } from '../media';
import { toast } from './toastBus';
import type { ToastItem, ToastSeverity } from './types';

type ToastHostProps = {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
};

function SeverityIcon({ severity }: { severity: ToastSeverity }) {
  const props = { strokeWidth: 2.25, 'aria-hidden': true as const };
  if (severity === 'success') return <Check {...props} />;
  if (severity === 'warning') return <TriangleAlert {...props} />;
  if (severity === 'error') return <XCircle {...props} />;
  return <Info {...props} />;
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const [entered, setEntered] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyFocused, setReplyFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [remainingMs, setRemainingMs] = useState(item.durationMs);
  const remainingRef = useRef(item.durationMs);
  const runStartedRef = useRef<number | null>(null);
  const dismissedRef = useRef(false);

  const isMessage = item.variant === 'message';
  const quickReply = item.quickReply;
  const hasReplyText = Boolean(replyText.trim());
  const openLabel = quickReply?.openLabel?.trim() || 'Open';
  const submitLabel = quickReply?.submitLabel?.trim() || 'Send';
  const actionLabel = hasReplyText ? submitLabel : openLabel;
  const timed = item.durationMs > 0;
  const showTimer = timed && item.showProgress !== false;
  const paused = hovered || replyFocused || hasReplyText;
  const progress = timed
    ? Math.max(0, Math.min(1, remainingMs / item.durationMs))
    : 0;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!timed || dismissedRef.current) return;

    if (paused) {
      if (runStartedRef.current != null) {
        const left = Math.max(
          0,
          remainingRef.current - (Date.now() - runStartedRef.current),
        );
        remainingRef.current = left;
        setRemainingMs(left);
        runStartedRef.current = null;
      }
      return;
    }

    runStartedRef.current = Date.now();
    let raf = 0;
    const tick = () => {
      if (dismissedRef.current) return;
      const started = runStartedRef.current;
      if (started == null) return;
      const left = Math.max(0, remainingRef.current - (Date.now() - started));
      setRemainingMs(left);
      if (left <= 0) {
        dismissedRef.current = true;
        onDismiss(item.id);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      if (runStartedRef.current != null) {
        const left = Math.max(
          0,
          remainingRef.current - (Date.now() - runStartedRef.current),
        );
        remainingRef.current = left;
        setRemainingMs(left);
        runStartedRef.current = null;
      }
    };
  }, [timed, paused, item.id, onDismiss]);

  const openThread = () => {
    if (!quickReply) return;
    quickReply.onOpen?.();
    onDismiss(item.id);
  };

  const submitReply = () => {
    const text = replyText.trim();
    if (!text || !quickReply) return;
    quickReply.onSubmit?.(text);
    onDismiss(item.id);
    toast('Reply sent', 'success', {
      title: item.title ? `Replied to ${item.title}` : 'Quick reply',
    });
    setReplyText('');
  };

  const onReplyForm = (event: FormEvent) => {
    event.preventDefault();
    if (hasReplyText) submitReply();
    else openThread();
  };

  const onReplyKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setReplyText('');
    }
  };

  return (
    <div
      className={`em-toast is-${item.severity} ${isMessage ? 'is-message' : ''} ${quickReply ? 'has-quick-reply' : ''} ${showTimer ? 'has-timer' : ''} ${entered ? 'is-in' : ''} ${paused ? 'is-paused' : ''}`}
      role="status"
      aria-live="polite"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setHovered(false);
        }
      }}
    >
      {isMessage ? (
        <div className="em-toast-message">
          <span className="em-toast-avatar-wrap" aria-hidden>
            <span className="em-toast-avatar">
              {item.imageUrl ? (
                <SoftImage
                  src={item.imageUrl}
                  alt=""
                  displaySize={64}
                  draggable={false}
                />
              ) : (
                <span className="em-toast-avatar-fallback">
                  {(item.title || item.message).trim().charAt(0) || '?'}
                </span>
              )}
            </span>
            {item.badge ? (
              <span className="em-toast-badge">{item.badge}</span>
            ) : null}
          </span>
          <div className="em-toast-copy">
            {item.title ? <p className="em-toast-title">{item.title}</p> : null}
            {item.subtitle ? (
              <p className="em-toast-subtitle">{item.subtitle}</p>
            ) : null}
            <p className="em-toast-body">{item.message}</p>
          </div>
        </div>
      ) : (
        <div className="em-toast-default">
          <span className="em-toast-icon" aria-hidden>
            <SeverityIcon severity={item.severity} />
          </span>
          <div className="em-toast-copy">
            {item.title ? <p className="em-toast-title">{item.title}</p> : null}
            {item.subtitle ? (
              <p className="em-toast-subtitle">{item.subtitle}</p>
            ) : null}
            <p className="em-toast-body">{item.message}</p>
          </div>
        </div>
      )}

      {item.actions?.length ? (
        <div className="em-toast-actions">
          {item.actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className={`em-toast-action ${action.kind === 'primary' ? 'is-primary' : ''}`}
              onClick={() => {
                action.onClick();
                if (!action.keepOpen) onDismiss(item.id);
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}

      {quickReply ? (
        <form className="em-toast-quick-reply" onSubmit={onReplyForm}>
          <input
            className="em-toast-quick-input"
            type="text"
            value={replyText}
            maxLength={280}
            placeholder={
              quickReply.placeholder?.trim() || 'Write a quick reply…'
            }
            aria-label="Quick reply"
            onChange={(event) => setReplyText(event.target.value)}
            onKeyDown={onReplyKeyDown}
            onFocus={() => setReplyFocused(true)}
            onBlur={() => setReplyFocused(false)}
          />
          <button
            type="submit"
            className={`em-toast-action is-primary em-toast-quick-send ${hasReplyText ? 'is-send' : 'is-open'}`}
          >
            {actionLabel}
          </button>
        </form>
      ) : null}

      <button
        type="button"
        className="em-toast-close"
        aria-label="Dismiss"
        onClick={() => onDismiss(item.id)}
      >
        <X strokeWidth={2.25} />
      </button>

      {showTimer ? (
        <span
          className={`em-toast-timer ${paused ? 'is-paused' : ''}`}
          aria-hidden
        >
          <span
            className="em-toast-timer-bar"
            style={{ transform: `scaleX(${progress})` }}
          />
        </span>
      ) : null}
    </div>
  );
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="em-toast-viewport" aria-label="Notifications">
      <div className="em-toast-stack">
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={onDismiss} />
        ))}
      </div>
    </div>
  );
}
