import { MicOff, MonitorUp, Settings } from 'lucide-react';
import type { DragEvent } from 'react';
import { UserAvatar } from '../avatars';
import type { DiscordMirrorParticipant } from '../discord-bridge';
import { useProfile } from '../profile/ProfileContext';
import { densityAvatars, useDensity } from '../theme';
import type { VoiceParticipant } from '../voice';
import { ChannelGlyph } from '../channel-icons';
import {
  ChannelAttentionMarks,
  channelAttentionClass,
} from './ChannelAttentionMarks';
import type { ChannelAttention } from './demoChannelAttention';
import type { SoftDndBind } from './softDrag';
import type { VoiceChannel } from './types';
import {
  isVoiceOccupantDrag,
  writeVoiceOccupantDrag,
  type VoiceOccupantPayload,
} from './voiceOccupantDrag';

type VoiceChannelItemProps = {
  channel: VoiceChannel;
  serverId: string;
  active?: boolean;
  /** Only when you're in this VC — speaking / mute / stream cues. */
  showStatus?: boolean;
  canManage?: boolean;
  attention?: ChannelAttention;
  dnd?: SoftDndBind;
  occupants: VoiceParticipant[];
  /** Soft Discord-bridge mirror roster (display-only). */
  discordMirrors?: DiscordMirrorParticipant[];
  /** Demo occupant currently being dragged (session). */
  draggingOccupantId?: string | null;
  /** Soft drop highlight when an occupant can land here. */
  occupantDropTarget?: boolean;
  onSelect: (id: string) => void;
  onOpenSettings?: (id: string) => void;
  onOccupantDragStart?: (payload: VoiceOccupantPayload) => void;
  onOccupantDragEnd?: () => void;
  onOccupantDragOver?: (channelId: string) => void;
  onOccupantDragLeave?: (channelId: string) => void;
  onOccupantDrop?: (channelId: string, event: DragEvent) => void;
};

export function VoiceChannelItem({
  channel,
  serverId,
  active = false,
  showStatus = false,
  canManage = false,
  attention,
  dnd,
  occupants,
  discordMirrors = [],
  draggingOccupantId = null,
  occupantDropTarget = false,
  onSelect,
  onOpenSettings,
  onOccupantDragStart,
  onOccupantDragEnd,
  onOccupantDragOver,
  onOccupantDragLeave,
  onOccupantDrop,
}: VoiceChannelItemProps) {
  const { openProfileFromEvent } = useProfile();
  const voiceAvatar = densityAvatars(useDensity()).voice;
  const occupied = occupants.length > 0 || discordMirrors.length > 0;
  const joined = showStatus;
  const attentionClass = channelAttentionClass(attention, true);
  const reorderable = !!dnd?.enabled;
  const occupantMoveEnabled = typeof onOccupantDrop === 'function';
  const rosterCount = occupants.length + discordMirrors.length;

  return (
    <div
      className={[
        'sp-voice',
        active ? 'is-active' : '',
        occupied ? 'is-occupied' : '',
        joined ? 'is-joined' : '',
        dnd?.dragging ? 'is-dragging' : '',
        dnd?.dropTarget || occupantDropTarget ? 'is-drop-target' : '',
        occupantDropTarget ? 'is-occupant-drop' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onDragOver={
        occupantMoveEnabled
          ? (event) => {
              if (!isVoiceOccupantDrag(event) && !draggingOccupantId) return;
              event.preventDefault();
              event.stopPropagation();
              event.dataTransfer.dropEffect = 'move';
              onOccupantDragOver?.(channel.id);
            }
          : undefined
      }
      onDragLeave={
        occupantMoveEnabled
          ? () => {
              onOccupantDragLeave?.(channel.id);
            }
          : undefined
      }
      onDrop={
        occupantMoveEnabled
          ? (event) => {
              if (!isVoiceOccupantDrag(event) && !draggingOccupantId) return;
              event.preventDefault();
              event.stopPropagation();
              onOccupantDrop?.(channel.id, event);
            }
          : undefined
      }
    >
      <div
        className={[
          'sp-channel-wrap',
          active ? 'is-active' : '',
          attentionClass,
          reorderable ? 'is-reorderable' : '',
          dnd?.dragging ? 'is-dragging' : '',
          dnd?.dropTarget || occupantDropTarget ? 'is-drop-target' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        draggable={reorderable}
        aria-grabbed={reorderable ? dnd?.dragging === true : undefined}
        onDragStart={
          reorderable
            ? (event) => {
                const target = event.target as HTMLElement;
                if (
                  target.closest('.sp-channel-gear') ||
                  target.closest('.sp-voice-person')
                ) {
                  event.preventDefault();
                  return;
                }
                event.stopPropagation();
                dnd?.onDragStart(event);
              }
            : undefined
        }
        onDragOver={
          reorderable
            ? (event) => {
                if (isVoiceOccupantDrag(event) || draggingOccupantId) return;
                dnd?.onDragOver(event);
              }
            : undefined
        }
        onDragLeave={reorderable ? dnd?.onDragLeave : undefined}
        onDrop={
          reorderable
            ? (event) => {
                if (isVoiceOccupantDrag(event) || draggingOccupantId) return;
                dnd?.onDrop(event);
              }
            : undefined
        }
        onDragEnd={reorderable ? dnd?.onDragEnd : undefined}
      >
        <button
          type="button"
          className={[
            'sp-row',
            'sp-channel',
            active ? 'is-active' : '',
            occupied ? 'is-occupied' : '',
            joined ? 'is-joined' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-current={active ? 'true' : undefined}
          aria-label={
            attention?.mentions
              ? `${channel.name}, ${attention.mentions} mentions in chat`
              : undefined
          }
          onClick={() => onSelect(channel.id)}
        >
          <span className="sp-row-icon">
            <ChannelGlyph
              channel={{
                name: channel.name,
                type: 'voice',
                iconKey: channel.iconKey,
              }}
              size={16}
            />
          </span>
          <span className="sp-row-label">{channel.name}</span>
          {rosterCount > 0 && !attention?.mentions ? (
            <span className="sp-voice-count">{rosterCount}</span>
          ) : null}
          <ChannelAttentionMarks attention={attention} pingOnly />
        </button>
        {canManage ? (
          <button
            type="button"
            className="sp-channel-gear"
            aria-label={`Settings for ${channel.name}`}
            title="Edit channel"
            onClick={(event) => {
              event.stopPropagation();
              onOpenSettings?.(channel.id);
            }}
          >
            <Settings strokeWidth={2} />
          </button>
        ) : null}
      </div>

      {occupants.length > 0 || discordMirrors.length > 0 ? (
        <ul className="sp-voice-people">
          {discordMirrors.length > 0 ? (
            <li className="sp-voice-mirror-label" aria-hidden="true">
              <span>Discord mirror</span>
            </li>
          ) : null}
          {discordMirrors.map((person) => (
            <li key={person.id}>
              <div
                className="sp-voice-person is-discord-mirror"
                title="Mirrored from Discord — display only"
              >
                <span className="sp-voice-avatar">
                  <UserAvatar
                    name={person.name}
                    email={person.tag ?? person.name}
                    size={voiceAvatar}
                    src={person.avatarSrc}
                  />
                </span>
                <span className="sp-voice-mirror-copy">
                  <span className="sp-voice-name">{person.name}</span>
                  {person.tag ? (
                    <span className="sp-voice-mirror-tag">{person.tag}</span>
                  ) : null}
                </span>
                {person.muted ? (
                  <span className="sp-voice-flags">
                    <MicOff
                      className="sp-voice-flag"
                      strokeWidth={2}
                      aria-label="Muted on Discord"
                    />
                  </span>
                ) : null}
                <span className="sp-voice-mirror-badge" aria-label="Discord">
                  DC
                </span>
              </div>
            </li>
          ))}
          {occupants.map((person) => {
            const canDrag =
              occupantMoveEnabled && !person.self && person.id !== 'self';
            const isDragSource = draggingOccupantId === person.id;
            return (
              <li key={person.id}>
                <button
                  type="button"
                  className={[
                    'sp-voice-person',
                    canDrag ? 'is-draggable' : '',
                    isDragSource ? 'is-dragging' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  draggable={canDrag}
                  title={canDrag ? 'Drag to another voice channel' : undefined}
                  aria-grabbed={canDrag ? isDragSource : undefined}
                  onClick={(event) =>
                    openProfileFromEvent(event, person.id, serverId, 'vc-panel')
                  }
                  onDragStart={
                    canDrag
                      ? (event) => {
                          event.stopPropagation();
                          const payload: VoiceOccupantPayload = {
                            userId: person.id,
                            fromChannelId: channel.id,
                            serverId,
                          };
                          writeVoiceOccupantDrag(event, payload);
                          onOccupantDragStart?.(payload);
                        }
                      : undefined
                  }
                  onDragEnd={
                    canDrag
                      ? (event) => {
                          event.stopPropagation();
                          onOccupantDragEnd?.();
                        }
                      : undefined
                  }
                >
                  <span
                    className={`sp-voice-avatar ${showStatus && person.speaking ? 'is-speaking' : ''}`}
                  >
                    <UserAvatar
                      name={person.name}
                      email={person.email}
                      size={voiceAvatar}
                      src={person.avatarSrc}
                    />
                  </span>
                  <span
                    className={`sp-voice-name ${showStatus && (person.muted || person.deafened) ? 'is-dim' : ''}`}
                  >
                    {person.name}
                    {person.self ? ' (you)' : ''}
                  </span>
                  {showStatus ? (
                    <span className="sp-voice-flags">
                      {person.streaming ? (
                        <MonitorUp
                          className="sp-voice-flag"
                          strokeWidth={2}
                          aria-label="Streaming"
                        />
                      ) : null}
                      {person.muted || person.deafened ? (
                        <MicOff
                          className="sp-voice-flag"
                          strokeWidth={2}
                          aria-label="Muted"
                        />
                      ) : null}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
