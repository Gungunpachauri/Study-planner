import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { cleanDrafts, type Draft, type PlanContext } from '../logic/plan';
import { recaptchaKey } from './config';
import { app } from './firebase';

/** Small and quick, and free on Firebase's Spark plan. */
const MODEL = 'gemini-3.5-flash-lite';

// App Check lets only this app use the AI quota.
if (import.meta.env.DEV) Object.assign(self, { FIREBASE_APPCHECK_DEBUG_TOKEN: true });
initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaKey), isTokenAutoRefreshEnabled: true });

const model = getGenerativeModel(
  getAI(app, { backend: new GoogleAIBackend() }),
  {
    model: MODEL,
    systemInstruction: `You turn a student's message into a short list of concrete study tasks for their planner.
- Keep every task they mention, with their lengths and days. Do not add extras to a clear list.
- If the message is vague ("3 hours for my interview on Friday"), break it into 2 to 6 realistic tasks that fit the time they have.
- Titles are short and start with a verb, in the language the student used.
- subject and topic must be copied exactly from the lists given. Leave them out if nothing fits.
- kind is learn (new material), practice (solving, building) or revise (going over old material).
- date is YYYY-MM-DD. Use today unless they say another day.`,
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
      responseSchema: Schema.array({
        items: Schema.object({
          properties: {
            title: Schema.string(),
            subject: Schema.string(),
            topic: Schema.string(),
            kind: Schema.enumString({ enum: ['learn', 'practice', 'revise'] }),
            minutes: Schema.integer(),
            date: Schema.string(),
          },
          optionalProperties: ['subject', 'topic'],
        }),
      }),
    },
  },
  { timeout: 20000 },
);

export async function askAI(text: string, ctx: PlanContext): Promise<Draft[]> {
  const weekday = new Date(`${ctx.today}T12:00`).toLocaleDateString('en', { weekday: 'long' });
  const lists = ctx.subjects.map((s) => ({ subject: s.name, topics: ctx.topics.filter((t) => t.subjectId === s.id).map((t) => t.name) }));
  const result = await model.generateContent(
    `Today is ${weekday}, ${ctx.today}.\nSubjects and topics: ${JSON.stringify(lists)}\n\nStudent's message:\n${text}`,
  );
  return cleanDrafts(JSON.parse(result.response.text()), ctx);
}
