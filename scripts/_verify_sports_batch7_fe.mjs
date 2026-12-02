// sports 第7批真机回归（FE puppeteer-core + Chrome headless，端口 8142）
// 覆盖：convert-29（0 值放行/无等级建议）、pingpangqiu（全场核对一致/不一致）、
//       yoga-pose-generator（历史恢复原序列）、dianjiezhi（去 1.5 倍处方）、rater-34（发球直接得分口径）。
// 用法：node scripts/_verify_sports_batch7_fe.mjs
import puppeteer from '/Users/cgw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8142';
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

  // ── A. convert-29：0 值放行；无等级/人群参考；负数拒绝 ──────────
  await page.goto(BASE + '/tools/sports/convert-29.html', { waitUntil: 'networkidle0' });
  const c29zero = await page.evaluate(() => {
    document.getElementById('kick').value = '0';
    document.getElementById('height').value = '170';
    calc();
    const t = document.getElementById('res').innerText;
    return {
      ratio: t.indexOf('柔韧指数 = 0.00') >= 0,
      head: t.indexOf('170.0 cm') >= 0,
      noGrade: t.indexOf('偏硬') < 0 && t.indexOf('普通成人多在') < 0 && t.indexOf('训练建议') < 0,
      hasLimit: t.indexOf('不能单独作为柔韧性评估依据') >= 0,
    };
  });
  check('convert-29 kick=0 出 0.00 比值/170.0cm，无等级与人群参考，含局限性提示',
    c29zero.ratio && c29zero.head && c29zero.noGrade && c29zero.hasLimit, JSON.stringify(c29zero));

  const c29neg = await page.evaluate(() => {
    document.getElementById('kick').value = '-10';
    document.getElementById('height').value = '170';
    calc();
    return document.getElementById('res').innerText.indexOf('踢腿高度不能为负数') >= 0;
  });
  check('convert-29 负数踢腿被拒并提示', c29neg);

  // ── B. 乒乓：全场核对不一致 / 一致 ─────────────────────────────
  await page.goto(BASE + '/tools/sports/pingpangqiu-xiangchi-faqiu-defen.html', { waitUntil: 'networkidle0' });
  const ppMis = await page.evaluate(() => {
    document.getElementById('v6').value = '14';
    document.getElementById('v7').value = '11';
    calc();
    return document.getElementById('res').innerText.indexOf('与全场记录 14 得 / 11 失不一致') >= 0;
  });
  check('乒乓 全场 14/11 与环节合计 13/11 不一致提示', ppMis);

  const ppOk = await page.evaluate(() => {
    document.getElementById('v6').value = '13';
    document.getElementById('v7').value = '11';
    calc();
    return document.getElementById('res').innerText.indexOf('全场核对一致：两环节合计与全场记录相符') >= 0;
  });
  check('乒乓 全场 13/11 核对一致', ppOk);

  // ── C. 瑜伽：历史恢复原序列（不重新随机） ──────────────────────
  await page.goto(BASE + '/tools/sports/yoga-pose-generator.html', { waitUntil: 'networkidle0' });
  await sleep(200);
  const yoga = await page.evaluate(async () => {
    // 第一次生成并落历史
    document.getElementById('focus').value = 'flexibility';
    generate();
    await new Promise((r) => setTimeout(r, 150));
    const firstNames = Array.from(document.querySelectorAll('.pose-name')).map((e) => e.textContent);
    const last = TBKit.history.list()[TBKit.history.list().length - 1];
    const saved = last && last.d && last.d.__yogaSeq ? JSON.parse(last.d.__yogaSeq) : null;
    const savedNames = saved ? saved.sequence.map((p) => p.name) : [];
    // 改条件再生成一次，覆盖当前结果
    document.getElementById('focus').value = 'strength';
    generate();
    await new Promise((r) => setTimeout(r, 150));
    const afterRegen = Array.from(document.querySelectorAll('.pose-name')).map((e) => e.textContent);
    // 点击第一条历史（flexibility 那次）恢复
    const btn = document.querySelector('#yoga_pose_generatorHist .tbk-history-item');
    if (!btn) return { err: 'no history item' };
    btn.click();
    await new Promise((r) => setTimeout(r, 150));
    const restored = Array.from(document.querySelectorAll('.pose-name')).map((e) => e.textContent);
    return { firstNames, savedNames, afterRegen, restored,
      restoredMatchSaved: JSON.stringify(restored) === JSON.stringify(savedNames),
      restoredDiffRegen: JSON.stringify(restored) !== JSON.stringify(afterRegen) };
  });
  check('瑜伽 历史记录保存完整序列，点击恢复与存档一致且非重新随机',
    yoga.restoredMatchSaved && yoga.restoredDiffRegen && yoga.savedNames.length > 0, JSON.stringify({ n: yoga.savedNames.length, match: yoga.restoredMatchSaved, diff: yoga.restoredDiffRegen }));

  // ── D. 电解质：去 1.5 倍处方，出汗量仅作输入回显 ───────────────
  await page.goto(BASE + '/tools/sports/dianjiezhi-diushi-buchong.html', { waitUntil: 'networkidle0' });
  const dj = await page.evaluate(() => {
    document.getElementById('v0').value = '2.0';
    document.getElementById('v1').value = '50';
    calc();
    const t = document.getElementById('res').innerText;
    return {
      na: t.indexOf('2300 mg') >= 0,
      salt: t.indexOf('5.85 g') >= 0,
      sweat: t.indexOf('2.00 L') >= 0 && t.indexOf('出汗量（本次输入）') >= 0,
      noOld: t.indexOf('3.00 L') < 0 && t.indexOf('参考上限') < 0 && t.indexOf('×1.5') < 0,
      noRx: t.indexOf('不给出固定补液量处方') >= 0,
    };
  });
  check('电解质 2300mg/5.85g/2.00L 回显，无 1.5 倍与上限表述，含无固定处方提示',
    dj.na && dj.salt && dj.sweat && dj.noOld && dj.noRx, JSON.stringify(dj));

  // ── E. rater-34：发球直接得分口径偏弱建议 ──────────────────────
  await page.goto(BASE + '/tools/sports/rater-34.html', { waitUntil: 'networkidle0' });
  const r34 = await page.evaluate(() => {
    document.getElementById('serve').value = '10';
    document.getElementById('serveOk').value = '1';
    calc();
    const t = document.getElementById('res').innerText;
    const label = document.getElementById('serveOk').closest('.input-row').innerText;
    return {
      weak: t.indexOf('发球直接得分率不足') >= 0,
      label: label.indexOf('发球直接得分次数') >= 0,
      noAmbiguous: document.body.innerHTML.indexOf('发球得分/有效次数') < 0,
    };
  });
  check('rater-34 发球 1/10 触发直接得分口径偏弱建议，标签统一为直接得分次数',
    r34.weak && r34.label && r34.noAmbiguous, JSON.stringify(r34));

  const errs = errors.filter((e) => !/favicon/i.test(e));
  check('五页无未捕获 JS 错误', errs.length === 0, errs.join(' | '));

  console.log(`\n==== sports 第7批真机: ${pass} pass / ${fail} fail ====`);
  process.exit(fail ? 1 : 0);
} finally {
  await browser.close();
}
