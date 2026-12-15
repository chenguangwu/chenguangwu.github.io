#!/usr/bin/env python3
"""把工具页里「解析期取语言」的写法改成运行时可靠探测，并在语言变化后重绘。

背景（2026-12-15）：页面正文里的内联脚本在解析期执行，早于 defer 加载的 js/i18n.js、
js/tool-kit.js ⇒ `TBKit.util.isEn()` 那一刻恒 false，凡是「渲染时取一次语言」的页面，
英文态首屏永远是中文（动态英文残留探针实测）。js/i18n.js 初始化后会派发
`toolbox:langchange`，页面只要监听它重跑自己的渲染函数即可自愈。

用法：
  python scripts/fix_parse_time_is_en.py tools/nutrition/estimate-1.html --hooks renderFoods,calculate
  python scripts/fix_parse_time_is_en.py tools/finance/*.html --hooks auto
  python scripts/fix_parse_time_is_en.py tools/**/*.html --hooks ... --check

--hooks auto：自动识别「调用 ToolBox.setResult / setResult 的函数」作为重绘钩子。
页面渲染函数名并不总是 calc（实测有 calcTool / render / validate / filterRecords…），
钩子名写错时脚本仍会注入、但语言切换后不会重绘，且当时不报错 ⇒ 这里提供自动识别。
重复运行时若已注入过（MARK 命中），会比对钩子列表并补全，而不是直接跳过。
"""
import argparse, io, re, sys

MARK = '/* TOOLBOX-LATE-LANG */'


def detect_hooks(src, limit=6):
    """找出应作为「语言切换后重绘」钩子的函数。

    优先：页面自带的 `rerun()`（不少页面已有「重跑一遍」的封装，语义正好匹配）。
    否则：函数体里调用 setResult / 写 innerHTML 的顶层函数（calcTool / render / validate 等）。
    页面渲染函数名并不总是 calc，钩子名写错时脚本照样注入、但切语言后不重绘且不报错。
    """
    if re.search(r'(?m)^\s*function\s+rerun\s*\(', src):
        return ['rerun']
    heads = [(m.start(), m.group(1)) for m in re.finditer(r'(?m)^\s*function\s+([A-Za-z_$][\w$]*)\s*\(', src)]

    def body_of(pos):
        """用花括号配对取函数体，而不是「到下一个 function 为止」——
        页面里常有嵌套的内部辅助函数（`  function __raw()`），按行首 function 切会把
        外层 calc 的正文截断在辅助函数处，导致识别不到它写 res 的那一行。"""
        i = src.find('{', pos)
        if i < 0:
            return src[pos:pos + 4000]
        depth = 0
        for j in range(i, len(src)):
            c = src[j]
            if c == '{':
                depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0:
                    return src[pos:j + 1]
        return src[pos:pos + 4000]

    # 先挑「明确写结果」的：setResult / 写 #res 的
    out = []
    for pos, name in heads:
        body = body_of(pos)
        writes_res = re.search(r'(?:ToolBox\s*\.\s*)?setResult\s*\(', body) or re.search(
            r"getElementById\(\s*['\"]res['\"]\s*\)|\$\(\s*['\"]res['\"]\s*\)", body)
        if writes_res and not name.startswith('__') and name not in out:
            out.append(name)
    if out:
        return out[:limit]
    # 其次按常见渲染函数名
    for cand in ('calc', 'calcTool', 'calculate', 'render', 'run', 'update', 'refresh'):
        if re.search(r'(?m)^\s*function\s+' + cand + r'\s*\(', src):
            return [cand]
    # 最后退化为「写 innerHTML 的顶层函数」，但排除 __ 前缀的内部辅助函数
    for pos, name in heads:
        body = body_of(pos)
        if '.innerHTML' in body and not name.startswith('__') and name not in out:
            out.append(name)
    return out[:limit]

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
    ("(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false", "(window.__tbIsEnNow())"),
    ("(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn())", "(window.__tbIsEnNow())"),
    ("(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)", "(window.__tbIsEnNow)"),
    ("TBKit.util.isEn()", "window.__tbIsEnNow()"),
]


def process(path, hooks, check=False):
    s = io.open(path, encoding='utf-8').read()
    # 自动识别必须在「未注入 helper」的原始正文上做，否则会识别出 helper 自带的 rerun()
    detect_src = s.split(MARK)[0] if MARK in s else s
    if not hooks:
        hooks = detect_hooks(detect_src)
        if not hooks:
            return 0, 'no-hook'
    if MARK in s:
        # 已注入过：以本次识别结果为准重建列表（早期版本误收 __fail / netOf 之类，
        # 那些钩子重绘没有意义，而真正渲染函数反而缺失）
        m = re.search(r'var hooks = \[([^\]]*)\];', s)
        if not m:
            return 0, 'already'
        cur = [x.strip().strip("'\"") for x in m.group(1).split(',') if x.strip()]
        cur = [h for h in cur if not h.startswith('__')]
        merged = hooks if hooks else cur
        if merged == cur:
            return 0, 'already'
        s = s.replace(m.group(0), 'var hooks = [%s];' % ', '.join("'%s'" % h for h in merged), 1)
        if not check:
            io.open(path, 'w', encoding='utf-8', newline='').write(s)
        return 0, 'hooks-merged:' + ','.join(merged)
    n = 0
    for idiom, repl in IDIOMS:
        # 已替换过的形态不再处理（有序替换，长串优先）
        n += s.count(idiom)
        s = s.replace(idiom, repl)
    # 修早前版本吃掉 `if(` 左右括号造成的语法错误：
    # `ifwindow.__tbIsEnNow()` / `ifwindow.__tbIsEnNow en=` / `if(window.__tbIsEnNow() en=`
    s = re.sub(r'ifwindow\.__tbIsEnNow(?:\(\))?', 'if(window.__tbIsEnNow())', s)
    s = re.sub(r'if\(window\.__tbIsEnNow\(\)(?!\))', 'if(window.__tbIsEnNow())', s)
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
    ap.add_argument('--hooks', required=True,
                    help='逗号分隔的重绘函数名；传 auto 则自动识别调用 setResult 的顶层函数')
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    auto = a.hooks.strip().lower() == 'auto'
    hooks = [] if auto else [h.strip() for h in a.hooks.split(',') if h.strip()]
    for f in a.files:
        n, st = process(f, hooks, a.check)
        print(f'{f}: {n} substitutions {st}')


if __name__ == '__main__':
    main()