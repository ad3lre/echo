import { Clock3, Languages } from 'lucide-react';
import { SoftSelect } from '../../ui/SoftSelect';
import type { PatchProps } from './shared';

const LANGUAGES = [
  { value: 'en-US', label: 'English (US) — chrome' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'de-DE', label: 'Deutsch — chrome' },
  { value: 'fr-FR', label: 'Français' },
  { value: 'es-ES', label: 'Español' },
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'ja-JP', label: '日本語' },
];

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Tokyo',
  'Australia/Sydney',
].map((value) => ({ value, label: value.replace(/_/g, ' ') }));

export function TimeLanguageSection({ draft, onPatch }: PatchProps) {
  const preview = new Intl.DateTimeFormat(draft.language, {
    dateStyle: 'full',
    timeStyle: 'medium',
    timeZone: draft.timeZone,
  }).format(new Date());

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <Languages aria-hidden strokeWidth={2} />
          Language &amp; region
        </p>
        <p className="cs-hint">
          App copy locale and how dates render. Shell chrome ships en + de;
          Deutsch switches rail / gate labels.
        </p>
        <p className="cs-field-label ss-gap-top">App language</p>
        <SoftSelect
          aria-label="App language"
          value={draft.language}
          options={LANGUAGES}
          onChange={(language) => onPatch({ language })}
        />
        <p className="cs-field-label ss-gap-top">Timezone</p>
        <SoftSelect
          aria-label="Timezone"
          value={
            TIMEZONES.some((z) => z.value === draft.timeZone)
              ? draft.timeZone
              : 'UTC'
          }
          options={
            TIMEZONES.some((z) => z.value === draft.timeZone)
              ? TIMEZONES
              : [{ value: draft.timeZone, label: draft.timeZone }, ...TIMEZONES]
          }
          onChange={(timeZone) => onPatch({ timeZone })}
        />
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Clock3 aria-hidden strokeWidth={2} />
          Current preview
        </p>
        <p className="us-preview-time">{preview}</p>
        <p className="cs-hint">
          {draft.language} · {draft.timeZone}
        </p>
      </section>
    </div>
  );
}
