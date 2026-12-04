import { ChannelHeader } from '../chat/ChannelHeader';
import { ForumHub } from './ForumHub';
import { ForumThread } from './ForumThread';
import './forum.css';

type ForumViewProps = {
  channelId: string;
  name: string;
  serverId: string;
  iconKey?: string;
  postId?: string;
  onOpenPost: (postId: string) => void;
  onBackToForum: () => void;
};

/**
 * Discord-style forum: full hub until a post is opened, then split view
 * with the post list on the left and the thread panel on the right.
 */
export function ForumView({
  channelId,
  name,
  serverId,
  iconKey,
  postId,
  onOpenPost,
  onBackToForum,
}: ForumViewProps) {
  const split = Boolean(postId);

  return (
    <section
      className={`forum${split ? ' is-split' : ''}`}
      aria-label={`${name} forum`}
    >
      {!split ? (
        <ChannelHeader
          name={name}
          kind="forum"
          topic="Posts and threads."
          iconKey={iconKey}
          memberCount={0}
          membersOpen={false}
          onToggleMembers={() => undefined}
        />
      ) : null}
      {split && postId ? (
        <ForumThread
          forumChannelId={channelId}
          forumName={name}
          postId={postId}
          serverId={serverId}
          onBack={onBackToForum}
          onOpenPost={onOpenPost}
        />
      ) : (
        <ForumHub
          forumChannelId={channelId}
          forumName={name}
          onOpenPost={onOpenPost}
        />
      )}
    </section>
  );
}
