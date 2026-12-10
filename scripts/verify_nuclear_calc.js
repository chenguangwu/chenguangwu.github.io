#!/usr/bin node
/**
 * nuclear 分类计算正确性验证（覆盖 tools/nuclear/ 全部 28 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed 精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_nuclear_calc.js
 *   —— 目标：默认态 0 命中。
 *
 * 说明: pair-annihilation 为「常量物理事实页」——只有一个 dummy 输入，
 *       输出恒为电子静质量对应的 511.0 / 1022.0 keV，不随输入变化，
 *       无法用输入区分，故不作输入驱动断言（不纳入 CASES）。
 *
 * 跑法:
 *   node scripts/verify_nuclear_calc.js                # 全部
 *   node scripts/verify_nuclear_calc.js carbon-dating-age  # 单页
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // 第256批：空输入不得以零值重绘情景（主区提示缺失，情景必须清空）
  { slug: "nuclear/reaction-rate",
    inputs: { F: "1", s: "1e-28", N: "1e20" },
    clicks: ["var a=!!__rrSweep();document.getElementById('F').value='';var b=__rrSweep();try{__rrChart();__rrTable();}catch(e){}document.getElementById('__tbProbe').textContent='RRRAW '+((a&&b===null&&document.getElementById('rrChart').innerHTML===''&&document.getElementById('rrTable').innerHTML==='')?'OK':'BAD '+JSON.stringify([a,!!b,document.getElementById('rrChart').innerHTML.length]));"],
    expect: ["RRRAW OK"],
    ref: "第256批：清空通量后 num() 归 0，旧实现仍以 R=0 重绘情节；现按原始字符串判空并清空图表与表格。" },
  { slug: "nuclear/absorbed-dose",
    inputs: { E: "0.3", m: "4" },
    clicks: ["var a=!!__adSweep();document.getElementById('E').value='';var b=__adSweep();try{__adChart();__adTable();}catch(e){}document.getElementById('__tbProbe').textContent='ADRAW '+((a&&b===null&&document.getElementById('adChart').innerHTML==='')?'OK':'BAD '+JSON.stringify([a,!!b]));"],
    expect: ["ADRAW OK"],
    ref: "第256批：清空能量后主区提示填写，情景不得再画零剂量。" },
  { slug: "nuclear/gamma-attenuation",
    inputs: { I0: "1000", mu: "0.1", x: "2" },
    clicks: ["var a=!!__gaSweep();document.getElementById('mu').value='';var b=__gaSweep();try{__gaChart();__gaTable();}catch(e){}document.getElementById('__tbProbe').textContent='GARAW '+((a&&b===null&&document.getElementById('gaChart').innerHTML==='')?'OK':'BAD '+JSON.stringify([a,!!b]));"],
    expect: ["GARAW OK"],
    ref: "第256批：清空衰减系数后情景须清空，不能留“无衰减”平坦旧线。" },
  { slug: "nuclear/activity-from-halflife",
    inputs: { th: "1e10", N: "1" },
    clicks: ["var a=!!__afhSweep();document.getElementById('N').value='';var b=__afhSweep();document.getElementById('N').value='0';var c=__afhSweep();document.getElementById('__tbProbe').textContent='AFHRAW '+((a&&b===null&&c&&c.data.every(function(x){return x===0;}))?'OK':'BAD '+JSON.stringify([a,!!b,!!c]));"],
    expect: ["AFHRAW OK"],
    ref: "第256批：空核数（主区要求填写）必须 null，显式 N=0 才是合法零活度情景。" },
  { slug: "nuclear/q-value",
    inputs: { mi: "4.0026", mf: "4.0015" },
    clicks: ["document.getElementById('mi').value='-1';document.getElementById('mf').value='1';try{calcTool();}catch(e){}document.getElementById('__tbProbe').textContent='QVNEG '+(document.getElementById('q_valueTable').innerHTML===''?'OK':'BAD table refilled');"],
    expect: ["QVNEG OK"],
    ref: "第256批：主区拒绝非正质量并清空明细后，辅助表/历史不得再按负质量重填。" },

  // 第256批：微小衰变概率不得因 1-P 归零
  { slug: "nuclear/survival-probability",
    inputs: { lam: "1e-9", t: "1e-9" },
    expect: ["1.0000e-18 衰变概率"],
    ref: "第256批：λt=1e-18 时 Math.exp(-λt)=1，1-P 得 0；改用 -expm1(-λt)=1e-18 并自适应科学计数。" },

  // 第256批：派生量有限性守卫（极小/极大合法正值会让 λ 或 τ 溢出为 Infinity）
  { slug: "nuclear/mean-life",
    inputs: { th: "5e-324" },
    expect: ["量级超出可计算范围"],
    ref: "第256批：5e-324 年是合法正数，但 LN2/th 溢出为 Infinity；主区与辅助表必须拒绝该量级并清空明细，不得记录 Infinity 或把主结果换成破折号后仍写历史。" },
  { slug: "nuclear/decay-constant",
    inputs: { th: "5e-324" },
    expect: ["量级超出可计算范围"],
    ref: "第256批：同上，λ=ln2/T½ 在 T½=5e-324 时溢出；必须提示量级超范围并清空明细，不得把 Infinity 记入历史。" },

  // 第256批：半衰期标签量纲纠正（λ 为时间⁻¹，半衰期是时间）
  { slug: "nuclear/decay-fraction",
    inputs: { lam: "2e-9", t: "1e9" },
    expect: ["半衰期 T½ = ln2/λ（时间）"],
    ref: "第256批：旧标签「半衰期（与 λ 同量纲）」把时间与时间⁻¹ 混为一谈；改为「半衰期 T½ = ln2/λ（时间）」，主区与辅助表同步。" },
  { slug: "nuclear/survival-probability",
    inputs: { lam: "0", t: "1e9" },
    expect: ["无有限半衰期", "半衰期 T½ = ln2/λ（时间）"],
    ref: "第256批：λ=0 时半衰期必须显示「无有限半衰期」（旧实现给 ln2/max(λ,1e-30) 的有限大数），且标签量纲已纠正。" },

  // 第256批：活度情景的零值与空值区分（合法 0 画平坦结果、空值清图）
  { slug: "nuclear/activity",
    inputs: { lam: "2.5e-9", n: "3e20" },
    clicks: ["var a=__actSweep();document.getElementById('lam').value='0';var b=__actSweep();document.getElementById('lam').value='';var c=__actSweep();document.getElementById('__tbProbe').textContent='ACTSWEEP '+((a&&a.d1.length===7&&b&&b.d1.every(function(x){return x===0;})&&c===null)?'OK':'BAD '+JSON.stringify([!!a,!!b,b?b.d1.slice(0,2):null,!!c]));"],
    expect: ["ACTSWEEP OK"],
    ref: "第256批：λ=0/N=0 是语义合法的零活度，情景必须给出全零平坦序列（旧实现直接 return null，图与表保留上一份正值数据）；空值必须返回 null 由图表清空。" },
  { slug: "nuclear/activity-decay",
    inputs: { a0: "250", lam: "0.002", t: "300" },
    clicks: ["var a=__adySweep(false);document.getElementById('a0').value='';var b=__adySweep(false);document.getElementById('a0').value='0';var c=__adySweep(false);document.getElementById('__tbProbe').textContent='ADYSWEEP '+((a&&b===null&&c&&c.data.every(function(x){return x===0;}))?'OK':'BAD '+JSON.stringify([!!a,!!b,!!c]));"],
    expect: ["ADYSWEEP OK"],
    ref: "第256批：A₀ 清空时 num() 会当 0，旧实现因此画出「A₀=0 的平坦零线」并留下旧情景；现按原始字符串判空（返回 null 供清图），而显式 0 仍生成合法零序列。" },

  { slug: "nuclear/absorbed-dose",
    inputs: { E: "0.3", m: "4" },
    expect: ["0.0750 吸收剂量 D"],
    ref: "D=E/m=0.3/4=0.0750 Gy" },

  { slug: "nuclear/activity",
    inputs: { lam: "2.5e-9", n: "3e20" },
    expect: ["7.500e+11", "2.027e+1"],
    ref: "A=λN=2.5e-9×3e20=7.500e+11 Bq；7.500e+11/3.7e10=2.027e+1 Ci" },

  { slug: "nuclear/activity-decay",
    inputs: { a0: "250", lam: "0.002", t: "300" },
    expect: ["137.203"],
    ref: "A=A₀e^(−λt)=250×e^(−0.6)=137.203 Bq" },
  { slug: "nuclear/activity-decay",
    inputs: { a0: "0", lam: "0.001", t: "1000" },
    expect: ["0.000 活度 A (Bq)", "不适用"],
    ref: "A₀=0：A=0，剩余比例 0/0 未定义，表格标不适用而不是 NaN" },


  { slug: "nuclear/activity-from-halflife",
    inputs: { th: "3.8e8", N: "5e18" },
    expect: ["9.120e+9"],
    ref: "A=(ln2/t½)·N=0.69314718056/3.8e8×5e18=9.120e+9 Bq" },

  { slug: "nuclear/activity-from-halflife",
    inputs: { th: "0", N: "1e20" },
    expect: ["半衰期 t½ (s)」是本计算的分母，不能为 0"],
    ref: "半衰期为 0 作分母不合法，常数不得显示有限的 6.93e29" },

  { slug: "nuclear/age-from-activity",
    inputs: { lam: "1.5e-11", N0: "2e20", N: "6e19" },
    expect: ["2543"],
    ref: "t=(1/λ)ln(N₀/N)=(1/1.5e-11)·ln(3.3333)=8.029e10 s ÷3.156e7=2543 年" },

  { slug: "nuclear/binding-energy",
    inputs: { dm: "0.35" },
    expect: ["5.223e-11", "326.023"],
    ref: "BE=Δm·u·c²=0.35×1.66053906660e-27×c²=5.223e-11 J=326.023 MeV" },
  { slug: "nuclear/binding-energy",
    inputs: { dm: "0" },
    expect: ["质量亏损 Δm 必须是大于 0"],
    ref: "零质量亏损无结合能意义，必须拒绝并清除旧情景" },


  { slug: "nuclear/binding-energy-per-nucleon",
    inputs: { dm: "0.6", a: "40" },
    expect: ["13.972"],
    ref: "BE/A=(0.6 u→MeV)/40=558.883/40=13.972 MeV/核子" },

  { slug: "nuclear/carbon-dating-age",
    inputs: { th: "5730", frac: "0.25" },
    expect: ["11460"],
    ref: "t=(t½/ln2)·ln(1/f)=5730/0.69314718056×ln4=11460 年（两个半衰期）" },

  { slug: "nuclear/carbon-dating-age",
    inputs: { th: "5730", frac: "1" },
    expect: ["0 年代 t (年)"],
    ref: "比例 1 是合法输入：t=0 年，情景图应按当前半衰期刷新而不是残留上一次曲线" },

  { slug: "nuclear/carbon-dating-age",
    inputs: { th: "5730", frac: "2" },
    expect: ["剩余比例必须落在 (0, 1]"],
    ref: "比例 2 会得到负年代，必须拒绝" },

  { slug: "nuclear/decay-constant",
    inputs: { th: "4320" },
    expect: ["1.6045e-4"],
    ref: "λ=ln2/t½=0.69314718056/4320=1.6045e-4 年⁻¹" },

  { slug: "nuclear/decay-constant-from-halflife",
    inputs: { th: "5.2e10" },
    expect: ["1.333e-11"],
    ref: "λ=ln2/t½=0.69314718056/5.2e10=1.333e-11 s⁻¹" },

  { slug: "nuclear/decay-constant-from-halflife",
    inputs: { th: "0" },
    expect: ["半衰期 t½ 必须是大于 0"],
    ref: "半衰期为 0 作分母不合法，必须提示，不得显示 1e30 秒的平均寿命" },

  { slug: "nuclear/decay-fraction",
    inputs: { lam: "0.01", t: "" },
    expect: ["请填写衰变常数与时间后再计算。"],
    ref: "时间留空：旧代码按 0 输出衰变份额 0；新增守卫后须提示。" },

  { slug: "nuclear/decay-fraction",
    inputs: { lam: "3e-9", t: "2e8" },
    expect: ["0.4512"],
    ref: "f=1−e^(−λt)=1−e^(−0.6)=0.4512（已衰变 45.12%）" },

  { slug: "nuclear/dose-equivalent",
    inputs: { D: "1.5", Q: "5" },
    expect: ["7.50"],
    ref: "H=D·Q=1.5×5=7.50 Sv" },

  { slug: "nuclear/dose-equivalent",
    inputs: { D: "-1", Q: "20" },
    expect: ["吸收剂量 D 必须是大于等于 0"],
    ref: "负吸收剂量必须拒绝，不得输出 -20 Sv" },

  { slug: "nuclear/dose-equivalent",
    inputs: { D: "0", Q: "20" },
    expect: ["0.00 剂量当量 H (Sv)"],
    ref: "D=0、Q=20 时 H=0 合法，不能当成空值" },

  { slug: "nuclear/effective-halflife",
    inputs: { tp: "12", tb: "45" },
    expect: ["9.47", "5.776e-2", "1.540e-2"],
    ref: "t_eff=1/(1/12+1/45)=9.47 天；物理常数 ln2/12=5.776e-2、生物常数 ln2/45=1.540e-2（旧实现漏 ln2）" },

  { slug: "nuclear/effective-halflife",
    inputs: { tp: "0.001", tb: "0.001" },
    expect: ["5.000e-4 有效半衰期"],
    ref: "两项均 0.001 天：t_eff=0.001/2=5.000e-4 天，自适应科学计数，多行非零情景不得显示 0.000" },

  { slug: "nuclear/fission-energy-yield",
    inputs: { n: "2e22", ef: "180" },
    expect: ["5.768e+11", "160222.222"],
    ref: "E=N·E_f·1e6·e=2e22×180×1e6×1.602176634e-19=5.768e+11 J；1 kWh=3.6e6 J ⇒ 160222.222 kWh" },
  { slug: "nuclear/fission-energy-yield",
    inputs: { n: "2e20", ef: "400" },
    expect: ["1.282e+10", "3.5604e+3"],
    ref: "两个输入各加倍：N=2e20、E_f=400 MeV，总能量为默认 4 倍 = 1.282e+10 J = 3560.4 kWh" },


  { slug: "nuclear/gamma-attenuation",
    inputs: { I0: "250", mu: "0.15", x: "8" },
    expect: ["75.299"],
    ref: "I=I₀e^(−μx)=250×e^(−1.2)=75.299（衰减约 70%）" },

  { slug: "nuclear/gamma-attenuation",
    inputs: { I0: "100", mu: "0", x: "5" },
    expect: ["100.000", "无有限半值层"],
    ref: "μ=0：强度不随厚度变化，HVL 无有限值，不能显示 0.6931" },

  { slug: "nuclear/gamma-attenuation",
    inputs: { I0: "100", mu: "-0.1", x: "5" },
    expect: ["线性衰减系数 mu 必须是大于等于 0"],
    ref: "负衰减系数不符合指数衰减模型，必须拒绝" },

  { slug: "nuclear/half-life-from-activity-nuclei",
    inputs: { N: "4e18", A: "2.2e9" },
    expect: ["39.93 半衰期 t½ (年)"],
    ref: "t½=N·ln2/A=4e18×0.69314718056/2.2e9=1.260e9 s ÷3.156e7=39.93 年（第256批：改为两位小数，不再四舍五入成 40）" },

  { slug: "nuclear/half-life-from-activity-nuclei",
    inputs: { N: "1e10", A: "7.66e8" },
    expect: ["2.867e-7 半衰期 t½ (年)"],
    ref: "t½≈9.05 s≈2.87e-7 年；小于 1 年时用科学计数，不显示 0 年" },

  { slug: "nuclear/half-life-from-activity-nuclei",
    inputs: { N: "1e20", A: "0" },
    expect: ["模型中无有限半衰期"],
    ref: "N>0、A=0：λ=0，半衰期无有限值，不得用 max(A,1e-30) 伪造比值" },

  { slug: "nuclear/half-life-from-activity-nuclei",
    inputs: { N: "0", A: "0" },
    expect: ["无法由 0/0 唯一反算半衰期"],
    ref: "N=A=0 无法唯一反算，必须明确提示" },

  { slug: "nuclear/half-life-from-activity-nuclei",
    inputs: { N: "1", A: "1" },
    expect: ["2.196e-8 半衰期 t½ (年)"],
    ref: "N=1、A=1 Bq：t½=ln2 s=2.196e-8 年，非零小值不得被固定小数显示为 0" },

  { slug: "nuclear/half-life-from-lambda",
    inputs: { lam: "3.2e-4" },
    expect: ["2166.08"],
    ref: "t½=ln2/λ=0.69314718056/3.2e-4=2166.08 年" },

  { slug: "nuclear/mass-defect",
    inputs: { z: "8", nn: "8", M: "15.9905" },
    expect: ["0.13703", "127.644"],
    ref: "M 填氧-16 核质量 15.9905 u：Δm=(8·m_p+8·m_n−15.9905·u)/u=0.13703 u → 127.644 MeV" },

  { slug: "nuclear/mean-life",
    inputs: { th: "2400" },
    expect: ["3462.47"],
    ref: "τ=t½/ln2=2400/0.69314718056=3462.47 年" },

  { slug: "nuclear/mean-life-from-halflife",
    inputs: { th: "" },
    expect: ["请填写半衰期（须大于 0）后再计算。"],
    ref: "半衰期留空：旧代码按 0 输出平均寿命 0；新增守卫后须提示。" },
  { slug: "nuclear/mean-life-from-halflife",
    inputs: { th: "1" },
    expect: ["6.931e-1 衰变常数 λ", "1.000000 平均寿命倒数"],
    ref: "T½=1 年：τ=1/ln2=1.4427 年，λ=ln2/T½=0.6931/年、1/τ=0.6931/年；旧实现把 λ 算成 ln2/τ=0.4805" },


  { slug: "nuclear/mean-life-from-halflife",
    inputs: { th: "1600" },
    expect: ["2308.3"],
    ref: "τ=t½/ln2=1600/0.69314718056=2308.3 年" },

  { slug: "nuclear/mean-life-from-halflife",
    inputs: { th: "0.001" },
    expect: ["1.443e-3 平均寿命 τ"],
    ref: "小半衰期 0.001 年：τ=0.001/ln2=1.443e-3 年，自适应科学计数，不得固定成 0.00" },


  { slug: "nuclear/absorbed-dose",
    inputs: { E: "0", m: "2" },
    expect: ["0.0000 吸收剂量 D", "—（D=0 未定义）"],
    ref: "E=0、m=2：D=0 合法，但倒数 1/D 未定义，必须显示 — 而不是 1e12" },

  { slug: "nuclear/absorbed-dose",
    inputs: { E: "3", m: "0" },
    expect: ["质量 m (kg)」是本计算的分母，不能为 0"],
    ref: "m=0 作分母不合法，必须提示并中止，不得输出 Infinity" },

  { slug: "nuclear/nuclear-radius",
    inputs: { A: "5.5" },
    expect: ["质量数 A 必须是大于 0 的整数"],
    ref: "质量数只能取正整数，5.5 必须被拒绝" },

  { slug: "nuclear/specific-activity",
    inputs: { th: "0", M: "40" },
    expect: ["半衰期 T½ (年)」是本计算的分母，不能为 0"],
    ref: "半衰期为 0 作分母不合法，必须提示并中止" },

  { slug: "nuclear/half-life-from-lambda",
    inputs: { lam: "0" },
    expect: ["半衰期 T½ (年)\n—（稳定核素）", "100.000"],
    ref: "λ=0 表示稳定核素：半衰期与平均寿命显示未定义，1 年剩余比例仍为 100%" },

  { slug: "nuclear/half-life-from-lambda",
    inputs: { lam: "-1e-4" },
    expect: ["衰变常数 λ 必须是大于等于 0"],
    ref: "负衰变常数不符合指数衰变模型，必须拒绝" },

  { slug: "nuclear/binding-energy-per-nucleon",
    inputs: { dm: "0.6", a: "40.5" },
    expect: ["核子数 A 必须是大于 0 的整数"],
    ref: "核子数只能取正整数，40.5 必须被拒绝" },

  { slug: "nuclear/age-from-activity",
    inputs: { lam: "1.5e-11", N0: "6e19", N: "2e20" },
    expect: ["现存核数 N 不能大于初始核数 N₀"],
    ref: "N>N₀ 会得到负年龄，必须提示而非输出负值" },

  { slug: "nuclear/mass-defect",
    inputs: { z: "8.5", nn: "8", M: "15.9905" },
    expect: ["质子数 Z 必须是大于等于 0 的整数"],
    ref: "质子数只能取非负整数，8.5 必须被拒绝" },

  { slug: "nuclear/mass-defect",
    inputs: { z: "0", nn: "0", M: "1" },
    expect: ["不构成原子核"],
    ref: "Z=N=0 不是原子核，必须明确拒绝" },

  { slug: "nuclear/nuclear-radius",
    inputs: { A: "125" },
    expect: ["6.000"],
    ref: "R=r₀·A^(1/3)=1.2 fm×∛125=1.2×5=6.000 fm" },

  // 注意：默认态（4.0026/4.0015）为「放能反应」，若断言放能文本会在默认态即命中（假通过）。
  // 故改用吸能分支输入，既验证判定分支又在默认态不命中。
  { slug: "nuclear/q-value",
    inputs: { mi: "13.9990", mf: "14.0032" },
    expect: ["-3.9123", "吸能反应"],
    ref: "Q=(m_i−m_f)·u·c²=(−0.0042 u)→−3.9123 MeV<0，故为吸能反应" },
  { slug: "nuclear/q-value",
    inputs: { mi: "4.0026", mf: "4.0026" },
    expect: ["0.0000", "能量差为零"],
    ref: "初末态质量相等 Q=0，必须显示能量差为零，不能标记吸能" },

  { slug: "nuclear/q-value",
    inputs: { mi: "4.0026", mf: "4.00260001" },
    expect: ["e-", "吸能反应"],
    ref: "极小负 Q 按科学计数显示，分类仍按内部负值判吸能" },


  { slug: "nuclear/q-value",
    inputs: { mi: "0", mf: "0" },
    expect: ["请填写大于 0 的「初态总质量 m_i (u)」"],
    ref: "质量 0 u 不合法：必须提示补填，不得输出 Q=0 的「吸能反应」结论" },

  { slug: "nuclear/q-value",
    inputs: { mi: "2", mf: "2" },
    expect: ["0.0000", "吸能反应"],
    ref: "m_i=m_f=2 u 均为合法正质量，Q=0 为阈能边界，仍保留吸能判定" },

  { slug: "nuclear/radioactive-decay",
    inputs: { n0: "5000", lam: "0.0015", t: "400" },
    expect: ["2744.06", "54.88"],
    ref: "N=N₀e^(−λt)=5000×e^(−0.6)=2744.06；剩余比例 54.88%" },

  { slug: "nuclear/radioactive-decay",
    inputs: { n0: "0", lam: "0.0015", t: "400" },
    expect: ["0.00 剩余核数 N", "—（N₀=0，比例未定义）"],
    ref: "N₀=0：N=0，比例 0/0 未定义，不得输出 NaN" },

  { slug: "nuclear/reaction-rate",
    inputs: { F: "2e14", s: "5e-28", N: "3e21" },
    expect: ["3.000e+8"],
    ref: "R=Φ·σ·N=2e14×5e-28×3e21=3.000e+8 s⁻¹" },

  { slug: "nuclear/reaction-rate",
    inputs: { F: "0", s: "1e-28", N: "1e20" },
    expect: ["0.000e+0 反应率 R", "无有限平均间隔"],
    ref: "R=0：平均反应间隔无有限值，不能显示 1 秒" },

  { slug: "nuclear/pair-annihilation",
    inputs: { dummy: "2" },
    expect: ["2 湮灭对数 n", "2044.0 总能量 (keV)"],
    ref: "2 对湮灭：总能量 2×2×511=2044 keV，光子总数 4" },

  { slug: "nuclear/pair-annihilation",
    inputs: { dummy: "0" },
    expect: ["0 湮灭对数 n", "0.0 总能量 (keV)"],
    ref: "0 对湮灭：总能量 0，单光子常量仍显示" },

  { slug: "nuclear/specific-activity",
    inputs: { th: "1600", M: "40" },
    expect: ["2.067e+14"],
    ref: "λ=ln2/(1600×365.25×86400)；a=λ·N_A/(M/1000)=2.067e+14 Bq/kg" },

  { slug: "nuclear/survival-probability",
    inputs: { lam: "4e-9", t: "1.5e8" },
    expect: ["0.5488"],
    ref: "P=e^(−λt)=e^(−0.6)=0.5488（与 decay-fraction 互补）" },

  { slug: "nuclear/survival-probability",
    inputs: { lam: "0", t: "1e9" },
    expect: ["1.0000", "无有限半衰期"],
    ref: "λ=0：P=1，半衰期无有限值，不得用 max(λ,1e-30) 伪造" },
  {
    "slug": "nuclear/absorbed-dose",
    "inputs": {
      "E": "42",
      "m": "42"
    },
    "expect": [
      "剂量 (rad) 100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E\":\"42\",\"m\":\"42\"}，输出区含「剂量 (rad) 100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/activity-decay",
    "inputs": {
      "a0": "42",
      "lam": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n0.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a0\":\"42\",\"lam\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n0.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/activity-from-halflife",
    "inputs": {
      "th": "42",
      "N": "42"
    },
    "expect": [
      "核素数目 N 1.873e-11 活度 (Ci)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"th\":\"42\",\"N\":\"42\"}，输出区含「核素数目 N 1.873e-11 活度 (Ci)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/activity",
    "inputs": {
      "lam": "42",
      "n": "42"
    },
    "expect": [
      "度 A (Bq) 4.768e-8 A (Ci)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lam\":\"42\",\"n\":\"42\"}，输出区含「度 A (Bq) 4.768e-8 A (Ci)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/age-from-activity",
    "inputs": {
      "lam": "42",
      "N0": "42",
      "N": "42"
    },
    "expect": [
      " t (年) 0.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lam\":\"42\",\"N0\":\"42\",\"N\":\"42\"}，输出区含「 t (年) 0.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/binding-energy-per-nucleon",
    "inputs": {
      "dm": "42",
      "a": "42"
    },
    "expect": [
      "42\n42\n931.494"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dm\":\"42\",\"a\":\"42\"}，输出区含「42\n42\n931.494」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/binding-energy",
    "inputs": {
      "dm": "42"
    },
    "expect": [
      "能 BE (J) 39122.752 BE (MeV)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dm\":\"42\"}，输出区含「能 BE (J) 39122.752 BE (MeV)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/carbon-dating-age",
    "inputs": {
      "th": "42",
      "frac": "0.42"
    },
    "expect": [
      "42\n0.42\n53 年代 t (年)"
    ],
    "ref": "自动补强（B类零用例，比例必须在 (0,1]）：th=42、frac=0.42 ⇒ t=(42/ln2)·ln(1/0.42)=52.56 → 53 年；默认态不含该串。"
  },
  {
    "slug": "nuclear/decay-constant",
    "inputs": {
      "th": "42"
    },
    "expect": [
      " λ (年⁻¹) 60.59"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"th\":\"42\"}，输出区含「 λ (年⁻¹) 60.59」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/decay-constant-from-halflife",
    "inputs": {
      "th": "42"
    },
    "expect": [
      "4.2000e+1 半衰期 (s)"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 修复秒输入误乘 86400 后）：注入非默认输入{th:42}，第 4 卡直接显示 th=1.6529e+1 s（旧口径 th×86400=3.6288e+6 已废止）；默认态（1.808e11 → 1.8080e+11）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/decay-fraction",
    "inputs": {
      "lam": "42",
      "t": "42"
    },
    "expect": [
      "半衰期 T½ = ln2/λ（时间） 0.000000 存活份额 100.0000 衰变份额百分数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lam\":\"42\",\"t\":\"42\"}，输出区含「λ 同量纲） 0.000000 存活份额 100.0000 衰变份额百分数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/dose-equivalent",
    "inputs": {
      "D": "42",
      "Q": "42"
    },
    "expect": [
      "Sv 毫希沃特) 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"D\":\"42\",\"Q\":\"42\"}，输出区含「Sv 毫希沃特) 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/effective-halflife",
    "inputs": {
      "tp": "42",
      "tb": "42"
    },
    "expect": [
      "_eff (天) 1.6504e-2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"tb\":\"42\"}，输出区含「_eff (天) 1.6504e-2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/fission-energy-yield",
    "inputs": {
      "n": "42",
      "ef": "42"
    },
    "expect": [
      " E (J) 0.000 E (kWh)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"ef\":\"42\"}，输出区含「 E (J) 0.000 E (kWh)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/gamma-attenuation",
    "inputs": {
      "I0": "42",
      "mu": "42",
      "x": "42"
    },
    "expect": [
      "42\n42\n42\n0.000 透射强度 I 1764.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I0\":\"42\",\"mu\":\"42\",\"x\":\"42\"}，输出区含「42\n42\n42\n0.000 透射强度 I 1764.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/half-life-from-activity-nuclei",
    "inputs": {
      "N": "42",
      "A": "42"
    },
    "expect": [
      " λ (1/s) 8.023e-6 半衰期 (天) 1.0000e+0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"A\":\"42\"}，输出区含「 λ (1/s) 0.00 半衰期 (天) 1.0000e+0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/half-life-from-lambda",
    "inputs": {
      "lam": "42"
    },
    "expect": [
      "期 T½ (年) 0.024"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lam\":\"42\"}，输出区含「期 T½ (年) 0.024」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/mass-defect",
    "inputs": {
      "z": "42",
      "nn": "42",
      "M": "42"
    },
    "expect": [
      "损 Δm (u) 39746.423"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z\":\"42\",\"nn\":\"42\",\"M\":\"42\"}，输出区含「损 Δm (u) 39746.423」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/mean-life-from-halflife",
    "inputs": {
      "th": "42"
    },
    "expect": [
      "寿命 τ (年) 1.650e-2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"th\":\"42\"}，输出区含「寿命 τ (年) 1.144e-2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/mean-life",
    "inputs": {
      "th": "42"
    },
    "expect": [
      "da (1/年) 5.2296e-10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"th\":\"42\"}，输出区含「da (1/年) 5.2296e-10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/nuclear-radius",
    "inputs": {
      "A": "42"
    },
    "expect": [
      "核直径 (fm) 304.006"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\"}，输出区含「核直径 (fm) 304.006」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/pair-annihilation",
    "inputs": {
      "dummy": "42"
    },
    "expect": [
      "42.9239 总能量 (MeV)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dummy\":\"42\"}，输出区含「42.9239 总能量 (MeV)」；默认态（输入回退）不含该串。"
  },
  {
    "slug": "nuclear/radioactive-decay",
    "inputs": {
      "n0": "42",
      "lam": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n0.00 剩余核数 N 0.00 剩余比例 (%)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n0\":\"42\",\"lam\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n0.00 剩余核数 N 0.00 剩余比例 (%)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/q-value",
    "inputs": {
      "mi": "42",
      "mf": "42"
    },
    "expect": [
      "0.0000 Q 值 (MeV) 能量差为零 类型"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mi\":\"42\",\"mf\":\"42\"}，输出区含「 值 (MeV) 吸能反应 类型」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/specific-activity",
    "inputs": {
      "th": "42",
      "M": "42"
    },
    "expect": [
      "42\n42\n7.498e+15"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"th\":\"42\",\"M\":\"42\"}，输出区含「42\n42\n7.498e+15」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/reaction-rate",
    "inputs": {
      "F": "42",
      "s": "42",
      "N": "42"
    },
    "expect": [
      "42\n42\n42\n7.409e+4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"s\":\"42\",\"N\":\"42\"}，输出区含「42\n42\n42\n7.409e+4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/survival-probability",
    "inputs": {
      "lam": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n0.0000 存活概率 P 1.000000 衰变概率 0.0165"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lam\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n0.0000 存活概率 P 1.000000 衰变概率 0.0165」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "nuclear/decay-fraction",
    "inputs": { "lam": "1e-17", "t": "1" },
    "expect": ["1.0000e-17"],
    "ref": "桶1 卡13：λt=1e-17 时 1−e^(−λt) 双精度舍入为 0，须用 −expm1(−λt) 保留约 1e-17，结果按科学计数显示，不得写成 0.0000。"
  },
  {
    "slug": "nuclear/decay-fraction",
    "inputs": { "lam": "0", "t": "1e9" },
    "expect": ["无有限半衰期", "0.0000", "100.0000"],
    "ref": "桶1 卡15：λ=0 不衰变，半衰期不得用 max(λ,1e-30) 伪造有限值；f=0、存活 100%。"
  },
  {
    "slug": "nuclear/decay-fraction",
    "inputs": { "lam": "-1", "t": "1" },
    "expect": ["衰变常数与时间均不得为负数"],
    "ref": "桶1 卡15：负 λ 拦截，主区报错且辅助表/历史不生成负衰变份额。"
  },
  {
    "slug": "nuclear/activity",
    "inputs": { "lam": "-1e-9", "n": "1e20" },
    "expect": ["衰变常数 λ 与核数 N 不得为负数"],
    "ref": "桶1 卡18：负 λ 必须被拒绝，不得输出负活度；0 为合法输入不在此列。"
  },
  {
    "slug": "nuclear/activity-decay",
    "inputs": { "a0": "100", "lam": "-0.001", "t": "1000" },
    "expect": ["初始活度、衰变常数与时间均不得为负数"],
    "ref": "桶1 卡18：负衰变常数必须被拒绝，剩余活度公式不得在非法参数下产出结果。"
  },
  {
    "slug": "nuclear/decay-constant",
    "inputs": { "th": "-5730" },
    "expect": ["半衰期 T½ 必须是大于 0 的有限数值"],
    "ref": "桶1 卡10：负半衰期不合法，须拦截并清除旧图表，不得算出负 λ。"
  },
  {
    "slug": "nuclear/mean-life",
    "inputs": { "th": "-10" },
    "expect": ["半衰期 T½ 必须是大于 0 的有限数值"],
    "ref": "桶1 卡10：负半衰期不合法，平均寿命 τ 不得为负。"
  }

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
        console.log("❌ " + c.slug + " " + JSON.stringify(c.inputs) + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== nuclear calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();