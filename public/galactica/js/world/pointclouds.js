/**
 * BELENTANI · GALÁCTICA — world/pointclouds.js
 * Nubes de puntos por sector: un solo programa con patrón uniforme
 * (rama coherente → coste despreciable en GPU integrada).
 * Patrones: 0 polvo del mediodía · 1 glifos orbitales · 2 retícula de marcos
 * 3 órbitas de moneda · 4 pantalla-espectadores · 5 corrientes de evidencia
 * 6 nova radial · 7 esfera espejo · 8 arena del reloj · 9 polvo del amanecer
 * 10 toro del portal.
 */

const SCENE_VS = `
attribute vec3 aPos;
attribute vec3 aSeed;
attribute vec3 aColor;
uniform mat4 uVP;
uniform float uTime;
uniform int   uPattern;
uniform vec4  uAudio;
uniform float uSize;
varying vec3 vColor;
varying float vFade;

void main() {
  vec3 P = aPos;
  float tw = 0.55 + 0.45 * sin(uTime * (1.0 + aSeed.z * 2.0) + aSeed.x * 40.0);
  float fade = 1.0;

  if (uPattern == 0) {
    // polvo del desierto subiendo en el calor
    P.y = mod(aPos.y + uTime * (0.12 + aSeed.y * 0.22), 9.0) - 3.0;
    P.x += sin(uTime * 0.3 + aSeed.x * 20.0) * 0.8;
    P.z += cos(uTime * 0.22 + aSeed.z * 18.0) * 0.8;
    fade = 1.0 - abs(P.y + 3.0) / 9.0;
  } else if (uPattern == 1) {
    // glifos administrados en anillos orbitales (santo)
    float ang = aSeed.x * 6.2831 + uTime * (0.18 + aSeed.y * 0.28);
    float rad = 1.4 + aSeed.z * 5.2 + sin(uTime * 0.4 + aSeed.x * 9.0) * 0.3;
    P = vec3(cos(ang) * rad, sin(ang * 2.3) * 0.5, sin(ang) * rad);
  } else if (uPattern == 2) {
    // marcos que laten en la retícula (excepción)
    P = aPos + vec3(0.0, sin(uTime * 0.9 + aSeed.x * 12.0) * 0.22, 0.0);
    tw *= step(0.35, fract(aSeed.y + uTime * 0.05));
  } else if (uPattern == 3) {
    // monedas de inocencia en órbitas elípticas
    float ang = uTime * (0.25 + aSeed.y * 0.4) + aSeed.x * 6.2831;
    float rad = 1.6 + aSeed.z * 5.4;
    float tilt = (aSeed.y - 0.5) * 1.6;
    P = vec3(cos(ang) * rad * 1.3, sin(ang) * rad * 0.5 + tilt, sin(ang) * rad);
    tw *= 0.8 + uAudio.x * 0.6;
  } else if (uPattern == 4) {
    // espectadores: retícula fija que parpadea (espectáculo)
    P = aPos + vec3(0.0, sin(uTime * 0.4 + aSeed.x * 9.0) * 0.1, 0.0);
    float blink = step(0.6, fract(sin(floor(uTime * 0.5 + aSeed.y * 10.0)) * 43758.5));
    tw *= 0.25 + blink * 0.75;
  } else if (uPattern == 5) {
    // corrientes de evidencia cayendo y bifurcándose
    float speed = 0.6 + aSeed.y * 1.8;
    P.y = mod(aPos.y - uTime * speed, 16.0) - 8.0;
    P.x += step(0.5, aSeed.z) * sin(floor(uTime * 0.4 + aSeed.x * 8.0)) * 0.6;
    fade = 1.0 - abs(P.y) / 8.0;
    tw *= 0.7 + uAudio.z * 0.8;
  } else if (uPattern == 6) {
    // nova: ráfagas radiales desde la estrella
    float speed = 0.3 + aSeed.y * 1.5;
    float t = fract(uTime * 0.05 * speed * 6.0 + aSeed.x);
    vec3 dir = normalize(aPos + vec3(0.0001));
    P = dir * (1.2 + t * 30.0);
    fade = (1.0 - t) * (1.0 - t);
    tw *= 1.5;
  } else if (uPattern == 7) {
    // esfera espejo rotando (fibonacci)
    float ang = uTime * 0.18;
    float ca = cos(ang), sa = sin(ang);
    P = vec3(ca * aPos.x + sa * aPos.z, aPos.y, -sa * aPos.x + ca * aPos.z) * 2.6;
    tw *= 0.6 + uAudio.w * 0.8;
  } else if (uPattern == 8) {
    // arena del reloj: cae acelerando dentro del cristal
    float fall = fract(aSeed.y + uTime * (0.10 + aSeed.z * 0.14));
    float y = 2.1 - fall * 4.2;
    float funnel = mix(0.10, 0.012, min(fall * 2.0, 1.0));
    float side = (aSeed.x - 0.5) * funnel * 2.4;
    P = vec3(side, y, (aSeed.z - 0.5) * 0.14);
    fade = smoothstep(0.0, 0.1, fall) * smoothstep(1.0, 0.85, fall);
  } else if (uPattern == 9) {
    // polvo de luz del amanecer final
    P.y = mod(aPos.y + uTime * 0.05 * (0.4 + aSeed.y), 7.0) - 1.6;
    P.x += sin(uTime * 0.14 + aSeed.x * 14.0) * 1.2;
    fade = 0.7;
  } else if (uPattern == 10) {
    // toro del portal: respira con los bajos
    float ang = aSeed.x * 6.2831 + uTime * (0.3 + aSeed.y * 0.3);
    float R = 3.2 + uAudio.x * 0.7;
    float rr = 0.5 + aSeed.z * 0.35 + sin(uTime * 1.4 + aSeed.x * 8.0) * 0.1;
    P = vec3(cos(ang) * R, sin(ang) * rr * 1.8, sin(ang) * R);
    tw *= 0.7 + uAudio.y * 0.8;
  } else if (uPattern == 11) {
    // electrones bioeléctricos orbitando el planeta ZION
    float ang = aSeed.x * 6.2831 + uTime * (0.4 + aSeed.y * 0.7);
    float rad = 1.7 + aSeed.z * 3.4;
    P = vec3(cos(ang) * rad * 1.15, sin(ang * 2.0 + aSeed.y * 9.0) * 0.7, sin(ang) * rad);
    float spark = step(0.86, fract(aSeed.z * 7.0 + uTime * (2.0 + aSeed.y * 6.0)));
    tw *= 0.4 + spark * 1.6 + uAudio.z * 0.8;
    fade = spark > 0.0 ? 1.0 : 0.75;
  }

  vec4 clip = uVP * vec4(P, 1.0);
  gl_Position = clip;
  float dist = max(-clip.z, 0.001);
  gl_PointSize = clamp(uSize * (0.5 + aSeed.z) * (60.0 / dist) * (1.0 + uAudio.x * 0.3), 1.0, 7.0);
  vColor = aColor;
  vFade = clamp(fade, 0.0, 1.0) * tw;
}
`;

const SCENE_FS = `
precision mediump float;
varying vec3 vColor;
varying float vFade;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;
  float alpha = smoothstep(0.25, 0.03, r2);
  gl_FragColor = vec4(vColor, alpha * vFade);
}
`;

import { mulberry32, gauss, TAU } from '../mathx.js';

/**
 * Generadores de posición base por patrón (CPU, una vez por construcción).
 */
const BUILDERS = {
  0: (n, rand) => sphereDistributed(n, rand, 9, 2.2),
  1: (n, rand) => sphereDistributed(n, rand, 7, 2.0),
  2: (n, rand) => lattice(n, rand, 10, 6, 7),
  3: (n, rand) => sphereDistributed(n, rand, 7, 1.6),
  4: (n, rand) => watcherWall(n, rand, 12, 7),
  5: (n, rand) => streams(n, rand, 14, 16),
  6: (n, rand) => sphereDistributed(n, rand, 6, 1.2),
  7: (n, rand) => fibonacciSphere(n, rand),
  8: (n, rand) => sphereDistributed(n, rand, 3, 0.8),
  9: (n, rand) => sphereDistributed(n, rand, 10, 3.4),
  10: (n, rand) => sphereDistributed(n, rand, 5, 1.4),
  11: (n, rand) => sphereDistributed(n, rand, 6, 1.8),
};

function sphereDistributed(n, rand, radius, spread) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = gauss(rand) * spread;
    out[i * 3 + 1] = rand() * radius;
    out[i * 3 + 2] = gauss(rand) * spread;
  }
  return out;
}

function lattice(n, rand, w, h, d) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = (rand() - 0.5) * w;
    out[i * 3 + 1] = (rand() - 0.5) * h;
    out[i * 3 + 2] = (rand() - 0.5) * d;
  }
  return out;
}

function watcherWall(n, rand, w, h) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const cellX = Math.floor(rand() * w);
    const cellY = Math.floor(rand() * h);
    out[i * 3] = cellX - w / 2 + 0.5;
    out[i * 3 + 1] = cellY - h / 2 + 0.5;
    out[i * 3 + 2] = -2 - rand() * 4;
  }
  return out;
}

function streams(n, rand, columns, height) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const col = Math.floor(rand() * columns) - columns / 2;
    out[i * 3] = col * 0.9 + (rand() - 0.5) * 0.2;
    out[i * 3 + 1] = rand() * height;
    out[i * 3 + 2] = (rand() - 0.5) * 6;
  }
  return out;
}

function fibonacciSphere(n, rand) {
  const out = new Float32Array(n * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const rr = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i + rand() * 0.05;
    out[i * 3] = Math.cos(th) * rr;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = Math.sin(th) * rr;
  }
  return out;
}

const PALETTES = {
  0: [0.92, 0.8, 0.6],
  1: [0.98, 0.85, 0.55],
  2: [0.62, 0.55, 0.85],
  3: [0.93, 0.74, 0.4],
  4: [1.0, 0.25, 0.32],
  5: [0.45, 0.85, 0.95],
  6: [1.0, 0.45, 0.3],
  7: [0.72, 0.74, 0.85],
  8: [0.95, 0.8, 0.5],
  9: [1.0, 0.9, 0.7],
  10: [0.486, 0.949, 0.769],
  11: [0.45, 1.0, 0.78],
};

export class ScenePoints {
  constructor(core, governor) {
    this.core = core;
    this.governor = governor;
    this.program = null;
    this.current = null; // { pattern, vbos, count }
  }

  init() {
    this.program = this.core.program('scenePoints', SCENE_VS, SCENE_FS);
    return !!this.program;
  }

  /** Activa la nube de puntos de un sector (destruye la anterior). */
  show(pattern, seed = 7) {
    if (!this.program || this.pattern === pattern) return;
    this.hide();
    const gl = this.core.gl;
    const rand = mulberry32((seed * 2654435761) >>> 0);
    const n = Math.round(this.governor.particles * 0.12);
    const pos = (BUILDERS[pattern] || BUILDERS[0])(n, rand);
    const seeds = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const base = PALETTES[pattern] || [0.9, 0.9, 0.9];
    for (let i = 0; i < n; i++) {
      seeds[i * 3] = rand();
      seeds[i * 3 + 1] = rand();
      seeds[i * 3 + 2] = rand();
      const shade = 0.5 + rand() * 0.6;
      col[i * 3] = base[0] * shade;
      col[i * 3 + 1] = base[1] * shade;
      col[i * 3 + 2] = base[2] * shade;
    }
    const vbos = [
      this._vbo(gl, pos),
      this._vbo(gl, seeds),
      this._vbo(gl, col),
    ];
    this.current = { pattern, vbos, count: n };
    this.pattern = pattern;
  }

  _vbo(gl, data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  hide() {
    if (!this.current) return;
    const gl = this.core.gl;
    this.current.vbos.forEach((b) => gl.deleteBuffer(b));
    this.current = null;
    this.pattern = null;
  }

  draw(env, vp) {
    if (!this.current || !this.program) return;
    const gl = this.core.gl;
    const p = this.program;
    gl.useProgram(p.handle);
    gl.uniformMatrix4fv(p.u.uVP, false, vp);
    gl.uniform1f(p.u.uTime, env.time);
    gl.uniform1i(p.u.uPattern, this.current.pattern);
    gl.uniform4f(p.u.uAudio, env.audio[0], env.audio[1], env.audio[2], env.audio[3]);
    gl.uniform1f(p.u.uSize, this.governor.tier === 'low' ? 2.4 : 1.7);
    this._attrib(p, 'aPos', this.current.vbos[0], 3);
    this._attrib(p, 'aSeed', this.current.vbos[1], 3);
    this._attrib(p, 'aColor', this.current.vbos[2], 3);
    gl.drawArrays(gl.POINTS, 0, this.current.count);
  }

  _attrib(p, name, buf, size) {
    const gl = this.core.gl;
    const loc = p.a[name];
    if (loc === undefined || loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  dispose() {
    this.hide();
    this.program = null;
  }
}

export { TAU };
