#!/usr/bin/env python3
"""统一修复历史快照/导出结果只保留 80 字摘要的系统性问题。

用法：
  python3 scripts/fix_history_truncation.py          # 只统计，不改文件
  python3 scripts/fix_history_truncation.py --apply  # 实际改写

判据：仅替换历史渲染函数里 `return <var>.slice(0,80);`（可含空格）为 2000 字上限。
不触碰输入校验、CSV 列、展示格式等其他 slice 调用。
"""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATTERN = re.compile(r"return\s+([A-Za-z_$][\w$]*)\s*\.\s*slice\(\s*0\s*,\s*80\s*\)\s*;")
REPLACEMENT = r"return \1.slice(0, 2000);\n"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()
    changed, hits = [], 0
    for p in sorted((ROOT / "tools").rglob("*.html")):
        s = p.read_text(encoding="utf-8", errors="ignore")
        n = len(PATTERN.findall(s))
        if not n:
            continue
        hits += n
        changed.append((p, n))
        if args.apply:
            p.write_text(PATTERN.sub(REPLACEMENT, s), encoding="utf-8")
    print(f"pages={len(changed)} replacements={hits} mode={'apply' if args.apply else 'dry-run'}")
    for p, n in changed[:10]:
        print(f"  {p.relative_to(ROOT)} x{n}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
