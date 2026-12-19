import { RotateCcw } from 'lucide-react';
import { addDays, todayStr } from '../../logic/dates';
import type { Task } from '../../logic/types';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { Menu } from '../Menu';

/** Everything you can do with a task, behind the three dots. */
export function TaskMenu({ task, onEdit }: { task: Task; onEdit: () => void }) {
  const st = useStore.getState();
  const today = todayStr();
  const done = task.status === 'done';

  const remove = () => {
    const t = st.deleteTask(task.id);
    if (t) toast({ text: 'Task deleted', action: { label: 'Undo', run: () => useStore.getState().restoreTask(t) } });
  };

  return (
    <Menu>
      {(close) => (
        <>
          <button onClick={() => { onEdit(); close(); }}>Edit</button>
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
  );
}
