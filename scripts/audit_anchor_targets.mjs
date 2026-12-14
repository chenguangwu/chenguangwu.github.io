// 一次性审计：站内锚点目标是否存在（同页 #id / 跨页 x.html#id）。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SKIP = new Set(['node_modules', '.git', 'zh-tw', '_en-i18n', '.github', 'scripts']);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.nojekyll') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(p); }
    else if (e.name.endsWith('.html')) files.push(p);
  }
})(ROOT);

const idCache = new Map();
function idsOf(file) {
  if (idCache.has(file)) return idCache.get(file);
  const s = fs.readFileSync(file, 'utf8');
  const set = new Set();
  for (const m of s.matchAll(/\sid\s*=\s*["']([^"']+)["']/g)) set.add(m[1]);
  idCache.set(file, set);
  return set;
}

const problems = [];
let anchors = 0;
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  for (const m of s.matchAll(/href\s*=\s*["']([^"']+)["']/g)) {
    let href = m[1].trim();
    if (!href || href === '#' || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    if (/^(?:https?:)?\/\//i.test(href)) continue;
    const hashIdx = href.indexOf('#');
    if (hashIdx < 0) continue;
    let target = href.slice(0, hashIdx);
    const frag = decodeURIComponent(href.slice(hashIdx + 1));
    if (!frag) continue;
    anchors++;
    let file;
    if (!target) file = f;
    else {
      const clean = target.split('?')[0];
      file = path.resolve(path.dirname(f), clean);
    }
    if (!file.endsWith('.html') || !fs.existsSync(file)) continue; // 文件缺失由死链门禁负责
    if (!idsOf(file).has(frag)) {
      problems.push({ page: rel, href });
    }
  }
}

const uniq = new Map();
for (const p of problems) {
  const k = p.page + '|' + p.href;
  if (!uniq.has(k)) uniq.set(k, p);
}
console.log('html files: ' + files.length + ' anchors checked: ' + anchors + ' broken: ' + uniq.size);
for (const p of [...uniq.values()].slice(0, 40)) console.log(p.page + ' -> ' + p.href);
if (uniq.size) process.exit(1);