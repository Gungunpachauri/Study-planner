import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { Task } from '../../logic/types';
import { useStore } from '../../store/store';

/** A task's subtopics, each with its own tick. With `limit`, a long list starts short. */
export function Steps({ task, limit }: { task: Task; limit?: number }) {
  const toggleStep = useStore((s) => s.toggleStep);
  const [all, setAll] = useState(false);
  const steps = task.steps ?? [];
  // Where the short list starts. Kept still while ticking, so nothing jumps.
  const [from] = useState(() => Math.max(0, Math.min(steps.findIndex((s) => !s.done), steps.length - (limit ?? 0))));
  if (!steps.length) return null;
  const isLong = limit !== undefined && steps.length > limit + 1;
  const shown = steps.map((s, i) => ({ ...s, i })).filter((s) => !isLong || all || (s.i >= from && s.i < from + limit));

  return (
    <>
      <ul className="steps">
        {shown.map((s) => (
          <li key={s.i}>
            <button type="button" role="checkbox" aria-checked={s.done} className={s.done ? 'done' : ''} onClick={() => toggleStep(task.id, s.i)}>
              <span className="step-box">{s.done && <Check size={12} strokeWidth={3.5} />}</span>
              <span>{s.text}</span>
            </button>
          </li>
        ))}
      </ul>
      {isLong && (
        <button type="button" className="sm steps-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {all ? 'Show fewer' : `Show all ${steps.length} subtopics`}
        </button>
      )}
    </>
  );
}

export const stepsDone = (t: Task) => `${t.steps?.filter((s) => s.done).length ?? 0}/${t.steps?.length ?? 0}`;
