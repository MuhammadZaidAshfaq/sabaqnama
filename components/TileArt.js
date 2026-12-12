// Tiny SVG illustrations that sit in the corner of a tile and move while the tile is hovered
// (the motion rules live in globals.css and only run when the parent has the `group` class).
const box = { width: 56, height: 56, viewBox: "0 0 56 56", fill: "none", "aria-hidden": true };
const pivot = (x, y) => ({ transformBox: "view-box", transformOrigin: `${x}px ${y}px` });

export function PaperFanArt({ className }) {
  return (
    <svg {...box} className={className}>
      <rect
        className="fan-a"
        x="14"
        y="12"
        width="26"
        height="34"
        rx="3"
        fill="#dcf8ec"
        stroke="#0d5c46"
        strokeOpacity=".4"
        style={pivot(27, 46)}
      />
      <rect
        className="fan-b"
        x="16"
        y="12"
        width="26"
        height="34"
        rx="3"
        fill="#ffe5dd"
        stroke="#ff5a36"
        strokeOpacity=".5"
        style={pivot(29, 46)}
      />
      <rect x="15" y="12" width="26" height="34" rx="3" fill="#fefefb" stroke="#0d5c46" strokeOpacity=".6" />
      <path d="M20 21h16M20 27h16M20 33h10" stroke="#0d5c46" strokeOpacity=".5" strokeLinecap="round" />
    </svg>
  );
}

export function ScanArt({ className }) {
  return (
    <svg {...box} className={className}>
      <path
        d="M12 20v-8h8M36 12h8v8M44 36v8h-8M20 44h-8v-8"
        stroke="#0d5c46"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        className="scan-bar"
        x1="17"
        y1="17"
        x2="39"
        y2="17"
        stroke="#10b981"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TimerArt({ className }) {
  return (
    <svg {...box} className={className}>
      <circle cx="28" cy="30" r="17" stroke="#0d5c46" strokeWidth="2.5" />
      <path d="M24 9h8" stroke="#0d5c46" strokeWidth="2.5" strokeLinecap="round" />
      <g className="timer-hand" style={pivot(28, 30)}>
        <path d="M28 30V19" stroke="#ff5a36" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <circle cx="28" cy="30" r="2" fill="#0d5c46" />
    </svg>
  );
}

export function RadarBarsArt({ className }) {
  const bars = [
    { x: 14, h: 30, color: "#ff5a36" },
    { x: 26, h: 22, color: "#10b981" },
    { x: 38, h: 14, color: "#10b981" },
  ];
  return (
    <svg {...box} className={className}>
      {bars.map((b, i) => (
        <rect
          key={b.x}
          className="pulse-bar"
          x={b.x}
          y={46 - b.h}
          width="8"
          height={b.h}
          rx="3"
          fill={b.color}
          style={{ ...pivot(b.x + 4, 46), animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </svg>
  );
}

/** Progress ring, e.g. 29 of 30 AI credits. */
export function Ring({ value, max, className }) {
  const R = 24;
  const C = 2 * Math.PI * R;
  const filled = max > 0 ? Math.min(1, value / max) * C : 0;
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label={`${value} of ${max}`}
    >
      <circle cx="32" cy="32" r={R} stroke="rgb(255 255 255 / .18)" strokeWidth="6" fill="none" />
      <circle
        cx="32"
        cy="32"
        r={R}
        stroke="#a7f3d0"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${C}`}
        transform="rotate(-90 32 32)"
      />
    </svg>
  );
}
