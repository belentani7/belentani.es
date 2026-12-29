// Escena 1 — Océano procedural: malla de 120 x 120 unidades con ondas en el vertex shader.
// Sin texturas ni ficheros externos: la superficie se calcula en GPU.

import {
  createProgram,
  createVao,
  disposeMesh,
  disposeProgram,
  drawMesh,
  getUniformLocations,
  setUniform1f,
  setUniform3f,
} from '../engine/gl.js';
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from '../engine/shaders.js';

const SIZE = 120;
const SEGMENTS = { eco: 120, balanceado: 180, alto: 260 };

function segmentsFor(level) {
  if (level === 'eco') return SEGMENTS.eco;
  if (level === 'alto') return SEGMENTS.alto;
  return SEGMENTS.balanceado;
}

function buildGrid(segments, size) {
  const line = segments + 1;
  const positions = new Float32Array(line * line * 3);
  for (let row = 0; row < line; row += 1) {
    for (let column = 0; column < line; column += 1) {
      const index = (row * line + column) * 3;
      positions[index] = (column / segments - 0.5) * size;
      positions[index + 1] = 0;
      positions[index + 2] = (row / segments - 0.5) * size;
    }
  }
  const indices = new Uint32Array(segments * segments * 6);
  let cursor = 0;
  for (let row = 0; row < segments; row += 1) {
    for (let column = 0; column < segments; column += 1) {
      const a = row * line + column;
      const b = a + 1;
      const c = a + line;
      const d = c + 1;
      indices[cursor] = a;
      indices[cursor + 1] = c;
      indices[cursor + 2] = b;
      indices[cursor + 3] = b;
      indices[cursor + 4] = c;
      indices[cursor + 5] = d;
      cursor += 6;
    }
  }
  return { positions, indices };
}

export default {
  id: 'ocean',
  order: 1,
  title: 'Océano procedural',
  description:
    'Una malla plana de 120 x 120 unidades se deforma en el vertex shader con cuatro trenes de onda superpuestos. La normal se calcula analíticamente con la derivada de cada onda, así que la iluminación y el brillo especular reaccionan al relieve sin recalcular nada en CPU.',
  alt: 'Superficie de agua azul oscuro con crestas suaves que se desplazan; el sol produce brillos especulares alargados sobre las olas más altas y el horizonte se pierde en un fondo negro azulado.',
  camera: {
    target: [0, 0.2, 0],
    distance: 15,
    azimuth: 0.55,
    elevation: 0.34,
    minDistance: 4,
    maxDistance: 42,
    minElevation: 0.04,
    maxElevation: 1.2,
  },
  create(context) {
    const gl = context.gl;
    const program = createProgram(gl, OCEAN_VERTEX, OCEAN_FRAGMENT, 'océano');
    const uniforms = getUniformLocations(gl, program, [
      'uViewProjection',
      'uTime',
      'uAmplitude',
      'uEye',
      'uSun',
      'uDeepColor',
      'uShallowColor',
      'uFoamColor',
    ]);

    let level = context.quality === 'eco' || context.quality === 'alto' ? context.quality : 'balanceado';
    let mesh = null;

    function build(nextLevel) {
      if (mesh) disposeMesh(gl, mesh);
      const grid = buildGrid(segmentsFor(nextLevel), SIZE);
      mesh = createVao(gl, program, { aPosition: { data: grid.positions, size: 3 } }, grid.indices);
    }

    build(level);

    return {
      render(frame) {
        const camera = frame.camera;
        gl.viewport(0, 0, frame.width, frame.height);
        gl.clearColor(0.012, 0.035, 0.07, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);

        gl.useProgram(program);
        gl.uniformMatrix4fv(uniforms.uViewProjection, false, camera.viewProjection(frame.aspect));
        setUniform1f(gl, uniforms.uTime, frame.time);
        setUniform1f(gl, uniforms.uAmplitude, 0.95);
        setUniform3f(gl, uniforms.uEye, camera.position);
        setUniform3f(gl, uniforms.uSun, [0.42, 0.72, 0.55]);
        setUniform3f(gl, uniforms.uDeepColor, [0.02, 0.12, 0.24]);
        setUniform3f(gl, uniforms.uShallowColor, [0.06, 0.36, 0.5]);
        setUniform3f(gl, uniforms.uFoamColor, [0.82, 0.93, 1.0]);

        drawMesh(gl, mesh);
      },

      setQuality(nextLevel) {
        const normalized = nextLevel === 'eco' || nextLevel === 'alto' ? nextLevel : 'balanceado';
        if (normalized === level) return;
        level = normalized;
        build(level);
      },

      dispose() {
        if (mesh) disposeMesh(gl, mesh);
        mesh = null;
        disposeProgram(gl, program);
      },
    };
  },
};
