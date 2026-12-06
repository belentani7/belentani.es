# BELENTANI Universe v2

Sitio de artista + universo WebGL2 + laboratorio, en un solo proyecto Vite + TypeScript + three.js.
Sin CDN, sin API keys, sin red después de la carga. Cuatro idiomas: PT-BR, ES, CA, EN.

## Rutas

| Ruta | Qué es | Motor |
|---|---|---|
| `/` | Artista: obra, ficha y enlaces oficiales | HTML + i18n |
| `/universo/` | Nueve constelaciones navegables | three.js / WebGL2, con mapa 2D si no hay WebGL2 |
| `/lab/` | Generador de constelaciones + clasificador Trust & Safety | Canvas 2D + modelo lineal entrenado en el navegador |

## Cómo se ejecuta

```powershell
npm install          # solo la primera vez (o reutiliza node_modules del scaffold)
npm run dev          # http://127.0.0.1:4174
npm run build        # tsc --noEmit && vite build  -> dist/
npm run preview      # sirve dist/ en http://127.0.0.1:4180
npm run verificar    # Playwright: HTTP, consola, WebGL2, i18n y métricas reales
```

En este equipo `node_modules` es una **junction** a
`PROYECTOS\_scaffold\webgl-lab\node_modules` (three 0.187, vite 8, typescript 7, playwright 1.65).
Está en `.gitignore`: para un clon limpio, `npm install`.

## Verificación (medida, no supuesta)

`npm run verificar` levanta un servidor estático efímero sobre `dist/` y abre las tres rutas con
Chrome real. Comprueba, por ruta:

- HTTP 200 y `document.title` propio.
- Cero errores de consola, cero `pageerror`, cero peticiones fallidas.
- `window.__belentani.ready === true` (marca que publica la app cuando terminó de montar).
- Universo: canvas pintado y 9 nodos.
- LAB: 5 muestras de paleta, 4 métricas y exactitud ≥ 0,70.
- i18n: los cuatro botones cambian `document.documentElement.lang` y el texto.

Última ejecución (06/12/2026, Chrome instalado, ANGLE/SwiftShader):

```
artista   HTTP 200 · consola limpia · 4 idiomas
universo  HTTP 200 · WebGL2 · canvas 1280×670 · 9 nodos · consola limpia
lab       HTTP 200 · canvas 676×422 · 5 colores · accuracy 0,857 · precision 1,000 · recall 0,714 · F1 0,833
i18n      es -> en -> ca sin errores
```

## De dónde salen los datos

- **Artista, obra y ficha**: `https://www.belentani.es` (leído el 06/12/2026). Nada inventado: ni
  canciones, ni fechas, ni cifras, ni enlaces.
- **Nombres de los nodos del universo**: archivo `BELENTANI_HTML_INDIVIDUALES.zip`
  (11 capítulos JUDAS). El mapa muestra 9 y lo dice en la propia página.
- **Clasificador**: 42 casos sintéticos escritos para esta demo. No son datos de usuarios reales.

## Límites conocidos

- El chunk del universo pesa ~550 kB sin comprimir (136 kB gzip) porque incluye three.js. Es el
  único chunk grande; el resto son < 20 kB.
- El clasificador es una demo: 42 casos, modelo lineal, sin validación cruzada. No es moderación de
  producción y la propia página lo advierte.
- La verificación usa ANGLE/SwiftShader (GPU emulada). En Intel UHD 620 el DPR está limitado a 2 y
  la escena no usa post-proceso, pero el rendimiento real en esa GPU no está medido aquí.

## Estructura

```
index.html            artista
universo/index.html   universo
lab/index.html        laboratorio
src/i18n.ts           diccionarios PT/ES/CA/EN + selector accesible
src/theme.css         tokens, layout, foco, movimiento reducido
src/shell.ts          arranque común + marcador de estado
src/galaxy.ts         escena three.js y mapa 2D de respaldo
src/lab.ts            generador determinista + clasificador + métricas
scripts/verificar.mjs verificación end-to-end
```
