#!/usr/bin/env python3
"""幂等修补热力学分片深度解析数据源（content_deepdive.json）。
按 title（示例）/ q（FAQ）匹配条目改 body 或 a；不改结构、不重排键序。
indent=1 与仓库规范一致。
"""
import json, collections, io, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "i18n", "tools", "content_deepdive.json")

# slug -> {"examples": [(title, body), ...], "faqs": [(q, a), ...]}
UPDATES = {
    "thermodynamics/diesel-efficiency": {
        "examples": [
            ("压缩比 18 截止比 2",
             "r=18, ρ=2, γ=1.4：η=1−(1/18^0.4)·(2^1.4−1)/(1.4×(2−1))≈1−0.315×1.171≈0.632=63.2%。"),
            ("增大压缩比",
             "ρ、γ 不变，r 18→22：η 由约 63.2% 升至约 66.0%。"),
        ],
    },
    "thermodynamics/ideal-gas-pressure": {
        "examples": [
            ("1mol 标准态",
             "n=1, T=273.15 K, V=22.414 L, R=8.314 kPa·L/(mol·K)：P=1×8.314×273.15/22.414≈101.3 kPa（≈1.013×10⁵ Pa）。"),
        ],
        "faqs": [
            ("V 单位？",
             "本页输入体积以 L 计，R=8.314 kPa·L/(mol·K)，输出为绝对压强 kPa（×1000 换算 Pa）；若改用 m³ 的 SI 口径，R=8.314 J/(mol·K)，P 单位为 Pa，两种口径不可混用。"),
        ],
    },
    "thermodynamics/thermal-resistance-series": {
        "examples": [
            ("保温层+金属层",
             "L1=0.1, k1=0.04, L2=0.2, k2=1.0, A=1：R1=0.1/(0.04×1)=2.5, R2=0.2/(1×1)=0.2, R_tot=2.7 K/W。"),
            ("加厚保温",
             "L1 0.1→0.2：R_tot=5.2 K/W，同温差下热流约为原来的 2.7/5.2≈0.52（接近减半）。"),
        ],
    },
}


def main():
    with io.open(PATH, encoding="utf-8") as f:
        d = json.load(f, object_pairs_hook=collections.OrderedDict)
    for slug, patch in UPDATES.items():
        entry = d.get(slug)
        if not entry:
            print("MISSING", slug, file=sys.stderr)
            continue
        for title, body in patch.get("examples", []):
            for e in entry.get("examples", []):
                if e.get("title") == title:
                    e["body"] = body
        for q, a in patch.get("faqs", []):
            for f in entry.get("faqs", []):
                if f.get("q") == q:
                    f["a"] = a
    with io.open(PATH, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("patched", len(UPDATES), "entries")


if __name__ == "__main__":
    main()
