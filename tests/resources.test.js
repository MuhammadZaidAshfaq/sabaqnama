import { describe, it, expect } from "vitest";
import { resourceLinksFor, boardNotesUrl, boardPastPapersUrl, cambridgeNotesLink } from "@/lib/resources";

describe("resourceLinksFor", () => {
  it("links a board course to its board's official website, plus real direct notes/past-paper pages", () => {
    const links = resourceLinksFor({
      level: "matric",
      classGrade: 9,
      boardId: "lahore",
      subjectId: "physics",
      title: "Physics · Class 9",
    });
    expect(links).toEqual([
      { label: "BISE Lahore official website", url: "https://www.biselahore.com" },
      { label: "Past papers", url: "https://www.ilmkidunya.com/9th-class/past-papers.aspx" },
      { label: "Notes", url: "https://www.ilmkidunya.com/9th-class/notes.aspx" },
    ]);
    for (const l of links) expect(l.url).toMatch(/^https:\/\//);
  });

  it("points a Cambridge course at Cambridge's official syllabus, a direct notes page when covered, and the real Hub for past papers", () => {
    const links = resourceLinksFor({ level: "olevel", subjectId: "physics", title: "Physics (O Level)" });
    expect(links.some((l) => l.url.includes("cambridgeinternational.org"))).toBe(true);
    expect(links).toContainEqual({
      label: "Revision notes (Save My Exams)",
      url: "https://www.savemyexams.com/o-level/physics/",
    });
    expect(links).toContainEqual({
      label: "Past papers (Cambridge School Support Hub)",
      url: "https://www.cambridgeinternational.org/support-and-training-for-schools/support-for-teachers/school-support-hub/",
    });
    for (const l of links) expect(l.url).not.toMatch(/\.pdf($|\?)/i);
  });

  it("gives a university course a scheme-of-studies and textbook search", () => {
    const links = resourceLinksFor({
      level: "university",
      title: "Linear Algebra",
      degree: "BS Robotics and Artificial Intelligence",
      university: "University of Lahore",
    });
    expect(links).toHaveLength(3);
    expect(links[0].label).toMatch(/scheme of studies/i);
  });

  it("returns nothing for an old freehand course with no catalog link", () => {
    expect(resourceLinksFor({ level: null, title: "My old course" })).toEqual([]);
    expect(resourceLinksFor({ level: "university", title: "My old course" })).toEqual([]);
  });
});

describe("boardNotesUrl / boardPastPapersUrl", () => {
  it("builds ilmkidunya's real per-class directory pages", () => {
    expect(boardNotesUrl(9)).toBe("https://www.ilmkidunya.com/9th-class/notes.aspx");
    expect(boardPastPapersUrl(12)).toBe("https://www.ilmkidunya.com/12th-class/past-papers.aspx");
  });
});

describe("cambridgeNotesLink", () => {
  it("gives a direct Save My Exams link for a subject it covers", () => {
    expect(cambridgeNotesLink("alevel", "mathematics", "Mathematics")).toEqual({
      label: "Revision notes (Save My Exams)",
      url: "https://www.savemyexams.com/a-level/maths/",
    });
  });

  it("falls back to a search for a Pakistan-specific subject Save My Exams doesn't cover", () => {
    const link = cambridgeNotesLink("olevel", "islamiyat", "Islamiyat");
    expect(link.label).toBe("Search for notes");
    expect(link.url).toMatch(/^https:\/\/www\.google\.com\/search\?q=/);
  });
});
