// G10 审计：输入失效后结果区是否残留旧结果（逐输入探测，避免跨字段约束误判）。
//
// 判据（每个输入 el 单独测，其余保持页面默认值 = 一个真实有效结果 R0）：
//   Rc = 把 el 清空后重算   Rd = 把 el 改成明显不同的值后重算
//   Rc === R0 且 Rd !== R0  ⇒ el 是参与计算的必填项，但清空后结果毫无变化 ⇒ 残留旧结果（STALE）
//   Rc === R0 且 Rd === R0  ⇒ el 根本没参与计算 ⇒ 死输入，不在本专项判定（unused）
//
// 用法：node scripts/_audit_stale_result.mjs --list=<file> [--json=/tmp/out.json]
import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'fs';

const argv = process.argv.slice(2);
const listArg = argv.find((a) => a.startsWith('--list='));
const jsonArg = argv.find((a) => a.startsWith('--json='));
if (!listArg) { console.error('usage: node scripts/_audit_stale_result.mjs --list=<file>'); process.exit(2); }
// 兼容站点绝对 URL 路径（/tools/...）：直接传绝对路径会让 existsSync 全 false，
// 脚本静默跳过、仍打印「0 残留」——2026-11-20 曾因此造成 G10 假绿。
const files = fs.readFileSync(listArg.slice(7), 'utf8').split('\n')
  .map((s) => s.trim()).filter(Boolean)
  .map((s) => (s.startsWith('/') ? '.' + s : s));
if (!files.length) { console.error('样本清单为空，拒绝判定通过'); process.exit(2); }

const anyStub = () => new Proxy({}, {
  get(t, k) { if (k === 'then') return undefined; return () => ({}); },
  set() { return true; },
});

// 页面大量动态错误提示走 i18nText('toast.msgNNN')；旧桩直接原样返回 key，
// 既让错误提示绕过 ERRORISH 被当成正常结果，也可能把 key 当成残留内容。
const I18N_MSG = {};
try {
  const common = fs.readFileSync('js/common.js', 'utf8');
  for (const m of common.matchAll(/"((?:toast\.)?msg\d+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) {
    I18N_MSG[m[1]] = m[2].replace(/\\"/g, '"').replace(/\\n/g, '\n');
  }
} catch (e) {}

function build(raw, url) {
  return new JSDOM(raw, {
    runScripts: 'dangerously', url, pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      w.ToolBox = {
        copyText() {}, showToast() {}, formatNumber: (n) => String(n),
        escHtml: (s) => String(s == null ? '' : s), esc: (s) => String(s == null ? '' : s),
        // setResult / markInvalid / clearInvalid 是站点真实 API（js/common.js:2114），
        // 大量页面的 __tbInputGuard 靠它把「请输入…」写进结果区。桩缺它会让 calc() 抛错，
        // 结果区一动不动 ⇒ 被误判成「清空输入后结果残留」（本次实测踩过）。
        setResult(id, html) { const el = w.document.getElementById(id); if (el) el.innerHTML = html; },
        markInvalid(id) { const el = w.document.getElementById(id); if (el) el.classList.add('is-invalid'); },
        clearInvalid(id) { const el = w.document.getElementById(id); if (el) el.classList.remove('is-invalid'); },
        createTable: (h, r) => '<table>' + String(h) + String(r) + '</table>',
        debounce: (fn) => function (...a) { return fn.apply(this, a); },
        $: (id) => w.document.getElementById(id),
      };
      w.i18nText = (k, fb) => {
        if (k == null || k === '') return fb != null ? String(fb) : '';
        const kk = String(k);
        if (I18N_MSG[kk] != null) return I18N_MSG[kk];
        const bare = kk.replace(/^toast\./, '');
        if (I18N_MSG[bare] != null) return I18N_MSG[bare];
        return fb != null ? String(fb) : kk;
      };
      const ctx = new Proxy({}, {
        get(t, k) {
          if (k === 'canvas') return { width: 600, height: 300 };
          if (k === 'measureText') return () => ({ width: 10 });
          if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
          return () => {};
        },
        set() { return true; },
      });
      try { w.HTMLCanvasElement.prototype.getContext = () => ctx; } catch (e) {}
      w.TBKit = {
        util: { isEn: () => false, diffBox() {}, exportTable() { return true; }, exportCsv() { return true; } },
        history: { list: () => [], last: () => null, record() {}, clear() {}, diffLast() { return null; }, mount() {} },
        matrix: anyStub(), chart: anyStub(), preset: anyStub(),
      };
    },
  });
}

const ready = (w) => new Promise((res) => {
  if (w.document.readyState === 'complete') return res();
  w.addEventListener('load', res);
  setTimeout(res, 3000);
});

const TEXTY = ['text', 'number', 'search', 'url', 'email', 'password', 'date', 'time', 'datetime-local', 'tel'];
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
// 隐藏的结果区（display:none / hidden 属性 / 祖先隐藏）等同已清空：
// 大量页面接受「style.display='none'」作为清结果手段，旧版只看 textContent 会误判成残留。
function visibleText(el) {
  let cur = el;
  while (cur && cur.nodeType === 1) {
    if (cur.hidden) return '';
    const st = cur.getAttribute && cur.getAttribute('style') || '';
    if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(st)) return '';
    cur = cur.parentElement;
  }
  return norm(el.textContent);
}
const ERRORISH = /请(输入|填写|选择|勾选|先|检查|修正)|无效|不合法|应在|不能为|不能|不得|必须|须|需在|需为|需大于|大于\s*0|小于|≥|≤|整数|正数|非负|有效数值|应为|错误|⚠|❌|失败|尚未|未填写|未确认|不含|超过|范围|toast\.msg|^msg\d+|Invalid|Please|must be|required|out of range/i;

// 结果区候选：站点统一容器。最终取「真正随输入变化」的那个（见主循环），
// 因为有些页的 .result-box 里还塞了静态段（截面表/示意图），直接取会把静态文本当结果。
function boxCandidates(w) {
  const out = [];
  for (const el of [w.document.querySelector('.result-box'), w.document.getElementById('result'),
    w.document.getElementById('output'), w.document.getElementById('res')]) {
    if (el && !out.includes(el)) out.push(el);
  }
  return out;
}

// 页面主计算入口：只取输入事件内联回调，不能把 onclick 的 setUnit1 / addGuest /
// switchTab 等副作用按钮当计算入口——旧版 runCalc 全调一遍会污染页面状态
// （如图片 DPI 的 setUnit1() 无参调用把 currentUnit1 置 undefined，制造假残留）。
function calcEntry(raw) {
  const names = [];
  const re = /on(?:input|change|keyup)="([A-Za-z_$][\w$]*)\(/g;
  let m; while ((m = re.exec(raw))) if (!names.includes(m[1])) names.push(m[1]);
  for (const d of ['calcTool', 'calc', 'calculate', 'compute', 'update', 'run']) {
    if (new RegExp(`function ${d}\\s*\\(|${d}\\s*=\\s*function`).test(raw) && !names.includes(d)) names.push(d);
  }
  return names;
}

const rows = [];
let skipNoBox = 0, skipNotResult = 0, pass = 0, stale = 0, err = 0;

let missing = 0;
for (const f of files) {
  if (!fs.existsSync(f)) { missing++; continue; }
  const raw = fs.readFileSync(f, 'utf8');
  let dom;
  try { dom = build(raw, `https://x.test/${f}`); }
  catch (e) { err++; rows.push({ f, v: 'ERR', why: String((e && e.message) || e).slice(0, 80) }); continue; }
  const w = dom.window;
  try {
    await ready(w);
    const cands = boxCandidates(w);
    if (!cands.length) { skipNoBox++; continue; }
    const els = [...w.document.querySelectorAll('input')]
      .filter((e) => TEXTY.includes(String(e.type || 'text').toLowerCase()) && e.id);
    if (!els.length) { skipNoBox++; continue; }

    const fire = (e) => {
      for (const ev of ['input', 'change', 'keyup']) {
        try { e.dispatchEvent(new w.Event(ev, { bubbles: true })); } catch (e2) {}
      }
    };

    const orig = els.map((e) => e.value);
    const altOf = (v, type) => {
      const s = String(v == null ? '' : v).trim();
      if (/^-?\d+(\.\d+)?$/.test(s)) return String(parseFloat(s) * 2 || 7);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const d = new Date(s + 'T00:00:00Z');
        if (!isNaN(d.getTime())) { d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
      }
      if (/^\d{2}:\d{2}$/.test(s)) {
        const parts = s.split(':');
        const h = (parseInt(parts[0], 10) + 1) % 24;
        return String(h).padStart(2, '0') + ':' + parts[1];
      }
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
        const d = new Date(s);
        if (!isNaN(d.getTime())) { d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 16); }
      }
      if (/^[A-Za-z]{1,4}\d{2,}$/.test(s)) {
        return s.replace(/(\d+)$/, (m) => String(parseInt(m, 10) + 1).padStart(m.length, '0'));
      }
      return s ? s + 'X' : '7';
    };
    const setAll = (fn) => {
      for (let i = 0; i < els.length; i++) {
        els[i].value = fn(i, String(orig[i] || ''), String(els[i].type || 'text').toLowerCase());
        fire(els[i]);
      }
    };
    const texts = () => cands.map((c) => visibleText(c));

    // 先取默认态，再全量改值：挑「文本真的变了」的容器作为结果区。
    const tDef = texts();
    setAll((i, v, type) => altOf(v, type));
    const tAlt = texts();
    setAll((i, v) => v);

    let ci = -1, best = 0;
    for (let k = 0; k < cands.length; k++) {
      const d = tDef[k] === tAlt[k] ? 0 : Math.abs(tAlt[k].length - tDef[k].length) + 1;
      if (d > best) { best = d; ci = k; }
    }
    if (ci < 0) { skipNotResult++; continue; }        // 候选容器都不随输入变 ⇒ 判不出结果区
    const box = cands[ci];
    const R0 = tDef[ci];
    if (!/\d/.test(R0) || ERRORISH.test(R0)) { skipNotResult++; continue; }
    const staleFields = [];
    let unused = 0;

    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      const v = String(orig[i] || '');
      const alt = altOf(v, String(el.type || 'text').toLowerCase());

      // ① 先改成明显不同的值 ⇒ R1（证明该字段确实参与计算）
      el.value = alt; fire(el);
      const R1 = visibleText(box);
      // ② 从「改值态」直接清空 ⇒ R2
      el.value = ''; fire(el);
      const R2 = visibleText(box);
      // ③ 复原
      el.value = v; fire(el);

      if (R1 === R0) { unused++; continue; }        // 改值也不影响结果 ⇒ 死输入，不在本专项
      // 关键：清空后结果若仍等于「改值态」的文本，说明清空根本没触发重算 ⇒ 残留旧结果。
      // 反例①：清空后走 `|| 默认值` 兜底，结果回到默认态文本（R2 === R0 且 ≠ R1）⇒ 不算残留。
      // 反例②：__tbInputGuard 对「空」与「格式错」给同一条提示（R2 === R1 但都是错误提示）⇒ 不算残留。
      // 反例③：结果已清空/隐藏（R2 === ''）⇒ 本来就失效，不算残留。
      if (R2 && R2 === R1 && !ERRORISH.test(R2)) staleFields.push(el.id);
    }

    if (staleFields.length) {
      stale++;
      rows.push({ f, v: 'STALE', fields: staleFields, r: R0.slice(0, 90) });
    } else pass++;
  } catch (e) {
    err++;
    rows.push({ f, v: 'ERR', why: String((e && e.message) || e).slice(0, 80) });
  } finally {
    try { w.close(); } catch (e) {}
  }
}

console.log(`\n===== G10 审计（清空必填项后结果残留）=====`);
console.log(`样本 ${files.length} / 缺失 ${missing} / 残留 ${stale} / 正常 ${pass} / 无结果区 ${skipNoBox} / 结果区非结果 ${skipNotResult} / 异常 ${err}`);
// 防空跑假绿：清单里的文件全部不存在时，不得打印「0 残留」当作通过。
if (files.length - missing === 0) {
  console.error('✗ 清单内文件全部不存在（路径口径错误），拒绝判定通过');
  process.exit(2);
}
for (const r of rows.slice(0, 80)) {
  console.log(`${r.v.padEnd(5)} ${r.f}${r.fields ? '  ← 清空未失效: ' + r.fields.join(',') : ''}${r.why ? '  ! ' + r.why : ''}`);
}
if (jsonArg) fs.writeFileSync(jsonArg.slice(7), JSON.stringify(rows, null, 1));
