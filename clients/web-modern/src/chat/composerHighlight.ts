/**
 * Character-aligned live highlight for the composer overlay.
 * Keeps every source character so the transparent textarea caret stays lined up.
 */

export type ComposerMentionCatalog = {
  name: string;
  kind: 'user' | 'role' | 'special';
  roleColor?: string;
};

export type ComposerChannelCatalog = {
  name: string;
};

export type ComposerHighlightContext = {
  mentions: ComposerMentionCatalog[];
  channels: ComposerChannelCatalog[];
};

export type ComposerChipRange = {
  start: number;
  end: number;
  kind: 'mention' | 'channel';
};

type ExclusiveKind = 'code' | 'codeblock' | 'mention' | 'channel' | 'link';

type Paint = {
  classes: string[];
  style?: string;
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function paintRange(
  paints: Paint[],
  start: number,
  end: number,
  className: string,
  style?: string,
) {
  const from = Math.max(0, start);
  const to = Math.min(paints.length, end);
  for (let i = from; i < to; i++) {
    const cell = paints[i]!;
    if (!cell.classes.includes(className)) cell.classes.push(className);
    if (style) cell.style = style;
  }
}

function isTaken(
  exclusive: (ExclusiveKind | null)[],
  start: number,
  end: number,
): boolean {
  for (let i = start; i < end; i++) {
    if (exclusive[i]) return true;
  }
  return false;
}

function markExclusive(
  exclusive: (ExclusiveKind | null)[],
  start: number,
  end: number,
  kind: ExclusiveKind,
) {
  for (let i = start; i < end; i++) exclusive[i] = kind;
}

function pushChip(
  chips: ComposerChipRange[],
  start: number,
  end: number,
  kind: 'mention' | 'channel',
) {
  chips.push({ start, end, kind });
}

function applyCodeBlocks(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  const re = /```[\s\S]*?```/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    markExclusive(exclusive, start, end, 'codeblock');
    paintRange(paints, start, end, 'ch-composer-codeblock');
    paintRange(paints, start, Math.min(end, start + 3), 'ch-composer-syntax');
    paintRange(paints, Math.max(start, end - 3), end, 'ch-composer-syntax');
  }
}

function applyInlineCode(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  const re = /`([^`\n]+?)`/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    markExclusive(exclusive, start, end, 'code');
    paintRange(paints, start, end, 'ch-composer-code');
    paintRange(paints, start, start + 1, 'ch-composer-syntax');
    paintRange(paints, end - 1, end, 'ch-composer-syntax');
  }
}

function applyMentions(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
  chips: ComposerChipRange[],
  mentions: ComposerMentionCatalog[],
) {
  if (mentions.length === 0 || !text.includes('@')) return;

  const byName = new Map<string, ComposerMentionCatalog>();
  for (const row of mentions) {
    const key = row.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, row);
  }
  const names = [...byName.values()]
    .map((row) => row.name)
    .sort((a, b) => b.length - a.length);
  if (names.length === 0) return;

  const re = new RegExp(
    `@(Everyone|Here|Active|${names.map(escapeRegExp).join('|')})(?=$|[^\\w])`,
    'gi',
  );

  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;

    const rawName = match[1] ?? '';
    const lower = rawName.toLowerCase();
    const special =
      lower === 'everyone' || lower === 'here' || lower === 'active';
    const catalog = byName.get(lower);
    const kind = special ? 'special' : (catalog?.kind ?? 'user');
    const roleColor = kind === 'role' ? catalog?.roleColor : undefined;

    markExclusive(exclusive, start, end, 'mention');
    pushChip(chips, start, end, 'mention');
    paintRange(
      paints,
      start,
      end,
      `ch-composer-chip ch-composer-chip--${kind}`,
      roleColor ? `--composer-role-color:${roleColor}` : undefined,
    );
  }
}

function applyChannels(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
  chips: ComposerChipRange[],
  channels: ComposerChannelCatalog[],
) {
  if (channels.length === 0 || !text.includes('#')) return;

  const names = [
    ...new Set(channels.map((row) => row.name.trim()).filter(Boolean)),
  ].sort((a, b) => b.length - a.length);
  if (names.length === 0) return;

  const re = new RegExp(
    `#(${names.map(escapeRegExp).join('|')})(?=$|[^\\w-])`,
    'gi',
  );

  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    markExclusive(exclusive, start, end, 'channel');
    pushChip(chips, start, end, 'channel');
    paintRange(
      paints,
      start,
      end,
      'ch-composer-chip ch-composer-chip--channel',
    );
  }
}

function applySpoilers(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  const re = /\|\|([\s\S]+?)\|\|/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    paintRange(paints, start, end, 'ch-composer-spoiler');
    paintRange(paints, start, start + 2, 'ch-composer-syntax');
    paintRange(paints, end - 2, end, 'ch-composer-syntax');
  }
}

function applyHighlights(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  const re = /==([^=\n]+?)==/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    paintRange(paints, start + 2, end - 2, 'ch-composer-mark');
    paintRange(paints, start, start + 2, 'ch-composer-syntax');
    paintRange(paints, end - 2, end, 'ch-composer-syntax');
  }
}

function applyLinks(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  const mdLink = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi;
  let match: RegExpExecArray | null;
  while ((match = mdLink.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    markExclusive(exclusive, start, end, 'link');
    const label = match[1] ?? '';
    const labelStart = start + 1;
    const labelEnd = labelStart + label.length;
    paintRange(paints, start, end, 'ch-composer-link-wrap');
    paintRange(paints, labelStart, labelEnd, 'ch-composer-link');
    paintRange(paints, start, labelStart, 'ch-composer-syntax');
    paintRange(paints, labelEnd, end, 'ch-composer-syntax');
  }

  const auto = /https?:\/\/[^\s<]+[^\s<.,;:!?)]/gi;
  while ((match = auto.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    if (isTaken(exclusive, start, end)) continue;
    markExclusive(exclusive, start, end, 'link');
    paintRange(paints, start, end, 'ch-composer-link');
  }
}

function lockRange(locked: boolean[], start: number, end: number) {
  for (let i = start; i < end; i++) locked[i] = true;
}

function applyWrapped(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
  locked: boolean[],
  open: string,
  close: string,
  className: string,
) {
  if (!text.includes(open)) return;
  let i = 0;
  while (i < text.length) {
    if (exclusive[i] || locked[i]) {
      i += 1;
      continue;
    }
    if (!text.startsWith(open, i)) {
      i += 1;
      continue;
    }
    // Avoid turning the first half of `**` / `__` into a lone `*` / `_`.
    if (open.length === 1 && text[i + 1] === open && !locked[i + 1]) {
      i += 1;
      continue;
    }
    const contentStart = i + open.length;
    let j = contentStart;
    let found = -1;
    while (j < text.length) {
      if (exclusive[j]) break;
      if (text[j] === '\n') break;
      if (locked[j]) {
        j += 1;
        continue;
      }
      if (text.startsWith(close, j) && j > contentStart) {
        // Closing run must not be the start of a longer unused delimiter.
        if (close.length === 1 && text[j + 1] === close && !locked[j + 1]) {
          j += 1;
          continue;
        }
        found = j;
        break;
      }
      j += 1;
    }
    if (found < 0) {
      i += 1;
      continue;
    }
    const end = found + close.length;
    if (isTaken(exclusive, i, end)) {
      i += 1;
      continue;
    }
    paintRange(paints, contentStart, found, className);
    paintRange(paints, i, contentStart, 'ch-composer-syntax');
    paintRange(paints, found, end, 'ch-composer-syntax');
    lockRange(locked, i, contentStart);
    lockRange(locked, found, end);
    i = end;
  }
}

function applyInlineMarkdown(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  const locked = Array(text.length).fill(false);
  // Longer delimiters first so *** wins over ** / *.
  applyWrapped(
    text,
    paints,
    exclusive,
    locked,
    '***',
    '***',
    'ch-composer-bold ch-composer-italic',
  );
  applyWrapped(text, paints, exclusive, locked, '**', '**', 'ch-composer-bold');
  applyWrapped(
    text,
    paints,
    exclusive,
    locked,
    '__',
    '__',
    'ch-composer-underline',
  );
  applyWrapped(
    text,
    paints,
    exclusive,
    locked,
    '~~',
    '~~',
    'ch-composer-strike',
  );
  applyWrapped(text, paints, exclusive, locked, '*', '*', 'ch-composer-italic');
  applyWrapped(text, paints, exclusive, locked, '_', '_', 'ch-composer-italic');
}

function applyLinePrefixes(
  text: string,
  paints: Paint[],
  exclusive: (ExclusiveKind | null)[],
) {
  let lineStart = 0;
  while (lineStart <= text.length) {
    const lineEnd = text.indexOf('\n', lineStart);
    const end = lineEnd < 0 ? text.length : lineEnd;
    if (!isTaken(exclusive, lineStart, Math.min(end, lineStart + 1))) {
      const slice = text.slice(lineStart, end);
      const heading = slice.match(/^(#{1,6})\s+/);
      if (heading) {
        paintRange(
          paints,
          lineStart,
          lineStart + heading[0].length,
          'ch-composer-syntax',
        );
        paintRange(
          paints,
          lineStart + heading[0].length,
          end,
          'ch-composer-heading',
        );
      } else if (/^>\s?/.test(slice)) {
        const len = slice.startsWith('> ') ? 2 : 1;
        paintRange(paints, lineStart, lineStart + len, 'ch-composer-syntax');
        paintRange(paints, lineStart + len, end, 'ch-composer-quote');
      } else if (/^[-*+]\s+/.test(slice) || /^\d+\.\s+/.test(slice)) {
        const m = slice.match(/^([-*+]|\d+\.)\s+/)!;
        paintRange(
          paints,
          lineStart,
          lineStart + m[0].length,
          'ch-composer-syntax',
        );
      }
    }
    if (lineEnd < 0) break;
    lineStart = lineEnd + 1;
  }
}

function paintsEqual(a: Paint, b: Paint): boolean {
  if (a.style !== b.style) return false;
  if (a.classes.length !== b.classes.length) return false;
  for (let i = 0; i < a.classes.length; i++) {
    if (a.classes[i] !== b.classes[i]) return false;
  }
  return true;
}

function renderPaints(text: string, paints: Paint[]): string {
  if (!text) return '';
  let html = '';
  let i = 0;
  while (i < text.length) {
    const cell = paints[i]!;
    let j = i + 1;
    while (j < text.length && paintsEqual(paints[j]!, cell)) j += 1;
    const chunk = escapeHtml(text.slice(i, j)).replace(/\n/g, '<br>');
    if (cell.classes.length === 0 && !cell.style) {
      html += chunk;
    } else {
      const cls = cell.classes.join(' ');
      const style = cell.style ? ` style="${escapeHtml(cell.style)}"` : '';
      html += `<span class="${cls}"${style}>${chunk}</span>`;
    }
    i = j;
  }
  // Trailing newline needs a break so height matches textarea.
  if (text.endsWith('\n')) html += '<br>';
  return html;
}

export type ComposerHighlightAnalysis = {
  html: string;
  chips: ComposerChipRange[];
};

export function analyzeComposerText(
  text: string,
  context: ComposerHighlightContext,
): ComposerHighlightAnalysis {
  if (!text) return { html: '', chips: [] };

  const paints: Paint[] = Array.from({ length: text.length }, () => ({
    classes: [],
  }));
  const exclusive: (ExclusiveKind | null)[] = Array(text.length).fill(null);
  const chips: ComposerChipRange[] = [];

  applyCodeBlocks(text, paints, exclusive);
  applyInlineCode(text, paints, exclusive);
  applyMentions(text, paints, exclusive, chips, context.mentions);
  applyChannels(text, paints, exclusive, chips, context.channels);
  applySpoilers(text, paints, exclusive);
  applyHighlights(text, paints, exclusive);
  applyLinks(text, paints, exclusive);
  applyInlineMarkdown(text, paints, exclusive);
  applyLinePrefixes(text, paints, exclusive);

  return { html: renderPaints(text, paints), chips };
}

/** HTML for the composer mirror layer. */
export function highlightComposerText(
  text: string,
  context: ComposerHighlightContext,
): string {
  return analyzeComposerText(text, context).html;
}

/** Chip ranges for atomic backspace / delete. */
export function findComposerChips(
  text: string,
  context: ComposerHighlightContext,
): ComposerChipRange[] {
  return analyzeComposerText(text, context).chips;
}

/** Chip that owns the caret for atomic deletion (inside or flush at end). */
export function findComposerChipAt(
  text: string,
  caret: number,
  context: ComposerHighlightContext,
  mode: 'backspace' | 'delete',
): ComposerChipRange | null {
  const chips = findComposerChips(text, context);
  if (mode === 'backspace') {
    return (
      chips.find((chip) => caret > chip.start && caret <= chip.end) ?? null
    );
  }
  return chips.find((chip) => caret >= chip.start && caret < chip.end) ?? null;
}
