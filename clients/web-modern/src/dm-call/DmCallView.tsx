import {
  Headphones,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  Phone,
  PhoneOff,
  Video,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { UserAvatar } from '../avatars';
import { SoftImage } from '../media';
import { useProfile } from '../profile/ProfileContext';
import { densityAvatars, useDensity } from '../theme';
import {
  backdropGradient,
  tonesFromAvatar,
  tonesFromSeed,
  type BackdropTones,
} from '../voice/avatarBackdropTones';
import { LocalPreviewVideo } from '../voice/LocalPreviewVideo';
import { useLocalVoiceMedia } from '../voice/useLocalVoiceMedia';
import {
  dmCallHeaderTitle,
  dmCallPeopleSummary,
  dmCallStatusCopy,
  participantsForDmCall,
  SELF_CALL,
} from './session';
import type { DmCallParticipant, DmCallSession } from './types';

type DmCallViewProps = {
  session: DmCallSession;
  onAccept: () => void;
  onDecline: () => void;
  onLeave: () => void;
  onEnd: () => void;
  onRejoin: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onToggleFullscreen: () => void;
};

function tileColumns(count: number): number {
  if (count <= 1) return 1;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  return Math.min(5, Math.ceil(Math.sqrt(count)));
}

export function DmCallView({
  session,
  onAccept,
  onDecline,
  onLeave,
  onEnd,
  onRejoin,
  onToggleMute,
  onToggleDeafen,
  onToggleFullscreen,
}: DmCallViewProps) {
  const [speakingPulse, setSpeakingPulse] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const ringing = session.phase === 'outgoing' || session.phase === 'incoming';
  const connected = session.phase === 'connected';
  const mediaGrid = connected;
  const autoHide = mediaGrid && !session.phase.includes('lobby');

  const mediaActive =
    session.phase === 'outgoing' || session.phase === 'connected';

  const media = useLocalVoiceMedia({
    sessionKey: 'dm',
    active: mediaActive,
    muted: session.muted,
    deafened: session.deafened,
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setSpeakingPulse((value) => value + 1);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!session.fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onToggleFullscreen();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [session.fullscreen, onToggleFullscreen]);

  useEffect(() => {
    if (!autoHide) {
      setControlsVisible(true);
      return;
    }
    setControlsVisible(true);
    const hide = window.setTimeout(() => setControlsVisible(false), 2200);
    return () => window.clearTimeout(hide);
  }, [autoHide, session.phase, session.fullscreen]);

  const participants = useMemo(() => {
    const list = participantsForDmCall(session, speakingPulse);
    return list.map((person) => {
      if (!person.self) return person;
      return {
        ...person,
        speaking:
          mediaActive && !session.muted && !session.deafened && media.speaking,
        streaming: media.screenSharing,
      };
    });
  }, [
    session,
    speakingPulse,
    mediaActive,
    media.speaking,
    media.screenSharing,
  ]);

  const title = dmCallHeaderTitle(session);
  const people = dmCallPeopleSummary(session);
  const status = dmCallStatusCopy(session);
  const cols = tileColumns(participants.length);

  const revealControls = () => {
    setControlsVisible(true);
    if (!autoHide) return;
    window.setTimeout(() => setControlsVisible(false), 1800);
  };

  return (
    <section
      className={[
        'dmc',
        session.fullscreen ? 'is-fullscreen' : 'is-quarter',
        ringing ? 'is-ringing' : '',
        session.phase === 'vanishing' ? 'is-vanishing' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={title}
    >
      <header className="dmc-header">
        <span
          className={[
            'dmc-dot',
            ringing || session.phase === 'lobby' ? 'is-amber' : '',
            connected ? 'is-live' : '',
            session.phase === 'vanishing' ? 'is-muted' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden
        />
        <div className="dmc-header-copy">
          <h2 className="dmc-title">{title}</h2>
          {people ? <span className="dmc-people">{people}</span> : null}
        </div>
        <button
          type="button"
          className="dmc-fs-btn"
          aria-label={session.fullscreen ? 'Exit full screen' : 'Full screen'}
          title={session.fullscreen ? 'Exit full screen' : 'Full screen'}
          onClick={onToggleFullscreen}
        >
          {session.fullscreen ? (
            <Minimize2 strokeWidth={2} />
          ) : (
            <Maximize2 strokeWidth={2} />
          )}
        </button>
      </header>

      <div
        className={`dmc-main ${mediaGrid ? 'is-media' : ''}`}
        onMouseMove={revealControls}
        onPointerDown={revealControls}
      >
        {mediaGrid ? (
          <div
            className={`dmc-grid ${participants.length === 1 ? 'is-solo' : ''}`}
            style={{ '--dmc-cols': String(cols) } as CSSProperties}
          >
            {participants.map((person) => (
              <DmCallTile
                key={person.id}
                person={person}
                previewStream={person.self ? media.previewStream : null}
                mirrorPreview={
                  person.self && media.cameraOn && !media.screenSharing
                }
                audioLevel={person.self ? media.audioLevel : 0}
              />
            ))}
          </div>
        ) : session.isGroup ? (
          <GroupRingStage
            session={session}
            status={status}
            ring={ringing}
            vanishing={session.phase === 'vanishing'}
          />
        ) : (
          <PeerRingStage
            session={session}
            status={status}
            ring={ringing}
            vanishing={session.phase === 'vanishing'}
            showSelfPip={
              session.phase === 'outgoing' || session.phase === 'lobby'
            }
            previewStream={
              session.phase === 'outgoing' ? media.previewStream : null
            }
            mirrorPreview={media.cameraOn && !media.screenSharing}
          />
        )}

        <div
          className={[
            'dmc-dock',
            mediaGrid ? 'is-overlay' : '',
            mediaGrid && !controlsVisible ? 'is-hidden' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          role="toolbar"
          aria-label="Call controls"
          onMouseEnter={() => setControlsVisible(true)}
        >
          {session.phase === 'incoming' ? (
            <>
              <button
                type="button"
                className="dmc-ctrl is-accept"
                onClick={onAccept}
              >
                <Phone strokeWidth={2} />
                <span>Answer</span>
              </button>
              <DockIcon
                className="is-leave"
                label="Decline"
                onClick={onDecline}
              >
                <PhoneOff strokeWidth={2} />
              </DockIcon>
            </>
          ) : null}

          {session.phase === 'lobby' ? (
            <>
              <button
                type="button"
                className="dmc-ctrl is-accept"
                onClick={onRejoin}
              >
                <Phone strokeWidth={2} />
                <span>Rejoin</span>
              </button>
              <DockIcon className="is-leave" label="End call" onClick={onEnd}>
                <PhoneOff strokeWidth={2} />
              </DockIcon>
            </>
          ) : null}

          {session.phase === 'outgoing' ||
          session.phase === 'connected' ||
          session.phase === 'vanishing' ? (
            <>
              <DockIcon
                active={session.muted || session.deafened}
                label={session.muted || session.deafened ? 'Unmute' : 'Mute'}
                onClick={onToggleMute}
              >
                {session.muted || session.deafened ? (
                  <MicOff strokeWidth={2} />
                ) : (
                  <Mic strokeWidth={2} />
                )}
              </DockIcon>
              <DockIcon
                active={session.deafened}
                label={session.deafened ? 'Undeafen' : 'Deafen'}
                onClick={onToggleDeafen}
              >
                <Headphones strokeWidth={2} />
              </DockIcon>
              <DockIcon
                mediaOn={media.cameraOn}
                label={media.cameraOn ? 'Cam off' : 'Camera'}
                title={media.cameraOn ? 'Turn camera off' : 'Turn camera on'}
                onClick={media.toggleCamera}
              >
                <Video strokeWidth={2} />
              </DockIcon>
              <DockIcon
                mediaOn={media.screenSharing}
                label={media.screenSharing ? 'Stop share' : 'Share'}
                title={
                  media.screenSharing ? 'Stop sharing' : 'Share your screen'
                }
                onClick={media.toggleScreenShare}
              >
                <MonitorUp strokeWidth={2} />
              </DockIcon>
              <DockIcon
                className="is-leave"
                label={
                  session.phase === 'outgoing' || session.phase === 'vanishing'
                    ? 'Cancel'
                    : 'Leave'
                }
                onClick={session.phase === 'connected' ? onLeave : onEnd}
              >
                <PhoneOff strokeWidth={2} />
              </DockIcon>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DockIcon({
  children,
  label,
  onClick,
  active,
  mediaOn,
  disabled,
  className = '',
  title,
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  /** Soft “on” for camera / share (not mute danger). */
  mediaOn?: boolean;
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={`dmc-ctrl ${active ? 'is-on' : ''} ${mediaOn ? 'is-media' : ''} ${className}`.trim()}
      aria-label={label}
      aria-pressed={mediaOn || active}
      title={title ?? label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function PeerRingStage({
  session,
  status,
  ring,
  vanishing,
  showSelfPip,
  previewStream,
  mirrorPreview,
}: {
  session: DmCallSession;
  status: string;
  ring: boolean;
  vanishing: boolean;
  showSelfPip: boolean;
  previewStream?: MediaStream | null;
  mirrorPreview?: boolean;
}) {
  return (
    <div className="dmc-ring">
      {session.partnerAvatarSrc ? (
        <SoftImage
          className="dmc-ring-bg"
          src={session.partnerAvatarSrc}
          alt=""
          width={280}
          height={280}
          displaySize={280}
          showMissing={false}
          draggable={false}
          aria-hidden
        />
      ) : null}
      <div
        className={[
          'dmc-peer-visual',
          ring ? 'is-ring' : '',
          vanishing ? 'is-vanish' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <UserAvatar
          name={session.partnerName}
          email={session.partnerEmail}
          size={168}
          src={session.partnerAvatarSrc}
          priority
        />
      </div>
      <p className="dmc-ring-name">{session.partnerName}</p>
      {status ? <p className="dmc-ring-status">{status}</p> : null}
      {showSelfPip ? (
        <div
          className={`dmc-self-pip ${previewStream ? 'has-video' : ''}`}
          aria-label="You"
        >
          {previewStream ? (
            <LocalPreviewVideo
              stream={previewStream}
              mirror={mirrorPreview}
              className="dmc-self-pip-video"
            />
          ) : (
            <UserAvatar
              name={SELF_CALL.name}
              email={SELF_CALL.email}
              size={72}
              src={SELF_CALL.avatarSrc}
              priority
            />
          )}
        </div>
      ) : null}
    </div>
  );
}

function GroupRingStage({
  session,
  status,
  ring,
  vanishing,
}: {
  session: DmCallSession;
  status: string;
  ring: boolean;
  vanishing: boolean;
}) {
  const faces = session.groupMembers;
  return (
    <div className="dmc-ring is-group">
      {session.partnerAvatarSrc || faces[0]?.avatarSrc ? (
        <SoftImage
          className="dmc-ring-bg"
          src={session.partnerAvatarSrc ?? faces[0]?.avatarSrc ?? ''}
          alt=""
          width={280}
          height={280}
          displaySize={280}
          showMissing={false}
          draggable={false}
          aria-hidden
        />
      ) : null}
      <div className="dmc-group-grid">
        {faces.map((member) => (
          <div
            key={member.id}
            className={[
              'dmc-group-cell',
              ring ? 'is-ring' : '',
              vanishing ? 'is-vanish' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            title={member.name}
          >
            <UserAvatar
              name={member.name}
              email={member.email}
              size={96}
              src={member.avatarSrc}
            />
          </div>
        ))}
      </div>
      <p className="dmc-ring-name">{session.partnerName}</p>
      <p className="dmc-ring-status">
        Group call with {faces.length} member{faces.length === 1 ? '' : 's'}
      </p>
      {status ? <p className="dmc-ring-status">{status}</p> : null}
    </div>
  );
}

function DmCallTile({
  person,
  previewStream,
  mirrorPreview,
  audioLevel,
}: {
  person: DmCallParticipant;
  previewStream?: MediaStream | null;
  mirrorPreview?: boolean;
  audioLevel?: number;
}) {
  const { openProfileFromEvent } = useProfile();
  const seed = person.email || person.name;
  const [tones, setTones] = useState<BackdropTones>(() => tonesFromSeed(seed));
  const avatarSize = densityAvatars(useDensity()).vcTile;
  const showVideo = Boolean(person.self && previewStream);
  const level = Math.min(1, Math.max(0, audioLevel ?? 0));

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

  return (
    <article
      className={[
        'dmc-tile',
        person.speaking ? 'is-speaking' : '',
        person.self ? 'is-self' : '',
        person.pending ? 'is-pending' : '',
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
          className="dmc-tile-video"
        />
      ) : null}
      {!showVideo && person.avatarSrc ? (
        <SoftImage
          className="dmc-tile-backdrop is-photo"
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
          className="dmc-tile-backdrop is-tone"
          aria-hidden
          style={{ background: backdropGradient(tones[0], tones[1]) }}
        />
      ) : null}
      <div className="dmc-tile-scrim" aria-hidden />
      {person.streaming ? <span className="dmc-tile-live">Live</span> : null}
      {!showVideo ? (
        <div className="dmc-tile-body">
          <button
            type="button"
            className="dmc-tile-avatar"
            aria-label={`Open ${person.name}'s profile`}
            onClick={(event) =>
              openProfileFromEvent(event, person.id, '@me', 'vc-panel')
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
          className="dmc-tile-avatar-hit"
          aria-label={`Open ${person.name}'s profile`}
          onClick={(event) =>
            openProfileFromEvent(event, person.id, '@me', 'vc-panel')
          }
        />
      )}
      <div className="dmc-tile-bar">
        <span className="dmc-tile-name">
          {person.name}
          {person.self ? ' (you)' : ''}
          {person.pending ? ' · ringing' : ''}
        </span>
        {person.self && !person.muted && !person.deafened ? (
          <span
            className="dmc-tile-level"
            aria-hidden
            style={{ '--dmc-level': String(level) } as CSSProperties}
          />
        ) : null}
        {person.muted || person.deafened ? (
          <span className="dmc-tile-mic" title="Muted">
            <MicOff strokeWidth={2.25} aria-hidden />
          </span>
        ) : null}
      </div>
    </article>
  );
}
