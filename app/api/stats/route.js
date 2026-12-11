import { route, json } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/stats";

export const GET = route(async (req) => json(await getDashboardStats(await requireUser(req))));
