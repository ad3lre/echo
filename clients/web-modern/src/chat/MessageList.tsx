import { useVirtualizer } from '@tanstack/react-virtual';
import { EllipsisVertical, Forward, Pencil, Reply, Smile } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { UserAvatar } from '../avatars';
import { ChannelGlyph } from '../channel-icons';
import { memberNameColor } from '../profile/demoProfiles';
import { useProfile } from '../profile/ProfileContext';
import { densityAvatars, useDensity } from '../theme';
import {
  isGroupedWithPrevious,
  memberByIdOrStub,
  welcomeForChannel,
} from './demoChat';
import { EmojiPickerPopover } from './emoji/EmojiPickerPopover';
import {
  getQuickReactionEmojis,
  recordReactionFavorite,
  removeReactionFavorite,
  subscribeReactionFavorites,
} from './emoji/reactionFavorites';
import { isEmojiOnlyUpTo12 } from './emoji/emojiUtils';
import { TwemojiHtml } from './emoji/TwemojiHtml';
import { MessageAttachments } from './MessageAttachments';
import { MessageEmbeds } from './MessageEmbeds';
import { MessageJumpEmbeds } from './MessageJumpEmbeds';
import { MessageMarkdown } from './markdown/MessageMarkdown';
import { messageMentionsViewer } from './markdown/mentions';
import { ReportModal } from '../safety';
import { MessageMoreMenu } from './MessageMoreMenu';
import { DiscordMark } from '../brand/DiscordMark';
import { MessageReactionsRow } from './MessageReactionsRow';
import { MessageReplyPreview } from './MessageReplyPreview';
import { PollDisplay } from './PollDisplay';
import type { ChatMember, ChatMessage } from './types';

/** Soft windowing kicks in for longer channels; short threads stay plain. */
const VIRTUALIZE_AFTER = 20;

type MessageListProps = {
  channelName: string;
  kind: 'text' | 'voice';
  messages: ChatMessage[];
  serverId?: string;
  iconKey?: string;
  /** DM / notes surface — no channel glyph or “Welcome to #…” copy. */
  surface?: 'channel' | 'dm';
  welcomeTitle?: string;
  welcomeText?: string;
  welcomeAvatar?: ReactNode;
  onReply: (messageId: string) => void;
  onEdit: (messageId: string) => void;
  onDelete?: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onVotePoll?: (messageId: string, optionId: string) => void;
  onForward?: (messageId: string) => void;
  /** Jump to a message in this list (reply preview / jump chips). */
  onJumpToMessage?: (messageId: string) => void;
  /** Scroll into view and flash after opening from a notification. */
  highlightMessageId?: string;
  /** Hide the channel welcome tile (forum replies pane, etc.). */
  showWelcome?: boolean;
  /** Scroll to latest on message count changes (default true). */
  autoScrollToEnd?: boolean;
  /** Members for reaction voter resolution (demo). */
  members?: ChatMember[];
  /** Pin support from message more menu (channel pins store). */
  isPinned?: (messageId: string) => boolean;
  onTogglePin?: (messageId: string) => void;
  /** Live history: older pages available above the current window. */
  canLoadOlder?: boolean;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
};

function useQuickReactions(): string[] {
  return useSyncExternalStore(
    subscribeReactionFavorites,
    getQuickReactionEmojis,
    getQuickReactionEmojis,
  );
}

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* ignore — demo shell */
  }
}

function estimateRowSize(messages: ChatMessage[], index: number): number {
  const message = messages[index];
  if (!message) return 64;
  const previous = messages[index - 1];
  const showDay = !previous || previous.day !== message.day;
  let height = showDay ? 44 : 0;

  if (message.system) return height + 40;

  const grouped = isGroupedWithPrevious(message, previous);
  height += grouped ? 32 : 56;
  if (message.replyToId) height += 30;
  if (message.forwardedFrom) height += 24;
  if (message.text.trim()) {
    height += Math.min(160, 22 + Math.ceil(message.text.length / 68) * 18);
  }
  if (message.poll) height += 150;
  if (message.embeds?.length)
    height += 110 * Math.min(message.embeds.length, 2);
  if (message.jumpEmbeds?.length) height += 44;
  if (message.attachments?.length) {
    const kinds = new Set(message.attachments.map((row) => row.kind));
    if (kinds.has('image') || kinds.has('gif')) height += 180;
    if (kinds.has('video')) height += 200;
    if (kinds.has('document') || kinds.has('audio')) height += 64;
  }
  if (message.reactions?.length) height += 32;
  // Keep estimates slightly biased high to avoid blank gaps while measuring.
  return Math.max(height + 16, 56);
}

type MessageRowProps = {
  message: ChatMessage;
  index: number;
  previous: ChatMessage | undefined;
  showDay: boolean;
  messages: ChatMessage[];
  serverId: string;
  msgAvatar: number;
  quickReactions: string[];
  flashId: string | null;
  reactFor: string | null;
  menuFor: string | null;
  members: ChatMember[];
  jumpTo: (messageId: string) => void;
  onReply: (messageId: string) => void;
  onEdit: (messageId: string) => void;
  onForward?: (messageId: string) => void;
  onVotePoll?: (messageId: string, optionId: string) => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  openMore: (
    event: ReactMouseEvent<HTMLButtonElement>,
    messageId: string,
  ) => void;
  setReactFor: Dispatch<SetStateAction<string | null>>;
  setReactAnchor: Dispatch<SetStateAction<HTMLElement | null>>;
  setMenuFor: Dispatch<SetStateAction<string | null>>;
  setMenuAnchor: Dispatch<SetStateAction<HTMLElement | null>>;
  openProfileFromEvent: ReturnType<typeof useProfile>['openProfileFromEvent'];
};

function MessageRow({
  message,
  index,
  previous,
  showDay,
  messages,
  serverId,
  msgAvatar,
  quickReactions,
  flashId,
  reactFor,
  menuFor,
  members,
  jumpTo,
  onReply,
  onEdit,
  onForward,
  onVotePoll,
  toggleReaction,
  openMore,
  setReactFor,
  setReactAnchor,
  setMenuFor,
  setMenuAnchor,
  openProfileFromEvent,
}: MessageRowProps) {
  if (message.system) {
    return (
      <div>
        {showDay ? (
          <div className="ch-day">
            <span className="ch-day-label">{message.day}</span>
          </div>
        ) : null}
        <article
          id={message.id}
          className={`ch-msg is-system ${message.systemKind === 'call' ? 'is-call-log' : ''}`}
        >
          <p className="ch-msg-system">{message.text}</p>
        </article>
      </div>
    );
  }

  const author = memberByIdOrStub(message.authorId);
  const grouped = isGroupedWithPrevious(message, previous);
  const replySource = message.replyToId
    ? messages.find((row) => row.id === message.replyToId)
    : undefined;
  const replyAuthor = replySource
    ? memberByIdOrStub(replySource.authorId)
    : undefined;
  const mine = message.authorId === 'self';
  const mentioned = messageMentionsViewer(message.text);
  const reactions = message.reactions ?? [];
  const actionsOpen = reactFor === message.id || menuFor === message.id;

  return (
    <div>
      {showDay ? (
        <div className="ch-day">
          <span className="ch-day-label">{message.day}</span>
        </div>
      ) : null}
      <article
        id={message.id}
        className={[
          'ch-msg',
          grouped ? 'is-grouped' : '',
          !grouped && (index === 0 || showDay) ? 'is-first' : '',
          replySource ? 'has-reply' : '',
          mentioned ? 'is-mentioned' : '',
          actionsOpen ? 'is-reacting' : '',
          flashId === message.id ? 'is-flash is-jump-target' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {grouped ? (
          <span className="ch-msg-gutter" aria-hidden="true" />
        ) : (
          <button
            type="button"
            className={`ch-msg-avatar ch-msg-avatar-btn ${replySource ? 'is-reply' : ''}`}
            aria-label={`Open ${author.name}'s profile`}
            onClick={(event) =>
              openProfileFromEvent(event, author.id, serverId, 'chat-avatar')
            }
          >
            <UserAvatar
              name={author.name}
              email={author.email}
              size={msgAvatar}
              src={author.avatarSrc}
            />
          </button>
        )}
        <div className={`ch-msg-body ${replySource ? 'has-reply' : ''}`}>
          {replySource && replyAuthor ? (
            <MessageReplyPreview
              source={replySource}
              author={replyAuthor}
              serverId={serverId}
              onJump={() => jumpTo(replySource.id)}
            />
          ) : null}
          {grouped ? null : (
            <div className="ch-msg-meta">
              <button
                type="button"
                className="ch-msg-author"
                style={{
                  color: memberNameColor(serverId, author.id, author.role),
                }}
                onClick={(event) =>
                  openProfileFromEvent(event, author.id, serverId, 'chat-name')
                }
              >
                {author.name}
              </button>
              <span className="ch-msg-time">{message.time}</span>
              {message.discordSynced || message.authorIsDiscordShadow ? (
                <span
                  className="ch-discord-sync-badge"
                  title={
                    message.discordSynced
                      ? 'Synced from Discord'
                      : 'Discord user'
                  }
                >
                  <DiscordMark size={12} tone="blurple" />
                </span>
              ) : null}
              {message.edited ? (
                <span className="ch-msg-edited">(edited)</span>
              ) : null}
            </div>
          )}
          {message.forwardedFrom ? (
            <div className="ch-msg-forwarded">
              <Forward
                className="ch-msg-forwarded-icon"
                strokeWidth={2}
                aria-hidden
              />
              <span>
                Forwarded from{' '}
                <strong>{message.forwardedFrom.authorName}</strong>
                {message.forwardedFrom.channelName
                  ? ` · #${message.forwardedFrom.channelName}`
                  : ''}
              </span>
            </div>
          ) : null}
          {message.text.trim() ? (
            <div className="ch-msg-text-wrap">
              <MessageMarkdown
                text={message.text}
                serverId={serverId}
                className={[
                  'ch-msg-text',
                  isEmojiOnlyUpTo12(message.text) ? 'is-emoji-only' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              />
              {grouped && message.edited ? (
                <span className="ch-msg-edited"> (edited)</span>
              ) : null}
            </div>
          ) : null}
          {message.poll && onVotePoll ? (
            <PollDisplay
              poll={message.poll}
              currentUserId="self"
              onVote={(optionId) => onVotePoll(message.id, optionId)}
            />
          ) : message.poll ? (
            <PollDisplay
              poll={message.poll}
              currentUserId="self"
              onVote={() => undefined}
            />
          ) : null}
          {message.embeds?.length ? (
            <MessageEmbeds embeds={message.embeds} />
          ) : null}
          {message.jumpEmbeds?.length ? (
            <MessageJumpEmbeds embeds={message.jumpEmbeds} onJump={jumpTo} />
          ) : null}
          {message.attachments?.length ? (
            <MessageAttachments attachments={message.attachments} />
          ) : null}
          <MessageReactionsRow
            messageId={message.id}
            reactions={reactions}
            currentUserId="self"
            members={members}
            onToggle={(emoji) => toggleReaction(message.id, emoji)}
            showAdd={reactions.length > 0}
          />
        </div>
        <div className="ch-msg-actions">
          {quickReactions.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="ch-msg-action is-emoji"
              aria-label={`React with ${emoji}`}
              title={`React with ${emoji}`}
              onClick={() => toggleReaction(message.id, emoji)}
              onContextMenu={(event) => {
                event.preventDefault();
                removeReactionFavorite(emoji);
              }}
            >
              <TwemojiHtml emoji={emoji} className="ch-msg-action-emoji" />
            </button>
          ))}
          {quickReactions.length > 0 ? (
            <span className="ch-msg-actions-sep" aria-hidden />
          ) : null}
          <button
            type="button"
            className="ch-msg-action"
            aria-label="Add reaction"
            title="Add reaction"
            onClick={(event) => {
              const btn = event.currentTarget;
              setMenuFor(null);
              setMenuAnchor(null);
              setReactFor((current) => {
                if (current === message.id) {
                  setReactAnchor(null);
                  return null;
                }
                setReactAnchor(btn);
                return message.id;
              });
            }}
          >
            <Smile className="ch-msg-action-icon" strokeWidth={2} />
          </button>
          <button
            type="button"
            className="ch-msg-action"
            aria-label="Reply"
            title="Reply"
            onClick={() => onReply(message.id)}
          >
            <Reply className="ch-msg-action-icon" strokeWidth={2} />
          </button>
          {onForward ? (
            <button
              type="button"
              className="ch-msg-action"
              aria-label="Forward"
              title="Forward"
              onClick={() => onForward(message.id)}
            >
              <Forward className="ch-msg-action-icon" strokeWidth={2} />
            </button>
          ) : null}
          {mine ? (
            <button
              type="button"
              className="ch-msg-action"
              aria-label="Edit"
              title="Edit"
              onClick={() => onEdit(message.id)}
            >
              <Pencil className="ch-msg-action-icon" strokeWidth={2} />
            </button>
          ) : null}
          <button
            type="button"
            className="ch-msg-action"
            aria-label="More message actions"
            title="More"
            aria-expanded={menuFor === message.id}
            onClick={(event) => openMore(event, message.id)}
          >
            <EllipsisVertical className="ch-msg-action-icon" strokeWidth={2} />
          </button>
        </div>
      </article>
    </div>
  );
}

export function MessageList({
  channelName,
  kind,
  messages,
  serverId = 's1',
  iconKey,
  surface = 'channel',
  welcomeTitle,
  welcomeText,
  welcomeAvatar,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onVotePoll,
  onForward,
  onJumpToMessage,
  highlightMessageId,
  showWelcome = true,
  autoScrollToEnd = true,
  members = [],
  isPinned,
  onTogglePin,
  canLoadOlder = false,
  loadingOlder = false,
  onLoadOlder,
}: MessageListProps) {
  const { openProfile, openProfileFromEvent } = useProfile();
  const msgAvatar = densityAvatars(useDensity()).msg;
  const quickReactions = useQuickReactions();
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualHostRef = useRef<HTMLDivElement>(null);
  const [reactFor, setReactFor] = useState<string | null>(null);
  const [reactAnchor, setReactAnchor] = useState<HTMLElement | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    name: string;
    context: string;
  } | null>(null);
  const loadOlderLock = useRef(false);
  const scrollRestore = useRef<{ height: number; top: number } | null>(null);
  const prevMessageCount = useRef(messages.length);
  const [scrollMargin, setScrollMargin] = useState(0);

  const useVirtual = messages.length >= VIRTUALIZE_AFTER;

  const virtualizer = useVirtualizer({
    count: useVirtual ? messages.length : 0,
    getScrollElement: () => parentRef.current,
    estimateSize: (index) => estimateRowSize(messages, index),
    overscan: 20,
    scrollMargin,
    useAnimationFrameWithResizeObserver: true,
    getItemKey: (index) => messages[index]?.id ?? index,
  });

  useLayoutEffect(() => {
    if (!useVirtual) return;
    const root = parentRef.current;
    const host = virtualHostRef.current;
    if (!root || !host) return;

    let raf = 0;
    const measure = () => {
      raf = 0;
      const next = Math.max(host.offsetTop - root.offsetTop, 0);
      setScrollMargin((current) =>
        Math.abs(current - next) < 1 ? current : next,
      );
    };
    const schedule = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(measure);
    };

    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    ro.observe(host);
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [useVirtual, showWelcome, canLoadOlder, loadingOlder, messages.length]);

  useEffect(() => {
    const root = parentRef.current;
    const snap = scrollRestore.current;
    const grewUp = messages.length > prevMessageCount.current;
    prevMessageCount.current = messages.length;
    if (!root || !snap || !grewUp) return;
    scrollRestore.current = null;
    root.scrollTop = root.scrollHeight - snap.height + snap.top;
  }, [messages]);

  useEffect(() => {
    if (!onLoadOlder || !canLoadOlder) return;
    const root = parentRef.current;
    if (!root) return;
    const onScroll = () => {
      if (loadOlderLock.current || loadingOlder) return;
      if (root.scrollTop > 80) return;
      loadOlderLock.current = true;
      scrollRestore.current = {
        height: root.scrollHeight,
        top: root.scrollTop,
      };
      onLoadOlder();
      window.setTimeout(() => {
        loadOlderLock.current = false;
      }, 600);
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [onLoadOlder, canLoadOlder, loadingOlder, messages.length]);

  const scrollToMessage = (
    messageId: string,
    behavior: ScrollBehavior = 'smooth',
  ) => {
    const index = messages.findIndex((row) => row.id === messageId);
    if (index < 0) return;

    if (useVirtual) {
      void virtualizer.scrollToIndex(index, { align: 'center', behavior });
      return;
    }

    document
      .getElementById(messageId)
      ?.scrollIntoView({ block: 'center', behavior });
  };

  const jumpTo = (messageId: string) => {
    if (onJumpToMessage) {
      onJumpToMessage(messageId);
      return;
    }
    scrollToMessage(messageId);
    window.setTimeout(() => {
      const el = document.getElementById(messageId);
      el?.classList.add('is-flash');
      window.setTimeout(() => el?.classList.remove('is-flash'), 1600);
    }, 80);
  };

  useEffect(() => {
    if (!autoScrollToEnd || highlightMessageId) return;
    if (messages.length === 0) return;

    if (useVirtual) {
      virtualizer.scrollToIndex(messages.length - 1, { align: 'end' });
      return;
    }

    const last = messages[messages.length - 1];
    if (!last) return;
    document.getElementById(last.id)?.scrollIntoView({ block: 'end' });
  }, [
    messages.length,
    channelName,
    highlightMessageId,
    autoScrollToEnd,
    useVirtual,
  ]);

  useEffect(() => {
    if (!highlightMessageId) {
      setFlashId(null);
      return;
    }
    const exists = messages.some((row) => row.id === highlightMessageId);
    if (!exists) return;

    const frame = window.requestAnimationFrame(() => {
      scrollToMessage(highlightMessageId, 'smooth');
      setFlashId(highlightMessageId);
    });
    const clear = window.setTimeout(() => setFlashId(null), 2800);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(clear);
    };
  }, [highlightMessageId, messages, channelName, useVirtual]);

  const toggleReaction = (messageId: string, emoji: string) => {
    onToggleReaction(messageId, emoji);
    recordReactionFavorite(emoji);
  };

  const openMore = (
    event: ReactMouseEvent<HTMLButtonElement>,
    messageId: string,
  ) => {
    const btn = event.currentTarget;
    setReactFor(null);
    setReactAnchor(null);
    setMenuFor((current) => {
      if (current === messageId) {
        setMenuAnchor(null);
        return null;
      }
      setMenuAnchor(btn);
      return messageId;
    });
  };

  const menuMessage = menuFor
    ? messages.find((row) => row.id === menuFor)
    : null;
  const menuAuthor = menuMessage
    ? memberByIdOrStub(menuMessage.authorId)
    : null;

  const welcome = showWelcome ? (
    <div className={`ch-welcome ${surface === 'dm' ? 'is-dm' : ''}`}>
      <span className="ch-welcome-tile" aria-hidden="true">
        {welcomeAvatar ?? (
          <ChannelGlyph
            channel={{ name: channelName, type: kind, iconKey }}
            size={28}
          />
        )}
      </span>
      <div className="ch-welcome-copy">
        <h2 className="ch-welcome-title">
          {welcomeTitle ?? `Welcome to ${channelName}`}
        </h2>
        <p className="ch-welcome-text">
          {welcomeText ?? welcomeForChannel(channelName, kind)}
        </p>
      </div>
    </div>
  ) : null;

  const olderChrome =
    canLoadOlder || loadingOlder ? (
      <div className="ch-messages-load-older">
        <button
          type="button"
          className="ch-messages-load-older-btn"
          disabled={loadingOlder || !canLoadOlder}
          onClick={() => {
            const root = parentRef.current;
            if (root) {
              scrollRestore.current = {
                height: root.scrollHeight,
                top: root.scrollTop,
              };
            }
            onLoadOlder?.();
          }}
        >
          {loadingOlder ? 'Loading earlier messages…' : 'Load earlier messages'}
        </button>
      </div>
    ) : null;

  const rowProps = {
    messages,
    serverId,
    msgAvatar,
    quickReactions,
    flashId,
    reactFor,
    menuFor,
    members,
    jumpTo,
    onReply,
    onEdit,
    onForward,
    onVotePoll,
    toggleReaction,
    openMore,
    setReactFor,
    setReactAnchor,
    setMenuFor,
    setMenuAnchor,
    openProfileFromEvent,
  };

  let lastDay = '';

  return (
    <div
      ref={parentRef}
      className={`ch-messages ${useVirtual ? 'is-virtual' : ''}`}
      role="log"
      aria-live="polite"
    >
      {welcome}
      {olderChrome}
      {useVirtual ? (
        <div
          ref={virtualHostRef}
          className="ch-messages-virtual"
          style={{
            height: virtualizer.getTotalSize(),
            width: '100%',
            position: 'relative',
          }}
        >
          {virtualizer.getVirtualItems().map((vItem) => {
            const message = messages[vItem.index];
            if (!message) return null;
            const previous = messages[vItem.index - 1];
            const showDay = !previous || previous.day !== message.day;
            return (
              <div
                key={vItem.key}
                data-index={vItem.index}
                ref={virtualizer.measureElement}
                className="ch-messages-row"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${vItem.start - scrollMargin}px)`,
                }}
              >
                <MessageRow
                  message={message}
                  index={vItem.index}
                  previous={previous}
                  showDay={showDay}
                  {...rowProps}
                />
              </div>
            );
          })}
        </div>
      ) : (
        messages.map((message, index) => {
          const showDay = message.day !== lastDay;
          if (showDay) lastDay = message.day;
          return (
            <MessageRow
              key={message.id}
              message={message}
              index={index}
              previous={messages[index - 1]}
              showDay={showDay}
              {...rowProps}
            />
          );
        })
      )}
      <EmojiPickerPopover
        open={reactFor != null && reactAnchor != null}
        anchorEl={reactAnchor}
        placement="up"
        onClose={() => {
          setReactFor(null);
          setReactAnchor(null);
        }}
        onSelect={(emoji) => {
          if (reactFor) toggleReaction(reactFor, emoji);
          setReactFor(null);
          setReactAnchor(null);
        }}
      />
      {menuMessage && menuAuthor ? (
        <MessageMoreMenu
          open={menuFor != null && menuAnchor != null}
          anchorEl={menuAnchor}
          mine={menuMessage.authorId === 'self'}
          authorName={menuAuthor.name}
          onClose={() => {
            setMenuFor(null);
            setMenuAnchor(null);
          }}
          onEdit={
            menuMessage.authorId === 'self'
              ? () => onEdit(menuMessage.id)
              : undefined
          }
          onDelete={
            menuMessage.authorId === 'self' && onDelete
              ? () => onDelete(menuMessage.id)
              : undefined
          }
          onReply={() => onReply(menuMessage.id)}
          onForward={onForward ? () => onForward(menuMessage.id) : undefined}
          onCopyMessage={() => writeClipboard(menuMessage.text)}
          onCopyRaw={() => writeClipboard(menuMessage.text)}
          onCopyLink={() =>
            writeClipboard(
              `${window.location.origin}${window.location.pathname}#${menuMessage.id}`,
            )
          }
          onViewProfile={() => {
            const el = menuAnchor;
            if (!el) return;
            const rect = el.getBoundingClientRect();
            openProfile({
              memberId: menuAuthor.id,
              serverId,
              anchor: {
                left: rect.left,
                top: rect.top,
                right: rect.right,
                bottom: rect.bottom,
                width: rect.width,
                height: rect.height,
                source: 'chat-name',
              },
            });
          }}
          onReport={
            menuMessage.authorId === 'self'
              ? undefined
              : () =>
                  setReportTarget({
                    name: menuAuthor.name,
                    context: `Message in #${channelName}`,
                  })
          }
          pinned={isPinned?.(menuMessage.id) ?? false}
          onTogglePin={
            onTogglePin ? () => onTogglePin(menuMessage.id) : undefined
          }
        />
      ) : null}
      <ReportModal
        open={reportTarget != null}
        targetLabel={reportTarget?.name ?? 'user'}
        contextLabel={reportTarget?.context}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
}
