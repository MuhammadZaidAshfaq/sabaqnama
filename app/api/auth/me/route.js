import { route, json } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { creditsUsedToday, dailyLimit } from "@/lib/limits";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  return json({ user, credits: { used: await creditsUsedToday(user.id), limit: dailyLimit() } });
});
