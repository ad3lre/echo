import { ChevronDown, SlidersHorizontal, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { previewSoundEvent } from '../demoAudio';
import {
  ECHO_SOUND_IDS,
  SOUND_EVENT_LABELS,
  type SoundEventId,
} from '../types';
import { Switch, type PatchProps } from './shared';

export function SoundsSection({ draft, onPatch }: PatchProps) {
  const [expanded, setExpanded] = useState<SoundEventId | null>(null);
  const sorted = [...ECHO_SOUND_IDS].sort((a, b) =>
    SOUND_EVENT_LABELS[a].localeCompare(SOUND_EVENT_LABELS[b]),
  );

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <SlidersHorizontal aria-hidden strokeWidth={2} />
          Global
        </p>
        <p className="cs-hint">
          Master mute and level for UI and voice cues. Expand a row to tune that
          event’s volume.
        </p>

        <div className="us-toggle-list ss-gap-top">
          <div className="us-toggle-row">
            <span className="us-toggle-main">
              <span className="us-toggle-icon">
                <Volume2 strokeWidth={2} aria-hidden />
              </span>
              <span className="us-toggle-copy">
                <span className="us-toggle-title">All sounds</span>
                <span className="us-toggle-hint">
                  Master mute for UI and voice cues.
                </span>
              </span>
            </span>
            <Switch
              label="All sounds"
              on={draft.soundsEnabled}
              onToggle={() => onPatch({ soundsEnabled: !draft.soundsEnabled })}
            />
          </div>
        </div>

        <label className="cs-field-label ss-gap-top" htmlFor="us-master-vol">
          Master level — {draft.masterVolume}%
        </label>
        <div className="cs-slider-row">
          <input
            id="us-master-vol"
            type="range"
            min={0}
            max={100}
            value={draft.masterVolume}
            disabled={!draft.soundsEnabled}
            onChange={(e) => onPatch({ masterVolume: Number(e.target.value) })}
          />
          <span className="cs-slider-value">{draft.masterVolume}%</span>
        </div>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Volume2 aria-hidden strokeWidth={2} />
          Per-event
        </p>
        <p className="cs-hint">
          Toggle each cue, preview it, or open the slider for a quieter take.
        </p>
        <ul className="us-dense-list ss-gap-top">
          {sorted.map((id) => {
            const open = expanded === id;
            const enabled = draft.soundsEnabled && draft.soundEnabled[id];
            return (
              <li key={id} className="us-sound-item">
                <div className="us-sound-main">
                  <label className="us-sound-check">
                    <input
                      type="checkbox"
                      className="ss-check"
                      checked={draft.soundEnabled[id]}
                      disabled={!draft.soundsEnabled}
                      onChange={() =>
                        onPatch({
                          soundEnabled: {
                            ...draft.soundEnabled,
                            [id]: !draft.soundEnabled[id],
                          },
                        })
                      }
                    />
                    <span>{SOUND_EVENT_LABELS[id]}</span>
                  </label>
                  <div className="us-sound-actions">
                    <button
                      type="button"
                      className="ss-icon-btn"
                      aria-expanded={open}
                      aria-label={`${SOUND_EVENT_LABELS[id]} volume`}
                      disabled={!enabled}
                      onClick={() => setExpanded(open ? null : id)}
                    >
                      <ChevronDown
                        strokeWidth={2.25}
                        style={{
                          transform: open ? 'rotate(180deg)' : undefined,
                        }}
                      />
                    </button>
                    <button
                      type="button"
                      className="ss-icon-btn"
                      aria-label={`Preview ${SOUND_EVENT_LABELS[id]}`}
                      disabled={!enabled}
                      onClick={() =>
                        previewSoundEvent(
                          id,
                          (draft.masterVolume * draft.soundVolume[id]) / 100,
                        )
                      }
                    >
                      <Volume2 strokeWidth={2.25} />
                    </button>
                  </div>
                </div>
                {open ? (
                  <div className="us-sound-expand">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.soundVolume[id]}
                      disabled={!enabled}
                      aria-label={`${SOUND_EVENT_LABELS[id]} volume`}
                      onChange={(e) =>
                        onPatch({
                          soundVolume: {
                            ...draft.soundVolume,
                            [id]: Number(e.target.value),
                          },
                        })
                      }
                    />
                    <span className="cs-slider-value">
                      {draft.soundVolume[id]}%
                    </span>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
