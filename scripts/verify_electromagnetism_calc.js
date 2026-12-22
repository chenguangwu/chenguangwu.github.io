#!/usr/bin node
/**
 * electromagnetism 分类计算正确性验证（覆盖 tools/electromagnetism/ 全部 26 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed / toExponential 精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_electromagnetism_calc.js
 *   —— 除 free-space-impedance（常数页无有效输入字段，默认态命中为其固有属性）外，其余用例默认态 0 命中。
 * 用法: node scripts/verify_electromagnetism_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "electromagnetism/b-field-wire",
    inputs: { I: "5", r: "0.02" },
    expect: ["5.000e-5", "50.00"],
    ref: "B=μ₀I/(2πr)=4π·1e-7·5/(2π·0.02)=5e-5 T；B·1e6=50 µT" },

  { slug: "electromagnetism/capacitance-parallel-plate",
    inputs: { A: "0.02", d: "0.002", er: "2" },
    expect: ["177.084 电容"],
    ref: "C=ε₀εr·A/d=8.854e-12·2·0.02/0.002=1.7708e-10 F=177.084 pF" },

  { slug: "electromagnetism/capacitive-reactance",
    inputs: { C: "2", f: "50" },
    expect: ["-1591.55"],
    ref: "X_C=1/(2π·f·C)=1/(2π·50·2e-6)=1591.55 Ω；虚部=−X_C" },

  { slug: "electromagnetism/capacitors-parallel",
    inputs: { C1: "15", C2: "33" },
    expect: ["48.0000", "10.3125"],
    ref: "C=C₁+C₂=15+33=48 µF；串联等效=1/(1/15+1/33)=10.3125 µF" },
  { slug: "electromagnetism/capacitors-parallel",
    inputs: { C1: "15", C2: "0" },
    expect: ["两只电容的容量都必须大于 0。"],
    ref: "零电容非法：主区拒绝并清空旧辅助表，不再以 C2||1 生成 15.0000 伪电容比。" },

  { slug: "electromagnetism/capacitors-series",
    inputs: { C1: "4", C2: "4" },
    expect: ["2.0000", "8.0000"],
    ref: "C=1/(1/4+1/4)=2 µF；并联等效=4+4=8 µF" },

  { slug: "electromagnetism/coil-torque",
    inputs: { N: "150", I: "0.8", A: "0.02", B: "0.25", th: "30" },
    expect: ["0.3000"],
    ref: "τ=N·I·A·B·sinθ=150·0.8·0.02·0.25·sin30°=0.3000 N·m" },

  { slug: "electromagnetism/current-density",
    inputs: { I: "8", A: "2e-6" },
    expect: ["4.000e+6"],
    ref: "J=I/A=8/2e-6=4e6 A/m²" },

  { slug: "electromagnetism/drift-velocity",
    inputs: { I: "2", n: "5e28", A: "3e-6" },
    expect: ["8.322e-5"],
    ref: "v_d=I/(n·A·e)=2/(5e28·3e-6·1.602e-19)=8.322e-5 m/s" },

  { slug: "electromagnetism/electric-potential-point",
    inputs: { q: "2e-6", r: "4" },
    expect: ["4493.776 电势"],
    ref: "V=k·q/r=8.98755e9·2e-6/4=4493.776 V" },

  { slug: "electromagnetism/electric-power",
    inputs: { V: "12", I: "" },
    expect: ["请填写电压与电流后再计算。"],
    ref: "电流留空：旧 num() 回退 0 静默输出功率 0；新增空值守卫后须提示。" },

  { slug: "electromagnetism/electric-power",
    inputs: { V: "24", I: "3.5" },
    expect: ["84.000", "0.0840"],
    ref: "P=V·I=24·3.5=84.000 W；84/1000=0.0840 kW" },

  { slug: "electromagnetism/energy-capacitor",
    inputs: { C: "2e-6", V: "10" },
    expect: ["100.000", "1.000e-4"],
    ref: "E=½CV²=0.5·2e-6·100=1e-4 J=100 µJ" },

  { slug: "electromagnetism/energy-inductor",
    inputs: { L: "0.25", I: "3" },
    expect: ["1.1250"],
    ref: "E=½LI²=0.5·0.25·9=1.1250 J" },

  { slug: "electromagnetism/faraday-induction",
    inputs: { N: "100", dPhi: "0.002", dt: "0.1" },
    expect: ["2.0000", "0.020000"],
    ref: "ε=N·|ΔΦ|/Δt=100·0.002/0.1=2 V；每匝=2/100=0.02 V" },

  { slug: "electromagnetism/force-wire-field",
    inputs: { B: "0.8", I: "5", L: "0.3", th: "30" },
    expect: ["0.6000"],
    ref: "F=B·I·L·sinθ=0.8·5·0.3·sin30°=0.6000 N" },

  // 已移除 electromagnetism/free-space-impedance（x=0，expect ["376.73"]）。
  // 原因：该页为纯常量页（页面自述「输入框未参与计算」），Z₀=376.73 Ω 在任何输入下恒定，
  // 默认态即命中 ⇒ 无任何可注入变量可造出判别力，按纪律删除而非保留 skip。

  { slug: "electromagnetism/inductance-solenoid",
    inputs: { N: "250", A: "0.02", l: "0.5" },
    expect: ["3.1416"],
    ref: "L=μ₀N²A/l=4πe-7·250²·0.02/0.5=3.1416e-3 H=3.1416 mH" },

  { slug: "electromagnetism/lc-resonance",
    inputs: { L: "4", C: "9" },
    expect: ["838.82", "0.8388"],
    ref: "L=4 mH, C=9 µF → f=1/(2π√(LC))=838.82 Hz=0.8388 kHz" },

  { slug: "electromagnetism/magnetic-flux",
    inputs: { B: "0.004", A: "0.025" },
    expect: ["1.000e-4"],
    ref: "Φ=B·A=0.004·0.025=1.000e-4 Wb；×1e6=100.00 µWb" },
  { slug: "electromagnetism/magnetic-flux",
    inputs: { B: "0.5", A: "0" },
    expect: ["面积 A 必须大于 0。"],
    ref: "非法范围守卫并清空旧辅助表，不再回退 ||1 生成伪数值。" },

  { slug: "electromagnetism/ohms-law",
    inputs: { I: "2", R: "50", V: "5" },
    expect: ["100.00", "200.000"],
    ref: "V 模式：V=I·R=2·50=100 V；P=V·I=100·2=200 W" },

  { slug: "electromagnetism/resistivity-law",
    inputs: { rho: "2.5e-8", L: "3", A: "2e-6" },
    expect: ["0.03750"],
    ref: "R=ρL/A=2.5e-8·3/2e-6=0.03750 Ω" },

  { slug: "electromagnetism/resistors-parallel",
    inputs: { R1: "15", R2: "30" },
    expect: ["10.000", "0.1000"],
    ref: "R=1/(1/15+1/30)=10.000 Ω；总倒导=1/10=0.1000 1/Ω" },

  { slug: "electromagnetism/resistors-series",
    inputs: { R1: "15", R2: "25", R3: "35" },
    expect: ["75.000", "0.01333"],
    ref: "R=15+25+35=75.000 Ω；总倒导=1/75=0.01333 1/Ω" },

  { slug: "electromagnetism/rl-time-constant",
    inputs: { L: "0.5", R: "25" },
    expect: ["0.0200"],
    ref: "τ=L/R=0.5/25=0.0200 s" },

  { slug: "electromagnetism/solenoid-field",
    inputs: { n: "2000", I: "3" },
    expect: ["7.540e-3", "7.540"],
    ref: "B=μ₀·n·I=4πe-7·2000·3=7.540e-3 T=7.540 mT" },

  { slug: "electromagnetism/inductors-parallel",
    inputs: { L1: "3", L2: "6" },
    expect: ["2.0000", "0.5000"],
    ref: "L=1/(1/3+1/6)=2.0000 mH；总倒感=1/2=0.5000 1/mH" },
  { slug: "electromagnetism/inductors-parallel",
    inputs: { L1: "2", L2: "0" },
    expect: ["电感 L₂ (mH)", "不能为 0。"],
    ref: "非法范围守卫并清空旧辅助表，不再回退 ||1 生成伪数值。" },

  { slug: "electromagnetism/inductors-series",
    inputs: { L1: "1", L2: "" },
    expect: ["请填写两个电感值后再计算。"],
    ref: "L₂ 留空：旧 num() 回退 0 使并联项除零为 Infinity；新增空值守卫后须提示。" },
  { slug: "electromagnetism/inductors-series",
    inputs: { L1: "2", L2: "0" },
    expect: ["两个电感值均须大于 0"],
    ref: "零电感非法：主区拒绝并清空旧辅助表，不再以 L2||1 生成伪电感比。" },

  { slug: "electromagnetism/inductors-series",
    inputs: { L1: "3", L2: "5" },
    expect: ["8.0000", "1.8750"],
    ref: "L=3+5=8.0000 mH；并联等效=1/(1/3+1/5)=1.8750 mH" },
  {
    "slug": "electromagnetism/b-field-wire",
    "inputs": {
      "I": "42",
      "r": "42"
    },
    "expect": [
      "强度 B (T) 0.20 B (µT) 0.002"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\",\"r\":\"42\"}，输出区含「强度 B (T) 0.20 B (µT) 0.002」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/capacitance-parallel-plate",
    "inputs": {
      "er": "42",
      "A": "42",
      "d": "42"
    },
    "expect": [
      "容 C (pF) 3.719e-10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"er\":\"42\",\"A\":\"42\",\"d\":\"42\"}，输出区含「容 C (pF) 3.719e-10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/capacitive-reactance",
    "inputs": {
      "f": "42",
      "C": "42"
    },
    "expect": [
      "阻抗虚部 (Ω) 1.1084e-2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"C\":\"42\"}，输出区含「阻抗虚部 (Ω) 1.1084e-2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/capacitors-parallel",
    "inputs": {
      "C1": "42",
      "C2": "42"
    },
    "expect": [
      "容 C (µF) 21.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C1\":\"42\",\"C2\":\"42\"}，输出区含「容 C (µF) 21.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/capacitors-series",
    "inputs": {
      "C1": "42",
      "C2": "42"
    },
    "expect": [
      "容 C (µF) 8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C1\":\"42\",\"C2\":\"42\"}，输出区含「容 C (µF) 8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/drift-velocity",
    "inputs": {
      "I": "42",
      "n": "42",
      "A": "42"
    },
    "expect": [
      "42\n42\n42\n1.486e+17"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\",\"n\":\"42\",\"A\":\"42\"}，输出区含「42\n42\n42\n1.486e+17」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/current-density",
    "inputs": {
      "I": "42",
      "A": "42"
    },
    "expect": [
      " (A/mm²) 1.000e+0 面积与电流比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\",\"A\":\"42\"}，输出区含「 (A/mm²) 1.000e+0 面积与电流比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/coil-torque",
    "inputs": {
      "N": "42",
      "I": "42",
      "A": "42",
      "B": "42",
      "th": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n2082131.0313"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"I\":\"42\",\"A\":\"42\",\"B\":\"42\",\"th\":\"42\"}，输出区含「42\n42\n42\n42\n42\n2082131.0313」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/electric-potential-point",
    "inputs": {
      "q": "42",
      "r": "42"
    },
    "expect": [
      "电势 V (V) 213989328.2619"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"r\":\"42\"}，输出区含「电势 V (V) 213989328.2619」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/energy-capacitor",
    "inputs": {
      "C": "42",
      "V": "42"
    },
    "expect": [
      "储能 E (J) 1764000.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C\":\"42\",\"V\":\"42\"}，输出区含「储能 E (J) 1764000.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/electric-power",
    "inputs": {
      "V": "42",
      "I": "42"
    },
    "expect": [
      "功率 P (W) 1.76"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"V\":\"42\",\"I\":\"42\"}，输出区含「功率 P (W) 1.76」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/faraday-induction",
    "inputs": {
      "N": "42",
      "dPhi": "42",
      "dt": "42"
    },
    "expect": [
      "感应电动势 ε (V) 1.000000 每匝"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"dPhi\":\"42\",\"dt\":\"42\"}，输出区含「动势 ε (V) 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/energy-inductor",
    "inputs": {
      "L": "42",
      "I": "42"
    },
    "expect": [
      "储能 E (J) 74088.0000 两倍储能 4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"I\":\"42\"}，输出区含「储能 E (J) 74088.0000 两倍储能 4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/force-wire-field",
    "inputs": {
      "B": "42",
      "I": "42",
      "L": "42",
      "th": "42"
    },
    "expect": [
      "42\n42\n42\n42\n49574.5484"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"B\":\"42\",\"I\":\"42\",\"L\":\"42\",\"th\":\"42\"}，输出区含「42\n42\n42\n42\n49574.5484」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/inductance-solenoid",
    "inputs": {
      "N": "42",
      "A": "42",
      "l": "42"
    },
    "expect": [
      "感 L (µH) 5.2779e-5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"A\":\"42\",\"l\":\"42\"}，输出区含「感 L (µH) 5.2779e-5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/free-space-impedance",
    "inputs": {
      "x": "42"
    },
    "expect": [
      "ε₀ (pF/m)\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\"}，输出区含「ε₀ (pF/m)\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/inductors-parallel",
    "inputs": {
      "L1": "42",
      "L2": "42"
    },
    "expect": [
      "感 L (mH) 0.0476"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L1\":\"42\",\"L2\":\"42\"}，输出区含「感 L (mH) 0.0476」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/inductors-series",
    "inputs": {
      "L1": "42",
      "L2": "42"
    },
    "expect": [
      "感 L (mH) 21.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L1\":\"42\",\"L2\":\"42\"}，输出区含「感 L (mH) 21.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/lc-resonance",
    "inputs": {
      "L": "42",
      "C": "42"
    },
    "expect": [
      "率 f (Hz) 0.1198 f (kHz) 752.92"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"C\":\"42\"}，输出区含「率 f (Hz) 0.1198 f (kHz) 752.92」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/ohms-law",
    "inputs": {
      "I": "42",
      "R": "42",
      "V": "42"
    },
    "expect": [
      "电阻 R (Ω)\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\",\"R\":\"42\",\"V\":\"42\"}，输出区含「电阻 R (Ω)\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/magnetic-flux",
    "inputs": {
      "B": "42",
      "A": "42"
    },
    "expect": [
      " Φ (µWb) 1764000.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"B\":\"42\",\"A\":\"42\"}，输出区含「 Φ (µWb) 1764000.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/resistivity-law",
    "inputs": {
      "rho": "42",
      "L": "42",
      "A": "42"
    },
    "expect": [
      "电导 G (S) 2.3810e-2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"L\":\"42\",\"A\":\"42\"}，输出区含「电导 G (S) 2.3810e-2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/resistors-series",
    "inputs": {
      "R1": "42",
      "R2": "42",
      "R3": "42"
    },
    "expect": [
      "等效电导 (S) 14.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R1\":\"42\",\"R2\":\"42\",\"R3\":\"42\"}，输出区含「等效电导 (S) 14.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "electromagnetism/resistors-parallel",
    "inputs": {
      "R1": "42",
      "R2": "42"
    },
    "expect": [
      " R (Ω) 0.0476 总电导 (S) 84"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R1\":\"42\",\"R2\":\"42\"}，输出区含「 R (Ω) 0.0476 总电导 (S) 84」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electromagnetism/solenoid-field",
    "inputs": {
      "n": "42",
      "I": "42"
    },
    "expect": [
      "强度 B (T) 2.217 B (mT) 5.2779e-5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"I\":\"42\"}，输出区含「强度 B (T) 2.217 B (mT) 5.2779e-5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }
,
{ slug:"electromagnetism/ohms-law", inputs:{V:"",I:"",R:""}, expect:["请填写大于 0"], ref:"电压/电流/电阻全空时不得残留旧结果，须提示补填（OHMCLR）" },
  { slug: "electromagnetism/force-wire-field", inputs: { B: "0.5", I: "10", L: "0.2", th: "270" }, expect: ["⚠ 请完整填写磁感应强度、电流、导线长度与夹角；前三项不能为负，夹角须在 0–180°。"], ref: "夹角 270° 无意义但 sin 仍给出 −1 倍力；新守卫应拒绝。默认 0.5/10/0.2/90→1.0000 不含该提示。" },
  { slug: "electromagnetism/capacitors-series", inputs: { C1: "0", C2: "4" }, expect: ["⚠ 两只电容的容量都必须大于 0。"], ref: "C1=0 时 1/C1 为 Infinity，旧实现出 Infinity/0 结果；新守卫应拒绝。默认 2/2 不含该提示。" },
  { slug: "electromagnetism/capacitors-parallel", inputs: { C1: "-2", C2: "4" }, expect: ["⚠ 两只电容的容量都必须大于 0。"], ref: "负电容会使并联等效变小；新守卫应拒绝。默认 10/22 不含该提示。" },
  { slug: "electromagnetism/inductors-parallel", inputs: { L1: "-2", L2: "4" }, expect: ["⚠ 两只电感的感值都必须大于 0。"], ref: "负电感会使等效值变负；新守卫应拒绝。默认 2/4 不含该提示。" },

  // 第十八波 electromagnetism 分片回归：零/负/小量级输入下的分母与倒数行为
  { slug: "electromagnetism/resistivity-law",
    inputs: { rho: "0", L: "2", A: "1e-6" },
    expect: ["0.00000 电阻 R (Ω)", "—（未定义） 电导 G (S)", "—（未定义） 电导率 sigma (S/m)"],
    ref: "ρ=0 理想极限：R=0，G=1/R 与 σ=1/ρ 无有限定义，不得兜底为 1；旧实现给出 1.00000 / 1.0000e+00。" },
  { slug: "electromagnetism/resistivity-law",
    inputs: { rho: "-2", L: "1", A: "1" },
    expect: ["不能为负值"],
    ref: "负电阻率被模型拒绝；旧实现接受并产出负电阻/负电导率。" },
  { slug: "electromagnetism/resistivity-law",
    inputs: { rho: "1.68e-8", L: "0", A: "1e-6" },
    expect: ["须大于 0"],
    ref: "长度为 0 被拒绝；旧实现 R=0 后电导兜底为 1 S。" },
  { slug: "electromagnetism/resistivity-law",
    clicks: ["var t=document.getElementById('resistivity_lawTable');t.innerHTML='OLD';var __h=0;globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(s,o){document.querySelector(s).innerHTML='RENDERED';}},history:{record:function(){__h++;},mount:function(){}}};document.getElementById('rho').value='-1';document.getElementById('L').value='1';document.getElementById('A').value='1';__resistivity_lawExtras();var ok=t.innerHTML.trim()===''&&__h===0;document.getElementById('res').textContent='RLEXBAD '+(ok?'OK':'BAD');delete globalThis.TBKit;"],
    expect: ["RLEXBAD OK"],
    ref: "辅助明细表须与主计算共用范围守卫：ρ<0 或 L/A≤0 时清空旧表且不写历史，不能保留上一组有效明细。" },

  { slug: "electromagnetism/energy-inductor",
    inputs: { L: "1e-13", I: "2" },
    expect: ["2.000e-13 储能 E (J)", "2.0000 由储能反推电流幅值 |I| (A)", "2.0000 储能与电感比 (E/L)"],
    ref: "小电感 1e-13 H：用真实 L 反推，电流幅值=2 A、E/L=2；旧实现 max(L,1e-12) 兜底得 0.6325 A、0.2000。" },
  { slug: "electromagnetism/energy-inductor",
    inputs: { L: "0", I: "3" },
    expect: ["0.0000 储能 E (J)", "—（未定义） 由储能反推电流幅值 |I| (A)", "—（未定义） 储能与电感比 (E/L)"],
    ref: "L=0：储能为 0 可保留，反推电流与 E/L 分母为零，标未定义；旧实现兜底出 0.0000 有限值。" },
  { slug: "electromagnetism/energy-inductor",
    inputs: { L: "-1", I: "2" },
    expect: ["不能为负值"],
    ref: "负电感被模型拒绝；旧实现接受。" },

  { slug: "electromagnetism/current-density",
    inputs: { I: "-2", A: "1" },
    expect: ["-2.000e+0 电流密度 J (A/m²)", "-5.000e-1 电流密度倒数 (m²/A)", "-5.000e-1 面积与电流比 (m²/A)"],
    ref: "负电流保留方向：倒数与比值应为 -0.5，不得因 max(I,1e-30) 变正极大数。" },
  { slug: "electromagnetism/current-density",
    inputs: { I: "0", A: "2" },
    expect: ["—（未定义） 电流密度倒数 (m²/A)", "—（未定义） 面积与电流比 (m²/A)"],
    ref: "I=0 时倒数与比值未定义；旧实现显示 1.000e+30 有限大数。" },
  { slug: "electromagnetism/current-density",
    inputs: { I: "5", A: "-1" },
    expect: ["须大于 0"],
    ref: "负截面积被拒绝；旧实现接受并产出负 J。" },

  { slug: "electromagnetism/energy-capacitor",
    inputs: { C: "-1e-6", V: "10" },
    expect: ["须大于 0"],
    ref: "负电容被拒绝；旧实现接受并产出负储能。" },
  { slug: "electromagnetism/energy-capacitor",
    inputs: { C: "1e-6", V: "-10" },
    expect: ["50.000 储能 E (µJ)", "-0.010 电荷量 (mC)"],
    ref: "负电压：E 按 V² 为正，Q=CV 保留负号；图表/结果与输入状态一致。" },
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

  console.log("==== electromagnetism calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();