#!/usr/bin/env python3
"""表单控件可访问名称回归锁（静态 HTML 源页面）。

检查 tools/*.html、顶层页与分类索引页中的原生 input / select / textarea：
除隐藏控件（type=hidden、aria-hidden="true"、style 含 display:none、hidden 属性、
input 按钮类）外，必须至少具备以下之一：aria-label、aria-labelledby、title、
label[for=id]、包裹它的 <label>。
不依赖浏览器，剥离 <script>/<style> 与 <textarea> 内部示例文本后扫描。
2026-12-19 第1028批补齐最后 9 个漏标控件，本门禁防回归。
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

CONTROL_RE = re.compile(r"<(input|select|textarea)\b([^>]*)>", re.I)
LABEL_BLOCK_RE = re.compile(r"<label\b[^>]*>.*?</label>", re.I | re.S)
LABEL_FOR_RE = re.compile(r'<label\b[^>]*\bfor=["\']([^"\']+)["\']', re.I)
TYPE_RE = re.compile(r'\btype=["\']([^"\']*)["\']', re.I)
ID_RE = re.compile(r'\bid=["\']([^"\']+)["\']', re.I)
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


def audit_html(html: str) -> tuple[int, list[tuple[str, str, str]]]:
    src = strip_non_dom(html)
    total = 0
    issues: list[tuple[str, str, str]] = []
    for_ids = set(LABEL_FOR_RE.findall(src))
    label_ranges = [(m.start(), m.end()) for m in LABEL_BLOCK_RE.finditer(src)]
    for m in CONTROL_RE.finditer(src):
        tag = m.group(1).lower()
        attrs = m.group(2)
        total += 1
        tm = TYPE_RE.search(attrs)
        typ = tm.group(1).lower() if tm else ""
        if tag == "input" and typ in HIDDEN_INPUT_TYPES:
            continue
        if attrs_have_nonempty(attrs, "aria-label") or attrs_have_nonempty(attrs, "aria-labelledby") \
                or attrs_have_nonempty(attrs, "title"):
            continue
        if re.search(r'\baria-hidden\s*=\s*["\']true["\']', attrs, re.I):
            continue
        if re.search(r'\bhidden(?:\s|=|$)', attrs, re.I):
            continue
        if re.search(r"display\s*:\s*none", attrs, re.I):
            continue
        idm = ID_RE.search(attrs)
        if idm and idm.group(1) in for_ids:
            continue
        if any(a <= m.start() < b for a, b in label_ranges):
            continue
        issues.append((tag, typ, (idm.group(1) if idm else "")))
    return total, issues


def main() -> int:
    files = [ROOT / f for f in TOP_FILES] + sorted((ROOT / "tools").glob("*/*.html")) + sorted((ROOT / "tools").glob("*/index.html"))
    seen: set[Path] = set()
    unique_files = []
    for p in files:
        if p not in seen:
            seen.add(p)
            unique_files.append(p)

    total_controls = 0
    all_issues: list[str] = []
    for path in unique_files:
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8")
        if "TOOLBOX-REDIRECT" in text:
            continue
        total, issues = audit_html(text)
        total_controls += total
        for tag, typ, cid in issues:
            desc = tag + (f'[type="{typ}"]' if typ else "") + (f"#{cid}" if cid else "")
            all_issues.append(f"{rel}: {desc} has no accessible name")

    if all_issues:
        print(f"FAIL: form control a11y audit found {len(all_issues)} unnamed control(s):")
        for item in all_issues[:80]:
            print("  - " + item)
        return 1
    print(f"PASS: form control a11y audit ({total_controls} controls across {len(unique_files)} pages)")
    return 0


if __name__ == "__main__":
    sys.exit(main())