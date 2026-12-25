#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
globalThis.__tbRoot = process.cwd();
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "food-testing/acid-peroxide-titration",
  "inputs": {
    "acidV": "5.5",
    "acidC": "0.1000",
    "acidM": "3.00",
    "acidLimit": "3",
    "povV1": "12.50",
    "povV0": "0.20",
    "povC": "0.0020",
    "povM": "2.00",
    "povLimit": "0.25"
  },
  "expect": [
    "10.285"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/assessor-risk-6",
  "inputs": {
    "salmonella": "7",
    "staph": "100",
    "ecoli": "0",
    "listeria": "0",
    "vibrio": "0",
    "tvc": "5000"
  },
  "expect": [
    "检出(不得检出)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/coliform-mpn",
  "inputs": {
    "d1": "6",
    "d2": "2",
    "d3": "1",
    "inoc1": "0.1"
  },
  "expect": [
    "5-2-1"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/colony-count",
  "inputs": {
    "d1p1": "234",
    "d1p2": "168",
    "d2p1": "18",
    "d2p2": "22",
    "inoculum": "1"
  },
  "expect": [
    "2.0×10"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/convert-36",
  "inputs": {
    "metric": "av",
    "v": "8",
    "c": "0.1",
    "m": "10"
  },
  "expect": [
    "酸价 AV = 4.49 mg KOH/g"
  ],
  "ref": "去默认化：酸价 AV = V×c×56.1/m = 8×0.1×56.1/10 = 4.49 mg KOH/g。默认态 metric=av/V=5/c=0.1/m=10 ⇒ 2.81，不命中。"
},
{
  "slug": "food-testing/convert-36",
  "inputs": {
    "metric": "av",
    "v": "5",
    "c": "0.5",
    "m": "10"
  },
  "expect": [
    "酸价 AV = 14.03 mg KOH/g"
  ],
  "ref": "去默认化：AV = 5×0.5×56.1/10 = 14.03 mg KOH/g。默认态不命中。"
},
{
  "slug": "food-testing/convert-36",
  "inputs": {
    "metric": "pov",
    "v": "5",
    "c": "0.01",
    "m": "10"
  },
  "expect": [
    "过氧化值 POV = 5.00 meq/kg"
  ],
  "ref": "去默认化：POV = V×c×1000/m = 5×0.01×1000/10 = 5.00 meq/kg。默认态（AV）不命中。"
},
{
  "slug": "food-testing/detector-3",
  "inputs": {
    "da0": "3.5",
    "dat": "0.300"
  },
  "expect": [
    "对照偏高： ΔA0 = 3.500 > 0.8"
  ],
  "ref": "派生分支：空白对照吸光度 A0=3.5 > 0.8 上限 ⇒ 走「对照偏高」告警分支并输出格式化 ΔA0 = 3.500（默认 A0=0.5 走抑制率 40.0% 「可疑」分支）。⚠ 原 expect 3.500 为 A0 输入回显（零判别力）。默认态无该告警串，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "food-testing/elisa-conversion",
  "inputs": {
    "sampleOD": "3.65",
    "dilution": "1",
    "limit": "1.0"
  },
  "expect": [
    "202.78%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/fat-soxhlet",
  "inputs": {
    "sampleMass": "5",
    "moisture": "5.0",
    "flaskEmpty": "60.000",
    "flaskFat": "61.250",
    "theoretical": "0"
  },
  "expect": [
    "2631.5789%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/foreign-matter-density",
  "inputs": {
    "particleDensity": "11700",
    "diameter": "2.0",
    "fluidDensity": "1000",
    "viscosity": "0.001"
  },
  "expect": [
    "(23326.0000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/heavy-metal-migration",
  "inputs": {
    "conc": "3.05",
    "volume": "100",
    "area": "2",
    "foodVol": "1000",
    "sml": "0.01"
  },
  "expect": [
    "152.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/ingredient-sorter",
  "inputs": {
    "foodName": "",
    "ingredients": "小麦粉, 55\n水, 20\n白砂糖, 10\n植物油, 8\n酵母, 2\n食盐, 1\n食用香精, 0.5"
  },
  "clicks": ["document.getElementById('sortMode').value='asc';calc();"],
  "expect": [ "1 食用香精 0.5%", "7 小麦粉 55%" ],
  "ref": "配料排序 sortMode=asc：全部明确数值统一升序，0.5% 食用香精居首、55% 小麦粉居末；旧实现把主配料与小配料分组拼接，递增时仍主配料在前。"
},
{
  "slug": "food-testing/nitrite-colorimetric",
  "inputs": {
    "slope": "3.0185",
    "intercept": "0.002",
    "absorbance": "0.210",
    "weight": "5.0",
    "totalVol": "100",
    "testVol": "40",
    "colorVol": "50",
    "limit": "30"
  },
  "expect": [
    "亚硝酸盐含量 1.723"
  ],
  "ref": "独立复算：c=(0.210−0.002)/3.0185=0.0689 µg/mL ⇒×100/40 ⇒×50/5.0 ⇒ 1.723 mg/kg（限 30 ⇒ 合格）。⚠ 原 expect 3.0185 为斜率输入回显（零判别力）。默认参数下含量值不同，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "food-testing/nutrition-label-nrv",
  "inputs": {
    "foodName": "示例食品",
    "servingSize": "150",
    "energy": "800",
    "protein": "5",
    "fat": "10",
    "satFat": "3",
    "carbs": "60",
    "sugar": "15",
    "sodium": "200",
    "fiber": "0",
    "calcium": "0",
    "iron": "0",
    "vitA": "0",
    "vitC": "0"
  },
  "expect": [
    "150"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "food-testing/pesticide-residue-test",
  "inputs": {
    "dA0": "3.5",
    "dA": "0.450"
  },
  "expect": [
    "87.14%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/protein-kjeldahl",
  "inputs": {
    "v1": "15.5",
    "v0": "0.20",
    "acidC": "0.0500",
    "mass": "0.500",
    "factor": "6.25"
  },
  "expect": [
    "13.3875%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/salmonella-serotype",
  "inputs": {
    "oAntigen": "4",
    "h1Antigen": "i",
    "h2Antigen": "1,2",
    "seroName": "Typhimurium",
    "queryMode": "name"
  },
  "expect": [
    "name"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "food-testing/salt-titration",
  "inputs": {
    "agNo3Vol": "15.5",
    "agNo3C": "0.1000",
    "sampleMass": "5.00",
    "totalVol": "100",
    "testVol": "20",
    "limit": "0"
  },
  "expect": [
    "(90.675"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food-testing/sugar-fehling",
  "inputs": {
    "fehlingF": "3.5",
    "sampleMass": "5.00",
    "totalVol": "250",
    "titrateVol": "15.20",
    "reducingSugar": "0"
  },
  "expect": [
    "1151.3158"
  ],
  "ref": "auto-restore"
},
  // 注：food-testing/summary 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  "slug": "food-testing/total-migration",
  "inputs": {
    "m1": "75000",
    "m2": "50015.0",
    "m0": "48000.0",
    "area": "3",
    "limit": "10"
  },
  "expect": [
    "迁移质量为负值"
  ],
  "ref": "派生校验分支：m₁=75000 < m₂=50015 属参数颠倒 ⇒ 输出「迁移质量为负值，请检查 m₂ 是否大于 m₁」并拒绝计算（默认参数走「总迁移量 5 mg/dm² 合格」分支）。⚠ 原 expect 75000 为 m₁ 输入回显（零判别力）。默认态无该告警串，不命中 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "food-testing/aflatoxin-limit",
  "inputs": { "detected": "15", "limit": "20", "foodCategory": "corn" },
  "expect": ["食品类别「玉米及其制品」", "75 占限量比 %", "合格（接近限值）"],
  "ref": "注入非默认（默认 detected=5.0 / foodCategory=peanut_oil）：15/20 = 75% ⇒ 未超限量但 ≥50% ⇒ 判定「合格（接近限值）」、风险等级中风险；类别切换联动更新限量与类别名。默认态 5.0/20 = 25% ⇒ 合格（远低于限值）、低风险，三串均不出现。"
},
{
  "slug": "food-testing/allergen-cross-risk",
  "inputs": {
    "allergenType": "nut", "sharedEquip": "simultaneous", "cleaning": "none",
    "changeover": "none", "form": "powder", "amount": "high",
    "airborne": "high", "packaging": "open"
  },
  "expect": ["综合得分 39/40（98%）", "综合风险评分 39 /40", "包装隔离 4/5"],
  "ref": "8 个 select 全部注入非默认（默认全取首项：peanut/dedicated/validated/long/liquid/trace/none/separate ⇒ 低风险低分）。因子分值取自各 option 的 data-score：过敏原类型 5、设备共用 5、清洁验证 5、切换间隔 5、物理形态 5、添加量 5、空气传播 5、包装隔离 4 ⇒ 合计 39/40（98%）⇒ 极高风险。⚠ harness 需建模 option 的 data-*（本轮已补 mkOpt 的 dataset/getAttribute），否则各因子读不到分而输出「—」，该页恒不可验证。"
},
{
  "slug": "food-testing/irradiation-dose",
  "inputs": { "organism": "listeria", "n": "100" },
  "expect": ["所需辐照剂量 1.2 kGy", "灭活3个对数级需 1.2 kGy"],
  "ref": "注入非默认（默认 organism=salmonella / n0=100000 / n=1）。选 organism 会联动改写 d10（单增李斯特菌 data-d10 = 0.4 kGy，沙门氏菌 0.5）⇒ 不手工注入 d10（注入也会被 onchange 覆盖，这正是真机行为）。灭活对数 = log₁₀(n0/n) = log₁₀(100000/100) = 3；所需剂量 = 0.4 × 3 = 1.2 kGy。默认态：n=1 ⇒ 对数 5、剂量 0.5×5 = 2.5 kGy，两串均不出现。"
},
{
  "slug": "food-testing/packaging-migration",
  "inputs": { "conc": "2.0", "volume": "500", "area": "6", "substance": "BPA", "simulant": "95%乙醇" },
  "expect": ["0.16667 迁移量 mg/dm²", "判定为 超标"],
  "ref": "注入非默认（默认 conc=0.5/volume=200/area=3/substance=DEHP/simulant=10%乙醇）。选 substance 会联动改写 sml（BPA 的 SML = 0.6 mg/kg，DEHP 为 1.5）⇒ 不手工注入 sml。迁移量 = conc×volume/area/1000 = 2.0×500/6/1000 = 0.16667 mg/dm²；食品中含量 = 0.16667×6 = 1 mg/kg > SML 0.6 ⇒ 判定超标。默认态 0.5×200/3/1000 = 0.03333、含量 0.2 < 1.5 ⇒ 判定合格，两串均不出现。"
},
  {
    "slug": "food-testing/generator-31",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "0240425-L1772 16. 69025272047-B806059-20231201-L1682 17. 69038782100-B270359-20231217-L9085 18. 69054902830-B187499-2024"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cnt\":\"42\"}，输出区含「0240425-L1772 16. 69025272047-B806059-20…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
{
  "slug": "food-testing/convert-36",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food-testing/convert-36.html','utf8');var i=h.indexOf('function calc(){');var s=i>=0?h.slice(i,i+700):'';var ok=s.indexOf('sv===\\\"\\\"||sc===\\\"\\\"||sm===\\\"\\\"')>=0&&s.indexOf('!isFinite(V)||V<0')>=0&&s.indexOf('滴定体积须 ≥0，浓度与样品质量须')>=0;document.getElementById('__tbProbe').textContent='FOODDIV '+(ok?'OK':'BAD');"],
  "expect": ["FOODDIV OK"],
  "ref": "第1343批 空值/零值口径：空输入先提示；滴定体积 0 为合法测量，输出 0.00 而非报错；浓度与样品质量仍须 >0。"
},
{
  "slug": "food-testing/convert-36",
  "inputs": { "metric": "av", "v": "0", "c": "0.1", "m": "10" },
  "expect": ["酸价 AV = 0.00 mg KOH/g", "符合 GB 2716"],
  "ref": "零值合法：V=0、c=0.1、m=10 ⇒ AV = 0×0.1×56.1/10 = 0.00，低于 3 mg KOH/g 限值；旧守卫 V<=0 会报「均须为正数」。"
},
{
  "slug": "food-testing/convert-36",
  "inputs": { "metric": "av", "v": "", "c": "0.1", "m": "10" },
  "expect": ["请填写滴定体积、浓度与样品质量"],
  "ref": "空输入必须提示，不得按 0 参与计算；与 V=0 的合法零值区分。"
},
{ slug:"food-testing/assessor-risk-6", inputs:{"salmonella":"","staph":"","ecoli":"","listeria":"","vibrio":""}, expect:["请填写各类致病菌检出值"], ref:"核心测量值留空不得给出分级/合格结论（LABCLR）" },
{ slug:"food-testing/colony-count", inputs:{"d1p1":"","d1p2":"","dil1":""}, expect:["请填写平皿菌落数与稀释度"], ref:"核心测量值留空不得给出分级/合格结论（LABCLR）" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":""}, expect:["请填写配料表文本"], ref:"核心测量值留空不得给出分级/合格结论（LABCLR）" },
{
  slug: "food-testing/convert-37",
  inputs: { val: "1", from: "1", to: "6.25" },
  expect: ["6.25 蛋白质 (%)"],
  ref: "恢复第353批旧页并修正系数方向：1% 氮 ×6.25 = 6.25% 蛋白质；旧实现 v*f/t 得 0.16，已改为 v*t/f。"
},
{
  slug: "food-testing/convert-37",
  inputs: { val: "6.25", from: "6.25", to: "1" },
  expect: ["1 氮含量 (%)"],
  ref: "反向路径：6.25% 蛋白质 ÷6.25 = 1% 氮；旧实现得 39.06，修复后双向互为逆运算。"
},
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"水, 90\n盐, 1"}, clicks:["document.getElementById('minorMode').value='keep';calc();"], expect:["水、盐","已标明合计 91%"], ref:"≤2% 配料选「保持原序（仍按递减）」时，旧实现 sortedList 只拼 major、漏掉 minor，盐被丢但仍计入合计；现全部条目按递减输出，盐保留。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"foodName":"<b>测试</b>","ingredients":"水, 90\n盐, 1"}, clicks:["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='TB853X '+((h.indexOf('&lt;b&gt;测试&lt;/b&gt;')>=0&&h.indexOf('<b>测试</b>')<0)?'OK':'BAD');"], expect:["TB853X OK"], ref:"食品名称与配料名只作文本插入：`<b>测试</b>` 在结果区显示为转义后的 &lt;b&gt;，不再生成真实加粗元素；旧实现直接拼 innerHTML。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"水, 90\n盐, 1"}, clicks:["document.getElementById('sortMode').value='asc';document.getElementById('minorMode').value='end';calc();"], expect:["盐、水","未使用≤2%末尾例外"], ref:"递增模式对全部明确数值统一升序：1% 盐在 90% 水之前；即使 minorMode=end 也不把盐拉到末尾，并明确提示该顺序不对应 GB 7718 递减要求。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"牛油、复合调味料（花椒、八角、桂皮）、盐, 2"}, clicks:["document.getElementById('compoundMode').value='expand';calc();"], expect:["复合调味料（展开：花椒、八角、桂皮；比例未标明）","未分配各自比例"], ref:"展开模式列出括号内子成分但明确比例未标明，不推测复配比例；bracket 模式保留整体括号、none 模式按原文。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"水, abc\n糖, 0\n油, 120\n盐, -2"}, clicks:["var t=['水, abc','糖, 0','油, 120','盐, -2'].join(String.fromCharCode(10));document.getElementById('ingredients').value=t;calc();"], expect:["第1行：水 百分比「abc」不是有效数字","第3行：油 百分比「120」须在 0–100 之间","第4行：盐 百分比「-2」须在 0–100 之间"], ref:"逐行区分缺失/明确 0/无效：abc、120、-2 分别提示行号与原因并停止排序；糖,0 合法且作为≤2%小配料参与排序。旧实现 parseFloat||0 把 abc 与 0 混为未标明、负数/超 100 继续计算。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"水,90\n盐,20"}, clicks:["calc();"], expect:["合计 110%，超过 100%"], ref:"已标明合计超过 100% 时停止输出排序，避免把录入错误当有效配料表；旧实现只显示合计不阻断。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"水、大豆、小麦、食盐、白砂糖、谷氨酸钠"}, clicks:["calc();"], expect:["水、大豆、小麦、食盐、白砂糖、谷氨酸钠"], ref:"内置酱油预设为单行顿号分隔：解析为 6 个未标明比例配料，不静默丢片段。" },
{ slug:"food-testing/ingredient-sorter", inputs:{"ingredients":"水,白砂糖,果葡糖浆,柠檬酸,食用香精"}, clicks:["calc();"], expect:["水、白砂糖、果葡糖浆、柠檬酸、食用香精"], ref:"内置果汁预设为单行逗号分隔且无百分比：全部识别为 5 个未标明比例配料；旧实现只取第一段「水」。" }

,{ slug:"food-testing/detector-3", inputs:{da0:"0.5",dat:"0.3"}, clicks:["document.documentElement.lang='en-US';var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='DET3COPY '+((got.indexOf('Rapid pesticide residue test result')>=0&&got.indexOf('Interpretation: Suspicious (retest required)')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["DET3COPY OK"], ref:"英文态复制农残检测结果须输出英文标题/吸光度/抑制率/判读标签与英文等级，不复制中文模板；0.5→0.3 得 40% 可疑档。" }];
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

  console.log("==== food-testing calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
