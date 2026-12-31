#!/usr/bin/env python3
"""全站工具页隐私缓存门禁：所有工具页 <body> 必须带 data-no-persist。

背景：2026-12 隐私缓存治理确认通用 input 缓存可能把敏感输入写入
localStorage，并为全站工具页统一加上 data-no-persist。本脚本防止
后续新增工具页漏加该属性造成回归。
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools"
BODY_RE = re.compile(r"<body\b[^>]*>", re.IGNORECASE)


def main() -> int:
    total = 0
    missing: list[str] = []
    for p in sorted(TOOLS.rglob("*.html")):
        if p.name == "index.html":
            continue
        total += 1
        text = p.read_text(encoding="utf-8")
        m = BODY_RE.search(text)
        if not m or "data-no-persist" not in m.group(0):
            missing.append(str(p.relative_to(ROOT)).replace("\\", "/"))
    print(f"data-no-persist audit: {total - len(missing)}/{total} tool pages covered")
    if missing:
        print(f"FAIL: {len(missing)} tool page(s) missing data-no-persist:", file=sys.stderr)
        for rel in missing[:80]:
            print(f"  - {rel}", file=sys.stderr)
        if len(missing) > 80:
            print(f"  ... and {len(missing) - 80} more", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
