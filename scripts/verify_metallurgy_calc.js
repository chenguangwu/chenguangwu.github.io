#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "metallurgy/alloy-ratio",
  "inputs": {
    "steelW": "8",
    "initPct": "1"
  },
  "expect": [
    "总原料加入量 0.727 t",
    "0.7271 t (727 kg)"
  ],
  "ref": "合金配比（默认元素表 Ni 9% / Mo 0%）：钢液 8 t、Ni 初始 1%、目标 9%、镍铁含 Ni 98% ⇒ 需增量 0.09×8.727−0.01×8=0.7854−0.08=0.6454 t，原料=0.6454/(0.99×0.98)=0.7271 t（727 kg），终态 9.00%。旧期望 3.046 含 Cr 行，现默认元素表不含 Cr，已按现行模型复算更正。"
},
{
  "slug": "metallurgy/calc-1",
  "inputs": {
    "totalMass": "2000",
    "targetMain": "92",
    "targetAdd": "8",
    "mainPurity": "99.5",
    "addPurity": "97",
    "addContent": "45"
  },
  "expect": [
    "89.264"
  ],
  "ref": "de-default: 2000kg/92+8/97%/45%→有效成分总占比 89.264%（默认 1000kg 组为 94.706%）"
},
{
  "slug": "metallurgy/calc-88",
  "inputs": {
    "tC": "2.2",
    "tSi": "3.5",
    "tMn": "1.5",
    "bC": "8",
    "bSi": "10",
    "bMn": "25"
  },
  "expect": [
    "偏差 +0.04%"
  ],
  "ref": "de-default: 目标2.2/3.5/1.5、烧损8/10/25→fC=2.2384 → C 偏差 +0.04%（默认组偏差为 −0.89/+1.23/+0.77）"
},
{
  "slug": "metallurgy/calc-temp-1",
  "inputs": {
    "v0": "3000",
    "v1": "250"
  },
  "expect": [
    "12000.00",
    "305.90",
    "382.38"
  ],
  "ref": "v0=3000,v1=250 → 单位压力=3000÷250×10=120.00 MPa、设备吨位 3000/9.807=305.90 t、含 1.25 系数 382.38 t（默认 2000/200 → 100.00/203.94/254.92；swap 0.83/25.49/31.86，均不重合）"
},
{
  "slug": "metallurgy/convert-hardness",
  "inputs": { "val": "40", "scale": "hrc" },
  "expect": ["HRC = 40.00", "HBW = 377.84", "HV = 396.90"],
  "ref": "HRC=40 → HBW=0.0469·40²+4.87·40+108=377.84，HV=0.1865·40²−1.455·40+156.7=396.90（默认 HRC=30 得 HBW 296.31/HV 280.90，注入态不重合）"
},
{
  "slug": "metallurgy/convert-hardness",
  "inputs": { "val": "300", "scale": "hb" },
  "expect": ["HBW = 300.00", "HRC = 30.48", "HV = 314.33"],
  "ref": "HB=300 → HRC 反解二次方程 0.0469HRC²+4.87HRC−192=0 → 30.48；HV 统一由 HBW=0.9544·HV 反解，HV=300/0.9544=314.33（旧实现经 HRC 回代得 285.60，使 HV<HBW 违反常规关系）"
},
{
  "slug": "metallurgy/convert-hardness",
  "inputs": { "val": "400", "scale": "hv" },
  "expect": ["HV = 400.00", "HRC = 40.23", "HBW = 381.76"],
  "ref": "HV=400 → HRC 反解 0.1865HRC²−1.455HRC−243.3=0 → 40.23；HBW=0.9544×400=381.76（旧实现写成 400/0.9544=419.11，且把 HV 回代成 396.9，与输入不符）"
},
{
  "slug": "metallurgy/convert-hardness",
  "inputs": { "val": "200", "scale": "hb" },
  "expect": ["超出 HRC 20–67 拟合区间"],
  "ref": "HBW=200 反解 HRC 低于 20，超出拟合区间：旧实现输出「HRC = NaN」，现改为区间提示；默认 HRC=30 不出现该串 ⇒ 零逃生。"
},
{
  "slug": "metallurgy/convert-hardness",
  "inputs": { "val": "10", "scale": "hrc" },
  "expect": ["HRC 适用范围 20–67"],
  "ref": "HRC 输入越下限（10）须拒绝，旧实现照算 HBW=161.39/HV=160.80；默认 30 不出现该提示 ⇒ 零逃生。"
},
{
  "slug": "metallurgy/decarburization",
  "inputs": {
    "temp": "1150",
    "time": "10",
    "ratio": "0.8"
  },
  "expect": [
    "3.810 mm"
  ],
  "ref": "修复 erfInv 分母：Winitzki 式内层应为 −ln(1−p²)/a（a=0.147），旧实现误用 /π ⇒ erfInv(0.5)=0.1045（真值 0.4769）。1150°C/10h → D=1.227e-10 m²/s、2√(Dt)=4.204 mm、erfInv(0.8)=0.9062 ⇒ x=3.810 mm（旧实现 0.865 mm）；默认 1100/2/0.5 不含 3.810。"
},
{
  "slug": "metallurgy/energy-1",
  "inputs": {
    "v0": "100000",
    "v1": "5000"
  },
  "expect": [
    "18.940",
    "50.38",
    "18940.0"
  ],
  "ref": "v0=100000,v1=5000 → 折标煤=(100000×0.1229+5000×1.33)/1000=18.940 tce、减排 CO₂=18.94×2.66=50.38 t、折合 18940.0 kgce（默认 50000/2000 → 8.805/23.42/8805.0；swap 66.746/177.54/66745.8，均不重合）"
},
{
  "slug": "metallurgy/heat-treatment",
  "inputs": {
    "thickness": "80",
    "temp": "900",
    "heatRate": "120",
    "holdCoef": "2.0"
  },
  "expect": [
    "792 分钟"
  ],
  "ref": "de-default: 80mm/900°C/120°C·h/系数2.0/淬火 → 升温616+保温160+冷却16=792 分钟（默认组 603.75 → 604 分钟）"
},
{
  "slug": "metallurgy/power-6",
  "inputs": {
    "v0": "20000",
    "v1": "50"
  },
  "expect": [
    "400.00",
    "240.00",
    "12000.00"
  ],
  "ref": "v0=20000,v1=50 → 单位电耗=20000/50=400.00 kWh/t、吨钢电费 400×0.6=240.00 元/t、单炉电费 20000×0.6=12000.00 元（默认 15000/50 → 300.00/180.00/9000.00；swap 0.00/0.00/30.00，均不重合；相对基准偏差含正负号对称风险，不作 expect）"
},
{
  "slug": "metallurgy/solidification-time",
  "inputs": {
    "dim1": "300",
    "dim2": "250",
    "dim3": "40",
    "kCoef": "3.0"
  },
  "expect": [
    "7.17"
  ],
  "ref": "de-default: 板件 300×250×40、K=3.0 → V=3000/A=1940/M=1.5464 → t=7.17 分钟（默认 200×200×30、K=2.0 → 2.66）"
},
{
  "slug": "metallurgy/solidification-time",
  "clicks": [
    "document.getElementById('metal').value='castSteel';onMoldChange();document.getElementById('__tbProbe').textContent='K '+document.getElementById('kCoef').value+' T '+(String(document.getElementById('result').innerHTML).indexOf('3.33')>=0?'1':'0');"
  ],
  "expect": ["K 2.5 T 1"],
  "ref": "切换浇注金属须刷新凝固系数：砂型铸钢的 K 映射为 2.5（页面 K 表 sand.castSteel=2.5），默认板件 200×200×30 → M=1.1538、t=2.5×1.3316=3.33 min。旧实现金属下拉只绑 calc()，K 仍为铸铁 2.0（t=2.66），探针得「K 2.0 T 0」。默认态无探针串 ⇒ 零逃生。"
},
{
  "slug": "metallurgy/steel-calc-1",
  "inputs": {
    "hf": "8",
    "lw": "200",
    "N": "50",
    "V": "20",
    "M": "2",
    "ffw": "200"
  },
  "expect": [
    "41.2%"
  ],
  "ref": "de-default: 角焊缝 he=5.6/A=1120，复合应力 82.46 → 应力比 41.2%（默认组 267.22/160=167.0%，验算「不满足」→「满足」；注意「满足」⊂「不满足」故锚应力比）"
},
{
  "slug": "metallurgy/steel-profile-weight",
  "inputs": {
    "type": "channel",
    "d1": "100",
    "d2": "50",
    "t": "8",
    "len": "12"
  },
  "expect": [
    "138.66 kg"
  ],
  "ref": "de-default: 槽钢 (100+2×50−16)×8×0.00785 = 11.5552 kg/m × 12 m = 138.66 kg（旧实现漏一侧翼缘 (100+50−16) 且 ×1.05，仅 106.03 kg，少算 23.5%；默认圆钢 20×6 m = 14.81 kg）"
},
{
  "slug": "metallurgy/steel-profile-weight",
  "inputs": {
    "type": "tube",
    "d1": "20",
    "t": "3",
    "len": "6"
  },
  "expect": [
    "1.258 kg/m"
  ],
  "ref": "新增回归：圆管外径 20、壁厚 3 → 截面积 π·t·(a−t) = π×3×17 = 160.22 mm²，米重 = 160.22×0.00785 = 1.258 kg/m，总重 7.55 kg。旧实现把圆管当实心圆钢 a²×0.00617 = 2.468 kg/m，虚高 96%"
},
{
  "slug": "metallurgy/steel-profile-weight",
  "clicks": [
    "var cap=null;globalThis.TBKit={chart:{line:function(s,o){cap=o.series[0].data;}}};var el=function(id,v){document.getElementById(id).value=v;};el('type','tube');el('d1','20');el('t','3');__spwChart();var tu=cap?cap[3]:null;el('type','channel');el('d2','10');el('t','3');__spwChart();var ch=cap?cap[3]:null;document.getElementById('__tbProbe').textContent='SPWCH '+(tu!==null&&Math.abs(tu-1.258)<0.01?'T':'t')+(ch!==null&&Math.abs(ch-0.801)<0.01?'C':'c')"
  ],
  "expect": ["SPWCH TC"],
  "ref": "12-N154/N155 图表载体漏扫：主结果已修圆管/槽钢，但 TBKIT-INJECT 的 __spwChart() 无 tube 分支（旧版全 0）且槽钢仍用 (a+b−2t)×t×0.00785×1.05。stub TBKit.chart.line 捕获 series 数据，a=20 索引 3：圆管 π×3×17×0.00785=1.258、槽钢 (20+20−6)×3×0.00785=0.801；旧版得 0 与 0.594 ⇒ SPWCH tc 红。默认态不执行 clicks、无该探针 ⇒ 零逃生。"
},
{
  "slug": "metallurgy/steel-calc-1",
  "inputs": {"hf":"8","lw":"200","V":"20","M":"2","ffw":"160","N":""},
  "clicks": ["calcWeld()"],
  "expect": ["未填写的荷载 N 按 0 参与计算", "待确认"],
  "ref": "N 留空区别于明确 0：结果必须提示 N 按 0 参与，且即使应力比合格也只标“待确认”，不再直接给“满足”。"
},
{
  "slug": "metallurgy/steel-calc-1",
  "inputs": {"hf":"8","lw":"200","N":"50","V":"20","M":"2","ffw":"160","betaF":"0"},
  "clicks": ["calcWeld()"],
  "expect": ["βf 必须为大于 0 的数值"],
  "ref": "βf 显式填 0 不再静默回落 1.22，必须拒绝计算；留空仍按默认 1.22。"
},
{
  "slug": "metallurgy/steel-calc-1",
  "inputs": {"hf":"8","lw":"200","N":"50","V":"20","M":"-8","ffw":"160"},
  "clicks": ["calcWeld()"],
  "expect": ["258.93", "N/A−M/W=-169.64"],
  "ref": "负弯矩与轴力在另一端叠加：N/A+M/W=-169.64、N/A−M/W=258.93，控制边缘取绝对值较大的 258.93；旧实现只算一端会按 169.64 低估应力。"
},
{
  "slug": "metallurgy/analysis-34",
  "inputs": {
    "data": "0.62,0.64,0.61,0.65,0.63,0.60",
    "cert": "0.63",
    "blank": "0.63",
    "spadd": "0.30",
    "spfound": "0.92",
    "rsdlim": "3",
    "relim": "2"
  },
  "expect": [
    "96.67",
    "-0.79"
  ],
  "ref": "化验质量统计：mean=0.6250%；RE=(0.625−0.63)÷0.63=−0.79%（依赖 cert），加标回收率=(0.92−0.63)÷0.30=96.67%（依赖 blank/spadd/spfound）。两项均依赖数值输入框，回退默认时分别为 +25.00% 与 95.00%，必不命中。注：RSD 只依赖 textarea，而该输入在回退模拟中不参与替换，按其设 expect 会被判逃生项，故不采用"
},
{
  "slug": "metallurgy/analysis-grade",
  "inputs": {
    "qOre": "2400",
    "gradeOre": "1.20",
    "gradeConc": "26",
    "gradeTail": "0.12"
  },
  "expect": [
    "4.17",
    "90.42",
    "21.67"
  ],
  "ref": "二产品平衡：Q=2400t、α=1.20%、β=26%、θ=0.12% → γ=(1.20−0.12)/(26−0.12)=4.17%、ε=γ·β/α=90.42%、富集比=26/1.20=21.67（独立复算，非页面默认 1000/0.85/22/0.09）"
},
{
  "slug": "metallurgy/analysis-heatmap",
  "inputs": {
    "data": "0.55,0.20,0.80"
  },
  "expect": [
    "两相区： [0.20, 0.80]",
    "fα + fβ = 100.00 %"
  ],
  "ref": "重做为杠杆定律：C0=0.55 在 [0.20,0.80] 两相区 → fα=(0.80−0.55)/(0.80−0.20)=41.67%、fβ=58.33%、fα+fβ=100%（默认 0.40/0.10/0.90 → [0.10,0.90]，区分）。非默认输入 + 独立复算。"
},
{
  "slug": "metallurgy/analysis-price-1",
  "inputs": {
    "data": "11,22,33,44,55,66,77,88"
  },
  "expect": [
    "49.50",
    "77.00",
    "50.92%",
    "24.30",
    "74.70"
  ],
  "ref": "非默认输入+独立复算：均价49.50、振幅77.00、标准差25.20、CV50.92%、±1σ区间[24.30,74.70]（默认45000序列均值为4.5万级，注入失败即不命中）"
},
{
  "slug": "metallurgy/analysis-price-1",
  "inputs": {
    "data": "45,000\n44,800"
  },
  "expect": [
    "44900.00"
  ],
  "ref": "千分位解析（675）：`45,000` 按千位分隔识别为 45000 而非拆成 45/0，与 44,800 → 两条样本均值 **44900.00**（修复前 n=4、均值 222.25）"
},
{
  "slug": "metallurgy/analysis-price-1",
  "inputs": {
    "data": "45000,45O00,44800"
  },
  "expect": [
    "44900.00",
    "1 条：45O00"
  ],
  "ref": "非法 token 拒绝并列出（675）：字母 O 的 `45O00` 不再被 parseFloat 截成 45，而是列为已拒绝 1 条；有效样本 45000/44800 → 均值 **44900.00**（修复前 n=3、均值 29948.33）"
},
{
  "slug": "metallurgy/analysis-price-1",
  "inputs": {
    "data": "-45000,45000"
  },
  "expect": [
    "请至少输入 2 个有效价格",
    "-45000"
  ],
  "ref": "负价拒绝（675）：负价不属于有效行情，只剩 1 条有效样本 ⇒ 提示至少 2 个有效价格，并列出被拒的 -45000（修复前均值 0.00、CV 0）"
},
{
  "slug": "metallurgy/stats-10",
  "inputs": {
    "charge": "150",
    "billet": "138",
    "product": "130.5"
  },
  "expect": [
    "92.00",
    "94.57",
    "19.50"
  ],
  "ref": "金属收得与成材：收得率=138/150=92.00%，成材率=130.5/138=94.57%，金属总损耗=150−130.5=19.50 t（独立复算，非页面默认值）"
},
{
  "slug": "metallurgy/calc-time-solid",
  "inputs": {
    "C": "0.15"
  },
  "expect": [
    "0.94"
  ],
  "ref": "de-default: C=0.15 → 最长凝固 0.15×2.5²=0.9375 → 0.94 min（默认 C=0.094 → 0.59；截面为动态无 id 行不可注入，故锚 C 驱动的计算值）"
},
{
  "slug": "metallurgy/hardness-conversion",
  "inputs": {
    "inType": "hv",
    "inVal": "300"
  },
  "expect": [
    "29.8 洛氏 HRC",
    "≈ 900 MPa"
  ],
  "ref": "de-default: 非默认 inType=hv（默认 hrc）+ inVal=300（默认 45）。Python 独立复算（DATA 按输入列升序重排后插值）：HV 300 落在 284(HRC28)~302(HRC30) 之间，t=16/18=0.8889 → HRC=28+0.8889×2=29.78→29.8、HBW=280+0.8889×15=293→293、HV=300、σb=300×3.0=900 MPa。默认态输出 45.0/429/446/1338，两条 expect 均不命中。**缺陷 E 已修**：buildAxis 现按输入列升序重排；此前 DATA 四列全递减而 interp 假定 xs 递增，任意输入恒取首行（HRC45 与 60 输出完全相同）。refTable 静态表（有 id，进 blob）恒含 300/2820，故不可单独锚数字，须带「洛氏 HRC」「MPa」上下文"
},
{
  "slug": "metallurgy/hardness-conversion",
  "inputs": {
    "inType": "hrc",
    "inVal": "90"
  },
  "expect": [
    "输入超出该标尺的标定范围"
  ],
  "ref": "新增回归：HRC 标定上限 68，输入 90 曾被静默钳到 68 且无任何提示。现应给出端点近似提示；默认 45（在 20–68 内）不出现该提示"
},
{
  "slug": "metallurgy/energy-1",
  "inputs": {
    "v0": "100000",
    "v1": "5000",
    "v2": "1000",
    "v3": "100"
  },
  "expect": [
    "18.9 当期单耗",
    "81.100 相对基期节能量"
  ],
  "ref": "新增回归：折标煤 18.940 tce = 18940 kgce，产量 1000 t → 单耗 18.9 kgce/t；基期 100 kgce/t → 相对基期节能量 =(100−18.9)×1000/1000 = 81.1 tce。旧实现无产量/基期输入，两者均不出现"
},
{
  "slug": "metallurgy/steel-calc-1",
  "clicks": ["document.getElementById('weldType').value='butt';updateInputs();calcWeld()"],
  "expect": [
    "185.14"
  ],
  "ref": "新增回归：默认组切到对接焊缝须立即按对接公式重算（t=10）：A=2000 mm²、W=66666.7 mm³，σ=120000/2000+8e6/66666.7=180、τ=50000/2000=25、折算 √(180²+3×25²)=185.14、应力比 115.7%。旧 onchange 只切 disabled 不重算，仍是角焊缝 267.22/167.0%"
},
{
  "slug": "metallurgy/analysis-34",
  "clicks": ["document.getElementById('spfound').value='';calc();var h=String(document.getElementById('res').innerHTML).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');var ok=h.indexOf('加标回收率： —')>=0&&h.indexOf('回收率判定： —')>=0&&h.indexOf('偏离')<0;document.getElementById('__tbProbe').textContent='RECNAN '+(ok?'OK':'BAD '+h.slice(0,160));"],
  "expect": ["RECNAN OK"],
  "ref": "12-N224：加标后测得量清空时 parseFloat→NaN，旧实现仍把 rec 当有效数，显示「—%」并误判「偏离（需排查基体干扰或操作损失）」。修复后 rec 需 isFinite(spfound)，回收率与判定均为「—」；默认 spfound=0.69 命中「良好」，零逃生。"
},
{
  "slug": "metallurgy/stats-10",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metallurgy/stats-10.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/metallurgy/stats-10.json','utf8');var ok=h.indexOf('收得率 = 成品金属量 ÷ 投入金属量 × 100')<0&&h.indexOf('成材率 = 合格成品 ÷ 总投入 × 100')<0&&h.indexOf('收得率 = 合格坯（锭）量 ÷ 入炉金属料 × 100%')>=0&&h.indexOf('成材率 = 合格成品材量 ÷ 合格坯（锭）量 × 100%')>=0&&dd.indexOf('入炉 120 t、合格坯 100 t、成品材 92 t')>=0&&dd.indexOf('成材率 = 92÷100 = 92.00%')>=0&&en.indexOf('product rate = qualified product ÷ raw material × 100%')<0&&en.indexOf('overall product rate = qualified finished product ÷ metallic charge × 100%')>=0;document.getElementById('__tbProbe').textContent='YIELDDOC '+(ok?'OK':'BAD');"],
  "expect": ["YIELDDOC OK"],
  "ref": "12-N228：页面引据表此前把收得率写成「成品/投入」、成材率写成「合格品/总投入」，深解算例把综合成材率 92% 误称成材率。修复后三率按收得率=合格坯/入炉料、成材率=成品材/合格坯、综合成材率=成品材/入炉料统一，中英源同步；旧版任一旧串命中即红。"
}  ,{
    "slug": "metallurgy/steel-calc-1",
    "inputs": {"lw":"200","N":"50","V":"20","M":"2","ffw":"160","t":"10"},
    "clicks": ["document.getElementById('weldType').value='fillet';document.getElementById('betaF').value='0';document.getElementById('weldType').value='butt';updateInputs();calcWeld();"],
    "expect": ["简化几何应力参考（非规范验算）"],
    "ref": "第860批：角焊缝先填 βf=0 再切换对接焊缝，禁用的无关 βf 不得阻止对接分支计算。"
  }

  ,{
    "slug": "metallurgy/steel-calc-1",
    "inputs": {"lw":"200","N":"50","V":"20","M":"2","ffw":"160","t":"10"},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/metallurgy/steel-calc-1.html','utf8');var ok=h.indexOf('非规范判定')>=0&&h.indexOf('简化几何应力参考')>=0&&h.indexOf('不代表规范验算结论')>=0&&h.indexOf('牛腿/拼接节点')<0&&h.indexOf('按 GB 50017 验算角焊缝复合应力是否满足')<0&&h.indexOf('→ 不满足')<0&&h.indexOf('应力比 267.22/160=167.0%')>=0;document.getElementById('__tbProbe').textContent='WELDDOC '+(ok?'OK':'BAD');"],
    "expect": ["WELDDOC OK"],
    "ref": "第23批：深析场景与算例统一为简化线性几何应力演算（非规范判定），删除 GB 50017 节点验算与「不满足」结论串。"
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

  console.log("==== metallurgy calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
