#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""去掉工具页重复引用的 js/i18n.js 与 js/tool-i18n.js（保留第一处）。

背景（2026-12-14 第694批）：22 个工具页把 i18n.js / tool-i18n.js 各引了两次。
第二次加载会让 tool-i18n.js 的 boot() 在已初始化状态下重跑，英文态整页不翻译
（典型表现：`?lang=en-US` 下 h2/标签/面包屑全是中文，而字典里明明有对应键）。

幂等：无重复时不改动任何字节。用法：
  python scripts/fix_dup_i18n_scripts.py [--check]
"""
import glob
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT_RE = re.compile(r'[ \t]*<script[^>]*src="((?:\.\./)*(?:/)?js/(?:i18n|tool-i18n)\.js)"[^>]*>\s*</script>[ \t]*\r?\n?')


def fix(path):
    text = io.open(path, encoding="utf-8").read()
    seen = set()
    out = []
    pos = 0
    removed = 0
    for m in SCRIPT_RE.finditer(text):
        src = m.group(1)
        if src in seen:
            out.append(text[pos:m.start()])
            pos = m.end()
            removed += 1
        else:
            seen.add(src)
            out.append(text[pos:m.start()])
            out.append(m.group(0))
            pos = m.end()
    out.append(text[pos:])
    return "".join(out), removed


def main():
    check = "--check" in sys.argv
    files = sorted(glob.glob(os.path.join(ROOT, "tools", "*", "*.html")))
    files.append(os.path.join(ROOT, "index.html"))
    total_pages = total_removed = 0
    for p in files:
        new, removed = fix(p)
        if removed:
            total_pages += 1
            total_removed += removed
            if not check:
                with io.open(p, "w", encoding="utf-8", newline="") as f:
                    f.write(new)
            print(("需要修改" if check else "已去重") + ": %s（移除 %d 处）" % (os.path.relpath(p, ROOT), removed))
    print("pages: %d, removed script tags: %d" % (total_pages, total_removed))
    return 1 if (check and total_pages) else 0


if __name__ == "__main__":
    sys.exit(main())