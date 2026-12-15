"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApi, api, typeLabel, formatDate, plural } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import { CLASS_NAMES, LEVEL_BY_ID, isCambridge } from "@/lib/catalog";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmButton,
  ErrorBlock,
  Field,
  LoadingBlock,
  Modal,
  Select,
} from "@/components/ui";
import { ArrowLeftIcon, ExternalIcon } from "@/components/icons";
import { MathText } from "@/components/MathText";

const REASONS = [
  { value: "wrong-details", label: "Wrong board, class, subject or year" },
  { value: "not-a-paper", label: "Not a real past paper" },
  { value: "unreadable", label: "Pages are unreadable" },
  { value: "duplicate", label: "Duplicate of another paper" },
];

function backHref(p) {
  const qs = isCambridge(p.level)
    ? { level: p.level, subject: p.subjectId }
    : { level: p.level, class: p.classGrade, board: p.boardId, subject: p.subjectId };
  return `/library?${new URLSearchParams(qs)}`;
}

export function LibraryPaperView({ id }) {
  const router = useRouter();
  const { data, error, loading, reload } = useApi(`/api/library/${id}`);
  const [practising, setPractising] = useState(false);
  const [reporting, setReporting] = useState(false);

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  const { paper, subject, board, questions } = data;
  const cambridge = isCambridge(paper.level);

  return (
    <div>
      <Link
        href={backHref(paper)}
        className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink"
      >
        <ArrowLeftIcon className="h-4 w-4" /> {subject.name} papers
      </Link>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="font-mono text-[13px] text-ink-3">
            {cambridge
              ? `${LEVEL_BY_ID[paper.level].long} · ${subject.code}`
              : `${CLASS_NAMES[paper.classGrade]} · ${board.short}`}
          </div>
          <h1 className="mt-1 font-display text-[28px] leading-tight tracking-[-0.015em] sm:text-[32px]">
            {subject.name} ·{" "}
            {cambridge
              ? paper.session === "june"
                ? "May/June"
                : "Oct/Nov"
              : paper.session === "annual"
                ? "Annual"
                : "Supplementary"}{" "}
            {paper.year}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[14.5px] text-ink-2">
            {paper.paperCode && (
              <Badge tone="outline">{cambridge ? `Paper ${paper.paperCode}` : paper.paperCode}</Badge>
            )}
            <span>
              {plural(paper.questionCount, "question")}
              {paper.totalMarks ? ` · ${paper.totalMarks} marks` : ""}
            </span>
            <span className="text-ink-3">
              {paper.mine ? "Added by you" : "Shared by a student"} on {formatDate(paper.createdAt)}
            </span>
            {cambridge && <Badge tone="neutral">Private to you</Badge>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button onClick={() => setPractising(true)}>Practise this paper</Button>
          {paper.mine ? (
            <ConfirmButton
              size="md"
              label="Delete"
              onConfirm={async () => {
                await api(`/api/library/${paper.id}`, { method: "DELETE" });
                router.push(backHref(paper));
              }}
            />
          ) : (
            !cambridge && (
              <Button variant="ghost" onClick={() => setReporting(true)} disabled={paper.reported}>
                {paper.reported ? "Reported" : "Report a problem"}
              </Button>
            )
          )}
        </div>
      </div>

      {paper.hidden && (
        <Alert className="mt-4">
          Several students reported this paper, so it’s hidden from the library. Only you can still see it.
        </Alert>
      )}
      {paper.legibility === "fair" && (
        <Alert tone="warn" className="mt-4">
          Some words were hard to read — check questions against the page photos.
        </Alert>
      )}
      {board && (
        <p className="mt-4 text-[14px] text-ink-3">
          {board.name}.{" "}
          <a
            href={board.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 underline underline-offset-4"
          >
            Official website <ExternalIcon className="h-3 w-3" />
          </a>
        </p>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[200px_1fr]">
        {paper.pageCount > 0 && (
          <aside className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {Array.from({ length: paper.pageCount }, (_, i) => (
              <a
                key={i}
                href={`/api/library/${paper.id}/file?i=${i}`}
                target="_blank"
                rel="noreferrer"
                className="block shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/library/${paper.id}/file?i=${i}`}
                  alt={`Page ${i + 1} of ${paper.label}`}
                  className="h-40 w-28 rounded-lg border border-line bg-card object-cover lg:h-auto lg:w-full"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <span className="mt-1 block text-center font-mono text-[12px] text-ink-3">page {i + 1}</span>
              </a>
            ))}
          </aside>
        )}
        <ol className={`space-y-3 ${paper.pageCount > 0 ? "" : "lg:col-span-2"}`}>
          {questions.map((q) => (
            <li key={q.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[14px] text-ink">{q.number}</span>
                  <Badge tone="outline">{typeLabel[q.questionType] ?? q.questionType}</Badge>
                  {q.marks != null && (
                    <span className="font-mono text-[13px] text-ink-3">[{q.marks} marks]</span>
                  )}
                </div>
                <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed">
                  <MathText text={q.text} />
                </p>
              </Card>
            </li>
          ))}
        </ol>
      </div>

      <PractiseModal open={practising} paper={paper} onClose={() => setPractising(false)} />
      <ReportModal
        open={reporting}
        paperId={paper.id}
        onClose={() => setReporting(false)}
        onReported={reload}
      />
    </div>
  );
}

function PractiseModal({ open, paper, onClose }) {
  const router = useRouter();
  const { refreshCredits } = useShell();
  const { data } = useApi(open ? "/api/courses" : null);
  const [courseId, setCourseId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      const res = await api(`/api/library/${paper.id}/add`, {
        method: "POST",
        body: { courseId: courseId || null },
      });
      refreshCredits();
      router.push(`/papers/${res.paperId}`);
    } catch (err) {
      if (err.status === 409 && err.data?.paperId) router.push(`/papers/${err.data.paperId}`);
      else {
        setError(err.message);
        setBusy(false);
      }
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title="Practise this paper"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={go} loading={busy}>
            Add to course
          </Button>
        </>
      }
    >
      <p className="text-[15px] text-ink-2">
        The questions are copied into a course, so they count on your Exam Radar and you can build mock exams
        and get step-by-step help on them.
      </p>
      <Field
        label="Course"
        htmlFor="practise-course"
        className="mt-4"
        hint="If the course has a syllabus, the questions are tagged to it (1 AI credit)."
      >
        <Select
          id="practise-course"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          disabled={busy}
        >
          <option value="">New course for this subject</option>
          {(data?.courses ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {c.title}
            </option>
          ))}
        </Select>
      </Field>
      {error && <Alert className="mt-3">{error}</Alert>}
    </Modal>
  );
}

function ReportModal({ open, paperId, onClose, onReported }) {
  const [reason, setReason] = useState(REASONS[0].value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title="Report a problem"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="pen"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await api(`/api/library/${paperId}/report`, { method: "POST", body: { reason } });
                onClose();
                onReported();
              } catch (err) {
                setError(err.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Send report
          </Button>
        </>
      }
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 text-[15px] text-ink-2">What’s wrong with this paper?</legend>
        {REASONS.map((r) => (
          <label key={r.value} className="flex items-center gap-2.5 text-[15px]">
            <input
              type="radio"
              name="reason"
              value={r.value}
              checked={reason === r.value}
              onChange={() => setReason(r.value)}
            />
            {r.label}
          </label>
        ))}
      </fieldset>
      <p className="mt-3 text-[13.5px] text-ink-3">
        A paper reported by 3 students is hidden from the library.
      </p>
      {error && <Alert className="mt-3">{error}</Alert>}
    </Modal>
  );
}
