import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { requireLoopbackOrigin } from './browser-test-origin.mjs';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
const target = requireLoopbackOrigin(origin);
assert.ok(target.protocol === 'https:' && target.hostname === 'localhost');
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch();
const cartAPI = '/api/v1/cart';
const authAPI = '/api/v1/auth';
const preview = '**' + cartAPI + '/preview';
const edit = '**' + cartAPI + '/items/*';
const firstProduct = 'Neon Harbor Standard';
const secondProduct = 'Orbit Store Credit EUR 20';
const guestStorage = 'marketplace-guest-cart';
const password = randomUUID();
const timeout = { timeout: 8000 };

function row(page, name) {
  const item = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) });
  return {
    item,
    plus: item.getByRole('button', { name: /Increase quantity/ }),
    minus: item.getByRole('button', { name: /Decrease quantity/ }),
    remove: item.getByRole('button', { name: /Remove/ }),
    count: (quantity) => item.getByText(String(quantity), { exact: true }).waitFor(timeout),
  };
}

async function add(page, slug, count) {
  await page.goto(origin + '/products/' + slug);
  const button = page.getByRole('button', { name: 'Add to cart', exact: true });
  const before = await button.boundingBox();
  assert.ok(before);
  const hold = await holdRequest(page, preview);
  await button.click();
  try {
    await hold.request;
    await button.locator('xpath=self::*[@aria-busy="true"]').waitFor(timeout);
    assert.deepEqual(await button.boundingBox(), before);
  } finally {
    hold.release();
  }
  await page
    .getByRole('link', { name: `Cart, ${count} item${count === 1 ? '' : 's'}` })
    .waitFor(timeout);
  assert.deepEqual(await button.boundingBox(), before);
}

async function holdRequest(page, pattern) {
  const arrived = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(
    pattern,
    async (route) => {
      arrived.resolve(route.request());
      await release.promise;
      await route.continue();
    },
    { times: 1 },
  );
  return { request: arrived.promise, release: release.resolve };
}

async function summary(page) {
  const panel = page.getByRole('complementary', { name: 'Order summary' });
  const button = panel.getByRole('button', { name: 'Continue to checkout' });
  assert.equal(await button.isEnabled(), true);
  assert.equal(await panel.getByText(/remove unavailable items to continue/i).count(), 0);
  const [panelBox, buttonBox] = await Promise.all([panel.boundingBox(), button.boundingBox()]);
  assert.ok(panelBox && buttonBox);
  return { panelBox, buttonBox, text: await panel.innerText() };
}

async function waitForControls(active) {
  await active.item.locator('xpath=self::*[@aria-busy="false"]').waitFor(timeout);
}

async function guestEdits(page) {
  await add(page, 'neon-harbor-steam-global', 1);
  await add(page, 'orbit-credit-eur-20', 2);
  await page.goto(origin + '/cart');
  const first = row(page, firstProduct);
  const second = row(page, secondProduct);
  await second.count(1);
  const initial = await summary(page);
  const hold = await holdRequest(page, preview);
  await first.plus.click();
  try {
    await hold.request;
    assert.equal(await first.plus.isDisabled(), true);
    assert.equal(await second.remove.isEnabled(), true);
    await first.count(1);
    assert.deepEqual(await summary(page), initial);
  } finally {
    hold.release();
  }
  await first.count(2);
  await waitForControls(first);
  const updated = await summary(page);
  assert.deepEqual(updated.panelBox, initial.panelBox);
  assert.deepEqual(updated.buttonBox, initial.buttonBox);
  assert.notEqual(updated.text, initial.text);
  await page.route(preview, (route) => route.abort(), { times: 1 });
  await first.minus.click();
  await first.item.getByRole('alert').waitFor(timeout);
  await first.count(2);
  assert.equal(await second.remove.isEnabled(), true);
  await summary(page);
  await first.minus.click();
  await first.count(1);
  assert.deepEqual(await summary(page), initial);

  // Reopen a guest cart saved when more units were available.
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key));
    stored.items[0].quantity = 3;
    localStorage.setItem(key, JSON.stringify(stored));
  }, guestStorage);
  await page.reload();
  await first.item.getByText('Not enough units in stock.').waitFor(timeout);
  const checkout = page.getByRole('button', { name: 'Continue to checkout' });
  assert.equal(await checkout.isDisabled(), true);
  assert.equal(await page.getByText(/remove unavailable items to continue/i).isVisible(), true);
  await first.minus.click();
  await first.count(2);
  await first.minus.click();
  await first.count(1);
  assert.deepEqual(await summary(page), initial);
}

async function register(page, email) {
  await page.goto(origin + '/register?returnTo=%2Fcart');
  assert.equal(
    (await page.context().cookies()).some(({ name }) => name === '__Host-session'),
    false,
  );
  await page.getByRole('textbox', { name: 'Display name' }).fill('QA Buyer');
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  const registered = page.waitForResponse(
    (response) => response.url().endsWith(authAPI + '/register'),
    timeout,
  );
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  const response = await registered;
  assert.equal(response.status(), 201);
  assert.equal(await response.request().headerValue('origin'), origin);
  assert.equal(await response.request().headerValue('x-csrf-token'), null);
  const cookie = (await page.context().cookies()).find(({ name }) => name === '__Host-session');
  assert.ok(cookie?.secure && cookie.httpOnly && cookie.sameSite === 'Lax' && cookie.path === '/');
  await page.waitForURL(origin + '/cart');
}

async function accountEdits(page) {
  const first = row(page, firstProduct);
  const second = row(page, secondProduct);
  await second.count(1);
  const initial = await summary(page);
  const hold = await holdRequest(page, edit);
  const writes = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith(cartAPI + '/items/')) {
      writes.push(request.method());
    }
  });
  await first.plus.click();
  try {
    assert.equal((await hold.request).postDataJSON().quantity, 2);
    await first.plus.evaluate((button) => button.click());
    assert.equal(await second.remove.isEnabled(), true);
    await second.remove.click();
    assert.deepEqual(writes, ['PATCH']);
    await first.count(1);
    await second.count(1);
    assert.deepEqual(await summary(page), initial);
  } finally {
    hold.release();
  }
  await first.count(2);
  await second.item.waitFor({ state: 'detached', ...timeout });
  assert.deepEqual(writes, ['PATCH', 'DELETE']);
  const updated = await summary(page);
  assert.deepEqual(updated.panelBox, initial.panelBox);
  assert.deepEqual(updated.buttonBox, initial.buttonBox);
  await first.minus.click();
  await first.count(1);
  await waitForControls(first);
  const committed = await summary(page);
  await page.route(
    edit,
    async (route) => {
      const response = await route.fetch({ postData: { quantity: 3 } });
      assert.equal(response.status(), 409);
      assert.equal((await response.json()).error.code, 'CART_OFFER_UNAVAILABLE');
      await route.fulfill({ response });
    },
    { times: 1 },
  );
  await first.plus.click();
  await first.item.getByRole('alert').waitFor(timeout);
  await first.count(1);
  assert.deepEqual(await summary(page), committed);
}

async function csrfProtection(page, email) {
  const session = await page.request.get(origin + authAPI + '/me');
  assert.equal(session.status(), 200);
  const { csrfToken } = await session.json();
  const logout = origin + authAPI + '/logout';
  const rejectedHeaders = [
    { Origin: origin },
    { Origin: origin, 'X-CSRF-Token': 'wrong' },
    { Origin: 'https://other.invalid', 'X-CSRF-Token': csrfToken },
  ];
  await Promise.all(
    rejectedHeaders.map(async (headers) => {
      const denied = await page.request.post(logout, { headers });
      assert.equal(denied.status(), 403);
      assert.equal((await denied.json()).error.code, 'CSRF_VALIDATION_FAILED');
    }),
  );
  await page.locator('header summary[aria-label="Account"]').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('link', { name: 'Sign in' }).waitFor(timeout);
  assert.equal(
    (
      await page.request.post(logout, { headers: { Origin: origin, 'X-CSRF-Token': csrfToken } })
    ).status(),
    401,
  );
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).waitFor(timeout);
  assert.equal(
    (
      await page.request.post(logout, { headers: { Origin: origin, 'X-CSRF-Token': csrfToken } })
    ).status(),
    403,
  );
}

try {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  const email = `qa-${randomUUID()}@example.invalid`;
  await guestEdits(page);
  await register(page, email);
  await accountEdits(page);
  await csrfProtection(page, email);
  await context.close();
  console.log(
    'Production HTTPS cart edits, stable summary, rejected stock change, secure registration, login and CSRF regressions passed.',
  );
} finally {
  await browser.close();
}
