import { route, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedPaper } from "@/lib/data";
import { readFile } from "@/lib/storage";

/** Streams one uploaded page back to its owner only. */
export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getOwnedPaper(await idParam(ctx), user.id);
  const i = Number(req.nextUrl.searchParams.get("i") ?? 0);
  const file = Number.isInteger(i) ? paper.files[i] : undefined;
  if (!file) throw new ApiError(404, "Page not found.");
  const buffer = await readFile(file.key);
  if (!buffer) throw new ApiError(404, "Page not found.");
  return new Response(buffer, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
