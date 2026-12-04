import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ChannelHeader } from './ChannelHeader';
import {
  ChatSearchBar,
  ECHO_FOCUS_CHANNEL_SEARCH,
  type SearchFilterChip,
  type SearchFilterKey,
} from './ChatSearchBar';
import { lookupChannelByName } from '../channel-icons';
import { ChatComposer } from './ChatComposer';
import type { ChannelSuggestion } from './composerAutocomplete';
import {
  memberByIdOrStub,
  membersForServer,
  messagesForChannel,
  topicForChannel,
} from './demoChat';
import {
  buildForwardDestinations,
  labelForForwardDestination,
} from './forwardDestinations';
import { ForwardMessageModal } from './ForwardMessageModal';
import { MemberPanel } from './MemberPanel';
import { MessageList } from './MessageList';
import { plainMarkdown } from './markdown/parseMessageMarkdown';
import {
  ensureChannelPinsSeeded,
  getPinnedMessageIds,
  getPinnedMessagesEpoch,
  isMessagePinned,
  selectDemoPinnedMessages,
  subscribePinnedMessages,
  toPinnedPreviews,
  togglePinnedMessage,
} from './pinnedMessages';
import { PollCreateModal } from './PollCreateModal';
import { togglePollVote } from './polls';
import { toggleMessageReaction } from './reactions/toggleMessageReaction';
import { resolveMessageMedia } from './messageMedia';
import { toast } from '../toast';
import {
  deleteChannelMessage,
  deleteMessageReaction,
  emitMessageDelete,
  emitMessageEdit,
  emitReactionToggle,
  fetchChannelMessages,
  fetchChannelPins,
  patchChannelMessage,
  pinChannelMessage,
  postChannelMessage,
  putChannelReadState,
  putMessageReaction,
  unpinChannelMessage,
} from '../api';
import {
  allowDemoFallback,
  ensureLiveMember,
  isLiveEchoActive,
  joinLiveChannel,
  liveMembersForServer,
  liveMessageToChat,
  subscribeLiveMessageLifecycle,
  subscribeLiveMessages,
  useLiveEcho,
} from '../live';
import { useLiveChannelTyping } from './useLiveChannelTyping';
import { registerSeedMembers } from '../seed';
import type {
  ChatAttachment,
  ChatMember,
  ChatMessage,
  ComposerMode,
  ForwardedFrom,
  PollData,
} from './types';

type ChannelChatViewProps = {
  channelId: string;
  name: string;
  kind: 'text' | 'voice';
  serverId?: string;
  serverName?: string;
  /** Channel names in this server — used by search `in:` filter. */
  serverChannels?: string[];
  iconKey?: string;
  highlightMessageId?: string;
};

const COMPOSE: ComposerMode = { kind: 'compose' };

function previewSnippet(message: ChatMessage): string {
  if (message.poll) return `Poll · ${message.poll.question}`;
  const clean =
    plainMarkdown(message.text) || message.text.replace(/\s+/g, ' ').trim();
  if (clean) return clean.length > 72 ? `${clean.slice(0, 71)}…` : clean;
  if (message.attachments?.length) return 'Attachment';
  return 'Message';
}

export function ChannelChatView({
  channelId,
  name,
  kind,
  serverId,
  serverName = 'Server',
  serverChannels,
  iconKey,
  highlightMessageId,
}: ChannelChatViewProps) {
  const topic = allowDemoFallback() ? topicForChannel(name, kind) : '';
  const live = useLiveEcho();
  const liveActive = isLiveEchoActive() || !allowDemoFallback();
  const [membersOpen, setMembersOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    liveActive ? [] : messagesForChannel(channelId, name, serverId),
  );
  const [liveMembers, setLiveMembers] = useState<ChatMember[]>(() =>
    liveMembersForServer(serverId),
  );
  const [mode, setMode] = useState<ComposerMode>(COMPOSE);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchChips, setSearchChips] = useState<SearchFilterChip[]>([]);
  const [jumpHighlightId, setJumpHighlightId] = useState<string | undefined>();
  const [pollOpen, setPollOpen] = useState(false);
  const [forwardMessageId, setForwardMessageId] = useState<string | null>(null);
  const [canLoadOlder, setCanLoadOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const pendingSearchFocus = useRef(false);
  const historyPageSize = 100;

  const members = useMemo(() => {
    if (!liveActive) return membersForServer(serverId);
    const roster = live.membersByServer[serverId ?? ''] ?? liveMembers;
    const base = roster.length ? roster : liveMembers;
    const selfId = live.user?.id?.trim();
    if (!selfId) return base;
    if (base.some((row) => row.id === selfId)) return base;
    return [
      ...base,
      {
        id: selfId,
        name: live.user?.displayName || live.user?.username || 'You',
        email: live.user?.username || live.user?.email || selfId,
        status: 'ONLINE' as const,
      },
    ];
  }, [liveActive, live.membersByServer, liveMembers, serverId, live.user]);

  const { typers: liveTypers, emitTyping } = useLiveChannelTyping(
    channelId,
    members,
    liveActive,
  );

  const channels = useMemo(() => {
    const list = serverChannels?.length ? serverChannels : [name];
    return Array.from(new Set(list));
  }, [serverChannels, name]);

  const channelSuggestions = useMemo((): ChannelSuggestion[] => {
    return channels.map((channelName) => {
      const entry = lookupChannelByName(channelName);
      return {
        id: entry?.id ?? channelName,
        name: channelName,
        type: entry?.type ?? 'text',
        iconKey: entry?.iconKey,
      };
    });
  }, [channels]);

  const pinEpoch = useSyncExternalStore(
    subscribePinnedMessages,
    getPinnedMessagesEpoch,
    getPinnedMessagesEpoch,
  );

  const pinnedPreviews = useMemo(() => {
    void pinEpoch;
    const ids = getPinnedMessageIds(channelId);
    const pins = ids
      .map((id) => messages.find((row) => row.id === id))
      .filter((row): row is ChatMessage => row != null);
    return toPinnedPreviews(pins, (authorId) => memberByIdOrStub(authorId));
  }, [channelId, messages, pinEpoch]);

  const forwardDestinations = useMemo(
    () => buildForwardDestinations(channelId),
    [channelId],
  );

  const forwardSource = forwardMessageId
    ? messages.find((row) => row.id === forwardMessageId)
    : undefined;
  const forwardAuthor = forwardSource
    ? memberByIdOrStub(forwardSource.authorId)
    : null;

  const activeHighlight = jumpHighlightId ?? highlightMessageId;

  const visibleMessages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const fromChip = searchChips.find((chip) => chip.key === 'from');
    const mentionsChips = searchChips.filter((chip) => chip.key === 'mentions');
    const hasChips = searchChips.filter((chip) => chip.key === 'has');
    const inChips = searchChips.filter((chip) => chip.key === 'in');

    return messages.filter((message) => {
      if (inChips.length > 0 && !inChips.some((chip) => chip.value === name)) {
        return false;
      }

      if (fromChip) {
        const author = members.find((row) => row.id === message.authorId);
        const needle = fromChip.value.toLowerCase();
        const hit =
          author?.name.toLowerCase().includes(needle) ||
          author?.email.toLowerCase().includes(needle);
        if (!hit) return false;
      }

      if (mentionsChips.length > 0) {
        const text = message.text.toLowerCase();
        const ok = mentionsChips.every((chip) => {
          const needle = chip.value.toLowerCase();
          return text.includes(`@${needle}`) || text.includes(needle);
        });
        if (!ok) return false;
      }

      if (hasChips.length > 0) {
        const kinds = new Set(
          (message.attachments ?? []).map((row) => row.kind),
        );
        const ok = hasChips.every((chip) => {
          const value = chip.value.toLowerCase();
          if (value === 'docs' || value === 'document') {
            return kinds.has('document');
          }
          if (value === 'link') {
            return (
              /https?:\/\//i.test(message.text) ||
              (message.embeds?.length ?? 0) > 0
            );
          }
          return kinds.has(value as ChatAttachment['kind']);
        });
        if (!ok) return false;
      }

      if (!query) return true;
      const author = members.find((row) => row.id === message.authorId);
      return (
        message.text.toLowerCase().includes(query) ||
        author?.name.toLowerCase().includes(query) ||
        (message.attachments ?? []).some((row) =>
          (row.filename ?? '').toLowerCase().includes(query),
        ) ||
        (message.poll?.question.toLowerCase().includes(query) ?? false)
      );
    });
  }, [messages, searchQuery, searchChips, members, name]);

  const jumpToMessage = (messageId: string) => {
    const direct = messages.find((row) => row.id === messageId);
    if (direct) {
      setJumpHighlightId(direct.id);
      return;
    }
    const suffix = messageId.includes('__')
      ? messageId.slice(messageId.indexOf('__'))
      : null;
    const bySuffix = suffix
      ? messages.find((row) => row.id.endsWith(suffix))
      : null;
    if (bySuffix) {
      setJumpHighlightId(bySuffix.id);
      return;
    }
    // Search hits from another channel seed — soft-match by shared preview text.
    const needle = messageId.toLowerCase();
    const soft = messages.find(
      (row) =>
        row.id.toLowerCase().includes(needle) ||
        row.text.toLowerCase().includes(needle),
    );
    if (soft) setJumpHighlightId(soft.id);
  };

  useEffect(() => {
    setMode(COMPOSE);
    setSearchQuery('');
    setSearchChips([]);
    setJumpHighlightId(undefined);
    setPollOpen(false);
    setForwardMessageId(null);

    if (!liveActive) {
      const next = messagesForChannel(channelId, name, serverId);
      setMessages(next);
      ensureChannelPinsSeeded(
        channelId,
        selectDemoPinnedMessages(next).map((row) => row.id),
      );
      return;
    }

    let cancelled = false;
    const roster = liveMembersForServer(serverId);
    setLiveMembers(roster);
    if (roster.length) registerSeedMembers(roster);
    setMessages([]);
    setCanLoadOlder(false);
    setLoadingOlder(false);
    joinLiveChannel(channelId);
    void fetchChannelMessages(channelId, { limit: historyPageSize })
      .then((rows) => {
        if (cancelled) return;
        const mapped = rows.map(liveMessageToChat);
        setMessages(mapped);
        setCanLoadOlder(rows.length >= historyPageSize);
        setLiveMembers((current) => {
          let next = current.length ? current : roster;
          for (const row of rows) next = ensureLiveMember(next, row);
          registerSeedMembers(next);
          return next;
        });
        void fetchChannelPins(channelId)
          .then((ids) => {
            if (!cancelled) ensureChannelPinsSeeded(channelId, ids);
          })
          .catch(() => {
            if (!cancelled) ensureChannelPinsSeeded(channelId, []);
          });
        const latest = mapped[mapped.length - 1];
        if (latest?.id) {
          void putChannelReadState(channelId, latest.id).catch(() => {
            /* ignore */
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessages([]);
          setCanLoadOlder(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [channelId, name, serverId, liveActive]);

  const oldestMessageId = messages[0]?.id;

  const loadOlderMessages = useCallback(() => {
    if (!liveActive || loadingOlder || !canLoadOlder || !oldestMessageId)
      return;
    setLoadingOlder(true);
    void fetchChannelMessages(channelId, {
      limit: historyPageSize,
      before: oldestMessageId,
    })
      .then((rows) => {
        const mapped = rows.map(liveMessageToChat);
        setMessages((current) => {
          const seen = new Set(current.map((row) => row.id));
          const older = mapped.filter((row) => !seen.has(row.id));
          return older.length ? [...older, ...current] : current;
        });
        setLiveMembers((current) => {
          let next = current;
          for (const row of rows) next = ensureLiveMember(next, row);
          registerSeedMembers(next);
          return next;
        });
        setCanLoadOlder(rows.length >= historyPageSize);
      })
      .catch(() => {
        toast('Couldn’t load earlier messages', 'error');
      })
      .finally(() => setLoadingOlder(false));
  }, [
    liveActive,
    loadingOlder,
    canLoadOlder,
    oldestMessageId,
    channelId,
    historyPageSize,
  ]);

  useEffect(() => {
    if (!liveActive) return;
    return subscribeLiveMessages((incoming) => {
      if (incoming.channelId !== channelId) return;
      setLiveMembers((current) => {
        const next = ensureLiveMember(current, incoming);
        registerSeedMembers(next);
        return next;
      });
      setMessages((current) => {
        if (current.some((row) => row.id === incoming.id)) return current;
        return [...current, liveMessageToChat(incoming)];
      });
    });
  }, [channelId, liveActive]);

  useEffect(() => {
    if (!liveActive) return;
    return subscribeLiveMessageLifecycle((event) => {
      if (event.channelId !== channelId) return;
      if (event.kind === 'updated') {
        setMessages((current) =>
          current.map((row) =>
            row.id === event.messageId
              ? { ...row, text: event.content, edited: true }
              : row,
          ),
        );
        return;
      }
      if (event.kind === 'deleted') {
        setMessages((current) =>
          current.filter((row) => row.id !== event.messageId),
        );
        return;
      }
      if (event.kind === 'reactions') {
        setMessages((current) =>
          current.map((row) =>
            row.id === event.messageId
              ? {
                  ...row,
                  reactions: event.reactions.map((reaction) => ({
                    emoji: reaction.emoji,
                    count: reaction.count,
                    userIds: reaction.userIds,
                  })),
                }
              : row,
          ),
        );
      }
    });
  }, [channelId, liveActive]);

  useEffect(() => {
    if (!jumpHighlightId) return;
    const clear = window.setTimeout(() => setJumpHighlightId(undefined), 3000);
    return () => window.clearTimeout(clear);
  }, [jumpHighlightId]);

  useEffect(() => {
    const onFocusSearch = () => {
      pendingSearchFocus.current = true;
      setMembersOpen(true);
    };
    window.addEventListener(ECHO_FOCUS_CHANNEL_SEARCH, onFocusSearch);
    return () =>
      window.removeEventListener(ECHO_FOCUS_CHANNEL_SEARCH, onFocusSearch);
  }, []);

  useEffect(() => {
    if (!membersOpen || !pendingSearchFocus.current) return;
    pendingSearchFocus.current = false;
    const id = window.requestAnimationFrame(() => {
      document.querySelector<HTMLInputElement>('.ch-search-input')?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [membersOpen]);

  const appendLocalMessage = (
    partial: Omit<
      ChatMessage,
      'id' | 'authorId' | 'timestamp' | 'time' | 'day'
    > &
      Partial<Pick<ChatMessage, 'authorId'>>,
  ) => {
    const now = new Date();
    setMessages((current) => [
      ...current,
      {
        id: `${channelId}__local_${now.getTime()}`,
        authorId: partial.authorId ?? 'self',
        text: partial.text,
        timestamp: now.toISOString(),
        time: now.toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
        day: 'Today',
        replyToId: partial.replyToId,
        edited: partial.edited,
        attachments: partial.attachments,
        embeds: partial.embeds,
        poll: partial.poll,
        forwardedFrom: partial.forwardedFrom,
        reactions: partial.reactions,
      },
    ]);
  };

  const onSend = (text: string, attachments?: ChatAttachment[]) => {
    const media = resolveMessageMedia(text, attachments);
    const postableAttachments = (media.attachments ?? []).filter((row) => {
      const url = row.url.trim().toLowerCase();
      return url.startsWith('http://') || url.startsWith('https://');
    });
    const hasPostableAttachments = postableAttachments.length > 0;
    if (mode.kind === 'edit') {
      const targetId = mode.messageId;
      const previous = messages.find((row) => row.id === targetId);
      setMessages((current) =>
        current.map((row) =>
          row.id === targetId
            ? {
                ...row,
                text: media.text,
                edited: true,
                attachments: media.attachments,
                embeds: media.embeds,
              }
            : row,
        ),
      );
      setMode(COMPOSE);
      if (liveActive && media.text.trim()) {
        emitMessageEdit(channelId, targetId, media.text);
        void patchChannelMessage(channelId, targetId, media.text).catch(() => {
          if (previous) {
            setMessages((current) =>
              current.map((row) => (row.id === targetId ? previous : row)),
            );
          }
          toast('Couldn’t edit message', 'error');
        });
      }
      return;
    }

    const replyToId = mode.kind === 'reply' ? mode.messageId : undefined;
    if (liveActive && (media.text.trim() || hasPostableAttachments)) {
      const optimisticId = `${channelId}__pending_${Date.now()}`;
      const now = new Date();
      setMessages((current) => [
        ...current,
        {
          id: optimisticId,
          authorId: 'self',
          text: media.text,
          timestamp: now.toISOString(),
          time: now.toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          }),
          day: 'Today',
          replyToId,
          ...(media.attachments?.length
            ? { attachments: media.attachments }
            : {}),
          ...(media.embeds?.length ? { embeds: media.embeds } : {}),
        },
      ]);
      setMode(COMPOSE);
      void postChannelMessage(channelId, media.text, postableAttachments)
        .then((created) => {
          if (!created) return;
          setLiveMembers((current) => ensureLiveMember(current, created));
          setMessages((current) => {
            const withoutOptimistic = current.filter(
              (row) => row.id !== optimisticId,
            );
            if (withoutOptimistic.some((row) => row.id === created.id)) {
              return withoutOptimistic;
            }
            return [...withoutOptimistic, liveMessageToChat(created)];
          });
        })
        .catch(() => {
          setMessages((current) =>
            current.filter((row) => row.id !== optimisticId),
          );
          toast('Couldn’t send message', 'error');
        });
      return;
    }

    appendLocalMessage({
      text: media.text,
      replyToId,
      ...(media.attachments?.length ? { attachments: media.attachments } : {}),
      ...(media.embeds?.length ? { embeds: media.embeds } : {}),
    });
    setMode(COMPOSE);
  };

  const onCreatePoll = (poll: PollData) => {
    appendLocalMessage({ text: '', poll });
  };

  const onVotePoll = (messageId: string, optionId: string) => {
    setMessages((current) =>
      current.map((row) =>
        row.id === messageId && row.poll
          ? { ...row, poll: togglePollVote(row.poll, optionId, 'self') }
          : row,
      ),
    );
  };

  const onForwardSelect = (destinationId: string) => {
    if (!forwardSource || !forwardAuthor) {
      setForwardMessageId(null);
      return;
    }

    const forwardedFrom: ForwardedFrom = {
      messageId: forwardSource.id,
      channelId,
      channelName: name,
      authorId: forwardSource.authorId,
      authorName: forwardAuthor.name,
      contentPreview: previewSnippet(forwardSource),
    };

    const label = labelForForwardDestination(
      destinationId,
      forwardDestinations,
    );

    if (destinationId === channelId) {
      appendLocalMessage({
        text: forwardSource.text,
        attachments: forwardSource.attachments
          ? [...forwardSource.attachments]
          : undefined,
        embeds: forwardSource.embeds ? [...forwardSource.embeds] : undefined,
        poll: forwardSource.poll
          ? {
              ...forwardSource.poll,
              options: forwardSource.poll.options.map((opt) => ({
                ...opt,
                votes: 0,
                voterIds: [],
              })),
            }
          : undefined,
        forwardedFrom,
      });
    }

    toast(`Forwarded to ${label}`, 'success');
    setForwardMessageId(null);
  };

  const addChip = (chip: SearchFilterChip) => {
    setSearchChips((current) => {
      // `has:` stacks; other keys replace so you can mix in/from/mentions/has.
      if (chip.key === 'has') {
        if (
          current.some((row) => row.key === 'has' && row.value === chip.value)
        ) {
          return current;
        }
        return [...current, chip];
      }
      return [...current.filter((row) => row.key !== chip.key), chip];
    });
  };

  const removeChip = (key: SearchFilterKey, value?: string) => {
    setSearchChips((current) => {
      if (value !== undefined) {
        return current.filter(
          (row) => !(row.key === key && row.value === value),
        );
      }
      let last = -1;
      current.forEach((row, index) => {
        if (row.key === key) last = index;
      });
      if (last < 0) return current;
      return current.filter((_, index) => index !== last);
    });
  };

  return (
    <section
      className={`ch ${membersOpen ? 'has-members' : ''}`}
      aria-label={`${name} channel`}
    >
      <header className="ch-top">
        <ChannelHeader
          name={name}
          kind={kind}
          topic={topic}
          memberCount={members.length}
          membersOpen={membersOpen}
          onToggleMembers={() => setMembersOpen((value) => !value)}
          iconKey={iconKey}
          pins={pinnedPreviews}
          onJumpToPin={(messageId) => setJumpHighlightId(messageId)}
        />
        {membersOpen ? (
          <div className="ch-top-search">
            <ChatSearchBar
              serverName={serverName}
              channels={channels}
              query={searchQuery}
              chips={searchChips}
              onQueryChange={setSearchQuery}
              onAddChip={addChip}
              onRemoveChip={removeChip}
              members={members}
              onGoToResult={(messageId) => {
                jumpToMessage(messageId);
                setSearchQuery('');
                setSearchChips([]);
              }}
            />
          </div>
        ) : null}
      </header>

      <div className="ch-body">
        <div className="ch-main">
          <MessageList
            channelName={name}
            kind={kind}
            messages={visibleMessages}
            serverId={serverId}
            iconKey={iconKey}
            members={members}
            highlightMessageId={activeHighlight}
            onJumpToMessage={jumpToMessage}
            onReply={(messageId) => setMode({ kind: 'reply', messageId })}
            onEdit={(messageId) => setMode({ kind: 'edit', messageId })}
            onDelete={(messageId) => {
              const previous = messages;
              setMessages((current) =>
                current.filter((row) => row.id !== messageId),
              );
              if (!liveActive) return;
              emitMessageDelete(channelId, messageId);
              void deleteChannelMessage(channelId, messageId).catch(() => {
                setMessages(previous);
                toast('Couldn’t delete message', 'error');
              });
            }}
            onToggleReaction={(messageId, emoji) => {
              const target = messages.find((row) => row.id === messageId);
              const existing = target?.reactions?.find(
                (row) => row.emoji === emoji,
              );
              const removing = Boolean(existing?.userIds.includes('self'));
              setMessages((current) =>
                toggleMessageReaction(current, messageId, emoji, 'self'),
              );
              if (!liveActive) return;
              emitReactionToggle(channelId, messageId, emoji);
              const request = removing
                ? deleteMessageReaction(channelId, messageId, emoji)
                : putMessageReaction(channelId, messageId, emoji);
              void request.catch(() => {
                setMessages((current) =>
                  toggleMessageReaction(current, messageId, emoji, 'self'),
                );
                toast('Couldn’t update reaction', 'error');
              });
            }}
            onVotePoll={onVotePoll}
            onForward={(messageId) => setForwardMessageId(messageId)}
            isPinned={(messageId) => isMessagePinned(channelId, messageId)}
            onTogglePin={(messageId) => {
              const nowPinned = togglePinnedMessage(channelId, messageId);
              if (liveActive) {
                const op = nowPinned
                  ? pinChannelMessage(channelId, messageId)
                  : unpinChannelMessage(channelId, messageId);
                void op.catch(() => {
                  togglePinnedMessage(channelId, messageId);
                  toast('Couldn’t update pin', 'error');
                });
              }
              toast(
                nowPinned ? 'Message pinned' : 'Message unpinned',
                'success',
              );
            }}
            canLoadOlder={liveActive && canLoadOlder}
            loadingOlder={loadingOlder}
            onLoadOlder={liveActive ? loadOlderMessages : undefined}
          />
          <ChatComposer
            channelId={channelId}
            channelName={name}
            kind={kind}
            mode={mode}
            messages={messages}
            members={members}
            channels={channelSuggestions}
            serverId={serverId}
            liveTypers={liveActive ? liveTypers : undefined}
            onTyping={liveActive ? emitTyping : undefined}
            onSend={onSend}
            onCancelMode={() => setMode(COMPOSE)}
            onOpenPoll={() => setPollOpen(true)}
          />
        </div>
        {membersOpen ? (
          <MemberPanel members={members} serverId={serverId} />
        ) : null}
      </div>

      <PollCreateModal
        open={pollOpen}
        onClose={() => setPollOpen(false)}
        onCreate={onCreatePoll}
      />
      <ForwardMessageModal
        open={forwardMessageId != null && forwardSource != null}
        sourceSummary={
          forwardSource && forwardAuthor
            ? `${forwardAuthor.name}: ${previewSnippet(forwardSource)}`
            : 'Message'
        }
        destinations={forwardDestinations}
        onClose={() => setForwardMessageId(null)}
        onSelect={onForwardSelect}
      />
    </section>
  );
}
