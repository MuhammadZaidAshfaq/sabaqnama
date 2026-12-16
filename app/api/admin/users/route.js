import { route, json, check } from "@/lib/http";
import { requireAdmin, adminUsers } from "@/lib/admin";
import { AdminUsersQuery } from "@/lib/validators";

export const GET = route(async (req) => {
  await requireAdmin(req);
  const q = check(AdminUsersQuery, Object.fromEntries(req.nextUrl.searchParams));
  return json(await adminUsers(q));
});
