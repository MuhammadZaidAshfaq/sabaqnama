import { z } from "zod";
import {
  LEVEL_IDS,
  ALL_SESSION_IDS,
  validateSlot,
  BOARD_BY_ID,
  BOARD_GROUPS,
  LEVEL_BY_ID,
  subjectsFor,
} from "./catalog.js";
import { STUDY_LEVEL_IDS, resolveUniversity } from "./education.js";

export const QUESTION_TYPES = ["theory", "numerical", "derivation", "design", "code", "mcq", "short"];
export const EXAM_TYPES = ["quiz", "mid", "final"];
export const TERMS = ["Spring", "Summer", "Fall", "Annual", "Supplementary", "June", "November"];
/** Board and Cambridge sessions are complete exams, so their labels skip "Final". */
export const SESSION_TERMS = ["Annual", "Supplementary", "June", "November"];
export const LANGUAGES = ["en", "roman-ur"];

const trimmed = (min, max, label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const uuid = z.uuid("Invalid id");

const emailField = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(120, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

const emptyToNull = (v) => (v === "" || v === undefined ? null : v);

/** Where a student studies. Board fields only for Matric / Intermediate; checked against the catalog. */
const studyFields = {
  studyLevel: z.enum(STUDY_LEVEL_IDS, "Choose where you study").default("university"),
  university: optionalText(120, "University or school").transform(resolveUniversity),
  program: optionalText(100, "Degree"),
  boardId: z.preprocess(emptyToNull, z.string().max(20).nullable().optional()),
  classGrade: z.preprocess(emptyToNull, z.coerce.number().int().nullable().optional()),
  groupId: z.preprocess(emptyToNull, z.string().max(40).nullable().optional()),
};

const isBoardLevel = (level) => level === "matric" || level === "inter";

function checkStudy(v, ctx) {
  if (!isBoardLevel(v.studyLevel)) return;
  if (v.boardId && !BOARD_BY_ID[v.boardId]?.levels.includes(v.studyLevel))
    ctx.addIssue({
      code: "custom",
      message: "That board doesn't set papers for this level.",
      path: ["boardId"],
    });
  if (v.classGrade != null && !LEVEL_BY_ID[v.studyLevel].classes.includes(v.classGrade))
    ctx.addIssue({ code: "custom", message: "Choose a class for this level.", path: ["classGrade"] });
  if (v.groupId && !BOARD_GROUPS[v.studyLevel].some((g) => g.id === v.groupId))
    ctx.addIssue({ code: "custom", message: "Choose a group for this level.", path: ["groupId"] });
}

/** Board details only make sense for school and college students; a degree only for university. */
function cleanStudy(v) {
  const board = isBoardLevel(v.studyLevel);
  return {
    ...v,
    program: v.studyLevel === "university" ? v.program : null,
    boardId: board ? (v.boardId ?? null) : null,
    classGrade: board ? (v.classGrade ?? null) : null,
    groupId: board ? (v.groupId ?? null) : null,
  };
}

export const RegisterInput = z
  .object({
    name: trimmed(2, 60, "Name"),
    email: emailField,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters"),
    ...studyFields,
  })
  .superRefine(checkStudy)
  .transform(cleanStudy);

export const LoginInput = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password").max(72),
});

export const ProfileInput = z
  .object({
    name: trimmed(2, 60, "Name"),
    ...studyFields,
    feedbackLanguage: z.enum(LANGUAGES),
  })
  .superRefine(checkStudy)
  .transform(cleanStudy);

export const PasswordInput = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(72),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(72, "New password must be at most 72 characters"),
});

const optionalId = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .optional()
    .nullable()
    .or(z.literal(""))
    .transform((v) => (v ? v : null));

export const CourseInput = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "Course code must be at least 2 characters")
      .max(16, "Course code must be at most 16 characters")
      .regex(/^[A-Za-z0-9\- ]+$/, "Course code can only use letters, numbers, spaces and dashes"),
    title: trimmed(3, 100, "Course title"),
    instructor: optionalText(80, "Instructor"),
    examType: z.enum(EXAM_TYPES),
    examDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Exam date must be a date")
      .optional()
      .nullable()
      .or(z.literal(""))
      .transform((v) => (v ? v : null)),
    // Catalog link, set by the level/class/subject picker in CourseFormModal (lib/catalog.js).
    // Left null for a freehand course (older courses, or a university course with no catalog entry).
    level: z
      .enum(STUDY_LEVEL_IDS)
      .optional()
      .nullable()
      .or(z.literal(""))
      .transform((v) => (v ? v : null)),
    classGrade: z.coerce
      .number()
      .int()
      .optional()
      .nullable()
      .or(z.literal(""))
      .transform((v) => (v ? Number(v) : null)),
    groupId: optionalId(40, "Group"),
    boardId: optionalId(40, "Board"),
    subjectId: optionalId(60, "Subject"),
    university: optionalText(120, "University"),
    degree: optionalText(120, "Degree"),
  })
  .refine((v) => {
    if (!v.level || v.level === "university") return true;
    const lvl = LEVEL_BY_ID[v.level];
    if (!lvl) return false;
    if (lvl.kind === "board") {
      if (!lvl.classes.includes(v.classGrade)) return false;
      if (v.groupId && !(BOARD_GROUPS[v.level] ?? []).some((g) => g.id === v.groupId)) return false;
      if (v.boardId && !BOARD_BY_ID[v.boardId]?.levels.includes(v.level)) return false;
      if (
        v.subjectId &&
        !subjectsFor(v.level, { group: v.groupId, boardId: v.boardId }).some((s) => s.id === v.subjectId)
      )
        return false;
    } else {
      if (v.classGrade != null || v.boardId || v.groupId) return false;
      if (v.subjectId && !subjectsFor(v.level).some((s) => s.id === v.subjectId)) return false;
    }
    return true;
  }, "That level, class, board or subject combination isn't valid.");

export const TopicInput = z.object({
  name: trimmed(2, 80, "Topic name"),
  description: optionalText(240, "Description"),
});

export const SyllabusInput = z.object({
  outline: trimmed(60, 12000, "Course outline"),
  mode: z.enum(["append", "replace"]).default("replace"),
});

export const SyllabusDraftInput = z.object({
  mode: z.enum(["append", "replace"]).default("replace"),
});

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Exam date must be a date")
  .optional()
  .nullable()
  .or(z.literal(""))
  .transform((v) => (v ? v : null));

const paperFields = {
  examType: z.enum(EXAM_TYPES),
  term: z.enum(TERMS),
  year: z.coerce
    .number()
    .int()
    .min(2000, "Year must be 2000 or later")
    .max(new Date().getFullYear() + 1, "Year is in the future"),
  university: optionalText(80, "University"),
  heldOn: dateField,
};

/** The exam date, if given, must fall within a year of the paper's year (catches typos). */
const heldOnMatchesYear = (v) => !v.heldOn || Math.abs(Number(v.heldOn.slice(0, 4)) - v.year) <= 1;
const heldOnMessage = { message: "The exam date doesn't match the paper's year", path: ["heldOn"] };

export const PaperMeta = z
  .object({ courseId: uuid, ...paperFields })
  .refine(heldOnMatchesYear, heldOnMessage);
export const PaperPatch = z.object(paperFields).refine(heldOnMatchesYear, heldOnMessage);

export const QuestionPatch = z
  .object({
    topicId: uuid.nullable().optional(),
    number: trimmed(1, 16, "Question number").optional(),
    text: trimmed(5, 4000, "Question text").optional(),
    marks: z.number().min(0).max(100).nullable().optional(),
    questionType: z.enum(QUESTION_TYPES).optional(),
    difficulty: z.number().int().min(1).max(3).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const QuestionQuery = z.object({
  courseId: uuid.optional(),
  topicId: z.union([uuid, z.literal("untagged")]).optional(),
  paperId: uuid.optional(),
  type: z.enum(QUESTION_TYPES).optional(),
  q: z.string().trim().max(100).optional(),
  source: z.enum(["all", "papers", "practice"]).default("all"),
  page: z.coerce.number().int().min(1).default(1),
});

export const PracticeInput = z.object({ courseId: uuid, topicId: uuid });

export const AttemptInput = z.object({
  answer: trimmed(20, 6000, "Answer"),
});

export const CHALLENGE_SIZE = 3;

export const ChallengeCreateInput = z.object({
  courseId: uuid,
  practiceIds: z
    .array(uuid)
    .length(CHALLENGE_SIZE, `Pick exactly ${CHALLENGE_SIZE} questions`)
    .refine((ids) => new Set(ids).size === ids.length, "A question was picked twice"),
});

export const ChallengeEntryInput = z.object({
  answers: z
    .array(z.string().max(4000, "An answer can be at most 4000 characters"))
    .length(CHALLENGE_SIZE, `Answer all ${CHALLENGE_SIZE} questions`)
    .refine(
      (list) => list.some((a) => a.trim().length >= 20),
      "Write at least one full answer (20+ characters)",
    ),
});

export const MOCK_FOCUS = ["radar", "weak", "syllabus"];
export const MOCK_DURATIONS = [30, 60, 90, 120, 180];

export const MockCreateInput = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("generated"),
    courseId: uuid,
    focus: z.enum(MOCK_FOCUS),
    durationMinutes: z.coerce
      .number()
      .int()
      .refine((v) => MOCK_DURATIONS.includes(v), "Pick a listed duration"),
  }),
  z.object({
    mode: z.literal("custom"),
    courseId: uuid,
    title: trimmed(3, 80, "Title"),
    durationMinutes: z.coerce
      .number()
      .int()
      .refine((v) => MOCK_DURATIONS.includes(v), "Pick a listed duration"),
    questionIds: z
      .array(uuid)
      .min(1, "Pick at least one question")
      .max(15, "A paper can have at most 15 questions")
      .refine((ids) => new Set(ids).size === ids.length, "A question was picked twice"),
  }),
]);

export const MockAnswersInput = z.object({
  answers: z
    .array(
      z.object({ itemId: uuid, answer: z.string().max(4000, "An answer can be at most 4000 characters") }),
    )
    .max(15),
});

export const SolveInput = z.object({
  targetType: z.enum(["question", "practice", "mock"]),
  targetId: uuid,
});

export const PaperFiles = {
  maxFiles: 5,
  maxTotalBytes: 4 * 1024 * 1024,
  types: {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf",
  },
};

// ---------------------------------------------------------------------------------------------
// Past-paper library

const blankToNull = (v) => (v === "" || v === undefined || v === null ? null : v);

export const LibraryMeta = z
  .object({
    level: z.enum(LEVEL_IDS, "Choose a level"),
    classGrade: z.preprocess(blankToNull, z.coerce.number().int().nullable()),
    subjectId: z.string().trim().min(1, "Choose a subject").max(40),
    boardId: z.preprocess(blankToNull, z.string().trim().max(20).nullable()),
    year: z.coerce.number().int("Choose a year"),
    session: z.enum(ALL_SESSION_IDS, "Choose a session"),
    paperCode: z
      .string()
      .trim()
      .max(20, "Paper / group must be at most 20 characters")
      .regex(/^[A-Za-z0-9 ()\-/.]*$/, "Paper / group can use letters, numbers, spaces and - / ( )")
      .optional()
      .transform((v) => v ?? ""),
  })
  .superRefine((v, ctx) => {
    const problem = validateSlot(v);
    if (problem) ctx.addIssue({ code: "custom", message: problem, path: ["subjectId"] });
  });

export const LibraryQuery = z.object({
  level: z.enum(LEVEL_IDS, "Choose a level"),
  classGrade: z.preprocess(blankToNull, z.coerce.number().int().nullable()),
  boardId: z.preprocess(blankToNull, z.string().trim().max(20).nullable()),
  subjectId: z.preprocess(blankToNull, z.string().trim().max(40).nullable()),
});

export const REPORT_REASONS = ["wrong-details", "not-a-paper", "unreadable", "duplicate"];
export const LibraryReportInput = z.object({ reason: z.enum(REPORT_REASONS, "Choose a reason") });

export const LibraryAddInput = z.object({ courseId: uuid.optional().nullable() });

export const AdminUsersQuery = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  q: z.string().trim().max(100, "Search is too long").default(""),
});

export const AdminHidePaper = z.object({ hidden: z.boolean() });
