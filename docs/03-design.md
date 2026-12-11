# Stage 3 — Requirements & System Design

## 1. User stories

**US-1 Account.** As a student, I want to create an account and log in so that my papers stay private to me.

- Register with name, email and password (≥ 8 characters); the email must be unique (case-insensitive).
- Passwords are stored as bcrypt hashes only. Sessions survive a page refresh and last 7 days.
- Wrong credentials show one generic message. After 5 failures in 15 minutes, login is locked for that email.
- Signed-in pages redirect to `/login` when there's no session.

**US-2 Course.** As a student, I want to add a course with its exam date so that I prepare per subject.

- Create, view (list + detail), edit and delete. The code allows letters, digits, spaces and dashes only.
- Deleting a course removes its topics, papers, questions, practice and uploaded files.

**US-3 Syllabus.** As a student, I want to paste my course outline and get a topic list so that questions can be matched to it.

- The outline must be 60–12,000 characters. The AI returns 4–25 topics; admin text (grading, books) is ignored.
- "Week 3:"-style prefixes and duplicates are removed on the server. I can add, rename and delete topics (max 30).
- Shows a loading state; errors are shown in the form; uses 1 credit.

**US-4 Scan a paper (core AI).** As a student, I want to photograph a past paper so that every question is saved and tagged.

- Accepts 1–5 JPG/PNG/WEBP photos or 1 PDF, ≤ 4 MB total. Photos are compressed in the browser first.
- Files are checked by their real signature; anything else is rejected with a clear message **and no AI call**.
- Needs ≥ 3 topics. The same term + year + exam can't be added twice.
- Shows staged progress. Returns the number of questions found.
- Each paper records its **university** (prefilled from my profile) and the **date the exam was held**. The date must match the paper's year (±1). Both show on the paper, the Radar and the question bank, and can be edited later.
- Not-an-exam or unreadable photos → helpful message, nothing kept. AI outage → paper saved as _failed_ with **Retry**.

**US-5 Review.** As a student, I want to confirm or fix each question's topic so that the Radar is correct.

- Each question shows number, marks, type, text and topic. Low-confidence (< 0.6) tags are highlighted.
- "Looks right" or choosing another topic marks the question _reviewed_. I can edit the text, marks and type, or delete it.
- My corrections are sent to the AI as examples when the next paper is tagged.

**US-6 Exam Radar.** As a student, I want to see which topics keep coming back so that I know where the marks are.

- Topic × paper heatmap of marks; "chance" = recency-weighted share of papers asking the topic; topics never asked are listed.
- Shows guidance when there are no topics or no papers yet. Untagged questions are counted, with a **Re-tag** action.

**US-7 Study next & practice.** As a student, I want a fresh exam-style question on my weakest high-value topic so that I practise efficiently.

- Priority = chance × relative marks × (1 − mastery). "Practise this" opens the practice tab with that topic.
- The generated question is grounded in my real past questions on that topic; its marking guide totals exactly the target marks.

**US-8 Marking.** As a student, I want my typed answer marked point by point so that I know what I missed.

- Answer must be 20–6,000 characters. Each guide point gets 0–max marks in 0.5 steps; the total is computed on the server.
- Feedback in English or Roman Urdu (profile setting). The marking guide and model answer appear only after the first attempt.
- My attempts update the topic's mastery, which re-ranks "Study next".

**US-9 Question bank.** As a student, I want to search all my scanned questions.

- Search the text; filter by course, topic (including "untagged") and type; 20 per page with pagination.

**US-11 Mock exam (generated).** As a student, I want a full practice paper like my real exam so that I can sit a pre-test at home.

- The structure (question numbers, marks, types) is copied from my latest real paper; a typical 50-mark paper is used if I have none.
- Focus: likely topics, my weak topics, or the whole syllabus. The highest-mark questions go to the top topics.
- Each question is new (similarity to real questions > 0.7 is rejected and regenerated once) and has a marking guide that totals its marks.
- The paper shows which real paper it was modelled on. Time allowed: 30 min to 3 hours. Uses 3 credits.

**US-12 Build my own paper.** As a student, I want to pick real past questions into my own paper.

- Search and filter my bank; pick 1–15 questions; each shows its university, term and year. The AI writes marking guides (2 credits).

**US-13 Sit and mark a mock.** As a student, I want a timed test that's marked afterwards.

- Start → the server stores the start time; a countdown shows; answers autosave; at zero it submits by itself. Reloading keeps my answers and the clock.
- Marking guides and model answers stay hidden until I submit. Blank answers get 0 without an AI call; the rest are marked point by point (3 credits).
- Results: score, what worked, what to fix, marks by topic with "Practise this topic". The marks count towards my Radar mastery. I can print the paper and retake it.

**US-14 Stuck? Get help.** As a student, I want step-by-step help on a question I can't do.

- Available on scanned questions, practice questions and mock questions (mock questions only after submitting).
- Shows what the question tests, then 3 hints revealed one at a time, then 2–8 worked steps, the final answer, common mistakes and a check-yourself question.
- Grounded in my syllabus topic, similar real questions and my level. Saved, so opening it again is free (first time: 1 credit). In English or Roman Urdu.

**US-15 Past-paper library.** As a school or college student, I want my board's past papers by class, subject and year, so that I can practise from them.

- Sections: Matric (Class 9, 10 · Science-Biology, Science-Computer), Intermediate (Class 11, 12 · Pre-Medical, Pre-Engineering, ICS), O Level, A Level.
- Every SSC/HSSC board in Pakistan (29: FBISE; 9 Punjab; 8 KP; 7 Sindh, including Karachi's separate secondary and intermediate boards; BBISE; AJK; AKU-EB; ZUEB) with its city, founding year and official website. Sindhi is offered only on Sindh boards.
- A 10-year × session grid per subject. Each slot shows the papers in it, or the reason none exists: 2020 board exams cancelled (COVID-19; some Punjab boards had held Class 10 theory papers), 2021 compulsory subjects not examined, Cambridge May/June 2020 cancelled.
- A student adds a paper by scanning it (1 credit). The slot is validated against the catalog first. Board papers are shared, with no uploader name, and a slot can't be added twice (Group I and Group II are different papers). Cambridge papers stay private.
- Anyone can report a shared paper (once each); it is hidden after 3 reports. Only the uploader can delete it.
- "Practise this paper" copies the questions into one of my courses (or a new course for that subject), tagged to its syllabus when it has one (1 credit), so the Radar, mock exams and tutor work on it.

**US-10 Limits & settings.** As a student, I want to see my AI credits and edit my profile.

- 30 credits per day (paper = 2, others = 1), resetting at midnight PKT. Failed AI calls don't count. Over the limit → 429 with a message.
- Edit name, university, program and feedback language. Change password. Delete account (type DELETE to confirm).

## 2. Wireframes

Mobile-first. The hi-fi screens below come from the running app (Playwright, Chrome, 360 px and 1366 px). They were captured locally with the deterministic stand-in AI, so AI-written text in them (e.g. practice feedback) is placeholder content. Replace them with live screenshots after deploying.

| Screen             | Desktop                                                              | Mobile (360 px)                                      |
| ------------------ | -------------------------------------------------------------------- | ---------------------------------------------------- |
| Landing            | [d01-landing](screenshots/d01-landing.png)                           | [m07-landing](screenshots/m07-landing.png)           |
| Dashboard          | [d18-dashboard](screenshots/d18-dashboard.png)                       | [m01-dashboard](screenshots/m01-dashboard.png)       |
| Exam Radar         | [d04-radar](screenshots/d04-radar.png)                               | [m02-radar](screenshots/m02-radar.png)               |
| Syllabus extracted | [d11-syllabus-extracted](screenshots/d11-syllabus-extracted.png)     | —                                                    |
| Scan result        | [d13-upload-done](screenshots/d13-upload-done.png)                   | —                                                    |
| Paper review       | [d09-paper-review](screenshots/d09-paper-review.png)                 | [m04-paper-review](screenshots/m04-paper-review.png) |
| Practice marked    | [d16-practice-marked](screenshots/d16-practice-marked.png)           | —                                                    |
| Question bank      | [d17-question-bank-search](screenshots/d17-question-bank-search.png) | —                                                    |
| Settings           | [d19-settings](screenshots/d19-settings.png)                         | —                                                    |

Navigation: a top bar on laptops, a 4-tab bottom bar on phones (Dashboard · Courses · Questions · Settings). The course page uses tabs: **Exam Radar · Papers · Questions · Practice · Syllabus**.

## 3. Architecture

```mermaid
flowchart TB
  subgraph Client["User's browser (phone / laptop)"]
    UI["React pages & components<br/>compresses photos before upload"]
  end
  subgraph Vercel["Vercel deployment"]
    Pages["Next.js pages<br/>(server checks session)"]
    API["Route handlers = Node.js backend<br/>lib/auth · lib/validators · lib/pipeline · lib/ai · lib/radar"]
    Env[("Environment variables")]
  end
  DB[("Neon PostgreSQL")]
  Blob[("Vercel Blob — private")]
  Gemini["Google Gemini API"]
  UI -- "HTTPS JSON / multipart" --> API
  UI -- "HTTPS" --> Pages
  API --> DB
  API --> Blob
  API --> Gemini
  Env -.-> API
```

**AI pipeline for a paper scan**

```mermaid
flowchart LR
  A["1 Input<br/>photos + term/year/exam"] --> B["2 Validate<br/>auth · ownership · ≥3 topics<br/>count · size · magic bytes<br/>duplicate · credits"]
  B --> C["3 Prepare<br/>store in Blob · topic codes<br/>past corrections"]
  C --> D["4a Gemini vision<br/>transcribe questions"]
  D --> E["5a Verify<br/>schema · not-an-exam · blur<br/>dedupe · numbering"]
  E --> F["4b Gemini text<br/>tag to topic codes"]
  F --> G["5b Verify<br/>schema · unknown code → untagged"]
  G --> H["6 Store<br/>questions + ai_topic_id<br/>model + prompt version"]
  H --> I["7 Present<br/>review screen · Radar"]
```

## 4. Database schema (PostgreSQL, `db/schema.js`)

| Table               | Key fields                                                                                                                                                                                                                                                  | Relationships                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `users`             | id (uuid), name, email (unique), password_hash, university, program, feedback_language, created_at                                                                                                                                                          | has many courses, papers, questions, practice, attempts                                                            |
| `auth_attempts`     | id, email, succeeded, created_at                                                                                                                                                                                                                            | login rate limiting (index email + created_at)                                                                     |
| `courses`           | id, user_id, code, title, instructor, exam_type, exam_date, is_sample, created_at, updated_at                                                                                                                                                               | belongs to user; has many topics, papers                                                                           |
| `topics`            | id, user_id, course_id, name, description, position                                                                                                                                                                                                         | belongs to course                                                                                                  |
| `papers`            | id, user_id, course_id, exam_type, year, term, **university**, **held_on**, files (jsonb: key, contentType, size), status (processing/ready/failed), error_message, total_marks, model, prompt_version                                                      | belongs to course; has many questions                                                                              |
| `questions`         | id, user_id, course_id, paper_id, number, text, marks, question_type, difficulty, **topic_id**, **ai_topic_id**, tag_confidence, **reviewed**, position                                                                                                     | belongs to paper; topic set null on topic delete. `ai_topic_id` vs `topic_id` on reviewed rows = measured accuracy |
| `practice_items`    | id, user_id, course_id, topic_id, question, question_type, total_marks, marking_guide (jsonb), source_question_ids (jsonb), model                                                                                                                           | belongs to course/topic; has many attempts                                                                         |
| `attempts`          | id, user_id, practice_id, answer, score, total_marks, feedback (jsonb), model                                                                                                                                                                               | belongs to practice item; drives mastery                                                                           |
| `mock_papers`       | id, user_id, course_id, title, mode (generated/custom), focus, duration_minutes, total_marks, based_on_paper_id, based_on_label, status (ready/in_progress/submitted), started_at, submitted_at, score, summary (jsonb), model                              | belongs to course; has many mock_items                                                                             |
| `mock_items`        | id, user_id, mock_id, position, number, source (generated/past), source_question_id, source_label, topic_id, question, question_type, marks, marking_guide (jsonb), answer, awarded, feedback (jsonb)                                                       | belongs to mock paper                                                                                              |
| `solutions`         | id, user_id, target_type (question/practice/mock), target_id, content (jsonb), language, model, prompt_version; unique (user, target, language)                                                                                                             | tutor cache                                                                                                        |
| `library_papers`    | id, uploader_id (set null on account delete), level, class_grade, subject_id, board_id, year, session, paper_code, visibility (shared/private), status, hidden, report_count, files (jsonb), question_count, total_marks, legibility, model, prompt_version | has many library_questions; slot fields validated against `lib/catalog.js`                                         |
| `library_questions` | id, library_paper_id, number, text, marks, question_type, position                                                                                                                                                                                          | belongs to a library paper                                                                                         |
| `library_reports`   | id, library_paper_id, user_id, reason; unique (paper, user)                                                                                                                                                                                                 | hides a paper at 3 reports                                                                                         |
| `ai_usage`          | id, user_id, kind, ok, created_at                                                                                                                                                                                                                           | daily credit limit (index user_id + created_at)                                                                    |

All child rows cascade on delete. Indexes exist on every `user_id`/`course_id` filter and on `created_at` for the time-based queries. Migrations live in `db/migrations` and run automatically before each Vercel build (`scripts/migrate.js`).

## 5. API design

All endpoints except register/login/logout/health require a session cookie. Every record lookup filters by **id and user_id**, so another user's id returns **404**. Bodies are validated with Zod and errors come back as `{ "error": "message" }`.

| Method               | Endpoint                                              | Purpose                                                                | Auth                                          |
| -------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------- |
| POST                 | `/api/auth/register`                                  | Create account (validate, hash, start session)                         | Public                                        |
| POST                 | `/api/auth/login`                                     | Log in (rate-limited)                                                  | Public                                        |
| POST                 | `/api/auth/logout`                                    | Clear session                                                          | Public                                        |
| GET                  | `/api/auth/me`                                        | Current user + today's credits                                         | User                                          |
| PATCH / DELETE       | `/api/profile`                                        | Update profile / delete account and files                              | User                                          |
| PATCH                | `/api/profile/password`                               | Change password                                                        | User                                          |
| GET / POST           | `/api/courses`                                        | List (with counts) / create                                            | User                                          |
| GET / PATCH / DELETE | `/api/courses/:id`                                    | Course + topics / update / delete                                      | Owner                                         |
| GET / POST           | `/api/courses/:id/topics`                             | List / add topic                                                       | Owner                                         |
| POST                 | `/api/courses/:id/syllabus`                           | **AI**: outline → topics (replace/append)                              | Owner, 1 credit                               |
| POST                 | `/api/courses/:id/retag`                              | **AI**: re-tag unreviewed questions                                    | Owner, 1 credit                               |
| GET                  | `/api/courses/:id/radar`                              | Exam Radar statistics                                                  | Owner                                         |
| PATCH / DELETE       | `/api/topics/:id`                                     | Rename / delete topic                                                  | Owner                                         |
| GET                  | `/api/papers?courseId=`                               | Papers of a course                                                     | Owner                                         |
| POST                 | `/api/papers`                                         | **AI pipeline**: upload → extract → tag → store                        | Owner, 2 credits                              |
| GET / PATCH / DELETE | `/api/papers/:id`                                     | Paper + questions / edit meta / delete with files                      | Owner                                         |
| POST                 | `/api/papers/:id/retry`                               | Re-run the pipeline on a failed paper                                  | Owner, 2 credits                              |
| GET                  | `/api/papers/:id/file?i=`                             | Stream one uploaded page                                               | Owner                                         |
| GET                  | `/api/questions?courseId&topicId&paperId&type&q&page` | Question bank (20/page)                                                | User                                          |
| PATCH / DELETE       | `/api/questions/:id`                                  | Edit / correct topic (→ reviewed) / delete                             | Owner                                         |
| GET / POST           | `/api/practice?courseId=`                             | List / **AI** generate practice question                               | Owner, 1 credit                               |
| GET / DELETE         | `/api/practice/:id`                                   | Item + attempts / delete                                               | Owner                                         |
| POST                 | `/api/practice/:id/attempts`                          | **AI** mark an answer                                                  | Owner, 1 credit                               |
| GET / POST           | `/api/mocks?courseId=`                                | List / **AI** generate a mock or build one from picked questions       | Owner, 3 or 2 credits                         |
| GET / DELETE         | `/api/mocks/:id`                                      | Mock (guides hidden until submitted) / delete                          | Owner                                         |
| POST                 | `/api/mocks/:id/start`                                | Start the clock (server time)                                          | Owner                                         |
| PATCH                | `/api/mocks/:id/answers`                              | Autosave answers (only while running)                                  | Owner                                         |
| POST                 | `/api/mocks/:id/submit`                               | **AI** mark the whole paper                                            | Owner, 3 credits                              |
| POST                 | `/api/mocks/:id/reset`                                | Retake: clear answers and marks                                        | Owner                                         |
| POST                 | `/api/solve`                                          | **AI** tutor: hints + worked solution (cached)                         | Owner, 1 credit                               |
| GET / POST           | `/api/library?level&classGrade&boardId&subjectId`     | Subject counts, or the year × session grid / **AI** add a paper (scan) | User, 1 credit to add                         |
| GET / DELETE         | `/api/library/:id`                                    | Paper + questions + board / delete (uploader only, else 403)           | Visible to all (shared) or uploader (private) |
| GET                  | `/api/library/:id/file?i=`                            | Stream one page                                                        | Same as above                                 |
| POST                 | `/api/library/:id/report`                             | Report a shared paper (once; hidden at 3)                              | User                                          |
| POST                 | `/api/library/:id/add`                                | Copy into my course (new or existing), tag if a syllabus exists        | User, 1 credit if tagged                      |
| GET                  | `/api/stats`                                          | Dashboard numbers, accuracy, activity                                  | User                                          |
| POST                 | `/api/sample`                                         | Add the labelled sample course (no AI)                                 | User                                          |
| GET                  | `/api/health`                                         | DB + AI configuration check                                            | Public                                        |

**Status codes used:** 200, 201, 400 (validation), 401 (no session), 404 (not found / not yours), 409 (duplicate), 413 (too large), 415 (wrong file type), 422 (unusable paper), 429 (rate or credit limit), 502 (AI failure), 500 (unexpected, generic message only).
