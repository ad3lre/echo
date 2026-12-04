import { Headphones, PhoneOff, Volume2 } from 'lucide-react';
import type { JoinedVoice } from './types';
import './voice.css';

type VoiceGuildPipProps = {
  joined: JoinedVoice;
  muted: boolean;
  deafened: boolean;
  onReturn: () => void;
  onLeave: () => void;
};

/**
 * Soft floating chrome when you're in guild voice but the channel panel
 * (and its connection bar) isn't on screen. Chrome only — no media.
 */
export function VoiceGuildPip({
  joined,
  muted,
  deafened,
  onReturn,
  onLeave,
}: VoiceGuildPipProps) {
  return (
    <div className="vc-guild-pip" role="status" aria-live="polite">
      <button
        type="button"
        className="vc-guild-pip-main"
        onClick={onReturn}
        title="Return to voice channel"
      >
        <span className="vc-guild-pip-icon" aria-hidden="true">
          <Volume2 strokeWidth={2.25} />
        </span>
        <span className="vc-guild-pip-copy">
          <span className="vc-guild-pip-live">Voice connected</span>
          <span className="vc-guild-pip-channel">{joined.name}</span>
        </span>
        {muted || deafened ? (
          <span className="vc-guild-pip-flag" aria-label="Muted">
            <Headphones strokeWidth={2} />
          </span>
        ) : null}
      </button>
      <button
        type="button"
        className="vc-guild-pip-leave"
        aria-label="Disconnect"
        title="Disconnect"
        onClick={onLeave}
      >
        <PhoneOff strokeWidth={2} />
      </button>
    </div>
  );
}
