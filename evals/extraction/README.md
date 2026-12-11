# Extraction evaluation (real photos)

1. Photograph 5–10 real past papers (one paper per sub-folder):
   `evals/extraction/paper-01/page-1.jpg`, `page-2.jpg`, …
2. In each folder add `expected.json`, counted by hand **before** running the eval:

```json
{ "questionCount": 7, "marks": { "Q1": 5, "Q2(a)": 6, "Q2(b)": 4 } }
```

3. Run `npm run eval`. Results are written to `docs/evaluation/`.
