# AGENTS.md — belentani.es

> **Template:** `../../belentani-forge/templates/AGENTS.md.template`
> **Project overrides:** See below.

## ¿Qué es este repositorio

BELENTANI — Universo Artístico, Galáxia WebGL & Consultoria NOIACORE (`belentani.es`). Sitio personal con Next.js, rutas API y contenido en 4 idiomas.

## Stack

- Next.js, pnpm, TypeScript, HTML/CSS/JS estático
- Despliegue: Vercel

## Cómo ejecutar

1. Clonar o abrir la carpeta en el editor.
2. `pnpm install` y `pnpm run dev`.
3. Abrir `http://localhost:3000` en el navegador.

## Despliegue

- `vercel.json` con build `pnpm build`, output `.next`, región `iad1`.
- Producción en `https://belentanies.vercel.app`.

## Seguridad

- No commitear `.env`, claves ni secretos. Usar variables de entorno de usuario.
- Escaneo de secretos: `.gitleaks.toml` (gitleaks).

## Licencia

MIT (código del ecosistema © Pedro Marcos Santos Belentani).

## Idioma de documentación

Português > Español > English + Català

---

Generado desde plantilla NOIACORE forge. Revisar y completar antes de publicar.


---

## Stack GK aplicado (gk.txt) — especificación complementaria

Este repositorio sigue el dossier `C:\Users\USER\Desktop\gk.txt` (Python 3.15 + WebGL/WebGPU + MCP + bases de datos + big data de sonido). Resumen normativo:

### Frontend / WebGL
- TypeScript / ES Modules; Three.js r187+ con WebGPURenderer -> fallback WebGL2.
- Shaders GLSL ES 3.00 / WGSL (TSL). Texturas KTX2 (Basis Universal); geometría GLB (glTF 2.0/2.1) + Meshopt/Draco.
- Presupuestos UHD 620: <100-150k triángulos visibles, <100 draw calls, KTX2 <=2048^2.

### Backend / Python
- Python 3.12+ (objetivo 3.15: lazy imports, UTF-8 por defecto, free-threading opcional); uv gestiona dependencias.
- FastAPI/Starlette + Pydantic v2 en APIs; validación en frontera.

### Agentes / MCP
- MCP Python SDK v2.3.0 (MCPServer, mcp-types, OpenTelemetry); protocolo MCP 2026-07-28 stateless.
- Transportes stdio (local) y Streamable HTTP (remoto con auth).

### Datos / Big Data
- SQLite (.db, WAL) para estado/OLTP; DuckDB (.duckdb) para analítica; PostgreSQL+pgvector en producción.
- LanceDB/Qdrant para embeddings (CLAP 512d); Parquet (Zstd) y Arrow IPC zero-copy para intercambio columnar.
- WebDataset (.tar shards) para datasets multimedia masivos.

### Audio / DSP
- Web Audio API + AudioWorklet (128 muestras @48 kHz); PannerNode HRTF.
- Salida web: Opus 96 kbps (~0.7-1.4 MiB/min); archivo: FLAC (-8) desde WAV/BWF 44.1/48 kHz 24-bit.
- Loudness: loudnorm I=-14 LUFS, TP=-1.5 dBTP (Spotify). Fórmula: bytes=sr*ch*(bits/8)*seg.
- Python: librosa, soundfile, pyloudnorm, ffmpeg; features mel/MFCC/CLAP.

### Seguridad
- Nunca commitear .env, *.pem, id_rsa*; gitleaks obligatorio (ver hygiene.yml / .gitleaks.toml).
- Secrets solo en variables de entorno de usuario (Windows); citar nombre + últimos 4 chars.
