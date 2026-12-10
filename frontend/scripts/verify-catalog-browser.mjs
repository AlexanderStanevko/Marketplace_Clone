import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule, 'Supply the local Vite origin and Playwright module');
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const api = '/api/v1';
const products = api + '/products';
const suggestions = api + '/search/suggestions';
const filters = products + '/filters';
const sessionPath = api + '/auth/me';
const widths = [390, 600, 768, 864, 1024, 1200, 1440, 1920];
const artworkCheckWidths = new Set([390, 768, 1440, 1920]);
const browser = await chromium.launch();

function isRequest(url, path) {
  return new URL(url).pathname === path;
}

async function settledProducts(page) {
  await page.locator('article').first().waitFor();
}

function documentBox(locator) {
  return locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x: x + scrollX, y: y + scrollY, width, height };
  });
}

async function catalogRead(page, action, parameters = {}) {
  const [response] = await Promise.all([
    page.waitForResponse((candidate) => {
      const { pathname, searchParams } = new URL(candidate.url());
      return (
        pathname === products &&
        candidate.ok() &&
        Object.entries(parameters).every(([key, value]) => searchParams.get(key) === value)
      );
    }),
    action(),
  ]);
  const data = await response.json();
  await page.waitForFunction(
    (expected) =>
      JSON.stringify(
        [...document.querySelectorAll('article h2')].map((heading) => heading.textContent),
      ) === JSON.stringify(expected),
    data.items.map((item) => item.name),
  );
  return data;
}

async function verifyCatalog(page) {
  const path = '/products?q=Neon+Harbr&platform=steam&platform=console&genre=adventure&pageSize=3';
  const first = await catalogRead(page, () => page.goto(origin + path));
  assert.equal(await page.getByRole('region', { name: 'Active filters' }).count(), 0);
  assert.equal(first.page, 1);
  assert.equal(first.items.length, 3);
  assert.ok(first.hasNext);
  assert.ok(first.items.every((item) => item.catalogItemSlug.startsWith('neon-harbor')));
  const next = await catalogRead(page, () =>
    page.getByRole('button', { name: 'Next page' }).click(),
  );
  assert.equal(next.page, 2);
  assert.deepEqual(new URL(page.url()).searchParams.getAll('platform'), ['console', 'steam']);
  await page.reload();
  await settledProducts(page);
  assert.equal(await page.locator('article h2').first().textContent(), next.items[0].name);
  await page.goBack();
  await page.waitForURL((url) => !url.searchParams.has('page'));
  await page.goForward();
  await page.waitForURL((url) => url.searchParams.get('page') === '2');

  const sort = page.getByLabel('Sort by');
  async function checkSort(mode) {
    const data = await catalogRead(page, () => sort.selectOption(mode), { sort: mode });
    assert.equal(data.page, 1);
    assert.equal(await sort.inputValue(), mode);
    assert.deepEqual(
      await page.locator('article h2').allTextContents(),
      data.items.map((item) => item.name),
    );
  }
  await checkSort('price-asc');
  await checkSort('price-desc');
  await checkSort('name-asc');
  await checkSort('name-desc');
  await checkSort('newest');
  await sort.selectOption('relevance');
  await page.waitForURL((url) => !url.searchParams.has('sort'));
  // Browser history can update before React commits the controlled select.
  await sort.locator('option[value="relevance"]:checked').waitFor({ state: 'attached' });
  assert.equal(await sort.inputValue(), 'relevance');
  const sidebar = page.getByRole('complementary', { name: 'Filters' });
  assert.equal(await sidebar.getByRole('checkbox', { name: 'Steam' }).isChecked(), true);
  assert.equal(await sidebar.getByRole('checkbox', { name: 'Console' }).isChecked(), true);
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    '**' + products + '?*region=global*',
    async (route) => {
      started.resolve();
      await release.promise;
      await route.continue();
    },
    { times: 1 },
  );
  const firstCard = page.locator('main article').first();
  await page.locator('main article:not([inert] *)').first().waitFor();
  const [sortBox, cardBox] = await Promise.all([documentBox(sort), documentBox(firstCard)]);
  await catalogRead(
    page,
    async () => {
      await sidebar.getByRole('checkbox', { name: 'Global' }).click();
      try {
        await started.promise;
        await page.getByText('Loading marketplace data…', { exact: true }).waitFor();
        assert.deepEqual(await documentBox(sort), sortBox);
        assert.deepEqual(await documentBox(firstCard), cardBox);
        assert.equal(await firstCard.evaluate((card) => !!card.closest('[inert]')), true);
      } finally {
        release.resolve();
      }
    },
    { region: 'global' },
  );
  await catalogRead(
    page,
    async () => {
      await sidebar.getByLabel('Minimum price').fill('15');
      await sidebar.getByLabel('Minimum price').press('Enter');
    },
    { minPrice: '1500' },
  );
  await sidebar.getByLabel('Maximum price').fill('12');
  const urlBeforeInvalid = page.url();
  await sidebar.getByLabel('Maximum price').press('Enter');
  await sidebar.getByText('Maximum price must be at least the minimum price.').waitFor();
  assert.equal(page.url(), urlBeforeInvalid);
  await sidebar.getByLabel('Maximum price').fill('25');
  const selected = await catalogRead(
    page,
    () => sidebar.getByLabel('Maximum price').press('Enter'),
    { maxPrice: '2500' },
  );
  assert.ok(
    selected.items.every(
      (item) =>
        item.region.code === 'global' &&
        item.price?.amountMinor >= 1500 &&
        item.price?.amountMinor <= 2500,
    ),
  );
  await page.goBack();
  assert.equal(await sidebar.getByLabel('Maximum price').inputValue(), '');
  await page.goForward();
  assert.equal(await sidebar.getByLabel('Maximum price').inputValue(), '25');
  await sidebar.getByRole('button', { name: 'Clear all' }).click();
  assert.equal(new URL(page.url()).searchParams.has('platform'), false);

  await page.goto(origin + '/products?q=xyzzy+glorp');
  await page.getByRole('heading', { name: 'No matching products' }).waitFor();
  await page.getByRole('link', { name: 'Browse all products' }).click();
  await settledProducts(page);
}

async function verifySuggestions(page) {
  const input = page.getByRole('combobox', { name: 'Search', exact: true });
  const options = page.getByRole('listbox', { name: 'Suggested products' }).getByRole('option');
  const requests = [];
  page.on('request', (request) => {
    if (isRequest(request.url(), suggestions)) {
      requests.push(new URL(request.url()).searchParams.get('q'));
    }
  });
  await page.goto(origin);
  const expected = page.waitForResponse(
    (response) => isRequest(response.url(), suggestions) && response.ok(),
  );
  await input.fill('N');
  await input.fill('Ne');
  await input.fill('Neo');
  await input.fill('Neon');
  await expected;
  await options.first().waitFor();
  assert.deepEqual(requests, ['Neon']);
  await input.press('Escape');
  assert.equal(await input.getAttribute('aria-expanded'), 'false');
  assert.equal(await input.evaluate((element) => element === document.activeElement), true);

  let release;
  const pending = new Promise((finish) => {
    release = finish;
  });
  const delayedQuery = 'Canvas';
  const canvas = (request) => new URL(request.url()).searchParams.get('q') === delayedQuery;
  await page.route('**/api/v1/search/suggestions?*', async (route) => {
    if (canvas(route.request())) {
      await pending;
    }
    await route.continue().catch(() => undefined);
  });
  await Promise.all([page.waitForRequest(canvas), input.fill(delayedQuery)]);
  await page.getByText('Looking for products…').waitFor();
  const canceled = page.waitForEvent('requestfailed', canvas);
  const typo = page.waitForResponse(
    (response) =>
      isRequest(response.url(), suggestions) &&
      new URL(response.url()).searchParams.get('q') === 'Neon Harbr' &&
      response.ok(),
  );
  await input.fill('Neon Harbr');
  try {
    const failed = await canceled;
    assert.match(failed.failure()?.errorText ?? '', /ERR_ABORTED/);
  } finally {
    release();
  }
  await options.first().waitFor();
  assert.match(await options.first().textContent(), /Neon Harbor/);
  await input.press('ArrowDown');
  assert.ok(await input.getAttribute('aria-activedescendant'));
  const { items: matches } = await (await typo).json();
  await input.press('Enter');
  await page.waitForURL((url) => url.pathname === '/products/' + matches[0].slug);
  await page.waitForFunction(() => document.activeElement?.tagName === 'MAIN');
  const noMatch = page.waitForResponse(
    (response) =>
      isRequest(response.url(), suggestions) &&
      new URL(response.url()).searchParams.get('q') === 'zzzzxyzzy' &&
      response.ok(),
  );
  await input.fill('zzzzxyzzy');
  const unmatched = await (await noMatch).json();
  assert.deepEqual(unmatched.items, []);
  await page.getByText('No matching suggestions.').waitFor();
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();
  assert.equal(await input.inputValue(), '');
  assert.equal(await input.getAttribute('aria-expanded'), 'false');
  assert.equal(await input.evaluate((element) => element === document.activeElement), true);
  await page.unrouteAll();
  await page.route(
    '**/api/v1/search/suggestions?*',
    (route) => route.fulfill({ json: { items: 'invalid' } }),
    { times: 1 },
  );
  await input.fill('Orbit Store');
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await options.first().waitFor();
}

async function verifyResponsive(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(origin + '/products');
  await settledProducts(page);
  const requests = [];
  page.on('request', (request) => {
    if (isRequest(request.url(), products) || isRequest(request.url(), filters)) {
      requests.push(new URL(request.url()).pathname);
    }
  });
  const input = page.getByRole('combobox', { name: 'Search', exact: true });
  const options = page.getByRole('listbox', { name: 'Suggested products' }).getByRole('option');
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
    true,
  );
  if (width < 1024) {
    const opener = page.getByRole('button', { name: /^Filters(?:, \d+ active)?$/ });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Filters' });
    await dialog.getByRole('checkbox', { name: 'Steam' }).waitFor();
    assert.deepEqual(
      requests.filter((path) => path === products),
      [],
    );
    assert.ok(
      await dialog.getByRole('heading', { name: 'Filters' }).evaluate((heading) => {
        const bounds = heading.getBoundingClientRect();
        return bounds.top >= 0 && bounds.bottom <= window.innerHeight;
      }),
    );
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
    await opener.click();
    const selected = await catalogRead(page, () =>
      dialog.getByRole('checkbox', { name: 'Steam' }).click(),
    );
    assert.equal(await dialog.isVisible(), true);
    assert.ok(selected.items.every((item) => item.platform.code === 'steam'));
    assert.equal(requests.filter((path) => path === products).length, 1);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await opener.evaluate((element) => element === document.activeElement), true);
  } else {
    await page
      .getByRole('complementary', { name: 'Filters' })
      .getByRole('checkbox', { name: 'Steam' })
      .waitFor();
  }
  if (artworkCheckWidths.has(width)) {
    await page.waitForFunction(() =>
      [...document.querySelectorAll('article img')]
        .filter((image) => image.getBoundingClientRect().top < window.innerHeight)
        .every((image) => image.complete && image.naturalWidth > 0),
    );
  }
  await input.click();
  const [expected] = await Promise.all([
    width === 768
      ? page.waitForResponse((response) => isRequest(response.url(), suggestions) && response.ok())
      : undefined,
    input.fill('Neon Harbr'),
  ]);
  try {
    await options.first().waitFor({ timeout: 8000 });
  } catch (error) {
    throw new Error(
      `Suggestions did not appear at ${width}px, value ${await input.inputValue()}, expanded ${await input.getAttribute('aria-expanded')}`,
      { cause: error },
    );
  }
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    ),
    true,
  );
  if (expected) {
    const { items: matches } = await expected.json();
    await options.first().click();
    await page.waitForURL((url) => url.pathname === '/products/' + matches[0].slug);
  }
}

const errors = [];
async function visit(width, exercise) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const expectedSessionStatus =
      message.location().url === origin + sessionPath &&
      /status of (401|503)\b/.test(message.text());
    if (message.type() === 'error' && !expectedSessionStatus) {
      errors.push(message.text());
    }
  });
  try {
    await exercise(page);
  } finally {
    await page.close();
  }
}

try {
  await visit(1440, verifyCatalog);
  await visit(1440, verifySuggestions);
  // Keep the focus-sensitive combobox checks in one active Chromium tab at a time.
  await widths.reduce(
    (previous, width) => previous.then(() => visit(width, (page) => verifyResponsive(page, width))),
    Promise.resolve(),
  );
  assert.deepEqual(errors, []);
  console.log(`Catalog and suggestions browser checks passed at ${widths.join(', ')}px.`);
} finally {
  await browser.close();
}
