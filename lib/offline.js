// Offline practice. Recent practice questions are kept in this browser so /offline.html can show
// them without a connection; answers written offline wait here until the student is back online
// and submits them for marking. Everything is removed on log out (shared phones).
const PACK = "sabaqnama:offline-pack";
const DRAFTS = "sabaqnama:offline-drafts";
const MAX_ITEMS = 30;

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: offline practice is simply unavailable
  }
};

/** Adds a course's practice questions to the offline pack (newest kept, 30 at most). */
export function rememberForOffline(owner, course, items) {
  const pack = read(PACK, null);
  const keep = pack?.owner === owner ? pack.items.filter((i) => i.courseCode !== course.code) : [];
  const fresh = items.map((i) => ({
    id: i.id,
    courseCode: course.code,
    topic: i.topicName ?? null,
    question: i.question,
    marks: i.totalMarks,
  }));
  write(PACK, { owner, savedAt: new Date().toISOString(), items: [...fresh, ...keep].slice(0, MAX_ITEMS) });
}

/** Answers written offline: { [practiceId]: { text, at } }. */
export const offlineDrafts = () => read(DRAFTS, {});

export function clearDraft(id) {
  const drafts = offlineDrafts();
  delete drafts[id];
  write(DRAFTS, drafts);
}

export function clearOffline() {
  try {
    localStorage.removeItem(PACK);
    localStorage.removeItem(DRAFTS);
  } catch {
    // nothing stored
  }
}
