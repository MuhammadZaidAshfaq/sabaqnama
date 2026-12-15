import { getDb, schema } from "@/db";
import { route, json, readJson, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { ChallengeEntryInput } from "@/lib/validators";
import { assertCredits, recordUsage } from "@/lib/limits";
import { gradeAnswer, AiError } from "@/lib/ai";
import { scoreAttempt } from "@/lib/practice";
import { getChallengeByCode, leaderboard, myEntry, publicName } from "@/lib/challenge";

export const maxDuration = 60;

/**
 * Takes the challenge once: the three answers are marked in parallel against the frozen marking
 * guides (a blank answer scores 0 without an AI call), then the score joins the scoreboard.
 * Answers themselves are never shown to anyone else.
 */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const c = await getChallengeByCode((await ctx.params).code);
  const { answers } = await readJson(req, ChallengeEntryInput);
  if (await myEntry(c.id, user.id)) throw new ApiError(409, "You have already taken this challenge.");
  await assertCredits(user.id, "challenge");

  let results;
  try {
    results = await Promise.all(
      c.questions.map(async (q, i) => {
        const answer = answers[i].trim();
        const guide = q.markingGuide.points;
        if (answer.length < 20) {
          return { score: 0, total: q.totalMarks, summary: "No full answer written." };
        }
        const grade = await gradeAnswer({
          item: { question: q.question, totalMarks: q.totalMarks, markingGuide: guide },
          answer,
          language: user.feedbackLanguage,
        });
        const { score } = scoreAttempt(guide, grade);
        return { score, total: q.totalMarks, summary: grade.summary };
      }),
    );
    await recordUsage(user.id, "challenge", true);
  } catch (err) {
    await recordUsage(user.id, "challenge", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }

  const score = results.reduce((s, r) => s + r.score, 0);
  const total = results.reduce((s, r) => s + r.total, 0);
  const db = await getDb();
  await db
    .insert(schema.challengeEntries)
    .values({ challengeId: c.id, userId: user.id, name: publicName(user.name), score, total, results })
    .onConflictDoNothing();
  return json({ entry: { score, total, results }, leaderboard: await leaderboard(c.id, user.id) }, 201);
});
