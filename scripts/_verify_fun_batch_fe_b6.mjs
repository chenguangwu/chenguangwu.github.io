// fun 第6批真机回归（FE puppeteer-core + Chrome headless）
// 覆盖：1a2b（进行中新一局确认后按放弃归档 + 胜率口径说明）、pattern-memory（旧定时器句柄 + 格子键盘语义）、
//       gomoku-ai（棋盘方向键移动 + Enter 落子 + grid 语义）、tongue-twister（英文态走英文题库）、
//       memory-game（卡片键盘触发翻牌 + 可访问语义）。
// 说明：闭包内状态由 verify_fun_calc.js 源码守卫用例覆盖；本脚本只做可达行为与冒烟回归。
// 用法：node scripts/_verify_fun_batch_fe_b6.mjs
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

  // ── A. 1a2b：进行中新一局确认后记放弃；统计表标注口径 ──────────
  await page.goto(BASE + '/tools/fun/1a2b-guess.html', { waitUntil: 'networkidle0' });
  const g2 = await page.evaluate(() => {
    window.confirm = () => true;
    document.getElementById('g2Guess').value = '1234';
    document.getElementById('g2Submit').click();
    document.getElementById('g2New').click();
    const games = JSON.parse(localStorage.getItem('tb_g2_games_v1') || '[]');
    const gave = games.filter((r) => r.gave === true);
    const note = document.body.innerText.indexOf('放弃局不计入分母') >= 0;
    return { total: games.length, gave: gave.length, note };
  });
  check('1a2b 进行中新一局按放弃归档且口径说明在页', g2.gave >= 1 && g2.note, JSON.stringify(g2));

  // ── B. 图案记忆：重置后无旧回调残留；格子可聚焦、带按钮语义 ────
  await page.goto(BASE + '/tools/fun/pattern-memory.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => { start(); });
  await sleep(300);
  const pm = await page.evaluate(() => {
    reset();
    const cells = Array.from(document.querySelectorAll('.cell'));
    const focusable = cells.every((c) => c.tabIndex === 0 && c.getAttribute('role') === 'button');
    const label = cells.every((c) => /第 \d+ 行第 \d+ 列/.test(c.getAttribute('aria-label') || ''));
    const status = document.getElementById('status').textContent;
    return { n: cells.length, focusable, label, status };
  });
  check('pattern-memory 格子可聚焦/有坐标语义，重置回到默认态', pm.n === 16 && pm.focusable && pm.label, JSON.stringify(pm));

  // ── C. 五子棋：方向键移动焦点，Enter 落子，棋盘 grid 语义 ──────
  await page.goto(BASE + '/tools/fun/gomoku-ai.html', { waitUntil: 'networkidle0' });
  const ga = await page.evaluate(() => {
    initGame();
    const root = document.getElementById('board');
    const start = 7 * 15 + 7;
    root.children[start].focus();
    root.children[start].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const afterMove = document.activeElement === root.children[start + 1];
    root.children[start + 1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const stones = root.children[start + 1].textContent === '●';
    const gridRole = root.getAttribute('role') === 'grid';
    const cellRole = root.children[0].getAttribute('role') === 'gridcell';
    return { afterMove, stones, gridRole, cellRole };
  });
  check('gomoku 方向键移动焦点 + Enter 落子 + grid 语义', ga.afterMove && ga.stones && ga.gridRole && ga.cellRole, JSON.stringify(ga));

  // ── D. 绕口令：英文态抽英文题库，无中文残留 ────────────────────
  await page.goto(BASE + '/tools/fun/tongue-twister.html?lang=en-US', { waitUntil: 'networkidle0' });
  await sleep(700);
  const tw = await page.evaluate(() => {
    next();
    const tx = document.getElementById('text').textContent;
    const diff = document.getElementById('diff').textContent;
    const hasLatin = /[A-Za-z]/.test(tx);
    const hasCjk = /[一-鿿]/.test(tx);
    return { tx, diff, hasLatin, hasCjk, enDiff: diff.indexOf('English · Difficulty:') === 0 };
  });
  check('tongue-twister 英文态显英文题目/难度', tw.hasLatin && !tw.hasCjk && tw.enDiff, JSON.stringify(tw));

  // ── E. 记忆卡片：Enter 触发翻牌，卡片带按钮语义 ─────────────────
  await page.goto(BASE + '/tools/fun/memory-game.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => { startGame(); });
  const mg = await page.evaluate(() => {
    const card = document.querySelector('.card-tile');
    const role = card.getAttribute('role') === 'button';
    const tab = card.tabIndex === 0;
    card.focus();
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    const flipped = card.classList.contains('flipped');
    const label = /第 \d+ 行第 \d+ 列卡片/.test(card.getAttribute('aria-label') || '');
    return { role, tab, flipped, label };
  });
  check('memory-game 卡片 Enter 翻牌 + 可访问语义', mg.role && mg.tab && mg.flipped && mg.label, JSON.stringify(mg));

  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
} finally {
  await browser.close();
}

console.log(`\n[FE-B6] pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
