import { Settings } from 'lucide-react';
import { ChannelGlyph } from '../channel-icons';
import {
  ChannelAttentionMarks,
  channelAttentionClass,
} from './ChannelAttentionMarks';
import type { ChannelAttention } from './demoChannelAttention';
import type { SoftDndBind } from './softDrag';
import type { TextChannel } from './types';

type TextChannelItemProps = {
  channel: TextChannel;
  active?: boolean;
  canManage?: boolean;
  attention?: ChannelAttention;
  dnd?: SoftDndBind;
  onSelect: (id: string) => void;
  onOpenSettings?: (id: string) => void;
};

export function TextChannelItem({
  channel,
  active = false,
  canManage = false,
  attention,
  dnd,
  onSelect,
  onOpenSettings,
}: TextChannelItemProps) {
  const attentionClass = channelAttentionClass(attention);
  const reorderable = !!dnd?.enabled;

  return (
    <div
      className={[
        'sp-channel-wrap',
        active ? 'is-active' : '',
        attentionClass,
        reorderable ? 'is-reorderable' : '',
        dnd?.dragging ? 'is-dragging' : '',
        dnd?.dropTarget ? 'is-drop-target' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      draggable={reorderable}
      aria-grabbed={reorderable ? dnd?.dragging === true : undefined}
      onDragStart={
        reorderable
          ? (event) => {
              const target = event.target as HTMLElement;
              if (target.closest('.sp-channel-gear')) {
                event.preventDefault();
                return;
              }
              event.stopPropagation();
              dnd?.onDragStart(event);
            }
          : undefined
      }
      onDragOver={reorderable ? dnd?.onDragOver : undefined}
      onDragLeave={reorderable ? dnd?.onDragLeave : undefined}
      onDrop={reorderable ? dnd?.onDrop : undefined}
      onDragEnd={reorderable ? dnd?.onDragEnd : undefined}
    >
      <button
        type="button"
        className={`sp-row sp-channel ${active ? 'is-active' : ''}`}
        aria-current={active ? 'true' : undefined}
        aria-label={
          attention?.mentions
            ? `${channel.name}, ${attention.mentions} mentions`
            : attention?.unread
              ? `${channel.name}, unread`
              : undefined
        }
        onClick={() => onSelect(channel.id)}
      >
        <span className="sp-row-icon">
          <ChannelGlyph
            channel={{
              name: channel.name,
              type: 'text',
              iconKey: channel.iconKey,
            }}
            size={16}
          />
        </span>
        <span className="sp-row-label">{channel.name}</span>
        <ChannelAttentionMarks attention={attention} />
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
  );
}
