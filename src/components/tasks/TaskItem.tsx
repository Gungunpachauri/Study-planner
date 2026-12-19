import { Check, ListChecks, NotebookPen, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { addDays, fmtDay, fmtMin, todayStr } from '../../logic/dates';
import type { Task } from '../../logic/types';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { Menu } from '../Menu';
import { TopicRecap } from '../notes/TopicRecap';
import { KindTag, SubjectIcon } from '../icons';
import { Sheet } from '../kit';
import { FinishSheet } from './FinishSheet';
import { Steps, stepsDone } from './Steps';
import { TaskEditor } from './TaskEditor';

export function TaskItem({ task, compact, showDate, draggable }: { task: Task; compact?: boolean; showDate?: boolean; draggable?: boolean }) {
  const subject = useStore((s) => s.subjects.find((x) => x.id === task.subjectId));
  const topic = useStore((s) => s.topics.find((x) => x.id === task.topicId));
  const focusing = useStore((s) => s.focus?.taskId === task.id);
  const [finishing, setFinishing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [recap, setRecap] = useState(false);
  const [open, setOpen] = useState(false);
  const noteCount = useStore((s) => (task.topicId ? s.notes.filter((n) => n.topicId === task.topicId).length : 0));
  const done = task.status === 'done';
  const today = todayStr();
  const color = subject?.color ?? 'var(--pink)';
  const st = useStore.getState();

  const remove = () => {
    const t = st.deleteTask(task.id);
    if (t) toast({ text: 'Task deleted', action: { label: 'Undo', run: () => useStore.getState().restoreTask(t) } });
  };

  return (
    <div
      className={`task ${done ? 'done' : ''} ${compact ? 'compact' : ''} ${focusing ? 'focusing' : ''}`}
      style={{ ['--c' as string]: color }}
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/task', task.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <button
        className="check"
        onClick={() => (done ? st.reopenTask(task.id) : setFinishing(true))}
        aria-label={done ? 'Mark as not done' : 'Mark as done'}
      >
        <Check size={compact ? 12 : 14} strokeWidth={3} />
      </button>
      <div className="task-body" onClick={() => setEditing(true)}>
        <div className="task-title">{task.title}</div>
        <div className="task-meta">
          {!compact && (
            <span className="subj">
              <SubjectIcon subject={subject} size={18} /> {subject?.name}
            </span>
          )}
          {topic && !compact && <span>{topic.name}</span>}
          <span>
            {done && task.spentMin != null ? fmtMin(task.spentMin) : fmtMin(task.estimateMin)}
            {task.focusMin > 0 && !done && ` · ${fmtMin(task.focusMin)} focused`}
          </span>
          {task.kind !== 'learn' && <KindTag kind={task.kind} />}
          {showDate && task.date && <span>{fmtDay(task.date)}</span>}
          {!!task.steps?.length && (
            <button
              type="button"
              className={`steps-toggle ${open ? 'on' : ''}`}
              aria-expanded={open}
              title={open ? 'Hide subtopics' : 'Show subtopics'}
              onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
            >
              <ListChecks size={13} strokeWidth={2.6} /> {stepsDone(task)} subtopics
            </button>
          )}
        </div>
        {open && <div onClick={(e) => e.stopPropagation()}><Steps task={task} /></div>}
      </div>
      <div className="task-actions">
        {topic && (
          <button className={`ghost round sm recap-btn ${noteCount ? 'has' : ''}`} onClick={() => setRecap(true)} title={`Recap ${topic.name}`} aria-label={`Notes for ${topic.name}`}>
            <NotebookPen size={15} />
            {noteCount > 0 && <span className="recap-count">{noteCount}</span>}
          </button>
        )}
        {!done && (
          <button className="ghost round sm play" onClick={() => st.startFocus(task.id)} title="Start focus timer" aria-label="Start focus timer">
            <Play size={14} fill="currentColor" />
          </button>
        )}
        <Menu>
          {(close) => (
            <>
              <button onClick={() => { setEditing(true); close(); }}>Edit</button>
              {!done && task.date !== today && <button onClick={() => { st.moveTask(task.id, today); close(); }}>Do it today</button>}
              {!done && (
                <button onClick={() => { st.moveTask(task.id, addDays(task.date && task.date >= today ? task.date : today, 1)); close(); }}>
                  Push to next day
                </button>
              )}
              {!done && task.date && <button onClick={() => { st.moveTask(task.id, null); close(); }}>Move to Someday</button>}
              <button onClick={() => { st.scheduleRevisions(task.id); toast({ icon: RotateCcw, text: 'Revisions added for 1, 3, 7 and 21 days from now' }); close(); }}>
                Plan revisions
              </button>
              <hr />
              <button className="danger" onClick={remove}>Delete</button>
            </>
          )}
        </Menu>
      </div>
      {recap && topic && <TopicRecap topicId={topic.id} onClose={() => setRecap(false)} />}
      {finishing && <FinishSheet task={task} onClose={() => setFinishing(false)} />}
      {editing && (
        <Sheet title="Edit task" onClose={() => setEditing(false)}>
          <TaskEditor task={task} onDone={() => setEditing(false)} />
        </Sheet>
      )}
    </div>
  );
}
