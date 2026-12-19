import { NotebookPen, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { NOTE_COLORS, type Note, type Subject } from '../logic/types';
import { useStore } from '../store/store';
import { toast } from '../store/toast';
import { Mochi } from './Mochi';
import { Sheet } from './kit';

/** A subject's notes as sticky notes, filtered by topic. */
export function NotesPanel({ subject, topicFilter, setTopicFilter }: { subject: Subject; topicFilter: string; setTopicFilter: (id: string) => void }) {
  const allNotes = useStore((s) => s.notes);
  const allTopics = useStore((s) => s.topics);
  const topics = allTopics.filter((t) => t.subjectId === subject.id);
  const notes = allNotes.filter((n) => n.subjectId === subject.id);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Note | 'new' | null>(null);

  const q = query.trim().toLowerCase();
  const shown = notes
    .filter((n) => (topicFilter === '' ? true : topicFilter === 'general' ? !n.topicId : n.topicId === topicFilter))
    .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  const count = (id: string) => notes.filter((n) => (id === 'general' ? !n.topicId : n.topicId === id)).length;

  return (
    <div className="notes-panel">
      <div className="notes-bar">
        <div className="search">
          <Search size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes…" />
        </div>
        <button className="primary" onClick={() => setEditing('new')}><Plus size={17} /> New note</button>
      </div>

      <div className="filters">
        <button className={`pill ${topicFilter === '' ? 'on' : ''}`} onClick={() => setTopicFilter('')}>All · {notes.length}</button>
        {topics.map((t) => (
          <button key={t.id} className={`pill ${topicFilter === t.id ? 'on' : ''}`} onClick={() => setTopicFilter(t.id)}>
            {t.name}{count(t.id) ? ` · ${count(t.id)}` : ''}
          </button>
        ))}
        <button className={`pill ${topicFilter === 'general' ? 'on' : ''}`} onClick={() => setTopicFilter('general')}>General · {count('general')}</button>
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <Mochi mood="think" size={96} />
          <h3>{notes.length ? 'No notes here yet' : 'Your notebook is empty'}</h3>
          <p className="muted">Write down key ideas, formulas, tricks and links — one note per idea works best.</p>
          <button className="ghost" onClick={() => setEditing('new')}><Plus size={16} /> Write the first one</button>
        </div>
      ) : (
        <div className="note-grid">
          {shown.map((n, i) => {
            const topic = topics.find((t) => t.id === n.topicId);
            return (
              <button key={n.id} className="note" style={{ ['--n' as string]: n.color, ['--tilt' as string]: `${((i % 5) - 2) * 0.6}deg` }} onClick={() => setEditing(n)}>
                {n.pinned && <span className="note-pin"><Pin size={15} strokeWidth={2.6} /></span>}
                <span className="note-topic">{topic ? topic.name : 'General'}</span>
                <strong className="note-title">{n.title || 'Untitled'}</strong>
                <span className="note-body">{n.body}</span>
                <small className="note-date">{new Date(n.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small>
              </button>
            );
          })}
        </div>
      )}

      {editing && (
        <NoteEditor
          subject={subject}
          note={editing === 'new' ? undefined : editing}
          defaultTopic={topicFilter && topicFilter !== 'general' ? topicFilter : ''}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function NoteEditor({ subject, note, defaultTopic, onClose }: { subject: Subject; note?: Note; defaultTopic: string; onClose: () => void }) {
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
