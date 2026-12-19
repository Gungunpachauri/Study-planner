import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../store/store';
import { SubjectIcon } from '../icons';

/** Pills to choose a subject or category, with a way to make a new one. `null` means "General". */
export function SubjectPicker({ value, onChange, small }: { value: string | null; onChange: (id: string | null) => void; small?: boolean }) {
  const subjects = useStore((s) => s.subjects);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const pill = `pill ${small ? 'sm' : ''}`;
  const general = subjects.find((s) => s.name.toLowerCase() === 'general');
  const selected = subjects.some((s) => s.id === value) ? value : (general?.id ?? null);

  const create = () => {
    if (name.trim()) onChange(useStore.getState().subjectNamed(name));
    setName('');
    setAdding(false);
  };

  return (
    <>
      {subjects.map((s) => (
        <button
          type="button"
          key={s.id}
          className={`${pill} ${s.id === selected ? 'on' : ''}`}
          aria-pressed={s.id === selected}
          style={{ ['--c' as string]: s.color }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange(s.id)}
        >
          <SubjectIcon subject={s} size={small ? 18 : 20} /> {s.name}
        </button>
      ))}
      {!general && (
        <button type="button" className={`${pill} ${selected === null ? 'on' : ''}`} aria-pressed={selected === null} onMouseDown={(e) => e.preventDefault()} onClick={() => onChange(null)}>
          General
        </button>
      )}
      {adding ? (
        <span className="new-category">
          <input
            autoFocus
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault(); // makes the category, not the task
                create();
              }
              if (e.key === 'Escape') {
                e.stopPropagation();
                setAdding(false);
              }
            }}
            placeholder="e.g. Fitness"
            aria-label="Name of the new category"
          />
          <button type="button" className="primary round sm" onMouseDown={(e) => e.preventDefault()} onClick={create} aria-label="Create category"><Check size={15} strokeWidth={3} /></button>
        </span>
      ) : (
        <button type="button" className={`${pill} new-pill`} onMouseDown={(e) => e.preventDefault()} onClick={() => setAdding(true)}>
          <Plus size={14} strokeWidth={2.8} /> New category
        </button>
      )}
    </>
  );
}
