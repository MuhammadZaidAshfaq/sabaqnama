// The Pakistan past-paper catalog: levels, classes, groups, subjects, examination boards and
// exam sessions. Shared by the server (validation) and the browser (browsing), so it is plain data.
//
// Sources (checked December 2026):
// - Boards and jurisdictions: Wikipedia "List of education boards in Pakistan"; KP's Elementary &
//   Secondary Education Department board list; board websites as listed by ProPakistani and APP.
// - Balochistan: one examining board (BBISE, Quetta) with regional offices in Turbat, Loralai,
//   Khuzdar and other cities.
// - Gilgit-Baltistan: government schools sit SSC/HSSC exams with FBISE (no separate GB board yet).
// - 2020: all board exams were cancelled nationwide because of COVID-19 (IBCC promotion policy);
//   a few Punjab boards had already held Class 10 theory papers before the lockdown.
// - 2021: boards examined elective subjects only (plus Mathematics in Classes 9–10); compulsory
//   subjects were not examined (Federal Education Ministry, 2 June 2021; FBISE notification).
// - Cambridge: subject codes from Cambridge International's syllabus lists; Pakistan sits the June
//   and November series; the May/June 2020 series was cancelled. Cambridge does not allow its past
//   papers to be republished, so O/A Level papers in Sabaqnama are private to the student who adds them.

export const LIBRARY_YEARS_BACK = 10;

/** The last ten exam years, newest first. */
export function libraryYears(now = new Date()) {
  const last = now.getFullYear();
  return Array.from({ length: LIBRARY_YEARS_BACK }, (_, i) => last - i);
}

export const REGIONS = [
  { id: "federal", name: "Federal (Islamabad, cantonments, Gilgit-Baltistan)" },
  { id: "punjab", name: "Punjab" },
  { id: "kp", name: "Khyber Pakhtunkhwa" },
  { id: "sindh", name: "Sindh" },
  { id: "balochistan", name: "Balochistan" },
  { id: "ajk", name: "Azad Jammu & Kashmir" },
  { id: "private", name: "University examination boards" },
];

const BOTH = ["matric", "inter"];

/** Every board that sets SSC (Matric) and/or HSSC (Intermediate) papers. */
export const BOARDS = [
  {
    id: "fbise",
    short: "FBISE",
    name: "Federal Board of Intermediate and Secondary Education",
    city: "Islamabad",
    region: "federal",
    est: 1975,
    website: "https://www.fbise.edu.pk",
    levels: BOTH,
    note: "Also examines Gilgit-Baltistan's government schools and cantonment and garrison schools across Pakistan.",
  },
  // Punjab — nine division-level boards
  {
    id: "lahore",
    short: "BISE Lahore",
    city: "Lahore",
    region: "punjab",
    est: 1954,
    website: "https://www.biselahore.com",
  },
  {
    id: "gujranwala",
    short: "BISE Gujranwala",
    city: "Gujranwala",
    region: "punjab",
    est: 1976,
    website: "https://www.bisegrw.edu.pk",
  },
  {
    id: "faisalabad",
    short: "BISE Faisalabad",
    city: "Faisalabad",
    region: "punjab",
    est: 1988,
    website: "http://www.bisefsd.edu.pk",
  },
  {
    id: "multan",
    short: "BISE Multan",
    city: "Multan",
    region: "punjab",
    est: 1968,
    website: "https://web.bisemultan.edu.pk",
  },
  {
    id: "rawalpindi",
    short: "BISE Rawalpindi",
    city: "Rawalpindi",
    region: "punjab",
    est: 1977,
    website: "https://biserawalpindi.edu.pk",
  },
  {
    id: "sargodha",
    short: "BISE Sargodha",
    city: "Sargodha",
    region: "punjab",
    est: 1968,
    website: "https://www.bisesargodha.edu.pk",
  },
  {
    id: "bahawalpur",
    short: "BISE Bahawalpur",
    city: "Bahawalpur",
    region: "punjab",
    est: 1998,
    website: "https://bisebwp.edu.pk",
  },
  {
    id: "dgkhan",
    short: "BISE D.G. Khan",
    city: "Dera Ghazi Khan",
    region: "punjab",
    est: 1989,
    website: "https://www.bisedgkhan.edu.pk",
  },
  {
    id: "sahiwal",
    short: "BISE Sahiwal",
    city: "Sahiwal",
    region: "punjab",
    est: 2012,
    website: "https://bisesahiwal.edu.pk",
  },
  // Khyber Pakhtunkhwa — eight boards
  {
    id: "peshawar",
    short: "BISE Peshawar",
    city: "Peshawar",
    region: "kp",
    est: 1961,
    website: "https://www.bisep.edu.pk",
  },
  {
    id: "mardan",
    short: "BISE Mardan",
    city: "Mardan",
    region: "kp",
    est: 1975,
    website: "https://web.bisemdn.edu.pk",
  },
  {
    id: "abbottabad",
    short: "BISE Abbottabad",
    city: "Abbottabad",
    region: "kp",
    est: 1990,
    website: "https://www.biseatd.edu.pk",
  },
  {
    id: "swat",
    short: "BISE Swat",
    city: "Swat",
    region: "kp",
    est: 1992,
    website: "https://www.bisess.edu.pk/site/",
  },
  {
    id: "malakand",
    short: "BISE Malakand",
    city: "Malakand",
    region: "kp",
    est: 1961,
    website: "https://www.bisemalakand.edu.pk",
  },
  {
    id: "kohat",
    short: "BISE Kohat",
    city: "Kohat",
    region: "kp",
    est: 2002,
    website: "https://www.bisekt.edu.pk",
  },
  {
    id: "bannu",
    short: "BISE Bannu",
    city: "Bannu",
    region: "kp",
    est: 1990,
    website: "https://www.biseb.edu.pk",
  },
  {
    id: "dikhan",
    short: "BISE D.I. Khan",
    city: "Dera Ismail Khan",
    region: "kp",
    est: 2006,
    website: "https://www.bisedik.edu.pk",
  },
  // Sindh — Karachi has separate secondary and intermediate boards
  {
    id: "bsek",
    short: "BSEK Karachi",
    name: "Board of Secondary Education Karachi",
    city: "Karachi",
    region: "sindh",
    est: 1950,
    website: "https://www.bsek.edu.pk",
    levels: ["matric"],
  },
  {
    id: "biek",
    short: "BIEK Karachi",
    name: "Board of Intermediate Education Karachi",
    city: "Karachi",
    region: "sindh",
    est: 1974,
    website: "https://biek.edu.pk",
    levels: ["inter"],
  },
  {
    id: "hyderabad",
    short: "BISE Hyderabad",
    city: "Hyderabad",
    region: "sindh",
    est: 1961,
    website: "https://www.biseh.edu.pk",
  },
  {
    id: "sukkur",
    short: "BISE Sukkur",
    city: "Sukkur",
    region: "sindh",
    est: 1979,
    website: "https://www.bisesuksindh.edu.pk",
  },
  {
    id: "larkana",
    short: "BISE Larkana",
    city: "Larkana",
    region: "sindh",
    est: 1995,
    website: "https://www.biselrk.edu.pk",
  },
  {
    id: "mirpurkhas",
    short: "BISE Mirpurkhas",
    city: "Mirpur Khas",
    region: "sindh",
    est: 1973,
    website: "https://www.bisempk.edu.pk",
  },
  {
    id: "sba",
    short: "BISE Shaheed Benazirabad",
    city: "Shaheed Benazirabad (Nawabshah)",
    region: "sindh",
    est: 2015,
    website: "https://www.bisesba.edu.pk",
  },
  // Balochistan
  {
    id: "bbise",
    short: "BBISE Quetta",
    name: "Balochistan Board of Intermediate and Secondary Education",
    city: "Quetta",
    region: "balochistan",
    est: 1976,
    website: "https://www.bbiseqta.edu.pk",
    levels: BOTH,
    note: "One board examines all of Balochistan. Turbat, Loralai, Khuzdar and other cities have regional offices.",
  },
  // Azad Jammu & Kashmir
  {
    id: "ajk",
    short: "AJK BISE Mirpur",
    name: "AJK Board of Intermediate and Secondary Education",
    city: "Mirpur",
    region: "ajk",
    est: 1973,
    website: "https://www.ajkbise.net",
    levels: BOTH,
  },
  // Private university examination boards (federally recognised)
  {
    id: "akueb",
    short: "AKU-EB",
    name: "Aga Khan University Examination Board",
    city: "Karachi",
    region: "private",
    est: 2003,
    website: "https://examinationboard.aku.edu",
    levels: BOTH,
  },
  {
    id: "zueb",
    short: "ZUEB",
    name: "Ziauddin University Examination Board",
    city: "Karachi",
    region: "private",
    est: 2018,
    website: "https://zueb.edu.pk",
    levels: BOTH,
  },
].map((b) => ({
  levels: BOTH,
  name: `Board of Intermediate and Secondary Education, ${b.city.split(" (")[0]}`,
  ...b,
}));

export const BOARD_BY_ID = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

// ---------------------------------------------------------------------------------------------
// Board subjects (Matric and Intermediate)

/** compulsory: true marks subjects that weren't examined in 2021. */
export const BOARD_SUBJECTS = {
  english: { name: "English", code: "ENG", compulsory: true },
  urdu: { name: "Urdu", code: "URD", compulsory: true },
  islamiat: { name: "Islamiat", code: "ISL", compulsory: true },
  "pak-studies": { name: "Pakistan Studies", code: "PST", compulsory: true },
  tarjuma: {
    name: "Tarjuma-tul-Quran",
    code: "TQ",
    compulsory: true,
    note: "Only boards that have made it a compulsory subject examine it.",
  },
  sindhi: { name: "Sindhi", code: "SND", compulsory: true, regions: ["sindh"] },
  mathematics: { name: "Mathematics", code: "MATH" },
  physics: { name: "Physics", code: "PHY" },
  chemistry: { name: "Chemistry", code: "CHEM" },
  biology: { name: "Biology", code: "BIO" },
  "computer-science": { name: "Computer Science", code: "CS" },
  statistics: { name: "Statistics", code: "STAT" },
  economics: { name: "Economics", code: "ECO" },
};

const COMPULSORY = ["english", "urdu", "islamiat", "pak-studies", "tarjuma", "sindhi"];

export const BOARD_GROUPS = {
  matric: [
    {
      id: "science-biology",
      name: "Science (Biology)",
      leadsTo: "Pre-Medical",
      subjects: ["physics", "chemistry", "biology", "mathematics", ...COMPULSORY],
    },
    {
      id: "science-computer",
      name: "Science (Computer Science)",
      leadsTo: "Pre-Engineering or ICS",
      subjects: ["physics", "chemistry", "computer-science", "mathematics", ...COMPULSORY],
    },
  ],
  inter: [
    {
      id: "pre-medical",
      name: "Pre-Medical (FSc)",
      subjects: ["biology", "chemistry", "physics", ...COMPULSORY],
    },
    {
      id: "pre-engineering",
      name: "Pre-Engineering (FSc)",
      subjects: ["mathematics", "physics", "chemistry", ...COMPULSORY],
    },
    {
      id: "ics",
      name: "ICS",
      note: "ICS pairs Computer Science and Mathematics with Physics, Statistics or Economics.",
      subjects: ["computer-science", "mathematics", "physics", "statistics", "economics", ...COMPULSORY],
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Cambridge International (O Level, AS & A Level)

export const CAMBRIDGE_SUBJECTS = {
  olevel: [
    { id: "mathematics-d", name: "Mathematics (Syllabus D)", code: "4024", area: "Mathematics" },
    { id: "additional-mathematics", name: "Additional Mathematics", code: "4037", area: "Mathematics" },
    { id: "physics", name: "Physics", code: "5054", area: "Sciences" },
    { id: "chemistry", name: "Chemistry", code: "5070", area: "Sciences" },
    { id: "biology", name: "Biology", code: "5090", area: "Sciences" },
    { id: "computer-science", name: "Computer Science", code: "2210", area: "Sciences" },
    { id: "environmental-management", name: "Environmental Management", code: "5014", area: "Sciences" },
    { id: "english-language", name: "English Language", code: "1123", area: "Languages" },
    { id: "literature-in-english", name: "Literature in English", code: "2010", area: "Languages" },
    { id: "urdu-second-language", name: "Urdu – Second Language", code: "3248", area: "Languages" },
    {
      id: "urdu-first-language",
      name: "Urdu – First Language",
      code: "3247",
      area: "Languages",
      note: "June series only.",
    },
    { id: "islamiyat", name: "Islamiyat", code: "2058", area: "Humanities and business" },
    { id: "pakistan-studies", name: "Pakistan Studies", code: "2059", area: "Humanities and business" },
    { id: "economics", name: "Economics", code: "2281", area: "Humanities and business" },
    { id: "accounting", name: "Accounting", code: "7707", area: "Humanities and business" },
    { id: "business-studies", name: "Business Studies", code: "7115", area: "Humanities and business" },
    { id: "commerce", name: "Commerce", code: "7100", area: "Humanities and business" },
    { id: "sociology", name: "Sociology", code: "2251", area: "Humanities and business" },
  ],
  alevel: [
    { id: "mathematics", name: "Mathematics", code: "9709", area: "Mathematics" },
    { id: "further-mathematics", name: "Further Mathematics", code: "9231", area: "Mathematics" },
    { id: "physics", name: "Physics", code: "9702", area: "Sciences" },
    { id: "chemistry", name: "Chemistry", code: "9701", area: "Sciences" },
    { id: "biology", name: "Biology", code: "9700", area: "Sciences" },
    {
      id: "computer-science",
      name: "Computer Science",
      code: "9618",
      area: "Sciences",
      note: "Replaced 9608, whose last exams were in 2021.",
    },
    { id: "information-technology", name: "Information Technology", code: "9626", area: "Sciences" },
    { id: "english-general-paper", name: "English General Paper (AS only)", code: "8021", area: "Languages" },
    { id: "english-language", name: "English Language", code: "9093", area: "Languages" },
    { id: "urdu", name: "Urdu", code: "9676", area: "Languages" },
    { id: "urdu-language", name: "Urdu Language (AS only)", code: "8686", area: "Languages" },
    { id: "economics", name: "Economics", code: "9708", area: "Humanities and business" },
    { id: "accounting", name: "Accounting", code: "9706", area: "Humanities and business" },
    { id: "business", name: "Business", code: "9609", area: "Humanities and business" },
    { id: "psychology", name: "Psychology", code: "9990", area: "Humanities and business" },
    { id: "sociology", name: "Sociology", code: "9699", area: "Humanities and business" },
    { id: "law", name: "Law", code: "9084", area: "Humanities and business" },
  ],
};

// ---------------------------------------------------------------------------------------------
// Levels, classes and sessions

export const LEVELS = [
  { id: "matric", name: "Matric", long: "Matric (SSC)", kind: "board", classes: [9, 10] },
  { id: "inter", name: "Intermediate", long: "Intermediate (HSSC)", kind: "board", classes: [11, 12] },
  { id: "olevel", name: "O Level", long: "Cambridge O Level", kind: "cambridge", classes: [] },
  { id: "alevel", name: "A Level", long: "Cambridge AS & A Level", kind: "cambridge", classes: [] },
];
export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));

export const CLASS_NAMES = {
  9: "Class 9 (SSC Part I)",
  10: "Class 10 (SSC Part II)",
  11: "Class 11 (HSSC Part I)",
  12: "Class 12 (HSSC Part II)",
};

export const SESSIONS = {
  board: [
    { id: "annual", name: "Annual", term: "Annual" },
    { id: "supplementary", name: "Supplementary", long: "Supplementary / 2nd Annual", term: "Supplementary" },
  ],
  cambridge: [
    { id: "june", name: "May/June", term: "June" },
    { id: "november", name: "Oct/Nov", term: "November" },
  ],
};

export const LEVEL_IDS = LEVELS.map((l) => l.id);
export const ALL_SESSION_IDS = [...SESSIONS.board, ...SESSIONS.cambridge].map((s) => s.id);

export function isCambridge(level) {
  return LEVEL_BY_ID[level]?.kind === "cambridge";
}

export function sessionsFor(level) {
  return isCambridge(level) ? SESSIONS.cambridge : SESSIONS.board;
}

export function sessionInfo(level, sessionId) {
  return sessionsFor(level).find((s) => s.id === sessionId) ?? null;
}

export function boardsFor(level) {
  return BOARDS.filter((b) => b.levels.includes(level));
}

/** Subjects a level offers. For boards, optionally limited to a group and a board's region. */
export function subjectsFor(level, { group, boardId } = {}) {
  if (isCambridge(level)) return CAMBRIDGE_SUBJECTS[level] ?? [];
  const groups = BOARD_GROUPS[level] ?? [];
  const ids = group
    ? (groups.find((g) => g.id === group)?.subjects ?? [])
    : [...new Set(groups.flatMap((g) => g.subjects))];
  const region = boardId ? BOARD_BY_ID[boardId]?.region : null;
  return ids
    .map((id) => ({ id, ...BOARD_SUBJECTS[id] }))
    .filter((s) => s.name && (!s.regions || !region || s.regions.includes(region)));
}

export function subjectInfo(level, subjectId) {
  return subjectsFor(level).find((s) => s.id === subjectId) ?? null;
}

/**
 * Whether a paper can exist for this slot, and why not when it can't.
 * status: "open" | "partial" (some boards held it) | "none" (no exam was held).
 */
export function slotStatus({ level, classGrade, subjectId, boardId, year, session }) {
  if (isCambridge(level)) {
    if (year === 2020 && session === "june")
      return { status: "none", note: "Cambridge cancelled the May/June 2020 exams (COVID-19)." };
    return { status: "open" };
  }
  if (year === 2020 && session === "annual") {
    if (BOARD_BY_ID[boardId]?.region === "punjab" && classGrade === 10)
      return {
        status: "partial",
        note: "2020 board exams were cancelled (COVID-19), but a few Punjab boards had already held Class 10 theory papers.",
      };
    return { status: "none", note: "Board exams were cancelled across Pakistan in 2020 (COVID-19)." };
  }
  if (year === 2021 && session === "annual" && BOARD_SUBJECTS[subjectId]?.compulsory)
    return {
      status: "none",
      note: "In 2021 boards examined elective subjects only (plus Mathematics in Classes 9–10).",
    };
  return { status: "open" };
}

/** Checks a slot against the catalog. Returns an error message, or null when it's valid. */
export function validateSlot({ level, classGrade, subjectId, boardId, year, session }, now = new Date()) {
  const lvl = LEVEL_BY_ID[level];
  if (!lvl) return "Choose a level.";
  if (!sessionInfo(level, session)) return "Choose a valid exam session.";
  if (!libraryYears(now).includes(year)) return `Year must be within the last ${LIBRARY_YEARS_BACK} years.`;
  if (lvl.kind === "board") {
    if (!lvl.classes.includes(classGrade)) return `Choose a class for ${lvl.name}.`;
    const board = BOARD_BY_ID[boardId];
    if (!board) return "Choose a board.";
    if (!board.levels.includes(level)) return `${board.short} doesn't set ${lvl.name} papers.`;
    if (!subjectsFor(level, { boardId }).some((s) => s.id === subjectId))
      return `${board.short} doesn't offer that subject at ${lvl.name} level.`;
  } else {
    if (classGrade != null || boardId != null) return "O and A Level papers have no class or board.";
    if (!subjectInfo(level, subjectId)) return "Choose a valid subject.";
  }
  const slot = slotStatus({ level, classGrade, subjectId, boardId, year, session });
  if (slot.status === "none") return slot.note;
  return null;
}

/** "Physics · Class 12 · BISE Lahore · Annual 2024 · Group I" */
export function slotLabel({ level, classGrade, subjectId, boardId, year, session, paperCode }) {
  const subject = subjectInfo(level, subjectId);
  const parts = [];
  if (isCambridge(level)) {
    parts.push(`${LEVEL_BY_ID[level].name} ${subject?.name ?? subjectId} (${subject?.code ?? ""})`);
    parts.push(`${sessionInfo(level, session)?.name ?? session} ${year}`);
    if (paperCode) parts.push(`Paper ${paperCode}`);
  } else {
    parts.push(subject?.name ?? subjectId, `Class ${classGrade}`, BOARD_BY_ID[boardId]?.short ?? boardId);
    parts.push(`${sessionInfo(level, session)?.name ?? session} ${year}`);
    if (paperCode) parts.push(paperCode);
  }
  return parts.join(" · ");
}

/** The name a paper's source gets inside a student's course. */
export function sourceName({ level, boardId }) {
  return isCambridge(level) ? "Cambridge International" : (BOARD_BY_ID[boardId]?.short ?? boardId);
}

/** Course code and title for "practise this in a new course". */
export function courseFor({ level, classGrade, subjectId }) {
  const subject = subjectInfo(level, subjectId);
  if (isCambridge(level)) {
    return {
      code: `${level === "olevel" ? "OL" : "AL"} ${subject.code}`,
      title: `${subject.name} (${LEVEL_BY_ID[level].name})`,
    };
  }
  return { code: `${subject.code}-${classGrade}`, title: `${subject.name} · Class ${classGrade}` };
}

/**
 * A plain-English description of a course for the AI to draft a syllabus from — e.g.
 * "Physics — Class 11 (HSSC Part I), BISE Lahore (Pakistan)" or "Linear Algebra, a course in
 * BS Robotics and Artificial Intelligence at University of Lahore". Falls back to the course's
 * own code/title for an older, freehand course with no catalog link.
 */
export function subjectLabelFor(course) {
  if (course.level === "university") {
    const where = [course.degree, course.university].filter(Boolean).join(" at ");
    return where ? `${course.title}, a course in ${where}` : course.title;
  }
  const lvl = LEVEL_BY_ID[course.level];
  if (!lvl) return course.title;
  const subject = course.subjectId ? subjectInfo(course.level, course.subjectId)?.name : null;
  if (lvl.kind === "cambridge") return `${subject ?? course.title} — ${lvl.long}`;
  const board = course.boardId ? BOARD_BY_ID[course.boardId]?.short : null;
  const cls = course.classGrade ? CLASS_NAMES[course.classGrade] : null;
  const head = [subject ?? course.title, cls].filter(Boolean).join(" — ");
  return `${head}, ${board ?? "a Pakistani board"} (Pakistan)`;
}
