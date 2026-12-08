// fun 第3批真机回归（FE puppeteer-core + Chrome headless）
// 覆盖：click-speed（同分两局各记一条）、random-picker（重复行不放回只删一份）、
//       blink-counter（英文态动态结果无中文）、number-guess（胜利后锁定 + Enter 仅输入框触发）。
// 用法：node scripts/_verify_fun_batch_fe_b3.mjs
import puppeteer from '/Users/cgw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8143';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`[PASS] ${name}`); }
  else { fail++; console.log(`[FAIL] ${name} ${detail}`); }
}
const hasCjk = (s) => /[一-鿿]/.test(s || '');

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  // ── A. 点击速度：连续同分两局各记一条 ───────────────────────
  await page.goto(BASE + '/tools/fun/click-speed.html', { waitUntil: 'networkidle0' });
  const csq = await page.evaluate(() => {
    localStorage.removeItem('__tbn_click_speed');
    state = 'done'; clicks = 20; tick();
    window.__csqReset();
    state = 'done'; clicks = 20; tick();
    const h = JSON.parse(localStorage.getItem('__tbn_click_speed') || '[]');
    return { n: h.length, v: h.map((x) => x.v) };
  });
  check('click-speed 同分两局各记一条', csq.n === 2 && csq.v.join(',') === '20,20', JSON.stringify(csq));

  // ── B. 随机选择：重复行不放回只移除一份 ────────────────────
  await page.goto(BASE + '/tools/fun/random-picker.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    document.getElementById('items').value = 'A\nA\nB';
    document.getElementById('unique').checked = true;
    start();
  });
  await new Promise((r) => setTimeout(r, 1500));
  const rp = await page.evaluate(() => {
    const out = document.getElementById('output').textContent;
    return { out, poolLen: typeof pool !== 'undefined' && pool ? pool.length : 'na', hist: history || [] };
  });
  check('random-picker 重复行抽后剩余 2 条（只删一份）', rp.poolLen === 2, JSON.stringify(rp));

  // ── C. 眨眼计数：英文态完成结果为英文 ──────────────────────
  await page.goto(BASE + '/tools/fun/blink-counter.html?lang=en-US', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 600));
  const blinkRes = await page.evaluate(() => {
    startTest(); stopTest(true);
    return document.getElementById('result').textContent;
  });
  check('blink 英文态完成结果无中文', !hasCjk(blinkRes), blinkRes.slice(0, 120));

  // ── D. 猜数字：猜中后锁定，再次提交不追加历史 ──────────────
  await page.goto(BASE + '/tools/fun/number-guess.html', { waitUntil: 'networkidle0' });
  const ng = await page.evaluate(() => {
    target = 50; history = []; won = false;
    document.getElementById('guess').value = '50'; submitGuess();
    const h1 = history.length;
    document.getElementById('guess').value = '60'; submitGuess();
    const h2 = history.length;
    return { h1, h2, hist: history.join(','), out: document.getElementById('output').textContent };
  });
  check('number-guess 猜中后锁定不追加历史', ng.h1 === 1 && ng.h2 === 1 && ng.hist === '50', JSON.stringify(ng));
  // Enter 仅在猜测输入框触发：焦点落在重置按钮时按 Enter 不提交
  const ngEnter = await page.evaluate(() => {
    const btn = document.querySelector('button[onclick="reset()"]');
    btn.focus();
    const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
    btn.dispatchEvent(ev);
    return document.getElementById('guess').value;
  });
  check('number-guess 按钮焦点 Enter 不触发猜测', ngEnter === '60', `guess=${ngEnter}`);

  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
} finally {
  await browser.close();
}

console.log(`\n[FE-B3] pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
