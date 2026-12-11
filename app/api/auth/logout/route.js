import { json } from "@/lib/http";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  return clearSessionCookie(json({ ok: true }));
}
