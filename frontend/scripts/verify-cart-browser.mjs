import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [origin, playwrightModule, output] = process.argv.slice(2);
assert.ok(origin && playwrightModule && output);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch();
const api = '/api/v1/cart';
const product = '/products/neon-harbor-steam-global';
const pendingStorage = 'marketplace-cart-operation';
const guestStorage = 'marketplace-guest-cart';
const authMe = '/api/v1/auth/me';
const password = 'Synthetic buyer password';
const close = { timeout: 10_000 };

function cartLink(page, count) {
  const name = count === 0 ? 'Cart' : `Cart, ${count} item${count === 1 ? '' : 's'}`;
  return page.getByRole('link', { name, exact: true });
}

async function signUp(page, name, address) {
  await page.getByRole('textbox', { name: 'Display name' }).fill(name);
  await page.getByRole('textbox', { name: 'Email' }).fill(address);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
}

async function signOut(page) {
  await page.locator('header summary').click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('link', { name: 'Sign in' }).waitFor();
}

async function capture(page, width) {
  await page.setViewportSize({ width, height: 980 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await page.getByRole('button', { name: 'Continue to checkout' }).isEnabled(), true);
  await page.screenshot({ path: join(output, `cart-${width}.png`), fullPage: true });
}

async function loseCommittedEdit(route) {
  assert.equal((await route.fetch()).status(), 200);
  await route.abort();
}

async function verify() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  const page = await context.newPage();
  const primaryReads = [];
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === api || path === api + '/preview' || path === authMe) {
      primaryReads.push(path);
    }
  });
  const address = `cart-${randomUUID()}@example.invalid`;
  const other = `cart-${randomUUID()}@example.invalid`;

  const add = page.getByRole('button', { name: 'Add to cart' });
  await page.goto(origin + product);
  await add.click();
  await cartLink(page, 1).waitFor();
  assert.deepEqual(primaryReads, [authMe, api + '/preview']);
  await cartLink(page, 1).click();
  await page.getByText('Sold by Aurora Keys').waitFor();
  assert.deepEqual(primaryReads, [authMe, api + '/preview']);
  await page.getByRole('button', { name: /Increase quantity/ }).click();
  await cartLink(page, 2).waitFor();
  await page.reload();
  await cartLink(page, 2).waitFor();
  await page.getByText('Sold by Aurora Keys').waitFor();
  const guest = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), guestStorage);
  assert.equal(guest.items[0].quantity, 2);
  assert.deepEqual(Object.keys(guest.items[0]).sort(), ['offerId', 'quantity']);

  const peer = await context.newPage();
  await peer.goto(origin + '/cart');
  await cartLink(peer, 2).waitFor();
  const firstMerge = Promise.withResolvers();
  await context.route(
    '**' + api + '/merge',
    async (route) => {
      try {
        const reply = await route.fetch();
        assert.equal(reply.status(), 200);
        firstMerge.resolve({
          key: route.request().headers()['idempotency-key'],
          body: route.request().postDataJSON(),
        });
        await route.abort();
      } catch (error) {
        firstMerge.reject(error);
      }
    },
    { times: 1 },
  );
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Create account' }).click();
  await signUp(page, 'Synthetic Buyer', address);
  const original = await firstMerge.promise;
  assert.ok(original.key);
  await page.waitForURL(origin + '/cart');
  await page.getByRole('button', { name: 'Retry cart change' }).waitFor();
  assert.equal(primaryReads.filter((path) => path === api).length, 0);
  await page.reload();
  await peer.getByRole('button', { name: 'Retry cart change' }).waitFor();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), pendingStorage);
  assert.equal(saved.key, original.key);
  assert.deepEqual({ items: saved.items }, original.body);

  await signOut(page);
  await page.goto(origin + '/register?returnTo=%2Fcart');
  await signUp(page, 'Other Buyer', other);
  await page.waitForURL(origin + '/cart');
  await page
    .getByText('Sign in to the account that started this cart change to resolve it.')
    .waitFor();
  assert.equal(await page.getByRole('button', { name: 'Retry cart change' }).count(), 0);
  assert.equal(await page.getByText('Sold by Aurora Keys').count(), 0);
  await signOut(page);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill(address);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(origin + '/cart');
  const retryResponse = page.waitForResponse(
    (response) => response.url().endsWith(api + '/merge'),
    close,
  );
  await page.getByRole('button', { name: 'Retry cart change' }).click();
  const replay = await retryResponse;
  assert.equal(replay.status(), 200);
  const outcome = await replay.json();
  assert.equal(outcome.replayed, true);
  assert.equal(outcome.cart.quantity, 2);
  assert.equal(replay.request().headers()['idempotency-key'], original.key);
  assert.deepEqual(replay.request().postDataJSON(), original.body);
  await cartLink(page, 2).waitFor();
  await cartLink(peer, 2).waitFor();
  assert.equal(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).items.length, guestStorage),
    0,
  );

  await page.goto(origin + product);
  const purchase = page.getByRole('complementary', { name: 'Selected offer' });
  await purchase.getByText('2 in your cart').waitFor();
  await purchase.getByText('2 available').waitFor();
  assert.equal(await add.isDisabled(), true);
  const relay = page.getByRole('radio', { name: /Relay Digital/ });
  await relay.press('Space');
  assert.equal(await relay.isChecked(), true);
  await add.click();
  await purchase.getByText('1 in your cart').waitFor();
  assert.equal(await add.isDisabled(), true);
  await cartLink(page, 3).click();
  await page.getByText('Sold by Relay Digital').waitFor();
  await capture(page, 390);
  await capture(page, 768);
  await capture(page, 1440);
  await capture(page, 1920);
  await signOut(page);
  await cartLink(page, 0).waitFor();
  assert.equal(await page.getByText('Sold by Relay Digital').count(), 0);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill(address);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await cartLink(page, 3).waitFor();
  await page.getByText('Sold by Relay Digital').waitFor();
  const signedIn = await page.request.get(origin + authMe);
  const { csrfToken } = await signedIn.json();
  const missingCSRF = await page.request.delete(origin + api + '/items', {
    headers: { Origin: origin },
  });
  assert.equal(missingCSRF.status(), 403);
  const wrongOrigin = await page.request.delete(origin + api + '/items', {
    headers: { Origin: 'https://other.invalid', 'X-CSRF-Token': csrfToken },
  });
  assert.equal(wrongOrigin.status(), 403);
  await page.route('**' + api + '/items/*', loseCommittedEdit, { times: 1 });
  await page
    .getByRole('button', { name: /Decrease quantity/ })
    .first()
    .click();
  await cartLink(page, 2).waitFor();
  await page.route('**' + api + '/items/*', loseCommittedEdit, { times: 1 });
  await page
    .getByRole('button', { name: /Remove/ })
    .last()
    .click();
  await cartLink(page, 1).waitFor();
  await page.getByRole('button', { name: 'Clear cart' }).click();
  await page.getByRole('heading', { name: 'Your cart is empty.', level: 1 }).waitFor();
  const browse = page.getByRole('link', { name: 'Continue shopping' });
  assert.equal(await browse.count(), 1);
  assert.equal(await browse.getAttribute('href'), '/products');
  assert.equal(await browse.evaluate((link) => getComputedStyle(link).textDecorationLine), 'none');
  await signOut(page);
  await cartLink(page, 0).waitFor();
  assert.equal(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).items.length, guestStorage),
    0,
  );
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), pendingStorage), null);
  await browse.press('Enter');
  await page.waitForURL(origin + '/products');
  assert.deepEqual(errors, []);
  await context.close();
}

try {
  await mkdir(output, { recursive: true });
  await verify();
  console.log(
    'Live cart, responsive screenshots, protected writes, lost merge replay and ambiguous PATCH/DELETE reconciliation passed.',
  );
} finally {
  await browser.close();
}
