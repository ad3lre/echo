import type { LiveMessage } from '../api';
import type { ChatMember, ChatMessage } from '../chat/types';
import { resolveMediaUrl } from '../media';

function dayLabel(iso?: string): string {
  if (!iso) return 'Today';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Today';
  const today = new Date();
  const startToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const startMsg = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diffDays = Math.round(
    (startToday.getTime() - startMsg.getTime()) / 86_400_000,
  );
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function timeLabel(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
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

function normalizeAttachments(raw: unknown): LiveMessage['attachments'] {
  if (!Array.isArray(raw)) return undefined;
  const out: NonNullable<LiveMessage['attachments']> = [];
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue;
    const rec = row as Record<string, unknown>;
    const url = typeof rec.url === 'string' ? rec.url : '';
    if (!url) continue;
    const filename =
      typeof rec.filename === 'string' ? rec.filename : undefined;
    const mimeType =
      typeof rec.mimeType === 'string'
        ? rec.mimeType
        : typeof rec.mime_type === 'string'
          ? rec.mime_type
          : undefined;
    const kindRaw = typeof rec.kind === 'string' ? rec.kind.toLowerCase() : '';
    const kind =
      kindRaw === 'image' ||
      kindRaw === 'gif' ||
      kindRaw === 'video' ||
      kindRaw === 'audio' ||
      kindRaw === 'document'
        ? kindRaw
        : inferAttachmentKind({ mimeType, filename });
    out.push({
      id:
        (typeof rec.id === 'string' && rec.id) ||
        `att-${url}-${out.length}`.replace(/\s+/g, '-').slice(0, 160),
      url,
      kind,
      filename,
      mimeType,
      ...(rec.spoiler === true ? { spoiler: true } : {}),
      ...(typeof rec.fileSize === 'number' && Number.isFinite(rec.fileSize)
        ? { fileSize: rec.fileSize }
        : typeof rec.file_size === 'number' && Number.isFinite(rec.file_size)
          ? { fileSize: rec.file_size }
          : {}),
      ...(typeof rec.width === 'number' && Number.isFinite(rec.width)
        ? { width: rec.width }
        : {}),
      ...(typeof rec.height === 'number' && Number.isFinite(rec.height)
        ? { height: rec.height }
        : {}),
    });
  }
  return out.length ? out : undefined;
}

export function liveMessageToChat(message: LiveMessage): ChatMessage {
  return {
    id: message.id,
    authorId: message.authorId || 'unknown',
    text: message.content ?? '',
    timestamp: message.createdAt,
    time: timeLabel(message.createdAt),
    day: dayLabel(message.createdAt),
    attachments: message.attachments,
    discordSynced: Boolean(
      message.bridgeFromDiscord ||
      message.bridgeSource === 'discord_inbound' ||
      message.bridgeSource === 'discord_import',
    ),
    authorIsDiscordShadow: Boolean(message.authorIsDiscordShadow),
  };
}

export function ensureLiveMember(
  members: ChatMember[],
  message: LiveMessage,
): ChatMember[] {
  if (!message.authorId) return members;
  const avatarSrc = resolveMediaUrl(message.authorAvatarUrl);
  const index = members.findIndex((row) => row.id === message.authorId);
  if (index >= 0) {
    const current = members[index]!;
    const nextName = message.authorName?.trim();
    const needsName =
      Boolean(nextName) &&
      (current.name === current.id || current.name === current.email);
    const needsAvatar = Boolean(avatarSrc) && !current.avatarSrc;
    if (!needsName && !needsAvatar) return members;
    const next = [...members];
    next[index] = {
      ...current,
      name: needsName && nextName ? nextName : current.name,
      email: needsName && nextName ? nextName : current.email,
      avatarSrc: needsAvatar ? avatarSrc : current.avatarSrc,
      isDiscordShadow:
        current.isDiscordShadow || Boolean(message.authorIsDiscordShadow),
    };
    return next;
  }
  return [
    ...members,
    {
      id: message.authorId,
      name: message.authorName || message.authorId,
      email: message.authorName || message.authorId,
      status: 'OFFLINE',
      avatarSrc,
      isDiscordShadow: Boolean(message.authorIsDiscordShadow),
    },
  ];
}

export function parseSocketMessage(payload: unknown): LiveMessage | null {
  if (!payload || typeof payload !== 'object') return null;
  const rec = payload as Record<string, unknown>;
  const id = typeof rec.id === 'string' ? rec.id : '';
  if (!id) return null;
  const author =
    rec.author && typeof rec.author === 'object'
      ? (rec.author as Record<string, unknown>)
      : {};
  const channelId =
    (typeof rec.channelId === 'string' && rec.channelId) ||
    (typeof rec.channel_id === 'string' && rec.channel_id) ||
    '';
  if (!channelId) return null;
  return {
    id,
    channelId,
    authorId:
      (typeof rec.authorId === 'string' && rec.authorId) ||
      (typeof rec.author_id === 'string' && rec.author_id) ||
      (typeof author.id === 'string' && author.id) ||
      '',
    content:
      (typeof rec.content === 'string' && rec.content) ||
      (typeof rec.contentText === 'string' && rec.contentText) ||
      (typeof rec.body === 'string' && rec.body) ||
      '',
    attachments: normalizeAttachments(rec.attachments),
    createdAt:
      (typeof rec.timestamp === 'string' && rec.timestamp) ||
      (typeof rec.createdAt === 'string' && rec.createdAt) ||
      (typeof rec.created_at === 'string' && rec.created_at) ||
      undefined,
    authorName:
      (typeof rec.authorDisplayName === 'string' && rec.authorDisplayName) ||
      (typeof author.displayName === 'string' && author.displayName) ||
      (typeof author.username === 'string' && author.username) ||
      undefined,
    authorAvatarUrl:
      (typeof rec.authorAvatar === 'string' && rec.authorAvatar) ||
      (typeof rec.author_avatar === 'string' && rec.author_avatar) ||
      (typeof rec.authorAvatarUrl === 'string' && rec.authorAvatarUrl) ||
      (typeof author.avatarUrl === 'string' && author.avatarUrl) ||
      (typeof author.pfp === 'string' && author.pfp) ||
      undefined,
  };
}
