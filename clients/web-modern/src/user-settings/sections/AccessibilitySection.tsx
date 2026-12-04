import { Eye, Move } from 'lucide-react';
import { Switch, type PatchProps } from './shared';

export function AccessibilitySection({ draft, onPatch }: PatchProps) {
  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <Eye aria-hidden strokeWidth={2} />
          Readability
        </p>
        <p className="cs-hint">
          Contrast, type, and spacing for easier reading.
        </p>
        <div className="us-toggle-list ss-gap-top">
          <ToggleRow
            title="High contrast"
            hint="Stronger borders and text contrast."
            on={draft.highContrast}
            onToggle={() => onPatch({ highContrast: !draft.highContrast })}
          />
          <ToggleRow
            title="Dyslexia-friendly font"
            hint="Switches UI type to a more open face."
            on={draft.dyslexiaFont}
            onToggle={() => onPatch({ dyslexiaFont: !draft.dyslexiaFont })}
          />
          <ToggleRow
            title="Message spacing"
            hint="Extra vertical room between chat messages."
            on={draft.showMessageSpacing}
            onToggle={() =>
              onPatch({ showMessageSpacing: !draft.showMessageSpacing })
            }
          />
        </div>
        <label className="cs-field-label ss-gap-top" htmlFor="us-font-scale">
          Font scale — {draft.fontScale}%
        </label>
        <div className="cs-slider-row">
          <input
            id="us-font-scale"
            type="range"
            min={85}
            max={135}
            step={5}
            value={draft.fontScale}
            onChange={(e) => onPatch({ fontScale: Number(e.target.value) })}
          />
          <span className="cs-slider-value">{draft.fontScale}%</span>
        </div>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Move aria-hidden strokeWidth={2} />
          Motion &amp; layout
        </p>
        <p className="cs-hint">
          Glass surfaces and decorative motion preferences.
        </p>
        <div className="us-toggle-list ss-gap-top">
          <ToggleRow
            title="Solid glass surfaces"
            hint="Replace blurred glass with opaque panels."
            on={draft.solidGlass}
            onToggle={() => onPatch({ solidGlass: !draft.solidGlass })}
          />
          <ToggleRow
            title="Reduced motion"
            hint="Minimize transitions and decorative motion."
            on={draft.reducedMotion}
            onToggle={() => onPatch({ reducedMotion: !draft.reducedMotion })}
          />
        </div>
      </section>
    </div>
  );
}

function ToggleRow({
  title,
  hint,
  on,
  onToggle,
}: {
  title: string;
  hint: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="us-toggle-row">
      <span className="us-toggle-main">
        <span className="us-toggle-copy">
          <span className="us-toggle-title">{title}</span>
          <span className="us-toggle-hint">{hint}</span>
        </span>
      </span>
      <Switch label={title} on={on} onToggle={onToggle} />
    </div>
  );
}
