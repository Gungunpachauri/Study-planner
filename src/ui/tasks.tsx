import { Check, ChevronDown, CircleCheck, MoreHorizontal, NotebookPen, PartyPopper, Play, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { addDays, fmtDay, fmtMin, todayStr } from '../logic/dates';
import { KINDS, type Kind, type Task } from '../logic/types';
import { useStore } from '../store/store';
import { toast } from '../store/toast';
import { confetti } from './fx';
import { KIND_ICON, KindTag, SubjectIcon } from './icons';
import { Hearts, Seg, Sheet } from './kit';
import { TopicRecap } from './TopicRecap';

/** A small pop-up menu that closes when you click elsewhere. */
export function Menu({ children, label = 'More' }: { children: (close: () => void) => ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="ghost round sm" onClick={() => setOpen(!open)} aria-label={label}>
        <MoreHorizontal size={16} />
      </button>
      {open && <div className="menu">{children(() => setOpen(false))}</div>}
    </div>
  );
}

export function TaskItem({ task, compact, showDate, draggable }: { task: Task; compact?: boolean; showDate?: boolean; draggable?: boolean }) {
  const subject = useStore((s) => s.subjects.find((x) => x.id === task.subjectId));
  const topic = useStore((s) => s.topics.find((x) => x.id === task.topicId));
  const focusing = useStore((s) => s.focus?.taskId === task.id);
  const [finishing, setFinishing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [recap, setRecap] = useState(false);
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
        </div>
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

/** Shown when you tick a task off. */
export function FinishSheet({ task, onClose }: { task: Task; onClose: () => void }) {
  const topic = useStore((s) => s.topics.find((x) => x.id === task.topicId));
  const [spent, setSpent] = useState(task.focusMin || task.estimateMin);
  const [conf, setConf] = useState<number | null>(topic?.confidence ?? null);
  const [revise, setRevise] = useState(task.kind === 'learn' && !!topic);

  const save = () => {
    const st = useStore.getState();
    if (st.focus?.taskId === task.id) st.endFocus();
    st.completeTask(task.id, { spentMin: spent, confidence: conf });
    if (revise) st.scheduleRevisions(task.id);
    const today = todayStr();
    const left = useStore.getState().tasks.filter((t) => t.date === today && t.status === 'todo').length;
    const total = useStore.getState().tasks.filter((t) => t.date === today).length;
    if (task.date === today && left === 0 && total >= 2) {
      confetti();
      toast({ icon: PartyPopper, text: 'Everything planned for today is done. So proud of you!' });
    } else {
      toast({ icon: CircleCheck, text: `Nice! ${fmtMin(spent)} logged.` });
    }
    onClose();
  };

  return (
    <Sheet title="Yay, nice work!" onClose={onClose}>
      <p className="lead">{task.title}</p>
      <div className="field">
        <span className="label">How long did it take?</span>
        <div className="stepper">
          <button type="button" onClick={() => setSpent(Math.max(0, spent - 5))}>−</button>
          <strong>{fmtMin(spent)}</strong>
          <button type="button" onClick={() => setSpent(spent + 5)}>+</button>
        </div>
        {task.focusMin > 0 && <small className="muted">Focus timer logged {fmtMin(task.focusMin)}</small>}
      </div>
      {topic && (
        <div className="field">
          <span className="label">How well do you know <b>{topic.name}</b> now?</span>
          <Hearts value={conf} onChange={setConf} labels />
        </div>
      )}
      {topic && (
        <label className="toggle">
          <input type="checkbox" checked={revise} onChange={(e) => setRevise(e.target.checked)} />
          <span />
          Remind me to revise it (in 1, 3, 7 and 21 days)
        </label>
      )}
      <div className="row end">
        <button className="ghost" onClick={onClose}>Cancel</button>
        <button className="primary" onClick={save}>Mark as done</button>
      </div>
    </Sheet>
  );
}

const DURATIONS = [15, 25, 45, 60, 90];

/** Full add / edit form. */
export function TaskEditor({ task, defaults, onDone }: { task?: Task; defaults?: Partial<Task>; onDone: () => void }) {
  const subjects = useStore((s) => s.subjects);
  const topics = useStore((s) => s.topics);
  const init = { ...defaults, ...task };
  const [subjectId, setSubjectId] = useState(init.subjectId ?? subjects[0]?.id ?? '');
  const [topicId, setTopicId] = useState(init.topicId ?? '');
  const [title, setTitle] = useState(init.title ?? '');
  const [kind, setKind] = useState<Kind>(init.kind ?? 'learn');
  const [est, setEst] = useState(init.estimateMin ?? 25);
  const [date, setDate] = useState(init.date ?? '');
  const [notes, setNotes] = useState(init.notes ?? '');
  const myTopics = topics.filter((t) => t.subjectId === subjectId);
  const today = todayStr();

  if (!subjects.length) return <p className="muted">Add a subject first, on the Subjects page.</p>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = myTopics.find((t) => t.id === topicId);
    const fields = {
      subjectId,
      topicId: topic ? topic.id : null,
      title: title.trim() || topic?.name || 'Study session',
      kind,
      estimateMin: Math.max(5, est),
      notes,
    };
    const st = useStore.getState();
    if (task) {
      st.updateTask(task.id, fields);
      if ((date || null) !== task.date) st.moveTask(task.id, date || null);
    } else {
      st.addTask({ ...fields, date: date || null });
    }
    onDone();
  };

  return (
    <form className="form" onSubmit={submit}>
      <input className="big-input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What will you study?" />

      <div className="field">
        <span className="label">Subject</span>
        <div className="pills">
          {subjects.map((s) => (
            <button
              type="button"
              key={s.id}
              className={`pill ${s.id === subjectId ? 'on' : ''}`}
              style={{ ['--c' as string]: s.color }}
              onClick={() => { setSubjectId(s.id); setTopicId(''); }}
            >
              <SubjectIcon subject={s} size={20} /> {s.name}
            </button>
          ))}
        </div>
      </div>

      {myTopics.length > 0 && (
        <div className="field">
          <span className="label">Topic</span>
          <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">No specific topic</option>
            {myTopics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      )}

      <div className="field">
        <span className="label">Type</span>
        <Seg
          value={kind}
          onChange={setKind}
          options={KINDS.map((k) => {
            const Icon = KIND_ICON[k.id];
            return { value: k.id, label: <><Icon size={15} strokeWidth={2.4} /> {k.label}</> };
          })}
        />
      </div>

      <div className="field">
        <span className="label">How long?</span>
        <div className="pills">
          {DURATIONS.map((d) => (
            <button type="button" key={d} className={`pill ${est === d ? 'on' : ''}`} onClick={() => setEst(d)}>
              {fmtMin(d)}
            </button>
          ))}
          <input className="num" type="number" min={5} step={5} value={est} onChange={(e) => setEst(Number(e.target.value) || 0)} aria-label="Minutes" />
        </div>
      </div>

      <div className="field">
        <span className="label">When?</span>
        <div className="pills">
          <button type="button" className={`pill ${date === today ? 'on' : ''}`} onClick={() => setDate(today)}>Today</button>
          <button type="button" className={`pill ${date === addDays(today, 1) ? 'on' : ''}`} onClick={() => setDate(addDays(today, 1))}>Tomorrow</button>
          <button type="button" className={`pill ${!date ? 'on' : ''}`} onClick={() => setDate('')}>Someday</button>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Pick a day" />
        </div>
      </div>

      <div className="field">
        <span className="label">Notes or links</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
      </div>

      <div className="row end">
        <button type="button" className="ghost" onClick={onDone}>Cancel</button>
        <button className="primary" type="submit">{task ? 'Save' : 'Add task'}</button>
      </div>
    </form>
  );
}

/** One-line add: type, pick a subject, press Enter. */
export function QuickAdd({ date, subjectId: fixedSubject, placeholder = 'Add a task…' }: { date: string | null; subjectId?: string; placeholder?: string }) {
  const subjects = useStore((s) => s.subjects);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(fixedSubject ?? '');
  const [est, setEst] = useState(25);
  const [more, setMore] = useState(false);
  const [focused, setFocused] = useState(false);
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];

  if (!subjects.length) return null;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    useStore.getState().addTask({ subjectId: subject.id, title: title.trim(), estimateMin: est, date });
    setTitle('');
  };

  return (
    <form className={`quick ${focused || title ? 'open' : ''}`} onSubmit={add} style={{ ['--c' as string]: subject.color }}>
      <div className="quick-row">
        <Plus size={18} className="quick-plus" />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={placeholder}
        />
        {title && <button className="primary sm" type="submit">Add</button>}
      </div>
      {(focused || title) && (
        <div className="quick-opts">
          {!fixedSubject &&
            subjects.map((s) => (
              <button
                type="button"
                key={s.id}
                className={`pill sm ${s.id === subject.id ? 'on' : ''}`}
                style={{ ['--c' as string]: s.color }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setSubjectId(s.id)}
              >
                <SubjectIcon subject={s} size={18} /> {s.name}
              </button>
            ))}
          <span className="sep" />
          {[15, 25, 45, 60].map((d) => (
            <button type="button" key={d} className={`pill sm ${est === d ? 'on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => setEst(d)}>
              {fmtMin(d)}
            </button>
          ))}
          <button type="button" className="link sm" onMouseDown={(e) => e.preventDefault()} onClick={() => setMore(true)}>
            More options <ChevronDown size={12} />
          </button>
        </div>
      )}
      {more && (
        <Sheet title="New task" onClose={() => setMore(false)}>
          <TaskEditor defaults={{ title, date, subjectId: subject.id, estimateMin: est }} onDone={() => { setMore(false); setTitle(''); }} />
        </Sheet>
      )}
    </form>
  );
}
