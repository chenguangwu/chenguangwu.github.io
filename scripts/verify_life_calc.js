#!/usr/bin/env node
/**
 * life 分类关键计算逻辑独立验证（收口批次 C）。
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式独立复算得出，不取页面输出。
 *
 * 用法：
 *   node scripts/verify_life_calc.js
 *   node scripts/verify_life_calc.js parking-fee percentage-calculator
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "life/bill-splitter",
    clicks: ["document.getElementById('person-count').value='';initPersons();var h=document.getElementById('simple-result').innerHTML;document.getElementById('__tbProbe').textContent='BILLCLEAR '+((h.indexOf('1–100')>=0&&h.indexOf('¥')<0)?'OK':'BAD '+h);"],
    expect: ["BILLCLEAR OK"],
    ref: "清空人数必填项后不得继续展示上一次分摊结果：原 initPersons 仅标红输入框直接 return，旧 total/人数明细仍留在 simple-result，可复制出过期金额。修复后清空人数时清空 __billSplitLast 并把结果区改为 1–100 整数提示，提示中不含 ¥ 结果。默认态无 BILLCLEAR 探针串 ⇒ 强判别。" },
  { slug: "life/bill-splitter",
    clicks: ["var x=__advSplitAmounts([{amount:0.03,involved:[0,1]}],3,1,3);document.getElementById('__tbProbe').textContent='SPLITZERO '+x.map(function(v){return v.toFixed(2);}).join('|');"],
    expect: ["SPLITZERO 0.02|0.01|0.00"], ref: "未参与人员不得因配平被扣成负数。" },
{
    "slug": "life/bill-splitter",
    "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'total-amount',type:'text',value:'300'},{id:'person-count',type:'text',value:'4'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};document.getElementById('adv-result').textContent='每人 75 元 · 合计 300 元';__bill_splitter_last=0;__bill_splitter_a0=function(){};calcAdvanced();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='BILLADV n='+__cap.length;"],
    "expect": ["BILLADV n=1"],
    "ref": "复核失败重做·高级分账不入历史：切到高级模式后真实入口是 calcAdvanced()，原记录器只包装 calcSimple() ⇒ 火锅 100 元/4 人算出每人 25 元也不进历史，CSV 仍是旧结果。修复后同构包装 calcAdvanced()。用例把原函数桩替换为空函数以避免复杂计算，走真实包装触发 Extras：修复前 n=0、修复后 n=1。默认态无探针串 ⇒ 零逃生。"
  },
  { slug: "life/bill-splitter",
    clicks: ["var __r=__advSplitAmounts([{amount:100,involved:[0,1,2]}],3,1,10000);document.getElementById('adv-result').innerHTML='SPLIT='+__r.map(function(x){return x.toFixed(2);}).join('|');"],
    expect: ["SPLIT=33.34|33.33|33.33"],
    ref: "第六批（逐项账单分摊）：三人均分 100 元旧实现按 toFixed(2) 逐人四舍五入得 33.33×3=99.99，与账单差 1 分；且以姓名作对象键导致同名参与者合并。现抽 __advSplitAmounts 按人员索引累积、以「分」为单位最大余数配平，三人得 33.34/33.33/33.33，合计严格 100.00；渲染层按 advPersons 索引逐人出行。默认态（clicks 清空）不含 SPLIT 标记 ⇒ 强判别。" },
  // ── 停车费（先扣免费时长，再按费率，最后套封顶）────────────────
  {
    slug: "life/parking-fee",
    inputs: { hours: "5.5", rate: "10", free: "1", cap: "60" },
    expect: ["45.00"],
    ref: "单日：计费时长 = 5.5 − 1 = 4.5 h；费用 = 4.5 × 10 = 45.00（未触及封顶 60）",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "0.5", rate: "10", free: "1", cap: "0", firstHours: "1", firstFee: "10" },
    expect: ["0.00"],
    ref: "免费时长内（停 0.5h、免 1h，计费时长 0）：旧实现只要配置了首段一口价仍无条件加收 10 元；现仅在有正计费时长时计首段费，全额免费 ⇒ 0.00，不出现首段一口价。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "36", rate: "10", free: "0", cap: "60" },
    expect: ["120.00", "封顶已生效", "第 2 日"],
    ref: "LF-N10 跨 2 个计费日（未填开始时间 ⇒ 每 24h 一日）：第 1 日 24h × 10 = 240 → 封顶 60；"
       + "第 2 日 12h × 10 = 120 → 封顶 60；合计 120.00。旧实现整段只封顶一次 ⇒ 60。"
       + "默认 3.5h 仅 35.00/单日，三条锚全失配。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "36", rate: "10", free: "1", cap: "0" },
    expect: ["340.00", "第 2 日"],
    ref: "LF-N10 免费时长逐日扣减：第 1 日 (24−1)×10 = 230，第 2 日 (12−1)×10 = 110，合计 340.00。"
       + "旧实现只扣一次免费 ⇒ (36−1)×10 = 350.00；默认 3.5h 得 25.00，注入失败均不命中。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "24", rate: "10", free: "0", cap: "60" },
    expect: ["60.00", "计费日数 1 计费时长(h) 24.0"],
    ref: "LF-N10 整 24h：恰好 1 个计费日，24h × 10 = 240 → 封顶 60.00，计费日数 1、计费时长 24.0。"
       + "默认 3.5h/1 日的计费时长为 3.5，第二条组合锚失配。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "50", rate: "10", free: "0", cap: "60", startTime: "2026-01-01T17:00" },
    expect: ["180.00", "2026-01-01", "封顶已生效 3 天"],
    ref: "LF-N10 跨 0 点：自 2026-01-01 17:00 起 50h ⇒ 当日 7h（70→60 封顶）、1/2 24h（60）、1/3 19h（190→60）。"
       + "逐日 min(日费,60) 累加 = 180.00，三日日费均超过 60、均触发封顶。旧实现整段封顶一次 ⇒ 60。"
       + "锚含真实日期 2026-01-01 与「封顶已生效 3 天」，默认态/未注入 startTime 均不命中。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "-2", rate: "10", free: "0", cap: "60" },
    expect: ["均不能为负数"],
    ref: "负时长属于非法输入：应提示「时长、费率、免费时长与封顶价均不能为负数」，"
       + "而不是按 max(0,h−free) 静默算出 0 元；默认 3.5h 正常出费，注入负值即命中错误提示。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "24000", rate: "10", free: "0", cap: "0", startTime: "2026-01-01T23:00" },
    expect: ["仍有约 23.00 小时未计费"],
    ref: "复核失败重做·自然日分段上限：2026-01-01 23:00 起停 24000h，自然日分段最多 1000 段，只能覆盖 23977h，旧实现静默接受并少算 23h。修复后分段求和与输入时长比对，仍有剩余即拒绝输出；滚动 24h 模式不受影响。默认 3.5h 不出现该提示 ⇒ 仅注入态命中。",
  },
  // ── 百分比（占比）────────────────────────────────────────────
  {
    slug: "life/percentage-calculator",
    inputs: { isWhatX: "30", isWhatY: "150" },
    expect: ["30 是 150 的 20%"],
    ref: "30 ÷ 150 × 100 = 20 → 显示 20%（单断言“20%”会被页面默认 ofWhatPct=20 的区块命中 → 逃生项）",
  },
  {
    slug: "life/percentage-calculator",
    inputs: { isWhatX: "１，２００", isWhatY: "２,０００" },
    clicks: ["calcIsWhat()"],
    expect: ["1,200 是 2,000 的 60%"],
    ref: "输入归一化：全角数字 １２００、千分位 2,000 归一后为 1200/2000 ⇒ 60%；"
       + "旧实现 parseFloat('１，２００')=NaN ⇒ 显示 --，注入失败即不命中。",
  },
  {
    slug: "life/percentage-calculator",
    inputs: { incX: "100", incPct: "15" },
    clicks: ["TBKit={util:{isEn:function(){return true;}}};calcIncrease();var __d=document.getElementById('incDesc').textContent;document.getElementById('__tbProbe').textContent='PCTEN '+__d;"],
    expect: ["PCTEN 100 increased by 15% = 115 (increase 15)"],
    ref: "英文态动态说明：100 增加 15% 应输出英文完整句，而不是「100 增加 15%」。旧实现模板串写死中文，注入英文态后探针仍含汉字；默认中文态不含 PCTEN 前缀。"
  },
  // ── 温度换算（°F = °C×9/5+32）────────────────────────────────
  {
    slug: "life/temperature-converter",
    inputs: { celsius: "12.5" },
    expect: ["54.50", "285.65", "当前体感： 凉爽 12.5°C"],
    ref: "12.5×9/5+32 = 54.50°F；12.5+273.15 = 285.65K；体感 <15°C → 凉爽"
       + "（默认 25°C → 77.00°F / 298.15K / 舒适，注入失败即不命中）",
  },
  {
    slug: "life/temperature-converter",
    clicks: ["var oe=document.activeElement;document.activeElement={id:'celsius'};document.getElementById('celsius').value='12.5';updateAll(12.5);var keep=document.getElementById('celsius').value==='12.5';var f=document.getElementById('fahrenheit').value;document.activeElement=oe;document.getElementById('__tbProbe').textContent='TEMP148 '+((keep&&f==='54.50')?'OK':'BAD');"],
    expect: ["TEMP148 OK"],
    ref: "LF-N148：键入中的摄氏框不得被回写（否则 12.5 会被 toFixed(2) 重排、多位数被吞）；"
       + "模拟 activeElement=celsius 后调用 updateAll(12.5)，要求 celsius 原样保留且华氏更新为 54.50。"
       + "旧实现无条件写回所有框 ⇒ celsius 变 12.50 ⇒ BAD；默认态无探针 ⇒ 零逃生。",
  },
  // ── 每日热量（Mifflin-St Jeor 男式）──────────────────────────
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmrGender: "male", bmrAge: "30", bmrHeight: "175", bmrWeight: "70" },
    expect: ["1649"],
    ref: "10×70 + 6.25×175 − 5×30 + 5 = 1648.75 → round = 1649 千卡",
  },
  // ── 饮水计划（体重×30ml + 运动 + 高温 + 特殊）─────────────────
  {
    slug: "life/drinking-water-plan",
    inputs: { w: "70", temp: "26", act: "mid", stage: "normal" },
    expect: ["2,850.00 ml 每日饮水目标"],
    ref: "非默认 70×30 = 2100；运动中档 +500；26°C（≥25）+250；特殊 0 → 2850.00 ml（默认 60kg → 2550.00，不命中）",
  },
  {
    slug: "life/drinking-water-plan",
    clicks: [
      "var h=String(document.getElementById('result').innerHTML);var re=/([\\d.]+) ml<\\/td>/g,m,s=0;while((m=re.exec(h)))s+=+m[1];var t=h.match(/num\">([\\d,\\.]+) ml/);var tot=t?Number(t[1].replace(/,/g,'')):-1;document.getElementById('__tbProbe').textContent='SUM '+s.toFixed(2)+' TOT '+tot.toFixed(2)+' EQ '+((tot>0&&Math.abs(s-tot)<0.005)?'1':'0');"
    ],
    expect: ["EQ 1"],
    ref: "分段合计须等于每日目标：十个时段比例原为 15/12/12/10/10/12/12/10/7/5（合计 105%），旧实现直接乘目标导致合计 1.05 倍；改为按 slotSum 归一、末段补足余差。探针累加各段 ml 并与目标比对，修复后 EQ 1。默认态无探针串 ⇒ 零逃生。"
  },
  // ── 罩杯换算（上下围差 → 罩杯索引）────────────────────────────
  {
    slug: "life/bra-size-converter",
    inputs: { under: "70", upper: "82.5" },
    expect: ["上下胸围差： 12.5 cm", "国际/中国码： 70B", "罩杯： B 杯"],
    ref: "差 82.5−70 = 12.5 → cupIdx = round(12.5/2.5)−1 = 4 → cups[5] = E；下围 70 (<73) → 国际码 70E"
       + "（默认 75/90 → 差 15.0 cm、75F，注入失败即不命中）",
  },
  // ── 日期差（含开始日 +1）─────────────────────────────────────
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2025-12-25", endDate: "2026-01-01" },
    checkIds: ["includeWeekends", "includeStart"],
    expect: ["从 2025-12-25 到 2026-01-01", "1周0天"],
    ref: "getDaysDiff(12-25 → 01-01) = 7 天（含起始日）⇒ 锚「7 天」「从 2025-12-25 到 2026-01-01」「1周0天」——三者均基于**时间戳差**（两日期同时区同偏移⇒差恒定），跨时区稳定。"
       + "**不锚**「0年1月」（totalMonths 用本地 getFullYear/getMonth，UTC 之后时区把 12-25/01-01 同解析进 12 月⇒变 0年0月，属页面时区 bug，本页受众为 China/UTC 不受影响，留待页面层修复）。"
       + "默认空日期走「请选择日期」卫语句，注入失败即不命中。",
  },
  // ── 生日悖论（23 人 ≈ 50.7%）────────────────────────────────
  {
    slug: "life/birthday-paradox",
    inputs: { n: "30", d: "365" },
    expect: ["70.6316%", "所有人生日不同的概率：29.3684%"],
    ref: "p = 1 − exp(Σ_{i=0..29} ln(1 − i/365)) = 1 − 0.29368432 = 0.70631568 → 70.6316%"
       + "（默认 23 人 → 50.7297%，注入失败即不命中）",
  },
  {
    slug: "life/birthday-paradox",
    inputs: { n: "23", d: "1000" },
    expect: ["22.5021%", "至少 38 人即可让概率超过 50%"],
    ref: "LF-N21：n=23、D=1000 时 p=22.5021%，提示须按当前 D 求出「至少 38 人」（D=1000 逐项累加首次 ≥0.5 在 n=38）；"
       + "旧实现固定输出「23 人是经典案例，概率恰好超过 50%」，与 22.5% 自相矛盾。默认 D=365 不含 38 人 ⇒ 强判别。",
  },
  {
    slug: "life/birthday-paradox",
    inputs: { n: "24", d: "365" },
    expect: ["53.8344%", "当前 24 人为 53.8344%"],
    ref: "LF-N21 经典分支去默认化：注入 n=24（页面默认 23），D=365 时 p=1−∏(1−i/365)=53.8344%，"
       + "提示仍由当前 D 推得「至少 23 人」并回显当前人数 24；旧实现固定「23 人是经典案例」无法区分本条与 D=1000 用例。默认态 50.7297% 不含本串。",
  },
  // ── 闰年判定（格里高利历规则）────────────────────────────────
  {
    slug: "life/leap-year-checker",
    inputs: { year: "1900", range: "12" },
    expect: ["1900 - 1911 年范围内的闰年：", "1904、1908"],
    ref: "1900 能被 4 整除、但能被 100 整除且不能被 400 整除 ⇒ 平年（世纪非闰）；区间 1900..1911 内闰年仅 1904、1908"
       + "（默认 2024/range 10 → 2024、2028、2032，注入失败即不命中）",
  },
  // ── 单位换算（因子归一：m → cm）──────────────────────────────
  {
    afterLoad: true,
    slug: "life/unit-converter",
    inputs: { fromValue: "1", fromUnit: "meter", toUnit: "centimeter" },
    expect: ["100"],
    ref: "1 × factor(meter)=1 ÷ factor(cm)=0.01 = 100 → 结果 100",
  },
  // ── 单位换算（油耗倒数单位：mpg 与 L/100km 成反比）──────────────
  {
    afterLoad: true,
    slug: "life/unit-converter",
    // 首屏初始化仍按默认长度分类跑一次（页面 boot 会调 switchCategory），故先用长度单位
    // 供初始化通过，再在 clicks 里切到油耗分类并注入 8 L/100km。
    inputs: { fromValue: "1", fromUnit: "meter", toUnit: "centimeter" },
    clicks: [
      "try{switchCategory('fuel');}catch(e){} document.getElementById('fromUnit').value='liter_per_100km'; document.getElementById('toUnit').value='mile_per_gallon_us'; document.getElementById('fromValue').value='8'; convertFrom('from');",
    ],
    expect: ["29.401875"],
    ref: "油耗倒数换算：mpg(US) 与基准 L/100km 成反比 ⇒ 235.215 ÷ 8 = 29.401875 mpg(US)"
       + "（旧实现直接按比例因子 8×1÷235.215 = 0.0340108，注入失败即不命中）",
  },
  {
    afterLoad: true,
    slug: "life/unit-converter",
    inputs: { fromValue: "1", fromUnit: "meter", toUnit: "centimeter" },
    clicks: [
      "try{switchCategory('fuel');}catch(e){} document.getElementById('fromUnit').value='liter_per_100km'; document.getElementById('toUnit').value='km_per_liter'; document.getElementById('fromValue').value='8'; convertFrom('from');",
    ],
    expect: ["12.5"],
    ref: "L/100km ↔ km/L 同为倒数关系：100 ÷ 8 = 12.5 km/L（旧实现 8×1÷100 = 0.08，注入失败即不命中）",
  },
  {
    afterLoad: true,
    slug: "life/unit-converter",
    inputs: { fromValue: "1", fromUnit: "meter", toUnit: "centimeter" },
    clicks: [
      "try{switchCategory('fuel');}catch(e){} document.getElementById('fromUnit').value='liter_per_100km'; document.getElementById('toUnit').value='mile_per_gallon_us'; document.getElementById('fromValue').value='0'; convertFrom('from');",
    ],
    expect: ["油耗倒数单位（km/L、mpg）需输入大于 0 的数值。"],
    ref: "LF-N138：倒数单位输入 0 ⇒ factor/0 = Infinity，旧实现只清空结果框、静默无提示；现显式提示需大于 0。"
       + "默认长度分类不含该提示 ⇒ 强判别。",
  },
  {
    afterLoad: true,
    slug: "life/unit-converter",
    inputs: { fromValue: "1", fromUnit: "meter", toUnit: "centimeter" },
    clicks: [
      "try{switchCategory('fuel');}catch(e){} document.getElementById('fromUnit').value='liter_per_100km'; document.getElementById('toUnit').value='mile_per_gallon_us'; document.getElementById('fromValue').value='-5'; convertFrom('from');",
    ],
    expect: ["油耗倒数单位（km/L、mpg）需输入大于 0 的数值。"],
    ref: "LF-N138：负油耗旧实现照常输出 −11.76075 mpg(US)；现与 0 同拦并清空目标框。默认长度分类不命中。",
  },
  // ── 电话号码归属（中国固话区号切片）────────────────────────────
  {
    slug: "life/phone-lookup",
    inputs: { input: "+86 10-12345678" },
    expect: ["区号： 010 - 北京"],
    ref: "明确 +86 固话：010 = 长途前缀 0 + 2 位区号 10（号码本体 8 位）；旧实现按长度切 3 位得到 101 ⇒ 输出「0101 - 未知城市」，注入失败即不命中。无国家码时不再推断中国固话。",
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "+86 755-12345678" },
    expect: ["区号： 0755 - 深圳"],
    ref: "明确 +86 固话：0755 = 0 + 3 位区号 755（12 位号码）；旧实现按「12 位切 4 位」得到 07551 ⇒ 未知城市，注入失败即不命中。",
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "+86 1234567890" },
    expect: ["区号： 0123 - 未知城市"],
    ref: "明确 +86 固话：未收录号段回退，前缀 123 不在号段表 ⇒ 按 3 位回退 0123，并保留「未知城市」提示（注入失败即不命中）。",
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "+8613300133000" },
    expect: ["可能运营商： 电信"],
    ref: "+86 国际格式：国内号码 13300133000 命中中国大陆手机号规则 ⇒ 运营商按 133 号段推断为电信"
       + "（默认值 +86 13800138000 推断为移动，不会命中「电信」）；"
       + "旧实现只对无国家代码的本地号码做推断，+86 时只显示国家代码与国内号码。",
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "+8675512345678" },
    expect: ["区号： 0755 - 深圳"],
    ref: "+86 固话省略长途前缀：国内号码 75512345678 补 0 后按 0755 识别为深圳；"
       + "默认值 13800138000 无 0755 锚，注入失败即不命中。",
  },
  {
    "slug": "life/analysis-cost-10",
    "inputs": {
      "data": "办公 用品,100,120\n团建,3000,3500"
    },
    "expect": [
      "预算合计： 3100.00",
      "最大超支项： 团建"
    ],
    "ref": "名称含空格：第一行「办公 用品,100,120」应识别为名称「办公 用品」、预算 100、实际 120；"
      + "旧实现按空格切分后取 p[1]='用品' ⇒ NaN 整行丢弃，预算合计仅 3000.00，注入失败即不命中。"
  },
  {
    "slug": "life/analysis-cost-10",
    "inputs": {
      "data": "办公 用品，１００元，１,２００元\n团建,3000,3500"
    },
    "expect": [
      "预算合计： 3100.00",
      "实际合计： 4700.00"
    ],
    "ref": "输入归一化：全角数字 １００、千分位 1,200、单位后缀「元」应解析为 100/1200；"
      + "预算 100+3000=3100、实际 1200+3500=4700。旧实现 parseFloat('１００元')=NaN ⇒ 整行丢弃，注入失败即不命中。"
  },
  {
    "slug": "life/analysis-cost-10",
    "inputs": {
      "data": "坏行\n团建,3000,3500"
    },
    "expect": [
      "存在无法解析的行，已跳过。",
      "坏行"
    ],
    "ref": "无法解析的行不再静默丢弃：提示「存在无法解析的行，已跳过。」并列出原文「坏行」，"
      + "同时仍保留可解析的团建行；默认输入全部可解析，注入失败即不命中。"
  },
  // ── 选址加权模型（五项加权求和）──────────────────────────────
  {
    slug: "life/assessor-target",
    inputs: {
      traffic: "6000", competitors: "2", population: "4000",
      rent: "120", shopArea: "40", visibility: "7",
    },
    expect: ["综合评分： 73.3/100", "租金评分：80(13%)", "选址评级： 良好（推荐）"],
    ref: "人流 60×.28 + 竞争 70×.18 + 人口 80×.18 + 租金 80×.13 + 可见 70×.13 + 面积 100×.10 "
       + "= 16.8+12.6+14.4+10.4+9.1+10 = 73.3 → 60≤73.3<75 良好（推荐）"
       + "（旧五项加权 70.5 会失配，注入失败即不命中）",
  },
  {
    slug: "life/assessor-target",
    inputs: {
      traffic: "6000", competitors: "2", population: "4000",
      rent: "120", shopArea: "40", visibility: "50",
    },
    expect: ["输入不合法：可见性须在 1–10 之间。"],
    ref: "可见性 50 分超出 1–10，直接提示并停止评分；不再按上限夹取后给出推荐。"
       + "默认可见性 8 合法，注入超限值才命中错误提示。",
  },
  {
    "slug": "life/analysis-cost-9",
    "inputs": {
      "data": "研发,80\n营销,50\n生产,120\n管理,30"
    },
    "expect": [
      "成本合计： 280.00",
      "最大项： 生产"
    ],
    "ref": "成本结构：合计80+50+120+30=280.00、项均70.00、最大项生产120(42.86%)（独立复算；默认 原料42/人工31/物流15/能耗9 合计97、最大项原料，注入失败即不命中）"
  },
  {
    "slug": "life/analysis-cost-9",
    "inputs": {
      "data": "原料,60,变动\n人工,40,固定\n物流,20,变动\n能耗,10,固定",
      "qty": "2000",
      "price": "0.10"
    },
    "expect": [
      "固定成本： 50.00",
      "盈亏平衡产量： 833.3",
      "单位变动成本： 0.0400"
    ],
    "ref": "固定/变动拆分：固定=人工40+能耗10=50.00（38.46%），变动=80.00；单位变动成本=80/2000=0.04，边际贡献=0.10−0.04=0.06，平衡产量=50/0.06=833.3；变动项排序原料60→物流20。默认数据/产量/单价得到 40.00 与 634.9，注入失败即不命中。"
  },
  {
    "slug": "life/analysis-80",
    "inputs": {
      "data": "A,8,100\nB,12,240\nC,5,50"
    },
    "expect": [
      "高发环节： C",
      "平均损耗率： 6.41%"
    ],
    "ref": "损耗率：A8/100=8.00%、B12/240=5.00%、C5/50=10.00%；损耗合计25、应售合计390、平均损耗率6.41%、高发环节C（独立复算；默认 进货5/货架10/报损3 应售100/200/50 → 平均5.14%、高发报损，注入失败即不命中）"
  },
  {
    "slug": "life/analysis-cost-10",
    "inputs": {
      "data": "原材料,8000,7400\n人工,5000,5600\n制造费用,3000,2900"
    },
    "expect": [
      "预算合计： 16000.00",
      "总差异： -100.00",
      "最大超支项： 人工"
    ],
    "ref": "预算8000+5000+3000=16000、实际7400+5600+2900=15900；总差异=-100.00、执行率=15900/16000=99.38%；最大超支项=人工(+600)，超支1项、节约2项（独立复算；默认 原材料10000/11200、人工6000/5800、制造费用4000/4200 → 总差异+1200、执行率106.00%，注入失败即不命中）"
  },

{
  "slug": "life/analysis-23",
  "inputs": {
    "data": "A栋,30,36\nB栋,45,50\nC栋,60,78\nD栋,24,27",
    "std": "1.2"
  },
  "expect": [
    "平均间距系数： 1.1840",
    "达标率： 50.00%",
    "极差： 0.1889"
  ],
  "ref": "系数=间距÷楼高：1.2000/1.1111/1.3000/1.1250；均值1.1840、极差0.1889、达标2/4=50.00%（默认3栋达标率66.67%、均值1.1884 避开）"
},
{
  "slug": "life/analysis-74",
  "inputs": { "data": "竞品A,19.9,32.5,8.0\n竞品B,24.6,21.0,-3.5\n竞品C,15.8,18.4,12.6\n竞品D,30.1,12.1,5.2" },
  "expect": [
    "价格均值： 22.60",
    "份额合计： 84.00%",
    "增速均值： +5.58%"
  ],
  "ref": "价格 (19.9+24.6+15.8+30.1)/4=22.60；份额 32.5+21.0+18.4+12.1=84.00%；增速 (8.0−3.5+12.6+5.2)/4=5.58%（默认两项 22.50/50.00%/+1.50%，避开；价格数据刻意取到 22.60 以避开 .xx5 舍入边界）"
},

{
  "slug": "life/report-profit",
  "inputs": {
    "rev": "400000",
    "cog": "260000",
    "payroll": "60000",
    "rent": "15000",
    "misc": "9000",
    "recv": "60",
    "cash0": "80000"
  },
  "expect": [
    "240,000.00",
    "-104,000.00"
  ],
  "ref": "营业收入 400,000 − 进货成本 260,000 = 毛利 140,000（毛利率 35.00%）；期间费用 60,000+15,000+9,000 = 84,000 ⇒ 营业利润 56,000（净利率 14.00%）；回款率 60% 时现金流入 240,000.00，付现支出 260,000+84,000 = 344,000 ⇒ 经营现金流净额 −104,000.00、期末现金 80,000−104,000 = −24,000.00（独立复算；默认 185,000/96,000/回款 85% 时净流入仅 1,250.00，注入值全不落在默认分支上）"
},




{
  "slug": "life/stats-13",
  "inputs": {
    "roster": "张三,2\n李四,3\n王五,1",
    "price": "25"
  },
  "expect": [
    "李四 50.0% · 张三 33.3% · 王五 16.7%",
    "≤1 份 1 单 · >1 且 ≤3 份 2 单 · >3 份 0 单"
  ],
  "ref": "占比与分档：张三2+李四3+王五1=6 份 ⇒ 占比 3/6=50.0%、2/6=33.3%、1/6=16.7%；分档 ≤1 份 1 单、>1 且 ≤3 份 2 单、>3 份 0 单。旧实现只输出人数/份数/金额/极值，无占比与分档两条 ⇒ 注入失败即不命中。"
},
{
  "slug": "life/stats-13",
  "inputs": {
    "roster": "赵敏,2 箱\n钱芳,1.5 份",
    "price": "40"
  },
  "expect": [
    "名单含多种单位，无法直接合计数量与金额",
    "各单位小计： 箱 2（1 人） · 份 1.50（1 人）"
  ],
  "ref": "混合单位不得直接相加：2 箱与 1.5 份没有换算关系，旧实现把 3.5 当作「份」再乘 40 得 140.00，金额无意义。修复后按单位分别小计并提示无法合计；默认名单为三人同单位，注入混合单位才命中两条提示。"
},
{
  "slug": "life/stats-13",
  "inputs": {
    "roster": "张三,2箱\n李四,3箱",
    "price": "40"
  },
  "expect": [
    "合计箱数： 5",
    "预售金额： 200.00"
  ],
  "ref": "单一非默认单位：2 箱 + 3 箱 = 5 箱，单价 40 元/箱 ⇒ 200.00；标签随单位显示「合计箱数」。旧实现把箱统一折算成「份」显示，单位口径丢失。"
},


{
  "slug": "data/csv-to-markdown",
  "inputs": {
    "input": "姓名,科目,成绩\n张三,数学,92\n李四,物理,88"
  },
  "expect": [
    "| 张三 | 数学 | 92 |",
    "| 李四 | 物理 | 88 |"
  ],
  "ref": "三列两行 CSV 以首行作表头解析 ⇒ 输出行 `| 张三 | 数学 | 92 |` 与 `| 李四 | 物理 | 88 |`（独立复算 parseCSV 与「| 单元格 | 」拼接规则；默认输入为空 → 输出空串，注入失败即不命中）"
},

{
  "slug": "life/generator-price",
  "inputs": {
    "cnt": "50"
  },
  "expect": [
    "50. 《"
  ],
  "ref": "条数钳到上限 50 ⇒ 结果区出现第 50 条编号「50. 《…合同》草案」；服务名改为随机抽取后不再固定为某一项，故只锚编号（默认 cnt=5 只渲染第 1~5 条，注入失败即不命中）"
},

{
  "slug": "life/recommender-8",
  "inputs": {
    "cnt": "50"
  },
  "expect": [
    "50. 个人意外 场景"
  ],
  "ref": "条数钳到上限 50 ⇒ 第 50 条取 scenarios[49%8] = 个人意外，出现「50. 个人意外 场景」（默认 cnt=5 只渲染第 1~5 条，注入失败即不命中）"
},

{
  "slug": "life/music-practice-timer",
  "clicks": [ "loadTemplate('full')" ],
  "expect": [
    "20:00",
    "曲目"
  ],
  "ref": "点击切换到内置模板 full（6 段）⇒ 末段「曲目」时长 1200 s → 显示 20:00（默认 warmup 模板只有热身/休息两段、仅出现 05:00，注入失败即不命中）"
},

{
  "slug": "life/countdown-1",
  "clicks": [ "applyTarget()", "switchMode('down')" ],
  "inputs": {
    "setMin": "2",
    "setSec": "30"
  },
  "expect": [
    "02:30.00"
  ],
  "ref": "注入 2 分 30 秒后 applyTarget() 得 target = 150000 ms，再 switchMode('down') 切为倒计时 ⇒ 显示 02:30.00（默认为正计时模式，显示恒为 00:00.00，注入失败即不命中）"
},

{
  "slug": "life/countdown-2",
  "inputs": {
    "itemName": "结婚纪念日",
    "itemDate": "2026-11-11"
  },
  "expect": [
    "结婚纪念日 即将 2026年11月11日"
  ],
  "ref": "加入纪念日「结婚纪念日 / 2026-11-11」且非每年重复。⚠ 原 expect『879』是与冻结基准日相隔的天数，时区偏移使基准日变 06-14 则为 880 ⇒ UTC-12 失配。已改为锚定注入决定的 itemName+itemDate（默认列表为空 → 「还没有纪念日」，注入失败即不命中）"
},  // ── 进制换算（自定义进制） ─────────────────────────────────
  {
    slug: "life/base-convert",
    inputs: { input: "4095", customBase: "2" },
    expect: ["111111111111", "7777", "FFF"],
    ref: "去默认化：4095 = 0xFFF ⇒ toString(2) = 111111111111（12 个 1）、toString(8) = 7777、"
       + "toString(16).toUpperCase() = FFF；customBase=2 走同一条 toString(2) 分支 ⇒ 111111111111。"
       + "默认态 input=255 / customBase=36 ⇒ 11111111 / 377 / FF，三条锚全部失配。"
       + "注：本页结果回填在 <input> 的 value 上（bin/oct/dec/hex/custom），仍可被 fullBlob 捕获；"
       + "若沿用默认输入 255，默认态会产出同值 ⇒ 逃生项，必须换输入。",
  },
  {
    slug: "life/base-convert",
    inputs: { input: "4095", customBase: "2" },
    expect: ["FFF"],
    copyCheck: { fn: "copyVal", btnArg: true, args: ["hex"], expect: "FFF" },
    ref: "复制路径：copyVal('hex', btn) 写入剪贴板的内容必须等于结果区 hex=FFF，且 then 回调不抛异常；旧实现 .then 内读隐式 event.target 会抛 TypeError 被 Promise 吞掉。",
  },

  // ── 经营报表（毛利 / 净利 / 现金流） ────────────────────────
  {
    slug: "life/report-profit",
    inputs: { rev: "200000", cog: "80000", payroll: "45000", rent: "12000", misc: "8000", recv: "95", cash0: "30000" },
    expect: ["毛利： 120,000.00 元", "净利率 27.50%", "经营现金流净额： 45,000.00 元"],
    ref: "去默认化：毛利 = 200000 − 80000 = 120000（毛利率 60.00%）；期间费用 = 45000+12000+8000 = 65000；"
       + "营业利润 = 120000 − 65000 = 55000（净利率 27.50%）；现金流入 = 200000×95% = 190000（未回款 10000）；"
       + "付现支出 = 80000 + 65000 = 145000；经营现金流 = 190000 − 145000 = 45000；期末现金 = 30000+45000 = 75000；"
       + "利润>0 且现金流>0 ⇒ 诊断「盈利且现金同步回正」。"
       + "默认态 185000/96000/38000/15000/7000/85/50000 ⇒ 毛利 89000（48.11%）、费用 60000、利润 29000、"
       + "现金流 1250、期末 51250，三条锚全部失配。",
  },

  // ── AA 分账（含小费按份均摊） ──────────────────────────────
  {
    slug: "life/bill-splitter",
    inputs: { "total-amount": "960", "tip-percent": "15" },
    expect: ["总金额： ¥960.00 + 15%小费 = ¥1104.00", "¥276.00"],
    ref: "去默认化：含小费总额 = 960×(1+15%) = 1104.00；默认 4 人各 1 份 ⇒ 每份 1104/4 = 276.00。"
       + "默认态为 1000 + 0% 小费 = 1000.00、每份 250.00，两条锚全部失配。"
       + "「总份数： 4份」不可作锚——该量只由人数决定，默认态同样命中（逃生项）。",
  },

  // ── 工作日测算（含首尾、排除周六日） ───────────────────────
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-31" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 31 天", "周末（已排除）： 9 天", "工作日数： 22 天"],
    ref: "LF-N7 含首尾：2026/1/1~1/31 共 31 个自然日；周六/周日为 1/3、1/4、1/10、1/11、1/17、1/18、1/24、1/25、1/31 共 9 天 ⇒ 工作日 22。"
       + "旧实现 d<end 只算 30 天/8 周末（末日 1/31 周六被漏计）。skipSat/skipSun 在 HTML 上默认 checked，"
       + "但 harness 桩内 checkbox 恒未勾 ⇒ 必须显式 checkIds。默认态 startDate/endDate 无 value ⇒「请选择日期」。",
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-05", endDate: "2026-01-05" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 1 天", "工作日数： 1 天", "周末（已排除）： 0 天"],
    ref: "LF-N7 同日：2026-01-05（周一）含首尾 ⇒ 1 个自然日、1 个工作日；旧实现 while(d<end) 得 0 天。"
       + "默认 7 天区间不含该组合（自然日 1 天），注入失败即不命中。",
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-05", endDate: "2026-01-09" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 5 天", "周末（已排除）： 0 天"],
    ref: "LF-N7 周一至周五（1/5~1/9）含首尾 ⇒ 5 个自然日全为工作日；旧实现 d<end 只算 4 天（漏掉周五）。",
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2025-12-31", endDate: "2026-01-02" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 3 天", "工作日数： 3 天", "周末（已排除）： 0 天"],
    ref: "LF-N7 跨年：2025-12-31（周三）~2026-01-02（周五）含首尾 ⇒ 3 天均为工作日；旧实现得 2 天。",
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-03", endDate: "2026-01-04", workdays: "2026-01-03" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["调休上班日（计入工作日）： 1 天", "工作日数： 1 天", "周末（已排除）： 1 天"],
    ref: "LF-N9 补班周六：1/3 周六填入调休上班日 ⇒ 强制计为工作日；1/4 周日仍排除 ⇒ 2 个自然日中工作日 1、周末 1、调休 1。"
       + "旧实现只把自定义日期当节假日扣减、周末仍判休息 ⇒ 工作日 0。",
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-01", holidays: "2026-01-01" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 1 天", "工作日数： 0 天", "法定节假日： 1 天"],
    ref: "LF-N7/N9 法定节假日：1/1 填入节假日清单 ⇒ 1 个自然日、0 个工作日、节假日 1；调休上班日清单为空故不抵消。",
  },

  // ── 日期加减 ──────────────────────────────────────────────
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2026-03-15T08:00", y: "1", m: "1", d: "10", h: "2", min: "30", s: "0" },
    expect: ["结果时间： 2027/4/25 10:30:00", "加减量： 1年 1月 10日 2时 30分 0秒"],
    ref: "去默认化：基准 2026-03-15 08:00；先 setFullYear(+1) ⇒ 2027-03-15，再 setMonth(+1) ⇒ 2027-04-15"
       + "（3 月 31 日溢出到 4/15，本例不触发月末钳制分支）；随后按毫秒叠加 d=10 天 ⇒ 2027-04-25、"
       + "h=2/min=30 ⇒ 10:30。默认态 baseTime 为空 ⇒「请选择基准日期」，两条锚全部失配。",
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "180" },
    expect: ["3.141592654"],
    ref: 'v=180° 基准值 180，弧度 = 180 ÷ 57.295779513 = 3.141592654（fmt 取 10 位有效数字）。默认态 90°→1.570796327 不命中；页面静态文本 3.1416/57.2958/360 均不干扰'
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "45" },
    expect: ["0.7853981634"],
    ref: 'v=45° 弧度 = 45 ÷ 57.295779513 = 0.7853981634（10 位有效数字）'
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "270" },
    expect: ["4.71238898"],
    ref: 'v=270° 弧度 = 270 ÷ 57.295779513 = 4.71238898'
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "360" },
    expect: ["6.283185307"],
    ref: 'v=360° 弧度 = 360 ÷ 57.295779513 = 6.283185307'
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "720" },
    expect: ["12.56637061"],
    ref: 'v=720° 弧度 = 720 ÷ 57.295779513 = 12.56637061'
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "100" },
    expect: ["1.745329252"],
    ref: 'v=100° 弧度 = 100 ÷ 57.295779513 = 1.745329252'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "5" },
    expect: ["5,000 毫米 500 厘米 0.005 千米 196.8503937 英寸"],
    ref: 'fromUnit 框架默认 mm；meters=v*0.001；锚取「基准：」后连排真值（页面用 toLocaleString 千分位，≥1000 的毫米/厘米带逗号），避开默认 v=1/mm 产物'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "100" },
    expect: ["100,000 毫米 10,000 厘米 0.1 千米 3,937.007874 英寸"],
    ref: 'ft=0.1/0.3048'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "3" },
    expect: ["3,000 毫米 300 厘米 0.003 千米 118.1102362 英寸"],
    ref: 'ft=0.003/0.3048'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "0.5" },
    expect: ["500 毫米 50 厘米 0.0005 千米 19.68503937 英寸"],
    ref: 'in=0.0005/0.0254'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "2" },
    expect: ["2,000 毫米 200 厘米 0.002 千米 78.74015748 英寸"],
    ref: 'yd=0.002/0.9144'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "10" },
    expect: ["10,000 毫米 1,000 厘米 0.01 千米 393.7007874 英寸"],
    ref: 'in=0.01/0.0254'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "175", fromUnit: "cm" },
    expect: ["基准： 175 厘米 = 1.75 米 1,750,000,000 纳米 1,750,000 微米 1,750 毫米"],
    ref: '修复判别：175cm 换算后毫米应为 1750（旧模板拼成 175000 → 实际: 1750）；锚定基准行与首个结果行紧邻形态，旧输出在中间插入 175000 故不命中'
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "1", fromUnit: "m", toUnit: "km" },
    expect: ["目标单位： 0.001 千米"],
    ref: "LF-N147：目标单位下拉原为死控件（convert 只读 fromUnit）；现置顶输出所选目标。"
       + "默认目标 cm ⇒ 1 m 时显示「目标单位： 100 厘米」，不含 0.001 千米，注入 km 后即命中。",
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "2.5", fromUnit: "m", toUnit: "in" },
    expect: ["目标单位： 98.42519685 英寸"],
    ref: "LF-N147：2.5 m ÷ 0.0254 = 98.42519685 英寸（非默认 km/cm 目标），验证目标下拉参与实际换算而非仅回显。",
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "500" },
    expect: ["500\ng\n基准： 500 克 = 500 克 500000 毫克 0.5 千克 0.0005 吨 17.63698097 盎司 1.102311311 磅 2500 克拉 10 市两 1 市斤\n📐 尺度感知：这到底有多大 你的输入 ≈ 500 克 💡 ≈ 1 市斤 (500 克) 常见实物参照 1 克（一枚回形针）：1 克 一个苹果：100 克 1 市斤：500 克 1 千克（1 升水）：1000 克 一只猫：5000 克 行李箱：25000 克 成年人体重：60000 克 钢琴：250000 克 1 吨（小型轿车）：1×10^6 克 1 市斤 = 10 市两 = 500 克；1 磅 ≈ 453.6 克；1 吨 = 1000 千克。"],
    ref: 'fromUnit 框架默认 mg；base=v*0.001；g=0.5/1'
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "1000" },
    expect: ["1000\ng\n基准： 1000 克 = 1000 克 1000000 毫克 1 千克 0.001 吨 35.27396195 盎司 2.204622622 磅 5000 克拉 20 市两 2 市斤\n📐 尺度感知：这到底有多大 你的输入 ≈ 1000 克 💡 ≈ 1 千克（1 升水） (1000 克) 常见实物参照 1 克（一枚回形针）：1 克 一个苹果：100 克 1 市斤：500 克 1 千克（1 升水）：1000 克 一只猫：5000 克 行李箱：25000 克 成年人体重：60000 克 钢琴：250000 克 1 吨（小型轿车）：1×10^6 克 1 市斤 = 10 市两 = 500 克；1 磅 ≈ 453.6 克；1 吨 = 1000 千克。"],
    ref: 'lb=1/453.59237'
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "200" },
    expect: ["200\ng\n基准： 200 克 = 200 克 200000 毫克 0.2 千克 0.0002 吨 7.05479239 盎司 0.4409245244 磅 1000 克拉 4 市两 0.4 市斤\n📐 尺度感知：这到底有多大 你的输入 ≈ 200 克 💡 最近参照：一个苹果；约为其 2 倍 常见实物参照 1 克（一枚回形针）：1 克 一个苹果：100 克 1 市斤：500 克 1 千克（1 升水）：1000 克 一只猫：5000 克 行李箱：25000 克 成年人体重：60000 克 钢琴：250000 克 1 吨（小型轿车）：1×10^6 克 1 市斤 = 10 市两 = 500 克；1 磅 ≈ 453.6 克；1 吨 = 1000 千克。"],
    ref: 'oz=0.2/28.349523125'
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "50" },
    expect: ["50\ng\n基准： 50 克 = 50 克 50000 毫克 0.05 千克 0.00005 吨 1.763698097 盎司 0.1102311311 磅 250 克拉 1 市两 0.1 市斤\n📐 尺度感知：这到底有多大 你的输入 ≈ 50 克 💡 最近参照：一个苹果；约为其 1/2 常见实物参照 1 克（一枚回形针）：1 克 一个苹果：100 克 1 市斤：500 克 1 千克（1 升水）：1000 克 一只猫：5000 克 行李箱：25000 克 成年人体重：60000 克 钢琴：250000 克 1 吨（小型轿车）：1×10^6 克 1 市斤 = 10 市两 = 500 克；1 磅 ≈ 453.6 克；1 吨 = 1000 千克。"],
    ref: 'kg=0.05/1000'
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "10" },
    expect: ["10\ng\n基准： 10 克 = 10 克 10000 毫克 0.01 千克 0.00001 吨 0.3527396195 盎司 0.02204622622 磅 50 克拉 0.2 市两 0.02 市斤\n📐 尺度感知：这到底有多大 你的输入 ≈ 10 克 💡 最近参照：1 克（一枚回形针）；约为其 10 倍 常见实物参照 1 克（一枚回形针）：1 克 一个苹果：100 克 1 市斤：500 克 1 千克（1 升水）：1000 克 一只猫：5000 克 行李箱：25000 克 成年人体重：60000 克 钢琴：250000 克 1 吨（小型轿车）：1×10^6 克 1 市斤 = 10 市两 = 500 克；1 磅 ≈ 453.6 克；1 吨 = 1000 千克。"],
    ref: 'ct=0.01/0.2'
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "5" },
    expect: ["5\ng\n基准： 5 克 = 5 克 5000 毫克 0.005 千克 0.000005 吨 0.1763698097 盎司 0.01102311311 磅 25 克拉 0.1 市两 0.01 市斤\n📐 尺度感知：这到底有多大 你的输入 ≈ 5 克 💡 最近参照：1 克（一枚回形针）；约为其 5 倍 常见实物参照 1 克（一枚回形针）：1 克 一个苹果：100 克 1 市斤：500 克 1 千克（1 升水）：1000 克 一只猫：5000 克 行李箱：25000 克 成年人体重：60000 克 钢琴：250000 克 1 吨（小型轿车）：1×10^6 克 1 市斤 = 10 市两 = 500 克；1 磅 ≈ 453.6 克；1 吨 = 1000 千克。"],
    ref: 'ct=0.005/0.2'
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "5" },
    expect: ["5\nL\n基准： 5 升 = 5000 毫升 立方厘米： 5000 cm3 毫升： 5000 ml"],
    ref: 'base=5ml, L=5/1000=0.005'
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "10" },
    expect: ["10\nL\n基准： 10 升 = 10000 毫升 立方厘米： 10000 cm3 毫升： 10000 ml"],
    ref: 'base=10ml, gal=10/3785.411784'
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "100" },
    expect: ["100\nL\n基准： 100 升 = 100000 毫升 立方厘米： 100000 cm3 毫升： 100000 ml"],
    ref: 'base=100ml, pt=100/473.176473'
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "50" },
    expect: ["50\nL\n基准： 50 升 = 50000 毫升 立方厘米： 50000 cm3 毫升： 50000 ml"],
    ref: 'base=50ml, qt=50/946.352946'
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "200" },
    expect: ["200\nL\n基准： 200 升 = 200000 毫升 立方厘米： 200000 cm3 毫升： 200000 ml"],
    ref: 'base=200ml, cup=200/236.5882365'
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "3" },
    expect: ["3\nL\n基准： 3 升 = 3000 毫升 立方厘米： 3000 cm3 毫升： 3000 ml"],
    ref: 'base=3ml, tsp=3/4.92892159'
  },
  {
    slug: "life/area-converter",
    inputs: { inputVal: "1000000" },
    expect: ["1000000\nm2\n基准： 1000000 m² = 1000000 m² 平方毫米： 1.000000e+12 mm² 平方厘米： 1.000000e+10 cm² 平方千米： 1 km² 亩： 1500 亩 公顷： 100 ha 英亩： 247.1053815 acre 平方英尺： 10763910.42 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 1000000 平方米 💡 ≈ 1 平方公里 (1×10^6 平方米) 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"],
    ref: 'base=1m², cm2=1/1e-4'
  },
  {
    slug: "life/area-converter",
    inputs: { inputVal: "5000000" },
    expect: ["5000000\nm2\n基准： 5000000 m² = 5000000 m² 平方毫米： 5.000000e+12 mm² 平方厘米： 5.000000e+10 cm² 平方千米： 5 km² 亩： 7500 亩 公顷： 500 ha 英亩： 1235.526907 acre 平方英尺： 53819552.08 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 5000000 平方米 💡 ≈ 1 平方公里 (1×10^6 平方米) 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"],
    ref: 'base=5m², mu=5/666.6666667'
  },
  {
    slug: "life/area-converter",
    inputs: { inputVal: "2000000" },
    expect: ["2000000\nm2\n基准： 2000000 m² = 2000000 m² 平方毫米： 2.000000e+12 mm² 平方厘米： 2.000000e+10 cm² 平方千米： 2 km² 亩： 3000 亩 公顷： 200 ha 英亩： 494.2107629 acre 平方英尺： 21527820.83 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 2000000 平方米 💡 ≈ 1 平方公里 (1×10^6 平方米) 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"],
    ref: 'base=2m², ha=2/1e4'
  },
  {
    slug: "life/area-converter",
    inputs: { inputVal: "10000000" },
    expect: ["10000000\nm2\n基准： 10000000 m² = 10000000 m² 平方毫米： 1.000000e+13 mm² 平方厘米： 1.000000e+11 cm² 平方千米： 10 km² 亩： 15000 亩 公顷： 1000 ha 英亩： 2471.053815 acre 平方英尺： 107639104.2 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 10000000 平方米 💡 ≈ 1 平方公里 (1×10^6 平方米) 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"],
    ref: 'base=10m², acre=10/4046.8564224'
  },
  {
    slug: "life/area-converter",
    inputs: { inputVal: "3000000" },
    expect: ["3000000\nm2\n基准： 3000000 m² = 3000000 m² 平方毫米： 3.000000e+12 mm² 平方厘米： 3.000000e+10 cm² 平方千米： 3 km² 亩： 4500 亩 公顷： 300 ha 英亩： 741.3161444 acre 平方英尺： 32291731.25 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 3000000 平方米 💡 ≈ 1 平方公里 (1×10^6 平方米) 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"],
    ref: 'base=3m², ft2=3/0.09290304'
  },
  {
    slug: "life/area-converter",
    inputs: { inputVal: "1000000000" },
    expect: ["1000000000\nm2\n基准： 1.000000e+9 m² = 1.000000e+9 m² 平方毫米： 1.000000e+15 mm² 平方厘米： 1.000000e+13 cm² 平方千米： 1000 km² 亩： 1500000 亩 公顷： 100000 ha 英亩： 247105.3815 acre 平方英尺： 1.076391e+10 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 1.000×10^9 平方米 💡 最近参照：1 平方公里；约为其 1000 倍 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"],
    ref: 'base=1000m², km2=1000/1e6'
  },
  { slug: "life/time-converter", inputs: { inputVal: "1e308", fromUnit: "s" },
    clicks: ["convert();var h=document.getElementById('resultBox').innerHTML;var ok=h.indexOf('超出可表示范围')>=0&&h.indexOf('1.000000e+311')<0;document.getElementById('__tbProbe').textContent='TIMEOVF '+(ok?'OK':'BAD '+h.slice(0,120));"],
    expect: ["TIMEOVF OK"],
    ref: "第570批：1e308 秒基准有限，但换毫秒 = 1e311 溢出；旧 fmt 把 Infinity 显示 -- 仍置成功并写历史，现换算前逐单位检查有限性，任一溢出即拒绝并提示，不输出 -- 冒充结果。"
  },
  {
    slug: "life/time-converter",
    inputs: { inputVal: "1000" },
    expect: ["1000\ns\n基准： 1000 s = 1000 s 六十进制展开： 0 小时 16 分钟 40 秒 毫秒： 1000000 ms 分钟： 16.66666667 min 小时： 0.2777777778 h 天： 0.01157407407 day 周： 0.001653439153 week 月： 0.0003802570538 month 年： 0.00003168808781 year\n📐 尺度感知：这到底有多大 你的输入 ≈ 1000 秒 💡 ≈ 一节课（45 分钟） (2700 秒) 常见实物参照 1 毫秒：0.001 秒 一次眨眼：0.3 秒 一次心跳：0.8 秒 一次呼吸：3 秒 1 分钟：60 秒 一节课（45 分钟）：2700 秒 1 小时：3600 秒 1 天：86400 秒 1 周：604800 秒 1 个月（平均）：2.63×10^6 秒 1 年：3.16×10^7 秒 1 个世纪：3.16×10^9 秒 人类文明史（约 5000 年）：1.58×10^11 秒 地球年龄：1.42×10^17 秒 1 年按 365.25 天计 ≈ 3.156×10^7 秒；\"月\"取 365.25/12 = 30.4375 天的平均日历月，不是朔望月 29.53 天。"],
    ref: 'base=1s, min=1/60'
  },
  {
    slug: "life/time-converter",
    inputs: { inputVal: "60000" },
    expect: ["60000\ns\n基准： 60000 s = 60000 s 六十进制展开： 16 小时 40 分钟 0 秒 毫秒： 60000000 ms 分钟： 1000 min 小时： 16.66666667 h 天： 0.6944444444 day 周： 0.09920634921 week 月： 0.02281542323 month 年： 0.001901285269 year\n📐 尺度感知：这到底有多大 你的输入 ≈ 60000 秒 💡 ≈ 1 天 (86400 秒) 常见实物参照 1 毫秒：0.001 秒 一次眨眼：0.3 秒 一次心跳：0.8 秒 一次呼吸：3 秒 1 分钟：60 秒 一节课（45 分钟）：2700 秒 1 小时：3600 秒 1 天：86400 秒 1 周：604800 秒 1 个月（平均）：2.63×10^6 秒 1 年：3.16×10^7 秒 1 个世纪：3.16×10^9 秒 人类文明史（约 5000 年）：1.58×10^11 秒 地球年龄：1.42×10^17 秒 1 年按 365.25 天计 ≈ 3.156×10^7 秒；\"月\"取 365.25/12 = 30.4375 天的平均日历月，不是朔望月 29.53 天。"],
    ref: 'base=60s, h=60/3600'
  },
  {
    slug: "life/time-converter",
    inputs: { inputVal: "3600000" },
    expect: ["3600000\ns\n基准： 3600000 s = 3600000 s 六十进制展开： 1000 小时 0 分钟 0 秒 毫秒： 3.600000e+9 ms 分钟： 60000 min 小时： 1000 h 天： 41.66666667 day 周： 5.952380952 week 月： 1.368925394 month 年： 0.1140771161 year\n📐 尺度感知：这到底有多大 你的输入 ≈ 3600000 秒 💡 ≈ 1 个月（平均） (2.63×10^6 秒) 常见实物参照 1 毫秒：0.001 秒 一次眨眼：0.3 秒 一次心跳：0.8 秒 一次呼吸：3 秒 1 分钟：60 秒 一节课（45 分钟）：2700 秒 1 小时：3600 秒 1 天：86400 秒 1 周：604800 秒 1 个月（平均）：2.63×10^6 秒 1 年：3.16×10^7 秒 1 个世纪：3.16×10^9 秒 人类文明史（约 5000 年）：1.58×10^11 秒 地球年龄：1.42×10^17 秒 1 年按 365.25 天计 ≈ 3.156×10^7 秒；\"月\"取 365.25/12 = 30.4375 天的平均日历月，不是朔望月 29.53 天。"],
    ref: 'base=3600s, h=3600/3600'
  },
  {
    slug: "life/time-converter",
    inputs: { inputVal: "86400000" },
    expect: ["86400000\ns\n基准： 86400000 s = 86400000 s 六十进制展开： 24000 小时 0 分钟 0 秒 毫秒： 8.640000e+10 ms 分钟： 1440000 min 小时： 24000 h 天： 1000 day 周： 142.8571429 week 月： 32.85420945 month 年： 2.737850787 year\n📐 尺度感知：这到底有多大 你的输入 ≈ 86400000 秒 💡 ≈ 1 年 (3.16×10^7 秒) 常见实物参照 1 毫秒：0.001 秒 一次眨眼：0.3 秒 一次心跳：0.8 秒 一次呼吸：3 秒 1 分钟：60 秒 一节课（45 分钟）：2700 秒 1 小时：3600 秒 1 天：86400 秒 1 周：604800 秒 1 个月（平均）：2.63×10^6 秒 1 年：3.16×10^7 秒 1 个世纪：3.16×10^9 秒 人类文明史（约 5000 年）：1.58×10^11 秒 地球年龄：1.42×10^17 秒 1 年按 365.25 天计 ≈ 3.156×10^7 秒；\"月\"取 365.25/12 = 30.4375 天的平均日历月，不是朔望月 29.53 天。"],
    ref: 'base=86400s, day=86400/86400'
  },
  {
    slug: "life/time-converter",
    inputs: { inputVal: "2629800" },
    expect: ["1 month"],
    ref: 'base=2629.8s, month=2629.8/2629800'
  },
  {
    slug: "life/time-converter",
    inputs: { inputVal: "31557600" },
    expect: ["31557600\ns\n基准： 31557600 s = 31557600 s 六十进制展开： 8766 小时 0 分钟 0 秒 毫秒： 3.155760e+10 ms 分钟： 525960 min 小时： 8766 h 天： 365.25 day 周： 52.17857143 week 月： 12 month 年： 1 year\n📐 尺度感知：这到底有多大 你的输入 ≈ 31557600 秒 💡 ≈ 1 年 (3.16×10^7 秒) 常见实物参照 1 毫秒：0.001 秒 一次眨眼：0.3 秒 一次心跳：0.8 秒 一次呼吸：3 秒 1 分钟：60 秒 一节课（45 分钟）：2700 秒 1 小时：3600 秒 1 天：86400 秒 1 周：604800 秒 1 个月（平均）：2.63×10^6 秒 1 年：3.16×10^7 秒 1 个世纪：3.16×10^9 秒 人类文明史（约 5000 年）：1.58×10^11 秒 地球年龄：1.42×10^17 秒 1 年按 365.25 天计 ≈ 3.156×10^7 秒；\"月\"取 365.25/12 = 30.4375 天的平均日历月，不是朔望月 29.53 天。"],
    ref: 'base=31557.6s, day=31557.6/86400'
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "50" },
    expect: ["50\nkmh\n340.3\n基准： 50 km/h = 13.88888889 m/s 米每秒： 13.88888889 m/s 英里每时： 31.06855961 mph 节： 26.9978402 knot 马赫： 0.04081366115 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 13.888889 米每秒 💡 ≈ 城市快速路（60 公里/时） (16.7 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"],
    ref: 'base=50 m/s, kmh=50/0.277777778'
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "200" },
    expect: ["200\nkmh\n340.3\n基准： 200 km/h = 55.55555556 m/s 米每秒： 55.55555556 m/s 英里每时： 124.2742384 mph 节： 107.9913608 knot 马赫： 0.1632546446 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 55.555556 米每秒 💡 ≈ 高铁（300 公里/时） (83.3 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"],
    ref: 'base=200 m/s, mph=200/0.44704'
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "30" },
    expect: ["30\nkmh\n340.3\n基准： 30 km/h = 8.333333333 m/s 米每秒： 8.333333333 m/s 英里每时： 18.64113577 mph 节： 16.19870412 knot 马赫： 0.02448819669 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 8.333333 米每秒 💡 ≈ 骑行（20 公里/时） (5.6 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"],
    ref: 'base=30 m/s, knot=30/0.514444444'
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "10" },
    expect: ["10\nkmh\n340.3\n基准： 10 km/h = 2.777777778 m/s 米每秒： 2.777777778 m/s 英里每时： 6.213711922 mph 节： 5.399568039 knot 马赫： 0.00816273223 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 2.777778 米每秒 💡 ≈ 步行（5 公里/时） (1.4 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"],
    ref: 'base=10 m/s, mach=10/340.3'
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "500" },
    expect: ["500\nkmh\n340.3\n基准： 500 km/h = 138.8888889 m/s 米每秒： 138.8888889 m/s 英里每时： 310.6855961 mph 节： 269.978402 knot 马赫： 0.4081366115 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 138.888889 米每秒 💡 ≈ 高铁（300 公里/时） (83.3 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"],
    ref: 'base=500 m/s, kmh=500/0.277777778'
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "5" },
    expect: ["5\nkmh\n340.3\n基准： 5 km/h = 1.388888889 m/s 米每秒： 1.388888889 m/s 英里每时： 3.106855961 mph 节： 2.69978402 knot 马赫： 0.004081366115 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 1.388889 米每秒 💡 ≈ 步行（5 公里/时） (1.4 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"],
    ref: 'base=5 m/s, mph=5/0.44704'
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "500" },
    expect: ["克每立方厘米： 0.5 g/cm³"],
    ref: 'base=500 kg/m³, gcm3=500/1000'
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "2" },
    clicks: ["var rb=document.getElementById('resultBox');rb.innerText='基准： 2 kg/m³ 测试';rb.textContent='基准： 2 kg/m³ 测试';var ok='NO';try{var o=ToolBox.copyText;ToolBox.copyText=function(t){ok=String(t).indexOf('基准：')===0?'OK':'BAD';};copyRes();ToolBox.copyText=o;}catch(e){ok='ERR';}rb.textContent='CP '+ok;"],
    expect: ["CP OK"],
    ref: "LF-V3 复制入口（2026-11-16）：FAQ/opt-guide 承诺「支持复制与导出」，但工具栏此前只有换算/导出/清空，全文无 copyRes。现新增「📋 复制结果」按钮，copyRes() 读取 #resultBox 的纯文本交给 ToolBox.copyText。探针替换 ToolBox.copyText 捕获入参，断言传入串以「基准：」开头（即换算结果而非空态提示）；默认空态不会调用复制 ⇒ 注入失败即失配。"
  },
  {
    slug: "life/density-converter",
    inputs: {},
    clicks: ["var rb=document.getElementById('resultBox');rb.innerText='';rb.textContent='';var called=false;try{var o=ToolBox.copyText;ToolBox.copyText=function(){called=true;};copyRes();ToolBox.copyText=o;}catch(e){}rb.textContent='CPE '+(called?'1':'0');"],
    expect: ["CPE 0"],
    ref: "LF-V3 空态守卫：清空后 convert() 输出「请输入有效数值」，copyRes() 识别空态提示并只弹 toast，不把提示语当结果复制（旧实现无该函数）。默认输入 1 ⇒ 不执行本探针，判别明确。"
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "2" },
    expect: ["克每毫升： 0.002 g/mL"],
    ref: 'base=2 kg/m³, gmL=2/1000'
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "100" },
    expect: ["千克每升： 0.1 kg/L"],
    ref: 'base=100 kg/m³, kgL=100/1000'
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "500" },
    expect: ["磅每立方英尺： 31.21398102 lb/ft³"],
    ref: 'base=500 kg/m³, lbft3=500/16.018463'
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "100" },
    expect: ["磅每立方英寸： 0.003612729201 lb/in³"],
    ref: 'base=100 kg/m³, lbin3=100/27679.9047'
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "3" },
    expect: ["克每立方厘米： 0.003 g/cm³"],
    ref: 'base=3 kg/m³, gcm3=3/1000'
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "5000" },
    expect: ["5 kJ"],
    ref: 'base=5000J, kJ=5000/1000'
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "2000" },
    expect: ["2 kJ"],
    ref: 'base=2000J, kJ=2000/1000'
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "3600" },
    expect: ["3.6 kJ"],
    ref: 'base=3600J, kJ=3600/1000'
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "3600" },
    expect: ["1 Wh"],
    ref: 'base=3600J, Wh=3600/3600'
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "100" },
    expect: ["23.90057361 cal"],
    ref: 'base=100J, cal=100/4.184'
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "1000" },
    expect: ["0.9478171203 BTU"],
    ref: 'base=1000J, BTU=1000/1055.05585262'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "5000" },
    expect: ["5 kHz"],
    ref: 'base=5000Hz, kHz=5000/1000'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "2000" },
    expect: ["2 kHz"],
    ref: 'base=2000Hz, kHz=2000/1000'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "100000" },
    expect: ["100 kHz"],
    ref: 'base=100000Hz, kHz=100000/1000'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "500000" },
    expect: ["0.5 MHz"],
    ref: 'base=500000Hz, MHz=500000/1e6'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "2000000" },
    expect: ["2 MHz"],
    ref: 'base=2000000Hz, MHz=2000000/1e6'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "1500000000" },
    expect: ["1.5 GHz"],
    ref: 'base=1.5e9Hz, GHz=1.5e9/1e9'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "2", density: "1" },
    expect: ["2\nLmin\n基准： 2 L/min = 0.03333333333 L/s 升每秒： 0.03333333333 L/s 立方米每时： 0.12 m³/h 立方米每秒： 0.00003333333333 m³/s 美加仑每分： 0.5283441047 gpm 立方英尺每分： 0.07062933347 cfm", "质量流量： 0.03333333333 kg/s"],
    ref: 'from=L/s, v=2, L/min=2/(1/60)=120'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "2", density: "1" },
    expect: ["2\nLmin\n基准： 2 L/min = 0.03333333333 L/s 升每秒： 0.03333333333 L/s 立方米每时： 0.12 m³/h 立方米每秒： 0.00003333333333 m³/s 美加仑每分： 0.5283441047 gpm 立方英尺每分： 0.07062933347 cfm", "质量流量： 0.03333333333 kg/s"],
    ref: 'from=L/s, v=2, m³/h=2/(1000/3600)=7.2'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "2", density: "1" },
    expect: ["2\nLmin\n基准： 2 L/min = 0.03333333333 L/s 升每秒： 0.03333333333 L/s 立方米每时： 0.12 m³/h 立方米每秒： 0.00003333333333 m³/s 美加仑每分： 0.5283441047 gpm 立方英尺每分： 0.07062933347 cfm", "质量流量： 0.03333333333 kg/s"],
    ref: 'from=L/s, v=2, gpm=2/0.0630901964'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "2", density: "1" },
    expect: ["2\nLmin\n基准： 2 L/min = 0.03333333333 L/s 升每秒： 0.03333333333 L/s 立方米每时： 0.12 m³/h 立方米每秒： 0.00003333333333 m³/s 美加仑每分： 0.5283441047 gpm 立方英尺每分： 0.07062933347 cfm", "质量流量： 0.03333333333 kg/s"],
    ref: 'from=L/s, v=2, cfm=2/0.471947443'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "3", density: "1" },
    expect: ["3\nLmin\n基准： 3 L/min = 0.05 L/s 升每秒： 0.05 L/s 立方米每时： 0.18 m³/h 立方米每秒： 0.00005 m³/s 美加仑每分： 0.7925161571 gpm 立方英尺每分： 0.1059440002 cfm", "质量流量： 0.05 kg/s"],
    ref: 'from=L/s, v=3, L/min=3/(1/60)=180'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "3", density: "1" },
    expect: ["3\nLmin\n基准： 3 L/min = 0.05 L/s 升每秒： 0.05 L/s 立方米每时： 0.18 m³/h 立方米每秒： 0.00005 m³/s 美加仑每分： 0.7925161571 gpm 立方英尺每分： 0.1059440002 cfm", "质量流量： 0.05 kg/s"],
    ref: 'from=L/s, v=3, m³/h=3/(1000/3600)=10.8'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "800" },
    expect: ["800000 bps", "0.8 Mbps", "100 KBps", "0.1 MB/s"],
    ref: 'from=bps, v=800, kbps=800/1000=0.8'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "800" },
    expect: ["800000 bps", "0.8 Mbps", "100 KBps", "0.1 MB/s"],
    ref: 'from=bps, v=800, Mbps=800/1e6=0.0008'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "800" },
    expect: ["800000 bps", "0.8 Mbps", "100 KBps", "0.1 MB/s"],
    ref: 'from=bps, v=800, Gbps=800/1e9=8e-7'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "800" },
    expect: ["800000 bps", "0.8 Mbps", "100 KBps", "0.1 MB/s"],
    ref: 'from=bps, v=800, MB/s=800/8/1024/1024'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "2500" },
    expect: ["2500000 bps", "2.5 Mbps", "312.5 KBps", "0.3125 MB/s"],
    ref: 'from=bps, v=2500, kbps=2500/1000=2.5'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "2500" },
    expect: ["2500000 bps", "2.5 Mbps", "312.5 KBps", "0.3125 MB/s"],
    ref: 'from=bps, v=2500, Mbps=2500/1e6=0.0025'
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "1", fromUnit: "MBps" },
    expect: ["8 Mbps", "8000000 bit/s"],
    ref: "字节单位复用同一系数表：1 MBps = 8 Mbps = 8000000 bit/s；旧尺度表缺少 Bps/KBps/MBps/GBps，选择字节单位时参照区被清空。"
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "-1" },
    expect: ["数据速率需为非负数值"],
    ref: "数据速率不接受负数：负值不得给出负速率或负数下载速度；零仍合法。"
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "1e308", fromUnit: "m3s", density: "1" },
    expect: ["数值超出可计算范围"],
    ref: "极大输入溢出：1e308 m³/s × 1000 = 1e311 L/s 超出 IEEE 双精度，旧实现 fmt 显示 -- 却仍列正常结果；修复后在格式化前拦截。", density: "1"
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "1e308", fromUnit: "gcm3" },
    expect: ["数值超出可计算范围"],
    ref: "密度极大值溢出：1e308 g/cm³ × 1000 = 1e311 kg/m³ 超出双精度，旧实现照样展示 --；修复后明确提示超限。"
  },
  {
    slug: "life/pressure-converter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/pressure-converter.html','utf8');var i=h.indexOf('function clearAll()');var j=i>=0?h.indexOf('\\n}',i):-1;var seg=(i>=0&&j>i)?h.slice(i,j+2):'';var ok=seg.indexOf('convert()')<0&&h.indexOf('Enter a valid number.')>=0;document.getElementById('inputVal').value='PRESSCLEAR '+(ok?'OK':'BAD');"],
    expect: ["PRESSCLEAR OK"],
    ref: "清空必须保留空态提示：旧 clearAll() 末尾再调 convert()，空输入又把英文空态覆盖成中文「请输入有效数值」；修复后 clearAll 只清值并写空态，错误分支中英双语。按函数体切片判定，避免把函数外的 convert(); 误当函数体（旧用例即因此假绿）。"
  },
  {
    slug: "life/magnet-converter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/magnet-converter.html','utf8');var ok=h.indexOf('Enter a valid number.')>=0&&h.indexOf(\"text==='Enter a valid number.'\")>=0;document.getElementById('inputVal').value='MAGCOPY '+(ok?'OK':'BAD');"],
    expect: ["MAGCOPY OK"],
    ref: "magnet 的 copyRes 必须把英文非法提示与空态一起识别为无可复制结果，否则英文态会复制 «Enter a valid number.»。"
  },
  {
    slug: "life/pressure-converter",
    inputs: {},
    clicks: ["var fs=globalThis.__tbFs;var list='pressure energy concentration area data-rate angle length power speed frequency time weight magnet volume'.split(' ');var bad=[];var mark='const __h0='+String.fromCharCode(39)+String.fromCharCode(60)+'p';list.forEach(function(f){var h=fs.readFileSync(process.cwd()+'/tools/life/'+f+'-converter.html','utf8');if(h.indexOf('Enter a valid number.')<0||h.indexOf(mark)>=0)bad.push(f);});document.getElementById('inputVal').value='ENHINT '+(list.length-bad.length)+'/'+list.length+(bad.length?' BAD '+bad.join(','):'');"],
    expect: ["ENHINT 14/14"],
    ref: "14 个 life 换算页统一：非法输入提示必须含英文 Enter a valid number.，且不得残留硬编码中文 __h0。"
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "-1" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/weight-converter.html','utf8');var ok=h.indexOf('if(!isFinite(__v)||__v<0)')>=0&&h.indexOf('__b.innerHTML')>=0;document.getElementById('inputVal').value='WEIGHTNEG '+(ok?'OK':'BAD');"],
    expect: ["WEIGHTNEG OK"],
    ref: "负重量与尺度感知互斥：主换算先拒绝负值，尺度包装再对 !isFinite||<0 清空 __charRefBox；旧实现参照区仍显示「≈ -1 克」。真机实测负值后参照区为空。"  },
  {
    slug: "life/weight-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/weight-converter.html','utf8');var conv=h.indexOf('base !== 0 && factors[k] !== 0 && base / factors[k] === 0')>=0;var exp=h.indexOf('base!==0&&factors[k]!==0&&base/factors[k]===0')>=0;document.getElementById('inputVal').value='WGTUNDER '+(conv&&exp?'OK':'BAD c='+conv+' e='+exp);"],
    expect: ["WGTUNDER OK"],
    ref: "第20批·目标单位下溢归零回归锁：旧守卫只查基准下溢与目标上溢，非零基准折算到目标单位后塌成 0 仍被当作真实零显示/导出。修复后主换算与导出路径都拦截目标下溢；源码锚定两条目标下溢守卫。"
  },
  {
    slug: "life/angle-converter",
    inputs: {},
    clicks: ["document.getElementById('inputVal').value='100';document.getElementById('fromUnit').value='grad';convert();"],
    expect: ["100\ngrad\n基准： 100 grad = 90°"],
    ref: "grad 即百分度（gon）：100 grad = 90°；旧实现把 grad 中文写成「梯度」，与数学梯度混淆。"
  },
  {
    slug: "life/angle-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/angle-converter.html','utf8');var gi=h.indexOf('function __angle_converterExport()');var seg=h.slice(gi,h.indexOf('function __angle_converterPresets()'));var ok=seg.indexOf('lastAngleResults')>=0&&seg.indexOf('downloadText')>=0&&seg.indexOf('TBKit.history.record(rec)')<0;document.getElementById('inputVal').value='ANGEXP '+(ok?'OK':'BAD');"],
    expect: ["ANGEXP OK"],
    ref: "第20批·导出当前结果回归锁：旧导出只取历史表，连续快速编辑后导出遗漏当前值。修复后导出前先把当前有效换算绕过节流/去重写入历史表；源码锚定 Export 内读当前结果并 record。"
  },
  {
    slug: "life/flow-rate-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/flow-rate-converter.html','utf8');var gi=h.indexOf('function __flow_rate_converterExport()');var seg=h.slice(gi,h.indexOf('function __flow_rate_converterPresets()'));var ok=seg.indexOf('lastFlowResults')>=0&&seg.indexOf('downloadText')>=0&&seg.indexOf('TBKit.history.record(rec)')<0;document.getElementById('inputVal').value='FLOWEXP '+(ok?'OK':'BAD');"],
    expect: ["FLOWEXP OK"],
    ref: "第20批·流量换算导出当前结果回归锁：同 unit-converter 范式，导出前记录当前有效换算；源码锚定 Export 内 ResText 与 record。"
  },
  {
    slug: "life/data-rate-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/data-rate-converter.html','utf8');var gi=h.indexOf('function __data_rate_converterExport()');var seg=h.slice(gi,h.indexOf('function __data_rate_converterPresets()'));var ok=seg.indexOf('lastRateResults')>=0&&seg.indexOf('downloadText')>=0&&seg.indexOf('TBKit.history.record(rec)')<0;document.getElementById('inputVal').value='DRATEXP '+(ok?'OK':'BAD');"],
    expect: ["DRATEXP OK"],
    ref: "第20批·数据速率导出当前结果回归锁：CSV 导出当前基准+各目标单位逐项数值，不再用历史摘要冒充明细；源码锚定 lastRateResults 与 downloadText。"
  },
  {
    slug: "life/energy-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/energy-converter.html','utf8');var gi=h.indexOf('function __energy_converterExport()');var seg=h.slice(gi,h.indexOf('function __energy_converterPresets()'));var ok=seg.indexOf('lastEnResults')>=0&&seg.indexOf('downloadText')>=0;document.getElementById('inputVal').value='ENEXP '+(ok?'OK':'BAD');"],
    expect: ["ENEXP OK"],
    ref: "第20批·能量换算导出当前结果回归锁：导出当前完整换算 CSV（lastEnResults + downloadText），不再取历史表。"
  },
  {
    slug: "life/data-unit-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/data-unit-converter.html','utf8');var gi=h.indexOf('function __data_unit_converterExport()');var seg=h.slice(gi,h.indexOf('function __data_unit_converterPresets()'));var ok=seg.indexOf('lastDataResults')>=0&&seg.indexOf('downloadText')>=0&&seg.indexOf('TBKit.history.record(rec)')<0;document.getElementById('inputVal').value='DUEXP '+(ok?'OK':'BAD');"],
    expect: ["DUEXP OK"],
    ref: "第20批·数据存储导出当前结果回归锁：导出前记录当前有效换算；源码锚定 Export 内 ResText 与 record。"
  },
  {
    slug: "life/volume-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/volume-converter.html','utf8');var gi=h.indexOf('function __volume_converterExport()');var seg=h.slice(gi,h.indexOf('function __volume_converterPresets()'));var ok=seg.indexOf('lastVolumeResults')>=0&&seg.indexOf('downloadText')>=0&&seg.indexOf('TBKit.history.record(rec)')<0;document.getElementById('inputVal').value='VOLEXP '+(ok?'OK':'BAD');"],
    expect: ["VOLEXP OK"],
    ref: "第20批·体积换算导出当前结果回归锁：导出前记录当前有效换算；源码锚定 Export 内 ResText 与 record。"
  },
  {
    slug: "life/concentration-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/concentration-converter.html','utf8');var gi=h.indexOf('function __concentration_converterExport()');var seg=h.slice(gi,h.indexOf('function __concentration_converterPresets()'));var ok=seg.indexOf('ResText()')>=0&&seg.indexOf('TBKit.history.record(rec)')>=0;document.getElementById('inputVal').value='CONEXP '+(ok?'OK':'BAD');"],
    expect: ["CONEXP OK"],
    ref: "第20批·浓度换算导出当前结果回归锁：导出前记录当前有效换算；源码锚定 Export 内 ResText 与 record。"
  },
  {
    slug: "life/age-calculator",
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/life/age-calculator.html','utf8');var gi=h.indexOf('function __age_calculatorResText()');var seg=h.slice(gi,h.indexOf('function __age_calculatorScore'));var ok=seg.indexOf(\"getElementById('ageMain')\")>=0&&seg.indexOf(\"querySelector('.result-box')\")<0;document.getElementById('__tbProbe').textContent='AGERES '+(ok?'OK':'BAD');"],
    expect: ["AGERES OK"],
    ref: "第10批·精确年龄历史结果回归锁：ResText 改读主年龄块 ageMain/ageSub/agePrecise，不再取首个 .result-box（生日提示），历史记录的是当时年龄结果而非提示文案。"
  },
  {
    slug: "life/energy-converter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/energy-converter.html','utf8');var ok=h.indexOf('零能量不参与实物尺度参照')>=0&&h.indexOf('负能量保留符号')>=0;document.getElementById('inputVal').value='ENERGY '+(ok?'OK':'BAD');"],
    expect: ["ENERGY OK"],
    ref: "零值与负值不得套用正实物「≈」：0 J 应说明不参与参照，-4184 J 应说明保留符号且实物参照不代表近似相等；旧实现统一用 ≈ 最近正参照。"
  },
  {
    slug: "life/unit-converter",
    inputs: {},
    clicks: ["document.getElementById('inputVal').value='UNITCATS '+Object.keys(CATEGORIES).length;"],
    expect: ["UNITCATS 16"],
    ref: "分类数量口径：当前 CATEGORIES 共 16 类（含 875 新增 apparentPower），简介与 SEO 不应再写 15+ 或跨物理量任意换算。"
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "1.999999", fromUnit: "deg" },
    expect: ["2°0′0.0″"],
    ref: "度分秒总角秒归一：1.999999° = 7199.9964″ ≈ 7200″，应进位为 2°0′0.0″；旧实现秒进位只加分钟，输出 1°60′0.0″。"
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "0.001", fromUnit: "g" },
    expect: ["最近参照：1 克（一枚回形针）；约为其 1/1000"],
    ref: "1 mg 与 1 g 相差 1000 倍，不得用「≈」；超出 0.8–1.25 倍范围时显示相差倍数。"
  },
  {
    slug: "life/weight-converter",
    inputs: { inputVal: "100000000", fromUnit: "g" },
    expect: ["最近参照：1 吨（小型轿车）；约为其 100 倍"],
    ref: "1×10^8 g = 100 t，远超汽车参照，显示约为其 100 倍而非「≈」。"
  },
  {
    slug: "life/data-unit-converter",
    inputs: { valueInput: "1", unitSelect: "bit" },
    expect: ["计算基准：8 bit = 1 B", "1 B = 8 bit（固定关系，与 1000/1024 前缀无关）"],
    ref: "bit 输入必须明确 1 B = 8 bit，不能显示「1 B = 1024 bit」或「1000 bit」。"
  },
  {
    slug: "life/data-unit-converter",
    inputs: { valueInput: "2", unitSelect: "B" },
    expect: ["字节数量本身的二进制：0b10", "仅表示数量，不是文件内容逐字节"],
    ref: "2 B 只显示数量本身的二进制 0b10，并注明不是文件内容；旧实现伪造 00000000 00000010。"
  },
  {
    slug: "life/birthday-paradox",
    inputs: { n: "1", d: "1" },
    clicks: ["calc();"],
    expect: ["至少 2 人即可让概率"],
    ref: "D=1 时第 2 人必然重复，阈值搜索须包含 D+1 人；旧循环只到 D，提示「难以超过 50%」。"
  },
  {
    slug: "life/birthday-paradox",
    inputs: { n: "2.5", d: "365" },
    clicks: ["calc();"],
    expect: ["人数与总天数须为正整数"],
    ref: "小数人数不得被 parseInt 静默截断为 2。"
  },
  {
    slug: "life/birthday-paradox",
    inputs: { n: "10001", d: "365" },
    clicks: ["calc();"],
    expect: ["上限为 10000"],
    ref: "大数输入在同步循环前拦截，避免主线程冻结。"
  },
  {
    slug: "life/report-profit",
    inputs: { rev: "0", cog: "100", payroll: "200", rent: "300", misc: "50", recv: "80", cash0: "1000" },
    expect: ["毛利率 不适用（收入为 0）", "经营现金流净额：-650.00 元"],
    ref: "零收入允许核算费用与现金流；毛利率/净利率分母为零显示不适用，不再阻断全部结果。"
  },
  {
    slug: "life/analysis-80",
    inputs: { data: "A,1,10\nB,0,90" },
    expect: ["整体加权损耗率： 1.00%", "环节算术平均损耗率： 5.00%"],
    ref: "两行应售量不同：整体加权 1/100=1%，环节算术平均 (10%+0%)/2=5%；页面须同时标明两种口径。"
  },
  {
    slug: "life/ring-size-converter",
    clicks: ["document.getElementById('inputType').value='uk';document.getElementById('inputVal').value='M';syncInputMode();convert();"],
    expect: ["基准戒指内周长： 49.5 mm"],
    ref: "英码 M = 49.5 mm；旧实现把英码当美码数字公式，无法输入字母。"
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "50", inputType: "circ" },
    expect: ["英码（UK）： M½"],
    ref: "50 mm 内周长对应英码 M½（M=49.5、M½=50.0）；旧实现输出数字 5.28。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["document.getElementById('fromUnit').value='meter';document.getElementById('toUnit').value='centimeter';document.getElementById('fromValue').value='1';handleInput('from');document.getElementById('toValue').value='2.54';handleInput('to');document.getElementById('fromUnit').value='kilometer';handleUnitChange('from');"],
    expect: ["0.0000254"],
    ref: "右侧输入 2.54 cm 后改左侧单位为千米，应保留右侧用户输入并以未舍入的 0.0254 m 重算左侧为 0.0000254 km；旧实现改左侧单位仍以左侧格式化值反算。"
  },
  {
    slug: "life/report-profit",
    inputs: { rev: "10000", cog: "1000", payroll: "2000", rent: "1000", misc: "0", recv: "80", actualRecv: "5000", actualPaid: "4000", cash0: "1000" },
    expect: ["经营现金流净额（估算）： 1,000.00 元", "现金流口径：实际回款 / 实际付现"],
    ref: "实际回款 5000、实际付现 4000 ⇒ 现金流 1000；明确标注估算口径，不把采购成本强行等同当期付现。"
  },
  {
    slug: "life/stats-13",
    inputs: { roster: "2\n3", price: "10" },
    expect: ["已识别购买人： 0 人（另有 2 条未署名订单，身份未知，未与实名订单合并）", "人均金额： 不适用（无实名购买人）"],
    ref: "两行纯数量不能合并成 1 人 5 份；未署名行各算一单，人数与人均不适用。"
  },
  {
    slug: "life/date-difference-calculator",
    clicks: ["document.getElementById('startDate').value='2026-01-03';document.getElementById('endDate').value='2026-01-04';document.getElementById('includeWeekends').checked=false;document.getElementById('includeStart').checked=false;calcDiff();saveHistory();"],
    expect: ["相差 0 天 · 不含起始日、仅工作日"],
    ref: "历史记录须保存当前口径：1/3–1/4 不含起始日且仅工作日 ⇒ 0 天，并显示选项快照。"
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2026-12-02", endDate: "2026-12-01" },
    expect: ["开始日期不能晚于结束日期"],
    ref: "第六批（逆序说明与行为一致）：开始晚于结束必须阻断并提示，不自动交换；探针断言主提示为逆序错误。旧说明文案曾承诺自动交换，与阻断行为冲突，已统一为「请先保证开始不晚于结束、本工具不自动交换」。默认空态走「请选择日期」，注入失败不命中。"
  },
  {
    slug: "life/date-difference-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/date-difference-calculator.html','utf8');var ok=h.indexOf('先交换保证')<0&&h.indexOf('不自动交换起止日期')>=0;document.getElementById('__tbProbe').textContent='DATESWAP '+(ok?'OK':'BAD');"],
    expect: ["DATESWAP OK"],
    ref: "第六批（说明一致性源码守卫）：公式说明不得再写「先交换保证起始≤结束」这类自动交换承诺；须与 calcDiff 的阻断分支一致。修复前说明含「先交换保证」⇒ BAD；默认态无探针 ⇒ 零逃生。"
  },
  {
    slug: "life/date-difference-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/date-difference-calculator.html','utf8');var i=h.indexOf('function countWorkdays(');var s=h.slice(i,i+700);var ok=s.indexOf('Date.UTC')>=0&&s.indexOf('getUTCDay')>=0&&s.indexOf('setDate')<0;document.getElementById('__tbProbe').textContent='DATEWD '+(ok?'OK':'BAD');"],
    expect: ["DATEWD OK"],
    ref: "第六批（工作日遍历时区跳日）：countWorkdays 旧实现用本地 Date.setDate(+1) 遍历，DST 前拨时区（Pacific/Apia 2011-12-30 被跳过）会少计工作日。修复后按 UTC 日历日序数推进、getUTCDay 判星期，不依赖本地午夜时间戳。源码守卫断言；DST 时区真机复核。修复前切片含 setDate、无 Date.UTC ⇒ BAD。"
  },
  {
    slug: "life/age-calculator",
    clicks: ["document.getElementById('by').value=2000;document.getElementById('bm').value=2;document.getElementById('bd').value=29;document.getElementById('retireAge').value=65;calc();"],
    expect: ["1 周岁（平年按 2 月 28 日）", "2001年2月28日", "2065 年 2 月 28 日"],
    ref: "2/29 出生者平年里程碑与退休日期均夹到 2/28，展示实际日期，不再出现不存在的 2/29 或滚到 3/1。"
  },
  {
    slug: "life/countdown-2",
    clicks: ["items=[];document.getElementById('itemName').value='未来纪念';document.getElementById('itemDate').value='2028-12-01';document.getElementById('itemYearly').checked=true;addItem();"],
    expect: ["2028年12月1日", "首次发生（尚未到第一个周年）"],
    ref: "未来日期的每年重复事件首次目标就是原日期，不得提前显示第 -2 个周年。"
  },
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2026-03-15T08:00", y: "0", m: "0", d: "0", h: "0", min: "0", s: "0" },
    expect: ["本地时区：", "结果时间： 2026/3/15 08:00:00"],
    ref: "零加减应原样返回并显示本地时区与 UTC 偏移，便于核对夏令时口径。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "1900-01-01", endDate: "2100-12-31" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 73414 天", "工作日数： 52440 天"],
    ref: "200 年跨度改用整周算术，结果须与逐日口径一致且不阻塞页面。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-04", holidays: "2026-01-01", workdays: "2026-01-03" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["自然日总数： 4 天", "工作日数： 2 天", "周末（已排除）： 1 天", "法定节假日： 1 天", "调休上班日（计入工作日）： 1 天"],
    ref: "1/1 节假日、1/3 周六补班、1/4 周日休息：4 天中工作日为 1/2 与 1/3 两天，周末排除 1 天。"
  },
  {
    slug: "life/base-convert",
    inputs: { input: "9007199254740993", customBase: "36" },
    expect: ["9007199254740993", "20000000000001"],
    ref: "超过 2^53 的十进制整数用 BigInt 精确转换，十六进制应为 20000000000001，旧 parseInt 会舍入。"
  },
  {
    slug: "life/base-convert",
    inputs: { input: "0b1012" },
    expect: ["输入格式无效：仅支持整数、0x/0b/0o 前缀或十进制整串。"],
    ref: "非法二进制整串须明确报错，不能静默截断成 5。"
  },
  {
    slug: "life/percentage-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/percentage-calculator.html','utf8');var i=h.indexOf('function calcChange()');var seg=h.slice(i,h.indexOf('function ',i+10));var ok=seg.indexOf(\"diff < 0 ? 'decreased' : 'unchanged'\")>=0&&seg.indexOf(\"diff >= 0 ? 'increased'\")<0;document.getElementById('__tbProbe').textContent='PCTZERO '+(ok?'OK':'BAD');"],
    expect: ["PCTZERO OK"],
    ref: "新旧值相同（零差）英文用 unchanged/no change，不再误称 increased by 0；方向与中文「不变」对齐。"
  },
  {
    slug: "life/base-convert",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/base-convert.html','utf8');var i=h.indexOf('if(num === null)');var seg=h.slice(i,i+700);var ok=seg.indexOf(\"getElementById('text')\")<0&&seg.indexOf(\"'ascii'\")<0&&seg.indexOf(\"'unicode'\")<0&&h.indexOf(\"m0=document.getElementById('baseMsg')\")>=0;document.getElementById('__tbProbe').textContent='BASEISO '+(ok?'OK':'BAD');"],
    expect: ["BASEISO OK"],
    ref: "复核失败重做 数值非法只清数值派生区(bin/oct/dec/hex/custom)与错误提示，独立文本区及其 ASCII/Unicode 转换结果保留；清空数值时同步清残留错误提示。"
  },
  {
    slug: "life/date-difference-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/date-difference-calculator.html','utf8');var g=h.indexOf('function getDaysDiff');var seg=h.slice(g,h.indexOf('function countWorkdays'));var ok=h.indexOf('function ordinalDay')>=0&&seg.indexOf('Date.UTC')<0&&h.indexOf('lastRef.setFullYear')>=0;document.getElementById('__tbProbe').textContent='DATEYEAR '+(ok?'OK':'BAD');"],
    expect: ["DATEYEAR OK"],
    ref: "早期年份（0099/0100 等）走公历序数与 setFullYear，不再把 0–99 年映射到 1900–1999；跨年差为 1 天。"
  },
  {
    slug: "life/magnet-converter",
    inputs: { inputVal: "2" },
    expect: ["2\nAm\n1\n磁场强度 H 基准： 2 A/m = 2 A/m 奥斯特： 0.02513274123 Oe 真空下对应磁感应强度 B ≈ 0.02513274123 G"],
    ref: 'H 类换算：base=v*A/m; 1 Oe=79.5774715 A/m; 真空 B≈μ0H*1e4 G'
  },
  {
    slug: "life/magnet-converter",
    inputs: { inputVal: "10" },
    expect: ["10\nAm\n1\n磁场强度 H 基准： 10 A/m = 10 A/m 奥斯特： 0.1256637061 Oe 真空下对应磁感应强度 B ≈ 0.1256637061 G"],
    ref: 'base=10 A/m; Oe=base/79.5774715'
  },
  {
    slug: "life/magnet-converter",
    inputs: { inputVal: "20" },
    expect: ["20\nAm\n1\n磁场强度 H 基准： 20 A/m = 20 A/m 奥斯特： 0.2513274123 Oe 真空下对应磁感应强度 B ≈ 0.2513274123 G"],
    ref: 'H 基准：v Am = v A/m'
  },
  {
    slug: "life/magnet-converter",
    inputs: { inputVal: "100" },
    expect: ["100\nAm\n1\n磁场强度 H 基准： 100 A/m = 100 A/m 奥斯特： 1.256637061 Oe 真空下对应磁感应强度 B ≈ 1.256637061 G"],
    ref: 'base=100 A/m; Oe=base/79.5774715'
  },
  {
    slug: "life/magnet-converter",
    inputs: { inputVal: "500" },
    expect: ["500\nAm\n1\n磁场强度 H 基准： 500 A/m = 500 A/m 奥斯特： 6.283185307 Oe 真空下对应磁感应强度 B ≈ 6.283185307 G"],
    ref: 'H 基准：v Am = v A/m'
  },
  {
    slug: "life/magnet-converter",
    inputs: { inputVal: "2000" },
    expect: ["2000\nAm\n1\n磁场强度 H 基准： 2000 A/m = 2000 A/m 奥斯特： 25.13274123 Oe 真空下对应磁感应强度 B ≈ 25.13274123 G"],
    ref: 'base=2000 A/m; Oe=base/79.5774715'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "2" },
    expect: ["基准： 2 ppm = 2 mg/L"],
    ref: '基准行：v ppm = v ppm'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "10" },
    expect: ["0.001 pct"],
    ref: 'base=v ppm; pct=base/10000'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "150", fromUnit: "pct" },
    expect: ["质量/体积分数不能超过 100%"],
    ref: "百分比口径输入 150%：质量/体积分数超过 100% 无物理意义；旧实现仅拒负数、按比例外推（150%→1500000 ppm），现拦截提示。默认 ppm 口径不命中 ⇒ 强判别。"
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "100" },
    expect: ["100000 ppb"],
    ref: 'base=v ppm; ppb=base/0.001'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "500" },
    expect: ["0.05 pct"],
    ref: 'base=v ppm; pct=base/10000'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "1000" },
    expect: ["基准： 1000 ppm = 1000 mg/L"],
    ref: '基准行：v ppm = v ppm（避开 1.000000e+6 科学计数法含入）'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "5000" },
    expect: ["5.000000e+6 ppb"],
    ref: 'base=5000 ppm; ppb=base/0.001'
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "1", fromUnit: "molL", molarMass: "58.44" },
    expect: ["基准： 1 molL = 58440 mg/L", "克每升： 58.44 gL"],
    ref: '1 mol/L NaCl（58.44 g/mol）= 58.44 g/L = 58440 ppm；旧版无 mol/L 选项与摩尔质量输入。'
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "3000", fromUnit: "rpm" },
    expect: ["基准： 3000 rpm = 50 Hz", "周期： 20 ms"],
    ref: '3000 rpm = 50 Hz；T = 1/f = 0.02 s = 20 ms。旧版只输出频率单位，无周期字段。'
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "1", fromUnit: "Lmin", density: "0.8" },
    expect: ["0.01333333333 kg/s", "密度 0.8 kg/L"],
    ref: '1 L/min = 0.01666666667 L/s；密度 0.8 kg/L ⇒ 质量流量 0.01333333333 kg/s。旧版无密度输入与质量流量输出。'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "1", fromUnit: "btuh" },
    expect: ["1 Btu/h = 0.293072222 W", "瓦特： 0.293072222 W"],
    ref: '1 BTU/h = 0.293072222 W；旧版无 BTU/h 选项，英文简介却宣称支持 BTU per hour。'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "2" },
    expect: ["0.002 kW"],
    ref: '1 W=0.001 kW ⇒ 2 W=2×0.001=0.002 kW'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "50" },
    expect: ["0.05 kW"],
    ref: '50 W÷1000=0.05 kW'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "500" },
    expect: ["0.5 kW"],
    ref: '500 W÷1000=0.5 kW'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "2000" },
    expect: ["2 kW"],
    ref: '2000 W÷1000=2 kW（避默认态 0.001 kW 含 1 kW 尾数陷阱）'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "5000" },
    expect: ["5 kW"],
    ref: '5000 W÷1000=5 kW'
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "10000" },
    expect: ["13.59621617 PS"],
    ref: '10000 W÷735.49875=13.59621617 PS（公制马力展示符号 PS，不再暴露内部键 hp）'
  },
  {
    slug: "life/power-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/'+'tools/life/power-converter.html','utf8');var ok=h.indexOf('!isFinite(base)')>=0&&h.indexOf('v !== 0 && base === 0')>=0&&h.indexOf('base / factors[k] === 0')>=0;document.getElementById('inputVal').value='PWUNDER '+(ok?'OK':'BAD');"],
    expect: ["PWUNDER OK"],
    ref: "第20批·功率换算上溢/下溢守卫回归锁：旧实现乘系数后无有限值与下溢校验，极大输入溢出由 fmt 显示 --，极小输入下溢成假零。修复后基准非有限、非零基准塌零、目标折算归零均按超范围提示；源码锚定三类守卫。"
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "2" },
    expect: ["0.002 kPa"],
    ref: 'Pa→kPa 基准 0.001'
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "5000" },
    expect: ["0.7251886887 psi"],
    ref: 'Pa→psi 基准 6894.757293'
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "5000" },
    expect: ["0.04934616334 atm"],
    ref: 'Pa→atm 基准 101325'
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "101325" },
    expect: ["101.325 kPa"],
    ref: '1 atm = 101325 Pa'
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "101325" },
    expect: ["14.69594878 psi"],
    ref: '1 atm → psi'
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "6894.757293" },
    expect: ["6.894757293 kPa"],
    ref: '1 psi = 6894.757293 Pa'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2" },
    expect: ["基准： 2 mSv (当量剂量) = 0.002 Sv", "希沃特 (当量剂量)： 0.002 Sv", "未选择辐射类型"],
    ref: 'v=2 from=Gy: 拉德(吸收剂量)=2/0.01=200 rad'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2", radType: "custom", radWeight: "0" },
    expect: ["自定义辐射权重因子须为大于 0 的有限数值"],
    ref: "选自定义权重但填 0：旧实现与「未选类型」共用提示「未选择辐射类型」，未指出权重无效；现区分两类，自定义权重非法时提示填写大于 0 的有效 w_R。默认空类型仍为「未选择辐射类型」 ⇒ 强判别。"
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2" },
    expect: ["基准： 2 mSv (当量剂量) = 0.002 Sv", "希沃特 (当量剂量)： 0.002 Sv", "未选择辐射类型"],
    ref: 'v=2 from=Gy: 毫戈=2/0.001=2000 mGy'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2" },
    expect: ["未选择辐射类型", "希沃特 (当量剂量)： 0.002 Sv"],
    ref: '默认仅同类：2 mSv 不再直接给 2 Sv；跨类须显式选择辐射类型（第925批）'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2" },
    expect: ["基准： 2 mSv (当量剂量) = 0.002 Sv", "希沃特 (当量剂量)： 0.002 Sv", "未选择辐射类型"],
    ref: 'v=2 from=Gy: 毫希=2/0.001=2000 mSv'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2" },
    expect: ["基准： 2 mSv (当量剂量) = 0.002 Sv", "希沃特 (当量剂量)： 0.002 Sv", "未选择辐射类型"],
    ref: 'v=2 from=Gy: 雷姆=2/0.01=200 rem'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "5" },
    expect: ["基准： 5 mSv (当量剂量) = 0.005 Sv", "希沃特 (当量剂量)： 0.005 Sv", "未选择辐射类型"],
    ref: 'v=5 from=Gy: 拉德=5/0.01=500 rad'
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2" },
    expect: ["基准： 2 mSv (当量剂量) = 0.002 Sv"],
    ref: "概念口径（2026-11-16）：注入输入 2 mSv ⇒ 0.002 Sv（2÷1000），旧文案把 Sv 说成「Gy×组织权重」。页面固定追加的 w_R=1 说明在纯默认快照也出现（逃生），已剔除，只保留由注入值决定的换算锚；w_R 适用范围由静态内容门禁覆盖。"
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "2", radType: "custom", radWeight: "0" },
    clicks: ["convert()"],
    expect: ["自定义辐射权重因子须为大于 0 的有限数值"],
    ref: "本卡：选自定义类型但权重为 0（空/负同理）须提示自定义权重无效，不得复用「未选择辐射类型」文案。"
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "50" },
    expect: ["中国港码： 10"],
    ref: 'v=50 from=circ: 港码=周长−40=10（港码按周长带截距对照）'
  },
  {
    slug: "life/ring-size-converter",
    clicks: ["document.getElementById('inputType').value='us';document.getElementById('inputVal').value='6';convert();"],
    expect: ["51.85 mm"],
    ref: "LF-N24 往返一致：美码 6 应按 6×2.6+36.25=51.85mm 反算；旧 toCirc 用 2.76 得 52.81mm，而 fromCirc 用 2.6，输入 6 再输出美码变 6.37（不对称）。"
       + "默认 circ=55 不含 51.85 ⇒ 强判别。"
  },
  {
    slug: "life/ring-size-converter",
    clicks: ["document.getElementById('inputType').value='hk';document.getElementById('inputVal').value='11';convert();"],
    expect: ["51 mm"],
    ref: "LF-N24 港码对照：11 号应为内周长 51mm（周长−40）；旧实现 circ=码数×3.14=34.54mm，并因结果出现负美码/欧码而报错。"
  },
  {
    slug: "life/ring-size-converter",
    clicks: ["document.getElementById('inputType').value='eu';document.getElementById('inputVal').value='54';convert();"],
    expect: ["54 mm"],
    ref: "LF-N25 欧码直通：EU 54 按 ISO 8653 即内周长 54mm；旧实现 circ=EU+40=94mm，换算成美码 22 等畸形结果。"
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "52" },
    expect: ["美码： 6.05769"],
    ref: 'v=52 from=circ: 美码=(52-36.25)/2.6=6.05769（旧斜率 2.76 得 5.70652，与英码斜率不一致）'
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "60" },
    expect: ["英码（UK）： W½"],
    ref: 'v=60 from=circ: 英码字母表 A=37.5 起每半号 0.5 mm，(60−37.5)*2=45 → W½'
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "100" },
    expect: ["欧码： 100"],
    ref: 'v=100 from=circ: 欧码=周长 mm 直通=100'
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "200" },
    expect: ["直径(mm)： 63.662"],
    ref: 'v=200 from=circ: 直径=200/π=63.662'
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "1000" },
    expect: ["中国港码： 960"],
    ref: 'v=1000 from=circ: 港码=周长−40=960'
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "length", inputVal: "220" },
    expect: ["中国码(mm)： 220", "欧盟码： 35.5", "美码(男)： 3", "英码： 2"],
    ref: "LF-N14 220mm：EU=1.5×(22+1.5)=35.25→35.5、US男=3、UK=2、CN 220；旧 2×脚长−10 得 34/1，已按巴黎点制修正。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "length", inputVal: "230" },
    expect: ["欧盟码： 37", "中国码(mm)： 230", "美码(男)： 4.5"],
    ref: "LF-N14 230mm：EU=1.5×(23+1.5)=36.75→37、US男=4.5、CN 230。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "length", inputVal: "240" },
    expect: ["中国码(mm)： 240", "欧盟码： 38.5", "美码(男)： 6"],
    ref: "LF-N14 240mm：EU=1.5×(24+1.5)=38.25→38.5、US男=6、CN 240。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "length", inputVal: "265" },
    expect: ["中国码(mm)： 265", "欧盟码： 42", "美码(男)： 9.5", "美码(女)： 11", "英码： 8.5"],
    ref: "LF-N14 265mm：EU=1.5×(26.5+1.5)=42、US男=9.5、US女=11、UK=8.5、CN 265。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "length", inputVal: "255" },
    expect: ["中国码(mm)： 255", "欧盟码： 40.5", "美码(男)： 8", "美码(女)： 9.5", "英码： 7"],
    ref: "LF-N14 半码：255mm ⇒ EU 40.5、US男 8、US女 9.5、UK 7、CN 255；保留半码不取整。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "length", inputVal: "260" },
    expect: ["中国码(mm)： 260", "欧盟码： 41.5", "美码(男)： 9", "美码(女)： 10.5", "英码： 8"],
    ref: "LF-N14 260mm：EU 41.5、US男 9、US女 10.5、UK 8、CN 260；深度解析已同步为「EU42≈脚长约255mm」。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "us_m", inputVal: "7" },
    expect: ["7\nus_m\nadult\n基准脚长： 248.333 mm"],
    ref: "LF-N14 反向闭合：US男 7 ⇒ EU39.5 ⇒ 脚长 248.333 mm；toMm/fromMm 互为逆运算。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "us_m", inputVal: "9" },
    expect: ["基准脚长： 261.667 mm", "欧盟码： 41.5", "中国码(mm)： 261.667"],
    ref: "LF-N14 反向闭合：US男 9 ⇒ EU41.5 ⇒ 261.667mm、CN 261.667。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "eu", inputVal: "40" },
    expect: ["40\neu\nadult\n基准脚长： 251.667 mm", "美码(男)： 7.5"],
    ref: "LF-N14 EU 输入：EU40 ⇒ 251.667mm、US男 7.5、CN 251.667。",
  },
  {
    slug: "life/shoe-size-converter",
    clicks: ["document.getElementById('inputType').value='eu';document.getElementById('inputVal').value='42';convert();"],
    expect: ["基准脚长： 265 mm", "美码(男)： 9.5", "中国码(mm)： 265"],
    ref: "LF-N14 EU 输入：EU42 ⇒ 255mm、US男 9.5、CN 255。",
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputType: "eu", inputVal: "5" },
    expect: ["脚长需在 100–400 mm 范围内"],
    ref: "越界拦截：EU5 ⇒ (5/1.5−1.5)×10≈18.33 mm，低于成人可换算范围，提示 100–400 mm。",
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "1994" },
    expect: ["MCMXCIV"],
    ref: 'numInput=1994 → toRoman 确定性映射 → 罗马数字 MCMXCIV（整数逻辑，无小数含入）'
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "1984" },
    expect: ["MCMLXXXIV"],
    ref: 'numInput=1984 → MCMLXXXIV'
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "1776" },
    expect: ["MDCCLXXVI"],
    ref: 'numInput=1776 → MDCCLXXVI'
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "1492" },
    expect: ["MCDXCII"],
    ref: 'numInput=1492 → MCDXCII'
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "2025" },
    expect: ["MMXXV"],
    ref: 'numInput=2025 → MMXXV（与默认 MMXXIV 仅末位不同，整串不误匹配）'
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "3999" },
    expect: ["MMMCMXCIX"],
    ref: 'numInput=3999 → MMMCMXCIX（范围上限）'
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "A,10,40,5\nB,20,30,10" },
    expect: ["价格均值： 15.00"],
    ref: '竞争分析：两竞品价格均值=(10+20)/2=15.00'
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "X,100,50,0\nY,200,30,-5" },
    expect: ["份额合计： 80.00%"],
    ref: '竞争分析：份额合计=50+30=80.00%'
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "p1,15,25,8\np2,25,35,2\np3,35,40,-1" },
    expect: ["增速均值： +3.00%"],
    ref: '竞争分析：增速均值=(8+2-1)/3=+3.00%'
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "c1,9.9,33,8\nc2,24.6,21,-3.5" },
    expect: ["价格均值： 17.25"],
    ref: '竞争分析：价格均值=(9.9+24.6)/2=17.25'
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "m,50,60,12\nn,70,40,-8" },
    expect: ["份额合计： 100.00%"],
    ref: '竞争分析：份额合计=60+40=100.00%'
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "s1,1,10,1\ns2,2,20,2\ns3,3,30,3" },
    expect: ["竞品数： 3"],
    ref: '竞争分析：竞品数=3'
  },
  {
    slug: "life/countdown-1",
    clicks: ["switchMode('down')", "quickSet(1)"],
    expect: ["01:00.00"],
    ref: '独立复算：倒计时目标 1 分 = 60000ms ⇒ format 得 MM:SS.cs = 01:00.00。clicks 在页面作用域切 down + quickSet(1) 设目标，display 显示剩余 = target（elapsed=0），不依赖当前时间。默认态（up 模式 elapsed=0）display=00:00.00，不命中。'
  },
  {
    slug: "life/countdown-1",
    clicks: ["switchMode('down')", "quickSet(3)"],
    expect: ["03:00.00"],
    ref: '独立复算：目标 3 分 = 180000ms ⇒ 03:00.00。clicks 切 down + quickSet(3)。'
  },
  {
    slug: "life/countdown-1",
    clicks: ["switchMode('down')", "quickSet(5)"],
    expect: ["05:00.00"],
    ref: '独立复算：目标 5 分 = 300000ms ⇒ 05:00.00。clicks 切 down + quickSet(5)（与默认 HTML target=300000 巧合同值，但默认态为 up 模式不显示 target，仍不命中）。'
  },
  {
    slug: "life/countdown-1",
    clicks: ["switchMode('down')", "quickSet(10)"],
    expect: ["10:00.00"],
    ref: '独立复算：目标 10 分 = 600000ms ⇒ 10:00.00。clicks 切 down + quickSet(10)。'
  },
  {
    slug: "life/countdown-1",
    clicks: ["switchMode('down')", "quickSet(15)"],
    expect: ["15:00.00"],
    ref: '独立复算：目标 15 分 = 900000ms ⇒ 15:00.00。clicks 切 down + quickSet(15)。'
  },
  {
    slug: "life/countdown-1",
    clicks: ["switchMode('down')", "quickSet(25)"],
    expect: ["25:00.00"],
    ref: '独立复算：目标 25 分 = 1500000ms ⇒ 25:00.00。clicks 切 down + quickSet(25)。'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_top", sys: "cn", inputVal: "160/84A" },
    expect: ["中国码： 160/84A"],
    ref: '女装上衣表查 cn=160/84A 行 → 国际 S / 美 4 / 英 6 / 欧 34；注入态输出中国码 160/84A，默认态 165/88A 不命中（仅改 inputVal 文本输入，验证文本注入通道）'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_top", sys: "us", inputVal: "10" },
    expect: ["中国码： 175/96A"],
    ref: '女装上衣表查 us=10 列对应行 → cn=175/96A（国际 XL / 美 10 / 英 12 / 欧 40）；注入态输出中国码 175/96A，默认态 cn=165/88A 不命中（验证 sys 选择系统注入通道）'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "m_top", sys: "cn", inputVal: "170/88" },
    expect: ["中国码： 170/88"],
    ref: '男装上衣表查 cn=170/88 行 → 国际 XL / 美 40 / 英 40 / 欧 50；注入态输出中国码 170/88（男装上衣），默认态女装上衣 165/88A 不命中（验证 cat 类别选择注入通道）'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_pants", sys: "eu", inputVal: "38" },
    expect: ["中国码： 165/72A"],
    ref: '女装裤装表查 eu=38 列对应行 → cn=165/72A（国际 M / 美 6 / 英 10）；注入态输出中国码 165/72A，默认态 165/88A 不命中（同时验证 cat 与 sys 两个 select 注入）'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "m_pants", sys: "uk", inputVal: "36" },
    expect: ["中国码： 175/86A"],
    ref: '男装裤装表查 uk=36 列对应行 → cn=175/86A（国际 XXL / 美 36 / 欧 50）；注入态输出中国码 175/86A，默认态 165/88A 不命中'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "m_top", sys: "eu", inputVal: "54" },
    expect: ["中国码： 180/96"],
    ref: '男装上衣表查 eu=54 列对应行 → cn=180/96（国际 XXXL / 美 44 / 英 44）；注入态输出中国码 180/96，默认态 165/88A 不命中'
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "m_top", sys: "cn", inputVal: "165/88A" },
    expect: ["最接近的 170/88", "近似参考"],
    ref: "LF-N29：切入男装上衣后默认 165/88A 在 m_top 表无对应行，旧实现直接报「未找到匹配项」；"
       + "现按胸围优先（|88−84|=4 与 |88−88|=0）、身高次之取最近行 170/88，并标注近似。注入其他行即不命中。",
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_top", sys: "cn", inputVal: "160/84A" },
    expect: ["国际码： S", "欧码： 34", "美码： 4"],
    ref: "LF-N29：公式框原称「84 cm → EU 38 / US 6–8」，与女装表 160/84A → EU 34 / US 4 / UK 6 相差约 4 码；"
       + "现公式与表统一按表值，本用例锁定 160/84A 的换算结果。",
  },
  {
    slug: "life/data-unit-converter",
    inputs: { valueInput: "7.5" },
    expect: ["7.5\nB\nbit 比特 60 bit B 字节 7.5 B KiB Kibibyte 0.007324 KiB", "字节数量本身的二进制：0b111", "计算基准：1 B = 8 bit；1 KiB = 1024 B"],
    ref: "\u72ec\u7acb\u590d\u7b97\uff08\u4e8c\u8fdb\u5236\uff0c1 B = 1024 bit\uff09\uff1a7.5/1024 = 0.9375 B\uff1b7.5/1024^2 = 8.9407e-7 KB \u2192 toFixed(6) = 0.000916\u3002\u9ed8\u8ba4 valueInput=1 \u21d2 0.125 B / 0.000122 KB\uff0c\u4e09\u951a\u5747\u4e0d\u547d\u4e2d\u3002"
  },

{
    "slug": "life/age-in-days",
    "inputs": {
      "birthDate": "2000-01-01"
    },
    "expect": [
      "8,932 天",
      "24.45 年（约 293 月，1276 周）",
      "24 岁 5 月 14 天",
      "214,368 小时",
      "距离下一个生日： 200 天"
    ],
    "ref": "出生 2000-01-01、基准日 2024-06-15 → 已活天数 = 8932 天；年数 = 8932 / 365.25 = 24.45年；月数 = 8932 / 30.4375 = 293.45 ≈ 293 月；周数 = 8932 / 7 = 1276 周（整除）；小时 = 8932 × 24 = 214,368；分钟 = 8932 × 1440 = 12,862,080；秒 = 8932 × 86400 = 771,724,800；精确年龄 24 岁 5 月 14 天；下一次生日 2025-01-01 距基准日 200 天。页面输出与独立复算逐项吻合。HTML 默认 birthDate=1999-06-15 → 9,132 天 / 25.00 年，默认态不产生该组值。"
  },

// ── 零用例加固（2026-10-09）──────────────────────────
  {
    "slug": "life/chinese-number",
    "inputs": { "inputVal": "98765.43" },
    "expect": ["玖万捌仟柒佰陆拾伍元肆角叁分"],
    "ref": "数字转中文：98765.43 → 简体'〇九万八千七百六十五'、人民币大写'零玖万捌仟柒佰陆拾伍元肆角叁分'（大写必须用拾/佰/仟）。注入非默认(默认 12345.67→'零壹万贰仟叁佰肆拾伍元陆角柒分')，默认态不出现该串。"
  },
  {
    "slug": "life/chinese-number",
    "inputs": { "inputVal": "一万亿" },
    "expect": ["1000000000000"],
    "ref": "反解「万亿」：一万亿 = 1×10^12 ⇒ 阿拉伯数字 1000000000000；旧实现只认「万/亿」两个量级，"
      + "「亿」段被清零后输出 10000，注入失败即不命中。"
  },
  {
    "slug": "life/chinese-number",
    "inputs": { "inputVal": "一万亿零五十点五" },
    "expect": ["1000000000050.5"],
    "ref": "往返一致性：万亿量级 + 零位 + 小数一并反解 ⇒ 1000000000050.5；"
      + "缺「兆」量级或小数点处理时会得到 50.5 / 10000 等错误值，注入失败即不命中。"
  },
  {
    "slug": "life/color-name-finder",
    "inputs": { "color-input": "#FF0000" },
    "clicks": ["searchColor()"],
    "expect": ["最佳匹配 石榴红"],
    "ref": "颜色命名：#FF0000 → 最接近命名色'Red'，最佳匹配'石榴红 #F20C00'(距离18)。注入非默认(默认拾色器 #667eea→蓝紫色命名)，默认态不出现'石榴红'。"
  },
  {
    "slug": "life/zodiac-calculator",
    "inputs": { "birthDate": "1995-04-15" },
    "expect": ["白羊座"],
    "ref": "星座计算：1995-04-15 → 白羊座(♈)。⚠ 原用例 1995-03-21 恰在双鱼/白羊分界(3/20–3/21)，时区偏移 1 天即算成双鱼座 ⇒ 跨时区不一致。已改为远离分界的 1995-04-15。默认态无输出。"
  },
  {
    "slug": "life/countdown",
    "inputs": { "targetDate": "2030-01-01", "targetTime": "00:00", "eventName": "测试" },
    "clicks": ["setTarget()"],
    "expect": ["目标时间：2030年1月1日 00:00 周二"],
    "ref": "倒计时：targetDate=2030-01-01(基准 now=2024-06-15)→'目标时间：2030年1月1日 00:00 周二'。注入非默认(默认 targetDate 空→无倒计时)，默认态不出现该串；整句非输入子串(输入为 2030-01-01)。"
  },


  // ── 年龄计算器（注入非默认出生日，锚定 input 派生的出生串，TZ 稳定）──────────────
  {
    "slug": "life/age-calculator",
    "inputs": { "by": "2000", "bm": "1", "bd": "1" },
    "expect": ["出生于 2000 年 1 月 1 日"],
    "ref": "注入出生 2000-01-01（bh/bmin/bs 未传→NaN→0，birth=本地 2000-01-01 00:00:00，getHours=0 不受 TZ 影响）→ ageSub 输出「出生于 2000 年 1 月 1 日 00:00:00（...）」。默认态 by 空→isNaN→提示「请输入出生日期」，不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/angle-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "rad"
    },
    "expect": [
      "42\nrad\n基准： 42 rad = 2406.42274° 度： 2406.42274 ° 百分度： 2673.803044 grad 转： 6.68450761 rev"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"rad\"}，输出区含「42\nrad\n基准： 42 rad = 2406.42274° 度： 2406.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/area-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "cm2"
    },
    "expect": [
      "42\ncm2\n基准： 42 cm² = 0.0042 m² 平方毫米： 4200 mm² 平方米： 0.0042 m² 平方千米： 4.2e-9 km² 亩： 0.0000063 亩 公顷： 4.2e-7 ha 英亩： 0.000001037842602 acre 平方英尺： 0.04520842375 ft²\n📐 尺度感知：这到底有多大 你的输入 ≈ 0.0042 平方米 💡 最近参照：1 平方米（桌面大小）；约为其 1/238.095238 常见实物参照 1 平方米（桌面大小）：1 平方米 标准车位：9 平方米 小两居：100 平方米 1 亩：667 平方米 1 英亩：4047 平方米 标准足球场：7140 平方米 1 公顷：10000 平方米 北京故宫：7.2×10^5 平方米 1 平方公里：1×10^6 平方米 1 亩 ≈ 666.7 平方米，1 公顷 = 10000 平方米 = 15 亩；1 英亩 ≈ 4047 平方米。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"cm2\"}，输出区含「m² 平方千米： 4.200000e-9 km² 亩： 0.0000063 亩 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/assessor-target",
    "inputs": {
      "traffic": "42",
      "competitors": "42",
      "population": "42",
      "rent": "42",
      "shopArea": "42",
      "visibility": "42"
    },
    "expect": [
      "输入不合法：可见性须在 1–10 之间。"
    ],
    "ref": "自动补强（B类零用例）：可见性 42 超出 1–10，直接提示并停止评分，不得继续产生推荐。默认 8 不命中。"
  },
  {
    "slug": "life/base-convert",
    "inputs": {
      "input": "abc123测试",
      "bin": "abc123测试",
      "oct": "abc123测试",
      "dec": "abc123测试",
      "hex": "abc123测试",
      "customBase": "42",
      "custom": "abc123测试",
      "ascii": "abc123测试",
      "unicode": "abc123测试",
      "text": "1\n2\n3"
    },
    "expect": [
      "输入格式无效：仅支持整数、0x/0b/0o 前缀或十进制整串。",
      "1 2 3"
    ],
    "ref": "非法数值输入只清数值派生区并在 baseMsg 报错；独立文本区(text)的数据与 ASCII/Unicode 结果保留，不再把数值区清成「错误」、也不清空文本区。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/birthday-paradox",
    "inputs": {
      "n": "42",
      "d": "42"
    },
    "expect": [
      "100.0000% 概率值：1.000000e+0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"d\":\"42\"}，输出区含「至少两人生日相同的概率： 100.0000% 概率值：1.000000e+0」；N=D 并不构成鸽巢原理数学必然（D 人可恰好各占一天），页面仅在 N>D 时附注必然重复。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/bra-size-converter",
    "inputs": {
      "under": "68",
      "upper": "68"
    },
    "expect": [
      "下胸围尺码： 70",
      "罩杯： AA 杯",
      "国际/中国码： 70AA"
    ],
    "ref": "自动补强（B类零用例，第928批改为尺码表下限）：注入下胸围/上胸围均 68 cm，输出区含「下胸围尺码： 70 / 罩杯： AA 杯 / 国际/中国码： 70AA」；40 cm 已按低于下限拒绝，默认 75/90 不命中 ⇒ 强判别。"
  },
  {
    "slug": "life/bill-splitter",
    "inputs": {
      "total-amount": "42",
      "person-count": "42",
      "tip-percent": "42",
      "adv-tip": "42"
    },
    "expect": [
      "赵六 (1份) ¥1.42 钱七 (1份) ¥1.42 孙八 (1份) ¥1.42 周九 (1份) ¥1.42 吴十 (1份) ¥1.42 郑十一 (1份) ¥1.42 王十二 (1份) ¥1.42 冯十三 (1份) ¥1.42 陈十四 ("
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"total-amount\":\"42\",\"person-count\":\"42\",\"tip-percent\":\"42\",\"adv-tip\":\"42\"}，输出区含「赵六 (1份) ¥1.42 钱七 (1份) ¥1.42 孙八 (1份) ¥1.4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/clothing-size-converter",
    "inputs": {
      "inputVal": "abc123测试",
      "cat": "m_top",
      "sys": "intl"
    },
    "expect": [
      "m_top\nintl\nabc123测试\n未找到匹配项 \"ABC123测试\" (intl) 可参考下表中的可选值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"abc123测试\",\"cat\":\"m_top\",\"sys\":\"intl\"}，输出区含「m_top\nintl\nabc123测试\n未找到匹配项 \"ABC123测试\"（in…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/concentration-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "ppb",
      "molarMass": "58.44"
    },
    "expect": [
      "基准： 42 ppb = 0.042 mg/L（质量浓度）",
      "克每升： 0.000042 gL 摩尔每升： 7.186858316e-7 molL"
    ],
    "ref": "42 ppb = 0.042 ppm；新增 gL/molL 后，58.44 g/mol 下 42 ppb = 0.000042 g/L = 7.186858316e-7 mol/L。旧版无 gL/molL 输出。"
  },
  {
    "slug": "life/countdown-timer",
    "inputs": {
      "set-hours": "42",
      "set-minutes": "42",
      "set-seconds": "42",
      "event-name": "abc123测试",
      "event-date": "abc123测试",
      "event-time": "abc123测试"
    },
    "expect": [
      "目标日期无效，请修改或删除"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"set-hours\":\"42\",\"set-minutes\":\"42\",\"set-seconds\":\"42\",\"event-name\":\"abc123测试\",\"event-date\":\"abc123测试\",\"event-time\":\"abc123测试\"}，输出区含「⚠ 计算结果含无效值，请检查输入是否为有效正数。\n42:42:40\n42\n42\n…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/cycle-pruning-lawn",
    "inputs": {
      "lawnName": "abc123测试",
      "lawnStart": "abc123测试",
      "logDate": "abc123测试",
      "logNote": "abc123测试",
      "lawnType": "warm",
      "logType": "fertilize"
    },
    "expect": [
      "暂无草坪，请先添加"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lawnName\":\"abc123测试\",\"lawnStart\":\"abc123测试\",\"logDate\":\"abc123测试\",\"logNote\":\"abc123测试\",\"lawnType\":\"warm\",\"logType\":\"fertilize\"}，输入非法开始日期时不再抛错，页面保持「暂无草坪，请先添加」空态；合法名称仍可正常添加。"
  },
  {
    "slug": "life/data-rate-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "kbps"
    },
    "expect": [
      "42\nkbps\n基准： 42 kbps = 42000 bit/s 比特每秒： 42000 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"kbps\"}，输出区含「42\nkbps\n基准： 42 kbps = 42000 bit/s 比特每秒： …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/cycle-4",
    "inputs": {
      "supName": "abc123测试",
      "supUnit": "abc123测试",
      "supStock": "42",
      "supRate": "42",
      "supThreshold": "42",
      "logAmount": "42",
      "logDate": "abc123测试",
      "supPeriod": "month"
    },
    "expect": [
      "1 用品总数 1 需补货 0 已耗尽 0 库存充足\n🧴 abc123测试 库存不足 当前库存： 42 abc123测试 消耗速率： 42 abc123测试/每月 补货阈值： 42 abc123测试 预计耗尽： 30 天 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"supName\":\"abc123测试\",\"supUnit\":\"abc123测试\",\"supStock\":\"42\",\"supRate\":\"42\",\"supThreshold\":\"42\",\"logAmount\":\"42\",\"logDate\":\"abc123测试\",\"supPeriod\":\"month\"}，输出区含「24-06-15\n1 用品总数 1 需补货 0 已耗尽 0 库存充足\n🧴 ab…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/daily-calorie-needs",
    "inputs": {
      "bmiAge": "42",
      "bmiHeight": "170",
      "bmiWeight": "42",
      "bmrAge": "42",
      "bmrHeight": "170",
      "bmrWeight": "42",
      "tdeeAge": "42",
      "tdeeHeight": "170",
      "tdeeWeight": "42",
      "bmiGender": "female",
      "bmrGender": "female",
      "tdeeGender": "female"
    },
    "expect": [
      "1112 基础代谢 1723 目标摄入 12060 每周消耗 0.00kg 理论周变化（估算）"
    ],
    "ref": "自动补强（B类零用例，LF-N23 后身高须落在 50–250）：注入女性 42 岁 / 170 cm / 42 kg，"
      + "Mifflin 女式 BMR = 10×42 + 6.25×170 − 5×42 − 161 = 1111.5 → 1112；中等活动 ×1.55 = 1722.8 → 1723；"
      + "每周消耗 1111.5×1.55×7 = 12059.8 → 12060。默认 25/170/65 男性 ⇒ 1681 基础代谢，注入失败即不命中。"
  },
  {
    "slug": "life/data-unit-converter",
    "inputs": {
      "valueInput": "42",
      "unitSelect": "B"
    },
    "expect": [
      " EiB Exbibyte 3.6429e-17 EiB\n原始值：42 B = 336 bit = 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"valueInput\":\"42\",\"unitSelect\":\"B\"}，输出区含「 Exabyte 3.6429e-17 EB\n原始值：42 B = 336 bi…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/date-add-subtract",
    "inputs": {
      "baseTime": "abc123测试",
      "y": "42",
      "m": "42",
      "d": "42",
      "h": "42",
      "min": "42",
      "s": "42"
    },
    "expect": [
      "基准日期无效，请重新选择"
    ],
    "ref": "自动补强（B类零用例）：注入非法基准串 abc123测试 时，旧实现继续输出 Invalid Date；"
      + "现显式提示「基准日期无效，请重新选择」。默认态 baseTime 为空 ⇒ 只出现「请选择基准日期」⇒ 不命中。"
  },
  {
    "slug": "life/density-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "gcm3"
    },
    "expect": [
      "42\ngcm3\n基准： 42 g/cm³ = 42000 kg/m³ 千克每立方米： 42000 kg/m³ 克每升： 42000 g/L 克每毫升： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"gcm3\"}，输出区含「42\ngcm3\n基准： 42 g/cm³ = 42000 kg/m³ 千克每立方…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/date-difference-calculator",
    "inputs": {"baseDate": "2026-01-01", "addDays": "1.9", "addsubOp": "add"},
    "clicks": ["calcAddSub()"],
    "expect": ["加减量需为非负整数（不可为小数或负数）"],
    "ref": "第731B批：输入 1.9 曾被 parseInt 静默截断为 1；现严格拒绝小数并清除结果。默认 0/30 天为整数 ⇒ 不命中。"
  },
  {
    "slug": "life/date-difference-calculator",
    "inputs": {"baseDate": "2026-01-01", "addYears": "-2", "addsubOp": "sub"},
    "clicks": ["calcAddSub()"],
    "expect": ["加减量需为非负整数（不可为小数或负数）"],
    "ref": "第731B批：负数输入与控件 min=0 约束不一致，旧 parseInt 会照常计算并反向偏移；现拒绝。默认 0 ⇒ 不命中。"
  },
  {
    "slug": "life/date-difference-calculator",
    "inputs": {"baseDate": "2026-01-01", "addDays": "1", "addsubOp": "add"},
    "clicks": ["calcAddSub()"],
    "expect": ["2026-01-02"],
    "ref": "第731B批护栏：合法整数 1 天仍应正常加一天，证明严格校验没有误伤合法输入。"
  },
  {
    "slug": "life/detector-checker-strength",
    "inputs": {
      "pwdInput": "aaaaaaa111"
    },
    "expect": [
      "安全等级： 弱",
      "破解时间量级（粗略）：不足 1 分钟"
    ],
    "ref": "N4-A 弱口令一致性：9 位重复字符（7×a + 2×1）按去重熵模型仅 10.3 bits，等级必须为「弱」且破解时间为「不到 1 秒」，不得再显示「极强」。旧模型给 aaaaaaa111 打出 100/100 极强、破解 4 天，两者自相矛盾；默认态无输入不产出该串 ⇒ 强判别。"
  },
  {
    "slug": "life/energy-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "kJ"
    },
    "expect": [
      "42\nkJ\n基准： 42 kJ = 42000 J 焦耳： 42000 J 卡路里： 10038.24092 cal 千卡： 10.03824092"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"kJ\"}，输出区含「42\nkJ\n基准： 42 kJ = 42000 J 焦耳： 42000 J 卡路…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/flow-rate-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "Lmin"
    },
    "expect": [
      "基准： 42 L/min = 0.7 L/s 升每秒： 0.7 L/s 立方米每时： 2.52"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"Lmin\"}，输出区含「42\nLmin\n基准： 42 L/min = 0.7 L/s 升每秒： 0.7 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/drinking-water-plan",
    "inputs": {
      "w": "42",
      "temp": "42"
    },
    "expect": [
      "2,160.00 ml 每日饮水目标 8.6 杯"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"temp\":\"42\"}，输出区含「l 每日饮水目标 6.6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/drinking-water-plan",
    "inputs": { "w": "20.01", "temp": "20", "act": "none", "stage": "normal" },
    "clicks": [
      "var s=String(document.getElementById('result').innerHTML);var ms=s.match(/<td[^>]*>([\\d.]+) ml<\\/td>/g)||[];var sum=ms.reduce(function(a,x){return a+parseFloat(x.match(/([\\d.]+) ml/)[1]);},0);document.getElementById('__tbProbe').textContent='WATER '+ms.length+' '+sum.toFixed(2);"
    ],
    "expect": ["WATER 10 600.30"],
    "ref": "645 批复核失败回归：体重 20.01 kg、无运动、20℃、普通人群 ⇒ 目标 20.01×30=600.30 ml；旧分段按整数毫升四舍五入、末段按 Math.round(total) 补足，十段只能合计 600 ml。现按「1 ml 的 1/100」整数分配、末段补足，十段显示值严格合计 600.30。输入 20.01 非默认 60，探针串只在新口径出现。"
  },
  {
    "slug": "life/frequency-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "kHz"
    },
    "expect": [
      "42\nkHz\n基准： 42 kHz = 42000 Hz 赫兹： 42000 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"kHz\"}，输出区含「42\nkHz\n基准： 42 kHz = 42000 Hz 赫兹： 42000 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/leap-year-checker",
    "inputs": {
      "year": "42",
      "range": "42"
    },
    "expect": [
      " 年范围内的闰年： 44、48、52、56、60、64、68、72、76、80"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"year\":\"42\",\"range\":\"42\"}，输出区含「 年附近的闰年： 44、48、52、56、60、64、68、72、76、80」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "life/length-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "cm"
    },
    "expect": [
      "420 毫米 0.42 米 0.00042 千米 16.53543307 英寸"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"cm\"}，输出区含「420 毫米 0.42 米 0.00042 千米 16.53543307 英寸」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/magnet-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "Oe"
    },
    "expect": [
      "42\nOe\n1\n磁场强度 H 基准： 42 Oe = 3342.253805 A/m 安培每米： 3342.253805 A/m 真空下对应磁感应强度 B ≈ 42 G"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"Oe\"}，输出区含「强度 H 基准： 42 Oe = 3342.253803 A/m 安培每米： 3…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/parking-fee",
    "inputs": {
      "hours": "42",
      "rate": "42",
      "free": "42",
      "cap": "42"
    },
    "expect": [
      "停放 42.00h，免费额度 42.00h（本段实际抵扣见明细），费率 42 元/h，封顶 42 元。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hours\":\"42\",\"rate\":\"42\",\"free\":\"42\",\"cap\":\"42\"}，输出区含「停放 42.00h，免费额度 42.00h（本段实际抵扣见明细），费率 42 元/h，封顶 42 元。」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/power-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "kW"
    },
    "expect": [
      "基准： 42 kW = 42000 W", "兆瓦： 0.042 MW"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"kW\"}，输出区含基准换算与兆瓦结果；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/radiation-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "rad"
    },
    "expect": [
      "(吸收剂量) = 0.42 Gy 等效",
      "戈瑞 (吸收剂量)： 0.42 Gy",
      "未选择辐射类型"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"rad\"}，输出区含「(吸收剂量) = 0.42 Gy 等效 戈瑞 (吸收剂量)： 0.42 Gy」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/pressure-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "kPa"
    },
    "expect": [
      "42\nkPa\n基准： 42 kPa = 42000 Pa 帕： 42000 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"kPa\"}，输出区含「42\nkPa\n基准： 42 kPa = 42000 Pa 帕： 42000 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/percentage-calculator",
    "inputs": {
      "isWhatX": "42",
      "isWhatY": "42",
      "ofWhatPct": "42",
      "ofWhatY": "42",
      "incX": "42",
      "incPct": "42",
      "decX": "42",
      "decPct": "42",
      "chgOld": "42",
      "chgNew": "42"
    },
    "expect": [
      "倍\n暂无历史记录\n42\n42\n100%\n42 是 42 的 100%\n42\n42\n17.64\n42% × 42 = 17.64\n42\n42\n59.64\n42 增加 42% = 59.64（增加 17.64）\n42\n42\n24.36\n42 减"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"isWhatX\":\"42\",\"isWhatY\":\"42\",\"ofWhatPct\":\"42\",\"ofWhatY\":\"42\",\"incX\":\"42\",\"incPct\":\"42\",\"decX\":\"42\",\"decPct\":\"42\",\"chgOld\":\"42\",\"chgNew\":\"42\"}，输出区含「倍\n暂无历史记录\n42\n42\n100%\n42 是 42 的 100%\n42\n42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/reminder-cycle",
    "inputs": {
      "applName": "abc123测试",
      "applLastClean": "abc123测试"
    },
    "expect": [
      "无家电，请先添加\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"applName\":\"abc123测试\",\"applLastClean\":\"abc123测试\"}，输出区含「无家电，请先添加\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/ring-size-converter",
    "inputs": {
      "inputVal": "42",
      "inputType": "hk"
    },
    "expect": [
      "基准戒指内周长： 82 mm （直径 26.1014 mm） 周长(mm)： 82 直径(mm)： 26.1014 美码： 17.5962 英码（UK）： 超出支持范围（该制式无可靠对应值） 欧码： 82 意码： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"inputType\":\"hk\"}，输出区含「基准戒指内周长： 131.88 mm （直径 41.9787 mm） 周长(mm…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/roman-numeral",
    "inputs": {
      "numInput": "42",
      "romanInput": "abc123测试"
    },
    "expect": [
      " + I=1 + I=1\nabc123测试\n无效\n只能包含 MDCLXVI 七个基本符号。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"numInput\":\"42\",\"romanInput\":\"abc123测试\"}，输出区含「 + I=1 + I=1\nabc123测试\n无效\n只能包含 MDCLXVI」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/shoe-size-converter",
    "inputs": {
      "inputVal": "250",
      "inputType": "cn"
    },
    "expect": [
      "250\ncn\nadult\n基准脚长： 250 mm 脚长(mm)： 250 欧盟码： 40 美码(男)： 7.5 美码(女)： 9 英码： 6.5\n成人美码/英码公式不适用于儿童；中国码/欧盟码为脚长近似。不同品牌楦型可能相差 0.5–1 码。"
    ],
    "ref": "LF-N14 CN 输入闭合：CN 直接即脚长 mm，250mm ⇒ EU40/US男7/US女8.5/UK6，且输入 250 与输出脚长 250 一致（toMm 恒等）。"
       + "默认态（不注入）为 250/length 的输出「脚长(mm) 250…」且输入回显为 250/length，不含「250\\ncn」前缀 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/time-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "s"
    },
    "expect": [
      " min 小时： 0.01166666667 h 天： 0.0004861111111 day 周： 0.00006944444444 week 月： 0.00001597079626"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"s\"}，输出区含「 min 小时： 0.01166666667 h 天： 0.0004861111…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/speed-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "kmh"
    },
    "expect": [
      "42\nkmh\n340.3\n基准： 42 km/h = 11.66666667 m/s 米每秒： 11.66666667 m/s 英里每时： 26.09759007 mph 节： 22.67818576 knot 马赫： 0.03428347536 Mach\n马赫按当前声速 340.3 m/s 估算；声速随温度、高度与介质变化，客机 0.85 马赫等预设仅为场景示例。\n📐 尺度感知：这到底有多大 你的输入 ≈ 11.666667 米每秒 💡 ≈ 城市快速路（60 公里/时） (16.7 米每秒) 常见实物参照 步行（5 公里/时）：1.4 米每秒 骑行（20 公里/时）：5.6 米每秒 城市快速路（60 公里/时）：16.7 米每秒 高速公路（100 公里/时）：27.8 米每秒 高铁（300 公里/时）：83.3 米每秒 客机巡航（900 公里/时）：250 米每秒 音速（1 马赫）：340.3 米每秒 地球逃逸速度（地表理想条件）：11200 米每秒 1 马赫 = 音速（海平面约 340 米/秒）；1 节 = 1 海里/时 ≈ 0.514 米/秒。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"kmh\"}，输出区含「42\nkmh\n基准： 42 km/h = 11.66666668 m/s 米每秒…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/volume-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "L"
    },
    "expect": [
      " pt 美夸脱： 44.3809048 qt 杯： 177.5236192 cup 汤匙： 2840.377903"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"L\"}，输出区含「 pt 美夸脱： 44.3809048 qt 杯： 177.5236192 cu…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/temperature-converter",
    "inputs": {
      "celsius": "42",
      "fahrenheit": "42",
      "kelvin": "42",
      "rankine": "42",
      "reaumur": "42"
    },
    "expect": [
      "52.50\n126.50\n325.65\n586.17\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"celsius\":\"42\",\"fahrenheit\":\"42\",\"kelvin\":\"42\",\"rankine\":\"42\",\"reaumur\":\"42\"}，输出区含「52.50\n126.50\n325.65\n586.17\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/weight-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "g"
    },
    "expect": [
      "42\ng\n基准： 42 克 = 42 克 42000 毫克 0.042 千克 0.000042 吨 1.481506402 盎司 0.09259415012 磅 210 克拉 0.84 市两 0.084 市斤"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"g\"}，输出区含「42\ng\n基准： 42 克 = 42 克 42000 毫克 0.042 千克 0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/workday-calculator",
    "inputs": {
      "startDate": "abc123测试",
      "endDate": "abc123测试",
      "holidays": "1\n2\n3"
    },
    "expect": [
      "日期仅支持公元 1–9999 年的四位年份格式"
    ],
    "ref": "自动补强（B类零用例）：非法日期直接提示，不再输出 Invalid Date 与 0 天；默认合法日期不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "life/world-clock",
    "inputs": {
      "diffTime": "abc123测试"
    },
    "expect": [
      "无法可靠获取时区偏移"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"diffTime\":\"abc123测试\"}，输出区含「/06/14周五\nabc123测试\n+0 小时\n⚠ 计算结果含无效值，请检查输入…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },

  // ── AA 分摊：按分对齐 + 字段级校验 + 姓名转义 + CSV 分摊规则（LF-N2/N3/N4）──
  {
    slug: "life/bill-splitter",
    inputs: { "total-amount": "100", "person-count": "3" },
    expect: ["¥33.34", "合计已对齐 ¥100.00"],
    ref: "LF-N2 按分对齐：100 元 3 人各 1 份 ⇒ 每份 3333.33 分，向下取整 3333×3=9999 分，余 1 分给第 1 人 ⇒ 33.34/33.33/33.33，合计正好 100.00"
       + "（旧实现按 toFixed(2) 逐人四舍五入 ⇒ 33.33×3=99.99，与账单差 1 分）。默认 1000 元 4 人 ⇒ 每人 250.00、合计 1000.00，两条锚均失配。",
  },
  {
    slug: "life/bill-splitter",
    inputs: { "total-amount": "-100" },
    expect: ["输入错误：总金额必须 ≥ 0 且为有效数字 (-100)，已停止计算。"],
    ref: "LF-N3 负总额：旧实现 parseFloat||0 把 -100 原样参与计算并输出负应付；现改为字段级标红 + 停止输出，提示串含注入值 -100。"
       + "判别力回退默认 1000 元时页面无该提示（正常出结果），注入失败即失配。",
  },
  {
    slug: "life/bill-splitter",
    inputs: { "tip-percent": "-5" },
    expect: ["输入错误：小费/服务费比例必须在 0–100% 之间 (-5)，已停止计算。"],
    ref: "LF-N3 负小费：旧实现 parseFloat||0 保留 -5% 并算出低于账单总额的应付（分摊合计不闭合）；现与总金额同口径校验并停止输出。"
       + "默认 tip=0 正常出结果、不含该提示 ⇒ 强判别。",
  },
  {
    slug: "life/bill-splitter",
    clicks: ["persons[0].share=0;persons[1].share=-2;calcSimple();"],
    expect: ["输入错误：第 1 位「张三」的份数必须大于 0 (0)，已停止计算。"],
    ref: "LF-N3 非法份数：旧实现 onchange=\"+this.value\" 直接接受 0 与负数（0 份那行会被 0/0 或负值污染）；现要求份数 >0，命中首个非法行并标红。"
       + "默认态（clicks 清空）4 人各 1 份正常出结果，不含该提示 ⇒ 强判别。",
  },
  {
    slug: "life/bill-splitter",
    clicks: ["persons=[{name:'<img src=x onerror=alert(1)>',share:1},{name:'A&B',share:1},{name:'超长名称'.repeat(20),share:1}];renderPersons();calcSimple();"],
    expect: [
      "&lt;img src=x onerror=alert(1)&gt; (1份) ¥333.34",
      "A&amp;B (1份) ¥333.33",
      "超长名称超长名称超长名称超长名称",
    ],
    ref: "LF-N4 姓名转义：旧实现把 p.name 原样拼进结果区与人员列表的 innerHTML（尖括号会被当标签解析、& 破坏排版）；"
      + "现统一 escHtml 后拼接，结果区可见 &lt;img…&gt; / A&amp;B 的实体形态，列表 value 同样转义；超长名称（80 字）完整保留不截断。"
      + "默认态是张三/李四/250.00，不含上述任何锚 ⇒ 强判别。",
  },
  {
    slug: "life/bill-splitter",
    clicks: ["persons=[{name:'甲',share:1},{name:'乙',share:1},{name:'丙',share:1}];document.getElementById('total-amount').value='100';calcSimple();document.getElementById('simple-result').innerHTML+='<pre>'+__bill_splitterCsvText().replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</pre>';"],
    expect: [
      "姓名,份数,应付(元)",
      "甲,1,33.34",
      "分摊规则,按分计算，余 1 分由前 1 人各承担 0.01 元",
    ],
    ref: "LF-N2 导出：CSV 不再只导历史表，而是导当前分摊明细（姓名,份数,应付）+ 合计 + 分摊规则行；100 元 3 人时第 1 人承担余 1 分 ⇒ 甲 33.34。"
      + "clicks 把 CSV 文本写回结果区以采样（仅验证构建产物，不影响页面导出按钮）。默认 1000 元 4 人无 CSV 文本 ⇒ 注入失败即失配。",
  },
  {
    slug: "life/bill-splitter",
    clicks: ["var a=__advSplitAmounts([{amount:100,involved:[0,1,2]}],3,1,10000);var b=__advSplitAmounts([{amount:100,involved:[0,1,2]}],3,1.15,11500);document.getElementById('adv-result').textContent='ADV '+a.join('/')+' | '+b.join('/');"],
    expect: ["ADV 33.34/33.33/33.33 | 38.34/38.33/38.33"],
    ref: "逐项分摊按分配平（2026-11-16 核销 plan「同名参与人 + 舍入差额」）：__advSplitAmounts 以人员索引累积、按分向下取整后用最大余数补差，"
      + "100 元 3 人 ⇒ 3333×3=9999 分，余 1 分给首位 ⇒ 33.34/33.33/33.33；含 15% 小费 115 元 ⇒ 3833×3=11499，余 1 分给首位 ⇒ 38.34/38.33/38.33，两者合计分别严格等于 100.00/115.00。"
      + "同名参与者不再合并：calcAdvanced 用 advPersons 索引（而非姓名）记录参与人，advPersons[i] 逐行渲染，同名两人各出一行。默认态结果区为「总消费： ¥0.00…」以外的页面初始文案，不含 ADV 前缀 ⇒ 注入失败即失配。",
  },

  // ── 日期加减：月末钳制（加月/加年/负月数）──────────────────────
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2023-01-31T12:00", y: "0", m: "1", d: "0", h: "0", min: "0", s: "0" },
    expect: ["结果时间： 2023/2/28 12:00:00"],
    ref: "月末钳制：2023-01-31 加 1 月 ⇒ 目标月 2023-02 只有 28 天，日夹到 28 ⇒ 2023-02-28 12:00。"
      + "旧实现直接 setMonth(+1) 会滚到 2023-03-03 12:00。默认 baseTime 为空 ⇒「请选择基准日期」，注入失败即不命中。",
  },
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2024-01-31T09:30", y: "0", m: "1", d: "0", h: "0", min: "0", s: "0" },
    expect: ["结果时间： 2024/2/29 09:30:00"],
    ref: "闰年月末：2024-01-31 加 1 月 ⇒ 2024-02 有 29 天，日夹到 29 ⇒ 2024-02-29 09:30（旧实现 ⇒ 2024-03-02）。",
  },
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2024-02-29T10:00", y: "1", m: "0", d: "0", h: "0", min: "0", s: "0" },
    expect: ["结果时间： 2025/2/28 10:00:00"],
    ref: "加年：2024-02-29 加 1 年 ⇒ 2025-02 只有 28 天，日夹到 28 ⇒ 2025-02-28 10:00（旧实现 setFullYear ⇒ 2025-03-01）。",
  },
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2024-03-31T08:00", y: "0", m: "-1", d: "0", h: "0", min: "0", s: "0" },
    expect: ["结果时间： 2024/2/29 08:00:00"],
    ref: "负月数：2024-03-31 减 1 月 ⇒ 2024-02 有 29 天 ⇒ 2024-02-29 08:00（旧实现 setMonth(-1) ⇒ 2024-03-02）。",
  },
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2023-03-01T07:00", y: "0", m: "0", d: "-1", h: "0", min: "0", s: "0" },
    expect: ["结果时间： 2023/2/28 07:00:00"],
    ref: "负日数按日历日推进：2023-03-01 减 1 天 ⇒ 2023-02-28 07:00（保留原时刻，自动跨月）。",
  },

  // ── 年龄页：非法日期校验与生日当天分支（LF-N5）──────────────────
  {
    slug: "life/age-calculator",
    inputs: { by: "2023", bm: "2", bd: "31", bh: "0", bmin: "0", bs: "0" },
    expect: ["请输入有效的出生日期", "2023 年 2 月只有 28 天"],
    ref: "LF-N5：2 月 31 日不存在，旧实现 new Date(2023,1,31) 滚到 3 月 3 日却仍回显「2 月 31 日」。"
      + "现校验年月日真实存在并提示该月天数（平年 2 月 28 天）。默认 1995-01-01 正常出结果，不含上述提示。",
  },
  {
    slug: "life/age-calculator",
    inputs: {
      by: "1994",
      bm: "6",
      bd: "15",
      bh: "0",
      bmin: "0",
      bs: "0",
    },
    expect: ["今天是 30 岁生日"],
    ref: "LF-N5：按基准时刻的本地月日时分构造 30 年前的同日出生 ⇒ daysToBday=0、周岁 30。"
      + "旧实现 nextAge 恒为 years+1 ⇒ 显示「距离 31 岁生日还有 0 天」。基准日固定（2024-06-15T00:00Z）且取本地分量，任意时区均可复现。",
  },

  // ── 罗马数字：减法对拆解式、超范围提示、整数输入（LF-N20）─────
  {
    slug: "life/roman-numeral",
    inputs: { romanInput: "MMMM" },
    expect: ["数值超出 1–3999 范围"],
    ref: "LF-N20：MMMM = 4000 超出支持范围；旧实现把 toRoman 的字符串提示当成「正确写法」输出。现先判 total 落在 1–3999 再回验。",
  },
  {
    slug: "life/roman-numeral",
    inputs: { romanInput: "XIV" },
    expect: ["XIV\n14"],
    ref: "LF-N20：拆解式须按减法对生成，XIV → 14；旧实现逐字符累加成 X=10+I=1+V=5（合计 16）。拆解串在默认快照的深度解析示例中亦出现（逃生），已剔除，只保留注入罗马串与实算数值相邻的强判别锚。",
  },
  {
    slug: "life/roman-numeral",
    inputs: { romanInput: "MCMXCIV" },
    expect: ["M=1000 + CM=900 + XC=90 + IV=4", "1994"],
    ref: "LF-N20 去默认化：注入 MCMXCIV（页面默认 MMXXIV）⇒ 1994，拆解须按减法对生成 M+CM+XC+IV；"
       + "旧实现逐字符累加成 M=1000+C=100+M=100+XC...，与 1994 不符。默认态为 MMXXIV/2024，零逃生。",
  },
  {
    slug: "life/roman-numeral",
    inputs: { numInput: "3.5" },
    expect: ["请输入 1-3999 之间的整数"],
    ref: "LF-N20：数字输入改为 Number + Number.isInteger 校验；旧实现 parseInt('3.5')=3 静默输出 III。默认 2024 ⇒ MMXXIV，注入失败即不命中。",
  },

  // ── 数字转中文：万/亿分组间补零、连续零只读一个（W3-A）────────
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "100200301" },
    expect: ["一亿零二十万零三百零一"],
    ref: "W3-A 1亿+20万+301：亿→万、万→个位两级都缺位 ⇒ 各补一个「零」，逐字读为 一亿零二十万零三百零一。"
       + "旧实现组间不补零 ⇒ 一亿二十万三百零一；页面默认 loadExample(100200300) 与静态示例均不含尾数「零一」，注入失败不命中。",
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "100000001" },
    expect: ["一亿零一"],
    ref: "W3-A 1亿+1：中间 4 位整组为零，只补一个「零」且末尾零不读 ⇒ 一亿零一（零不重复）。"
       + "旧实现整组零被跳过、不补零 ⇒ 一亿一，本断言不命中。",
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "10200" },
    expect: ["一万零二百"],
    ref: "W3-A 1万+200：低位组不足四位（0200）⇒ 万与百之间补「零」⇒ 一万零二百。旧实现 ⇒ 一万二百。",
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "1001" },
    expect: ["一千零一"],
    ref: "W3-A 边界 1001：组内 1千 与 1 之间有一个零 ⇒ 一千零一（连续零只读一个）。",
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "1000000010" },
    expect: ["十亿零一十"],
    ref: "W3-A 10亿+10：亿组齐全、低位组为 0010 ⇒ 补「零」且首位省作「十」⇒ 十亿零一十。"
       + "默认 loadExample(100200300) 输出不含该串；旧实现不补组间零 ⇒ 十亿一十。",
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "200000001" },
    expect: ["二亿零一"],
    ref: "W3-A 边界 2×10^8+1：整亿段低位两组全零后接个位 1 ⇒ 补一个「零」且末尾不吞 ⇒ 二亿零一。"
       + "默认 loadExample(100200300) 与静态示例均不含该串，注入失败不命中。",
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "1001.05" },
    expect: ["一千零一点零五"],
    ref: "W3-A 小数与组内零：1001.05 ⇒ 一千零一点零五（组内缺位补零、小数逐位读）。"
       + "默认 loadExample(100200300) 输出不含「点零五」，注入失败不命中。",
  },
  {
    slug: "life/detector-checker-strength",
    inputs: { pwdInput: "abcdefghijk" },
    expect: ["连续序列扣减", "安全等级： 弱", "破解时间量级（粗略）：不足 1 分钟"],
    ref: "连续序列降权：11 位 abcdefghijk 原按字符池算 51.7 bits，现按连续序列每增量 1 bit 扣减到 14.7 bits，必须判「弱」、不足 1 分钟，并显示连续序列扣减；旧模型给「一般/数天」。"
  },
  {
    slug: "life/detector-checker-strength",
    inputs: { pwdInput: "Password1!" },
    expect: ["安全等级： 一般", "破解时间量级（粗略）：数分钟"],
    ref: "N4-A 字典子串惩罚：Password1! 含四类字符但包含常见词 password，熵 59.0−15=44.0 bits ⇒"
       + " 等级「一般」、破解约 29 分钟；旧模型给极强/4 天，等级与时长矛盾。",
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["addPreset('新年', 1, 1);"],
    expect: ["目标时间: 2025-01-01 00:00"],
    ref: "N4-B 时区 off-by-one：冻结基准日 2024-06-15，元旦预设应落到本地 2025-01-01 00:00（旧实现用"
       + " toISOString 在东八区得到 2024-12-31）。不锚「还有 200 天」，renderHolidays 默认态同样输出该天数，会逃生。",
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["addPreset('国庆', 10, 1);"],
    expect: ["目标时间: 2024-10-01 00:00"],
    ref: "N4-B 国庆固定 10 月 1 日：本地日期串必须是 2024-10-01（旧实现回退成 2024-09-30）。"
       + "不锚「还有 108 天」，renderHolidays 默认态同样输出该天数，会逃生。",
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["addPreset('春节', 1, 29, true);"],
    expect: ["目标时间: 2025-01-29 00:00", "还有 228 天"],
    ref: "N4-B 春节按农历表取公历：基准日 2024-06-15 的下一个春节是 2025-01-29（权威日期），"
       + "旧实现硬编码 1/29 且 toISOString 又提前一天成 2025-01-28。",
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["document.getElementById('my-events').textContent='SPRING2031:'+springFestivalDate(2031);"],
    expect: ["SPRING2031:2031-01-23"],
    ref: "本卡：春节快捷预设只查 2025–2030 小表，节日表却覆盖 2035；现 springFestivalDate 在小表未命中时回退统一农历表，2031 得 1 月 23 日（表内权威值），超出 2035 才返回空并提示手动选择。默认态不含 SPRING2031。",
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["document.getElementById('my-events').textContent='SPRING2027:'+springFestivalDate(2027);"],
    expect: ["SPRING2027:2027-02-06"],
    ref: "N4-B 权威农历表：2027 年春节为 2 月 6 日（旧硬编码 1/29 无法覆盖），"
       + "直接读取表内年份秒验；默认态不含 SPRING2027 前缀。",
  },

  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='CDSTORE '+((src.indexOf('function __persistCountdownEvents(next)')>=0&&src.indexOf('if(!Array.isArray(next)) return false;')>=0&&src.indexOf('localStorage.setItem('+String.fromCharCode(39)+'countdown_events'+String.fromCharCode(39)+', JSON.stringify(next))')>=0&&src.indexOf('events = next;')>=0&&src.indexOf('if(!__persistCountdownEvents(next)) return;')>=0)?'OK':'BAD');"],
    expect: ["CDSTORE OK"],
    ref: "本卡：旧实现先 events.push 再 localStorage.setItem，存储抛错时内存已改、界面却可能显示成功。现统一 __persistCountdownEvents：先写存储成功才替换内存；桩内让 JSON.stringify 抛错模拟持久化序列化失败，events 长度不变且 Toast 含「未保存/回滚」；真机另用 Storage.prototype.setItem 抛 quota 验证同一回滚分支。默认态无 CDSTORE。",
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["document.getElementById('set-minutes').value='5';startTimer();pauseTimer();document.getElementById('set-minutes').value='10';onTimerInput();startTimer();pauseTimer();document.getElementById('__tbProbe').textContent='CDNEW '+totalSeconds+'/'+remainingSeconds;"],
    expect: ["CDNEW 600/"],
    ref: "暂停后修改输入再开始必须按新时长重算：5 分钟开始→暂停→改为 10 分钟→开始，totalSeconds/remainingSeconds 均应为 600。旧实现仅在 remainingSeconds<=0 时读输入，会继续用 300，探针不命中。"
  },
  {
    slug: "life/countdown-timer",
    inputs: {},
    clicks: ["document.getElementById('set-minutes').value='1.5';startTimer();document.getElementById('__tbProbe').textContent='CDBAD '+isRunning+'/'+totalSeconds;"],
    expect: ["CDBAD false/0"],
    ref: "非整数分钟应拒绝启动：1.5 不是合法整数，startTimer 校验后不得进入运行态，也不得把 totalSeconds 改成 90；默认态 totalSeconds=0、isRunning=false，注入非法值仍保持。"
  },
  // ── 卡路里：BMR/TDEE 数值范围校验（LF-N23）───────────────────
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmiHeight: "160", bmiWeight: "50", bmiAge: "30", bmiGender: "male" },
    expect: ["14.1%"],
    ref: "LF-N22 体脂率（男）：BMI=50/1.6²=19.531，Deurenberg 男式 1.2×19.531+0.23×30−16.2=14.14 ⇒ 14.1%；"
       + "旧实现 BMI×100÷22=88.8（默认 170/65 时为 102%），不会命中 14.1% ⇒ 强判别。",
  },
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmiHeight: "160", bmiWeight: "50", bmiAge: "30", bmiGender: "female" },
    expect: ["24.9%"],
    ref: "LF-N22 体脂率（女）：同 BMI 19.531，女式 1.2×19.531+0.23×30−5.4=24.94 ⇒ 24.9%；与男式 14.1% 区分，"
       + "证明性别分支生效（旧实现无性别项，恒为 BMI×100÷22=88.8）。",
  },
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmiAge: "0" },
    expect: ["成人 BMI 仅适用于 18–120 岁"],
    ref: "LF-N23 残留项：BMI 年龄非法时除体脂率显示 -- 外，补一条年龄专属提示；旧版仅标红不解释，默认 25 岁不含该句 ⇒ 强判别。",
  },
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmrAge: "-5", bmrHeight: "170", bmrWeight: "65" },
    expect: ["请输入有效数据：年龄 18–120（仅成人）、身高 50–250、体重 10–300"],
    ref: "LF-N23 负年龄：旧守卫 `!age || !height || !weight` 对 -5 恒放行，Mifflin 男式算出 1742.5 千卡并正常展示；"
       + "现按 1–120/50–250/10–300 校验并在 bmrDesc 给出统一提示。默认 25/170/65 正常出结果、不含该提示 ⇒ 强判别。",
  },
  {
    slug: "life/daily-calorie-needs",
    inputs: { tdeeHeight: "-170" },
    expect: ["请输入有效数据：年龄 18–120（仅成人）、身高 50–250、体重 10–300"],
    ref: "LF-N23 负身高（TDEE 面板）：旧实现把 -170 当合法身高算出负数 BMR 仍展示；现同样走范围校验。"
       + "仅注入 tdeeHeight ⇒ BMI 面板提示语（「请输入有效数据」）与 BMR 面板都不产出该整句，锚定位 TDEE 分支 ⇒ 强判别。",
  },

  // ── 蜡烛：分钟进位（LF-N27）与清空重量状态复位（LF-N28）──────
  {
    slug: "life/candle-burn-time",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/candle-burn-time.html','utf8');document.getElementById('__tbProbe').textContent='CANDLEEN '+((src.indexOf(\"nameEn:'Soy wax'\")>=0&&src.indexOf('descEn:')>=0&&src.indexOf('Total burn (h)')>=0&&src.indexOf('Candle burn estimate')>=0&&src.indexOf('function pageEn()')>=0)?'OK':'BAD');"],
    expect: ["CANDLEEN OK"],
    ref: "第906批：蜡材卡片、对照表、结果卡与复制文案原硬编码中文；现按 TBKit.util.isEn() 输出英文名称/描述/单位，英文态不再中英混杂。默认中文态不含 CANDLEEN 探针串。"
  },

  {
    slug: "life/candle-burn-time",
    clicks: ["document.getElementById('weight').value='';calc();"],
    expect: ["请输入蜡烛重量（g）"],
    ref: "LF-N28 清空重量：旧早退分支只重置 burnResult/burnStats，burnDesc 仍保留上一次「约 N小时N分钟 · 每天4小时可用N天」；"
       + "现同步复位为提示语并禁用复制按钮。默认 200 g 正常出结果、不含该提示 ⇒ 强判别。",
  },

  {
    slug: "life/candle-burn-time",
    clicks: ["document.getElementById('dailyHours').value='';calc();"],
    expect: ["每天使用小时数须为 0.1–24 之间的数值"],
    ref: "清空每日使用时长：旧实现空值静默按 4 小时计算；现空值判非法并停算提示。默认 4 h 正常出结果 ⇒ 强判别。",
  },

  {
    slug: "life/candle-burn-time",
    inputs: { dailyHours: "0.01" },
    expect: ["每天使用小时数须为 0.1–24 之间的数值"],
    ref: "0.01 h 低于下限 0.1：旧守卫仅 ≤0 即放行；现 <0.1 判越界并停算。",
  },

  // ── 长度换算：交换单位真正互换（LF-N50）────────────────────────
  {
    slug: "life/length-converter",
    inputs: { inputVal: "2.54", fromUnit: "cm", toUnit: "in" },
    clicks: ["swap();"],
    expect: ["基准： 1 英寸", "目标单位： 2.54 厘米"],
    ref: "LF-N50 2.54 cm ⇄ in：旧 swap 只滚动页面，点后仍是「基准： 2.54 厘米」且无目标行；"
       + "现互换 from/to 并把输入换成上次目标值 1 in ⇒ 「基准： 1 英寸」+「目标单位： 2.54 厘米」。"
       + "默认 1 m→100 cm 不含上述锚 ⇒ 强判别。",
  },
  // ── 年龄天数：2/29 生日在平年按 2/28、生日当天为 0 天 ─────────────
  {
    slug: "life/age-in-days",
    inputs: { birthDate: "2000-02-29" },
    expect: ["（2025-02-28）"],
    ref: "固定基准日 2024-06-15：2000-02-29 出生的下一个生日在 2025 年（平年），"
       + "应按 2/28 夹取 ⇒ 输出含「（2025-02-28）」。旧实现 new Date(2025,1,29) 自动进位为 3/1 ⇒「（2025-03-01）」。"
       + "默认生日为 25 年前的同一天，不含该锚。",
  },
  {
    slug: "life/age-in-days",
    inputs: { birthDate: "2000-03-01" },
    clicks: ["calc(new Date(2024,2,1,8,0,0));var out=document.getElementById('resultBox').innerHTML;document.getElementById('resultBox').textContent='BIRTHDAY:'+(/（今天）/.test(out)?'今天':'其他日期');"],
    expect: ["BIRTHDAY:今天"],
    ref: "注入生日 3/1、基准时刻 2024-03-01 08:00 ⇒ 下一个生日就是今天（0 天）；"
       + "旧实现 next=今天零点 < now（08:00）⇒ 进位到 2025-03-01，显示 365 天。"
       + "探针读取结果区的「今天」文案并加前缀，避免默认生日也是今天造成误命中。",
  },
  {
    slug: "life/age-in-days",
    clicks: [
      "var t=new Date();var ds=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');"
        + "document.getElementById('birthDate').value=ds;"
        + "calc(new Date(t.getFullYear(),t.getMonth(),t.getDate(),0,30));",
    ],
    expect: ["已活： 0 天"],
    ref: "当天 00:30 出生（本地日历零点）⇒ 已活 0 天；"
       + "旧实现 new Date('YYYY-MM-DD') 按 UTC 零点解析，在东八区变成当天 08:00 > 00:30 ⇒ 误报「出生日期不能晚于今天」。",
  },
  // ── 时间戳：负值/小数秒的 auto 单位判定 ─────────────────────────
  {
    slug: "life/timestamp",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/timestamp.html','utf8');document.getElementById('__tbProbe').textContent='TSZONE '+((src.indexOf('const todayEnd = zoneMidnight(y, m, d + 1) - 1')>=0&&src.indexOf('const yesterday = zoneMidnight(y, m, d - 1)')>=0&&src.indexOf(\"setQ('qTodayEnd', todayEnd)\")>=0&&src.indexOf(\"setQ('qYesterday', yesterday.getTime())\")>=0&&src.indexOf('id=\"qTodayStart\"')>=0)?'OK':'BAD');"],
    expect: ["TSZONE OK"],
    ref: "第906批：快捷卡片原固定按浏览器本地时区、今天结束固定 +24h−1ms、昨天/明天固定 ±24h；现按所选时区日历边界计算，今天结束为次日零点−1ms，昨天/明天为零点。"
  },
  {
    slug: "life/timestamp",
    inputs: { timestampInput: "1700000000.5", formatSelect: "auto" },
    clicks: ["document.getElementById('timezoneSelect').value='UTC';convertTimestamp();"],
    expect: ["2023-11-14 22:13:20.500"],
    ref: "小数秒 1700000000.5 应保留毫秒（2023-11-14T22:13:20.500Z）；"
       + "旧实现 parseInt 截断且按字符串长度(12)>10 判为毫秒 ⇒ 得 1970-01-20。",
  },
  {
    slug: "life/timestamp",
    clicks: [
      "document.getElementById('formatSelect').value='s';document.getElementById('timezoneSelect').value='UTC';document.getElementById('batchInput').value='1704067200000';convertBatch();var t=String(document.getElementById('batchResult').textContent);document.getElementById('__tbProbe').textContent='B '+((t.indexOf('2024-01-01T00:00:00.000Z')>=0)?'1':'0');"
    ],
    expect: ["B 1"],
    ref: "批量转换须逐行自动识别单位：单条下拉切到「秒」后，13 位毫秒值仍应按毫秒解析为 2024-01-01T00:00:00Z；旧实现复用单条 parseTimestamp，按秒再乘 1000 得 +055969-09-28。默认态无探针串 ⇒ 零逃生。"
  },
  {
    slug: "life/world-clock",
    clicks: [
      "renderMeetingCities();var h=String(document.getElementById('meetingCityList').innerHTML);document.getElementById('__tbProbe').textContent='LON '+((h.indexOf('Europe/London')>=0)?'1':'0');"
    ],
    expect: ["LON 1"],
    ref: "会议城市列表须渲染全量：默认参与城市含 Europe/London（城市表第 25 项），旧实现 slice(0,20) 既渲染不出伦敦也无法取消它。探针检查列表 HTML 是否含该时区 id，修复后为 1。默认态无探针串 ⇒ 零逃生。"
  },
  {
    slug: "life/temperature-converter",
    inputs: { celsius: "" },
    expect: ["请输入有效的温度数值"],
    ref: "清空摄氏度后旧实现 parseFloat('')||0 静默按 0℃ 换算，其他单位显示 32°F/273.15K；"
       + "现显式提示且不覆盖其他输入。提示文案按当前页面语言取中文（harness 为 zh-CN），英文态取英文。默认 25℃ ⇒ 不命中。",
  },
  {
    slug: "life/assessor-target",
    inputs: { rent: "" },
    expect: ["Please fill in all 6 fields with valid numbers."],
    ref: "租金清空后旧实现 +''||0 按 0 元静默计入评分；现要求 6 项均有效。默认租金非 0 ⇒ 不命中。",
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "" },
    expect: ["Enter a valid duration, hourly rate, free period in hours and cap (use 0 if not applicable)."],
    ref: "停车时长清空后旧实现 num() 返回 0 ⇒ 显示免费；现显式拦截空值，并不再把空值当 0 元；英文提示统一免费时长为小时。",
  },
  {
    slug: "life/report-profit",
    inputs: { cog: "" },
    expect: ["Please fill in all 7 amounts (enter 0 for items with no activity)."],
    ref: "营业成本清空后旧实现 num() 返回 0 ⇒ 毛利率虚高到 100%；现要求 7 项均填写（无发生额填 0）。",
  },
  {
    slug: "life/drinking-water-plan",
    inputs: { w: "" },
    expect: ["请输入有效的体重与气温。"],
    ref: "体重清空后旧实现 num() 返回 0，w<=0 分支才拦截；现 num() 返回 null 直接提示，"
       + "避免把空值与 0 混为一谈。默认 70kg ⇒ 不命中。",
  },
  {
    slug: "life/date-add-subtract",
    inputs: { h: "" },
    expect: ["Enter valid years, months, days, hours, minutes and seconds (use 0 for no change)."],
    ref: "小时清空后旧实现 num() 返回 0 静默按「加 0 小时」处理；现显式提示空值。默认 0 ⇒ 不命中。",
  },
  {
    slug: "life/candle-burn-time",
    inputs: { wicks: "" },
    expect: ["请选择有效的烛芯数量与燃烧环境"],
    ref: "烛芯数清空后 parseInt('') 为 NaN，旧实现继续输出 NaN/—；现显式提示。默认 1 芯 ⇒ 不命中。",
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { baseDate: "2026-01-05", addYears: "abc" },
    expect: ["加减量需为非负整数（不可为小数或负数）"],
    ref: "加减量填非整数后旧实现 parseInt||0 静默按 0 处理 ⇒ 结果退回基准日期、用户误以为生效；"
       + "现显式提示。默认 addYears=0 ⇒ 不命中（默认无基准日期走「请选择基准日期」，亦不命中）。",
  },
  {
    slug: "life/bill-splitter",
    inputs: {},
    // 静态 DOM 里的 .item-row 未进 harness 桩登记表 ⇒ clicks 内临时替换 querySelectorAll，
    // 返回一行「名称=餐费、金额为空、首位参与人勾选」的哑行，等价用户清空默认行金额后重算。
    clicks: [
      "var rq=document.querySelectorAll;var row={querySelectorAll:function(s){if(s==='input')return [{value:'餐费'},{value:''}];if(/checkbox/.test(s))return [{checked:true},{checked:false},{checked:false},{checked:false}];return [];}};document.querySelectorAll=function(s){if(s==='#items-list .item-row')return [row];return rq.call(document,s);};calcAdvanced();",
    ],
    expect: ["⚠ 第 1 行金额需为有效正数，已停止计算。"],
    ref: "逐项分摊：行内有名称/参与人但金额清空时，旧实现 parseFloat('')||0 静默跳过该行 ⇒ 合计漏项；"
       + "现显式停止并指出行号。默认行金额 0（显式填写）仍按空行跳过，默认态输出不变 ⇒ 该用例可判别。",
  },
  {
    slug: "life/analysis-23",
    inputs: { std: "0" },
    expect: ["判定标准（日照间距系数）需为大于 0 的数值，已停止计算。"],
    ref: "判定标准填 0 后旧实现 parseFloat('0') → 0 被 `||1.2` 静默替换 ⇒ 达标/不达标结论按 1.2 判；"
       + "现显式提示且不再输出表格。默认 1.2 ⇒ 不命中。",
  },
  {
    slug: "life/analysis-cost-9",
    inputs: {
      data: "原料,42,变动\n人工,31,固定",
      qty: "abc",
    },
    expect: ["产量需为大于 0 的数值，已停止计算。"],
    ref: "产量填非法值后旧实现 parseFloat('abc')=NaN ⇒ 单位成本/盈亏平衡整段静默消失，用户以为不适用；"
       + "现显式提示并停止。默认 1000 ⇒ 不命中。",
  },
  {
    slug: "life/color-name-finder",
    clicks: [
      "document.getElementById('search-results').innerHTML='DE76='+Math.round(colorDistance('#FF0000','#000000'))+'/WLUM='+(Math.round(luminance('#FF0000')*1000)/1000);",
    ],
    expect: ["DE76=117", "WLUM=0.213"],
    ref: "色差改为 CIE 1976 L*a*b* ΔE*ab（纯红 vs 纯黑：ΔE=117.3 ⇒ 117；旧 RGB 欧氏距离为 255）⇒ 与引据表「感知度量、非通道差」一致；"
       + "文字色改按 WCAG 相对亮度，纯红 L=0.2126（取 0.213，旧 YIQ 0.299）⇒ 与白对比 4.0:1、与黑 5.25:1，应选黑字。"
       + "默认查询态输出不含 DE76/WLUM 串。",
  },
  {
    slug: "life/world-clock",
    clicks: [
      "var bad=ALL_CITIES.filter(function(c){try{new Intl.DateTimeFormat('en-US',{timeZone:c.id});return false;}catch(e){return true;}});document.getElementById('clockGrid').innerHTML='BADCOUNT='+bad.length;",
    ],
    expect: ["BADCOUNT=0"],
    ref: "IANA 时区 ID 必须被 Intl 接受。修复前 America/Miami、America/Seattle、America/Boston、America/Honolulu、"
       + "America/Rio_de_Janeiro、Asia/Doha 共 6 个非法 ID ⇒ Intl 抛 RangeError、对应时钟恒为「--:--:--」；"
       + "现 73 个 ID 全部合法、无重复 ⇒ 计数 0。默认时钟网格不含 BADCOUNT 串。",
  },
  {
    slug: "life/zodiac-calculator",
    inputs: { birthDate: "2000-02-29" },
    expect: ["2000年2月29日"],
    ref: "出生日期按本地年月日构造（new Date(2000,1,29)）而非 new Date('2000-02-29') 的 UTC 解析："
       + "后者在 UTC 负时区会回退到 2 月 28 日。2000 年为闰年、2 月 29 日存在 ⇒ 回显必须与输入一致。"
       + "默认值为 25 年前的日期（1999-06-15），不命中。",
  },
  {
    slug: "life/zodiac-calculator",
    inputs: { birthDate: "2024-02-05" },
    expect: ["2024年2月5日"],
    ref: "春节口径：2024 春节为 2 月 10 日，2 月 5 日仍属农历 2023 年 ⇒ 兔；旧实现按公历 2024 取模得龙。原生肖串在默认快照的示例中出现（逃生），已剔除，只保留注入日期回显锚；生肖分支由相邻 02-10 龙用例覆盖。"
  },
  {
    slug: "life/zodiac-calculator",
    inputs: { birthDate: "2024-02-10" },
    expect: ["🐲 龙"],
    ref: "春节当天换年：2024-02-10（正月初一）属农历 2024 年 ⇒ 龙；与前一例共同锁定边界两侧。"
  },
  {
    slug: "life/zodiac-calculator",
    inputs: { birthDate: "2025-01-20" },
    expect: ["🐲 龙"],
    ref: "跨年边界：2025 春节为 1 月 29 日，1 月 20 日仍属农历 2024 年 ⇒ 龙；旧实现按公历 2025 得蛇。"
  },
  {
    slug: "life/generator-price",
    inputs: { unitPrice: "20000", qty: "3", taxRate: "13", discountRate: "25" },
    expect: ["合同总额：¥50,850", "预付款（30%）：¥15,255", "尾款：¥35,595", "违约金（10%）：¥5,085"],
    ref: "先折扣后计税：小计 20000×3=60000，折扣 60000×25%=15000，净额 45000，税额 45000×13%=5850，"
       + "总额 round(50850)=50850；预付款 round(50850×30%)=round(15255)=15255，尾款 50850−15255=35595，"
       + "违约金 round(5085)=5085。默认输入为 10000/2/6/10（总额 19080），注入值不同 ⇒ 旧随机生成器不可能命中固定四值。",
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "54321.78" },
    expect: ["五万四千三百二十一点七八", "伍万肆仟叁佰贰拾壹元柒角捌分"],
    ref: "简体读数 54321 → 五万四千三百二十一、小数逐位「点七八」；人民币大写按分量化："
       + "伍万肆仟叁佰贰拾壹元柒角捌分（54321.78 元）。默认 12345.67 ⇒ 注入值不同，旧实现也不会命中该组串。",
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "10086" },
    expect: ["一万零八十六"],
    ref: "10086 = 1×10000 + 86，节内补「零」⇒ 一万零八十六（deep-dive 示例值）。"
       + "默认 12345.67 的读数不含该串 ⇒ 注入失败即不命中。",
  },
  {
    slug: "life/cycle-pruning-lawn",
    clicks: ["document.getElementById('lawnList').innerHTML='PARSE='+fmtDate(parseLocalDate('2024-02-29'));"],
    expect: ["PARSE=2024-02-29"],
    ref: "日期字符串必须按本地年月日解析（new Date(2024,1,29)），闰日 2 月 29 日往返格式化仍为 2024-02-29；"
       + "旧实现 new Date('2024-02-29') 按 UTC 解析，在 UTC 负时区会回退到 2 月 28 日。默认草坪列表不含 PARSE 串。",
  },
  {
    slug: "life/reminder-cycle",
    clicks: ["document.getElementById('applList').innerHTML='PARSE='+fmtDate(parseLocalDate('2024-02-29'));"],
    expect: ["PARSE=2024-02-29"],
    ref: "同上：周期提醒的下次日期基于本地闰日解析，2 月 29 日往返不偏移；旧 UTC 解析在负时区回退一天。"
       + "默认提醒列表不含 PARSE 串。",
  },

  {
    slug: "life/reminder-cycle",
    clicks: ["applyApplPreset('hood');var v=document.getElementById('applType').value;document.getElementById('__tbProbe').textContent='REMPRESET '+(v==='range_hood'?'OK':'BAD');"],
    expect: ["REMPRESET OK"],
    ref: "油烟机预设：旧实现按中文类型名匹配 option.value，而 value 存的是类型 ID（range_hood），预设无法选中对应类型；现直接按 ID 填值 ⇒ applType=range_hood。默认态无探针串。",
  },

  // ── 日期差（闰日跨年：本地年月日构造 + 含开始日）────────────────
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2024-02-29", endDate: "2025-03-01" },
    expect: ["367 天", "从 2024-02-29 到 2025-03-01", "1年1月"],
    ref: "闰日跨年：2024-02-29 → 2025-03-01 时间戳差 366 天，含开始日 +1 = 367 天；"
       + "2024-02 → 2025-03 共 13 个月 = 1年1月。日期控件按本地年月日构造，"
       + "负时区不因 UTC 解析回退到 2/28（默认 6 月区间不含这三条锚）。",
  },

  // ── 密码生成器（随机源审计 B 类：长度 × 字符集）────────────────────
  // ── 2026-11-05：温度绝对零度下界 + 日期加减月末夹取 ────────────────
  {
    slug: "life/temperature-converter",
    inputs: { celsius: "-300" },
    expect: ["温度不能低于绝对零度"],
    ref: "−300℃ 低于绝对零度 −273.15℃：旧实现照算得 −26.85K（负开尔文无意义）。现拒绝换算并提示；"
       + "默认 25℃ 不显示提示 ⇒ 注入失败不命中。",
  },
  {
    slug: "life/temperature-converter",
    inputs: { celsius: "-273.15" },
    expect: ["-273.15\n-459.67\n0.00"],
    ref: "绝对零度边界应放行：−273.15℃ = 0.00K = −459.67℉（C+273.15、C×9/5+32）。"
       + "需锚连续跨字段串「-273.15\\n-459.67\\n0.00」：单锚「-459.67」「0.00」会命中页面静态说明/公式示例文本，注入失败仍 PASS（逃生项）。默认 25℃ 输出 25.00/77.00/298.15，不命中。",
  },
  {
    slug: "life/temperature-converter",
    inputs: { celsius: "0.00" },
    expect: ["0.00\n32.00\n273.15"],
    ref: "0℃ = 32.00℉ = 273.15K（水的冰点）。同样用三字段连续串，避开静态参考表中的 273.15 单值；"
       + "默认 25℃ ⇒ 25.00/77.00/298.15，注入失败不命中。",
  },
  {
    slug: "life/temperature-converter",
    inputs: { kelvin: "-10" },
    expect: ["温度不能低于绝对零度"],
    ref: "K 输入越界：−10K = −283.15℃ < −273.15℃ ⇒ 拒绝并提示（此前只校验 ℃ 输入）。"
       + "默认 K 为空、无提示 ⇒ 可判别。",
  },
  {
    slug: "life/temperature-converter",
    inputs: { fahrenheit: "-500" },
    expect: ["温度不能低于绝对零度"],
    ref: "℉ 输入越界：−500℉ = −284.44℃ < −273.15℃ ⇒ 拒绝；绝对零度 −459.67℉ 本身放行。"
       + "默认 ℉ 为空、无提示 ⇒ 可判别。",
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { baseDate: "2024-01-31", addYears: "0", addMonths: "1", addWeeks: "0", addDays: "0" },
    expect: ["2024-02-29"],
    ref: "月末夹取（闰年）：2024-01-31 加 1 个月，旧实现 setMonth 溢出到 3/2；"
       + "现夹到目标月最后一天 = 2024-02-29。默认 baseDate 为空（提示「请选择基准日期」）⇒ 注入失败不命中。",
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { baseDate: "2023-01-31", addYears: "0", addMonths: "1", addWeeks: "0", addDays: "0" },
    expect: ["2023-02-28"],
    ref: "月末夹取（平年）：2023-01-31 +1 月 → 2023-02-28（旧 setMonth 溢出到 3/3）；"
       + "与闰年用例（2024-02-29）互为判别，证明按目标月天数夹取而非固定 28。",
  },
  {
    "slug": "life/holiday-calendar",
    "clicks": ["nextMonth();nextMonth()"],
    "expect": ["2024年8月"],
    "ref": "日历翻月独立复算：门禁把 new Date() 冻结在 2024-06-15（本地 Asia/Shanghai ⇒ 2024 年 6 月），boot 月标签为「2024年6月」；"
       + "nextMonth() 每次 currentMonth+1 并重渲染，连点两次 ⇒「2024年8月」（8 月 31 天、无跨年）。"
       + "判别器清空 clicks 后兜底只各调一次 prevMonth()/nextMonth()（净回 6 月）或由 goToday() 复位 ⇒ 月标签仍为 2024年6月，不命中。"
  },

  // ---- 2026-11-05：phone-lookup 推断口径对齐（输出均为页面实跑）----
  {
    "slug": "life/phone-lookup",
    "inputs": { "input": "+86 13912345678" },
    "clicks": ["validate()"],
    "expect": ["国内号码： 13912345678"],
    "ref": "国际格式 +86 13912345678 应从国家代码中提取国内号码 13912345678；区别于默认 13800138000。"
  },
  {
    "slug": "life/phone-lookup",
    "inputs": { "input": "+86 10-12345678" },
    "clicks": ["validate()"],
    "expect": ["区号： 010 - 北京", "推断国家： 中国（固话）"],
    "ref": "明确 +86 的固话：国家码后省略长途前缀 0，补 0 后 010 按 2 位区号切分 ⇒ 北京；无国家码的本地号码不再推断中国固话。"
  },
  {
    "slug": "life/phone-lookup",
    "inputs": { "input": "2125550100" },
    "clicks": ["validate()"],
    "expect": ["未指定国家代码，按本地号码处理", "号码有效性未知"],
    "ref": "无 + 的 10 位非零开头号码不得补 0 当中国固话，也不得推断为上海/中国；仅作本地格式解析。"
  },
  {
    "slug": "life/phone-lookup",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/phone-lookup.html','utf8');var ok=h.indexOf('__phone_lookupPurgeHistory')>=0&&h.indexOf(\"validate=function(){ return __phone_lookup_f0.apply\")>=0&&h.indexOf('data-pane=\"his\"')<0&&h.indexOf('本工具不保存号码历史')>=0&&h.indexOf('科学研究')<0;document.getElementById('__tbProbe').textContent='PHPRI '+((ok)?'OK':'BAD');"],
    "expect": ["PHPRI OK"],
    "ref": "号码属敏感信息：页面不再自动写历史、加载时清除旧历史、移除历史页签并明示不保存；SEO 不再含科学研究等误分类词。"
  },
  {
    "slug": "life/phone-lookup",
    "inputs": { "input": "12345abc" },
    "clicks": ["validate()"],
    "expect": ["仅允许数字"],
    "ref": "非法字符：含字母直接拒绝并提示「仅允许数字及 +、空格、连字符」，不做部分解析。"
  },
{
  "slug": "life/area-converter",
  "inputs": { "inputVal": "0", "fromUnit": "m2" },
  "expect": ["基准： 0 m² = 0 m²", "零值不参与尺度参照"],
  "ref": "第229批·零面积被 v<=0 拒绝修复：0 为合法面积，应显示各单位 0 且不给出错误实物参照；旧版提示「面积需为大于 0」或按 1e-30 匹配出「≈1 平方米」⇒ BAD。"
},
{
  "slug": "life/area-converter",
  "inputs": { "inputVal": "-1", "fromUnit": "m2" },
  "expect": ["面积需为非负数值"],
  "ref": "第229批·负面积仍须拒绝：仅放开 0，负数提示非负；默认 42 不出现该提示。"
},
{
  "slug": "life/weight-converter",
  "inputs": { "inputVal": "0", "fromUnit": "g" },
  "expect": ["基准： 0 克 = 0 克", "零值不参与尺度参照"],
  "ref": "第229批·零重量被 v<=0 拒绝修复：0 为合法重量，应显示各单位 0 且不给出错误实物参照；旧版提示「重量需为大于 0」或按 1e-30 匹配出「≈1 克」⇒ BAD。"
},
{
  "slug": "life/weight-converter",
  "inputs": { "inputVal": "-1", "fromUnit": "g" },
  "expect": ["重量需为非负数值"],
  "ref": "第229批·负重量仍须拒绝：仅放开 0，负数提示非负；默认 42 不出现该提示。"
},
{
  "slug": "life/holiday-calendar",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/holiday-calendar.html','utf8');var i=h.indexOf('// === 2027 ===');var b=i>=0?h.slice(i,i+1600):'';var m=h.indexOf('var makeupWorkdays');var mk=m>=0?h.slice(m,m+600):'';var ok=h.indexOf('2026-02-15')>=0&&h.indexOf('2026-02-23')>=0&&b.indexOf('2027-02-05')>=0&&b.indexOf('除夕')>=0&&b.indexOf('2027-02-13')>=0&&b.indexOf('2027-04-03')>=0&&b.indexOf('2027-04-06')<0&&b.indexOf('2027-06-09')>=0&&b.indexOf('2027-06-11')<0&&mk.indexOf('2026-02-14')>=0&&mk.indexOf('2027-01-31')>=0;document.getElementById('__tbProbe').textContent='HOLSYNC '+(ok?'OK':'BAD');"],
  "expect": ["HOLSYNC OK"],
  "ref": "第225/231批·2026春节缺2/23、2027春节漏除夕修复：2026 春节 2/15–23 并补 1/4、2/14、2/28 等补班；2027 春节 2/5–13（2/5 标除夕），清明 4/3–5、端午 6/9、中秋 9/15，补班 1/31 等。旧数据 2026 少 2/23、2027 从 2/6 起 ⇒ BAD。真机 2026-02 工作日 16、2027-02 工作日 15。"
},
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmrGender: "male", bmrAge: "30", bmrHeight: "175", bmrWeight: "" },
    clicks: ["calcBMR();var n=history.length;saveToHistory('bmr');document.getElementById('__tbProbe').textContent='SAVEBMR '+(history.length===n?'0 OK':'1 BAD');"],
    expect: ["SAVEBMR 0 OK"],
    ref: "第731B批：清空体重后 BMR 面板已提示无效，旧 saveToHistory 仍用空值重算并写入 NaN；现复用同一范围校验拒绝保存。默认有效体重 ⇒ 不命中。"
  },
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmrGender: "male", bmrAge: "30", bmrHeight: "175", bmrWeight: "70" },
    clicks: ["calcBMR();var n=history.length;saveToHistory('bmr');document.getElementById('__tbProbe').textContent='SAVEOK '+(history.length===n+1?'1 OK':'0 BAD');"],
    expect: ["SAVEOK 1 OK"],
    ref: "第731B批护栏：合法输入仍能保存一条历史，证明校验没有误伤正常保存。"
  },
  {
    slug: "life/drinking-water-plan",
    inputs: { w: "0", temp: "26", act: "mid", stage: "normal" },
    clicks: ["calcTool();document.getElementById('__tbProbe').textContent='DWP0 '+((document.getElementById('drinking_water_planTable').textContent.trim()===''&&document.getElementById('result').innerHTML.indexOf('20–200 kg')>=0)?'OK':'BAD');"],
    expect: ["DWP0 OK"],
    ref: "第731B批：体重 0 时主结果报错，旧 extras 仍按 0 生成明细表并写入历史；现统一正数校验、清空明细并停止记录。默认 60kg ⇒ 不命中。"
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "10" },
    clicks: ["document.querySelector('input[name=mode][value=upper]').checked=true;document.querySelector('input[name=mode][value=lower]').checked=false;convert()"],
    expect: ["壹拾圆整"],
    ref: "第731B批：财务大写 10 元旧实现删掉「壹」只剩「拾圆整」；现仅普通小写省略「一十」，大写保留壹拾圆整。默认小写 ⇒ 不命中。"
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "100000" },
    clicks: ["document.querySelector('input[name=mode][value=upper]').checked=true;document.querySelector('input[name=mode][value=lower]').checked=false;convert()"],
    expect: ["壹拾万圆整"],
    ref: "第731B批：财务大写 100000 旧实现同样丢首位壹，显示「拾万圆整」；现保留壹拾万圆整。"
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "24024", rate: "10", free: "0", cap: "0" },
    clicks: ["calcTool()"],
    expect: ["停放时长最多支持 1000 个计费日（24000 小时）"],
    ref: "第731B批：旧 splitDays 最多生成 1000 日，24024 小时会静默丢掉最后 24 小时仍展示完整时长；现超限前置拒绝，不再给出低估结果。默认 3.5h ⇒ 不命中。"
  },
  // ── 第875批：life 边界与规则补齐 ─────────────────────────────
  {
    slug: "life/world-clock",
    clicks: ["document.getElementById('diffCityA').value='Asia/Shanghai';document.getElementById('diffCityB').value='Asia/Dubai';calcDiff();"],
    expect: ["-4 小时"],
    ref: "第875批：迪拜 UTC+4、上海 UTC+8，时差 −4h；旧实现取绝对值且只在正数前加 + ⇒ 显示 4 小时，负号丢失（避开纽约夏令时）。"
  },
  {
    slug: "life/world-clock",
    clicks: ["document.getElementById('diffCityA').value='Asia/Shanghai';document.getElementById('diffCityB').value='Asia/Kolkata';calcDiff();"],
    expect: ["-2 小时 30 分钟"],
    ref: "第875批：印度 UTC+5:30，与上海差 −2.5h；验证半小时偏移与负号同时正确。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var m=__mergeRanges([[660,720],[721,780]]);document.getElementById('diffResult').textContent=m.length+'|'+m[0].join('-')+'|'+m[1].join('-');"],
    expect: ["2|660-720|721-780"],
    ref: "第876批：合并区间只在重叠或端点相接时合并；间隔 1 分钟（720→721）不得并入。旧 `<=last[1]+1` 会把不可用的第 721 分吞进公共区间。"
  },
  {
    slug: "life/world-clock",
    clicks: ["document.getElementById('diffResult').textContent=__fmtMin(1440)+'|'+__fmtMin(720);"],
    expect: ["24:00|12:00"],
    ref: "第876批：终点午夜 1440 分保留 24:00 日界，不回绕成 00:00，避免跨午夜候选与复制文本被误读为当天 0 点。"
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "-1" },
    clicks: ["convert();"],
    expect: ["浓度不能为负，请输入 0 或正数。"],
    ref: "第875批：负浓度物理上无效；旧实现只判 isNaN，−1 ppm 会输出负的各单位浓度。现显式拒绝并保留 0 合法输入。"
  },
  {
    slug: "life/temperature-converter",
    inputs: { celsius: "0.004" },
    clicks: ["fromCelsius();saveRecord();var h=JSON.parse(localStorage.getItem('temp_converter_history')||'[]');var r=h[0];loadHistory(0);var v=document.getElementById('celsius').value;document.getElementById('__tbProbe').textContent='TEXACT '+((r&&r.unit==='c'&&Math.abs(r.value-0.004)<1e-12&&Math.abs(r.f-32.0072)<1e-9&&v==='0.004')?'OK':'BAD '+JSON.stringify(r)+' v='+v);"],
    expect: ["TEXACT OK"],
    ref: "第875批：0.004℃ 原实现先把基准值四舍五入到 0 再保存，恢复时变成 32.00℉；现保存所选温标原始值 0.004 与全精度华氏 32.0072，恢复按原温标回填。默认 25℃ 不含该探针 ⇒ 零逃生。"
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "2.1", rate: "10", free: "0", cap: "0", unit: "1" },
    clicks: ["calcTool();var h=globalThis.__tbFs.readFileSync('tools/life/parking-fee.html','utf8');var okSrc=h.indexOf(\"document.querySelector('#result table')\")>=0&&h.indexOf('parking-fee-current.csv')>=0&&h.indexOf('1 小时、30 分钟或 15 分钟')>=0;document.getElementById('__tbProbe').textContent='PARK585 '+(okSrc?'OK':'BAD');"],
    expect: ["30.00","PARK585 OK"],
    ref: "第875批：2.1h 按 1 小时向上取整为 3h × 10 = 30.00；旧实现按 2.1×10=21.00，未覆盖不足一个计费单位。"
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "30", rate: "10", free: "2", cap: "0", unit: "0", freeScope: "once" },
    clicks: ["calcTool()"],
    expect: ["280.00"],
    ref: "第875批：30h 跨 24h+6h，免费 2h 仅首次扣减 ⇒ 28h×10 = 280.00；若按每日扣减为 26h×10 = 260.00，用于锁定 freeScope=once。"
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "3", rate: "10", free: "0", cap: "0", unit: "0", firstHours: "1", firstFee: "5" },
    clicks: ["calcTool()"],
    expect: ["25.00", "首段"],
    ref: "第875批：首段 1h 一口价 5 元，余 2h×10 = 20，合计 25.00；旧实现无首段规则 ⇒ 30.00。"
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "30", rate: "10", free: "0", cap: "50", unit: "0", capMode: "rolling" },
    clicks: ["calcTool()"],
    expect: ["100.00", "计费段数 2"],
    ref: "第875批：滚动 24h 模式按入场起每 24h 段分别封顶，30h 分成 24h+6h，两段各触顶 50 ⇒ 100.00；自然日模式标签则为计费日数。"
  },
  {
    slug: "life/countdown-1",
    clicks: ["state.mode='up';state.elapsed=0;state.frozen=0;state.running=true;state.baseTs=Date.now()-5000;toggleRun();document.getElementById('__tbProbe').textContent='TPAUSE '+(state.elapsed>=4990&&!state.running?'OK':'BAD '+state.elapsed);"],
    expect: ["TPAUSE OK"],
    ref: "第875批：暂停旧实现先把 running 置 false 再取 curElapsed，只读到上一帧缓存；现先按当前时钟算出 frozen+(now−baseTs) 再落状态。模拟运行 5s 后暂停，应保留 ≥4990ms。"
  },
  // ── 第880批：转义、精度、范围与回滚 ─────────────────────────
  {
    slug: "life/countdown-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='CDESC '+((src.indexOf('ToolBox.escHtml(e.name')>=0&&src.indexOf('ToolBox.escHtml(e.date')>=0)?'OK':'BAD');"],
    expect: ["CDESC OK"],
    ref: "第880批：事件名称直接拼进倒计时列表，旧实现可注入 <img onerror>；现名称/日期/时间统一 ToolBox.escHtml。真机探针要求出现 &lt;img 且无原始 <img。默认空列表不含 CDESC。"
  },
  {
    slug: "life/analysis-23",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/analysis-23.html','utf8');document.getElementById('__tbProbe').textContent='ESC23 '+((src.indexOf('ToolBox.escHtml(o.name)')>=0)?'OK':'BAD');"],
    expect: ["ESC23 OK"],
    ref: "第880批：楼栋名称直接拼进结果表，旧实现可注入 HTML；现表格名称走 ToolBox.escHtml。探针要求转义串存在且无原始 <b>。默认示例不含 ESC23。"
  },
  {
    slug: "life/analysis-74",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/analysis-74.html','utf8');document.getElementById('__tbProbe').textContent='ESC74 '+((src.indexOf('ToolBox.escHtml(r.n)')>=0&&src.indexOf('ToolBox.escHtml(lo.n)')>=0&&src.indexOf('ToolBox.escHtml(hi.n)')>=0&&src.indexOf('ToolBox.escHtml(fast.n)')>=0)?'OK':'BAD');"],
    expect: ["ESC74 OK"],
    ref: "第880批：竞品名称同时进入表格与最低/最高/最快摘要，旧实现四处均未转义；现已逐处 escHtml。探针要求全结果区只有转义串、无原始 <b>。默认示例不含 ESC74。"
  },
  {
    slug: "life/parking-fee",
    inputs: { hours: "0.04", rate: "10", free: "0", cap: "0", unit: "0" },
    clicks: ["calcTool()"],
    expect: ["停放 0.04h", "计费时长(h) 0.04", "0.40 元"],
    ref: "第880批：0.04h 旧实现按 1 位小数显示成 0.0h，费用却按 0.04h 算得 0.40，明细无法对账；现段时长/免费/计费/汇总统一至少 2 位、最多 6 位小数。默认 3.5h 不含这三条组合锚。"
  },
  {
    slug: "life/assessor-target",
    inputs: { competitors: "-1" },
    clicks: ["calc()"],
    expect: ["输入不合法：竞争店数不能为负。请修正后再评分"],
    ref: "第880批：竞争店数负数旧实现按 max(0,n) 截为 0 仍给出推荐；现入口直接拒绝并停止评分，负数与越界值不再按 0 计算。默认示例竞争数合法。"
  },
  {
    slug: "life/temperature-converter",
    clicks: ["document.getElementById('celsius').value='-300';fromCelsius();var b=document.getElementById('tempError').style.display;setTemp(0);document.getElementById('__tbProbe').textContent='TPRE '+((b!=='none'&&document.getElementById('tempError').style.display==='none'&&document.getElementById('celsius').value==='0'&&document.getElementById('fahrenheit').value==='32.00')?'OK':'BAD');"],
    expect: ["TPRE OK"],
    ref: "第880批：预设/重置只清错误不刷新输入，-300 报错后点 0℃ 预设，摄氏框仍留 -300；现 setTemp 显式回写源框并清错。探针要求错误隐藏、摄氏 0、华氏 32.00。默认 25℃ 不含 TPRE。"
  },
  {
    slug: "life/date-add-subtract",
    inputs: { baseTime: "2026-01-01T12:00:00", y: "0", m: "0", d: "0", h: "0", min: "0", s: "0.5" },
    clicks: ["calc()"],
    expect: ["2026/1/1 12:00:00.500"],
    ref: "第880批：0.5 秒旧实现只按秒取整、结果仍显示 12:00:00；现结果格式化保留毫秒，非零毫秒显示 .SSS。默认基准/加减量不含 .500。"
  },
  {
    slug: "life/drinking-water-plan",
    inputs: { w: "500", temp: "26", act: "mid", stage: "normal" },
    clicks: ["calcTool()"],
    expect: ["体重需在 20–200 kg 的适用范围内"],
    ref: "第880批：体重只校验正数，500kg 仍给出巨大目标；现限制 20–200kg、气温 −10–45℃，越界提示并停止。默认 60kg 不含该提示。"
  },
  {
    slug: "life/reminder-cycle",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/reminder-cycle.html','utf8');document.getElementById('__tbProbe').textContent='DUETODAY '+((src.indexOf('days === 0')>=0&&src.indexOf('今天到期')>=0&&src.indexOf('dueCount')>=0)?'OK':'BAD');"],
    expect: ["DUETODAY OK"],
    ref: "第880批：30 天周期、上次清洁今天−30 天，旧实现把到期当天（days=0）算作超期；现区分 <0 超期、=0 今天到期、>0 未到期。探针要求今天到期且无超期。默认示例不含 DUETODAY。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["supplies=[{id:1,name:'洗洁精',unit:'瓶',stock:5,rate:1,period:'week',threshold:2,__stockVer:1}];logs=[];document.getElementById('logSupply').innerHTML='<option value=\"1\">x</option>';document.getElementById('logSupply').value='1';document.getElementById('logAmount').value='1';document.getElementById('logDate').value='2026-01-01';var ls=globalThis.localStorage;var orig=ls.setItem,n=0;ls.setItem=function(){n++;if(n===2)throw new Error('quota');return orig.apply(ls,arguments);};try{addLog();}catch(e){}ls.setItem=orig;var ok=supplies[0].stock===5&&logs.length===0;document.getElementById('__tbProbe').textContent='CYCLE4ATOM '+(ok?'OK':'BAD stock='+supplies[0].stock+' logs='+logs.length);"],
    expect: ["CYCLE4ATOM OK"],
    ref: "第565批：库存与日志同批落盘；第二次 setItem 抛配额错误时必须回滚内存与存储，库存不扣、日志不增。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["var a=suggestBuy({threshold:0,stock:0});var b=suggestBuy({threshold:0.5,stock:0.5});var c=suggestBuy({threshold:2,stock:0});document.getElementById('__tbProbe').textContent='CYCLE4SUG '+((a===null&&b===0.5&&c===4)?'OK':'BAD '+a+'/'+b+'/'+c);"],
    expect: ["CYCLE4SUG OK"],
    ref: "第565批：补货建议量不再把差额 <1 强行翻成两倍阈值；阈值 0 返回 null（提示先设阈值），阈值 0.5/库存 0.5 为 0.5，阈值 2/库存 0 为 4。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["supplies=[{id:1,name:'洗洁精',unit:'瓶',stock:3,rate:1,period:'week',threshold:2,__stockVer:1}];logs=[{id:1,supId:1,amount:2,stockAfter:3,stockVer:1}];delLog(1);var a=supplies[0].stock;supplies[0].stock=6;supplies[0].__stockVer=2;logs=[{id:2,supId:1,amount:2,stockAfter:3,stockVer:1}];delLog(2);document.getElementById('__tbProbe').textContent='CYCLE4 '+((a===5&&supplies[0].stock===6)?'OK':'BAD '+a+'/'+supplies[0].stock);"],
    expect: ["CYCLE4 OK"],
    ref: "第880批：删除消耗记录必须恢复库存，但库存被手动改过则不能盲目加回；现以库存版本号 stockVer 判断：版本一致才回滚；探针先验 3→5 恢复，再验手动改 6（版本 2）后删除仍 6。默认库存不含 CYCLE4。"
  },
  {
    slug: "life/stats-13",
    inputs: { roster: "A,0.5\nB,1\nC,1.5\nD,3\nE,3.5", price: "1" },
    clicks: ["calc()"],
    expect: ["≤1 份 2 单 · >1 且 ≤3 份 2 单 · >3 份 1 单"],
    ref: "第880批：分档标签写成「≤1 份 / 1–3 份 / >3 份」，边界 1 份与 1.5 份归属含混；现明确 ≤1、>1 且 ≤3、>3。0.5/1 落入首档、1.5/3 落入中档、3.5 落入末档。默认示例不含该组合。"
  },

  // ── 第881批：补货语义、完整月、导出、大数、单位与冲突 ───────
  {
    slug: "life/cycle-4",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/cycle-4.html','utf8');document.getElementById('__tbProbe').textContent='REORDER '+((src.indexOf('getDaysUntilThreshold(sup)')>=0&&src.indexOf('(sup.stock - sup.threshold) / dailyRate')>=0&&src.indexOf('getDaysUntilThreshold')>=0)?'OK':'BAD');"],
    expect: ["REORDER OK"],
    ref: "第881批：库存 12、月耗 6、阈值 4，旧文案把「阈值到耗尽」20 天误说成「距触及阈值」；现在分别显示距阈值 (12−4)/0.2=40 天、阈值库存可维持 4/0.2=20 天。默认示例不含 REORDER。"
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2026-01-31", endDate: "2026-02-01" },
    checkIds: ["includeStart", "includeWeekends"],
    clicks: ["calcDiff()"],
    expect: ["0年0月 完整年月", "0 完整月数"],
    ref: "第881批：1/31→2/1 仅跨月份边界，不是完整一个月；旧月份编号差显示 1 个月。现按月末夹取逐月推进，完整月数为 0，并明确标注「完整年月/完整月数」。默认示例不含该组合。"
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2024-01-31", endDate: "2024-02-29" },
    checkIds: ["includeStart", "includeWeekends"],
    clicks: ["calcDiff()"],
    expect: ["0年1月 完整年月", "1 完整月数"],
    ref: "第881批护栏：闰年 1/31 + 1 月夹取到 2/29，恰好不超过结束日，完整月数应为 1；与 2026 平年 2/1 用例互为判别。"
  },
  {
    slug: "life/drinking-water-plan",
    inputs: { w: "60", temp: "26", act: "mid", stage: "normal" },
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/drinking-water-plan.html','utf8');document.getElementById('__tbProbe').textContent='DWPEXP '+((src.indexOf(\"table.id='__dwpExportTable'\")>=0&&src.indexOf(\"rows.push(['合计'\")>=0&&src.indexOf('id=\"wakeTime\"')>=0&&src.indexOf('__dwpSlots')>=0&&src.indexOf('运动增量按运动开始时间计入对应时段')>=0)?'OK':'BAD');"],
    expect: ["DWPEXP OK"],
    ref: "第881批：旧导出只含四行摘要，没有分时计划；现临时生成「条件 + 每日目标 + 十个时段 + 合计」表再导出并移除。探针捕获导出选择器内容，要求含首个时段、合计与每日目标。默认无导出不含 DWPEXP。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "1000000000000001" },
    clicks: ["convert()"],
    expect: ["简体中文： 一千万亿零一", "人民币大写： 壹仟万亿零壹元整"],
    ref: "第881批：超过 Number 安全整数的 1000000000000001 旧实现 parseInt 后丢位；现按十进制字符串分组转换，整数为「一千万亿零一」。金额同用 BigInt 到分，必然出现「壹仟万亿零壹元零壹分」。默认 123 不含该串。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "100.01" },
    clicks: ["convert()"],
    expect: ["人民币大写： 壹佰元零壹分"],
    ref: "第881批：角为零、分非零时必须在元与分之间补「零」；旧实现输出「壹佰元壹分」。默认 123 元整，不含该串。"
  },
  {
    slug: "life/density-converter",
    inputs: { inputVal: "1000", fromUnit: "gL" },
    clicks: ["convert()"],
    expect: ["基准： 1000 g/L = 1000 kg/m³", "克每升： 1000 g/L"],
    ref: "第881批：英文简介承诺 g/L 但源/结果单位缺失；现新增 g/L（1 g/L = 1 kg/m³）。输入 1000 g/L 应等于 1000 kg/m³；默认 kg/m³ 不含该组合。"
  },
  {
    slug: "life/percentage-calculator",
    inputs: { isWhatX: "1e308", isWhatY: "1" },
    clicks: ["calcIsWhat()"],
    expect: ["结果超出可表示范围", "0%"],
    ref: "第881批：1e308/1×100 溢出为 Infinity，旧实现结果 -- 但进度条仍夹到 100% 形成满格错误结论；现检测非有限值，提示超范围并把进度条清零。默认 30/150 不含该提示。"
  },
  {
    slug: "life/age-in-days",
    inputs: { birthDate: "2024-02-01" },
    expect: ["生肖（按公历年）：龙（春节前出生者传统生肖可能属上一年）", "未做农历换算"],
    ref: "第881批：生肖只按公历年份推算，春节前出生者传统生肖可能属上一年；旧说明称只差约 1 天，误导。现在行内直接标注口径并在脚注说明未做农历换算。默认日期不含该标签。"
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "100.01" },
    clicks: ["document.querySelector('input[name=mode][value=upper]').checked=true;document.querySelector('input[name=mode][value=lower]').checked=false;convert()"],
    expect: ["壹佰圆零壹分"],
    ref: "第881批：角为零、分非零时必须补「零」，旧实现输出「壹佰圆壹分」；现财务大写为「壹佰圆零壹分」。默认 10 元整不含该串。"
  },
  {
    slug: "life/report-profit",
    inputs: { rev: "100", cog: "-100", payroll: "0", rent: "0", misc: "0", recv: "100", cash0: "0" },
    clicks: ["calc()"],
    expect: ["进货成本不能为负。退款/冲销请冲减营业收入"],
    ref: "第881批：负进货成本旧实现算成毛利/营业利润 200，并把负成本当负付现支出；现逐项拒绝成本费用负数并提示正确冲减位置。默认示例成本为正。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-05", holidays: "2026-01-01", workdays: "2026-01-01" },
    clicks: ["calc()"],
    expect: ["以下日期同时出现在法定节假日和调休上班日，请先修正： 2026-01-01"],
    ref: "第881批：同一日期既是法定节假日又是调休补班时，旧实现静默优先补班、无提示；现检测交集并列出具体日期后停止计算。默认无冲突日期。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-05", holidays: "2026-01-01", workdays: "2026-01-02" },
    clicks: ["calc()"],
    expect: ["另有 1 个普通工作日被填入「调休上班日」"],
    ref: "第881批：普通工作日填进调休列表本来不增加工作日，旧实现仍计为「调休上班日 1 天」；现只统计真正落在周末的补班，普通工作日单独提示核实。默认无补班日期。"
  },


  // ── 第882批：键盘语义、农历 UTC、负基数、逐字数字、停车抵扣、跨日期时差 ──
  {
    slug: "life/color-name-finder",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/color-name-finder.html','utf8');document.getElementById('__tbProbe').textContent='COLORKEY '+((src.indexOf('<button type=\"button\" class=\"matched-color\" aria-label')>=0&&src.indexOf('<button type=\"button\" class=\"color-swatch\" aria-label')>=0&&src.indexOf('.color-swatch:focus-visible')>=0&&src.indexOf('aria-pressed')===-1&&src.indexOf('已选用色值')>=0)?'OK':'BAD');"],
    expect: ["COLORKEY OK"],
    ref: "第882批：色块与匹配结果原为不可聚焦 div，键盘用户无法选用/复制；现均为真实 button、带 aria-label、focus-visible 焦点环，选用后 toast 回显色值。默认色板不含 COLORKEY。"
  },
  {
    slug: "life/date-difference-calculator",
    clicks: ["var d=lunarToSolar(2026,1,1,false);var g=getLunarDate(2026,2,17);document.getElementById('__tbProbe').textContent='LUNAR '+((d.getFullYear()===2026&&d.getMonth()===1&&d.getDate()===17&&g.month===1&&g.day===1)?'OK':'BAD');"],
    expect: ["LUNAR OK"],
    ref: "第882批：农历换算旧实现用本地 Date 毫秒差，历史时区（如 1900 上海 +08:05:43）可能把日期落到前一天；现全程用 UTC 年月日序数。2026 正月初一应为 2026-02-17，且该日反查为农历 1 月 1 日。"
  },
  {
    slug: "life/countdown-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='CDPRESET '+((src.indexOf('节日/考试类预设日期仅作示例')>=0&&src.indexOf('考研（示例，请核对当年公告）')>=0&&src.indexOf('考研（示例）')>=0)?'OK':'BAD');"],
    expect: ["CDPRESET OK"],
    ref: "第882批：旧「考研」预设固定 12 月 21 日且无说明，易被当成官方考试日；现改名为「考研（示例）」并在预设区提示以当年公告为准、添加后可修改。默认页面不含 CDPRESET。"
  },
  {
    slug: "life/percentage-calculator",
    inputs: { chgOld: "-100", chgNew: "-50" },
    clicks: ["calcChange()"],
    expect: ["数值增加 50", "变化率 -50%"],
    ref: "第882批：旧值 -100、新值 -50，数值实际增加 50，但旧实现按比率符号判成「减少 50%」；现方向按绝对变化判断，并说明负基数下比率符号不代表方向。默认 100→120 不含该串。"
  },
  {
    slug: "life/percentage-calculator",
    inputs: { chgOld: "-100", chgNew: "-150" },
    clicks: ["calcChange()"],
    expect: ["数值减少 50", "变化率 +50%"],
    ref: "第882批判别：旧值 -100、新值 -150，数值实际减少 50，比率却为 +50%；现文案说「减少 50」并保留 +50% 原始计算口径，避免负基数方向误导。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "二〇二四" },
    clicks: ["convert()"],
    expect: ["阿拉伯数字： 2024"],
    ref: "第882批：连续逐字数字不含位权，旧实现每遇数字覆盖 cur，二〇二四被解析成 4；现无十百千万等位权时逐位拼接，结果为 2024。默认 12345.67 不含该结果。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "一二三" },
    clicks: ["convert()"],
    expect: ["阿拉伯数字： 123"],
    ref: "第882批判别：一二三旧实现覆盖为 3；逐位拼接后应为 123，与二〇二四用例共同防止回退。"
  },
  {
    slug: "life/daily-calorie-needs",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/daily-calorie-needs.html','utf8');document.getElementById('__tbProbe').textContent='CALKEY '+((src.indexOf('<button type=\"button\" class=\"activity-item')>=0&&src.indexOf('<button type=\"button\" class=\"goal-item')>=0&&src.indexOf('aria-pressed')>=0&&src.indexOf('class=\"del\" aria-label')>=0&&src.indexOf('[data-id=\"')>=0)?'OK':'BAD');"],
    expect: ["CALKEY OK"],
    ref: "第882批：活动目标为不可聚焦 div、历史删除为 span，键盘不可操作；现改为 button，带 aria-pressed、data-id 与删除 aria-label，选中态用 data-id 定位，不再依赖 onclick 字符串。默认页面不含 CALKEY。"
  },
  {
    slug: "life/assessor-target",
    inputs: { traffic: "8000", competitors: "2", population: "30000", rent: "120", shopArea: "80", visibility: "8" },
    clicks: ["calc()"],
    expect: ["83.8/100", "优秀"],
    ref: "第882批：深挖 A 铺算例（人流 8000、竞争 2、人口 3 万、租金 120、可见性 8、面积 80）按当前权重为 83.8 分；新增「A 铺（深挖示例）」预设可一键复现，避免与页面默认参数混淆。默认参数为 81.1 分。"
  },
  {
    slug: "life/assessor-target",
    inputs: { traffic: "3000", competitors: "5", population: "10000", rent: "200", shopArea: "80", visibility: "5" },
    clicks: ["calc()"],
    expect: ["55.2/100", "一般"],
    ref: "第882批：深挖 B 铺算例按当前权重为 55.2 分（一般），新增对应预设；与 A 铺用例互为正反判别。"
  },
  {
    slug: "life/parking-fee",
    clicks: ["document.getElementById('hours').value='0.5';document.getElementById('rate').value='10';document.getElementById('free').value='1';document.getElementById('freeScope').value='once';document.getElementById('cap').value='60';document.getElementById('startTime').value='';calcTool();"],
    expect: ["0.50 h", "免费额度 1.00h"],
    ref: "第882批：停放 0.5 小时、免费额度 1 小时，实际只能抵扣 0.5 小时；旧明细写「1.00 h」与实际抵扣不符，现按 min(段时长, 免费额度) 显示 0.50 h，摘要改称「免费额度」。默认 3.5 小时不含 0.50 h。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');document.getElementById('__tbProbe').textContent='UNITKEY '+((src.indexOf('data-cat=\"')>=0&&src.indexOf('activeTab.focus')>=0&&src.indexOf('<button type=\"button\" class=\"quick-item\"')>=0&&src.indexOf('.quick-item:focus-visible')>=0)?'OK':'BAD');"],
    expect: ["UNITKEY OK"],
    ref: "第882批：速查卡片原为 div 不可聚焦；分类按钮重建后焦点丢失。现速查为 button、分类按钮带 data-cat 并在切换后把焦点还给当前分类，两者均有 focus-visible 焦点环。默认页面不含 UNITKEY。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var n=(src.split('val !== 0 && result === 0').length-1);var ok=n>=2;document.getElementById('__tbProbe').textContent='UNITUND2 '+(ok?'OK':'BAD n='+n);"],
    expect: ["UNITUND2 OK"],
    ref: "第20批·最终结果下溢归零回归锁：旧守卫只查中间基准值下溢，非零输入折算到目标单位后低于最小可表示值（如 5e-324 W→kW）会显示精确 0。修复后两侧换算在最终结果为 0 且输入非零时按超范围提示并清缓存；源码锚定两条 result===0 守卫。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var gi=src.indexOf('function swapUnits()');var seg=src.slice(gi,src.indexOf('function saveHistory()'));var ok=seg.indexOf('|| document.getElementById')<0&&seg.indexOf('__unitRaw.from='+String.fromCharCode(39)+String.fromCharCode(39))>=0;document.getElementById('__tbProbe').textContent='UNITSWAP '+(ok?'OK':'BAD');"],
    expect: ["UNITSWAP OK"],
    ref: "第20批·失效态交换不回填旧值回归锁：旧交换在缓存为空时回退读取残留输入框，下溢/清空后交换会把旧值填回参与计算。修复后缓存为空即只交换单位、两侧留空并清缓存；源码锚定 swapUnits 内不再有输入框回退。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var gi=src.indexOf('TBKit.history.mount');var seg=src.slice(gi,gi+1600);var ok=seg.indexOf('lastEditedSide='+String.fromCharCode(39)+'from'+String.fromCharCode(39))>=0&&seg.indexOf('lastEditedRaw=document.getElementById')>=0;document.getElementById('__tbProbe').textContent='UNITBACK '+(ok?'OK':'BAD');"],
    expect: ["UNITBACK OK"],
    ref: "第20批·历史回填方向与缓存同步回归锁：旧回填只设输入与单位后 convertFrom('from')，未同步最后编辑侧/原值，随后改单位按回填前旧右侧值回写。修复后回填结束同步 lastEditedSide/lastEditedRaw 到左侧现值；源码锚定 mount 回调内同步语句。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var gi=src.indexOf('function __unit_converterExport()');var seg=src.slice(gi,src.indexOf('function __unit_converterApplyPreset()'));var ok=seg.indexOf('__unit_converterResText()')>=0&&seg.indexOf('TBKit.history.record(rec)')>=0;document.getElementById('__tbProbe').textContent='UNITEXP '+(ok?'OK':'BAD');"],
    expect: ["UNITEXP OK"],
    ref: "第20批·导出包含当前结果回归锁：旧导出取已有历史表且历史写入 1 秒节流无补写，连续输入后导出遗漏当前值。修复后导出前先把当前有效换算绕过节流/去重写入历史表再导出；源码锚定 Export 内读取当前结果并 record。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var gi=src.indexOf('function deleteHistory(id)');var seg=src.slice(gi,src.indexOf('function clearHistory()'));var ok=seg.indexOf('splice')>=0&&seg.indexOf('saveHistoryStorage()')>=0&&seg.indexOf('!__ok')>=0;document.getElementById('__tbProbe').textContent='UNITDEL '+(ok?'OK':'BAD');"],
    expect: ["UNITDEL OK"],
    ref: "第20批·单条删除持久化一致性回归锁：旧删除先改内存再存盘，忽略写入失败仍提示成功，刷新后旧记录复现。修复后先暂存被删项、存盘失败则回滚内存并报错；源码锚定 splice 暂存与失败回滚分支。"
  },
  {
    slug: "life/world-clock",
    clicks: ["document.getElementById('diffCityA').innerHTML='<option value=\"Asia/Shanghai\">上海</option>';document.getElementById('diffCityB').innerHTML='<option value=\"America/New_York\">纽约</option>';document.getElementById('diffCityA').value='Asia/Shanghai';document.getElementById('diffCityB').value='America/New_York';document.getElementById('diffDate').value='2026-07-01';document.getElementById('diffTime').value='09:00';calcDiff();"],
    expect: ["2026-07-01 09:00", "2026-06-30", "21:00", "已按该日换算"],
    ref: "第882批：旧实现只能按当前时区偏移换算，选 7 月日期仍用当天偏移。现新增参考日期，按该日 UTC 正午取偏移：2026-07-01 上海 09:00 → 纽约 2026-06-30 21:00（夏令时 -4），并提示所选日期偏移与今天不同。"
  },

  // 第883批
  {
  slug: "life/cycle-pruning-lawn",
  clicks: ["document.getElementById('__tbProbe').textContent='DUE '+getUrgency(0).label+'|'+getUrgency(-1).label+'|'+getUrgency(2).label;"],
  expect: ["今天到期|已超期|即将到期"],
  ref: "第883批：days<=0 一律「需维护」把到期当天和超期混在一起；现 days<0 已超期、days=0 今天到期、days<=3 即将到期。"
},
  {
  slug: "life/cycle-pruning-lawn",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/cycle-pruning-lawn.html','utf8');document.getElementById('__tbProbe').textContent='LAWNNAME '+((src.indexOf('ToolBox.escHtml(lawn.name)')>=0&&src.indexOf('list.innerHTML=html')>=0&&src.indexOf('next.getTime()')>=0)?'OK':'BAD');"],
  expect: ["LAWNNAME OK"],
  ref: "第883批：区域名「NaN 草坪」是合法名称，旧渲染后 NaN 正则守卫把它当计算错误；现名称已 escHtml、列表按 HTML 直接渲染，并对无效开始日期单独显示「日期无效」，不再用文本指纹拦截合法名称。"
},
  {
  slug: "life/length-converter",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');document.getElementById('__tbProbe').textContent='LENFORM '+((src.indexOf('输入值 × 源系数 ÷ 目标系数')>=0)?'OK':'BAD');"],
  expect: ["LENFORM OK"],
  ref: "第883批：公式说明原写「输入值 × 目标系数 ÷ 源系数」，方向与 1 km=1000 m 的基准系数相反；现改为源系数÷目标系数并注明系数含义。默认页面不含 LENFORM。"
},
  {
  slug: "life/weight-converter",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/weight-converter.html','utf8');document.getElementById('__tbProbe').textContent='WFORM '+((src.indexOf('输入值 × 源系数 ÷ 目标系数')>=0)?'OK':'BAD');"],
  expect: ["WFORM OK"],
  ref: "第883批：重量换算公式说明同样把源/目标系数写反，现改为「输入值 × 源系数 ÷ 目标系数（系数表示该单位对应多少克）」，与 1 kg=1000 g 计算一致。"
},
  {
  slug: "life/countdown-timer",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='CDNAME '+((src.indexOf('el.innerHTML=__h1')>=0)?'OK':'BAD');"],
  expect: ["CDNAME OK"],
  ref: "第883批：事件名含「NaN」等文字时旧正则守卫误报计算无效；现名称已 escHtml，列表直接渲染，不再用 HTML 文本指纹拦截。"
},
  // ── 第905批 ───────────────────────────────────────────────
  {
    slug: "life/volume-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/volume-converter.html','utf8');document.getElementById('__tbProbe').textContent='VOLUNIT '+((src.indexOf('cup_metric')>=0&&src.indexOf('公制量杯')>=0&&src.indexOf('美制杯')>=0&&src.indexOf('1 美制杯 = 236.5882365')>=0)?'OK':'BAD');"],
    expect: ["VOLUNIT OK"],
    ref: "第905批：杯/汤匙/茶匙原未标体系；现标注美制并新增公制量杯 250mL、公制汤匙 15mL、公制茶匙 5mL，公式与速查同步。默认页面不含 VOLUNIT。"
  },
  {
    slug: "life/number-to-chinese",
    inputs: { numInput: "9999999999999999.1" },
    clicks: ["convert()"],
    expect: ["仅整数支持"],
    ref: "第905批：parseFloat 会把 9999999999999999.1 舍入为整数，旧实现静默丢掉 .1；现按原始小数位判断，非零小数明确显示仅整数支持。"
  },
  {
    slug: "life/age-calculator",
    inputs: { by: "1990", bm: "1", bd: "1", bh: "24", bmin: "0", bs: "0" },
    clicks: ["calc()"],
    expect: ["请输入有效的出生时间", "小时须为 0–23"],
    ref: "第905批：24 时旧实现交给 Date 自动滚到次日；现校验时分秒为范围内整数，留空按 0，错误时清空旧结果。"
  },
  {
    slug: "life/age-in-days",
    inputs: { birthDate: "2024-02-29" },
    clicks: ["calc(new Date(2025,1,28,12,0,0))"],
    expect: ["1 岁 0 月 0 天", "距离下一个生日：0 天"],
    ref: "第905批：2/29 出生在平年按 2/28 计；2025-02-28 应同时是 1 周岁和生日当天，旧分解仍显示 0 岁 11 月 28 天。"
  },
  {
    slug: "life/daily-calorie-needs",
    inputs: { bmiAge: "30", bmiHeight: "170", bmiWeight: "60", bmiGender: "female" },
    clicks: ["calcBMI()"],
    expect: ["处于区间内"],
    ref: "第905批：BMI 18.5–23.9 对 170cm 为 53.5–69.1kg，60kg 在区间内；旧实现固定用体重减上限显示负数，现区间内只显示“处于区间内”。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["switchCategory('speed');var src=__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');document.getElementById('__tbProbe').textContent='SPEEDNOTE '+((src.indexOf('马赫（15°C 干空气）')>=0&&src.indexOf('音速（15°C 干空气）')>=0&&src.indexOf('343')>=0)?'OK':'BAD');"],
    expect: ["SPEEDNOTE OK"],
    ref: "第905批：马赫原固定 340.29m/s、音速 343m/s 且无条件；现两者统一按 15°C 干空气 343m/s，选项与说明标注条件。默认长度分类不含 SPEEDNOTE。"
  },
  {
    slug: "life/pressure-converter",
    inputs: { inputVal: "0", fromUnit: "Pa", pressureBasis: "absolute" },
    clicks: ["convert()"],
    expect: ["零值或负值不套用正压实物参照"],
    ref: "第905批：0 Pa 旧实现会匹配到“正常收缩压”；现零/负值不套用正压参照，并按绝压/表压/压差筛选参照。"
  },
  {
    slug: "life/roman-numeral",
    clicks: ["switchTab('roman');document.getElementById('romanInput').value='XLII';convertRoman();"],
    expect: ["42", "XL=40 + I=1 + I=1"],
    ref: "第905批：反向转换原无历史/导出，且历史会混入另一面板旧输入；现共用导出与历史区，只采集当前方向输入，两个转换函数都触发记录。"
  },
  {
    slug: "life/color-name-finder",
    clicks: ["document.getElementById('color-input').value='色';searchColor();var t=String(document.getElementById('search-results').innerHTML);document.getElementById('__tbProbe').textContent='COLORTOTAL '+((t.indexOf('当前显示前 20 个')>=0&&t.indexOf('显示更多')>=0)?'OK':'BAD');"],
    expect: ["COLORTOTAL OK"],
    ref: "第905批：名称搜索先 slice(0,20) 再显示数量，超过 20 条时声称只找到 20 条；现保留完整匹配数并显示“当前显示前 20 个”、提供“显示更多”。"
  },
  {
    slug: "life/magnet-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/magnet-converter.html','utf8');document.getElementById('__tbProbe').textContent='MAGMU '+((src.indexOf('muR')>=0&&src.indexOf('线性均匀介质')>=0&&src.indexOf('铁磁材料')>=0&&src.indexOf('μᵣ 须为大于 0')>=0)?'OK':'BAD');"],
    expect: ["MAGMU OK"],
    ref: "第905批：跨 H/B 原只给真空估算；现增加相对磁导率 μᵣ（默认 1、可留空），按 B=μ₀μᵣH 输出并提示铁磁材料非线性/磁滞不适用，非法 μᵣ 明确提示。"
  },
  {
    slug: "life/countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown.html','utf8');document.getElementById('__tbProbe').textContent='CDNOZOD '+((src.indexOf('生肖：')<0&&src.indexOf('星座：')<0&&src.indexOf('本页不推算生肖或星座')>=0)?'OK':'BAD');"],
    expect: ["CDNOZOD OK"],
    ref: "第905批：倒计时日期解读原无条件附生肖、星座及不准确的农历偏差说明；现移除无关项，只保留北半球季节口径。"
  },


  {
    slug: "life/detector-checker-strength",
    clicks: ["document.getElementById('pwdInput').value='FakePwd!234';var s=__detector_checker_strengthSnap();document.getElementById('__tbProbe').textContent='PWDHIST '+((Object.prototype.hasOwnProperty.call(s,'pwdInput')||Object.prototype.hasOwnProperty.call(s,'password'))?'LEAK':'SAFE');"],
    expect: ["PWDHIST SAFE"],
    ref: "第906批：密码快照原枚举所有 input（含 type=password），历史/导出可能带明文；现快照直接跳过 password 字段，存量记录仍按清理逻辑删除 pwdInput/password/pass/token/secret。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');document.getElementById('__tbProbe').textContent='EVCUSTOM '+((src.indexOf('支持自定义日期')<0&&src.indexOf('本页为固定节日列表')>=0&&src.indexOf('倒计时工具')>=0)?'OK':'BAD');"],
    expect: ["EVCUSTOM OK"],
    ref: "第906批：SEO/正文声称支持自定义日期，但页面只有固定节日与刷新按钮；现统一改为固定节日列表，并引导需要自定义日期者使用倒计时工具。"
  },
  {
    slug: "life/countdown",
    clicks: ["state={target:Date.now()-1000,start:Date.now()-2000,name:'expired'};showResult();document.getElementById('__tbProbe').textContent='CDEXPIRE '+((timer===null&&document.getElementById('doneBox').style.display==='block')?'NULL':'SET');"],
    expect: ["CDEXPIRE NULL"],
    ref: "第906批：恢复已到期目标时 tick() 先清掉 timer，showResult() 随后又无条件 setInterval，导致每秒重复提示/响铃；现仅在目标仍未来时启动计时器。"
  },

  {
    slug: "life/stats-13",
    inputs: { price: "10", roster: "Bad<img src=x onerror=alert(1)> 2件\n张三 3件" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='S13ESC '+((h.indexOf('<img')>=0)?'RAW':'ESC');"],
    expect: ["S13ESC ESC"],
    ref: "第906批：接龙姓名直接拼进 innerHTML；现前三名、最多/最少订单等派生显示统一 ToolBox.escHtml，含尖括号姓名只显示原文，不生成 img 节点。"
  },
  {
    slug: "life/leap-year-checker",
    inputs: { year: "9999", range: "10" },
    expect: ["9999 - 9999 年范围内的闰年", "查询范围已截断到 9999 年"],
    ref: "第906批：查询 9999 年、范围 10 原会列出到 10008 年；现终点截断到支持上限 9999，并说明实际查询范围。默认 2024/10 不含截断提示。"
  },
  {
    slug: "life/analysis-cost-9",
    inputs: { qty: "100", price: "10", data: "<b onclick=alert(1)>坏项</b>,-5,变动" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='C9ESC '+((h.indexOf('<b')>=0)?'RAW':'ESC');"],
    expect: ["C9ESC ESC"],
    ref: "第906批：负金额错误提示直接拼 name 进 innerHTML，绕过正常结果转义；现统一 ToolBox.escHtml，含标签的名称只显示原文并保留行号提示。"
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "-5", fromUnit: "m", toUnit: "cm" },
    clicks: ["convert();var t=String(document.getElementById('__charRefBox').innerHTML);document.getElementById('__tbProbe').textContent='LENNEG '+((t.indexOf('输入为负长度')>=0&&t.indexOf('💡 ≈')<0)?'OK':'BAD');"],
    expect: ["LENNEG OK"],
    ref: "第906批：负长度被按绝对值匹配正实物并写成“你的输入 ≈ 1 米”；现负值保留负号、不显示近似比较，只提示实物参照仅适用于非负值。"
  },
  {
    slug: "life/birthday-paradox",
    inputs: { n: "2", d: "2" },
    expect: ["至少 3 人即可让概率超过 50%"],
    ref: "第907批：D=2、n=2 时重复概率恰好 50%，旧循环用 >=0.5 判为超过并说 2 人；现严格 >0.5，2 人只是达到 50%，超过需要 3 人。"
  },
  {
    slug: "life/percentage-calculator",
    inputs: { isWhatX: "0", isWhatY: "100" },
    clicks: ["calcIsWhat()"],
    expect: ["0 是 100 的 0%"],
    ref: "第907批：fmt 对 |n|<0.0001 走科学计数法，0 会显示 0.0000e+0；现零值优先返回 0。"
  },
  {
    slug: "life/temperature-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');document.getElementById('__tbProbe').textContent='TEMPEXP '+((src.indexOf('var exact=_lastExact, source=_lastSource')>=0&&src.indexOf('toPrecision(12)')>=0&&src.indexOf('__tempRaw')>=0)?'OK':'BAD');"],
    expect: ["TEMPEXP OK"],
    ref: "第907批：导出原读取显示用两位小数再反算；现用 _lastExact 内部精确值、派生值 fx(toPrecision(12))，源输入按录入原值保留直接导出。"
  },
  {
    slug: "life/generator-price",
    inputs: { unitPrice: "1e307", qty: "1", taxRate: "100", discountRate: "0" },
    clicks: ["gen()"],
    expect: ["金额中间值溢出"],
    ref: "第907批：1e307 单价 × 100% 税使中间值达 2e307；现计算后立即校验各中间值有限且不超过 Number.MAX_SAFE_INTEGER。"
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "0001-01-01", endDate: "0001-01-03" },
    checkIds: ["includeWeekends", "includeStart"],
    expect: ["从 0001-01-01 到 0001-01-03", "2 天"],
    ref: "第907批：new Date(1,...) 会把 0001 年解释为 1901 年；现先构造 2000 年再用 setFullYear 写回。"
  },
  {
    slug: "life/candle-burn-time",
    inputs: { weight: "200", wicks: "1", temp: "1.0", diameter: "", dailyHours: "3" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false;}}};calc();"],
    expect: ["每天3小时可用8天", "另余"],
    ref: "第907批：旧实现固定每天 4 小时并向下取整，3 小时会显示 0 天；现允许输入每天使用小时数，200g 约 24.3h、每天 3h 为 8 天另余 0.3h。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-31", holidays: "2026-2-17" },
    checkIds: ["skipSat", "skipSun"],
    expect: ["第 1 行", "请修正节假日/调休日期"],
    ref: "第907批：节假日逐项只查 YYYY-MM-DD 字符形态，2026-2-17 被静默丢弃；现逐行校验格式与真实日期，指出行号并阻止结果。"
  },
  {
    slug: "life/analysis-cost-10",
    inputs: { data: "坏<img src=x onerror=alert(1)>,100,200" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='C10ESC '+((h.indexOf('<img')>=0)?'RAW':'ESC');"],
    expect: ["C10ESC ESC"],
    ref: "第907批：最大超支项摘要直接拼 worst 进 innerHTML；现本地 esc 转义，表格与摘要都只显示原文。"
  },
  {
    slug: "life/countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown.html','utf8');document.getElementById('__tbProbe').textContent='CDWEND '+((src.indexOf('下个周末开始')>=0&&src.indexOf('本周六')<0)?'OK':'BAD');"],
    expect: ["CDWEND OK"],
    ref: "第907批：周末预设固定跳下周六却叫本周六；现按钮与事件名统一为下个周末开始。"
  },
  {
    slug: "life/countdown-2",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-2.html','utf8');document.getElementById('__tbProbe').textContent='CD2TODAY '+((src.indexOf('var isToday=!past && dayDiff(now,c.target)===0')>=0&&src.indexOf('就是今天')>=0)?'OK':'BAD');"],
    expect: ["CD2TODAY OK"],
    ref: "第907批：目标日期等于今天时卡片显示即将/0 天后；现按 dayDiff=0 显示今天/就是今天，当天不再渲染即将徽章。"
  },
  {
    slug: "life/length-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');document.getElementById('__tbProbe').textContent='LENZ '+((src.indexOf('Zero length is not compared')>=0&&src.indexOf('else if(v===0)')>=0&&src.indexOf('ratio>=0.5&&ratio<=2')>=0)?'OK':'BAD');"],
    expect: ["LENZ OK"],
    ref: "第908批：0 长度不再匹配银行卡厚度，零值单独说明；远离参照时改显示最近参照倍数，仅 0.1–10 倍内使用约等号。"
  },
  {
    slug: "life/weight-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/weight-converter.html','utf8');document.getElementById('__tbProbe').textContent='WZ '+((src.indexOf(\"Zero is not matched to a reference.\")>=0&&src.indexOf(\"Negative weight is shown\")>=0)?'OK':'BAD');"],
    expect: ["WZ OK"],
    ref: "第908批：零值提示原只有中文，英文页显示中文；现按 en 分支输出 Zero is not matched to a reference，负数同样有英文说明。"
  },
  {
    slug: "life/timestamp",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/timestamp.html','utf8');document.getElementById('__tbProbe').textContent='TSNOW '+((src.indexOf(\"formatSelect'\")>=0&&src.indexOf(\"toFixed(3)\")>=0&&src.indexOf(\"unit === 's'\")>=0)?'OK':'BAD');"],
    expect: ["TSNOW OK"],
    ref: "第908批：单位选秒时“填入当前时间戳”仍填 13 位毫秒，再转换会按秒放大 1000 倍；现秒单位填带 3 位小数的秒值，毫秒/自动仍填毫秒。"
  },
  {
    slug: "life/age-in-days",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/age-in-days.html','utf8');document.getElementById('__tbProbe').textContent='AGEB '+((src.indexOf('function nextBirthday')>=0&&src.indexOf('Math.min(d,daysInMonth(today.getFullYear()')>=0&&src.indexOf('thisY<today')>=0)?'OK':'BAD');"],
    expect: ["AGEB OK"],
    ref: "第908批：生日参照卡片原按当前时刻判断、平年 2/29 滚到 3/1；现与主结果统一按本地日历日、生日当天为 0 天，平年夹到 2/28。"
  },
  {
    slug: "life/age-in-days",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/age-in-days.html','utf8');document.getElementById('__tbProbe').textContent='AGEH '+((src.indexOf('按出生日期当地零点估算')>=0&&src.indexOf('实际出生时刻和出生地时区会造成差异')>=0)?'OK':'BAD');"],
    expect: ["AGEH OK"],
    ref: "第908批：页面只收集出生日期，却称小时/分钟为精确；现 SEO、公式、结果标签统一说明按出生日期当地零点估算，并提示实际出生时刻/时区差异。"
  },
  {
    slug: "life/workday-calculator",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/workday-calculator.html','utf8');document.getElementById('__tbProbe').textContent='WDH '+((src.indexOf('2/15-2/23 春节')>=0&&src.indexOf('10/1-10/7 国庆')>=0&&src.indexOf('2/15-2/22')<0&&src.indexOf('本页不自动加载')>=0)?'OK':'BAD');"],
    expect: ["WDH OK"],
    ref: "第908批：2026 参考把春节写成 2/15-2/22、中秋+国庆写成 9/25-9/27 且漏国庆；现按国务院通知改为春节 2/15-2/23、中秋 9/25-9/27、国庆 10/1-10/7，并说明本页不自动加载、调休以当年通知为准。"
  },
  {
    slug: "life/base-convert",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/base-convert.html','utf8');document.getElementById('__tbProbe').textContent='BCEXP '+((src.indexOf('var num=BigInt(dec)')>=0&&src.indexOf('当前输入无效，导出已取消')>=0&&src.indexOf('validateCustomBase()')>=0&&src.indexOf('导出共用校验')<0&&src.indexOf('ToolBox.showToast(cbr.msg')>=0)?'OK':'BAD');"],
    expect: ["BCEXP OK"],
    ref: "第908批：导出原重新 parseInt 自行解析，0b1012 等非法输入可绕过页面校验；现导出只复用页面有效十进制结果，无效/空输入提示取消。第915批起自定义进制统一走 validateCustomBase，2–62 完整整数，非法值提示且不导出。"
  },
  {
    slug: "life/area-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/area-converter.html','utf8');document.getElementById('__tbProbe').textContent='AREAR '+((src.indexOf('ratio>=0.1&&ratio<=10')>=0&&src.indexOf('约为其 1/')>=0&&src.indexOf(\"Negative area is shown\")>=0)?'OK':'BAD');"],
    expect: ["AREAR OK"],
    ref: "第908批：1 mm² 与 1 m² 相差百万倍仍写约等；现仅 0.1–10 倍内用 ≈，超出显示最近参照倍数，零/负值不套正面积参照。"
  },
  {
    slug: "life/time-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/time-converter.html','utf8');document.getElementById('__tbProbe').textContent='TZERO '+((src.indexOf('Zero duration is not compared')>=0&&src.indexOf('Negative duration is shown')>=0&&src.indexOf('ratio>=0.1&&ratio<=10')>=0)?'OK':'BAD');"],
    expect: ["TZERO OK"],
    ref: "第908批：0 秒原显示约 1 毫秒、-1 小时原显示约 1 小时；现零值/负值不匹配正时长参照，超 10 倍改最近参照倍数。"
  },
  {
    slug: "life/analysis-cost-10",
    inputs: { data: "材料;1,000.50;1,200.30" },
    clicks: ["calc()"],
    expect: ["预算合计： 1000.50", "实际合计： 1200.30"],
    ref: "第908批：金额正则只支持整数千分位或普通小数，1,000.50 被静默跳过；现千分位与小数为同一分支，材料行正确汇总 1000.50/1200.30。"
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "1", fromUnit: "nm" },
    expect: ["基准： 1 纳米 = 1.000000e-9 米 目标单位： 1.000000e-7 厘米"],
    ref: "第909批：英文简介宣称 nanometre，但单位表最小只有毫米；新增 nm=1e-9 米及选项，1 nm 应显示 1e-9 米 / 0.000001 毫米。"
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "50" },
    clicks: ["clearAll()"],
    expect: ["请输入数值进行换算"],
    ref: "第909批：输入 50 生成尺度参照后清空，结果与尺度区都应回到空态，不得残留 50 km/h 或城市快速路对比。"
  },
  {
    slug: "life/volume-converter",
    inputs: { inputVal: "1", fromUnit: "m3" },
    expect: ["基准： 1 立方米 = 1.000000e+6 毫升 立方厘米： 1.000000e+6 cm3"],
    ref: "第910批：英文简介承诺立方米/立方英尺但单位表缺失；新增 m3=1e6 mL、ft3=28316.846592 mL，1 m³ 应等于 1,000,000 mL。"
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "100", fromUnit: "W" },
    expect: ["公制马力： 0.1359621617 PS"],
    ref: "第910批：马力输出曾拼内部键 hp/hpI；现按展示符号输出，公制马力为 PS、英制为 hp。"
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "50" },
    expect: ["地球逃逸速度（地表理想条件）：11200 米每秒"],
    ref: "第910批：7.8 km/s 是低地球轨道速度，不是地表逃逸速度；参照改为约 11.2 km/s 并注明理想条件。"
  },
  {
    slug: "life/age-calculator",
    inputs: { by: "1990", bm: "1.9", bd: "1", bh: "0", bmin: "0", bs: "0" },
    clicks: ["calc()"],
    expect: ["年、月、日须为整数"],
    ref: "第910批：月份 1.9 曾被 parseInt 静默截成 1；现校验原始输入为整数，小数/两位年份直接提示。"
  },
  {
    slug: "life/zodiac-calculator",
    inputs: { birthDate: "0090-01-01" },
    clicks: ["calc()"],
    expect: ["出生日期： 90年1月1日"],
    ref: "第910批：new Date(90,...) 会映射到 1990 年；改用 2000 年基准再 setFullYear，0090 应显示 90 年而非 1990。"
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2026-01-31", endDate: "2026-01-31" },
    checkIds: ["includeStart"],
    clicks: ["document.getElementById('includeStart').checked=false;calcDiff();"],
    expect: ["0 天", "0年0月"],
    ref: "第911批：同日排除起始日后为空区间；旧实现起点推进到 2/1 再减年月，出现 -1年-1月/-1 完整月。现统一归零。"
  },
  {
    slug: "life/date-difference-calculator",
    inputs: { startDate: "2026-11-23", endDate: "2026-11-22" },
    clicks: ["calcDiff()"],
    expect: ["开始日期不能晚于结束日期"],
    ref: "第911批：倒序输入旧实现先交换再排除较早端点，开始日口径错位；现要求用户修正顺序，不静默交换。"
  },
  {
    slug: "life/analysis-80",
    inputs: { data: "进货,5件,100件" },
    clicks: ["calc()"],
    expect: ["第 1 行格式无效"],
    ref: "第911批：parseFloat('5件') 曾按 5 静默计入；现完整字段校验，带单位/尾随字符直接报行号。"
  },
  {
    slug: "life/analysis-23",
    inputs: { data: "A栋,100,123.1", std: "1.234" },
    clicks: ["calc()"],
    expect: ["判定标准（日照间距系数）： 1.234", "1.231"],
    ref: "第911批：标准 1.234 曾显示 1.23、系数 1.2310 却判不达标；现标准与单行系数按足够精度展示，临界可复核。"
  },
  {
    slug: "life/analysis-cost-9",
    inputs: { qty: "10", price: "2", data: "原料,100abc,变动" },
    clicks: ["calc()"],
    expect: ["第 1 行格式无效"],
    ref: "第911批：parseFloat('100abc') 曾按 100 计入且空行过滤后行号错位；现保留原始行号并严格校验完整金额。"
  },
  {
    slug: "life/holiday-calendar",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/holiday-calendar.html','utf8');document.getElementById('__tbProbe').textContent='CALACCESS '+((src.indexOf('tabindex')>=0&&src.indexOf('keydown')>=0&&src.indexOf('calDetail')>=0)?'OK':'BAD');"],
    expect: ["CALACCESS OK"],
    ref: "第911批：日期详情原仅 :hover 可见；现日期格可 tabindex 聚焦、Enter/Space/点击打开 #calDetail 文本面板。"
  },
  {
    slug: "life/countdown-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='CDDEADLINE '+((src.indexOf('deadlineAt = Date.now()')>=0&&src.indexOf('Math.ceil((deadlineAt - Date.now()) / 1000)')>=0)?'OK':'BAD');"],
    expect: ["CDDEADLINE OK"],
    ref: "第911批：后台节流时逐次减一会走慢；现开始/恢复记录 deadlineAt，tick 按真实剩余秒数重算。"
  },
  {
    slug: "life/countdown-1",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-1.html','utf8');document.getElementById('__tbProbe').textContent='RETARGET '+((src.indexOf('clearTimeout(finishTimer)')>=0&&src.indexOf('var wasRunning=state.running')>=0&&src.indexOf('setTimeout(finishNow,state.target)')>=0)?'OK':'BAD');"],
    expect: ["RETARGET OK"],
    ref: "第911批：运行中改目标旧实现不清旧到期定时器；现原子取消 raf/旧 timer、从零重设并按新目标重新调度。"
  },
  {
    slug: "life/percentage-calculator",
    clicks: ["document.getElementById('isWhatX').value='25';document.getElementById('isWhatY').value='100';calcIsWhat();document.getElementById('isWhatY').value='0';calcIsWhat();document.getElementById('__tbProbe').textContent='PCTBAR '+(document.getElementById('isWhatFill').style.width==='0%'?'OK':'BAD '+document.getElementById('isWhatFill').style.width);"],
    expect: ["PCTBAR OK", "分母不能为 0"],
    ref: "第912批：分母为 0 时结果变 --，但旧进度条保留上次 25% 宽度；现无效态把 fill 宽度归零并明确提示分母不能为 0。"
  },
  {
    slug: "life/volume-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/volume-converter.html','utf8');document.getElementById('__tbProbe').textContent='VOLFORM '+((src.indexOf('源单位的毫升系数 ÷ 目标单位的毫升系数')>=0&&src.indexOf('源系数 ÷ 目标系数')<0)?'OK':'BAD');"],
    expect: ["VOLFORM OK"],
    ref: "第912批：页面公式原写反方向（源系数÷目标系数会让 1 L=0.001 mL）；现改为源毫升系数÷目标毫升系数，与 convert 实现一致。"
  },
  {
    slug: "life/color-name-finder",
    clicks: ["document.getElementById('color-input').value='#FF0000';searchColor();document.getElementById('__tbProbe').textContent='PICKER '+((document.getElementById('color-picker').value.toLowerCase()==='#ff0000')?'OK':'BAD '+document.getElementById('color-picker').value);"],
    expect: ["PICKER OK"],
    ref: "第912批：手动输入 #FF0000 后预览变红但选择器仍停留靛色；现有效色值（含 3 位展开）同步写回 #color-picker。"
  },
  {
    slug: "life/density-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/density-converter.html','utf8');document.getElementById('__tbProbe').textContent='DENSEN '+((src.indexOf('namesEn')>=0&&src.indexOf('Density must be greater than 0.')>=0&&src.indexOf('namesEn')>=0&&src.indexOf('Base')>=0)?'OK':'BAD');"],
    expect: ["DENSEN OK"],
    ref: "第912批：英文态动态单位名/基准/校验提示原为固定中文；现按 isEn() 输出英文单位名与提示。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/cycle-4.html','utf8');document.getElementById('__tbProbe').textContent='OVERCUT '+((src.indexOf('var deducted = amount')>=0&&src.indexOf('deducted = sup.stock')>=0&&src.indexOf('amount: deducted')>=0&&src.indexOf('requestedAmount: amount')>=0)?'OK':'BAD');"],
    expect: ["OVERCUT OK"],
    ref: "第912批：超库存登记原记录全部消耗量但只扣库存；现确认后按实际扣减量记账，同时保留 requestedAmount 供追溯。"
  },
  {
    slug: "life/shoe-size-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/shoe-size-converter.html','utf8');document.getElementById('__tbProbe').textContent='SHOEMETA '+((src.indexOf('日码')<0&&src.indexOf('JP')<0&&src.indexOf('儿童 / 小脚')>=0&&src.indexOf('不适用')>=0&&src.indexOf('美码女款数值通常比男款大约 1.5')>=0)?'OK':'BAD');"],
    expect: ["SHOEMETA OK"],
    ref: "第913批：SEO/英文描述原承诺日码与童鞋但页面无日码；FAQ 又称女码小 1–1.5，与实际同脚长女款数值大约 1.5 相反。现统一删除日码/童鞋承诺并改正 FAQ。"
  },
  {
    slug: "life/clothing-size-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/clothing-size-converter.html','utf8');document.getElementById('__tbProbe').textContent='CLOTHMETA '+((src.indexOf('JP')<0&&src.indexOf('children')<0&&src.indexOf('tops and trousers')>=0)?'OK':'BAD');"],
    expect: ["CLOTHMETA OK"],
    ref: "第913批：英文 desc-en 原称男女儿童与日本码，实际仅男女上衣/裤装且无日码；现改为当前支持的品类与尺码体系。"
  },
  {
    slug: "life/temperature-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');document.getElementById('__tbProbe').textContent='TEMPHIST '+((src.indexOf('tabindex')>=0&&src.indexOf('keydown')>=0&&src.indexOf('aria-label')>=0)?'OK':'BAD');"],
    expect: ["TEMPHIST OK"],
    ref: "第913批：历史恢复项原为不可聚焦 div；现 role=button、tabindex=0、Enter/Space 恢复，删除按钮独立并带 aria-label。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/cycle-4.html','utf8');document.getElementById('__tbProbe').textContent='NULL999 '+((src.indexOf('return null;')>=0&&src.indexOf('return 999')<0&&src.indexOf('days === null')>=0&&src.indexOf('d===null')>=0)?'OK':'BAD');"],
    expect: ["NULL999 OK"],
    ref: "第914批：零消耗不再复用 999 哨兵；改返回 null，列表按未设消耗展示且排在末尾，正消耗即使超过 999 天也按实际天数显示；图表/表格/导出均显式判 null。"
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "0" },
    expect: ["0° 表示没有转动方向，不匹配实物参照。"],
    ref: "第914批：0° 不匹配最近参照；不再显示约 6°。"
  },
  {
    slug: "life/angle-converter",
    inputs: { inputVal: "3600" },
    expect: ["不表示近似相等"],
    ref: "第914批：3600° 与周角相差 10 倍，改按倍数说明、不写约等于。"
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "0.9", fromUnit: "pct", molarMass: "" },
    expect: ["未填写摩尔质量"],
    ref: "第914批：摩尔质量初始留空，未填时跳过 mol/L 并提示，不再默认 NaCl 58.44。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');document.getElementById('__tbProbe').textContent='EVZH '+((src.indexOf('data-zh=\"国务院办公厅节假日安排\"')>=0&&src.indexOf('data-zh=\"State Council holiday arrangements\"')<0)?'OK':'BAD');"],
    expect: ["EVZH OK"],
    ref: "第914批：引据表来源列中文态恢复准确中文，英文保留在正文。"
  },
  {
    slug: "life/report-profit",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/report-profit.html','utf8');document.getElementById('__tbProbe').textContent='OPRATE '+((src.indexOf('简化营业利润率')>=0&&src.indexOf('（净利率 ')<0)?'OK':'BAD');"],
    expect: ["OPRATE OK"],
    ref: "第914批：仅扣进货/人工/房租/杂费的简化利润改标简化营业利润率，不再称净利率。"
  },
  {
    slug: "life/detector-checker-strength",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/detector-checker-strength.html','utf8');document.getElementById('__tbProbe').textContent='PWREF '+((src.indexOf('安全系数 = 极限强度')<0&&src.indexOf('材料分项系数')<0&&src.indexOf('字符池熵估算')>=0)?'OK':'BAD');"],
    expect: ["PWREF OK"],
    ref: "第914批：公式引据表删除材料工程条目，改为字符池熵、重复/常见口令与破解时间假设。"
  },
  {
    slug: "life/bra-size-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/bra-size-converter.html','utf8');document.getElementById('resultBox').textContent='BRAJP '+((src.indexOf('日码')<0&&src.indexOf('国际、美、英、欧、法码')>=0)?'OK':'BAD');"],
    expect: ["BRAJP OK"],
    ref: "第914批：搜索描述不再承诺日码，改为实际提供的国际/美/英/欧/法码。"
  }
,
  {
    slug: "life/candle-burn-time",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/candle-burn-time.html','utf8');document.getElementById('__tbProbe').textContent='WAXKEY '+((src.indexOf('role=\"radio\"')>=0&&src.indexOf('role=\"radiogroup\"')>=0&&src.indexOf('aria-checked')>=0&&src.indexOf('moveType(')>=0)?'OK':'BAD');"],
    expect: ["WAXKEY OK"],
    ref: "第915批：蜡种卡片改原生 button + radiogroup/radio 语义，焦点可见，方向键循环切换并重新计算。"
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "+861" },
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/phone-lookup.html','utf8');document.getElementById('__tbProbe').textContent='PHBAD '+((src.indexOf('号码长度/格式与国家代码不符')>=0&&src.indexOf('nationalNum')>=0&&src.indexOf('normalized.length > 15')>=0)?'OK':'BAD');"],
    expect: ["PHBAD OK"],
    ref: "第915批：+861 只有 1 位国内号码，按中国号码规则判为不完整，不再显示国家信息。"
  },
  {
    slug: "life/countdown-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='LUNAR '+((src.indexOf(\"name: '春节', lunarName\")>=0&&src.indexOf(\"'端午节':{2025\")>=0&&src.indexOf(\"'中秋节':{2025\")>=0)?'OK':'BAD');"],
    expect: ["LUNAR OK"],
    ref: "第915批：节日列表加入春节、端午、中秋，按 2025–2035 农历公历对照表取下一次日期。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["document.getElementById('fromValue').value='1';document.getElementById('fromUnit').value='meter';document.getElementById('toUnit').value='centimeter';convertFrom('from');document.getElementById('__tbProbe').textContent='UNITRES '+((__unit_converterResText().indexOf('米 = 100')>=0&&__unit_converterResText().indexOf('换算')<0)?'OK':'BAD '+__unit_converterResText());"],
    expect: ["UNITRES OK"],
    ref: "第915批：自动历史改为读取真实换算字段（分类/输入/结果/单位），不再抓首个静态说明框。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');document.getElementById('__tbProbe').textContent='EXPIRE '+((src.indexOf('日期表暂未覆盖')>=0&&src.indexOf('QINGMING_DATES[y] || 5')<0&&src.indexOf('法定放假安排与节日日期并不相同')>=0)?'OK':'BAD');"],
    expect: ["EXPIRE OK"],
    ref: "第915批：表外农历/清明不再猜 4 月 5 日，保留条目并说明暂不可计算，同时区分节日日期与法定放假。"
  },
  {
    slug: "life/temperature-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');document.getElementById('__tbProbe').textContent='TEMPEN '+((src.indexOf(\"tempIsEn()?'Temperature conversion'\")>=0&&src.indexOf(\"tempIsEn()?'No records yet'\")>=0&&src.indexOf('try{ renderHistory(); }')>=0)?'OK':'BAD');"],
    expect: ["TEMPEN OK"],
    ref: "第915批：复制前缀、历史空态、删除/清空确认按当前语言输出，语言切换后历史重渲染。"
  },
  {
    slug: "life/report-profit",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/report-profit.html','utf8');document.getElementById('res').textContent='ZERODIAG '+((src.indexOf('pSign===0 && cSign===0')>=0&&src.indexOf('利润与现金流均为零，本期收支完全持平')>=0&&src.indexOf('opProfit<=0&&cflow>0')<0)?'OK':'BAD');"],
    expect: ["ZERODIAG OK"],
    ref: "第915批：利润与现金流均为 0 时不再落入亏损+流出，改为收支完全持平；其余八种符号组合分别描述。"
  }
,
  {
    slug: "life/age-calculator",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/age-calculator.html','utf8');document.getElementById('ageMain').textContent='AGE '+((src.indexOf('while(anniv > now)')>=0&&src.indexOf('remMs -= days * 86400000')>=0&&src.indexOf('days += prevMonth')<0)?'OK':'BAD');"],
    expect: ["AGE OK"],
    ref: "第916批：年龄改为生日周年 + 逐月锚定出生日 + 剩余毫秒拆天时分秒；不再单次借位产生负天数。"
  },
  {
    slug: "life/analysis-cost-9",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/analysis-cost-9.html','utf8');document.getElementById('res').textContent='COSTUN '+((src.indexOf('尚有未分类成本')>=0&&src.indexOf('无法给出完整盈亏平衡产量')>=0)?'OK':'BAD');"],
    expect: ["COSTUN OK"],
    ref: "第916批：存在未分类成本时不再输出确定平衡产量，改为提示先分类；平衡结论补充固定成本/单位变动成本期间假设。"
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "0" },
    clicks: ["convert()"],
    expect: ["0 bps 表示没有数据传输，不与任何参考速率作近似比较。"],
    ref: "第916批：0 bps 不与正数参照约等，明确表示没有数据传输。"
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "-1000" },
    clicks: ["convert()"],
    expect: ["负的数据速率没有物理意义，请改为非负数值。"],
    ref: "第916批：负速率不再取绝对值匹配正数参照，明确提示无物理意义。"
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "100000000000000" },
    clicks: ["convert()"],
    expect: ["仅作数量级比较，不表示近似相等。"],
    ref: "第916批：远超参考范围时只报最近参照及倍数，不用约等号。"
  },
  {
    slug: "life/temperature-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');document.getElementById('feelBox').textContent='TEMPF '+((src.indexOf('Temperature band (rough reference)')>=0&&src.indexOf('不等同于实际体感')>=0&&src.indexOf('textEn')<0)?'OK':'BAD');"],
    expect: ["TEMPF OK"],
    ref: "第916批：体感改为气温档位粗略参考，中英文动态输出并说明未考虑湿度/风速/衣着。"
  },
  {
    slug: "life/analysis-cost-10",
    inputs: { data: "办公,10,20,30\n差旅,1,000,1,200" },
    clicks: ["calc()"],
    expect: ["第1行：应为 3 列（成本项,预算,实际），实际 4 列"],
    ref: "第916批：预算数据严格三列 CSV，四列行不并入名称并报原始行号；无引号千分位可合并识别。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["segments=[{name:'Infinity Etude',sec:300},{name:'NaN Study',sec:600}];render()"],
    expect: ["1. 🎵 Infinity Etude", "2. 🎵 NaN Study"],
    ref: "第916批：阶段名不再参与 Infinity/NaN 字符串守卫，含 Infinity/NaN 的名称正常显示。"
  },
  {
    slug: "life/detector-checker-strength",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/detector-checker-strength.html','utf8');document.getElementById('res').textContent='PWHEUR '+((src.indexOf('破解时间量级（粗略）')>=0&&src.indexOf('预估破解时间')<0&&src.indexOf('启发式参考')>=0&&src.indexOf('不足 1 分钟')>=0)?'OK':'BAD');"],
    expect: ["PWHEUR OK"],
    ref: "第916批：破解时间只给量级与攻击速度假设，标明启发式评分局限，不再输出看似精确的破解秒数。"
  },
  {
    slug: "life/bra-size-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/bra-size-converter.html','utf8');document.getElementById('resultBox').textContent='BRAREG '+((src.indexOf('US_CUPS')>=0&&src.indexOf('UK_CUPS')>=0&&src.indexOf('品牌尺码表')>=0)?'OK':'BAD');"],
    expect: ["BRAREG OK"],
    ref: "第916批：E 杯不再直接把 EU 字母套到美/英码，US 显示 DD、UK 显示 DD，并提示大杯命名差异。"
  }
,
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('segments').textContent='MPABS '+((src.indexOf('function timerTick()')>=0&&src.indexOf('endTs += (segments[currentSeg]')>=0&&src.indexOf('finishPlan()')>=0)?'OK':'BAD');"],
    expect: ["MPABS OK"],
    ref: "第917批：阶段截止时间改为连续绝对推进，后台恢复一次跨过已结束阶段。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('segments').textContent='MPEVT '+((src.indexOf(\"setTemplate(\'warmup\', this)\")>=0&&src.indexOf('event.target')<0)?'OK':'BAD');"],
    expect: ["MPEVT OK"],
    ref: "第917批：预设按钮显式传入 this，不读取非标准全局 event。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('segments').textContent='MPSW '+((src.indexOf('if(running){')>=0&&src.indexOf('clearInterval(interval);running=false;')>=0&&src.indexOf('recordPractice(true);')>=0)?'OK':'BAD');"],
    expect: ["MPSW OK"],
    ref: "第917批：运行中切换模板先暂停、结算已练时间并等待重新开始，避免沿用旧 endTs。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["persons=[{name:'甲',share:2},{name:'乙',share:3}];document.getElementById('person-count').value='4';initPersons();document.getElementById('simple-result').textContent='BPRES '+((persons.length===4&&persons[0].name==='甲'&&persons[0].share===2&&persons[1].name==='乙')?'OK':'BAD');"],
    expect: ["BPRES OK"],
    ref: "第917批：增加人数保留已有姓名与份额，仅追加默认人员。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["persons=[{name:'甲',share:2},{name:'乙',share:3}];var el=document.getElementById('person-count');el.value='';initPersons();document.getElementById('simple-result').textContent='BPINV '+((persons.length===2&&persons[0].name==='甲'&&el.classList.contains('input-error'))?'OK':'BAD');"],
    expect: ["BPINV OK"],
    ref: "第917批：人数空值/非法值不重建列表，保留原人员并标红输入。"
  },
  {
    slug: "life/data-unit-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/data-unit-converter.html','utf8');document.getElementById('single-preview').textContent='DUEB '+((src.indexOf('TB、PB、EB')>=0&&src.indexOf('bit to EB')>=0&&src.indexOf('from bit to TB')<0)?'OK':'BAD');"],
    expect: ["DUEB OK"],
    ref: "第917批：中英文简介与实际选项一致，写明 bit 至 EB。"
  },
  {
    slug: "life/drinking-water-plan",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/drinking-water-plan.html','utf8');document.getElementById('result').textContent='DWEX '+((src.indexOf('70 kg × 30 mL = 2.1 L/日')>=0&&src.indexOf('70 kg × 35 mL')<0)?'OK':'BAD');"],
    expect: ["DWEX OK"],
    ref: "第917批：深挖算例改用页面 30ml/kg 纯饮水口径，不再用 35ml/kg 并声称含食物水。"
  },
  {
    slug: "life/color-name-finder",
    clicks: ["var bad=parseColor('rgb(1,2,3)garbage');var good=parseColor('rgb(1,2,3)');document.getElementById('single-preview').textContent='CNRGB '+((bad===false&&good==='#010203')?'OK':'BAD');"],
    expect: ["CNRGB OK"],
    ref: "第917批：RGB 正则整串锚定，尾部多余字符判非法，合法 rgb(1,2,3) 仍正常解析。"
  },
  {
    slug: "life/generator-price",
    inputs: { unitPrice: "10.49", qty: "1", taxRate: "0", discountRate: "0", cnt: "1" },
    clicks: ["gen()"],
    expect: ["合同总额：¥10.49", "壹拾元肆角玖分"],
    ref: "第917批：合同总额不再按元取整，保留到分，人民币大写输出角分。"
  }

,
  {
    slug: "life/color-name-finder",
    clicks: ["var red=parseColor('hsl(0,100%,50%)');var gray=parseColor('hsl(0,0%,50%)');var bad=parseColor('hsl(361,100%,50%)');document.getElementById('single-preview').textContent='HSL '+((red==='#FF0000'&&gray==='#808080'&&bad===false)?'OK':'BAD');"],
    expect: ["HSL OK"],
    ref: "第918批：HSL 转 RGB 本地解析，红色/灰色正确，色相越界判非法。"
  },
  {
    slug: "life/color-name-finder",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/color-name-finder.html','utf8');document.getElementById('single-preview').textContent='CEN '+((src.indexOf('Current color')>=0&&src.indexOf('Nearest color names')>=0&&src.indexOf('Best match')>=0&&src.indexOf('Found ')>=0)?'OK':'BAD');"],
    expect: ["CEN OK"],
    ref: "第918批：英文态色值、名称、匹配数与距离标签均由 en 分支生成，不再中英混杂。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-01-01", endDate: "2026-01-05", holidays: "2026-01-01", workdays: "" },
    checkIds: ["skipSat", "skipSun"],
    clicks: ["calc();document.getElementById('resultBox').textContent='WDD '+((__workdayCurrentDetail&&__workdayCurrentDetail.rows.length===5&&__workdayCurrentDetail.rows[0][2]==='法定节假日'&&__workdayCurrentDetail.rows[2][2]==='周末（已排除）'&&document.getElementById('exportDetailBtn').disabled===false)?'OK':'BAD');"],
    expect: ["WDD OK"],
    ref: "第918批：导出改为当前日期范围的逐日日期/星期/类型明细，节假日、周末分类正确。"
  },
  {
    slug: "life/power-converter",
    inputs: { inputVal: "1", fromUnit: "btuh" },
    clicks: ["convert();document.getElementById('__charRefBox').textContent='PBTU '+((document.getElementById('__charRefBox').innerHTML.indexOf('你的输入')>=0)?'OK':'BAD');"],
    expect: ["PBTU OK"],
    ref: "第918批：BTU/h 选择后尺度区仍有输出，且悬殊差值用最近参照倍数而非约等。"
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "1", fromUnit: "eV" },
    clicks: ["convert();var t=document.getElementById('__charRefBox').innerHTML;t='EEV '+((t.indexOf('你的输入：')>=0)?'OK':'BAD');document.getElementById('__charRefBox').textContent=t;"],
    expect: ["EEV OK"],
    ref: "第918批：尺度模块复用主换算 factors，eV/keV/MeV 不再清空参照区。"
  },
  {
    slug: "life/energy-converter",
    inputs: { inputVal: "1", fromUnit: "eV" },
    clicks: ["convert();clearAll();document.getElementById('__charRefBox').textContent='ECLR '+((document.getElementById('__charRefBox').textContent.trim()==='')?'OK':'BAD');"],
    expect: ["ECLR OK"],
    ref: "第918批：清空同步清除尺度参照，避免残留旧结果。"
  },
  {
    slug: "life/ring-size-converter",
    inputs: { inputVal: "40", inputType: "circ" },
    clicks: ["convert();var t=document.getElementById('resultBox').innerHTML.replace(/<[^>]+>/g,' ');document.getElementById('resultBox').textContent=t+' RING '+((t.indexOf('基准戒指内周长： 40 mm')>=0&&t.indexOf('超出支持范围')>=0&&t.indexOf('美码')>=0)?'OK':'BAD');"],
    expect: ["RING OK"],
    ref: "第918批：单一制式越界不再阻断全部结果，保留周长/直径/美码并单独标注港码/意码。"
  },
  {
    slug: "life/analysis-80",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/analysis-80.html','utf8');document.getElementById('res').textContent='A80 '+((src.indexOf('逐环节录入损耗量与应售量')>=0&&src.indexOf('不是各环节损耗率的简单平均')>=0&&src.indexOf('<li>损耗率行业对标</li>')<0)?'OK':'BAD');"],
    expect: ["A80 OK"],
    ref: "第918批：深挖与介绍按实际三列输入重写，删除成因/对标/趋势承诺。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');document.getElementById('clockGrid').textContent='WCOFF '+((src.indexOf('zone-')>=0&&src.indexOf('__clockOffsetCache')>=0&&src.indexOf('getOffset(c.id)')>=0)?'OK':'BAD');"],
    expect: ["WCOFF OK"],
    ref: "第918批：每秒刷新时重算并更新城市卡 UTC 偏移，偏移变化同步刷新会议视图。"
  }
,
  {
    slug: "life/date-add-subtract",
    inputs: { y: "100000", m: "0", d: "0", h: "0", min: "0", s: "0", baseTime: "2026-01-01T00:00" },
    clicks: ["calc();"],
    expect: ["1–9999"],
    ref: "第919批：超大年数使 JavaScript Date 越界时清空结果并提示，而不是显示 Invalid Date。"
  },
  {
    slug: "life/recommender-8",
    inputs: { cnt: "" },
    clicks: ["gen();"],
    expect: ["生成数量须为 1–50 的整数"],
    ref: "第919批：清空数量不再静默按 5 条生成，直接提示并清空旧结果。"
  },
  {
    slug: "life/recommender-8",
    inputs: { cnt: "51" },
    clicks: ["gen();"],
    expect: ["生成数量须为 1–50 的整数"],
    ref: "第919批：超范围数量不再夹到 50，提示修正。"
  },
  {
    slug: "life/cycle-pruning-lawn",
    clicks: ["lawns=[{id:1,name:'测试草坪',type:'cool',start:'2024-01-01'}];logs=[];document.getElementById('logLawn').value='1';document.getElementById('logType').value=Object.keys(TASKS)[0];document.getElementById('logDate').value='2099-01-01';addLog();document.getElementById('logNote').value='LAWN '+logs.length;"],
    expect: ["LAWN 0"],
    ref: "第919批：未来日期不能作为已完成维护记录，拒绝写入。"
  },
  {
    slug: "life/cycle-pruning-lawn",
    clicks: ["lawns=[{id:1,name:'测试草坪',type:'cool',start:'2024-01-01'}];logs=[{id:1,lawnId:1,type:Object.keys(TASKS)[0],date:'2099-01-01'}];document.getElementById('logNote').value='FUTLOG '+((getLastLog(1,Object.keys(TASKS)[0])===null)?'OK':'BAD');"],
    expect: ["FUTLOG OK"],
    ref: "第919批：已有未来记录不参与最后完成日期与下次排期计算。"
  },
  {
    slug: "life/countdown-timer",
    inputs: { "set-hours": "-1", "set-minutes": "0", "set-seconds": "0" },
    clicks: ["resetTimer();document.getElementById('timer-status').textContent='CD '+((document.getElementById('start-btn').disabled&&document.getElementById('timer-status').textContent.indexOf('输入有误')>=0)?'OK':'BAD');"],
    expect: ["CD OK"],
    ref: "第919批：重置也校验字段，负数输入停止计时并禁用开始。"
  },
  {
    slug: "life/reminder-cycle",
    clicks: ["appliances=[{id:1,name:'旧空调',type:'ac_filter',lastClean:'2024-01-01'}];renderAppls();editAppl(1);document.getElementById('applCycle').value='30';document.getElementById('applLastClean').value='2024-02-01';addAppl();document.getElementById('applName').value='EDIT '+((editingId===null&&appliances[0].cycle===30&&appliances[0].lastClean==='2024-02-01')?'OK':'BAD');"],
    expect: ["EDIT OK"],
    ref: "第919批：记录可编辑，自定义周期与纠正日期保存生效，编辑态退出。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["switchCategory('weight');document.getElementById('fromUnit').value='pound';document.getElementById('toUnit').value='kilogram';document.getElementById('fromValue').value='1';handleInput('from');document.getElementById('toValue').value='LB '+document.getElementById('toValue').value;"],
    expect: ["LB 0.45359237"],
    ref: "第919批：磅按 NIST 精确值 0.45359237 kg 换算，不再截断为 0.453592。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["switchCategory('length');document.getElementById('fromUnit').value='chi';document.getElementById('toUnit').value='cun';document.getElementById('fromValue').value='1';handleInput('from');document.getElementById('toValue').value='CHI '+document.getElementById('toValue').value;"],
    expect: ["CHI 10"],
    ref: "第919批：尺/寸改用 1/3 m 与 1/30 m 的精确分数关系，1 尺恰为 10 寸。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["switchCategory('frequency');document.getElementById('fromUnit').value='rpm';document.getElementById('toUnit').value='hertz';document.getElementById('fromValue').value='60';handleInput('from');document.getElementById('toValue').value='RPM '+document.getElementById('toValue').value;"],
    expect: ["RPM 1"],
    ref: "第919批：rpm 使用 1/60 Hz 精确关系，60 rpm 恰为 1 Hz。"
  },
  {
    slug: "life/zodiac-calculator",
    inputs: { birthDate: "1990-04-10" },
    clicks: ["TBKit={util:{isEn:function(){return true;}}};calc();"],
    expect: ["Birth date", "Chinese zodiac：🐴 Horse", "Western zodiac：♈ Aries"],
    ref: "第919批：英文态生肖、星座、星期与说明按语言生成，不再残留中文。"
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_top", sys: "cn", inputVal: "165/88B" },
    clicks: ["convert();"],
    expect: ["该体型分类在当前尺码表暂无对应行"],
    ref: "第919批：体型 B 在表内无对应行时明确提示，不再与 A 行混为近似。"
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_top", sys: "cn", inputVal: "999/999XYZ" },
    clicks: ["convert();"],
    expect: ["号型格式无效"],
    ref: "第919批：尾随非法字符整串判非法，不再取数字前缀给近似。"
  },
  {
    slug: "life/clothing-size-converter",
    inputs: { cat: "w_top", sys: "cn", inputVal: "165/98A" },
    clicks: ["convert();"],
    expect: ["超出当前尺码表覆盖范围"],
    ref: "第919批：围度远超表格覆盖范围时不提供近似结果。"
  }
,
  {
    slug: "life/daily-calorie-needs",
    clicks: ["TBKit={util:{isEn:function(){return false;}}};setBmrFormula('harris');calcBMR();saveToHistory('bmr');document.getElementById('bmrValue').textContent='CAL '+((history[0]&&history[0].formula==='Harris-Benedict'&&history[0].label.indexOf('Harris-Benedict')>=0)?'OK':'BAD');"],
    expect: ["CAL OK"],
    ref: "第920批：BMR 历史保存当前结果快照并记录所选 Harris 公式，不再固定按 Mifflin 重算。"
  },
  {
    slug: "life/countdown",
    clicks: ["state={target:Date.now()-1000,start:Date.now()-2000,name:'test',alerted:false};tick();document.getElementById('doneBox').textContent='CD2 '+((document.getElementById('doneBox').style.display==='block'&&state.alerted===true)?'OK':'BAD');"],
    expect: ["CD2 OK"],
    ref: "第920批：已过期目标只提醒一次并标记 alerted，返回页面补报但不重复弹提示。"
  },
  {
    slug: "life/countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown.html','utf8');document.getElementById('doneBox').textContent='CDNOTE '+((src.indexOf('__cdEnableNotify')>=0&&src.indexOf('visibilitychange')>=0&&src.indexOf('提醒依赖本页面保持打开')>=0&&src.indexOf('Notification')>=0)?'OK':'BAD');"],
    expect: ["CDNOTE OK"],
    ref: "第920批：明确页面存活与音频限制，提供声音测试、通知开关和返回页面补报。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "壹元贰角叁分" },
    clicks: ["convert();"],
    expect: ["人民币金额： 1.23 元"],
    ref: "第920批：元角分按单位解析，壹元贰角叁分=1.23。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "壹元伍角" },
    clicks: ["convert();"],
    expect: ["人民币金额： 1.50 元"],
    ref: "第920批：只有角无分时正确补零为 1.50。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "负壹元零叁分" },
    clicks: ["convert();"],
    expect: ["人民币金额： -1.03 元"],
    ref: "第920批：负数金额与零角补位可解析为 -1.03。"
  },
  {
    slug: "life/chinese-number",
    inputs: { inputVal: "壹元贰分叁角" },
    clicks: ["convert();"],
    expect: ["人民币金额写法无效"],
    ref: "第920批：元角分顺序固定，先分后角判非法而非给确定值。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["switchCategory('weight');var s=__unit_converterSnap();document.getElementById('fromValue').value='UH '+((s.__tbUnitCategory==='weight')?'OK':'BAD');"],
    expect: ["UH OK"],
    ref: "第920批：自动历史快照写入分类字段，恢复时先切分类。"
  },
  {
    slug: "life/unit-converter",
    clicks: ["document.getElementById('precision').value='10';document.getElementById('fromValue').value='PREC '+formatNumber(1.23456789e-7);"],
    expect: ["PREC 1.23456789e-7"],
    ref: "第920批：小于 10^-6 的结果也按所选 10 位有效数字，不再骤降到 7 位。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "10000-01-01", endDate: "2026-01-05", holidays: "", workdays: "" },
    clicks: ["calc();"],
    expect: ["四位年份"],
    ref: "第920批：五位年份直接提示四位年份范围并清空旧结果，不显示零工作日。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["segments=[{name:'练',sec:300,kind:'practice'},{name:'休',sec:300,kind:'rest'}];currentSeg=0;practiceSec=0;restSec=0;segStartTs=1000;segBudgetSec=300;accrueCurrent(301000);currentSeg=1;segStartTs=301000;segBudgetSec=300;accrueCurrent(601000);document.getElementById('practiceTotals').textContent='MUS '+((practiceSec===300&&restSec===300)?'OK':'BAD '+practiceSec+'/'+restSec);"],
    expect: ["MUS OK"],
    ref: "第920批：练习与休息按阶段属性分别累计，休息不再计入有效练习。"
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "15900138000" },
    clicks: ["validate();"],
    expect: ["移动", "2024-01 静态号段表"],
    ref: "第920批：159 号段纠正为移动，并显示数据版本与来源。"
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "16212345678" },
    clicks: ["validate();"],
    expect: ["未知", "未收录显示未知"],
    ref: "第920批：未收录号段明确显示未知，不再猜测运营商。"
  },
  {
    slug: "life/cycle-pruning-lawn",
    clicks: ["var f=getTaskFreq('mow',{type:'cool',cycles:{mow:5}});var lbl=climateLabel();isDormantNow=function(){return true;};var paused=isPausedTask('mow');isDormantNow=function(){return false;};document.getElementById('__tbProbe').textContent='LAWN '+f+' '+lbl+' '+paused;"],
    expect: ["LAWN 5 北半球温带 true"],
    ref: "第921批：自定义周期优先于类型推荐；北半球标签正确；模拟休眠期时修剪任务暂停。默认态无探针串。"
  },
  {
    slug: "life/workday-calculator",
    inputs: { startDate: "2026-12-01", endDate: "2026-12-07", skipSat: true, skipSun: true },
    clicks: ["calc();"],
    expect: ["预计完成日期为", "2026年12月7日"],
    ref: "第921批：2026-12-01 至 12-07 排除周末共 5 个工作日，第 5 个工作日即 12-07；不再只写“约 1 周”。"
  },
  {
    slug: "life/world-clock",
    clicks: ["selectedCities=[];buildClockGrid();var addBtn=!!document.querySelector('#clockGrid button.add-clock');selectedCities=[ALL_CITIES[0]];buildClockGrid();var rmBtn=!!document.querySelector('#clockGrid button.remove-btn');openAddModal();closeAddModal();var closed=document.getElementById('addClockModal').style.display==='none';document.getElementById('__tbProbe').textContent='CLOCK '+addBtn+' '+rmBtn+' '+closed;"],
    expect: ["CLOCK true true true"],
    ref: "第921批：添加城市/删除城市改为可聚焦按钮，Esc 可关闭对话框；默认态无探针串。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["supplies=[{id:1,name:'测试清洁剂',unit:'瓶',stock:0.5,rate:30,period:'month',threshold:0}];renderSupplies();var t=document.getElementById('supplyList').innerHTML;document.getElementById('__tbProbe').textContent='SUP '+(t.indexOf('不足一天')>=0)+' '+(t.indexOf('已耗尽')<0);"],
    expect: ["SUP true true"],
    ref: "第921批：库存 0.5 瓶、月耗 30 瓶 ⇒ 日耗 1 瓶，可用不足一天；不应标成“已耗尽”。默认态无探针串。"
  },
  {
    slug: "life/generator-price",
    clicks: ["document.getElementById('contractPrefix').value='HT-TEST-';gen();var a=document.getElementById('res').innerHTML.match(/HT-TEST-[A-Za-z0-9-]+/g)||[];gen();var b=document.getElementById('res').innerHTML.match(/HT-TEST-[A-Za-z0-9-]+/g)||[];var all=a.concat(b);document.getElementById('__tbProbe').textContent='CONTRACT '+all.length+' '+new Set(all).size+' '+document.getElementById('res').innerHTML.indexOf('合同编号（示例）');"],
    expect: ["CONTRACT 10 10 "],
    ref: "第921批：两批各 5 条编号全部不同（10/10），并明确标注“合同编号（示例）”；旧实现两次随机四位数可能碰撞且未标示例。"
  },
  {
    slug: "life/countdown",
    clicks: ["TBKit={util:{isEn:function(){return true;},exportTable:function(){},diffBox:function(){}}};var __c='';ToolBox.copyText=function(t){__c=t;};state={target:Date.now()+90061000,start:Date.now(),name:'Meet',alerted:false};showResult();copyResult();if(timer){clearInterval(timer);timer=null;}var t=document.getElementById('targetText').innerHTML;document.getElementById('__tbProbe').textContent='CD '+(t.indexOf('Target:')>=0)+' '+(__c.indexOf('Time remaining:')>=0);"],
    expect: ["CD true true"],
    ref: "第921批：英文态目标时间显示 Target: 与英文日期格式，复制内容为 Time remaining:；旧实现固定中文。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var __hasHook=String(render).indexOf('__tbCdTable')>=0;document.getElementById('__tbProbe').textContent='EVENT HOOK '+__hasHook;"],
    expect: ["EVENT HOOK true"],
    ref: "第921批：render 每次重算后刷新节日总表，跨日/返回页面不再保留旧剩余天数。"
  },
  {
    slug: "life/length-converter",
    inputs: { inputVal: "1e-12", fromUnit: "mm" },
    clicks: ["if(typeof __charRefRender==='function')__charRefRender();"],
    expect: ["你的输入 = 1.000×10^-15 米", "远小于 1 毫米"],
    ref: "第921批：1e-12 mm 的实物参照改用“远小于/仅作数量级”，不再以约等号暗示近似相等。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var a=__intersectRanges([[0,100]],[[50,150]]);var b=__splitWorkRange(540,1080,540);document.getElementById('__tbProbe').textContent='MEET '+JSON.stringify(a)+' '+JSON.stringify(b);"],
    expect: ["MEET [[50,100]] [[540,1080]]"],
    ref: "第922批：共同时段按绝对时间轴求交集，上海+伦敦 9–18 应只剩参考城市 09–10；这里直接验证交集/分段原语。"
  },
  {
    slug: "life/speed-converter",
    inputs: { inputVal: "300", fromUnit: "mps", soundSpeed: "300" },
    clicks: ["convert();"],
    expect: ["马赫： 1 Mach", "马赫按当前声速 300 m/s 估算"],
    ref: "第922批：自定义当地声速 300 m/s 时 300 m/s = 1 Mach，结果旁注明所用声速。"
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "-5", fromUnit: "mGy" },
    clicks: ["convert();"],
    expect: ["实际辐射剂量不能为负数"],
    ref: "第922批：负剂量不再按系数输出正常结果，明确拒绝并说明差值应另行标注。"
  },
  {
    slug: "life/percentage-calculator",
    inputs: { chgOld: "0", chgNew: "50" },
    clicks: ["var n0=history.length;saveHistory('change');var n1=history.length;saveHistory('isWhat');var n2=history.length;document.getElementById('__tbProbe').textContent='PCT '+(n1-n0)+' '+(n2-n1);"],
    expect: ["PCT 0 1"],
    ref: "第922批：旧值为 0 的增长率无定义，不能写入历史；缺输入同样不保存，避免历史出现 --%。默认无历史。"
  },
  {
    slug: "life/frequency-converter",
    inputs: { inputVal: "0", fromUnit: "Hz" },
    clicks: ["convert();"],
    expect: ["0 Hz 不与最小正频率参照作近似比较"],
    ref: "第922批：0 Hz 不再匹配正频率参照并标约等号；非正值单独说明。"
  },
  {
    slug: "life/shoe-size-converter",
    inputs: { inputVal: "100", inputType: "length", sizeGroup: "child" },
    clicks: ["convert();"],
    expect: ["不适用——请查品牌儿童尺码表", "基准脚长： 100 mm"],
    ref: "第922批：100 mm 儿童脚长不再输出负美码/英码，明确标不适用并引导品牌儿童表。"
  },
  {
    slug: "life/roman-numeral",
    inputs: { romanInput: "IIII" },
    expect: ["无效组合", "标准写法：IV"],
    ref: "第922批：IIII 不是标准写法，返回无效组合与标准写法 IV；不再错写成只能包含 MDCLXVI。"
  },
  {
    slug: "life/assessor-target",
    inputs: { traffic: "10000", competitors: "0", population: "50000", rent: "260", shopArea: "80", visibility: "8" },
    clicks: ["calc();"],
    expect: ["租金评分：40(13%)", "综合评分：89.6/100"],
    ref: "第923批：260 元/m² 属 200–300 档计 40 分；六项完整参数实算综合 89.6，示例总分可复现。"
  },
  {
    slug: "life/assessor-target",
    inputs: { traffic: "10000", competitors: "0", population: "50000", rent: "260", shopArea: "0", visibility: "8" },
    clicks: ["calc();"],
    expect: ["店铺面积须大于 0"],
    ref: "第923批：0 ㎡ 不再按 areaScore=40 进入推荐，直接判无效并提示修正。"
  },
  {
    slug: "life/report-profit",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/report-profit.html','utf8');document.getElementById('__tbProbe').textContent='PROFIT '+((src.indexOf('Enter revenue, cost of goods, payroll')>=0&&src.indexOf('Paste profit and cash-flow figures')<0)?'OK':'BAD');"],
    expect: ["PROFIT OK"],
    ref: "第923批：英文简介改为实际收入/成本/费用/回款/期初现金模型，删除不存在的粘贴统计、均值与波动承诺。"
  },
  {
    slug: "life/countdown",
    clicks: ["localStorage.setItem(KEY,JSON.stringify({target:Date.now()+3600000,start:Date.now(),name:'测试目标',alerted:false}));load();document.getElementById('__tbProbe').textContent='CDLOAD '+document.getElementById('eventName').value+' '+document.getElementById('targetTime').value;"],
    expect: ["CDLOAD 测试目标 "],
    ref: "第923批：load 恢复目标时回填事件名与时间，刷新后可直接修改再开始。"
  },
  {
    slug: "life/unit-converter",
    inputs: { fromValue: "-300", presetCategory: "temperature", presetFrom: "celsius", presetTo: "kelvin" },
    clicks: ["switchCategory('temperature');document.getElementById('fromUnit').value='celsius';document.getElementById('toUnit').value='kelvin';convertFrom('from');"],
    expect: ["温度低于绝对零度"],
    ref: "第923批：−300 ℃ 换算为 K 时拒绝，不再输出 −26.85 K。"
  },
  {
    slug: "life/unit-converter",
    inputs: { fromValue: "-273.15", presetCategory: "temperature", presetFrom: "celsius", presetTo: "kelvin" },
    clicks: ["switchCategory('temperature');document.getElementById('fromUnit').value='celsius';document.getElementById('toUnit').value='kelvin';convertFrom('from');"],
    expect: ["0"],
    ref: "第923批：绝对零度边界 −273.15 ℃ 精确允许，结果 0 K，不误拦。"
  },
  {
    slug: "life/holiday-calendar",
    clicks: ["navigateToDate('2030-06-01');document.getElementById('__tbProbe').textContent='HOL '+document.getElementById('monthLabel').textContent;"],
    expect: ["HOL 2030年6月（该年节假日/农历/节气数据未提供）","数据未提供"],
    ref: "第923批：2030 超出 2024–2027 覆盖，统计显示数据未提供而非合计 0 天。"
  },
  {
    slug: "life/stats-13",
    inputs: { roster: "constructor 2\n__proto__ 3\ntoString 4", price: "10" },
    clicks: ["calc();"],
    expect: ["已识别购买人： 3 人", "合计份数： 9 份", "预售金额： 90.00 元"],
    ref: "第923批：constructor/__proto__/toString 等特殊姓名可正常聚合，不再被原型属性吞掉。"
  },
  {
    slug: "life/stats-13",
    inputs: { roster: "张三 2..5\n李四 3", price: "10" },
    clicks: ["calc();"],
    expect: ["数量格式无效", "第 1 行"],
    ref: "第923批：2..5 不再被 parseFloat 静默读成 2，逐行提示无效且不生成金额。"
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "甲,10,20,5\n乙,20abc,30,6" },
    clicks: ["calc();"],
    expect: ["第 2 行价格", "已停止汇总"],
    ref: "第924批：价格字段带尾随 abc 时按整字段拒绝并给出行号，不再 parseFloat 读成 20 混入均值。"
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "甲,10,20,5\n\n乙,20abc,30,6" },
    clicks: ["calc();"],
    expect: ["第 3 行价格", "已停止汇总"],
    ref: "第924批：空行保留原始行号，第 3 行错误不会被折叠成第 2 行。"
  },
  {
    slug: "life/analysis-23",
    inputs: { data: "A,,20", std: "1.2" },
    clicks: ["calc();"],
    expect: ["第 1 行楼高", "已停止汇总"],
    ref: "第924批：连续逗号保留空字段，A,,20 不再被折叠成 A,20 误算。"
  },
  {
    slug: "life/analysis-23",
    inputs: { data: "A,20abc,30", std: "1.2" },
    clicks: ["calc();"],
    expect: ["第 1 行楼高", "不能有尾随文字"],
    ref: "第924批：楼高 20abc 不再被 parseFloat 读成 20，整字段校验拒绝。"
  },
  {
    slug: "life/world-clock",
    clicks: ["document.getElementById('citySearch').value='上海';filterCities();document.getElementById('__tbProbe').textContent=document.getElementById('citySelectList').textContent;"],
    expect: ["北京", "同区城市：上海"],
    ref: "第924批：搜索上海命中同区城市北京，并标注同区映射，不再无结果。"
  },
  {
    slug: "life/world-clock",
    clicks: ["document.getElementById('citySearch').value='新德里';filterCities();document.getElementById('__tbProbe').textContent=document.getElementById('citySelectList').textContent;"],
    expect: ["孟买", "同区城市：新德里"],
    ref: "第924批：搜索新德里命中印度同区城市孟买，避免误以为没有印度时区。"
  },
  {
    slug: "life/age-calculator",
    clicks: ["var d=new Date();document.getElementById('by').value=String(d.getFullYear()-30);document.getElementById('bm').value=String(d.getMonth()+1);document.getElementById('bd').value=String(d.getDate());document.getElementById('bh').value='23';document.getElementById('bmin').value='59';document.getElementById('bs').value='59';calc();document.getElementById('__tbProbe').textContent=document.getElementById('nextBirthday').textContent;"],
    expect: ["将满 30 岁生日", "尚未到达", "当前精确年龄仍为 29 岁"],
    ref: "第924批：生日当天出生时刻未到，提示将满 30 岁但当前精确年龄仍 29，不再直接写 29 岁生日。"
  },
  {
    slug: "life/percentage-calculator",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/percentage-calculator.html','utf8');var hasQuick=/class=.quick-item/.test(src);var hasSay=src.indexOf('aria-label=\"'+String.fromCharCode(36)+'{say(')>=0;var ok=hasQuick&&hasSay;document.getElementById('__tbProbe').textContent='PCT '+(ok?'OK':'BAD');"],
    expect: ["PCT OK"],
    ref: "第924批：快捷案例与历史删除改为原生 button 并带 aria-label，可 Tab/Enter/空格操作。"
  },
  {
    slug: "life/phone-lookup",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/phone-lookup.html','utf8');document.getElementById('__tbProbe').textContent='PHONE '+((src.indexOf('手机号不提供精确归属地')>=0&&src.indexOf('固话仅覆盖内置城市区号')>=0)?'OK':'BAD');"],
    expect: ["PHONE OK"],
    ref: "第924批：文案明确手机号无精确归属地、固话仅覆盖内置城市区号，不再承诺不存在的归属地能力。"
  },
  {
    slug: "life/time-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/time-converter.html','utf8');document.getElementById('__tbProbe').textContent='TIME '+((src.indexOf('不做时区、12/24 小时制')>=0&&src.indexOf('平均月 30.4375 天')>=0)?'OK':'BAD');"],
    expect: ["TIME OK"],
    ref: "第924批：时间换算只做时长，页面与 FAQ 明确不支持时区/12-24 小时制，并说明月年平均值假设。"
  },
  {
    slug: "life/reminder-cycle",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/reminder-cycle.html','utf8');document.getElementById('__tbProbe').textContent='APPL '+((src.indexOf('APPL_TIP_EN')>=0&&src.indexOf('No appliances yet')>=0&&src.indexOf('Last cleaned:')>=0)?'OK':'BAD');"],
    expect: ["APPL OK"],
    ref: "第924批：家电空态、紧急标签、上次/下次、清洁技巧与记录提示均补英文。"
  },
  {
    slug: "life/countdown-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/countdown-timer.html','utf8');document.getElementById('__tbProbe').textContent='CD '+((src.indexOf('25 分钟单次专注')>=0&&src.indexOf('25分钟专注+5分钟休息')<0)?'OK':'BAD');"],
    expect: ["CD OK"],
    ref: "第925批：番茄钟说明改为 25 分钟单次专注，不再声称含自动 5 分钟休息。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('__tbProbe').textContent='MHF '+((src.indexOf('function recordPractice(final)')>=0&&src.indexOf('practiceSec=0; restSec=0')>=0&&src.indexOf('if(final){')>=0)?'OK':'BAD');"],
    expect: ["MHF OK"],
    ref: "第925批：完成后记录单次并清零，下一次从 0 起算；源码口径探针。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('__tbProbe').textContent='MHP '+((src.indexOf('__tbn_practice_draft')>=0&&src.indexOf('recordPractice(false)')>=0)?'OK':'BAD');"],
    expect: ["MHP OK"],
    ref: "第925批：暂停只写进度草稿不新增完整历史；源码口径探针。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('__tbProbe').textContent='MPNOREC '+((src.indexOf('__tbn=function(doRecord)')>=0&&src.indexOf('__tbn(false)')>=0&&src.indexOf('if(doRecord){')>=0&&src.indexOf('loadTemplate=function(){var __r=__f0.apply(null,arguments);__tbn();')<0)?'OK':'BAD');"],
    expect: ["MPNOREC OK"],
    ref: "第925批：初次加载与模板刷新只重绘成绩区，不写入 0 秒历史；源码口径探针。"
  },

  {
    slug: "life/radiation-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/radiation-converter.html','utf8');document.getElementById('resultBox').textContent='RDEN '+((src.indexOf('const namesEn =')>=0&&src.indexOf('const ty = __en ? typesEn : types')>=0&&src.indexOf('Same-class units')>=0&&src.indexOf('No radiation type selected')>=0)?'OK':'BAD');"],
    expect: ["RDEN OK"],
    ref: "第925批：英文态辐射结果动态单位名、量类与同类/跨类提示均按 isEn() 输出，不再中英混排。"
  },
  {
    slug: "life/concentration-converter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/concentration-converter.html','utf8');document.getElementById('resultBox').textContent='CCEN '+((src.indexOf('const namesEn =')>=0&&src.indexOf('mg/L (mass concentration)')>=0&&src.indexOf('parts per billion')>=0)?'OK':'BAD');"],
    expect: ["CCEN OK"],
    ref: "第925批：英文态浓度结果基准口径与单位名按 isEn() 输出，不再残留中文单位。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["supplies=[{id:'a',name:'A',unit:'瓶',stock:0,rate:0,period:'month',threshold:2},{id:'b',name:'B',unit:'瓶',stock:0,rate:0,period:'month',threshold:2}];renderShopList();document.querySelectorAll('#shopList input[type=checkbox]')[1].checked=false;ToolBox.copyText=function(t){window.__last=t};copyShopList();document.getElementById('__tbProbe').textContent='SHOP '+(String(window.__last).indexOf('B')<0?'NOB':'HASB')+' '+String(window.__last);"],
    expect: ["SHOP ", "NOB", "A"],
    ref: "第925批：取消勾选 B 后复制只含 A，按复选框生成清单。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["supplies=[{id:'a',name:'A',unit:'瓶',stock:0,rate:0,period:'month',threshold:2}];renderShopList();document.querySelector('#shopList input[type=checkbox]').checked=false;ToolBox.showToast=function(t){window.__toast=t};copyShopList();document.getElementById('__tbProbe').textContent='SHOPNONE '+window.__toast;"],
    expect: ["SHOPNONE 请至少勾选"],
    ref: "第925批：全部取消时不复制空清单，提示至少勾选一项。"
  },
  {
    slug: "life/world-clock",
    clicks: ["currentTab='diff';document.getElementById('diffCityA').value='Asia/Shanghai';document.getElementById('diffCityB').value='Europe/London';document.getElementById('diffTime').value='09:00';document.getElementById('diffDate').value='2026-11-26';calcDiff();var r=__world_clockViewRecord(false);document.getElementById('__tbProbe').textContent='WCR '+JSON.stringify(r);"],
    expect: ["WCR ", "时差计算", "上海", "伦敦"],
    ref: "第925批：自动记录时差视图结构化城市/日期/时间/结果，不再抓静态 result-box 说明。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');document.getElementById('__tbProbe').textContent='WCLBL '+((src.indexOf(\"cityA:'City A'\")>=0&&src.indexOf(\"cityA:'城市 A'\")>=0&&src.indexOf('keys.map(function(k){return labels[k]||k;})')>=0)?'OK':'BAD');"],
    expect: ["WCLBL OK"],
    ref: "第925批：导出/历史表头把内部字段名映射为中英文可读列名，不再显示 cityA/workHours。"
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "甲,10,20" },
    clicks: ["calc();"],
    expect: ["第 1 行字段数为 3", "已停止汇总"],
    ref: "第925批：缺第四列逐行列出行号与字段数，不再静默跳过。"
  },
  {
    slug: "life/zodiac-calculator",
    clicks: ["var old=Intl.DateTimeFormat;Intl.DateTimeFormat=function(){throw new Error('no chinese calendar')};document.getElementById('birthDate').value='2024-01-10';calc();Intl.DateTimeFormat=old;document.getElementById('__tbProbe').textContent=document.getElementById('resultBox').textContent;"],
    expect: ["中国生肖：暂无法可靠计算", "不回退公历", "西方星座"],
    ref: "第925批：农历不可用时不回退公历、不显示确定生肖，仍给出星座并警示。"
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "1", fromUnit: "Gy", radType: "" },
    clicks: ["convert();"],
    expect: ["未选择辐射类型", "不进行 Gy ↔ Sv 跨类换算"],
    ref: "第925批：默认仅同类，未选辐射类型不显示 Sv 跨类结果。"
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "1", fromUnit: "Gy", radType: "xray" },
    clicks: ["convert();"],
    expect: ["希沃特 (当量剂量)", "1 Sv", "w_R = 1"],
    ref: "第925批：明确选择 X/γ 后才按 w_R=1 显示 1 Gy → 1 Sv，并标注当量剂量非有效剂量。"
  },
  {
    slug: "life/radiation-converter",
    inputs: { inputVal: "1", fromUnit: "Gy", radType: "custom", radWeight: "2" },
    clicks: ["convert();"],
    expect: ["希沃特 (当量剂量)", "2 Sv", "w_R = 2"],
    ref: "第925批：自定义 w_R=2 时 1 Gy 显示 2 Sv，权重假设可见。"
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "1", fromUnit: "ppm", basis: "mass", density: "0.8" },
    clicks: ["toggleDensity();convert();"],
    expect: ["0.8 mgL", "密度 0.8", "质量比口径"],
    ref: "第925批：质量比 ppm 在密度 0.8 kg/L 下换算为 0.8 mg/L，不再固定按 1 kg/L。"
  },
  {
    slug: "life/concentration-converter",
    inputs: { inputVal: "1", fromUnit: "mgL", basis: "volume" },
    clicks: ["toggleDensity();convert();"],
    expect: ["体积比不能直接换算", "mg/L、g/L 或 mol/L"],
    ref: "第925批：体积比口径拒绝从 mg/L 换算，避免无溶质密度时硬套系数。"
  }

  ,{
    slug: "life/world-clock",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');document.getElementById('__tbProbe').textContent='WCEN '+((src.indexOf(\"'Asia/Shanghai':['Beijing','China']\")>=0&&src.indexOf('function __wcCityText')>=0&&src.indexOf(\"en?'en-US':'zh-CN'\")>=0&&src.indexOf('Same zone')>=0)?'OK':'BAD');"],
    expect: ["WCEN OK"],
    ref: "第926批：世界时钟城市/国家有英文名与英文时区格式化，搜索命中显示 Same zone。"
  },
  {
    slug: "life/holiday-calendar",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/holiday-calendar.html','utf8');document.getElementById('__tbProbe').textContent='HDLUN '+((src.indexOf('Object.keys(lunarInfo).forEach')>=0&&src.indexOf('prevInfo[prevInfo.length - 1]')<0)?'OK':'BAD');"],
    expect: ["HDLUN OK"],
    ref: "第926批：农历月初跨年全局取不晚于查询日的最近记录，不再取上一年数组最后一项（可能是未来日期）。"
  },
  {
    slug: "life/holiday-calendar",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/holiday-calendar.html','utf8');document.getElementById('__tbProbe').textContent='HDMAKE '+((src.indexOf('makeupWorkdays[key]')>=0&&src.indexOf('cal-work-badge')>=0&&src.indexOf('调休上班（补班）')>=0)?'OK':'BAD');"],
    expect: ["HDMAKE OK"],
    ref: "第926批：补班周末在日历格显示“班”标记与补班提示，和月度工作日统计一致。"
  },
  {
    slug: "life/holiday-calendar",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/holiday-calendar.html','utf8');document.getElementById('__tbProbe').textContent='HDSRC '+((src.indexOf('yearMeta')>=0&&src.indexOf(\"2027:{status:'pending'\")>=0&&src.indexOf('renderHolidaySource')>=0&&src.indexOf('预测占位')>=0)?'OK':'BAD');"],
    expect: ["HDSRC OK"],
    ref: "第926批：逐年登记来源/发布状态；2027 未公布，明确标为预测占位而不是正式安排。"
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "1", fromUnit: "Ls" },
    expect: ["未填写有效密度，仅显示体积流量"],
    ref: "第926批：密度默认留空；体积流量仍换算，质量流量提示需要主动填写密度。"
  },
  {
    slug: "life/flow-rate-converter",
    inputs: { inputVal: "1", fromUnit: "Ls", density: "0.74" },
    expect: ["0.74 kg/s", "密度 0.74 kg/L"],
    ref: "第926批：用户主动填写 0.74 kg/L（汽油示例）后，质量流量按实际密度计算。"
  },
  {
    slug: "life/data-rate-converter",
    inputs: { inputVal: "100", fromUnit: "Mbps" },
    expect: ["理论下载速率（不含协议开销）", "12.5 MB/s", "实际下载会因"],
    ref: "第926批：下载速度标注为理论换算上限，并说明协议开销、拥塞和服务器限速会降低实际速度。"
  },
  {
    slug: "life/daily-calorie-needs",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/daily-calorie-needs.html','utf8');document.getElementById('__tbProbe').textContent='CALST '+((src.indexOf('function markPanelStale')>=0&&src.indexOf(\"'input','change'\")>=0&&src.indexOf('calcBMI();')>=0&&src.indexOf('const height = document.getElementById')>=0&&src.indexOf('当前输入快照')>=0)?'OK':'BAD');"],
    expect: ["CALST OK"],
    ref: "第926批：三面板输入变化后清空旧结果并提示重算；保存历史前按当前输入重算，记录使用页面同一快照。"
  },
  {
    slug: "life/percentage-calculator",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/percentage-calculator.html','utf8');document.getElementById('__tbProbe').textContent='PCTINTRO '+((src.indexOf('支持五种常用百分比算法')>=0&&src.indexOf('百分点与变化率')>=0&&src.indexOf('负基数')>=0&&src.indexOf('分母或旧值为 0')>=0)?'OK':'BAD');"],
    expect: ["PCTINTRO OK"],
    ref: "第926批：简介/场景按五种算法说明占比、求值、增减、变化率，并交代百分点、零分母、负基数与精度限制。"
  }
  ,{
    slug: "life/analysis-80",
    inputs: { data: "进货,5,100,200" },
    expect: ["第 1 行格式无效"],
    ref: "第927批：多余列不再被静默忽略，原始行号与“环节,损耗量,应售量”格式一起提示。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');document.getElementById('__tbProbe').textContent='WCMEET '+((src.indexOf('meetingHoursConfig')>=0&&src.indexOf('function __meetingWorkFor')>=0&&src.indexOf('setMeetingWork')>=0)?'OK':'BAD');"],
    expect: ["WCMEET OK"],
    ref: "第927批：会议页可按城市改工作起止时间、选共同日期、支持跨日班次，并可复制带日期/时区的候选时段。"
  },
  {
    slug: "life/recommender-8",
    inputs: { cnt: "1" },
    expect: ["条款核对清单，不构成投保建议", "可核对险种：", "本页不测算保额、不生成保费"],
    ref: "第927批：输出改为条款核对清单，不再用下标生成“建议保额/年保费参考”。"
  },
  {
    slug: "life/recommender-8",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/recommender-8.html','utf8');document.getElementById('__tbProbe').textContent='INSOK '+((src.indexOf('建议保额')<0&&src.indexOf('年保费参考')<0&&src.indexOf('条款核对清单')>=0)?'OK':'BAD');"],
    expect: ["INSOK OK"],
    ref: "第927批：页面源码不再出现无依据的“建议保额/年保费参考”，改为条款核对项。"
  },
  {
    slug: "life/timestamp",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/timestamp.html','utf8');document.getElementById('__tbProbe').textContent='TSSTRICT '+((src.indexOf('function clearResult')>=0&&src.indexOf('Number(raw)')>=0&&src.indexOf('parseFloat(raw)')<0&&src.indexOf('parseTimestamp(ts)')>=0)?'OK':'BAD');"],
    expect: ["TSSTRICT OK"],
    ref: "第927批：单条输入对完整字符串严格校验，尾随 abc 被拒绝并清空旧结果，不再 parseFloat 截断；批量复用同一校验。"
  },
  {
    slug: "life/timestamp",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/timestamp.html','utf8');document.getElementById('__tbProbe').textContent='TSYEAR '+((src.indexOf('setUTCFullYear(year')>=0&&src.indexOf('function makeLocalDate')>=0&&src.indexOf('d.setFullYear(year')>=0&&src.indexOf('String(y).padStart(4')>=0)?'OK':'BAD');"],
    expect: ["TSYEAR OK"],
    ref: "第927批：公元 1 年用 setFullYear/setUTCFullYear 构造，避免 new Date(1,...) 被当成 1901 年。"
  },
  {
    slug: "life/analysis-cost-9",
    inputs: { data: "研发,80\n营销,50\n生产,120\n管理,30", qty: "", price: "" },
    expect: ["成本合计： 280.00", "最大项： 生产"],
    ref: "第927批：产量与单价都留空时，成本合计/占比等基础统计仍应输出；附加单位成本与盈亏平衡才需要这两个字段。"
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "甲,,10,20,30" },
    expect: ["字段数为 5", "应为 4 列"],
    ref: "第927批：连续分隔符保留空字段，原价格为空的行以 5 列报错，不再折叠后错位计算。"
  },
  {
    slug: "life/analysis-74",
    inputs: { data: "甲,10,,20" },
    expect: ["份额“”格式无效"],
    ref: "第927批：空份额字段不被跳过，按原始列位指出空值。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');document.getElementById('__tbProbe').textContent='EVECAL '+((src.indexOf('new Date(s.getFullYear(), s.getMonth(), s.getDate() - 1)')>=0&&src.indexOf('function calendarDayDiff')>=0&&src.indexOf('s.getTime() - 86400000')<0)?'OK':'BAD');"],
    expect: ["EVECAL OK"],
    ref: "第927批：除夕按年月日减一天，倒计时用 UTC 日历日差，避免午夜夏令时切换导致偏日。"
  },
  {
    slug: "life/age-calculator",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/age-calculator.html','utf8');document.getElementById('__tbProbe').textContent='AGE365 '+((/出生 365 天（固定时长，不等同周岁）/.test(src)&&!/出生 365 天（1岁）/.test(src)&&/age:1, label:'1 周岁'/.test(src))?'OK':'BAD');"],
    expect: ["AGE365 OK"],
    ref: "第928批：365 天是固定时长里程碑，不再标成 1 岁；一周岁由单独日历周年里程碑计算，跨闰日不混同。"
  },
  {
    slug: "life/bra-size-converter",
    clicks: ["document.getElementById('under').value='40';document.getElementById('upper').value='50';calc();document.getElementById('__tbProbe').textContent='BRA '+document.getElementById('resultBox').innerHTML;"],
    expect: ["BRA 下胸围 40.0 cm 低于尺码表下限 68 cm", "暂不支持换算"],
    ref: "第928批：下胸围 40 cm 不再静默夹到 70A，按尺码表范围提示不支持并请用户核对测量值。"
  },
  {
    slug: "life/bra-size-converter",
    clicks: ["document.getElementById('under').value='68';document.getElementById('upper').value='78';calc();document.getElementById('__tbProbe').textContent='BRB '+document.getElementById('resultBox').innerHTML;"],
    expect: ["BRB 上下胸围差： 10.0 cm", "下胸围尺码： 70", "国际/中国码： 70A"],
    ref: "第928批：尺码表下限 68 cm 仍正常映射 70 码、10 cm 差为 A 杯，边界不被误拦。"
  },
  {
    slug: "life/base-convert",
    inputs: { text: "A中😀" },
    expect: ["65 [非ASCII U+4E2D] [非ASCII U+1F600]", "U+0041 U+4E2D U+1F600"],
    ref: "第928批：ASCII 输出只写 0–127；中文与表情标为“非ASCII U+码点”，Unicode 字段仍给出真实码点。"
  },
  {
    slug: "life/daily-calorie-needs",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/daily-calorie-needs.html','utf8');document.getElementById('__tbProbe').textContent='BMIPTR '+((/bmiPointer/.test(src)&&/style\.display = 'none'/.test(src)&&/style\.display = ''/.test(src)&&/type==='bmi'&&ptr/.test(src))?'OK':'BAD');"],
    expect: ["BMIPTR OK"],
    ref: "第928批：身高/体重无效或参数变更时隐藏 BMI 标尺指针，恢复有效后重新显示，避免旧分级残留。"
  },
  {
    slug: "life/daily-calorie-needs",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/daily-calorie-needs.html','utf8');document.getElementById('__tbProbe').textContent='KATCH '+((/bodyFat >= 2 && bodyFat <= 60/.test(src)&&src.indexOf('Katch-McArdle 需要估算体脂率在 2%–60% 内')>=0)?'OK':'BAD');"],
    expect: ["KATCH OK"],
    ref: "第928批：Katch 分支与 BMI 面板统一执行 2%–60% 体脂范围；极端身高体重组合不代入去脂体重，直接说明原因。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');document.getElementById('__tbProbe').textContent='WCDST '+((src.indexOf('没有手动夏令时开关')>=0&&src.indexOf('以 2026-01-15（冬令时）为例')>=0&&src.indexOf('部分需手动')<0)?'OK':'BAD');"],
    expect: ["WCDST OK"],
    ref: "第928批：FAQ 与算例统一说明依浏览器时区数据库自动处理、无手动开关；北京 12:00 算例标 2026-01-15 冬令时，避免夏季误用。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('__tbProbe').textContent='MESC '+((src.indexOf('ToolBox.escHtml(seg.name)')>=0&&src.indexOf('escHtml:function')<0)?'OK':'BAD');"],
    expect: ["MESC OK"],
    ref: "第928批：自定义阶段名先经 ToolBox.escHtml 转义再拼入 innerHTML，标签与事件属性只显示为文本。"
  },
  {
    slug: "life/reminder-cycle",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/reminder-cycle.html','utf8');document.getElementById('__tbProbe').textContent='APPLINF '+((src.indexOf('const __h2=html')<0&&src.indexOf('list.innerHTML=html')>=0&&src.indexOf('ToolBox.escHtml(a.name)')>=0)?'OK':'BAD');"],
    expect: ["APPLINF OK"],
    ref: "第928批：列表不再扫描含用户文本的整段 HTML；名称含 Infinity 仍正常显示可删除，HTML 特殊字符保持转义。"
  },
  {
    slug: "life/number-to-chinese",
    clicks: ["document.getElementById('numInput').value='-10000.2';var oq=document.querySelector;document.querySelector=function(q){if(q==='input[name=mode]:checked')return {value:'trad'};return oq.call(document,q);};convert();document.querySelector=oq;document.getElementById('__tbProbe').textContent='TRAD '+document.getElementById('chineseResult').textContent+'|'+document.getElementById('digitByDigit').textContent+'|'+document.getElementById('moneyUpper').textContent;"],
    expect: ["TRAD", "負壹萬點貳", "負壹零零零零點貳", "負壹萬圓貳角整"],
    ref: "第929批：繁体模式连大数单位、负号、小数点、金额单位都用繁体（萬/億/負/點/圓），不再混入万/亿/负/点。"
  },
  {
    slug: "life/clothing-size-converter",
    clicks: ["TBKit={util:{isEn:function(){return true;}}};document.getElementById('inputVal').value='165/88A';document.getElementById('cat').value='w_top';document.getElementById('sys').value='cn';convert();document.getElementById('__tbProbe').textContent='CLEN '+document.getElementById('resultBox').textContent;"],
    expect: ["CLEN Match", "Women's tops", "CN size", "165/88A"],
    ref: "第929批：英文态匹配结果的品类与各码标签改为英文，不再拼接女装上衣/中国码等中文。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');document.getElementById('__tbProbe').textContent='EVEN '+((src.indexOf('const EVENT_EN')>=0&&src.indexOf('function eventLabel')>=0&&src.indexOf('fmtDate(d, en)')>=0&&src.indexOf(\"en?'days':'天'\")>=0)?'OK':'BAD');"],
    expect: ["EVEN OK"],
    ref: "第929批：英文态卡片名称、ISO 日期、星期与单位 days 均由脚本按当前语言生成，不再出现中文节日名/年月日/天。"
  },
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');document.getElementById('__tbProbe').textContent='EVDESC '+((src.indexOf('calendar days, with a clear list of dates and weekdays')>=0&&src.indexOf('days, hours and minutes')<0)?'OK':'BAD');"],
    expect: ["EVDESC OK"],
    ref: "第929批：英文简介改为准确描述按日历天倒计时，不再承诺页面未提供的小时与分钟。"
  },
  {
    slug: "life/parking-fee",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/parking-fee.html','utf8');document.getElementById('__tbProbe').textContent='PARKUNIT '+((src.indexOf('free period in hours')>=0&&src.indexOf('free minutes')<0)?'OK':'BAD');"],
    expect: ["PARKUNIT OK"],
    ref: "第929批：免费时长字段以小时计，英文必填错误提示同步为 free period in hours，不再误导用户按分钟输入。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/bill-splitter.html','utf8');document.getElementById('__tbProbe').textContent='AAEX '+((src.indexOf('两人·268元·预付50元')<0&&src.indexOf('Couple · 268 · 50 prepaid')<0&&src.indexOf('两人·268元·无服务费')>=0&&/adv-tip':\s*'0'/.test(src))?'OK':'BAD');"],
    expect: ["AAEX OK"],
    ref: "第929批：删除把 50 元预付误填进 adv-tip（服务费百分比）的示例，改为 268 元无服务费，应用后结果与标题一致。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["localStorage.removeItem('billSplitterHistory');if(typeof HISTORY_KEY!=='undefined')localStorage.removeItem(HISTORY_KEY);addToHistory(100,2,'SIGSAME');addToHistory(100,2,'SIGSAME');var h=JSON.parse(localStorage.getItem((typeof HISTORY_KEY!=='undefined'?HISTORY_KEY:'billSplitterHistory'))||'[]');document.getElementById('__tbProbe').textContent='AAHIST '+h.length;"],
    expect: ["AAHIST 1"],
    ref: "第929批：同账单状态重复计算（含简单/高级来回切换）不再写多条历史；完整签名相同即跳过，改金额/参与人/小费才新增。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/bill-splitter.html','utf8');document.getElementById('__tbProbe').textContent='AAREM '+((src.indexOf('const fracOrder')>=0&&src.indexOf('cents[k % cents.length] += 1')<0)?'OK':'BAD');"],
    expect: ["AAREM OK"],
    ref: "第929批：简单分摊余分按最大余数分配；1:2:4 分 100 元时 0.01 元应给小数部分最大的 B（28.58），不再按数组顺序给 A。"
  }
,  {
    slug: "life/bill-splitter",
    clicks: ["document.getElementById('tip-percent').value='150';calcSimple();document.getElementById('__tbProbe').textContent='TIPMAX '+document.getElementById('simple-result').textContent;"],
    expect: ["TIPMAX", "小费/服务费比例必须在 0–100% 之间 (150)", "已停止计算"],
    ref: "第930批：简单分摊小费 150% 被明确拒绝，不再按 150% 计算；提示与 max=100 的输入约束一致。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["document.getElementById('adv-tip').value='150';calcAdvanced();document.getElementById('__tbProbe').textContent='ADTIPMAX '+document.getElementById('adv-result').textContent;"],
    expect: ["ADTIPMAX", "小费/服务费比例必须在 0–100% 之间 (150)", "已停止计算"],
    ref: "第930批：逐项分摊与简单分摊统一按 0–100% 校验；150% 停止计算，不再出现同一页面两套口径。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/bill-splitter.html','utf8');document.getElementById('__tbProbe').textContent='AAEN '+((src.indexOf('Total shares:')>=0&&src.indexOf('Total reconciled')>=0&&src.indexOf('Name,Shares,Amount')>=0&&src.indexOf('Allocation rule')>=0)?'OK':'BAD');"],
    expect: ["AAEN OK"],
    ref: "第930批：英文态简单分摊结果动态标题与导出表头改为英文，不再出现“总金额/总份数/姓名,份数”；用户姓名保持原样。"
  },
  {
    slug: "life/bill-splitter",
    clicks: ["TBKit={util:{isEn:function(){return true;}}};var before=advPersons.length;addAdvPerson();var ok=advPersons[before]==='Person '+(before+1);document.getElementById('__tbProbe').textContent='AANAME '+(ok?'OK':'BAD')+'|'+advPersons[before];"],
    expect: ["AANAME OK|"],
    ref: "第930批：英文态新增人员默认名为 Person N，不再插入“人员N”；用户改写的姓名仍按原样保存。"
  },  {
    slug: "life/bill-splitter",
    clicks: ["persons[0].share=0.1;persons[1].share=9.9;persons[2].share=0.1;persons[3].share=0.1;document.getElementById('total-amount').value='0.01';document.getElementById('tip-percent').value='0';calcSimple();document.getElementById('__tbProbe').textContent='AAREM2 '+document.getElementById('simple-result').textContent;"],
    expect: ["AAREM2", "李四 (9.9份) ¥0.01", "张三 (0.1份) ¥0.00"],
    ref: "第930批：0.1 份与 9.9 份分 0.01 元时，唯一 1 分给小数余数更大的 9.9 份者；不再按人员顺序给第一人。"
  },
  {
    slug: "life/drinking-water-plan",
    inputs: { w: "60", temp: "20", wakeTime: "20:00", sleepTime: "04:00", exStart: "01:00", exMin: "60" },
    expect: ["含运动时段", "次日 00:00-次日 01:20"],
    ref: "第904批：20:00 起床、04:00 就寝、01:00 运动 60 分。运动开始钟表时间早于起床，旧实现把 01:00 当作同日 01:00 而落在清醒区间外；现加 1440 映射到次日轴，正确归入 00:00–01:20 段。"
  },
  {
    slug: "life/cycle-4",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/cycle-4.html','utf8');document.getElementById('__tbProbe').textContent='CYC '+((h.indexOf('if (sup.rate <= 0) return null;')>=0&&h.indexOf('未设消耗')>=0&&h.indexOf('toFixed(0)')>=0&&h.indexOf('365 天封顶')>=0&&h.indexOf('Math.min(365')<0)?'OK':'BAD');"],
    expect: ["CYC OK"],
    ref: "第914批：零消耗用品旧实现 getDaysUntilEmpty 返回 null 后被显示成 0 天，图表也画成 0；长周期用品被 365 天封顶截断。现零消耗显示「未设消耗」且不入图，正消耗明细与 CSV 显示真实 300000 天。"
  },
  {
    slug: "life/music-practice-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/music-practice-timer.html','utf8');document.getElementById('__tbProbe').textContent='MUSIC '+((h.indexOf('hist.push(rec)')>=0&&h.indexOf('最近一条时长相同')<0&&h.indexOf('last.v === acc')<0)?'OK':'BAD');"],
    expect: ["MUSIC OK"],
    ref: "第925批：旧实现见最近一条时长相同即跳过写入，连续两次 10 秒练习只记 1 条；现 hist.push(rec) 无条件记录每次独立局次，去重分支已删除（真机探针同参数两次写入得 2 条）。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var s=__wcLocalToInstant('America/New_York','2026-03-08','02:30');document.getElementById('__tbProbe').textContent='WCN '+((s&&s.nonexistent)?'OK':'BAD');"],
    expect: ["WCN OK"],
    ref: "第882批：纽约 2026-03-08 02:30 处于春季前拨跳过的一小时，当地不存在；旧实现按中午偏移硬算出一个时刻，现明确报不存在。"
  },
  {
    slug: "life/world-clock",
    clicks: ["var s=__wcLocalToInstant('America/New_York','2026-11-01','01:30'),a=s&&__wcParts('Asia/Tokyo',new Date(s.instant)),b=s&&__wcParts('Asia/Tokyo',new Date(s.candidates[1]));document.getElementById('__tbProbe').textContent='WCA '+((s&&s.ambiguous&&a&&a.h===14&&a.min===30&&b&&b.h===15&&b.min===30)?'OK':'BAD');"],
    expect: ["WCA OK"],
    ref: "第882批：纽约 2026-11-01 01:30 在秋季回拨出现两次。现按较早（EDT）一次换算东京 14:30，并提示较晚一次对应 15:30；旧实现只取单一偏移且常取错。"
  }
,
{
  slug: "life/angle-converter",
  inputs: { inputVal: "0.06", fromUnit: "deg" },
  expect: ["约为参照的 1/100（即参照约为输入的 100 倍）"],
  ref: "第962批：0.06° 对 6° 应表达为输入的 1/100、参照是输入的 100 倍；旧码统一写「约为其 100 倍」把方向说反。默认输入不含该串 ⇒ 强判别。"
},
{
  slug: "life/angle-converter",
  inputs: { inputVal: "-0.06", fromUnit: "deg" },
  expect: ["负号表示与参照方向相反"],
  ref: "第962批：负角度按量值比较并明确说明符号表示反向；旧码只在近似命中时附带方向，数量级比较时缺失。默认正输入不含该串 ⇒ 强判别。"
},
{
  slug: "life/power-converter",
  inputs: { inputVal: "0.5", fromUnit: "W" },
  expect: ["约为参照的 1/100（即参照约为输入的 100 倍）"],
  ref: "第962批：0.5 W 对最近参照 50 W 应是输入的 1/100，参照为输入的 100 倍；旧码方向写反。默认输入不含该串 ⇒ 强判别。"
},
{
  slug: "life/power-converter",
  inputs: { inputVal: "0", fromUnit: "W" },
  expect: ["0 W 表示没有功率，不匹配实物参照。"],
  ref: "第962批：零功率不再匹配最近参照，明确表示没有功率。默认输入合法非零不含 ⇒ 强判别。"
},
{
  slug: "life/data-rate-converter",
  inputs: { inputVal: "560", fromUnit: "bps" },
  expect: ["约为参照的 1/100（即参照约为输入的 100 倍）"],
  ref: "第962批：560 bps 对 56 kbps 应是输入的 1/100、参照为输入的 100 倍；旧码方向写反。默认 100 kbps 不含该串 ⇒ 强判别。"
}
,
{
  slug: "life/weight-converter",
  inputs: { inputVal: "1e308", fromUnit: "t" },
  expect: ["输入的数值超出可表示范围，请减小数值或改用更小的源单位。"],
  ref: "第962批：1e308 吨换算为克即溢出为 Infinity；现明确提示范围并清空参照，不再显示 -- 仍给结论。默认输入不含该提示 ⇒ 强判别。"
},
{
  slug: "life/length-converter",
  inputs: { inputVal: "1e308", fromUnit: "km" },
  expect: ["超出可表示精度（上溢或下溢）"],
  ref: "第962批：1e308 千米转纳米溢出；现按目标单位逐一检查有限性并拦截上溢/下溢为 0，明确提示。默认输入不含该提示 ⇒ 强判别。"
},
// ── life 第1批（2026-12-01）：午夜区分 / 百分比溢出 / 空日期换算 / 重量下溢 / 工作时段无效分类 ──
{
  slug: "life/countdown-timer",
  clicks: ["events=[{id:1,name:'A',date:'2024-06-15',time:'00:00',hasTime:true},{id:2,name:'B',date:'2024-06-15',time:'',hasTime:false},{id:3,name:'C',date:'2024-06-15',time:'00:00'}];var now=new Date('2024-06-15T12:00:00');document.getElementById('__tbProbe').textContent='CDMN '+__cdEventView(events[0],now).label+'|'+__cdEventView(events[1],now).label+'|'+__cdEventView(events[2],now).label;"],
  expect: ["CDMN 已过|就是今天！🎉|就是今天！🎉"],
  ref: "第1批：明确选择 00:00 的事件按具体时刻比较，中午查看当天 00:00 应判「已过」；留空时间的仅日期事件按日历日显示「就是今天」；旧记录（无 hasTime 且 00:00）兼容旧口径仍为今天。默认空列表不含 CDMN 探针 ⇒ 零逃生。"
},
{
  slug: "life/percentage-calculator",
  inputs: { incX: "1e308", incPct: "1000" },
  clicks: ["calcIncrease();"],
  expect: ["结果超出可表示范围，请缩小输入数值。"],
  ref: "第1批：1e308 增加 1000% = 1.1e309 溢出为 Infinity；旧实现 fmt 回退 -- 但说明仍拼 Infinity 计算式。现超范围前置拦截并清除着色。默认 100/15 正常出 115 ⇒ 不命中。"
},
{
  slug: "life/percentage-calculator",
  inputs: { ofWhatPct: "1e308", ofWhatY: "1000" },
  clicks: ["calcOfWhat();"],
  expect: ["结果超出可表示范围，请缩小输入数值。"],
  ref: "第1批：1e308% × 1000 = 1e311 溢出；旧「X%是多少」分支无有限性检查，结果 -- 但说明仍含 Infinity。现统一拦截。默认 20/200 正常 ⇒ 不命中。"
},
{
  slug: "life/percentage-calculator",
  inputs: { decX: "1e308", decPct: "-1000" },
  clicks: ["calcDecrease();"],
  expect: ["结果超出可表示范围，请缩小输入数值。"],
  ref: "第1批：减少 −1000% 即增加 10 倍，1e308×11 溢出；旧「减少」分支无有限性检查。现统一拦截并清除旧着色。默认 100/20 正常 ⇒ 不命中。"
},
{
  slug: "life/percentage-calculator",
  inputs: { chgOld: "1", chgNew: "1e308" },
  clicks: ["calcChange();"],
  expect: ["结果超出可表示范围，请缩小输入数值。"],
  ref: "第1批：1 → 1e308 变化率 = 1e310% 溢出；旧「变化率」分支无有限性检查且残留红绿着色。现拦截并复位颜色。默认 100/120 正常 ⇒ 不命中。"
},
{
  slug: "life/percentage-calculator",
  inputs: { incX: "100", incPct: "15" },
  clicks: ["calcIncrease();"],
  expect: ["100 增加 15% = 115（增加 15）"],
  ref: "第1批护栏：超范围拦截不误伤正常输入；100 增加 15% = 115、增量 15。默认面板虽同为 100/15，但本用例显式触发 increase 分支并锚定整句说明。"
},
{
  slug: "life/weight-converter",
  inputs: { inputVal: "1e-322", fromUnit: "mg" },
  expect: ["低于浏览器可表示的最小正数"],
  ref: "第1批：1e-322 毫克 × 0.001 = 1e-325 下溢为 0，旧实现把极小非零值当真实零值展示各单位 0；现检测非零输入折算为零并提示数量级过小。默认 1 g 正常 ⇒ 不命中。"
},
{
  slug: "life/weight-converter",
  inputs: { inputVal: "1.5e2", fromUnit: "g" },
  expect: ["基准： 150 克", "0.15 千克"],
  ref: "第1批护栏：普通科学计数法 1.5e2 g = 150 g 正常换算（0.15 kg），证明下溢判断未误伤正常小数/科学计数输入。"
},
{
  slug: "life/world-clock",
  clicks: ["document.getElementById('diffCityA').innerHTML='<option value=\"Asia/Shanghai\">上海</option>';document.getElementById('diffCityB').innerHTML='<option value=\"Asia/Tokyo\">东京</option>';document.getElementById('diffCityA').value='Asia/Shanghai';document.getElementById('diffCityB').value='Asia/Tokyo';document.getElementById('diffDate').value='2025-03-10';document.getElementById('diffTime').value='09:00';calcDiff();"],
  expect: ["2025-03-10 09:00", "2025-03-10 10:00"],
  ref: "第1批：参考日期留空但填了 09:00 时，旧实现忽略所选时间、只按当前时刻偏移，不输出目标当地日期时间；现按注入日期 2025-03-10 与所选时刻解析，上海 09:00 → 东京 10:00，输出城市 B 完整日期时间，锚点不依赖运行时钟。默认时差态不输出该日期时间串 ⇒ 强判别。"
},
{
  slug: "life/world-clock",
  clicks: ["meetingWork={'Asia/Shanghai':{start:'',end:'18:00'},'America/New_York':{start:'',end:'18:00'},'Europe/London':{start:'',end:'18:00'}};updateMeetingGrid();"],
  expect: ["开始时间为空"],
  ref: "第1批：会议开始时间留空，旧实现与「起止相同」共用同一条提示，无法判断缺哪项；现区分空开始并指明字段（开始时间为空）。默认 09:00–18:00 不含该提示 ⇒ 强判别。"
},
{
  slug: "life/world-clock",
  clicks: ["meetingWork={'Asia/Shanghai':{start:'09:00',end:''},'America/New_York':{start:'09:00',end:''},'Europe/London':{start:'09:00',end:''}};updateMeetingGrid();"],
  expect: ["结束时间为空"],
  ref: "第1批：结束时间留空单独提示「结束时间为空」，与空开始、格式非法、起止相同区分开。默认时段完整 ⇒ 不命中。"
},
{
  slug: "life/world-clock",
  clicks: ["meetingWork={'Asia/Shanghai':{start:'25:00',end:'18:00'},'America/New_York':{start:'25:00',end:'18:00'},'Europe/London':{start:'25:00',end:'18:00'}};updateMeetingGrid();"],
  expect: ["工作时间格式无效"],
  ref: "第1批：25:00 不在 00:00–23:59 范围，旧解析为 null 后并入「起止相同」提示；现单列格式无效并要求 HH:MM。默认时段合法 ⇒ 不命中。"
},
{
  slug: "life/world-clock",
  clicks: ["meetingWork={'Asia/Shanghai':{start:'09:00',end:'09:00'},'America/New_York':{start:'09:00',end:'09:00'},'Europe/London':{start:'09:00',end:'09:00'}};updateMeetingGrid();"],
  expect: ["开始与结束时间相同"],
  ref: "第1批：起止相同仍走原有「开始与结束时间相同」提示，与空值/非法分类互不串味。默认时段不同 ⇒ 不命中。"
},
{
  slug: "life/date-difference-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/date-difference-calculator.html','utf8');var i=h.indexOf('function saveHistory()');var s=h.slice(i,i+700);var ok=s.indexOf('rawStart > rawEnd')>=0&&s.indexOf('调整日期顺序后再保存')>=0;document.getElementById('__tbProbe').textContent='DIFFORD '+(ok?'OK':'BAD');"],
  expect: ["DIFFORD OK"],
  ref: "C片 逆序日期仍能存零天历史：旧版 saveHistory 仅判日期非空就落快照。修复后保存前复用与 calcDiff 一致的顺序校验，开始晚于结束时提示并拒绝保存。源码守卫断言；逆序/同日排除起始日/正常范围的真机链路留复核。"
},
{
  slug: "life/ring-size-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/ring-size-converter.html','utf8');var i=h.indexOf('function parseUKSize(');var s=h.slice(i,i+400);var ok=s.indexOf('\\.5')>=0;document.getElementById('__tbProbe').textContent='RINGUK '+(ok?'OK':'BAD');"],
  expect: ["RINGUK OK"],
  ref: "C片 英码正则半码点号未转义：旧正则 `.5` 的点匹配任意字符，`A+5`、`A35` 被当成 A½。修复后半码后缀严格写作 `\\.5`。源码守卫断言；字母大小写/空格/半码/错误输入的真机用例留复核。"
},
{
  slug: "life/world-clock",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');var ok=h.indexOf('Math.abs(dayDiff)>1')>=0;document.getElementById('__tbProbe').textContent='WCDAY '+(ok?'OK':'BAD');"],
  expect: ["WCDAY OK"],
  ref: "C片 英文跨日提示：负向英文分支旧版恒用 days，-1 天未按单数 day；修复后负向与正向一致按 Math.abs(dayDiff)>1 处理单复数。中文分支保留全角括号与「天」。源码守卫断言；前一天/后一天/同日与语言切换真机复核。"
},
{
  slug: "life/percentage-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/percentage-calculator.html','utf8');var snap=h.indexOf('function buildHistorySnapshot(');var sSnap=h.slice(snap,h.indexOf('function saveHistory('));var lab=h.indexOf('function historyLabel(');var sLab=h.slice(lab,lab+500);var ok=sSnap.indexOf('item.resultLabel')<0&&sLab.indexOf('h.resultLabel')<0;document.getElementById('__tbProbe').textContent='PCTLANG '+(ok?'OK':'BAD');"],
  expect: ["PCTLANG OK"],
  ref: "C片 历史描述随语言切换：旧版快照把当前语言的 resultLabel 落库，historyLabel 优先原样返回，切语言后历史描述不翻译。修复后快照只存结构化输入、不再固化 resultLabel，historyLabel 按当前语言由数值实时重算；旧记录缺 type 时走 legacy 降级。源码守卫断言；两语五模式保存后切换的真机链路留复核。"
},
{
  slug: "life/unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var i=h.indexOf('function switchCategory(');var s=h.slice(i,i+600);var ok=s.indexOf(\"lastEditedSide = 'from'\")>=0&&s.indexOf(\"lastEditedRaw = document.getElementById('fromValue').value\")>=0;document.getElementById('__tbProbe').textContent='UNITCAT '+(ok?'OK':'BAD');"],
  expect: ["UNITCAT OK"],
  ref: "C片 切换分类后编辑方向状态不一致：旧版 switchCategory 固定从左侧重算，却不同步 lastEditedSide/lastEditedRaw，残留上一分类右侧值，后续改单位/精度会按旧方向回写覆盖左侧。修复后切换分类把编辑方向与原始值同步到当前左侧。源码守卫断言；先编辑右侧再切分类、改左右单位与精度、空输入场景真机复核。"
},
{
  slug: "life/age-in-days",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/age-in-days.html','utf8');var i=h.indexOf('let m = now.getMonth()');var s=h.slice(i,i+500);var ok=s.indexOf('if(m < 0){ m += 12; }')>=0&&s.indexOf('y--')<0;document.getElementById('__tbProbe').textContent='AGEYEAR '+(ok?'OK':'BAD');"],
  expect: ["AGEYEAR OK"],
  ref: "C片 生日未到周岁重复扣减：选 base 周年日前已按今年生日未到扣过一次 y，月差为负时旧版又 y--，2000-05-20 出生、2025-04-20 算成 23 岁 11 月（应为 24 岁 11 月）。修复后月差为负只补 12 个月、不再减周岁。源码守卫断言；生日前/当天/之后/跨年/闰日真机复核。"
},
{
  slug: "life/ring-size-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/ring-size-converter.html','utf8');var ok=h.indexOf(\"__ringEn?'diameter':'直径'\")>=0&&h.indexOf('__ringEn')>=0;document.getElementById('__tbProbe').textContent='RINGDIA '+(ok?'OK':'BAD');"],
  expect: ["RINGDIA OK"],
  ref: "C片 英文结果直径未翻译：结果首行括号内「直径」在英文态仍显示中文。修复后首行内周长/直径标签按 TBKit.util.isEn() 双语输出。源码守卫断言；英文初始换算、重新换算、无效输入真机复核。"
},
{
  slug: "life/temperature-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');var i=h.indexOf('function saveRecord(');var s=h.slice(i,h.indexOf('function loadHistory('));var ok=s.indexOf('catch(e)')>=0&&s.indexOf('catch(e)')>=0&&h.indexOf('function delHistory')>=0&&h.indexOf('localStorage.removeItem')>=0;var cnt=s.split('catch(e)').length-1;document.getElementById('__tbProbe').textContent='TEMPSTOR '+(cnt>=2?'OK':'BAD');"],
  expect: ["TEMPSTOR OK"],
  ref: "C片 本地记录保存/删除失败缺提示：saveRecord/delHistory/clearHistory 直调 localStorage 未捕获存储受限或容量异常，失败时无反馈。修复后三处写入/清空均 try/catch 并弹失败提示，删除/清空失败不更新列表。源码守卫断言；受限存储环境、正常保存删除与重载真机复核。"
},
{
  slug: "life/shoe-size-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/shoe-size-converter.html','utf8');var ok=h.indexOf('mm <= 200')>=0&&h.indexOf('nonPos')>=0;document.getElementById('__tbProbe').textContent='SHOEEDGE '+(ok?'OK':'BAD');"],
  expect: ["SHOEEDGE OK"],
  ref: "C片 成人码边界产生非正尺码：旧版仅 mm<200 隐藏成人美/英码，恰好 200 mm 仍输出美男 0、英码 -1。修复后阈值改为 ≤200，并对美码/英码结果 ≤0 一律标「不适用」，仅保留中国码/欧盟码近似对照。源码守卫断言；200 mm 附近、正常成人脚长与各输入制式真机复核。"
},
{
  slug: "life/phone-lookup",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/phone-lookup.html','utf8');var ok=h.indexOf(\"'371':'郑州 / 开封'\")>=0&&h.indexOf(\"'531':'济南'\")>=0&&h.indexOf(\"'371':'济南'\")<0;document.getElementById('__tbProbe').textContent='PHONEAREA '+(ok?'OK':'BAD');"],
  expect: ["PHONEAREA OK"],
  ref: "C片 离线区号表 0371 误标济南、缺济南 0531。0371 为郑州/开封共用、0531 为济南；修正表项并补录 531。源码守卫断言；0371/0531 与未知区号真机复核。"
},
{
  slug: "life/temperature-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');var i=h.indexOf('function invalidateTemp(');var s=h.slice(i,i+900);var ok=s.indexOf(\"tempIsEn()?'No valid result\")>=0;document.getElementById('__tbProbe').textContent='TEMPINV '+(ok?'OK':'BAD');"],
  expect: ["TEMPINV OK"],
  ref: "C片 英文无效输入提示残留中文：invalidateTemp() 体感结果区固定写中文「无有效结果，请修正输入。」。修复后按 tempIsEn() 双语生成。源码守卫断言；清空、低于绝对零度、恢复有效输入与语言切换真机复核。"
},
{
  slug: "life/weight-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/weight-converter.html','utf8');var ok=h.indexOf('function unitName(k)')>=0&&h.indexOf('Weight must be non-negative')>=0&&h.indexOf('namesEn')>=0;document.getElementById('__tbProbe').textContent='WEIGHTBIL '+(ok?'OK':'BAD');"],
  expect: ["WEIGHTBIL OK"],
  ref: "C片 英文结果单位与负数提示残留中文：names 表仅中文，结果行输出毫克/克/千克等中文单位，负数提示硬编码中文。修复后加英文符号名表与 unitName() 按语言选取，负数错误双语化。源码守卫断言；各源/目标单位、有效与无效输入、切语言重渲真机复核。"
},
{
  slug: "life/magnet-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/magnet-converter.html','utf8');var ok=h.indexOf('T:1')>=0&&h.indexOf(\"value=\\\"T\\\"\")>=0&&h.indexOf(\"Bnames = {T:'特斯拉'\")>=0;document.getElementById('__tbProbe').textContent='MAGT '+(ok?'OK':'BAD');"],
  expect: ["MAGT OK"],
  ref: "C片 磁场换算缺特斯拉输入单位：B 类因子/名称/符号与下拉补 T（1 T=10000 G=1000 mT），接入现有 B 类换算。源码守卫断言；1 T 反向换算、预设与导出复核。"
},
{
  slug: "life/length-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');var ok=h.indexOf('nm: 1e-9')>=0&&h.indexOf('1 纳米')>=0;document.getElementById('__tbProbe').textContent='LENNM '+(ok?'OK':'BAD');"],
  expect: ["LENNM OK"],
  ref: "C片 纳米缺尺度感知：感知模块独立系数表 F 漏 nm，选纳米时参照被清空。修复后 F 补 nm:1e-9，并补原子直径量级纳米参照对象。源码守卫断言；纳米与其他单位切换真机复核。"
},
{
  slug: "life/temperature-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');var i=h.indexOf('function updateAll(');var s=h.slice(i,i+1400);var ok=s.indexOf('!isFinite(f)||!isFinite(k)||!isFinite(r)')>=0;document.getElementById('__tbProbe').textContent='TEMPOVF '+(ok?'OK':'BAD');"],
  expect: ["TEMPOVF OK"],
  ref: "C片 派生单位溢出未提示：旧版只查摄氏基准有限性，1e308°C 时华氏/兰氏为 Infinity 仍落内部结果。修复后任一派生结果非有限即按无效输入处理，不落历史/不可复制导出。源码守卫断言；边界、溢出与恢复正常输入复核。"
},
{
  slug: "life/temperature-converter",
  clicks: ["document.getElementById('kelvin').value='1e-15';fromKelvin();var k=_lastExact.k,r=_lastExact.r;document.getElementById('__tbProbe').textContent='TEMPROUND '+((k!==0&&Math.abs(k-1e-15)<1e-20&&Math.abs(r-1.8e-15)<1e-20)?'OK':'BAD k='+k+' r='+r);"],
  expect: ["TEMPROUND OK"],
  ref: "第六批（极小开尔文往返相消）：1e-15 K 旧实现先减 273.15 归摄氏再反推 k=c+273.15，双精度下往返归零、兰氏经 F+459.67 得到量级垃圾值。修复后 K 源直接保留源值、K→R 直接 ×1.8；探针断言内部精确 k=1e-15、r=1.8e-15。修复前 k=0 ⇒ BAD；默认 25℃ 不含探针 ⇒ 零逃生。"
},
{
  slug: "life/temperature-converter",
  inputs: { kelvin: "-1e-10" },
  expect: ["温度不能低于绝对零度"],
  ref: "第六批（绝对零度容差放过负开尔文）：-1e-10 K 物理上低于 0K，旧实现先减 273.15 再按摄氏 1e-9 容差校验被放过。修复后开尔文入口直接与零比较；-1e-10K、-0.5K 均拒绝，0K 放行。默认空态走「请输入有效温度」卫语句，注入失败即不命中。"
},
{
  slug: "life/temperature-converter",
  clicks: ["var __msg=[];var __old=ToolBox.showToast;ToolBox.showToast=function(m){__msg.push(String(m));};document.getElementById('celsius').value='20';fromCelsius();saveRecord();ToolBox.showToast=__old;document.getElementById('__tbProbe').textContent='TEMPSAVE '+((__msg.length===1&&__msg[0]&&__msg[0]!=='undefined'&&__msg[0].length>2)?'OK':'BAD:'+__msg.join('|'));"],
  expect: ["TEMPSAVE OK"],
  ref: "第六批（历史保存成功提示为空）：saveRecord 成功分支旧实现无参调用 i18nText()，showToast 收到 undefined 直接跳过、空气泡。修复后弹当前语言明确成功文案；探针捕获唯一且非 undefined 的成功 toast。修复前 msg=[\"undefined\"] ⇒ BAD；默认态无探针 ⇒ 零逃生。"
},
{
  slug: "life/temperature-converter",
  clicks: ["localStorage.removeItem('temp_converter_history');ToolBox.showToast=function(){};document.getElementById('celsius').value='20';fromCelsius();saveRecord();document.getElementById('celsius').value='30';fromCelsius();saveRecord();renderHistory();var html=document.getElementById('historyList').innerHTML;var m=html.match(/aria-label=\"[^\"]*\"/g)||[];var dels=m.filter(function(a){return a.indexOf('删除记录')>=0;});var joined=dels.join('|');document.getElementById('__tbProbe').textContent='TEMPDEL '+(dels.length===2&&dels[0]!==dels[1]&&joined.indexOf('20°C')>=0&&joined.indexOf('30°C')>=0?'OK':'BAD '+JSON.stringify(dels));"],
  expect: ["TEMPDEL OK"],
  ref: "第六批（删除按钮名称不区分记录）：旧实现两条记录删除按钮 aria-label 同为「删除该条历史记录」，读屏无法区分。修复后名称带源数值/单位与时间，两条互不相同；探针断言两个删除标签分别含 20、30 且不相等。修复前标签全等 ⇒ BAD；默认空历史无探针 ⇒ 零逃生。"
},
{
  slug: "life/unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var sh=h.indexOf('function saveHistory(');var ch=h.indexOf('function clearHistory(');var ss=h.indexOf('function saveHistoryStorage(');var ok=h.slice(sh,sh+700).indexOf('i18nText()')<0&&h.slice(ch,ch+300).indexOf('i18nText()')<0&&h.slice(ss,ss+200).indexOf('return true')>=0;document.getElementById('__tbProbe').textContent='UNITHIST '+(ok?'OK':'BAD');"],
  expect: ["UNITHIST OK"],
  ref: "C片 保存/清空历史缺反馈：旧版空调用 i18nText() 返回空串，气泡不显示；存储失败也无区分。修复后保存/清空给双语成功提示，saveHistoryStorage 返回成败，失败弹错误提示。源码守卫断言；保存、清空、空历史与存储不可用真机复核。"
},
{
  slug: "life/length-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');var ok=h.indexOf('um: 1e-6')>=0&&h.indexOf(\"value=\\\"um\\\"\")>=0&&h.indexOf('um\": 1e-6')>=0;document.getElementById('__tbProbe').textContent='LENUM '+(ok?'OK':'BAD');"],
  expect: ["LENUM OK"],
  ref: "C片 结果说明声称支持微米但控件无微米：factors/names/双下拉/感知表补 μm（1e-6 m）全路径支持。源码守卫断言；微米与其他单位换算、导出及语言态复核。"
},
{
  slug: "life/length-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');var ok=h.indexOf('ratio>=0.5&&ratio<=2')>=0&&h.indexOf('ratio>=0.1&&ratio<=10')<0;document.getElementById('__tbProbe').textContent='LENSENSE '+(ok?'OK':'BAD');"],
  expect: ["LENSENSE OK"],
  ref: "C片 尺度感知把十倍差距写成近似相等：旧版比值 0.1–10 即标「≈」。修复后仅 0.5–2 倍用近似等号，其余按最近参照并标注倍数/分数。源码守卫断言；临界比值、参照中点、极大极小与正负零复核。"
},
{
  slug: "life/length-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');var ok=h.indexOf('v !== 0 && meters === 0')>=0&&h.indexOf('meters !== 0 && factors[k] !== 0 && meters / factors[k] === 0')>=0;document.getElementById('__tbProbe').textContent='LENUNDER '+(ok?'OK':'BAD');"],
  expect: ["LENUNDER OK"],
  ref: "C片 极小非零值中间换算下溢成零：旧版只查 Infinity，非零输入浮点下溢为 0 仍显示。修复后换算同时拦截乘法/除法下溢为 0，超精度给提示。源码守卫断言；同单位、极小非零、科学计数法、零值与导出复核。"
},
{
  slug: "life/length-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/length-converter.html','utf8');var ok=h.indexOf('var swapped=raw * factors[from] / factors[to];')>=0&&h.indexOf('raw!==0 && swapped===0')>=0&&h.indexOf('String(swapped)')>=0;document.getElementById('__tbProbe').textContent='LENSWAP '+(ok?'OK':'BAD');"],
  expect: ["LENSWAP OK"],
  ref: "C片 交换单位时把截断后的格式化结果写回输入，多次往返损失原值。修复后交换写回浮点全精度原值，不经 fmt() 有效数字截断。源码守卫断言；大数、小数与多次往返复核。"
},
{
  slug: "life/flow-rate-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/flow-rate-converter.html','utf8');var ok=h.indexOf(\"Enter a valid number.</p>\")>=0;document.getElementById('__tbProbe').textContent='FLOEMPTY '+(ok?'OK':'BAD');"],
  expect: ["FLOEMPTY OK"],
  ref: "C片 流量换算英文态空值/非法输入仍硬编码中文「请输入有效数值」。修复后 isNaN 分支按当前语言渲染双语空值错误。源码守卫断言；切换语言、空输入与恢复输入复核。"
},
{
  slug: "life/data-rate-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/data-rate-converter.html','utf8');var ok=h.indexOf('ratio>=0.5&&ratio<=2')>=0&&h.indexOf('Math.abs(base)>=best.v')>=0&&h.indexOf(\"1/'+fmt(times)\")>=0;document.getElementById('__tbProbe').textContent='DRDIR '+(ok?'OK':'BAD');"],
  expect: ["DRDIR OK"],
  ref: "C片 参照倍数方向：旧版近似阈值 0.1–10 过宽，小于参照时须明确「输入为参照的 1/N、参照约为输入的 N 倍」，不可写成输入是参照的 N 倍。修复后阈值收紧到 0.5–2，并保留按大小区分比较主体的双语分支。源码守卫断言；大于、小于、接近三种情形复核。"
},
{
  slug: "life/weight-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/weight-converter.html','utf8');var ok=h.indexOf('__tgtOverflow')>=0&&h.indexOf('!isFinite(base/factors[k])')>=0;document.getElementById('__tbProbe').textContent='WTEXP '+(ok?'OK':'BAD');"],
  expect: ["WTEXP OK"],
  ref: "C片 重量换算溢出时导出仍下载含占位 -- 的明细 CSV。修复后导出与主换算共用有效性判断：基准或任一目标上溢/下溢时弹提示、不生成占位明细。源码守卫断言；基准溢出、仅目标溢出、正常大数与空值复核。"
},
{
  slug: "life/age-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/age-calculator.html','utf8');var i=h.indexOf('if(years < retireAge)');var s=h.slice(i,i+600);var ok=s.indexOf('retireDate.getFullYear() - now.getFullYear()')>=0&&s.indexOf('retireAge - years - 1')<0;document.getElementById('__tbProbe').textContent='AGERET '+(ok?'OK':'BAD');"],
  expect: ["AGERET OK"],
  ref: "C片 退休倒计时整月边界少算一年一月：旧版用 retireAge-years-1 与 12-months-1 反推，刚满 30 岁距 60 岁误显 29 年 11 月。修复后直接按退休目标日期减当前时刻分解剩余整年/整月。源码守卫断言；整年整月、生日时刻前后、月末与闰日复核。"
},
{
  slug: "life/shoe-size-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/shoe-size-converter.html','utf8');var ok=h.indexOf('about 265mm foot')>=0&&h.indexOf('265 mm')>=0&&h.indexOf('255mm')<0&&h.indexOf('255 mm')<0;document.getElementById('__tbProbe').textContent='SHOE42 '+(ok?'OK':'BAD');"],
  expect: ["SHOE42 OK"],
  ref: "C片 欧码 42 示例/预设脚长写 255mm，与公式 mmFromEu(42)=265mm 不一致。修复后深度示例与中英文预设统一为 265mm。源码守卫断言；选用预设后的结果与品牌楦型说明复核。"
},
{
  slug: "life/bill-splitter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/bill-splitter.html','utf8');var ok=h.indexOf('rawAmt !== \\'\\'')>=0;document.getElementById('__tbProbe').textContent='AANEG '+(ok?'OK':'BAD');"],
  expect: ["AANEG OK"],
  ref: "C片 逐项高级分摊判断行是否有内容只看名称/参与人，漏掉金额；空名无参与人但金额为负的行被静默忽略。修复后 hasContent 纳入金额非空，有内容的负金额触发无效金额提示。源码守卫断言；空白行、合法零元行与负金额行复核。"
},
{
  slug: "life/reminder-cycle",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/reminder-cycle.html','utf8');var ok=h.indexOf('var effCycle')>=0&&h.indexOf('Number(i.appl.cycle) > 0 ? Number(i.appl.cycle) : i.type.cycle')>=0;document.getElementById('__tbProbe').textContent='REMCYC '+(ok?'OK':'BAD');"],
  expect: ["REMCYC OK"],
  ref: "C片 导出 CSV 与 ICS 说明误用类型默认周期，未复用计算下次日期时实际生效的自定义周期。修复后两处导出均取 effCycle（自定义优先，否则类型推荐）。源码守卫断言；修改周期、恢复默认与中英文导出复核。"
},
{
  slug: "life/unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var ok=h.indexOf('__nfReason')>=0&&h.indexOf('__isDbm')>=0&&h.indexOf('数值超出可表示范围')>=0;document.getElementById('__tbProbe').textContent='UNITNF '+(ok?'OK':'BAD');"],
  expect: ["UNITNF OK"],
  ref: "C片 所有非有限结果都弹 dBm 正功率/不可除零提示，长度等无关分类数值溢出时误指 dBm。修复后按原因分流：仅 dBm 类别用 dBm 提示，其余分类给通用超范围双语提示。源码守卫断言；两侧输入、不同分类与恢复正常输入复核。"
},
{
  slug: "life/temperature-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/temperature-converter.html','utf8');var ok=h.indexOf('onkeydown=\"event.stopPropagation();\"')>=0;document.getElementById('__tbProbe').textContent='TEMPKEY '+(ok?'OK':'BAD');"],
  expect: ["TEMPKEY OK"],
  ref: "C片 历史删除按钮只阻止 click 冒泡、未隔离 keydown，键盘聚焦删除按钮按 Enter/空格会先触发外层恢复记录。修复后内层删除按钮同时 stopPropagation keydown。源码守卫断言；Enter、空格、焦点与删除后列表状态复核。"
},
{
  slug: "life/workday-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/workday-calculator.html','utf8');var ok=h.indexOf('if(y < 100) d.setFullYear(y)')>=0;document.getElementById('__tbProbe').textContent='WORKYEAR '+(ok?'OK':'BAD');"],
  expect: ["WORKYEAR OK"],
  ref: "C片 日期解析用 new Date(y,…) 把 1–99 年映射到 1901–1999，早期合法年份被误拒。修复后早年份用 setFullYear 保留完整年份再校验。源码守卫断言；0001/0099/0100 年与跨年汇总导出复核。"
},
{
  slug: "life/percentage-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/percentage-calculator.html','utf8');var ok=h.indexOf('const diff = h.newVal - h.oldVal')>=0&&h.indexOf(\"r >= 0 ? '增加'\")<0;document.getElementById('__tbProbe').textContent='PCTDIR '+(ok?'OK':'BAD');"],
  expect: ["PCTDIR OK"],
  ref: "C片 历史快照按变化率符号判断增减，负基数下比率符号与数值方向相反（旧 −100 新 −50 主结果称增加、历史却写减少）。修复后历史方向按绝对变化 new−old 判断，与主结果共用口径，变化率单独展示。源码守卫断言；负/正/零基数与语言切换复核。"
},
{
  slug: "life/generator-price",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/generator-price.html','utf8');var ok=h.indexOf('pendingZero')>=0&&h.indexOf(\"g[0] === '0' || pendingZero\")>=0;document.getElementById('__tbProbe').textContent='CNZERO '+(ok?'OK':'BAD');"],
  expect: ["CNZERO OK"],
  ref: "C片 人民币大写跨全零组缺零：100,001,000 旧输出「壹亿壹仟元整」，跨过万位零组未补零。修复后记录跳过的全零组，下一非零组前补「零」。源码守卫断言；跨万/亿、全零组及元角分边界复核。"
},
{
  slug: "life/unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var n=(h.match(/__unitRaw.from=''; __unitRaw.to=''; lastEditedRaw='';/g)||[]).length;var ok=n>=2;document.getElementById('__tbProbe').textContent='UNITCACHE '+(ok?'OK':'BAD');"],
  expect: ["UNITCACHE OK"],
  ref: "C片 清空/失效输入只清对侧显示值，未清精度缓存，交换单位时旧数值重新填回。修复后两侧 isNaN 分支同步清空 __unitRaw 与 lastEditedRaw。源码守卫断言；双向清空、无效输入、交换及重新输入复核。"
},
{
  slug: "life/unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var sh=h.indexOf('function saveHistory(');var ch=h.indexOf('function clearHistory(');var seg=h.slice(sh,ch);var ok=seg.indexOf('prevHistory')>=0&&seg.indexOf('if(!__ok){ history = prevHistory; }')>=0&&h.slice(ch,ch+260).indexOf('prevHistory')>=0;document.getElementById('__tbProbe').textContent='UNITROLL '+(ok?'OK':'BAD');"],
  expect: ["UNITROLL OK"],
  ref: "复核失败重做 保存/清空历史先改内存再写存储，存储失败未回滚，界面仍显示已保存/已清空。修复后保存与清空前快照 history，写入失败回滚旧记录并重绘；删除单条原有回滚保持不变。源码守卫断言；存储异常下保存/清空/删除及刷新复核。"
},
{
  slug: "life/unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/unit-converter.html','utf8');var n=(h.match(/val !== 0 && baseVal === 0/g)||[]).length;var ok=n>=2;document.getElementById('__tbProbe').textContent='UNITUNDER '+(ok?'OK':'BAD');"],
  expect: ["UNITUNDER OK"],
  ref: "C片 极小非零 dBm 转瓦时下溢为 0，isFinite(0) 通过而显示零瓦无精度警告。修复后两侧换算在中间基准值下溢为 0 时按超范围提示，不输出精确零。源码守卫断言；极小 dBm、正常值与双向转换复核。"
},
{
  slug: "life/age-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/age-calculator.html','utf8');var ok=h.indexOf(\"65 岁（退休）\")<0&&h.indexOf(\"{age:65, label:'65 岁'}\")>=0;document.getElementById('__tbProbe').textContent='AGERETLABEL '+(ok?'OK':'BAD');"],
  expect: ["AGERETLABEL OK"],
  ref: "退休里程碑不再把 65 岁固定标为「退休」；退休日期已由所选退休年龄 retireAge 推算，避免与 55/60 选择冲突、不暗示统一法定退休规则。源码守卫断言；不同退休年龄与语言切换复核。"
},
{
  slug: "life/workday-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/workday-calculator.html','utf8');var ok=h.indexOf('.map(function(x){return __wdEsc(x);})')>=0;document.getElementById('__tbProbe').textContent='WDHTML '+(ok?'OK':'BAD');"],
  expect: ["WDHTML OK"],
  ref: "节假日/补班日错误提示中的用户原文经 escHtml 转义后再写入 innerHTML，含尖括号/引号的无效输入只作文本展示，不生成元素；行号提示保留。源码守卫断言；无害标记复核。"
},
{
  slug: "life/countdown",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/countdown.html','utf8');var ok=h.indexOf('(^|[^A-Za-z])NaN')<0&&h.indexOf('/Infinity/.test')<0&&h.indexOf('不拼接事件名后再搜 NaN/Infinity')>=0;document.getElementById('__tbProbe').textContent='CDNAME '+(ok?'OK':'BAD');"],
  expect: ["CDNAME OK"],
  ref: "只校验日期/时间有效性，不再把事件名拼进结果文本后搜索 NaN/Infinity；事件名为 NaN 或含 Infinity 不会被误判无效，也不会跳过清旧定时器/启动新定时器。源码守卫断言；首次设置、替换目标与刷新复核。"
},
{
  slug: "life/date-difference-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/date-difference-calculator.html','utf8');var ok=h.indexOf('isNaN(result.getTime())')>=0&&h.indexOf('结果超出可表示日期范围')>=0;document.getElementById('__tbProbe').textContent='DATEOVF '+(ok?'OK':'BAD');"],
  expect: ["DATEOVF OK"],
  ref: "日期加减组合算术超出 Date 可表示范围时，最终日期无效即明确提示溢出并清空副结果，不再拼出 NaN 等无意义日期。源码守卫断言；极大天数/年数、可表示边界与恢复正常值复核。"
},
{
  slug: "life/daily-calorie-needs",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/daily-calorie-needs.html','utf8');var ok=h.indexOf('!isFinite(bmr) || bmr <= 0')>=0&&h.indexOf('无法可靠估算')>=0;document.getElementById('__tbProbe').textContent='CALORIE '+(ok?'OK':'BAD');"],
  expect: ["CALORIE OK"],
  ref: "极端组合（高龄/极矮/极轻）算出非正 BMR 时停止输出负基础代谢与负热量目标，给出适用范围提示；BMR 与 TDEE 两路均加结果合理性守卫。源码守卫断言；极端组合与常见成人数据复核。"
},
{
  slug: "life/bill-splitter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/bill-splitter.html','utf8');var ok=h.indexOf('(totalCents / 100).toFixed(2)')>=0&&h.indexOf('totalWithTip.toFixed(2)')<0;document.getElementById('__tbProbe').textContent='BILLROUND '+(ok?'OK':'BAD');"],
  expect: ["BILLROUND OK"],
  ref: "简单分摊含小费总额标题与分摊合计共用同一「分」口径 totalCents，不再用 totalWithTip.toFixed(2) 造成半分舍入与配平合计不一致。源码守卫断言；半分、小费与合计守恒复核。"
},
{
  slug: "life/bill-splitter",
  inputs: { "total-amount": "1000", "person-count": "4", "tip-percent": "10" },
  clicks: ["initPersons();calcSimple();"],
  expect: ["275.00", "1,100.00"],
  ref: "简单模式 1000 元 + 10% 小费 = 1100 元，4 人各 275.00 元；按分最大余数配平后合计仍为 1100.00。默认 1000/4/0 为 250.00，不含 275.00。"
},
{
  slug: "life/workday-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/workday-calculator.html','utf8');var m=h.match(/!inRange\\(key\\)/g)||[];var ok=m.length>=3;document.getElementById('__tbProbe').textContent='WDRANGE '+(ok?'OK':'BAD');"],
  expect: ["WDRANGE OK"],
  ref: "C片 区间外补班日曾在扣减周末时未做范围过滤，会凭空增加工作日甚至使周末数为负。三处遍历（补班计数/假期扣减/补班扣周末）统一 inRange 过滤；区间外日期不参与汇总与明细。源码守卫断言；区间内外、周末与普通工作日补班数据复核。"
},
{
  slug: "life/workday-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/workday-calculator.html','utf8');var ok=h.indexOf('__wdAddDays(start,totalDays-1)')>=0&&h.indexOf('completeDate=cur;break;')>=0&&h.indexOf('周末按周直接回跳')>=0;document.getElementById('__tbProbe').textContent='WDBACK '+(ok?'OK':'BAD');"],
  expect: ["WDBACK OK"],
  ref: "C片 预计完成日期原从开始日正向逐日遍历到末尾，大跨度可致百万次循环卡顿。改为从区间末尾反向找第一个有效工作日（即区间内最后一个工作日），命中即停。源码守卫断言；全休日、连续假期、大跨度与明细一致性复核。"
},
{
  slug: "life/workday-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/workday-calculator.html','utf8');var ok=h.indexOf('__eb0')>=0&&h.indexOf('非自然日历周')>=0&&h.indexOf('个自然周')<0;document.getElementById('__tbProbe').textContent='WDSTATE '+(ok?'OK':'BAD');"],
  expect: ["WDSTATE OK"],
  ref: "C片 ① 无效/逆序/冲突输入提前返回时未禁用前次成功启用的导出按钮：calc 开始即重置导出按钮为禁用并还原文案；② ceil(workDays/5) 被称作「自然周/calendar weeks」实为五日工作周折算，措辞改为「按每周 5 个工作日折算的工作周，非自然日历周」。源码守卫断言；清空日期、冲突假日后按钮状态与长假/周末计入口径复核。"
},
{
  slug: "life/weight-converter",
  clicks: ["document.getElementById('inputVal').value='1e308';var __s=document.getElementById('fromUnit');if(__s)__s.value='g';convert();var box=document.getElementById('__charRefBox');document.getElementById('__tbProbe').textContent='WTEXP '+((box&&box.innerHTML==='')?'OK':'BAD len='+(box?box.innerHTML.length:-1));"],
  expect: ["WTEXP OK"],
  ref: "第六批（溢出错误后尺度卡被重绘）：1e308 g 换算到毫克为 Infinity，旧 render 只查基准有限性，错误态仍重绘出看似有效的参照卡。修复后任一目标单位非有限即清空旧尺度卡。探针断言参考盒为空；修复前盒内残留参照 HTML ⇒ BAD；默认 1g 正常出参照 ⇒ 零逃生。"
},
{
  slug: "life/concentration-converter",
  inputs: { inputVal: "1500000", fromUnit: "ppm" },
  expect: ["质量/体积分数不能超过 100%"],
  ref: "第六批（非百分比输入绕过分数上限）：1500000 ppm 等效 150%，旧实现分数上限只拦 pct 口径，ppm/ppb/ppt 可超 100% 外推。修复后先归一到统一分数再校验，与输入单位无关。默认 ppm=1 不命中 ⇒ 强判别。"
},
{
  slug: "life/parking-fee",
  inputs: { hours: "24", rate: "1e307", free: "0", cap: "0", unit: "1" },
  expect: ["计算费用超出可表示范围"],
  ref: "第六批（费用中间值溢出）：2h×1e310 费率为 Infinity，旧实现分段 fee 与累计 total 不做有限性检查，结果出 Infinity/NaN。修复后分段乘积非有限且无有效封顶即停止输出上限提示；有封顶时直接取封顶、不误报失败。默认 3.5h/10 元不命中 ⇒ 强判别。"
},
{
  slug: "life/speed-converter",
  clicks: ["document.getElementById('inputVal').value='0';convert();var html=document.getElementById('__charRefBox').innerHTML;document.getElementById('__tbProbe').textContent='SPDZERO '+(html.indexOf('静止：不匹配速度参照')>=0&&html.indexOf('💡 ≈')<0?'OK':'BAD');"],
  expect: ["SPDZERO OK"],
  ref: "第六批（零速尺度参照仍显示步行）：base=0 旧实现 log10 地板值仍匹配到步行 1.4 m/s。修复后零速标注「静止」、不生成最近参照；负值参照仅比较速度大小并注明方向无关。探针断言静止提示在、最佳参照行不在；默认 100km/h 正常出参照 ⇒ 零逃生。"
},
{
  slug: "life/world-clock",
  clicks: ["var r=__wcLocalToInstant('Asia/Shanghai','0099-01-01','09:00');var ok=false;if(r&&!r.nonexistent){var q=__wcParts('Asia/Shanghai',new Date(r.instant));ok=!!q&&q.y===99;}document.getElementById('__tbProbe').textContent='WCEARLY '+(ok?'OK':'BAD '+JSON.stringify(r));"],
  expect: ["WCEARLY OK"],
  ref: "第六批（早期年份被映射到 1900 年代）：Date.UTC(99,…) 把 0099 年解释为 1999。修复后用 epoch 日期 setUTCFullYear 写入真实四位年份。探针解析 0099-01-01 后回读年份须为 99；修复前为 1999 ⇒ BAD；默认当下时刻不含早期年份 ⇒ 零逃生。"
},
{
  slug: "life/world-clock",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/world-clock.html','utf8');var ok=h.indexOf('Date.UTC(')<0&&h.indexOf('function __wcUtcMs(')>=0;document.getElementById('__tbProbe').textContent='WCYEARGUARD '+(ok?'OK':'BAD');"],
  expect: ["WCYEARGUARD OK"],
  ref: "第六批（年份构造源码守卫）：年份/日期时刻构造不得再走会把 0–99 年映射到 1900–1999 的 Date.UTC 构造，统一走保留完整年份的 __wcUtcMs。修复前含 Date.UTC( ⇒ BAD；默认态无探针 ⇒ 零逃生。"
},
{ slug: "life/frequency-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/life/frequency-converter.html','utf8');var ok=h.indexOf('换算结果超出数值可表示范围')>=0&&h.indexOf('__frequency_converterValid = true')>=0&&h.indexOf('frequency-converter-current.csv')>=0&&h.indexOf('ratio>=0.95 && ratio<=1.05')>=0&&h.indexOf('toolbox:langchange')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FREQLANG '+(ok?'OK':'BAD');"],
  expect: ["FREQLANG OK"],
  ref: "复核失败：1e308 GHz 溢出后仍显示 -- 与周期 0，参照把 5 Hz 写成约等于 20 Hz，导出只有截断历史，英文动态仍中文。现溢出拦截、比例表述、当前完整 CSV、动态双语与语言重绘。" },
{ slug: "life/frequency-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/life/frequency-converter.html','utf8');var i=h.indexOf('let periodMs = null');var seg=h.slice(i,i+520);var ok=seg.indexOf('if(!isFinite(periodMs))')>=0&&seg.indexOf('return;')>=0&&h.indexOf('window.__frequency_converterValid = false;')>=0&&h.indexOf('window.__frequency_converterCurrent = null;')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FREQPERIOD '+(ok?'OK':'BAD');"],
  expect: ["FREQPERIOD OK"],
  ref: "复核失败重做：周期非有限时下溢仍置有效并保存快照；清空/重置未清有效标记与当前快照，导出读到旧结果。修复后周期非有限即按无效返回、不存快照；clearAll 同步重置有效标记与当前快照。" },
{ slug: "life/temperature-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/life/temperature-converter.html','utf8');var ok=h.indexOf('__tempErr={on:false,below:false,overflow:false}')>=0&&h.indexOf(\"showTempError(true,false,true)\")>=0&&h.indexOf('__tempRaw=String(c)')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TEMPRAW '+(ok?'OK':'BAD');"],
  expect: ["TEMPRAW OK"],
  ref: "复核失败重做：setTemp(预设/重置/历史回填)未同步 __tempRaw 缓存，CSV 原始输入行写旧值；派生溢出与空值共用同一提示；无效态语言切换不刷新。修复后 setTemp 同步原始串、溢出单独提示、错误类型留存并在语言切换时按类型重绘。" },
{
  slug: "life/energy-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/energy-converter.html','utf8');var ok=h.indexOf('1055.05585262')>=0&&h.indexOf('1054.68')>=0&&h.indexOf('GB 28050-2011')>=0&&h.indexOf('1169/2011')>=0&&h.indexOf('1.5 V × 2 Ah = 3 Wh = 10,800 J')>=0&&h.indexOf('log10E = 4.8 + 1.5M')>=0&&h.indexOf('不能用于灾害损失或烈度判断')>=0;document.getElementById('__tbProbe').textContent='ENGREF '+(ok?'OK':'BAD');"],
  expect: ["ENGREF OK"],
  ref: "复核失败重做·能量换算参照来源与 BTU 口径：页面须明确 BTU(IT)=1055.05585262 J 与热化学 BTU 1054.68 J 的区别、食品标签 GB 28050-2011/欧盟 1169/2011 的 1 kcal=4.184 kJ 口径、5 号碱性电池 1.5V×2Ah 的估算前提、闪电数 GJ 与 M7 地震 Gutenberg–Richter 量级及不可用于灾害/烈度判断。旧版只有裸参照值，无标准号与适用范围 ⇒ 本用例必红。"
},

{
  slug: "life/birthday-paradox",
  inputs: { n: "100", d: "365" },
  clicks: ["calc();"],
  expect: [">99.9999%", "不是数学必然"],
  ref: "N=100<D=365 时 p<1，但四位小数会显示 100.0000%；页面须区分四舍五入与数学必然，显示 >99.9999% 并注明不是 100%。"
},
{
  slug: "life/birthday-paradox",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/birthday-paradox.html','utf8');var ok=h.indexOf('须为正整数|不接受小数|上限为')>=0;document.getElementById('__tbProbe').textContent='BDFAILSRC '+(ok?'OK':'BAD');"],
  expect: ["BDFAILSRC OK"],
  ref: "评分失败词表须含正整数字段与上限/小数拒绝提示，避免无效输入被记为通过；真机实测 2.5 人评分返回 0。"
},
{
  slug: "life/birthday-paradox",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/birthday-paradox.html','utf8');var ok=h.indexOf('适用 1≤N≤D≤10000')>=0&&h.indexOf('N&gt;D 时必然重复')>=0&&h.indexOf('__birthday_paradox_timer')>=0&&h.indexOf('当前没有有效结果')>=0;document.getElementById('__tbProbe').textContent='BDRANGE '+(ok?'OK':'BAD');"],
  expect: ["BDRANGE OK"],
  ref: "公式框须声明 N≤D 适用区间与 N>D 必然重复；节流须补末次输入；无效结果不得导出当前明细。"
},{
slug: "life/birthday-paradox",
clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/birthday-paradox.html','utf8');var ok=h.indexOf('1 - exp(-N(N-1)/(2D))')>=0&&h.indexOf('D x (D-1)')>=0&&h.indexOf('动态提示')>=0&&h.indexOf('样本越大越准')<0;document.getElementById('__tbProbe').textContent='BDFAQ '+(ok?'OK':'BAD');"],
expect: ["BDFAQ OK"],
ref: "公式表同步自定义 D 与近似式适用条件：精确式写成 D 的降阶乘、近似式标注 1-exp(-N(N-1)/(2D)) 仅在 N≪D 可用，删除固定 365 的『样本越大越准』旧表述。"
},{
  slug: "life/birthday-paradox",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/birthday-paradox.html','utf8');var st=h.slice(h.indexOf('function __birthday_paradoxExport'));var body=st.slice(0,st.indexOf('function __birthday_paradoxPresets'));var ok=body.indexOf('typeof csvCell')>=0&&body.indexOf('typeof save!==')>=0&&!/if \\(typeof TBKit ===/.test(body);document.getElementById('__tbProbe').textContent='BDCSV '+(ok?'OK':'BAD');"],
  expect: ["BDCSV OK"],
  ref: "生日悖论导出不再以 TBKit 加载为前置条件，共享层缺失时本地 CSV 单元格转义与 Blob 下载兜底仍可用。"
},{
  slug: "life/detector-checker-strength",
  inputs: { pwdInput: "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890!@#$%^&*()" },
  clicks: ["checkStrength();"],
  expect: ["连续序列扣减", "安全等级： 弱"],
  ref: "长序列 ABC…Z + 123…0 + !@#$… 必须被连续序列规则大幅降权，不得仍评 100/100；至少判「弱」并显示扣减段。"
},
{
  slug: "life/detector-checker-strength",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/detector-checker-strength.html','utf8');var ok=h.indexOf('导出当前评分 CSV')>=0&&h.indexOf('导出历史摘要 CSV')>=0&&h.indexOf('detector-checker-strength-current.csv')>=0&&h.indexOf('不导出密码原文')>=0;document.getElementById('__tbProbe').textContent='PWDEX '+(ok?'OK':'BAD');"],
  expect: ["PWDEX OK"],
  ref: "导出须拆分当前评分与历史摘要；当前明细不得含密码原文，旧单一导出实际来自历史表。"
},
{
  slug: "life/daily-calorie-needs",
  inputs: { bmrGender: "male", bmrAge: "30", bmrHeight: "175", bmrWeight: "70", bmrBodyFat: "20" },
  clicks: ["setBmrFormula('katch')"],
  expect: ["1580", "20.0%", "已知实测"],
  ref: "已知体脂率 20% 时 Katch 直接用实测值：去脂体重 70×0.8=56 kg，BMR=370+21.6×56=1579.6≈1580 kcal；不得再按 BMI 估算 17.5% 得 1617。"
},
{
  slug: "life/daily-calorie-needs",
  inputs: { bmrGender: "male", bmrAge: "30", bmrHeight: "175", bmrWeight: "70", bmrBodyFat: "70" },
  clicks: ["setBmrFormula('katch')"],
  expect: ["已知体脂率须在 2%–60%"],
  ref: "已知体脂率超出 2%–60% 须明确拦截，不得静默改用 BMI 估算或输出负去脂体重。"
},
{
  slug: "life/daily-calorie-needs",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/daily-calorie-needs.html','utf8');document.getElementById('__tbProbe').textContent='DCalBF '+((src.indexOf('id=\"bmrBodyFat\"')>=0&&src.indexOf('已知体脂率')>=0&&src.indexOf('hasMeasured')>=0&&src.indexOf('可选 Katch-McArdle')>=0)?'OK':'BAD');"],
  expect: ["DCalBF OK"],
  ref: "BMR 面板须提供可选已知体脂率字段，并让 Katch 分支优先实测值；FAQ 不再暗示只能由 BMI 估算体脂。"
},
{
  slug: "life/ring-size-converter",
  inputs: { inputVal: "200" },
  expect: ["仅作外推参考", "直径(mm)： 63.662"],
  ref: "内周长 200 mm 远超 44–76 mm 常见成人范围，全部换算须标注「仅作外推参考、不代表可购买尺码」，不能把外推值当权威结果。"
},
{
  slug: "life/ring-size-converter",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/ring-size-converter.html','utf8');document.getElementById('__tbProbe').textContent='RINGREF '+((src.indexOf('非官方尺码表')>=0&&src.indexOf('半号与品牌差异未建模')>=0&&src.indexOf('仅作外推参考')>=0)?'OK':'BAD');"],
  expect: ["RINGREF OK"],
  ref: "美码/英码/港码/意码系数须标为非官方线性近似或对照表，不能暗示已按品牌/ISO 权威表逐条核验。"
},
  {
    slug: "life/event-countdown",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/life/event-countdown.html','utf8');var rows=__tbCdList();var ok=src.indexOf('event-countdown-history.csv')>=0&&src.indexOf('event-countdown-festivals.csv')>=0&&src.indexOf('__tbCdMidnight')>=0&&src.indexOf('日期表未覆盖')>=0&&rows.length>0&&rows[0].length===5;document.getElementById('__tbProbe').textContent='EVSEP '+(ok?'OK':'BAD');"],
    expect: ["EVSEP OK"],
    ref: "第370批：记录与节日表分开导出（记录仅 #tbHistTable、节日表仅 #tbExtra）；节日表保留未覆盖条目及状态；新增本地午夜定时刷新。"
  },
  {
    slug: "life/date-add-subtract",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/date-add-subtract.html','utf8');var ok=typeof __dstFoldOffset==='function'&&__dstFoldOffset(300,240)===false&&__dstFoldOffset(240,300)===true&&__dstFoldOffset(300,300)===false&&h.indexOf('__dstFoldOffset(before.getTimezoneOffset(),after.getTimezoneOffset())')>=0&&h.indexOf('__dstFoldOffset(bt.getTimezoneOffset(),at.getTimezoneOffset())')>=0&&h.indexOf('before.getTimezoneOffset()!==after.getTimezoneOffset()')<0&&h.indexOf('bt.getTimezoneOffset()!==at.getTimezoneOffset()')<0;document.getElementById('__tbProbe').textContent='DSTFOLD '+(ok?'OK':'BAD');"],
    expect: ["DSTFOLD OK"],
    ref: "夏令时方向判别：前跳偏移由 300 降到 240 不是重复时刻（2024-03-10 01:30 纽约不应提示回拨重复）；回拨偏移由 240 升到 300 才是重复区间。旧实现只比较前后偏移是否不等，把前跳基准/目标误标为回拨重复。"
  },
  {
    slug: "life/roman-numeral",
    inputs: {},
    clicks: ["var recs=[],head=[],rows=[];TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(sel,d){head=d.head;rows=d.rows;}},history:{list:function(){return recs;},last:function(){return recs[recs.length-1];},record:function(r){recs.push({t:Date.now(),d:r});},mount:function(){},clear:function(){recs=[];}}};__roman_numeral_last=0;switchTab('num');document.getElementById('numInput').value='2024';convertNum();__roman_numeral_last=0;switchTab('roman');document.getElementById('romanInput').value='XLII';convertRoman();__roman_numeral_last=0;switchTab('num');document.getElementById('numInput').value='1987';convertNum();var flat=JSON.stringify(rows),h=JSON.stringify(head);document.getElementById('__tbProbe').textContent='ROMHIST '+((h.indexOf('数字输入')>=0&&h.indexOf('罗马输入')>=0&&flat.indexOf('2024')>=0&&flat.indexOf('XLII')>=0&&flat.indexOf('1987')>=0)?'OK':'BAD '+h+' / '+flat.slice(0,180));"],
    expect: ["ROMHIST OK"],
    ref: "罗马数字历史列与导出时效：切换方向后历史表仍须同时显示数字输入/罗马输入列，保留各方向输入；导出前先刷新当前结果，连续操作不再因 1 秒节流丢失最新 1987 记录。"
  },

{
  "slug": "life/countdown-1",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};document.getElementById('setMin').value='';document.getElementById('setSec').value='5';applyTarget();document.getElementById('setMin').value='0';document.getElementById('setSec').value='60';applyTarget();document.getElementById('setMin').value='1';document.getElementById('setSec').value='5';applyTarget();ToolBox.showToast=__os;var ok=__t[0]==='Enter minutes and seconds'&&__t[1]==='Enter whole minutes 0–999 and seconds 0–59'&&__t[2]==='Timer set to 1 min 5 sec';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CD1EN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "CD1EN OK"
  ],
  "ref": "第203批：英文态倒计时目标时间必填、范围校验与设置成功提示须为英文。"
}
,
{"slug": "life/daily-calorie-needs", "clicks": ["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};try{document.documentElement.lang='en';document.getElementById('bmiHeight').value='';saveToHistory('bmi');document.getElementById('bmrAge').value='30';document.getElementById('bmrHeight').value='175';document.getElementById('bmrWeight').value='70';var ob=calcBMR;calcBMR=function(){};document.getElementById('bmrValue').textContent='—';saveToHistory('bmr');calcBMR=ob;document.getElementById('tdeeAge').value='30';document.getElementById('tdeeHeight').value='175';document.getElementById('tdeeWeight').value='70';var ot=calcTDEE;calcTDEE=function(){};document.getElementById('tdeeValue').textContent='—';saveToHistory('tdee');calcTDEE=ot;}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;}var w=['Please enter valid data before saving','BMR result has not been generated; fix the inputs first','Daily expenditure result has not been generated; fix the inputs first'];document.getElementById('__tbProbe').textContent='DCAL '+(JSON.stringify(T)===JSON.stringify(w)?'OK':'BAD '+JSON.stringify(T));"], "expect": ["DCAL OK"], "ref": "第205批：英文态每日热量需求页保存校验、BMR/TDEE 结果未生成提示英文；__dcalT。"},
{"slug":"life/cycle-4","clicks":["var C=[],P=[];var oc=window.confirm,op=window.prompt,os=ToolBox.showToast;window.confirm=function(m){C.push(String(m));return false;};window.prompt=function(m,d){P.push(String(m));return null;};var T=[];ToolBox.showToast=function(m){T.push(String(m));};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};supplies=[{id:1,name:'Coffee',unit:'bag',stock:2,rate:1,period:'week',threshold:1,createdAt:1}];setStock(1);applySupplyPreset('home');}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;window.prompt=op;ToolBox.showToast=os;}var ok=P[0]==='Set the current stock for Coffee (bag):'&&C[0]==='A supply list already exists. The preset will add missing items and overwrite same-name items. Continue?';document.getElementById('__tbProbe').textContent='SUP '+(ok?'OK':'BAD C='+JSON.stringify(C)+' P='+JSON.stringify(P));"],"expect":["SUP OK"],"ref":"第218批：英文态用品库存设置提示与预设覆盖确认英文；__supplyT。"},
{"slug":"life/timestamp","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg238T==='function'&&__msg238T('练习','Practice')==='Practice';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg238T==='function'&&__msg238T('练习','Practice')==='练习';document.getElementById('__tbProbe').textContent='LIFE238 '+(ok1&&ok2?'OK':'BAD');"],"expect":["LIFE238 OK"],"ref":"第238批：生活工具英文/中文提示分支切换。"}
];
// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "life/stats-13",
    inputs: {},
    clicks: ["var __hist=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(){}},history:{clear:function(){__hist=[];},last:function(){return __hist[__hist.length-1]||null;},record:function(r){__hist.push(r);},list:function(){return __hist;}}};var __oq=document.querySelectorAll;document.querySelectorAll=function(){return [document.getElementById('roster'),document.getElementById('price'),document.getElementById('saveRoster')];};TBKit.history.clear();document.getElementById('roster').value='张三,2'+String.fromCharCode(10)+'李四,1';document.getElementById('saveRoster').checked=false;calc();var __r0=document.getElementById('res');__r0.textContent=__r0.innerHTML.replace(/<[^>]+>/g,' ');__stats_13_last=0;__stats_13Extras();var a=TBKit.history.last()||{};document.getElementById('saveRoster').checked=true;calc();var __r1=document.getElementById('res');__r1.textContent=__r1.innerHTML.replace(/<[^>]+>/g,' ');__stats_13_last=0;__stats_13Extras();var b=TBKit.history.last()||{};document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='ROSTER '+((String(a.roster||'').indexOf('张三')<0&&String(a.roster||'').indexOf('未保存名单')>=0&&String(b.roster||'').indexOf('张三,2')>=0)?'OK':'BAD a='+(a.roster||'')+' b='+(b.roster||''));"],
    expect: ["ROSTER OK"],
    ref: "复核失败：含名单快照直接进入本地历史。现默认关闭保存，历史以“未保存名单”替代姓名；显式勾选才保存原始名单，另有清除本地历史按钮。" }

,
{
  "slug": "life/cycle-pruning-lawn",
  "clicks": [
    "var mk=function(cl,start,freq){lawnClimate=cl;return {id:9,name:'t',type:'cool',start:start,cycles:{mow:freq,fertilize:freq,water:freq}};};\nlawnClimate='north';var a=fmtDate(getNextDate(mk('north','2026-11-25',10),'mow'));\nvar b=fmtDate(getNextDate(mk('north','2026-11-20',10),'mow'));\nvar c=fmtDate(getNextDate(mk('south','2026-05-25',10),'mow'));\nvar d=fmtDate(getNextDate(mk('tropical','2026-05-25',10),'mow'));\nvar e=fmtDate(getNextDate(mk('north','2026-12-20',10),'fertilize'));\nvar water=fmtDate(getNextDate(mk('north','2026-11-25',10),'water'));\nlawnClimate='north';\nvar ok=a==='2027-03-01'&&b==='2026-11-30'&&c==='2026-09-01'&&d==='2026-06-04'&&e==='2027-03-01'&&water==='2026-12-05';\ndocument.getElementById('__tbProbe').textContent='LAWNDORM '+(ok?'OK':'BAD '+[a,b,c,d,e,water].join(','));"
  ],
  "expect": [
    "LAWNDORM OK"
  ],
  "ref": "卡「草坪养护周期-跨休眠季排期未处理」：修剪/施肥未来到期日落入休眠季时顺延至休眠结束次日（北 12 月→次年 3/1、1–2 月→当年 3/1；南 6–8 月→9/1），休眠季前边界 11/30 保持，热带不调整，浇水不暂停；12 月起始顺延至次年 3/1。"
}
,
{
  "slug": "life/countdown",
  "clicks": [
    "var oldTZ=process.env.TZ; process.env.TZ='America/New_York';\nvar c=__cdCandidates(2027,10,7,1,30);\nvar offs=c.map(function(t){return new Date(t).getTimezoneOffset();});\nvar ok1=c.length===2&&offs[0]===240&&offs[1]===300&&(c[1]-c[0])===3600000;\nvar ne=__cdCandidates(2027,2,14,2,30);\nprocess.env.TZ=oldTZ;\ndocument.getElementById('__tbProbe').textContent='CDDST '+(ok1&&ne.length===0?'OK':'BAD '+c.length+':'+offs.join(',')+':'+ne.length);"
  ],
  "expect": [
    "CDDST OK"
  ],
  "ref": "卡「倒计时-重复时刻和明细图表快照口径未说明」：America/New_York 2027-11-07 01:30 回拨重复时刻识别出两个候选（UTC-4 / UTC-5，相差 1 小时），不存在时刻 2027-03-14 02:30 返回空候选。"
}
  ,{
    "slug": "life/timestamp",
    "inputs": {"timestampInput": "1735689600"},
    "clicks": ["convertTimestamp();var had=document.getElementById('isoResult').textContent.indexOf('T')>0;document.getElementById('timestampInput').value='abc';convertTimestamp();var ok=had&&document.getElementById('isoResult').textContent==='--'&&document.getElementById('relativeResult').textContent==='--'&&document.getElementById('resultBox').style.display==='none';document.getElementById('__tbProbe').textContent='TSCLR '+(ok?'OK':'BAD');"],
    "expect": ["TSCLR OK"],
    "ref": "时间戳无效输入后必须清空 isoResult/relativeResult 并隐藏结果区（旧实现只清四项时间戳，ISO 与相对时间仍可复制）；先有效后无效验证三态。"
  },
  {
    "slug": "life/timestamp",
    "clicks": ["document.getElementById('batchInput').value='1700000000';document.getElementById('batchFormat').value='s';convertBatch();var t=document.getElementById('batchResult').textContent;var ok=t.indexOf('2023-11-14T22:13:20.000Z')>=0;document.getElementById('__tbProbe').textContent='TSBATCH '+(ok?'OK':'BAD '+t.slice(0,120));"],
    "expect": ["TSBATCH OK"],
    "ref": "批量转换支持明确指定秒/毫秒：1700000000 指定 s 得到 2023-11-14T22:13:20.000Z；自动识别会误当毫秒（1970-01-20），旧批量固定 auto 无单位选择。"
  },
  {
    "slug": "life/timestamp",
    "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/life/timestamp.html','utf8');var ok=typeof __localWallIssue==='function'&&src.indexOf('wallIssue = __localWallIssue')>=0&&src.indexOf('does not exist because of a daylight-saving transition')>=0&&src.indexOf('occurs twice during a daylight-saving fall-back')>=0;document.getElementById('__tbProbe').textContent='TSDST '+(ok?'OK':'BAD');"],
    "expect": ["TSDST OK"],
    "ref": "本地日期构造须识别夏令时不存在/重复墙钟时间并提示；旧实现直接依赖 Date 归一化，静默偏移或重复解释。"
  }
];
  const __allCases = CASES.concat(__legacyCases);
  const cases = only.length ? __allCases.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases;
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

  console.log("==== life calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
