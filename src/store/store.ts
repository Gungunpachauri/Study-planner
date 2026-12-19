import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, fromStr, todayStr } from '../logic/dates';
import { STARTERS } from '../logic/starter';
import {
  COLORS,
  DEFAULT_SETTINGS,
  type Data,
  type FocusState,
  type Goal,
  type Note,
  NOTE_COLORS,
  type Problem,
  type Settings,
  type Subject,
  type Task,
  type Topic,
} from '../logic/types';

const VERSION = 4;

/** Subject icon keys, in the order new subjects get them (see ui/icons.tsx). */
export const ICON_ORDER = ['book', 'puzzle', 'bot', 'brain', 'code', 'server', 'chart', 'cog', 'flask', 'globe', 'calc', 'palette'];
const EMOJI_TO_ICON: Record<string, string> = {
  '🧩': 'puzzle', '🤖': 'bot', '🧠': 'brain', '📊': 'chart', '⚙️': 'cog', '💻': 'code', '🔬': 'flask', '🌐': 'globe', '📚': 'book', '📐': 'calc',
};
const uid = () => crypto.randomUUID();

export type NewTask = Pick<Task, 'subjectId' | 'title'> & Partial<Omit<Task, 'id' | 'createdAt'>>;
export type NewNote = Pick<Note, 'subjectId'> & Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>;
export type NewProblem = Pick<Problem, 'subjectId' | 'title'> & Partial<Omit<Problem, 'id' | 'createdAt'>>;

interface Actions {
  addSubject(name: string, color?: string, icon?: string): string;
  updateSubject(id: string, patch: Partial<Subject>): void;
  deleteSubject(id: string): void;

  addTopic(subjectId: string, name: string): string;
  updateTopic(id: string, patch: Partial<Topic>): void;
  deleteTopic(id: string): void;

  addTask(t: NewTask): string;
  updateTask(id: string, patch: Partial<Task>): void;
  deleteTask(id: string): Task | undefined;
  restoreTask(t: Task): void;
  completeTask(id: string, opts: { spentMin?: number | null; confidence?: number | null }): void;
  reopenTask(id: string): void;
  moveTask(id: string, date: string | null): void;
  /** Adds revise tasks 1, 3, 7 and 21 days from today. */
  scheduleRevisions(id: string): void;

  addGoal(weekStart: string, subjectId: string, text: string): void;
  toggleGoal(id: string): void;
  deleteGoal(id: string): void;

  addProblem(p: NewProblem): string;
  updateProblem(id: string, patch: Partial<Problem>): void;
  deleteProblem(id: string): void;
  /** Turns a problem into a practice task for today. */
  problemToTask(id: string): void;

  addNote(n: NewNote): string;
  updateNote(id: string, patch: Partial<Note>): void;
  deleteNote(id: string): Note | undefined;
  restoreNote(n: Note): void;

  /** Clears tasks, problems, goals and progress; counting starts tomorrow and weeks begin on tomorrow's weekday. */
  freshStart(): void;

  startFocus(taskId: string | null, mode?: FocusState['mode'], lengthMin?: number): void;
  pauseFocus(): void;
  resumeFocus(): void;
  extendFocus(min: number): void;
  minimizeFocus(min: boolean): void;
  /** Stops the timer; focus minutes go onto the task. Returns minutes credited. */
  endFocus(): number;

  updateSettings(patch: Partial<Settings>): void;
  loadStarter(name: string): string | undefined;
  importData(d: Partial<Data>): void;
  resetAll(): void;
}

export type Store = Data & Actions;

const empty: Data = {
  version: VERSION,
  subjects: [],
  topics: [],
  tasks: [],
  goals: [],
  problems: [],
  notes: [],
  settings: DEFAULT_SETTINGS,
  focus: null,
};

export function focusElapsedMs(f: FocusState, now = Date.now()): number {
  return (f.pausedAt ?? now) - f.startedAt - f.pausedMs;
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...empty,

      addSubject(name, color, icon) {
        const id = uid();
        const used = get().subjects.length;
        const subject: Subject = {
          id,
          name,
          color: color ?? COLORS[used % COLORS.length],
          icon: icon ?? ICON_ORDER[used % ICON_ORDER.length],
          createdAt: Date.now(),
        };
        set((s) => ({ subjects: [...s.subjects, subject] }));
        return id;
      },
      updateSubject(id, patch) {
        set((s) => ({ subjects: s.subjects.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
      },
      deleteSubject(id) {
        set((s) => ({
          subjects: s.subjects.filter((x) => x.id !== id),
          topics: s.topics.filter((x) => x.subjectId !== id),
          tasks: s.tasks.filter((x) => x.subjectId !== id),
          goals: s.goals.filter((x) => x.subjectId !== id),
          problems: s.problems.filter((x) => x.subjectId !== id),
          notes: s.notes.filter((x) => x.subjectId !== id),
        }));
      },

      addTopic(subjectId, name) {
        const id = uid();
        set((s) => ({ topics: [...s.topics, { id, subjectId, name, confidence: null, notes: '', done: false }] }));
        return id;
      },
      updateTopic(id, patch) {
        set((s) => ({ topics: s.topics.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
      },
      deleteTopic(id) {
        set((s) => ({
          topics: s.topics.filter((x) => x.id !== id),
          tasks: s.tasks.map((x) => (x.topicId === id ? { ...x, topicId: null } : x)),
          problems: s.problems.map((x) => (x.topicId === id ? { ...x, topicId: null } : x)),
          notes: s.notes.map((x) => (x.topicId === id ? { ...x, topicId: null } : x)),
        }));
      },

      addTask(t) {
        const id = uid();
        const task: Task = {
          topicId: null,
          kind: 'learn',
          estimateMin: 30,
          date: null,
          status: 'todo',
          doneAt: null,
          doneDate: null,
          spentMin: null,
          focusMin: 0,
          notes: '',
          rescheduled: 0,
          ...t,
          id,
          createdAt: Date.now(),
        };
        set((s) => ({ tasks: [...s.tasks, task] }));
        return id;
      },
      updateTask(id, patch) {
        set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
      },
      deleteTask(id) {
        const task = get().tasks.find((x) => x.id === id);
        set((s) => ({
          tasks: s.tasks.filter((x) => x.id !== id),
          focus: s.focus?.taskId === id ? null : s.focus,
        }));
        return task;
      },
      restoreTask(t) {
        set((s) => ({ tasks: [...s.tasks, t] }));
      },
      completeTask(id, { spentMin, confidence }) {
        const task = get().tasks.find((x) => x.id === id);
        if (!task) return;
        get().updateTask(id, {
          status: 'done',
          doneAt: Date.now(),
          doneDate: todayStr(),
          spentMin: spentMin ?? (task.focusMin || task.estimateMin),
        });
        if (confidence && task.topicId) get().updateTopic(task.topicId, { confidence });
      },
      reopenTask(id) {
        get().updateTask(id, { status: 'todo', doneAt: null, doneDate: null, spentMin: null });
      },
      moveTask(id, date) {
        set((s) => ({
          tasks: s.tasks.map((x) =>
            x.id === id && x.date !== date ? { ...x, date, rescheduled: x.rescheduled + (x.date && date ? 1 : 0) } : x,
          ),
        }));
      },
      scheduleRevisions(id) {
        const task = get().tasks.find((x) => x.id === id);
        if (!task) return;
        const topic = get().topics.find((x) => x.id === task.topicId);
        const name = topic?.name ?? task.title.replace(/^Revise:\s*/, '');
        const today = todayStr();
        for (const gap of [1, 3, 7, 21]) {
          get().addTask({
            subjectId: task.subjectId,
            topicId: task.topicId,
            title: `Revise: ${name}`,
            kind: 'revise',
            estimateMin: 20,
            date: addDays(today, gap),
          });
        }
      },

      addGoal(weekStart, subjectId, text) {
        const g: Goal = { id: uid(), weekStart, subjectId, text, done: false };
        set((s) => ({ goals: [...s.goals, g] }));
      },
      toggleGoal(id) {
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)) }));
      },
      deleteGoal(id) {
        set((s) => ({ goals: s.goals.filter((g) => g.id !== id) }));
      },

      addProblem(p) {
        const id = uid();
        const problem: Problem = {
          topicId: null,
          link: '',
          difficulty: 'medium',
          status: 'solved',
          redo: false,
          notes: '',
          date: todayStr(),
          ...p,
          id,
          createdAt: Date.now(),
        };
        set((s) => ({ problems: [problem, ...s.problems] }));
        return id;
      },
      updateProblem(id, patch) {
        set((s) => ({ problems: s.problems.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
      },
      deleteProblem(id) {
        set((s) => ({ problems: s.problems.filter((x) => x.id !== id) }));
      },
      problemToTask(id) {
        const p = get().problems.find((x) => x.id === id);
        if (!p) return;
        get().addTask({
          subjectId: p.subjectId,
          topicId: p.topicId,
          title: `Redo: ${p.title}`,
          kind: 'practice',
          estimateMin: p.difficulty === 'hard' ? 45 : p.difficulty === 'medium' ? 30 : 15,
          date: todayStr(),
          notes: p.link,
        });
      },

      addNote(n) {
        const id = uid();
        const now = Date.now();
        const note: Note = { topicId: null, title: '', body: '', color: NOTE_COLORS[get().notes.length % NOTE_COLORS.length], pinned: false, ...n, id, createdAt: now, updatedAt: now };
        set((s) => ({ notes: [note, ...s.notes] }));
        return id;
      },
      updateNote(id, patch) {
        set((s) => ({ notes: s.notes.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)) }));
      },
      deleteNote(id) {
        const note = get().notes.find((x) => x.id === id);
        set((s) => ({ notes: s.notes.filter((x) => x.id !== id) }));
        return note;
      },
      restoreNote(n) {
        set((s) => ({ notes: [n, ...s.notes] }));
      },

      freshStart() {
        const tomorrow = addDays(todayStr(), 1);
        set((s) => ({
          tasks: [],
          problems: [],
          goals: [],
          focus: null,
          topics: s.topics.map((t) => ({ ...t, confidence: null, done: false })),
          settings: { ...s.settings, startDate: tomorrow, weekStartDay: fromStr(tomorrow).getDay() },
        }));
      },

      startFocus(taskId, mode = 'focus', lengthMin) {
        const s = get().settings;
        set({
          focus: {
            taskId,
            mode,
            lengthMin: lengthMin ?? (mode === 'focus' ? s.focusMin : s.breakMin),
            startedAt: Date.now(),
            pausedAt: null,
            pausedMs: 0,
            minimized: false,
          },
        });
      },
      pauseFocus() {
        const f = get().focus;
        if (f && !f.pausedAt) set({ focus: { ...f, pausedAt: Date.now() } });
      },
      resumeFocus() {
        const f = get().focus;
        if (f?.pausedAt) set({ focus: { ...f, pausedMs: f.pausedMs + Date.now() - f.pausedAt, pausedAt: null } });
      },
      extendFocus(min) {
        const f = get().focus;
        if (f) set({ focus: { ...f, lengthMin: f.lengthMin + min } });
      },
      minimizeFocus(minimized) {
        const f = get().focus;
        if (f) set({ focus: { ...f, minimized } });
      },
      endFocus() {
        const f = get().focus;
        if (!f) return 0;
        const min = Math.min(f.lengthMin, Math.round(focusElapsedMs(f) / 60000));
        if (f.mode === 'focus' && f.taskId && min > 0) {
          const t = get().tasks.find((x) => x.id === f.taskId);
          if (t) get().updateTask(t.id, { focusMin: t.focusMin + min });
        }
        set({ focus: null });
        return f.mode === 'focus' ? min : 0;
      },

      updateSettings(patch) {
        set((s) => ({ settings: { ...s.settings, ...patch } }));
      },
      loadStarter(name) {
        const starter = STARTERS.find((x) => x.name === name);
        if (!starter) return;
        const subj = get().subjects.find((x) => x.name.toLowerCase() === name.toLowerCase());
        const subjectId = subj?.id ?? get().addSubject(starter.name, starter.color, starter.icon);
        const have = new Set(get().topics.filter((t) => t.subjectId === subjectId).map((t) => t.name));
        starter.topics.filter((t) => !have.has(t)).forEach((t) => get().addTopic(subjectId, t));
        return subjectId;
      },
      importData(d) {
        set({ ...empty, ...migrate(d) });
      },
      resetAll() {
        set({ ...empty });
      },
    }),
    {
      name: 'study-manager',
      version: VERSION,
      partialize: (s): Data => pickData(s),
      migrate: (old) => migrate(old as Partial<Data>),
    },
  ),
);

/** Brings an older save (or an imported backup) up to the current shape. */
function migrate(d: Partial<Data>): Data {
  // Topic notes used to be one text box per topic; now they are separate notes.
  const oldNotes: Note[] = (d.topics ?? [])
    .filter((t) => t.notes?.trim())
    .map((t, i) => ({
      id: uid(),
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

function pickData(s: Data): Data {
  return {
    version: VERSION,
    subjects: s.subjects,
    topics: s.topics,
    tasks: s.tasks,
    goals: s.goals,
    problems: s.problems,
    notes: s.notes,
    settings: s.settings,
    focus: s.focus,
  };
}

/** Plain data for a backup file. */
export function exportData(): Data {
  return { ...pickData(useStore.getState()), focus: null };
}
