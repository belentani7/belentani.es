/**
 * BELENTANI · GALÁCTICA — world/vignettes.js
 * Las once viñetas de sector: un shader de pantalla completa por sector.
 * Narrativa NO bíblica: cada escena traduce un capítulo del ensayo
 * THE JUDAS EXPERIENCE (2026-12-26) a geometría cósmica.
 */

import { FS_PRELUDE, QUAD_VS, setCommonUniforms } from '../engine/quad.js';

/* ---------- helper de composición común ---------- */
const OUTRO = `
vec3 finalize(vec3 col) {
  // grano fino + fundido de entrada
  float grain = (hash21(vUV * uRes * 0.5 + uTime) - 0.5) * 0.05;
  col += grain;
  col *= mix(0.55, 1.0, uEnter);
  return col;
}
`;

const S = (body) => FS_PRELUDE + body + OUTRO;

/* ---------- 00 · PRÓLOGO — El mediodía del desierto ---------- */
const MEDIODIA = S(`
void main() {
  vec2 uv = aspectUV();

  // cielo de mediodía: violeta arriba, arena abajo
  vec3 col = mix(vec3(0.204, 0.133, 0.318), vec3(0.470, 0.320, 0.420), smoothstep(0.5, -0.2, uv.y));

  // el sol enorme: la luz del mediodía no cambia nada por iluminar
  vec2 sunC = vec2(0.0, 0.30);
  float shim = (vnoise(vec2(uv.x * 46.0, uv.y * 46.0 + uTime * 0.9)) - 0.5) * 0.018;
  float d = length(uv - sunC);
  float sun = smoothstep(0.235 + shim, 0.205, d);
  float halo = exp(-d * d * 6.5);
  col += vec3(1.0, 0.96, 0.86) * halo * (0.55 + uAudio.w * 0.7);
  col = mix(col, vec3(1.0, 0.985, 0.93), sun);

  // dunas en capas con ruido desplazado
  float d1 = -0.30 + (fbm(vec2(uv.x * 2.4, 2.0)) - 0.5) * 0.16;
  float d2 = -0.52 + (fbm(vec2(uv.x * 3.4, 6.0)) - 0.5) * 0.13;
  float d3 = -0.72 + (fbm(vec2(uv.x * 4.6, 9.0)) - 0.5) * 0.10;
  col = mix(col, vec3(0.560, 0.380, 0.220), smoothstep(d1, d1 - 0.004, uv.y));
  col = mix(col, vec3(0.400, 0.260, 0.160), smoothstep(d2, d2 - 0.004, uv.y));
  col = mix(col, vec3(0.230, 0.150, 0.110), smoothstep(d3, d3 - 0.004, uv.y));

  // polvo flotando en el calor
  float dust = vnoise(vec2(uv.x * 30.0 + uTime * 0.2, uv.y * 30.0));
  col += vec3(0.9, 0.8, 0.6) * pow(dust, 6.0) * 0.35 * smoothstep(0.2, -0.4, uv.y);

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 01 · I — La fabricación del santo ---------- */
const SANTO = S(`
void main() {
  vec2 uv = aspectUV();
  float r = length(uv);
  float a = atan(uv.y, uv.x);

  vec3 col = vec3(0.030, 0.026, 0.052);

  // mandala dorado: anillos administrados
  float rings = 0.0;
  rings += smoothstep(0.012, 0.0, abs(sin(r * 9.0 - uTime * 0.5) * 0.16) - 0.02);
  for (int i = 1; i <= 3; i++) {
    float fi = float(i);
    float rr = 0.18 * fi + 0.02 * sin(uTime * (0.3 + fi * 0.1) + fi);
    rings += smoothstep(0.008, 0.0, abs(r - rr));
  }
  col += vec3(0.91, 0.72, 0.42) * rings * 0.8;

  // rayos que distribuyen significados
  float rays = pow(max(sin(a * 12.0 + uTime * 0.22), 0.0), 6.0);
  col += vec3(0.85, 0.66, 0.36) * rays * smoothstep(1.15, 0.15, r) * 0.35;

  // el santo imaginario: un resplandor hueco (imagen sin sustancia)
  float halo = exp(-r * r * 9.0);
  float hollow = smoothstep(0.30, 0.10, r) * smoothstep(0.02, 0.14, r);
  col += vec3(1.0, 0.9, 0.7) * (halo * 0.28 + hollow * 0.9) * (0.8 + uAudio.x * 0.5);

  // glifos orbitando: los significados administrados
  float glyph = step(0.985, hash21(vec2(floor(a / 0.35), floor((r + uTime * 0.15) * 14.0))));
  col += vec3(0.98, 0.85, 0.55) * glyph * 0.7;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 02 · II — El hombre convertido en excepción ---------- */
const EXCEPCION = S(`
void main() {
  vec2 uv = aspectUV();

  // retícula de marcos: la misma conducta, marcos distintos
  vec2 g = uv * vec2(5.0, 3.4) + vec2(0.0, uTime * 0.06);
  vec2 cell = floor(g);
  vec2 f = fract(g);
  float border = step(0.055, f.x) * step(f.x, 0.945) * step(0.055, f.y) * step(f.y, 0.945);

  vec3 col = vec3(0.026, 0.024, 0.048);
  col += vec3(0.30, 0.26, 0.45) * (1.0 - border) * 0.85;

  // una celda excepcional: el criterio que cambia según el protagonista
  vec2 special = floor(vec2(uMouse.x * 4.6 + 0.5, uMouse.y * 3.0 + 1.2));
  float isSpecial = step(abs(cell.x - special.x), 0.1) * step(abs(cell.y - special.y), 0.1);
  float inner = step(0.1, f.x) * step(f.x, 0.9) * step(0.1, f.y) * step(f.y, 0.9);
  col = mix(col, vec3(0.62, 0.05, 0.12), isSpecial * inner * (0.55 + 0.35 * sin(uTime * 2.0)));
  col = mix(col, vec3(1.0, 0.2, 0.34), isSpecial * (1.0 - inner));

  // pequeñas sombras: la conducta idéntica en cada marco
  float shade = fbm(cell + floor(uTime * 0.25));
  col += vec3(0.5, 0.42, 0.62) * inner * shade * 0.14;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 03 · III — La economía de la inocencia ---------- */
const MONEDA = S(`
void main() {
  vec2 uv = aspectUV();

  vec3 col = vec3(0.028, 0.024, 0.045);

  // libro mayor: líneas de contabilidad tenues
  float ledger = max(step(0.03, fract(uv.x * 7.0)), step(0.06, fract(uv.y * 9.0)));
  col += vec3(0.16, 0.13, 0.20) * (1.0 - ledger) * 0.5;

  // cadenas de confianza: elipses orbitales
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float rad = 0.22 + fi * 0.24;
    float a = uTime * (0.16 + fi * 0.07) + fi * 1.7;
    vec2 c = vec2(cos(a) * rad * 1.25, sin(a) * rad * 0.55);
    float d = length((uv - c) * vec2(1.0, 1.0));
    // moneda de inocencia
    float coin = smoothstep(0.055, 0.03, d);
    float face = smoothstep(0.038, 0.035, d) * step(0.5, fract((atan(uv.y - c.y, uv.x - c.x)) * 4.0 + uTime * 2.0 + fi));
    col += vec3(0.93, 0.74, 0.40) * coin * (0.75 - fi * 0.13);
    col += vec3(0.5, 0.36, 0.18) * face * 0.5;
    // estela
    col += vec3(0.5, 0.38, 0.2) * exp(-d * d * 24.0) * 0.22;
  }

  // interés compuesto de reputación
  float pulse = exp(-length(uv) * 3.0) * (0.18 + uAudio.x * 0.5);
  col += vec3(0.9, 0.72, 0.42) * pulse;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 04 · IV — El espectáculo del sufrimiento ---------- */
const ESPECTACULO = S(`
void main() {
  vec2 uv = aspectUV();

  // pared de pantallas que consumen una historia
  vec2 g = uv * vec2(6.0, 3.6);
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;

  vec3 col = vec3(0.022, 0.020, 0.040);

  // marco de pantalla
  float frame = step(abs(f.x), 0.42) * step(abs(f.y), 0.38);
  float edge = (step(abs(f.x), 0.45) - step(abs(f.x), 0.42)) + (step(abs(f.y), 0.41) - step(abs(f.y), 0.38));
  col += vec3(0.10, 0.09, 0.15) * clamp(edge, 0.0, 1.0);

  // el ojo rojo: interés por lo que sucede, no por quien lo vive
  float blink = step(0.2, fract(uTime * 0.24 + hash21(cell) * 3.0));
  float pupilX = (uMouse.x * 0.5 - 0.25) * 0.14;
  float pupilY = (uMouse.y * 0.5 - 0.25) * 0.14;
  float eye = length((f - vec2(pupilX, pupilY)) * vec2(1.0, 1.8)) * blink;
  float iris = smoothstep(0.16, 0.05, eye);
  float pupil = smoothstep(0.07, 0.02, eye);
  float awake = step(0.45, hash21(cell * 1.7 + floor(uTime * 0.1)));
  col += vec3(0.55, 0.06, 0.10) * iris * awake * frame;
  col += vec3(1.0, 0.25, 0.32) * pupil * awake * frame;
  col += vec3(0.9, 0.2, 0.28) * frame * awake * (0.06 + uAudio.w * 0.10);

  //.static de consumición
  float staticNoise = vnoise(f * 30.0 + uTime * 3.0 + hash21(cell) * 10.0);
  col += vec3(0.7) * pow(staticNoise, 8.0) * awake * frame * 0.4;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 05 · V — Cuando la evidencia deja de ser suficiente ---------- */
const EVIDENCIA = S(`
void main() {
  vec2 uv = aspectUV();
  vec3 col = vec3(0.016, 0.018, 0.034);

  // columnas de hechos que caen… y se bifurcan sin converger
  vec2 g = uv * vec2(14.0, 8.0);
  vec2 cell = floor(g);
  float speed = 0.35 + hash21(cell) * 0.9;
  float yy = fract(g.y * 0.25 - uTime * speed * 0.25 + hash21(cell) * 7.0);

  // el hecho cae y en la mitad se divide: la interpretación nunca llega
  float branch = step(0.5, hash21(cell + floor(yy * 3.0)));
  float stream = step(0.62, hash21(vec2(cell.x, floor(yy * 12.0))));
  float split = smoothstep(0.5, 0.48, abs(yy - 0.5)) * branch;
  col += vec3(0.45, 0.85, 0.95) * stream * (0.25 + 0.75 * (1.0 - yy)) * 0.8;
  col += vec3(0.9, 0.35, 0.45) * split * stream * 0.5;

  // ecuación imposible: la lucidez exige dos verdades a la vez
  float eq = smoothstep(0.004, 0.0, abs(sin(uv.x * 6.0 + uTime * 0.3) - uv.y * 1.4));
  col += vec3(0.6, 0.9, 1.0) * eq * 0.22;

  // flash de contradicción demostrada (no produce rectificación)
  float flash = pow(max(0.0, sin(uTime * 0.5) - 0.985) * 66.6, 2.0);
  col += vec3(0.8, 0.92, 1.0) * flash * 0.3 * (1.0 - length(uv));

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 06 · VI — La estrella sin remordimiento ---------- */
const ESTRELLA = S(`
void main() {
  vec2 uv = aspectUV();
  float r = length(uv - vec2(0.06, 0.05));

  vec3 col = vec3(0.014, 0.012, 0.030);

  // polvo estelar de fondo
  float stars = pow(hash21(vUV * uRes / 3.0), 55.0);
  col += vec3(0.8, 0.85, 1.0) * stars * 0.9;

  // la estrella traidora: superficie turbulenta, corona sin remordimiento
  float surf = fbm(uv * 7.0 + vec2(uTime * 0.08, -uTime * 0.06));
  float core = smoothstep(0.28, 0.10, r + surf * 0.05);
  vec3 hot = mix(vec3(1.0, 0.85, 0.6), vec3(1.0, 0.35, 0.25), surf);
  col = mix(col, hot, core);

  // corona pulsante: envejece tranquila, celebrada
  float corona = exp(-r * 3.4) * (0.5 + 0.3 * sin(uTime * 0.7) + uAudio.x * 0.9);
  col += vec3(1.0, 0.5, 0.3) * corona * 0.8;

  // anillos de nova: la justicia poética nunca llega
  float ringT = fract(uTime * 0.14);
  float ring = smoothstep(0.03, 0.0, abs(r - ringT * 1.35)) * smoothstep(1.35, 1.1, ringT * 1.35);
  col += vec3(1.0, 0.3, 0.35) * ring * 0.7;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 07 · VII — La tentación del espejo ---------- */
const ESPEJO = S(`
void main() {
  vec2 uv = aspectUV();
  float r = length(uv);

  // caleidoscopio: 6 reflejos de la propia inteligencia
  float a = atan(uv.y, uv.x);
  float seg = 6.2831 / 6.0;
  float ma = mod(a, seg) - seg * 0.5;
  vec2 muv = vec2(cos(ma), sin(ma)) * r;

  float n = fbm(muv * 3.4 + vec2(uTime * 0.14, 0.0));
  float n2 = fbm(muv * 6.0 - vec2(uTime * 0.1, uTime * 0.05));

  vec3 silver = vec3(0.62, 0.64, 0.74);
  vec3 violet = vec3(0.45, 0.33, 0.78);
  vec3 col = mix(violet * 0.35, silver, smoothstep(0.3, 0.75, n));

  // líneas de espejo: vigilancia permanente convertida en habitación
  float lines = smoothstep(0.02, 0.0, abs(sin(muv.y * 14.0 + n * 6.0)));
  col += silver * lines * 0.35;

  // la esfera central: el yo observándose
  float sphere = smoothstep(0.30, 0.285, r);
  float rim = smoothstep(0.34, 0.30, r) - sphere;
  col = mix(col, vec3(0.08, 0.08, 0.13), sphere * 0.85);
  col += vec3(0.95, 0.9, 1.0) * rim * (0.9 + uAudio.w * 0.5);

  // la salida: la libertad no exige conocimiento absoluto
  float door = smoothstep(0.03, 0.0, abs(uv.x + 0.62)) * step(abs(uv.y), 0.16);
  col += vec3(1.0, 0.92, 0.75) * door * (0.6 + 0.4 * sin(uTime * 1.4));

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 08 · VIII — La última propiedad ---------- */
const ULTIMA = S(`
void main() {
  vec2 uv = aspectUV();

  // amanecer lento: el tiempo se recupera
  vec3 col = mix(vec3(0.06, 0.05, 0.11), vec3(0.35, 0.22, 0.30), smoothstep(-0.5, 0.4, uv.y));

  // el reloj de arena: la última propiedad no es la reputación, es el tiempo
  vec2 p = uv * vec2(1.0, 1.0);
  // dos triángulos (SDF triángulo via abs simetría)
  float cx = abs(p.x);
  float top = max((p.y - 0.42) * 1.2, cx - (0.42 - p.y) * 0.85);
  float bot = max((-p.y - 0.42) * 1.2, cx - (0.42 + p.y) * 0.85);
  float glass = smoothstep(0.012, 0.0, min(abs(top), abs(bot)));
  col += vec3(0.75, 0.72, 0.85) * glass * 0.7;

  // arena cayendo: canciones que escribir, mundos que imaginar
  float flow = step(0.94, hash21(vec2(floor(p.x * 40.0), floor((p.y + uTime * 0.5) * 40.0))));
  col += vec3(0.95, 0.8, 0.5) * flow * smoothstep(0.012, 0.0, abs(p.x)) * step(-0.44, p.y) * step(p.y, 0.44) * 0.9;

  // montículos de arena acumulada: lo vivido
  float pile = smoothstep(0.42 + sin(uTime * 0.3) * 0.02, 0.40, -p.y) * step(cx, (0.42 + p.y) * 0.85);
  col = mix(col, vec3(0.9, 0.76, 0.5), pile * 0.85);

  // resplandor de amanecer tras el cristal
  float dawn = exp(-length(p - vec2(0.0, 0.75)) * 5.0);
  col += vec3(1.0, 0.8, 0.55) * dawn * (0.35 + uAudio.w * 0.4);

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 09 · Estudio Alien (portal audio-reactivo) ---------- */
const ESTUDIO = S(`
void main() {
  vec2 uv = aspectUV();
  float r = length(uv);
  float a = atan(uv.y, uv.x);

  vec3 col = vec3(0.020, 0.030, 0.028);

  // anillos de portal que respiran con la música
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float rr = 0.16 + fi * 0.17 + uAudio.x * 0.05 * sin(uTime + fi);
    float w = 0.012 + 0.004 * sin(uTime * 1.8 + fi * 2.0);
    float ring = smoothstep(w, 0.0, abs(r - rr));
    vec3 c = mix(vec3(0.486, 0.949, 0.769), vec3(0.643, 0.533, 0.969), fi / 4.0);
    col += c * ring * (0.55 + 0.45 * sin(uTime * 0.9 + fi));
  }

  // onda circular de audio: la voz del enjambre
  float wave = sin(a * 10.0 + uTime * 2.2) * (0.02 + uAudio.y * 0.14);
  float wv = smoothstep(0.01, 0.0, abs(r - 0.62 - wave));
  col += vec3(0.9, 0.98, 0.9) * wv * 0.8;

  // esporas alien flotando
  float spores = pow(vnoise(uv * 6.0 + uTime * 0.18), 5.0);
  col += vec3(0.486, 0.949, 0.769) * spores * 0.5;

  // núcleo del portal
  col += vec3(0.7, 1.0, 0.85) * exp(-r * r * 14.0) * (0.4 + uAudio.w * 0.8);

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 10 · EPÍLOGO — Después del juicio ---------- */
const EPILOGO = S(`
void main() {
  vec2 uv = aspectUV();

  // calma: un sol que sale sin pedir canonización
  vec3 col = mix(vec3(0.10, 0.09, 0.16), vec3(0.42, 0.30, 0.34), smoothstep(0.4, -0.3, uv.y));

  vec2 sunC = vec2(0.0, -0.16 + sin(uTime * 0.05) * 0.02);
  float d = length(uv - sunC);
  float sun = smoothstep(0.115, 0.105, d);
  float glow = exp(-d * d * 10.0);
  col += vec3(1.0, 0.85, 0.62) * glow * 0.5;
  col = mix(col, vec3(1.0, 0.93, 0.8), sun);

  // horizonte quieto
  float horizon = -0.30 + (fbm(vec2(uv.x * 1.8, 4.0)) - 0.5) * 0.05;
  col = mix(col, vec3(0.13, 0.10, 0.12), smoothstep(horizon, horizon - 0.004, uv.y));

  // polvo de luz: la integridad sin garantía de correspondencia
  float dust = vnoise(vec2(uv.x * 24.0 - uTime * 0.1, uv.y * 24.0));
  col += vec3(1.0, 0.9, 0.7) * pow(dust, 7.0) * 0.4;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- 11 · ZION — Protocolo Omega · planeta bioeléctrico 432 Hz ---------- */
const ZION = S(`
void main() {
  vec2 uv = aspectUV();
  float r = length(uv - vec2(0.06, -0.05));

  // espacio profundo con la estrella roja de Judas al fondo
  vec3 col = vec3(0.012, 0.018, 0.020);
  float stars = pow(hash21(vUV * uRes / 3.2), 55.0);
  col += vec3(0.8, 0.85, 1.0) * stars * 0.7;
  vec2 sunC = vec2(-0.55, 0.42);
  float sd = length(uv - sunC);
  col += vec3(1.0, 0.4, 0.3) * exp(-sd * sd * 16.0) * 0.9;
  col += vec3(1.0, 0.9, 0.8) * smoothstep(0.05, 0.045, sd);

  // planeta bioeléctrico: esfera con venas vivas pulsando a 432/528
  vec2 pr = (uv - vec2(0.06, -0.05)) / 0.34;
  float r2 = dot(pr, pr);
  float inside = smoothstep(1.0, 0.985, r2);
  if (inside > 0.0) {
    float nz = sqrt(max(1.0 - r2, 0.0));
    vec3 n = vec3(pr, nz);
    vec3 L = normalize(vec3(-0.6, 0.55, 0.58));
    float diff = max(dot(n, L), 0.0);

    vec2 sp = pr * 4.2 + 17.0;
    float land = fbm(sp + vec2(uTime * 0.02, 0.0));
    float veins = pow(vnoise(sp * 2.6 - uTime * 0.08), 4.0);
    float beat = 0.5 + 0.5 * sin(uTime * 6.8); // ~65 latidos/min del cánon ×2
    vec3 ocean = vec3(0.02, 0.09, 0.10);
    vec3 bio = vec3(0.08, 0.5, 0.38);
    vec3 surf = mix(ocean, bio, smoothstep(0.42, 0.66, land));
    surf += vec3(0.45, 1.0, 0.75) * veins * beat * (0.5 + uAudio.x * 0.9);

    float fres = pow(1.0 - nz, 3.2);
    vec3 lit = surf * (0.14 + diff * 0.9);
    lit += vec3(1.0, 0.5, 0.42) * fres * diff;        // limbo cálido del sol rojo
    lit += vec3(0.4, 1.0, 0.8) * fres * 0.4;          // atmósfera bioeléctrica
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    lit += vec3(1.0) * pow(max(dot(n, H), 0.0), 70.0) * 0.55; // specular glass

    // anillo omega orbital
    float ringAng = uTime * 0.5;
    vec2 rp = vec2(cos(ringAng), sin(ringAng) * 0.28) * 0.62;
    float ring = smoothstep(0.02, 0.004, abs(length(pr - rp) - 0.06));
    lit += vec3(0.7, 1.0, 0.85) * ring * 0.8 * step(r2, 1.0);

    col = mix(col, lit, inside);
    col += vec3(0.30, 0.9, 0.65) * exp(-abs(r2 - 1.0) * 24.0) * (0.35 + diff * 0.5 + uAudio.w * 0.4);
  }

  // onda omega: 432 Hz dibujada como anillos concéntricos que emanan
  float omega = fract(uTime * 0.09);
  float oring = smoothstep(0.02, 0.0, abs(r - omega * 1.2)) * smoothstep(1.2, 0.4, omega * 1.2);
  col += vec3(0.4, 0.95, 0.7) * oring * 0.5;

  gl_FragColor = vec4(finalize(col), 1.0);
}
`);

/* ---------- registro ---------- */
const SHADERS = {
  mediodia: MEDIODIA,
  santo: SANTO,
  excepcion: EXCEPCION,
  moneda: MONEDA,
  espectaculo: ESPECTACULO,
  evidencia: EVIDENCIA,
  estrella: ESTRELLA,
  espejo: ESPEJO,
  ultima: ULTIMA,
  estudio: ESTUDIO,
  epilogo: EPILOGO,
  zion: ZION,
};

export class Vignettes {
  constructor(core, quad) {
    this.core = core;
    this.quad = quad;
    this.programs = new Map();
  }

  init() {
    let ok = 0;
    for (const [key, src] of Object.entries(SHADERS)) {
      const p = this.core.program(`vignette:${key}`, QUAD_VS, src);
      if (p) {
        this.programs.set(key, p);
        ok++;
      } else {
        console.warn(`[galactica] viñeta sin compilar: ${key}`);
      }
    }
    return ok > 0;
  }

  has(key) {
    return this.programs.has(key);
  }

  draw(key, env) {
    const p = this.programs.get(key);
    if (!p) return false;
    this.quad.draw(p, (prog) => setCommonUniforms(this.core.gl, prog, env));
    return true;
  }

  dispose() {
    this.programs.clear();
  }
}

export { SHADERS };
