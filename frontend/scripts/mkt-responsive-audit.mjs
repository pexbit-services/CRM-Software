import { chromium } from '@playwright/test';

const base = 'http://localhost:5173';
const pages = ['/', '/features', '/modules', '/pricing', '/faq'];
const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

const browser = await chromium.launch({ headless: true });
const report = [];

for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.name === 'mobile',
    hasTouch: vp.name !== 'desktop',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  for (const path of pages) {
    const entry = { vp: vp.name, path, ok: true, issues: [] };
    try {
      const res = await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
      if (!res || !res.ok()) entry.issues.push('HTTP ' + (res && res.status()));
      await page.waitForTimeout(1800);

      const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        const body = document.body;
        const sw = Math.max(doc.scrollWidth, body.scrollWidth);
        const cw = window.innerWidth;
        const broken = [...document.images]
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => (img.currentSrc || img.src || '').replace(location.origin, ''));
        const overflowEls = [
          ...document.querySelectorAll(
            'section, header, footer, .mkt-shell, .mkt-scrollstory__pin, .mkt-scrollstory__content, .mkt-pricing-grid, .mkt-nav, .pfx-root, main'
          ),
        ]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > cw + 6 || r.left < -6);
          })
          .map((el) => (el.className && String(el.className).split(' ')[0]) || el.tagName)
          .slice(0, 8);
        const cardImgs = [...document.querySelectorAll('.mkt-scrollstory__card img')].map((img) => ({
          src: img.getAttribute('src'),
          ok: img.complete && img.naturalWidth > 0,
        }));
        const pin = document.querySelector('.mkt-scrollstory__pin');
        const hero = document.querySelector('.mkt-hero3d, .mkt-page-hero, .pfx-root');
        return {
          title: document.title,
          overflowX: sw > cw + 2,
          scrollWidth: sw,
          innerWidth: cw,
          broken,
          overflowEls,
          cardImgs,
          pinH: pin ? Math.round(pin.getBoundingClientRect().height) : null,
          vh: window.innerHeight,
          hasHero: !!hero,
          bodyTextLen: (body.innerText || '').length,
        };
      });

      entry.metrics = {
        overflowX: metrics.overflowX,
        scrollWidth: metrics.scrollWidth,
        broken: metrics.broken,
        overflowEls: metrics.overflowEls,
        cardImgsFail: metrics.cardImgs.filter((c) => !c.ok).length,
        pinH: metrics.pinH,
        vh: metrics.vh,
        hasHero: metrics.hasHero,
        bodyTextLen: metrics.bodyTextLen,
        title: metrics.title,
      };

      if (metrics.overflowX) entry.issues.push('horizontal-overflow sw=' + metrics.scrollWidth);
      if (metrics.broken.length) entry.issues.push('broken-images: ' + metrics.broken.join(','));
      if (metrics.overflowEls.length) entry.issues.push('el-overflow: ' + metrics.overflowEls.join(','));
      if (metrics.cardImgs.some((c) => !c.ok)) entry.issues.push('scrollstory-imgs-fail');
      if (metrics.bodyTextLen < 80) entry.issues.push('almost-blank');
      if (consoleErrors.length) entry.issues.push('console: ' + [...new Set(consoleErrors)].slice(-3).join(' | '));

      await page.mouse.wheel(0, 1100);
      await page.waitForTimeout(450);
      await page.mouse.wheel(0, 1100);
      await page.waitForTimeout(350);

      if (vp.name === 'mobile') {
        const menu = page.getByRole('button', { name: /open menu/i });
        if (await menu.count()) {
          await menu.click({ force: true });
          await page.waitForTimeout(400);
        }
      }
    } catch (e) {
      entry.issues.push(String(e.message || e));
    }
    entry.ok = entry.issues.length === 0;
    report.push(entry);
    consoleErrors.length = 0;
  }
  await context.close();
}

await browser.close();
const failed = report.filter((r) => !r.ok);
console.log(JSON.stringify({ total: report.length, failed: failed.length, failedRows: failed, report }, null, 2));
