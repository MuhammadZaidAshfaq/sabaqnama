"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";

const TARGET = 70; // the score we call "exam ready"

/** The frosted tooltip: week, average score, how many attempts it is based on. */
function ScoreTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { label, avgScore, attempts } = payload[0].payload;
  return (
    <div className="glass rounded-xl px-3 py-2 text-[13px] shadow-lift">
      <div className="font-medium text-ink-3">{label}</div>
      <div className="mt-0.5 font-display text-[22px] leading-none text-ink">{avgScore}%</div>
      <div className="mt-1 text-ink-2">
        {attempts} attempt{attempts === 1 ? "" : "s"} · {avgScore >= TARGET ? "above" : "below"} the {TARGET}%
        target
      </div>
    </div>
  );
}

/** Average practice score per week (only weeks with attempts get a bar). */
export function ScoreChart({ data }) {
  return (
    <div className="h-44 w-full" role="img" aria-label="Average practice score per week for the last 8 weeks">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -24 }}>
          <defs>
            <linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#0d5c46" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#dfe0d5" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#4a5f55" }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#4a5f55" }}
          />
          <ReferenceLine
            y={TARGET}
            stroke="#ff5a36"
            strokeDasharray="4 4"
            label={{ value: `${TARGET}% target`, position: "insideTopRight", fontSize: 11, fill: "#b8341a" }}
          />
          <Tooltip cursor={{ fill: "rgba(13,92,70,0.08)" }} content={<ScoreTooltip />} />
          <Bar dataKey="avgScore" fill="url(#score-fill)" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
