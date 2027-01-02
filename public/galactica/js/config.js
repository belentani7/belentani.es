/**
 * BELENTANI · GALÁCTICA — config.js
 * Constantes canónicas del universo. Todo local, sin claves API.
 * Cánon musical (CONTEXTO MESTRE): Fá sostenido menor · 76 BPM · trap-soul oscuro cinematográfico.
 */

export const CONFIG = Object.freeze({
  /** Identidad */
  APP: 'GALÁCTICA',
  ARTIST: 'BELENTANI',
  VERSION: '1.0.0',

  /** Cánon musical del proyecto JUDAS (no bíblico: parábola cósmica). */
  MUSIC: Object.freeze({
    BPM: 76,
    KEY_ROOT_HZ: 46.2493, // F#1
    KEY_NAME: 'Fa# menor',
    MASTER_GAIN_DB: -9,
    LOOKAHEAD_S: 0.14,
    TICK_MS: 42,
    BARS_PER_SECTION: 4,
    STEPS_PER_BAR: 16,
  }),

  /** Gobernador de calidad (objetivo: Intel UHD 620 y GPUs integradas). */
  QUALITY: Object.freeze({
    DPR_CAP: 1.25,
    MSAA: false,
    PARTICLES_TIER_HIGH: 30000,
    PARTICLES_TIER_MID: 16000,
    PARTICLES_TIER_LOW: 7000,
    STAR_LAYERS: 3,
    MAX_DELTA_S: 0.05,
  }),

  /** Los 11 sectores del universo (índices alineados con narrative/chapters.js). */
  SECTOR_COUNT: 11,

  /** WebAudio */
  AUDIO: Object.freeze({
    ANALYSER_FFT: 512,
    SMOOTHING: 0.82,
  }),

  /** Almacenamiento local del estudio (sin servidor). */
  STORAGE_KEY: 'belentani.galactica.studio.v1',
});

/** Paleta compartida entre shaders y UI. */
export const PALETTE = Object.freeze({
  bg: [0.043, 0.039, 0.071],
  ink: [0.949, 0.933, 0.988],
  violet: [0.643, 0.533, 0.969],
  judasRed: [1.0, 0.176, 0.302],
  gold: [0.91, 0.725, 0.416],
  alien: [0.486, 0.949, 0.769],
  desert: [0.83, 0.62, 0.38],
  deep: [0.02, 0.016, 0.04],
});

/** Frases de arranque estilo consola ciber-mística (sin extraer IP: privacidad por diseño). */
export const BOOT_LINES = [
  'GALÁCTICA v1.0 · BELENTANI CORP OS',
  'protocolo omnipresencia local activado',
  'red: SOLO LOCAL — cero peticiones externas',
  'clave API: NO REQUERIDA',
  'enjambre cognitivo: conectado',
  'bienvenida/o, fundadora/or o caminante',
];
