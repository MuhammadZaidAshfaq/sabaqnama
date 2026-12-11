import { describe, it, expect } from "vitest";
import { resourceLinksFor } from "@/lib/resources";

describe("resourceLinksFor", () => {
  it("links a board course to its board's real official website plus search links", () => {
    const links = resourceLinksFor({
      level: "matric",
      classGrade: 9,
      boardId: "lahore",
      subjectId: "physics",
      title: "Physics · Class 9",
    });
    expect(links.length).toBeGreaterThanOrEqual(3);
    expect(links[0]).toEqual({ label: "BISE Lahore official website", url: "https://www.biselahore.com" });
    for (const l of links) expect(l.url).toMatch(/^https:\/\//);
  });

  it("points a Cambridge course at Cambridge's own site and search links, not a hosted PDF", () => {
    const links = resourceLinksFor({ level: "olevel", subjectId: "physics", title: "Physics (O Level)" });
    expect(links.some((l) => l.url.includes("cambridgeinternational.org"))).toBe(true);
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
