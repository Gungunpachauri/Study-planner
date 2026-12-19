import { ChevronLeft, ChevronRight, Flame, Lightbulb, Sparkles, TriangleAlert } from 'lucide-react';
import { KindTag, SubjectIcon } from '../../components/icons';
import { Bar, Hearts } from '../../components/kit';
import { addDays, fmtDay, fmtMin, fmtWeek, todayStr, weekStartOf } from '../../logic/dates';
import { streak, suggestions, weakTopics, weekStats } from '../../logic/insights';
import { useStore } from '../../store/store';
import { Heatmap } from './Heatmap';

function grade(pct: number, planned: number): string {
  if (!planned) return '—';
  return pct >= 0.9 ? 'A+' : pct >= 0.75 ? 'A' : pct >= 0.55 ? 'B' : pct >= 0.35 ? 'C' : 'D';
}

function headline(pct: number, planned: number, done: number): [string, string] {
  if (!planned && !done) return ['A quiet week', 'Nothing planned or finished. Rest counts too — plan a few small tasks to get rolling.'];
  if (pct >= 0.9) return ['An outstanding week', 'You did almost everything you set out to do.'];
  if (pct >= 0.7) return ['A strong week', 'Most of the plan is done. Keep this rhythm.'];
  if (pct >= 0.4) return ['A steady week', 'Good progress. A lighter plan may help you finish more.'];
  return ['A slow week — and that’s okay', 'Every week is a fresh start. Try fewer, smaller tasks next week.'];
}

export function ReviewView({ ws, setWs }: { ws: string; setWs: (w: string) => void }) {
  const store = useStore();
  const today = todayStr();
  const stats = weekStats(store, ws);
  const prev = weekStats(store, addDays(ws, -7));
  const tips = suggestions(store, stats, prev);
  const { days } = streak(store.tasks, today, store.settings.startDate);
  const maxMin = Math.max(60, ...stats.perDay.map((d) => d.min));
  const weak = weakTopics(store.topics).slice(0, 6);
  const activeDays = stats.perDay.filter((d) => d.count > 0).length;
  const diff = stats.done - prev.done;
  const [title, blurb] = headline(stats.pct, stats.planned, stats.done);
  const solvedThisWeek = store.problems.filter((p) => p.status !== 'unsolved' && p.date >= ws && p.date <= addDays(ws, 6)).length;
  const thisWeek = weekStartOf(today);

  return (
    <div className="review">
      <header className="page-head row between wrap">
        <div>
          <div className="eyebrow">Weekly review</div>
          <h1>{fmtWeek(ws)}</h1>
        </div>
        <div className="row">
          {ws !== thisWeek && <button className="ghost" onClick={() => setWs(thisWeek)}>This week</button>}
          <button className="ghost round" onClick={() => setWs(addDays(ws, -7))} aria-label="Previous week"><ChevronLeft size={18} /></button>
          <button className="ghost round" onClick={() => setWs(addDays(ws, 7))} aria-label="Next week"><ChevronRight size={18} /></button>
        </div>
      </header>

      <section className="story">
        <div className="stamp" aria-hidden="true">
          <b>{grade(stats.pct, stats.planned)}</b>
          <small>{Math.round(stats.pct * 100)}%</small>
        </div>
        <div className="story-text">
          <div className="eyebrow light">Your week in review</div>
          <h2>{title}</h2>
          <p>{blurb}</p>
          <div className="story-days">
            {stats.perDay.map((d) => (
              <span key={d.date} className={d.count ? 'on' : d.date > today ? 'future' : ''} title={`${fmtDay(d.date)}: ${fmtMin(d.min)}`}>
                {fmtDay(d.date, { weekday: 'narrow' })}
              </span>
            ))}
          </div>
        </div>
        <div className="story-nums">
          <div><strong>{Math.round(stats.pct * 100)}%</strong><span>of the plan</span></div>
          <div><strong>{fmtMin(stats.doneMin)}</strong><span>studied</span></div>
          <div><strong>{activeDays}/7</strong><span>days active</span></div>
          <div><strong>{solvedThisWeek}</strong><span>problems solved</span></div>
          <div><strong>{stats.goalsDone}/{stats.goalsTotal}</strong><span>goals reached</span></div>
          <div><strong>{diff >= 0 ? `+${diff}` : diff}</strong><span>tasks vs last week</span></div>
        </div>
      </section>

      <div className="review-grid">
        <section className="card">
          <h3>What to improve</h3>
          <ul className="tips">
            {tips.map((t, i) => {
              const Icon = t.tone === 'good' ? Sparkles : t.tone === 'fix' ? TriangleAlert : Lightbulb;
              return <li key={i} className={t.tone}><span className="tip-ico"><Icon size={15} strokeWidth={2.6} /></span>{t.text}</li>;
            })}
          </ul>
        </section>

        <section className="card">
          <h3>Study time per day</h3>
          <div className="chart">
            {stats.perDay.map((d) => (
              <div key={d.date} className={`chart-col ${d.date === today ? 'today' : ''}`} title={`${fmtMin(d.min)}, ${d.count} tasks`}>
                <span className="chart-val">{d.min ? fmtMin(d.min) : ''}</span>
                <div className="chart-bar" style={{ height: `${(d.min / maxMin) * 100}%` }} />
                <span className="chart-day">{fmtDay(d.date, { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <h3>By subject</h3>
          {stats.subjects.map((s) => (
            <div key={s.subject.id} className="subj-stat">
              <div className="row between">
                <strong className="row"><SubjectIcon subject={s.subject} size={26} /> {s.subject.name}</strong>
                <small className="muted">{s.done}/{s.planned} tasks · {fmtMin(s.doneMin)}</small>
              </div>
              <Bar pct={s.pct} color={s.subject.color} />
              <div className="kinds">
                <KindTag kind="learn" count={s.kinds.learn} />
                <KindTag kind="practice" count={s.kinds.practice} />
                <KindTag kind="revise" count={s.kinds.revise} />
              </div>
            </div>
          ))}
        </section>

        <section className="card">
          <h3>Topics to strengthen</h3>
          {weak.length === 0 ? (
            <p className="muted">No shaky topics. Rate topics when you finish tasks, and the weak ones will show up here.</p>
          ) : (
            <ul className="weak-list">
              {weak.map((t) => {
                const s = store.subjects.find((x) => x.id === t.subjectId);
                return (
                  <li key={t.id}>
                    <SubjectIcon subject={s} size={26} />
                    <span className="grow">{t.name}<small className="muted block">{s?.name}</small></span>
                    <Hearts value={t.confidence} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="row between">
          <h3>Your study year</h3>
          <small className="muted row"><Flame size={14} strokeWidth={2.6} /> {days}-day streak</small>
        </div>
        <Heatmap />
      </section>

    </div>
  );
}
