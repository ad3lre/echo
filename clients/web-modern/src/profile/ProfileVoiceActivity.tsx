import { Headphones, Volume2 } from 'lucide-react';
import { toast } from '../toast';
import type { MemberVoiceActivity } from '../voice/demoVoice';

type ProfileVoiceActivityProps = {
  activity: MemberVoiceActivity;
  /** Compact popout vs expanded modal spacing. */
  variant?: 'popout' | 'full';
};

export function ProfileVoiceActivity({
  activity,
  variant = 'popout',
}: ProfileVoiceActivityProps) {
  const label = activity.streaming
    ? `Live in #${activity.channelName}`
    : `In voice · #${activity.channelName}`;

  return (
    <section
      className={`mp-voice ${variant === 'full' ? 'is-full' : ''}`}
      aria-label="Voice activity"
    >
      <button
        type="button"
        className="mp-voice-btn"
        onClick={() =>
          toast(`Join #${activity.channelName} isn’t wired yet`, 'info', {
            subtitle: `${activity.serverName} · demo`,
          })
        }
      >
        <span className="mp-voice-icon" aria-hidden>
          {activity.streaming ? (
            <Volume2 strokeWidth={2} />
          ) : (
            <Headphones strokeWidth={2} />
          )}
        </span>
        <span className="mp-voice-copy">
          <span className="mp-voice-title">{label}</span>
          <span className="mp-voice-sub">
            {activity.serverName}
            {activity.muted ? ' · muted' : ''}
            {activity.speaking ? ' · speaking' : ''}
          </span>
        </span>
      </button>
    </section>
  );
}
