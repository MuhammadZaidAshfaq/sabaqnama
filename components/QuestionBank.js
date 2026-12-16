"use client";

import { Tick } from "@/components/Glyphs";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApi, api, typeLabel, paperTitle } from "@/lib/client";
import { useToast } from "@/components/Toast";
import { SlideOverDrawer } from "@/components/SlideOverDrawer";
import { TutorPanel } from "@/components/TutorPanel";
import { Badge, Input, Select, Button, ErrorBlock, LoadingBlock, EmptyState } from "@/components/ui";
import { SearchIcon, StackIcon, CheckIcon, SparkIcon } from "@/components/icons";
import { MathText } from "@/components/MathText";

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// Numerical-style questions get a coral edge, everything else an emerald one.
const accentFor = (type) =>
  type === "numerical" || type === "derivation" ? "border-l-pen" : "border-l-brand";

/**
 * One floating question card. A scanned question opens the drawer (tag review, tutor);
 * an AI practice question opens its practice page, where it can be answered and marked.
 */
function QuestionCard({ q, showCourse, onOpen }) {
  const practice = q.kind === "practice";
  const lowConfidence = q.topicId && !q.reviewed && q.tagConfidence != null && q.tagConfidence < 0.6;
  const className = `glass bg-dots block w-full rounded-xl border-l-4 px-4 py-3.5 text-left transition-transform hover:-translate-y-0.5 motion-reduce:transition-none sm:px-5 ${practice ? "border-l-marker" : accentFor(q.questionType)}`;
  const body = (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-3">
        {practice ? (
          <span className="inline-flex items-center gap-1 rounded bg-marker-soft px-1.5 py-0.5 font-medium text-brand">
            <SparkIcon className="h-3.5 w-3.5" /> AI practice
          </span>
        ) : (
          <span className="rounded bg-ink/10 px-1.5 py-0.5 font-mono font-medium text-ink-2">{q.number}</span>
        )}
        {showCourse && <span className="font-mono">{q.courseCode} ·</span>}
        <span>
          {practice
            ? "Written in your examiner’s style"
            : `${q.paperUniversity ? `${q.paperUniversity} · ` : ""}${paperTitle(q.paperTerm, q.paperYear, q.paperExamType)}`}
        </span>
        {q.marks != null && (
          <span className="ml-auto rounded bg-marker-soft px-1.5 py-0.5 font-mono text-brand">
            [{q.marks}]
          </span>
        )}
      </div>
      <p className="mt-1.5 line-clamp-3 text-[15.5px] leading-snug">
        <MathText text={q.text} />
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {q.topicName ? <Badge tone="ink">{q.topicName}</Badge> : <Badge tone="warm">Untagged</Badge>}
        <Badge tone="outline">{typeLabel[q.questionType]}</Badge>
        {q.reviewed && !practice && (
          <span className="inline-flex items-center gap-0.5 text-[13px] text-moss">
            <CheckIcon className="h-3.5 w-3.5" /> reviewed
          </span>
        )}
        {lowConfidence && <span className="text-[13px] text-[#b8341a]">check this tag</span>}
        {practice && <span className="ml-auto text-[13px] font-medium text-brand">Answer it →</span>}
      </div>
    </>
  );
  return practice ? (
    <Link href={`/practice/${q.id}`} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} className={className}>
      {body}
    </button>
  );
}

const SOURCES = [
  ["all", "All"],
  ["papers", "Past papers"],
  ["practice", "AI practice"],
];

/** Slide-over for one question: read it in full, confirm or fix its topic tag, move to the next one. */
function QuestionDrawer({ open, questions, index, onIndex, onClose, onChanged }) {
  const q = questions[index];
  const toast = useToast();
  const [fixing, setFixing] = useState(false);
  const [busy, setBusy] = useState(false);
  const topics = useApi(open && q && fixing ? `/api/courses/${q.courseId}/topics` : null);

  async function saveTopic(topicId, message) {
    setBusy(true);
    try {
      await api(`/api/questions/${q.id}`, { method: "PATCH", body: { topicId } });
      toast(message);
      setFixing(false);
      onChanged();
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  function go(to) {
    setFixing(false);
    onIndex(to);
  }

  return (
    <SlideOverDrawer
      open={open && Boolean(q)}
      onClose={onClose}
      title={q ? `Question ${q.number}` : ""}
      footer={
        <>
          <Button variant="secondary" size="sm" disabled={index <= 0} onClick={() => go(index - 1)}>
            ← Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={index >= questions.length - 1}
            onClick={() => go(index + 1)}
          >
            Next →
          </Button>
        </>
      }
    >
      {q && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="outline">{typeLabel[q.questionType]}</Badge>
            {q.marks != null && <Badge tone="good">[{q.marks}] marks</Badge>}
            <span className="text-[13px] text-ink-3">
              {paperTitle(q.paperTerm, q.paperYear, q.paperExamType)}
            </span>
          </div>
          <p className="whitespace-pre-wrap text-[16px] leading-relaxed">
            <MathText text={q.text} />
          </p>

          <div className="rounded-xl border border-ink/10 bg-white/60 p-4">
            <div className="text-[13px] font-medium uppercase tracking-wide text-ink-3">
              Was this topic tag right?
            </div>
            <div className="mt-1 font-medium">{q.topicName ?? "Untagged"}</div>
            {fixing ? (
              <div className="mt-3 space-y-2">
                <Select
                  defaultValue={q.topicId ?? ""}
                  onChange={(e) => e.target.value && saveTopic(e.target.value, "Topic fixed")}
                  disabled={busy || !topics.data}
                  aria-label="Correct topic"
                >
                  <option value="">{topics.data ? "Pick the right topic…" : "Loading topics…"}</option>
                  {topics.data?.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
                <Button variant="ghost" size="sm" onClick={() => setFixing(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {q.topicId && (
                  <Button
                    size="sm"
                    loading={busy}
                    onClick={() => saveTopic(q.topicId, "Thanks, marked accurate")}
                  >
                    <Tick className="mr-1 h-3.5 w-3.5" /> Accurate
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => setFixing(true)}>
                  Fix topic
                </Button>
              </div>
            )}
            {q.reviewed && !fixing && (
              <p className="mt-2 text-[13px] text-moss">You have already reviewed this one.</p>
            )}
          </div>

          {/* key={q.id} resets the panel when you move to another question with Prev / Next. */}
          <TutorPanel key={q.id} targetType="question" targetId={q.id} compact />

          <Link
            href={`/papers/${q.paperId}#q-${q.id}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-pen-dark"
          >
            Open in the paper →
          </Link>
        </div>
      )}
    </SlideOverDrawer>
  );
}

export function QuestionBank({ courseId: fixedCourse, topics: fixedTopics }) {
  const [courseId, setCourseId] = useState(fixedCourse ?? "");
  const [topicId, setTopicId] = useState("");
  const [type, setType] = useState("");
  const [source, setSource] = useState("all");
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
    if (source !== "all") p.set("source", source);
    return `/api/questions?${p}`;
  }, [courseId, topicId, type, q, page, source]);
  const { data, error, loading, reload } = useApi(path);
  const [openIndex, setOpenIndex] = useState(null);
  // The drawer steps through scanned questions only; practice cards open their own page.
  const scanned = useMemo(() => (data?.questions ?? []).filter((r) => r.kind !== "practice"), [data]);
  const filtered = Boolean(topicId || type || q || source !== "all" || (!fixedCourse && courseId));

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

      <div role="radiogroup" aria-label="Where the questions come from" className="flex flex-wrap gap-1.5">
        {SOURCES.map(([value, label]) => {
          const n =
            value === "all"
              ? data?.counts && data.counts.papers + data.counts.practice
              : data?.counts?.[value];
          const on = source === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setSource(value);
                setPage(1);
              }}
              className={`chip-glass rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-colors ${on ? "is-on" : ""}`}
            >
              {label}
              {source === "all" && n != null && (
                <span className="ml-1.5 font-mono text-[12px] opacity-70">{n}</span>
              )}
            </button>
          );
        })}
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
            Every question from every paper you scan, and every AI practice question you make, lands here,
            searchable and tagged by topic.
          </EmptyState>
        )
      ) : (
        <>
          <div className="flex items-center justify-between text-[14px] text-ink-3">
            <span>
              {data.total} question{data.total === 1 ? "" : "s"}
            </span>
            {loading && <span>Updating…</span>}
          </div>
          <div className="space-y-3">
            {data.questions.map((row) => (
              <QuestionCard
                key={row.id}
                q={row}
                showCourse={!fixedCourse && !courseId}
                onOpen={() => setOpenIndex(scanned.indexOf(row))}
              />
            ))}
          </div>
          <QuestionDrawer
            questions={scanned}
            index={openIndex ?? 0}
            onIndex={setOpenIndex}
            onClose={() => setOpenIndex(null)}
            onChanged={reload}
            open={openIndex != null}
          />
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
              <span className="font-mono text-[13px] text-ink-3">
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
