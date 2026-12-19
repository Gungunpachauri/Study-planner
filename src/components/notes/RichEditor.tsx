import { Placeholder } from '@tiptap/extensions';
import { type Editor, EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  Bold, Code, Eraser, Heading, Highlighter, ImagePlus, Italic, LayoutTemplate, Link2, List, ListChecks, ListOrdered,
  type LucideIcon, Quote, Redo2, Strikethrough, Trash2, Underline, Undo2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { addPicture } from '../../store/pictures';
import { type PictureSize, SIZES } from './picture';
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
  const current = useRef<Editor | null>(null);
  const [adding, setAdding] = useState(false);
  const [problem, setProblem] = useState('');

  const addPictures = async (files: File[], at?: number) => {
    const e = current.current;
    if (!e || !files.length) return;
    setAdding(true);
    setProblem('');
    let pos = at;
    for (const file of files) {
      try {
        const id = await addPicture(file);
        if (e.isDestroyed) return;
        // With a picture selected, add the new one after it instead of replacing it.
        if (pos === undefined && e.isActive('picture')) pos = e.state.selection.to;
        const chain = e.chain().focus();
        const content = [{ type: 'picture', attrs: { id } }, { type: 'paragraph' }];
        if (pos === undefined) chain.insertContent(content).run();
        else chain.insertContentAt(Math.min(pos, e.state.doc.content.size), content).run();
        pos = undefined; // the next one follows this one
      } catch (err) {
        console.error('Could not add a picture', err);
        const full = (err as Error)?.name === 'QuotaExceededError';
        setProblem(full ? 'There is no space left on this device for more pictures.' : (err as Error)?.message || 'This picture could not be added.');
      }
    }
    setAdding(false);
  };

  /** Pictures that were pasted or dropped. Text copied from Word or a website also brings one along; that stays text. */
  const picturesFrom = (data: DataTransfer | null) =>
    data && !data.getData('text/plain') ? [...data.files].filter((f) => f.type.startsWith('image/')) : [];

  const editor = useEditor({
    extensions: [...noteExtensions, Placeholder.configure({ placeholder: 'Write your note… key ideas, steps, formulas, links' })],
    content: html,
    editorProps: {
      attributes: { class: 'rich', 'aria-label': 'Note', role: 'textbox', 'aria-multiline': 'true' },
      handlePaste: (_view, e) => {
        const files = picturesFrom(e.clipboardData);
        if (files.length) addPictures(files);
        return files.length > 0;
      },
      handleDrop: (view, e, _slice, moved) => {
        const files = moved ? [] : picturesFrom(e.dataTransfer);
        if (files.length) {
          e.preventDefault();
          addPictures(files, view.posAtCoords({ left: e.clientX, top: e.clientY })?.pos);
        }
        return files.length > 0;
      },
    },
    onCreate: ({ editor: e }) => {
      current.current = e;
      // A note that starts with a picture opens with it selected; typing would then replace it.
      if (e.isActive('picture')) e.commands.setTextSelection(e.state.doc.content.size);
      onReady(e);
    },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });
  if (!editor) return null;
  return (
    <>
      <Toolbar editor={editor} adding={adding} addPictures={addPictures} />
      {problem && <p className="tell-hint" role="alert">{problem}</p>}
      <EditorContent editor={editor} />
    </>
  );
}

function Toolbar({ editor, adding, addPictures }: { editor: Editor; adding: boolean; addPictures: (files: File[]) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      marks: ['bold', 'italic', 'underline', 'strike', 'heading', 'bulletList', 'orderedList', 'taskList', 'codeBlock', 'blockquote', 'link'].filter((n) => e.isActive(n)),
      color: e.isActive('highlight') ? (e.getAttributes('highlight').color as string | null) : null,
      undo: e.can().undo(),
      redo: e.can().redo(),
      empty: e.isEmpty,
      picture: e.isActive('picture') ? (e.getAttributes('picture').size as PictureSize) : null,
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
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addPictures([...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
      {on.picture && (
        <span className="tools picture-tools">
          {SIZES.map((s) => (
            <button key={s} type="button" className={on.picture === s ? 'on' : ''} aria-pressed={on.picture === s} onMouseDown={(e) => e.preventDefault()} onClick={() => run().updateAttributes('picture', { size: s }).run()}>
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
          {tool('Remove picture', Trash2, () => run().deleteSelection().run())}
        </span>
      )}
      <span className="tools">
        {tool(adding ? 'Adding…' : 'Add a picture', ImagePlus, () => picker.current?.click(), undefined, adding)}
      </span>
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
