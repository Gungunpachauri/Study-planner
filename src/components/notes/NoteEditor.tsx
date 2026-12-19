import type { Editor } from '@tiptap/react';
import { Highlighter, NotebookPen, PenLine, Pin, Scissors, Sparkles, SpellCheck, Trash2, Undo2 } from 'lucide-react';
import { lazy, Suspense, useRef, useState } from 'react';
import { aiConfigured } from '../../cloud/config';
import { htmlToText, noteHtml } from '../../lib/html';
import { loadOrRefresh } from '../../lib/load';
import { type Note, NOTE_COLORS, type Subject } from '../../logic/types';
import { useBuddyName, useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { Sheet } from '../kit';
import { Safe } from '../Safe';
import { NoteView } from './NoteView';

const RichEditor = lazy(() => loadOrRefresh(() => import('./RichEditor')));

/** What Mochi can do to the open note. `empty` ones also work before anything is written. */
const HELP = [
  { job: 'write', label: 'Write it for me', icon: PenLine, empty: true },
  { job: 'highlight', label: 'Highlight key points', icon: Highlighter, empty: false },
  { job: 'shorter', label: 'Make it shorter', icon: Scissors, empty: false },
  { job: 'simpler', label: 'Explain it simply', icon: Sparkles, empty: false },
  { job: 'check', label: 'Fix mistakes', icon: SpellCheck, empty: false },
] as const;

export function NoteEditor({ subject, note, defaultTopic, onClose }: { subject: Subject; note?: Note; defaultTopic: string; onClose: () => void }) {
  const topics = useStore((s) => s.topics).filter((t) => t.subjectId === subject.id);
  const [title, setTitle] = useState(note?.title ?? '');
  const [start] = useState(() => (note ? noteHtml(note) : ''));
  const [html, setHtml] = useState(start);
  const [topicId, setTopicId] = useState(note?.topicId ?? defaultTopic);
  const [color, setColor] = useState(note?.color ?? NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)]);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const editor = useRef<Editor | null>(null);
  const buddy = useBuddyName();
  const st = useStore.getState();
  const body = htmlToText(html);

  const save = () => {
    if (!title.trim() && !body) return onClose();
    const fields = { title: title.trim(), topicId: topicId || null, color, pinned, ...(html !== start && { body, doc: html }) };
    if (!note) {
      st.addNote({ subjectId: subject.id, ...fields });
      toast({ icon: NotebookPen, text: 'Note saved' });
    } else if (Object.entries(fields).some(([k, v]) => note[k as keyof Note] !== v)) {
      st.updateNote(note.id, fields);
    }
    onClose();
  };

  const remove = () => {
    if (!note) return onClose();
    const n = st.deleteNote(note.id);
    if (n) toast({ text: 'Note deleted', action: { label: 'Undo', run: () => useStore.getState().restoreNote(n) } });
    onClose();
  };

  const help = async ({ job, label }: (typeof HELP)[number]) => {
    const e = editor.current;
    if (!e || busy) return;
    setBusy(label);
    setProblem('');
    e.setEditable(false); // so nothing typed meanwhile gets lost
    try {
      const ai = await import('../../cloud/ai');
      try {
        const next = await ai.helpNote(job, { title, html: e.getHTML(), subject: subject.name, topic: topics.find((t) => t.id === topicId)?.name ?? 'General' });
        if (!e.isDestroyed) {
          e.commands.setContent(next, { emitUpdate: true });
          toast({ icon: Undo2, text: `${buddy} changed your note`, action: { label: 'Undo', run: () => !e.isDestroyed && e.commands.undo() } }, 8000);
        }
      } catch (err) {
        setProblem(ai.aiError(err));
      }
    } catch {
      setProblem('The AI could not load. Check your internet and try again.');
    }
    if (!e.isDestroyed) e.setEditable(true);
    setBusy('');
  };

  return (
    <Sheet title={note ? 'Edit note' : 'New note'} onClose={save} wide>
      <div className="note-editor" style={{ ['--n' as string]: color }}>
        <input className="big-input" autoFocus={!note} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title, e.g. Sliding window template" />
        <Safe
          fallback={
            <>
              <p className="tell-hint">The editor could not load. Check your internet, then close this note and reload the app.</p>
              <NoteView html={start} />
            </>
          }
        >
          <Suspense fallback={<div className="rich">Opening…</div>}>
            <RichEditor html={start} onReady={(e) => { editor.current = e; }} onChange={setHtml} />
          </Suspense>
        </Safe>
      </div>
      {aiConfigured && (
        <div className="field">
          <span className="label">Ask {buddy} to…</span>
          <div className="pills">
            {HELP.map((h) => (
              <button key={h.job} type="button" className="pill sm" disabled={!!busy || !(body || (h.empty && (title.trim() || topicId)))} onClick={() => help(h)}>
                <h.icon size={14} strokeWidth={2.4} /> {busy === h.label ? 'Thinking…' : h.label}
              </button>
            ))}
          </div>
          {problem && <p className="tell-hint" role="status">{problem}</p>}
        </div>
      )}
      <div className="field">
        <span className="label">Topic</span>
        <div className="pills">
          <button type="button" className={`pill ${!topicId ? 'on' : ''}`} onClick={() => setTopicId('')}>General</button>
          {topics.map((t) => (
            <button type="button" key={t.id} className={`pill ${topicId === t.id ? 'on' : ''}`} onClick={() => setTopicId(t.id)}>{t.name}</button>
          ))}
        </div>
      </div>
      <div className="row between wrap">
        <div className="row">
          <div className="swatches small">
            {NOTE_COLORS.map((c) => (
              <button key={c} type="button" className={c === color ? 'on' : ''} style={{ background: c }} onClick={() => setColor(c)} aria-label="Note colour" />
            ))}
          </div>
          <button type="button" className={`ghost round sm ${pinned ? 'pinned' : ''}`} onClick={() => setPinned(!pinned)} title="Pin to top" aria-label="Pin to top">
            <Pin size={15} />
          </button>
        </div>
        <div className="row">
          {note && <button type="button" className="ghost round" onClick={remove} aria-label="Delete note"><Trash2 size={16} /></button>}
          <button className="primary" onClick={save} disabled={!!busy}>Save note</button>
        </div>
      </div>
    </Sheet>
  );
}
