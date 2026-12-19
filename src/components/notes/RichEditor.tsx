import { Placeholder } from '@tiptap/extensions';
import { type Editor, EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  Bold, Code, Eraser, Heading, Highlighter, Italic, LayoutTemplate, Link2, List, ListChecks, ListOrdered,
  type LucideIcon, Quote, Redo2, Strikethrough, Underline, Undo2,
} from 'lucide-react';
import { noteExtensions } from './schema';

export const HIGHLIGHTS = [
  { color: '#ffe14d', label: 'Key idea' },
  { color: '#ff9ec4', label: 'Important' },
  { color: '#7fe3b0', label: 'Example' },
  { color: '#8fcaff', label: 'Definition' },
  { color: '#c3a8ff', label: 'Revise this' },
];

const TEMPLATE = ['When to use it', 'Steps', 'Code', 'Time and space', 'Mistakes I make']
  .map((h) => `<h3>${h}</h3>${h === 'Code' ? '<pre><code></code></pre>' : '<ul><li><p></p></li></ul>'}`)
  .join('');

/** The writing area of a note, with its toolbar. */
export default function RichEditor({ html, onReady, onChange }: { html: string; onReady: (e: Editor) => void; onChange: (html: string) => void }) {
  const editor = useEditor({
    extensions: [...noteExtensions, Placeholder.configure({ placeholder: 'Write your note… key ideas, steps, formulas, links' })],
    content: html,
    editorProps: { attributes: { class: 'rich', 'aria-label': 'Note', role: 'textbox', 'aria-multiline': 'true' } },
    onCreate: ({ editor: e }) => onReady(e),
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });
  if (!editor) return null;
  return (
    <>
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      marks: ['bold', 'italic', 'underline', 'strike', 'heading', 'bulletList', 'orderedList', 'taskList', 'codeBlock', 'blockquote', 'link'].filter((n) => e.isActive(n)),
      color: e.isActive('highlight') ? (e.getAttributes('highlight').color as string | null) : null,
      undo: e.can().undo(),
      redo: e.can().redo(),
      empty: e.isEmpty,
    }),
  });
  const run = () => editor.chain().focus();

  const setLink = () => {
    if (editor.isActive('link')) return run().extendMarkRange('link').unsetLink().run();
    const url = prompt('Link address')?.trim();
    if (!url) return;
    const href = /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`;
    if (editor.state.selection.empty) run().insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href } }] }).run();
    else run().setLink({ href }).run();
  };

  const tool = (label: string, Icon: LucideIcon, action: () => void, name?: string, disabled = false) => (
    <button
      type="button"
      className={name && on.marks.includes(name) ? 'on' : ''}
      aria-pressed={name ? on.marks.includes(name) : undefined}
      title={label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keeps the text selected
      onClick={action}
    >
      <Icon size={16} strokeWidth={2.4} />
    </button>
  );

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <span className="tools markers">
        <Highlighter size={16} strokeWidth={2.4} aria-hidden="true" />
        {HIGHLIGHTS.map((h) => (
          <button
            key={h.color}
            type="button"
            className={`marker ${on.color === h.color ? 'on' : ''}`}
            style={{ background: h.color }}
            title={`Highlight: ${h.label}`}
            aria-label={`Highlight: ${h.label}`}
            aria-pressed={on.color === h.color}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run().toggleHighlight({ color: h.color }).run()}
          />
        ))}
        {tool('Clear formatting', Eraser, () => run().unsetAllMarks().run())}
      </span>
      <span className="tools">
        {tool('Bold', Bold, () => run().toggleBold().run(), 'bold')}
        {tool('Italic', Italic, () => run().toggleItalic().run(), 'italic')}
        {tool('Underline', Underline, () => run().toggleUnderline().run(), 'underline')}
        {tool('Strike through', Strikethrough, () => run().toggleStrike().run(), 'strike')}
        {tool('Link', Link2, setLink, 'link')}
      </span>
      <span className="tools">
        {tool('Heading', Heading, () => run().toggleHeading({ level: 3 }).run(), 'heading')}
        {tool('Bullet list', List, () => run().toggleBulletList().run(), 'bulletList')}
        {tool('Numbered list', ListOrdered, () => run().toggleOrderedList().run(), 'orderedList')}
        {tool('Checklist', ListChecks, () => run().toggleTaskList().run(), 'taskList')}
        {tool('Code', Code, () => run().toggleCodeBlock().run(), 'codeBlock')}
        {tool('Quote', Quote, () => run().toggleBlockquote().run(), 'blockquote')}
      </span>
      <span className="tools">
        {tool('Undo', Undo2, () => run().undo().run(), undefined, !on.undo)}
        {tool('Redo', Redo2, () => run().redo().run(), undefined, !on.redo)}
        {on.empty && tool('Start from a template', LayoutTemplate, () => run().setContent(TEMPLATE, { emitUpdate: true }).focus('start').run())}
      </span>
    </div>
  );
}
