import { CircleCheck, PartyPopper } from 'lucide-react';
import { useState } from 'react';
import { confetti } from '../../lib/fx';
import { fmtMin, todayStr } from '../../logic/dates';
import type { Task } from '../../logic/types';
import { cheer } from '../../store/cheer';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { Hearts, Sheet } from '../kit';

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
    cheer();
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
