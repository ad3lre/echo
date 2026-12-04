import { Phone, Pin, Settings, UserPlus, UserRound, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GroupAvatarCollage, PresenceAvatar, StatusGlyph } from '../avatars';
import { fetchChannelMessages, postChannelMessage } from '../api';
import { ChatComposer } from '../chat/ChatComposer';
import { resolveMessageMedia } from '../chat/messageMedia';
import { MessageList } from '../chat/MessageList';
import { toggleMessageReaction } from '../chat/reactions/toggleMessageReaction';
import type { ChatAttachment, ChatMessage, ComposerMode } from '../chat/types';
import {
  createDmCallSession,
  DmCallView,
  makeDmCallLogMessage,
  setActiveDmCallConversationId,
  type DmCallSession,
} from '../dm-call';
import { useProfile } from '../profile/ProfileContext';
import { publicAsset } from '../media';
import { toast } from '../toast';
import {
  allowDemoFallback,
  ensureLiveMember,
  joinLiveChannel,
  liveMessageToChat,
  subscribeLiveMessages,
  useLiveEcho,
} from '../live';
import { membersForDm, messagesForDm } from './demoMessages';
import {
  addGroupMembers,
  createGroupConversation,
  leaveGroupConversation,
  removeGroupMember,
  renameGroupConversation,
} from './dmConversationStore';
import { DmPeerProfilePanel } from './DmPeerProfilePanel';
import { GroupDMCreateModal } from './GroupDMCreateModal';
import { GroupDMSettingsModal } from './GroupDMSettingsModal';
import { takeDmDraft } from './openDm';
import type { DmConversation } from './types';

type DmConversationViewProps = {
  conversation: DmConversation;
  /** Message-request accept / ignore chrome under the header. */
  onAcceptRequest?: () => void;
  onIgnoreRequest?: () => void;
  /** After leaving a group — parent should clear the thread surface. */
  onLeftConversation?: (conversationId: string) => void;
  /** Open a newly created group from a 1:1 header action. */
  onOpenConversation?: (conversationId: string) => void;
};

const COMPOSE: ComposerMode = { kind: 'compose' };

function groupFaces(conversation: DmConversation) {
  return (conversation.members ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    avatarSrc: m.avatarSrc,
  }));
}

function appendLocalMessage(
  conversationId: string,
  text: string,
  replyToId?: string,
  attachments?: ChatAttachment[],
): ChatMessage {
  const media = resolveMessageMedia(text, attachments);
  const now = new Date();
  return {
    id: `${conversationId}__local_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    authorId: 'self',
    text: media.text,
    timestamp: now.toISOString(),
    time: now.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    }),
    day: 'Today',
    replyToId,
    ...(media.attachments?.length ? { attachments: media.attachments } : {}),
    ...(media.embeds?.length ? { embeds: media.embeds } : {}),
  };
}

function baseMembers(
  conversation: DmConversation,
  liveMode: boolean,
): ReturnType<typeof membersForDm> {
  if (!liveMode) return membersForDm(conversation);
  if (conversation.kind === 'group') return conversation.members ?? [];
  if (conversation.kind === 'notes') return [];
  return [];
}

export function DmConversationView({
  conversation,
  onAcceptRequest,
  onIgnoreRequest,
  onLeftConversation,
  onOpenConversation,
}: DmConversationViewProps) {
  const { openProfileFromEvent } = useProfile();
  const live = useLiveEcho();
  const liveDm = !allowDemoFallback();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const base = liveDm ? [] : messagesForDm(conversation.id);
    const draft = takeDmDraft(conversation.id);
    return draft ? [...base, appendLocalMessage(conversation.id, draft)] : base;
  });
  const [members, setMembers] = useState(() =>
    baseMembers(conversation, liveDm),
  );
  const [mode, setMode] = useState<ComposerMode>(COMPOSE);
  const [peopleOpen, setPeopleOpen] = useState(conversation.kind === 'group');
  const [peerOpen, setPeerOpen] = useState(conversation.kind === 'dm');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [addMembersOpen, setAddMembersOpen] = useState(false);
  const [loadedId, setLoadedId] = useState(conversation.id);
  const [call, setCall] = useState<DmCallSession | null>(null);
  const callTimers = useRef<number[]>([]);
  const incomingDemoFor = useRef<string | null>(null);

  const selfMember = useMemo(() => {
    const username = live.user?.username || 'you';
    return {
      id: live.user?.id || 'self',
      name: live.user?.displayName || live.user?.username || 'You',
      email: username,
      status: (live.user?.status || (live.active ? 'ONLINE' : 'OFFLINE')) as
        | 'ONLINE'
        | 'AWAY'
        | 'DND'
        | 'OFFLINE',
      avatarSrc:
        live.user?.avatarUrl ||
        (allowDemoFallback() ? publicAsset('profile-self.jpg') : undefined),
    };
  }, [
    live.active,
    live.user?.avatarUrl,
    live.user?.displayName,
    live.user?.id,
    live.user?.status,
    live.user?.username,
  ]);

  const clearCallTimers = () => {
    for (const id of callTimers.current) window.clearTimeout(id);
    callTimers.current = [];
  };

  const pushCallLog = (
    kind: 'started' | 'joined' | 'ended' | 'declined' | 'missed',
    actorName = 'You',
  ) => {
    setMessages((current) => [
      ...current,
      makeDmCallLogMessage(conversation.id, kind, {
        actorName,
        isGroup: conversation.kind === 'group',
        groupName: conversation.name,
      }),
    ]);
  };

  useEffect(() => {
    if (conversation.id === loadedId) return;
    clearCallTimers();
    setCall(null);
    const base = liveDm ? [] : messagesForDm(conversation.id);
    const draft = takeDmDraft(conversation.id);
    setMessages(
      draft ? [...base, appendLocalMessage(conversation.id, draft)] : base,
    );
    setMembers(baseMembers(conversation, liveDm));
    setMode(COMPOSE);
    setPeopleOpen(conversation.kind === 'group');
    setPeerOpen(conversation.kind === 'dm');
    setLoadedId(conversation.id);
  }, [conversation, loadedId, liveDm]);

  useEffect(() => {
    if (!liveDm) return;
    let cancelled = false;
    joinLiveChannel(conversation.id);
    void fetchChannelMessages(conversation.id, { limit: 100 })
      .then((rows) => {
        if (cancelled) return;
        setMessages(rows.map(liveMessageToChat));
        setMembers((current) => {
          let next = current.length ? current : baseMembers(conversation, true);
          for (const row of rows) next = ensureLiveMember(next, row);
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [conversation, liveDm]);

  useEffect(() => {
    if (!liveDm) return;
    return subscribeLiveMessages((incoming) => {
      if (incoming.channelId !== conversation.id) return;
      setMembers((current) => ensureLiveMember(current, incoming));
      setMessages((current) => {
        if (current.some((row) => row.id === incoming.id)) return current;
        return [...current, liveMessageToChat(incoming)];
      });
    });
  }, [conversation.id, liveDm]);

  useEffect(() => () => clearCallTimers(), []);

  useEffect(() => {
    const active =
      call && call.phase !== 'vanishing' ? call.conversationId : null;
    setActiveDmCallConversationId(active);
    return () => {
      if (active) setActiveDmCallConversationId(null);
    };
  }, [call]);

  /** Auto-hangup after the no-answer vanish animation. */
  useEffect(() => {
    if (call?.phase !== 'vanishing') return;
    const id = window.setTimeout(() => {
      setCall(null);
      pushCallLog('missed', conversation.name);
    }, 900);
    callTimers.current.push(id);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call?.phase]);

  /** Demo: Mia rings once per visit to her thread. */
  useEffect(() => {
    if (!allowDemoFallback()) return;
    if (conversation.id !== 'dm-mia' || conversation.isRequest) return;
    if (incomingDemoFor.current === conversation.id) return;
    incomingDemoFor.current = conversation.id;
    const id = window.setTimeout(() => {
      let started = false;
      setCall((current) => {
        if (current) return current;
        started = true;
        return createDmCallSession(conversation, 'incoming');
      });
      if (!started) return;
      pushCallLog('started', conversation.name);
      toast(`${conversation.name} is calling you.`, 'info', {
        variant: 'message',
        title: conversation.name,
        subtitle: 'Incoming call',
        imageUrl: conversation.avatarSrc,
        durationMs: 16000,
        showProgress: true,
        actions: [
          {
            id: 'answer',
            label: 'Answer',
            kind: 'primary',
            onClick: () => {
              clearCallTimers();
              setCall((prev) =>
                prev
                  ? { ...prev, phase: 'connected' }
                  : {
                      ...createDmCallSession(conversation, 'incoming'),
                      phase: 'connected',
                    },
              );
              pushCallLog('joined', 'You');
            },
          },
          {
            id: 'decline',
            label: 'Decline',
            kind: 'secondary',
            onClick: () => {
              clearCallTimers();
              setCall(null);
              pushCallLog('declined', 'You');
            },
          },
        ],
      });
    }, 2200);
    callTimers.current.push(id);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id]);

  const startCall = () => {
    if (conversation.kind === 'notes' || conversation.isRequest) return;
    if (call) {
      if (call.phase === 'lobby') {
        setCall({ ...call, phase: 'connected' });
        pushCallLog('joined', 'You');
        return;
      }
      // Already in this thread's call — leave/end from dock.
      return;
    }
    clearCallTimers();
    setCall(createDmCallSession(conversation, 'outgoing'));
    pushCallLog('started', 'You');

    const answerId = window.setTimeout(() => {
      let accepted = false;
      setCall((prev) => {
        if (!prev || prev.phase !== 'outgoing') return prev;
        accepted = true;
        return { ...prev, phase: 'connected' };
      });
      if (accepted) {
        pushCallLog(
          'joined',
          conversation.kind === 'group'
            ? (conversation.members?.[0]?.name ?? 'Someone')
            : conversation.name,
        );
      }
    }, 2800);
    callTimers.current.push(answerId);
  };

  const acceptCall = () => {
    clearCallTimers();
    setCall((prev) =>
      prev && (prev.phase === 'incoming' || prev.phase === 'lobby')
        ? { ...prev, phase: 'connected' }
        : prev,
    );
    pushCallLog('joined', 'You');
  };

  const declineCall = () => {
    clearCallTimers();
    setCall(null);
    pushCallLog('declined', 'You');
  };

  const leaveCall = () => {
    clearCallTimers();
    setCall((prev) =>
      prev ? { ...prev, phase: 'lobby', fullscreen: false } : prev,
    );
  };

  const endCall = () => {
    clearCallTimers();
    setCall(null);
    pushCallLog('ended', 'You');
  };

  const onSend = (text: string, attachments?: ChatAttachment[]) => {
    if (mode.kind === 'edit') {
      const targetId = mode.messageId;
      const media = resolveMessageMedia(text, attachments);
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
    if (!liveDm) {
      setMessages((current) => [
        ...current,
        appendLocalMessage(conversation.id, text, replyToId, attachments),
      ]);
      setMode(COMPOSE);
      return;
    }
    const media = resolveMessageMedia(text, attachments);
    const postableAttachments = (media.attachments ?? []).filter((row) => {
      const url = row.url.trim().toLowerCase();
      return url.startsWith('http://') || url.startsWith('https://');
    });
    const optimistic = appendLocalMessage(
      conversation.id,
      media.text,
      replyToId,
      media.attachments,
    );
    setMessages((current) => [...current, optimistic]);
    void postChannelMessage(
      conversation.id,
      optimistic.text,
      postableAttachments,
    )
      .then((created) => {
        if (!created) return;
        setMembers((current) => ensureLiveMember(current, created));
        setMessages((current) => [
          ...current.filter((row) => row.id !== optimistic.id),
          liveMessageToChat(created),
        ]);
      })
      .catch(() => {
        setMessages((current) =>
          current.filter((row) => row.id !== optimistic.id),
        );
        toast('Couldn’t send message', 'error');
      });
    setMode(COMPOSE);
  };

  const isGroup = conversation.kind === 'group';
  const isNotes = conversation.kind === 'notes';
  const isDm = conversation.kind === 'dm';
  const sideOpen = (isGroup && peopleOpen) || (isDm && peerOpen);

  const subtitle = isNotes
    ? 'Only you can see these notes'
    : isGroup
      ? (conversation.description ??
        `${(conversation.members?.length ?? 0) + 1} members`)
      : `@${conversation.username ?? conversation.name.toLowerCase()}`;

  const welcomeTitle = isNotes
    ? 'Your notes'
    : isGroup
      ? conversation.name
      : conversation.name;

  const welcomeText = isNotes
    ? 'A private place for drafts, reminders, and links — not a server channel.'
    : isGroup
      ? `This is the beginning of ${conversation.name}.`
      : conversation.isRequest
        ? `${conversation.name} sent you a message request. Accept to keep the thread in your DMs.`
        : `This is the beginning of your direct message history with ${conversation.name}.`;

  const welcomeAvatar = isGroup ? (
    <GroupAvatarCollage faces={groupFaces(conversation)} size={64} />
  ) : (
    <PresenceAvatar
      name={conversation.name}
      email={conversation.email}
      size={64}
      status={isNotes ? 'ONLINE' : conversation.status}
      ringColor="var(--ch-surface, var(--bg-panel))"
      src={conversation.avatarSrc}
    />
  );

  const composerName = isNotes
    ? 'Notes'
    : isGroup
      ? conversation.name
      : (conversation.username ?? conversation.name);

  const inCall = !!call && call.phase !== 'vanishing';

  const peopleRail =
    peopleOpen && isGroup ? (
      <aside className="dm-people" aria-label="Group members">
        <div className="dm-people-head">
          <p className="dm-people-title">
            Members · {(conversation.members?.length ?? 0) + 1}
          </p>
          <div className="dm-people-head-actions">
            <button
              type="button"
              className="dm-icon-btn"
              aria-label="Group settings"
              title="Group settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings strokeWidth={2} />
            </button>
            <button
              type="button"
              className="dm-icon-btn"
              aria-label="Add people"
              title="Add people"
              onClick={() => setAddMembersOpen(true)}
            >
              <UserPlus strokeWidth={2} />
            </button>
          </div>
        </div>
        <div className="dm-people-overview">
          <GroupAvatarCollage
            faces={groupFaces(conversation)}
            size={72}
            gutterColor="var(--bg-members)"
          />
          <button
            type="button"
            className="dm-people-name"
            onClick={() => setSettingsOpen(true)}
          >
            {conversation.name}
          </button>
          <p className="dm-people-desc">
            {conversation.description ??
              `Group with ${(conversation.members ?? []).map((m) => m.name).join(', ')}`}
          </p>
        </div>
        <ul className="dm-people-list">
          <li>
            <button
              type="button"
              className="dm-people-row"
              onClick={(event) =>
                openProfileFromEvent(event, 'self', '@me', 'member-list')
              }
            >
              <PresenceAvatar
                name={selfMember.name}
                email={selfMember.email}
                size={40}
                status={selfMember.status}
                ringColor="var(--bg-members)"
                src={selfMember.avatarSrc}
              />
              <span className="dm-people-copy">
                <span className="dm-row-name">{selfMember.name}</span>
                <span className="dm-row-snippet">You</span>
              </span>
            </button>
          </li>
          {(conversation.members ?? []).map((member) => (
            <li key={member.id}>
              <button
                type="button"
                className="dm-people-row"
                onClick={(event) =>
                  openProfileFromEvent(event, member.id, '@me', 'member-list')
                }
              >
                <PresenceAvatar
                  name={member.name}
                  email={member.email}
                  size={40}
                  status={member.status}
                  ringColor="var(--bg-members)"
                  src={member.avatarSrc}
                />
                <span className="dm-people-copy">
                  <span className="dm-row-name">{member.name}</span>
                  <span className="dm-row-snippet">@{member.username}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    ) : null;

  return (
    <section
      className={[
        'dm-convo',
        call ? 'has-call' : '',
        call?.fullscreen ? 'is-call-fs' : '',
        sideOpen ? 'has-side' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`Conversation with ${conversation.name}`}
    >
      <div className="dm-convo-primary">
        <header className="dm-convo-top">
          <div className="dm-convo-identity">
            {isGroup ? (
              <GroupAvatarCollage faces={groupFaces(conversation)} size={40} />
            ) : (
              <span className="dm-convo-avatar">
                <PresenceAvatar
                  name={conversation.name}
                  email={conversation.email}
                  size={40}
                  status={isNotes ? 'ONLINE' : conversation.status}
                  ringColor="var(--bg-stage, var(--bg-panel))"
                  src={conversation.avatarSrc}
                />
              </span>
            )}
            <div className="dm-convo-copy">
              <h1 className="dm-convo-name">{conversation.name}</h1>
              <p className="dm-convo-sub">
                {!isGroup && !isNotes ? (
                  <StatusGlyph
                    status={conversation.status}
                    size={8}
                    ring={0}
                    ringColor="transparent"
                  />
                ) : null}
                {subtitle}
              </p>
            </div>
          </div>
          <div className="dm-convo-actions">
            {!isNotes && !conversation.isRequest ? (
              <button
                type="button"
                className={`dm-icon-btn ${inCall ? 'is-in-call' : ''}`}
                aria-label={
                  call?.phase === 'lobby'
                    ? 'Rejoin call'
                    : inCall
                      ? 'In a call'
                      : isGroup
                        ? 'Start group call'
                        : 'Start call'
                }
                title={
                  call?.phase === 'lobby'
                    ? 'Rejoin call'
                    : inCall
                      ? "You're in this call"
                      : isGroup
                        ? 'Start group call'
                        : 'Start call'
                }
                onClick={startCall}
              >
                <Phone strokeWidth={2} />
              </button>
            ) : null}
            <button
              type="button"
              className="dm-icon-btn"
              aria-label="Pinned messages"
            >
              <Pin strokeWidth={2} />
            </button>
            {isDm && !conversation.isRequest ? (
              <button
                type="button"
                className={`dm-icon-btn ${createGroupOpen ? 'is-active' : ''}`}
                aria-label="Create group DM"
                title="Create group DM"
                onClick={() => setCreateGroupOpen(true)}
              >
                <UserPlus strokeWidth={2} />
              </button>
            ) : null}
            {isDm ? (
              <button
                type="button"
                className={`dm-icon-btn ${peerOpen ? 'is-active' : ''}`}
                aria-label={peerOpen ? 'Hide profile' : 'Show profile'}
                aria-pressed={peerOpen}
                onClick={() => setPeerOpen((value) => !value)}
              >
                <UserRound strokeWidth={2} />
              </button>
            ) : null}
            {isGroup ? (
              <>
                <button
                  type="button"
                  className={`dm-icon-btn ${addMembersOpen ? 'is-active' : ''}`}
                  aria-label="Add people"
                  title="Add people"
                  onClick={() => setAddMembersOpen(true)}
                >
                  <UserPlus strokeWidth={2} />
                </button>
                <button
                  type="button"
                  className={`dm-icon-btn ${peopleOpen ? 'is-active' : ''}`}
                  aria-label={`Members (${(conversation.members?.length ?? 0) + 1})`}
                  aria-pressed={peopleOpen}
                  title="Members"
                  onClick={() => setPeopleOpen((value) => !value)}
                >
                  <Users strokeWidth={2} />
                </button>
              </>
            ) : null}
          </div>
        </header>

        {conversation.isRequest ? (
          <div className="dm-request-banner">
            <p className="dm-request-banner-copy">
              Message request from{' '}
              <strong>@{conversation.username ?? conversation.name}</strong>.
              Accept to keep chatting, or ignore to clear it.
            </p>
            <div className="dm-request-banner-actions">
              <button
                type="button"
                className="dm-btn dm-btn-primary"
                onClick={onAcceptRequest}
              >
                Accept
              </button>
              <button
                type="button"
                className="dm-btn dm-btn-ghost"
                onClick={onIgnoreRequest}
              >
                Ignore
              </button>
            </div>
          </div>
        ) : null}

        {call ? (
          <DmCallView
            session={call}
            onAccept={acceptCall}
            onDecline={declineCall}
            onLeave={leaveCall}
            onEnd={endCall}
            onRejoin={acceptCall}
            onToggleMute={() =>
              setCall((prev) => {
                if (!prev) return prev;
                if (prev.deafened) {
                  return { ...prev, muted: false, deafened: false };
                }
                return { ...prev, muted: !prev.muted };
              })
            }
            onToggleDeafen={() =>
              setCall((prev) => {
                if (!prev) return prev;
                const next = !prev.deafened;
                return {
                  ...prev,
                  deafened: next,
                  muted: next ? true : prev.muted,
                };
              })
            }
            onToggleFullscreen={() =>
              setCall((prev) =>
                prev ? { ...prev, fullscreen: !prev.fullscreen } : prev,
              )
            }
          />
        ) : null}

        <div className="dm-convo-main">
          <MessageList
            channelName={conversation.name}
            kind="text"
            messages={messages}
            serverId="@me"
            surface="dm"
            members={members}
            welcomeTitle={welcomeTitle}
            welcomeText={welcomeText}
            welcomeAvatar={welcomeAvatar}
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
            channelId={conversation.id}
            channelName={composerName}
            kind="text"
            mode={mode}
            messages={messages}
            members={members}
            channels={[]}
            dmMode
            typingEnabled={!isNotes}
            placeholder={
              isNotes
                ? 'Write a note'
                : conversation.isRequest
                  ? `Message ${conversation.username ?? conversation.name}`
                  : isGroup
                    ? `Message ${conversation.name}`
                    : undefined
            }
            onSend={onSend}
            onCancelMode={() => setMode(COMPOSE)}
          />
        </div>
      </div>

      {peerOpen && isDm ? (
        <DmPeerProfilePanel conversation={conversation} />
      ) : null}
      {peopleRail}

      {isDm && !conversation.isRequest ? (
        <GroupDMCreateModal
          open={createGroupOpen}
          preselectedIds={
            conversation.id.startsWith('dm-') && conversation.id !== 'dm-notes'
              ? [conversation.id.slice(3)]
              : []
          }
          title="Create group DM"
          subtitle="Add friends to chat together."
          confirmLabel="Create group"
          onClose={() => setCreateGroupOpen(false)}
          onSubmit={({ name, memberIds }) => {
            const created = createGroupConversation({ name, memberIds });
            setCreateGroupOpen(false);
            onOpenConversation?.(created.id);
          }}
        />
      ) : null}

      {isGroup ? (
        <>
          <GroupDMSettingsModal
            open={settingsOpen}
            conversation={conversation}
            onClose={() => setSettingsOpen(false)}
            onSave={({ name }) => {
              renameGroupConversation(conversation.id, name);
            }}
            onLeave={() => {
              leaveGroupConversation(conversation.id);
              onLeftConversation?.(conversation.id);
            }}
            onRemoveMember={(memberId) => {
              removeGroupMember(
                conversation.id,
                memberId,
                conversation.members ?? [],
              );
            }}
            onAddMembers={() => setAddMembersOpen(true)}
          />
          <GroupDMCreateModal
            open={addMembersOpen}
            lockedIds={(conversation.members ?? []).map((m) => m.id)}
            title="Add people"
            subtitle="Invite friends into this group."
            confirmLabel="Add members"
            onClose={() => setAddMembersOpen(false)}
            onSubmit={({ memberIds }) => {
              const locked = new Set(
                (conversation.members ?? []).map((m) => m.id),
              );
              const fresh = memberIds.filter((id) => !locked.has(id));
              addGroupMembers(
                conversation.id,
                fresh,
                conversation.members ?? [],
              );
            }}
          />
        </>
      ) : null}
    </section>
  );
}
