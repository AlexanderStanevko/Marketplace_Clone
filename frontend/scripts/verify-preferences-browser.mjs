import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { requireLoopbackOrigin } from './browser-test-origin.mjs';

const [origin, playwrightModule] = process.argv.slice(2);
assert.ok(origin && playwrightModule);
requireLoopbackOrigin(origin);
const playwright = await import(pathToFileURL(resolve(playwrightModule)).href);
const browser = await (playwright.default ?? playwright).chromium.launch();
const ratesPath = '**/api/v1/exchange-rates';
const fixture = {
  baseCurrency: 'EUR',
  publicationDate: new Date().toISOString().slice(0, 10),
  rates: {
    EUR: 1,
    USD: 1.25,
    JPY: 160,
    GBP: 0.8,
    CAD: 1.4,
    AUD: 1.6,
    CHF: 0.95,
    DKK: 7.5,
    NOK: 11,
    SEK: 11,
    PLN: 4.3,
  },
};
const catalogPath = '/products?minPrice=100&maxPrice=10000&sort=price-asc';
const productPath = '/products/cloud-atlas-pass-annual';
const checkoutApi = '/api/v1/checkout';
const trigger = (page) =>
  page.locator(
    'header summary[aria-label="Language and currency"], header summary[aria-label="Kalba ir valiuta"], header summary[aria-label="Язык и валюта"]',
  );
const panel = (page) => trigger(page).locator('..');
const choices = (page) => panel(page).locator('button[aria-haspopup="listbox"]');
const languageNames = { en: 'English', lt: 'Lietuvių', ru: 'Русский' };

async function assertPreferences(page, lang, currency) {
  await trigger(page).waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
  await trigger(page).click();
  await choices(page).nth(0).getByText(languageNames[lang], { exact: true }).waitFor();
  await choices(page).nth(1).getByText(currency, { exact: true }).waitFor();
  await trigger(page).click();
  await choices(page).nth(0).waitFor({ state: 'hidden' });
}

async function choose(page, index, label) {
  await choices(page).nth(index).click();
  await panel(page).getByRole('option').getByText(label, { exact: true }).click();
  await panel(page).getByRole('listbox').waitFor({ state: 'hidden' });
}

async function selectPreferences(page, lang, currency) {
  await trigger(page).click();
  await choose(page, 0, languageNames[lang]);
  await page.locator(`html[lang="${lang}"]`).waitFor();
  await choose(page, 1, currency);
  await choices(page).nth(1).getByText(currency, { exact: true }).waitFor();
  await trigger(page).click();
  await choices(page).nth(0).waitFor({ state: 'hidden' });
}

async function responsive(page, width) {
  await page.setViewportSize({ width, height: 900 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const search = page.locator('header search input[type="search"]');
  const brand = page.locator('header a').getByText('Pixel Relay', { exact: true });
  const controls = panel(page).locator('..').locator(':scope > a, :scope > details > summary');
  const before = await controls.evaluateAll((elements) =>
    elements.map((element) => {
      const { y, width: inline, height } = element.getBoundingClientRect();
      const icon = element.querySelector('svg')?.getBoundingClientRect();
      return {
        y,
        inline,
        height,
        icon: icon?.width,
        title: element.title,
        text: element.textContent?.trim(),
      };
    }),
  );
  const [logo, field] = await Promise.all([brand.boundingBox(), search.boundingBox()]);
  assert.ok(logo && field);
  assert.equal(before.length, 3);
  for (const control of before) {
    assert.equal(control.inline, control.height);
    assert.equal(control.inline, before[0].inline);
    assert.equal(control.icon, before[0].icon);
    assert.ok(control.title && !control.text);
    assert.ok(Math.abs(logo.y + logo.height / 2 - control.y - control.height / 2) <= 1);
    if (width >= 1440) {
      assert.ok(Math.abs(field.y + field.height / 2 - control.y - control.height / 2) <= 1);
    }
  }
  await trigger(page).click();
  await choices(page).nth(1).click();
  const options = panel(page).getByRole('listbox');
  const [first, last] = await Promise.all([
    choices(page).nth(0).boundingBox(),
    options.boundingBox(),
  ]);
  assert.ok(
    first && last && first.x >= 0 && last.x + last.width <= width && last.y + last.height <= 900,
  );
  assert.deepEqual(await search.boundingBox(), field);
  await page.mouse.click(1, 1);
  await choices(page).nth(1).waitFor({ state: 'hidden' });
}

async function verifyOptionScrolling(page) {
  const search = panel(page).getByRole('combobox', { name: 'Find a currency' });
  const list = panel(page).getByRole('listbox');
  const before = await search.boundingBox();
  assert.ok(
    await list.evaluate(
      (element) =>
        getComputedStyle(element).scrollbarWidth === 'none' &&
        element.scrollHeight > element.clientHeight,
    ),
  );
  const currencyList = '[role="listbox"][aria-label="Display currency"]';
  const scrollTop = await list.evaluate((element) => element.scrollTop);
  await list.hover();
  await page.mouse.wheel(0, 120);
  await page.waitForFunction(
    ([selector, previous]) => document.querySelector(selector)?.scrollTop !== previous,
    [currencyList, scrollTop],
  );
  assert.deepEqual(await search.boundingBox(), before);
  await list.press('End');
  assert.ok(
    await list.evaluate((element) => {
      const active = document.getElementById(element.getAttribute('aria-activedescendant') ?? '');
      const region = element.getBoundingClientRect();
      const option = active?.getBoundingClientRect();
      return !!option && option.top >= region.top - 1 && option.bottom <= region.bottom + 1;
    }),
  );
  assert.deepEqual(await search.boundingBox(), before);
}

async function verifySelectors(page) {
  await page.goto(origin + catalogPath);
  await trigger(page).waitFor();
  await page.getByText('Cloud Atlas Pass Annual', { exact: true }).first().waitFor();
  await page.evaluate(() => document.body.setAttribute('data-preferences-test', 'present'));
  const initialUrl = page.url();
  const initialProducts = await page.locator('main article h2, main article h3').allTextContents();
  await trigger(page).press('Enter');
  const language = choices(page).nth(0);
  const currency = choices(page).nth(1);
  await currency.waitFor();
  assert.equal(await panel(page).getByRole('button').count(), 2);
  const [first, second] = await Promise.all([language.boundingBox(), currency.boundingBox()]);
  assert.ok(first && second && first.width === second.width && first.height === second.height);
  assert.equal(await panel(page).getByRole('combobox').count(), 0);
  assert.equal(await panel(page).getByRole('listbox').count(), 0);
  await language.press('ArrowDown');
  const list = panel(page).getByRole('listbox');
  await list.waitFor();
  assert.deepEqual(await list.getByRole('option').allTextContents(), [
    'English',
    'Lietuvių',
    'Русский',
  ]);
  await currency.click();
  const search = panel(page).getByRole('combobox', { name: 'Find a currency' });
  await search.waitFor();
  assert.equal(await list.count(), 1);
  assert.equal(await list.getAttribute('aria-label'), 'Display currency');
  await verifyOptionScrolling(page);
  await search.fill('no-matching-currency');
  await panel(page).getByRole('status').getByText('No matching currencies').waitFor();
  assert.equal(await list.getByRole('option').count(), 0);
  await search.fill('jpy');
  await list.getByRole('option', { name: /JPY.*Japanese Yen/u }).waitFor();
  assert.equal(await list.getByRole('option').count(), 1);
  await search.press('Escape');
  await search.waitFor({ state: 'hidden' });
  assert.ok(await currency.evaluate((element) => element === document.activeElement));
  await currency.press('Enter');
  await search.waitFor();
  assert.equal(await search.inputValue(), '');
  await search.fill('JPY');
  await search.press('Enter');
  await currency.getByText('JPY', { exact: true }).waitFor();
  assert.ok(await currency.evaluate((element) => element === document.activeElement));
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page
    .getByText(/^≈.*[¥￥]/u)
    .first()
    .waitFor();
  await language.press('ArrowDown');
  await list.press('End');
  await list.press('Enter');
  await list.waitFor({ state: 'hidden' });
  await page.locator('html[lang="ru"]').waitFor();
  assert.ok(await language.evaluate((element) => element === document.activeElement));
  assert.equal(await panel(page).getByRole('button').count(), 2);
  assert.equal(await page.locator('body').getAttribute('data-preferences-test'), 'present');
  assert.equal(page.url(), initialUrl);
  assert.deepEqual(
    await page.locator('main article h2, main article h3').allTextContents(),
    initialProducts,
  );
  await page.getByText('Цена (EUR)', { exact: true }).first().waitFor();
  assert.ok(
    await page
      .getByText(/^≈.*[¥￥]/u)
      .first()
      .isVisible(),
  );
  await choices(page).nth(0).press('Escape');
  await choices(page).nth(0).waitFor({ state: 'hidden' });
  assert.ok(await trigger(page).evaluate((element) => element === document.activeElement));
  await page.reload();
  await assertPreferences(page, 'ru', 'JPY');
}

async function verifyCatalogueCopy(page) {
  await page.goto(origin + '/');
  await page.getByRole('heading', { name: 'Откройте для себя Neon Harbor' }).waitFor();
  await selectPreferences(page, 'lt', 'JPY');
  await page.getByRole('heading', { name: 'Atraskite „Neon Harbor“' }).waitFor();
  await page.goto(origin + '/products/neon-harbor-console-europe');
  const product = page.getByRole('heading', { name: 'Neon Harbor Deluxe', exact: true });
  await product.waitFor();
  await page.getByText('Sutemus tyrinėkite pajūrio miestelį.', { exact: true }).waitFor();
  await page.getByText('Išplėstinis', { exact: true }).first().waitFor();
  await page.evaluate(() => (document.body.dataset.localizationVisit = 'same'));
  await selectPreferences(page, 'ru', 'JPY');
  await page
    .getByText('Исследуйте прибрежный городок после наступления темноты.', { exact: true })
    .waitFor();
  await page.getByText('Расширенное', { exact: true }).first().waitFor();
  await page.getByText('Консоль · Европа', { exact: true }).first().waitFor();
  await selectPreferences(page, 'en', 'JPY');
  await page.getByText('Explore a coastal town after dark.', { exact: true }).waitFor();
  assert.ok(await product.isVisible());
  assert.equal(await page.locator('body').getAttribute('data-localization-visit'), 'same');
}

async function verifyPurchase(page) {
  await selectPreferences(page, 'en', 'USD');
  await page.goto(origin + '/register');
  const password = randomUUID();
  await page.getByLabel('Display name').fill('Preferences Buyer');
  await page.getByLabel('Email').fill(`preferences-${randomUUID()}@example.invalid`);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.locator('header summary[aria-label="Account"]').waitFor();
  await assertPreferences(page, 'en', 'USD');
  await page.goto(origin + productPath);
  await selectPreferences(page, 'lt', 'USD');
  await page.getByRole('button', { name: 'Į krepšelį', exact: true }).click();
  await page.getByRole('link', { name: 'Krepšelis, 1 prekė' }).click();
  await page.getByText('Universali · Visame pasaulyje', { exact: true }).waitFor();
  const quoteReply = page.waitForResponse(
    (response) => response.url().endsWith(checkoutApi + '/quote') && response.ok(),
  );
  await page.getByRole('button', { name: 'Pereiti prie apmokėjimo' }).click();
  const { data: quote } = await (await quoteReply).json();
  assert.equal(quote.currency, 'EUR');
  assert.equal(quote.totalMinor, 900);
  await page
    .getByText(/EUR\s*\(≈.*USD/u)
    .first()
    .waitFor();
  await page.getByRole('radio', { name: 'Imituoti sėkmingą mokėjimą' }).check();
  await page.getByRole('button', { name: 'Patvirtinti pirkimą' }).click();
  await page.getByRole('heading', { name: 'Ačiū, kad pirkote!' }).waitFor();
  const orderId = new URL(page.url()).pathname.split('/').at(-1);
  const order = await (await page.request.get(origin + '/api/v1/orders/' + orderId)).json();
  assert.equal(order.data.order.currency, 'EUR');
  assert.equal(order.data.order.totalMinor, quote.totalMinor);
  await page.goto(origin + '/');
  await selectPreferences(page, 'ru', 'JPY');
  await page.goto(origin + '/orders/' + orderId);
  await page.getByText('Универсальная · Весь мир', { exact: true }).waitFor();
  await page
    .getByText(/EUR\s*\(≈.*[¥￥]/u)
    .first()
    .waitFor();
  assert.equal(
    (await (await page.request.get(origin + '/api/v1/orders/' + orderId)).json()).data.order
      .totalMinor,
    quote.totalMinor,
  );
  await page.goto(origin + '/');
  await page.locator('header summary[aria-label="Аккаунт"]').click();
  await page.getByRole('button', { name: 'Выйти' }).click();
  await page.getByRole('link', { name: 'Войти' }).waitFor();
  await assertPreferences(page, 'ru', 'JPY');
}

async function verifyIdleCurrencyExpiry(page) {
  const freshnessMs = 7 * 24 * 60 * 60_000;
  const expires = Date.parse(fixture.publicationDate) + freshnessMs;
  let reads = 0;
  let available = true;
  await page.addInitScript(() => localStorage.setItem('marketplace-display-currency', 'JPY'));
  await page.clock.install({ time: new Date(expires - 5_000) });
  await page.route(ratesPath, (route) => {
    reads++;
    return available ? route.fulfill({ json: fixture }) : route.fulfill({ status: 503, json: {} });
  });
  await page.goto(origin + catalogPath);
  const cardPrice = page.locator('article strong').first();
  await cardPrice.getByText(/[¥￥]/u).waitFor();
  available = false;

  await page.clock.fastForward(10_000);
  await cardPrice.getByText(/€/u).waitFor();
  assert.equal(reads, 1, 'expiry should need only the local timer');

  const failedRefresh = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/exchange-rates') && response.status() === 503,
  );
  await page.clock.fastForward(60 * 60_000);
  await failedRefresh;
  await cardPrice.getByText(/€/u).waitFor();
  assert.equal(
    await page.evaluate(() => localStorage.getItem('marketplace-display-currency')),
    'JPY',
  );

  await page.unroute(ratesPath);
  await page.route(ratesPath, (route) =>
    route.fulfill({
      json: { ...fixture, publicationDate: new Date(expires).toISOString().slice(0, 10) },
    }),
  );
  const fresh = page.waitForResponse(
    (response) => response.url().endsWith('/api/v1/exchange-rates') && response.ok(),
  );
  await page.clock.fastForward(60 * 60_000);
  await fresh;
  await cardPrice.getByText(/[¥￥]/u).waitFor();
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  let reads = 0;
  await page.route(ratesPath, (route) => {
    reads++;
    return route.fulfill({ json: fixture });
  });
  await verifySelectors(page);
  assert.equal(reads, 2, 'one exchange rate request per page load');
  // oxlint-disable eslint/no-await-in-loop -- Verify the same translated panel at each viewport.
  for (const width of [320, 390, 768, 1440, 1920]) {
    await responsive(page, width);
  }
  // oxlint-enable eslint/no-await-in-loop
  await verifyCatalogueCopy(page);
  await verifyPurchase(page);
  const unavailable = await browser.newPage();
  await unavailable.addInitScript(() => {
    localStorage.setItem('marketplace-language', 'invalid');
    localStorage.setItem('marketplace-display-currency', 'JPY');
  });
  await unavailable.route(ratesPath, (route) =>
    route.fulfill({ json: { baseCurrency: 'EUR', publicationDate: null, rates: { EUR: 1 } } }),
  );
  await unavailable.goto(origin + '/');
  await trigger(unavailable).waitFor();
  await trigger(unavailable).click();
  await choices(unavailable).nth(1).click();
  assert.equal(await panel(unavailable).getByRole('option').count(), 1);
  assert.equal(await panel(unavailable).getByRole('combobox').count(), 0);
  const expiring = await browser.newPage();
  await verifyIdleCurrencyExpiry(expiring);
  console.log(
    'Preferences, localized catalogue, idle currency expiry and recovery, EUR filters, checkout and historical order amounts passed.',
  );
} finally {
  await browser.close();
}
