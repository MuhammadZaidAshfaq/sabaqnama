"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useApi, api, countdownText, examLabel, plural, typeLabel } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  Button,
  Card,
  Badge,
  EmptyState,
  ErrorBlock,
  Modal,
  Skeleton,
  PageHeader,
  Alert,
} from "@/components/ui";
import { spineColor } from "@/lib/spine";
import { StreakReward3D } from "@/components/three/StreakReward3D";
import { PaperFanArt, RadarBarsArt, Ring, ScanArt, TimerArt } from "@/components/TileArt";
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
import { MathText } from "@/components/MathText";
import { WelcomeTour } from "@/components/WelcomeTour";
import { offlineDrafts } from "@/lib/offline";
import { useT } from "@/components/I18n";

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

/** One KPI tile. `visual` is a small picture beside the number; `anchor` makes it the dark focal tile. */
function Stat({ label, value, sub, visual, anchor = false, surface = "glass" }) {
  return (
    <TiltTile
      max={4}
      className={`${anchor ? "surface-anchor" : surface} flex h-full min-h-[116px] flex-col rounded-xl p-4`}
    >
      <div
        className={`flex items-center gap-2 text-[13.5px] font-medium ${anchor ? "text-white/75" : "text-ink-3"}`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${anchor ? "bg-marker" : "bg-brand"}`}
          aria-hidden="true"
        />
        {label}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <div className="font-display text-[32px] leading-none">
          <CountUp value={value} />
        </div>
        {visual}
      </div>
      {sub && (
        <div className={`mt-auto pt-1.5 text-[13px] ${anchor ? "text-white/70" : "text-ink-3"}`}>{sub}</div>
      )}
    </TiltTile>
  );
}

/** Course codes as small pills, the picture for the "Courses" tile. */
function CodePills({ courses }) {
  return (
    <div className="flex max-w-[96px] flex-wrap justify-end gap-1" aria-hidden="true">
      {courses.slice(0, 4).map((c) => (
        <span
          key={c.id}
          className="rounded-full px-1.5 py-0.5 font-mono text-[10px] text-white"
          style={{ background: spineColor(c.code, c.subjectId) }}
        >
          {c.code.split("-")[0]}
        </span>
      ))}
    </div>
  );
}

/** Three overlapping sheets: the picture for "Papers scanned". */
function SheetsArt() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect
        x="6"
        y="10"
        width="24"
        height="30"
        rx="3"
        fill="#ffe5dd"
        stroke="#ff5a36"
        strokeOpacity=".5"
        transform="rotate(-8 18 25)"
      />
      <rect
        x="10"
        y="6"
        width="24"
        height="30"
        rx="3"
        fill="#dcf8ec"
        stroke="#0d5c46"
        strokeOpacity=".4"
        transform="rotate(5 22 21)"
      />
      <rect x="12" y="8" width="24" height="30" rx="3" fill="#fefefb" stroke="#0d5c46" strokeOpacity=".6" />
      <path d="M17 16h14M17 22h14M17 28h8" stroke="#0d5c46" strokeOpacity=".5" strokeLinecap="round" />
    </svg>
  );
}

/** Theory vs numerical split, drawn from the real question types. */
function TypeSplit({ types, total }) {
  const theory = total ? (types.theory / total) * 100 : 0;
  const numerical = total ? (types.numerical / total) * 100 : 0;
  return (
    <div className="w-full">
      <div className="flex h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
        <div className="bg-brand" style={{ width: `${theory}%` }} />
        <div className="bg-pen" style={{ width: `${numerical}%` }} />
      </div>
      <div className="mt-1 flex gap-3 text-[12px] text-ink-3">
        <span>
          <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-brand" />
          {types.theory} theory
        </span>
        <span>
          <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-pen" />
          {types.numerical} numerical
        </span>
      </div>
    </div>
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

function CourseCard({ c, anchor = false, onTopic }) {
  const countdown = countdownText(c.daysLeft);
  const hasPapers = c.paperCount > 0;
  // A course with no papers has one obvious next step, so the whole card goes straight there.
  const href = hasPapers ? `/courses/${c.id}` : `/courses/${c.id}?tab=papers`;
  const muted = anchor ? "text-white/70" : "text-ink-3";
  const body = anchor ? "text-white/85" : "text-ink-2";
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
      <TiltTile
        max={3}
        className={`${anchor ? "surface-anchor" : "glass"} relative flex w-full flex-col overflow-hidden rounded-xl p-5 ${anchor ? "" : "pl-6"}`}
      >
        {!anchor && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-2"
            style={{ background: spineColor(c.code, c.subjectId) }}
          />
        )}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className={`font-mono text-[13px] font-medium ${muted}`}>{c.code}</div>
            <div className="mt-0.5 line-clamp-2 font-display text-[22px] leading-tight">
              {cleanTitle(c.title)}
            </div>
          </div>
          {c.isSample && <Badge tone="outline">Sample</Badge>}
        </div>
        <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13.5px] ${body}`}>
          <span>{plural(c.paperCount, "paper")}</span>
          <span>{plural(c.questionCount, "question")}</span>
          {countdown && (
            <span
              className={
                c.daysLeft >= 0 && c.daysLeft <= 7
                  ? anchor
                    ? "font-medium text-warm"
                    : "font-medium text-pen-dark"
                  : ""
              }
            >
              {examLabel(c.examType)} · {countdown}
            </span>
          )}
        </div>
        <div
          className={`mt-4 flex-1 border-t border-dashed pt-3 ${anchor ? "border-white/25" : "border-line-2"}`}
        >
          <div className={`mb-2 text-[13px] font-medium uppercase tracking-wide ${muted}`}>Study next</div>
          {c.studyNext.length ? (
            <ol className="space-y-1.5">
              {c.studyNext.map((t, i) => (
                <li key={t.name}>
                  {/* A button above the card's stretched link: it opens a preview instead of the course. */}
                  <button
                    type="button"
                    onClick={() => onTopic({ course: c, topic: t })}
                    className="relative z-10 flex w-full items-center gap-2 rounded text-left text-sm hover:underline"
                  >
                    <span className={`w-4 font-mono text-[13px] ${muted}`}>{i + 1}</span>
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${t.heat === "hot" ? "bg-pen shadow-[0_0_8px_#ff5a36] motion-safe:animate-pulse" : t.heat === "warm" ? "bg-warm" : "bg-line-2"}`}
                    />
                    <span className="truncate">{t.name}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className={`text-sm ${muted}`}>
              {c.topicCount < 3
                ? "Add your syllabus to get started."
                : "Scan a past paper to see your Radar."}
            </p>
          )}
        </div>
        <Link
          href={href}
          className={`mt-4 inline-flex w-fit items-center gap-1 text-sm font-medium after:absolute after:inset-0 after:content-[''] ${anchor ? "text-marker" : "text-brand group-hover:text-pen-dark"}`}
        >
          {hasPapers ? "Open course" : "Scan first paper"} <ArrowRightIcon className="h-4 w-4" />
        </Link>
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

/** Greeting-bar extras: a ring counting down to the nearest exam, and the last 7 days of study. */
function MomentumStrip({ nextExam, days }) {
  const t = useT();
  const [reward, setReward] = useState(false);
  // Consecutive studied days ending today (or yesterday, if today has not started yet).
  const streak = (() => {
    let end = days.length - 1;
    if (!days[end]?.active) end -= 1;
    let n = 0;
    for (let i = end; i >= 0 && days[i].active; i--) n++;
    return n;
  })();
  const R = 14;
  const C = 2 * Math.PI * R;
  // The ring empties as the exam gets closer; 60 days or more shows a full ring.
  const left = nextExam ? Math.min(1, nextExam.daysLeft / 60) : 0;
  return (
    <div className="-mt-3 mb-6 flex flex-wrap items-center gap-x-5 gap-y-2">
      {nextExam && (
        <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/60 py-1 pl-1.5 pr-3 text-[13.5px] font-medium backdrop-blur-md">
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <circle cx="17" cy="17" r={R} fill="none" stroke="rgb(15 46 35 / .12)" strokeWidth="4" />
            <circle
              cx="17"
              cy="17"
              r={R}
              fill="none"
              stroke="#ff5a36"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${left * C} ${C}`}
              transform="rotate(-90 17 17)"
            />
          </svg>
          {nextExam.daysLeft} day{nextExam.daysLeft === 1 ? "" : "s"} · {nextExam.code}
        </span>
      )}
      <div
        className="flex items-center gap-1.5"
        role="img"
        aria-label={`Studied on ${days.filter((d) => d.active).length} of the last 7 days`}
      >
        {days.map((d) => (
          <span key={d.day} className="flex flex-col items-center gap-0.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${d.active ? "bg-brand" : "bg-ink/15"}`}
              title={d.day}
            />
            <span className="font-mono text-[10px] text-ink-3">
              {new Date(`${d.day}T12:00:00Z`).toLocaleDateString("en-GB", {
                weekday: "narrow",
                timeZone: "UTC",
              })}
            </span>
          </span>
        ))}
        <span className="ml-1 text-[13px] text-ink-3">{t("last 7 days")}</span>
      </div>
      {streak >= 3 && (
        <button
          onClick={() => setReward(true)}
          className="inline-flex items-center gap-2 rounded-full bg-pen px-4 py-1.5 text-[13.5px] font-semibold text-deep transition-transform hover:-translate-y-0.5"
        >
          {streak}-day streak · see your medal
        </button>
      )}
      <StreakReward3D open={reward} onClose={() => setReward(false)} streak={streak} />
    </div>
  );
}

/** Pop-up for a "Study next" topic: a few real questions on it, and a way into practice. */
function TopicPreview({ preview, onClose }) {
  const { data, error, loading } = useApi(
    preview ? `/api/questions?courseId=${preview.course.id}&topicId=${preview.topic.topicId}` : null,
  );
  return (
    <Modal open={Boolean(preview)} onClose={onClose} title={preview?.topic.name ?? ""}>
      {loading && !data && <Skeleton className="h-24" />}
      {error && <p className="text-sm text-pen-dark">Couldn’t load the questions.</p>}
      {data && (
        <>
          <p className="mb-3 text-[14px] text-ink-3">
            {data.total} question{data.total === 1 ? "" : "s"} on this topic in {preview.course.code}.
          </p>
          <ul className="space-y-2">
            {data.questions.slice(0, 3).map((q) => (
              <li key={q.id} className="rounded-lg border border-ink/10 bg-white/60 px-3 py-2 text-[14.5px]">
                <span className="mr-2 font-mono text-[12px] text-ink-3">
                  {q.number} · {typeLabel[q.questionType]}
                  {q.marks != null ? ` · [${q.marks}]` : ""}
                </span>
                <span className="line-clamp-3">
                  <MathText text={q.text} />
                </span>
              </li>
            ))}
          </ul>
          <Link
            href={`/courses/${preview.course.id}?tab=practice`}
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-pen-dark"
          >
            Practice now <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </>
      )}
    </Modal>
  );
}

/** The course the quick actions point at: the one with the most papers (so "Take a mock exam"
 *  never lands on an empty course while another one has data). Ties keep the list's order. */
function pickActiveCourse(courses) {
  return courses.reduce((best, c) => (c.paperCount > best.paperCount ? c : best), courses[0]);
}

export function Dashboard({ initialData }) {
  const t = useT();
  const { user } = useShell();
  const { data, error, loading, reload } = useApi("/api/stats", initialData);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState(null);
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
      title={first ? t("Welcome back, {name}", { name: first }) : t("Dashboard")}
      actions={
        <>
          <Link
            href="/library"
            className="glass inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors hover:bg-white"
          >
            {t("Past papers")}
          </Link>
          <Button onClick={() => setCreating(true)}>
            <PlusIcon className="h-4 w-4" /> {t("New course")}
          </Button>
        </>
      }
    >
      {t("Here’s where your exam prep stands.")}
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
        <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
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
        <WelcomeTour courses={[]} attempts={0} />
        <QuickActions course={null} courses={[]} />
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
  const active = pickActiveCourse(courses);
  const nextExam = courses
    .filter((c) => c.daysLeft != null && c.daysLeft >= 0)
    .sort((x, y) => x.daysLeft - y.daysLeft)[0];

  return (
    <>
      {header}
      <MomentumStrip nextExam={nextExam} days={data.studyDays} />
      <OfflineDrafts />
      <WelcomeTour courses={courses} attempts={totals.attempts} />
      <TodayPanel courses={courses} reviews={data.reviews} />
      {modal}
      <TopicPreview preview={preview} onClose={() => setPreview(null)} />
      <QuickActions course={active} courses={courses} />
      <h2 className="mb-3 font-display text-xl">{t("Your numbers")}</h2>
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={t("Courses")}
          value={totals.courses}
          surface="surface-mint"
          visual={<CodePills courses={courses} />}
        />
        <Stat
          label={t("Papers scanned")}
          value={totals.papers}
          surface="surface-ivory"
          visual={<SheetsArt />}
        />
        <Stat
          label={t("Questions in bank")}
          value={totals.questions}
          surface="surface-mint"
          sub={<TypeSplit types={totals.questionTypes} total={totals.questions} />}
        />
        <Stat
          anchor
          label={t("AI credits left today")}
          value={Math.max(0, credits.limit - credits.used)}
          visual={<Ring value={Math.max(0, credits.limit - credits.used)} max={credits.limit} />}
          sub={`of ${credits.limit} · resets midnight PKT`}
        />
      </div>

      <h2 className="mb-3 mt-9 font-display text-xl">{t("Your courses")}</h2>
      <div className="stagger grid gap-x-4 gap-y-2 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => (
          <CourseCard key={c.id} c={c} anchor={c.id === active.id} onTopic={setPreview} />
        ))}
        <AddCourseTile onClick={() => setCreating(true)} />
      </div>

      <div className="mt-9 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[22px] leading-tight">{t("Practice scores")}</h2>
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

const noSubscribe = () => () => {};
const draftIds = () => Object.keys(offlineDrafts()).join(",");

/** Answers written on the offline page, waiting to be marked now that the student is back. */
function OfflineDrafts() {
  const ids = useSyncExternalStore(noSubscribe, draftIds, () => "");
  if (!ids) return null;
  const list = ids.split(",");
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-marker-soft px-4 py-3 text-[14.5px] text-moss">
      <span>
        You answered {list.length === 1 ? "a question" : `${list.length} questions`} while offline. Open{" "}
        {list.length === 1 ? "it" : "each one"} to get it marked:
      </span>
      {list.slice(0, 5).map((id, i) => (
        <Link key={id} href={`/practice/${id}`} className="font-medium underline underline-offset-4">
          Answer {i + 1}
        </Link>
      ))}
    </div>
  );
}

const PLAN_KIND = {
  mock: "Take a timed mock exam today",
  light: "Light review: read your marking guides, then rest",
};

/**
 * "Today": the exam-day plan for each course with an exam date (lib/plan.js), and practice
 * questions due again under spaced repetition (lib/review.js).
 */
function TodayPanel({ courses, reviews }) {
  const t = useT();
  const plans = courses.filter((c) => c.planToday);
  if (plans.length === 0 && !reviews?.dueCount) return null;
  return (
    <section aria-labelledby="today-title" className="mb-8 grid gap-3 md:grid-cols-2">
      <h2 id="today-title" className="sr-only">
        Today
      </h2>
      {plans.length > 0 && (
        <div className="glass rounded-xl p-5">
          <div className="text-[13px] font-medium uppercase tracking-wide text-pen-dark">
            {t("Today’s plan")}
          </div>
          <ul className="mt-3 space-y-3">
            {plans.map((c) => (
              <li key={c.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[13px] text-ink-3">{c.code}</span>
                  <span className="text-[13px] text-ink-3">
                    {c.daysLeft === 1 ? t("exam tomorrow") : t("{n} days to go", { n: c.daysLeft })}
                  </span>
                </div>
                {c.planToday.kind === "study" ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {c.planToday.items.map((t) => (
                      <Link
                        key={t.topicId}
                        href={`/courses/${c.id}?tab=practice&topic=${t.topicId}`}
                        className="rounded-full bg-marker-soft px-3 py-1 text-[14px] text-moss transition-colors hover:bg-marker"
                      >
                        {t.name} · {plural(t.questions, "question")}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link
                    href={`/courses/${c.id}?tab=${c.planToday.kind === "mock" ? "mocks" : "radar"}`}
                    className="mt-1 inline-block text-[15px] font-medium text-ink underline decoration-pen/40 underline-offset-4 hover:decoration-pen"
                  >
                    {t(PLAN_KIND[c.planToday.kind])}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {reviews?.dueCount > 0 && (
        <div className="glass rounded-xl p-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-[13px] font-medium uppercase tracking-wide text-moss">
              {t("Due for review")}
            </div>
            <span className="font-display text-[26px] leading-none">{reviews.dueCount}</span>
          </div>
          <p className="mt-1 text-[14px] text-ink-2">
            {t("Questions you nearly had. Answer them again from memory to make them stick.")}
          </p>
          <ul className="mt-3 divide-y divide-line">
            {reviews.due.map((r) => (
              <li key={r.practiceId}>
                <Link href={`/practice/${r.practiceId}`} className="group flex gap-3 py-2.5">
                  <span className="mt-0.5 font-mono text-[12.5px] text-ink-3">{r.courseCode}</span>
                  <span className="line-clamp-2 text-[14.5px] leading-snug group-hover:text-brand">
                    <MathText text={r.question} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** "What do you want to do?" — the four main jobs, one tap each. */
function QuickActions({ course, courses }) {
  const t = useT();
  const [picking, setPicking] = useState(false);
  const to = (tab) => (course ? `/courses/${course.id}?tab=${tab}` : "/courses");
  const actions = [
    {
      href: "/library",
      art: PaperFanArt,
      icon: ArchiveIcon,
      title: t("Find past papers"),
      body: t("Your board, class and subject, year by year."),
    },
    {
      href: to("papers"),
      art: ScanArt,
      icon: CameraIcon,
      title: t("Scan a paper"),
      forCourse: true,
      body: t("Take photos; every question is saved."),
    },
    {
      // With more than one course the mock exam first asks which one.
      href: courses.length > 1 ? null : to("mocks"),
      art: TimerArt,
      icon: ClockIcon,
      title: t("Take a mock exam"),
      forCourse: true,
      body: t("A timed paper like the real one."),
    },
    {
      href: to("radar"),
      art: RadarBarsArt,
      icon: TargetIcon,
      title: t("Study what matters"),
      forCourse: true,
      body: t("See which topics keep coming back."),
    },
  ];
  return (
    <section aria-labelledby="quick-title" className="mb-8">
      <h2 id="quick-title" className="mb-3 font-display text-xl">
        {t("What do you want to do?")}
      </h2>
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        {actions.map((a, i) => (
          <TiltTile
            key={a.title}
            {...(a.href
              ? { as: Link, href: a.href }
              : { as: "button", type: "button", onClick: () => setPicking(true) })}
            max={4}
            className={`${i % 2 ? "surface-ivory" : "surface-mint"} group relative flex h-full flex-col items-start gap-2 rounded-xl p-4 text-left`}
          >
            <a.art className="absolute right-2 top-2 h-12 w-12 sm:h-14 sm:w-14" />
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/70 text-ink">
              <a.icon className="h-5 w-5" />
            </span>
            <span className="font-semibold leading-snug">{a.title}</span>
            <span className="text-[14px] leading-snug text-ink-2">{a.body}</span>
            {a.forCourse && course && (
              <span className="mt-auto pt-1 font-mono text-[12px] text-ink-3">
                {a.href ? `in ${course.code}` : "pick a course"}
              </span>
            )}
          </TiltTile>
        ))}
      </div>
      <Modal open={picking} onClose={() => setPicking(false)} title="Which course is the mock exam for?">
        <ul className="space-y-2">
          {courses.map((c) => (
            <li key={c.id}>
              <Link
                href={`/courses/${c.id}?tab=mocks`}
                className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white/60 px-3 py-2.5 transition-colors hover:bg-white"
              >
                <span
                  className="h-8 w-1.5 rounded-full"
                  style={{ background: spineColor(c.code, c.subjectId) }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-[12px] text-ink-3">{c.code}</span>
                  <span className="block truncate font-medium">{cleanTitle(c.title)}</span>
                </span>
                <span className="text-[13px] text-ink-3">{plural(c.paperCount, "paper")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Modal>
    </section>
  );
}
