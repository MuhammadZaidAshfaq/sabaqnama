"use client";

import { useMemo, useState } from "react";
import { Modal, Button, Field, Input, Select, Alert, Tabs } from "@/components/ui";
import { api } from "@/lib/client";
import { useShell } from "@/components/AppShell";
import {
  LEVEL_BY_ID,
  CLASS_NAMES,
  REGIONS,
  BOARD_BY_ID,
  BOARD_GROUPS,
  boardsFor,
  subjectsFor,
  subjectInfo,
  courseFor,
} from "@/lib/catalog";
import { STUDY_LEVELS, DEGREE_GROUPS, resolveUniversity } from "@/lib/education";
import { UOL_FACULTIES, isUniversityOfLahore } from "@/lib/uol";

const empty = {
  level: "university",
  classGrade: null,
  groupId: null,
  boardId: null,
  subjectId: null,
  university: "",
  degree: "",
  code: "",
  title: "",
  instructor: "",
  examType: "final",
  examDate: "",
};

export function CourseFormModal({ open, onClose, onSaved, course }) {
  return (
    <Modal open={open} onClose={onClose} title={course ? "Edit course" : "New course"} wide>
      {/* Mounted fresh each time the dialog opens, so it always starts from the course's values. */}
      <CourseForm course={course} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

/** New course: start from the student's own profile (level, class, group, board, university, degree). */
function fromProfile(user) {
  if (!user) return empty;
  const level = STUDY_LEVELS.some((l) => l.id === user.studyLevel) ? user.studyLevel : "university";
  if (level === "university") {
    return { ...empty, level, university: user.university ?? "", degree: user.program ?? "" };
  }
  const lvl = LEVEL_BY_ID[level];
  if (lvl?.kind === "board") {
    const groups = BOARD_GROUPS[level] ?? [];
    return {
      ...empty,
      level,
      classGrade: lvl.classes.includes(user.classGrade) ? user.classGrade : lvl.classes[0],
      groupId: groups.some((g) => g.id === user.groupId) ? user.groupId : (groups[0]?.id ?? null),
      boardId: BOARD_BY_ID[user.boardId]?.levels.includes(level) ? user.boardId : null,
    };
  }
  return { ...empty, level };
}

function CourseForm({ course, onClose, onSaved }) {
  const { user } = useShell();
  const [values, setValues] = useState(() =>
    course
      ? {
          ...empty,
          ...course,
          instructor: course.instructor ?? "",
          examDate: course.examDate ?? "",
          university: course.university ?? "",
          degree: course.degree ?? "",
        }
      : fromProfile(user),
  );
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // The catalog picker and the code/title fields each start open only while there's nothing
  // chosen yet (or you're editing an existing course) — once a subject is picked, they collapse
  // into a one-line summary so the dialog doesn't stay full of boxes you've already filled in.
  const [editingSubject, setEditingSubject] = useState(!values.subjectId);
  const [editingCode, setEditingCode] = useState(Boolean(course));

  const lvl = LEVEL_BY_ID[values.level];
  const isBoardLevel = lvl?.kind === "board";
  const isCambridgeLevel = lvl?.kind === "cambridge";
  const isUniversity = values.level === "university";
  const hasPicker = isBoardLevel || isCambridgeLevel;
  const uol = isUniversityOfLahore(values.university);

  const groups = isBoardLevel ? (BOARD_GROUPS[values.level] ?? []) : [];
  const subjects = isBoardLevel
    ? subjectsFor(values.level, { group: values.groupId, boardId: values.boardId })
    : isCambridgeLevel
      ? subjectsFor(values.level)
      : [];

  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  const setField = (k) => (e) => set({ [k]: e.target.value });

  function pickLevel(level) {
    const l = LEVEL_BY_ID[level];
    if (level === "university") {
      set({ level, classGrade: null, groupId: null, boardId: null, subjectId: null });
    } else if (l?.kind === "board") {
      const groups = BOARD_GROUPS[level] ?? [];
      set({
        level,
        classGrade: l.classes[0],
        groupId: groups[0]?.id ?? null,
        boardId: null,
        subjectId: null,
        university: "",
        degree: "",
      });
    } else {
      set({
        level,
        classGrade: null,
        groupId: null,
        boardId: null,
        subjectId: null,
        university: "",
        degree: "",
      });
    }
    setEditingSubject(true);
    setEditingCode(false);
  }

  function pickSubject(subjectId) {
    const next = { subjectId };
    if (subjectId) {
      const { code, title } = courseFor({
        level: values.level,
        classGrade: values.classGrade,
        subjectId,
      });
      next.code = code;
      next.title = title;
      setEditingSubject(false);
    }
    set(next);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = {
        code: values.code,
        title: values.title,
        instructor: values.instructor,
        examType: values.examType,
        examDate: values.examDate,
        level: values.level,
        classGrade: isBoardLevel ? values.classGrade : null,
        groupId: isBoardLevel ? values.groupId : null,
        boardId: isBoardLevel ? values.boardId : null,
        subjectId: isBoardLevel || isCambridgeLevel ? values.subjectId : null,
        university: isUniversity ? resolveUniversity(values.university) : null,
        degree: isUniversity ? values.degree : null,
      };
      const res = course
        ? await api(`/api/courses/${course.id}`, { method: "PATCH", body })
        : await api("/api/courses", { method: "POST", body });
      onSaved?.(res.course);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const canSubmit = !hasPicker || Boolean(values.subjectId);

  return (
    <form id="course-form" onSubmit={submit} className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <div>
        <span className="mb-1.5 block text-[14px] font-medium text-ink">Level</span>
        <Tabs
          tabs={STUDY_LEVELS.map((l) => ({ value: l.id, label: l.short ?? l.name }))}
          value={values.level}
          onChange={pickLevel}
        />
      </div>

      {isUniversity && <UniversityFields values={values} set={set} uol={uol} />}

      {hasPicker &&
        (editingSubject ? (
          isBoardLevel ? (
            <BoardFields
              values={values}
              set={set}
              lvl={lvl}
              groups={groups}
              subjects={subjects}
              pickSubject={pickSubject}
            />
          ) : (
            <CambridgeFields values={values} subjects={subjects} pickSubject={pickSubject} />
          )
        ) : (
          <SubjectSummary values={values} lvl={lvl} onChange={() => setEditingSubject(true)} />
        ))}

      {(!hasPicker || values.subjectId) &&
        // University (and an older, catalog-less course) have no auto-fill to rely on, so always
        // show the real inputs there — only a board/Cambridge subject pick is worth collapsing.
        (editingCode || !hasPicker ? (
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <Field label="Code" htmlFor="code">
              <Input
                id="code"
                value={values.code}
                onChange={setField("code")}
                placeholder="AI-101"
                required
                maxLength={16}
                className="uppercase"
              />
            </Field>
            <Field label="Course title" htmlFor="title">
              <Input
                id="title"
                value={values.title}
                onChange={setField("title")}
                placeholder="Introduction to AI"
                required
                maxLength={100}
              />
            </Field>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper-2 px-3 py-2">
            <div className="min-w-0 truncate text-[14px]">
              <span className="font-mono text-ink-3">{values.code}</span>{" "}
              <span className="font-medium">{values.title}</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0"
              onClick={() => setEditingCode(true)}
            >
              Edit code & title
            </Button>
          </div>
        ))}

      {hasPicker && !values.subjectId && (
        <p className="text-[13.5px] text-ink-3">Pick a subject above to continue.</p>
      )}

      <Field label="Instructor" htmlFor="instructor" hint="Optional — useful if papers differ by teacher.">
        <Input id="instructor" value={values.instructor} onChange={setField("instructor")} maxLength={80} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Preparing for" htmlFor="examType">
          <Select id="examType" value={values.examType} onChange={setField("examType")}>
            <option value="final">Final</option>
            <option value="mid">Mid-term</option>
            <option value="quiz">Quiz</option>
          </Select>
        </Field>
        <Field label="Exam date" htmlFor="examDate" hint="Optional">
          <Input id="examDate" type="date" value={values.examDate} onChange={setField("examDate")} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={busy} disabled={!canSubmit}>
          {course ? "Save changes" : "Create course"}
        </Button>
      </div>
    </form>
  );
}

/** "Physics · Class 9 · BISE Lahore" / "O Level · Physics (5054)" — tap Change to reopen the picker. */
function SubjectSummary({ values, lvl, onChange }) {
  const subject = values.subjectId ? subjectInfo(values.level, values.subjectId) : null;
  const parts =
    lvl.kind === "cambridge"
      ? [lvl.long, subject ? `${subject.name} (${subject.code})` : null]
      : [
          subject?.name,
          values.classGrade ? CLASS_NAMES[values.classGrade] : null,
          values.boardId ? BOARD_BY_ID[values.boardId]?.short : null,
        ];
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper-2 px-3 py-2.5">
      <div className="min-w-0 truncate text-[14.5px] font-medium">{parts.filter(Boolean).join(" · ")}</div>
      <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={onChange}>
        Change
      </Button>
    </div>
  );
}

function UniversityFields({ values, set, uol }) {
  const faculty = useMemo(
    () => UOL_FACULTIES.find((f) => f.degrees.includes(values.degree)) ?? null,
    [values.degree],
  );
  return (
    <div className="space-y-3 rounded-xl border border-line bg-paper-2 p-3">
      <Field label="University" htmlFor="university" hint="Type your own if it's not University of Lahore.">
        <Input
          id="university"
          value={values.university}
          onChange={(e) => set({ university: e.target.value, degree: "" })}
          placeholder="University of Lahore"
          maxLength={120}
        />
      </Field>
      {uol ? (
        <Field
          label="Degree"
          htmlFor="degree"
          hint="University of Lahore's own faculties and degree programs."
        >
          <Select id="degree" value={values.degree} onChange={(e) => set({ degree: e.target.value })}>
            <option value="">Choose your degree</option>
            {UOL_FACULTIES.map((f) => (
              <optgroup key={f.id} label={f.name}>
                {f.degrees.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
          {faculty && <p className="text-[13px] text-ink-3">{faculty.name}</p>}
        </Field>
      ) : (
        <Field label="Degree" htmlFor="degree-input" hint="Pick one, or type your own.">
          <Input
            id="degree-input"
            list="degree-options"
            value={values.degree}
            onChange={(e) => set({ degree: e.target.value })}
            placeholder="BS Computer Science"
            maxLength={120}
          />
          <datalist id="degree-options">
            {DEGREE_GROUPS.flatMap((g) => g.degrees).map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </Field>
      )}
    </div>
  );
}

function BoardFields({ values, set, lvl, groups, subjects, pickSubject }) {
  return (
    <div className="space-y-3 rounded-xl border border-line bg-paper-2 p-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Class" htmlFor="classGrade">
          <Select
            id="classGrade"
            value={values.classGrade ?? ""}
            onChange={(e) => set({ classGrade: Number(e.target.value), subjectId: null })}
          >
            {lvl.classes.map((c) => (
              <option key={c} value={c}>
                {CLASS_NAMES[c]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Board"
          htmlFor="boardId"
          hint="Optional — narrows the subject list to your board's region."
        >
          <Select
            id="boardId"
            value={values.boardId ?? ""}
            onChange={(e) => set({ boardId: e.target.value || null, subjectId: null })}
          >
            <option value="">Any board</option>
            {REGIONS.map((r) => {
              const list = boardsFor(values.level).filter((b) => b.region === r.id);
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
      </div>
      <div>
        <span className="mb-1.5 block text-[14px] font-medium text-ink">Group</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Group">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={values.groupId === g.id}
              onClick={() => set({ groupId: g.id, subjectId: null })}
              className={`h-9 rounded-lg border px-3 text-[14px] font-medium transition-colors ${
                values.groupId === g.id
                  ? "border-ink bg-ink text-paper"
                  : "border-line-2 bg-card text-ink-2 hover:text-ink"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>
      <Field label="Subject" htmlFor="subjectId" hint="Fills in the course code and title for you.">
        <Select
          id="subjectId"
          value={values.subjectId ?? ""}
          onChange={(e) => pickSubject(e.target.value || null)}
        >
          <option value="">Choose a subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

function CambridgeFields({ values, subjects, pickSubject }) {
  return (
    <div className="rounded-xl border border-line bg-paper-2 p-3">
      <Field label="Subject" htmlFor="subjectId" hint="Fills in the course code and title for you.">
        <Select
          id="subjectId"
          value={values.subjectId ?? ""}
          onChange={(e) => pickSubject(e.target.value || null)}
        >
          <option value="">Choose a subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.code})
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
