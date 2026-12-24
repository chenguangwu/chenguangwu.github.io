#!/usr/bin node
/**
 * fluid 分类计算正确性验证（覆盖 tools/fluid/ 全部 23 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed / toExponential 精确对齐），输入全避开页面默认值。
 * 用法: node scripts/verify_fluid_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
globalThis.__tbFs = fs;

const CASES = [
  { slug: "fluid/bernoulli-pressure",
    inputs: { p1: "100000", v1: "2", v2: "5", rho: "850" },
    expect: ["91075.0", "8.93"],
    ref: "p₂=p₁+½ρ(v₁²−v₂²)=100000+0.5·850·(4−25)=91075.0 Pa；压差=(100000−91075)/1000=8.93 kPa" },

  { slug: "fluid/buoyancy-force",
    inputs: { rho: "1025", V: "0.2", g: "9.81" },
    expect: ["2011.05"],
    ref: "F=ρgV=1025·9.81·0.2=2011.05 N" },

  { slug: "fluid/capillary-pressure",
    inputs: { g: "0.058", D: "0.0005" },
    expect: ["464.0"],
    ref: "ΔP=4γ/D=4·0.058/0.0005=464.0 Pa" },

  { slug: "fluid/capillary-rise",
    inputs: { gamma: "0.0728", th: "20", rho: "1000", r: "0.001", g: "9.81" },
    expect: ["13.95"],
    ref: "h=2γcosθ/(ρgr)=2·0.0728·cos20°/(1000·9.81·0.001)=0.013949 m=13.95 mm" },

  { slug: "fluid/cavitation-number",
    inputs: { p: "200000", pv: "12300", rho: "998", v: "5" },
    expect: ["15.046"],
    ref: "σ=(p−p_v)/(½ρv²)=(200000−12300)/(0.5·998·25)=15.046" },

  { slug: "fluid/chezy-velocity",
    inputs: { C: "60", R: "0.8", S: "0.002" },
    expect: ["2.400"],
    ref: "v=C√(RS)=60·√(0.8·0.002)=60·0.04=2.400 m/s" },

  { slug: "fluid/froude-number",
    inputs: { v: "4", L: "2", g: "9.81" },
    expect: ["0.903"],
    ref: "Fr=v/√(gL)=4/√(9.81·2)=4/4.42945=0.903" },

  { slug: "fluid/hydraulic-diameter",
    inputs: { A: "0.05", P: "0.9" },
    expect: ["0.2222", "0.0556"],
    ref: "D_h=4A/P=4·0.05/0.9=0.2222 m；水力半径 R_h=A/P=0.05/0.9=0.0556 m（=D_h/4，旧版误把 D_h×4 当 4R_h）" },

  { slug: "fluid/hydrostatic-pressure",
    inputs: { rho: "1025", h: "25", g: "9.81" },
    expect: ["251381.3", "251.38"],
    ref: "P=ρgh=1025·9.81·25=251381.25 Pa；251381.25/1000=251.38 kPa" },

  { slug: "fluid/kinematic-viscosity",
    inputs: { mu: "0.0025", rho: "850" },
    expect: ["2.941e-6"],
    ref: "ν=μ/ρ=0.0025/850=2.941e-6 m²/s" },

  { slug: "fluid/laplace-sphere-pressure",
    inputs: { g: "0.045", R: "0.0008" },
    expect: ["112.5"],
    ref: "ΔP=2γ/R=2·0.045/0.0008=112.5 Pa" },

  { slug: "fluid/manning-velocity",
    inputs: { n: "0.02", R: "0.6", S: "0.004" },
    expect: ["2.2496"],
    ref: "v=(1/n)·R^(2/3)·√S=(1/0.02)·0.6^(2/3)·√0.004=50·0.71138·0.0632456=2.2496 m/s" },

  { slug: "fluid/minor-loss-head",
    inputs: { K: "1.5", v: "3", g: "9.81" },
    expect: ["0.6881"],
    ref: "h=Kv²/(2g)=1.5·9/(2·9.81)=13.5/19.62=0.6881 m" },

  { slug: "fluid/orifice-discharge",
    inputs: { cd: "0.6", a: "0.002", dp: "20000", rho: "900" },
    expect: ["8.000e-3"],
    ref: "Q=C_d·A·√(2Δp/ρ)=0.6·0.002·√(40000/900)=0.0012·6.66667=8.000e-3 m³/s" },

  { slug: "fluid/pitot-velocity",
    inputs: { dP: "1200", rho: "1.5" },
    expect: ["40.00"],
    ref: "v=√(2ΔP/ρ)=√(2400/1.5)=√1600=40.00 m/s" },

  { slug: "fluid/poiseuille-flow",
    inputs: { dp: "2000", r: "0.005", mu: "0.0012", L: "2" },
    expect: ["2.045e-4", "204.531"],
    ref: "Q=πΔp·r⁴/(8μL)=π·2000·6.25e-10/(8·0.0012·2)=2.045e-4 m³/s；×1e6=204.531 mL/s" },

  { slug: "fluid/pressure-drop-darcy",
    inputs: { f: "0.025", L: "25", D: "0.2", rho: "850", v: "3" },
    expect: ["11953.1"],
    ref: "ΔP=f(L/D)(ρv²/2)=0.025·(25/0.2)·(850·9/2)=0.025·125·3825=11953.125 Pa" },

  { slug: "fluid/stagnation-pressure",
    inputs: { p: "100000", rho: "1.225", v: "30" },
    expect: ["100551.3"],
    ref: "p₀=p+½ρv²=100000+0.5·1.225·900=100551.25 Pa" },

  { slug: "fluid/stokes-settling",
    inputs: { r: "2e-4", rhop: "2600", rhof: "1000", mu: "0.0015", g: "9.81" },
    expect: ["0.093013"],
    ref: "v=2r²(ρ_p−ρ_f)g/(9μ)=2·4e-8·1600·9.81/(9·0.0015)=0.093013 m/s" },

  { slug: "fluid/venturi-flow-rate",
    inputs: { A1: "0.02", A2: "0.005", dP: "2000", rho: "850" },
    expect: ["0.01120"],
    ref: "Q=A₂√(2Δp/[ρ(1−(A₂/A₁)²)])=0.005·√(4000/(850·(1−0.0625)))=0.005·2.24045=0.01120 m³/s" },

  { slug: "fluid/venturi-flow-rate",
clicks: ["var msg=__vfrValidateRange(0.01,0.01,1000,1000),ok=__vfrValidateRange(0.02,0.005,1000,1000);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fluid/venturi-flow-rate.html','utf8');document.getElementById('__tbProbe').textContent='VENTEQUAL '+((msg.indexOf('必须小于入口面积')>=0&&ok===''&&h.indexOf('if(A2>=A1)')>=0)?'OK':'BAD');"],
expect: ["VENTEQUAL OK"],
ref: "入口与喉部面积相等时缩颈段不存在，分母 1-(A2/A1)^2=0 会除零；必须拦截并提示喉部面积小于入口面积（A2>=A1），合法 A2<A1 仍通过。" },

{ slug: "fluid/volume-flow-rate",
    inputs: { a: "0.35", v: "2.5" },
    expect: ["0.875", "875.0"],
    ref: "Q=Av=0.35·2.5=0.875 m³/s；×1000=875.0 L/s（默认 0.2·3=0.600 会撞车，故改此组）" },

  { slug: "fluid/weber-number",
    inputs: { rho: "850", v: "3", L: "0.05", sig: "0.03" },
    expect: ["12750.0"],
    ref: "We=ρv²L/σ=850·9·0.05/0.03=382.5/0.03=12750.0" },

  // —— 2026-12-01 fluid 第1批：输入范围守卫用例（负值/零值/空值拦截）——
  { slug: "fluid/buoyancy-force",
    inputs: { rho: "-100", V: "0.2", g: "9.81" },
    expect: ["必须为正数"],
    ref: "负密度拦截：rho=-100 时结果区提示「必须为正数」，不得写出负浮力，也不写历史；有效例 1025·9.81·0.2=2011.05 N 见上。" },
  { slug: "fluid/buoyancy-force",
    inputs: { rho: "1000", V: "-0.05", g: "9.8" },
    expect: ["不能为负值"],
    ref: "负排开体积拦截：V<0 提示「不能为负值」；零体积合法（F=0）不在此例。" },
  { slug: "fluid/kinematic-viscosity",
    inputs: { mu: "-0.0025", rho: "850" },
    expect: ["必须为正数"],
    ref: "负动力黏度拦截：mu<0、rho>0 不得负负相除出正 ν；μ、ρ 均须 >0。" },
  { slug: "fluid/kinematic-viscosity",
    inputs: { mu: "0.0025", rho: "-850" },
    expect: ["必须为正数"],
    ref: "负密度拦截：rho<0 提示必须为正数，停止结果与历史。" },
  { slug: "fluid/chezy-velocity",
    inputs: { C: "60", R: "-0.8", S: "0.002" },
    expect: ["必须为正数"],
    ref: "负水力半径拦截：R<0 不得与坡度相乘出看似有效的流速；C、R 须 >0，S≥0。" },
  { slug: "fluid/chezy-velocity",
    inputs: { C: "60", R: "0.8", S: "-0.002" },
    expect: ["不能为负值"],
    ref: "负底坡拦截：S<0 提示不能为负值；零坡度合法（v=0）。" },
  { slug: "fluid/chezy-velocity",
    inputs: { C: "60", R: "0.8", S: "" },
    expect: ["请填写"],
    ref: "空坡度拦截：空值不得按 0 参与计算，提示请填写后再计算。" },
  { slug: "fluid/weber-number",
    inputs: { rho: "850", v: "3", L: "0.05", sig: "-0.03" },
    expect: ["必须为正数"],
    ref: "负表面张力拦截：σ<0 不得负负相除出正 We；ρ、L、σ 须 >0，速度 v 允许 0 与方向符号。" },
  {
    "slug": "fluid/bernoulli-pressure",
    "inputs": {
      "p1": "42",
      "v1": "42",
      "v2": "42",
      "rho": "42",
      "z1": "42",
      "z2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"rho\":\"42\",\"z1\":\"42\",\"z2\":\"42\"}，输出区含六个 42；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/buoyancy-force",
    "inputs": {
      "rho": "42",
      "V": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"V\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n74088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/capillary-rise",
    "inputs": {
      "gamma": "42",
      "th": "42",
      "rho": "42",
      "r": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n0.84"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gamma\":\"42\",\"th\":\"42\",\"rho\":\"42\",\"r\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n42\n42\n0.84」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/capillary-pressure",
    "inputs": {
      "g": "42",
      "D": "42"
    },
    "expect": [
      " ΔP (Pa) 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g\":\"42\",\"D\":\"42\"}，输出区含「 ΔP (Pa) 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/cavitation-number",
    "inputs": {
      "p": "42",
      "pv": "42",
      "rho": "42",
      "v": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.000 空化数 σ 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"pv\":\"42\",\"rho\":\"42\",\"v\":\"42\"}，输出区含「42\n42\n42\n42\n0.000 空化数 σ 0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/chezy-velocity",
    "inputs": {
      "C": "42",
      "R": "42",
      "S": "42"
    },
    "expect": [
      "力坡度乘积 RS 3111696.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C\":\"42\",\"R\":\"42\",\"S\":\"42\"}，输出区含「力坡度乘积 RS 3111696.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/froude-number",
    "inputs": {
      "v": "42",
      "L": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n1.000 弗劳德数 Fr 42.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"L\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n1.000 弗劳德数 Fr 42.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/hydrostatic-pressure",
    "inputs": {
      "rho": "42",
      "h": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"h\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n74088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/hydraulic-diameter",
    "inputs": {
      "A": "42",
      "P": "42"
    },
    "expect": [
      "0 湿周与面积比 0.25"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\",\"P\":\"42\"}，输出区含「0 湿周与面积比 0.25」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/kinematic-viscosity",
    "inputs": {
      "mu": "42",
      "rho": "42"
    },
    "expect": [
      " (mm²/s) 4.200e+1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mu\":\"42\",\"rho\":\"42\"}，输出区含「 (mm²/s) 4.200e+1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/manning-velocity",
    "inputs": {
      "n": "42",
      "R": "42",
      "S": "42"
    },
    "expect": [
      "42\n42\n42\n1.864"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"R\":\"42\",\"S\":\"42\"}，输出区含「42\n42\n42\n1.864」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/laplace-sphere-pressure",
    "inputs": {
      "g": "42",
      "R": "42"
    },
    "expect": [
      " ΔP (Pa) 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g\":\"42\",\"R\":\"42\"}，输出区含「 ΔP (Pa) 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/minor-loss-head",
    "inputs": {
      "K": "42",
      "v": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n882.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"K\":\"42\",\"v\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n882.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/pitot-velocity",
    "inputs": {
      "dP": "42",
      "rho": "42"
    },
    "expect": [
      " v (m/s) 5.091"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dP\":\"42\",\"rho\":\"42\"}，输出区含「 v (m/s) 5.091」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/orifice-discharge",
    "inputs": {
      "cd": "42",
      "a": "42",
      "dp": "42",
      "rho": "42"
    },
    "expect": [
      "42\n42\n42\n42\n2.495e+"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cd\":\"42\",\"a\":\"42\",\"dp\":\"42\",\"rho\":\"42\"}，输出区含「42\n42\n42\n42\n2.495e+」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/pressure-drop-darcy",
    "inputs": {
      "f": "42",
      "L": "42",
      "D": "42",
      "rho": "42",
      "v": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n1555848"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"L\":\"42\",\"D\":\"42\",\"rho\":\"42\",\"v\":\"42\"}，输出区含「42\n42\n42\n42\n42\n1555848」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/stagnation-pressure",
    "inputs": {
      "p": "42",
      "rho": "42",
      "v": "42"
    },
    "expect": [
      "压 q (Pa) 883.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"rho\":\"42\",\"v\":\"42\"}，输出区含「压 q (Pa) 883.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/poiseuille-flow",
    "inputs": {
      "dp": "42",
      "r": "42",
      "mu": "42",
      "L": "42"
    },
    "expect": [
      "Q (m³/s) 29094289564.895 Q (mL/s)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dp\":\"42\",\"r\":\"42\",\"mu\":\"42\",\"L\":\"42\"}，输出区含「Q (m³/s) 29094289564.895 Q (mL/s)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/stokes-settling",
    "inputs": {
      "r": "42",
      "rhop": "42",
      "rhof": "42",
      "mu": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n0.000000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"rhop\":\"42\",\"rhof\":\"42\",\"mu\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n42\n42\n0.000000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/venturi-flow-rate",
    "inputs": {
      "A1": "42",
      "A2": "42",
      "dP": "42",
      "rho": "42"
    },
    "expect": [
      "必须小于入口面积"
    ],
"ref": "入口与喉部同为 42 时缩颈段不存在、分母为 0，输出区提示喉部面积必须小于入口面积（旧版仅拦截 A2>A1，等面积漏成「—」）。"
  },
  {
    "slug": "fluid/volume-flow-rate",
    "inputs": {
      "a": "42",
      "v": "42"
    },
    "expect": [
      "积复算 (m2) 635040"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"v\":\"42\"}，输出区含「积复算 (m2) 635040」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/weber-number",
    "inputs": {
      "rho": "42",
      "v": "42",
      "L": "42",
      "sig": "42"
    },
    "expect": [
      "42\n42\n42\n42\n74088.0 韦伯数 We 3111696"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\",\"L\":\"42\",\"sig\":\"42\"}，输出区含「42\n42\n42\n42\n74088.0 韦伯数 We 3111696」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fluid/chezy-velocity",
    "inputs": { "C": "60" },
    "expect": ["4.243 流速 v (m/s)"],
    "ref": "单字段注入（2026-11-05 补 oninput）：仅改谢才系数 C=60、R/S 取默认 ⇒ v=60×√(0.5×0.01)=4.243；默认 C=50 为 3.536 ⇒ 强判别。"
  },
  {
    "slug": "fluid/capillary-rise",
    "inputs": { "gamma": "0.06" },
    "expect": ["24.49"],
    "ref": "单字段注入（2026-11-05 补 oninput）：仅改表面张力 γ=0.06 N/m、其余默认 ⇒ h=2×0.06/(1000×9.8×0.0005)×1000=24.49 mm；默认 γ=0.0728 为 29.71 ⇒ 强判别。"
  },
  {
    "slug": "fluid/capillary-pressure",
    "inputs": { "D": "0.002" },
    "expect": ["144.0 毛细压差 ΔP (Pa)"],
    "ref": "单字段注入（2026-11-05 补 oninput）：仅改管内径 D=0.002 m、γ 默认 ⇒ ΔP=4×0.072/0.002=144.0 Pa；默认 D=0.001 为 288.0 ⇒ 强判别。"
  },
  {
    "slug": "fluid/cavitation-number",
    "inputs": { "v": "12" },
    "expect": ["1.375"],
    "ref": "单字段注入（2026-11-05 补 oninput）：仅改流速 v=12 m/s、其余默认 ⇒ σ=(101325−2339)/(0.5×1000×144)=1.375；默认 v=10 为 1.980 ⇒ 强判别。"
  },
  {
    "slug": "fluid/poiseuille-flow",
    "clicks": [
      "var d=document.getElementById;function g(id,v){d(id).value=v;calcTool();return String(d('result').innerHTML);}var a=g('r','0'),b=g('r','-0.01');d('r').value='0.01';var c=g('dp','-1000');var ok=[a,b,c].every(function(x){return x.indexOf('均须为正数')>=0&&x.indexOf('Q (m³/s)')<0;});document.getElementById('__tbProbe').textContent='POIS164 '+(ok?'OK':'BAD a='+a.slice(0,30)+' b='+b.slice(0,30)+' c='+c.slice(0,30));"
    ],
    "expect": ["POIS164 OK"],
    "ref": "第1066批 N164：管半径 r=0 → 旧版 Q=0 当正常结果；r=-0.01 → 四次方抹符号与 +0.01 同值；dp=-1000 → 负流量。旧版三者均渲染 Q 卡无守卫；新版 calcTool 对 dp/r/mu/L 统一正有限校验，三者均清空结果并提示「压差、管半径、黏度与管长均须为正数」。哨兵要求三场景全部被拦截且不含 Q 卡，默认正输入（dp1000/r0.01）不触发 ⇒ 依赖 clicks 注入，强判别零逃生。"
  },
  { slug: "fluid/poiseuille-flow",
    clicks: ["var __ln=0;TBKit={util:{isEn:function(){return false;}},chart:{line:function(sel){__ln++;var e=typeof sel==='string'?document.getElementById(sel.replace('#','')):sel;if(e)e.innerHTML='DRAWN';}},matrix:{table:function(){}},history:{record:function(){},list:function(){return [];},mount:function(){}},preset:{bar:function(){}}};var c=document.getElementById('poiChart');document.getElementById('r').value='-1';c.innerHTML='OLD';calcTool();var bad=__ln===0&&c.innerHTML==='';document.getElementById('r').value='0.01';calcTool();var ok=bad&&__ln===2;document.getElementById('__tbProbe').textContent='POISCHART '+(ok?'OK':'BAD ln='+__ln+' bad='+bad+' html='+c.innerHTML);"],
    expect: ["POISCHART OK"],
    "ref": "负半径非法态清图后外层 sweep 绘图不得重绘；恢复有效半径后 Q/R 双图各绘制 1 次。"
  },
  {
    "slug": "fluid/bernoulli-pressure",
    "clicks": ["var d=document.getElementById;function g(v){d('rho').value=v;calcTool();return String(d('result').innerHTML);}var a=g('-1000'),b=g('0');d('rho').value='1000';var c=g('1000');var ok=a.indexOf('密度 ρ 必须为正数')>=0&&a.indexOf('P₂')<0&&b.indexOf('密度 ρ 必须为正数')>=0&&b.indexOf('P₂')<0&&c.indexOf('P₂ (Pa)')>=0;document.getElementById('__tbProbe').textContent='BERNNEG '+(ok?'OK':'BAD a='+a.slice(0,25));"],
    "expect": ["BERNNEG OK"],
    "ref": "12-N82 负密度守卫：ρ=-1000/0 旧版照常算 P₂（负密度压力反升、ρ=0 压差归零），新版拦截并清空结果；ρ=1000 合法仍出 P₂。哨兵要求两非法态均提示且无 P₂ 卡、合法态有 P₂，依赖 clicks 注入，默认态不命中。"
  },
  {
    "slug": "fluid/bernoulli-pressure",
    "clicks": ["var d=document.getElementById;d('p1').value='101325';d('v1').value='1';d('v2').value='1';d('rho').value='1000';d('z1').value='0';d('z2').value='5';calcTool();var b=d('result').innerHTML.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');var ok=b.indexOf('49.05')>=0&&b.indexOf('-49.05')>=0&&b.indexOf('重力压差')>=0;d('__tbProbe').textContent='BERZ '+(ok?'OK':'BAD');"],
    "expect": ["BERZ OK"],
    "ref": "12-N81 高度项兑现：等高同速 P₂=101325 Pa；下游高 5 m 时重力压差 −49.05 kPa、总压差 49.05 kPa。旧版无 z1/z2 输入，仍算 P₁，哨兵不命中。"
  },
  {
    "slug": "fluid/bernoulli-pressure",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fluid/bernoulli-pressure.html','utf8');var ok=h.indexOf('伯努利压力随流速二次下降')>=0&&h.indexOf('伯努利压力随流速线性下降')<0&&h.indexOf('文丘里缩颈')>=0&&h.indexOf('示例 2×')<0&&h.indexOf('ρg(z₁ − z₂)')>=0;document.getElementById('__tbProbe').textContent='BERCHART '+(ok?'OK':'BAD');"],
    "expect": ["BERCHART OK"],
    "ref": "12-N81/N83：公式与图表明确二次下降和高差项，预设改真实工况不再全量同乘。旧版公式/标题/预设不符 ⇒ 变红。默认态不产生该串，零逃生。"
  },
{
  slug: "fluid/capillary-pressure",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/fluid/capillary-pressure.html','utf8');var ok=h.indexOf('Math.max(D,1e-12)')<0&&h.indexOf('Math.max(g,1e-12)')<0&&h.indexOf('(g/D).toFixed(2)')>=0;document.getElementById('__tbProbe').textContent='CAPMIN '+(ok?'OK':'BAD');"],
  expect: ["CAPMIN OK"],
  ref: "辅助项必须用实际输入分母：D=1e-13 时 γ/D 应为 7.2e11 Pa，旧实现钳到 1e-12 只得 7.2e10 Pa，且与主压差 4γ/D 不自洽。"
},
{
  slug: "fluid/orifice-discharge",
  inputs: {cd:"42",a:"42",dp:"42",rho:"42"},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fluid/orifice-discharge.html','utf8');var c=h.split('输入孔口面积、压差 ΔP、流体密度 ρ 与流量系数').length-1;var ok=c===4&&h.indexOf('输入孔口面积、水头与流量系数')<0;document.getElementById('__tbProbe').textContent='ORFMETA '+(ok?'OK':'BAD'+c);"],
  expect: ["ORFMETA OK"],
  ref: "搜索/分享/结构化描述必须与实际输入字段一致：页面输入压差与密度，没有水头输入，四处描述统一为压差 ΔP。"
},
{
  slug: "fluid/laplace-sphere-pressure",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fluid/laplace-sphere-pressure.html','utf8');var c=h.split('可选肥皂泡双界面 4γ/R').length-1;var ok=c>=4&&h.indexOf('用于分析肥皂泡、液滴及肺泡')<0&&h.indexOf('Math.max(R,1e-12)')<0;document.getElementById('__tbProbe').textContent='LAPMETA '+(ok?'OK':'BAD'+c);"],
  expect: ["LAPMETA OK"],
  ref: "搜索/分享描述必须说明默认单界面 2γ/R、可选肥皂泡双界面 4γ/R；辅助行用实际 R 与 γ 作分母，不再按 1e-12 截断。"
},

  // —— 第十六波 fluid 分片回归（2026-12-08）——
  { slug: "fluid/buoyancy-force",
    inputs: { rho: "1000", V: "0.0000001", g: "9.8" },
    expect: ["0.00098"],
    ref: "小体积非零不得舍入成 0：F=1000·9.8·1e-7=0.00098 N，旧版固定两位小数显示 0.00 且历史 result 记 0；新版按有效数字保留 0.00098，历史存原始浮力。" },
  { slug: "fluid/stagnation-pressure",
    inputs: { p: "101325", rho: "-1.2", v: "10" },
    expect: ["必须为正数"],
    ref: "负密度拦截：ρ=-1.2 旧版算出动压 -60 Pa、p0=101265 并写历史、图表保留旧曲线；新版要求密度>0，清空结果/明细表/图表/历史，不写旧结论。" },
  { slug: "fluid/froude-number",
    inputs: { v: "0.9999", L: "1", g: "1" },
    expect: ["0.999900", "接近临界"],
    ref: "近临界亚临界：Fr=0.9999，旧版显示 1.000 + 缓流，与 v=1.0001 无法区分；新版近阈值（|Fr−1|≤0.001）给 6 位小数并标注接近临界，流态判定仍用未舍入值。" },
  { slug: "fluid/froude-number",
    inputs: { v: "1.0001", L: "1", g: "1" },
    expect: ["1.000100", "急流"],
    ref: "近临界超临界：Fr=1.0001，显示 1.000100 与急流（超临界, 接近临界），与 0.9999 例结论相反但显示可辨；差值行 Fr−1=+0.000100。" },
  { slug: "fluid/kinematic-viscosity",
    clicks: ["document.getElementById('mu').value='1e-8';document.getElementById('rho').value='1000';var s=__kviSweep();var ok=s&&s.dV&&s.dV.length===8&&Math.abs(s.dV[0]-(1e-8/600*1e6))<1e-12&&s.dN===undefined&&s.dS===undefined;document.getElementById('__tbProbe').textContent='KVIRAW '+(ok?'OK':'BAD '+JSON.stringify(s&&s.dV&&s.dV[0]));"],
    expect: ["KVIRAW OK"],
    ref: "图表不提前舍入：μ=1e-8 Pa·s 时各密度点 ν·1e6 为 1.67e-5…6.25e-6 非零，旧版四位/三位小数舍入全零、且两条同量纲（mm²/s 与 cSt）曲线重复；新版单系列保留原始 mm²/s(=cSt) 值。" },
  { slug: "fluid/hydrostatic-pressure",
    clicks: ["var __all=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(h,cfg){__all.push(cfg.rows);}},history:{record:function(){},mount:function(){},list:function(){return [];}},preset:{bar:function(){}},chart:{line:function(){}}};document.getElementById('rho').value='1025';document.getElementById('h').value='25';document.getElementById('g').value='9.81';__hydrostatic_pressureExtras();var main=__all.find(function(r){return r[0]&&r[0][0]==='表压 P_g (Pa)';});var ok=main&&main.length===5&&main[4][0]==='质量水头 ρh (kg/m²)'&&main[4][1]==='25625.000';document.getElementById('__tbProbe').textContent='HPMIX '+(ok?'OK':'BAD '+JSON.stringify(__all));"],
    expect: ["HPMIX OK"],
    ref: "明细项目名按当前语言进入行数据：五行（表压×2/绝压×2/质量水头）与 CSV 同源；旧版质量水头行固定中文，英文态导出仍是中文。" },
  { slug: "fluid/cavitation-number",
    clicks: ["document.getElementById('p').value='';calcTool();var s=__cavSweep();var c=document.getElementById('cavChart').innerHTML;var ok=s===null&&c==='';document.getElementById('__tbProbe').textContent='CAVEMPTY '+(ok?'OK':'BAD '+JSON.stringify(s));"],
    expect: ["CAVEMPTY OK"],
    ref: "空 p 时主结果提示必填，扫描绘图也必须停止：旧 __cavSweep 只判 num() 转出的 0 有限，仍返回负空化数曲线；现同时校验原始输入有限性与分母范围，返回 null 并清空 cavChart。" },
  { slug: "fluid/capillary-rise",
    clicks: ["document.getElementById('gamma').value='';calcTool();var s=__carSweep();var c=document.getElementById('carChart').innerHTML;var ok=s===null&&c==='';document.getElementById('__tbProbe').textContent='CAREMPTY '+(ok?'OK':'BAD '+JSON.stringify(s));"],
    expect: ["CAREMPTY OK"],
    ref: "空表面张力 γ 时主结果提示必填，扫描绘图也必须停止：旧 __carSweep 只读 num() 得 0，仍绘全零曲线；现校验原始输入有限性，返回 null 并清空 carChart。" },
  { slug: "fluid/pressure-drop-darcy",
    clicks: ["var __ln=0;TBKit={util:{isEn:function(){return false;}},chart:{line:function(sel){__ln++;var e=typeof sel==='string'?document.getElementById(sel.replace('#','')):sel;if(e)e.innerHTML='DRAWN';}},matrix:{table:function(){}},history:{record:function(){},list:function(){return [];},mount:function(){}},preset:{bar:function(){}}};var c=document.getElementById('pddChart');document.getElementById('v').value='-1';c.innerHTML='OLD';calcTool();var bad=__ln===0&&c.innerHTML==='';document.getElementById('v').value='2';calcTool();var ok=bad&&__ln===1&&c.innerHTML==='DRAWN';document.getElementById('__tbProbe').textContent='PDDCHART '+(ok?'OK':'BAD ln='+__ln+' html='+c.innerHTML);"],
    expect: ["PDDCHART OK"],
    ref: "负流速非法态清图后不得被外层图表包装器重绘；恢复有效流速后按 1 次调用重绘。f/L=0 属合法边界不再与扫描守卫冲突。" },
  { slug: "fluid/orifice-discharge",
    clicks: ["var __ln=0;TBKit={util:{isEn:function(){return false;}},chart:{line:function(sel){__ln++;var e=typeof sel==='string'?document.getElementById(sel.replace('#','')):sel;if(e)e.innerHTML='DRAWN';}},matrix:{table:function(){}},history:{record:function(){},list:function(){return [];},mount:function(){}},preset:{bar:function(){}}};var c=document.getElementById('ordChart');document.getElementById('dp').value='-1';c.innerHTML='OLD';calcTool();var bad=__ln===0&&c.innerHTML==='';document.getElementById('dp').value='5000';calcTool();var ok=bad&&__ln===2;document.getElementById('__tbProbe').textContent='ORDCHART '+(ok?'OK':'BAD ln='+__ln+' bad='+bad+' html='+c.innerHTML);"],
    expect: ["ORDCHART OK"],
    ref: "负压差非法态不得重绘流量/流速双图；恢复有效压差后双图各绘制 1 次。" },
  { slug: "fluid/pitot-velocity",
    clicks: ["var __ln=0;TBKit={util:{isEn:function(){return false;}},chart:{line:function(sel){__ln++;var e=typeof sel==='string'?document.getElementById(sel.replace('#','')):sel;if(e)e.innerHTML='DRAWN';}},matrix:{table:function(){}},history:{record:function(){},list:function(){return [];},mount:function(){}},preset:{bar:function(){}}};var c=document.getElementById('ptvChart');document.getElementById('dP').value='-1';c.innerHTML='OLD';calcTool();var bad=__ln===0&&c.innerHTML==='';document.getElementById('dP').value='500';calcTool();var ok=bad&&__ln===2;document.getElementById('__tbProbe').textContent='PTVCHART '+(ok?'OK':'BAD ln='+__ln+' bad='+bad+' html='+c.innerHTML);"],
    expect: ["PTVCHART OK"],
    ref: "负动压差非法态清图后不得重绘双图；恢复有效动压差后双图各绘制 1 次。" },
  { slug: "fluid/minor-loss-head",
    clicks: ["var __ln=0;TBKit={util:{isEn:function(){return false;}},chart:{line:function(sel){__ln++;var e=typeof sel==='string'?document.getElementById(sel.replace('#','')):sel;if(e)e.innerHTML='DRAWN';}},matrix:{table:function(){}},history:{record:function(){},list:function(){return [];},mount:function(){}},preset:{bar:function(){}}};var c=document.getElementById('mlhChart');document.getElementById('v').value='-1';c.innerHTML='OLD';calcTool();var bad=__ln===0&&c.innerHTML==='';document.getElementById('v').value='2';calcTool();var ok=bad&&__ln===1&&c.innerHTML==='DRAWN';document.getElementById('__tbProbe').textContent='MLHCHART '+(ok?'OK':'BAD ln='+__ln+' html='+c.innerHTML);"],
    expect: ["MLHCHART OK"],
    ref: "负流速非法态不得重绘局部水头损失图；恢复有效流速后重绘 1 次。" }

];

async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "fluid/chezy-velocity",
    inputs: { C:"50", R:"1", S:"0.001" },
    clicks: ["calcTool();calcTool();document.getElementById('C').value='';calcTool();var d=document.getElementById('chezy_velocityDiff').innerHTML;document.getElementById('__tbProbe').textContent='CHVDIFF '+((d==='')?'OK':'BAD '+d.slice(0,60));"],
    expect: ["CHVDIFF OK"],
    ref: "复核失败：无效态只清表图，旧“与上次计算相比”仍保留。现 __chezyClear 同步清空 chezy_velocityDiff。" },
];
  const __allCases = CASES.concat(__legacyCases);
  const cases = only.length ? __allCases.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases;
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

  console.log("==== fluid calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();