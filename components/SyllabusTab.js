"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import { Button, Card, Field, Textarea, Input, Alert, ConfirmButton } from "@/components/ui";
import { PlusIcon, ExternalIcon } from "@/components/icons";
import { resourceLinksFor } from "@/lib/resources";

function ResourcesCard({ course }) {
  const links = resourceLinksFor(course);
  if (links.length === 0) return null;
  return (
    <Card className="mb-5 p-5">
      <h3 className="font-display text-[22px] leading-tight">Find the real thing</h3>
      <p className="mt-0.5 text-[14px] text-ink-3">
        Sabaqnama can&rsquo;t host every textbook and past paper itself — here are live links to where the
        real ones actually are.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {links.map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-2 bg-card px-3 text-[14px] font-medium hover:bg-paper-2"
          >
            {l.label} <ExternalIcon className="h-3.5 w-3.5" />
          </a>
        ))}
      </div>
    </Card>
  );
}

function TopicRow({ topic, index, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(topic.name);
  const [description, setDescription] = useState(topic.description ?? "");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/api/topics/${topic.id}`, { method: "PATCH", body: { name, description } });
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (editing)
    return (
      <form onSubmit={save} className="space-y-2 px-4 py-3">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          aria-label="Topic name"
          autoFocus
        />
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={240}
          placeholder="Short description (helps tagging)"
          aria-label="Topic description"
        />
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
    );

  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <span className="mt-0.5 w-6 shrink-0 font-mono text-[13px] text-ink-3">T{index + 1}</span>
      <div className="min-w-0 flex-1">
        <div className="font-medium">{topic.name}</div>
        {topic.description && <div className="text-[14px] text-ink-2">{topic.description}</div>}
      </div>
      <div className="flex shrink-0 items-center">
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <ConfirmButton
          label="Remove"
          confirmLabel="Remove"
          onConfirm={async () => {
            await api(`/api/topics/${topic.id}`, { method: "DELETE" });
            onChanged();
          }}
        />
      </div>
    </div>
  );
}

export function SyllabusTab({ course, topics, onChanged }) {
  const { refreshCredits } = useShell();
  const [outline, setOutline] = useState("");
  const [mode, setMode] = useState(topics.length ? "append" : "replace");
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [newTopic, setNewTopic] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState(null);

  async function extract(e) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await api(`/api/courses/${course.id}/syllabus`, {
        method: "POST",
        body: { outline, mode },
      });
      setNotice({
        tone: "success",
        text: `Added ${res.added} topic${res.added === 1 ? "" : "s"}. Check them below — edit anything that looks off.`,
      });
      setOutline("");
      onChanged();
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
    } finally {
      setBusy(false);
      refreshCredits();
    }
  }

  async function draft() {
    setDrafting(true);
    setNotice(null);
    try {
      const res = await api(`/api/courses/${course.id}/syllabus/draft`, { method: "POST", body: { mode } });
      setNotice({
        tone: "success",
        text: `Drafted ${res.added} topic${res.added === 1 ? "" : "s"} from the AI's own knowledge of this course — check them below, they're a starting point, not an official document.`,
      });
      onChanged();
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
    } finally {
      setDrafting(false);
      refreshCredits();
    }
  }

  async function add(e) {
    e.preventDefault();
    setAdding(true);
    setAddError(null);
    try {
      await api(`/api/courses/${course.id}/topics`, { method: "POST", body: { name: newTopic } });
      setNewTopic("");
      onChanged();
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div>
      <ResourcesCard course={course} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <Card className="h-fit p-5">
          <h3 className="font-display text-[22px] leading-tight">Paste your course outline</h3>
          <p className="mt-0.5 text-[14px] text-ink-3">
            Copy it from the LMS or the outline PDF. Sabaqnama lists the exam topics · 1 AI credit
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-paper-2 p-3">
            <p className="text-[13.5px] text-ink-2">
              Don&rsquo;t have an outline handy? The AI can draft one from its own knowledge of this
              course&rsquo;s real syllabus — review it after, it&rsquo;s a starting point.
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={drafting}
              onClick={draft}
              className="shrink-0"
            >
              Auto-draft · 1 credit
            </Button>
          </div>
          <form onSubmit={extract} className="mt-4 space-y-3">
            <Field htmlFor="outline" hint={`${outline.trim().length}/12000 characters · at least 60`}>
              <Textarea
                id="outline"
                value={outline}
                onChange={(e) => setOutline(e.target.value)}
                maxLength={12000}
                rows={9}
                placeholder={
                  "Week 1: Introduction to AI, intelligent agents\nWeek 2–3: Uninformed search (BFS, DFS, UCS)\nWeek 4: Informed search, A*, heuristics\n…"
                }
                disabled={busy}
              />
            </Field>
            {topics.length > 0 && (
              <fieldset className="flex flex-wrap gap-4 text-sm">
                <legend className="sr-only">What to do with existing topics</legend>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="mode"
                    value="append"
                    checked={mode === "append"}
                    onChange={() => setMode("append")}
                    className="accent-[#123b2c]"
                  />
                  Add to my {topics.length} topics
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="radio"
                    name="mode"
                    value="replace"
                    checked={mode === "replace"}
                    onChange={() => setMode("replace")}
                    className="accent-[#ff5a36]"
                  />
                  Replace them
                </label>
              </fieldset>
            )}
            {mode === "replace" && topics.length > 0 && (
              <Alert tone="warn">
                Replacing removes current topics; questions tagged with them become untagged (you can re-tag).
              </Alert>
            )}
            {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
            <Button type="submit" loading={busy} disabled={outline.trim().length < 60}>
              {busy ? "Reading outline…" : "Find topics"}
            </Button>
          </form>
        </Card>

        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-display text-[22px] leading-tight">Syllabus topics</h3>
            <span className="text-[14px] text-ink-3">{topics.length}/30</span>
          </div>
          <Card className="divide-y divide-line">
            {topics.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-ink-3">
                No topics yet. Paste your outline, or add topics one by one below.
              </p>
            )}
            {topics.map((t, i) => (
              <TopicRow key={t.id} topic={t} index={i} onChanged={onChanged} />
            ))}
            <form onSubmit={add} className="flex gap-2 px-4 py-3">
              <Input
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Add a topic, e.g. Bayesian Networks"
                maxLength={80}
                aria-label="New topic name"
              />
              <Button
                type="submit"
                variant="secondary"
                loading={adding}
                disabled={newTopic.trim().length < 2}
              >
                <PlusIcon className="h-4 w-4" /> Add
              </Button>
            </form>
            {addError && (
              <div className="px-4 pb-3">
                <Alert>{addError}</Alert>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
