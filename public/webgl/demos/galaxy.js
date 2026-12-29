// Escena 2 — Galaxia espiral: decenas de miles de puntos en gl.POINTS con rotación
// diferencial calculada en el vertex shader. Posiciones generadas con PRNG determinista.

import {
  createProgram,
  createVao,
  disposeMesh,
  disposeProgram,
  drawMesh,
  getUniformLocations,
  setUniform1f,
} from '../engine/gl.js';
import { GALAXY_FRAGMENT, GALAXY_VERTEX } from '../engine/shaders.js';
import { TAU, createRandom } from '../engine/math.js';

const COUNTS = { eco: 12000, balanceado: 32000, alto: 64000 };
const ARMS = 3;

function countFor(level) {
  if (level === 'eco') return COUNTS.eco;
  if (level === 'alto') return COUNTS.alto;
  return COUNTS.balanceado;
}

const CORE_COLOR = [1.0, 0.83, 0.52];
const ARM_COLOR = [0.4, 0.62, 1.0];
const ACCENT_COLOR = [0.7, 0.46, 1.0];

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function buildStars(count) {
  const random = createRandom(0x1be1e7a1);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const armStep = TAU / ARMS;

  for (let i = 0; i < count; i += 1) {
    const index = i * 3;
    const inCore = random() < 0.16;
    let radius;
    let angle;
    let height;

    if (inCore) {
      radius = Math.pow(random(), 1.8) * 3.1;
      angle = random() * TAU;
      height = (random() - 0.5) * (1.9 - radius * 0.35);
    } else {
      const t = Math.pow(random(), 0.72);
      const arm = i % ARMS;
      radius = 0.8 + t * 12.5;
      const spread = 0.14 + t * 0.72;
      angle = arm * armStep + t * 2.35 + (random() - 0.5) * (spread / Math.max(radius * 0.55, 1));
      radius += (random() - 0.5) * spread * 2.1;
      height = (random() - 0.5) * (0.24 + (1 - t) * 0.7);
    }

    positions[index] = Math.cos(angle) * radius;
    positions[index + 1] = height;
    positions[index + 2] = Math.sin(angle) * radius;

    const radial = Math.min(radius / 12.5, 1);
    let color = mix(CORE_COLOR, ARM_COLOR, radial);
    if (random() > 0.88) color = mix(color, ACCENT_COLOR, 0.7);
    const brightness = 0.72 + random() * 0.55;
    colors[index] = Math.min(color[0] * brightness, 1);
    colors[index + 1] = Math.min(color[1] * brightness, 1);
    colors[index + 2] = Math.min(color[2] * brightness, 1);

    sizes[i] = 0.9 + random() * 2.4 + (inCore ? 0.8 : 0);
    seeds[i] = random();
  }

  return { positions, colors, sizes, seeds };
}

export default {
  id: 'galaxy',
  order: 2,
  title: 'Galaxia espiral',
  description:
    'Hasta 64 000 puntos dibujados con gl.POINTS forman tres brazos espirales más un bulbo central. Cada punto guarda color, tamaño y una semilla; el vertex shader aplica rotación diferencial (el núcleo gira más rápido que los brazos), parpadeo y atenuación por distancia, y el fragment shader recorta el sprite en un disco suave con mezcla aditiva.',
  alt: 'Nube de decenas de miles de puntos luminosos organizada en tres brazos espirales azules que giran alrededor de un núcleo denso de color ámbar; algunos puntos violetas destacan en los bordes y todos parpadean lentamente sobre fondo negro.',
  camera: {
    target: [0, 0, 0],
    distance: 25,
    azimuth: 0.35,
    elevation: 0.42,
    minDistance: 6,
    maxDistance: 60,
    minElevation: -0.65,
    maxElevation: 1.3,
  },
  create(context) {
    const gl = context.gl;
    const program = createProgram(gl, GALAXY_VERTEX, GALAXY_FRAGMENT, 'galaxia');
    const uniforms = getUniformLocations(gl, program, ['uViewProjection', 'uTime', 'uPixelRatio']);

    let level = context.quality === 'eco' || context.quality === 'alto' ? context.quality : 'balanceado';
    let mesh = null;
    let pointCount = 0;

    function build(nextLevel) {
      if (mesh) disposeMesh(gl, mesh);
      pointCount = countFor(nextLevel);
      const stars = buildStars(pointCount);
      mesh = createVao(gl, program, {
        aPosition: { data: stars.positions, size: 3 },
        aColor: { data: stars.colors, size: 3 },
        aSize: { data: stars.sizes, size: 1 },
        aSeed: { data: stars.seeds, size: 1 },
      });
    }

    build(level);

    return {
      render(frame) {
        const camera = frame.camera;
        gl.viewport(0, 0, frame.width, frame.height);
        gl.clearColor(0.004, 0.005, 0.014, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.disable(gl.CULL_FACE);

        gl.useProgram(program);
        gl.uniformMatrix4fv(uniforms.uViewProjection, false, camera.viewProjection(frame.aspect));
        setUniform1f(gl, uniforms.uTime, frame.time);
        setUniform1f(gl, uniforms.uPixelRatio, Math.min(frame.dpr, 2));

        drawMesh(gl, mesh, gl.POINTS, pointCount);

        gl.depthMask(true);
        gl.disable(gl.BLEND);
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
