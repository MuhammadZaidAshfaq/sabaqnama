"use client";

import { useState } from "react";
import { api, useApi, formatDate, plural } from "@/lib/client";
import { Alert, Badge, Button, Card, ErrorBlock, Input, LoadingBlock, PageHeader } from "@/components/ui";

const pct = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const secs = (ms) => (ms == null ? "–" : `${(ms / 1000).toFixed(1)} s`);
const KIND = {
  paper: "Paper scans",
  library: "Library paper scans",
  syllabus: "Syllabus to topics",
  draftSyllabus: "Syllabus drafts",
  retag: "Re-tagging",
  practice: "Practice questions",
  grade: "Marking",
  readAnswer: "Handwritten answers",
  solve: "Tutor",
  mock: "Mock papers",
  mockGuides: "Mock marking guides",
  mockGrade: "Mock marking",
  challenge: "Challenges",
};

function Tile({ label, value, note }) {
  return (
    <Card className="p-4">
      <div className="text-[13px] text-ink-3">{label}</div>
      <div className="mt-1 font-display text-[34px] leading-none">{value}</div>
      {note && <div className="mt-1.5 text-[13px] text-ink-3">{note}</div>}
    </Card>
  );
}

function Overview() {
  const { data, error, loading, reload } = useApi("/api/admin/overview");
  if (loading) return <LoadingBlock label="Loading site numbers…" />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  if (!data) return null;
  const ai = data.ai;
  return (
    <section aria-labelledby="admin-overview">
      <h2 id="admin-overview" className="sr-only">
        Overview
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Students" value={data.users} note={`${data.newUsers} new this week`} />
        <Tile label="Courses" value={data.courses} note="sample courses left out" />
        <Tile label="Papers scanned" value={data.papers} note={`${data.failedPapers} could not be read`} />
        <Tile label="Questions" value={data.questions} note={`${plural(data.attempts, "practice answer")}`} />
        <Tile
          label="AI tagging accuracy"
          value={pct(data.tagging.rate)}
          note={`${data.tagging.agreed} of ${data.tagging.reviewed} reviewed tags kept`}
        />
        <Tile
          label="AI calls today"
          value={ai.calls}
          note={ai.successRate == null ? "no calls yet" : `${ai.successRate}% succeeded`}
        />
        <Tile
          label="AI speed today"
          value={secs(ai.medianMs)}
          note={ai.medianMs == null ? "no calls yet" : `median · 90% under ${secs(ai.p90Ms)}`}
        />
        <Tile
          label="Shared library"
          value={data.library.shared}
          note={`${data.library.reported} reported · ${data.library.hidden} hidden`}
        />
      </div>
      <Card className="mt-4 overflow-x-auto p-4">
        <h3 className="font-display text-[22px]">AI use in the last 24 hours</h3>
        {ai.byKind.length === 0 ? (
          <p className="mt-2 text-sm text-ink-2">No AI calls in the last 24 hours.</p>
        ) : (
          <table className="mt-3 w-full min-w-[420px] text-left text-sm">
            <thead className="text-[13px] text-ink-3">
              <tr>
                <th className="py-1.5 font-medium">Task</th>
                <th className="py-1.5 font-medium">Calls</th>
                <th className="py-1.5 font-medium">Succeeded</th>
              </tr>
            </thead>
            <tbody>
              {ai.byKind.map((k) => (
                <tr key={k.kind} className="border-t border-line">
                  <td className="py-2">{KIND[k.kind] ?? k.kind}</td>
                  <td className="py-2">{k.calls}</td>
                  <td className="py-2">{pct(k.calls ? k.ok / k.calls : null)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {ai.providers.length > 0 && (
          <p className="mt-3 text-[13px] text-ink-3">
            Answered by {ai.providers.map((p) => `${p.name} (${p.calls}, ${secs(p.medianMs)})`).join(" · ")}
          </p>
        )}
      </Card>
    </section>
  );
}

function Users() {
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const { data, error, loading, reload } = useApi(`/api/admin/users?page=${page}&q=${encodeURIComponent(q)}`);
  return (
    <section aria-labelledby="admin-users" className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="admin-users" className="font-display text-[28px]">
          Students
        </h2>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQ(draft.trim());
          }}
        >
          <Input
            aria-label="Search by name or email"
            placeholder="Search name or email"
            value={draft}
            maxLength={100}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
      </div>
      {loading && !data ? (
        <LoadingBlock label="Loading students…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : data && data.users.length === 0 ? (
        <Card className="mt-3 p-5 text-sm text-ink-2">No students match “{q}”.</Card>
      ) : data ? (
        <>
          <Card className="mt-3 overflow-x-auto p-2">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[13px] text-ink-3">
                <tr>
                  <th className="px-2 py-1.5 font-medium">Name</th>
                  <th className="px-2 py-1.5 font-medium">Email</th>
                  <th className="px-2 py-1.5 font-medium">Studies at</th>
                  <th className="px-2 py-1.5 font-medium">Joined</th>
                  <th className="px-2 py-1.5 font-medium">Courses</th>
                  <th className="px-2 py-1.5 font-medium">Papers</th>
                  <th className="px-2 py-1.5 font-medium">AI today</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id} className="border-t border-line">
                    <td className="px-2 py-2 font-medium">{u.name}</td>
                    <td className="px-2 py-2 text-ink-2">{u.email}</td>
                    <td className="px-2 py-2 text-ink-2">{u.university || "–"}</td>
                    <td className="px-2 py-2 text-ink-2">{formatDate(u.createdAt)}</td>
                    <td className="px-2 py-2">{u.courses}</td>
                    <td className="px-2 py-2">{u.papers}</td>
                    <td className="px-2 py-2">{u.aiToday}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <div className="mt-3 flex items-center justify-between text-sm text-ink-2">
            <span>
              {plural(data.total, "student")} · page {data.page} of {data.pages}
            </span>
            <span className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= data.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </span>
          </div>
        </>
      ) : null}
    </section>
  );
}

function Moderation() {
  const { data, error, loading, reload, setData } = useApi("/api/admin/library");
  const [busy, setBusy] = useState(null);
  const [problem, setProblem] = useState(null);
  async function toggle(p) {
    setBusy(p.id);
    setProblem(null);
    try {
      const row = await api(`/api/admin/library/${p.id}`, { method: "PATCH", body: { hidden: !p.hidden } });
      setData((d) => ({ papers: d.papers.map((x) => (x.id === row.id ? { ...x, hidden: row.hidden } : x)) }));
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(null);
    }
  }
  return (
    <section aria-labelledby="admin-library" className="mt-8">
      <h2 id="admin-library" className="font-display text-[28px]">
        Reported library papers
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        Shared papers hide themselves after 3 reports. Hide a wrong or unreadable paper sooner, or restore one
        that was reported by mistake.
      </p>
      {problem && (
        <Alert className="mt-3" tone="error">
          {problem}
        </Alert>
      )}
      {loading ? (
        <LoadingBlock label="Loading reports…" />
      ) : error ? (
        <ErrorBlock error={error} onRetry={reload} />
      ) : data && data.papers.length === 0 ? (
        <Card className="mt-3 p-5 text-sm text-ink-2">No reported papers. Nothing to review.</Card>
      ) : data ? (
        <ul className="mt-3 grid gap-3">
          {data.papers.map((p) => (
            <li key={p.id}>
              <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="font-medium">{p.label}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-ink-3">
                    <Badge tone={p.hidden ? "hot" : "neutral"}>{p.hidden ? "Hidden" : "Visible"}</Badge>
                    <span>{plural(p.reportCount, "report")}</span>
                    <span>{plural(p.questionCount, "question")}</span>
                  </div>
                  {p.reasons.length > 0 && (
                    <ul className="mt-2 list-disc pl-5 text-[13.5px] text-ink-2">
                      {p.reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <Button
                  variant={p.hidden ? "secondary" : "danger"}
                  size="sm"
                  loading={busy === p.id}
                  onClick={() => toggle(p)}
                >
                  {p.hidden ? "Restore" : "Hide"}
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function AdminView() {
  return (
    <>
      <PageHeader eyebrow="Admin" title="Site overview">
        Students, papers and AI use across Sabaqnama. Only admin accounts can open this page.
      </PageHeader>
      <Overview />
      <Users />
      <Moderation />
    </>
  );
}
