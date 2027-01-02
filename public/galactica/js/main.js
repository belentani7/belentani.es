/**
 * BELENTANI · GALÁCTICA — main.js
 * Orquestador. Dos modos:
 *  · 'experience' — universo WebGL completo + estudio integrado.
 *  · 'studio'     — solo el Estudio Alien (ruta /estudio-alien).
 * Se monta en #galactica-root; si no existe, en el body (entrada standalone).
 * No rompe nada del shell Next: todo vive en este subárbol estático.
 */

import { GLCore } from './engine/gl-core.js';
import { QualityGovernor, VisibilityGate } from './engine/quality.js';
import { OrbitCamera, multiply } from './engine/camera.js';
import { InputBus } from './engine/input.js';
import { RenderLoop } from './engine/loop.js';
import { QuadPass } from './engine/quad.js';
import { Nebula } from './world/nebula.js';
import { Galaxy } from './world/galaxy.js';
import { Warp } from './world/warp.js';
import { Intro } from './world/intro.js';
import { Vignettes } from './world/vignettes.js';
import { ScenePoints } from './world/pointclouds.js';
import { SECTORS, markerList } from './world/sectors.js';
import { CHAPTERS } from './narrative/chapters.js';
import { GateGame } from './game/gates.js';
import { LorePanel, AiLabPanel, ZionPanel } from './ui/panels.js';
import { UniverseUI } from './ui/hud.js';
import { StudioUI } from './ui/studio-ui.js';
import { AudioEngine } from './audio/audio-engine.js';
import { setTuningRatio, getTuningRatio } from './mathx.js';

function detectMode() {
  if (window.__GALACTICA_MODE__) return window.__GALACTICA_MODE__;
  const bodyMode = document.body && document.body.dataset.mode;
  if (bodyMode) return bodyMode;
  return 'experience';
}

function mountPoint() {
  return document.getElementById('galactica-root') || document.body;
}

/* ==================================================================== */
/*  MODO ESTUDIO (sin WebGL)                                            */
/* ==================================================================== */

function bootStudioOnly(root) {
  const engine = new AudioEngine();
  let studio = null;
  try {
    studio = new StudioUI(root, engine, {
      onClose: () => {},
    });
    studio.open();
  } catch (err) {
    console.error('[galactica] estudio no pudo arrancar:', err);
    root.insertAdjacentHTML(
      'beforeend',
      '<div class="galactica-fallback"><h2>Estudio no disponible</h2><p>Este navegador no soporta Web Audio.</p></div>'
    );
    return { dispose() {} };
  }

  const onVis = () => engine.handleVisibility(document.hidden);
  document.addEventListener('visibilitychange', onVis);

  window.GALACTICA = {
    mode: 'studio',
    openStudio: () => studio.open(),
    dispose() {
      document.removeEventListener('visibilitychange', onVis);
      studio.dispose();
      engine.dispose();
      delete window.GALACTICA;
    },
  };
  return window.GALACTICA;
}

/* ==================================================================== */
/*  MODO EXPERIENCIA (WebGL + narrativa + estudio)                      */
/* ==================================================================== */

function bootExperience(root) {
  /* ---------- lienzo + capas ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'galactica-canvas';
  canvas.setAttribute('aria-label', 'Universo Galáctica de Belentani — mapa de sectores');
  root.appendChild(canvas);

  const core = new GLCore(canvas, {
    onLost: () => ui && ui.toast('contexto WebGL perdido — reintentando…'),
    onRestored: () => rebuildWorld(),
  });

  if (core.unsupported) {
    canvas.remove();
    root.insertAdjacentHTML(
      'beforeend',
      `<div class="galactica-fallback">
        <h2>Sin WebGL, con música</h2>
        <p>Tu navegador no ofrece WebGL. El universo visual no puede renderizarse,
        pero el Estudio Alien sigue funcionando: síntesis 100% local, sin clave API.</p>
      </div>`
    );
  }

  /* ---------- motor ---------- */
  const governor = new QualityGovernor(core.unsupported ? null : core);
  const gate = new VisibilityGate(canvas);
  const camera = new OrbitCamera();
  camera.reduced = governor.reducedMotion;
  const input = new InputBus(canvas);
  const engine = new AudioEngine();

  let quad = null;
  let nebula = null;
  let galaxy = null;
  let vignettes = null;
  let scenePoints = null;
  let warp = null;
  let worldOk = false;

  const ui = new UniverseUI(root, {
    gpuLabel: core.unsupported ? 'sin WebGL' : core.rendererName,
    onEnter: async (withSound) => {
      soundWanted = withSound;
      if (withSound) {
        const ok = await engine.unlock();
        if (ok && !engine.drone) {
          engine.startDrone();
        }
      }
      startIntro();
    },
    onMap: () => goMap(),
    onPrev: () => step(-1),
    onNext: () => step(1),
    onGoto: (i) => goTo(i),
    onStudio: () => openStudio(),
    onGame: () => startGame(),
    onLore: () => openLore(),
    onAiLab: () => openAiLab(),
    onMute: (btn) => {
      const muted = engine.toggleMute();
      btn.textContent = muted ? '♪ Silenciado' : '♪ Sonido';
    },
    onVisit: () => {
      const s = SECTORS[current];
      if (s && s.studio) openStudio();
      else visit(current);
    },
  });

  let studio = null;
  function openStudio() {
    if (!studio) {
      studio = new StudioUI(root, engine, {
        onClose: () => {
          if (!engine.drone && soundWanted) engine.startDrone();
        },
      });
    }
    studio.open();
  }

  let soundWanted = false;

  /* ---------- intro cinematográfica (puntito rojo → galaxia) ---------- */
  let intro = null;
  function startIntro() {
    if (!intro) {
      intro = new Intro(core, core.unsupported ? null : quad, {
        reduced: core.unsupported || governor.reducedMotion,
        audioLevels: () => (engine.ctx ? engine.levelsVec() : [0, 0, 0, 0]),
        onFinish: () => {
          // llegada: la cámara parte lejos y se acerca como una nave
          camera.flyTo(0.6, 0.9, 96, true);
          camera.flyTo(0.6, 0.9, 42);
          ui.announce('Inmersión completada: mapa galáctico activo.');
        },
      });
      intro.init();
    }
    intro.start();
  }

  /* ---------- paneles glass: lore · ai lab · zion ---------- */
  let lorePanel = null;
  let aiPanel = null;
  let zionPanel = null;

  const onTune432 = () => {
    const next = getTuningRatio() === 1 ? 432 / 440 : 1;
    setTuningRatio(next);
    const on = next !== 1;
    ui.toast(on ? 'afinación 432 Hz — Protocolo Omega ZION' : 'afinación 440 Hz estándar');
    return on;
  };

  const onToggle8D = async () => {
    const on = await engine.set8D(!engine.eightD);
    ui.toast(on ? 'sonido 8D orbital activo — HRTF alrededor del oyente' : 'sonido 8D apagado');
    return on;
  };

  function ensurePanels() {
    if (lorePanel) return;
    lorePanel = new LorePanel(root, {
      sectors: SECTORS,
      chapters: CHAPTERS,
      onGoto: (i) => goTo(i),
      onClose: () => {},
    });
    aiPanel = new AiLabPanel(root, {
      onUsePrompt: (p) => {
        openStudio();
        if (studio) {
          studio.prompt = p;
          studio.nodes.prompt.value = p;
          studio._generate();
        }
      },
      onTune432,
      onToggle8D,
    });
    zionPanel = new ZionPanel(root, {
      onTune432,
      onToggle8D,
      onGame: () => startGame(),
    });
  }

  function openLore() {
    ui.closeChapter();
    ensurePanels();
    lorePanel.open();
  }

  function openAiLab() {
    ui.closeChapter();
    ensurePanels();
    aiPanel.open();
  }

  function openZion() {
    ensurePanels();
    zionPanel.open();
  }

  /* ---------- mini-juego: ÓRBITA DE LA INOCENCIA ---------- */
  let game = null;
  const gameHudEl = document.createElement('div');
  gameHudEl.className = 'galactica-gamehud';
  gameHudEl.style.display = 'none';
  gameHudEl.innerHTML = `
    <span class="galactica-gamehud__chip">PUNTOS <b data-g-score>0</b></span>
    <span class="galactica-gamehud__chip" data-g-combo>COMBO ×1</span>
    <span class="galactica-gamehud__chip">ANILLOS <b data-g-rings>0/30</b></span>
    <span class="galactica-gamehud__chip">VEL <b data-g-speed>16</b></span>
    <span class="galactica-gamehud__chip">RÉCORD <b data-g-best>0</b></span>
  `;
  root.appendChild(gameHudEl);

  const gameEndEl = document.createElement('div');
  gameEndEl.className = 'galactica-gameend';
  gameEndEl.innerHTML = `
    <div class="galactica-gameend__card g-glass" data-card>
      <h3>ÓRBITA DE LA INOCENCIA</h3>
      <div class="galactica-gameend__score" data-score>0</div>
      <div class="galactica-gameend__meta" data-meta></div>
      <div class="galactica-links" style="justify-content:center">
        <button class="galactica-btn galactica-btn--red" data-retry>⟳ Otra órbita</button>
        <button class="galactica-btn galactica-btn--ghost" data-exit>◉ Volver al mapa</button>
      </div>
    </div>
  `;
  root.appendChild(gameEndEl);
  gameEndEl.querySelector('[data-retry]').addEventListener('click', () => {
    gameEndEl.dataset.open = 'false';
    exitGame();
    startGame();
  });
  gameEndEl.querySelector('[data-exit]').addEventListener('click', () => {
    gameEndEl.dataset.open = 'false';
    exitGame();
  });

  function renderGameHud(h) {
    gameHudEl.querySelector('[data-g-score]').textContent = String(h.score);
    const comboChip = gameHudEl.querySelector('[data-g-combo]');
    comboChip.innerHTML = `COMBO ×${h.combo}`;
    comboChip.dataset.hot = h.combo >= 4 ? 'true' : 'false';
    gameHudEl.querySelector('[data-g-rings]').textContent = `${h.passed}/${h.total}`;
    gameHudEl.querySelector('[data-g-speed]').textContent = String(Math.round(h.speed));
    gameHudEl.querySelector('[data-g-best]').textContent = String(h.best);
  }

  function endGame(result) {
    const card = gameEndEl.querySelector('[data-card]');
    card.dataset.record = result.isRecord ? 'true' : 'false';
    gameEndEl.querySelector('[data-score]').textContent = String(result.score);
    gameEndEl.querySelector('[data-meta]').textContent =
      `${result.passed}/${result.total} anillos · récord: ${result.best}${result.isRecord ? ' · ¡NUEVO RÉCORD!' : ''}`;
    gameEndEl.dataset.open = 'true';
    ui.announce(`Juego terminado: ${result.score} puntos.`);
  }

  function startGame() {
    if (core.unsupported) {
      ui.toast('el juego necesita WebGL — sin GPU no hay órbita');
      return;
    }
    ui.closeChapter();
    if (studio && studio.isOpen) studio.close();
    [lorePanel, aiPanel, zionPanel].forEach((p) => p && p.isOpen && p.close());
    if (!game) {
      game = new GateGame(core, engine, { onHud: renderGameHud, onEnd: endGame });
    }
    game.start();
    gameHudEl.style.display = 'flex';
    gameEndEl.dataset.open = 'false';
    ui.toast('ÓRBITA DE LA INOCENCIA — guía la nave con el cursor · ESC sale');
    ui.announce('Modo juego: atraviesa los anillos.');
  }

  function exitGame() {
    if (!game) return;
    game.dispose();
    game = null;
    gameHudEl.style.display = 'none';
    gameEndEl.dataset.open = 'false';
  }

  function rebuildWorld() {
    if (core.unsupported) return;
    quad = quad || new QuadPass(core);
    nebula = nebula || new Nebula(core, quad);
    vignettes = vignettes || new Vignettes(core, quad);
    galaxy = galaxy || new Galaxy(core, governor);
    scenePoints = scenePoints || new ScenePoints(core, governor);
    warp = warp || new Warp(core, quad, governor.reducedMotion);

    const okA = nebula.init();
    const okB = vignettes.init() && galaxy.init() && scenePoints.init() && warp.init();
    galaxy.setMarkers(markerList());
    worldOk = okA && okB;
    if (!worldOk) {
      console.warn('[galactica] mundo parcialmente inicializado');
    }
    scenePoints.show(SECTORS[current] ? SECTORS[current].pattern : 0);
  }

  /* ---------- estado del universo ---------- */
  let current = -1; // índice de sector activo (-1 = mapa)
  let enterT = 0; // fundido de entrada al sector
  let lastSelected = -1;

  function goTo(i, instant = false) {
    if (i < -1 || i >= SECTORS.length || i === current) return;
    if (warp.busy) return;
    const dest = SECTORS[i];
    ui.setActiveDot(i);
    ui.setSectorName(`${dest.kicker} — ${dest.title}`);
    if (current === -1 && instant) {
      current = i;
      enterT = 0;
      onArrived(i, instant);
      return;
    }
    ui.closeChapter();
    const yaw = Math.atan2(dest.position[0], dest.position[2]);
    camera.flyTo(yaw, 0.8, 20);
    warp.start(
      () => {
        current = i;
        enterT = 0;
        onArrived(i);
      },
      () => {}
    );
  }

  function onArrived(i, instant = false) {
    const s = SECTORS[i];
    lastSelected = i;
    camera.flyTo(Math.atan2(s.position[0], s.position[2]), 0.85, 15, true);
    if (s.studio) {
      openStudio();
      ui.toast('Laboratorio abierto: genera tu primer arreglo ◈');
    } else if (s.zion) {
      openZion();
      ui.toast('Protocolo Omega: ecosistema ZION unificado · 432 Hz');
    } else {
      const chapter = CHAPTERS[s.key];
      if (chapter) ui.openChapter(s, chapter);
    }
    scenePoints.show(s.pattern, parseInt(s.num, 36) + 3);
    if (!instant) ui.announce(`Sector ${s.num}: ${s.title}`);
  }

  function visit(i) {
    goTo(i);
    ui.closeChapter();
  }

  function goMap() {
    if (current === -1) return;
    ui.closeChapter();
    camera.flyTo(camera.yaw, 0.9, 42);
    warp.start(
      () => {
        current = -1;
        lastSelected = -1;
        ui.setActiveDot(-1);
        ui.setSectorName('mapa · una galaxia que se recorre');
        scenePoints.hide();
        if (soundWanted && !engine.drone && engine.ctx) engine.startDrone();
      },
      () => {}
    );
  }

  function step(dir) {
    const next = current + dir;
    if (next < -1) return;
    if (next >= SECTORS.length) next === SECTORS.length ? goTo(SECTORS.length - 1) : null;
    if (next < 0) return;
    goTo(Math.min(next, SECTORS.length - 1));
    if (current === -1 && next === -1 + dir && next >= 0) {
      // venimos del mapa: abrir el sector destino
    }
    if (next >= 0) goTo(next);
    else goMap();
  }

  /* ---------- entrada ---------- */
  input.on('drag', ({ dx, dy }) => {
    camera.drag(dx, dy);
  });
  input.on('zoom', ({ delta }) => camera.zoom(delta));
  input.on('pinch', ({ scale }) => camera.pinch(scale));
  input.on('move', ({ x, y }) => {
    mouse[0] = x / Math.max(1, window.innerWidth);
    mouse[1] = 1 - y / Math.max(1, window.innerHeight);
  });

  input.on('tap', ({ x, y }) => {
    if (current !== -1 || warp.busy || !worldOk) return;
    const hit = pickMarker(x, y);
    if (hit >= 0) goTo(hit);
  });

  input.on('key', ({ key, event }) => {
    if (key === 'escape') {
      if (game) {
        exitGame();
        return;
      }
      if (intro && intro.active) {
        intro.finish();
        return;
      }
      if (studio && studio.isOpen) studio.close();
      else if (lorePanel && lorePanel.isOpen) lorePanel.close();
      else if (aiPanel && aiPanel.isOpen) aiPanel.close();
      else if (zionPanel && zionPanel.isOpen) zionPanel.close();
      else if (ui.chapterOpen) ui.closeChapter();
      else goMap();
      return;
    }
    if (game) return; // en juego, las teclas pilotan (updateGame las consulta)
    if (intro && intro.active) return;
    if (key === 'arrowright' || key === 'd') step(1);
    if (key === 'arrowleft' || key === 'a') step(-1);
    if (key === 'm') goMap();
    if (key === 's') openStudio();
    if (key === 'g') startGame();
    if (key === 'l') openLore();
    if (key === 'k') openAiLab();
    if (key === ' ') {
      event && event.preventDefault && event.preventDefault();
      if (studio && studio.isOpen) studio._togglePlay();
    }
  });

  /* ---------- picking de marcadores (proyección CPU) ---------- */
  const vp = new Float32Array(16);
  function pickMarker(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    multiply(vp, camera.projection(), camera.viewMatrix());
    let best = -1;
    let bestD = 0.06;
    SECTORS.forEach((s, i) => {
      const [x, y, z] = s.position;
      const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
      const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
      const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      if (cw <= 0.1) return;
      const sx = cx / cw;
      const sy = cy / cw;
      const d = Math.hypot(sx - nx, sy - ny);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  /* ---------- visibilidad ---------- */
  gate.onChange((active) => {
    loop.active = active;
    engine.handleVisibility(!active);
  });

  /* ---------- redimensionado ---------- */
  let size = { w: 1, h: 1 };
  function resize() {
    const r = canvas.getBoundingClientRect();
    size = core.unsupported
      ? { w: 1, h: 1 }
      : core.resize(r.width || window.innerWidth, r.height || window.innerHeight, window.devicePixelRatio || 1);
    camera.setAspect(size.w, size.h);
    if (studio) studio.visualizer && studio.visualizer.resize();
  }
  window.addEventListener('resize', resize);

  /* ---------- bucle ---------- */
  const mouse = [0.5, 0.5];
  const loop = new RenderLoop({
    governor,
    onFrame: (dt, time) => frame(dt, time),
  });
  loop.onQualityDrop = () => {
    if (!core.unsupported && galaxy) galaxy.build();
    ui.toast('gobernador de calidad: ajustando a tu GPU');
  };

  function frame(dt, time) {
    // IMERSIÓN: la intro tiene prioridad total
    if (intro && intro.active) {
      intro.update(dt);
      if (!core.unsupported) {
        size = core.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, window.devicePixelRatio || 1);
        core.gl.clear(core.gl.COLOR_BUFFER_BIT | core.gl.DEPTH_BUFFER_BIT);
        intro.draw({ time, w: size.w, h: size.h, mouse, audio: engine.ctx ? engine.levelsVec() : [0, 0, 0, 0], enter: 1, seed: 3 });
      }
      ui.setFps(governor.label());
      return;
    }

    // JUEGO: cámara en la nave, anillos delante
    if (game && game.active) {
      updateGame(dt, time);
      if (!core.unsupported) {
        size = core.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, window.devicePixelRatio || 1);
        const gl = core.gl;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const env = {
          time,
          w: size.w,
          h: size.h,
          mouse,
          audio: engine.ctx ? engine.levelsVec() : [0, 0, 0, 0],
          enter: 1,
          seed: 11,
        };
        multiply(vp, camera.projection(), game.viewMatrix(gameView));
        nebula.draw(env);
        game.draw(env, vp);
        warp.draw(env);
      }
      ui.setFps(governor.label());
      return;
    }

    warp.update(dt);
    camera.update(dt);
    enterT = Math.min(1, enterT + dt / 1.2);
    if (studio) studio.tickMeter();

    const audioVec = engine.ctx ? engine.levelsVec() : [0, 0, 0, 0];

    if (core.unsupported) return;

    size = core.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, window.devicePixelRatio || 1);
    const gl = core.gl;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const env = {
      time,
      w: size.w,
      h: size.h,
      mouse,
      audio: audioVec,
      enter: enterT,
      seed: current >= 0 ? parseInt(SECTORS[current].num, 36) + 2 : 1,
    };

    multiply(vp, camera.projection(), camera.viewMatrix());

    if (current === -1) {
      // MAPA: nebulosa + galaxia + marcadores
      nebula.draw(env);
      galaxy.draw(env, vp, lastSelected, lastSelected);
    } else {
      // SECTOR: viñeta + nube de puntos temática
      const s = SECTORS[current];
      if (!vignettes.draw(s.vignette, env)) nebula.draw(env);
      scenePoints.draw(env, vp);
      // mapa fantasma detrás muy tenue al volver
    }

    warp.draw(env);

    // HUD: fps + selección
    ui.setFps(governor.label());
  }

  /* ---------- juego: pilotaje ---------- */
  const gameView = new Float32Array(16);

  function updateGame(dt, time) {
    let nx = mouse[0] * 2 - 1;
    let ny = mouse[1] * 2 - 1;
    const keys = input.keys;
    if (keys.has('arrowleft') || keys.has('a')) nx = -0.75;
    if (keys.has('arrowright') || keys.has('d')) nx = 0.75;
    if (keys.has('arrowup') || keys.has('w')) ny = 0.75;
    if (keys.has('arrowdown') || keys.has('x')) ny = -0.75;
    game.steer(nx, ny, dt);
    game.update(dt, time);
  }

  /* ---------- arranque ---------- */
  rebuildWorld();
  resize();
  if (!core.unsupported && !worldOk) {
    console.warn('[galactica] el mundo no pudo inicializarse por completo');
  }
  loop.start();
  ui.setSectorName('mapa · una galaxia que se recorre');

  const onVis = () => {
    engine.handleVisibility(document.hidden);
  };
  document.addEventListener('visibilitychange', onVis);

  /* ---------- API pública ---------- */
  window.GALACTICA = {
    mode: 'experience',
    goTo,
    goMap,
    openStudio,
    startGame,
    openLore,
    openAiLab,
    openZion,
    get sectorIndex() {
      return current;
    },
    dispose() {
      loop.dispose();
      gate.dispose();
      input.dispose();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      intro && intro.dispose();
      exitGame();
      nebula && nebula.dispose();
      galaxy && galaxy.dispose();
      vignettes && vignettes.dispose();
      scenePoints && scenePoints.dispose();
      warp && warp.dispose();
      quad && quad.dispose();
      core.dispose();
      engine.dispose();
      studio && studio.dispose();
      lorePanel && lorePanel.dispose();
      aiPanel && aiPanel.dispose();
      zionPanel && zionPanel.dispose();
      ui.dispose();
      canvas.remove();
      delete window.GALACTICA;
    },
  };

  return window.GALACTICA;
}

/* ==================================================================== */

export function boot() {
  const root = mountPoint();
  const mode = detectMode();
  if (mode === 'studio') return bootStudioOnly(root);
  return bootExperience(root);
}

// A module can finish loading after the user has left the route. Only
// the active React mount may replace the scene. Standalone pages omit mount.
const mount = new URL(import.meta.url).searchParams.get('mount');
if (!mount || document.getElementById('galactica-root')?.dataset.mount === mount) {
  window.GALACTICA?.dispose?.();
  boot();
}
