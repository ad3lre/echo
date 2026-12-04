import { Headphones, Mic, MicOff, PhoneOff, Signal } from 'lucide-react';
import type { JoinedVoice } from './types';
import { VoiceDevicesMenu } from './VoiceDevicesMenu';
import { VOICE_INPUT_DEVICES, VOICE_OUTPUT_DEVICES } from './voiceDevices';
import { patchVoicePrefs, useVoicePrefs } from './voicePrefsStore';

type VoiceConnectionBarProps = {
  joined: JoinedVoice;
  muted: boolean;
  deafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeave: () => void;
  onFocusChannel: () => void;
};

export function VoiceConnectionBar({
  joined,
  muted,
  deafened,
  onToggleMute,
  onToggleDeafen,
  onLeave,
  onFocusChannel,
}: VoiceConnectionBarProps) {
  const prefs = useVoicePrefs();

  return (
    <div className="sp-vc-bar" role="status">
      <button
        type="button"
        className="sp-vc-bar-main"
        onClick={onFocusChannel}
        title="Open voice channel"
      >
        <span className="sp-vc-bar-status">
          <Signal className="sp-vc-bar-signal" strokeWidth={2.25} aria-hidden />
          <span className="sp-vc-bar-live">Voice Connected</span>
        </span>
        <span className="sp-vc-bar-channel">{joined.name}</span>
      </button>
      <div
        className="sp-vc-bar-actions"
        role="toolbar"
        aria-label="Voice controls"
      >
        <VoiceDevicesMenu
          inputValue={prefs.inputDevice}
          outputValue={prefs.outputDevice}
          inputOptions={VOICE_INPUT_DEVICES}
          outputOptions={VOICE_OUTPUT_DEVICES}
          onInputChange={(inputDevice) => patchVoicePrefs({ inputDevice })}
          onOutputChange={(outputDevice) => patchVoicePrefs({ outputDevice })}
        />
        <button
          type="button"
          className={`sp-vc-bar-btn ${muted || deafened ? 'is-off' : ''}`}
          aria-pressed={muted || deafened}
          aria-label={muted || deafened ? 'Unmute' : 'Mute'}
          title={muted || deafened ? 'Unmute' : 'Mute'}
          onClick={onToggleMute}
        >
          {muted || deafened ? (
            <MicOff className="sp-vc-bar-icon" strokeWidth={2} />
          ) : (
            <Mic className="sp-vc-bar-icon" strokeWidth={2} />
          )}
        </button>
        <button
          type="button"
          className={`sp-vc-bar-btn ${deafened ? 'is-off' : ''}`}
          aria-pressed={deafened}
          aria-label={deafened ? 'Undeafen' : 'Deafen'}
          title={deafened ? 'Undeafen' : 'Deafen'}
          onClick={onToggleDeafen}
        >
          <Headphones className="sp-vc-bar-icon" strokeWidth={2} />
        </button>
        <button
          type="button"
          className="sp-vc-bar-btn is-leave"
          aria-label="Disconnect"
          title="Disconnect"
          onClick={onLeave}
        >
          <PhoneOff className="sp-vc-bar-icon" strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
