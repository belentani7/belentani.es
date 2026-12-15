# BELENTANI — Universo Artístico, Galáxia WebGL & Consultoria NOIACORE (`belentani.es`)

> **Português (Canônico):** Plataforma oficial em produção de **Pedro Marcos Santos Belentani (`BELENTANI`)** — Engenheiro Principal de Sistemas de IA, Especialista em Trust & Safety (6+ anos em escala global), Tecnólogo Criativo 3D WebGL e Artista/Produtor Musical Independente (`2938680 Records DK`, São Paulo ↔ Barcelona).
>
> **Español:** Hub inmersivo *«Una galaxia que se recorre»*, narrativa interactiva **JUDAS** (6 capítulos + 2 apéndices), archivo musical y consola ejecutiva **NOIACORE**, optimizado *offline-first* para GPUs integradas (**Intel UHD 620**).

<<<<<<< HEAD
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

```powershell
# 1. Instalar dependencias (usar npm en Windows 11)
cd C:\Users\USER\Documents\PROYECTOS\01_marca\belentani.es
npm install

# 2. Ejecutar typecheck, lint y suite completa Vitest + jest-axe
npm run typecheck; if ($?) { npm run lint; if ($?) { npm test -- --run } }

# 3. Verificar resultados esperados:
# - TypeScript: PASS (0 erros)
# - ESLint: PASS (0 erros, 2 avisos no bloqueantes)
# - Testes: PASS (18 ficheiros, 71 testes)
# - Fronteiras: PASS
# - Renderer: PASS (5 testes)
# - Build: PASS (23 rotas)

# 4. Generar build de producción optimizado
npm run build
```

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
=======
## Arquitetura do Sistema / Arquitectura del Sistema

```mermaid
flowchart LR
  subgraph Cliente["Next.js 15 App Router · React 19 · TypeScript Strict"]
    Home["/ · Hub Editorial & Navegação"]
    Galaxia["/galaxia · Uma Galáxia Que Se Recorre"]
    Judas["/judas/[capitulo] · 6 Capítulos + 2 Apêndices"]
    Artista["/artista · /musica · /prensa · Cânone 2938680 Records DK"]
    Noiacore["/consultoria · Consola Executiva NOIACORE Λ"]
  end

  subgraph WebGLGovernor["Governador WebGL Intel UHD 620 (Offline-First)"]
    Detector["WEBGL_debug_renderer_info · DPR ≤ 1.25 · Sem MSAA"]
    Texturas["Texturas Procedurais RedFormat (1 Canal · -75% VRAM)"]
    PMREM["PMREMGenerator Sintético Offline (Zero CDN .hdr)"]
    Ciclo["IntersectionObserver + visibilitychange + descartarObjeto3D"]
  end

  Galaxia --> WebGLGovernor
  Judas --> WebGLGovernor
```

## Rotas e Experiências Verificadas

| Rota | Domínio | Descrição Técnica |
|---|---|---|
| `/` | Editorial | Entrada principal com hierarquia tipográfica determinística e telemetria zero-CLS |
| `/galaxia` | WebGL / Canvas 2D | Viagem orbital pelos planetas do cânone com *geometry pooling* (>95% menos vértices) e pausa automática fora de ecrã |
| `/judas` · `/judas/[capitulo]` | Narrativa 3D | *Génesis*, *La invitación*, *El exceso*, *La traición*, *La deuda*, *Redención* + apêndices técnicos com `ErrorBoundary` dedicado |
| `/artista` · `/musica` · `/prensa` | Catálogo & Imprensa | Biografia verificada (São Paulo ↔ Barcelona), obras (*Mon Amour*, *Apaga a Luz*, *Heart Breaking*, *Judas*, *Faria Mil Vezes*, *Zion Orchestral Experience*) |
| `/consultoria` · `/ai-lab` | NOIACORE Λ | Consola interativa de AgentOps, Trust & Safety, SaaS Plasma e sistemas *cinematic noir glass* |

## Stack Tecnológico Real

| Camada | Tecnologia | Versão / Detalhe |
|---|---|---|
| Framework | Next.js (App Router) | 15.x (React 19) |
| Linguagem | TypeScript (`strict: true`) | 5.x |
| Motor 3D | Three.js + React Three Fiber + Drei | Pool geométrico + `PMREMGenerator` procedural offline |
| Estado & Animação | Zustand + GSAP ScrollTrigger | Histórico reversível Canon 0 + `prefers-reduced-motion` |
| Qualidade & Acessibilidade | Vitest + Testing Library + `jest-axe` | Testes unitários e verificações automatizadas de acessibilidade |

## Instalação e Verificação (3 Comandos)

```powershell
# 1. Instalar dependências (usar npm em Windows 11)
npm install

# 2. Executar typecheck, lint e suite completa Vitest + jest-axe
npm run typecheck; if ($?) { npm run lint; if ($?) { npm test -- --run } }

# 3. Gerar build de produção otimizado
npm run build
```

## Governança de Hardware (Intel UHD 620) & Privacidade

- **Offline-First Real (Zero CDN Externo) na aplicação Next.js:** Ambientes HDR remotos foram substituídos por iluminação procedural `PMREMGenerator` local, garantindo renderização determinística sob CSP restritiva e sem rede.
- **Experiências estáticas autocontidas (`/public`):** `omega-living.html` (biosfera viva OMEGA), `galaxia.html` e `galaxia/index.html` carregam Three.js a partir de CDNs fixados (`cdn.jsdelivr.net`, `cdnjs.cloudflare.com`), explicitamente permitidos na `script-src` da CSP em `vercel.json`. A ponte "viva" `public/artist-os/bridge.js` (`ruby-v1`) é local (`'self'`) e nunca bloqueia a cena 3D.
- **Gestão Estrita de Memória GPU:** Descarte recursivo de geometrias, materiais e texturas (`descartarObjeto3D`) ao trocar de capítulo, evitando fugas de VRAM em GPUs integradas.
- **Contacto Canónico:** [belentani7studio@proton.com](mailto:belentani7studio@proton.com) · GitHub [@belentani7](https://github.com/belentani7)

## Verificação e Auditoria (última execução)

| Check | Comando | Resultado |
|---|---|---|
| TypeScript | `npm run typecheck` | PASS (0 erros) |
| ESLint | `npm run lint` | PASS (0 erros, 2 avisos não bloqueantes) |
| Testes | `npm test` | PASS (18 ficheiros, 71 testes) |
| Fronteiras | `npm run check:boundaries` | PASS |
| Renderer | `npm run check:renderer` | PASS (5 testes) |
| Build | `npm run build` | PASS (23 rotas) |
| Deploy | `vercel --prod` | READY (produção) |

### Auditoria de botões e hiperligações (HTML estático)

- `omega-living.html`: 20 botões, todos `type="button"` com `aria-label`/`title` e handler (`data-focus` ou `id`). `#ui` (skip-link) válido. `artist-os/bridge.js` criado (resolvia 404). `canonical`/`og:url` corrigidos para `https://belentani.es/omega-living.html`.
- `galaxia.html` · `galaxia/index.html`: skip-link `#main` válido, navegação `/` válida, `easterBtn` com `type="button"` e handler. Three.js via CDN permitido na CSP.

### Domínio

`belentani.es` está registado no projeto Vercel, mas o DNS do registador ainda aponta para nginx (301). O corte de DNS é uma ação no registador (fora do Vercel) e fica pendente.

## Licença

Todos os direitos artísticos, fonográficos (`2938680 Records DK`) e de arquitetura reservados © Pedro Marcos Santos Belentani (`BELENTANI`).
>>>>>>> origin/main
