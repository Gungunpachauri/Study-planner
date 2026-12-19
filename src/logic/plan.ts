import type { Kind, Step, Subject, Topic } from './types';

/** A task read from free text, shown for checking before it is added. */
export interface Draft {
  title: string;
  /** null = no subject matched. */
  subjectId: string | null;
  topicId: string | null;
  kind: Kind;
  estimateMin: number;
  date: string | null;
  /** Subtopics to tick off. Missing when there are none. */
  steps?: Step[];
}

export interface PlanContext {
  subjects: Pick<Subject, 'id' | 'name'>[];
  topics: Pick<Topic, 'id' | 'subjectId' | 'name'>[];
  /** YYYY-MM-DD */
  today: string;
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const VERBS =
  'solve|do|read|revise|review|recap|watch|learn|practi[cs]e|study|finish|complete|write|make|build|start|call|go|code|implement|prepare|attend|submit|clean|buy';
const DATE = new RegExp(`\\b(?:(?:on|by|for|this|next)\\s+)?(day after tomorrow|tomorrow|tmrw|today|tonight|someday|${DAYS.join('|')})\\b`, 'i');
const BULLET = /^\s*(?:[-*•–]|\d{1,2}[.)])\s+/;
const FILLER =
  /^(?:(?:ok(?:ay)?|so|hi|hey|and|then|also|first(?:ly)?|next|after that|finally|lastly|please|maybe|i(?:'|’)?ll|i will|i(?:'|’)?m going to|i am going to|i have to|i need to|i want to|i(?:'|’)?ve got to|i should|i must|need to|have to|want to|let(?:'|’)?s)\b[\s,]*)+/i;

function shift(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const x = new Date(y, m - 1, d + days);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

function readDate(word: string, today: string): string | null {
  const w = word.toLowerCase();
  if (w === 'someday') return null;
  if (w === 'today' || w === 'tonight') return today;
  if (w === 'tomorrow' || w === 'tmrw') return shift(today, 1);
  if (w === 'day after tomorrow') return shift(today, 2);
  const [y, m, d] = today.split('-').map(Number);
  return shift(today, (DAYS.indexOf(w) - new Date(y, m - 1, d).getDay() + 7) % 7);
}

/** Finds a length like "1.5 hours", "1h 30m" or "half an hour", and takes it out of the text. */
function takeMinutes(text: string): { min: number | null; rest: string } {
  const pre = '(?:\\b(?:for|about|around)\\s+)*';
  const rules: [RegExp, (m: RegExpMatchArray) => number][] = [
    [new RegExp(`${pre}\\bhalf an hour\\b`, 'i'), () => 30],
    [
      new RegExp(`${pre}\\b(\\d+(?:\\.\\d+)?)\\s*(?:hours?|hrs?|h)(?:\\s*(?:and\\s+)?(\\d+)\\s*(?:minutes?|mins?|m))?\\b`, 'i'),
      (m) => Number(m[1]) * 60 + Number(m[2] ?? 0),
    ],
    [new RegExp(`${pre}\\b(\\d+)\\s*(?:minutes?|mins?|m)\\b`, 'i'), (m) => Number(m[1])],
    [new RegExp(`${pre}\\b(?:an|one) hour\\b`, 'i'), () => 60],
    [new RegExp(`${pre}\\btwo hours\\b`, 'i'), () => 120],
  ];
  for (const [re, value] of rules) {
    const m = text.match(re);
    if (m) return { min: clampMin(value(m)), rest: text.replace(re, ' ') };
  }
  return { min: null, rest: text };
}

export const clampMin = (n: number) => Math.min(480, Math.max(5, Math.round(n) || 30));

/** How long a focus session on a task should be: its planned minutes, less what is already logged. */
export function focusLength(task: { estimateMin: number; focusMin: number } | undefined, usual: number): number {
  const left = task ? Math.round(task.estimateMin - task.focusMin) : 0;
  return left > 0 ? left : usual;
}

/** Lower-case words without plural endings, with spaces around, so whole words can be matched. */
function norm(s: string): string {
  const words = s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.length > 3 && !w.endsWith('ss') ? w.replace(/s$/, '') : w));
  return ` ${words.join(' ')} `;
}

/** How well a name matches the text: the length of the longest part found, or 0. */
function score(text: string, name: string): number {
  const parts = [name, ...name.split(/[&/(),]|\band\b/i)].flatMap((p) => [p, p.replace(/\s+basics$/i, '')]);
  let best = 0;
  for (const p of parts) {
    const n = norm(p).trim();
    if (n.length && (text.includes(` ${n} `) || (n.includes(' ') && text.includes(` ${n.replace(/ /g, '')} `)))) best = Math.max(best, n.length);
  }
  return best;
}

function best<T extends { name: string }>(text: string, list: T[]): T | undefined {
  let top = 0;
  let found: T | undefined;
  for (const x of list) {
    const s = score(text, x.name);
    if (s > top) [top, found] = [s, x];
  }
  return found;
}

/** Takes markdown signs off a line: "**Lists** (`dict`)" becomes "Lists (dict)". */
const plain = (s: string) => s.replace(/^\s*#{1,6}\s+/, '').replace(/\*\*|__|`/g, '').trim();

const kindOf = (text: string): Kind =>
  /\b(revis\w*|review|recap|repeat)\b/i.test(text)
    ? 'revise'
    : /\b(solve|practi[cs]\w*|problems?|questions?|exercises?|build|code|coding|implement|leetcode)\b/i.test(text)
      ? 'practice'
      : 'learn';

/** Reads one task. A text with only a length in it gives { min } and no task. */
function readTask(text: string, ctx: PlanContext, date: string | null, lineSubject: string | null): { min: number | null; draft?: Draft } {
  const { min, rest } = takeMinutes(text);
  const title = rest
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(FILLER, '')
    .replace(/^[-–—:\s]+|[-–—:\s]+$/g, '')
    .replace(/\s+(?:for|on|by)$/i, '');
  if (!/[\p{L}\p{N}]/u.test(title)) return { min };

  const n = norm(title);
  const subject = best(n, ctx.subjects);
  const subjectId = subject?.id ?? lineSubject;
  const topic = best(n, subjectId ? ctx.topics.filter((t) => t.subjectId === subjectId) : ctx.topics);
  const kind = kindOf(title);
  // Just "dsa": use the name as it is written in the planner.
  const exact = [subject, topic].find((x) => x?.name.toLowerCase() === title.toLowerCase());
  return {
    min,
    draft: {
      title: exact?.name ?? title[0].toUpperCase() + title.slice(1),
      subjectId: subjectId ?? topic?.subjectId ?? null,
      topicId: topic?.id ?? null,
      kind,
      estimateMin: min ?? { learn: 30, practice: 45, revise: 20 }[kind],
      date,
    },
  };
}

/** Reads a line that may hold several tasks: "solve 3 problems 1 hour, read RAG and revise trees". */
function readLine(raw: string, ctx: PlanContext, out: Draft[]) {
  const andVerb = `\\s+and\\s+(?=(?:${VERBS})\\b)`;
  const splitter = new RegExp(`[,;]+|[.!?]+(?:\\s+|$)|\\s+(?:and\\s+)?(?:then|after that)\\s+|${andVerb}`, 'i');
  let line = plain(raw.replace(BULLET, ''));
  let lineDate: string | null = ctx.today;
  let lineSubject: string | null = null;

  // "DSA: trees, graphs" or "Tomorrow: ..." sets the subject or day for the whole line.
  const head = line.match(/^\s*([^:,]{1,40}):\s+(.+)$/);
  if (head) {
    const day = head[1].match(DATE);
    const subject = best(norm(head[1]), ctx.subjects);
    if (day || subject) {
      if (day) lineDate = readDate(day[1], ctx.today);
      if (subject) lineSubject = subject.id;
      line = head[2];
    }
  }

  for (const piece of line.split(splitter)) {
    let seg = (piece ?? '').trim().replace(FILLER, '');
    if (!seg) continue;
    let date = lineDate;
    const day = seg.match(DATE);
    if (day) {
      date = readDate(day[1], ctx.today);
      if (day.index === 0) lineDate = date; // "tomorrow revise trees, read RAG" covers both
      seg = seg.replace(DATE, ' ').trim().replace(FILLER, '');
    }
    const { min, draft } = readTask(seg, ctx, date, lineSubject);
    if (draft) out.push(draft);
    // Only a length, as in "trees, 45 min": it belongs to the task before it.
    else if (min && out.length) out[out.length - 1].estimateMin = min;
  }
}

/** "Study:", "Subtopics:" and so on: introduces a list, and is not a task itself. */
const LABEL = /^(?:study|learn|read|cover|practi[cs]e|solve|revise|review|(?:sub-?)?topics?|includes?|things to (?:study|learn|do)|what to (?:study|learn))\s*:?$/i;
/** A heading that only says "these are my tasks". */
const TODO = /^(?:my\s+)?(?:to-?\s?do(?:\s+list)?|tasks?|plan|list|goals?|work)?$/i;
const SYMBOL = /^\s*[-*•–]\s+/;

/**
 * Turns plain text into tasks, on this device. Unclear things are left for the
 * person to fix. A heading with a list under it is one task with subtopics.
 */
export function parsePlan(text: string, ctx: PlanContext): Draft[] {
  const out: Draft[] = [];
  const lines = text.split('\n').filter((l) => l.trim());
  const isLabel = (l: string | undefined) => !!l && LABEL.test(plain(l));

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Find the list under this line, skipping a label such as "Study:".
    let j = i + 1;
    let label = '';
    if (isLabel(lines[j])) label = plain(lines[j++]);
    const style = lines[j] && BULLET.test(lines[j]) ? SYMBOL.test(lines[j]) : null;
    const isHeading = style !== null && !SYMBOL.test(line) && !(BULLET.test(line) && !style);
    if (!isHeading) {
      if (!isLabel(line)) readLine(line, ctx, out);
      continue;
    }
    const first = lines[j];
    const items: string[] = [];
    while (j < lines.length) {
      if (isLabel(lines[j]) && items.length) label = plain(lines[j]);
      else if (BULLET.test(lines[j]) && SYMBOL.test(lines[j]) === style) items.push(plain(lines[j].replace(BULLET, '')));
      else break;
      j++;
    }
    // "2) RAG" then one "- call mom" are two tasks, unless the second is indented.
    if (BULLET.test(line) && items.length < 2 && !/^\s{2,}|^\t/.test(first)) {
      readLine(line, ctx, out);
      continue;
    }
    i = j - 1;

    let heading = plain(line.replace(BULLET, '')).replace(/^(?:topic|day|part|section|module|chapter|unit|step)\s+\w{1,3}\s*[-–—:.)]+\s*/i, '');
    const day = heading.match(DATE);
    const date = day ? readDate(day[1], ctx.today) : ctx.today;
    if (day) heading = heading.replace(DATE, ' ').trim();
    const name = heading.replace(/[-–—:\s]+$/, '');
    const isTask = !TODO.test(name) && !isLabel(name) && (takeMinutes(heading).min !== null || !items.some((x) => takeMinutes(x).min !== null));
    if (isTask) {
      const { draft } = readTask(heading, ctx, date, null);
      if (draft) {
        if (label && draft.kind === 'learn') draft.kind = kindOf(label);
        out.push({ ...draft, steps: toSteps(items) });
        continue;
      }
    }
    // "Today:" or "DSA:" over a list of separate tasks.
    const subject = best(norm(name), ctx.subjects);
    for (const item of items) {
      const from = out.length;
      readLine(item, ctx, out);
      for (const d of out.slice(from)) {
        if (day && !DATE.test(item)) d.date = date;
        if (subject && !d.subjectId) d.subjectId = subject.id;
      }
    }
  }
  return out.slice(0, 20);
}

/** Up to 30 subtopics, nothing ticked yet. */
export const toSteps = (items: string[]): Step[] =>
  items
    .map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, 30)
    .map((text) => ({ text, done: false }));

/** Checks what the AI sent back: only real subjects, topics, days and lengths get through. */
export function cleanDrafts(raw: unknown, { subjects, topics, today }: PlanContext): Draft[] {
  if (!Array.isArray(raw)) return [];
  const same = (a: unknown, b: string) => typeof a === 'string' && a.trim().toLowerCase() === b.toLowerCase();
  return raw.slice(0, 20).flatMap((r): Draft[] => {
    const title = typeof r?.title === 'string' ? r.title.trim().slice(0, 200) : '';
    if (!title) return [];
    const subject = subjects.find((s) => same(r.subject, s.name));
    const topic = topics.find((t) => same(r.topic, t.name) && (!subject || t.subjectId === subject.id));
    const steps = Array.isArray(r.steps) ? toSteps(r.steps.filter((x: unknown) => typeof x === 'string')) : [];
    const day = typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && shift(r.date, 0) === r.date ? r.date : today;
    return [
      {
        title,
        subjectId: subject?.id ?? topic?.subjectId ?? null,
        topicId: topic?.id ?? null,
        kind: r.kind === 'practice' || r.kind === 'revise' ? r.kind : 'learn',
        estimateMin: clampMin(Number(r.minutes)),
        date: day < today ? today : day,
        ...(steps.length > 0 && { steps }),
      },
    ];
  });
}
