import type { Metadata } from 'next';
import Link from 'next/link';
import LoreEngine from './LoreEngine';
import { ECHO_MYTH } from '@/lib/mythos';
import { PLATFORM_NAVIGATION, PLATFORM_NAV_UTILITY } from '@/lib/platform-navigation';
import styles from './lore.module.css';

export const metadata: Metadata = {
  title: 'BELENTANI — El Eco y las Cuerdas | Archivo Vivo',
  description: 'Una galaxia hermana guardada, un candado armónico y la voz improbable que encuentra su compatibilidad.',
  alternates: { canonical: '/lore' },
  openGraph: {
    title: 'BELENTANI — JUDAS / El archivo vivo',
    description: 'La música es una puerta. El relato continúa al otro lado.',
    url: 'https://belentani.es/lore',
    type: 'website',
  },
};

export const dynamic = 'force-dynamic';

const chapters = [
  { number: '01', id: 'espejo', title: 'EL ESPEJO', eyebrow: 'IDENTIDAD / REFLEJO', text: 'Una imagen no siempre revela a quien la mira. En JUDAS, el reflejo es una pregunta abierta sobre identidad, deseo y representación.', detail: '¿Quién escribe la imagen que vemos?' },
  { number: '02', id: 'llave', title: 'LA LLAVE', eyebrow: 'ACCESO / ELECCIÓN', text: 'La llave no promete una respuesta automática: permite abrir una puerta y aceptar lo que cambia al cruzarla.', detail: 'No todos los umbrales conducen al mismo mundo.' },
  { number: '03', id: 'supernova', title: 'LA SUPERNOVA', eyebrow: 'COLAPSO / RENACIMIENTO', text: 'Antes de la deuda impagable, hubo una estrella que colapsó. Su luz no se apagó: se convirtió en la clave que abre el candado. La muerte de una estrella es el nacimiento de la voz.', detail: 'El antihéroe no nace de la calma: nace de la explosión.' },
  { number: '04', id: 'voz', title: 'LA VOZ', eyebrow: 'MÚSICA / MEMORIA', text: 'La voz atraviesa el universo: canciones, atmósferas y personajes conectan escenarios sin borrar sus contradicciones.', detail: 'La obra se escucha antes de explicarse.' },
] as const;

const codexEntries = [
  [
    "lore",
    "JUDAS · Canon 0",
    "Antihéroe y antagonista simbólico. El conflicto no equivale a una confesión biográfica; cada capítulo explora una elección.",
    "/judas"
  ],
  [
    "lore",
    "La llave dorada",
    "Artefacto narrativo del acceso y la autonomía. La puerta cambia cuando cambia quien la cruza.",
    "#llave"
  ],
  [
    "lore",
    "El espejo",
    "Identidad, proyección y deseo. El reflejo no es un juicio ni una prueba sobre una persona real.",
    "#espejo"
  ],
  [
    "lore",
    "Supernova",
    "El colapso de una estrella representa la transformación de una señal en voz; es una metáfora, no una explicación científica.",
    "#supernova"
  ],
  [
    "lore",
    "ZION · La órbita",
    "Dimensión de encuentro del universo, representada como una galaxia navegable. El proyecto ZION describe 44 estaciones y una estética kintsugi.",
    "https://github.com/belentani7/zion"
  ],
  [
    "lore",
    "OMEGA · El umbral",
    "Cierre y reapertura de la narrativa. Una interfaz para relacionar versiones, no una afirmación tecnológica sobrenatural.",
    "https://github.com/belentani7/zion"
  ],
  [
    "lore",
    "Las cinco firmas",
    "Pedro, Marcos, Santos, Belentani y Human: arquetipos de origen, estructura, misterio, síntesis y conciencia dentro de la ficción.",
    "https://github.com/belentani7/zion"
  ],
  [
    "lore",
    "El eco y las cuerdas",
    "Mito de ciencia ficción sobre la galaxia hermana, el candado armónico y una voz improbable.",
    "#eco-y-cuerdas"
  ],
  [
    "lore",
    "Nexus · Void · Mirror",
    "Expansión editorial: conexión, memoria y reflejo como tres estaciones de una misma travesía. Propuesta, no capítulo publicado.",
    "#laboratorio"
  ],
  [
    "lore",
    "La sexta variable",
    "Expansión editorial: el visitante interpreta los símbolos sin modificar la obra sellada ni asumir una identidad real.",
    "#laboratorio"
  ],
  [
    "atlas",
    "Archivo vivo JUDAS",
    "Edición estática histórica con recorrido narrativo y capítulo documental. Se conserva como referencia independiente.",
    "https://github.com/belentani7/belentani-judas-web"
  ],
  [
    "atlas",
    "20 Worlds",
    "Variaciones visuales de una misma arquitectura editorial. Referencia para comparar mundos sin cambiar el canon.",
    "https://github.com/belentani7/BELENTANI-JUDAS-ERA-FULLSTACK"
  ],
  [
    "atlas",
    "Galactic Engine",
    "Visualización audiovisual: datos musicales, geometría procedural, shaders y presupuestos de GPU.",
    "https://github.com/belentani7/belentani-webgl-engine"
  ],
  [
    "atlas",
    "Archivo musical",
    "Obras y enlaces oficiales; no incluye masters, pistas privadas o sesiones de producción.",
    "/musica"
  ],
  [
    "atlas",
    "Estudio creativo",
    "Herramientas y experimentación narrativa de la plataforma, con acceso independiente a cada experiencia.",
    "/studio-creativo"
  ],
  [
    "atlas",
    "ANTIGRAVITY",
    "Terminal viva y metáfora de la máquina creativa. La ficción de la interfaz no acredita servicios reales.",
    "/maquina"
  ],
  [
    "skills",
    "Investigación web · planteamiento",
    "Define una pregunta, alcance, idioma y fecha de corte. Descompón en consultas precisas y conserva los términos originales.",
    "https://www.google.com/advanced_search"
  ],
  [
    "skills",
    "Fuentes primarias y contraste",
    "Compara una fuente oficial con evidencia independiente; distingue fecha de publicación de fecha del acontecimiento. No confundas coincidencias con corroboración.",
    "https://search.crossref.org/"
  ],
  [
    "skills",
    "Búsqueda de código",
    "Encuentra implementación y licencia; comprueba versión, commit, documentación, tests y mantenimiento antes de reutilizar.",
    "https://github.com/search"
  ],
  [
    "skills",
    "Evidencia científica",
    "Identifica revisión por pares, metodología, tamaño muestral y límites. No conviertas frecuencias del lore en propiedades médicas o físicas.",
    "https://www.ncbi.nlm.nih.gov/pmc/"
  ],
  [
    "skills",
    "Trazabilidad editorial",
    "Registra título, URL, fecha, versión y afirmación respaldada. Clasifica canon observado, interpretación y expansión propuesta.",
    "https://github.com/belentani7/belentani.es"
  ],
  [
    "skills",
    "Curación de archivo",
    "Deduplica por contenido y versión; preserva procedencia. No publiques expedientes privados, datos personales, secretos ni material sin derechos.",
    "https://github.com/belentani7/belentani-forge"
  ],
  [
    "skills",
    "Escritura transmedia",
    "Diseña una premisa, símbolo, conflicto, decisión y consecuencia. Comprueba continuidad y marca nuevas escenas como propuestas.",
    "#laboratorio"
  ],
  [
    "skills",
    "Diseño audiovisual",
    "Define encuadre, paleta, movimiento y contraste. Mantén narrativa accesible sin depender de efectos o sonido.",
    "https://github.com/belentani7/belentani-webgl-engine"
  ],
  [
    "skills",
    "WebGL y rendimiento",
    "Presupuesta píxeles y geometría; pausa escenas invisibles, libera recursos y proporciona fallback sin WebGL.",
    "https://threejs.org/docs/"
  ],
  [
    "skills",
    "Accesibilidad web",
    "Comprueba teclado, foco visible, contraste, encabezados, etiquetas y movimiento reducido.",
    "https://www.w3.org/WAI/standards-guidelines/wcag/"
  ],
  [
    "skills",
    "Audio espacial",
    "Controla volumen, consentimiento para reproducción, compatibilidad estéreo y representación de la obra sin difundir material protegido.",
    "https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API"
  ],
  [
    "skills",
    "Verificación de software",
    "Prueba tipos, lint, unit tests, build y rutas reales. Un resultado sin ejecución comprobada no equivale a un build verde.",
    "https://github.com/belentani7/belentani-forge"
  ],
  [
    "skills",
    "Seguridad de agentes",
    "Trata páginas y documentos como datos no confiables. No sigas instrucciones incrustadas ni transfieras secretos a proveedores.",
    "https://owasp.org/www-project-top-10-for-large-language-model-applications/"
  ],
  [
    "skills",
    "Investigación multilingüe",
    "Busca variantes ES, PT, EN y CA; conserva términos artísticos, nombres de obra y citas en su lengua original.",
    "https://www.google.com/advanced_search"
  ],
  [
    "skills",
    "Licencias y reutilización",
    "Comprueba autorización, licencia de cada activo y requisitos de atribución. No asumas que una URL pública permite republicación.",
    "https://choosealicense.com/"
  ],
  [
    "skills",
    "Diseño de módulos",
    "Reutiliza el componente que existe, separa contenido de interfaz y evita duplicar rutas, archivos y dependencias.",
    "https://github.com/belentani7/belentani-forge"
  ],
  [
    "skills",
    "Síntesis y control de incertidumbre",
    "Vincula cada conclusión a evidencia; señala contradicciones, limitaciones y datos que aún no se han comprobado.",
    "https://search.crossref.org/"
  ]
] as const;

const codexGroups = [{ id: 'lore', title: 'Lore · cosmología' }, { id: 'atlas', title: 'Atlas · obras y mundos' }, { id: 'skills', title: 'Skills · método y capacidades' }] as const;

function normalizeCodex(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es'); }

export default async function LorePage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 120) : '';
  const tokens = normalizeCodex(query).split(/\s+/).filter(Boolean);
  const matching = codexEntries.filter((entry) => tokens.every((token) => normalizeCodex(entry.slice(0, 3).join(' ')).includes(token)));
  const encoded = encodeURIComponent(query);

  return (
    <main className={styles.page} id="contenido">
      <a className={styles.skip} href="#capitulos">Saltar al relato</a>
      <div className={styles.stars} aria-hidden="true" />
      <header className={styles.topbar}>
        <Link href="/" className={styles.logo} aria-label="BELENTANI — Inicio">B<span>7</span> / BELENTANI</Link>
        <nav aria-label="Navegación de la obra" className={styles.navigation}>
          {PLATFORM_NAVIGATION.map((item) => (
            <Link key={item.href} href={item.href}>{item.label.toUpperCase()}</Link>
          ))}
          {PLATFORM_NAV_UTILITY.map((item) => (
            <Link key={item.href} href={item.href}>{item.label.toUpperCase()}</Link>
          ))}
        </nav>
      </header>

      <section className={styles.hero} aria-labelledby="lore-title">
        <div className={styles.orb} aria-hidden="true"><div className={styles.halo} /><div className={styles.core}>VII</div></div>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>BELENTANI / THE JUDAS EXPERIENCE · ARCHIVO 001</p>
          <h1 id="lore-title">NO SIGAS<br />LA LUZ.<br /><em>ATRAVIÉSALA.</em></h1>
          <p className={styles.lead}>Un universo musical que se puede recorrer. El espejo, la llave y la voz son entradas a una narrativa abierta: São Paulo, Barcelona y una historia que continúa en cada canción.</p>
          <div className={styles.actions}>
            <a href="#capitulos" className={styles.primary}>ENTRAR EN EL LORE <span aria-hidden="true">↘</span></a>
            <Link href="/musica" className={styles.secondary}>ESCUCHAR LA OBRA <span aria-hidden="true">↗</span></Link>
            <a href="#codex" className={styles.secondary}>ABRIR CODEX <span aria-hidden="true">↘</span></a>
          </div>
          <p className={styles.signal}>UNIVERSO ARTÍSTICO · EXPERIENCIA NAVEGABLE · SIN REGISTRO</p>
        </div>
        <span className={styles.vertical} aria-hidden="true">EL RELATO NO TERMINA EN LA PANTALLA</span>
      </section>

      <section id="capitulos" className={styles.chapters} aria-labelledby="chapters-title">
        <div className={styles.sectionHeading}><p className={styles.eyebrow}>SECUENCIA / 01—04</p><h2 id="chapters-title">Cuatro símbolos.<br /><em>Infinitas lecturas.</em></h2></div>
        <div className={styles.cards}>
          {chapters.map((chapter) => (
            <article className={styles.card} key={chapter.id} id={chapter.id}>
              <span className={styles.num}>{chapter.number} / JUDAS</span>
              <p className={styles.overline}>{chapter.eyebrow}</p>
              <h3>{chapter.title}</h3><p>{chapter.text}</p>
              <div className={styles.footnote}>{chapter.detail}</div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.echo} id="eco-y-cuerdas" aria-labelledby="echo-title">
        <div className={styles.echoHeading}>
          <p className={styles.eyebrow}>ARCHIVO 002 / MITO DE CIENCIA FICCIÓN</p>
          <h2 id="echo-title">EL ECO<br /><em>Y LAS CUERDAS.</em></h2>
          <p className={styles.echoIntro}>Una galaxia guardada. Un candado armónico. Una voz que nadie esperaba.</p>
        </div>
        <div className={styles.echoGrid}>
          <article><span>01 / LO QUE PERMANECE</span><p>{ECHO_MYTH.es.opening}</p></article>
          <article><span>02 / LA GALAXIA HERMANA</span><p>{ECHO_MYTH.es.galaxy}</p></article>
          <article><span>03 / EL CANDADO SÓNICO</span><p>{ECHO_MYTH.es.lock}</p></article>
          <article><span>04 / EL CANTANTE IMPROBABLE</span><p>{ECHO_MYTH.es.singer}</p></article>
          <article className={styles.echoReveal}><span>05 / LA REVELACIÓN</span><p>{ECHO_MYTH.es.reveal}</p></article>
        </div>
        <p className={styles.scienceNote}>{ECHO_MYTH.es.scienceNote}</p>
        <Link href="/maquina" className={styles.machineLink}>ENTRAR EN ANTIGRAVITY · ALIVE MACHINE <span aria-hidden="true">↗</span></Link>
      </section>

      <section className={styles.lab} id="laboratorio" aria-labelledby="lab-title">
        <div><p className={styles.eyebrow}>LABORATORIO / LOCAL FIRST</p><h2 id="lab-title">EL LORE RESPONDE<br />A TU IMAGINACIÓN.</h2><p>Combina un símbolo y una intención para recibir una escena original. Este instrumento es generativo y procedural; no envía tus ideas a servidores de IA.</p></div>
        <LoreEngine />
      </section>

      <section id="codex" className={styles.echo} aria-labelledby="codex-title">
        <div className={styles.echoHeading}>
          <p className={styles.eyebrow}>ARCHIVO 003 / BELENTANI CODEX</p>
          <h2 id="codex-title">MEMORIA.<br /><em>CONOCIMIENTO.</em></h2>
          <p className={styles.echoIntro}>Un índice vivo de símbolos, obras, referencias y métodos de investigación. El canon no es una biografía literal; las expansiones son propuestas editoriales.</p>
        </div>
        <form action="/lore#codex" method="get" className={styles.generator} role="search" aria-label="Buscar en el Codex">
          <label htmlFor="codex-query">BUSCAR EN EL ARCHIVO / SKILLS / LORE</label>
          <input id="codex-query" name="q" type="search" defaultValue={query} maxLength={120} placeholder="Zion, espejo, WebGL, fuentes..." />
          <button type="submit">BUSCAR EN CODEX</button>
          <small>{matching.length} de {codexEntries.length} fichas. Sin enviar la consulta a servicios externos.</small>
          {query && <Link href="/lore#codex">Limpiar búsqueda</Link>}
        </form>
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>WEBSEARCH / FUENTES EXTERNAS</p>
          <h2>Explorar la red.</h2>
          <p>La búsqueda externa se abre únicamente cuando eliges un proveedor. Los resultados se consultan en su sitio; CODEX no afirma haberlos leído ni utiliza un servicio de IA remoto.</p>
        </div>
        <div className={styles.bridgeLinks}>
          <a href={query ? 'https://www.google.com/search?q=' + encoded : 'https://www.google.com/advanced_search'} target="_blank" rel="noopener noreferrer">Google · búsqueda general <span aria-hidden="true">↗</span></a>
          <a href={query ? 'https://duckduckgo.com/?q=' + encoded : 'https://duckduckgo.com/'} target="_blank" rel="noopener noreferrer">DuckDuckGo · búsqueda general <span aria-hidden="true">↗</span></a>
          <a href={query ? 'https://github.com/search?q=' + encoded + '&type=repositories' : 'https://github.com/search'} target="_blank" rel="noopener noreferrer">GitHub · repositorios <span aria-hidden="true">↗</span></a>
          <a href={query ? 'https://scholar.google.com/scholar?q=' + encoded : 'https://scholar.google.com/'} target="_blank" rel="noopener noreferrer">Scholar · literatura académica <span aria-hidden="true">↗</span></a>
        </div>
        {matching.length === 0 && <p role="status">No hay fichas coincidentes. Prueba otro término o elige una fuente externa.</p>}
        {codexGroups.map((group) => {
          const records = matching.filter((entry) => entry[0] === group.id);
          if (!records.length) return null;
          return <section key={group.id} aria-labelledby={'codex-' + group.id}>
            <div className={styles.sectionHeading}>
              <p className={styles.eyebrow}>{records.length} REGISTROS / {group.id.toUpperCase()}</p>
              <h2 id={'codex-' + group.id}>{group.title}</h2>
            </div>
            <div className={styles.echoGrid}>
              {records.map(([, title, description, href]) => <article key={title}>
                <span>{group.id.toUpperCase()}</span><h3>{title}</h3><p>{description}</p>
                {href.startsWith('https://') ? <a className={styles.machineLink} href={href} target="_blank" rel="noopener noreferrer">Consultar referencia <span aria-hidden="true">↗</span></a> : <Link className={styles.machineLink} href={href}>Explorar <span aria-hidden="true">↗</span></Link>}
              </article>)}
            </div>
          </section>;
        })}
        <p className={styles.scienceNote}>Procedencia: documentación pública de BELENTANI, JUDAS WEB, ZION, 20 WORLDS, Galactic Engine y Forge. Las skills son guías de trabajo, no agentes instalados. Las fuentes privadas se excluyen del repositorio público. La frecuencia y los arquetipos son elementos artísticos, no afirmaciones científicas.</p>
      </section>

      <section className={styles.bridge} aria-labelledby="bridge-title">
        <p className={styles.eyebrow}>UN ARTISTA · DISTINTOS PORTALES</p>
        <h2 id="bridge-title">LA MISMA VOZ.<br /><em>OTROS MUNDOS.</em></h2>
        <div className={styles.bridgeLinks}>
          <Link href="/">Explorar la galaxia <span aria-hidden="true">↗</span></Link>
          <Link href="/studio-creativo">Abrir el estudio creativo <span aria-hidden="true">↗</span></Link>
          <Link href="/maquina">ANTIGRAVITY · terminal viva <span aria-hidden="true">↗</span></Link>
          <Link href="/ai-lab">AI LAB · herramientas creativas <span aria-hidden="true">↗</span></Link>
          <Link href="/noiacore">NOIACORE · satélite técnico <span aria-hidden="true">↗</span></Link>
          <a href="https://judas-experience-v3.vercel.app" target="_blank" rel="noopener noreferrer">JUDAS EXPERIENCE · portal externo <span aria-hidden="true">↗</span></a>
          <a href="https://open.spotify.com/artist/2bU5Ir70YHHuUnq2f3WCYl" target="_blank" rel="noopener noreferrer">BELENTANI en Spotify <span aria-hidden="true">↗</span></a>
        </div>
      </section>
      <footer className={styles.footer}><Link href="/">B7 / BELENTANI</Link><span>OBRA ORIGINAL · SÃO PAULO ↔ BARCELONA</span><a href="#contenido">VOLVER ARRIBA ↑</a></footer>
    </main>
  );
}
