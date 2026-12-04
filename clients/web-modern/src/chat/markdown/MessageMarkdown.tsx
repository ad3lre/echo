import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  getMarkdownKatexReadyVersion,
  subscribeMarkdownKatexReady,
} from './markdownKatex';
import {
  messageMarkdownMathPending,
  parseMessageMarkdown,
} from './parseMessageMarkdown';
import { useServerCustomEmoji } from '../emoji/customEmoji';

type MessageMarkdownProps = {
  text: string;
  className?: string;
  serverId?: string;
};

function revealSpoiler(node: Element) {
  node.classList.add('spoiler--revealed');
  node.setAttribute('aria-expanded', 'true');
}

/** Renders Echo-parity message markdown (GFM + Discord + KaTeX/LaTeX). */
export function MessageMarkdown({
  text,
  className,
  serverId,
}: MessageMarkdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const customEmoji = useServerCustomEmoji(serverId);
  const katexVersion = useSyncExternalStore(
    subscribeMarkdownKatexReady,
    getMarkdownKatexReadyVersion,
    () => 0,
  );
  const html = useMemo(() => {
    void katexVersion;
    return parseMessageMarkdown(text, {
      customEmojiImageById: customEmoji.imageById,
    });
  }, [text, katexVersion, customEmoji.imageById]);
  const pending = useMemo(
    () => messageMarkdownMathPending(text) && katexVersion === 0,
    [text, katexVersion],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest('.spoiler');
      if (!target || !root.contains(target)) return;
      if (target.classList.contains('spoiler--revealed')) return;
      event.preventDefault();
      revealSpoiler(target);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = (event.target as HTMLElement | null)?.closest('.spoiler');
      if (!target || !root.contains(target)) return;
      if (target.classList.contains('spoiler--revealed')) return;
      event.preventDefault();
      revealSpoiler(target);
    };

    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeyDown);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeyDown);
    };
  }, [html]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-math-pending={pending ? 'true' : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
