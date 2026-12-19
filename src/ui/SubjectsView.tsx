import { ArrowLeft, BookMarked, NotebookPen, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { fmtMin } from '../logic/dates';
import { taskMinutes } from '../logic/insights';
import { STARTERS } from '../logic/starter';
import { COLORS, CONFIDENCE, type Subject, type Topic } from '../logic/types';
import { useStore } from '../store/store';
import { toast } from '../store/toast';
import { SUBJECT_ICONS, SubjectIcon } from './icons';
import { Bar, Hearts, Ring, Seg, Sheet } from './kit';
import { NotesPanel } from './NotesPanel';
import { TopicRecap } from './TopicRecap';
import { Menu, TaskEditor } from './tasks';

export function SubjectsView() {
  const subjects = useStore((s) => s.subjects);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = subjects.find((s) => s.id === openId);
  if (open) return <SubjectDetail subject={open} back={() => setOpenId(null)} />;
  return <SubjectGrid open={setOpenId} />;
}

function SubjectGrid({ open }: { open: (id: string) => void }) {
  const { subjects, topics, tasks } = useStore();
  const { addSubject, loadStarter } = useStore.getState();
  const [name, setName] = useState('');
  const unused = STARTERS.filter((r) => !subjects.some((s) => s.name.toLowerCase() === r.name.toLowerCase()));

  return (
    <div className="subjects">
      <header className="page-head">
        <div className="eyebrow">Subjects</div>
        <h1>What are you studying?</h1>
        <p className="sub">Each subject holds its topics, tasks, notes and confidence.</p>
      </header>

      <div className="subject-grid">
        {subjects.map((s) => {
          const ts = topics.filter((t) => t.subjectId === s.id);
          const rated = ts.filter((t) => t.confidence != null);
          const avg = rated.length ? Math.round(rated.reduce((a, t) => a + (t.confidence ?? 0), 0) / rated.length) : null;
          const min = tasks.filter((t) => t.subjectId === s.id && t.status === 'done').reduce((a, t) => a + taskMinutes(t), 0);
          const doneTopics = ts.filter((t) => t.done).length;
          return (
            <button key={s.id} className="subject-card" style={{ ['--c' as string]: s.color }} onClick={() => open(s.id)}>
              <div className="subject-card-top">
                <SubjectIcon subject={s} size={52} />
                <Ring pct={ts.length ? doneTopics / ts.length : 0} size={54} stroke={6} color="var(--line)" />
              </div>
              <h2>{s.name}</h2>
              <div className="subject-card-stats">
                <span>{doneTopics}/{ts.length} topics</span>
                <span>{fmtMin(min)} studied</span>
                <span>{avg ? CONFIDENCE[avg] : 'not rated'}</span>
              </div>
            </button>
          );
        })}

        <form
          className="subject-card add-card"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const id = addSubject(name.trim());
            setName('');
            open(id);
          }}
        >
          <Plus size={28} />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New subject name" />
          <button className="primary" type="submit" disabled={!name.trim()}>Create</button>
        </form>
      </div>

      {unused.length > 0 && (
        <section>
          <h2 className="section-title">Start from a roadmap</h2>
          <p className="sub">Ready-made topic lists. Add one, then edit it any way you like.</p>
          <div className="roadmaps">
            {unused.map((r) => (
              <button
                key={r.name}
                className="roadmap"
                style={{ ['--c' as string]: r.color }}
                onClick={() => {
                  loadStarter(r.name);
                  toast({ icon: BookMarked, text: `${r.name} added with ${r.topics.length} topics` });
                }}
              >
                <SubjectIcon subject={r} size={40} />
                <strong>{r.name}</strong>
                <small>{r.blurb}</small>
                <span className="roadmap-count">{r.topics.length} topics · Add</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SubjectDetail({ subject, back }: { subject: Subject; back: () => void }) {
  const topics = useStore((s) => s.topics).filter((t) => t.subjectId === subject.id);
  const { updateSubject, deleteSubject, addTopic } = useStore.getState();
  const [topicName, setTopicName] = useState('');
  const [style, setStyle] = useState(false);
  const [tab, setTab] = useState<'topics' | 'notes'>('topics');
  const [noteTopic, setNoteTopic] = useState('');
  const noteCount = useStore((s) => s.notes.filter((n) => n.subjectId === subject.id).length);
  const doneTopics = topics.filter((t) => t.done).length;

  return (
    <div className="subject-detail" style={{ ['--c' as string]: subject.color }}>
      <button className="link" onClick={back}><ArrowLeft size={16} /> All subjects</button>

      <header className="detail-head">
        <button className="icon-btn" onClick={() => setStyle(true)} title="Change icon and colour"><SubjectIcon subject={subject} size={64} /></button>
        <div className="grow">
          <input className="title-input" value={subject.name} onChange={(e) => updateSubject(subject.id, { name: e.target.value })} />
          <div className="row">
            <Bar pct={topics.length ? doneTopics / topics.length : 0} color={subject.color} />
            <small className="muted nowrap">{doneTopics}/{topics.length} topics done</small>
          </div>
        </div>
        <Menu>
          {(close) => (
            <>
              <button onClick={() => { setStyle(true); close(); }}>Icon & colour</button>
              <hr />
              <button
                className="danger"
                onClick={() => {
                  if (confirm(`Delete ${subject.name} with all its topics, tasks and problems?`)) {
                    deleteSubject(subject.id);
                    back();
                  }
                }}
              >
                Delete subject
              </button>
            </>
          )}
        </Menu>
      </header>

      <Seg
        value={tab}
        onChange={setTab}
        options={[
          { value: 'topics', label: <><BookMarked size={15} strokeWidth={2.5} /> Topics · {topics.length}</> },
          { value: 'notes', label: <><NotebookPen size={15} strokeWidth={2.5} /> Notes · {noteCount}</> },
        ]}
      />

      {tab === 'notes' ? (
        <NotesPanel subject={subject} topicFilter={noteTopic} setTopicFilter={setNoteTopic} />
      ) : (
      <section className="topic-list">
        {topics.map((t) => <TopicRow key={t.id} topic={t} />)}
        <form
          className="topic-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (topicName.trim()) addTopic(subject.id, topicName.trim());
            setTopicName('');
          }}
        >
          <Plus size={16} />
          <input value={topicName} onChange={(e) => setTopicName(e.target.value)} placeholder="Add a topic and press Enter" />
        </form>
      </section>
      )}

      {style && (
        <Sheet title="Icon & colour" onClose={() => setStyle(false)}>
          <div className="icon-grid">
            {Object.entries(SUBJECT_ICONS).map(([key, Icon]) => (
              <button key={key} className={key === subject.icon ? 'on' : ''} style={{ ['--c' as string]: subject.color }} onClick={() => updateSubject(subject.id, { icon: key })} aria-label={key}>
                <Icon size={22} strokeWidth={2.4} />
              </button>
            ))}
          </div>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c} className={c === subject.color ? 'on' : ''} style={{ background: c }} onClick={() => updateSubject(subject.id, { color: c })} aria-label="Colour" />
            ))}
          </div>
          <div className="row end"><button className="primary" onClick={() => setStyle(false)}>Done</button></div>
        </Sheet>
      )}
    </div>
  );
}

function TopicRow({ topic }: { topic: Topic }) {
  const tasks = useStore((s) => s.tasks).filter((t) => t.topicId === topic.id);
  const notes = useStore((s) => s.notes).filter((n) => n.topicId === topic.id).length;
  const { updateTopic, deleteTopic } = useStore.getState();
  const [adding, setAdding] = useState(false);
  const [rating, setRating] = useState(false);
  const [recap, setRecap] = useState(false);
  const done = tasks.filter((t) => t.status === 'done').length;

  return (
    <div className={`topic ${topic.done ? 'done' : ''}`}>
      <button className="tick" onClick={() => updateTopic(topic.id, { done: !topic.done })} aria-label="Topic finished">{topic.done ? '✓' : ''}</button>
      <div className="grow topic-main">
        <span className="topic-name">{topic.name}</span>
        <small className="muted">{tasks.length ? `${done}/${tasks.length} tasks` : 'no tasks yet'}{notes ? ` · ${notes} note${notes === 1 ? '' : 's'}` : ''}</small>
      </div>
      <button className="face-btn" onClick={() => setRating(true)} title="How well do you know it?">
        <Hearts value={topic.confidence} />
      </button>
      <div className="topic-actions">
        <button className="ghost sm" onClick={() => setAdding(true)}><Plus size={14} /> Task</button>
        <button className={`ghost sm ${notes ? 'has' : ''}`} onClick={() => setRecap(true)} title="Read and add notes for this topic"><NotebookPen size={14} /> Recap{notes ? ` · ${notes}` : ''}</button>
        <button className="ghost round sm" onClick={() => deleteTopic(topic.id)} title="Delete topic" aria-label="Delete topic"><Trash2 size={15} /></button>
      </div>

      {recap && <TopicRecap topicId={topic.id} onClose={() => setRecap(false)} />}
      {rating && (
        <Sheet title={`How well do you know ${topic.name}?`} onClose={() => setRating(false)}>
          <Hearts value={topic.confidence} onChange={(n) => { updateTopic(topic.id, { confidence: n }); setRating(false); }} labels />
        </Sheet>
      )}
      {adding && (
        <Sheet title={`New task · ${topic.name}`} onClose={() => setAdding(false)}>
          <TaskEditor defaults={{ subjectId: topic.subjectId, topicId: topic.id, title: topic.name }} onDone={() => setAdding(false)} />
        </Sheet>
      )}
    </div>
  );
}
