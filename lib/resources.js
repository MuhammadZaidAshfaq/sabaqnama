// Real external places to find a course's syllabus, notes and past papers, instead of Sabaqnama
// hosting the actual PDFs (which it can't do for every subject/board/year — see catalog.js's
// copyright note on Cambridge papers).
//
// Board (matric/inter) notes and past papers go straight to ilmkidunya.com's own per-class
// directory pages — a real, long-standing Pakistani study site, not a search engine — verified
// working for Classes 9, 10, 11 and 12 (checked December 2026):
//   https://www.ilmkidunya.com/9th-class/notes.aspx · /9th-class/past-papers.aspx (same for 10th/11th/12th)
// From there a student picks their own board and subject and lands on the actual PDF notes/papers.
//
// Cambridge (O/A Level) notes go straight to Save My Exams' own subject page for a verified set of
// subjects that site actually covers for Cambridge (checked December 2026) — real per-subject pages,
// not a search. Cambridge doesn't allow its past papers to be republished (see catalog.js), so past
// papers for O/A Level point at Cambridge's own School Support Hub, where the real, legitimate copies
// are — not a third-party PDF mirror.
import { BOARD_BY_ID, LEVEL_BY_ID, isCambridge, subjectInfo } from "@/lib/catalog";

function googleSearch(query) {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

// Subjects Save My Exams actually publishes for Cambridge (CIE) O/A Level — verified December 2026.
// Subjects not listed here (Urdu, Islamiyat, Pakistan Studies, Commerce, Law, …) aren't on that
// site, so they fall back to a search instead of a guessed, likely-broken direct link.
const SME_SUBJECTS = {
  olevel: {
    physics: "physics",
    chemistry: "chemistry",
    biology: "biology",
    "mathematics-d": "maths",
    "computer-science": "computer-science",
    economics: "economics",
    "business-studies": "business",
    accounting: "accounting",
    "english-language": "english-language",
    sociology: "sociology",
  },
  alevel: {
    physics: "physics",
    chemistry: "chemistry",
    biology: "biology",
    mathematics: "maths",
    "computer-science": "computer-science",
    economics: "economics",
    business: "business",
    accounting: "accounting",
    "english-language": "english-language",
    psychology: "psychology",
    sociology: "sociology",
  },
};

/** ilmkidunya's own directory page for a class — real notes/past papers, organised by board and subject. */
export function boardNotesUrl(classGrade) {
  return `https://www.ilmkidunya.com/${classGrade}th-class/notes.aspx`;
}
export function boardPastPapersUrl(classGrade) {
  return `https://www.ilmkidunya.com/${classGrade}th-class/past-papers.aspx`;
}

/** Save My Exams' own page when it covers this Cambridge subject; otherwise a plain search. */
export function cambridgeNotesLink(level, subjectId, subjectName) {
  const slug = SME_SUBJECTS[level]?.[subjectId];
  if (slug) {
    return {
      label: "Revision notes (Save My Exams)",
      url: `https://www.savemyexams.com/${level === "olevel" ? "o-level" : "a-level"}/${slug}/`,
    };
  }
  return { label: "Search for notes", url: googleSearch(`${subjectName} ${LEVEL_BY_ID[level].long} notes`) };
}

/** Where Cambridge's real past papers actually live — not a third-party PDF mirror. */
export const CAMBRIDGE_HUB_URL =
  "https://www.cambridgeinternational.org/support-and-training-for-schools/support-for-teachers/school-support-hub/";

/**
 * Real links for a course: direct to the subject's real resource pages wherever a stable one
 * exists, otherwise a search. Returns [] when the course has no catalog link to build links from
 * (an old freehand course).
 */
export function resourceLinksFor(course) {
  if (course.level === "university") {
    const where = [course.degree, course.university].filter(Boolean).join(" at ");
    if (!where) return [];
    return [
      {
        label: "Course outline / scheme of studies",
        url: googleSearch(`"${course.title}" ${where} course outline scheme of studies`),
      },
      { label: "Textbook and reference search", url: googleSearch(`${course.title} ${where} textbook pdf`) },
      {
        label: "Past papers / quizzes shared by students",
        url: googleSearch(`${course.title} ${where} past paper`),
      },
    ];
  }

  const lvl = LEVEL_BY_ID[course.level];
  if (!lvl) return [];
  const subject = course.subjectId ? subjectInfo(course.level, course.subjectId)?.name : null;
  if (!subject) return [];

  if (isCambridge(course.level)) {
    return [
      {
        label: "Official syllabus (Cambridge International)",
        url: googleSearch(`site:cambridgeinternational.org ${subject} ${lvl.name} syllabus`),
      },
      cambridgeNotesLink(course.level, course.subjectId, subject),
      { label: "Past papers (Cambridge School Support Hub)", url: CAMBRIDGE_HUB_URL },
    ];
  }

  const board = course.boardId ? BOARD_BY_ID[course.boardId] : null;
  const links = [];
  if (board?.website) links.push({ label: `${board.short} official website`, url: board.website });
  if (course.classGrade) {
    links.push({ label: "Past papers", url: boardPastPapersUrl(course.classGrade) });
    links.push({ label: "Notes", url: boardNotesUrl(course.classGrade) });
  }
  return links;
}
