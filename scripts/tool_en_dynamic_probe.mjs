#!/usr/bin/env node
/**
 * tool_en_dynamic_probe.mjs — 工具页英文态「动态渲染」残留探针（补 _en_i18n_probe.mjs 的盲区）
 *
 * 背景：_en_i18n_probe.mjs 以 runScripts:'outside-only' 加载页面、只手工 eval i18n.js/tool-i18n.js，
 * 页面自身的脚本不执行 ⇒ 只在「页面 JS 渲染出来的内容」（默认示例结果、结果表、提示条、
 * 动态插入的行）里出现的中文永远测不到。而真实浏览器英文态下这些文字是可见的。
 * 本探针用 runScripts:'dangerously' 真实执行页面脚本（含 /js/tools/<slug>.js），再统计可见中文。
 *
 * 用法：
 *   node scripts/tool_en_dynamic_probe.mjs --industry admin
 *   node scripts/tool_en_dynamic_probe.mjs --slug admin/detector-time,it/gitignore-generator
 *   node scripts/tool_en_dynamic_probe.mjs --industry admin --json-out _dyn/admin.json
 *
 * 需要本地静态服务：python -m http.server 8137 --bind 127.0.0.1
 * 退出码：0 = 无残留；1 = 有残留（列出明细）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

process.on('unhandledRejection', () => {}); // 页面异步事件（如 crypto.subtle）在 jsdom 缺失时不得拖垮整批扫描
const ROOT = process.cwd();
const BASE = process.env.TB_BASE || 'http://127.0.0.1:8137';
const CJK = /[\u4e00-\u9fff\u3002\uFF0C\u3001\uFF1B\uFF1A\uFF01\uFF1F\u300C\u300D\uFF08\uFF09]/;
const LANG_LABELS = new Set(['中文', '繁體中文', 'English', '简体中文', '繁體']);
const WAIT_MS = Number(process.env.TB_DYN_WAIT || 3200);

function localFetch(url) {
  const p = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  const fp = path.join(ROOT, decodeURIComponent(p.replace(/^\//, '')));
  if (!fs.existsSync(fp)) {
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error('404')), text: () => Promise.resolve('') });
  }
  const body = fs.readFileSync(fp, 'utf8');
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(body)), text: () => Promise.resolve(body) });
}

function skipNode(node) {
  for (let e = node.parentNode; e && e.nodeName && e.nodeName.toLowerCase() !== 'body'; e = e.parentNode) {
    const cls = (e.getAttribute && e.getAttribute('class')) || '';
    // lang-switcher / t-zh：语言切换器与中文态专用节点，设计如此。
    if (/(^|\s)t-zh(\s|$)/.test(cls) || /(^|\s)lang-switcher(\s|$)/.test(cls)) return true;
    // 历史记录快照：存的是「当时那次计算」的原文（与输入值同等性质），
    // 事后切语言不应改写已存档记录，故不计入英文态 UI 残留。
    if (/(^|\s)tbk-history/.test(cls) || /(^|\s)tb-history/.test(cls)) return true;
    // 历史矩阵表（TBKit.matrix.table 渲染的「最近计算」快照表）：单元格存的是当时那次计算的结果原文，
    // 与 tbk-history 同性质（记录值），事后切语言不应改写，也不计入英文态 UI 残留。
    if (/(^|\s)tbk-matrix/.test(cls)) return true;
    // 运行时 i18n 的官方豁免标记：内容本身是语言相关资料（如人民币大写、训练刺激物），设计上不翻译。
    if (e.hasAttribute && e.hasAttribute('data-i18n-ignore')) return true;
    if (e.hasAttribute && (e.hasAttribute('hidden') || /display\s*:\s*none/i.test(e.getAttribute('style') || ''))) return true;
  }
  return false;
}

async function probe(rel) {
  // TOOLBOX-REDIRECT 存根是临时过渡页（noindex、已移出 sitemap、到期物理删除），
  // 本身不引 i18n 运行时脚本，英文态无意义，直接跳过。
  try {
    const fp = path.join(ROOT, rel.replace(/^\//, ''));
    if (fs.existsSync(fp) && fs.readFileSync(fp, 'utf8').indexOf('<!-- TOOLBOX-REDIRECT -->') >= 0) return [];
  } catch (e) {}
  const dom = await JSDOM.fromURL(`${BASE}/${rel}?lang=en-US`, {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = localFetch;
      w.lucide = { createIcons() {} };
      w.scrollTo = () => {};
      w.alert = () => {}; w.confirm = () => true; w.prompt = () => '';
      try { w.Element.prototype.scrollIntoView = () => {}; } catch (e) {}
      try { w.HTMLElement.prototype.scrollIntoView = () => {}; } catch (e) {}
      try {
        w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => (k === 'canvas' ? { width: 300, height: 150 } : () => {}), set: () => true });
      } catch (e) {}
      try { w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,'; } catch (e) {}
    },
  });
  await new Promise((r) => setTimeout(r, WAIT_MS));
  const doc = dom.window.document;
  doc.querySelectorAll('script,style,noscript').forEach((n) => n.remove());
  const nodes = [];
  const walker = doc.createTreeWalker(doc.body, 0x4);
  let n;
  while ((n = walker.nextNode())) {
    const t = (n.nodeValue || '').replace(/\s+/g, ' ').trim();
    if (!t || !CJK.test(t) || LANG_LABELS.has(t) || skipNode(n)) continue;
    const p = n.parentNode;
    const where = (p.nodeName || '?').toLowerCase() + (p.id ? '#' + p.id : '') +
      (p.getAttribute && p.getAttribute('class') ? '.' + String(p.getAttribute('class')).split(/\s+/)[0] : '');
    nodes.push({ text: t, raw: (n.nodeValue || '').trim(), where });
  }
  for (const el of doc.querySelectorAll('[placeholder],[title],[aria-label],[alt]')) {
    // 属性同样受「内容本身是语言相关资料」豁免：祖先带 data-i18n-ignore 即不计入。
    let ign = false;
    for (let e = el; e && e.nodeName && e.nodeName.toLowerCase() !== 'body'; e = e.parentNode) {
      if (e.hasAttribute && e.hasAttribute('data-i18n-ignore')) { ign = true; break; }
      const cls = (e.getAttribute && e.getAttribute('class')) || '';
      if (/(^|\s)tbk-history/.test(cls) || /(^|\s)tbk-matrix/.test(cls) || /(^|\s)t-zh(\s|$)/.test(cls)) { ign = true; break; }
    }
    if (ign) continue;
    for (const a of ['placeholder', 'title', 'aria-label', 'alt']) {
      const v = el.getAttribute(a);
      if (v && CJK.test(v) && !/Language/i.test(v)) nodes.push({ text: `${a}="${v}"`, where: el.nodeName.toLowerCase() + '[attr]' });
    }
  }
  dom.window.close();
  return nodes;
}

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const wants = get('json-out');
const sample = Number(get('sample') || 0);

let slugs = [];
if (get('all')) {
  // 全站扫描：按 lane 切分行业目录（i % lanes === lane），每道 lane 产出独立 JSON。
  // 页数 4.4k、单页约 3.4s ⇒ 单进程约 4 小时，务必开 4–8 道并行。
  const lanes = Number(get('lanes') || 1);
  const lane = Number(get('lane') || 0);
  const inds = fs.readdirSync(path.join(ROOT, 'tools'))
    .filter((d) => fs.statSync(path.join(ROOT, 'tools', d)).isDirectory())
    .sort();
  const mine = inds.filter((_, i) => i % lanes === lane);
  for (const ind of mine) {
    for (const f of fs.readdirSync(path.join(ROOT, 'tools', ind))) {
      if (!f.endsWith('.html') || f === 'index.html') continue;
      const s = `${ind}/${f.replace(/\.html$/, '')}`;
      if (fs.readFileSync(path.join(ROOT, 'tools', s + '.html'), 'utf8').slice(0, 600).includes('TOOLBOX-REDIRECT')) continue;
      slugs.push(s);
    }
  }
} else if (get('slug')) slugs = get('slug').split(',').map((s) => s.trim()).filter(Boolean);
else if (get('industry')) {
  const dir = path.join(ROOT, 'tools', get('industry'));
  slugs = fs.readdirSync(dir)
    .filter((f) => f.endsWith('.html') && f !== 'index.html')
    .sort()
    .map((f) => `${get('industry')}/${f.replace(/\.html$/, '')}`)
    .filter((s) => !fs.readFileSync(path.join(ROOT, 'tools', s + '.html'), 'utf8').slice(0, 600).includes('TOOLBOX-REDIRECT'));
} else {
  console.error('need --industry <ind> or --slug a/b,c/d');
  process.exit(2);
}
if (sample && slugs.length > sample) slugs = slugs.slice(0, sample);

const rows = [];
for (const s of slugs) {
  let nodes = [];
  try {
    // 重试策略：单页并发/服务繁忙时，字典 fetch 可能赶不及，整页看起来「完全没翻译」
    // （实测同一页串行复测 0、批量扫描 92）。因此残留偏多时多跑两次，取最小值。
    nodes = await probe(`tools/${s}.html`);
    for (let attempt = 0; attempt < 2 && nodes.length > 3; attempt++) {
      await new Promise((r) => setTimeout(r, 600));
      const again = await probe(`tools/${s}.html`);
      if (again.length < nodes.length) nodes = again;
      else break;
    }
  } catch (e) {
    rows.push({ slug: s, count: -1, error: String(e && e.message || e).slice(0, 120), nodes: [] });
    console.log(`ERR\t${s}\t${String(e && e.message || e).slice(0, 100)}`);
    continue;
  }
  rows.push({ slug: s, count: nodes.length, nodes });
  if (nodes.length) {
    const top = nodes.slice(0, 4).map((x) => `${x.where}:${x.text.slice(0, 34)}`).join(' | ');
    console.log(`${nodes.length}\t${s}\t${top}`);
  }
}
const bad = rows.filter((r) => r.count > 0).length;
if (wants) {
  fs.mkdirSync(path.dirname(path.resolve(wants)), { recursive: true });
  fs.writeFileSync(wants, JSON.stringify(rows.filter((r) => r.count !== 0), null, 1) + '\n');
}
console.log(`\n[dynamic] 共 ${rows.length} 页，有残留 ${bad} 页`);
process.exitCode = bad ? 1 : 0;