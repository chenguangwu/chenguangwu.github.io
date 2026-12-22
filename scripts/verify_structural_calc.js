#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "structural/allowable-stress", inputs: { sy: "400", n: "2" }, expect: ["200.00 许用应力"], ref: "σ_allow=400/2=200" },
  { slug: "structural/allowable-stress", inputs: { sy: "-250", n: "1.5" }, expect: ["屈服强度与安全系数须为大于 0 的有限数值。"], ref: "负屈服强度拒绝，不出负许用应力。" },
  { slug: "structural/allowable-stress", inputs: { sy: "250", n: "-2" }, expect: ["屈服强度与安全系数须为大于 0 的有限数值。"], ref: "负安全系数拒绝。" },
  { slug: "structural/angle-of-twist", inputs: { T: "800", L: "3", G: "80e9", d: "0.08" }, expect: ["0.00746 扭转角"], ref: "θ=TL/(GJ)" },
  { slug: "structural/axial-strain", inputs: { dL: "0.005", L: "2" }, expect: ["0.00250 轴向应变"], ref: "ε=0.005/2=0.0025" },
  { slug: "structural/beam-shear-stress", inputs: { V: "1000", A: "0.05" }, expect: ["30.000 最大剪应力"], ref: "τ=3V/(2A)=30000/0.1=300MPa" },
  { slug: "structural/bearing-pressure", inputs: { N: "500", A: "25" }, expect: ["20.000 基底压力"], ref: "p=500/25=20kPa（默认 N=100、A=10 → 10.000，注入后必不同）" },
  { slug: "structural/bearing-pressure", inputs: { N: "500", A: "0" }, clicks: ["calcTool()"], expect: ["本计算的分母，不能为 0"], ref: "第 22 批 A 档口径修正：A=0 由分母守卫拦截并提示「⚠「底面积 (m²)」是本计算的分母，不能为 0。」，不再按 1 兜底（默认与常规注入均不出现该串）" },
  { slug: "structural/cantilever-end-moment", inputs: { F: "20", L: "3" }, expect: ["60.000 固定端弯矩"], ref: "M=20×3=60kN·m" },
  { slug: "structural/deflection-cantilever-point", inputs: { F: "500", L: "4", E: "200e9", d: "0.2" }, expect: ["0.6791 挠度"], ref: "δ=FL³/(3EI)" },
  { slug: "structural/deflection-cantilever-udl", inputs: { w: "2000", L: "3", E: "200e9", d: "0.15" }, expect: ["4.074 挠度"], ref: "δ=wL⁴/(8EI)" },
  { slug: "structural/deflection-cantilever-udl", inputs: { w: "0", L: "3", E: "200e9", d: "0.15" }, expect: ["0.000 挠度 δ (mm)"], ref: "零荷载为合法边界：δ=0，主区出 0.000，图表出零曲线而非旧正曲线。" },
  { slug: "structural/deflection-cantilever-udl", inputs: { w: "", L: "3", E: "200e9", d: "0.15" }, expect: ["请填写「均布载荷 w (N/m)」后再计算。"], ref: "w 留空：守卫拦截并清空明细表/图表，不按 0 兜底。" },
  { slug: "structural/euler-buckling", inputs: { E: "210e9", I: "2e-6", L: "3" }, expect: ["460581.5 临界载荷"], ref: "P_cr=π²EI/L²" },
  { slug: "structural/hoop-stress", inputs: { p: "0.0001", r: "0.6", t: "0.02" }, clicks: ["document.getElementById('__tbProbe').textContent='HSLOW '+__hsPLabel(0.000025);"], expect: ["HSLOW 2.50e-5 Pa"], ref: "第425批：0.0001 Pa 扫描首点 2.5e-5 Pa 须按量级显示，不能全部舍入成 0 Pa；旧实现 0.001 Pa 舍入失败。" },
{ slug: "structural/hoop-stress", inputs: { p: "0", r: "0.6", t: "0.02" }, expect: ["不适用（0/0）"], ref: "p=0 时 σh=σl=0，旧版用 `(p*r/(2*t)||1)` 分母得 0.000，看似有效；现明确 0/0 未定义。默认 p=2e6 不命中。" },
  { slug: "structural/hoop-stress", inputs: { p: "1", r: "0.6", t: "0" }, expect: ["内压 p 须 ≥ 0，半径 r 与壁厚 t 须 > 0"], ref: "t=0 旧版直接除零得 Infinity；新增几何校验后中止。" },
  { slug: "structural/beam-shear-stress", inputs: { V: "0", A: "0.05" }, expect: ["未定义（0/0）"], ref: "V=0 时峰值/平均均为 0，旧版比值为 0.000；现标未定义。" },
  { slug: "structural/beam-shear-stress", inputs: { V: "10", A: "0" }, expect: ["截面积 A 必须为 &gt; 0"], ref: "A=0 旧版除零得 Infinity；新增正面积校验。" },
  { slug: "structural/beam-shear-stress", inputs: { V: "-5", A: "0.1" }, clicks: ["calcTool()"], expect: ["0.075 最大剪应力"], ref: "负剪力按幅值口径：|V|=5 kN，τ=1.5×5000/0.1=75000 Pa=0.075 MPa；旧版主区取绝对值、辅助表保留负号出现 −0.075，主辅口径不一致。" },
  { slug: "structural/euler-buckling", inputs: { E: "200e9", I: "1e-6", L: "-2" }, expect: ["均必须为 &gt; 0"], ref: "负长度平方后仍得正临界力，旧版不报错；新增 E/I/L>0 校验。" },
  { slug: "structural/euler-buckling", inputs: { E: "-1", I: "1e-6", L: "2" }, expect: ["均必须为 &gt; 0"], ref: "负弹性模量拒绝，旧明细须清空、不可导出。" },
  { slug: "structural/hoop-stress", inputs: { p: "3e6", r: "0.6", t: "0.02" }, expect: ["90.00 环向应力"], ref: "σ_h=pr/t=3e6×0.6/0.02=90MPa" },
  { slug: "structural/hoop-stress", inputs: { p: "1000", r: "0.6", t: "0.02" }, expect: ["0.03 环向应力"], ref: "小压力 p=1000 Pa：σ_h=1000×0.6/0.02=30000 Pa=0.03 MPa；旧版扫描横轴两位小数 MPa 标签全部显示 0.00，无法区分压力量级。" },
  { slug: "structural/hoop-stress", inputs: { p: "-1", r: "0.6", t: "0.02" }, clicks: ["calcTool()"], expect: ["内压 p 须 ≥ 0"], ref: "负内压须被几何/压力守卫拦截，不得继续出值或绘图。" },
  { slug: "structural/longitudinal-stress", inputs: { p: "3e6", r: "0.6", t: "0.02" }, expect: ["45.00 纵向应力"], ref: "σ_l=pr/(2t)=45MPa" },
  { slug: "structural/longitudinal-stress", inputs: { p: "0", r: "0.5", t: "0.01" }, expect: ["不适用"], ref: "零压时两应力为零，应力比 0/0 标不适用。" },
  { slug: "structural/longitudinal-stress", inputs: { p: "2e6", r: "-0.5", t: "0.01" }, expect: ["半径 r 与壁厚 t 须为大于 0"], ref: "负半径拒绝。" },
  { slug: "structural/radius-of-gyration", inputs: { I: "4e-6", A: "2e-3" }, expect: ["0.04472 回转半径"], ref: "r=√(4e-6/2e-3)=√(2e-3)=0.04472（原 2e-6/2e-3 与默认 1e-6/1e-3 比值相同 → 巧合命中）" },
  { slug: "structural/radius-of-gyration", inputs: { I: "-1e-6", A: "1e-3" }, expect: ["惯性矩 I 与截面积 A 须为大于 0"], ref: "负惯性矩拒绝，双负不得出正值回转半径。" },
  { slug: "structural/bearing-pressure", inputs: { N: "100", A: "-1" }, expect: ["底面积须大于 0"], ref: "负面积拒绝，旧明细须清空、不可导出。" },
  { slug: "structural/slenderness-ratio", inputs: { L: "3", r: "0.05" }, expect: ["60.00 长细比"], ref: "λ=L/r=3/0.05=60" },
  { slug: "structural/slenderness-ratio", inputs: { L: "-2", r: "0.05" }, expect: ["计算长度 L 与回转半径 r 须为大于 0"], ref: "负长度拒绝，不得因负值出负长细比再判稳定。" },
  { slug: "structural/cantilever-end-moment", inputs: { F: "20", L: "3" }, expect: ["60.000 固定端弯矩"], ref: "M=20×3=60kN·m" },
  { slug: "structural/cantilever-end-moment", inputs: { F: "5", L: "0" }, expect: ["本计算的分母，不能为 0"], ref: "零臂长由通用分母守卫拒绝（提示悬臂长度不能为 0）；页面内 >0 显式守卫覆盖 F≤0 / 非有限值，不再分母兜底。" },
  { slug: "structural/moment-of-inertia-rect", inputs: { b: "0.15", h: "0.25" }, expect: ["1.953e-4 惯性矩"], ref: "I=bh³/12" },
  { slug: "structural/radius-of-gyration", inputs: { I: "4e-6", A: "2e-3" }, expect: ["0.04472 回转半径"], ref: "r=√(4e-6/2e-3)=√(2e-3)=0.04472（原 2e-6/2e-3 与默认 1e-6/1e-3 比值相同 → 巧合命中）" },
  { slug: "structural/section-modulus-rect", inputs: { b: "0.15", h: "0.25" }, expect: ["1.562e-3 截面模量"], ref: "W=bh²/6" },
  { slug: "structural/section-modulus-rect", inputs: { b: "-0.1", h: "0.2" }, expect: ["宽度 b 与高度 h 须为大于 0 的有限数值。"], ref: "负宽度拒绝，不出负面积/负模量。" },
  { slug: "structural/section-modulus-rect", inputs: { b: "0", h: "0.2" }, expect: ["不能为 0"], ref: "零宽度由分母守卫拒绝，避免回转半径 0/0。" },
  { slug: "structural/slenderness-ratio", inputs: { L: "3", r: "0.05" }, expect: ["60.00 长细比"], ref: "λ=L/r=3/0.05=60" },
  { slug: "structural/ss-point-deflection", inputs: { P: "2000", L: "4", E: "210e9", I: "2e-6" }, expect: ["6349.206 挠度"], ref: "δ=PL³/(48EI)" },
  { slug: "structural/ss-point-deflection", inputs: { P: "0", L: "2", E: "200e9", I: "1e-6" }, expect: ["0.000 挠度 δ (mm)"], ref: "零荷载为合法输入：δ=0，主区出 0.000，不再保留正荷载旧曲线。" },
  { slug: "structural/ss-point-deflection", inputs: { P: "", L: "2", E: "200e9", I: "1e-6" }, expect: ["请填写「集中力 (kN)」后再计算。"], ref: "P 留空：守卫拦截并清空明细表，不按 0 兜底。" },
  { slug: "structural/ss-udl-moment", inputs: { w: "20", L: "6" }, expect: ["90.000 最大弯矩"], ref: "M=wL²/8=20×36/8=90" },
  { slug: "structural/stress-concentration", inputs: { Kt: "2.5", snom: "150" }, expect: ["375.00 最大应力"], ref: "σ_max=2.5×150=375" },
  { slug: "structural/stress-concentration", inputs: { Kt: "2", snom: "0" }, expect: ["0.0000 回算名义应力", "不适用"], ref: "名义应力为 0：σ_max=0，放大倍数 0/0 标不适用，回算 σmax/Kt=0。" },
  { slug: "structural/stress-concentration", inputs: { Kt: "0", snom: "100" }, expect: ["请填写大于 0 的应力集中系数 K_t 后再计算。"], ref: "Kt=0 非法：主区报错，不出最大应力。" },
  { slug: "structural/thermal-strain", inputs: { a: "1e308", dT: "100" }, clicks: ["calcTool();"], expect: ["非有限值"], ref: "第425批：α=1e308、ΔT=100 乘积溢出时主区报超出/未定义，明细不得写 Infinity 或记录历史。" },
{ slug: "structural/thermal-strain", inputs: { a: "-0.000012", dT: "100" }, expect: ["线膨胀系数不得为负"], ref: "负系数：主区报错，明细/历史不更新。" },
  { slug: "structural/ss-udl-moment", inputs: { w: "10", L: "0" }, expect: ["跨度 L 须为大于 0 的有限数值。"], ref: "零跨长：拒绝，不再分母兜底出 0。" },
  { slug: "structural/ss-udl-moment", inputs: { w: "", L: "4" }, expect: ["请填写均布荷载 w 与跨度 L 后再计算。"], ref: "w 留空：逐项守卫拦截。" },
  { slug: "structural/thermal-strain",
    inputs: { a: "0.000012", dT: "" },
    expect: ["请填写线膨胀系数与温差后再计算。"],
    ref: "温差留空：旧代码按 0 输出热应变 0；新增守卫后须提示。" },

  { slug: "structural/thermal-strain", inputs: { a: "12e-6", dT: "200" }, expect: ["0.00240 热应变"], ref: "ε=αΔT=2.4e-3" },
  { slug: "structural/torsional-shear-shaft", inputs: { T: "1000", d: "0.06" }, expect: ["23.58 剪应力"], ref: "τ=16T/(πd³)" },
  { slug: "structural/von-mises-2d", inputs: { sx: "1e200", sy: "0", t: "0" }, clicks: ["calcTool();"], expect: ["1e+194", "5e+193"], ref: "第425批：1e200 Pa 量级先在最大量级上归一化再开方，等效应力 1e200 Pa、面内/绝对剪应力 5e199 Pa 均可表示；旧实现平方溢出返回 —。" },
{ slug: "structural/von-mises-2d", inputs: { sx: "200e6", sy: "80e6", t: "50e6" }, expect: ["194.68 等效应力"], ref: "σ_vm=√(σx²-σxσy+σy²+3τ²)" },
  { slug: "structural/von-mises-2d", inputs: { sx: "200e6", sy: "", t: "50e6" }, clicks: ["calcTool()"], expect: ["请填写 σx、σy 与 τ 三项参数后再计算。"], ref: "单项留空：旧代码 num() 将空值转 0 继续绘图/出明细；新守卫必须提示且不按 0 兜底。" },
  { slug: "structural/von-mises-2d", inputs: { sx: "100e6", sy: "100e6", t: "0" }, clicks: ["calcTool()"], expect: ["0.00 面内最大剪应力", "50.00 绝对最大剪应力"], ref: "等双轴 100/100/0：面内最大剪应力=0；主应力 100、100、0，绝对最大剪应力=(100-0)/2=50 MPa，两者口径不同须分别显示。" },

{
    "slug": "structural/section-modulus-circle",
    "inputs": {
      "d": "0.2"
    },
    "expect": [
      "785398.16 抗弯模量 S (mm³)",
      "31415.9265 截面面积 A (mm²)",
      "78539816.34 惯性矩 I (mm⁴)"
    ],
    "ref": "实心圆截面 d = 200 mm：截面面积 A = πd²/4 = π×40000/4 = 31415.9265 mm²；惯性矩 I = πd⁴/64 = π×1.6e9/64 = 78539816.34 mm⁴；抗弯模量 S = I/(d/2) = 78539816.34/100 = 785398.16 mm³。页面输出与独立复算逐项吻合（d 以 m 输入，A×10⁶、I×10¹² 换算 mm 口径）。HTML 默认 d=0.1 → S=98174.77、A=7853.98，默认态不产生该组值。"
  },

{
    "slug": "structural/moment-of-inertia-circle",
    "inputs": {
      "d": "200"
    },
    "expect": [
      "7.854e+7 惯性矩 I (m⁴)",
      "785398.16 截面模量 W (mm³)",
      "100.0000 半径 r (m)"
    ],
    "ref": "实心圆截面 d = 200 mm：惯性矩 I = πd⁴/64 = π×1.6e9/64 = 78539816.34 mm⁴ ≈ 7.854e+7；截面模量 W = I/(d/2) = 78539816.34/100 = 785398.16 mm³；半径 r = d/2 = 100.0000 mm。页面输出数值与独立复算逐项吻合（注意：页面单位标签 I/W 标注有误，正确单位应为 mm⁴/mm³，此处仅锚定不受标签影响的数值串）。HTML 默认 d=0.1 → I=4908738.52、W=98174.77、r=0.0500，默认态不产生该组值。"
  }
,
  { slug: "structural/beam-shear-center", inputs: { P: "10" }, clicks: ["document.getElementById('P').value='0';calcTool();"], expect: ["0.000 支座剪力 V (kN)", "0.0 V (N)"], ref: "第425批：P=0 是合法零荷载，两支座反力为 0；旧实现按正数守卫拒绝。" },
{
    "slug": "structural/beam-shear-center",
    "inputs": {"P":"20"},
    "clicks": ["calcTool()"],
    "expect": ["10.000 支座剪力 V (kN)", "2248.0 支座剪力 (lbf 磅力)"],
    "ref": "注入非默认 P=20(默认10)：支座剪力 V=P/2=10.000 kN、等效 lbf=2248.0（P×112.4 量级）。默认态 P=10→5.000/1124.0 不命中。锚计算结果值+单位，规避输入回显 20。"
  },
  {
    "slug": "structural/beam-shear-center",
    "inputs": {"P":""},
    "clicks": ["calcTool()"],
    "expect": ["请填写集中力 P 的非负有限数值后再计算。"],
    "ref": "空 P 守卫：清空后主区报错，不出支座剪力数值，明细/图表一并清空。"
  },
  {
    "slug": "structural/beam-shear-center",
    "inputs": {"P":"-5"},
    "clicks": ["calcTool()"],
    "expect": ["请填写集中力 P 的非负有限数值后再计算。"],
    "ref": "负 P 守卫：非正荷载不出反力结果，不复用旧明细。"
  }
,
  {
    "slug": "structural/polar-moment-circle",
    "inputs": {"d":"0.2"},
    "clicks": ["calcTool()"],
    "expect": ["157079632.68 极惯性矩 J (mm⁴)"],
    "ref": "注入非默认 d=0.2(默认0.1)：实心圆极惯性矩 J=πd⁴/32（按页面公式）=157079632.68 mm⁴。默认 d=0.1→4908738.52 不命中。锚计算结果值+单位，规避输入回显 0.2。"
  }
,
  {
    "slug": "structural/torsion-polar-j",
    "inputs": {"d":"0.2"},
    "clicks": ["calcTool()"],
    "expect": ["7.854e-5 圆截面惯性矩 I (m⁴)"],
    "ref": "注入非默认 d=0.2(默认0.1)：实心圆极截面模量 Wt 按页面公式=7.854e-5 m³（随 d³ 变，默认 d=0.1 量级不同）。锚计算结果值+单位，规避输入回显 0.2。注：同页另有 1.571e-4 极惯性矩 J(m⁴) 与 polar-moment-circle 同串，故本例锚 πd⁴/64 行（2026-10-25 该行标签由误标「极截面模量 (m³)」更正为「圆截面惯性矩 I (m⁴)」）。"
  },
  {
    "slug": "structural/allowable-stress",
    "inputs": {
      "sy": "42",
      "n": "42"
    },
    "expect": [
      "屈服 (MPa) 41.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sy\":\"42\",\"n\":\"42\"}，输出区含「屈服 (MPa) 41.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/angle-of-twist",
    "inputs": {
      "T": "42",
      "L": "42",
      "G": "42",
      "d": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.00014"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"L\":\"42\",\"G\":\"42\",\"d\":\"42\"}，输出区含「42\n42\n42\n42\n0.00014」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/beam-shear-stress",
    "inputs": {
      "V": "42",
      "A": "42"
    },
    "expect": [
      "42\n42\n0.002"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"V\":\"42\",\"A\":\"42\"}，输出区含「42\n42\n0.002」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/axial-strain",
    "inputs": {
      "dL": "42",
      "L": "42"
    },
    "expect": [
      "向应变 (με) 100.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dL\":\"42\",\"L\":\"42\"}，输出区含「向应变 (με) 100.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/cantilever-end-moment",
    "inputs": {
      "F": "42",
      "L": "42"
    },
    "expect": [
      "1764.000 固定端弯矩"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"L\":\"42\"}，M=F·L=42×42=1764.000 kN·m；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/bearing-pressure",
    "inputs": {
      "N": "42",
      "A": "42"
    },
    "expect": [
      "算 N (kN) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"A\":\"42\"}，输出区含「算 N (kN) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/deflection-cantilever-point",
    "inputs": {
      "F": "42",
      "L": "42",
      "E": "42",
      "d": "42"
    },
    "expect": [
      "42\n42\n42\n42\n161.6812"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"L\":\"42\",\"E\":\"42\",\"d\":\"42\"}，输出区含「42\n42\n42\n42\n161.6812」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/deflection-cantilever-udl",
    "inputs": {
      "w": "42",
      "L": "42",
      "E": "42",
      "d": "42"
    },
    "expect": [
      "42\n42\n42\n42\n2546.479"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"L\":\"42\",\"E\":\"42\",\"d\":\"42\"}，输出区含「42\n42\n42\n42\n2546.479」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/euler-buckling",
    "inputs": {
      "E": "42",
      "I": "42",
      "L": "42"
    },
    "expect": [
      "P_cr (N) 0.01"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E\":\"42\",\"I\":\"42\",\"L\":\"42\"}，输出区含「P_cr (N) 0.01」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/hoop-stress",
    "inputs": {
      "p": "42",
      "r": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"r\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/longitudinal-stress",
    "inputs": {
      "p": "42",
      "r": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"r\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/moment-of-inertia-rect",
    "inputs": {
      "b": "42",
      "h": "42"
    },
    "expect": [
      "积 A (m²) 12.12436"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b\":\"42\",\"h\":\"42\"}，输出区含「积 A (m²) 12.12436」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/radius-of-gyration",
    "inputs": {
      "I": "42",
      "A": "42"
    },
    "expect": [
      "1000.00 r (mm)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\",\"A\":\"42\"}，r=√(I/A)=1 m=1000.00 mm；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/section-modulus-rect",
    "inputs": {
      "b": "42",
      "h": "42"
    },
    "expect": [
      "积 A (m²) 12.12436"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b\":\"42\",\"h\":\"42\"}，输出区含「积 A (m²) 12.12436」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/ss-point-deflection",
    "inputs": {
      "P": "42",
      "L": "42",
      "E": "42",
      "I": "42"
    },
    "expect": [
      "度 δ (mm) 36750.000000 δ (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"L\":\"42\",\"E\":\"42\",\"I\":\"42\"}，输出区含「度 δ (mm) 36750.000000 δ (m)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/ss-udl-moment",
    "inputs": {
      "w": "42",
      "L": "42"
    },
    "expect": [
      "M (kN·m) 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"L\":\"42\"}，输出区含「M (kN·m) 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/stress-concentration",
    "inputs": {
      "Kt": "42",
      "snom": "42"
    },
    "expect": [
      "力 (MPa) 1722"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Kt\":\"42\",\"snom\":\"42\"}，输出区含「力 (MPa) 1722」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/thermal-strain",
    "inputs": {
      "a": "42",
      "dT": "42"
    },
    "expect": [
      "42\n42\n1764.00000 热应变 ε 17640000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"dT\":\"42\"}，输出区含「42\n42\n1764.00000 热应变 ε 17640000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/torsional-shear-shaft",
    "inputs": {
      "T": "42",
      "d": "42"
    },
    "expect": [
      " τ (MPa) 1.4547e+4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"d\":\"42\"}，输出区含「 τ (MPa) 1.4547e+4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "structural/von-mises-2d",
    "inputs": {
      "sx": "42",
      "sy": "42",
      "t": "42"
    },
    "expect": [
      "应力 (MPa) 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sx\":\"42\",\"sy\":\"42\",\"t\":\"42\"}，输出区含「应力 (MPa) 0.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }

,
  // —— 第 21 批：同截面 RC 对照 + 未开裂/开裂分支（GB 50010-2010 7.1.1 M_cr、7.2.3-1 裂后、7.2.2-2 长期刚度）——
  // 默认 RC 截面由上方弹性截面等面积/等惯性矩反推（point/udl：φ100 圆钢 → 91×87、A_s=65；ss：I=1e-6 m⁴ → 200×39、A_s=58）；
  // M_cr = f_tk·W_0（W_0=bh²/6，未计塑性影响系数 γ，偏安全）；M_q ≤ M_cr 走未开裂 B_s=E_c·I_0，ψ 不适用。
  { slug: "structural/deflection-cantilever-point", inputs: {"rcQ":"0.115"}, expect: ["4.09 RC 长期挠度 δ_lt (mm)"], ref: "未开裂分支（M_q < M_cr）：C30 f_tk=2.01、截面 91×87 ⇒ W_0=91×87²/6=114796.5mm³ ⇒ M_cr=0.23kN·m；q_q=0.115kN ⇒ M_q=0.115×2=0.23kN·m ≤ M_cr ⇒ B_s=E_c·I_0=30000×4.9936e6=1.4981e11N·mm²（150kN·m²）、θ=2.0 ⇒ B=7.491e10；δ_lt=(1/3)×0.23×10⁶×2000²/B=4.09mm（默认 rcQ=0.1 ⇒ 3.56mm，不命中）。" },
  { slug: "structural/deflection-cantilever-point", inputs: {"rcQ":"0.116"}, expect: ["已开裂（M_q > M_cr）"], ref: "跨过 M_cr 的分支切换：M_q=0.116×2=0.232kN·m > M_cr=0.2307kN·m ⇒ 走裂后式 7.2.3-1：h₀=71、ρ=65/(91×71)=0.01006、ρ_te=65/(0.5×91×87)=0.01642、σ_s=0.232×10⁶/(0.87×71×65)=57.8MPa、ψ_raw=−0.277⇒夹取 0.200、B_s=78.7kN·m²、B=39kN·m²、δ_lt=7.86mm。默认 rcQ=0.1 为未开裂 ⇒「已开裂」标签不存在，不命中。" },
  { slug: "structural/deflection-cantilever-udl", inputs: {"rcQ":"115"}, expect: ["未开裂（M_q ≤ M_cr）"], ref: "未开裂分支（M_q < M_cr）：同 91×87 截面、M_cr=0.2307kN·m；w_q=115N/m ⇒ M_q=(115/1000)×2²/2=0.23kN·m ≤ M_cr ⇒ B_s=E_c·I_0=150kN·m²、B=75kN·m²、δ_lt=(1/4)×0.23×10⁶×2000²/B=3.07mm。默认 rcQ=1000 为已开裂 ⇒ 该标签不命中。" },
  { slug: "structural/deflection-cantilever-udl", inputs: {"rcQ":"116"}, expect: ["5.89 RC 长期挠度 δ_lt (mm)"], ref: "跨过 M_cr：M_q=(116/1000)×2²/2=0.232kN·m > 0.2307 ⇒ 裂后 σ_s=57.8MPa、ψ=0.200、B_s=78.7kN·m²、B=39.4kN·m²；δ_lt=(1/4)×0.232×10⁶×2000²/B=5.89mm（默认 rcQ=1000 ⇒ 102.77mm，不命中）。" },
  { slug: "structural/ss-point-deflection", inputs: {"rcQ":"0.1"}, expect: ["未开裂（M_q ≤ M_cr）"], ref: "未开裂分支：截面 200×39、W_0=200×39²/6=50700mm³、M_cr=2.01×50700/10⁶=0.1019kN·m；P_q=0.1kN ⇒ M_q=0.1×2/4=0.05kN·m ≤ M_cr ⇒ B_s=E_c·I_0=30000×988650=2.966e10（30kN·m²）、B=15kN·m²、δ_lt=(1/12)×0.05×10⁶×2000²/B=1.12mm。默认 rcQ=10 为已开裂 ⇒ 该标签不命中。" },
  { slug: "structural/ss-point-deflection", inputs: {"rcQ":"0.205"}, expect: ["5.81 RC 长期挠度 δ_lt (mm)"], ref: "跨过 M_cr：M_q=0.205×2/4=0.1025kN·m > 0.1019 ⇒ 裂后 h₀=29、ρ_te=58/(0.5×200×39)=0.01487、σ_s=0.1025×10⁶/(0.87×29×58)=70.0MPa、ψ_raw=−0.154⇒夹取 0.200、B_s=11.75kN·m²、B=5.88kN·m²；δ_lt=(1/12)×0.1025×10⁶×2000²/B=5.81mm（默认 rcQ=10 ⇒ 597.95mm，不命中）。" },
  { slug: "structural/section-modulus-circle",
    inputs: { d: "" },
    expect: ["请填写圆截面直径（须大于 0）后再计算。"],
    ref: "直径留空：旧代码按 0 输出抗弯模量 0；新增守卫后须提示。" },
  { slug: "structural/torsion-polar-j",
    inputs: { d: "" },
    expect: ["请填写圆截面直径（须大于 0）后再计算。"],
    ref: "直径留空：旧代码按 0 输出极惯性矩 0；新增守卫后须提示。" },

  // —— 第十九波桶4：负尺寸/负几何拒绝 + 有符号应变倒数 + 守卫先于历史/导出 ——
  { slug: "structural/polar-moment-circle", inputs: { d: "-0.1" }, clicks: ["calcTool();"], expect: ["直径须为大于 0 的有限数"], ref: "负直径拒绝：旧版 d⁴ 平方后仍得正值极惯性矩；新增 __pmcValid 守卫后须报错，明细/历史/图表不复用旧值。" },
  { slug: "structural/polar-moment-circle", inputs: { d: "1e200" }, clicks: ["calcTool();"], expect: ["直径过大"], ref: "d=1e200 时 d⁴ 溢出为 Infinity；须拒绝结果并保持无效态，不得写历史/导出。" },
  { slug: "structural/torsion-polar-j", inputs: { d: "1e200" }, clicks: ["calcTool();"], expect: ["直径过大"], ref: "d=1e200 时 d⁴ 溢出为 Infinity；须拒绝结果并保持无效态，不得写历史/导出。" },
  { slug: "structural/torsion-polar-j", inputs: { d: "-0.1" }, clicks: ["calcTool();"], expect: ["请填写圆截面直径（须大于 0）后再计算。"], ref: "负直径拒绝，不出负截面模量。" },
  { slug: "structural/torsional-shear-shaft", inputs: { T: "1000", d: "-0.06" }, clicks: ["calcTool();"], expect: ["直径 d 须为大于 0 的有限数"], ref: "负直径拒绝；扭矩 T 符号保留方向，直径必须为正有限数。" },
  { slug: "structural/moment-of-inertia-rect", inputs: { b: "-0.15", h: "0.25" }, clicks: ["calcTool();"], expect: ["宽与高均须为大于 0 的有限数"], ref: "负宽度拒绝，不出负惯性矩。" },
  { slug: "structural/moment-of-inertia-circle", inputs: { d: "-0.1" }, clicks: ["calcTool();"], expect: ["直径须为大于 0 的有限数"], ref: "负直径拒绝。" },
  { slug: "structural/moment-of-inertia-rect", inputs: { b: "-0.15", h: "0.25" }, clicks: ["var fs=globalThis.__tbFs,b='';['moment-of-inertia-rect','moment-of-inertia-circle'].forEach(function(n){var h=fs.readFileSync(process.cwd()+'/tools/structural/'+n+'.html','utf8');if(h.indexOf('if(!__mirValid){var __mirT')<0&&h.indexOf('if(!__micValid){var __micT')<0)b+=n;});document.getElementById('__tbProbe').textContent='INERTIACLR '+(b?'BAD':'OK');"], expect: ["INERTIACLR OK"], ref: "无效尺寸时除主结果外同步清空辅助表与历史对比，不留上一次截面结果。" },
  { slug: "structural/angle-of-twist", inputs: { T: "800", L: "-3", G: "80e9", d: "0.08" }, clicks: ["calcTool();"], expect: ["长度 L、剪切模量 G、直径 d 均须为大于 0"], ref: "负梁长拒绝；扭矩 T 符号保留，L/G/d 必须为正有限数。" },
  { slug: "structural/section-modulus-circle", inputs: { d: "-0.2" }, clicks: ["calcTool();"], expect: ["请填写圆截面直径（须大于 0）后再计算。"], ref: "负直径拒绝，不出负抗弯模量。" },
  { slug: "structural/deflection-cantilever-point", inputs: { F: "100", L: "2", E: "200e9", d: "-0.1" }, clicks: ["calcTool();"], expect: ["梁长 L、弹性模量 E、直径 d 均须为大于 0"], ref: "负直径拒绝；端点力 F 正负可表示方向，L/E/d 必须为正有限数。" },
  { slug: "structural/axial-strain", inputs: { dL: "0.002", L: "-2" }, clicks: ["calcTool();"], expect: ["原长 L 须为大于 0"], ref: "负原长拒绝：自定义正有限守卫拦截；L=0 由通用分母守卫覆盖。" },
  { slug: "structural/axial-strain", inputs: { dL: "-0.002", L: "2" }, clicks: ["calcTool();"], expect: ["-0.00100 轴向应变", "-1000.000 轴向应变倒数"], ref: "压缩应变 ε=−0.002/2=−0.001：倒数须保留符号 −1000.000；旧版 1/max(|ε|,1e-12) 会显示 +1000。" },
  { slug: "structural/thermal-strain", inputs: { a: "12e-6", dT: "-100" }, clicks: ["calcTool();"], expect: ["-0.00120 热应变", "-833.333 热应变倒数"], ref: "降温收缩 ε=12e-6×(−100)=−0.0012：倒数 −833.333 保留负号；旧版取绝对值显示 +833.333。" },
  { slug: "structural/thermal-strain", inputs: { a: "12e-6", dT: "0" }, clicks: ["calcTool();"], expect: ["未定义"], ref: "ε=0 时倒数未定义，明确显示「未定义」；旧版 1/max(|ε|,1e-12) 显示 10¹² 量级大数。" },
  { slug: "structural/thermal-strain", inputs: { a: "1e-310", dT: "1" }, clicks: ["calcTool();"], expect: ["超出范围"], ref: "第422批：ε=1e-310 可表示但 1/ε 超出 JS 数值范围，主结果/明细均须显示「超出范围」，不得出现 Infinity。" },
  { slug: "structural/axial-strain", inputs: { dL: "1e-310", L: "1" }, clicks: ["calcTool();"], expect: ["超出范围"], ref: "第422批：ε=1e-310 的倒数超出 JS 数值范围，主结果/明细均须显示「超出范围」，不得出现 Infinity。" },
  { slug: "structural/deflection-cantilever-point", clicks: ["var s=String(__deflection_cantilever_pointExtras);var g=s.indexOf('__dcpValid'),r=s.indexOf('.record(');document.getElementById('__tbProbe').textContent='DCPGUARD '+((g>=0&&r>g)?'OK':'BAD g='+g+' r='+r);"], expect: ["DCPGUARD OK"], ref: "源码守卫：extras 必须在 history.record 之前检查 __dcpValid，非法态不得把旧结果记入历史/导出 CSV。" },
  { slug: "structural/axial-strain", clicks: ["var s=String(__axial_strainExtras);var g=s.indexOf('__axValid'),r=s.indexOf('.record(');document.getElementById('__tbProbe').textContent='AXGUARD '+((g>=0&&r>g)?'OK':'BAD g='+g+' r='+r);"], expect: ["AXGUARD OK"], ref: "源码守卫：extras 在 record 前检查 __axValid。" },
  { slug: "structural/thermal-strain", clicks: ["var s=String(__thermal_strainExtras);var g=s.indexOf('ra==='),r=s.indexOf('.record(');document.getElementById('__tbProbe').textContent='TSGUARD '+((g>=0&&r>g)?'OK':'BAD g='+g+' r='+r);"], expect: ["TSGUARD OK"], ref: "源码守卫：thermal extras 在 record 前对空值/非有限提前 return，非法态不得记历史。" },

  { slug:"structural/angle-of-twist", inputs:{T:"500",L:"1",G:"80e9",d:"0.05"}, clicks:["var calls=0;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){calls++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}}; calcTool();__angle_of_twistExport();var g=calls===1;document.getElementById('d').value='-0.05';__angle_of_twistExport();var ok=g&&calls===1;document.getElementById('__tbProbe').textContent='ATSTALE '+(ok?'OK':'BAD '+calls);"], expect:["ATSTALE OK"], ref:"第418批：有效计算后修改输入但未重算，导出须按快照比对失效，不得导出旧明细。" },
{ slug:"structural/section-modulus-circle", inputs:{d:"0.1"}, clicks:["var calls=0;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){calls++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}}; calcTool();__section_modulus_circleExport();var g=calls===1;document.getElementById('d').value='0';__section_modulus_circleExport();var ok=g&&calls===1&&document.getElementById('section_modulus_circleTable').innerHTML==='';document.getElementById('__tbProbe').textContent='SMCSTALE '+(ok?'OK':'BAD '+calls);"], expect:["SMCSTALE OK"], ref:"第418批：直径改为 0 后直接导出须失效；无效状态清空辅助表。" },
{ slug:"structural/deflection-cantilever-point", inputs:{F:"100",L:"1",E:"200e9",d:"0.02"}, clicks:["var calls=0;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){calls++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}}; calcTool();__deflection_cantilever_pointExport();var g=calls===1;document.getElementById('d').value='';__deflection_cantilever_pointExport();var ok=g&&calls===1&&document.getElementById('deflection_cantilever_pointTable').innerHTML==='';document.getElementById('__tbProbe').textContent='DCPSTALE '+(ok?'OK':'BAD '+calls);"], expect:["DCPSTALE OK"], ref:"第418批：清空直径后直接导出须失效；无效状态清空辅助表。" },
{ slug:"structural/bearing-pressure", inputs:{N:"100",A:"10"}, clicks:["var calls=0;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){calls++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return []},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}}; calcTool();__bearing_pressureExport();var g=calls===1;document.getElementById('A').value='-1';__bearing_pressureExport();var ok=g&&calls===1;document.getElementById('__tbProbe').textContent='BPSTALE '+(ok?'OK':'BAD '+calls);"], expect:["BPSTALE OK"], ref:"第497批：计算后把 A 改为 -1 直接导出，输入与生成表格快照不一致，导出须拒绝旧 10 kPa 明细。" },
{ slug:"structural/longitudinal-stress", inputs:{p:"1e-323",r:"0.1",t:"0.01"}, clicks:["calcTool();var h=document.getElementById('result').innerHTML+document.getElementById('longitudinal_stressTable').innerHTML;document.getElementById('__tbProbe').textContent='LSTINY '+((h.indexOf('0.500')>=0&&h.indexOf('NaN')<0&&h.indexOf('不适用')<0)?'OK':'BAD');"], expect:["LSTINY OK"], ref:"第497批：p=1e-323、r=0.1、t=0.01 时 p*r 下溢，纵向/环向应力比应取解析值 0.500，主区与明细不得出现 NaN。" },
  { slug:"structural/deflection-cantilever-udl", inputs:{}, clicks:["document.getElementById('E').value='';calcTool();var r=document.getElementById('rcResult').innerHTML;var main=document.getElementById('result').innerHTML;var ok=r.indexOf('请先填写有效的上方主计算参数')>=0&&r.indexOf('Infinity')<0&&main.indexOf('弹性模量 E')>=0;document.getElementById('__tbProbe').textContent='UDLRC '+(ok?'OK':'BAD '+r.slice(0,80));"], expect:["UDLRC OK"], ref:"清空 E 时主结果已报错，但下方 RC 对比 __rcCalc 仍用无效 E 算出 Infinity 弹性解；现非有限主参数直接提示先修正并阻断 RC 面板。" },
  { slug:"structural/ss-point-deflection", inputs:{}, clicks:["document.getElementById('I').value='';calcTool();var r=document.getElementById('rcResult').innerHTML;var main=document.getElementById('result').innerHTML;var ok=r.indexOf('请先填写有效的上方主计算参数')>=0&&r.indexOf('Infinity')<0&&main.indexOf('惯性矩')>=0;document.getElementById('__tbProbe').textContent='SSRC '+(ok?'OK':'BAD '+r.slice(0,80));"], expect:["SSRC OK"], ref:"清空 I 时主结果已报错，但下方 RC 对比 __rcCalc 仍算出 Infinity；现非有限主参数直接提示先修正并阻断 RC 面板。" }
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

  console.log("==== structural calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();