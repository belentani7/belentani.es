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