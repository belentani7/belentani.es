import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--disable-webgl'],
});
try {
  for (const width of [360, 1280]) {
    const page = await browser.newPage({
      baseURL: process.env.EXPERIENCE_URL || 'http://localhost:3000',
      viewport: { width, height: 800 },
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const silent = page.locator('#silentVoyage');
    if (await silent.isVisible()) await silent.click();
    await page.locator('#zionMainMenu summary').click();
    const links = await page.locator('#zionMainMenu nav a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')));
    for (const route of ['/artista','/musica','/judas','/eras.html','/tour']) assert.ok(links.includes(route), route);
    assert.ok(!links.some(link=>/school|education|aula/.test(link)));
    await page.goto('/ecosistema');
    assert.equal(await page.locator('#education-dock').count(),0);
    await page.getByRole('link',{name:/the judas experience/i}).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

    // Recovered from fix/marketing-skip-link-20261029, adapted to the current layout.
    await page.goto('/artista', { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#contenido');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#contenido:focus');
    assert.deepEqual(errors, []);
    console.log(width, 'OK');
    await page.close();
  }
} finally {
  await browser.close();
}
