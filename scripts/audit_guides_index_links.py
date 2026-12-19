#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""门禁：指南中心页（guides/index.html）必须链接全部可索引指南页。

死链门禁只校验「页面里的链接指向存在文件」，无法发现「磁盘上可索引页
未被入口页收录」。2026-12-20 第 1041 批发现 6 个 cluster-*.html 内容
集群页可索引、在 sitemap 中，却在指南中心页漏链（「内容集群」小节为空）。
本门禁同时校验：中心页链接目标均存在、无重复卡片、全部非 noindex 指南
页均被中心页收录。
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GUIDES = os.path.join(ROOT, "guides")
HUB = os.path.join(GUIDES, "index.html")
CARD = re.compile(r'<a href="https://chenguangwu\.github\.io/guides/([a-z0-9\-]+)\.html"')


def main():
    hub = io.open(HUB, encoding="utf-8").read()
    targets = CARD.findall(hub)
    target_set = set(targets)
    files = {
        fn[:-5]
        for fn in os.listdir(GUIDES)
        if fn.endswith(".html") and fn != "index.html"
    }
    indexable = set()
    for slug in files:
        head = io.open(os.path.join(GUIDES, slug + ".html"), encoding="utf-8").read(4096)
        if not re.search(r'<meta\s+name=["\']robots["\'][^>]*noindex', head, re.I):
            indexable.add(slug)

    problems = []
    dead = sorted(target_set - files)
    if dead:
        problems.append("中心页存在 %d 个失效目标：%s" % (len(dead), ", ".join(dead[:10])))
    dup = sorted({s for s in targets if targets.count(s) > 1})
    if dup:
        problems.append("中心页存在 %d 个重复卡片：%s" % (len(dup), ", ".join(dup[:10])))
    missing = sorted(indexable - target_set)
    if missing:
        problems.append("中心页漏链 %d 个可索引指南页：%s" % (len(missing), ", ".join(missing[:10])))
    clusters = sorted(s for s in indexable if s.startswith("cluster-"))
    missing_clusters = sorted(set(clusters) - target_set)
    if missing_clusters:
        problems.append("中心页漏链内容集群页：%s" % ", ".join(missing_clusters))

    if problems:
        print("[guides-index-links] FAIL")
        for p in problems:
            print(" - " + p)
        return 1
    print(
        "[guides-index-links] PASS：可索引指南 %d 页 / 链接卡片 %d 张 / 内容集群 %d 个，全部收录且无死链"
        % (len(indexable), len(targets), len(clusters))
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())