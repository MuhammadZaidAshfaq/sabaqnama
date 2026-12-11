import { describe, it, expect, beforeAll } from "vitest";
import { call, paperForm, PNG } from "./helpers.js";
import * as register from "@/app/api/auth/register/route.js";
import * as courses from "@/app/api/courses/route.js";
import * as course from "@/app/api/courses/[id]/route.js";
import * as topicsRoute from "@/app/api/courses/[id]/topics/route.js";
import * as syllabus from "@/app/api/courses/[id]/syllabus/route.js";
import * as syllabusDraft from "@/app/api/courses/[id]/syllabus/draft/route.js";
import * as retag from "@/app/api/courses/[id]/retag/route.js";
import * as radar from "@/app/api/courses/[id]/radar/route.js";
import * as topic from "@/app/api/topics/[id]/route.js";
import * as papers from "@/app/api/papers/route.js";
import * as paper from "@/app/api/papers/[id]/route.js";
import * as retry from "@/app/api/papers/[id]/retry/route.js";
import * as file from "@/app/api/papers/[id]/file/route.js";
import * as questions from "@/app/api/questions/route.js";
import * as question from "@/app/api/questions/[id]/route.js";
import * as practice from "@/app/api/practice/route.js";
import * as practiceItem from "@/app/api/practice/[id]/route.js";
import * as attempts from "@/app/api/practice/[id]/attempts/route.js";
import * as stats from "@/app/api/stats/route.js";
import * as sample from "@/app/api/sample/route.js";
import * as me from "@/app/api/auth/me/route.js";

const OUTLINE = `Course outline - AI-101
Week 1: Intelligent agents and environments
Week 2-3: Breadth first search, depth first search
Week 4: A star search heuristic admissible
Week 5: Constraint satisfaction problem map colouring
Grading: Mids 30%, Finals 50%`;

async function newUser(email) {
  const res = await call(register.POST, {
    method: "POST",
    body: { name: "Test User", email, password: "password123" },
  });
  return res.cookie;
}

let A, B, courseId, otherCourseId, paperId, questionIds, practiceId;

beforeAll(async () => {
  A = await newUser("a@test.pk");
  B = await newUser("b@test.pk");
});

describe("Courses (CRUD + authorization)", () => {
  it("TC-11 creates, lists, reads, updates a course", async () => {
    const created = await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "ai-101", title: "Intro to AI", examType: "final", examDate: "2027-01-20" },
    });
    expect(created.status).toBe(201);
    expect(created.data.course.code).toBe("AI-101");
    courseId = created.data.course.id;

    const list = await call(courses.GET, { cookie: A });
    expect(list.data.courses).toHaveLength(1);

    const upd = await call(course.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: courseId },
      body: { code: "AI-101", title: "Introduction to AI", examType: "mid", examDate: "" },
    });
    expect(upd.status).toBe(200);
    expect(upd.data.course.examDate).toBeNull();
  });

  it("TC-12 rejects invalid course data", async () => {
    const res = await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "<script>", title: "x", examType: "final" },
    });
    expect(res.status).toBe(400);
  });

  it("TC-13 user B cannot read, change or delete user A's course", async () => {
    expect((await call(course.GET, { cookie: B, params: { id: courseId } })).status).toBe(404);
    expect(
      (
        await call(course.PATCH, {
          method: "PATCH",
          cookie: B,
          params: { id: courseId },
          body: { code: "X1", title: "Hacked", examType: "final" },
        })
      ).status,
    ).toBe(404);
    expect(
      (await call(course.DELETE, { method: "DELETE", cookie: B, params: { id: courseId } })).status,
    ).toBe(404);
    expect((await call(courses.GET, { cookie: B })).data.courses).toHaveLength(0);
  });

  it("TC-14 a malformed id is a 404, not a crash", async () => {
    expect((await call(course.GET, { cookie: A, params: { id: "1 OR 1=1" } })).status).toBe(404);
  });
});

describe("Syllabus → topics (AI step 1)", () => {
  it("TC-17 refuses paper uploads before the syllabus exists", async () => {
    const res = await call(papers.POST, { method: "POST", cookie: A, form: paperForm({ courseId }) });
    expect(res.status).toBe(400);
    expect(res.data.error).toMatch(/syllabus topics/);
  });

  it("TC-15 extracts topics from an outline and validates input", async () => {
    const short = await call(syllabus.POST, {
      method: "POST",
      cookie: A,
      params: { id: courseId },
      body: { outline: "too short" },
    });
    expect(short.status).toBe(400);
    const res = await call(syllabus.POST, {
      method: "POST",
      cookie: A,
      params: { id: courseId },
      body: { outline: OUTLINE },
    });
    expect(res.status).toBe(201);
    expect(res.data.added).toBeGreaterThanOrEqual(4);
  });

  it("TC-15b drafts a syllabus from the course itself when there's no outline to paste", async () => {
    // A separate course, so this doesn't disturb the topics `courseId` needs for later tests.
    const made = await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "PHY-9", title: "Physics · Class 9", examType: "final" },
    });
    const res = await call(syllabusDraft.POST, {
      method: "POST",
      cookie: A,
      params: { id: made.data.course.id },
      body: { mode: "replace" },
    });
    expect(res.status).toBe(201);
    expect(res.data.added).toBeGreaterThan(0);
  });

  it("TC-16 adds, renames and deletes topics; blocks duplicates", async () => {
    const add = await call(topicsRoute.POST, {
      method: "POST",
      cookie: A,
      params: { id: courseId },
      body: { name: "Bayes nets" },
    });
    expect(add.status).toBe(201);
    const dup = await call(topicsRoute.POST, {
      method: "POST",
      cookie: A,
      params: { id: courseId },
      body: { name: "bayes NETS" },
    });
    expect(dup.status).toBe(409);
    const ren = await call(topic.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: add.data.topic.id },
      body: { name: "Bayesian networks" },
    });
    expect(ren.data.topic.name).toBe("Bayesian networks");
    expect(
      (
        await call(topic.PATCH, {
          method: "PATCH",
          cookie: B,
          params: { id: add.data.topic.id },
          body: { name: "x y" },
        })
      ).status,
    ).toBe(404);
    expect(
      (await call(topic.DELETE, { method: "DELETE", cookie: A, params: { id: add.data.topic.id } })).status,
    ).toBe(200);
  });
});

describe("Paper scan pipeline (core AI workflow)", () => {
  it("TC-18 scans a paper: stores files, extracts and tags questions", async () => {
    const res = await call(papers.POST, { method: "POST", cookie: A, form: paperForm({ courseId }) });
    expect(res.status).toBe(201);
    expect(res.data.questionCount).toBe(4);
    expect(res.data.paper.status).toBe("ready");
    expect(res.data.paper.totalMarks).toBe(23);
    paperId = res.data.paper.id;

    const detail = await call(paper.GET, { cookie: A, params: { id: paperId } });
    expect(detail.data.questions).toHaveLength(4);
    questionIds = detail.data.questions.map((q) => q.id);
    const tagged = detail.data.questions.filter((q) => q.topicId);
    expect(tagged.length).toBe(4); // the keyword stand-in tags every question
    expect(JSON.stringify(detail.data)).not.toContain("local:"); // storage keys stay server-side
  });

  it("TC-19 rejects a non-image file pretending to be a PNG — before any AI call", async () => {
    const before = (await call(me.GET, { cookie: A })).data.credits.used;
    const fake = new File([Buffer.from("hello, I am text")], "photo.png", { type: "image/png" });
    const res = await call(papers.POST, {
      method: "POST",
      cookie: A,
      form: paperForm({ courseId, year: 2023, files: [fake] }),
    });
    expect(res.status).toBe(415);
    expect((await call(me.GET, { cookie: A })).data.credits.used).toBe(before);
  });

  it("TC-20 rejects uploads over 4 MB", async () => {
    const big = new File([Buffer.concat([PNG, Buffer.alloc(4.2 * 1024 * 1024)])], "big.png", {
      type: "image/png",
    });
    const res = await call(papers.POST, {
      method: "POST",
      cookie: A,
      form: paperForm({ courseId, year: 2023, files: [big] }),
    });
    expect(res.status).toBe(413);
  });

  it("TC-21 explains when the photo is not an exam paper, and keeps nothing", async () => {
    const notPaper = new File([Buffer.concat([PNG, Buffer.from("NOT_A_PAPER")])], "selfie.png", {
      type: "image/png",
    });
    const res = await call(papers.POST, {
      method: "POST",
      cookie: A,
      form: paperForm({ courseId, year: 2022, files: [notPaper] }),
    });
    expect(res.status).toBe(422);
    expect(res.data.error).toMatch(/doesn't look like an exam paper/);
    const list = await call(papers.GET, { cookie: A, path: `/api/papers?courseId=${courseId}` });
    expect(list.data.papers).toHaveLength(1);
  });

  it("TC-22 blocks the same term/year/exam twice", async () => {
    const res = await call(papers.POST, { method: "POST", cookie: A, form: paperForm({ courseId }) });
    expect(res.status).toBe(409);
  });

  it("TC-23 user B cannot see A's paper, its pages or its questions", async () => {
    expect((await call(paper.GET, { cookie: B, params: { id: paperId } })).status).toBe(404);
    expect(
      (await call(file.GET, { cookie: B, params: { id: paperId }, path: "/api/papers/x/file?i=0" })).status,
    ).toBe(404);
    const q = await call(questions.GET, { cookie: B, path: `/api/questions?courseId=${courseId}` });
    expect(q.data.total).toBe(0);
    expect(
      (
        await call(question.PATCH, {
          method: "PATCH",
          cookie: B,
          params: { id: questionIds[0] },
          body: { marks: 1 },
        })
      ).status,
    ).toBe(404);
  });

  it("TC-24 serves the uploaded page back to its owner", async () => {
    const res = await call(file.GET, { cookie: A, params: { id: paperId }, path: "/api/papers/x/file?i=0" });
    expect(res.status).toBe(200);
    const missing = await call(file.GET, {
      cookie: A,
      params: { id: paperId },
      path: "/api/papers/x/file?i=7",
    });
    expect(missing.status).toBe(404);
  });

  it("TC-29 an AI outage fails gracefully and the paper can be retried", async () => {
    process.env.AI_PROVIDER = "google"; // no key configured → the AI layer refuses
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const res = await call(papers.POST, {
      method: "POST",
      cookie: A,
      form: paperForm({ courseId, year: 2023, term: "Spring" }),
    });
    process.env.AI_PROVIDER = "mock";
    expect(res.status).toBe(502);
    expect(res.data.error).toMatch(/not configured/);
    const failed = await call(paper.GET, { cookie: A, params: { id: res.data.paperId } });
    expect(failed.data.paper.status).toBe("failed");

    const again = await call(retry.POST, { method: "POST", cookie: A, params: { id: res.data.paperId } });
    expect(again.status).toBe(200);
    expect(again.data.questionCount).toBe(4);
    const notFailed = await call(retry.POST, { method: "POST", cookie: A, params: { id: paperId } });
    expect(notFailed.status).toBe(400);
  });
});

describe("Question bank, corrections and Exam Radar", () => {
  it("TC-25 searches, filters and paginates the question bank", async () => {
    const all = await call(questions.GET, { cookie: A, path: `/api/questions?courseId=${courseId}` });
    expect(all.data.total).toBe(8);
    const search = await call(questions.GET, {
      cookie: A,
      path: `/api/questions?courseId=${courseId}&q=heuristic`,
    });
    expect(search.data.total).toBe(4);
    expect(search.data.questions.every((q) => /heuristic/i.test(q.text))).toBe(true);
    const typed = await call(questions.GET, { cookie: A, path: `/api/questions?type=design` });
    expect(typed.data.total).toBe(2);
    const page2 = await call(questions.GET, { cookie: A, path: `/api/questions?page=2` });
    expect(page2.data.questions).toHaveLength(0);
    expect(page2.data.pageCount).toBe(1);
    const bad = await call(questions.GET, { cookie: A, path: `/api/questions?page=-1` });
    expect(bad.status).toBe(400);
    const wild = await call(questions.GET, { cookie: A, path: `/api/questions?q=%25` });
    expect(wild.data.total).toBe(0); // "%" is searched literally, not as a wildcard
  });

  it("TC-26 correcting a topic marks the question reviewed (feeds accuracy)", async () => {
    const { data } = await call(course.GET, { cookie: A, params: { id: courseId } });
    const target = data.topics[data.topics.length - 1];
    const res = await call(question.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: questionIds[0] },
      body: { topicId: target.id },
    });
    expect(res.status).toBe(200);
    expect(res.data.question.reviewed).toBe(true);

    const other = await call(courses.POST, {
      method: "POST",
      cookie: A,
      body: { code: "CS-200", title: "Data Structures", examType: "final" },
    });
    otherCourseId = other.data.course.id;
    const foreign = await call(topicsRoute.POST, {
      method: "POST",
      cookie: A,
      params: { id: otherCourseId },
      body: { name: "Heaps" },
    });
    const cross = await call(question.PATCH, {
      method: "PATCH",
      cookie: A,
      params: { id: questionIds[1] },
      body: { topicId: foreign.data.topic.id },
    });
    expect(cross.status).toBe(400);

    const s = await call(stats.GET, { cookie: A });
    expect(s.data.accuracy.reviewed).toBe(1);
  });

  it("TC-27 computes the Exam Radar from stored papers", async () => {
    const res = await call(radar.GET, { cookie: A, params: { id: courseId } });
    expect(res.status).toBe(200);
    expect(res.data.radar.summary.paperCount).toBe(2);
    const row = res.data.radar.topics.find((t) => t.appearances > 0);
    expect(row.likelihood).toBeGreaterThan(0);
    expect(row.likelihood).toBeLessThanOrEqual(1);
    expect(res.data.radar.studyNext.length).toBeGreaterThan(0);
  });

  it("TC-35 re-tags unreviewed questions after the syllabus changes", async () => {
    const res = await call(retag.POST, { method: "POST", cookie: A, params: { id: courseId } });
    expect(res.status).toBe(200);
    expect(res.data.updated).toBe(7); // 8 questions, 1 reviewed by the student is left alone
  });
});

describe("Practice generation and grading (AI steps 3–4)", () => {
  it("TC-30 generates a practice question whose marking guide adds up", async () => {
    const { data } = await call(course.GET, { cookie: A, params: { id: courseId } });
    const astar = data.topics.find((t) => /star/i.test(t.name)) ?? data.topics[0];
    const res = await call(practice.POST, {
      method: "POST",
      cookie: A,
      body: { courseId, topicId: astar.id },
    });
    expect(res.status).toBe(201);
    const { item } = res.data;
    const sum = item.markingGuide.points.reduce((s, p) => s + p.marks, 0);
    expect(sum).toBe(item.totalMarks);
    practiceId = item.id;

    const crossTopic = await call(practice.POST, {
      method: "POST",
      cookie: A,
      body: { courseId: otherCourseId, topicId: astar.id },
    });
    expect(crossTopic.status).toBe(400);
  });

  it("TC-31 grades an answer; score is computed and clamped server-side", async () => {
    const tooShort = await call(attempts.POST, {
      method: "POST",
      cookie: A,
      params: { id: practiceId },
      body: { answer: "idk" },
    });
    expect(tooShort.status).toBe(400);
    const res = await call(attempts.POST, {
      method: "POST",
      cookie: A,
      params: { id: practiceId },
      body: {
        answer:
          "The key definition: A* expands the node with lowest f = g + h. Applies step by step to the robot scenario with justification of each choice.",
      },
    });
    expect(res.status).toBe(201);
    const { attempt } = res.data;
    expect(attempt.score).toBeGreaterThan(0);
    expect(attempt.score).toBeLessThanOrEqual(attempt.totalMarks);
    expect(attempt.feedback.points.reduce((s, p) => s + p.awarded, 0)).toBe(attempt.score);
    const detail = await call(practiceItem.GET, { cookie: A, params: { id: practiceId } });
    expect(detail.data.attempts).toHaveLength(1);
  });

  it("TC-32 user B cannot open or answer A's practice question", async () => {
    expect((await call(practiceItem.GET, { cookie: B, params: { id: practiceId } })).status).toBe(404);
    expect(
      (
        await call(attempts.POST, {
          method: "POST",
          cookie: B,
          params: { id: practiceId },
          body: { answer: "x".repeat(30) },
        })
      ).status,
    ).toBe(404);
  });
});

describe("Limits, sample data and dashboard", () => {
  it("TC-28 enforces the daily AI credit limit with a clear message", async () => {
    process.env.AI_DAILY_LIMIT = "3";
    const res = await call(practice.GET, { cookie: A, path: `/api/practice?courseId=${courseId}` });
    expect(res.status).toBe(200);
    const { data } = await call(course.GET, { cookie: A, params: { id: courseId } });
    const blocked = await call(practice.POST, {
      method: "POST",
      cookie: A,
      body: { courseId, topicId: data.topics[0].id },
    });
    process.env.AI_DAILY_LIMIT = "30";
    expect(blocked.status).toBe(429);
    expect(blocked.data.error).toMatch(/reset at midnight/);
  });

  it("TC-33 loads the labelled sample course once; dashboard reflects it", async () => {
    const first = await call(sample.POST, { method: "POST", cookie: B });
    expect(first.status).toBe(201);
    const second = await call(sample.POST, { method: "POST", cookie: B });
    expect(second.status).toBe(200);
    expect(second.data.courseId).toBe(first.data.courseId);
    const s = await call(stats.GET, { cookie: B });
    expect(s.data.totals.papers).toBe(5);
    expect(s.data.totals.questions).toBe(30);
    expect(s.data.accuracy.reviewed).toBe(0); // sample data never counts as AI accuracy
    // A* is the most-asked topic, but the sample student already scores ~72% on it,
    // so the Radar sends them to Adversarial Search first.
    expect(s.data.courses[0].studyNext[0].name).toBe("Adversarial Search");
  });

  it("TC-11b deleting a course removes its papers and questions", async () => {
    expect(
      (await call(course.DELETE, { method: "DELETE", cookie: A, params: { id: courseId } })).status,
    ).toBe(200);
    const q = await call(questions.GET, { cookie: A });
    expect(q.data.total).toBe(0);
  });
});
