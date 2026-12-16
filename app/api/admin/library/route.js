import { route, json } from "@/lib/http";
import { requireAdmin, adminReportedPapers } from "@/lib/admin";

/** The moderation queue: shared papers that students reported, and papers already hidden. */
export const GET = route(async (req) => {
  await requireAdmin(req);
  return json({ papers: await adminReportedPapers() });
});
