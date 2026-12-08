#!/usr/bin/env node
/**
 * nephrology 第1批 真机探针（Puppeteer + 无头 Chrome，非桩）
 * 覆盖：KTV 频次目标联动标尺 / 错误态清旧标尺；ca-p 白蛋白负值拦截/留空未校正；
 *       肾病综合征激素状态互斥单选；PET 白蛋白比值缺项/负值/零值区分。
 * 用法：先起 `python3 -m http.server 8157 --directory <worktree>`，再 `node scripts/_probe_neph_batch1.mjs`
 */
import { createRequire } from 'node:module';
const require = createRequire('/Users/cgw/node_modules/');
const puppeteer = require('puppeteer-core');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8157';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
}

async function setInput(page, id, value) {
  await page.evaluate(([id, value]) => {
    const el = document.getElementById(id);
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [id, value]);
  await sleep(120);
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

try {
  /* ---------- 1. 透析 Kt/V ---------- */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/nephrology/dialysis-ktv.html`, { waitUntil: 'networkidle0' });
    await sleep(200);

    // 每周2次：pre 30 / post 10 / 240min / WL 2 / PW 65 ⇒ spKt/V≈1.29，目标 1.8 ⇒ 不充分
    await setInput(page, 'preBUN', '30');
    await setInput(page, 'postBUN', '10');
    await setInput(page, 'duration', '240');
    await setInput(page, 'frequency', '2');
    await setInput(page, 'weightLoss', '2');
    await setInput(page, 'postWeight', '65');
    const txt2 = await page.$eval('#result', (el) => el.textContent);
    const bar2 = await page.$eval('#ktvRefBar', (el) => el.innerHTML);
    record('KTV 每周2次判不充分', txt2.includes('透析不充分') && txt2.includes('目标spKt/V：1.8'),
      `结论含「透析不充分」=${txt2.includes('透析不充分')}, 目标行=${txt2.includes('目标spKt/V：1.8')}`);
    record('KTV 标尺标题随频次目标(1.8)', bar2.includes('目标≥1.8'), `bar标题含目标≥1.8=${bar2.includes('目标≥1.8')}`);

    // 错误态：post ≥ pre ⇒ 早退，旧标尺必须清空
    await setInput(page, 'preBUN', '20');
    await setInput(page, 'postBUN', '25');
    const txtBad = await page.$eval('#result', (el) => el.textContent);
    const barBad = await page.$eval('#ktvRefBar', (el) => el.innerHTML);
    record('KTV BUN倒置提示', txtBad.includes('请输入有效的BUN数值'), `提示=${txtBad.includes('请输入有效的BUN数值')}`);
    record('KTV 错误态旧标尺已清空', barBad === '', `barHTML长度=${barBad.length}`);

    record('KTV 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* ---------- 2. 钙磷乘积 ---------- */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/nephrology/ca-p-product.html`, { waitUntil: 'networkidle0' });
    await sleep(200);

    // 白蛋白 -5 ⇒ 拦截
    await setInput(page, 'calcium', '2.2');
    await setInput(page, 'phosphorus', '1.8');
    await setInput(page, 'albumin', '-5');
    await setInput(page, 'ckdStage', 'g3');
    const txtNeg = await page.$eval('#result', (el) => el.textContent);
    const barNeg = await page.$eval('#ca_p_productRefBar', (el) => el.innerHTML);
    record('ca-p 白蛋白负值拦截', txtNeg.includes('血清白蛋白输入无效') && !txtNeg.includes('显著升高') && !txtNeg.includes('达标'),
      `提示=${txtNeg.includes('血清白蛋白输入无效')}, 未出结论=${!txtNeg.includes('显著升高')}`);
    record('ca-p 拦截态旧标尺清空', barNeg === '', `barHTML长度=${barNeg.length}`);

    // 白蛋白留空 ⇒ 未测定，按测得钙
    await setInput(page, 'albumin', '');
    const txtEmpty = await page.$eval('#result', (el) => el.textContent);
    record('ca-p 白蛋白留空标注未校正', txtEmpty.includes('白蛋白未填写：校正钙按测得钙'),
      `依据行=${txtEmpty.includes('白蛋白未填写：校正钙按测得钙')}`);

    // 正常：Ca 5.2 / P 1.8 / Alb 35 / g4 ⇒ 校正钙 5.30，乘积 9.54 显著升高
    await setInput(page, 'calcium', '5.2');
    await setInput(page, 'phosphorus', '1.8');
    await setInput(page, 'albumin', '35');
    await setInput(page, 'pth', '300');
    await setInput(page, 'ckdStage', 'g4');
    const txtOk = await page.$eval('#result', (el) => el.textContent);
    record('ca-p 正常例 5.30 / 9.54 显著升高', txtOk.includes('5.30') && txtOk.includes('9.54') && txtOk.includes('显著升高'),
      `含5.30=${txtOk.includes('5.30')}, 含9.54=${txtOk.includes('9.54')}, 显著升高=${txtOk.includes('显著升高')}`);

    record('ca-p 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* ---------- 3. 肾病综合征 ---------- */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/nephrology/nephrotic-syndrome.html`, { waitUntil: 'networkidle0' });
    await sleep(200);

    const radioInfo = await page.evaluate(() => {
      const rs = [...document.querySelectorAll('input[name=steroidStatus]')];
      const checked = rs.filter((r) => r.checked).map((r) => r.value);
      return { count: rs.length, types: [...new Set(rs.map((r) => r.type))], checked };
    });
    record('激素状态为4项单选组', radioInfo.count === 4 && radioInfo.types[0] === 'radio' && radioInfo.checked[0] === 'none',
      `count=${radioInfo.count}, type=${radioInfo.types.join('/')}, checked=${radioInfo.checked.join(',')}`);

    await setInput(page, 'age', 'child');
    await setInput(page, 'onset', 'insidious');
    await setInput(page, 'lm', 'normal');
    await setInput(page, 'if', 'negative');
    await setInput(page, 'em', 'foot_fusion');
    await page.evaluate(() => { document.getElementById('steroidResponse').checked = true; document.getElementById('steroidResponse').dispatchEvent(new Event('change', { bubbles: true })); });
    await sleep(150);
    const txt = await page.$eval('#result', (el) => el.textContent);
    record('儿童微小病变+激素敏感', txt.includes('微小病变(MCD)'), `含MCD=${txt.includes('微小病变(MCD)')}`);

    // 互斥：勾选抵抗后，敏感不得仍选中
    await page.evaluate(() => { document.getElementById('steroidResist').checked = true; document.getElementById('steroidResist').dispatchEvent(new Event('change', { bubbles: true })); });
    await sleep(150);
    const afterResist = await page.evaluate(() => {
      const rs = [...document.querySelectorAll('input[name=steroidStatus]')];
      return { checked: rs.filter((r) => r.checked).map((r) => r.value), responseChecked: document.getElementById('steroidResponse').checked };
    });
    record('互斥：选抵抗后敏感取消', afterResist.checked.join(',') === 'resist' && afterResist.responseChecked === false,
      `checked=${afterResist.checked.join(',')}, response=${afterResist.responseChecked}`);

    record('nephrotic 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  /* ---------- 4. 腹膜平衡试验 ---------- */
  {
    const page = await browser.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${BASE}/tools/nephrology/peritoneal-equilibrium.html`, { waitUntil: 'networkidle0' });
    await sleep(200);

    // 负值 ⇒ 无效提示，其余分型照常
    await setInput(page, 'dpAlb', '-0.03');
    const txtNeg = await page.$eval('#result', (el) => el.textContent);
    record('PET 白蛋白负值标注无效', txtNeg.includes('D/P 白蛋白输入无效') && txtNeg.includes('低平均转运'),
      `无效提示=${txtNeg.includes('D/P 白蛋白输入无效')}, 分型仍出=${txtNeg.includes('低平均转运')}`);

    // 留空 ⇒ 未评估
    await setInput(page, 'dpAlb', '');
    const txtEmpty = await page.$eval('#result', (el) => el.textContent);
    record('PET 白蛋白留空标注未评估', txtEmpty.includes('D/P 白蛋白未填写：该指标未评估'),
      `未评估行=${txtEmpty.includes('D/P 白蛋白未填写：该指标未评估')}`);

    // 合法零值 ⇒ 显示 0.00，不走无效/未评估分支
    await setInput(page, 'dpAlb', '0');
    const txtZero = await page.$eval('#result', (el) => el.textContent);
    record('PET 零值按合法值显示', txtZero.includes('D/P白蛋白 = 0.00') && !txtZero.includes('输入无效') && !txtZero.includes('未评估'),
      `0.00=${txtZero.includes('D/P白蛋白 = 0.00')}`);

    record('PET 无页面脚本错误', errs.length === 0, errs.join(' | '));
    await page.close();
  }

  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== ${results.length - fails.length}/${results.length} passed ====`);
  if (fails.length) { console.log('FAILS:', fails.map((f) => f.name).join(', ')); process.exit(1); }
} finally {
  await browser.close();
}
