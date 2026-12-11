"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApi, countdownText, daysUntil, examLabel, plural } from "@/lib/client";
import { Button, Card, Badge, EmptyState, ErrorBlock, LoadingBlock, PageHeader } from "@/components/ui";
import { PlusIcon, BooksIcon } from "@/components/icons";
import { CourseFormModal } from "@/components/CourseFormModal";
import { SampleButton } from "@/components/Dashboard";

export function CoursesList() {
  const router = useRouter();
  const { data, error, loading, reload } = useApi("/api/courses");
  const [creating, setCreating] = useState(false);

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
        <Card className="divide-y divide-line overflow-hidden">
          {data.courses.map((c) => {
            const countdown = countdownText(daysUntil(c.examDate));
            return (
              <Link
                key={c.id}
                href={`/courses/${c.id}`}
                className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-paper sm:px-5"
              >
                <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-paper-2 font-mono text-[11px] font-medium text-ink-2 sm:flex">
                  {c.code.split(/[- ]/)[0].slice(0, 4)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-ink-3">{c.code}</span>
                    {c.isSample && <Badge tone="outline">Sample</Badge>}
                  </div>
                  <div className="truncate font-medium">{c.title}</div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-[12.5px] text-ink-3">
                    <span>{plural(c.topicCount, "topic")}</span>
                    <span>{plural(c.paperCount, "paper")}</span>
                    <span>{plural(c.questionCount, "question")}</span>
                  </div>
                </div>
                {countdown && (
                  <div className="hidden text-right text-[13px] sm:block">
                    <div className="text-ink-3">{examLabel(c.examType)}</div>
                    <div className="font-medium">{countdown}</div>
                  </div>
                )}
              </Link>
            );
          })}
        </Card>
      )}
    </>
  );
}
