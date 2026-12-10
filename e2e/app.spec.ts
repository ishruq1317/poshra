import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Fail the test on any console error or uncaught exception. */
function watchConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(msg.text());
  });
  page.on('pageerror', (err) => problems.push(err.message));
  return problems;
}

/** The demo shop is seeded on first visit; wait until the dashboard has real content. */
/** Paths are relative ('./orders') so the same tests run against a site hosted under a sub-path. */
async function openShop(page: Page, path = './') {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

test('a pasted chat message becomes a saved order', async ({ page }) => {
  const problems = watchConsole(page);
  await openShop(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nokshi by Sumaiya');

  await page.getByRole('button', { name: 'English message' }).click();
  await expect(page).toHaveURL(/\/orders\/new$/);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Tahmina Haque');
  await expect(page.getByLabel('Mobile number')).toHaveValue('01711000201');
  await expect(page.getByLabel('District')).toHaveValue('Dhaka');
  await expect(page.getByLabel('Product for item 1')).toHaveValue('p-jamdani');
  await expect(page.getByLabel('Quantity of item 2')).toHaveValue('2');

  await page.getByRole('button', { name: 'Save order' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Order #\d+$/);
  // 4,500 + 2 x 450 + 70 delivery inside Dhaka
  await expect(page.getByLabel('Order slip')).toContainText('৳5,470');

  await page.goto('./orders');
  await expect(page.getByRole('link', { name: /Tahmina Haque/ })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a known refuser triggers the return-risk warning before the order is saved', async ({ page }) => {
  await openShop(page);
  await page.getByRole('button', { name: 'Banglish, risky buyer' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Imran Khan');
  await expect(page.getByText('This number has refused parcels before.')).toBeVisible();
});

test('the form refuses to save an order with no phone, and says why', async ({ page }) => {
  await openShop(page, './orders/new');
  await page.getByRole('button', { name: 'Save order' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Enter a valid mobile number');
  await expect(alert).toBeFocused();
  await expect(page.getByLabel('Mobile number')).toHaveAttribute('aria-invalid', 'true');
});

test('confirming an order takes its items off the shelf', async ({ page }) => {
  await openShop(page);
  await page.getByRole('button', { name: 'English message' }).click();
  await page.getByRole('button', { name: 'Save order' }).click();
  await page.getByRole('button', { name: 'Confirm order' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'is now Confirmed' })).toBeVisible();

  await page.goto('./products');
  // The demo shop starts with 30 Silver Jhumka; the order took 2.
  await expect(page.getByLabel('Silver Jhumka: 28 in stock')).toBeVisible();
});

test('payment check blocks a reused transaction ID and a payment sent to the wrong number', async ({ page }) => {
  await openShop(page, './payments');
  await page.getByRole('button', { name: 'Reused transaction ID' }).click();
  await expect(page.getByText('Do not ship on this')).toBeVisible();
  await expect(page.getByText(/already recorded on order #\d+/)).toBeVisible();

  await page.getByRole('button', { name: 'Sent to a wrong number' }).click();
  await expect(page.getByText(/which is not your shop number/)).toBeVisible();

  await page.getByRole('button', { name: 'Money received' }).click();
  await expect(page.getByText('Looks right')).toBeVisible();
  await page.getByRole('button', { name: /^Record on order #/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'recorded on order' })).toBeVisible();
});

test('the whole interface switches to Bangla', async ({ page }) => {
  await openShop(page, './settings');
  await page.getByRole('group', { name: 'Language' }).getByText('বাংলা').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('সেটিংস');
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'আজ আপনার যা করা দরকার' })).toBeVisible();
});

test('keyboard users can skip straight to the content', async ({ page }) => {
  await openShop(page);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('starting your own shop clears the demo', async ({ page }) => {
  await openShop(page, './settings');
  await page.getByRole('button', { name: 'Start my own shop' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Start my own shop' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Your empty shop is ready' })).toBeVisible();
  await page.goto('./orders');
  await expect(page.getByText('No orders yet')).toBeVisible();
});

test('works offline after the first visit', async ({ page, context }) => {
  await openShop(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nokshi by Sumaiya');
  await expect(page.getByText('You are offline.')).toBeVisible();
  // A screen that was never opened online still loads, from the precache.
  await page.getByRole('link', { name: /Home|Orders/ }).filter({ hasText: 'Orders' }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Orders');
  // Home must stay inside the service worker's scope ('/poshra/' on GitHub Pages, never '/poshra').
  await page.getByRole('link', { name: 'Home', exact: true }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nokshi by Sumaiya');
});

test('the delivery map finds the pasted place, and weight and a shared place name change the charge', async ({ page }) => {
  const problems = watchConsole(page);
  await openShop(page);
  await page.getByRole('button', { name: 'Try the farm-produce shop' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Load the demo shop' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bagan Bazar by Shefali');

  // ১০ কেজি হিমসাগর to Sylhet: outside Dhaka ৳130 + 9 extra kg × ৳20.
  await page.getByRole('button', { name: 'Bangla message' }).click();
  await expect(page.getByLabel('Weight in kg of item 1')).toHaveValue('10');
  const map = page.getByTestId('delivery-map');
  await expect(map).toContainText('Zindabazar, Sylhet · Outside Dhaka · ৳310');
  await expect(page.getByText(/Pre-booking: Himsagar Mango/)).toBeVisible();

  // Kaliganj is in four districts: the seller picks one on the map and the zone follows.
  await page.getByLabel('Paste the message your customer sent on Messenger or WhatsApp').fill('2 kg patali gur. Nadia Islam, College Road, Kaliganj Bazar. 01711000777');
  await expect(map).toContainText('This place name is in 4 districts');
  await map.getByRole('button', { name: 'Kaliganj, Gazipur' }).click();
  await expect(page.getByLabel('District')).toHaveValue('Gazipur');
  await expect(map).toContainText('Kaliganj, Gazipur · Dhaka suburbs · ৳120');
  expect(problems).toEqual([]);
});

test('receiving stock from a supplier updates the stock and what is owed', async ({ page }) => {
  await openShop(page, './suppliers');
  await page.getByRole('button', { name: 'Receive stock from Shahana (block-print studio)' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Product').selectOption('p-kurti');
  await dialog.getByLabel('How many arrived').fill('10');
  await expect(dialog).toContainText('Stock 22 → 32');
  await dialog.getByRole('button', { name: 'Add to stock' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Received 10 of Block-Print Kurti' })).toBeVisible();
  // ৳4,650 owed before, plus 10 × ৳550 received on credit.
  await expect(page.getByRole('listitem').filter({ hasText: 'Shahana (block-print studio)' })).toContainText('৳10,150');
  await page.goto('./products');
  await expect(page.getByLabel('Block-Print Kurti: 32 in stock')).toBeVisible();
});

test('a courier payout sheet is checked line by line, and short payments are flagged', async ({ page }) => {
  await openShop(page, './money');
  await page.getByRole('button', { name: 'Try a sample sheet' }).click();
  const report = page.getByTestId('payout-report');
  await expect(report).toContainText('1 short-paid');
  await expect(report).toContainText('Short by ৳50');
  await expect(report).toContainText('Not one of your invoices');
  await report.getByRole('button', { name: /^Record \d+ payouts as received$/ }).click();
  await expect(page.getByRole('status').filter({ hasText: /Recorded \d+ payouts/ })).toBeVisible();
});

test.describe('opening animation', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('plays once, then gets out of the way', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByTestId('intro')).toBeVisible();
    await expect(page.getByTestId('intro')).toBeHidden({ timeout: 5000 });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nokshi by Sumaiya');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByTestId('intro')).toHaveCount(0);
  });
});

const ROUTES = ['/', '/orders', '/orders/new', '/orders/demo-1', '/orders/demo-1/invoice', '/orders/demo-1/edit', '/customers', '/products', '/suppliers', '/money', '/payments', '/settings', '/about'];

for (const lang of ['en', 'bn'] as const) {
  test(`no WCAG 2.1 A/AA violations and no console errors on any screen (${lang})`, async ({ page }) => {
    const problems = watchConsole(page);
    await openShop(page, './settings');
    if (lang === 'bn') {
      await page.getByRole('group', { name: 'Language' }).getByText('বাংলা').click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    }
    const found: string[] = [];
    for (const route of ROUTES) {
      await page.goto(`.${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      found.push(...violations.map((v) => `${route} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`));
    }
    expect(found, 'accessibility violations').toEqual([]);
    expect(problems).toEqual([]);
  });
}
