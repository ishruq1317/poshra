// Renders the app icons from the brand mark with the Playwright browser that the e2e tests already use.
// Run once with `npm run icons`; the PNGs are committed so a normal build needs no browser.
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

/** The stitched-diamond mark. `bleed` = square background to the edge (maskable / iOS), else a rounded tile. */
const mark = (bleed) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
  <rect width="64" height="64" rx="${bleed ? 0 : 14}" fill="#0e5a48"/>
  <g transform="${bleed ? 'translate(32 32) scale(0.72) translate(-32 -32)' : ''}">
    <path d="M32 12 52 32 32 52 12 32Z" fill="none" stroke="#efb021" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="7 5" stroke-linecap="round"/>
    <path d="M32 23 41 32 32 41 23 32Z" fill="#f8f2e4"/>
    <circle cx="32" cy="32" r="3.2" fill="#a83318"/>
  </g>
</svg>`;

const ICONS = [
  { file: 'icon-192.png', size: 192, bleed: false },
  { file: 'icon-512.png', size: 512, bleed: false },
  { file: 'icon-maskable-512.png', size: 512, bleed: true },
  { file: 'apple-touch-icon.png', size: 180, bleed: true },
];

await mkdir('public', { recursive: true });
const browser = await chromium.launch();
for (const { file, size, bleed } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0;background:transparent">${mark(bleed)}</body>`);
  await page.screenshot({ path: `public/${file}`, omitBackground: true });
  await page.close();
  console.log(`public/${file}`);
}
await browser.close();
