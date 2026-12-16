"use client";

import Link from "next/link";
import { PenTitle } from "@/components/ui";
import { useLang, useT } from "@/components/I18n";

/**
 * The dashboard's opening pane of glass: a greeting on the left and, on the right, two iOS-style
 * widgets (exam countdown, this week's study days), each its own lens of clearer glass.
 */

/** A ring that fills on a spring when it appears, like an iOS activity ring. */
function Ring({ value, size = 78, stroke = 9, tone = "brand", children, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        width={size}
        height={size}
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-ink/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={`widget-ring ${tone === "coral" ? "stroke-pen" : "stroke-brand"}`}
          style={{ "--ring-len": c, strokeDasharray: c, strokeDashoffset: c * (1 - v) }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Seven days as capsules: tall and filled for a day with study, short and pale without. */
function WeekBars({ days }) {
  const lang = useLang();
  return (
    <div className="flex items-end gap-1.5" aria-hidden="true">
      {days.map((d, i) => {
        const wd = new Date(`${d.day}T12:00:00Z`).toLocaleDateString(lang === "ur" ? "ur-PK" : "en-GB", {
          weekday: "narrow",
          timeZone: "UTC",
        });
        return (
          <span key={d.day} className="flex flex-col items-center gap-1">
            <span
              className={`week-bar block w-[7px] rounded-full ${d.active ? "h-6 bg-brand" : "h-3 bg-ink/15"}`}
              style={{ "--i": i }}
            />
            <span className="font-mono text-[10px] text-ink-3">{wd}</span>
          </span>
        );
      })}
    </div>
  );
}

export function DashboardHero({ eyebrow, title, subtitle, actions, nextExam, days, extra, setExamHref }) {
  const t = useT();
  const studied = days.filter((d) => d.active).length;
  // The countdown ring fills as the exam gets closer, over the last eight weeks.
  const closeness = nextExam ? 1 - Math.min(nextExam.daysLeft, 56) / 56 : 0;
  return (
    <section
      className="glass hero-pane mb-7 grid gap-6 rounded-[30px] p-6 sm:p-8 md:grid-cols-[1.15fr_1fr] md:items-center"
      aria-label="Welcome and exam countdown"
    >
      <div className="flex flex-col gap-5">
        <div>
          {eyebrow && <div className="mb-1 text-[14px] font-medium text-ink-3">{eyebrow}</div>}
          <PenTitle>{title}</PenTitle>
          {subtitle && <p className="mt-2 max-w-[42ch] text-[16px] text-ink-2">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {actions}
          {extra}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4">
        {nextExam ? (
          <div className="glass widget rounded-[26px] p-4 sm:p-5" style={{ "--w": 0 }}>
            <div className="text-[12px] font-semibold uppercase tracking-wide text-pen-dark">{t("Exam")}</div>
            <div className="mt-2 flex items-center gap-3">
              <Ring value={closeness} tone="coral" label={`${nextExam.daysLeft} days to ${nextExam.code}`}>
                <span className="font-display text-[30px] leading-none">{nextExam.daysLeft}</span>
              </Ring>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold leading-tight">
                  {t(nextExam.daysLeft === 1 ? "day left" : "days left")}
                </div>
                <div className="mt-0.5 truncate font-mono text-[12.5px] text-ink-3">{nextExam.code}</div>
                <div className="text-[12.5px] text-ink-3">
                  {t(nextExam.examType ? `${nextExam.examType} exam` : "exam")}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <Link
            href={setExamHref ?? "/courses"}
            className="glass widget press flex flex-col justify-between gap-3 rounded-[26px] p-4 sm:p-5"
            style={{ "--w": 0 }}
          >
            <div className="text-[12px] font-semibold uppercase tracking-wide text-pen-dark">{t("Exam")}</div>
            <div>
              <div className="font-display text-[24px] leading-tight">{t("When is it?")}</div>
              <div className="mt-1 text-[13px] font-medium text-brand">{t("Set your exam date →")}</div>
            </div>
          </Link>
        )}
        <div className="glass widget rounded-[26px] p-4 sm:p-5" style={{ "--w": 1 }}>
          <div className="text-[12px] font-semibold uppercase tracking-wide text-brand">{t("This week")}</div>
          <div className="mt-2 flex items-center gap-3">
            <Ring value={studied / 7} label={`Studied on ${studied} of the last 7 days`}>
              <span className="font-display text-[26px] leading-none">
                {studied}
                <span className="text-[15px] text-ink-3">/7</span>
              </span>
            </Ring>
            <WeekBars days={days} />
          </div>
        </div>
      </div>
    </section>
  );
}
