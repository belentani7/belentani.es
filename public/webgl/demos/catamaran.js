// Escena 3 — Catamarán low-poly: dos cascos, cubierta, cabina, mástil, botavara,
// vela mayor y foque, sobre una lámina de agua animada. Geometría generada en CPU.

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
import { MESH_FRAGMENT, MESH_VERTEX } from '../engine/shaders.js';
import { PI, TAU, cross, identity, translation } from '../engine/math.js';

const WATER_COLOR = [0.035, 0.13, 0.24];
const SUN_DIRECTION = [0.48, 0.78, 0.4];
const WATER_SEGMENTS = { eco: 24, balanceado: 40, alto: 56 };

function segmentsFor(level) {
  if (level === 'eco') return WATER_SEGMENTS.eco;
  if (level === 'alto') return WATER_SEGMENTS.alto;
  return WATER_SEGMENTS.balanceado;
}

function builder() {
  return { positions: [], normals: [], flex: [], wave: [] };
}

function faceNormal(a, b, c) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = cross(u, v);
  const len = Math.hypot(n[0], n[1], n[2]);
  if (len < 1e-9) return [0, 1, 0];
  return [n[0] / len, n[1] / len, n[2] / len];
}

function pushTriangle(out, a, b, c, flex = 0, wave = 0) {
  const n = faceNormal(a, b, c);
  for (const point of [a, b, c]) {
    out.positions.push(point[0], point[1], point[2]);
    out.normals.push(n[0], n[1], n[2]);
    out.flex.push(flex);
    out.wave.push(wave);
  }
}

function pushQuad(out, a, b, c, d, flex = 0, wave = 0) {
  pushTriangle(out, a, b, c, flex, wave);
  pushTriangle(out, a, c, d, flex, wave);
}

function finish(out) {
  return {
    positions: new Float32Array(out.positions),
    normals: new Float32Array(out.normals),
    flex: new Float32Array(out.flex),
    wave: new Float32Array(out.wave),
  };
}

function box(sizeX, sizeY, sizeZ) {
  const x = sizeX / 2;
  const y = sizeY / 2;
  const z = sizeZ / 2;
  const out = builder();
  pushQuad(out, [x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]);
  pushQuad(out, [-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]);
  pushQuad(out, [-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]);
  pushQuad(out, [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);
  pushQuad(out, [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]);
  pushQuad(out, [x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]);
  return finish(out);
}

function cylinder(radiusBottom, height, segments = 10, radiusTop = radiusBottom) {
  const out = builder();
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * TAU;
    const a1 = ((i + 1) / segments) * TAU;
    const bottom0 = [Math.cos(a0) * radiusBottom, 0, Math.sin(a0) * radiusBottom];
    const bottom1 = [Math.cos(a1) * radiusBottom, 0, Math.sin(a1) * radiusBottom];
    const top0 = [Math.cos(a0) * radiusTop, height, Math.sin(a0) * radiusTop];
    const top1 = [Math.cos(a1) * radiusTop, height, Math.sin(a1) * radiusTop];
    pushQuad(out, bottom0, bottom1, top1, top0);
    pushTriangle(out, [0, 0, 0], bottom1, bottom0);
    pushTriangle(out, [0, height, 0], top0, top1);
  }
  return finish(out);
}

function interpolate(profile, t) {
  const clamped = Math.min(Math.max(t, 0), 1);
  for (let i = 1; i < profile.length; i += 1) {
    if (clamped <= profile[i][0]) {
      const [t0, v0] = profile[i - 1];
      const [t1, v1] = profile[i];
      const span = t1 - t0 || 1;
      return v0 + (v1 - v0) * ((clamped - t0) / span);
    }
  }
  return profile[profile.length - 1][1];
}

const BEAM_PROFILE = [
  [0, 0.62],
  [0.12, 0.86],
  [0.3, 0.97],
  [0.5, 1],
  [0.68, 0.94],
  [0.82, 0.72],
  [0.93, 0.38],
  [1, 0.07],
];

const DEPTH_PROFILE = [
  [0, 0.82],
  [0.2, 0.98],
  [0.45, 1],
  [0.68, 0.88],
  [0.85, 0.6],
  [0.95, 0.34],
  [1, 0.12],
];

// Casco por estaciones: sección en V con quilla y cubierta superior cerrada.
function hull({ length = 8.4, beam = 0.74, depth = 0.95, stations = 16 } = {}) {
  const out = builder();
  const sections = [];
  for (let i = 0; i <= stations; i += 1) {
    const t = i / stations;
    const z = (t - 0.5) * length;
    const halfBeam = beam * interpolate(BEAM_PROFILE, t);
    const draft = depth * interpolate(DEPTH_PROFILE, t);
    sections.push([
      [-halfBeam, 0, z],
      [-halfBeam * 0.64, -draft * 0.56, z],
      [0, -draft, z],
      [halfBeam * 0.64, -draft * 0.56, z],
      [halfBeam, 0, z],
    ]);
  }

  for (let i = 0; i < sections.length - 1; i += 1) {
    const current = sections[i];
    const next = sections[i + 1];
    for (let k = 0; k < 4; k += 1) {
      pushQuad(out, current[k], current[k + 1], next[k + 1], next[k]);
    }
    pushQuad(out, current[0], current[4], next[4], next[0]);
  }

  for (const section of [sections[0], sections[sections.length - 1]]) {
    const center = [0, (section[0][1] + section[2][1]) / 2, section[0][2]];
    for (let k = 0; k < 4; k += 1) {
      pushTriangle(out, center, section[k], section[k + 1]);
    }
  }
  return finish(out);
}

function mixPoint(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// Vela triangular con bolsillo: base A-B, cabezo C. rows controla la subdivisión.
function sail(pointA, pointB, pointC, rows, columns, belly) {
  const out = builder();
  const surface = (t, s) => {
    const luff = mixPoint(pointA, pointC, t);
    const leech = mixPoint(pointB, pointC, t);
    const point = mixPoint(luff, leech, s);
    const pocket = Math.sin(PI * s) * (1 - 0.35 * t) * belly;
    return [point[0] + pocket, point[1], point[2]];
  };
  const flexAt = (t, s) => Math.sin(PI * s) * (1 - 0.4 * t) * 0.9;

  for (let i = 0; i < rows; i += 1) {
    const t0 = i / rows;
    const t1 = (i + 1) / rows;
    for (let j = 0; j < columns; j += 1) {
      const s0 = j / columns;
      const s1 = (j + 1) / columns;
      pushTriangle(out, surface(t0, s0), surface(t1, s0), surface(t1, s1), flexAt(t0, s0));
      pushTriangle(out, surface(t0, s0), surface(t1, s1), surface(t0, s1), flexAt(t0, s0));
    }
  }
  return finish(out);
}

function planeGrid(size, segments) {
  const out = builder();
  const step = size / segments;
  const half = size / 2;
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < segments; j += 1) {
      const x0 = -half + i * step;
      const x1 = x0 + step;
      const z0 = -half + j * step;
      const z1 = z0 + step;
      pushQuad(out, [x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], 0, 1);
    }
  }
  return finish(out);
}

const HULL_OFFSET = 1.55;
const DECK_HEIGHT = 0.46;

function buildParts() {
  return [
    { geometry: hull(), model: translation(-HULL_OFFSET, DECK_HEIGHT, 0), color: [0.92, 0.94, 0.96], shine: 46 },
    { geometry: hull(), model: translation(HULL_OFFSET, DECK_HEIGHT, 0), color: [0.92, 0.94, 0.96], shine: 46 },
    { geometry: box(3.5, 0.2, 0.44), model: translation(0, 0.5, 2.3), color: [0.7, 0.73, 0.78], shine: 30 },
    { geometry: box(3.5, 0.2, 0.44), model: translation(0, 0.5, -2.3), color: [0.7, 0.73, 0.78], shine: 30 },
    { geometry: box(3.4, 0.16, 5.4), model: translation(0, 0.58, 0), color: [0.62, 0.47, 0.33], shine: 12 },
    { geometry: box(1.7, 0.52, 1.9), model: translation(0, 0.92, -1.1), color: [0.94, 0.95, 0.97], shine: 40 },
    { geometry: cylinder(0.08, 4.9, 10, 0.055), model: translation(0, 0.66, 0.5), color: [0.42, 0.45, 0.52], shine: 55 },
    { geometry: box(0.1, 0.1, 2.9), model: translation(0, 1.66, -0.95), color: [0.42, 0.45, 0.52], shine: 45 },
    {
      geometry: sail([0.1, 1.72, 0.42], [0.1, 1.72, -2.35], [0.1, 5.48, 0.42], 10, 8, 0.46),
      model: identity(),
      color: [0.96, 0.94, 0.88],
      shine: 8,
    },
    {
      geometry: sail([0, 0.78, 3.5], [0, 1.08, 0.72], [0, 4.86, 0.56], 9, 8, 0.33),
      model: identity(),
      color: [0.92, 0.9, 0.84],
      shine: 8,
    },
  ];
}

export default {
  id: 'catamaran',
  order: 3,
  title: 'Catamarán low-poly',
  description:
    'Un catamarán estilizado construido por completo con geometría procedural: dos cascos en V generados por estaciones y perfil de manga, cubierta de madera, cabina, mástil cilíndrico, botavara y dos velas triangulares con bolsillo que ondean en el vertex shader. Sombreado de Lambert con luz direccional, brillo especular y un contraluz azulado; la lámina de agua comparte el mismo shader.',
  alt: 'Catamarán blanco de dos cascos con cubierta de madera, cabina pequeña, mástil gris y dos velas claras hinchadas por el viento, flotando sobre una lámina de agua azul oscuro con oleaje suave; la luz llega desde arriba a la derecha y deja brillos en los cascos y en el agua.',
  camera: {
    target: [0, 2, 0],
    distance: 15,
    azimuth: 0.8,
    elevation: 0.3,
    minDistance: 4,
    maxDistance: 46,
    minElevation: -0.15,
    maxElevation: 1.25,
  },
  create(context) {
    const gl = context.gl;
    const program = createProgram(gl, MESH_VERTEX, MESH_FRAGMENT, 'catamarán');
    const uniforms = getUniformLocations(gl, program, [
      'uModel',
      'uViewProjection',
      'uTime',
      'uColor',
      'uSun',
      'uEye',
      'uShininess',
    ]);

    const attributesFor = (geometry) => ({
      aPosition: { data: geometry.positions, size: 3 },
      aNormal: { data: geometry.normals, size: 3 },
      aFlex: { data: geometry.flex, size: 1 },
      aWave: { data: geometry.wave, size: 1 },
    });

    const parts = buildParts().map((part) => ({
      model: part.model,
      color: part.color,
      shine: part.shine,
      mesh: createVao(gl, program, attributesFor(part.geometry)),
    }));

    let level = context.quality === 'eco' || context.quality === 'alto' ? context.quality : 'balanceado';
    let water = null;

    function buildWater(nextLevel) {
      if (water) disposeMesh(gl, water);
      water = createVao(gl, program, attributesFor(planeGrid(72, segmentsFor(nextLevel))));
    }

    buildWater(level);

    return {
      render(frame) {
        const camera = frame.camera;
        gl.viewport(0, 0, frame.width, frame.height);
        gl.clearColor(0.035, 0.07, 0.13, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);

        gl.useProgram(program);
        gl.uniformMatrix4fv(uniforms.uViewProjection, false, camera.viewProjection(frame.aspect));
        setUniform1f(gl, uniforms.uTime, frame.time);
        setUniform3f(gl, uniforms.uSun, SUN_DIRECTION);
        setUniform3f(gl, uniforms.uEye, camera.position);

        gl.uniformMatrix4fv(uniforms.uModel, false, identity());
        setUniform3f(gl, uniforms.uColor, WATER_COLOR);
        setUniform1f(gl, uniforms.uShininess, 64);
        drawMesh(gl, water);

        for (const part of parts) {
          gl.uniformMatrix4fv(uniforms.uModel, false, part.model);
          setUniform3f(gl, uniforms.uColor, part.color);
          setUniform1f(gl, uniforms.uShininess, part.shine);
          drawMesh(gl, part.mesh);
        }
      },

      setQuality(nextLevel) {
        const normalized = nextLevel === 'eco' || nextLevel === 'alto' ? nextLevel : 'balanceado';
        if (normalized === level) return;
        level = normalized;
        buildWater(level);
      },

      dispose() {
        for (const part of parts) disposeMesh(gl, part.mesh);
        parts.length = 0;
        if (water) disposeMesh(gl, water);
        water = null;
        disposeProgram(gl, program);
      },
    };
  },
};
