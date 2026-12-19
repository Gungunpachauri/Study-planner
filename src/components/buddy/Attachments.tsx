import { Check, ChevronLeft, ChevronRight, ListChecks, NotebookPen, Plus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { htmlToText } from '../../lib/html';
import type { Message, NoteDraft } from '../../logic/buddy';
import { fmtDay, fmtMin } from '../../logic/dates';
import { useBuddy } from '../../store/buddy';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { NoteView } from '../notes/NoteView';

/** The things Mochi made in one message. Nothing is added until the person taps the button. */
export function Attachments({ m }: { m: Message }) {
  return (
    <>
      {m.note && <NoteCard m={m} note={m.note} />}
      {m.tasks && <TaskCards m={m} />}
      {m.quiz && <Quiz m={m} />}
      {m.cards && <Flashcards cards={m.cards} />}
    </>
  );
}

function NoteCard({ m, note }: { m: Message; note: NoteDraft }) {
  const subjects = useStore((s) => s.subjects);
  const topics = useStore((s) => s.topics);
  const chatTopic = useBuddy((s) => s.topicId);
  const start = topics.find((t) => t.id === (note.topicId ?? chatTopic));
  const [subjectId, setSubjectId] = useState(start?.subjectId ?? note.subjectId ?? subjects[0]?.id ?? '');
  const [topicId, setTopicId] = useState(start?.id ?? '');

  const save = () => {
    const st = useStore.getState();
    const id = subjects.some((s) => s.id === subjectId) ? subjectId : st.addSubject('General', undefined, 'star');
    st.addNote({ subjectId: id, topicId: topicId || null, title: note.title, body: htmlToText(note.html), doc: note.html });
    useBuddy.getState().update(m.id, { note: { ...note, saved: true } });
    toast({ icon: NotebookPen, text: `Saved to ${topics.find((t) => t.id === topicId)?.name ?? 'General'} notes` });
  };

  return (
    <div className="made made-note">
      <strong>{note.title}</strong>
      <NoteView html={note.html} />
      {note.saved ? (
        <span className="made-done"><Check size={15} strokeWidth={3} /> Saved in your notes</span>
      ) : (
        <div className="made-save">
          {subjects.length > 0 && (
            <select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setTopicId(''); }} aria-label="Subject">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <select value={topicId} onChange={(e) => setTopicId(e.target.value)} aria-label="Topic">
            <option value="">General</option>
            {topics.filter((t) => t.subjectId === subjectId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button className="primary sm" onClick={save}><NotebookPen size={15} /> Save note</button>
        </div>
      )}
    </div>
  );
}

function TaskCards({ m }: { m: Message }) {
  const subjects = useStore((s) => s.subjects);
  const tasks = m.tasks ?? [];
  const add = () => {
    const ids = useStore.getState().addDrafts(tasks);
    useBuddy.getState().update(m.id, { tasksAdded: true });
    toast({
      icon: ListChecks,
      text: `${ids.length} task${ids.length === 1 ? '' : 's'} added`,
      action: {
        label: 'Undo',
        run: () => {
          ids.forEach((id) => useStore.getState().deleteTask(id));
          useBuddy.getState().update(m.id, { tasksAdded: false });
        },
      },
    });
  };
  return (
    <div className="made">
      {tasks.map((t, i) => (
        <div key={i} className="made-task" style={{ ['--c' as string]: subjects.find((s) => s.id === t.subjectId)?.color ?? 'var(--track)' }}>
          <strong>{t.title}</strong>
          <small>{subjects.find((s) => s.id === t.subjectId)?.name ?? 'General'} · {fmtMin(t.estimateMin)} · {t.date ? fmtDay(t.date) : 'Someday'}</small>
          {t.steps && <ul>{t.steps.map((s, n) => <li key={n}>{s.text}</li>)}</ul>}
        </div>
      ))}
      {m.tasksAdded ? (
        <span className="made-done"><Check size={15} strokeWidth={3} /> Added to your planner</span>
      ) : (
        <button className="primary sm" onClick={add}><Plus size={15} /> Add {tasks.length === 1 ? 'task' : `${tasks.length} tasks`}</button>
      )}
    </div>
  );
}

function Quiz({ m }: { m: Message }) {
  const quiz = m.quiz ?? [];
  const pick = (i: number, n: number) => useBuddy.getState().update(m.id, { quiz: quiz.map((q, k) => (k === i ? { ...q, picked: n } : q)) });
  const right = quiz.filter((q) => q.picked === q.answer).length;
  return (
    <div className="made">
      {quiz.map((q, i) => {
        const answered = q.picked !== undefined;
        return (
          <div key={i} className="quiz-q">
            <strong>{i + 1}. {q.q}</strong>
            {q.options.map((o, n) => (
              <button
                key={n}
                className={`quiz-o ${answered && n === q.answer ? 'right' : ''} ${answered && n === q.picked && n !== q.answer ? 'wrong' : ''}`}
                disabled={answered}
                onClick={() => pick(i, n)}
              >
                {o}
              </button>
            ))}
            {answered && <p role="status"><b>{q.picked === q.answer ? 'Yes!' : `Not quite. It’s “${q.options[q.answer]}”.`}</b> {q.why}</p>}
          </div>
        );
      })}
      {quiz.every((q) => q.picked !== undefined) && (
        <div className="row between">
          <span className="made-done">{right} of {quiz.length} right</span>
          <button className="sm" onClick={() => useBuddy.getState().update(m.id, { quiz: quiz.map((q) => ({ ...q, picked: undefined })) })}><RotateCcw size={14} /> Try again</button>
        </div>
      )}
    </div>
  );
}

function Flashcards({ cards }: { cards: { front: string; back: string }[] }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const go = (n: number) => {
    setI((i + n + cards.length) % cards.length);
    setFlipped(false);
  };
  return (
    <div className="made">
      <button className={`flash ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)}>
        <small>{flipped ? 'Answer' : 'Tap to see the answer'}</small>
        <span>{flipped ? cards[i].back : cards[i].front}</span>
      </button>
      <div className="row between">
        <button className="ghost round sm" onClick={() => go(-1)} aria-label="Previous card"><ChevronLeft size={18} /></button>
        <small className="muted">{i + 1} of {cards.length}</small>
        <button className="ghost round sm" onClick={() => go(1)} aria-label="Next card"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
