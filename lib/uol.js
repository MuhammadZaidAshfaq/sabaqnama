// University of Lahore (UOL) — real faculties, departments and degree programs, so a UOL student
// picks their actual degree from a list instead of typing it freehand.
//
// Sourced (checked December 2026) from:
//  - University of Lahore's own subdomains (cs.uol.edu.pk, me.uol.edu.pk) and Wikipedia's
//    "University of Lahore" article, for the real faculty/department structure.
//  - Press coverage of UOL's own Fall 2024 Faculty of Information Technology admissions, which
//    names its programs outright: ADP Digital Chip Design, BS Embedded System,
//    BS Robotics and Artificial Intelligence, BS Artificial Intelligence.
//
// UOL does not publish a single, citable, semester-by-semester "scheme of studies" the way a
// public-sector university like Punjab University or NED does, so this file does not invent course
// codes or a semester plan for any UOL degree — doing that would risk telling a student their course
// is called something it isn't. A student picks their real faculty and degree here, then names their
// own course the way the rest of the app already lets any university student do.

export const UOL_NAME = "University of Lahore";

/** Alternate ways students type the university name; used to recognise "this is UOL". */
export const UOL_ALIASES = ["uol", "university of lahore", "the university of lahore"];

export function isUniversityOfLahore(name) {
  if (!name) return false;
  const n = name.trim().toLowerCase();
  return UOL_ALIASES.some((a) => n === a || n.includes(a));
}

export const UOL_FACULTIES = [
  {
    id: "it",
    name: "Faculty of Information Technology",
    degrees: [
      "BS Computer Science",
      "BS Software Engineering",
      "BS Information Technology",
      "BS Data Science",
      "BS Artificial Intelligence",
      "BS Robotics and Artificial Intelligence",
      "BS Embedded Systems",
      "ADP Digital Chip Design",
    ],
  },
  {
    id: "engineering",
    name: "Faculty of Engineering and Technology",
    degrees: [
      "BS Electrical Engineering",
      "BS Computer Engineering",
      "BS Mechanical Engineering",
      "BS Civil Engineering",
      "BS Electronics & Electrical Systems",
    ],
  },
  {
    id: "medicine",
    name: "Faculty of Medicine & Allied Health Sciences",
    degrees: [
      "MBBS",
      "BDS",
      "DVM (Doctor of Veterinary Medicine)",
      "DPT (Doctor of Physical Therapy)",
      "BS Medical Laboratory Technology / Clinical Lab Technology",
      "BS Human Nutrition and Dietetics",
      "BS Radiological Sciences & Medical Imaging Technology",
      "BS Sports Sciences",
      "BS Optometry",
      "BS Cardiac Perfusion Technology",
    ],
  },
  {
    id: "pharmacy",
    name: "Faculty of Pharmacy",
    degrees: ["Pharm-D"],
  },
  {
    id: "management",
    name: "Faculty of Management Sciences",
    degrees: [
      "BBA (Lahore Business School)",
      "BS Accounting and Finance (Lahore School of Accounting & Finance)",
      "BS Aviation Management (Lahore School of Aviation)",
      "BCom (Lahore School of Management & Commerce)",
    ],
  },
  {
    id: "sciences",
    name: "Faculty of Sciences",
    degrees: [
      "BS Biotechnology (Molecular Biology & Biotechnology)",
      "BS Physics",
      "BS Chemistry",
      "BS Environmental Science",
      "BS Mathematics & Statistics",
    ],
  },
  {
    id: "arts",
    name: "Faculty of Arts and Architecture",
    degrees: ["B.Arch (School of Architecture)", "BFA (School of Creative Arts)"],
  },
  {
    id: "social",
    name: "Faculty of Social Sciences and Humanities",
    degrees: ["B.Ed (Education)", "BS Economics", "BS Islamic Studies", "BS English Language & Literature"],
  },
];

export const UOL_DEGREES = [...new Set(UOL_FACULTIES.flatMap((f) => f.degrees))];

export function uolFacultyForDegree(degree) {
  return UOL_FACULTIES.find((f) => f.degrees.includes(degree)) ?? null;
}
