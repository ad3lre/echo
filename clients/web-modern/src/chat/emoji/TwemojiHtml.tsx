import { useMemo } from 'react';
import { parseSingleEmoji, parseTextWithTwemoji } from './twemoji';
import { customEmojiImgHtml, parseCustomEmojiToken } from './customEmoji';

type TwemojiHtmlProps = {
  emoji?: string;
  text?: string;
  className?: string;
};

/** Renders a single emoji or text run as Twemoji HTML. */
export function TwemojiHtml({ emoji, text, className }: TwemojiHtmlProps) {
  const html = useMemo(() => {
    if (emoji) {
      const custom = parseCustomEmojiToken(emoji);
      if (custom) return customEmojiImgHtml(custom);
      return parseSingleEmoji(emoji);
    }
    if (text) return parseTextWithTwemoji(text);
    return '';
  }, [emoji, text]);

  return (
    <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}
