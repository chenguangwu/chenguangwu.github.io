#!/usr/bin/env python3
"""历史结果快照防截断门禁。

历史/导出只能保留摘要曾是全站性缺陷：每个工具页的 `__*ResText()` 统一
`return t.slice(0,80);`，用户无法从历史核对完整结果。本门禁禁止 80 字硬截断
回归；确需限制长度时使用 >= 1000 的显式上限，并在卡片中说明理由。
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BAD = re.compile(r"return\s+[A-Za-z_$][\w$]*\s*\.\s*slice\(\s*0\s*,\s*80\s*\)\s*;")


def main() -> int:
    bad = []
    for p in (ROOT / "tools").rglob("*.html"):
        s = p.read_text(encoding="utf-8", errors="ignore")
        for m in BAD.finditer(s):
            line = s.count("\n", 0, m.start()) + 1
            bad.append(f"{p.relative_to(ROOT)}:{line}")
    if bad:
        print(f"history truncation: {len(bad)} 处 80 字硬截断")
        for x in bad[:20]:
            print("  " + x)
        return 1
    print("history truncation: 0")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
