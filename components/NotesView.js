"use client";

import { useState } from "react";
import { LEVELS, LEVEL_BY_ID, CLASS_NAMES, CAMBRIDGE_SUBJECTS, isCambridge } from "@/lib/catalog";
import { boardNotesUrl, boardPastPapersUrl, cambridgeNotesLink, CAMBRIDGE_HUB_URL } from "@/lib/resources";
import { Card, Tabs } from "@/components/ui";
import { ExternalIcon } from "@/components/icons";

function LinkButton({ href, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line-2 bg-card px-4 text-[14.5px] font-medium hover:bg-paper-2"
    >
      {children} <ExternalIcon className="h-3.5 w-3.5" />
    </a>
  );
}

function BoardLevelPanel({ level }) {
  const lvl = LEVEL_BY_ID[level];
  const [classGrade, setClassGrade] = useState(lvl.classes[0]);
  return (
    <div className="space-y-4">
      <Tabs
        tabs={lvl.classes.map((c) => ({ value: c, label: CLASS_NAMES[c] }))}
        value={classGrade}
        onChange={setClassGrade}
      />
      <Card className="p-5">
        <h3 className="font-display text-[20px] leading-tight">{CLASS_NAMES[classGrade]}</h3>
        <p className="mt-1 text-[14.5px] text-ink-3">
          These open ilmkidunya.com&rsquo;s own directory for this class — real PDFs, not a search engine.
          Pick your board, then your subject, to get the actual notes or past paper.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <LinkButton href={boardNotesUrl(classGrade)}>Notes</LinkButton>
          <LinkButton href={boardPastPapersUrl(classGrade)}>Past papers</LinkButton>
        </div>
      </Card>
    </div>
  );
}

function CambridgeLevelPanel({ level }) {
  const subjects = CAMBRIDGE_SUBJECTS[level];
  const areas = [...new Set(subjects.map((s) => s.area))];
  return (
    <div className="space-y-5">
      <Card className="p-4 text-[14px] text-ink-2">
        Cambridge doesn&rsquo;t allow its past papers to be republished, so those go to Cambridge&rsquo;s own
        School Support Hub, not a third-party copy.
      </Card>
      {areas.map((area) => (
        <section key={area}>
          <h2 className="mb-2 text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-3">{area}</h2>
          <div className="space-y-2">
            {subjects
              .filter((s) => s.area === area)
              .map((s) => {
                const notes = cambridgeNotesLink(level, s.id, s.name);
                return (
                  <Card
                    key={s.id}
                    className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <span className="font-medium">{s.name}</span>{" "}
                      <span className="font-mono text-[13px] text-ink-3">{s.code}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <LinkButton href={notes.url}>{notes.label}</LinkButton>
                      <LinkButton href={CAMBRIDGE_HUB_URL}>Past papers (Cambridge Hub)</LinkButton>
                    </div>
                  </Card>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function NotesView() {
  const [level, setLevel] = useState("matric");
  return (
    <div className="space-y-5">
      <Tabs tabs={LEVELS.map((l) => ({ value: l.id, label: l.name }))} value={level} onChange={setLevel} />
      {isCambridge(level) ? <CambridgeLevelPanel level={level} /> : <BoardLevelPanel level={level} />}
    </div>
  );
}
