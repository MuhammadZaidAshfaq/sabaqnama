# Sabaqnama AI evaluation — 2026-12-16 (prompt v4)

Re-run on the live app (`GET /api/eval`, https://sabaqnama.vercel.app) at about 01:20 PKT on 16 December 2026, signed in as the developer, after prompt `2026-12-v4` added the LaTeX maths rule to extraction, practice, mocks, marking and the tutor.

Raw response:

```json
{
  "accuracy": 100,
  "correct": 30,
  "minConf": 1,
  "model": "groq:openai/gpt-oss-120b",
  "ms": 3035,
  "promptVersion": "2026-12-v4",
  "total": 30,
  "wrong": []
}
```

| Model                      | Prompt version | Questions | Correct | Accuracy | Lowest confidence | Time             |
| -------------------------- | -------------- | --------- | ------- | -------- | ----------------- | ---------------- |
| Groq `openai/gpt-oss-120b` | `2026-12-v4`   | 30        | 30      | **100%** | 1.00              | 3.0 s (one call) |

No item was tagged wrongly (`wrong` is empty), so the v4 change did not move tagging. The 30 questions and their expected topics are the same as in [results-2026-12-12-live.md](results-2026-12-12-live.md); this run returned only the summary, not the per-item table.
