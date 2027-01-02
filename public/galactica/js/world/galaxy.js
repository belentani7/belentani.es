/**
 * BELENTANI · GALÁCTICA — world/galaxy.js
 * Galaxia espiral procedural: ~30k partículas (según nivel) distribuidas
 * en brazos logarítmicos + bulbo + halo, con paleta núcleo-oro → brazos
 * violeta → destellos rojos Judas. Los marcadores de sector se colocan
 * sobre los mismos brazos.
 */

import { mulberry32, gauss, TAU } from '../mathx.js';

const GALAXY_VS = `
attribute vec3 aPos;
attribute vec3 aColor;
attribute float aSeed;
uniform mat4 uVP;
uniform float uTime;
uniform float uSize;
uniform float uLevel;   // nivel de audio 0..1
varying vec3 vColor;
varying float vTw;
void main() {
  vec3 p = aPos;
  // respiración galáctica: onda radial sutil marcada por el bajo
  float breathe = 1.0 + uLevel * 0.035 * sin(uTime * 0.9 + aSeed * 6.28);
  p *= breathe;
  vec4 clip = uVP * vec4(p, 1.0);
  gl_Position = clip;
  float dist = max(-clip.z, 0.001);
  float atten = 90.0 / dist;
  vTw = 0.65 + 0.35 * sin(uTime * (0.6 + aSeed * 1.7) + aSeed * 40.0);
  gl_PointSize = clamp(uSize * (0.4 + aSeed) * atten * (1.0 + uLevel * 0.4), 1.0, 9.0);
  vColor = aColor;
}
`;

const GALAXY_FS = `
precision mediump float;
varying vec3 vColor;
varying float vTw;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;
  float alpha = smoothstep(0.25, 0.02, r2);
  gl_FragColor = vec4(vColor * vTw, alpha * 0.9);
}
`;

const MARKER_VS = `
attribute vec3 aPos;
attribute vec3 aColor;
attribute float aSeed;
uniform mat4 uVP;
uniform float uTime;
uniform float uSelected;
uniform float uIndex;      // índice del marcador dibujado en esta pasada
uniform float uPixel;
varying vec3 vColor;
varying float vRing;
void main() {
  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;
  float dist = max(-clip.z, 0.001);
  float sel = step(abs(aSeed - uIndex), 0.1); // 1 si es el marcador seleccionado
  float pulse = 1.0 + 0.25 * sin(uTime * 2.2 + aSeed * 3.0) + sel * uSelected * 0.8;
  gl_PointSize = clamp(uPixel * pulse * (140.0 / dist), 6.0, 34.0);
  vColor = aColor;
  vRing = sel;
}
`;

const MARKER_FS = `
precision mediump float;
varying vec3 vColor;
varying float vRing;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  if (r > 0.5) discard;
  float ring = smoothstep(0.30, 0.22, r) * smoothstep(0.10, 0.22, r);
  float core = smoothstep(0.16, 0.0, r);
  float glow = smoothstep(0.5, 0.1, r) * 0.35;
  vec3 col = mix(vColor, vec3(1.0), vRing * 0.35);
  float a = ring * 0.9 + core * 0.95 + glow;
  gl_FragColor = vec4(col, a);
}
`;

/** Posición de un marcador sobre el brazo de la galaxia (coherente con la nube). */
export function armPosition(arm, t, seed = 1) {
  const arms = 3;
  const spread = 0.34;
  const rand = mulberry32((arm * 7919 + (seed * 104729)) >>> 0);
  const angle = t * 4.6 + (arm / arms) * TAU + (rand() - 0.5) * spread;
  const radius = 2.2 + t * 30;
  return [Math.cos(angle) * radius, gauss(rand) * (1.4 - t * 0.8), Math.sin(angle) * radius];
}

export class Galaxy {
  constructor(core, governor) {
    this.core = core;
    this.governor = governor;
    this.count = 0;
    this.vboPos = null;
    this.vboCol = null;
    this.vboSeed = null;
    this.markerCount = 0;
    this.mPos = null;
    this.mCol = null;
    this.mSeed = null;
    this.program = null;
    this.programMarkers = null;
    this.built = false;
  }

  init() {
    this.program = this.core.program('galaxy', GALAXY_VS, GALAXY_FS);
    this.programMarkers = this.core.program('markers', MARKER_VS, MARKER_FS);
    this.build();
    return !!this.program;
  }

  build() {
    if (this.built) this.disposeBuffers();
    const gl = this.core.gl;
    const n = this.governor.particles;
    const rand = mulberry32(0x6a1a71a);
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const seed = new Float32Array(n);

    const ARMS = 3;
    const coreGold = [1.0, 0.87, 0.62];
    const armViolet = [0.62, 0.5, 0.95];
    const judasRed = [0.96, 0.22, 0.34];
    const dustBlue = [0.45, 0.55, 0.9];

    for (let i = 0; i < n; i++) {
      const u = rand();
      let x, y, z;
      if (u < 0.18) {
        // bulbo central
        x = gauss(rand) * 2.1;
        y = gauss(rand) * 1.15;
        z = gauss(rand) * 2.1;
      } else if (u < 0.94) {
        // brazos espirales
        const arm = (rand() * ARMS) | 0;
        const t = Math.pow(rand(), 0.72);
        const angle = t * 4.6 + (arm / ARMS) * TAU + gauss(rand) * 0.3;
        const radius = 2.2 + t * 30;
        x = Math.cos(angle) * radius;
        y = gauss(rand) * (1.5 - t) * 0.85;
        z = Math.sin(angle) * radius;
      } else {
        // halo disperso
        const dir = [gauss(rand), gauss(rand) * 0.5, gauss(rand)];
        const len = Math.hypot(...dir) || 1;
        const R = 16 + rand() * 26;
        x = (dir[0] / len) * R;
        y = (dir[1] / len) * R;
        z = (dir[2] / len) * R;
      }
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // color según radio con chispas rojas
      const r = Math.hypot(x, z);
      let c;
      const pick = rand();
      if (r < 5) c = coreGold;
      else if (pick < 0.06) c = judasRed;
      else if (pick < 0.1) c = dustBlue;
      else c = armViolet;
      const shade = 0.55 + rand() * 0.55;
      col[i * 3] = c[0] * shade;
      col[i * 3 + 1] = c[1] * shade;
      col[i * 3 + 2] = c[2] * shade;
      seed[i] = rand();
    }

    this.vboPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    this.vboCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboCol);
    gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW);
    this.vboSeed = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSeed);
    gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
    this.count = n;

    // marcadores: los registra sectors.js vía setMarkers()
    this.built = true;
  }

  /** Recibe las posiciones/colores de los marcadores de sector. */
  setMarkers(list) {
    const gl = this.core.gl;
    if (this.mPos) {
      [this.mPos, this.mCol, this.mSeed].forEach((b) => b && gl.deleteBuffer(b));
    }
    const n = list.length;
    this.markerCount = n;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    list.forEach((m, i) => {
      pos.set(m.position, i * 3);
      col.set(m.color, i * 3);
      seed[i] = i;
    });
    this.mPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mPos);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
    this.mCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mCol);
    gl.bufferData(gl.ARRAY_BUFFER, col, gl.STATIC_DRAW);
    this.mSeed = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.mSeed);
    gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
  }

  draw(env, vp, selected, hovered) {
    const gl = this.core.gl;
    const p = this.program;
    if (!p) return;
    gl.useProgram(p.handle);
    gl.uniformMatrix4fv(p.u.uVP, false, vp);
    gl.uniform1f(p.u.uTime, env.time);
    gl.uniform1f(p.u.uSize, 1.55 + (this.governor.tier === 'low' ? 0.5 : 0));
    gl.uniform1f(p.u.uLevel, env.audio[3]);
    this._attrib(p, 'aPos', this.vboPos, 3);
    this._attrib(p, 'aColor', this.vboCol, 3);
    this._attrib(p, 'aSeed', this.vboSeed, 1);
    gl.drawArrays(gl.POINTS, 0, this.count);

    const pm = this.programMarkers;
    if (!pm || !this.markerCount) return;
    // dos pasadas de marcadores: todas las anclas y la seleccionada destacada
    for (let pass = 0; pass < 2; pass++) {
      const idx = pass === 0 ? -1 : selected;
      if (pass === 1 && idx < 0) continue;
      gl.useProgram(pm.handle);
      gl.uniformMatrix4fv(pm.u.uVP, false, vp);
      gl.uniform1f(pm.u.uTime, env.time);
      gl.uniform1f(pm.u.uSelected, pass === 1 ? 1 : 0);
      gl.uniform1f(pm.u.uIndex, idx);
      gl.uniform1f(pm.u.uPixel, Math.min(env.w, env.h) / 480);
      this._attrib(pm, 'aPos', this.mPos, 3);
      this._attrib(pm, 'aColor', this.mCol, 3);
      this._attrib(pm, 'aSeed', this.mSeed, 1);
      gl.drawArrays(gl.POINTS, 0, this.markerCount);
    }
  }

  _attrib(p, name, buf, size) {
    const gl = this.core.gl;
    const loc = p.a[name];
    if (loc === undefined || loc < 0 || !buf) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  disposeBuffers() {
    const gl = this.core.gl;
    [this.vboPos, this.vboCol, this.vboSeed, this.mPos, this.mCol, this.mSeed]
      .filter(Boolean)
      .forEach((b) => gl.deleteBuffer(b));
    this.vboPos = this.vboCol = this.vboSeed = this.mPos = this.mCol = this.mSeed = null;
    this.count = 0;
    this.markerCount = 0;
    this.built = false;
  }

  dispose() {
    this.disposeBuffers();
    this.program = null;
    this.programMarkers = null;
  }
}
