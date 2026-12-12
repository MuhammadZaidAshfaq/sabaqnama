import Link from "next/link";
import { WORDMARK_PATH, S_GLYPH_PATH, WORDMARK } from "@/components/brand-paths";

const FOREST = "#123B2C";
const PAPER = "#F3EEE3";
const CORAL = "#FF5A36";
const MINT = "#BFE5CC";

/** The mark: three papers stepping back like echoes; the front one carries an italic capital "S"
 *  (for Sabaqnama), circled in red pen — the question that keeps coming back. */
export function LogoMark({ className = "h-8 w-8", inverted = false }) {
  const page = inverted ? PAPER : FOREST;
  const letter = inverted ? FOREST : PAPER;
  const echo = inverted ? PAPER : FOREST;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      {/* Three stacked pages that fan out a little on hover (group-hover, from the parent
          <Link>'s "group" class) — pure CSS, no JS, so there's nothing to measure or shift. */}
      <rect
        x="35"
        y="8"
        width="62"
        height="80"
        rx="7"
        fill="none"
        stroke={echo}
        strokeWidth="2.4"
        opacity=".24"
        className="origin-center transition-transform duration-300 ease-out [transform-box:fill-box] group-hover:-translate-x-1.5 group-hover:-translate-y-1 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
      />
      <rect
        x="29"
        y="18"
        width="62"
        height="80"
        rx="7"
        fill="none"
        stroke={echo}
        strokeWidth="2.4"
        opacity=".5"
        className="origin-center transition-transform duration-300 ease-out [transform-box:fill-box] group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:-rotate-1 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
      />
      <g className="origin-center transition-transform duration-300 ease-out [transform-box:fill-box] group-hover:translate-x-0.5 group-hover:rotate-1 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
        <rect x="23" y="28" width="62" height="80" rx="7" fill={page} />
        <path d={S_GLYPH_PATH} transform="translate(39.5 101) scale(0.068)" fill={letter} />
        <path
          d="M77 58 C88 71 79 99 52 99 C29 99 21 85 27 71 C32 59 49 53 66 55"
          stroke={CORAL}
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}

/** The plain wordmark, for headers and small sizes. */
export function Wordmark({ className = "h-6 w-auto", color = FOREST }) {
  return (
    <svg
      viewBox={`-20 -760 ${WORDMARK.advance + 10} 990`}
      className={className}
      role="img"
      aria-label="Sabaqnama"
    >
      <path d={WORDMARK_PATH} fill={color} />
    </svg>
  );
}

/** The full wordmark: the name echoed twice behind itself like stacked papers
 *  (a mint echo and a red-pen outline), with a red-pen swash underneath. */
export function EchoWordmark({ id = "echo", className = "w-full h-auto", inverted = false, swash = true }) {
  const front = inverted ? PAPER : FOREST;
  const tint = inverted ? "#2C5A47" : MINT;
  const step = WORDMARK.echoStep;
  const dx = step * WORDMARK.slant;
  // tall enough for the two echoes above and the q's descender (and the swash) below
  const box = { x: -40, y: -1060, w: WORDMARK.advance + 130, h: swash ? 1450 : 1300 };
  const cut = (layers) => (
    <>
      <rect x={box.x - 200} y={box.y - 200} width={box.w + 400} height={box.h + 400} fill="#fff" />
      {layers.map(([x, y]) => (
        <path
          key={`${x}${y}`}
          d={WORDMARK_PATH}
          transform={`translate(${x} ${y})`}
          fill="#000"
          stroke="#000"
          strokeWidth="30"
          strokeLinejoin="round"
        />
      ))}
    </>
  );
  const maskProps = {
    maskUnits: "userSpaceOnUse",
    x: box.x - 200,
    y: box.y - 200,
    width: box.w + 400,
    height: box.h + 400,
  };
  const a = WORDMARK.advance;
  const x0 = a - 62;
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className={className}
      role="img"
      aria-label="Sabaqnama"
    >
      <defs>
        <mask id={`${id}-m1`} {...maskProps}>
          {cut([[0, 0]])}
        </mask>
        <mask id={`${id}-m2`} {...maskProps}>
          {cut([
            [0, 0],
            [dx, -step],
          ])}
        </mask>
      </defs>
      <g mask={`url(#${id}-m2)`}>
        <path
          d={WORDMARK_PATH}
          transform={`translate(${2 * dx} ${-2 * step})`}
          fill="none"
          stroke={CORAL}
          strokeWidth="1.4"
          vectorEffect="non-scaling-stroke"
          opacity=".9"
        />
      </g>
      <g mask={`url(#${id}-m1)`}>
        <path d={WORDMARK_PATH} transform={`translate(${dx} ${-step})`} fill={tint} />
      </g>
      {swash && (
        <path
          d={`M${x0} 16 C${x0 + 70} 34 ${x0 + 52} 266 ${a * 0.62} 306 C${a * 0.42} 326 ${a * 0.2} 314 10 330 C${a * 0.2} 288 ${a * 0.42} 276 ${a * 0.62} 260 C${x0 + 14} 244 ${x0 + 36} 52 ${x0} 16 Z`}
          fill={CORAL}
        />
      )}
      <path d={WORDMARK_PATH} fill={front} />
    </svg>
  );
}

export function Logo({ href = "/", size = "md" }) {
  const mark = size === "lg" ? "h-10 w-10" : "h-9 w-9";
  const word = size === "lg" ? "h-[32px] w-auto" : "h-[27px] w-auto";
  return (
    <Link href={href} className="group inline-flex items-center gap-2" aria-label="Sabaqnama home">
      <LogoMark className={mark} />
      <Wordmark className={word} />
    </Link>
  );
}
