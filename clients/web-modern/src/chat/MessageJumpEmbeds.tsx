import { CornerDownRight } from 'lucide-react';
import type { ChatJumpEmbed } from './types';

type MessageJumpEmbedsProps = {
  embeds: ChatJumpEmbed[];
  onJump: (targetMessageId: string) => void;
};

export function MessageJumpEmbeds({ embeds, onJump }: MessageJumpEmbedsProps) {
  if (!embeds.length) return null;

  return (
    <div className="ch-jump-embeds" aria-label="Jump links">
      {embeds.map((embed) => {
        const who = embed.authorName?.trim();
        const label = embed.label?.trim() || 'Jump to message';
        const preview = embed.preview?.trim();
        return (
          <button
            key={embed.id}
            type="button"
            className="ch-jump-chip"
            title={preview ? `${label}: ${preview}` : label}
            onClick={() => onJump(embed.targetMessageId)}
          >
            <CornerDownRight
              className="ch-jump-chip-icon"
              strokeWidth={2.25}
              aria-hidden
            />
            <span className="ch-jump-chip-copy">
              <span className="ch-jump-chip-label">
                {who ? (
                  <>
                    <span className="ch-jump-chip-key">Jump</span>
                    <span className="ch-jump-chip-who">@{who}</span>
                  </>
                ) : (
                  <span className="ch-jump-chip-key">{label}</span>
                )}
              </span>
              {preview ? (
                <span className="ch-jump-chip-preview">{preview}</span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
