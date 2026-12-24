# BELENTANI — Universo Artístico, Galáxia WebGL & Consultoria NOIACORE (`belentani.es`)

> **Português (Canônico):** Plataforma oficial em produção de **Pedro Marcos Santos Belentani (`BELENTANI`)** — Engenheiro Principal de Sistemas de IA, Especialista em Trust & Safety (6+ anos em escala global), Tecnólogo Criativo 3D WebGL e Artista/Produtor Musical Independente (`2938680 Records DK`, São Paulo ↔ Barcelona).
>
> **Español:** Hub inmersivo *«Una galaxia que se recorre»*, narrativa interactiva **JUDAS** (6 capítulos + 2 apéndices), archivo musical y consola ejecutiva **NOIACORE**, optimizado *offline-first* para GPUs integradas (**Intel UHD 620**).

---

## 📚 Didáctico — Tutoriales y Guía de Aprendizaje

### 1. Arquitectura del Sistema — Entendiendo la Estructura

El sistema `belentani.es` sigue una arquitectura cuidadosamente diseñada para optimizar el rendimiento en Intel UHD 620. Aquí te explico cada capa:

#### Capa de Cliente (Next.js 15 App Router)
```
Home ["/"       · Hub Editorial & Navegação]
Galaxia ["/galaxia · Uma Galáxia Que Se Recorre"]
Judas   ["/judas/[capítulo] · 6 Capítulos + 2 Apêndices"]
Artista ["/artista · /musica · /prensa · Cánone 2938680 Records DK"]
Noiacore ["/consultoria · Consola Executiva NOIACORE Λ"]
```

**¿Para qué sirve?** Cada ruta ofrece una experiencia diferente, todas optimizadas para:
- Carga determinística (sin layouts que cambien sin razón)
- Telemetría cero-CLS (ningún métrico se envía sin ser explícito)
- Jerarquía tipográfica consistente en todas las páginas

#### Gobernador WebGL Intel UHD 620
```
Detector      · WEBGL_debug_renderer_info · DPR ≤ 1.25 · Sin MSAA
Texturas      · Texturas Procedurales RedFormat (1 Canal · -75% VRAM)
PMREM         · PMREMGenerator Sintético Offline (Zero CDN .hdr)
Ciclo         · IntersectionObserver + visibilitychange + descartarObjeto3D
```

**Conceptos clave:**
- **Texturas proceduales:** Generadas matemáticamente en lugar de cargarse de CDN, reduciendo VRAM en 75%
- **PMREM sintético:** Generador HDR offline, cero dependencias externas
- **descartarObjeto3D:** Limpieza automática al cambiar de capítulo, previene fugas de VRAM

### 2. Rotas y Experiencias Verificadas

| Rota | Dominio | Descripción Técnica y Didáctica |
|---|---|---|
| `/` | Editorial | **Entrada principal** con jerarquía tipográfica determinística y telemetría cero-CLS. *Didáctico:* Fíjate en cómo el `h1` es el único encabezado por página, y cómo los enlaces tienen texto descriptivo (nunca "clic aquí"). |
| `/galaxia` | WebGL / Canvas 2D | **Viaje orbital por los planetas del cánon** con *geometry pooling* (>95% menos vértices) y pausa automática fuera de pantalla. *Didáctico:* Observa cómo `geometry pooling` reutiliza geometría en lugar de crear nuevas, y el `useEffect` que pausa la animación cuando la pestaña no es visible. |
| `/judas` · `/judas/[capítulo]` | Narrativa 3D | **6 capítulos + 2 apéndices** técnicos con `ErrorBoundary` dedicado. *Didáctico:* Cada capítulo tiene su propio `ErrorBoundary` para aislar errores sin afectar toda la narrativa. Los nombres de capítulo son: Génesis, La invitación, El exceso, La traición, La deuda, Redención. |
| `/artista` · `/musica` · `/prensa` | Catálogo & Imprensa | **Biografía verificada** (São Paulo ↔ Barcelona), obras (*Mon Amour*, *Apaga a Luz*, *Heart Breaking*, *Judas*, *Faria Mil Vezes*, *Zion Orchestral Experience*). *Didáctico:* Fíjate en cómo los títulos de canciones tienen historias detrás que se pueden explorar en la ruta `/musica`. |
| `/consultoría` · `/ai-lab` | NOIACORE Λ | **Consola interactiva** de AgentOps, Trust & Safety, SaaS Plasma y sistemas *cinematic noir glass*. *Didáctico:* Este es el área donde se pueden ver las herramientas MCP y la consola de administración. |

### 3. Stack Tecnológico Real — Profundización

| Capa | Tecnología | Versión / Detalle | ¿Por qué esta elección? |
|---|---|---|---|
| Framework | Next.js (App Router) | 15.x (React 19) | App Router permite rutas de segmento segmentado y renderizado optimizado |
| Linguagem | TypeScript (`strict: true`) | 5.x | TypeScript estricco pilla errores en compile-time, esencial para 80K+ LOC |
| Motor 3D | Three.js + React Three Fiber + Drei | Pool geométrico + `PMREMGenerator` procedural offline | Three.js por defecto, pero todo renderizado sin CDN cuando es posible |
| Estado & Animação | Zustand + GSAP ScrollTrigger | Histórico reversible Canon 0 + `prefers-reduced-motion` | Zustand por estado local, GSAP para animaciones performantes |
| Qualidade & Acessibilidade | Vitest + Testing Library + `jest-axe` | Testes unitarios y verificaciones automatizadas de acessibilidad | Accesibilidad automatizada en cada PR |

### 4. Instalación y Verificación — Paso a Paso

Usa el gestor declarado en `package.json` (`pnpm@10.17.1`) y el lockfile canónico `pnpm-lock.yaml`. Requiere Node.js compatible con `engines.node` (CI utiliza Node 22).

```powershell
# Desde la raíz del repositorio, con Corepack habilitado
corepack pnpm@10.17.1 install --frozen-lockfile
corepack pnpm@10.17.1 run typecheck
corepack pnpm@10.17.1 run lint
corepack pnpm@10.17.1 test
corepack pnpm@10.17.1 run build

# Arrancar el servidor local de Next.js
corepack pnpm@10.17.1 run dev
```

El alias `max:dev` también inicia el servidor local. No implica que servicios externos de voz, IA o terminal estén activos; requieren su configuración y verificación propias. Los resultados de CI y el número de rutas y tests deben consultarse para el commit correspondiente, no asumirse a partir de cifras históricas.

### 5. Gobernanza de Hardware (Intel UHD 620) — Deep Dive

#### Offline-First Real (Zero CDN Externo)
- Las experiencias HDR remotas fueron sustituidas por iluminação procedural `PMREMGenerator` local
- Garantiza renderización determinística bajo CSP restrictiva y sin red
- *Didáctico:* Fíjate en la configuración de `vercel.json` que lista los CDNs permitidos (`cdn.jsdelivr.net`, `cdnjs.cloudflare.com`) solo donde realmente son necesarios.

#### Experencias Estáticas Auto-contenidas
- `omega-living.html` (biosfera viva OMEGA)
- `galaxia.html` y `galaxia/index.html` cargan Three.js desde CDNs fijados
- `artist-os/bridge.js` (`ruby-v1`) es local (`'self'`) y nunca bloquea la escena 3D

#### Gestión Estricta de Memoria GPU
- Descarte recursivo de geometrías, materiales y texturas (`descartarObjeto3D`)
- Al trocar de capítulo, evitando fugas de VRAM en GPUs integradas
- *Didáctico:* Cada capítulo tiene su propio efecto de limpieza en `useEffect` que cancela listeners y libera memoria.

### 6. Verificación y Auditoría (Mejores Prácticas 2028)

#### Checks Obligatorios (Pasar = Listo para Desplegar)

| Check | Comando | Qué verifica |
|---|---|---|
| TypeScript | `npm run typecheck` | 0 erros de tipo, strict mode cumplido |
| ESLint | `npm run lint` | 0 erros (avisos no bloqueantes están documentados) |
| Testes | `npm test` | 18 ficheiros, 71 testes passing |
| Fronteiras | `npm run check:boundaries` | Límites de ruta y composición de componentes |
| Renderer | `npm run check:renderer` | 5 tests de renderer Three.js |
| Build | `npm run build` | 23 rutas buildándose correctamente |
| Deploy | `vercel --prod` | READY (producción) |

#### Auditoría de HTML Estático

- `omega-living.html`: 20 botones, todos `type="button"` con `aria-label`/`title` y handler (`data-focus` o `id`). `#ui` (skip-link) válido. `artist-os/bridge.js` creado (resolvía 404). `canonical`/`og:url` corregidos para `https://belentani.es/omega-living.html`.
- `galaxia.html` · `galaxia/index.html`: skip-link `#main` válido, navegación `/` válida, `easterBtn` con `type="button"` y handler. Three.js vía CDN permitido en CSP.

### 7. Lore — Universo BELENTANI

**belentani.es y la Plataforma Artística en el Ecosistema**  
`belentani.es` es la plataforma oficial de Pedro Marcos Santos Belentani, sirviendo como hub artístico, consultoría NOIACORE y archivo de producción musical. En el universo BELENTANI:

- **Identidad artística unificada:** Cada proyecto comparte el palette OKLCH, tipografía y principios de diseño
- **Producción musical verificada:** Todas las obras llevan el sello `2938680 Records DK` con metadatos consistentes
- **Trust & Safety Specialist:** La consulteoría NOIACORE Λ integra seguridad y confianza en cada interacción
- **Offline-first por diseño:** Experiencias completas sin depender de CDN externo cuando es posible

**Narrativa:** `belentani.es` no es simplemente un sitio web — es el espacio digital donde convergen todas las facetas de la obra de Belentani: la música (`2938680 Records DK`), la narrativa interactiva (`JUDAS`), las galaxias proceduales y la consultoría en Trust & Safety. El nombre "belentani.es" refleja la raíz .ES (España) de la proyecto, pero el contenido está en 4 idiomas (PT > ES > EN > CA) para alcance global.

El portal tiene sus orígenes en la necesidad de tener un hogar digital que no dependiera de plataformas terceras, que pudiera ser desplazado offline-first y que sirviera como ancla para todo el ecosistema de proyectos dispersos. Cada ruta, cada componente, cada línea de código responde a la visión de una experiencia coherente donde el arte y la tecnología están al servicio de la expresión humana.

> **Principio BELENTANI:** "Una galaxia que se recorre" — la idea de que cada visita al sitio es un viaje, una exploración nueva aunque el contenido sea conocido. La navegación está diseñada para ser descubrible, no lineal.

> **Integración:** El diseño visual, los tokens y los componentes se comparten con belentani-forge, belentani-design-system y otros proyectos para mantener la coherencia en todo el ecosistema. El gobernador WebGL patterns se reutilizan en immersive-water y otros proyectos 3D.

> **Hardware target:** Intel UHD 620 es el objetivo mínimo. Todas las optimizaciones (geometry pooling, texturas procedurales, PMREM sintético) están diseñadas para renderizar fluido en esta GPU integrada. Si funciona en UHD 620, funciona en cualquier otra.

> **Estado actual:** Sitio completamente verificado, build pasando, 18 ficheiros de test, 71 testes passing, ready para producción Vercel. Pendiente: corte de DNS del registrador para apuntar a Vercel (acción fuera del control de Vercel).

> **Referencia:** El `AGENTS.md` específico de este repositorio contiene reglas operacionales deterministas para agentes que trabajan en belentani.es.


## 🌌 Módulo Integrado BELENTANI MAX+ (Tutor IA, Voz Humana y Terminal Win)
- **Tutor IA Adaptativo**: Asistencia pedagógica y técnica integrada.
- **Voz Humana de Artista**: Síntesis de voz con perfil Belentani (andrógino sutil, close-mic, -14 LUFS).
- **Terminal Windows 11 Simulada**: Interfaz de comandos interactiva integrada.

## Perfil integro — base de datos · Python · WebGL · Java 21

Suite offline-first (sin dependencias externas) que normaliza las fuentes del
repo en una BD SQLite, genera la constelación WebGL2 del perfil y la expone
con un kernel Java 21:

- `python3 -m tools.perfil build|audit|report` (o `pnpm perfil:build|audit|report|test|all`)
- BD regenerable `data/belentani.db` (gitignored) + artefactos versionados
  `data/perfil-constelacion.{json,csv}` y `public/constelacion-data.js`
- Escena WebGL2 standalone: `public/constelacion.html` (belentani.es/constelacion.html)
- Kernel Java 21: `labs/zion-java/ProfileApi` (`bash labs/zion-java/verify.sh`)

Documentación completa: [docs/PERFIL-INTEGRO.md](docs/PERFIL-INTEGRO.md)
