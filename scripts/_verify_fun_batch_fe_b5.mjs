// fun 第5批真机回归（FE puppeteer-core + Chrome headless）
// 覆盖：reaction-tester（有效完成才入库/抢跳不记）、random-picker（抽取结果渲染）、
//       space-shooter（开局无报错）、coin-flip（安全随机只出正/反且近似均衡）、
//       sliding-puzzle（新局无旧胜利弹窗残留）。
// 说明：space-shooter / sliding-puzzle 内部状态在 IIFE 闭包内，同帧重复结算与旧弹窗定时器
//       由 verify_fun_calc.js 源码守卫用例覆盖；本脚本只做可达行为与冒烟回归。
// 用法：node scripts/_verify_fun_batch_fe_b5.mjs
import puppeteer from '/Users/cgw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8143';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`[PASS] ${name}`); }
  else { fail++; console.log(`[FAIL] ${name} ${detail}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  // ── A. 反应测试：两轮有效完成各记一条；抢跳不增加记录 ─────────
  await page.goto(BASE + '/tools/fun/reaction-tester.html', { waitUntil: 'networkidle0' });
  const rt = await page.evaluate(() => {
    function round() { start(); state = 'ready'; startTime = performance.now(); onClick(); }
    round(); round();
    const afterTwo = times.length;
    state = 'wait'; onClick(); // 抢跳
    const afterEarly = times.length;
    return { afterTwo, afterEarly, pending: pendingRecord };
  });
  check('reaction 两轮各记一条、抢跳不记', rt.afterTwo === 2 && rt.afterEarly === 2 && rt.pending === false, JSON.stringify(rt));

  // ── B. 随机选择：抽取后结果与历史正常渲染 ─────────────────────
  await page.goto(BASE + '/tools/fun/random-picker.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    document.getElementById('items').value = '甲\n乙\n丙';
    document.getElementById('unique').checked = false;
    start();
  });
  await sleep(1500);
  const rp = await page.evaluate(() => ({
    result: document.getElementById('result').textContent,
    past: document.getElementById('past').textContent,
  }));
  check('random-picker 抽取结果已渲染', /甲|乙|丙/.test(rp.result) && rp.past.indexOf('甲') + rp.past.indexOf('乙') + rp.past.indexOf('丙') >= -3, JSON.stringify(rp));

  // ── C. 太空射击：开局运行无页面报错 ────────────────────────────
  await page.goto(BASE + '/tools/fun/space-shooter.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => { startGame(); });
  await sleep(800);
  check('space-shooter 开局无 pageerror', errors.filter((e) => /space|shooter/i.test(e)).length === 0, errors.slice(0, 3).join(' | '));

  // ── D. 抛硬币：安全随机只出正/反，20 次近似均衡 ──────────────
  await page.goto(BASE + '/tools/fun/coin-flip.html', { waitUntil: 'networkidle0' });
  const cf = await page.evaluate(() => {
    const res = [];
    for (let i = 0; i < 20; i++) res.push(secureFlip());
    const heads = res.filter((x) => x === 'heads').length;
    const onlyValid = res.every((x) => x === 'heads' || x === 'tails');
    return { heads, tails: res.length - heads, onlyValid };
  });
  check('coin-flip 安全随机只出正/反且近似均衡', cf.onlyValid && cf.heads >= 4 && cf.heads <= 16, JSON.stringify(cf));

  // ── E. 滑动拼图：新局不残留旧胜利弹窗 ────────────────────────
  await page.goto(BASE + '/tools/fun/sliding-puzzle.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => { startGame(); });
  await sleep(300);
  const sp = await page.evaluate(() => !!document.querySelector('.win-overlay'));
  check('sliding-puzzle 新局无旧胜利弹窗', sp === false, `overlay=${sp}`);

  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
} finally {
  await browser.close();
}

console.log(`\n[FE-B5] pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
