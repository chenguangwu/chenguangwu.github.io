#!/usr/bin/env python3
"""统一修复历史快照/导出只保留摘要的系统性问题。

用法：
  python3 scripts/fix_history_truncation.py          # 只统计，不改文件
  python3 scripts/fix_history_truncation.py --apply  # 实际改写

两类判据：
  1. 历史结果 `return <var>.slice(0,80);` → 2,000 字上限；
  2. 历史输入 `if(keys.length>12) keys=keys.slice(0,12);` → 删除 12 字段硬上限。
不触碰输入校验、CSV 列、展示格式等其他 slice 调用。
"""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERN = re.compile(r"return\s+([A-Za-z_$][\w$]*)\s*\.\s*slice\(\s*0\s*,\s*80\s*\)\s*;")
REPLACEMENT = r"return \1.slice(0, 2000);"
CAPN = re.compile(r"^\s*if\s*\(\s*keys\.length\s*>\s*\d+\s*\)\s*keys\s*=\s*keys\.slice\(\s*0\s*,\s*\d+\s*\)\s*;\n", re.M)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    changed, hits = [], 0
    for p in sorted((ROOT / "tools").rglob("*.html")):
        s = p.read_text(encoding="utf-8", errors="ignore")
        n80 = len(PATTERN.findall(s))
        ncap = len(CAPN.findall(s))
        if not n80 and not ncap:
            continue
        hits += n80 + ncap
        changed.append((p, n80, ncap))
        if args.apply:
            s = PATTERN.sub(REPLACEMENT, s)
            s = CAPN.sub("", s)
            p.write_text(s, encoding="utf-8")
    print(f"pages={len(changed)} replacements={hits} mode={'apply' if args.apply else 'dry-run'}")
    for p, n80, ncap in changed[:10]:
        print(f"  {p.relative_to(ROOT)} out80={n80} capn={ncap}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
