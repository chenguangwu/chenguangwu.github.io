#!/usr/bin/env node
/**
 * 第10批 clinical-nursing pain-nrs 真机探针（Puppeteer + 无头 Chrome，非桩）
 * 覆盖：复评时限适用条件文案 / 历史回放不新增记录 / 真实键盘序列 / 英文态动态说明无中文
 * 用法：先起 `python3 -m http.server 8146 --directory <worktree>`，再 `node scripts/_probe_nrs_batch10.mjs`
 */
import { createRequire } from 'node:module';
const require = createRequire('/Users/cgw/node_modules/');
const puppeteer = require('puppeteer-core');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8146';
const KEY = 'tbk_hist_/tools/clinical-nursing/pain-nrs.html';
const CJK = /[\u4e00-\u9fff]/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

try {
  /* ---------- 中文态 ---------- */
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`${BASE}/tools/clinical-nursing/pain-nrs.html`, { waitUntil: 'networkidle0' });
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(200);

  const count = () => page.evaluate((k) => {
    try { return JSON.parse(localStorage.getItem(k) || '[]').length; } catch (e) { return -1; }
  }, KEY);

  const before = await count();

  // 主动评估 6 分（中度）
  await page.click('#point_6');
  await sleep(300);
  const afterClick = await count();
  const big = await page.$eval('#bigNum', (el) => el.textContent.trim());
  const label = await page.$eval('#painLabel', (el) => el.textContent.trim());
  const note = await page.evaluate(() => document.getElementById('emrPre')?.textContent || '');
  record('主动评估写 1 条历史', before === 0 && afterClick === 1, `before=${before} afterClick=${afterClick}`);
  record('6 分等级标签', big === '6' && label.includes('中度'), `bigNum=${big} label=${label}`);
  record('复评时限适用条件文案', note.includes('待临床专业人员裁断') && note.includes('医嘱和机构流程'),
    `note含裁断=${note.includes('待临床专业人员裁断')}, 含医嘱机构流程=${note.includes('医嘱和机构流程')}`);
  record('无旧固定时限残留', !/30[-–]60\s*分钟后复评|1\s*小时内复评/.test(note), '旧串已清除');

  // 回放历史：点击历史条目，条数不得增加
  const itemCount = await page.$$eval('.tbk-history-item', (els) => els.length);
  await page.click('.tbk-history-item');
  await sleep(300);
  const afterReplay = await count();
  const bigReplay = await page.$eval('#bigNum', (el) => el.textContent.trim());
  record('回放历史不新增记录', afterReplay === afterClick && itemCount >= 1,
    `items=${itemCount} afterReplay=${afterReplay} (afterClick=${afterClick}) bigNum=${bigReplay}`);

  // 键盘：聚焦 3 → ArrowRight ×2 → 5；数字键 8 → 8
  await page.focus('#point_3');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const bigKb = await page.$eval('#bigNum', (el) => el.textContent.trim());
  await page.keyboard.press('8');
  const bigDigit = await page.$eval('#bigNum', (el) => el.textContent.trim());
  const focusable = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#nrsScale button')];
    return btns.length === 11 && btns.every((b) => b.tabIndex >= 0 && b.getAttribute('role') === 'radio' && b.getAttribute('aria-checked') !== null);
  });
  record('方向键选中 (3 → ArrowRight×2 → 5)', bigKb === '5', `bigNum=${bigKb}`);
  record('数字键直选 8', bigDigit === '8', `bigNum=${bigDigit}`);
  record('11 个评分按钮可聚焦且带 radio 语义', focusable, 'role=radio / aria-checked / tabIndex 齐全');

  // Tab 焦点顺序：第一个按钮可被 Tab 到达
  await page.keyboard.press('Tab');
  const activeTag = await page.evaluate(() => document.activeElement?.tagName + '#' + document.activeElement?.id);
  record('Tab 可聚焦到评分按钮', activeTag.includes('BUTTON'), `active=${activeTag}`);

  record('中文态无未捕获页面错误', errs.length === 0, errs.length ? errs.slice(0, 3).join(' | ') : '0 errors');

  /* ---------- 英文态 ---------- */
  const en = await browser.newPage();
  const enErrs = [];
  en.on('pageerror', (e) => enErrs.push(String(e)));
  await en.goto(`${BASE}/tools/clinical-nursing/pain-nrs.html?lang=en-US`, { waitUntil: 'networkidle0' });
  await sleep(300);
  await en.click('#point_7');
  await sleep(300);
  const enLabel = await en.$eval('#painLabel', (el) => el.textContent.trim());
  const enDesc = await en.$eval('#painDesc', (el) => el.textContent.trim());
  const enNote = await en.evaluate(() => document.getElementById('emrPre')?.textContent || '');
  const enScaleLabels = await en.$$eval('#nrsScale .lbl', (els) => els.map((x) => x.textContent.trim()).join('|'));
  const enResultText = await en.$eval('#result', (el) => el.innerText);
  record('英文态等级/说明无中文', !CJK.test(enLabel) && !CJK.test(enDesc), `label=${enLabel} desc=${enDesc.slice(0, 80)}`);
  record('英文态 EMR 记录无中文', !CJK.test(enNote), `note=${enNote.slice(0, 100)}`);
  record('英文态刻度标签无中文且含英文等级', !CJK.test(enScaleLabels) && /Moderate|Severe/.test(enScaleLabels), enScaleLabels);
  record('英文态结果区无中文残留', !CJK.test(enResultText), 'result innerText 无汉字');
  record('英文态无未捕获页面错误', enErrs.length === 0, enErrs.length ? enErrs.slice(0, 3).join(' | ') : '0 errors');

  // 指南页可访问且无双评/静息宣传
  const guide = await browser.newPage();
  await guide.goto(`${BASE}/guides/pain-nrs-guide.html`, { waitUntil: 'networkidle0' });
  const guideText = await guide.evaluate(() => document.body.innerText);
  record('指南页无双评/静息残留', !/静息|活动.{0,3}对照|双评/.test(guideText), 'guide 正文无 静息/双评 字样');

} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n==== 真机探针 ${results.length - failed.length}/${results.length} 通过 ====`);
process.exit(failed.length ? 1 : 0);
