# Stage 1 — Idea Pitch

> ⚠️ **Before submitting:** the guide requires _genuine_ interviews with at least 5 real users (§7 Step 3, §19). Every place marked **[FILL FROM INTERVIEWS]** must hold real answers from real classmates. Do not invent quotes.

## One-line pitch

For **BS students at Pakistani universities** who **revise from scattered photos of past papers and can't tell which topics really repeat**, **Sabaqnama** is a **mobile-friendly web app** that **reads those papers, maps every question to the syllabus and shows which topics keep coming back, then gives targeted practice with marking**. Unlike **flipping through WhatsApp photos or pasting one paper into ChatGPT**, it **remembers the whole course across papers, learns from your corrections and tracks your mastery over time**.

## Shortlist (Step 2)

Three problems from the problem diary, each scored with the Idea Quality Test (§4):

| #     | Problem                                                                    | Who                                         | AI technique                                                               | Weakness                                                                                                                               | Score /16 |
| ----- | -------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| **A** | **Can't tell which topics repeat in past papers; practice isn't targeted** | BS students before quizzes, mids and finals | Vision OCR + structured extraction + classification + generation + grading | Interviews still to do                                                                                                                 | **14**    |
| B     | Households cross the 200-unit electricity slab and lose "protected" status | Families with LESCO bills                   | OCR + calculation + LLM advice                                             | Tariff slabs change often (NEPRA), so wrong advice is a high risk. Also in the guide's idea bank, so likely to collide with classmates | 12        |
| C     | Home sellers' orders arrive as messy Roman-Urdu chats                      | Instagram/WhatsApp sellers                  | Structured extraction                                                      | Fails the remove-the-AI test partly: an order book still works without AI                                                              | 11        |

**Selected: A — Sabaqnama.** It has the strongest AI core, users the student can interview this week (classmates), measurable accuracy, and it doesn't duplicate an idea-bank entry exactly. "Past-Paper Analyzer" exists in the bank. Sabaqnama extends it with syllabus grounding, recency-weighted statistics, a correction feedback loop, mastery-aware priorities, practice marking and Roman-Urdu feedback.

## Target user

**Primary persona: "Hamza", 20, BS AI (5th semester), University of Lahore.** Uses an Android phone, revises in the hostel and on the bus. Gets past papers as photos in the class WhatsApp group. Thinks in Roman Urdu, writes exams in English. Goal: maximise marks in finals with limited time. Frustrations: papers are scattered and blurry, and he doesn't know what to prioritise. Generic chatbot answers don't match how his teachers ask.

## Problem evidence (Step 3)

Interview at least 5 students. Use the six questions from §7 Step 3:

| #   | Who (initials, program, semester) | Last time it happened / what they did | How often / cost | What they tried | Must-have to use weekly | Phone? Language? |
| --- | --------------------------------- | ------------------------------------- | ---------------- | --------------- | ----------------------- | ---------------- |
| 1   | [FILL FROM INTERVIEWS]            |                                       |                  |                 |                         |                  |
| 2   |                                   |                                       |                  |                 |                         |                  |
| 3   |                                   |                                       |                  |                 |                         |                  |
| 4   |                                   |                                       |                  |                 |                         |                  |
| 5   |                                   |                                       |                  |                 |                         |                  |

Pull 2–3 direct quotes into the proposal (with permission).

## Alternatives and the gap (Step 4)

| Alternative                           | Why it doesn't fully serve Hamza                                                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Flipping through papers by hand       | Takes hours per subject. No numbers on frequency or marks. Easy to miss repeats across years.                                                          |
| Asking ChatGPT/Gemini                 | Sees one paper per chat, no memory across papers or semesters, no syllabus mapping, no progress tracking. Generic questions, not the examiner's style. |
| Past-paper websites / PDF collections | Mostly school boards (Matric/FSc), not university courses. Static, and no analysis.                                                                    |
| Generic flashcard / quiz apps         | Content typed by hand. Not linked to which topics the exam actually asks.                                                                              |

**Gap:** a stored, syllabus-mapped question bank built from the student's _own_ course papers, with transparent statistics and practice that adapts to their mastery.

## The AI's job (Step 5)

| Step       | Technique                             | Input → Output                                                 | How the app uses it                                         |
| ---------- | ------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------- |
| Syllabus   | Structured generation                 | Outline text → topic list (JSON)                               | Becomes the course's topic set (editable)                   |
| Extraction | Vision + OCR + structured extraction  | Paper photos/PDF → questions with number, marks, type          | Stored in the question bank                                 |
| Tagging    | Text classification (fixed label set) | Question + topics + past corrections → topic code + confidence | Drives the Exam Radar; low confidence is flagged for review |
| Practice   | Grounded generation                   | Topic + real past questions → new question + marking guide     | Practice screen                                             |
| Marking    | Rubric-based evaluation               | Answer + marking guide → per-point marks + feedback            | Score feeds topic mastery → "Study next"                    |
| Radar      | Statistics (no AI)                    | Tagged questions × papers × attempts → chance, marks, priority | Dashboard and course Radar                                  |

## MoSCoW (Step 7)

| Priority        | Features                                                                                                                                                                                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Must**        | Accounts (register/login/logout); courses CRUD; syllabus topics (AI + manual); scan paper → questions → topic tags; review/correct questions; question bank with search, filter and pagination; Exam Radar; daily AI limit; profile/settings; landing page; live on Vercel |
| **Should**      | Practice question generation; answer marking with feedback; mastery-aware "Study next"; accuracy from reviews; Roman-Urdu feedback; retry failed scans; re-tag after syllabus change; sample course                                                                        |
| **Could**       | PDF export of a revision sheet; share a course's question bank with classmates; email reminder before the exam date                                                                                                                                                        |
| **Won't (now)** | Native mobile app; LMS integration; handwritten answer grading from photos; predicting exact exam questions                                                                                                                                                                |

## Idea Quality Test (§4)

| #   | Criterion             | Score                      | Evidence                                                                                               |
| --- | --------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1   | Real user             | **1** → 2 after interviews | Named group (UoL BS students); 5 interviews scheduled. **No zero.**                                    |
| 2   | Real, frequent pain   | **1**                      | Hours lost before every quiz, mid and final. Recurring each semester, but not literally daily.         |
| 3   | AI is essential       | **2**                      | Remove the AI and nothing reads papers, tags topics, writes practice or marks answers. **No zero.**    |
| 4   | More than one AI call | **2**                      | Extract → verify → tag → verify chain, plus syllabus, practice and marking calls                       |
| 5   | Data and memory       | **2**                      | Question bank across papers and semesters; attempts drive mastery; corrections drive tagging           |
| 6   | Actionable output     | **2**                      | "Study next" list → one tap to practise that topic → marked attempt                                    |
| 7   | Feasible              | **2**                      | Built on free tiers (Gemini, Neon, Vercel Blob, Vercel Hobby); running on Vercel. **No zero.**         |
| 8   | Differentiated        | **2**                      | Passes the ChatGPT test: stored history, syllabus grounding, statistics, feedback loop, local language |
|     | **Total**             | **14 / 16**                | Meets the ≥12 rule with no zero in 1, 3 or 7                                                           |

## Backup ideas

1. **B: Electricity Slab Advisor** (see shortlist).
2. **Lecture-to-Revision Kit** for UoL lectures: audio → transcript → notes → quiz, with weak-topic tracking.
