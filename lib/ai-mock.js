// Deterministic stand-in for the AI provider. Used by automated tests (AI_PROVIDER=mock)
// so the full pipeline — validation, storage, UI — can be tested without network or cost.
// It is never used in production.

const words = (s) =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );

const overlap = (a, b) => {
  let n = 0;
  for (const w of a) if (b.has(w)) n += 1;
  return n;
};

const textOf = (content) =>
  content
    .filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("\n");

const SETTINGS = [
  "Anarkali bazaar",
  "a cricket ground",
  "Ravi riverbank",
  "a mango orchard",
  "Liberty roundabout",
  "a rickshaw stand",
  "the old library",
  "a bakery counter",
  "Shalimar gardens",
  "a textile mill",
  "a hockey stadium",
  "a ferry jetty",
  "a tea stall",
  "the canal bridge",
  "a bus depot",
  "a fruit market",
];

export async function mockTask(task, content) {
  const text = textOf(content);

  if (task === "draftSyllabus") {
    // Deterministic stand-in: turn the subject label itself into a small, plausible topic list.
    const label = text.replace(/<\/?data>/g, "").trim();
    const base = label.split(/[—·,]/)[0].trim() || "the subject";
    return {
      topics: ["Fundamentals", "Core Concepts", "Problem Solving", "Applications", "Review and Practice"].map(
        (name) => ({
          name: `${base} ${name}`.slice(0, 60),
          description: `Questions about ${name.toLowerCase()} in ${base}.`,
        }),
      ),
    };
  }

  if (task === "syllabus") {
    const lines = text
      .split("\n")
      .map((l) => l.replace(/^[\s\-*•\d.)]+/, "").trim())
      .filter((l) => l.length >= 4 && l.length <= 80 && !l.startsWith("<"));
    const unique = [...new Set(lines)].slice(0, 12);
    return {
      topics: unique.map((name) => ({ name: name.slice(0, 60), description: `Questions about ${name}.` })),
    };
  }

  if (task === "readAnswer") {
    const file = content.find((p) => p.type === "file");
    const bytes = Buffer.from(file.data).toString("latin1");
    if (bytes.includes("NOT_AN_ANSWER")) {
      return { legible: false, text: "", note: "This photo does not show a written answer." };
    }
    return {
      legible: true,
      text: "A* uses f(n) = g(n) + h(n). With an admissible heuristic $h(n) \\le h^*(n)$ it never overestimates, so the first goal it expands is optimal.",
      note: "",
    };
  }

  if (task === "checkPaper") {
    const files = content.filter((p) => p.type === "file");
    const marker = files.map((f) => Buffer.from(f.data).toString("latin1")).join("");
    return { isExamPaper: !marker.includes("NOT_A_PAPER") };
  }

  if (task === "extract") {
    const files = content.filter((p) => p.type === "file");
    const marker = files.map((f) => Buffer.from(f.data).toString("latin1")).join("");
    if (marker.includes("NOT_A_PAPER")) return { isExamPaper: false, legibility: "good", questions: [] };
    // Real papers differ from each other; give each paper label (course, or library slot) its own
    // setting so two different papers never look like copies of one another.
    const setting = (i) => {
      let h = 7;
      for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const pick = (k) => SETTINGS[(h >>> (k * 3)) % SETTINGS.length];
      return ` Setting: ${pick(i)} beside ${pick(i + 4)} near ${pick(i + 7)}.`;
    };
    const base = [
      {
        number: "Q1",
        text: "Explain breadth-first search and compare it with depth-first search.",
        marks: 5,
        questionType: "theory",
      },
      {
        number: "Q2(a)",
        text: "Trace A* search on the given graph using the heuristic table. [figure: graph with nodes S, A, B, G]",
        marks: 8,
        questionType: "numerical",
      },
      {
        number: "Q2(b)",
        text: "Is the heuristic in Q2(a) admissible? Justify your answer.",
        marks: 4,
        questionType: "theory",
      },
      {
        number: "Q3",
        text: "Define a constraint satisfaction problem and model map colouring as a CSP.",
        marks: 6,
        questionType: "design",
      },
    ];
    return {
      isExamPaper: true,
      legibility: "good",
      questions: base.map((q, i) => ({ ...q, text: q.text + setting(i) })),
    };
  }

  if (task === "tag") {
    const topics = [...text.matchAll(/^(T\d+): (.+)$/gm)].map((m) => ({ code: m[1], bag: words(m[2]) }));
    const questions = [...text.matchAll(/^\[(\d+)\] (.+)$/gm)].map((m) => ({
      index: Number(m[1]),
      bag: words(m[2]),
    }));
    return {
      tags: questions.map((q) => {
        let best = { code: "NONE", score: 0 };
        for (const t of topics) {
          const score = overlap(q.bag, t.bag);
          if (score > best.score) best = { code: t.code, score };
        }
        return {
          index: q.index,
          topic: best.code,
          confidence: best.score ? Math.min(0.95, 0.5 + 0.15 * best.score) : 0.2,
          difficulty: 2,
        };
      }),
    };
  }

  if (task === "practice") {
    const topic = /Topic: ([^\n—]+)/.exec(text)?.[1]?.trim() ?? "this topic";
    const target = Number(/Target marks: (\d+(?:\.\d+)?)/.exec(text)?.[1] ?? 6);
    const first = Math.ceil(target / 2);
    return {
      question: `A campus delivery robot must plan routes between hostels. Using ideas from ${topic}, explain how you would approach the problem and justify each step.`,
      questionType: "theory",
      totalMarks: target,
      markingGuide: [
        { point: `States the key definition behind ${topic} correctly`, marks: first },
        { point: "Applies it step by step to the robot scenario with justification", marks: target - first },
      ],
      modelAnswer: `Define ${topic}, then apply it to the scenario step by step, justifying each choice.`,
    };
  }

  if (task === "grade") {
    const guide = [...text.matchAll(/^\[(\d+)\] \((\d+(?:\.\d+)?) marks\) (.+)$/gm)].map((m) => ({
      index: Number(m[1]),
      max: Number(m[2]),
      bag: words(m[3]),
    }));
    const answer = words(/Student's answer:\n<data>\n([\s\S]*)\n<\/data>/.exec(text)?.[1] ?? "");
    return {
      points: guide.map((g) => {
        const ratio = Math.min(1, overlap(answer, g.bag) / Math.max(1, Math.min(3, g.bag.size)));
        return {
          index: g.index,
          awarded: Math.round(g.max * ratio * 2) / 2,
          comment: "Graded by the test stand-in.",
        };
      }),
      strengths: ["Uses relevant terms."],
      improvements: ["Add a worked example."],
      summary: "Mock grading result.",
    };
  }

  const split = (total) => {
    const first = Math.ceil(total / 2 / 0.5) * 0.5;
    return [first, Math.max(0.5, total - first)];
  };

  if (task === "mock") {
    const rows = [...text.matchAll(/^Row (\d+) — [^·]+· ([\d.]+) marks · type: (\w+) · topic: ([^(\n]+)/gm)];
    return {
      questions: rows.map((m) => {
        const [a, b] = split(Number(m[2]));
        const topic = m[4].trim();
        return {
          row: Number(m[1]),
          question: `New exam question on ${topic}: explain the main idea and apply it to a fresh campus example, justifying each step.`,
          markingGuide: [
            { point: `Correct statement of the key idea in ${topic}`, marks: a },
            { point: "Correct application to the example with justification", marks: b },
          ],
          modelAnswer: `State the key idea of ${topic}, then apply it step by step.`,
        };
      }),
    };
  }

  if (task === "guides") {
    const qs = [...text.matchAll(/^\[(\d+)\] \(([\d.]+) marks\) (.+)$/gm)];
    return {
      guides: qs.map((m) => {
        const [a, b] = split(Number(m[2]));
        return {
          index: Number(m[1]),
          markingGuide: [
            { point: "States the correct definition or method", marks: a },
            { point: "Applies it correctly with working shown", marks: b },
          ],
          modelAnswer: "Give the definition or method, then work through it step by step.",
        };
      }),
    };
  }

  if (task === "gradeMock") {
    const blocks = text.split(/^### Question /m).slice(1);
    return {
      items: blocks.map((blk) => {
        const index = Number(/^(\d+)/.exec(blk)[1]);
        const guide = [...blk.matchAll(/^\[(\d+)\] \(([\d.]+) marks\) (.+)$/gm)].map((m) => ({
          index: Number(m[1]),
          max: Number(m[2]),
          bag: words(m[3]),
        }));
        const answer = words(/<data>\n([\s\S]*?)\n<\/data>/.exec(blk)?.[1] ?? "");
        return {
          index,
          points: guide.map((g) => {
            const ratio = Math.min(1, overlap(answer, g.bag) / Math.max(1, Math.min(3, g.bag.size)));
            return {
              index: g.index,
              awarded: Math.round(g.max * ratio * 2) / 2,
              comment: "Marked by the test stand-in.",
            };
          }),
          feedback: "Show each step of your working.",
        };
      }),
      strengths: ["Attempted every question."],
      improvements: ["Add worked examples."],
      summary: "Mock marking result.",
    };
  }

  if (task === "solve") {
    const topic = /Topic: ([^—\n]+)/.exec(text)?.[1]?.trim() ?? "this topic";
    return {
      concept: `This question tests ${topic}.`,
      hints: [
        "Start from the definition.",
        "Write down what is given and what is asked.",
        "Apply the method one step at a time.",
      ],
      steps: [
        { title: "Recall the idea", detail: `State the key idea of ${topic}.` },
        { title: "Apply it", detail: "Work through the given case step by step." },
      ],
      finalAnswer: "Follow the steps above to reach the answer.",
      commonMistakes: ["Skipping the justification."],
      checkYourself: {
        question: `What is the first step when solving a ${topic} question?`,
        answer: "State the definition.",
      },
    };
  }

  throw new Error(`Unknown mock task: ${task}`);
}
