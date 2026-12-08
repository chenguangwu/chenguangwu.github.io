#!/usr/bin/env node
/**
 * realestate 第1批 真机探针（Puppeteer + 无头 Chrome，非桩）
 * 用法：先起 `python3 -m http.server 8161 --directory <worktree>`，再 `node scripts/_probe_realestate_batch1.mjs`
 */
import { createRequire } from 'node:module';
const require = createRequire('/Users/cgw/node_modules/');
const puppeteer = require('puppeteer-core');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8161';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
}

async function setInput(page, id, value) {
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, value]);
  await sleep(120);
}
async function setSelect(page, id, value) {
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    el.value = value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, value]);
  await sleep(100);
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

try {
  /* 1. cost-depreciation 三参：1,500,000 / 25 / 10 ⇒ 年折旧 57000.00 累计 570000.00 账面 930000.00 */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/realestate/cost-depreciation.html`, { waitUntil: 'networkidle0' });
    await sleep(200);
    await setInput(page, 'v0', '1500000');
    await setInput(page, 'v1', '25');
    await setInput(page, 'v2', '10');
    const txt = await page.$eval('#res', (el) => el.textContent);
    record('cost 三参 57000.00/570000.00/930000.00',
      txt.includes('57000.00') && txt.includes('570000.00') && txt.includes('930000.00'),
      `含年折旧=${txt.includes('57000.00')}, 累计=${txt.includes('570000.00')}, 账面=${txt.includes('930000.00')}`);
    record('cost 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* 2. price-discount-1：28000 / 15 / 成本22000 / 佣2% ⇒ 23800.00 476.00 23324.00 毛利1324.00 5.68% */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/realestate/price-discount-1.html`, { waitUntil: 'networkidle0' });
    await sleep(200);
    await setInput(page, 'v0', '28000');
    await setInput(page, 'v1', '15');
    await setInput(page, 'v2', '22000');
    await setInput(page, 'v3', '2');
    const txt = await page.$eval('#res', (el) => el.textContent);
    record('price 佣金毛利 23800.00/476.00/23324.00/1324.00/5.68%',
      txt.includes('23800.00') && txt.includes('476.00') && txt.includes('23324.00') && txt.includes('1324.00') && txt.includes('5.68'),
      `实售=${txt.includes('23800.00')}, 佣金=${txt.includes('476.00')}, 净回款=${txt.includes('23324.00')}, 毛利=${txt.includes('1324.00')}, 毛利率=${txt.includes('5.68')}`);
    record('price 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* 3. return-2：120/6/3/12/6/6 ⇒ 估值 2660.37；g>r 不拦截 */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/realestate/return-2.html`, { waitUntil: 'networkidle0' });
    await sleep(200);
    await setInput(page, 'noi', '120');
    await setInput(page, 'discount', '6');
    await setInput(page, 'growth', '3');
    await setInput(page, 'hold', '12');
    await setInput(page, 'capRate', '6');
    await setInput(page, 'exitCap', '6');
    const txt = await page.$eval('#res', (el) => el.textContent);
    record('return-2 估值 2660.37', txt.includes('2660.37') || txt.includes('2,660.37'), `含2660.37=${txt.includes('2660.37') || txt.includes('2,660.37')}`);
    // g > r：growth 8 > discount 5，不应再提示估值发散
    await setInput(page, 'discount', '5');
    await setInput(page, 'growth', '8');
    const txt2 = await page.$eval('#res', (el) => el.textContent);
    record('return-2 g>r 不再拦截发散', !txt2.includes('估值发散') && !txt2.includes('r 必须大于 g'),
      `未提示发散=${!txt2.includes('估值发散') && !txt2.includes('r 必须大于 g')}`);
    record('return-2 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* 4. assessor-41：八项全 2 ⇒ 16 分；含自查局限披露 */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/realestate/assessor-41.html`, { waitUntil: 'networkidle0' });
    await sleep(200);
    for (let i = 1; i <= 8; i++) await setSelect(page, 'a' + i, '2');
    const txt = await page.$eval('#res', (el) => el.textContent);
    record('assessor 八项全2=16分且附自查局限', txt.includes('16') && txt.includes('自查局限'),
      `含16=${txt.includes('16')}, 局限披露=${txt.includes('自查局限')}`);
    record('assessor 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* 5. yanglao：年净收益 0 ⇒ 无法回收，不出回收期 */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/realestate/yanglao-dichan-touzi-tuichu-jihui.html`, { waitUntil: 'networkidle0' });
    await sleep(200);
    await setInput(page, 'v0', '1000');
    await setInput(page, 'v1', '0');
    const txt = await page.$eval('#res', (el) => el.textContent);
    record('yanglao 净收益0 ⇒ 无法回收且不出回收期', txt.includes('无法回收') && !/回收期\s*=\s*[0-9]/.test(txt),
      `提示无法回收=${txt.includes('无法回收')}, 未出回收期=${!/回收期\s*=\s*[0-9]/.test(txt)}`);
    record('yanglao 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== ${results.length - fails.length}/${results.length} passed ====`);
  if (fails.length) { console.log('FAILS:', fails.map((f) => f.name).join(', ')); process.exit(1); }
} finally {
  await browser.close();
}
