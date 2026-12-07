// Renders the PNG app icons from public/favicon.svg with the Playwright browser that the e2e tests already use.
// Run with `npm run icons` after changing the mark; the PNGs are committed so a normal build needs no browser.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const svg = await readFile('public/favicon.svg', 'utf8');
const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

// `bleed` = colour to the very edge with the mark inside the safe zone, because Android and iOS cut their own shape.
// The mark's own tile is the same colour as the page, so its rounded corners disappear.
const page = (bleed) => `
<body style="margin:0;height:100vh;display:grid;place-items:center;background:${bleed ? '#093d31' : 'transparent'}">
  <img src="${src}" style="width:${bleed ? 80 : 100}%" alt="">
</body>`;

const ICONS = [
  { file: 'icon-192.png', size: 192, bleed: false },
  { file: 'icon-512.png', size: 512, bleed: false },
  { file: 'icon-maskable-512.png', size: 512, bleed: true },
  { file: 'apple-touch-icon.png', size: 180, bleed: true },
];

const browser = await chromium.launch();
for (const { file, size, bleed } of ICONS) {
  const tab = await browser.newPage({ viewport: { width: size, height: size } });
  await tab.setContent(page(bleed));
  await tab.locator('img').evaluate((img) => img.decode());
  await tab.screenshot({ path: `public/${file}`, omitBackground: true });
  await tab.close();
  console.log(`public/${file}`);
}
await browser.close();
