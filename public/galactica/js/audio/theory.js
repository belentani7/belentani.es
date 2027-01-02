/**
 * BELENTANI · GALÁCTICA — audio/theory.js
 * Teoría musical del Estudio Alien. Cánon: Fa# menor · 76 BPM.
 * Escalas alienígenas para los modos no humanos.
 */

export const SCALES = {
  'fsharp-minor': {
    name: 'Fa# menor (cánon JUDAS)',
    root: 6, // F# dentro de la octava cromática
    steps: [0, 2, 3, 5, 7, 8, 10],
    alien: 0,
  },
  'phrygian-dom': {
    name: 'Frigio dominante (portal)',
    root: 6,
    steps: [0, 1, 4, 5, 7, 8, 10],
    alien: 0.35,
  },
  'whole-tone': {
    name: 'Tonos enteros (flotación alien)',
    root: 6,
    steps: [0, 2, 4, 6, 8, 10],
    alien: 0.8,
  },
  octatonic: {
    name: 'Octatónica 1-2 (enjambre)',
    root: 6,
    steps: [0, 2, 3, 5, 6, 8, 9, 11],
    alien: 0.9,
  },
  'lydian-dom': {
    name: 'Lidia dominante (amanecer)',
    root: 6,
    steps: [0, 2, 4, 6, 7, 9, 10],
    alien: 0.3,
  },
  'penta-alien': {
    name: 'Pentatónica menor alien',
    root: 6,
    steps: [0, 3, 5, 7, 10],
    alien: 0.4,
  },
};

export const SCALE_KEYS = Object.keys(SCALES);

/**
 * Devuelve las notas MIDI de la escala desde rootMidi hacia arriba.
 * @param {string} scaleKey
 * @param {number} rootMidi p.ej. 30 = F#1
 * @param {number} count cuántas notas
 */
export function scaleNotes(scaleKey, rootMidi, count = 14) {
  const sc = SCALES[scaleKey] || SCALES['fsharp-minor'];
  const out = [];
  const steps = sc.steps;
  let idx = 0;
  let oct = 0;
  while (out.length < count) {
    const step = steps[idx % steps.length] + 12 * Math.floor(idx / steps.length);
    out.push(rootMidi + step + oct);
    idx++;
    if (idx % steps.length === 0) oct = 0; // ya está contemplado por 12*floor
  }
  return out.slice(0, count);
}

/**
 * Construye un acorde diatónico desde un grado de la escala.
 * @param {string} scaleKey
 * @param {number} rootMidi
 * @param {number} degree índice dentro de la escala (0-based)
 * @param {number} size 3 = tríada, 4 = séptima
 */
export function chordFromDegree(scaleKey, rootMidi, degree, size = 3) {
  const sc = SCALES[scaleKey] || SCALES['fsharp-minor'];
  const steps = sc.steps;
  const n = steps.length;
  const out = [];
  for (let i = 0; i < size; i++) {
    const idx = ((degree + i * 2) % n) + Math.floor((degree + i * 2) / n) * 0; // wrap diatónico
    const oct = Math.floor((degree + i * 2) / n) * 12;
    out.push(rootMidi + steps[idx % n] + oct);
  }
  return out;
}

/** Progresiones canónicas por grados, con carácter. */
export const PROGRESSIONS = {
  judasCanon: [0, 5, 2, 6],   // i · VI · III · VII (menor natural) — el cánon
  deepFall: [0, 3, 4, 3],     // i · iv · v · iv — caída oscura
  portal: [0, 1, 0, 4],       // movimiento frigio — portal alien
  float: [0, 2, 1, 3],        // tonos enteros — flotación
  dawn: [3, 6, 0, 5],         // relativo mayor — amanecer
};

/** Elige una progresión semillada acorde al carácter alien. */
export function seededProgression(rand, alien) {
  const keys = alien > 0.6 ? ['float', 'portal'] : alien > 0.3 ? ['portal', 'judasCanon'] : ['judasCanon', 'deepFall', 'judasCanon', 'dawn'];
  const k = keys[(rand() * keys.length) | 0];
  return { key: k, degrees: PROGRESSIONS[k] };
}

/** Hz desde MIDI — delega en mathx para respetar la afinación global (432/440). */
export { midiToHz, setTuningRatio, getTuningRatio } from '../mathx.js';

/** Nombres de acorde para la UI, p. ej. "Fa#m". */
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function chordLabel(midis) {
  const root = midis[0] % 12;
  const third = (midis[1] - midis[0] + 120) % 12;
  const quality = third === 3 ? 'm' : third === 4 ? '' : 'sus';
  return NOTE_NAMES[root] + quality;
}
