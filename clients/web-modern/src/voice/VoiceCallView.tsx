import {
  Headphones,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Video,
  MessageSquare,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { UserAvatar } from '../avatars';
import { ChannelGlyph } from '../channel-icons';
import { SoftImage } from '../media';
import { useProfile } from '../profile/ProfileContext';
import { allowDemoFallback, isLiveEchoActive } from '../live';
import { densityAvatars, useDensity } from '../theme';
import { toast } from '../toast';
import {
  backdropGradient,
  tonesFromAvatar,
  tonesFromSeed,
  type BackdropTones,
} from './avatarBackdropTones';
import { participantsForCall } from './demoVoice';
import { LocalPreviewVideo } from './LocalPreviewVideo';
import {
  connectLiveKitVoice,
  disconnectLiveKitVoice,
  getLiveKitSessionState,
  setLiveKitCameraEnabled,
  setLiveKitMicEnabled,
  setLiveKitScreenShareEnabled,
  subscribeLiveKitSession,
} from './liveKitSession';
import type { JoinedVoice, VoiceParticipant } from './types';
import { VoiceControlSplit } from './VoiceControlSplit';
import {
  VOICE_CAMERA_DEVICES,
  VOICE_INPUT_DEVICES,
  VOICE_OUTPUT_DEVICES,
} from './voiceDevices';
import { patchVoicePrefs, useVoicePrefs } from './voicePrefsStore';
import { VoiceSideChat } from './VoiceSideChat';
import { useLocalVoiceMedia } from './useLocalVoiceMedia';

type VoiceCallViewProps = {
  channelId: string;
  channelName: string;
  serverId: string;
  iconKey?: string;
  joined: JoinedVoice | null;
  onJoin: (voice: JoinedVoice) => void;
  onLeave: () => void;
  muted: boolean;
  deafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
};

/** Discord-like column counts for a symmetrical 16:9 gallery. */
function tileColumns(count: number): number {
  if (count <= 1) return 1;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  if (count <= 16) return 4;
  return Math.min(5, Math.ceil(Math.sqrt(count)));
}

export function VoiceCallView({
  channelId,
  channelName,
  serverId,
  iconKey,
  joined,
  onJoin,
  onLeave,
  muted,
  deafened,
  onToggleMute,
  onToggleDeafen,
}: VoiceCallViewProps) {
  const isHere = joined?.channelId === channelId;
  const liveVoice = isLiveEchoActive() || !allowDemoFallback();
  const prefs = useVoicePrefs();
  const [sideChatOpen, setSideChatOpen] = useState(true);
  const [speakingPulse, setSpeakingPulse] = useState(0);
  const liveKit = useSyncExternalStore(
    subscribeLiveKitSession,
    getLiveKitSessionState,
    getLiveKitSessionState,
  );

  const media = useLocalVoiceMedia({
    sessionKey: 'guild',
    active: isHere && !liveVoice,
    muted,
    deafened,
  });

  useEffect(() => {
    onJoin({ serverId, channelId, name: channelName });
  }, [channelId, serverId, channelName, onJoin]);

  useEffect(() => {
    if (!isHere || !liveVoice) return;
    let cancelled = false;
    void connectLiveKitVoice(serverId, channelId).catch(() => {
      if (!cancelled) toast('Couldn’t join voice room', 'error');
    });
    return () => {
      cancelled = true;
      void disconnectLiveKitVoice();
    };
  }, [isHere, liveVoice, serverId, channelId]);

  useEffect(() => {
    if (!liveVoice || !isHere) return;
    void setLiveKitMicEnabled(!muted && !deafened);
  }, [liveVoice, isHere, muted, deafened]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSpeakingPulse((value) => value + 1);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const participants = useMemo(() => {
    if (liveVoice && isHere) {
      const self: VoiceParticipant = {
        id: 'self',
        name: 'You',
        email: 'you',
        self: true,
        muted,
        deafened,
        speaking: !muted && !deafened,
        streaming: media.screenSharing,
      };
      const remotes: VoiceParticipant[] = liveKit.remotes.map((row) => ({
        id: row.identity,
        name: row.name,
        email: row.identity,
        muted: false,
        deafened: false,
        speaking: row.speaking,
        streaming: false,
      }));
      return [self, ...remotes];
    }
    const list = participantsForCall(channelId, isHere, {
      muted,
      deafened,
      speaking: isHere && !muted && !deafened && media.speaking,
      streaming: isHere && media.screenSharing,
    });
    return list.map((person, index) => {
      if (person.self) return person;
      if (person.muted || person.deafened)
        return { ...person, speaking: false };
      const speak = (speakingPulse + index) % 3 === 0;
      return { ...person, speaking: speak };
    });
  }, [
    channelId,
    isHere,
    liveVoice,
    liveKit.remotes,
    muted,
    deafened,
    speakingPulse,
    media.speaking,
    media.screenSharing,
  ]);

  const cols = tileColumns(participants.length);

  const handleLeave = () => {
    onLeave();
  };

  return (
    <section
      className={`vc ${sideChatOpen ? 'has-side' : ''}`}
      aria-label={`${channelName} voice`}
    >
      <div className="vc-main">
        <header className="vc-header">
          <span className="vc-header-live" aria-hidden="true" />
          <h1 className="vc-header-title">
            <ChannelGlyph
              channel={{ name: channelName, type: 'voice', iconKey }}
              size={18}
            />
            <span>{channelName}</span>
          </h1>
          <button
            type="button"
            className={`vc-header-chat ${sideChatOpen ? 'is-on' : ''}`}
            aria-pressed={sideChatOpen}
            aria-label={sideChatOpen ? 'Hide chat' : 'Show chat'}
            onClick={() => setSideChatOpen((value) => !value)}
          >
            <MessageSquare className="vc-header-chat-icon" strokeWidth={2} />
            Chat
          </button>
        </header>

        <div className="vc-stage">
          {participants.length === 0 ? (
            <div className="vc-empty">
              <p className="vc-empty-title">No one here yet</p>
              <p className="vc-empty-text">You’re first in — say hi in chat.</p>
            </div>
          ) : (
            <div
              className={`vc-grid ${participants.length === 1 ? 'is-solo' : ''}`}
              style={
                {
                  '--vc-cols': String(cols),
                } as CSSProperties
              }
            >
              {participants.map((person) => (
                <VoiceTile
                  key={person.id}
                  person={person}
                  serverId={serverId}
                  previewStream={person.self ? media.previewStream : null}
                  mirrorPreview={
                    person.self && media.cameraOn && !media.screenSharing
                  }
                  audioLevel={person.self ? media.audioLevel : 0}
                />
              ))}
            </div>
          )}
        </div>

        <div className="vc-controls" role="toolbar" aria-label="Voice controls">
          <VoiceControlSplit
            active={muted || deafened}
            off={muted || deafened}
            onClick={onToggleMute}
            label={muted || deafened ? 'Unmute' : 'Mute'}
            icon={
              muted || deafened ? (
                <MicOff className="vc-ctrl-icon" strokeWidth={2} />
              ) : (
                <Mic className="vc-ctrl-icon" strokeWidth={2} />
              )
            }
            menuLabel="Input device"
            menuValue={prefs.inputDevice}
            menuOptions={VOICE_INPUT_DEVICES}
            onMenuChange={(inputDevice) => patchVoicePrefs({ inputDevice })}
          />
          <VoiceControlSplit
            active={deafened}
            off={deafened}
            onClick={onToggleDeafen}
            label={deafened ? 'Undeafen' : 'Deafen'}
            icon={<Headphones className="vc-ctrl-icon" strokeWidth={2} />}
            menuLabel="Output device"
            menuValue={prefs.outputDevice}
            menuOptions={VOICE_OUTPUT_DEVICES}
            onMenuChange={(outputDevice) => patchVoicePrefs({ outputDevice })}
          />
          <VoiceControlSplit
            active={media.cameraOn}
            onClick={() => {
              if (liveVoice && isHere) {
                const next = !media.cameraOn;
                void setLiveKitCameraEnabled(next).catch(() =>
                  toast('Couldn’t toggle camera', 'error'),
                );
                media.toggleCamera();
                return;
              }
              media.toggleCamera();
            }}
            label={media.cameraOn ? 'Cam off' : 'Camera'}
            icon={<Video className="vc-ctrl-icon" strokeWidth={2} />}
            menuLabel="Camera device"
            menuValue={prefs.cameraDevice}
            menuOptions={VOICE_CAMERA_DEVICES}
            onMenuChange={(cameraDevice) => patchVoicePrefs({ cameraDevice })}
            title={media.cameraOn ? 'Turn camera off' : 'Turn camera on'}
          />
          <button
            type="button"
            className={`vc-ctrl ${media.screenSharing ? 'is-media-on' : ''}`}
            title={media.screenSharing ? 'Stop sharing' : 'Share your screen'}
            aria-pressed={media.screenSharing}
            onClick={() => {
              if (liveVoice && isHere) {
                const next = !media.screenSharing;
                void setLiveKitScreenShareEnabled(next).catch(() =>
                  toast('Couldn’t toggle screen share', 'error'),
                );
                media.toggleScreenShare();
                return;
              }
              media.toggleScreenShare();
            }}
          >
            <MonitorUp className="vc-ctrl-icon" strokeWidth={2} />
            <span>{media.screenSharing ? 'Stop' : 'Share'}</span>
          </button>
          <button
            type="button"
            className="vc-ctrl is-leave"
            onClick={handleLeave}
            aria-label="Disconnect"
            title="Disconnect"
          >
            <PhoneOff className="vc-ctrl-icon" strokeWidth={2} />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {sideChatOpen ? (
        <VoiceSideChat
          channelId={channelId}
          channelName={channelName}
          serverId={serverId}
          iconKey={iconKey}
          onClose={() => setSideChatOpen(false)}
        />
      ) : null}
    </section>
  );
}

function VoiceTile({
  person,
  serverId,
  previewStream,
  mirrorPreview,
  audioLevel,
}: {
  person: VoiceParticipant;
  serverId: string;
  previewStream?: MediaStream | null;
  mirrorPreview?: boolean;
  audioLevel?: number;
}) {
  const { openProfileFromEvent } = useProfile();
  const seed = person.email || person.name;
  const [tones, setTones] = useState<BackdropTones>(() => tonesFromSeed(seed));
  const avatarSize = densityAvatars(useDensity()).vcTile;
  const showVideo = Boolean(person.self && previewStream);

  useEffect(() => {
    let cancelled = false;
    const fallback = tonesFromSeed(seed);
    setTones(fallback);
    if (!person.avatarSrc) return;
    void tonesFromAvatar(person.avatarSrc, seed).then((next) => {
      if (!cancelled) setTones(next);
    });
    return () => {
      cancelled = true;
    };
  }, [person.avatarSrc, seed]);

  const level = Math.min(1, Math.max(0, audioLevel ?? 0));

  return (
    <article
      className={[
        'vc-tile',
        person.speaking ? 'is-speaking' : '',
        person.self ? 'is-self' : '',
        person.streaming ? 'is-stream' : '',
        showVideo ? 'has-video' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showVideo && previewStream ? (
        <LocalPreviewVideo
          stream={previewStream}
          mirror={mirrorPreview}
          className="vc-tile-video"
        />
      ) : null}

      {!showVideo && person.avatarSrc ? (
        <SoftImage
          className="vc-tile-backdrop is-photo"
          src={person.avatarSrc}
          alt=""
          width={280}
          height={158}
          displaySize={280}
          loading="lazy"
          showMissing={false}
          draggable={false}
          aria-hidden
        />
      ) : null}
      {!showVideo ? (
        <div
          className="vc-tile-backdrop is-tone"
          aria-hidden
          style={{ background: backdropGradient(tones[0], tones[1]) }}
        />
      ) : null}
      <div className="vc-tile-scrim" aria-hidden />

      {person.streaming ? <span className="vc-tile-live">Live</span> : null}

      {!showVideo ? (
        <div className="vc-tile-body">
          <button
            type="button"
            className="vc-tile-avatar"
            aria-label={`Open ${person.name}'s profile`}
            onClick={(event) =>
              openProfileFromEvent(event, person.id, serverId, 'vc-panel')
            }
          >
            <UserAvatar
              name={person.name}
              email={person.email}
              size={avatarSize}
              src={person.avatarSrc}
              priority={!!person.self}
            />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="vc-tile-avatar-hit"
          aria-label={`Open ${person.name}'s profile`}
          onClick={(event) =>
            openProfileFromEvent(event, person.id, serverId, 'vc-panel')
          }
        />
      )}

      <div className="vc-tile-bar">
        <span className="vc-tile-name">
          {person.name}
          {person.self ? ' (you)' : ''}
        </span>
        {person.self && !person.muted && !person.deafened ? (
          <span
            className="vc-tile-level"
            aria-hidden
            style={{ '--vc-level': String(level) } as CSSProperties}
          />
        ) : null}
        {person.muted || person.deafened ? (
          <span className="vc-tile-mic" title="Muted">
            <MicOff strokeWidth={2.25} aria-hidden />
          </span>
        ) : null}
      </div>
    </article>
  );
}
