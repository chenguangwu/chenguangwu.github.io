#!/usr/bin/env python3
"""顶层页与分类索引页英文态覆盖回归锁。

覆盖两层既有工具页/指南页探针覆盖不到的静态页：
1. 顶层页（index/404/about/chains/search/sitemap/embed/guides 索引）与 207 个
   分类索引页里的 data-i18n / data-i18n-aria / data-i18n-ph / data-i18n-title /
   data-i18n-alt 键必须都存在于 js/i18n.js（防止属性键漏翻译后英文态残留中文）。
2. 极小分类页（工具数 <3）的「相关工具」静态卡片块必须为 tb-bi 双语结构：
   标题、每张卡片的 rt-name / rt-desc 都同时有 .t-zh 与 .t-en，且 .t-en 非空无汉字。
   该类区块由 _build.py::generate_category_indexes 生成，英语态曾因缺少双语层整块
   显示中文（第1026批修复）。
"""
from __future__ import annotations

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

CJK_RE = re.compile(r"[\u4e00-\u9fff]")
ATTR_RE = re.compile(r'data-i18n(?:-(?:aria|ph|title|alt))?="([^"]+)"')


def load_i18n_keys() -> set[str]:
    text = (ROOT / "js" / "i18n.js").read_text(encoding="utf-8")
    return set(re.findall(r"['\"]([A-Za-z0-9_.-]+)['\"]\s*:", text))


def strip_tags(fragment: str) -> str:
    return re.sub(r"<[^>]+>", "", fragment).replace("&amp;", "&").strip()


def extract_class_span(fragment: str, cls: str) -> str | None:
    """按 class 精确抓取一个 <span> 的内部 HTML（支持嵌套 span 平衡扫描）。"""
    patterns = [
        re.compile(r'<span\b[^>]*\bclass="(?:[^"]*\s)?' + re.escape(cls) + r'(?:\s[^"]*)?"[^>]*>'),
    ]
    m = None
    for pat in patterns:
        m = pat.search(fragment)
        if m:
            break
    if not m:
        return None
    depth = 1
    pos = m.end()
    token_re = re.compile(r"<span\b|</span>", re.I)
    for tok in token_re.finditer(fragment, pos):
        if tok.group(0).lower().startswith("</"):
            depth -= 1
            if depth == 0:
                return fragment[pos:tok.start()]
        else:
            depth += 1
    return None


def has_cjk(text: str) -> bool:
    return bool(CJK_RE.search(text))


def check_bilingual_span(fragment: str, cls: str, where: str, issues: list[str]) -> None:
    inner = extract_class_span(fragment, cls)
    if inner is None:
        issues.append(f"{where}: missing .{cls}")
        return
    zh = extract_class_span(inner, "t-zh")
    en = extract_class_span(inner, "t-en")
    if zh is None or not strip_tags(zh):
        issues.append(f"{where}: .{cls} missing non-empty .t-zh")
    if en is None:
        issues.append(f"{where}: .{cls} missing .t-en")
        return
    en_text = strip_tags(en)
    if not en_text:
        issues.append(f"{where}: .{cls} .t-en is empty")
    elif has_cjk(en_text):
        issues.append(f"{where}: .{cls} .t-en contains CJK: {en_text[:60]}")


def check_related_blocks(rel: str, text: str, issues: list[str]) -> None:
    if "related-tool-card" not in text:
        return
    open_m = re.search(r'<div\b[^>]*\bclass="([^"]*\brelated-tools\b[^"]*)"[^>]*>', text)
    if not open_m:
        issues.append(f"{rel}: related-tool-card present but no related-tools container")
        return
    classes = open_m.group(1).split()
    if "tb-bi" not in classes:
        issues.append(f"{rel}: related-tools container missing tb-bi class")
    h3_m = re.search(r'<h3\b[^>]*\bclass="[^"]*\brelated-tools-title\b[^"]*"[^>]*>(.*?)</h3>', text, re.S)
    if not h3_m:
        issues.append(f"{rel}: missing related-tools-title")
    else:
        h3_inner = h3_m.group(1)
        zh = extract_class_span(h3_inner, "t-zh")
        en = extract_class_span(h3_inner, "t-en")
        if zh is None or not strip_tags(zh):
            issues.append(f"{rel}: related-tools-title missing .t-zh")
        if en is None or not strip_tags(en):
            issues.append(f"{rel}: related-tools-title missing non-empty .t-en")
        elif has_cjk(strip_tags(en)):
            issues.append(f"{rel}: related-tools-title .t-en contains CJK")
    cards = re.findall(r'<a\b[^>]*\bclass="[^"]*\brelated-tool-card\b[^"]*"[^>]*>(.*?)</a>', text, re.S)
    if not cards:
        issues.append(f"{rel}: no related-tool-card parsed")
    for idx, card in enumerate(cards, 1):
        info = extract_class_span(card, "rt-info")
        if info is None:
            issues.append(f"{rel}: card#{idx} missing .rt-info")
            continue
        check_bilingual_span(info, "rt-name", f"{rel}: card#{idx} .rt-name", issues)
        check_bilingual_span(info, "rt-desc", f"{rel}: card#{idx} .rt-desc", issues)


def main() -> int:
    issues: list[str] = []
    keys = load_i18n_keys()

    cat_files = sorted((ROOT / "tools").glob("*/index.html"))
    files = [ROOT / f for f in TOP_FILES] + cat_files
    for path in files:
        if not path.is_file():
            issues.append(f"{path.relative_to(ROOT).as_posix()}: file missing")
            continue
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8")
        if "TOOLBOX-REDIRECT" in text or 'http-equiv="refresh"' in text:
            continue
        missing = sorted({k for k in ATTR_RE.findall(text) if not k.startswith(("{", "$")) and k not in keys})
        if missing:
            issues.append(f"{rel}: data-i18n key(s) missing from js/i18n.js: {', '.join(missing[:8])}")
        if rel.startswith("tools/"):
            check_related_blocks(rel, text, issues)

    if issues:
        print(f"FAIL: top/category English coverage audit found {len(issues)} issue(s):")
        for item in issues[:80]:
            print("  - " + item)
        if len(issues) > 80:
            print(f"  ... and {len(issues) - 80} more")
        return 1
    print(f"PASS: top/category English coverage audit ({len(files)} pages checked, "
          f"{len(cat_files)} category indexes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())