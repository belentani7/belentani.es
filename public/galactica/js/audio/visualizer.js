/**
 * BELENTANI · GALÁCTICA — audio/visualizer.js
 * Visualizador 2D del estudio: anillos orbitales alimentados por el
 * analizador. Se auto-pausa cuando el estudio está cerrado.
 */

import { TAU } from '../mathx.js';

export class Visualizer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.engine = engine;
    this.ctx2d = canvas.getContext('2d');
    this.running = false;
    this._raf = 0;
    this._dpr = 1;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const r = this.canvas.getBoundingClientRect();
    this._dpr = dpr;
    this.canvas.width = Math.max(2, Math.round(r.width * dpr));
    this.canvas.height = Math.max(2, Math.round(r.height * dpr));
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this._raf = requestAnimationFrame(loop);
      this.draw();
    };
    loop();
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  draw() {
    const c = this.ctx2d;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const levels = this.engine ? this.engine.levels : { bass: 0, mid: 0, treble: 0, level: 0 };
    const data = this.engine ? this.engine.spectrum : null;

    c.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const base = Math.min(w, h) * 0.16;

    // anillos que respiran con las bandas
    const rings = [
      { r: base * (1 + levels.bass * 0.9), color: '255, 45, 77', a: 0.55 },
      { r: base * (1.7 + levels.mid * 0.9), color: '164, 136, 247', a: 0.5 },
      { r: base * (2.4 + levels.treble * 0.9), color: '124, 242, 196', a: 0.45 },
    ];
    for (const { r, color, a } of rings) {
      c.beginPath();
      c.arc(cx, cy, Math.max(2, r), 0, TAU);
      c.strokeStyle = `rgba(${color}, ${a})`;
      c.lineWidth = 1.6 * this._dpr;
      c.stroke();
    }

    // espectro radial
    if (data && data.length) {
      const bins = 64;
      const step = Math.floor(data.length / bins);
      c.beginPath();
      for (let i = 0; i <= bins; i++) {
        const v = data[(i % bins) * step] / 255;
        const ang = (i / bins) * TAU;
        const rr = base * 2.9 * (0.55 + v * 0.75);
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.strokeStyle = 'rgba(242, 238, 252, 0.5)';
      c.lineWidth = 1.1 * this._dpr;
      c.stroke();
    }

    // núcleo
    const glow = c.createRadialGradient(cx, cy, 0, cx, cy, base * 1.2);
    glow.addColorStop(0, `rgba(233, 233, 244, ${0.5 + levels.level * 0.5})`);
    glow.addColorStop(1, 'rgba(233, 233, 244, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(cx, cy, base * 1.2, 0, TAU);
    c.fill();
  }

  dispose() {
    this.stop();
  }
}
