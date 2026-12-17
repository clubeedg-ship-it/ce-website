// Preview-safe regression checks for the editorial redesign. No enquiries sent.
// node tests/editorial.mjs http://127.0.0.1:8873 /absolute/evidence/dir
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/home/otavio/work/hermes-agent-ui/frontend/node_modules/playwright');
const base = (process.argv[2] || 'http://127.0.0.1:8873').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || '/home/otavio/apps/ce-website/site/tests/evidence/editorial');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const checks = [];
const errors = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: Boolean(ok), detail }); if (!ok) console.log('FAIL', name, detail); };
const observe = (page) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
};
const settle = async (page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
};
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage(); observe(page);
  await page.goto(base, { waitUntil: 'load' }); await settle(page);
  check('three real-project slides', await page.locator('[data-showcase-slide]').count() === 3);
  check('only one visible project caption', await page.locator('[data-showcase-caption]:visible').count() === 1);
  check('no autoplaying home video', await page.locator('main video').count() === 0);
  check('carousel starts at 01', await page.locator('[data-showcase-index]').textContent() === '01');
  await page.click('[data-showcase-next]');
  check('next shows slide 02', await page.locator('[data-showcase-index]').textContent() === '02');
  check('caption tracks selected photograph', (await page.locator('[data-showcase-caption]:visible').textContent()).includes('Johannes Obrecht'));
  await page.keyboard.press('ArrowRight');
  check('keyboard moves to slide 03', await page.locator('[data-showcase-index]').textContent() === '03');
  await page.click('[data-showcase-next]');
  check('carousel wraps to first slide', await page.locator('[data-showcase-index]').textContent() === '01');
  await page.click('[data-showcase-prev]');
  check('previous wraps to last slide', await page.locator('[data-showcase-index]').textContent() === '03');
  await page.click('[data-showcase-next]');
  check('inactive images hidden from accessibility tree', await page.locator('[data-showcase-slide][aria-hidden="true"]').count() === 2);
  check('preview stays noindex', (await page.locator('meta[name=robots]').getAttribute('content')).includes('noindex'));
  await page.screenshot({ path: path.join(out, 'home-desktop.png') });
  await page.locator('#selected-work').scrollIntoViewIfNeeded(); await settle(page);
  check('header changes to paper when scrolled', await page.locator('[data-header]').evaluate((e) => e.classList.contains('is-solid')));
  await page.screenshot({ path: path.join(out, 'selected-work-desktop.png') });
  await page.goto(base + '/projects/', { waitUntil: 'load' }); await settle(page);
  const total = await page.locator('.pgrid .card:visible').count();
  await page.click('[data-filter=commercial]');
  const commercial = await page.locator('.pgrid .card:visible').count();
  check('portfolio filters still work', commercial > 0 && commercial < total);
  await page.goto(base + '/projects/hospitality-collection/', { waitUntil: 'load' });
  const first = page.locator('[data-gallery] button').first();
  await first.scrollIntoViewIfNeeded(); await first.click();
  check('project gallery opens', await page.locator('dialog[open]').count() === 1);
  await page.keyboard.press('Escape');
  check('gallery closes with Escape', await page.locator('dialog[open]').count() === 0);
  await page.goto(base + '/approach/', { waitUntil: 'load' });
  const range = page.locator('[data-compare] input[type=range]').first();
  await range.scrollIntoViewIfNeeded(); await range.focus(); await page.keyboard.press('Home');
  check('comparison remains keyboard-operable', await range.inputValue() === '0');
  await ctx.close();

  const routes = ['/', '/nl/', '/projects/', '/projects/hospitality-collection/', '/services/', '/approach/', '/contact/'];
  for (const width of [360, 390, 768, 1280, 1440, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: 960 }, reducedMotion: 'reduce', isMobile: width < 768, hasTouch: width < 768 });
    await Promise.all(routes.map(async (route) => {
      const p = await context.newPage(); observe(p);
      const response = await p.goto(base + route, { waitUntil: 'load' }); await settle(p);
      check(`${width}px ${route} HTTP 200`, response.status() === 200);
      const geometry = await p.evaluate(() => {
        const de = document.documentElement;
        const h1 = document.querySelector('h1').getBoundingClientRect();
        return { overflow: de.scrollWidth - de.clientWidth, headingTop: h1.top, headerBottom: document.querySelector('[data-header]').getBoundingClientRect().bottom };
      });
      check(`${width}px ${route} no horizontal overflow`, geometry.overflow <= 1, JSON.stringify(geometry));
      check(`${width}px ${route} heading clears navigation`, geometry.headingTop >= geometry.headerBottom - 1, JSON.stringify(geometry));
      if (route === '/' && width === 390) {
        check('mobile contact actions remain visible', await p.locator('.mbar').isVisible());
        await p.screenshot({ path: path.join(out, 'home-mobile.png') });
        await p.click('[data-menu]');
        check('mobile menu opens', await p.locator('[data-menu]').getAttribute('aria-expanded') === 'true');
        await p.waitForFunction(() => Boolean(document.activeElement.closest('#site-nav')));
        check('focus moves into mobile menu', await p.evaluate(() => Boolean(document.activeElement.closest('#site-nav'))));
        for (let tab = 0; tab < 10; tab++) await p.keyboard.press('Tab');
        check('mobile menu keeps keyboard focus out of covered content', await p.evaluate(() => Boolean(document.activeElement.closest('[data-header]'))));
        await p.screenshot({ path: path.join(out, 'menu-mobile.png') });
        await p.keyboard.press('Escape');
        check('Escape closes menu and restores focus', await p.locator('[data-menu]').getAttribute('aria-expanded') === 'false' && await p.locator('[data-menu]').evaluate((e) => e === document.activeElement));
        await p.locator('.footer').scrollIntoViewIfNeeded();
        check('footer remains reachable', await p.locator('.footer').isVisible());
      }
      if (width === 1440 && ['/contact/', '/projects/'].includes(route)) await p.screenshot({ path: path.join(out, route.includes('contact') ? 'contact-desktop.png' : 'portfolio-desktop.png'), fullPage: true });
      if (route === '/contact/' && width === 390) {
        check('preview form is clearly identified', await p.locator('[data-preview-notice]').isVisible());
        check('preview offers WhatsApp and email', await p.locator('[data-preview-notice] a[href*="wa.me"]').count() === 1 && await p.locator('[data-preview-notice] a[href^="mailto:"]').count() === 1);
      }
      await p.close();
    }));
    await context.close();
  }
  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const np = await nojs.newPage();
  await np.goto(base, { waitUntil: 'load' });
  check('no-JS: first photograph and content visible', await np.locator('.showcase__slide.is-active').isVisible() && await np.locator('h1').isVisible());
  check('no-JS: inactive carousel controls hidden', await np.locator('[data-showcase-controls]').isHidden());
  await nojs.close();
  check('zero browser/CSP errors', errors.length === 0, [...new Set(errors)].join('\n'));
} finally { await browser.close(); }
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ base, checks, errors }, null, 2));
const failed = checks.filter((t) => !t.ok);
console.log(`${checks.length - failed.length}/${checks.length} checks passed; ${errors.length} browser errors. Evidence: ${out}`);
process.exitCode = failed.length ? 1 : 0;
