import { BrickWall, CircleCheck, ExternalLink, Lightbulb, Pin, Plus, Puzzle, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Tab } from '../App';
import { fmtDay } from '../logic/dates';
import { DIFFICULTY, PROBLEM_STATUS, type Difficulty, type Problem, type ProblemStatus } from '../logic/types';
import { useStore } from '../store/store';
import { toast } from '../store/toast';
import { SubjectIcon } from './icons';
import { Empty, Seg, Sheet } from './kit';

const STATUS_ICON = { solved: CircleCheck, hint: Lightbulb, unsolved: BrickWall };
function StatusIcon({ status }: { status: ProblemStatus }) {
  const Icon = STATUS_ICON[status];
  return <Icon size={14} strokeWidth={2.5} className={`st-${status}`} />;
}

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

function ProblemRow({ p, edit }: { p: Problem; edit: () => void }) {
  const topic = useStore((s) => s.topics.find((t) => t.id === p.topicId));
  const { updateProblem, deleteProblem, problemToTask } = useStore.getState();
  const d = DIFFICULTY[p.difficulty];
  return (
    <div className={`prob ${p.redo ? 'is-redo' : ''}`}>
      <span className="diff" style={{ ['--c' as string]: d.color }}>{d.label}</span>
      <div className="grow prob-main" onClick={edit}>
        <div className="prob-title">
          {p.title}
          {p.link && (
            <a href={p.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Open problem">
              <ExternalLink size={13} />
            </a>
          )}
        </div>
        <small className="muted">
          <StatusIcon status={p.status} /> {PROBLEM_STATUS[p.status].label}
          {topic && ` · ${topic.name}`} · {fmtDay(p.date, { day: 'numeric', month: 'short' })}
        </small>
      </div>
      <button
        className={`pill sm ${p.redo ? 'on redo' : ''}`}
        onClick={() => updateProblem(p.id, { redo: !p.redo })}
        title="Flag to redo later"
      >
        <RotateCcw size={12} /> {p.redo ? 'Redo' : 'Redo?'}
      </button>
      {p.redo && (
        <button
          className="ghost sm"
          onClick={() => {
            problemToTask(p.id);
            toast({ icon: Pin, text: 'Added to today’s tasks' });
          }}
        >
          + Today
        </button>
      )}
      <button className="ghost round sm" onClick={() => deleteProblem(p.id)} aria-label="Delete"><Trash2 size={14} /></button>
    </div>
  );
}

function ProblemForm({ problem, onDone }: { problem?: Problem; onDone: () => void }) {
  const { subjects, topics } = useStore();
  const dsa = subjects.find((s) => /dsa|algo|leet/i.test(s.name)) ?? subjects[0];
  const [subjectId, setSubjectId] = useState(problem?.subjectId ?? dsa.id);
  const [title, setTitle] = useState(problem?.title ?? '');
  const [link, setLink] = useState(problem?.link ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(problem?.difficulty ?? 'medium');
  const [status, setStatus] = useState<ProblemStatus>(problem?.status ?? 'solved');
  const [topicId, setTopicId] = useState(problem?.topicId ?? '');
  const [redo, setRedo] = useState(problem?.redo ?? false);
  const [notes, setNotes] = useState(problem?.notes ?? '');
  const myTopics = topics.filter((t) => t.subjectId === subjectId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const fields = { subjectId, title: title.trim(), link: link.trim(), difficulty, status, topicId: topicId || null, redo: redo || status === 'unsolved', notes };
    const st = useStore.getState();
    if (problem) st.updateProblem(problem.id, fields);
    else {
      st.addProblem(fields);
      toast({ icon: status === 'unsolved' ? BrickWall : Puzzle, text: status === 'unsolved' ? 'Logged — flagged to redo' : 'Problem logged. Keep going!' });
    }
    onDone();
  };

  return (
    <form className="form" onSubmit={submit}>
      <input className="big-input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Problem name, e.g. Two Sum" />
      <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (optional)" />
      {subjects.length > 1 && (
        <div className="field">
          <span className="label">Subject</span>
          <div className="pills">
            {subjects.map((s) => (
              <button type="button" key={s.id} className={`pill ${s.id === subjectId ? 'on' : ''}`} style={{ ['--c' as string]: s.color }} onClick={() => { setSubjectId(s.id); setTopicId(''); }}>
                <SubjectIcon subject={s} size={20} /> {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="field">
        <span className="label">Difficulty</span>
        <Seg value={difficulty} onChange={setDifficulty} options={(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => ({ value: d, label: DIFFICULTY[d].label }))} />
      </div>
      <div className="field">
        <span className="label">How did it go?</span>
        <Seg value={status} onChange={setStatus} options={(Object.keys(PROBLEM_STATUS) as ProblemStatus[]).map((s) => ({ value: s, label: <><StatusIcon status={s} /> {PROBLEM_STATUS[s].label}</> }))} />
      </div>
      {myTopics.length > 0 && (
        <div className="field">
          <span className="label">Pattern / topic</span>
          <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">—</option>
            {myTopics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      )}
      <label className="toggle">
        <input type="checkbox" checked={redo || status === 'unsolved'} onChange={(e) => setRedo(e.target.checked)} />
        <span />
        Flag to redo later
      </label>
      <div className="field">
        <span className="label">Notes (key trick, mistakes)</span>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Use a hashmap of value → index" />
      </div>
      <div className="row end">
        <button type="button" className="ghost" onClick={onDone}>Cancel</button>
        <button className="primary" type="submit">{problem ? 'Save' : 'Log it'}</button>
      </div>
    </form>
  );
}
