import { route, json } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getChallengeByCode, leaderboard, myEntry } from "@/lib/challenge";

/** A challenge's questions and scoreboard. Marking guides are only shown after you've answered. */
export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const c = await getChallengeByCode((await ctx.params).code);
  const entry = await myEntry(c.id, user.id);
  return json({
    challenge: {
      code: c.code,
      ownerName: c.ownerName,
      isOwner: c.ownerId === user.id,
      courseTitle: c.courseTitle,
      questions: c.questions.map((q) => ({
        question: q.question,
        questionType: q.questionType,
        totalMarks: q.totalMarks,
        ...(entry ? { markingGuide: q.markingGuide } : {}),
      })),
    },
    entry: entry && { score: entry.score, total: entry.total, results: entry.results },
    leaderboard: await leaderboard(c.id, user.id),
  });
});
