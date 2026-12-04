import { publicAsset } from '../media';
import type { ChatAttachment, ChatAttachmentKind } from './types';

export function attachmentUrl(file: string): string {
  return publicAsset(`attachments/${file}`);
}

export function att(
  id: string,
  file: string,
  kind: ChatAttachmentKind,
  extras: Partial<Omit<ChatAttachment, 'id' | 'url' | 'kind'>> = {},
): ChatAttachment {
  return {
    id,
    url: attachmentUrl(file),
    kind,
    filename: extras.filename ?? file,
    ...extras,
  };
}

export function kindFromFile(file: File): ChatAttachmentKind {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type === 'image/gif' || name.endsWith('.gif')) return 'gif';
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/.test(name)) {
    return 'video';
  }
  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/.test(name)) {
    return 'audio';
  }
  return 'document';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isLikelyGifUrl(url: string | undefined): boolean {
  if (!url) return false;
  if (/\.gif($|\?)/i.test(url) || /image\/gif/i.test(url)) return true;
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (/^media\d*\.tenor\.com$/i.test(host) || host === 'c.tenor.com') {
      return true;
    }
    if (
      /^static\d*\.klipy\.com$/i.test(host) &&
      /\.(gif|webp|mp4)($|\?)/i.test(url)
    ) {
      return true;
    }
    if (/^(media|i)\.giphy\.com$/i.test(host)) return true;
  } catch {
    /* ignore */
  }
  return false;
}

export function mediaAcceptAttribute(): string {
  return 'image/*,video/*,audio/*,.pdf,.txt,.md,.doc,.docx,.zip';
}
