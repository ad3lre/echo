import {
  ArrowLeft,
  Lock,
  MessageSquare,
  Pin,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchChannelMessages,
  listForumPosts,
  patchChannelMessage,
  postChannelMessage,
} from '../api';
import { listChannelDirectory } from '../channel-icons';
import { ChatComposer } from '../chat/ChatComposer';
import type { ChannelSuggestion } from '../chat/composerAutocomplete';
import { membersForServer, memberByIdOrStub } from '../chat/demoChat';
import {
  allowDemoFallback,
  liveMembersForServer,
  liveMessageToChat,
} from '../live';
import { MessageAttachments } from '../chat/MessageAttachments';
import { MessageEmbeds } from '../chat/MessageEmbeds';
import { MessageList } from '../chat/MessageList';
import { MessageMarkdown } from '../chat/markdown/MessageMarkdown';
import { resolveMessageMedia } from '../chat/messageMedia';
import type { ChatMessage, ComposerMode } from '../chat/types';
import { SoftImage } from '../media';
import { UserAvatar } from '../avatars';
import { memberNameColor } from '../profile/demoProfiles';
import { useProfile } from '../profile/ProfileContext';
import { densityAvatars, useDensity } from '../theme';
import { toast } from '../toast';
import {
  appendForumPostMessage,
  forumPostAcceptsReplies,
  messagesForForumPost,
  postById,
  postsForForum,
  sortForumPosts,
  toggleForumPostPin,
} from './demoForum';
import type { ForumPost } from './types';

type ForumThreadProps = {
  forumChannelId: string;
  forumName: string;
  postId: string;
  serverId: string;
  onBack: () => void;
  onOpenPost: (postId: string) => void;
};

const COMPOSE: ComposerMode = { kind: 'compose' };

function relativeLabel(iso: string): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '';
  const hours = Math.round((Date.now() - then) / 3600000);
  if (hours < 48) return `${Math.max(1, hours)}h`;
  return `${Math.round(hours / 24)}d`;
}

export function ForumThread({
  forumChannelId,
  forumName,
  postId,
  serverId,
  onBack,
  onOpenPost,
}: ForumThreadProps) {
  const live = !allowDemoFallback();
  const [post, setPost] = useState<ForumPost | null>(() =>
    live ? null : (postById(postId) ?? null),
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    live ? [] : messagesForForumPost(postId),
  );
  const [mode, setMode] = useState<ComposerMode>(COMPOSE);
  const [asideTick, setAsideTick] = useState(0);
  const [liveAside, setLiveAside] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(live);
  const members = useMemo(
    () =>
      allowDemoFallback()
        ? membersForServer(serverId)
        : liveMembersForServer(serverId),
    [serverId],
  );
  const channelSuggestions = useMemo((): ChannelSuggestion[] => {
    return listChannelDirectory().map((entry) => ({
      id: entry.id,
      name: entry.name,
      type: entry.type,
      iconKey: entry.iconKey,
    }));
  }, [asideTick, serverId]);

  useEffect(() => {
    setMode(COMPOSE);
    if (!live) {
      setPost(postById(postId) ?? null);
      setMessages(messagesForForumPost(postId));
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void Promise.all([
      listForumPosts(forumChannelId),
      fetchChannelMessages(postId, { limit: 100 }),
    ])
      .then(([posts, rows]) => {
        if (cancelled) return;
        setLiveAside(posts);
        const hit =
          posts.find((row) => row.id === postId) ??
          ({
            id: postId,
            forumChannelId,
            title: forumName,
            preview: '',
            authorId: rows[0]?.authorId ?? 'unknown',
            createdAt: rows[0]?.createdAt ?? new Date().toISOString(),
            lastActivityAt:
              rows[rows.length - 1]?.createdAt ??
              rows[0]?.createdAt ??
              new Date().toISOString(),
            messageCount: rows.length,
          } satisfies ForumPost);
        setPost(hit);
        setMessages(rows.map(liveMessageToChat));
      })
      .catch(() => {
        if (cancelled) return;
        setPost(null);
        setMessages([]);
        setLiveAside([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [postId, forumChannelId, forumName, live, asideTick]);

  const asidePosts = useMemo(() => {
    void asideTick;
    if (live) return sortForumPosts(liveAside, 'latest_activity');
    return sortForumPosts(postsForForum(forumChannelId), 'latest_activity');
  }, [forumChannelId, asideTick, live, liveAside]);

  const original = messages[0] ?? null;
  const replies = messages.slice(1);
  const acceptsReplies = post ? forumPostAcceptsReplies(post) : false;
  const replyCount = Math.max(0, messages.length - 1);

  if (!post) {
    return (
      <div className="forum-empty" style={{ margin: 24 }}>
        <h3>{loading ? 'Loading post…' : 'Post not found'}</h3>
        <p>
          {loading
            ? 'Fetching thread messages.'
            : 'This post may have been removed.'}
        </p>
        {!loading ? (
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="forum-btn forum-btn-primary"
              onClick={onBack}
            >
              Back to forum
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="forum-split">
      <aside className="forum-aside" aria-label="Forum posts">
        <div className="forum-aside-head">
          <div>
            <p className="forum-aside-kicker">Forum</p>
            <h2 className="forum-aside-title">{forumName}</h2>
          </div>
          <div className="forum-aside-tools">
            <button
              type="button"
              className="forum-btn forum-btn-ghost"
              onClick={onBack}
            >
              <ArrowLeft
                strokeWidth={2}
                width={14}
                height={14}
                style={{ marginRight: 4, verticalAlign: '-2px' }}
              />
              All posts
            </button>
            <button
              type="button"
              className="forum-icon-btn"
              aria-label="Refresh posts"
              onClick={() => setAsideTick((value) => value + 1)}
            >
              <RefreshCw strokeWidth={2} />
            </button>
          </div>
        </div>
        <div className="forum-aside-list">
          {asidePosts.map((row) => (
            <AsideRow
              key={row.id}
              post={row}
              active={row.id === postId}
              onOpen={onOpenPost}
            />
          ))}
        </div>
      </aside>

      <div className="forum-thread" role="region" aria-label={post.title}>
        <div className="forum-thread-bar">
          <div className="forum-thread-bar-copy">
            <h2>{post.title}</h2>
            <div className="forum-badges" style={{ marginTop: 6 }}>
              {post.pinned ? (
                <span className="forum-badge is-pin">Pinned</span>
              ) : null}
              {post.locked ? (
                <span className="forum-badge is-lock">Locked</span>
              ) : null}
              {post.repliesAllowed === false ? (
                <span className="forum-badge is-noreply">No replies</span>
              ) : null}
              <span className="forum-badge">
                {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="forum-btn forum-btn-ghost"
            onClick={() => {
              if (live) {
                setPost((prev) =>
                  prev ? { ...prev, pinned: !prev.pinned } : prev,
                );
                return;
              }
              const next = toggleForumPostPin(post.id);
              if (next) setPost(next);
              setAsideTick((value) => value + 1);
            }}
          >
            {post.pinned ? 'Unpin' : 'Pin'}
          </button>
          <button
            type="button"
            className="forum-icon-btn forum-thread-close"
            aria-label="Close post"
            onClick={onBack}
          >
            <X strokeWidth={2} />
          </button>
        </div>

        <div className="forum-thread-chat">
          <div className="ch" style={{ height: '100%' }}>
            <div className="ch-body" style={{ gridTemplateColumns: '1fr' }}>
              <div className="ch-main">
                <div className="forum-thread-scroll">
                  {original ? (
                    <OriginalPost message={original} serverId={serverId} />
                  ) : null}

                  {acceptsReplies || replyCount > 0 ? (
                    <div className="forum-replies-head" role="presentation">
                      <span className="forum-replies-label">
                        {replyCount === 0
                          ? 'No replies yet'
                          : `${replyCount} ${replyCount === 1 ? 'Reply' : 'Replies'}`}
                      </span>
                    </div>
                  ) : null}

                  {replyCount > 0 ? (
                    <MessageList
                      channelName={post.title}
                      kind="text"
                      messages={replies}
                      serverId={serverId}
                      showWelcome={false}
                      autoScrollToEnd={false}
                      onReply={(messageId) =>
                        setMode({ kind: 'reply', messageId })
                      }
                      onEdit={(messageId) =>
                        setMode({ kind: 'edit', messageId })
                      }
                      onDelete={(messageId) =>
                        setMessages((list) =>
                          list.filter((row) => row.id !== messageId),
                        )
                      }
                      onToggleReaction={() => undefined}
                    />
                  ) : null}
                </div>

                {!acceptsReplies ? (
                  <div className="forum-noreply-banner" role="status">
                    <Lock strokeWidth={2} width={16} height={16} aria-hidden />
                    <div>
                      <strong>
                        {post.locked
                          ? 'This post is locked'
                          : 'Replies are turned off'}
                      </strong>
                      <p>
                        {post.locked
                          ? 'New messages are turned off for this thread.'
                          : 'This post doesn’t accept replies.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <ChatComposer
                    channelId={post.id}
                    channelName={post.title}
                    kind="text"
                    mode={mode}
                    messages={messages}
                    members={members}
                    channels={channelSuggestions}
                    serverId={serverId}
                    onCancelMode={() => setMode(COMPOSE)}
                    onSend={(text) => {
                      const media = resolveMessageMedia(text);
                      if (mode.kind === 'edit') {
                        const messageId = mode.messageId;
                        setMessages((list) =>
                          list.map((row) =>
                            row.id === messageId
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
                        if (live) {
                          void patchChannelMessage(
                            post.id,
                            messageId,
                            media.text,
                          ).catch(() =>
                            toast('Couldn’t edit message', 'error'),
                          );
                        }
                        return;
                      }
                      if (live) {
                        const postableAttachments = (
                          media.attachments ?? []
                        ).filter((row) => {
                          const url = row.url.trim().toLowerCase();
                          return (
                            url.startsWith('http://') ||
                            url.startsWith('https://')
                          );
                        });
                        const optimisticId = `${post.id}__local_${Date.now()}`;
                        const optimistic: ChatMessage = {
                          id: optimisticId,
                          authorId: 'self',
                          text: media.text,
                          timestamp: new Date().toISOString(),
                          time: 'Just now',
                          day: 'Today',
                          replyToId:
                            mode.kind === 'reply' ? mode.messageId : undefined,
                          ...(media.attachments?.length
                            ? { attachments: media.attachments }
                            : {}),
                          ...(media.embeds?.length
                            ? { embeds: media.embeds }
                            : {}),
                        };
                        setMessages((list) => [...list, optimistic]);
                        setMode(COMPOSE);
                        void postChannelMessage(
                          post.id,
                          media.text,
                          postableAttachments,
                        )
                          .then((created) => {
                            if (!created) return;
                            setMessages((list) =>
                              list.map((row) =>
                                row.id === optimisticId
                                  ? liveMessageToChat(created)
                                  : row,
                              ),
                            );
                            setAsideTick((value) => value + 1);
                          })
                          .catch(() => {
                            setMessages((list) =>
                              list.filter((row) => row.id !== optimisticId),
                            );
                            toast('Couldn’t send reply', 'error');
                          });
                        return;
                      }
                      const now = Date.now();
                      const message: ChatMessage = {
                        id: `${post.id}__local_${now}`,
                        authorId: 'self',
                        text: media.text,
                        timestamp: new Date(now).toISOString(),
                        time: 'Just now',
                        day: 'Today',
                        replyToId:
                          mode.kind === 'reply' ? mode.messageId : undefined,
                        ...(media.attachments?.length
                          ? { attachments: media.attachments }
                          : {}),
                        ...(media.embeds?.length
                          ? { embeds: media.embeds }
                          : {}),
                      };
                      appendForumPostMessage(post.id, message);
                      setMessages((list) => [...list, message]);
                      setPost(postById(post.id) ?? post);
                      setMode(COMPOSE);
                      setAsideTick((value) => value + 1);
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OriginalPost({
  message,
  serverId,
}: {
  message: ChatMessage;
  serverId: string;
}) {
  const { openProfileFromEvent } = useProfile();
  const msgAvatar = densityAvatars(useDensity()).msg;
  const author = memberByIdOrStub(message.authorId);

  return (
    <article className="forum-op" id={message.id} aria-label="Original post">
      <div className="forum-op-badge">Original post</div>
      <div className="forum-op-row">
        <button
          type="button"
          className="ch-msg-avatar ch-msg-avatar-btn"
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
        <div className="forum-op-body">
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
            {message.edited ? (
              <span className="ch-msg-edited">(edited)</span>
            ) : null}
          </div>
          {message.text.trim() ? (
            <div className="ch-msg-text-wrap">
              <MessageMarkdown text={message.text} className="ch-msg-text" />
            </div>
          ) : null}
          {message.embeds?.length ? (
            <MessageEmbeds embeds={message.embeds} />
          ) : null}
          {message.attachments?.length ? (
            <MessageAttachments attachments={message.attachments} />
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AsideRow({
  post,
  active,
  onOpen,
}: {
  post: ForumPost;
  active: boolean;
  onOpen: (postId: string) => void;
}) {
  const noReplies = post.repliesAllowed === false;
  return (
    <button
      type="button"
      className={`forum-aside-row ${active ? 'is-active' : ''}`}
      onClick={() => onOpen(post.id)}
    >
      <span className="forum-aside-thumb">
        {post.coverImageUrl ? (
          <SoftImage
            className="forum-aside-thumb-img"
            src={post.coverImageUrl}
            alt=""
            displaySize={96}
            missingFit="fill"
            missingCompact
            draggable={false}
          />
        ) : (
          <MessageSquare strokeWidth={2} />
        )}
      </span>
      <span className="forum-aside-copy">
        <span className="forum-aside-name">
          {post.pinned ? (
            <Pin
              strokeWidth={2.5}
              width={11}
              height={11}
              style={{ marginRight: 4, verticalAlign: '-1px' }}
              aria-hidden
            />
          ) : null}
          {post.title}
        </span>
        <span className="forum-aside-sub">
          {noReplies ? 'No replies · ' : ''}
          {post.locked ? 'Locked · ' : ''}
          {post.messageCount} · {relativeLabel(post.lastActivityAt)}
        </span>
      </span>
    </button>
  );
}
