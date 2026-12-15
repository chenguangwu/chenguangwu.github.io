#!/usr/bin/env python3
"""修复 fix_parse_time_is_en.py 早期版本吃掉 `if(` 左括号留下的 `ifwindow.__tbIsEnNow()` 语法错误。

这是纯文本层修复：把 `ifwindow.__tbIsEnNow()` 还原成 `if(window.__tbIsEnNow())`。
--check 只报告不写盘，退出码 1 表示仍有残留。
"""
import argparse, glob, io, re, sys


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    bad = []
    fixed = 0
    for path in sorted(glob.glob('tools/*/*.html')):
        s = io.open(path, encoding='utf-8').read()
        if 'ifwindow.' not in s and not re.search(r'if\(window\.__tbIsEnNow\(\)(?!\))', s):
            continue
        bad.append(path)
        if not a.check:
            s2 = s.replace('ifwindow.__tbIsEnNow()', 'if(window.__tbIsEnNow())')
            # 不带调用括号的形态：`ifwindow.__tbIsEnNow en=` / `ifwindow.__tbIsEnNow __x=`
            s2 = re.sub(r'ifwindow\.__tbIsEnNow(?:\(\))?', 'if(window.__tbIsEnNow())', s2)
            # 半修过的形态：`if(window.__tbIsEnNow() en=` —— 补回 if 的右括号
            s2 = re.sub(r'if\(window\.__tbIsEnNow\(\)(?!\))', 'if(window.__tbIsEnNow())', s2)
            io.open(path, 'w', encoding='utf-8', newline='').write(s2)
            fixed += 1
    print('ifwindow repair: %d pages affected, %d rewritten' % (len(bad), fixed))
    for p in bad:
        print('  ', p)
    if a.check and bad:
        sys.exit(1)


if __name__ == '__main__':
    main()