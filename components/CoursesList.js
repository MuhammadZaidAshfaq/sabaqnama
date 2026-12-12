"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useApi, countdownText, daysUntil, examLabel, plural } from "@/lib/client";
import { TiltTile } from "@/components/TiltTile";
import { Button, Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Tabs } from "@/components/ui";
import { PlusIcon, BooksIcon } from "@/components/icons";
import { CourseFormModal } from "@/components/CourseFormModal";
import { SampleButton } from "@/components/Dashboard";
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
                  { value: "all", label: "All" },
                  ...levels.map((l) => ({ value: l, label: levelName(l) })),
                ]}
                value={filter}
                onChange={setFilter}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const countdown = countdownText(daysUntil(c.examDate));
              return (
                <TiltTile
                  as={Link}
                  key={c.id}
                  href={`/courses/${c.id}`}
                  max={3}
                  className="glass flex h-full flex-col rounded-xl p-5"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] text-ink-3">{c.code}</span>
                    {c.isSample && <Badge tone="outline">Sample</Badge>}
                  </div>
                  <div className="mt-0.5 line-clamp-2 font-display text-[21px] leading-tight">
                    {c.title.replace(/\s*\(sample\)\s*$/i, "")}
                  </div>
                  {catalogLine(c) && (
                    <div className="mt-1 truncate text-[13px] text-ink-3">{catalogLine(c)}</div>
                  )}
                  <div className="mt-2 flex flex-wrap gap-x-3 text-[13.5px] text-ink-2">
                    <span>{plural(c.topicCount, "topic")}</span>
                    <span>{plural(c.paperCount, "paper")}</span>
                    <span>{plural(c.questionCount, "question")}</span>
                  </div>
                  {countdown && (
                    <div className="mt-auto pt-3 text-[13.5px]">
                      <span className="text-ink-3">{examLabel(c.examType)} · </span>
                      <span className="font-medium">{countdown}</span>
                    </div>
                  )}
                </TiltTile>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
