/**
 * BELENTANI · GALÁCTICA — mathx.js
 * Matemáticas pequeñas y deterministas: PRNG semillado, ruido de valor,
 * easings y utilidades numéricas compartidas por shaders y CPU.
 */

export const TAU = Math.PI * 2;

export function clamp(x, a, b) {
  return x < a ? a : x > b ? b : x;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mix(a, b, t) {
  return a.map((v, i) => lerp(v, b[i], t));
}

/** PRNG determinista (mulberry32). Cada semilla produce el mismo universo. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash de cadena → semilla (para prompts del Estudio Alien). */
export function hashSeed(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Gaussiana aproximada (Box-Muller con PRNG dado). */
export function gauss(rand) {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

/** Ruido de valor 2D en CPU (para distribuciones orgánicas). */
const perm = new Uint8Array(512);
(() => {
  const r = mulberry32(0xbe17e5);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
})();

function fade(t) {
  return t * t * (3 - 2 * t);
}

export function valueNoise2(x, y) {
  const xi = Math.floor(x) & 255;
  const yi = Math.floor(y) & 255;
  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const h = (ix, iy) => perm[(perm[ix & 255] + (iy & 255)) & 255] / 255;
  const a = h(xi, yi);
  const b = h(xi + 1, yi);
  const c = h(xi, yi + 1);
  const d = h(xi + 1, yi + 1);
  const u = fade(xf);
  const v = fade(yf);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export function fbm2(x, y, octaves = 4) {
  let amp = 0.5;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise2(x, y);
    norm += amp;
    x *= 2.03;
    y *= 1.97;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Convierte Hz ↔ nota (para nombres en el estudio). */
export function noteName(midi) {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return names[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

/** Ratio de afinación global: 1 = 440 Hz; 432/440 = Protocolo Omega ZION. */
let tuningRatio = 1;

export function setTuningRatio(ratio) {
  tuningRatio = ratio;
}

export function getTuningRatio() {
  return tuningRatio;
}

/** Hz desde MIDI (respeta la afinación global). */
export function midiToHz(midi) {
  return 440 * tuningRatio * Math.pow(2, (midi - 69) / 12);
}

/** Formatea segundos como m:ss */
export function fmtTime(s) {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${m}:${ss < 10 ? '0' : ''}${ss}`;
}
