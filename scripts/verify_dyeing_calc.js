#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
// 第十九批（dyeing）弱用例去默认化：11 例原 expect 为「暂无计算记录」——该串来自 historyBox，
// harness 无 localStorage 时恒显示，与输入完全无关（注入失败也 PASS，纯逃生项）；2 例为 select 值回显。
// 全部改为「非默认输入 + Python 独立复算 expect」，逐例断言由注入值派生的计算结果。
const CASES = [
{
  "slug": "dyeing/assessor-color-diff",
  "inputs": {
    "L1": "30",
    "a1": "10",
    "b1": "5",
    "L2": "36",
    "a2": "14",
    "b2": "8",
    "l": "1",
    "c": "1",
    "tol": "1.0"
  },
  "expect": [
    "CMC(1:1) 色差： 8.290",
    "ΔL 6.000 批次偏亮",
    "判定： 超差-明显"
  ],
  "ref": "默认 50/20/10→51/21.5/9、l=2/c=1 → dE≈1.06 判「可接受」。独立复算（CMC l:c=1:1）：C1=√125=11.1803、C2=√260=16.1245、dC=4.9442、dH=0.7451、Cab=13.6524、G=0.6373、h1=26.565°→T=0.7178、SL=0.80369、SC=1.37688、SH=2.31392 → dE=√((6/0.80369)²+(4.9442/1.37688)²+(0.7451/2.31392)²)=8.290；8.290>tol×2=2 → 超差-明显。"
},
{
  "slug": "dyeing/assessor-color-diff",
  "inputs": { "L1": "30", "a1": "10", "b1": "5", "L2": "36", "a2": "14", "b2": "8", "l": "-2", "c": "1", "tol": "1.0" },
  "expect": ["权重 l 与彩度权重 c 必须为正数"],
  "ref": "批次9：负权重旧实现平方后与正权重同结果并显示 CMC(-2:1) 参与判定；现阻断 l/c≤0。"
},
{
  "slug": "dyeing/assessor-color-diff",
  "inputs": { "L1": "30", "a1": "10", "b1": "5", "L2": "36", "a2": "14", "b2": "8", "l": "1", "c": "1", "tol": "-1" },
  "expect": ["阈值 ΔE 必须为正数"],
  "ref": "批次9：负容差旧实现无范围错误；现阻断 tol≤0，无效态清空主结果与明细、不写历史/导出/复制快照。"
},
{
  "slug": "dyeing/bumianphtiaojie",
  "inputs": {
    "cur": "5.5",
    "target": "8.5",
    "w": "300",
    "agent": "auto"
  },
  "expect": [
    "升 pH",
    "2700.0 g 调节剂用量",
    "9.00 g/kg 单位用量",
    "目标 pH 评估： 偏离",
    "ΔpH = +3.00"
  ],
  "ref": "默认 cur=9.5/target=7.0/w=500 → ΔpH=-2.5 需降 pH、冰醋酸、2500.0 g。独立复算：ΔpH=7.5-5.5=+2.00>0 → 升 pH 用纯碱，系数 3 g/(kg·pH)，用量=300×2.00×3=1800.0 g，单位用量=1800/300=6.00 g/kg；target 7.5 落在 [6.5,7.5] → 理想。（agent 必须保持 auto：选 acid 会触发方向不符的自动切换警告分支，不输出数值卡。）"
},
{
  "slug": "dyeing/bumianphtiaojie",
  "inputs": { "cur": "7.0", "target": "7.0", "w": "300", "agent": "auto" },
  "expect": ["无需加酸或碱调节剂"],
  "ref": "批次8：零差值旧实现按升 pH 推纯碱、用量零；现明确已是目标 pH，不推荐药剂、不给用量结论。"
},
{
  "slug": "dyeing/bumianphtiaojie",
  "inputs": { "cur": "9.5", "target": "7.0", "w": "500", "agent": "alkali" },
  "expect": ["已按冰醋酸计算", "冰醋酸"],
  "ref": "批次8：方向相反却选纯碱，旧实现警告被结果区覆盖；现警告与数值结果并存，且按冰醋酸计算。"
},
{
  "slug": "dyeing/calc-65",
  "inputs": {
    "c0": "4.00",
    "c1": "0.40",
    "cw": "0.20"
  },
  "expect": [
    "90.00% 上染率 E%",
    "85.00% 固色率 F%",
    "5.00% 未固着染料",
    "上染率评级： 优秀",
    "固色率评级： 优秀"
  ],
  "ref": "默认 2.50/0.75/0.15 → E=70.00%、F=64.00%、未固着 6.00%（良好/一般）。独立复算：E=(4.00-0.40)/4.00×100=90.00%，F=(4.00-0.40-0.20)/4.00×100=85.00%，未固着=5.00%；grade(90)=优秀(≥85)、grade(85)=优秀。"
},
{
  "slug": "dyeing/calc-65",
  "inputs": { "c0": "4.00", "c1": "0.40", "cw": "0" },
  "expect": ["缺皂洗残液数据", "90.00%"],
  "ref": "批次9：未测皂洗残液时旧实现按 Cw=0 给确定固色率；现按缺数据处理，只出上染率，固色率/未固着量标记不可算，不按 0 残液估读。"
},
{
  "slug": "dyeing/calc-dosage-2",
  "inputs": {
    "w": "350",
    "c": "4.0",
    "lr": "15"
  },
  "expect": [
    "14000.00 g 染料用量",
    "14.0000 kg 染料用量(kg)",
    "5250.0 L 染液总量",
    "2.6667 g/L 染液浓度",
    "350.0 kg 织物按 4.00% o.w.f 计"
  ],
  "ref": "默认 200/2.5/10 → 5000.00 g / 5.0000 kg / 2000.0 L / 2.5000 g/L。独立复算：染料=350×4.0/100=14.0000 kg=14000.00 g；染液=350×15=5250.0 L；浓度=14000/5250=2.6667 g/L。"
},
{
  "slug": "dyeing/color-diff",
  "inputs": {
    "pu": "88",
    "de": "3.5",
    "fabric": "polyester"
  },
  "expect": [
    "88.0% 轧余率",
    "3.50 色差 ΔE",
    "轧余率评估： 异常",
    "色差评估： 一般",
    "综合判定： 需调整",
    "涤纶织物轧余率参考范围 40%～55%"
  ],
  "ref": "默认 70/1.5/cotton → 合理/良好/合格。独立复算：puRange(polyester)=[40,55]，88>55+15=70 → 异常；deGrade(3.5)=一般（3≤de<4）；pass=异常≠合理 → 需调整。末项断言随 fabric 变化的参考区间，非回显。"
},
{
  "slug": "dyeing/color-diff",
  "inputs": { "pu": "70", "de": "2.999", "fabric": "cotton" },
  "expect": ["2.999 色差 ΔE", "综合判定： 合格"],
  "ref": "复核失败：ΔE=2.999 原固定两位显示 3.00 却判可接受/合格，表面读数与 ΔE<3 矛盾；现阈值 ±0.01 内保留三位，显示 2.999 与判定同源。"
},
{
  "slug": "dyeing/color-diff",
  "inputs": { "pu": "70", "de": "3.001", "fabric": "cotton" },
  "expect": ["3.001 色差 ΔE", "综合判定： 需调整"],
  "ref": "复核失败：阈值另一侧 3.001 原显示 3.00 易误读为临界合格；现保留三位并判需调整。"
},
{
  "slug": "dyeing/colorfast-1",
  "inputs": {
    "wash": "2",
    "rub": "3",
    "light": "2.5"
  },
  "expect": [
    "2.50 综合色牢度(级)",
    "最低项(耐洗)",
    "耐洗 2.0 不合格",
    "耐光 2.5 不合格",
    "最终判定： 不合格"
  ],
  "ref": "默认 4/3.5/4 → 3.85 级、最低 3.5(耐摩)、合格。独立复算：score=2×0.3+3×0.3+2.5×0.4=0.6+0.9+1.0=2.50；min=2.0 → 最低项「耐洗」；pass=(2.50≥3 && 2.0≥3)=false → 不合格；grade(2)=不合格、grade(2.5)=不合格、grade(3)=合格。"
},
{
  "slug": "dyeing/ratio-21",
  "inputs": {
    "pigment": "8",
    "binder": "25",
    "cross": "3",
    "total": "800"
  },
  "expect": [
    "64.0 g 涂料 8.0%",
    "24.0 g 交联剂 3.0%",
    "16.0 g 增稠剂 2%",
    "496.0 g 水 62%",
    "配方合计 100%（800g）"
  ],
  "ref": "默认 5/20/2/1000 → 涂料 50.0 g / 交联剂 20.0 g / 增稠剂 20.0 g / 水 710.0 g。独立复算：增稠剂固定 2%，sum=8+25+3+2=38 → 水=62；涂料=800×8/100=64.0 g、交联剂=800×3/100=24.0 g、增稠剂=800×2/100=16.0 g、水=800×62/100=496.0 g。**注意黏合剂=800×25/100=200.0 g 与默认 1000×20/100 相同，属撞串，不可作 expect。**"
},
{
  "slug": "dyeing/ratio-21",
  "inputs": { "pigment": "80", "binder": "20", "cross": "2", "total": "1000" },
  "expect": ["主料比例合计超过 100%"],
  "ref": "批次1：主料+增稠=104%>100，旧实现仍生成合计 1040g 的矛盾称量并可复制；现阻断生成、清空当前快照，不写历史。"
  },
  {
  "slug": "dyeing/ratio-21",
  "inputs": { "pigment": "5", "binder": "-3", "cross": "2", "total": "1000" },
  "expect": ["比例不能为负，配方总量须大于 0"],
  "ref": "批次1：负比例旧实现保留旧 lastResult 仍可复制；现无效态清空快照，复制/导出不得沿用旧结论。"
  },
  {
  "slug": "dyeing/ratio-21",
  "inputs": { "pigment": "5", "binder": "20", "cross": "2", "total": "0.1" },
  "expect": ["5.0 mg", "20.0 mg", "交联剂 2.0 mg", "71.0 mg", "100.0mg"],
  "ref": "批次2：总量 0.1 g 时旧实现总量显 0 g、非零组分显 0.0 g；现按数量级换算 mg，非零量不得显示为精确零。独立复算：涂料 0.005 g=5.0 mg、黏合剂 0.020 g=20.0 mg、交联剂 0.002 g=2.0 mg、增稠剂 0.002 g=2.0 mg、水 0.071 g=71.0 mg，合计 100.0 mg。"
  },
  {
  "slug": "dyeing/ratio-9",
  "inputs": {
    "lr": "8",
    "w": "250",
    "c": "2",
    "salt": "40"
  },
  "expect": [
    "2000.0 L 染液总量 5000.0 g 染料用量",
    "80000 g 元明粉用量",
    "2.500 g/L 染液浓度",
    "250 kg 织物，浴比 1:8"
  ],
  "ref": "默认 10/500/3/30 → 5000.0 L / 15000.0 g / 150000 g / 3.000 g/L。独立复算：染液=250×8=2000.0 L；染料=250×2×10=5000.0 g；元明粉=2000×40=80000 g；浓度=5000/2000=2.500 g/L。**防复发（长数字后缀吞短串）**：原写「5000.0 g 染料用量」被默认态的「15000.0 g 染料用量」包含（15000.0 的后 6 位正是 5000.0）→ 回退默认仍 PASS。故把染液量与染料量合并为一条跨格连续串「2000.0 L 染液总量 5000.0 g 染料用量」，默认态无此连续串。"
},
{
  "slug": "dyeing/shuixixiaolvjisuan",
  "inputs": {
    "temp": "150",
    "n": "5",
    "vol": "400",
    "w": "10"
  },
  "expect": [
    "99.70% 水洗总效率",
    "68.8% 单次去除率",
    "0.30% 残余率",
    "2000 L 总用水量",
    "效率评级： 优秀"
  ],
  "ref": "默认 95/4/50/100 → r=0.3224、eff=78.92%、残余 21.08%、总水 200 L、**不足**。独立复算：tempFactor=0.5+(150-60)/100×0.4=0.86；ratio=400/10=40 → ratioFactor=min(0.95, 0.5+40/40×0.3)=0.80；r=0.86×0.80=0.688；residual=(1-0.688)^5=0.0029564 → eff=99.70%、残余 0.30%；总水=400×5=2000 L；99.70≥98 → 优秀。**防复发（等级词撞车）**：原选 70/6/200/50 得 eff=86.77%，与默认 78.92% **同为「不足」评级**，断言等级词即逃生项；必须让评级跨档（本例拉到「优秀」）才可断言等级词。"
},
{
  "slug": "dyeing/shumayinhuacanshu",
  "inputs": {
    "dpi": "1500",
    "area": "25",
    "cover": "40",
    "ink": "pigment"
  },
  "expect": [
    "100.0 g 墨水用量",
    "90.9 mL 墨水体积",
    "0.0169 mm 墨滴间距",
    "348751 墨滴数/cm²",
    "精度评级： 高精",
    "颜料墨水打印，覆盖率 40%"
  ],
  "ref": "默认 720/10/60/reactive → 90.0 g / 81.8 mL / 0.0353 mm / 80352 / **标准** / 活性墨水。独立复算：dropSpace=25.4/1500=0.016933→0.0169 mm；dropsPerCm²=(1500/2.54)²=348751；颜料墨水 g=10 → unitG=10×0.40=4.0；totalG=25×4.0=100.0 g；totalML=100.0/1.1=90.9 mL；dpiGrade(1500)=高精（≥1440）。**防复发（等级词撞车）**：原选 dpi=1200 得「标准」，与默认 720 **同为「标准」档**（720≤dpi<1440），断言等级词即逃生项；须跨到 1440 以上才可用「高精」作锚。"
},
{
  "slug": "dyeing/temp-time-humidity-1",
  "inputs": {
    "temp": "92",
    "hum": "88",
    "time": "14",
    "process": "vat"
  },
  "expect": [
    "92.0℃ 汽蒸温度",
    "88% 蒸汽湿度",
    "14.0min 汽蒸时间",
    "温度评估： 异常",
    "湿度评估： 不足",
    "时间评估： 偏长",
    "综合判定： 需调整",
    "还原染料汽蒸参考：温度 100～105℃、湿度≥95%、时间 8～12min"
  ],
  "ref": "默认 102/97/8/reactive → 达标/达标/合适/达标。独立复算：std(vat) → 温度区间 [100,105]、时间区间 [8,12]；92<100-2=98 → 异常；88<90 → 不足；14>12 → 偏长；pass=false → 需调整。末项断言随 process 变化的参考区间（vat 为 8～12min，reactive 为 6～10min），非回显。"
},
{
  "slug": "dyeing/temp-time-humidity-1",
  "inputs": { "temp": "102", "hum": "150", "time": "8", "process": "reactive" },
  "expect": ["超过 100% 不是合法湿度值"],
  "ref": "批次4：湿度 >100% 旧实现按 ≥95 判达标；现阻断并提示合法范围 0–100%，无效态不写历史、不出导出/复制结论。"
},
{
  "slug": "dyeing/tester-9",
  "inputs": {
    "A": "500000",
    "B": "150",
    "bug": "白色念珠菌 ATCC 10231",
    "time": "6"
  },
  "expect": [
    "抑菌率： 99.97%",
    "抗菌活性值 R = log(A)−log(B) = 3.52",
    "A（0h对照） 500,000 CFU/mL",
    "B（6h试样） 150 CFU/mL",
    "判定： 抗菌强效"
  ],
  "ref": "原 expect「白念」是 select 值回显（注入成功/失败都命中，属逃生项）。默认 A=200000/B=500 → 99.75%、R=2.60、高抑菌率。独立复算：rate=(500000-150)/500000×100=99.97%；R=log10(500000)-log10(150)=5.69897-2.17609=3.52；99.97≥99.9 → 抗菌强效。**不可断言 C 行**：C 默认空串，注入空即等于默认。"
},
{
  "slug": "dyeing/tester-9",
  "inputs": { "A": "", "B": "500" },
  "expect": ["请输入有效的活菌数"],
  "ref": "批次3：先有有效结果再清空 A，旧实现错误分支只替换结果文本、残留旧等级标尺；现无效态清空快照与标尺，导出/历史不得沿用旧结论。"
},
{
  "slug": "dyeing/time-35",
  "inputs": {
    "fabric": "polyester",
    "dye": "disperse",
    "depth": "light"
  },
  "expect": [
    "18～28 蒸化时间 (min)",
    "23 推荐中值 (min)",
    "涤纶织物 + 分散染料（浅色）建议在饱和蒸汽 100～105℃、湿度≥95% 条件下蒸化 18～28 分钟"
  ],
  "ref": "原 expect「viscose」是 select 值回显（逃生项）。默认 cotton/reactive/medium → 7～10 min、中值 9。独立复算：baseTime(disperse,polyester)=[20,30]；depthAdj(light)=[max(3,20-2), 30-2]=[18,28]；mid=(18+28)/2=23。组合文案由三个 select 共同决定，非单值回显。"
},
{
  "slug": "dyeing/time-35",
  "inputs": { "fabric": "cotton", "dye": "acid", "depth": "medium" },
  "expect": ["通常不采用"],
  "ref": "批次5：棉+酸性为不适用组合，页面须明确呈现不适用提示并写入 match=false 快照；导出/复制不得给出区间结论。"
},
{
  "slug": "dyeing/calc-dosage-2",
  "inputs": { "lr": "0" },
  "expect": ["浴比需大于 0"],
  "ref": "12-L9：浴比 0 时染液总量 0、浓度 0 g/L 仍输出完整结论；现在拒绝。默认浴比 10 合法不出现该文案。"
},
{
  "slug": "dyeing/calc-dosage-2",
  "inputs": { "w": "0", "c": "4.0", "lr": "15" },
  "expect": ["织物重量必须大于 0"],
  "ref": "批次9：织物 0、染料%>0 时染料量/染液量均 0、浓度按 0/0 显 0 g/L；现阻断，织物为 0 时用量与浓度均无法定义。"
},
{
    "slug": "dyeing/shuixixiaolvjisuan",
    "inputs": {"temp":"150","n":"5","vol":"0","w":"10"},
    "expect": ["水量与布重必须为正数"],
    "ref": "第865批：水量为 0 时旧实现仍用下限去除率给出正效率；现拒绝并清空结果。"
  },
  {
    "slug": "dyeing/shuixixiaolvjisuan",
    "inputs": {"temp":"150","n":"5","vol":"400","w":"0"},
    "expect": ["水量与布重必须为正数"],
    "ref": "第865批：布重为 0 时模型不适用，必须拒绝而不是给效率与评级。"
  },
  {
    "slug": "dyeing/shuixixiaolvjisuan",
    "inputs": {"temp":"150","n":"1.6","vol":"400","w":"10"},
    "expect": ["正整数"],
    "ref": "批次6：小数次数旧实现 Math.round 静默折算为 2；现要求 ≥1 正整数，小数阻断且不四舍五入，无效态不写历史/不出导出复制结论。"
  },
  {
    "slug": "dyeing/ratio-9",
    "inputs": {"lr":"10","w":"500","c":"-1","salt":"30"},
    "clicks": ["calc();document.getElementById('__tbProbe').textContent='R9V '+(lastResult===''?'OK':'BAD');"],
    "expect": ["R9V OK"],
    "ref": "负染料浓度拒绝态：旧实现不清空 lastResult，copyRes 仍复制上一次成功结果；现 calc 顶部重置，无效态复制被拦截。"
  },
  {
    "slug": "dyeing/ratio-9",
    "inputs": {"lr":"12","w":"400","c":"2.5","salt":"20"},
    "clicks": ["calc();var ok=lastResult.indexOf('染液量')>=0;document.getElementById('__tbProbe').textContent='R9VK '+(ok?'OK':'BAD');"],
    "expect": ["R9VK OK"],
    "ref": "合法输入 lastResult 非空，复制不受影响。"
  },
  {
    "slug": "dyeing/shumayinhuacanshu",
    "inputs": {"dpi":"600","area":"10","cover":"120"},
    "clicks": ["calc();document.getElementById('__tbProbe').textContent='SMPV '+(lastResult===''?'OK':'BAD');"],
    "expect": ["SMPV OK"],
    "ref": "覆盖率>100% 拒绝态：旧实现保留旧 lastResult 可复制；现重置。"
  },
  {
    "slug": "dyeing/shumayinhuacanshu",
    "inputs": {"dpi":"600","area":"10","cover":"60"},
    "clicks": ["calc();var ok=lastResult.indexOf('墨水用量')>=0;document.getElementById('__tbProbe').textContent='SMPVK '+(ok?'OK':'BAD');"],
    "expect": ["SMPVK OK"],
    "ref": "合法覆盖率 lastResult 非空，允许复制。"
  },
  {
    "slug": "dyeing/colorfast-1",
    "inputs": {"wash":"7","rub":"4","light":"4"},
    "clicks": ["calc();document.getElementById('__tbProbe').textContent='CFV '+(lastResult===''?'OK':'BAD');"],
    "expect": ["CFV OK"],
    "ref": "等级 7 越界拒绝态：旧实现不清空 lastResult 复制旧结论；现重置。"
  },
  {
    "slug": "dyeing/colorfast-1",
    "inputs": {"wash":"4","rub":"3","light":"4"},
    "clicks": ["calc();var ok=lastResult.indexOf('综合色牢度')>=0;document.getElementById('__tbProbe').textContent='CFVK '+(ok?'OK':'BAD');"],
    "expect": ["CFVK OK"],
    "ref": "合法等级 lastResult 非空，允许复制。"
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

  console.log("==== dyeing calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
