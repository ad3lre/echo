import { Check, ChevronDown } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import type { VoiceDeviceOption } from './voiceDevices';

type VoiceControlSplitProps = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  off?: boolean;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  menuLabel: string;
  menuValue: string;
  menuOptions: readonly VoiceDeviceOption[] | VoiceDeviceOption[];
  onMenuChange: (value: string) => void;
  /** Icon-only control for the channel-panel connection bar. */
  compact?: boolean;
};

export function VoiceControlSplit({
  label,
  icon,
  onClick,
  off = false,
  active = false,
  disabled = false,
  title,
  menuLabel,
  menuValue,
  menuOptions,
  onMenuChange,
  compact = false,
}: VoiceControlSplitProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<CSSProperties>({});

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = caretRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = 220;
      let left = rect.right - width;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      const estimated = 12 + menuOptions.length * 40;
      let top = Math.max(8, rect.top - 8 - estimated);
      if (top + estimated > window.innerHeight - 8) {
        top = Math.min(rect.bottom + 6, window.innerHeight - estimated - 8);
      }
      setPlacement({
        position: 'fixed',
        left,
        top,
        width,
        zIndex: 90,
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, menuOptions.length]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={[
        'vc-ctrl-split',
        compact ? 'is-compact' : '',
        off ? 'is-off' : '',
        active ? 'is-active' : '',
        open ? 'is-open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        className="vc-ctrl vc-ctrl-main"
        aria-pressed={active}
        aria-label={compact ? label : undefined}
        disabled={disabled}
        title={title ?? (compact ? label : undefined)}
        onClick={onClick}
      >
        {icon}
        {compact ? null : <span>{label}</span>}
      </button>
      <button
        ref={caretRef}
        type="button"
        className="vc-ctrl-caret"
        aria-label={menuLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        title={menuLabel}
        onClick={() => setOpen((prev) => !prev)}
      >
        <ChevronDown strokeWidth={2.5} aria-hidden />
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              className="vc-device-menu"
              role="listbox"
              aria-label={menuLabel}
              style={placement}
            >
              <p className="vc-device-menu-label">{menuLabel}</p>
              {menuOptions.map((option) => {
                const selected = option.value === menuValue;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`vc-device-option ${selected ? 'is-active' : ''}`}
                    onClick={() => {
                      onMenuChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span>{option.label}</span>
                    {selected ? <Check strokeWidth={2.25} aria-hidden /> : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
