import type { Stickers } from '../lib/stickers';

/** The app's pages. */
export type Tab = 'today' | 'week' | 'subjects' | 'problems' | 'review' | 'settings';

export type Kind = 'learn' | 'practice' | 'revise';

export const KINDS: { id: Kind; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'practice', label: 'Practice' },
  { id: 'revise', label: 'Revise' },
];

/** Confidence 1–5, shown as hearts. */
export const CONFIDENCE = ['', 'Lost', 'Shaky', 'Okay', 'Good', 'Mastered'];

export interface Subject {
  id: string;
  name: string;
  color: string;
  /** Key into the subject icon set (see ui/icons.tsx). */
  icon: string;
  /** Older saves had an emoji; kept only so migration can read it. */
  emoji?: string;
  createdAt: number;
}

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  /** 1–5 after you rate it; null = not rated yet. */
  confidence: number | null;
  notes: string;
  done: boolean;
}

/** One subtopic inside a task, ticked off on its own. */
export interface Step {
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  subjectId: string;
  topicId: string | null;
  title: string;
  kind: Kind;
  estimateMin: number;
  /** Planned day (YYYY-MM-DD); null = "Someday", not planned yet. */
  date: string | null;
  status: 'todo' | 'done';
  doneAt: number | null;
  /** The day it was actually finished. */
  doneDate: string | null;
  /** Real minutes spent, entered when finishing. */
  spentMin: number | null;
  /** Minutes logged on it with the focus timer. */
  focusMin: number;
  /** Subtopics to cover. Missing when there are none. */
  steps?: Step[];
  notes: string;
  /** How many times it was moved to another day. */
  rescheduled: number;
  createdAt: number;
}

export interface Goal {
  id: string;
  /** First day of the week (YYYY-MM-DD). */
  weekStart: string;
  subjectId: string;
  text: string;
  done: boolean;
}

export interface Note {
  id: string;
  subjectId: string;
  /** The topic it belongs to; null = a general note for the subject. */
  topicId: string | null;
  title: string;
  /** Plain text, for search and note cards. */
  body: string;
  /** The same text with formatting, as HTML. Missing on notes written before formatting existed. */
  doc?: string;
  color: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Sticky-note colours. */
export const NOTE_COLORS = ['#ffd6e6', '#e6dcff', '#d3f5e8', '#fff0b8', '#ffe0d0', '#d8edff'];

export type Difficulty = 'easy' | 'medium' | 'hard';
export type ProblemStatus = 'solved' | 'hint' | 'unsolved';

export interface Problem {
  id: string;
  subjectId: string;
  topicId: string | null;
  title: string;
  link: string;
  difficulty: Difficulty;
  status: ProblemStatus;
  /** Flagged to try again later. */
  redo: boolean;
  notes: string;
  date: string;
  createdAt: number;
}

export interface Settings {
  name: string;
  dailyGoalMin: number;
  focusMin: number;
  breakMin: number;
  theme: 'auto' | 'light' | 'dark';
  sound: boolean;
  /** Weekday weeks begin on (0 = Sunday … 6 = Saturday). */
  weekStartDay: number;
  /** Progress (streak, stats) counts from this day; '' = from the beginning. */
  startDate: string;
  /**
   * Your own stickers, as picture ids. These three stay out of DEFAULT_SETTINGS: a device
   * that only just got this version must not look as if it had chosen "none".
   */
  stickers?: Stickers;
  palette?: 'candy' | 'cherry';
  /** What you call the study buddy; Mochi when empty. */
  buddyName?: string;
}

/** The running focus timer. Timestamp-based: never counts ticks. */
export interface FocusState {
  taskId: string | null;
  mode: 'focus' | 'break';
  lengthMin: number;
  startedAt: number;
  /** When paused, the time it was paused at. */
  pausedAt: number | null;
  /** Total milliseconds spent paused so far. */
  pausedMs: number;
  minimized: boolean;
}

export interface Data {
  version: number;
  subjects: Subject[];
  topics: Topic[];
  tasks: Task[];
  goals: Goal[];
  problems: Problem[];
  notes: Note[];
  settings: Settings;
  focus: FocusState | null;
}

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  dailyGoalMin: 120,
  focusMin: 25,
  breakMin: 5,
  theme: 'auto',
  sound: true,
  weekStartDay: 1,
  startDate: '',
};

/** Subject colours: candy stickers. Text on them is always dark ink. */
export const COLORS = ['#ff9ec4', '#c9b6ff', '#8fe3c4', '#ffd966', '#9fd3ff', '#ffbb96', '#ff9a8b', '#b6e88a'];

export const DIFFICULTY: Record<Difficulty, { label: string; color: string }> = {
  easy: { label: 'Easy', color: '#8fe3c4' },
  medium: { label: 'Medium', color: '#ffd966' },
  hard: { label: 'Hard', color: '#ff9ec4' },
};

export const PROBLEM_STATUS: Record<ProblemStatus, { label: string }> = {
  solved: { label: 'Solved' },
  hint: { label: 'With hint' },
  unsolved: { label: 'Stuck' },
};
