/**
 * BELENTANI · GALÁCTICA — engine/camera.js
 * Cámara orbital ligera para el mapa galáctico con vuelo suave a objetivos.
 * Matemáticas de matriz mínimas (4x4), sin dependencias.
 */

import { clamp, lerp, TAU } from '../mathx.js';

export class OrbitCamera {
  constructor() {
    this.target = [0, 0, 0];
    this.distance = 42;
    this.minDistance = 14;
    this.maxDistance = 110;
    this.yaw = 0.6;
    this.pitch = 0.9;
    this.minPitch = 0.12;
    this.maxPitch = 1.45;
    this.vYaw = 0;
    this.vPitch = 0;
    this.zoomVel = 0;
    this.autoSpin = 0.02; // rad/s cuando no hay input
    this._idle = 0;

    // vista interpolada (para suavidad)
    this.viewYaw = this.yaw;
    this.viewPitch = this.pitch;
    this.viewDistance = this.distance;

    this._proj = new Float32Array(16);
    this._view = new Float32Array(16);
    this._dirtyProj = true;
    this.aspect = 1;
    this.fov = 62;
  }

  setAspect(w, h) {
    this.aspect = Math.max(w / Math.max(h, 1), 0.2);
    this._dirtyProj = true;
  }

  /** Drag del usuario: dx, dy en píxeles. */
  drag(dx, dy) {
    this.yaw -= dx * 0.0042;
    this.pitch = clamp(this.pitch + dy * 0.0032, this.minPitch, this.maxPitch);
    this._idle = 0;
  }

  zoom(delta) {
    this.distance = clamp(this.distance + delta * 0.02, this.minDistance, this.maxDistance);
    this._idle = 0;
  }

  pinch(scaleDelta) {
    this.distance = clamp(this.distance / scaleDelta, this.minDistance, this.maxDistance);
    this._idle = 0;
  }

  /** Vuela hacia un ángulo/distancia deseados (usado al saltar de sector). */
  flyTo(yaw, pitch, distance, instant = false) {
    if (instant) {
      this.yaw = this.viewYaw = yaw;
      this.pitch = this.viewPitch = pitch;
      this.distance = this.viewDistance = distance;
      return;
    }
    // objetivos interpolados por update()
    this.yaw = yaw;
    this.pitch = clamp(pitch, this.minPitch, this.maxPitch);
    this.distance = clamp(distance, this.minDistance, this.maxDistance);
    this._idle = 0;
  }

  update(dt) {
    this._idle += dt;
    if (this._idle > 3 && !this.reduced) {
      this.yaw += this.autoSpin * dt;
    }
    const k = 1 - Math.pow(0.0009, dt);
    this.viewYaw = lerpAngle(this.viewYaw, this.yaw, k);
    this.viewPitch = lerp(this.viewPitch, this.pitch, k);
    this.viewDistance = lerp(this.viewDistance, this.distance, k);
    return this;
  }

  position() {
    const cp = Math.cos(this.viewPitch);
    const x = Math.sin(this.viewYaw) * cp * this.viewDistance;
    const y = Math.sin(this.viewPitch) * this.viewDistance;
    const z = Math.cos(this.viewYaw) * cp * this.viewDistance;
    return [x, y, z];
  }

  projection() {
    if (this._dirtyProj) {
      perspective(this._proj, (this.fov * Math.PI) / 180, this.aspect, 0.1, 400);
      this._dirtyProj = false;
    }
    return this._proj;
  }

  viewMatrix() {
    const p = this.position();
    lookAt(this._view, p, this.target, [0, 1, 0]);
    return this._view;
  }

  /** Nueva semilla de ángulo al girar el mapa (evita costuras). */
  normalize() {
    this.yaw = ((this.yaw % TAU) + TAU) % TAU;
    this.viewYaw = ((this.viewYaw % TAU) + TAU) % TAU;
  }
}

function lerpAngle(a, b, t) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}

/* ---------- matriz 4x4 ---------- */

export function perspective(out, fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function lookAt(out, eye, center, up) {
  let zx = eye[0] - center[0];
  let zy = eye[1] - center[1];
  let zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;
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

/** Multiplicación proj*view para shaders que quieren una sola matriz. */
export function multiply(out, a, b) {
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = s;
    }
  }
  return out;
}
