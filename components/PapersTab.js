"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { celebrate } from "@/lib/feel";
import { useApi, api, compressImage, paperTitle, plural, sourceLine, TERM_OPTIONS } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  Button,
  Card,
  Badge,
  Field,
  Select,
  Input,
  Alert,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  ConfirmButton,
  Burst,
} from "@/components/ui";
import { CameraIcon, FileIcon, ArrowRightIcon } from "@/components/icons";

const MAX_BYTES = 4 * 1024 * 1024;
const STAGES = [
  "Uploading pages",
  "Reading every question",
  "Matching questions to your syllabus",
  "Saving to your question bank",
];

/**
 * While the AI reads a paper (15–40 s), the first page is shown being swept by a scan line and
 * blank question slips lift off it, with the real step names alongside. Decorative only: the
 * slips carry no content, and the steps advance on a timer, not on server events.
 */
function ProcessingPanel({ preview }) {
  const [stage, setStage] = useState(0);
  const [slips, setSlips] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStage((s) => Math.min(STAGES.length - 1, s + 1)), 7000);
    const u = setInterval(() => setSlips((n) => Math.min(5, n + 1)), 2600);
    return () => {
      clearInterval(t);
      clearInterval(u);
    };
  }, []);
  return (
    <div
      className="grid gap-4 rounded-xl border border-line bg-paper p-4 sm:grid-cols-[150px_1fr]"
      role="status"
      aria-live="polite"
    >
      <div className="relative mx-auto aspect-[3/4] w-[150px] overflow-hidden rounded-lg border border-line bg-card shadow-card">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local blob: preview, not a remote image
          <img src={preview} alt="" className="h-full w-full object-cover opacity-90" />
        ) : (
          <div className="ruled h-full w-full" />
        )}
        <span
          aria-hidden="true"
          className="scan-sweep absolute inset-x-0 top-1/2 h-[3px] bg-pen shadow-[0_0_14px_4px_rgb(255_90_54/0.45)]"
        />
        <div className="absolute inset-x-2 bottom-2 flex flex-col-reverse gap-1" aria-hidden="true">
          {Array.from({ length: slips }, (_, i) => (
            <span
              key={i}
              className="slip-lift block h-3 rounded bg-white/95 shadow-sm"
              style={{ width: `${62 + ((i * 17) % 34)}%`, "--r": `${i % 2 ? 2.5 : -2.5}deg` }}
            />
          ))}
        </div>
      </div>
      <div className="min-w-0 self-center">
        <ol className="space-y-2">
          {STAGES.map((label, i) => (
            <li
              key={label}
              className={`flex items-center gap-2.5 text-[14.5px] ${i > stage ? "text-ink-3" : "text-ink"}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] ${i < stage ? "border-moss bg-moss text-white" : i === stage ? "border-pen text-pen" : "border-line-2"}`}
                aria-hidden="true"
              >
                {i < stage ? (
                  <svg
                    viewBox="0 0 12 12"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2.5 6.5l2.2 2.2L9.5 3.8" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <span className={i === stage ? "font-medium" : ""}>
                {label}
                {i === stage ? "…" : ""}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[13.5px] text-ink-3">Usually 15–40 seconds. Keep this tab open.</p>
      </div>
    </div>
  );
}

function Uploader({ course, onDone }) {
  const { refreshCredits, user } = useShell();
  const inputRef = useRef(null);
  const thisYear = new Date().getFullYear();
  const [meta, setMeta] = useState({
    term: "Fall",
    year: String(thisYear - 1),
    examType: course.examType,
    heldOn: "",
  });
  // null = "not typed yet": show the student's own university from their profile
  const [university, setUniversity] = useState(null);
  const uniValue = university ?? user?.university ?? "";
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => () => files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview)), [files]);

  async function addFiles(list) {
    setResult(null);
    setPreparing(true);
    const picked = [];
    for (const raw of list) {
      const file = await compressImage(raw);
      picked.push({
        file,
        preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        id: `${raw.name}-${raw.size}-${Math.random()}`,
      });
    }
    setFiles((f) => [...f, ...picked].slice(0, 5));
    setPreparing(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  const total = files.reduce((s, f) => s + f.file.size, 0);
  const hasPdf = files.some((f) => f.file.type === "application/pdf");
  const clientError =
    total > MAX_BYTES
      ? "These files are over 4 MB together. Remove a page or use smaller photos."
      : hasPdf && files.length > 1
        ? "Upload either one PDF or up to 5 photos — not both."
        : null;

  async function submit(e) {
    e.preventDefault();
    if (!files.length || clientError) return;
    const form = new FormData();
    form.set("courseId", course.id);
    form.set("term", meta.term);
    form.set("year", meta.year);
    form.set("examType", meta.examType);
    form.set("university", uniValue.trim());
    if (meta.heldOn) form.set("heldOn", meta.heldOn);
    files.forEach((f) => form.append("files", f.file));
    setBusy(true);
    setResult(null);
    try {
      const res = await api("/api/papers", { method: "POST", form });
      setResult({ ok: true, paper: res.paper, count: res.questionCount, legibility: res.legibility });
      setFiles([]);
      celebrate();
    } catch (err) {
      setResult({ ok: false, message: err.message });
    } finally {
      setBusy(false);
      refreshCredits();
      onDone();
    }
  }

  return (
    <Card className="p-5">
      <h3 className="font-display text-[22px] leading-tight">Scan a past paper</h3>
      <p className="mt-0.5 text-[14px] text-ink-3">
        Up to 5 photos (one per page) or one PDF · uses 2 AI credits
      </p>

      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Term" htmlFor="term">
            <Select
              id="term"
              value={meta.term}
              onChange={(e) => setMeta({ ...meta, term: e.target.value })}
              disabled={busy}
            >
              {TERM_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Year" htmlFor="year">
            <Input
              id="year"
              type="number"
              inputMode="numeric"
              min="2000"
              max={thisYear + 1}
              value={meta.year}
              onChange={(e) => setMeta({ ...meta, year: e.target.value })}
              disabled={busy}
            />
          </Field>
          <Field label="Exam" htmlFor="examType">
            <Select
              id="examType"
              value={meta.examType}
              onChange={(e) => setMeta({ ...meta, examType: e.target.value })}
              disabled={busy}
            >
              <option value="final">Final</option>
              <option value="mid">Mid</option>
              <option value="quiz">Quiz</option>
            </Select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
          <Field label="University" htmlFor="university" hint="Which university set this paper">
            <Input
              id="university"
              value={uniValue}
              onChange={(e) => setUniversity(e.target.value)}
              maxLength={80}
              placeholder="e.g. University of Lahore"
              disabled={busy}
            />
          </Field>
          <Field label="Exam date" htmlFor="heldOn" hint="Optional — when it was held">
            <Input
              id="heldOn"
              type="date"
              value={meta.heldOn}
              onChange={(e) => setMeta({ ...meta, heldOn: e.target.value })}
              disabled={busy}
            />
          </Field>
        </div>

        {busy ? (
          <ProcessingPanel preview={files[0]?.preview ?? null} />
        ) : (
          <>
            <label
              htmlFor="paper-files"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addFiles([...e.dataTransfer.files]);
              }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line-2 bg-paper px-4 py-7 text-center transition-colors hover:border-ink-3"
            >
              <CameraIcon className="h-7 w-7 text-ink-3" />
              <span className="mt-2 text-sm font-medium">
                {preparing ? "Preparing photos…" : "Take photos or choose files"}
              </span>
              <span className="mt-0.5 text-[13.5px] text-ink-3">
                JPG, PNG, WEBP or PDF · flat, well-lit, whole page in frame
              </span>
              <input
                ref={inputRef}
                id="paper-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="sr-only"
                onChange={(e) => addFiles([...e.target.files])}
              />
            </label>

            {files.length > 0 && (
              <div>
                <div className="flex flex-wrap gap-2">
                  {files.map((f, i) => (
                    <div key={f.id} className="relative">
                      {f.preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={f.preview}
                          alt={`Page ${i + 1}`}
                          className="h-24 w-[72px] rounded-md border border-line object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-[72px] flex-col items-center justify-center rounded-md border border-line bg-paper text-[12px] text-ink-2">
                          <FileIcon className="h-6 w-6" /> PDF
                        </div>
                      )}
                      <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1 font-mono text-[11px] text-white">
                        {i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFiles((all) => all.filter((x) => x.id !== f.id))}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[13px] text-white"
                        aria-label={`Remove page ${i + 1}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <p className="mt-2 font-mono text-[13px] text-ink-3">
                  {files.length} file{files.length === 1 ? "" : "s"} · {(total / 1024 / 1024).toFixed(1)} MB
                  of 4 MB
                </p>
              </div>
            )}
          </>
        )}

        {clientError && <Alert>{clientError}</Alert>}
        {result && !result.ok && <Alert>{result.message}</Alert>}
        {result?.ok && (
          <div className="relative">
            <Burst />
            <Alert tone="success">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Found <strong>{result.count}</strong> questions in{" "}
                  {paperTitle(result.paper.term, result.paper.year, result.paper.examType)}.
                  {result.legibility === "fair" && " Some words were hard to read — please review."}
                </span>
                <Link
                  href={`/papers/${result.paper.id}`}
                  className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
                >
                  Review questions <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Alert>
          </div>
        )}

        {!busy && (
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={!files.length || Boolean(clientError) || preparing}
          >
            Scan paper
          </Button>
        )}
      </form>
    </Card>
  );
}

export function PapersTab({ course, topics, onGoTo, onChanged }) {
  const { refreshCredits } = useShell();
  const { data, error, loading, reload } = useApi(`/api/papers?courseId=${course.id}`);
  const [retrying, setRetrying] = useState(null);
  const [rowError, setRowError] = useState(null);

  if (topics.length < 3)
    return (
      <EmptyState
        title="Add syllabus topics first"
        action={<Button onClick={() => onGoTo("syllabus")}>Go to syllabus</Button>}
      >
        Sabaqnama tags each question with a syllabus topic, so it needs at least 3 topics before you scan
        papers.
      </EmptyState>
    );

  async function retry(id) {
    setRetrying(id);
    setRowError(null);
    try {
      await api(`/api/papers/${id}/retry`, { method: "POST" });
    } catch (e) {
      setRowError(e.message);
    } finally {
      setRetrying(null);
      refreshCredits();
      reload();
      onChanged();
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      {course.isSample ? (
        <Card className="p-5">
          <h3 className="font-display text-[22px] leading-tight">This is the sample course</h3>
          <p className="mt-1 text-sm text-ink-2">
            Its five papers were written by hand to show how Sabaqnama works. Create your own course to scan
            real papers.
          </p>
        </Card>
      ) : (
        <Uploader
          course={course}
          onDone={() => {
            reload();
            onChanged();
          }}
        />
      )}

      <div>
        <h3 className="mb-3 font-display text-[22px] leading-tight">Papers in this course</h3>
        {rowError && <Alert className="mb-3">{rowError}</Alert>}
        {loading && !data ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock error={error} onRetry={reload} />
        ) : data.papers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-2 px-4 py-8 text-center text-sm text-ink-3">
            No papers yet. Your scanned papers will appear here.
          </p>
        ) : (
          <Card className="divide-y divide-line">
            {data.papers.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{paperTitle(p.term, p.year, p.examType)}</div>
                  {sourceLine(p.university, p.heldOn) && (
                    <div className="text-[13.5px] text-ink-2">{sourceLine(p.university, p.heldOn)}</div>
                  )}
                  <div className="text-[13.5px] text-ink-3">
                    {p.status === "failed" ? (
                      <span className="text-pen-dark">{p.errorMessage}</span>
                    ) : (
                      <>
                        {plural(p.questionCount, "question")}
                        {p.totalMarks ? ` · ${p.totalMarks} marks` : ""}
                        {p.pageCount ? ` · ${p.pageCount} page${p.pageCount === 1 ? "" : "s"}` : ""}
                      </>
                    )}
                  </div>
                </div>
                {p.status === "ready" && <Badge tone="good">Ready</Badge>}
                {p.status === "processing" && <Badge tone="warm">Processing</Badge>}
                {p.status === "failed" && <Badge tone="hot">Failed</Badge>}
                <div className="flex items-center gap-1">
                  {p.status === "failed" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={retrying === p.id}
                      onClick={() => retry(p.id)}
                    >
                      Retry
                    </Button>
                  ) : (
                    <Link
                      href={`/papers/${p.id}`}
                      className="rounded-lg px-3 py-1.5 text-[14px] font-medium hover:bg-paper-2"
                    >
                      Review
                    </Link>
                  )}
                  <ConfirmButton
                    label="Delete"
                    onConfirm={async () => {
                      await api(`/api/papers/${p.id}`, { method: "DELETE" });
                      reload();
                      onChanged();
                    }}
                  />
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
