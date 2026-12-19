import { ArrowLeft, BookMarked, NotebookPen, Plus } from 'lucide-react';
import { useState } from 'react';
import { Menu } from '../../components/Menu';
import { SUBJECT_ICONS, SubjectIcon } from '../../components/icons';
import { Bar, Seg, Sheet } from '../../components/kit';
import { COLORS, type Subject } from '../../logic/types';
import { useStore } from '../../store/store';
import { NotesPanel } from './NotesPanel';
import { TopicRow } from './TopicRow';

export function SubjectDetail({ subject, back }: { subject: Subject; back: () => void }) {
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
