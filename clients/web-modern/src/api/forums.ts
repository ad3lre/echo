import { echoFetch } from './http';
import { resolveMediaUrl } from '../media';
import type { ForumPost } from '../forum/types';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function readString(rec: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function readNumber(rec: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return 0;
}

export async function listForumPosts(
  forumChannelId: string,
  opts?: { sort?: 'latest_activity' | 'creation_date'; limit?: number },
): Promise<ForumPost[]> {
  const qs = new URLSearchParams();
  if (opts?.sort) qs.set('sort', opts.sort);
  if (typeof opts?.limit === 'number') qs.set('limit', String(opts.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const raw = await echoFetch(
    `/channels/${encodeURIComponent(forumChannelId)}/forum/posts${suffix}`,
  );
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(asRecord(raw).posts)
      ? (asRecord(raw).posts as unknown[])
      : [];
  const out: ForumPost[] = [];
  for (const row of list) {
    const rec = asRecord(row);
    const id = readString(rec, 'id', 'channelId');
    if (!id) continue;
    const tags = Array.isArray(rec.tagIds)
      ? rec.tagIds.filter((t): t is string => typeof t === 'string')
      : Array.isArray(rec.tags)
        ? rec.tags.filter((t): t is string => typeof t === 'string')
        : [];
    out.push({
      id,
      forumChannelId:
        readString(rec, 'forumChannelId', 'forum_channel_id') || forumChannelId,
      title: readString(rec, 'title', 'name') || 'Post',
      preview:
        readString(rec, 'lastMessagePreview', 'preview', 'content') || '',
      authorId: readString(rec, 'createdByUserId', 'authorId') || 'unknown',
      createdAt: readString(rec, 'createdAt') || new Date().toISOString(),
      lastActivityAt:
        readString(rec, 'lastActivityAt', 'updatedAt') ||
        readString(rec, 'createdAt') ||
        new Date().toISOString(),
      messageCount: readNumber(rec, 'messageCount', 'message_count'),
      pinned: Boolean(rec.pinned),
      locked: Boolean(rec.locked),
      archived: Boolean(rec.archivedAt || rec.archived),
      tags,
      coverImageUrl:
        resolveMediaUrl(readString(rec, 'coverImageUrl', 'cover_image_url')) ||
        undefined,
    });
  }
  return out;
}

export async function createForumPost(
  forumChannelId: string,
  content: string,
): Promise<{ channelId: string; messageId?: string }> {
  const raw = asRecord(
    await echoFetch(
      `/channels/${encodeURIComponent(forumChannelId)}/forum/posts`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      },
    ),
  );
  return {
    channelId: readString(raw, 'channelId', 'id'),
    messageId: readString(raw, 'messageId') || undefined,
  };
}
