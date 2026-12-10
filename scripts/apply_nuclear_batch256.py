#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第256批（nuclear）幂等修复脚本。

覆盖 plan/复核失败/ 下 15 张核物理复核失败卡的共性缺陷：
1) 历史回放调用 calcTool() 会再写一条历史（16 页统一加 __nuSilent 静默标记）；
2) 语言切换只重绘情景图/表，主结果与明细仍保留旧语言（同上，切换时静默重算主区）；
3) 情景 sweep 用 num() 把空值当 0，主区报错后仍以零值重绘（改为按原始字符串判空）；
4) 情景对微小非零值预先取整导致显示为 0（图表现用未舍入值，表格自适应精度）；
5) survival-probability 衰变概率用 1-P 计算在 λt≪1 时归零（改用 -expm1）；
6) q-value 辅助表只判有限、不判正质量，负质量仍进明细与历史。

跑法：python scripts/apply_nuclear_batch256.py
全部替换均带断言，重复运行安全（已打过标记的批次会跳过）。
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUC = os.path.join(ROOT, "tools", "nuclear")

MARK = "__nuSilent"  # 本批统一标记

PAGES = [
    "mean-life", "nuclear-radius", "specific-activity", "radioactive-decay",
    "activity-decay", "mass-defect", "q-value", "reaction-rate",
    "binding-energy-per-nucleon", "gamma-attenuation", "absorbed-dose",
    "effective-halflife", "half-life-from-activity-nuclei",
    "activity-from-halflife", "survival-probability", "dose-equivalent",
]


def read(name):
    with io.open(os.path.join(NUC, name + ".html"), "r", encoding="utf-8") as f:
        return f.read()


def write(name, text):
    with io.open(os.path.join(NUC, name + ".html"), "w", encoding="utf-8", newline="") as f:
        f.write(text)


def rep(s, old, new, tag):
    assert old in s, "未找到锚点: " + tag
    return s.replace(old, new, 1)


def apply_universal(name):
    """历史回放不重复记录 + 语言切换静默重算主区。"""
    s = read(name)
    if "window.%s" % MARK in s and "__nuReplayGuard" in s:
        return 0
    n = 0
    if "if(!window.%s)TBKit.history.record({" % MARK not in s:
        cnt = s.count("TBKit.history.record({")
        assert cnt >= 1, name + " 没有 history.record"
        s = s.replace("TBKit.history.record({", "if(!window.%s)TBKit.history.record({" % MARK)
        n += cnt

    # 回放回调：置静默标记后重算，结束后复位
    pat = re.compile(r"TBKit\.history\.mount\('#([A-Za-z0-9_]+)',function\(rec\)\{ ?(__[A-Za-z0-9_]+)\(rec\); calcTool\(\); \}\);")

    def _mount(m):
        return ("TBKit.history.mount('#%s',function(rec){ window.%s=true; try{ %s(rec); calcTool(); } "
                "finally { window.%s=false; } }); /* __nuReplayGuard */" % (m.group(1), MARK, m.group(2), MARK))

    s, k = pat.subn(_mount, s)
    assert k >= 1, name + " 回放回调未匹配"
    n += k

    # 语言切换：先静默重算主区（结果与明细语言跟随），再重绘情景
    old_lang = "document.addEventListener('toolbox:langchange',function(){"
    if "toolbox:langchange',function(){try{window.%s=true;calcTool();}" % MARK not in s:
        assert old_lang in s, name + " 无 langchange 监听"
        s = s.replace(
            old_lang,
            "document.addEventListener('toolbox:langchange',function(){try{window.%s=true;calcTool();}catch(e){}finally{window.%s=false;}" % (MARK, MARK),
            1,
        )
        n += 1
    write(name, s)
    return n


def main():
    total = 0
    for p in PAGES:
        total += apply_universal(p)
    print("universal patches:", total)

    # ---- reaction-rate：情景按原始输入判空 ----
    s = read("reaction-rate")
    if "BATCH256" not in s:
        s = rep(s,
                "function __rrSweep(){\n  var F0=num('F'), s=num('s'), N=num('N');",
                "function __rrSweep(){\n  // BATCH256: num() 把空值当 0，清空 F/σ/N 后主区报缺失而情景仍以 0 重绘；先按原始字符串判空。\n"
                "  if(__nuclearRaw('F')===''||__nuclearRaw('s')===''||__nuclearRaw('N')==='')return null;\n"
                "  var F0=num('F'), s=num('s'), N=num('N');",
                "rr raw")
        write("reaction-rate", s)

    # ---- absorbed-dose：情景按原始输入判空 ----
    s = read("absorbed-dose")
    if "BATCH256" not in s:
        s = rep(s,
                "function __adSweep(){\n  var E=num('E'), m=num('m');",
                "function __adSweep(){\n  // BATCH256: 空能量经 num() 变 0，主区提示填写而情景仍画零剂量；按原始字符串判空。\n"
                "  var _eE=document.getElementById('E'), _eM=document.getElementById('m');\n"
                "  if(!_eE||!_eM||String(_eE.value).trim()===''||String(_eM.value).trim()==='')return null;\n"
                "  var E=num('E'), m=num('m');",
                "ad raw")
        write("absorbed-dose", s)

    # ---- gamma-attenuation：情景按原始输入判空 ----
    s = read("gamma-attenuation")
    if "BATCH256" not in s:
        s = rep(s,
                "function __gaSweep(){\n  var I0=num('I0'), mu=num('mu'), x=num('x');",
                "function __gaSweep(){\n  // BATCH256: 空 μ/厚度经 num() 变 0 时情景仍是「无衰减」平坦线，与主区缺失提示不一致。\n"
                "  var _eI=document.getElementById('I0'), _eMu=document.getElementById('mu'), _eX=document.getElementById('x');\n"
                "  if(!_eI||!_eMu||!_eX||String(_eI.value).trim()===''||String(_eMu.value).trim()===''||String(_eX.value).trim()==='')return null;\n"
                "  var I0=num('I0'), mu=num('mu'), x=num('x');",
                "ga raw")
        write("gamma-attenuation", s)

    # ---- activity-from-halflife：情景按原始输入判空（合法 0 核数保留）----
    s = read("activity-from-halflife")
    if "BATCH256" not in s:
        s = rep(s,
                "function __afhSweep(){\n  var th=num('th'), N=num('N');",
                "function __afhSweep(){\n  // BATCH256: 空 N 经 num() 变 0，主区要求填写而情景按零核数出零活度；按原始字符串判空。\n"
                "  if(__nuclearRaw('th')===''||__nuclearRaw('N')==='')return null;\n"
                "  var th=num('th'), N=num('N');",
                "afh raw")
        write("activity-from-halflife", s)

    # ---- effective-halflife：横轴/表格自适应精度（0.001 天不再显示 0.0）----
    s = read("effective-halflife")
    if "BATCH256" not in s:
        s = rep(s,
                "function __ehFmt(v){var a=Math.abs(v);return (a>0&&a<1)?v.toExponential(3):v.toFixed(3);}",
                "function __ehFmt(v){var a=Math.abs(v);return (a>0&&a<1)?v.toExponential(3):v.toFixed(3);}\n"
                "// BATCH256: 情景横轴原固定 1 位小数，tb=0.001 天时多行非零值显示为 0.0。\n"
                "var __ehLab = function(v){var a=Math.abs(v);if(v===0)return '0';if(a<0.01)return v.toExponential(2);if(a<1)return v.toFixed(3);if(a<1000)return v.toFixed(1);return v.toExponential(2);}",
                "eh fmt helper")
        cnt = s.count("(Math.round(bb*10)/10).toFixed(1)")
        assert cnt == 2, "eh label count %d" % cnt
        s = s.replace("(Math.round(bb*10)/10).toFixed(1)", "__ehLab(bb)")
        write("effective-halflife", s)

    # ---- half-life-from-activity-nuclei：年/天自适应（1.5 年不再四舍五入成 2）----
    s = read("half-life-from-activity-nuclei")
    if "BATCH256" not in s:
        s = rep(s,
                "function __hlanFmt(v){var a=Math.abs(v);return (a>0&&a<1)?v.toExponential(3):v.toFixed(0);}",
                "// BATCH256: 原实现 >=1 时 toFixed(0)，1.5 年显示 2、大数精度丢失；统一自适应。\n"
                "function __hlanFmt(v){var a=Math.abs(v);if(v===0)return '0';if(a<0.01||a>=1e6)return v.toExponential(3);if(a<1)return v.toFixed(3);return v.toFixed(a<1000?2:0);}",
                "hlan fmt")
        write("half-life-from-activity-nuclei", s)

    # ---- survival-probability：衰变概率用 -expm1，图表/表格保留未舍入值 ----
    s = read("survival-probability")
    if "BATCH256" not in s:
        s = rep(s,
                "function __survivalHalf(lam){",
                "// BATCH256: 1-P 在 λt≪1 时因双精度 P=1 而归零；衰变概率改用 -expm1(-λt)。\n"
                "var __spFmt = function(v){var a=Math.abs(v);if(v===0)return '0';if(a<1e-4||a>=1e6)return v.toExponential(4);return String(Math.round(v*1e6)/1e6);}\n"
                "function __survivalHalf(lam){",
                "sp fmt")
        s = rep(s,
                "                [(1-P).toFixed(6), '衰变概率'],",
                "                [__spFmt(-Math.expm1(-lam*t)), '衰变概率'],",
                "sp main decay")
        s = rep(s,
                "            ['衰变概率', (1-P).toFixed(6)],",
                "            ['衰变概率', __spFmt(-Math.expm1(-lam*t))],",
                "sp extras decay")
        s = rep(s,
                "    dP.push(Math.round(P*10000)/10000);\n"
                "    rows.push([t.toExponential(2),(Math.round(P*10000)/10000).toFixed(4),(Math.round((1-P)*10000)/10000).toFixed(4)]);",
                "    dP.push(P);\n"
                "    rows.push([t.toExponential(2), __spFmt(P), __spFmt(-Math.expm1(-lam*t))]);",
                "sp sweep rows")
        s = mul_clear(s, "spChart", "__spSweep")
        s = mul_clear(s, "spTable", "__spSweep")
        write("survival-probability", s)

    # ---- dose-equivalent：情景保留未舍入 H，无效时清空 ----
    s = read("dose-equivalent")
    if "BATCH256" not in s:
        s = rep(s,
                "function __deSweep(){\n  var D=num('D'), Q=num('Q');",
                "function __deSweep(){\n"
                "  // BATCH256: 空值经 num() 变 0 会画出零剂量情景；H 原被预先取整丢失微小值。\n"
                "  if(__nuclearRaw('D')===''||__nuclearRaw('Q')==='')return null;\n"
                "  var D=num('D'), Q=num('Q');",
                "de raw")
        s = rep(s,
                "function __deSweep(){",
                "var __deFmt = function(v){var a=Math.abs(v);if(v===0)return '0';if(a<0.01||a>=1e6)return v.toExponential(3);return String(Math.round(v*1e6)/1e6);}\n"
                "function __deSweep(){",
                "de fmt")
        s = rep(s,
                "    d1.push(Math.round(H*100)/100); d2.push(Math.round(H*1000*10)/10);\n"
                "    rows.push([String(q), (Math.round(H*100)/100).toFixed(2), (Math.round(H*1000*10)/10).toFixed(1), (Math.round(H*100*10)/10).toFixed(1)]);",
                "    d1.push(H); d2.push(H*1000);\n"
                "    rows.push([String(q), __deFmt(H), __deFmt(H*1000), __deFmt(H*100)]);",
                "de sweep rows")
        s = mul_clear(s, "deChart", "__deSweep")
        s = mul_clear(s, "deTable", "__deSweep")
        write("dose-equivalent", s)

    # ---- mass-defect：情景保留未舍入 Δm 与结合能 ----
    s = read("mass-defect")
    if "BATCH256" not in s:
        s = rep(s,
                "    dDm.push(Math.round(dm*1e6)/1e6); dE.push(Math.round(E*1000)/1000);\n"
                "    rows.push([(Math.round(M*10000)/10000).toFixed(4),(Math.round(dm*1e6)/1e6).toFixed(6),(Math.round(E*1000)/1000).toFixed(3)]);",
                "    dDm.push(dm); dE.push(E);\n"
                "    rows.push([__mdFmt(M,4), __mdFmt(dm,6), __mdFmt(E,3)]);",
                "md sweep rows")
        s = rep(s,
                "function __mdSweep(){",
                "// BATCH256: Δm/结合能原按 1e-6、1e-3 预先取整，微小非零亏损会画成 0。\n"
                "var __mdFmt = function(v,dec){var a=Math.abs(v);if(v===0)return '0';if(a>0&&a<Math.pow(10,-dec))return v.toExponential(3);return v.toFixed(dec);}\n"
                "function __mdSweep(){",
                "md fmt")
        s = mul_clear(s, "mdChart", "__mdSweep")
        s = mul_clear(s, "mdTable", "__mdSweep")
        write("mass-defect", s)

    # ---- q-value：辅助表/历史拒绝非正质量；情景保留未舍入 Q ----
    s = read("q-value")
    if "BATCH256" not in s:
        s = rep(s,
                "    if (!isFinite(__q_valueNum('mi')) || !isFinite(__q_valueNum('mf'))) return;",
                "    // BATCH256: 主区要求质量 > 0，辅助表原只判有限；负/零质量仍会进明细与历史。\n"
                "    if (!isFinite(__q_valueNum('mi')) || !isFinite(__q_valueNum('mf')) || __q_valueNum('mi') <= 0 || __q_valueNum('mf') <= 0) return;",
                "qv extras valid")
        s = rep(s,
                "function __qvSweep(){",
                "// BATCH256: 空值经 num() 变 0 会画零 Q 情景；Q 原取整到 1e-3。\n"
                "var __qvFmt = function(v){var a=Math.abs(v);if(v===0)return '0';if(a<0.001||a>=1e6)return v.toExponential(3);return v.toFixed(3);}\n"
                "var __qvRawOk = function(){var a=document.getElementById('mi'), b=document.getElementById('mf');return !!(a&&b&&String(a.value).trim()!==''&&String(b.value).trim()!=='');}\n"
                "function __qvSweep(){\n  if(!__qvRawOk())return null;",
                "qv raw")
        s = rep(s,
                "    dQ.push(Math.round(Q*1000)/1000);\n"
                "    rows.push([mi.toFixed(4),(Math.round(Q*1000)/1000).toFixed(3)]);",
                "    dQ.push(Q);\n"
                "    rows.push([mi.toFixed(4), __qvFmt(Q)]);",
                "qv sweep rows")
        s = mul_clear(s, "qvChart", "__qvSweep")
        s = mul_clear(s, "qvTable", "__qvSweep")
        write("q-value", s)

    # ---- activity-decay：明细行英文态也走英文标签 ----
    s = read("activity-decay")
    if "BATCH256" not in s:
        s = s.replace("function __activity_decayExtras(){",
                      "// BATCH256: 语言切换静默重算主区（见文件末尾监听），明细随 en 输出。\nfunction __activity_decayExtras(){", 1)
        write("activity-decay", s)

    print("done")


def mul_clear(s, el_id, sweep_fn):
    """把 `var s=__xSweep(); if(!s)return;` 改成清空容器。"""
    old = "  var s=%s(); if(!s)return;" % sweep_fn
    new = ("  var s=%s();\n"
           "  if(!s){var _el=document.getElementById('%s');if(_el)_el.innerHTML='';return;}") % (sweep_fn, el_id)
    assert old in s, "clear anchor missing: " + fn
    return s.replace(old, new, 1)


if __name__ == "__main__":
    main()
