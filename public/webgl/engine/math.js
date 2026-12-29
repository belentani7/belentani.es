// Matrices 4x4 en orden de columna (column-major), sin dependencias.
// Todas las funciones devuelven un Float32Array nuevo para evitar aliasing.

export const PI = Math.PI;
export const TAU = Math.PI * 2;

export function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function degToRad(degrees) {
  return (degrees * PI) / 180;
}

export function identity() {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}

export function multiply(a, b) {
  const out = new Float32Array(16);
  for (let column = 0; column < 4; column += 1) {
    const i = column * 4;
    const b0 = b[i];
    const b1 = b[i + 1];
    const b2 = b[i + 2];
    const b3 = b[i + 3];
    out[i] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[i + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[i + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[i + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export function translation(x, y, z) {
  const out = identity();
  out[12] = x;
  out[13] = y;
  out[14] = z;
  return out;
}

export function scaling(x, y = x, z = x) {
  const out = identity();
  out[0] = x;
  out[5] = y;
  out[10] = z;
  return out;
}

export function rotationX(radians) {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}

export function rotationY(radians) {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}

export function rotationZ(radians) {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}

// T * Ry * Rx * Rz * S
export function composeTRS(position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const uniform = typeof scale === 'number' ? [scale, scale, scale] : scale;
  let model = translation(position[0], position[1], position[2]);
  model = multiply(model, rotationY(rotation[1] || 0));
  model = multiply(model, rotationX(rotation[0] || 0));
  model = multiply(model, rotationZ(rotation[2] || 0));
  model = multiply(model, scaling(uniform[0], uniform[1], uniform[2]));
  return model;
}

export function perspective(fovyRadians, aspect, near, far) {
  const f = 1 / Math.tan(fovyRadians / 2);
  const safeAspect = aspect > 0 ? aspect : 1;
  const nf = 1 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / safeAspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function subtract(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function length3(v) {
  return Math.hypot(v[0], v[1], v[2]);
}

export function normalize(v) {
  const len = length3(v);
  if (len < 1e-8) return [0, 0, 0];
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function lookAt(eye, target, up = [0, 1, 0]) {
  const forward = normalize(subtract(eye, target));
  let right = cross(up, forward);
  if (length3(right) < 1e-6) right = cross([0, 0, 1], forward);
  right = normalize(right);
  const trueUp = cross(forward, right);
  const out = new Float32Array(16);
  out[0] = right[0];
  out[1] = trueUp[0];
  out[2] = forward[0];
  out[3] = 0;
  out[4] = right[1];
  out[5] = trueUp[1];
  out[6] = forward[1];
  out[7] = 0;
  out[8] = right[2];
  out[9] = trueUp[2];
  out[10] = forward[2];
  out[11] = 0;
  out[12] = -dot(right, eye);
  out[13] = -dot(trueUp, eye);
  out[14] = -dot(forward, eye);
  out[15] = 1;
  return out;
}

// Posición de cámara orbital: azimut alrededor del eje Y, elevación sobre el plano XZ.
export function orbitEye(target, distance, azimuth, elevation) {
  const limit = PI / 2 - 0.03;
  const safeElevation = clamp(elevation, -limit, limit);
  const cosElevation = Math.cos(safeElevation);
  return [
    target[0] + distance * cosElevation * Math.sin(azimuth),
    target[1] + distance * Math.sin(safeElevation),
    target[2] + distance * cosElevation * Math.cos(azimuth),
  ];
}

export function transformPoint(matrix, point) {
  const [x, y, z] = point;
  const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  const safeW = Math.abs(w) < 1e-8 ? 1 : w;
  return [
    (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) / safeW,
    (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) / safeW,
    (matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]) / safeW,
  ];
}

// PRNG determinista (mulberry32): las escenas se generan igual en cada carga.
export function createRandom(seed = 0x9e3779b9) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (min, max) => min + (max - min) * next();
  return next;
}
