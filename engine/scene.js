// Cámara orbital con puntero, rueda y teclado. No toca WebGL: solo produce matrices.

import { clamp, degToRad, identity, lookAt, multiply, orbitEye, perspective } from './math.js';

export const DEFAULT_CAMERA = {
  target: [0, 0, 0],
  distance: 12,
  azimuth: 0.6,
  elevation: 0.35,
  fov: degToRad(50),
  near: 0.1,
  far: 400,
  minDistance: 3,
  maxDistance: 60,
  minElevation: -0.35,
  maxElevation: 1.35,
};

export class OrbitCamera {
  constructor(options = {}) {
    const config = { ...DEFAULT_CAMERA, ...options };
    this.target = [...config.target];
    this.distance = config.distance;
    this.azimuth = config.azimuth;
    this.elevation = config.elevation;
    this.fov = config.fov;
    this.near = config.near;
    this.far = config.far;
    this.minDistance = config.minDistance;
    this.maxDistance = config.maxDistance;
    this.minElevation = config.minElevation;
    this.maxElevation = config.maxElevation;

    this.position = [0, 0, 0];
    this.view = identity();
    this.onChange = null;
    this.defaults = { ...config, target: [...config.target] };
    this.element = null;
    this.pointer = null;
    this.listeners = [];

    this.update();
  }

  applyPreset(preset = {}) {
    const config = { ...this.defaults, ...preset };
    this.target = [...config.target];
    this.distance = clamp(config.distance, this.minDistance, this.maxDistance);
    this.azimuth = config.azimuth;
    this.elevation = clamp(config.elevation, this.minElevation, this.maxElevation);
    this.fov = config.fov;
    this.near = config.near;
    this.far = config.far;
    this.update();
  }

  reset() {
    this.applyPreset({});
  }

  update() {
    this.distance = clamp(this.distance, this.minDistance, this.maxDistance);
    this.elevation = clamp(this.elevation, this.minElevation, this.maxElevation);
    this.position = orbitEye(this.target, this.distance, this.azimuth, this.elevation);
    this.view = lookAt(this.position, this.target, [0, 1, 0]);
    return this;
  }

  orbit(deltaAzimuth, deltaElevation) {
    this.azimuth += deltaAzimuth;
    this.elevation += deltaElevation;
    this.update();
    if (this.onChange) this.onChange();
  }

  zoom(factor) {
    this.distance *= factor;
    this.update();
    if (this.onChange) this.onChange();
  }

  pan(deltaX, deltaY) {
    // Desplazamiento lateral en el plano de la cámara (flechas + Mayús).
    const cos = Math.cos(this.azimuth);
    const sin = Math.sin(this.azimuth);
    this.target[0] += deltaX * cos - deltaY * sin;
    this.target[2] -= deltaX * sin + deltaY * cos;
    this.update();
    if (this.onChange) this.onChange();
  }

  projection(aspect) {
    return perspective(this.fov, aspect, this.near, this.far);
  }

  viewProjection(aspect) {
    return multiply(this.projection(aspect), this.view);
  }

  attach(element) {
    if (!element || this.element === element) return this;
    this.detach();
    this.element = element;

    const onPointerDown = (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      if (element.setPointerCapture) {
        try {
          element.setPointerCapture(event.pointerId);
        } catch (error) {
          /* captura opcional */
        }
      }
      element.classList.add('is-dragging');
    };

    const onPointerMove = (event) => {
      if (!this.pointer || event.pointerId !== this.pointer.id) return;
      const dx = event.clientX - this.pointer.x;
      const dy = event.clientY - this.pointer.y;
      this.pointer.x = event.clientX;
      this.pointer.y = event.clientY;
      this.orbit(-dx * 0.006, dy * 0.005);
    };

    const onPointerUp = (event) => {
      if (!this.pointer || event.pointerId !== this.pointer.id) return;
      this.pointer = null;
      element.classList.remove('is-dragging');
    };

    const onWheel = (event) => {
      event.preventDefault();
      this.zoom(Math.exp(clamp(event.deltaY, -240, 240) * 0.0014));
    };

    const onKeyDown = (event) => {
      const step = event.shiftKey ? 2.4 : 0.9;
      switch (event.key) {
        case 'ArrowLeft':
          this.orbit(-0.12, 0);
          break;
        case 'ArrowRight':
          this.orbit(0.12, 0);
          break;
        case 'ArrowUp':
          this.orbit(0, 0.09);
          break;
        case 'ArrowDown':
          this.orbit(0, -0.09);
          break;
        case '+':
        case '=':
          this.zoom(0.9);
          break;
        case '-':
        case '_':
          this.zoom(1.1);
          break;
        case 'r':
        case 'R':
          this.reset();
          break;
        default:
          return;
      }
      event.preventDefault();
      if (event.shiftKey) {
        const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        const vertical = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        this.pan(direction * step * 0.15, vertical * step * 0.15);
      }
    };

    const bindings = [
      ['pointerdown', onPointerDown],
      ['pointermove', onPointerMove],
      ['pointerup', onPointerUp],
      ['pointercancel', onPointerUp],
      ['wheel', onWheel, { passive: false }],
      ['keydown', onKeyDown],
    ];
    for (const [type, handler, options] of bindings) {
      element.addEventListener(type, handler, options);
      this.listeners.push([type, handler, options]);
    }
    return this;
  }

  detach() {
    if (!this.element) return;
    for (const [type, handler, options] of this.listeners) {
      this.element.removeEventListener(type, handler, options);
    }
    this.listeners = [];
    this.element.classList.remove('is-dragging');
    this.element = null;
    this.pointer = null;
  }
}
