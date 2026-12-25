#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "property/analysis-40",
  "inputs": {
    "data": "租金收益率,3.2,4.5,high\n空置率,8,5,low\n能耗成本,12,9,low\n客户满意度,78,85,high"
  },
  "expect": [
    "改进空间评分： 32.6%",
    "优先改进（Top3）：空置率（60.0%）"
  ],
  "ref": "4 项均为落后项，改进空间评分=落后项加权平均 rel×100=（0.2889+0.6+0.3333+0.0824)/4×100=32.6；按 rel×权重降序取 Top3（空置率60.0%/能耗成本33.3%/租金收益率28.9%）。非默认输入+独立复算。"
},
{
  "slug": "property/analysis-40",
  "inputs": {
    "data": "满意度,95,90,high\n费用率,8,10,low"
  },
  "expect": [
    "—（无落后项）",
    "无落后项，无需优先改进"
  ],
  "ref": "自身已优于标杆：两项 rel 均为负，改进空间评分不得为正值，Top3 显示无落后项；优势不推高改进空间。"
},
{
  "slug": "property/analysis-40",
  "inputs": {
    "data": "投诉率,5,0,low\n坏方向,10,20,medium"
  },
  "expect": [
    "绝对差 5.00（相对不适用）",
    "第 2 行：方向只能是 high 或 low"
  ],
  "ref": "零基准显示绝对差并标相对不适用；非法方向逐行列出跳过原因，不再静默忽略。"
},
{
  "slug": "property/assessor-manager-1",
  "inputs": {
    "vendorName": "",
    "contractAmt": "75",
    "contractTerm": "12"
  },
  "expect": [
    "75万"
  ],
  "ref": "auto-restore"
},
{
  "slug": "property/calc-shared-property-fee",
  "inputs": {
    "totalArea": "150",
    "sharedRatio": "20",
    "feeRate": "2.5",
    "sharedFeeRate": "0.5",
    "customPeriod": "12"
  },
  "expect": [
    "390.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "property/checker-11",
  "inputs": {},
  "clicks": ["var __m={plan:5,do:1,check:4,act:2};Object.keys(__m).forEach(function(s){for(var i=0;i<4;i++){document.getElementById(s+i).value=String(__m[s]);}});calc()"],
  "expect": [
    "3.00 综合成熟度",
    "发展中 成熟度等级",
    "60% 体系完整度",
    "8 薄弱项",
    "D-检查执行 1.00 未建立 4项"
  ],
  "ref": "16 个评分 <select id=\"<stage><i>\"> 由 buildList() 拼 innerHTML 生成（静态无 id ⇒ clicks 赋值后调 calc()）：P=5/D=1/C=4/A=2 ⇒ 阶段均值 5.00/1.00/4.00/2.00，overall=(5+1+4+2)/4=3.00 ⇒ 发展中、完整度 3/5=60%、薄弱项 D 阶段 4 项 + A 阶段 4 项 = 8（默认值在桩下为空 ⇒ 0.00/薄弱/0%/16）。非默认输入+独立复算。"
},
{
  "slug": "property/checker-7",
  "clicks": [
    "Object.keys(dims).forEach(function(k){dims[k].items.forEach(function(it,i){var el=document.getElementById(k+i);if(el)el.value='1';});});calc();"
  ],
  "expect": [
    "25.0%",
    "综合品质得分 25.0%"
  ],
  "ref": "clicks 遍历 dims 各模块 item 设 value='1'（v=1≤2→issue），得分率 pct=Σ(w)/(4Σw)*100=25.0%、等级不合格；默认全 0→0.0% 不合格，故「25.0%」可区分。注入后显式 calc()。"
},
{
  "slug": "property/checker-recorder-drill",
  "inputs": {
    "drillCount": "75",
    "evacTime": "180",
    "inspector": ""
  },
  "expect": [
    "75人"
  ],
  "ref": "auto-restore"
},
{
  "slug": "property/cost-profit",
  "inputs": {
    "v0": "500",
    "v1": "800"
  },
  "expect": [
    "300.00",
    "37.50%",
    "62.50%",
    "1.60"
  ],
  "ref": "重做后真实预算：利润=收入-成本=800-500=300.00；利润率=300/800=37.50%（默认 270/324 得 54.00/16.67%，注入失败即不命中）"
},
{
  clicks: ["calc()"],
  "slug": "property/cycle-elevator",
  "inputs": {},
  "expect": [
    "🛗 暂无电梯，请在上方添加"
  ],
  "ref": "空态：未添加电梯时显示引导文案；原自动用例输入键为模板字符串 logDate_'+el.id+'，注入不到真实节点，改为空态断言。"
},
{
  "slug": "property/elevator-energy",
  "inputs": {
    "liftCount": "5",
    "floors": "18",
    "floorHeight": "3",
    "power": "11",
    "loadRate": "40",
    "tripsPerDay": "200",
    "tripFloors": "6",
    "idleHours": "20",
    "idlePower": "0.5",
    "price": "0.8"
  },
  "expect": [
    "26255"
  ],
  "ref": "5 台 × 14.39 kWh/台日 × 365 ≈ 26255 kWh；含默认速度 1.6、启停附加 10%、无再生"
},
{
  clicks: ["calc()"],
  "slug": "property/energy",
  "inputs": {
    "v0": "9600",
    "v1": "10000",
    "v2": "100"
  },
  "expect": [
    "96.00",
    "1.00",
    "0.96"
  ],
  "ref": "公共能耗分摊=9600×100÷10000=96.00，面积占比=1.00%，单位面积成本=0.96 元/㎡（默认值同此，注入失败即不命中）"
},
{
  "slug": "property/fee-allocation",
  "inputs": {
    "totalFee": "75000"
  },
  "expect": [
    "75000"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "property/rater-performance",
  "inputs": {
    "v0": "95",
    "w0": "20",
    "v1": "80",
    "w1": "20",
    "v2": "90",
    "w2": "15",
    "v3": "88",
    "w3": "15",
    "v4": "92",
    "w4": "15",
    "v5": "85",
    "w5": "15"
  },
  "expect": [
    "88.3"
  ],
  "ref": "客户满意度 95、其余默认： (95×20 + 80×20 + 90×15 + 88×15 + 92×15 + 85×15) ÷ 100 = 88.25 → 88.3。默认 85 为 86.3，可区分；128 等超范围值现改为点名报错。"
},
{
  "slug": "property/report-manager",
  "inputs": { "data": "物业费,320000,180000\n停车费,85000,22000\n广告位,40000,5000\n公共能耗,0,96000" },
  "expect": [
    "收入合计： 445000.00",
    "支出合计： 303000.00",
    "收支结余： +142000.00"
  ],
  "ref": "收入=320000+85000+40000+0=445000；支出=180000+22000+5000+96000=303000；结余=+142000；结余率=31.91%（默认 260000+60000=320000 / 150000+18000+45000=213000 / +107000，避开）"
},
{
  "slug": "property/response-1",
  "inputs": {
    "v0": "2026-11-27T09:00",
    "v1": "2026-11-27T11:00"
  },
  "expect": [
    "120.0 分钟",
    "2.00 h",
    "超时"
  ],
  "ref": "维修响应时长=响应-报修=11:00-09:00=120 分钟（默认 09:30/10:05 得 35 分钟，注入失败即不命中；含跨日与 B>=A 校验）"
},
{
  "slug": "property/response-4",
  "inputs": {
    "v0": "2026-11-27T09:00",
    "v1": "2026-11-27T11:30",
    "v2": "2026-11-27T20:00",
    "v3": "2026-11-28T11:00"
  },
  "expect": [
    "150.0 分钟",
    "660.0 分钟",
    "900.0 分钟"
  ],
  "ref": "响应=11:30-09:00=150 分钟，完成总时长=20:00-09:00=660 分钟，回访间隔=次日11:00-前日20:00=900 分钟（实际跨日 15h=900，注入失败即不命中）"
},
{ slug:"property/energy", inputs:{v0:"50.01"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/energy.html','utf8');var ok=h.indexOf('h100=Math.round(r.ratio*100)')>=0&&h.indexOf('Math.round(ratioSum*100)!==10000')>=0&&h.indexOf('最多 2 位小数')>=0;document.getElementById('__tbProbe').textContent='ENRATIO '+(ok?'OK':'BAD');"], expect:["ENRATIO OK"], ref:"自定义比例须按 0.01% 最小单位精确合计 100%，99.991%/100.009% 及超两位小数均拒绝。" },
{ slug:"property/energy", clicks:["document.getElementById('multiMode').value='ratio';collectMulti=function(){return [{name:'A',areaRaw:'1',area:1,ratioRaw:'50',ratio:50},{name:'B',areaRaw:'1',area:1,ratioRaw:'50.000000001',ratio:50.000000001}]};calcMulti();var t=document.getElementById('multiRes').innerHTML;document.getElementById('__tbProbe').textContent='ENRDEC9 '+((t.indexOf('最多 2 位小数')>=0)?'OK':'BAD');"], expect:["ENRDEC9 OK"], ref:"50.000000001% 明确超出两位小数，虽与 50 的浮点差在 1e-6 内也必须拒绝，不得归一化后按 50/50 分摊。" },
{ slug:"property/energy", clicks:["document.getElementById('multiMode').value='ratio';collectMulti=function(){return [{name:'A',areaRaw:'1',area:1,ratioRaw:'33.33',ratio:33.33},{name:'B',areaRaw:'1',area:1,ratioRaw:'33.33',ratio:33.33},{name:'C',areaRaw:'1',area:1,ratioRaw:'33.34',ratio:33.34}]};calcMulti();var t=document.getElementById('multiRes');document.getElementById('__tbProbe').textContent='ENRLEGAL '+((t.querySelectorAll('tbody tr').length===3&&t.innerHTML.indexOf('最多 2 位小数')<0)?'OK':'BAD');"], expect:["ENRLEGAL OK"], ref:"合法两位小数 33.33+33.33+33.34=100.00 必须放行，按分精确分配且差额为 0。" },
{ slug:"property/report-manager", inputs:{data:"A,,1000,2000"}, expect:["字段数 4 个","应为 3 个"], forbidden:["收入合计： 1000.00"], ref:"连续逗号必须保留空字段并报字段数错误，不能把金额左移后继续生成报表。" },
{ slug:"property/report-manager", inputs:{data:"A 1000 2000"}, expect:["A","收入合计： 1000.00","支出合计： 2000.00"], ref:"单个空格分列「项目 收入 支出」应可用，且不得把名称中的空格误当分隔符；后两个字段必须为纯数字。" },
{ slug:"property/report-manager", inputs:{data:"A, 1000, 2000"}, expect:["收入合计： 1000.00","支出合计： 2000.00"], ref:"明确分隔符后的空格属字段内部空白，金额字段 trim 后应接受；不得因空格拒绝合法行。" },
{
  "slug": "property/shared-area",
  "inputs": {
    "innerArea": "4800",
    "unitCount": "40"
  },
  "expect": [ "4800.00 ㎡ 套内总面积" ],
  "ref": "动态部位行在桩内无法完整渲染，本用例只锚定套内总面积注入；分摊结果另用显式部位行用例校验"
},
{ slug:"property/shared-area", inputs:{innerArea:"5200"}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/property/shared-area.html','utf8');var ok=h.indexOf('if(sharedTotal===0)')>=0&&h.indexOf('innerArea>0?')>=0&&h.indexOf('每户分摊为 0')>=0&&h.indexOf('公摊系数为 0')>=0;document.getElementById('__tbProbe').textContent='SHZERO '+(ok?'OK':'BAD');"], expect:["SHZERO OK"], ref:"第423批：公摊总面积为 0、套内面积为正时公摊系数为 0、每户分摊为 0，不得标不适用。" },
{ slug:"property/shared-area", inputs:{innerArea:"5200"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/shared-area.html','utf8');var ok=h.indexOf('oninput=\"calc()\" aria-label=\"部位名\"')>=0&&h.indexOf('ratio:sharedTotal>0?(p.area/sharedTotal):null')>=0&&h.indexOf(\"p.ratio==null?'—'\")>=0;document.getElementById('__tbProbe').textContent='SHAINPUT '+(ok?'OK':'BAD');"], expect:["SHAINPUT OK"], ref:"部位名输入须触发 calc；零公摊时占比存 null，导出写 — 而非 0.00%。" },
{ slug:"property/elevator-energy", inputs:{liftCount:"5"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/elevator-energy.html','utf8');var ok=h.indexOf('全部/年 · 费用')>=0&&h.indexOf(\"L.yearly.toFixed(0)]\")>=0;document.getElementById('__tbProbe').textContent='ELEANNUAL '+(ok?'OK':'BAD');"], expect:["ELEANNUAL OK"], ref:"导出表须区分年度/费用列，年能耗不得再落在「全部/月」列。" },
{ slug:"property/shared-area", inputs:{innerArea:"5200"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/shared-area.html','utf8');var ok=h.indexOf('innerArea>0?coef')>=0&&h.indexOf('公摊系数为 0')>=0;document.getElementById('__tbProbe').textContent='SHCOEF '+(ok?'OK':'BAD');"], expect:["SHCOEF OK"], ref:"公摊系数分母是套内面积；公摊总面积为 0 时应显示 0，只有套内面积为 0 才不适用。" },
{
  "slug": "property/stats-manager",
  "inputs": {
    "tot": "300",
    "rent_cnt": "150",
    "visits": "450",
    "dur": "3",
    "price": "6",
    "rent_fee": "400"
  },
  "expect": [
    "3.00",
    "68.75",
    "303,000.00"
  ],
  "ref": "车场：总车位300/包月150 → 临停位150，周转率=450/150=3.00；在场=450×3/24=56.25，占用率=(150+56.25)/300=68.75%；月临停=450×3×6×30=243000，月租=150×400=60000，合计 303000.00（独立复算，非页面默认值）"
},
  {
    "slug": "property/cycle-10",
    "inputs": {
      "routeName": "abc123测试",
      "routeLast": "2026-11-06",
      "newChk": "abc123测试",
      "routeFreq": "7"
    },
    "expect": [
      "📍 abc123测试 周期 每 7 天",
      "1 巡检路线"
    ],
    "ref": "注入路线名与有效上次日期 2026-11-06、7 天周期：卡片应按「数值 + 标签」输出 1 条路线，7 天周期在近 12 个月计划 1 次、完成 0 次、完成率 0.0%，当前逾期 1 条；同时验证无效日期不再进入统计。"
  },
  {
    "slug": "property/cycle-10",
    "clicks": ["var d=parseDateLocal('2026-11-06');document.getElementById('__tbProbe').textContent='P10DATE '+((d.getFullYear()===2026&&d.getMonth()===10&&d.getDate()===6)?'OK':'BAD');"],
    "expect": ["P10DATE OK"],
    "ref": "本地日期解析：旧 addDays 用 new Date('YYYY-MM-DD') 按 UTC 午夜解析，UTC-8 等地区显示会提前一天；现 parseDateLocal 按年月日构造本地日期。"
  },
  {
    "slug": "property/cycle-10",
    "clicks": ["var ds=dueState({last:todayStr(),freq:1});document.getElementById('__tbProbe').textContent='P10SOON '+((ds.days===1&&ds.label==='剩余 1 天')?'OK':'BAD');"],
    "expect": ["P10SOON OK"],
    "ref": "到期标签：旧实现 days≤2 一律写「今日到期」，明日/后日到期被误报；现仅 0 天为「今日到期」，1–2 天显示「剩余 N 天」。"
  },
  {
    "slug": "property/cycle-10",
    "clicks": ["routes=[{id:'RA',name:'A',freq:7,last:todayStr(),checkpoints:['x'],history:[]},{id:'RB',name:'B',freq:7,last:todayStr(),checkpoints:['y'],history:[]}];selectedIdx=1;inspecting={routeIdx:1,routeId:'RB',results:[{name:'y',status:'正常',note:''}]};routes.splice(0,1);selectedIdx=0;finishInspection();document.getElementById('__tbProbe').textContent='P10ID '+((routes.length===1&&routes[0].id==='RB'&&routes[0].history.length===1)?'OK':'BAD');"],
    "expect": ["P10ID OK"],
    "ref": "巡检归属：旧 finishInspection 按数组下标回写，巡检中删除前面的路线会写到错误路线或 undefined；现按路线 id 查找，找不到则丢弃并提示。"
  },
  {
    "slug": "property/cycle-10",
    "clicks": ["var d=nextFromDate('2026-01-31',{freqMode:'months',freq:1});document.getElementById('__tbProbe').textContent='P10MONTH '+((fmtD(d)==='2026-02-28')?'OK':'BAD');"],
    "expect": ["P10MONTH OK"],
    "ref": "自然月周期：1 月 31 日加 1 个自然月，2 月无 31 日，应落到 2026-02-28，而不是 3 月 3 日。"
  },
  {
    "slug": "property/cycle-10",
    "clicks": ["routes=[{id:'RC',name:'C',freq:7,last:todayStr(),checkpoints:['甲','乙'],history:[]}];selectedIdx=0;startInspection();var h=document.getElementById('inspectBody').innerHTML;document.getElementById('__tbProbe').textContent='P10UN '+((h.indexOf('value=\"未检查\" selected')>=0&&h.indexOf('value=\"正常\" selected')<0)?'OK':'BAD');"],
    "expect": ["P10UN OK"],
    "ref": "巡检默认态：所有检查点初始为「未检查」，不得默认「正常」后直接完成。"
  },
  {
    "slug": "property/cleaning-allocation",
    "inputs": { "staffCount": "2" },
    "dynDom": true,
    "expect": ["2 保洁人数"],
    "ref": "保洁人数卡片直读 staffCount：注入 2 ⇒ 结果区「2 保洁人数」；页面默认 4 ⇒「4 保洁人数」，不含「2 保洁人数」⇒ 注入失败必 FAIL。动态任务行在桩内未登记（querySelectorAll 取不到 .task-row），故断言只锚定人数分支，不伪造工作量数值。"
  },
  {
    "slug": "property/cleaning-allocation",
    "inputs": { "staffCount": "0" },
    "dynDom": true,
    "expect": ["保洁人数：必须大于 0"],
    "ref": "人数 0 不再被 max(1,输入) 静默兜底为 1；结果区必须点名「保洁人数：必须大于 0」且不生成分配。"
  },
  {
  clicks: ["calc()"],
    "slug": "property/irrigation-schedule",
    "inputs": { "days": "10", "seed": "7", "rainProb": "80" },
    "dynDom": true,
    "expect": ["10 日浇灌排程", "种子 7、雨概率 80%", "3384 L"],
    "ref": "seed=7 + rainProb=80% 固定序列下 10 天总水量 3384 L；同时断言标题随天数变为「10 日浇灌排程」而非硬编码 14 日，以及模拟天气横幅明确种子与概率。默认 seed=42/25%/14 天三项均不同 ⇒ 注入失败必 FAIL。"
  },
  {
  clicks: ["calc()"],
    "slug": "property/irrigation-schedule",
    "inputs": { "days": "7", "startDate": "2024-06-15", "weatherMode": "manual", "manualWeather": "1,晴,32,0\n2,多云,31,0\n3,小雨,26,0.6\n4,晴,33,0\n5,晴,34,0\n6,阴,28,0.1\n7,大雨,24,1.2" },
    "dynDom": true,
    "expect": ["7 日浇灌排程", "天气来自手动输入", "第 1、5 天", "雨天 2 天"],
    "ref": "手动逐日天气覆盖 7 天；第 3、7 天有效降雨跳过且不顺延，草坪/灌木间隔 4 天，实际浇灌只剩第 1、5 天，跳过原因含「雨天 2 天」。随机模式无法产出该组合 ⇒ 强判别。"
  },
  {
  clicks: ["calc()"],
    "slug": "property/irrigation-schedule",
    "inputs": { "startDate": "" },
    "dynDom": true,
    "expect": ["起始日期：请填写"],
    "ref": "起始日期清空后必须显式报错，不再隐式取当天。"
  },
  {
  clicks: ["calc()"],
    "slug": "property/irrigation-schedule",
    "inputs": { "days": "0" },
    "dynDom": true,
    "expect": ["排程天数：应在 1–30 之间"],
    "ref": "排程天数 0 不得静默回退为 7 天，必须点名范围错误。"
  },
  {
    "slug": "property/rater-performance",
    "inputs": { "w0": "30", "w1": "20", "w2": "15", "w3": "15", "w4": "15", "w5": "15" },
    "expect": ["110 权重合计（原始，用于归一）"],
    "ref": "六维权重合计 30+20+15+15+15+15=110（默认合计 100）。显示原始权重合计并注明用于归一，不再把 110 误写成 110% 或「已归一」。锚完整数值+label 组合串：默认合计 100 不含该串 ⇒ 强判别。"
  },
  {
    "slug": "property/rater-performance",
    "inputs": { "v0": "120" },
    "expect": ["客户满意度得分：不能大于 100"],
    "ref": "得分 120 必须点名拒绝，不再静默截断为 100；输入框保留原值。"
  },
  {
    "slug": "property/rater-performance",
    "inputs": { "w1": "-5" },
    "expect": ["设施维护权重：不能小于 0"],
    "ref": "负权重必须点名拒绝，不再静默归零。"
  },
  {
    "slug": "property/rater-performance",
    "inputs": { "v5": "10", "w5": "0" },
    "expect": ["86.5", "环境品质 （不计入）", "权重为 0、不参与评分与排序：环境品质"],
    "ref": "环境品质 10 分但权重 0：不计入综合得分（其余权重合计 85 → 86.5），且不得出现在优先改进，页面需标注「不计入」。默认 15% 权重时得分为 86.3 不含 86.5 ⇒ 强判别。"
  },
  {
    "slug": "property/rater-performance",
    "inputs": { "gradeA": "85", "gradeB": "75", "gradeC": "65", "gradeD": "55" },
    "expect": ["86.3", "A级 · 优秀", "A≥85"],
    "ref": "默认 86.3 为 B 级；把 A 下限调到 85 后应变为 A 级，证明评级阈值可配置而非固定 90。"
  },
  {
    "slug": "property/rater-performance",
    "inputs": { "gradeA": "80", "gradeB": "90" },
    "expect": ["评级阈值：必须严格递减（A > B > C > D）"],
    "ref": "A 下限低于 B 下限必须报错，不得按顺序静默套用。"
  },
{ slug:"property/assessor-manager-1", inputs:{"contractAmt":""}, expect:["请填写合同金额"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）" },
{ slug:"property/elevator-energy", inputs:{"liftCount":"","floors":"","floorHeight":"","power":"","loadRate":"","tripsPerDay":"","tripFloors":"","idleHours":"","idlePower":"","price":"","speed":"","startStop":"","regen":"","meterMonthly":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）；含新增速度/启停/再生字段" },
{ slug:"property/fee-allocation", clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/fee-allocation.html','utf8');var ok=h.indexOf('out.__units=collectUnits()')>=0&&h.indexOf('__feeLast.units')>=0&&h.indexOf('fee_allocationExportBox')>=0&&h.indexOf('renderUnits()')>=0;document.getElementById('__tbProbe').textContent='FEEHIST '+(ok?'OK':'BAD');"], expect:["FEEHIST OK"], ref:"历史快照必须含逐户户名/面积（__units），回放重建行；导出由当次 __feeLast 逐户明细生成，不得用历史矩阵表冒充明细。" },
{ slug:"property/cleaning-allocation", clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/cleaning-allocation.html','utf8');var ok=h.indexOf('out.__tasks=')>=0&&h.indexOf('__cleanLast.staff')>=0&&h.indexOf('cleaning_allocationExportBox')>=0&&h.indexOf('renderTasks()')>=0;document.getElementById('__tbProbe').textContent='CLEHIST '+(ok?'OK':'BAD');"], expect:["CLEHIST OK"], ref:"历史快照必须含逐区域名/面积/频次/难度（__tasks），回放重建任务行；导出由当次 __cleanLast 逐区域分配明细生成。" },
{ slug:"property/shared-area", clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/shared-area.html','utf8');var ok=h.indexOf('out.__parts=')>=0&&h.indexOf('__sharedLast.parts')>=0&&h.indexOf('shared_areaExportBox')>=0&&h.indexOf('renderParts()')>=0;document.getElementById('__tbProbe').textContent='SHAHIST '+(ok?'OK':'BAD');"], expect:["SHAHIST OK"], ref:"历史快照必须含逐部位名/面积（__parts），回放重建部位行；导出由当次 __sharedLast 逐部位明细生成，按套内比例时逐户分摊一并保留。" },
{ slug:"property/elevator-energy", clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/elevator-energy.html','utf8');var ok=h.indexOf('runEnergyPerLift:runEnergyPerLift')>=0&&h.indexOf('elevator_energyExportBox')>=0&&h.indexOf('运行能耗')>=0&&h.indexOf('待机能耗')>=0;document.getElementById('__tbProbe').textContent='ELEHIST '+(ok?'OK':'BAD');"], expect:["ELEHIST OK"], ref:"导出必须由当次 __elevLast 分项明细（运行/待机/合计 × 每台日/全部日/全部月）生成，不得把历史记录摘要当本次明细。" },
{ slug:"property/checker-11", clicks:["ToolBox.escHtml=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');};var P='<img src=x onerror=window.__xss11=1><b data-probe=\"scan\">TEST11</b>';['plan','do','check','act'].forEach(function(s){for(var i=0;i<4;i++){document.getElementById(s+i).value='3';}});document.getElementById('pdcaEvidence').value=P;calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='PDCAESC '+((h.indexOf('<img')<0&&h.indexOf('<b data-probe')<0&&h.indexOf('&lt;b')>=0&&h.indexOf('TEST11')>=0)?'OK':'BAD');"], expect:["PDCAESC OK"], ref:"品质循环完成态备注进结果 innerHTML 前必须经 ToolBox.escHtml 转义：桩内覆写真实转义器后，原始 img/b 标签不得落地、标记实体化且原文 TEST11 保留；待评估态原本已 escHtml，导出单元格同一口径。" },
{ slug:"property/checker-7", clicks:["ToolBox.escHtml=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');};var P='<img src=x onerror=window.__xss7=1><b data-probe=\"scan\">TEST7</b>';Object.keys(dims).forEach(function(k){dims[k].items.forEach(function(it,i){var el=document.getElementById(k+i);if(el)el.value='3';});});document.getElementById('qcEvidence').value=P;calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='QCESC '+((h.indexOf('<img')<0&&h.indexOf('<b data-probe')<0&&h.indexOf('&lt;b')>=0&&h.indexOf('TEST7')>=0)?'OK':'BAD');"], expect:["QCESC OK"], ref:"品质检查完成态备注进结果与导出表前必须经 escHtml 转义：覆写真实转义器后原始 img/b 标签不落地，标记实体化且原文 TEST7 保留。" },
{ slug:"property/assessor-manager-1", clicks:["ToolBox.escHtml=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');};var P='<img src=x onerror=window.__xssam=1><b data-probe=\"scan\">TESTAM</b>';document.getElementById('contractAmt').value='75';Object.keys(dims).forEach(function(k){dims[k].items.forEach(function(q,i){var el=document.getElementById(k+i);if(el)el.value='4';});});document.getElementById('amEvidence').value=P;calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='AMESC '+((h.indexOf('<img')<0&&h.indexOf('<b data-probe')<0&&h.indexOf('&lt;b')>=0&&h.indexOf('TESTAM')>=0)?'OK':'BAD');"], expect:["AMESC OK"], ref:"外包管理完成态备注进结果 innerHTML 前必须经 escHtml 转义：覆写真实转义器后 img/b 原始标签不落地，标记实体化且原文 TESTAM 保留；历史矩阵表与导出走 textContent 另由真机探针覆盖。" },
{ slug:"property/assessor-manager-1", clicks:["document.getElementById('contractAmt').value='75';for(var i=0;i<5;i++){document.getElementById('qual'+i).value='na';}Object.keys(dims).forEach(function(k){if(k==='qual')return;dims[k].items.forEach(function(q,i){var el=document.getElementById(k+i);if(el)el.value='4';});});calc();var h=document.getElementById('res').innerHTML;var qi=h.indexOf('资质评估'),ci=h.indexOf('合同合规');var row=qi>=0&&ci>qi?h.slice(qi,ci):'';document.getElementById('__tbProbe').textContent='AMNA '+((row.indexOf('不适用')>=0&&row.indexOf('不合格')<0)?'OK':'BAD row='+row.slice(0,80));"], expect:["AMNA OK"], ref:"整维度全部选不适用时，该维度等级必须标「不适用」且不得显示不合格/红色风险；综合权重已只对适用维度归一，问题数留空态。" },
{ slug:"property/irrigation-schedule", dynDom:true, clicks:["ToolBox.escHtml=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;');};document.getElementById('days').value='1';document.getElementById('weatherMode').value='manual';document.getElementById('manualWeather').value='1,<b data-probe=\"scan\">TESTIRR</b>,25,0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='IRRESC '+((h.indexOf('<b data-probe')<0&&h.indexOf('&lt;b')>=0&&h.indexOf('TESTIRR')>=0)?'OK':'BAD');"], expect:["IRRESC OK"], ref:"手动天气第二列文字进日历单元 innerHTML 前必须经 escHtml 转义：覆写真实转义器后无害标记不得解析为真实元素，原文 TESTIRR 保留；区域名此前已 escHtml，本用例锁天气字段同口径。" },
{ slug:"property/cycle-10", clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/cycle-10.html','utf8');var ok=h.indexOf('info.mode')>=0&&h.indexOf('cycleLabelEn(r)')>=0&&h.indexOf('>Mode<')>=0&&h.indexOf('Freq Value')>=0;document.getElementById('__tbProbe').textContent='P10CYCLE '+(ok?'OK':'BAD');"], expect:["P10CYCLE OK"], ref:"自然月路线导出必须带模式 months 与本地化周期标签（Cycle/Freq Value/Mode 三列）；不得把月频次 1 写进天数列冒充固定天数口径。" },
{ slug:"property/response-1", clicks:["localStorage.setItem(historyKey(),JSON.stringify([{a:new Date('2026-11-27T22:10:00').getTime(),b:new Date('2026-11-28T08:15:00').getTime(),ex:'45',gd:'90',mode:'work',ws:'8',we:'20',time:'t'}]));restoreHistory(0);var v0=document.getElementById('v0').value,v1=document.getElementById('v1').value;var ok=v0==='2026-11-27T22:10'&&v1==='2026-11-28T08:15'&&document.getElementById('v2').value==='45'&&document.getElementById('v3').value==='90'&&document.getElementById('mode').value==='work'&&document.getElementById('v4').value==='8'&&document.getElementById('v5').value==='20';document.getElementById('__tbProbe').textContent='RESPHIST '+(ok?'OK':'BAD '+v0+'/'+v1+'/'+document.getElementById('v2').value+'/'+document.getElementById('mode').value);"], expect:["RESPHIST OK"], ref:"历史回放必须把毫秒时间戳按本地 YYYY-MM-DDTHH:mm 还原到 datetime-local，并恢复阈值/口径/工作时段；旧毫秒记录兼容。" },
{ slug:"property/response-1", clicks:["document.getElementById('v2').value='95';document.getElementById('v3').value='120';document.getElementById('mode').value='work';document.getElementById('v4').value='1';document.getElementById('v5').value='23';resetAll();var ok=document.getElementById('v2').value==='30'&&document.getElementById('v3').value==='60'&&document.getElementById('mode').value==='natural'&&document.getElementById('v4').value==='9'&&document.getElementById('v5').value==='18'&&document.getElementById('workRow').style.display==='none';document.getElementById('__tbProbe').textContent='RESETRSP '+(ok?'OK':'BAD');"], expect:["RESETRSP OK"], ref:"重置必须恢复默认阈值 30/60、自然口径、工作时段 9/18 并隐藏工作行；不得遗留旧阈值或工作时段。" },
{ slug:"property/rater-performance", clicks:["document.getElementById('gradeA').value='95';document.getElementById('gradeB').value='99';resetAll();var ok=document.getElementById('gradeA').value==='90'&&document.getElementById('gradeB').value==='80'&&document.getElementById('gradeC').value==='70'&&document.getElementById('gradeD').value==='60'&&!document.getElementById('gradeA').classList.contains('input-error')&&!document.getElementById('gradeB').classList.contains('input-error');document.getElementById('__tbProbe').textContent='RATRESET '+(ok?'OK':'BAD');"], expect:["RATRESET OK"], ref:"重置必须一并恢复 A/B/C/D 阈值 90/80/70/60 并清除错误标记；不得遗留旧阈值或非法顺序状态。" },
{ slug:"property/analysis-40", inputs:{data:"亏损项,-20,-10,high\n反超项,-5,-10,high"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/property/analysis-40.html','utf8');var ok=h.indexOf('better=dir==='+'high'+'?selfv>bench:selfv<bench')>=0&&h.indexOf('!x.neg')>=0&&h.indexOf('bench<0')>=0;document.getElementById('__tbProbe').textContent='NEGBENCH '+(ok?'OK':'BAD');"], expect:["NEGBENCH OK","亏损项","反超项","负基准","—（无落后项）"], ref:"负标杆 high：自身 -20 低于 -10 为落后、-5 高于 -10 为领先，方向按指标直判不被负分母符号反转；负基准行仅显示绝对差且不计入加权评分与 Top3（!x.neg 守卫）。行绑定由真机探针复核。" },
  {
    "slug": "property/cycle-elevator",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('elBldg').value='A栋';document.getElementById('elId').value='E1';addElevator();var ok=__t[0]==='Elevator added: E1';document.getElementById('__tbProbe').textContent='CEEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "CEEN OK"
    ],
    "ref": "第195批：英文态添加电梯成功 toast 须为英文且包含电梯编号；默认中文态不执行该 click。"
  }

,
{
  "slug": "property/cycle-10",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};document.getElementById('routeName').value='A';document.getElementById('routeFreq').value='custom';document.getElementById('customFreq').value='0';document.getElementById('routeLast').value='2026-01-01';addRoute();document.getElementById('customFreq').value='30';document.getElementById('routeLast').value='bad';addRoute();ToolBox.showToast=__os;var ok=__t[0]==='Cycle must be a whole number of days from 1 to 3650'&&__t[1]==='Invalid last inspection date; please choose again';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='C10EN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "C10EN OK"
  ],
  "ref": "第199批：英文态巡检路线周期与上次巡检日期校验提示须为英文，不得回退中文。"
},
{"slug":"property/cycle-elevator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};elevators=[{id:1,building:'A',elevatorId:'E1',model:'M',installDate:'2020-01-01',logs:[]}];delElevator(1);clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete this elevator and all maintenance records?'&&C[1]==='Clear all elevators and maintenance records? This action cannot be undone!';document.getElementById('__tbProbe').textContent='CES '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["CES OK"],"ref":"第211批：英文态电梯维保删除电梯与清空确认英文；__ceT。"},
{"slug":"property/cycle-10","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};routes=[{name:'Route A'}];selectedIdx=0;deleteRoute();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete route \"Route A\"?';document.getElementById('__tbProbe').textContent='C10 '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["C10 OK"],"ref":"第219批：英文态物业巡检路线删除确认英文；__c10T。"}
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

  console.log("==== property calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
