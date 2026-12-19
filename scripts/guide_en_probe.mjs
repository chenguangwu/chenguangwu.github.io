// 指南页英文态正文覆盖探针：jsdom 加载 ?lang=en-US，统计残留中文文本节点。
// 用法：
//   node scripts/guide_en_probe.mjs --sample 80            # 随机抽样
//   node scripts/guide_en_probe.mjs --slug a-guide,b-guide # 指定页
//   node scripts/guide_en_probe.mjs --all --lane 0 --lanes 6
// 说明：jsdom 不实现 fetch，须注入读本地文件的桩，否则 guide-i18n.js 静默失败，
// 会把「整页未翻译」误判成 0 残留。
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LANGS = new Set(['中文', '繁體中文', 'English', '简体中文', '繁體']);

function localFetch(url) {
  const p = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  const fp = path.join(ROOT, decodeURIComponent(p.replace(/^\//, '')));
  if (!fs.existsSync(fp)) {
    return Promise.resolve({ ok: false, status: 404, json: () => Promise.reject(new Error('404')), text: () => Promise.resolve('') });
  }
  const body = fs.readFileSync(fp, 'utf8');
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(body)), text: () => Promise.resolve(body) });
}

function listGuides() {
  const out = [];
  for (const fn of fs.readdirSync(path.join(ROOT, 'guides'))) {
    if (!fn.endsWith('.html') || fn === 'index.html') continue;
    const p = path.join(ROOT, 'guides', fn);
    const s = fs.readFileSync(p, 'utf8');
    if (s.includes('TOOLBOX-REDIRECT') || /name="robots"[^>]*noindex/i.test(s)) continue;
    if (!s.includes('/js/i18n.js')) continue;
    out.push(fn.slice(0, -5));
  }
  return out.sort();
}

function markDictFetch(w, slug, url) {
  try {
    const p = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
    if (p === `/i18n/guides/${slug}.json`) w.__guideDictFetchedAt = Date.now();
  } catch (e) {}
}

async function waitForDict(w, timeoutMs) {
  const t0 = Date.now();
  while (!w.__guideDictFetchedAt && Date.now() - t0 < timeoutMs) {
    await new Promise((r) => setTimeout(r, 20));
  }
  if (w.__guideDictFetchedAt) {
    // 字典 fetch 已返回；留出微任务链执行 applyEnDict 的短暂窗口。
    while (Date.now() - w.__guideDictFetchedAt < 250) await new Promise((r) => setTimeout(r, 20));
  }
}

async function check(slug) {
  // 不使用固定 2.2s 等待：本机/并发下 jsdom 加载字典脚本可能超过 2.2s，会把「尚未译完」误判为整页残留。
  // 改为在 fetch 桩里记录 <slug>.json 请求完成，再轮询等待 + 250ms 取样；超时才按当前状态判定。
  const dom = await JSDOM.fromURL(`http://127.0.0.1:8137/guides/${slug}.html?lang=en-US`, {
    runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = (url) => {
        markDictFetch(w, slug, url);
        return localFetch(url);
      };
    },
  });
  await waitForDict(dom.window, 8000);
  const doc = dom.window.document;
  doc.querySelectorAll('script,style,noscript,.t-zh').forEach((n) => n.remove());
  const leftovers = [];
  const walker = doc.createTreeWalker(doc.body, 0x4);
  let n;
  while ((n = walker.nextNode())) {
    const t = (n.nodeValue || '').replace(/\s+/g, ' ').trim();
    if (!/[\u4e00-\u9fff]/.test(t)) continue;
    if (LANGS.has(t)) continue;
    leftovers.push(t.slice(0, 60));
  }
  dom.window.close();
  return leftovers;
}

const args = process.argv.slice(2);
const get = (k, d) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] : d;
};

let slugs;
if (get('slug')) slugs = get('slug').split(',');
else {
  const all = listGuides();
  const lane = Number(get('lane', '-1'));
  const lanes = Number(get('lanes', '1'));
  if (lane >= 0) slugs = all.filter((_, i) => i % lanes === lane);
  else {
    const n = Number(get('sample', '60'));
    const step = Math.max(1, Math.floor(all.length / n));
    slugs = all.filter((_, i) => i % step === 0).slice(0, n);
  }
}

let bad = 0;
const rows = [];
for (const slug of slugs) {
  let left = await check(slug);
  // 首屏首次加载偶尔赶在字典 fetch 之前，重试一次避免把「还没翻」误判成「翻不了」。
  if (left.length > 5) {
    await new Promise((r) => setTimeout(r, 1500));
    const retry = await check(slug);
    if (retry.length < left.length) left = retry;
  }
  rows.push({ slug, count: left.length, sample: left.slice(0, Number(process.env.TB_SAMPLE_N || 3)) });
  if (left.length) bad++;
}
rows.sort((a, b) => b.count - a.count);
const topN = process.env.TB_PROBE_ALL ? rows.length : 25;
for (const r of rows.slice(0, topN)) console.log(`${r.count}\t${r.slug}\t${r.sample.join(' | ')}`);
if (get('json-out')) {
  fs.writeFileSync(get('json-out'), JSON.stringify(rows.filter((r) => r.count > 0), null, 1) + '\n');
}
console.log(`guide en body: ${slugs.length} 页检查，有残留 ${bad} 页`);