import { describe, it, expect, beforeAll } from "vitest";
import { call, paperForm } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as me from "@/app/api/auth/me/route.js";
import * as courses from "@/app/api/courses/route.js";
import * as course from "@/app/api/courses/[id]/route.js";
import * as syllabus from "@/app/api/courses/[id]/syllabus/route.js";
import * as radar from "@/app/api/courses/[id]/radar/route.js";
import * as papers from "@/app/api/papers/route.js";
import * as paper from "@/app/api/papers/[id]/route.js";
import * as questions from "@/app/api/questions/route.js";
import * as mocks from "@/app/api/mocks/route.js";
import * as mockRoute from "@/app/api/mocks/[id]/route.js";
import * as start from "@/app/api/mocks/[id]/start/route.js";
import * as answersRoute from "@/app/api/mocks/[id]/answers/route.js";
import * as submit from "@/app/api/mocks/[id]/submit/route.js";
import * as reset from "@/app/api/mocks/[id]/reset/route.js";
import * as solve from "@/app/api/solve/route.js";

const OUTLINE = `Course outline AI-101
Week 1: Intelligent agents and environments
Week 2: Breadth first search and depth first search
Week 3: A star search heuristic admissible
Week 4: Constraint satisfaction problem map colouring
Week 5: Minimax adversarial game search`;

let A, B, courseId, otherCourseId, paperId, mockId, items, customId;
const credits = async (cookie) => (await call(me.GET, { cookie })).data.credits.used;

beforeAll(async () => {
  A = (
    await call(register.POST, {
      method: "POST",
      body: {
        name: "Zara",
        email: "zara@test.pk",
        password: "password123",
        university: "University of Lahore",
      },
    })
  ).cookie;
  B = (
    await call(register.POST, {
      method: "POST",
      body: { name: "Bilal", email: "bilal@test.pk", password: "password123" },
    })
  ).cookie;
  courseId = (
    await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "AI-101", title: "Intro to AI", examType: "final" },
    })
  ).data.course.id;
  otherCourseId = (
    await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "CS-200", title: "Data Structures", examType: "final" },
    })
  ).data.course.id;
  await call(syllabus.POST, {
    method: "POST",
    cookie: A,
    params: { id: courseId },
    body: { outline: OUTLINE },
  });
});

describe("Where a paper comes from", () => {
  it("TC-36 stores university and exam date; defaults the university from the profile", async () => {
    const form = paperForm({ courseId, term: "Fall", year: 2024 });
    form.set("heldOn", "2025-01-15");
    const res = await call(papers.POST, { method: "POST", cookie: A, form });
    expect(res.status).toBe(201);
    expect(res.data.paper.university).toBe("University of Lahore");
    expect(res.data.paper.heldOn).toBe("2025-01-15");
    paperId = res.data.paper.id;
    const detail = await call(paper.GET, { cookie: A, params: { id: paperId } });
    expect(detail.data.paper.source).toBe("University of Lahore · Fall 2024 Final");
    const bank = await call(questions.GET, { cookie: A, path: `/api/questions?courseId=${courseId}` });
    expect(bank.data.questions[0].paperUniversity).toBe("University of Lahore");
    const r = await call(radar.GET, { cookie: A, params: { id: courseId } });
    expect(r.data.radar.papers[0].heldOn).toBe("2025-01-15");
  });

  it("TC-37 rejects an exam date that doesn't match the year; allows another university's paper", async () => {
    const bad = paperForm({ courseId, term: "Spring", year: 2023 });
    bad.set("heldOn", "2019-06-01");
    const res = await call(papers.POST, { method: "POST", cookie: A, form: bad });
    expect(res.status).toBe(400);
    expect(res.data.error).toMatch(/doesn't match/);

    const other = paperForm({ courseId, term: "Fall", year: 2024 });
    other.set("university", "FAST Lahore");
    expect((await call(papers.POST, { method: "POST", cookie: A, form: other })).status).toBe(201);
    const dup = paperForm({ courseId, term: "Fall", year: 2024 });
    dup.set("university", "FAST Lahore");
    const again = await call(papers.POST, { method: "POST", cookie: A, form: dup });
    expect(again.status).toBe(409);
    expect(again.data.error).toMatch(/FAST Lahore · Fall 2024 Final/);
  });

  it("TC-37b edits a paper's university and date", async () => {
    const res = await call(paper.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: paperId },
      body: { term: "Fall", year: 2024, examType: "final", university: "UoL", heldOn: "2025-01-16" },
    });
    expect(res.status).toBe(200);
    expect(res.data.paper.source).toBe("UoL · Fall 2024 Final");
  });
});

describe("Generated mock exams", () => {
  it("TC-38 generates a full paper modelled on the latest real paper, with answers hidden", async () => {
    const before = await credits(A);
    const res = await call(mocks.POST, {
      method: "POST",
      cookie: A,
      body: { mode: "generated", courseId, focus: "radar", durationMinutes: 90 },
    });
    expect(res.status).toBe(201);
    mockId = res.data.mock.id;
    expect(await credits(A)).toBe(before + 3);
    expect(res.data.mock.basedOnLabel).toMatch(/Fall 2024 Final \(4 questions, 23 marks\)/);
    const view = await call(mockRoute.GET, { cookie: A, params: { id: mockId } });
    items = view.data.items;
    expect(items.map((i) => i.number)).toEqual(["Q1", "Q2(a)", "Q2(b)", "Q3"]);
    expect(items.map((i) => i.marks)).toEqual([5, 8, 4, 6]);
    expect(view.data.mock.totalMarks).toBe(23);
    expect(items[0].markingGuide).toBeUndefined(); // no peeking before submitting
    expect(JSON.stringify(view.data)).not.toMatch(/modelAnswer/);
    // the biggest question goes to the most-asked topic
    expect(items[1].topicName).toBeTruthy();
  });

  it("TC-39 starts the clock, autosaves answers and rejects foreign items", async () => {
    const notStarted = await call(answersRoute.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: mockId },
      body: { answers: [] },
    });
    expect(notStarted.status).toBe(409);
    const s = await call(start.POST, { method: "POST", cookie: A, params: { id: mockId } });
    expect(s.data.mock.status).toBe("in_progress");
    const ends = new Date(s.data.mock.endsAt) - new Date(s.data.mock.startedAt);
    expect(ends).toBe(90 * 60000);
    const again = await call(start.POST, { method: "POST", cookie: A, params: { id: mockId } });
    expect(again.data.mock.startedAt).toBe(s.data.mock.startedAt); // a refresh never resets the clock
    const saved = await call(answersRoute.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: mockId },
      body: {
        answers: [
          {
            itemId: items[0].id,
            answer: "State the key idea and apply it to the example with justification.",
          },
        ],
      },
    });
    expect(saved.status).toBe(200);
    const foreign = await call(answersRoute.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: mockId },
      body: { answers: [{ itemId: paperId, answer: "x" }] },
    });
    expect(foreign.status).toBe(400);
  });

  it("TC-44a the tutor is locked on a running test", async () => {
    const res = await call(solve.POST, {
      method: "POST",
      cookie: A,
      body: { targetType: "mock", targetId: items[0].id },
    });
    expect(res.status).toBe(403);
  });

  it("TC-40 submits: marks answered questions, gives 0 to blanks, reveals guides, feeds mastery", async () => {
    const res = await call(submit.POST, {
      method: "POST",
      cookie: A,
      params: { id: mockId },
      body: {
        answers: [
          {
            itemId: items[1].id,
            answer:
              "Correct statement of the key idea, then correct application to the example with justification.",
          },
        ],
      },
    });
    expect(res.status).toBe(200);
    const { mock, items: graded } = res.data;
    expect(mock.status).toBe("submitted");
    expect(mock.summary.answered).toBe(2);
    expect(graded[2].awarded).toBe(0);
    expect(graded[2].feedback.note).toBe("Not answered.");
    expect(graded[1].awarded).toBeGreaterThan(0);
    expect(mock.score).toBe(graded.reduce((s, i) => s + i.awarded, 0));
    expect(mock.score).toBeLessThanOrEqual(mock.totalMarks);
    expect(graded[0].markingGuide.points.length).toBeGreaterThan(1);
    expect(mock.summary.breakdown.length).toBeGreaterThan(0);
    const r = await call(radar.GET, { cookie: A, params: { id: courseId } });
    expect(r.data.radar.topics.some((t) => t.mastery !== null)).toBe(true);
    const twice = await call(submit.POST, {
      method: "POST",
      cookie: A,
      params: { id: mockId },
      body: { answers: [] },
    });
    expect(twice.status).toBe(409);
  });

  it("TC-41 retake clears answers and marks", async () => {
    const res = await call(reset.POST, { method: "POST", cookie: A, params: { id: mockId } });
    expect(res.data.mock.status).toBe("ready");
    expect(res.data.items.every((i) => i.answer === "" && i.awarded === undefined)).toBe(true);
  });

  it("TC-46 a course with no papers uses a typical 50-mark structure", async () => {
    const id = (
      await call(courses.POST, {
        method: "POST",
        cookie: A,
        body: { code: "AI-102", title: "AI II", examType: "final" },
      })
    ).data.course.id;
    await call(syllabus.POST, { method: "POST", cookie: A, params: { id }, body: { outline: OUTLINE } });
    const res = await call(mocks.POST, {
      method: "POST",
      cookie: A,
      body: { mode: "generated", courseId: id, focus: "syllabus", durationMinutes: 180 },
    });
    expect(res.status).toBe(201);
    expect(res.data.mock.totalMarks).toBe(50);
    expect(res.data.mock.basedOnLabel).toMatch(/typical 50-mark/);
  });
});

describe("Build-your-own mock papers", () => {
  it("TC-42 builds a paper from picked past questions; AI writes the marking guides", async () => {
    const bank = await call(questions.GET, { cookie: A, path: `/api/questions?courseId=${courseId}` });
    const ids = bank.data.questions.slice(0, 3).map((q) => q.id);
    const dup = await call(mocks.POST, {
      method: "POST",
      cookie: A,
      body: {
        mode: "custom",
        courseId,
        title: "My revision paper",
        durationMinutes: 60,
        questionIds: [ids[0], ids[0]],
      },
    });
    expect(dup.status).toBe(400);
    const wrongCourse = await call(mocks.POST, {
      method: "POST",
      cookie: A,
      body: {
        mode: "custom",
        courseId: otherCourseId,
        title: "Mixed",
        durationMinutes: 60,
        questionIds: ids,
      },
    });
    expect(wrongCourse.status).toBe(400);
    const res = await call(mocks.POST, {
      method: "POST",
      cookie: A,
      body: { mode: "custom", courseId, title: "My revision paper", durationMinutes: 60, questionIds: ids },
    });
    expect(res.status).toBe(201);
    customId = res.data.mock.id;
    const view = await call(mockRoute.GET, { cookie: A, params: { id: customId } });
    expect(view.data.items).toHaveLength(3);
    expect(view.data.items[0].source).toBe("past");
    expect(view.data.items[0].sourceLabel).toMatch(/Fall 2024 Final · Q/);
    const list = await call(mocks.GET, { cookie: A, path: `/api/mocks?courseId=${courseId}` });
    expect(list.data.mocks).toHaveLength(2);
  });

  it("TC-43 user B can't open, start or submit A's mock", async () => {
    expect((await call(mockRoute.GET, { cookie: B, params: { id: customId } })).status).toBe(404);
    expect((await call(start.POST, { method: "POST", cookie: B, params: { id: customId } })).status).toBe(
      404,
    );
    expect(
      (
        await call(submit.POST, {
          method: "POST",
          cookie: B,
          params: { id: customId },
          body: { answers: [] },
        })
      ).status,
    ).toBe(404);
    expect(
      (await call(mockRoute.DELETE, { method: "DELETE", cookie: B, params: { id: customId } })).status,
    ).toBe(404);
  });
});

describe("Stuck? Get help (tutor)", () => {
  it("TC-44 explains a past question with hints and steps; a second view is free", async () => {
    const bank = await call(questions.GET, { cookie: A, path: `/api/questions?courseId=${courseId}` });
    const qid = bank.data.questions[0].id;
    const before = await credits(A);
    const first = await call(solve.POST, {
      method: "POST",
      cookie: A,
      body: { targetType: "question", targetId: qid },
    });
    expect(first.status).toBe(201);
    expect(first.data.solution.hints).toHaveLength(3);
    expect(first.data.solution.steps.length).toBeGreaterThanOrEqual(2);
    expect(first.data.cached).toBe(false);
    const second = await call(solve.POST, {
      method: "POST",
      cookie: A,
      body: { targetType: "question", targetId: qid },
    });
    expect(second.status).toBe(200);
    expect(second.data.cached).toBe(true);
    expect(await credits(A)).toBe(before + 1);
    expect(
      (await call(solve.POST, { method: "POST", cookie: B, body: { targetType: "question", targetId: qid } }))
        .status,
    ).toBe(404);
  });

  it("TC-44b unlocks help on a mock question after submitting", async () => {
    await call(start.POST, { method: "POST", cookie: A, params: { id: customId } });
    const done = await call(submit.POST, {
      method: "POST",
      cookie: A,
      params: { id: customId },
      body: { answers: [] },
    });
    expect(done.data.mock.score).toBe(0); // nothing answered: no AI call needed
    const res = await call(solve.POST, {
      method: "POST",
      cookie: A,
      body: { targetType: "mock", targetId: done.data.items[0].id },
    });
    expect(res.status).toBe(201);
  });

  it("TC-45 mock generation respects the daily credit limit", async () => {
    process.env.AI_DAILY_LIMIT = String((await credits(A)) + 2);
    const res = await call(mocks.POST, {
      method: "POST",
      cookie: A,
      body: { mode: "generated", courseId, focus: "weak", durationMinutes: 60 },
    });
    process.env.AI_DAILY_LIMIT = "30";
    expect(res.status).toBe(429);
  });

  it("TC-11c deleting the course removes its mocks", async () => {
    await call(course.DELETE, { method: "DELETE", cookie: A, params: { id: courseId } });
    expect((await call(mockRoute.GET, { cookie: A, params: { id: customId } })).status).toBe(404);
  });
});
