#!/usr/bin/env python3
"""data-i18n 属性键覆盖回归锁（静态 HTML 源页面）。

全站顶层页、工具页、分类索引页、指南页中的 data-i18n / data-i18n-aria /
data-i18n-ph / data-i18n-title / data-i18n-alt 属性键，必须至少满足以下之一：
1. 键存在于 js/i18n.js 的全局字典；
2. 同一标签带非空 data-i18n-*-fb 中文回退（zh-CN 回退机制）；
3. 键为中文原文，且被运行时工具字典覆盖（js/tool-i18n-en.js、
   i18n/tools/en/_common.json、i18n/tools/en/<行业>/<slug>.json、
   i18n/tools/<行业>-body.json 或 <行业>-phrases.json）。
否则英文态会直接暴露原始键名（如 nav.foo）或漏译。
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

TOP_FILES = (
    "index.html",
    "404.html",
    "about.html",
    "chains.html",
    "search.html",
    "sitemap.html",
    "embed.html",
    "guides/index.html",
)

ATTR_RE = re.compile(r'\b(data-i18n(?:-ph|-title|-alt|-aria)?)\s*=\s*["\']([^"\']+)["\']', re.I)
FB_RE = re.compile(r'\bdata-i18n(?:-ph|-title|-alt|-aria)?-fb\s*=\s*["\'][^"\']+["\']', re.I)
TAG_RE = re.compile(r"<[^>]+>")


def load_json_map(path: Path) -> dict[str, str]:
    if not path.is_file():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}
    out: dict[str, str] = {}
    if isinstance(data, dict):
        if isinstance(data.get("map"), dict):
            out.update({str(k): str(v) for k, v in data["map"].items()})
        for k, v in data.items():
            if isinstance(v, str):
                out.setdefault(str(k), v)
    return out


def main() -> int:
    i18n_text = (ROOT / "js/i18n.js").read_text(encoding="utf-8")
    global_keys = set(re.findall(r'["\']([A-Za-z0-9_.\-]+)["\']\s*:', i18n_text))
    global_runtime_text = (ROOT / "js/tool-i18n-en.js").read_text(encoding="utf-8")
    common_map = load_json_map(ROOT / "i18n/tools/en/_common.json")

    if len(sys.argv) > 1:
        files = [Path(a) if Path(a).is_absolute() else ROOT / a for a in sys.argv[1:]]
    else:
        files = [ROOT / f for f in TOP_FILES]
        files += sorted((ROOT / "tools").glob("*/*.html"))
        files += sorted((ROOT / "tools").glob("*/index.html"))
        files += sorted((ROOT / "guides").glob("*.html"))
    seen: set[Path] = set()
    unique_files = []
    for p in files:
        if p not in seen:
            seen.add(p)
            unique_files.append(p)

    issues: list[str] = []
    checked = 0
    for path in unique_files:
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8")
        if "TOOLBOX-REDIRECT" in text:
            continue
        local_words: set[str] = set(common_map)
        if rel.startswith("tools/"):
            parts = rel.split("/")
            ind = parts[1]
            slug = path.stem
            local_words.update(load_json_map(ROOT / f"i18n/tools/en/{ind}/{slug}.json"))
            local_words.update(load_json_map(ROOT / f"i18n/tools/{ind}-body.json"))
            local_words.update(load_json_map(ROOT / f"i18n/tools/{ind}-phrases.json"))
        for m in TAG_RE.finditer(text):
            tag = m.group(0)
            am = ATTR_RE.search(tag)
            if not am:
                continue
            key = am.group(2).strip()
            checked += 1
            if key in global_keys or FB_RE.search(tag):
                continue
            if key in local_words:
                continue
            if f'"{key}"' in global_runtime_text or f"'{key}'" in global_runtime_text:
                continue
            issues.append(f"{rel}: {key} ({tag[:100]})")

    if issues:
        print(f"FAIL: i18n attribute coverage found {len(issues)} unresolved key(s):")
        for item in issues[:80]:
            print("  - " + item)
        return 1
    print(f"PASS: i18n attribute coverage ({checked} attributes across {len(unique_files)} pages)")
    return 0


if __name__ == "__main__":
    sys.exit(main())