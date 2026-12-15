import { describe, it, expect } from "vitest";
import { summarizeWrapped, longestStreak } from "@/lib/wrapped";

const topics = [
  { id: "a", name: "A* search" },
  { id: "b", name: "Bayes nets" },
];
const at = (topicId, score, totalMarks, iso) => ({ topicId, score, totalMarks, createdAt: iso });

describe("summarizeWrapped", () => {
  it("sums up a course's prep", () => {
    const w = summarizeWrapped({
      papers: [{ createdAt: "2026-12-01T08:00:00Z" }],
      questionCount: 12,
      topics,
      attempts: [
        at("a", 2, 5, "2026-12-02T08:00:00Z"),
        at("a", 5, 5, "2026-12-03T08:00:00Z"),
        at("b", 3, 4, "2026-12-05T08:00:00Z"),
      ],
      mocks: [{ score: 30, totalMarks: 50, submittedAt: "2026-12-06T08:00:00Z" }],
    });
    expect(w).toMatchObject({
      papers: 1,
      questions: 12,
      answers: 3,
      fullMarks: 1,
      averageScore: 71,
      mocks: 1,
      bestMock: 60,
      studyDays: 5,
      longestStreak: 3,
      strongest: { name: "Bayes nets", mastery: 75 },
      improved: { name: "A* search", gain: 60 },
    });
  });

  it("handles a course with no practice yet", () => {
    const w = summarizeWrapped({ papers: [], questionCount: 0, topics, attempts: [], mocks: [] });
    expect(w).toMatchObject({
      answers: 0,
      averageScore: null,
      bestMock: null,
      strongest: null,
      improved: null,
    });
  });

  it("finds the longest run of days", () => {
    expect(longestStreak(["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });
});
