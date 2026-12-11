import { getDb } from "@/db";
import { route, json, idParam, readJson, ApiError } from "@/lib/http";
import { MockAnswersInput } from "@/lib/validators";
import { requireUser } from "@/lib/auth";
import { getOwnedMock } from "@/lib/data";
import { saveAnswers } from "@/lib/mock-answers";

/** Autosave while the test is running. */
export const PATCH = route(async (req, ctx) => {
  const user = await requireUser(req);
  const mock = await getOwnedMock(await idParam(ctx), user.id);
  const { answers } = await readJson(req, MockAnswersInput);
  if (mock.status !== "in_progress")
    throw new ApiError(409, "This test isn't running, so answers can't be changed.");
  await saveAnswers(await getDb(), mock, user.id, answers);
  return json({ ok: true, savedAt: new Date().toISOString() });
});
