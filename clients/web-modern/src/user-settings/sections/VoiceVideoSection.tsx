import { AudioWaveform, Camera, Mic, Volume2 } from 'lucide-react';
import { SoftSelect } from '../../ui/SoftSelect';
import {
  VOICE_CAMERA_DEVICES,
  VOICE_INPUT_DEVICES,
  VOICE_OUTPUT_DEVICES,
} from '../../voice/voiceDevices';
import {
  patchVoicePrefs,
  useVoicePrefs,
  type VoicePrefs,
} from '../../voice/voicePrefsStore';
import { Switch, type PatchProps } from './shared';
import type { UserSettingsState } from '../types';

type SharedVoiceKey = keyof VoicePrefs;

function patchShared(
  onPatch: PatchProps['onPatch'],
  partial: Partial<VoicePrefs> & Partial<UserSettingsState>,
) {
  const shared: Partial<VoicePrefs> = {};
  for (const key of Object.keys(partial) as SharedVoiceKey[]) {
    if (
      key === 'inputDevice' ||
      key === 'outputDevice' ||
      key === 'cameraDevice' ||
      key === 'echoCancellation' ||
      key === 'noiseSuppression' ||
      key === 'autoGainControl' ||
      key === 'useBVC'
    ) {
      const value = partial[key];
      if (value !== undefined) {
        (shared as Record<string, unknown>)[key] = value;
      }
    }
  }
  if (Object.keys(shared).length > 0) patchVoicePrefs(shared);
  onPatch(partial);
}

export function VoiceVideoSection({ draft, onPatch }: PatchProps) {
  const prefs = useVoicePrefs();
  const krisp = draft.voiceProcessingMode === 'krisp';

  return (
    <div className="cs-stack us-authored">
      <section className="us-card">
        <p className="us-card-title">
          <Mic aria-hidden strokeWidth={2} />
          Input
        </p>
        <p className="cs-hint">
          Mic device, level, and gate for voice channels.
        </p>
        <p className="cs-field-label ss-gap-top">Input device</p>
        <SoftSelect
          aria-label="Input device"
          value={prefs.inputDevice}
          options={[...VOICE_INPUT_DEVICES]}
          onChange={(inputDevice) => patchShared(onPatch, { inputDevice })}
        />
        <label className="cs-field-label ss-gap-top" htmlFor="us-in-vol">
          Input volume — {draft.inputVolume}%
        </label>
        <div className="cs-slider-row">
          <input
            id="us-in-vol"
            type="range"
            min={0}
            max={100}
            value={draft.inputVolume}
            onChange={(e) => onPatch({ inputVolume: Number(e.target.value) })}
          />
          <span className="cs-slider-value">{draft.inputVolume}%</span>
        </div>
        <div className="us-mic-meter" aria-hidden>
          <span
            className="us-mic-meter-fill"
            style={{ width: `${Math.min(100, draft.inputVolume * 0.7)}%` }}
          />
        </div>
        <label className="cs-field-label" htmlFor="us-gate">
          Input sensitivity — {draft.inputSensitivity}%
        </label>
        <div className="cs-slider-row">
          <input
            id="us-gate"
            type="range"
            min={0}
            max={100}
            value={draft.inputSensitivity}
            onChange={(e) =>
              onPatch({ inputSensitivity: Number(e.target.value) })
            }
          />
          <span className="cs-slider-value">{draft.inputSensitivity}%</span>
        </div>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Volume2 aria-hidden strokeWidth={2} />
          Output
        </p>
        <p className="cs-hint">Where voice and UI audio play back.</p>
        <p className="cs-field-label ss-gap-top">Output device</p>
        <SoftSelect
          aria-label="Output device"
          value={prefs.outputDevice}
          options={[...VOICE_OUTPUT_DEVICES]}
          onChange={(outputDevice) => patchShared(onPatch, { outputDevice })}
        />
        <label className="cs-field-label ss-gap-top" htmlFor="us-out-vol">
          Output volume — {draft.outputVolume}%
        </label>
        <div className="cs-slider-row">
          <input
            id="us-out-vol"
            type="range"
            min={0}
            max={100}
            value={draft.outputVolume}
            onChange={(e) => onPatch({ outputVolume: Number(e.target.value) })}
          />
          <span className="cs-slider-value">{draft.outputVolume}%</span>
        </div>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <AudioWaveform aria-hidden strokeWidth={2} />
          Processing
        </p>
        <p className="cs-hint">
          Noise handling and outbound gating for clearer voice.
        </p>
        <p className="cs-field-label ss-gap-top">Voice processing</p>
        <SoftSelect
          aria-label="Voice processing"
          value={draft.voiceProcessingMode}
          options={[
            { value: 'krisp', label: 'Enhanced (Krisp)' },
            { value: 'browser', label: 'Standard (browser)' },
            { value: 'native', label: 'Minimal (native)' },
          ]}
          onChange={(voiceProcessingMode) => onPatch({ voiceProcessingMode })}
        />
        {krisp ? (
          <>
            <p className="cs-field-label ss-gap-top">Krisp quality</p>
            <SoftSelect
              aria-label="Krisp quality"
              value={draft.krispQuality}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Balanced' },
                { value: 'high', label: 'High' },
              ]}
              onChange={(krispQuality) => onPatch({ krispQuality })}
            />
          </>
        ) : null}
        <div className="us-toggle-list ss-gap-top">
          <ToggleRow
            title="Echo cancellation"
            hint="Reduce feedback loops."
            on={prefs.echoCancellation}
            onToggle={() =>
              patchShared(onPatch, {
                echoCancellation: !prefs.echoCancellation,
              })
            }
          />
          <ToggleRow
            title="Noise suppression"
            hint="Cut keyboard and fan noise."
            on={prefs.noiseSuppression}
            onToggle={() =>
              patchShared(onPatch, {
                noiseSuppression: !prefs.noiseSuppression,
              })
            }
          />
          <ToggleRow
            title="Auto gain control"
            hint="Browser AGC for input level."
            on={prefs.autoGainControl}
            onToggle={() =>
              patchShared(onPatch, {
                autoGainControl: !prefs.autoGainControl,
              })
            }
          />
          <ToggleRow
            title="Voice isolation (BVC)"
            hint="Krisp voice isolation when Enhanced mode is on."
            on={prefs.useBVC}
            disabled={!krisp}
            onToggle={() => patchShared(onPatch, { useBVC: !prefs.useBVC })}
          />
          <ToggleRow
            title="Outbound gate"
            hint="Only send audio above the sensitivity threshold."
            on={draft.outboundGateEnabled}
            onToggle={() =>
              onPatch({ outboundGateEnabled: !draft.outboundGateEnabled })
            }
          />
        </div>
      </section>

      <section className="us-card">
        <p className="us-card-title">
          <Camera aria-hidden strokeWidth={2} />
          Video
        </p>
        <p className="cs-hint">Camera device, quality, and local preview.</p>
        <p className="cs-field-label ss-gap-top">Camera</p>
        <SoftSelect
          aria-label="Camera device"
          value={prefs.cameraDevice}
          options={[...VOICE_CAMERA_DEVICES]}
          onChange={(cameraDevice) => patchShared(onPatch, { cameraDevice })}
        />
        <div className="us-camera-preview" aria-hidden>
          <span>Camera preview</span>
        </div>
        <p className="cs-field-label">Video quality</p>
        <SoftSelect
          aria-label="Video quality"
          value={draft.videoQuality}
          options={[
            { value: '720p', label: '720p' },
            { value: '480p', label: '480p' },
            { value: '360p', label: '360p' },
            { value: '180p', label: '180p' },
          ]}
          onChange={(videoQuality) => onPatch({ videoQuality })}
        />
        <div className="us-toggle-list ss-gap-top">
          <ToggleRow
            title="Mirror camera"
            hint="Flip your local preview."
            on={draft.mirrorCamera}
            onToggle={() => onPatch({ mirrorCamera: !draft.mirrorCamera })}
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
  disabled,
}: {
  title: string;
  hint: string;
  on: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <div className={`us-toggle-row ${disabled ? 'is-disabled' : ''}`}>
      <span className="us-toggle-main">
        <span className="us-toggle-copy">
          <span className="us-toggle-title">{title}</span>
          <span className="us-toggle-hint">{hint}</span>
        </span>
      </span>
      <Switch label={title} on={on} disabled={disabled} onToggle={onToggle} />
    </div>
  );
}
