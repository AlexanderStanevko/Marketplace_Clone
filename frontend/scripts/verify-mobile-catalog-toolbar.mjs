import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule, screenshotDirectory] = process.argv.slice(2);
assert.ok(origin && playwrightModule && screenshotDirectory);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const output = resolve(screenshotDirectory);
const browser = await chromium.launch();
await mkdir(output, { recursive: true });

const catalog = '/products';
const activeSearch =
  '?q=Neon&type=GAME&platform=console&platform=steam&region=europe&region=global&genre=adventure&minPrice=1000&maxPrice=2500&availability=in-stock&sort=price-desc&pageSize=2';
const filters = (page) => page.getByRole('button', { name: /^Filters(?:, \d+ active)?$/ });
const chips = (page) => page.getByRole('region', { name: 'Active filters' });
const heading = (page) => page.getByRole('heading', { level: 1 });
const sort = (page) => page.getByLabel('Sort by');

async function settled(page) {
  await page.locator('article').first().waitFor();
}

async function noOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function verifyMobile(page, width) {
  await page.goto(origin + catalog);
  assert.equal(await heading(page).innerText(), 'Catalog');
  assert.equal(
    await page.getByText('Explore games, gift cards, subscriptions, and software.').isVisible(),
    false,
  );
  assert.equal(await chips(page).count(), 0);
  await filters(page).waitFor();
  const [filterBox, sortBox] = await Promise.all([
    filters(page).boundingBox(),
    sort(page).boundingBox(),
  ]);
  assert.ok(filterBox && sortBox);
  assert.equal(filterBox.y, sortBox.y);
  assert.ok(Math.abs(filterBox.width - sortBox.width) <= 1);
  assert.equal(filterBox.height, sortBox.height);
  await noOverflow(page);

  await page.goto(origin + catalog + activeSearch);
  const panel = chips(page);
  const steam = panel.getByRole('button', { name: 'Remove Platform: Steam' });
  const price = panel.getByRole('button', { name: 'Remove Price (EUR): €10.00–€25.00' });
  await steam.waitFor();
  await settled(page);
  assert.equal(await panel.getByRole('button', { name: /^Remove / }).count(), 8);
  assert.equal(await filters(page).getAttribute('aria-label'), 'Filters, 8 active');
  await panel.getByRole('button', { name: 'Remove Genre: Adventure' }).waitFor();
  await panel.getByRole('button', { name: 'Remove Availability: In stock' }).waitFor();
  await noOverflow(page);
  await page
    .locator('article img')
    .first()
    .evaluate((image) => image.decode());
  await page.screenshot({ path: resolve(output, `${width}-mobile-catalog-filters.png`) });

  await page.getByRole('button', { name: 'Next page' }).click();
  await page.waitForURL((url) => url.searchParams.get('page') === '2');
  await steam.press('Enter');
  await page.waitForURL(
    (url) =>
      !url.searchParams.has('page') && !url.searchParams.getAll('platform').includes('steam'),
  );
  await page.getByRole('button', { name: 'Filters, 7 active' }).waitFor();
  assert.ok(await filters(page).evaluate((element) => element === document.activeElement));
  await page.goBack();
  await steam.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('page'), '2');
  await page.goForward();
  await steam.waitFor({ state: 'detached' });
  await price.click();
  await page.waitForURL(
    (url) => !url.searchParams.has('minPrice') && !url.searchParams.has('maxPrice'),
  );
  await page.getByRole('button', { name: 'Filters, 6 active' }).waitFor();

  await sort(page).focus();
  await page.keyboard.press('Home');
  await page.waitForURL((url) => !url.searchParams.has('sort'));
  await page.waitForFunction(() => document.querySelector('main select')?.value === 'relevance');
  await sort(page).selectOption('name-asc');
  await page.waitForURL((url) => url.searchParams.get('sort') === 'name-asc');
  await filters(page).click();
  const dialog = page.getByRole('dialog', { name: 'Filters' });
  await dialog.getByRole('checkbox', { name: 'Steam' }).click();
  await page.waitForURL((url) => url.searchParams.getAll('platform').includes('steam'));
  await dialog.getByRole('checkbox', { name: 'Steam', checked: true }).waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await panel.getByRole('button', { name: 'Clear all' }).click();
  await panel.waitFor({ state: 'detached' });
  assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams), {
    q: 'Neon',
    sort: 'name-asc',
    pageSize: '2',
  });
  assert.equal(await filters(page).getAttribute('aria-label'), null);
  await page.goBack();
  await steam.waitFor();
  await noOverflow(page);
}

try {
  await Promise.all(
    [320, 390, 430].map(async (width) => {
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        isMobile: true,
        hasTouch: true,
      });
      try {
        await verifyMobile(page, width);
      } finally {
        await page.close();
      }
    }),
  );
  console.log(
    'Mobile catalog toolbar, active chips, native sorting and history passed at 320, 390 and 430px.',
  );
} finally {
  await browser.close();
}
