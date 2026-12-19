import { ChevronDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { fmtMin } from '../../logic/dates';
import { useStore } from '../../store/store';
import { SubjectIcon } from '../icons';
import { Sheet } from '../kit';
import { TaskEditor } from './TaskEditor';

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
