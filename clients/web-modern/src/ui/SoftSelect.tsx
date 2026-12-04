import { Check, ChevronDown } from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import './soft-select.css';

export type SoftSelectOption<T extends string | number = string> = {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
};

type SoftSelectProps<T extends string | number> = {
  id?: string;
  value: T;
  options: SoftSelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  'aria-label'?: string;
  className?: string;
  /** Optional leading glyph inside the trigger. */
  leading?: ReactNode;
};

export function SoftSelect<T extends string | number>({
  id,
  value,
  options,
  onChange,
  placeholder = 'Select…',
  disabled = false,
  className = '',
  leading,
  'aria-label': ariaLabel,
}: SoftSelectProps<T>) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<CSSProperties>({});
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = options.find((option) => option.value === value);
  const enabledIndexes = useMemo(
    () =>
      options
        .map((option, index) => (option.disabled ? -1 : index))
        .filter((index) => index >= 0),
    [options],
  );

  useEffect(() => {
    if (!open) return;
    const selectedIndex = options.findIndex((option) => option.value === value);
    setActiveIndex(
      selectedIndex >= 0 && !options[selectedIndex]?.disabled
        ? selectedIndex
        : (enabledIndexes[0] ?? 0),
    );
  }, [open, options, value, enabledIndexes]);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const trigger = triggerRef.current?.getBoundingClientRect();
      if (!trigger) return;
      const padding = 10;
      const width = trigger.width;
      const estimated = Math.min(280, 12 + options.length * 40);
      let top = trigger.bottom + 6;
      if (top + estimated > window.innerHeight - padding) {
        top = Math.max(padding, trigger.top - estimated - 6);
      }
      setPlacement({
        left: trigger.left,
        top,
        width,
        maxHeight: Math.min(280, window.innerHeight - padding * 2),
      });
    };
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const dir = event.key === 'ArrowDown' ? 1 : -1;
        setActiveIndex((current) => {
          const pos = enabledIndexes.indexOf(current);
          if (pos < 0) return enabledIndexes[0] ?? 0;
          const next =
            enabledIndexes[
              (pos + dir + enabledIndexes.length) % enabledIndexes.length
            ];
          return next ?? current;
        });
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const option = options[activeIndex];
        if (!option || option.disabled) return;
        onChange(option.value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, activeIndex, enabledIndexes, onChange, options]);

  return (
    <div
      ref={rootRef}
      className={`soft-select ${open ? 'is-open' : ''} ${className}`.trim()}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="soft-select-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        onClick={() => {
          if (disabled) return;
          setOpen((value) => !value);
        }}
      >
        {leading ? (
          <span className="soft-select-leading">{leading}</span>
        ) : null}
        <span
          className={`soft-select-value ${selected ? '' : 'is-placeholder'}`}
        >
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown className="soft-select-chevron" strokeWidth={2.25} />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              className="soft-select-menu"
              style={placement}
              role="listbox"
              aria-label={ariaLabel}
            >
              <div className="soft-select-menu-scroll">
                {options.map((option, index) => {
                  const isSelected = option.value === value;
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={String(option.value)}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={option.disabled}
                      className={`soft-select-option ${isSelected ? 'is-selected' : ''} ${isActive ? 'is-active' : ''}`}
                      onMouseEnter={() => {
                        if (!option.disabled) setActiveIndex(index);
                      }}
                      onClick={() => {
                        if (option.disabled) return;
                        onChange(option.value);
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                    >
                      <span className="soft-select-option-copy">
                        <span className="soft-select-option-label">
                          {option.label}
                        </span>
                        {option.description ? (
                          <span className="soft-select-option-desc">
                            {option.description}
                          </span>
                        ) : null}
                      </span>
                      {isSelected ? (
                        <Check
                          className="soft-select-check"
                          strokeWidth={2.5}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
