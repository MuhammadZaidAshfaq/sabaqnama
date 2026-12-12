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
screens = img("d04-radar.png","Figure 3. Exam Radar: Study next and topic × paper heatmap (sample course).") + \
  img("m01-dashboard.png","Figure 4. Dashboard on a 360 px phone.", "45%") + \
  img("d13-upload-done.png","Figure 5. Scanning a photographed paper (local test run with the stand-in AI; replace with a live screenshot after deploy).") + \
  img("d16-practice-marked.png","Figure 6. Practice marking screen (local test run with the stand-in AI; replace with a live screenshot after deploy).") + \
  img("n04-mocks-tab.png","Figure 7. Mock exams: generate a paper or build your own from real past questions.") + \
  img("n08-mock-results.png","Figure 8. Marked mock exam with marks by topic (local test run with the stand-in AI).") + \
  img("n03-tutor-on-paper.png","Figure 9. Step-by-step help on a scanned question: hints first, then the worked steps.") + \
  '<div class="two">' + img("m09-mock.png","Figure 10. A mock paper on a 360 px phone.") + img("m04-paper-review.png","Figure 11. Paper review on a phone.") + '</div>'

html_body = markdown.markdown(md, extensions=["tables", "fenced_code"])
html_body = html_body.replace("<p>{{ARCH}}</p>", arch).replace("<p>{{PIPE}}</p>", pipe).replace("<p>{{SCREENS}}</p>", screens)
html_body = re.sub(r"<h1>", '<h1 class="chapter">', html_body)
toc = "".join(f"<li>{t}</li>" for t in re.findall(r"^# (.+)$", md, re.M))
logo = '''<div style="display:flex;align-items:center;gap:12px"><svg viewBox="0 0 120 120" width="64" height="64"><rect x="35" y="8" width="62" height="80" rx="7" fill="none" stroke="#123B2C" stroke-width="2.4" opacity=".24"/><rect x="29" y="18" width="62" height="80" rx="7" fill="none" stroke="#123B2C" stroke-width="2.4" opacity=".5"/><rect x="23" y="28" width="62" height="80" rx="7" fill="#123B2C"/><path d="M90 9Q53 9 33.0 -22.0Q13 -53 13 -113Q13 -170 29.0 -227.5Q45 -285 73.0 -337.0Q101 -389 136.5 -429.0Q172 -469 211.5 -492.5Q251 -516 290 -516Q317 -516 337 -502Q351 -493 354 -508L386 -640Q391 -658 386.5 -665.0Q382 -672 368 -673L338 -676Q323 -677 325 -689Q327 -698 339 -700Q375 -706 403.0 -714.5Q431 -723 448 -737Q456 -743 463 -743Q475 -743 472 -728L330 -113Q315 -48 350 -48Q373 -48 391.5 -79.0Q410 -110 429 -175Q432 -186 442 -186Q449 -186 451.0 -180.0Q453 -174 451 -166Q432 -72 398.5 -31.5Q365 9 320 9Q281 9 264.5 -24.0Q248 -57 261 -114L272 -160Q274 -167 269.5 -168.0Q265 -169 262 -163Q214 -69 171.0 -30.0Q128 9 90 9ZM114 -42Q138 -42 167.0 -71.0Q196 -100 224.5 -146.0Q253 -192 277.0 -245.0Q301 -298 315.5 -347.0Q330 -396 330 -430Q330 -491 287 -491Q261 -491 232.0 -467.5Q203 -444 176.5 -404.0Q150 -364 128.5 -313.5Q107 -263 94.0 -208.5Q81 -154 81 -102Q81 -67 90.5 -54.5Q100 -42 114 -42Z" transform="translate(36 92) scale(0.072)" fill="#F3EEE3"/><path d="M77 58 C88 71 79 99 52 99 C29 99 21 85 27 71 C32 59 49 53 66 55" stroke="#FF5A36" stroke-width="4" stroke-linecap="round" fill="none"/></svg><svg viewBox="0 -760 2490 780" height="40"><path d="M90 9Q53 9 33.0 -22.0Q13 -53 13 -113Q13 -170 29.0 -227.5Q45 -285 73.0 -337.0Q101 -389 136.5 -429.0Q172 -469 211.5 -492.5Q251 -516 290 -516Q317 -516 337 -502Q351 -493 354 -508L386 -640Q391 -658 386.5 -665.0Q382 -672 368 -673L338 -676Q323 -677 325 -689Q327 -698 339 -700Q375 -706 403.0 -714.5Q431 -723 448 -737Q456 -743 463 -743Q475 -743 472 -728L330 -113Q315 -48 350 -48Q373 -48 391.5 -79.0Q410 -110 429 -175Q432 -186 442 -186Q449 -186 451.0 -180.0Q453 -174 451 -166Q432 -72 398.5 -31.5Q365 9 320 9Q281 9 264.5 -24.0Q248 -57 261 -114L272 -160Q274 -167 269.5 -168.0Q265 -169 262 -163Q214 -69 171.0 -30.0Q128 9 90 9ZM114 -42Q138 -42 167.0 -71.0Q196 -100 224.5 -146.0Q253 -192 277.0 -245.0Q301 -298 315.5 -347.0Q330 -396 330 -430Q330 -491 287 -491Q261 -491 232.0 -467.5Q203 -444 176.5 -404.0Q150 -364 128.5 -313.5Q107 -263 94.0 -208.5Q81 -154 81 -102Q81 -67 90.5 -54.5Q100 -42 114 -42Z M600 9Q538 9 502.0 -42.5Q466 -94 466 -182Q466 -247 487.0 -307.0Q508 -367 542.5 -414.0Q577 -461 619.5 -488.5Q662 -516 705 -516Q767 -516 803.0 -465.0Q839 -414 839 -325Q839 -260 818.0 -200.0Q797 -140 762.5 -93.0Q728 -46 685.5 -18.5Q643 9 600 9ZM598 -15Q630 -15 660.5 -46.0Q691 -77 716.0 -128.0Q741 -179 756.0 -241.5Q771 -304 771 -367Q771 -492 706 -492Q675 -492 644.0 -461.5Q613 -431 588.5 -380.0Q564 -329 549.0 -266.5Q534 -204 534 -141Q534 -15 598 -15Z M980 9Q946 9 919.5 -9.5Q893 -28 882.5 -65.5Q872 -103 885 -159L997 -640Q1002 -658 997.5 -665.0Q993 -672 979 -673L949 -676Q934 -677 936 -689Q938 -698 950 -700Q986 -706 1014.0 -714.5Q1042 -723 1059 -737Q1067 -743 1074 -743Q1086 -743 1083 -728L992 -335Q991 -328 995.0 -327.0Q999 -326 1002 -332Q1057 -437 1100.5 -476.5Q1144 -516 1182 -516Q1219 -516 1240.5 -485.0Q1262 -454 1262 -394Q1262 -337 1245.5 -279.5Q1229 -222 1200.5 -170.0Q1172 -118 1135.5 -78.0Q1099 -38 1059.0 -14.5Q1019 9 980 9ZM983 -16Q1009 -16 1038.0 -39.5Q1067 -63 1094.5 -102.5Q1122 -142 1144.0 -191.5Q1166 -241 1179.0 -293.5Q1192 -346 1192 -395Q1192 -433 1184.0 -448.5Q1176 -464 1156 -464Q1134 -464 1106.0 -437.0Q1078 -410 1049.0 -365.5Q1020 -321 995.0 -269.0Q970 -217 955.0 -166.5Q940 -116 940 -77Q940 -16 983 -16Z M1332 9Q1296 9 1276.0 -22.0Q1256 -53 1256 -113Q1256 -170 1272.0 -227.5Q1288 -285 1316.0 -337.0Q1344 -389 1379.5 -429.0Q1415 -469 1454.5 -492.5Q1494 -516 1533 -516Q1552 -516 1569.0 -508.5Q1586 -501 1597 -485Q1603 -476 1609 -476Q1615 -476 1621 -485Q1632 -501 1639.0 -505.5Q1646 -510 1652 -510Q1665 -510 1662 -496L1573 -113Q1558 -48 1593 -48Q1616 -48 1634.5 -79.0Q1653 -110 1672 -175Q1675 -186 1685 -186Q1692 -186 1694.0 -180.0Q1696 -174 1694 -166Q1675 -72 1643.0 -31.5Q1611 9 1566 9Q1527 9 1510.5 -24.0Q1494 -57 1507 -114L1520 -169Q1522 -176 1517.5 -177.0Q1513 -178 1510 -172Q1455 -71 1412.5 -31.0Q1370 9 1332 9ZM1357 -42Q1381 -42 1410.0 -71.0Q1439 -100 1467.5 -146.0Q1496 -192 1520.0 -245.0Q1544 -298 1558.5 -347.0Q1573 -396 1573 -430Q1573 -491 1530 -491Q1504 -491 1475.0 -467.5Q1446 -444 1419.5 -404.0Q1393 -364 1371.5 -313.5Q1350 -263 1337.0 -208.5Q1324 -154 1324 -102Q1324 -67 1332.5 -54.5Q1341 -42 1357 -42Z M1757 0Q1743 0 1746 -13L1841 -412Q1846 -434 1842.5 -446.5Q1839 -459 1824 -459Q1806 -459 1784.5 -432.5Q1763 -406 1736 -332Q1732 -319 1722 -319Q1707 -319 1714 -337Q1736 -406 1760.5 -445.0Q1785 -484 1810.0 -500.0Q1835 -516 1856 -516Q1889 -516 1903.0 -491.5Q1917 -467 1904 -411L1893 -364Q1892 -357 1896.0 -356.0Q1900 -355 1903 -361Q1941 -448 1972.0 -482.0Q2003 -516 2043 -516Q2070 -516 2083.5 -501.5Q2097 -487 2097 -462Q2097 -437 2085.0 -422.0Q2073 -407 2054 -407Q2038 -407 2031.0 -415.0Q2024 -423 2020.5 -433.5Q2017 -444 2013.0 -452.0Q2009 -460 2000 -460Q1985 -460 1961.0 -422.0Q1937 -384 1909.5 -319.5Q1882 -255 1856.5 -175.0Q1831 -95 1812 -11Q1809 0 1798 0Z M2106 9Q2070 9 2050.0 -22.0Q2030 -53 2030 -113Q2030 -170 2046.0 -227.5Q2062 -285 2090.0 -337.0Q2118 -389 2153.5 -429.0Q2189 -469 2228.5 -492.5Q2268 -516 2307 -516Q2326 -516 2343.0 -508.5Q2360 -501 2371 -485Q2377 -476 2383 -476Q2389 -476 2395 -485Q2406 -501 2413.0 -505.5Q2420 -510 2426 -510Q2439 -510 2436 -496L2347 -113Q2332 -48 2367 -48Q2390 -48 2408.5 -79.0Q2427 -110 2446 -175Q2449 -186 2459 -186Q2466 -186 2468.0 -180.0Q2470 -174 2468 -166Q2449 -72 2417.0 -31.5Q2385 9 2340 9Q2301 9 2284.5 -24.0Q2268 -57 2281 -114L2294 -169Q2296 -176 2291.5 -177.0Q2287 -178 2284 -172Q2229 -71 2186.5 -31.0Q2144 9 2106 9ZM2131 -42Q2155 -42 2184.0 -71.0Q2213 -100 2241.5 -146.0Q2270 -192 2294.0 -245.0Q2318 -298 2332.5 -347.0Q2347 -396 2347 -430Q2347 -491 2304 -491Q2278 -491 2249.0 -467.5Q2220 -444 2193.5 -404.0Q2167 -364 2145.5 -313.5Q2124 -263 2111.0 -208.5Q2098 -154 2098 -102Q2098 -67 2106.5 -54.5Q2115 -42 2131 -42Z" fill="#123B2C"/></svg></div>'''
fonts = here.parent.parent / "app" / "fonts"
def ff(name, file, weight):
    d = base64.b64encode((fonts / file).read_bytes()).decode()
    return f"@font-face{{font-family:'{name}';src:url(data:font/woff2;base64,{d}) format('woff2');font-weight:{weight};}}"
css = ff("Serif","InstrumentSerif-Regular.woff2","400") + ff("SerifI","InstrumentSerif-Italic.woff2","400") + ff("Sans","AtkinsonHyperlegibleNext-400.woff2","400") + ff("Sans","AtkinsonHyperlegibleNext-600.woff2","600") + ff("Mono","ibm-plex-mono-latin-400-normal.woff2","400") + '''
@page { size: A4; margin: 22mm 20mm 20mm; @bottom-center { content: counter(page); } }
body { font-family: 'Sans', sans-serif; font-size: 10.6pt; line-height: 1.55; color: #111; }
h1,h2,h3 { font-family: 'Serif', serif; font-weight: 400; color: #000; }
h1.chapter { page-break-before: always; font-size: 21pt; border-bottom: 1.2px solid #000; padding-bottom: 6px; margin-top: 0; }
h2 { font-size: 13.5pt; margin: 18px 0 6px; break-after: avoid; page-break-after: avoid; }
h2 + p, h2 + table, h2 + blockquote, h2 + ul, h2 + ol { break-before: avoid; page-break-before: avoid; }
p { margin: 6px 0; text-align: justify; }
table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9.2pt; page-break-inside: avoid; }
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
.cover { height: 250mm; display: flex; flex-direction: column; justify-content: space-between; }
.cover h1 { font-family: 'SerifI'; font-weight: 400; font-size: 46pt; margin: 18px 0 4px; letter-spacing: -0.5px; }
.cover .sub { font-family: 'Serif'; font-size: 15pt; color: #333; }
.meta td { border: none; padding: 3px 0; font-size: 11pt; } .meta td:first-child { color: #555; width: 38mm; }
.toc { list-style: none; padding-left: 0; } .toc li { margin: 5px 0; font-size: 11pt; }
'''
date = datetime.date.today().strftime("%d %B %Y")
cover = f'''<div class="cover"><div>{logo}<h1>Sabaqnama <span style="font-weight:400;color:#555">· سبق نامہ</span></h1>
<div class="sub">Find the questions that come back: an AI-powered full-stack web application that turns past papers into a personal study plan</div></div>
<table class="meta"><tr><td>Document</td><td>Final Project Report</td></tr><tr><td>Student</td><td>Zaid Ashfaq</td></tr><tr><td>SAP ID</td><td>70177826</td></tr>
<tr><td>Program</td><td>BS Robotics &amp; Artificial Intelligence</td></tr><tr><td>Institution</td><td>University of Lahore</td></tr><tr><td>Course / Instructor</td><td>[fill in]</td></tr>
<tr><td>Live URL</td><td>[add after deploy]</td></tr><tr><td>Date</td><td>{date}</td></tr></table></div>
<h2 style="font-size:16pt">Contents</h2><ul class="toc">{toc}</ul>'''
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
