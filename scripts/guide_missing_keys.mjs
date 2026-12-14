// 列出指南页中「含中文、但 _common.json + 本页字典都命中不到」的文本节点。
// 用来给 i18n/guides/<slug>.json 补键：runtime（js/guide-i18n.js）只做整串精确替换，
// 漏一条就会在 ?lang=en-US 下残留中文。
//
// 用法：
//   node scripts/guide_missing_keys.mjs rsa-guide sha-guide
//   node scripts/guide_missing_keys.mjs --json rsa-guide        # 输出 JSON，便于脚本化
//
// 注意：这里遍历的是整个 body，覆盖新版（<main>）与旧版（.guide-article）两种布局；
// 与 scripts/guide_en_probe.mjs（真跑浏览器、只统计可见残留）互为补充。
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const slugs = args.filter((a) => a !== '--json');
if (!slugs.length) {
  console.log('usage: node scripts/guide_missing_keys.mjs [--json] <slug> [slug...]');
  process.exit(1);
}

const commonPath = path.join(ROOT, 'i18n', 'guides', '_common.json');
let common = {};
if (fs.existsSync(commonPath)) {
  const cd = JSON.parse(fs.readFileSync(commonPath, 'utf8'));
  common = cd.map || cd;
}

const out = {};
for (const slug of slugs) {
  const s = fs.readFileSync(path.join(ROOT, 'guides', slug + '.html'), 'utf8');
  const dom = new JSDOM(s);
  const doc = dom.window.document;
  doc.querySelectorAll('script,style,noscript').forEach((n) => n.remove());
  const dictPath = path.join(ROOT, 'i18n', 'guides', slug + '.json');
  let map = { ...common };
  if (fs.existsSync(dictPath)) {
    const dd = JSON.parse(fs.readFileSync(dictPath, 'utf8'));
    map = { ...map, ...(dd.map || dd) };
  }
  const missing = [];
  const w = doc.createTreeWalker(doc.body, 0x4);
  let n;
  while ((n = w.nextNode())) {
    const t = (n.nodeValue || '').replace(/\s+/g, ' ').trim();
    if (!/[\u4e00-\u9fff]/.test(t)) continue;
    if (map[t] !== undefined) continue;
    missing.push(t);
  }
  out[slug] = [...new Set(missing)];
}

if (asJson) {
  console.log(JSON.stringify(out, null, 1));
} else {
  for (const [slug, list] of Object.entries(out)) {
    console.log('=== ' + slug + ' (' + list.length + ')');
    for (const l of list) console.log('  ' + JSON.stringify(l));
  }
}