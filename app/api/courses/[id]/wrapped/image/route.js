import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { route, idParam } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { loadWrapped } from "@/lib/wrapped-data";

// Fonts are read once per server instance (they never change with the request).
const font = (file) => readFile(join(process.cwd(), "assets/og", file));
const fontsPromise = Promise.all([
  font("InstrumentSerif-Regular.ttf"),
  font("InstrumentSerif-Italic.ttf"),
  font("Atkinson-500.ttf"),
]);

const INK = "#f6f5f0";
const DIM = "rgba(246,245,240,0.62)";
const CORAL = "#ff5a36";
const MINT = "#a7f3d0";

function Stat({ value, label }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "50%", marginBottom: 34 }}>
      <div style={{ fontFamily: "Serif", fontSize: 104, lineHeight: 1, color: INK }}>{String(value)}</div>
      <div style={{ fontFamily: "Sans", fontSize: 26, color: DIM, marginTop: 6 }}>{label}</div>
    </div>
  );
}

/** Exam Wrapped as a 1080×1350 PNG card (WhatsApp status and Instagram friendly). */
export const GET = route(async (req, ctx) => {
  const user = await requireUser(req);
  const { course, wrapped: w } = await loadWrapped(user.id, await idParam(ctx));
  const [serif, serifItalic, sans] = await fontsPromise;
  const first = user.name.split(" ")[0];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "80px 84px",
        background: "linear-gradient(150deg, #0a221a 0%, #12382b 62%, #0e3426 100%)",
        color: INK,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "Sans",
          fontSize: 26,
          color: DIM,
        }}
      >
        <span>{course.code}</span>
        <span>Sabaqnama · Exam Wrapped</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 64 }}>
        <div style={{ fontFamily: "Serif", fontSize: 82, lineHeight: 1.02 }}>{`${first}’s prep for`}</div>
        <div style={{ fontFamily: "SerifItalic", fontSize: 82, lineHeight: 1.02, color: CORAL }}>
          {course.title}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", marginTop: 74 }}>
        <Stat value={w.papers} label="past papers scanned" />
        <Stat value={w.answers} label="answers marked" />
        <Stat value={w.studyDays} label="days studied" />
        <Stat value={w.longestStreak} label="day best streak" />
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", gap: 14 }}>
        {w.strongest && (
          <div style={{ display: "flex", fontFamily: "Sans", fontSize: 30 }}>
            <span style={{ color: MINT, marginRight: 14 }}>Strongest topic</span>
            <span>
              {w.strongest.name} · {w.strongest.mastery}%
            </span>
          </div>
        )}
        {w.improved && (
          <div style={{ display: "flex", fontFamily: "Sans", fontSize: 30 }}>
            <span style={{ color: MINT, marginRight: 14 }}>Most improved</span>
            <span>
              {w.improved.name} · +{w.improved.gain} points
            </span>
          </div>
        )}
        {w.bestMock != null && (
          <div style={{ display: "flex", fontFamily: "Sans", fontSize: 30 }}>
            <span style={{ color: MINT, marginRight: 14 }}>Best mock exam</span>
            <span>{w.bestMock}%</span>
          </div>
        )}
        <div style={{ display: "flex", fontFamily: "Sans", fontSize: 24, color: DIM, marginTop: 26 }}>
          sabaqnama.vercel.app
        </div>
      </div>
    </div>,
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: "Serif", data: serif, weight: 400, style: "normal" },
        { name: "SerifItalic", data: serifItalic, weight: 400, style: "italic" },
        { name: "Sans", data: sans, weight: 500, style: "normal" },
      ],
      headers: { "cache-control": "private, no-store" },
    },
  );
});
