# Builds docs/report/Sabaqnama-Final-Report.pdf from report.md (python3 build.py)
import markdown, base64, re, pathlib, datetime
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).parent
shots = here.parent / "screenshots"
md = (here / "report.md").read_text()

def img(name, caption, width="100%"):
    data = base64.b64encode((shots / name).read_bytes()).decode()
    return f'<figure><img src="data:image/png;base64,{data}" style="width:{width}"><figcaption>{caption}</figcaption></figure>'

arch = '''<div class="diag">
<div class="row"><div class="box">User's browser<br><small>React pages · phone / laptop<br>compresses photos</small></div><div class="arrow">HTTPS →</div>
<div class="group"><div class="glabel">Vercel</div><div class="box">Next.js pages<br><small>session checked on server</small></div><div class="box strong">Node.js route handlers<br><small>auth · validation · AI pipeline · data access</small></div><div class="box">Environment variables<br><small>keys, DB URL</small></div></div>
<div class="arrow">→</div><div class="col"><div class="box">Neon PostgreSQL</div><div class="box">Vercel Blob (private)</div><div class="box">Google Gemini API</div></div></div>
<p class="figcap">Figure 1. Architecture. The browser never talks to the database, storage or AI directly.</p></div>'''
steps = [("1 Input","photos + term/year/exam"),("2 Validate","auth · ownership · ≥3 topics · size · magic bytes · duplicate · credits"),("3 Prepare","store in Blob · topic codes · past corrections"),("4a Model","Gemini vision: transcribe"),("5a Verify","schema · not-a-paper · blur · dedupe"),("4b Model","Gemini text: tag to codes"),("5b Verify","schema · unknown code → untagged"),("6 Store","questions + AI tag + model + prompt version"),("7 Present","review screen · Radar · feedback")]
pipe = '<div class="diag"><div class="pipe">' + '<span class="parrow">→</span>'.join(f'<div class="pbox {"m" if "Model" in a else ""}"><b>{a}</b><small>{b}</small></div>' for a,b in steps) + '</div><p class="figcap">Figure 2. The seven-step pipeline for a paper scan (two model calls, each verified).</p></div>'
screens = img("s03-radar.png","Figure 3. Exam Radar: Study next and the topic × paper heatmap (sample course).") + \
  img("s02-dashboard.png","Figure 4. Dashboard: exam countdown, study days, quick actions and numbers.") + \
  img("s04-paper-review.png","Figure 5. Reviewing a scanned paper: every question with its type, marks and AI topic tag.") + \
  '<div class="two">' + img("s05-question-drawer.png","Figure 6. Question drawer: “Was this topic tag right?” and step-by-step help.") + img("s09-quick-search.png","Figure 7. Quick search across courses and questions.") + '</div>' + \
  img("s06-question-bank.png","Figure 8. Question bank: search and filter every scanned question.") + \
  img("s07-mocks.png","Figure 9. Mock exams: generate a paper or build one from real past questions.") + \
  img("d16-practice-marked.png","Figure 10. Practice marking (earlier interface; local run with the stand-in AI).") + \
  img("n03-tutor-on-paper.png","Figure 11. Step-by-step help: hints first, then the worked steps (earlier interface).") + \
  img("s08-library.png","Figure 12. Past-paper library: every board in Pakistan by level, class and group.") + \
  img("s13-syllabus.png","Figure 13. Syllabus topics for a course.") + \
  img("s12-settings.png","Figure 14. Settings: profile, where you study, feedback language.") + \
  '<div class="two">' + img("m11-dashboard.png","Figure 15. Dashboard on a 360-390 px phone.") + img("m12-radar.png","Figure 16. Exam Radar on a phone.") + img("m13-question-bank.png","Figure 17. Question bank on a phone.") + '</div>'

apx = [("D", "01-idea-pitch.md", "Idea discovery and scoring", ["Problem evidence (Step 3)"]),
       ("E", "02-proposal.md", "Project proposal", []),
       ("F", "03-design.md", "Design: user stories, schema and API", []),
       ("G", "04-test-report.md", "Test cases and results", ["5. User testing (to do with 5 real students on the live URL)"]),
       ("H", "05-ai-evaluation.md", "AI evaluation set", ["Results", "Failure analysis template", "Things worth trying if accuracy is low"]),
       ("I", "06-deployment.md", "Deployment guide", []),
       ("J", "07-ai-tool-declaration.md", "AI-tool usage declaration", [])]

def drop_sections(t, names):
    out, skip, level = [], False, 0
    for line in t.splitlines():
        m = re.match(r"^(#{1,6}) (.+)$", line)
        if m:
            lv = len(m.group(1))
            if skip and lv <= level:
                skip = False
            if m.group(2).strip() in names:
                skip, level = True, lv
                continue
        if not skip:
            out.append(line)
    return "\n".join(out)

def tidy(t):
    t = re.sub(r"^\|[^\n]*\|\s*\n(\|[-| :]+\|\s*\n)(\|[^\n]*(✅|⏳)[^\n]*\n)+", "", t, count=1, flags=re.M) if t.lstrip().startswith("|") else t
    lines = [l for l in t.splitlines() if "⏳" not in l and "⚠️" not in l and "[FILL" not in l]
    t = "\n".join(lines).replace("✅ ", "").replace("✅", "")
    return t

for letter, f, title, drops in apx:
    t = (here.parent / f).read_text()
    t = re.sub(r"^# .*\n", "", t, count=1)
    t = drop_sections(t, drops)
    t = tidy(t)
    t = re.sub(r"^(#{1,5}) ", lambda m: "#" + m.group(1) + " ", t, flags=re.M)
    t = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", t)
    t = re.sub(r"\[([^\]]+)\]\((0\d-[^)]+\.md)\)", r"\1", t)
    md += f"\n\n# Appendix {letter}. {title}\n\n" + t
html_body = markdown.markdown(md, extensions=["tables", "fenced_code"])
html_body = html_body.replace("<p>{{ARCH}}</p>", arch).replace("<p>{{PIPE}}</p>", pipe).replace("<p>{{SCREENS}}</p>", screens)
html_body = re.sub(r"<h1>", '<h1 class="chapter">', html_body)

icon = base64.b64encode((here.parent.parent / "public" / "icon-512.png").read_bytes()).decode()
urdu = base64.b64encode((shots / "brand-urdu.png").read_bytes()).decode()
logo = f'<div style="display:flex;align-items:center;gap:14px"><img src="data:image/png;base64,{icon}" style="width:58px;height:58px;border-radius:12px"><span style="font-family:Serif;font-size:20pt;color:#0E3426">Sabaqnama</span></div>'
fonts = here.parent.parent / "app" / "fonts"
def ff(name, file, weight):
    d = base64.b64encode((fonts / file).read_bytes()).decode()
    return f"@font-face{{font-family:'{name}';src:url(data:font/woff2;base64,{d}) format('woff2');font-weight:{weight};}}"
css = ff("Serif","InstrumentSerif-Regular.woff2","400") + ff("SerifI","InstrumentSerif-Italic.woff2","400") + ff("Sans","AtkinsonHyperlegibleNext-400.woff2","400") + ff("Sans","AtkinsonHyperlegibleNext-600.woff2","600") + ff("Mono","ibm-plex-mono-latin-400-normal.woff2","400") + '''
@page { size: A4; margin: 22mm 20mm 20mm; @bottom-center { content: counter(page); } }
body { font-family: 'Sans', sans-serif; font-size: 11pt; line-height: 1.6; color: #111; }
h1,h2,h3 { font-family: 'Serif', serif; font-weight: 400; color: #000; }
h1.chapter { page-break-before: always; font-size: 21pt; border-bottom: 1.2px solid #000; padding-bottom: 6px; margin-top: 0; }
h2 { font-size: 13.5pt; margin: 18px 0 6px; break-after: avoid; page-break-after: avoid; }
h2 + p, h2 + table, h2 + blockquote, h2 + ul, h2 + ol { break-before: avoid; page-break-before: avoid; }
p { margin: 6px 0; text-align: justify; }
table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9.8pt; page-break-inside: avoid; }
th, td { border: 0.6px solid #999; padding: 4px 6px; vertical-align: top; text-align: left; }
th { background: #eee; }
code { font-family: 'Mono', monospace; font-size: 8.8pt; background: #f2f2f2; padding: 0 3px; }
blockquote { margin: 10px 0; padding: 8px 12px; border: 1px dashed #777; background: #f6f6f6; font-size: 9.8pt; }
blockquote p { margin: 0; }
figure { margin: 12px 0; page-break-inside: avoid; text-align: center; }
figure img { border: 0.6px solid #bbb; }
figcaption, .figcap { font-size: 8.8pt; color: #444; text-align: center; margin-top: 4px; }
.two { display: flex; gap: 14px; } .two figure { flex: 1; } .two img { max-height: 120mm; width: auto !important; max-width: 100%; }
.diag { margin: 12px 0 14px; page-break-inside: avoid; }
.row { display: flex; align-items: center; gap: 8px; }
.box { border: 1px solid #000; padding: 6px 8px; font-size: 9pt; text-align: center; background: #fff; margin: 4px 0; }
.box small { color: #444; font-size: 7.8pt; } .box.strong { border-width: 2px; }
.group { border: 1px dashed #000; padding: 14px 8px 6px; position: relative; flex: 1.4; }
.glabel { position: absolute; top: -8px; left: 8px; background: #fff; padding: 0 4px; font-size: 8pt; font-weight: 600; }
.col { flex: 1; } .row > .box { flex: 1; } .arrow { font-size: 9pt; white-space: nowrap; }
.pipe { display: flex; flex-wrap: wrap; align-items: stretch; gap: 4px; }
.pbox { border: 1px solid #000; padding: 5px; width: 17.5%; font-size: 8pt; display: flex; flex-direction: column; gap: 2px; }
.pbox.m { background: #111; color: #fff; } .pbox.m small { color: #ddd; }
.pbox small { font-size: 7.2pt; color: #444; } .parrow { align-self: center; font-size: 9pt; }
.cover { height: 245mm; display: flex; flex-direction: column; justify-content: space-between; }
.cover h1 { font-family: 'SerifI'; font-weight: 400; font-size: 46pt; margin: 18px 0 4px; letter-spacing: -0.5px; }
.cover .sub { font-family: 'Serif'; font-size: 15pt; color: #333; }
.meta td { border: none; padding: 3px 0; font-size: 11pt; } .meta td:first-child { color: #555; width: 38mm; }
.toc { list-style: none; padding-left: 0; } .toc li { margin: 5px 0; font-size: 11pt; }
'''
date = datetime.date.today().strftime("%d %B %Y")
toc = "".join(f"<li>{t}</li>" for t in re.findall(r"^# (.+)$", md, re.M))
cover = f'''<div class="cover"><div>{logo}<h1 style="color:#0E3426">Sabaqnama</h1><img src="data:image/png;base64,{urdu}" style="height:62px;margin:2px 0 14px" alt="Sabaqnama in Urdu">
<div class="sub">Find the questions that come back: an AI-powered full-stack web application that turns past papers into a personal study plan</div></div>
<table class="meta"><tr><td>Document</td><td>Final Project Report</td></tr><tr><td>Student</td><td>Zaid Ashfaq</td></tr><tr><td>SAP ID</td><td>70177826</td></tr>
<tr><td>Program</td><td>BS Robotics &amp; Artificial Intelligence</td></tr><tr><td>Institution</td><td>University of Lahore</td></tr>
<tr><td>Live URL</td><td>https://sabaqnama.vercel.app</td></tr><tr><td>Repository</td><td>github.com/MuhammadZaidAshfaq/sabaqnama</td></tr><tr><td>Date</td><td>{date}</td></tr></table></div>
<h2 style="font-size:16pt;page-break-before:always">Contents</h2><ul class="toc">{toc}</ul>'''
html = f"<!doctype html><html><head><meta charset='utf-8'><style>{css}</style></head><body>{cover}{html_body}</body></html>"
(here / "report.html").write_text(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(); pg.goto((here / "report.html").as_uri()); pg.wait_for_timeout(500)
    pg.pdf(path=str(here / "Sabaqnama-Final-Report.pdf"), format="A4", print_background=True, display_header_footer=True,
           header_template="<span></span>", footer_template="<div style='font-size:8px;width:100%;text-align:center;color:#666'><span class='pageNumber'></span></div>",
           margin={"top":"20mm","bottom":"18mm","left":"18mm","right":"18mm"})
    b.close()
(here / "report.html").unlink()
print("built")
