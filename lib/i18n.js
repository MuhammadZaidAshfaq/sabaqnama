// Interface language. English is the source text; Urdu translations cover the main screens
// (navigation, dashboard, course tabs, practice, Radar, settings). Anything not listed stays in
// English, so a missing translation is never a broken screen. Content (questions, AI feedback)
// is not translated here: feedback language is a separate setting.

export const LANGS = ["en", "ur"];
export const LANG_COOKIE = "sabaq_lang";

const UR = {
  // navigation and shell
  Dashboard: "ڈیش بورڈ",
  Courses: "کورسز",
  "Past papers": "پرانے پرچے",
  Papers: "پرچے",
  "Question bank": "سوالات کا ذخیرہ",
  Questions: "سوالات",
  Notes: "نوٹس",
  Settings: "سیٹنگز",
  Search: "تلاش",
  "Log out": "لاگ آؤٹ",
  "AI credits left today": "آج کے باقی اے آئی کریڈٹ",
  // dashboard
  "Welcome back, {name}": "خوش آمدید، {name}",
  "Here’s where your exam prep stands.": "یہ رہی آپ کی امتحانی تیاری کی صورتحال۔",
  "New course": "نیا کورس",
  "What do you want to do?": "آپ کیا کرنا چاہتے ہیں؟",
  "Your numbers": "آپ کے اعداد و شمار",
  "Your courses": "آپ کے کورسز",
  "Practice scores": "مشق کے نمبر",
  "Today’s plan": "آج کا منصوبہ",
  "Due for review": "دہرانے کے لیے",
  "Questions you nearly had. Answer them again from memory to make them stick.":
    "وہ سوال جو تقریباً درست تھے۔ انہیں یاد سے دوبارہ حل کریں تاکہ پکے ہو جائیں۔",
  "Take a timed mock exam today": "آج وقت کے ساتھ فرضی امتحان دیں",
  "Light review: read your marking guides, then rest": "ہلکی دہرائی: مارکنگ گائیڈ پڑھیں، پھر آرام کریں",
  "exam tomorrow": "امتحان کل ہے",
  "{n} days to go": "{n} دن باقی",
  "Find past papers": "پرانے پرچے تلاش کریں",
  "Your board, class and subject, year by year.": "آپ کا بورڈ، جماعت اور مضمون، سال بہ سال۔",
  "Scan a paper": "پرچہ اسکین کریں",
  "Take photos; every question is saved.": "تصویریں لیں؛ ہر سوال محفوظ ہو جائے گا۔",
  "Take a mock exam": "فرضی امتحان دیں",
  "A timed paper like the real one.": "اصل جیسا وقت والا پرچہ۔",
  "Study what matters": "اہم چیزیں پڑھیں",
  "See which topics keep coming back.": "دیکھیں کون سے موضوعات بار بار آتے ہیں۔",
  "Papers scanned": "اسکین شدہ پرچے",
  "Questions in bank": "ذخیرے میں سوالات",
  "last 7 days": "پچھلے 7 دن",
  // course
  "Exam Radar": "امتحانی ریڈار",
  Practice: "مشق",
  "Mock exams": "فرضی امتحان",
  Syllabus: "نصاب",
  Edit: "ترمیم",
  "Delete course": "کورس حذف کریں",
  "Exam Wrapped": "امتحانی خلاصہ",
  "Challenge a friend": "دوست کو چیلنج کریں",
  // radar
  "Your plan to the exam": "امتحان تک آپ کا منصوبہ",
  "Topic mastery": "موضوعات پر گرفت",
  "Study next": "اگلا مطالعہ",
  "Topic constellation": "موضوعات کا جھرمٹ",
  "Topic × paper heatmap": "موضوع × پرچہ نقشہ",
  Today: "آج",
  Tomorrow: "کل",
  "Timed mock exam": "وقت کے ساتھ فرضی امتحان",
  "Light review, then rest": "ہلکی دہرائی، پھر آرام",
  "Practise this": "اس کی مشق کریں",
  "Show 3D view": "تھری ڈی منظر دکھائیں",
  "Hide 3D view": "تھری ڈی منظر چھپائیں",
  "Add exam date": "امتحان کی تاریخ شامل کریں",
  // practice
  "Your answer": "آپ کا جواب",
  "Submit for marking": "جانچ کے لیے بھیجیں",
  "Marking…": "جانچ ہو رہی ہے…",
  "Answered on paper? Add a photo": "کاغذ پر لکھا؟ تصویر شامل کریں",
  "Reading your handwriting…": "آپ کی لکھائی پڑھی جا رہی ہے…",
  "Stuck? Get help": "پھنس گئے؟ مدد لیں",
  "How it’s marked": "جانچ کیسے ہوتی ہے",
  "Marking guide & model answer": "مارکنگ گائیڈ اور نمونہ جواب",
  "What worked": "کیا درست تھا",
  "To get full marks": "پورے نمبر لینے کے لیے",
  "Generate question": "سوال بنائیں",
  // settings
  Profile: "پروفائل",
  "AI usage": "اے آئی کا استعمال",
  Password: "پاس ورڈ",
  "Delete account": "اکاؤنٹ حذف کریں",
  Appearance: "ظاہری انداز",
  "Interface language": "انٹرفیس کی زبان",
  "Night mode": "نائٹ موڈ",
  "Sound and vibration": "آواز اور وائبریشن",
  // dashboard widgets
  Exam: "امتحان",
  "This week": "اس ہفتے",
  "days left": "دن باقی",
  "day left": "دن باقی",
  "final exam": "فائنل امتحان",
  "mid exam": "مڈ امتحان",
  "quiz exam": "کوئز",
  exam: "امتحان",
  "When is it?": "امتحان کب ہے؟",
  "Set your exam date →": "امتحان کی تاریخ لکھیں ←",
};

const DICTS = { ur: UR };

/** Translate an English UI string; {name}-style placeholders are filled from `vars`. */
export function translate(lang, text, vars) {
  const out = (lang !== "en" && DICTS[lang]?.[text]) || text;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? "")) : out;
}

export const isRtl = (lang) => lang === "ur";
