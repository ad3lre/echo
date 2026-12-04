import {
  ArrowUp,
  BarChart3,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  Smile,
  X,
} from 'lucide-react';
import { UserAvatar } from '../avatars';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { densityAvatars, useDensity } from '../theme';
import { formatBytes, kindFromFile, mediaAcceptAttribute } from './attachments';
import { memberByIdOrStub } from './demoChat';
import {
  consumeQueryTail,
  detectComposerSuggest,
  filterChannelSuggestions,
  filterEmojiSuggestions,
  filterMentionSuggestions,
  filterSlashSuggestions,
  SPECIAL_MENTIONS,
  type ChannelSuggestion,
  type ComposerSuggestState,
  type EmojiEntry,
  type MentionSuggestion,
  type SlashCommand,
} from './composerAutocomplete';
import { ComposerSuggestPopover } from './ComposerSuggestPopover';
import { ComposerRichInput } from './ComposerRichInput';
import type { ComposerHighlightContext } from './composerHighlight';
import {
  ensureEmojiCategoriesLoaded,
  getEmojiCategories,
} from './emoji/emojiData';
import { EmojiPickerPopover } from './emoji/EmojiPickerPopover';
import { addRecentlyUsed } from './emoji/recentlyUsed';
import { useServerCustomEmoji } from './emoji/customEmoji';
import { GifPopout } from './media/GifPopout';
import { plainMarkdown } from './markdown/parseMessageMarkdown';
import type {
  ChatAttachment,
  ChatMember,
  ChatMessage,
  ComposerMode,
  PendingAttachment,
} from './types';
import { allowDemoFallback } from '../live';
import { rolesForServer } from '../profile/demoProfiles';
import { TypingIndicator } from './TypingIndicator';
import { useDemoChannelTyping } from './useDemoChannelTyping';

type ChatComposerProps = {
  channelId: string;
  channelName: string;
  kind: 'text' | 'voice';
  mode: ComposerMode;
  messages: ChatMessage[];
  onSend: (text: string, attachments?: ChatAttachment[]) => void;
  onCancelMode: () => void;
  /** Members available for @ mentions. */
  members?: ChatMember[];
  /** Channel names / entries for # suggestions. */
  channels?: ChannelSuggestion[];
  serverId?: string;
  /**
   * Direct-message mode: no # channels, no @everyone/@here/roles,
   * placeholder uses @name instead of #channel.
   */
  dmMode?: boolean;
  /** Override placeholder (e.g. group DMs). */
  placeholder?: string;
  /** When false, hide demo / peer typing above the composer. */
  typingEnabled?: boolean;
  /** Live socket typers (preferred over demo when provided). */
  liveTypers?: ChatMember[];
  /** Fired while the user types. */
  onTyping?: () => void;
  /** Open poll create UI (slash `/poll` or composer button). */
  onOpenPoll?: () => void;
};

function truncatePreview(text: string, max = 72): string {
  const clean = plainMarkdown(text) || text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

function revokePreview(row: PendingAttachment) {
  if (row.remote) return;
  if (!row.previewUrl.startsWith('blob:')) return;
  URL.revokeObjectURL(row.previewUrl);
}

function revokeAll(pending: PendingAttachment[]) {
  for (const row of pending) revokePreview(row);
}

function catalogFilename(url: string, kind: 'gif' | 'image', title?: string) {
  const fromTitle = title
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (fromTitle) return `${fromTitle}.${kind === 'gif' ? 'gif' : 'jpg'}`;
  try {
    const path = new URL(url, window.location.origin).pathname;
    const base = path.split('/').pop();
    if (base) return base;
  } catch {
    /* ignore */
  }
  return kind === 'gif' ? 'gif.gif' : 'image.jpg';
}

export function ChatComposer({
  channelId,
  channelName,
  kind,
  mode,
  messages,
  onSend,
  onCancelMode,
  members = [],
  channels = [],
  serverId,
  dmMode = false,
  placeholder: placeholderProp,
  typingEnabled = true,
  liveTypers,
  onTyping,
  onOpenPoll,
}: ChatComposerProps) {
  const replyAvatar = densityAvatars(useDensity()).member;
  // Demo fake typers only when live typers aren't supplied.
  const demoTypers = useDemoChannelTyping(
    channelId,
    members,
    typingEnabled && allowDemoFallback() && !liveTypers,
  );
  const typers = liveTypers ?? demoTypers;
  const [text, setText] = useState('');
  const [pending, setPending] = useState<PendingAttachment[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [emojiAnchor, setEmojiAnchor] = useState<HTMLElement | null>(null);
  const [gifOpen, setGifOpen] = useState(false);
  const [suggest, setSuggest] = useState<ComposerSuggestState | null>(null);
  const [suggestIndex, setSuggestIndex] = useState(0);
  const [emojiReady, setEmojiReady] = useState(
    () => getEmojiCategories().length > 0,
  );
  const customEmoji = useServerCustomEmoji(serverId);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const emojiBtnRef = useRef<HTMLButtonElement>(null);
  const gifBtnRef = useRef<HTMLButtonElement>(null);
  const drafts = useRef(new Map<string, string>());
  const canSend = text.trim().length > 0 || pending.length > 0;
  const tall = text.includes('\n') || text.length > 80 || pending.length > 0;

  const mentionOptions = useMemo((): MentionSuggestion[] => {
    const people = members
      .filter((member) => member.id !== 'self')
      .map(
        (member): MentionSuggestion => ({
          id: member.id,
          name: member.name,
          kind: 'user',
          email: member.email,
          avatarSrc: member.avatarSrc,
          status: member.status,
          aliases: [member.email],
        }),
      );
    if (dmMode) return people;
    const roles = serverId
      ? rolesForServer(serverId).map(
          (role): MentionSuggestion => ({
            id: `role:${role.id}`,
            name: role.name,
            kind: 'role',
            roleColor: role.color,
          }),
        )
      : [];
    return [...SPECIAL_MENTIONS, ...roles, ...people];
  }, [members, serverId, dmMode]);

  const mentionSuggestions = useMemo(
    () =>
      suggest?.mode === 'mention'
        ? filterMentionSuggestions(mentionOptions, suggest.query)
        : [],
    [suggest, mentionOptions],
  );

  const channelSuggestions = useMemo(
    () =>
      !dmMode && suggest?.mode === 'channel'
        ? filterChannelSuggestions(channels, suggest.query)
        : [],
    [suggest, channels, dmMode],
  );

  const slashSuggestions = useMemo(
    () =>
      suggest?.mode === 'slash' ? filterSlashSuggestions(suggest.query) : [],
    [suggest],
  );

  const emojiSuggestions = useMemo(
    () =>
      emojiReady && suggest?.mode === 'emoji'
        ? filterEmojiSuggestions(suggest.query, undefined, customEmoji.entries)
        : [],
    [suggest, emojiReady, customEmoji.entries],
  );

  const suggestOpen =
    suggest != null &&
    ((suggest.mode === 'mention' && mentionSuggestions.length > 0) ||
      (suggest.mode === 'channel' && channelSuggestions.length > 0) ||
      (suggest.mode === 'slash' && slashSuggestions.length > 0) ||
      (suggest.mode === 'emoji' && emojiSuggestions.length > 0));

  const highlightContext = useMemo((): ComposerHighlightContext => {
    return {
      mentions: mentionOptions.map((row) => ({
        name: row.name,
        kind: row.kind,
        roleColor: row.roleColor,
      })),
      channels: dmMode ? [] : channels.map((row) => ({ name: row.name })),
    };
  }, [mentionOptions, channels, dmMode]);

  const resolveSuggest = (
    value: string,
    caret: number,
  ): ComposerSuggestState | null => {
    const next = detectComposerSuggest(value, caret);
    if (dmMode && next?.mode === 'channel') return null;
    return next;
  };

  useEffect(() => {
    if (mode.kind === 'edit') {
      const target = messages.find((row) => row.id === mode.messageId);
      setText(target?.text ?? '');
      setPending((current) => {
        revokeAll(current);
        return [];
      });
      queueMicrotask(() => fieldRef.current?.focus());
      return;
    }
    if (mode.kind === 'reply') {
      queueMicrotask(() => fieldRef.current?.focus());
      return;
    }
    setText(drafts.current.get(channelId) ?? '');
    setPending((current) => {
      revokeAll(current);
      return [];
    });
    setGifOpen(false);
    setEmojiOpen(false);
    if (window.matchMedia('(any-hover: hover)').matches) {
      queueMicrotask(() => fieldRef.current?.focus());
    }
  }, [channelId, mode, messages]);

  useEffect(() => {
    if (emojiReady) return;
    void ensureEmojiCategoriesLoaded().then(() => setEmojiReady(true));
  }, [emojiReady]);

  useEffect(() => {
    return () => {
      setPending((current) => {
        revokeAll(current);
        return [];
      });
    };
  }, []);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const style = window.getComputedStyle(field);
    const parsedLine = Number.parseFloat(style.lineHeight);
    const parsedFont = Number.parseFloat(style.fontSize);
    const singleLine = Math.ceil(
      Number.isFinite(parsedLine) && parsedLine > 0
        ? parsedLine
        : (Number.isFinite(parsedFont) ? parsedFont : 15) * 1.45,
    );

    // Empty field: never trust scrollHeight — long placeholders inflate it to a
    // fake second line until the first keystroke.
    if (!text) {
      field.style.height = `${singleLine}px`;
      return;
    }

    field.style.height = '0px';
    field.style.height = `${Math.min(
      Math.max(field.scrollHeight, singleLine),
      160,
    )}px`;
  }, [text]);

  const update = (value: string, caret?: number) => {
    setText(value);
    if (value.trim()) onTyping?.();
    if (mode.kind === 'compose') {
      if (value.length > 0) drafts.current.set(channelId, value);
      else drafts.current.delete(channelId);
    }
    const cursor = caret ?? value.length;
    setSuggest(resolveSuggest(value, cursor));
    setSuggestIndex(0);
  };

  const replaceSuggestRange = (start: number, end: number, insert: string) => {
    const next = `${text.slice(0, start)}${insert}${text.slice(end)}`;
    const caret = start + insert.length;
    update(next, caret);
    queueMicrotask(() => {
      fieldRef.current?.focus();
      fieldRef.current?.setSelectionRange(caret, caret);
    });
  };

  const applyMention = (option: MentionSuggestion) => {
    if (!suggest || suggest.mode !== 'mention') return;
    const end = consumeQueryTail(
      text,
      fieldRef.current?.selectionStart ?? text.length,
      'mention',
    );
    replaceSuggestRange(suggest.start, end, `@${option.name} `);
    setSuggest(null);
  };

  const applyChannel = (option: ChannelSuggestion) => {
    if (!suggest || suggest.mode !== 'channel') return;
    const end = consumeQueryTail(
      text,
      fieldRef.current?.selectionStart ?? text.length,
      'channel',
    );
    replaceSuggestRange(suggest.start, end, `#${option.name} `);
    setSuggest(null);
  };

  const applySlash = (option: SlashCommand) => {
    if (!suggest || suggest.mode !== 'slash') return;
    const end = consumeQueryTail(
      text,
      fieldRef.current?.selectionStart ?? text.length,
      'slash',
    );
    setSuggest(null);
    if (option.action.type === 'poll') {
      update('');
      onOpenPoll?.();
      return;
    }
    if (option.action.type === 'gif') {
      update('');
      setEmojiOpen(false);
      setGifOpen(true);
      return;
    }
    replaceSuggestRange(suggest.start, end, `${option.action.text} `);
  };

  const applyEmoji = (option: EmojiEntry) => {
    if (!suggest || suggest.mode !== 'emoji') return;
    const end = consumeQueryTail(
      text,
      fieldRef.current?.selectionStart ?? text.length,
      'emoji',
    );
    replaceSuggestRange(suggest.start, end, option.emoji);
    addRecentlyUsed(option);
    setSuggest(null);
  };

  const insertEmoji = (emoji: string) => {
    const field = fieldRef.current;
    const start = field?.selectionStart ?? text.length;
    const end = field?.selectionEnd ?? text.length;
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`;
    update(next, start + emoji.length);
    queueMicrotask(() => {
      const cursor = start + emoji.length;
      fieldRef.current?.focus();
      fieldRef.current?.setSelectionRange(cursor, cursor);
    });
  };

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const next: PendingAttachment[] = list.map((file) => ({
      id: `pending-${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      kind: kindFromFile(file),
      previewUrl: URL.createObjectURL(file),
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      fileSize: file.size,
    }));
    setPending((current) => [...current, ...next].slice(0, 10));
  };

  const removePending = (id: string) => {
    setPending((current) => {
      const target = current.find((row) => row.id === id);
      if (target) revokePreview(target);
      return current.filter((row) => row.id !== id);
    });
  };

  const addRemoteMedia = (
    url: string,
    kind: 'gif' | 'image',
    title?: string,
  ) => {
    if (mode.kind === 'edit') return;
    const filename = catalogFilename(url, kind, title);
    const next: PendingAttachment = {
      id: `catalog-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      previewUrl: url,
      filename,
      mimeType: kind === 'gif' ? 'image/gif' : 'image/jpeg',
      fileSize: 0,
      remote: true,
    };
    setPending((current) => [...current, next].slice(0, 10));
    setGifOpen(false);
    queueMicrotask(() => fieldRef.current?.focus());
  };

  const submit = () => {
    const next = text.trim();
    if (!next && pending.length === 0) return;
    setSuggest(null);
    if (mode.kind === 'edit') {
      onSend(next);
      setText('');
      return;
    }

    const attachments: ChatAttachment[] = pending.map((row) => ({
      id: row.id,
      url: row.previewUrl,
      kind: row.kind,
      filename: row.filename,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
    }));
    onSend(next, attachments.length ? attachments : undefined);
    if (mode.kind === 'compose') drafts.current.delete(channelId);
    setText('');
    setPending([]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestOpen && suggest) {
      const count =
        suggest.mode === 'mention'
          ? mentionSuggestions.length
          : suggest.mode === 'channel'
            ? channelSuggestions.length
            : suggest.mode === 'emoji'
              ? emojiSuggestions.length
              : slashSuggestions.length;
      if (event.key === 'Escape') {
        event.preventDefault();
        setSuggest(null);
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSuggestIndex((index) => Math.min(index + 1, count - 1));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSuggestIndex((index) => Math.max(index - 1, 0));
        return;
      }
      if (event.key === 'Tab' || (event.key === 'Enter' && !event.shiftKey)) {
        event.preventDefault();
        if (suggest.mode === 'mention') {
          const option = mentionSuggestions[suggestIndex];
          if (option) applyMention(option);
        } else if (suggest.mode === 'channel') {
          const option = channelSuggestions[suggestIndex];
          if (option) applyChannel(option);
        } else if (suggest.mode === 'emoji') {
          const option = emojiSuggestions[suggestIndex];
          if (option) applyEmoji(option);
        } else {
          const option = slashSuggestions[suggestIndex];
          if (option) applySlash(option);
        }
        return;
      }
    }

    if (event.key === 'Escape' && mode.kind !== 'compose') {
      event.preventDefault();
      onCancelMode();
      return;
    }
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    ) {
      return;
    }
    event.preventDefault();
    submit();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = event.clipboardData?.files;
    if (!files?.length) return;
    const media = Array.from(files).filter(
      (file) =>
        file.type.startsWith('image/') ||
        file.type.startsWith('video/') ||
        file.type.startsWith('audio/'),
    );
    if (media.length === 0) return;
    event.preventDefault();
    addFiles(media);
  };

  const placeholder =
    placeholderProp ??
    (mode.kind === 'edit'
      ? 'Edit message'
      : dmMode
        ? `Message @${channelName}`
        : kind === 'voice'
          ? `Message ${channelName}`
          : `Message #${channelName}`);

  const replyTarget =
    mode.kind === 'reply'
      ? messages.find((row) => row.id === mode.messageId)
      : undefined;
  const replyAuthor = replyTarget
    ? memberByIdOrStub(replyTarget.authorId)
    : undefined;
  const editTarget =
    mode.kind === 'edit'
      ? messages.find((row) => row.id === mode.messageId)
      : undefined;

  return (
    <div className="ch-composer-wrap">
      <TypingIndicator typers={typers} />
      {suggestOpen && suggest ? (
        <ComposerSuggestPopover
          mode={suggest.mode}
          mentions={mentionSuggestions}
          channels={channelSuggestions}
          slashCommands={slashSuggestions}
          emojis={emojiSuggestions}
          selectedIndex={suggestIndex}
          onHover={setSuggestIndex}
          onSelectMention={applyMention}
          onSelectChannel={applyChannel}
          onSelectSlash={applySlash}
          onSelectEmoji={applyEmoji}
        />
      ) : null}
      <form
        className={`ch-composer ${tall ? 'is-tall' : ''} ${mode.kind !== 'compose' || pending.length ? 'has-banner' : ''}`}
        onSubmit={onSubmit}
        onDragOver={(event) => {
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          if (mode.kind === 'edit') return;
          if (event.dataTransfer.files?.length) {
            addFiles(event.dataTransfer.files);
          }
        }}
      >
        {mode.kind === 'reply' && replyTarget && replyAuthor ? (
          <div className="ch-composer-banner is-reply">
            <span className="ch-composer-banner-avatar">
              <UserAvatar
                name={replyAuthor.name}
                email={replyAuthor.email}
                size={replyAvatar}
                src={replyAuthor.avatarSrc}
              />
            </span>
            <div className="ch-composer-banner-copy">
              <span className="ch-composer-banner-label">
                Replying to{' '}
                <span className="ch-composer-banner-who">
                  @{replyAuthor.name}
                </span>
              </span>
              <span className="ch-composer-banner-bubble">
                {truncatePreview(replyTarget.text) ||
                  (replyTarget.attachments?.length
                    ? `Attachment${replyTarget.attachments.length > 1 ? 's' : ''}`
                    : 'Message')}
              </span>
            </div>
            <button
              type="button"
              className="ch-composer-banner-close"
              aria-label="Cancel reply"
              onClick={onCancelMode}
            >
              <X className="ch-composer-icon" strokeWidth={2.25} />
            </button>
          </div>
        ) : null}

        {mode.kind === 'edit' && editTarget ? (
          <div className="ch-composer-banner is-edit">
            <Pencil className="ch-composer-banner-icon" strokeWidth={2} />
            <div className="ch-composer-banner-copy">
              <span className="ch-composer-banner-label">Editing message</span>
              <span className="ch-composer-banner-text">
                {truncatePreview(editTarget.text)}
              </span>
            </div>
            <button
              type="button"
              className="ch-composer-banner-close"
              aria-label="Cancel edit"
              onClick={onCancelMode}
            >
              <X className="ch-composer-icon" strokeWidth={2.25} />
            </button>
          </div>
        ) : null}

        {pending.length > 0 && mode.kind !== 'edit' ? (
          <div className="ch-composer-pending" aria-label="Pending attachments">
            {pending.map((row) => (
              <div key={row.id} className="ch-composer-pending-item">
                {row.kind === 'image' || row.kind === 'gif' ? (
                  <img
                    className="ch-composer-pending-thumb"
                    src={row.previewUrl}
                    alt=""
                  />
                ) : row.kind === 'video' ? (
                  <video
                    className="ch-composer-pending-thumb"
                    src={row.previewUrl}
                    muted
                    playsInline
                  />
                ) : (
                  <span className="ch-composer-pending-file">
                    <FileText strokeWidth={2} />
                  </span>
                )}
                <div className="ch-composer-pending-meta">
                  <span className="ch-composer-pending-name">
                    {row.filename}
                  </span>
                  <span className="ch-composer-pending-size">
                    {row.kind.toUpperCase()}
                    {row.remote
                      ? ' · catalog'
                      : ` · ${formatBytes(row.fileSize)}`}
                  </span>
                </div>
                <button
                  type="button"
                  className="ch-composer-pending-remove"
                  aria-label={`Remove ${row.filename}`}
                  onClick={() => removePending(row.id)}
                >
                  <X strokeWidth={2.25} />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="ch-composer-row">
          <input
            ref={fileRef}
            type="file"
            className="ch-composer-file"
            accept={mediaAcceptAttribute()}
            multiple
            hidden
            onChange={(event) => {
              if (event.target.files?.length) addFiles(event.target.files);
              event.target.value = '';
            }}
          />
          <button
            type="button"
            className="ch-composer-btn"
            aria-label="Attach files"
            title="Attach"
            disabled={mode.kind === 'edit'}
            onClick={() => fileRef.current?.click()}
          >
            {tall ? (
              <Plus className="ch-composer-icon" strokeWidth={2} />
            ) : (
              <Paperclip className="ch-composer-icon" strokeWidth={2} />
            )}
          </button>

          <ComposerRichInput
            textareaRef={fieldRef}
            rows={1}
            value={text}
            highlightContext={highlightContext}
            onValueChange={update}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-autocomplete="list"
            aria-expanded={suggestOpen}
            onClick={(event) => {
              const target = event.currentTarget;
              setSuggest(
                resolveSuggest(
                  target.value,
                  target.selectionStart ?? target.value.length,
                ),
              );
              setSuggestIndex(0);
            }}
            onKeyUp={(event) => {
              if (
                event.key === 'ArrowDown' ||
                event.key === 'ArrowUp' ||
                event.key === 'Enter' ||
                event.key === 'Tab' ||
                event.key === 'Escape'
              ) {
                return;
              }
              const target = event.currentTarget;
              setSuggest(
                resolveSuggest(
                  target.value,
                  target.selectionStart ?? target.value.length,
                ),
              );
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => {
              // Delay so mousedown on a suggestion can fire first.
              window.setTimeout(() => setSuggest(null), 120);
            }}
          />

          <div className="ch-composer-rail">
            {onOpenPoll && mode.kind !== 'edit' ? (
              <button
                type="button"
                className="ch-composer-btn"
                aria-label="Create poll"
                title="Poll"
                onClick={() => {
                  setGifOpen(false);
                  setEmojiOpen(false);
                  onOpenPoll();
                }}
              >
                <BarChart3 className="ch-composer-icon" strokeWidth={2} />
              </button>
            ) : null}
            <button
              ref={gifBtnRef}
              type="button"
              className={`ch-composer-btn ch-composer-gif ${gifOpen ? 'is-open' : ''}`}
              aria-label="Open GIF and image picker"
              aria-expanded={gifOpen}
              title="GIF"
              disabled={mode.kind === 'edit'}
              onClick={() => {
                setEmojiOpen(false);
                setGifOpen((open) => !open);
              }}
            >
              <span className="ch-composer-gif-label">GIF</span>
            </button>
            <button
              ref={emojiBtnRef}
              type="button"
              className={`ch-composer-btn${emojiOpen ? ' is-active' : ''}`}
              aria-label="Emoji"
              title="Emoji"
              aria-expanded={emojiOpen}
              onClick={(event) => {
                setGifOpen(false);
                const btn = event.currentTarget;
                setEmojiOpen((open) => {
                  if (open) {
                    setEmojiAnchor(null);
                    return false;
                  }
                  setEmojiAnchor(btn);
                  return true;
                });
              }}
            >
              <Smile className="ch-composer-icon" strokeWidth={2} />
            </button>
            <button
              type="submit"
              className={`ch-composer-send ${canSend ? 'is-ready' : ''}`}
              disabled={!canSend}
              aria-label={mode.kind === 'edit' ? 'Save edit' : 'Send message'}
            >
              <ArrowUp className="ch-composer-send-icon" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </form>
      <EmojiPickerPopover
        open={emojiOpen && emojiAnchor != null}
        anchorEl={emojiAnchor}
        placement="up"
        customCategories={customEmoji.categories}
        customSearchEntries={customEmoji.entries}
        onClose={() => {
          setEmojiOpen(false);
          setEmojiAnchor(null);
        }}
        onSelect={(emoji) => {
          insertEmoji(emoji);
          setEmojiOpen(false);
          setEmojiAnchor(null);
        }}
      />
      <p className="ch-composer-hint">
        Enter to send · Shift+Enter for a new line · drop or paste media
        {mode.kind !== 'compose' ? ' · Esc to cancel' : ''}
      </p>
      <GifPopout
        open={gifOpen && mode.kind !== 'edit'}
        anchorEl={gifBtnRef.current}
        onClose={() => setGifOpen(false)}
        onInsertGif={(url, title) => addRemoteMedia(url, 'gif', title)}
        onInsertImage={(url, title) => addRemoteMedia(url, 'image', title)}
      />
    </div>
  );
}
