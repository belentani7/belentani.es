# WebGL — belentani.es/webgl

Sub-app de visualización WebGL2 autocontenida servida como estático bajo `https://belentani.es/webgl/`.

## Contenido
- `index.html` — página principal con canvas y controles accesibles
- `app.js` — punto de entrada ESM; importa módulos del motor y las demos
- `styles.css` — estilos accesibles, `prefers-reduced-motion`, subpixel
- `engine/` — motor WebGL2 mínimo: `math.js`, `gl.js`, `renderer.js`, `scene.js`, `shaders.js`, `fallback.js`, `registry.js`
- `demos/` — escenas: `ocean.js` (océano animado), `galaxy.js` (partículas espiral), `catamaran.js` (catamarán low-poly)
- `tests/check_static.mjs` — verificación estática de archivos, URLs externas y imports

## Reglas
- Sin build, sin CDN, sin paquetes npm, sin `import` de librerías externas
- Rutas relativas únicamente (`./app.js`, `./engine/...`)
- CSP-compatible: ningún `<script>` inline en `index.html`
- Se sirve desde `public/` como estático; ruta pública: `/webgl/`

## Verificación local
```bash
node tests/check_static.mjs
```
