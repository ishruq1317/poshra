// Captures the README / submission screenshots from a running build.
// Usage: npm run build && npm run preview -- --port 4183   (in one terminal)
//        node scripts/screenshots.mjs [baseUrl] [outDir]    (in another)
import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = process.argv[2] ?? 'http://localhost:4183';
const out = process.argv[3] ?? 'docs/screenshots';
await mkdir(out, { recursive: true });

const browser = await chromium.launch();

async function shoot(name, contextOptions, steps, fullPage = true) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  await page.goto(base);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await steps(page);
  // Sticky navigation is drawn where the page is scrolled to, so go back to the top first.
  await page.evaluate('window.scrollTo(0, 0)');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage });
  await context.close();
  console.log(`${out}/${name}.png`);
}

const desktop = { viewport: { width: 1360, height: 850 } };
const phone = devices['Pixel 7'];
const go = (path) => async (page) => {
  await page.goto(base + path);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

await shoot('01-dashboard', desktop, async () => {});
await shoot('02-smart-paste', desktop, async (page) => {
  await page.getByRole('button', { name: 'Banglish, risky buyer' }).click();
  await page.getByLabel('Name', { exact: true }).waitFor();
});
await shoot('03-order', desktop, async (page) => {
  await page.getByRole('button', { name: 'English message' }).click();
  await page.getByRole('button', { name: 'Save order' }).click();
  await page.getByRole('heading', { level: 1, name: /Order #/ }).waitFor();
  await page.getByRole('status').filter({ hasText: 'saved' }).waitFor({ state: 'detached', timeout: 8000 });
});
await shoot('04-payment-check', desktop, async (page) => {
  await go('/payments')(page);
  await page.getByRole('button', { name: 'Sent to a wrong number' }).click();
});
await shoot('05-orders', desktop, go('/orders'), false);
await shoot('06-customers', desktop, go('/customers'), false);
await shoot('07-products', desktop, go('/products'));
await shoot('08-settings', desktop, go('/settings'));
await shoot('09-about', desktop, async (page) => {
  await go('/about')(page);
  await page.getByRole('button', { name: 'Run the test on this device' }).click();
  await page.getByRole('table').waitFor();
});
await shoot('10-mobile-bangla', phone, async (page) => {
  await page.getByRole('banner').getByRole('button', { name: 'বাংলা' }).click();
  await page.getByRole('heading', { name: 'আজ আপনার যা করা দরকার' }).waitFor();
}, false);
await shoot('11-mobile-order', phone, async (page) => {
  await page.getByRole('button', { name: 'Bangla message' }).click();
  await page.getByLabel('Name', { exact: true }).waitFor();
}, false);

await browser.close();
