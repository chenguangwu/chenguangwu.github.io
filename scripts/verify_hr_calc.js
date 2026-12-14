#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  {
    slug: "hr/attendance-stats",
    clicks: ["var __cap=null;TBKit={util:{isEn:function(){return false;},exportTable:function(sel,name){__cap={sel:sel,name:name};},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};var __oq=document.querySelector;document.querySelector=function(s){return {querySelectorAll:function(q){return [{tagName:'TR'}];}};};__attendance_statsExport();document.querySelector=__oq;document.getElementById('__tbProbe').textContent='EXPA sel='+(__cap?__cap.sel:'NA')+' name='+(__cap?__cap.name:'NA');"],
    expect: ["EXPA sel=#resultTable name=attendance-stats.csv"],
    ref: "复核失败重做·F-N189 第46批 考勤统计：导出目标应是真实业务明细容器，而非历史记录表。旧实现把 TBKit.util.exportTable 指向 #<pre>Table（历史摘要），修复后指向该页业务明细容器。用例桩捕获 exportTable 的选择器与文件名，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
{
  "slug": "hr/annual-leave-calc",
  "inputs": {
    "tenure": "3",
    "months": "6"
  },
  "expect": [
    "2.5 天"
  ],
  "ref": "工龄3年落入1-10年档=5天，按在职月份折算 5×6/12=2.5 天（默认 1年/12月 得 5.0 天）"
},
{
  "slug": "hr/annual-leave-calc",
  "inputs": { "tenure": "10", "months": "12" },
  "expect": ["10.0 天"],
  "ref": "满 10 年整应落「满10年不满20年」档 = 10 天；原实现 `years <= 10` 误判为 5 天。默认 1 年/12 月输出 5.0 天，注入失败即失配。"
},
{
  "slug": "hr/annual-leave-calc",
  "inputs": { "tenure": "20", "months": "12" },
  "expect": ["15.0 天"],
  "ref": "满 20 年整应落「满20年」档 = 15 天；原实现 `years <= 20` 误判为 10 天。"
},
{
  "slug": "hr/annual-leave-calc",
  "inputs": { "tenure": "20", "months": "13" },
  "expect": ["工作月数须为 0–12 的整数（按整月折算）；超过 12 个月请修正，不会自动截断。"],
  "ref": "工作月数填 13：旧实现 Math.min 静默夹到 12 并仍出 15 天；现直接报超限并停止计算，提示修正。默认 12 个月 ⇒ 不命中提示。"
},
{
  "slug": "hr/annual-leave-calc",
  "inputs": { "tenure": "3", "months": "6.5" },
  "expect": ["工作月数须为 0–12 的整数（按整月折算）"],
  "ref": "小数月数 6.5：旧实现 parseInt 静默截断为 6（少算 0.5 个月），现要求整数并提示按整月折算；如需按天折算应改用年假折算工具。默认 12 ⇒ 不命中。"
},
{
  "slug": "hr/annual-leave-calc",
  "inputs": { "tenure": "", "months": "12" },
  "expect": ["请填写累计工龄与本年工作月数后再计算"],
  "ref": "空工龄不再 parseFloat(...)||0 兜底成 0 天，改为显式提示。默认 1/12 不出现该提示。"
},
{
  "slug": "hr/assessor-training-hr",
  "inputs": {
    "trainees": "45",
    "hours": "24",
    "preScore": "6.0",
    "postScore": "8.0",
    "satisfaction": "9.0",
    "passRate": "92"
  },
  "expect": [
    "82.9/100"
  ],
  "ref": "L1=9.0×10=90、L2=92、L3=min(100,(8-6)/6×100×2)=66.667，(90+92+66.667)/3=82.889→82.9（默认 30/16/5.5/7.8/8.5/88 得 85.5）"
},
{
  "slug": "hr/assessor-training-hr",
  "inputs": {
    "trainees": "30",
    "hours": "16",
    "preScore": "8.5",
    "postScore": "6.0",
    "satisfaction": "7.5",
    "passRate": "80"
  },
  "expect": [
    "51.7/100",
    "L2学习层-技能（能力提升率）：0/100"
  ],
  "ref": "负增长夹取：满意度 7.5→L1=75、通过率 80→L2=80；能力 8.5→6.0 为负提升，旧实现 L3=min(100,-17.6×2)=-35.3 击穿 0 下限并拉低总分 ⇒ 现夹到 0，综合=(75+80+0)/3=51.7。默认 5.5→7.8 为正增长、综合 85.5，两条均不命中。"
},
{
  "slug": "hr/assessor-training-hr",
  "inputs": {
    "trainees": "30",
    "hours": "16",
    "preScore": "8.0",
    "postScore": "15.0",
    "satisfaction": "8.0",
    "passRate": "85"
  },
  "expect": [
    "参训人数与时长须为非负数，能力/满意度评分须在 0–10 分、通过率须在 0–100% 之间"
  ],
  "ref": "能力评分超出 0–10 分（15 分）原实现照算并让 L3 溢出 100；现拦截提示。默认 7.8 分不出现该提示。"
},
{
  "slug": "hr/attendance-stats",
  "inputs": {
    "workDays": "20",
    "lateFine": "30",
    "earlyFine": "25",
    "absentFine": "300"
  },
  "expect": [
    "465 元 扣款合计"
  ],
  "ref": "扣款合计 = 迟到 3×30 + 早退 3×25 + 旷工 1×300 = 465 元（页面默认考勤明细口径；默认费率 20/20/200 下同一明细为 320 元）。原第二条锚「100.0% 良好」在默认态同样输出，属不依赖注入的静态锚，判别器回退默认值后仍 PASS ⇒ 已删除；现仅保留 465 单锚，回退默认即失配（0 逃生）。"
},
{
  "slug": "hr/bandwidth-1",
  "inputs": {
    "v0": "10000",
    "v1": "25"
  },
  "expect": [
    "7500.00"
  ],
  "ref": "薪酬带宽：下限=10000×(1−25%)=7500.00（默认 8000/30 得 5600.00，注入失败即不命中）"
},
{
  "slug": "hr/calc-81",
  "inputs": {
    "v0": "3000",
    "v1": "1.5"
  },
  "expect": [
    "4500.00"
  ],
  "ref": "内推激励=内推基数×达成系数=3000×1.5=4500.00（默认 2000/1.2 得 2400.00，注入失败即不命中）"
},
{
  "slug": "hr/comp-time-calculator",
  "inputs": {
    "hours": "6",
    "dayType": "weekend",
    "workday": "8"
  },
  "expect": [
    "0.8 天"
  ],
  "ref": "W5-B 休息日补休按 1:1 小时折算：6 ÷ 8 = 0.8 天（旧实现误用 2 倍工资倍数 ⇒ 6×2/8 = 1.5 天）。默认 12h/工作日/8h 得 0.0 天，不复现。"
},
{
  "slug": "hr/comp-time-calculator",
  "inputs": {
    "hours": "96",
    "dayType": "weekend",
    "workday": "8"
  },
  "expect": [
    "12.0 天"
  ],
  "ref": "W5-B 核心回归：96h 休息日加班 ÷ 8h/天 = 12.0 天（旧实现 96×2/8 = 24.0 天）。"
},
{
  "slug": "hr/comp-time-calculator",
  "inputs": { "hours": "8", "dayType": "weekend", "workday": "16" },
  "expect": ["每日标准工时应在 4–12 小时之间"],
  "ref": "每日工时 16h 超出输入框 max=12，原实现照算并产出 16h 口径的补休天数；现拦截提示。默认 12h/8h 不出现该提示。"
},
{
  "slug": "hr/comp-time-calculator",
  "inputs": { "hours": "", "dayType": "weekend", "workday": "8" },
  "expect": ["请填写加班时长与每日标准工时"],
  "ref": "空加班时长不再 parseFloat||0 兜底为 0，改为显式提示。默认 12h 不出现该提示。"
},
{
  "slug": "hr/comp-time-calculator",
  "inputs": {
    "hours": "96",
    "dayType": "holiday",
    "workday": "8"
  },
  "expect": [
    "288.0 h"
  ],
  "ref": "W5-B 法定节假日口径：支付 300% 工资且不可补休，可补休天数记 0；折算加班费工时 = 96×3 = 288.0 h（旧实现按 3 倍折算成 36.0 天）。默认 12h/工作日 ⇒ 18.0 h，不命中；不锚「0.0 天」，避免默认态逃生。"
},
{
  "slug": "hr/comp-time-calculator",
  "inputs": {
    "hours": "96",
    "dayType": "weekday",
    "workday": "8"
  },
  "expect": [
    "144.0 h"
  ],
  "ref": "W5-B 工作日口径：延时加班支付 150% 工资、不折算补休；折算加班费工时 = 96×1.5 = 144.0 h（旧实现按 1.5 倍折算成 18.0 天）。默认 12h/工作日 ⇒ 18.0 h，不命中；不锚「0.0 天」，避免默认态逃生。"
},
{
  "slug": "hr/gross-up-calculator",
  "inputs": {
    "afterTax": "12000",
    "rate": "0.2",
    "threshold": "5000"
  },
  "expect": [
    "15680.56"
  ],
  "ref": "二分迭代反算税前：net=gross×(1-0.20)−税(max(0,gross×0.8−5000)) 收敛于 15680.56（默认 8000/0.225/5000 得 10451.61）"
},
{
  "slug": "hr/performance-ranking",
  "inputs": {
    "v0": "85",
    "v1": "100",
    "v2": "78",
    "v3": "6",
    "v4": "20"
  },
  "expect": [ "85.00 归一化得分", "1.17 z 分数", "87.8% 百分位（估算）", "约第 2 名 / 20 人" ],
  "ref": "归一化 = 85÷100×100 = 85.00；z = (85−78)÷6 = 1.1667→1.17；正态 CDF Φ(1.1667)=0.8783→87.8%；估算名次 = round(20×(1−0.8783)) = round(2.434) = 2，即约第 2 名 / 20 人。默认 80/100/82/8/30 的 z=−0.25、百分位 40.1%、名次约第 18 名，四个锚点均不命中。"
},

{
  "slug": "hr/performance-score",
  "inputs": {
    "excellentPct": "50",
    "failPct": "15"
  },
  "expect": [
    "88.1 88.1 优秀"
  ],
  "ref": "优秀比例 50% → exCount=round(4×0.5)=2，张三(加权 90×0.5+85×0.3+88×0.2=88.1)由第2名升为「优秀」（默认 20% 时 exCount=1 → 张三为「良好」）"
},
{
  "slug": "hr/social-insurance",
  "inputs": {
    "salary": "15000",
    "base": "12000"
  },
  "expect": [
    "7,212.00 元"
  ],
  "ref": "缴费基数 12000：单位 37.6%=4512.00、个人 22.5%=2700.00，合计 7212.00 元（页面/复制/导出统一两位小数；默认基数 10000 得 6,010.00 元）"
},
{
  "slug": "hr/analysis-29",
  "inputs": {
    "begin": "220",
    "head": "200",
    "left": "18",
    "rep": "24000",
    "ramp": "2",
    "out": "30000"
  },
  "expect": [
    "离职率： 8.57%",
    "离职总成本： 972000.00",
    "人均离职成本： 54000.00"
  ],
  "ref": "口径修正（平均在职人数）：期初 220 + 期末 200 ⇒ 平均 210，离职率=18/210=8.57%（旧实现 18/200=9.00%，期末口径在缩编期系统性高估）；替换成本=18×24000=432000；产能爬坡损失=18×2×30000×0.5=540000 → 离职总成本=972000.00，人均=972000/18=54000.00。默认 130/120/15 → 平均 125、离职率12.00%，注入失败即不命中"
},
{
  "slug": "hr/analysis-29",
  "inputs": {
    "begin": "130",
    "head": "120",
    "left": "-3"
  },
  "expect": [
    "离职人数与成本参数不能为负数"
  ],
  "ref": "负离职人数原实现产出负离职率与负成本并正常渲染；现拦截。默认 15 人不出现该提示。"
},
  // 注：hr/analysis-conversion-recruit 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  "slug": "hr/annual-leave-prorate",
  "inputs": {
    "start": "2026-02-01",
    "years": "12",
    "end": "2026-12-31"
  },
  "expect": [
    "9.15 天"
  ],
  "ref": "工龄 12 年→基数 10 天；当年在职 334/365 → 折算精确值 10×334/365=9.15 天（原用例 expect 命中 date input 回显；默认 3-15 入职/5年 得 4.00 天）"
},
{
  "slug": "hr/generator-36",
  "inputs": {
    "docType": "1",
    "company": "验收测试公司",
    "effDate": "2026-01-01",
    "ver": "V9.2"
  },
  "expect": [
    "《请假流程》",
    "验收测试公司",
    "版本 V9.2"
  ],
  "ref": "页面已改为按制度类型输出完整条款文本（默认 docType=0 员工手册 / 示例科技有限公司 / V1.0）。注入 docType=1（请假流程）、公司名与版本号 ⇒ 标题《请假流程》、抬头公司名与版本 V9.2 三个专属串出现；默认态分别输出《员工手册》、示例科技有限公司、版本 V1.0，三串均不命中。"
},
{
  "slug": "hr/recruitment-funnel",
  "inputs": {
    "position": "Java工程师",
    "preset": "campus"
  },
  "expect": [
    "1.50%"
  ],
  "ref": "预设切校园招聘（2000→30）：整体转化率 30/2000×100=1.50%（原用例 expect 命中 select.value 回显；默认技术岗 500→10 得 2.00%）"
},
{
  "slug": "hr/recruitment-funnel",
  "clicks": ["var s=String(__rfExport);var needle='widthPct=maxCount>0?cur/maxCount*100:0';document.getElementById('__tbProbe').textContent='F463HR '+(s.indexOf(needle)>=0?'OK':'BAD');"],
  "expect": ["F463HR OK"],
  "ref": "第463批复核失败重做：__rfExport() 全零漏斗时 maxCount=0，原 `stages[i].count/maxCount*100` 得 0/0=NaN，导出表 Width 列写「NaN%」（页面柱宽早已按 0 处理，仅导出遗漏）。修复为 `maxCount>0 ? count/maxCount*100 : 0`，全零导出 0.0%、非零仍按基准比例。真机 JSDOM 另验 8/8（全零无 NaN、比例正确）。用例锁源码守卫存在，判别器注入失败（守卫回退）时探针变 BAD。"
},
{
  "slug": "hr/stats-funnel-recruit",
  "inputs": {
    "c1name": "渠道A", "c1cost": "100", "c1resume": "100", "c1interview": "50", "c1offer": "10", "c1hire": "5",
    "c2name": "渠道B", "c2cost": "200", "c2resume": "100", "c2interview": "50", "c2offer": "10", "c2hire": "6",
    "c3name": "渠道C", "c3cost": "300", "c3resume": "200", "c3interview": "60", "c3offer": "10", "c3hire": "3"
  },
  "expect": [
    "¥600 总花费（元）",
    "14 总入职（人）",
    "¥43 平均单入职成本（元）",
    "3.50% 整体转化率"
  ],
  "ref": "三渠道注入（默认内推 10000/200/7、网站 30000/400/3、猎头 60000/30/5）⇒ 总花费 100+200+300=¥600、总入职 5+6+3=14、整体转化 14/400=3.50%、平均单入职 600/14=¥42.86→¥43；单渠道转化 5.00%/6.00%/1.50% 与 3.50% 不重合。原注入入职 5+6+4=15 与默认总数 7+3+5=15 相同，锚「15」属逃生项，故 c3hire 改为 3，并把锚收紧为带单位整串。"
},
  // 注：hr/stats-report-attendance 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  "slug": "hr/tracking-hours",
  "inputs": {
    "required": "50",
    "deadline": "2025-12-31",
    "dept": "研发部"
  },
  "expect": [
    "62%"
  ],
  "ref": "人均学时 (45+38+20+40+12)/5=31，平均完成率 31/50=62%（原用例 via=delEmp 命中兜底删行后的破坏态 37%；默认要求 40h 得 78%）"
}
,
{
  "slug": "hr/tracking-hours",
  "inputs": { "required": "50", "dept": "研发部" },
  "clicks": ["emps[0].hours=-5;calc();"],
  "expect": ["已完成学时不能为负数，请修正后再计算"],
  "ref": "负学时原实现照算并把完成率拉低（甚至负百分比）；现拦截提示，且不渲染结果表。默认 45h 不出现该提示。"
},
{
  "slug": "hr/tracking-hours",
  "inputs": { "required": "0", "dept": "研发部" },
  "expect": ["请填写大于 0 的达标学时要求"],
  "ref": "要求学时为 0 原实现静默 return、页面无任何反馈；现显式提示。默认 40h 不出现该提示。"
},
{
  "slug": "hr/recruitment-funnel",
  "inputs": {},
  "clicks": ["stages[0].count=-1;calc();"],
  "expect": ["各阶段人数不能为负数，请修正后再计算"],
  "ref": "负人数原实现产出负转化率/负流失率；现拦截提示。默认漏斗（简历→…）不出现该提示。"
},
{
  "slug": "hr/recruitment-funnel",
  "inputs": {},
  "clicks": ["stages[1].count=stages[0].count+10;calc();"],
  "expect": ["后一阶段人数不能多于前一阶段"],
  "ref": "后一阶段人数多于前一阶段时原实现算出 >100% 转化率；现拦截并指出越界阶段。默认单调递减漏斗不出现该提示。"
},
{
  "slug": "hr/hris-zizhuyuaiduibijisuanqi",
  "inputs": { "v0": "50", "v1": "90" },
  "expect": ["35.7% HRIS 评分占比"],
  "ref": "注入非默认 v0=50/v1=90（默认70/85）→ HRIS 评分占比=v0/(v0+v1)=50/140=35.7%（另一项 AI 64.3%）；35.7% 默认态不含，0 逃生。第653批标签由「权重占比」改为「评分占比（非资源权重）」。"
},
{
  "slug": "hr/hris-zizhuyuaiduibijisuanqi",
  "inputs": { "v0": "80", "v1": "80" },
  "expect": ["成熟度均衡，建议 HRIS 与 AI 并行推进", "50.0%"],
  "ref": "均衡分支：注入 80/80（默认70/85）→ 差距 |80−80|=0 ≤5 ⇒ 推荐「成熟度均衡，建议 HRIS 与 AI 并行推进」，权重 80/160=50.0%。默认态输出「AI 智能优先」与 54.8%，两条均不命中；若均衡判据缺失（旧版 A>B 二选一）则只会输出「AI 智能优先」，本用例即 FAIL。"
},
{
  "slug": "hr/hris-zizhuyuaiduibijisuanqi",
  "inputs": { "v0": "120", "v1": "80" },
  "expect": ["成熟度评分需在 0–100 之间"],
  "ref": "越界分支：注入 120/80（默认70/85）→ 评分超出 0–100，页面拦截并提示「⚠ 成熟度评分需在 0–100 之间」，不再输出 40/权重等结果。默认态无该提示串；若缺范围校验，120 会被当作有效值算出差距 40 并评「HRIS 自助优先」，本用例即 FAIL。"
},
  {
    "slug": "hr/eap-xinli-zixun-weiji-ziyuan",
    "inputs": { "v0": "30", "v1": "100" },
    "expect": ["2 类服务包"],
    "ref": "互换按钮已移除：A=30、B=100 ⇒ 强度≥40 命中标准型、2 类服务包。默认 800/60 为全面型 3 类，注入失败不命中。"
  },
  {
    slug: "hr/performance-score",
    clicks: ["dims=[{name:'业绩',weight:100}];emps=[{name:'张三',scores:[-5]}];renderDims();renderEmps();calc();"],
    expect: ["评分须填写 0–100 之间的数值（当前输入：-5）"],
    ref: "把张三第一维业绩分改为 −5 ⇒ 旧实现照算（加权分被拉低、排名与强制分布失真，无提示）；现于计算前逐项校验并提示。默认全部分数在 0–100 内 ⇒ 不命中。",
  },
  {
    slug: "hr/performance-score",
    clicks: ["dims[0].weight=70;calc();"],
    expect: ["权重合计 120.0 %，与 100% 相差 20.0 %"],
    ref: "把第一维权重从默认 50 改为 70 ⇒ 合计 120%，页面仍按比例归一算分，但必须提示合计与差值；默认 50/30/20=100 ⇒ 无提示，不命中。",
  },
  {
    slug: "hr/recruitment-funnel",
    inputs: { position: "测试岗" },
    clicks: ["stages=[{name:'简历',count:100},{name:'面试',count:20},{name:'Offer',count:5}];renderStages();calc();"],
    expect: ["“面试”环节流失最严重（流失率 80.0%，环节通过率 20.0%）"],
    ref: "100→20→5：简历→面试流失 80 人为最大流失环节（面试→Offer 流失 75%）；旧实现把流失率误标为「通过率仅 80.0%」。默认技术岗预设不同 ⇒ 注入失败不命中。",
  },
  {
    slug: "hr/recruitment-funnel",
    inputs: { position: "校招岗" },
    clicks: ["stages=[{name:'简历',count:100},{name:'面试',count:-5},{name:'Offer',count:10}];renderStages();calc();"],
    expect: ["各阶段人数不能为负数，请修正后再计算。"],
    ref: "面试人数为 −5 ⇒ 旧实现照算并产出负转化率；现于计算前拦截。默认技术岗各阶段非负 ⇒ 注入失败不命中（兜底 addStage 只追加 0 人阶段，也不会产生负值）。",
  },
  {
    slug: "hr/annual-leave-prorate",
    inputs: { start: "2024-03-15", end: "2024-12-31", years: "12" },
    clicks: ["calcTool()"],
    expect: ["8.00 天", "8 天"],
    ref: "法定折算分母固定 365（《企业职工带薪年休假实施办法》第5/12条），闰年不得按 366：2024 为闰年，在职 292 天，10×292/365=8.00 → 8 天；旧实现按 366 得 7.98 天，本锚即变红。默认 2026/工龄5 ⇒ 4.00 天/4 天，注入失败不命中。",
  },
  {
    slug: "hr/annual-leave-prorate",
    inputs: { start: "2026-06-01", end: "2026-12-31", years: "12" },
    clicks: ["calcTool()"],
    expect: ["214 天", "5.5 天"],
    ref: "2026 平年：6-01 至 12-31 含首尾共 214 天；基数 10 天 × 214/365 = 5.86 → 取 0.5 天档 5.5 天。默认 3-15 入职/工龄 5 ⇒ 292 天/4 天，注入失败不命中。",
  },
  {
    "slug": "hr/gross-up-calculator",
    "inputs": {
      "afterTax": "12000",
      "rate": "0.2",
      "threshold": "0"
    },
    "expect": [
      "16546.88"
    ],
    "ref": "边界例：起征点 0 是合法值。旧实现 `threshold || 5000` 把 0 吞成 5000，起征点 0 与 5000 输出完全相同（15680.56）；现 0 原样进算，二分反算税前 16,546.88、税后 12,000.00。默认态 8000/0.225/5000 不命中。"
  },
  {
    "slug": "hr/recruitment-funnel",
    "inputs": { "position": "前端工程师" },
    "clicks": ["stages.forEach(function(s,i){if(i>0)s.count=0;});calc()"],
    "expect": [" · —"],
    "ref": "边界负例：漏斗上一阶段为 0 时转化率 0/0 无定义，旧实现 `count || 1` 会把分母兜成 1 并给出 0% 或放大比率；现显示 —（不可计算）。默认各阶段人数均为正、全部比率有限，不出现「 · —」。"
  },
{ slug:"hr/assessor-training-hr", inputs:{"trainees":"","hours":"","preScore":"","postScore":"","satisfaction":"","passRate":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
  {
    slug: "hr/stats-funnel-recruit",
    clicks: ["var __rec=null,__mount=null;if(typeof TBKit==='undefined'){globalThis.TBKit={};}TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return false;};TBKit.util.diffBox=TBKit.util.diffBox||function(){};TBKit.history=TBKit.history||{};TBKit.history.last=function(){return null;};TBKit.history.list=function(){return [];};TBKit.history.record=function(r){__rec=r;};TBKit.history.mount=function(sel,fn){__mount=fn;};TBKit.matrix=TBKit.matrix||{};TBKit.matrix.table=function(){};function __fv(id,v){document.getElementById(id).value=v;}__fv('c1name','渠道A');__fv('c1cost','100');__fv('c1resume','20');__fv('c1interview','10');__fv('c1offer','5');__fv('c1hire','2');__fv('c2name','渠道B');__fv('c2cost','80');__fv('c2resume','10');__fv('c2interview','5');__fv('c2offer','3');__fv('c2hire','1');__fv('c3name','渠道C');__fv('c3cost','60');__fv('c3resume','8');__fv('c3interview','4');__fv('c3offer','2');__fv('c3hire','1');calc();__stats_funnel_recruitResText=function(){return 'TESTRES';};__stats_funnel_recruit_last=0;try{__stats_funnel_recruitExtras();}catch(e){}var n=__rec?Object.keys(__rec).filter(function(k){return FUNNEL_KEYS.indexOf(k)>=0;}).length:0;var savedC3=__rec&&__rec.c3hire, savedN=n;document.getElementById('c3name').value='当前C';document.getElementById('c3hire').value='9';if(__mount){__mount({c1name:'旧A',c1cost:'10',c1resume:'5',c1interview:'3',c1offer:'2',c1hire:'1'});}var restored=document.getElementById('c1name').value==='旧A'&&document.getElementById('c3name').value===''&&document.getElementById('c3hire').value==='';document.getElementById('__tbProbe').textContent='FUNNEL '+(savedC3==='1'&&savedN===18&&restored?'OK':'BAD n='+savedN+' c3='+savedC3+' restored='+restored);"],
    expect: ["FUNNEL OK"],
    ref: "第827批：三组渠道 18 字段全部写入历史（旧实现 slice(0,12) 丢掉第三组）。探针校验记录字段数 18 且 c3hire=1（非默认 5）；默认态不执行 clicks ⇒ 零逃生。并校验不完整旧记录恢复前清空 18 字段、仅回填已有键（c3 不再混入当前值）。"
  },
  {
    slug: "hr/tracking-hours",
    clicks: ["var t=new Date(Date.now()+1*86400000);document.getElementById('deadline').value=t.toISOString().slice(0,10);calc();"],
    expect: ["需每天补训 ≥", "截止前合计完成 50 学时"],
    ref: "剩余 ≤7 天按日均补训：默认 5 人缺口合计 50 学时（45/38/20/40/12，要求 40），1 天内截止须给出每日补训量并明确合计完成量；旧实现一律按周均 ceil(缺口÷周数)，1 天缺口被摊成周速率。"
  },
  {
    slug: "hr/tracking-hours",
    clicks: ["var t=new Date(Date.now()-2*86400000);document.getElementById('deadline').value=t.toISOString().slice(0,10);calc();"],
    expect: ["已逾期"],
    ref: "截止日早于今天须显示「已逾期 N 天」；旧实现 daysLeft<=0 统一显示「N 天前」，当天附近会出现「0 天前」歧义。"
  },
  {
    slug: "hr/tracking-hours",
    clicks: ["var t=new Date(Date.now()+90*86400000);document.getElementById('deadline').value=t.toISOString().slice(0,10);calc();"],
    expect: ["建议每周补训 ≥", "日均约"],
    ref: "剩余 >7 天按周均并附日均参考：90 天窗口下输出周均学时与日均约值；旧实现无日均、周数兜底至少 1。"
  },
  {
    slug: "hr/performance-ranking",
    inputs: { v0: "95", v1: "90", v2: "80", v3: "8", v4: "20" },
    expect: ["团队最高分不能低于本人得分"],
    ref: "本人 95 > 最高 90：旧实现归一化截到 100 且「与最高分差」出现负值；现拦截并提示核对最高分。默认 80/100 不命中。"
  },
  {
    slug: "hr/performance-ranking",
    inputs: { v0: "80", v1: "90", v2: "95", v3: "8", v4: "20" },
    expect: ["团队平均分不能高于团队最高分"],
    ref: "平均分 95 > 最高 90 数据自相矛盾；旧实现照算 z 分数；现拦截。默认 82/100 不命中。"
  },
  {
    slug: "hr/performance-ranking",
    inputs: { v0: "80", v1: "100", v2: "82", v3: "8", v4: "6.5" },
    expect: ["团队人数须为不小于 1 的正整数"],
    ref: "团队人数 6.5 为小数：旧实现接受小数并在名次输出四舍五入；现要求正整数。默认 30 不命中。"
  },
  {
    slug: "hr/social-insurance",
    clicks: ["var s=String(__siExport);var zh=s.indexOf('扣除个人五险一金后（未计个税）')>=0;var en=s.indexOf('After employee contributions (before tax)')>=0;var head=s.indexOf('险种')>=0&&s.indexOf('Employer Rate (%)')>=0;var old=s.indexOf('Net Salary')<0;document.getElementById('__tbProbe').textContent='SI '+(zh&&en&&head&&old?'OK':'BAD zh='+zh+' en='+en+' head='+head+' old='+old);"],
    expect: ["SI OK"],
    ref: "源码守卫：导出表头按当前语言生成（险种/Employer Rate 双语标签）、末行标明「扣除个人五险一金后（未计个税）」/英文 before tax，旧固定 Net Salary 串已移除；真实 CSV 标签由 Puppeteer 真机核验。旧实现中文导出也用英文表头，末行固定标 Net Salary（实际只扣个人五险一金、未扣个税）。"
  },
  {
    slug: "hr/recruitment-funnel",
    clicks: ["stages[1].count=20.5;calc();"],
    expect: ["各阶段人数须为非负整数，不可填写小数。"],
    ref: "人数填 20.5：旧实现按未舍入值算转化率、页面 Math.round 显示人数，展示与比率口径不一致；现拦截小数。默认漏斗均为整数 ⇒ 不命中。"
  },
  {
    slug: "hr/recruitment-funnel",
    clicks: ["stages[1].count='';calc();"],
    expect: ["请填写各阶段人数（不可留空）。"],
    ref: "清空人数旧实现 `+this.value` 直接变 0 参与计算；现按空值拦截，不当作 0。默认态不出现该提示。"
  },
  {
    slug: "hr/recruitment-funnel",
    clicks: ["var __called=0;if(typeof TBKit==='undefined'){globalThis.TBKit={};}TBKit.util=TBKit.util||{};TBKit.util.isEn=function(){return false;};TBKit.util.exportTable=function(){__called++;};stages[1].count=-5;__rfExport();document.getElementById('__tbProbe').textContent='RFBLOCK '+(__called===0?'OK':'BAD '+__called);"],
    expect: ["RFBLOCK OK"],
    ref: "非法（负人数）状态下导出不得生成 CSV：旧导出独立读取阶段数据、不复用计算校验，错误状态仍导出含负流失/负人数的表；现导出前复用同一校验并拦截。"
  }
  ,{ slug:"hr/performance-ranking", inputs:{v0:"20",v1:"100",v2:"50",v3:"10",v4:"1"}, expect:["团队仅 1 人时，本人得分、团队最高分与平均分应相同且标准差为 0"], ref:"第404批：一人团队的本人/最高/平均/标准差必须自洽，不能对不可能组合继续估算名次。" }
  ,{ slug:"hr/performance-ranking", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hr/performance-ranking.html','utf8');var ok=h.indexOf(\"rec.__tbv='2'\")>0&&h.indexOf('该共享历史来自旧版快照')>0;document.getElementById('__tbProbe').textContent='PRHIST '+((ok)?'OK':'BAD');"], expect:["PRHIST OK"], ref:"第405批：共享历史保存版本并完整收集空值；旧记录清空五项并提示，不混用当前输入。" }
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

  console.log("==== hr calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
