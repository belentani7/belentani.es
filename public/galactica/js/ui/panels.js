/**
 * BELENTANI · GALÁCTICA — ui/panels.js
 * Paneles glass de videojuego: ARCHIVO LORE (era The Judas Experience,
 * sin biblia), AI LAB (generadores locales) y ZION (Protocolo Omega ·
 * unificación con el ecosistema ZION del repo: living universe, hypergl,
 * escape room, studio y lab).
 */

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class GlassPanel {
  constructor(root, { id, title, badge, onClose }) {
    this.root = root;
    this.id = id;
    this.onClose = onClose;
    this.el = document.createElement('section');
    this.el.className = 'galactica-panel';
    this.el.dataset.panel = id;
    this.el.innerHTML = `
      <header class="galactica-panel__head">
        <h2 class="galactica-panel__title">${title}</h2>
        ${badge ? `<span class="galactica-studio__badge">${badge}</span>` : ''}
        <button class="galactica-btn galactica-btn--ghost" data-close style="margin-left:auto">✕ Cerrar</button>
      </header>
      <div class="galactica-panel__body" data-body></div>
    `;
    root.appendChild(this.el);
    this.body = this.el.querySelector('[data-body]');
    this.el.querySelector('[data-close]').addEventListener('click', () => this.close());
  }

  open() {
    this.el.dataset.open = 'true';
  }

  close() {
    this.el.dataset.open = 'false';
    this.onClose && this.onClose();
  }

  get isOpen() {
    return this.el && this.el.dataset.open === 'true';
  }

  dispose() {
    this.el.remove();
  }
}

/* ==================================================================== */
/*  ARCHIVO LORE — ERA: THE JUDAS EXPERIENCE (sin biblia)               */
/* ==================================================================== */

const ARTIFACTS = [
  { icon: '⚿', name: 'LA LLAVE', meaning: 'La promesa que abre sin pedir permiso. Lo que se cierra con ella no es una puerta: es un relato.' },
  { icon: '◉', name: 'EL ESPEJO', meaning: 'La vigilancia convertida en habitación. Todo lo que miras demasiado vuelve con tu cara.' },
  { icon: '◆', name: 'EL DIAMANTE', meaning: 'La evidencia bajo presión: la luz del mediodía no garantiza la interpretación justa.' },
  { icon: '⛨', name: 'LA ARMADURA', meaning: 'El límite que protege el tiempo — la última propiedad — no la reputación.' },
];

export class LorePanel extends GlassPanel {
  constructor(root, { sectors, chapters, onGoto, ...rest }) {
    super(root, {
      id: 'lore',
      title: 'ARCHIVO <em>LORE</em>',
      badge: 'era: the judas experience · sin biblia · sin buildai',
      ...rest,
    });
    this.sectors = sectors;
    this.chapters = chapters;
    this.onGoto = onGoto;
    this._render();
  }

  _render() {
    this.body.innerHTML = `
      <div class="galactica-card g-glass">
        <h3>RECONSTRUCCIÓN <small>cánon narrativo 2026-12-26 · parábola cósmica</small></h3>
        <p style="margin:0;line-height:1.7;color:rgba(242,238,252,.85);font-size:.9rem">
          El lore de esta era se reconstruyó <b>sin biblia</b>: JUDAS no es un personaje religioso
          sino una parábola cósmica — la estrella que brilla sin remordimiento, la economía de la
          inocencia, el tiempo recuperado. Este archivo está <b>apartado de los HTML de
          BuildAI.space</b>: es un cánon autónomo derivado del ensayo literario
          «THE JUDAS EXPERIENCE — La canonización del inocente imaginario» (26-12-2026).
          La obra no es una confesión: es una interrogación sobre la condición humana.
        </p>
      </div>

      <div class="galactica-card g-glass">
        <h3>ARTEFACTOS DE LA ERA <small>relectura no bíblica</small></h3>
        <div class="galactica-artifacts">
          ${ARTIFACTS.map(
            (a) => `
            <div class="galactica-artifact">
              <span class="galactica-artifact__icon">${a.icon}</span>
              <b>${esc(a.name)}</b>
              <p>${esc(a.meaning)}</p>
            </div>`
          ).join('')}
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>SECTORES <small>12 paradas de la órbita</small></h3>
        <div class="galactica-lorelist">
          ${this.sectors
            .map(
              (s, i) => `
            <div class="galactica-lore-row">
              <div>
                <span class="galactica-lore-row__kicker">${esc(s.kicker)} · ${esc(s.num)}</span>
                <b>${esc(s.title)}</b>
                <p>${esc((this.chapters[s.key] && this.chapters[s.key].quote) || '').slice(0, 140)}…</p>
              </div>
              <button class="galactica-btn galactica-btn--ghost" data-goto="${i}">ABRIR ↗</button>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>ECOSISTEMA <small>zias unificadas</small></h3>
        <div class="galactica-links">
          <a class="galactica-btn galactica-btn--alien" href="/zion/">ZION · Living Universe ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/hypergl.html">ZION · HyperGL V5 ↗</a>
          <a class="galactica-btn galactica-btn--ghost" href="/judas-era">JUDAS ERA (shell) ↗</a>
          <a class="galactica-btn galactica-btn--ghost" href="/">INICIO ↗</a>
        </div>
      </div>
    `;
    this.body.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.goto);
        this.close();
        this.onGoto && this.onGoto(i);
      });
    });
  }
}

/* ==================================================================== */
/*  AI LAB — CONSOLA LOCAL (sin clave API)                              */
/* ==================================================================== */

const LEX = {
  sujetos: ['la estrella sin remordimiento', 'el santo imaginario', 'la moneda de inocencia', 'el ojo de la pantalla', 'el espejo de seis caras', 'el enjambre', 'la arena del reloj', 'el planeta bioeléctrico'],
  verbos: ['orbita en silencio', 'reclama su tiempo', 'distribuye significados', 'consume una historia', 'devuelve tu cara', 'afina a 432 Hz', 'se divide sin converger', 'abre sin pedir permiso'],
  escenas: ['bajo el sol de mediodía', 'en la pared de pantallas', 'entre cadenas de confianza', 'al borde del limbo bioeléctrico', 'en la órbita omega', 'tras el cristal del amanecer'],
};

export class AiLabPanel extends GlassPanel {
  constructor(root, { onUsePrompt, onTune432, onToggle8D, ...rest }) {
    super(root, {
      id: 'ailab',
      title: 'AI <em>LAB</em>',
      badge: 'sin clave api · 100% on-device · mulberry32',
      ...rest,
    });
    this.onUsePrompt = onUsePrompt;
    this.onTune432 = onTune432;
    this.onToggle8D = onToggle8D;
    this._seed = (Date.now() & 0xffff) >>> 0;
    this._render();
  }

  _render() {
    this.body.innerHTML = `
      <div class="galactica-card g-glass">
        <h3>01 · GENERADOR DE PROMPTS <small>musicales → Estudio Alien</small></h3>
        <div class="galactica-row"><label for="al-tema">TEMA</label>
          <input id="al-tema" type="text" class="galactica-input" data-tema placeholder="traición, oro, amanecer…" />
          <button class="galactica-btn galactica-btn--alien" data-gen-prompt>⟳ Generar</button>
        </div>
        <div class="galactica-prompt galactica-prompt--out" data-prompt-out style="min-height:56px"></div>
        <div class="galactica-links">
          <button class="galactica-btn" data-use-prompt>◈ Usar en el Estudio Alien</button>
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>02 · GENERADOR DE LORE <small>fragmentos sintéticos de la era</small></h3>
        <div class="galactica-lore-out" data-lore-out>— pulsa GENERAR FRAGMENTO —</div>
        <div class="galactica-links">
          <button class="galactica-btn" data-gen-lore>⟳ Generar fragmento</button>
          <button class="galactica-btn galactica-btn--ghost" data-copy-lore>⧉ Copiar</button>
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>03 · GENERADOR DE PALETA <small>señales de color del universo</small></h3>
        <div class="galactica-swatches" data-swatches></div>
        <div class="galactica-links">
          <button class="galactica-btn" data-gen-palette>⟳ Generar paleta</button>
          <button class="galactica-btn galactica-btn--ghost" data-copy-css>⧉ Copiar CSS</button>
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>04 · AUDIO AVANZADO <small>Protocolo Omega + 8D</small></h3>
        <div class="galactica-links">
          <button class="galactica-btn galactica-btn--alien" data-tune432>♪ Afinar estudio a 432 Hz</button>
          <button class="galactica-btn galactica-btn--alien" data-toggle8d>◉ Sonido 8D orbital</button>
        </div>
        <p class="galactica-boot__note" data-audio-status>440 Hz · estéreo plano — pulsa para cambiar</p>
      </div>

      <div class="galactica-card g-glass">
        <h3>05 · CONECTORES <small>ecosistema belentani7</small></h3>
        <div class="galactica-links">
          <a class="galactica-btn galactica-btn--red" href="/ai-lab">AI LAB (shell) ↗</a>
          <a class="galactica-btn galactica-btn--red" href="/estudio-alien">ESTUDIO ALIEN ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/studio.html">ZION STUDIO ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/lab.html">ZION LAB ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/escape.html">ZION ESCAPE ROOM ↗</a>
        </div>
      </div>
    `;

    const out = this.body.querySelector('[data-prompt-out]');
    const loreOut = this.body.querySelector('[data-lore-out]');
    const swatches = this.body.querySelector('[data-swatches]');
    const status = this.body.querySelector('[data-audio-status]');
    const tema = this.body.querySelector('[data-tema]');
    let currentPrompt = '';
    let currentLore = '';
    let currentPalette = [];

    const pick = (arr, rand) => arr[(rand() * arr.length) | 0];

    const genPrompt = () => {
      this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
      let s = this._seed;
      const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      const base = (tema.value || '').trim();
      const sujeto = pick(LEX.sujetos, rand);
      const escena = pick(LEX.escenas, rand);
      const alien = rand() < 0.45;
      const mods = ['trap-soul oscuro', 'R&B cinemático', 'voz alienígena', 'pad bioeléctrico', 'sub en Fa# menor'];
      const m1 = pick(mods, rand);
      let m2 = pick(mods, rand);
      if (m2 === m1) m2 = 'arpegio orbital';
      currentPrompt = [base, `${sujeto} ${escena}`, m1, m2, alien ? 'escalas no humanas' : 'cánon Fa# menor 76 BPM']
        .filter(Boolean)
        .join(' · ');
      out.textContent = currentPrompt;
    };

    const genLore = () => {
      this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
      let s = this._seed ^ 0x5bf03635;
      const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      const sujeto = pick(LEX.sujetos, rand);
      const verbo = pick(LEX.verbos, rand);
      const escena = pick(LEX.escenas, rand);
      const cierre = rand() < 0.5 ? 'La obra no es una confesión.' : 'Nadie está obligado a interpretarlo con justicia.';
      currentLore = `${sujeto.charAt(0).toUpperCase() + sujeto.slice(1)} ${verbo} ${escena}. ${cierre}`;
      loreOut.textContent = currentLore;
    };

    const genPalette = () => {
      this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
      let s = this._seed ^ 0x9e3779b9;
      const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
      const hue = rand() * 360;
      currentPalette = [0, 28, 56, 180, 320].map((off, i) => {
        const h = (hue + off + rand() * 14) % 360;
        const sat = 55 + rand() * 35;
        const lum = [58, 46, 62, 40, 70][i];
        return `hsl(${Math.round(h)} ${Math.round(sat)}% ${lum}%)`;
      });
      swatches.innerHTML = currentPalette
        .map((c) => `<span class="galactica-swatch" style="background:${c}" title="${esc(c)}"></span>`)
        .join('');
    };

    const copy = async (text, ok) => {
      try {
        await navigator.clipboard.writeText(text);
        this.toast(ok);
      } catch {
        this.toast('portapapeles no disponible');
      }
    };

    this.body.querySelector('[data-gen-prompt]').addEventListener('click', genPrompt);
    this.body.querySelector('[data-use-prompt]').addEventListener('click', () => {
      if (!currentPrompt) genPrompt();
      this.onUsePrompt && this.onUsePrompt(currentPrompt);
    });
    this.body.querySelector('[data-gen-lore]').addEventListener('click', genLore);
    this.body.querySelector('[data-copy-lore]').addEventListener('click', () => copy(currentLore, 'fragmento copiado'));
    this.body.querySelector('[data-gen-palette]').addEventListener('click', genPalette);
    this.body.querySelector('[data-copy-css]').addEventListener('click', () => {
      const css = currentPalette.map((c, i) => `--galactica-${i + 1}: ${c};`).join('\n');
      copy(css, 'CSS copiado');
    });
    this.body.querySelector('[data-tune432]').addEventListener('click', () => {
      const on = this.onTune432 && this.onTune432();
      status.textContent = on ? 'AFINACIÓN: 432 Hz — Protocolo Omega activo' : 'AFINACIÓN: 440 Hz estándar';
    });
    this.body.querySelector('[data-toggle8d]').addEventListener('click', async () => {
      const on = this.onToggle8D && (await this.onToggle8D());
      status.textContent = (on ? '8D ACTIVO' : '8D APAGADO') + ' · órbita HRTF alrededor del oyente';
    });

    genPalette();
    genPrompt();
  }

  toast(msg) {
    const el = this.body.querySelector('[data-audio-status]');
    if (el && /status/.test(el.dataset.note || '')) el.textContent = msg;
  }
}

/* ==================================================================== */
/*  ZION — PROTOCOLO OMEGA (unificación del ecosistema)                 */
/* ==================================================================== */

export class ZionPanel extends GlassPanel {
  constructor(root, { onTune432, onToggle8D, onGame, ...rest }) {
    super(root, {
      id: 'zion',
      title: 'ZION · <em>PROTOCOLO OMEGA</em>',
      badge: '432 Hz · planeta bioeléctrico · unificado',
      ...rest,
    });
    this.onTune432 = onTune432;
    this.onToggle8D = onToggle8D;
    this.onGame = onGame;
    this._render();
  }

  _render() {
    this.body.innerHTML = `
      <div class="galactica-card g-glass">
        <h3>UNIFICACIÓN <small>galáctica ↔ ecosistema zion</small></h3>
        <p style="margin:0;line-height:1.7;color:rgba(242,238,252,.85);font-size:.9rem">
          El sector <b>ZΩ</b> de la galaxia conecta con el ecosistema ZION de Belentani:
          el <b>Living Universe</b>, el motor <b>HyperGL V5</b>, el planeta bioeléctrico a
          <b>432 Hz</b> y sus experiencias interactivas. Mejoras integradas desde el
          protocolo Omega: afinación 432 en el Estudio Alien, sonido <b>8D orbital</b>
          y este sector como puerta de entrada. Sin APIs de pago, todo local.
        </p>
      </div>

      <div class="galactica-card g-glass">
        <h3>ACCIONES <small>protocolo omega en GALÁCTICA</small></h3>
        <div class="galactica-links">
          <button class="galactica-btn galactica-btn--alien" data-tune432>♪ Afinar a 432 Hz</button>
          <button class="galactica-btn galactica-btn--alien" data-toggle8d>◉ Sonido 8D</button>
          <button class="galactica-btn galactica-btn--red" data-game>▤ Jugar: Órbita de la Inocencia</button>
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>EXPERIENCIAS ZION <small>abren en su propio subárbol</small></h3>
        <div class="galactica-links">
          <a class="galactica-btn galactica-btn--alien" href="/zion/">◈ Living Universe ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/hypergl.html">◈ HyperGL V5 · Infinite Universe ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/escape.html">◈ Escape Room ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/studio.html">◈ Studio (secuenciador) ↗</a>
          <a class="galactica-btn galactica-btn--alien" href="/zion/lab.html">◈ Lab procedural ↗</a>
        </div>
      </div>

      <div class="galactica-card g-glass">
        <h3>LORE OMEGA <small>la señal que vuelve a casa</small></h3>
        <p class="galactica-quote" style="margin:0">
          «El planeta bioeléctrico late a 432 Hz mientras la estrella traidora brilla al fondo.
          Ninguno pide canonización; ambos solo transmiten.»
        </p>
      </div>
    `;
    this.body.querySelector('[data-tune432]').addEventListener('click', () => this.onTune432 && this.onTune432());
    this.body.querySelector('[data-toggle8d]').addEventListener('click', async () => this.onToggle8D && (await this.onToggle8D()));
    this.body.querySelector('[data-game]').addEventListener('click', () => {
      this.close();
      this.onGame && this.onGame();
    });
  }
}
