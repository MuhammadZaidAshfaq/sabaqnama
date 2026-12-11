import { describe, it, expect } from "vitest";
import { computeRadar, recencyWeights, heatLabel } from "@/lib/radar";
import { normaliseGuide, scoreAttempt, similarity, median } from "@/lib/practice";
import { cleanExtraction, PipelineError } from "@/lib/pipeline";
import { sniffType } from "@/lib/storage";
import { startOfToday } from "@/lib/limits";
import { PNG } from "./helpers.js";

describe("Exam Radar maths", () => {
  const topics = [
    { id: "t1", name: "A*" },
    { id: "t2", name: "CSP" },
    { id: "t3", name: "Logic" },
  ];
  const papers = [
    { id: "p2", year: 2024, term: "Fall", examType: "final", createdAt: 2 },
    { id: "p1", year: 2023, term: "Fall", examType: "final", createdAt: 1 },
  ];
  const questions = [
    { paperId: "p1", topicId: "t1", marks: 10 },
    { paperId: "p2", topicId: "t1", marks: 6 },
    { paperId: "p2", topicId: "t2", marks: 8 },
    { paperId: "p2", topicId: null, marks: 4 },
  ];

  it("weights newer papers more (0.5 → 1.0)", () => {
    expect(recencyWeights(1)).toEqual([1]);
    expect(recencyWeights(3)).toEqual([0.5, 0.75, 1]);
  });

  it("computes likelihood, marks, heat and untagged counts", () => {
    const r = computeRadar({ topics, papers, questions, attempts: [] });
    const [astar, csp, logic] = r.topics;
    expect(astar.likelihood).toBe(1);
    expect(astar.avgMarks).toBe(8);
    expect(astar.lastSeen).toBe("Fall 2024 Final");
    expect(csp.likelihood).toBe(0.67); // seen only in the newer paper: 1.0 / 1.5
    expect(logic.heat).toBe("unseen");
    expect(r.summary.untagged).toBe(1);
    expect(r.papers.map((p) => p.id)).toEqual(["p1", "p2"]);
  });

  it("lowers priority as mastery rises", () => {
    const fresh = computeRadar({ topics, papers, questions, attempts: [] });
    const practised = computeRadar({
      topics,
      papers,
      questions,
      attempts: [{ topicId: "t1", score: 9, totalMarks: 10 }],
    });
    expect(fresh.topics[0].priority).toBe(100);
    expect(practised.topics[0].priority).toBe(10);
    expect(practised.studyNext[0].name).toBe("CSP");
  });

  it("handles a course with no papers", () => {
    const r = computeRadar({ topics, papers: [], questions: [], attempts: [] });
    expect(r.studyNext).toEqual([]);
    expect(r.topics.every((t) => t.heat === "unseen")).toBe(true);
  });

  it("labels heat bands", () => {
    expect(heatLabel(0.8)).toBe("hot");
    expect(heatLabel(0.5)).toBe("warm");
    expect(heatLabel(0.1)).toBe("cold");
    expect(heatLabel(0)).toBe("unseen");
  });
});

describe("Practice verification", () => {
  it("rescales a marking guide that doesn't add up", () => {
    const g = normaliseGuide(
      [
        { point: "a", marks: 3 },
        { point: "b", marks: 3 },
      ],
      8,
    );
    expect(g.reduce((s, p) => s + p.marks, 0)).toBe(8);
    expect(
      normaliseGuide(
        [
          { point: " a ", marks: 5 },
          { point: "b", marks: 5 },
        ],
        10,
      )[0].point,
    ).toBe("a");
  });

  it("clamps awarded marks and fills missing points with 0", () => {
    const guide = [
      { point: "x", marks: 4 },
      { point: "y", marks: 2 },
      { point: "z", marks: 2 },
    ];
    const { points, score } = scoreAttempt(guide, {
      points: [
        { index: 0, awarded: 9, comment: "too generous" },
        { index: 1, awarded: -3, comment: "negative" },
        { index: 7, awarded: 2, comment: "unknown index" },
      ],
    });
    expect(points.map((p) => p.awarded)).toEqual([4, 0, 0]);
    expect(score).toBe(4);
  });

  it("detects copied questions and computes medians", () => {
    expect(similarity("Explain A* search with an example", "Explain A* search with an example.")).toBe(1);
    expect(similarity("Explain A* search", "Model Sudoku as a CSP")).toBeLessThan(0.2);
    expect(median([5, null, 10, 8])).toBe(8);
    expect(median([])).toBeNull();
  });
});

describe("Extraction verification", () => {
  it("rejects non-papers and unreadable photos with helpful messages", () => {
    expect(() => cleanExtraction({ isExamPaper: false, legibility: "good", questions: [] })).toThrow(
      PipelineError,
    );
    expect(() => cleanExtraction({ isExamPaper: true, legibility: "poor", questions: [] })).toThrow(/blurry/);
  });

  it("drops duplicates and fragments and de-duplicates numbering", () => {
    const { questions } = cleanExtraction({
      isExamPaper: true,
      legibility: "good",
      questions: [
        { number: "Q1", text: "Explain   BFS.", marks: 5, questionType: "theory" },
        { number: "Q1", text: "explain bfs.", marks: 5, questionType: "theory" },
        { number: "Q2", text: "ok", marks: 1, questionType: "short" },
        { number: "Q1", text: "Define DFS please.", marks: 2, questionType: "short" },
      ],
    });
    expect(questions.map((q) => q.number)).toEqual(["Q1", "Q1#2"]);
    expect(questions[0].text).toBe("Explain BFS.");
  });
});

describe("Upload sniffing and day boundaries", () => {
  it("identifies files by their bytes", () => {
    expect(sniffType(PNG)).toBe("image/png");
    expect(sniffType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]))).toBe("image/jpeg");
    expect(sniffType(Buffer.from("%PDF-1.7 ..."))).toBe("application/pdf");
    expect(sniffType(Buffer.from("<html><script>"))).toBeNull();
  });

  it("resets credits at Pakistan midnight", () => {
    // 2026-12-11 20:30 UTC is 01:30 on the 12th in Pakistan → day starts 2026-12-11 19:00 UTC.
    expect(startOfToday(new Date("2026-12-11T20:30:00Z")).toISOString()).toBe("2026-12-11T19:00:00.000Z");
    expect(startOfToday(new Date("2026-12-11T10:00:00Z")).toISOString()).toBe("2026-12-10T19:00:00.000Z");
  });
});
