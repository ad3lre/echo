import { echoFetch } from './http';

export type LiveMessage = {
  id: string;
  channelId: string;
  authorId: string;
  content: string;
  attachments?: Array<{
    id: string;
    url: string;
    kind: 'image' | 'gif' | 'video' | 'audio' | 'document';
    filename?: string;
    mimeType?: string;
    fileSize?: number;
    spoiler?: boolean;
    width?: number;
    height?: number;
  }>;
  createdAt?: string;
  authorName?: string;
  authorAvatarUrl?: string;
  bridgeSource?: string;
  bridgeFromDiscord?: boolean;
  authorIsDiscordShadow?: boolean;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function readString(rec: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'string') return value;
  }
  return '';
}

function inferAttachmentKind(a: {
  mimeType?: string;
  filename?: string;
}): 'image' | 'gif' | 'video' | 'audio' | 'document' {
  const mime = (a.mimeType ?? '').toLowerCase();
  const name = (a.filename ?? '').toLowerCase();
  if (mime === 'application/pdf' || name.endsWith('.pdf')) return 'document';
  if (
    mime === 'application/msword' ||
    mime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    name.endsWith('.doc') ||
    name.endsWith('.docx')
  ) {
    return 'document';
  }
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime === 'image/gif' || name.endsWith('.gif')) return 'gif';
  return 'image';
}

function readNumber(
  rec: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = rec[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function normalizeAttachments(raw: unknown): LiveMessage['attachments'] {
  if (!Array.isArray(raw)) return undefined;
  const out: NonNullable<LiveMessage['attachments']> = [];
  for (const row of raw) {
    const rec = asRecord(row);
    const url = readString(rec, 'url');
    if (!url) continue;
    const filename = readString(rec, 'filename') || undefined;
    const mimeType = readString(rec, 'mimeType', 'mime_type') || undefined;
    const kindRaw = readString(rec, 'kind').toLowerCase();
    const kind =
      kindRaw === 'image' ||
      kindRaw === 'gif' ||
      kindRaw === 'video' ||
      kindRaw === 'audio' ||
      kindRaw === 'document'
        ? kindRaw
        : inferAttachmentKind({ mimeType, filename });
    const fileSize = readNumber(rec, 'fileSize', 'file_size');
    const width = readNumber(rec, 'width');
    const height = readNumber(rec, 'height');
    out.push({
      id:
        readString(rec, 'id') ||
        `att-${url}-${out.length}`.replace(/\s+/g, '-').slice(0, 160),
      url,
      kind,
      filename,
      mimeType,
      ...(typeof fileSize === 'number' && fileSize >= 0 ? { fileSize } : {}),
      ...(rec.spoiler === true ? { spoiler: true } : {}),
      ...(typeof width === 'number' && width > 0 ? { width } : {}),
      ...(typeof height === 'number' && height > 0 ? { height } : {}),
    });
  }
  return out.length ? out : undefined;
}

function normalizeMessage(raw: unknown, channelId: string): LiveMessage | null {
  const rec = asRecord(raw);
  const id = readString(rec, 'id');
  if (!id) return null;
  const author = asRecord(rec.author ?? rec.user);
  const bridgeSource =
    readString(rec, 'bridgeSource', 'bridge_source') || undefined;
  return {
    id,
    channelId: readString(rec, 'channelId', 'channel_id') || channelId,
    authorId:
      readString(rec, 'authorId', 'author_id', 'userId', 'user_id') ||
      readString(author, 'id'),
    content: readString(
      rec,
      'content',
      'contentText',
      'content_text',
      'searchIndexText',
      'body',
      'text',
    ),
    attachments: normalizeAttachments(rec.attachments),
    createdAt:
      readString(rec, 'timestamp', 'createdAt', 'created_at') || undefined,
    authorName:
      readString(
        rec,
        'authorDisplayName',
        'author_display_name',
        'authorName',
      ) ||
      readString(author, 'displayName', 'display_name', 'username', 'name') ||
      undefined,
    authorAvatarUrl:
      readString(
        rec,
        'authorAvatar',
        'author_avatar',
        'authorAvatarUrl',
        'authorPfp',
        'author_pfp',
      ) ||
      readString(author, 'avatarUrl', 'avatar_url', 'pfp', 'imageUrl') ||
      undefined,
    bridgeSource,
    bridgeFromDiscord:
      rec.bridgeFromDiscord === true ||
      bridgeSource === 'discord_inbound' ||
      bridgeSource === 'discord_import',
    authorIsDiscordShadow:
      rec.authorIsDiscordShadow === true ||
      author.isDiscordShadow === true ||
      author.is_discord_shadow === true,
  };
}

export async function fetchChannelMessages(
  channelId: string,
  opts: { limit?: number; before?: string } | number = 100,
): Promise<LiveMessage[]> {
  const limit = typeof opts === 'number' ? opts : (opts.limit ?? 100);
  const before = typeof opts === 'number' ? undefined : opts.before;
  const params = new URLSearchParams();
  params.set('limit', String(Math.min(100, Math.max(1, limit))));
  if (before) params.set('before', before);
  const raw = asRecord(
    await echoFetch(
      `/channels/${encodeURIComponent(channelId)}/messages?${params}`,
    ),
  );
  const list = Array.isArray(raw.messages)
    ? raw.messages
    : Array.isArray(raw)
      ? raw
      : [];
  return list
    .map((row) => normalizeMessage(row, channelId))
    .filter((row): row is LiveMessage => Boolean(row));
}

export async function postChannelMessage(
  channelId: string,
  content: string,
  attachments?: NonNullable<LiveMessage['attachments']>,
): Promise<LiveMessage | null> {
  const raw = asRecord(
    await echoFetch(`/channels/${encodeURIComponent(channelId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        content,
        ...(attachments?.length ? { attachments } : {}),
      }),
    }),
  );
  return normalizeMessage(raw.message ?? raw, channelId);
}

export type MessageReaction = {
  emoji: string;
  count: number;
  userIds: string[];
};

export async function patchChannelMessage(
  channelId: string,
  messageId: string,
  content: string,
): Promise<void> {
  await echoFetch(
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    },
  );
}

export async function deleteChannelMessage(
  channelId: string,
  messageId: string,
): Promise<void> {
  await echoFetch(
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    { method: 'DELETE' },
  );
}

export async function putMessageReaction(
  channelId: string,
  messageId: string,
  emoji: string,
): Promise<MessageReaction[]> {
  const raw = asRecord(
    await echoFetch(
      `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/reactions`,
      {
        method: 'PUT',
        body: JSON.stringify({ emoji }),
      },
    ),
  );
  return normalizeReactions(raw.reactions);
}

export async function deleteMessageReaction(
  channelId: string,
  messageId: string,
  emoji: string,
): Promise<MessageReaction[]> {
  const raw = asRecord(
    await echoFetch(
      `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/reactions`,
      {
        method: 'DELETE',
        body: JSON.stringify({ emoji }),
      },
    ),
  );
  return normalizeReactions(raw.reactions);
}

function normalizeReactions(raw: unknown): MessageReaction[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      const rec = asRecord(row);
      const emoji = readString(rec, 'emoji');
      if (!emoji) return null;
      const userIds = Array.isArray(rec.userIds)
        ? rec.userIds.filter((id): id is string => typeof id === 'string')
        : [];
      const count =
        typeof rec.count === 'number' && Number.isFinite(rec.count)
          ? rec.count
          : userIds.length;
      return { emoji, count, userIds };
    })
    .filter((row): row is MessageReaction => Boolean(row));
}
