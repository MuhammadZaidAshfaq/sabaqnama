"use client";

import { Diamond } from "@/components/Glyphs";
import { TiltTile } from "@/components/TiltTile";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useApi, api, compressImage, plural } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  LEVELS,
  LEVEL_BY_ID,
  CLASS_NAMES,
  REGIONS,
  BOARD_BY_ID,
  BOARD_GROUPS,
  boardsFor,
  subjectsFor,
  isCambridge,
  sessionsFor,
  slotLabel,
} from "@/lib/catalog";
import {
  Alert,
  Badge,
  Button,
  Card,
  ErrorBlock,
  Field,
  Input,
  LoadingBlock,
  Modal,
  Select,
  Tabs,
} from "@/components/ui";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CameraIcon,
  ExternalIcon,
  FileIcon,
  PlusIcon,
} from "@/components/icons";
import { resourceLinksFor } from "@/lib/resources";
import { spineColor } from "@/lib/spine";

const MAX_BYTES = 4 * 1024 * 1024;

/** Browse state lives in the URL so a link (or the back button) brings a student to the same view. */
function useLibraryState(initial) {
  const [state, setState] = useState(() => normalise(initial));
  useEffect(() => {
    const qs = new URLSearchParams(
      Object.entries(state).filter(([, v]) => v !== null && v !== undefined && v !== ""),
    ).toString();
    window.history.replaceState(null, "", qs ? `/library?${qs}` : "/library");
  }, [state]);
  return [state, (patch) => setState((s) => normalise({ ...s, ...patch }))];
}

function normalise(s) {
  const level = LEVEL_BY_ID[s.level] ? s.level : "matric";
  const lvl = LEVEL_BY_ID[level];
  if (lvl.kind === "cambridge") {
    return { level, subject: subjectsFor(level).some((x) => x.id === s.subject) ? s.subject : null };
  }
  const cls = lvl.classes.includes(Number(s.class)) ? Number(s.class) : lvl.classes[lvl.classes.length - 1];
  const groups = BOARD_GROUPS[level];
  const group = groups.some((g) => g.id === s.group) ? s.group : groups[0].id;
  const board = BOARD_BY_ID[s.board]?.levels.includes(level) ? s.board : null;
  const subject =
    board && subjectsFor(level, { boardId: board }).some((x) => x.id === s.subject) ? s.subject : null;
  return { level, class: cls, group, board, subject };
}

/** With no filters in the link, start at the student's own level, board, class and group. */
function fromProfile(initial, user) {
  if (initial.level || !user) return initial;
  if (!LEVEL_BY_ID[user.studyLevel]) return initial;
  return {
    level: user.studyLevel,
    class: user.classGrade ? String(user.classGrade) : null,
    group: user.groupId,
    board: user.boardId,
    subject: null,
  };
}

export function LibraryView({ initial }) {
  const { user } = useShell();
  const [s, set] = useLibraryState(fromProfile(initial, user));
  const cambridge = isCambridge(s.level);
  const [pickingBoard, setPickingBoard] = useState(false);

  return (
    <div className="space-y-5">
      <Tabs
        tabs={LEVELS.map((l) => ({ value: l.id, label: l.name }))}
        value={s.level}
        onChange={(level) => set({ level, subject: null })}
      />
      {cambridge ? (
        s.subject ? (
          <SubjectGrid s={s} onBack={() => set({ subject: null })} />
        ) : (
          <CambridgeSubjects s={s} onPick={(subject) => set({ subject })} />
        )
      ) : (
        <>
          <BoardFilters s={s} set={set} />
          {!s.board ? (
            <BoardDirectory level={s.level} onPick={(board) => set({ board })} />
          ) : s.subject ? (
            <SubjectGrid s={s} onBack={() => set({ subject: null })} />
          ) : (
            <>
              <BoardCard board={BOARD_BY_ID[s.board]} onChange={() => setPickingBoard(true)} />
              <BoardPickerModal
                open={pickingBoard}
                onClose={() => setPickingBoard(false)}
                level={s.level}
                current={s.board}
                onPick={(board) => {
                  setPickingBoard(false);
                  set({ board, subject: null });
                }}
              />
              <BoardSubjects s={s} onPick={(subject) => set({ subject })} />
            </>
          )}
        </>
      )}
    </div>
  );
}

function BoardFilters({ s, set }) {
  const lvl = LEVEL_BY_ID[s.level];
  const groups = BOARD_GROUPS[s.level];
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <Field label="Class" htmlFor="lib-class" className="sm:w-56">
        <Select id="lib-class" value={s.class} onChange={(e) => set({ class: Number(e.target.value) })}>
          {lvl.classes.map((c) => (
            <option key={c} value={c}>
              {CLASS_NAMES[c]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Board" htmlFor="lib-board" className="sm:w-72">
        <Select id="lib-board" value={s.board ?? ""} onChange={(e) => set({ board: e.target.value || null })}>
          <option value="">All boards — choose yours</option>
          {REGIONS.map((r) => {
            const list = boardsFor(s.level).filter((b) => b.region === r.id);
            if (!list.length) return null;
            return (
              <optgroup key={r.id} label={r.name}>
                {list.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.short}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </Select>
      </Field>
      {!s.subject && (
        <div className="min-w-0 flex-1">
          <span className="mb-1.5 block text-[14px] font-medium text-ink">Group</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Group">
            {groups.map((g) => (
              <button
                key={g.id}
                role="radio"
                aria-checked={s.group === g.id}
                onClick={() => set({ group: g.id, subject: null })}
                className={`h-10 rounded-lg border px-3 text-[14.5px] font-medium transition-colors ${
                  s.group === g.id
                    ? "border-ink bg-ink text-paper"
                    : "border-line-2 bg-card text-ink-2 hover:text-ink"
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** "Change board": a searchable pop-up, so you don't leave the page to switch. */
function BoardPickerModal({ open, onClose, level, current, onPick }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const boards = boardsFor(level).filter(
    (b) => !q || `${b.name} ${b.short} ${b.city}`.toLowerCase().includes(q),
  );
  return (
    <Modal open={open} onClose={onClose} title="Change board">
      <Input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search boards or cities…"
        aria-label="Search boards"
      />
      <ul className="mt-3 max-h-[50vh] space-y-1.5 overflow-y-auto">
        {boards.length === 0 && <li className="py-4 text-center text-sm text-ink-3">No board matches.</li>}
        {boards.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                onPick(b.id);
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors hover:bg-marker-soft ${
                b.id === current ? "border-brand bg-marker-soft" : "border-ink/10 bg-white/60"
              }`}
            >
              <span className="min-w-0">
                <span className="block font-medium">{b.short}</span>
                <span className="block truncate text-[13px] text-ink-3">
                  {b.city} · since {b.est}
                </span>
              </span>
              {b.id === current && <Badge tone="good">current</Badge>}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function BoardDirectory({ level, onPick }) {
  const boards = boardsFor(level);
  return (
    <div className="space-y-5">
      <p className="text-[15px] text-ink-2">
        {boards.length} boards set {LEVEL_BY_ID[level].long} papers. Pick yours to see its papers by subject
        and year.
      </p>
      {REGIONS.map((r) => {
        const list = boards.filter((b) => b.region === r.id);
        if (!list.length) return null;
        return (
          <section key={r.id}>
            <h2 className="mb-2 text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-3">
              {r.name} <span className="font-mono font-normal">· {list.length}</span>
            </h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((b) => (
                <TiltTile
                  as="button"
                  max={3}
                  key={b.id}
                  onClick={() => onPick(b.id)}
                  className="glass group flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{b.short}</span>
                    <span className="block truncate text-[13.5px] text-ink-3">
                      {b.city} · since {b.est}
                    </span>
                  </span>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" />
                </TiltTile>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function BoardCard({ board, onChange }) {
  return (
    <div className="surface-anchor relative flex flex-col gap-3 overflow-hidden rounded-xl p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 font-mono text-[12px] text-marker">
          <Diamond className="h-2 w-2" /> since {board.est}
        </span>
        <div className="font-display text-[24px] leading-tight">{board.name}</div>
        <div className="mt-0.5 text-[14px] text-white/70">
          {REGIONS.find((r) => r.id === board.region)?.name} · {board.city} · since {board.est}
        </div>
        {board.note && <p className="mt-1.5 text-[14px] text-white/80">{board.note}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <a
          href={board.website}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-[14px] font-medium text-white hover:bg-white/20"
        >
          Official website <ExternalIcon className="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          onClick={onChange}
          className="inline-flex h-8 items-center rounded-lg px-3 text-[14px] font-medium text-marker hover:bg-white/10"
        >
          Change board
        </button>
      </div>
    </div>
  );
}

function BoardSubjects({ s, onPick }) {
  const { data, error, loading, reload } = useApi(
    `/api/library?level=${s.level}&classGrade=${s.class}&boardId=${s.board}`,
  );
  const group = BOARD_GROUPS[s.level].find((g) => g.id === s.group);
  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  const inGroup = new Set(group.subjects);
  const subjects = data.subjects.filter((x) => inGroup.has(x.id));
  const electives = subjects.filter((x) => !x.compulsory);
  const compulsory = subjects.filter((x) => x.compulsory);
  return (
    <div className="space-y-5">
      {group.note && <p className="text-[14.5px] text-ink-2">{group.note}</p>}
      <SubjectList title={`${group.name} subjects`} subjects={electives} onPick={onPick} />
      <SubjectList
        title="Compulsory subjects"
        subjects={compulsory}
        onPick={onPick}
        note="Which class examines Islamiat, Pakistan Studies and Tarjuma-tul-Quran varies by board."
      />
    </div>
  );
}

// A small outline glyph and an accent colour per subject, so the tiles are not 6 identical boxes.
const SUBJECT_ART = {
  chemistry: { path: "M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M8 15h8" },
  physics: { path: "M12 12m-2 0a2 2 0 104 0 2 2 0 10-4 0M4 12c0-5 16-5 16 0s-16 5-16 0" },
  mathematics: { path: "M5 7h14M9 7v12M15 7c0 6 1 9 4 10" },
  biology: { path: "M12 21c-5-3-7-7-5-12 5 0 9 3 10 8M12 21c0-5 1-9 5-12" },
  english: { path: "M20 4L8 16l-1 4 4-1L23 7M14 8l3 3" },
  urdu: { path: "M20 4L8 16l-1 4 4-1L23 7M14 8l3 3" },
  islamiat: { path: "M20 14A8 8 0 019 3a8 8 0 1011 11z" },
};
const DEFAULT_ART = { path: "M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM8 8h6" };

function SubjectGlyph({ id }) {
  const art = SUBJECT_ART[id] ?? DEFAULT_ART;
  const color = spineColor("", id);
  return (
    <span
      aria-hidden="true"
      className="absolute inset-y-0 left-0 grid w-11 place-items-center transition-transform duration-300 group-hover:scale-105"
      style={{ background: `${color}22`, color }}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={art.path} />
      </svg>
    </span>
  );
}

function SubjectList({ title, subjects, onPick, note }) {
  const [empty, setEmpty] = useState(null); // the subject whose "No papers yet" pop-up is open
  if (!subjects.length) return null;
  return (
    <section>
      <h2 className="mb-2 text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-3">{title}</h2>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map((x) => (
          <TiltTile
            as="button"
            max={3}
            key={x.id}
            onClick={() => (x.paperCount ? onPick(x.id) : setEmpty(x))}
            className="glass group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl py-3 pl-14 pr-4 text-left"
          >
            <SubjectGlyph id={x.id} />
            <span className="min-w-0">
              <span className="block font-medium">
                {x.name}
                {x.code && /^\d+$/.test(x.code) && (
                  <span className="ml-2 font-mono text-[13px] font-normal text-ink-3">{x.code}</span>
                )}
              </span>
              <span className="block text-[13.5px] text-ink-3">
                {x.paperCount ? plural(x.paperCount, "paper") : "No papers yet"}
              </span>
            </span>
            {x.paperCount > 0 ? (
              <Badge tone="good">{x.paperCount}</Badge>
            ) : (
              <ArrowRightIcon className="h-4 w-4 shrink-0 text-ink-3" />
            )}
          </TiltTile>
        ))}
      </div>
      {note && <p className="mt-2 text-[13.5px] text-ink-3">{note}</p>}
      <Modal
        open={Boolean(empty)}
        onClose={() => setEmpty(null)}
        title={`${empty?.name ?? ""}: no papers yet`}
      >
        <p className="text-[15px] text-ink-2">
          Nobody has archived a {empty?.name} paper for this board and class yet. You can add your own, or
          read the notes while you wait.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const id = empty.id;
              setEmpty(null);
              onPick(id);
            }}
          >
            <CameraIcon className="h-4 w-4" /> Add your own paper
          </Button>
          <Link
            href="/notes"
            className="inline-flex h-10 items-center rounded-lg border border-line-2 bg-card px-4 text-sm font-medium hover:bg-paper-2"
          >
            Open Notes →
          </Link>
        </div>
      </Modal>
    </section>
  );
}

function CambridgeSubjects({ s, onPick }) {
  const { data, error, loading, reload } = useApi(`/api/library?level=${s.level}`);
  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  const areas = [...new Set(data.subjects.map((x) => x.area))];
  return (
    <div className="space-y-5">
      <CambridgeNotice />
      {areas.map((a) => (
        <SubjectList key={a} title={a} subjects={data.subjects.filter((x) => x.area === a)} onPick={onPick} />
      ))}
    </div>
  );
}

function CambridgeNotice() {
  return (
    <Alert tone="info">
      Cambridge doesn’t allow its past papers to be republished, so O and A Level papers you add stay{" "}
      <strong>private to you</strong>. Your school can download official papers from Cambridge’s School
      Support Hub. Mock exams and the tutor work on your private copies.
    </Alert>
  );
}

function OnlineLinksCard({ s, subjectName }) {
  const links = resourceLinksFor({
    level: s.level,
    classGrade: s.class,
    boardId: s.board,
    subjectId: s.subject,
    title: subjectName,
  });
  if (links.length === 0) return null;
  return (
    <Card className="p-4">
      <h3 className="font-display text-[18px] leading-tight">Don&rsquo;t have this paper to scan?</h3>
      <p className="mt-0.5 text-[13.5px] text-ink-3">
        These go straight to the real site, not a search engine.
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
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

function SubjectGrid({ s, onBack }) {
  const cambridge = isCambridge(s.level);
  const qs = cambridge
    ? `level=${s.level}&subjectId=${s.subject}`
    : `level=${s.level}&classGrade=${s.class}&boardId=${s.board}&subjectId=${s.subject}`;
  const { data, error, loading, reload } = useApi(`/api/library?${qs}`);
  const [adding, setAdding] = useState(null);

  if (loading && !data) return <LoadingBlock />;
  if (error) return <ErrorBlock error={error} onRetry={reload} />;
  const { subject, grid } = data;
  const board = s.board ? BOARD_BY_ID[s.board] : null;
  const sessions = sessionsFor(s.level);

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeftIcon className="h-4 w-4" /> All subjects
      </button>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="font-mono text-[13px] text-ink-3">
            {cambridge
              ? `${LEVEL_BY_ID[s.level].long} · ${subject.code}`
              : `${CLASS_NAMES[s.class]} · ${board.short}`}
          </div>
          <h2 className="font-display text-[28px] leading-tight">{subject.name}</h2>
          {subject.note && <p className="text-[14px] text-ink-2">{subject.note}</p>}
        </div>
        <div className="text-[14.5px] text-ink-2">
          <strong className="font-mono">{grid.filled}</strong> of {grid.possible} sessions in the library
        </div>
      </div>
      {cambridge && <CambridgeNotice />}
      <OnlineLinksCard s={s} subjectName={subject.name} />

      <Card className="overflow-hidden">
        <div className="grid grid-cols-[64px_1fr_1fr] border-b border-line bg-paper-2/60 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-3">
          <div className="px-3 py-2">Year</div>
          {sessions.map((x) => (
            <div key={x.id} className="border-l border-line px-3 py-2">
              {x.long ?? x.name}
            </div>
          ))}
        </div>
        {grid.rows.map((row) => (
          <div key={row.year} className="grid grid-cols-[64px_1fr_1fr] border-b border-line last:border-b-0">
            <div className="px-3 py-3 font-mono text-[15px] text-ink">{row.year}</div>
            {row.cells.map((cell) => (
              <Cell
                key={cell.session}
                cell={cell}
                cambridge={cambridge}
                onAdd={() => setAdding({ year: row.year, session: cell.session, note: cell.note })}
              />
            ))}
          </div>
        ))}
      </Card>
      <p className="text-[13.5px] text-ink-3">
        {cambridge
          ? "Add the papers you have. Each one is copied out question by question so you can practise it."
          : "Every paper here was added by a student. Spot something wrong? Open the paper and report it."}
      </p>

      <AddPaperModal
        open={Boolean(adding)}
        slot={
          adding && {
            level: s.level,
            classGrade: cambridge ? null : s.class,
            subjectId: s.subject,
            boardId: cambridge ? null : s.board,
            year: adding.year,
            session: adding.session,
            note: adding.note,
          }
        }
        onClose={() => setAdding(null)}
        onAdded={reload}
      />
    </div>
  );
}

function Cell({ cell, cambridge, onAdd }) {
  if (cell.status === "none") {
    return (
      <div className="min-w-0 border-l border-line bg-paper-2/40 px-3 py-3 text-[13px] leading-snug text-ink-3">
        No exam · <span className="hidden sm:inline">{cell.note}</span>
        <span className="sm:hidden">
          {cell.note.includes("2021") ? "electives only in 2021" : "COVID-19"}
        </span>
      </div>
    );
  }
  return (
    <div className="min-w-0 space-y-1.5 border-l border-line px-2 py-2 sm:px-3">
      {cell.papers.map((p) => (
        <Link
          key={p.id}
          href={`/library/${p.id}`}
          className="flex items-center justify-between gap-2 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[14px] hover:border-ink-3"
        >
          <span className="min-w-0 truncate font-medium">{p.paperCode || "Paper"}</span>
          <span className="shrink-0 font-mono text-[12.5px] text-ink-3">{p.questionCount} Q</span>
        </Link>
      ))}
      <button
        onClick={onAdd}
        className="inline-flex h-8 items-center gap-1 rounded-lg px-1.5 text-[13.5px] font-medium text-pen-dark hover:bg-pen-soft"
      >
        <PlusIcon className="h-3.5 w-3.5" />
        {cell.papers.length ? "Add more" : cambridge ? "Add yours" : "Add paper"}
      </button>
      {cell.status === "partial" && <p className="text-[12.5px] leading-snug text-ink-3">{cell.note}</p>}
    </div>
  );
}

function AddPaperModal({ open, slot, onClose, onAdded }) {
  const { refreshCredits } = useShell();
  const inputRef = useRef(null);
  const [paperCode, setPaperCode] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => () => files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview)), [files]);

  function close() {
    if (busy) return;
    setFiles([]);
    setPaperCode("");
    setResult(null);
    onClose();
  }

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

  if (!slot) return <Modal open={false} onClose={close} title="" />;
  const cambridge = isCambridge(slot.level);
  const total = files.reduce((n, f) => n + f.file.size, 0);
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
    for (const k of ["level", "classGrade", "subjectId", "boardId", "year", "session"]) {
      if (slot[k] !== null && slot[k] !== undefined) form.set(k, String(slot[k]));
    }
    form.set("paperCode", paperCode.trim());
    files.forEach((f) => form.append("files", f.file));
    setBusy(true);
    setResult(null);
    try {
      const res = await api("/api/library", { method: "POST", form });
      setResult({ ok: true, id: res.paper.id, count: res.count });
      setFiles([]);
      onAdded();
    } catch (err) {
      setResult({ ok: false, message: err.message, existing: err.data?.paperId });
    } finally {
      setBusy(false);
      refreshCredits();
    }
  }

  return (
    <Modal open={open} onClose={close} title={cambridge ? "Add your copy" : "Add a past paper"}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-paper-2 px-3 py-2.5 text-[14.5px]">
          <div className="font-medium">{slotLabel({ ...slot, paperCode: paperCode.trim() })}</div>
          <div className="mt-0.5 text-[13.5px] text-ink-3">
            {cambridge
              ? "Private to you. Uses 1 AI credit to copy out the questions."
              : "Shared with every Sabaqnama student (your name isn’t shown). Uses 1 AI credit."}
          </div>
        </div>
        {slot.note && <Alert tone="warn">{slot.note}</Alert>}

        <Field
          label={cambridge ? "Paper / variant" : "Group or part"}
          htmlFor="lib-code"
          hint={
            cambridge
              ? "Optional — e.g. 12, 22 or 42 from the cover page"
              : "Optional — e.g. Group I, Group II, Objective, Subjective"
          }
        >
          <Input
            id="lib-code"
            value={paperCode}
            onChange={(e) => setPaperCode(e.target.value)}
            maxLength={20}
            disabled={busy}
          />
        </Field>

        {busy ? (
          <div
            className="rounded-xl border border-line bg-paper px-4 py-5 text-center text-sm text-ink-2"
            role="status"
          >
            <div className="mx-auto mb-2 h-1.5 w-40 overflow-hidden rounded-full bg-paper-2">
              <div className="progress-sweep h-full w-1/3 rounded-full bg-ink" />
            </div>
            Reading the paper and copying out each question… usually 15–40 seconds.
          </div>
        ) : (
          <label
            htmlFor="lib-files"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles([...e.dataTransfer.files]);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line-2 bg-paper px-4 py-6 text-center hover:border-ink-3"
          >
            <CameraIcon className="h-7 w-7 text-ink-3" />
            <span className="mt-2 text-sm font-medium">
              {preparing ? "Preparing photos…" : "Take photos or choose files"}
            </span>
            <span className="mt-0.5 text-[13.5px] text-ink-3">Up to 5 photos or 1 PDF · 4 MB total</span>
            <input
              ref={inputRef}
              id="lib-files"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="sr-only"
              onChange={(e) => addFiles([...e.target.files])}
            />
          </label>
        )}

        {files.length > 0 && !busy && (
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div key={f.id} className="relative">
                {f.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.preview}
                    alt={`Page ${i + 1}`}
                    className="h-20 w-[60px] rounded-md border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-[60px] flex-col items-center justify-center rounded-md border border-line bg-paper text-[12px] text-ink-2">
                    <FileIcon className="h-5 w-5" /> PDF
                  </div>
                )}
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
        )}

        {clientError && <Alert>{clientError}</Alert>}
        {result && !result.ok && (
          <Alert>
            {result.message}{" "}
            {result.existing && (
              <Link href={`/library/${result.existing}`} className="font-medium underline underline-offset-4">
                Open it
              </Link>
            )}
          </Alert>
        )}
        {result?.ok && (
          <Alert tone="success">
            Added with <strong>{result.count}</strong> questions.{" "}
            <Link href={`/library/${result.id}`} className="font-medium underline underline-offset-4">
              Open the paper
            </Link>
          </Alert>
        )}

        <p className="text-[13px] text-ink-3">
          Only add real papers you have. Wrong or fake papers can be reported and are hidden.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close} disabled={busy}>
            {result?.ok ? "Done" : "Cancel"}
          </Button>
          {!result?.ok && (
            <Button
              type="submit"
              loading={busy}
              disabled={!files.length || Boolean(clientError) || preparing}
            >
              Scan and add
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
