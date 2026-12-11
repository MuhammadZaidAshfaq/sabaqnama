"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApi, typeLabel, examLabel, paperTitle } from "@/lib/client";
import { Card, Badge, Input, Select, Button, ErrorBlock, LoadingBlock, EmptyState } from "@/components/ui";
import { SearchIcon, StackIcon, CheckIcon } from "@/components/icons";

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function QuestionRow({ q, showCourse }) {
  const lowConfidence = q.topicId && !q.reviewed && q.tagConfidence != null && q.tagConfidence < 0.6;
  return (
    <Link
      href={`/papers/${q.paperId}#q-${q.id}`}
      className="block px-4 py-3.5 transition-colors hover:bg-paper sm:px-5"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-3">
        <span className="font-mono font-medium text-ink-2">{q.number}</span>
        <span>·</span>
        {showCourse && <span className="font-mono">{q.courseCode} ·</span>}
        <span>
          {q.paperUniversity ? `${q.paperUniversity} · ` : ""}
          {paperTitle(q.paperTerm, q.paperYear, q.paperExamType)}
        </span>
        {q.marks != null && <span className="ml-auto font-mono">[{q.marks}]</span>}
      </div>
      <p className="mt-1 line-clamp-3 text-[14.5px] leading-snug">{q.text}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {q.topicName ? <Badge tone="ink">{q.topicName}</Badge> : <Badge tone="warm">Untagged</Badge>}
        <Badge tone="outline">{typeLabel[q.questionType]}</Badge>
        {q.reviewed && (
          <span className="inline-flex items-center gap-0.5 text-[12px] text-moss">
            <CheckIcon className="h-3.5 w-3.5" /> reviewed
          </span>
        )}
        {lowConfidence && <span className="text-[12px] text-[#b8341a]">check this tag</span>}
      </div>
    </Link>
  );
}

export function QuestionBank({ courseId: fixedCourse, topics: fixedTopics }) {
  const [courseId, setCourseId] = useState(fixedCourse ?? "");
  const [topicId, setTopicId] = useState("");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());

  const courses = useApi(fixedCourse ? null : "/api/courses");
  const courseTopics = useApi(!fixedCourse && courseId ? `/api/courses/${courseId}/topics` : null);
  const topics = fixedTopics ?? (courseId ? (courseTopics.data?.topics ?? []) : []);

  const path = useMemo(() => {
    const p = new URLSearchParams({ page: String(page) });
    if (courseId) p.set("courseId", courseId);
    if (topicId) p.set("topicId", topicId);
    if (type) p.set("type", type);
    if (q) p.set("q", q);
    return `/api/questions?${p}`;
  }, [courseId, topicId, type, q, page]);
  const { data, error, loading, reload } = useApi(path);
  const filtered = Boolean(topicId || type || q || (!fixedCourse && courseId));

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_0.8fr]">
        <div className="relative sm:col-span-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search question text…"
            className="pl-9"
            maxLength={100}
            aria-label="Search questions"
          />
        </div>
        {!fixedCourse && (
          <Select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setTopicId("");
              setPage(1);
            }}
            aria-label="Course"
          >
            <option value="">All courses</option>
            {courses.data?.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.title}
              </option>
            ))}
          </Select>
        )}
        <Select
          value={topicId}
          onChange={(e) => {
            setTopicId(e.target.value);
            setPage(1);
          }}
          disabled={!topics.length}
          aria-label="Topic"
        >
          <option value="">{topics.length ? "All topics" : "Pick a course for topics"}</option>
          <option value="untagged">Untagged only</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          aria-label="Question type"
        >
          <option value="">All types</option>
          {Object.entries(typeLabel).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </div>

      {loading && !data ? (
        <LoadingBlock label="Loading questions…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : data.total === 0 ? (
        filtered ? (
          <EmptyState title="No matching questions">Try a different word or clear a filter.</EmptyState>
        ) : (
          <EmptyState icon={<StackIcon className="h-9 w-9" />} title="Your question bank is empty">
            Every question from every paper you scan lands here, searchable and tagged by topic.
          </EmptyState>
        )
      ) : (
        <>
          <div className="flex items-center justify-between text-[13px] text-ink-3">
            <span>
              {data.total} question{data.total === 1 ? "" : "s"}
            </span>
            {loading && <span>Updating…</span>}
          </div>
          <Card className="divide-y divide-line overflow-hidden">
            {data.questions.map((row) => (
              <QuestionRow key={row.id} q={row} showCourse={!fixedCourse && !courseId} />
            ))}
          </Card>
          {data.pageCount > 1 && (
            <div className="flex items-center justify-between">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="font-mono text-[12px] text-ink-3">
                page {data.page} of {data.pageCount}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= data.pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
