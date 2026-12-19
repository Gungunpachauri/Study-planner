import { NotebookPen, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { TopicRecap } from '../../components/notes/TopicRecap';
import { Hearts, Sheet } from '../../components/kit';
import { TaskEditor } from '../../components/tasks/TaskEditor';
import type { Topic } from '../../logic/types';
import { useStore } from '../../store/store';

export function TopicRow({ topic }: { topic: Topic }) {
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
