"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, ViewTransition } from "react";
import { useApi, countdownText, daysUntil, examLabel, plural, courseHints } from "@/lib/client";
import { TiltTile } from "@/components/TiltTile";
import { Button, Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Tabs } from "@/components/ui";
import { PlusIcon, BooksIcon } from "@/components/icons";
import { CourseFormModal } from "@/components/CourseFormModal";
import { SampleButton } from "@/components/Dashboard";
import { spineColor } from "@/lib/spine";
import { LEVEL_BY_ID, CLASS_NAMES, BOARD_BY_ID, subjectInfo } from "@/lib/catalog";
import { STUDY_LEVELS } from "@/lib/education";

const LEVEL_NAME = Object.fromEntries(STUDY_LEVELS.map((l) => [l.id, l.name]));
const levelName = (id) => LEVEL_NAME[id] ?? "Other";

/** "Class 9 · Physics · BISE Lahore", "O Level · Physics", or "University of Lahore · BS …". */
function catalogLine(c) {
  if (!c.level) return null;
  if (c.level === "university")
    return c.degree || c.university ? [c.university, c.degree].filter(Boolean).join(" · ") : null;
  const lvl = LEVEL_BY_ID[c.level];
  if (!lvl) return null;
  const subject = c.subjectId ? subjectInfo(c.level, c.subjectId)?.name : null;
  if (lvl.kind === "cambridge") return [lvl.long, subject].filter(Boolean).join(" · ");
  return [
    c.classGrade ? CLASS_NAMES[c.classGrade] : null,
    subject,
    c.boardId ? BOARD_BY_ID[c.boardId]?.short : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function CoursesList() {
  const router = useRouter();
  const { data, error, loading, reload } = useApi("/api/courses");
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState("all");

  const levels = useMemo(() => {
    if (!data) return [];
    return [...new Set(data.courses.map((c) => c.level ?? "other"))];
  }, [data]);
  // The course with the most papers is the one dark "anchor" card.
  const anchorId = data?.courses.length
    ? data.courses.reduce((best, c) => (c.paperCount > best.paperCount ? c : best)).id
    : null;
  const courses = data
    ? filter === "all"
      ? data.courses
      : data.courses.filter((c) => (c.level ?? "other") === filter)
    : [];

  return (
    <>
      <PageHeader
        title="Courses"
        actions={
          <Button onClick={() => setCreating(true)}>
            <PlusIcon className="h-4 w-4" /> New course
          </Button>
        }
      >
        One course per subject you’re preparing for.
      </PageHeader>
      <CourseFormModal
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(c) => router.push(`/courses/${c.id}?tab=syllabus`)}
      />

      {loading && !data ? (
        <LoadingBlock label="Loading courses…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : data.courses.length === 0 ? (
        <EmptyState
          icon={<BooksIcon className="h-9 w-9" />}
          title="No courses yet"
          action={
            <>
              <Button onClick={() => setCreating(true)}>
                <PlusIcon className="h-4 w-4" /> New course
              </Button>
              <SampleButton />
            </>
          }
        >
          Create a course for a subject you have an exam in.
        </EmptyState>
      ) : (
        <>
          {levels.length > 1 && (
            <div className="mb-4">
              <Tabs
                tabs={[
                  { value: "all", label: "All", count: data.courses.length },
                  ...levels.map((l) => ({
                    value: l,
                    label: levelName(l),
                    count: data.courses.filter((c) => (c.level ?? "other") === l).length,
                  })),
                ]}
                value={filter}
                onChange={setFilter}
              />
            </div>
          )}
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const countdown = countdownText(daysUntil(c.examDate));
              const anchor = c.id === anchorId;
              const muted = anchor ? "text-white/70" : "text-ink-3";
              return (
                <div
                  key={c.id}
                  className="group relative flex pb-3"
                  // Sheets sit behind this card, so it keeps the CSS glass (see GlassScene).
                  data-gl-skip={anchor ? "" : undefined}
                >
                  {anchor && (
                    <>
                      {/* Real papers sit behind this card; the sheets fan out on hover. */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-3 top-0 rounded-xl border border-ink/10 bg-card/70 transition-transform duration-300 [transform:translateY(6px)_scale(0.965)] group-hover:[transform:translate(-7px,5px)_rotate(-2deg)] motion-reduce:transition-none motion-reduce:group-hover:[transform:translateY(6px)_scale(0.965)]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-3 top-0 rounded-xl border border-ink/10 bg-card/50 transition-transform duration-300 [transform:translateY(11px)_scale(0.93)] group-hover:[transform:translate(7px,9px)_rotate(2deg)] motion-reduce:transition-none motion-reduce:group-hover:[transform:translateY(11px)_scale(0.93)]"
                      />
                    </>
                  )}
                  <TiltTile
                    as={Link}
                    href={`/courses/${c.id}`}
                    onClick={() => courseHints.set(c.id, { code: c.code, title: c.title })}
                    max={3}
                    className={`${anchor ? "surface-anchor" : "glass pl-6"} relative flex w-full flex-col overflow-hidden rounded-xl p-5`}
                  >
                    {!anchor && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 w-2"
                        style={{ background: spineColor(c.code, c.subjectId) }}
                      />
                    )}
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-[13px] ${muted}`}>{c.code}</span>
                      {c.isSample && <Badge tone="outline">Sample</Badge>}
                    </div>
                    <ViewTransition name={`course-title-${c.id}`} share="morph" default="none">
                      <div className="mt-0.5 line-clamp-2 font-display text-[21px] leading-tight">
                        {c.title.replace(/\s*\(sample\)\s*$/i, "")}
                      </div>
                    </ViewTransition>
                    {catalogLine(c) && (
                      <div className={`mt-1 truncate text-[13px] ${muted}`}>{catalogLine(c)}</div>
                    )}
                    <div
                      className={`mt-2 flex flex-wrap gap-x-3 text-[13.5px] ${anchor ? "text-white/85" : "text-ink-2"}`}
                    >
                      <span>{plural(c.topicCount, "topic")}</span>
                      <span>{plural(c.paperCount, "paper")}</span>
                      <span>{plural(c.questionCount, "question")}</span>
                    </div>
                    {countdown && (
                      <div className="mt-auto pt-3 text-[13.5px]">
                        <span className={muted}>{examLabel(c.examType)} · </span>
                        <span className="font-medium">{countdown}</span>
                      </div>
                    )}
                  </TiltTile>
                </div>
              );
            })}
            <div className="flex pb-3">
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex min-h-[150px] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/20 bg-white/40 text-ink-2 backdrop-blur-sm transition-colors hover:border-brand hover:bg-white/70 hover:text-brand"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-marker-soft text-brand">
                  <PlusIcon className="h-5 w-5" />
                </span>
                <span className="font-medium">Add a subject</span>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
