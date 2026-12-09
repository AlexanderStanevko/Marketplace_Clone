import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { requireLoopbackOrigin } from './browser-test-origin.mjs';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
requireLoopbackOrigin(origin);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch();
const api = '/api/v1';
const products = api + '/products';
const preview = api + '/cart/preview';
const add = api + '/cart/items';
const slug = 'neon-harbor-steam-global';
const productPath = '/products/' + slug;
const cartButtonName = 'Add Neon Harbor Standard to cart';
const searchPath = '/products?q=Neon+Harbor+Standard';
const soldOutOffer = '00000008-0000-4000-8000-000000000005';
const guestKey = 'marketplace-guest-cart';
const find = (items) => items.find((item) => item.slug === slug);
const full = 'All available units of this offer are in your cart.';

function card(page, href = productPath) {
  return page
    .locator('article')
    .filter({ has: page.locator(`a[href="${href}"]`) })
    .first();
}

function requests(page) {
  const reads = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === api + '/auth/me' || /^\/api\/v1\/products\/(?!filters$)[^/]+$/.test(path)) {
      reads.push(path);
    }
  });
  return reads;
}

async function assertBlocked(page, button, path) {
  const unexpected = [];
  const record = (request) => {
    if (new URL(request.url()).pathname === path) {
      unexpected.push(request.url());
    }
  };
  page.on('request', record);
  try {
    assert.equal(await button.isDisabled(), true);
    await button.press('Enter');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.deepEqual(unexpected, []);
  } finally {
    page.off('request', record);
  }
}

async function response(page, path, act) {
  const pending = page.waitForResponse((result) => new URL(result.url()).pathname === path);
  await act();
  return pending;
}

async function pricing(page) {
  const read = async (path) => {
    const result = await page.request.get(origin + path);
    assert.equal(result.status(), 200);
    return result.json();
  };
  const [catalog, search, suggestions, homepage] = await Promise.all([
    read(products),
    read(api + searchPath),
    read(api + '/search/suggestions?q=Neon+Harbor+Standard'),
    read(api + '/homepage'),
  ]);
  const product = find(catalog.items);
  assert.ok(product?.lowestPricedOfferId);
  assert.equal(product.lowestPricedOfferAvailableQuantity, 2);
  for (const other of [
    find(search.items),
    find(suggestions.items),
    find(homepage.sections.flatMap((section) => section.items)),
  ]) {
    assert.deepEqual(other?.price, product.price);
    assert.equal(other?.lowestPricedOfferId, product.lowestPricedOfferId);
    assert.equal(
      other?.lowestPricedOfferAvailableQuantity,
      product.lowestPricedOfferAvailableQuantity,
    );
  }
  const unavailable = catalog.items.find((item) => !item.available);
  assert.equal(unavailable?.lowestPricedOfferId, null);
  assert.equal(unavailable.lowestPricedOfferAvailableQuantity, null);
  return { offer: product.lowestPricedOfferId, unavailable: unavailable.slug };
}

async function guest() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  });
  const page = await context.newPage();
  const { offer, unavailable } = await pricing(page);
  const reads = requests(page);
  await page.goto(origin);
  await page.getByRole('link', { name: 'Sign in' }).waitFor();
  const action = card(page).getByRole('button', { name: cartButtonName });
  await action.focus();
  assert.equal(await action.evaluate((el) => !!el.closest('a')), false);
  const first = await response(page, preview, () => action.press('Enter'));
  assert.equal(first.status(), 200);
  assert.deepEqual(first.request().postDataJSON().items, [{ offerId: offer, quantity: 1 }]);
  await page.getByRole('link', { name: 'Cart, 1 item' }).waitFor();
  await action.locator('svg circle').first().waitFor({ state: 'hidden' });
  assert.equal(await action.evaluate((el) => document.activeElement === el), true);
  assert.equal(page.url(), origin + '/');
  await action.locator('svg circle').first().waitFor({ state: 'visible' });

  const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
  await navigation.getByRole('link', { name: 'Catalog' }).click();
  const soldOutCard = card(page, '/products/' + unavailable);
  await soldOutCard.waitFor();
  assert.equal(await soldOutCard.getByRole('button').count(), 0);
  await page.setViewportSize({ width: 390, height: 850 });
  const input = page.getByRole('combobox', { name: 'Search' });
  await input.fill('Neon Harbor Standard');
  const searchResults = page.waitForResponse((result) => {
    const url = new URL(result.url());
    return url.pathname === products && url.searchParams.get('q') === 'Neon Harbor Standard';
  });
  await input.press('Enter');
  await page.waitForURL(/\/products\?q=/);
  assert.equal((await searchResults).status(), 200);
  const mobileAction = card(page).getByRole('button', { name: cartButtonName });
  await mobileAction.waitFor();
  await mobileAction.scrollIntoViewIfNeeded();
  assert.match(page.url(), /\/products\?q=/);
  const buttonBox = await mobileAction.boundingBox();
  const artworkBox = await card(page).locator('img').boundingBox();
  assert.ok(buttonBox.width >= 44 && buttonBox.height >= 44);
  assert.ok(
    buttonBox.x >= artworkBox.x && buttonBox.x + buttonBox.width <= artworkBox.x + artworkBox.width,
  );
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  const second = await response(page, preview, () => mobileAction.tap());
  assert.equal(second.status(), 200);
  assert.deepEqual(second.request().postDataJSON().items, [{ offerId: offer, quantity: 2 }]);
  await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();
  await card(page).getByText(full, { exact: false }).waitFor({ state: 'attached' });
  await assertBlocked(page, mobileAction, preview);
  await mobileAction.locator('svg circle').first().waitFor({ state: 'hidden' });
  assert.deepEqual(reads, [api + '/auth/me']);
  await card(page).locator(`a[href="${productPath}"]`).click();
  await page.waitForURL(origin + productPath);
  const panel = page.getByRole('complementary', { name: 'Selected offer' });
  const detailAdd = panel.getByRole('button', { name: 'Add to cart' });
  await panel.getByText('2 in your cart').waitFor();
  await panel.getByText('2 available').waitFor();
  await panel.getByText(full).waitFor();
  await assertBlocked(page, detailAdd, preview);
  const relay = page.getByRole('radio', { name: /Relay Digital/ });
  await relay.press('Space');
  await panel.getByText('1 available').waitFor();
  const relayAdd = await response(page, preview, () => detailAdd.click());
  assert.equal(relayAdd.status(), 200);
  await panel.getByText('1 in your cart').waitFor();
  await assertBlocked(page, detailAdd, preview);
  await panel.getByRole('link', { name: 'View cart' }).click();
  await page.getByText('Sold by Relay Digital').waitFor();
  await page
    .getByRole('button', { name: /Remove/ })
    .last()
    .click();
  await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();
  await page.goBack();
  await page.waitForURL(origin + productPath);
  await relay.press('Space');
  await detailAdd.click({ trial: true });
  assert.equal(await detailAdd.isEnabled(), true);
  assert.equal(await panel.getByText('0 in your cart', { exact: true }).count(), 0);
  await context.close();
}

async function signedIn() {
  const context = await browser.newContext();
  const page = await context.newPage();
  const reads = requests(page);
  const { offer } = await pricing(page);
  const login = await page.request.post(origin + api + '/auth/register', {
    headers: { Origin: origin },
    data: {
      displayName: 'Quick Add Buyer',
      email: `quick-add-${randomUUID()}@example.invalid`,
      password: randomUUID(),
    },
  });
  assert.equal(login.status(), 201);
  await page.goto(origin + searchPath);
  await page.locator('header summary[aria-label="Account"]').waitFor();
  const action = card(page).getByRole('button', { name: cartButtonName });
  const added = await response(page, add, () => action.click());
  assert.equal(added.status(), 200);
  assert.deepEqual(added.request().postDataJSON(), { offerId: offer, quantity: 1 });
  assert.ok(added.request().headers()['idempotency-key']);
  await page.getByRole('link', { name: 'Cart, 1 item' }).waitFor();
  const second = await response(page, add, () => action.click());
  assert.equal(second.status(), 200);
  await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();
  await card(page).getByText(full, { exact: false }).waitFor({ state: 'attached' });
  await assertBlocked(page, action, add);
  await page.reload();
  await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();
  await action.waitFor();
  await assertBlocked(page, action, add);
  await page.route('**/api/v1/products?**', async (route) => {
    const live = await route.fetch();
    const data = await live.json();
    const variant = data.items.find((item) => item.slug === slug);
    assert.ok(variant);
    variant.lowestPricedOfferId = soldOutOffer;
    variant.lowestPricedOfferAvailableQuantity = 1;
    variant.price.amountMinor = 500;
    variant.referencePrice = null;
    variant.discountPercent = null;
    await route.fulfill({ response: live, json: data });
  });
  await page.reload();
  await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();
  const before = await (await page.request.get(origin + api + '/cart')).json();
  const rejected = await response(page, add, () => action.click());
  assert.equal(rejected.status(), 409);
  assert.equal(rejected.request().postDataJSON().offerId, soldOutOffer);
  await card(page).getByText('Offer unavailable', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();
  const after = await (await page.request.get(origin + api + '/cart')).json();
  assert.deepEqual(after, before);
  assert.deepEqual(reads, [api + '/auth/me', api + '/auth/me', api + '/auth/me']);
  await page.unrouteAll({ behavior: 'wait' });
  await context.close();
}

async function limit() {
  const context = await browser.newContext();
  const page = await context.newPage();
  const { offer } = await pricing(page);
  await page.addInitScript(
    ({ key, offerId }) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, items: [{ offerId, quantity: 10 }] }),
        );
      }
    },
    { key: guestKey, offerId: offer },
  );
  const calls = [];
  page.on('request', (request) => {
    if (request.url().endsWith(preview)) {
      calls.push(request.url());
    }
  });
  await page.goto(origin + searchPath);
  await page.getByRole('link', { name: 'Cart, 10 items' }).waitFor();
  const button = card(page).getByRole('button', { name: cartButtonName });
  await button.waitFor();
  await assertBlocked(page, button, preview);
  const fullCart = Array.from({ length: 10 }, () => ({ offerId: randomUUID(), quantity: 10 }));
  await page.evaluate(
    ({ key, items }) => localStorage.setItem(key, JSON.stringify({ version: 1, items })),
    { key: guestKey, items: fullCart },
  );
  await page.reload();
  await page.getByRole('link', { name: 'Cart, 100 items' }).waitFor();
  await card(page)
    .getByText('Your cart has the maximum number of items.', { exact: true })
    .waitFor({ state: 'attached' });
  await assertBlocked(page, button, preview);
  assert.deepEqual(calls, []);
  await context.close();
}

try {
  await guest();
  await signedIn();
  await limit();
  console.log(
    'Live quick add, displayed offer parity, stale offer rejection, limits, and responsive navigation passed.',
  );
} finally {
  await browser.close();
}
