// fun 第1批真机回归（FE  puppeteer-core + Chrome headless）
// 覆盖：keyboard-heatmap（示例独立预览不污染统计）、sequence-puzzle（连续同分各记一条）、
//       jimao-3a-game（画布/替代表随语言切换 + 入口语言标注）、coin-toss-streak（按局归档最长连胜 + 清除历史）。
// 用法：node scripts/_verify_fun_batch_fe_b1.mjs
import puppeteer from '/Users/cgw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8143';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`[PASS] ${name}`); }
  else { fail++; console.log(`[FAIL] ${name} ${detail}`); }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  // ── A. 键盘热力图：示例预览不计入真实统计 ─────────────────────
  await page.goto(BASE + '/tools/fun/keyboard-heatmap.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.removeItem('kbd_heatmap'));
  await page.reload({ waitUntil: 'networkidle0' });
  const before = await page.$eval('#totalKeys', (el) => el.textContent.trim());
  await page.click('button[onclick="loadSample()"]');
  const afterSample = await page.$eval('#totalKeys', (el) => el.textContent.trim());
  const sampleText = await page.$eval('#typeArea', (el) => el.value);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('kbd_heatmap') || 'null'));
  check('heatmap 载入示例后总按键仍为 0', before === '0' && afterSample === '0', `before=${before} after=${afterSample}`);
  check('heatmap 示例文本已填入输入框', sampleText.length > 0);
  check('heatmap 示例未写入本地统计', !stored || (!stored.total && Object.keys(stored.counts || {}).length === 0), JSON.stringify(stored));
  // 真实键入一次才计数
  await page.$eval('#typeArea', (el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })));
  const afterType = await page.$eval('#totalKeys', (el) => el.textContent.trim());
  check('heatmap 真实键入后总按键为 1', afterType === '1', `afterType=${afterType}`);

  // ── B. 数列谜题：连续同分对局各存一条历史 ───────────────────
  await page.goto(BASE + '/tools/fun/sequence-puzzle.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.removeItem('__tbn_sequence_puzzle'));
  const seqHist = await page.evaluate(() => {
    score = 5; finish(); window.__esqReset(); score = 5; finish();
    return JSON.parse(localStorage.getItem('__tbn_sequence_puzzle') || '[]').length;
  });
  check('sequence-puzzle 两局同分各记一条历史', seqHist === 2, `n=${seqHist}`);

  // ── C. 几猫介绍页：画布标签/替代表随语言切换 + 入口标注 ──────
  await page.goto(BASE + '/tools/fun/jimao-3a-game.html', { waitUntil: 'networkidle0' });
  const zhAlt = await page.$eval('#jmRouteAlt tbody', (el) => el.textContent);
  const zhAria = await page.$eval('#jmRouteMap', (el) => el.getAttribute('aria-label'));
  check('jimao 中文态替代表为中文节点名', /出生点|集装箱堆场|泊位/.test(zhAlt), zhAlt);
  check('jimao 中文态 aria-label 为中文', /出生点|集装箱堆场/.test(zhAria), zhAria);
  const noticeZh = await page.evaluate(() => {
    const ps = [...document.querySelectorAll('.jm-note')];
    return ps.map((p) => p.textContent).join(' ');
  });
  check('jimao 入口处标注游戏本体仅简体中文', /简体中文/.test(noticeZh), noticeZh.slice(0, 120));

  await page.goto(BASE + '/tools/fun/jimao-3a-game.html?lang=en-US', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 150));
  const enAlt = await page.$eval('#jmRouteAlt tbody', (el) => el.textContent);
  const enAria = await page.$eval('#jmRouteMap', (el) => el.getAttribute('aria-label'));
  check('jimao 英文态替代表为英文节点名', /Spawn|Container Yard|Berth/.test(enAlt), enAlt);
  check('jimao 英文态 aria-label 为英文', /Spawn|Container Yard/.test(enAria), enAria);

  // ── D. 抛币连胜：按局归档最长连胜，可独立清除历史 ────────────
  await page.goto(BASE + '/tools/fun/coin-toss-streak.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.removeItem('__tbn_coin_toss_streak'));
  await page.evaluate(() => flip10());
  await page.evaluate(() => reset());
  await page.evaluate(() => flip10());
  await page.evaluate(() => reset());
  const coinHist = await page.evaluate(() => JSON.parse(localStorage.getItem('__tbn_coin_toss_streak') || '[]'));
  check('coin-streak 两局各归档一条最长连胜', coinHist.length === 2, `n=${coinHist.length}`);
  check('coin-streak 归档值为本局最长连胜', coinHist.every((h) => typeof h.v === 'number' && h.v >= 1), JSON.stringify(coinHist));
  await page.evaluate(() => clearHistory());
  const coinAfterClear = await page.evaluate(() => JSON.parse(localStorage.getItem('__tbn_coin_toss_streak') || '[]').length);
  check('coin-streak 清除历史后持久记录为空', coinAfterClear === 0, `n=${coinAfterClear}`);

  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
} finally {
  await browser.close();
}

console.log(`\n[FE-B1] pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
