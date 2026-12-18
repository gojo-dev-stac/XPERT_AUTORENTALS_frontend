import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const target = process.env.BROWSER || 'chromium';
const url = process.env.SITE || 'http://localhost:5173';
const out = process.env.OUT || 'qa/output';
const fullPage = !!process.env.FULL;
mkdirSync(out, { recursive: true });
const browser = await { chromium, webkit, firefox }[target].launch();
const options = process.argv.slice(2);
for (const label of options) {
  const [size, path, skip] = label.split(':');
  const [width, height] = size.split('x').map(Number);
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 741,
    reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference',
  });
  page.on('pageerror', (e) => console.error(e));
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) console.warn(msg.text());
  });
  await page.goto(`${url}/${path || ''}`);
  await page.evaluate(() => document.fonts.ready);
  if (fullPage)
    await page.evaluate(() =>
      Promise.all(
        [...document.images].map((img) => {
          img.loading = 'eager';
          return img.decode();
        }),
      ),
    );
  for (let i = 0; i < Number(skip); i++) await page.getByLabel('Next slide').click();
  await page.waitForTimeout(process.env.REDUCED ? 300 : 3500);
  const metrics = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    ...['.site-header', '.hero', 'canvas', '.hero-description', '.hero-buttons', '.service-tile'].map(
      (selector) => {
        const el = document.querySelector(selector);
        if (!el) return '-';
        const { width, height, x, y } = el.getBoundingClientRect();
        return `${Math.round(x)},${Math.round(y)} ${Math.round(width)}x${Math.round(height)}${selector === 'canvas' ? ' gl:' + el.style.opacity : ''}`;
      },
    ),
  ]);
  console.log(label, metrics.join(' | '));
  await page.screenshot({ path: `${out}/${target}-${label.replace(/[:/]/g, '-')}.jpg`, quality: 95, fullPage });
  await page.close();
}
await browser.close();
