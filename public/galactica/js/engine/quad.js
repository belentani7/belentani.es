/**
 * BELENTANI · GALÁCTICA — engine/quad.js
 * Pase de pantalla completa reutilizado por nebulosa, viñetas de sector y warp.
 * Un único triángulo grande cubre el viewport: la forma más barata posible.
 */

export const QUAD_VS = `
attribute vec2 aPos;
varying vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/** Prelude GLSL compartido por todos los shaders de pantalla completa. */
export const FS_PRELUDE = `
precision highp float;
varying vec2 vUV;
uniform float uTime;
uniform vec2  uRes;
uniform vec2  uMouse;
uniform vec4  uAudio;   // x: bajos  y: medios  z: agudos  w: nivel global
uniform float uEnter;   // 0→1 transición de entrada al sector
uniform float uSeed;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y * 78.234);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 5; i++) {
    s += amp * vnoise(p);
    p = p * 2.02 + vec2(7.3, 3.1);
    amp *= 0.52;
  }
  return s;
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

vec2 aspectUV() {
  return (vUV - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
}
`;

export class QuadPass {
  constructor(core) {
    this.core = core;
    this.gl = core.gl;
    this.quad = core.fullscreenQuad();
  }

  /** Dibuja un programa de pantalla completa; `setup(prog)` fija uniforms. */
  draw(program, setup) {
    if (!program) return;
    const gl = this.gl;
    gl.useProgram(program.handle);
    setup(program);
    bindQuad(gl, program, this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose() {
    this.core.buffers.delete(this.quad);
    this.gl.deleteBuffer(this.quad);
  }
}

function bindQuad(gl, program, quad) {
  const loc = program.a.aPos;
  if (loc === undefined || loc < 0) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
}

/** Fija los uniforms comunes del prelude. */
export function setCommonUniforms(gl, program, env) {
  const u = program.u;
  if (u.uTime) gl.uniform1f(u.uTime, env.time);
  if (u.uRes) gl.uniform2f(u.uRes, env.w, env.h);
  if (u.uMouse) gl.uniform2f(u.uMouse, env.mouse[0], env.mouse[1]);
  if (u.uAudio) gl.uniform4f(u.uAudio, env.audio[0], env.audio[1], env.audio[2], env.audio[3]);
  if (u.uEnter) gl.uniform1f(u.uEnter, env.enter);
  if (u.uSeed) gl.uniform1f(u.uSeed, env.seed);
}
