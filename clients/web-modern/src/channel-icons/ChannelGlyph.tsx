import { Hash, Mic } from 'lucide-react';
import { getTwemojiSrc } from '../chat/emoji/twemoji';
import {
  channelIconKeyUsesSvgInvertFilter,
  getChannelIconVisual,
  isDefaultTextChannelIconKey,
  type ChannelIconInput,
} from './channelIcons';

type ChannelGlyphProps = {
  channel: ChannelIconInput;
  className?: string;
  size?: number;
  /** Force invert for SVG (defaults from iconKey / kind). */
  invert?: boolean;
};

/** Visual stand-in for # / speaker — Echo iconKey emoji or SVG. */
export function ChannelGlyph({
  channel,
  className,
  size = 16,
  invert,
}: ChannelGlyphProps) {
  const classes = ['ch-glyph', className].filter(Boolean).join(' ');
  const key = typeof channel.iconKey === 'string' ? channel.iconKey.trim() : '';

  /* Shell defaults: Lucide # / mic — forum uses its own SVG default. */
  if (channel.type === 'voice' && !key) {
    return (
      <Mic
        className={`${classes} is-lucide`}
        size={size}
        strokeWidth={2}
        aria-hidden
      />
    );
  }
  if (
    (channel.type === 'text' || !channel.type) &&
    isDefaultTextChannelIconKey(key)
  ) {
    return (
      <Hash
        className={`${classes} is-lucide`}
        size={size}
        strokeWidth={2}
        aria-hidden
      />
    );
  }

  const visual = getChannelIconVisual(channel);

  if (visual.kind === 'emoji') {
    const src = getTwemojiSrc(visual.emoji);
    if (src) {
      return (
        <img
          className={classes}
          src={src}
          alt=""
          draggable={false}
          width={size}
          height={size}
          style={{ width: size, height: size }}
        />
      );
    }
    return (
      <span className={`${classes} is-emoji`} style={{ fontSize: size * 0.9 }}>
        {visual.emoji}
      </span>
    );
  }

  const shouldInvert =
    invert ??
    (visual.kind === 'svg' &&
      channelIconKeyUsesSvgInvertFilter(channel.iconKey || ''));

  /* Empty iconKey defaults are also SVG — invert those too in dark. */
  const invertDefault =
    shouldInvert ||
    (visual.kind === 'svg' && !(channel.iconKey && channel.iconKey.trim()));

  return (
    <img
      className={`${classes}${invertDefault ? ' is-invert' : ''}`}
      src={visual.url}
      alt=""
      draggable={false}
      width={size}
      height={size}
      style={{ width: size, height: size }}
    />
  );
}
