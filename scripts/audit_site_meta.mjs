// 门禁：可索引页面的 `<title>` / meta description 必须存在且不重复。
// 同时校验移动端 viewport 元标签（必须含 width=device-width）。
// 首页由构建脚本单独维护，重定向存根（TOOLBOX-REDIRECT / noindex）不要求描述；
// Google / Bing / ByteDance 等站点验证文件本身是裸 HTML，豁免。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['node_modules', '.git', 'zh-tw', '_en-i18n', '.github', 'scripts']);
const EXEMPT = /^(google[a-z0-9]*|BingSiteAuth|yandex_[a-z0-9]+|ByteDanceVerify)\.html$/i;
const MIN_DESC = 40;

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p); }
    else if (e.name.endsWith('.html')) files.push(p);
  }
})(ROOT);

function attr(tag, name) {
  const re = new RegExp('\\b' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i');
  const m = tag.match(re);
  if (!m) return null;
  return m[2] !== undefined ? m[2] : m[3];
}

const problems = [];
const titles = new Map();
const descs = new Map();
let checked = 0;

for (const f of files) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (rel === 'index.html' || EXEMPT.test(path.basename(f))) continue;
  const s = fs.readFileSync(f, 'utf8');
  if (s.includes('<!-- TOOLBOX-REDIRECT -->')) continue;
  const robots = s.match(/<meta[^>]*name=["']robots["'][^>]*>/i);
  if (robots && /noindex/i.test(robots[0])) continue;
  checked++;

  const tm = s.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!tm || !tm[1].trim()) problems.push(`${rel}: 缺少 <title>`);
  else {
    const t = tm[1].trim();
    if (!titles.has(t)) titles.set(t, []);
    titles.get(t).push(rel);
  }

  const metas = s.match(/<meta\b[^>]*>/gi) || [];
  let desc = null;
  let viewport = null;
  const social = new Map();
  for (const tag of metas) {
    const key = ((attr(tag, 'property') || attr(tag, 'name')) || '').toLowerCase();
    if (key === 'description' && desc === null) { desc = attr(tag, 'content'); }
    if (key === 'viewport' && viewport === null) { viewport = attr(tag, 'content'); }
    if (['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'].includes(key) && !social.has(key)) {
      social.set(key, attr(tag, 'content'));
    }
  }
  if (!viewport || !/\bwidth\s*=\s*device-width\b/i.test(viewport)) {
    problems.push(`${rel}: 缺少或无效 viewport 元标签（需包含 width=device-width）`);
  }
  for (const k of ['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) {
    const v = social.get(k);
    if (!v || !String(v).trim()) problems.push(`${rel}: 缺少或为空的 ${k} 元标签`);
  }
  if (social.get('og:title') && social.get('twitter:title')
      && String(social.get('og:title')).trim() !== String(social.get('twitter:title')).trim()) {
    problems.push(`${rel}: twitter:title 与 og:title 不一致`);
  }
  if (desc !== null && desc !== undefined && desc.trim()) {
    for (const k of ['og:description', 'twitter:description']) {
      const v = social.get(k);
      if (v && String(v).trim() !== desc.trim()) problems.push(`${rel}: ${k} 与 meta description 不一致`);
    }
  }
  const canonicalTag = s.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i);
  const canonicalHref = canonicalTag ? attr(canonicalTag[0], 'href') : null;
  const ogUrl = social.get('og:url');
  if (canonicalHref && ogUrl && canonicalHref.trim() !== String(ogUrl).trim()) {
    problems.push(`${rel}: og:url 与 canonical 不一致`);
  }
  if (desc === null || desc === undefined || !desc.trim()) problems.push(`${rel}: 缺少 meta description`);
  else {
    const d = desc.trim();
    if ([...d].length < MIN_DESC) problems.push(`${rel}: description 仅 ${[...d].length} 字（要求 ≥${MIN_DESC}）`);
    if (!descs.has(d)) descs.set(d, []);
    descs.get(d).push(rel);
  }

  // 规范链接与结构化数据：除 404 外每个可索引页面都必须有 canonical 与至少一段 JSON-LD。
  // 2026-12-14 实测 ui/* 原型页与 embed.html 既无 canonical 也无 noindex，属重复内容风险，
  // 已统一加 noindex,follow；本条防新增页面再次漏挂。
  // 2026-12-19 第1033批补充：JSON-LD 必须可被 JSON.parse 解析，避免生成期拼出坏 JSON。
  if (rel !== '404.html') {
    if (!/rel=["']canonical["']/i.test(s)) problems.push(`${rel}: 缺少 canonical`);
    if (!/application\/ld\+json/i.test(s)) problems.push(`${rel}: 缺少 JSON-LD 结构化数据`);
  }
  const ldRe = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldm;
  while ((ldm = ldRe.exec(s)) !== null) {
    try { JSON.parse(ldm[1]); }
    catch (e) { problems.push(`${rel}: JSON-LD 解析失败（${String(e.message || e).slice(0, 80)}）`); }
  }
}

for (const [k, v] of titles) if (v.length > 1) problems.push(`重复 title（${v.length} 页）：${k} :: ${v.slice(0, 3).join(', ')}`);
for (const [k, v] of descs) if (v.length > 1) problems.push(`重复 description（${v.length} 页）：${k.slice(0, 40)} :: ${v.slice(0, 3).join(', ')}`);

console.log(`site meta: ${checked} 个可索引页面，问题 ${problems.length} 条`);
for (const p of problems.slice(0, 30)) console.log('  ' + p);
if (problems.length) process.exit(1);