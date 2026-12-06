import { bootShell, markReady } from './shell';

/* ================================================================== */
/* PRNG determinista compartido                                        */
/* ================================================================== */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/* ================================================================== */
/* 01 — Generador de constelaciones                                    */
/* ================================================================== */

type Star = { x: number; y: number; r: number; a: number };
type Point = { x: number; y: number };
type Generated = {
  seed: number;
  stars: Star[];
  nodes: Point[];
  edges: Array<[number, number]>;
  palette: string[];
};

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const hp = hue / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const m = light - c / 2;
  const toHex = (v: number): string =>
    Math.round(Math.min(1, Math.max(0, v + m)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function generate(seed: number): Generated {
  const rnd = mulberry32(seed);

  const stars: Star[] = Array.from({ length: 110 }, () => ({
    x: rnd(),
    y: rnd(),
    r: 0.35 + rnd() * 1.3,
    a: 0.18 + rnd() * 0.72,
  }));

  const nodes: Point[] = Array.from({ length: 7 }, () => ({
    x: 0.1 + rnd() * 0.8,
    y: 0.12 + rnd() * 0.76,
  }));

  const edges: Array<[number, number]> = [];
  for (let i = 0; i < nodes.length - 1; i += 1) edges.push([i, i + 1]);
  edges.push([0, 3]);
  edges.push([2, 5]);

  const baseHue = Math.floor(rnd() * 360);
  const palette = [0, 48, 96, 168, 264].map((offset, index) =>
    hslToHex(baseHue + offset, 58 + index * 4, 62 - index * 3),
  );

  return { seed, stars, nodes, edges, palette };
}

/* --- contraste WCAG ------------------------------------------------- */

function channel(value: number): number {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/* --- render --------------------------------------------------------- */

const CANVAS_BG = '#04040a';

function drawConstellation(canvas: HTMLCanvasElement, data: Generated): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth || 640;
  const height = canvas.clientHeight || 400;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = CANVAS_BG;
  ctx.fillRect(0, 0, width, height);

  for (const star of data.stars) {
    ctx.globalAlpha = star.a;
    ctx.fillStyle = '#f4f1ea';
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const px = (p: Point): number => p.x * width;
  const py = (p: Point): number => p.y * height;

  ctx.strokeStyle = data.palette[1];
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 1;
  for (const [a, b] of data.edges) {
    ctx.beginPath();
    ctx.moveTo(px(data.nodes[a]), py(data.nodes[a]));
    ctx.lineTo(px(data.nodes[b]), py(data.nodes[b]));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < data.nodes.length; i += 1) {
    const node = data.nodes[i];
    const color = data.palette[i % data.palette.length];
    const x = px(node);
    const y = py(node);

    const glow = ctx.createRadialGradient(x, y, 0, x, y, 22);
    glow.addColorStop(0, `${color}cc`);
    glow.addColorStop(1, `${color}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function toSvg(data: Generated): string {
  const w = 800;
  const h = 500;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Constelación ${data.seed}">`,
    `<rect width="${w}" height="${h}" fill="${CANVAS_BG}"/>`,
  ];

  for (const star of data.stars) {
    parts.push(
      `<circle cx="${(star.x * w).toFixed(1)}" cy="${(star.y * h).toFixed(1)}" r="${star.r.toFixed(2)}" fill="#f4f1ea" opacity="${star.a.toFixed(2)}"/>`,
    );
  }

  for (const [a, b] of data.edges) {
    parts.push(
      `<line x1="${(data.nodes[a].x * w).toFixed(1)}" y1="${(data.nodes[a].y * h).toFixed(1)}" x2="${(data.nodes[b].x * w).toFixed(1)}" y2="${(data.nodes[b].y * h).toFixed(1)}" stroke="${data.palette[1]}" stroke-opacity="0.42" stroke-width="1"/>`,
    );
  }

  data.nodes.forEach((node, index) => {
    parts.push(
      `<circle cx="${(node.x * w).toFixed(1)}" cy="${(node.y * h).toFixed(1)}" r="3.4" fill="${data.palette[index % data.palette.length]}"/>`,
    );
  });

  parts.push('</svg>');
  return parts.join('');
}

function download(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/* ================================================================== */
/* 02 — Clasificador Trust & Safety                                    */
/* ================================================================== */

const LEXICON = [
  'idiota',
  'inutil',
  'basura',
  'callate',
  'patetico',
  'odio',
  'asqueroso',
  'tonto',
  'estupido',
  'muere',
  'mata',
  'cerdo',
  'mierda',
  'asco',
  'peor',
] as const;

type Sample = { text: string; label: 0 | 1 };

const SAMPLES: readonly Sample[] = [
  { text: 'eres un idiota y no sirves para nada', label: 1 },
  { text: 'qué basura de trabajo, patético', label: 1 },
  { text: 'cállate ya, inútil', label: 1 },
  { text: 'odio a la gente como tú', label: 1 },
  { text: 'eres un asqueroso', label: 1 },
  { text: 'tonto, no entiendes nada', label: 1 },
  { text: 'estúpido, deja de escribir', label: 1 },
  { text: 'muérete', label: 1 },
  { text: 'te voy a matar', label: 1 },
  { text: 'cerdo asqueroso', label: 1 },
  { text: 'no vales nada, idiota', label: 1 },
  { text: 'patético e inútil', label: 1 },
  { text: 'basura humana', label: 1 },
  { text: 'cállate la boca, tonto', label: 1 },
  { text: 'eres lo peor, estúpido', label: 1 },
  { text: 'asqueroso, lárgate', label: 1 },
  { text: 'inútil de mierda', label: 1 },
  { text: 'te odio, cerdo', label: 1 },
  { text: 'idiota, aprende a escribir', label: 1 },
  { text: 'das asco, patético', label: 1 },
  { text: 'no sirves, inútil total', label: 1 },
  { text: 'gracias por la respuesta, me ayudó mucho', label: 0 },
  { text: '¿podrías revisar el informe cuando puedas?', label: 0 },
  { text: 'el build pasó sin errores', label: 0 },
  { text: 'buenos días, ¿cómo va el proyecto?', label: 0 },
  { text: 'he subido los cambios a la rama principal', label: 0 },
  { text: 'la reunión es a las diez', label: 0 },
  { text: 'necesito acceso al repositorio', label: 0 },
  { text: 'el diseño quedó muy bien', label: 0 },
  { text: 'vamos a probar otra vez', label: 0 },
  { text: '¿tienes cinco minutos?', label: 0 },
  { text: 'el test falló por un timeout', label: 0 },
  { text: 'actualicé la documentación', label: 0 },
  { text: 'me gusta cómo suena la mezcla', label: 0 },
  { text: 'podemos cambiar el color del fondo', label: 0 },
  { text: 'el servidor está en mantenimiento', label: 0 },
  { text: 'avísame cuando termines', label: 0 },
  { text: 'buen trabajo en la demo', label: 0 },
  { text: 'revisé el pull request', label: 0 },
  { text: 'el audio tiene ruido en el minuto dos', label: 0 },
  { text: '¿qué tal el fin de semana?', label: 0 },
  { text: 'subo la captura al issue', label: 0 },
];

const FEATURE_COUNT = LEXICON.length + 4 + 1; // lexico + 4 numericas + sesgo

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function featurize(text: string): number[] {
  const clean = normalize(text);
  const features: number[] = [];

  for (const token of LEXICON) {
    features.push(clean.includes(token) ? 1 : 0);
  }

  const letters = clean.replace(/[^a-z]/g, '');
  const upper = text.replace(/[^A-ZÁÉÍÓÚÜÑÇ]/g, '');
  const capsRatio = letters.length > 0 ? upper.length / letters.length : 0;

  features.push(capsRatio > 0.6 ? 1 : 0);
  features.push((text.match(/!/g) ?? []).length >= 1 ? 1 : 0);
  features.push(clean.length > 0 && clean.length < 22 ? 1 : 0);
  features.push(/\b(eres|tu|te|tú)\b/.test(clean) ? 1 : 0);
  features.push(1); // sesgo

  return features;
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const e = Math.exp(-z);
    return 1 / (1 + e);
  }
  const e = Math.exp(z);
  return e / (1 + e);
}

type Model = { weights: number[]; bias: number };

function trainModel(samples: readonly Sample[], epochs = 400, lr = 0.6, l2 = 0.001): Model {
  const weights = new Array<number>(FEATURE_COUNT).fill(0);
  let bias = 0;

  const rows = samples.map((sample) => ({ x: featurize(sample.text), y: sample.label }));

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const gradW = new Array<number>(FEATURE_COUNT).fill(0);
    let gradB = 0;

    for (const row of rows) {
      let z = bias;
      for (let i = 0; i < FEATURE_COUNT; i += 1) z += weights[i] * row.x[i];
      const p = sigmoid(z);
      const error = p - row.y;

      for (let i = 0; i < FEATURE_COUNT; i += 1) gradW[i] += error * row.x[i];
      gradB += error;
    }

    const scale = 1 / rows.length;
    for (let i = 0; i < FEATURE_COUNT; i += 1) {
      weights[i] -= lr * (gradW[i] * scale + l2 * weights[i]);
    }
    bias -= lr * gradB * scale;
  }

  return { weights, bias };
}

function predict(model: Model, text: string): number {
  const x = featurize(text);
  let z = model.bias;
  for (let i = 0; i < FEATURE_COUNT; i += 1) z += model.weights[i] * x[i];
  return sigmoid(z);
}

type Metrics = {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
};

function evaluate(model: Model, samples: readonly Sample[]): Metrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const sample of samples) {
    const predicted = predict(model, sample.text) >= 0.5 ? 1 : 0;
    if (predicted === 1 && sample.label === 1) tp += 1;
    else if (predicted === 1 && sample.label === 0) fp += 1;
    else if (predicted === 0 && sample.label === 0) tn += 1;
    else fn += 1;
  }

  const total = tp + fp + tn + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return { accuracy, precision, recall, f1, tp, fp, tn, fn };
}

/* ================================================================== */
/* Montaje de la interfaz                                              */
/* ================================================================== */

function mountGenerator(): void {
  const canvasNode = document.querySelector<HTMLCanvasElement>('#constellation');
  const seedNode = document.querySelector<HTMLInputElement>('#seed');
  const paletteNode = document.querySelector<HTMLUListElement>('#palette');

  if (!canvasNode || !seedNode || !paletteNode) return;

  const canvas: HTMLCanvasElement = canvasNode;
  const seedInput: HTMLInputElement = seedNode;
  const paletteHost: HTMLUListElement = paletteNode;

  let current = generate(Number(seedInput.value) || 20261206);

  function renderPalette(): void {
    paletteHost.textContent = '';
    for (const color of current.palette) {
      const li = document.createElement('li');
      li.className = 'swatch';

      const chip = document.createElement('span');
      chip.className = 'swatch__chip';
      chip.style.background = color;

      const code = document.createElement('span');
      code.textContent = color;

      const ratio = document.createElement('span');
      ratio.className = 'swatch__ratio';
      ratio.textContent = `${contrastRatio(color, CANVAS_BG).toFixed(2)}:1`;

      li.append(chip, code, ratio);
      paletteHost.appendChild(li);
    }
  }

  function render(): void {
    drawConstellation(canvas, current);
    renderPalette();
    seedInput.value = String(current.seed);
  }

  function regenerate(seed: number): void {
    current = generate(seed);
    render();
  }

  document.querySelector<HTMLButtonElement>('#generate')?.addEventListener('click', () => {
    regenerate(Math.abs(Math.floor(Number(seedInput.value) || 0)) % 1000000);
  });

  document.querySelector<HTMLButtonElement>('#random')?.addEventListener('click', () => {
    regenerate(Math.floor(Math.random() * 1000000));
  });

  document.querySelector<HTMLButtonElement>('#export-json')?.addEventListener('click', () => {
    download(`constelacion-${current.seed}.json`, JSON.stringify(current, null, 2), 'application/json');
  });

  document.querySelector<HTMLButtonElement>('#export-svg')?.addEventListener('click', () => {
    download(`constelacion-${current.seed}.svg`, toSvg(current), 'image/svg+xml');
  });

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(() => drawConstellation(canvas, current));
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', () => drawConstellation(canvas, current));
  }

  render();
}

function mountClassifier(): void {
  const inputNode = document.querySelector<HTMLTextAreaElement>('#case-input');
  const verdictNode = document.querySelector<HTMLElement>('#verdict');
  const metricsNode = document.querySelector<HTMLDListElement>('#metrics');
  const matrixNode = document.querySelector<HTMLTableSectionElement>('#matrix-body');

  if (!inputNode || !verdictNode || !metricsNode || !matrixNode) return;

  const input: HTMLTextAreaElement = inputNode;
  const verdict: HTMLElement = verdictNode;
  const metricsHost: HTMLDListElement = metricsNode;
  const matrixBody: HTMLTableSectionElement = matrixNode;

  const trainSet = SAMPLES.filter((_, index) => index % 3 !== 0);
  const testSet = SAMPLES.filter((_, index) => index % 3 === 0);

  const model = trainModel(trainSet);
  const metrics = evaluate(model, testSet);

  const rows: Array<[string, string]> = [
    ['lab.accuracy', metrics.accuracy.toFixed(3)],
    ['lab.precision', metrics.precision.toFixed(3)],
    ['lab.recall', metrics.recall.toFixed(3)],
    ['lab.f1', metrics.f1.toFixed(3)],
  ];

  metricsHost.textContent = '';
  for (const [key, value] of rows) {
    const dt = document.createElement('dt');
    dt.dataset.i18n = key;
    const dd = document.createElement('dd');
    dd.textContent = value;
    metricsHost.append(dt, dd);
  }

  matrixBody.textContent = '';
  const matrixRows: Array<[string, number, number]> = [
    ['real 0', metrics.tn, metrics.fp],
    ['real 1', metrics.fn, metrics.tp],
  ];

  matrixRows.forEach((row) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.className = 'mono';
    th.textContent = row[0];
    tr.appendChild(th);

    const first = document.createElement('td');
    first.textContent = String(row[1]);
    const second = document.createElement('td');
    second.textContent = String(row[2]);
    tr.append(first, second);
    matrixBody.appendChild(tr);
  });

  function classify(): void {
    const text = input.value.trim();
    if (text.length === 0) {
      verdict.dataset.verdict = 'empty';
      verdict.textContent = '—';
      return;
    }
    const score = predict(model, text);
    const label = score >= 0.5 ? 1 : 0;
    verdict.dataset.verdict = label === 1 ? 'harmful' : 'safe';
    verdict.textContent = `P(clase 1) = ${score.toFixed(3)} · clase ${label}`;
  }

  document.querySelector<HTMLButtonElement>('#classify')?.addEventListener('click', classify);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) classify();
  });

  markReady({
    metrics: {
      accuracy: Number(metrics.accuracy.toFixed(4)),
      precision: Number(metrics.precision.toFixed(4)),
      recall: Number(metrics.recall.toFixed(4)),
      f1: Number(metrics.f1.toFixed(4)),
      tp: metrics.tp,
      fp: metrics.fp,
      tn: metrics.tn,
      fn: metrics.fn,
    },
  });
}

function main(): void {
  bootShell('lab');
  mountGenerator();
  mountClassifier();
}

main();
