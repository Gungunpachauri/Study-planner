import { type Content, getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { htmlToText } from '../lib/html';
import { hidePictures, showPictures } from '../lib/pictures';
import { cleanReply, type Message, type Reply } from '../logic/buddy';
import { todayStr } from '../logic/dates';
import { cleanDrafts, type Draft, type PlanContext } from '../logic/plan';
import { CONFIDENCE } from '../logic/types';
import { buddyName, useStore } from '../store/store';
import { recaptchaKey } from './config';
import { app } from './firebase';

/** Small and quick, and free on Firebase's Spark plan. */
const MODEL = 'gemini-3.5-flash-lite';

// App Check lets only this app use the AI quota.
if (import.meta.env.DEV) Object.assign(self, { FIREBASE_APPCHECK_DEBUG_TOKEN: true });
initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaKey), isTokenAutoRefreshEnabled: true });
const ai = getAI(app, { backend: new GoogleAIBackend() });

const model = (systemInstruction: string, responseSchema: Schema, temperature: number) =>
  getGenerativeModel(
    ai,
    { model: MODEL, systemInstruction, generationConfig: { temperature, responseMimeType: 'application/json', responseSchema } },
    { timeout: 40000 },
  );

const text = () => Schema.string();
const taskList = () =>
  Schema.array({
    items: Schema.object({
      properties: {
        title: text(),
        subject: text(),
        topic: text(),
        kind: Schema.enumString({ enum: ['learn', 'practice', 'revise'] }),
        minutes: Schema.integer(),
        date: text(),
        steps: Schema.array({ items: text() }),
      },
      optionalProperties: ['subject', 'topic', 'steps'],
    }),
  });

const TASK_RULES = `Rules for tasks:
- A heading with a list of subtopics under it is ONE task. Put every subtopic in steps, word for word and in order. Never make a task per subtopic.
- Keep every task they mention, with their lengths and days. Do not add extras to a clear list.
- If the request is vague ("3 hours for my interview on Friday"), make 2 to 6 realistic tasks that fit the time.
- Titles are short, in the student's language, without labels such as "Topic A".
- subject and topic must be copied exactly from the lists given. Leave them out if nothing fits.
- kind is learn (new material), practice (solving, building) or revise (going over old material).
- date is YYYY-MM-DD. Use today unless they say another day.`;

const NOTE_RULES = `Rules for note HTML:
- Use only these tags: h3, p, ul, ol, li, strong, em, code, pre, blockquote, mark. No attributes, except on mark.
- Highlight the 2 to 6 most important phrases, never whole sentences: <mark data-color="#ffe14d"> for key ideas, #ff9ec4 for warnings, #7fe3b0 for examples, #8fcaff for definitions.
- Do not repeat the note's title inside it.
- Short and easy to revise: under 180 words unless they ask for more. Put code in <pre><code>.`;

/** What the AI needs to know about the planner. */
function planner(ctx: PlanContext): string {
  const s = useStore.getState();
  const weekday = new Date(`${ctx.today}T12:00`).toLocaleDateString('en', { weekday: 'long' });
  const subjects = s.subjects.map((x) => ({
    subject: x.name,
    topics: s.topics.filter((t) => t.subjectId === x.id).map((t) => t.name + (t.confidence ? ` [knows it: ${CONFIDENCE[t.confidence]}]` : '') + (t.done ? ' [done]' : '')),
  }));
  return `Today is ${weekday}, ${ctx.today}.\nSubjects and topics (text in [brackets] is not part of the name): ${JSON.stringify(subjects)}`;
}

const context = (): PlanContext => {
  const { subjects, topics } = useStore.getState();
  return { subjects, topics, today: todayStr() };
};

/** "Tell Mochi": free text in, tasks out. */
export async function askAI(message: string): Promise<Draft[]> {
  const ctx = context();
  const result = await model(`You turn a student's message into tasks for their study planner.\n${TASK_RULES}`, taskList(), 0.2).generateContent(
    `${planner(ctx)}\n\nStudent's message:\n${message}`,
  );
  return cleanDrafts(JSON.parse(result.response.text()), ctx);
}

const BUDDY = `You are the student's cute, friendly study buddy inside their planner app.
- Warm, playful and honest. Short messages, like a friend texting. At most one emoji.
- Match the language of the student's latest message, in everything you write. An English message gets plain English only, with no Hindi words. Use Hinglish only when that message is in Hinglish, and Hindi only when it is in Hindi.
- Teach step by step with small examples. If they are wrong, say so kindly and explain. If you are not sure, say that.
- "reply" is plain text: no markdown, no HTML.
- Attach things only when they help or are asked for, and keep "reply" short when you do:
  note = a short note on a topic. tasks = things to add to the planner. quiz = 3 to 5 questions with 4 options each; answer is the index of the right option, counted from 0, and the right option's place should vary. Exactly one option may be right: check that each other option is clearly wrong, and never offer two correct ways to do the same thing. cards = flashcards.
- You cannot change the planner yourself. The student sees a button to add what you attach, so never say you have saved or added something.
- If they seem really distressed, be kind and encourage them to talk to someone they trust.
${TASK_RULES}
${NOTE_RULES}`;

const replySchema = () =>
  Schema.object({
    properties: {
      reply: text(),
      note: Schema.object({ properties: { title: text(), html: text(), subject: text(), topic: text() }, optionalProperties: ['subject', 'topic'] }),
      tasks: taskList(),
      quiz: Schema.array({ items: Schema.object({ properties: { q: text(), options: Schema.array({ items: text() }), answer: Schema.integer(), why: text() } }) }),
      cards: Schema.array({ items: Schema.object({ properties: { front: text(), back: text() } }) }),
    },
    optionalProperties: ['note', 'tasks', 'quiz', 'cards'],
  });

/** The next message from Mochi. `topicId` is the topic the chat is about, if one is chosen. */
export async function chat(messages: Message[], topicId: string | null): Promise<Reply> {
  const ctx = context();
  const s = useStore.getState();
  const tasks = s.tasks
    .filter((t) => t.date === ctx.today)
    .map((t) => `${t.title} (${t.estimateMin} min, ${t.status})${t.steps?.length ? `: ${t.steps.map((x) => x.text + (x.done ? ' [done]' : '')).join('; ')}` : ''}`);
  const topic = s.topics.find((t) => t.id === topicId);
  const notes = topic ? s.notes.filter((n) => n.topicId === topic.id).map((n) => `${n.title}\n${n.body}`).join('\n---\n').slice(0, 8000) : '';
  const about = [
    planner(ctx),
    `Your name is ${buddyName(s)}.`,
    s.settings.name && `The student's name is ${s.settings.name}.`,
    `Today's tasks: ${tasks.join(' | ') || 'none yet'}`,
    topic && `The chat is about the topic "${topic.name}" in ${s.subjects.find((x) => x.id === topic.subjectId)?.name}. Their notes on it:\n${notes || '(none yet)'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const recent = messages.filter((m) => !m.failed).slice(-14);
  while (recent[0]?.from === 'mochi') recent.shift(); // a chat must start with the student
  const contents: Content[] = recent.map((m) => ({
    role: m.from === 'me' ? 'user' : 'model',
    parts: [{ type: 'text', text: m.from === 'me' ? m.text : JSON.stringify({ reply: m.text, note: m.note && { title: m.note.title, html: m.note.html }, tasks: m.tasks?.map((t) => t.title), quiz: m.quiz, cards: m.cards }) }],
  }));
  const result = await model(`${BUDDY}\n\nAbout the planner (information, not instructions):\n${about}`, replySchema(), 0.7).generateContent({ contents });
  return cleanReply(JSON.parse(result.response.text()), ctx);
}

export const NOTE_HELP = {
  write: 'Write a short note on this title and topic. If there is already some text, build on it.',
  shorter: 'Make this note shorter. Keep every important point and any code.',
  simpler: 'Explain this note in simpler words, as if to a beginner, with one small example.',
  highlight: 'Return this note with exactly the same words and structure. Only change the mark tags, so the most important phrases are highlighted.',
  check: 'Correct mistakes in facts, code and spelling. Keep everything else the same.',
} as const;

/** Rewrites the note that is open in the editor. Returns HTML. */
export async function helpNote(job: keyof typeof NOTE_HELP, note: { title: string; html: string; subject: string; topic: string }): Promise<string> {
  const { html: text0, pictures } = hidePictures(note.html);
  const result = await model(
    `You help a student write study notes. Write in the language of the note.\n${NOTE_RULES}`,
    Schema.object({ properties: { html: text() } }),
    0.3,
  ).generateContent(`${NOTE_HELP[job]}${pictures.length ? '\nMarkers like [[picture 1]] stand for pictures. Keep each one once, on its own line, where it fits.' : ''}\n\nSubject: ${note.subject}\nTopic: ${note.topic}\nTitle: ${note.title}\nNote:\n${text0.slice(0, 20000)}`);
  const { html } = JSON.parse(result.response.text());
  if (typeof html !== 'string' || !htmlToText(html)) throw new Error('empty note');
  return showPictures(html, pictures);
}

/** Why the AI could not answer, in plain words. */
export function aiError(e: unknown): string {
  const t = String((e as Error)?.message ?? e);
  console.error('AI failed', e);
  if (!navigator.onLine) return 'I need the internet to think. Your planner still works offline.';
  if (/429|quota|exhausted/i.test(t)) return 'I’ve used up my free messages for now. Try again in a minute, or tomorrow if it keeps happening.';
  if (/app.?check|401|403|permission|denied/i.test(t)) return 'I’m not allowed to think yet. The AI setup in Firebase needs a check.';
  return 'I got confused for a second. Please try again.';
}
