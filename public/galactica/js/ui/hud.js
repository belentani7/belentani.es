/**
 * BELENTANI · GALÁCTICA — ui/hud.js
 * Interfaz del universo: pantalla de arranque ciber-mística (con datos
 * LOCALES del dispositivo: nada de IP, nada de red), barra superior,
 * navegación por sectores, panel de capítulo y avisos.
 */

import { CONFIG, BOOT_LINES } from '../config.js';
import { SECTORS } from '../world/sectors.js';
import { MOTTO } from '../narrative/chapters.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class UniverseUI {
  constructor(root, hooks = {}) {
    this.root = root;
    this.hooks = hooks;
    this.nodes = {};
    this._logTimer = 0;
    this._typeTimer = 0;
    this._staggerTimers = [];
    this._buildFrame();
    this._buildBoot();
  }

  _buildFrame() {
    const grain = document.createElement('div');
    grain.className = 'galactica-grain';
    const vig = document.createElement('div');
    vig.className = 'galactica-vignette';

    const hud = document.createElement('div');
    hud.className = 'galactica-hud';
    hud.innerHTML = `
      <div class="galactica-topbar">
        <a class="belentani-milky belentani-milky--small" href="/" data-interactive="true" style="text-decoration:none">BELENTANI</a>
        <span class="galactica-brand" style="letter-spacing:.14em">GALÁCTICA</span>
        <span class="galactica-sector-name" data-sector-name>—</span>
        <span class="galactica-fps" data-fps></span>
      </div>
      <div class="galactica-bottombar">
        <div class="galactica-navrow" data-dots data-interactive="true"></div>
        <div class="galactica-navrow">
          <button class="galactica-btn galactica-btn--ghost" data-action="map" data-interactive="true">◉ Al mapa</button>
          <button class="galactica-btn galactica-btn--ghost" data-action="prev" data-interactive="true">‹</button>
          <button class="galactica-btn galactica-btn--ghost" data-action="next" data-interactive="true">›</button>
          <button class="galactica-btn galactica-btn--alien" data-action="studio" data-interactive="true">◈ Estudio</button>
          <button class="galactica-btn galactica-btn--red" data-action="game" data-interactive="true">▤ Jugar</button>
          <button class="galactica-btn galactica-btn--ghost" data-action="lore" data-interactive="true">✦ Lore</button>
          <button class="galactica-btn galactica-btn--ghost" data-action="ailab" data-interactive="true">⚙ AI Lab</button>
          <button class="galactica-btn galactica-btn--ghost" data-action="mute" data-interactive="true">♪ Sonido</button>
          <span style="margin-left:auto;font-family:'JetBrains Mono',monospace;font-size:9.5px;letter-spacing:.14em;color:#9a97a3" data-hint>
            arrastra · clic en sector para saltar · G juega · ESC vuelve
          </span>
        </div>
      </div>
    `;

    const chapter = document.createElement('div');
    chapter.className = 'galactica-chapter';
    chapter.dataset.interactive = 'true';
    chapter.innerHTML = `
      <div class="galactica-chapter__kicker" data-kicker></div>
      <h2 data-title></h2>
      <p class="galactica-quote" data-quote></p>
      <div data-paras></div>
      <div class="galactica-chapter__foot">
        <button class="galactica-btn" data-action="prev">‹</button>
        <button class="galactica-btn" data-action="next">›</button>
        <button class="galactica-btn galactica-btn--red" data-action="visit">Visitar sector</button>
        <button class="galactica-chapter__close" data-action="close">cerrar ✕</button>
      </div>
    `;

    const toast = document.createElement('div');
    toast.className = 'galactica-toast';

    const sr = document.createElement('div');
    sr.className = 'galactica-sr';
    sr.setAttribute('aria-live', 'polite');

    this.root.append(grain, vig, hud, chapter, toast, sr);
    this.nodes = { grain, vig, hud, chapter, toast, sr };

    // eventos de botones
    hud.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const act = btn.dataset.action;
      if (act === 'map') this.hooks.onMap && this.hooks.onMap();
      if (act === 'prev') this.hooks.onPrev && this.hooks.onPrev();
      if (act === 'next') this.hooks.onNext && this.hooks.onNext();
      if (act === 'studio') this.hooks.onStudio && this.hooks.onStudio();
      if (act === 'game') this.hooks.onGame && this.hooks.onGame();
      if (act === 'lore') this.hooks.onLore && this.hooks.onLore();
      if (act === 'ailab') this.hooks.onAiLab && this.hooks.onAiLab();
      if (act === 'mute') this.hooks.onMute && this.hooks.onMute(btn);
    });
    chapter.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const act = btn.dataset.action;
      if (act === 'prev') this.hooks.onPrev && this.hooks.onPrev();
      if (act === 'next') this.hooks.onNext && this.hooks.onNext();
      if (act === 'visit') this.hooks.onVisit && this.hooks.onVisit();
      if (act === 'close') this.closeChapter();
    });

    // puntos de navegación
    const dots = hud.querySelector('[data-dots]');
    SECTORS.forEach((s, i) => {
      const dot = document.createElement('button');
      dot.className = 'galactica-dot';
      dot.textContent = s.studio ? '◈' : s.num;
      dot.dataset.studio = s.studio ? 'true' : 'false';
      dot.title = `${s.kicker} — ${s.title}`;
      dot.setAttribute('aria-label', dot.title);
      dot.addEventListener('click', () => this.hooks.onGoto && this.hooks.onGoto(i));
      dots.appendChild(dot);
    });
    this.nodes.dots = dots;
    this.nodes.fps = hud.querySelector('[data-fps]');
    this.nodes.sectorName = hud.querySelector('[data-sector-name]');
  }

  _buildBoot() {
    const boot = document.createElement('div');
    boot.className = 'galactica-boot';
    boot.innerHTML = `
      <div class="galactica-boot__inner">
        <div class="belentani-milky belentani-milky--hero" style="text-align:center">BELENTANI</div>
        <h1 class="galactica-boot__title" style="text-align:center;font-size:1.1rem;letter-spacing:.5em;color:#9a97a3">GALÁCTICA</h1>
        <p class="galactica-boot__sub">
          Una galaxia que se recorre · 12 sectores narrativos NO bíblicos
          · estudio musical alienígena · sonido 8D · juego de vuelo. ${esc(MOTTO)}
        </p>
        <div class="galactica-boot__log" data-log aria-live="polite"></div>
        <div class="galactica-boot__actions">
          <button class="galactica-btn galactica-btn--red" data-enter="sound" data-interactive="true">▶ Entrar con sonido</button>
          <button class="galactica-btn galactica-btn--ghost" data-enter="silent" data-interactive="true">Entrar en silencio</button>
        </div>
        <p class="galactica-boot__note">100% local · WebGL + Web Audio · sin clave API · sin telemetría · sin peticiones externas</p>
      </div>
    `;
    this.root.appendChild(boot);
    this.nodes.boot = boot;

    boot.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-enter]');
      if (!btn) return;
      this.closeBoot();
      this.hooks.onEnter && this.hooks.onEnter(btn.dataset.enter === 'sound');
    });

    // log de arranque con información solo local
    const log = boot.querySelector('[data-log]');
    const gpu = this.hooks.gpuLabel || 'GPU local';
    const lines = [
      ...BOOT_LINES,
      `gpu: ${gpu} · núcleos: ${navigator.hardwareConcurrency || '—'}`,
      `pantalla: ${screen.width}x${screen.height} · dpr máx: 1.25 · msaa: off`,
      'extracción de IP: DESACTIVADA (privacidad por diseño)',
    ];
    let i = 0;
    const tick = () => {
      if (i >= lines.length) return;
      const cls = i === 5 ? 'galactica-log--red' : i === 2 || i === 3 ? 'galactica-log--warn' : '';
      log.innerHTML += `<span class="${cls}">&gt; ${esc(lines[i])}</span>\n`;
      i++;
      this._logTimer = setTimeout(tick, 240);
    };
    tick();
  }

  closeBoot() {
    clearTimeout(this._logTimer);
    if (!this.nodes.boot) return;
    this.nodes.boot.dataset.closing = 'true';
    const el = this.nodes.boot;
    setTimeout(() => el.remove(), 760);
    this.nodes.boot = null;
  }

  setSectorName(text) {
    if (this.nodes.sectorName) this.nodes.sectorName.textContent = text;
  }

  setFps(label) {
    if (this.nodes.fps) this.nodes.fps.textContent = label;
  }

  setActiveDot(i) {
    [...this.nodes.dots.children].forEach((d, k) => {
      d.dataset.active = k === i ? 'true' : 'false';
    });
  }

  openChapter(sector, chapter) {
    const c = this.nodes.chapter;
    if (!c) return;
    clearTimeout(this._typeTimer);
    this._staggerTimers.forEach(clearTimeout);
    this._staggerTimers = [];
    c.querySelector('[data-kicker]').textContent = `${sector.kicker} · SECTOR ${sector.num}`;
    c.querySelector('[data-title]').textContent = sector.title;
    const q = c.querySelector('[data-quote]');
    q.textContent = '';
    const paras = c.querySelector('[data-paras]');
    paras.innerHTML = '';

    // máquina de escribir para la cita
    const quote = chapter.quote || '';
    let qi = 0;
    const type = () => {
      qi = Math.min(quote.length, qi + 2);
      q.textContent = quote.slice(0, qi);
      if (qi < quote.length) this._typeTimer = setTimeout(type, 18);
    };
    this._typeTimer = setTimeout(type, 180);

    // párrafos escalonados
    (chapter.paras || []).forEach((text, i) => {
      const p = document.createElement('p');
      p.textContent = text;
      p.style.opacity = '0';
      p.style.transition = 'opacity 500ms ease';
      paras.appendChild(p);
      this._staggerTimers.push(setTimeout(() => {
        p.style.opacity = '1';
      }, 500 + i * 420));
    });

    const visit = c.querySelector('[data-action="visit"]');
    visit.style.display = sector.studio ? 'inline-block' : 'none';
    if (sector.studio) visit.textContent = 'Abrir Estudio Alien ◈';

    c.dataset.open = 'true';
  }

  closeChapter() {
    if (this.nodes.chapter) this.nodes.chapter.dataset.open = 'false';
  }

  get chapterOpen() {
    return this.nodes.chapter && this.nodes.chapter.dataset.open === 'true';
  }

  toast(msg, ms = 2600) {
    const t = this.nodes.toast;
    if (!t) return;
    t.textContent = msg;
    t.dataset.open = 'true';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      t.dataset.open = 'false';
    }, ms);
  }

  announce(msg) {
    if (this.nodes.sr) this.nodes.sr.textContent = msg;
  }

  dispose() {
    clearTimeout(this._logTimer);
    clearTimeout(this._typeTimer);
    clearTimeout(this._toastTimer);
    this._staggerTimers.forEach(clearTimeout);
    Object.values(this.nodes).forEach((n) => n && n.remove && n.remove());
    this.nodes = {};
  }
}
