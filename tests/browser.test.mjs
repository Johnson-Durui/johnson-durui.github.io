// Opens the built page in a real browser and uses it the way a visitor does.
// Needs `npm run build` first and an installed Chrome or Edge: npm run test:browser
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

let server, browser, home;

before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: false }, logLevel: 'error' });
  home = server.resolvedUrls.local[0];
  // Chrome and Edge can play the film. The Chromium that comes with Playwright cannot decode it.
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ channel: 'msedge', args }));
});

after(async () => {
  await browser?.close();
  await server?.close();
});

/** A new visitor, with everything the page complained about. */
async function visit(path = '', { width = 1440, height = 900, locale = 'zh-CN', script, block, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, locale, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const problems = [];
  page.on('pageerror', error => problems.push(String(error)));
  if (script) await page.addInitScript(script);
  if (block) await page.route(block, route => route.abort());
  await page.goto(home + path, { waitUntil: 'domcontentloaded' });
  return { page, problems, leave: () => context.close() };
}

const toFilmEnd = page => page.evaluate(async () => {
  const film = document.querySelector('.opening video');
  await new Promise(done => film.readyState > 0 ? done() : film.addEventListener('loadedmetadata', done, { once: true }));
  film.currentTime = 71;
  await film.play().catch(() => {});
});

test('The film hands over to the live sea', async () => {
  const { page, problems, leave } = await visit();
  await toFilmEnd(page);
  await page.waitForSelector('.opening canvas', { timeout: 10_000 });
  assert.equal(await page.locator('#table, .table').count() > 0, true, 'The rest of the page is there');
  assert.deepEqual(problems, []);
  await leave();
});

test('A file that does not arrive costs one part of the page, never all of it', async () => {
  const sea = await visit('', { block: /assets\/Stage-/ });
  await toFilmEnd(sea.page);
  await sea.page.waitForSelector('.opening canvas', { timeout: 10_000 });
  assert.match(await sea.page.locator('#projects').innerText(), /项目索引/);
  await sea.leave();

  const lab = await visit('#quantum', { block: /assets\/(Cloud|Murmuration)-/ });
  const buttons = lab.page.locator('.experiments button');
  await buttons.filter({ hasText: '电子云' }).click();
  await lab.page.waitForSelector('.instrument-missing');
  await buttons.nth(0).click();
  await lab.page.waitForSelector('.instrument canvas');
  assert.equal(await lab.page.locator('.instrument-missing').count(), 0, 'The other experiments still work');
  await lab.leave();
});

test('Without WebGL there is a painted sea and a still picture of the table', async () => {
  const { page, problems, leave } = await visit('', {
    script: () => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return /webgl/.test(kind) ? null : original.call(this, kind, ...rest);
      };
    },
  });
  await toFilmEnd(page);
  await page.waitForSelector('.opening canvas', { timeout: 10_000 });
  await page.locator('#flagships').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('.table-scene a[href*="tuiyanju"], .table a[href*="tuiyanju"]').count() > 0, true);
  assert.deepEqual(problems, []);
  await leave();
});

for (const [width, locale] of [[360, 'en-US'], [390, 'zh-CN'], [390, 'en-US']]) {
  test(`Nothing is cut off at ${width} pixels (${locale})`, async () => {
    const { page, leave } = await visit('#flagships', { width, height: 844, locale, isMobile: true, hasTouch: true });
    const cut = await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .8) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise(done => setTimeout(done, 90));
      }
      const wide = document.documentElement.clientWidth;
      const found = [];
      for (const el of document.querySelectorAll('main :is(p, h2, h3, h4, a, li, button, b, span)')) {
        if (!el.textContent.trim() || el.closest('[aria-hidden=true]')) continue;
        const { width: own, right } = el.getBoundingClientRect();
        if (!own) continue;
        let edge = wide;
        for (let up = el.parentElement; up && up !== document.documentElement; up = up.parentElement) {
          if (/hidden|clip/.test(getComputedStyle(up).overflowX)) edge = Math.min(edge, up.getBoundingClientRect().right);
        }
        if (right > edge + 1) found.push(`${el.tagName} "${el.textContent.trim().slice(0, 40)}" ends at ${Math.round(right)}, the edge is at ${Math.round(edge)}`);
      }
      return found;
    });
    assert.deepEqual(cut, []);
    await leave();
  });
}

test('The page speaks the language of the browser until the visitor chooses', async () => {
  for (const [locale, path, expected] of [['en-US', '', 'en'], ['fr-FR', '', 'en'], ['zh-TW', '', 'zh-CN'], ['en-US', '?lang=zh', 'zh-CN'], ['zh-CN', '?lang=en', 'en']]) {
    const { page, leave } = await visit(path, { locale });
    await page.waitForSelector('.folio');
    assert.equal(await page.evaluate(() => document.documentElement.lang), expected, `${locale} on /${path}`);
    assert.equal(/[\u4e00-\u9fff]/.test(await page.getAttribute('meta[name="description"]', 'content')), expected !== 'en');
    await leave();
  }
  const { page, leave } = await visit('', { locale: 'en-US' });
  await page.locator('.language').click();
  await page.waitForFunction(() => document.documentElement.lang === 'zh-CN' && /精选作品/.test(document.querySelector('#work-heading').textContent), null, { timeout: 3000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.folio');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'zh-CN', 'The choice is remembered');
  await leave();
});

test('A recording opens and closes from the keyboard, and the focus comes back', async () => {
  const { page, leave } = await visit('#flagships');
  const opener = page.locator('.project .text-action').filter({ hasText: '看这一段' }).first();
  await opener.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog[open]');
  assert.equal(await page.evaluate(() => !!document.activeElement.closest('dialog')), true, 'The focus moves into the window');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  assert.equal(await opener.evaluate(el => el === document.activeElement), true, 'The focus returns to the button');
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog[open]');
  await page.locator('dialog .dismiss').click();
  await page.waitForSelector('dialog', { state: 'detached' });
  await leave();
});

test('The project index filters, and the address keeps the choice', async () => {
  const { page, leave } = await visit('#projects');
  const rows = page.locator('.index-list li');
  const all = await rows.count();
  const agents = page.locator('.filters button').filter({ hasText: '智能体' });
  await agents.click();
  const some = await rows.count();
  assert.ok(some > 0 && some < all);
  assert.equal(await agents.getAttribute('aria-pressed'), 'true');
  assert.match(page.url(), /\?topic=agents#projects$/);
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('.index-list li').count(), some, 'The same after a reload');
  await leave();
});

test('Reduced motion loads no film', async () => {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'zh-CN' });
  const page = await context.newPage();
  const films = [];
  page.on('request', request => { if (/\.mp4/.test(request.url())) films.push(request.url()); });
  await page.goto(home, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  assert.deepEqual(films, []);
  await context.close();
});

test('An address that does not exist says so and leads on', async () => {
  const { page, leave } = await visit('404.html');
  assert.match(await page.locator('h1').innerText(), /这一页不在这里/);
  assert.equal(await page.locator('a[href^="/"]').count(), 7);
  assert.equal(await page.locator('script').count(), 0);
  await leave();
});
