/**
 * BELENTANI · GALÁCTICA — world/warp.js
 * Salto hiperespacial entre sectores: estelas radiales en una única
 * pasada de pantalla completa. Con prefers-reduced-motion se usa
 * fundido simple en lugar de estelas.
 */

import { FS_PRELUDE, QUAD_VS, setCommonUniforms } from '../engine/quad.js';

const FRAG = FS_PRELUDE + `
void main() {
  vec2 uv = aspectUV();
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // estelas: líneas radiales con ruido por ángulo que corren hacia afuera
  float streaks = 0.0;
  float acc = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    float f = 6.0 * float(i + 1);
    float band = vnoise(vec2(ang * f, r * 1.4 - uTime * (2.2 + float(i) * 1.6)));
    streaks += amp * pow(band, 3.0);
    acc += amp;
    amp *= 0.62;
  }
  streaks /= acc;

  float radial = smoothstep(0.08, 0.85, r);
  float speedLines = streaks * radial * (1.2 + uEnter * 1.4);

  vec3 blue = vec3(0.42, 0.62, 1.0);
  vec3 red = vec3(1.0, 0.28, 0.42);
  vec3 violet = vec3(0.64, 0.53, 0.97);
  vec3 col = vec3(0.012, 0.010, 0.028);
  col += blue * speedLines * 0.85;
  col += red * pow(speedLines, 2.0) * 0.9;
  col += violet * pow(max(streaks - 0.5, 0.0), 2.0) * radial * 1.6;

  // flash central al consumar el salto
  float flash = smoothstep(0.5, 0.0, r) * pow(max(uEnter - 0.7, 0.0) / 0.3, 2.0);
  col += vec3(1.0, 0.92, 0.85) * flash * 1.4;

  gl_FragColor = vec4(col, 1.0);
}
`;

export class Warp {
  constructor(core, quad, reduced) {
    this.core = core;
    this.quad = quad;
    this.reduced = reduced;
    this.program = null;
    /** fase: 'in' → 'out' → null; progress 0..1 */
    this.phase = null;
    this.progress = 0;
    this.durationIn = reduced ? 0.4 : 1.05;
    this.durationOut = reduced ? 0.35 : 0.85;
  }

  init() {
    if (this.reduced) return true; // no necesita programa: solo fundido
    this.program = this.core.program('warp', QUAD_VS, FRAG);
    return !!this.program;
  }

  /** Comienza un salto. onMidpoint dispara el cambio de sector. */
  start(onMidpoint, onDone) {
    this.phase = 'in';
    this.progress = 0;
    this._mid = false;
    this._onMid = onMidpoint;
    this._onDone = onDone;
  }

  update(dt) {
    if (!this.phase) return;
    const dur = this.phase === 'in' ? this.durationIn : this.durationOut;
    this.progress += dt / dur;
    if (this.phase === 'in' && this.progress >= 1) {
      this.progress = 0;
      this.phase = 'out';
      this._mid = true;
      this._onMid && this._onMid();
    } else if (this.phase === 'out' && this.progress >= 1) {
      this.phase = null;
      this.progress = 0;
      this._onDone && this._onDone();
    }
  }

  /** Valor de opacidad para el fondo negro del salto. */
  overlayAlpha() {
    if (!this.phase) return 0;
    if (this.reduced) return this.phase === 'in' ? Math.min(this.progress, 1) : 1 - Math.min(this.progress, 1);
    return this.phase === 'in' ? Math.min(this.progress, 1) : 1 - Math.min(this.progress, 1);
  }

  draw(env) {
    if (!this.phase || this.reduced) return;
    const envWarp = { ...env, enter: this.phase === 'in' ? this.progress : 1 - this.progress };
    this.quad.draw(this.program, (p) => setCommonUniforms(this.core.gl, p, envWarp));
  }

  get busy() {
    return !!this.phase;
  }

  dispose() {
    this.program = null;
    this.phase = null;
  }
}
