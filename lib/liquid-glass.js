/**
 * Liquid glass: real refraction and light at the edges of glass, and a sheen that follows the
 * pointer.
 *
 * Each pane is treated as a slab of glass with a rounded, polished bevel along its edge. For
 * every pane size we compute, per pixel, the pane's rounded-rectangle shape (a signed distance
 * field, so the corners are exact) and from it two things:
 *   - a displacement map: inside the bevel, light is bent towards the centre, most at the very
 *     edge and easing to nothing inward, like a convex lens rim. Blue is bent a little further
 *     than red and green, the colour fringe real glass has;
 *   - a height map of the bevel, lit by a light above and to the left, so the rim catches a
 *     real glint on the lit side.
 * Both run as an SVG filter inside `backdrop-filter` (Chromium only). Panes of the same size
 * share one filter.
 *
 * Everything here is progressive: without Chromium, a fine pointer, or with reduced motion or
 * reduced transparency, the CSS glass (blur, rim, lips) is the whole effect.
 */

/** Panes that bend what is behind them. Buttons and fields sit on other panes, where there is
 *  nothing to bend, so they keep the CSS glass only (and cost nothing). */
export const GLASS_SELECTOR = ".glass, .surface-mint, .surface-ivory, .surface-anchor, .chip-glass";
const SHEEN_SELECTOR = ".glass, .surface-mint, .surface-ivory, .surface-anchor, .chip-glass, .glass-btn";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Bevel geometry for a pane, sampled on a small grid. Returns, per sample, the inward bend
 * (dx, dy in -1..1) and the bevel height (0 at the edge, 1 on the flat top).
 * Exported for tests; it is pure arithmetic.
 */
export function bevelAt(x, y, w, h, radius, band) {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw, hh);
  const px = x - hw;
  const py = y - hh;
  const ax = Math.abs(px) - (hw - r);
  const ay = Math.abs(py) - (hh - r);
  let sdf;
  let nx;
  let ny;
  if (ax > 0 && ay > 0) {
    const l = Math.hypot(ax, ay);
    sdf = l - r;
    nx = ax / l;
    ny = ay / l;
  } else if (ax > ay) {
    sdf = ax - r;
    nx = 1;
    ny = 0;
  } else {
    sdf = ay - r;
    nx = 0;
    ny = 1;
  }
  nx *= px < 0 ? -1 : 1;
  ny *= py < 0 ? -1 : 1;
  const depth = -sdf; // distance in from the edge
  if (depth >= band) return { dx: 0, dy: 0, height: 1 };
  const t = Math.min(1, Math.max(0, 1 - depth / band)); // 1 at the edge, 0 where the bevel ends
  const bend = t ** 1.8; // strongest at the rim, easing smoothly inward
  return { dx: -nx * bend || 0, dy: -ny * bend || 0, height: Math.sqrt(Math.max(0, 1 - t * t)) };
}

/** The bevel as a PNG: red = bend in x, green = bend in y (128 = none), blue = bevel height. */
function lensMap(w, h, radius, band) {
  const scale = Math.min(1, 420 / Math.max(w, h));
  const mw = Math.max(8, Math.round(w * scale));
  const mh = Math.max(8, Math.round(h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = mw;
  canvas.height = mh;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(mw, mh);
  const d = img.data;
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const b = bevelAt((x + 0.5) / scale, (y + 0.5) / scale, w, h, radius, band);
      const i = (y * mw + x) * 4;
      d[i] = 128 + 127 * b.dx;
      d[i + 1] = 128 + 127 * b.dy;
      d[i + 2] = 255 * b.height;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

/**
 * Filter markup for one pane size: refraction with a colour fringe, plus light on the bevel.
 * The fringe bends the whole backdrop once, then bends blue a little further and swaps it in
 * (blue refracts most in real glass). Measured: this costs no more frame time than a single
 * bend, where splitting all three channels apart cost about three times as much.
 */
export function filterMarkup(id, w, h, map, { strength, band }) {
  const bend = (scale, result) =>
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale.toFixed(1)}" ` +
    `xChannelSelector="R" yChannelSelector="G" result="${result}"/>`;
  return (
    `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" ` +
    `primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feImage href="${map}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
    bend(strength, "bent") +
    bend(strength * 1.12, "bentBlue") +
    `<feColorMatrix in="bent" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rg"/>` +
    `<feColorMatrix in="bentBlue" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>` +
    `<feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" result="fringed"/>` +
    // The bevel's height (blue in the map) becomes a surface lit from the upper left.
    `<feColorMatrix in="map" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0" result="bump"/>` +
    `<feSpecularLighting in="bump" surfaceScale="${(band * 0.9).toFixed(1)}" specularConstant="0.8" ` +
    `specularExponent="24" lighting-color="#ffffff" result="glint">` +
    `<feDistantLight azimuth="225" elevation="32"/></feSpecularLighting>` +
    `<feComposite in="fringed" in2="glint" operator="arithmetic" k2="1" k3="0.5"/>` +
    `</filter>`
  );
}

/** Refraction needs Chromium (SVG filters in backdrop-filter), a mouse, and no reduce preferences. */
export function canRefract() {
  if (typeof window === "undefined") return false;
  const brands = navigator.userAgentData?.brands ?? [];
  const chromium = brands.some((b) => /Chromium/i.test(b.brand));
  const mq = (q) => window.matchMedia(q).matches;
  return (
    chromium &&
    mq("(pointer: fine) and (min-width: 768px)") &&
    !mq("(prefers-reduced-motion: reduce)") &&
    !mq("(prefers-reduced-transparency: reduce)")
  );
}

/** Starts both effects on the page. Returns a cleanup function. */
export function startLiquidGlass() {
  const stopSheen = startSheen();
  if (!canRefract()) return stopSheen;

  const defsHost = document.createElementNS(SVG_NS, "svg");
  defsHost.setAttribute("width", "0");
  defsHost.setAttribute("height", "0");
  defsHost.setAttribute("aria-hidden", "true");
  defsHost.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  const defs = document.createElementNS(SVG_NS, "defs");
  defsHost.appendChild(defs);
  document.body.appendChild(defsHost);

  const made = new Set();
  const apply = (el) => {
    const w = Math.round(el.offsetWidth / 2) * 2;
    const h = Math.round(el.offsetHeight / 2) * 2;
    if (w < 32 || h < 24 || w * h > 1800 * 1000) {
      el.style.removeProperty("--lg-refract");
      return;
    }
    const radius = Math.round(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
    const small = Math.min(w, h);
    // A thicker bevel on bigger panes, as with real glass; capsules bevel almost to the middle.
    const band = Math.round(Math.max(8, Math.min(30, small * 0.3)));
    const strength = Math.round(Math.min(52, band * 1.7));
    const id = `lg-${w}x${h}-r${radius}-b${band}`;
    if (!made.has(id)) {
      defs.insertAdjacentHTML(
        "beforeend",
        filterMarkup(id, w, h, lensMap(w, h, radius, band), { strength, band }),
      );
      made.add(id);
    }
    el.style.setProperty("--lg-refract", `url(#${id})`);
  };

  const sizes = new ResizeObserver((entries) => {
    for (const e of entries) apply(e.target);
  });
  const watched = new WeakSet();
  const scan = (root) => {
    const list = root.matches?.(GLASS_SELECTOR) ? [root] : [];
    root.querySelectorAll?.(GLASS_SELECTOR).forEach((el) => list.push(el));
    for (const el of list) {
      if (watched.has(el)) continue;
      watched.add(el);
      sizes.observe(el);
    }
  };
  scan(document.body);
  let pending = null;
  const added = new MutationObserver((records) => {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = null;
      for (const r of records) r.addedNodes.forEach((n) => n.nodeType === 1 && scan(n));
    });
  });
  added.observe(document.body, { childList: true, subtree: true });
  const stopGuard = startSmoothnessGuard();

  return () => {
    stopSheen();
    stopGuard();
    added.disconnect();
    sizes.disconnect();
    if (pending) cancelAnimationFrame(pending);
    defsHost.remove();
  };
}

/**
 * Keeps scrolling smooth. Refraction re-runs for every pane on every frame that the page moves
 * under it. While the user scrolls, this watches real frame times; if this device cannot keep
 * up (frames slower than ~45 fps), refraction pauses during scrolls from then on (the frosted
 * glass and lit rims stay) and comes back as soon as the page is still. Fast devices never pause.
 */
export const SLOW_FRAME_MS = 22;
export function isSlowDevice(frameTimes) {
  if (frameTimes.length < 12) return false;
  const sorted = [...frameTimes].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] > SLOW_FRAME_MS;
}

function startSmoothnessGuard() {
  const root = document.documentElement;
  let pauseOnScroll = sessionStorage.getItem("sabaqnama:glass-pause") === "1";
  let idle = 0;
  let sampling = false;
  let frames = [];
  let last = 0;
  const sample = (t) => {
    if (last) frames.push(t - last);
    last = t;
    if (frames.length < 24 && sampling) requestAnimationFrame(sample);
    else {
      sampling = false;
      if (isSlowDevice(frames)) {
        pauseOnScroll = true;
        sessionStorage.setItem("sabaqnama:glass-pause", "1");
      }
    }
  };
  const onScroll = () => {
    if (pauseOnScroll) root.classList.add("lg-scrolling");
    else if (!sampling && frames.length < 24) {
      sampling = true;
      last = 0;
      requestAnimationFrame(sample);
    }
    clearTimeout(idle);
    idle = setTimeout(() => {
      root.classList.remove("lg-scrolling");
      // Measure again on the next scroll: a single slow burst (a page loading) is not a verdict.
      // (A measurement still running is left alone: on a slow device one frame can outlast this.)
      if (!pauseOnScroll && !sampling) frames = [];
    }, 140);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    clearTimeout(idle);
    root.classList.remove("lg-scrolling");
  };
}

/** The sheen: a soft highlight on the glass under the pointer, as if a light hung above it. */
function startSheen() {
  if (!window.matchMedia("(pointer: fine)").matches) return () => {};
  let hot = null;
  let frame = 0;
  let last = null;
  const paint = () => {
    frame = 0;
    if (!last) return;
    const el = last.target instanceof Element ? last.target.closest(SHEEN_SELECTOR) : null;
    if (el !== hot) {
      hot?.classList.remove("lg-hot");
      hot = el;
      hot?.classList.add("lg-hot");
    }
    if (hot) {
      const r = hot.getBoundingClientRect();
      hot.style.setProperty("--lx", `${(last.clientX - r.left).toFixed(0)}px`);
      hot.style.setProperty("--ly", `${(last.clientY - r.top).toFixed(0)}px`);
    }
  };
  const move = (e) => {
    last = e;
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const leave = () => {
    hot?.classList.remove("lg-hot");
    hot = null;
  };
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  return () => {
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    if (frame) cancelAnimationFrame(frame);
    leave();
  };
}
