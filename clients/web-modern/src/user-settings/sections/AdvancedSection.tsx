import { Bug, Code2, Radio, WifiOff } from 'lucide-react';
import { useI18n } from '../../i18n';
import { Switch, type PatchProps } from './shared';

export function AdvancedSection({ draft, onPatch }: PatchProps) {
  const { t } = useI18n();

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <Code2 aria-hidden strokeWidth={2} />
          Developer
        </p>
        <p className="cs-hint">
          Extra tooling for building and diagnosing Echo. Keep off unless you
          need it.
        </p>
        <div className="us-toggle-list ss-gap-top">
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <Code2 strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Developer mode</span>
                <span className="us-toggle-hint">
                  Copy IDs from context menus and show technical labels.
                </span>
              </span>
            </span>
            <Switch
              label="Developer mode"
              on={draft.developerMode}
              onToggle={() => onPatch({ developerMode: !draft.developerMode })}
            />
          </div>
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <Bug strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Bug hunter mode</span>
                <span className="us-toggle-hint">
                  Surface extra diagnostics in the rail and console.
                </span>
              </span>
            </span>
            <Switch
              label="Bug hunter mode"
              on={draft.bugHunterMode}
              onToggle={() => onPatch({ bugHunterMode: !draft.bugHunterMode })}
            />
          </div>
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <Radio strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">{t.liveDemo}</span>
                <span className="us-toggle-hint">{t.liveDemoHint}</span>
              </span>
            </span>
            <Switch
              label={t.liveDemo}
              on={draft.liveMode}
              onToggle={() => onPatch({ liveMode: !draft.liveMode })}
            />
          </div>
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <WifiOff strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">Server down demo</span>
                <span className="us-toggle-hint">
                  Soft downtime gate (same as ?down=1).
                </span>
              </span>
            </span>
            <Switch
              label="Server down demo"
              on={draft.demoServerDown}
              onToggle={() =>
                onPatch({ demoServerDown: !draft.demoServerDown })
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}
