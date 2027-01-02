/**
 * BELENTANI · GALÁCTICA — ui/studio-ui.js
 * Estudio Alien: laboratorio musical generativo estilo Suno, 100% local.
 * Prompt → arreglo determinista → reproducción con secuenciador look-ahead
 * → mezcla por pistas → exportación WAV offline. Sin API, sin registro.
 */

import { CONFIG } from '../config.js';
import { generateArrangement, PROMPT_CHIPS, analyzePrompt } from '../audio/prompts.js';
import { SCALES, SCALE_KEYS, chordLabel, setTuningRatio, getTuningRatio } from '../audio/theory.js';
import { bufferToWavBlob, downloadBlob, fileNameFor } from '../audio/exporter.js';
import { Visualizer } from '../audio/visualizer.js';
import { TRACKS } from '../audio/sequencer.js';

const TRACK_LABELS = {
  bass: 'Bajo sub',
  kick: 'Bombo',
  snare: 'Caja',
  hat: 'Hi-hat',
  pad: 'Pad',
  arp: 'Arpegio',
  lead: 'Lead FM',
  vox: 'Voz alien',
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class StudioUI {
  /**
   * @param {HTMLElement} root contenedor
   * @param {import('../audio/audio-engine.js').AudioEngine} engine
   * @param {{onClose?: Function}} hooks
   */
  constructor(root, engine, hooks = {}) {
    this.root = root;
    this.engine = engine;
    this.hooks = hooks;
    this.arrangement = null;
    this.prompt = 'trap-soul oscuro · traición cósmica';
    this.bpm = CONFIG.MUSIC.BPM;
    this.scaleKey = 'fsharp-minor';
    this.variation = 0;
    this.gainPerTrack = {};
    this.exporting = false;
    this.nodes = {};
    this._build();
    this._restore();
  }

  _build() {
    const el = document.createElement('section');
    el.className = 'galactica-studio';
    el.innerHTML = `
      <header class="galactica-studio__head">
        <h2 class="galactica-studio__title">ESTUDIO <em>ALIEN</em></h2>
        <span class="galactica-studio__badge">sin clave api · 100% local · ilimitado</span>
        <span class="galactica-studio__badge" data-scale-badge>fa# menor</span>
        <button class="galactica-btn galactica-btn--ghost" data-close style="margin-left:auto" aria-label="Cerrar estudio">✕ Cerrar</button>
      </header>
      <div class="galactica-studio__body">
        <div class="galactica-studio__grid">
          <div class="galactica-card">
            <h3>01 · PROMPT <small>describe el sonido; el enjambre compone</small></h3>
            <textarea class="galactica-prompt" data-prompt spellcheck="false"
              placeholder="Ej.: trap-soul oscuro con voz alienígena, cine y oro"></textarea>
            <div class="galactica-chips" data-chips></div>
            <div class="galactica-row">
              <label for="gs-bpm">BPM</label>
              <input id="gs-bpm" type="range" min="60" max="110" step="1" data-bpm />
              <output data-bpm-out>76</output>
            </div>
            <div class="galactica-row">
              <label for="gs-scale">ESCALA</label>
              <select id="gs-scale" data-scale></select>
            </div>
            <div class="galactica-transport">
              <button class="galactica-btn galactica-btn--alien galactica-btn--play" data-generate>⟳ Generar arreglo</button>
              <button class="galactica-btn galactica-btn--play" data-play disabled>▶ Reproducir</button>
              <button class="galactica-btn galactica-btn--ghost" data-variation>Variación 1</button>
            </div>
            <div class="galactica-sections" data-sections></div>
          </div>

          <div class="galactica-card">
            <h3>02 · MONITOR <small>analizador en vivo</small></h3>
            <canvas class="galactica-viz" data-viz></canvas>
            <div class="galactica-row">
              <span>NIVEL</span>
              <div class="galactica-meter" data-meter><i></i></div>
            </div>
            <div class="galactica-row">
              <label for="gs-master">MASTER</label>
              <input id="gs-master" type="range" min="-30" max="0" step="1" value="-9" data-master />
              <output data-master-out>-9dB</output>
            </div>
            <div class="galactica-row">
              <label for="gs-delay">DELAY</label>
              <input id="gs-delay" type="range" min="0" max="100" step="1" value="30" data-delay />
            </div>
            <div class="galactica-row">
              <label for="gs-reverb">REVERB</label>
              <input id="gs-reverb" type="range" min="0" max="100" step="1" value="34" data-reverb />
            </div>
            <div class="galactica-transport">
              <button class="galactica-btn" data-export>⤓ Exportar mezcla</button>
              <button class="galactica-btn galactica-btn--ghost" data-save>Guardar</button>
              <button class="galactica-btn galactica-btn--ghost" data-load>Cargar</button>
              <button class="galactica-btn galactica-btn--alien" data-t8d title="Sonido 8D orbital HRTF">◉ 8D</button>
              <button class="galactica-btn galactica-btn--alien" data-t432 title="Afinación 432 Hz — Protocolo Omega ZION">♪ 432</button>
            </div>
            <p class="galactica-boot__note" data-status>genera un arreglo para empezar · cánon: Fa# menor · 76 BPM</p>
          </div>
        </div>

        <div class="galactica-card">
          <h3>03 · MEZCLADOR <small>volumen por pista</small></h3>
          <div class="galactica-mixer" data-mixer></div>
        </div>
      </div>
    `;
    this.root.appendChild(el);
    this.nodes.el = el;
    this.nodes.prompt = el.querySelector('[data-prompt]');
    this.nodes.chips = el.querySelector('[data-chips]');
    this.nodes.bpm = el.querySelector('[data-bpm]');
    this.nodes.bpmOut = el.querySelector('[data-bpm-out]');
    this.nodes.scale = el.querySelector('[data-scale]');
    this.nodes.scaleBadge = el.querySelector('[data-scale-badge]');
    this.nodes.generate = el.querySelector('[data-generate]');
    this.nodes.play = el.querySelector('[data-play]');
    this.nodes.variation = el.querySelector('[data-variation]');
    this.nodes.sections = el.querySelector('[data-sections]');
    this.nodes.viz = el.querySelector('[data-viz]');
    this.nodes.meter = el.querySelector('[data-meter] i');
    this.nodes.master = el.querySelector('[data-master]');
    this.nodes.masterOut = el.querySelector('[data-master-out]');
    this.nodes.delay = el.querySelector('[data-delay]');
    this.nodes.reverb = el.querySelector('[data-reverb]');
    this.nodes.export = el.querySelector('[data-export]');
    this.nodes.status = el.querySelector('[data-status]');
    this.nodes.mixer = el.querySelector('[data-mixer]');

    // chips
    PROMPT_CHIPS.forEach((chip) => {
      const b = document.createElement('button');
      b.className = 'galactica-chip';
      b.textContent = chip;
      b.addEventListener('click', () => {
        this.prompt = chip;
        this.nodes.prompt.value = chip;
        this._generate();
      });
      this.nodes.chips.appendChild(b);
    });

    // escalas
    SCALE_KEYS.forEach((k) => {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = SCALES[k].name;
      this.nodes.scale.appendChild(o);
    });

    // mezclador
    TRACKS.forEach((t) => {
      const strip = document.createElement('div');
      strip.className = 'galactica-strip';
      strip.dataset.track = t;
      strip.innerHTML = `
        <span class="galactica-strip__name">${esc(TRACK_LABELS[t] || t)}</span>
        <input type="range" min="0" max="100" step="1" value="100" aria-label="Volumen de ${esc(TRACK_LABELS[t] || t)}" />
        <div class="galactica-strip__led"><i></i></div>
      `;
      const input = strip.querySelector('input');
      input.addEventListener('input', () => {
        this.gainPerTrack[t] = Number(input.value) / 100;
        strip.dataset.muted = Number(input.value) === 0 ? 'true' : 'false';
      });
      this.gainPerTrack[t] = 1;
      this.nodes.mixer.appendChild(strip);
    });

    // eventos
    this.nodes.prompt.addEventListener('change', () => {
      this.prompt = this.nodes.prompt.value.trim();
    });
    this.nodes.bpm.addEventListener('input', () => {
      this.bpm = Number(this.nodes.bpm.value);
      this.nodes.bpmOut.textContent = String(this.bpm);
    });
    this.nodes.scale.addEventListener('change', () => {
      this.scaleKey = this.nodes.scale.value;
    });
    this.nodes.generate.addEventListener('click', () => this._generate());
    this.nodes.play.addEventListener('click', () => this._togglePlay());
    this.nodes.variation.addEventListener('click', () => {
      this.variation = (this.variation + 1) % 8;
      this.nodes.variation.textContent = `Variación ${this.variation + 1}`;
      this._generate();
    });
    this.nodes.master.addEventListener('input', () => {
      const db = Number(this.nodes.master.value);
      this.nodes.masterOut.textContent = db + 'dB';
      this.engine.setVolumeDb(db);
    });
    this.nodes.delay.addEventListener('input', () => this._setSend('delaySend', this.nodes.delay));
    this.nodes.reverb.addEventListener('input', () => this._setSend('reverbSend', this.nodes.reverb));
    this.nodes.export.addEventListener('click', () => this._export());
    el.querySelector('[data-close]').addEventListener('click', () => this.close());
    el.querySelector('[data-save]').addEventListener('click', () => this._save());
    el.querySelector('[data-load]').addEventListener('click', () => this._restore(true));

    // 8D orbital + afinación 432 Hz (Protocolo Omega ZION)
    const t8d = el.querySelector('[data-t8d]');
    t8d.addEventListener('click', async () => {
      const on = await this.engine.set8D(!this.engine.eightD);
      t8d.textContent = on ? '◉ 8D ✓' : '◉ 8D';
      t8d.classList.toggle('galactica-btn--red', on);
      this.nodes.status.textContent = on ? 'sonido 8D orbital: la mezcla gira alrededor del oyente (HRTF)' : '8D apagado';
    });
    const t432 = el.querySelector('[data-t432]');
    t432.addEventListener('click', () => {
      const on = getTuningRatio() === 1;
      setTuningRatio(on ? 432 / 440 : 1);
      t432.textContent = on ? '♪ 432 ✓' : '♪ 432';
      t432.classList.toggle('galactica-btn--red', on);
      this.nodes.status.textContent = on
        ? 'afinación 432 Hz — Protocolo Omega ZION (afecta a las próximas notas programadas)'
        : 'afinación 440 Hz estándar';
    });

    this.visualizer = new Visualizer(this.nodes.viz, this.engine);
  }

  _setSend(name, input) {
    const b = this.engine.buses;
    if (b) b[name].gain.value = Number(input.value) / 100;
  }

  async _generate() {
    // el secuenciador existe tras desbloquear el contexto (creación lazy)
    await this.engine.unlock();
    if (!this.engine.sequencer) return;
    this.arrangement = generateArrangement(this.prompt, {
      variation: this.variation,
      bpm: this.bpm,
      scaleKey: this.scaleKey === 'auto' ? null : this.scaleKey,
    });
    this.engine.sequencer.load(this.arrangement);
    const seq = this.engine.sequencer;
    seq.onSection = (section) => this._highlightSection(section);
    seq.onEnd = () => this._setPlaying(false);
    this._renderSections();
    const profile = analyzePrompt(this.prompt);
    this.nodes.scale.value = this.arrangement.scaleKey;
    this.nodes.bpm.value = String(this.arrangement.bpm);
    this.nodes.bpmOut.textContent = String(this.arrangement.bpm);
    this.nodes.scaleBadge.textContent = `${SCALES[this.arrangement.scaleKey].name.split('(')[0].trim()} · ${this.arrangement.bpm} BPM`;
    this.nodes.status.textContent = `arreglo listo: ${this.arrangement.totalBars} compases ≈ ${Math.round(this.arrangement.totalSeconds())}s · semilla ${this.arrangement.seed.toString(16)} · estilo: ${profile.tags.join(', ')}`;
    this.nodes.play.disabled = false;
    this._setPlaying(false);
  }

  _renderSections() {
    if (!this.arrangement) return;
    this.nodes.sections.innerHTML = '';
    this.arrangement.sections.forEach((s) => {
      const row = document.createElement('div');
      row.className = 'galactica-section-row';
      row.dataset.section = String(s.index);
      const firstChord = chordLabel(s.chords[0]);
      const tracks = Object.keys(s.patterns).map((t) => TRACK_LABELS[t] || t).join('·');
      row.innerHTML = `<span>${esc(s.name)}</span><span>${esc(firstChord)}</span><small>${s.bars}c · ${esc(tracks)}</small>`;
      this.nodes.sections.appendChild(row);
    });
  }

  _highlightSection(section) {
    [...this.nodes.sections.children].forEach((row) => {
      row.dataset.playing = Number(row.dataset.section) === section.index ? 'true' : 'false';
    });
  }

  async _togglePlay() {
    const ok = await this.engine.unlock();
    if (!ok) {
      this.nodes.status.textContent = 'Web Audio no disponible en este navegador';
      return;
    }
    const seq = this.engine.sequencer;
    if (!seq.playing) {
      if (!this.arrangement) this._generate();
      if (seq.step >= seq.totalSteps) seq.seekTo(0);
      this.engine.stopDrone();
      seq.play(seq.step);
      this._setPlaying(true);
    } else {
      seq.stop();
      this._setPlaying(false);
    }
  }

  _setPlaying(on) {
    this.nodes.play.textContent = on ? '■ Detener' : '▶ Reproducir';
    this.nodes.play.classList.toggle('galactica-btn--red', on);
    if (on) this.visualizer.start();
    this._vizPaused = !on;
  }

  async _export() {
    if (this.exporting) return;
    if (!this.arrangement) this._generate();
    const ok = await this.engine.unlock();
    if (!ok) return;
    this.exporting = true;
    const btn = this.nodes.export;
    const original = btn.textContent;
    btn.disabled = true;
    try {
      btn.textContent = 'Renderizando… 0%';
      const buffer = await this.engine.sequencer.renderOffline((pct) => {
        btn.textContent = `Renderizando… ${pct}%`;
      });
      btn.textContent = 'Empaquetando…';
      const blob = bufferToWavBlob(buffer);
      downloadBlob(blob, fileNameFor(this.prompt, this.variation));
      this.nodes.status.textContent = `mezcla exportada (${Math.round(blob.size / 1024)} KB) · nunca salió de tu dispositivo`;
    } catch (err) {
      console.error('[galactica] export falló:', err);
      this.nodes.status.textContent = 'exportación falló: ' + (err && err.message ? err.message : 'error desconocido');
    } finally {
      this.exporting = false;
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  _save() {
    try {
      const data = {
        prompt: this.prompt,
        bpm: this.bpm,
        scaleKey: this.scaleKey,
        variation: this.variation,
        gains: this.gainPerTrack,
      };
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
      this.nodes.status.textContent = 'sesión guardada en este dispositivo';
    } catch {
      this.nodes.status.textContent = 'no se pudo guardar (almacenamiento no disponible)';
    }
  }

  _restore(notify = false) {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) {
        this.nodes.prompt.value = this.prompt;
        this.nodes.bpm.value = String(this.bpm);
        this.nodes.bpmOut.textContent = String(this.bpm);
        this.nodes.scale.value = this.scaleKey;
        return;
      }
      const data = JSON.parse(raw);
      this.prompt = data.prompt || this.prompt;
      this.bpm = data.bpm || this.bpm;
      this.scaleKey = data.scaleKey || this.scaleKey;
      this.variation = data.variation || 0;
      this.nodes.prompt.value = this.prompt;
      this.nodes.bpm.value = String(this.bpm);
      this.nodes.bpmOut.textContent = String(this.bpm);
      this.nodes.scale.value = this.scaleKey;
      this.nodes.variation.textContent = `Variación ${this.variation + 1}`;
      if (data.gains) {
        Object.entries(data.gains).forEach(([t, v]) => {
          this.gainPerTrack[t] = v;
          const strip = this.nodes.mixer.querySelector(`[data-track="${t}"] input`);
          if (strip) strip.value = String(Math.round(v * 100));
        });
      }
      if (notify) this.nodes.status.textContent = 'sesión restaurada';
    } catch {
      if (notify) this.nodes.status.textContent = 'no se pudo restaurar la sesión';
    }
  }

  open() {
    this.nodes.el.dataset.open = 'true';
    this.visualizer.resize();
    if (!this.arrangement) this._generate();
    this.visualizer.start();
  }

  close() {
    this.nodes.el.dataset.open = 'false';
    if (this.engine.sequencer && this.engine.sequencer.playing) {
      this.engine.sequencer.stop();
      this._setPlaying(false);
    }
    this.visualizer.stop();
    this.hooks.onClose && this.hooks.onClose();
  }

  get isOpen() {
    return this.nodes.el && this.nodes.el.dataset.open === 'true';
  }

  /** Pinta el medidor de nivel una vez por frame (llamado por main). */
  tickMeter() {
    if (!this.isOpen || !this.nodes.meter) return;
    const l = this.engine.levels;
    this.nodes.meter.style.width = `${Math.min(100, l.level * 130)}%`;
  }

  dispose() {
    if (this.engine.sequencer) this.engine.sequencer.dispose();
    if (this.visualizer) this.visualizer.dispose();
    if (this.nodes.el) this.nodes.el.remove();
    this.nodes = {};
  }
}
