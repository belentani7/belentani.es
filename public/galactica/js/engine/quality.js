/**
 * BELENTANI · GALÁCTICA — engine/quality.js
 * Gobernador de calidad inspirado en webgl-uhd620-governor.ts del shell:
 * detecta GPU, elige nivel de partículas, aplica DPR ≤ 1.25, sin MSAA,
 * pausa cuando la pestaña o el lienzo no son visibles y degrada si el
 * frame time sostenido supera el presupuesto.
 */

import { CONFIG } from '../config.js';

const BUDGET_MS = 17.5; // ~57 fps de presupuesto; degradar si se supera sostenidamente

export class QualityGovernor {
  constructor(glCore) {
    this.glCore = glCore;
    this.tier = 'high';
    this.particles = CONFIG.QUALITY.PARTICLES_TIER_HIGH;
    this.fps = 60;
    this._slowFrames = 0;
    this._frames = 0;
    this._acc = 0;
    this.degraded = false;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this._classify();
  }

  _classify() {
    const label = this.glCore ? this.glCore.gpuLabel() : 'desconocida';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator.deviceMemory || navigator.deviceMemory === 0) ? navigator.deviceMemory : (navigator.userLanguage ? 4 : 4);

    if (this.reducedMotion) {
      this.tier = 'low';
    } else if (label === 'discreta' || label === 'apple') {
      this.tier = cores >= 8 ? 'high' : 'mid';
    } else if (label === 'intel-integrada' || label === 'movil') {
      this.tier = cores >= 8 && mem >= 4 ? 'mid' : 'low';
    } else {
      this.tier = cores >= 6 ? 'mid' : 'low';
    }

    this._applyTier();
  }

  _applyTier() {
    const q = CONFIG.QUALITY;
    this.particles =
      this.tier === 'high' ? q.PARTICLES_TIER_HIGH : this.tier === 'mid' ? q.PARTICLES_TIER_MID : q.PARTICLES_TIER_LOW;
    if (this.reducedMotion) this.particles = Math.min(this.particles, q.PARTICLES_TIER_LOW);
  }

  /** Llamado cada frame con el delta en ms. Degrada con hysteresis. */
  sample(deltaMs) {
    this._frames++;
    this._acc += deltaMs;
    if (this._acc >= 1000) {
      this.fps = Math.round((this._frames * 1000) / this._acc);
      this._frames = 0;
      this._acc = 0;
    }
    if (deltaMs > BUDGET_MS) this._slowFrames++;
    else this._slowFrames = Math.max(0, this._slowFrames - 2);

    if (this._slowFrames > 90 && this.tier !== 'low') {
      this.tier = this.tier === 'high' ? 'mid' : 'low';
      this._applyTier();
      this._slowFrames = 0;
      this.degraded = true;
      return true; // avisa al mundo para reconstruir con menos partículas
    }
    return false;
  }

  label() {
    return `${this.tier}·${this.fps}fps`;
  }
}

/**
 * Visibilidad: pausa el render cuando la pestaña se oculta o el lienzo
 * sale de pantalla (patrón del repo: IntersectionObserver + visibilitychange).
 */
export class VisibilityGate {
  constructor(canvas) {
    this.visible = true;
    this.inViewport = true;
    this._listeners = new Set();

    document.addEventListener('visibilitychange', () => {
      this.visible = !document.hidden;
      this._emit();
    });

    if ('IntersectionObserver' in window) {
      this._io = new IntersectionObserver(
        (entries) => {
          this.inViewport = entries.some((e) => e.isIntersecting);
          this._emit();
        },
        { threshold: 0.01 }
      );
      this._io.observe(canvas);
    }
  }

  get active() {
    return this.visible && this.inViewport;
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit() {
    this._listeners.forEach((fn) => fn(this.active));
  }

  dispose() {
    if (this._io) this._io.disconnect();
    this._listeners.clear();
  }
}
