# AGENTS.md — BELENTANI Artist Universe

<!-- BELENTANI-WEBGL-CANONICAL:BEGIN -->
## Política prioritaria del producto (CANONICAL)
- Este repositorio es belentani.es, no _TEMPLATES. Una sola versión activa en main; conservar historial y cambios útiles. No crear ramas, repositorios ni prototipos paralelos.
- Las instrucciones específicas del producto prevalecen sobre la plantilla tecnológica histórica de abajo. Las versiones y herramientas de esa plantilla son orientativas: verificar los manifiestos y lockfiles reales antes de modificar el stack.
- Mantener la experiencia audiovisual cinematográfica, movimiento, profundidad, interacción y sonido funcional. El fallback accesible no sustituye la experiencia visual cuando WebGL está disponible.
- Verificar render real en móvil y escritorio, GPU integrada, pérdida de contexto, carga de medios, rutas, controles, consola y errores. Conservar los efectos y las eras existentes; no sustituirlos por una página editorial plana.
- No iniciar nuevos despliegues Vercel. Desplegar solo en el destino de producción existente y autorizado tras pruebas; no declarar producción verificada sin comprobar URL y SHA.
- Python es una herramienta de auditoría, automatización y backend cuando el producto lo requiera; no reemplazar el frontend WebGL funcional por una plantilla.


## Auditoría forense y cierre canónico
- Antes de editar, define finalidad, requisitos, arquitectura y criterios de aceptación; justifica cada archivo por función, dependencias, procedencia, licencia, uso y componente. Registra evidencias por SHA en el banco canónico existente; no confundir inventario con auditoría funcional.
- Examina todas las refs e historias accesibles, PR, tags, acciones, enlaces, dominios y despliegues; compara árboles por ruta y blob SHA, también cuando no exista ancestro común. No fusiones historias inconexas ni elimines ramas sin evaluación y recuperación demostradas.
- Contrasta soluciones con repositorios de referencia pertinentes, sus licencias y pruebas. Conserva la identidad del producto y el código propio; no introduzcas plantillas o dependencias sin justificación.
- Verifica rutas, recursos, UI, accesibilidad, rendimiento, seguridad y funcionalidad real. Exige evidencia de pruebas antes/después, commit trazable, CI del SHA y smoke en producción autorizada. Marca los controles no ejecutados o bloqueados explícitamente.

## Alcance y verificación
- Lee README.md y los scripts de package.json antes de modificar código. Respeta las instrucciones más específicas que existan en subdirectorios.
- Limita cada cambio al producto o ruta solicitada; conserva canon narrativo, identidad visual y medios originales.
- Tras cambios de código, ejecuta pnpm typecheck, pnpm test y pnpm build cuando las dependencias estén disponibles; informa qué se ejecutó y qué falló. No afirmes que un despliegue está verificado sin abrirlo.
- No añadas claves, tokens, medios privados ni datos personales. Usa .env.example para documentar variables sin valores secretos.

## Frontend
- Prioriza HTML semántico, navegación por teclado, estados de foco visibles, texto alternativo útil, contraste legible y controles accesibles. La información y las acciones principales deben existir en el DOM fuera de canvas.
- Respeta prefers-reduced-motion y ofrece controles para pausar animaciones largas. Prueba móvil, escritorio y conexiones lentas; carga de forma diferida efectos y medios que no sean esenciales para la primera vista.
- Mide antes de optimizar: revisa peso de JavaScript, imágenes, interacción y estabilidad visual en dispositivos representativos. Mantén el contenido esencial disponible sin efectos 3D.
- Reutiliza componentes y estilos existentes; no insertes una segunda pila de render ni un framework nuevo sin necesidad demostrada.

## WebGL y React Three Fiber, solo en rutas 3D
- Detecta soporte de WebGL y ofrece una alternativa visual y de navegación cuando no haya contexto, se pierda o el dispositivo sea limitado.
- Detén el bucle de render cuando la escena esté oculta o no cambie; libera geometrías, materiales, texturas y listeners al desmontar. Gestiona la pérdida y recuperación del contexto.
- Ajusta resolución interna, DPR, tamaño de texturas y complejidad de escena según mediciones; agrupa draw calls y evita trabajo GPU innecesario.
- La escena debe tener equivalente accesible en HTML; una interacción importante nunca dependerá solo de hover, arrastre o color.

## GitHub y revisión
- Mantén los permisos de Actions mínimos y no expongas secretos en logs ni en PR de forks.
- Para cambios visuales incluye capturas o descripción de rutas afectadas y comprobación de teclado, movimiento reducido y fallback.
- No declares que un repositorio es duplicado por nombre, ni borres historial o archivos originales sin comprobar referencias y procedencia.

Referencias oficiales: https://cursor.com/docs/rules · https://learn.microsoft.com/en-us/microsoft-edge/accessibility/design · https://learn.microsoft.com/en-us/microsoft-edge/devtools/speed/get-started · https://docs.github.com/en/actions/reference/security/secure-use · https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
<!-- BELENTANI-WEBGL-CANONICAL:END -->

## Referencia tecnológica histórica (subordinada a la política anterior)

## ¿Qué es este repositorio

`belentani.es` — BELENTANI Artist Universe

**Tipo**: experiencia web artística y WebGL

## Stack Unificado

### Frontend / WebGL
- **TypeScript** + **React** (si aplica) / Vanilla ES Modules
- **Vite** (dev/build) o **Next.js** (SSR)
- **Three.js r187+** con **WebGPURenderer** → fallback **WebGL2**
- **GSAP** para animaciones
- **WGSL / GLSL ES 3.00** para shaders
- **KTX2 (Basis Universal)** para texturas GPU
- **GLB (glTF 2.0/2.1) + Meshopt/Draco** para geometría

### Backend / Python Core
- **Python 3.12+** (3.15 preferred: lazy imports, UTF-8 default, free-threading opcional)
- **uv** para gestión de dependencias y entornos (`uv init`, `uv add`, `uv run`)
- **FastAPI** / **Starlette** para APIs
- **Pydantic v2** para validación
- **DuckDB** (analítica embebida) + **SQLite** (OLTP embebido) + **PostgreSQL + pgvector** (producción)
- **LanceDB / Qdrant** para búsqueda vectorial (embeddings CLAP 512d)
- **Polars / PyArrow / Apache Parquet** para Big Data columnar
- **WebDataset (.tar.zst shards)** para datasets multimedia masivos

### Audio / DSP
- **Web Audio API** + **AudioWorklet** (hilo de audio 2.67 ms @48kHz)
- **Opus 96 kbps** (web/streaming) + **FLAC -8** (archivo lossless)
- **loudnorm=I=-14:TP=-1.5** (Spotify/Audio streaming standard)
- **librosa / soundfile / pyloudnorm / ffmpeg** para procesamiento Python
- **CLAP embeddings** (512d) para búsqueda semántica de audio

### Agentes / MCP
- **MCP Python SDK v2.3.0** (`MCPServer`, `mcp-types`, OTel, stdio/Streamable HTTP)
- **Protocolo MCP 2026-07-28** (stateless, `server/discover`, MRTR, Tasks extension)
- **Transporte**: `stdio` (local) + `streamable-http` (remoto)
- **Servidores MCP estándar**: `filesystem-mcp`, `database-mcp`, `audio-mcp`, `graphics-mcp`, `webgl-mcp`, `agent-mcp`, `memory-mcp`, `knowledge-mcp`, `analytics-mcp`

### Datos / Big Data
- **Apache Parquet** (128 MB - 1 GB row groups, Zstd)
- **Apache Arrow IPC** (.arrow/.feather, zero-copy Python↔Rust/C++)
- **Zarr v3** (chunks 1-16 MB, Blosc/Zstd) para tensores/espectrogramas
- **Safetensors** para pesos de modelos
- **Data Lake**: Bronze (raw) → Silver (clean/Parquet) → Gold (app-ready)

### Infraestructura
- **Node.js 20+**, **pnpm** workspaces para monorepos
- **Docker** / **OCI** containers
- **HTTP/3 (QUIC)**, **WebTransport**, **WebSockets**
- **Brotli** (web) / **Zstandard** (archivos) para compresión
- **SHA-256** content-addressable storage para deduplicación

## Cómo ejecutar

### Python (uv)
```bash
uv sync                    # Instala deps desde uv.lock
uv run python -m <modulo>   # Solo si el proyecto declara un módulo Python
uv add paquete         # Añade dependencia
```

### Node.js (pnpm)
```bash
pnpm install               # Instala deps
pnpm dev                   # Desarrollo
pnpm build                 # Build producción
pnpm typecheck             # TypeScript check
pnpm lint                  # ESLint
pnpm test                  # Tests
```

### MCP Server
```bash
uv run server.py           # stdio transport
uv run server.py --transport streamable-http  # HTTP transport
```

## Despliegue

- **Frontend**: destino existente autorizado; GitHub Pages / Cloudflare Pages solo si corresponde al proyecto
- **Backend**: Railway / Fly.io / Cloudflare Workers / Docker
- **MCP**: stdio (local) o Streamable HTTP (remoto con auth)
- **Datos**: MinIO/S3 + DuckDB/Parquet + Qdrant/LanceDB

### Checklist pre-deploy
- [ ] Build exitoso (`pnpm build` / `uv run python -m build`)
- [ ] Typecheck limpio (`pnpm typecheck` / `uv run pyright`)
- [ ] Lint limpio (`pnpm lint` / `uv run ruff check`)
- [ ] Tests pasan (`pnpm test` / `uv run pytest`)
- [ ] gitleaks limpio (`gitleaks detect --source .`)
- [ ] No secretos en `.env`, `.env.local`, `secrets/**`, `*.pem`, `id_rsa*`
- [ ] Variables de entorno en User scope: `[Environment]::SetEnvironmentVariable("KEY", "val", "User")`

## Seguridad

- **NUNCA** commitear `.env`, claves, secretos, `*.pem`, `id_rsa*`
- **gitleaks** en pre-commit y CI (`.gitleaks.toml` estándar)
- Rotar claves expuestas inmediatamente (VERCEL_OIDC_TOKEN, API keys, etc.)
- Secrets solo en variables de entorno de usuario (Windows)
- Citar claves: nombre + últimos 4 chars máximo
- `AGENTS.md` y `hygiene.yml` se conservan; las reglas de editores y agentes se mantienen fuera del repositorio de producto

## Licencia

Consultar LICENSE: derechos reservados sobre el material original, sin alterar licencias de terceros ni derechos válidamente concedidos anteriormente.

## Idioma de documentación

**Português > Español > English (+ Català)**

---

*Referencia histórica de NOIACORE forge; no impone herramientas no presentes en este repositorio.*

<!-- BELENTANI-10X-SMALL-MODELS:BEGIN -->
## Protocolo 10× (Modelos Pequeños) y Taxonomía
- **Manifiesto inmutable:** `C:\Users\USER\.belentani\MANIFESTO_INMUTABLE_BELENTANI.md` (`.sha256` verificable; no editar en silencio).
- **Dividir en 10 lotes (~10% c/u):** En modelos pequeños o contexto acotado, dividir TODA tarea, lectura o cambio en 10 micro-pasos atómicos (`01/10` alcance → `02/10` contrato → `03/10` repro/test → `04..06/10` slices → `07/10` a11y/perf → `08/10` gitleaks → `09/10` lint/build/test → `10/10` smoke + checkpoint). Leer máximo ~100 líneas por vista.
- **Nem toda ferramenta é repositório:** Separar **Repos Git** (código + tests + historial) de **Herramientas/CLIs/MCPs/Skills/Scripts** (`.noiacore/mcp-servers`, `Desktop/VibeClean`, `BELENTANI-AGENT-TOOLS`, `.belentani/agent-harness`, `gh`/`uv`/`gitleaks`) y de **Artefactos/Mídia/Backups** (`G:\Mi unidad`, Desktop dumps). No contar herramientas como repos ni forzar plantillas de app sobre utilidades.
- **Botón Honesto y privacidad:** Reportar solo `PASÓ | FALLÓ | NO EJECUTADO | NO APLICA` con salida real; nunca leer `00_PRIVADO_SENSIBLE/**`, `04_LEGAL_Y_DEFENSA/**` ni credenciales; mantener separados artista, clientes y educación.
<!-- BELENTANI-10X-SMALL-MODELS:END -->
