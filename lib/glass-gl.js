/**
 * Real glass, drawn on the GPU.
 *
 * One fixed, transparent WebGL2 canvas sits between the wallpaper (a CSS image) and the page.
 * Every frame it draws each glass pane at the pane's exact on-screen position, sampling the
 * same wallpaper with the same "cover" fitting, so what the glass bends lines up with the page. Each pane is a slab of glass
 * with a rounded, polished bevel; per pixel the shader works out:
 *   - refraction: inside the bevel the wallpaper is bent towards the centre (most at the rim),
 *     red, green and blue by slightly different amounts, the rainbow fringe of a real prism;
 *   - frosting: the flat middle is soft (a blurred mip level), the bevel stays clear;
 *   - light: a glint where the bevel faces the light (the light follows the pointer), a bright
 *     caustic gathered just inside the bottom edge, a faint iridescent sheen along the rim;
 *   - a faint shimmer when a pane is pressed (a very soft ripple that bends light and fades).
 * The DOM panes keep their text, outline and shadow; their own background is turned off while
 * this runs (html.gl-glass). Panes that float over other content (menus, dialogs, the header)
 * keep the CSS glass, because a canvas behind the page cannot draw over content.
 */

export const PANE_SELECTOR = ".glass, .surface-mint, .surface-ivory, .surface-anchor, .chip-glass";
const SKIP_INSIDE =
  ".app-header, .app-bottomnav, dialog, [role='menu'], .toast, .glass-menu, .glass-sheet, .lens, [data-gl-skip]";
const MAX_PANES = 64;
const FLOATS = 28; // per pane: rect 4, params 4, tint 4, three ripples 4 each, clip 4
const RIPPLE_LIFE = 2.2; // seconds

/** A CSS colour as written in a custom property ("rgb(255 255 255 / 0.5)", "rgba(…)",
 *  or hex, which the CSS minifier produces: "#e2f6ec80", "#fff") → [r, g, b, a] in 0..1. */
export function parseTint(value) {
  const v = (value || "").trim();
  const hex = v.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((ch) => ch + ch).join("");
    if (h.length === 6 || h.length === 8) {
      const at = (i) => parseInt(h.slice(i, i + 2), 16) / 255;
      return [at(0), at(2), at(4), h.length === 8 ? at(6) : 1];
    }
  }
  const nums = v.match(/-?\d*\.?\d+%?/g);
  if (!nums || nums.length < 3) return [1, 1, 1, 0.5];
  const n = nums.map((s) => (s.endsWith("%") ? parseFloat(s) / 100 : parseFloat(s)));
  return [n[0] / 255, n[1] / 255, n[2] / 255, n.length > 3 ? n[3] : 1];
}

/** Blur radius in CSS px → the mip level that looks about as soft on this texture. */
export function blurToLod(px, texScale = 1) {
  if (!(px > 0)) return 0;
  return Math.max(0, Math.log2(px * texScale) + 0.6);
}

/** Keeps the newest three ripples that are still alive. */
export function liveRipples(list, now) {
  return list.filter((r) => now - r.t < RIPPLE_LIFE).slice(-3);
}

const COMMON = `
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uTexSize;
vec2 coverUV(vec2 p) {
  float s = max(uRes.x / uTexSize.x, uRes.y / uTexSize.y);
  vec2 size = uTexSize * s;
  return (p - (uRes - size) * 0.5) / size;
}`;

const VERT_PANE = `#version 300 es
in vec2 aCorner;
in vec4 aRect; in vec4 aParams; in vec4 aTint; in vec4 aR0; in vec4 aR1; in vec4 aR2; in vec4 aClip;
uniform vec2 uRes;
out vec2 vP;
flat out vec4 vRect; flat out vec4 vParams; flat out vec4 vTint;
flat out vec4 vR0; flat out vec4 vR1; flat out vec4 vR2; flat out vec4 vClip;
void main() {
  vec2 p = aRect.xy - 1.0 + aCorner * (aRect.zw + 2.0);
  vP = p;
  vRect = aRect; vParams = aParams; vTint = aTint; vR0 = aR0; vR1 = aR1; vR2 = aR2; vClip = aClip;
  vec2 clip = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FRAG_PANE = `#version 300 es
precision highp float;
in vec2 vP;
flat in vec4 vRect; flat in vec4 vParams; flat in vec4 vTint;
flat in vec4 vR0; flat in vec4 vR1; flat in vec4 vR2; flat in vec4 vClip;
uniform float uTime;
uniform vec2 uLight;
uniform float uNight;
out vec4 o;
${COMMON}
float sdRound(vec2 q, vec2 b, float r) {
  vec2 d = abs(q) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
vec3 spectrum(float x) { return 0.5 + 0.5 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
void ripple(vec4 R, inout vec2 bend, inout float energy) {
  if (R.w <= 0.0) return;
  float age = uTime - R.z;
  if (age < 0.0 || age > ${RIPPLE_LIFE.toFixed(1)}) return;
  vec2 dv = vP - R.xy;
  float dist = length(dv);
  float x = dist - age * 480.0;                        // distance behind the wave front
  float env = exp(-x * x / 5200.0) * exp(-age * 1.6) * R.w;
  float wave = sin(x * 0.1) * env;
  bend += dv / max(dist, 1.0) * wave;
  energy += abs(wave);
}
void main() {
  vec2 hb = vRect.zw * 0.5;
  vec2 q = vP - (vRect.xy + hb);
  float r = min(vParams.x, min(hb.x, hb.y));
  float d = sdRound(q, hb, r);
  float alpha = clamp(0.5 - d, 0.0, 1.0) * vParams.w;
  // A pane inside a scrolling area is cut off where that area ends, like the page content.
  vec2 inClip = step(vClip.xy, vP) * step(vP, vClip.zw);
  alpha *= inClip.x * inClip.y;
  if (alpha <= 0.002) discard;

  float e = 0.8;
  vec2 n = vec2(sdRound(q + vec2(e, 0.0), hb, r) - sdRound(q - vec2(e, 0.0), hb, r),
                sdRound(q + vec2(0.0, e), hb, r) - sdRound(q - vec2(0.0, e), hb, r));
  n = n / max(length(n), 1e-4);                        // outward normal of the edge
  float depth = -d;
  float band = clamp(min(hb.x, hb.y) * 0.5, 7.0, 24.0);
  float t = clamp(1.0 - depth / band, 0.0, 1.0);       // 1 at the rim, 0 on the flat top
  float bendAmt = pow(t, 1.8);
  float slope = t / sqrt(max(1.0 - t * t, 0.05));

  vec2 rip = vec2(0.0); float energy = 0.0;
  ripple(vR0, rip, energy); ripple(vR1, rip, energy); ripple(vR2, rip, energy);

  vec2 off = -n * bendAmt * band * 1.35 + rip * 40.0;
  // The frost clears where a ripple passes, as if the glass went liquid for a moment.
  float clearing = clamp(energy * 1.6, 0.0, 1.0);
  float lod = mix(mix(vParams.y, vParams.y * 0.3, t), 0.6, clearing);
  vec3 col = vec3(
    textureLod(uTex, coverUV(vP + off * 0.95), lod).r,
    textureLod(uTex, coverUV(vP + off), lod).g,
    textureLod(uTex, coverUV(vP + off * 1.07), lod).b);

  col = mix(col, vTint.rgb, vTint.a * (1.0 - 0.45 * t) * (1.0 - 0.55 * clearing));

  vec3 N = normalize(vec3(n * slope * 0.9 + rip * 1.4, 1.0));
  vec3 L = normalize(vec3(uLight - vP, 560.0));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float facing = max(dot(-n, normalize(uLight - vP)), 0.0);   // this side of the bevel faces the light
  float spec = pow(max(dot(N, H), 0.0), 80.0) * smoothstep(0.05, 0.6, t + energy);
  float caustic = exp(-pow((depth - band * 0.45) / (band * 0.22), 2.0)) * smoothstep(0.1, 0.9, n.y);
  vec3 iri = spectrum(t * 1.5 + dot(n, vec2(0.55, 0.83)) * 0.45 + dot(uLight, vec2(0.0004)));
  float lift = 1.0 - uNight * 0.4;

  // Real glass on a light page reads through shading as much as light: the outer lip is darker
  // (it reflects the darker room at a grazing angle), a thin bright line runs where the bevel
  // meets the flat top, brightest on the side facing the light, and the bevel carries colour.
  float lip = smoothstep(0.72, 1.0, t);
  col *= 1.0 - 0.2 * lip * (1.0 - 0.5 * facing);
  float line = exp(-pow((t - 0.6) / 0.07, 2.0));
  col += line * (0.08 + 0.3 * facing) * lift;
  col = mix(col, col * (0.75 + 0.5 * iri), 0.17 * pow(t, 1.5));
  col += spec * 0.6 * lift;
  col += (iri - 0.4) * caustic * 0.11;
  col += caustic * 0.12 * lift;

  // Ripples bend light both ways: crests brighten, troughs darken, and each ring splits colour.
  float signedWave = dot(rip, normalize(vP - uLight + 1e-3));
  col *= 1.0 + signedWave * 0.42;
  col += (spectrum(energy * 1.3 + length(rip) * 0.5 + 0.1) - 0.5) * energy * 0.4;
  o = vec4(col * alpha, alpha);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  return p;
}

/** A renderer string that means the GPU is emulated on the CPU (too slow for this). */
export function isSoftwareRenderer(name) {
  return /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i.test(name || "");
}

/**
 * Can this device draw the glass well? It needs WebGL2 on a real GPU, a mouse or trackpad, and
 * a reader who has not asked for less transparency. `force` (for testing) skips the checks.
 */
export function canDrawGlass({ force = false } = {}) {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return false;
  // Touch screens keep the CSS glass and the device's own scrolling, which never lags there.
  if (!force && !window.matchMedia("(pointer: fine)").matches) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    if (force) return true;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !isSoftwareRenderer(name);
  } catch {
    return false;
  }
}

/** True when a run of frame intervals (ms) shows the device falling below ~25 fps. */
export function tooSlow(intervals) {
  if (intervals.length < 30) return false;
  const sorted = [...intervals].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] > 40;
}

export class GlassScene {
  constructor(canvas, { reducedMotion = false } = {}) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    this.canvas = canvas;
    this.reducedMotion = reducedMotion;
    this.pane = program(gl, VERT_PANE, FRAG_PANE);
    this.data = new Float32Array(MAX_PANES * FLOATS);
    this.toMark = [];
    this.meta = new WeakMap(); // element → { skip, radius, tint, lod }
    this.ripples = new WeakMap(); // element → [{ x, y, t, amp }]
    this.light = { x: window.innerWidth * 0.18, y: -window.innerHeight * 0.25 };
    this.lightTarget = { ...this.light };
    this.start = performance.now();
    this.textures = {};
    this.night = 0;

    // A unit quad, drawn once per pane (instanced).
    this.vaoPane = gl.createVertexArray();
    gl.bindVertexArray(this.vaoPane);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    const aCorner = gl.getAttribLocation(this.pane, "aCorner");
    gl.enableVertexAttribArray(aCorner);
    gl.vertexAttribPointer(aCorner, 2, gl.FLOAT, false, 0, 0);
    this.instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    ["aRect", "aParams", "aTint", "aR0", "aR1", "aR2", "aClip"].forEach((name, i) => {
      const loc = gl.getAttribLocation(this.pane, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
      gl.vertexAttribDivisor(loc, 1);
    });
    gl.bindVertexArray(null);

    this.u = {};
    for (const [prog, key] of [[this.pane, "pane"]]) {
      this.u[key] = {};
      for (const name of ["uTex", "uRes", "uTexSize", "uTime", "uLight", "uNight"]) {
        this.u[key][name] = gl.getUniformLocation(prog, name);
      }
    }
  }

  /** Loads a wallpaper once; resolves when it can be drawn. */
  load(key, url) {
    if (this.textures[key]) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        const gl = this.gl;
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.textures[key] = { tex, w: img.naturalWidth, h: img.naturalHeight };
        resolve();
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  use(key) {
    this.current = key;
    this.night = key === "night" ? 1 : 0;
  }

  /** Sends a ring through a pane from a point on screen. Stored relative to the pane, so the
   *  ring travels with it when the page scrolls. */
  addRipple(el, x, y, amp = 1, delay = 0) {
    if (this.reducedMotion) return;
    const box = el.getBoundingClientRect();
    const list = this.ripples.get(el) ?? [];
    list.push({ lx: x - box.left, ly: y - box.top, t: (performance.now() - this.start) / 1000 + delay, amp });
    this.ripples.set(el, list.slice(-3));
  }

  setLight(x, y) {
    this.lightTarget = { x, y };
  }

  /** Should this element be drawn here? Cached: panes rarely move between containers. */
  info(el) {
    let m = this.meta.get(el);
    if (!m || m.stale) {
      const cs = getComputedStyle(el);
      const skip = !!el.closest(SKIP_INSIDE) || cs.position === "fixed" || cs.position === "sticky";
      const tint = parseTint(cs.getPropertyValue("--glass-tint"));
      const blur = parseFloat(cs.getPropertyValue("--glass-blur")) || 8;
      // The nearest scrolling or clipping ancestor, if any: the pane is cut off at its edges.
      let clipEl = null;
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        const ps = getComputedStyle(n);
        if (ps.overflowX !== "visible" || ps.overflowY !== "visible") {
          clipEl = n;
          break;
        }
      }
      m = { skip, radius: parseFloat(cs.borderTopLeftRadius) || 0, tint, blur, clipEl, opacity: 1 };
      m.opacity = GlassScene.opacity(el);
      this.meta.set(el, m);
      // Marked after the frame's reads: writing here would make the next pane's style read
      // recalculate the whole page, once per new pane (a hitch when a busy tab opens).
      if (!skip) this.toMark.push(el);
    }
    return m;
  }

  /** Marks every cached pane for a fresh read (theme or layout change). */
  invalidate() {
    this.meta = new WeakMap();
    this.panes = null;
  }

  /** The page changed: find the panes again on the next frame. */
  refreshPanes() {
    this.panes = null;
  }

  /** Effective opacity, so a pane fades in with its content. */
  static opacity(el) {
    let o = 1;
    for (let n = el; n && n !== document.body && o > 0.01; n = n.parentElement) {
      const v = parseFloat(getComputedStyle(n).opacity);
      if (v < 1) o *= v;
    }
    return o;
  }

  /**
   * Draws one frame. `animating` is true while CSS animations or transitions run, so fading
   * panes are followed exactly; otherwise their last measured opacity is reused (cheaper).
   * Returns true while something is still moving (ripples, light).
   */
  frame({ animating = false } = {}) {
    const gl = this.gl;
    const tex = this.textures[this.current];
    // Frosted glass needs no retina detail; 1.5× keeps the rims crisp at half the pixels of 2×.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = Math.round(vw * dpr);
    const ch = Math.round(vh * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!tex) return false;

    // The light eases towards the pointer, like a reflection sliding over glass.
    this.light.x += (this.lightTarget.x - this.light.x) * 0.16;
    this.light.y += (this.lightTarget.y - this.light.y) * 0.16;
    const lightMoving =
      Math.abs(this.lightTarget.x - this.light.x) + Math.abs(this.lightTarget.y - this.light.y) > 0.5;

    const now = (performance.now() - this.start) / 1000;
    // Texture pixels per CSS pixel under "cover" fitting, so blur radii map to mip levels.
    const texScale = 1 / Math.max(vw / tex.w, vh / tex.h);
    let count = 0;
    let rippling = false;
    if (!this.panes) this.panes = [...document.querySelectorAll(PANE_SELECTOR)];
    this.toMark = [];
    const clipRects = new Map();
    for (const el of this.panes) {
      if (!el.isConnected) continue;
      if (count >= MAX_PANES) break;
      const m = this.info(el);
      if (m.skip) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom < -40 || r.top > vh + 40 || r.right < 0 || r.left > vw)
        continue;
      if (animating) m.opacity = GlassScene.opacity(el);
      const opacity = m.opacity;
      if (opacity < 0.02) continue;
      let clip = [-1e5, -1e5, 1e5, 1e5];
      if (m.clipEl) {
        let c = clipRects.get(m.clipEl);
        if (!c) {
          const b = m.clipEl.getBoundingClientRect();
          c = [b.left, b.top, b.right, b.bottom];
          clipRects.set(m.clipEl, c);
        }
        clip = c;
      }
      const ripples = liveRipples(this.ripples.get(el) ?? [], now);
      this.ripples.set(el, ripples);
      if (ripples.length) rippling = true;
      const o = count * FLOATS;
      const d = this.data;
      d.set([r.left, r.top, r.width, r.height], o);
      d.set([m.radius, blurToLod(m.blur, texScale), 0, opacity], o + 4);
      d.set(m.tint, o + 8);
      for (let k = 0; k < 3; k++) {
        const rp = ripples[k];
        d.set(rp ? [r.left + rp.lx, r.top + rp.ly, rp.t, rp.amp] : [0, 0, 0, 0], o + 12 + k * 4);
      }
      d.set(clip, o + 24);
      count++;
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex.tex);

    if (count) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.pane);
      gl.uniform1i(this.u.pane.uTex, 0);
      gl.uniform2f(this.u.pane.uRes, vw, vh);
      gl.uniform2f(this.u.pane.uTexSize, tex.w, tex.h);
      gl.uniform1f(this.u.pane.uTime, now);
      gl.uniform2f(this.u.pane.uLight, this.light.x, this.light.y);
      gl.uniform1f(this.u.pane.uNight, this.night);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, count * FLOATS);
      gl.bindVertexArray(this.vaoPane);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
    }
    gl.bindVertexArray(null);
    for (const el of this.toMark) el.setAttribute("data-gl", "");
    this.toMark = [];
    return rippling || lightMoving;
  }

  destroy() {
    const gl = this.gl;
    gl.deleteProgram(this.pane);
    for (const t of Object.values(this.textures)) gl.deleteTexture(t.tex);
    document.querySelectorAll("[data-gl]").forEach((el) => el.removeAttribute("data-gl"));
  }
}
