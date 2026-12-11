// Real external places to find a course's syllabus, notes and past papers, instead of Sabaqnama
// hosting the actual PDFs (which it can't do for every subject/board/year — see catalog.js's
// copyright note on Cambridge papers). Every link here is either a verified official site already
// in the catalog (board websites, checked December 2026) or a plain search query, which is always
// a valid URL and always finds whatever the live, current page is — rather than a guessed path
// that can go stale.
import { BOARD_BY_ID, CLASS_NAMES, LEVEL_BY_ID, isCambridge, subjectInfo } from "@/lib/catalog";

function googleSearch(query) {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * Real links for a course: the board/Cambridge's own site when we have a verified one, plus
 * search links for past papers, notes and (for university courses) the scheme of studies.
 * Returns [] when the course has no catalog link to build links from (an old freehand course).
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
    const long = lvl.long; // "Cambridge O Level" / "Cambridge AS & A Level"
    return [
      {
        label: "Official syllabus (Cambridge International)",
        url: googleSearch(`site:cambridgeinternational.org ${subject} ${lvl.name} syllabus`),
      },
      { label: "Past papers", url: googleSearch(`${subject} ${long} past papers`) },
      { label: "Revision notes", url: googleSearch(`${subject} ${long} notes`) },
    ];
  }

  const board = course.boardId ? BOARD_BY_ID[course.boardId] : null;
  const cls = course.classGrade ? CLASS_NAMES[course.classGrade] : null;
  const links = [];
  if (board?.website) links.push({ label: `${board.short} official website`, url: board.website });
  links.push({
    label: "Past papers",
    url: googleSearch(
      `${subject} past papers ${board?.short ?? "board"} ${cls ?? `class ${course.classGrade}`}`,
    ),
  });
  links.push({
    label: "Notes and guess papers",
    url: googleSearch(`${subject} notes ${cls ?? `class ${course.classGrade}`} ${board?.short ?? ""}`),
  });
  return links;
}
