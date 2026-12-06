# BELENTANI — Universo Artístico, Galáxia WebGL & Consultoria NOIACORE (`belentani.es`)

> **Português (Canônico):** Plataforma oficial em produção de **Pedro Marcos Santos Belentani (`BELENTANI`)** — Engenheiro Principal de Sistemas de IA, Especialista em Trust & Safety (6+ anos em escala global), Tecnólogo Criativo 3D WebGL e Artista/Produtor Musical Independente (`2938680 Records DK`, São Paulo ↔ Barcelona).
>
> **Español:** Hub inmersivo *«Una galaxia que se recorre»*, narrativa interactiva **JUDAS** (6 capítulos + 2 apéndices), archivo musical y consola ejecutiva **NOIACORE**, optimizado *offline-first* para GPUs integradas (**Intel UHD 620**).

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
| `/consultoria` · `/ai-lab` | NOIACORE Λ | Consola interativa de AgentOps, Trust & Safety (educational examples), SaaS Plasma e sistemas *cinematic noir glass* |

## Stack Tecnológico Real

| Camada | Tecnologia | Versão / Detalhe |
|---|---|---|
| Framework | Next.js (App Router) | 15.5 (see package.json) |
| Linguagem | TypeScript (`strict: true`) | 5.x |
| Motor 3D | Three.js + React Three Fiber + Drei | Pool geométrico + `PMREMGenerator` procedural offline |
| Estado & Animação | Zustand + GSAP ScrollTrigger | Histórico reversível Canon 0 + `prefers-reduced-motion` |
| Qualidade & Acessibilidade | Vitest + Testing Library + `jest-axe` | Testes unitários e verificações de acessibilidade (sem alegação de certificação) |

## Instalação e Verificação (3 Comandos)

```powershell
# 1. Instalar dependências (usar npm em Windows 11)
npm install

# 2. Executar typecheck, lint e suite completa Vitest + jest-axe
npm run typecheck; if ($?) { npm test -- --run }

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

## Public entry points

- https://www.belentani.es/ — public portal (GitHub Pages, separate repository).
- https://belentanies.vercel.app/ — interactive artistic universe (this Next.js application).
- https://www.belentani.es/professional/ — professional biography and printable CV.
- https://belentani-portfolio.vercel.app/evaluation — independent React and Java evaluation demonstration.

The artistic narrative is fiction, not a record of personal conduct. Professional experience is separated from independent technical projects.