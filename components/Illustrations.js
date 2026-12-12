/* Flat, geometric illustrations in the Sabaqnama palette. Simple shapes, no gradients, one idea each.
   They are decorative (aria-hidden): the copy beside them carries the meaning. Server-safe: no hooks. */

const INK = "#0F2E23";
const BRAND = "#0D5C46";
const PEN = "#FF5A36";
const WARM = "#FFB49E";
const MARKER = "#A7F3D0";
const PAPER = "#F6F5F0";
const CARD = "#FEFEFB";

function Frame({ className, children, viewBox = "0 0 240 180" }) {
  return (
    <svg viewBox={viewBox} className={className} aria-hidden="true" focusable="false" fill="none">
      {children}
    </svg>
  );
}

/** A stack of papers with a scanning bar: "snap your papers". */
export function ScanIllo({ className = "w-full" }) {
  return (
    <Frame className={className}>
      <circle cx="196" cy="40" r="22" fill={MARKER} />
      <rect x="44" y="40" width="112" height="128" rx="10" fill={WARM} transform="rotate(-8 100 104)" />
      <rect x="52" y="30" width="112" height="128" rx="10" fill={BRAND} transform="rotate(5 108 94)" />
      <g className="float-a">
        <rect x="60" y="22" width="112" height="132" rx="10" fill={CARD} stroke={INK} strokeWidth="2.5" />
        <rect x="76" y="44" width="62" height="7" rx="3.5" fill={INK} />
        <rect x="76" y="60" width="80" height="6" rx="3" fill={INK} opacity="0.2" />
        <rect x="76" y="73" width="70" height="6" rx="3" fill={INK} opacity="0.2" />
        <rect x="76" y="86" width="76" height="6" rx="3" fill={INK} opacity="0.2" />
        <rect x="68" y="104" width="96" height="14" rx="4" fill={MARKER} opacity="0.9" />
        <rect x="76" y="128" width="44" height="6" rx="3" fill={INK} opacity="0.2" />
      </g>
      <rect x="54" y="98" width="124" height="5" rx="2.5" fill={PEN} className="float-b" />
      <circle cx="40" cy="146" r="9" fill={PEN} />
    </Frame>
  );
}

/** Rising bars with a coral beacon on top: "what keeps coming back". */
export function RadarIllo({ className = "w-full" }) {
  const bars = [
    [40, 70, WARM],
    [76, 104, BRAND],
    [112, 136, PEN],
    [148, 92, BRAND],
    [184, 58, WARM],
  ];
  return (
    <Frame className={className}>
      <circle cx="120" cy="86" r="76" fill={MARKER} opacity="0.55" />
      <circle cx="120" cy="86" r="52" stroke={INK} strokeWidth="2" strokeDasharray="3 6" opacity="0.4" />
      <line x1="24" y1="156" x2="216" y2="156" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      {bars.map(([x, h, c], i) => (
        <rect
          key={x}
          x={x}
          y={156 - h}
          width="24"
          height={h}
          rx="6"
          fill={c}
          stroke={INK}
          strokeWidth="2.5"
          className={i === 2 ? "float-a" : undefined}
        />
      ))}
      <circle cx="124" cy="14" r="10" fill={PEN} stroke={INK} strokeWidth="2.5" className="float-b" />
    </Frame>
  );
}

/** A pencil over a ticked answer: "practise and get marked". */
export function PracticeIllo({ className = "w-full" }) {
  return (
    <Frame className={className}>
      <rect x="34" y="28" width="150" height="124" rx="12" fill={CARD} stroke={INK} strokeWidth="2.5" />
      <rect x="52" y="48" width="74" height="8" rx="4" fill={INK} />
      <rect x="52" y="68" width="104" height="6" rx="3" fill={INK} opacity="0.2" />
      <rect x="52" y="82" width="92" height="6" rx="3" fill={INK} opacity="0.2" />
      <circle cx="62" cy="114" r="11" fill={MARKER} stroke={INK} strokeWidth="2.5" />
      <path d="M56.5 114.5l4 4 7-8" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="82" y="110" width="70" height="7" rx="3.5" fill={INK} opacity="0.2" />
      <g className="float-a">
        <path d="M158 130 L206 52 L222 62 L174 140 Z" fill={PEN} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M158 130 L174 140 L152 150 Z" fill={WARM} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M206 52 L222 62" stroke={INK} strokeWidth="2.5" />
      </g>
      <circle cx="30" cy="154" r="8" fill={BRAND} />
    </Frame>
  );
}

/** A clock face beside a paper: "a timed mock exam". */
export function MockIllo({ className = "w-full" }) {
  return (
    <Frame className={className}>
      <rect x="22" y="36" width="104" height="116" rx="10" fill={WARM} transform="rotate(-6 74 94)" />
      <rect x="30" y="30" width="104" height="116" rx="10" fill={CARD} stroke={INK} strokeWidth="2.5" />
      <rect x="46" y="48" width="56" height="7" rx="3.5" fill={INK} />
      <rect x="46" y="66" width="76" height="6" rx="3" fill={INK} opacity="0.2" />
      <rect x="46" y="80" width="64" height="6" rx="3" fill={INK} opacity="0.2" />
      <rect x="46" y="94" width="72" height="6" rx="3" fill={INK} opacity="0.2" />
      <g className="float-b">
        <circle cx="168" cy="98" r="48" fill={BRAND} stroke={INK} strokeWidth="2.5" />
        <circle cx="168" cy="98" r="36" fill={PAPER} stroke={INK} strokeWidth="2.5" />
        <path d="M168 98V70" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <path d="M168 98l20 12" stroke={PEN} strokeWidth="4" strokeLinecap="round" />
        <circle cx="168" cy="98" r="5" fill={INK} />
        <rect x="160" y="40" width="16" height="9" rx="3" fill={INK} />
      </g>
      <circle cx="214" cy="42" r="10" fill={MARKER} />
    </Frame>
  );
}

/** An open folder with a spark: used for empty states ("nothing here yet"). */
export function EmptyIllo({ className = "w-44" }) {
  return (
    <Frame className={className} viewBox="0 0 200 140">
      <circle cx="100" cy="76" r="58" fill={MARKER} opacity="0.5" />
      <path d="M36 52a8 8 0 0 1 8-8h38l10 12h64a8 8 0 0 1 8 8v52a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill={BRAND} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g className="float-a">
        <rect x="58" y="34" width="84" height="60" rx="6" fill={CARD} stroke={INK} strokeWidth="2.5" />
        <rect x="70" y="48" width="44" height="6" rx="3" fill={INK} />
        <rect x="70" y="62" width="58" height="5" rx="2.5" fill={INK} opacity="0.2" />
        <rect x="70" y="73" width="48" height="5" rx="2.5" fill={INK} opacity="0.2" />
      </g>
      <path d="M36 70h128l-8 44a8 8 0 0 1-8 7H52a8 8 0 0 1-8-7z" fill={WARM} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M162 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill={PEN} className="float-b" />
    </Frame>
  );
}

/** Hero scene: a tall stack of papers, a radar ring and a coral beacon. */
export function HeroIllo({ className = "w-full" }) {
  return (
    <Frame className={className} viewBox="0 0 360 300">
      <circle cx="190" cy="150" r="130" fill={MARKER} opacity="0.5" />
      <circle cx="190" cy="150" r="96" stroke={INK} strokeWidth="2" strokeDasharray="3 8" opacity="0.35" />
      <rect x="60" y="70" width="150" height="190" rx="14" fill={WARM} transform="rotate(-9 135 165)" />
      <rect x="96" y="52" width="150" height="190" rx="14" fill={BRAND} transform="rotate(6 171 147)" />
      <g className="float-a">
        <rect x="116" y="36" width="156" height="200" rx="14" fill={CARD} stroke={INK} strokeWidth="3" />
        <rect x="138" y="62" width="84" height="10" rx="5" fill={INK} />
        <rect x="138" y="86" width="112" height="7" rx="3.5" fill={INK} opacity="0.2" />
        <rect x="138" y="102" width="98" height="7" rx="3.5" fill={INK} opacity="0.2" />
        <rect x="128" y="124" width="132" height="20" rx="5" fill={MARKER} />
        <rect x="138" y="160" width="104" height="7" rx="3.5" fill={INK} opacity="0.2" />
        <rect x="138" y="176" width="70" height="7" rx="3.5" fill={INK} opacity="0.2" />
      </g>
      <g className="float-b">
        <circle cx="296" cy="64" r="26" fill={PEN} stroke={INK} strokeWidth="3" />
        <path d="M284 64h24M296 52v24" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="float-c">
        <rect x="262" y="196" width="60" height="60" rx="14" fill={BRAND} stroke={INK} strokeWidth="3" />
        <path d="M278 227l10 10 20-24" stroke={MARKER} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Frame>
  );
}
