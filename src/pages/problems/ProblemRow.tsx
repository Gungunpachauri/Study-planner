import { ExternalLink, Pin, RotateCcw, Trash2 } from 'lucide-react';
import { fmtDay } from '../../logic/dates';
import { DIFFICULTY, type Problem, PROBLEM_STATUS } from '../../logic/types';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { StatusIcon } from './StatusIcon';

export function ProblemRow({ p, edit }: { p: Problem; edit: () => void }) {
  const topic = useStore((s) => s.topics.find((t) => t.id === p.topicId));
  const { updateProblem, deleteProblem, problemToTask } = useStore.getState();
  const d = DIFFICULTY[p.difficulty];
  return (
    <div className={`prob ${p.redo ? 'is-redo' : ''}`}>
      <span className="diff" style={{ ['--c' as string]: d.color }}>{d.label}</span>
      <div className="grow prob-main" onClick={edit}>
        <div className="prob-title">
          {p.title}
          {p.link && (
            <a href={p.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Open problem">
              <ExternalLink size={13} />
            </a>
          )}
        </div>
        <small className="muted">
          <StatusIcon status={p.status} /> {PROBLEM_STATUS[p.status].label}
          {topic && ` · ${topic.name}`} · {fmtDay(p.date, { day: 'numeric', month: 'short' })}
        </small>
      </div>
      <button
        className={`pill sm ${p.redo ? 'on redo' : ''}`}
        onClick={() => updateProblem(p.id, { redo: !p.redo })}
        title="Flag to redo later"
      >
        <RotateCcw size={12} /> {p.redo ? 'Redo' : 'Redo?'}
      </button>
      {p.redo && (
        <button
          className="ghost sm"
          onClick={() => {
            problemToTask(p.id);
            toast({ icon: Pin, text: 'Added to today’s tasks' });
          }}
        >
          + Today
        </button>
      )}
      <button className="ghost round sm" onClick={() => deleteProblem(p.id)} aria-label="Delete"><Trash2 size={14} /></button>
    </div>
  );
}
