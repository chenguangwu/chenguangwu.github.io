#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "nutrition/assessor-17",
  "inputs": {
    "weight": "90",
    "foodAmount": "500",
    "conc": "200"
  },
  "expect": [
    "您的实际摄入为1.11mg/kg/天"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nutrition/calc-1",
  "inputs": {
    "age": "45",
    "weight": "65",
    "height": "170"
  },
  "expect": ["male\n45\n65\n170\n1.55\nmaintain\n2313 每日目标热量 kcal 1493 基础代谢 BMR 117g 蛋白质 317g 碳水化合物 64g 脂肪 目标：维持体重 · 活动系数：1.55 热量构成：蛋白质 468 kcal / 碳水 1267 kcal / 脂肪 578 kcal"],
  "ref": "auto-restore"
},
{
   "slug": "nutrition/calc-2",
   "inputs": {
     "manualCarb": "50",
     "manualProtein": "30",
     "manualFat": "20"
   },
   "expect": [
     "500 总热量 kcal 50.0g 碳水化合物 30.0g 蛋白质 20.0g 脂肪"
   ],
   "ref": "独立复算：手工碳水 50g×4 + 蛋白 30g×4 + 脂肪 20g×9 = 200+120+180 = **500 kcal**；三类克数原样累加 ⇒ 50.0g/30.0g/20.0g。⚠ 原用例注入 foodWeight=150 却断言 '150'（输入值回显、零判别力），已改为计算产物串。默认态三项全 0 ⇒ 输出 '0 总热量 kcal 0.0g…'，不含该串 ⇒ 无逃生。"
},
{
  "slug": "nutrition/calc-3",
  "inputs": {
    "calories": "3000",
    "carbPct": "50",
    "proteinPct": "20",
    "fatPct": "30"
  },
  "expect": [
    "375.0g"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nutrition/calc-60",
  "inputs": {
    "age": "45",
    "height": "170",
    "weight": "75",
    "target": "68",
    "weeks": "10",
    "tdeeCustom": "0"
  },
  "expect": [
    "593"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nutrition/calc-60",
  "inputs": {
    "sex": "f",
    "age": "40",
    "height": "160",
    "weight": "60",
    "target": "55",
    "weeks": "10",
    "activity": "1.2",
    "tdeeCustom": "0"
  },
  "expect": [
    "1,239",
    "1,487"
  ],
  "ref": "Mifflin-St Jeor 女：BMR=10·60+6.25·160−5·40−161=1239 kcal；TDEE=BMR×1.2=1486.8→显示 1,487。"
     + "默认态（男 30 岁/170cm/75kg，系数 1.375）为 1,592/2,190 ⇒ 两值均不命中，强判别。页面引据已改为 Mifflin-St Jeor + 活动系数，不再声称 IOM EER 方程。"
},
{
  "slug": "nutrition/calorie-deficit",
  "inputs": {
    "age": "42",
    "height": "170",
    "weight": "65"
  },
  "expect": [
    "1508"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nutrition/calorie-deficit",
  "inputs": {
    "age": "42",
    "height": "170",
    "weight": "80"
  },
  "expect": [
    "缺口约 228~342 千卡/天，周减重约 0.21~0.31kg"
  ],
  "ref": "12-L3 动态缺口强锚：age42/170cm/80kg/男/系数1.375/goal=lose ⇒ BMR=10·80+6.25·170−5·42+5=1657.5、TDEE=1657.5×1.375=2279.06；缺口低=tdee×10%=228、缺口高=tdee×15%=342，周减重=缺口×7/7700=0.21~0.31kg。旧版固定「300~500 千卡缺口/0.25~0.5kg」不命中本串，注入失败即红。独立用例，避免与 BMR「1508」用例或关系假绿。"
},
{
  "slug": "nutrition/estimate-1",
  "clicks": [
    "getSelected = function(){return [0,3,6];};calculate();"
  ],
  "expect": [
    "已选择 3 种食物 · 建议每日 25-30g",
    "11.2g"
  ],
  "ref": "去默认化（原 expect「25-30g」＝建议区间静态标签，注入失败仍命中 → 逃生项）：本页选择态存于 DOM dataset.selected，而 getSelected() 用 querySelectorAll('#foodGrid .data-card[data-selected=\"1\"]') 读取——harness 将 querySelectorAll 重写为 dynQuery（不支持后代+属性组合选择器），真实点击勾选态读不出。故 clicks 在页面作用域覆盖 getSelected 返回 [0,3,6]（燕麦片4/苹果4.4/胡萝卜2.8）后 calculate()，等效「用户选 3 项」，result 渲染「11.2g 摄入不足」+「已选择 3 种食物 · 建议每日 25-30g」；默认未选显示「选择食物后点击估算。」，不含 11.2g/已选择 3 种，注入失败即不命中。"
},
{
  "slug": "nutrition/estimate-2",
  "inputs": {},
  "clicks": [
    "getSelected=function(){return [4,10,11];};calculate();"
  ],
  "expect": [
    "钠摄入约 850 mg",
    "相当于食盐 2.1 g"
  ],
  "ref": "（2026-09-25 曾判「属性选择器取选中态 ⇒ 结构性不可改造」，本批次推翻）getSelected() 是顶层函数，可整体替换（同页另一例走 [0,3,6] 分支，本例换低钠组合）。独立复算：薯片 350 + 饼干 300 + 运动饮料 200 = 850 mg ⇒ salt = 850/400 = 2.125 ⇒ toFixed(1) = 2.1 g。默认态 getSelected 返空集 ⇒ 兜底无参 calculate() 算出「钠摄入约 0 mg · 相当于食盐 0.0 g」⇒ 两串均失配（探针逐串比对确认）。旧锚「1000mg」是默认态常量、判别力 0，已弃。**注意不可同时锚「控盐优秀」**：兜底无参 `calculate()`（sodium=0）同样落该档，属 BATCH97 的 else 兜底坑，实测即逃生项。"
},
{
  "slug": "nutrition/food-calorie-lookup",
  "inputs": {
    "kw": "zzzqx"
  },
  "expect": [
    "未匹配到食物"
  ],
  "ref": "关键词过滤型：inputs 写 kw=zzzqx ⇒ oninput=filterFood() ⇒ render([]) 输出「未匹配到食物，请尝试关键词或更换表述。」。默认态 kw 空 ⇒ render(FOODS) 全量、blob 无该串（已双态核验），故为排他锚点。"
},
{
  "slug": "nutrition/generator-glucose-load",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore（随机组合型生成器，具体血糖负荷值非每次必现；改断言确定性生成标题）"
},
{
  "slug": "nutrition/generator-glucose-load",
  "clicks": ["var ok=level(10)==='低负荷'&&level(10.04)==='中负荷'&&level(19.96)==='中负荷'&&level(20)==='高负荷';FOODS.unshift({name:'边界样本',gi:99.8,serve:1,carb:20});Math.random=function(){return 0};document.getElementById('cnt').value='1';gen();ok=ok&&document.getElementById('res').innerHTML.indexOf('20.0（中负荷）')>=0;document.getElementById('__tbProbe').textContent='GLBOUND '+(ok?'OK':'BAD');"],
  "expect": ["GLBOUND OK"],
  "ref": "GL 原始值分级：10 低、10.04 中、19.96 中、20 高；显示可舍入但不得用于分级。"
},
{
  "slug": "nutrition/nutrition-1",
  "inputs": {
    "v1": "150",
    "v2": "20"
  },
  "expect": [
    "30.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nutrition/rater-32",
  "inputs": {
    "d1": "3"
  },
  "expect": [
    "95%"
  ],
  "ref": "auto-restore"
},
{
  // 勾选 m1–m10 共 10 项 → 10/14 = 71.4% ≥ 70% → 依从性高（原用例 inputs 为空、
  // expect 取默认态分母串 "14" ⇒ 零判别力；默认 0 分输出 0% / 依从性低，故本 expect 有判别力）。
  "slug": "nutrition/rater-33",
  "checkIds": [
    "m1",
    "m2",
    "m3",
    "m4",
    "m5",
    "m6",
    "m7",
    "m8",
    "m9",
    "m10"
  ],
  "expect": [
    "71%)",
    "依从性高"
  ],
  "ref": "地中海饮食评分 14 项：达标 10 项 → 10/14 = 71.4% ≥ 70% → 依从性高"
},
{
  "slug": "nutrition/recommender-2",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore（随机组合型生成器，具体蛋白含量非每次必现；改断言确定性生成标题）"
},
{
  "slug": "nutrition/recommender-3",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore（随机组合型生成器，具体维含量非每次必现；改断言确定性生成标题）"
},
{
  "slug": "nutrition/recommender-4",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore（随机组合型生成器，推荐量 100-150g 非每次必现；改断言确定性生成标题）"
},
{
  "slug": "nutrition/self-assess-5",
  "inputs": {"g1":"1","g2":"2","g3":"2","g4":"2","g5":"2","g6":"2","g7":"2","g8":"2"},
  "expect": [
    "94%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nutrition/generator-nutrition-label",
  "inputs": {
    "pname": "测试食品",
    "protein": "10",
    "fat": "20",
    "carbs": "55",
    "fiber": "2",
    "sodium": "300",
    "serving": "50"
  },
  "expect": [
    "1861.0 kJ / 444.9 kcal",
    "930.5 kJ / 222.4 kcal",
    "22.2%",
    "16.7%"
  ],
  "ref": "Atwater 改造：10×17+20×37+55×17+2×8=1861 kJ ⇒ /4.184=444.9 kcal；每份 50g = 一半（930.5 kJ / 222.4 kcal）；能量 NRV% = 1861/8400=22.2%，蛋白质 10/60=16.7%。默认态（3.0/3.2/12.0/0/60/100）能量 273.4 kJ、7.7%，不含上述数值。"
}
,
{
  "slug": "nutrition/estimate-2",
  "inputs": {"extraSodium": ""},
  "clicks": ["getSelected=function(){return [4];};calculate()"],
  "expect": ["钠摄入约 350 mg"],
  "ref": "空输入语义：额外钠留空按 0 处理（不应把空串当 NaN），已选 1 份薯片 350 mg ⇒ 钠摄入约 350 mg。判别力：注入失败时 getSelected 取不到选中卡片、额外钠回默认 0 ⇒ 走「请选择食物或填写额外钠摄入量」空态提示，不输出该串。"
}
,
{
  "slug": "nutrition/nutrition-1",
  "inputs": {"v1": "", "v2": ""},
  "clicks": ["calc()"],
  "expect": ["请填写两项数值后再计算。"],
  "ref": "空态：两项清空后不再把空串当 0 输出「0% of 0」，改为提示；默认态 150/20 ⇒ 计算报告，不命中。"
},
{
  "slug": "nutrition/calc-2",
  "inputs": { "manualCarb": "30", "manualProtein": "20", "manualFat": "10" },
  "clicks": ["document.getElementById('manualCarb').value='';document.getElementById('manualProtein').value='';document.getElementById('manualFat').value='';calculate();document.getElementById('result').textContent='EMPTY:'+document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ').trim();"],
  "expect": ["EMPTY:请输入手动营养素，或先添加食物后再计算热量。"],
  "ref": "空态守卫（2026-11-05）：无食物条目且手动碳水/蛋白/脂肪均空（或全 0）时，不再输出「总热量 0 kcal」等全 0 结果，只给提示。⚠ 单项 0 合法（如纯脂餐碳水 0）照常计算。"
}
,
{
  "slug": "nutrition/calc-1",
  "inputs": {
    "weight": ""
  },
  "expect": [
    "请填写体重、身高、年龄"
  ],
  "ref": "空体重时清空目标热量/BMR/三大营养素卡（NUTRICLCLEAR）；旧实现输出仍为上一次 2957 kcal"
},
  {
    "slug": "nutrition/calc-1",
    "inputs": {"age": "-5", "weight": "65", "height": "170"},
    "expect": ["⚠ 年龄须在 1–120 岁，体重 1–300 kg，身高 50–250 cm。"],
    "ref": "负年龄使 BMR 反而增大；新守卫应拒绝。默认 30/65/170 不含该提示。"
  },
  {
    "slug": "nutrition/rater-33",
    "clicks": ["var s=__tbFs.readFileSync(process.cwd()+'/tools/nutrition/rater-33.html','utf8');var ok=s.indexOf('无法完整重现当时评分')>=0&&s.indexOf('MedDietScore 0–55')<0&&s.indexOf('≥9 分良好依从')<0&&s.indexOf('不饮酒者勾选视为达标')>=0;document.getElementById('__tbProbe').textContent='MED33 '+(ok?'OK':'BAD');"],
    "expect": ["MED33 OK"],
    "ref": "第493批：旧历史缺 m1–m14 时提示无法完整重现并保留当前输入；14 项量表不再混用 Panagiotakos 0–55 分口径；红酒项允许不饮酒者勾选，避免固定分母惩罚；高依从不宣称显著保护效果。"
  },

  ,{
    "slug": "nutrition/self-assess-5",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nutrition/self-assess-5.html','utf8');var ok=h.indexOf('规律进餐、限添加糖')<0&&h.indexOf('食物多样性')<0&&h.indexOf('谷类占比')<0&&h.indexOf('本页不评估规律进餐')>=0&&h.indexOf('自评范围')>=0&&h.indexOf('参考分档')>=0;document.getElementById('__tbProbe').textContent='NUTDOC '+(ok?'OK':'BAD');"],
    "expect": ["NUTDOC OK"],
    "ref": "第25批：删除不属于 8 项输入的「规律进餐/添加糖/食物多样性/谷类占比」承诺与引据行，改为真实自评范围与参考分档。"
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

  console.log("==== nutrition calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
