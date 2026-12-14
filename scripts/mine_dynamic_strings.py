#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""汇总 scripts/tool_en_dynamic_probe.mjs 的 lane JSON，按「出现页数」给动态残留中文排序。

用法：
  python scripts/mine_dynamic_strings.py _dyn\lane0.json _dyn\lane1.json ... --out _dyn\unique.json

输出结构：[{text, pages, places:[slug#where...]}]，按 pages 降序、text 长度升序。
"""
import io
import json
import os
import sys
from collections import defaultdict

args = sys.argv[1:]
out = "_dyn/unique.json"
files = []
i = 0
while i < len(args):
    if args[i] == "--out":
        out = args[i + 1]
        i += 2
    else:
        files.append(args[i])
        i += 1

freq = defaultdict(set)
where = {}
for f in files:
    if not os.path.exists(f):
        print("skip missing", f)
        continue
    rows = json.load(io.open(f, encoding="utf-8"))
    for r in rows:
        for n in r.get("nodes") or []:
            # 关键：字典键必须与节点原文逐字一致（全角空格 U+3000、换行都不能换成普通空格），
            # 否则运行时 el.textContent.trim() 匹配不上，白写一条。raw 即原文，text 仅供人看。
            t = (n.get("raw") if n.get("raw") else n.get("text") or "").strip()
            if not t:
                continue
            freq[t].add(r["slug"])
            if t not in where:
                where[t] = "%s#%s" % (r["slug"], n.get("where", ""))

items = [{"text": t, "pages": len(s), "places": sorted(s)[:3]} for t, s in freq.items()]
items.sort(key=lambda x: (-x["pages"], len(x["text"])))

os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
with io.open(out, "w", encoding="utf-8", newline="\n") as f:
    json.dump(items, f, ensure_ascii=False, indent=1)
    f.write("\n")

total_nodes = sum(len(s) for s in freq.values())
print("unique strings:", len(items), "| pages covered:", len({p for s in freq.values() for p in s}))
for it in items[:20]:
    print("%4d  %s" % (it["pages"], it["text"][:70]))