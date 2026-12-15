import "server-only";
import { and, eq, desc, lte, asc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { creditsUsedToday, dailyLimit } from "@/lib/limits";
import { computeRadar } from "@/lib/radar";
import { buildStudyPlan } from "@/lib/plan";
import { pkDate } from "@/lib/review";

const DAY = 24 * 60 * 60 * 1000;

/** Everything the dashboard needs, computed in one go (used by the API and the dashboard page). */
export async function getDashboardStats(user) {
  const db = await getDb();
  const mine = (t) => eq(t.userId, user.id);

  const today = pkDate();
  const [courses, topics, papers, questions, attempts, creditsUsed, dueReviews] = await Promise.all([
    db.select().from(schema.courses).where(mine(schema.courses)).orderBy(desc(schema.courses.createdAt)),
    db.select().from(schema.topics).where(mine(schema.topics)).orderBy(schema.topics.position),
    db
      .select()
      .from(schema.papers)
      .where(and(mine(schema.papers), eq(schema.papers.status, "ready"))),
    db
      .select({
        courseId: schema.questions.courseId,
        paperId: schema.questions.paperId,
        topicId: schema.questions.topicId,
        aiTopicId: schema.questions.aiTopicId,
        marks: schema.questions.marks,
        reviewed: schema.questions.reviewed,
        questionType: schema.questions.questionType,
      })
      .from(schema.questions)
      .where(mine(schema.questions)),
    db
      .select({
        courseId: schema.practiceItems.courseId,
        topicId: schema.practiceItems.topicId,
        score: schema.attempts.score,
        totalMarks: schema.attempts.totalMarks,
        createdAt: schema.attempts.createdAt,
      })
      .from(schema.attempts)
      .innerJoin(schema.practiceItems, eq(schema.attempts.practiceId, schema.practiceItems.id))
      .where(mine(schema.attempts))
      .orderBy(desc(schema.attempts.createdAt)),
    creditsUsedToday(user.id),
    db
      .select({
        practiceId: schema.reviews.practiceId,
        dueOn: schema.reviews.dueOn,
        step: schema.reviews.step,
        question: schema.practiceItems.question,
        courseCode: schema.courses.code,
      })
      .from(schema.reviews)
      .innerJoin(schema.practiceItems, eq(schema.reviews.practiceId, schema.practiceItems.id))
      .innerJoin(schema.courses, eq(schema.reviews.courseId, schema.courses.id))
      .where(and(eq(schema.reviews.userId, user.id), lte(schema.reviews.dueOn, today)))
      .orderBy(asc(schema.reviews.dueOn)),
  ]);
  const mockResults = await db
    .select({
      courseId: schema.mockPapers.courseId,
      topicId: schema.mockItems.topicId,
      score: schema.mockItems.awarded,
      totalMarks: schema.mockItems.marks,
      createdAt: schema.mockPapers.submittedAt,
    })
    .from(schema.mockItems)
    .innerJoin(schema.mockPapers, eq(schema.mockItems.mockId, schema.mockPapers.id))
    .where(and(eq(schema.mockPapers.userId, user.id), eq(schema.mockPapers.status, "submitted")));
  const graded = [...attempts, ...mockResults.filter((m) => m.score != null)].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );

  const sampleIds = new Set(courses.filter((c) => c.isSample).map((c) => c.id));

  // AI tagging accuracy, measured on questions the student reviewed (sample data excluded).
  const reviewed = questions.filter((q) => q.reviewed && !sampleIds.has(q.courseId));
  const agreed = reviewed.filter((q) => (q.topicId ?? null) === (q.aiTopicId ?? null)).length;

  const courseCards = courses.map((c) => {
    const radar = computeRadar({
      topics: topics.filter((t) => t.courseId === c.id),
      papers: papers.filter((p) => p.courseId === c.id),
      questions: questions.filter((q) => q.courseId === c.id),
      attempts: graded.filter((a) => a.courseId === c.id),
    });
    const daysLeft = c.examDate
      ? Math.ceil((new Date(`${c.examDate}T00:00:00+05:00`) - Date.now()) / DAY)
      : null;
    return {
      id: c.id,
      code: c.code,
      title: c.title,
      subjectId: c.subjectId ?? null,
      examType: c.examType,
      examDate: c.examDate,
      daysLeft,
      isSample: c.isSample,
      paperCount: radar.summary.paperCount,
      questionCount: radar.summary.questionCount,
      topicCount: radar.topics.length,
      studyNext: radar.studyNext
        .slice(0, 3)
        .map((r) => ({ topicId: r.topicId, name: r.name, priority: r.priority, heat: r.heat })),
      planToday: buildStudyPlan({ examDate: c.examDate, today, topics: radar.topics, maxDays: 1 })[0] ?? null,
    };
  });

  // Practice activity: last 8 weeks of attempts, as average score % per week.
  const since = Date.now() - 8 * 7 * DAY;
  const weeks = Array.from({ length: 8 }, (_, i) => ({
    week: i,
    label: new Date(since + i * 7 * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    attempts: 0,
    sum: 0,
  }));
  for (const a of attempts) {
    const t = new Date(a.createdAt).getTime();
    if (t < since) continue;
    const w = weeks[Math.min(7, Math.floor((t - since) / (7 * DAY)))];
    w.attempts += 1;
    w.sum += a.score / a.totalMarks;
  }

  // Study streak: which of the last 7 days (Pakistan time) had a practice attempt, mock or scanned paper.
  const pkDay = (d) => new Date(new Date(d).getTime() + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const activeDays = new Set(
    [...graded.map((a) => a.createdAt), ...papers.map((p) => p.createdAt)].map(pkDay),
  );
  const studyDays = Array.from({ length: 7 }, (_, i) => {
    const day = pkDay(Date.now() - (6 - i) * DAY);
    return { day, active: activeDays.has(day) };
  });

  return {
    studyDays,
    reviews: {
      dueCount: dueReviews.length,
      due: dueReviews.slice(0, 5).map((r) => ({ ...r, question: r.question.slice(0, 160) })),
    },
    totals: {
      courses: courses.length,
      papers: papers.length,
      questions: questions.length,
      // Theory vs numerical split for the dashboard tile; everything else counts as "other".
      questionTypes: {
        theory: questions.filter((q) => q.questionType === "theory").length,
        numerical: questions.filter((q) => q.questionType === "numerical").length,
      },
      attempts: attempts.length,
    },
    credits: { used: creditsUsed, limit: dailyLimit() },
    accuracy: { reviewed: reviewed.length, agreed, rate: reviewed.length ? agreed / reviewed.length : null },
    courses: courseCards,
    activity: weeks.map((w) => ({
      label: w.label,
      attempts: w.attempts,
      avgScore: w.attempts ? Math.round((100 * w.sum) / w.attempts) : null,
    })),
  };
}
