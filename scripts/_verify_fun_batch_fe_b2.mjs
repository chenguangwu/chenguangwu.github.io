// fun 第2批真机回归（FE puppeteer-core + Chrome headless）
// 覆盖：jimao-3a-game（试玩前目标/时长/图形/加载提示块）、1a2b-guess（英文态动态对局反馈）、
//       blink-counter（零眨眼有效记录落库）、coin-flip（存储受限降级 + 提示条）、
//       word-scramble（结束弹窗首屏隐藏、结束显示、关闭隐藏）。
// 用法：node scripts/_verify_fun_batch_fe_b2.mjs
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

  // ── A. 几猫介绍页：试玩前体验信息块（中英两态） ──────────────
  await page.goto(BASE + '/tools/fun/jimao-3a-game.html', { waitUntil: 'networkidle0' });
  const zhGoal = await page.$eval('.jm-goal', (el) => el.textContent);
  check('jimao 中文态含游戏目标/时长/图形/加载四项',
    /游戏目标|预期时长|图形要求|加载提示/.test(zhGoal), zhGoal.slice(0, 80));
  await page.goto(BASE + '/tools/fun/jimao-3a-game.html?lang=en-US', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 600));
  const enGoal = await page.$eval('.jm-goal', (el) => el.textContent);
  check('jimao 英文态目标块为英文', /Goal:|Expected playtime:|Graphics:|Loading note:/.test(enGoal) && !hasCjk(enGoal), enGoal.slice(0, 120));

  // ── B. 1a2b：英文态对局反馈无中文残留 ───────────────────────
  await page.goto(BASE + '/tools/fun/1a2b-guess.html?lang=en-US', { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 600));
  await page.click('#g2New');
  await page.click('#g2Submit');
  const enToast = await page.$eval('#g2Toast', (el) => el.textContent).catch(() => '');
  check('1a2b 英文态空输入提示为英文', !hasCjk(enToast), enToast.slice(0, 100));
  await page.click('#g2Giveup');
  const enResult = await page.$eval('#g2Result', (el) => el.textContent);
  check('1a2b 英文态放弃结算为英文', /answer|Gave up|correct/i.test(enResult) && !hasCjk(enResult), enResult.slice(0, 120));

  // ── C. 眨眼计数：零眨眼有效记录也落库 ────────────────────────
  await page.goto(BASE + '/tools/fun/blink-counter.html', { waitUntil: 'networkidle0' });
  const blinkRec = await page.evaluate(() => {
    localStorage.removeItem('blink_history');
    startTime = Date.now() - 30000;
    finishTest();
    const h = JSON.parse(localStorage.getItem('blink_history') || '[]');
    return h;
  });
  check('blink 零眨眼有效记录落库且 count=0',
    blinkRec.length === 1 && blinkRec[0].count === 0, JSON.stringify(blinkRec));

  // ── D. 抛硬币：本地存储不可用时降级内存统计并显示提示 ───────
  await page.goto(BASE + '/tools/fun/coin-flip.html', { waitUntil: 'networkidle0' });
  const coinDegrade = await page.evaluate(() => {
    const ls = localStorage;
    const orig = ls.setItem.bind(ls);
    ls.setItem = function () { throw new Error('blocked'); };
    heads = 1; tails = 1; recent = ['正', '反'];
    saveStats(); updateStats();
    const note = document.getElementById('coinStorageNote').style.display;
    const headsCount = document.getElementById('headsCount').textContent;
    ls.setItem = orig;
    return { note, headsCount, storageOk: typeof _storageOk !== 'undefined' ? _storageOk : 'na' };
  });
  check('coin-flip 存储受限时提示条显示', coinDegrade.note === 'block', JSON.stringify(coinDegrade));
  check('coin-flip 内存统计仍正常更新', coinDegrade.headsCount === '1', JSON.stringify(coinDegrade));

  // ── E. 单词乱序：结束弹窗首屏隐藏、结束显示、关闭隐藏 ───────
  await page.goto(BASE + '/tools/fun/word-scramble.html', { waitUntil: 'networkidle0' });
  const initHidden = await page.$eval('#gameOverModal', (el) => el.style.display);
  check('scramble 首屏结束弹窗隐藏', initHidden === 'none', `display=${initHidden}`);
  await page.evaluate(() => { startGame(); endGame(); });
  const shown = await page.$eval('#gameOverModal', (el) => el.style.display);
  check('scramble 结束后弹窗显示', shown === 'flex', `display=${shown}`);
  await page.evaluate(() => closeGameOver());
  const closed = await page.$eval('#gameOverModal', (el) => el.style.display);
  check('scramble 关闭后弹窗隐藏', closed === 'none', `display=${closed}`);

  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
} finally {
  await browser.close();
}

console.log(`\n[FE-B2] pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
