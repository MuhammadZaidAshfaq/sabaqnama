import { describe, it, expect } from "vitest";
import { buildStudyPlan, daysBetween } from "@/lib/plan";

const topics = [
  { topicId: "a", name: "A* search", priority: 80, likelihood: 1, appearances: 5 },
  { topicId: "b", name: "Bayes nets", priority: 40, likelihood: 0.7, appearances: 3 },
  { topicId: "c", name: "CSPs", priority: 20, likelihood: 0.5, appearances: 2 },
];

describe("buildStudyPlan", () => {
  it("plans study days, a mock two days before and a light last day", () => {
    const plan = buildStudyPlan({ examDate: "2026-12-26", today: "2026-12-16", topics });
    expect(plan).toHaveLength(10);
    expect(plan[0]).toMatchObject({ date: "2026-12-16", kind: "study" });
    expect(plan[0].items[0]).toMatchObject({ topicId: "a", questions: 2 });
    expect(plan[8]).toMatchObject({ date: "2026-12-24", kind: "mock" });
    expect(plan[9]).toMatchObject({ date: "2026-12-25", kind: "light" });
  });

  it("never puts the same topic twice in one day, and covers every topic", () => {
    const plan = buildStudyPlan({ examDate: "2026-12-30", today: "2026-12-16", topics });
    for (const d of plan) expect(new Set(d.items.map((i) => i.topicId)).size).toBe(d.items.length);
    const seen = new Set(plan.flatMap((d) => d.items.map((i) => i.topicId)));
    expect(seen).toEqual(new Set(["a", "b", "c"]));
  });

  it("caps the plan at 14 days and returns nothing without an exam date or topics", () => {
    expect(buildStudyPlan({ examDate: "2027-03-01", today: "2026-12-16", topics })).toHaveLength(14);
    expect(buildStudyPlan({ examDate: null, today: "2026-12-16", topics })).toEqual([]);
    expect(buildStudyPlan({ examDate: "2026-12-10", today: "2026-12-16", topics })).toEqual([]);
    expect(buildStudyPlan({ examDate: "2026-12-26", today: "2026-12-16", topics: [] })).toEqual([]);
  });

  it("skips the mock day when the exam is very close", () => {
    const plan = buildStudyPlan({ examDate: "2026-12-19", today: "2026-12-16", topics });
    expect(plan.map((d) => d.kind)).toEqual(["study", "study", "light"]);
  });

  it("counts days between dates", () => {
    expect(daysBetween("2026-12-16", "2026-12-26")).toBe(10);
  });
});
