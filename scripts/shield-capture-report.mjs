// Measure what survives a SingleFile capture; never upload captured HTML.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

const files = process.argv.slice(2);
if (!files.length) throw new Error('Provide at least one captured HTML file.');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const results = [];
async function probe(page) {
  // Structural metrics only: no claim about interaction survival without project-specific assertions.
  return { titlePresent: Boolean(await page.title()), canvasCount: await page.locator('canvas').count(),
    controlCount: await page.locator('button,input,select,textarea,[role=button]').count(),
    bodyTextLength: await page.locator('body').innerText({timeout:10000}).then(t=>t.length).catch(()=>0) };
}
let baseline = null;
try {
  if (process.env.SHIELD_BASELINE_URL) {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      await page.goto(process.env.SHIELD_BASELINE_URL, { waitUntil: 'load', timeout: 30000 });
      baseline = await probe(page);
    } finally { await context.close(); }
    if (!baseline || (!baseline.titlePresent && !baseline.canvasCount && !baseline.bodyTextLength)) throw new Error('Live baseline is empty');
  }
  for (const file of files) {
    const bytes = await readFile(file);
    const dom = new JSDOM(bytes.toString('utf8'));
    const doc = dom.window.document;
    if (!doc.body || bytes.length < 100) throw new Error('Empty capture: ' + file);
    const scripts = [...doc.querySelectorAll('script')].filter(s => !/^(application\/ld\+json|application\/json)$/i.test(s.type));
    const dataResources = [...doc.querySelectorAll('[src],[href]')].filter(n => /^data:/i.test(n.getAttribute('src') || n.getAttribute('href') || '')).length;
    const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    let errors = 0, remoteRequests = 0;
    page.on('pageerror', () => errors++);
    await page.route(/^https?:\/\//i, route => { remoteRequests++; return route.abort(); });
    let offlineLoaded = false, canvases = 0, controls = 0, textLength = 0, interaction = null;
    try {
      await page.goto(pathToFileURL(file).href, { waitUntil: 'domcontentloaded', timeout: 30000 });
      offlineLoaded = true;
      canvases = await page.locator('canvas').count();
      controls = await page.locator('button,input,select,textarea,[role=button]').count();
      textLength = await page.locator('body').innerText({ timeout: 10000 }).then(t => t.length).catch(() => 0);
      interaction = await probe(page);
    } finally { await context.close(); dom.window.close(); }
    results.push({ file: file.split(/[\\/]/).pop(), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), executableScriptTags: scripts.length, dataResources, offlineLoaded, canvases, controls, textLength, remoteRequests, pageErrors: errors, interaction });
  }
} finally { await browser.close(); }
const output = { method: 'SingleFile HTML capture + network-isolated Chromium replay', limitations: 'Structural metrics only; functional interaction tests must be added separately. This is not DRM. Source GitHub visibility is a separate risk.', baseline, results };
console.log(JSON.stringify(output,null,2));
await writeFile('shield-capture-report.json',JSON.stringify(output,null,2)+'\n');
