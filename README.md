# Govillion — Daily U.S. Government Quiz

A daily quiz app that serves the same 10 U.S. government questions to everyone
each calendar day, with a timer and per-day progress saving.

## How it works

- The question bank (61 government questions) and each day's fixed set of 10
  questions live in a Supabase database. The set rotates automatically every
  day (UTC) — no cron job needed.
- Your time and progress for the day are saved in the database, so you can
  close the page and resume later.
- Score, time, and question explanations are shown after each answer and on
  the completion screen.

## Files

```
index.html                  Page shell, fonts, title
src/main.tsx                App entry point
src/App.tsx                 The quiz screen (timer, question view, results)
src/lib/supabase.ts         Database connection
src/lib/daily.ts            Daily set + timer save/load logic
src/index.css               Base styles
tailwind.config.js          Theme colors (navy/gold) and fonts
supabase/migrations/        Database schema (already applied to the live DB)
```

## Run it locally

```bash
npm install
npm run dev
```

## Required environment variables

Create a `.env` file in the project root with two values from your Supabase
project dashboard (Settings → API):

```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

The anon key is safe to expose in the browser — the database rules only allow
reading questions and saving daily progress.

## Publish it yourself

The database is already set up and running — you only need to host the
website. Pick any static host:

**Netlify** (easiest)
1. Push this folder to your GitHub repo (nalod10001/Govillion-2).
2. Go to netlify.com → "Add new site" → "Import an existing project" → pick your repo.
3. Build command: `npm run build` · Publish directory: `dist`
4. Add the two environment variables above under Site settings → Environment variables.
5. Deploy. Done.

**Vercel**
1. Push to GitHub, then vercel.com → "Add New Project" → import the repo.
2. Framework preset: Vite. Add the two environment variables in the project settings.
3. Deploy.

**GitHub Pages**
1. `npm run build`, then publish the `dist` folder (e.g. with the
   `gh-pages` package or the GitHub Actions Vite workflow).
2. Note: environment variables must be present at build time, so set them as
   repository secrets in the build workflow.

## Updating the question bank

Add or edit rows in the `questions` table in the Supabase Table Editor
(https://supabase.com/dashboard). Each row needs: category, prompt (unique),
choices (a JSON list of 4 strings), answer_index (0–3), and explanation.
Tomorrow's daily set will automatically include new questions.
