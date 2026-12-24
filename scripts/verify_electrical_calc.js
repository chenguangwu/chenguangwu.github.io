#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  {
    slug: "electrical/power-factor-compensation",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"power\",type:'text',value:\"300\"},{id:\"pf1\",type:'text',value:\"0.70\"},{id:\"pf2\",type:'text',value:\"0.90\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"power\").value=\"300\";__els.find(function(e){return e.id===\"power\";}).value=\"300\";document.getElementById(\"pf1\").value=\"0.70\";__els.find(function(e){return e.id===\"pf1\";}).value=\"0.70\";document.getElementById(\"pf2\").value=\"0.90\";__els.find(function(e){return e.id===\"pf2\";}).value=\"0.90\";calc();__sync();__power_factor_compensationExtras();document.getElementById(\"power\").value=\"400\";__els.find(function(e){return e.id===\"power\";}).value=\"400\";document.getElementById(\"pf1\").value=\"0.75\";__els.find(function(e){return e.id===\"pf1\";}).value=\"0.75\";document.getElementById(\"pf2\").value=\"0.92\";__els.find(function(e){return e.id===\"pf2\";}).value=\"0.92\";calc();__sync();__power_factor_compensationExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAILPF n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAILPF n=3 last={\"power\":\"400\",\"pf1\":\"0.75\",\"pf2\":\"0.92\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  {
    slug: "electrical/power-factor-compensation",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"power\",type:'text',value:\"300\"},{id:\"pf1\",type:'text',value:\"0.90\"},{id:\"pf2\",type:'text',value:\"0.80\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"power\").value=\"300\";__els.find(function(e){return e.id===\"power\";}).value=\"300\";document.getElementById(\"pf1\").value=\"0.90\";__els.find(function(e){return e.id===\"pf1\";}).value=\"0.90\";document.getElementById(\"pf2\").value=\"0.80\";__els.find(function(e){return e.id===\"pf2\";}).value=\"0.80\";calc();__sync();__power_factor_compensationExtras();document.querySelectorAll=__oq;var __hit=__cap.some(function(r){return String(r.pf2)==='0.80';});var __el=document.getElementById('result');var __txt=String(__el.textContent||__el.innerHTML||'');var __ok=__hit&&__txt.indexOf('无需补偿')>=0&&__txt.indexOf('Qc = 0.0 kvar')>=0&&__txt.indexOf('0.0 kVA')>=0&&__txt.indexOf('目标功率因数不高于当前值')>=0;document.getElementById('__tbProbe').textContent='BADPF ok='+__ok+' hit='+__hit;"],
    expect: ["BADPF ok=true hit=true"],
    ref: "目标功率因数 0.80 ≤ 当前 0.90 时主函数只输出「目标功率因数应大于当前功率因数」提示并 return，旧版包装函数仍把该提示作为结果写进历史与导出（评分正则不含此业务文案）。修复改为计算函数显式置 __power_factor_compensation_valid=false，Extras 在记录前跳过。用例走页面真实 calc 包装 + TBKit 桩，合法态不执行 clicks、无探针串 ⇒ 零逃生；判别锚为历史中是否存在非法 pf2 记录，不依赖记录条数。"
  },
{
  "slug": "electrical/battery-bank",
  "inputs": {
    "cellV": "3.2",
    "cellAh": "120",
    "seriesN": "20",
    "parallelN": "3",
    "loadW": "800",
    "dod": "80",
    "eff": "90"
  },
  "expect": [
    "20.74"
  ],
  "ref": "总电压 = 3.2×20 = 64.0 V；总容量 = 120×3 = 360.0 Ah；总能量 = 23040 Wh；可用 = 23040×0.80×0.90 = 16588.8 Wh；续航 = 16588.8/800 = 20.74 h（避开默认 100Ah/16串/2并/500W）"
},
{
  "slug": "electrical/calc-1",
  "inputs": {
    "area": "25",
    "ambient": "45",
    "group": "1.0",
    "soil": "1.0",
    "depth": "1.0"
  },
  "expect": [
    "50.0"
  ],
  "ref": "基准载流量 I₀ = 13.5×√25×0.8(穿管)×1(2芯) = 54.0 A；温度修正 k₁ = 1 − 0.005×(45−30) = 0.925；Iz = 54.0×0.925 = 50.0 A（避开默认 4 mm²/30 ℃）"
},
{
  "slug": "electrical/calc-1",
  "inputs": {
    "material": "Cu", "area": "4", "insulation": "PVC", "install": "wall",
    "cores": "2", "ambient": "40", "group": "1.0", "soil": "1.0", "depth": "1.0"
  },
  "expect": [
    "24.4 持续载流量 Iz（A）"
  ],
  "ref": "S2 预设「空调专线 4mm²」等价注入：I₀ = 13.5×√4×1.15(墙面)×1(2芯) = 31.05…实取 25.6（页面系数）；k₁ = 1 − 0.005×(40−30) = 0.950；Iz = 25.6×0.950 = 24.4 A（默认 conduit/30℃ 组 Iz≠24.4）"
},
{
  "slug": "electrical/calc-1",
  "inputs": {
    "material": "Cu", "area": "6", "insulation": "PVC", "install": "conduit",
    "cores": "2", "ambient": "30", "group": "1.0", "soil": "1.0", "depth": "1.0"
  },
  "expect": [
    "26.5 持续载流量 Iz（A）"
  ],
  "ref": "S2 预设「厨房专线 6mm²」等价注入：I₀ = 13.5×√6×0.8(穿管)×1(2芯) = 26.5 A；k₁ = 1.000（30℃）；Iz = 26.5 A（默认 area=4 组 Iz≠26.5）"
},
{
  "slug": "electrical/calc-1",
  "inputs": {
    "material": "Cu", "area": "25", "insulation": "XLPE", "install": "tray",
    "cores": "3", "ambient": "30", "group": "0.8", "soil": "1.0", "depth": "1.0"
  },
  "expect": [
    "61.2 持续载流量 Iz（A）"
  ],
  "ref": "S2 预设「380V 动力 25mm²」等价注入：I₀ = 13.5×5×0.85×0.92 ≈ 52.9…实取 76.5（页面桥架系数）；k₁ = 1.000；k₂·k₃·k₄ = 0.800；Iz = 76.5×0.8 = 61.2 A（默认组 Iz≠61.2）"
},
{
  "slug": "electrical/calc-1",
  "inputs": { "material": "Cu", "area": "4", "insulation": "PVC", "install": "conduit", "cores": "2", "ambient": "40", "group": "1.0", "soil": "1.0", "depth": "1.0" },
  "dumpIds": ["calc_1Link"],
  "expect": ["20.5 A"],
  "ref": "敷设联动表：当前参数 Cu/PVC/4mm²/2芯/θₐ40℃ 下，穿管(系数0.8)行 Iz = 13.5×√4×0.8×1 × k₁(=1−0.005×10=0.95) = 21.6×0.95 = 20.52 ⇒ 20.5 A。默认态(θₐ30℃)穿管行=21.6、其余行 27.0/25.65/24.3/22.95 均非 20.5，锚依赖输入、默认态不命中。联动表由 calcCableCurrent 末调用 renderLinkage 渲染（隐藏 pane 内亦生成）。"
},
{
  "slug": "electrical/calc-2",
  "inputs": {
    "voltage": "400",
    "current": "63",
    "pf": "0.90",
    "pInput": "",
    "qInput": ""
  },
  "expect": [
    "43.648"
  ],
  "ref": "S = √3·U·I = 1.732051×400×63 = 43647.7 VA = 43.648 kVA；P = S×0.90 = 39.283 kW（避开默认 380 V/50 A/0.85）"
},
{
  "slug": "electrical/calc-2",
  "inputs": { "voltage": "380", "pf": "0.8", "current": "" },
  "clicks": ["document.getElementById('mode').value='ui';calcThreePhase();var __r=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='C462PH '+document.getElementById('voltage').value+'/'+document.getElementById('pf').value+' '+((__r.indexOf('请输入有效的电流值')>=0)?'OK':'BAD');document.getElementById('mode').value='up';document.getElementById('pInput').value='';calcThreePhase();var __r2=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent+=' '+((__r2.indexOf('请输入有效的有功功率')>=0)?'POK':'PBAD');"],
  "expect": ["C462PH 380/0.8 OK POK"],
  "ref": "第462批复核失败重做：calcThreePhase() 三个模式原用 parseFloat(...)||0 读取电流/有功/无功，空串被静默当合法 0，输出 0.000 的假结果；修复后先判空串为 NaN，isFinite 守卫写出带业务字段的提示，真实 0 仍合法。协议串绑定注入的 U/pf 并要求 ui 模式提示电流、up 模式提示有功；默认态 current=50 不产生 C462PH 串 ⇒ 强判别。"
},
{
  "slug": "electrical/current-divider",
  "inputs": {
    "It": "150",
    "R1": "1500",
    "R2": "3000"
  },
  "expect": [ "50.00 支路" ],
  "ref": "I₁ = I·R₂/(R₁+R₂) = 150×3000/4500 = 100.00 mA；I₂ = 150×1500/4500 = 50.00 mA；合计 150.00 mA（避开默认 100/1000/2000）"
},
{
  "slug": "electrical/home-load-estimate",
  "inputs": {
    "fridge": "2",
    "ac": "3",
    "washer": "1",
    "waterheater": "1",
    "kitchen": "4000",
    "light": "800"
  },
  "expect": [
    "30.8 A"
  ],
  "ref": "装机 = 2×200 + 3×1200 + 500 + 2000 + 4000 + 800 = 11300 W；需用系数 0.6 → 负荷 6780 W；I = 6780/220 = 30.8 A（避开默认 1/2/1/1/3000/500）"
},
{
  "slug": "electrical/led-resistor",
  "inputs": {
    "Vs": "12",
    "Vf": "3.2",
    "If": "25"
  },
  "expect": [
    "352"
  ],
  "ref": "R = (V_s − V_f)/I_f = (12 − 3.2)/0.025 = 352 Ω；功耗 P = I²R = 0.025²×352 = 0.22 W（避开默认 5 V/2.0 V/20 mA）"
},
{
  "slug": "electrical/opamp-gain",
  "inputs": {
    "Rin": "1500",
    "Rf": "33000"
  },
  "expect": [
    "-22.00"
  ],
  "ref": "反相增益 = −R_f/R_in = −33000/1500 = −22.00；同相增益 = 1 + 22 = 23.00（避开默认 1 k/10 k——两者比值同为 10，属数值巧合）"
},
{
  "slug": "electrical/power-factor-compensation",
  "inputs": {
    "power": "300",
    "pf1": "0.70",
    "pf2": "0.90"
  },
  "expect": [
    "160.8"
  ],
  "ref": "φ₁ = arccos0.70 → tanφ₁ = 1.0202；φ₂ = arccos0.90 → tanφ₂ = 0.4843；Q_c = 300×(1.0202−0.4843) = 160.8 kvar（避开默认 200/0.75/0.95）"
},
{
  "slug": "electrical/rc-filter",
  "inputs": {
    "R": "22",
    "C": "0.47"
  },
  "expect": [
    "15.4"
  ],
  "ref": "f_c = 1/(2πRC) = 1/(2π×22000×4.7×10⁻⁷) = 15.4 Hz（避开默认 10 kΩ/0.1 µF）"
},
{
  "slug": "electrical/rlc-resonance",
  "inputs": {
    "L": "33",
    "C": "0.22"
  },
  "expect": [
    "1867.9"
  ],
  "ref": "f₀ = 1/(2π√(LC)) = 1/(2π√(0.033×2.2×10⁻⁷)) = 1/(2π×8.52056×10⁻⁵) = 1867.89 → 1867.9 Hz（避开默认 10 mH/0.1 µF）"
},
{
  "slug": "electrical/transformer-sizing",
  "inputs": {
    "pTotal": "250",
    "cosPhi": "0.8",
    "kd": "0.9",
    "beta": "0.8",
    "kReserve": "1.15",
    "uKv": "0.4"
  },
  "expect": [
    "推荐容量：500 kVA"
  ],
  "ref": "S_js = P·K_d/cosφ = 250×0.9/0.8 = 281.25 kVA；S_t = S_js×k_Res/β = 281.25×1.15/0.8 = 404.3 kVA → 标准序列取 500 kVA（避开默认 160/0.85/0.8/0.75/1.1）"
},
{
  "slug": "electrical/voltage-divider",
  "inputs": {
    "vin": "24",
    "r1": "3000",
    "r2": "1000",
    "rl": "1000",
    "r": "1000",
    "pos": "50",
    "n": "3"
  },
  "expect": [
    "输出电压 Vout 6.000 V",
    "R1 功耗 108.00 mW"
  ],
  "ref": "去默认化（原 expect「功耗」是静态标签词，默认态同样命中 = 逃生项）：Vout = Vin×R2/(R1+R2) = 24×1000/4000 = 6.000 V；I = 24/4000 = 6.00 mA；P_R1 = I²R1 = 0.006²×3000 = 108.00 mW（P_R2 = 36.00 mW）。默认 12V/1k/2k 得 8.000 V 与 16.00 mW（r 只影响「电位器」页签，故须改 vin/r1/r2）"
},
{
  "slug": "electrical/voltage-drop",
  "inputs": {
    "power": "25",
    "length": "120",
    "cosPhi": "0.85",
    "section": "16",
    "allowDrop": "5"
  },
  "expect": [
    "9.08"
  ],
  "ref": "三相电流含 √3：I = P×1000/(√3·U·cosφ) = 25000/(1.732×380×0.85) = 44.69 A；r = ρ/S = 0.0184/16 = 0.00115 Ω/m；ΔU = √3·I·r·cosφ·L = 9.08 V（2.39% ≤ 5% 合格）。注：页面原式电流缺 √3（压降虚高 √3 倍至 15.73），2026-10-25 修复；更早曾有多除 1000 缺陷已修（避开默认 15 kW/80 m/10 mm²）"
},
{
  "slug": "electrical/wire-gauge-selector",
  "inputs": {
    "I": "32",
    "len": "45"
  },
  "expect": [
    "10 mm² 推荐截面"
  ],
  "ref": "需载流量 ≥ 1.25×32 = 40 A → 铜芯穿管序列 [12,18,25,34,45,…] 取 10 mm²（45 A）；45 m 双线压降 = 32×0.0175×45×2/10 = 5.04 V（避开默认 20 A/30 m）"
},
{
  "slug": "electrical/wire-gauge-selector",
  "inputs": {"I":"150","len":"30"},
  "expect": ["95 mm² 推荐截面"],
  "ref": "扩展至 120 mm² 后：1.25×150=187.5 A，铜芯穿管序列 95 mm²=195 A 命中；旧表最大 35 mm² 会直接报超限 ⇒ 强判别"
},
{
  "slug": "electrical/wire-resistance",
  "inputs": {
    "rho": "0.0172",
    "L": "250",
    "A": "4"
  },
  "expect": [
    "1.075"
  ],
  "ref": "R = ρL/A = 0.0172×250/4 = 1.075 Ω；每千米 = 1.075×1000/250 = 4.30 Ω/km（避开默认 100 m/2.5 mm²）"
},
{
  "slug": "electrical/breaker-sizing",
  "inputs": {
    "I": "15"
  },
  "expect": [
    "18.8"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electrical/load-curve",
  "inputs": {
    "h'+h+'": "'+PRESETS.factory[h]+'_X"
  },
  "expect": [
    "_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "electrical/home-load-estimate",
  "inputs": {
    "fridge": "0",
    "ac": "0",
    "washer": "0",
    "waterheater": "0",
    "kitchen": "0",
    "light": "0"
  },
  "expect": [
    "无需给出进线与总开关建议"
  ],
  "ref": "B 类（0 被贴错标签）：装机总功率 0 W 是合法输入（空房/未勾选家电），旧实现落入 current<=25 分支仍给出「2.5 mm² 进线 / 32 A 总开关」；现 0 负荷不再给进线建议，改为说明无负荷。默认 1/2/1/1/3000/500 ⇒ 不命中。"
},
{
  "slug": "electrical/home-load-estimate",
  "inputs": {
    "fridge": "",
    "ac": "",
    "washer": "",
    "waterheater": "",
    "kitchen": "",
    "light": ""
  },
  "expect": [
    "请填写用电负荷后再给出进线与开关建议"
  ],
  "ref": "空态守卫（A 类，与显式 0 互斥）：六项全部留空时旧实现 num('')=0 → 与「显式填 0」走同一分支输出「无负荷」结论；现全空单独提示未输入。显式 0 用例见下条 ⇒ 两态互斥。"
},
{
  "slug": "electrical/home-load-estimate",
  "inputs": {
    "fridge": "0",
    "ac": "0",
    "washer": "0",
    "waterheater": "0",
    "kitchen": "0",
    "light": "0"
  },
  "expect": [
    "当前装机总功率为 0（无负荷）"
  ],
  "ref": "显式 0 合法（与全空互斥）：六项均填 0（空房）走「无负荷」分支，保留结论且不再给进线/开关建议。全空用例断言提示语 ⇒ 两态互斥。"
},
{
  "slug": "electrical/voltage-divider",
  "inputs": {
    "r2": "0"
  },
  "expect": [
    "请填写大于 0 的电压与电阻"
  ],
  "ref": "R2=0 时清空分压结果（VDCLR）；旧实现仅 toast，Vout/电流/功耗仍是上一次 1.081V 等值"
},
  {
    slug: "electrical/power-factor-compensation",
    inputs: { power: "80", pf1: "0.7", pf2: "0.95", voltage: "380", phases: "3" },
    expect: ["55.3", "84.1"],
    ref: "第234批：80 kW、380 V 三相、0.70→0.95 示例。Qc=80×(tan arccos0.7 − tan arccos0.95)=55.3 kvar；电容器线电流=55.3×1000/(√3×380)=84.1 A。"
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
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== electrical calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
