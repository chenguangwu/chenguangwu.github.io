#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""指南页英文运行时字典覆盖门禁。

`js/guide-i18n.js` 在英文态按 `i18n/guides/<slug>.json` 的 `map` 做整串替换；
缺字典的指南页在 `?lang=en-US` 下会整页停留在中文（2026-12-14 实测 8 页如此：
calc-time-concentration、detector-8、free-slot-finder、helmholtz-resonator、
maintenance-schedule、regex-common、tire-wear、新生儿胆红素换算）。

本门禁只校验结构，不校验译文质量：可索引指南页必须有同名字典且 map 非空。
"""
import json
import os
import re
import sys

CJK = re.compile(r'[\u4e00-\u9fff]')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GDIR = os.path.join(ROOT, 'guides')
DDIR = os.path.join(ROOT, 'i18n', 'guides')


def read(p):
    try:
        with open(p, encoding='utf-8') as f:
            return f.read()
    except Exception:
        return ''


def main():
    if not os.path.isdir(GDIR):
        print('guides/ 目录不存在，跳过')
        return 0
    pages = []
    for fn in sorted(os.listdir(GDIR)):
        if not fn.endswith('.html') or fn == 'index.html' or fn.endswith('.en.html'):
            continue
        src = read(os.path.join(GDIR, fn))
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue
        pages.append(fn[:-5])

    problems = []
    for slug in pages:
        fp = os.path.join(DDIR, slug + '.json')
        if not os.path.exists(fp):
            problems.append('%s: 缺少 i18n/guides/%s.json' % ('guides/%s.html' % slug, slug))
            continue
        try:
            with open(fp, encoding='utf-8') as f:
                data = json.load(f)
        except Exception as exc:
            problems.append('%s: 字典无法解析（%s）' % (fp, exc))
            continue
        mp = data.get('map')
        if not isinstance(mp, dict) or not mp:
            problems.append('%s: map 为空或不是对象' % fp)
            continue
        if len(mp) < 2:
            problems.append('%s: map 仅 %d 条，疑似未译完' % (fp, len(mp)))
        # 英文态 head 由 guide-i18n.js 用同一份 map 翻译：title 去掉「 - ToolBox」
        # 与 description 首句必须能命中，否则英文页仍是中文标题/摘要（2026-12-14 实测
        # 28 页 title、159 页 description 命中不到）。
        src = read(os.path.join(GDIR, slug + '.html'))
        if '/js/guide-en-pack.js' in src:
            continue  # 这 120 页 head 由 guide-en-pack.js 静态包翻译，不依赖字典首句
        tm = re.search(r'<title>([^<]*)</title>', src)
        if tm:
            base = re.sub(r'\s*-\s*ToolBox\s*$', '', tm.group(1)).strip()
            if CJK.search(base) and base not in mp:
                problems.append('guides/%s.html: title「%s」不在字典 map 中' % (slug, base))
        dm = re.search(r'<meta name="description"[^>]*content="([^"]*)"', src)
        if dm:
            first = dm.group(1).split('。')[0]
            if CJK.search(first) and (first + '。') not in mp and first not in mp:
                problems.append('guides/%s.html: description 首句不在字典 map 中' % slug)

    print('guide dict coverage: %d 个可索引指南页，问题 %d 条' % (len(pages), len(problems)))
    for p in problems[:40]:
        print('  ' + p)
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())