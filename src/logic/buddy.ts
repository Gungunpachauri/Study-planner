import { cleanDrafts, type Draft, type PlanContext } from './plan';

export interface QuizQuestion {
  q: string;
  options: string[];
  /** Index into options. */
  answer: number;
  why: string;
  picked?: number;
}

export interface NoteDraft {
  title: string;
  /** Formatted text. Always shown through NoteView, which drops anything unsafe. */
  html: string;
  subjectId: string | null;
  topicId: string | null;
  saved?: boolean;
}

/** One message in the chat. Mochi can attach things, which are only added when the person says so. */
export interface Message {
  id: string;
  from: 'me' | 'mochi';
  text: string;
  note?: NoteDraft;
  tasks?: Draft[];
  tasksAdded?: boolean;
  quiz?: QuizQuestion[];
  cards?: { front: string; back: string }[];
  /** Something went wrong; not sent back to the AI. */
  failed?: boolean;
}

export type Reply = Pick<Message, 'text' | 'note' | 'tasks' | 'quiz' | 'cards'>;

const str = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
const list = (x: unknown, max: number): Record<string, unknown>[] => (Array.isArray(x) ? x.slice(0, max).filter((i) => i && typeof i === 'object') : []);

/** Checks the AI's answer: wrong or half-finished parts are left out. */
export function cleanReply(raw: unknown, ctx: PlanContext): Reply {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const reply: Reply = { text: str(r.reply, 6000) };

  const n = r.note as Record<string, unknown> | undefined;
  if (n && str(n.html, 20000)) {
    const [place] = cleanDrafts([{ title: 'x', subject: n.subject, topic: n.topic }], ctx);
    reply.note = { title: str(n.title, 200) || 'Short note', html: str(n.html, 20000), subjectId: place.subjectId, topicId: place.topicId };
  }
  const tasks = cleanDrafts(r.tasks, ctx);
  if (tasks.length) reply.tasks = tasks;

  const quiz = list(r.quiz, 10).flatMap((x): QuizQuestion[] => {
    const options = Array.isArray(x.options) ? x.options.map((o) => str(o, 300)).filter(Boolean) : [];
    const answer = Number(x.answer);
    const ok = str(x.q, 600) && options.length >= 2 && options.length === (x.options as unknown[]).length && Number.isInteger(answer) && answer >= 0 && answer < options.length;
    return ok ? [{ q: str(x.q, 600), options, answer, why: str(x.why, 600) }] : [];
  });
  if (quiz.length) reply.quiz = quiz;

  const cards = list(r.cards, 20).flatMap((x) => (str(x.front, 400) && str(x.back, 800) ? [{ front: str(x.front, 400), back: str(x.back, 800) }] : []));
  if (cards.length) reply.cards = cards;

  if (!reply.text) {
    const made = reply.note || reply.tasks || reply.quiz || reply.cards;
    reply.text = made ? 'Here you go!' : 'Hmm, I lost my words. Could you ask me again?';
  }
  return reply;
}
