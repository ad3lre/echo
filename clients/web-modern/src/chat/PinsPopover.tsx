import { Pin } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UserAvatar } from '../avatars';
import { memberByIdOrStub } from './demoChat';
import type { PinnedMessagePreview } from './pinnedMessages';

type MenuPos = { left: number; top: number };

type PinsPopoverProps = {
  open: boolean;
  anchorEl: HTMLElement | null;
  pins: PinnedMessagePreview[];
  onClose: () => void;
  onJump: (messageId: string) => void;
};

export function PinsPopover({
  open,
  anchorEl,
  pins,
  onClose,
  onJump,
}: PinsPopoverProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<MenuPos>({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!open || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const menu = menuRef.current;
    const width = Math.min(340, window.innerWidth - 16);
    const height = menu?.offsetHeight ?? 280;
    const pad = 8;
    let left = rect.right - width;
    let top = rect.bottom + 8;
    if (left < pad) left = pad;
    if (left + width > window.innerWidth - pad) {
      left = window.innerWidth - width - pad;
    }
    if (top + height > window.innerHeight - pad) {
      top = Math.max(pad, rect.top - height - 8);
    }
    setPos({ left, top });
  }, [open, anchorEl, pins.length]);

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

  return createPortal(
    <div
      ref={menuRef}
      className="ch-pins"
      role="dialog"
      aria-label="Pinned messages"
      style={{ left: pos.left, top: pos.top }}
    >
      <div className="ch-pins-head">
        <Pin className="ch-pins-head-icon" strokeWidth={2} aria-hidden />
        <span className="ch-pins-title">Pinned messages</span>
        <span className="ch-pins-count">{pins.length}</span>
      </div>
      {pins.length === 0 ? (
        <p className="ch-pins-empty">No pins in this channel yet.</p>
      ) : (
        <ul className="ch-pins-list">
          {pins.map((pin) => {
            const author = memberByIdOrStub(pin.authorId);
            return (
              <li key={pin.id}>
                <button
                  type="button"
                  className="ch-pins-row"
                  onClick={() => {
                    onJump(pin.id);
                    onClose();
                  }}
                >
                  <UserAvatar
                    name={author.name}
                    email={author.email}
                    size={28}
                    src={author.avatarSrc}
                  />
                  <span className="ch-pins-copy">
                    <span className="ch-pins-meta">
                      <span className="ch-pins-author">{pin.authorName}</span>
                      <span className="ch-pins-time">
                        {pin.day === 'Today'
                          ? pin.time
                          : `${pin.day} · ${pin.time}`}
                      </span>
                    </span>
                    <span className="ch-pins-preview">{pin.preview}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>,
    document.body,
  );
}
