import { describe, it, expect } from "vitest";
import {
  structureFrom,
  rankTopics,
  buildBlueprint,
  verifyMock,
  scoreMock,
  DEFAULT_STRUCTURE,
} from "@/lib/mock";

const topics = [
  { id: "t1", name: "Agents", description: null },
  { id: "t2", name: "A*", description: "heuristics" },
  { id: "t3", name: "CSP", description: null },
];
const radarRows = [
  { topicId: "t1", likelihood: 0.2, avgMarks: 2, priority: 5, appearances: 1 },
  { topicId: "t2", likelihood: 1, avgMarks: 9, priority: 20, appearances: 5 },
  { topicId: "t3", likelihood: 0.6, avgMarks: 6, priority: 60, appearances: 3 },
];

describe("Mock blueprint", () => {
  it("copies the reference paper's structure and fills missing marks", () => {
    const s = structureFrom([
      { number: "Q1", marks: 10, questionType: "theory" },
      { number: "Q2", marks: null, questionType: "numerical" },
      { number: "Q3", marks: 6, questionType: "short" },
    ]);
    expect(s.map((r) => r.marks)).toEqual([10, 8, 6]);
    expect(structureFrom([])).toBe(DEFAULT_STRUCTURE);
  });

  it("ranks topics by focus", () => {
    expect(rankTopics(topics, radarRows, "radar").map((t) => t.id)).toEqual(["t2", "t3", "t1"]);
    expect(rankTopics(topics, radarRows, "weak").map((t) => t.id)).toEqual(["t3", "t2", "t1"]);
    expect(rankTopics(topics, radarRows, "syllabus").map((t) => t.id)).toEqual(["t1", "t2", "t3"]);
  });

  it("puts the biggest questions on the top topics and attaches real examples", () => {
    const bp = buildBlueprint({
      structure: [
        { number: "Q1", marks: 4, questionType: "short" },
        { number: "Q2", marks: 12, questionType: "numerical" },
        { number: "Q3", marks: 8, questionType: "theory" },
      ],
      rankedTopics: rankTopics(topics, radarRows, "radar"),
      bank: [
        { topicId: "t2", text: "Trace A* on the graph", questionType: "numerical" },
        { topicId: "t2", text: "Define admissible", questionType: "short" },
      ],
    });
    expect(bp.map((r) => r.topicId)).toEqual(["t1", "t2", "t3"]);
    expect(bp[1].examples[0]).toBe("Trace A* on the graph"); // same type first
    expect(bp.map((r) => r.row)).toEqual([1, 2, 3]);
  });

  it("verifies the AI's paper: missing rows, copies and guide totals", () => {
    const bp = [
      { row: 1, number: "Q1", marks: 5, questionType: "theory", topicId: "t1" },
      { row: 2, number: "Q2", marks: 7, questionType: "theory", topicId: "t2" },
    ];
    const out = {
      questions: [
        {
          row: 1,
          question: "Explain breadth first search with a campus example",
          markingGuide: [
            { point: "aaa", marks: 2 },
            { point: "bbb", marks: 2 },
          ],
          modelAnswer: "outline here",
        },
      ],
    };
    const v = verifyMock(bp, out, ["Explain breadth first search with a campus example."]);
    expect(v.missing).toEqual([2]);
    expect(v.copied).toEqual([1]);
    expect(v.items[0].markingGuide.points.reduce((s, p) => s + p.marks, 0)).toBe(5);
  });

  it("scores a mock: blanks get 0 and marks are clamped", () => {
    const items = [
      {
        id: "a",
        answer: "something",
        markingGuide: {
          points: [
            { point: "x", marks: 4 },
            { point: "y", marks: 2 },
          ],
        },
      },
      { id: "b", answer: "   ", markingGuide: { points: [{ point: "z", marks: 5 }] } },
    ];
    const res = scoreMock(items, {
      items: [
        {
          index: 1,
          points: [
            { index: 0, awarded: 9, comment: "" },
            { index: 1, awarded: 1.5, comment: "" },
          ],
          feedback: "ok",
        },
      ],
    });
    expect(res.map((r) => r.awarded)).toEqual([5.5, 0]);
    expect(res[1].feedback.note).toBe("Not answered.");
  });
});
