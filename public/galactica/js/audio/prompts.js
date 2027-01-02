/**
 * BELENTANI · GALÁCTICA — audio/prompts.js
 * Motor de prompts estilo Suno pero 100% local: el texto del usuario se
 * convierte en parámetros musicales (carácter, densidad, alienness) y en
 * un arreglo determinista semillado. Sin API, sin nube, sin claves.
 */

import { CONFIG } from '../config.js';
import { mulberry32, hashSeed } from '../mathx.js';
import { SCALES, seededProgression, chordFromDegree } from './theory.js';

/* ---------- léxico de carácter ---------- */
const LEXICON = [
  { match: ['alien', 'enjambre', 'no humana', 'nohuman', 'extraterrestre', 'insecto', 'coral'], alien: 0.95, tag: 'alien' },
  { match: ['oscuro', 'dark', 'trap', 'noir', 'sombrio', 'sombrío', 'traicion', 'traición', 'judas'], dark: 1, energy: 0.75, tag: 'oscuro' },
  { match: ['cinema', 'cinemat', 'epico', 'épico', 'orquesta', 'pelicula', 'película'], cinema: 1, energy: 0.6, tag: 'cinematográfico' },
  { match: ['r&b', 'rnb', 'soul', 'dulce', 'tierno', 'amor', 'kiss', 'beso'], soul: 1, energy: 0.5, tag: 'soul' },
  { match: ['baile', 'dance', 'club', 'fiesta', 'perreo'], energy: 0.95, density: 1.2, tag: 'baile' },
  { match: ['suave', 'calma', 'lluvia', 'minimal', 'ambient'], energy: 0.28, density: 0.6, tag: 'suave' },
  { match: ['inocencia', 'economia', 'economía', 'moneda', 'oro'], gold: 1, tag: 'inocencia' },
  { match: ['espejo', 'vigilancia', 'ojo', 'espectaculo', 'espectáculo'], eye: 1, tag: 'espejo' },
  { match: ['amanecer', 'dawn', 'libertad', 'tiempo', 'epilogo', 'epílogo'], dawn: 1, energy: 0.45, tag: 'amanecer' },
  { match: ['insecto', 'zumbido', 'drone'], vox: 1.2, tag: 'zumbido' },
  { match: ['rapido', 'rápido', 'fast', 'drill'], tempoUp: 8, energy: 0.9 },
  { match: ['lento', 'slow', 'pesado'], tempoDown: 10, energy: 0.4 },
];

export const PROMPT_CHIPS = [
  'trap-soul oscuro · traición cósmica',
  'voz alienígena del enjambre',
  'R&B cinemático en Fa# menor',
  'economía de la inocencia · oro',
  'portal de tonos enteros',
  'amanecer sin canonización',
  'baile en la pared de pantallas',
  'espejo caleidoscópico · vigilancia',
];

/**
 * Analiza el prompt → perfil de carácter.
 * @param {string} prompt
 */
export function analyzePrompt(prompt) {
  const p = (prompt || '').toLowerCase();
  const profile = {
    alien: 0.25,
    dark: 0.6,
    cinema: 0.4,
    soul: 0.4,
    energy: 0.55,
    density: 1,
    vox: 0.7,
    tempoShift: 0,
    tags: [],
  };
  for (const entry of LEXICON) {
    if (entry.match.some((w) => p.includes(w))) {
      if (entry.alien != null) profile.alien = Math.max(profile.alien, entry.alien);
      if (entry.dark != null) profile.dark = entry.dark;
      if (entry.cinema != null) profile.cinema = entry.cinema;
      if (entry.soul != null) profile.soul = entry.soul;
      if (entry.energy != null) profile.energy = entry.energy;
      if (entry.density != null) profile.density = entry.density;
      if (entry.vox != null) profile.vox = Math.max(profile.vox, entry.vox);
      if (entry.tempoUp) profile.tempoShift += entry.tempoUp;
      if (entry.tempoDown) profile.tempoShift -= entry.tempoDown;
      if (entry.tag) profile.tags.push(entry.tag);
    }
  }
  if (!profile.tags.length) profile.tags.push('cánon');
  profile.energy = Math.min(1, Math.max(0.2, profile.energy));
  return profile;
}

/**
 * Genera el arreglo completo. Determinista: mismo prompt + misma variación
 * ⇒ mismo arreglo. 32 compases ≈ 1:41 a 76 BPM.
 */
export function generateArrangement(prompt, { variation = 0, bpm = CONFIG.MUSIC.BPM, scaleKey = null } = {}) {
  const profile = analyzePrompt(prompt);
  const seed = hashSeed(`${prompt}::${variation}`);
  const rand = mulberry32(seed);

  const sc = scaleKey || (profile.alien > 0.7 ? (rand() < 0.5 ? 'whole-tone' : 'octatonic') : profile.alien > 0.45 ? 'phrygian-dom' : rand() < 0.7 ? 'fsharp-minor' : 'penta-alien');
  const scale = SCALES[sc];
  const { degrees } = seededProgression(rand, scale.alien);

  const bpmFinal = Math.max(60, Math.min(120, bpm + profile.tempoShift));
  const rootMidi = 42; // F#2: al restar una octava, el bajo cae en F#1 = 46.25 Hz (el cánon)
  const rootHz = 46.2493; // cánon

  const sections = [];
  const plan = [
    { name: 'INTRO', bars: 4, energy: 0.25 + profile.energy * 0.1, tracks: ['pad', 'arp'] },
    { name: 'VERSO', bars: 4, energy: 0.45 + profile.energy * 0.15, tracks: ['kick', 'bass', 'hat', 'pad', 'arp'] },
    { name: 'CORO', bars: 8, energy: 0.7 + profile.energy * 0.25, tracks: ['kick', 'bass', 'snare', 'hat', 'pad', 'arp', 'lead', 'vox'] },
    { name: 'PUENTE', bars: 4, energy: 0.4, tracks: ['pad', 'arp', 'vox'] },
    { name: 'CORO II', bars: 8, energy: 0.85, tracks: ['kick', 'bass', 'snare', 'hat', 'pad', 'arp', 'lead', 'vox'] },
    { name: 'OUTRO', bars: 4, energy: 0.2, tracks: ['pad'] },
  ];

  let barCursor = 0;
  plan.forEach((p, i) => {
    const deg = degrees[(i * 2) % degrees.length];
    const chords = [0, 1, 2, 3].map((b) => {
      const d = (deg + (b % 2 === 1 ? degrees[(i + 1) % degrees.length] : 0)) % scale.steps.length;
      return chordFromDegree(sc, rootMidi, d, scale.steps.length >= 7 ? 4 : 3);
    });
    const s = buildSection({
      name: p.name,
      index: i,
      bars: p.bars,
      startBar: barCursor,
      energy: Math.min(1, p.energy),
      tracks: p.tracks,
      chords,
      profile,
      rand: mulberry32(seed ^ (i * 0x9e3779b9)),
      scaleName: sc,
    });
    sections.push(s);
    barCursor += p.bars;
  });

  return {
    seed,
    prompt: prompt || '(sin prompt — cánon JUDAS)',
    variation,
    bpm: bpmFinal,
    scaleKey: sc,
    scaleName: scale.name,
    alien: scale.alien,
    profile,
    rootHz,
    sections,
    totalBars: barCursor,
    sectionAtBar(bar) {
      for (const s of sections) {
        if (bar >= s.startBar && bar < s.startBar + s.bars) return s;
      }
      return sections[sections.length - 1];
    },
    chordForBar(bar) {
      const s = this.sectionAtBar(bar);
      return s.chordForBar(bar);
    },
    totalSeconds() {
      return this.totalBars * (60 / this.bpm) * 4;
    },
  };
}

/** Construye una sección con patrones de 16 pasos por pista. */
function buildSection({ name, index, bars, startBar, energy, tracks, chords, profile, rand, scaleName }) {
  const D = profile.density;
  const patterns = {};
  const set = (t, arr) => {
    if (tracks.includes(t)) patterns[t] = arr;
  };

  // bombo: trap desplazado con densidad por energía
  set('kick', pattern16(rand, [
    [0, 1.0],
    [7, 0.7 * energy],
    [10, 0.55 + energy * 0.3],
    [energy > 0.8 ? 13 : 15, 0.5 * energy],
  ], rand, energy, 0.25));

  // caja en 2 y 4 con fantasmas
  set('snare', pattern16(rand, [
    [4, 0.85],
    [12, 0.85],
    [energy > 0.75 ? 15 : -1, 0.3],
  ], rand, energy * 0.6, 0));

  // hats: corcheas con aperturas offbeat
  const hatPat = new Array(16).fill(null);
  for (let i = 0; i < 16; i++) {
    if (i % 2 === 0 || rand() < 0.3 * D) {
      hatPat[i] = { open: i % 8 === 6, vel: (i % 4 === 0 ? 0.6 : 0.38) * (0.7 + energy * 0.5) };
    }
  }
  set('hat', hatPat);

  // bajo: sigue el bombo con octavas
  const bassPat = new Array(16).fill(null);
  (patterns.kick || []).forEach((k, i) => {
    if (k && rand() < 0.85) {
      bassPat[i] = { oct: rand() < 0.18 ? 1 : 0, vel: k.vel, len: 1.3 + rand() };
    }
  });
  bassPat[0] = bassPat[0] || { oct: 0, vel: 0.9, len: 2.2 };
  set('bass', bassPat);

  // arpegio: corcheas sobre el acorde cuando la energía acompaña
  const arpPat = new Array(16).fill(null);
  if (energy > 0.35) {
    for (let i = 0; i < 16; i += 2) {
      if (rand() < 0.55 + energy * 0.4) arpPat[i] = Math.floor(rand() * 4);
    }
  }
  set('arp', arpPat);

  // lead FM: frases con respiros
  const leadPat = new Array(16).fill(null);
  if (energy > 0.6) {
    const phraseStarts = [0, 6, 10];
    phraseStarts.forEach((st) => {
      if (rand() < 0.6 + energy * 0.3) {
        leadPat[st] = { deg: Math.floor(rand() * 5), oct: 12, vel: 0.35 + rand() * 0.2, len: 1.8 + rand() * 2 };
      }
    });
  }
  set('lead', leadPat);

  // voz alien: sílabas del enjambre en coros
  const voxPat = new Array(16).fill(null);
  if (energy > 0.6 && tracks.includes('vox')) {
    [0, 6, 11].forEach((st, i) => {
      if (rand() < profile.vox * 0.85) {
        voxPat[st] = { deg: 2 + i, vel: 0.5 + rand() * 0.2, len: 2.4 + rand() * 2.2 };
      }
    });
  }
  set('vox', voxPat);

  const trackSet = new Set(Object.keys(patterns));
  return {
    name,
    index,
    bars,
    startBar,
    energy,
    scaleName,
    chords,
    patterns,
    has(t) {
      return trackSet.has(t);
    },
    pattern(t, step) {
      return (patterns[t] || [])[step] || null;
    },
    chordForBar(bar) {
      return chords[(bar - startBar) % chords.length];
    },
  };
}

/** Utilidad: patrón de 16 pasos desde una lista [paso, vel]. */
function pattern16(rand, hits, r2, energy, ghostProb) {
  const pat = new Array(16).fill(null);
  hits.forEach(([step, vel]) => {
    if (step >= 0 && step < 16) pat[step] = { vel: Math.min(1, vel) };
  });
  // fantasmas con probabilidad semillada
  for (let i = 0; i < 16; i++) {
    if (!pat[i] && rand() < ghostProb * energy) pat[i] = { vel: 0.25 + rand() * 0.2 };
  }
  return pat;
}
