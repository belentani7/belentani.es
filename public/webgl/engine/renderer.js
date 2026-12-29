// Bucle de render con pausa, DPR limitado, FPS medio y respeto a prefers-reduced-motion.

import { clamp } from './math.js';

export const QUALITY_LEVELS = ['auto', 'alto', 'balanceado', 'eco'];

export const QUALITY_CONFIG = {
  auto: { label: 'Auto', dprMax: 1.5, adaptive: true },
  alto: { label: 'Alto', dprMax: 2, adaptive: false },
  balanceado: { label: 'Balanceado', dprMax: 1.5, adaptive: false },
  eco: { label: 'ECO', dprMax: 1, adaptive: false },
};

export function normalizeQuality(value) {
  return QUALITY_LEVELS.includes(value) ? value : 'auto';
}

export class Renderer {
  constructor(options = {}) {
    this.canvas = options.canvas;
    this.gl = options.gl;
    this.camera = options.camera || null;
    this.onStats = options.onStats || null;
    this.onError = options.onError || null;

    this.quality = normalizeQuality(options.quality);
    this.reducedMotion = Boolean(options.reducedMotion);
    this.adaptiveScale = 1;

    this.scene = null;
    this.paused = false;
    this.destroyed = false;
    this.visible = true;
    this.needsRender = false;

    this.time = 0;
    this.fps = 60;
    this.frameCount = 0;
    this.windowTime = 0;
    this.rafId = 0;
    this.lastTimestamp = 0;
    this.frameIndex = 0;
    this.dpr = 1;
    this.width = 1;
    this.height = 1;

    this.frame = this.frame.bind(this);
    this.handleVisibility = this.handleVisibility.bind(this);
    this.handleResize = this.handleResize.bind(this);
  }

  get animating() {
    return !this.paused && !this.reducedMotion;
  }

  get config() {
    return QUALITY_CONFIG[this.quality] || QUALITY_CONFIG.balanceado;
  }

  targetDpr() {
    const device = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
    const cap = Math.min(device, this.config.dprMax);
    return this.config.adaptive ? cap * this.adaptiveScale : cap;
  }

  resize() {
    const canvas = this.canvas;
    if (!canvas) return false;
    const cssWidth = Math.max(1, Math.round(canvas.clientWidth || canvas.width || 1));
    const cssHeight = Math.max(1, Math.round(canvas.clientHeight || canvas.height || 1));
    const dpr = clamp(this.targetDpr(), 0.5, 3);
    const width = Math.max(1, Math.round(cssWidth * dpr));
    const height = Math.max(1, Math.round(cssHeight * dpr));
    this.dpr = dpr;
    this.width = width;
    this.height = height;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    return true;
  }

  handleResize() {
    this.resize();
    this.requestRender();
  }

  handleVisibility() {
    this.visible = typeof document === 'undefined' ? true : document.visibilityState === 'visible';
    if (this.visible) {
      this.lastTimestamp = 0;
      this.requestRender();
    } else if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  start() {
    if (this.destroyed) return this;
    this.resize();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibility);
    }
    if (typeof ResizeObserver !== 'undefined' && this.canvas) {
      this.observer = new ResizeObserver(this.handleResize);
      this.observer.observe(this.canvas);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.handleResize);
    }
    this.needsRender = true;
    this.schedule();
    return this;
  }

  schedule() {
    if (this.destroyed || !this.visible || this.rafId) return;
    if (this.paused) return;
    if (!this.animating && !this.needsRender) return;
    this.rafId = requestAnimationFrame(this.frame);
  }

  requestRender() {
    this.needsRender = true;
    this.schedule();
  }

  frame(timestamp) {
    this.rafId = 0;
    if (this.destroyed) return;

    const previous = this.lastTimestamp;
    this.lastTimestamp = timestamp;
    const raw = previous ? (timestamp - previous) / 1000 : 0.016;
    const dt = clamp(Number.isFinite(raw) ? raw : 0.016, 0, 0.05);

    if (this.animating) this.time += dt;
    if (!this.animating) this.needsRender = false;

    this.frameIndex += 1;
    if (this.frameIndex % 30 === 0) this.checkCanvasSize();
    if (this.animating) this.measure(dt);

    this.drawFrame(dt);
    this.schedule();
  }

  checkCanvasSize() {
    const canvas = this.canvas;
    if (!canvas) return;
    const cssWidth = Math.max(1, Math.round(canvas.clientWidth || 1));
    const cssHeight = Math.max(1, Math.round(canvas.clientHeight || 1));
    const dpr = clamp(this.targetDpr(), 0.5, 3);
    if (Math.abs(dpr - this.dpr) > 0.02) {
      this.resize();
      return;
    }
    if (Math.abs(cssWidth * dpr - canvas.width) > 2 || Math.abs(cssHeight * dpr - canvas.height) > 2) {
      this.resize();
    }
  }

  measure(dt) {
    if (dt <= 0) return;
    this.fps = this.fps * 0.9 + (1 / dt) * 0.1;
    this.windowTime += dt;
    this.frameCount += 1;
    if (this.windowTime < 0.5) return;

    const average = this.frameCount / this.windowTime;
    this.windowTime = 0;
    this.frameCount = 0;

    if (this.config.adaptive) this.adapt(average);
    if (this.onStats) {
      this.onStats({
        fps: Math.round(this.fps),
        average: Math.round(average),
        dpr: Number(this.dpr.toFixed(2)),
        quality: this.quality,
        width: this.width,
        height: this.height,
      });
    }
  }

  // Calidad Auto: si la media baja de 45 FPS se reduce la densidad de píxeles (mín. 60 %).
  adapt(average) {
    if (average < 45 && this.adaptiveScale > 0.6) {
      this.adaptiveScale = Math.max(0.6, this.adaptiveScale * 0.85);
      this.resize();
      this.requestRender();
    } else if (average > 58 && this.adaptiveScale < 1) {
      this.adaptiveScale = Math.min(1, this.adaptiveScale * 1.08);
      this.resize();
    }
  }

  drawFrame(dt) {
    const gl = this.gl;
    if (!gl) return;
    gl.viewport(0, 0, this.width, this.height);
    const scene = this.scene;
    if (!scene || typeof scene.render !== 'function') {
      gl.clearColor(0.02, 0.025, 0.06, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      return;
    }
    try {
      scene.render({
        time: this.time,
        dt,
        width: this.width,
        height: this.height,
        aspect: this.width / this.height,
        dpr: this.dpr,
        camera: this.camera,
        reducedMotion: this.reducedMotion,
      });
    } catch (error) {
      this.fail(error);
    }
  }

  fail(error) {
    this.paused = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.onError) this.onError(error);
  }

  setScene(scene) {
    if (this.scene && typeof this.scene.dispose === 'function') {
      try {
        this.scene.dispose();
      } catch (error) {
        /* el descarte no debe impedir el cambio de escena */
      }
    }
    this.scene = scene || null;
    this.time = 0;
    this.lastTimestamp = 0;
    this.needsRender = true;
    this.schedule();
    return this;
  }

  setPaused(paused) {
    const next = Boolean(paused);
    if (this.paused === next) return this;
    this.paused = next;
    if (next) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.onStats) {
        this.onStats({ fps: 0, average: 0, dpr: Number(this.dpr.toFixed(2)), quality: this.quality, width: this.width, height: this.height, paused: true });
      }
    } else {
      this.lastTimestamp = 0;
      this.needsRender = true;
      this.schedule();
    }
    return this;
  }

  setReducedMotion(reduced) {
    this.reducedMotion = Boolean(reduced);
    if (this.reducedMotion && this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.needsRender = true;
    this.schedule();
    return this;
  }

  setQuality(value) {
    const next = normalizeQuality(value);
    if (next === this.quality) {
      this.requestRender();
      return this;
    }
    this.quality = next;
    this.adaptiveScale = 1;
    this.resize();
    if (this.scene && typeof this.scene.setQuality === 'function') {
      try {
        this.scene.setQuality(next, this.dpr);
      } catch (error) {
        this.fail(error);
      }
    }
    this.requestRender();
    return this;
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibility);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.handleResize);
    }
    if (this.scene && typeof this.scene.dispose === 'function') {
      try {
        this.scene.dispose();
      } catch (error) {
        /* nada que hacer al cerrar */
      }
    }
    this.scene = null;
  }
}
