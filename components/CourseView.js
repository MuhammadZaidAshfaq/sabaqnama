"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApi, api, countdownText, daysUntil, examLabel } from "@/lib/client";
import { Badge, Button, ConfirmButton, ErrorBlock, LoadingBlock, Tabs } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { CourseFormModal } from "@/components/CourseFormModal";
import { RadarTab } from "@/components/RadarTab";
import { PapersTab } from "@/components/PapersTab";
import { QuestionBank } from "@/components/QuestionBank";
import { PracticeTab } from "@/components/PracticeTab";
import { SyllabusTab } from "@/components/SyllabusTab";
import { MocksTab } from "@/components/MocksTab";

const TABS = ["radar", "papers", "questions", "practice", "mocks", "syllabus"];

export function CourseView({ id, initialTab, initialTopic }) {
  const router = useRouter();
  const { data, error, loading, reload } = useApi(`/api/courses/${id}`);
  const [tab, setTabState] = useState(TABS.includes(initialTab) ? initialTab : null);
  const [practiceTopic, setPracticeTopic] = useState(initialTopic);
  const [editing, setEditing] = useState(false);

  if (loading && !data) return <LoadingBlock label="Opening course…" />;
  if (error)
    return (
      <div className="space-y-4">
        <Link href="/courses" className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
          <ArrowLeftIcon className="h-4 w-4" /> Courses
        </Link>
        <ErrorBlock error={error} onRetry={reload} />
      </div>
    );

  const { course, topics } = data;
  const current = tab ?? (topics.length < 3 ? "syllabus" : "radar");
  const setTab = (t) => {
    setTabState(t);
    router.replace(`/courses/${id}?tab=${t}`, { scroll: false });
  };
  const changed = () => reload();
  const countdown = countdownText(daysUntil(course.examDate));

  return (
    <>
      <Link href="/courses" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeftIcon className="h-4 w-4" /> Courses
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[14px] font-medium text-ink-3">{course.code}</span>
            {course.isSample && <Badge tone="outline">Sample data</Badge>}
            {countdown && (
              <Badge
                tone={daysUntil(course.examDate) <= 7 && daysUntil(course.examDate) >= 0 ? "hot" : "neutral"}
              >
                {examLabel(course.examType)} · {countdown}
              </Badge>
            )}
          </div>
          <h1 className="mt-1 font-display text-[28px] leading-tight tracking-[-0.015em] sm:text-[32px]">
            {course.title}
          </h1>
          {course.instructor && <p className="mt-1 text-ink-2">{course.instructor}</p>}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ConfirmButton
            label="Delete course"
            confirmLabel="Delete everything"
            onConfirm={async () => {
              await api(`/api/courses/${id}`, { method: "DELETE" });
              router.replace("/courses");
            }}
          />
        </div>
      </div>
      <CourseFormModal open={editing} onClose={() => setEditing(false)} course={course} onSaved={changed} />

      <Tabs
        value={current}
        onChange={setTab}
        tabs={[
          { value: "radar", label: "Exam Radar" },
          { value: "papers", label: "Papers" },
          { value: "questions", label: "Questions" },
          { value: "practice", label: "Practice" },
          { value: "mocks", label: "Mock exams" },
          { value: "syllabus", label: "Syllabus", count: topics.length },
        ]}
      />

      <div className="pt-6" key={current}>
        {current === "radar" && (
          <RadarTab
            courseId={id}
            onGoTo={setTab}
            onPractise={(topicId) => {
              setPracticeTopic(topicId);
              setTab("practice");
            }}
          />
        )}
        {current === "papers" && (
          <PapersTab course={course} topics={topics} onGoTo={setTab} onChanged={changed} />
        )}
        {current === "questions" && <QuestionBank courseId={id} topics={topics} />}
        {current === "practice" && (
          <PracticeTab course={course} topics={topics} initialTopic={practiceTopic} onGoTo={setTab} />
        )}
        {current === "mocks" && <MocksTab course={course} topics={topics} onGoTo={setTab} />}
        {current === "syllabus" && <SyllabusTab course={course} topics={topics} onChanged={changed} />}
      </div>
    </>
  );
}
