"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, CountUp, Alert } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { useT } from "@/components/I18n";

function Stat({ value, label, i }) {
  return (
    <div className="mark-row" style={{ "--d": `${250 + i * 140}ms` }}>
      <div className="font-display text-[56px] leading-none sm:text-[72px]">
        <CountUp value={value} duration={1200} />
      </div>
      <div className="mt-1 text-[14px] text-white/65">{label}</div>
    </div>
  );
}

/**
 * Exam Wrapped: the course's prep on one card, ready to share. The same numbers are drawn into
 * a PNG by /api/courses/[id]/wrapped/image for downloading or sharing.
 */
export function WrappedView({ course, wrapped: w, firstName }) {
  const t = useT();
  const [state, setState] = useState({ busy: false, error: null });
  const imageUrl = `/api/courses/${course.id}/wrapped/image`;
  const shareText = `My exam prep for ${course.title} on Sabaqnama: ${w.papers} past papers, ${w.answers} answers marked, ${w.studyDays} days studied. https://sabaqnama.vercel.app`;

  async function share() {
    setState({ busy: true, error: null });
    try {
      const res = await fetch(imageUrl);
      if (!res.ok) throw new Error("Could not make the image. Please try again.");
      const file = new File([await res.blob()], `exam-wrapped-${course.code}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      setState({ busy: false, error: null });
    } catch (err) {
      setState({ busy: false, error: err.name === "AbortError" ? null : err.message });
    }
  }

  return (
    <>
      <Link
        href={`/courses/${course.id}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" /> {course.code}
      </Link>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,560px)_1fr]">
        <section
          aria-label={t("Exam Wrapped")}
          className="surface-anchor relative overflow-hidden rounded-3xl p-7 text-white sm:p-10"
        >
          <div className="flex justify-between text-[13px] text-white/60">
            <span className="font-mono">{course.code}</span>
            <span>Sabaqnama · {t("Exam Wrapped")}</span>
          </div>
          <h1 className="mt-8 font-display text-[38px] leading-[1.02] sm:text-[48px]">
            {firstName}’s prep for <span className="block italic text-pen">{course.title}</span>
          </h1>
          <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8">
            <Stat i={0} value={w.papers} label="past papers scanned" />
            <Stat i={1} value={w.answers} label="answers marked" />
            <Stat i={2} value={w.studyDays} label="days studied" />
            <Stat i={3} value={w.longestStreak} label="day best streak" />
          </div>
          <dl className="mt-10 space-y-2 text-[15.5px]">
            {w.strongest && (
              <div className="mark-row flex flex-wrap gap-x-3" style={{ "--d": "900ms" }}>
                <dt className="text-marker">Strongest topic</dt>
                <dd>
                  {w.strongest.name} · {w.strongest.mastery}%
                </dd>
              </div>
            )}
            {w.improved && (
              <div className="mark-row flex flex-wrap gap-x-3" style={{ "--d": "1000ms" }}>
                <dt className="text-marker">Most improved</dt>
                <dd>
                  {w.improved.name} · +{w.improved.gain} points
                </dd>
              </div>
            )}
            {w.bestMock != null && (
              <div className="mark-row flex flex-wrap gap-x-3" style={{ "--d": "1100ms" }}>
                <dt className="text-marker">Best mock exam</dt>
                <dd>{w.bestMock}%</dd>
              </div>
            )}
          </dl>
        </section>

        <div className="space-y-4">
          <h2 className="font-display text-[28px] leading-tight">Your exam prep, wrapped</h2>
          <p className="text-[15.5px] text-ink-2">
            Everything on this card comes from your own papers, answers and mock exams in this course. Share
            it on WhatsApp or keep it as a reminder of the work you put in.
          </p>
          {w.answers === 0 && w.papers === 0 && (
            <Alert tone="info">Scan a paper and answer a few practice questions to fill this card.</Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={share} loading={state.busy}>
              Share image
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center rounded-lg border border-line-2 bg-card px-4 text-sm font-medium hover:bg-paper-2"
            >
              Send on WhatsApp
            </a>
            <a
              href={imageUrl}
              download={`exam-wrapped-${course.code}.png`}
              className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-ink-2 hover:bg-paper-2 hover:text-ink"
            >
              Download PNG
            </a>
          </div>
          {state.error && <Alert>{state.error}</Alert>}
        </div>
      </div>
    </>
  );
}
