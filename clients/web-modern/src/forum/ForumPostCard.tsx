import { Lock, MessageSquare, Pin } from 'lucide-react';
import { SoftImage } from '../media';
import type { ForumPost } from './types';

type ForumPostCardProps = {
  post: ForumPost;
  mode: 'grid' | 'list';
  onOpen: (postId: string) => void;
  active?: boolean;
};

function relativeLabel(iso: string): string {
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return '';
  const delta = Date.now() - then;
  const mins = Math.round(delta / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function ForumPostCard({
  post,
  mode,
  onOpen,
  active = false,
}: ForumPostCardProps) {
  const hasCover = Boolean(post.coverImageUrl);
  const noReplies = post.repliesAllowed === false;
  const replyLabel =
    post.messageCount <= 1
      ? 'No replies'
      : `${post.messageCount - 1} ${post.messageCount - 1 === 1 ? 'reply' : 'replies'}`;

  return (
    <button
      type="button"
      className={[
        'forum-card',
        mode === 'list' ? 'is-list' : '',
        hasCover ? '' : 'is-plain',
        active ? 'is-active' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-current={active ? 'true' : undefined}
      onClick={() => onOpen(post.id)}
    >
      <div
        className={`forum-card-cover${hasCover ? '' : ' is-placeholder'}`}
        aria-hidden={!hasCover}
      >
        {hasCover ? (
          <>
            <SoftImage
              className="forum-card-cover-img"
              src={post.coverImageUrl!}
              alt=""
              displaySize={640}
              missingFit="fill"
              missingCompact
              draggable={false}
            />
            <span className="forum-card-cover-wash" aria-hidden />
          </>
        ) : (
          <span className="forum-card-cover-placeholder">
            <MessageSquare strokeWidth={2} width={22} height={22} />
          </span>
        )}
      </div>

      <div className="forum-card-body">
        <div className="forum-card-title-row">
          <h3 className="forum-card-title">{post.title}</h3>
          <span className="forum-badges">
            {post.pinned ? (
              <span className="forum-badge is-pin">
                <Pin
                  strokeWidth={2.5}
                  width={10}
                  height={10}
                  style={{ display: 'inline', verticalAlign: '-1px' }}
                />{' '}
                Pin
              </span>
            ) : null}
            {post.locked ? (
              <span className="forum-badge is-lock">Locked</span>
            ) : null}
            {noReplies ? (
              <span className="forum-badge is-noreply">
                <Lock
                  strokeWidth={2.5}
                  width={10}
                  height={10}
                  style={{ display: 'inline', verticalAlign: '-1px' }}
                />{' '}
                No replies
              </span>
            ) : null}
            {post.archived ? (
              <span className="forum-badge is-archive">Archived</span>
            ) : null}
          </span>
        </div>
        <p className="forum-card-preview">{post.preview}</p>
        {post.tags && post.tags.length > 0 ? (
          <div className="forum-card-tags" aria-label="Tags">
            {post.tags.slice(0, 3).map((name) => (
              <span key={name} className="forum-card-tag">
                {name}
              </span>
            ))}
          </div>
        ) : null}
        <div className="forum-card-meta">
          <span>
            <MessageSquare strokeWidth={2} /> {replyLabel}
          </span>
          <span>{relativeLabel(post.lastActivityAt)}</span>
        </div>
      </div>
    </button>
  );
}
