import { NextResponse } from "next/server";
import { withAiTrace } from "@/lib/ai-trace";

/** An error that is safe to show to the user. */
export class ApiError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

/** Validates a value with a Zod schema and turns the first problem into a readable 400. */
export function check(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.length ? `${issue.path.join(".")}: ` : "";
    throw new ApiError(400, `${field}${issue.message}`);
  }
  return result.data;
}

export async function readJson(req, schema) {
  let body;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Request body must be valid JSON.");
  }
  return check(schema, body);
}

/**
 * Wraps a route handler: known errors become friendly JSON, anything unexpected
 * is logged on the server and the user gets a generic message (never a stack trace).
 */
export function route(handler) {
  return (req, ctx) => withAiTrace(() => handle(handler, req, ctx));
}

async function handle(handler, req, ctx) {
  try {
    return await handler(req, ctx);
  } catch (err) {
    if (err instanceof ApiError) {
      return json({ error: err.message, ...err.extra }, err.status);
    }
    console.error("[api] unexpected error:", err);
    return json({ error: "Something went wrong on our side. Please try again." }, 500);
  }
}

/** Reads and validates the [id] segment; a malformed id is simply "not found". */
export async function idParam(ctx, name = "id") {
  const value = (await ctx.params)[name];
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value ?? "")) {
    throw new ApiError(404, "Not found.");
  }
  return value;
}
