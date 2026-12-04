import { Bell, Hash, Monitor, PhoneCall, Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { SoftSelect } from '../../ui/SoftSelect';
import { previewRingtone } from '../demoAudio';
import { Switch, type PatchProps } from './shared';

const RINGTONES = [
  { value: 'echo-chime', label: 'Echo Chime' },
  { value: 'soft-ping', label: 'Soft Ping' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'none', label: 'None' },
];

export function NotificationsSection({ draft, onPatch }: PatchProps) {
  return (
    <div className="cs-stack us-authored">
      <p className="ss-note">
        Personal defaults for this browser. Per-server overrides live in the
        server menu. Sound toggles sit under Sounds.
      </p>

      <div className="us-notif-grid">
        <section className="us-card">
          <p className="us-card-title">
            <Monitor aria-hidden strokeWidth={2} />
            Desktop &amp; badges
          </p>
          <p className="cs-hint">
            System alerts and unread marks when Echo is in the background.
          </p>
          <div className="us-toggle-list">
            <ToggleRow
              icon={<Bell strokeWidth={2} aria-hidden />}
              title="Desktop alerts"
              hint="Show system alerts when Echo is in the background."
              on={draft.desktopAlerts}
              onToggle={() => onPatch({ desktopAlerts: !draft.desktopAlerts })}
            />
            <div className="us-info-row">
              <Volume2 aria-hidden strokeWidth={2} />
              <div>
                <p className="us-info-title">Sounds moved</p>
                <p className="cs-hint">
                  Master mute, per-event toggles, and previews live under
                  Sounds.
                </p>
              </div>
            </div>
            <ToggleRow
              icon={<Monitor strokeWidth={2} aria-hidden />}
              title="Unread badges"
              hint="Unread dots on servers in the rail."
              on={draft.unreadBadge}
              onToggle={() => onPatch({ unreadBadge: !draft.unreadBadge })}
            />
          </div>
          <button
            type="button"
            className="cs-btn cs-btn-ghost ss-btn-sm ss-gap-top"
            onClick={() => {
              if (typeof Notification === 'undefined') return;
              void Notification.requestPermission().then((perm) => {
                if (perm === 'granted') {
                  new Notification('Echo', {
                    body: 'Desktop notifications are working.',
                  });
                }
              });
            }}
          >
            Send test notification
          </button>
        </section>

        <section className="us-card">
          <p className="us-card-title">
            <Hash aria-hidden strokeWidth={2} />
            Highlights
          </p>
          <p className="cs-hint">
            How mentions and special pings read in chat.
          </p>
          <div className="us-toggle-list">
            <ToggleRow
              icon={<Hash strokeWidth={2} aria-hidden />}
              title="Mention highlights"
              hint={
                draft.mentionHighlights
                  ? 'Emphasizing @everyone and role pings.'
                  : 'Mentions use the default chat style.'
              }
              on={draft.mentionHighlights}
              onToggle={() =>
                onPatch({ mentionHighlights: !draft.mentionHighlights })
              }
            />
          </div>
        </section>

        <section className="us-card us-card-span">
          <p className="us-card-title">
            <PhoneCall aria-hidden strokeWidth={2} />
            Ringtone
          </p>
          <p className="cs-hint">
            Preview plays when you pick a tone. Custom uploads stay plan-gated.
          </p>
          <div className="us-ringtone-row">
            <SoftSelect
              aria-label="Default ringtone"
              value={draft.ringtoneId}
              options={RINGTONES}
              onChange={(ringtoneId) => {
                onPatch({ ringtoneId });
                previewRingtone(ringtoneId);
              }}
            />
            <button
              type="button"
              className="cs-btn cs-btn-ghost ss-btn-sm"
              disabled={draft.ringtoneId === 'none'}
              onClick={() => previewRingtone(draft.ringtoneId)}
            >
              Preview
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function ToggleRow({
  icon,
  title,
  hint,
  on,
  onToggle,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="us-toggle-row">
      <span className="us-toggle-main">
        <span className="us-toggle-icon">{icon}</span>
        <span className="us-toggle-copy">
          <span className="us-toggle-title">{title}</span>
          <span className="us-toggle-hint">{hint}</span>
        </span>
      </span>
      <Switch label={title} on={on} onToggle={onToggle} />
    </div>
  );
}
