#!/usr/bin/env python3
"""Build gate: run _build.py and assert it leaves tracked files unchanged.

This catches committed build artifacts that are stale relative to their source
(tools pages/rt-desc, SW version stamp, sitemap/index JSON, etc.) without
requiring a second build: snapshot tracked file hashes before the build and
compare after it. If a developer has already rebuilt locally the gate is a
no-op; on a clean CI checkout any drift fails here immediately.
"""
from __future__ import annotations

import hashlib
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def snapshot():
    out = {}
    raw = subprocess.check_output(["git", "ls-files", "-z"], cwd=str(ROOT))
    for name in raw.split(b"\0"):
        if not name:
            continue
        rel = name.decode("utf-8", "surrogateescape")
        p = ROOT / rel
        if p.is_file():
            out[rel] = hashlib.sha1(p.read_bytes()).hexdigest()
    return out


def main() -> int:
    try:
        before = snapshot()
    except Exception as exc:
        print(f"[build-idempotent] cannot snapshot tracked files: {exc}", file=sys.stderr)
        return 1
    proc = subprocess.run([sys.executable, str(ROOT / "_build.py")], cwd=str(ROOT))
    if proc.returncode != 0:
        print(f"[build-idempotent] _build.py failed with exit code {proc.returncode}", file=sys.stderr)
        return proc.returncode
    try:
        after = snapshot()
    except Exception as exc:
        print(f"[build-idempotent] cannot re-snapshot tracked files: {exc}", file=sys.stderr)
        return 1
    changed = sorted(k for k in set(before) | set(after) if before.get(k) != after.get(k))
    if changed:
        print(f"[build-idempotent] _build.py changed {len(changed)} tracked file(s); rebuild products are not in sync:")
        for k in changed[:40]:
            print("  -", k)
        if len(changed) > 40:
            print(f"  ... and {len(changed) - 40} more")
        print("[build-idempotent] Commit the regenerated artifacts together with their source changes.")
        return 1
    print("[build-idempotent] OK: build left tracked workspace unchanged")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
