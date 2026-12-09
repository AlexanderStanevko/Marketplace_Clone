import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { requireLoopbackOrigin } from './browser-test-origin.mjs';

const [origin, playwrightModule, mode = 'production'] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
requireLoopbackOrigin(origin);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const browser = await (playwright.default ?? playwright).chromium.launch();
const checkout = '/api/v1/checkout';
const orders = '/api/v1/orders';
const password = randomUUID();
const product = '/products/neon-harbor-steam-global';
const draftStorage = 'marketplace-cart-operation';
const widths = [390, 768, 1440, 1920];

async function signUp(page) {
  await page.getByRole('textbox', { name: 'Display name' }).fill('Checkout Synthetic Buyer');
  await page
    .getByRole('textbox', { name: 'Email' })
    .fill(`checkout-${randomUUID()}@example.invalid`);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
}

async function verifyLayout(page, view) {
  // oxlint-disable eslint/no-await-in-loop -- Check each viewport sequentially on the same page.
  for (const width of widths) {
    await page.setViewportSize({ width, height: 980 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      `${view} overflows at ${width}px`,
    );
  }
  // oxlint-enable eslint/no-await-in-loop
}

async function loseCommittedConfirmation(route) {
  assert.equal((await route.fetch()).status(), 200);
  await route.abort();
}

async function verifyKeyCopy(page) {
  const keys = page.getByRole('region', { name: 'Activation keys' });
  const copy = keys.getByRole('button', { name: /^Copy key 1 for /u });
  const toast = keys.getByRole('status').getByText('Activation key copied.', { exact: true });
  const before = await keys.boundingBox();
  await copy.click();
  await toast.waitFor();
  const matches = await page.evaluate(
    async () =>
      (await navigator.clipboard.readText()) === document.querySelector('code')?.textContent,
  );
  assert.ok(matches, 'Clipboard received the revealed key');
  assert.equal((await keys.boundingBox()).height, before.height);
  await toast.waitFor({ state: 'hidden', timeout: 5000 });
  await page.evaluate(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: () => Promise.reject(new Error('Synthetic clipboard failure')),
    });
  });
  await copy.click();
  await keys
    .getByRole('alert')
    .getByText('Couldn’t copy the key. Select and copy it manually.')
    .waitFor();
  await page.evaluate(() => Reflect.deleteProperty(navigator.clipboard, 'writeText'));
}

async function verifyLongKeys(page, orderID, ordinary) {
  const lineId = ordinary.data.items[0].id;
  const fixtures = [
    { id: randomUUID(), lineId, value: 'A'.repeat(160) },
    { id: randomUUID(), lineId, value: 'B'.repeat(160) },
  ];
  const keysPath = '**' + orders + '/' + orderID + '/keys';
  const keys = page.getByRole('region', { name: 'Activation keys' });
  const reveal = keys.getByRole('button', { name: 'Reveal purchased keys' });
  await page.route(
    keysPath,
    (route) => route.fulfill({ json: { ownerId: randomUUID(), data: fixtures } }),
    { times: 1 },
  );
  await reveal.click();
  await keys.getByText('The request could not be completed. Try again.').waitFor();
  assert.equal(await reveal.getAttribute('aria-expanded'), 'false');
  assert.equal(await keys.locator('code').count(), 0);

  await page.route(
    keysPath,
    (route) => route.fulfill({ json: { ownerId: ordinary.ownerId, data: fixtures } }),
    { times: 1 },
  );
  await page.setViewportSize({ width: 320, height: 980 });
  await reveal.click();
  await keys.getByRole('button', { name: /^Copy key 2 for /u }).waitFor();
  assert.equal(
    await keys.getByRole('heading', { name: ordinary.data.items[0].productName }).count(),
    1,
  );
  assert.equal(await keys.locator('code').count(), 2);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await keys.getByRole('button', { name: 'Hide purchased keys' }).click();
  assert.equal(await keys.locator('code').count(), 0);
}

async function verifyReloadAfterLostConfirmation(page, attempts, quoteRequests) {
  await page.goto(origin + '/products/orbit-credit-eur-20');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).click();
  await page.waitForURL(origin + '/cart');
  const orbitCover = 'img[src="/images/orbit-store-credit.webp"]';
  await page.getByRole('region', { name: 'Shopping cart' }).locator(orbitCover).waitFor();
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await page.route('**' + checkout + '/confirm', loseCommittedConfirmation, { times: 1 });
  await page.getByRole('button', { name: 'Confirm purchase' }).click();
  await page.getByText('The result is uncertain.', { exact: false }).waitFor();
  const before = attempts.length;
  const beforeQuotes = quoteRequests.length;
  await page.reload();
  const review = page.getByRole('button', { name: 'I reviewed my recent orders' });
  await review.waitFor();
  assert.equal(quoteRequests.length, beforeQuotes);
  const loadedHistory = page.waitForResponse(
    (response) => response.url().endsWith(orders) && response.status() === 200,
  );
  await review.click();
  await page.getByText('Your cart is empty.', { exact: true }).waitFor();
  assert.equal((await (await loadedHistory).json()).data.items.length, 2);
  assert.equal(attempts.length, before);
  await page.getByRole('link', { name: 'My orders', exact: true }).click();
  const orbitOrder = page.locator('article').filter({ hasText: 'Orbit Store Credit EUR 20' });
  await orbitOrder.locator(orbitCover).waitFor();
  await orbitOrder.getByRole('link', { name: /^View order #/u }).click();
  await page.waitForURL((url) => /^\/orders\/[^/]+$/u.test(url.pathname));
  await page.getByRole('heading', { name: /^Order #/u, level: 1 }).waitFor();
  await page.locator(orbitCover).waitFor();
}

async function verify() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 980 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  const attempts = [];
  const quoteRequests = [];
  const checkoutReads = [];
  const keyRequests = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === checkout + '/confirm') {
      attempts.push({ key: request.headers()['idempotency-key'], payload: request.postData() });
    } else if (path === checkout + '/quote') {
      quoteRequests.push(path);
    } else if (path === orders) {
      checkoutReads.push(path);
    } else if (path.startsWith(orders + '/') && path.endsWith('/keys')) {
      keyRequests.push(path);
    }
  });

  const unauthenticated = await context.request.get(origin + orders);
  assert.equal(unauthenticated.status(), 401);
  await page.goto(origin + product);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).click();
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  await page.waitForURL(/\/login\?returnTo=%2Fcheckout/u);
  await page.getByRole('link', { name: 'Create account' }).click();
  const releaseQuote = Promise.withResolvers();
  await page.route(
    '**' + checkout + '/quote',
    async (route) => {
      await releaseQuote.promise;
      await route.continue();
    },
    { times: 1 },
  );
  await signUp(page);
  await page.waitForURL(origin + '/checkout');
  assert.equal(await page.locator('a[data-visible][href="/cart"]').count(), 0);
  await page.getByRole('heading', { name: 'Checkout', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Purchase summary' }).waitFor();
  await page
    .getByText('Preparing your quote…')
    .waitFor({ timeout: 10_000 })
    .catch(async () => {
      const alerts = await page.getByRole('alert').allTextContents();
      throw new Error(
        'Checkout quote did not enter its loading state. Alerts: ' + alerts.join(' | '),
      );
    });
  releaseQuote.resolve();
  const confirm = page.getByRole('button', { name: 'Confirm purchase' });
  await confirm.waitFor();
  assert.equal(quoteRequests.length, 1);
  assert.equal(checkoutReads.length, 1);
  assert.equal(attempts.length, 0);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.getByRole('radio', { name: 'Simulate decline' }).check();
  await page.getByRole('radio', { name: 'Simulate success' }).check();
  assert.equal(quoteRequests.length, 1);
  assert.equal(
    (
      await context.request.post(origin + checkout + '/quote', {
        headers: { Origin: origin },
        data: {},
      })
    ).status(),
    403,
  );

  assert.equal(await page.evaluate((name) => localStorage.getItem(name), draftStorage), null);
  const cart = await (await context.request.get(origin + '/api/v1/cart')).json();
  const session = await (await context.request.get(origin + '/api/v1/auth/me')).json();
  const cartLine = origin + '/api/v1/cart/items/' + cart.items[0].offerId;
  const changeQuantity = (quantity) =>
    context.request.patch(cartLine, {
      headers: { Origin: origin, 'X-CSRF-Token': session.csrfToken },
      data: { quantity },
    });
  assert.equal((await changeQuantity(2)).status(), 200);
  await confirm.click();
  await page.getByText('Your cart changed.', { exact: false }).waitFor();
  assert.equal((await changeQuantity(1)).status(), 200);
  assert.equal(quoteRequests.length, 1);
  await page.getByRole('button', { name: 'Prepare a new quote' }).click();
  await confirm.waitFor();
  assert.equal(quoteRequests.length, 2);
  await verifyLayout(page, 'checkout');

  await page.getByRole('radio', { name: 'Simulate decline' }).check();
  await confirm.click();
  await page.getByText('Payment declined', { exact: true }).waitFor();
  await verifyLayout(page, 'payment-declined');
  const afterDecline = await context.request.get(origin + '/api/v1/cart');
  assert.equal((await afterDecline.json()).quantity, 1);

  await page.getByRole('radio', { name: 'Simulate success' }).check();
  await page.route('**' + checkout + '/confirm', loseCommittedConfirmation, { times: 1 });
  await confirm.click();
  await page.getByText('The result is uncertain.', { exact: false }).waitFor();
  await page.getByRole('link', { name: 'My orders', exact: true }).click();
  const orderLink = page.getByRole('link', { name: /^View order #/u });
  await orderLink.waitFor();
  assert.equal(await page.locator('a[data-visible][href="/cart"]').count(), 0);
  await verifyLayout(page, 'my-orders');
  await page.goBack();
  await page.getByRole('button', { name: 'Retry confirmation' }).click();
  await page.getByRole('heading', { name: 'Thank you for your purchase' }).waitFor();
  assert.equal(await page.locator('a[data-visible][href="/cart"]').count(), 0);
  assert.equal(attempts.length, 4);
  assert.notEqual(attempts[1].key, attempts[2].key);
  assert.ok(attempts[2].key === attempts[3].key && attempts[2].payload === attempts[3].payload);

  await verifyLayout(page, 'purchase-completed');
  const orderID = new URL(page.url()).pathname.split('/').at(-1);
  const ordinary = await (await context.request.get(origin + orders + '/' + orderID)).json();
  assert.ok(ordinary.data.items.every((line) => !('value' in line) && !('keys' in line)));
  assert.equal(await page.locator('code').count(), 0);
  assert.equal(keyRequests.length, 0);
  const keysReply = page.waitForResponse((response) =>
    response.url().endsWith(orders + '/' + orderID + '/keys'),
  );
  await page.getByRole('button', { name: 'Reveal purchased keys' }).click();
  assert.match((await keysReply).headers()['cache-control'], /no-store/u);
  await verifyKeyCopy(page);
  await page.getByRole('button', { name: 'Hide purchased keys' }).click();
  assert.equal(await page.locator('code').count(), 0);

  await page.getByRole('link', { name: 'My orders', exact: true }).click();
  await orderLink.waitFor();
  assert.equal(await orderLink.count(), 1);
  await orderLink.click();
  await page.getByRole('heading', { name: /^Order #/u }).waitFor();
  await verifyLayout(page, 'order-details');
  await verifyLongKeys(page, orderID, ordinary);
  const orderURL = new URL(page.url());
  assert.equal(await page.locator('code').count(), 0);
  await verifyReloadAfterLostConfirmation(page, attempts, quoteRequests);
  await page.goto(orderURL.href);
  await page.getByRole('button', { name: 'Reveal purchased keys' }).click();
  await page.getByRole('button', { name: /^Copy key 1 for /u }).waitFor();
  const other = await context.newPage();
  await other.goto(origin + '/register');
  await signUp(other);
  await other.waitForURL(origin + '/');
  await page.getByRole('heading', { name: 'Order not found.' }).waitFor();
  assert.equal(await page.locator('code').count(), 0);
  const foreign = await Promise.all(
    ['', '/keys'].map((suffix) => context.request.get(origin + orders + '/' + orderID + suffix)),
  );
  assert.ok(foreign.every((response) => response.status() === 404));
  await other.goto(origin + orderURL.pathname);
  await other.getByRole('heading', { name: 'Order not found.' }).waitFor();
  assert.deepEqual(errors, []);
  await context.close();
  console.log(
    `${mode}: one automatic quote after guest merge, explicit renewal, decline, replay and reload recovery, success-page keys, cross-tab isolation and four responsive widths passed.`,
  );
}

try {
  await verify();
} finally {
  await browser.close();
}
