import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule, screenshotDirectory] = process.argv.slice(2);
assert.ok(
  origin && playwrightModule && screenshotDirectory,
  'Supply Vite, Playwright and a screenshot directory',
);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const output = resolve(screenshotDirectory);
await mkdir(output, { recursive: true });

const catalogApi = '/api/v1/products';
const sessionPath = '/api/v1/auth/me';
const fixtureNames = [
  'Harbor Lights',
  'Harbor Lights Beyond the Breakwater — Collector’s Edition With Original Soundtrack and Field Guide',
  'Harbor and Highlands',
  'Harbor Signal Deluxe',
  'Harbor Skies',
  'Harbor After Dark',
  'Harbor Transit',
  'Harbor Winter Edition',
];
const items = fixtureNames.map((name, index) => ({
  id: `00000005-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  catalogItemId: '00000004-0000-4000-8000-000000000001',
  catalogItemSlug: 'harbor-lights',
  slug: `harbor-lights-${index + 1}`,
  name,
  type: 'GAME',
  imagePath: '/images/neon-harbor.webp',
  imageAlt: null,
  platform: { code: 'steam', name: 'Steam' },
  region: { code: 'global', name: 'Global' },
  available: true,
  price: { amountMinor: 1299, currency: 'EUR' },
  lowestPricedOfferId: `00000008-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  referencePrice: null,
  discountPercent: null,
}));

async function mockCatalog(page) {
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === sessionPath) {
      await route.fulfill({ status: 401, json: { error: { code: 'AUTHENTICATION_REQUIRED' } } });
    } else if (url.pathname === catalogApi + '/filters') {
      await route.fulfill({
        json: {
          types: ['GAME', 'DLC', 'GIFT_CARD', 'SUBSCRIPTION', 'SOFTWARE'],
          platforms: items.slice(0, 1).map((item) => item.platform),
          regions: items.slice(0, 1).map((item) => item.region),
          genres: [{ code: 'adventure', name: 'Adventure' }],
        },
      });
    } else if (url.pathname === '/api/v1/search/suggestions') {
      await route.fulfill({ json: { items } });
    } else {
      assert.equal(url.pathname, catalogApi);
      const current = Number(url.searchParams.get('page') ?? 1);
      const pageSize = Number(url.searchParams.get('pageSize') ?? 12);
      const paged = pageSize === 1;
      const matches = url.searchParams.get('q') !== 'paper moons' && current <= (paged ? 2 : 1);
      await route.fulfill({
        json: {
          items: matches ? items.slice(current - 1, current) : [],
          page: current,
          pageSize,
          hasNext: matches && paged && current === 1,
        },
      });
    }
  });
}

async function verifyEmpty(page, width) {
  await page.goto(origin + '/products?q=paper+moons');
  const empty = page.getByRole('region', { name: 'No matching products' });
  await empty.waitFor();
  const browse = empty.getByRole('link', { name: 'Browse all products' });
  assert.equal(await browse.evaluate((link) => getComputedStyle(link).textDecorationLine), 'none');
  assert.equal(await page.getByRole('navigation', { name: 'Catalog pagination' }).count(), 0);
  assert.equal(await page.getByText('Page 1', { exact: true }).count(), 0);
  const [region, heading] = await Promise.all([
    empty.boundingBox(),
    empty.getByRole('heading').boundingBox(),
  ]);
  assert.ok(
    region && heading && Math.abs(region.x + region.width / 2 - heading.x - heading.width / 2) <= 1,
  );
  if (width === 1440) {
    await page.screenshot({ path: resolve(output, '1440-empty-catalog.png') });
  }

  await page.goto(origin + '/products?q=harbor&platform=steam&sort=price-desc&page=9&pageSize=8');
  const recovery = page.getByRole('link', { name: 'Back to first page' });
  await recovery.waitFor();
  assert.equal(await page.getByRole('navigation', { name: 'Catalog pagination' }).count(), 0);
  assert.equal(await page.getByText('Page 9', { exact: true }).count(), 0);
  await recovery.press('Enter');
  await page.getByRole('heading', { name: 'Harbor Lights', exact: true }).waitFor();
  assert.equal(new URL(page.url()).search, '?q=harbor&platform=steam&sort=price-desc&pageSize=8');
  assert.equal(await page.getByRole('navigation', { name: 'Catalog pagination' }).count(), 0);
}

async function verifyPagination(page) {
  const criteria = '?q=harbor&platform=steam&sort=price-desc&pageSize=1';
  await page.goto(origin + '/products' + criteria);
  const pagination = page.getByRole('navigation', { name: 'Catalog pagination' });
  const previous = pagination.getByRole('button', { name: 'Previous page' });
  const next = pagination.getByRole('button', { name: 'Next page' });
  await next.waitFor();
  assert.equal(await previous.isDisabled(), true);
  assert.equal(await next.isEnabled(), true);
  assert.equal(await previous.textContent(), '');
  assert.equal(await next.textContent(), '');
  assert.equal(await pagination.getByLabel('Page 1').textContent(), '1');

  const placement = await pagination.evaluate((nav) => {
    const pane = nav.parentElement;
    const grid = pane.parentElement;
    const bounds = nav.getBoundingClientRect();
    const paneBounds = pane.getBoundingClientRect();
    const gridBounds = grid.getBoundingClientRect();
    const main = grid.closest('main');
    const contentBottom =
      main.getBoundingClientRect().bottom -
      Number.parseFloat(getComputedStyle(main).paddingBlockEnd);
    const controls = [...nav.children].map((control) => control.getBoundingClientRect());
    const controlCenter = (controls[0].left + controls.at(-1).right) / 2;
    return {
      bottom: bounds.bottom - gridBounds.bottom,
      fill: gridBounds.bottom - contentBottom,
      center: controlCenter - (paneBounds.left + paneBounds.width / 2),
    };
  });
  assert.ok(
    Math.abs(placement.bottom) <= 1 &&
      Math.abs(placement.fill) <= 1 &&
      Math.abs(placement.center) <= 1,
    JSON.stringify(placement),
  );

  await next.press('Enter');
  await pagination.getByLabel('Page 2').waitFor();
  assert.equal(await next.isDisabled(), true);
  assert.equal(await previous.isEnabled(), true);
  assert.equal(
    new URL(page.url()).search,
    '?q=harbor&platform=steam&sort=price-desc&page=2&pageSize=1',
  );
  await previous.click();
  await pagination.getByLabel('Page 1').waitFor();
  assert.equal(new URL(page.url()).search, criteria);
}

async function verifyPrice(page, width) {
  await page.goto(origin + '/products?minPrice=499&maxPrice=2499');
  const panel =
    width < 1024
      ? page.getByRole('dialog', { name: 'Filters' })
      : page.getByRole('complementary', { name: 'Filters' });
  if (width < 1024) {
    await page.getByRole('button', { name: /^Filters(?:, \d+ active)?$/ }).click();
  }
  const prices = panel.getByRole('group', { name: 'Price (EUR)' });
  await prices.waitFor();
  const min = prices.getByRole('textbox', { name: 'Minimum price' });
  const max = prices.getByRole('textbox', { name: 'Maximum price' });
  const [a, b] = await Promise.all([min.boundingBox(), max.boundingBox()]);
  assert.ok(a && b && a.x + a.width < b.x && Math.abs(a.y - b.y) <= 1);
  assert.equal(await prices.getByText('Min', { exact: true }).count(), 1);
  assert.equal(await prices.getByText('Max', { exact: true }).count(), 1);
  if (width === 390) {
    await page.screenshot({ path: resolve(output, '390-price-filter.png') });
  }
  await min.fill('6.07');
  await min.press('Enter');
  await page.waitForURL((url) => url.searchParams.get('minPrice') === '607');
  assert.equal(new URL(page.url()).searchParams.get('maxPrice'), '2499');
}

async function verifySuggestions(page, width) {
  await page.goto(origin + '/products');
  const input = page.getByRole('combobox', { name: 'Search', exact: true });
  await input.fill('Harbor');
  const list = page.getByRole('listbox', { name: 'Suggested products' });
  const options = list.getByRole('option');
  const clear = page.getByRole('button', { name: 'Clear search' });
  const viewAll = page.getByRole('button', { name: 'View all results' });
  const panel = list.locator('..');
  await options.last().waitFor();
  assert.equal(await options.count(), items.length);
  const [field, clearBox, popup, scroller, footer] = await Promise.all([
    input.boundingBox(),
    clear.boundingBox(),
    panel.boundingBox(),
    list.boundingBox(),
    viewAll.boundingBox(),
  ]);
  assert.ok(field && clearBox && popup && scroller && footer);
  assert.ok(Math.abs(field.x - popup.x) <= 1 && Math.abs(field.width - popup.width) <= 1);
  assert.ok(Math.abs(field.y + field.height / 2 - clearBox.y - clearBox.height / 2) <= 1);
  assert.equal((await clear.textContent())?.trim(), '');
  assert.ok(
    footer.y >= scroller.y + scroller.height && Math.abs(footer.width - scroller.width) <= 1,
  );
  assert.equal(await list.evaluate((element) => getComputedStyle(element).scrollbarWidth), 'none');
  assert.equal(await list.evaluate((element) => element.scrollWidth === element.clientWidth), true);

  if (width === 768) {
    await page.screenshot({ path: resolve(output, '768-search-suggestions.png') });
  }

  if (width === 390) {
    const cdp = await page.context().newCDPSession(page);
    const x = Math.round(scroller.x + scroller.width / 2);
    const y = Math.round(scroller.y + scroller.height * 0.75);
    const swipe = (type, distance) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: y - distance }],
      });
    await swipe('touchStart', 0);
    await swipe('touchMove', 20);
    await swipe('touchMove', 95);
    await swipe('touchMove', 170);
    await swipe('touchEnd', 170);
  } else {
    await page.mouse.move(scroller.x + scroller.width / 2, scroller.y + scroller.height / 2);
    await page.mouse.wheel(0, 200);
  }
  await page.waitForFunction(
    () => (document.querySelector('[role="listbox"]')?.scrollTop ?? 0) > 0,
    undefined,
    { timeout: 5000 },
  );
  const pageScroll = await page.evaluate(() => window.scrollY);
  await input.press('ArrowDown');
  assert.equal(await list.evaluate((element) => element.scrollTop), 0);
  await input.press('ArrowUp');
  const active = list.getByRole('option', { selected: true });
  assert.match(await active.textContent(), /Winter Edition/);
  const last = await active.boundingBox();
  assert.ok(
    last && last.y >= scroller.y - 1 && last.y + last.height <= scroller.y + scroller.height + 1,
  );
  assert.equal(await page.evaluate(() => window.scrollY), pageScroll);
  assert.equal(await viewAll.isVisible(), true);
  await clear.press('Enter');
  assert.equal(await input.inputValue(), '');
  assert.equal(await input.getAttribute('aria-expanded'), 'false');
  assert.equal(await input.evaluate((element) => element === document.activeElement), true);
}

const browser = await chromium.launch();
async function visit(width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    hasTouch: width === 390,
    isMobile: width === 390,
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const guestSession =
      message.location().url === origin + sessionPath && /status of 401\b/u.test(message.text());
    if (message.type() === 'error' && !guestSession) {
      errors.push(message.text());
    }
  });
  try {
    await mockCatalog(page);
    await verifyEmpty(page, width);
    await verifyPagination(page);
    await verifyPrice(page, width);
    await verifySuggestions(page, width);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    );
    assert.deepEqual(errors, []);
  } catch (error) {
    throw new Error(`Catalog polish failed at ${width}px`, { cause: error });
  } finally {
    await page.close();
  }
}

try {
  await visit(390);
  await visit(768);
  await visit(1440);
  await visit(1920);
  console.log('Catalog polish passed at 390, 768, 1440 and 1920px. Three screenshots captured.');
} finally {
  await browser.close();
}
