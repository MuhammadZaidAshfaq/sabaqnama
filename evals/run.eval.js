import { it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { tagQuestions, extractQuestions, modelName } from "@/lib/ai";
import { cleanExtraction } from "@/lib/pipeline";
import { PROMPT_VERSION } from "@/lib/prompts";

// Usage: npm run eval   (reads .env.local for the API key)
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "docs/evaluation");
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const lines = [];
const log = (s = "") => lines.push(s);

it("evaluates topic tagging and paper extraction", async () => {
  if (!process.env.GROQ_API_KEY && !process.env.NVIDIA_API_KEY && !process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error("Set GROQ_API_KEY (or NVIDIA_API_KEY / GOOGLE_GENERATIVE_AI_API_KEY) in .env.local first.");
  }
  const set = JSON.parse(fs.readFileSync(path.join(root, "evals/tagging-set.json"), "utf8"));
  const codeOf = new Map(set.topics.map((t, i) => [t.key, `T${i + 1}`]));
  const keyOf = new Map(set.topics.map((t, i) => [`T${i + 1}`, t.key]));

  log(`# Sabaqnama AI evaluation — ${new Date().toISOString().slice(0, 10)}`);
  log();
  log(`Model: \`${modelName()}\` · Prompt version: \`${PROMPT_VERSION}\``);
  log();
  log("## 1. Topic tagging");
  log();

  const result = await tagQuestions({
    course: set.course,
    topics: set.topics.map((t) => ({ code: codeOf.get(t.key), name: t.name, description: t.description })),
    questions: set.questions.map((q, i) => ({
      index: i + 1,
      number: `E${i + 1}`,
      text: q.text,
      marks: q.marks,
    })),
    corrections: [],
  });
  const byIndex = new Map(result.tags.map((t) => [t.index, t]));
  let correct = 0;
  log("| # | Question | Expected | Got | Confidence | ✓ |");
  log("|---|---|---|---|---|---|");
  set.questions.forEach((q, i) => {
    const tag = byIndex.get(i + 1);
    const got = tag ? (keyOf.get(tag.topic) ?? "NONE") : "MISSING";
    const ok = got === q.expected;
    if (ok) correct += 1;
    log(
      `| ${i + 1} | ${q.text.slice(0, 70).replace(/\|/g, "/")}… | ${q.expected} | ${got} | ${tag ? tag.confidence.toFixed(2) : "–"} | ${ok ? "✓" : "✗"} |`,
    );
  });
  log();
  log(
    `**Accuracy: ${correct}/${set.questions.length} = ${((100 * correct) / set.questions.length).toFixed(1)}%**`,
  );
  log();

  log("## 2. Paper extraction (real photos)");
  log();
  const dir = path.join(root, "evals/extraction");
  const papers = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, "expected.json")));
  if (papers.length === 0) {
    log("_No photographed papers yet — see `evals/extraction/README.md`._");
  } else {
    log("| Paper | Expected questions | Found | Marks matched |");
    log("|---|---|---|---|");
    for (const name of papers) {
      const folder = path.join(dir, name);
      const expected = JSON.parse(fs.readFileSync(path.join(folder, "expected.json"), "utf8"));
      const files = fs
        .readdirSync(folder)
        .filter((f) => /\.(jpe?g|png|webp|pdf)$/i.test(f))
        .sort()
        .map((f) => ({
          buffer: fs.readFileSync(path.join(folder, f)),
          contentType: f.endsWith(".pdf")
            ? "application/pdf"
            : f.endsWith(".png")
              ? "image/png"
              : f.endsWith(".webp")
                ? "image/webp"
                : "image/jpeg",
        }));
      try {
        const { questions } = cleanExtraction(await extractQuestions(files, set.course));
        const marks = expected.marks ?? {};
        const keys = Object.keys(marks);
        const matched = keys.filter((k) => questions.find((q) => q.number === k)?.marks === marks[k]).length;
        log(
          `| ${name} | ${expected.questionCount} | ${questions.length} | ${keys.length ? `${matched}/${keys.length}` : "–"} |`,
        );
      } catch (err) {
        log(`| ${name} | ${expected.questionCount} | failed: ${err.message} | – |`);
      }
    }
  }

  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `results-${stamp}.md`);
  fs.writeFileSync(file, lines.join("\n") + "\n");
  console.log(lines.join("\n"));
  console.log(`\nSaved ${path.relative(root, file)}`);
});
