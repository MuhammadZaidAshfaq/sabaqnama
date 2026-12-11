import { route, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { readFile } from "@/lib/storage";
import { getVisibleLibraryPaper } from "@/lib/library";

/** Streams one page of a library paper to students allowed to see it. */
export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const paper = await getVisibleLibraryPaper(await idParam(ctx), user.id);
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
