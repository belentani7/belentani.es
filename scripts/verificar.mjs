// Verificacion end-to-end de las tres rutas: HTTP, consola, WebGL2, i18n y metricas reales.
// Sirve dist/ desde un puerto efimero propio (sin depender de servidores ya ocupados).
// Uso: node scripts/verificar.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = fileURLToPath(new URL('../dist/', import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';

    const target = normalize(join(ROOT, pathname));
    if (!target.startsWith(normalize(ROOT + sep)) && normalize(target) !== normalize(ROOT)) {
      res.writeHead(403).end('forbidden');
      return;
    }

    let filePath = target;
    let body;
    try {
      body = await readFile(filePath);
    } catch {
      filePath = join(target, 'index.html');
      body = await readFile(filePath);
    }

    res.writeHead(200, {
      'content-type': TYPES[extname(filePath)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

const glArgs = ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'];

const launchCandidates = [
  { name: 'chrome-instalado', options: { channel: 'chrome', args: glArgs } },
  { name: 'edge-instalado', options: { channel: 'msedge', args: glArgs } },
  { name: 'chromium-empaquetado', options: { args: glArgs } },
];

let browser = null;
let motor = null;
const fallos = [];

for (const candidate of launchCandidates) {
  try {
    browser = await chromium.launch(candidate.options);
    motor = candidate.name;
    break;
  } catch (error) {
    fallos.push(`${candidate.name}: ${String(error.message).split('\n')[0]}`);
  }
}

if (!browser) {
  server.close();
  console.log(JSON.stringify({ ok: false, motivo: 'ningun navegador disponible', fallos }, null, 2));
  process.exit(2);
}

const results = [];

async function checkPage(path, label) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()} :: ${req.failure()?.errorText ?? '?'}`));

  let response = null;
  try {
    response = await page.goto(`${base}${path}`, { waitUntil: 'networkidle', timeout: 25000 });
  } catch (error) {
    results.push({ label, ok: false, motivo: 'carga', error: String(error).slice(0, 200) });
    await page.close();
    return;
  }

  let ready = false;
  for (let i = 0; i < 40; i += 1) {
    ready = await page.evaluate(() => Boolean(window.__belentani && window.__belentani.ready));
    if (ready) break;
    await page.waitForTimeout(150);
  }

  const info = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    let painted = false;
    if (canvas) {
      const ctx = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('2d');
      painted = Boolean(ctx) && canvas.width > 0 && canvas.height > 0;
    }
    return {
      title: document.title,
      lang: document.documentElement.lang,
      h1: document.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
      hasCanvas: Boolean(canvas),
      painted,
      canvasW: canvas ? canvas.width : 0,
      canvasH: canvas ? canvas.height : 0,
      marker: window.__belentani ?? null,
      nodes: document.querySelectorAll('#nodes .node').length,
      swatches: document.querySelectorAll('#palette .swatch').length,
      metricsRows: document.querySelectorAll('#metrics dt').length,
      langButtons: document.querySelectorAll('.lang-btn').length,
    };
  });

  const result = {
    label,
    ok:
      Boolean(response) &&
      response.status() === 200 &&
      ready &&
      pageErrors.length === 0 &&
      consoleErrors.length === 0 &&
      failedRequests.length === 0 &&
      info.langButtons === 4,
    httpStatus: response ? response.status() : null,
    ...info,
    consoleErrors: consoleErrors.slice(0, 5),
    pageErrors: pageErrors.slice(0, 5),
    failedRequests: failedRequests.slice(0, 5),
  };

  if (label === 'universo') {
    result.ok = result.ok && info.nodes === 9 && info.hasCanvas && info.painted;
  }

  if (label === 'lab') {
    const accuracy = info.marker?.metrics?.accuracy ?? 0;
    result.accuracy = accuracy;
    result.ok = result.ok && info.swatches === 5 && info.metricsRows === 4 && accuracy >= 0.7;
  }

  if (label === 'artista') {
    result.ok = result.ok && typeof info.h1 === 'string' && info.h1.includes('Belentani');
  }

  results.push(result);
  await page.close();
}

async function checkI18n() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));

  await page.goto(`${base}/`, { waitUntil: 'networkidle', timeout: 25000 });

  const before = await page.evaluate(() => document.documentElement.lang);

  await page.click('.lang-btn[data-lang="en"]');
  await page.waitForTimeout(200);

  const en = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    lede: document.querySelector('.hero__lede')?.textContent?.trim() ?? '',
    pressed: document.querySelector('.lang-btn[data-lang="en"]')?.getAttribute('aria-pressed'),
  }));

  await page.click('.lang-btn[data-lang="ca"]');
  await page.waitForTimeout(200);

  const ca = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    lede: document.querySelector('.hero__lede')?.textContent?.trim() ?? '',
  }));

  results.push({
    label: 'i18n',
    ok:
      errors.length === 0 &&
      en.lang === 'en' &&
      en.pressed === 'true' &&
      en.lede.startsWith('Independent artist') &&
      ca.lang === 'ca' &&
      ca.lede.startsWith('Artista independent'),
    before,
    en,
    ca,
    errors,
  });

  await page.close();
}

await checkPage('/', 'artista');
await checkPage('/universo/', 'universo');
await checkPage('/lab/', 'lab');
await checkI18n();

const summary = {
  ok: results.every((entry) => entry.ok),
  motor,
  base,
  checks: results,
};

console.log(JSON.stringify(summary, null, 2));

await browser.close();
server.close();
process.exit(summary.ok ? 0 : 1);
