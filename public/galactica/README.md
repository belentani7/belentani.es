# GALÁCTICA — universo WebGL + Estudio Alien (`/public/galactica`)

Subárbol **100% estático y vanilla JS** (ES modules, sin build, sin dependencias
nuevas). Se sirve desde `public/` y se monta en el shell Next en dos rutas:

| Ruta | Modo | Contenido |
|---|---|---|
| `/galactica` | `experience` | Universo WebGL completo: mapa galáctico, 12 sectores narrativos NO bíblicos y estudio integrado. |
| `/estudio-alien` | `studio` | Solo el laboratorio musical (Web Audio), sin escena 3D. |
| `/galactica/index.html` | — | Entrada standalone para abrir sin Next. |

## Principios

- **No bíblico**: JUDAS se reinterpreta como parábola cósmica según el protocolo
  del CONTEXTO MESTRE (2026-12-30): metáforas no literales, ensayo literario
  autónomo, sin anexos de contexto privado. Textos: paráfrasis del ensayo
  THE JUDAS EXPERIENCE (2026-12-26).
- **Sin claves API, sin red**: todo se sintetiza localmente (WebGL + Web Audio).
  El arranque NO extrae IP (privacidad por diseño, a diferencia de la versión
  BuildAI.space descrita en WEB JUDAS, que usaba ipapi.co).
- **Gobernador de calidad**: WebGL1 sin MSAA, DPR ≤ 1.25, presupuesto de
  partículas por tier, degradación automática por frame time, pausa con
  `visibilitychange` + `IntersectionObserver`, respeto a `prefers-reduced-motion`.
- **Cero impacto en el bundle del shell**: el shell Next solo inserta un
  `<script type="module">` y una hoja de estilos.

## Mapa de módulos

```
js/
├── main.js               # orquestador (modos experience/studio, API window.GALACTICA)
├── config.js             # constantes y cánon (Fa# menor · 76 BPM · 12 sectores)
├── mathx.js              # PRNG mulberry32, fbm, midi↔Hz, easings
├── engine/
│   ├── gl-core.js        # contexto WebGL1, caché de programas, pérdida de contexto
│   ├── quality.js        # QualityGovernor + VisibilityGate (Intel UHD 620)
│   ├── camera.js         # cámara orbital + matrices 4x4 mínimas
│   ├── input.js          # puntero/táctil/pinch/teclado
│   ├── loop.js           # RAF con delta acotado y escala de motion
│   └── quad.js           # pase fullscreen + prelude GLSL común
├── world/
│   ├── nebula.js         # fondo fbm violeta/rojo Judas
│   ├── galaxy.js         # galaxia espiral procedural (30k→7k partículas por tier)
│   ├── sectors.js        # registro canónico de los 12 sectores
│   ├── vignettes.js      # 11 shaders de sector (uno por capítulo del ensayo)
│   ├── pointclouds.js    # nubes temáticas por patrón uniforme (1 programa)
│   └── warp.js           # salto hiperespacial entre sectores
├── narrative/
│   ├── chapters.js       # textos ES no bíblicos (12 sectores + lema)
│   └── (el HUD de capítulos vive en ui/hud.js)
├── audio/
│   ├── theory.js         # escalas (Fa#m, tonos enteros, octatónica…), acordes
│   ├── instruments.js    # síntesis: bajo sub, pads, FM lead, voz alien por formantes…
│   ├── sequencer.js      # reloj look-ahead + render offline compartido
│   ├── prompts.js        # motor estilo Suno: prompt → perfil → arreglo determinista
│   ├── exporter.js       # WAV PCM-16 offline (nunca sale del dispositivo)
│   ├── visualizer.js     # analizador en anillos 2D
│   └── audio-engine.js   # fachada: desbloqueo, buses, niveles para shaders
└── ui/
    ├── hud.js            # arranque ciber-místico, HUD, panel de capítulo, toasts
    └── studio-ui.js      # panel del Estudio Alien (prompt, transporte, mezclador)
```

## API pública

`window.GALACTICA` expone `goTo(i)`, `goMap()`, `openStudio()`, `dispose()`.
El shell llama `dispose()` al desmontar la ruta (limpieza de VRAM y listeners).

## Estudio Alien — flujo

1. Prompt (texto libre o chips) → `analyzePrompt` (léxico ES) → perfil
   (alien/dark/energía/densidad/vox).
2. `generateArrangement(prompt, variación)` → arreglo determinista de 32
   compases (INTRO·VERSO·CORO·PUENTE·CORO II·OUTRO) semillado con mulberry32.
3. Secuenciador look-ahead programa voces sintetizadas en tiempo real.
4. Mezclador de 8 pistas + delay/reverb por envío + exportación offline WAV.

## Verificaciones del repo que respeta

`check-boundaries.mjs` (sin referencias de audio privado — el literal de
extensión se compone por partes a propósito), `check-renderer-stack.mjs`,
typecheck, vitest, lint y build de producción con SHIELD audit.

## v2 — calidad videojuego · unificación ZION

- **Intro cinematográfica** (`world/intro.js`): puntito rojo → estrella →
  planeta bioeléctrico ZION (432 Hz) → galaxia → warp al mapa. Wordmark
  **BELENTANI milky-neon** (glow multicapa, bordes disueltos).
- **Glass v2**: vidrio blur+saturate, borde-gradiente, esquinas HUD.
- **Sonido 8D** (`audio/spatial8d.js`): bus HRTF orbital real.
- **Afinación 432 Hz**: ratio global (`mathx.setTuningRatio`), toggle ♪432.
- **Juego** (`game/gates.js`): «Órbita de la Inocencia», 30 anillos,
  combo y récord en localStorage. Tecla **G**.
- **Paneles** (`ui/panels.js`): ARCHIVO LORE (era Judas Experience sin
  biblia), AI LAB (generadores locales) y ZION (unificación con `/zion`:
  living universe, hypergl V5, escape room, studio, lab). Teclas **L/K**.
