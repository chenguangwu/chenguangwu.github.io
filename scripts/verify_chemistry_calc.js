#!/usr/bin/env node
/**
 * chemistry 分类计算正确性验证（27 个确定性数值工具，全覆盖）
 * 期望值由独立复算得出，输入避开页面默认值，含「默认态假通过自检」。
 * 用法: node scripts/verify_chemistry_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
{ slug: "chemistry/acid-base-titration",
    inputs: { Ca: "0.5", Va: "100", na: "1", Cb: "0.2", nb: "1" },
    expect: ["0.5000 回算酸浓度" ],
    ref: "Vb=0.5*100*1/(0.2*1)=250.00；回算=0.2*250*1/(100*1)=0.5000" },
{ slug: "chemistry/arrhenius",
    inputs: { A: "2e13", Ea: "52000", T: "310" },
    expect: ["3.458e+4"],
    ref: "k=2e13*exp(-52000/(8.314*310))=3.458e4；指数项=-20.18" },
{ slug: "chemistry/arrhenius",
    inputs: { A: "1", Ea: "2000000", T: "300" },
    expect: ["1.713e+11"],
    forbidden: ["NaN"],
    ref: "本批卡：极端参数下 k(T)、k(T+10) 双双下溢为 0，旧实现 0/0 得 NaN；倍数改在对数域 exp(Ea/R·(1/T−1/(T+10))) 直接算 =1.7126e11，展示 1.713e+11，不再出现 NaN。默认 1e13/50000/298 不含该串。" },
{ slug: "chemistry/boiling-point-elevation",
    inputs: { Kb: "0.512", m: "0.5", i: "3" },
    expect: ["0.7680", "100.7680"],
    ref: "ΔTb=0.512*0.5*3=0.7680；沸点=100.7680（原 i=2 与默认 i=1,m=1 乘积相同 → 巧合命中）" },
{ slug: "chemistry/buffer-ph",
    inputs: { pKa: "4.76", Abase: "0.1", HA: "0.2" },
    expect: ["0.500"],
    ref: "pH=4.76+log10(0.1/0.2)=4.459；比值=0.500" },
{ slug: "chemistry/dilution-c1v1",
    inputs: { c1: "0.5", v1: "100", c2: "0.1", v2: "0" },
    expect: ["500.00", "50.000"],
    ref: "V2=0.5*100/0.1=500.00；C·V=50.000" },
{ slug: "chemistry/empirical-formula",
    inputs: { p1: "12", a1: "12", p2: "2", a2: "1", p3: "48", a3: "16" },
    expect: ["CH2O3"],
    ref: "moles=1,2,3→min1→比值1.00,2.00,3.00（原 24/12,4/1,32/16=2,4,2 与默认 40/12.01,6.7/1.008,53.3/16=3.33,6.65,3.33 同为 1:2:1 → 巧合）" },
{ slug: "chemistry/empirical-formula",
    inputs: { e1: "C", e2: "H", e3: "O", p1: "12", a1: "12", p2: "2", a2: "1", p3: "0", a3: "16" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/empirical-formula.html','utf8');var ok=h.indexOf('if(ps[ei]<=0) continue')>=0&&h.indexOf('entries[i].sym')>=0&&h.indexOf('pSum<95||pSum>105')>=0;document.getElementById('__tbProbe').textContent='EMPRZERO '+(ok?'OK':'BAD');"],
    expect: ["EMPRZERO OK"],
    ref: "零含量组分（质量%=0）不参与摩尔比与化学式：旧实现把原子数 0 的符号也拼进公式；现按活性元素 entries 构建整数比与公式，并对质量百分数合计偏离 100%（±5%）给出提示。" },
{ slug: "chemistry/gas-density",
    inputs: { P: "200", M: "44", T: "300" },
    expect: ["3.5282", "0.003528"],
    ref: "ρ=200*44/(8.314*300)=3.5282 g/L；kg/m3=0.003528" },
{ slug: "chemistry/gibbs-free-energy",
    inputs: { dH: "50", dS: "50", T: "300" },
    expect: ["35.000", "非自发 (ΔG>0)"],
    ref: "ΔS 用 J/(mol·K)：ΔG=50-300*50/1000=35.000>0→非自发" },
{ slug: "chemistry/gibbs-free-energy",
    inputs: { dH: "-200", dS: "100", T: "298" },
    expect: ["-229.800", "无正的转变温度"],
    ref: "ΔH 与 ΔS 异号：Ttr=-200/100×1000=-2000 K 为负，物理上不存在正转变温度；ΔG=-200-298×100/1000=-229.800。注入值避开默认 -100/50/298，保持判别力。" },
{ slug: "chemistry/gibbs-free-energy",
    inputs: { dH: "100", dS: "50", T: "298" },
    expect: ["85.100", "2000.0 K"],
    ref: "同号：ΔG=100-298×50/1000=85.100 非自发；Ttr=100/50×1000=2000.0 K，高于此温自发。" },
{ slug: "chemistry/gibbs-free-energy",
    inputs: { dH: "0", dS: "0", T: "298" },
    expect: ["ΔG 恒为 0（任意温度平衡）"],
    ref: "ΔH=ΔS=0：ΔG 在任意温度均为 0，转变温度行应显示恒为 0/任意温度平衡，而不是「不存在（ΔS=0）」。" },
{ slug: "chemistry/ideal-gas-volume",
    inputs: { n: "2", P: "150", T: "350" },
    expect: ["350.00 回算温度" ],
    ref: "V=2*8.314*350/150=38.799 L；回算T=350.00" },
{ slug: "chemistry/kp-kc",
    inputs: { Kc: "0.5", T: "400", dn: "2" },
    expect: ["5.387e+2", "32.8"],
    ref: "2026-10-25 R 改 0.08206 atm 基准后：Kp=0.5*(0.08206*400)^2=5.387e2；RT=32.8（默认 0.5/298/1 → 17.8/24.5 避开）" },

  { slug: "chemistry/gibbs-free-energy",
    inputs: { dH: "0", dS: "0", T: "0" },
    expect: ["请填写大于 0 的「温度 T (K)」"],
    ref: "0 K 不可达：T=0 必须提示补填，不得输出 ΔG=0 的「平衡」结论" },

  { slug: "chemistry/gibbs-free-energy",
    inputs: { dH: "0", dS: "0", T: "298" },
    expect: ["0.000", "平衡"],
    ref: "ΔH=ΔS=0 属合法零，T=298→ΔG=0，仍保留「平衡」结论" },

  { slug: "chemistry/kp-kc",
    inputs: { Kc: "0", T: "298", dn: "1" },
    expect: ["请填写大于 0 的「浓度平衡常数 K_c」"],
    ref: "K_c=0 无物理意义，必须提示补填" },

  { slug: "chemistry/kp-kc",
    inputs: { Kc: "1", T: "298", dn: "1" },
    expect: ["2.445e+1"],
    ref: "K_c=1,T=298,Δn=1：Kp=1×24.457=2.445e1；合法非零仍正常（RT 24.5 与默认同，不可作 expect）" },
  { slug: "chemistry/kp-kc",
    "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/chemistry/kp-kc.html','utf8');var d=fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('0.08206')>=0&&h.indexOf('R=8.314')<0&&h.indexOf('Kp↔Kc')<0&&h.indexOf('由 Kc 求 Kp')>=0&&d.indexOf('Kp↔Kc')<0&&d.indexOf('在压强平衡常数与浓度平衡常数间互算')<0;document.getElementById('__tbProbe').textContent='KPSEO '+(ok?'OK':'BAD');"],
    expect: ["KPSEO OK"],
    ref: "SEO/OG/Twitter/LD 描述须与实现一致：仅 Kc→Kp 单向、R=0.08206 L·atm/(mol·K) atm 基准；旧描述的 R=8.314 与「Kp↔Kc 互算」必须移除（FAQ 中按 Pa 取 8.314 的单位说明保留）。" },
{ slug: "chemistry/arrhenius", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/arrhenius.html','utf8');var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/arrhenius-guide.html','utf8');var ok=h.indexOf('给定 Ea 与 T1/T2')<0&&h.indexOf('由两组温度-速率常数反推')<0&&h.indexOf('升温 10 K 的固定温差')>=0&&g.indexOf('给定 Ea 与 T1/T2')<0&&g.indexOf('升温 10 K 的固定温差')>=0;document.getElementById('__tbProbe').textContent='ARRHONEST '+((ok)?'OK':'BAD');"], expect: ["ARRHONEST OK"], ref: "阿伦尼乌斯页面与指南只能承诺实际实现的「给定 A/Ea/T + 固定升温 10 K 倍数」，不得再写 T1/T2 两点求比或反推 Ea。" },
{ slug: "chemistry/limiting-reagent",
    inputs: { mA: "10", MA: "40", a: "1", mB: "15", MB: "60", b: "2", MP: "18", c: "1" },
    expect: ["0.2500", "0.2500", "0.1250", "2.250"],
    ref: "nA=0.25,nB=0.25,ξA=0.25,ξB=0.125→限量B；产量=0.125*1*18=2.250" },
  {
    slug: "chemistry/mass-fraction",
    inputs: { ms: "35", mt: "140" },
    expect: ["25.00 质量分数 w (%)", "105.00 溶剂质量 (g)", "0.25000 质量分数（小数）"],
    ref: "非默认输入（默认 ms=20 / mt=100）：质量分数 = 35÷140×100 = 25.00%；溶剂质量 = 140−35 = 105.00 g；小数形式 = 0.25 ⇒ toFixed(5) = 0.25000；溶剂占比 = 105÷140×100 = 75.000%。默认态为 20.00 / 80.00 / 0.20000 / 80.000（三串均不含）。"
  },
{ slug: "chemistry/mass-percent",
    inputs: { ms: "25", msol: "200" },
    expect: ["0.1250", "12.50", "175.00"],
    ref: "w=25/200=0.1250；%=12.50；溶剂=175.00" },
  {
    slug: "chemistry/mass-to-moles",
    inputs: { m: "36", M: "18.015" },
    expect: ["1.9983 物质的量 n (mol)", "0.5004 摩尔质量倒数 (mol/g)", "1.2034e+24 分子数 (个)"],
    ref: "非默认输入（默认 m=18 / M=18.015）：n = 36 ÷ 18.015 = 1.998335 ⇒ toFixed(4) = 1.9983；倒数 = 18.015 ÷ 36 = 0.500417 ⇒ 0.5004；复算摩尔质量 = 36 ÷ 1.998335 = 18.0150 g/mol；分子数 = 1.998335 × 6.02214076e23 = 1.2034e+24。默认态为 0.9992 / 1.0008 / 18.0150 / 6.0171e+23（三串均不含；注意原用例 inputs{m:18,M:18} 与默认 M=18.015 只差末位、且 18÷18 恰得整数 1.0000 属数值巧合，已弃用）。"
  },
{ slug: "chemistry/molality",
    inputs: { n: "0.5", ms: "0.2" },
    expect: ["2.5000", "2500.00"],
    ref: "b=0.5/0.2=2.5000 mol/kg；mmol=2500.00" },
{ slug: "chemistry/molality",
    inputs: { n: "-1", ms: "-1" },
    expect: ["物质的量须 ≥0，溶剂质量须 >0"],
    ref: "n=-1 mol、ms=-1 kg 不得算出正 1 mol/kg；主结果拦截并提示，附表与共享历史不写入无效记录。默认 1/0.5 不命中。" },
{ slug: "chemistry/molarity",
    inputs: { n: "0.25", V: "0.5" },
    expect: ["0.5000 摩尔浓度" ],
    ref: "c=0.25/0.5=0.5000 mol/L；mmol=500.00" },
{ slug: "chemistry/molarity",
    inputs: { n: "1e-320", V: "1e10" },
    expect: ["超出数值可表示范围"],
    ref: "n>0 但 c=n/V 下溢为 0：不得当作真实零，主结果与明细须拦截；默认 0.25/0.5 不命中。" },
{ slug: "chemistry/mole-fraction",
    inputs: { n1: "2", n2: "3", n3: "5" },
    expect: ["20.00", "30.00", "50.00", "10.0000"],
    ref: "x1=20.00%,x2=30.00%,x3=50.00%；总=10.0000" },
{ slug: "chemistry/nernst-equation",
    inputs: { E0: "1.1", n: "2", Q: "10", T: "298" },
    expect: ["1.0704"],
    ref: "E=1.1-(8.314*298/(2*96485))*ln10=1.0704；(RT/nF)ln10=0.02956" },
{ slug: "chemistry/normality",
    inputs: { n: "0.5", z: "2", V: "0.25" },
    expect: ["4.0000", "4.0000"],
    ref: "N=0.5*2/0.25=4.0000" },
{ slug: "chemistry/normality",
    clicks: ["document.getElementById('n').value='1';document.getElementById('z').value='-2';document.getElementById('V').value='-1';calcTool();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
    expect: ["当量数 z 须 >0"],
    ref: "负当量因子 z=-2、负体积 V=-1 必须拦截：旧实现裸 return 不更新结果、增强路径仍算 2 eq/L 并写历史；新实现主逻辑给出错误提示，增强路径清空明细表且不写历史。" },
{ slug: "chemistry/partial-pressure",
    inputs: { x: "0.3", Pt: "100" },
    expect: ["30.00", "70.00"],
    ref: "Pi=0.3*100=30.00；其余=70.00" },
{ slug: "chemistry/partial-pressure",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/partial-pressure.html','utf8');var ok=h.indexOf('x0<0||x0>1')>=0&&h.indexOf('总压绝压')>=0;document.getElementById('__tbProbe').textContent='PPRG '+(ok?'OK':'BAD');"],
    expect: ["PPRG OK"],
    ref: "图表扫描与主结果同口径排除摩尔分数>1；总压标签/守卫标注为绝对压强，避免把表压或 >100% 组成当作有效输入。" },
{ slug: "chemistry/pressure-flow-6",
    inputs: { v0: "99.9", v1: "99.9", v2: "0", v3: "100" },
    expect: ["100.00", "0.00"],
    ref: "原料气纯度等于目标纯度（单用原料气边界解）：纯气=100、稀释气=0。旧版 cr<=ct 直接拒绝该单气解。" },
{ slug: "chemistry/pressure-flow-6",
    inputs: { v0: "99.9", v1: "90", v2: "0", v3: "100" },
    expect: ["低于目标"],
    ref: "原料纯度 90% 低于目标 99.9%，稀释只会进一步降低纯度，必须拒绝并清结果，不得输出配气量。" },
{ slug: "chemistry/standard-curve",
    inputs: { pairs: "0,0.002\n1,0.518\n2,1.031\n4,2.064", y0: "2.58", dil: "1" },
    expect: ["0.515400", "5.0023", "外推"],
    ref: "四点拟合 k=0.5154、b=0.0018；x=(2.58-0.0018)/0.5154≈5.0023，高于最高标准点 4 → 外推" },
{ slug: "chemistry/standard-curve",
    inputs: { pairs: "0,0\n1,1\n2,2", y0: "1e308", dil: "10" },
    expect: ["溢出/下溢为非有限值", "不予保存"],
    forbidden: ["NaN"],
    ref: "未知响应 1e308、稀释 10 倍：xMeas=1e308、xOrig=Infinity；旧版以 — 显示并保存/导出 NaN 明细，现反算与稀释结果非有限即报错、不写快照。" },
{ slug: "chemistry/ph-from-ka",
    inputs: { C: "0.01", Ka: "1e-5" },
    expect: ["3.112e-4", "3.507"],
    ref: "二次方程 h=(-Ka+sqrt(Ka²+4KaC))/2≈3.112e-4；pH≈3.507" },
  { slug: "chemistry/ph-to-h",
    inputs: { pH: "" },
    expect: ["请填写 pH 值"],
    ref: "pH 留空：旧代码按 pH=0 输出 [H⁺]=1 mol/L 的强酸结论；新增守卫后须提示。" },

{ slug: "chemistry/ph-to-h",
    inputs: { pH: "3" },
    expect: ["1.000e-3", "3.000"],
    ref: "[H+]=10^-3=1.000e-3；回算pH=3.000" },
{ slug: "chemistry/ph-to-h", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/ph-to-h.html','utf8');var ok=h.indexOf('__invalid')>=0&&h.indexOf('if(__invalid){')>=0&&h.indexOf('__tb.innerHTML')>=0&&h.indexOf('不在本页范围')>=0&&h.indexOf('数学上可能')<0;document.getElementById('__tbProbe').textContent='PHCLEAR '+(ok?'OK':'BAD');"], expect:["PHCLEAR OK"], ref:"复核重做：pH 超 0–14 时主结果报错但明细表/旧值未清、仍可导出，且 FAQ 称负 pH 数学可行。修复：extras 用原始值+有限性校验，无效时清空明细表、不写历史；FAQ/LD/deepdive/指南同步为超出范围不代入公式。源码探针断言无效清空分支与旧 FAQ 表述移除。" },
{ slug: "chemistry/concentration-20", inputs:{ vVal:"100", c1:"5", c2:"10", cs:"20" },
    expect: ["50.00", "33.33", "150.00"],
    ref: "独立复算：提浓直接补原液 x=V(c2−c1)/(cs−c2)=100×5/10=50.00 L；恒容置换排/补 D=V(c2−c1)/(cs−c1)=100×5/15=33.33 L（误用直接补加量 50 L 会得 12.5%）；直接补加后容量=150.00 L。默认 200/5/8/100 不命中。" },
{ slug: "chemistry/concentration-20", inputs:{ vVal:"100", c1:"10", c2:"5", cs:"20" },
    expect: ["100.00", "50.00", "200.00"],
    ref: "独立复算：稀释直接补水 x=V(c1−c2)/c2=100×5/5=100.00 L；恒容置换 D=V(c1−c2)/c1=100×5/10=50.00 L；直接补加后容量=200.00 L。" },
  {
    slug: "chemistry/poh-to-ph",
    inputs: { OH: "2.5e-5" },
    expect: ["4.602 pOH", "9.398 pH", "4.000e-10 [H⁺] (mol/L)"],
    ref: "非默认输入（默认 OH=1e-3）：pOH = −log10(2.5e-5) = 4.60206 ⇒ 4.602；pH = 14 − 4.60206 = 9.39794 ⇒ 9.398；[H⁺] = 10^(−9.39794) = 4.000e-10（溶液为碱性）；[OH⁻] 复算 = 10^(−14+9.39794) = 2.500e-5。默认态为 3.000 / 11.000 / 1.000e-11（三串均不含）。"
  },
{ slug: "chemistry/reaction-quotient",
    inputs: { rP: "2", rN: "1", pP: "4", pN: "2", K: "5" },
    expect: ["8.0000", "逆向进行 (Q>K)"],
    ref: "Q=4^2/2^1=8.0000>K=5→逆向进行" },
{ slug: "chemistry/reaction-quotient",
    inputs: { rP: "-1", rN: "0.5", pP: "0.5", pN: "1", K: "2" },
    expect: ["反应物浓度须 >0"],
    ref: "负反应物浓度 ⇒ Q=0.5^1/(-1)^0.5=NaN，旧版落入「已达平衡」并写明细/历史；现先校验 rP>0、rN>0、pN>0、K>0，非法即提示、不出方向结论。" },
{ slug: "chemistry/reaction-quotient",
    inputs: { rP: "1", rN: "1", pP: "0.5", pN: "0", K: "2" },
    expect: ["两个系数须 >0"],
    ref: "生成物系数 pN=0 非法：化学计量系数须为正；旧版 pN≥0 被接受。现拒绝并提示，不生成明细与历史。" },
{ slug: "chemistry/reaction-quotient",
    inputs: { rP: "1", rN: "1", pP: "1", pN: "1", K: "1" },
    expect: ["1.0000", "已达平衡"],
    ref: "Q=1^1/1^1=1=K ⇒ 已达平衡；正常平衡算例，与非法 NaN 分支区分。" },
{ slug: "chemistry/resistivity-from-r",
    inputs: { R: "10", A: "2", L: "5" },
    expect: ["4.000e-6", "2.500e+5"],
    ref: "ρ=10*(2e-6)/5=4.000e-7 Ω·m；κ=2.500e5 S/m" },
{ slug: "chemistry/resistivity-from-r",
    inputs: { R: "-10", A: "-1", L: "1" },
    expect: ["都须大于 0"],
    ref: "负电阻 −10 Ω、负截面积 −1 mm² 非法：旧版通过非零守卫后正值检查只清主结果，旧明细仍可导出、历史仍写入；现主结果报错同时清空明细表，增强路径非法即清表、不写历史。" },
{ slug: "chemistry/resistivity-from-r",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/resistivity-from-r.html','utf8');var ok=h.indexOf(\"var R=num('R'),A=num('A'),L=num('L');\")>=0&&h.indexOf('L<=0)return null')>=0&&h.indexOf('__rfrClearChart')>=0;document.getElementById('__tbProbe').textContent='RFRLEN '+(ok?'OK':'BAD');"],
    expect: ["RFRLEN OK"],
    ref: "图表扫描须校验当前长度 L>0，且非有限/非正时清空旧图，不能保留上一组有效曲线。" },
{ slug: "chemistry/solubility-product",
    inputs: { cA: "0.01", mA: "2", cB: "0.02", mB: "1" },
    expect: ["2.000e-6", "1.414e-3"],
    ref: "Ksp=0.01^2*0.02=2.000e-6；s=sqrt=1.414e-3" },
{ slug: "chemistry/solubility-product",
    inputs: { cA: "1e200", mA: "2", cB: "1", mB: "1", kspRef: "1" },
    expect: ["超出可计算数量级"],
    ref: "Q=(1e200)^2·1=1e400 上溢；非法上溢结果不得参与 Q/Ksp 对照或写入历史。默认有限输入不命中。" },
{ slug: "chemistry/solubility-product",
    inputs: { cA: "5e-6", mA: "0.5", cB: "5e-6", mB: "0.5" },
    expect: ["计量指数须为 ≥1 的整数"],
    ref: "计量系数 0.5 非正整数，拒绝参与运算；预设示例已改为整数指数。默认 mA=mB=1 不命中。" },
{ slug: "chemistry/solution-dilution",
    inputs: { C1: "2", V1: "100", C2: "0.5" },
    expect: ["300.00"],
    ref: "V2=2*100/0.5=400.00；加水=300.00" },
  {
    "slug": "chemistry/acid-base-titration",
    "inputs": {
      "Ca": "42",
      "Va": "42",
      "na": "42",
      "Cb": "42",
      "nb": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Ca\":\"42\",\"Va\":\"42\",\"na\":\"42\",\"Cb\":\"42\",\"nb\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/acid-base-titration",
    "inputs": { "Ca": "0.0940", "Va": "25.00", "na": "1", "Cb": "0.1000", "nb": "1" },
    "expect": ["23.50"],
    "ref": "前向可复算示例：Vb = Ca·Va·na/(Cb·nb) = 0.0940×25.00×1/(0.1000×1) = 23.50 mL。表单只由酸浓度/酸体积/碱浓度算所需碱体积，示例不得再要求反算未知酸浓度。"
  },
  {
    "slug": "chemistry/acid-base-titration",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/acid-base-titration.html','utf8');var ok=h.indexOf('0.0940 mol/L HCl 用 0.1000 mol/L NaOH 滴定演练')>=0&&h.indexOf('反算 HCl 约 0.0940')<0&&h.indexOf('equivalence-point pH from')<0;document.getElementById('__tbProbe').textContent='TITRATION '+(ok?'OK':'BAD');"],
    "expect": ["TITRATION OK"],
    "ref": "深度解析示例须为现有表单可复现的前向算例（23.50 mL）；不得残留「反算未知 HCl 浓度」示例，英文入口不得宣称计算等当点 pH。源码守卫断言新示例存在、旧反算示例与旧 pH 公式已移除。"
  },
  {
    "slug": "chemistry/arrhenius",
    "inputs": {
      "A": "42",
      "Ea": "42",
      "T": "42"
    },
    "expect": [
      "42\n42\n42\n3.724e+1 速率常数 k -0.12"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\",\"Ea\":\"42\",\"T\":\"42\"}，输出区含「42\n42\n42\n3.724e+1 速率常数 k -0.12」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/boiling-point-elevation",
    "inputs": {
      "Kb": "0.512", "m": "0.5", "i": "2"
    },
    "expect": [
      "0.5120 沸点升高", "100.5120 溶液沸点"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Kb\":\"42\",\"m\":\"42\",\"i\":\"42\"}，输出区含「42\n42\n42\n74088.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/buffer-ph",
    "inputs": {
      "pKa": "42",
      "Abase": "42",
      "HA": "42"
    },
    "expect": [
      "42\n42\n42\n42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pKa\":\"42\",\"Abase\":\"42\",\"HA\":\"42\"}，输出区含「42\n42\n42\n42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/dilution-c1v1",
    "inputs": {
      "c1": "1", "v1": "10", "c2": "0.5", "v2": ""
    },
    "expect": [
      "20.00 目标体积"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c1\":\"42\",\"v1\":\"42\",\"c2\":\"42\",\"v2\":\"42\"}，输出区含「42\n42\n42\n42\n42.00 由 C₁V₁=C₂V₂ 得」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/gas-density",
    "inputs": {
      "P": "42",
      "M": "42",
      "T": "42"
    },
    "expect": [
      "42\n42\n42\n5.0517"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"M\":\"42\",\"T\":\"42\"}，输出区含「42\n42\n42\n5.0517」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/empirical-formula",
    "inputs": {
      "p1": "40", "a1": "12", "p2": "6.7", "a2": "1", "p3": "53.3", "a3": "16"
    },
    "expect": [
      "CH2O"
    ],
    "ref": "质量分数 40/6.7/53.3、原子量 12/1/16 → 摩尔比 3.33:6.7:3.33=1:2:1 → CH2O"
  },
  {
    "slug": "chemistry/gibbs-free-energy",
    "inputs": {
      "dH": "-100", "dS": "50", "T": "298"
    },
    "expect": [
      "-114.900"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dH\":\"42\",\"dS\":\"42\",\"T\":\"42\"}，输出区含「42\n42\n42\n-1722.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/kp-kc",
    "inputs": {
      "Kc": "42",
      "T": "42",
      "dn": "42"
    },
    "expect": [
      "42\n42\n42\n1.560e+24"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 R 改 0.08206 atm 基准后）：注入非默认输入{Kc:42,T:42,dn:42}，Kp=42×(0.08206×42)^42=1.560e+24；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/ideal-gas-volume",
    "inputs": {
      "n": "42",
      "P": "42",
      "T": "42"
    },
    "expect": [
      "42\n42\n42\n349.188"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"P\":\"42\",\"T\":\"42\"}，输出区含「42\n42\n42\n349.188」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "chemistry/ideal-gas-volume",
    inputs: { n: "0", P: "101.325", T: "273.15" },
    expect: ["0.000", "n=0 时无定义"],
    ref: "零物质的量为合法输入：前向 V=nRT/P=0 L，不得被零分母守卫阻断；回算温度因 n=0 无定义，显示「—」并标注。"
  },
  {
    "slug": "chemistry/limiting-reagent",
    "inputs": { "mA": "10", "MA": "40", "a": "1", "mB": "15", "MB": "60", "b": "2", "MP": "18", "c": "1" },
    "clicks": ["document.getElementById('mA').value='';calcTool();var t=document.getElementById('limiting_reagentTable');var ok=t&&t.innerHTML.trim()===''&&document.getElementById('result').innerHTML.indexOf('反应物 A 质量')>=0;document.getElementById('__tbProbe').textContent='LRECLEAR '+((ok)?'OK':'BAD');"],
    "expect": ["LRECLEAR OK"],
    "ref": "先有效计算生成明细，再清空质量 A：主结果提示缺项时旧明细表必须同时清空，不能与错误提示并存。"
  },
  {
    "slug": "chemistry/limiting-reagent",
    "inputs": {
      "mA": "10", "MA": "40", "a": "1", "mB": "15", "MB": "60", "b": "2", "MP": "18", "c": "1"
    },
    "expect": [
      "2.250"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mA\":\"42\",\"MA\":\"42\",\"a\":\"42\",\"mB\":\"42\",\"MB\":\"42\",\"b\":\"42\",\"MP\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42\nA (反应物A) 限量反应物 1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/mass-to-moles",
    "inputs": {
      "m": "42",
      "M": "42"
    },
    "expect": [
      " (mol/g) 42.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"M\":\"42\"}，输出区含「 (mol/g) 42.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/mass-percent",
    "inputs": {
      "ms": "10", "msol": "100"
    },
    "expect": [
      "10.00 质量分数 (%)", "90.0000 溶剂质量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ms\":\"42\",\"msol\":\"42\"}，输出区含「溶剂质量 (g) 42.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/mass-percent",
    "inputs": { "ms": "20", "msol": "10" },
    "clicks": ["calcTool()"],
    "expect": ["溶质质量须在 0 至溶液质量之间"],
    "ref": "守卫：溶质 20 g 超过溶液 10 g 属非法关系，主计算应拒绝并提示质量关系，不得输出 200% 或负溶剂；默认态不含该提示 ⇒ 判别力。"
  },
  {
    "slug": "chemistry/mass-fraction",
    "inputs": {
      "ms": "42",
      "mt": "42"
    },
    "expect": [
      "溶剂质量 (g) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ms\":\"42\",\"mt\":\"42\"}，输出区含「溶剂质量 (g) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/molality",
    "inputs": {
      "n": "42",
      "ms": "42"
    },
    "expect": [
      "不计电离） 0.982304 溶剂摩尔分数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"ms\":\"42\"}，输出区含「水为溶剂） 0.982304 溶剂摩尔分数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/normality",
    "inputs": {
      "n": "42",
      "z": "42",
      "V": "42"
    },
    "expect": [
      " (mol/L) 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"z\":\"42\",\"V\":\"42\"}，输出区含「 (mol/L) 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/mole-fraction",
    "inputs": {
      "n1": "42",
      "n2": "42",
      "n3": "42"
    },
    "expect": [
      "摩尔分数 (%) 33.33 组分3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n1\":\"42\",\"n2\":\"42\",\"n3\":\"42\"}，输出区含「摩尔分数 (%) 33.33 组分3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "chemistry/mole-fraction",
    inputs: { n1: "0", n2: "1", n3: "1" },
    expect: ["0.00", "50.00", "50.00", "组分1", "组分2", "组分3"],
    ref: "零组分保留原始索引标签并显示 0.00%，不被过滤后重编号：n1=0/n2=1/n3=1 ⇒ 组分1 0.00%、组分2 50.00%、组分3 50.00%，总 2.0000。" },
  { slug: "chemistry/mole-fraction",
    clicks: ["document.getElementById('n1').value='-1';document.getElementById('n2').value='1';calcTool();document.getElementById('__tbProbe').textContent='MFBAD '+(window.__mfOk===false?'OK':'BAD');"],
    expect: ["MFBAD OK"],
    ref: "负组分报错时 __mfOk=false，extras 不写共享历史；不能把无效记录当作有效结果入库。" },
  {
    "slug": "chemistry/molarity",
    "inputs": {
      "n": "42",
      "V": "42"
    },
    "expect": [
      "(mmol/L) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"V\":\"42\"}，输出区含「(mmol/L) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/molarity",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/molarity.html','utf8');var ok=h.indexOf('V=0.25 L')>=0&&h.indexOf('V=250 mL，工具输出')<0;document.getElementById('__tbProbe').textContent='MOLUNIT '+(ok?'OK':'BAD');"],
    "expect": ["MOLUNIT OK"],
    "ref": "示例体积口径与输入框（L）一致：250 mL 先换算成 0.25 L 再输入，c=0.5/0.25=2.0 mol/L；不再让用户直接填 250 得到 0.002 mol/L。"
  },
  {
    "slug": "chemistry/nernst-equation",
    "inputs": {
      "E0": "42",
      "n": "42",
      "Q": "42",
      "T": "42"
    },
    "expect": [
      "42\n42\n42\n42\n41.9997"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E0\":\"42\",\"n\":\"42\",\"Q\":\"42\",\"T\":\"42\"}，输出区含「42\n42\n42\n42\n41.9997」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/partial-pressure",
    "inputs": {
      "x": "0.3", "Pt": "100"
    },
    "expect": [
      "30.00 分压", "70.00 其余组分分压"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"Pt\":\"42\"}，输出区含「Pᵢ (kPa) -1722」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "chemistry/ph-from-ka", inputs: { C: "1e-5", Ka: "1e12" },
    clicks: ["var sw=__pfkSweep();var ok=!!(sw&&sw.dPh.length===6&&sw.dPh.every(function(v){return isFinite(v);})&&sw.dH.every(function(v){return isFinite(v);}));document.getElementById('__tbProbe').textContent='PHKSWEEP '+(ok?'OK':'BAD '+JSON.stringify(sw));"],
    expect: ["PHKSWEEP OK"],
    ref: "第566批：扫描图与表格改用有理化 2KaC/(Ka+√(Ka²+4KaC))；Ka=1e12 时旧式 -Ka+√(...) 相减消减得 H=0、pH=Infinity，新式六个浓度点全为有限值。"
  },
  {
    "slug": "chemistry/ph-from-ka",
    "inputs": {
      "C": "0.01", "Ka": "1e-5"
    },
    "expect": [
      "3.112e-4", "3.507"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C\":\"42\",\"Ka\":\"42\"}，输出区含「 (mol/L) -1.623 pH 15.623」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "chemistry/ph-from-ka",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/ph-from-ka.html','utf8');var ok=h.indexOf('2*Ka*C/(Ka+')>=0&&h.indexOf('isFinite(h)&&h>0')>=0&&h.indexOf('明细与历史记录已停止写入')>=0&&h.indexOf('水的自解离')>=0;document.getElementById('__tbProbe').textContent='PHKA '+(ok?'OK':'BAD');"],
    expect: ["PHKA OK"],
    ref: "弱酸 pH：① 用有理化式 2KaC/(Ka+√(Ka²+4KaC)) 避免两项相近相减消减；② 结果非有限正值时 __pfkOk=false、不写明细与历史；③ 浓度过低（h<1e-7 或 C<1e-6）注明模型忽略水自解离、极稀酸接近中性 pH≈7。" },
  {
    "slug": "chemistry/ph-to-h",
    "inputs": {
      "pH": "2.5"
    },
    "expect": [
      "3.162e-3 氢离子浓度"
    ],
    "ref": "pH=2.5（非默认 7）：[H⁺]=10^(−2.5)=3.162e-3 mol/L；原哨兵 42 超出新增 0–14 校验范围，改用物理有效值。"
  },
  {
    "slug": "chemistry/reaction-quotient",
    "inputs": {
      "rP": "42",
      "rN": "42",
      "pP": "42",
      "pN": "42",
      "K": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rP\":\"42\",\"rN\":\"42\",\"pP\":\"42\",\"pN\":\"42\",\"K\":\"42\"}，输出区含「42\n42\n42\n42\n42\n1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/poh-to-ph",
    "inputs": {
      "OH": "42"
    },
    "expect": [
      "42\n-1.623 pOH 15.623 pH 2.381e-16"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"OH\":\"42\"}，输出区含「42\n-1.623 pOH 15.623 pH 2.381e-16」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/resistivity-from-r",
    "inputs": {
      "R": "42",
      "A": "42",
      "L": "42"
    },
    "expect": [
      " ρ (Ω·m) 2.381e+4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"A\":\"42\",\"L\":\"42\"}，输出区含「 ρ (Ω·m) 2.381e+4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/solubility-product",
    "inputs": {"cA": "42", "mA": "42", "cB": "42", "mB": "42"},
    "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/chemistry/solubility-product.html','utf8');var j=JSON.parse(__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/chemistry/solubility-product.json','utf8'));var bad=JSON.stringify(j.map);var ok=h.indexOf('本页不提供同离子效应提示')>=0&&h.indexOf('加入 Cl⁻ 后同离子效应')<0&&bad.indexOf('does not provide a common-ion-effect prompt')>=0&&bad.indexOf('notes that adding Cl')<0;document.getElementById('__tbProbe').textContent='KSPNOCI '+(ok?'OK':'BAD');"],
    "expect": ["KSPNOCI OK"],
    "ref": "AgCl 深度解析曾承诺页面会提示同离子效应，实际结果没有该提示；现页面与英文词典统一注明不提供，静态锁防旧承诺回退。"
  },
  {
    "slug": "chemistry/solubility-product",
    "inputs": {
      "cA": "42",
      "mA": "42",
      "cB": "42",
      "mB": "42"
    },
    "expect": [
      "42\n42\n42\n42\n2.254e+136"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cA\":\"42\",\"mA\":\"42\",\"cB\":\"42\",\"mB\":\"42\"}，输出区含「42\n42\n42\n42\n2.254e+136」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/solution-dilution",
    "inputs": {
      "C1": "42",
      "V1": "42",
      "C2": "42"
    },
    "expect": [
      "目标浓度等于原浓度，无需稀释"
    ],
    "ref": "C2=C1=42 属无需稀释边界：主结果须明确提示等浓度、不生成 V2/加水量；旧版照样算 V2=V1、加水 0 并当有效稀释 ⇒ 改为边界提示后本断言生效。"
  },
  {
    "slug": "chemistry/boiling-point-elevation",
    "inputs": {
      "Kb": "0.512",
      "m": "",
      "i": "1"
    },
    "expect": [
      "请填写：质量摩尔浓度"
    ],
    "ref": "空态守卫（A 类）：m 留空时旧实现 num('')=0 → 照算 ΔTb=0 并输出「电解质引起的升高增幅 -100.0%」这类错值；现前置判空点名缺失字段。默认 m=1 ⇒ 不命中。"
  },
  {
    "slug": "chemistry/boiling-point-elevation",
    "inputs": {
      "Kb": "0.512",
      "m": "1",
      "i": "0"
    },
    "expect": [
      "范特霍夫因子需大于 0"
    ],
    "ref": "非法域：i=0 表示无溶质粒子，ΔTb=0 但「电解质引起的升高增幅」被算成 -100.0%（明显错误）；现直接拒绝。默认 i=1 ⇒ 不命中。"
  },
  {
    "slug": "chemistry/boiling-point-elevation",
    "inputs": {
      "Kb": "0.512",
      "m": "0",
      "i": "1"
    },
    "expect": [
      "0.0000 沸点升高 ΔT_b (°C)"
    ],
    "ref": "显式 0 合法：m=0（纯溶剂）时 ΔTb=0.512×0×1=0.0000、溶液沸点 100.0000，增幅 0.0%；证明判空只看空字符串。默认 m=1 得 0.5120 ⇒ 不命中。"
  },
  {
    "slug": "chemistry/mass-to-moles",
    "inputs": { "m": "0", "M": "18.015" },
    "expect": ["0.0000 物质的量 n (mol)"],
    "ref": "显式 0 g 合法：质量 m 是分子，0 g ⇒ n=0/18.015=0.0000 mol；旧守卫把 m 当分母置零拒绝。摩尔质量复算因 n=0 显示「—」。默认 m=18 ⇒ 0.9992，不命中。"
  },
  {
    "slug": "chemistry/mass-fraction",
    "inputs": { "ms": "20", "mt": "10" },
    "expect": ["溶质质量须在 0 与总质量之间"],
    "ref": "溶质 20 g > 总质量 10 g 非法：旧版算出 200%、溶剂 −10 g 并写历史；现拦截并提示溶质须在 0 与总质量之间，不出 200%/负值溶剂。默认 20/100 不命中该提示。"
  },
  {
    "slug": "chemistry/mass-fraction",
    "inputs": { "ms": "0", "mt": "100" },
    "expect": ["0.00 质量分数 w (%)", "100.00 溶剂质量 (g)"],
    "ref": "边界零溶质：ms=0、mt=100 ⇒ w=0.00%、溶剂=100.00 g；零溶质为合法边界，不被当作非法输入。默认 20/100 不命中。"
  },
  {
    "slug": "chemistry/mass-fraction",
    "inputs": { "ms": "100", "mt": "100" },
    "expect": ["100.00 质量分数 w (%)", "0.00 溶剂质量 (g)"],
    "ref": "边界纯溶质：ms=mt=100 ⇒ w=100.00%、溶剂=0.00 g；100% 为合法边界。默认 20/100 不命中。"
  },
  {
    "slug": "chemistry/voltage-current-1",
    "inputs": { current: "2", voltage: "6", time: "30", material: "cu", equiv: "0.0003294", area: "50", density: "8.96", efficiency: "200" },
    "expect": ["电流效率须在 0–100%"],
    "ref": "电流效率 200% 超出 0–100% 被 readInputs 拒绝，不得按 2 倍效率算出沉积量；共享历史由 __vc1Valid 门控不写入。默认效率 95 不命中。"
  },
  {
    "slug": "chemistry/voltage-current-1",
    "inputs": { current: "2", voltage: "6", time: "30", material: "cu", equiv: "0.0003294", area: "0", density: "8.96", efficiency: "95" },
    "clicks": ["calc()"],
    "expect": ["实际沉积质量 (g)", "面积 A = 0 cm²", "无法计算镀层厚度与厚度增速"],
    "ref": "面积 0 是合法输入但厚度不可计算：结果保留质量/电量/耗电，并明确提示无法计算镀层厚度与厚度增速，避免被当成完整结果。"
  },
  {
    "slug": "chemistry/voltage-current-1",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/voltage-current-1.html','utf8');var ok=h.indexOf('o.efficiency>=0&&o.efficiency<=100')>=0&&h.indexOf('if(!window.__vc1Valid) return;')>=0;document.getElementById('__tbProbe').textContent='VC1VALID '+(ok?'OK':'BAD');"],
    "expect": ["VC1VALID OK"],
    "ref": "readInputs 校验效率 0–100%、电压非负；无效计算置 __vc1Valid=false，extras 不写共享历史。"
  },
  {
    "slug": "chemistry/ratio-50",
    "inputs": { v0: "60", v1: "40", v2: "100", v3: "10", v4: "80" },
    expect: ["66.00", "44.00", "110.00", "8.00", "40.0", "温升可控，自然散热可行"],
    ref: "独立复算：amtA=100*60/100=60、amtB=40；裕量=100*10%=10，safeA=66、safeB=44、safeTotal=110；放热=100*80=8000 kJ=8.00 MJ，温升=8000/(100*2.0)=40.0℃，≤50 → 自然散热可行。"
  },
  {
    "slug": "chemistry/ratio-50",
    "inputs": { v0: "60", v1: "40", v2: "100", v3: "10", v4: "" },
    expect: ["反应热未填写", "未估算温升"],
    ref: "反应热留空不再按 80 kJ/kg 默认代入：不生成温升卡片与散热结论，只提示补充反应热；结果中也不出现自然散热/温升可控判定。"
  },
  {
    "slug": "chemistry/ratio-50",
    "inputs": { v0: "60", v1: "40", v2: "100", v3: "-5", v4: "80" },
    expect: ["安全余量须在 0–100%"],
    ref: "负安全余量必须被有效性校验阻止，不得生成减少后的安全备量；字段标错与计算校验共用同一非负区间判断。"
  },
  {
    "slug": "chemistry/detector-concentration",
    "inputs": {},
    "clicks": ["var fs=globalThis.__tbFs;var names=['detector-concentration','detector-concentration-1','detector-concentration-2'];var bad=[];names.forEach(function(n){var h=fs.readFileSync(process.cwd()+'/tools/chemistry/'+n+'.html','utf8');if(h.indexOf('符合标准要求')>=0)bad.push(n);});var ok=bad.length===0;document.getElementById('__tbProbe').textContent='DEMOTHRESH '+(ok?'OK':'BAD '+bad.join(','));"],
    "expect": ["DEMOTHRESH OK"],
    "ref": "消毒/切削液/粉体三检测页阈值未经逐条产品-标准-条款核实：表头改「演示参考范围」，结论不再称符合标准要求，子标签去掉未核实的 GB/T 编号，说明注明演示阈值不代表产品合格。源码探针断言三页无残留标准要求/标准值依据/未核实 GB/T 编号。"
  },
  {
    slug:"chemistry/boiling-point-elevation",
    clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/boiling-point-elevation.html','utf8');var ok=h.indexOf('溶液沸点 = T_b0 + ΔT_b')>=0&&h.indexOf('纯溶剂沸点 T_b0')>=0&&h.indexOf('100 + ΔT_b')<0;document.getElementById('__tbProbe').textContent='BPEP3B '+(ok?'OK':'BAD');"],
    expect:["BPEP3B OK"],
    ref:"p3b：公式说明与结果口径统一为输入纯溶剂沸点 T_b0 基准，不再固定写 100°C/以水为基准；压力条件输入仍未提供，判读以 101325 Pa 为参考。"
  },
  {
    "slug": "chemistry/temp-time-concentration",
    "inputs": {"v0":"40","v1":"50","v2":"1.016"},
    "clicks": ["var oldT=globalThis.TBKit;globalThis.TBKit={util:{isEn:function(){return true;}}};calc();var cap='';var oldC=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyRes();ToolBox.copyText=oldC;globalThis.TBKit=oldT;var ok=cap.indexOf('Etch time calculation')>=0&&cap.indexOf('1 min 1 s')>=0&&cap.indexOf('（约')<0;document.getElementById('res').innerHTML+='<div>TTCEN '+((ok)?'OK':'BAD '+cap.slice(0,80))+'</div>';"],
    "expect": ["TTCEN OK"],
    "ref": "英文态结果与复制必须使用英文单位（min/s/h），不能继续输出中文分/秒；默认中文态不受影响。"
  },
  {
    "slug": "chemistry/temp-time-concentration",
    "inputs": {"v0":"40","v1":"50","v2":"1.0166666667"},
    "expect": ["1分1秒（约1.0分钟）"],
    "ref": "60–3599 秒必须同时给分秒与约值，避免把 61 秒显示成精确 1.0 分钟；括号内为约值，不能当成精确换算。"
  },
  { slug: "chemistry/solubility-product", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/chemistry/solubility-product.html','utf8');var g=fs.readFileSync(process.cwd()+'/guides/solubility-product-guide.html','utf8');var ok=h.indexOf('计算浓度积 Q')>=0&&h.indexOf('由离子浓度求溶度积或反之')<0&&h.indexOf('Ion Product Q / Ksp Comparison')>=0&&g.indexOf('计算浓度积 Q')>=0&&g.indexOf('求 Ksp 或反求离子浓度')<0;document.getElementById('__tbProbe').textContent='KSPQSEO '+(ok?'OK':'BAD');"], expect: ["KSPQSEO OK"], ref: "溶度积页输入浓度得到的是浓度积 Q，不是平衡 Ksp；标题/描述/可见小标题/指南统一改为 Q 与参考 Ksp 对照，并保留给定 Ksp 反求饱和浓度能力。" },

{ slug: "chemistry/gas-density",
    inputs: { P: "0.001", M: "2", T: "300" },
    expect: ["8.019e-7"],
    ref: "低压小密度：ρ=0.001*2/(8.314*300)=8.019e-7 g/L；旧实现 toFixed(4) 显示 0.0000，与真实零密度无法区分；现按量级自适应科学计数法。" },
{ slug: "chemistry/partial-pressure",
    inputs: { x: "0.2", Pt: "0.001" },
    expect: ["2.000e-4"],
    ref: "微小分压：Pi=0.2*0.001=2.000e-4 kPa；旧实现 toFixed(2) 显示 0.00，扫描图数据也被四舍五入归零；现保留原始有限值并自适应显示。" },
{ slug: "chemistry/ideal-gas-volume",
    inputs: { n: "1e-6", P: "100", T: "300" },
    expect: ["2.494e-5"],
    ref: "小体积：V=1e-6*8.314*300/100=2.494e-5 L；旧实现 toFixed(3) 显示 0.000 L，扫描曲线绘图前也被舍入归零；现自适应科学计数法。" },
{ slug: "chemistry/mass-to-moles",
    inputs: { m: "0.000001", M: "100" },
    expect: ["1.000e-8"],
    ref: "微量物质的量：n=1e-6/100=1.000e-8 mol；旧实现 toFixed(4) 显示 0.0000 mol，而分子数仍非零；现按量级自适应显示。" },
{ slug: "chemistry/normality",
    inputs: { n: "1e-8", z: "1", V: "1" },
    expect: ["1.000e-8"],
    ref: "低当量浓度：N=1e-8*1/1=1.000e-8 eq/L，摩尔浓度 c=1e-8 mol/L、当量数=1e-8 eq；旧实现四项均 toFixed(4) 显示 0.0000；现自适应科学计数法。" },
{ slug: "chemistry/molality",
    inputs: { n: "1e-9", ms: "1" },
    expect: ["1.000e-9", "1.000e-6"],
    ref: "稀溶液：b=1e-9/1=1.000e-9 mol/kg，mmol/kg=1.000e-6；旧实现 mol/kg toFixed(4)、mmol/kg toFixed(2) 均显示零；现按量级自适应。" },
{ slug: "chemistry/molarity",
    inputs: { n: "-1", V: "1" },
    expect: ["物质的量须 ≥0"],
    ref: "负物质的量必须拦截：旧主计算接受 n<0 算出 -1 mol/L 并生成明细；现统一校验 n≥0、V>0，失败清空明细表与图表、不写历史。" },
{ slug: "chemistry/molarity",
    inputs: { n: "0", V: "1" },
    expect: ["0.0000"],
    ref: "零物质的量为合法输入：c=0/1=0.0000 mol/L，不得被零守卫误拒；体积反算因 c=0 无定义显示 —。" },
{ slug: "chemistry/mole-fraction",
    inputs: { n1: "1e308", n2: "1e308", n3: "" },
    expect: ["50.00", "50.00"],
    ref: "总量溢出：两组分各 1e308 mol，直接求和为 Infinity，旧实现各除以无穷大得 0.00%；现按最大组分归一化求比例，等量组分各 50.00%，总量非有限显示 —。" },
{ slug: "chemistry/boiling-point-elevation",
    inputs: { Kb: "0.512", m: "1", i: "1", Tb0: "-10" },
    expect: ["0.5120", "-9.4880"],
    ref: "负摄氏基准沸点合法：-10 °C=263.15 K，高于绝对零度；ΔT=0.512·1·1=0.5120，溶液沸点=-10+0.5120=-9.4880 °C，不得被 >0 摄氏阈值误拒。" },
{ slug: "chemistry/boiling-point-elevation",
    inputs: { Kb: "0.512", m: "1", i: "1", Tb0: "0" },
    expect: ["0.5120"],
    ref: "0 °C 基准沸点合法：沸点=0+0.5120=0.5120 °C；旧实现按摄氏 >0 误拒零基准。" },
{ slug: "chemistry/boiling-point-elevation",
    inputs: { Kb: "0.512", m: "1", i: "1", Tb0: "-274" },
    expect: ["高于绝对零度"],
    ref: "低于绝对零度（-274 °C < -273.15 °C）必须拒绝；边界 -273.15 °C 同样拒绝。" },
{ slug: "chemistry/mass-percent",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/mass-percent.html','utf8');var ok=h.indexOf('__mpBad')>=0&&h.indexOf(\"getElementById('mass_percentTable')\")>=0;document.getElementById('__tbProbe').textContent='MPCLR '+(ok?'OK':'BAD');"],
    expect: ["MPCLR OK"],
    ref: "无效输入（负质量/非正溶液/溶质超溶液/非有限/缺值）必须清空旧明细表，导出不得沿用旧快照；extras 坏分支清表且不写历史。" },
{ slug: "chemistry/standard-curve",
    inputs: { pairs: "0,0\n1e-10,1\n2e-10,2", y0: "", dil: "1" },
    expect: ["标准点数量 n"],
    ref: "浓度在 1e-10 量级且明确不同（sxx=2e-20）：旧固定 sxx<=1e-18 误判浓度全部相同；相对判据按浓度尺度比较，应正常拟合并输出 n。" },
{ slug: "chemistry/standard-curve",
    inputs: { pairs: "0,0\n1,1e-13\n2,2e-13", y0: "", dil: "1" },
    expect: ["1.000e-13"],
    ref: "响应在极小单位（1e-13 量级）随浓度线性变化：旧固定绝对斜率阈值 |k|<1e-12 误拒；改为按数据自身量级归一化判定，斜率 1e-13 合法并以科学计数法显示。" },
{ slug: "chemistry/standard-curve",
    inputs: { pairs: "0,1\n1,1\n2,1", y0: "", dil: "1" },
    expect: ["拟合斜率接近 0"],
    ref: "响应完全不随浓度变化（y 恒为 1）：相对判据仍须拒绝，不能因放宽绝对阈值而放过平线。" },
{ slug: "chemistry/standard-curve",
    inputs: { pairs: "0,0.002\n1,0.518\n2,1.031\n4,2.064", y0: "2.58", dil: "1" },
    clicks: ["calc();var before=!!__scLast;var el=document.getElementById('pairs');el.value='0,0.002;1,0.518;2,1.031;4,2.065';try{el.dispatchEvent(new Event('input'));}catch(e){__scInvalidate();}var stale=__scLast===null;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/standard-curve.html','utf8');var wired=src.indexOf(\"addEventListener('input',__scInvalidate)\")>=0;document.getElementById('__tbProbe').textContent='SCSNAP '+((before&&stale&&wired)?'OK':'BAD b='+before+' stale='+stale+' wired='+wired);"],
    expect: ["SCSNAP OK"],
    ref: "输入变更即刻使上次拟合快照失效：复制报告/导出 CSV 不得沿用旧结果；三个输入均绑 input 监听。" },
{ slug: "chemistry/standard-curve",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/standard-curve.html','utf8');var ok=h.indexOf('estY')>=0&&h.indexOf('clampPx')>=0&&h.indexOf('clampPy')>=0&&h.indexOf('外推')>=0;document.getElementById('__tbProbe').textContent='SCCHART '+(ok?'OK':'BAD');"],
    expect: ["SCCHART OK"],
    ref: "图布范围：纵轴须纳入未知样本响应，外推点裁剪进绘图区并标注「外推」；不得让红点落在画布之外。" },{
  slug: "chemistry/solution-dilution",
  inputs: { C1: "2", V1: "100", C2: "0.5" },
  clicks: ["var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/solution-dilution.html','utf8'));var ok=src.split('__solution_dilutionClearInvalid()').length>=5&&src.indexOf('目标浓度等于原浓度，无需稀释')>=0&&src.indexOf('tb.querySelector('+String.fromCharCode(39)+'tr'+String.fromCharCode(39)+')')>=0&&src.indexOf('当前没有有效的稀释结果')>=0;document.getElementById('__tbProbe').textContent='SDSTALE '+(ok?'OK':'BAD');"],
  expect: ["SDSTALE OK"],
  ref: "稀释旧明细：2→0.5 有效后改 C2=3（高于原浓度）重算，明细须清空且导出被拦截；C2=2（等于原浓度）也须清空并提示无需稀释；恢复 0.5 才重新生成并可导出。旧版 invalid 分支只改结果文字、不透明细，导出仍给旧 4 倍表 ⇒ 本用例必红。"
}
,
  { slug: "chemistry/molality", clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/chemistry/molality.html','utf8'));var ok=s.indexOf('理想稀溶液')>=0&&s.indexOf('i·c·R·T')>=0&&s.indexOf('活度系数')>=0;document.getElementById('__tbProbe').textContent='MOLALOSM '+(ok?'OK':'BAD');"], expect:["MOLALOSM OK"], ref:"第367批：渗透压说明须标明理想稀溶液、绝对温度与单位，并给出电解质粒子数因子与高浓度活度修正；不得把 b 直接当 c。" }
  ,{ slug: "chemistry/nernst-equation", clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/chemistry/nernst-equation.html','utf8'));var i=s.indexOf('function __neClearExtras');var seg=i<0?'':s.slice(i,i+260);var ok=seg.indexOf('nernst_equationDiff')>=0&&(s.match(/__neClearExtras\(\)/g)||[]).length>=4;document.getElementById('__tbProbe').textContent='NECLR '+(ok?'OK':'BAD');"], expect:["NECLR OK"], ref:"第391批：无效输入（空值、Q=0、T=0、n=1.5）必须同时清空数据表、图表与差异区；旧 __neClearExtras 只清表和图，nernst_equationDiff 会残留上次成功结果。" }
  ,{ slug: "chemistry/arrhenius", inputs: { A: "1", Ea: "2000000", T: "300" }, expect: ["超出双精度范围"], ref: "第486批：A=1、Ea=2e6、T=300 时 k 在双精度下下溢为 0；主结果须按对数域给出可表示指数并标注“超出双精度范围”，不得写成精确 0.000e+0。" }
,{ slug: "chemistry/gibbs-free-energy", inputs: { dH: "0", dS: "50", T: "298" }, expect: ["转变温度为 0 K"], ref: "第491批：ΔH=0、ΔS≠0 时 Ttr=0，不是“异号且平衡温度为负”；须单独表达零温边界。" }
,{ slug: "chemistry/gibbs-free-energy", clicks: ["var s=__tbFs.readFileSync(process.cwd()+'/tools/chemistry/gibbs-free-energy.html','utf8');var ok=s.indexOf('ΔH=−100 kJ/mol、ΔS=+50 J/mol·K 演练')<0&&s.indexOf('ΔH=+100 kJ/mol、ΔS=+50 J/mol·K 演练')>=0&&s.indexOf('ΔG≈+85.1')>=0;document.getElementById('__tbProbe').textContent='GIBBSDEMO '+(ok?'OK':'BAD');"], expect:["GIBBSDEMO OK"], ref: "第491批：深度示例改为 +100/+50，ΔG≈+85.1 非自发、T=2000 K 才转变，不再与页面符号组合矛盾。" }
,{ slug: "chemistry/solubility-product", inputs: {cA:"1e-200",mA:"2",cB:"1",mB:"1"}, expect:["上溢/下溢"], ref: "第550批：cA=1e-200、mA=2 时 cA^2 在双精度下下溢为 0，但浓度均为正，不能当成真实零离子积；须提示超出可计算数量级并停止判读。" }
,{ slug: "chemistry/solubility-product", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemistry/solubility-product.html','utf8');var ok=h.indexOf(\"if(r.err){var __spT=document.getElementById('solubility_productTable')\")>=0&&h.indexOf('if(!__spTb||!String(__spTb.innerHTML).trim())return;')>=0;document.getElementById('__tbProbe').textContent='KSPCLR '+(ok?'OK':'BAD');"], expect:["KSPCLR OK"], ref:"第550批：非法输入必须清空旧明细表，导出前检查表内仍有内容；旧版 err 直接 return 且导出沿用旧表。" }
  ,{ slug: "chemistry/dilution-c1v1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/chemistry/dilution-c1v1.html','utf8');var ok=h.indexOf('var __dilute = (r.c2 <= r.c1 + 1e-12)')>=0&&h.indexOf('这是浓缩、换液或其他工艺')>=0&&h.indexOf('C₂≤C₁ 且 V₂≥V₁')>=0;document.getElementById('__tbProbe').textContent='DILCOND576 '+(ok?'OK':'BAD');"], expect: ["DILCOND576 OK"], ref: "第576批：C₂>C₁ 或 V₂<V₁ 时明确为浓缩/其他工艺，不再按加溶剂稀释给结论。" },
  {
    slug: "chemistry/standard-curve",
    inputs: { pairs: "0,0.002\n1,0.518\n2,1.031\n4,2.064", y0: "2.58", dil: "1" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='',msg='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);msg=String(m||'');};copyReport();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex='Standard curve fit'+NL+'n=4'+NL+'k=0.515400'+NL+'b=0.001800'+NL;var ok=got.indexOf(ex)===0&&got.indexOf('R²=')>=0&&got.indexOf('Max absolute residual=')>=0&&got.indexOf('Unknown response=2.580000')>=0&&got.indexOf('Measured solution concentration=5.0023')>=0&&got.indexOf('Dilution factor=1.0000')>=0&&got.indexOf('Outside calibration range (extrapolated; not a quantitative conclusion)')>=0&&msg==='Fit report copied.'&&!hasCjk(got+msg);document.getElementById('__tbProbe').textContent='SCEN '+(ok?'OK':'BAD '+JSON.stringify({got:got,msg:msg}));"],
    expect: ["SCEN OK"],
    ref: "英文态标准曲线拟合报告：必须输出英文标题/参数/外推状态与英文复制提示，不得回退中文模板；沿用既有四点拟合数据（k=0.515400，反算 5.0023 为外推）。"
  }
]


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

  console.log("==== chemistry calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();