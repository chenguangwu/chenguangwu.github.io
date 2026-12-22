#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "thermodynamics/adiabatic-tv",
  "inputs": {
    "T1": "450",
    "V1": "1",
    "V2": "2",
    "gamma": "1.4"
  },
  "expect": [
    "341.04"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/biot-number",
  "inputs": {
    "h": "75",
    "L": "0.05",
    "k": "400"
  },
  "expect": [
    "0.0094 毕渥数"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/boyles-law",
  "inputs": {
    "P1": "150",
    "V1": "2",
    "P2": "50"
  },
  "expect": [
    "6.0000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/charles-law",
  "inputs": {
    "V1": "4",
    "T1": "273.15",
    "T2": "373.15"
  },
  "expect": [
    "5.4644"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/compressor-isentropic-work",
  "inputs": {
    "T1": "450",
    "PR": "8",
    "g": "1.4",
    "Rgas": "287"
  },
  "expect": [
    "366794.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/convective-heat-rate",
  "inputs": {
    "h": "15",
    "A": "2",
    "dT": "20"
  },
  "expect": [
    "600.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/cp-cv-ratio",
  "inputs": {
    "cp": "1508",
    "Rgas": "287"
  },
  "expect": [
    "1221.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/diesel-efficiency",
  "inputs": {
    "r": "27",
    "rho": "2",
    "g": "1.4"
  },
  "expect": [
    "68.67"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/entropy-change",
  "inputs": {
    "Q": "6279",
    "T": "373.15"
  },
  "expect": [
    "16.827"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/entropy-generation",
  "inputs": {
    "dsSys": "15",
    "dsSurr": "-9"
  },
  "expect": [
    "6.000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/first-law",
  "inputs": {
    "Q": "1500",
    "W": "400"
  },
  "expect": [
    "1100.0 内能变化"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/fourier-number",
  "inputs": {
    "alpha": "1e-5",
    "t": "150",
    "L": "0.01"
  },
  "expect": [
    "15.000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/gay-lussac-law",
  "inputs": {
    "P1": "150",
    "T1": "300",
    "T2": "400"
  },
  "expect": [
    "200.000 末压强"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/grashof-number",
  "inputs": {
    "g": "14.81",
    "beta": "0.003",
    "dT": "10",
    "L": "0.1",
    "nu": "1.5e-5"
  },
  "expect": [
    "1.975e+6"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/heat-conduction",
  "inputs": {
    "k": "600",
    "A": "0.01",
    "dT": "100",
    "L": "0.1"
  },
  "expect": [
    "600000.0 热流密度"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/humid-air-enthalpy",
  "inputs": {
    "t": "38",
    "w": "0.01"
  },
  "expect": [
    "63.945"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/ideal-gas-pressure",
  "inputs": {
    "n": "4",
    "T": "273.15",
    "V": "22.414"
  },
  "expect": [
    "405276.9"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/isothermal-work",
  "inputs": {
    "n": "4",
    "T": "300",
    "V1": "1",
    "V2": "2"
  },
  "expect": [
    "6915.4"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/latent-heat",
  "inputs": {
    "m": "4",
    "L": "334000"
  },
  "expect": [
    "1336000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/linear-expansion",
  "inputs": {
    "alpha": "1.2e-5",
    "L0": "1500",
    "dT": "50"
  },
  "expect": [
    "1500.900"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/lmtd-heat-exchanger",
  "inputs": {
    "dt1": "90",
    "dt2": "30"
  },
  "expect": [
    "54.61"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/newton-cooling",
  "inputs": {
    "T0": "150",
    "Tinf": "20",
    "k": "0.05",
    "t": "30"
  },
  "expect": [
    "49.01"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/otto-efficiency",
  "inputs": {
    "r": "15",
    "g": "1.4"
  },
  "expect": [
    "66.15"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/polytropic-work",
  "inputs": {
    "p1": "150",
    "v1": "1",
    "p2": "60.919",
    "v2": "2",
    "n": "1.3"
  },
  "expect": [
    "93.87"
  ],
  "ref": "auto-restore：P₂=150×(1/2)^1.3≈60.919 kPa 满足 P₁V₁ⁿ=P₂V₂ⁿ；W=(60.919×2−150)/(1−1.3)=93.87 kJ"
},
{
  "slug": "thermodynamics/specific-heat-q",
  "inputs": {
    "m": "4",
    "c": "4186",
    "T1": "20",
    "T2": "30"
  },
  "expect": [
    "167440.0 热量"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/stefan-boltzmann",
  "inputs": {
    "eps": "0.9",
    "A": "1",
    "T": "300"
  },
  "expect": [
    "413.37 辐射功率 P (W)"
  ],
  "ref": "σ 统一为 CODATA 5.670374419e-8：P=4×5.670374419e-8×1×300⁴=1837.20"
},
{
  "slug": "thermodynamics/thermal-resistance-series",
  "inputs": {
    "L1": "3.1",
    "k1": "0.04",
    "L2": "0.2",
    "k2": "1.0",
    "A": "1"
  },
  "expect": [
    "77.7000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "thermodynamics/boyles-law",
  "inputs": {
    "P1": "0",
    "V1": "0",
    "P2": "0"
  },
  "expect": [
    "⚠ 绝对压强 P₁ 必须大于 0 kPa"
  ],
  "ref": "输入校验前置（v9 治本）：三输入全 0 → P2 作分母 → 页面直接提示『末压强 (kPa) 不能为 0』，不再往下算出 NaN 再由 v8 守卫遮成无信息量告警；注入失败回退默认(P1=150,V1=2,P2=50)→V2=6 有限不命中，可判别"
},
  { slug: "thermodynamics/humid-air-enthalpy",
    inputs: { t: "25", w: "" },
    expect: ["请填写干球温度与含湿量后再计算。"],
    ref: "含湿量留空：旧代码按 0 输出干空气焓，伪装成湿空气结果；新增守卫后须提示。" },

{
  "slug": "thermodynamics/polytropic-work",
  "inputs": {"p1": "0", "v1": "1", "p2": "50", "v2": "2", "n": "1.3"},
  "expect": ["⚠ 压力与体积都必须大于 0。"],
  "ref": "初压为 0 时 W 只是 0，但等温分支会出现 Math.log(v2/v1) 以外的负压输入发散；新守卫要求压力体积均 >0。默认 100/1/40.52/2/1.3→63.18 kJ 不含该提示。"
},

  { slug: "thermodynamics/diesel-efficiency", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/diesel-efficiency.html','utf8');var ok=h.indexOf(\"r:'18', rho:'2', g:'1.4'\")>=0&&h.indexOf(\"rho:'1', g:'0.7'\")<0;document.getElementById('__tbProbe').textContent='DIESELPRE '+(ok?'OK':'BAD');"], expect: ["DIESELPRE OK"], ref: "复核失败：示例预设 ρ=1、γ=0.7 不符合自身校验；改为 r=18、ρ=2、γ=1.4 的有效示例。" },

  // —— 第十九波桶4：0.5× 预设保留有效 γ；附表行名英文分支 ——
  { slug: "thermodynamics/adiabatic-tv", inputs: { T1: "150", V1: "0.5", V2: "1", gamma: "1.4" }, expect: ["113.68"], ref: "根4卡21：小体积膨胀预设不再把 γ 缩到 0.7（非法）；γ=1.4，T₂=150×(0.5/1)^0.4=113.68 K，可正常出结果。" },
  { slug: "thermodynamics/otto-efficiency", inputs: { r: "5", g: "1.4" }, expect: ["47.47"], ref: "根4卡21：低压缩比预设保留 γ=1.4；η=1−5^(−0.4)=47.47%，不再因 γ=0.7 进错误分支。" },
  { slug: "thermodynamics/first-law", inputs: { Q: "1000", W: "400" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__first_lawExtras();var zh=/内能变化|占吸热比|做功占吸热|未定义/.test(JSON.stringify(__rows));document.getElementById('__tbProbe').textContent='FLEN '+((__rows[0][0]||'').indexOf('Internal energy')>=0&&!zh?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["FLEN OK"], ref: "根4卡22：英文态附表行名走英文（Internal energy / ΔU/Q share / W/Q work share / ΔU/W ratio），不残留中文行名。" },
  { slug: "thermodynamics/specific-heat-q", inputs: { m: "1", c: "4186", T1: "20", T2: "30" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__specific_heat_qExtras();var zh=/热量/.test(JSON.stringify(__rows));document.getElementById('__tbProbe').textContent='SQEN '+((__rows[0][0]||'').indexOf('Heat Q')>=0&&!zh?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["SQEN OK"], ref: "根4卡22：英文态附表 Heat Q (J)/Heat (kJ) 行名走英文。" },
  { slug: "thermodynamics/entropy-change", inputs: { Q: "4186", T: "373.15" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__entropy_changeExtras();var zh=/熵变|热量复算|未定义/.test(JSON.stringify(__rows));document.getElementById('__tbProbe').textContent='ECEN '+((__rows[0][0]||'').indexOf('Entropy change')>=0&&!zh?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["ECEN OK"], ref: "根4卡23：英文态附表 Entropy change / 1/T / Back-calculated Q / 1/dS 行名与未定义提示走英文。" },
  { slug: "thermodynamics/entropy-generation", inputs: { dsSys: "10", dsSurr: "-9" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__entropy_generationExtras();var zh=/熵产|判定|系统熵变|环境熵变|满足第二定律|违反第二定律/.test(JSON.stringify(__rows));document.getElementById('__tbProbe').textContent='EGEN '+((__rows[0][0]||'').indexOf('Entropy generation')>=0&&String(__rows[1][1]).indexOf('Satisfies')>=0&&!zh?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["EGEN OK"], ref: "根4卡23：英文态附表 Entropy generation/Verdict/System/Surroundings 行名与第二定律判定走英文。" }

];
async function main() {
  const only = process.argv.slice(2);
  let pass = 0; const extraCases = [{ slug:"thermodynamics/polytropic-work", inputs:{p1:"100",v1:"1",p2:"50",v2:"2",n:"1.3"}, expect:["端点不满足同一多方过程关系"], ref:"100×1^1.3=100，50×2^1.3≈123.0，端点不在同一多方线上；旧实现照算 66.67 kJ，新实现拒绝并提示推得 P₂≈40.517 kPa。" },
{ slug:"thermodynamics/polytropic-work", inputs:{p1:"100",v1:"1",p2:"40.517",v2:"2",n:"1"}, expect:["端点不满足同一多方过程关系"], ref:"n=1 等温分支要求 P₂=P₁V₁/V₂=50；输入 40.517 不满足，应拒绝。合法 n≈1 端点（P₂=50）输出 W=p₁V₁ln2≈69.31 kJ。" },
{ slug:"thermodynamics/entropy-change", inputs:{Q:"0",T:"300"}, expect:["未定义（ΔS=0）"], ref:"Q=0 时 ΔS=0，旧辅助卡 1/dS 用 ΔS||1 显示 1 K/J、ΔS/Q 为 NaN；新实现 1/T=1/300、1/ΔS 显示未定义。" },
{ slug:"thermodynamics/entropy-change", inputs:{Q:"-600",T:"300"}, expect:["-2.000"], ref:"负热量是合法输入，ΔS=-2 J/K；旧实现可算，新增仅限制 T>0，不应误拦负 Q。" },
{ slug:"thermodynamics/adiabatic-tv", inputs:{T1:"300",V1:"1",V2:"0",gamma:"1.4"}, expect:["必须是有限正数"], ref:"末体积 0 旧实现除零得 Infinity；新实现要求 T₁/V₁/V₂>0 且 γ>1。" },
{ slug:"thermodynamics/adiabatic-tv", inputs:{T1:"300",V1:"1",V2:"2",gamma:"1"}, expect:["比热比 γ 必须大于 1"], ref:"γ=1 时指数为 0、T₂=T₁ 且公式退化；新实现拒绝。默认 1.4 不出现。" },
{ slug:"thermodynamics/compressor-isentropic-work", inputs:{T1:"300",PR:"0.5",g:"1.4",Rgas:"287"}, expect:["压比 P₂/P₁ 至少为 1"], ref:"压比 0.5 表示膨胀而非压缩，旧实现算出负功；新实现拒绝。" },
{ slug:"thermodynamics/compressor-isentropic-work", inputs:{T1:"-300",PR:"8",g:"1.4",Rgas:"287"}, expect:["进气温度 T₁ 与气体常数 R 必须 > 0"], ref:"负绝对温度无物理意义；新实现拒绝。" },
{ slug:"thermodynamics/entropy-generation", inputs:{dsSys:"10", dsSurr:""}, clicks:["calcTool();var s=__egSweep();document.getElementById('__tbProbe').textContent='EGNULL '+(s===null?'OK':'BAD');"], expect:["EGNULL OK"], ref:"环境熵变留空：旧 sweep 经 num() 转 0 仍返回情景数据，新实现原始 NaN 校验返回 null 并清空情景。" },
{ slug:"thermodynamics/newton-cooling", inputs:{t:"-5"}, clicks:["calcTool();var s=__ncSweep();document.getElementById('__tbProbe').textContent='NCNULL '+(s===null?'OK':'BAD');"], expect:["NCNULL OK"], ref:"负时间：旧 sweep 用 num() 空值转 0、范围校验缺失；新实现原始校验返回 null。" },
{ slug:"thermodynamics/biot-number", inputs:{h:"-50"}, clicks:["calcTool();var s=__bnSweep();document.getElementById('__tbProbe').textContent='BNNULL '+(s===null?'OK':'BAD');"], expect:["BNNULL OK"], ref:"负 h：旧 sweep 未校验 h 非负；新实现返回 null。" },
{ slug:"thermodynamics/heat-conduction", inputs:{k:"-1"}, clicks:["calcTool();var s=__hcSweep();document.getElementById('__tbProbe').textContent='HCNULL '+(s===null?'OK':'BAD');"], expect:["HCNULL OK"], ref:"负 k：旧 sweep 空值转 0 仍出情景；新实现返回 null。" },
{ slug:"thermodynamics/grashof-number", inputs:{L:"-0.1"}, expect:["特征长度 L 必须大于 0"], ref:"负特征长度旧实现仅算 Gr 负值；新主区与 sweep 一致要求 L>0。" },
{ slug:"thermodynamics/grashof-number", inputs:{nu:"-1.5e-5"}, expect:["运动黏度 ν 必须大于 0"], ref:"负黏度平方后仍为正，旧实现照算；新实现拒绝 ν≤0。" },
{ slug:"thermodynamics/specific-heat-q", inputs:{m:"-2"}, expect:["质量 m 必须大于 0"], ref:"负质量应拒绝；m=0 单独定义。" },
{ slug:"thermodynamics/specific-heat-q", inputs:{c:"-1000"}, expect:["比热容 c 必须大于 0"], ref:"负比热容应拒绝。" },
{ slug:"thermodynamics/linear-expansion", inputs:{L0:"-1"}, expect:["原长 L₀ 必须大于 0"], ref:"负原长应拒绝；负温差与负线膨胀系数仍保留为合法。" },
{ slug:"thermodynamics/adiabatic-tv", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/adiabatic-tv.html','utf8');var ok=h.indexOf(\"gamma:'2.8'\")<0&&h.indexOf(\"gamma:'1.4'\")>=0;document.getElementById('__tbProbe').textContent='ADTVPRE '+(ok?'OK':'BAD');"], expect:["ADTVPRE OK"], ref:"2× 预设不再把 γ 缩放到 2.8；改为保持 γ=1.4 的高温膨胀案例。" },
{ slug:"thermodynamics/ideal-gas-pressure", inputs:{n:"0"}, clicks:["calcTool();var s=__ipSweep();document.getElementById('__tbProbe').textContent='IPNULL '+(s===null?'OK':'BAD');"], expect:["IPNULL OK"], ref:"n=0：旧 sweep 经 num() 转 0 仍生成情景；新 sweep 原始校验返回 null。" },
{ slug:"thermodynamics/charles-law", inputs:{T1:"-100"}, clicks:["calcTool();var s=__clSweep();document.getElementById('__tbProbe').textContent='CLNULL '+(s===null?'OK':'BAD');"], expect:["CLNULL OK"], ref:"负开尔文温度：旧 sweep 空值转 0 未同步；新实现返回 null。" },
{ slug:"thermodynamics/gay-lussac-law", inputs:{T1:"-100"}, clicks:["calcTool();var s=__glSweep();document.getElementById('__tbProbe').textContent='GLNULL '+(s===null?'OK':'BAD');"], expect:["GLNULL OK"], ref:"负开尔文温度：新 sweep 返回 null。" },
{ slug:"thermodynamics/isothermal-work", inputs:{V1:"-1"}, clicks:["calcTool();var s=__iwSweep();document.getElementById('__tbProbe').textContent='IWNULL '+(s===null?'OK':'BAD');"], expect:["IWNULL OK"], ref:"负体积：旧 sweep 未做原始非空与范围校验；新实现返回 null。" },
{ slug:"thermodynamics/cp-cv-ratio", inputs:{cp:"200", Rgas:"287"}, clicks:["calcTool();var s=__ccSweep();document.getElementById('__tbProbe').textContent='CCNULL '+(s===null?'OK':'BAD');"], expect:["CCNULL OK"], ref:"cp≤R：旧错误分支未清 ccTable、旧表残留；新 sweep 返回 null 并清空情景表。" },
{ slug:"thermodynamics/humid-air-enthalpy", inputs:{t:"100"}, clicks:["calcTool();var s=__heSweep();document.getElementById('__tbProbe').textContent='HENULL '+(s===null?'OK':'BAD');"], expect:["HENULL OK"], ref:"超出 −20～60 ℃：旧辅助表与 sweep 未沿用主输入范围；新 sweep 返回 null。" },
{ slug:"thermodynamics/humid-air-enthalpy", inputs:{w:"0.7"}, expect:["含湿量超出常用范围"], ref:"w>0.6 应拒绝；旧 sweep 不范围过滤。" },
{ slug:"thermodynamics/latent-heat", inputs:{m:"-1"}, clicks:["calcTool();var s=__ltSweep();document.getElementById('__tbProbe').textContent='LTNULL '+(s===null?'OK':'BAD');"], expect:["LTNULL OK"], ref:"负质量：新 sweep 返回 null。" },
{ slug:"thermodynamics/thermal-resistance-series", inputs:{L1:"0", L2:"0"}, expect:["两层厚度均为 0"], ref:"两层厚度均 0 时 R=0，旧实现 1/R 输出 Infinity；新实现给出理想短路极限提示且不出 Infinity。" },
{ slug:"thermodynamics/entropy-change", inputs:{Q:"1e-16", T:"273"}, clicks:["calcTool();var b=document.getElementById('result').textContent;document.getElementById('__tbProbe').textContent='ENTROPYTINY '+(b.indexOf('未定义')<0?'OK':'BAD');"], expect:["ENTROPYTINY OK"], ref:"极小非零 ΔS（≈3.66e-19）旧阈值 1e-15 误判为零、1/dS 标未定义；新实现仅 dS===0 才标未定义。" },
{ slug:"thermodynamics/compressor-isentropic-work", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/compressor-isentropic-work.html','utf8');var ok=h.indexOf(\"g:'0.7'\")<0;document.getElementById('__tbProbe').textContent='COMPPRE '+ (ok?'OK':'BAD');"], expect:["COMPPRE OK"], ref:"0.5× 预设旧含 γ=0.7（违反 γ>1）；新预设保持 γ=1.4。" },
{ slug:"thermodynamics/otto-efficiency", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/otto-efficiency.html','utf8');var ok=h.indexOf(\"g:'2.8'\")<0&&h.indexOf(\"g:'1.4'\")>=0;document.getElementById('__tbProbe').textContent='OTTOPRE '+(ok?'OK':'BAD');"], expect:["OTTOPRE OK"], ref:"高压缩比预设不再把 γ 缩放到 2.8；改为 r=14、γ=1.4 的有效案例。" },
{ slug:"thermodynamics/stefan-boltzmann", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/stefan-boltzmann.html','utf8');var ok=h.indexOf(\"eps:'2'\")<0;document.getElementById('__tbProbe').textContent='STEFANPRE '+(ok?'OK':'BAD');"], expect:["STEFANPRE OK"], ref:"2× 预设旧含 ε=2（违反 0≤ε≤1）；新预设 ε=1。" },
{ slug:"thermodynamics/fourier-number", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/fourier-number.html','utf8');document.getElementById('__tbProbe').textContent='FOURIERCAP '+(h.indexOf('__foMax=60')>=0?'OK':'BAD');"], expect:["FOURIERCAP OK"], ref:"旧图表循环按 t 多档乘放、极大时间无迭代上限；新实现限制 60 点并跳过非有限值。" },
{ slug:"thermodynamics/diesel-efficiency", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/diesel-efficiency.html','utf8');var ok=h.indexOf('65.6')<0&&h.indexOf('66.0')>=0;document.getElementById('__tbProbe').textContent='DIESELEX '+(ok?'OK':'BAD');"], expect:["DIESELEX OK"], ref:"旧深度解析 r=22 算例写 65.6%，实跑 66.0%；r=18 实跑 63.2%。" },
{ slug:"thermodynamics/ideal-gas-pressure", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/ideal-gas-pressure.html','utf8');var ok=h.indexOf('用 m³（非 L）')<0;document.getElementById('__tbProbe').textContent='IDEALUNIT '+(ok?'OK':'BAD');"], expect:["IDEALUNIT OK"], ref:"旧 FAQ 要求用 m³，与表单 L 输入和 R=8.314 kPa·L 口径冲突；新文案统一 L 口径并说明 SI 换算。" },
{ slug:"thermodynamics/thermal-resistance-series", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/thermal-resistance-series.html','utf8');var ok=h.indexOf('4.7 K/W')<0;document.getElementById('__tbProbe').textContent='TRRES '+(ok?'OK':'BAD');"], expect:["TRRES OK"], ref:"旧加厚保温算例写 R_tot=4.7，实跑 5.2 K/W。" },
{ slug:"thermodynamics/first-law", inputs:{Q:"1000", W:"0"}, expect:["未定义（W=0）"], ref:"W=0 时 ΔU/W 分母为 0；旧说明声称按 1 兜底，实现与文案不符。新实现显示未定义（W=0）。" },
{ slug:"thermodynamics/first-law", inputs:{Q:""}, clicks:["calcTool();var s=__flSweep();document.getElementById('__tbProbe').textContent='FLNULL '+(s===null?'OK':'BAD');"], expect:["FLNULL OK"], ref:"空输入：旧错误分支未清情景、旧 sweep 空值转 0；新 sweep 返回 null 并清空情景。" },
{ slug:"thermodynamics/convective-heat-rate", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/convective-heat-rate.html','utf8');var g=h.indexOf('if(h===0)'),label=h.indexOf('仅参考工况（h=0）');var cmpElse=h.indexOf('g[1]/h');var ok=g>=0&&label>=0&&cmpElse>g;document.getElementById('__tbProbe').textContent='CHRZERO '+(ok?'OK':'BAD g='+g+' label='+label+' else='+cmpElse);"], expect:["CHRZERO OK"], ref:"h=0 时旧参考表对比列除以 h 出无穷倍；新实现先判 h===0 显示仅参考工况（h=0），除法分支在守卫之后。桩内 matrix.table 为空操作，故按源码守卫断言。" },
{ slug:"thermodynamics/calc-197", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/thermodynamics/calc-197.html','utf8');var guard=h.indexOf('if (!__c197_valid) return;'),rec=h.indexOf('TBKit.history.record(rec);');var ok=guard>=0&&rec>guard;document.getElementById('__tbProbe').textContent='C197HIST '+(ok?'OK':'BAD guard='+guard+' rec='+rec);"], expect:["C197HIST OK"], ref:"无效结果旧实现仍写入通用历史；新实现以 __c197_valid 守卫，record 在守卫之后。" },
];
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  extraCases.forEach(function(x){ if(!only.length || only.some((o)=>x.slug.endsWith("/"+o)||x.slug===o)) cases.push(x); });
  const fails = [];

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

  console.log("==== thermodynamics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
