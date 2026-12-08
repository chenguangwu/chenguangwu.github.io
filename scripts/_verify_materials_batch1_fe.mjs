// materials 第1批真机回归（puppeteer-core + Chrome headless，端口 8158）
// 覆盖：detector-35（分级/参考项/空态）、naimoxingpinggujisuan（单位链/1000h 深度）、
//       hooke-strain（压缩/不同模量对照/预设命名）、modulus-resilience（正值守卫/合法复算）、
//       bulk-modulus-e-nu（ν 上下界/E 正值守卫/拉胀合法例）。
// 用法：先起 `python3 -m http.server 8158 --directory <worktree>`，再 `node scripts/_verify_materials_batch1_fe.mjs`
import puppeteer from '/Users/cgw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const BASE = 'http://127.0.0.1:8158';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`[PASS] ${name}`); }
  else { fail++; console.log(`[FAIL] ${name} ${detail}`); }
}

async function setInputs(page, map) {
  await page.evaluate((m) => {
    for (const [k, v] of Object.entries(m)) {
      const el = document.getElementById(k);
      if (el) el.value = v;
    }
  }, map);
}
async function text(page, id) {
  return page.$eval('#' + id, (el) => el.textContent || '');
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

  // ── A. detector-35：优等品 + 参考项单列 ─────────────────────
  await page.goto(BASE + '/tools/materials/detector-35.html', { waitUntil: 'networkidle0' });
  await setInputs(page, { matType: 'concrete', batchNo: 'BM-TEST', strength: '42.5', flexural: '7.5', density: '2400', absorption: '6.5' });
  await page.click('button[onclick="calc()"]');
  const a1 = await text(page, 'res');
  check('detector-35 混凝土 42.5/7.5 → 优等品', a1.includes('优等品'), a1.slice(0, 160));
  check('detector-35 密度/吸水率标注参考项', a1.includes('参考项，未纳入分级判定'), a1.slice(0, 160));

  await setInputs(page, { matType: 'brick', strength: '12', flexural: '3.2' });
  await page.click('button[onclick="calc()"]');
  const a2 = await text(page, 'res');
  check('detector-35 砖 12/3.2 → 不合格品', a2.includes('不合格品'), a2.slice(0, 160));

  await setInputs(page, { strength: '', flexural: '' });
  await page.click('button[onclick="calc()"]');
  const a3 = await text(page, 'res');
  check('detector-35 空态守卫提示', a3.includes('请填写抗压强度与抗折强度'), a3.slice(0, 120));

  // ── B. 耐磨评估：单位链 + 1000h 深度 ──────────────────────
  await page.goto(BASE + '/tools/materials/naimoxingpinggujisuan.html', { waitUntil: 'networkidle0' });
  await setInputs(page, { v0: '20', v1: '0.6', v2: '20', v3: '2' });
  await page.click('button[onclick="calc();saveHistory()"]');
  const b1 = await text(page, 'res');
  check('耐磨 20HRC/μ0.6/P20/v2 → 1000h 2.34 mm', b1.includes('2.34'), b1.slice(0, 200));
  check('耐磨 Ws=1.62×10⁻8 mm³/N·m', b1.includes('1.62×10⁻8'), b1.slice(0, 200));
  check('耐磨 展示每米滑动距离磨深 hₛ (mm/m)', b1.includes('每米滑动距离磨深'), b1.slice(0, 200));

  await setInputs(page, { v3: '0' });
  await page.click('button[onclick="calc();saveHistory()"]');
  const b2 = await text(page, 'res');
  check('耐磨 滑速 0 → 空态守卫', b2.includes('请输入有效的参数'), b2.slice(0, 120));

  // ── C. 轴向应变：压缩示例 + 不同模量对照 ──────────────────
  await page.goto(BASE + '/tools/materials/hooke-strain.html', { waitUntil: 'networkidle0' });
  await setInputs(page, { s: '-100e6', E: '200e9' });
  await page.click('button[onclick="calcTool()"]');
  const c1 = await text(page, 'result');
  check('hooke 压缩 -100MPa/200GPa → ε=-0.00050', c1.includes('-0.00050'), c1.slice(0, 160));
  const presetLabels = await page.$$eval('#hooke_strainPresets button', (btns) => btns.map((b) => b.textContent.trim()).join('|'));
  check('hooke 预设为命名示例（压缩/铝合金对照）', presetLabels.includes('压缩示例') && presetLabels.includes('铝合金对照'), presetLabels);

  await setInputs(page, { s: '120e6', E: '70e9' });
  await page.click('button[onclick="calcTool()"]');
  const c2 = await text(page, 'result');
  check('hooke 铝合金 120MPa/70GPa → ε=0.00171', c2.includes('0.00171'), c2.slice(0, 160));

  // ── D. 回弹能：正值守卫 + 合法复算 ───────────────────────
  await page.goto(BASE + '/tools/materials/modulus-resilience.html', { waitUntil: 'networkidle0' });
  await setInputs(page, { sy: '-250e6', E: '200e9' });
  await page.click('button[onclick="calcTool()"]');
  const d1 = await text(page, 'result');
  check('resilience 负屈服强度 → 正值守卫', d1.includes('必须为正值'), d1.slice(0, 120));

  await setInputs(page, { sy: '350e6', E: '200e9' });
  await page.click('button[onclick="calcTool()"]');
  const d2 = await text(page, 'result');
  check('resilience 350MPa/200GPa → 306250.0 J/m³', d2.includes('306250.0'), d2.slice(0, 160));

  // ── E. 体积模量：ν 上下界 + E 正值 + 拉胀合法例 ───────────
  await page.goto(BASE + '/tools/materials/bulk-modulus-e-nu.html', { waitUntil: 'networkidle0' });
  await setInputs(page, { E: '200e9', nu: '0.5' });
  await page.click('button[onclick="calcTool()"]');
  const e1 = await text(page, 'result');
  check('bulk ν=0.5 → 须小于 0.5 守卫', e1.includes('须小于 0.5'), e1.slice(0, 120));

  await setInputs(page, { E: '200e9', nu: '-1' });
  await page.click('button[onclick="calcTool()"]');
  const e2 = await text(page, 'result');
  check('bulk ν=-1 → 须大于 −1 守卫', e2.includes('须大于 −1'), e2.slice(0, 120));

  await setInputs(page, { E: '-200e9', nu: '0.3' });
  await page.click('button[onclick="calcTool()"]');
  const e3 = await text(page, 'result');
  check('bulk E 为负 → 正值守卫', e3.includes('必须为正值'), e3.slice(0, 120));

  await setInputs(page, { E: '1e9', nu: '-0.3' });
  await page.click('button[onclick="calcTool()"]');
  const e4 = await text(page, 'result');
  check('bulk 拉胀 1GPa/ν=-0.3 → K=0.21 GPa', e4.includes('0.21'), e4.slice(0, 160));

  check('全程无页面 JS 报错', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}
console.log(`\n==== materials 第1批真机 ${pass} PASS / ${fail} FAIL ====`);
process.exit(fail ? 1 : 0);
