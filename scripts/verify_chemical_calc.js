#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
globalThis.__tbRoot = process.cwd();
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  { slug:"chemical/solution-concentration", clicks:["cur='ppm';renderParams();document.getElementById('mg').value='5';document.getElementById('kg').value='1';document.getElementById('density').value='1.2';calc();"], expect:["体积浓度 (mg/L)","6 mg/L","mg/L = ppm × 密度（1.2 g/mL）"], ref:"第282批：ppm 模式可选密度桥接体积浓度，5 ppm × 1.2 g/mL = 6 mg/L；旧版只有“1 ppm≈1 mg/L 仅为近似”的说明，无法按密度换算。" },
  { slug:"chemical/solution-concentration", clicks:["cur='dilute';renderParams();document.getElementById('c1').value='2';document.getElementById('v1').value='100';document.getElementById('c2').value='2';calc();document.getElementById('c2').value='1';__markStale();"], expect:["参数已修改，请重新计算。"], ref:"第282批：等浓度“无需稀释”结论也要置 calculated=1，改目标浓度后必须失效；旧实现该分支清空标志导致旧结论残留。" },
  { slug:"chemical/solution-concentration", clicks:["cur='mass';renderParams();document.getElementById('solute').value='11';document.getElementById('total').value='10';calc();document.getElementById('__tbProbe').textContent='SC282 '+((document.getElementById('solute').getAttribute('aria-invalid')==='true'&&document.getElementById('total').getAttribute('aria-invalid')==='true')?'OK':'BAD');"], expect:["SC282 OK"], ref:"第282批：溶质>溶液质量是跨字段错误，两字段都要 aria-invalid；旧实现只改结果与 toast。" },
  { slug:"chemical/solution-concentration", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/solution-concentration.html','utf8');var ok=h.indexOf(\"querySelectorAll('#params [aria-invalid=\\\"true\\\"]')\")>=0&&h.indexOf('other.classList.remove')>=0;document.getElementById('__tbProbe').textContent='SCCLEAR '+(ok?'OK':'BAD');"], expect:["SCCLEAR OK"], ref:"跨字段错误：输入监听须一并清除 #params 内所有 aria-invalid 字段旧标记，不能只清正在编辑的字段。" },
  { slug:"chemical/solution-concentration", clicks:["cur='ppm';renderParams();document.getElementById('mg').value='0.1';document.getElementById('kg').value='1';document.getElementById('density').value='1';calc();"], expect:["0.10 mg/L"], ref:"ppm 体积浓度不得四舍五入成 0；0.1 mg/kg × 1 g/mL = 0.10 mg/L 应保留小数。" },
  { slug:"chemical/solution-concentration", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/solution-concentration.html','utf8');var ok=h.indexOf('__hadFocus')>=0&&h.indexOf(\"querySelector('#modeGrid .mode-btn.active')\")>=0;document.getElementById('__tbProbe').textContent='SCFOCUS '+((ok)?'OK':'BAD');"], expect:["SCFOCUS OK"], ref:"第282批：模式按钮整块重建后把焦点还给当前模式，键盘用户不再丢失焦点。" },
  { slug:"chemical/solution-concentration", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/solution-concentration.html','utf8');var ok=h.indexOf('window.__scShowPane=show')>=0&&h.indexOf(\"typeof window.__scShowPane==='function'\")>=0&&h.indexOf(\"window.__scShowPane('res')\")>=0&&h.indexOf(\"if(pane==='pre' && cur!=='molar')\")>=0;document.getElementById('__tbProbe').textContent='SCTAB '+(ok?'OK':'BAD');"], expect:["SCTAB OK"], ref:"模式切换必须回到结果页并统一由 tabify 的 show() 管理层签/面板：show 暴露到 window.__scShowPane，switchMode 调用它；非摩尔模式预设页签仍拒绝打开，不得出现 active 页签与可见面板不一致。" },
{
  "slug": "chemical/calc-pipeline-pressure-drop",
  "inputs": {
    "v0": "300",
    "v1": "150",
    "v2": "2.0",
    "v3": "850",
    "v4": "0.0005",
    "v5": "0.1"
  },
  "expect": [
    "3.29 kPa",
    "1020000",
    "0.0039",
    "0.394 m"
  ],
  "ref": "独立复算：D=300mm=0.3m/L=150m/v=2/ρ=850/μ=0.0005/ε=0.1mm ⇒ Re=850×2×0.3÷0.0005=1020000（湍流，锚Re）；Haaland f=1/[−1.74·ln((0.1÷1000)/(3.7×0.3)+6.9÷1020000)]²≈0.0039（锚f）；ΔP=f×(150÷0.3)×(850×2²÷2)≈3287Pa=3.29kPa（锚kPa）；液柱=3287÷(850×9.81)≈0.394m（锚液柱，区别于水柱0.335m）。页面默认 200/100/1.5/1000/0.001/0.045 四锚均不命中，四值全依赖注入。"
},
{
  "slug": "chemical/convert-capacity-tank",
  "clicks": ["document.getElementById('type').value='vcyl';document.getElementById('mode').value='level';document.getElementById('d').value='6';document.getElementById('w').value='3';document.getElementById('L').value='12';document.getElementById('h').value='3';document.getElementById('Vt').value='314.159';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["容积 V = 84.823 m³"],
  "ref": "立式圆柱 直径 6m、液位 3m → V=π·3²·3=84.823 m³（默认 d=10/h=4 → 314.159，注入态不重合；clicks 全量赋值避免同 slug 用例共享 DOM 时串态）"
},
{
  "slug": "chemical/convert-capacity-tank",
  "inputs": { "type": "vcyl", "mode": "level", "d": "8", "w": "3", "L": "10", "h": "3", "Vt": "150.796" },
  "clicks": ["calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["容积 V = 150.796 m³", "充装率 = 30.00%"],
  "ref": "682 批复核失败回归（存量逃生项收紧）：立式罐 d=8、L=10、液位 3 ⇒ V=π·4²·3=150.796，满罐 502.655，充装率 30.00%；旧用例注入值与页面默认 d=10/L=12/h=4 完全相同，默认态即命中 33.33%/942.478，判别器判逃生。现改为全非默认输入，默认态两锚均不命中。"
},
{
  "slug": "chemical/convert-capacity-tank",
  "clicks": ["document.getElementById('type').value='hcyl';document.getElementById('mode').value='volume';document.getElementById('d').value=2.4;document.getElementById('L').value=8;document.getElementById('Vt').value=18.0956;calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["18.096 m³", "液位 1.200 m"],
  "ref": "卧式罐反算：d=2.4、L=8 满罐 36.191，目标 18.0956（半满）⇒ 液位 1.200m、充装率 50.00%；旧版无卧式与反算，必失败"
},
{
  "slug": "chemical/convert-capacity-tank",
  "clicks": ["document.getElementById('type').value='vcyl';document.getElementById('mode').value='level';document.getElementById('d').value='10';document.getElementById('w').value='3';document.getElementById('L').value='12';document.getElementById('h').value='13';document.getElementById('Vt').value='314.159';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["液位须在 0~12.00 m 之间"],
  "ref": "液位 13m 超过罐高 12m 须拦截，不得算出 1021 m³ 的超过满罐容积结果（682 批）"
},
{
  "slug": "chemical/convert-capacity-tank",
  "inputs": { "Vt": "0", "d": "2.4", "L": "8", "w": "3", "mode": "volume" },
  "clicks": [
    "var out=[];['vcyl','hcyl','box'].forEach(function(t){document.getElementById('type').value=t;calc();var h=String(document.getElementById('res').innerHTML);out.push(h.indexOf('液位 0.000 m')>=0&&h.indexOf('充装率 = 0.00%')>=0?'Y':'N');});document.getElementById('__tbProbe').textContent='VT0 '+out.join('');"
  ],
  "expect": ["VT0 YYY"],
  "ref": "682 批复核失败回归：目标容积 0 表示空罐，应反算液位 0、充装率 0%；旧条件 `!(Vt>0)` 与提示「0~满罐」自相矛盾，三种罐型都被拦截。注入 Vt=0（默认 314.159）并逐型断言，探针串只在新口径出现。"
},
{
"slug": "chemical/convert-density-crude",
"inputs": {
"val": "30",
"unit": "api"
},
"expect": [
"876.2 kg/m³"
],
"ref": "复算：SG = 141.5 ÷ (30+131.5) = 0.87616 → ρ = 876.2 kg/m³（每桶 139.30 kg，判中质原油）；默认 API=35 得 849.8 ⇒ 不命中"
},
{
  "slug": "chemical/detector-39",
  "inputs": {
    "conc": "0.2",
    "vol": "20.00",
    "mass": "0.2500",
    "molar": "180.00",
    "ratio": "2",
    "threshold": "95.0",
    "g_mass": "0.6000",
    "g_dry": "0.5700",
    "g_factor": "1.050",
    "g_threshold": "97.0"
  },
  "expect": [
    "99.75",
    "≥97%"
  ],
  "ref": "去默认化（原 expect「纯度」是静态标签词）：harness 末次调用为 calcG（重量法页签），纯度 = m2×F/m1×100 = 0.57×1.05/0.6×100 = 99.75% ≥ 97 ⇒ 合格、判定行显示「≥97%」。默认 0.485×1/0.5 得 97.00%、阈值 98%，两串均不命中。注：本页滴定法页签的 conc/vol/mass/molar 不影响最终 res（被 calcG 覆盖），故须改 g_* 四键"
},
{
  "slug": "chemical/miaomu-guige-zhiliang-yanshou-biaozhun",
  "inputs": {
    "v0": "200",
    "v1": "180",
    "v2": "165"
  },
  "expect": [
    "90.0%",
    "82.5%",
    "86.3"
  ],
  "ref": "独立复算：抽检200/合格180/规格符合165 ⇒ 合格率=180÷200=90.0%（锚1）、规格符合率=165÷200=82.5%（锚2）、综合得分=(90+82.5)×0.5=86.25→86.3（锚3）。页面默认 100/92/88 得 92.0%/88.0%/90.0% 三锚均不命中，全依赖注入；原用例缺 ref 说明判别依据，补齐。"
},
{
  "slug": "chemical/mixture-ratio",
  "inputs": {
    "ca": "60",
    "ma": "200",
    "cb": "30",
    "mb": "100",
    "c1": "95",
    "v1": "500",
    "c2": "70",
    "value": "25",
    "al1": "95",
    "al2": "40"
  },
  "expect": [
    "混合浓度 50.00%",
    "混合比 (A:B) 200 : 100"
  ],
  "ref": "去默认化（原 expect「混合比」是静态标签词，默认态同样命中 = 逃生项）：A 60%×200 + B 30%×100，总质量 300 ⇒ 混合浓度 (12000+3000)/300 = 50.00%；混合比 200 : 100。默认 80/100/20/300 得 35.00% 与 100 : 300（v1 只影响「稀释」页签，不影响本结果，故须改 ca/ma/cb/mb）"
},
{
  "slug": "chemical/mixture-ratio",
  "clicks": ["cur='alcohol';renderModes();renderParams();document.getElementById('al1').value=60;document.getElementById('v1').value=500;document.getElementById('al2').value=40;calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["500mL 60° 酒", "250mL 水"],
  "ref": "酒精稀释结果句跟随输入酒精度（681，N213）：60vol% 500mL → 40vol%，v2=750mL、加水 250mL；修复前结果句硬编码「500mL 95° 酒」，与输入 60° 不符（默认 95° 会命中旧串，故必须改 al1=60）"
},
{
  "slug": "chemical/reaction-yield",
  "inputs": {
    "theo": "25",
    "actual": "21.25",
    "na": "0.5",
    "nb": "0.3",
    "ratio": "1",
    "m": "10",
    "m1": "100",
    "m2": "80",
    "coef": "1",
    "small": "5",
    "times": "10",
    "yield": "80",
    "big": "75"
  },
  "expect": [
    "85.00%",
    "3.75 g"
  ],
  "ref": "去默认化（原 expect「损失量」是卡片标签，与输入无关）：默认页签 cur=yield，产率 = 21.25/25×100 = 85.00%（70≤x<90 ⇒ 🟢 优秀），损失量 = 25−21.25 = 3.75 g。默认 7.5/10 得 75.00% 与 2.50 g，注入失败即不命中"
},
{
  "slug": "chemical/reaction-yield",
  "clicks": ["cur='scale';renderModes();renderParams();calc()"],
  "inputs": {
    "small": "5",
    "times": "10",
    "yield": "90",
    "big": "80"
  },
  "expect": ["55.6 g", "44.4 g"],
  "ref": "新增回归：小试 5 g、收率 90% ⇒ 小试理论量 5/0.9=5.556 g，放大 10 倍 = 55.6 g；放大收率 80% ⇒ 预计 44.4 g。旧实现直接用 5×10=50 g，会把理论量低估 10%"
},
{
  "slug": "chemical/solution-concentration",
  "inputs": {
    "mass": "90",
    "molar": "45",
    "vol": "0.5",
    "solute": "10",
    "total": "100",
    "mg": "5",
    "kg": "1",
    "c1": "2",
    "v1": "100",
    "c2": "0.5"
  },
  "expect": [
    "4.0000 mol/L",
    "180.00 g/L"
  ],
  "ref": "去默认化（原 expect「质量浓度」是卡片标签）：默认页签=摩尔浓度，n = 90/45 = 2.0000 mol，C = 2.0000/0.5 = 4.0000 mol/L，质量浓度 = 90/0.5 = 180.00 g/L。默认 58.5/58.5/1 得 1.0000 mol/L 与 58.50 g/L，注入失败即不命中（注意：若只改 mass 与 vol 成比例，C 与质量浓度会与默认重合，必须打破比例）"
},
{
  "slug": "chemical/solution-concentration",
  "inputs": {
    "mg": "20",
    "kg": "2"
  },
  "clicks": ["cur='ppm';renderParams();calc()"],
  "expect": [
    "10 ppm",
    "10,000 ppb",
    "0.0010%"
  ],
  "ref": "ppm 换算修正：ppm = 溶质(mg) ÷ 溶液(kg) = 20/2 = 10（原实现多乘 1000 会得 10,000）；ppb = 10×1000 = 10,000；百分比 = 10/10000 = 0.0010%。默认页签为摩尔浓度、默认输入 5 mg/1 kg ⇒ 默认态不含这三串，注入或切页签失败即不命中。"
},
{
  "slug": "chemical/analysis-cost-7",
  "inputs": {
    "data": "11,22,33,44,55",
    "budget": "100",
    "topn": "2"
  },
  "expect": [
    "55.00",
    "60.00%",
    "超支 65.00"
  ],
  "ref": "非默认输入+独立复算：合计165、最大分项55、前2大项累计占比60.00%、对比预算100超支65（默认数据 800,200,1200,300,500,150 均不含 55.00/60.00%/超支65.00，注入失败即不命中）"
},
{
  "slug": "chemical/checker-15",
  "inputs": {
    "m0_0": "2",
    "m0_1": "2",
    "m0_2": "2",
    "m0_3": "1",
    "m0_4": "0",
    "m1_0": "2",
    "m1_1": "2",
    "m1_2": "2",
    "m1_3": "1",
    "m1_4": "1",
    "m1_5": "0",
    "m2_0": "2",
    "m2_1": "2",
    "m2_2": "2",
    "m2_3": "2",
    "m2_4": "1"
  },
  "expect": [
    "75%",
    "7/10",
    "8/12"
  ],
  "ref": "去默认化（原 expect「0/10」＝全零默认态即命中）：16 个 select 由 innerHTML 模板按 m{mi}_{ii} 生成，id 为确定值可注入。一、标准管理 2+2+2+1+0=7/10（70%），二、过程检查 2+2+2+1+1+0=8/12（67%），三、整改闭环 2+2+2+2+1=9/10（90%）；总分 24/32 ⇒ 合规度 round(75%)=75%（良好）。默认全 0 ⇒ 0% / 0-10 / 0-12，三串均不命中。注：id 不在静态 HTML 字面量里，discriminate_check 取不到默认值会「跳过」，已用同口径探针补验「注入 PASS + 回退全 0 FAIL」"
},
{
  "slug": "chemical/molar-mass",
  "inputs": {
    "formula": "H2O",
    "mass": "27"
  },
  "expect": [
    "9.025e+23"
  ],
  "ref": "auto-restore"
},
{
  "slug": "chemical/convert-density-crude",
  "inputs": {
    "val": "0",
    "unit": "rho"
  },
  "expect": [
    "相对密度 SG 与密度 ρ 需填写大于 0 的数值"
  ],
  "ref": "新增回归：密度 0 曾被兜底成 0.0001 → API 1414868.5°。现应提示并拒绝计算；默认 API 35 不出现该提示"
},
{
  "slug": "chemical/calc-pipeline-pressure-drop",
  "inputs": {
    "v0": "200",
    "v1": "100",
    "v2": "1.5",
    "v3": "800",
    "v4": "0.001",
    "v5": "0.045"
  },
  "expect": [
    "3.559 m",
    "4.449 m"
  ],
  "ref": "Haaland 修正后：Re=120000、ε/D=0.00045，f≈0.0194，ΔP≈34.92 kPa；折合水柱 34920÷9810=3.559 m，折合 800kg/m³ 液柱 34920÷(800×9.81)=4.449 m。旧实现漏算粗糙度 1.11 次幂且用 ln，结果不同。"
},
{
  "slug": "chemical/convert-capacity-tank",
  "inputs": { "type": "box", "d": "", "w": "3", "h": "4" },
  "expect": ["请填写长、宽、罐高（米）后再计算。"],
  "ref": "空态守卫（2026-11-05，2026-11-16 第 682 批改文案）：长方体模式清空任一边长后不再输出「容积 V = 0.000 m³」与「每米液深容积」，只给填写提示；罐高改由 L 字段承担（h 仍为液位），故提示统一为「罐高」。⚠ 判空只认空串——0 边长为合法输入，仍按公式算 0。"
},
{
  "slug": "chemical/molar-mass",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/' +'tools/chemical/molar-mass.html','utf8');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/chemical/molar-mass.html','utf8');var i=h.indexOf(\"if (!formula)\");var s=i>=0?h.slice(i,i+620):'';var ok=(s.match(/getElementById\\('result'\\).innerHTML=''/g)||[]).length>=2&&s.indexOf('\u672a\u77e5\u5143\u7d20')>=0;document.getElementById('__tbProbe').textContent='MOLCLR '+(ok?'OK':'BAD');})();"],
  "expect": ["MOLCLR OK"],
  "ref": "第1345批 molar-mass 三早退(空式/未知元素/molar<=0)原只 showToast，不清 #result(元素组成明细表)；改为三处同步清空。"
}
,
{
  "slug": "chemical/solution-concentration",
  "inputs": {
    "mass": "0"
  },
  "expect": [
    "0.0000 mol/L"
  ],
  "ref": "溶质质量为 0、体积与摩尔质量有效时，零浓度是合法结果；旧实现把 0 当缺失并清空结果。"
},
{
  "slug": "chemical/mixture-ratio",
  "inputs": {
    "ma": "0"
  },
  "expect": [
    "两组分用量须为有限且大于 0"
  ],
  "ref": "用量为 0 时清空混合结果并指出用量字段；不得继续给出 0 用量下的混合浓度。"
}
,
{
  "slug": "chemical/mixture-ratio",
  "clicks": ["cur='dilute';renderModes();renderParams();document.getElementById('c1').value='95';document.getElementById('v1').value='500';document.getElementById('c2').value='0';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["目标浓度须大于 0"],
  "ref": "稀释目标浓度为 0 无法靠加溶剂达到，不得除零得无穷大；c2=0 被拦截并提示目标浓度须大于 0。"
}
,
{
  "slug": "chemical/mixture-ratio",
  "clicks": ["cur='alcohol';renderModes();renderParams();document.getElementById('al1').value='150';document.getElementById('v1').value='500';document.getElementById('al2').value='120';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["0–100%"],
  "ref": "酒精原/目标体积分数超出 0–100% 必须拦截；150%/120% 不得给出加水量方案。"
}
,
{
  "slug": "chemical/molar-mass",
  "clicks": ["document.getElementById('formula').value='CuSO4·5H2O';document.getElementById('mass').value='249.685';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["249.682 g/mol", "Cu × 1", "H × 10"],
  "ref": "水合物 CuSO4·5H2O 应解析为 Cu1 S1 O9 H10，摩尔质量 249.682；旧解析器不支持 · 与结晶水，会报非法字符或截断。"
},
{
  "slug": "chemical/reaction-yield",
  "clicks": ["document.getElementById('theo').value='10';document.getElementById('actual').value='0';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["产率 0.00%", "损失量 10.00 g"],
  "ref": "实际产量 0 是合法输入，产率应为 0% 而不是被判缺失；负产量才应拒绝。"
},
{
  "slug": "chemical/reaction-yield",
  "clicks": ["cur='limiting';renderParams();document.getElementById('na').value='0.5';document.getElementById('nb').value='1';document.getElementById('ratio').value='0.5';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["两者恰好耗尽"],
  "ref": "A 0.5 mol、B 1 mol、计量比 0.5 时两者按计量比完全反应，应明确提示恰好耗尽，不能误报某一方过量。"
},
{
  "slug": "chemical/reaction-yield",
  "clicks": ["cur='scale';renderParams();document.getElementById('small').value='5';document.getElementById('times').value='10';document.getElementById('yield').value='75';document.getElementById('big').value='80';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["放大增益", "+5.0 个百分点"],
  "ref": "放大收率 80% 高于小试 75%，应显示放大增益并用百分点表述差值，不得写成相对提升 6.7%。"
},
{
  "slug": "chemical/analysis-cost-7",
  "clicks": ["document.getElementById('data').value='100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000 100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000';document.getElementById('budget').value='1';document.getElementById('topn').value='2';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["分项合计超出可表示范围", "合计为无穷大"],
  "ref": "两个各约 1e308 的合法金额逐项有限，但求和溢出为 Infinity；必须在汇总前拦截，不能输出 Infinity 合计与 NaN 占比。"
},
{
  "slug": "chemical/analysis-cost-7",
  "clicks": ["document.getElementById('data').value='100 abc 200';document.getElementById('budget').value='500';document.getElementById('topn').value='3';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["以下分项不是有效金额", "#2「abc」"],
  "ref": "逐 token 解析金额，abc 必须定位到第 2 项并停止汇总；旧实现 parseFloat 会把 abc 吞成 0 继续计算。"
},
{
  "slug": "chemical/analysis-cost-7",
  "clicks": ["document.getElementById('data').value='0 0';document.getElementById('budget').value='500';document.getElementById('topn').value='3';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["占比与前 N 大项累计占比无定义"],
  "ref": "总额为 0 时占比无定义，应明确提示而不是输出 0% 或 NaN%。"
},
{
  "slug": "chemical/miaomu-guige-zhiliang-yanshou-biaozhun",
  "clicks": ["document.getElementById('v0').value='100';document.getElementById('v1').value='200';document.getElementById('v2').value='200';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["不能超过抽检总株数"],
  "ref": "合格/规格符合株数不得超过抽检总株数，越界应停止计算。"
},
{
  "slug": "chemical/convert-density-crude",
  "clicks": ["document.getElementById('unit').value='api';document.getElementById('val').value='5';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["超重质原油"],
  "ref": "API 5 低于 10，应归为超重质；旧实现一律落入重质，参考表又只写 10–22.3，导致分类与高亮矛盾。"
},
{
  "slug": "chemical/convert-density-crude",
  "clicks": ["document.getElementById('unit').value='api';document.getElementById('val').value='101';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["超出常规分类范围（API&gt;100", "请核对输入"],
  "ref": "API>100 超出常见原油范围，应提示核对输入，不能仍标轻质。"
},
{
  "slug": "chemical/calc-pipeline-pressure-drop",
  "clicks": ["document.getElementById('v5').value='';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["粗糙度 ε 须为 ≥0"],
  "ref": "粗糙度留空应拒绝计算而不是默认 0；0 本身合法（光滑管）。"
},
{
  "slug": "chemical/calc-pipeline-pressure-drop",
  "inputs": { "v0": "200", "v1": "100", "v2": "1.5", "v3": "1000", "v4": "0.001", "v5": "-1" },
  "expect": ["粗糙度 ε 须为 ≥0"],
  "ref": "粗糙度 -1 为非法负输入：主结果拒绝并提示，且共享历史 extras 由 __pdpValid 门控不写入该无效记录。默认 v5=0.045 不命中。"
},
{
  "slug": "chemical/calc-pipeline-pressure-drop",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/calc-pipeline-pressure-drop.html','utf8');var ok=h.indexOf('window.__pdpValid=false')>=0&&h.indexOf('if(!window.__pdpValid) return;')>=0;document.getElementById('__tbProbe').textContent='PDPVALID '+(ok?'OK':'BAD');"],
  "expect": ["PDPVALID OK"],
  "ref": "无效输入（含负/空粗糙度）置 __pdpValid=false，共享历史 extras 直接返回，不把错误提示记录为通过；有效计算后置 true。"
},
{
  "slug": "chemical/convert-capacity-tank",
  "clicks": ["document.getElementById('type').value='hcyl';document.getElementById('d').value='2';document.getElementById('L').value='8';document.getElementById('h').value='1';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["当前液位附近每米液深增量", "27.7"],
  "ref": "卧罐 h=1m、R=1m、L=8m 时局部增量 2L√(2Rh−h²)=16√3≈27.7 L/m，应与满罐平均 12.6 L/m 分开显示。"
},
{
  "slug": "chemical/checker-15",
  "clicks": ["var src=__tbFs.readFileSync(process.cwd()+'/tools/chemical/checker-15.html','utf8');var ok=src.indexOf('\"lo\":null,\"hi\":60')>=0&&src.indexOf('不合格')>=0;document.getElementById('__tbProbe').textContent=ok?'REF-OK':'REF-BAD'"],
  "expect": ["REF-OK"],
  "ref": "质量标尺必须有 <60 不合格档，低分不能被标成合格。"
},
{
  "slug": "chemical/detector-39",
  "clicks": ["document.getElementById('threshold').value='';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["未判定：请填写 0–100% 的合格阈值", "缺少有效阈值时只展示计算纯度"],
  "ref": "阈值留空时只显示纯度，不得输出合格/不合格结论。"
},
{
  "slug": "chemical/detector-211",
  "clicks": ["document.getElementById('t1').value='';document.getElementById('t2').value='';document.getElementById('t3').value='';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerHTML"],
  "expect": ["无法综合判定", "空白与 0 不同"],
  "ref": "三项参考线留空时应停止综合判定，并说明空白不等于 0。"
},
{
  "slug": "chemical/molar-mass",
  "clicks": ["document.getElementById('formula').value='CuSO4·5(H2O)';document.getElementById('mass').value='249.685';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["249.682 g/mol", "O × 9", "H × 10"],
  "ref": "括号水合物 CuSO4·5(H2O)：括号内 H2O 须乘前缀 5 ⇒ Cu1 S1 O9 H10，摩尔质量 249.682 g/mol；旧解析器把括号组分直接累加到全局、未乘 5 ⇒ 误计 O5 H2。"
},
{
  "slug": "chemical/molar-mass",
  "clicks": ["document.getElementById('formula').value='H2O··5H2O';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["连接点后缺少化学式"],
  "ref": "连续两个连接点（空组分）必须判为格式错误；旧解析器空部分静默跳过、不报错。"
},
{
  "slug": "chemical/molar-mass",
  "clicks": ["document.getElementById('formula').value='H2O·0H2O';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerHTML"],
  "expect": ["前缀系数必须为正整数"],
  "ref": "前缀系数 0 不允许当作 1；旧 readNum()||1 把 0  silently 变成 1，非法式被接受。"
},
{
  "slug": "chemical/solution-concentration",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/solution-concentration.html','utf8');var ok=h.indexOf('!rec.__tbMode || !MODES[rec.__tbMode]')>=0&&h.indexOf('缺少计算模式信息')>=0;document.getElementById('__tbProbe').textContent='SOLMODE '+(ok?'OK':'BAD');"],
  "expect": ["SOLMODE OK"],
  "ref": "旧历史记录缺 __tbMode 时不得回填字段并按当前模式计算：先判模式缺失并在结果区提示，跳过还原与 calc；否则质量分数旧记录回填到摩尔浓度模式无法重现原结果。源码守卫断言缺失分支与提示文案存在。"
},
{
  "slug": "chemical/solution-concentration",
  "inputs": { "c1": "2", "v1": "100", "c2": "3" },
  "clicks": ["cur='dilute';renderParams();calc()"],
  "expect": ["目标浓度高于原浓度，不能用加溶剂的方式稀释"],
  "ref": "稀释目标浓度高于原浓度时清空旧结果并提示原因，不残留上一次定容体积/加水量。c2=3>c1=2，若沿用旧结果会出现错误加水方案。"
},
{
  "slug": "chemical/solution-concentration",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/solution-concentration.html','utf8');var ok=h.indexOf(\"addEventListener('input', function(){\")>=0&&h.indexOf('__markStale')>=0&&h.indexOf(\"dataset.calculated='1'\")>=0;document.getElementById('__tbProbe').textContent='STALE '+(ok?'OK':'BAD');"],
  "expect": ["STALE OK"],
  "ref": "参数修改后须把上一次结果标记待更新：renderParams 给每个输入挂 input 监听调 __markStale，成功分支置 calculated=1，失败/切模式/无效稀释清标志。源码守卫断言监听与标志存在。"
},
{
  "slug": "chemical/solution-concentration",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/solution-concentration.html','utf8');var ok=h.indexOf('volume fraction is not supported')>=0&&h.indexOf('volume fraction and ppm')<0;document.getElementById('__tbProbe').textContent='DESC '+(ok?'OK':'BAD');"],
  "expect": ["DESC OK"],
  "ref": "英文搜索描述不得宣称支持体积分数换算：实际仅有摩尔浓度、质量分数、ppm/ppb、稀释四模式；desc-en 明确体积分数不支持，且无旧的「volume fraction and ppm」并列说法。"
},
{
  "slug": "chemical/detector-composition",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/detector-composition.html','utf8');var ok=h.indexOf('三项全合格方可用于验收')<0&&h.indexOf('标准值依据相关国家')<0&&h.indexOf('自设演示参考线')>=0&&h.indexOf('示例参考线')>=0;document.getElementById('__tbProbe').textContent='DEMOTHRESH2 '+(ok?'OK':'BAD');"],
  "expect": ["DEMOTHRESH2 OK"],
  "ref": "固定 95/99/90 阈值不得表述为国家/行业标准验收依据：深度解析与注意事项须标明为自设演示参考线、未对应具体材料/项目/条款；旧「三项全合格方可用于验收」「标准值依据相关国家/行业标准」表述移除。"
},
{
  "slug": "chemical/molar-mass",
  "clicks": ["var c=parseFormula('Ca((OH)2)2');document.getElementById('__tbProbe').textContent='NESTED '+(c.Ca===1&&c.O===4&&c.H===4?'OK':'BAD');"],
  "expect": ["NESTED OK"],
  "ref": "嵌套括号 Ca((OH)2)2：外层倍数 2 须作用于内层 OH 组 ⇒ Ca1 O4 H4；旧解析器内层直接累计到全局、外层读到空组成，只得 O2 H2。"
},
{
  "slug": "chemical/molar-mass",
  "clicks": ["var c=parseFormula('Cu2(OH)2CO3');document.getElementById('__tbProbe').textContent='BRACELEM '+(c.Cu===2&&c.O===5&&c.H===2&&c.C===1?'OK':'BAD');"],
  "expect": ["BRACELEM OK"],
  "ref": "括号后紧跟元素/下标：Cu2(OH)2CO3 须正确解析为 Cu2 O5 H2 C1，括号倍数与括号后 C、O 不得被跳过。"
}  ,
  { slug:"chemical/calc-pipeline-pressure-drop", inputs:{v0:"200",v1:"100",v2:"1.5",v3:"1000",v4:"0.001",v5:"0.05"}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/calc-pipeline-pressure-drop.html','utf8');var ok=h.indexOf('过渡区结果仅作工程参考')>=0&&h.indexOf('Re≥2300（含 2300≤Re&lt;4000 过渡区）')>=0;document.getElementById('__tbProbe').textContent='PDPTRANS '+(ok?'OK':'BAD');"], expect:["PDPTRANS OK"], ref:"公式说明只列 Re<2300 层流、Re<4000 过渡区，但计算分支对 Re≥2300 统一切 Haaland；需明确过渡区也按 Haaland 估算且仅供工程参考。旧说明缺此边界，修复后命中。" },
  { slug:"chemical/calc-pipeline-pressure-drop", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/calc-pipeline-pressure-drop.html','utf8');var ok=h.indexOf('Math.pow(rel/3.7,1.11)')>=0;document.getElementById('__tbProbe').textContent='PDPHAAL '+(ok?'OK':'BAD');"], expect:["PDPHAAL OK"], ref:"Haaland 粗糙度相对项须取 1.11 次幂，不能直接与 6.9/Re 相加。" },

  { slug: "chemical/miaomu-guige-zhiliang-yanshou-biaozhun", inputs: { v0:"100", v1:"100", v2:"0", w1:"100", w2:"0", t1:"95", t2:"80" }, expect: ["100.0","0.0","100.0","优良（按当前阈值）"], ref: "第371批：权重可配置为 100:0，综合得分取合格率 100.0，按阈值 95 判优良。" },
  { slug: "chemical/miaomu-guige-zhiliang-yanshou-biaozhun", inputs: { v0:"100", v1:"80", v2:"80", w1:"100", w2:"0", t1:"90", t2:"80" }, expect: ["80.0","合格（按当前阈值）"], ref: "第371批：权重 100:0 时得分 80.0，落在 80–90 区间判合格，不误判优良。" },
  { slug: "chemical/miaomu-guige-zhiliang-yanshou-biaozhun", inputs: { v0:"100", v1:"92", v2:"88", w1:"0", w2:"0", t1:"90", t2:"80" }, expect: ["权重须为非负数且合计大于 0"], ref: "第371批：权重合计为 0 须拒绝，不得回落默认 50/50 出分。" },
  { slug: "chemical/miaomu-guige-zhiliang-yanshou-biaozhun", inputs: { v0:"100", v1:"92", v2:"88", w1:"50", w2:"50", t1:"70", t2:"80" }, expect: ["优良阈值不低于合格阈值"], ref: "第371批：优良阈值低于合格阈值属矛盾配置，须提示并阻断计算。" },
  { slug: "chemical/miaomu-guige-zhiliang-yanshou-biaozhun", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/miaomu-guige-zhiliang-yanshou-biaozhun.html','utf8');var ok=h.indexOf('按地径/胸径与苗高判定苗木所属等级')<0&&h.indexOf('判定为Ⅱ级苗')<0&&h.indexOf('不输入地径、苗高、冠幅')>=0&&h.indexOf('输入抽检总株数、合格株数与规格符合株数')>=0;document.getElementById('__tbProbe').textContent='MIAOMUDESC '+((ok)?'OK':'BAD');"], expect:["MIAOMUDESC OK"], ref:"深度解析与简介只描述实际能力（三项株数→两项比率+加权得分），不得再声称输入胸径/苗高/冠幅并判定Ⅱ级苗；正式验收免责声明保留。" },
{ slug:"chemical/mixture-ratio", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/chemical/mixture-ratio.html','utf8');var ok=h.indexOf('理想体积差')>=0&&h.indexOf('定容')>=0&&h.indexOf('加水量 = 终体积')<0;document.getElementById('result').textContent='MIXVOL '+(ok?'OK':'BAD');"], expect:["MIXVOL OK"], ref:"酒精降度差值统一标为理想体积差，说明体积可加假设与混合收缩，实际需定容。" },
{ slug:"chemical/convert-capacity-tank", clicks:["globalThis.TBKit={util:{isEn:function(){return false;}},chart:{line:function(host,opts){window.__capCurve=opts;host.innerHTML='<svg><path d=\"M0 0 L10 10\"></path></svg>';}}};document.getElementById('type').value='hcyl';document.getElementById('mode').value='level';document.getElementById('d').value='2.4';document.getElementById('L').value='8';document.getElementById('h').value='1.2';calc();var c=document.getElementById('convert_capacity_tankChart');var opt=window.__capCurve||{};var ok=!!opt.title&&opt.title.indexOf('液位—容积曲线')>=0&&c.innerHTML.indexOf('svg')>=0&&opt.series&&opt.series[0].data.length===25&&opt.series[0].data[24]>opt.series[0].data[12];document.getElementById('h').value='9';calc();var cleared=document.getElementById('convert_capacity_tankChart').innerHTML.trim()==='';document.getElementById('__tbProbe').textContent='TANKCURVE '+((ok&&cleared)?'OK':'BAD title='+(opt.title||'')+' cleared='+cleared);"], expect:["TANKCURVE OK"], ref:"卧式罐结果区须展示液位—容积曲线（几何 SVG），而不是历史有效性趋势；液位越界时同步清空曲线。" },
{ slug:"chemical/convert-capacity-tank", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/convert-capacity-tank.html','utf8');var ok=h.indexOf('Geometry Notes')>=0&&h.indexOf('Scope / Notes')>=0&&h.indexOf('Standard References')<0&&h.indexOf('Source / Standard')<0;document.getElementById('__tbProbe').textContent='TANKEN '+(ok?'OK':'BAD');"], expect:["TANKEN OK"], ref:"参考表标题/列名中英文统一为几何公式与适用范围，不暗示引用外部标准条款。" },
{ slug:"chemical/reaction-yield", clicks:["cur='yield';renderParams();document.getElementById('theo').value='10';document.getElementById('actual').value='';calc();var ok1=document.getElementById('result').innerHTML.indexOf('请填写实际产量')>=0;document.getElementById('theo').value='';document.getElementById('actual').value='0';calc();var ok2=document.getElementById('result').innerHTML.indexOf('请填写理论产量')>=0;document.getElementById('__tbProbe').textContent='RYERR '+(ok1&&ok2?'OK':'BAD '+ok1+'/'+ok2);"], expect:["RYERR OK"], ref:"理论产量缺失与实际产量缺失必须分别指出具体字段，不能合并成同一条泛化提示。" },
{ slug:"chemical/calc-pipeline-pressure-drop", clicks:["['calc_pipeline_pressure_dropTable','calc_pipeline_pressure_dropChart','calc_pipeline_pressure_dropDiff'].forEach(function(id){document.getElementById(id).innerHTML='<span>old</span>';});document.getElementById('v0').value='200';document.getElementById('v1').value='100';document.getElementById('v2').value='1.5';document.getElementById('v3').value='1000';document.getElementById('v4').value='0.001';document.getElementById('v5').value='-1';calc();var t=['calc_pipeline_pressure_dropTable','calc_pipeline_pressure_dropChart','calc_pipeline_pressure_dropDiff'].every(function(id){return document.getElementById(id).innerHTML.trim()==='';});var ok=t&&window.__pdpValid===false;document.getElementById('__tbProbe').textContent='PDPCLEAR '+(ok?'OK':'BAD t='+t+' valid='+window.__pdpValid);"], expect:["PDPCLEAR OK"], ref:"先合法计算生成派生表/图，再把粗糙度改为 -1：计算须置无效并清空旧附表、对比与图表，不得残留与当前输入不符的派生结果。" },
{ slug:"chemical/detector-composition", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/detector-composition.html','utf8');var ok=h.indexOf('三项全合格')<0&&h.indexOf('检测判定</button>')<0&&h.indexOf('结果对照</button>')>=0&&h.indexOf('不代表产品合格或验收')>=0;document.getElementById('__tbProbe').textContent='COMPOSE2 '+(ok?'OK':'BAD');"], expect:["COMPOSE2 OK"], ref:"成分对照页不得残留‘三项全合格→合格’及‘检测判定’按钮等检测/验收承诺，须统一为输入结果与自设参考线对照。" },
{ slug:"chemical/detector-composition", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chemical/detector-composition.html','utf8');var ok=h.indexOf('does not test samples')>=0&&h.indexOf('does not certify standards compliance')>=0;document.getElementById('__tbProbe').textContent='COMPOSEEN '+(ok?'OK':'BAD');"], expect:["COMPOSEEN OK"], ref:"英文摘要/OG 说明仅为输入结果对照，明确不检测样品、不判定标准符合性，无残留检测服务承诺。" },
{ slug:"chemical/detector-composition", clicks:["document.getElementById('v1').value='150';calc();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='COMPOVER '+(t.indexOf('无法综合判定')>=0?'OK':'BAD:'+t.slice(0,80));"], expect:["COMPOVER OK"], ref:"成分率 >100% 属越界，必须停止综合判定；空白/0 含义区分。" },
{ slug: "chemical/detector-211", clicks: ["var fs=globalThis.__tbFs,root=process.cwd();var h=fs.readFileSync(root+'/tools/chemical/detector-211.html','utf8'),j=fs.readFileSync(root+'/tools/chemical/detector-213.html','utf8');var ok=h.indexOf('judging pass/fail per standards')<0&&j.indexOf('judging whether product quality is qualified')<0&&h.indexOf('user-set reference lines for a self-check')>=0&&j.indexOf('user-set reference lines for a self-check')>=0;document.getElementById('__tbProbe').textContent='CHEMMETA '+(ok?'OK':'BAD');"], expect: ["CHEMMETA OK"], ref: "detector-211/213 英文描述须与实际能力一致：对照用户自设参考线做自检、不检测样品、不替代标准验收；不得再宣称按 GB/T 判定合格。" },
{"slug":"chemical/reaction-yield","clicks":["cur='limiting';renderParams();document.getElementById('na').value='1e-10';document.getElementById('nb').value='1';document.getElementById('ratio').value='1e-12';calc();var t=document.getElementById('result').innerHTML;var ok1=t.indexOf('两者恰好耗尽')<0&&t.indexOf('限制反应物')>=0&&t.indexOf('>B<')>=0;document.getElementById('nb').value='100';document.getElementById('ratio').value='1e-12';calc();var t2=document.getElementById('result').innerHTML;var ok2=t2.indexOf('两者恰好耗尽')>=0;document.getElementById('__tbProbe').textContent='RYTOL '+(ok1&&ok2?'OK':'BAD '+ok1+'/'+ok2);"],"expect":["RYTOL OK"],"ref":"复核失败：等量判定由绝对容差 1e-9*max(1,|r|) 改为相对容差 1e-12*max(|A/B|,|r|,MIN_VALUE)，避免把 1e-10 与 1e-12 量级比误判为恰好耗尽；等比例仍判两者耗尽。"}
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

  console.log("==== chemical calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
