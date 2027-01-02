/**
 * BELENTANI · GALÁCTICA — game/gates.js
 * Mini-juego de vuelo «ÓRBITA DE LA INOCENCIA»: pilotas la nave a través
 * de anillos de contención entre sectores. Calidad arcade en un solo
 * buffer de puntos: 40 puntos por anillo, reconstrucción CPU mínima.
 * Puntuación con combo, velocidad progresiva y récord en localStorage.
 */

import { mulberry32, TAU, clamp } from '../mathx.js';
import * as inst from '../audio/instruments.js';

const GATE_VS = `
attribute vec3 aPos;
attribute vec2 aMeta;   // x: ángulo en el anillo · y: estado (0 vivo, 1 pasado, 2 fallado)
uniform mat4 uVP;
uniform float uTime;
uniform float uSize;
varying vec3 vColor;
varying float vGlow;
void main() {
  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;
  float dist = max(-clip.z, 0.001);
  vec3 ok = vec3(0.486, 0.949, 0.769);       // alien teal
  vec3 passed = vec3(1.0, 0.85, 0.45);       // oro
  vec3 failed = vec3(1.0, 0.25, 0.33);       // rojo Judas
  vec3 c = aMeta.y < 0.5 ? ok : (aMeta.y < 1.5 ? passed : failed);
  float pulse = 1.0 + 0.15 * sin(uTime * 3.0 + aMeta.x * 4.0);
  gl_PointSize = clamp(uSize * (70.0 / dist) * pulse, 1.0, 10.0);
  vColor = c;
  vGlow = aMeta.y < 0.5 ? 0.9 : 1.0;
}
`;

const GATE_FS = `
precision mediump float;
varying vec3 vColor;
varying float vGlow;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;
  float alpha = smoothstep(0.25, 0.02, r2);
  gl_FragColor = vec4(vColor * vGlow, alpha);
}
`;

const POINTS_PER_RING = 40;
const RING_GAP = 26;
const TOTAL_GATES = 30;
const RING_RADIUS = 3.4;
const HIT_RADIUS = RING_RADIUS * 0.86;

export class GateGame {
  /**
   * @param {import('../engine/gl-core.js').GLCore} core
   * @param {import('../audio/audio-engine.js').AudioEngine} engine
   * @param {{onHud: Function, onEnd: Function}} hooks
   */
  constructor(core, engine, hooks = {}) {
    this.core = core;
    this.engine = engine;
    this.hooks = hooks;
    this.program = core.program('gates', GATE_VS, GATE_FS);
    this.active = false;
    this.rings = [];
    this.vbo = null;
    this.cpu = new Float32Array(TOTAL_GATES * POINTS_PER_RING * 3);
    this.meta = new Float32Array(TOTAL_GATES * POINTS_PER_RING * 2);
    this.pos = { x: 0, y: 0, z: 0 };
    this.speed = 16;
    this.score = 0;
    this.combo = 1;
    this.passed = 0;
    this.finished = false;
    this._best = Number(localStorage.getItem('belentani.galactica.gates.best') || 0);
  }

  start(seed = Date.now() & 0xffff) {
    const rand = mulberry32(seed >>> 0);
    this.rings = [];
    let phaseA = rand() * TAU;
    let phaseB = rand() * TAU;
    for (let i = 0; i < TOTAL_GATES; i++) {
      const z = (i + 1) * RING_GAP;
      const amp = 2.2 + i * 0.08;
      const x = Math.sin(phaseA + z * 0.014 + i * 0.4) * amp;
      const y = Math.cos(phaseB + z * 0.011 + i * 0.3) * amp * 0.7;
      this.rings.push({ x, y, z, state: 0 });
    }
    this.pos = { x: this.rings[0].x, y: this.rings[0].y, z: 0 };
    this.speed = 16;
    this.score = 0;
    this.combo = 1;
    this.passed = 0;
    this.finished = false;
    this.active = true;
    this._pushState();
    this._hud();
    return this;
  }

  /** Input del piloto: objetivo lateral en unidades de mundo. */
  steer(nx, ny, dt) {
    if (!this.active || this.finished) return;
    const tx = clamp(nx * 6.5, -6.5, 6.5);
    const ty = clamp(ny * 4.2, -4.2, 4.2);
    const k = Math.min(1, dt * 6.5);
    this.pos.x += (tx - this.pos.x) * k;
    this.pos.y += (ty - this.pos.y) * k;
  }

  update(dt, time) {
    if (!this.active || this.finished) return;
    const prevZ = this.pos.z;
    this.speed = Math.min(38, this.speed + dt * 1.6);
    this.pos.z += this.speed * dt;

    // cruces de plano de anillo
    for (const ring of this.rings) {
      if (ring.state !== 0 || ring.z <= prevZ || ring.z > this.pos.z) continue;
      const dx = this.pos.x - ring.x;
      const dy = this.pos.y - ring.y;
      const radial = Math.hypot(dx, dy);
      if (radial <= HIT_RADIUS) {
        ring.state = 1;
        this.passed++;
        this.score += 100 * this.combo;
        this.combo = Math.min(9, this.combo + 1);
        this._fxPass();
      } else if (radial < RING_RADIUS + 1.6) {
        ring.state = 2;
        this.combo = 1;
        this._fxMiss();
      }
    }
    if (this.passed >= TOTAL_GATES) this._end();

    this._pushState();
    this._hud(time);
  }

  _pushState() {
    let o = 0;
    let m = 0;
    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      const relZ = ring.z - this.pos.z;
      const visible = relZ > -8 && relZ < 220;
      const scale = ring.state === 2 ? 1.12 : 1.0;
      for (let p = 0; p < POINTS_PER_RING; p++) {
        const ang = (p / POINTS_PER_RING) * TAU;
        this.cpu[o++] = ring.x + Math.cos(ang) * RING_RADIUS * scale * (visible ? 1 : 0);
        this.cpu[o++] = ring.y + Math.sin(ang) * RING_RADIUS * scale * (visible ? 1 : 0);
        this.cpu[o++] = ring.z;
        this.meta[m++] = ang;
        this.meta[m++] = ring.state;
      }
    }
    const gl = this.core.gl;
    if (!this.vbo) {
      this.vboPos = gl.createBuffer();
      this.vboMeta = gl.createBuffer();
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, this.cpu, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboMeta);
    gl.bufferData(gl.ARRAY_BUFFER, this.meta, gl.DYNAMIC_DRAW);
  }

  draw(env, vp) {
    if (!this.active || !this.program) return;
    const gl = this.core.gl;
    const p = this.program;
    gl.useProgram(p.handle);
    gl.uniformMatrix4fv(p.u.uVP, false, vp);
    gl.uniform1f(p.u.uTime, env.time);
    gl.uniform1f(p.u.uSize, 2.1);
    this._attrib(p, 'aPos', this.vboPos, 3);
    this._attrib(p, 'aMeta', this.vboMeta, 2);
    gl.drawArrays(gl.POINTS, 0, this.rings.length * POINTS_PER_RING);
  }

  /** Matriz de vista del modo juego (cámara en la nave). */
  viewMatrix(out) {
    const z = this.pos.z;
    // mirando hacia -Z? no: avanzamos en +Z; construimos vista invertida
    const eye = [this.pos.x * 0.82, this.pos.y * 0.82, z - 5.5];
    const center = [this.pos.x, this.pos.y, z + 12];
    const up = [0, 1, 0];
    return lookAtLocal(out, eye, center, up);
  }

  _fxPass() {
    const b = this.engine.buses;
    if (!b || !this.engine.ctx) return;
    const t = this.engine.ctx.currentTime;
    const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19];
    const midi = 61 + scale[Math.min(scale.length - 1, this.combo - 1)];
    const hz = 440 * Math.pow(2, (midi - 69) / 12);
    inst.pluck(b, t, 0.4, hz, { vel: 0.5 });
    inst.pluck(b, t + 0.06, 0.3, hz * 1.5, { vel: 0.3 });
  }

  _fxMiss() {
    const b = this.engine.buses;
    if (!b || !this.engine.ctx) return;
    const t = this.engine.ctx.currentTime;
    inst.bass(b, t, 0.5, 46.25, { vel: 1.0, drive: 4 });
  }

  _end() {
    this.finished = true;
    this.active = false;
    const isRecord = this.score > this._best;
    if (isRecord) {
      this._best = this.score;
      try {
        localStorage.setItem('belentani.galactica.gates.best', String(this._best));
      } catch {
        /* noop */
      }
    }
    this.hooks.onEnd && this.hooks.onEnd({ score: this.score, passed: this.passed, total: TOTAL_GATES, best: this._best, isRecord });
  }

  _hud() {
    this.hooks.onHud &&
      this.hooks.onHud({
        score: this.score,
        combo: this.combo,
        passed: this.passed,
        total: TOTAL_GATES,
        speed: this.speed,
        best: this._best,
      });
  }

  dispose() {
    const gl = this.core.gl;
    if (this.vboPos) gl.deleteBuffer(this.vboPos);
    if (this.vboMeta) gl.deleteBuffer(this.vboMeta);
    this.vboPos = this.vboMeta = null;
    this.rings = [];
    this.active = false;
  }
}

/** lookAt local (evita importar de camera.js y mantiene el juego autocontenido). */
function lookAtLocal(out, eye, center, up) {
  let zx = eye[0] - center[0];
  let zy = eye[1] - center[1];
  let zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

export { RING_RADIUS, TOTAL_GATES };
