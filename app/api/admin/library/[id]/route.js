import { route, json, readJson, idParam } from "@/lib/http";
import { requireAdmin, setLibraryPaperHidden } from "@/lib/admin";
import { AdminHidePaper } from "@/lib/validators";

/** Admin moderation: hide a reported shared paper from every student, or restore it. */
export const PATCH = route(async (req, ctx) => {
  await requireAdmin(req);
  const id = await idParam(ctx);
  const { hidden } = await readJson(req, AdminHidePaper);
  return json(await setLibraryPaperHidden(id, hidden));
});
