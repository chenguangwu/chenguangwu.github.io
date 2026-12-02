#!/usr/bin/env node
/**
 * legal 第1批 5 卡真机探针（Puppeteer + 无头 Chrome，非桩）
 * 覆盖：离婚勾选生效/不勾选不加收、行政子类 50/100、IPR 空金额与负数分流、
 *       财产负标的拒绝、离婚财产自定义比例 120/-5 越界拦截、100% 合法；英文态 CJK 抽查。
 * 用法：先起 `python3 -m http.server 8160 --directory <worktree>`，再 `node scripts/_probe_legal_batch1.mjs`
 */
import { createRequire } from 'node:module';
const require = createRequire('/Users/cgw/node_modules/');
const puppeteer = require('puppeteer-core');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8160';
const CJK = /[\u4e00-\u9fff]/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
}

async function newPage(browser, slug, lang) {
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const url = `${BASE}/tools/legal/${slug}.html${lang ? '?lang=' + lang : ''}`;
  await page.goto(url, { waitUntil: 'networkidle0' });
  await sleep(250);
  return { page, errs };
}

async function setVal(page, id, val) {
  await page.evaluate(([id, val]) => {
    const el = document.getElementById(id);
    if (!el) throw new Error('missing #' + id);
    el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, val]);
}

async function setCheck(page, id, on) {
  await page.evaluate(([id, on]) => {
    const el = document.getElementById(id);
    if (!el) throw new Error('missing #' + id);
    el.checked = !!on;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, on]);
}

async function resultText(page) {
  return page.evaluate(() => (document.getElementById('result') || {}).textContent || '');
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  // ---- court-fee 中文态 ----
  {
    const { page, errs } = await newPage(browser, 'court-fee');
    // 1. 离婚 50 万 + 勾选财产分割 ⇒ 1,700.00
    await setVal(page, 'caseType', 'divorce');
    await setVal(page, 'amount', '500000');
    await setCheck(page, 'hasPropertySplit', true);
    await sleep(120);
    let txt = await resultText(page);
    record('离婚50万勾选=1,700.00', txt.includes('1,700.00') && txt.includes('财产超 20 万部分 0.5%'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 2. 不勾选 ⇒ 只收基础 200.00，不加收
    await setCheck(page, 'hasPropertySplit', false);
    await sleep(120);
    txt = await resultText(page);
    record('离婚50万未勾=200.00', txt.includes('200.00') && txt.includes('未主张财产分割') && !txt.includes('1,700.00'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 3. 行政·商标专利 ⇒ 100.00
    await setVal(page, 'caseType', 'administrative');
    await setVal(page, 'adminSub', 'tm_patent');
    await sleep(120);
    txt = await resultText(page);
    record('行政商标专利=100.00', txt.includes('100.00') && txt.includes('商标/专利/海事'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 4. 行政·普通 ⇒ 50.00
    await setVal(page, 'adminSub', 'general');
    await sleep(120);
    txt = await resultText(page);
    record('行政普通=50.00', txt.includes('50.00') && txt.includes('其他行政案件'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 5. IPR 空金额 ⇒ 500.00 无争议金额
    await setVal(page, 'caseType', 'ipr');
    await setVal(page, 'amount', '');
    await sleep(120);
    txt = await resultText(page);
    record('IPR空金额=500.00', txt.includes('500.00') && txt.includes('无争议金额'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 6. IPR 负数 ⇒ 拒绝
    await setVal(page, 'amount', '-5');
    await sleep(120);
    txt = await resultText(page);
    record('IPR负数拒绝', txt.includes('知识产权争议金额不能为负'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 7. 财产负标的 ⇒ 拒绝
    await setVal(page, 'caseType', 'property');
    await setVal(page, 'amount', '-1');
    await sleep(120);
    txt = await resultText(page);
    record('财产负标的拒绝', txt.includes('请输入大于 0'), txt.replace(/\s+/g, ' ').slice(0, 120));

    record('court-fee 无页面异常', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  // ---- divorce-property 中文态 ----
  {
    const { page, errs } = await newPage(browser, 'divorce-property');
    // 8. 自定义 120% 越界
    await setVal(page, 'houseValue', '100000');
    await setVal(page, 'splitRatio', 'custom');
    await setVal(page, 'customRatio', '120');
    await sleep(120);
    let txt = await resultText(page);
    record('比例120%越界拒绝', txt.includes('0–100'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 9. 自定义 -5% 越界
    await setVal(page, 'customRatio', '-5');
    await sleep(120);
    txt = await resultText(page);
    record('比例-5%越界拒绝', txt.includes('0–100'), txt.replace(/\s+/g, ' ').slice(0, 120));

    // 10. 自定义 100% 合法（清零其它资产/负债，净资产 100,000）
    await setVal(page, 'houseValue', '100000');
    await setVal(page, 'houseLoan', '0');
    await setVal(page, 'savings', '0');
    await setVal(page, 'carValue', '0');
    await setVal(page, 'otherAssets', '0');
    await setVal(page, 'jointDebt', '0');
    await setVal(page, 'splitRatio', 'custom');
    await setVal(page, 'customRatio', '100');
    await sleep(120);
    txt = await resultText(page);
    record('比例100%合法', txt.includes('我方 100% / 对方 0%') && txt.includes('100,000 元') && txt.includes('对方应得：0 元'), txt.replace(/\s+/g, ' ').slice(0, 140));

    record('divorce-property 无页面异常', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  // ---- court-fee 英文态抽查 ----
  {
    const { page, errs } = await newPage(browser, 'court-fee', 'en-US');
    await setVal(page, 'caseType', 'divorce');
    await setVal(page, 'amount', '500000');
    await setCheck(page, 'hasPropertySplit', true);
    await sleep(200);
    const txt = await resultText(page);
    const cjk = CJK.test(txt);
    record('英文态结果无 CJK 残留', !cjk && txt.includes('1,700.00'), `cjk=${cjk} :: ${txt.replace(/\s+/g, ' ').slice(0, 120)}`);
    record('英文态无页面异常', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  await browser.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== legal batch1 probe: ${results.length - fails.length}/${results.length} PASS ====`);
  process.exit(fails.length ? 1 : 0);
}

main().catch((e) => { console.error('PROBE ERROR', e); process.exit(1); });
