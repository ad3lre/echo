import { UserAvatar } from '../avatars';
import { memberNameColor } from '../profile/demoProfiles';
import { plainMarkdown } from './markdown/parseMessageMarkdown';
import type { ChatMember, ChatMessage } from './types';

type MessageReplyPreviewProps = {
  source: ChatMessage;
  author: ChatMember;
  serverId?: string;
  onJump?: () => void;
};

function previewLabel(source: ChatMessage): string {
  const plain = plainMarkdown(source.text).trim();
  const kind = source.attachments?.[0]?.kind;
  const media =
    kind === 'image'
      ? 'Image'
      : kind === 'gif'
        ? 'GIF'
        : kind === 'video'
          ? 'Video'
          : kind === 'audio'
            ? 'Audio'
            : kind === 'document'
              ? 'File'
              : null;

  if (media && plain) return `${media} · ${plain}`;
  if (media) return media;
  if (plain) return plain;
  return 'Message';
}

function truncate(text: string, max = 72): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function MessageReplyPreview({
  source,
  author,
  serverId = 's1',
  onJump,
}: MessageReplyPreviewProps) {
  const excerpt = truncate(previewLabel(source));
  const nameColor = memberNameColor(serverId, author.id, author.role);

  return (
    <button
      type="button"
      className="ch-reply"
      onClick={onJump}
      title={`Jump to ${author.name}'s message`}
    >
      <span className="ch-reply-rail" aria-hidden="true" />
      <span className="ch-reply-avatar">
        <UserAvatar
          name={author.name}
          email={author.email}
          size={18}
          src={author.avatarSrc}
        />
      </span>
      <span className="ch-reply-bubble">
        <span
          className="ch-reply-name"
          style={nameColor ? { color: nameColor } : undefined}
        >
          @{author.name}
        </span>
        <span className="ch-reply-sep" aria-hidden="true">
          ·
        </span>
        <span className="ch-reply-excerpt">{excerpt}</span>
      </span>
    </button>
  );
}
