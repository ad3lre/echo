import type { ReactNode } from 'react';

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled = false,
  label,
  className = '',
}: {
  value: T;
  options: Array<{
    value: T;
    label: string;
    disabled?: boolean;
    icon?: ReactNode;
  }>;
  onChange: (value: T) => void;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={`ss-segmented ${className}`.trim()}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          disabled={disabled || option.disabled}
          className={`ss-segmented-item ${value === option.value ? 'is-active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.icon ? (
            <span className="ss-segmented-icon">{option.icon}</span>
          ) : null}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ToggleRow({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="cs-toggle-row">
      <div className="cs-toggle-copy">
        <p className="cs-toggle-title">{title}</p>
        {hint ? <p className="cs-toggle-hint">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="ss-empty">
      <h4>{title}</h4>
      <p>{body}</p>
      {action ? <div className="ss-empty-action">{action}</div> : null}
    </div>
  );
}
