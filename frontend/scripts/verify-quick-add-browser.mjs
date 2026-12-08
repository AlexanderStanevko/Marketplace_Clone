import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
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
  for (const other of [
    find(search.items),
    find(suggestions.items),
    find(homepage.sections.flatMap((section) => section.items)),
  ]) {
    assert.deepEqual(other?.price, product.price);
    assert.equal(other?.lowestPricedOfferId, product.lowestPricedOfferId);
  }
  const unavailable = catalog.items.find((item) => !item.available);
  assert.equal(unavailable?.lowestPricedOfferId, null);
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
  await input.press('Enter');
  await page.waitForURL(/\/products\?q=/);
  const mobileAction = card(page).getByRole('button', { name: cartButtonName });
  await mobileAction.waitFor();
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
  const third = await response(page, preview, () => mobileAction.click());
  assert.equal(third.status(), 200);
  assert.equal((await third.json()).items[0].availability, 'INSUFFICIENT_STOCK');
  await card(page).getByText('Offer unavailable', { exact: true }).waitFor();
  assert.deepEqual(reads, [api + '/auth/me']);
  await card(page).locator(`a[href="${productPath}"]`).click();
  await page.waitForURL(origin + productPath);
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
      password: 'Synthetic browser password',
    },
  });
  assert.equal(login.status(), 201);
  await page.goto(origin + searchPath);
  await page.locator('header summary').waitFor();
  const action = card(page).getByRole('button', { name: cartButtonName });
  const added = await response(page, add, () => action.click());
  assert.equal(added.status(), 200);
  assert.deepEqual(added.request().postDataJSON(), { offerId: offer, quantity: 1 });
  assert.ok(added.request().headers()['idempotency-key']);
  await page.getByRole('link', { name: 'Cart, 1 item' }).waitFor();
  await page.route('**/api/v1/products?**', async (route) => {
    const live = await route.fetch();
    const data = await live.json();
    const variant = data.items.find((item) => item.slug === slug);
    assert.ok(variant);
    variant.lowestPricedOfferId = soldOutOffer;
    variant.price.amountMinor = 500;
    variant.referencePrice = null;
    variant.discountPercent = null;
    await route.fulfill({ response: live, json: data });
  });
  await page.reload();
  await page.getByRole('link', { name: 'Cart, 1 item' }).waitFor();
  const rejected = await response(page, add, () => action.click());
  assert.equal(rejected.status(), 409);
  assert.equal(rejected.request().postDataJSON().offerId, soldOutOffer);
  await card(page).getByText('Offer unavailable', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Cart, 1 item' }).waitFor();
  assert.deepEqual(reads, [api + '/auth/me', api + '/auth/me']);
  await context.close();
}

async function limit() {
  const context = await browser.newContext();
  const page = await context.newPage();
  const { offer } = await pricing(page);
  await page.addInitScript(
    ({ key, offerId }) =>
      localStorage.setItem(key, JSON.stringify({ version: 1, items: [{ offerId, quantity: 10 }] })),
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
  await card(page).getByRole('button', { name: cartButtonName }).click();
  await card(page).getByText('Cart limit reached', { exact: true }).waitFor();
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
