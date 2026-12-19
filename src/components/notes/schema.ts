import { type Extensions, generateHTML, generateJSON } from '@tiptap/core';
import Highlight from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import StarterKit from '@tiptap/starter-kit';
import { Picture } from './picture';

/** Everything a note can contain. Anything else in a note's HTML is dropped. */
export const noteExtensions: Extensions = [
  StarterKit.configure({ heading: { levels: [3] }, link: { openOnClick: false } }),
  Highlight.configure({ multicolor: true }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Picture,
];

/** Rebuilds HTML from the allowed parts only, so synced, imported or AI-written notes are safe to show. */
export function cleanHtml(html: string): string {
  return generateHTML(generateJSON(html, noteExtensions), noteExtensions);
}
