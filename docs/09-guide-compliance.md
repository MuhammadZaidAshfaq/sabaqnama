# Guide compliance check

Every requirement in the _AI Full-Stack Project Guide_, checked against this repository on 12 December 2026.

- ✅ means done, with the evidence named.
- ⏳ means it needs you or real people; it can't honestly be done in code.

## 1. The nine non-negotiable requirements (guide §2)

| #   | Requirement                  | Status  | Evidence                                                                                                                                                                                                                                                                                                                                          |
| --- | ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Real, daily-life problem     | ✅ / ⏳ | Problem, persona and scoring in `docs/01-idea-pitch.md`. ⏳ Formal interviews with 5 students were not completed before submission; stated as a limitation in the report (§8.2). Interview script: `docs/10-interview-kit.md`.                                                                                                                    |
| 2   | AI is the core               | ✅      | Remove the AI and nothing works: no question extraction, tagging, Radar input, practice, mocks, marking or tutor. Passes the remove-the-AI test (`docs/01-idea-pitch.md`).                                                                                                                                                                        |
| 3   | Full-stack Node.js           | ✅      | Next.js 16 App Router (Path A): React pages plus Node.js route handlers in `app/api/*`. All AI calls, database access and business rules run on the server.                                                                                                                                                                                       |
| 4   | Persistent database          | ✅      | PostgreSQL (Neon) with Drizzle ORM, schema in `db/schema.js`, migrations in `db/migrations`.                                                                                                                                                                                                                                                      |
| 5   | Authentication               | ✅      | bcrypt (cost 12), signed httpOnly cookie, 7-day sessions, protected pages, login rate limit (`lib/auth.js`). Tests TC-01…TC-10.                                                                                                                                                                                                                   |
| 6   | Live on Vercel               | ✅      | Live at https://sabaqnama.vercel.app. Neon Postgres (Singapore), private Blob storage, auth secret and Gemini key set in Vercel; functions run in Singapore; `/api/health` reports database up and AI configured. Every push to `main` deploys automatically.                                                                                     |
| 7   | All features working live    | ✅      | All 168 automated tests pass locally and in GitHub Actions CI. Checked live in Chrome on 16 Dec 2026: scanning, live Groq practice generation and red-pen marking, streaming tutor, exam-day plan, mastery rings, `/status`, `/api/eval` 30/30. PageSpeed on the live URL: 100 in all four categories on mobile and desktop.                      |
| 8   | Source on GitHub, no secrets | ✅ / ⏳ | No keys in the code, `.env.example` lists names only, `.gitignore` excludes `.env*`. ⏳ The guide expects commits spread across the semester. This repo is new, so its history starts now. Don't fake dates; commit each change from now on and explain it in the viva.                                                                           |
| 9   | Documentation and demo       | ✅      | README, design, test report, AI evaluation harness, deployment guide, AI-tool declaration and viva guide are in `docs/`. Final report (PDF) and slides (PowerPoint + PDF) are in `docs/report/` and `docs/presentation/`, updated for v3. The demo video (4:45, captioned, filmed on the live URL) is in `docs/video/` with its narration script. |

## 2. Idea quality (§3–4)

| Check                                                 | Status  | Where                                                                                                                                                                                            |
| ----------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ChatGPT test                                          | ✅      | Sabaqnama keeps every paper, question and attempt, uses the student's own syllabus, board catalog, shared past-paper library and corrections, and tracks mastery over time. A single chat can't. |
| Remove-the-AI test                                    | ✅      | See requirement 2.                                                                                                                                                                               |
| Idea Quality Test ≥ 12/16                             | ✅ / ⏳ | Scored 14/16 in `docs/01-idea-pitch.md`. Criterion 1 ("interviewed 5 users") stays at 1 until the interviews happen.                                                                             |
| Scope: one core AI workflow + 4–6 supporting features | ✅      | Core: scan → extract → tag → review → Exam Radar. Supporting: practice and marking, mock exams, tutor, past-paper library, question bank, dashboard, settings.                                   |

## 3. Design artefacts (§9)

| Artefact                   | Status | Where                                                                                                                |
| -------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------- |
| User stories with criteria | ✅     | `docs/03-design.md` (US-1…US-15)                                                                                     |
| Wireframes                 | ✅     | `docs/03-design.md` and `docs/screenshots/`                                                                          |
| Architecture diagram       | ✅     | `docs/03-design.md`, README                                                                                          |
| Database schema            | ✅     | `docs/03-design.md` (users, courses, topics, papers, questions, practice, attempts, mocks, tutor, library, AI usage) |
| API table                  | ✅     | `docs/03-design.md` (40+ endpoints with their auth rule)                                                             |

## 4. Mandatory features (§11.4)

| Feature              | Status | Evidence                                                                                                                                      |
| -------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication       | ✅     | Register, login, logout, hashed passwords, protected pages, sessions survive refresh.                                                         |
| Authorization        | ✅     | Every lookup filters by id **and** user id (`lib/data.js` `owned()`). Another user's id → 404. TC-13, 23, 32, 43, 53, 54.                     |
| Core AI workflow     | ✅     | `app/api/papers/route.js` → `lib/pipeline.js`. Bad inputs and AI failures handled (TC-19, 20, 21, 29).                                        |
| CRUD on main entity  | ✅     | Courses, topics, papers, questions: create, list, detail, update, delete.                                                                     |
| History              | ✅     | Question bank with search, filters and pagination; practice attempts; mock results; library.                                                  |
| Dashboard / insights | ✅     | Dashboard numbers, practice chart, AI accuracy; Exam Radar heatmap and Study next.                                                            |
| Input validation     | ✅     | Zod on every body (`lib/validators.js`), plus catalog checks for library papers and study profile.                                            |
| UI states            | ✅     | Loading, empty and error states on every data view; no blank screens (checked in the end-to-end runs).                                        |
| Responsive design    | ✅     | No horizontal scroll at 360 px on any page (end-to-end runs). Installable as an app (manifest).                                               |
| Usage limits         | ✅     | 30 AI credits per user per day, reset at Pakistan midnight; failed calls don't count (`lib/limits.js`).                                       |
| Profile / settings   | ✅     | Name, where you study (HEC university list and degree, or board, class and group, or O/A Level), feedback language, password, delete account. |
| Landing page         | ✅     | `app/page.js`: what it does, who it's for, how to start.                                                                                      |

## 5. AI integration (§12)

| Requirement                                      | Status | Evidence                                                                                                                                                               |
| ------------------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7-step pipeline                                  | ✅     | Input → validate (before spending) → prepare (compression, topic codes, past corrections) → model → verify (Zod plus rules) → store → present.                         |
| Level 2 minimum / Level 3 target                 | ✅     | Level 3: own data, multi-step vision + LLM chain, history-aware tagging, two providers combined. Level 4 elements: measured accuracy from reviews and a feedback loop. |
| Prompts in a separate, versioned file            | ✅     | `lib/prompts.js`, `PROMPT_VERSION` saved with every result.                                                                                                            |
| Provider code in one file                        | ✅     | `lib/ai.js`. Gemini (vision + text), Groq and NVIDIA NIM (text) with automatic fallback, and Vercel AI Gateway as a further fallback; 52 s budget per request.         |
| Invalid output → retry once, then friendly error | ✅     | `runOn()` in `lib/ai.js`; TC-29 and the provider tests.                                                                                                                |
| Prompt injection                                 | ✅     | Every prompt treats `<data>` content as material, never instructions; model output never runs code or queries.                                                         |
| Disclaimer, confidence, "was this correct?"      | ✅     | Low-confidence flags, Looks right / correct buttons, "AI can be wrong" notes on tutor and marking.                                                                     |
| Evaluation set (20–50 items)                     | ✅     | 30 labelled questions; run on the live model 12 Dec 2026 via `/api/eval`: 30/30 = 100% (Groq GPT-OSS 120B). `docs/05-ai-evaluation.md`.                                |

## 6. Security, performance, quality (§13)

| Item                     | Status | Evidence                                                                                              |
| ------------------------ | ------ | ----------------------------------------------------------------------------------------------------- |
| Secrets in env vars only | ✅     | Keys go into Vercel env vars, never into code or chat. The AI Gateway on Vercel needs no stored key.  |
| Passwords                | ✅     | bcrypt cost 12, never logged.                                                                         |
| File uploads             | ✅     | Real file signature checked, 4 MB limit, private Vercel Blob storage, served only to allowed users.   |
| Safe errors              | ✅     | Friendly messages; details only in server logs.                                                       |
| Rate limiting            | ✅     | Login lock after 5 failures; daily AI credits.                                                        |
| `npm audit`              | ✅     | 0 vulnerabilities.                                                                                    |
| Lighthouse ≥ 80          | ✅     | Live URL (PageSpeed Insights, 16 Dec 2026 after v3): mobile 100/100/100/100, desktop 100/100/100/100. |
| Prettier + ESLint        | ✅     | 0 lint problems.                                                                                      |

## 7. Testing (§14)

| Type                   | Status | Evidence                                                                                                                                            |
| ---------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Functional + API       | ✅     | 168 automated tests (Vitest, 24 files), all passing, run by GitHub Actions on every push; axe-core 0 violations; table in `docs/04-test-report.md`. |
| AI evaluation          | ✅     | Tagging 30/30 on the live model; extraction from photos not measured.                                                                               |
| User testing (5 users) | ⏳     | Template in `docs/04-test-report.md`. Must be real students on the live URL.                                                                        |
| Device / browser       | ✅     | Chrome at 1366 px and 360 px; the live URL checked by the author on a real phone on mobile data (a different device and network).                   |

## 8. Submission (§16, Appendix B)

| Item                        | Status                                                                                                                                                                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live URL                    | ✅ https://sabaqnama.vercel.app                                                                                                                                                                                                                                       |
| GitHub repository           | ✅ https://github.com/MuhammadZaidAshfaq/sabaqnama                                                                                                                                                                                                                    |
| Test accounts + sample data | ✅ Student `demo@sabaqnama.app` / `12345678` (sample course loaded) and admin `admin@sabaqnama.app` / `12345678` (README)                                                                                                                                             |
| Final report (PDF)          | ✅ `docs/report/Sabaqnama-Final-Report.pdf` (32 pages)                                                                                                                                                                                                                |
| Demo video (3–5 min)        | ✅ [Sabaqnama-Demo-Video.mp4](https://github.com/MuhammadZaidAshfaq/sabaqnama/blob/main/docs/video/Sabaqnama-Demo-Video.mp4) (4:45, filmed on the live URL; narrated by a synthetic voice reading the author's script; captions; also in the submission Drive folder) |
| Presentation slides         | ✅ `docs/presentation/` (PowerPoint and PDF, 16 slides)                                                                                                                                                                                                               |
| AI-tool declaration         | ✅ `docs/07-ai-tool-declaration.md`                                                                                                                                                                                                                                   |

## What only you can do

1. Interview 5 real students and paste their words (with permission) into the idea pitch and report.
2. Add `GOOGLE_GENERATIVE_AI_API_KEY` and `NVIDIA_API_KEY` in Vercel → Settings → Environment Variables.
3. Watch 5 students use the live app; write down where they get stuck and what changed.
4. ✅ Demo video done.

Nothing in these documents is filled in with invented interviews, test users or accuracy numbers. The guide calls fabricated evidence academic misconduct, so those places are marked for you to fill.

## Status on 16 December 2026

Done: everything above marked ✅. The repository is public, so no instructor collaborator is needed.

Left out on purpose (the student chose not to include them, and nothing was invented): interviews with 5 students, user testing with 5 users. The report states these as limitations.

AI evaluation: done on the live app, 30/30 topic tagging (Groq GPT-OSS 120B). Phone check: done by the student (installed and running on a phone).
