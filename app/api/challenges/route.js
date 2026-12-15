import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { route, json, readJson, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedCourse } from "@/lib/data";
import { ChallengeCreateInput } from "@/lib/validators";
import { newChallengeCode } from "@/lib/challenge";

/**
 * Creates a challenge from three of the student's own practice questions. The questions and
 * their marking guides are copied, so later edits or deletes never change a shared challenge.
 */
export const POST = route(async (req) => {
  const user = await requireUser(req);
  const { courseId, practiceIds } = await readJson(req, ChallengeCreateInput);
  const course = await getOwnedCourse(courseId, user.id);
  const db = await getDb();
  const items = await db
    .select()
    .from(schema.practiceItems)
    .where(
      and(
        inArray(schema.practiceItems.id, practiceIds),
        eq(schema.practiceItems.userId, user.id),
        eq(schema.practiceItems.courseId, course.id),
      ),
    );
  if (items.length !== practiceIds.length) throw new ApiError(404, "One of those questions was not found.");
  const ordered = practiceIds.map((id) => items.find((i) => i.id === id));

  const [challenge] = await db
    .insert(schema.challenges)
    .values({
      code: newChallengeCode(),
      ownerId: user.id,
      courseTitle: `${course.code} · ${course.title.replace(/\s*\(sample\)\s*$/i, "")}`,
      questions: ordered.map((i) => ({
        question: i.question,
        questionType: i.questionType,
        totalMarks: i.totalMarks,
        markingGuide: i.markingGuide,
      })),
    })
    .returning();
  return json({ code: challenge.code }, 201);
});
