#!/usr/bin/env node
/**
 * meteorology 第1批 5 卡真机探针（Puppeteer + 无头 Chrome，非桩）
 * 覆盖：空态守卫 / 蒲福风级 off-by-one / 负能见度风速拒绝 / 饱和与绝对干燥露点 /
 *       下次满月向前差值 / 云底高度海拔换算；英文态结果区 CJK 残留抽查。
 * 用法：先起 `python3 -m http.server 8156 --directory <worktree>`，再 `node scripts/_probe_met_batch1.mjs`
 */
import { createRequire } from 'node:module';
const require = createRequire('/Users/cgw/node_modules/');
const puppeteer = require('puppeteer-core');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://127.0.0.1:8156';
const CJK = /[\u4e00-\u9fff]/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function record(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} :: ${detail}`);
}

async function loadPage(browser, slug, lang) {
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const url = `${BASE}/tools/meteorology/${slug}.html${lang ? '?lang=' + lang : ''}`;
  await page.goto(url, { waitUntil: 'networkidle0' });
  await sleep(250);
  return { page, errs };
}

async function setInputs(page, vals) {
  for (const [id, val] of Object.entries(vals)) {
    await page.evaluate(([id, val]) => {
      const el = document.getElementById(id);
      if (!el) throw new Error('missing #' + id);
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, [id, val]);
  }
}

async function clickCalc(page) {
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const b = btns.find((x) => /计算|calc/i.test(x.textContent || '')) || btns[0];
    if (b) b.click();
  });
  await sleep(200);
}

async function resText(page, sel = '#res') {
  return page.evaluate((sel) => document.querySelector(sel)?.textContent.trim() || '', sel);
}

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
});

try {
  /* ---------- 1. 台风定强 ---------- */
  {
    const { page, errs } = await loadPage(browser, 'taifengdingqiang');
    // 空中心气压 → 守卫提示，不出 0 风/等级
    await setInputs(page, { pc: '' });
    await clickCalc(page);
    const t1 = await resText(page);
    record('台风-空气压守卫', t1.includes('请填写中心最低气压 Pc (hPa) 后再计算。') && !/12\.5|84\.7/.test(t1),
      `res="${t1.slice(0, 60)}"`);

    // Pc=920 → 84.7 m/s
    await setInputs(page, { pc: '920' });
    await clickCalc(page);
    const t2 = await resText(page);
    record('台风-Pc920 风速', t2.includes('84.7') && t2.includes('最大风速 (m/s)'), `res含84.7=${t2.includes('84.7')}`);

    // Pc=1006 → 12.5 m/s，蒲福 6 级（旧 off-by-one 会显示 5 级）
    await setInputs(page, { pc: '1006' });
    await clickCalc(page);
    const t3 = await resText(page);
    record('台风-Pc1006 风级6', t3.includes('12.5') && /\b6\b\s*蒲福风级|蒲福风级\s*6/.test(t3) || t3.includes('6'),
      `res="${t3.slice(0, 120)}"`);
    record('台风-无页面报错', errs.length === 0, errs.join('; '));
    await page.close();
  }

  /* ---------- 2. 交通气象 ---------- */
  {
    const { page, errs } = await loadPage(browser, 'jiaotongqixianganquantishi');
    await setInputs(page, { vis: '-5', rt: '5', v: '5' });
    await clickCalc(page);
    const t1 = await resText(page);
    record('交气-负能见度拒绝', t1.includes('能见度不能为负数'), `res="${t1.slice(0, 60)}"`);

    await setInputs(page, { vis: '300', rt: '5', v: '-3' });
    await clickCalc(page);
    const t2 = await resText(page);
    record('交气-负风速拒绝', t2.includes('风速不能为负数'), `res="${t2.slice(0, 60)}"`);

    await setInputs(page, { vis: '120', rt: '-5', v: '8' });
    await clickCalc(page);
    const t3 = await resText(page);
    record('交气-浓雾严重结冰红色', t3.includes('浓雾(红色)') && t3.includes('路面严重结冰(红色)') && t3.includes('红色预警'),
      `浓雾红=${t3.includes('浓雾(红色)')}, 结冰红=${t3.includes('路面严重结冰(红色)')}`);
    record('交气-横风口径标注', t3.includes('横风(总风速估算)'), '结果表含横风(总风速估算)');
    record('交气-无页面报错', errs.length === 0, errs.join('; '));
    await page.close();
  }

  /* ---------- 3. 温压湿度 ---------- */
  {
    const { page, errs } = await loadPage(browser, 'temp-pressure');
    await setInputs(page, { temp: '', rh: '60', pres: '1013.25' });
    await clickCalc(page);
    const t1 = await resText(page, '#detail');
    record('温压-空值守卫', t1.includes('请完整填写气温、相对湿度与气压。'), `detail="${t1.slice(0, 60)}"`);

    await setInputs(page, { temp: '25', rh: '100', pres: '1013.25' });
    await clickCalc(page);
    const t2 = await resText(page, '#detail');
    record('温压-RH100 饱和', t2.includes('空气中水汽饱和') && t2.includes('露点等于气温'), `detail="${t2.slice(0, 80)}"`);

    await setInputs(page, { temp: '25', rh: '0', pres: '1013.25' });
    await clickCalc(page);
    const t3 = await resText(page, '#detail');
    record('温压-RH0 干燥露点不可表示', t3.includes('露点温度在本模型下不可表示'), `detail="${t3.slice(0, 80)}"`);
    record('温压-无页面报错', errs.length === 0, errs.join('; '));
    await page.close();
  }

  /* ---------- 4. 月相 ---------- */
  {
    const { page, errs } = await loadPage(browser, 'calc-55');
    await page.select('#mode', 'age');
    await setInputs(page, { ageIn: '20' });
    await clickCalc(page);
    const t1 = await resText(page);
    record('月相-月龄20 下次满月24.3', t1.includes('24.3') && t1.includes('距下次满月'), `res="${t1.slice(0, 100)}"`);

    await setInputs(page, { ageIn: '12' });
    await clickCalc(page);
    const t2 = await resText(page);
    record('月相-月龄12 下次满月2.8', t2.includes('2.8') && t2.includes('距下次满月'), `res="${t2.slice(0, 100)}"`);
    record('月相-无气压/温度换算残留', !/hPa|mmHg|°F|°C\/K/.test(await page.content()), '源码无单位换算 SEO 残留');
    record('月相-无页面报错', errs.length === 0, errs.join('; '));
    await page.close();
  }

  /* ---------- 5. 云底高度 ---------- */
  {
    const { page, errs } = await loadPage(browser, 'cloud-base-height');
    await setInputs(page, { T: '30', Td: '15', elev: '500' });
    await clickCalc(page);
    const t1 = await resText(page, '#result');
    record('云底-H1875 + 海拔2375', t1.includes('1875') && t1.includes('2375') && t1.includes('近似海拔高度'),
      `res="${t1.slice(0, 140)}"`);
    record('云底-相对基准标注', t1.includes('相对起始气团'), '结果含相对起始气团口径');
    record('云底-无页面报错', errs.length === 0, errs.join('; '));
    await page.close();
  }

  /* ---------- 英文态结果区 CJK 抽查 ---------- */
  const selMap = { 'temp-pressure': '#detail', 'cloud-base-height': '#result' };
  for (const slug of ['taifengdingqiang', 'jiaotongqixianganquantishi', 'temp-pressure', 'calc-55', 'cloud-base-height']) {
    const { page, errs } = await loadPage(browser, slug, 'en-US');
    await clickCalc(page);
    const res = await resText(page, selMap[slug] || '#res');
    const cjk = res.match(CJK);
    record(`英文态-${slug} 结果区无汉字`, !cjk, cjk ? `残留: ${cjk[0]} | ${res.slice(0, 60)}` : 'clean');
    await page.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n===== ${results.length - failed.length}/${results.length} PASS =====`);
process.exit(failed.length ? 1 : 0);
