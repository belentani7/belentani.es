'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { spawn } = require('node:child_process');
const path = require('node:path');
const output = path.join('.local-archive', 'verification', 'frontend');
const origin = process.env.EXPERIENCE_URL || 'http://127.0.0.1:3017';
const scenarios = [
  { width: 320, height: 800, noWebGL: true },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900, tryWebGL: true },
];
const report = [];
let server, browser;
async function waitForServer() {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(2000) });
      if (response.ok) return;
    } catch {}
    if (server && server.exitCode !== null) throw new Error('Production server stopped before startup');
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error('Production server did not start: ' + origin);
}
async function run() {
  await fs.mkdir(output, { recursive: true });
  if (!process.env.EXPERIENCE_URL) {
    server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', '3017'], {
      stdio: 'inherit',
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
    });
  }
  await waitForServer();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const scenario of scenarios) {
    const page = await browser.newPage({ viewport: { width: scenario.width, height: scenario.height }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: scenario.width < 600 });
    const errors = [], failedLocal = [], checks = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(origin).origin) failedLocal.push(response.status() + ' ' + new URL(response.url()).pathname);
    });
    if (scenario.noWebGL) await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') return null;
        return original.call(this, type, ...args);
      };
    });
    try {
      const response = await page.goto(origin + '/atlas-original', { waitUntil: 'domcontentloaded', timeout: 60000 });
      assert.equal(response.status(), 200);
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await page.locator('main').waitFor();
      await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible' });
      assert.equal(await page.locator('main').count(), 1);
      assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
      checks.push('one main and one h1');
      const atlas = page.getByRole('region', { name: /una voz/i });
      const heading = atlas.getByRole('heading', { level: 1 });
      const hud = atlas.getByRole('complementary');
      const introBox = await heading.locator('..').boundingBox();
      const hudBox = await hud.boundingBox();
      assert.ok(introBox && hudBox, 'Atlas and HUD must be visible');
      const overlap = Math.min(introBox.x + introBox.width, hudBox.x + hudBox.width) - Math.max(introBox.x, hudBox.x) > 1 &&
        Math.min(introBox.y + introBox.height, hudBox.y + hudBox.height) - Math.max(introBox.y, hudBox.y) > 1;
      assert.equal(overlap, false, 'Atlas introduction and HUD overlap');
      const layout = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        clippedHeadings: [...document.querySelectorAll('h1,h2')].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.textContent.trim()),
      }));
      assert.ok(layout.document <= layout.viewport + 1, JSON.stringify(layout));
      assert.equal(layout.clippedHeadings.length, 0, JSON.stringify(layout));
      checks.push('no document overflow, no heading clipping, no HUD overlap');
      const nav = atlas.getByRole('navigation', { name: /sistemas de la galaxia/i });
      const buttons = nav.getByRole('button');
      await buttons.first().focus();
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-pressed') === 'true');
      assert.equal(await buttons.nth(1).getAttribute('aria-pressed'), 'true');
      checks.push('keyboard destination selection');
      if (scenario.width <= 850) {
        const summary = atlas.locator('summary').filter({ hasText: /MENÚ/ }).first();
        await summary.click();
        assert.equal(await summary.locator('..').getAttribute('open'), '');
        await page.keyboard.press('Escape');
        assert.equal(await summary.locator('..').getAttribute('open'), null);
        checks.push('mobile disclosure and Escape');
      }
      const toggle = atlas.getByRole('button', { name: /explorar en 3d/i });
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
      assert.equal(await page.locator('#galaxy-cosmos-map canvas').count(), 0);
      if (scenario.noWebGL) {
        await toggle.click();
        await page.getByText(/Este navegador no ofrece WebGL/).waitFor();
        assert.equal(await page.locator('#galaxy-cosmos-map canvas').count(), 0);
        checks.push('no-WebGL fallback');
      } else if (scenario.tryWebGL) {
        const available = await page.evaluate(() => {
          try {
            const gl = document.createElement('canvas').getContext('webgl2');
            if (!gl) return false;
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            return true;
          } catch { return false; }
        });
        if (available) {
          await toggle.click();
          await page.locator('#galaxy-cosmos-map canvas').waitFor({ timeout: 30000 });
          await page.getByRole('button', { name: /volver a modo ligero/i }).click();
          await page.locator('#galaxy-cosmos-map canvas').waitFor({ state: 'detached' });
          checks.push('WebGL opt-in and teardown (software renderer)');
        } else {
          checks.push('WebGL software renderer unavailable; hardware validation still required');
        }
      }
      await page.screenshot({ path: path.join(output, 'atlas-' + scenario.width + '.png'), fullPage: true, animations: 'disabled', timeout: 30000 });
      assert.equal(errors.length, 0, JSON.stringify(errors));
      assert.equal(failedLocal.length, 0, JSON.stringify(failedLocal));
      report.push({ ...scenario, layout, checks, errors, failedLocal, pass: true });
    } catch (error) {
      await page.screenshot({ path: path.join(output, 'failed-' + scenario.width + '.png'), fullPage: true, timeout: 10000 }).catch(() => {});
      report.push({ ...scenario, checks, errors, failedLocal, pass: false, error: String(error) });
    } finally { await page.close(); }
  }

  // Validate the new static creative stations independently of the original atlas.
  const zionPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const zionErrors = [];
  zionPage.on('pageerror', error => zionErrors.push(error.message));
  try {
    let response = await zionPage.goto(origin + '/zion/index.html');
    assert.equal(response.status(), 200);
    await zionPage.getByRole('heading', { name: 'ZION.' }).waitFor();
    assert.equal(await zionPage.locator('#projects [data-name]').count() > 0, true);
    for (const img of await zionPage.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await zionPage.waitForFunction(el => el.complete && el.naturalWidth > 0, await img.elementHandle());
    }
    await zionPage.screenshot({path: path.join(output, 'zion-mobile.png'), fullPage:true});
    const hyper = await zionPage.request.get(origin + '/zion/hypergl.html');
    assert.equal(hyper.status(), 200);
    const root = await zionPage.request.get(origin + '/');
    assert.equal(root.status(), 200);
    assert.equal(new URL(root.url()).pathname, '/');
    const rootHtml = await root.text();
    assert.match(rootHtml, /HYPERGL/);
    assert.match(rootHtml, /id="zionMainMenu"/);
    assert.doesNotMatch(rootHtml, /HUMAN<br/);
    assert.equal(rootHtml, await hyper.text(), 'Root must serve the original ZION scene without a redirect');
    assert.doesNotMatch(rootHtml, /cdn\.jsdelivr\.net\/npm\/three@/, 'ZION renderer must not depend on a CDN');
    const rendererModule = await zionPage.request.get(origin + '/zion/vendor/three/0.186.1/build/three.module.js');
    assert.equal(rendererModule.status(), 200, 'Pinned local Three.js module must be served');
    assert.match(rendererModule.headers()['content-type'] || '', /javascript/);
    await zionPage.route('https://cdn.jsdelivr.net/npm/three@*/**', route => route.abort());
    // Run the two GPU-heavy journeys sequentially on software-rendered CI.
    // Normal motion on an emulated touch device: no entry-menu or user gesture.
    const entryPage = await browser.newPage({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
    try {
      await entryPage.goto(origin + '/', { waitUntil:'domcontentloaded' });
      await entryPage.locator('#voyage[data-phase="flight"][data-ready="true"]').waitFor({timeout:30000});
      assert.equal(await entryPage.locator('#silentVoyage').count(),0);
      assert.equal(await entryPage.locator('#ui').isVisible(),false);
      await entryPage.screenshot({path:path.join(output,'zion-entry-flight-mobile.png')});
      await entryPage.locator('#voyage').waitFor({state:'hidden',timeout:60000});
      assert.equal(await entryPage.locator('#ui').isVisible(),true);
    } finally { await entryPage.close(); }
    // Exercise the recovered interior renderer against the current V6 entry.
    await zionPage.goto(origin + '/', { waitUntil: 'domcontentloaded' });
    // Reduced motion still prepares the renderer, then arrives without a click.
    await zionPage.locator('#voyage').waitFor({ state: 'hidden', timeout: 30000 });
    assert.equal(await zionPage.locator('#voyage').getAttribute('data-phase'),'arrived');
    assert.equal(await zionPage.locator('#voyage').getAttribute('data-ready'),'true');
    assert.equal(await zionPage.locator('#silentVoyage').count(),0);
    const supportsPortalGL = await zionPage.evaluate(() => {
      const probe = document.createElement('canvas'), gl = probe.getContext('webgl');
      if (!gl) return false;
      gl.getExtension('WEBGL_lose_context')?.loseContext(); return true;
    });
    const rootMenu = zionPage.locator('#zionMainMenu');
    await rootMenu.locator('summary').click();
    await rootMenu.locator('nav').waitFor({ state: 'visible' });
    const destinations = await rootMenu.locator('.zion-orbit-links a').evaluateAll(
      links => links.map(link => link.getAttribute('href')).sort()
    );
    assert.deepEqual(destinations, [
      '/artista', '/musica', '/discografia', '/judas', '/omega-living.html', '/galaxia',
      '/galeria', '/zion/studio.html', '/zion/lab.html', '/prensa',
      '/tour', '/eras.html',
    ].sort());
    if (supportsPortalGL) await rootMenu.locator('nav[data-portal-renderer="ready"]').waitFor({ timeout: 15000 });
    await zionPage.screenshot({path:path.join(output,'zion-webgl-main-menu.png')});
    await rootMenu.getByRole('button', { name: 'Cerrar menú de Belentani' }).click();
    await rootMenu.locator('nav').waitFor({state:'hidden'});
    assert.equal(await rootMenu.locator('canvas.zion-portal-field').count(),0,'Closed menu must release its canvas');
    for (const id of ['diamond','machine','key','ticket']) {
      const trigger=zionPage.locator('[data-relic="'+id+'"]');
      await trigger.click();
      const pane=zionPage.locator('#platformPanel');
      await pane.waitFor({state:'visible'});
      assert.ok(await pane.locator('#platformLinks a').count()>0);
      if(supportsPortalGL) await zionPage.locator('#platformPanel[data-portal-renderer="ready"]').waitFor({timeout:15000});
      assert.equal(await pane.getAttribute('data-portal-group'),id,'Portal group must match the selected platform');
      await zionPage.screenshot({path:path.join(output,'zion-webgl-'+id+'.png')});
      await pane.getByRole('button',{name:'Cerrar plataformas'}).click();
      assert.equal(await trigger.getAttribute('aria-expanded'),'false');
    }
    assert.ok(await zionPage.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'ZION menu overflow');
    response = await zionPage.goto(origin + '/zion/lab.html');
    assert.equal(response.status(), 200);
    await zionPage.locator('#q').fill('status');
    await zionPage.locator('#cmd button').click();
    assert.match(await zionPage.locator('#log').innerText(), /No hay API/);
    const before = await zionPage.locator('#save').getAttribute('href');
    await zionPage.locator('#seed').fill('ZION-TEST');
    await zionPage.locator('#gen').click();
    const after = await zionPage.locator('#save').getAttribute('href');
    assert.ok(after.startsWith('data:image/png') && after !== before);
    response = await zionPage.goto(origin + '/zion/escape.html');
    assert.equal(response.status(), 200);
    for (const answer of ['espejo', 'omega', 'llave']) {
      await zionPage.locator('#answer').fill(answer);
      await zionPage.locator('#puzzle button').click();
    }
    assert.equal(await zionPage.locator('#room').innerText(), 'ZION / HOME');
    response = await zionPage.goto(origin + '/zion/studio.html');
    assert.equal(response.status(), 200);
    await zionPage.waitForFunction(() => document.querySelectorAll('#seq button').length === 64);
    const first = zionPage.locator('#seq button').first();
    const old = await first.getAttribute('aria-pressed');
    await first.click();
    assert.notEqual(await first.getAttribute('aria-pressed'), old);
    await zionPage.locator('#start').click();
    await zionPage.waitForFunction(() => document.querySelector('#status').textContent === 'Secuenciador activo');
    await zionPage.locator('#record').click();
    await zionPage.waitForFunction(() => document.querySelector('#status').textContent === 'Grabando mezcla');
    await zionPage.waitForTimeout(600);
    await zionPage.locator('#end').click();
    await zionPage.waitForFunction(() => document.querySelector('#download').href.startsWith('blob:') && !document.querySelector('#record').disabled);
    assert.equal(await zionPage.locator('#end').isDisabled(), true);
    assert.ok(await zionPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'Studio must not overflow mobile viewport');
    await zionPage.locator('#stop').click();
    await zionPage.screenshot({path:path.join(output,'zion-studio.png'),fullPage:true});
    assert.deepEqual(zionErrors, []);
    report.push({scenario:'ZION creative stations',pass:true});
  } catch (error) {
    report.push({scenario:'ZION creative stations',pass:false,error:String(error),errors:zionErrors});
  } finally { await zionPage.close(); }
  console.log(JSON.stringify(report, null, 2));
  if (report.some(item => !item.pass)) process.exitCode = 1;
}
run().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2)).catch(console.error);
  if (browser) await browser.close();
  if (server) server.kill();
});
