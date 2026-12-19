#!/usr/bin/env python3
"""可访问名称回归锁（静态 HTML 源页面）。

覆盖 tools/*.html、顶层页与分类索引页中的关键交互与媒体元素：
1. 原生 input / select / textarea：除隐藏控件（type=hidden、aria-hidden="true"、
   style 含 display:none、hidden 属性、input 按钮类）外，必须至少具备以下之一：
   aria-label、aria-labelledby、title、label[for=id]、包裹它的 <label>。
2. <img> 必须带 alt 属性（alt="" 表示装饰图，合法）。
3. <button> 与 <a>：必须有可访问名称（文本、aria-label、aria-labelledby、title
   或内部带非空 alt 的图片）；隐藏元素豁免。
不依赖浏览器，剥离 <script>/<style> 与 <textarea> 内部示例文本后扫描。
2026-12-19 第1028批补齐表单控件最后 9 个漏标，第1030批扩展图片/按钮/链接检查。
"""
from __future__ import annotations

import html as html_lib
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

CONTROL_RE = re.compile(r"<(input|select|textarea)\b([^>]*)>", re.I)
LABEL_BLOCK_RE = re.compile(r"<label\b[^>]*>.*?</label>", re.I | re.S)
LABEL_FOR_RE = re.compile(r'<label\b[^>]*\bfor=["\']([^"\']+)["\']', re.I)
LABEL_FOR_ATTR_RE = re.compile(r'<label\b[^>]*>', re.I)
ARIA_REF_RE = re.compile(r'\baria-(labelledby|describedby)\s*=\s*["\']([^"\']+)["\']', re.I)
TYPE_RE = re.compile(r'\btype=["\']([^"\']*)["\']', re.I)
ID_RE = re.compile(r'\bid=["\']([^"\']+)["\']', re.I)
IMG_RE = re.compile(r"<img\b([^>]*)>", re.I)
BUTTON_RE = re.compile(r"<button\b([^>]*)>(.*?)</button>", re.I | re.S)
ANCHOR_RE = re.compile(r"<a\b([^>]*)>(.*?)</a>", re.I | re.S)
TAG_RE = re.compile(r"<[^>]+>")
IMG_ALT_RE = re.compile(r'<img\b[^>]*\balt\s*=\s*["\'][^"\']+["\']', re.I)
HIDDEN_INPUT_TYPES = {"hidden", "button", "submit", "reset", "image"}


def strip_non_dom(html: str) -> str:
    html = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", "", html, flags=re.I | re.S)
    # 保留 <textarea ...> 开标签，丢弃其文本内容（其中可能出现示例 <input>）。
    html = re.sub(
        r"(<textarea\b[^>]*>).*?(</textarea>)",
        r"\1\2",
        html,
        flags=re.I | re.S,
    )
    return html


def attrs_have_nonempty(attrs: str, name: str) -> bool:
    return bool(re.search(r'\b' + re.escape(name) + r'\s*=\s*["\'][^"\']+["\']', attrs, re.I))


def is_hidden_attr(attrs: str) -> bool:
    return bool(
        re.search(r'\baria-hidden\s*=\s*["\']true["\']', attrs, re.I)
        or re.search(r"\bhidden(?:\s|=|$)", attrs, re.I)
        or re.search(r"display\s*:\s*none", attrs, re.I)
    )


def accessible_text_name(attrs: str, inner: str) -> bool:
    if attrs_have_nonempty(attrs, "aria-label") or attrs_have_nonempty(attrs, "aria-labelledby") \
            or attrs_have_nonempty(attrs, "title"):
        return True
    text = html_lib.unescape(TAG_RE.sub("", inner)).strip()
    if text:
        return True
    return bool(IMG_ALT_RE.search(inner))


def audit_html(html: str) -> tuple[dict[str, int], list[tuple[str, str]]]:
    src = strip_non_dom(html)
    counts = {"controls": 0, "images": 0, "buttons": 0, "anchors": 0}
    issues: list[tuple[str, str]] = []

    for_ids = set(LABEL_FOR_RE.findall(src))
    all_ids = set(ID_RE.findall(src))
    # 动态 ID 引用（字符串拼接/JS 运行时生成）在静态 HTML 中无法解析，只检查纯静态引用。
    for m in ARIA_REF_RE.finditer(src):
        attr, value = m.group(1), m.group(2)
        for ref in value.split():
            if ref not in all_ids:
                issues.append((f'aria-{attr}="{value}"', f'references missing id #{ref}'))
    for m in LABEL_FOR_ATTR_RE.finditer(src):
        fm = re.search(r'\bfor\s*=\s*["\']([^"\']+)["\']', m.group(0), re.I)
        if fm and fm.group(1) not in all_ids:
            issues.append((f"label[for={fm.group(1)}]", "references missing control id"))
    label_ranges = [(m.start(), m.end()) for m in LABEL_BLOCK_RE.finditer(src)]
    for m in CONTROL_RE.finditer(src):
        tag = m.group(1).lower()
        attrs = m.group(2)
        counts["controls"] += 1
        tm = TYPE_RE.search(attrs)
        typ = tm.group(1).lower() if tm else ""
        if tag == "input" and typ in HIDDEN_INPUT_TYPES:
            continue
        if attrs_have_nonempty(attrs, "aria-label") or attrs_have_nonempty(attrs, "aria-labelledby") \
                or attrs_have_nonempty(attrs, "title"):
            continue
        if is_hidden_attr(attrs):
            continue
        idm = ID_RE.search(attrs)
        if idm and idm.group(1) in for_ids:
            continue
        if any(a <= m.start() < b for a, b in label_ranges):
            continue
        desc = tag + (f'[type="{typ}"]' if typ else "") + (f"#{idm.group(1)}" if idm else "")
        issues.append((desc, "has no accessible name"))

    for m in IMG_RE.finditer(src):
        attrs = m.group(1)
        counts["images"] += 1
        if not re.search(r"\balt\s*=", attrs, re.I):
            issues.append((m.group(0)[:100], "missing alt attribute"))

    for m in BUTTON_RE.finditer(src):
        attrs, inner = m.group(1), m.group(2)
        counts["buttons"] += 1
        if is_hidden_attr(attrs):
            continue
        if not accessible_text_name(attrs, inner):
            idm = ID_RE.search(attrs)
            issues.append(("button" + (f"#{idm.group(1)}" if idm else ""), "has no accessible name"))

    for m in ANCHOR_RE.finditer(src):
        attrs, inner = m.group(1), m.group(2)
        counts["anchors"] += 1
        if is_hidden_attr(attrs):
            continue
        # 无 href 且无文本的 <a id="x"></a> 仅作页内锚点占位，不算交互链接。
        if not re.search(r"\bhref\s*=", attrs, re.I) and not TAG_RE.sub("", inner).strip():
            continue
        if not accessible_text_name(attrs, inner):
            idm = ID_RE.search(attrs)
            issues.append(("a" + (f"#{idm.group(1)}" if idm else ""), "has no accessible name"))

    return counts, issues


def main() -> int:
    files = [ROOT / f for f in TOP_FILES] + sorted((ROOT / "tools").glob("*/*.html")) + sorted((ROOT / "tools").glob("*/index.html"))
    seen: set[Path] = set()
    unique_files = []
    for p in files:
        if p not in seen:
            seen.add(p)
            unique_files.append(p)

    totals = {"controls": 0, "images": 0, "buttons": 0, "anchors": 0}
    all_issues: list[str] = []
    for path in unique_files:
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8")
        if "TOOLBOX-REDIRECT" in text:
            continue
        counts, issues = audit_html(text)
        for k in totals:
            totals[k] += counts[k]
        for desc, reason in issues:
            all_issues.append(f"{rel}: {desc} {reason}")

    if all_issues:
        print(f"FAIL: interactive a11y audit found {len(all_issues)} issue(s):")
        for item in all_issues[:80]:
            print("  - " + item)
        return 1
    print(
        "PASS: interactive a11y audit "
        f"({totals['controls']} controls, {totals['images']} images, "
        f"{totals['buttons']} buttons, {totals['anchors']} anchors across {len(unique_files)} pages)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())