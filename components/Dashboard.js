"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

function Stat({ label, value, sub }) {
  return (
    <Card className="p-4">
      <div className="text-[13.5px] font-medium text-ink-3">{label}</div>
      <div className="mt-1 font-display text-[30px] leading-none">{value}</div>
      {sub && <div className="mt-1.5 text-[13px] text-ink-3">{sub}</div>}
    </Card>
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

function CourseCard({ c }) {
  const countdown = countdownText(c.daysLeft);
  return (
    <Link href={`/courses/${c.id}`} className="group block min-w-0">
      <Card className="flex h-full flex-col p-5 transition-shadow group-hover:shadow-lift">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono text-[13px] font-medium text-ink-3">{c.code}</div>
            <div className="mt-0.5 truncate font-display text-[22px] leading-tight">{c.title}</div>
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
                    className={`h-1.5 w-1.5 rounded-full ${t.heat === "hot" ? "bg-pen" : t.heat === "warm" ? "bg-warm" : "bg-line-2"}`}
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
        <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-ink group-hover:text-pen-dark">
          Open course <ArrowRightIcon className="h-4 w-4" />
        </div>
      </Card>
    </Link>
  );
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
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-line-2 bg-card px-4 text-sm font-medium hover:bg-paper-2"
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
      <QuickActions course={courses.find((c) => !c.isSample) ?? courses[0]} />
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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => (
          <CourseCard key={c.id} c={c} />
        ))}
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
        <Card className="p-5">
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
        </Card>
      </div>
    </>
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
      body: "Take photos; every question is saved.",
    },
    {
      href: to("mocks"),
      icon: ClockIcon,
      title: "Take a mock exam",
      body: "A timed paper like the real one.",
    },
    {
      href: to("radar"),
      icon: TargetIcon,
      title: "Study what matters",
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
          <Link
            key={a.title}
            href={a.href}
            className="group flex flex-col gap-2 rounded-xl border border-line bg-card p-4 shadow-card transition-colors hover:border-ink-3"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-marker-soft text-ink">
              <a.icon className="h-5 w-5" />
            </span>
            <span className="font-semibold leading-snug">{a.title}</span>
            <span className="text-[14px] leading-snug text-ink-2">{a.body}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
