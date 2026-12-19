#!/usr/bin/env python3
"""行尾门禁：仓库内所有受版本控制的文本文件在**工作区**必须是 LF。

背景（2026-12-19 第 1017 批 CI 实案）：
  仓库 .gitattributes 为 `* text=auto eol=lf`，git 对象里恒为 LF；但 Windows
  本地若被脚本（PowerShell Set-Content / node 默认 / Python open(...,'w')）
  写成 CRLF，`git status` 因 clean 过滤器归一而显示"干净"，提交后 CI 检出的
  是 LF。此前 `_build.py::compute_sw_build()` 按原始字节哈希，导致本地算出的
  SW 版本戳与 CI 不一致 → 推上去后 `gate_build_idempotent` 必红。
  compute_sw_build 现已按 CRLF→LF 归一后哈希（版本戳与行尾无关），本门禁
  则守住"工作区不得出现 CRLF 文本"，从源头阻断该类污染。

豁免：.bat/.cmd（.gitattributes 明确 eol=crlf）、二进制扩展名。
跳过 zh-tw/（构建产物）、node_modules/（依赖）。
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

BINARY_EXT = {
    '.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.bmp', '.avif',
    '.woff', '.woff2', '.ttf', '.otf', '.eot', '.wasm', '.pdf', '.zip',
    '.gz', '.tgz', '.mp3', '.mp4', '.webm', '.ogg', '.wav',
}
CRLF_ALLOWED_EXT = {'.bat', '.cmd'}
SKIP_PREFIXES = ('zh-tw/', 'node_modules/')


def main() -> int:
    try:
        raw = subprocess.check_output(
            ['git', 'ls-files', '-z'], cwd=str(ROOT), stderr=subprocess.STDOUT)
    except Exception as exc:  # noqa: BLE001
        print('audit_line_endings: git ls-files 失败: %s' % exc)
        return 1
    files = [n.decode('utf-8') for n in raw.split(b'\0') if n]
    bad: list[tuple[str, int]] = []
    for rel in files:
        if rel.startswith(SKIP_PREFIXES):
            continue
        ext = Path(rel).suffix.lower()
        if ext in BINARY_EXT or ext in CRLF_ALLOWED_EXT:
            continue
        p = ROOT / rel
        if not p.is_file():
            continue
        try:
            data = p.read_bytes()
        except OSError:
            continue
        n = data.count(b'\r\n')
        if n:
            bad.append((rel, n))
    if bad:
        print('audit_line_endings: 发现 %d 个工作区文本文件含 CRLF（应为 LF）:' % len(bad))
        for rel, n in bad[:40]:
            print('  - %s (%d 处 CRLF)' % (rel, n))
        if len(bad) > 40:
            print('  ... 另有 %d 个' % (len(bad) - 40))
        print('修复: 将上述文件重写为 LF（git 对象本身为 LF，重写后 git 无差异）')
        return 1
    print('audit_line_endings: OK（%d 个受控文本文件均为 LF）' % len(files))
    return 0


if __name__ == '__main__':
    sys.exit(main())