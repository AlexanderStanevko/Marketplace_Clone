import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch();

const slug = 'neon-harbor-steam-global';
const detailPath = '/products/' + slug;
const detailApi = '/api/v1' + detailPath;
const sessionPath = '/api/v1/auth/me';
const heading = (page) => page.getByRole('heading', { name: 'Neon Harbor Standard', level: 1 });
const purchase = (page) => page.getByRole('complementary', { name: 'Selected offer' });
const seller = (page, name) => page.getByRole('radio', { name });
const variant = (page) => page.locator('main [aria-current="page"]').filter({ hasText: 'Current' });
const backdrop = (page) => page.locator('main img[alt=""]');
const brokenArtwork = (route) => route.fulfill({ contentType: 'image/png', body: '' });
const noOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

function withoutStock(payload) {
  return {
    ...payload,
    product: {
      ...payload.product,
      available: false,
      price: null,
      lowestPricedOfferId: null,
      lowestPricedOfferAvailableQuantity: null,
      referencePrice: null,
      discountPercent: null,
    },
    offers: payload.offers
      .map((offer) => ({ ...offer, availableQuantity: 0, purchasable: false }))
      .sort((a, b) => a.price.amountMinor - b.price.amountMinor || a.id.localeCompare(b.id)),
  };
}

async function verifyOfferAvailabilityTransition(page) {
  const sibling = '/products/neon-harbor-console-europe';
  await page.route('**/api/v1' + sibling, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: withoutStock(await response.json()) });
  });
  await page.goto(origin + detailPath);
  const group = page.getByRole('group', { name: 'Compare seller offers' });
  const rows = group.locator('label');
  const firstGeometry = () =>
    rows.first().evaluate((row) => {
      const { y, width, height } = row.getBoundingClientRect();
      const section = row.closest('section');
      return [y - section.getBoundingClientRect().y, width, height].map(Math.round);
    });
  const before = await firstGeometry();
  const first = rows.first();
  const stock = await first.getByText('2 available', { exact: true }).boundingBox();
  const price = await first.getByText('€15.00', { exact: true }).boundingBox();
  const selected = await first.getByText('Selected', { exact: true }).boundingBox();
  assert.ok(stock && price && selected && stock.x < price.x);
  assert.ok(price.y < selected.y);
  assert.ok(Math.abs(price.x + price.width - selected.x - selected.width) <= 1);
  await page.locator(`main a[href="${sibling}"]`).click();
  const reason = purchase(page).getByText('No offers are in stock.', { exact: true });
  await reason.waitFor();
  await group.getByText('Sold out', { exact: true }).first().waitFor();
  assert.deepEqual(await firstGeometry(), before);
  const [unavailablePrice, soldOut] = await Promise.all([
    rows.first().locator('strong[id*="-amount-"]').boundingBox(),
    rows.first().getByText('Sold out', { exact: true }).boundingBox(),
  ]);
  assert.ok(unavailablePrice && soldOut && unavailablePrice.y < soldOut.y);
  assert.ok(Math.abs(price.x + price.width - unavailablePrice.x - unavailablePrice.width) <= 1);
  assert.ok(Math.abs(unavailablePrice.x + unavailablePrice.width - soldOut.x - soldOut.width) <= 1);
  assert.equal(await page.getByText('Select a seller offer', { exact: true }).count(), 0);
  const radios = group.getByRole('radio');
  assert.equal(await group.getByText('Sold out', { exact: true }).count(), await radios.count());
  const add = purchase(page).getByRole('button', { name: 'Add to cart' });
  assert.equal(await add.isDisabled(), true);
  assert.equal(await add.getAttribute('aria-describedby'), await reason.getAttribute('id'));
  const contrast = await group
    .getByText('Sold out', { exact: true })
    .first()
    .evaluate((label) => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      function luminance(color) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const rgb = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
          const channel = value / 255;
          return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      }
      return (
        (luminance(getComputedStyle(label).color) + 0.05) /
        (luminance(getComputedStyle(label.closest('label')).backgroundColor) + 0.05)
      );
    });
  assert.ok(contrast >= 4.5);
  const disabled = await Promise.all((await radios.all()).map((radio) => radio.isDisabled()));
  assert.ok(disabled.every(Boolean));
  await page.goBack();
  await heading(page).waitFor();
  assert.deepEqual(await firstGeometry(), before);
  assert.equal(await noOverflow(page), true);
}

async function verifyVariantGeometry(page) {
  const global = '/products/canvas-workshop-global';
  const america = '/products/canvas-workshop-north-america';
  const europe = '/products/canvas-workshop-europe';
  const selectors = () => [
    page.getByRole('heading', { level: 1 }),
    page.locator('main img:not([alt=""])').first(),
    page.getByRole('heading', { name: 'Product variants' }),
    purchase(page).getByRole('heading'),
  ];
  const geometry = () =>
    Promise.all(
      selectors().map((locator) =>
        locator.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [x, y + scrollY, width, height].map(Math.round);
        }),
      ),
    );
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    '**/api/v1' + america,
    async (route) => {
      started.resolve();
      await release.promise;
      await route.continue().catch(() => undefined);
    },
    { times: 1 },
  );
  await page.goto(origin + global);
  const before = await geometry();
  await page.locator(`main a[href="${america}"]`).click();
  try {
    await started.promise;
    await purchase(page).getByRole('status').waitFor();
    assert.equal(
      await page.getByRole('heading', { level: 1 }).textContent(),
      'Canvas Workshop North America',
    );
    assert.equal(await purchase(page).getByRole('button', { name: 'Add to cart' }).count(), 0);
    assert.equal(await page.getByRole('radio').count(), 0);
    assert.deepEqual(await geometry(), before);
    const canceled = page.waitForEvent('requestfailed', (request) =>
      request.url().endsWith(america),
    );
    await page.locator(`main a[href="${europe}"]`).click();
    assert.match((await canceled).failure()?.errorText ?? '', /ERR_ABORTED/);
    await purchase(page).getByRole('button', { name: 'Add to cart' }).waitFor();
    assert.equal(
      await page.getByRole('heading', { level: 1 }).textContent(),
      'Canvas Workshop Europe',
    );
    assert.deepEqual(await geometry(), before);
  } finally {
    release.resolve();
  }
  await page.locator(`main a[href="${america}"]`).click();
  await purchase(page).getByRole('button', { name: 'Add to cart' }).waitFor();
  assert.deepEqual(await geometry(), before);
  assert.equal(await noOverflow(page), true);
}

async function navigation(page) {
  const catalog = '/products?q=Neon+Harbor&platform=steam&sort=price-asc';
  await page.goto(origin + catalog);
  await page
    .getByRole('complementary', { name: 'Filters' })
    .getByRole('checkbox', { name: 'Steam' })
    .waitFor();
  const requests = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/api/v1/') && pathname !== sessionPath) {
      requests.push(pathname);
    }
  });
  const card = page.locator(`article a[href="${detailPath}"]`);
  const response = page.waitForResponse((entry) => entry.url().endsWith(detailApi));
  await card.click();
  const details = await response;
  assert.equal(details.status(), 200);
  const payload = await details.json();
  await heading(page).waitFor();
  assert.deepEqual(requests, [detailApi]);
  assert.equal(payload.product.price.amountMinor, 1500);
  assert.doesNotMatch(JSON.stringify(payload), /key_value|DEMO-NOT-REDEEMABLE|password_hash/);
  const aurora = seller(page, /Aurora Keys/);
  const relay = seller(page, /Relay Digital/);
  const quiet = seller(page, /Quiet Terminal/);
  assert.equal(await aurora.isChecked(), true);
  assert.equal(await quiet.isDisabled(), true);
  await purchase(page).locator('button:enabled').filter({ hasText: 'Add to cart' }).waitFor();
  await variant(page).getByText('Steam · Global', { exact: true }).waitFor();
  await purchase(page).getByText('€15.00', { exact: true }).waitFor();
  await purchase(page).getByText('−37%', { exact: true }).waitFor();
  const add = purchase(page).getByRole('button', { name: 'Add to cart' });
  const initialAdd = await add.boundingBox();
  const relayRow = relay.locator('..');
  const relayBox = await relayRow.boundingBox();
  const relayPrice = relayRow.getByText('€19.00', { exact: true });
  const relayPriceBox = await relayPrice.boundingBox();
  assert.equal(
    await purchase(page)
      .getByText(/^Other offers from/)
      .count(),
    0,
  );
  await aurora.focus();
  await aurora.press('ArrowDown');
  assert.equal(await relay.isChecked(), true);
  assert.deepEqual(await relayRow.boundingBox(), relayBox);
  assert.deepEqual(await relayPrice.boundingBox(), relayPriceBox);
  assert.ok(
    await relay.evaluate(
      (input) =>
        input === document.activeElement &&
        getComputedStyle(input.parentElement).outlineStyle === 'solid',
    ),
  );
  await purchase(page).getByText('€19.00', { exact: true }).waitFor();
  await purchase(page).getByText('Other offers from €15.00', { exact: true }).waitFor();
  await purchase(page).getByText('−20%', { exact: true }).waitFor();
  assert.deepEqual(await add.boundingBox(), initialAdd);
  await aurora.locator('..').getByText('Select offer', { exact: true }).click();
  assert.equal(await aurora.isChecked(), true);
  await aurora.locator('..').getByText('Selected', { exact: true }).waitFor();
  await quiet.locator('..').getByText('Sold out', { exact: true }).waitFor();
  assert.deepEqual(requests, [detailApi]);
  const sibling = '/products/neon-harbor-console-europe';
  await page.locator(`main a[href="${sibling}"]`).click();
  await page.waitForURL(origin + sibling);
  await page.getByRole('heading', { name: 'Neon Harbor Deluxe', level: 1 }).waitFor();
  await variant(page).getByText('Console · Europe', { exact: true }).waitFor();
  await page.goBack();
  await heading(page).waitFor();
  assert.equal(await page.getByRole('radio', { name: /Aurora Keys/ }).isChecked(), true);
  await page.goBack();
  assert.equal(new URL(page.url()).search, new URL(origin + catalog).search);
  await card.waitFor();
  return payload;
}

async function refreshSelection(page, payload) {
  await page.clock.install();
  await page.goto(origin + detailPath);
  await heading(page).waitFor();
  const relay = page.getByRole('radio', { name: /Relay Digital/ });
  await relay.locator('..').click();
  async function refresh(details) {
    const started = Promise.withResolvers();
    const release = Promise.withResolvers();
    await page.route(
      '**' + detailApi,
      async (route) => {
        started.resolve();
        await release.promise;
        await route.fulfill({ json: details });
      },
      { times: 1 },
    );
    const before = await heading(page).boundingBox();
    await page.clock.fastForward(11_000);
    const refreshed = page.waitForResponse((response) => response.url().endsWith(detailApi));
    await page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));
    try {
      await started.promise;
      assert.deepEqual(await heading(page).boundingBox(), before);
      assert.equal(await relay.isChecked(), true);
    } finally {
      release.resolve();
    }
    await refreshed;
  }
  await refresh(payload);
  assert.equal(await relay.isChecked(), true);
  const repriced = structuredClone(payload);
  repriced.offers[1].price.amountMinor = 2500;
  await refresh(repriced);
  await purchase(page).getByText('€25.00', { exact: true }).waitFor();
  assert.equal(await relay.isChecked(), true);
  assert.equal(
    await purchase(page)
      .getByText(/^Reference/)
      .count(),
    0,
  );
  const changed = structuredClone(payload);
  const selected = changed.offers.splice(1, 1)[0];
  selected.availableQuantity = 0;
  selected.purchasable = false;
  changed.offers.push(selected);
  await refresh(changed);
  await purchase(page)
    .getByText(/The offer you selected is no longer available/)
    .waitFor();
  assert.equal(await relay.isDisabled(), true);
  assert.equal(await page.getByRole('radio', { name: /Aurora Keys/ }).isChecked(), false);
  await seller(page, /Aurora Keys/)
    .locator('..')
    .click();
  await purchase(page).getByText('Aurora Keys').waitFor();
}

async function unavailableStates(page, payload) {
  let release;
  const pending = new Promise((finish) => {
    release = finish;
  });
  await page.route(
    '**' + detailApi,
    async (route) => {
      await pending;
      await route.fulfill({ status: 503, json: { error: { code: 'SERVICE_UNAVAILABLE' } } });
    },
    { times: 1 },
  );
  await page.goto(origin + detailPath);
  try {
    await page.getByText('Loading marketplace data…', { exact: true }).waitFor();
  } finally {
    release();
  }
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await heading(page).waitFor();

  const soldOut = withoutStock(payload);
  const missingArtwork = '/images/task-007-missing.webp';
  soldOut.product = {
    ...soldOut.product,
    name: 'Long product name '.repeat(12),
    imagePath: missingArtwork,
  };
  soldOut.offers = [
    {
      ...soldOut.offers[0],
      seller: { ...soldOut.offers[0].seller, name: 'X'.repeat(150) },
    },
  ];
  await page.setViewportSize({ width: 390, height: 900 });
  await page.route('**' + missingArtwork, brokenArtwork);
  await page.route('**' + detailApi, (route) => route.fulfill({ json: soldOut }), { times: 1 });
  await page.goto(origin + detailPath);
  await page.getByText('Sold out', { exact: true }).waitFor();
  await purchase(page).getByText('No offers are in stock.', { exact: true }).waitFor();
  await page.locator(`main img[src="${missingArtwork}"]`).waitFor({ state: 'detached' });
  assert.equal(await page.locator('main img').count(), 0);
  assert.equal(await noOverflow(page), true);
  assert.equal(
    await purchase(page)
      .getByText(/^Other offers from/)
      .count(),
    0,
  );
  assert.equal(await backdrop(page).count(), 0);
}

async function artworkFallback(page, payload) {
  const banner = {
    id: payload.product.id,
    path: '/images/cloud-atlas.webp',
    alt: null,
    type: 'BANNER',
  };
  const withBanner = { ...payload, artwork: [banner], hasMoreVariants: true };
  const showBanner = (route) => route.fulfill({ json: withBanner });
  const media = (path) => backdrop(page).and(page.locator(`img[src="${path}"]`));
  await page.route('**' + detailApi, showBanner);
  try {
    await page.goto(origin + detailPath);
    await media(banner.path).evaluate((image) => image.decode());
    await page.getByRole('link', { name: 'More variants are available in the catalog.' }).waitFor();
    await page.route('**' + banner.path, brokenArtwork);
    await page.goto(origin + detailPath);
    await media(payload.product.imagePath).waitFor();
  } finally {
    await page.unroute('**' + banner.path, brokenArtwork);
    await page.unroute('**' + detailApi, showBanner);
  }
}

async function verifyCover(page, name, path) {
  const cover = page.getByRole('img', { name: `Cover artwork for ${name}` });
  assert.equal(await cover.getAttribute('src'), path);
  const dimensions = await cover.evaluate(async (image) => {
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  });
  assert.deepEqual(dimensions, [480, 270]);
}

async function verifySubtypes(page) {
  await page.goto(origin + detailPath);
  await page.getByRole('heading', { name: 'Product characteristics' }).waitFor();
  await page.getByText('Lumen Studio', { exact: true }).waitFor();
  await page.goto(origin + '/products/neon-harbor-expansion-steam-global');
  await variant(page).getByText('Standard', { exact: true }).waitFor();
  assert.equal(await page.getByText('Developer', { exact: true }).count(), 0);
  await page.goto(origin + '/products/orbit-credit-usd-25');
  await variant(page).getByText('$25.00', { exact: true }).waitFor();
  await purchase(page).getByText('€23.00', { exact: true }).waitFor();
  await verifyCover(page, 'Orbit Store Credit USD 25', '/images/orbit-store-credit.webp');
  await page.goto(origin + '/products/cloud-atlas-pass-annual');
  await variant(page).getByText('1 year', { exact: true }).waitFor();
  await verifyCover(page, 'Cloud Atlas Pass Annual', '/images/cloud-atlas.webp');
  await page.goto(origin + '/products/canvas-workshop-global');
  await variant(page).getByText('Universal', { exact: true }).waitFor();
  await page.getByText('No offers for this version right now.').waitFor();
  await verifyCover(page, 'Canvas Workshop', '/images/canvas-workshop.webp');
  assert.equal(await page.getByText('Edition', { exact: true }).count(), 0);
}

async function verifyCatalogArtwork(page) {
  await page.goto(origin + '/products?pageSize=48');
  await Promise.all(
    ['cloud-atlas', 'orbit-store-credit', 'canvas-workshop'].map((asset) =>
      page.locator(`main img[src="/images/${asset}.webp"]`).first().waitFor(),
    ),
  );
  const imagePaths = await page
    .locator('main article img')
    .evaluateAll((images) => images.map((image) => new URL(image.src).pathname));
  assert.equal(await page.locator('main article').count(), imagePaths.length);
  assert.ok(imagePaths.every((path) => path.endsWith('.webp')));
  const footer = page.getByRole('contentinfo');
  assert.equal(await footer.getByText(/^© \d{4} Pixel Relay$/u).count(), 1);
  assert.equal(await footer.getByRole('link', { name: 'Marketplace' }).count(), 1);
}

async function canceledNavigation(page) {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto(origin);
  const card = page.locator(`article a[href="${detailPath}"]`).first();
  let release;
  const pending = new Promise((finish) => {
    release = finish;
  });
  await page.route(
    '**' + detailApi,
    async (route) => {
      await pending;
      await route.continue().catch(() => undefined);
    },
    { times: 1 },
  );
  const failed = page.waitForEvent('requestfailed', (request) => request.url().endsWith(detailApi));
  await card.click();
  try {
    await page.getByText('Loading marketplace data…', { exact: true }).waitFor();
    await page
      .getByRole('navigation', { name: 'Breadcrumb' })
      .getByRole('link', { name: 'Catalog' })
      .click();
    assert.match((await failed).failure()?.errorText, /ERR_ABORTED/);
    await page.locator('article').first().waitFor();
    assert.equal(await heading(page).count(), 0);
  } finally {
    release();
  }
}

const errors = [];
const failedRequests = [];
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
});
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  const expectedSessionStatus =
    message.location().url === origin + sessionPath && /status of (401|503)\b/.test(message.text());
  if (message.type() === 'error' && !expectedSessionStatus) {
    errors.push(message.text());
  }
});
page.on('response', (response) => {
  const expectedSessionStatus =
    response.url() === origin + sessionPath && [401, 503].includes(response.status());
  if (response.status() >= 400 && !expectedSessionStatus) {
    failedRequests.push(response.status());
  }
});

try {
  const payload = await navigation(page);
  await Promise.all(
    [390, 600, 639, 640, 768, 1024, 1440, 1920].map(async (width) => {
      const responsive = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      });
      try {
        await responsive.goto(origin + detailPath);
        await heading(responsive).waitFor();
        const breadcrumbs = responsive.getByRole('navigation', { name: 'Breadcrumb' });
        assert.equal(await breadcrumbs.isVisible(), width >= 640);
        assert.equal(await noOverflow(responsive), true, `horizontal overflow at ${width}px`);
        const [title, panel] = await Promise.all([
          heading(responsive).boundingBox(),
          purchase(responsive).boundingBox(),
        ]);
        assert.equal(panel.x > title.x, width >= 1024);
        if ([390, 768, 1440, 1920].includes(width)) {
          await responsive
            .locator('main img:not([alt=""])')
            .first()
            .evaluate((image) => image.decode());
          await verifyVariantGeometry(responsive);
          await verifyOfferAvailabilityTransition(responsive);
        }
      } finally {
        await responsive.close();
      }
    }),
  );
  await page.evaluate(() => document.documentElement.style.setProperty('zoom', '2'));
  assert.equal(await noOverflow(page), true);
  await refreshSelection(page, payload);
  await artworkFallback(page, payload);
  await unavailableStates(page, payload);
  await verifySubtypes(page);
  await verifyCatalogArtwork(page);
  await page.goto(origin + '/products/nonexistent-product');
  await page.getByRole('heading', { name: 'Product unavailable', level: 1 }).waitFor();
  await page.getByRole('link', { name: 'Browse catalog' }).waitFor();
  await canceledNavigation(page);
  assert.deepEqual(failedRequests, [503, 404]);
  assert.deepEqual(
    errors.filter(
      (message) =>
        !message.includes('404 (Not Found)') && !message.includes('503 (Service Unavailable)'),
    ),
    [],
  );
  console.log(
    'Live detail navigation, pricing, keyboard selection, refresh, history, widths and zoom passed.',
  );
} finally {
  await browser.close();
}
