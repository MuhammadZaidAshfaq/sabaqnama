import { describe, it, expect, beforeAll } from "vitest";
import { call, paperForm, PNG } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as me from "@/app/api/auth/me/route.js";
import * as courses from "@/app/api/courses/route.js";
import * as course from "@/app/api/courses/[id]/route.js";
import * as syllabus from "@/app/api/courses/[id]/syllabus/route.js";
import * as papers from "@/app/api/papers/route.js";
import * as practice from "@/app/api/practice/route.js";
import * as practiceItem from "@/app/api/practice/[id]/route.js";
import * as attempts from "@/app/api/practice/[id]/attempts/route.js";
import * as readAnswer from "@/app/api/practice/[id]/read-answer/route.js";
import * as stats from "@/app/api/stats/route.js";
import * as questions from "@/app/api/questions/route.js";
import * as solve from "@/app/api/solve/route.js";
import * as wrapped from "@/app/api/courses/[id]/wrapped/route.js";
import * as challenges from "@/app/api/challenges/route.js";
import * as challenge from "@/app/api/challenges/[code]/route.js";
import * as entries from "@/app/api/challenges/[code]/entries/route.js";

const OUTLINE = `Course outline AI-101
Week 1: Intelligent agents and environments
Week 2: Breadth first search and depth first search
Week 3: A star search heuristic admissible
Week 4: Constraint satisfaction problem map colouring`;

const ANSWER = "Breadth-first search expands the shallowest node first using a queue, so it is complete.";
let A, B, courseId, practiceIds;
const credits = async (cookie) => (await call(me.GET, { cookie })).data.credits.used;
const photoForm = (bytes) => {
  const form = new FormData();
  form.append("photo", new File([bytes], "answer.png", { type: "image/png" }));
  return form;
};

beforeAll(async () => {
  A = (
    await call(register.POST, {
      method: "POST",
      body: { name: "Hira Khan", email: "hira@test.pk", password: "password123" },
    })
  ).cookie;
  B = (
    await call(register.POST, {
      method: "POST",
      body: { name: "Usman Tariq", email: "usman@test.pk", password: "password123" },
    })
  ).cookie;
  courseId = (
    await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "AI-101", title: "Intro to AI", examType: "final" },
    })
  ).data.course.id;
  await call(syllabus.POST, {
    method: "POST",
    cookie: A,
    params: { id: courseId },
    body: { outline: OUTLINE },
  });
  await call(papers.POST, { method: "POST", cookie: A, form: paperForm({ courseId }) });
  const { topics } = (await call(course.GET, { cookie: A, params: { id: courseId } })).data;
  practiceIds = [];
  for (const t of topics.slice(0, 3)) {
    const res = await call(practice.POST, { method: "POST", cookie: A, body: { courseId, topicId: t.id } });
    expect(res.status).toBe(201);
    practiceIds.push(res.data.item.id);
  }
});

describe("Handwritten answers", () => {
  it("TC-64 copies a photographed answer into text, costing 1 credit; the photo is not kept", async () => {
    const before = await credits(A);
    const res = await call(readAnswer.POST, {
      method: "POST",
      cookie: A,
      params: { id: practiceIds[0] },
      form: photoForm(PNG),
    });
    expect(res.status).toBe(200);
    expect(res.data.text).toMatch(/admissible/);
    expect(await credits(A)).toBe(before + 1);
  });

  it("TC-65 rejects a non-image, an unreadable photo and another student's question", async () => {
    const pdf = await call(readAnswer.POST, {
      method: "POST",
      cookie: A,
      params: { id: practiceIds[0] },
      form: photoForm(Buffer.from("%PDF-1.4 fake")),
    });
    expect(pdf.status).toBe(415);
    const blurred = await call(readAnswer.POST, {
      method: "POST",
      cookie: A,
      params: { id: practiceIds[0] },
      form: photoForm(Buffer.concat([PNG, Buffer.from("NOT_AN_ANSWER")])),
    });
    expect(blurred.status).toBe(422);
    const other = await call(readAnswer.POST, {
      method: "POST",
      cookie: B,
      params: { id: practiceIds[0] },
      form: photoForm(PNG),
    });
    expect(other.status).toBe(404);
  });
});

describe("Spaced repetition", () => {
  it("TC-66 a marked answer without full marks comes back for review tomorrow", async () => {
    const res = await call(attempts.POST, {
      method: "POST",
      cookie: A,
      params: { id: practiceIds[0] },
      body: { answer: ANSWER },
    });
    expect(res.status).toBe(201);
    expect(res.data.attempt.score).toBeLessThan(res.data.attempt.totalMarks);
    expect(res.data.review).toMatchObject({ step: 0 });
    const item = await call(practiceItem.GET, { cookie: A, params: { id: practiceIds[0] } });
    expect(item.data.review.dueOn).toBe(res.data.review.dueOn);
    const dash = await call(stats.GET, { cookie: A });
    expect(dash.data.reviews).toEqual({ dueCount: 0, due: [] }); // due tomorrow, not today
  });
});

describe("Streaming tutor", () => {
  it("TC-67 streams the help as JSON lines and saves it, so opening it again is free", async () => {
    const res = await call(solve.POST, {
      method: "POST",
      cookie: A,
      body: { targetType: "practice", targetId: practiceIds[1] },
      headers: { accept: "application/x-ndjson" },
    });
    expect(res.status).toBe(200);
    const lines = res.data
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(lines[0].type).toBe("partial");
    expect(lines.at(-1).type).toBe("done");
    expect(lines.at(-1).solution.hints).toHaveLength(3);
    const before = await credits(A);
    const again = await call(solve.POST, {
      method: "POST",
      cookie: A,
      body: { targetType: "practice", targetId: practiceIds[1] },
    });
    expect(again.data.cached).toBe(true);
    expect(await credits(A)).toBe(before);
  });
});

describe("Exam Wrapped", () => {
  it("TC-68 sums up the course from the student's own rows; other students get 404", async () => {
    const res = await call(wrapped.GET, { cookie: A, params: { id: courseId } });
    expect(res.status).toBe(200);
    expect(res.data.wrapped).toMatchObject({ papers: 1, questions: 4, answers: 1, studyDays: 1 });
    expect((await call(wrapped.GET, { cookie: B, params: { id: courseId } })).status).toBe(404);
  });
});

describe("Challenge a friend", () => {
  let code;
  it("TC-69 creates a challenge from three of your own practice questions", async () => {
    const res = await call(challenges.POST, { method: "POST", cookie: A, body: { courseId, practiceIds } });
    expect(res.status).toBe(201);
    code = res.data.code;
    expect(code).toMatch(/^[a-z2-9]{8}$/);
    const stolen = await call(challenges.POST, {
      method: "POST",
      cookie: B,
      body: { courseId, practiceIds },
    });
    expect(stolen.status).toBe(404);
  });

  it("TC-70 a friend sees the questions but not the marking guides until they answer", async () => {
    const res = await call(challenge.GET, { cookie: B, params: { code } });
    expect(res.status).toBe(200);
    expect(res.data.challenge.ownerName).toBe("Hira K.");
    expect(res.data.challenge.questions).toHaveLength(3);
    expect(res.data.challenge.questions[0].markingGuide).toBeUndefined();
    expect(res.data.leaderboard).toEqual([]);
  });

  it("TC-71 answering marks all three for 3 credits, once; the scoreboard shows names and scores only", async () => {
    const before = await credits(B);
    const res = await call(entries.POST, {
      method: "POST",
      cookie: B,
      params: { code },
      body: { answers: [ANSWER, ANSWER, ""] },
    });
    expect(res.status).toBe(201);
    expect(res.data.entry.results).toHaveLength(3);
    expect(res.data.entry.results[2].score).toBe(0);
    expect(await credits(B)).toBe(before + 3);
    expect(res.data.leaderboard).toEqual([
      { name: "Usman T.", score: res.data.entry.score, total: res.data.entry.total, isMe: true },
    ]);
    const after = await call(challenge.GET, { cookie: B, params: { code } });
    expect(after.data.challenge.questions[0].markingGuide.points.length).toBeGreaterThan(0);
    const twice = await call(entries.POST, {
      method: "POST",
      cookie: B,
      params: { code },
      body: { answers: [ANSWER, ANSWER, ANSWER] },
    });
    expect(twice.status).toBe(409);
  });

  it("TC-72 a made-up code is not found", async () => {
    expect((await call(challenge.GET, { cookie: B, params: { code: "zzzzzzzz" } })).status).toBe(404);
    expect((await call(challenge.GET, { cookie: B, params: { code: "../etc" } })).status).toBe(404);
  });
});

describe("List counts", () => {
  it("TC-73 paper and practice lists count their own questions and attempts (subqueries name the outer table)", async () => {
    const list = await call(papers.GET, { cookie: A, path: `/api/papers?courseId=${courseId}` });
    expect(list.data.papers[0].questionCount).toBe(4);
    const items = await call(practice.GET, { cookie: A, path: `/api/practice?courseId=${courseId}` });
    const answered = items.data.items.find((i) => i.id === practiceIds[0]);
    expect(answered.attemptCount).toBe(1);
    expect(answered.bestScore).toBeGreaterThanOrEqual(0);
    const all = await call(courses.GET, { cookie: A });
    expect(all.data.courses[0]).toMatchObject({ paperCount: 1, questionCount: 4 });
  });
});

describe("Question bank includes AI practice questions", () => {
  it("TC-74 a course with no scanned papers still lists its practice questions", async () => {
    const fresh = (
      await call(courses.POST, {
        method: "POST",
        cookie: A,
        body: { code: "PHY-12", title: "Physics", examType: "final" },
      })
    ).data.course.id;
    await call(syllabus.POST, {
      method: "POST",
      cookie: A,
      params: { id: fresh },
      body: { outline: OUTLINE },
    });
    const { topics } = (await call(course.GET, { cookie: A, params: { id: fresh } })).data;
    const made = await call(practice.POST, {
      method: "POST",
      cookie: A,
      body: { courseId: fresh, topicId: topics[0].id },
    });
    expect(made.status).toBe(201);

    const bank = await call(questions.GET, { cookie: A, path: `/api/questions?courseId=${fresh}` });
    expect(bank.status).toBe(200);
    expect(bank.data.total).toBe(1);
    expect(bank.data.questions[0]).toMatchObject({
      kind: "practice",
      id: made.data.item.id,
      courseId: fresh,
      topicId: topics[0].id,
      topicName: topics[0].name,
      courseCode: "PHY-12",
    });
    expect(bank.data.questions[0].text.length).toBeGreaterThan(10);
    expect(bank.data.counts).toEqual({ papers: 0, practice: 1 });
    // Another student sees none of it.
    const other = await call(questions.GET, { cookie: B, path: `/api/questions?courseId=${fresh}` });
    expect(other.data.total).toBe(0);
  });

  it("TC-75 the source filter splits past-paper and practice questions, and both mix in one list", async () => {
    const all = await call(questions.GET, { cookie: A, path: `/api/questions?courseId=${courseId}` });
    const { papers: nPapers, practice: nPractice } = all.data.counts;
    expect(nPapers).toBeGreaterThan(0);
    expect(nPractice).toBe(3);
    expect(all.data.total).toBe(nPapers + nPractice);
    expect(new Set(all.data.questions.map((q) => q.kind))).toEqual(new Set(["paper", "practice"]));

    const onlyPractice = await call(questions.GET, {
      cookie: A,
      path: `/api/questions?courseId=${courseId}&source=practice`,
    });
    expect(onlyPractice.data.total).toBe(3);
    expect(onlyPractice.data.questions.every((q) => q.kind === "practice" && q.paperId === null)).toBe(true);

    const onlyPapers = await call(questions.GET, {
      cookie: A,
      path: `/api/questions?courseId=${courseId}&source=papers`,
    });
    expect(onlyPapers.data.total).toBe(nPapers);
    expect(onlyPapers.data.questions.every((q) => q.kind === "paper" && q.paperId)).toBe(true);

    const bad = await call(questions.GET, { cookie: A, path: `/api/questions?source=nope` });
    expect(bad.status).toBe(400);
  });
});
