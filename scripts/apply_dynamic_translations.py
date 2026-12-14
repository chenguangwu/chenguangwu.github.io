#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把动态英文残留的译文批量写入字典。

目标：
  --common            → i18n/tools/en/_common.json（全站共享，优先用于高频重复短串）
  --slug ind/slug     → i18n/tools/en/<ind>/<slug>.json 的 map（页面专属串）

输入 TSV：每行「中文<TAB>英文」，允许以 # 开头的注释行与空行。
校验：中文为空、英文为空、英文仍含汉字 → 报错并跳过；已存在且不同 → 覆盖（打印告警）。

用法：
  python scripts/apply_dynamic_translations.py _dyn/batch1.tsv --common
  python scripts/apply_dynamic_translations.py _dyn/b1.tsv --slug admin/analysis-30
"""
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CJK = re.compile(r"[\u4e00-\u9fff]")


def load(p):
    with io.open(p, encoding="utf-8") as f:
        return json.load(f)


def save(p, d):
    with io.open(p, "w", encoding="utf-8", newline="\n") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return 2
    tsv = args[0]
    common = "--common" in args
    slug = None
    if "--slug" in args:
        slug = args[args.index("--slug") + 1]

    rows, bad = [], 0
    with io.open(tsv, encoding="utf-8") as f:
        for line in f:
            line = line.rstrip("\n")
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            if "\t" not in line:
                print("SKIP (no tab):", line[:60])
                bad += 1
                continue
            zh, en = line.split("\t", 1)
            zh, en = zh.strip(), en.strip()
            if not zh or not en or CJK.search(en):
                print("SKIP (invalid):", line[:80])
                bad += 1
                continue
            rows.append((zh, en))

    if common:
        p = os.path.join(ROOT, "i18n", "tools", "en", "_common.json")
        d = load(p)
        added = upd = 0
        for zh, en in rows:
            if zh in d and d[zh] != en:
                upd += 1
            elif zh not in d:
                added += 1
            d[zh] = en
        save(p, d)  # 保留原键序，新键追加到末尾（排序会把 3.7k 条全量重排成噪音 diff）
        print("common: 新增 %d / 覆盖 %d / 跳过 %d / 总 %d" % (added, upd, bad, len(d)))
        return 0

    if slug:
        ind, name = slug.split("/")
        p = os.path.join(ROOT, "i18n", "tools", "en", ind, name + ".json")
        d = load(p) if os.path.exists(p) else {"industry": ind, "slug": name, "map": {}}
        mp = d.setdefault("map", {})
        added = upd = 0
        for zh, en in rows:
            if zh in mp and mp[zh] != en:
                upd += 1
            elif zh not in mp:
                added += 1
            mp[zh] = en
        save(p, d)
        print("%s: 新增 %d / 覆盖 %d / 跳过 %d / 总 %d" % (slug, added, upd, bad, len(mp)))
        return 0

    print("必须指定 --common 或 --slug")
    return 2


if __name__ == "__main__":
    sys.exit(main())