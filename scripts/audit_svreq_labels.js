// Audit requirement labels passed to __svReq so English prompts never embed Chinese field names.
const fs = require('fs');
const path = require('path');
const root = process.cwd();
const toolsDir = path.join(root, 'tools');
const bad = [];
const cjk = /[\u4e00-\u9fff]/;

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.name.endsWith('.html')) check(p);
  }
}

function check(file) {
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes('__svReq(')) return;
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const helper = (src.match(/function\s+__svReq\s*\([^)]*\)/) || [''])[0];
  const hasLabelEn = helper.includes('labelEn');
  const callRe = /__svReq\('([^']+)',\s*'([^']*)'\s*(?:,\s*null\s*,\s*'([^']*)')?\s*\)/g;
  let m;
  while ((m = callRe.exec(src))) {
    const [, id, label, labelEn] = m;
    if (!cjk.test(label)) continue;
    // Caller already selects an English label via ternary (e.g. __en ? '...' : '中文').
    const lineStart = src.lastIndexOf('\n', m.index) + 1;
    const lineEnd = src.indexOf('\n', m.index);
    const line = src.slice(lineStart, lineEnd < 0 ? src.length : lineEnd);
    if (/__en\s*\?/.test(line) && !/__svReq\('([^']+)',\s*'([^']*)'\s*,\s*null\s*,/.test(m[0])) continue;
    if (!hasLabelEn || !labelEn || cjk.test(labelEn)) {
      bad.push(`${rel}: __svReq('${id}','${label}') lacks English label`);
    }
  }
}

walk(toolsDir);
if (bad.length) {
  console.error('FAIL ' + bad.length + ' call(s):\n' + bad.join('\n'));
  process.exit(1);
}
console.log('OK __svReq English labels');