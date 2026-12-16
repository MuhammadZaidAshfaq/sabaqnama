# Sabaqnama · سبق نامہ

[![CI](https://github.com/MuhammadZaidAshfaq/sabaqnama/actions/workflows/ci.yml/badge.svg)](https://github.com/MuhammadZaidAshfaq/sabaqnama/actions/workflows/ci.yml) · [Live status](https://sabaqnama.vercel.app/status) · PageSpeed 100 / 100 / 100 / 100 (mobile and desktop)

**Find the questions that come back.** For students in Pakistan (university, Matric, Intermediate, O and A Level) who revise from scattered past papers, Sabaqnama is a mobile-friendly web app that reads photos of past papers, tags every question to the course syllabus, and shows which topics keep coming back. It then writes fresh practice questions in the same style and marks your answers. Unlike flipping through WhatsApp photos or asking a chatbot one paper at a time, it remembers your whole course across papers and semesters, and it learns from your corrections.

**Live app:** https://sabaqnama.vercel.app  
**Source:** https://github.com/MuhammadZaidAshfaq/sabaqnama  
**Status page:** https://sabaqnama.vercel.app/status (AI calls, success rate and latency per model, refreshed every minute)  
**Demo video:** [`docs/video/Sabaqnama-Demo-Video.mp4`](docs/video/Sabaqnama-Demo-Video.mp4) (4:45, narrated and captioned; the narration is a synthetic voice reading the [script](docs/video/narration-script.md))

**Test accounts:** student `demo@sabaqnama.app` / `12345678`, admin `admin@sabaqnama.app` / `012345678` (see "Test accounts" below)

| Dashboard                                        | Exam Radar                                    | Phone                                               |
| ------------------------------------------------ | --------------------------------------------- | --------------------------------------------------- |
| ![Dashboard](docs/screenshots/s02-dashboard.png) | ![Exam Radar](docs/screenshots/s03-radar.png) | ![Radar on a phone](docs/screenshots/m12-radar.png) |

| Paper review                                           | Question drawer                                              | Mock exams                                    |
| ------------------------------------------------------ | ------------------------------------------------------------ | --------------------------------------------- |
| ![Paper review](docs/screenshots/s04-paper-review.png) | ![Question drawer](docs/screenshots/s05-question-drawer.png) | ![Mock exams](docs/screenshots/s07-mocks.png) |

| Question bank                                            | Past-paper library                           | Landing                                      |
| -------------------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| ![Question bank](docs/screenshots/s06-question-bank.png) | ![Library](docs/screenshots/s08-library.png) | ![Landing](docs/screenshots/s01-landing.png) |

**Submission files:** [Final report (PDF)](docs/report/Sabaqnama-Final-Report.pdf) · [Presentation (PowerPoint)](docs/presentation/Sabaqnama-Presentation.pptx) · [Presentation (PDF)](docs/presentation/Sabaqnama-Presentation.pdf)

| Mock exams                                        | Marked mock                                           | Step-by-step help                                 |
| ------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| ![Mock exams](docs/screenshots/n04-mocks-tab.png) | ![Marked mock](docs/screenshots/n08-mock-results.png) | ![Tutor](docs/screenshots/n03-tutor-on-paper.png) |

| Past-paper library                                             | Year × session grid                                    | On a phone                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------ |
| ![Library subjects](docs/screenshots/p01-library-subjects.png) | ![Library grid](docs/screenshots/p02-library-grid.png) | ![Library on a phone](docs/screenshots/m10-library-grid.png) |

---

> **Brand guidelines:** the logo, colour, type, illustration, voice and motion rules live on the public page [`/brand`](https://sabaqnama.vercel.app/brand).

## The problem

Before every quiz, mid and final, students collect past papers from class WhatsApp groups and flip through them by hand. They try to guess which topics repeat and how many marks each one usually carries. That takes hours per subject, and the guess still misses things. Practice is generic, so weak topics stay weak. (Interview evidence: [docs/02-proposal.md](docs/02-proposal.md).)

## Who it's for

BS students at Pakistani universities (first persona: a BS AI / Robotics student at the University of Lahore) who revise on their phones from photographed papers. They want to know what to study next, and they want feedback in English or Roman Urdu.

## What's new in v2: study loop, motion and polish

| Red-pen marking (live, Groq)                                | Exam-day plan + mastery rings                             | Night mode                                         |
| ----------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------- |
| ![Red-pen marking](docs/screenshots/v2-red-pen-marking.png) | ![Plan and mastery](docs/screenshots/v2-plan-mastery.png) | ![Night mode](docs/screenshots/v2-night-radar.png) |

| Urdu interface (RTL)                                      | First-time tour                                       |
| --------------------------------------------------------- | ----------------------------------------------------- |
| ![Urdu dashboard](docs/screenshots/v2-urdu-dashboard.png) | ![Welcome tour](docs/screenshots/v2-welcome-tour.png) |

**Study features**

- **Handwritten answers**: photograph your answer sheet; Gemini Vision reads it into the answer box, you check it, then it is marked. The photo is not stored.
- **Spaced repetition**: a question you lose marks on comes back after 1, 3 and 7 days (Pakistan time) until you get full marks; "Due for review" sits on the dashboard.
- **Exam-day plan**: set your exam date and the Radar spreads likely-and-weak topics over the days left, with a mock two days before and a light last day. Today's slice is on the dashboard.
- **Streaming tutor**: the step-by-step help writes itself in as the model thinks (NDJSON stream over `streamText`), instead of a spinner.
- **Shared library de-duplication**: a paper whose questions overlap 60%+ (word-shingle Jaccard) with one already in the library is refused, with a link to the existing one.
- **Challenge a friend**: snapshot 3 practice questions into an 8-character link; friends sign up, answer, get marked by AI and land on a scoreboard.
- **Exam Wrapped**: a share card (1080×1350 PNG, `next/og`) with your questions practised, best topic, longest streak and Radar accuracy.
- **Maths formatting**: extraction, practice, marking and the tutor write maths as LaTeX (`$…$`, `\(…\)` or `\[…\]`); it renders with KaTeX (loaded only when a page has maths).

**Design language: liquid glass (v3)**

- Every card, button and bar is a sheet of iOS-style **liquid glass** over a light, study-themed wallpaper (graph paper with faint formulas and doodles; a chalkboard at night).
- A custom **WebGL2 renderer** (`lib/glass-gl.js`) draws all panes in one canvas behind the page: refraction through a bevel at the rim with a slight colour split, a pointer-following highlight, a soft caustic, and a faint ripple on press. It reads pane positions every frame, so the glass never lags while scrolling.
- **Lenis smooth scrolling** runs on the same frame as the glass; Back and Forward return to where you were.
- **Fallbacks:** phones and tablets, software renderers, slow devices and `prefers-reduced-transparency` get CSS glass; `prefers-reduced-motion` turns off ripples and smooth scrolling.
- **Spring motion** like iOS (`linear()` spring curves), a sliding glass lens under the active tab, springy pop-ups.
- Course tabs switch without a server round trip and reopen instantly from an in-memory cache. Measured live on a 120 Hz laptop: scrolling at a median 8.3 ms per frame (about 120 fps) with no dropped frames.
- Kept from v2: **red-pen marking** ticks, the **scan sweep**, course cards that **grow into the course page**, **night mode**, the **Urdu interface**, **focus mode** for mocks, the **Ctrl+K command bar**, a first-time tour and **offline practice**.

**Quality and speed**

- **PageSpeed Insights on the live site (16 Dec 2026, after the v3 design):** 100 Performance, 100 Accessibility, 100 Best Practices, 100 SEO on both mobile (LCP 1.1 s, TBT 20 ms, CLS 0) and desktop (LCP 0.3 s, TBT 0 ms, CLS 0). The 3D hero only loads on large screens with a mouse, after the first interaction.
- **axe-core**: 0 violations across 17 screens in day mode and 6 in night mode.
- **GitHub Actions CI** runs lint, 168 tests and a production build on every push.
- **AI evaluation on prompt v4:** 30/30 topic tagging, 3.0 s, live model `groq:openai/gpt-oss-120b`.

## Key features

|     | Feature                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 📷  | **Scan past papers**: up to 5 photos or one PDF. AI copies out each question with its number, marks and type.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 🏛️  | **Where and when**: every paper records its university and exam date ("University of Lahore · held 15 Jan 2025"), shown on the paper, the Radar and the question bank.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 📚  | **Past-paper library**: sections for Matric (Class 9–10), Intermediate (Class 11–12: Pre-Medical, Pre-Engineering, ICS), O Level and A Level. All 29 boards in Pakistan, every subject, the last 10 years, annual and supplementary (May/June and Oct/Nov for Cambridge). Students add papers by scanning them; board papers are shared with everyone, O/A Level papers stay private (Cambridge doesn't allow republishing). Each slot shows if it's in the library, or why no exam was held (2020 COVID cancellations, 2021 electives-only). One tap copies a paper into your course for the Radar, mock exams and the tutor. |
| 🏷️  | **Syllabus tagging**: paste a course outline and AI lists the topics. Every question is matched to one topic.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 📡  | **Exam Radar**: a topic × paper heatmap, a recency-weighted "chance", average marks, and topics never asked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 🎯  | **Study next**: ranks topics by _chance × marks × (1 − your mastery)_.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ✍️  | **Practice and marking**: new questions in your examiner's style with a marking guide. Point-by-point red-pen marking of typed or photographed answers, with feedback in English or Roman Urdu. Missed questions come back for spaced review.                                                                                                                                                                                                                                                                                                                                                                                  |
| 📝  | **Mock exams**: generate a full paper with the same structure as your latest real paper, aimed at likely topics, weak topics or the whole syllabus. Or build your own paper from real past questions. Sit it at home with a timer and autosave, or print it, then get it marked. Results feed your Exam Radar.                                                                                                                                                                                                                                                                                                                 |
| 🧑‍🏫  | **Stuck? Get help**: a step-by-step tutor on any question. You get the concept, then 3 hints one at a time, then the worked steps, final answer, common mistakes and a check question. It's locked during a running mock test.                                                                                                                                                                                                                                                                                                                                                                                                 |
| 🔁  | **Feedback loop**: confirm or correct tags. Corrections become examples for the next paper, and accuracy is measured from your reviews.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 🗂️  | **Question bank**: every question you've scanned, searchable, filterable and paginated.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 🛡️  | **Admin panel** (`/admin`, admin accounts only): site-wide counts, AI use and success rate by task, measured tagging accuracy, a searchable student list, and a moderation queue to hide or restore reported library papers.                                                                                                                                                                                                                                                                                                                                                                                                   |
| 👤  | Accounts, profile settings, daily AI credit limit, account deletion, and a sample course for exploring the app.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 📲  | **Installable**: "Add to Home screen" on a phone gives Sabaqnama its own icon and a full-screen window (web app manifest).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## Tech stack

![Sabaqnama tech stack](docs/architecture/tech-stack.png)

| Layer              | Choice                                                                                                                                                       | Why                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend + backend | **Next.js 16 (App Router)**, React 19, JavaScript                                                                                                            | Path A from the guide: one project and one Vercel deployment. Route handlers are the Node.js backend.                                                                                                                                           |
| Styling            | Tailwind CSS v4, custom "Echo" design system                                                                                                                 | Forest ink on warm paper, a red-pen coral and a mint highlighter. Fonts are self-hosted: Instrument Serif (display and logo), Atkinson Hyperlegible Next (text), IBM Plex Mono (numbers), Noto Nastaliq Urdu.                                   |
| Database           | **PostgreSQL on Neon** via **Drizzle ORM**                                                                                                                   | Relational data (courses → papers → questions → topics). Joins and aggregates are needed for the Radar. Locally it uses **PGlite** (Postgres in WebAssembly), so no account is needed to develop or test.                                       |
| Auth               | Own sessions: **bcrypt** (cost 12) + signed **JWT** in an httpOnly cookie (`jose`)                                                                           | Small enough to explain line by line in the viva.                                                                                                                                                                                               |
| File storage       | **Vercel Blob** (private store)                                                                                                                              | Serverless functions have no permanent disk. Pages are streamed back only to their owner.                                                                                                                                                       |
| AI                 | **Google Gemini** + **Groq** or **NVIDIA NIM** (optional text providers) through the **Vercel AI SDK** (`ai`, `@ai-sdk/google`, `@ai-sdk/openai-compatible`) | Gemini reads photos and PDFs; text tasks try Groq (GPT-OSS 120B) first, then NVIDIA, Gemini and Vercel AI Gateway, within a 52-second budget per request. Structured output validated against Zod schemas. All provider code is in `lib/ai.js`. |
| Validation         | **Zod**                                                                                                                                                      | Every request body and every AI response is validated.                                                                                                                                                                                          |
| Charts             | Recharts                                                                                                                                                     | Practice-score chart on the dashboard.                                                                                                                                                                                                          |
| Tests              | Vitest (168 tests) + Playwright end-to-end run                                                                                                               | Real route handlers against a real Postgres (PGlite), with a deterministic stand-in AI.                                                                                                                                                         |

## Architecture

![Sabaqnama system architecture](docs/architecture/architecture.png)

High-level diagram drawn in TikZ, updated for v3 (the quick is-it-a-paper check, the WebGL2 liquid-glass frontend with its CSS fallback, Back/Forward scroll memory and the in-memory screen cache): [PDF](docs/architecture/Sabaqnama-Architecture.pdf), source `docs/architecture/architecture.tex`.

The browser never talks to the database, Blob or Gemini directly. Every request goes through the backend, where the keys live and where each query is filtered by the logged-in user.

## How the AI works

The core workflow follows the guide's 7-step pipeline (`app/api/papers/route.js` → `lib/pipeline.js`):

1. **Input**: photos/PDF, plus term, year and exam type.
2. **Validate**: session, course ownership, at least 3 syllabus topics, 1–5 files, under 4 MB, the **real file signature** (magic bytes), no duplicate paper, and daily credits. All of this happens _before_ any money is spent.
3. **Prepare**: the browser compresses photos to 1600 px JPEG. The server assigns short topic codes (T1…Tn) and loads the student's **past corrections** as examples.
4. **AI model**: a quick yes/no check first turns away photos that are not exam papers within seconds. Then call 1 (vision) copies out the questions and call 2 (text) tags each question to a topic code.
5. **Verify**: Zod schema plus business rules. Not-an-exam and unreadable photos are rejected with a helpful message. Fragments and duplicates are dropped and numbering is de-duplicated. Unknown topic codes become _untagged_. One automatic stricter retry runs on malformed JSON.
6. **Store**: questions, the AI's original tag (`ai_topic_id`), confidence, model name and prompt version.
7. **Present**: a review screen with low-confidence flags, "Looks right" and correction buttons. Reviews measure accuracy, and corrections feed step 3 next time.

Other AI features: syllabus → topics, re-tagging, practice generation (grounded in the student's real past questions, with a similarity check against copying and marks normalised server-side) and marking (scores clamped and totalled **on the server**, never trusted from the model).

**AI depth: Level 3**, with Level-4 elements (own data, a multi-step vision + LLM chain, history-aware tagging, measured accuracy and a feedback loop).

- Prompts: `lib/prompts.js` (versioned, `PROMPT_VERSION` = `2026-12-v4`)
- Observability: every AI call records the model that answered and how long it took (`ai_usage.model`, `ai_usage.ms`); the public [`/status`](https://sabaqnama.vercel.app/status) page summarises them.
- Provider code: `lib/ai.js`. **Each provider does what it's best at:** Gemini reads paper photos, PDFs and handwritten answers (vision), and Groq (`openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`) does the text tasks (topics, tagging, practice, mocks, marking, tutor). If a provider fails (outage, quota, invalid output twice), the task is retried on the next configured provider, and the model that actually answered is saved with the result. `GET /api/health` shows which providers are active.
- Evaluation: **30/30 (100%) topic tagging** on the labelled set, run on the live model (Groq `openai/gpt-oss-120b`, prompt `2026-12-v4`, 16 Dec 2026, 3.0 s, `GET /api/eval` while signed in). Extraction from photos not yet measured. Details: [docs/05-ai-evaluation.md](docs/05-ai-evaluation.md)

## Run locally

Requirements: Node.js 20.9+.

```bash
npm install
cp .env.example .env.local      # add GOOGLE_GENERATIVE_AI_API_KEY (free from aistudio.google.com)
npm run dev                     # http://localhost:3000
```

- Leave `DATABASE_URL` empty and a local Postgres (PGlite) is created in `.data/` automatically.
- No AI key yet? Set `AI_PROVIDER=mock` to click through every screen with a deterministic stand-in.
- `npm test` runs the 168 automated tests (24 files). `npm run lint` runs ESLint (0 problems). `npm run eval` runs the AI evaluation.

## Test accounts

| Role                | Email                 | Password    | What it shows                                                                                                                                                                                    |
| ------------------- | --------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Student (evaluator) | `demo@sabaqnama.app`  | `12345678`  | The sample course (AI-101): 5 papers, 30 questions and practice history. Add a course and scan a real paper to see live AI output (30 AI credits a day).                                         |
| Admin               | `admin@sabaqnama.app` | `012345678` | Everything a student sees, plus **Admin** in the account menu (`/admin`): site-wide numbers, AI use by task, the student list with search, and the moderation queue for reported library papers. |

Admin accounts are the emails listed in `ADMIN_EMAILS` (default `admin@sabaqnama.app`). Every admin endpoint checks this on the server; anyone else gets a 404 (TC-84 to TC-87).

## Project documents

| Doc                                                                              | Contents                                                              |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| [`docs/report/Sabaqnama-IEEE-Report.pdf`](docs/report/Sabaqnama-IEEE-Report.pdf) | Final report in IEEE two-column format (source: `docs/report/ieee/`)  |
| [01 Idea pitch](docs/01-idea-pitch.md)                                           | Shortlist, scoring, pitch, MoSCoW, Idea Quality Test                  |
| [02 Proposal](docs/02-proposal.md)                                               | Appendix A template, filled in                                        |
| [03 Design](docs/03-design.md)                                                   | User stories, wireframes, architecture, schema, API                   |
| [04 Test report](docs/04-test-report.md)                                         | Test cases with results, API tests, device tests, user-testing plan   |
| [05 AI evaluation](docs/05-ai-evaluation.md)                                     | Evaluation set, method, results                                       |
| [06 Deployment](docs/06-deployment.md)                                           | Vercel + Neon + Blob + Gemini, step by step                           |
| [07 AI-tool declaration](docs/07-ai-tool-declaration.md)                         | How AI tools were used                                                |
| [08 Viva guide](docs/08-viva-guide.md)                                           | Answers to the guide's viva questions, with file and line pointers    |
| [09 Guide compliance](docs/09-guide-compliance.md)                               | Every requirement in the project guide, with evidence and what's left |
| [10 Interview kit](docs/10-interview-kit.md)                                     | Interview and observed-testing script for the next round              |
| [Final report](docs/report/Sabaqnama-Final-Report.pdf)                           | The submitted report (PDF, built from `docs/report/report.md`)        |
| [Presentation](docs/presentation/Sabaqnama-Presentation.pptx)                    | 16-slide deck (PowerPoint and PDF)                                    |

## Credits

Next.js, React, Tailwind CSS, Drizzle ORM, PGlite (ElectricSQL), postgres.js, Zod, Vercel AI SDK, jose, bcryptjs, Recharts, KaTeX, three.js, Vitest, axe-core, Fontsource (Instrument Serif, Instrument Sans, IBM Plex Mono). Sample-course questions are hand-written for the demo. AI models: Google Gemini (vision) and Groq GPT-OSS (text).

**Author:** Zaid Ashfaq (SAP ID 70177826), BS Robotics & Artificial Intelligence, University of Lahore.

### 3D elements

Lightweight three.js scenes (`components/three/`): a floating book hero on the landing page (`Hero3D`), a spinning medal with confetti and a WhatsApp share button on the dashboard once you have a 3-day study streak (`StreakReward3D`), and an interactive 3D topic constellation on the Exam Radar tab (`ExamRadar3D`). Each loads only when needed (`next/dynamic`, `ssr: false`), caps the pixel ratio at 1.5, uses the low-power GPU hint, and falls back to flat content when WebGL is missing or the connection is a data-saver one. To use a custom model, put a `.glb` in `public/models/` and pass `modelUrl="/models/your.glb"`.
