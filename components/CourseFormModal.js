"use client";

import { useState } from "react";
import { Modal, Button, Field, Input, Select, Alert } from "@/components/ui";
import { api } from "@/lib/client";

const empty = { code: "", title: "", instructor: "", examType: "final", examDate: "" };

export function CourseFormModal({ open, onClose, onSaved, course }) {
  return (
    <Modal open={open} onClose={onClose} title={course ? "Edit course" : "New course"}>
      {/* Mounted fresh each time the dialog opens, so it always starts from the course's values. */}
      <CourseForm course={course} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function CourseForm({ course, onClose, onSaved }) {
  const [values, setValues] = useState(() =>
    course
      ? { ...empty, ...course, instructor: course.instructor ?? "", examDate: course.examDate ?? "" }
      : empty,
  );
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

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

  return (
    <form id="course-form" onSubmit={submit} className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid grid-cols-[1fr_2fr] gap-3">
        <Field label="Code" htmlFor="code">
          <Input
            id="code"
            value={values.code}
            onChange={set("code")}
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
            onChange={set("title")}
            placeholder="Introduction to AI"
            required
            maxLength={100}
          />
        </Field>
      </div>
      <Field label="Instructor" htmlFor="instructor" hint="Optional — useful if papers differ by teacher.">
        <Input id="instructor" value={values.instructor} onChange={set("instructor")} maxLength={80} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Preparing for" htmlFor="examType">
          <Select id="examType" value={values.examType} onChange={set("examType")}>
            <option value="final">Final</option>
            <option value="mid">Mid-term</option>
            <option value="quiz">Quiz</option>
          </Select>
        </Field>
        <Field label="Exam date" htmlFor="examDate" hint="Optional">
          <Input id="examDate" type="date" value={values.examDate} onChange={set("examDate")} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          {course ? "Save changes" : "Create course"}
        </Button>
      </div>
    </form>
  );
}
