import { Check, SlidersHorizontal } from 'lucide-react';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { VoiceDeviceOption } from './voiceDevices';

type VoiceDevicesMenuProps = {
  inputValue: string;
  outputValue: string;
  inputOptions: readonly VoiceDeviceOption[] | VoiceDeviceOption[];
  outputOptions: readonly VoiceDeviceOption[] | VoiceDeviceOption[];
  onInputChange: (value: string) => void;
  onOutputChange: (value: string) => void;
};

/** Mixer control for input + output devices (panel connection bar). */
export function VoiceDevicesMenu({
  inputValue,
  outputValue,
  inputOptions,
  outputOptions,
  onInputChange,
  onOutputChange,
}: VoiceDevicesMenuProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<CSSProperties>({});

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = 240;
      /* Open above the trigger, anchored to its right edge. */
      let left = rect.right - width;
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      const estimated =
        24 + (inputOptions.length + outputOptions.length) * 40 + 48;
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
  }, [open, inputOptions.length, outputOptions.length]);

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
    <div ref={rootRef} className={`sp-vc-devices ${open ? 'is-open' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        className="sp-vc-devices-trigger"
        aria-label="Voice mixer"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        title="Input & output devices"
        onClick={() => setOpen((prev) => !prev)}
      >
        <SlidersHorizontal strokeWidth={2.15} aria-hidden />
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              className="vc-device-menu"
              role="listbox"
              aria-label="Voice devices"
              style={placement}
            >
              <p className="vc-device-menu-label">Input</p>
              {inputOptions.map((option) => {
                const selected = option.value === inputValue;
                return (
                  <button
                    key={`in-${option.value}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`vc-device-option ${selected ? 'is-active' : ''}`}
                    onClick={() => {
                      onInputChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span>{option.label}</span>
                    {selected ? <Check strokeWidth={2.25} aria-hidden /> : null}
                  </button>
                );
              })}
              <p className="vc-device-menu-label is-section">Output</p>
              {outputOptions.map((option) => {
                const selected = option.value === outputValue;
                return (
                  <button
                    key={`out-${option.value}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`vc-device-option ${selected ? 'is-active' : ''}`}
                    onClick={() => {
                      onOutputChange(option.value);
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
