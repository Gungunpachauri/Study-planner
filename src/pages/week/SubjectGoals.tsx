import { X } from 'lucide-react';
import { useState } from 'react';
import { SubjectIcon } from '../../components/icons';
import { Ring } from '../../components/kit';
import type { Goal, Subject } from '../../logic/types';
import { useStore } from '../../store/store';

export function SubjectGoals({ subject, ws, pct, line, goals }: { subject: Subject; ws: string; pct: number; line: string; goals: Goal[] }) {
  const { addGoal, toggleGoal, deleteGoal } = useStore.getState();
  const [text, setText] = useState('');
  return (
    <div className="subject-goals" style={{ ['--c' as string]: subject.color }}>
      <div className="row">
        <Ring pct={pct} size={52} stroke={6} color={subject.color}>
          <SubjectIcon subject={subject} size={34} />
        </Ring>
        <div>
          <strong>{subject.name}</strong>
          <small className="muted block">{line}</small>
        </div>
      </div>
      <ul className="goals">
        {goals.map((g) => (
          <li key={g.id} className={g.done ? 'done' : ''}>
            <button className="tick" onClick={() => toggleGoal(g.id)} aria-label="Toggle goal">{g.done ? '✓' : ''}</button>
            <span>{g.text}</span>
            <button className="ghost round xs" onClick={() => deleteGoal(g.id)} aria-label="Remove goal"><X size={12} /></button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) addGoal(ws, subject.id, text.trim());
          setText('');
        }}
      >
        <input className="goal-input" value={text} onChange={(e) => setText(e.target.value)} placeholder={goals.length ? '+ another goal' : '+ Set a goal for this week'} />
      </form>
    </div>
  );
}
