#!/usr/bin/env python3
"""对已注入 TOOLBOX-LATE-LANG 的页面重跑钩子自动识别并合并（不改动已正确的列表）。

用于修复早期 detect_hooks 误收内部辅助函数（__fail 等）导致的「钩子存在但不重绘」。
"""
import glob, io, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
MARK = '/* TOOLBOX-LATE-LANG */'
paths = []
for p in glob.glob('tools/*/*.html'):
    with io.open(p, encoding='utf-8') as f:
        if MARK in f.read():
            paths.append(p)
print('marked pages:', len(paths))
if paths:
    subprocess.run([sys.executable, 'scripts/fix_parse_time_is_en.py', *paths, '--hooks', 'auto'], check=True)