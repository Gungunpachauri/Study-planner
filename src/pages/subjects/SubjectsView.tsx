import { BookMarked, Plus } from 'lucide-react';
import { useState } from 'react';
import { SubjectIcon } from '../../components/icons';
import { Ring } from '../../components/kit';
import { fmtMin } from '../../logic/dates';
import { taskMinutes } from '../../logic/insights';
import { STARTERS } from '../../logic/starter';
import { CONFIDENCE } from '../../logic/types';
import { useStore } from '../../store/store';
import { toast } from '../../store/toast';
import { SubjectDetail } from './SubjectDetail';

export function SubjectsView() {
  const subjects = useStore((s) => s.subjects);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = subjects.find((s) => s.id === openId);
  if (open) return <SubjectDetail subject={open} back={() => setOpenId(null)} />;
  return <SubjectGrid open={setOpenId} />;
}

function SubjectGrid({ open }: { open: (id: string) => void }) {
  const { subjects, topics, tasks } = useStore();
  const { addSubject, loadStarter } = useStore.getState();
  const [name, setName] = useState('');
  const unused = STARTERS.filter((r) => !subjects.some((s) => s.name.toLowerCase() === r.name.toLowerCase()));

  return (
    <div className="subjects">
      <header className="page-head">
        <div className="eyebrow">Subjects</div>
        <h1>What are you studying?</h1>
        <p className="sub">Each subject holds its topics, tasks, notes and confidence.</p>
      </header>

      <div className="subject-grid">
        {subjects.map((s) => {
          const ts = topics.filter((t) => t.subjectId === s.id);
          const rated = ts.filter((t) => t.confidence != null);
          const avg = rated.length ? Math.round(rated.reduce((a, t) => a + (t.confidence ?? 0), 0) / rated.length) : null;
          const min = tasks.filter((t) => t.subjectId === s.id && t.status === 'done').reduce((a, t) => a + taskMinutes(t), 0);
          const doneTopics = ts.filter((t) => t.done).length;
          return (
            <button key={s.id} className="subject-card" style={{ ['--c' as string]: s.color }} onClick={() => open(s.id)}>
              <div className="subject-card-top">
                <SubjectIcon subject={s} size={52} />
                <Ring pct={ts.length ? doneTopics / ts.length : 0} size={54} stroke={6} color="var(--line)" />
              </div>
              <h2>{s.name}</h2>
              <div className="subject-card-stats">
                <span>{doneTopics}/{ts.length} topics</span>
                <span>{fmtMin(min)} studied</span>
                <span>{avg ? CONFIDENCE[avg] : 'not rated'}</span>
              </div>
            </button>
          );
        })}

        <form
          className="subject-card add-card"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const id = addSubject(name.trim());
            setName('');
            open(id);
          }}
        >
          <Plus size={28} />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New subject name" />
          <button className="primary" type="submit" disabled={!name.trim()}>Create</button>
        </form>
      </div>

      {unused.length > 0 && (
        <section>
          <h2 className="section-title">Start from a roadmap</h2>
          <p className="sub">Ready-made topic lists. Add one, then edit it any way you like.</p>
          <div className="roadmaps">
            {unused.map((r) => (
              <button
                key={r.name}
                className="roadmap"
                style={{ ['--c' as string]: r.color }}
                onClick={() => {
                  loadStarter(r.name);
                  toast({ icon: BookMarked, text: `${r.name} added with ${r.topics.length} topics` });
                }}
              >
                <SubjectIcon subject={r} size={40} />
                <strong>{r.name}</strong>
                <small>{r.blurb}</small>
                <span className="roadmap-count">{r.topics.length} topics · Add</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
