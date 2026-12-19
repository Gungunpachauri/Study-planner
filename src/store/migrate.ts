import { COLORS, DEFAULT_SETTINGS, NOTE_COLORS, type Data, type Note } from '../logic/types';

/** Raise this when the saved shape changes, and teach migrate() about the old one. */
export const VERSION = 4;

/** Subject icon keys, in the order new subjects get them (see ui/icons.tsx). */
export const ICON_ORDER = ['book', 'puzzle', 'bot', 'brain', 'code', 'server', 'chart', 'cog', 'flask', 'globe', 'calc', 'palette'];

/** Older saves stored an emoji instead of an icon key. */
const EMOJI_TO_ICON: Record<string, string> = {
  '🧩': 'puzzle', '🤖': 'bot', '🧠': 'brain', '📊': 'chart', '⚙️': 'cog', '💻': 'code', '🔬': 'flask', '🌐': 'globe', '📚': 'book', '📐': 'calc',
};

/** Brings an older save (or an imported backup) up to the current shape. */
export function migrate(d: Partial<Data>): Data {
  // Topic notes used to be one text box per topic; now they are separate notes.
  const oldNotes: Note[] = (d.topics ?? [])
    .filter((t) => t.notes?.trim())
    .map((t, i) => ({
      id: crypto.randomUUID(),
      subjectId: t.subjectId,
      topicId: t.id,
      title: t.name,
      body: t.notes,
      color: NOTE_COLORS[i % NOTE_COLORS.length],
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }));
  return {
    version: VERSION,
    // Older colours from earlier designs move to the current palette.
    subjects: (d.subjects ?? []).map((s, i) => ({
      ...s,
      icon: s.icon ?? EMOJI_TO_ICON[s.emoji ?? ''] ?? ICON_ORDER[i % ICON_ORDER.length],
      color: COLORS.includes(s.color) ? s.color : COLORS[i % COLORS.length],
    })),
    topics: (d.topics ?? []).map((t) => ({ ...t, notes: '' })),
    notes: d.notes ?? oldNotes,
    tasks: (d.tasks ?? []).map((t) => ({
      ...t,
      rescheduled: t.rescheduled ?? 0,
      notes: t.notes ?? '',
      spentMin: t.spentMin ?? null,
      focusMin: t.focusMin ?? 0,
    })),
    goals: d.goals ?? [],
    problems: d.problems ?? [],
    settings: { ...DEFAULT_SETTINGS, ...d.settings },
    focus: d.focus ?? null,
  };
}
