import { ListChecks, Sparkles, WandSparkles, X } from 'lucide-react';
import { useState } from 'react';
import { aiConfigured } from '../../cloud/config';
import { Mochi } from '../../components/Mochi';
import { fmtMin, todayStr } from '../../logic/dates';
import { clampMin, type Draft, parsePlan } from '../../logic/plan';
import { useBuddyName, useStore } from '../../store/store';
import { toast } from '../../store/toast';

/** The choice that makes a new category. */
const NEW = 'new';

/** Write your day in plain words; check the list Mochi makes; add it. */
export function TellMochi() {
  const buddy = useBuddyName();
  const subjects = useStore((s) => s.subjects);
  const topics = useStore((s) => s.topics);
  const [text, setText] = useState('');
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState('');

  const make = async () => {
    if (!text.trim() || busy) return;
    const ctx = { subjects, topics, today: todayStr() };
    setHint('');
    let list: Draft[] = [];
    if (aiConfigured) {
      setBusy(true);
      try {
        list = await (await import('../../cloud/ai')).askAI(text);
      } catch (e) {
        console.error('AI failed', e);
        setHint('The AI is not available right now, so I read this myself. Please check it.');
      }
      setBusy(false);
    }
    if (!list.length) list = parsePlan(text, ctx);
    if (list.length) setDrafts(list);
    else setHint('I couldn’t find any tasks. Try “solve 3 array problems 1 hour, revise trees”.');
  };

  const edit = (i: number, patch: Partial<Draft>) => setDrafts((d) => d && d.map((x, n) => (n === i ? { ...x, ...patch } : x)));
  const remove = (i: number) =>
    setDrafts((d) => {
      const left = d?.filter((_, n) => n !== i) ?? [];
      return left.length ? left : null;
    });

  const add = () => {
    const ready = drafts?.filter((d) => d.title.trim()) ?? [];
    if (!ready.length) return;
    const ids = useStore.getState().addDrafts(ready);
    toast({
      icon: ListChecks,
      text: `${ids.length} task${ids.length === 1 ? '' : 's'} added`,
      action: { label: 'Undo', run: () => ids.forEach((id) => useStore.getState().deleteTask(id)) },
    });
    setDrafts(null);
    setText('');
    setHint('');
  };

  return (
    <section className="tell">
      <div className="tell-head">
        <Mochi mood={busy ? 'think' : drafts ? 'cheer' : 'happy'} size={52} className="sticker" />
        <div>
          <h3>Tell {buddy} your plan</h3>
          <p className="muted">Write it like a message, or paste a topic with its subtopics.</p>
        </div>
      </div>

      <textarea
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) make();
        }}
        aria-label="Your plan in your own words"
        placeholder="e.g. Solve 4 sliding window problems for 1 hour, read about RAG 45 min and revise trees tomorrow"
      />
      {hint && <p className="tell-hint" role="status">{hint}</p>}
      <div className="row end">
        <button className={drafts ? '' : 'primary'} onClick={make} disabled={!text.trim() || busy}>
          <WandSparkles size={16} /> {busy ? 'Thinking…' : drafts ? 'Make it again' : 'Make my list'}
        </button>
      </div>

      {drafts && (
        <div className="tell-list">
          <div className="label"><Sparkles size={13} /> Check it, then add</div>
          {drafts.map((d, i) => (
            <div key={i} className="tell-item" style={{ ['--c' as string]: subjects.find((s) => s.id === d.subjectId)?.color ?? 'var(--track)' }}>
              <div className="row">
                <input value={d.title} onChange={(e) => edit(i, { title: e.target.value })} aria-label="Task" />
                <button className="ghost round sm" onClick={() => remove(i)} aria-label={`Remove ${d.title}`}><X size={16} /></button>
              </div>
              <div className="tell-fields">
                <select
                  value={d.subjectId ?? subjects.find((s) => s.name === 'General')?.id ?? ''}
                  onChange={(e) => {
                    let id: string | null = e.target.value || null;
                    if (id === NEW) {
                      const name = prompt('Name of the new category, e.g. Fitness')?.trim();
                      if (!name) return;
                      id = useStore.getState().subjectNamed(name);
                    }
                    edit(i, { subjectId: id, topicId: null });
                  }}
                  aria-label="Subject or category"
                >
                  {!subjects.some((s) => s.name === 'General') && <option value="">General</option>}
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  <option value={NEW}>+ New category…</option>
                </select>
                {topics.some((t) => t.subjectId === d.subjectId) && (
                  <select value={d.topicId ?? ''} onChange={(e) => edit(i, { topicId: e.target.value || null })} aria-label="Topic">
                    <option value="">No topic</option>
                    {topics.filter((t) => t.subjectId === d.subjectId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                )}
                <label className="tell-min">
                  <input type="number" min={5} step={5} value={d.estimateMin || ''} onChange={(e) => edit(i, { estimateMin: Number(e.target.value) })} aria-label="Minutes" /> min
                </label>
                <input type="date" value={d.date ?? ''} onChange={(e) => edit(i, { date: e.target.value || null })} aria-label="Day (empty means Someday)" />
              </div>
              {d.steps && (
                <div className="tell-steps">
                  <span className="label">{d.steps.length} subtopics</span>
                  {d.steps.map((s, n) => (
                    <span key={n} className="tell-step">
                      {s.text}
                      <button className="ghost round xs" onClick={() => edit(i, { steps: d.steps?.filter((_, k) => k !== n) })} aria-label={`Remove ${s.text}`}><X size={12} /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="row between wrap">
            <span className="muted">{fmtMin(drafts.reduce((a, d) => a + clampMin(d.estimateMin), 0))} in total</span>
            <div className="row">
              <button className="ghost" onClick={() => setDrafts(null)}>Cancel</button>
              <button className="primary" onClick={add}>Add {drafts.length} task{drafts.length === 1 ? '' : 's'}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
