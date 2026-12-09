import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { requireLoopbackOrigin } from './browser-test-origin.mjs';

const [origin, playwrightModule, buildMode = 'production'] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
requireLoopbackOrigin(origin);
assert.ok(['production', 'development'].includes(buildMode));
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch();
const api = '/api/v1/auth/';
const sessionPath = api + 'me';
const isSession = (entry) => new URL(entry.url()).pathname === sessionPath;
const account = (page) => page.locator('header summary[aria-label="Account"]');
const email = () => `buyer-${randomUUID()}@example.invalid`;
const password = `  ? ${randomUUID()}  `;

function observeSession(page) {
  let started = 0;
  const reads = [];
  const failed = [];
  page.on('request', (request) => {
    if (isSession(request)) {
      started++;
    }
  });
  page.on('response', (response) => {
    if (isSession(response)) {
      reads.push(response.status());
    }
  });
  page.on('requestfailed', (request) => {
    if (isSession(request)) {
      failed.push(request.failure()?.errorText);
    }
  });
  return {
    take(expected, label) {
      assert.deepEqual(reads.splice(0), expected, label);
      if (expected.length === 0) {
        assert.equal(started, 0, label);
      }
      started = 0;
    },
    checkStartup(label) {
      if (buildMode === 'production') {
        assert.deepEqual(failed, [], label);
      } else {
        assert.ok(
          failed.every((error) => error === 'net::ERR_ABORTED'),
          label,
        );
      }
      return failed.splice(0).length;
    },
    expectCancellation(label) {
      assert.deepEqual(failed.splice(0), ['net::ERR_ABORTED'], label);
    },
  };
}

async function showIdentity(page, name) {
  const control = account(page);
  await control.waitFor();
  const disclosure = control.locator('..');
  if ((await disclosure.getAttribute('open')) === null) {
    await control.click();
  }
  await disclosure.getByText('Signed in as', { exact: true }).waitFor();
  await disclosure.getByText(name, { exact: true }).waitFor();
}

async function verifyAccountDropdown(page, name, width) {
  const control = account(page);
  const menu = control.locator('..');
  const orders = menu.getByRole('link', { name: 'My orders', exact: true });
  const signOut = menu.getByRole('button', { name: 'Sign out', exact: true });
  const triggerBackground = () =>
    control.evaluate((target) => getComputedStyle(target).backgroundColor);
  await showIdentity(page, name);
  const expanded = await triggerBackground();
  const triggerBox = await control.boundingBox();
  const [linkBox, buttonBox] = await Promise.all([orders.boundingBox(), signOut.boundingBox()]);
  assert.ok(linkBox && buttonBox);
  assert.equal(linkBox.x, buttonBox.x);
  assert.equal(linkBox.width, buttonBox.width);
  if (width >= 600) {
    const idle = await orders.evaluate((target) => getComputedStyle(target).backgroundColor);
    await orders.hover();
    assert.notEqual(
      await orders.evaluate((target) => getComputedStyle(target).backgroundColor),
      idle,
    );
  }

  await control.press('Tab');
  assert.ok(
    await orders.evaluate(
      (target) =>
        target.matches(':focus-visible') && getComputedStyle(target).outlineStyle !== 'none',
    ),
  );
  await orders.press('Tab');
  assert.ok(await signOut.evaluate((target) => target === document.activeElement));
  await signOut.press('Escape');
  assert.equal(await menu.getAttribute('open'), null);
  assert.ok(await control.evaluate((target) => target === document.activeElement));
  await page.mouse.move(1, 1);
  assert.notEqual(await triggerBackground(), expanded);
  assert.deepEqual(await control.boundingBox(), triggerBox);

  if (width < 600) {
    await page.setViewportSize({ width: 320, height: 900 });
  }
  await control.press('Enter');
  const panel = await menu.locator(':scope > div').boundingBox();
  const viewport = page.viewportSize();
  assert.ok(panel && viewport && panel.x >= 0 && panel.x + panel.width <= viewport.width);
  if (width < 600) {
    await page.touchscreen.tap(2, 2);
    await page.setViewportSize({ width, height: 900 });
  } else {
    await page.mouse.click(2, 2);
  }
  assert.equal(await menu.getAttribute('open'), null);

  const previous = page.url();
  await control.click();
  await orders.click();
  await page.waitForURL(origin + '/orders');
  await page.getByRole('heading', { name: 'My orders', exact: true }).waitFor();
  await page.goBack();
  await page.waitForURL(previous);
  assert.equal(await menu.getAttribute('open'), null);
}

async function visitAuthRoutes(page) {
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Create account' }).click();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('heading', { name: 'Sign in' }).waitFor();
}

async function fill(page, address) {
  await page.getByRole('textbox', { name: 'Email' }).fill(address);
  await page.getByLabel('Password', { exact: true }).fill(password);
}

async function register(page, address, name) {
  await page.getByRole('textbox', { name: 'Display name' }).fill(name);
  await fill(page, address);
  await page.getByLabel('Confirm password', { exact: true }).fill('invalid confirmation');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByText('The passwords must match.').waitFor();
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  assert.equal(await page.getByLabel('Password', { exact: true }).getAttribute('type'), 'text');
  await page.getByRole('button', { name: 'Hide password', exact: true }).click();
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  const response = page.waitForResponse((entry) => entry.url().endsWith(api + 'register'));
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  const created = await response;
  assert.equal(created.status(), 201);
  return created.json();
}

async function session(request) {
  const response = await request.get(origin + api + 'me');
  assert.equal(response.status(), 200);
  assert.equal(response.headers()['cache-control'], 'no-store');
  return response.json();
}

async function verify(width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    hasTouch: width < 600,
  });
  const page = await context.newPage();
  const second = await context.newPage();
  const firstReads = observeSession(page);
  const secondReads = observeSession(second);
  const address = email();
  const name = 'Fictional Buyer';
  const catalog = '/products?q=Neon&platform=steam&sort=price-asc&pageSize=3';

  try {
    await page.goto(origin + catalog);
    const cart = page.getByRole('link', { name: 'Cart', exact: true });
    const signIn = page.getByRole('link', { name: 'Sign in' });
    await signIn.waitFor();
    firstReads.take([401], 'cold signed-out load');
    let startupCancellations = firstReads.checkStartup('cold signed-out load cancellation');
    assert.equal(await cart.getAttribute('href'), '/cart');
    assert.ok((await cart.boundingBox()).x < (await signIn.boundingBox()).x);
    await signIn.click();
    await page.getByRole('link', { name: 'Create account' }).click();
    firstReads.take([], 'fresh signed-out route transitions');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const created = await register(page, address, name);
    await page.waitForURL(origin + catalog);
    await account(page).waitFor();
    firstReads.take([], 'registration writes session cache');
    const [cookie] = await context.cookies();
    assert.equal(cookie.name, 'marketplace-dev-session');
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.sameSite, 'Lax');
    assert.equal(cookie.secure, false);
    assert.ok(!JSON.stringify(created).includes(cookie.value));

    await page.reload();
    await showIdentity(page, name);
    firstReads.take([200], 'authenticated full reload');
    startupCancellations += firstReads.checkStartup('authenticated full reload cancellation');
    await verifyAccountDropdown(page, name, width);
    firstReads.take([], 'account disclosure and My orders navigation reuse the fresh session');
    const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
    await navigation.getByRole('link', { name: 'Marketplace' }).click();
    await navigation.getByRole('link', { name: 'Catalog' }).click();
    await page.waitForURL(origin + '/products');
    await account(page).waitFor();
    firstReads.take([], 'fresh authenticated route transitions');
    await second.goto(origin);
    await showIdentity(second, name);
    secondReads.take([200], 'cold authenticated tab');
    startupCancellations += secondReads.checkStartup('cold authenticated tab cancellation');
    assert.ok(JSON.stringify(await session(second.request)) === JSON.stringify(created));
    const malformedCsrf = await page.request.post(origin + api + 'logout', {
      headers: { Origin: origin, 'X-CSRF-Token': 'invalid' },
    });
    assert.equal(malformedCsrf.status(), 403);
    const untrusted = await page.request.post(origin + api + 'login', {
      headers: { Origin: 'https://other.invalid' },
      data: { email: address, password },
    });
    assert.equal(untrusted.status(), 403);

    await second.goto(origin + '/login?returnTo=%2F%2Fother.invalid');
    await second.getByText('Signed in as ' + name).waitFor();
    secondReads.take([200], 'direct login page full load');
    startupCancellations += secondReads.checkStartup('direct login page cancellation');
    await fill(second, address);
    await second.getByLabel('Password', { exact: true }).fill('wrong but long enough');
    await second.getByRole('button', { name: 'Sign in' }).click();
    await second.getByText('The email or password is incorrect.').waitFor();
    await fill(second, address);
    const refreshed = page.waitForResponse(
      (response) => new URL(response.url()).pathname === sessionPath,
    );
    await second.getByRole('button', { name: 'Sign in' }).click();
    await second.waitForURL(origin + '/');
    await account(second).waitFor();
    secondReads.take([], 'login writes session cache');
    assert.equal((await refreshed).status(), 200);
    firstReads.take([200], 'login is reconciled in the other tab');
    const rotated = await session(second.request);
    assert.equal(rotated.user.id, created.user.id);
    assert.ok(rotated.csrfToken !== created.csrfToken);

    const snapshotReady = Promise.withResolvers();
    const releaseSnapshot = Promise.withResolvers();
    const snapshotFinished = Promise.withResolvers();
    await second.route(
      '**' + sessionPath,
      async (route) => {
        try {
          const snapshot = await route.fetch({ timeout: 10_000 });
          snapshotReady.resolve(snapshot.status());
          await releaseSnapshot.promise;
          await route.fulfill({ response: snapshot }).catch(() => undefined);
        } catch (error) {
          snapshotReady.reject(error);
        } finally {
          snapshotFinished.resolve();
        }
      },
      { times: 1 },
    );
    await second.bringToFront();
    const staleRead = second.waitForRequest(isSession, { timeout: 10_000 });
    await second.clock.setFixedTime(new Date(Date.now() + 31_000));
    await second.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true })),
    );
    await staleRead;
    assert.equal(await snapshotReady.promise, 200);

    await page.goto(origin + '/register');
    await page.getByText('Signed in as ' + name).waitFor();
    firstReads.take([200], 'direct registration page full load');
    const changed = await register(page, email(), 'Another Buyer');
    await page.waitForURL(origin + '/');
    await account(page).waitFor();
    firstReads.take([], 'account switch writes session cache');
    assert.notEqual(changed.user.id, created.user.id);
    await showIdentity(second, 'Another Buyer');
    releaseSnapshot.resolve();
    await snapshotFinished.promise;
    await showIdentity(second, 'Another Buyer');
    secondReads.take([200], 'account switch is reconciled in the other tab');
    secondReads.expectCancellation('obsolete in-flight session read was cancelled');

    await page.bringToFront();
    await page.route('**' + sessionPath, (route) => route.abort());
    await page.reload();
    await account(page).click();
    await page.getByText('Account status is unavailable.').waitFor();
    const recovered = page.waitForResponse(
      (response) => new URL(response.url()).pathname === sessionPath && response.status() === 200,
    );
    await page.unroute('**' + sessionPath);
    const retry = page.getByRole('button', { name: 'Retry account check' });
    // Focus revalidation can recover the session before the retry button is clicked.
    await Promise.race([recovered, retry.click({ timeout: 3000 }).catch(() => recovered)]);
    await recovered;
    await showIdentity(page, 'Another Buyer');
    firstReads.take([200], 'authoritative session recovery after network failure');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await signIn.waitFor();
    await second.getByRole('link', { name: 'Sign in' }).waitFor();
    secondReads.take([401], 'logout is reconciled in the other tab');
    await visitAuthRoutes(page);
    firstReads.take([], 'logout and fresh signed-out auth navigation');

    await fill(page, address);
    const signedIn = second.waitForResponse(
      (response) => new URL(response.url()).pathname === sessionPath,
    );
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(origin + '/');
    await showIdentity(second, name);
    assert.equal((await signedIn).status(), 200);
    firstReads.take([], 'sign-in after logout writes session cache');
    secondReads.take([200], 'login from signed-out state reconciles in the other tab');

    const { csrfToken } = await session(second.request);
    const revoked = await second.request.post(origin + api + 'logout', {
      headers: { Origin: origin, 'X-CSRF-Token': csrfToken },
    });
    assert.equal(revoked.status(), 204);
    await second.bringToFront();
    await second.clock.setFixedTime(new Date(Date.now() + 62_000));
    await second.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true })),
    );
    await second.getByRole('link', { name: 'Sign in' }).waitFor();
    secondReads.take([401], 'stale focus detects externally revoked session');
    assert.deepEqual(
      await page.evaluate(() => [localStorage.length, sessionStorage.length]),
      [0, 0],
    );
    console.log(
      `${buildMode} ${width}px: session response counts passed (${startupCancellations} observed startup cancellations).`,
    );
  } finally {
    await context.close();
  }
}

try {
  await verify(390);
  await verify(1440);
  console.log(
    'Live buyer registration, login, logout, refresh, multi-tab recovery and account switching passed.',
  );
} finally {
  await browser.close();
}
