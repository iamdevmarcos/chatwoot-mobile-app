export type WhatsAppFormat =
  | 'bold'
  | 'italic'
  | 'strikethrough'
  | 'code'
  | 'ordered-list'
  | 'unordered-list'
  | 'quote';

export type TextRange = { start: number; end: number };

const INLINE_MARKERS: Partial<Record<WhatsAppFormat, string>> = {
  bold: '**',
  italic: '_',
  strikethrough: '~~',
  code: '`',
};

const CODE_SEGMENT = /(```[\s\S]*?```|`[^`\n]+`)/;
const ITALIC_CLOSING_BOLD = /(?<![\w_])_(?=\S)([^_*\n]*[^\s_*])_\*\*/g;
const ITALIC_OPENING_BOLD = /(?<![\w_])_\*\*(?=\S)/g;
const TRIPLE_ASTERISK = /(?<!\*)\*{3}(?=[^\s*])([^*\n]*[^\s*])\*{3}(?!\*)/g;
const WORD_JOINER = '\u2060';
const LINE_CONTENT = /^(\s*)(.*?)(\s*)$/;

const linePrefix = (format: WhatsAppFormat, index: number) => {
  if (format === 'ordered-list') return `${index + 1}. `;
  return format === 'quote' ? '> ' : '- ';
};

const wrapLine = (line: string, marker: string) =>
  line.trim() ? line.replace(LINE_CONTENT, `$1${marker}$2${marker}$3`) : line;

const replaceRange = (text: string, range: TextRange, replacement: string) => ({
  text: text.slice(0, range.start) + replacement + text.slice(range.end),
  selection: { start: range.start, end: range.start + replacement.length },
});

export function applyWhatsAppFormat(text: string, range: TextRange, format: WhatsAppFormat) {
  const marker = INLINE_MARKERS[format];
  if (marker) {
    const selected = text.slice(range.start, range.end);
    const lines = selected.split('\n');
    const formatted = replaceRange(
      text,
      range,
      lines.map(line => wrapLine(line, marker)).join('\n'),
    );
    if (lines.length > 1 || !selected.trim()) return formatted;

    const start = range.start + selected.search(/\S/) + marker.length;
    return { ...formatted, selection: { start, end: start + selected.trim().length } };
  }

  const lineStart = text.lastIndexOf('\n', range.start - 1) + 1;
  const nextBreak = text.indexOf('\n', Math.max(range.start, range.end - 1));
  const lineEnd = nextBreak === -1 ? text.length : nextBreak;
  const lines = text.slice(lineStart, lineEnd).split('\n');
  return replaceRange(
    text,
    { start: lineStart, end: lineEnd },
    lines.map((line, index) => linePrefix(format, index) + line).join('\n'),
  );
}

/**
 * The server closes bold and italic in the wrong order when their markers touch.
 * An invisible character between them keeps both formats on WhatsApp.
 */
export function separateBoldItalic(text: string): string {
  return text
    .split(CODE_SEGMENT)
    .map((segment, index) =>
      index % 2 === 1
        ? segment
        : segment
            .replace(ITALIC_OPENING_BOLD, `_${WORD_JOINER}**`)
            .replace(ITALIC_CLOSING_BOLD, `*$1*${WORD_JOINER}**`)
            .replace(TRIPLE_ASTERISK, `***$1*${WORD_JOINER}**`),
    )
    .join('');
}
