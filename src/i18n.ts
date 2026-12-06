/**
 * i18n minimo, sin dependencias y sin red.
 * Idiomas: PT-BR, ES, CA, EN. El idioma se guarda en localStorage (con try/catch)
 * y se aplica a los nodos con [data-i18n], [data-i18n-title] y [data-i18n-desc].
 */

export type Lang = 'pt' | 'es' | 'ca' | 'en';

export const LANGS: ReadonlyArray<{ code: Lang; label: string; htmlLang: string }> = [
  { code: 'pt', label: 'PT', htmlLang: 'pt-BR' },
  { code: 'es', label: 'ES', htmlLang: 'es' },
  { code: 'ca', label: 'CA', htmlLang: 'ca' },
  { code: 'en', label: 'EN', htmlLang: 'en' },
];

const STORAGE_KEY = 'belentani.lang';
const DEFAULT_LANG: Lang = 'pt';

type Dict = Record<string, string>;

const pt: Dict = {
  'brand.tagline': 'Artista · Engenharia de IA · WebGL',
  'nav.artist': 'Artista',
  'nav.universe': 'Universo',
  'nav.lab': 'LAB',
  'nav.skip': 'Saltar para o conteúdo',
  'nav.lang': 'Idioma',

  'home.kicker': 'São Paulo ↔ Barcelona · 2938680 Records DK',
  'home.lede':
    'Artista independente e criador de experiências WebGL. Engenharia de IA aplicada, full-stack e Trust & Safety (TELUS Digital, 2018–2025).',
  'home.ctaUniverse': 'Atravessar o universo',
  'home.ctaLab': 'Entrar no LAB',
  'home.worksTitle': 'Obra',
  'home.worksIntro': 'Quatro superfícies públicas, cada uma com o seu próprio motor.',
  'work.darkgospel.title': 'The Dark Gospel',
  'work.darkgospel.desc':
    'Galáxia de 14 mundos reativa à voz em tempo real (FFT 432 Hz, linha de 7 atos e teatro espacial HRTF).',
  'work.judas.title': 'JUDAS Experience',
  'work.judas.desc': 'A era visual e narrativa em 4 capítulos: Génesis, Traição, A Dívida e Redenção.',
  'work.galaxia.title': 'Galáxia',
  'work.galaxia.desc':
    '300 galáxias e partículas governadas para GPU integrada, com orçamentos de DPR dinâmicos.',
  'work.omega.title': 'OMEGA',
  'work.omega.desc': '8 mundos canônicos e uma coleção preservada de 50 galáxias procedurais com áudio generativo.',
  'work.open': 'Abrir',
  'home.factsTitle': 'Ficha',
  'fact.name': 'Nome',
  'fact.base': 'Base',
  'fact.label': 'Selo',
  'fact.trust': 'Trust & Safety',
  'fact.stack': 'Stack',
  'home.source':
    'Dados verificados em belentani.es e no arquivo JUDAS em 06/12/2026. Nenhum número, data ou link foi inventado.',

  'universe.title': 'O universo não se contempla — atravessa-se.',
  'universe.lede':
    'Nove constelações navegáveis. Arrasta para orbitar, usa a roda para aproximar e escolhe um nó na lista.',
  'universe.nodesTitle': 'Constelações',
  'universe.hint': 'Arrastar para orbitar · roda para aproximar · Tab para navegar pelos nós',
  'universe.fallback':
    'O teu navegador não expõe WebGL2. Estás a ver o mapa 2D equivalente: todos os nós continuam acessíveis.',
  'universe.quality': 'Qualidade',
  'universe.dpr': 'DPR',
  'universe.fps': 'FPS',
  'universe.active': 'Nó ativo',
  'universe.note':
    'Os nomes dos nós vêm do arquivo JUDAS (11 capítulos em BELENTANI_HTML_INDIVIDUALES.zip); o mapa mostra 9.',

  'lab.title': 'LAB',
  'lab.lede':
    'Duas ferramentas reais, executadas no teu navegador. Sem API, sem chaves, sem rede depois do carregamento.',
  'lab.genTitle': '01 / Gerador de constelações',
  'lab.genLede':
    'PRNG determinístico (mulberry32). A mesma semente produz sempre o mesmo mapa, exportável em JSON e SVG.',
  'lab.seed': 'Semente',
  'lab.generate': 'Gerar',
  'lab.random': 'Aleatória',
  'lab.exportJson': 'Exportar JSON',
  'lab.exportSvg': 'Exportar SVG',
  'lab.palette': 'Paleta',
  'lab.contrast': 'Contraste sobre o fundo',
  'lab.clfTitle': '02 / Classificador Trust & Safety',
  'lab.clfLede':
    'Modelo linear treinado no navegador (descida de gradiente, 400 épocas) sobre 42 casos sintéticos rotulados. As métricas são calculadas num conjunto de teste separado.',
  'lab.inputLabel': 'Caso a classificar',
  'lab.inputPlaceholder': 'Escreve uma mensagem de exemplo…',
  'lab.classify': 'Classificar',
  'lab.metricsTitle': 'Métricas no conjunto de teste',
  'lab.accuracy': 'Acurácia',
  'lab.precision': 'Precisão',
  'lab.recall': 'Recall',
  'lab.f1': 'F1',
  'lab.matrix': 'Matriz de confusão',
  'lab.truePositive': 'Verdadeiro positivo',
  'lab.falsePositive': 'Falso positivo',
  'lab.trueNegative': 'Verdadeiro negativo',
  'lab.falseNegative': 'Falso negativo',
  'lab.disclaimer':
    'Demonstração técnica com dados sintéticos. Não é um sistema de moderação em produção nem substitui revisão humana.',
  'lab.empty': 'Escreve um caso antes de classificar.',

  'footer.rights': '© 2026 Pedro Marcos Santos Belentani',
  'footer.verified': 'Build verificado localmente: tsc + vite + smoke HTTP.',
};

const es: Dict = {
  'brand.tagline': 'Artista · Ingeniería de IA · WebGL',
  'nav.artist': 'Artista',
  'nav.universe': 'Universo',
  'nav.lab': 'LAB',
  'nav.skip': 'Saltar al contenido',
  'nav.lang': 'Idioma',

  'home.kicker': 'São Paulo ↔ Barcelona · 2938680 Records DK',
  'home.lede':
    'Artista independiente y creador de experiencias WebGL. Ingeniería de IA aplicada, full-stack y Trust & Safety (TELUS Digital, 2018–2025).',
  'home.ctaUniverse': 'Atravesar el universo',
  'home.ctaLab': 'Entrar al LAB',
  'home.worksTitle': 'Obra',
  'home.worksIntro': 'Cuatro superficies públicas, cada una con su propio motor.',
  'work.darkgospel.title': 'The Dark Gospel',
  'work.darkgospel.desc':
    'Galaxia de 14 mundos reactiva a la voz en tiempo real (FFT 432 Hz, línea de 7 actos y teatro espacial HRTF).',
  'work.judas.title': 'JUDAS Experience',
  'work.judas.desc': 'La era visual y narrativa en 4 capítulos: Génesis, Traición, La Deuda y Redención.',
  'work.galaxia.title': 'Galaxia',
  'work.galaxia.desc':
    '300 galaxias y partículas gobernadas para GPU integrada, con presupuestos de DPR dinámicos.',
  'work.omega.title': 'OMEGA',
  'work.omega.desc': '8 mundos canónicos y una colección preservada de 50 galaxias procedurales con audio generativo.',
  'work.open': 'Abrir',
  'home.factsTitle': 'Ficha',
  'fact.name': 'Nombre',
  'fact.base': 'Base',
  'fact.label': 'Sello',
  'fact.trust': 'Trust & Safety',
  'fact.stack': 'Stack',
  'home.source':
    'Datos verificados en belentani.es y en el archivo JUDAS el 06/12/2026. Ningún número, fecha o enlace fue inventado.',

  'universe.title': 'El universo no se contempla: se atraviesa.',
  'universe.lede':
    'Nueve constelaciones navegables. Arrastra para orbitar, usa la rueda para acercar y elige un nodo en la lista.',
  'universe.nodesTitle': 'Constelaciones',
  'universe.hint': 'Arrastrar para orbitar · rueda para acercar · Tab para navegar por los nodos',
  'universe.fallback':
    'Tu navegador no expone WebGL2. Estás viendo el mapa 2D equivalente: todos los nodos siguen accesibles.',
  'universe.quality': 'Calidad',
  'universe.dpr': 'DPR',
  'universe.fps': 'FPS',
  'universe.active': 'Nodo activo',
  'universe.note':
    'Los nombres de los nodos vienen del archivo JUDAS (11 capítulos en BELENTANI_HTML_INDIVIDUALES.zip); el mapa muestra 9.',

  'lab.title': 'LAB',
  'lab.lede':
    'Dos herramientas reales, ejecutadas en tu navegador. Sin API, sin claves, sin red después de la carga.',
  'lab.genTitle': '01 / Generador de constelaciones',
  'lab.genLede':
    'PRNG determinista (mulberry32). La misma semilla produce siempre el mismo mapa, exportable a JSON y SVG.',
  'lab.seed': 'Semilla',
  'lab.generate': 'Generar',
  'lab.random': 'Aleatoria',
  'lab.exportJson': 'Exportar JSON',
  'lab.exportSvg': 'Exportar SVG',
  'lab.palette': 'Paleta',
  'lab.contrast': 'Contraste sobre el fondo',
  'lab.clfTitle': '02 / Clasificador Trust & Safety',
  'lab.clfLede':
    'Modelo lineal entrenado en el navegador (descenso de gradiente, 400 épocas) sobre 42 casos sintéticos etiquetados. Las métricas se calculan en un conjunto de prueba separado.',
  'lab.inputLabel': 'Caso a clasificar',
  'lab.inputPlaceholder': 'Escribe un mensaje de ejemplo…',
  'lab.classify': 'Clasificar',
  'lab.metricsTitle': 'Métricas en el conjunto de prueba',
  'lab.accuracy': 'Exactitud',
  'lab.precision': 'Precisión',
  'lab.recall': 'Recall',
  'lab.f1': 'F1',
  'lab.matrix': 'Matriz de confusión',
  'lab.truePositive': 'Verdadero positivo',
  'lab.falsePositive': 'Falso positivo',
  'lab.trueNegative': 'Verdadero negativo',
  'lab.falseNegative': 'Falso negativo',
  'lab.disclaimer':
    'Demostración técnica con datos sintéticos. No es un sistema de moderación en producción ni sustituye la revisión humana.',
  'lab.empty': 'Escribe un caso antes de clasificar.',

  'footer.rights': '© 2026 Pedro Marcos Santos Belentani',
  'footer.verified': 'Build verificado en local: tsc + vite + smoke HTTP.',
};

const ca: Dict = {
  'brand.tagline': 'Artista · Enginyeria d\'IA · WebGL',
  'nav.artist': 'Artista',
  'nav.universe': 'Univers',
  'nav.lab': 'LAB',
  'nav.skip': 'Salta al contingut',
  'nav.lang': 'Idioma',

  'home.kicker': 'São Paulo ↔ Barcelona · 2938680 Records DK',
  'home.lede':
    'Artista independent i creador d\'experiències WebGL. Enginyeria d\'IA aplicada, full-stack i Trust & Safety (TELUS Digital, 2018–2025).',
  'home.ctaUniverse': 'Travessa l\'univers',
  'home.ctaLab': 'Entra al LAB',
  'home.worksTitle': 'Obra',
  'home.worksIntro': 'Quatre superfícies públiques, cadascuna amb el seu propi motor.',
  'work.darkgospel.title': 'The Dark Gospel',
  'work.darkgospel.desc':
    'Galàxia de 14 mons reactiva a la veu en temps real (FFT 432 Hz, línia de 7 actes i teatre espacial HRTF).',
  'work.judas.title': 'JUDAS Experience',
  'work.judas.desc': 'L\'era visual i narrativa en 4 capítols: Gènesi, Traïció, El Deute i Redempció.',
  'work.galaxia.title': 'Galàxia',
  'work.galaxia.desc':
    '300 galàxies i partícules governades per a GPU integrada, amb pressupostos de DPR dinàmics.',
  'work.omega.title': 'OMEGA',
  'work.omega.desc': '8 mons canònics i una col·lecció preservada de 50 galàxies procedurals amb àudio generatiu.',
  'work.open': 'Obre',
  'home.factsTitle': 'Fitxa',
  'fact.name': 'Nom',
  'fact.base': 'Base',
  'fact.label': 'Segell',
  'fact.trust': 'Trust & Safety',
  'fact.stack': 'Stack',
  'home.source':
    'Dades verificades a belentani.es i a l\'arxiu JUDAS el 06/12/2026. Cap número, data o enllaç no ha estat inventat.',

  'universe.title': 'L\'univers no es contempla: es travessa.',
  'universe.lede':
    'Nou constel·lacions navegables. Arrossega per orbitar, fes servir la roda per acostar-te i tria un node a la llista.',
  'universe.nodesTitle': 'Constel·lacions',
  'universe.hint': 'Arrossega per orbitar · roda per acostar · Tab per navegar pels nodes',
  'universe.fallback':
    'El teu navegador no exposa WebGL2. Estàs veient el mapa 2D equivalent: tots els nodes segueixen accessibles.',
  'universe.quality': 'Qualitat',
  'universe.dpr': 'DPR',
  'universe.fps': 'FPS',
  'universe.active': 'Node actiu',
  'universe.note':
    'Els noms dels nodes vénen de l\'arxiu JUDAS (11 capítols a BELENTANI_HTML_INDIVIDUALES.zip); el mapa en mostra 9.',

  'lab.title': 'LAB',
  'lab.lede':
    'Dues eines reals, executades al teu navegador. Sense API, sense claus, sense xarxa després de la càrrega.',
  'lab.genTitle': '01 / Generador de constel·lacions',
  'lab.genLede':
    'PRNG determinista (mulberry32). La mateixa llavor produeix sempre el mateix mapa, exportable a JSON i SVG.',
  'lab.seed': 'Llavor',
  'lab.generate': 'Genera',
  'lab.random': 'Aleatòria',
  'lab.exportJson': 'Exporta JSON',
  'lab.exportSvg': 'Exporta SVG',
  'lab.palette': 'Paleta',
  'lab.contrast': 'Contrast sobre el fons',
  'lab.clfTitle': '02 / Classificador Trust & Safety',
  'lab.clfLede':
    'Model lineal entrenat al navegador (descens de gradient, 400 èpoques) sobre 42 casos sintètics etiquetats. Les mètriques es calculen en un conjunt de prova separat.',
  'lab.inputLabel': 'Cas a classificar',
  'lab.inputPlaceholder': 'Escriu un missatge d\'exemple…',
  'lab.classify': 'Classifica',
  'lab.metricsTitle': 'Mètriques al conjunt de prova',
  'lab.accuracy': 'Exactitud',
  'lab.precision': 'Precisió',
  'lab.recall': 'Recall',
  'lab.f1': 'F1',
  'lab.matrix': 'Matriu de confusió',
  'lab.truePositive': 'Vertader positiu',
  'lab.falsePositive': 'Fals positiu',
  'lab.trueNegative': 'Vertader negatiu',
  'lab.falseNegative': 'Fals negatiu',
  'lab.disclaimer':
    'Demostració tècnica amb dades sintètiques. No és un sistema de moderació en producció ni substitueix la revisió humana.',
  'lab.empty': 'Escriu un cas abans de classificar.',

  'footer.rights': '© 2026 Pedro Marcos Santos Belentani',
  'footer.verified': 'Build verificat en local: tsc + vite + smoke HTTP.',
};

const en: Dict = {
  'brand.tagline': 'Artist · AI Engineering · WebGL',
  'nav.artist': 'Artist',
  'nav.universe': 'Universe',
  'nav.lab': 'LAB',
  'nav.skip': 'Skip to content',
  'nav.lang': 'Language',

  'home.kicker': 'São Paulo ↔ Barcelona · 2938680 Records DK',
  'home.lede':
    'Independent artist and WebGL experience maker. Applied AI engineering, full-stack and Trust & Safety (TELUS Digital, 2018–2025).',
  'home.ctaUniverse': 'Cross the universe',
  'home.ctaLab': 'Enter the LAB',
  'home.worksTitle': 'Work',
  'home.worksIntro': 'Four public surfaces, each with its own engine.',
  'work.darkgospel.title': 'The Dark Gospel',
  'work.darkgospel.desc':
    'A 14-world galaxy reactive to live voice (432 Hz FFT, 7-act timeline and HRTF spatial theatre).',
  'work.judas.title': 'JUDAS Experience',
  'work.judas.desc': 'The visual and narrative era in 4 chapters: Genesis, Betrayal, The Debt and Redemption.',
  'work.galaxia.title': 'Galaxy',
  'work.galaxia.desc': '300 galaxies and particles budgeted for integrated GPUs, with dynamic DPR budgets.',
  'work.omega.title': 'OMEGA',
  'work.omega.desc': '8 canonical worlds and a preserved collection of 50 procedural galaxies with generative audio.',
  'work.open': 'Open',
  'home.factsTitle': 'Fact sheet',
  'fact.name': 'Name',
  'fact.base': 'Base',
  'fact.label': 'Label',
  'fact.trust': 'Trust & Safety',
  'fact.stack': 'Stack',
  'home.source':
    'Data verified on belentani.es and in the JUDAS archive on 2026-12-06. No number, date or link was invented.',

  'universe.title': 'The universe is not contemplated — it is crossed.',
  'universe.lede':
    'Nine navigable constellations. Drag to orbit, use the wheel to zoom and pick a node from the list.',
  'universe.nodesTitle': 'Constellations',
  'universe.hint': 'Drag to orbit · wheel to zoom · Tab to move through nodes',
  'universe.fallback':
    'Your browser does not expose WebGL2. You are seeing the equivalent 2D map: every node stays reachable.',
  'universe.quality': 'Quality',
  'universe.dpr': 'DPR',
  'universe.fps': 'FPS',
  'universe.active': 'Active node',
  'universe.note':
    'Node names come from the JUDAS archive (11 chapters inside BELENTANI_HTML_INDIVIDUALES.zip); the map shows 9.',

  'lab.title': 'LAB',
  'lab.lede': 'Two real tools running in your browser. No API, no keys, no network after load.',
  'lab.genTitle': '01 / Constellation generator',
  'lab.genLede':
    'Deterministic PRNG (mulberry32). The same seed always yields the same map, exportable as JSON and SVG.',
  'lab.seed': 'Seed',
  'lab.generate': 'Generate',
  'lab.random': 'Random',
  'lab.exportJson': 'Export JSON',
  'lab.exportSvg': 'Export SVG',
  'lab.palette': 'Palette',
  'lab.contrast': 'Contrast on background',
  'lab.clfTitle': '02 / Trust & Safety classifier',
  'lab.clfLede':
    'Linear model trained in the browser (gradient descent, 400 epochs) on 42 labelled synthetic cases. Metrics are computed on a separate test split.',
  'lab.inputLabel': 'Case to classify',
  'lab.inputPlaceholder': 'Write a sample message…',
  'lab.classify': 'Classify',
  'lab.metricsTitle': 'Metrics on the test split',
  'lab.accuracy': 'Accuracy',
  'lab.precision': 'Precision',
  'lab.recall': 'Recall',
  'lab.f1': 'F1',
  'lab.matrix': 'Confusion matrix',
  'lab.truePositive': 'True positive',
  'lab.falsePositive': 'False positive',
  'lab.trueNegative': 'True negative',
  'lab.falseNegative': 'False negative',
  'lab.disclaimer':
    'Technical demo on synthetic data. It is not a production moderation system and does not replace human review.',
  'lab.empty': 'Write a case before classifying.',

  'footer.rights': '© 2026 Pedro Marcos Santos Belentani',
  'footer.verified': 'Build verified locally: tsc + vite + HTTP smoke test.',
};

const DICTS: Record<Lang, Dict> = { pt, es, ca, en };

let current: Lang = DEFAULT_LANG;

function isLang(value: string | null): value is Lang {
  return value === 'pt' || value === 'es' || value === 'ca' || value === 'en';
}

export function getLang(): Lang {
  return current;
}

export function t(key: string, lang: Lang = current): string {
  const dict = DICTS[lang];
  const value = dict[key];
  if (typeof value === 'string') return value;
  const fallback = DICTS[DEFAULT_LANG][key];
  if (typeof fallback === 'string') return fallback;
  return key;
}

export function applyI18n(root: ParentNode = document): void {
  const htmlLang = LANGS.find((entry) => entry.code === current)?.htmlLang ?? 'pt-BR';
  document.documentElement.lang = htmlLang;

  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (key) node.textContent = t(key);
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((node) => {
    const key = node.dataset.i18nTitle;
    if (key) document.title = t(key);
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-desc]').forEach((node) => {
    const key = node.dataset.i18nDesc;
    const meta = document.querySelector('meta[name="description"]');
    if (key && meta) meta.setAttribute('content', t(key));
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((node) => {
    const key = node.dataset.i18nPlaceholder;
    if (key && node instanceof HTMLInputElement) node.placeholder = t(key);
    if (key && node instanceof HTMLTextAreaElement) node.placeholder = t(key);
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-label]').forEach((node) => {
    const key = node.dataset.i18nLabel;
    if (key) node.setAttribute('aria-label', t(key));
  });

  document.dispatchEvent(new CustomEvent<Lang>('langchange', { detail: current }));
}

export function setLang(lang: Lang, root: ParentNode = document): void {
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Modo privado o almacenamiento bloqueado: el idioma dura lo que la pagina.
  }
  applyI18n(root);
}

export function initI18n(root: ParentNode = document): Lang {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }
  if (isLang(stored)) {
    current = stored;
  } else {
    const nav = navigator.language.toLowerCase();
    if (nav.startsWith('pt')) current = 'pt';
    else if (nav.startsWith('ca')) current = 'ca';
    else if (nav.startsWith('es')) current = 'es';
    else if (nav.startsWith('en')) current = 'en';
  }
  applyI18n(root);
  return current;
}

/** Monta el selector de idioma accesible (radiogroup con botones). */
export function mountLangSwitch(host: HTMLElement, root: ParentNode = document): void {
  host.textContent = '';
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', t('nav.lang'));

  for (const entry of LANGS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'lang-btn';
    button.textContent = entry.label;
    button.dataset.lang = entry.code;
    button.setAttribute('aria-pressed', String(entry.code === current));
    button.addEventListener('click', () => {
      setLang(entry.code, root);
      host.querySelectorAll<HTMLButtonElement>('.lang-btn').forEach((node) => {
        node.setAttribute('aria-pressed', String(node.dataset.lang === entry.code));
      });
    });
    host.appendChild(button);
  }

  document.addEventListener('langchange', () => {
    host.setAttribute('aria-label', t('nav.lang'));
  });
}
