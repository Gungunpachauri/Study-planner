import { ArrowRight, CalendarHeart, Check, Flame, FolderClock, NotebookPen, Pencil, Play, RotateCcw, Sparkles, Sprout, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MochiSays } from '../../components/Mochi';
import { TopicRecap } from '../../components/notes/TopicRecap';
import { SubjectIcon } from '../../components/icons';
import { Empty, Ring, Sheet } from '../../components/kit';
import { FinishSheet } from '../../components/tasks/FinishSheet';
import { Steps } from '../../components/tasks/Steps';
import { QuickAdd } from '../../components/tasks/QuickAdd';
import { TaskEditor } from '../../components/tasks/TaskEditor';
import { TaskItem } from '../../components/tasks/TaskItem';
import { TaskMenu } from '../../components/tasks/TaskMenu';
import { addDays, fmtDay, fmtMin, greeting, todayStr } from '../../logic/dates';
import { streak, taskMinutes } from '../../logic/insights';
import { focusLength } from '../../logic/plan';
import type { Tab } from '../../logic/types';
import { useBuddyName, useStore } from '../../store/store';
import { TellMochi } from './TellMochi';

const QUOTES = [
  'Small steps every day add up to big results.',
  'You don’t have to be great to start, but you have to start to be great.',
  'One problem at a time. One topic at a time.',
  'Consistency beats intensity.',
  'Future you will thank you for today.',
  'Rest is part of the plan — come back stronger.',
  'Hard problems are just patterns you haven’t met yet.',
  'Done is better than perfect.',
];

export function TodayView({ go, showWeekOf }: { go: (t: Tab) => void; showWeekOf: (date: string) => void }) {
  const { tasks, subjects, problems, settings, focus } = useStore();
  const buddy = useBuddyName();
  const moveTask = useStore((s) => s.moveTask);
  const startFocus = useStore((s) => s.startFocus);
  const today = todayStr();
  const [finishing, setFinishing] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [recap, setRecap] = useState<string | null>(null);
  const quote = useMemo(() => QUOTES[new Date().getDate() % QUOTES.length], []);

  if (!subjects.length) {
    return (
      <div className="welcome">
        <MochiSays mood="cheer" size={130}>Hi! I’m {buddy}. I’ll study with you!</MochiSays>
        <h1>Let’s set up your planner</h1>
        <p>Add the subjects you’re preparing for — like DSA and Gen AI — then plan your days and watch your progress grow.</p>
        <button className="primary lg" onClick={() => go('subjects')}>
          Add my subjects <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  const order = (id: string) => subjects.findIndex((s) => s.id === id);
  const todo = tasks.filter((t) => t.date === today && t.status === 'todo').sort((a, b) => order(a.subjectId) - order(b.subjectId));
  const done = tasks.filter((t) => t.status === 'done' && (t.doneDate === today || t.date === today));
  const waiting = tasks.filter((t) => t.status === 'todo' && t.date && t.date < today);
  const tomorrow = tasks.filter((t) => t.date === addDays(today, 1));
  const redo = problems.filter((p) => p.redo).length;
  const studied = done.filter((t) => t.doneDate === today).reduce((a, t) => a + taskMinutes(t), 0);
  const left = todo.reduce((a, t) => a + t.estimateMin, 0);
  const { days } = streak(tasks, today, settings.startDate);
  const next = todo[0];
  const nextSubject = subjects.find((s) => s.id === next?.subjectId);
  const editTask = tasks.find((t) => t.id === editing);
  const finishTask = tasks.find((t) => t.id === finishing);
  const total = todo.length + done.filter((t) => t.date === today).length;
  const hour = new Date().getHours();
  const mood = total > 0 && todo.length === 0 ? 'cheer' : hour >= 23 || hour < 5 ? 'sleep' : total === 0 ? 'think' : 'happy';
  const freshTomorrow = settings.startDate && today < settings.startDate;

  return (
    <div className="today">
      <div className="today-main">
        <header className="page-head today-head">
          <div className="grow">
            <div className="eyebrow">{fmtDay(today, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            <h1>
              {greeting()}
              {settings.name ? `, ${settings.name}` : ''}
            </h1>
            <p className="sub">
              {total === 0
                ? `Nothing planned yet — tell ${buddy} what you want to do.`
                : todo.length === 0
                  ? 'You finished everything you planned today. So proud of you!'
                  : `${todo.length} task${todo.length === 1 ? '' : 's'} to go · about ${fmtMin(left)} of study left.`}
            </p>
          </div>
          <MochiSays mood={mood} size={84}>{mood === 'sleep' ? 'It’s late… don’t forget to rest!' : quote}</MochiSays>
        </header>

        {freshTomorrow && (
          <section className="fresh-banner">
            <span className="badge mint"><Sprout size={22} strokeWidth={2.4} /></span>
            <div className="grow">
              <strong>Your fresh start begins {fmtDay(settings.startDate, { weekday: 'long' })}!</strong>
              <p>Plan tomorrow now so you can jump right in. Your streak and stats count from then.</p>
            </div>
            <button className="primary" onClick={() => showWeekOf(settings.startDate)}>Plan tomorrow</button>
          </section>
        )}

        {next && (
          <section className="up-next" style={{ ['--c' as string]: nextSubject?.color }}>
            <div className="up-next-head">
              <div className="up-next-label"><Sparkles size={14} strokeWidth={2.6} /> {focus?.taskId === next.id ? 'In focus now' : 'Up next'}</div>
              <span className="grow" />
              <button className="sm" onClick={() => setEditing(next.id)}><Pencil size={14} strokeWidth={2.5} /> Edit</button>
              <TaskMenu task={next} onEdit={() => setEditing(next.id)} />
            </div>
            <div className="up-next-title">{next.title}</div>
            <div className="up-next-meta">
              <SubjectIcon subject={nextSubject} size={24} /> {nextSubject?.name} · {fmtMin(next.estimateMin)}
            </div>
            <Steps key={next.id} task={next} limit={5} />
            <div className="row">
              {focus?.taskId === next.id ? (
                <button className="primary lg" onClick={() => useStore.getState().minimizeFocus(false)}>
                  <Play size={18} fill="currentColor" /> Open timer
                </button>
              ) : (
                <button className="primary lg" onClick={() => startFocus(next.id)}>
                  <Play size={18} fill="currentColor" /> Start focus · {fmtMin(focusLength(next, settings.focusMin))}
                </button>
              )}
              <button className="lg" onClick={() => setFinishing(next.id)}>
                <Check size={18} /> Done
              </button>
              {next.topicId && (
                <button className="lg" onClick={() => setRecap(next.topicId)}>
                  <NotebookPen size={18} /> Recap
                </button>
              )}
            </div>
          </section>
        )}

        <TellMochi />

        <QuickAdd date={today} placeholder="Or add one task…" />

        {waiting.length > 0 && (
          <section className="waiting">
            <span className="badge lav"><FolderClock size={20} strokeWidth={2.4} /></span>
            <div className="grow">
              <strong>{waiting.length} task{waiting.length === 1 ? '' : 's'} waiting from earlier days</strong>
              <p>No stress — bring them into today, or reschedule them on the Week page.</p>
            </div>
            <div className="row">
              <button className="ghost" onClick={() => go('week')}>Reschedule</button>
              <button className="primary" onClick={() => waiting.forEach((t) => moveTask(t.id, today))}>Bring to today</button>
            </div>
          </section>
        )}

        {todo.length > 0 && (
          <section className="list">
            {todo.slice(next ? 1 : 0).map((t) => <TaskItem key={t.id} task={t} />)}
          </section>
        )}

        {total === 0 && waiting.length === 0 && (
          <Empty icon={CalendarHeart} title="A blank page">
            <p className="muted">Tell {buddy} your plan above, or plan your whole week at once.</p>
            <button className="ghost" onClick={() => go('week')}>Plan my week <ArrowRight size={16} /></button>
          </Empty>
        )}

        {done.length > 0 && (
          <section className="list done-list">
            <button className="link" onClick={() => setShowDone(!showDone)}>
              {showDone ? 'Hide' : 'Show'} {done.length} finished task{done.length === 1 ? '' : 's'}
            </button>
            {showDone && done.map((t) => <TaskItem key={t.id} task={t} />)}
          </section>
        )}
      </div>

      <aside className="today-side">
        <section className="card goal-card">
          <Ring pct={studied / Math.max(1, settings.dailyGoalMin)} size={132} stroke={12}>
            <div className="ring-big">{fmtMin(studied)}</div>
            <div className="ring-small">of {fmtMin(settings.dailyGoalMin)}</div>
          </Ring>
          <div>
            <h3><Target size={17} strokeWidth={2.6} /> Daily goal</h3>
            <p className="muted">
              {studied >= settings.dailyGoalMin
                ? 'Goal reached. Anything more is a bonus!'
                : `${fmtMin(settings.dailyGoalMin - studied)} to go.`}
            </p>
          </div>
        </section>

        <section className="card stat-row">
          <div><strong><Check size={18} strokeWidth={3} className="done-ico" /> {done.filter((t) => t.doneDate === today).length}</strong><small>done today</small></div>
          <div><strong><Flame size={18} strokeWidth={2.6} className="flame" /> {days}</strong><small>day streak</small></div>
          <div><strong><RotateCcw size={16} strokeWidth={2.6} className="redo-ico" /> {redo}</strong><small>to redo</small></div>
        </section>

        {tomorrow.length > 0 && (
          <section className="card">
            <h3>Tomorrow</h3>
            <ul className="mini-list">
              {tomorrow.slice(0, 5).map((t) => {
                const s = subjects.find((x) => x.id === t.subjectId);
                return <li key={t.id}><SubjectIcon subject={s} size={20} />{t.title}</li>;
              })}
              {tomorrow.length > 5 && <li className="muted">+{tomorrow.length - 5} more</li>}
            </ul>
          </section>
        )}

      </aside>

      {recap && <TopicRecap topicId={recap} onClose={() => setRecap(null)} />}
      {editTask && (
        <Sheet title="Edit task" onClose={() => setEditing(null)}>
          <TaskEditor key={editTask.id} task={editTask} onDone={() => setEditing(null)} />
        </Sheet>
      )}
      {finishTask && <FinishSheet task={finishTask} onClose={() => setFinishing(null)} />}
    </div>
  );
}
