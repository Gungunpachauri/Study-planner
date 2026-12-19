import { Check } from 'lucide-react';
import type { Task } from '../../logic/types';
import { useStore } from '../../store/store';

/** A task's subtopics, each with its own tick. */
export function Steps({ task }: { task: Task }) {
  const toggleStep = useStore((s) => s.toggleStep);
  if (!task.steps?.length) return null;
  return (
    <ul className="steps">
      {task.steps.map((s, i) => (
        <li key={i}>
          <button type="button" role="checkbox" aria-checked={s.done} className={s.done ? 'done' : ''} onClick={() => toggleStep(task.id, i)}>
            <span className="step-box">{s.done && <Check size={12} strokeWidth={3.5} />}</span>
            <span>{s.text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export const stepsDone = (t: Task) => `${t.steps?.filter((s) => s.done).length ?? 0}/${t.steps?.length ?? 0}`;
