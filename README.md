# Study Manager

A cute "sticker planner" for studying: a spiral notebook with coloured divider tabs on a gingham cloth, candy stickers, washi tape and Mochi the study cat. It covers subjects → topics → tasks, a week plan, a focus timer, a problem log, and a weekly review that tells you what to improve.

## Run it

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173).

- `npm run build` checks types and builds into `dist/`
- `npm run typecheck` only checks types
- `npm test` checks the sync merging and the plain-text reader

## Cloud sync (free)

Sync uses Firebase's free Spark plan: Google sign-in plus Firestore. Without it the app works on one device only.

1. Create a project at https://console.firebase.google.com and stay on the Spark plan.
2. **Authentication → Sign-in method**: switch on Google.
3. **Firestore Database**: create a database in production mode, paste `firestore.rules` into its Rules tab, and publish.
4. **Project settings → Your apps**: add a web app and copy its config into `src/cloud/config.ts`.
5. **Authentication → Settings → Authorized domains**: add `<your-username>.github.io`.

Then press **Settings → Sign in with Google** on every device. Devices merge item by item, and edits made offline are sent the next time the app is open online.

### Free AI for Mochi (optional)

"Tell Mochi" on the Today page turns plain text into tasks. A built-in reader does this on your device. For the Mochi chat, help inside notes, and vague requests ("3 hours for my interview"), connect Gemini through Firebase AI Logic, which has a free tier on the Spark plan:

1. Firebase console → **AI Services → AI Logic → Get started**, and choose the **Gemini Developer API**.
2. Create a **reCAPTCHA Enterprise** website key for `<your-username>.github.io`, register it under **Security → App Check** for the web app, and put it in `recaptchaKey` in `src/cloud/config.ts`.
3. To use the AI on localhost, add the debug token printed in the browser console under **App Check → Apps → Manage debug tokens**.

With the AI on, these are sent to Google when you use it: your message, your name, subject and topic names, today's tasks, and the notes of the topic you chose (or the note you asked Mochi to change). The chat itself is kept on that device only. If the AI can't answer, the built-in reader takes over.

## Hosting (free)

In the GitHub repo, set **Settings → Pages → Source** to **GitHub Actions**. Every push to `main` then tests, builds and publishes the app.

## Your data

Your data is always stored in this browser (localStorage), and in your Firebase project once you sign in. Use **Settings → Backup** to save a copy, and **Restore** to load one.

## Pages

- **Mochi**: the button in the corner opens a chat with your study buddy (needs the AI). It explains things, writes short notes, makes quizzes and flashcards, and plans tasks. It only adds something when you tap the button under it.
- **Subtopics**: paste a heading with a list under it into Tell Mochi and you get one task with subtopics to tick off.
- **Today**: a greeting, an **Up next** card with a one-click focus timer, **Tell Mochi** (write your plan in plain words, check the list, add it), quick add for one task, tasks waiting from earlier days, your daily goal ring, tomorrow's tasks.
- **Categories**: every task form has **+ New category**, for things like Fitness or Home. Tasks without one go to General.
- **Week**: goals for each subject with progress rings, seven days in a column (drag tasks between days), and a **Someday** list for tasks without a day.
- **Subjects**: pastel subject cards and ready-made roadmaps (DSA, Gen AI, Machine Learning, System Design). Open a subject to see two tabs:
  - **Topics**: mark them done, rate your confidence (1 to 5 hearts), add tasks.
  - **Notes**: sticky notes with highlighters, checklists, code and more, each with a topic you choose (or General). Filter by topic, search, pin, and pick a colour.
  - **Pictures**: paste a screenshot, drag one in, or use the picture button. Each is made smaller and kept in this browser's database; when you are signed in it also syncs. Backups include them.
  - **Recap**: every topic has a Recap button that shows all its notes in one readable list, with a quick box to add a note. **Test my memory** covers the highlighted parts until you tap them. You can also open it from the notebook button on a task, the Recap button on the Up next card, and inside the focus timer.
- **My stickers** (Settings): use your own GIFs and pictures for the study buddy, the focus timer, breaks, finished tasks and empty pages. They are saved like note pictures: on your device and, when signed in, in your own cloud. They are never part of this repo or the website.
- **Problems**: a DSA problem log with difficulty, solved / with hint / stuck, the pattern it uses, and a redo flag ("+ Today" turns a redo into a task). Shows stats and the patterns you've practised.
- **Review**: your week-in-review card, tips on what to improve, study time per day, subject breakdown, weak topics, and a study heatmap. The week gets a grade stamp.
- **Settings** (the gear button): your name and daily goal, focus and break length and chime, the day your week starts on, Day / Night / Auto look, **Fresh start**, and backup, restore or delete your data.

**Fresh start:** Settings → "Start fresh from tomorrow" removes all tasks, problems, week goals and topic ratings. Subjects, topics and notes stay. Your streak and stats count from tomorrow, and weeks begin on tomorrow's weekday.

**Focus timer:** press ▶ on any task, or "Start focus" on the Up next card. It's a Pomodoro-style timer that runs for the task's own minutes (less what you already did): pause, +5 min, take a break, or minimize it to a small pill while you use the app. Time you focus is logged on the task, and it survives a page reload.

**Install on your phone:** open the GitHub Pages address on your phone and choose "Add to Home screen". It works offline.

## Code

```
src/
  main.tsx          starts the app
  App.tsx           header, notebook tabs, and which page is open
  pages/            one folder per page: today, week, subjects, problems, review, settings
  components/       pieces shared by pages: focus timer, topic recap, Mochi, icons, small UI kit
    notes/          note editor, read-only view, topic recap
    buddy/          the Mochi chat and the things Mochi makes
    tasks/          task row, quick add, task editor, finish dialog
  logic/            plain functions and types, no UI: dates, weekly stats and tips, text to tasks, roadmaps
  store/            all app data (Zustand), old-save migration, pop-up messages
  cloud/            Firebase: sign-in and sync, merging, AI, and your config
  lib/              confetti and chime
  styles/           tokens.css has the colours and fonts; then one file per area
tests/              merging and text-to-tasks tests
firestore.rules     who can read what in the cloud
```

Built with React, TypeScript and Vite.
