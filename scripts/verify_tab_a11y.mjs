#!/usr/bin/env node
/**
 * verify_tab_a11y.mjs — 抽查 tbk 结果页签的 aria-controls / tabpanel 关联。
 * 使用 jsdom 执行真实 js/tool-ux.js，读取页面内联 tabify 的 P 映射核对关联目标。
 */
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const PAGES = [
  'tools/accounting/amortization-intangible.html',
  'tools/restaurant/table-turnover.html',
  'tools/gardening2/fertilizer-ppm.html',
  'tools/automotive/driver-license-validator.html',
  'tools/audio/audio-cut.html'
];

let failed = 0;
for (const rel of PAGES) {
  const raw = fs.readFileSync(rel, 'utf8').replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/gi, '');
  const dom = new JSDOM(raw, { url: 'https://chenguangwu.github.io/' + rel, runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const doc = window.document;
  // 还原页面内联 P 映射，作为 aria-controls 的独立期望来源。
  let expected = null;
  for (const sc of doc.querySelectorAll('script')) {
    const m = /var\s+P\s*=\s*(\{[^\n;]*\})\s*;/.exec(sc.textContent || '');
    if (m) { expected = JSON.parse(m[1]); break; }
  }
  if (!expected) { console.log(rel + ' FAIL missing inline P map'); failed++; continue; }
  window.TBKit = { util: { isEn: () => false }, history: { list: () => [], last: () => null }, matrix: { table: () => {} }, chart: { line: () => {} }, preset: { bar: () => {} }, init: () => {} };
  window.ToolBox = { setResult: () => {} };
  window.eval(fs.readFileSync('js/tool-ux.js', 'utf8'));
  doc.dispatchEvent(new window.Event('DOMContentLoaded'));

  const tabs = [...doc.querySelectorAll('.tbk-tabbar .tbk-tab')];
  let fail = !tabs.length;
  for (const tab of tabs) {
    const pane = tab.getAttribute('data-pane');
    const want = (expected[pane] || []).filter((id) => doc.getElementById(id));
    const got = (tab.getAttribute('aria-controls') || '').split(/\s+/).filter(Boolean);
    if (!got.length || got.join(' ') !== want.join(' ') || !tab.id) { fail = true; console.log(rel, 'BAD TAB', pane, got, want, tab.id); }
    for (const id of got) {
      const panel = doc.getElementById(id);
      if (!panel || panel.getAttribute('role') !== 'tabpanel' || panel.getAttribute('aria-labelledby') !== tab.id) {
        fail = true;
        console.log(rel, 'BAD PANEL', id, panel && panel.getAttribute('role'), panel && panel.getAttribute('aria-labelledby'), tab.id);
      }
    }
  }
  console.log(rel + ' tabs=' + tabs.length + ' ' + (fail ? 'FAIL' : 'PASS'));
  if (fail) failed++;
}
process.exit(failed ? 1 : 0);