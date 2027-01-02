/**
 * BELENTANI · GALÁCTICA — audio/audio-engine.js
 * Fachada del motor de audio: desbloqueo por gesto, buses, analizador,
 * niveles suavizados para los shaders y drone ambiental del mapa.
 * Cero red: Web Audio puro.
 */

import { CONFIG } from '../config.js';
import * as inst from './instruments.js';
import { Sequencer } from './sequencer.js';
import { create8DBus } from './spatial8d.js';

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.buses = null;
    this.noiseBuf = null;
    this.sequencer = null;
    this.analyser = null;
    this._freq = null;
    this._smooth = { bass: 0, mid: 0, treble: 0, level: 0 };
    this.muted = false;
    this.drone = null;
    this.spatial = null;
    this.eightD = false;
    this._volumeDb = CONFIG.MUSIC.MASTER_GAIN_DB;
  }

  /** Debe llamarse desde un gesto del usuario (clic/tecla). */
  async unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    this.ctx = new Ctor({ latencyHint: 'interactive' });
    this.buses = inst.createBuses(this.ctx, { volumeDb: this._volumeDb });
    this.noiseBuf = inst.makeNoise(this.ctx, 1.4);

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = CONFIG.AUDIO.ANALYSER_FFT;
    this.analyser.smoothingTimeConstant = CONFIG.AUDIO.SMOOTHING;
    this._freq = new Uint8Array(this.analyser.frequencyBinCount);
    this.buses.comp.connect(this.analyser);

    this.sequencer = new Sequencer(this);
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return true;
  }

  /** Segundos por paso de semicorchea para un arreglo dado. */
  stepSeconds(arrangement) {
    return 60 / (arrangement ? arrangement.bpm : CONFIG.MUSIC.BPM) / 4;
  }

  barSeconds(arrangement) {
    return this.stepSeconds(arrangement) * CONFIG.MUSIC.STEPS_PER_BAR;
  }

  /** Niveles suavizados 0..1 para shaders y visualizador. */
  get levels() {
    if (!this.analyser || this.muted) return this._smooth;
    this.analyser.getByteFrequencyData(this._freq);
    const f = this._freq;
    const n = f.length;
    const band = (a, b) => {
      let s = 0;
      const lo = Math.floor(a * n);
      const hi = Math.floor(b * n);
      for (let i = lo; i < hi; i++) s += f[i];
      return s / Math.max(1, (hi - lo) * 255);
    };
    const target = {
      bass: band(0, 0.09),
      mid: band(0.09, 0.35),
      treble: band(0.35, 0.8),
      level: 0,
    };
    target.level = target.bass * 0.5 + target.mid * 0.35 + target.treble * 0.15;
    const k = 0.35;
    this._smooth.bass += (target.bass - this._smooth.bass) * k;
    this._smooth.mid += (target.mid - this._smooth.mid) * k;
    this._smooth.treble += (target.treble - this._smooth.treble) * k;
    this._smooth.level += (target.level - this._smooth.level) * k;
    return this._smooth;
  }

  get spectrum() {
    return this._freq;
  }

  /** Vector [bass, mid, treble, level] para uniforms GLSL. */
  levelsVec() {
    const l = this.levels;
    return [l.bass, l.mid, l.treble, l.level];
  }

  startDrone() {
    if (!this.buses || this.drone) return;
    this.drone = inst.drone(this.buses, this.ctx.currentTime, CONFIG.MUSIC.KEY_ROOT_HZ, { vel: 0.13 });
  }

  stopDrone() {
    if (!this.drone || !this.ctx) return;
    this.drone.stop(this.ctx.currentTime + 0.8);
    this.drone = null;
  }

  setVolumeDb(db) {
    this._volumeDb = db;
    if (this.buses) this.buses.master.gain.value = inst.dBToLin(db);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.buses) {
      this.buses.master.gain.value = this.muted ? 0 : inst.dBToLin(this._volumeDb);
    }
    return this.muted;
  }

  /** Pausa total cuando la pestaña se oculta (cortesía y batería). */
  handleVisibility(hidden) {
    if (!this.ctx) return;
    if (hidden && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!hidden && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Sonido 8D: inserta (o retira) el bus HRTF orbital entre el compresor
   * maestro y la salida. El analizador se reconecta tras el reencaminado.
   */
  async set8D(on) {
    const ok = await this.unlock();
    if (!ok || !this.buses) return false;
    if (on && !this.spatial) {
      this.spatial = create8DBus(this.ctx);
    }
    this.eightD = !!on;
    const comp = this.buses.comp;
    comp.disconnect();
    if (this.eightD && this.spatial) {
      comp.connect(this.spatial.node);
      try {
        this.spatial.node.connect(this.ctx.destination);
      } catch {
        /* ya conectado */
      }
    } else {
      comp.connect(this.ctx.destination);
    }
    if (this.analyser) comp.connect(this.analyser);
    return this.eightD;
  }

  dispose() {
    if (this.sequencer) this.sequencer.dispose();
    if (this.drone) this.stopDrone();
    if (this.spatial) {
      this.spatial.dispose();
      this.spatial = null;
    }
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
    this.buses = null;
    this.analyser = null;
    this.sequencer = null;
  }
}
