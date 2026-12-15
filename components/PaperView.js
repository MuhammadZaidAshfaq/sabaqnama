"use client";

import Link from "next/link";
import { useState } from "react";
import { useApi, api, typeLabel, plural, sourceLine, TERM_OPTIONS } from "@/lib/client";
import { TutorPanel } from "@/components/TutorPanel";
import {
  Badge,
  Button,
  Card,
  Select,
  Input,
  Textarea,
  Alert,
  ErrorBlock,
  LoadingBlock,
  ConfirmButton,
  Field,
} from "@/components/ui";
import { ArrowLeftIcon, CheckIcon } from "@/components/icons";
import { MathText } from "@/components/MathText";

function QuestionCard({ q, topics, onUpdated, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    number: q.number,
    text: q.text,
    marks: q.marks ?? "",
    questionType: q.questionType,
  });
  const low = q.topicId && !q.reviewed && q.tagConfidence != null && q.tagConfidence < 0.6;

  async function patch(body) {
    setBusy(true);
    setError(null);
    try {
      const { question } = await api(`/api/questions/${q.id}`, { method: "PATCH", body });
      onUpdated(question);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card id={`q-${q.id}`} className={`scroll-mt-24 p-4 sm:p-5 ${low ? "border-warm" : ""}`}>
      <div className="flex items-center gap-2 text-[13.5px]">
        <span className="font-mono font-medium text-ink">{q.number}</span>
        <Badge tone="outline">{typeLabel[q.questionType]}</Badge>
        {q.marks != null && <span className="font-mono text-ink-3">[{q.marks} marks]</span>}
        <span className="ml-auto">
          {q.reviewed ? (
            <span className="inline-flex items-center gap-1 text-moss">
              <CheckIcon className="h-4 w-4" /> Reviewed
            </span>
          ) : low ? (
            <span className="text-[#b8341a]">Low confidence — please check</span>
          ) : null}
        </span>
      </div>

      {editing ? (
        <form
          className="mt-3 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await patch({
              number: draft.number,
              text: draft.text,
              marks: draft.marks === "" ? null : Number(draft.marks),
              questionType: draft.questionType,
            });
            if (ok) setEditing(false);
          }}
        >
          <Field label="Question text" htmlFor={`text-${q.id}`}>
            <Textarea
              id={`text-${q.id}`}
              value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              maxLength={4000}
            />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Number" htmlFor={`num-${q.id}`}>
              <Input
                id={`num-${q.id}`}
                value={draft.number}
                onChange={(e) => setDraft({ ...draft, number: e.target.value })}
                maxLength={16}
              />
            </Field>
            <Field label="Marks" htmlFor={`marks-${q.id}`}>
              <Input
                id={`marks-${q.id}`}
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={draft.marks}
                onChange={(e) => setDraft({ ...draft, marks: e.target.value })}
              />
            </Field>
            <Field label="Type" htmlFor={`type-${q.id}`}>
              <Select
                id={`type-${q.id}`}
                value={draft.questionType}
                onChange={(e) => setDraft({ ...draft, questionType: e.target.value })}
              >
                {Object.entries(typeLabel).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-2">
            <Button size="sm" type="submit" loading={busy}>
              Save
            </Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed">
          <MathText text={q.text} />
        </p>
      )}

      {!editing && (
        <div className="mt-4 flex flex-col gap-2 border-t border-dashed border-line-2 pt-3 sm:flex-row sm:items-center">
          <label htmlFor={`topic-${q.id}`} className="text-[13.5px] font-medium text-ink-3 sm:w-12">
            Topic
          </label>
          <Select
            id={`topic-${q.id}`}
            value={q.topicId ?? ""}
            disabled={busy}
            onChange={(e) => patch({ topicId: e.target.value || null })}
            className="sm:max-w-xs"
          >
            <option value="">Untagged</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-1 sm:ml-auto">
            {!q.reviewed && (
              <Button
                size="sm"
                variant="secondary"
                loading={busy}
                onClick={() => patch({ topicId: q.topicId })}
              >
                <CheckIcon className="h-4 w-4" /> Looks right
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <ConfirmButton
              onConfirm={async () => {
                await api(`/api/questions/${q.id}`, { method: "DELETE" });
                onDeleted(q.id);
              }}
            />
          </div>
        </div>
      )}
      {error && !editing && <Alert className="mt-3">{error}</Alert>}
      {!editing && (
        <div className="mt-2">
          <TutorPanel targetType="question" targetId={q.id} compact />
        </div>
      )}
    </Card>
  );
}

function PaperDetailsForm({ paper, onSaved, onCancel }) {
  const [v, setV] = useState({
    term: paper.term,
    year: String(paper.year),
    examType: paper.examType,
    university: paper.university ?? "",
    heldOn: paper.heldOn ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <form
      className="glass space-y-3 rounded-xl p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await api(`/api/papers/${paper.id}`, {
            method: "PATCH",
            body: { ...v, year: Number(v.year) },
          });
          onSaved(res.paper);
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      }}
    >
      <div className="grid grid-cols-3 gap-2">
        <Field label="Term" htmlFor="d-term">
          <Select id="d-term" value={v.term} onChange={set("term")}>
            {TERM_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Year" htmlFor="d-year">
          <Input id="d-year" type="number" value={v.year} onChange={set("year")} />
        </Field>
        <Field label="Exam" htmlFor="d-exam">
          <Select id="d-exam" value={v.examType} onChange={set("examType")}>
            <option value="final">Final</option>
            <option value="mid">Mid</option>
            <option value="quiz">Quiz</option>
          </Select>
        </Field>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr]">
        <Field label="University" htmlFor="d-uni">
          <Input id="d-uni" value={v.university} onChange={set("university")} maxLength={80} />
        </Field>
        <Field label="Exam date" htmlFor="d-held">
          <Input id="d-held" type="date" value={v.heldOn} onChange={set("heldOn")} />
        </Field>
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="flex gap-2">
        <Button size="sm" type="submit" loading={busy}>
          Save details
        </Button>
        <Button size="sm" variant="ghost" type="button" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function PaperView({ id }) {
  const [editingDetails, setEditingDetails] = useState(false);
  const { data, error, loading, reload, setData } = useApi(`/api/papers/${id}`);

  if (loading && !data) return <LoadingBlock label="Opening paper…" />;
  if (error)
    return (
      <div className="space-y-4">
        <Link href="/courses" className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
          <ArrowLeftIcon className="h-4 w-4" /> Courses
        </Link>
        <ErrorBlock error={error} onRetry={reload} />
      </div>
    );

  const { paper, course, topics, questions } = data;
  const reviewed = questions.filter((q) => q.reviewed).length;
  const update = (question) =>
    setData((d) => ({ ...d, questions: d.questions.map((x) => (x.id === question.id ? question : x)) }));
  const remove = (qid) => setData((d) => ({ ...d, questions: d.questions.filter((x) => x.id !== qid) }));

  return (
    <>
      <Link
        href={`/courses/${course.id}?tab=papers`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" /> {course.code} papers
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-[14px] text-ink-3">
            {course.code} · {course.title}
          </div>
          <h1 className="mt-1 font-display text-[28px] tracking-[-0.015em] sm:text-[32px]">{paper.label}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[16px] text-ink">
            {sourceLine(paper.university, paper.heldOn) || (
              <span className="text-ink-3">University and date not set</span>
            )}
            <button
              onClick={() => setEditingDetails(true)}
              className="text-[14px] font-medium text-pen-dark hover:text-ink"
            >
              Edit details
            </button>
          </p>
          <p className="mt-1 text-ink-2">
            {plural(questions.length, "question")}
            {paper.totalMarks ? ` · ${paper.totalMarks} marks` : ""}
            {paper.model && paper.model !== "sample" ? ` · read by ${paper.model}` : ""}
          </p>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex justify-between text-[13.5px] text-ink-2">
            <span>Reviewed</span>
            <span className="font-mono">
              {reviewed}/{questions.length}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2">
            <div
              className="h-full rounded-full bg-moss transition-all"
              style={{ width: `${questions.length ? (reviewed / questions.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      </div>

      {editingDetails && (
        <div className="mb-5">
          <PaperDetailsForm
            paper={paper}
            onCancel={() => setEditingDetails(false)}
            onSaved={(p) => {
              setData((d) => ({ ...d, paper: { ...d.paper, ...p } }));
              setEditingDetails(false);
            }}
          />
        </div>
      )}
      {paper.errorMessage && paper.status === "ready" && (
        <Alert tone="warn" className="mb-4">
          {paper.errorMessage}
        </Alert>
      )}
      {paper.status === "failed" && (
        <Alert className="mb-4">{paper.errorMessage} Go back to Papers to retry.</Alert>
      )}

      {paper.libraryPaperId && (
        <Alert tone="info" className="mb-4">
          Copied from the past-paper library.{" "}
          <Link
            href={`/library/${paper.libraryPaperId}`}
            className="font-medium underline underline-offset-4"
          >
            See the original pages
          </Link>
          {questions.length > 0 && questions.every((q) => !q.topicId) && (
            <>
              {" "}
              These questions aren’t tagged yet:{" "}
              {topics.length < 3
                ? "add your syllabus topics to this course, then use Re-tag on the Exam Radar."
                : "use Re-tag on the Exam Radar."}
            </>
          )}
        </Alert>
      )}

      <Alert tone="info" className="mb-5">
        Check each question’s topic. Tap <strong>Looks right</strong> or pick the correct topic — your reviews
        measure the AI’s accuracy, and your corrections teach it for the next paper.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        {paper.pageCount > 0 && (
          <aside className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {Array.from({ length: paper.pageCount }, (_, i) => (
              <a
                key={i}
                href={`/api/papers/${paper.id}/file?i=${i}`}
                target="_blank"
                rel="noreferrer"
                className="block shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/papers/${paper.id}/file?i=${i}`}
                  alt={`Page ${i + 1} of ${paper.label}`}
                  className="h-40 w-28 rounded-lg border border-line bg-card object-cover lg:h-auto lg:w-full"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <span className="mt-1 block text-center font-mono text-[12px] text-ink-3">page {i + 1}</span>
              </a>
            ))}
          </aside>
        )}
        <div className={`space-y-3 ${paper.pageCount > 0 ? "" : "lg:col-span-2"}`}>
          {questions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-2 px-4 py-10 text-center text-sm text-ink-3">
              No questions in this paper.
            </p>
          ) : (
            questions.map((q) => (
              <QuestionCard key={q.id} q={q} topics={topics} onUpdated={update} onDeleted={remove} />
            ))
          )}
        </div>
      </div>
    </>
  );
}
