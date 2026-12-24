labs/zion-java — kernel Java 21 del perfil integro
Componente Java (máximo Java 21) de la suite perfil integro de belentani.es.
Zero-dep: solo JDK 21 (jdk.httpserver incluido), sin Maven/Gradle, sin
dependencias de red. Encaja con hygiene.yml (offline-first) y con el lab
histórico PitchMath.java.

Qué hace
ProfileApi.java lee la constelación generada por Python
(data/perfil-constelacion.csv, producto de python3 -m tools.perfil build) y
sirve:

Ruta	Respuesta
GET /health	{"status":"ok","stars":N}
GET /api/profile	JSON con todas las estrellas del perfil
GET /api/stats	conteo por tipo (chapter, system, world, track…)
GET /api/star?id=chapter:genesis	una estrella (404 si no existe)
GET /constelacion	página WebGL2 standalone (public/constelacion.html)
GET /constelacion-data.js	dataset que consume la página
Concurrencia con hilos virtuales (Java 21), registros inmutables y
pattern matching en switch.

Verificar
Bash

bash labs/zion-java/verify.sh          # javac + ProfileApiTest (aserciones + smoke HTTP)
Servir
Bash

bash labs/zion-java/verify.sh --serve  # http://localhost:8787/constelacion
# o manualmente:
javac -d labs/zion-java/out labs/zion-java/*.java
java -cp labs/zion-java/out ProfileApi --repo . --port 8787
Relación con el resto de la suite
text

src/lib/*.ts ──► python3 -m tools.perfil build ──► data/belentani.db (SQLite)
                                │                  data/perfil-constelacion.{json,csv}
                                ▼                  public/constelacion-data.js
                     public/constelacion.html (WebGL2, zero-dep)
                                ▲
              java -cp out ProfileApi (lee el CSV y sirve la página + API)
