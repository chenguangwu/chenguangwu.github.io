#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""指南页 description 一致性审计。

`data-i18n-head-fb` 是英文/繁体字典缺键时的回退文本。`_build.py`
`normalize_guide_descriptions()` 会改写 description / og / twitter 的
content，若不同步同一 meta 的回退属性，英文态会显示旧描述，形成
“中文 content 新、英文回退旧”的分叉。本审计断言三处 description
的 content 与同标签回退值逐字一致。

同时拦截两类全站通用尾句（2026-11-24 新增）：它们曾在数百页 description
重复出现，属于站内大规模重复描述；一旦再次写入构建或页面即失败。
"""
import glob
import html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META_RE = re.compile(
    r'<meta (?:(?:name="description")|(?:property="og:description")|(?:name="twitter:description"))'
    r'[^>]*?data-i18n-head-fb="([^"]*)"[^>]*?\scontent="([^"]*)"'
)
DESC_RE = re.compile(r'<meta name="description"[^>]*\scontent="([^"]*)"')
INDEX_CARD_RE = re.compile(r'<a href="https://chenguangwu\.github\.io/guides/([^"]+\.html)">[\s\S]*?</a><span[^>]*>\s*—\s*([\s\S]*?)</span>')
BOILER = (
    '本指南整理核心功能、适用场景、使用步骤与常见问题，纯前端免费在线使用，数据不上传。',
    '页面提供详细操作步骤、参数说明与常见问题解答，可直接对照使用。',
)

def main():
    bad = []
    boiler = []
    dup = []
    body_dup = []
    idx_trunc = []
    idx_struct = []
    idx_missing = []
    checked = 0
    for p in sorted(glob.glob(os.path.join(ROOT, 'guides', '*.html'))):
        s = open(p, encoding='utf-8').read()
        if 'TOOLBOX-REDIRECT' in s or 'name="robots" content="noindex' in s:
            continue
        for m in META_RE.finditer(s):
            checked += 1
            fb = html.unescape(m.group(1)).strip()
            c = html.unescape(m.group(2)).strip()
            if fb != c:
                bad.append((os.path.relpath(p, ROOT), fb[:70], c[:70]))
        body = re.sub(r'<(script|style)\b[^>]*>[\s\S]*?</\1>', '', s, flags=re.I)
        body = html.unescape(re.sub(r'<[^>]+>', ' ', body))
        bm = re.search(r'([。，、：；])\1', body)
        if bm:
            body_dup.append((os.path.relpath(p, ROOT), body[max(0, bm.start()-20):bm.start()+8].replace('\n', ' ')))
        dm = DESC_RE.search(s)
        if dm:
            desc = html.unescape(dm.group(1)).strip()
            if any(t in desc for t in BOILER):
                boiler.append(os.path.relpath(p, ROOT))
            if re.search(r'([。！？])\\1', desc):
                dup.append((os.path.relpath(p, ROOT), desc[:70]))
    idx_p = os.path.join(ROOT, 'guides', 'index.html')
    if os.path.exists(idx_p):
        idx_s = open(idx_p, encoding='utf-8').read()
        if '<li><li>' in idx_s or '</span></li><a href="https://chenguangwu.github.io/guides/' in idx_s:
            idx_struct.append('nested/missing <li> before guide card')
        idx_links = set(re.findall(r'href="https://chenguangwu\.github\.io/guides/([^"#]+\.html)"', idx_s))
        for gp in sorted(glob.glob(os.path.join(ROOT, 'guides', '*.html'))):
            gb = os.path.basename(gp)
            if gb == 'index.html' or gb.endswith('.en.html') or gb.startswith('cluster-') or gb in idx_links:
                continue
            gs = open(gp, encoding='utf-8').read()
            if 'TOOLBOX-REDIRECT' in gs or 'name="robots" content="noindex' in gs:
                continue
            if re.search(r'<meta name="description"', gs) and re.search(r'<h1', gs):
                idx_missing.append(gb)
        for fm in INDEX_CARD_RE.finditer(idx_s):
            td = html.unescape(fm.group(2)).strip()
            if td and td[-1] not in '。！？）…':
                idx_trunc.append((fm.group(1), td[-30:]))
    print('guide desc fallback: %d checked, %d mismatched; boilerplate: %d pages; repeated punct: %d pages; body repeated punct: %d pages; index truncated: %d cards; index struct: %d; index missing: %d'
          % (checked, len(bad), len(boiler), len(dup), len(body_dup), len(idx_trunc), len(idx_struct), len(idx_missing)))
    for p, fb, c in bad[:20]:
        print('  %s\n    fb: %s\n    c : %s' % (p, fb[:70], c[:70]))
    for p in boiler[:20]:
        print('  boilerplate: %s' % p)
    for p, d in dup[:20]:
        print('  repeated punct: %s\n    %s' % (p, d))
    for p, d in body_dup[:20]:
        print('  body repeated punct: %s\n    %s' % (p, d))
    for p, d in idx_trunc[:20]:
        print('  index truncated: %s\n    %s' % (p, d))
    for x in idx_struct:
        print('  index struct: %s' % x)
    for p in idx_missing[:20]:
        print('  index missing: %s' % p)
    return 1 if (bad or boiler or dup or body_dup or idx_trunc or idx_struct or idx_missing) else 0

if __name__ == '__main__':
    sys.exit(main())
