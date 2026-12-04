import type { ReactNode } from 'react';

export function Switch({
  on,
  onToggle,
  label,
  disabled = false,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`cs-switch ${on ? 'is-on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
    >
      <span className="cs-switch-knob" />
    </button>
  );
}

export function FieldRow({
  label,
  hint,
  icon,
  children,
}: {
  label: string;
  hint?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  /* Same rhythm as channel-settings toggle rows; icon rows use perm-bit alignment. */
  return (
    <div className={`cs-toggle-row ${icon ? 'has-leading-icon' : ''}`}>
      <div className={`cs-toggle-main ${icon ? 'has-icon' : ''}`}>
        {icon ? (
          <span className="ss-toggle-icon" aria-hidden>
            {icon}
          </span>
        ) : null}
        <div className="cs-toggle-copy">
          <p className="cs-toggle-title">{label}</p>
          {hint ? <p className="cs-toggle-hint">{hint}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}
