import {
  ACCENT_SWATCHES,
  APP_ICON_OPTIONS,
  applyAccent,
  applyDensity,
  applyThemePreference,
  getThemePreference,
  resolveEffectivePreference,
  type AccentId,
  type AppIconId,
} from '../../theme';
import { SoftImage } from '../../media';
import {
  DENSITY_OPTIONS,
  THEMES_SELECTION_COMING_SOON,
  THEME_OPTIONS,
  type DensityChoice,
  type ThemeChoice,
} from '../types';
import {
  readUiShellPreference,
  switchUiShell,
  type UiShellId,
} from '../../shell/uiShellPreference';
import { FieldRow, Switch, type PatchProps } from './shared';

function applyChoice(choice: ThemeChoice, syncWithSystem: boolean) {
  const effective = resolveEffectivePreference(choice, syncWithSystem);
  applyThemePreference(effective, { persist: false });
}

export function StyleSection({ draft, onPatch }: PatchProps) {
  const setTheme = (theme: ThemeChoice) => {
    if (THEMES_SELECTION_COMING_SOON) return;
    onPatch({ theme });
    applyChoice(theme, draft.syncSystemTheme);
  };

  const setDensity = (density: DensityChoice) => {
    onPatch({ density });
    applyDensity(density);
  };

  const setAccent = (accentId: AccentId) => {
    onPatch({ accentId });
    applyAccent(accentId, { saturate: draft.saturateAccents });
  };

  const setAppIcon = (appIconId: AppIconId) => {
    onPatch({ appIconId });
  };

  const activeShell: UiShellId = readUiShellPreference();

  return (
    <div className="cs-stack">
      <div>
        <p className="cs-field-label">Client shell</p>
        <div
          className="us-density-list"
          role="radiogroup"
          aria-label="Client shell"
        >
          {(
            [
              ['modern', 'Modern', 'This React shell at /modern/'],
              ['classic', 'Classic', 'Vue Echo at chat-echo.com/'],
            ] as const
          ).map(([id, label, desc]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={activeShell === id}
              className={`us-density-row ${activeShell === id ? 'is-active' : ''}`}
              onClick={() => {
                if (id !== activeShell) switchUiShell(id);
              }}
            >
              <strong>{label}</strong>
              <span>{desc}</span>
            </button>
          ))}
        </div>
      </div>

      {THEMES_SELECTION_COMING_SOON ? (
        <p className="ss-note">Theme selection is coming soon.</p>
      ) : null}

      <div>
        <p className="cs-field-label">Theme</p>
        <div className="us-theme-grid" role="radiogroup" aria-label="Theme">
          {THEME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={draft.theme === opt.id}
              disabled={THEMES_SELECTION_COMING_SOON}
              className={`us-theme-card is-${opt.id.toLowerCase()} ${draft.theme === opt.id ? 'is-active' : ''}`}
              onClick={() => setTheme(opt.id)}
            >
              <span className="us-theme-swatch" />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
        <p className="cs-hint">
          Amoled is true black, Sunny is warm cream. Active shell:{' '}
          {getThemePreference()}.
        </p>
      </div>

      <div>
        <p className="cs-field-label">App icon</p>
        <div
          className="us-app-icon-grid"
          role="radiogroup"
          aria-label="App icon"
        >
          {APP_ICON_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={draft.appIconId === opt.id}
              className={`us-app-icon-card ${draft.appIconId === opt.id ? 'is-active' : ''}`}
              onClick={() => setAppIcon(opt.id)}
            >
              <SoftImage
                className="us-app-icon-face"
                src={opt.src}
                alt=""
                width={40}
                height={40}
                displaySize={96}
                showMissing={false}
                draggable={false}
              />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
        <p className="cs-hint">
          Soft marks from public Echo assets — drives the rail home glyph.
        </p>
      </div>

      <div>
        <p className="cs-field-label">Accent</p>
        <div
          className="us-accent-grid"
          role="radiogroup"
          aria-label="Accent color"
        >
          {ACCENT_SWATCHES.map((swatch) => (
            <button
              key={swatch.id}
              type="button"
              role="radio"
              aria-checked={draft.accentId === swatch.id}
              className={`us-accent-swatch ${draft.accentId === swatch.id ? 'is-active' : ''}`}
              style={{ ['--swatch' as string]: swatch.accent }}
              title={swatch.label}
              onClick={() => setAccent(swatch.id)}
            >
              <span className="us-accent-dot" aria-hidden />
              <span className="us-accent-label">{swatch.label}</span>
            </button>
          ))}
        </div>
        <p className="cs-hint">
          Wires CSS variables (--accent, --accent-soft, --accent-ink).
        </p>
      </div>

      <div className="us-style-grid">
        <div className="ss-form-card">
          <p className="ss-form-title">Server rail</p>
          <div className="us-rail-picker" role="radiogroup" aria-label="Rail">
            {(
              [
                ['left', 'Left'],
                ['top', 'Top'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={draft.railPlacement === id}
                className={`us-rail-option ${draft.railPlacement === id ? 'is-active' : ''}`}
                onClick={() => onPatch({ railPlacement: id })}
              >
                <span className={`us-rail-preview is-${id}`} aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <p className="cs-hint">
            Top puts the server strip across the window; Left keeps the classic
            column.
          </p>
        </div>

        <div className="ss-form-card">
          <p className="ss-form-title">Density</p>
          <div className="us-density-list">
            {DENSITY_OPTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`us-density-row ${draft.density === d.id ? 'is-active' : ''}`}
                onClick={() => setDensity(d.id)}
              >
                <strong>{d.label}</strong>
                <span>{d.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ss-toggle-stack">
        <FieldRow
          label="Sync with system theme"
          hint="Uses normal Light or Dark from the OS. Sunny/Amoled only apply when that scheme matches your pick."
        >
          <Switch
            label="Sync with system theme"
            on={draft.syncSystemTheme}
            onToggle={() => {
              const next = !draft.syncSystemTheme;
              onPatch({ syncSystemTheme: next });
              applyChoice(draft.theme, next);
            }}
          />
        </FieldRow>
        <FieldRow
          label="Vibrant accents"
          hint="Richer accent washes on interactive chrome."
        >
          <Switch
            label="Vibrant accents"
            on={draft.saturateAccents}
            onToggle={() => {
              const next = !draft.saturateAccents;
              onPatch({ saturateAccents: next });
              applyAccent(draft.accentId, { saturate: next });
            }}
          />
        </FieldRow>
        <FieldRow
          label="Servers always on"
          hint="Keep the server rail expanded."
        >
          <Switch
            label="Servers always on"
            on={draft.serversAlwaysOn}
            onToggle={() =>
              onPatch({ serversAlwaysOn: !draft.serversAlwaysOn })
            }
          />
        </FieldRow>
        <FieldRow
          label="Extended server list"
          hint="Show more servers before folding into overflow."
        >
          <Switch
            label="Extended server list"
            on={draft.extendedServerList}
            onToggle={() =>
              onPatch({ extendedServerList: !draft.extendedServerList })
            }
          />
        </FieldRow>
      </div>
    </div>
  );
}
