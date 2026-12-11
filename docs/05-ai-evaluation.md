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

> ⏳ **Fill in after running `npm run eval` with your key.** Paste the accuracy and the most interesting failures here. Never type numbers you didn't measure.

| Version           | Change                                           | Tagging accuracy | Extraction (questions found / expected) | Notes |
| ----------------- | ------------------------------------------------ | ---------------- | --------------------------------------- | ----- |
| v1 (`2026-12-v1`) | Initial prompts in `lib/prompts.js`              | _run eval_       | _run eval_                              |       |
| v2                | _what you changed after reading the v1 failures_ |                  |                                         |       |

### Failure analysis template

| #   | Input | Expected | Got | Why it failed | What I changed |
| --- | ----- | -------- | --- | ------------- | -------------- |
|     |       |          |     |               |                |

### Things worth trying if accuracy is low

- Improve topic descriptions in the Syllabus tab. The tagger reads them, so the clearer they are, the better the tags.
- Correct 3–5 tags by hand. Corrections are sent as examples on the next tagging call.
- For extraction: flatter, brighter photos; one page per photo; PDF when available.
- Change `AI_MODEL` to a stronger Gemini model and compare on the same set.
