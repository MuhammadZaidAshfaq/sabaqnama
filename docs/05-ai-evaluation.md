# Stage 6 — Measuring the AI's quality (guide §12.5)

Sabaqnama measures its AI in **two independent ways**.

## A. Offline evaluation set (before prompt tuning)

| Set                                                                                      | File                                          | What is measured                                            |
| ---------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| **Topic tagging**, 30 questions across 8 AI-101 topics, expected labels fixed in advance | `evals/tagging-set.json`                      | Accuracy = correct topic / 30, with per-question confidence |
| **Paper extraction** from real photos, 5–10 papers with hand-counted expectations        | `evals/extraction/<paper>/` + `expected.json` | Questions found vs expected; printed marks matched          |

The tagging set was written by the developer in the style of AI-101 papers _before_ any prompt tuning. Make it stronger by adding real questions from your own papers, keeping the expected labels decided **before** you look at the model's answers.

**Run it**

```bash
# .env.local must contain GOOGLE_GENERATIVE_AI_API_KEY
npm run eval
```

The harness (`evals/run.eval.js`) calls the **same functions the app uses** (`lib/ai.js` + `lib/pipeline.js` verification) and writes a timestamped report to `docs/evaluation/results-YYYY-MM-DD-HH-MM.md`.

## B. Live accuracy from real use

Every question stores the AI's original tag (`ai_topic_id`). When the student taps **Looks right** or picks another topic, the question becomes _reviewed_. The dashboard shows:

> **AI accuracy = reviewed questions whose AI tag was kept ÷ all reviewed questions**

The sample course is excluded, so this number only ever comes from real AI output and real human checks.

## Results

Measured on the live app (`GET /api/eval`, which runs the same `tagQuestions()` the app uses on the fixed 30-question set): first on 12 December 2026 (full per-question table: `docs/evaluation/results-2026-12-12-live.md`), and again on 16 December 2026 after prompt v4 (`docs/evaluation/results-2026-12-16-live-v4.md`).

| Version           | Model                      | Change                                                                | Tagging accuracy   | Extraction   | Notes                                         |
| ----------------- | -------------------------- | --------------------------------------------------------------------- | ------------------ | ------------ | --------------------------------------------- |
| v3 (`2026-12-v3`) | Groq `openai/gpt-oss-120b` | Prompts in `lib/prompts.js`; JSON-schema output                       | **30/30 = 100.0%** | not measured | 3.3 s for all 30 in one call                  |
| v4 (`2026-12-v4`) | Groq `openai/gpt-oss-120b` | Maths written as LaTeX between `$…$`; handwritten-answer prompt added | **30/30 = 100.0%** | not measured | 3.0 s; no wrong items, lowest confidence 1.00 |

**How to read this honestly.**

- The set has 30 questions and 8 topics, written by the developer in the style of AI-101 papers before the prompts were tuned. Each question clearly belongs to one topic, so this measures the easy case. Real papers have mixed questions ("explain A* and compare it with BFS") that are harder.
- The model gave confidence 1.00 on every question, so its confidence score does not separate easy from hard questions here. The app still shows "check this tag" below 0.6 and counts every human correction.
- Extraction from photos (the vision step, on Gemini) was not measured: no photographed papers with hand-written expected answers have been added to `evals/extraction/` yet.
- The live accuracy below (section B) is the better long-term measure, because it comes from real papers and real corrections.

### Failure analysis template

| #   | Input | Expected | Got | Why it failed | What I changed |
| --- | ----- | -------- | --- | ------------- | -------------- |
|     |       |          |     |               |                |

### Things worth trying if accuracy is low

- Improve topic descriptions in the Syllabus tab. The tagger reads them, so the clearer they are, the better the tags.
- Correct 3–5 tags by hand. Corrections are sent as examples on the next tagging call.
- For extraction: flatter, brighter photos; one page per photo; PDF when available.
- Change `AI_MODEL` to a stronger Gemini model and compare on the same set.
