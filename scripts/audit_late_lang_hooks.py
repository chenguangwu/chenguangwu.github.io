#!/usr/bin/env python3
"""late-lang 钩子有效性门禁：注入的 `toolbox:langchange` 重绘钩子必须真的存在。

背景（2026-12-15 第710批）：`scripts/fix_parse_time_is_en.py` 会把 `var hooks = [...]`
注入页面，并在语言切换/字典就绪时逐个调用 `window[hooks[i]]()`。钩子名写错时：
① 注入本身不报错；② 页面首屏仍是解析期语言；③ 切语言后也不重绘 —— 静默失效。
实测 finance/installment-real-rate 的真实渲染函数是 `calcTool` 而非 `calc`，
钩子写错导致 11 条动态英文残留长期「看起来修过」。

本门禁逐页校验：MARK 存在时，hooks 非空，且每个名字在本文件里能找到
`function <name>(` 或 `window.<name> =` 定义。退出码 1 表示存在失效钩子。

用法：python3 scripts/audit_late_lang_hooks.py
"""
import io
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARK = '/* TOOLBOX-LATE-LANG */'
HOOK_RE = re.compile(r'var hooks = \[([^\]]*)\];')


def defined(src: str, name: str) -> bool:
    return (
        ('function ' + name + '(') in src
        or ('window.' + name + ' =') in src
        or ('window.' + name + '=') in src
    )


def main() -> int:
    pages = 0
    problems = []
    for f in sorted(ROOT.glob('tools/**/*.html')):
        src = io.open(f, encoding='utf-8').read()
        if MARK not in src:
            continue
        pages += 1
        m = HOOK_RE.search(src)
        if not m:
            problems.append((f, '标记存在但没找到 hooks 列表'))
            continue
        hooks = [x.strip().strip('\'"') for x in m.group(1).split(',') if x.strip()]
        if not hooks:
            problems.append((f, 'hooks 为空，语言切换后不会重绘'))
            continue
        missing = [h for h in hooks if not defined(src, h)]
        if missing:
            problems.append((f, '钩子未定义：' + ', '.join(missing)))
    for f, why in problems:
        print('FAIL %s: %s' % (f.relative_to(ROOT), why))
    print('late-lang hook audit: %d pages with marker, %d problems' % (pages, len(problems)))
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())