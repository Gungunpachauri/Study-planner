import { Pin, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Mochi } from '../../components/Mochi';
import { NoteEditor } from '../../components/notes/NoteEditor';
import { PictureById } from '../../components/notes/NoteView';
import { picturesIn } from '../../lib/pictures';
import type { Note, Subject } from '../../logic/types';
import { useStore } from '../../store/store';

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
          <Mochi mood="think" size={96} spot="empty" playful />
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
                {picturesIn(n.doc)[0] && <PictureById id={picturesIn(n.doc)[0]} className="note-thumb" />}
                <span className="note-body">{n.body.replace(/\[picture\]\n?/g, '')}</span>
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
