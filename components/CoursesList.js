"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useApi, countdownText, daysUntil, examLabel, plural } from "@/lib/client";
import { Button, Card, Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Tabs } from "@/components/ui";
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
  if (c.level === "university") return c.degree || c.university ? [c.university, c.degree].filter(Boolean).join(" · ") : null;
  const lvl = LEVEL_BY_ID[c.level];
  if (!lvl) return null;
  const subject = c.subjectId ? subjectInfo(c.level, c.subjectId)?.name : null;
  if (lvl.kind === "cambridge") return [lvl.long, subject].filter(Boolean).join(" · ");
  return [c.classGrade ? CLASS_NAMES[c.classGrade] : null, subject, c.boardId ? BOARD_BY_ID[c.boardId]?.short : null]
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
  const courses = data ? (filter === "all" ? data.courses : data.courses.filter((c) => (c.level ?? "other") === filter)) : [];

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
                tabs={[{ value: "all", label: "All" }, ...levels.map((l) => ({ value: l, label: levelName(l) }))]}
                value={filter}
                onChange={setFilter}
              />
            </div>
          )}
          <Card className="divide-y divide-line overflow-hidden">
          {courses.map((c) => {
            const countdown = countdownText(daysUntil(c.examDate));
            return (
              <Link
                key={c.id}
                href={`/courses/${c.id}`}
                className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-paper sm:px-5"
              >
                <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-paper-2 font-mono text-[12px] font-medium text-ink-2 sm:flex">
                  {c.code.split(/[- ]/)[0].slice(0, 4)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] text-ink-3">{c.code}</span>
                    {c.isSample && <Badge tone="outline">Sample</Badge>}
                  </div>
                  <div className="truncate font-medium">{c.title}</div>
                  {catalogLine(c) && <div className="truncate text-[13px] text-ink-3">{catalogLine(c)}</div>}
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-[13.5px] text-ink-3">
                    <span>{plural(c.topicCount, "topic")}</span>
                    <span>{plural(c.paperCount, "paper")}</span>
                    <span>{plural(c.questionCount, "question")}</span>
                  </div>
                </div>
                {countdown && (
                  <div className="hidden text-right text-[14px] sm:block">
                    <div className="text-ink-3">{examLabel(c.examType)}</div>
                    <div className="font-medium">{countdown}</div>
                  </div>
                )}
              </Link>
            );
          })}
          </Card>
        </>
      )}
    </>
  );
}
