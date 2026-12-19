import { ChevronDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { fmtMin, todayStr } from '../../logic/dates';
import { parsePlan } from '../../logic/plan';
import { useStore } from '../../store/store';
import { Sheet } from '../kit';
import { SubjectPicker } from './SubjectPicker';
import { TaskEditor } from './TaskEditor';

/** One-line add: type, check the category, press Enter. */
export function QuickAdd({ date, placeholder = 'Add a task…' }: { date: string | null; placeholder?: string }) {
  const subjects = useStore((s) => s.subjects);
  const topics = useStore((s) => s.topics);
  const [title, setTitle] = useState('');
  /** undefined = not chosen, so the title decides. */
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const [est, setEst] = useState(25);
  const [more, setMore] = useState(false);
  const [active, setActive] = useState(false);

  // "revise trees" belongs to DSA; "gym" belongs to nothing known, so it goes to General.
  const guess = chosen === undefined && title.trim() ? parsePlan(title, { subjects, topics, today: todayStr() })[0] : undefined;
  const subjectId = chosen === undefined ? (guess?.subjectId ?? null) : chosen;
  const topicId = guess?.topicId ?? null;
  const open = active || !!title;

  const reset = () => {
    setTitle('');
    setChosen(undefined);
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const st = useStore.getState();
    st.addTask({ subjectId: st.subjectOrGeneral(subjectId), topicId, title: title.trim(), estimateMin: est, date });
    reset();
  };

  return (
    <>
      <form
        className={`quick ${open ? 'open' : ''}`}
        onSubmit={add}
        onFocus={() => setActive(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setActive(false)}
        style={{ ['--c' as string]: subjects.find((s) => s.id === subjectId)?.color ?? 'var(--pink)' }}
      >
        <div className="quick-row">
          <Plus size={18} className="quick-plus" />
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={placeholder} />
          {title && <button className="primary sm" type="submit">Add</button>}
        </div>
        {open && (
          <div className="quick-opts">
            <SubjectPicker small value={subjectId} onChange={setChosen} />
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
      </form>
      {/* Outside the form: saving in here must not submit the quick add too. */}
      {more && (
        <Sheet title="New task" onClose={() => setMore(false)}>
          <TaskEditor defaults={{ title, date, topicId, subjectId: subjectId ?? undefined, estimateMin: est }} onDone={() => { setMore(false); reset(); }} />
        </Sheet>
      )}
    </>
  );
}
