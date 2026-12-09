import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule, 'Supply the local Vite origin and Playwright module');
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const products = '/api/v1/products';
const filterOptions = products + '/filters';
const sessionPath = '/api/v1/auth/me';
const start = '/products?q=harbor&sort=price-desc&pageSize=8';
const priceDelay = 550;
const browser = await chromium.launch();
const firstUrl = (request) =>
  new URL(request.url()).searchParams.getAll('platform').join(',') === 'platform-1';
const references = (kind, size) =>
  Array.from({ length: size }, (_, index) => ({
    code: `${kind.toLowerCase()}-${index + 1}`,
    name: `${kind} ${index + 1}`,
  }));

async function fixture(page, regionCount = 7) {
  const reads = [];
  const held = Promise.withResolvers();
  await page.route('**/api/v1/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/v1/exchange-rates') {
      await route.fulfill({
        json: { baseCurrency: 'EUR', publicationDate: null, rates: { EUR: 1 } },
      });
      return;
    }
    if (url.pathname === sessionPath) {
      await route.fulfill({ status: 401, json: { error: { code: 'AUTHENTICATION_REQUIRED' } } });
      return;
    }
    if (url.pathname === filterOptions) {
      await route.fulfill({
        json: {
          types: ['GAME', 'DLC', 'GIFT_CARD', 'SUBSCRIPTION', 'SOFTWARE'],
          platforms: references('Platform', 9),
          regions: references('Region', regionCount),
          genres: references('Genre', 60),
        },
      });
      return;
    }

    assert.equal(url.pathname, products);
    reads.push(url.searchParams);
    if (regionCount === 7 && url.searchParams.getAll('platform').join(',') === 'platform-1') {
      await held.promise;
    }
    await route
      .fulfill({
        json: {
          items: [],
          page: Number(url.searchParams.get('page') ?? 1),
          pageSize: Number(url.searchParams.get('pageSize') ?? 12),
          hasNext: false,
        },
      })
      .catch(() => undefined);
  });
  return { reads, release: held.resolve };
}

function responseFor(page, key, value) {
  return page.waitForResponse((response) => {
    const url = new URL(response.url());
    return (
      url.pathname === products && url.searchParams.getAll(key).join(',') === value && response.ok()
    );
  });
}

function filterGeometry(panel) {
  return Promise.all(
    [
      panel.getByRole('heading', { name: 'Filters' }),
      panel.getByLabel('Minimum price'),
      panel.getByRole('group', { name: 'Platform', exact: true }).getByRole('checkbox').first(),
    ].map((locator) =>
      locator.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        let top = y + scrollY;
        for (
          let parent = element.parentElement;
          parent && parent !== document.body;
          parent = parent.parentElement
        ) {
          top += parent.scrollTop;
        }
        return [x, top, width, height].map(Math.round);
      }),
    ),
  );
}

async function verifyChoices(page) {
  const { reads, release } = await fixture(page);
  await page.goto(origin + start + '&page=3');
  const side = page.getByRole('complementary', { name: 'Filters' });
  const platforms = side.getByRole('group', { name: 'Platform', exact: true });
  const regions = side.getByRole('group', { name: 'Region', exact: true });
  const genres = side.getByRole('group', { name: 'Genre', exact: true });
  const clear = side.getByRole('button', { name: 'Clear all' });
  await platforms.getByRole('button', { name: '1 more' }).waitFor();
  assert.equal(await clear.count(), 0);
  assert.equal(await platforms.getByRole('checkbox').count(), 8);
  assert.equal(await regions.getByRole('checkbox').count(), 7);
  assert.equal(await regions.getByRole('searchbox').count(), 0);
  assert.equal(await genres.getByRole('button', { name: '52 more' }).count(), 1);
  await platforms.getByRole('button', { name: '1 more' }).click();
  assert.equal(await platforms.getByRole('checkbox').count(), 9);
  const find = platforms.getByRole('searchbox');
  await find.fill('PLATFORM 9');
  assert.equal(await platforms.getByRole('checkbox').count(), 1);
  await find.clear();
  assert.equal(await platforms.getByRole('checkbox').count(), 9);
  assert.equal(reads.length, 1);

  const first = platforms.getByRole('checkbox', { name: 'Platform 1', exact: true });
  const before = await filterGeometry(side);
  await Promise.all([page.waitForRequest(firstUrl), first.press('Space')]);
  await clear.waitFor();
  assert.deepEqual(await filterGeometry(side), before);
  assert.equal(await first.evaluate((element) => element === document.activeElement), true);
  const second = platforms.getByRole('checkbox', { name: 'Platform 2', exact: true });
  const canceled = page.waitForEvent('requestfailed', firstUrl);
  const settled = responseFor(page, 'platform', 'platform-1,platform-2');
  await second.press('Space');
  try {
    const obsolete = await canceled;
    assert.match(obsolete.failure()?.errorText ?? '', /ERR_ABORTED/);
  } finally {
    release();
  }
  await settled;
  assert.deepEqual(await filterGeometry(side), before);
  assert.equal(await first.isChecked(), true);
  assert.equal(await second.isChecked(), true);
  assert.equal(await platforms.getByRole('button', { name: 'Show less' }).count(), 1);
  assert.equal(new URL(page.url()).searchParams.has('page'), false);

  await find.fill('Platform 9');
  await Promise.all([
    responseFor(page, 'platform', 'platform-1,platform-2,platform-9'),
    platforms.getByRole('checkbox', { name: 'Platform 9' }).click(),
  ]);
  assert.equal(await find.inputValue(), 'Platform 9');
  await find.clear();
  await platforms.getByRole('button', { name: 'Show less' }).click();
  assert.equal(await platforms.getByRole('checkbox', { name: 'Platform 9' }).isChecked(), true);
  assert.equal(await platforms.getByRole('checkbox').count(), 8);
  await page.goBack();
  assert.equal(new URL(page.url()).searchParams.getAll('platform').length, 2);
  await page.goForward();
  await platforms.getByRole('checkbox', { name: 'Platform 9' }).waitFor();
  assert.equal(await platforms.getByRole('checkbox', { name: 'Platform 9' }).isChecked(), true);
  await page.reload();
  assert.equal(await platforms.getByRole('checkbox', { name: 'Platform 9' }).isChecked(), true);
  await Promise.all([
    responseFor(page, 'region', 'region-1,region-2'),
    regions.getByRole('checkbox').evaluateAll(([firstRegion, secondRegion]) => {
      firstRegion?.click();
      secondRegion?.click();
    }),
  ]);
  assert.equal(new URL(page.url()).searchParams.getAll('platform').length, 3);
  const beforeRemove = await filterGeometry(side);
  await Promise.all([
    responseFor(page, 'platform', 'platform-2,platform-9'),
    platforms.getByRole('checkbox', { name: 'Platform 1', exact: true }).press('Space'),
  ]);
  assert.deepEqual(await filterGeometry(side), beforeRemove);
  await clear.focus();
  const beforeClear = await filterGeometry(side);
  await clear.press('Enter');
  await clear.waitFor({ state: 'hidden' });
  assert.deepEqual(await filterGeometry(side), beforeClear);
  assert.equal(new URL(page.url()).search, '?q=harbor&sort=price-desc&pageSize=8');
}

async function verifyPrice(page) {
  const { reads } = await fixture(page, 8);
  await page.goto(origin + start + '&page=3');
  const side = page.getByRole('complementary', { name: 'Filters' });
  const min = side.getByLabel('Minimum price');
  const max = side.getByLabel('Maximum price');
  const regions = side.getByRole('group', { name: 'Region', exact: true });
  await regions.getByRole('checkbox', { name: 'Region 8' }).waitFor();
  assert.equal(await regions.getByRole('searchbox').count(), 0);
  const [minimum, maximum] = await Promise.all([min.boundingBox(), max.boundingBox()]);
  assert.ok(minimum && maximum && minimum.x < maximum.x && minimum.y === maximum.y);
  const sort = page.getByLabel('Sort by');
  await sort.hover();
  assert.deepEqual(
    await sort.evaluate((select) => {
      const { alignItems, cursor } = getComputedStyle(select);
      return { alignItems, cursor };
    }),
    { alignItems: 'center', cursor: 'pointer' },
  );
  await sort.press('Space');
  assert.equal(await sort.evaluate((select) => select.matches(':open')), true);
  assert.equal(
    await sort.evaluate((select) => getComputedStyle(select, '::picker(select)').appearance),
    'base-select',
  );
  const option = sort.getByRole('option', { name: 'Price: high to low' });
  await option.hover();
  assert.equal(await option.evaluate((element) => getComputedStyle(element).cursor), 'pointer');
  await sort.press('Escape');

  const checkbox = regions.getByRole('checkbox', { name: 'Region 8' });
  await checkbox.hover();
  assert.deepEqual(
    await checkbox.evaluate((element) => [
      getComputedStyle(element).cursor,
      getComputedStyle(element.closest('label')).cursor,
    ]),
    ['pointer', 'pointer'],
  );
  const catalogLink = page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Catalog' });
  await catalogLink.hover();
  assert.equal(
    await catalogLink.evaluate((element) => getComputedStyle(element).cursor),
    'pointer',
  );

  await min.pressSequentially('15.');
  assert.equal(await min.inputValue(), '15.');
  assert.equal(await min.getAttribute('aria-invalid'), null);
  await page.waitForTimeout(priceDelay);
  assert.equal(reads.length, 1);
  const debounced = responseFor(page, 'minPrice', '1529');
  await min.pressSequentially('29');
  await page.waitForTimeout(150);
  assert.equal(reads.length, 1);
  await debounced;
  assert.equal(await min.inputValue(), '15.29');
  await min.press('x');
  await min.fill('3.00xcv');
  await max.fill('4000 EUR');
  assert.equal(await min.inputValue(), '15.29');
  assert.equal(await max.inputValue(), '');
  await max.fill('10000001');
  await min.fill('10000002');
  const validation = side.getByText(
    'Enter an amount from 0 to 10,000,000 EUR with up to two decimal places.',
  );
  await validation.waitFor();
  assert.equal(await validation.count(), 1);
  assert.equal(await min.getAttribute('aria-invalid'), 'true');
  assert.equal(await max.getAttribute('aria-invalid'), 'true');
  assert.equal(
    await min.getAttribute('aria-describedby'),
    await max.getAttribute('aria-describedby'),
  );
  const [minBox, maxBox, errorBox] = await Promise.all([
    min.boundingBox(),
    max.boundingBox(),
    validation.boundingBox(),
  ]);
  assert.ok(minBox && maxBox && errorBox);
  assert.equal(minBox.y, maxBox.y);
  assert.ok(
    errorBox.y >= minBox.y + minBox.height &&
      errorBox.width >= maxBox.x + maxBox.width - minBox.x - 1,
  );
  await min.fill('15.29');
  await max.fill('12,50');
  await max.press('Enter');
  await side.getByText('Maximum price must be at least the minimum price.').waitFor();
  await page.waitForTimeout(priceDelay);
  assert.equal(reads.length, 2);

  await max.fill('22,');
  await max.press('Enter');
  await page.waitForTimeout(priceDelay);
  assert.equal(await max.inputValue(), '22,');
  assert.equal(reads.length, 2);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(async () => navigator.clipboard.writeText('22,01'));
  const immediate = responseFor(page, 'maxPrice', '2201');
  await max.selectText();
  await max.press('ControlOrMeta+v');
  assert.equal(await max.inputValue(), '22,01');
  await max.press('Enter');
  await immediate;
  await max.blur();
  await page.waitForTimeout(priceDelay);
  assert.equal(reads.length, 3);

  const blurred = responseFor(page, 'minPrice', '1605');
  await min.fill('16.05');
  await min.blur();
  await blurred;
  const clear = side.getByRole('button', { name: 'Clear all' });
  await min.fill('19');
  await clear.click();
  await clear.waitFor({ state: 'hidden' });
  await page.waitForTimeout(priceDelay);
  assert.equal(await min.inputValue(), '');
  assert.equal(await max.inputValue(), '');
  assert.equal(new URL(page.url()).search, '?q=harbor&sort=price-desc&pageSize=8');
  assert.equal(
    reads.some((params) => params.get('minPrice') === '1900'),
    false,
  );

  await page.goBack();
  assert.equal(await min.inputValue(), '16.05');
  await min.fill('17');
  await page.goBack();
  await page.waitForTimeout(priceDelay);
  assert.equal(await min.inputValue(), '15.29');
  assert.equal(
    reads.some((params) => params.get('minPrice') === '1700'),
    false,
  );
}

async function verifyMobile(page) {
  await fixture(page, 8);
  await page.goto(origin + start);
  const open = page.getByRole('button', { name: /^Filters(?:, \d+ active)?$/ });
  await open.hover();
  assert.equal(await open.evaluate((element) => getComputedStyle(element).cursor), 'pointer');
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Filters' });
  const inStock = dialog.getByRole('radio', { name: 'In stock' });
  await inStock.waitFor();
  const min = dialog.getByLabel('Minimum price');
  const max = dialog.getByLabel('Maximum price');
  await max.fill('4000 EUR');
  assert.equal(await max.inputValue(), '');
  await min.fill('10000001');
  const validation = dialog.getByText(
    'Enter an amount from 0 to 10,000,000 EUR with up to two decimal places.',
  );
  await validation.waitFor();
  const [minBox, maxBox, errorBox] = await Promise.all([
    min.boundingBox(),
    max.boundingBox(),
    validation.boundingBox(),
  ]);
  assert.ok(minBox && maxBox && errorBox);
  assert.equal(minBox.y, maxBox.y);
  assert.ok(
    errorBox.y >= maxBox.y + maxBox.height &&
      errorBox.width >= maxBox.x + maxBox.width - minBox.x - 1,
  );
  await min.clear();
  const before = await filterGeometry(dialog);
  const selected = responseFor(page, 'availability', 'in-stock');
  await dialog.getByRole('radio', { name: 'All products' }).press('ArrowDown');
  await selected;
  assert.equal(await dialog.isVisible(), true);
  assert.equal(await inStock.isChecked(), true);
  assert.equal(await inStock.evaluate((element) => element === document.activeElement), true);
  assert.deepEqual(await filterGeometry(dialog), before);
  const expand = dialog.getByRole('group', { name: 'Platform', exact: true });
  await expand.getByRole('button', { name: '1 more' }).click();
  await dialog.getByRole('button', { name: 'Clear all' }).click();
  assert.equal(await dialog.isVisible(), true);
  assert.equal(await expand.getByRole('button', { name: 'Show less' }).count(), 1);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await open.evaluate((element) => element === document.activeElement), true);
  await open.click();
  assert.equal(await expand.getByRole('button', { name: 'Show less' }).count(), 1);
}

async function visit(width, exercise) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8_000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const expectedSessionStatus =
      message.location().url === origin + sessionPath && /status of 401\b/.test(message.text());
    if (message.type() === 'error' && !expectedSessionStatus) {
      errors.push(message.text());
    }
  });
  try {
    await exercise(page);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

try {
  await visit(1440, verifyChoices);
  await visit(1920, verifyPrice);
  await visit(390, verifyMobile);
  await visit(768, verifyMobile);
  console.log('Filter refinement passed with mock HTTP at 390, 768, 1440 and 1920px.');
} finally {
  await browser.close();
}
