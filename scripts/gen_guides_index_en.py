#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 guides 中心页（guides/index.html）英文标题映射 i18n/guides/_index-en.json。

优先级：
  1) i18n/guides/<slug>.json 里「…使用指南」键的英文值（3,225/3,277 覆盖，人工/批次写入，质量最好）
  2) js/guide-en-pack.js 的 guide.<slug>.title
  3) json/tools.json：卡片标题去掉「使用指南」后按中文工具名匹配，取英文名 + " Guide"

用法：python scripts/gen_guides_index_en.py [--check]
"""
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CJK = re.compile(r"[\u4e00-\u9fff]")
CARD = re.compile(r'<li><a href="https://chenguangwu\.github\.io/guides/([a-z0-9\-]+)\.html">(.*?)</a>')


def load(p):
    with io.open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return json.load(f)


def read(p):
    with io.open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return f.read()


def dict_title(slug):
    p = "i18n/guides/%s.json" % slug
    if not os.path.exists(os.path.join(ROOT, p)):
        return None
    try:
        mp = load(p).get("map") or {}
    except Exception:
        return None
    for k, v in mp.items():
        if k.endswith("使用指南") and isinstance(v, str) and v.strip() and not CJK.search(v) and re.search(r"[A-Za-z]", v):
            return v.strip()
    return None


def main():
    hub = read("guides/index.html")
    cards = CARD.findall(hub)
    pack = dict(re.findall(r'"guide\.([a-z0-9\-]+)\.title":\s*"((?:[^"\\]|\\.)*)"', read("js/guide-en-pack.js")))
    tools = load("json/tools.json")
    by_name = {}
    for t in tools:
        n = (t.get("name") or "").strip()
        en = (t.get("en") or "").strip()
        if n and en:
            by_name[n] = en

    out, miss = {}, []
    for slug, zh in cards:
        en = dict_title(slug) or pack.get(slug)
        if not en:
            # 少数卡片标题不带「使用指南」后缀（如「图片转 ASCII 艺术」），此时标题本身就是
            # 该页字典的一级键，直接取同名键的英文值。
            p = os.path.join(ROOT, "i18n/guides/%s.json" % slug)
            if os.path.exists(p):
                try:
                    v = (load("i18n/guides/%s.json" % slug).get("map") or {}).get(zh.strip())
                    if isinstance(v, str) and v.strip() and not CJK.search(v):
                        en = v.strip()
                except Exception:
                    pass
        if not en:
            base = re.sub(r"\s*使用指南\s*$", "", zh).strip()
            t = by_name.get(base)
            if t:
                en = t if t.lower().endswith("guide") else t + " Guide"
        if en:
            out[slug] = en
        else:
            miss.append((slug, zh))

    payload = dict(sorted(out.items()))
    path = os.path.join(ROOT, "i18n/guides/_index-en.json")
    body = json.dumps(payload, ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        cur = io.open(path, encoding="utf-8").read() if os.path.exists(path) else ""
        print("[check] %d/%d 覆盖，%s" % (len(out), len(cards), "一致" if cur == body else "需要重建"))
        return 0 if cur == body else 1
    with io.open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(body)
    print("cards %d, mapped %d, missing %d" % (len(cards), len(out), len(miss)))
    for m in miss[:10]:
        print("  miss:", m)
    return 0


if __name__ == "__main__":
    sys.exit(main())