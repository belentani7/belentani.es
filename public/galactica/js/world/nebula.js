/**
 * BELENTANI · GALÁCTICA — world/nebula.js
 * Fondo cósmico: nubes fbm en violeta y rojo Judas sobre el vacío,
 * con parpadeo estelar por hash y deriva lenta. Barato: una pasada.
 */

import { FS_PRELUDE, QUAD_VS, setCommonUniforms } from '../engine/quad.js';

const FRAG = FS_PRELUDE + `
void main() {
  vec2 uv = aspectUV();
  float r = length(uv);

  // deriva cósmica lenta + leve ondulación por bajos
  vec2 q = uv * 2.1;
  q += vec2(uTime * 0.012, -uTime * 0.009);
  q.y += uAudio.x * 0.06 * sin(uTime * 0.4);

  float n = fbm(q * 1.6);
  float n2 = fbm(q * 3.7 + 19.1);
  float clouds = smoothstep(0.42, 0.86, n * 0.72 + n2 * 0.34);

  vec3 deep   = vec3(0.031, 0.027, 0.062);
  vec3 violet = vec3(0.322, 0.216, 0.612);
  vec3 red    = vec3(0.547, 0.086, 0.176);
  vec3 gold   = vec3(0.710, 0.520, 0.290);

  vec3 col = deep;
  col = mix(col, violet * 0.85, clouds * (0.55 - r * 0.22));
  col = mix(col, red * 0.9, smoothstep(0.55, 0.95, n2) * clouds * 0.5);
  col += gold * pow(max(n2 - 0.72, 0.0), 2.2) * (0.6 + uAudio.w * 0.7);

  // estrellas de fondo por celda hash (dos escalas)
  vec2 sp = vUV * uRes / 3.4;
  float star = pow(hash21(floor(sp)), 60.0);
  float star2 = pow(hash21(floor(sp * 0.53) + 7.0), 90.0);
  float tw = 0.75 + 0.25 * sin(uTime * 1.7 + hash21(floor(sp)) * 40.0);
  col += vec3(0.95, 0.93, 0.99) * (star * tw * 0.85 + star2 * 1.2);

  // núcleo galáctico tenue tras todo
  float core = exp(-r * r * 3.4);
  col += vec3(0.83, 0.66, 0.43) * core * (0.20 + uAudio.x * 0.22);

  // viñeta
  col *= 1.0 - smoothstep(0.62, 1.32, r) * 0.9;

  gl_FragColor = vec4(col, 1.0);
}
`;

export class Nebula {
  constructor(core, quad) {
    this.core = core;
    this.quad = quad;
    this.program = null;
  }

  init() {
    this.program = this.core.program('nebula', QUAD_VS, FRAG);
    return !!this.program;
  }

  draw(env) {
    this.quad.draw(this.program, (p) => {
      setCommonUniforms(this.gl, p, env);
    });
  }

  get gl() {
    return this.core.gl;
  }

  dispose() {
    this.program = null;
  }
}
