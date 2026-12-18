import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const engine = process.argv[2] || 'chromium';
const engines = { chromium, firefox, webkit };
const port = 3700 + Object.keys(engines).indexOf(engine);
const url = `http://127.0.0.1:${port}`;
const folder = await mkdtemp(join(tmpdir(), 'xpert-browser-'));
const server = spawn(process.execPath, ['server.js'], {
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    SITE_URL: '',
    ENQUIRY_DELIVERY: 'inbox',
    ENQUIRY_INBOX: folder,
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
const errors = [];
let scans = 0;

async function audit(page, name) {
  if (engine !== 'chromium') return;
  const { violations } = await new AxeBuilder({ page }).analyze();
  for (const rule of violations)
    errors.push([name, rule.id, rule.nodes[0].target, rule.nodes[0].failureSummary]);
  scans++;
}

async function visitPages(page) {
  const siteMap = await (await fetch(`${url}/sitemap.xml`)).text();
  const paths = [...siteMap.matchAll(/<loc>(.+)<\/loc>/g)].map(([, link]) => new URL(link).pathname);
  assert.equal(paths.length, 15);
  const titles = new Set();
  for (const path of paths) {
    const response = await page.goto(url + path);
    assert.equal(response.status(), 200);
    await page.locator('h1').waitFor();
    assert.equal(await page.locator('h1').count(), 1);
    assert.ok(await page.locator('meta[name="description"]').getAttribute('content'));
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), url + path);
    titles.add(await page.title());
    const links = await page
      .locator('a[href]')
      .evaluateAll((nodes) => nodes.filter((a) => a.origin === location.origin).map((a) => a.pathname));
    for (const link of links) assert.ok(paths.includes(link), `${link} from ${path}`);
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 1) errors.push([path, width, `overflow: ${overflow}px`]);
    }
    await audit(page, path);
  }
  assert.equal(paths.length, titles.size);
  const missing = await page.goto(`${url}/page-does-not-exist`);
  assert.equal(missing.status(), 404);
  await page.getByText('Page not found').waitFor();
  console.log('Checked sitemap, metadata, navigation targets, layouts and 404');
}

async function navigation(page) {
  await page.goto(url);
  const main = page.getByRole('main');
  const toggle = page.getByRole('button', { name: 'Show service links' });
  await toggle.click();
  await page.getByRole('navigation', { name: 'Main' }).getByText('Non-Fault Replacement').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await page.getByLabel('Next slide').click();
  await page.getByRole('heading', { name: /After an Accident/ }).waitFor();
  await page.getByLabel('Next slide').click();
  await page.getByRole('heading', { name: /Your Taxi/ }).waitFor();
  await page.getByLabel('Previous slide').click();
  await page.getByLabel('Previous slide').click();
  await main.getByText('Explore Services').click();
  await page.waitForURL('**/#services');
  await page.waitForFunction(() => window.scrollY > 400);
  await main.locator('.service-tile').nth(2).click();
  await page.waitForURL('**/taxi-private-hire');
  const trigger = main.getByRole('button', { name: 'Request a Taxi' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('input[value="taxi"]').isChecked(), true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.textContent.trim() === 'Request a Taxi');
  await page.getByRole('navigation', { name: 'Main' }).getByText('FAQs').click();
  await page.getByRole('searchbox').fill('insurance');
  const question = page.locator('.question button').first();
  await question.focus();
  await page.keyboard.press('Enter');
  assert.equal(await question.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Space');
  assert.equal(await question.getAttribute('aria-expanded'), 'false');
  await page.getByRole('searchbox').fill('no result xxxyyy');
  await page.getByText('No matching questions').waitFor();
  await page.getByRole('button', { name: 'Clear search' }).click();
  assert.ok((await page.locator('.question').count()) > 10);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.getByLabel('Back to top').click();
  await page.waitForFunction(() => window.scrollY === 0);
  console.log('Checked navigation, carousel, presets, FAQ search, keyboard accordion, back to top');
}

async function submissions(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.getByLabel('Open navigation').click();
  await page.getByRole('navigation', { name: 'Main' }).getByText('Contact Us').click();
  const form = page.locator('.message-form');
  await form.getByLabel('Full name').fill('Test Driver');
  await form.getByLabel('Email address').fill('driver@example.test');
  await form.getByLabel('Your message').fill('A test of the message form.');
  await form.getByRole('checkbox').check();
  await form.getByRole('button', { name: 'Send Message' }).click();
  await page.getByText('Message received').waitFor();
  await page.getByRole('button', { name: 'Send Another Message' }).click();
  assert.equal(await form.getByLabel('Full name').inputValue(), '');

  const modal = page.getByRole('dialog');
  const button = (name) => modal.getByRole('button', { name, exact: true });
  const header = page.getByRole('banner');
  await header.getByText('Request a Call').click();
  await modal.getByLabel('Full name').fill('Test Callback');
  await modal.getByLabel('Telephone number').fill('abc');
  await button('Request a Call').click();
  await modal.getByText(/Enter a valid phone/).waitFor();
  await modal.getByLabel('Telephone number').fill('00000000000');
  await modal.getByRole('checkbox').check();
  await page.route('**/api/enquiries', (route) => route.fulfill({ status: 503, json: { received: false } }), {
    times: 1,
  });
  await button('Request a Call').click();
  await button('Try Again').waitFor();
  assert.equal(await modal.getByLabel('Full name').inputValue(), 'Test Callback');
  await button('Try Again').click();
  await modal.getByText('Call request received').waitFor();
  await button('Done').click();

  await header.getByRole('link', { name: 'Xpert Autorentals home' }).click();
  await page.locator('.hero-buttons button').click();
  const next = () => button('Continue').click();
  await modal.getByText('Private-hire replacement vehicle').click();
  await audit(page, 'enquiry type');
  await next();
  await next();
  await modal.getByText('Please select yes or no.').waitFor();
  await modal.getByText('Yes', { exact: true }).click();
  await modal.getByText('Unsure', { exact: true }).click();
  await modal.locator('input[type=date]').fill('2099-08-31');
  await next();
  await modal.getByText(/not in the future/).waitFor();
  await modal.locator('input[type=date]').fill('2024-08-31');
  await audit(page, 'accident');
  await next();
  await next();
  await modal.getByText('Select your current vehicle type.').waitFor();
  await modal.getByLabel('Current vehicle type').selectOption('Private-hire vehicle');
  await modal.getByLabel('Replacement vehicle requirements').fill('Automatic, 4 seats');
  await modal.getByLabel('Additional notes').fill('Automated check');
  await audit(page, 'vehicle');
  await button('Back').click();
  assert.equal(await modal.locator('input[type=date]').inputValue(), '2024-08-31');
  await next();
  assert.equal(await modal.getByLabel('Replacement vehicle requirements').inputValue(), 'Automatic, 4 seats');
  await next();
  await modal.getByText('Email', { exact: true }).click();
  await modal.getByLabel('Full name').fill('Test Request');
  await modal.getByLabel('Email address').fill('driver@example.test');
  await button('Send Enquiry').click();
  await modal.getByText('Please confirm we can contact you about your enquiry.').waitFor();
  await modal.getByRole('checkbox').check();
  await audit(page, 'contact details');
  await button('Send Enquiry').click();
  await modal.getByText('Enquiry received').waitFor();
  const ref = await modal.locator('strong').textContent();
  const record = JSON.parse(await readFile(join(folder, `${ref}.json`), 'utf8'));
  assert.equal(record.needs, 'Automatic, 4 seats');
  assert.equal(record.date, '2024-08-31');
  assert.equal(record.type, 'private-hire');
  assert.equal(record.preferred, 'Email');
  assert.equal((await readdir(folder)).length, 3);
  await button('Done').click();
  console.log(
    'Checked mobile menu, callback, message, 4-step enquiry, invalid input, back, retry and three actual inbox receipts',
  );
}

try {
  await once(server.stdout, 'data');
  browser = await engines[engine].launch();
  console.log(engine, browser.version());
  const context = await browser.newContext({ locale: 'en-GB', reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', (error) => errors.push(error.message));
  await visitPages(page);
  await navigation(page);
  await submissions(page);
  assert.deepEqual(errors, []);
  console.log(`Passed. ${scans} axe scans.`);
} finally {
  await browser?.close();
  server.kill();
  await rm(folder, { recursive: true, force: true });
}
