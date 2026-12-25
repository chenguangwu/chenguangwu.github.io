#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
// food-processing 21 例：全部为非默认输入 + 独立复算 expect（Python Decimal/高精度）。
// 复算口径：每例期望值均由页面公式独立推出，且不与页面「深度解析」算例字面量碰撞。
const CASES = [
{
  // 非默认输入：n=2（默认 3）、T=90（默认 95）；Dref/Tref/Z 保持页面 pod 默认
  "slug": "food-processing/blanching-conditions",
  "inputs": { "n": "2", "Dref": "2.5", "Tref": "100", "Z": "25", "T": "90" },
  "expect": ["12.56", "99.000%"],
  "ref": "热烫时间 t = D_T×n = 2.5×10^((100−90)/25)×2 = 6.279716×2 = 12.5594 → 12.56 min（默认 T=95/n=3 得 11.89）；失活率 =(1−10^−2)×100%=99.000%（旧版误按 100−10^−n 显示 99.990%）"
},
{
  // 非默认输入：flour 800（默认 1000）/water 500（620）/otherLiquid 50（0）
  "slug": "food-processing/dough-absorption",
  "inputs": { "flour": "800", "flourMoist": "12", "water": "500", "otherLiquid": "50", "dryAdd": "30", "dryMoist": "3" },
  "expect": ["68.8%"],
  "ref": "吸水率 =(500+50)/800×100% = 68.75% → 68.8%（默认 1000/620 → 62.0%）"
},
{
  // 非默认输入：total 80（默认 50）/emul 60（42）/serum 20（8）
  "slug": "food-processing/emulsion-stability",
  "inputs": { "total": "80", "emul": "60", "serum": "20", "t": "20", "rpm": "4000" },
  "expect": ["75.0%"],
  "ref": "ESI = 60/80×100% = 75.0%（默认 42/50 → 84.0%）"
},
{
  // 非默认输入：vol 200（100）/b0 24（20）/b1 8（6）/eff 90（92）
  "slug": "food-processing/fermentation-brix",
  "inputs": { "vol": "200", "b0": "24", "b1": "8", "theoYield": "0.511", "eff": "90" },
  "expect": ["9.33%"],
  "ref": "糖耗 =(24−8)×10×200 = 32000 g → 酒精 = 32000×0.511×0.9 = 14716.8 g → ABV = 14716.8/0.789/200000×100 = 9.326% → 9.33%（默认 6.58%）"
},
{
  // 非默认输入：dia 80（默认 62）/h 150（120）；本页输入为 renderParams 动态渲染
  "slug": "food-processing/filling-volume",
  "inputs": { "dia": "80", "h": "150" },
  "expect": ["754.0"],
  "ref": "V = π×(80/2/10)²×(150/10) = π×16×15 = 753.98 → 754.0 mL（默认 62/120 → 362.3）"
},
{
  // 非默认输入：A 2（默认 1）/dP 200（100）/t 60（30）
  "slug": "food-processing/filtration-rate",
  "inputs": { "A": "2", "dP": "200", "mu": "1.0", "alpha": "1e11", "c": "20", "Rm": "1e10", "t": "60" },
  "expect": ["1687.09"],
  "ref": "a=1250、b=25；V=(−25+√(25²+4×1250×3600))/(2×1250)=1.687086 m³ → 1687.09 L（默认 A=1/dP=100/t=30 → 419.5）"
},
{
  // 非默认输入：w0 600（默认 500）/w1 540（475）/cycles 3（1）/baseLoss 6（5）/incRate 0.2（0.15）
  "slug": "food-processing/freeze-thaw-loss",
  "inputs": { "w0": "600", "w1": "540", "cycles": "3", "baseLoss": "6", "incRate": "0.2" },
  "expect": ["10.00%"],
  "ref": "实际失水率 =(600−540)/600×100% = 10.00%（默认 25/500 → 5.00%）"
},
{
  // 非默认输入：P0 25（20）/d0 2.0（1.5）/P 60（40）/b 0.5（0.6）/N 2（1）
  "slug": "food-processing/homogenization-pressure",
  "inputs": { "P0": "25", "d0": "2.0", "P": "60", "b": "0.5", "N": "2" },
  "expect": ["1.205"],
  "ref": "d = 2.0×(60/25)^(−0.5)×2^(−0.1) = 1.204540 → 1.205 μm（默认 40/20 → 0.990）"
},
{
  // 非默认输入：w0 150（默认 100）/m0 75（70）/w1 90（55）/m1 30（40）/k 0.5（0.65）
  "slug": "food-processing/oil-absorption-rate",
  "inputs": { "w0": "150", "m0": "75", "w1": "90", "m1": "30", "k": "0.5" },
  "expect": ["28.5%"],
  "ref": "水分蒸发 = 112.5−27 = 85.5 g → 吸油 = 0.5×85.5 = 42.75 g → 吸油率 = 42.75/150×100% = 28.5%（默认 31.2%）"
},
{
  // 非默认输入：vol 20（默认 10）/ph0 8.0（7.0）/ph1 5.0（4.5）/conc 2（1）；agent 保持 citric 默认
  "slug": "food-processing/ph-adjustment",
  "inputs": { "vol": "20", "ph0": "8.0", "ph1": "5.0", "conc": "2" },
  "expect": ["0.039g"],
  "ref": "dH=(10⁻⁵−10⁻⁸)×20=1.998e−4 mol；α=10^(5−3.13)/(1+10^(5−3.13))=0.98669；mol=2.02495e−4 → 质量 = 2.02495e−4×192.12 = 0.038903 → 0.039 g（默认 4.5/pH7 → 0.063 g）"
},
{
  // 非默认输入：d 80（默认 50）/Tf −2（−1.5）/Tinf −40（−35）/h 60（50）/L 250（230）/rho 1050（1000）/k 1.2（1.5）
  "slug": "food-processing/quick-freeze-time",
  "inputs": { "d": "80", "Tf": "-2", "Tinf": "-40", "h": "60", "L": "250", "rho": "1050", "k": "1.2" },
  "expect": ["153.5"],
  "ref": "Plank（平板 P=0.5/R=0.125）：t=(1050×250000/38)×(0.5×0.08/60+0.125×0.0064/1.2)=9210.53 s = 153.51 → 153.5 min（默认 81.0）"
},
{
  // 非默认输入：vol 1000（默认 500）/pvol 700（400）/o2init 1（2）/otr 30（20）/area 500（300）/days 90（180）
  "slug": "food-processing/residual-oxygen",
  "inputs": { "vol": "1000", "pvol": "700", "o2init": "1", "otr": "30", "area": "500", "days": "90" },
  "expect": ["10.00%"],
  "ref": "顶空 = 300 mL；初氧 = 3 mL；渗入 = 30×0.05×90×20/100 = 27 mL；终浓度 = 30/300×100% = 10.00%（默认 22.52 截顶 21.00%）"
},
{
  // 非默认输入：Tt 45（默认 37）/Ts 20（25）/thetaT 45（30）/Q10 3（2）
  "slug": "food-processing/shelf-life-aslt",
  "inputs": { "Tt": "45", "Ts": "20", "thetaT": "45", "Q10": "3" },
  "expect": ["701.5"],
  "ref": "θ_s = 45×3^((45−20)/10) = 45×15.588457 = 701.48 → 701.5 天（默认 30×2^1.2 = 68.9）"
},
{
  // 非默认输入：vol 4（默认 2）/wood 500（300）/smokeRate 6（5）/phenolRatio 10（8）/t 90（120）/vent 4（3）/temp 80（60）
  "slug": "food-processing/smoking-concentration",
  "inputs": { "vol": "4", "wood": "500", "smokeRate": "6", "phenolRatio": "10", "t": "90", "vent": "4", "temp": "80" },
  "expect": ["1458.33"],
  "ref": "产烟 2700 g 触木屑 70% 上限 = 350 g → 酚 35 g；产生速率 0.38889 g/min ÷ 通风 0.26667 m³/min = 1.45833 g/m³ → 1458.33 mg/m³（默认 1400）"
},
{
  // 非默认输入：feed 800（默认 500）/solid 45（40）/moist 3（4）/recovery 95（98）
  "slug": "food-processing/spray-drying",
  "inputs": { "feed": "800", "solid": "45", "moist": "3", "recovery": "95" },
  "expect": ["352.6"],
  "ref": "干物质 = 360 → 理论出粉 = 360/0.97 = 371.134 → 实际 = 371.134×0.95 = 352.577 → 352.6 kg/h（默认 204.2）"
},
{
  "slug": "food-processing/quick-freeze-time",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/quick-freeze-time.html','utf8');var i=h.indexOf('function copyResult(){');var seg=i>=0?h.slice(i,i+360):'';var ok=seg.indexOf('readQftInputs()')>=0;document.getElementById('__tbProbe').textContent='QFTCP0 '+(ok?'OK':'BAD');"],
  "expect": ["QFTCP0 OK"],
  "ref": "第1389—1392批·非法输入复制绕过校验修复：copyResult 复用与 calc 同源的 readQftInputs 校验并拒绝复制，旧版无守卫 ⇒ BAD。"
},
{
  // 杀菌 D 值方向：T=120 > Tref=110 升温，D_T 应小于 Dref，描述须为「升至 / D值降至 / 效率上升」，不得再写降温增至。
  "slug": "food-processing/sterilization-f-value",
  "clicks": ["cur='dconv';renderModes();renderParams();document.getElementById('Dref').value='0.1';document.getElementById('Tref').value='110';document.getElementById('Z').value='10';document.getElementById('T').value='120';calc();"],
  "expect": ["升至", "杀菌效率上升"],
  "ref": "D_T=0.1×10^((110−120)/10)=0.0316 min < Dref 0.1；T>Tref 升温方向，旧版固定写「降至/增至/效率下降」方向错误"
},
{
  "slug": "food-processing/residual-oxygen",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/residual-oxygen.html','utf8');var i=h.indexOf('function copyResult(){');var seg=i>=0?h.slice(i,i+1400):'';var ok=seg.indexOf('roReadInputs()')>=0&&seg.indexOf('模型超出适用范围，未复制')>=0;document.getElementById('__tbProbe').textContent='ROCP0 '+(ok?'OK':'BAD');"],
  "expect": ["ROCP0 OK"],
  "ref": "第1389—1392批·非法输入复制绕过校验修复：copyResult 复用与 calc 同源的 roReadInputs 校验并拒绝复制；超 21% 模型范围同样拒绝，旧版无守卫 ⇒ BAD。"
},
{
  "slug": "food-processing/spray-drying",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/spray-drying.html','utf8');var i=h.indexOf('function copyResult(){');var seg=i>=0?h.slice(i,i+1400):'';var ok=seg.indexOf('固形物与成品含水率之和不能超过 100%，未复制')>=0&&seg.indexOf('成品含水率须在 0–100%，未复制')>=0;document.getElementById('__tbProbe').textContent='SDCP0 '+(ok?'OK':'BAD');"],
  "expect": ["SDCP0 OK"],
  "ref": "第1389—1392批·非法输入复制绕过校验修复：copyResult 复用与 calc 同源的校验并拒绝复制，旧版无守卫 ⇒ BAD。"
},
{
  "slug": "food-processing/homogenization-pressure",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/homogenization-pressure.html','utf8');var i=h.indexOf('function copyResult(){');var seg=i>=0?h.slice(i,i+360):'';var ok=seg.indexOf('readHomInputs()')>=0;document.getElementById('__tbProbe').textContent='HPCP0 '+(ok?'OK':'BAD');"],
  "expect": ["HPCP0 OK"],
  "ref": "第1389—1392批·非法输入复制绕过校验修复：copyResult 复用与 calc 同源的 readHomInputs 校验并拒绝复制，旧版无守卫 ⇒ BAD。"
},
{
  "slug": "food-processing/shelf-life-aslt",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/shelf-life-aslt.html','utf8');var i=h.indexOf('function copyResult(){');var seg=i>=0?h.slice(i,i+520):'';var ok=seg.indexOf('Q10 须不小于 1，未复制')>=0&&seg.indexOf('试验温度保质期与 Q10 值')>=0;document.getElementById('__tbProbe').textContent='SLCP0 '+(ok?'OK':'BAD');"],
  "expect": ["SLCP0 OK"],
  "ref": "第1389—1392批·非法输入复制绕过校验修复：copyResult 复用与 calc 同源的校验并拒绝复制，旧版无守卫 ⇒ BAD。"
},
{
  "slug": "food-processing/shelf-life-aslt",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/shelf-life-aslt.html','utf8');var i=h.indexOf('function calc(){');var seg=i>=0?h.slice(i,i+220):'';var ok=seg.indexOf('resultRefBar')>=0&&seg.indexOf('__rb.innerHTML=')>=0;document.getElementById('__tbProbe').textContent='SLRB0 '+(ok?'OK':'BAD');"],
  "expect": ["SLRB0 OK"],
  "ref": "第1389—1392批·参考标尺残留修复：calc 入口清空 resultRefBar，错误分支不再保留上一组保质期标尺。"
},
{
  // 非默认输入：T 110（默认 121.1）/t 40（15）；本页输入为 renderParams 动态渲染且未绑 oninput，
  // 注入后由框架兜底调用 calc() 命中（via=calc），判别力仍有效（换回默认 T=121.1/t=15 得 F=15）
  "slug": "food-processing/sterilization-f-value",
  "inputs": { "T": "110", "Tref": "121.1", "Z": "10", "t": "40" },
  "expect": ["3.105"],
  "ref": "L = 10^((110−121.1)/10) = 0.077625 → F = 0.077625×40 = 3.1050 → 3.105 min（默认 1×15 = 15.000）"
},
{
  "slug": "food-processing/sterilization-f-value",
  "inputs": { "T": "120", "Tref": "110", "Z": "10", "t": "10" },
  "expect": ["不能与 F₀≥3 基准直接比较"],
  "ref": "新增回归：参考温度 110℃ 不是 121.1℃ 基准，F=10^(10/10)×10=100 min 只能作为 110℃ 等效时间，不得套用 F₀≥3 安全判据"
},
{
  // 非默认输入：kw = 诱惑红（默认空 → 全表 36 条）
  "slug": "food-processing/additive-limit-lookup",
  "inputs": { "kw": "诱惑红" },
  "expect": ["共 1 条结果"],
  "ref": "搜索「诱惑红」→ 命中 1 条（默认空关键词渲染全表 36 条）"
},
  // 注：food-processing/estimate-analysis-1 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  // 页面输入为动态渲染的行内 input（无 id，无法按 id 注入）→ 保持 no_inputs；
  // 断言默认态真实值（勿依赖兜底副作用：delIn/delOut 被无参调用会删行把 88.89% 变成 87.50%）
  "slug": "food-processing/material-balance",
  "clicks": ["ins=[{name:'原料乳',qty:1250},{name:'白砂糖',qty:180}];outs=[{name:'成品酸奶',qty:1180},{name:'清洗损耗',qty:150}];calc()"],
  "expect": [
    "1430.00 总投入",
    "100.00 损耗",
    "93.01%"
  ],
  "ref": "顶层数组 ins/outs 注入（页面无任何 id 控件）：总投入 1250+180 = 1430.00、总产出 1180+150 = 1330.00、损耗 100.00、得率 1330/1430×100 = 93.01%（损耗率 6.99%）。默认态为源码字面量 180/160 ⇒ 88.89%，三串均不命中。"
},
{
  // 非默认输入：yield 1500（默认 1000）→ 页面唯一可注入的 id 输入
  "slug": "food-processing/recipe-cost-calculator",
  "inputs": { "yield": "1500" },
  "expect": ["0.0081"],
  "ref": "总成本 = 6×515.464/1000+8×150/1000+55×120/1000+12×105.263/1000 = ¥12.1559 → 每克 = 12.1559/1500 = 0.008104 → 0.0081（默认 1000 g → 0.0122；勿取兜底 delRow 删行后的 0.0060）"
},
{
  // 非默认输入：aw 0.62（默认 0.85）；awSlider 同步 0.62。
  // 注意不能断言「需防霉」——默认态(0.85)的 advice「部分酵母霉菌可生长，需防霉」也含该串（恒命中逃生项）
  "slug": "food-processing/water-activity",
  "inputs": { "aw": "0.62", "awSlider": "0.62" },
  "expect": ["较稳定"],
  "ref": "aw=0.62 落入 [0.6,0.7) → 稳定性等级「较稳定」（默认 0.85 → 「中度易腐」）"
}
,
{
  "slug": "food-processing/material-balance",
  "inputs": {},
  "clicks": ["ins.splice(0,ins.length);outs.splice(0,outs.length);calc()"],
  "expect": ["请至少添加一条投入与一条产出后再核算。"],
  "ref": "空表：投入/产出条目全部删除后不再输出「0.00 总投入 / 0.0% 得率」，改为提示；默认 ins 100+50+30=180 / outs 150+10=160 ⇒ 88.89% 正常报告，不命中。判别力：兜底循环的 addIn/delIn 只产生「请填写完整的投入与产出重量」，不会删除到「两侧皆空」，故不命中本串。"
},
{
  "slug": "food-processing/recipe-cost-calculator",
  "inputs": {"yield": ""},
  "clicks": ["calc()"],
  "expect": ["请填写成品产量（g）后再计算。"],
  "ref": "空产量：不再走 parseFloat||0（否则每 kg 成本显示「—」却仍给总成本报告），改为提示；默认 2000 ⇒ 正常报告，不命中。"
},
{
  "slug": "food-processing/recipe-cost-calculator",
  "inputs": {},
  "clicks": ["rows.splice(0,rows.length);calc()"],
  "expect": ["请先添加原料行后再计算。"],
  "ref": "空表：原料行全部删除后不再给「¥0.00 配方成本报告」，改为提示；默认 4 行（500/150/120/100 g）⇒ 正常报告，不命中。判别力：兜底循环 addRow(5 行，末行 qty=0)+delRow(删首行→4 行) 只会命中「请填写每条原料的单价、用量与损耗」，不会删除到零行，故不命中本串。"
},
{
  "slug": "food-processing/sterilization-f-value",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/sterilization-f-value.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/food-processing/sterilization-f-value.json','utf8');var ok=h.indexOf('美食烹饪工具')<0&&h.indexOf('食材配比与营养')<0&&h.indexOf('低酸罐头、饮料与食品热杀菌工艺核算')>=0&&h.indexOf('低酸罐头商业无菌 F₀ 核算')>=0&&en.indexOf('美食烹饪工具')<0&&en.indexOf('a food and cooking tool')<0&&en.indexOf('low-acid canned food, beverages and thermal processing')>=0;document.getElementById('__tbProbe').textContent='FVALINTRO '+(ok?'OK':'BAD');"],
  "expect": ["FVALINTRO OK"],
  "ref": "12-N153 销账补英译源：页面工具简介早已改为工业热杀菌定位，但本页 en map 仍保留旧「美食烹饪/食材配比与营养」中英键。修复后页面无烹饪措辞，en map 同步为 F 值工艺核算口径；旧版因 en map 旧串命中而红。"
},
{
  // 过滤求根相消边界：A=1/dP=100/mu=1/alpha=1/c=1/Rm=1e16/t=1min，稳定根 V≈6e-7 m³=0.0006 L；
  // 旧版 (−b+√(b²+4at))/(2a) 相消得 V=0、显示 0.00L。
  "slug": "food-processing/filtration-rate",
  "inputs": { "A": "1", "dP": "100", "mu": "1.0", "alpha": "1", "c": "1", "Rm": "1e16", "t": "1" },
  "clicks": ["calc()"],
  "expect": ["6.00e-4"],
  "ref": "a=5e-9、b=1e8；有理化稳定根 V=2t/(b+√(b²+4at))≈6e-7 m³，VL≈6.00e-4 L（旧版相消归零显示 0.00L）"
},
{
  // 喷雾干燥违反干物质守恒：solid 0.005% + moist 99.999% = 100.004% > 100%，必须拒绝并停止出结果/复制。
  "slug": "food-processing/spray-drying",
  "inputs": { "feed": "100", "solid": "0.005", "moist": "99.999", "recovery": "100" },
  "clicks": ["calc()"],
  "expect": ["固形物含量与成品含水率之和不能超过 100%"],
  "ref": "成品固形物比例 (100−moist)% 低于进料固含 solid%，违反干物质守恒；旧版 1.0001 容差放行后算出负蒸发量"
},
{
  // 吸油率负蒸发：前水 10g、后水 20g，水分未减少，置换模型不适用，不得给低油结论。
  "slug": "food-processing/oil-absorption-rate",
  "inputs": { "w0": "100", "m0": "10", "w1": "100", "m1": "20", "k": "1" },
  "clicks": ["calc()"],
  "expect": ["置换模型不适用"],
  "ref": "waterEvap=10−20=−10 g；旧版仍算出 −10g 吸油、−10% 含油并评价「低油产品」"
},
{
  // 冻融预测触界：baseLoss 80%、incRate 1、cycles 2，第二轮失水率 160% ≥100%，模型失效，不出预测末重。
  "slug": "food-processing/freeze-thaw-loss",
  "inputs": { "w0": "100", "w1": "90", "cycles": "2", "baseLoss": "80", "incRate": "1" },
  "clicks": ["calc()"],
  "expect": ["预测模型在第"],
  "ref": "第二轮 rateI=80×(1+1)=160% ≥100%；旧版从剩余 20g 扣 32g 得预测末重 −12g、累计失水率 112%"
},
{
  // 发酵终值高于初值（b0 8 < b1 24）：违反糖度下降方向，必须拒绝，不出糖消耗/酒精度。
  "slug": "food-processing/fermentation-brix",
  "inputs": { "vol": "200", "b0": "8", "b1": "24", "theoYield": "0.511", "eff": "90" },
  "clicks": ["calc()"],
  "expect": ["初始糖度不能低于终点糖度。"],
  "ref": "ΔBrix = 8−24 = −16；旧版 num() 把空/逆差当 0 或负值仍生成糖消耗与 ABV，复制函数独立重算无校验"
},
{
  // 乳化单层超高：总高 50、乳液层 60，ESI 算出 120%、破乳 −20% 却仍评「高度稳定」，必须拒绝。
  "slug": "food-processing/emulsion-stability",
  "inputs": { "total": "50", "emul": "60", "serum": "0", "t": "20", "rpm": "4000" },
  "clicks": ["calc()"],
  "expect": ["单层高度不能超过总高度"],
  "ref": "60 > 50；旧版只要求 total>0，空值按 0，负层高/超高层仍计算指数并分级"
},
{
  // 均质次数填小数 1.5：N 必须为 1–10 整数，禁止静默取整为一次。
  "slug": "food-processing/homogenization-pressure",
  "inputs": { "P0": "25", "d0": "2.0", "P": "60", "b": "0.5", "N": "1.5" },
  "clicks": ["calc()"],
  "expect": ["均质次数 N 须为 1–10 的整数。"],
  "ref": "N=1.5 非整数；旧版 Math.max(1,…) 把空/0/小数次数静默当作 1 次仍出粒径与稳定性结论"
},
{
  // 配方负单价：−10 元/kg 参与计算产生负成本，必须拒绝并指出每行字段。
  "slug": "food-processing/recipe-cost-calculator",
  "inputs": {},
  "clicks": ["rows[0].price=-10;calc()"],
  "expect": ["请填写每条原料的单价、用量与损耗"],
  "ref": "price=−10、qty=500g、loss=3%；旧版只判单价非空，负数得总成本 −¥5、每 kg 负成本；0 元免费原料合法保留"
},
{
  // 面团其他液体只给水当量 80g、未给实际质量（默认 0）：总重/终水分标 —，不得按水当量当质量算出 1080g。
  "slug": "food-processing/dough-absorption",
  "inputs": { "flour": "1000", "flourMoist": "13.5", "water": "0", "otherLiquid": "80", "otherLiquidMass": "0", "dryAdd": "0", "dryMoist": "0" },
  "clicks": ["calc();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('8.0%')>=0&&h.indexOf('1080')<0&&h.indexOf('—')>=0;document.getElementById('__tbProbe').textContent='DOUGH0 '+(ok?'OK':'BAD');"],
  "expect": ["DOUGH0 OK"],
  "ref": "吸水率=80/1000×100%=8.0% 照常输出；旧版把水当量 80 直接计入总重得 1080g、终水分 7.4%；质量未知时总重/终水分显示 —"
},
{
  // 合法零产出：outs 数量 0 不得被当缺失；总投入 100>0 保护分母，损耗 100.00、得率 0.0%。
  "slug": "food-processing/material-balance",
  "clicks": ["ins=[{name:'原料乳',qty:100}];outs=[{name:'零产出副产',qty:0}];calc()"],
  "expect": ["100.00 总投入", "0.0%"],
  "ref": "零数量是合法零产出；旧版 !(r.qty>0) 把 0 与空值/负数一并判缺失，整表要求全部大于 0"
},
{
  // 空数量（null）不得按 0 兜底；校验失败清空报告，图表不按零绘制、导出拒绝。
  "slug": "food-processing/material-balance",
  "clicks": ["ins=[{name:'原料乳',qty:100}];outs=[{name:'副产',qty:null}];calc()"],
  "expect": ["不可为负；总投入须大于 0"],
  "ref": "未填写的行与合法 0 必须区分；旧版主结果提示缺失后包装器仍调 __mbExtras 按零绘图、__mbExport 用 +qty||0 汇总"
},
{
  // 导出临时表必须用 DOM textContent 写用户名称，不得把名称直拼 innerHTML。
  "slug": "food-processing/material-balance",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/material-balance.html','utf8');var i=h.indexOf('function __mbExport(){');var seg=h.slice(i,i+1800);var ok=seg.indexOf('textContent')>=0&&seg.indexOf('innerHTML')<0;document.getElementById('__tbProbe').textContent='MBEXP0 '+(ok?'OK':'BAD');"],
  "expect": ["MBEXP0 OK"],
  "ref": "输入 <b>X</b> 导出时不得被解析为元素；旧版 __mbExport 把用户名称直接拼入 tbody.innerHTML"
},
{
  // 预设覆盖前备份草稿并提供撤销恢复；旧版预设直接替换投入/产出数组，已编辑多行草稿丢失。
  "slug": "food-processing/material-balance",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/material-balance.html','utf8');var ok=h.indexOf('__mbPresetBackup')>=0&&h.indexOf('undoMbPreset')>=0;document.getElementById('__tbProbe').textContent='MBUND0 '+(ok?'OK':'BAD');"],
  "expect": ["MBUND0 OK"],
  "ref": "applyMbPreset 前快照 ins/outs，undoMbPreset 完整恢复名称与数量"
},
{
  // 终浓度 22.52% > 21%：稳态线性近似超出适用范围，停止出结论；旧版只截顶浓度，保留未截断氧量/渗入量。
  "slug": "food-processing/residual-oxygen",
  "inputs": { "vol": "500", "pvol": "400", "o2init": "2", "otr": "20", "area": "300", "days": "180" },
  "clicks": ["calc()"],
  "expect": ["稳态线性近似已超出适用范围"],
  "ref": "终氧量 22.52 mL / 顶空 100 mL = 22.52%；旧版 o2FinalConc 截顶 21%，但 o2FinalAmount 22.52 mL、permeated 20.52 mL 未截断，同一顶空体积下自相矛盾"
},
{
  // 模式切换须为原生可聚焦按钮（type=button、aria-pressed、可见焦点）；旧版仅 onclick 的 div 不可键盘/读屏操作。
  "slug": "food-processing/filling-volume",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-processing/filling-volume.html','utf8');var ok=h.indexOf('setMode')>=0&&h.indexOf('aria-pressed')>=0&&h.indexOf('type=\"button\"')>=0;document.getElementById('__tbProbe').textContent='FVKB0 '+(ok?'OK':'BAD');"],
  "expect": ["FVKB0 OK"],
  "ref": "Tab/Enter/Space 可往返切换；切换时保留共有瓶身内径，不静默恢复默认值"
}

,{ slug:"food-processing/spray-drying", inputs:{"feed":"800","solid":"45","moist":"3","recovery":"95"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SPRAYCOPY '+((got.indexOf('Water evaporation: 428.9 kg/h')>=0&&got.indexOf('Actual powder output: 352.6 kg/h')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["SPRAYCOPY OK"], ref:"英文态复制喷雾干燥结果须输出英文蒸发量/出粉标签，数值同既有 352.6 kg/h 用例，不复制中文模板。" }

,
{"slug": "food-processing/freeze-thaw-loss", "clicks": ["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={};document.getElementById('w0').value='100';document.getElementById('w1').value='90';document.getElementById('cycles').value='2';document.getElementById('baseLoss').value='80';document.getElementById('incRate').value='1';copyResult();__freeze_thaw_lossExport();document.getElementById('w0').value='';copyResult();__freeze_thaw_lossExport();}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;}var w=['Model is invalid for these parameters; prediction not copied','Model is invalid for these parameters; not exported','Invalid input; not copied','Invalid input; not exported'];document.getElementById('__tbProbe').textContent='FT '+(JSON.stringify(T)===JSON.stringify(w)?'OK':'BAD '+JSON.stringify(T));"], "expect": ["FT OK"], "ref": "第208批：英文态冻融失水页输入无效与模型失效下的复制/导出拦截提示英文；__ftT。"},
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

  console.log("==== food-processing calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
