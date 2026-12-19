import { NotebookPen, Pin, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Sheet } from '../../components/kit';
import { type Note, NOTE_COLORS, type Subject } from '../../logic/types';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';

export function NoteEditor({ subject, note, defaultTopic, onClose }: { subject: Subject; note?: Note; defaultTopic: string; onClose: () => void }) {
  const topics = useStore((s) => s.topics).filter((t) => t.subjectId === subject.id);
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [topicId, setTopicId] = useState(note?.topicId ?? defaultTopic);
  const [color, setColor] = useState(note?.color ?? NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)]);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const st = useStore.getState();

  const save = () => {
    if (!title.trim() && !body.trim()) return onClose();
    const fields = { title: title.trim(), body, topicId: topicId || null, color, pinned };
    if (note) st.updateNote(note.id, fields);
    else {
      st.addNote({ subjectId: subject.id, ...fields });
      toast({ icon: NotebookPen, text: 'Note saved' });
    }
    onClose();
  };

  const remove = () => {
    if (!note) return onClose();
    const n = st.deleteNote(note.id);
    if (n) toast({ text: 'Note deleted', action: { label: 'Undo', run: () => useStore.getState().restoreNote(n) } });
    onClose();
  };

  return (
    <Sheet title={note ? 'Edit note' : 'New note'} onClose={save} wide>
      <div className="note-editor" style={{ ['--n' as string]: color }}>
        <input className="big-input" autoFocus={!note} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title, e.g. Sliding window template" />
        <textarea
          className="note-text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your note… key ideas, steps, formulas, links"
        />
      </div>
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
          <button className="primary" onClick={save}>Save note</button>
        </div>
      </div>
    </Sheet>
  );
}
