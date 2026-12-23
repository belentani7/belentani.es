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
    await page.getByRole('link', { name: width < 600 ? 'Cursos' : 'Ecosistema', exact: true }).click();
    if (width >= 600) await page.getByRole('link', { name: /Buscar cursos/ }).click();
    const search = page.locator('#course-search');
    await search.click();
    await search.pressSequentially('lingua idiomas');
    await page.locator('#education-dock article:only-child').waitFor();
    await search.press('Tab');
    await page.keyboard.press('Enter');
    await page.locator('#education-dock article:nth-child(8)').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'course-search');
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
