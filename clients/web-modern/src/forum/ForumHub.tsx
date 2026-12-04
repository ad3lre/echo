import {
  Archive,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createForumPost as createForumPostApi, listForumPosts } from '../api';
import { allowDemoFallback } from '../live';
import { toast } from '../toast';
import { createForumPost, postsForForum, sortForumPosts } from './demoForum';
import { ForumPostCard } from './ForumPostCard';
import type { ForumPost, ForumSort, ForumViewMode } from './types';

type ForumHubProps = {
  forumChannelId: string;
  forumName: string;
  onOpenPost: (postId: string) => void;
};

function tagsForPosts(posts: ForumPost[]): string[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name);
}

export function ForumHub({
  forumChannelId,
  forumName,
  onOpenPost,
}: ForumHubProps) {
  const [query, setQuery] = useState('');
  const [createMode, setCreateMode] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sort, setSort] = useState<ForumSort>('latest_activity');
  const [mode, setMode] = useState<ForumViewMode>('grid');
  const [tag, setTag] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState(false);
  const [livePosts, setLivePosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);

  const loadLive = () => {
    if (allowDemoFallback()) return;
    setLoading(true);
    void listForumPosts(forumChannelId, { sort })
      .then((rows) => setLivePosts(rows))
      .catch(() => setLivePosts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLive();
  }, [forumChannelId, sort, tick]);

  const posts = useMemo(() => {
    void tick;
    if (!allowDemoFallback()) return sortForumPosts(livePosts, sort);
    return sortForumPosts(postsForForum(forumChannelId), sort);
  }, [forumChannelId, sort, tick, livePosts]);

  const tags = useMemo(() => tagsForPosts(posts), [posts]);
  const archivedCount = useMemo(
    () => posts.filter((post) => post.archived).length,
    [posts],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return posts.filter((post) => {
      const isArchived = post.archived === true;
      if (showArchive ? !isArchived : isArchived) return false;
      if (tag && !(post.tags ?? []).includes(tag)) return false;
      if (!needle) return true;
      return (
        post.title.toLowerCase().includes(needle) ||
        post.preview.toLowerCase().includes(needle) ||
        (post.tags ?? []).some((name) => name.includes(needle))
      );
    });
  }, [posts, query, tag, showArchive]);

  const submit = () => {
    const cleanTitle = title.trim() || body.trim().slice(0, 48) || 'new-post';
    const cleanBody = body.trim();
    if (!cleanBody) return;
    if (!allowDemoFallback()) {
      void createForumPostApi(forumChannelId, `${cleanTitle}\n\n${cleanBody}`)
        .then((created) => {
          setCreateMode(false);
          setTitle('');
          setBody('');
          setShowArchive(false);
          setTick((value) => value + 1);
          if (created.channelId) onOpenPost(created.channelId);
          toast('Post created', 'success');
        })
        .catch(() => toast('Couldn’t create post', 'error'));
      return;
    }
    const post = createForumPost({
      forumChannelId,
      title: cleanTitle,
      body: cleanBody,
    });
    setCreateMode(false);
    setTitle('');
    setBody('');
    setShowArchive(false);
    setTick((value) => value + 1);
    onOpenPost(post.id);
  };

  const renderCards = () =>
    mode === 'grid' ? (
      <div className="forum-grid">
        {visible.map((post) => (
          <ForumPostCard
            key={post.id}
            post={post}
            mode="grid"
            onOpen={onOpenPost}
          />
        ))}
      </div>
    ) : (
      <div className="forum-list">
        {visible.map((post) => (
          <ForumPostCard
            key={post.id}
            post={post}
            mode="list"
            onOpen={onOpenPost}
          />
        ))}
      </div>
    );

  return (
    <div className="forum-hub">
      <header className="forum-hub-head">
        <div>
          <p className="forum-kicker">Forum</p>
          <h1 className="forum-title">{forumName}</h1>
        </div>
        <div className="forum-hub-tools">
          <button
            type="button"
            className="forum-btn forum-btn-ghost"
            onClick={() => setTick((n) => n + 1)}
            aria-label="Refresh"
          >
            <RefreshCw strokeWidth={2} width={16} height={16} />
          </button>
          <button
            type="button"
            className="forum-btn forum-btn-primary"
            onClick={() => setCreateMode(true)}
          >
            <Plus strokeWidth={2} width={16} height={16} />
            New post
          </button>
        </div>
      </header>

      <div className="forum-hub-filters">
        <label className="forum-search">
          <Search strokeWidth={2} width={16} height={16} aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search posts…"
          />
        </label>
        <div className="forum-sort" role="group" aria-label="Sort">
          {(
            [
              ['latest_activity', 'Activity'],
              ['creation_date', 'Newest'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`forum-chip${sort === value ? ' is-active' : ''}`}
              onClick={() => setSort(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="forum-view-toggle" role="group" aria-label="Layout">
          <button
            type="button"
            className={`forum-chip${mode === 'grid' ? ' is-active' : ''}`}
            onClick={() => setMode('grid')}
          >
            <LayoutGrid strokeWidth={2} width={14} height={14} />
          </button>
          <button
            type="button"
            className={`forum-chip${mode === 'list' ? ' is-active' : ''}`}
            onClick={() => setMode('list')}
          >
            <List strokeWidth={2} width={14} height={14} />
          </button>
        </div>
        {archivedCount > 0 ? (
          <button
            type="button"
            className={`forum-chip${showArchive ? ' is-active' : ''}`}
            onClick={() => setShowArchive((v) => !v)}
          >
            <Archive strokeWidth={2} width={14} height={14} />
            Archive ({archivedCount})
          </button>
        ) : null}
      </div>

      {tags.length > 0 ? (
        <div className="forum-tags" role="group" aria-label="Tags">
          <button
            type="button"
            className={`forum-chip${tag == null ? ' is-active' : ''}`}
            onClick={() => setTag(null)}
          >
            All
          </button>
          {tags.map((name) => (
            <button
              key={name}
              type="button"
              className={`forum-chip${tag === name ? ' is-active' : ''}`}
              onClick={() => setTag((cur) => (cur === name ? null : name))}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}

      {createMode ? (
        <div className="forum-compose">
          <div className="forum-compose-head">
            <h2>New post</h2>
            <button
              type="button"
              className="forum-btn forum-btn-ghost"
              onClick={() => setCreateMode(false)}
            >
              <X strokeWidth={2} width={16} height={16} />
            </button>
          </div>
          <input
            className="forum-compose-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Title"
          />
          <textarea
            className="forum-compose-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write something…"
            rows={5}
          />
          <button
            type="button"
            className="forum-btn forum-btn-primary"
            onClick={submit}
            disabled={!body.trim()}
          >
            Post
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="forum-empty">Loading posts…</p>
      ) : visible.length > 0 ? (
        renderCards()
      ) : (
        <p className="forum-empty">
          {query.trim() || tag
            ? 'Nothing matched.'
            : 'No posts yet — start the first thread.'}
        </p>
      )}
    </div>
  );
}
