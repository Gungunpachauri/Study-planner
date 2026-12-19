import { useState } from 'react';
import { toSteps } from '../../logic/plan';
import { addDays, fmtMin, todayStr } from '../../logic/dates';
import { type Kind, KINDS, type Task } from '../../logic/types';
import { useStore } from '../../store/store';
import { KIND_ICON } from '../icons';
import { Seg } from '../kit';
import { SubjectPicker } from './SubjectPicker';

const DURATIONS = [15, 25, 45, 60, 90];

/** Full add / edit form. */
export function TaskEditor({ task, defaults, onDone }: { task?: Task; defaults?: Partial<Task>; onDone: () => void }) {
  const topics = useStore((s) => s.topics);
  const init = { ...defaults, ...task };
  const [subjectId, setSubjectId] = useState<string | null>(init.subjectId ?? null);
  const [topicId, setTopicId] = useState(init.topicId ?? '');
  const [title, setTitle] = useState(init.title ?? '');
  const [kind, setKind] = useState<Kind>(init.kind ?? 'learn');
  const [est, setEst] = useState(init.estimateMin ?? 25);
  const [date, setDate] = useState(init.date ?? '');
  const [steps, setSteps] = useState(init.steps?.map((s) => s.text).join('\n') ?? '');
  const [notes, setNotes] = useState(init.notes ?? '');
  const myTopics = topics.filter((t) => t.subjectId === subjectId);
  const today = todayStr();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const topic = myTopics.find((t) => t.id === topicId);
    const st = useStore.getState();
    const fields = {
      subjectId: st.subjectOrGeneral(subjectId),
      topicId: topic ? topic.id : null,
      title: title.trim() || topic?.name || 'Study session',
      kind,
      estimateMin: Math.max(5, est),
      // Subtopics that were already ticked stay ticked.
      steps: toSteps(steps.split('\n')).map((s) => ({ ...s, done: !!init.steps?.some((x) => x.done && x.text === s.text) })),
      notes,
    };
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
      <input className="big-input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What will you do?" />

      <div className="field">
        <span className="label">Subject or category</span>
        <div className="pills">
          <SubjectPicker value={subjectId} onChange={(id) => { setSubjectId(id); setTopicId(''); }} />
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
        <span className="label">Subtopics, one per line</span>
        <textarea rows={Math.min(8, Math.max(2, steps.split('\n').length))} value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="e.g. Lists&#10;Dictionaries" />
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
