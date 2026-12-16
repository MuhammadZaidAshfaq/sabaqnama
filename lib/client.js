"use client";

import { useCallback, useEffect, useState } from "react";

/** fetch() for our own API: JSON in/out, readable errors, and a redirect when logged out. */
export async function api(path, { method = "GET", body, form, signal } = {}) {
  const init = { method, signal, headers: {} };
  if (form) init.body = form;
  else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers["content-type"] = "application/json";
  }
  // Signing in, out or deleting the account: forget every cached answer so the next
  // person on this browser never sees the last one's data, even for a moment.
  if (method !== "GET" && path.startsWith("/api/auth/")) clearApiCache();
  let res;
  try {
    res = await fetch(path, init);
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    // The app shell listens for this and sends the user to the login page.
    clearApiCache();
    window.dispatchEvent(new Event("sabaqnama:logged-out"));
    throw new Error("Please log in again.");
  }
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status}).`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

/**
 * POST that may answer with a stream of JSON lines (application/x-ndjson): onPartial gets each
 * partial result as it arrives; the promise resolves with the final { type: "done", ... } line.
 * A plain JSON answer (for example a saved result) is returned as it is.
 */
export async function streamApi(path, { body, onPartial }) {
  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/x-ndjson" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  if (!(res.headers.get("content-type") ?? "").includes("ndjson")) {
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      window.dispatchEvent(new Event("sabaqnama:logged-out"));
      throw new Error("Please log in again.");
    }
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
    return data;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut;
    while ((cut = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, cut).trim();
      buffer = buffer.slice(cut + 1);
      if (!line) continue;
      const event = JSON.parse(line);
      if (event.type === "partial") onPartial(event.data);
      else if (event.type === "error") throw new Error(event.error);
      else if (event.type === "done") return event;
    }
  }
  throw new Error("The answer was cut off. Please try again.");
}

/**
 * The last answer of each GET endpoint, kept in memory for this tab. useApi shows it at once
 * when a screen opens again (going back to a course tab, say) and still asks the server, so
 * the screen opens without a loading block and settles on fresh data a moment later.
 */
const apiCache = new Map();
const API_CACHE_SIZE = 80;

export function clearApiCache() {
  apiCache.clear();
}

function remember(path, data) {
  apiCache.delete(path);
  apiCache.set(path, data);
  if (apiCache.size > API_CACHE_SIZE) apiCache.delete(apiCache.keys().next().value);
}

/** Loads a GET endpoint with loading / error / reload states. Pass null to skip. */
export function useApi(path, initialData) {
  const [tick, setTick] = useState(0);
  const key = path ? `${path}#${tick}` : null;
  // `key` records which request the stored result belongs to; while they differ we're loading.
  // Server-rendered pages can pass initialData so the first paint needs no extra request.
  const [state, setState] = useState(() => {
    if (initialData !== undefined) return { key, data: initialData, error: null };
    if (path && apiCache.has(path)) return { key, data: apiCache.get(path), error: null };
    return { key: null, data: null, error: null };
  });
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    api(path, { signal: ctrl.signal })
      .then((data) => {
        remember(path, data);
        setState({ key, data, error: null });
      })
      .catch((err) => {
        if (err.name !== "AbortError") setState((s) => ({ key, data: s.data, error: err.message }));
      });
    return () => ctrl.abort();
  }, [key, path]);

  const waiting = Boolean(key) && state.key !== key;
  // A new path we've seen before (a filter switched back, say) shows its last answer meanwhile.
  const cached = waiting && tick === 0 && path ? apiCache.get(path) : undefined;
  const loading = waiting && cached === undefined;
  const setData = useCallback(
    (fn) =>
      setState((s) => {
        const data = typeof fn === "function" ? fn(s.data) : fn;
        if (path && s.key?.startsWith(`${path}#`)) remember(path, data);
        return { ...s, data };
      }),
    [path],
  );
  return {
    data: cached !== undefined ? cached : state.data,
    error: loading ? null : state.error,
    loading,
    reload,
    setData,
  };
}

/** "2025-01-15" → "15 Jan 2025" (dates are stored without a time zone, so format in UTC). */
/** "15 Jan 2025" from a date ("2025-01-15") or a timestamp (shown in Pakistan time). */
export function formatDate(d) {
  if (!d) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(d);
  return new Date(dateOnly ? `${d}T00:00:00Z` : d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Asia/Karachi",
  });
}

/** "University of Lahore · held 15 Jan 2025" — where and when a paper is from (parts may be missing). */
export function sourceLine(university, heldOn) {
  return [university, heldOn ? `held ${formatDate(heldOn)}` : null].filter(Boolean).join(" · ");
}

/** plural(1, "paper") → "1 paper", plural(3, "paper") → "3 papers" */
/** When a review is due, as words: "today", "tomorrow" or "on 19 Dec". dueOn is "YYYY-MM-DD". */
export function reviewWhen(dueOn, today = pkToday()) {
  const days = Math.round((Date.parse(`${dueOn}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return `on ${new Date(`${dueOn}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`;
}

/** Today's date in Pakistan time, "YYYY-MM-DD". */
export function pkToday(now = new Date()) {
  return new Date(now.getTime() + 5 * 3_600_000).toISOString().slice(0, 10);
}

/** Course code and title remembered from the course list, so the course page can show its
 * header (and morph the title into place) before the rest of the course has loaded. */
export const courseHints = new Map();

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const examLabel = (t) => (t === "mid" ? "Mid" : t === "quiz" ? "Quiz" : "Final");
const SESSION_LABEL = {
  Annual: "Annual",
  Supplementary: "Supplementary",
  June: "May/June",
  November: "Oct/Nov",
};
/** Term choices: university semesters, board sessions and Cambridge series. */
export const TERM_OPTIONS = [
  { value: "Spring", label: "Spring" },
  { value: "Summer", label: "Summer" },
  { value: "Fall", label: "Fall" },
  { value: "Annual", label: "Annual (board)" },
  { value: "Supplementary", label: "Supplementary (board)" },
  { value: "June", label: "May/June (Cambridge)" },
  { value: "November", label: "Oct/Nov (Cambridge)" },
];
/** "Fall 2024 Final", or "Annual 2024" / "May/June 2023" for board and Cambridge papers. */
export const paperTitle = (term, year, examType) =>
  SESSION_LABEL[term] ? `${SESSION_LABEL[term]} ${year}` : `${term} ${year} ${examLabel(examType)}`;
export const typeLabel = {
  theory: "Theory",
  numerical: "Numerical",
  derivation: "Derivation",
  design: "Design",
  code: "Code",
  mcq: "MCQ",
  short: "Short",
};

export function daysUntil(date) {
  if (!date) return null;
  return Math.ceil((new Date(`${date}T00:00:00+05:00`) - Date.now()) / 86400000);
}

export function countdownText(days) {
  if (days == null) return null;
  if (days < 0) return "Exam passed";
  if (days === 0) return "Exam today";
  if (days === 1) return "Exam tomorrow";
  return `${days} days to exam`;
}

/** Shrinks phone photos in the browser before upload (max 1600px, JPEG) — guide §13 performance. */
export async function compressImage(file, maxSide = 1600, quality = 0.82) {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}
