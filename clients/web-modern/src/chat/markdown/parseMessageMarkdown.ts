/**
 * Echo-parity message markdown: GFM (marked) + Discord underline/spoilers + ==highlight== + KaTeX/LaTeX.
 */
import DOMPurify from 'dompurify';
import { Marked } from 'marked';
import {
  escapeHtml,
  parseDiscordEmbedMarkdownToHtml,
  preprocessDiscordUnderlinesForMarkdown,
  protectDiscordInlineRegions,
  restoreSlots,
} from './discordEmbedMarkdown';
import { applyTwemojiToHtmlString } from '../emoji/twemoji';
import { applyCustomEmojiToHtmlString } from '../emoji/customEmoji';
import {
  applyMessageExternalLinkBioPresentation,
  ensureExternalLinkTargets,
} from './externalLinks';
import { preprocessLatexTextCompat } from './latexTextCompat';
import {
  ensureMarkdownKatexLoaded,
  isMarkdownKatexReady,
  renderMarkdownKatexSafeHtml,
} from './markdownKatex';
import {
  extractMarkdownMathRegions,
  hasMarkdownMathRegions,
  injectRenderedMathRegions,
} from './markdownMathRegions';
import { decorateMentionsInHtml } from './mentions';

const marked = new Marked().setOptions({ gfm: true, breaks: true });

const SPOILER_MARK = /\uFFF0(\d+)\uFFF1/g;

const ALLOWED_TAGS = [
  'a',
  'blockquote',
  'br',
  'code',
  'del',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'img',
  'input',
  'li',
  'mark',
  'ol',
  'p',
  'pre',
  's',
  'span',
  'strong',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'u',
  'ul',
  'div',
  'small',
  'sup',
];

const ALLOWED_ATTR = [
  'href',
  'title',
  'target',
  'rel',
  'class',
  'src',
  'alt',
  'type',
  'checked',
  'disabled',
  'start',
  'colspan',
  'rowspan',
  'align',
  'role',
  'tabindex',
  'aria-label',
  'aria-expanded',
  'draggable',
  'loading',
  'decoding',
  'width',
  'height',
  'data-echo-unicode-emoji',
];

/** Cheap gate so plain messages skip the full markdown lexer. */
export function mightHaveMarkdownSyntax(text: string): boolean {
  return /[#>*`~=$[\]|]|!\[|\\\(|\\\[|\\begin\{|\*\*|__|~~|\|\||==|(^|\n)(#{1,6}\s|>\s|[-*+]\s|\d+\.\s|```|~~~)/m.test(
    text,
  );
}

function needsMath(text: string): boolean {
  return hasMarkdownMathRegions(text);
}

/** URLs force the marked path so GFM autolink + favicon polish still run. */
function needsMarkedForLinks(text: string): boolean {
  return /https?:\/\//i.test(text);
}

function extractSpoilers(raw: string): { text: string; spoilers: string[] } {
  const spoilers: string[] = [];
  const protectedText = protectDiscordInlineRegions(raw, 'markdown');
  let s = protectedText.text.replace(
    /\|\|([\s\S]+?)\|\|/g,
    (_, inner: string) => {
      const i = spoilers.length;
      spoilers.push(inner);
      return `\uFFF0${i}\uFFF1`;
    },
  );
  s = restoreSlots(s, protectedText.slots);
  return { text: s, spoilers };
}

function preprocessHighlights(text: string): string {
  return text.replace(
    /==([^=\n]+?)==/g,
    (_, inner: string) =>
      `<mark class="ch-md-mark">${escapeHtml(inner)}</mark>`,
  );
}

function reinjectSpoilers(html: string, spoilers: string[]): string {
  if (spoilers.length === 0) return html;
  return html.replace(SPOILER_MARK, (_, idx: string) => {
    const i = Number(idx);
    const inner = spoilers[i];
    if (inner == null) return '';
    /* Inline Discord formats only — keep spoilers valid inside spans. */
    const innerHtml = sanitize(parseDiscordEmbedMarkdownToHtml(inner));
    return `<span class="spoiler" role="button" tabindex="0" aria-label="Spoiler">${innerHtml}</span>`;
  });
}

function sanitize(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  });
}

type ParseMessageMarkdownOpts = {
  customEmojiImageById?: ReadonlyMap<string, string>;
};

function parseMessageMarkdownInner(
  raw: string,
  opts?: ParseMessageMarkdownOpts,
): string {
  if (!raw) return '';

  const { text: withoutSpoilers, spoilers } = extractSpoilers(raw);
  let text = preprocessDiscordUnderlinesForMarkdown(withoutSpoilers);
  text = preprocessHighlights(text);

  const extractedMath = extractMarkdownMathRegions(text);
  if (extractedMath.regions.length > 0) {
    ensureMarkdownKatexLoaded();
  }

  const latexCompatText = preprocessLatexTextCompat(extractedMath.text);
  const renderedMath = extractedMath.regions.map((region) => ({
    token: region.token,
    html: renderMarkdownKatexSafeHtml(region.latex, region.displayMode),
  }));

  const parsed = marked.parse(latexCompatText, { async: false });
  let html = typeof parsed === 'string' ? parsed : '';
  html = reinjectSpoilers(html, spoilers);
  html = finishMessageHtml(html, opts);
  /* KaTeX HTML is reinjected after sanitize — trusted/safe-rendered output. */
  return injectRenderedMathRegions(html, renderedMath);
}

function finishMessageHtml(
  html: string,
  opts?: ParseMessageMarkdownOpts,
): string {
  let next = ensureExternalLinkTargets(html);
  next = sanitize(next);
  next = decorateMentionsInHtml(next);
  next = applyMessageExternalLinkBioPresentation(next);
  next = applyCustomEmojiToHtmlString(next, opts?.customEmojiImageById);
  next = applyTwemojiToHtmlString(next);
  return sanitize(next);
}

/** Parse Echo-style message markdown into a sanitized HTML fragment. */
export function parseMessageMarkdown(
  raw: string,
  opts?: ParseMessageMarkdownOpts,
): string {
  if (!raw) return '';
  if (
    !mightHaveMarkdownSyntax(raw) &&
    !needsMarkedForLinks(raw) &&
    !needsMath(raw)
  ) {
    return finishMessageHtml(
      `<p>${escapeHtml(raw).replace(/\n/g, '<br>')}</p>`,
      opts,
    );
  }
  return parseMessageMarkdownInner(raw, opts);
}

/** True when math slots are still placeholders waiting on the KaTeX chunk. */
export function messageMarkdownMathPending(raw: string): boolean {
  return needsMath(raw) && !isMarkdownKatexReady();
}

/** Strip markdown marks for reply/edit banners and notifications. */
export function plainMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]+`/g, ' ')
    .replace(/\$\$([\s\S]+?)\$\$/g, '$1')
    .replace(/\\\(([\s\S]+?)\\\)/g, '$1')
    .replace(/\\\[([\s\S]+?)\\\]/g, '$1')
    .replace(/(?<!\$)\$(?!\$)([^$\n]+?)\$(?!\$)/g, '$1')
    .replace(/\|\|([\s\S]+?)\|\|/g, '$1')
    .replace(/==([^=\n]+)==/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/(\*\*\*|___|\*\*|__|~~|[*_])/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
