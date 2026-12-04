import type { ChannelAttention } from './demoChannelAttention';

type ChannelAttentionMarksProps = {
  attention?: ChannelAttention;
  /** Voice / forum: only render mention tags, never the unread hint. */
  pingOnly?: boolean;
};

/**
 * Absolute-positioned attention chrome — no layout shift for unread.
 * Mention tags sit in the trailing gutter over the label end.
 */
export function ChannelAttentionMarks({
  attention,
  pingOnly = false,
}: ChannelAttentionMarksProps) {
  if (!attention) return null;

  const mentions = attention.mentions ?? 0;
  const showUnread = !pingOnly && !!attention.unread && mentions <= 0;
  const showPing = mentions > 0;

  if (!showUnread && !showPing) return null;

  return (
    <>
      {showUnread ? (
        <span className="sp-channel-unread-hint" aria-hidden="true" />
      ) : null}
      {showPing ? (
        <span className="sp-channel-ping" aria-label={`${mentions} mentions`}>
          {mentions > 99 ? '99+' : mentions}
        </span>
      ) : null}
    </>
  );
}

export function channelAttentionClass(
  attention: ChannelAttention | undefined,
  pingOnly = false,
): string {
  if (!attention) return '';
  const mentions = attention.mentions ?? 0;
  const unread = !pingOnly && !!attention.unread;
  if (mentions > 0) return 'has-ping';
  if (unread) return 'is-unread';
  return '';
}
