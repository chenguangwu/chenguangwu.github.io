#!/usr/bin/env python3
"""禁止把图表/表格/对比/历史容器放在 #result 内：主结果整块替换会删掉它们。"""
import glob
import re
import sys

AUX = re.compile(r"id=\"[^\"]*(?:Chart|Table|Diff|Hist)\"", re.I)
REPLACE = re.compile(r"(getElementById\(['\"]result['\"]\)\.innerHTML|setResult\(['\"]result['\"]|result\.innerHTML)")


def inner_of(s, m0):
    i = m0.end()
    depth = 1
    for m in re.finditer(r"<div\b|</div>", s[i:]):
        depth += -1 if m.group().startswith("</") else 1
        if depth == 0:
            return s[i:i + m.start()]
    return None


def main():
    bad = []
    for p in glob.glob("tools/**/*.html", recursive=True):
        s = open(p, encoding="utf-8", errors="ignore").read()
        m0 = re.search(r"<div\b[^>]*id=\"result\"[^>]*>", s)
        if not m0 or not REPLACE.search(s):
            continue
        inner = inner_of(s, m0)
        if inner is None:
            continue
        ids = AUX.findall(inner)
        if ids:
            bad.append((p, ", ".join(ids[:6])))
    if bad:
        print("FAIL: #result 内含会被主结果替换删除的辅助容器：")
        for p, ids in bad:
            print("  " + p + "  " + ids)
        return 1
    print("PASS: 无 #result 内嵌图表/表格/对比/历史容器")
    return 0


if __name__ == "__main__":
    sys.exit(main())
