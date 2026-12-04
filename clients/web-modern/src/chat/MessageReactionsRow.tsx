import { useState } from 'react';
import { EmojiPickerPopover } from './emoji/EmojiPickerPopover';
import { TwemojiHtml } from './emoji/TwemojiHtml';
import { ReactionVotersModal } from './ReactionVotersModal';
import { resolveReactionVoters } from './reactionVoters';
import type { MessageReaction } from './reactions/types';
import type { ChatMember } from './types';

type MessageReactionsRowProps = {
  messageId: string;
  reactions: MessageReaction[];
  currentUserId: string;
  onToggle: (emoji: string) => void;
  /** Always show the add-reaction control (message hover already reveals it). */
  showAdd?: boolean;
  /** Channel / DM members used to resolve reaction voters (demo). */
  members?: ChatMember[];
};

export function MessageReactionsRow({
  messageId,
  reactions,
  currentUserId,
  onToggle,
  showAdd = true,
  members = [],
}: MessageReactionsRowProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [votersFor, setVotersFor] = useState<MessageReaction | null>(null);

  if (reactions.length === 0 && !showAdd) return null;

  const voters = votersFor ? resolveReactionVoters(votersFor, members) : [];

  return (
    <div className="ch-reactions" data-message-id={messageId}>
      {reactions.map((reaction) => {
        const mine = reaction.userIds.includes(currentUserId);
        return (
          <div
            key={reaction.emoji}
            className={`ch-reaction-pill${mine ? ' is-mine' : ''}`}
            role="group"
            aria-label={`${reaction.emoji}, ${reaction.count}`}
          >
            <button
              type="button"
              className="ch-reaction-emoji-btn"
              aria-label={`React with ${reaction.emoji}`}
              title="Toggle reaction"
              onClick={() => onToggle(reaction.emoji)}
            >
              <TwemojiHtml
                emoji={reaction.emoji}
                className="ch-reaction-emoji"
              />
            </button>
            <button
              type="button"
              className="ch-reaction-count-btn"
              aria-label={`Show who reacted with ${reaction.emoji}`}
              title="See who reacted"
              onClick={() => setVotersFor(reaction)}
            >
              <span className="ch-reaction-count">{reaction.count}</span>
            </button>
          </div>
        );
      })}
      {showAdd ? (
        <>
          <button
            type="button"
            className="ch-reaction-pill ch-reaction-add"
            aria-label="Add reaction"
            title="Add reaction"
            onClick={(event) => {
              const btn = event.currentTarget;
              setPickerOpen((open) => {
                if (open) {
                  setAnchor(null);
                  return false;
                }
                setAnchor(btn);
                return true;
              });
            }}
          >
            <TwemojiHtml emoji="🙂" className="ch-reaction-emoji" />
          </button>
          <EmojiPickerPopover
            open={pickerOpen && anchor != null}
            anchorEl={anchor}
            placement="up"
            onClose={() => {
              setPickerOpen(false);
              setAnchor(null);
            }}
            onSelect={(emoji) => {
              onToggle(emoji);
              setPickerOpen(false);
              setAnchor(null);
            }}
          />
        </>
      ) : null}
      <ReactionVotersModal
        open={votersFor != null}
        emoji={votersFor?.emoji ?? '🙂'}
        voters={voters}
        onClose={() => setVotersFor(null)}
      />
    </div>
  );
}
