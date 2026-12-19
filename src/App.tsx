import { BookOpen, CalendarDays, ChartColumn, Flame, Puzzle, Settings as Cog, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { setWeekStartDay, todayStr, weekStartOf } from './logic/dates';
import { streak, taskMinutes } from './logic/insights';
import { useStore } from './store/store';
import { Focus } from './ui/Focus';
import { Ring, Toasts } from './ui/kit';
import { Mochi } from './ui/Mochi';
import { ProblemsView } from './ui/ProblemsView';
import { ReviewView } from './ui/ReviewView';
import { SettingsView } from './ui/SettingsView';
import { SubjectsView } from './ui/SubjectsView';
import { TodayView } from './ui/TodayView';
import { WeekView } from './ui/WeekView';

export type Tab = 'today' | 'week' | 'subjects' | 'problems' | 'review' | 'settings';

const NAV: { id: Tab; label: string; icon: typeof Sun; c: string }[] = [
  { id: 'today', label: 'Today', icon: Sun, c: 'var(--pink)' },
  { id: 'week', label: 'Week', icon: CalendarDays, c: 'var(--lemon)' },
  { id: 'subjects', label: 'Subjects', icon: BookOpen, c: 'var(--mint)' },
  { id: 'problems', label: 'Problems', icon: Puzzle, c: 'var(--sky)' },
  { id: 'review', label: 'Review', icon: ChartColumn, c: 'var(--lav)' },
];

export function App() {
  const weekStartDay = useStore((s) => s.settings.weekStartDay);
  setWeekStartDay(weekStartDay);
  const [tab, setTab] = useState<Tab>(() => (localStorage.getItem('sm-tab') as Tab) || 'today');
  const [ws, setWs] = useState(() => weekStartOf(todayStr()));
  const data = useStore();
  const today = todayStr();
  const { days, activeToday } = streak(data.tasks, today, data.settings.startDate);
  const todayMin = data.tasks.filter((t) => t.status === 'done' && t.doneDate === today).reduce((a, t) => a + taskMinutes(t), 0);
  const goal = data.settings.dailyGoalMin;
  const theme = data.settings.theme;

  const go = (t: Tab) => {
    setTab(t);
    localStorage.setItem('sm-tab', t);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // When the week start day changes, jump to the week that holds today.
  useEffect(() => {
    setWs(weekStartOf(todayStr()));
  }, [weekStartDay]);

  const current = NAV.find((n) => n.id === tab);

  return (
    <div className="app">
      <header className="masthead">
        <button className="brand" onClick={() => go('today')}>
          <Mochi size={54} mood="wink" className="sticker" />
          <span className="brand-text">
            <b>Study Manager</b>
            <small>my little study planner</small>
          </span>
        </button>
        <div className="mast-chips">
          <span className={`chip streak ${activeToday ? 'lit' : ''}`} title={activeToday ? 'You studied today' : 'Finish a task to keep your streak'}>
            <Flame size={17} strokeWidth={2.6} /> <b>{days}</b> <span className="hide-sm">day{days === 1 ? '' : 's'}</span>
          </span>
          <span className="chip goal" title="Today's study goal">
            <Ring pct={todayMin / Math.max(1, goal)} size={24} stroke={4}><span /></Ring>
            <b>{todayMin}</b><span className="hide-sm">/ {goal} min</span>
          </span>
          <button className={`chip-btn ${tab === 'settings' ? 'on' : ''}`} onClick={() => go('settings')} aria-label="Settings" title="Settings">
            <Cog size={18} strokeWidth={2.4} />
          </button>
        </div>
      </header>

      <div className="book" style={{ ['--tab' as string]: current?.c ?? 'var(--peach)' }}>
        <nav className="tabs">
          {NAV.map(({ id, label, icon: Icon, c }) => (
            <button key={id} className={`tab ${tab === id ? 'on' : ''}`} style={{ ['--c' as string]: c }} onClick={() => go(id)}>
              <Icon size={17} strokeWidth={2.5} /> {label}
            </button>
          ))}
        </nav>
        <main key={tab} className="page">
          {tab === 'today' && (
            <TodayView
              go={go}
              showWeekOf={(d) => {
                setWs(weekStartOf(d));
                go('week');
              }}
            />
          )}
          {tab === 'week' && <WeekView ws={ws} setWs={setWs} />}
          {tab === 'subjects' && <SubjectsView />}
          {tab === 'problems' && <ProblemsView go={go} />}
          {tab === 'review' && <ReviewView ws={ws} setWs={setWs} />}
          {tab === 'settings' && <SettingsView />}
        </main>
      </div>

      <nav className="tabbar">
        {NAV.map(({ id, label, icon: Icon, c }) => (
          <button key={id} className={tab === id ? 'on' : ''} style={{ ['--c' as string]: c }} onClick={() => go(id)}>
            <span className="tabbar-icon"><Icon size={19} strokeWidth={2.5} /></span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <Focus />
      <Toasts />
    </div>
  );
}
