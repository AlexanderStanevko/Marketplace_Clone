import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { requireLoopbackOrigin } from './browser-test-origin.mjs';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
requireLoopbackOrigin(origin);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const browser = await (playwright.default ?? playwright).chromium.launch();
const cartPath = '/cart';
const productPath = '/products/neon-harbor-steam-global';
const primary = (page) => page.locator('header a[href="/cart"]');
const floating = (page) => page.locator('a[data-visible][href="/cart"]');

async function scrollPastHeader(page) {
  await page.waitForFunction(() => {
    const cart = document.querySelector('header a[href="/cart"]')?.getBoundingClientRect();
    if (cart && cart.bottom < 0) {
      return true;
    }
    if (
      cart &&
      document.documentElement.scrollHeight - innerHeight > window.scrollY + cart.bottom
    ) {
      window.scrollTo(0, document.documentElement.scrollHeight);
    }
    return false;
  });
}

async function checkFloating(page, label, description, quantity) {
  const link = floating(page);
  await page.getByRole('link', { name: label, exact: true }).waitFor();
  await link.getByText(String(quantity), { exact: true }).waitFor();
  assert.equal(await link.getAttribute('aria-description'), description);
  assert.equal(await link.getAttribute('inert'), null);
  assert.ok(
    await link.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }),
  );
}

async function verifyViewportEdge(page, label, description, quantity) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await floating(page).waitFor({ state: 'hidden' });
  const edge = await primary(page).evaluate((element) => element.getBoundingClientRect().bottom);
  await page.evaluate((bottom) => window.scrollTo(0, Math.floor(bottom) - 1), edge);
  assert.equal(await floating(page).getAttribute('data-visible'), 'false');
  await page.evaluate((bottom) => window.scrollTo(0, Math.ceil(bottom) + 1), edge);
  await checkFloating(page, label, description, quantity);
}

async function verifyPalette(page) {
  await page.mouse.move(0, 0);
  assert.ok(
    await floating(page).evaluate((element) => {
      const badge = element.querySelector('span');
      const surface = getComputedStyle(element);
      const badgeStyle = getComputedStyle(badge);
      const luminances = [surface.backgroundColor, surface.color, badgeStyle.color].map((color) => {
        const [red, green, blue] = color
          .match(/\d+/gu)
          .slice(0, 3)
          .map((value) => {
            const channel = Number(value) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
        return red * 0.2126 + green * 0.7152 + blue * 0.0722;
      });
      const [background, accent, badgeText] = luminances;
      return (
        surface.color === badgeStyle.backgroundColor &&
        surface.borderTopColor === surface.color &&
        (accent + 0.05) / (background + 0.05) >= 4.5 &&
        (accent + 0.05) / (badgeText + 0.05) >= 4.5 &&
        surface.borderRadius === '50%' &&
        Number.parseFloat(surface.borderTopWidth) > 0 &&
        surface.boxShadow !== 'none'
      );
    }),
  );
}

async function verifyStaticPosition(page) {
  const link = floating(page);
  const idle = await link.boundingBox();
  await link.hover();
  assert.deepEqual(await link.boundingBox(), idle);
  await page.mouse.down();
  assert.deepEqual(await link.boundingBox(), idle);
  await page.mouse.move(0, 0);
  await page.mouse.up();
}

async function verifyPurchasePanel() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const reads = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (['/api/v1/auth/me', '/api/v1/cart/preview', '/api/v1/cart'].includes(path)) {
      reads.push(path);
    }
  });
  try {
    await page.goto(origin + productPath);
    const panel = page.getByRole('complementary', { name: 'Selected offer' });
    const add = panel.getByRole('button', { name: 'Add to cart' });
    await add.waitFor();
    assert.equal(await panel.getByText('0 in your cart', { exact: true }).count(), 0);
    const height = await panel.evaluate((element) => element.offsetHeight);
    const buttonTop = await add.evaluate((element) => element.offsetTop);
    await add.click();
    await panel.getByText('1 in your cart', { exact: true }).waitFor();
    assert.equal(await panel.evaluate((element) => element.offsetHeight), height);
    assert.equal(await add.evaluate((element) => element.offsetTop), buttonTop);
    assert.equal(new URL(page.url()).pathname, productPath);
    assert.equal(await floating(page).getAttribute('tabindex'), '-1');
    assert.notEqual(await floating(page).getAttribute('inert'), null);

    await verifyViewportEdge(page, 'Cart', 'Cart, 1 item', 1);
    await verifyPalette(page);
    await verifyStaticPosition(page);
    assert.deepEqual(reads, ['/api/v1/auth/me', '/api/v1/cart/preview']);
    await floating(page).focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    await floating(page).waitFor({ state: 'hidden' });
    assert.equal(
      await primary(page).evaluate((element) => element === document.activeElement),
      true,
    );

    await scrollPastHeader(page);
    await checkFloating(page, 'Cart', 'Cart, 1 item', 1);
    await page.locator('footer').getByRole('link').last().focus();
    await page.keyboard.press('Tab');
    assert.equal(
      await floating(page).evaluate((element) => element.matches(':focus-visible')),
      true,
    );
    await page.keyboard.press('Enter');
    await page.waitForURL(origin + cartPath);
    await floating(page).waitFor({ state: 'detached' });
    await page.getByRole('button', { name: /Increase quantity/ }).click();
    await page.getByRole('link', { name: 'Cart, 2 items' }).waitFor();

    await page.goto(origin);
    await scrollPastHeader(page);
    await checkFloating(page, 'Cart', 'Cart, 2 items', 2);
    await page.goto(origin + '/login');
    await page.getByRole('heading', { name: 'Sign in' }).waitFor();
    assert.equal(await floating(page).count(), 0);
  } finally {
    await page.close();
  }
}

const localizations = {
  lt: {
    cart: 'Krepšelis',
    count: 'Krepšelis, 1 prekė',
    two: 'Krepšelis, 2 prekės',
    quick: 'Įdėti „Neon Harbor Standard“ į krepšelį',
    closeFilters: 'Uždaryti filtrus',
  },
  ru: {
    cart: 'Корзина',
    count: 'Корзина, 1 товар',
    two: 'Корзина, 2 товара',
    quick: 'Добавить «Neon Harbor Standard» в корзину',
    closeFilters: 'Закрыть фильтры',
  },
};

async function verifyTouch(width, language) {
  const { cart, count, two, quick, closeFilters } = localizations[language];
  const context = await browser.newContext({
    viewport: { width, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  try {
    await context.addInitScript(
      (locale) => localStorage.setItem('marketplace-language', locale),
      language,
    );
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 24, right: 7 } });
    await page.goto(origin + '/products');
    const card = page.locator('article').filter({ has: page.locator(`a[href="${productPath}"]`) });
    const add = card.getByRole('button', { name: quick });
    await add.waitFor();
    await scrollPastHeader(page);
    assert.notEqual(await floating(page).getAttribute('inert'), null);
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await add.click();
    await primary(page).getByText('1', { exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/products');
    await verifyViewportEdge(page, cart, count, 1);
    await verifyPalette(page);
    const box = await floating(page).boundingBox();
    assert.ok(box && box.width === box.height && box.width >= 52 && box.width <= 60);
    assert.ok(Math.abs(width - (box.x + box.width) - 22) <= 1);
    assert.ok(Math.abs(800 - (box.y + box.height) - 39) <= 1);
    assert.ok(
      await floating(page).evaluate((element) =>
        getComputedStyle(element)
          .transitionDuration.split(',')
          .every((duration) => duration.trim() === '0s'),
      ),
    );
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), pageHeight);
    await add.click();
    await primary(page).getByText('2', { exact: true }).waitFor();
    await scrollPastHeader(page);
    await checkFloating(page, cart, two, 2);
    await page.locator('dialog').evaluate((dialog) => dialog.showModal());
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.ok(
      await floating(page).evaluate((element) => {
        const { x, y, width: inline, height } = element.getBoundingClientRect();
        return !element.contains(document.elementFromPoint(x + inline / 2, y + height / 2));
      }),
    );
    await dialog.getByRole('button', { name: closeFilters }).click();
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() =>
      document.activeElement?.matches('button[aria-haspopup="dialog"]'),
    );
    await scrollPastHeader(page);
    await checkFloating(page, cart, two, 2);
    await floating(page).focus();
    await page.evaluate(() => window.scrollTo(0, 0));
    await floating(page).waitFor({ state: 'hidden' });
    assert.equal(
      await primary(page).evaluate((element) => element === document.activeElement),
      true,
    );
    await scrollPastHeader(page);
    await checkFloating(page, cart, two, 2);
    await floating(page).tap();
    await page.waitForURL(origin + cartPath);
    await floating(page).waitFor({ state: 'detached' });
  } finally {
    await context.close();
  }
}

try {
  await Promise.all([
    verifyPurchasePanel(),
    verifyTouch(320, 'lt'),
    verifyTouch(390, 'ru'),
    verifyTouch(768, 'lt'),
  ]);
  console.log(
    'Floating cart visibility, navigation, focus, live counts, safe-area insets, reduced motion and purchase controls passed.',
  );
} finally {
  await browser.close();
}
