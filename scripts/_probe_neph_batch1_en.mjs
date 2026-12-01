#!/usr/bin/env node
/**
 * nephrology 第1批 英文态真机探针：触发本批新增的空态/无效/未评估分支，确认本批新增文案已英译、无新 CJK。
 * 用法：8157 服务已起；`node scripts/_probe_neph_batch1_en.mjs`
 */
import { createRequire } from 'node:module';
const require = createRequire('/Users/cgw/node_modules/');
const puppeteer = require('puppeteer-core');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8157';
const CJK = /[\u4e00-\u9fff]/;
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
  await sleep(700);
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

try {
  // ca-p 白蛋白负值（英文态无效提示）+ 留空依据行
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/tools/nephrology/ca-p-product.html?lang=en-US`, { waitUntil: 'networkidle0' });
    await sleep(1000);
    await setInput(page, 'calcium', '2.2');
    await setInput(page, 'phosphorus', '1.8');
    await setInput(page, 'albumin', '-5');
    await setInput(page, 'ckdStage', 'g3');
    let txt = await page.$eval('#result', (el) => el.textContent);
    record('EN ca-p 负值提示已英译', txt.includes('Invalid serum albumin') && !CJK.test(txt.split('Invalid serum albumin')[1] || ''),
      `text="${txt.slice(0, 120)}"`);
    await setInput(page, 'albumin', '');
    txt = await page.$eval('#result', (el) => el.textContent);
    record('EN ca-p 未校正依据行已英译', txt.includes('Albumin not entered: corrected calcium is based on measured Ca'),
      `text="${txt.slice(0, 120)}"`);
    await page.close();
  }
  // PET 负值 / 留空：本批新增两条 li 必须英译
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/tools/nephrology/peritoneal-equilibrium.html?lang=en-US`, { waitUntil: 'networkidle0' });
    await sleep(1000);
    await setInput(page, 'dpAlb', '-0.03');
    let txt = await page.$eval('#result', (el) => el.textContent);
    record('EN PET 负值 li 已英译', txt.includes('Invalid D/P albumin ratio') && !txt.includes('白蛋白输入无效'),
      `含英文=${txt.includes('Invalid D/P albumin ratio')}`);
    await setInput(page, 'dpAlb', '');
    txt = await page.$eval('#result', (el) => el.textContent);
    record('EN PET 未评估 li 已英译', txt.includes('D/P albumin ratio not entered') && !txt.includes('白蛋白未填写'),
      `含英文=${txt.includes('D/P albumin ratio not entered')}`);
    await page.close();
  }
  // nephrotic 未评估单选标签
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/tools/nephrology/nephrotic-syndrome.html?lang=en-US`, { waitUntil: 'networkidle0' });
    await sleep(1000);
    const labels = await page.evaluate(() => [...document.querySelectorAll('input[name=steroidStatus]')].map((r) => r.parentElement.textContent.trim()));
    const joined = labels.join('|');
    record('EN 激素状态选项无 CJK', !CJK.test(joined), `labels="${joined}"`);
    await page.close();
  }
  // KTV 英文态：标尺标题英文化（结论分级语为既有基线缺口，不在本批新增）
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/tools/nephrology/dialysis-ktv.html?lang=en-US`, { waitUntil: 'networkidle0' });
    await sleep(1000);
    await setInput(page, 'preBUN', '30');
    await setInput(page, 'postBUN', '10');
    await setInput(page, 'frequency', '2');
    const barTitle = await page.evaluate(() => document.querySelector('#ktvRefBar .ref-bar-title, #ktvRefBar [class*=title]')?.textContent || document.getElementById('ktvRefBar').textContent);
    record('EN KTV 标尺标题无 CJK', !CJK.test(barTitle), `title="${barTitle.trim()}"`);
    await page.close();
  }

  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== ${results.length - fails.length}/${results.length} passed ====`);
  if (fails.length) { console.log('FAILS:', fails.map((f) => f.name).join(', ')); process.exit(1); }
} finally {
  await browser.close();
}
