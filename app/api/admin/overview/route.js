import { route, json } from "@/lib/http";
import { requireAdmin, adminOverview } from "@/lib/admin";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return json(await adminOverview());
});
