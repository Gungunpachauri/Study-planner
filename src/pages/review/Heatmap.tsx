import { addDays, fmtDay, fmtMin, todayStr, weekStartOf } from '../../logic/dates';
import { taskMinutes } from '../../logic/insights';
import { useStore } from '../../store/store';

export function Heatmap() {
  const tasks = useStore((s) => s.tasks);
  const goal = useStore((s) => s.settings.dailyGoalMin);
  const from = useStore((s) => s.settings.startDate);
  const today = todayStr();
  const weeks = 22;
  const start = addDays(weekStartOf(today), -7 * (weeks - 1));
  const per = new Map<string, number>();
  tasks.forEach((t) => {
    if (t.status === 'done' && t.doneDate && t.doneDate >= from) per.set(t.doneDate, (per.get(t.doneDate) ?? 0) + taskMinutes(t));
  });
  const level = (m: number) => (m <= 0 ? 0 : m < goal * 0.25 ? 1 : m < goal * 0.6 ? 2 : m < goal ? 3 : 4);

  return (
    <div className="heat-wrap">
      <div className="heatmap">
        {Array.from({ length: weeks }, (_, w) => (
          <div key={w} className="heat-col">
            {Array.from({ length: 7 }, (_, d) => {
              const date = addDays(start, w * 7 + d);
              const m = per.get(date) ?? 0;
              return <span key={d} className={`heat l${level(m)} ${date > today ? 'future' : ''}`} title={`${fmtDay(date)}: ${fmtMin(m)}`} />;
            })}
          </div>
        ))}
      </div>
      <div className="heat-legend">
        less <span className="heat l0" /><span className="heat l1" /><span className="heat l2" /><span className="heat l3" /><span className="heat l4" /> daily goal
      </div>
    </div>
  );
}
