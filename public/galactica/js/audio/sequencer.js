/**
 * BELENTANI · GALÁCTICA — audio/sequencer.js
 * Secuenciador con reloj look-ahead (el estándar Web Audio): programa
 * pasos con antelación usando el reloj del contexto, nunca setTimeout
 * para el sonido. El mismo plan de programación sirve para el render
 * offline (exportación de mezcla).
 */

import { CONFIG } from '../config.js';
import { midiToHz } from '../mathx.js';
import * as inst from './instruments.js';

export const TRACKS = ['bass', 'kick', 'snare', 'hat', 'pad', 'arp', 'lead', 'vox'];

export class Sequencer {
  constructor(engine) {
    this.engine = engine;
    this.arrangement = null;
    this.playing = false;
    this.step = 0;
    this.nextStepTime = 0;
    this._timer = 0;
    this.onStep = null;
    this.onSection = null;
    this._lastSection = -1;
  }

  get buses() {
    return this.engine.buses;
  }

  load(arrangement) {
    this.arrangement = arrangement;
    this.stop();
  }

  get totalSteps() {
    if (!this.arrangement) return 0;
    return this.arrangement.totalBars * CONFIG.MUSIC.STEPS_PER_BAR;
  }

  play(fromStep = 0) {
    const b = this.buses;
    if (!b || !this.arrangement) return;
    this.step = fromStep;
    this.nextStepTime = b.ctx.currentTime + 0.08;
    this._lastSection = -1;
    this.playing = true;
    this._timer = setInterval(() => this._tick(), CONFIG.MUSIC.TICK_MS);
  }

  stop() {
    this.playing = false;
    if (this._timer) clearInterval(this._timer);
    this._timer = 0;
  }

  seekTo(step) {
    this.step = Math.max(0, Math.min(step, this.totalSteps));
    if (this.playing) this.nextStepTime = this.buses.ctx.currentTime + 0.08;
  }

  _tick() {
    const b = this.buses;
    const ctx = b.ctx;
    while (this.playing && this.nextStepTime < ctx.currentTime + CONFIG.MUSIC.LOOKAHEAD_S) {
      if (this.step >= this.totalSteps) {
        this.stop();
        this.onEnd && this.onEnd();
        return;
      }
      this._scheduleStep(this.step, this.nextStepTime);
      this.nextStepTime += this.engine.stepSeconds(this.arrangement);
      this.step++;
    }
  }

  _sectionAt(globalStep) {
    const bar = Math.floor(globalStep / CONFIG.MUSIC.STEPS_PER_BAR);
    return this.arrangement.sectionAtBar(bar);
  }

  _scheduleStep(globalStep, t) {
    const arr = this.arrangement;
    const steps = CONFIG.MUSIC.STEPS_PER_BAR;
    const bar = Math.floor(globalStep / steps);
    const stepInBar = globalStep % steps;
    const section = arr.sectionAtBar(bar);
    if (!section) return;

    if (this.onSection && section.index !== this._lastSection) {
      this._lastSection = section.index;
      const cb = this.onSection;
      queueMicrotask(() => cb(section, bar));
    }
    if (this.onStep) {
      queueMicrotask(() => this.onStep(globalStep, stepInBar, bar, section));
    }

    const b = this.buses;
    const spb = this.engine.stepSeconds(arr);
    const dur = spb;
    const chord = section.chordForBar(bar);
    const energy = section.energy;
    const alien = arr.alien;

    // percusión
    if (section.has('kick')) {
      const k = section.pattern('kick', stepInBar);
      if (k) kickStep(b, t, k);
    }
    if (section.has('snare')) {
      const s = section.pattern('snare', stepInBar);
      if (s) inst.snare(b, t, { vel: s.vel, noiseBuf: this.engine.noiseBuf });
    }
    if (section.has('hat')) {
      const h = section.pattern('hat', stepInBar);
      if (h) inst.hat(b, t, { open: !!h.open, vel: h.vel, noiseBuf: this.engine.noiseBuf });
    }

    // bajo
    if (section.has('bass')) {
      const n = section.pattern('bass', stepInBar);
      if (n) {
        const rootHz = midiToHz(chord[0] - 12);
        const hz = rootHz * Math.pow(2, (n.oct || 0));
        inst.bass(b, t, dur * (n.len || 1.4), hz, { vel: n.vel * (0.7 + energy * 0.3) });
      }
    }

    // pad: acorde al inicio de compás
    if (section.has('pad') && stepInBar === 0) {
      const hzs = chord.slice(0, 4).map((m) => midiToHz(m + 12));
      inst.pad(b, t, this.engine.barSeconds(arr) * 0.98, hzs, { vel: 0.4 + energy * 0.4 });
    }

    // arpegio
    if (section.has('arp')) {
      const n = section.pattern('arp', stepInBar);
      if (n != null && n !== false) {
        const note = chord[n % chord.length] + 12;
        inst.pluck(b, t, dur * 1.6, midiToHz(note), { vel: 0.3 + energy * 0.3 });
      }
    }

    // lead FM: frases esparsas
    if (section.has('lead')) {
      const n = section.pattern('lead', stepInBar);
      if (n) {
        const note = chord[n.deg % chord.length] + (n.oct || 12);
        inst.fmLead(b, t, dur * (n.len || 2.2), midiToHz(note), { vel: n.vel });
      }
    }

    // voz alien: sílabas del enjambre
    if (section.has('vox')) {
      const n = section.pattern('vox', stepInBar);
      if (n) {
        const note = chord[n.deg % chord.length] + 12;
        inst.alienVox(b, t, dur * (n.len || 2.6), midiToHz(note), {
          vel: n.vel,
          formantScale: 0.8 + alien * 0.6,
        });
      }
    }

    // riser al final de sección de alta energía
    if (stepInBar === 0 && bar > 0) {
      const prev = arr.sectionAtBar(bar - 1);
      if (prev && prev !== section && section.energy >= 0.55) {
        inst.riser(b, t - spb * 2, this.engine.barSeconds(arr) * 2, { vel: 0.4 });
      }
    }
  }

  /** Render offline del arreglo completo → AudioBuffer. */
  async renderOffline(onProgress) {
    const arr = this.arrangement;
    if (!arr) throw new Error('sin arreglo cargado');
    const sr = 44100;
    const seconds = arr.totalSeconds() + 2.2;
    const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtor) throw new Error('OfflineAudioContext no disponible');
    const octx = new OfflineCtor(2, Math.ceil(seconds * sr), sr);
    const buses = inst.createBuses(octx, { volumeDb: CONFIG.MUSIC.MASTER_GAIN_DB });
    const noiseBuf = inst.makeNoise(octx, 1.2);

    const total = this.totalSteps;
    let lastNotified = -1;
    for (let s = 0; s < total; s++) {
      const t = 0.05 + s * (60 / arr.bpm / 4);
      this._scheduleOfflineStep(octx, buses, noiseBuf, s, t);
      const pct = Math.floor((s / total) * 100);
      if (onProgress && pct !== lastNotified) {
        lastNotified = pct;
        onProgress(pct);
      }
    }
    return octx.startRendering();
  }

  _scheduleOfflineStep(ctx, b, noiseBuf, globalStep, t) {
    const arr = this.arrangement;
    const steps = CONFIG.MUSIC.STEPS_PER_BAR;
    const bar = Math.floor(globalStep / steps);
    const stepInBar = globalStep % steps;
    const section = arr.sectionAtBar(bar);
    if (!section) return;
    const spb = 60 / arr.bpm / 4;
    const dur = spb;
    const chord = section.chordForBar(bar);
    const energy = section.energy;
    const alien = arr.alien;

    if (section.has('kick')) {
      const k = section.pattern('kick', stepInBar);
      if (k) kickStep(b, t, k);
    }
    if (section.has('snare')) {
      const s = section.pattern('snare', stepInBar);
      if (s) inst.snare(b, t, { vel: s.vel, noiseBuf });
    }
    if (section.has('hat')) {
      const h = section.pattern('hat', stepInBar);
      if (h) inst.hat(b, t, { open: !!h.open, vel: h.vel, noiseBuf });
    }
    if (section.has('bass')) {
      const n = section.pattern('bass', stepInBar);
      if (n) {
        const hz = midiToHz(chord[0] - 12) * Math.pow(2, n.oct || 0);
        inst.bass(b, t, dur * (n.len || 1.4), hz, { vel: n.vel * (0.7 + energy * 0.3) });
      }
    }
    if (section.has('pad') && stepInBar === 0) {
      inst.pad(b, t, (60 / arr.bpm) * 4 * 0.98, chord.slice(0, 4).map((m) => midiToHz(m + 12)), { vel: 0.4 + energy * 0.4 });
    }
    if (section.has('arp')) {
      const n = section.pattern('arp', stepInBar);
      if (n != null && n !== false) {
        inst.pluck(b, t, dur * 1.6, midiToHz(chord[n % chord.length] + 12), { vel: 0.3 + energy * 0.3 });
      }
    }
    if (section.has('lead')) {
      const n = section.pattern('lead', stepInBar);
      if (n) inst.fmLead(b, t, dur * (n.len || 2.2), midiToHz(chord[n.deg % chord.length] + (n.oct || 12)), { vel: n.vel });
    }
    if (section.has('vox')) {
      const n = section.pattern('vox', stepInBar);
      if (n) inst.alienVox(b, t, dur * (n.len || 2.6), midiToHz(chord[n.deg % chord.length] + 12), { vel: n.vel, formantScale: 0.8 + alien * 0.6 });
    }
  }

  dispose() {
    this.stop();
  }
}

/** Adaptador: el patrón de bombo trae su velocidad. */
function kickStep(b, t, k) {
  inst.kick(b, t, { vel: k.vel || 1 });
}
