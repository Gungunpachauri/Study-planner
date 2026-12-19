import type { Note } from '../logic/types';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A note's formatted text. Notes written before formatting existed only have plain text. */
export const noteHtml = (n: Pick<Note, 'body' | 'doc'>) =>
  n.doc ??
  n.body
    .split('\n')
    .map((l) => `<p>${escape(l)}</p>`)
    .join('');

/** Plain text of formatted text, for search, note cards and Mochi. Reading it runs nothing. */
export function htmlToText(html: string): string {
  const read = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    const el = node as Element;
    const tag = el.tagName;
    if (tag === 'BR') return '\n';
    if (tag === 'IMG') return '[picture]\n';
    if (/^(LABEL|SCRIPT|STYLE|TITLE)$/.test(tag)) return ''; // a checklist's checkbox, or nothing to read
    const inner = [...el.childNodes].map(read).join('');
    if (tag === 'LI') return `• ${inner.trim()}\n`;
    return /^(P|H[1-6]|PRE|BLOCKQUOTE|UL|OL|HR)$/.test(tag) ? `${inner.replace(/\n+$/, '')}\n` : inner;
  };
  return read(new DOMParser().parseFromString(html, 'text/html').body).trim();
}
