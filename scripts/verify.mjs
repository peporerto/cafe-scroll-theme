// Smoke test of the theme against the local preview (no Shopify needed).
//
//   npm run build && npm run preview        (in another terminal, or let this script start it)
//   npm i -D playwright                     (once; browsers are NOT needed if you point CHROME_PATH at Chrome/Chromium)
//   node scripts/verify.mjs
//
// Env: BASE (default http://localhost:3000), CHROME_PATH (default: Playwright's own browser).
// Exit code 1 if any check fails.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch { console.error('Missing playwright. Run: npm i -D playwright'); process.exit(2); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE || 'http://localhost:3000';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); };

// Start the preview server if nothing answers
let server = null;
const up = () => fetch(BASE).then((r) => r.ok).catch(() => false);
if (!(await up())) {
  server = spawn('node', ['scripts/preview.mjs'], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 30 && !(await up()); i++) await new Promise((r) => setTimeout(r, 300));
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function open({ width = 1440, height = 900, reducedMotion = 'no-preference' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion });
  const page = await ctx.newPage();
  const errs = [];
  const reqs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('request', (r) => reqs.push(r.url()));
  return { ctx, page, errs, reqs };
}
const walk = async (page) => {
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(600);
};
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// 1. Every page loads clean at desktop and phone width, with no horizontal overflow
for (const [w, h] of [[1440, 900], [390, 844]]) {
  for (const url of ['/', '/products/ethiopia-yirgacheffe', '/collections/all', '/cart', '/collections', '/pages/contact', '/search?q=coffee', '/404']) {
    const { ctx, page, errs } = await open({ width: w, height: h });
    const res = await page.goto(BASE + url, { waitUntil: 'load' });
    await page.waitForTimeout(500); await walk(page);
    const ov = await overflow(page);
    const real = url === '/404' ? errs.filter((e) => !/status of 404/.test(e)) : errs; // the 404 page itself logs its own status
    check(`${url} @${w}`, res.status() === (url === '/404' ? 404 : 200) && real.length === 0 && ov <= 0, real[0] || (ov > 0 ? `overflow ${ov}px` : ''));
    await ctx.close();
  }
}

// 2. Home, full motion: hero CTA, lazy bean frames, simulator, header smart-hide
{
  const { ctx, page, errs, reqs } = await open();
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const spin = () => reqs.filter((u) => /bean-spin-\d+\.webp/.test(u)).length;
  check('hero CTA is a real link', await page.evaluate(() => !!document.querySelector('.hero__cta[href]')));
  check('bean frames wait for scroll intent', spin() <= 1, `requests before scroll: ${spin()}`);
  await page.mouse.wheel(0, 600); await page.waitForTimeout(2500);
  check('bean frames load after scroll', spin() === 72, `requests: ${spin()}`);

  await page.evaluate(() => document.querySelector('.roast-sim').scrollIntoView()); await page.waitForTimeout(2000);
  const last = await page.evaluate(() => { const b = [...document.querySelectorAll('.roast-sim__stage-btn')].pop(); return { temp: b.dataset.stageTemp, notes: b.dataset.stageNotes }; });
  await page.locator('.roast-sim__stage-btn').last().click(); await page.waitForTimeout(900);
  const got = await page.evaluate(() => ({ temp: document.querySelector('.roast-sim__temp-value').textContent, notes: document.querySelector('.roast-sim__notes-text').textContent }));
  check('simulator last stage updates readout', got.temp === String(Math.round(+last.temp)) && got.notes === last.notes, JSON.stringify(got));

  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 1500)); await page.waitForTimeout(700);
  const hiddenDown = await page.evaluate(() => !!document.querySelector('.shopify-section-group-header-group')?.classList.contains('is-hidden'));
  await page.evaluate(() => window.scrollTo(0, 1300)); await page.waitForTimeout(700);
  const hiddenUp = await page.evaluate(() => !!document.querySelector('.shopify-section-group-header-group')?.classList.contains('is-hidden'));
  check('header hides on scroll down, returns on scroll up', hiddenDown && !hiddenUp);
  check('home has no JS errors', errs.length === 0, errs[0] || '');
  await ctx.close();
}

// 2b. Forced 3D (?3d=1): the bean builds without blocking, the stage takes over the column, no errors.
//     Without ?3d=1 a machine with software WebGL (like this headless Chrome) skips 3D on purpose.
{
  const { ctx, page, errs } = await open();
  await page.goto(BASE + '/?3d=1', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('.roast-sim__canvas-col').scrollIntoView({ block: 'center' }));
  const active = await page.waitForFunction(() => document.querySelector('.roast-sim__canvas-col')?.classList.contains('is-3d-active'), null, { timeout: 45000 }).then(() => true).catch(() => false);
  check('?3d=1: 3D stage takes over the simulator column', active);
  await page.evaluate(() => { const r = document.querySelector('.roast-sim__range'); r.value = 1; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(500);
  check('?3d=1: no JS errors', errs.length === 0, errs[0] || '');
  await ctx.close();
}
{
  const { ctx, page } = await open();
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('.roast-sim').scrollIntoView()); await page.waitForTimeout(1500);
  const sw = await page.evaluate(() => document.querySelector('.roast-sim').classList.contains('roast-sim--no3d'));
  // headless Chrome here renders in software: 3D must be skipped (and the photo stays). On a real GPU this is simply false.
  console.log(`INFO  software WebGL detected: ${sw}`);
  await ctx.close();
}

// 3. Reduced motion: no Three.js, simulator still works, text intact
{
  const { ctx, page, errs, reqs } = await open({ reducedMotion: 'reduce' });
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('.roast-sim').scrollIntoView()); await page.waitForTimeout(1500);
  const before = await page.evaluate(() => document.querySelector('.roast-sim__notes-text').textContent);
  await page.locator('.roast-sim__stage-btn').first().click(); await page.waitForTimeout(300);
  const after = await page.evaluate(() => document.querySelector('.roast-sim__notes-text').textContent);
  check('reduced motion: simulator responds', before !== after);
  check('reduced motion: Three.js never downloaded', !reqs.some((u) => /chunk-(stage|bean)|three/i.test(u)));
  check('reduced motion: no JS errors', errs.length === 0, errs[0] || '');
  await ctx.close();
}

// 4. Theme editor: re-rendered sections come back to life (unload, swap the element, load)
{
  const { ctx, page, errs } = await open();
  await page.goto(BASE + '/', { waitUntil: 'load' }); await page.waitForTimeout(800); await walk(page);
  const reload = (sel) => page.evaluate(async (sel) => {
    const el = document.querySelector(sel); const wrap = el.closest('.shopify-section') || el;
    wrap.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
    const doc = new DOMParser().parseFromString(await (await fetch(location.href)).text(), 'text/html');
    const node = document.importNode(doc.querySelector(sel).closest('.shopify-section') || doc.querySelector(sel), true);
    wrap.replaceWith(node);
    node.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
  }, sel);
  await reload('.roast-sim'); await page.evaluate(() => document.querySelector('.roast-sim').scrollIntoView()); await page.waitForTimeout(2000);
  const t0 = await page.evaluate(() => document.querySelector('.roast-sim__notes-text').textContent);
  await page.locator('.roast-sim__stage-btn').last().click(); await page.waitForTimeout(900);
  check('editor reload: simulator works again', t0 !== await page.evaluate(() => document.querySelector('.roast-sim__notes-text').textContent));
  await reload('.story'); await page.evaluate(() => document.querySelector('.story').scrollIntoView()); await page.waitForTimeout(2200);
  check('editor reload: story reveal runs again', await page.evaluate(() => document.querySelectorAll('.story__phrase-line').length > 0 && document.querySelector('.story__phrase-line').style.opacity === '1'));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await reload('.hero'); await page.waitForTimeout(1500);
  check('editor reload: hero is pinned again', await page.evaluate(() => document.querySelectorAll('.pin-spacer').length === 1));
  check('editor reload: no JS errors', errs.length === 0, errs[0] || '');
  await ctx.close();
}

await browser.close();
if (server) server.kill();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
