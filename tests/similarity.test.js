import { describe, it, expect } from "vitest";
import { findContentDuplicate, jaccard, shingles } from "@/lib/similarity";

const paper = [
  "Define photosynthesis and write its balanced chemical equation with conditions.",
  "Describe the structure of a mitochondrion with a labelled diagram of its parts.",
  "Explain the role of enzymes in digestion of proteins in the human stomach.",
];

describe("content duplicate check", () => {
  it("spots the same paper even with small transcription differences", () => {
    const again = [paper[0], paper[1].replace("labelled", "labeled"), paper[2] + " (5 marks)"];
    const dup = findContentDuplicate(again, [{ id: "p1", texts: paper }]);
    expect(dup?.id).toBe("p1");
    expect(dup.similarity).toBeGreaterThan(0.6);
  });

  it("does not match a different paper on the same subject", () => {
    const other = [
      "Define osmosis and give two examples of it in plant cells.",
      "Describe the structure of a chloroplast with a labelled diagram.",
      "Explain how the heart pumps blood around the body in mammals.",
    ];
    expect(findContentDuplicate(other, [{ id: "p1", texts: paper }])).toBeNull();
  });

  it("ignores papers with too little text", () => {
    expect(findContentDuplicate(["Q1"], [{ id: "p1", texts: ["Q1"] }])).toBeNull();
    expect(jaccard(new Set(), shingles(paper))).toBe(0);
  });
});
