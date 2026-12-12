"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { useApi, api, countdownText, examLabel, plural } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import { Button, Card, Badge, EmptyState, ErrorBlock, Skeleton, PageHeader, Alert } from "@/components/ui";
import dynamic from "next/dynamic";

// The chart library is loaded only when there is practice data to draw.
const ScoreChart = dynamic(() => import("@/components/ScoreChart").then((m) => m.ScoreChart), {
  ssr: false,
  loading: () => <Skeleton className="h-44" />,
});
import {
  PlusIcon,
  ArrowRightIcon,
  BooksIcon,
  ArchiveIcon,
  CameraIcon,
  ClockIcon,
  TargetIcon,
} from "@/components/icons";
import { CourseFormModal } from "@/components/CourseFormModal";
import { TiltTile } from "@/components/TiltTile";

/** Counts up from 0 on first paint. It writes straight to the DOM node (no state, no re-render),
 *  and reduced-motion readers just see the final number. */
function CountUp({ value }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 700);
      el.textContent = String(Math.round(value * (1 - (1 - t) ** 3))); // ease-out
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span ref={ref}>{value}</span>;
}

function Stat({ label, value, sub }) {
  return (
    <TiltTile max={4} className="glass flex h-full min-h-[104px] flex-col rounded-xl p-4">
      <div className="flex items-center gap-2 text-[13.5px] font-medium text-ink-3">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
        {label}
      </div>
      <div className="mt-1 font-display text-[30px] leading-none">
        <CountUp value={value} />
      </div>
      {sub && <div className="mt-auto pt-1.5 text-[13px] text-ink-3">{sub}</div>}
    </TiltTile>
  );
}

export function SampleButton({ variant = "secondary" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  return (
    <>
      <Button
        variant={variant}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const { courseId } = await api("/api/sample", { method: "POST" });
            router.push(`/courses/${courseId}`);
          } catch (e) {
            setError(e.message);
            setBusy(false);
          }
        }}
      >
        Explore the sample course
      </Button>
      {error && <Alert className="w-full">{error}</Alert>}
    </>
  );
}

/** The sample course is stored as "… (Sample)"; the badge already says so, so don't repeat it. */
const cleanTitle = (t) => t.replace(/\s*\(sample\)\s*$/i, "");

function CourseCard({ c }) {
  const countdown = countdownText(c.daysLeft);
  const hasPapers = c.paperCount > 0;
  // A course with no papers has one obvious next step, so the whole card goes straight there.
  const href = hasPapers ? `/courses/${c.id}` : `/courses/${c.id}?tab=papers`;
  return (
    <div className="group relative flex min-w-0 pb-3">
      {hasPapers && (
        <>
          {/* Two back sheets peek out from behind the card and fan apart on hover. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-3 top-0 rounded-xl border border-ink/10 bg-card/70 transition-transform duration-300 ease-out [transform:translateY(6px)_scale(0.965)] group-hover:[transform:translate(-7px,5px)_rotate(-2deg)] motion-reduce:transition-none motion-reduce:group-hover:[transform:translateY(6px)_scale(0.965)]"
          />
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-3 top-0 rounded-xl border border-ink/10 bg-card/50 transition-transform duration-300 ease-out [transform:translateY(11px)_scale(0.93)] group-hover:[transform:translate(7px,9px)_rotate(2deg)] motion-reduce:transition-none motion-reduce:group-hover:[transform:translateY(11px)_scale(0.93)]"
          />
        </>
      )}
      <TiltTile as={Link} href={href} max={3} className="glass relative flex w-full flex-col rounded-xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-[13px] font-medium text-ink-3">{c.code}</div>
            <div className="mt-0.5 line-clamp-2 font-display text-[22px] leading-tight">
              {cleanTitle(c.title)}
            </div>
          </div>
          {c.isSample && <Badge tone="outline">Sample</Badge>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13.5px] text-ink-2">
          <span>{plural(c.paperCount, "paper")}</span>
          <span>{plural(c.questionCount, "question")}</span>
          {countdown && (
            <span className={c.daysLeft >= 0 && c.daysLeft <= 7 ? "font-medium text-pen-dark" : ""}>
              {examLabel(c.examType)} · {countdown}
            </span>
          )}
        </div>
        <div className="mt-4 flex-1 border-t border-dashed border-line-2 pt-3">
          <div className="mb-2 text-[13px] font-medium uppercase tracking-wide text-ink-3">Study next</div>
          {c.studyNext.length ? (
            <ol className="space-y-1.5">
              {c.studyNext.map((t, i) => (
                <li key={t.name} className="flex items-center gap-2 text-sm">
                  <span className="w-4 font-mono text-[13px] text-ink-3">{i + 1}</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${t.heat === "hot" ? "bg-pen motion-safe:animate-pulse" : t.heat === "warm" ? "bg-warm" : "bg-line-2"}`}
                  />
                  <span className="truncate">{t.name}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-ink-3">
              {c.topicCount < 3
                ? "Add your syllabus to get started."
                : "Scan a past paper to see your Radar."}
            </p>
          )}
        </div>
        <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand group-hover:text-pen-dark">
          {hasPapers ? "Open course" : "Scan first paper"} <ArrowRightIcon className="h-4 w-4" />
        </div>
      </TiltTile>
    </div>
  );
}

/** Dashed last tile: always one obvious way to add a course, and no empty grid cell. */
function AddCourseTile({ onClick }) {
  return (
    <div className="flex pb-3">
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[200px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/20 bg-white/40 text-ink-2 backdrop-blur-sm transition-colors hover:border-brand hover:bg-white/70 hover:text-brand"
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-marker-soft text-brand">
          <PlusIcon className="h-5 w-5" />
        </span>
        <span className="font-medium">Add another course</span>
      </button>
    </div>
  );
}

/** The course the quick actions point at: the one with the most papers (so "Take a mock exam"
 *  never lands on an empty course while another one has data). Ties keep the list's order. */
function pickActiveCourse(courses) {
  return courses.reduce((best, c) => (c.paperCount > best.paperCount ? c : best), courses[0]);
}

export function Dashboard({ initialData }) {
  const { user } = useShell();
  const { data, error, loading, reload } = useApi("/api/stats", initialData);
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  const first = user?.name?.split(" ")[0];

  const header = (
    <PageHeader
      eyebrow={new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Asia/Karachi",
      })}
      title={first ? `Welcome back, ${first}` : "Dashboard"}
      actions={
        <>
          <Link
            href="/library"
            className="glass inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors hover:bg-white"
          >
            Past papers
          </Link>
          <Button onClick={() => setCreating(true)}>
            <PlusIcon className="h-4 w-4" /> New course
          </Button>
        </>
      }
    >
      Here’s where your exam prep stands.
    </PageHeader>
  );

  const modal = (
    <CourseFormModal
      open={creating}
      onClose={() => setCreating(false)}
      onSaved={(c) => router.push(`/courses/${c.id}?tab=syllabus`)}
    />
  );

  if (loading && !data)
    return (
      <>
        {header}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      </>
    );
  if (error)
    return (
      <>
        {header}
        <ErrorBlock error={error} onRetry={reload} />
      </>
    );

  const { totals, accuracy, courses, activity, credits } = data;

  if (courses.length === 0)
    return (
      <>
        {header}
        {modal}
        <QuickActions course={null} />
        <EmptyState
          icon={<BooksIcon className="h-9 w-9" />}
          title="Start with one course"
          action={
            <>
              <Button onClick={() => setCreating(true)}>
                <PlusIcon className="h-4 w-4" /> Add my course
              </Button>
              <SampleButton />
            </>
          }
        >
          Add a course you have an exam in, paste its outline, then snap a few past papers. Or look around the
          sample course first — it uses no AI credits.
        </EmptyState>
      </>
    );

  const hasActivity = activity.some((w) => w.attempts > 0);

  return (
    <>
      {header}
      {modal}
      <QuickActions course={pickActiveCourse(courses)} />
      <h2 className="mb-3 font-display text-xl">Your numbers</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Courses" value={totals.courses} />
        <Stat label="Papers scanned" value={totals.papers} />
        <Stat label="Questions in bank" value={totals.questions} />
        <Stat
          label="AI credits left today"
          value={Math.max(0, credits.limit - credits.used)}
          sub={`of ${credits.limit} · resets at midnight`}
        />
      </div>

      <h2 className="mb-3 mt-9 font-display text-xl">Your courses</h2>
      <div className="grid gap-x-4 gap-y-2 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => (
          <CourseCard key={c.id} c={c} />
        ))}
        <AddCourseTile onClick={() => setCreating(true)} />
      </div>

      <div className="mt-9 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[22px] leading-tight">Practice scores</h2>
            <span className="text-[13px] text-ink-3">last 8 weeks · {totals.attempts} attempts total</span>
          </div>
          {hasActivity ? (
            <div className="mt-3">
              <ScoreChart data={activity} />
            </div>
          ) : (
            <p className="mt-6 pb-6 text-sm text-ink-3">
              No practice yet. Open a course, go to <span className="font-medium text-ink-2">Practice</span>,
              and answer a generated question — your scores will appear here.
            </p>
          )}
        </Card>
        <Card className="flex flex-col p-5">
          <h2 className="font-display text-[22px] leading-tight">How accurate is the AI?</h2>
          {accuracy.reviewed > 0 ? (
            <>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-[40px] leading-none">
                  {Math.round(accuracy.rate * 100)}%
                </span>
                <span className="text-sm text-ink-2">topic tags kept as-is</span>
              </div>
              <p className="mt-2 text-[14px] text-ink-3">
                Based on {accuracy.reviewed} question{accuracy.reviewed === 1 ? "" : "s"} you reviewed —{" "}
                {accuracy.agreed} kept, {accuracy.reviewed - accuracy.agreed} corrected. Your corrections are
                used to tag future papers.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-2">
              When you check or correct a question’s topic, it counts here. This number is measured from your
              own reviews, never assumed.
            </p>
          )}
          <AccuracyMeter accuracy={accuracy} total={totals.questions} />
        </Card>
      </div>
    </>
  );
}

/** Verification gauge: how many questions you have checked, with one tap to check more.
 *  This is the human-in-the-loop part: your reviews are the only source of the percentage. */
function AccuracyMeter({ accuracy, total }) {
  const rate = accuracy.reviewed > 0 ? Math.round(accuracy.rate * 100) : null;
  return (
    <div className="mt-auto pt-5">
      <div className="flex items-baseline justify-between font-mono text-[13px] text-ink-2">
        <span>{rate == null ? "—% accurate" : `${rate}% accurate`}</span>
        <span>
          {accuracy.reviewed} of {total} verified
        </span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/10"
        role="meter"
        aria-label="Share of AI topic tags you kept"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rate ?? 0}
      >
        <div
          className="bar-grow h-full rounded-full bg-gradient-to-r from-brand to-marker"
          style={{ width: `${rate ?? 0}%` }}
        />
      </div>
      {total > accuracy.reviewed && (
        <Link
          href="/questions"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-pen-dark"
        >
          Verify a topic <ArrowRightIcon className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/** "What do you want to do?" — the four main jobs, one tap each. */
function QuickActions({ course }) {
  const to = (tab) => (course ? `/courses/${course.id}?tab=${tab}` : "/courses");
  const actions = [
    {
      href: "/library",
      icon: ArchiveIcon,
      title: "Find past papers",
      body: "Your board, class and subject, year by year.",
    },
    {
      href: to("papers"),
      icon: CameraIcon,
      title: "Scan a paper",
      forCourse: true,
      body: "Take photos; every question is saved.",
    },
    {
      href: to("mocks"),
      icon: ClockIcon,
      title: "Take a mock exam",
      forCourse: true,
      body: "A timed paper like the real one.",
    },
    {
      href: to("radar"),
      icon: TargetIcon,
      title: "Study what matters",
      forCourse: true,
      body: "See which topics keep coming back.",
    },
  ];
  return (
    <section aria-labelledby="quick-title" className="mb-8">
      <h2 id="quick-title" className="mb-3 font-display text-xl">
        What do you want to do?
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {actions.map((a) => (
          <TiltTile
            as={Link}
            key={a.title}
            href={a.href}
            max={4}
            className="glass group flex h-full flex-col gap-2 rounded-xl p-4"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-marker-soft text-ink">
              <a.icon className="h-5 w-5" />
            </span>
            <span className="font-semibold leading-snug">{a.title}</span>
            <span className="text-[14px] leading-snug text-ink-2">{a.body}</span>
            {a.forCourse && course && (
              <span className="mt-auto pt-1 font-mono text-[12px] text-ink-3">in {course.code}</span>
            )}
          </TiltTile>
        ))}
      </div>
    </section>
  );
}
