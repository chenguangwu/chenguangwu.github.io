// fun 第4批真机回归（FE puppeteer-core + Chrome headless）
// 覆盖：gomoku-ai（终局锁定后不得继续落子）、snake-game（填满棋盘判胜不死循环）、
//       minesweeper（重开/切难度不残留旧弹窗）、sliding-puzzle（手动移动后自动还原可还原）、
//       anagram-game（英文态动态提示无中文）。
// 用法：node scripts/_verify_fun_batch_fe_b4.mjs
import puppeteer from '/Users/cgw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8143';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`[PASS] ${name}`); }
  else { fail++; console.log(`[FAIL] ${name} ${detail}`); }
}
const hasCjk = (s) => /[一-鿿]/.test(s || '');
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

  // ── A. 五子棋：连成五子后锁定，再点空位不追加棋子 ────────────
  await page.goto(BASE + '/tools/fun/gomoku-ai.html', { waitUntil: 'networkidle0' });
  const g = await page.evaluate(() => {
    initGame();
    place(0, 0, BLACK); place(0, 1, BLACK); place(0, 2, BLACK);
    place(0, 3, BLACK); place(0, 4, BLACK);
    const overAfterWin = gameOver;
    const n1 = history.length;
    playerMove(1, 0);
    const n2 = history.length;
    return { overAfterWin, n1, n2, banner: document.getElementById('gaOutcome').className };
  });
  check('gomoku 终局锁定后不再落子', g.overAfterWin === true && g.n1 === 5 && g.n2 === 5 && /win/.test(g.banner), JSON.stringify(g));

  // ── B. 贪吃蛇：棋盘填满直接判胜，不进入随机找空位死循环 ──────
  await page.goto(BASE + '/tools/fun/snake-game.html', { waitUntil: 'networkidle0' });
  const s = await page.evaluate(() => {
    snake = [];
    for (let i = 0; i < TILE_COUNT * TILE_COUNT; i++) {
      snake.push({ x: i % TILE_COUNT, y: Math.floor(i / TILE_COUNT) });
    }
    placeFood();
    return {
      running: gameRunning,
      overlay: document.getElementById('gameOverOverlay').style.display,
      title: document.getElementById('goTitle').textContent,
    };
  });
  check('snake 填满棋盘判胜利结束', s.running === false && s.overlay === 'flex', JSON.stringify(s));

  // ── C. 扫雷：重开 / 切难度后不残留旧局结果弹窗 ──────────────
  await page.goto(BASE + '/tools/fun/minesweeper.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => { restartGame(); setDifficulty('medium'); });
  const m = await page.evaluate(() => document.getElementById('gameOverlay').classList.contains('show'));
  check('minesweeper 重开切难度无旧弹窗残留', m === false, `overlay.show=${m}`);

  // ── D. 滑动拼图：手动移动后自动还原能回到有序棋盘 ───────────
  await page.goto(BASE + '/tools/fun/sliding-puzzle.html', { waitUntil: 'networkidle0' });
  await page.evaluate(() => {
    startGame();
    const empt = document.querySelector('.tile-empty');
    const emptyIdx = +empt.dataset.idx;
    const total = document.querySelectorAll('.tile').length;
    const gs = Math.sqrt(total);
    const neighbors = [emptyIdx - 1, emptyIdx + 1, emptyIdx - gs, emptyIdx + gs]
      .filter((i) => i >= 0 && i < total);
    document.querySelector(`[data-idx="${neighbors[0]}"]`).click();
    solveAnimation();
  });
  await sleep(3500);
  const sl = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('.tile')].map((t) => t.classList.contains('tile-empty') ? 0 : +t.textContent);
    const total = tiles.length;
    for (let i = 0; i < total - 1; i++) if (tiles[i] !== i + 1) return { solved: false, tiles: tiles.join(',') };
    return { solved: tiles[total - 1] === 0, tiles: tiles.join(',') };
  });
  check('sliding-puzzle 手动移动后演示还原成功', sl.solved === true, sl.tiles);

  // ── E. 拼词：英文态短词提示为英文，无中文残留 ────────────────
  await page.goto(BASE + '/tools/fun/anagram-game.html?lang=en-US', { waitUntil: 'networkidle0' });
  await sleep(600);
  const a = await page.evaluate(() => {
    newRound();
    document.getElementById('answer').value = 'ab';
    check();
    return document.getElementById('output').textContent;
  });
  check('anagram 英文态动态提示无中文', !hasCjk(a), a.slice(0, 120));

  if (errors.length) console.log('pageerrors:', errors.slice(0, 5));
} finally {
  await browser.close();
}

console.log(`\n[FE-B4] pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
