import Link from "next/link";
import { WORDMARK_PATH, WORDMARK, MARK } from "@/components/brand-paths";

const DEEP = "#0A221A";
const EMERALD = "#0D5C46";
const PAPER = "#F6F5F0";
const MINT = "#A7F3D0";
const CORAL = "#FF5A36";

// Both wings hinge on the spine and turn toward the reader on hover (a little CSS 3D), then the
// beacon sends out one ring. It all hangs off the parent <Link>'s "group" class: pure CSS, GPU
// transforms only, and switched off by motion-reduce.
const WING =
  "[transform-box:fill-box] transition-transform duration-500 ease-out motion-reduce:transition-none motion-reduce:group-hover:transform-none";

/** The mark: an open folio whose spine ribbon bends into an "S", with a coral radar beacon
 *  above it — the topic that keeps coming back. */
export function LogoMark({ className = "h-8 w-8", inverted = false }) {
  const left = inverted ? PAPER : EMERALD;
  const right = inverted ? "#BFEBD8" : DEEP;
  const ribbon = inverted ? DEEP : MINT;
  const { cx, cy, r } = MARK.beacon;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d={MARK.leftPage}
        fill={left}
        className={`origin-right group-hover:[transform:perspective(60px)_rotateY(16deg)] ${WING}`}
      />
      <path
        d={MARK.rightPage}
        fill={right}
        className={`origin-left group-hover:[transform:perspective(60px)_rotateY(-16deg)] ${WING}`}
      />
      <path d={MARK.ribbon} fill="none" stroke={ribbon} strokeWidth="3.2" strokeLinecap="round" />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={CORAL}
        strokeWidth="1.2"
        className="origin-center opacity-0 [transform-box:fill-box] group-hover:animate-[beacon_0.9s_ease-out_1] motion-reduce:group-hover:animate-none"
      />
      <circle cx={cx} cy={cy} r={r} fill={CORAL} />
    </svg>
  );
}

/** The plain wordmark, for headers and small sizes. */
export function Wordmark({ className = "h-6 w-auto", color = DEEP }) {
  return (
    <svg
      viewBox={`-20 -760 ${WORDMARK.advance + 10} 990`}
      className={className}
      role="img"
      aria-label="Sabaqnama"
    >
      <path d={WORDMARK_PATH} fill={color} className={color === DEEP ? "wordmark-ink" : undefined} />
    </svg>
  );
}

/** The full wordmark: the name echoed twice behind itself like stacked papers
 *  (a mint echo and a red-pen outline), with a red-pen swash underneath. */
export function EchoWordmark({ id = "echo", className = "w-full h-auto", inverted = false, swash = true }) {
  const front = inverted ? PAPER : DEEP;
  const tint = inverted ? "#1F5B46" : MINT;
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

export function Logo({ href = "/", size = "md", inverted = false }) {
  const mark = size === "lg" ? "h-10 w-10" : "h-9 w-9";
  const word = size === "lg" ? "h-[32px] w-auto" : "h-[27px] w-auto";
  return (
    <Link href={href} className="group inline-flex items-center gap-2" aria-label="Sabaqnama home">
      <LogoMark className={mark} inverted={inverted} />
      <Wordmark className={word} color={inverted ? PAPER : DEEP} />
    </Link>
  );
}
