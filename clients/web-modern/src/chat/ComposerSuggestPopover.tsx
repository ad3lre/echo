import { BarChart3, Code2, EyeOff, Hash, ImagePlay, Slash } from 'lucide-react';
import { UserAvatar } from '../avatars';
import { ChannelGlyph } from '../channel-icons';
import type {
  ChannelSuggestion,
  ComposerSuggestMode,
  EmojiEntry,
  MentionSuggestion,
  SlashCommand,
} from './composerAutocomplete';
import { TwemojiHtml } from './emoji/TwemojiHtml';

type ComposerSuggestPopoverProps = {
  mode: ComposerSuggestMode;
  mentions: MentionSuggestion[];
  channels: ChannelSuggestion[];
  slashCommands: SlashCommand[];
  emojis: EmojiEntry[];
  selectedIndex: number;
  onHover: (index: number) => void;
  onSelectMention: (option: MentionSuggestion) => void;
  onSelectChannel: (option: ChannelSuggestion) => void;
  onSelectSlash: (option: SlashCommand) => void;
  onSelectEmoji: (option: EmojiEntry) => void;
};

function slashIcon(command: SlashCommand) {
  if (command.action.type === 'poll') {
    return (
      <BarChart3
        className="ch-suggest-slash-icon"
        strokeWidth={2}
        aria-hidden
      />
    );
  }
  if (command.action.type === 'gif') {
    return (
      <ImagePlay
        className="ch-suggest-slash-icon"
        strokeWidth={2}
        aria-hidden
      />
    );
  }
  if (command.id === 'code') {
    return (
      <Code2 className="ch-suggest-slash-icon" strokeWidth={2} aria-hidden />
    );
  }
  if (command.id === 'spoiler') {
    return (
      <EyeOff className="ch-suggest-slash-icon" strokeWidth={2} aria-hidden />
    );
  }
  return (
    <Slash className="ch-suggest-slash-icon" strokeWidth={2} aria-hidden />
  );
}

export function ComposerSuggestPopover({
  mode,
  mentions,
  channels,
  slashCommands,
  emojis,
  selectedIndex,
  onHover,
  onSelectMention,
  onSelectChannel,
  onSelectSlash,
  onSelectEmoji,
}: ComposerSuggestPopoverProps) {
  const empty =
    mode === 'mention'
      ? mentions.length === 0
      : mode === 'channel'
        ? channels.length === 0
        : mode === 'emoji'
          ? emojis.length === 0
          : slashCommands.length === 0;

  const label =
    mode === 'mention'
      ? 'Mentions'
      : mode === 'channel'
        ? 'Channels'
        : mode === 'emoji'
          ? 'Emoji'
          : 'Commands';

  return (
    <div
      className="ch-suggest"
      role="listbox"
      aria-label={
        mode === 'mention'
          ? 'Mention suggestions'
          : mode === 'channel'
            ? 'Channel suggestions'
            : mode === 'emoji'
              ? 'Emoji suggestions'
              : 'Slash command suggestions'
      }
    >
      <div className="ch-suggest-label">{label}</div>
      {empty ? (
        <p className="ch-suggest-empty" role="status">
          No matches
        </p>
      ) : mode === 'mention' ? (
        mentions.map((option, index) => (
          <button
            key={option.id}
            type="button"
            role="option"
            aria-selected={index === selectedIndex}
            className={`ch-suggest-row ${index === selectedIndex ? 'is-active' : ''}`}
            onMouseEnter={() => onHover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelectMention(option)}
          >
            {option.kind === 'special' ? (
              <span className="ch-suggest-special" aria-hidden>
                <span className="ch-suggest-at">@</span>
              </span>
            ) : option.kind === 'role' ? (
              <span
                className="ch-suggest-role"
                style={{ borderColor: option.roleColor ?? 'var(--border)' }}
                aria-hidden
              >
                <span className="ch-suggest-at">@</span>
              </span>
            ) : (
              <UserAvatar
                name={option.name}
                email={option.email ?? option.name}
                size={22}
                src={option.avatarSrc}
              />
            )}
            <span className="ch-suggest-copy">
              <span className="ch-suggest-title">{option.name}</span>
              <span className="ch-suggest-hint">
                {option.kind === 'special'
                  ? 'Notify everyone here'
                  : option.kind === 'role'
                    ? 'Role'
                    : option.email
                      ? `@${option.email}`
                      : 'Member'}
              </span>
            </span>
          </button>
        ))
      ) : mode === 'channel' ? (
        channels.map((option, index) => (
          <button
            key={option.id}
            type="button"
            role="option"
            aria-selected={index === selectedIndex}
            className={`ch-suggest-row ${index === selectedIndex ? 'is-active' : ''}`}
            onMouseEnter={() => onHover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelectChannel(option)}
          >
            <ChannelGlyph
              className="ch-suggest-channel-icon"
              channel={{
                name: option.name,
                type: option.type ?? 'text',
                iconKey: option.iconKey,
              }}
              size={16}
            />
            <span className="ch-suggest-copy">
              <span className="ch-suggest-title">{option.name}</span>
              <span className="ch-suggest-hint">
                <Hash
                  className="ch-suggest-hash"
                  strokeWidth={2.25}
                  aria-hidden
                />
                {option.type ?? 'text'}
              </span>
            </span>
          </button>
        ))
      ) : mode === 'emoji' ? (
        emojis.map((option, index) => (
          <button
            key={`${option.slug}-${option.emoji}`}
            type="button"
            role="option"
            aria-selected={index === selectedIndex}
            className={`ch-suggest-row ${index === selectedIndex ? 'is-active' : ''}`}
            onMouseEnter={() => onHover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelectEmoji(option)}
          >
            {option.kind === 'custom' ? (
              <span
                className="ch-suggest-emoji"
                dangerouslySetInnerHTML={{ __html: option.html }}
              />
            ) : (
              <TwemojiHtml emoji={option.emoji} className="ch-suggest-emoji" />
            )}
            <span className="ch-suggest-copy">
              <span className="ch-suggest-title">:{option.slug}:</span>
              <span className="ch-suggest-hint">{option.name}</span>
            </span>
          </button>
        ))
      ) : (
        slashCommands.map((option, index) => (
          <button
            key={option.id}
            type="button"
            role="option"
            aria-selected={index === selectedIndex}
            className={`ch-suggest-row ${index === selectedIndex ? 'is-active' : ''}`}
            onMouseEnter={() => onHover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelectSlash(option)}
          >
            <span className="ch-suggest-slash" aria-hidden>
              {slashIcon(option)}
            </span>
            <span className="ch-suggest-copy">
              <span className="ch-suggest-title">/{option.name}</span>
              <span className="ch-suggest-hint">{option.description}</span>
            </span>
          </button>
        ))
      )}
    </div>
  );
}
