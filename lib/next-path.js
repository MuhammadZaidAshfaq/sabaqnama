/** Where to go after logging in: only a path inside this site, never another website. */
export function safeNext(value, fallback = "/dashboard") {
  return typeof value === "string" && /^\/(?![/\\])[\w\-/?=&.%]*$/.test(value) ? value : fallback;
}
