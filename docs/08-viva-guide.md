# Viva preparation guide

The guide (§16.4) says you'll be asked to explain any line and to make a live change. Read these files in this order. Each one is short and does one job.

| Order | File                           | One-line purpose                                                        |
| ----- | ------------------------------ | ----------------------------------------------------------------------- |
| 1     | `db/schema.js`                 | Every table and column (9 tables)                                       |
| 2     | `db/index.js`                  | One cached DB connection: PGlite locally, Neon in production            |
| 3     | `lib/http.js`                  | `route()` wrapper (friendly errors), `check()` (Zod → 400), `idParam()` |
| 4     | `lib/validators.js`            | Every input rule in one place                                           |
| 5     | `lib/auth.js`                  | bcrypt hashing, JWT cookie, `requireUser()`                             |
| 6     | `lib/data.js`                  | `owned()`: the authorization check used everywhere                      |
| 7     | `app/api/papers/route.js`      | The core AI workflow, steps 1–7                                         |
| 8     | `lib/pipeline.js`              | Extraction cleaning, tagging with corrections, saving                   |
| 9     | `lib/ai.js` + `lib/prompts.js` | All provider code and all prompts                                       |
| 10    | `lib/radar.js`                 | The statistics behind the Exam Radar                                    |
| 11    | `components/PapersTab.js`      | Upload UI: compression, previews, progress, errors                      |

## The guide's viva questions

**1. "Walk me through what happens, from click to database, when a user uses your main AI feature."**

1. `components/PapersTab.js`: the browser compresses each photo to ≤ 1600 px JPEG (`compressImage` in `lib/client.js`), checks the 4 MB limit, and POSTs `FormData` to `/api/papers`.
2. `app/api/papers/route.js` line 42 `requireUser` → line 50 `check(PaperMeta)` → `getOwnedCourse` (must be mine) → ≥ 3 topics → line 60 `readPaperFiles` (count, size, **magic bytes** in `lib/storage.js` `sniffType`) → line 63 duplicate check → line 78 `assertCredits`. **All of this happens before any AI call.**
3. A `papers` row is inserted (status `processing`) and the files are saved to Vercel Blob (`saveFile`).
4. Line 100 `processPaper` (`lib/pipeline.js` line 93): `extractQuestions` (Gemini vision) → `cleanExtraction` (verify) → `tagWithTopics` (topic codes T1…Tn + my past corrections → Gemini → unknown codes become untagged) → one **transaction** deletes old rows for this paper, inserts the questions and marks the paper `ready`.
5. `recordUsage` counts 2 credits. The response is 201 with the question count. The UI shows "Found N questions → Review".

**2. "Show me where you validate input and where you check the data belongs to the logged-in user."**

- Validation: `lib/validators.js` (Zod schemas), applied with `readJson`/`check` in `lib/http.js`. Uploads: `lib/paper-files.js`. AI output: the schemas in `lib/ai.js` (`ExtractOutput`, `TagOutput`, …), plus business rules in `lib/pipeline.js` and `lib/practice.js`.
- Ownership: `lib/data.js` line 14, `where(and(eq(table.id, id), eq(table.userId, userId)))`. Every `getOwned*` helper uses it, and list queries always filter `userId`. Another user's id → 404. Tests TC-13, TC-23 and TC-32 prove it.

**3. "What happens if the AI returns invalid output or the API is down?"**

- `lib/ai.js` `run()` (line 86): `generateText` with `Output.object({ schema })`. If the output doesn't match, `NoObjectGeneratedError` triggers **one retry with a stricter instruction**. Anything else, including a 55-second timeout, becomes an `AiError` with a friendly message.
- In the route: an `AiError` → the paper is kept as `failed`, with a **Retry** button (`/api/papers/:id/retry`). The credit isn't counted. The user sees "The AI service did not respond properly…". A `PipelineError` (not an exam, too blurry) → 422 with advice, and nothing is kept. Test TC-29 simulates an outage.

**4. "How accurate is your AI feature? How did you measure that?"**
Two ways: `npm run eval` on a 30-question labelled set plus photographed papers (`docs/05-ai-evaluation.md`), and live accuracy from my reviews (`ai_topic_id` vs `topic_id` on reviewed questions), shown on the dashboard. _Quote your real numbers here after running the eval._

**5. "Why did you choose this database / model / library?"**

- **Postgres (Neon):** the data is relational (course → papers → questions → topics), and the Radar needs joins and counts. Neon has a free tier and a one-click Vercel integration. PGlite lets me develop and test with real Postgres and no account.
- **Drizzle:** SQL-like, light, and migrations are plain SQL files I can read (`db/migrations`).
- **Gemini Flash:** free tier, reads images _and_ PDFs, supports structured JSON output. The **AI SDK** keeps it swappable in one file.
- **Own JWT auth:** about 90 lines I fully understand. bcrypt cost 12, httpOnly + SameSite cookie, 7-day expiry, login rate limit.
- **Zod:** one schema validates both user input and AI output.

**6. "Change this small thing in your code and deploy it now."** Practise these:

- Change the daily limit: set `AI_DAILY_LIMIT` in Vercel and redeploy. Or change the default `30` in `lib/limits.js` (`dailyLimit`).
- Change what counts as a "hot" topic: `heatLabel` in `lib/radar.js` (`>= 0.7`).
- Change the max upload pages: `PaperFiles.maxFiles` in `lib/validators.js`.
- Change wording: e.g. the hero headline in `app/page.js`.
  Then `git commit` → `git push` → Vercel deploys automatically in about a minute.

**7. "Which parts did you write with help from AI tools, and can you explain them?"** Answer honestly, matching `docs/07-ai-tool-declaration.md`, then walk through any file the examiner picks using this guide.

## The newer features (likely follow-up questions)

**"How does the mock paper generator work? Isn't it just asking the AI for a paper?"**
No. The plan is built **in code first**, then the AI fills it in.

1. `app/api/mocks/route.js`: `requireUser` → validate (`MockCreateInput`) → `getOwnedCourse` → load the course's papers, questions and Radar (`lib/course-data.js` `loadRadar`).
2. `lib/mock.js` `structureFrom`: copy the question numbers, marks and types of my **latest real paper** (or a typical 50-mark paper if I have none).
3. `rankTopics`: order the topics by the chosen focus (Radar chance, my weakest mastery, or syllabus order). `buildBlueprint`: the biggest-mark rows go to the top topics, and each row gets 2 of my real questions as style examples.
4. `assertCredits(…, "mock")` → `generateMockPaper` (one AI call, Zod-validated) → `verifyMock` checks every row came back, rejects near-copies of real questions (similarity > 0.7), and makes each marking guide total its marks. If anything is missing or copied, it regenerates once.
5. Saved as `mock_papers` + `mock_items`. `lib/mock-view.js` **strips marking guides from every response until the paper is submitted**, so the answers can't be read in the browser's network tab.

**"How is the timer protected?"** The start time is stored on the server (`/api/mocks/:id/start`). The browser counts down from `endsAt`, autosaves every 1.5 s, and submits at zero. On submit (`app/api/mocks/[id]/submit/route.js`) the server works out the minutes used and flags overtime beyond a 2-minute grace. Answers can only be saved while the test is running (409 otherwise).

**"How is a mock marked?"** Blank answers get 0 with no AI call. The rest go to the AI in one batch with their marking guides (`gradeMockPaper`). `scoreMock` clamps every point to its maximum and the total is computed on the server, never taken from the AI. If the AI fails, the response is 502 "…Your answers are saved." and nothing is lost. The topic marks count towards Radar mastery (`lib/course-data.js` `loadAttempts`).

**"How does the tutor avoid just guessing?"** `app/api/solve/route.js` grounds it with the question's syllabus topic, up to 3 similar real questions from my bank, the marking guide if there is one, and my level on that topic (from my attempts). The output schema forces exactly 3 hints and 2–8 steps. It's saved in `solutions`, so opening it again costs nothing. On a mock question it returns **403 until the test is submitted**, so it can't be used to cheat.

**"Why store the university and the exam date?"** Students swap papers between universities, so the source matters. The date must match the paper's year (±1, `PaperMeta` refine). The duplicate check includes the university, so a "Fall 2024 Final" from two universities can both be kept.

**"How do you know the board list and year grid are correct?"**
`lib/catalog.js` is the single source of truth, with its sources in the header comment: 29 SSC/HSSC boards (Wikipedia's list plus KP's official board list; websites from ProPakistani and APP), Balochistan's single board with regional offices, Gilgit-Baltistan under FBISE, the 2020 COVID cancellation (IBCC policy) and 2021 electives-only exams (Federal Education Ministry, FBISE notification), and Cambridge codes from Cambridge's own syllabus lists. The server validates every upload against it (`validateSlot`), and `tests/catalog.test.js` locks the counts and exceptions.

**"Isn't sharing papers a copyright problem?"** Board papers are shared for study, with a report-and-hide system. Cambridge forbids republishing its papers, so O/A Level papers are private to the student who adds them (`visibility: "private"`); other users get 404 (TC-53).

## Numbers to remember

- AI calls per scan: **3** (a quick is-it-a-paper check, vision extraction, text tagging). Credits: paper 2, mock paper 3, mock marking 3, own-paper guides 2, everything else 1. **30/day**, resetting at Pakistan midnight (`startOfToday`).
- Upload limits: **5 photos or 1 PDF, 4 MB total**, compressed in the browser to 1600 px.
- Chance (likelihood) = Σ weight of papers containing the topic ÷ Σ all weights; weights go from **0.5 (oldest) to 1.0 (newest)**.
- Priority = 100 × chance × (topic's avg marks ÷ max avg marks) × (1 − mastery). Mastery = average of the last 3 attempt percentages.
- Login lock: **5 failures / 15 min**. Session: **7 days**. bcrypt cost **12**.
- Tests: **164 automated**. Lighthouse on the live URL (16 Dec, after v3): mobile 100/100/100/100, desktop 100/100/100/100.
- Design: the glass is drawn by one WebGL2 canvas (`lib/glass-gl.js`), one instanced quad per pane; phones get CSS glass. Live scrolling measured at about 120 fps on a 120 Hz laptop.
