#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  // 原 expect「风格」取自常量保养建议「💋 体型匀称适合各类穿搭风格」（默认女性必出）→ 逃生项。
  // 改超重档输入，断言由 BMI 派生的分级与对应建议；回退默认（165/55 → BMI 20.2 正常档）故必失配。
  "slug": "beauty/bmi-beauty",
  "inputs": {
    "height": "170",
    "weight": "85",
    "age": "35",
    "waist": "95",
    "hip": "105"
  },
  "expect": [
    "BMI 指数 · 肥胖",
    "💪 推荐有氧运动+力量训练"
  ],
  "ref": "BMI = 85 / 1.70² = 29.41 → classify() ≥28 → 「肥胖」（结果大字 29.4）；超重/肥胖档才追加「💪 推荐有氧运动+力量训练」。回退默认 165/55 → BMI 20.20 → 「正常」档，两条建议均不出现。"
},
{
  "slug": "beauty/aging-calculator",
  "inputs": {
    "realAge": "38"
  },
  "expect": [
    "38"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "beauty/analysis-cost-profit",
  "inputs": {
    "cus": "420",
    "price": "320",
    "mat": "60",
    "labor": "30000",
    "fixed": "35000"
  },
  "expect": [
    "毛利： 109200.00",
    "营业利润： 44200.00",
    "盈亏平衡客数： 250.00"
  ],
  "ref": "营收=420×320=134400，耗材=420×60=25200 → 毛利=109200（毛利率81.25%）；固定成本=30000+35000=65000 → 营业利润=44200（净利率32.89%）；单客边际贡献=320−60=260 → 盈亏平衡客数=65000/260=250.00（独立复算；默认 300/260/45/22000/26000 → 毛利64500、利润16500、保本223.26，注入失败即不命中）"
},
{
  "slug": "beauty/analysis-detector-diagnosis",
  "inputs": {
    "moisture": "38",
    "oil": "62",
    "pigment": "70",
    "pores": "55",
    "sensitivity": "65"
  },
  "expect": [
    "外油内干（敏感倾向）",
    "水分： 38 偏低",
    "油分： 62 偏高",
    "色素： 70 偏高",
    "敏感： 65 偏高"
  ],
  "ref": "非默认：水分38(<40偏低)、油分62(>55偏高)、色素70(>60偏高)、毛孔55(≤60正常)、敏感65(>50敏感倾向)；综合外油内干+敏感。默认value(50/42/45/40/30)输出中性/混合各项正常，注入失败即不命中"
},
{
  "slug": "beauty/assessor-risk-12",
  "inputs": {
    "productName": "测试面霜",
    "productType": "儿童化妆品"
  },
  "clicks": [
    "items.forEach(function(it,i){document.getElementById('c'+i).value='2';});['c0','c6','c7','c8'].forEach(function(k){document.getElementById(k).value='0';});calc()"
  ],
  "expect": [
    "70.6%",
    "48/68",
    "产品：测试面霜（儿童化妆品）"
  ],
  "ref": "16 条检查项（select id = c0..c15，运行期生成），权重合计 34 ⇒ maxScore = 34×2 = 68。clicks 先全置「2（符合）」再把 c0(w3)/c6(w3)/c7(w3)/c8(w1) 置「0（不符合）」⇒ score = 68 − 2×10 = **48**，pct = 48/68 = **70.6%** ⇒ 风险等级「中风险」（≥70），不合规项 4 条。inputs 另注入 productName/productType（静态控件，默认 value 为空串），结论句输出「产品：测试面霜（儿童化妆品）」。默认态（clicks 清空 + productName 回退空串）⇒ 全 0 分、产品名为「该产品」，三串均不命中。原 expect「0/68」是默认态分母常量（判别器亦判定 inputs 与默认值相同 ⇒ 被静默跳过）。"
},
{
  "slug": "beauty/calc-1",
  "inputs": {
    "q1": "dry|2"
  },
  "expect": [
    "dry"
  ],
  "ref": "auto-restore"
},
{
  "slug": "beauty/calc-2",
  "inputs": {
    "tone": "deep"
  },
  "expect": [
    "N30-N40 中性深肤"
  ],
  "ref": "选色结果卡 = SHADES[tone][vein]：tone=deep、vein 保持默认 neutral ⇒ 色号 N30-N40、描述「中性深肤」。原注入 tone=\"light\" 与页面默认 selected 相同 ⇒ 默认态即 N15-N20 中性二白，且原 expect 整段含 4 行输入回显（light/neutral×3）⇒ 零判别力。默认态全文无「N30-N40」。"
},
{
  "slug": "beauty/checker-14",
  "clicks": [
    "var __lv=['4','3','2','1'];dims.forEach(function(d,di){d.items.forEach(function(it,ii){document.getElementById('d'+di+'i'+ii).value=__lv[di];});});calc()"
  ],
  "expect": [
    "63.6%",
    "89/140"
  ],
  "ref": "4 维度×4 项的选择框 id 全由 buildList() 运行期拼 innerHTML 生成（静态源码 grep 不到 select）⇒ 用 clicks 在页面作用域按 `d{di}i{ii}` 写入分值再 calc()。注入：感官全「4」、理化全「3」、微生物全「2」、包装全「1」⇒ dimW=32/40/40/28（各项权重 w×4 求和），总分 = 4×8+3×10+2×10+1×7 = 89，pct = 89/140 = 63.6% ⇒「合格」。默认态（clicks 被清空）各 select 读空串 ⇒ 0 分 0.0%，两串均不命中。原 expect「有效成分含量在标示量90%-110%范围内」是 checklist 里的**题干文案**（默认全渲染即命中，常量型逃生项）。"
},
{
  "slug": "beauty/checker-assessor-1",
  "clicks": [
    "var __lv={plan:'5',do:'4',check:'2',act:'1'};Object.keys(__lv).forEach(function(k){stages[k].forEach(function(q,i){document.getElementById(k+i).value=__lv[k];});});calc()"
  ],
  "expect": [
    "3.00/5，等级：发展中",
    "改进阶段"
  ],
  "ref": "PDCA 四阶段各 4 项（select id 由 buildList 运行期生成，形如 plan0/do0/check0/act0）⇒ clicks 按阶段写分再 calc()。注入 plan=5、do=4、check=2、act=1 ⇒ 阶段均分 5.00/4.00/2.00/1.00，综合 = (5+4+2+1)/4 = **3.00** ⇒ 等级「发展中」（2.5≤overall<3.5）；注入后最低分阶段为 Act（1.00），结论句为「改进阶段」；四阶段同分时另走「不存在单独薄弱阶段」文案。默认态 16 个 select 读空串 ⇒ 全 0 分、等级「薄弱」，两串均不命中。原 expect「0.00/5」是默认态常量（且与注入无关）。"
},
{
  "slug": "beauty/checker-assessor-2",
  "clicks": [
    "var __lv={check:'5',durability:'4',aesthetics:'2'};Object.keys(__lv).forEach(function(k){dims[k].items.forEach(function(it,i){document.getElementById(k+i).value=__lv[k];});});calc()"
  ],
  "expect": [
    "综合质量评分 76.0%，等级：良好",
    "40.0%"
  ],
  "ref": "三维各 5 项（id 由 buildList 生成：check0..4 / durability0..4 / aesthetics0..4）⇒ clicks 按维度写分再 calc()。注入 质量=5、持久=4、美观=2 ⇒ 各维满分（w 和×5）分别 65/55/50，得分 65/44/20 ⇒ 100.0%/80.0%/40.0%；综合 = 100×0.4 + 80×0.3 + 40×0.3 = **76.0** ⇒「良好」。默认态各 select 读空串 ⇒ 全 0 分「不合格」，两串均不命中。原 expect「质量40%+持久30%+美观30%」是 stat-card 里的**常量文案**（与输入无关）。注意：**不可锚「不合格」**（3 分类页的默认态/低分态都会出现该词）。"
},
{
  "slug": "beauty/face-hair-match",
  "clicks": [
    "selectFace('long')"
  ],
  "expect": [
    "长脸需要缩短面部视觉比例",
    "齐刘海必备"
  ],
  "ref": "页面 input/select/textarea 计数为 0；脸型卡片由 renderGrid() 拼 innerHTML（`<div class=\"face-btn\" onclick=\"selectFace('long')\">`），状态是顶层 `let currentFace='oval'` ⇒ clicks 直接调用 selectFace('long')（内部再 renderGrid/renderResult）。注入后 result 区输出长脸 tip「长脸需要缩短面部视觉比例，齐刘海是最佳选择。」与「建议长度：短发或中发为佳 / 适合刘海：齐刘海必备」。默认态为「鹅蛋脸」，两串均不命中（**不可锚「长脸」二字** —— 默认态 faceGrid 会渲染全部 7 个脸型名称）。原 expect「重点在于突出面部轮廓优势」恰是默认脸型（鹅蛋脸）的 tip，常量型逃生项。"
},
{
  "slug": "beauty/hair-color",
  "inputs": {
    "bleachLevel": "6"
  },
  "expect": [
    "6-7度可以驾驭大部分潮色"
  ],
  "ref": "auto-restore"
},
{
  "slug": "beauty/hair-dye-ratio",
  "inputs": {
    "colorAmt": "90"
  },
  "expect": [
    "1:1.5 色膏 : 双氧奶",
    "90g 色膏",
    "135g 9%双氧奶",
    "225g 总调配量",
    "40.0% 色膏占比",
    "产品说明优先"
  ],
  "ref": "注入色膏 90g，9% 双氧按 1:1.5 精确换算为 135g（不再取整），总调配量 225g、色膏占比 90/225=40.0%。新增「产品说明优先」提示随结果出现；旧实现按整克取整会得到不同克数，且无该提示 ⇒ 断言可判回归。"
},
{
  "slug": "beauty/makeup-shade",
  "clicks": [
    "currentSkinTone='warm';currentOccasion='date';currentFamily='all';generateRecommendation()"
  ],
  "expect": [
    "暖皮适合橘红色、南瓜色系",
    "约会可以选择带光泽感的质地"
  ],
  "ref": "input/select/textarea 计数为 0；肤色/场合靠 `.skin-tone-card`（onclick=setSkinTone）与 `.occasion-tabs button`（onclick=setOccasion）选择，状态是顶层 `let currentSkinTone/currentOccasion/currentFamily` ⇒ clicks 直接写状态再 generateRecommendation()（setSkinTone 内的 `querySelectorAll('.skin-tone-card')` 在桩下返回空数组，forEach 静默无操作，不抛错）。注入 warm + date ⇒ 搭配建议输出「暖皮适合橘红色、南瓜色系，避免过于冷调的玫红色」与「约会可以选择带光泽感的质地，更有亲和力」。默认态是 neutral + daily，两串均不命中。原 expect「雅诗兰黛420」是默认态（中性皮·日常通勤）推荐列表里的口红色号，常量型逃生项。"
},
{
  "slug": "beauty/nail-color-harmony",
  "clicks": [
    "pickColor(1,'#000000');pickColor(2,'#E74C3C')"
  ],
  "expect": [
    "无彩色+有彩色",
    "黑色搭配正红"
  ],
  "ref": "input/select/textarea 计数为 0；色卡由 renderSwatches() 拼 innerHTML（onclick=pickColor(which,hex)），状态是顶层 `let color1=colors[0];let color2=colors[5]` ⇒ clicks 调 pickColor 两次（每次内部 calc()）。注入 黑(#000000, h=null) + 正红(#E74C3C, h=0) ⇒ 命中「含黑/白/灰」分支 ⇒ relation = **无彩色+有彩色**、score = 85（两色明度均 <160 ⇒ light1===light2 且非双浅，不加不减）；advice = 「黑色搭配正红，简洁大方且突出彩色，是安全的高分搭配。」。默认态（正红 h=0 vs 嫩绿 h=75 ⇒ hueDiff 75）落在「中差色搭配」，两串均不命中。原 expect「100」是默认态得分（且是纯数字短串，易撞页内其它数字）。"
},
{
  "slug": "beauty/perming-rod",
  "inputs": {
    "targetCurl": "tight"
  },
  "expect": [
    "tight"
  ],
  "ref": "auto-restore（默认下拉值为 all ⇒ 渲染完整卷杠目录，任何单个卷杠条目文本都会在默认态命中 ⇒ 无法改用条目锚，维持原断言） [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
},
{
  "slug": "beauty/rater-nail",
  "inputs": {
    "c1": "#f5d6c6_X",
    "c2": "#d63384",
    "c3": "#ffd43b"
  },
  "expect": [
    "f5d6c6_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "beauty/recommender-cycle",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore(default-hit)（原断言为静态标题，注入失败仍命中 → 逃生项；改为断言条数/第8条）"
},
{
  "slug": "beauty/recommender-face-shape",
  "inputs": {"cnt": ""},
  "clicks": ["gen()"],
  "expect": ["请填写抽取数量（1–7）。"],
  "ref": "空生成数量必须提示，不得用 parseInt('')||5 静默按 5 条生成并输出脸型结论；默认 cnt=5 不含该提示。"
},
{
  "slug": "beauty/recommender-face-shape",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "6."
  ],
  "ref": "auto-restore"
},
{
  "slug": "beauty/skin-tewl",
  "clicks": [
    "questions.forEach(function(q,qi){selectOpt(qi,0);});calcScore()"
  ],
  "expect": [
    "32 / 32 分",
    "重度流失"
  ],
  "ref": "input/select/textarea 计数为 0；8 道题由 renderQuiz() 拼 innerHTML（`<div class=\"opt-btn\" onclick=\"selectOpt(qi,oi)\">`），状态是顶层 `let answers=new Array(8).fill(null)` ⇒ clicks 先逐题选第 0 项（每题分值 4）再 calcScore()。注入后 totalScore = 8×4 = **32**，maxScore = 8×4 = 32 ⇒ 显示「32 / 32 分」，totalScore>26 ⇒「重度流失」+「皮肤屏障严重受损…」建议。默认态 8 题全 null ⇒ calcScore() 在 `answers.some(a=>a===null)` 处早退（仅弹 toast），结果区为空，两串均不命中。原 expect「1000-1500ml」是第 8 题**选项文案**（默认态 quiz 渲染即含，常量型逃生项）。"
},
{
  "slug": "beauty/skincare-routine",
  "inputs": {
    "ageGroup": "40"
  },
  "expect": [
    "年龄段： 40岁以上"
  ],
  "ref": "护理流程卡按 ROUTINES[ageGroup] 渲染：注入 40 ⇒ 年龄档「40岁以上」、主打紧致抗皱。原注入 ageGroup=\"25\" 与页面默认 selected 相同，且原锚「25-30岁」既是下拉选项文本、又是默认渲染值 ⇒ 默认态即命中，零判别力。"
},
{
  "slug": "beauty/skincare-routine",
  "clicks": [
    "setSkinType('sensitive');currentTime='weekly';renderRoutine();var h=String(document.getElementById('routineResult').innerHTML);var steps=(h.match(/class=\"step-num\"/g)||[]).length;var warns=(h.match(/tip-box tip-warn/g)||[]).length;document.getElementById('__tbProbe').textContent='BEAUTY16 '+(steps===1&&warns>=2?'OK':'BAD steps='+steps+' warns='+warns);"
  ],
  "expect": ["BEAUTY16 OK"],
  "ref": "第1065批 N16：敏感肌 weekly 有 1 个真实步骤（补水面膜）+ 1 条⚠️注意禁忌。旧版 renderRoutine 把禁忌当步骤编号 ⇒ step-num 数 2、tip-warn 仅末尾通用免责 1 处；新版把 name 以⚠️开头的条目跳过编号、单独 tip-warn 渲染 ⇒ step-num 数 1、tip-warn ≥2（免责+禁忌）。⚠️注意条目是 routines.sensitive['20'].weekly 最后一环，仅切敏感肌+weekly 才渲染，默认干皮晨间不含该条目 ⇒ 哨兵依赖 clicks 状态切换，强判别零逃生。"
},
{
  "slug": "beauty/skincare-routine",
  "clicks": [
    "setSkinType('dry');document.getElementById('ageGroup').value='25';generateRoutine();currentTime='evening';renderRoutine();var h=String(document.getElementById('routineResult').innerHTML);document.getElementById('__tbProbe').textContent='BEAUTY17 '+(h.indexOf('勿二次清洁')>=0&&h.indexOf('卸妆后可以不用二次洁面')<0?'OK':'BAD');"
  ],
  "expect": ["BEAUTY17 OK"],
  "ref": "第1065批 N17：干皮25岁晚间步骤1旧 tip「卸妆后可以不用二次洁面」与步骤2「洁面」矛盾。新版步骤1 tip 改为「干皮卸妆后用温和洁面，勿二次清洁」、步骤2 强调氨基酸洁面 ⇒ 含「勿二次清洁」且不含旧矛盾串；旧版反之。仅在干皮+25岁+晚间该组合出现，默认干皮晨间不含卸妆步骤 ⇒ 哨兵依赖 clicks 切换，强判别零逃生。"
},
{
  "slug": "beauty/skincare-routine",
  "clicks": ["var q=String.fromCharCode(39);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/beauty/skincare-routine.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/beauty/skincare-routine.json','utf8');var ok=h.indexOf('exportCsv('+q+'skincare-routine.csv'+q+',rows)')>=0&&h.indexOf('exportTable(')<0&&h.indexOf('参考用量'+q+']')>=0&&h.indexOf('帮助计算护肤品用量与配比')<0&&h.indexOf('第一步：选择你的肤质')>=0&&en.indexOf('Step one: choose your skin type')>=0&&en.indexOf('Generate morning, evening and weekly routines')>=0;document.getElementById('__tbProbe').textContent='SKINEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["SKINEXPORT OK"],
  "ref": "12-N15/N18：导出函数改为按肤质/年龄×晨间/晚间/周护理生成「肤质/年龄段/时段/步骤/产品/用法/参考用量」矩阵，不再导出历史表；简介去掉「计算护肤品用量与配比」（实为定性参考量），静态肤质卡片改「选择」措辞并同步英译。旧版 exportTable 与旧简介/旧肤质文案命中 ⇒ 变红；默认态不产生该哨兵，零逃生。"
},
{
  "slug": "beauty/bmi-beauty",
  "inputs": {
    "height": "",
    "weight": ""
  },
  "expect": [
    "请填写身高和体重"
  ],
  "ref": "空身高/体重时清空结果卡（BMICLEAR）；旧实现只 toast，BMI 数值与体型分析保留上次结果"
},

  { slug: "beauty/analysis-cost-profit", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/beauty/analysis-cost-profit.html','utf8');var ok=h.indexOf('除以固定成本即得盈亏平衡客数')<0&&h.indexOf('固定成本 ÷ 单客边际贡献')>=0;document.getElementById('__tbProbe').textContent='BEFAQ '+(ok?'OK':'BAD');"], expect: ["BEFAQ OK"], ref: "复核失败：FAQ 把边际贡献与固定成本说反；统一为固定成本÷边际贡献，并注明边际贡献为正。" },

  { slug: "beauty/analysis-cost-profit", inputs: {cus:"100",price:"100",mat:"50",labor:"3000",fixed:"2000"}, expect: ["营业利润：<strong style=\"color:var(--primary);\">0.00</strong> 元", "当前客数恰好达到盈亏平衡，营业利润为 0（按分取整比较）", "安全边际：<strong>0.00 人（0.00%）</strong>"], ref: "利润=5000-5000=0，旧实现按 profit>0 二分误判亏损；现按分取整为零判持平。" },
  { slug: "beauty/analysis-cost-profit", inputs: {cus:"0",price:"100",mat:"50",labor:"10",fixed:"100"}, expect: ["安全边际：<strong>-2.20 人（不可计算（客数为 0））</strong>", "不可计算（营收为 0）"], ref: "客数为 0 时安全边际率分母为 0；旧实现写 0%，现标不可计算并保留 -2.20 人。" },
  { slug: "beauty/analysis-cost-profit", inputs: {cus:"10",price:"50",mat:"50",labor:"0",fixed:"0"}, expect: ["单客边际贡献与固定成本均为 0：任意客数下营业利润均为 0"], ref: "cm=0 且固定成本=0 时任意客数利润均为 0，旧实现误称增加客数不能保本。" },

{
  slug: "beauty/makeup-shade",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/beauty/makeup-shade.html','utf8');var ok=h.indexOf('data-occasion=\"daily\" aria-pressed=\"true\"')>=0&&h.indexOf('data-occasion=\"work\" aria-pressed=\"false\"')>=0&&h.indexOf(\"b.setAttribute('aria-pressed',on?'true':'false')\")>=0;document.getElementById('__tbProbe').textContent='MAKEUPPRESS '+(ok?'OK':'BAD');"],
  expect: ["MAKEUPPRESS OK"],
  ref: "场合选择是互斥按钮组：初始 daily 为 aria-pressed=true，切换后旧项 false、新项 true，读屏可感知选中状态。"
},
{
  slug: "beauty/skincare-routine",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/beauty/skincare-routine.html','utf8');var ok=h.indexOf('data-time=\"morning\" aria-pressed=\"true\"')>=0&&h.indexOf('data-time=\"evening\" aria-pressed=\"false\"')>=0&&h.indexOf(\"btn.setAttribute('aria-pressed','true')\")>=0;document.getElementById('__tbProbe').textContent='SKINPRESS '+(ok?'OK':'BAD');"],
  expect: ["SKINPRESS OK"],
  ref: "晨间/晚间/周护理互斥切换须同步 aria-pressed，不能只靠 CSS active。"
},{
  slug: "beauty/nail-color-harmony",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/beauty/nail-color-harmony.html','utf8');var ok=h.indexOf('<span class=\"swatch-name\"')>=0&&h.indexOf('aria-hidden=\"true\">${nm}</span>')>=0&&h.indexOf('const nm=')>=0;document.getElementById('__tbProbe').textContent='NAILNAME '+(ok?'OK':'BAD');"],
  expect: ["NAILNAME OK"],
  ref: "色块不能只靠颜色辨认：每个按钮内须有可见颜色名，同时 aria-label 提供同一名称；旧实现按钮内容为空、名称只在 title/aria-label。"
},
{ slug:"beauty/recommender-cycle", inputs:{cnt:"1e0"}, expect:["1–8 的整数"], ref:"第488批：严格整数写法，1e0 不再被 Number 转成 1 后通过；小数、科学计数法与 0/9 均拒绝。" },
{ slug:"beauty/recommender-cycle", inputs:{cnt:"8"}, expect:["随机参考条目"], ref:"第488批：8 是合法上限，能生成 8 条；预设改为 2/5/8，不再提供超上限的 10/20/30。" }
,
{
  "slug": "beauty/hair-dye-ratio",
  "inputs": {
    "colorAmt": "1e308",
    "ratioSelect": "1:1"
  },
  "expect": [
    "超出可表示范围"
  ],
  "ref": "第538批：色膏 1e308 与 1:1 调配总量溢出时停止生成结果并清空可复制快照，不再复制含 Infinity 的旧/伪结果。"
},
{"slug": "beauty/hair-color", "inputs": {}, "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/beauty/hair-color.html','utf8');var ok=h.indexOf('输入肤色色调与原发色')<0&&h.indexOf('根据肤色色调与原发色推荐')<0&&h.indexOf('仅记录，暂不参与推荐')>=0;document.getElementById('__tbProbe').textContent='HAIRCLAIM '+(ok?'OK':'BAD');"], "expect": ["HAIRCLAIM OK"], "ref": "第544批：元描述/OG/Twitter/JSON-LD/底部介绍不再称按原发色推荐；统一为肤色+漂发档位+发长，原发色仅记录。"}
  ,{ slug: "beauty/assessor-risk-12", clicks: ["var h=process.cwd()?globalThis.__tbFs.readFileSync('tools/beauty/assessor-risk-12.html','utf8'):'';var ok=h.indexOf('applicableCount')>=0&&h.indexOf('适用项（已确认）')>=0&&h.indexOf('不代表产品整体风险较低或符合上市条件')>=0;document.getElementById('__tbProbe').textContent='ASSESSCOUNTS '+(ok?'OK':'BAD');"], expect: ["ASSESSCOUNTS OK"], ref: "综合自查须显示适用/已确认/不适用数量，并声明高比例仅基于已适用项、不代表产品整体风险较低或符合上市条件；不能只报百分比。" }
  ,{ slug: "beauty/recommender-cycle", inputs: {cnt:"3"}, expect: ["随机参考条目"], ref: "资料库共 8 条、输入 3 抽 3 条并只展示固定条目的流程/频次/提示；正文、算例与公式区已改为随机参考口径（不再出现 1–50 或按肤质控油方案）。" }
  ,{ slug: "beauty/nail-color-harmony", clicks: ["var h=globalThis.__tbFs.readFileSync('tools/beauty/nail-color-harmony.html','utf8');var ok=h.indexOf('adviceEn')>=0&&h.indexOf('n1=__ncEnMode?(c1.nameEn||c1.name):c1.name')>=0&&h.indexOf('n2=__ncEnMode?(c2.nameEn||c2.name):c2.name')>=0&&h.indexOf('paired with')>=0&&h.indexOf('choose a softer transition')<0;document.getElementById('__tbProbe').textContent='NAILADVICE '+(ok?'OK':'BAD');"], expect: ["NAILADVICE OK"], ref: "英文搭配建议不能再走中文建议模板整段替换（会漏配动态颜色名/句式）：按 __ncEnMode 直接生成英文 adviceEn，并使用 c1/c2 的英文色名。" }
  ,{ slug: "beauty/aging-calculator", clicks: ["var h=globalThis.__tbFs.readFileSync('tools/beauty/aging-calculator.html','utf8');var ok=h.indexOf('const questionsEn=[')>=0&&h.indexOf('Fine lines & wrinkles')>=0&&h.indexOf('Skin condition self-score')>=0&&h.indexOf('No history yet')>=0&&h.indexOf('toISOString')<0;document.getElementById('__tbProbe').textContent='AGEEN '+(ok?'OK':'BAD');"], expect: ["AGEEN OK"], ref: "皮肤年龄/状态测试的动态题目、选项、维度结果、建议和历史在英文下须切换为英文；保存时间使用同一本地 now 生成日期与时间。" }
  ,{ slug: "beauty/skin-tewl", clicks: ["var h=globalThis.__tbFs.readFileSync('tools/beauty/skin-tewl.html','utf8');var ok=h.indexOf('<fieldset class=\"quiz-item\"')>=0&&h.indexOf('type=\"radio\" name=\"tewl-q')>=0&&h.indexOf('role=\"radiogroup\"')>=0&&h.indexOf('const questionsEn=[')>=0&&h.indexOf('Healthy barrier')>=0;document.getElementById('__tbProbe').textContent='TEWLRADIO '+(ok?'OK':'BAD');"], expect: ["TEWLRADIO OK"], ref: "TEWL 自评选项须为原生单选框（fieldset/legend/radio）供键盘与读屏操作，并提供英文题目、选项和结果，不再用普通 button 模拟。" }
  ,{ slug: "beauty/checker-14", clicks: ["var h=globalThis.__tbFs.readFileSync('tools/beauty/checker-14.html','utf8');var ok=h.indexOf('131÷140×100% ≈ 93.6%')>=0&&h.indexOf('31÷40 = 77.5%')>=0&&h.indexOf('权重 0.3/0.3/0.25/0.15')<0;document.getElementById('__tbProbe').textContent='C14EX '+(ok?'OK':'BAD');"], expect: ["C14EX OK"], ref: "checker-14 深度算例须按真实 16 项/权重 35/满分 140 重写（131/140≈93.6% 优秀但微生物 31/40=77.5% 仅良好），旧 85/90/95/80 权重 0.3/0.3/0.25/0.15 算例与本工具不符。" }
  ,{ slug: "beauty/analysis-detector-diagnosis", clicks: ["var h=globalThis.__tbFs.readFileSync('tools/beauty/analysis-detector-diagnosis.html','utf8');var ok=h.indexOf('皮肤（检测/分析/诊断）技术')<0&&h.indexOf('<title>皮肤指标参考解读')>=0&&h.indexOf('五项 0–100 指标')>=0&&h.indexOf('window.__skinValid !== true')>=0;document.getElementById('__tbProbe').textContent='DETMETA '+(ok?'OK':'BAD');"], expect: ["DETMETA OK"], ref: "皮肤指标参考解读的标题/描述/OG/Twitter 不得再残留“皮肤（检测/分析/诊断）技术/年龄与生活习惯”，并只在五项数值有效的结构化状态下写历史。" },
{"slug":"beauty/nail-color-harmony","clicks":["var h=globalThis.__tbFs.readFileSync('tools/beauty/nail-color-harmony.html','utf8');var ok=h.indexOf('const n1=__ncEnMode?(c1.nameEn||c1.name):c1.name')>=0&&h.indexOf('const n2=__ncEnMode?(c2.nameEn||c2.name):c2.name')>=0&&h.indexOf('TBKit.util.isEn()?(c.nameEn||c.name):c.name')>=0;document.getElementById('__tbProbe').textContent='NAILEXP '+(ok?'OK':'BAD');"],"expect":["NAILEXP OK"],"ref":"复核失败：英文搭配方案与 CSV 导出均使用英文色名，不再拼接中文 c.name。"},
{"slug":"beauty/perming-rod","clicks":["var h=globalThis.__tbFs.readFileSync('tools/beauty/perming-rod.html','utf8');var ok=h.indexOf('role=\"button\" tabindex=\"0\" aria-pressed=')>=0&&h.indexOf(\"onkeydown=\\\"if(event.key==='Enter'||event.key===' ')\")>=0;document.getElementById('__tbProbe').textContent='PERMKEY '+(ok?'OK':'BAD');"],"expect":["PERMKEY OK"],"ref":"复核失败：烫发卷杠卡片具备原生按钮语义、tabindex 与 Enter/空格键盘触发，不再仅 onclick div。"}
,
{"slug": "beauty/nail-color-harmony", "clicks": ["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var k=__NC_KEY;var oh=localStorage.getItem(k);var oc=__ncCurrent;try{document.documentElement.lang='en';localStorage.removeItem(k);__ncCurrent=function(){return null;};__ncSave();if(typeof TBKit==='undefined')window.TBKit={util:{}};__ncExportCurrent();__ncCurrent=oc;localStorage.setItem(k,JSON.stringify([{hex1:'#bad',hex2:'#bad',v:1,l:'',advice:'',n1:'X',n2:'Y',t:1}]));__ncRestore(0);localStorage.removeItem(k);__ncExportHistory();}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;__ncCurrent=oc;if(oh===null)localStorage.removeItem(k);else localStorage.setItem(k,oh);}var w=['No color combination result to save','No color combination to export','This saved color scheme is not in the current palette','No saved color combinations yet'];document.getElementById('__tbProbe').textContent='NC '+(JSON.stringify(T)===JSON.stringify(w)?'OK':'BAD '+JSON.stringify(T));"], "expect": ["NC OK"], "ref": "第207批：英文态美甲配色页无结果保存/导出、历史配色缺失、无历史搭配提示英文；__ncT。"},
{"slug":"beauty/makeup-shade","clicks":["var C=[],T=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};__lastEmpty=true;var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};try{saveResult();}finally{ToolBox.showToast=oT;}clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&T[0]==='No match under the current filter; nothing saved. View all or change the color family first.';document.getElementById('__tbProbe').textContent='MKS '+(ok?'OK':'BAD C='+JSON.stringify(C)+' T='+JSON.stringify(T));"],"expect":["MKS OK"],"ref":"第216批：英文态试色页无匹配保存提示与清空历史确认英文；__mkT。"},
{"slug":"beauty/hair-color","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg250T==='function'&&__msg250T('确定清空？','Clear all?')==='Clear all?';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg250T==='function'&&__msg250T('确定清空？','Clear all?')==='确定清空？';document.getElementById('__tbProbe').textContent='BT250 '+(ok1&&ok2?'OK':'BAD');"],"expect":["BT250 OK"],"ref":"第250批：美容工具英文/中文提示分支切换。"}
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

  console.log("==== beauty calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
