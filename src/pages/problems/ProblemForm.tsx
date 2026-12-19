import { BrickWall, Puzzle } from 'lucide-react';
import { useState } from 'react';
import { SubjectIcon } from '../../components/icons';
import { Seg } from '../../components/kit';
import { DIFFICULTY, type Difficulty, type Problem, PROBLEM_STATUS, type ProblemStatus } from '../../logic/types';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { StatusIcon } from './StatusIcon';

export function ProblemForm({ problem, onDone }: { problem?: Problem; onDone: () => void }) {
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
