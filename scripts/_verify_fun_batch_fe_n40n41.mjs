// FE-N40 + FE-N41 contract check (kick-height.html)
// Page contract: pure kick-height ratio conversion and numeric comparison;
// no joint-angle model, kick-type factor, training-level grade, or flexibility score.
import { JSDOM } from 'jsdom';
import { execSync } from 'child_process';
import process from 'process';
import fs from 'fs';

const file = 'tools/martial/kick-height.html';
const head = process.argv.includes('--head');
const html = head ? execSync(`git show HEAD:${file}`).toString() : fs.readFileSync(file, 'utf8');

function load() {
  return new JSDOM(html, {
    runScripts: 'dangerously',
    beforeParse(w) {
      w.TBKit = { util: { isEn: () => false }, chart: { refBar() {} } };
      w.ToolBox = { showToast() {}, copyText() {} };
    },
  });
}

function calcWith(dom, { h, kh, kt = 'front', ll }) {
  const d = dom.window.document;
  d.getElementById('height').value = String(h);
  d.getElementById('kickHeight').value = String(kh);
  d.getElementById('kickType').value = kt;
  if (ll !== undefined) d.getElementById('legLen').value = String(ll);
  dom.window.calc();
  return { html: d.getElementById('result').innerHTML, text: d.getElementById('result').textContent, valid: dom.window.__KICK_HEIGHT_VALID };
}

let pass = true;
const notes = [];
function chk(name, cond, detail = '') {
  notes.push(`[${cond ? 'PASS' : 'FAIL'}] ${name}${cond ? '' : (detail ? ' — ' + detail : '')}`);
  if (!cond) pass = false;
}

{
  const dom = load();
  const d = dom.window.document;
  const base = calcWith(dom, { h: 170, kh: 170, kt: 'front' });
  chk('身高/腿长比例换算', base.valid && /高度比（身高）：100\.0%/.test(base.text) && /高度比（腿长）：222\.2%/.test(base.text) && /腿长使用值：76\.5 cm（按身高 45% 估算/.test(base.text), base.text);
  chk('等高如实说明且无评级/角度输出', /等于身高/.test(base.text) && !/优秀|良好|及格|一般|较弱|出色|修正比|grade-tag|估算角度|踢腿角度|角度：|估算踢腿角度/.test(base.text), base.text);

  const below = calcWith(dom, { h: 170, kh: 165, kt: 'front' });
  chk('低于身高及比例', /高度比（身高）：97\.1%/.test(below.text) && /高度比（腿长）：215\.7%/.test(below.text) && /低于身高/.test(below.text) && !/高于身高/.test(below.text), below.text);

  const above = calcWith(dom, { h: 170, kh: 173, kt: 'high' });
  chk('高于身高及比例', /高度比（身高）：101\.8%/.test(above.text) && /高度比（腿长）：226\.1%/.test(above.text) && /高于身高/.test(above.text), above.text);

  const custom = calcWith(dom, { h: 170, kh: 170, kt: 'front', ll: 85 });
  chk('自定义腿长按输入值计算', /腿长使用值：85\.0 cm（按输入值）/.test(custom.text) && /高度比（腿长）：200\.0%/.test(custom.text), custom.text);

  const zero = calcWith(dom, { h: 170, kh: 0, kt: 'front' });
  chk('踢高 0 合法且不报错', zero.valid && /高度比（身高）：0\.0%/.test(zero.text) && /高度比（腿长）：0\.0%/.test(zero.text) && /低于身高/.test(zero.text), zero.text);

  const front = calcWith(dom, { h: 170, kh: 150, kt: 'front', ll: 0 });
  const back = calcWith(dom, { h: 170, kh: 150, kt: 'back', ll: 0 });
  chk('踢腿类型仅作记录标签、不参与系数', /前踢/.test(front.text) && /后踢/.test(back.text) && /高度比（身高）：88\.2%/.test(front.text) && /高度比（身高）：88\.2%/.test(back.text) && /高度比（腿长）：196\.1%/.test(back.text), front.text + ' | ' + back.text);

  chk('已移除训练水平选择器及旧等级参考', !d.getElementById('level') && !/等级参考|修正比|训练水平门槛|五级高度分组|评估柔韧度等级/.test(d.body.textContent), 'stale level UI/content remains');

  d.getElementById('height').value = '';
  dom.window.calc();
  const errText = d.getElementById('result').textContent;
  chk('空身高给出错误且不出数值结论', dom.window.__KICK_HEIGHT_VALID === false && /不能为空/.test(errText) && !/高度比（身高）/.test(errText), errText);
  dom.window.close();
}

{
  const cur = load();
  const d = cur.window.document;
  const source = JSON.parse(fs.readFileSync('i18n/tools/content_deepdive.json', 'utf8'));
  const dict = JSON.parse(fs.readFileSync('i18n/tools/en/martial/kick-height.json', 'utf8')).map;
  const example = d.querySelector('.dd-ex-body').textContent.trim();
  const sourceText = JSON.stringify(source);
  const en = dict[example];
  const body = d.body.textContent;
  const ok = sourceText.includes(example.replaceAll('\n', '\\n')) &&
    /97\.1%/.test(example) && /低于身高/.test(example) && !/估算角度|优秀/.test(example) &&
    en && /97\.1%/.test(en) && /below/i.test(en) && !/angle/i.test(en) &&
    /为什么结果里没有角度或等级/.test(body) && !/等级参考|修正比|训练水平门槛/.test(body);
  chk('深析源数据/英文翻译与纯换算口径一致', ok, en || 'missing EN example');
  cur.window.close();
}
console.log(notes.join('\n'));
console.log(pass ? 'ALL PASS' : 'FAIL');
process.exit(pass ? 0 : 1);
