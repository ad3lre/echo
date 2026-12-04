import type { ServerSettingsState } from '../types';
import { Switch } from './shared';

export type PatchSectionProps = {
  draft: ServerSettingsState;
  canManage: boolean;
  onPatch: (partial: Partial<ServerSettingsState>) => void;
};

export function SecuritySection({
  draft,
  canManage,
  onPatch,
}: PatchSectionProps) {
  return (
    <div className="cs-stack ss-soft-stack">
      <header className="ss-soft-head">
        <p className="ss-overview-subtitle">Verification gates</p>
        <p className="cs-hint">
          Who must prove themselves before chatting in this server.
        </p>
      </header>

      <div className="ss-soft-toggles">
        <SoftToggle
          title="Require verified email"
          hint="Members must confirm an email address before chatting."
          on={draft.requireEmail}
          disabled={!canManage}
          onToggle={() => onPatch({ requireEmail: !draft.requireEmail })}
        />
        <SoftToggle
          title="Require phone number"
          hint="Phone verification isn’t available yet."
          soon
          on={false}
          disabled
          onToggle={() => undefined}
        />
        <SoftToggle
          title="Require 2FA for moderators"
          hint="Two-factor auth isn’t available yet."
          soon
          on={false}
          disabled
          onToggle={() => undefined}
        />
        <SoftToggle
          title="Require mature account"
          hint="Only accounts older than 7 days can participate."
          on={draft.requireMature}
          disabled={!canManage}
          onToggle={() => onPatch({ requireMature: !draft.requireMature })}
        />
        <SoftToggle
          title="Allow guests"
          hint="Let people read public channels without joining."
          on={draft.allowGuests}
          disabled={!canManage}
          onToggle={() => onPatch({ allowGuests: !draft.allowGuests })}
        />
      </div>

      <p className="ss-note">
        Gates stack. Stronger requirements apply before anyone can post or join
        voice.
      </p>
    </div>
  );
}

function SoftToggle({
  title,
  hint,
  on,
  onToggle,
  disabled,
  soon,
}: {
  title: string;
  hint: string;
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
  soon?: boolean;
}) {
  return (
    <div className={`ss-soft-toggle ${disabled ? 'is-disabled' : ''}`}>
      <span className="ss-toggle-copy">
        <span className="ss-toggle-title">{title}</span>
        <span className="ss-toggle-hint">{hint}</span>
      </span>
      {soon ? (
        <span className="ss-soon-chip">Soon</span>
      ) : (
        <Switch label={title} on={on} disabled={disabled} onToggle={onToggle} />
      )}
    </div>
  );
}
