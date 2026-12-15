import { NextRequest } from "next/server";

/** Calls a Next.js route handler directly, like the browser would over HTTP. */
export async function call(
  handler,
  { method = "GET", path = "/api/x", body, form, cookie, params = {}, headers = {} } = {},
) {
  const init = { method, headers: { ...headers } };
  if (cookie) init.headers.cookie = cookie;
  if (form) init.body = form;
  else if (body !== undefined) {
    init.body = typeof body === "string" ? body : JSON.stringify(body);
    init.headers["content-type"] = "application/json";
  }
  const res = await handler(new NextRequest(new URL(path, "http://localhost"), init), {
    params: Promise.resolve(params),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, cookie: sessionCookie(res) };
}

function sessionCookie(res) {
  const raw = res.headers.get("set-cookie");
  const match = raw && /sabaqnama_session=([^;]*)/.exec(raw);
  return match && match[1] ? `sabaqnama_session=${match[1]}` : null;
}

export const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000" +
    "1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
  "hex",
);

export function paperForm({ courseId, term = "Fall", year = 2024, examType = "final", files }) {
  const form = new FormData();
  form.set("courseId", courseId);
  form.set("term", term);
  form.set("year", String(year));
  form.set("examType", examType);
  for (const f of files ?? [new File([PNG], "page1.png", { type: "image/png" })]) form.append("files", f);
  return form;
}
