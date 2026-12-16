"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client";
import { applyTheme, isNightNow } from "@/lib/theme";
import { saveLang, useLang } from "@/components/I18n";
import { SearchIcon } from "@/components/icons";
import { tidyModelText } from "@/lib/math-text";

// Things to do with one course, offered once you type a word like "practise" or a course code.
const COURSE_COMMANDS = [
  { verb: "Practise", path: (id) => `/courses/${id}?tab=practice` },
  { verb: "Take a mock exam", path: (id) => `/courses/${id}?tab=mocks` },
  { verb: "Exam Radar", path: (id) => `/courses/${id}?tab=radar` },
  { verb: "Scan a paper", path: (id) => `/courses/${id}?tab=papers` },
  { verb: "Exam Wrapped", path: (id) => `/courses/${id}/wrapped` },
  { verb: "Challenge a friend", path: (id) => `/challenges/new?course=${id}` },
];

const ACTIONS = [
  { label: "Dashboard", hint: "Go to", href: "/dashboard" },
  { label: "Courses", hint: "Go to", href: "/courses" },
  { label: "Find past papers", hint: "Library", href: "/library" },
  { label: "Question bank", hint: "Go to", href: "/questions" },
  { label: "Notes", hint: "Go to", href: "/notes" },
  { label: "Settings", hint: "Go to", href: "/settings" },
];

/**
 * Quick Jump: Ctrl+K (or ⌘K) opens a search over actions, your courses and your questions.
 * Built on a native <dialog>, so Escape and focus handling come from the browser.
 */
/** A one-line, plain-text label: the model's tidy-up, without maths delimiters. */
function plainLabel(text) {
  return tidyModelText(String(text ?? ""))
    .replace(/\$\$?|\\[()[\]]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

export function CommandPalette({ open, onClose }) {
  const router = useRouter();
  const dialog = useRef(null);
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [cursor, setCursor] = useState(0);
  const lang = useLang();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // Load the person's courses once, the first time the palette opens.
  useEffect(() => {
    if (open && courses.length === 0) {
      api("/api/courses")
        .then((r) => setCourses(r.courses))
        .catch(() => {});
    }
  }, [open, courses.length]);

  // Search questions after a short pause in typing.
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 3) return;
    const t = setTimeout(() => {
      api(`/api/questions?q=${encodeURIComponent(q)}`)
        .then((r) => setQuestions(r.questions.slice(0, 5)))
        .catch(() => setQuestions([]));
    }, 250);
    return () => clearTimeout(t);
  }, [query, open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (text) => !q || text.toLowerCase().includes(q);
    const settings = [
      {
        key: "theme",
        label: "Night mode on / off",
        hint: "Setting",
        run: () => applyTheme(isNightNow() ? "light" : "night"),
      },
      {
        key: "lang",
        label: lang === "ur" ? "Switch to English" : "اردو میں دکھائیں (Urdu interface)",
        hint: "Setting",
        run: () => {
          saveLang(lang === "ur" ? "en" : "ur");
          router.refresh();
        },
      },
    ];
    const commands =
      q.length >= 2
        ? courses.flatMap((c) =>
            COURSE_COMMANDS.filter((cmd) => match(`${cmd.verb} ${c.code} ${c.title}`)).map((cmd) => ({
              key: `${cmd.verb}-${c.id}`,
              label: `${cmd.verb} — ${c.code}`,
              hint: "Do",
              href: cmd.path(c.id),
            })),
          )
        : [];
    return [
      ...ACTIONS.filter((a) => match(a.label)).map((a) => ({ ...a, key: a.href })),
      ...commands.slice(0, 8),
      ...settings.filter((x) => match(x.label)),
      ...courses
        .filter((c) => match(`${c.code} ${c.title}`))
        .map((c) => ({
          key: c.id,
          label: `${c.code} — ${c.title}`,
          hint: "Course",
          href: `/courses/${c.id}`,
        })),
      ...(q.length >= 3 ? questions : []).map((x) => ({
        key: x.id,
        label: plainLabel(x.text),
        hint: x.kind === "practice" ? "AI practice" : `Question ${x.number}`,
        href: x.kind === "practice" ? `/practice/${x.id}` : `/papers/${x.paperId}#q-${x.id}`,
      })),
    ];
  }, [query, courses, questions, lang, router]);

  function close() {
    setQuery("");
    setCursor(0);
    setQuestions([]);
    onClose();
  }

  function go(item) {
    close();
    if (item.run) item.run();
    else router.push(item.href);
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter" && results[cursor]) {
      go(results[cursor]);
    }
  }

  return (
    <dialog
      data-lenis-prevent
      ref={dialog}
      onClose={close}
      onClick={(e) => e.target === dialog.current && close()}
      className="glass glass-sheet modal-pop fixed m-auto mt-[12vh] w-[calc(100%-24px)] max-w-lg rounded-[28px] p-0 text-ink"
    >
      {open && (
        <div onKeyDown={onKeyDown}>
          <div className="flex items-center gap-2 border-b border-ink/10 px-5">
            <SearchIcon className="h-4 w-4 text-ink-3" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              placeholder="Search, or type a command: practise, mock, wrapped…"
              aria-label="Quick jump"
              className="h-12 w-full bg-transparent text-[16px] outline-none! placeholder:text-ink-3"
            />
            <kbd className="rounded border border-line-2 px-1.5 font-mono text-[11px] text-ink-3">esc</kbd>
          </div>
          <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
            {results.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-ink-3">Nothing found.</li>
            )}
            {results.map((r, i) => (
              <li key={r.key} role="option" aria-selected={i === cursor}>
                <button
                  type="button"
                  onClick={() => go(r)}
                  onMouseEnter={() => setCursor(i)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[14px] px-3 py-2.5 text-left text-sm transition-colors ${
                    i === cursor ? "bg-marker-soft" : ""
                  }`}
                >
                  <span className="min-w-0 truncate">{r.label}</span>
                  <span className="shrink-0 font-mono text-[12px] text-ink-3">{r.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </dialog>
  );
}
