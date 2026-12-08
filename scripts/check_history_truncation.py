#!/usr/bin/env python3
"""历史快照防截断门禁。

历史/导出只能保留摘要曾是全站性缺陷：结果被 80 字硬截断、输入快照只留前 12 个
字段，用户无法从历史核对完整参数与输出。本门禁同时禁止两类回归；确需限制时
使用 >= 1000 的显式上限，并在卡片中说明理由。
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BAD = re.compile(r"return\s+[A-Za-z_$][\w$]*\s*\.\s*slice\(\s*0\s*,\s*80\s*\)\s*;")
CAPN = re.compile(r"if\s*\(\s*keys\.length\s*>\s*\d+\s*\)\s*keys\s*=\s*keys\.slice\(\s*0\s*,\s*\d+\s*\)\s*;")
# 结果文本常以括号包裹后接 .slice(0,80)，旧门禁只认“变量.slice(0,80)”会漏掉
RET80 = re.compile(r"return\s+[^\n;]*\.slice\(\s*0\s*,\s*80\s*\)")
RES80 = re.compile(r"\bresult\s*:\s*[^\n;]*\.slice\(\s*0\s*,\s*80\s*\)")
# 历史对象的 input 会用于回填输入框，存前 100/200 字会让长文本回放被截断
IN100 = re.compile(r"\binput\s*:\s*[A-Za-z_$][\w$]*\.substring\(\s*0\s*,\s*(?:100|200)\s*\)")
# 历史 output 与 input 同理：快照要能完整还原本次结果，不能只留前 100/200 字
OUT100 = re.compile(r"\boutput\s*:\s*[A-Za-z_$][\w$]*\.substring\(\s*0\s*,\s*(?:100|200)\s*\)")


def main() -> int:
    bad = []
    for p in (ROOT / "tools").rglob("*.html"):
        s = p.read_text(encoding="utf-8", errors="ignore")
        for label, pattern in (("result80", BAD), ("ret80", RET80), ("res80", RES80), ("inputcap", CAPN), ("inputcap2", IN100), ("outputcap", OUT100)):
            for m in pattern.finditer(s):
                line = s.count("\n", 0, m.start()) + 1
                bad.append(f"{p.relative_to(ROOT)}:{line} [{label}]")
    if bad:
        print(f"history truncation: {len(bad)} 处历史硬截断")
        for x in bad[:20]:
            print("  " + x)
        return 1
    print("history truncation: 0")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
