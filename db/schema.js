import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    // where the student studies: university, or a board class (matric / inter), or Cambridge
    studyLevel: text("study_level").notNull().default("university"),
    university: text("university"), // university name, or the school / college name
    program: text("program"), // degree (university students)
    boardId: text("board_id"), // matric / inter: lib/catalog.js board
    classGrade: integer("class_grade"), // 9–12
    groupId: text("group_id"), // e.g. pre-medical, ics
    feedbackLanguage: text("feedback_language").notNull().default("en"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    succeeded: boolean("succeeded").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("auth_attempts_email_idx").on(t.email, t.createdAt)],
);

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    instructor: text("instructor"),
    examType: text("exam_type").notNull().default("final"),
    examDate: date("exam_date"),
    isSample: boolean("is_sample").notNull().default(false),
    // Catalog link, set when the course was created from the level/class/subject picker (lib/catalog.js)
    // instead of typed freehand. Null for older courses and for a university course with no real
    // per-subject catalog (lib/education.js / lib/uol.js) to pick from.
    level: text("level"), // matric | inter | olevel | alevel | university
    classGrade: integer("class_grade"), // 9–12
    groupId: text("group_id"), // e.g. pre-medical, ics
    boardId: text("board_id"), // matric / inter board
    subjectId: text("subject_id"), // lib/catalog.js subject id
    university: text("university"), // university-level courses only
    degree: text("degree"), // university-level courses only
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("courses_user_idx").on(t.userId, t.createdAt)],
);

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("topics_course_idx").on(t.courseId, t.position)],
);

export const papers = pgTable(
  "papers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    examType: text("exam_type").notNull(),
    year: integer("year").notNull(),
    term: text("term").notNull(),
    university: text("university"),
    heldOn: date("held_on"),
    // set when the paper was copied from the shared past-paper library (its files stay there)
    libraryPaperId: uuid("library_paper_id").references(() => libraryPapers.id, { onDelete: "set null" }),
    files: jsonb("files").notNull().default([]),
    status: text("status").notNull().default("processing"),
    errorMessage: text("error_message"),
    totalMarks: real("total_marks"),
    model: text("model"),
    promptVersion: text("prompt_version"),
    createdAt: createdAt(),
  },
  (t) => [index("papers_course_idx").on(t.courseId, t.year)],
);

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    paperId: uuid("paper_id")
      .notNull()
      .references(() => papers.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    text: text("text").notNull(),
    marks: real("marks"),
    questionType: text("question_type").notNull(),
    difficulty: integer("difficulty").notNull().default(2),
    topicId: uuid("topic_id").references(() => topics.id, { onDelete: "set null" }),
    aiTopicId: uuid("ai_topic_id").references(() => topics.id, { onDelete: "set null" }),
    tagConfidence: real("tag_confidence"),
    reviewed: boolean("reviewed").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("questions_user_course_idx").on(t.userId, t.courseId),
    index("questions_paper_idx").on(t.paperId, t.position),
    index("questions_topic_idx").on(t.topicId),
  ],
);

export const practiceItems = pgTable(
  "practice_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id").references(() => topics.id, { onDelete: "set null" }),
    question: text("question").notNull(),
    questionType: text("question_type").notNull(),
    totalMarks: real("total_marks").notNull(),
    markingGuide: jsonb("marking_guide").notNull(),
    sourceQuestionIds: jsonb("source_question_ids").notNull().default([]),
    model: text("model"),
    createdAt: createdAt(),
  },
  (t) => [index("practice_user_course_idx").on(t.userId, t.courseId, t.createdAt)],
);

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    practiceId: uuid("practice_id")
      .notNull()
      .references(() => practiceItems.id, { onDelete: "cascade" }),
    answer: text("answer").notNull(),
    score: real("score").notNull(),
    totalMarks: real("total_marks").notNull(),
    feedback: jsonb("feedback").notNull(),
    model: text("model"),
    createdAt: createdAt(),
  },
  (t) => [index("attempts_practice_idx").on(t.practiceId, t.createdAt)],
);

export const solutions = pgTable(
  "solutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(), // question | practice | mock
    targetId: uuid("target_id").notNull(),
    content: jsonb("content").notNull(),
    language: text("language").notNull(),
    model: text("model"),
    promptVersion: text("prompt_version"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("solutions_target_idx").on(t.userId, t.targetType, t.targetId, t.language)],
);

export const mockPapers = pgTable(
  "mock_papers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    mode: text("mode").notNull(), // generated | custom
    focus: text("focus"), // radar | weak | syllabus (generated only)
    durationMinutes: integer("duration_minutes").notNull(),
    totalMarks: real("total_marks").notNull(),
    basedOnPaperId: uuid("based_on_paper_id").references(() => papers.id, { onDelete: "set null" }),
    basedOnLabel: text("based_on_label"),
    status: text("status").notNull().default("ready"), // ready | in_progress | submitted
    startedAt: timestamp("started_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    score: real("score"),
    summary: jsonb("summary"),
    model: text("model"),
    createdAt: createdAt(),
  },
  (t) => [index("mock_papers_user_course_idx").on(t.userId, t.courseId, t.createdAt)],
);

export const mockItems = pgTable(
  "mock_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mockId: uuid("mock_id")
      .notNull()
      .references(() => mockPapers.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    number: text("number").notNull(),
    source: text("source").notNull(), // generated | past
    sourceQuestionId: uuid("source_question_id").references(() => questions.id, { onDelete: "set null" }),
    sourceLabel: text("source_label"),
    topicId: uuid("topic_id").references(() => topics.id, { onDelete: "set null" }),
    question: text("question").notNull(),
    questionType: text("question_type").notNull(),
    marks: real("marks").notNull(),
    markingGuide: jsonb("marking_guide").notNull(),
    answer: text("answer").notNull().default(""),
    awarded: real("awarded"),
    feedback: jsonb("feedback"),
  },
  (t) => [index("mock_items_mock_idx").on(t.mockId, t.position)],
);

/**
 * The past-paper library. Board papers are shared with every student; Cambridge papers stay
 * private to the student who added them. Slot fields (level, class, subject, board, year,
 * session) are validated against lib/catalog.js.
 */
export const libraryPapers = pgTable(
  "library_papers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // kept when the uploader deletes their account, so shared papers stay available (anonymously)
    uploaderId: uuid("uploader_id").references(() => users.id, { onDelete: "set null" }),
    level: text("level").notNull(), // matric | inter | olevel | alevel
    classGrade: integer("class_grade"), // 9–12 for board papers
    subjectId: text("subject_id").notNull(),
    boardId: text("board_id"), // null for Cambridge
    year: integer("year").notNull(),
    session: text("session").notNull(), // annual | supplementary | june | november
    paperCode: text("paper_code").notNull().default(""), // "Group I", "Objective", Cambridge "12"
    visibility: text("visibility").notNull(), // shared | private
    status: text("status").notNull().default("processing"), // processing | ready
    hidden: boolean("hidden").notNull().default(false),
    reportCount: integer("report_count").notNull().default(0),
    files: jsonb("files").notNull().default([]),
    questionCount: integer("question_count").notNull().default(0),
    totalMarks: real("total_marks"),
    legibility: text("legibility"),
    model: text("model"),
    promptVersion: text("prompt_version"),
    createdAt: createdAt(),
  },
  (t) => [
    index("library_slot_idx").on(t.level, t.subjectId, t.boardId, t.classGrade, t.year),
    index("library_uploader_idx").on(t.uploaderId),
  ],
);

export const libraryQuestions = pgTable(
  "library_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    libraryPaperId: uuid("library_paper_id")
      .notNull()
      .references(() => libraryPapers.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    text: text("text").notNull(),
    marks: real("marks"),
    questionType: text("question_type").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [index("library_questions_paper_idx").on(t.libraryPaperId, t.position)],
);

export const libraryReports = pgTable(
  "library_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    libraryPaperId: uuid("library_paper_id")
      .notNull()
      .references(() => libraryPapers.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("library_reports_unique").on(t.libraryPaperId, t.userId)],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    ok: boolean("ok").notNull().default(true),
    // which provider:model answered and how long the whole call took (for the public status page)
    model: text("model"),
    ms: integer("ms"),
    createdAt: createdAt(),
  },
  (t) => [index("ai_usage_user_idx").on(t.userId, t.createdAt), index("ai_usage_time_idx").on(t.createdAt)],
);

/**
 * Spaced repetition: a practice question answered without full marks comes back after
 * 1, then 3, then 7 days (lib/review.js). Full marks at the last step retires it.
 */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    practiceId: uuid("practice_id")
      .notNull()
      .references(() => practiceItems.id, { onDelete: "cascade" }),
    step: integer("step").notNull().default(0),
    dueOn: date("due_on").notNull(),
    lastScore: real("last_score").notNull(),
    lastTotal: real("last_total").notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("reviews_practice_idx").on(t.userId, t.practiceId),
    index("reviews_due_idx").on(t.userId, t.dueOn),
  ],
);

/** Challenge a friend: a frozen copy of three practice questions, shared by a short code. */
export const challenges = pgTable(
  "challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseTitle: text("course_title").notNull(),
    // [{ question, questionType, totalMarks, markingGuide: { points, modelAnswer } }]
    questions: jsonb("questions").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("challenges_code_idx").on(t.code), index("challenges_owner_idx").on(t.ownerId)],
);

export const challengeEntries = pgTable(
  "challenge_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    score: real("score").notNull(),
    total: real("total").notNull(),
    // [{ score, total, summary }] per question; answers themselves stay private
    results: jsonb("results").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("challenge_entries_unique").on(t.challengeId, t.userId)],
);
