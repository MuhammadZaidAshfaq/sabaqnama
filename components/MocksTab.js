"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useApi, api, typeLabel, examLabel, paperTitle } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  Button,
  Card,
  Badge,
  Field,
  Select,
  Input,
  Alert,
  ErrorBlock,
  LoadingBlock,
  EmptyState,
} from "@/components/ui";
import { ClockIcon, SearchIcon } from "@/components/icons";
import { MathText } from "@/components/MathText";

const FOCUS = [
  {
    value: "radar",
    title: "Likely topics",
    body: "The biggest questions go to the topics that come back most.",
  },
  { value: "weak", title: "My weak topics", body: "Weighted towards topics where your scores are lowest." },
  { value: "syllabus", title: "Whole syllabus", body: "Every topic gets a turn, in syllabus order." },
];
const DURATIONS = [30, 60, 90, 120, 180];
const defaultDuration = (examType) => (examType === "quiz" ? 30 : examType === "mid" ? 90 : 180);
const durationLabel = (m) =>
  m < 60
    ? `${m} min`
    : m % 60
      ? `${Math.floor(m / 60)} h ${m % 60} min`
      : `${m / 60} hour${m === 60 ? "" : "s"}`;

function GenerateCard({ course, onCreated }) {
  const { refreshCredits } = useShell();
  const [focus, setFocus] = useState("radar");
  const [duration, setDuration] = useState(defaultDuration(course.examType));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const { mock } = await api("/api/mocks", {
        method: "POST",
        body: { mode: "generated", courseId: course.id, focus, durationMinutes: duration },
      });
      onCreated(mock);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    } finally {
      refreshCredits();
    }
  }

  return (
    <Card className="p-5">
      <h3 className="font-display text-[22px] leading-tight">Generate a full mock paper</h3>
      <p className="mt-1 text-[14.5px] text-ink-2">
        Same structure as your latest real paper (question numbers, marks and types), with brand-new questions
        in your examiner’s style. Uses 3 AI credits.
      </p>
      <fieldset className="mt-4 space-y-2">
        <legend className="mb-1.5 text-[14px] font-medium">Focus</legend>
        {FOCUS.map((f) => (
          <label
            key={f.value}
            className={`flex cursor-pointer gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
              focus === f.value ? "border-ink bg-paper" : "border-line-2 hover:bg-paper"
            }`}
          >
            <input
              type="radio"
              name="focus"
              value={f.value}
              checked={focus === f.value}
              onChange={() => setFocus(f.value)}
              className="mt-1 accent-[#123b2c]"
              disabled={busy}
            />
            <span>
              <span className="block text-sm font-medium">{f.title}</span>
              <span className="block text-[14px] text-ink-2">{f.body}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="Time allowed" htmlFor="gen-duration" className="w-40">
          <Select
            id="gen-duration"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            disabled={busy}
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </Select>
        </Field>
        <Button onClick={generate} loading={busy}>
          {busy ? "Setting your paper…" : "Generate paper"}
        </Button>
      </div>
      {busy && <p className="mt-2 text-[13.5px] text-ink-3">Usually 20–50 seconds. Keep this tab open.</p>}
      {error && <Alert className="mt-3">{error}</Alert>}
    </Card>
  );
}

function BuildCard({ course, topics, onCreated }) {
  const { refreshCredits } = useShell();
  const [title, setTitle] = useState(`${course.code} revision paper`);
  const [duration, setDuration] = useState(60);
  const [picked, setPicked] = useState([]);
  const [topicId, setTopicId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const path = useMemo(() => {
    // A custom paper is built from real past questions only, not AI practice.
    const p = new URLSearchParams({ courseId: course.id, page: String(page), source: "papers" });
    if (topicId) p.set("topicId", topicId);
    if (search.trim().length >= 2) p.set("q", search.trim());
    return `/api/questions?${p}`;
  }, [course.id, topicId, search, page]);
  const bank = useApi(path);
  const pickedIds = new Set(picked.map((q) => q.id));
  const totalMarks = picked.reduce((s, q) => s + (q.marks && q.marks > 0 ? q.marks : 5), 0);

  function toggle(q) {
    setError(null);
    if (pickedIds.has(q.id)) setPicked((list) => list.filter((x) => x.id !== q.id));
    else if (picked.length >= 15) setError("A paper can have at most 15 questions.");
    else setPicked((list) => [...list, q]);
  }

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const { mock } = await api("/api/mocks", {
        method: "POST",
        body: {
          mode: "custom",
          courseId: course.id,
          title,
          durationMinutes: duration,
          questionIds: picked.map((q) => q.id),
        },
      });
      onCreated(mock);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    } finally {
      refreshCredits();
    }
  }

  return (
    <Card className="p-5">
      <h3 className="font-display text-[22px] leading-tight">Build your own paper</h3>
      <p className="mt-1 text-[14.5px] text-ink-2">
        Pick real past questions from your bank. The AI writes a marking guide for each, so it can mark your
        answers. Uses 2 AI credits.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_10rem]">
        <Field label="Paper title" htmlFor="b-title">
          <Input
            id="b-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            disabled={busy}
          />
        </Field>
        <Field label="Time allowed" htmlFor="b-duration">
          <Select
            id="b-duration"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            disabled={busy}
          >
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_12rem]">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search your questions…"
            className="pl-9"
            aria-label="Search questions to add"
          />
        </div>
        <Select
          value={topicId}
          onChange={(e) => {
            setTopicId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by topic"
        >
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-2 max-h-80 overflow-y-auto rounded-lg border border-line">
        {bank.loading && !bank.data ? (
          <LoadingBlock label="Loading questions…" />
        ) : bank.error ? (
          <div className="p-3">
            <ErrorBlock error={bank.error} onRetry={bank.reload} />
          </div>
        ) : bank.data.total === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-3">
            No questions match. Scan more papers to grow your bank.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {bank.data.questions.map((q) => (
              <li key={q.id}>
                <label className="flex cursor-pointer gap-3 px-3.5 py-3 hover:bg-paper">
                  <input
                    type="checkbox"
                    checked={pickedIds.has(q.id)}
                    onChange={() => toggle(q)}
                    className="mt-1 h-4 w-4 accent-[#123b2c]"
                    disabled={busy}
                  />
                  <span className="min-w-0">
                    <span className="block text-[13px] text-ink-3">
                      <span className="font-mono text-ink-2">{q.number}</span> ·{" "}
                      {q.paperUniversity ? `${q.paperUniversity} · ` : ""}
                      {paperTitle(q.paperTerm, q.paperYear, q.paperExamType)}
                      {q.marks != null ? ` · ${q.marks} marks` : ""}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-[15px] leading-snug">
                      <MathText text={q.text} />
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {q.topicName && <Badge tone="ink">{q.topicName}</Badge>}
                      <Badge tone="outline">{typeLabel[q.questionType]}</Badge>
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
      {bank.data?.pageCount > 1 && (
        <div className="mt-2 flex items-center justify-between">
          <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="font-mono text-[13px] text-ink-3">
            page {bank.data.page} of {bank.data.pageCount}
          </span>
          <Button
            size="sm"
            variant="ghost"
            disabled={page >= bank.data.pageCount}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-ink-2">
          <strong className="text-ink">{picked.length}</strong> picked · {totalMarks} marks
        </span>
        <Button onClick={create} loading={busy} disabled={!picked.length || title.trim().length < 3}>
          {busy ? "Writing marking guides…" : "Create paper"}
        </Button>
      </div>
      {error && <Alert className="mt-3">{error}</Alert>}
    </Card>
  );
}

export function statusBadge(m) {
  if (m.status === "submitted") {
    const pct = Math.round((m.score / m.totalMarks) * 100);
    return <Badge tone={pct >= 70 ? "good" : pct >= 40 ? "warm" : "hot"}>{pct}%</Badge>;
  }
  if (m.status === "in_progress") return <Badge tone="warm">In progress</Badge>;
  return <Badge tone="outline">Not started</Badge>;
}

export function MocksTab({ course, topics, onGoTo }) {
  const router = useRouter();
  const { data, error, loading, reload } = useApi(`/api/mocks?courseId=${course.id}`);
  const open = (mock) => router.push(`/mocks/${mock.id}`);

  if (topics.length < 3)
    return (
      <EmptyState
        title="Add your syllabus first"
        action={<Button onClick={() => onGoTo("syllabus")}>Add syllabus topics</Button>}
      >
        Mock papers are planned topic by topic, so the course needs at least 3 syllabus topics.
      </EmptyState>
    );

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <GenerateCard course={course} onCreated={open} />
        <BuildCard course={course} topics={topics} onCreated={open} />
      </div>

      <div>
        <h3 className="mb-3 font-display text-[22px] leading-tight">Your mock papers</h3>
        {loading && !data ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock error={error} onRetry={reload} />
        ) : data.mocks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-2 px-4 py-8 text-center text-sm text-ink-3">
            No mock papers yet. Generate one, sit it at home with the timer, and get it marked.
          </p>
        ) : (
          <Card className="divide-y divide-line overflow-hidden">
            {data.mocks.map((m) => (
              <Link
                key={m.id}
                href={`/mocks/${m.id}`}
                className="flex items-center gap-3 px-4 py-3.5 hover:bg-paper sm:px-5"
              >
                <ClockIcon className="h-5 w-5 shrink-0 text-ink-3" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{m.title}</div>
                  <div className="truncate text-[13.5px] text-ink-3">
                    {m.itemCount} questions · {m.totalMarks} marks · {durationLabel(m.durationMinutes)} ·{" "}
                    {m.mode === "generated"
                      ? `modelled on ${m.basedOnLabel}`
                      : "built from your past questions"}
                  </div>
                </div>
                {statusBadge(m)}
              </Link>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

export { durationLabel };
