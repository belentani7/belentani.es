/**
 * BELENTANI · GALÁCTICA — world/intro.js
 * Inmersión cinematográfica de arranque: un puntito rojo en la negrura
 * → la estrella sin remordimiento → el planeta bioeléctrico ZION (432 Hz)
 * → la galaxia completa → warp al mapa. Un solo shader de pantalla
 * completa con fase uniforme; navegables con SALTAR.
 */

import { FS_PRELUDE, QUAD_VS, setCommonUniforms } from '../engine/quad.js';

const FRAG = FS_PRELUDE + `
uniform float uPhase;   // 0 puntito · 1 estrella · 2 planeta · 3 galaxia

void main() {
  vec2 uv = aspectUV();
  vec3 col = vec3(0.0);

  // ---------- FASE 0 · EL PUNTITO ROJO ----------
  {
    float d = length(uv);
    float pulse = 0.5 + 0.5 * sin(uTime * 2.4);
    float dot = smoothstep(0.006 + uAudio.w * 0.004, 0.0015, d + pulse * 0.0015);
    float milky = exp(-d * d * 260.0);
    col += vec3(1.0, 0.22, 0.30) * dot;
    col += vec3(1.0, 0.55, 0.62) * milky * (0.30 + pulse * 0.22);
    // primer parpadeo de estrellas cuando la fase avanza
    float wake = smoothstep(0.0, 0.6, uEnter);
    float stars = pow(hash21(vUV * uRes / 4.2), 90.0) * wake;
    col += vec3(0.8, 0.82, 0.95) * stars;
  }

  // ---------- FASE 1 · LA ESTRELLA SIN REMORDIMIENTO ----------
  if (uPhase > 0.5 && uPhase < 2.5) {
    float grow = smoothstep(0.0, 0.55, uEnter);      // el punto crece
    float recede = smoothstep(0.75, 1.0, uEnter);    // se aleja arriba-izquierda
    vec2 c = mix(vec2(0.0), vec2(-0.42, 0.34), recede);
    float zoom = mix(0.05, 0.16, grow) * (1.0 - recede * 0.75);
    float d = length(uv - c);
    float surf = fbm((uv - c) * 9.0 + vec2(uTime * 0.1, -uTime * 0.07));
    float core = smoothstep(zoom + surf * 0.008, zoom * 0.5, d);
    float corona = exp(-d * d * (26.0 - grow * 10.0));
    vec3 hot = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.30, 0.22), surf);
    col += hot * core;
    col += vec3(1.0, 0.45, 0.35) * corona * (0.5 + uAudio.x * 0.5);
    float ringT = fract(uTime * 0.2);
    col += vec3(1.0, 0.3, 0.36) * smoothstep(0.02, 0.0, abs(d - ringT * 0.9)) * smoothstep(0.9, 0.4, ringT) * 0.4;
  }

  // ---------- FASE 2 · EL PLANETA BIOELÉCTRICO (ZION · 432 Hz) ----------
  if (uPhase > 1.5 && uPhase < 3.5) {
    float app = smoothstep(0.05, 0.85, uEnter);
    vec2 c = vec2(0.10, -0.14);
    // esfera en 2D: proyección ortográfica con normal para iluminación
    vec2 pr = (uv - c) / mix(0.42, 0.30, app);
    float r2 = dot(pr, pr);
    float inside = smoothstep(1.0, 0.985, r2);
    if (inside > 0.0) {
      float nz = sqrt(max(1.0 - r2, 0.0));
      vec3 n = vec3(pr, nz);
      // luz desde la estrella (arriba-izquierda, fase 1)
      vec3 L = normalize(vec3(-0.5, 0.62, 0.6));
      float diff = max(dot(n, L), 0.0);
      // superficie bioeléctrica: continentes de ruido + venas
      vec2 sp = pr * 3.4 + 31.0;
      float land = fbm(sp + vec2(uTime * 0.012, 0.0));
      float veins = pow(vnoise(sp * 3.1 + uTime * 0.14), 5.0);
      vec3 ocean = vec3(0.03, 0.10, 0.11);
      vec3 bio = vec3(0.10, 0.55, 0.42);
      vec3 surf = mix(ocean, bio, smoothstep(0.45, 0.68, land));
      surf += vec3(0.45, 1.0, 0.75) * veins * (0.5 + 0.5 * sin(uTime * 7.3 + land * 40.0)) * (0.28 + uAudio.x * 0.7);
      float fres = pow(1.0 - nz, 3.0);
      vec3 lit = surf * (0.16 + diff * 0.95);
      lit += vec3(1.0, 0.5, 0.42) * fres * diff * 0.85;           // rim cálido del sol rojo
      lit += vec3(0.4, 1.0, 0.8) * fres * 0.35;                    // atmósfera propia
      // arco eléctrico ocasional en el limbo
      float arcT = fract(uTime * 0.16);
      float arc = smoothstep(0.012, 0.0, abs(length(pr * 1.02) - (1.0 + arcT * 0.12))) * step(0.82, arcT);
      lit += vec3(0.7, 1.0, 0.9) * arc * 1.4 * step(r2, 1.1);
      // specular glass
      vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
      float spec = pow(max(dot(n, H), 0.0), 60.0);
      lit += vec3(1.0) * spec * 0.5;
      col = mix(col, lit, inside * app);
      // halo atmosférico exterior
      col += vec3(0.30, 0.85, 0.65) * exp(-abs(r2 - 1.0) * 22.0) * app * (0.4 + diff * 0.4);
    }
  }

  // ---------- FASE 3 · LA GALAXIA ----------
  if (uPhase > 2.5) {
    float zoom = mix(1.0, 3.2, smoothstep(0.0, 1.0, uEnter));
    vec2 guv = (uv - vec2(0.0, -0.05)) * zoom;
    float r = length(guv);
    float a = atan(guv.y, guv.x);
    // brazos espirales por ruido polar
    float arms = fbm(vec2(a * 1.9 + r * 1.4, r * 2.4 - uTime * 0.05));
    float disk = exp(-r * 1.9);
    vec3 violet = vec3(0.42, 0.30, 0.72);
    vec3 gold = vec3(0.95, 0.76, 0.48);
    vec3 red = vec3(0.85, 0.20, 0.30);
    col = mix(col, vec3(0.012, 0.010, 0.028), smoothstep(0.2, 0.9, uEnter));
    col += violet * arms * disk * 0.9;
    col += gold * exp(-r * 4.2) * 0.8;
    col += red * pow(max(arms - 0.6, 0.0), 2.0) * disk * 0.8;
    float dust = pow(hash21(vUV * uRes / 3.6), 70.0) * smoothstep(0.15, 0.7, uEnter);
    col += vec3(0.85, 0.88, 1.0) * dust;
  }

  // fundido global de entrada y viñeta de lente de nave
  float lens = 1.0 - smoothstep(0.72, 1.35, length(uv));
  col *= lens;
  col *= mix(0.0, 1.0, smoothstep(0.0, 0.05, uEnter + 0.04));

  gl_FragColor = vec4(col, 1.0);
}
`;

const PHASES = [
  { key: 'dot', dur: 2.4, caption: 'UN PUNTITO ROJO' },
  { key: 'star', dur: 4.6, caption: 'LA ESTRELLA SIN REMORDIMIENTO' },
  { key: 'zion', dur: 4.6, caption: 'EL PLANETA BIOELÉCTRICO · ZION · 432 Hz' },
  { key: 'galaxy', dur: 4.2, caption: 'UNA GALAXIA QUE SE RECORRE' },
];

export class Intro {
  constructor(core, quad, { reduced, onFinish, audioLevels }) {
    this.core = core;
    this.quad = quad;
    this.reduced = reduced;
    this.onFinish = onFinish;
    this.getLevels = audioLevels || (() => [0, 0, 0, 0]);
    this.program = null;
    this.active = false;
    this.t = 0;
    this.phase = 0;
    this.durations = PHASES.map((p) => (reduced ? p.dur * 0.45 : p.dur));
    this._buildOverlay();
  }

  _buildOverlay() {
    const el = document.createElement('div');
    el.className = 'galactica-intro';
    el.innerHTML = `
      <div class="galactica-intro__caption" data-caption></div>
      <div class="galactica-intro__wordmark belentani-milky" data-wordmark>BELENTANI</div>
      <button class="galactica-btn galactica-btn--ghost galactica-intro__skip" data-skip>SALTAR ⏭</button>
    `;
    document.body.appendChild(el);
    this.el = el;
    this.caption = el.querySelector('[data-caption]');
    this.wordmark = el.querySelector('[data-wordmark]');
    el.querySelector('[data-skip]').addEventListener('click', () => this.finish());
    el.addEventListener('click', (e) => {
      if (e.target === el) this.finish();
    });
  }

  init() {
    this.program = this.reduced ? null : this.core.program('intro', QUAD_VS, FRAG);
    return true;
  }

  start() {
    this.active = true;
    this.t = 0;
    this.phase = 0;
    this.el.dataset.open = 'true';
    this._setCaption();
  }

  _setCaption() {
    const p = PHASES[this.phase];
    if (this.caption) {
      this.caption.textContent = p.caption;
      this.caption.classList.remove('is-on');
      requestAnimationFrame(() => requestAnimationFrame(() => this.caption.classList.add('is-on')));
    }
    if (this.wordmark) {
      this.wordmark.dataset.on = this.phase >= 3 ? 'true' : 'false';
    }
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const dur = this.durations[this.phase];
    if (this.t >= dur) {
      this.t = 0;
      this.phase++;
      if (this.phase >= PHASES.length) {
        this.finish();
        return;
      }
      this._setCaption();
    }
  }

  /** Progreso 0..1 dentro de la fase actual (uniform uEnter). */
  phaseProgress() {
    return Math.min(1, this.t / this.durations[this.phase]);
  }

  draw(env) {
    if (!this.active) return;
    if (this.reduced || !this.program) return;
    const envIntro = { ...env, enter: this.phaseProgress() };
    const gl = this.core.gl;
    this.quad.draw(this.program, (p) => {
      setCommonUniforms(gl, p, envIntro);
      if (p.u.uPhase) gl.uniform1f(p.u.uPhase, this.phase);
    });
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.el.dataset.closing = 'true';
    setTimeout(() => this.el.remove(), 700);
    this.onFinish && this.onFinish();
  }

  dispose() {
    this.active = false;
    if (this.el && this.el.parentNode) this.el.remove();
    this.program = null;
  }
}
