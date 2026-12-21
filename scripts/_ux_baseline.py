#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
工具页「交互形态基线测绘」（只读，不改任何文件）。

用途：为 DEV-PLAN 的「工具页功能优化 / 个性化」专项提供客观基线 ——
按分类统计每页具备的「功能模块指纹」，算出交互深度分，找出薄弱页与统一化重灾区。

判定口径（只看 <body> 之后的正文，规避 head 内联 CSS 干扰）：
  chart     : 存在 <canvas> / <svg> / class 含 chart|pie|plot|graph|gauge|bar-|spark
  table     : 存在 <table
  export    : 正文含 导出|复制|下载|保存为|export|copy|clipboard|下载图片
  persist   : 脚本含 localStorage（历史记录 / 收藏 / 记住输入）
  preset    : 正文含 示例|预设|一键填充|常见场景|preset|示例数据
  tabs      : 存在 class 含 tab|step|wizard|accordion
  compare   : 正文含 对比|方案对比|compare|对比表
  faq       : 正文含 常见问题|FAQ|答疑
  crosslink : 正文指向其他工具页（../xxx.html 或 /tools/）的链接数

输出：scripts/_ux_baseline.json + 控制台按分类聚合表（按薄弱页占比降序）
"""
import json
import os
import re
import sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, "tools")

CHART_RE = re.compile(r"<canvas|<svg|class=\"[^\"]*(chart|pie|plot|graph|gauge|spark|bar-)[^\"]*\"", re.I)
TABLE_RE = re.compile(r"<table", re.I)
EXPORT_RE = re.compile(r"导出|复制|下载|保存为|export|clipboard|download", re.I)
PERSIST_RE = re.compile(r"localStorage", re.I)
PRESET_RE = re.compile(r"示例|预设|一键填充|常见场景|preset", re.I)
TABS_RE = re.compile(r"class=\"[^\"]*(tab|step|wizard|accordion)[^\"]*\"", re.I)
COMPARE_RE = re.compile(r"对比|比较|compare", re.I)
FAQ_RE = re.compile(r"常见问题|FAQ|答疑|问与答", re.I)
INPUT_RE = re.compile(r"<(input|select|textarea)\b", re.I)
# 站内互链三种写法都算：① ../cat/slug.html ② 绝对 /tools/cat/slug.html ③ 同目录 slug.html
# ② 曾漏计：部分页的相关工具用绝对路径（如 /tools/electrical/calc-1.html），是真实内链却判无
# crosslink，虚报 23 页缺口（与 TOOLBOX-REDIRECT 同属度量口径修正，非放宽标准）。
CROSS_RE = re.compile(
    r'href="(?:(?:\.\./){1,3}(?:tools/)?[a-z0-9\-]+/[a-z0-9\-]+\.html'
    r'|/tools/[a-z0-9\-]+/[a-z0-9\-]+\.html'
    r'|(?!index\.html)[a-z0-9\-]+\.html)"',
    re.I)
# 指南页不是「工具 → 工具」导流，不计入 crosslink
GUIDE_RE = re.compile(r'guides/', re.I)
SCRIPT_RE = re.compile(r"<script\b[^>]*>(.*?)</script>", re.I | re.S)
# 相关工具卡（静态产物里是 <a class="related-tool-card">…</a>；运行时注入的是 .rt-item）。
# 卡内 rt-name / rt-desc 描述的是**别的工具**，不能算作本页功能信号。
RELATED_CARD_RE = re.compile(
    r'<a[^>]*class="[^"]*related-tool-card[^"]*"[^>]*>.*?</a>', re.I | re.S)
# 运行时能力：页面通过共享组件库 js/tool-kit.js 调用（DOM 在浏览器里才生成），
# 静态扫描看不到 <svg>/<table>/localStorage，必须按调用点记账，否则改造不计分。
TBK_CHART_RE = re.compile(r"TBKit\.chart\.", re.I)
TBK_TABLE_RE = re.compile(r"TBKit\.matrix\.table", re.I)
TBK_PERSIST_RE = re.compile(r"TBKit\.history\.", re.I)
TBK_PRESET_RE = re.compile(r"TBKit\.preset\.bar", re.I)
TBK_EXPORT_RE = re.compile(r"TBKit\.export\.|TBKit\.share\.|TBKit\.util\.exportTable", re.I)
TBK_COMPARE_RE = re.compile(r"TBKit\.history\.diffLast|TBKit\.util\.diffBox", re.I)


def scan_one(path):
    with open(path, encoding="utf-8", errors="ignore") as f:
        s = f.read()
    i = s.find("<body")
    body = s[i:] if i >= 0 else s
    # 去掉 script 块后的正文（避免 JS 字符串里的中文误判 FAQ/对比）
    scripts = "".join(SCRIPT_RE.findall(body))
    # 文本类特征（export/preset/compare/faq）必须排除「相关工具卡」的文案：
    # 卡片描述的是**别的工具**的能力，混进本页正文会让本页虚报功能。
    # 实测（2026-11-14）：jimao-3a-game.html 卡片外不存在任何「导出/下载/复制」，
    # 却因相邻卡片写「笑声音效合成器…可随机微调参数、下载」被判有 export（3 分），
    # 修正后如实回落 2 分。全站共 20 页受此影响（compare 13 / preset 6 / export 1）。
    # 注意：crosslink 仍需用完整 body（卡片链接本身就是站内互链），故只给文本类特服用 body_text。
    body_text = RELATED_CARD_RE.sub(" ", body)
    text = SCRIPT_RE.sub(" ", body_text)

    feats = {
        "chart": bool(CHART_RE.search(body) or TBK_CHART_RE.search(scripts)),
        "table": bool(TABLE_RE.search(body) or TBK_TABLE_RE.search(scripts)),
        "export": bool(EXPORT_RE.search(text) or TBK_EXPORT_RE.search(scripts)),
        "persist": bool(PERSIST_RE.search(scripts) or TBK_PERSIST_RE.search(scripts)),
        "preset": bool(PRESET_RE.search(text) or TBK_PRESET_RE.search(scripts)),
        "tabs": bool(TABS_RE.search(body)),
        "compare": bool(COMPARE_RE.search(text) or TBK_COMPARE_RE.search(scripts)),
        "faq": bool(FAQ_RE.search(text)),
    }
    cross = len(set(h for h in CROSS_RE.findall(body) if not GUIDE_RE.search(h)))
    inputs = len(INPUT_RE.findall(body))
    feats["crosslink"] = cross >= 2
    score = sum(1 for v in feats.values() if v)
    return {
        "score": score,
        "feats": feats,
        "inputs": inputs,
        "cross": cross,
        "bytes": len(s),
    }


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    only = args[0] if args else None
    slug_mode = '--slug' in sys.argv
    gate = '--gate' in sys.argv
    rows = []
    skipped_redirect = 0   # 排除的 TOOLBOX-REDIRECT 跳转壳数量（非工具页，不计交互深度）
    for ind in sorted(os.listdir(TOOLS)):
        d = os.path.join(TOOLS, ind)
        if not os.path.isdir(d):
            continue
        if only and ind != only:
            continue
        for fn in sorted(os.listdir(d)):
            if not fn.endswith(".html"):
                continue
            p = os.path.join(d, fn)
            # 跳过 URL 迁移跳转壳（<!-- TOOLBOX-REDIRECT -->，meta refresh + noindex）：
            # 它只有重定向、无工具内容，计「交互深度」会虚报大量 0/9 薄弱页（全站 92 个，
            # 集中在 fun/pets/niche/misc 等，占薄弱页 62.5%）。非工具页不计分，保持度量真实。
            with open(p, encoding="utf-8", errors="ignore") as _f:
                if "TOOLBOX-REDIRECT" in _f.read(4096):
                    skipped_redirect += 1
                    continue
            r = scan_one(p)
            r["ind"] = ind
            r["slug"] = fn[:-5]
            rows.append(r)

    by_ind = defaultdict(list)
    for r in rows:
        by_ind[r["ind"]].append(r)

    feat_names = ["chart", "table", "export", "persist", "preset", "tabs", "compare", "faq", "crosslink"]
    agg = {}
    for ind, rs in by_ind.items():
        n = len(rs)
        weak = sum(1 for r in rs if r["score"] <= 2)
        agg[ind] = {
            "n": n,
            "avg": round(sum(r["score"] for r in rs) / n, 2),
            "weak": weak,
            "weak_pct": round(weak * 100.0 / n, 1),
            "feat": {k: round(sum(1 for r in rs if r["feats"][k]) * 100.0 / n, 1) for k in feat_names},
            "avg_inputs": round(sum(r["inputs"] for r in rs) / n, 2),
        }

    total = len(rows)
    # 防空跑假绿：未扫描到页面时 .total=0 会触发除零崩溃；显式判红并给出原因
    if total == 0:
        print("❌ UX 基线未扫描到任何页面（tools 目录缺失或筛选条件失配）")
        sys.exit(1)
    allfeat = {k: round(sum(1 for r in rows if r["feats"][k]) * 100.0 / total, 1) for k in feat_names}
    out = {
        "total": total,
        "avg_score": round(sum(r["score"] for r in rows) / total, 2),
        "weak_total": sum(1 for r in rows if r["score"] <= 2),
        "all_feat_pct": allfeat,
        "by_ind": dict(sorted(agg.items(), key=lambda kv: (-kv[1]["weak"], -kv[1]["n"]))),
    }
    out_path = os.path.join(ROOT, "scripts", "_ux_baseline.json")

    # --gate：与基线快照比对，任何页分数下降即失败（门禁用法）
    if gate:
        base_path = os.path.join(ROOT, "scripts", "_ux_baseline_snapshot.json")
        if not os.path.isfile(base_path):
            print("❌ 缺少基线快照 scripts/_ux_baseline_snapshot.json（先跑一次不带 --gate 生成）")
            sys.exit(2)
        with open(base_path, encoding="utf-8") as f:
            base = json.load(f)
        base_map = {}
        for ind, a in base.get("by_ind", {}).items():
            base_map[ind] = a
        regressed = []
        for ind, b in base_map.items():
            a = agg.get(ind)
            # 基线里有的分类在当前扫描中消失，不能静默跳过（否则整类页面漏检仍报绿）
            if not a:
                regressed.append(f"{ind}: 分类页数 {b['n']} → 0（分类消失）")
                continue
            if a["n"] < b["n"]:
                regressed.append(f"{ind}: 页数 {b['n']} → {a['n']}（覆盖收缩）")
            if a["avg"] + 1e-9 < b["avg"]:
                regressed.append(f"{ind}: 均分 {b['avg']} → {a['avg']}")
            elif a["weak"] > b["weak"]:
                regressed.append(f"{ind}: 薄弱页 {b['weak']} → {a['weak']}")
        if out["total"] < base.get("total", 0):
            regressed.append(f"全站页数 {base.get('total')} → {out['total']}（覆盖收缩）")
        if out["avg_score"] + 1e-9 < base["avg_score"]:
            regressed.append(f"全站均分 {base['avg_score']} → {out['avg_score']}")
        if regressed:
            print("❌ UX 门禁失败（分数回退 / 覆盖收缩）：")
            for r in regressed[:30]:
                print("   -", r)
            sys.exit(1)
        print(f"✅ UX 门禁通过：全站均分 {base['avg_score']} → {out['avg_score']}（无回退）")
        return

    # 写入策略：单分类扫描不得污染全站基线（否则 --gate 会拿错基线比对）
    if only:
        # 单分类诊断输出写到 .workbuddy/（已 gitignore），避免污染仓库
        ux_dir = os.path.join(ROOT, ".workbuddy", "ux")
        os.makedirs(ux_dir, exist_ok=True)
        ind_path = os.path.join(ux_dir, f"baseline_{only}.json")
        with open(ind_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
    else:
        with open(out_path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)

    # --slug：输出该分类逐页薄弱清单（供批次选页）
    if slug_mode and only:
        rs = sorted(by_ind.get(only, []), key=lambda r: (r["score"], r["slug"]))
        print(f"{only}：{len(rs)} 页，逐页清单（按分数升序 = 最该先改的在前）")
        for r in rs[:200]:
            miss = [k for k, v in r["feats"].items() if not v]
            print(f"  {r['score']}/9  {r['slug']:<44} 缺：{','.join(miss)}")
        return

    print(f"总计 {total} 页，平均交互深度 {out['avg_score']}/9，薄弱页(score<=2) {out['weak_total']} 页"
          f"（另排除 {skipped_redirect} 个 TOOLBOX-REDIRECT 跳转壳：非工具页，不计交互深度）")
    print("全站功能覆盖率：", " ".join(f"{k}={v}%" for k, v in allfeat.items()))
    print()
    print(f"{'分类':<18}{'页数':>5}{'均分':>6}{'薄弱':>6}{'薄弱%':>7}{'输入数':>7}")
    for ind, a in list(out["by_ind"].items())[:40]:
        print(f"{ind:<18}{a['n']:>5}{a['avg']:>6}{a['weak']:>6}{a['weak_pct']:>7}{a['avg_inputs']:>7}")


if __name__ == "__main__":
    main()
