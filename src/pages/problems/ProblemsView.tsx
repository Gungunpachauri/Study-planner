import { Plus, Puzzle } from 'lucide-react';
import { useState } from 'react';
import { Empty, Sheet } from '../../components/kit';
import { DIFFICULTY, type Difficulty, type Problem, type Tab } from '../../logic/types';
import { useStore } from '../../store/store';
import { ProblemForm } from './ProblemForm';
import { ProblemRow } from './ProblemRow';

type Filter = 'all' | 'redo' | Difficulty | 'unsolved';

export function ProblemsView({ go }: { go: (t: Tab) => void }) {
  const { problems, subjects, topics } = useStore();
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [topicFilter, setTopicFilter] = useState('');
  const [editing, setEditing] = useState<Problem | null>(null);

  if (!subjects.length) {
    return (
      <Empty icon={Puzzle} title="Add a subject first">
        <button className="primary" onClick={() => go('subjects')}>Go to Subjects</button>
      </Empty>
    );
  }

  const solved = problems.filter((p) => p.status !== 'unsolved');
  const byDiff = (d: Difficulty) => solved.filter((p) => p.difficulty === d).length;
  const redo = problems.filter((p) => p.redo).length;
  const clean = solved.filter((p) => p.status === 'solved').length;
  const shown = problems.filter((p) => {
    if (topicFilter && p.topicId !== topicFilter) return false;
    if (filter === 'all') return true;
    if (filter === 'redo') return p.redo;
    if (filter === 'unsolved') return p.status === 'unsolved';
    return p.difficulty === filter;
  });
  const usedTopics = topics.filter((t) => problems.some((p) => p.topicId === t.id));

  // Patterns: which topics you've practised most and least.
  const perTopic = usedTopics
    .map((t) => ({ t, n: problems.filter((p) => p.topicId === t.id && p.status !== 'unsolved').length }))
    .sort((a, b) => b.n - a.n);

  return (
    <div className="problems">
      <header className="page-head row between wrap">
        <div>
          <div className="eyebrow">Problem log</div>
          <h1>{solved.length} problems solved</h1>
          <p className="sub">Log every problem you try. Flag the tricky ones to redo later.</p>
        </div>
        <button className="primary lg" onClick={() => setAdding(true)}><Plus size={18} /> Log a problem</button>
      </header>

      <section className="prob-stats">
        {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
          <div key={d} className="prob-stat" style={{ ['--c' as string]: DIFFICULTY[d].color }}>
            <strong>{byDiff(d)}</strong>
            <span>{DIFFICULTY[d].label}</span>
          </div>
        ))}
        <div className="prob-stat" style={{ ['--c' as string]: 'var(--sky)' }}>
          <strong>{solved.length ? Math.round((clean / solved.length) * 100) : 0}%</strong>
          <span>without hints</span>
        </div>
        <div className="prob-stat redo" style={{ ['--c' as string]: 'var(--lav)' }}>
          <strong>{redo}</strong>
          <span>to redo</span>
        </div>
      </section>

      {perTopic.length > 0 && (
        <section className="card">
          <h3>Patterns practised</h3>
          <div className="pattern-bars">
            {perTopic.map(({ t, n }) => (
              <button key={t.id} className={`pattern ${topicFilter === t.id ? 'on' : ''}`} onClick={() => setTopicFilter(topicFilter === t.id ? '' : t.id)}>
                <span>{t.name}</span>
                <span className="pattern-bar"><span style={{ width: `${(n / Math.max(1, perTopic[0].n)) * 100}%` }} /></span>
                <b>{n}</b>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="filters">
        {([
          ['all', 'All'],
          ['redo', 'To redo'],
          ['unsolved', 'Stuck'],
          ['easy', 'Easy'],
          ['medium', 'Medium'],
          ['hard', 'Hard'],
        ] as [Filter, string][]).map(([id, label]) => (
          <button key={id} className={`pill ${filter === id ? 'on' : ''}`} onClick={() => setFilter(id)}>{label}</button>
        ))}
        {topicFilter && (
          <button className="pill on" onClick={() => setTopicFilter('')}>
            {topics.find((t) => t.id === topicFilter)?.name} ✕
          </button>
        )}
      </div>

      {problems.length === 0 ? (
        <Empty icon={Puzzle} title="No problems logged yet">
          <p className="muted">Solved something on LeetCode? Log it here to track patterns and redo the hard ones.</p>
        </Empty>
      ) : (
        <section className="prob-list">
          {shown.map((p) => <ProblemRow key={p.id} p={p} edit={() => setEditing(p)} />)}
          {shown.length === 0 && <p className="muted center">Nothing matches this filter.</p>}
        </section>
      )}

      {adding && (
        <Sheet title="Log a problem" onClose={() => setAdding(false)}>
          <ProblemForm onDone={() => setAdding(false)} />
        </Sheet>
      )}
      {editing && (
        <Sheet title="Edit problem" onClose={() => setEditing(null)}>
          <ProblemForm problem={editing} onDone={() => setEditing(null)} />
        </Sheet>
      )}
    </div>
  );
}
