"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

/** Average practice score per week (only weeks with attempts get a bar). */
export function ScoreChart({ data }) {
  return (
    <div className="h-44 w-full" role="img" aria-label="Average practice score per week for the last 8 weeks">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid vertical={false} stroke="#e2dacb" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#5a6d63" }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#5a6d63" }}
          />
          <Tooltip
            cursor={{ fill: "#e9e2d2" }}
            contentStyle={{
              borderRadius: 10,
              border: "1px solid #e2dacb",
              fontSize: 12,
              background: "#fbf8f1",
            }}
            formatter={(v, _n, p) => [
              `${v}% avg · ${p.payload.attempts} attempt${p.payload.attempts === 1 ? "" : "s"}`,
              "Score",
            ]}
          />
          <Bar dataKey="avgScore" fill="#123b2c" radius={[5, 5, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
