import { NotebookPen, Pin, Plus } from 'lucide-react';
import { useState } from 'react';
import { NOTE_COLORS } from '../logic/types';
import { useStore } from '../store/store';
import { toast } from '../store/toast';
import { SubjectIcon } from './icons';
import { Hearts, Sheet } from './kit';
import { Mochi } from './Mochi';

/** All notes for one topic, easy to read top to bottom, with a quick way to add one. */
export function TopicRecap({ topicId, onClose }: { topicId: string; onClose: () => void }) {
  const topic = useStore((s) => s.topics.find((t) => t.id === topicId));
  const subject = useStore((s) => s.subjects.find((x) => x.id === topic?.subjectId));
  const allNotes = useStore((s) => s.notes);
  const notes = allNotes
    .filter((n) => n.topicId === topicId)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  if (!topic || !subject) return null;

  const add = () => {
    if (!title.trim() && !body.trim()) return;
    useStore.getState().addNote({
      subjectId: subject.id,
      topicId,
      title: title.trim(),
      body,
      color: NOTE_COLORS[notes.length % NOTE_COLORS.length],
      pinned: false,
    });
    setTitle('');
    setBody('');
    toast({ icon: NotebookPen, text: 'Note added to ' + topic.name });
  };

  return (
    <Sheet
      wide
      onClose={onClose}
      title={
        <span className="recap-title">
          <SubjectIcon subject={subject} size={34} />
          <span>
            {topic.name}
            <small>{subject.name} · recap</small>
          </span>
        </span>
      }
    >
      <div className="recap-meta">
        <span className="label">How well you know it</span>
        <Hearts value={topic.confidence} />
        <span className="muted">{notes.length} note{notes.length === 1 ? '' : 's'}</span>
      </div>

      {notes.length === 0 ? (
        <div className="recap-empty">
          <Mochi mood="think" size={70} />
          <p className="muted">No notes for this topic yet. Write the key ideas below so you can recap them in a minute later.</p>
        </div>
      ) : (
        <div className="recap-list">
          {notes.map((n) =>
            editing === n.id ? (
              <EditCard key={n.id} id={n.id} onDone={() => setEditing(null)} />
            ) : (
              <article key={n.id} className="recap-note" style={{ ['--n' as string]: n.color }} onClick={() => setEditing(n.id)} title="Tap to edit">
                {n.pinned && <Pin size={14} className="note-pin" />}
                {n.title && <h4>{n.title}</h4>}
                {n.body && <p>{n.body}</p>}
              </article>
            ),
          )}
        </div>
      )}

      <div className="recap-add">
        <span className="label">Quick note</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title, e.g. Key idea" />
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What do you want to remember?"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add();
          }}
        />
        <div className="row end">
          <button className="primary" onClick={add} disabled={!title.trim() && !body.trim()}>
            <Plus size={16} /> Add note
          </button>
        </div>
      </div>
    </Sheet>
  );
}

function EditCard({ id, onDone }: { id: string; onDone: () => void }) {
  const note = useStore((s) => s.notes.find((n) => n.id === id));
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  if (!note) return null;
  const save = () => {
    useStore.getState().updateNote(id, { title: title.trim(), body });
    onDone();
  };
  return (
    <div className="recap-note editing" style={{ ['--n' as string]: note.color }}>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" autoFocus />
      <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="row end">
        <button className="ghost sm" onClick={onDone}>Cancel</button>
        <button className="primary sm" onClick={save}>Save</button>
      </div>
    </div>
  );
}
