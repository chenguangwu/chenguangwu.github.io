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
