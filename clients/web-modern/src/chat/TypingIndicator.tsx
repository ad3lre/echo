import { UserAvatar } from '../avatars';
import type { ChatMember } from './types';
import { typingLabel } from './typingLabel';

const AVATAR_STACK = 3;
const AVATAR_SIZE = 22;

type TypingIndicatorProps = {
  typers: ChatMember[];
};

export function TypingIndicator({ typers }: TypingIndicatorProps) {
  if (typers.length === 0) return null;

  const label = typingLabel(typers);
  const faces = typers.slice(0, AVATAR_STACK);
  const overflow = typers.length - faces.length;

  return (
    <div
      className="ch-typing"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="ch-typing-avatars" aria-hidden>
        {faces.map((member, index) => (
          <span
            key={member.id}
            className="ch-typing-avatar"
            style={{ zIndex: faces.length - index }}
          >
            <UserAvatar
              name={member.name}
              email={member.email}
              size={AVATAR_SIZE}
              src={member.avatarSrc}
            />
          </span>
        ))}
        {overflow > 0 ? (
          <span
            className="ch-typing-avatar ch-typing-more"
            style={{ zIndex: 0 }}
          >
            +{overflow}
          </span>
        ) : null}
      </div>
      <span className="ch-typing-label">{label}</span>
      <span className="ch-typing-dots" aria-hidden>
        <span className="ch-typing-dot" />
        <span className="ch-typing-dot" />
        <span className="ch-typing-dot" />
      </span>
    </div>
  );
}
