/**
 * BELENTANI · GALÁCTICA — engine/loop.js
 * Bucle de render con delta acotado, muestreo del gobernador de calidad
 * y respeto estricto por prefers-reduced-motion (velocidades reducidas).
 */

import { CONFIG } from '../config.js';

export class RenderLoop {
  constructor({ onFrame, governor }) {
    this.onFrame = onFrame;
    this.governor = governor;
    this.running = false;
    this.active = true; // gate de visibilidad
    this._raf = 0;
    this._last = 0;
    this._time = 0;
    this._frame = (now) => {
      this._raf = 0;
      if (!this.running) return;
      const rawDt = (now - this._last) / 1000;
      this._last = now;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.QUALITY.MAX_DELTA_S);
      const motionScale = this.governor.reducedMotion ? 0.35 : 1;
      this._time += dt * motionScale;
      if (this.active || this.governor.reducedMotion) {
        try {
          this.onFrame(dt * motionScale, this._time, now);
        } catch (err) {
          console.error('[galactica] frame error:', err);
          this.stop();
        }
        const degraded = this.governor.sample(rawDt * 1000);
        if (degraded && this.onQualityDrop) this.onQualityDrop();
      }
      this._raf = requestAnimationFrame(this._frame);
    };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  get time() {
    return this._time;
  }

  dispose() {
    this.stop();
    this.onFrame = null;
  }
}
