import { CalendarDays, ChevronLeft, ChevronRight, Cloud, Leaf, Plus, X } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { addDays, fmtDay, fmtMin, fmtWeek, fromStr, todayStr, weekDays, weekStartOf } from '../logic/dates';
import { weekStats } from '../logic/insights';
import type { Goal, Subject } from '../logic/types';
import { useStore } from '../store/store';
import { SubjectIcon } from './icons';
import { Empty, Ring } from './kit';
import { QuickAdd, TaskItem } from './tasks';

export function WeekView({ ws, setWs }: { ws: string; setWs: (w: string) => void }) {
  const store = useStore();
  const { subjects, tasks, goals, moveTask } = store;
  const stats = weekStats(store, ws);
  const today = todayStr();
  const [over, setOver] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const someday = tasks.filter((t) => !t.date && t.status === 'todo');
  const order = (id: string) => subjects.findIndex((s) => s.id === id);
  const thisWeek = weekStartOf(today);

  const zone = (key: string, date: string | null) => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(key);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/task');
      if (id) moveTask(id, date);
      setOver(null);
    },
  });

  if (!subjects.length) return <Empty icon={CalendarDays} title="Add a subject first">Then plan your week here.</Empty>;

  return (
    <div className="week">
      <header className="page-head row between wrap">
        <div>
          <div className="eyebrow">Week plan</div>
          <h1>{fmtWeek(ws)}</h1>
        </div>
        <div className="row">
          {ws !== thisWeek && <button className="ghost" onClick={() => setWs(thisWeek)}>This week</button>}
          <button className="ghost round" onClick={() => setWs(addDays(ws, -7))} aria-label="Previous week"><ChevronLeft size={18} /></button>
          <button className="ghost round" onClick={() => setWs(addDays(ws, 7))} aria-label="Next week"><ChevronRight size={18} /></button>
        </div>
      </header>

      <section className="goal-strip">
        {subjects.map((s) => {
          const st = stats.subjects.find((x) => x.subject.id === s.id)!;
          return (
            <SubjectGoals
              key={s.id}
              subject={s}
              ws={ws}
              pct={st.pct}
              line={st.planned ? `${st.done} of ${st.planned} tasks · ${fmtMin(st.doneMin)}` : 'nothing planned yet'}
              goals={goals.filter((g) => g.weekStart === ws && g.subjectId === s.id)}
            />
          );
        })}
      </section>

      <div className="week-grid">
        <div className="days">
          {weekDays(ws).map((d) => {
            const list = tasks
              .filter((t) => t.date === d)
              .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || order(a.subjectId) - order(b.subjectId));
            const min = list.reduce((a, t) => a + t.estimateMin, 0);
            const doneN = list.filter((t) => t.status === 'done').length;
            const date = fromStr(d);
            return (
              <section key={d} className={`day ${d === today ? 'is-today' : ''} ${d < today ? 'past' : ''} ${over === d ? 'over' : ''}`} {...zone(d, d)}>
                <div className="day-date">
                  <span className="dow">{d === today ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                  <span className="dnum">{date.getDate()}</span>
                  {list.length > 0 && <span className="dsum">{doneN}/{list.length}</span>}
                </div>
                <div className="day-body">
                  <div className="day-tasks">
                    {list.map((t) => <TaskItem key={t.id} task={t} compact draggable />)}
                    {list.length === 0 && adding !== d && <span className="day-empty">{d < today ? <><Leaf size={14} /> Rest day</> : <><Cloud size={14} /> Free day</>}</span>}
                  </div>
                  <div className="day-foot">
                    {adding === d ? (
                      <div className="row grow">
                        <QuickAdd date={d} placeholder={`Add to ${fmtDay(d, { weekday: 'long' })}…`} />
                        <button className="ghost round sm" onClick={() => setAdding(null)} aria-label="Close"><X size={14} /></button>
                      </div>
                    ) : (
                      <button className="link sm" onClick={() => setAdding(d)}><Plus size={14} /> Add</button>
                    )}
                    {min > 0 && <span className={`day-min ${min > 360 ? 'heavy' : ''}`}>{fmtMin(min)}{min > 360 ? ' · heavy day' : ''}</span>}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <aside className={`someday ${over === 'someday' ? 'over' : ''}`} {...zone('someday', null)}>
          <h3>Someday</h3>
          <p className="muted sm">Ideas without a day yet. Drag one onto a day to plan it.</p>
          <QuickAdd date={null} placeholder="Add an idea…" />
          <div className="list">
            {someday.map((t) => <TaskItem key={t.id} task={t} compact draggable />)}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SubjectGoals({ subject, ws, pct, line, goals }: { subject: Subject; ws: string; pct: number; line: string; goals: Goal[] }) {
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
