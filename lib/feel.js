// Optional sound and vibration for good moments (full marks, a finished scan). Both are off
// until the student switches them on in Settings; the choice is kept in this browser only.
const KEY = "sabaqnama:feel";
const DEFAULTS = { sound: false, haptics: false };

export function getFeel() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function setFeel(next) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...getFeel(), ...next }));
  } catch {
    // storage blocked (private mode): the effects simply stay off
  }
}

/** Plays the chosen effects for a moment worth marking. */
export function celebrate() {
  const feel = getFeel();
  if (feel.haptics && typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate([18, 40, 28]);
  if (feel.sound) chime();
}

/** Two soft rising notes made with Web Audio, so no sound file is downloaded. */
function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [784, 1047].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.11;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
    setTimeout(() => ctx.close(), 700);
  } catch {
    // audio not available: nothing to do
  }
}
