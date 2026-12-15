"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "sabaqnama:tour";
const SEEN_RADAR = "sabaqnama:seen-radar";

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const listeners = new Set();
const subscribe = (cb) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const snapshot = () => `${read(KEY) ?? ""}|${read(SEEN_RADAR) ?? ""}`;

/** Called by the Radar tab, so the tour can tick off "look at the Radar". */
export function markRadarSeen() {
  try {
    localStorage.setItem(SEEN_RADAR, "1");
  } catch {
    // ignore: the step just stays unticked
  }
}

function dismiss() {
  try {
    localStorage.setItem(KEY, "done");
  } catch {
    // ignore
  }
  listeners.forEach((cb) => cb());
}

/**
 * First-time tour on the dashboard: three small steps through the sample course, ticked off as
 * they happen. It disappears for good once dismissed or once the student has their own course.
 */
export function WelcomeTour({ courses, attempts }) {
  const state = useSyncExternalStore(subscribe, snapshot, () => "ssr");
  if (state === "ssr" || state.startsWith("done")) return null;
  if (courses.some((c) => !c.isSample)) return null;

  const sample = courses.find((c) => c.isSample);
  const steps = [
    {
      done: Boolean(sample),
      title: "Open the sample course",
      body: "Tap “Explore the sample course” below. It uses no AI credits.",
    },
    {
      done: state.endsWith("|1"),
      title: "Read its Exam Radar",
      body: "See which topics come back paper after paper.",
      href: sample && `/courses/${sample.id}?tab=radar`,
    },
    {
      done: attempts > 0,
      title: "Answer one practice question",
      body: "Get it marked point by point with a red pen.",
      href: sample && `/courses/${sample.id}?tab=practice`,
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section
      aria-labelledby="tour-title"
      className="glass relative mb-8 overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="tour-title" className="font-display text-[26px] leading-tight">
            Three steps to see how it works
          </h2>
          <p className="mt-0.5 text-[14.5px] text-ink-2">Two minutes. Then add your own course.</p>
        </div>
        <button type="button" onClick={dismiss} className="text-[14px] text-ink-3 hover:text-ink">
          Skip the tour
        </button>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
        <div
          className="h-full rounded-full bg-pen transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${(doneCount / steps.length) * 100}%` }}
        />
      </div>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => {
          const body = (
            <>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[13px] ${s.done ? "border-moss bg-moss text-white" : "border-line-2 text-ink-3"}`}
                aria-hidden="true"
              >
                {s.done ? (
                  <svg
                    viewBox="0 0 12 12"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      pathLength="1"
                      className={s.done ? "stroke-draw" : ""}
                      d="M2.5 6.5l2.2 2.2L9.5 3.8"
                    />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <span>
                <span
                  className={`block font-medium ${s.done ? "text-ink-3 line-through decoration-pen/60" : ""}`}
                >
                  {s.title}
                </span>
                <span className="block text-[13.5px] text-ink-2">{s.body}</span>
              </span>
            </>
          );
          return (
            <li key={s.title} className="rounded-xl bg-white/50 p-3.5">
              {s.href && !s.done ? (
                <Link href={s.href} className="flex gap-3 hover:text-brand">
                  {body}
                </Link>
              ) : (
                <div className="flex gap-3">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
      {doneCount === steps.length && (
        <p className="mt-4 text-[14.5px] text-moss">
          That’s the whole loop. Now add your own course and scan a real paper.{" "}
          <button type="button" onClick={dismiss} className="font-medium underline underline-offset-4">
            Close the tour
          </button>
        </p>
      )}
    </section>
  );
}
