#!/usr/bin/env python3
"""把工具页里「解析期取语言」的写法改成运行时可靠探测，并在语言变化后重绘。

背景（2026-12-15）：页面正文里的内联脚本在解析期执行，早于 defer 加载的 js/i18n.js、
js/tool-kit.js ⇒ `TBKit.util.isEn()` 那一刻恒 false，凡是「渲染时取一次语言」的页面，
英文态首屏永远是中文（动态英文残留探针实测）。js/i18n.js 初始化后会派发
`toolbox:langchange`，页面只要监听它重跑自己的渲染函数即可自愈。

用法：
  python scripts/fix_parse_time_is_en.py tools/nutrition/estimate-1.html --hooks renderFoods,calculate
  python scripts/fix_parse_time_is_en.py tools/**/*.html --hooks ... --check
"""
import argparse, io, re, sys

MARK = '/* TOOLBOX-LATE-LANG */'

HELPER = """
<script>
%s
// 解析期 isEn 不可靠（defer 的 i18n/tool-kit 尚未执行）。此处按 I18n → <html lang> → TBKit
// 三级探测，并在语言确定 / 字典就绪后重绘页面自身渲染函数。
window.__tbIsEnNow = window.__tbIsEnNow || function () {
  try { if (window.I18n && typeof window.I18n.get === 'function') return window.I18n.get() === 'en-US'; } catch (e) {}
  try { var l = String(document.documentElement.getAttribute('lang') || '').toLowerCase(); if (l) return l.indexOf('en') === 0; } catch (e) {}
  try { if (window.TBKit && TBKit.util && typeof TBKit.util.isEn === 'function') return TBKit.util.isEn(); } catch (e) {}
  return false;
};
(function () {
  var hooks = %s;
  function rerun() {
    for (var i = 0; i < hooks.length; i++) {
      try { if (typeof window[hooks[i]] === 'function') window[hooks[i]](); } catch (e) {}
    }
  }
  document.addEventListener('toolbox:langchange', function () { setTimeout(rerun, 0); });
  document.addEventListener('toolbox:dictready', function () { setTimeout(rerun, 0); });
})();
</script>
""" % (MARK, '%s')

IDIOMS = [
    "(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false",
    "(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn())",
    "(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)",
    "TBKit.util.isEn()",
]


def process(path, hooks, check=False):
    s = io.open(path, encoding='utf-8').read()
    if MARK in s:
        return 0, 'already'
    n = 0
    for idiom in IDIOMS:
        # 已替换过的形态不再处理（有序替换，长串优先）
        n += s.count(idiom)
        s = s.replace(idiom, 'window.__tbIsEnNow()')
    if not n:
        return 0, 'no-idiom'
    block = HELPER % ('[' + ', '.join("'%s'" % h for h in hooks) + ']')
    if '</body>' in s:
        s = s.replace('</body>', block + '</body>', 1)
    else:
        s += block
    if not check:
        io.open(path, 'w', encoding='utf-8', newline='').write(s)
    return n, 'ok'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='+')
    ap.add_argument('--hooks', required=True)
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    hooks = [h.strip() for h in a.hooks.split(',') if h.strip()]
    for f in a.files:
        n, st = process(f, hooks, a.check)
        print(f'{f}: {n} substitutions {st}')


if __name__ == '__main__':
    main()