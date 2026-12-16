# Sabaqnama — demo video narration script

The narration of `Sabaqnama-Demo-Video.mp4` (4:45, 1920×1080) reads this script, written by the author. It is spoken by a synthetic voice (Kokoro text-to-speech, voice `am_michael`), not recorded by the author. Each block starts at the time shown; the burnt-in captions show the same words, and `captions.srt` has them as subtitles.

Structure follows the project guide (Section 16.3): problem and user (0:00–0:28), live walkthrough on sabaqnama.vercel.app (0:28–3:36), under the hood (3:36–4:20), impact, limitations and future work (4:20–4:45).

## 1 · The problem

**0:00** — Hi, I'm Zaid Ashfaq. This is Sabaqnama, an AI study app built on past papers.  
**0:06** — Before every exam, students in Pakistan collect past papers as blurry WhatsApp photos, then guess by hand which topics will come again. I'm one of those students, studying AI at the University of Lahore.  
**0:21** — Sabaqnama reads those photos, tags every question to your syllabus, and shows which topics keep coming back.

## 2 · Live demo

**0:28** — Everything here is the live site. Signing up takes a name, an email, a password,  
**0:35** — and where you study: university, college, school, O or A Level.  
**0:40** — The dashboard shows the exam countdown, this week's study days and today's plan.  
**0:46** — I'll add a real course, Artificial Intelligence, with the university, course code and exam date.  
**0:53** — Then I paste the course outline from my syllabus,  
**0:58** — and the AI splits it into eight syllabus topics. Every question will be tagged to one of these.  
**1:06** — Now the core workflow. I upload a photo of a real typeset mid-term paper, with its term, year and exam type.  
**1:15** — The scan shows each step as it runs: a quick check that this really is an exam paper, Gemini vision copying every question, then a language model tagging each one to a topic.  
**1:29** — A little later, the paper is ready to review.  
**1:33** — All six questions came out with their marks, forty in total, and their question types.  
**1:40** — Maths is typeset properly, and every question has a topic tag I can confirm with Looks right, or change with Fix topic.  
**1:50** — I've checked all six. Every review is stored, so the app measures its own accuracy, and corrections feed the next tagging prompt.  
**1:59** — The Exam Radar updates straight away.  
**2:03** — With more papers, as in the sample course, the heatmap shows marks per topic in every paper, newest on the right, with a recency-weighted chance for each topic.  
**2:15** — Study next ranks topics by likely marks, minus how well I already score.  
**2:21** — From there I practise. The AI writes a fresh question in my examiner's style.  
**2:28** — I type my answer, or photograph a handwritten sheet.  
**2:32** — It's marked point by point in red pen against a marking guide, and anything I miss comes back for spaced review.  
**2:41** — Stuck on a real past question? The tutor gives hints first, then the worked steps.  
**2:48** — Every question I've scanned or practised lives in the question bank, with search and filters.  
**2:55** — Quick search finds anything.  
**2:59** — Mock exams are generated, or built from real past questions, with a timer and autosave.  
**3:05** — And the dashboard keeps my history: papers, questions, AI credits and measured accuracy.  
**3:12** — Now an error case. I upload a sunset photo instead of a paper.  
**3:18** — Within seconds the app says this doesn't look like an exam paper and what to do instead. Nothing broken is stored.  
**3:27** — The whole interface also works in Urdu, right to left,  
**3:32** — and in night mode, with the same liquid-glass design.

## 3 · Under the hood

**3:36** — Under the hood, it's one Next.js app with Node.js route handlers on Vercel. Photos are checked before any AI is spent. Gemini vision extracts the questions, a Groq model tags them, and the Radar is plain statistics over the tagged data.  
**3:53** — Every model reply is checked against a schema. Bad output is retried once, then the next provider takes over. Prompts are versioned, and paper text is treated as data, never as instructions.  
**4:07** — The results: thirty out of thirty on a labelled tagging set, one hundred and sixty-four automated tests passing in CI, PageSpeed one hundred on mobile and desktop, and zero accessibility violations.

## 4 · Impact and what's next

**4:20** — Sabaqnama turns hours of flipping through papers into a study plan in minutes. Its limits: messy handwriting and blurry photos are harder, and the Radar shows patterns, not promises.  
**4:32** — Next, I want to grow the shared board-paper library, add feedback in Urdu script, and build a teacher view. Thanks for watching. Try it at sabaqnama dot vercel dot app.
