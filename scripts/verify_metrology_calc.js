#!/usr/bin node
/**
 * metrology 分类计算正确性验证（覆盖 tools/metrology/ 全部 28 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed 精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_metrology_calc.js
 *   —— 目标：默认态 0 命中。
 *
 * 跑法:
 *   node scripts/verify_metrology_calc.js                # 全部
 *   node scripts/verify_metrology_calc.js grr-study      # 单页
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ---- 偏倚与漂移 ----
  { slug: "metrology/bias-absolute",
    inputs: { x: "20.35", xref: "20" },
    expect: ["0.350"],
    ref: "Bias=x−x_ref=20.35−20=0.350" },

  { slug: "metrology/bias-percent",
    inputs: { x: "20.6", xref: "20" },
    expect: ["3.00"],
    ref: "Bias%=(20.6−20)/20×100%=3.00%" },

  { slug: "metrology/drift-rate",
    inputs: { x1: "100", x2: "103.6", dt: "12" },
    expect: ["0.3000"],
    ref: "漂移率=(103.6−100)/12=0.3000 单位/天" },

  // ---- 不确定度评定 ----
  { slug: "metrology/calibration-uncertainty",
    inputs: { ustd: "0.04", urep: "0.025" },
    expect: ["0.04717", "0.09434"],
    ref: "u_c=√(0.04²+0.025²)=0.04717；U(k=2)=0.09434" },

  { slug: "metrology/combined-uncertainty",
    inputs: { us: "0.05,0.12,0.09" },
    expect: ["0.15811", "0.13000"],
    ref: "u_c=√(0.05²+0.12²+0.09²)=0.15811；前两分量合成 √(0.05²+0.12²)=0.13000" },

  { slug: "metrology/expanded-uncertainty",
    inputs: { uc: "0.075", k: "3", meas: "25.00" },
    expect: ["0.2250", "24.7750", "25.2250"],
    ref: "U=3×0.075=0.2250；区间 24.7750~25.2250" },

  { slug: "metrology/relative-uncertainty",
    inputs: { u: "0.2", x: "25" },
    expect: ["0.800"],
    ref: "u_rel=0.2/|25|×100%=0.800%" },

  { slug: "metrology/std-dev-type-a",
    inputs: { s: "1.5", n: "16" },
    expect: ["0.3750"],
    ref: "u_A=s/√n=1.5/4=0.3750" },

  { slug: "metrology/type-a-uncertainty",
    inputs: { vals: "20.02,20.05,19.98,20.01,20.04,20.00" },
    expect: ["20.0167", "0.0258", "0.0105"],
    ref: "均值 20.0167；样本标准差（除以 n−1）0.0258；u_A=s/√6=0.0105" },

  { slug: "metrology/type-b-uncertainty",
    inputs: { a: "0.08", k: "2" },
    expect: ["0.04000", "50.00"],
    ref: "u_B=a/k=0.08/2=0.04000；占半宽的 50.00%" },

  { slug: "metrology/effective-dof-welch",
    inputs: { u1: "2.5", v1: "6", u2: "1.5", v2: "12" },
    expect: ["10.42"],
    ref: "ν_eff=(2.5²+1.5²)²/(2.5⁴/6+1.5⁴/12)=10.42（Welch-Satterthwaite）" },

  { slug: "metrology/uncertainty-propagation-sum",
    inputs: { c1: "2", u1: "0.15", c2: "3", u2: "0.08" },
    expect: ["0.3842"],
    ref: "u_c=√((2×0.15)²+(3×0.08)²)=0.3842" },

  { slug: "metrology/uncertainty-propagation-product",
    inputs: { x1: "4", u1: "0.05", x2: "8", u2: "0.06" },
    expect: ["1.458"],
    ref: "相对合成=√((0.05/4)²+(0.06/8)²)×100%=1.458%" },

  { slug: "metrology/resolution-uncertainty",
    inputs: { a: "" },
    expect: ["请填写分辨率后再计算。"],
    ref: "分辨率留空：旧 num() 回退 0 静默输出 0；新增空值守卫后须提示。" },
  { slug: "metrology/resolution-uncertainty",
    inputs: { a: "0.002" },
    expect: ["0.000577", "0.001000"],
    ref: "u=a/(2√3)=0.000577；区间半宽 b=a/2=0.001000" },

  { slug: "metrology/guard-band-95",
    inputs: { U: "" },
    expect: ["请填写不确定度数值后再计算。"],
    ref: "U 留空：旧 num() 回退 0 静默输出保护带 0；新增空值守卫后须提示。" },
  { slug: "metrology/guard-band-95",
    inputs: { kind: "u", U: "0.12" },
    expect: ["0.1974"],
    ref: "1.645×0.12=0.1974（标准不确定度输入，正态单侧约 95% 分位数参考）" },

  { slug: "metrology/least-count-error",
    inputs: { lc: "" },
    expect: ["请填写分度值后再计算。"],
    ref: "分度值留空：旧 num() 回退 0 静默输出极限误差 0；新增空值守卫后须提示。" },
  { slug: "metrology/least-count-error",
    inputs: { lc: "0.005" },
    expect: ["0.0025", "-0.0025"],
    ref: "极限误差=±0.005/2=±0.0025" },

  // ---- 公差 ----
  { slug: "metrology/dimensional-tolerance",
    inputs: { nom: "30", es: "0.021", ei: "-0.007" },
    expect: ["0.028", "30.021", "29.993"],
    ref: "公差=0.021−(−0.007)=0.028；极限尺寸 30.021 / 29.993" },

  { slug: "metrology/tolerance-stackup-worst",
    inputs: { ts: "0.12,-0.05,0.08,0.03" },
    expect: ["0.280", "0.070"],
    ref: "最坏累积=0.12+0.05+0.08+0.03=0.280（负公差取绝对值）；平均单环 0.070" },

  { slug: "metrology/flatness-deviation",
    inputs: { hmax: "0.018", hmin: "-0.012" },
    expect: ["30.0"],
    ref: "平面度=0.018−(−0.012)=0.030 mm=30.0 μm" },

  { slug: "metrology/roundness-deviation",
    inputs: { rmax: "15.012", rmin: "14.986" },
    expect: ["0.026", "26.0"],
    ref: "圆度=15.012−14.986=0.026 mm=26.0 μm" },

  // ---- 测量系统分析 MSA ----
  { slug: "metrology/gauge-repeatability",
    inputs: { r: "", m: "3" },
    expect: ["请填写「平均极差 R̄」后再计算。"],
    ref: "平均极差留空：旧 num() 回退 0 静默输出 σ=0；新增空值守卫后须提示。" },

  { slug: "metrology/gauge-repeatability",
    inputs: { r: "0.07", m: "4" },
    expect: ["0.0340", "0.1751"],
    ref: "d₂(4)=2.059；σ_r=0.07/2.059=0.0340；99% 带宽 5.15σ_r=0.1751" },

  { slug: "metrology/gauge-reproducibility",
    inputs: { r: "", o: "3" },
    expect: ["请填写「极差 R」后再计算。"],
    ref: "极差留空：旧 num() 回退 0 静默输出 σ=0；新增空值守卫后须提示。" },

  { slug: "metrology/gauge-reproducibility",
    inputs: { r: "0.06", o: "2" },
    expect: ["0.0532"],
    ref: "d₂*(2)=1.128；σ_o=0.06/1.128=0.0532" },

  { slug: "metrology/grr-percent",
    inputs: { GRR: "1.8", Tol: "12" },
    expect: ["15.0 %GRR"],
    ref: "%GRR=1.8/12×100%=15.0%（落在 10%~30% 临界区）" },

  { slug: "metrology/grr-study",
    inputs: { sr: "0.035", so: "0.02", tol: "0.5" },
    expect: ["48.4", "0.2419"],
    ref: "GRR 带宽=6×√(0.035²+0.02²)=0.2419；%GRR=48.4% → 不可接受（须避开默认的 0.02/0.015/1.0）" },

  { slug: "metrology/measurement-cg",
    inputs: { USL: "8", LSL: "2", s: "0.25" },
    expect: ["4.000 测量能力指数"],
    ref: "Cg=(8−2)/(6×0.25)=4.000（≥1.33 合格）" },

  { slug: "metrology/measurement-cgk",
    inputs: { USL: "8", LSL: "2", xbar: "5.5", s: "0.25" },
    expect: ["3.333"],
    ref: "Cgk=min(8−5.5, 5.5−2)/(3×0.25)=2.5/0.75=3.333" },

  { slug: "metrology/ndc-number",
    inputs: { PV: "6.5", GRR: "0.8" },
    expect: ["11.46"],
    ref: "NDC=1.41×6.5/0.8=11.46（≥5 有效）" },

  { slug: "metrology/precision-tolerance-ratio",
    inputs: { s: "0.15", Tol: "6" },
    expect: ["0.150 精度公差比" ],
    ref: "PTR=6×0.15/6=0.150，落在 0.1–0.3 临界带" },
  {
    "slug": "metrology/bias-absolute",
    "inputs": {
      "x": "42",
      "xref": "42"
    },
    "expect": [
      "测量与参考比 0.000 偏倚绝对值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"xref\":\"42\"}，输出区含「测量与参考比 0.000 偏倚绝对值」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/bias-percent",
    "inputs": {
      "x": "42",
      "xref": "42"
    },
    "expect": [
      "相对偏倚 (%) 0.0000 绝对偏倚 1.00000 测得值/参考值之比 (x÷x_ref) 42.0000 参考值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"xref\":\"42\"}，输出区含「相对偏倚 (%) 0.0000 绝对偏倚 1.00000 测得值/参考值之比 (x÷x_ref) 42.0000 参考值」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/calibration-uncertainty",
    "inputs": {
      "ustd": "42",
      "urep": "42"
    },
    "expect": [
      "不确定度 u_c 118.79394"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ustd\":\"42\",\"urep\":\"42\"}，输出区含「不确定度 u_c 118.79394」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/dimensional-tolerance",
    "inputs": {
      "nom": "42",
      "es": "42",
      "ei": "42"
    },
    "expect": [
      "0 公差 (mm) 84 最大极限尺寸 (mm) 84 最小极限尺寸 (mm) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nom\":\"42\",\"es\":\"42\",\"ei\":\"42\"}，输出区含「0 公差 (mm) 84 最大极限尺寸 (mm) 84 最小极限尺寸 (mm) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/combined-uncertainty",
    "inputs": {
      "us": "42"
    },
    "expect": [
      "不确定度 u_c — 前两分量合成 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"us\":\"42\"}，输出区含「不确定度 u_c — 前两分量合成 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/drift-rate",
    "inputs": {
      "x1": "42",
      "x2": "42",
      "dt": "42"
    },
    "expect": [
      "0.0000 漂移率 (测量单位/天) 0.0000 总漂移量 不适用（零漂移） 单位漂移所需时间（天）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"x2\":\"42\",\"dt\":\"42\"}，输出区含「0.0000 漂移率 (测量单位/天) 0.0000 总漂移量 不适用（零漂移） 单位漂移所需时间（天）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/effective-dof-welch",
    "inputs": {
      "u1": "42",
      "v1": "42",
      "u2": "42",
      "v2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n84.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"u1\":\"42\",\"v1\":\"42\",\"u2\":\"42\",\"v2\":\"42\"}，输出区含「42\n42\n42\n42\n84.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/expanded-uncertainty",
    "inputs": {
      "uc": "42",
      "k": "42",
      "meas": "42"
    },
    "expect": [
      "扩展不确定度 U -1722.0000 下限 1806.0000 上限 100.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"uc\":\"42\",\"k\":\"42\",\"meas\":\"42\"}，输出区含「扩展不确定度 U -1722.0000 下限 1806.0000 上限 100.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/flatness-deviation",
    "inputs": {
      "hmax": "42",
      "hmin": "42"
    },
    "expect": [
      "度误差 (μm) 42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hmax\":\"42\",\"hmin\":\"42\"}，输出区含「度误差 (μm) 42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/gauge-repeatability",
    "inputs": {
      "r": "42",
      "m": "4"
    },
    "expect": [
      "20.3983 重复性 σ_r"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"m\":\"4\"}，d₂=2.059，σ_r=42/2.059=20.3983；默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/gauge-reproducibility",
    "inputs": {
      "r": "42",
      "o": "4"
    },
    "expect": [
      "20.3983 再现性 σ_o"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"o\":\"4\"}，d₂*=2.059，σ_o=42/2.059=20.3983；默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/grr-percent",
    "inputs": {
      "GRR": "42",
      "Tol": "42"
    },
    "expect": [
      "差与 GRR 比 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"GRR\":\"42\",\"Tol\":\"42\"}，输出区含「差与 GRR 比 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/grr-study",
    "inputs": {
      "sr": "42",
      "so": "42",
      "tol": "42"
    },
    "expect": [
      "42\n42\n42\n848.5 %GRR 356.3818"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sr\":\"42\",\"so\":\"42\",\"tol\":\"42\"}，输出区含「42\n42\n42\n848.5 %GRR 356.3818」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/guard-band-95",
    "inputs": {
      "kind": "u",
      "U": "42"
    },
    "expect": [
      "69.0900",
      "82.3200"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kind\":\"u\",\"U\":\"42\"}，输出区含 1.645×42=69.0900、1.96×42=82.3200；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/least-count-error",
    "inputs": {
      "lc": "42"
    },
    "expect": [
      "21 读数极限误差 (±，半分度 lc/2) -21 下限 0.023810 分度值倒数 5.25 极限误差的四分之一（lc÷8） 31.5 分度值的四分之三（3lc/4） 63 1.5 倍分度值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lc\":\"42\"}，输出区含「21 读数极限误差 (±，半分度 lc/2) -21 下限 0.023810 分度值倒数 5.25 极限误差的四分之一（lc÷8） 31.5 分度值的四分之三（3lc/4） 63 1.5 倍分度值」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/ndc-number",
    "inputs": {
      "PV": "42",
      "GRR": "42"
    },
    "expect": [
      "差与 GRR 比 1 NDC 取整"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"PV\":\"42\",\"GRR\":\"42\"}，输出区含「差与 GRR 比 1 NDC 取整」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/measurement-cg",
    "inputs": {
      "USL": "42",
      "LSL": "42",
      "s": "42"
    },
    "expect": [
      "须满足上规格限 USL 大于下规格限 LSL"
    ],
    "ref": "相等规格限：带宽为零，旧版 Cg=0 仍出结果；新守卫拒绝倒置/相等规格。"
  },
  {
    "slug": "metrology/measurement-cgk",
    "inputs": {
      "USL": "42",
      "LSL": "42",
      "xbar": "42",
      "s": "42"
    },
    "expect": [
      "须满足上规格限 USL 大于下规格限 LSL"
    ],
    "ref": "相等规格限：带宽为零，旧版 Cgk=0 仍出结果；新守卫拒绝倒置/相等规格。"
  },
  {
    "slug": "metrology/precision-tolerance-ratio",
    "inputs": {
      "s": "42",
      "Tol": "42"
    },
    "expect": [
      " 除以 Tol） 0.1667 PTR 倒数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"Tol\":\"42\"}，输出区含「 除以 Tol） 0.1667 PTR 倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/relative-uncertainty",
    "inputs": {
      "u": "42",
      "x": "42"
    },
    "expect": [
      "相对不确定度倒数 1.7640e+3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"u\":\"42\",\"x\":\"42\"}，输出区含「相对不确定度倒数 1.7640e+3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/roundness-deviation",
    "inputs": {
      "rmax": "42",
      "rmin": "42"
    },
    "expect": [
      "度误差 (μm) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rmax\":\"42\",\"rmin\":\"42\"}，输出区含「度误差 (μm) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/resolution-uncertainty",
    "inputs": {
      "a": "42"
    },
    "expect": [
      "由 u 回算半宽 (u·√3)", "21.000000"
    ],
    "ref": "自动补强：a=42，半宽 b=a/2=21.000000；新模型口径（矩形分布）。默认态输入回退不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/tolerance-stackup-worst",
    "inputs": {
      "ts": "42"
    },
    "expect": [
      "最坏) (mm) 42.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ts\":\"42\"}，输出区含「最坏) (mm) 42.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/std-dev-type-a",
    "inputs": {
      "s": "42",
      "n": "42"
    },
    "expect": [
      "占标准差 (%) 0.1543 u_A 倒数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"n\":\"42\"}，输出区含「占标准差 (%) 0.1543 u_A 倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/type-a-uncertainty",
    "inputs": {
      "vals": "42"
    },
    "expect": [
      "样本标准差至少需要两个观测值"
    ],
    "ref": "单项观测：样本标准差（除以 n−1）不可计算，新守卫明确提示，不再把单项当作合法样本出均值/标准差。"
  },
  {
    "slug": "metrology/type-b-uncertainty",
    "inputs": {
      "a": "42",
      "k": "42"
    },
    "expect": [
      "不确定度 u_B 2.38 占比 (%) 2.00000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"k\":\"42\"}，输出区含「不确定度 u_B 2.38 占比 (%) 2.00000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/uncertainty-propagation-product",
    "inputs": {
      "x1": "42",
      "u1": "42",
      "x2": "42",
      "u2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n141.421"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"u1\":\"42\",\"x2\":\"42\",\"u2\":\"42\"}，输出区含「42\n42\n42\n42\n141.421」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/uncertainty-propagation-sum",
    "inputs": {
      "c1": "42",
      "u1": "42",
      "c2": "42",
      "u2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n2494.6727"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c1\":\"42\",\"u1\":\"42\",\"c2\":\"42\",\"u2\":\"42\"}，输出区含「42\n42\n42\n42\n2494.6727」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "metrology/dimensional-tolerance", inputs: { nom: "50", es: "-0.02", ei: "0.01" }, expect: ["⚠ 基本尺寸须大于 0，且上偏差 ES 不能小于下偏差 EI。"], ref: "ES<EI 时公差为负、最大极限尺寸小于最小极限尺寸；新守卫应拒绝。默认 50/0.025/0 不含该提示。" },

  // ---- 批次1：B类/相对/扩展 守卫与零值回归 ----
  { slug: "metrology/type-b-uncertainty", inputs: { a: "-0.05", k: "1.732" }, expect: ["「区间半宽 a」不能为负数。"], ref: "半宽为负旧版平方/直除产出负 u_B；新守卫拒绝负值。" },
  { slug: "metrology/type-b-uncertainty", inputs: { a: "0", k: "1.732" }, expect: ["0.00000", "—"], ref: "有效零半宽：u_B=0 合法保留；占比 0/0 未定义显示 —，不再用替代分母。" },
  { slug: "metrology/type-b-uncertainty", inputs: { a: "0.05", k: "0" }, expect: ["「分布换算因子 k_d（a→u）」须大于 0。"], ref: "第768批：k_d 须为正；标签澄清为分布换算因子而非覆盖因子。" },
  { slug: "metrology/type-b-uncertainty", inputs: { a: "0.08", k: "2" }, expect: ["扩展 U 示例 (k_p=2，正态近似)", "分布换算因子倒数 (1/k_d)"], ref: "第768批：动态结果标签区分分布换算因子 k_d 与扩展覆盖因子 k_p，示例 U 仅作示意。" },
  { slug: "metrology/type-b-uncertainty", inputs: { a: "0.08", k: "2" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/type-b-uncertainty.html','utf8');var ok=h.indexOf('Welch–Satterthwaite')>=0&&h.indexOf('有效自由度')>=0&&h.indexOf('分布换算因子 k_d')>=0&&h.indexOf('不是扩展不确定度覆盖因子 k_p')>=0&&h.indexOf('t_p(ν_eff)')>=0&&h.indexOf('扩展 U 示例 (k_p=2，正态近似)')>=0;document.getElementById('__tbProbe').textContent='TB768 '+((ok)?'OK':'BAD');"], expect: ["TB768 OK"], ref: "第768批：页面说明覆盖因子 k_p 随置信概率与有效自由度确定（小自由度按 t_p(ν_eff)），区分 a→u 的分布换算因子 k_d 与 u→U 的覆盖因子 k_p，并声明本页不计算 ν_eff。" },
  { slug: "metrology/relative-uncertainty", inputs: { u: "-0.5", x: "10" }, expect: ["「标准不确定度 u」不能为负数。"], ref: "标准不确定度为负旧版输出负百分比并写历史；新守卫拒绝。" },
  { slug: "metrology/relative-uncertainty", inputs: { u: "0", x: "10" }, expect: ["0.000 相对不确定度 u_rel (%)", "— 相对不确定度倒数"], ref: "u=0 且 x 非零：相对量 0% 保留；倒数 1/0 未定义显示 —。" },
  { slug: "metrology/relative-uncertainty", inputs: { u: "0.2", x: "0" }, expect: ["— 相对不确定度 u_rel (%)", "— 相对不确定度倒数", "0.0000e+0 不确定度与测量值乘积"], ref: "x=0：相对量与 ppm 未定义显示 —，不产生 Infinity/NaN 明细或历史。" },
  { slug: "metrology/expanded-uncertainty", inputs: { uc: "-0.04", k: "2", meas: "10" }, expect: ["「合成不确定度 u_c」不能为负数。"], ref: "u_c 为负旧版 U 为负、区间上下限倒置；新守卫拒绝。" },
  { slug: "metrology/expanded-uncertainty", inputs: { uc: "0.04", k: "0", meas: "10" }, expect: ["「包含因子 k」须大于 0。"], ref: "覆盖因子 k 必须为正；k=0 旧版产出 U=0 仍出结果。" },
  { slug: "metrology/expanded-uncertainty", inputs: { uc: "0.04", k: "2", meas: "0" }, expect: ["0.0800 扩展不确定度 U", "— 相对标准不确定度 (%)"], ref: "测得值为 0：绝对 U=0.08 与区间保留，相对量未定义显示 —。" },

  // ---- 批次2：合成/校准/有效自由度/分辨力 守卫与口径回归 ----
  { slug: "metrology/combined-uncertainty", inputs: { us: "0.02,abc,0.01" }, expect: ["不是合法数值"], ref: "分量解析拒绝非数值项，旧版 Number('abc')=0 混入平方和。" },
  { slug: "metrology/combined-uncertainty", inputs: { us: "0.02,-0.01" }, expect: ["不能为负数"], ref: "不确定度分量非负，旧版负分量平方后符号丢失仍出结果。" },
  { slug: "metrology/combined-uncertainty", inputs: { us: "0.02" }, expect: ["0.02000 合成不确定度 u_c", "— 前两分量合成"], ref: "单项输入：前两分量合成不适用显示 —，不再对 undefined 开方。" },
  { slug: "metrology/type-a-uncertainty", inputs: { vals: "10,,10" }, expect: ["项为空"], ref: "空观测项拒绝，旧版 Number('')=0 混入均值与标准差。" },
  { slug: "metrology/type-a-uncertainty", inputs: { vals: "10,abc,10" }, expect: ["不是合法数值"], ref: "非数值项拒绝，旧版 Number('abc')=0 混入平方和。" },
  { slug: "metrology/type-a-uncertainty", inputs: { vals: "0,-1,1" }, expect: ["0.0000 平均值", "1.0000 样本标准差 s", "0.5774"], ref: "观测值允许负号：均值 0，s=√(2/2)=1，uA=1/√3=0.5774。" },
  { slug: "metrology/type-a-uncertainty", inputs: { vals: "10abc,12" }, expect: ["不是合法数值"], ref: "严格数字语法：parseFloat('10abc') 会静默取 10，必须以完整数字格式拒绝尾随字符；科学计数与负数仍合法。" },
  { slug: "metrology/combined-uncertainty", inputs: { us: "0.02abc,0.01" }, expect: ["不是合法数值"], ref: "分量同样拒绝 0.02abc 这类带尾随字符的输入，不得按 0.02 混入平方和。" },
  { slug: "metrology/type-a-uncertainty", inputs: { vals: "<img src=x onerror=alert(1)>,12" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/type-a-uncertainty.html','utf8');var ok=h.indexOf('__tauEsc(t)')>=0&&h.indexOf(\"'+ToolBox.escHtml(t)+'\")<0&&h.indexOf('function __tauEsc')>=0;document.getElementById('__tbProbe').textContent='TAXSS '+((ok)?'OK':'BAD');"], expect: ["TAXSS OK"], ref: "非法项回显必须转义：含 HTML 标签的观测值只能作为文本出现在错误提示中，不得直接拼 ToolBox.escHtml 或原样入 innerHTML。" },
  { slug: "metrology/calibration-uncertainty", inputs: { ustd: "-0.03", urep: "0.02" }, expect: ["不能为负数"], ref: "标准器不确定度为负旧版仍合成；新守卫拒绝。" },
  { slug: "metrology/calibration-uncertainty", inputs: { ustd: "0", urep: "0" }, expect: ["0.00000 校准不确定度 u_c", "— 标准不确定度占比 (%)"], ref: "两分量均零：uc=0，占比分母为零未定义显示 —，不用 uc||1 替代。" },
  { slug: "metrology/effective-dof-welch", inputs: { u1: "1", v1: "0", u2: "2", v2: "10" }, expect: ["须大于 0"], ref: "自由度 ν 必须为正（分母），旧版 v=0 走分母置零文案不准。" },
  { slug: "metrology/effective-dof-welch", inputs: { u1: "-1", v1: "5", u2: "2", v2: "10" }, expect: ["不能为负数"], ref: "不确定度分量非负，旧版允许负值。" },
  { slug: "metrology/effective-dof-welch", inputs: { u1: "0", v1: "5", u2: "0", v2: "10" }, expect: ["未定义"], ref: "两分量均零：ν_eff 0/0 未定义，不输出非有限值。" },
  { slug: "metrology/resolution-uncertainty", inputs: { a: "-0.01" }, expect: ["分辨率须大于 0"], ref: "负分辨率拒绝；旧版主区拒绝但辅助明细/历史仍重建。" },
  { slug: "metrology/resolution-uncertainty", inputs: { a: "abc" }, expect: ["须为合法数值"], ref: "非有限输入拒绝，不重建明细与历史。" },
  { slug: "metrology/resolution-uncertainty", inputs: { a: "0.02" }, expect: ["0.005774 分辨率不确定度 u", "0.010000 区间半宽 b"], ref: "a=0.02：u=a/(2√3)=0.005774、b=a/2=0.010000；输入避开页面默认 0.01。" },

  // ---- 批次3：平面度/圆度/偏倚 顺序校验与零分母回归 ----
  { slug: "metrology/flatness-deviation", inputs: { hmax: "-0.01", hmin: "0.05" }, expect: ["不能低于最低点"], ref: "高低点倒置时旧版负极差仍判可达；新守卫拒绝倒置输入。" },
  { slug: "metrology/flatness-deviation", inputs: { hmax: "0", hmin: "0" }, expect: ["0.000 平面度误差 (mm)", "— 演示相对指标 ppm（Δ/中位高度）"], ref: "中位高度为 0：演示相对指标 ppm 未定义显示 —，不用 ||1 兜底。" },
  { slug: "metrology/roundness-deviation", inputs: { rmax: "24.98", rmin: "25.02" }, expect: ["不能小于最小半径"], ref: "半径倒置旧版负误差仍出可达结论；新守卫拒绝。" },
  { slug: "metrology/roundness-deviation", inputs: { rmax: "25.02", rmin: "-1" }, expect: ["不能为负数"], ref: "半径不能为负；旧版允许负半径参与计算。" },
  { slug: "metrology/bias-absolute", inputs: { x: "10.2", xref: "0" }, expect: ["10.200 绝对偏倚 Bias", "— 相对偏倚 (%)"], ref: "参考值为 0：相对偏倚与参考比未定义显示 —，不用 1e-12 兜底。" },
  { slug: "metrology/bias-absolute", inputs: { x: "-9.8", xref: "-10" }, expect: ["2.000"], ref: "负参考值：偏倚 0.2，相对偏倚=0.2/|-10|×100=+2.000（以 |x_ref| 为分母，符合计量惯例，不因负参考值翻转符号）；默认 9.8/10 → -2.000 避开。" },

  // ---- 批次4：GRR/NDC/重复性再现性/PTR 守卫与阈值口径 ----
  { slug: "metrology/gauge-repeatability", inputs: { r: "0.07", m: "6" }, expect: ["仅支持 2–5 次"], ref: "d₂ 表外次数不再静默回退 1.693，提示表外未收录。" },
  { slug: "metrology/gauge-repeatability", inputs: { r: "-0.01", m: "3" }, expect: ["不得为负"], ref: "负极差拒绝，不参与 σ 计算。" },
  { slug: "metrology/gauge-reproducibility", inputs: { r: "0.06", o: "5" }, expect: ["仅支持 2–4 人"], ref: "d₂* 表外人数不再静默回退。" },
  { slug: "metrology/gauge-reproducibility", inputs: { r: "-0.01", o: "3" }, expect: ["不得为负"], ref: "负极差拒绝。" },
  { slug: "metrology/grr-percent", inputs: { GRR: "-1", Tol: "10" }, expect: ["不得为负"], ref: "负 GRR 拒绝。" },
  { slug: "metrology/grr-percent", inputs: { GRR: "2", Tol: "0" }, expect: ["分母，须大于 0"], ref: "公差带为分母，Tol=0 拒绝。" },
  { slug: "metrology/grr-percent", inputs: { GRR: "0", Tol: "10" }, expect: ["0.0 %GRR (%)", "— 公差与 GRR 比"], ref: "GRR=0 时公差与 GRR 比未定义显示 —，不用 1e-12 兜底。" },
  { slug: "metrology/grr-study", inputs: { sr: "-1", so: "0.02", tol: "0.5" }, expect: ["重复性 σ_r」不得为负"], ref: "负重复性拒绝；旧版平方后符号丢失仍出正值 GRR。" },
  { slug: "metrology/grr-study", inputs: { sr: "0.035", so: "-0.01", tol: "0.5" }, expect: ["再现性 σ_o」不得为负"], ref: "负再现性拒绝；旧版平方后输出正值。" },
  { slug: "metrology/grr-study", inputs: { sr: "0.035", so: "0.02", tol: "-1" }, expect: ["公差 T」为分母，须大于 0"], ref: "负公差拒绝；旧版负 %GRR 仍进入可接受分支。" },
  { slug: "metrology/measurement-cg", inputs: { USL: "0", LSL: "10", s: "-1" }, expect: ["须满足上规格限 USL 大于下规格限 LSL"], ref: "倒置规格拒绝；旧版分子分母同负仍算出正 Cg=1.667。" },
  { slug: "metrology/measurement-cg", inputs: { USL: "10", LSL: "0", s: "-1" }, expect: ["测量标准差 s」必须大于 0"], ref: "负标准差拒绝；旧版 s 作分母取负仍出比率。" },
  { slug: "metrology/measurement-cgk", inputs: { USL: "10", LSL: "0", xbar: "5", s: "-1" }, expect: ["测量标准差 s」必须大于 0"], ref: "负标准差拒绝；均值出规格允许 Cgk 为负，但 s 必须为正。" },
  { slug: "metrology/uncertainty-propagation-sum", inputs: { c1: "1", u1: "-0.3", c2: "1", u2: "0.4" }, expect: ["标准不确定度 u₁」不能为负数"], ref: "负标准不确定度拒绝；旧版平方后符号丢失仍出有效 u_c。" },
  { slug: "metrology/uncertainty-propagation-sum", inputs: { c1: "-1", u1: "0.3", c2: "1", u2: "0.4" }, clicks: ["var s=__upsSweep();var z=document.getElementById('__tbProbe');z.textContent='UPSSWEEP '+((s&&s.labels.length===7)?'OK':'BAD');"], expect: ["UPSSWEEP OK"], ref: "灵敏系数允许为负或零（标准不确定度 u 才须非负）；旧扫描要求 c1>0 会把负系数误判为拒绝，现按实际数值出图。" },
  { slug: "metrology/uncertainty-propagation-product", inputs: { x1: "10", u1: "-0.2", x2: "5", u2: "0.1" }, expect: ["标准不确定度 u₁」不能为负数"], ref: "负标准不确定度拒绝；旧版平方后仍出相对不确定度。" },
  { slug: "metrology/uncertainty-propagation-product", inputs: { x1: "0", u1: "0.2", x2: "5", u2: "0.1" }, expect: ["变量 x₁」是本计算的分母，不能为 0"], ref: "自变量为零（分母）拒绝；旧版附表仅查有限性仍生成非有限值并记历史。" },
  { slug: "metrology/ndc-number", inputs: { PV: "-5", GRR: "1" }, expect: ["不得为负"], ref: "负 PV 拒绝，不产生负 NDC。" },
  { slug: "metrology/ndc-number", inputs: { PV: "5", GRR: "0" }, expect: ["分母，须大于 0"], ref: "GRR 为分母，=0 拒绝。" },
  { slug: "metrology/ndc-number", inputs: { PV: "0", GRR: "1" }, expect: ["0.00 可区分类别数 NDC", "— GRR 占过程变差 (%)"], ref: "PV=0 时 GRR 占过程变差比未定义显示 —。" },
  { slug: "metrology/precision-tolerance-ratio", inputs: { s: "-0.5", Tol: "10" }, expect: ["不得为负"], ref: "负标准差拒绝。" },
  { slug: "metrology/precision-tolerance-ratio", inputs: { s: "0.5", Tol: "0" }, expect: ["分母，须大于 0"], ref: "Tol 为分母，=0 拒绝。" },
  { slug: "metrology/precision-tolerance-ratio", inputs: { s: "0", Tol: "10" }, expect: ["0.000 精度公差比 PTR", "— 公差与标准差比"], ref: "s=0 时公差与标准差比、PTR 倒数未定义显示 —，PTR=0 合法可算。" },

  // ---- 批次5：A类 / 校准周期 / 公差累积 / 保护带 ----
  { slug: "metrology/std-dev-type-a", inputs: { s: "-2", n: "9" }, expect: ["不得为负"], ref: "s 为负拒绝；旧版负 u_A 仍参与计算。" },
  { slug: "metrology/std-dev-type-a", inputs: { s: "2", n: "2.5" }, expect: ["不小于 2 的整数"], ref: "n 必须为不小于 2 的整数，小数拒绝。" },
  { slug: "metrology/std-dev-type-a", inputs: { s: "2", n: "1" }, expect: ["n=1 时无法", "B 类分量"], ref: "第767批：n=1 无法按贝塞尔公式由重复观测估计 s，拒绝评定 A 类并提示其他来源按 B 类处理。" },
  { slug: "metrology/std-dev-type-a", inputs: { s: "0", n: "2" }, expect: ["0.0000 A 类标准不确定度 u_A", "— u_A 占标准差 (%)"], ref: "第767批：n=2 为最小合法次数，s=0 保留 0 且占比/倒数显示 —。" },
  { slug: "metrology/std-dev-type-a", inputs: { s: "0", n: "9" }, expect: ["0.0000 A 类标准不确定度 u_A", "— u_A 占标准差 (%)"], ref: "s=0：占比与倒数未定义显示 —，u_A=0 合法保留。" },

  { slug: "metrology/detector-139", inputs: { v3: "", v4: "12" }, expect: ["请填写「使用年限"], ref: "空年限不得当 0 出无需校准结论。" },
  { slug: "metrology/detector-139", inputs: { v3: "-1", v4: "12" }, expect: ["不得为负"], ref: "负年限拒绝。" },
  { slug: "metrology/detector-139", inputs: { v3: "3", v4: "-2" }, expect: ["不得为负"], ref: "负间隔拒绝。" },
  { slug: "metrology/detector-139", inputs: { v1: "3", v2: "3", v3: "3", v4: "12" }, expect: ["提示：距上次校准已超出示例周期"], ref: "万用表/系数1.0/用3年：示例周期12月，12≥12 给出参考超期提示。" },

  { slug: "metrology/tolerance-stackup-worst", inputs: { ts: "0.1,abc" }, expect: ["合法数值"], ref: "非法项主区报错并清图表；旧版扫描图 parseFloat 跳过非法项继续绘制。" },
  { slug: "metrology/tolerance-stackup-worst", inputs: { ts: "0.2,0.05,0.08,0.02" }, expect: ["0.350 总公差 (最坏) (mm)", "0.088 平均单环 (mm)"], ref: "最坏累积=0.2+0.05+0.08+0.02=0.350、平均 0.0875→0.088；输入避开页面默认序列。" },

  { slug: "metrology/guard-band-95", inputs: { U: "" }, expect: ["请填写不确定度"], ref: "空值拒绝。" },
  { slug: "metrology/guard-band-95", inputs: { U: "-0.1" }, expect: ["须大于 0"], ref: "负不确定度拒绝。" },
  { slug: "metrology/guard-band-95", inputs: { kind: "u", U: "0.6" }, expect: ["0.9870 分位数倍数 1.645", "0.3000 输入值的一半"], ref: "1.645×0.6=0.9870、U/2=0.3000（标准不确定度输入）；输入避开页面默认 0.5。" },
  { slug: "metrology/guard-band-95", inputs: { kind: "U", U: "0.5" }, expect: ["不适用：输入已是 U"], ref: "输入已是扩展不确定度时不再乘分位数，倍数项 —。" },
  { slug: "metrology/guard-band-95", inputs: { U: "0.5" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/detector-139.html','utf8');var ok=h.indexOf('OIML D10:2007')>=0&&h.indexOf('ILAC-G24:2022')>=0&&h.indexOf('ILAC-G8')>=0&&h.indexOf('ISO/IEC 17025')>=0&&h.indexOf('未规定统一的 6/12')>=0&&h.indexOf('不等同于合格判定')>=0&&h.indexOf('为什么不能直接用固定系数定周期')>=0;document.getElementById('__tbProbe').textContent='TB769 '+((ok)?'OK':'BAD');"], expect: ["TB769 OK"], ref: "第769批：校准周期页明确 OIML D10:2007 / ILAC-G24:2022 未规定固定 6/12 基础周期与系数，距上次校准≥示例周期仅为示例提醒、不等同合格判定，并指向 ILAC-G8 / ISO/IEC 17025 决策规则。" },
  { slug: "metrology/flatness-deviation", inputs: { hmax: "0.018", hmin: "-0.012" }, clicks: ["var h1=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/flatness-deviation.html','utf8');var h2=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/roundness-deviation.html','utf8');var ok=h1.indexOf('ISO 12781')>=0&&h1.indexOf('随高度零点平移而变')>=0&&h1.indexOf('非标准公差等级')>=0&&h1.indexOf('测点极差近似（非严格最小区域法）')>=0&&h2.indexOf('ISO 12181')>=0&&h2.indexOf('非 ISO 12181 参数')>=0&&h2.indexOf('非标准公差等级')>=0&&h2.indexOf('测点极差近似（非严格最小区域圆评定）')>=0;document.getElementById('__tbProbe').textContent='TB770 '+((ok)?'OK':'BAD');"], expect: ["TB770 OK"], ref: "第770批：平面度/圆度页明确仅极差近似、ppm 为演示口径且平面度随零点平移、等级表为经验示例非标准等级，并补充 ISO 12781 / ISO 12181 严格评定与滤波取样要求。" },
  { slug: "metrology/ndc-number", inputs: { PV: "6.5", GRR: "0.8" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/ndc-number.html','utf8')+globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/grr-percent.html','utf8')+globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/precision-tolerance-ratio.html','utf8');var ok=h.indexOf('AIAG MSA 第4版惯例')>=0&&h.indexOf('向下取整/截去小数')>=0&&h.indexOf('NDC 2–4')>=0&&h.indexOf('实为 P/T 比/%Tolerance')>=0&&h.indexOf('总变异 TV=√(GRR²+PV²)')>=0&&h.indexOf('PTR&lt;0.10（&lt;10%）可接受')>=0&&h.indexOf('不能与公差口径混用')>=0;document.getElementById('__tbProbe').textContent='TB771 '+((ok)?'OK':'BAD');"], expect: ["TB771 OK"], ref: "第771批：NDC/GRR/PTR 三页补全 AIAG MSA 4th 口径：NDC 向下取整与 2–4 有条件、GRR 公差口径实为 P/T 非 %SV、PTR 阈值统一为 <0.10/0.10–0.30/>0.30 并声明行业适用边界。" },
  // ---- metrology 二次真实复核（第??批）：精度、无效态清理、零分母、零漂移、负参考值 ----
  { slug: "metrology/dimensional-tolerance", inputs: { nom: "25", es: "0.0004", ei: "0" }, expect: ["0.0004 公差 (mm)", "25.0004 最大极限尺寸 (mm)", "0.0004 公差带中心偏差 (mm)"], ref: "高精度偏差 0.0004 mm 不得被 toFixed(3) 吞成 0.000；按输入精度显示。" },
  { slug: "metrology/dimensional-tolerance", inputs: { nom: "50", es: "-0.01", ei: "0.01" }, expect: ["⚠ 基本尺寸须大于 0，且上偏差 ES 不能小于下偏差 EI。"], ref: "ES<EI 主结果拒绝。" },
  { slug: "metrology/dimensional-tolerance", inputs: { nom: "50", es: "-0.01", ei: "0.01" }, clicks: ["document.getElementById('dtolChart').innerHTML='OLD';document.getElementById('dtolTable').innerHTML='OLD';calcTool();var c=document.getElementById('dtolChart').innerHTML===''&&document.getElementById('dtolTable').innerHTML===''&&document.getElementById('result').innerHTML.indexOf('上偏差 ES 不能小于下偏差 EI')>=0;document.getElementById('__tbProbe').textContent='DTOLCLEAR '+(c?'OK':'BAD');"], expect: ["DTOLCLEAR OK"], ref: "无效 ES<EI 时扫描图/扫描表必须清空，不能保留旧图或重绘。" },
  { slug: "metrology/least-count-error", inputs: { lc: "0.0001" }, expect: ["0.00005 读数极限误差", "0.0000125 极限误差的四分之一"], ref: "极限误差=lc/2=0.00005；其四分之一=lc/8=0.0000125（旧版错算 lc×0.25=0.000025 且四位小数吞精度）。" },
  { slug: "metrology/least-count-error", inputs: { lc: "0" }, expect: ["分度值须大于 0。"], ref: "lc=0 必须拒绝，不得绘制明细/图表或写历史。" },
  { slug: "metrology/least-count-error", inputs: { lc: "0.01" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/least-count-error.html','utf8');var ok=h.indexOf('lc*0.25')<0&&h.indexOf('lc÷8')>=0&&h.indexOf('质量单位')>=0&&h.indexOf('分辨力')>=0&&h.indexOf('最大允许误差')>=0;document.getElementById('__tbProbe').textContent='LCE '+(ok?'OK':'BAD');"], expect: ["LCE OK"], ref: "源码守卫：移除 lc×0.25 错式，补 lc÷8、质量单位区分、分辨力与最大允许误差说明。" },
  { slug: "metrology/drift-rate", inputs: { x1: "42", x2: "42", dt: "42" }, expect: ["不适用（零漂移）", "0.0000 漂移率 (测量单位/天)"], ref: "零漂移时单位漂移所需时间为不适用，不再用 drift||1 伪造 1 天。" },
  { slug: "metrology/drift-rate", inputs: { x1: "10", x2: "12", dt: "0" }, expect: ["时间间隔 Δt 须大于 0（天）。"], ref: "Δt=0 必须拒绝并清空明细/图表，不得写无效历史。" },
  { slug: "metrology/drift-rate", inputs: { x1: "10", x2: "12", dt: "-3" }, expect: ["时间间隔 Δt 须大于 0（天）。"], ref: "负 Δt 必须拒绝。" },
  { slug: "metrology/drift-rate", inputs: { x1: "0", x2: "0.001", dt: "1000" }, expect: ["0.000001000 漂移率", "1000000.0000 单位漂移所需时间"], ref: "极小非零漂移率 1e-6 单位/天不得被四位小数显示成 0.0000。" },
  { slug: "metrology/bias-percent", inputs: { x: "-9", xref: "-10" }, expect: ["-10.00 相对偏倚", "0.90000 测得值/参考值之比"], ref: "负参考值：(-9+10)/(-10)×100=-10.00%，比值 -9/-10=0.90000，不能用 max(xref,1e-12) 放大成 -9e12。" },
  { slug: "metrology/bias-percent", inputs: { x: "10", xref: "0" }, expect: ["参考值 x_ref 不能为 0"], ref: "零参考值必须拒绝并清空明细/图表，不得产生 Infinity 或无效历史。" },
  { slug: "metrology/bias-percent", inputs: { x: "-9", xref: "-10" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/bias-percent.html','utf8');var ok=h.indexOf('Math.max(xref,1e-12)')<0&&h.indexOf('不是以过程变差或公差为分母')>=0&&h.indexOf('不内置「&lt;10% 可接受」判据')>=0&&h.indexOf('参考值为负')>=0;document.getElementById('__tbProbe').textContent='BIAS '+(ok?'OK':'BAD');"], expect: ["BIAS OK"], ref: "源码守卫：去除 max 截断、区分参考值偏倚与过程变差/公差口径、移除 <10% 套用判据。" },
  { slug: "metrology/guard-band-95", inputs: { kind: "u", U: "0.5" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/guard-band-95.html','utf8');var ok=h.indexOf('防误收')<0&&h.indexOf('≤2.5% shared risk')<0&&h.indexOf('保护带 = 规格限 − 接收限')>=0&&h.indexOf('不计算误判率或合格性')>=0;document.getElementById('__tbProbe').textContent='GB95 '+(ok?'OK':'BAD');"], expect: ["GB95 OK"], ref: "源码守卫：参考表不再写 U=2u_c 防误收或 shared-risk ≤2.5%，与正文不推断决策规则/风险水平的口径一致。" },
  { slug: "metrology/std-dev-type-a", inputs: { s: "1", n: "4" }, expect: ["0.5000 A 类标准不确定度 u_A"], ref: "n=4 最小合法示例：u_A=1/2=0.5000。" },
  { slug: "metrology/std-dev-type-a", inputs: { s: "2", n: "9" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/std-dev-type-a.html','utf8');var ok=h.indexOf(\"n:'4.5'\")<0&&h.indexOf(\"n:'4'\")>=0&&h.indexOf('function __sdaSweep(){\\n  var v=__tbValidate();')>=0;document.getElementById('__tbProbe').textContent='SDA '+(ok?'OK':'BAD');"], expect: ["SDA OK"], ref: "源码守卫：移除 n=4.5 非法预设；扫描改用 __tbValidate 并在无效时清空图表/数据表。" },
  { slug: "metrology/type-b-uncertainty", inputs: { a: "0", k: "1.732" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metrology/type-b-uncertainty.html','utf8');var ok=h.indexOf(\"a>0?((a/k)/a*100).toFixed(2):'—'\")>=0&&h.indexOf(\"['占比 (%)', ((a/k)/a*100).toFixed(2)]\")<0;document.getElementById('__tbProbe').textContent='TB0 '+(ok?'OK':'BAD');"], expect: ["TB0 OK"], ref: "源码守卫：a=0 时动态明细占比也必须是 —，不能出现 0/0=NaN。" },
  { slug: "metrology/detector-139", inputs: { v1: "3", v2: "3", v3: "3", v4: "12" }, expect: ["提示：距上次校准已超出示例周期"], ref: "复核：固定系数仅示例，12 个月边界仍给出超期参考提示。" }

];


async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  for (const c of cases) {
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; }
      else {
        fails.push(c.slug);
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== metrology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();