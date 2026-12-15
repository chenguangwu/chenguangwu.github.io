#!/usr/bin/env node
/**
 * 校验全站工具页内联 <script>（无 src）的 JS 语法。
 *
 * 背景（2026-12-15）：`scripts/fix_parse_time_is_en.py` 早期版本做过一次替换，
 * 把 `if(typeof TBKit!=='undefined'&&…isEn())` 里的 `(` 一起吃掉了，
 * 生成 `ifwindow.__tbIsEnNow()` —— 21 个页面出现 SyntaxError：
 * 该 <script> 块整块不执行，页面的 tab 栏、图表、结果渲染随之静默失效，
 * 而页面照样 200、照样渲染静态 HTML，现有门禁全绿。
 *
 * 用法：
 *   node scripts/audit_inline_js_syntax.mjs            # 全站
 *   node scripts/audit_inline_js_syntax.mjs tools/finance/a.html  # 指定文件
 * 退出码 1 表示发现语法错误。
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git' || e.name === 'zh-tw') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const files = process.argv.length > 2 ? process.argv.slice(2) : walk(path.join(ROOT, 'tools'));
const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const problems = [];
let checked = 0;

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  let m;
  SCRIPT_RE.lastIndex = 0;
  while ((m = SCRIPT_RE.exec(src))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (type && !/^(?:text\/javascript|application\/javascript|module)$/i.test(type.trim())) continue;
    const body = m[2];
    if (!body.trim()) continue;
    checked++;
    try {
      // module 语法（import/export）无法用 vm.Script 校验，改用 Function 构造会误报，
      // 这里统一用 vm.Script；module 脚本在本站只用于 ai 类页面，单独跳过 import/export。
      new vm.Script(body, { filename: f });
    } catch (err) {
      if (type && /module/i.test(type) && /Cannot use import statement|Unexpected token 'export'/i.test(err.message)) continue;
      const line = src.slice(0, m.index).split('\n').length;
      problems.push({ file: path.relative(ROOT, f), line, msg: err.message.split('\n')[0] });
    }
  }
}

console.log(`inline js syntax: ${checked} inline scripts in ${files.length} pages, ${problems.length} problems`);
for (const p of problems.slice(0, 40)) console.log(`  ${p.file}:${p.line}  ${p.msg}`);
if (problems.length) process.exit(1);