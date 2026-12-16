"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, ViewTransition } from "react";
import { useApi, api, countdownText, daysUntil, examLabel, courseHints } from "@/lib/client";
import { Badge, Button, ConfirmButton, ErrorBlock, LoadingBlock, PenTitle, Tabs } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { CourseFormModal } from "@/components/CourseFormModal";
import { RadarTab } from "@/components/RadarTab";
import { PapersTab } from "@/components/PapersTab";
import { PracticeTab } from "@/components/PracticeTab";
import { SyllabusTab } from "@/components/SyllabusTab";
import { MocksTab } from "@/components/MocksTab";
import { useT } from "@/components/I18n";

const TABS = ["radar", "papers", "practice", "mocks", "syllabus"];

export function CourseView({ id, initialTab, initialTopic }) {
  const t = useT();
  const router = useRouter();
  const { data, error, loading, reload } = useApi(`/api/courses/${id}`);
  const [tab, setTabState] = useState(TABS.includes(initialTab) ? initialTab : null);
  const [practiceTopic, setPracticeTopic] = useState(initialTopic);
  const [editing, setEditing] = useState(false);
  const [dir, setDir] = useState("fwd");

  if (loading && !data) {
    const hint = courseHints.get(id);
    if (!hint) return <LoadingBlock label="Opening course…" />;
    return (
      <>
        <BackToCourses />
        <div className="mb-6">
          <span className="font-mono text-[14px] font-medium text-ink-3">{hint.code}</span>
          <CourseTitle id={id} title={hint.title} />
        </div>
        <LoadingBlock label="Opening course…" />
      </>
    );
  }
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
    setDir(TABS.indexOf(t) < TABS.indexOf(current) ? "back" : "fwd");
    setTabState(t);
    // The browser's own history API keeps the address in step without asking the server to
    // render the page again (router.replace did, and its answer landed mid-animation).
    window.history.replaceState(null, "", `/courses/${id}?tab=${t}`);
  };
  const changed = () => reload();
  const tabLabels = {
    radar: t("Exam Radar"),
    papers: t("Papers"),
    practice: t("Practice"),
    mocks: t("Mock exams"),
    syllabus: t("Syllabus"),
  };
  const countdown = countdownText(daysUntil(course.examDate));

  return (
    <>
      <BackToCourses />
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
          <CourseTitle id={id} title={course.title} />
          {course.instructor && <p className="mt-1 text-ink-2">{course.instructor}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Link
            href={`/courses/${id}/wrapped`}
            className="inline-flex h-8 items-center rounded-lg px-3 text-[14px] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
          >
            {t("Exam Wrapped")}
          </Link>
          <Link
            href={`/challenges/new?course=${id}`}
            className="inline-flex h-8 items-center rounded-lg px-3 text-[14px] font-medium text-ink-2 transition-colors hover:bg-paper-2 hover:text-ink"
          >
            {t("Challenge a friend")}
          </Link>
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            {t("Edit")}
          </Button>
          <ConfirmButton
            label={t("Delete course")}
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
        tabs={TABS.map((v) => ({
          value: v,
          label: tabLabels[v],
          count: v === "syllabus" ? topics.length : undefined,
        }))}
      />

      <div className="tab-stage pt-6" key={current} data-dir={dir}>
        <h2 className="sr-only">{tabLabels[current]}</h2>
        {current === "radar" && (
          <RadarTab
            courseId={id}
            examDate={course.examDate}
            onEditExam={() => setEditing(true)}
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
        {current === "practice" && (
          <PracticeTab course={course} topics={topics} initialTopic={practiceTopic} onGoTo={setTab} />
        )}
        {current === "mocks" && <MocksTab course={course} topics={topics} onGoTo={setTab} />}
        {current === "syllabus" && <SyllabusTab course={course} topics={topics} onChanged={changed} />}
      </div>
    </>
  );
}

function BackToCourses() {
  return (
    <Link href="/courses" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
      <ArrowLeftIcon className="h-4 w-4" /> Courses
    </Link>
  );
}

/** The course title. It shares a view-transition name with the title on the course card, so
 * opening a course morphs the card's title into this heading. */
function CourseTitle({ id, title }) {
  return (
    <ViewTransition name={`course-title-${id}`} share="morph" default="none">
      <PenTitle className="mt-1 text-[28px] leading-tight tracking-[-0.015em] sm:text-[32px]">
        {title}
      </PenTitle>
    </ViewTransition>
  );
}
