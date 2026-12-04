import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ChannelGlyph, listChannelDirectory } from '../channel-icons';
import { ChatComposer } from '../chat/ChatComposer';
import type { ChannelSuggestion } from '../chat/composerAutocomplete';
import { membersForServer, messagesForChannel } from '../chat/demoChat';
import { resolveMessageMedia } from '../chat/messageMedia';
import { MessageList } from '../chat/MessageList';
import { toggleMessageReaction } from '../chat/reactions/toggleMessageReaction';
import type { ChatAttachment, ChatMessage, ComposerMode } from '../chat/types';
import { fetchChannelMessages, postChannelMessage } from '../api';
import {
  allowDemoFallback,
  ensureLiveMember,
  isLiveEchoActive,
  joinLiveChannel,
  liveMembersForServer,
  liveMessageToChat,
  subscribeLiveMessages,
  useLiveEcho,
} from '../live';
import { registerSeedMembers } from '../seed';

type VoiceSideChatProps = {
  channelId: string;
  channelName: string;
  serverId?: string;
  iconKey?: string;
  onClose?: () => void;
};

const COMPOSE: ComposerMode = { kind: 'compose' };

export function VoiceSideChat({
  channelId,
  channelName,
  serverId,
  iconKey,
  onClose,
}: VoiceSideChatProps) {
  const demoOk = allowDemoFallback();
  const liveActive = isLiveEchoActive() || !demoOk;
  const chatId = liveActive ? channelId : `voice-${channelId}`;
  const live = useLiveEcho();
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    liveActive ? [] : messagesForChannel(chatId, channelName, serverId),
  );
  const [liveMembers, setLiveMembers] = useState(() =>
    liveMembersForServer(serverId),
  );
  const [mode, setMode] = useState<ComposerMode>(COMPOSE);

  const members = useMemo(() => {
    if (!liveActive) return membersForServer(serverId);
    const roster = live.membersByServer[serverId ?? ''] ?? liveMembers;
    return roster.length ? roster : liveMembers;
  }, [liveActive, live.membersByServer, liveMembers, serverId]);

  const channelSuggestions = useMemo((): ChannelSuggestion[] => {
    return listChannelDirectory().map((entry) => ({
      id: entry.id,
      name: entry.name,
      type: entry.type,
      iconKey: entry.iconKey,
    }));
  }, [serverId, channelId]);

  useEffect(() => {
    setMode(COMPOSE);
    if (!liveActive) {
      setMessages(messagesForChannel(chatId, channelName, serverId));
      return;
    }

    let cancelled = false;
    const roster = liveMembersForServer(serverId);
    setLiveMembers(roster);
    if (roster.length) registerSeedMembers(roster);
    setMessages([]);
    joinLiveChannel(channelId);
    void fetchChannelMessages(channelId)
      .then((rows) => {
        if (cancelled) return;
        setMessages(rows.map(liveMessageToChat));
        setLiveMembers((current) => {
          let next = current.length ? current : roster;
          for (const row of rows) next = ensureLiveMember(next, row);
          registerSeedMembers(next);
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [chatId, channelId, channelName, serverId, liveActive]);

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

  const onSend = (text: string, attachments?: ChatAttachment[]) => {
    const media = resolveMessageMedia(text, attachments);
    const postableAttachments = (media.attachments ?? []).filter((row) => {
      const url = row.url.trim().toLowerCase();
      return url.startsWith('http://') || url.startsWith('https://');
    });
    if (mode.kind === 'edit') {
      const targetId = mode.messageId;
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
      return;
    }

    const replyToId = mode.kind === 'reply' ? mode.messageId : undefined;

    if (liveActive) {
      void postChannelMessage(channelId, media.text, postableAttachments)
        .then((row) => {
          if (!row) return;
          setLiveMembers((current) => {
            const next = ensureLiveMember(current, row);
            registerSeedMembers(next);
            return next;
          });
          setMessages((current) => {
            if (current.some((existing) => existing.id === row.id)) {
              return current;
            }
            return [
              ...current,
              {
                ...liveMessageToChat(row),
                replyToId,
                ...(media.attachments?.length
                  ? { attachments: media.attachments }
                  : {}),
                ...(media.embeds?.length ? { embeds: media.embeds } : {}),
              },
            ];
          });
        })
        .catch(() => {
          /* keep composer mode for retry */
        });
      setMode(COMPOSE);
      return;
    }

    const now = new Date();
    const timestamp = now.toISOString();
    const time = now.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    setMessages((current) => [
      ...current,
      {
        id: `${chatId}__local_${now.getTime()}`,
        authorId: 'self',
        text: media.text,
        timestamp,
        time,
        day: 'Today',
        replyToId,
        ...(media.attachments?.length
          ? { attachments: media.attachments }
          : {}),
        ...(media.embeds?.length ? { embeds: media.embeds } : {}),
      },
    ]);
    setMode(COMPOSE);
  };

  return (
    <aside className="vc-side" aria-label={`${channelName} voice chat`}>
      <header className="vc-side-head">
        <div className="vc-side-head-copy">
          <h2 className="vc-side-title">Chat</h2>
          <p className="vc-side-sub">
            <ChannelGlyph
              channel={{ name: channelName, type: 'voice', iconKey }}
              size={12}
            />
            <span>{channelName}</span>
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            className="vc-side-close"
            aria-label="Close chat"
            title="Close chat"
            onClick={onClose}
          >
            <X strokeWidth={2.25} aria-hidden />
          </button>
        ) : null}
      </header>
      <MessageList
        channelName={channelName}
        kind="voice"
        messages={messages}
        serverId={serverId}
        iconKey={iconKey}
        onReply={(messageId) => setMode({ kind: 'reply', messageId })}
        onEdit={(messageId) => setMode({ kind: 'edit', messageId })}
        onDelete={(messageId) =>
          setMessages((current) =>
            current.filter((row) => row.id !== messageId),
          )
        }
        onToggleReaction={(messageId, emoji) =>
          setMessages((current) =>
            toggleMessageReaction(current, messageId, emoji, 'self'),
          )
        }
      />
      <ChatComposer
        channelId={chatId}
        channelName={channelName}
        kind="voice"
        mode={mode}
        messages={messages}
        members={members}
        channels={channelSuggestions}
        serverId={serverId}
        onSend={onSend}
        onCancelMode={() => setMode(COMPOSE)}
      />
    </aside>
  );
}
