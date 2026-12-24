Perfil integro — base de datos · Python · WebGL · Java 21
Suite integrada en belentani.es (rama agent/perfil-integro-20261221).
Estándar hygiene.yml: offline-first, cero dependencias externas, sin CDN.

La suite toma las fuentes de verdad del repositorio, las normaliza en una base
de datos SQLite, genera los artefactos de la constelación WebGL2 y los expone
también mediante un kernel Java 21.

text

src/lib/*.ts · data/*.json · public/discography.json · app/**/page.tsx
        │
        ▼
python3 -m tools.perfil build
        │
        ├──► data/belentani.db                SQLite (13 tablas, ver §2)
        ├──► data/perfil-constelacion.json    fuente canónica
        ├──► data/perfil-constelacion.csv     consumido por Java
        └──► public/constelacion-data.js      consumido por la página WebGL2
                    │
                    ├──► public/constelacion.html   escena WebGL2 standalone
                    └──► java ProfileApi            API REST + sirve la página
1. Comandos
Comando	Qué hace
pnpm perfil:build	Reconstruye data/belentani.db + artefactos de constelación
pnpm perfil:audit	Verificaciones de integridad (exit 1 si falla)
pnpm perfil:report	Reporte Markdown desde la BD
pnpm perfil:test	16 tests unittest (stdlib, sin pytest)
pnpm perfil:all	build + audit + tests
pnpm labs:java	javac 21 + 20 aserciones del kernel Java (smoke HTTP incluido)
Equivalente directo sin pnpm: python3 -m tools.perfil &lt;build|audit|report|emit&gt;.

2. Base de datos — data/belentani.db
SQLite (stdlib sqlite3, sin ORM). Esquema en tools/perfil/schema.sql:

Tabla	Contenido	Fuente
artist	bio/identidad artística	public/artist.json
routes	rutas App Router + grupo + flag WebGL	escaneo de app/**/page.tsx
systems	sistemas de la galaxia (posición, color, panel)	src/lib/galaxy-data.ts
chapters	capítulos JUDAS (orden, escena, lore)	src/lib/judas-data.ts
worlds	mundos del atlas + hrefs	src/lib/worlds-atlas.ts
sections	secciones del manifest	data/manifest.json
nav_links	destinos de navegación declarados	data/navigation-map.json
recordings	discografía	public/discography.json
tools	inventario Python/Java con líneas y main	escaneo del repo
webgl_modules	módulos WebGL detectados + marcadores	escaneo de src/app/public
constellation / constellation_edges	estrellas y aristas de la constelación	derivadas (hash SHA-256)
meta	conteos + schema_version + generador	automático
La BD es un artefacto regenerable (data/*.db está en .gitignore);
el esquema y las fuentes sí se versionan.

3. Auditoría (perfil:audit)
Rutas App Router únicas con fuente existente.
Destinos de navegación en disco (los .next/* se declaran diferidos al build).
Capítulos con ids únicos.
Órdenes de capítulo contiguos 1..n.
Ids únicos en sistemas y mundos.
href de mundos verificados contra el App Router real.
Secciones del manifest únicas.
Ids de discografía únicos.
Inventario con Python y Java presentes.
Módulos WebGL detectados (> 0).
Artefactos de constelación al día (sin drift).
La auditoría encontró y corrigió un caso real durante el desarrollo:
.github/pull_request_template.md (declarado en data/manifest.json y
data/navigation-map.json) no existía — el archivo real es
.github/PULL_REQUEST_TEMPLATE.md (diferencia de mayúsculas sensible en Git).

4. Constelación WebGL2 — public/constelacion.html
Zero-dep: WebGL2 puro, un solo archivo HTML, sin imports, sin CDN.
36 estrellas (6 capítulos + 2 apéndices JUDAS, 6 sistemas, 18 mundos,
4 grabaciones) con posiciones deterministas (SHA-256 del id → disco
galáctico); los sistemas conservan su posición canónica de galaxy-data.ts.
Aristas: cadena de capítulos JUDAS, mundos → estaciones (capítulos) y
enlace origen hacia las grabaciones.
Interacción: arrastrar para orbitar, click para inspeccionar, leyenda con
filtros por tipo, listado lateral navegable por teclado.
prefers-reduced-motion: sin rotación ni twinkle; pestaña oculta: sin CPU.
Sin WebGL2: degradado con el listado completo (nunca pantalla vacía).
Fuente tipada en TypeScript: src/lib/webgl/profile-constellation.ts
(validación, buffers, shaders canónicos) + tests en
src/__tests__/profile-constellation.test.ts (incluido en pnpm test).
URL en producción: https://belentani.es/constelacion.html.

5. Kernel Java 21 — labs/zion-java
ProfileApi.java (records, pattern matching, hilos virtuales, jdk.httpserver,
sin Maven) lee data/perfil-constelacion.csv y sirve:

GET /health, GET /api/profile, GET /api/stats, GET /api/star?id=…
GET /constelacion y GET /constelacion-data.js (la propia página WebGL)
Bash

bash labs/zion-java/verify.sh           # compila + 20 aserciones
bash labs/zion-java/verify.sh --serve   # http://localhost:8787/constelacion
verify.sh localiza un javac &gt;= 21 (PATH, $JAVA_HOME, ~/.jdk/*, /tmp/jdk*,
/usr/lib/jvm/*21*) — en CI se puede usar actions/setup-java con Temurin 21.

6. Estructura añadida
text

tools/perfil/
├── cli.py · __main__.py     CLI (build · emit · audit · report)
├── tsdata.py                parser tolerante de literales TS (comentarios, +, strings)
├── extract.py               extractores de fuentes del repo
├── db.py                    constructor SQLite + posiciones deterministas
├── schema.sql               esquema de 13 tablas
├── audit.py                 verificaciones de integridad
├── report.py                reporte Markdown
├── emit_webgl.py            json/csv/js de la constelación
└── tests/                   test_tsdata · test_build_audit · test_emit (16 tests)
public/constelacion.html     escena WebGL2 standalone
public/constelacion-data.js  (generado)
data/perfil-constelacion.json / .csv  (generados)
src/lib/webgl/profile-constellation.ts
src/__tests__/profile-constellation.test.ts
labs/zion-java/              ProfileApi · ProfileApiTest · verify.sh · README
docs/PERFIL-INTEGRO.md       este documento
7. Mantenimiento
Cambiaste src/lib/*.ts o la discografía → pnpm perfil:build y commit de
los artefactos (perfil:audit falla si hay drift).
El CI existente (verify-artist.yml) sigue intacto: typecheck · test · build ·
lint. Los tests nuevos entran en pnpm test vía Vitest.
Nada de esta suite requiere red en tiempo de ejecución.
