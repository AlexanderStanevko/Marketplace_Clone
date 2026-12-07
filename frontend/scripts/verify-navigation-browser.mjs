import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch();
const catalogUrl = '/products?q=Neon&pageSize=2';

async function assertActive(navigation, label) {
  const current = navigation.locator('a[aria-current="page"]');
  if (label) {
    await current.and(navigation.getByRole('link', { name: label, exact: true })).waitFor();
    assert.equal(await current.count(), 1);
  } else {
    await current.first().waitFor({ state: 'detached' });
  }

  const states = await navigation.getByRole('link').evaluateAll((links) =>
    links.map((link) => ({
      current: link.getAttribute('aria-current') === 'page',
      highlighted: getComputedStyle(link).borderBlockEndColor !== 'rgba(0, 0, 0, 0)',
    })),
  );
  assert.deepEqual(
    states,
    ['Marketplace', 'Catalog'].map((name) => ({
      current: name === label,
      highlighted: name === label,
    })),
  );
}

async function verifyNavigation(page, mobile) {
  const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
  const marketplace = navigation.getByRole('link', { name: 'Marketplace' });
  await page.goto(origin + catalogUrl);
  await assertActive(navigation, 'Catalog');
  const sort = page.getByLabel('Sort by');
  await sort.selectOption('price-asc');
  await page.waitForURL((url) => url.searchParams.get('sort') === 'price-asc');
  if (mobile) {
    await page.getByRole('button', { name: 'Filters', exact: true }).tap();
    const dialog = page.getByRole('dialog', { name: 'Filters' });
    await dialog.getByRole('checkbox', { name: 'Steam' }).tap();
    await dialog.getByRole('checkbox', { name: 'Steam', checked: true }).waitFor();
    await dialog.getByRole('button', { name: 'Close filters' }).tap();
  } else {
    await page
      .getByRole('complementary', { name: 'Filters' })
      .getByRole('checkbox', { name: 'Steam' })
      .click();
  }
  await page.waitForURL((url) => url.searchParams.get('platform') === 'steam');
  await page.getByRole('button', { name: 'Next page' }).click();
  await page.waitForURL((url) => url.searchParams.get('page') === '2');
  const filteredUrl = page.url();

  await (mobile ? marketplace.tap() : marketplace.click());
  await assertActive(navigation, 'Marketplace');
  await page.goBack();
  await page.waitForURL(filteredUrl);
  // Keep the pointer over the now-inactive link, as after clicking it and pressing Back.
  if (!mobile) {
    await marketplace.hover();
  }
  await assertActive(navigation, 'Catalog');
  assert.equal(await sort.inputValue(), 'price-asc');
  assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams), {
    q: 'Neon',
    platform: 'steam',
    sort: 'price-asc',
    page: '2',
    pageSize: '2',
  });
  await page.goForward();
  await assertActive(navigation, 'Marketplace');
  await page.goto(filteredUrl);
  await assertActive(navigation, 'Catalog');
  await page.reload();
  await assertActive(navigation, 'Catalog');
  await page.goto(origin + '/products/neon-harbor-steam-global');
  await assertActive(navigation, null);
}

try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await verifyNavigation(desktop, false);
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 900 },
    isMobile: true,
    hasTouch: true,
  });
  await verifyNavigation(mobile, true);
  console.log('Navigation highlight, aria-current and catalog history passed at 1440px and 390px.');
} finally {
  await browser.close();
}
