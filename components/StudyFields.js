"use client";

import { Field, Input, Select } from "@/components/ui";
import { STUDY_LEVELS, UNIVERSITIES, UNI_REGIONS, UNI_SHORT_NAMES, DEGREE_GROUPS } from "@/lib/education";

// "National University of Computer & Emerging Sciences" → ["FAST", "NUCES"], so typing a short name finds it.
const SHORT_BY_NAME = Object.entries(UNI_SHORT_NAMES).reduce((m, [short, name]) => {
  (m[name] ??= []).push(short);
  return m;
}, {});
import { REGIONS, BOARD_GROUPS, CLASS_NAMES, LEVEL_BY_ID, boardsFor } from "@/lib/catalog";

export const EMPTY_STUDY = {
  studyLevel: "university",
  university: "",
  program: "",
  boardId: "",
  classGrade: "",
  groupId: "",
};

export function studyFromUser(u) {
  return {
    studyLevel: u?.studyLevel ?? "university",
    university: u?.university ?? "",
    program: u?.program ?? "",
    boardId: u?.boardId ?? "",
    classGrade: u?.classGrade ? String(u.classGrade) : "",
    groupId: u?.groupId ?? "",
  };
}

// One simple glyph per level (24x24 outline paths), shown at the top of each card.
const LEVEL_GLYPH = {
  university: "M3 9l9-5 9 5-9 5-9-5zM7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5",
  inter: "M4 20V8l8-4 8 4v12M9 20v-6h6v6",
  matric: "M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM8 8h6",
  olevel: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  alevel: "M4 17l5-5 4 4 7-8M15 8h5v5",
};

/** "Where do you study?" — university + degree, or board + class + group, or Cambridge. */
export function StudyFields({ value, onChange, idPrefix = "study", disabled = false }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const level = value.studyLevel;
  const board = level === "matric" || level === "inter";
  const id = (k) => `${idPrefix}-${k}`;

  return (
    <fieldset className="space-y-4" disabled={disabled}>
      <legend className="mb-2 block text-[14px] font-medium text-ink">Where do you study?</legend>
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        role="radiogroup"
        aria-label="Where do you study?"
      >
        {STUDY_LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={level === l.id}
            onClick={() =>
              set({
                studyLevel: l.id,
                // a university name doesn't belong in the school box, and the other way round
                ...((l.id === "university") !== (level === "university")
                  ? { university: "", program: "" }
                  : {}),
                boardId: "",
                groupId: "",
                classGrade: LEVEL_BY_ID[l.id]?.classes?.at(-1)
                  ? String(LEVEL_BY_ID[l.id].classes.at(-1))
                  : "",
              })
            }
            className={`relative rounded-lg border px-3 py-2 text-left transition-[background-color,box-shadow] ${
              level === l.id
                ? "surface-anchor ring-2 ring-marker/70"
                : "border-line-2 bg-card text-ink hover:bg-paper-2"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className={`mb-1 h-5 w-5 ${level === l.id ? "text-marker" : "text-brand"}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={LEVEL_GLYPH[l.id]} />
            </svg>
            {level === l.id && (
              <svg
                viewBox="0 0 20 20"
                className="absolute right-2 top-2 h-4 w-4 text-marker"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path pathLength="1" className="stroke-draw" d="M4 10.5l4 4 8-9" />
              </svg>
            )}
            <span className="block text-[14px] font-semibold leading-tight">{l.name}</span>
            <span className={`block text-[12.5px] ${level === l.id ? "text-paper/80" : "text-ink-3"}`}>
              {l.hint}
            </span>
          </button>
        ))}
      </div>

      {level === "university" && (
        <>
          <Field
            label="University"
            htmlFor={id("uni")}
            hint="Start typing — short names like UOL, FAST, NUST or COMSATS work too. All HEC-recognised universities are listed."
          >
            <Input
              id={id("uni")}
              list={id("uni-list")}
              value={value.university}
              onChange={(e) => set({ university: e.target.value })}
              maxLength={120}
              autoComplete="off"
              placeholder="e.g. University of Lahore"
            />
            <datalist id={id("uni-list")}>
              {UNIVERSITIES.map((u) => (
                <option key={u.name} value={u.name}>
                  {[SHORT_BY_NAME[u.name]?.join(", "), UNI_REGIONS[u.region]].filter(Boolean).join(" · ")}
                </option>
              ))}
            </datalist>
          </Field>
          <Field label="Degree" htmlFor={id("degree")} hint="Pick from the list or type your own.">
            <Input
              id={id("degree")}
              list={id("degree-list")}
              value={value.program}
              onChange={(e) => set({ program: e.target.value })}
              maxLength={100}
              autoComplete="off"
              placeholder="e.g. BS Computer Science"
            />
            <datalist id={id("degree-list")}>
              {DEGREE_GROUPS.flatMap((g) =>
                g.degrees.map((d) => (
                  <option key={d} value={d}>
                    {g.name}
                  </option>
                )),
              )}
            </datalist>
          </Field>
        </>
      )}

      {board && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Board" htmlFor={id("board")}>
              <Select
                id={id("board")}
                value={value.boardId}
                onChange={(e) => set({ boardId: e.target.value })}
              >
                <option value="">Choose your board</option>
                {REGIONS.map((r) => {
                  const list = boardsFor(level).filter((b) => b.region === r.id);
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
            <Field label="Class" htmlFor={id("class")}>
              <Select
                id={id("class")}
                value={value.classGrade}
                onChange={(e) => set({ classGrade: e.target.value })}
              >
                {LEVEL_BY_ID[level].classes.map((c) => (
                  <option key={c} value={c}>
                    {CLASS_NAMES[c]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Group" htmlFor={id("group")}>
            <Select id={id("group")} value={value.groupId} onChange={(e) => set({ groupId: e.target.value })}>
              <option value="">Choose your group</option>
              {BOARD_GROUPS[level].map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </Field>
        </>
      )}

      {level !== "university" && (
        <Field
          label={board ? "School or college name" : "School name"}
          htmlFor={id("school")}
          hint="Optional"
        >
          <Input
            id={id("school")}
            value={value.university}
            onChange={(e) => set({ university: e.target.value })}
            maxLength={120}
          />
        </Field>
      )}
    </fieldset>
  );
}

/** The request body fields for StudyFields' value. */
export function studyBody(v) {
  return {
    studyLevel: v.studyLevel,
    university: v.university.trim(),
    program: v.program.trim(),
    boardId: v.boardId || null,
    classGrade: v.classGrade ? Number(v.classGrade) : null,
    groupId: v.groupId || null,
  };
}
