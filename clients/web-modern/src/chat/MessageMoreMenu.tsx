import {
  Copy,
  FileText,
  Flag,
  Forward,
  Link2,
  Pencil,
  Pin,
  PinOff,
  Reply,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type MessageMoreMenuProps = {
  open: boolean;
  anchorEl: HTMLElement | null;
  mine: boolean;
  authorName: string;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onReply: () => void;
  onForward?: () => void;
  onCopyMessage: () => void;
  onCopyRaw: () => void;
  onCopyLink: () => void;
  onViewProfile: () => void;
  onReport?: () => void;
  /** When set, show Pin / Unpin in the more menu. */
  pinned?: boolean;
  onTogglePin?: () => void;
};

type MenuPos = { left: number; top: number };

export function MessageMoreMenu({
  open,
  anchorEl,
  mine,
  authorName,
  onClose,
  onEdit,
  onDelete,
  onReply,
  onForward,
  onCopyMessage,
  onCopyRaw,
  onCopyLink,
  onViewProfile,
  onReport,
  pinned = false,
  onTogglePin,
}: MessageMoreMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<MenuPos>({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!open || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const menu = menuRef.current;
    const width = menu?.offsetWidth ?? 200;
    const height = menu?.offsetHeight ?? 280;
    const pad = 8;
    let left = rect.right - width;
    let top = rect.bottom + 6;
    if (left < pad) left = pad;
    if (left + width > window.innerWidth - pad) {
      left = window.innerWidth - width - pad;
    }
    if (top + height > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - height - 6);
    }
    setPos({ left, top });
  }, [open, anchorEl]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, anchorEl, onClose]);

  if (!open) return null;

  const run = (action: () => void) => {
    action();
    onClose();
  };

  return createPortal(
    <div
      ref={menuRef}
      className="ch-msg-more"
      role="menu"
      aria-label="Message actions"
      style={{ left: pos.left, top: pos.top }}
    >
      {mine && onEdit ? (
        <button
          type="button"
          role="menuitem"
          className="ch-msg-more-item"
          onClick={() => run(onEdit)}
        >
          <Pencil strokeWidth={2} aria-hidden />
          Edit message
        </button>
      ) : null}
      {mine && onDelete ? (
        <button
          type="button"
          role="menuitem"
          className="ch-msg-more-item is-danger"
          onClick={() => run(onDelete)}
        >
          <Trash2 strokeWidth={2} aria-hidden />
          Delete message
        </button>
      ) : null}
      {mine ? <div className="ch-msg-more-sep" role="separator" /> : null}
      <button
        type="button"
        role="menuitem"
        className="ch-msg-more-item"
        onClick={() => run(onReply)}
      >
        <Reply strokeWidth={2} aria-hidden />
        Reply
      </button>
      {onForward ? (
        <button
          type="button"
          role="menuitem"
          className="ch-msg-more-item"
          onClick={() => run(onForward)}
        >
          <Forward strokeWidth={2} aria-hidden />
          Forward
        </button>
      ) : null}
      {onTogglePin ? (
        <button
          type="button"
          role="menuitem"
          className="ch-msg-more-item"
          onClick={() => run(onTogglePin)}
        >
          {pinned ? (
            <PinOff strokeWidth={2} aria-hidden />
          ) : (
            <Pin strokeWidth={2} aria-hidden />
          )}
          {pinned ? 'Unpin message' : 'Pin message'}
        </button>
      ) : null}
      <button
        type="button"
        role="menuitem"
        className="ch-msg-more-item"
        onClick={() => run(onCopyMessage)}
      >
        <Copy strokeWidth={2} aria-hidden />
        Copy message
      </button>
      <button
        type="button"
        role="menuitem"
        className="ch-msg-more-item"
        onClick={() => run(onCopyRaw)}
      >
        <FileText strokeWidth={2} aria-hidden />
        Copy as written
      </button>
      <button
        type="button"
        role="menuitem"
        className="ch-msg-more-item"
        onClick={() => run(onCopyLink)}
      >
        <Link2 strokeWidth={2} aria-hidden />
        Copy message link
      </button>
      <div className="ch-msg-more-sep" role="separator" />
      <button
        type="button"
        role="menuitem"
        className="ch-msg-more-item"
        onClick={() => run(onViewProfile)}
      >
        <User strokeWidth={2} aria-hidden />
        View {authorName}
      </button>
      {!mine && onReport ? (
        <button
          type="button"
          role="menuitem"
          className="ch-msg-more-item is-danger"
          onClick={() => run(onReport)}
        >
          <Flag strokeWidth={2} aria-hidden />
          Report
        </button>
      ) : null}
    </div>,
    document.body,
  );
}
