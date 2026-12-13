#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "aquaculture/hardness-water-quality",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aquaculture/hardness-water-quality.html','utf8');var ok=h.indexOf('window.__aqResult=')>=0&&h.indexOf('碳酸氢钠理论当量')>=0&&h.indexOf('exportTable')<0&&h.indexOf('Direction')>=0;document.getElementById('__tbProbe').textContent='AQX '+((ok)?'OK':'BAD');"],
  "expect": ["AQX OK"],
  "ref": "第289批：总碱度导出改读本次计算的 __aqResult（当前/目标/差值/当量/方向），不再导出历史表；保留「不是施用指令」口径。"
},
  // 水温 <10℃ 必须停喂；200 g 粒径改为区间，不再给单一 2.5 mm。
  { slug: "aquaculture/frequency-9", inputs: {"weight":"200","temp":"8","biomass":"3000"},
    expect: ["0 日投喂量（kg）", "0 建议投喂次数", "水温低于 10℃"],
    ref: "8℃ <10℃ ⇒ tempFactor 0、times 0；结果区明确停喂，日投喂量与次数均为 0；默认 22℃ 不含该提示串。" },
  { slug: "aquaculture/frequency-9", inputs: {"weight":"200","temp":"24","biomass":"3000"},
    expect: ["84.00 日投喂量（kg）", "3.0–4.0 mm 建议饲料粒径"],
    ref: "均重 200 g 落在 100–250 g 档 ⇒ 3.0–4.0 mm；与 deep-dive 的 200 g 3~4 mm 一致；旧实现返回单一 2.5 mm 不含该串。" },
  // 总碱度提升只给碳酸氢钠理论当量，不再输出石灰(CaO)投加量。
  { slug: "aquaculture/hardness-water-quality", inputs: {"cur":"30","target":"100","vol":"500"},
    expect: ["70.00 碳酸氢钠理论当量（kg）", "本页不计算硬度"],
    ref: "缺口 70 mg/L ×1000 m³ ÷1000 = 70.00 kg CaCO₃；×1.68 = 117.60 kg NaHCO₃ 理论当量；结果区不再出现石灰(CaO)用量。" },
  // 2026-11-28 新增：空存塘、零密度、零提升+持续耗氧、孵化空值、总碱度小剂量。
  { slug: "aquaculture/frequency-9", inputs: {"weight":"200","temp":"24","biomass":""},
    expect: ["2.80% 日投喂率", "存塘总量未填写"],
    ref: "存塘总量留空 ⇒ 不折算 kg，只给日投喂率、次数、每吨鱼日投喂与粒径；与填 0 的“无鱼”分支不同。" },
  { slug: "aquaculture/density-7", inputs: {"hours":"12","temp":"26","density":"0","weight":"250"},
    expect: ["装载密度需 >0"],
    ref: "密度 0 表示未装鱼，不能按密度系数下限 0.3 继续估存活率。" },
  { slug: "aquaculture/area-power", inputs: {"area":"10","depth":"1.5","delta":"0","unitpw":"3","duration":"4","biomass":"1000","respRate":"0.2","eff":"1.5"},
    expect: ["0.00 静态提升需氧量（kg）", "0.80 持续耗氧（kg/次）", "0.53 理论曝气能耗（kW·h/次）"],
    ref: "溶氧差 0 ⇒ 静态需氧 0；持续耗氧 = 1000×0.2/1000×4 = 0.80 kg；能耗 = 0.80/1.5 = 0.533 → 0.53；旧版拒绝 0 提升量。" },
  { slug: "aquaculture/fuhua-shuiliu-rongyang-tiaojian", inputs: {"vol":"200","flow":"6","target":"","inflow":"6","eggs":"10"},
    expect: ["所有字段都必须填写"],
    ref: "目标溶氧留空曾被 getNum 当作 0 参与计算，现应停止判断并提示。" },
  { slug: "aquaculture/hardness-water-quality", inputs: {"cur":"99","target":"100","vol":"1"},
    expect: ["1.0 调节量（g, CaCO₃）", "1.7 碳酸氢钠理论当量（g）"],
    ref: "缺口 1 mg/L ×1 m³ ÷1000 = 0.001 kg CaCO₃；×1000 显示 1.0 g；×1.68 = 0.00168 kg → 1.7 g；旧版两位小数显示 0.00 kg。" },
  // 原为 all_default 弱用例（注入值全等于页面默认）+ expect「暂无计算记录」是 localStorage 占位常量（逃生项）。
  // 需氧量 = 面积×水深×666.67×溶氧提升×0.001×品种系数；所需功率 = 需氧量×1.5；台数 = ceil(功率/单台功率)。
  { slug: "aquaculture/area-power", inputs: {"area":"20","depth":"2.0","delta":"4","unitpw":"1.5"},
    expect: ["106.67 需氧量（kg）", "71.11 理论曝气能耗（kW·h/次）", "17.78 折算功率（kW）", "12 建议台数（台）", "0.89 每亩功率（kW/亩）"],
    ref: "2026-11-04 新增计划曝气时长 4h/次：20×2.0×666.67×4×0.001×1.0 = 106.67 kg；÷1.5 = 71.11 kW·h/次；÷4h = 17.78 kW；ceil(17.78/1.5) = 12 台；17.78/20 = 0.89 kW/亩。默认（10/1.5/3/3）输出 30.00 kg / 20.00 kW·h / 5.00 kW / 4 台 / 0.50 kW/亩，各串均失配。" },
  // 原为 all_default 弱用例 + expect「暂无计算记录」（localStorage 占位常量，逃生项）。
  // 存活率 = 100 − 运输时长×温度系数×密度权重×均重权重×0.5；权重：密度 max(d/100,0.3)、均重 clamp(w/100,0.5,2.0)。
  { slug: "aquaculture/density-7", inputs: {"hours":"12","temp":"26","density":"200","weight":"250"},
    expect: ["64.0% 示意存活率（经验模型）", "72.00 风险指数", "28 建议密度（kg/m³）"],
    ref: "温度 26℃ → 系数 1.5；密度 200 → 2.0；均重 250 → clamp(2.5, 0.5, 2.0) = 2.0；风险 = 12×1.5×2.0×2.0 = 72.00；存活率 = 100 − 72×0.5 = 64.0% → 高风险；建议密度 = 1000/(12×1.5×2.0) = 27.78 → 28。默认（6/20/150/100）= 10.80 / 94.6% / 139，三串均失配。【判别力注：风险等级词「高风险」不作 expect —— 属二值判读词，且默认/注入态同用等级词体系】" },
  // 原为 all_default 弱用例 + expect「暂无计算记录」（localStorage 占位常量，逃生项）。
  // 日投喂率 = baseRate(均重)×tempFactor(水温)×品种系数；日投喂量 = 率/100×存塘量；每次量 = 日量/投喂次数。
  { slug: "aquaculture/frequency-9", inputs: {"weight":"300","temp":"28","species":"shrimp","biomass":"5000"},
    expect: ["2.90% 日投喂率", "145.20 日投喂量（kg）", "48.40 每次投喂量（kg）"],
    ref: "均重 300g → baseRate 2.2、feedTimes 3；水温 28℃ → 系数 1.1；品种「虾蟹」option value=shrimp、data-coef=1.2 ⇒ 率 = 2.2×1.1×1.2 = 2.904 → 2.90%；日量 = 2.904/100×5000 = 145.20 kg；每次 = 145.2/3 = 48.40 kg；每吨 = 29.04 kg。默认（50/22/grass/1000）= 2.42% / 24.20 / 8.07，三串均失配。旧注入 species:\"1.2\" 已随 select value 改为品种名失效（selectedIndex=-1 ⇒ 系数回退 1.0）。" },
  // 原为 all_default 弱用例 + expect「暂无计算记录」（localStorage 占位常量，逃生项）。
  // 交换率 = 流量×60/容积（次/h，要求 ≥1）；溶氧供给 = 流量×(目标−进水溶氧)×60/1000 g/h；需氧 = 鱼卵数×0.001 g/h。
  // 注入值刻意让「交换率不足」而「溶氧充足」⇒ 结论从默认的「条件达标 ✓」翻转为「需调整 ✗」（跨分支）。
  { slug: "aquaculture/fuhua-shuiliu-rongyang-tiaojian", inputs: {"vol":"400","flow":"4","target":"9","inflow":"5","eggs":"800"},
    expect: ["0.60 水体交换率（次/h）", "1.200 进水供氧（g/h）", "0.400 供需余额（进水供氧 − 需氧，g/h）", "1.760 达目标需补氧（g/h）", "交换率 偏低 要求 ≥1 次/h"],
    ref: "交换率 = 4×60/400 = 0.60 次/h < 1 ⇒ 偏低；进水供氧 = 4×5×60/1000 = 1.200 g/h；需氧 = 800×0.001 = 0.800 g/h；余额 = 0.400 g/h ≥ 0 ⇒ 进水供氧充足；达目标 9 mg/L 需补氧 = 4×9×60/1000 + 0.8 − 1.2 = 1.760 g/h；综合「需调整 ✗」。" },
  // 原为 all_default 弱用例 + expect「暂无计算记录」（localStorage 占位常量，逃生项）。
  // diff = 目标−当前；调节量 = diff×体积/1000 kg CaCO₃；供给型分支（diff>0）另给碳酸氢钠×0.84、石灰×0.56。
  // 注入值刻意做成 diff<0 ⇒ 落到「需降低」分支（默认是「需提升」分支，跨分支 + 跨数值）。
  { slug: "aquaculture/hardness-water-quality", inputs: {"cur":"120","target":"80","vol":"2500"},
    expect: ["40.0 需降低（mg/L）", "100.00 等效调节量（kg, CaCO₃）"],
    ref: "diff = 80−120 = −40 → 需降低 40.0 mg/L；调节量 = −40×2500/1000 = −100 → 取绝对值 100.00 kg。默认（30/100/1000）走「需提升」分支（70.0 / 70.00），两串均失配。" },
  {
    "slug": "aquaculture/area-power",
    "inputs": {
      "area": "42",
      "depth": "42",
      "delta": "42",
      "unitpw": "42",
      "species": "1.2"
    },
    "expect": [
      "39513.80 理论曝气能耗（kW·h/次） 9878.45 折算功率（kW） 236 建议台数（台）"
    ],
    "ref": "自动补强（B类零用例，2026-11-04 新增计划曝气时长）：注入非默认输入{area:42,depth:42,delta:42,unitpw:42,speces:1.2}，o2need=42×42×666.67×42×0.001×1.2=59270.70 kg，曝气能耗=÷1.5=39513.80 kW·h/次、÷4h=9878.45 kW、ceil(9878.45/42)=236 台；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aquaculture/frequency-9",
    "inputs": {
      "weight": "200",
      "temp": "24",
      "biomass": "3000"
    },
    "expect": [
      "84.00 日投喂量（kg） 4 建议投喂次数 21.00 每次投喂量（kg）"
    ],
    "ref": "注入非默认(weight 200 / temp 24 / biomass 3000；默认 50/22/1000)：均重 200g ⇒ 基础投喂率 2.8%、4 餐/日；水温 24℃ 系数 1.0、品种默认 1.0 ⇒ 2.80%；日投喂 = 2.80%×3000 = 84.00 kg ⇒ 每餐 21.00 kg。旧 42 组超出页面合法区间且期望串依赖回显，故改为合法参数并以实跑输出定锚；换回默认 biomass=1000 得 28.00 kg，锚不命中。"
  },
  {
    "slug": "aquaculture/density-7",
    "inputs": {
      "hours": "10",
      "temp": "24",
      "density": "150",
      "weight": "180"
    },
    "expect": [
      "83.8% 示意存活率（经验模型） 32.40 风险指数 46 kg/m³ 建议密度"
    ],
    "ref": "自动补强（B类零用例，2026-11-04 参数校验后改用合法注入）：温度 24℃ → 系数 1.2、密度 150 → max(1.5,0.3)=1.5、均重 180 → clamp(1.8,0.5,2.0)=1.8；风险 = 10×1.2×1.5×1.8 = 32.40；存活率 = 100 − 32.4×0.5 = 83.8%；建议密度按页面公式反解 = 100×10/(时长×温度系数×体重系数) = 100×10/(10×1.2×1.8) = 46.3 → 46 kg/m³（页面已把体重系数纳入反解，原 ref 漏算得 56）。默认（6/20/150/100）= 10.80 / 94.6%，不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aquaculture/fuhua-shuiliu-rongyang-tiaojian",
    "inputs": {
      "vol": "42",
      "flow": "42",
      "target": "8",
      "inflow": "6",
      "eggs": "42"
    },
    "expect": [
      "60.00 水体交换率（次/h）", "15.120 进水供氧（g/h）", "综合判断： 条件达标 ✓"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vol\":\"42\",\"flow\":\"42\",\"target\":\"42\",\"inflow\":\"42\",\"eggs\":\"42\"}，输出区含「需求 综合判断： 需调整 ✗ 。条件未达标：建议提高进水溶氧/加强增氧或降低鱼卵…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aquaculture/hardness-water-quality",
    "inputs": {
      "cur": "42",
      "target": "42",
      "vol": "42"
    },
    "expect": [
      "42\n42\n42\n0 需调节量（mg/L） 当前总碱度已等于目标值，无需调节，维持日常监测即可。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cur\":\"42\",\"target\":\"42\",\"vol\":\"42\"}，输出区含「42\n42\n42\n0 需调节量（mg/L） 当前总碱度已等于目标值，无需调节，维…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },

  { slug: "aquaculture/frequency-9", inputs: { weight: "200", temp: "25", biomass: "1000" }, expect: ["30.80"], ref: "复核失败：示例写 3%=30 kg，实际 2.8%×1.1=3.08%=30.80 kg；示例改按当前公式。" },
  {
    "slug": "aquaculture/hardness-water-quality",
    "inputs": {},
    "clicks": ["document.getElementById('vol').value='0';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='AHWINV '+((window.__aqValid===false&&h.indexOf('水体体积需为 >0')>=0&&h.indexOf('需提升')<0)?'OK':'BAD v='+window.__aqValid);"],
    "expect": ["AHWINV OK"],
    "ref": "桶1 卡8：水体体积=0 非法态 __aqValid=false，不出调节量结果，导出拦截当前无效结果，不导出历史摘要。"
  },
{ slug:"aquaculture/density-7", inputs:{hours:"6",temp:"20",density:"150",weight:"100"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/aquaculture/density-7.html','utf8');var ok=h.indexOf('Model limitation')>=0&&h.indexOf('density-7-current.csv')>=0;document.getElementById('res').textContent='D7EXP '+(ok?'OK':'BAD');"], expect:["D7EXP OK"], ref:"导出改为结构化字段+单位+模型限制，不再把有效计算标成运输安全“通过”。" },
{ slug:"aquaculture/density-7", inputs:{hours:"12",temp:"26",density:"200",weight:"250"}, clicks:["document.documentElement.lang='en';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='D7EN '+((h.indexOf('Indicative survival')>=0&&h.indexOf('Risk index')>=0&&h.indexOf('Advice:')>=0&&!/风险|建议：|存活率/.test(h))?'OK':'BAD');"], expect:["D7EN OK"], ref:"第509批：英文态结果卡、等级与建议必须整句英文，不再动态拼中文；旧实现中文硬编码 ⇒ BAD。" },
{ slug:"aquaculture/density-7", inputs:{hours:"",temp:"26",density:"200",weight:"250"}, clicks:["document.documentElement.lang='en';calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='D7ENE '+((h.indexOf('Enter valid parameters')>=0&&h.indexOf('请输入有效参数')<0)?'OK':'BAD');"], expect:["D7ENE OK"], ref:"第509批：英文态输入错误提示也须英文，不再固定拼接中文错误。" },
  { slug: "aquaculture/frequency-9", inputs: {"weight":"50","temp":"22","biomass":"1000","species":"grass"}, clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aquaculture/frequency-9.html','utf8');var ok=src.indexOf('日投喂率')>=0&&src.indexOf('模型限制')>=0&&src.indexOf('不适用于冷水鱼')>=0&&src.indexOf('frequency-9-current.csv')>=0;document.getElementById('__tbProbe').textContent='FREQ588 '+(ok?'OK':'BAD');"], expect: ["FREQ588 OK"], ref: "第588批：投喂当前导出改为项目/数值/单位结构化明细，含输入、品种系数、结果与模型限制，不再导出截断 2000 字的单字段文本。" }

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

  console.log("==== aquaculture calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

