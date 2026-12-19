import { addDays, fmtDay, inWeek, weekDays } from './dates';
import type { Data, Subject, Task, Topic } from './types';

export interface SubjectStats {
  subject: Subject;
  planned: number;
  done: number;
  plannedMin: number;
  doneMin: number;
  pct: number;
  kinds: Record<Task['kind'], number>;
}

export interface WeekStats {
  subjects: SubjectStats[];
  planned: number;
  done: number;
  plannedMin: number;
  doneMin: number;
  pct: number;
  /** Minutes finished on each day of the week (by the day the task was done). */
  perDay: { date: string; min: number; count: number }[];
  rescheduled: number;
  estimate: number;
  spent: number;
  goalsDone: number;
  goalsTotal: number;
}

export const taskMinutes = (t: Task) => t.spentMin ?? t.estimateMin;

export function weekStats(data: Data, ws: string): WeekStats {
  const planned = data.tasks.filter((t) => inWeek(t.date, ws));
  const finished = data.tasks.filter((t) => t.status === 'done' && inWeek(t.doneDate, ws));

  const subjects = data.subjects.map((subject) => {
    const mine = planned.filter((t) => t.subjectId === subject.id);
    const done = mine.filter((t) => t.status === 'done');
    const kinds = { learn: 0, practice: 0, revise: 0 };
    done.forEach((t) => kinds[t.kind]++);
    return {
      subject,
      planned: mine.length,
      done: done.length,
      plannedMin: sum(mine.map((t) => t.estimateMin)),
      doneMin: sum(done.map(taskMinutes)),
      pct: mine.length ? done.length / mine.length : 0,
      kinds,
    };
  });

  const doneTasks = planned.filter((t) => t.status === 'done');
  const timed = finished.filter((t) => t.spentMin != null);
  const goals = data.goals.filter((g) => g.weekStart === ws);

  return {
    subjects,
    planned: planned.length,
    done: doneTasks.length,
    plannedMin: sum(planned.map((t) => t.estimateMin)),
    doneMin: sum(doneTasks.map(taskMinutes)),
    pct: planned.length ? doneTasks.length / planned.length : 0,
    perDay: weekDays(ws).map((date) => {
      const day = finished.filter((t) => t.doneDate === date);
      return { date, min: sum(day.map(taskMinutes)), count: day.length };
    }),
    rescheduled: planned.reduce((n, t) => n + t.rescheduled, 0),
    estimate: sum(timed.map((t) => t.estimateMin)),
    spent: sum(timed.map((t) => t.spentMin ?? 0)),
    goalsDone: goals.filter((g) => g.done).length,
    goalsTotal: goals.length,
  };
}

export function weakTopics(topics: Topic[]): Topic[] {
  return topics
    .filter((t) => t.confidence != null && t.confidence <= 2)
    .sort((a, b) => (a.confidence ?? 0) - (b.confidence ?? 0));
}

/**
 * Streak of study days, counting back from today. One rest day in a row is
 * allowed and never breaks it; two missed days in a row do. Today not being
 * done yet never breaks it either.
 */
export function streak(tasks: Task[], today: string, from = ''): { days: number; activeToday: boolean } {
  const active = new Set(tasks.filter((t) => t.status === 'done' && t.doneDate && t.doneDate >= from).map((t) => t.doneDate!));
  const activeToday = active.has(today);
  let days = 0;
  let missed = 0;
  let d = activeToday ? today : addDays(today, -1);
  for (let i = 0; i < 3650; i++) {
    if (active.has(d)) {
      days++;
      missed = 0;
    } else {
      missed++;
      if (missed >= 2) break;
    }
    d = addDays(d, -1);
  }
  return { days, activeToday };
}

export interface Tip {
  tone: 'good' | 'fix' | 'info';
  text: string;
}

/** Plain-language suggestions worked out from one week's numbers. */
export function suggestions(data: Data, stats: WeekStats, prev: WeekStats): Tip[] {
  const tips: Tip[] = [];
  if (!stats.planned && !stats.done) {
    return [{ tone: 'info', text: 'Nothing planned this week yet. Add a few tasks to days in the Week tab to see your insights.' }];
  }

  if (stats.planned && stats.pct >= 0.8) {
    tips.push({ tone: 'good', text: `You finished ${Math.round(stats.pct * 100)}% of what you planned. Great week — keep this pace.` });
  }
  if (prev.done && stats.done > prev.done) {
    tips.push({ tone: 'good', text: `You finished ${stats.done - prev.done} more tasks than last week.` });
  }

  for (const s of stats.subjects) {
    if (!s.planned) {
      if (data.subjects.length > 1) tips.push({ tone: 'fix', text: `Nothing was planned for ${s.subject.name} this week. Give it at least two slots.` });
      continue;
    }
    if (s.pct < 0.5) {
      tips.push({
        tone: 'fix',
        text: `${s.subject.name} got only ${Math.round(s.pct * 100)}% done. Try doing it earlier in the day, or plan fewer, smaller tasks for it.`,
      });
    }
    if (s.kinds.learn >= 2 && s.kinds.practice === 0) {
      tips.push({ tone: 'fix', text: `${s.subject.name}: all learning, no practice. Add practice tasks so it sticks.` });
    }
  }

  if (stats.estimate >= 60) {
    const ratio = stats.spent / stats.estimate;
    if (ratio > 1.25) tips.push({ tone: 'fix', text: `Tasks took about ${Math.round((ratio - 1) * 100)}% longer than you estimated. Plan smaller tasks or add buffer time.` });
    else if (ratio < 0.75) tips.push({ tone: 'good', text: `You finish faster than you estimate. You can plan a little more each day.` });
  }

  if (stats.rescheduled >= 3) {
    tips.push({ tone: 'fix', text: `Tasks were moved ${stats.rescheduled} times. Your days may be over-planned — try fewer tasks per day.` });
  }

  const best = [...stats.perDay].sort((a, b) => b.min - a.min)[0];
  if (best && best.min > 0) {
    tips.push({ tone: 'info', text: `Your best day was ${fmtDay(best.date, { weekday: 'long' })}. Put the hardest topics on days like that.` });
  }

  for (const t of weakTopics(data.topics).slice(0, 3)) {
    const subj = data.subjects.find((s) => s.id === t.subjectId);
    tips.push({ tone: 'fix', text: `Revise "${t.name}"${subj ? ` (${subj.name})` : ''} — your confidence is ${t.confidence}/5.` });
  }

  return tips;
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}
