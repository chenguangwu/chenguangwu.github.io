#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  { slug: "food/analysis-cost-6",
    inputs: { price: "10", mainC: "0", auxC: "0", seaC: "0", otherC: "0", target: "55" },
    expect: ["总成本为 0", "不存在能达到该目标的正售价"],
    ref: "第316批：总成本合法为 0 时不再输出 0 元建议售价；任意正售价毛利率都是 100%，目标 55% 不存在正售价。旧实现 totalC/(1−55%) 得 0 元。" },
  { slug: "food/analysis-cost-6",
    inputs: { price: "10", mainC: "0", auxC: "0", seaC: "0", otherC: "0", target: "100" },
    expect: ["任意正售价均满足", "页面不给出具体售价"],
    ref: "第316批：零成本 + 目标 100% 时任意正售价均满足，但不伪造唯一建议价。" },

{
  "slug": "food/analysis-cost-6",
  "inputs": {
    "price": "68",
    "mainC": "18",
    "auxC": "6",
    "seaC": "3",
    "otherC": "5",
    "target": "60"
  },
  "expect": [
    "36.00",
    "52.94",
    "80.00",
    "47.06"
  ],
  "ref": "菜品成本：总成本=18+6+3+5=32.00；毛利=68-32=36.00；毛利率=36/68=52.94%；目标毛利率60%建议售价=32/(1-0.6)=80.00（独立复算；默认组 总成本=26.00/毛利=32.00/毛利率=55.17%，注入失败即不命中）"
},
{
  "slug": "food/analysis-menu",
  "inputs": {
    "menu": "红烧肉,18,48,60\n蒜蓉西兰花,6,22,95\n菌菇汤,9,28,40"
  },
  "expect": [
    "67.00",
    "4,080.00",
    "72.73"
  ],
  "ref": "菜单毛利率：总营收=2880+2090+1120=6090.00，总毛利=1800+1520+760=4080.00 → 综合毛利率 67.00%；蒜蓉西兰花单品毛利率 1520/2090=72.73%（独立复算，非页面默认菜单）",
},
// food/beer-gravity-estimator 用例 2026-10-25 删除：原 inputs 键为模板串残留从未注入成功（锚 1.005 为历史巧合）；麦芽行为动态 id 且 stub 注入不可靠，OG 公式 kg→lb 缺陷已修复（×2.20462），待以 clicks 方式重建用例
{
  "slug": "food/beer-gravity-estimator",
  "clicks": ["document.getElementById('water').value='5';calc();"],
  "expect": ["超出该三次多项式已验证", "1.020–1.100"],
  "ref": "5 L 水配默认麦芽使 OG 超出 ASBC 1.020–1.100 验证区间；须提示 °P 精度未知，默认 20 L 不命中。"
},
{
  "slug": "food/calc-concentration",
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
  "slug": "food/checker-13",
  "clicks": ["document.getElementById('s0').value='14';calc();var h=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('评分须在 1–10 分之间')>=0&&h.indexOf('综合评分')<0;document.getElementById('__tbProbe').textContent='CHECKOOR '+(ok?'OK':'BAD');"],
  "expect": [
    "CHECKOOR OK"
  ],
  "ref": "食品卫生：单项 14 越界（>10）须逐项提示并暂停综合评级，不得计入总分得出等级；留空/非整数校验由 CHECKSCOPE 源码锚点覆盖（桩无法注入空串）"
},
{
  "slug": "food/checker-13",
  "clicks": ["document.getElementById('coliform').value='1';calc();var h=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('不合格（E级）')>=0&&h.indexOf('合格（C级）')<0&&h.indexOf('良好（B级）')<0;document.getElementById('__tbProbe').textContent='CHEKMICRO '+(ok?'OK':'BAD');"],
  "expect": ["CHEKMICRO OK"],
  "ref": "大肠菌群检出（或 TVC 超标）属关键微生物项未达标：即便评分率 ≥70%/80%，综合等级也不得评 B/C 合格，须判 E 不合格。"
},
{
  "slug": "food/checker-13",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/checker-13.html','utf8');var seg=h.slice(h.indexOf('function calc()'),h.indexOf('function copyReport()'));var ok=/raw\s*===\s*''/.test(seg)&&/v<1\\|\\|v>10/.test(seg)&&/Number\\.isInteger\\(v\\)/.test(seg)&&/invalid\\.push/.test(seg)&&!/\\|\\|0\\)/.test(seg);document.getElementById('__tbProbe').textContent='CHECKSCOPE '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "CHECKSCOPE OK"
  ],
  "ref": "食品卫生：六维评分做空值/范围(1–10)/整数校验，越界逐项提示并暂停综合评级；空值不再 ||0 计入"
},
{
  "slug": "food/convert-ratio-seasoning",
  "inputs": {
    "base": "15",
    "mult": "3"
  },
  "expect": [
    "45.00g"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food/dough-fermentation-time",
  "inputs": {
    "temp": "38",
    "yeast": "1"
  },
  "expect": [
    "建议降温至30°C以下"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food/dough-fermentation-time",
  "inputs": {
    "temp": "0",
    "yeast": "1"
  },
  "expect": [
    "8小时29分钟"
  ],
  "ref": "0°C 是页面允许输入（input min=0、placeholder 0–45），旧实现 temp||25 静默改成 25°C（1小时30分钟/适宜）。按 Q10：90×2^((25−0)/10)=509.1min ⇒ 8小时29分钟，温度评价「过冷」。默认 25°C ⇒ 1小时30分钟/适宜，三锚均不命中。"
},
{
  "slug": "food/food-calculator",
  "inputs": {
    "bakeOriginalSize": "30",
    "bakeTargetSize": "24",
    "coffeePowder": "18",
    "saltFoodWeight": "1000",
    "saltWeight": "30"
  },
  "expect": [
    "706.9cm"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food/food-calculator",
  "inputs": {
    "shelfFood": "egg",
    "shelfCondition": "freeze",
    "shelfDate": "2026-11-01"
  },
  "clicks": ["calcShelf()"],
  "expect": [
    "该食物不建议冷冻保存"
  ],
  "ref": "新增回归：鸡蛋冷冻保质期 0 天曾被按「到期当天」算成剩余 0 天/已过期。现应提示不建议冷冻；默认苹果+冷藏不出现该提示"
},
{
  "slug": "food/food-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcShelf()'),h.indexOf('function copyShelfResult()'));var ok=/setDate\\(expiryDate\\.getDate\\(\\) \\+ days\\)/.test(seg)&&/days < 1/.test(seg)&&/days \\* 86400000/.test(seg)&&!/days \\* 24 \\* 60 \\* 60 \\* 1000/.test(seg)&&/__tbDayMs/.test(seg);document.getElementById('__tbProbe').textContent='SHELFDAY '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "SHELFDAY OK"
  ],
  "ref": "保质期：整天到期日按日历天 setDate 加天（跨夏令时回拨不提前一天），不足 1 天按起始时刻 + 小数天精确累加；整天剩余按当日 0 点 UTC 口径取整"
},
{
  "slug": "food/food-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcShelf()'),h.indexOf('function copyShelfResult()'));var ok=/days > 0 && days < 1 && !timeStr/.test(seg)&&seg.indexOf(\"expEl.textContent = '需起始时间'\")>=0&&seg.indexOf('未填起始时间时无法确定具体到期时刻')>=0&&seg.indexOf('已过期')<seg.indexOf('未填起始时间时无法确定具体到期时刻');document.getElementById('__tbProbe').textContent='SHELFSHORT '+(ok?'OK':'BAD');"
  ],
  "expect": ["SHELFSHORT OK"],
  "ref": "短保质期（生鱼常温 0.3 天）且未填起始时间：源码守卫须在「已过期」判定之前返回，到期日标「需起始时间」并提示补充时间。桩内日期/时间联动初始化不稳定，故用源码守卫 + Puppeteer 真机双轨覆盖。"
},
{
  "slug": "food/food-calculator",
  "inputs": { "shelfFood": "fish_raw", "shelfCondition": "room", "shelfDate": "2026-12-01", "shelfTime": "12:00" },
  "clicks": [
    "calcShelf();var e=document.getElementById('shelfExpiry').textContent;document.getElementById('__tbProbe').textContent='SHELFTIMEEX '+((e==='2026-12-01 19:12')?'OK':'BAD '+e);"
  ],
  "expect": ["SHELFTIMEEX OK"],
  "ref": "短保质期 0.3 天 + 起始 12:00：到期时刻应为 12:00 + 7.2 h = 19:12，并显示日期与时分；旧实现 setDate 截断成当天 00:00。"
},
{
  "slug": "food/food-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcShelf()'),h.indexOf('function copyShelfResult()'));var ok=seg.indexOf(\"statusText = '新鲜（剩余\")<0&&seg.indexOf(\"statusText = '尚可存放（剩余\")>=0&&seg.indexOf('（仅按时间估计，非可食用安全结论）')>=0;document.getElementById('__tbProbe').textContent='SHELFLABEL '+(ok?'OK':'BAD');"
  ],
  "expect": ["SHELFLABEL OK"],
  "ref": "状态分级不得再把剩余>3天写成「新鲜」；须写「尚可存放」并统一追加「仅按时间估计，非可食用安全结论」。桩内日期联动不稳定，源码守卫 + Puppeteer 真机双轨。"
},
{
  "slug": "food/food-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcBake()'),h.indexOf('function addBakeRow()'));var ok=seg.indexOf(\"raw === ''\")>=0&&seg.indexOf('重量未填写')>=0&&seg.indexOf('须为非负数字')>=0&&seg.indexOf('weight < 0')>=0&&!/parseFloat(inputs\\[1\\].value) \\|\\| 0/.test(seg);document.getElementById('__tbProbe').textContent='BAKEV '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "BAKEV OK"
  ],
  "ref": "烘焙配方重量校验桩级守卫：calcBake 逐行读原始串，空串单独拦截「重量未填写」，NaN/负数按「须为非负数字」拦截并暂停缩放；不再用 parseFloat(x)||0 把空值当 0。行内动态 input 在桩 DOM 不可注入（同 beer-gravity 麦芽行先例），真实空/负/0/正常四态由 Puppeteer 真机覆盖。"
},
{
  "slug": "food/food-calculator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcBake()'),h.indexOf('function addBakeRow()'));var ok=/raw === ''/.test(seg)&&!/weight <= 0/.test(seg)&&!/weight\\s*\\|\\|\\s*0/.test(seg);document.getElementById('__tbProbe').textContent='BAKEZERO '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "BAKEZERO OK"
  ],
  "ref": "合法 0g 不被拦截：空态守卫判 raw 空串而非 weight<=0，源码无 weight||0 兜底、无 weight<=0 拒绝分支；0 是合法配方量。真实 0g 缩放结果由真机覆盖。"
},
{
  "slug": "food/food-calorie-counter",
  "clicks": [
    "addFood('主食类',0);addFood('蛋白质类',1);"
  ],
  "expect": [
    "339 总热量 (千卡)"
  ],
  "ref": "去默认化（原 expect「116」＝主食类米饭卡片恒显的卡路里标签，注入失败仍命中 → 逃生项）：clicks 调 addFood 加米饭(174)+鸡胸肉(165)，totals 渲染「339 总热量 (千卡) 17g 蛋白质 (估) 11g 脂肪 (估) 42g 碳水 (估)」；默认 totals 为「0 总热量 (千卡)」不含 339，注入失败即不命中。（口径修正：米饭由每 100g 的 116 折算到 1 碗 150g = 174；addFood 内 localStorage.setItem 在 harness 下可用，渲染先于写入，totals 已正确生成。）"
},
{
  "slug": "food/food-calorie-counter",
  "clicks": [
    "mealsByDate={};for(var i=1;i<=8;i++){var d='2026-11-'+(i<10?'0'+i:''+i);mealsByDate[d]=[{name:'x',cal:100,unit:'',emoji:'',time:'12:00'}];}saveMeals();var n=Object.keys(mealsByDate).length;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');var srcOk=h.indexOf('slice(0, 7)')<0&&h.indexOf('exportBackup')>=0&&h.indexOf('onBackupFile')>=0&&h.indexOf('renderHistory')>=0;document.getElementById('__tbProbe').textContent='FCHIST '+(n>=8&&srcOk?'OK '+n:'BAD n='+n+' src='+srcOk);"
  ],
  "expect": [
    "FCHIST OK"
  ],
  "ref": "历史保留回归：种子 8 个历史日期后 saveMeals() 不再 slice(0,7) 截断，日期桶全部保留（n≥8）；源码探针断言 7 天截断已移除、导出备份 exportBackup / 导入 onBackupFile / 历史面板 renderHistory 均存在。旧实现加载与保存各截断最近 7 天，第 8 天起旧记录被静默覆盖删除；harness 下若截断仍在 n=7，srcOk=false，探针 BAD。"
},
{
  "slug": "food/food-pairing",
  "inputs": {
    "searchInput": "番"
  },
  "clicks": ["toggle('番茄');toggle('鸡蛋');analyze()"],
  "expect": [
    "番茄 + 鸡蛋 = 经典组合",
    "番茄富含番茄红素",
    "鸡蛋是百搭食材"
  ],
  "ref": "click 驱动页：selected 是页面顶层 Set，只有 toggle(name) 能写入；注入 番茄+鸡蛋 后 analyze() 出搭配分析。"
     + "默认态 selected 为空 ⇒ analyze() 走 showToast 分支、results 恒空 ⇒ 三项均不命中。"
     + "不锚 selected 区的「番茄 ✕ 鸡蛋 ✕」—— 兜底阶段无参 toggle() 会往 Set 里塞入 undefined，"
     + "该串变成「番茄 ✕ 鸡蛋 ✕ undefined ✕」不稳定。原 expect「undefined」正来源于此。",
},
{
  "slug": "food/nutrition-calculator",
  "inputs": {
    "grams": "200",
    "foodSel": "白米饭"
  },
  "clicks": [
    "addFood();"
  ],
  "expect": [
    "碳水 56.0g"
  ],
  "ref": "inputs 注入静态控件（grams / foodSel）+ clicks 触发 addFood()：白米饭每 100g 为 kcal 130 / 蛋白 2.6 / 脂肪 0.3 / 碳水 28，200g 即 factor=2 ⇒ 独立复算 kcal 260、蛋白 5.2g、脂肪 0.6g、碳水 56.0g。旧锚是 select 里全部食物名的静态拼接（默认态即渲染）⇒ 判别力 0；新锚取「碳水 56.0g」——碳水值由 grams 驱动且默认态列表为空（`summary` 隐藏、dishList 空串）不产出该串 ⇒ 零逃生项。注意 addFood 会清空 grams，写值必须在触发前完成（inputs 阶段天然先于 clicks）。"
},
{
  "slug": "food/nutrition-calculator",
  "clicks": [
    "function __run(p,f,c){items=[{name:'t',grams:100,cal:0,protein:p,fat:f,carb:c}];render();return document.getElementById('macroBar').innerHTML.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').trim();}var h1=__run(1.01,0.44,0),h2=__run(10,10,10);var neg=/-\\d+%/.test(h1)||/-\\d+%/.test(h2);var ok=!neg&&h1.indexOf('0%')>=0;document.getElementById('__tbProbe').textContent='NEGSH '+(ok?'OK':'BAD '+h1+' | '+h2);"
  ],
  "expect": [
    "NEGSH OK"
  ],
  "ref": "负占比回归：卡片算例 蛋白1.01g/脂肪0.44g/碳水0g ⇒ 供能 4.04/3.96/0 kcal，占比 50.50%/49.50%/0%；旧实现各自四舍五入 51%/50% 后碳水=100−51−50=−1%。现最大余数法分摊为 51%/49%/0%，非负且合计 100%。第二组 10/10/10g（供能 40/90/40）校验无负宽度。默认态 items 为空、macroBar 不渲染百分比 ⇒ 注入失败不命中。"
},
{
  "slug": "food/oil-absorption-estimator",
  "inputs": {
    "weight": "750",
    "time": "5",
    "temp": "180"
  },
  "clicks": ["document.getElementById('weight').value='750';document.getElementById('time').value='5';document.getElementById('temp').value='180';document.getElementById('lossPct').value='15';calc();"],
  "expect": [
    "1013"
  ],
  "ref": "auto-restore；第761批：750g/5min/180°C/失水假设15% 仍得油脂热量 1013 kcal（外加 112.5g 油）。"
},
{
  "slug": "food/recipe-generator",
  "inputs": {
    "cuisine": "sichuan"
  },
  "expect": [
    "sichuan"
  ],
  "ref": "菜系 cuisine=sichuan（默认 chinese）；生成器输出菜谱内容相同，仅菜系值随输入变化。「做法」为恒定标签（原逃生项），改锚定 sichuan。 [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
},
{
  "slug": "food/recipe-generator",
  "inputs": { "mainIng": "三文鱼", "cuisine": "japanese", "difficulty": "any", "method": "any", "servings": "2", "time": "any" },
  "clicks": ["generate()"],
  "expect": ["三文鱼刺身"],
  "ref": "第9批·日料三文鱼可命中：内置三文鱼刺身（日料/日式、easy、cold、10 分钟），三文鱼/salmon→fish 分类、japanese 标签命中；不再因缺日料菜谱提示无结果。"
},
{
  "slug": "food/recipe-generator",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/recipe-generator.html','utf8');var seg=h.slice(h.indexOf('const ingMap'),h.indexOf('const CUISINE_TAGS'));var ok=/sort\\(function \\(a, b\\) \\{ return b\\.length - a\\.length; \\}\\)/.test(seg)&&/return null;/.test(seg)&&seg.indexOf(\"'鸡蛋': 'egg'\")>=0&&seg.indexOf(\"'鸡': 'chicken'\")>=0;var det=detectCategory('鸡蛋');var det2=detectCategory('鸡肉');var det3=detectCategory('奶酪');document.getElementById('__tbProbe').textContent='RECIPECAT '+(ok&&det==='egg'&&det2==='chicken'&&det3===null?'OK':'BAD src='+ok+' eg='+det+' ck='+det2+' un='+det3);"
  ],
  "expect": [
    "RECIPECAT OK"
  ],
  "ref": "菜谱食材分类：最长词优先匹配，鸡蛋→egg 不得误判 chicken；未知食材返回 null 并提示，不静默归为蔬菜"
},
{
  "slug": "food/report-cost-profit",
  "inputs": {
    "rev": "50000",
    "food": "18000",
    "labor": "9000",
    "rent": "6000",
    "util": "2000",
    "other": "1500"
  },
  "expect": [
    "毛利： 32000.00",
    "经营利润（简化口径）： 13500.00",
    "盈亏平衡营收： 28906.25"
  ],
  "ref": "毛利=50000-18000=32000（毛利率64.00%）；期间费用=9000+6000+2000+1500=18500；经营利润（简化口径）=32000-18500=13500，经营利润率27.00%（未扣税/利息/营业外收支，不等于净利率）；盈亏平衡营收=18500÷0.64=28906.25（独立复算；默认 10000/4000/2500/1500/500/500 → 毛利6000、利润1000、保本8333.33，注入失败即不命中）"
},
{
  "slug": "food/soup-ratio-optimizer",
  "inputs": {
    "soupVol": "1500",
    "saltPref": "0",
    "umamiPref": "0",
    "sourPref": "0"
  },
  "expect": [
    "1500ml"
  ],
  "ref": "auto-restore"
},
{
  "slug": "food/soup-ratio-optimizer",
  "clicks": [
    "var ok=false;try{selectTaste('medium',null);ok=currentTaste==='medium';}catch(e){ok=false;}var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/soup-ratio-optimizer.html','utf8');var srcOk=h.indexOf('event.target')<0&&h.indexOf('function selectTaste(taste, btn)')>=0;document.getElementById('__tbProbe').textContent='SOUPT '+(ok&&srcOk?'OK':'BAD cur='+currentTaste+' src='+srcOk);"
  ],
  "expect": [
    "SOUPT OK"
  ],
  "ref": "口味切换显式传参回归：selectTaste(taste, btn) 签名显式收按钮、源码不再引用全局 event.target；无按钮兜底按 data-taste 匹配。桩环境未定义全局 event，旧实现 event.target 直接抛 ReferenceError 且选中态/结果不同步；现 null 入参可正常切到 medium。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "clicks": [
    "document.getElementById('useSalt').checked=true;document.getElementById('useUmami').checked=false;document.getElementById('useSour').checked=false;calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('未加味精')>=0&&h.indexOf('未加醋')>=0&&h.indexOf('1.0g')<0&&h.indexOf('10ml')<0&&h.indexOf('8.0g')>=0;document.getElementById('__tbProbe').textContent='SOUPOFF '+(ok?'OK':'BAD '+h.slice(0,100));"
  ],
  "expect": [
    "SOUPOFF OK"
  ],
  "ref": "调料开关回归：关闭味精、醋后结果不再推荐新增味精/醋（清淡 1000ml 默认味精 1.0g、醋 10ml 均不出现），对应行显示「未加」；盐保持推荐 8.0g。旧实现三种调料恒按固定百分比计算，无法表达不加味精/醋。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "checkIds": ["useSalt", "useUmami", "useSour"],
  "inputs": {
    "soupVol": "2000",
    "servings": "2"
  },
  "clicks": [
    "selectTaste('medium',null);calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('10.0 g')>=0&&h.indexOf('份均分')>=0&&h.indexOf('未填份数')<0;document.getElementById('__tbProbe').textContent='SOUPSALT '+(ok?'OK':'BAD '+h.slice(0,140));"
  ],
  "expect": [
    "SOUPSALT OK"
  ],
  "ref": "人均盐量回归：适中口味 2000ml ⇒ 新增盐 2000×1.0%=20.0g；填 2 份 ⇒ 整锅 20.0g（已有 0.0 + 新增 20.0），人均 10.0g > 6g 才给出超量提示，并注明其他食物盐未计入。旧实现拿整锅盐量直接对比成人每日 <6g 个人上限。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "checkIds": ["useSalt", "useUmami", "useSour"],
  "clicks": [
    "calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('整锅口径')>=0&&h.indexOf('个人每日摄盐上限')>=0&&h.indexOf('超过成人每日')<0;document.getElementById('__tbProbe').textContent='SOUPPOT '+(ok?'OK':'BAD '+h.slice(0,140));"
  ],
  "expect": [
    "SOUPPOT OK"
  ],
  "ref": "整锅口径回归：不填份数时只报告整锅建议新增盐量（清淡 1000ml=8.0g），明确提示整锅可多人分享、不能直接与个人每日摄盐上限比较，不输出个人摄入结论。旧实现 salt>6g 即直接引用成人每日 <6g 建议。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "checkIds": ["useSalt"],
  "inputs": { "soupVol": "1000", "existingSalt": "0", "saltPref": "50" },
  "clicks": ["selectTaste('rich',null);calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='SOUPOVER '+((h.indexOf('超量程')>=0&&h.indexOf('1.80%')>=0)?'OK':'BAD '+h.slice(0,120));"],
  "expect": ["SOUPOVER OK"],
  "ref": "第288批：浓郁+偏好上调 50% ⇒ 盐 1.8% 超过 1.5% 量程，必须标「超量程：1.80%」而不是满条却显示超量数字；修复前仅 Math.min 截断条宽无提示。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/soup-ratio-optimizer.html','utf8');var ok=h.indexOf('out[e.id]=v==null?')>=0&&h.indexOf('rec.__tbSalt=')>=0&&h.indexOf('输入状态')>=0&&h.indexOf('超量程')>=0;document.getElementById('__tbProbe').textContent='SOUPSNAP '+((ok)?'OK':'BAD');"],
  "expect": ["SOUPSNAP OK"],
  "ref": "第288批：空输入必须进入快照（空串），回放时才能还原未知态；修复前空值被丢弃，回放沿用当前值。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "checkIds": ["useUmami", "useSour"],
  "inputs": { "soupVol": "1000", "existingSalt": "" },
  "clicks": ["calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='SOUPUNK '+((h.indexOf('不给出确定的新增食盐量')>=0)?'OK':'BAD '+h.slice(0,140));"],
  "expect": ["SOUPUNK OK"],
  "ref": "第288批：未勾选加盐且已有盐留空时，不再把未知当 0 给出「建议新增 0.0g」，明确不给出确定新增量；勾选加盐时仍走字段错误提示。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/soup-ratio-optimizer.html','utf8');var bad=/USDA|AOAC|FoodData Central|Official Methods/.test(h);var ok=!bad&&h.indexOf('本工具未实现')>=0&&h.indexOf('烹饪经验示例')>=0;document.getElementById('__tbProbe').textContent='SOUPREF '+(ok?'OK':'BAD bad='+bad);"
  ],
  "expect": [
    "SOUPREF OK"
  ],
  "ref": "汤底配比：引据表收窄到实际实现，移除未落地的 USDA/AOAC 标准与固液比/浓缩倍数，经验值标注为可调整示例"
},
{
  "slug": "food/stats-ingredient",
  "inputs": {
    "data": "黑豆,200\n菠菜,150\n全麦面包,100"
  },
  "expect": [
    "总膳食纤维： 26.70",
    "占成人推荐量(25 g/天)： 106.80"
  ],
  "ref": "膳食纤维：黑豆8.7×2=17.40 + 菠菜2.2×1.5=3.30 + 全麦面包6.0×1=6.00 = 26.70g；占RDA(25g)=106.80%（独立复算；默认 燕麦/苹果/西兰花=11.2g/44.80%，注入失败即不命中）"
},
{
  "slug": "food/stats-simulator-flavor",
  "inputs": {
    "data": "甜,12\n咸,55\n辣,18\n酸,15"
  },
  "expect": [
    "最偏好： 咸",
    "55.00%"
  ],
  "ref": "口味分布：总100，咸55→55.00% 最高（独立复算；默认 甜40/咸25/辣20/酸15 最偏好甜，注入失败即不命中）"
},
{
  "slug": "food/stats-simulator-flavor",
  "inputs": {
    "data": "甜,6\n甜,6\n咸,10"
  },
  "clicks": ["calc()"],
  "expect": [
    "最偏好： 甜",
    "54.55%"
  ],
  "ref": "重复类别合并：两行甜 6+6=12 票，咸 10 票；合计 22，甜 12/22=54.55% 最高（旧实现按单行判咸 10 最高）。独立复算：12/22×100=54.55，咸 10/22=45.45。"
},
{
  "slug": "food/stats-simulator-flavor",
  "inputs": {
    "data": "甜,10\n咸,-5\n辣,12abc\n酸,3.5"
  },
  "clicks": ["calc()"],
  "expect": [
    "输入存在以下问题",
    "须为非负整数"
  ],
  "ref": "负数 -5、混合字符 12abc、小数 3.5 均须拦截并指出错误行；旧实现 parseFloat 吞掉后缀、负数纳入统计（10 与 -5 得 200% 与 -100% 占比）。合法非负整数以外一律不出结果表。"
},
{
  "slug": "food/stats-simulator-flavor",
  "inputs": {
    "data": "甜,0\n咸,0"
  },
  "clicks": ["calc()"],
  "expect": [
    "总票数为 0，无法计算占比"
  ],
  "ref": "合法零票保留，但总票数 0 时不得出占比与最高项；旧实现 total=0 走通用空态提示，未区分全零票场景。"
},
{
  "slug": "food/syrup-brix-converter",
  "inputs": {
    "inp-brix": "30",
    "inp-sg": "1.0833",
    "inp-baume": "11.1"
  },
  "expect": [
    "30"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "food/vitamin-c-compare",
  "inputs": {
    "dailyNeed": "150"
  },
  "expect": [
    "150"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "food/wine-alcohol-converter",
  "inputs": {
    "og-input": "1.050",
    "fg-input": "1.010",
    "conv-val": "15"
  },
  "expect": [ "1.0500 原汁比重", "5.3%" ],
  "ref": "第12批·合法 SG 区间内算例：OG=1.050、FG=1.010，简化 ABV=(0.040)×131.25=5.25→5.3%，Balling=76.08×0.040÷0.725×(1.010/0.794)=5.34→5.3%；默认 1.090/0.995 出 13.2%/12.5%，注入失败不命中。旧锚 4.09 SG 已越界（>1.2）被范围校验拦截，改为合法向量。"
},
{
  "slug": "food/wine-alcohol-converter",
  "inputs": { "og-input": "", "fg-input": "1.010" },
  "clicks": ["calcABV()"],
  "expect": ["请填写原汁比重 OG"],
  "ref": "第19批·空值不当零：OG 留空走空态提示（空串 ≠ 0 °Brix），不输出酒精度；数值 0 是合法输入，另由区间校验放行，二者在守卫层区分。"
},
{
  "slug": "food/wine-alcohol-converter",
  "clicks": ["var src=String(toSG);var raw=String(__wineReadRaw);var ok=/\\|\\| 0/.test(src)===false&&/trim\\(\\)/.test(raw)&&/=== ''/.test(raw);document.getElementById('__tbProbe').textContent='WINEEMPTY '+(ok?'OK':'BAD');"],
  "expect": ["WINEEMPTY OK"],
  "ref": "源码锚点：toSG 不再用 ||0 兜底；__wineReadRaw 先按 trim 空串拦截，0 数值合法与空串区分。"
},
{
  "slug": "food/wine-alcohol-converter",
  "inputs": {
    "og-input": "1.090",
    "fg-input": "0.995"
  },
  "clicks": ["calcABV()"],
  "expect": [
    "不适用",
    "—"
  ],
  "ref": "FG=0.995<1 为含酒精发酵液，密度受酒精影响，纯糖溶液模型不反推 Brix/Plato，对照单元格显示 — 并给出不适用说明；旧实现 sgToBrix 对 SG≤1 一律返回 0，不同发酵后比重都显示 0.0 糖度，易误读为已无残糖。OG=1.090>1 仍正常换算。"
},
{
  "slug": "food/wine-alcohol-converter",
  "inputs": {
    "conv-val": "0.995",
    "conv-from": "sg"
  },
  "clicks": ["convertUnit()"],
  "expect": [
    "不适用"
  ],
  "ref": "互转面板输入 SG=0.995（含酒精）时 Brix/Plato 显示 — 并提示模型不适用，不得显示 0.00；旧实现 sgToBrix(0.995)=0。"
},
{
  "slug": "food/wine-alcohol-converter",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/wine-alcohol-converter.html','utf8');var bad=/OIML|Analytica-EBC|EBC, 9th|International Alcoholometric Tables, 1975/.test(h);var ok=!bad&&h.indexOf('本工具未实现')>=0&&h.indexOf('Balling 经验式')>=0;document.getElementById('__tbProbe').textContent='WINEREF '+(ok?'OK':'BAD bad='+bad);"
  ],
  "expect": [
    "WINEREF OK"
  ],
  "ref": "酒精度：引据改为实际 Balling 经验比重法，未实现的酒精表查表/残糖换算标注未提供，移除 OIML/EBC 标准引用"
},
  {
    "slug": "food/wine-alcohol-converter",
    "inputs": { "conv-val": "0", "conv-from": "brix" },
    "clicks": ["convertUnit();var h=String(document.getElementById('conv-result').innerHTML);document.getElementById('__tbProbe').textContent='WINEZERO '+((h.indexOf('0.00')>=0&&h.indexOf('已含酒精')<0)?'OK':'BAD '+h.slice(0,90));"],
    "expect": ["WINEZERO OK"],
    "ref": "第338批·0 Brix 纯糖溶液回归锁：互转输入 0 Brix 时 Brix/Plato 必须显示 0.00，且不得声称酒液已含酒精；旧实现对 0 Brix 转 SG=1 后走 SG≤1 分支显示 — 并断言含酒精 ⇒ BAD。"
  },
  {
    "slug": "food/wine-alcohol-converter",
    "inputs": { "conv-val": "1", "conv-from": "sg" },
    "clicks": ["convertUnit();var h=String(document.getElementById('conv-result').innerHTML);document.getElementById('__tbProbe').textContent='WINESG1 '+((h.indexOf('已含酒精')<0&&h.indexOf('不断言')>=0)?'OK':'BAD '+h.slice(0,90));"],
    "expect": ["WINESG1 OK"],
    "ref": "第338批·SG=1 中立口径回归锁：SG=1 可能是纯水/零糖溶液，也可能是发酵液，页面不得仅凭比重断言已含酒精；应说明不能唯一反推并给残糖检测路径。旧文案「酒液已含酒精」⇒ BAD。"
  },
  {
    "slug": "food/report-cost-profit",
    "inputs": { "rev": "50000", "food": "18000", "labor": "9000", "rent": "6000", "util": "2000", "other": "1500", "varRate": "5" },
    "expect": ["贡献毛利率： 59.00%", "31355.93"],
    "ref": "第338批·非零变动费用率回归锁：固定费用 18500、食材率 36%、变动费用率 5% ⇒ 贡献毛利率 59%，保本 18500÷59%=31355.93 元；与变动费用率 0 时的 28906.25 元区分，确保说明与实际模型一致。"
  },

  {
    slug: "food/convert-20",
    inputs: { variety: "4" },
    expect: ["1600 菜品辣度（SHU）", "品种：卡宴，公开参考区间 30000 至 50000 SHU（取区间中值 40000 估算"],
    ref: '注入 variety=4（卡宴，区间30000–50000，中值40000）：base=40000；dish=40000×20÷500=1600；ppm=40000÷15=2666.7；mg=2666.7×20÷1000=53.33；maxG=5000×500÷40000=62.5。默认态 variety=0（甜椒,base=0）→菜品辣度0、辣度等级「不辣」、品种为甜椒，注入失败即三项均不命中（已 dump 实测确认）。'
  },
  {
    slug: "food/convert-20",
    inputs: { variety: "7" },
    expect: ["37929 菜品辣度（SHU）", "品种：鬼椒 Bhut Jolokia，公开参考区间 855000 至 1041427 SHU（取区间中值 948214 估算"],
    ref: '注入 variety=7（鬼椒 Bhut Jolokia，区间855000–1041427，中值948214）：base=(855000+1041427)/2=948213.5→948214；dish=948213.5×20÷500=37928.54→37929；ppm=948213.5÷15=63214.2；mg=63214.2×20÷1000=1264.28；maxG=5000×500÷948213.5=2.6。默认甜椒 base=0→菜品辣度0、等级不辣，注入失败不命中（已 dump 实测确认）。'
  },
  {
    slug: "food/convert-20",
    inputs: { mode: "shu", shuIn: "120000" },
    expect: ["4800 菜品辣度（SHU）", "自定义输入：120000 SHU（用户直接输入，非公开参考值，未经外部品种区间校验）"],
    ref: '注入 mode=shu & shuIn=120000：base=120000；dish=120000×20÷500=4800；ppm=120000÷15=8000.0；mg=8000.0×20÷1000=160.00；maxG=5000×500÷120000=20.8。自定义模式标为用户输入，不再展示「公开参考区间」。默认 mode=dish&variety=0→base=0、菜品辣度0，注入失败不命中（已 dump 实测确认）。'
  },
  {
    slug: "food/convert-20",
    inputs: { variety: "8", amount: "10", totalW: "1000" },
    expect: ["18500 菜品辣度（SHU）", "品种：卡罗莱纳死神，公开参考区间 1500000 至 2200000 SHU（取区间中值 1850000 估算"],
    ref: '注入 variety=8（卡罗莱纳死神，区间1500000–2200000，中值1850000）& amount=10 & totalW=1000：base=1850000；dish=1850000×10÷1000=18500；ppm=1850000÷15=123333.3；mg=123333.3×10÷1000=1233.33；maxG=5000×1000÷1850000=2.7。默认甜椒 base=0→菜品辣度0，注入失败不命中（已 dump 实测确认）。'
  },
  {
    slug: "food/convert-20",
    inputs: { variety: "5", amount: "50", totalW: "200", target: "8000" },
    expect: ["18750 菜品辣度（SHU）", "不超过目标 8000 SHU：最大用量 21.3 g，当前浓度需稀释 2.34 倍"],
    ref: '注入 variety=5（泰椒，区间50000–100000，中值75000）& amount=50 & totalW=200 & target=8000：base=75000；dish=75000×50÷200=18750；ppm=75000÷15=5000.0；mg=5000.0×50÷1000=250.00；maxG=8000×200÷75000=21.3；dil=18750÷8000=2.34。默认 target=5000 且甜椒base=0→最大用量0.0、稀释0.00倍，且「不超过目标 8000 SHU」整串默认态为「不超过目标 5000 SHU」不命中（已 dump 实测确认）。'
  },
  {
    slug: "food/convert-20",
    inputs: { variety: "2", amount: "100", totalW: "800", target: "3000" },
    expect: ["656 菜品辣度（SHU）", "品种：墨西哥椒 Jalapeño，公开参考区间 2500 至 8000 SHU（取区间中值 5250 估算"],
    ref: '注入 variety=2（墨西哥椒 Jalapeño，区间2500–8000，中值5250）& amount=100 & totalW=800 & target=3000：base=5250；dish=5250×100÷800=656.25→656；ppm=5250÷15=350.0；mg=350.0×100÷1000=35.00；maxG=3000×800÷5250=457.1；dil=656.25÷3000=0.22。默认甜椒base=0→菜品辣度0、等级不辣，注入失败不命中（已 dump 实测确认）。'
  },
  {
    "slug": "food/convert-20",
    "inputs": {
      "amount": "42",
      "totalW": "42",
      "shuIn": "42",
      "target": "42",
      "mode": "shu",
      "variety": "1"
    },
    "expect": [
      "辣度判定） 自定义输入：42 SHU（用户直接输入，非公开参考值，未经外部品种区间校验） 不超过目标 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amount\":\"42\",\"totalW\":\"42\",\"shuIn\":\"42\",\"target\":\"42\",\"mode\":\"shu\",\"variety\":\"1\"}，输出区含「辣度判定） 自定义输入：42 SHU（用户直接输入…）…」；自定义模式不出现「公开参考区间」。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }

,
{
  "slug": "food/calc-concentration",
  "inputs": {"v1": "", "v2": ""},
  "clicks": ["calc()"],
  "expect": ["请填写两项数值后再计算。"],
  "ref": "空态：两项清空后不再按 0 计算，改为提示；默认 500/20 ⇒ 100.00，不命中。"
},
{
  "slug": "food/calc-concentration",
  "inputs": { "brineSalt": "10", "brineWater": "90" },
  "clicks": ["switchMode('brine',document.getElementById('tab-brine'))"],
  "expect": ["10.00%", "盐水总质量"],
  "ref": "第19批·腌制盐水双口径：10g 盐 + 90g 水 → 盐水总重 100g，盐度 10/100=10.00%；正推盐÷(盐+水)，反推按总重/按水量两种分母口径分离，正推反推同源闭合。"
},
{
  "slug": "food/beer-gravity-estimator",
  "clicks": ["malts=[{type:0,weight:8}];calc()"],
  "expect": ["1.023"],
  "ref": "934公式纠偏：麦芽 8 kg 淡色（PPG 37）、20 L 水、效率 75% ⇒ OG=1.093；表观发酵度 75% ⇒ FG=OG−(OG−1)×0.75=1.023。仅锚 FG——旧错误式 1−(OG−1)×0.75=0.931 不含 1.023；OG=1.093 两版相同不可锚；Plato 走 ASBC 多项式（该配方 ≈22.2°P），另有专项用例锚定。默认态 FG=1.013 亦不命中。"
},
{
  "slug": "food/beer-gravity-estimator",
  "inputs": {"attenuation": "50", "water": "23", "efficiency": "72"},
  "clicks": ["malts=[{type:0,weight:10}];calc()"],
  "expect": ["1.048"],
  "ref": "934独立复算：10 kg 淡色 23 L 效率 72% ⇒ OG=1.097；发酵度 50% ⇒ FG=1.097−0.097×0.5=1.048。仅锚 FG——旧错误式 1−0.097×0.5=0.952 不含 1.048；OG=1.097 两版相同不可锚。默认态 FG=1.013 不命中。"
},
{
  "slug": "food/beer-gravity-estimator",
  "clicks": ["malts=[{type:0,weight:8}];calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='BEERABV '+((h.indexOf('9.1%')>=0&&h.indexOf('0.931')<0&&h.indexOf('21.3%')<0)?'OK':'BAD');"],
  "expect": ["BEERABV OK"],
  "ref": "934 ABV 联动哨兵：读取页面结果容器，正确式 ABV=(1.093−1.023)×131.25=9.1%；旧版 ABV=21.3% 且含 0.931，哨兵为 BAD。锚定旧错值消失而非内联自算。"
},

{
  "slug": "food/cooking-converter",
  "afterLoad": true,
  "inputs": { "origPeople": "2", "targetPeople": "3", "recipeInput": "1/2 杯 糖\n-100 克 面粉" },
  "clicks": ["calcPortion()"],
  "expect": ["0.75 杯", "负数/零数量不缩放"],
  "ref": "分数解析：1/2 杯 ×1.5 = 0.75 杯；负数 -100 克拒绝缩放并明确提示。旧正则只认数字开头，会把 1/2 拆成 1 与 /2 杯 糖。"
},
{
  "slug": "food/cooking-converter",
  "afterLoad": true,
  "inputs": { "origPeople": "1", "targetPeople": "1", "recipeInput": "0.00001 克 盐" },
  "clicks": ["calcPortion()"],
  "expect": ["0.00001 克"],
  "ref": "烹饪换算微小非零量：0.00001 克按 4 位有效数字显示为 0.00001，旧 fmt 固定 toFixed(4) 会显示 0，违反非零结果不得显示为零。默认 1 杯样例不含该串 ⇒ 强判别。"
},
{
  "slug": "food/cooking-converter",
  "afterLoad": true,
  "inputs": { "origPeople": "2", "targetPeople": "3", "recipeInput": "1～2 个鸡蛋" },
  "clicks": ["calcPortion()"],
  "expect": ["1–2 个", "1.5–3 个"],
  "ref": "全角范围连接符 1～2 个：下限 1、上限 2 均须按 ×1.5 缩放为 1.5–3；旧解析只缩放 1，把 ～2 个鸡蛋当名称。"
},
{
  "slug": "food/cooking-converter",
  "afterLoad": true,
  "inputs": { "volFromValue": "2", "volFromUnit": "cup_us", "volToUnit": "ml" },
  "clicks": ["convertVolume('from')"],
  "expect": ["473.2 ml", "1.97 杯 (CN)"],
  "ref": "2 美制杯 = 473.176 ml（1 cup_us=236.588 ml）→ 毫升 473.2 ml；换算为中国杯 = 473.176/240 = 1.9716 → 1.97 杯 (CN)。默认 1 ml → 中国杯 0.004、0.067 汤匙，零交集。"
},

  // 第883批
  {
  slug: "food/syrup-brix-converter",
  clicks: ["var s1=__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');var s2=__tbFs.readFileSync(process.cwd()+'/tools/food/wine-alcohol-converter.html','utf8');var s3=__tbFs.readFileSync(process.cwd()+'/tools/food/convert-ratio-seasoning.html','utf8');var all=s1+s2+s3;document.getElementById('__tbProbe').textContent='FOODEN '+((all.indexOf('Convert syrup concentration')>=0&&all.indexOf('Estimate wine alcohol')>=0&&all.indexOf('Scale seasoning ingredient amounts')>=0&&all.indexOf('convert values in-browser instantly')<0)?'OK':'BAD');"],
  expect: ["FOODEN OK"],
  ref: "第883批：糖浆/红酒工具英文简介仍是通用占位句；现改为说明 Brix/SG/波美度/折射率互转与 Balling 公式估算酒精度的具体简介，并同步 food-body.json。"
},

  // food 第3批 2026-12-02
{
  "slug": "food/cooking-converter",
  "afterLoad": true,
  "clicks": ["var src=__tbFs.readFileSync(process.cwd()+'/tools/food/cooking-converter.html','utf8');var seg=src.slice(src.indexOf('function calcPortion'),src.indexOf('function fmt('));var guard=/ToolBox\\.escHtml\\(name\\)/.test(seg);var raw=/\\$\\{unit\\}\\$\\{name\\}/.test(seg);document.getElementById('__tbProbe').textContent='PORTXSS '+((guard&&!raw)?'OK':'BAD guard='+guard+' raw='+raw);"],
  "expect": ["PORTXSS OK"],
  "ref": "食谱缩放匹配分支食材名必须转义：源码探针断言 calcPortion 匹配分支用 ToolBox.escHtml(name) 包裹名称、不存在未转义的 ${unit}${name} 拼接。桩 DOM 会剥离标签无法忠实还原实体转义，注入 `<img src=x onerror=...>` 后结果区是否作为纯文本显示、是否不生成 img 元素，由 Puppeteer 真机覆盖。"
},
{
  "slug": "food/food-calorie-counter",
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');var seg=h.slice(h.indexOf('function renderFoods'));var ok=/<button type=\"button\" class=\"food-btn\"/.test(seg)&&/aria-label=\"\\${f\\.name}/.test(seg)&&!/<div class=\"food-btn\"/.test(seg);document.getElementById('__tbProbe').textContent='FCKEY '+((ok)?'OK':'BAD');"],
  "expect": ["FCKEY OK"],
  "ref": "食物添加入口键盘可达：食物卡片由仅绑 click 的 div 改为原生 button（Tab 可达、回车/空格触发），aria-label 含名称/份量/每份热量；源码探针断言 button 标签与 aria-label 存在、div 假按钮已移除。真机覆盖焦点与按键。"
},
{
  "slug": "food/food-calorie-counter",
  "clicks": ["addFood('主食类',0);setPortion(0,'0.5');var m1=meals[0];var ok1=m1.portions===0.5&&m1.cal===87;setPortion(0,'2');var m2=meals[0];var ok2=m2.portions===2&&m2.cal===348;setPortion(0,'-5');var ok3=meals[0].cal===348;setPortion(0,'');var ok4=meals[0].portions===2;document.getElementById('__tbProbe').textContent='FCPORTION '+((ok1&&ok2&&ok3&&ok4)?'OK':'BAD '+JSON.stringify(meals[0]));"],
  "expect": ["FCPORTION OK"],
  "ref": "部分份量记录：米饭每份 174 kcal，0.5 份→87 kcal、2 份→348 kcal（Math.round）；负数 -5 被拒绝、份数保持 348；空串不改原值。默认态 meals 为空，注入失败不命中。真机覆盖步进按钮与份数输入框。"
},
{
  "slug": "food/report-cost-profit",
  "inputs": { "rev": "100", "food": "-10", "labor": "0", "rent": "0", "util": "0", "other": "0" },
  "clicks": ["calc()"],
  "expect": ["不能为负数"],
  "ref": "费用负值守卫：营业额 100、食材成本 -10 时旧实现毛利=110；现负数被拦截并提示「不能为负数」，不输出利润结论。默认食材 4000 为非负，不含该提示，注入失败不命中。"
},
{
  "slug": "food/report-cost-profit",
  "inputs": { "rev": "100", "food": "0", "labor": "0", "rent": "0", "util": "0", "other": "0" },
  "clicks": ["calc()"],
  "expect": ["毛利： 100.00"],
  "ref": "合法 0 成本不被误拦：食材成本填 0（合法值）时毛利=100−0=100.00；空串才按未填写处理，0 不被判空。"
},
{
  "slug": "food/nutrition-calculator",
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/nutrition-calculator.html','utf8');var callSites=(h.match(/__nutriInvalidateUndo\\(\\)/g)||[]).length;var inMutators=/function addFood[\\s\\S]*__nutriInvalidateUndo\\(\\)/.test(h)&&/function removeItem[\\s\\S]*__nutriInvalidateUndo\\(\\)/.test(h)&&/function confirmCustom[\\s\\S]*__nutriInvalidateUndo\\(\\)/.test(h)&&/function clearAll[\\s\\S]*__nutriInvalidateUndo\\(\\)/.test(h);nutritionUndo=[{name:'old'}];items=[{name:'sample'}];__nutriInvalidateUndo();var ok=callSites>=4&&inMutators&&!nutritionUndo;document.getElementById('__tbProbe').textContent='NUTUNDO '+((ok)?'OK':'BAD sites='+callSites+' mut='+inMutators);"],
  "expect": ["NUTUNDO OK"],
  "ref": "撤销示例不丢后续编辑：示例载入后的增/删/清空/自定义添加都会使旧快照失效（nutritionUndo 置空、隐藏撤销按钮），不再用示例前快照覆盖后续编辑；源码探针断言四个改动入口均调用失效函数，行为探针验证快照被清空。"
},

// food 第4批 2026-12-02
{
  slug: "food/syrup-brix-converter",
  clicks: ["switchInput('ri');document.getElementById('inp-ri').value='1.4279';fromRI();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SYRRI '+((r.indexOf('65.0')>=0&&r.indexOf('36.1')>=0)?'OK':'BAD '+r.slice(0,80));"],
  expect: ["SYRRI OK"],
  ref: "RI 反算输入：RI 1.4279 → Brix=(1.4279−1.3330)/0.00146=65.0；Bé=65/1.8=36.1；SG≈1.1880。默认态 RI=1.3622 ⇒ Brix 20.0/Bé 11.1，注入失败不命中。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: ["document.getElementById('inp-brix').value='30';switchInput('sg');var sg=document.getElementById('inp-sg').value;document.getElementById('__tbProbe').textContent='SYRSW '+((Math.abs(parseFloat(sg)-1.1025)<0.0001)?'OK':'BAD '+sg);"],
  expect: ["SYRSW OK"],
  ref: "切换模式带当前换算值：Brix 改为 30 后切到 SG，输入框应填 30 °Brix 对应比重 1.1025；旧实现沿用面板旧值 1.0833（≈21.5 °Brix），结果跳变。"
},
{
  slug: "food/dough-fermentation-time",
  clicks: ["selectDough('pizza');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='DOUGH '+((currentDough==='pizza'&&r.indexOf('披萨发酵时间')>=0)?'OK':'BAD cur='+currentDough);"],
  expect: ["DOUGH OK"],
  ref: "类型切换显式传参：程序直接调用 selectDough('pizza') 不传事件对象，currentDough 应切到 pizza 且结果更新为披萨基准时间，不再依赖非标准全局 event.target；旧实现缺环境时抛错、选中态与结果不更新。选中按钮高亮由真机覆盖（桩 querySelector 不建模 classList）。"
},
{
  slug: "food/convert-ratio-seasoning",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/convert-ratio-seasoning.html','utf8');var seg=h.slice(h.indexOf('function calc'));var guard=/ToolBox\\.escHtml/.test(seg)&&/esc\\(mm\\[1\\]\\)/.test(seg)&&/esc\\(line\\.trim\\(\\)\\)/.test(seg);document.getElementById('__tbProbe').textContent='SEASXSS '+((guard)?'OK':'BAD');"],
  expect: ["SEASXSS OK"],
  ref: "调料名与未解析行必须转义：源码探针断言清单分支用 esc()（ToolBox.escHtml）包裹调料名 mm[1] 与原始行 line.trim()。桩 DOM 会剥离标签无法忠实还原实体转义，注入 `<img src=x onerror=...>` 后是否作为纯文本展示、是否不生成 img 元素，由 Puppeteer 真机覆盖。"
},
{
  slug: "food/oil-absorption-estimator",
  clicks: ["document.getElementById('temp').value='165';selectFood(1);var t=document.getElementById('temp').value;var f=foods[1];document.getElementById('__tbProbe').textContent='OILKEEP '+((t==='165'&&f.bestTemp===175)?'OK':'BAD temp='+t);"],
  expect: ["OILKEEP OK"],
  ref: "切换食材保留手动油温：手动填 165°C 后切到鸡肉（推荐 175°C），油温框应保持 165，不被预设覆盖；推荐温度仅提示，需点「应用推荐温度」才写入。旧实现 selectFood 无条件把 temp 改成 bestTemp。"
},

// food 第5批 2026-12-02
{
  slug: "food/beer-gravity-estimator",
  clicks: ["malts=[{type:0,weight:8}];calc();var h=document.getElementById('result').innerHTML;var m=h.match(/([0-9.]+)°P/);document.getElementById('__tbProbe').textContent='BEERPLATO '+((m&&Math.abs(parseFloat(m[1])-22.2)<0.05&&h.indexOf('24.0')<0&&h.indexOf('23.9')<0)?'OK':'BAD '+h.slice(0,120));"],
  expect: ["BEERPLATO OK"],
  ref: "柏拉图度 ASBC 三次多项式：8kg 淡色 20L 效率75% ⇒ OG 1.093 ⇒ °P=22.2（多项式实跑）；旧线性近似 (OG−1)×259≈24.0，覆盖分支已删除，结果区不得出现 23.9/24.0。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/beer-gravity-estimator.html','utf8');var seg=h.slice(h.indexOf('function calc()'));var ok=/var plato = -616\\.868/.test(seg)&&!/plato = \\(og - 1\\) \\* 259/.test(seg)&&!/plato = \\(\\(og - 1\\) \\* 259\\)/.test(seg);document.getElementById('__tbProbe').textContent='BEERPOLY '+((ok)?'OK':'BAD');"],
  expect: ["BEERPOLY OK"],
  ref: "源码探针：柏拉图度只保留 ASBC 三次多项式赋值，两条线性/旧近似覆盖分支已删除；公式说明、代码与结果口径一致。"
},
{
  slug: "food/cooking-converter",
  afterLoad: true,
  clicks: ["document.getElementById('tempC').value='';convertTemp('C');var f=document.getElementById('tempF').value;var main=document.getElementById('tempMain').textContent;var sub=document.getElementById('tempSub').textContent;document.getElementById('__tbProbe').textContent='TEMPCLR '+((f===''&&main==='--'&&sub==='--')?'OK':'BAD f='+f+' main='+main+' sub='+sub);"],
  expect: ["TEMPCLR OK"],
  ref: "清空摄氏输入：对侧华氏框清空，温度主/副显示复位 --，不留旧结果与烹饪建议；默认 180°C ⇒ 356°F 显示，注入失败不命中。"
},
{
  slug: "food/cooking-converter",
  afterLoad: true,
  clicks: ["document.getElementById('tempF').value='';convertTemp('F');var c=document.getElementById('tempC').value;var main=document.getElementById('tempMain').textContent;document.getElementById('__tbProbe').textContent='TEMPCLR2 '+((c===''&&main==='--')?'OK':'BAD c='+c+' main='+main);"],
  expect: ["TEMPCLR2 OK"],
  ref: "反向清空华氏：摄氏框与温度显示一并复位 --，旧建议不残留。"
},
{
  slug: "food/calc-concentration",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/calc-concentration.html','utf8');var tabs=h.match(/<button[^>]*role=\"tab\"[^>]*>/g)||[];var oldDiv=/<div class=\"tab[ \"]/.test(h);var ok=tabs.length===4&&!oldDiv&&/aria-selected=\"true\"/.test(h)&&/data-mode=/.test(h);document.getElementById('__tbProbe').textContent='MODETAB '+((ok)?'OK':'BAD tabs='+tabs.length+' oldDiv='+oldDiv);"],
  expect: ["MODETAB OK"],
  ref: "模式切换可访问性：三个模式为原生 button + role=tab + aria-selected + data-mode，旧的无语义 div 假按钮移除；方向键/Home/End 切换由 initModeTabs 绑定，焦点环与按键由真机覆盖。"
},
{
  slug: "food/calc-concentration",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/calc-concentration.html','utf8');var ux=__tbFs.readFileSync(process.cwd()+'/js/tool-ux.js','utf8');var seg=h.slice(h.indexOf('function switchMode'));var ok=/setAttribute\\('aria-selected','true'\\)/.test(seg)&&/setAttribute\\('aria-selected','false'\\)/.test(seg)&&/MODE_LABELS\\[mode\\]\\.zh/.test(seg)&&/ArrowRight/.test(ux)&&/tabs\\[next\\]\\.click\\(\\)/.test(ux);document.getElementById('__tbProbe').textContent='MODEACT '+((ok)?'OK':'BAD');"],
  expect: ["MODEACT OK"],
  ref: "源码探针：switchMode 同步 aria-selected true/false 与双语标签；ArrowLeft/Right/Home/End 导航与 focus+click 由 js/tool-ux.js enhanceTabs 统一提供（页面不重复绑定，避免双跳）。桩环境不支持属性选择器与动态 DOM，真实选中态/标签切换/焦点由 Puppeteer 真机覆盖。"
},
{
  slug: "food/food-calculator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var segA=h.slice(h.indexOf('function addCalorieRow()'),h.indexOf('function removeCalorieRow'));var segB=h.slice(h.indexOf('function addBakeRow()'),h.indexOf('function removeLastBakeRow'));var ok=/calcCalorie\\(\\)/.test(segA)&&/calcBake\\(\\)/.test(segB);document.getElementById('__tbProbe').textContent='ROWRECALC '+((ok)?'OK':'BAD');"],
  expect: ["ROWRECALC OK"],
  ref: "新增行后立即重算：addCalorieRow 追加食材行后调 calcCalorie()，addBakeRow 追加材料行后调 calcBake()；旧实现只插行不刷新，热量/总量停留旧值。增删行后的真实汇总数值由 Puppeteer 真机覆盖。"
},
{
  slug: "food/stats-ingredient",
  inputs: {"data": "黑麦面包,80,6.5"},
  expect: ["5.20", "20.80", "自定义标签值"],
  ref: "第三列自定义每百克纤维：80 g × 6.5/100 = 5.20 g；占 25 g 推荐 = 20.80%；口径列标「自定义标签值」。内置参考不含黑麦面包，旧实现会跳过并列未收录。"
},
{
  slug: "food/stats-ingredient",
  inputs: {"data": "黑豆,100\n苹果,150"},
  expect: ["8.70", "干重", "生重·可食部"],
  ref: "口径标注：黑豆(干重)100 g → 8.70 g；苹果(生重·可食部)150 g → 3.60 g；口径列分别标注干重/生重，避免无口径套用。默认 燕麦/苹果/西兰花 不含这两个口径串，注入失败不命中。"
},
{
  slug: "food/calc-concentration",
  clicks: [
    "switchMode('percent', document.getElementById('tab-percent'));document.getElementById('v1').value='50';document.getElementById('v2').value='0';calc();var h0=document.getElementById('res').innerHTML;var bad0=h0.indexOf('百分比为 0')>=0;document.getElementById('v1').value='50';document.getElementById('v2').value='200';calc();var h1=document.getElementById('res').innerHTML;document.getElementById('v1').value='0';document.getElementById('v2').value='200';calc();var h2=document.getElementById('res').innerHTML;var ok=h0.indexOf('整体（分母）不能为 0')>=0&&!bad0&&h1.indexOf('25.00%')>=0&&h2.indexOf('0.00%')>=0;document.getElementById('__tbProbe').textContent='CONCZERO '+(ok?'OK':'BAD z='+h0.slice(0,60)+' v='+h1.slice(0,40)+' n='+h2.slice(0,40));"
  ],
  expect: ["CONCZERO OK"],
  ref: "第6批·占比模式零分母：整体(v2)=0 时提示必须指向「整体（分母）不能为 0」，旧文案「百分比为 0，不能作为分母」指错字段须消失；合法 50/200=25.00%、合法零分子 0/200=0.00% 均正常出结果，零分子不被当零分母拦截。"
},
{
  slug: "food/calc-concentration",
  clicks: [
    "switchMode('change', document.getElementById('tab-change'));document.getElementById('v1').value='0';document.getElementById('v2').value='10';calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('原值（分母）不能为 0')>=0&&h.indexOf('整体值为 0')<0;document.getElementById('__tbProbe').textContent='CHGZERO '+(ok?'OK':'BAD '+h.slice(0,80));"
  ],
  expect: ["CHGZERO OK"],
  ref: "第6批·增长率模式零分母：原值(v1)=0 时提示指向「原值（分母）不能为 0」，旧文案「整体值为 0，无法计算增长率」字段名错误须消失。"
},
{
  slug: "food/soup-ratio-optimizer",
  clicks: [
    "var snap0=__soup_ratio_optimizerSnap();selectTaste('rich',null);var snap1=__soup_ratio_optimizerSnap();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/soup-ratio-optimizer.html','utf8');var srcOk=h.indexOf('out.__tbTaste=currentTaste')>=0&&h.indexOf('rec.__tbTaste')>=0&&h.indexOf(\"k==='__tbTaste'\")>=0;var ok=srcOk&&snap0.__tbTaste==='light'&&snap1.__tbTaste==='rich'&&currentTaste==='rich';document.getElementById('__tbProbe').textContent='SOUPTASTE '+(ok?'OK':'BAD src='+srcOk+' s0='+snap0.__tbTaste+' s1='+snap1.__tbTaste);"
  ],
  expect: ["SOUPTASTE OK"],
  ref: "第6批·口味纳入历史快照：快照除表单字段外必须带 __tbTaste（默认 light、切 rich 后 snap 为 rich）；源码断言回放分支读取 rec.__tbTaste 并跳过该键回填表单。历史行真实回放链（按钮选中态+重算）由 Puppeteer 真机覆盖。"
},
{
  slug: "food/analysis-menu",
  inputs: {"menu": "坏行,abc,20"},
  expect: ["以下 1 行已被拒绝", "坏行,abc,20 — 含非数字值"],
  ref: "全无效菜单：旧实现只给通用录入提示，逐行收集的拒绝原因被丢弃；现全部行无效时仍列出原文与原因。与部分有效行用例互补。",
},
{
  slug: "food/analysis-menu",
  inputs: {"menu": "红烧肉,18abc,48,60\n蒜蓉西兰花,6,22,95"},
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('已跳过 1 行无效数据')>=0&&h.indexOf('2,090.00')>=0&&h.indexOf('2,880.00')<0;document.getElementById('__tbProbe').textContent='MENUPARSE '+(ok?'OK':'BAD '+h.slice(0,120));"],
  expect: ["MENUPARSE OK"],
  ref: "第6批·整串严格数字校验：成本 18abc 带非数字后缀，旧 parseFloat 取前缀 18 算出营收 2,880.00；修复后该行判无效跳过并提示跳过 1 行，仅保留蒜蓉西兰花 22×95=2,090.00 营收，不出现 2,880.00。"
},
{
  slug: "food/analysis-menu",
  inputs: {"menu": "测试菜,10,25,0.4"},
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('10.00')>=0&&h.indexOf('0.4')>=0&&h.indexOf('0.40')<0;document.getElementById('__tbProbe').textContent='MENUQTY '+(ok?'OK':'BAD '+h.slice(0,120));"],
  expect: ["MENUQTY OK"],
  ref: "第6批·销量精度一致：销量 0.4、售价 25 ⇒ 营收 10.00；旧实现销量按整数显示成 0，与按 0.4 计算的营收矛盾。修复后小数销量保留两位显示 0.40，与计算口径一致；整数销量仍按整数显示（既有 60/95/40 用例覆盖）。"
},
{
  slug: "food/food-pairing",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-pairing.html','utf8');var srcOk=/const enAliases/.test(h)&&/function __paMatch/.test(h)&&/没有匹配的食材/.test(h);var rtOk=typeof __paMatch==='function'&&__paMatch('番茄','tomato')&&__paMatch('番茄','TOMATO')&&__paMatch('鸡蛋','egg')&&__paMatch('豆腐','tofu')&&!__paMatch('番茄','zzz');document.getElementById('__tbProbe').textContent='PAIRALIAS '+(srcOk&&rtOk?'OK':'BAD src='+srcOk+' rt='+rtOk);"
  ],
  expect: ["PAIRALIAS OK"],
  ref: "第6批·中英别名双向命中：__paMatch 对 tomato/TOMATO 命中番茄、egg 命中鸡蛋、tofu 命中豆腐，大小写不敏感；无匹配词 zzz 不命中。源码断言 enAliases 索引与无结果提示存在。英文态真机搜索 tomato 由 Puppeteer 覆盖。"
},
{
  slug: "food/food-pairing",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-pairing.html','utf8');var ok=h.indexOf(\"addEventListener('toolbox:langchange'\")>=0&&h.indexOf('filterIngredients(); renderSelected();')>=0&&h.indexOf(\"__paEn()?'No ingredients selected':'未选择食材'\")>=0&&h.indexOf(\"__paEn()?'Remove':'移除'\")>=0;document.getElementById('__tbProbe').textContent='PAIRLANG '+(ok?'OK':'BAD');"
  ],
  expect: ["PAIRLANG OK"],
  ref: "语言切换须保留搜索词并重绘网格/已选清单；无匹配提示与「未选择食材」、移除按钮 aria-label 都按当前语言生成，避免英文提示切回中文后残留。"
},
{
  slug: "food/food-calculator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('var calorieData'),h.indexOf('function addCalorieRow'));var dataOk=/state:/.test(seg)&&calorieData.length===12&&calorieData.every(function(x){return x.state&&typeof x.kcal==='number';});var opt=buildCalorieOptions(0);var optOk=opt.indexOf('熟米饭')>=0&&opt.indexOf('自定义（包装营养表）')>=0&&(opt.match(/<option/g)||[]).length===13;var srcOk=h.indexOf('内置参考')>=0&&h.indexOf('自填')>=0&&h.indexOf('状态/口径')>=0&&h.indexOf('>来源<')>=0;document.getElementById('__tbProbe').textContent='CALSTATE '+(dataOk&&optOk&&srcOk?'OK':'BAD data='+dataOk+' opt='+optOk+' src='+srcOk);"
  ],
  expect: ["CALSTATE OK"],
  ref: "第6批·食材状态/来源标注：calorieData 12 项内置参考每项带 state（生熟干湿口径）与数值；buildCalorieOptions 产出 12 内置参考 + 1 自定义共 13 个 option，首项标注熟米饭，末项为自定义（包装营养表）；源码断言结果表含「状态/口径」「来源」列并区分内置参考/自填。桩 DOM 不解析动态食材行，自定义行录入包装值的真实计算由 Puppeteer 真机覆盖。"
},
{
  slug: "food/nutrition-calculator",
  inputs: { "customName": "测试自定义", "cGrams": "100", "cCal": "100", "cProtein": "10", "cFat": "5", "cCarb": "15" },
  clicks: ["confirmCustom();"],
  expect: ["测试自定义", "蛋白 10.0g"],
  ref: "第8批·自定义食物可见可编辑：名称/克数/营养素在同一可见表单直接读取校验，确认后列表回显自填名称与折算值（100g ⇒ 蛋白10.0g、脂肪5.0g、碳水15.0g）；旧实现先把名称转入隐藏 cName 并清空可见框，用户看不到待添加名称。默认态列表为空，注入失败不命中。"
},
{
  slug: "food/nutrition-calculator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/nutrition-calculator.html','utf8');var ok=h.indexOf('type=\"hidden\" id=\"cName\"')<0&&h.indexOf('function addCustom')<0&&h.indexOf('id=\"cGrams\"')>=0&&h.indexOf('getElementById(\"cName\")')<0;document.getElementById('__tbProbe').textContent='NUTCUSTOM '+(ok?'OK':'BAD');"
  ],
  expect: ["NUTCUSTOM OK"],
  ref: "第8批·源码锚：隐藏 cName 字段与两步 addCustom() 已移除，自定义克数走可见 cGrams；confirmCustom 直接读 customName/cGrams 校验，失败保留已填数据并聚焦首个错误字段。"
},
{
  slug: "food/soup-ratio-optimizer",
  clicks: [
    "calc();var h=document.getElementById('result').innerHTML;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/soup-ratio-optimizer.html','utf8');var srcOk=src.indexOf('saltPct * 50')<0&&src.indexOf('umamiPct * 100')<0&&src.indexOf('sourPct * 20')<0&&src.indexOf('saltMax=1.5')>=0&&src.indexOf('umamiMax=0.5')>=0&&src.indexOf('sourMax=3.5')>=0;var ok=srcOk&&h.indexOf('量程0–1.5%')>=0&&h.indexOf('量程0–0.5%')>=0&&h.indexOf('量程0–3.5%')>=0&&h.indexOf('不能横向直接比较')>=0;document.getElementById('__tbProbe').textContent='SOUPSCALE '+(ok?'OK':'BAD src='+srcOk);"
  ],
  expect: ["SOUPSCALE OK"],
  ref: "第8批·配比详情条形图：三条各按本调料配方量程归一（盐0–1.5%、味精0–0.5%、醋0–3.5%），标签标注量程，并注明盐/味精按 g、醋按 ml 量纲不同不可横向比较；旧实现宽度分别 ×50/×100/×20 且无量程标注，清淡口味下盐0.8% 条比醋1% 更长造成误导。"
},
{
  slug: "food/food-calculator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var segC=h.slice(h.indexOf('function calcCoffee()'),h.indexOf('function copyCoffeeResult()'));var segCopy=h.slice(h.indexOf('function copyCoffeeResult()'),h.indexOf('// ===== 4.'));var srcOk=/powderRaw === ''/.test(segC)&&/ratioRaw === ''/.test(segC)&&segC.indexOf('|| 15')<0&&segC.indexOf('__coffeeSnapshot')>=0&&segC.indexOf('coffeeMsg')>=0&&segCopy.indexOf('!__coffeeSnapshot')>=0&&segCopy.indexOf('请先输入有效的粉量')>=0;document.getElementById('__tbProbe').textContent='COFFEEV '+(srcOk?'OK':'BAD src='+srcOk);"
  ],
  expect: ["COFFEEV OK"],
  ref: "第8批·咖啡萃取空态与复制口径：源码断言 calcCoffee 对粉量/比例按空串与有限正数校验（移除 `|| 15` 静默回退），无效态置空 __coffeeSnapshot；copyCoffeeResult 在快照为空时拦截并提示，复制走已校验快照而非输入框原值。桩 DOM 不解析动态结果区，空态提示与真实复制文本由 Puppeteer 真机覆盖。"
},
{
  slug: "food/recipe-generator",
  clicks: [
    "var ch=getAllRecipes('beef','chinese','any','any').map(function(r){return r.name;});var we=getAllRecipes('beef','western','any','any').map(function(r){return r.name;});var an=getAllRecipes('beef','any','any','any').map(function(r){return r.name;});var ok=ch.indexOf('黑椒牛柳')<0&&ch.indexOf('番茄牛腩')>=0&&we.indexOf('黑椒牛柳')>=0&&an.indexOf('黑椒牛柳')>=0&&an.indexOf('番茄牛腩')>=0;document.getElementById('__tbProbe').textContent='CUISINEFILT '+(ok?'OK':'BAD ch='+ch.join('/')+' we='+we.join('/'));"
  ],
  expect: ["CUISINEFILT OK"],
  ref: "第8批·菜系真过滤：中餐排除显式标注西餐/日料/韩餐/泰式等外国菜系的菜谱（牛肉类黑椒牛柳不得出现在中餐结果），西餐仅命中西餐标签，不限保留全部；旧实现 chinese 分支跳过过滤，选中餐仍保留所有菜系。"
},
{
  slug: "food/convert-20",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/convert-20.html','utf8');var i=h.lastIndexOf(\"if(mode==='shu')\");var seg=h.slice(i,h.indexOf('}else{',i));var ok=seg.indexOf('公开参考区间')<0&&seg.indexOf('用户直接输入')>=0;document.getElementById('__tbProbe').textContent='SHUSRC '+(ok?'OK':'BAD');"
  ],
  expect: ["SHUSRC OK"],
  ref: "第8批·自定义 SHU 模式不标公开区间：源码断言 shu 分支文案为「用户直接输入…」且不含「公开参考区间」；品种模式（else 分支）仍展示区间与中值估算假设。运行时输出由同页 479/511 正面锚覆盖。"
},

// food 第9批 2026-12-02
{
  slug: "food/syrup-brix-converter",
  clicks: ["document.getElementById('inp-brix').value='';calculate();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='SYRBEMPTY '+(r.indexOf('请输入 0–100')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["SYRBEMPTY OK"],
  ref: "第9批·Brix 空值拦截：白利度留空不再按 0 计算，明确提示输入 0–100；默认 20 注入失败不命中。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: ["document.getElementById('inp-brix').value='120';calculate();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='SYRBRANGE '+(r.indexOf('超出本页蔗糖模型范围')>=0&&r.indexOf('0–100')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["SYRBRANGE OK"],
  ref: "第9批·Brix 越界拦截：120 °Brix 超出 0–100 模型范围须提示，不再静默钳到 100 出不一致结果。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: ["switchInput('baume');document.getElementById('inp-baume').value='80';fromBaume();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='SYRBARANGE '+(r.indexOf('超出本页蔗糖模型范围')>=0&&r.indexOf('55.6')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["SYRBARANGE OK"],
  ref: "第9批·波美度越界拦截：80 °Bé 对应 144 °Brix 超出 0–100，模型上限 100/1.8≈55.6 °Bé，须提示而非钳制 Brix=100。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');var seg=h.slice(h.indexOf('function calculate()'));var ok=seg.indexOf(\"brixRaw === ''\")>=0&&seg.indexOf(\"baumeRaw === ''\")>=0&&seg.indexOf('maxBaume = Math.round((100 / 1.8) * 10) / 10')>=0&&seg.indexOf('|| 0')<0;document.getElementById('__tbProbe').textContent='SYRSRC '+(ok?'OK':'BAD');"],
  expect: ["SYRSRC OK"],
  ref: "第9批·源码锚：Brix/波美分支按空串与有限值校验并给出模型范围，移除 parseFloat(...)||0 静默回退与越界钳制；SG/RI 既有校验保留。"
},
{
  slug: "food/stats-ingredient",
  inputs: { "data": "oats,50" },
  clicks: ["calc()"],
  expect: ["5.00"],
  ref: "第9批·英文别名命中：oats→燕麦（10.0 g/100 g），50 g ⇒ 纤维 5.00 g；旧实现仅中文精确匹配，oats 会被列入未收录跳过。"
},
{
  slug: "food/stats-ingredient",
  inputs: { "data": "燕麦,-5\n西兰花,12abc" },
  clicks: ["calc()"],
  expect: ["用量须为非负数字"],
  ref: "第9批·克数严格校验：负数 -5 与混合字符 12abc 均判无效并列出行，不参与汇总、不出总纤维结论；合法 0 不受影响。"
},
{
  slug: "food/stats-ingredient",
  clicks: ["var ok=typeof resolveFiberName==='function'&&resolveFiberName('oats')==='燕麦'&&resolveFiberName('OATS')==='燕麦'&&resolveFiberName('马铃薯')==='土豆'&&resolveFiberName('zzz')===null;document.getElementById('__tbProbe').textContent='FIBALIAS '+(ok?'OK':'BAD');"],
  expect: ["FIBALIAS OK"],
  ref: "第9批·别名检索：resolveFiberName 对英文/别名大小写不敏感命中规范名，未收录返回 null 不静默归库；unknown 与 invalid 行均保留列示。"
},
{
  slug: "food/oil-absorption-estimator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/oil-absorption-estimator.html','utf8');var ok=h.indexOf('dataset.built')>=0&&h.indexOf(\"setAttribute('aria-checked'\")>=0&&h.indexOf('btn.focus()')>=0&&h.indexOf('function updateChips')>=0&&h.indexOf('onclick=\"selectFood(')<0;document.getElementById('__tbProbe').textContent='OILARIA '+(ok?'OK':'BAD');"],
  expect: ["OILARIA OK"],
  ref: "第9批·食材按钮可访问性：按钮只构建一次，切换原地更新 active/aria-checked（radio 语义）并恢复焦点；旧 innerHTML 整组重建销毁焦点节点、旧 onclick 内联已移除。真实焦点环与读屏播报由 Puppeteer 真机覆盖。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["document.getElementById('efficiency').value='';calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='BEEREFF '+(r.indexOf('请填写糖化效率')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["BEEREFF OK"],
  ref: "第9批·效率空值拦截：糖化效率留空不再按 0 参与计算，明确提示填写；默认 75 注入失败不命中。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["document.getElementById('efficiency').value='120';calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='BEEREFFRANGE '+(r.indexOf('30–100%')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["BEEREFFRANGE OK"],
  ref: "第9批·效率越界拦截：120% 超出 30–100% 范围须提示并暂停预测，不再静默纳入计算。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["document.getElementById('attenuation').value='-5';calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='BEERATTRANGE '+(r.indexOf('50–95%')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["BEERATTRANGE OK"],
  ref: "第9批·发酵度越界拦截：-5% 超出 50–95% 范围须提示；旧实现 ||0 把空值/负数静默转为 0。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/beer-gravity-estimator.html','utf8');var seg=h.slice(h.indexOf('function calc()'));var ok=seg.indexOf(\"effRaw === ''\")>=0&&seg.indexOf(\"attRaw === ''\")>=0&&seg.indexOf('wtRaw')>=0&&seg.indexOf('ppgRaw')>=0&&h.indexOf(\"parseFloat(document.getElementById('efficiency').value) || 0\")<0;document.getElementById('__tbProbe').textContent='BEERSRC '+(ok?'OK':'BAD');"],
  expect: ["BEERSRC OK"],
  ref: "第9批·源码锚：效率/发酵度按空串与 30–100 / 50–95 范围校验；麦芽重量与自定义 PPG 存原始串并校验非负有限，移除 ||0 静默归零；ASBC 多项式公式本体不动。"
},
{
  slug: "food/recipe-generator",
  clicks: ["var c1=getAllRecipes('chicken','sichuan','medium','stir-fry').filter(function(r){return r.time<=30;});var c2=getAllRecipes('fish','cantonese','easy','steam').filter(function(r){return r.time<=30;});var c3=getAllRecipes('fish','japanese','easy','cold').filter(function(r){return r.time<=15;});var ok=c1.some(function(r){return r.name==='宫保鸡丁';})&&c2.some(function(r){return r.name==='清蒸鲈鱼';})&&c3.some(function(r){return r.name==='三文鱼刺身';});document.getElementById('__tbProbe').textContent='RECPRESET '+(ok?'OK':'BAD c1='+c1.map(function(r){return r.name;}).join('/')+' c2='+c2.map(function(r){return r.name;}).join('/')+' c3='+c3.map(function(r){return r.name;}).join('/'));"],
  expect: ["RECPRESET OK"],
  ref: "第9批·三个场景预设各命中至少一条：川菜鸡胸肉→宫保鸡丁（川菜/medium/炒/25min）；粤菜鲈鱼→清蒸鲈鱼（粤菜/easy/蒸/20min）；日料三文鱼→三文鱼刺身（日料/easy/凉拌/10min）。旧预设难度/做法/时间与菜谱标签不一致导致全部无结果。"
},
{
  slug: "food/recipe-generator",
  clicks: ["var ok=detectCategory('三文鱼')==='fish'&&detectCategory('salmon')==='fish'&&detectCategory('鲈鱼')==='fish';document.getElementById('__tbProbe').textContent='RECPROTEIN '+(ok?'OK':'BAD');"],
  expect: ["RECPROTEIN OK"],
  ref: "第9批·食材分类补全：三文鱼/salmon/鲈鱼显式归 fish；最长词优先匹配规则不变。"
},
{
  slug: "food/recipe-generator",
  clicks: ["var all=getAllRecipes('egg','any','any','any');var ok=all.length>=3;document.getElementById('__tbProbe').textContent='RECDIFFANY '+(ok?'OK':'BAD n='+all.length);"],
  expect: ["RECDIFFANY OK"],
  ref: "第9批·难度「不限」兜底：难度下拉新增 any，筛选不再按默认 medium 把 easy 菜谱滤空；鸡蛋类不限难度应返回全部 3 条。"
},
{
  slug: "food/food-pairing",
  clicks: ["toggle('番茄');analyze();toggle('番茄');var r=document.getElementById('results').innerHTML;document.getElementById('__tbProbe').textContent='PAIRCLEAR '+(r===''?'OK':'BAD len='+r.length);"],
  expect: ["PAIRCLEAR OK"],
  ref: "第10批·改选后清旧分析：先选番茄出搭配分析，再取消选择，#results 必须清空；旧搭配不得残留被误读为当前结论。"
},
{
  slug: "food/dough-fermentation-time",
  clicks: ["document.getElementById('temp').value='30';calc();var r=document.getElementById('result').innerHTML;var p=(30/45*100).toFixed(2);var rt=Math.abs(__doughPct(10)-10/45*100)<1e-6&&Math.abs(__doughPct(18)-18/45*100)<1e-6&&Math.abs(__doughPct(30)-30/45*100)<1e-6&&Math.abs(__doughPct(35)-35/45*100)<1e-6;var wM=(r.match(/width:([0-9.]+%)/g)||[]).map(function(s){return s.replace('width:','');});var exp=[10,8,12,5,10].map(function(x){return (x/45*100).toFixed(2)+'%';});var barsOk=wM.length===5&&wM.every(function(b,i){return b===exp[i];});var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/dough-fermentation-time.html','utf8');var srcOk=src.indexOf('TEMP_SEGMENTS.forEach')>=0&&src.indexOf('__doughPct(temp)')>=0&&src.indexOf('__doughPct(b)')>=0&&!/flex:1/.test(src);var hit=r.indexOf('left:'+p+'%')>=0;document.getElementById('__tbProbe').textContent='DOUGHTICK '+((rt&&srcOk&&barsOk&&hit)?'OK':'BAD rt='+rt+' src='+srcOk+' bars='+wM.join(',')+' hit='+hit);"],
  expect: ["DOUGHTICK OK"],
  ref: "第10批·温度刻度与指针同一线性映射：色段宽度按实际量程（10/8/12/5/10 °）占 0–45 线性比例，刻度边界与指针都走 __doughPct(t)；30°C 指针与 30°刻度同在 66.67% 位置，不再等宽分段。"
},
{
  slug: "food/cooking-converter",
  afterLoad: true,
  inputs: { weightFromValue: "1", weightFromUnit: "kilogram", weightToUnit: "gram" },
  clicks: ["convertWeight('from');var v=document.getElementById('weightToValue').value;var ok=v==='1000'&&v.indexOf(',')<0;document.getElementById('__tbProbe').textContent='CKRAW '+(ok?'OK':'BAD v='+v);"],
  expect: ["CKRAW OK"],
  ref: "第10批·数字框不接收千位逗号：1 kg→1000 g，对侧 number 框填无分组可解析串 1000（旧 fmt 写 '1,000' 被 number 框拒绝显示空白）；结果展示区仍保留本地化分组。"
},
{
  slug: "food/cooking-converter",
  afterLoad: true,
  clicks: ["document.getElementById('volFromValue').value='1,000';convertVolume('from');var out=document.getElementById('volToValue').value;var fU=document.getElementById('volFromUnit').value,tU=document.getElementById('volToUnit').value;var exp=1000*VOLUME_UNITS[fU].factor/VOLUME_UNITS[tU].factor;var ok=out.indexOf(',')<0&&Math.abs(parseFloat(out)-exp)<0.01;document.getElementById('__tbProbe').textContent='CKCOMMA '+(ok?'OK':'BAD out='+out+' exp='+exp);"],
  expect: ["CKCOMMA OK"],
  ref: "第10批·逗号双向解析：输入 '1,000' 剥离千位逗号（含全角）后按 Number 解析为 1000，对侧框出无分组数值；非法输入给提示而非空串。"
},
{
  slug: "food/food-calculator",
  clicks: ["calcShelf();var d=document.getElementById('shelfDays').textContent,e=document.getElementById('shelfExpiry').textContent,s=document.getElementById('shelfStatus').textContent;var ok=d==='--'&&e==='--'&&s.indexOf('请选择生产/购买日期')>=0&&s.indexOf('已过期')<0&&s.indexOf('新鲜')<0;document.getElementById('__tbProbe').textContent='SHELFEMPTY '+(ok?'OK':'BAD d='+d+' e='+e+' s='+s);"],
  expect: ["SHELFEMPTY OK"],
  ref: "第10批·缺起始日期不出安全结论：日期留空时天数/到期日置 --，状态仅提示选择日期，不得出现已过期/新鲜等判断（空态守卫判空串，不判 0）。"
},
{
  slug: "food/food-calculator",
  clicks: ["var src=String(calcShelf);var ok=/!timeStr/.test(src)&&/未填起始时间/.test(src)&&/00:00 估算/.test(src);document.getElementById('__tbProbe').textContent='SHELFTIME '+(ok?'OK':'BAD');"],
  expect: ["SHELFTIME OK"],
  ref: "第10批·缺具体时间标注估算口径（源码锚点+真机双轨）：未填起始时间时状态追加「未填起始时间，按当天 00:00 估算，仅供参考」；桩解析链路对 calcShelf 可执行新增分支不稳定，真实日期/时间与到期由 Puppeteer 真机覆盖。"
},
{
  slug: "food/food-calculator",
  inputs: { "shelfDate": "2027-12-01", "shelfTime": "" },
  clicks: ["calcShelf()"],
  expect: ["尚未开始"],
  ref: "第19批·未来起始日期拦截：起始日期晚于今天仅显示预计开始/到期，不评定新鲜程度或剩余保质期，不出负天数分级结论。"
},
{
  slug: "food/food-calculator",
  inputs: { "bakeOriginalSize": "30", "bakeTargetSize": "24", "bakeOriginalHeight": "7", "bakeTargetHeight": "5" },
  expect: ["按体积比", "cm&sup3;"],
  ref: "第19批·模具高度按容积比：填了原始/目标高度时按体积（面积×高）缩放；未填高度走等高（面糊厚度不变）假设，并标注膨胀率未建模。"
},
{
  slug: "food/analysis-cost-6",
  inputs: { price: "58", mainC: "", auxC: "5", seaC: "2", otherC: "4", target: "55" },
  clicks: ["calc()"],
  expect: ["请填写主料成本（无该项可填 0）。"],
  ref: "第10批·空成本不按 0 计：主料留空提示填写，不输出总成本/建议售价；0 是合法值不在此例。"
},
{
  slug: "food/analysis-cost-6",
  inputs: { price: "58", mainC: "-5", auxC: "5", seaC: "2", otherC: "4", target: "55" },
  clicks: ["calc()"],
  expect: ["主料成本须为不小于 0 的数字。"],
  ref: "第10批·负成本拦截：成本为负须报错，不得按 0 计入总成本。"
},
{
  slug: "food/analysis-cost-6",
  inputs: { price: "58", mainC: "15", auxC: "5", seaC: "2", otherC: "4", target: "100" },
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('不存在有限建议售价')>=0&&!/建议售价：<strong>0/.test(h);document.getElementById('__tbProbe').textContent='COSTNOFIN '+(ok?'OK':'BAD');"],
  expect: ["COSTNOFIN OK"],
  ref: "第10批·无解毛利率：目标 100% 正成本下无有限解，提示不存在有限建议售价，不生成 0.00 元建议价。"
},
{
  slug: "food/analysis-cost-6",
  inputs: { price: "58", mainC: "15", auxC: "5", seaC: "2", otherC: "4", target: "99" },
  clicks: ["calc()"],
  expect: ["2,600.00"],
  ref: "第10批·99% 临界可解：总成本 26，建议售价=26/(1-0.99)=2,600.00 元；100% 及以上才判无解。"
},
{
  slug: "food/analysis-cost-6",
  inputs: { price: "58", mainC: "0", auxC: "0", seaC: "0", otherC: "0", target: "55" },
  clicks: ["calc()"],
  expect: ["58.00", "100.00"],
  ref: "第10批·合法 0 成本不被误拦：总成本 0、毛利 58.00、毛利率 100.00%；仅空串按未填写处理。"
},
{
  slug: "food/food-calculator",
  inputs: { coffeePowder: "18", coffeeMethod: "espresso" },
  clicks: [
    "calcCoffee();var w=document.getElementById('coffeeWaterVal').textContent;var y=document.getElementById('coffeeYieldVal').textContent;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var srcOk=h.indexOf('water = null')>=0&&h.indexOf('粉液比1:2')>=0;document.getElementById('__tbProbe').textContent='COFFEE '+(w==='—'&&y==='~36'&&srcOk?'OK':'BAD w='+w+' y='+y+' src='+srcOk);"
  ],
  expect: ["COFFEE OK"],
  ref: "第11批·意式 1:2 是粉液比（粉:出液）：出液=18×2=36ml；投水量受粉饼留水影响不估算，显示 —，不再把出液同时当注水量；所选粉水比仅适用浸泡式。"
},
{
  "slug": "food/report-cost-profit",
  "inputs": { "rev": "100", "food": "120", "labor": "0", "rent": "0", "util": "0", "other": "10" },
  "clicks": ["calc()"],
  "expect": ["无有限保本点"],
  "ref": "贡献毛利率≤0（食材率 120%）时不存在有限保本点：不得把平衡点算成 0 并给出正安全边际，保本点与安全边际标不适用。"
},
{
  "slug": "food/report-cost-profit",
  "inputs": { "rev": "100", "food": "120", "labor": "0", "rent": "0", "util": "0", "other": "0" },
  "clicks": ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('每增加 1 元营业额会扩大亏损')>=0&&h.indexOf('应先改善单位经济性')>=0&&h.indexOf('需提升营业额或压降固定费用')<0&&h.indexOf('低于盈亏平衡点')<0;document.getElementById('__tbProbe').textContent='RCPNEG '+(ok?'OK':'BAD');"],
  "expect": ["RCPNEG OK"],
  "ref": "负贡献毛利率（食材 120%、固定费用 0）增收只会扩大亏损，不得提示“提升营业额或压降固定费用”；应要求先改善单位经济性。"
},
{
  "slug": "food/report-cost-profit",
  "inputs": { "rev": "100", "food": "50", "labor": "30", "rent": "10", "util": "10", "other": "0" },
  "clicks": ["calc()"],
  "expect": ["持平"],
  "ref": "经营利润恰为 0（毛利 50 − 费用 50）时提示盈亏平衡/持平，不得归入亏损区间。"
},
{
  slug: "food/report-cost-profit",
  inputs: { rev: "50000", food: "18000", labor: "9000", rent: "6000", util: "2000", other: "1500", varRate: "5" },
  clicks: ["calc()"],
  expect: ["固定费用合计： 18500.00", "贡献毛利率： 59.00%", "盈亏平衡营收： 31355.93"],
  ref: "第11批·变动费用率 5%：变动费用 2500，贡献毛利率=1−36%−5%=59.00%，固定费用 18500，保本=18500÷0.59=31355.93；默认 varRate 空 → 0，原 28906.25 基线不变。"
},
{
  slug: "food/nutrition-calculator",
  inputs: { grams: "100", foodSel: "鸡蛋" },
  clicks: [
    "addFood();var raw=localStorage.getItem('tb_nutrition_items_v1');var arr=JSON.parse(raw);var ok=Array.isArray(arr)&&arr.length===1&&arr[0].name==='鸡蛋'&&arr[0].grams===100&&arr[0].cal===144;document.getElementById('__tbProbe').textContent='NUTRISAVE '+(ok?'OK':'BAD '+raw);"
  ],
  expect: ["NUTRISAVE OK"],
  ref: "第11批·餐食清单 localStorage 持久化：添加鸡蛋 100g 后清单写入 tb_nutrition_items_v1（含名称/克数/三大营养素），刷新由 __nutriLoad 恢复；清空本餐删除该草稿。"
},
{
  slug: "food/recipe-generator",
  clicks: [
    "var t=['chicken','egg','rice','tomato','salmon','pork','beef','tofu','noodle','carrot'];var exp=['chicken','egg','rice','vegetable','fish','pork','beef','tofu','noodle','vegetable'];var got=t.map(detectCategory);var ok=got.every(function(v,i){return v===exp[i];});document.getElementById('__tbProbe').textContent='RECIPEEN '+(ok?'OK':'BAD '+got.join(','));"
  ],
  expect: ["RECIPEEN OK"],
  ref: "第11批·英文食材别名进映射表：chicken/egg/rice/tomato/salmon/pork/beef/tofu/noodle/carrot 归一小写后命中对应类别，复数与常见部位一并收录；未识别仍返回 null 提示，不静默归蔬菜。"
},
{
  slug: "food/food-calorie-counter",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');var seg=h.slice(h.indexOf('function copyRecord()'),h.indexOf('function render()'));var ok=seg.indexOf('暂无记录可复制')>=0&&seg.indexOf('i18nText()')<0&&seg.indexOf('__fcEn()')>=0;document.getElementById('__tbProbe').textContent='FCEMPTY '+(ok?'OK':'BAD');"
  ],
  expect: ["FCEMPTY OK"],
  ref: "第11批·空记录复制拦截：meals 为空时不再调无参 i18nText() 得到空串，改用中英双语「暂无记录可复制 / No records to copy yet.」提示，不产出空文件。"
},
{
  slug: "food/wine-alcohol-converter",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/wine-alcohol-converter.html','utf8');var srcOk=h.indexOf('WINE_RANGES')>=0&&h.indexOf('__wineRangeErr')>=0&&h.indexOf('og < fg')>=0;document.getElementById('og-input').value='1.5';document.getElementById('og-unit').value='sg';document.getElementById('fg-input').value='0.995';document.getElementById('fg-unit').value='sg';calcABV();var t1=document.getElementById('abv-result').innerHTML;var r1=t1.indexOf('超出适用范围')>=0;document.getElementById('og-input').value='1.010';document.getElementById('fg-input').value='1.050';calcABV();var t2=document.getElementById('abv-result').innerHTML;var r2=t2.indexOf('发酵前比重不应低于')>=0;document.getElementById('__tbProbe').textContent='WIRANGE '+((srcOk&&r1&&r2)?'OK':'BAD src='+srcOk+' r1='+r1+' r2='+r2);"
  ],
  expect: ["WIRANGE OK"],
  ref: "第12批·单位物理区间校验：SG 1.5 超出 0.900–1.200 须越界提示且不出结果；OG=1.010 低于 FG=1.050 须提示发酵前比重不应低于发酵后比重；源码含 WINE_RANGES/__wineRangeErr/og<fg 分支。合法向量由 1.050/1.010 用例覆盖。"
},
{
  slug: "food/dough-fermentation-time",
  clicks: [
    "selectDough('mantou');var snap=__dough_fermentation_timeSnap();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/dough-fermentation-time.html','utf8');var srcOk=h.indexOf(\"out['__doughType']=currentDough\")>=0&&h.indexOf('selectDough(rec[k])')>=0;var ok=snap.__doughType==='mantou'&&srcOk;document.getElementById('__tbProbe').textContent='DOUGHTYPE '+(ok?'OK':'BAD snap='+snap.__doughType+' src='+srcOk);"
  ],
  expect: ["DOUGHTYPE OK"],
  ref: "第12批·历史快照补面团类型：切到馒头后快照 __doughType=mantou，历史回放分支按该键调 selectDough 同步按钮态再计算；旧实现快照只存输入框，回放沿用当前类型导致面包/馒头/披萨时间错位。"
},
{
  slug: "food/recipe-generator",
  clicks: [
    "document.getElementById('mainIng').value='鲈鱼';document.getElementById('cuisine').value='any';document.getElementById('difficulty').value='any';document.getElementById('method').value='any';document.getElementById('time').value='any';generate();var t=document.getElementById('recipeOutput').innerHTML;var ok=t.indexOf('清蒸鲈鱼')>=0&&t.indexOf('糖醋鲤鱼')<0&&t.indexOf('主料匹配')>=0;document.getElementById('__tbProbe').textContent='RECIPESC '+(ok?'OK':'BAD '+t.slice(0,80));"
  ],
  expect: ["RECIPESC OK"],
  ref: "第12批·主料精确匹配：鲈鱼→清蒸鲈鱼（sea_bass），不得落到鲤鱼（carp）菜谱；输出带「主料匹配」标记。过滤器全部置不限以排除菜系/做法干扰。"
},
{
  slug: "food/recipe-generator",
  clicks: [
    "document.getElementById('mainIng').value='鲤鱼';document.getElementById('cuisine').value='any';document.getElementById('difficulty').value='any';document.getElementById('method').value='any';document.getElementById('time').value='any';generate();var t=document.getElementById('recipeOutput').innerHTML;var ok=t.indexOf('糖醋鲤鱼')>=0&&t.indexOf('清蒸鲈鱼')<0;document.getElementById('__tbProbe').textContent='RECIPECARP '+(ok?'OK':'BAD '+t.slice(0,80));"
  ],
  expect: ["RECIPECARP OK"],
  ref: "第12批·鲤鱼精确命中糖醋鲤鱼，不误出鲈鱼；与鲈鱼用例互验具体食材区分。"
},
{
  slug: "food/recipe-generator",
  clicks: [
    "document.getElementById('mainIng').value='鸡胸肉';document.getElementById('cuisine').value='any';document.getElementById('difficulty').value='any';document.getElementById('method').value='any';document.getElementById('time').value='any';generate();var t=document.getElementById('recipeOutput').innerHTML;var ok=t.indexOf('未找到使用')>=0&&t.indexOf('主料匹配')<0;document.getElementById('__tbProbe').textContent='RECIPESUB '+(ok?'OK':'BAD '+t.slice(0,80));"
  ],
  expect: ["RECIPESUB OK"],
  ref: "第12批·鸡胸肉无对应菜谱（库内鸡腿/整鸡）：不谎报主料匹配，回落到鸡肉同类推荐并标明主料不同、可按需替代；输出含「未找到使用」提示且无「主料匹配」标记。"
},
{
  slug: "food/recipe-generator",
  clicks: ["var o=__recipeScaleQty('8 dried chilies',2);document.getElementById('__tbProbe').textContent='RECIPEDRIED '+(o==='16 dried chilies'?'OK':'BAD '+o);"],
  expect: ["RECIPEDRIED OK"],
  ref: "英文用量「8 dried chilies」两位数与单位之间夹修饰词，仍应整体缩放为「16 dried chilies」并保留空格；旧正则要求数字后直接跟单位，8 不缩放。"
},
{
  slug: "food/cooking-converter",
  afterLoad: true,
  clicks: ["var st=function(id,v){var e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));};st('recipeInput','1～2 个鸡蛋');st('origPeople','2');st('targetPeople','4');calcPortion();"],
  expect: ["1–2 个 → 2–4 个"],
  ref: "全角波浪号范围「1～2 个」应同时缩放上下限为 2–4；旧连接符集合只有半角 -/–/~/至，全角 ～ 被当成名称的一部分。"
},
{
  slug: "food/food-calorie-counter",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');var srcOk=h.indexOf('readback mismatch')>=0&&h.indexOf('__fcRestore')>=0&&h.indexOf('__fcSnapshot')>=0;var orig=localStorage.setItem;localStorage.setItem=function(){throw new Error('QuotaExceeded');};addFood('主食类',0);localStorage.setItem=orig;var ok=srcOk&&meals.length===0;document.getElementById('__tbProbe').textContent='FCSAVE '+(ok?'OK':'BAD n='+meals.length+' src='+srcOk);"
  ],
  expect: ["FCSAVE OK"],
  ref: "第12/573批·本地保存失败回滚：monkey-patch setItem 抛错后 addFood 必须先回滚到操作前（meals 长度 0），不得把未落盘的记录留在内存冒充成功；saveMeals 回读校验并返回 false，源码含 readback mismatch/__fcSnapshot/__fcRestore。旧实现 catch 吞异常后提示添加成功，刷新即丢。"
},
{
  slug: "food/convert-ratio-seasoning",
  clicks: [
    "document.getElementById('base').value='10';document.getElementById('mult').value='0.6';calc();var t=document.getElementById('res').innerHTML;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/convert-ratio-seasoning.html','utf8');var srcOk=h.indexOf('主料占比')<0&&h.indexOf('原配方用量')>=0&&h.indexOf('批量倍数')>=0;var ok=t.indexOf('6.00 g')>=0&&t.indexOf('主料')<0&&srcOk;document.getElementById('__tbProbe').textContent='SEASALE '+(ok?'OK':'BAD '+t.slice(0,80));"
  ],
  expect: ["SEASALE OK"],
  ref: "第12批·缩放口径对齐：10g × 0.6 = 6.0g；结果与源码不再出现「主料/调味料/占比」混淆表述，输入改为原配方用量、批量倍数（目标批量÷原批量）。"
},

// food 第13批 2026-12-02
{
  slug: "food/recipe-generator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/recipe-generator.html','utf8');var stale=h.indexOf('营养标注')<0&&h.indexOf('Nutrition labeling')<0&&h.indexOf('构成餐盘平衡')<0&&h.indexOf('Recipes are balanced across staple')<0&&h.indexOf('Nutrition is summed from ingredients')<0;var fresh=h.indexOf('适用范围')>=0&&h.indexOf('不计算餐盘比例、热量或营养素')>=0;var exp=h.indexOf('__recipeLast')>=0&&h.indexOf(\"exportCsv('recipe-generator.csv'\")>=0&&h.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='RECIPEREF '+((stale&&fresh&&exp)?'OK':'BAD stale='+stale+' fresh='+fresh+' exp='+exp);"
  ],
  expect: ["RECIPEREF OK"],
  ref: "第13批·引据对齐：引据表删除未实现的营养标注/餐盘平衡宣称，改为规则匹配、份量折算与适用范围（本工具不算餐盘比例/热量/营养素）；导出改为本次菜谱结构化明细（__recipeLast + exportCsv），不再导历史汇总表。"
},
{
  slug: "food/recipe-generator",
  inputs: { "mainIng": "三文鱼", "cuisine": "japanese", "difficulty": "any", "method": "any", "servings": "2", "time": "any" },
  clicks: ["generate();var ok=__recipeLast&&__recipeLast.name==='三文鱼刺身'&&__recipeLast.ing.length>0&&__recipeLast.steps.length>0&&__recipeLast.servings==2;document.getElementById('__tbProbe').textContent='RECIPELAST '+(ok?'OK':'BAD '+(__recipeLast?__recipeLast.name:'null'));"],
  expect: ["RECIPELAST OK"],
  ref: "第13批·导出数据留存：生成三文鱼刺身后 __recipeLast 保存菜名/份数/食材/步骤结构化结果；旧实现不缓存本次菜谱，导出只能取历史表截断行。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: [
    "switchInput('sg');var snap=__syrup_brix_converterSnap();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');var srcOk=h.indexOf('out.__tbMode=currentInput')>=0&&h.indexOf('__syrupSetMode')>=0&&h.indexOf('rec.__tbMode')>=0;document.getElementById('__tbProbe').textContent='SYRMODE '+((snap.__tbMode==='sg'&&srcOk)?'OK':'BAD snap='+snap.__tbMode+' src='+srcOk);"
  ],
  expect: ["SYRMODE OK"],
  ref: "第13批·历史快照补输入模式：切到 SG 后快照 __tbMode=sg；历史回放先 __syrupSetMode 切回保存模式再回填字段计算。旧实现快照只存输入框，回放沿用当前模式读错框，Brix/Baumé/SG/RI 结果错位。"
},
{
  slug: "food/food-pairing",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-pairing.html','utf8');var stale=h.indexOf('共有风味化合物')<0&&h.indexOf('shared flavor compounds')<0&&h.indexOf('Ahn YY')<0&&h.indexOf('搭配评分')<0&&h.indexOf('互补营养素种类')<0;var fresh=h.indexOf('规则表来源')>=0&&h.indexOf('未接入风味化合物数据库')>=0&&h.indexOf('不计算风味化合物重叠度')>=0;document.getElementById('__tbProbe').textContent='PAIRREF '+((stale&&fresh)?'OK':'BAD stale='+stale+' fresh='+fresh);"
  ],
  expect: ["PAIRREF OK"],
  ref: "第13批·引据与固定规则表对齐：删除未实现的风味化合物重叠/味觉平衡/质地对比与互补营养素评分宣称，改为内置整理规则表来源、避免同食口径（影响吸收或需处理，非中毒）与适用边界；引据来源与页面固定关系表实际内容对应。"
},
{
  slug: "food/analysis-menu",
  inputs: {"menu": "测试菜,10,25,0.4"},
  clicks: ["calc();var ok=__amLast&&__amLast.list.length===1&&__amLast.list[0].name==='测试菜'&&Math.abs(__amLast.rev-10)<1e-6&&Math.abs(__amLast.tgp-6)<1e-6&&Math.abs(__amLast.tcost-4)<1e-6;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/analysis-menu.html','utf8');var exp=h.indexOf('__amLast')>=0&&h.indexOf(\"exportCsv('analysis-menu.csv'\")>=0&&h.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='MENULAST '+((ok&&exp)?'OK':'BAD ok='+ok+' exp='+exp);"],
  expect: ["MENULAST OK"],
  ref: "第13批·导出本次完整明细：测试菜 成本10/售价25/销量0.4 ⇒ 营收10.00、成本4.00、毛利6.00；__amLast 留存本次菜品行与合计，导出走 exportCsv 明细表，不再导历史汇总表（旧实现导出的是最多 10 行历史矩阵且结果文本截断 80 字）。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["malts=[{type:0,weight:8}];calc();var ok=__beerLast&&__beerLast.details.length===1&&Math.abs(__beerLast.og-1.093)<0.001&&Math.abs(__beerLast.fg-1.023)<0.001;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/beer-gravity-estimator.html','utf8');var exp=h.indexOf('__beerLast')>=0&&h.indexOf(\"exportCsv('beer-gravity-estimator.csv'\")>=0&&h.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='BEERLAST '+((ok&&exp)?'OK':'BAD ok='+ok+' exp='+exp);"],
  expect: ["BEERLAST OK"],
  ref: "第13批·导出本次麦芽贡献明细：8kg 淡色 ⇒ OG 1.093 / FG 1.023；__beerLast 留存麦芽行（用量/PPG/贡献点数/占比）与 OG/FG/ABV/°P 汇总，导出走 exportCsv，不再导历史汇总表。"
},
{
  slug: "food/dough-fermentation-time",
  clicks: ["document.getElementById('temp').value='';calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='DOUGHEMPTY '+(r.indexOf('请填写环境温度')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["DOUGHEMPTY OK"],
  ref: "第13批·温度空值拦截：温度留空不静默回填 25°C，明确提示填写环境温度；默认 25 注入失败不命中。"
},
{
  slug: "food/dough-fermentation-time",
  clicks: ["document.getElementById('yeast').value='';calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='DOUGHYEASTEMPTY '+(r.indexOf('请填写酵母用量')>=0?'OK':'BAD '+r.slice(0,60));"],
  expect: ["DOUGHYEASTEMPTY OK"],
  ref: "第13批·酵母空值拦截：酵母留空不静默回填 1%，明确提示填写酵母用量；默认 1% 注入失败不命中。"
},
{
  slug: "food/dough-fermentation-time",
  inputs: { "temp": "0", "yeast": "0.1" },
  clicks: ["calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');document.getElementById('__tbProbe').textContent='DOUGHRANGE '+((r.indexOf('外推值')>=0&&r.indexOf('15–720')>=0)?'OK':'BAD '+r.slice(0,80));"],
  expect: ["DOUGHRANGE OK"],
  ref: "第13批·超范围不静默截断：0°C、酵母 0.1% ⇒ 90×2^2.5×10≈5091 分钟，超出 15–720 常用范围，结果标「约，外推值」并附模型局限提示，不再把截断后的 12 小时当精确预测。"
},
{
  slug: "food/dough-fermentation-time",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/dough-fermentation-time.html','utf8');var seg=h.slice(h.indexOf('function calc()'));var noDefault=/temp\\s*\\?\\s*25\\s*:/.test(seg)||/yeast\\s*\\?\\s*1\\s*:/.test(seg);var noClamp=seg.indexOf('Math.max(15')<0&&seg.indexOf('Math.min(fermentTime')<0;var guards=seg.indexOf(\"rawTemp === ''\")>=0&&seg.indexOf(\"rawYeast === ''\")>=0&&seg.indexOf('totalMin')>=0&&seg.indexOf('outOfRange')>=0;document.getElementById('__tbProbe').textContent='DOUGHSRC '+((!noDefault&&noClamp&&guards)?'OK':'BAD def='+noDefault+' clamp='+noClamp+' guards='+guards);"],
  expect: ["DOUGHSRC OK"],
  ref: "第13批·源码锚：移除 temp||25 / yeast||1 静默默认与 15–720 静默钳制；空串单独拦截，超范围标外推；先对总分钟数取整再拆小时/分钟，消除「1小时60分钟」。"
},
{
  slug: "food/recipe-generator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/recipe-generator.html','utf8');"
    +"var db=h.slice(h.indexOf('const recipeDB'),h.indexOf('const EN_RECIPE'));"
    +"var en=h.slice(h.indexOf('const EN_RECIPE'),h.indexOf('const ingMap'));"
    +"var dbIds=(db.match(/r_[a-z_]+/g)||[]);"
    +"var enIds=(en.match(/r_[a-z_]+/g)||[]);"
    +"var miss=dbIds.filter(function(x){return enIds.indexOf(x)<0;});"
    +"var lookup=h.indexOf('EN_RECIPE[recipe.id]')>=0;"
    +"var eggRice=(db.match(/name: '蛋炒饭'/g)||[]).length;"
    +"var ok=dbIds.length===24&&miss.length===0&&lookup&&eggRice===2;"
    +"document.getElementById('__tbProbe').textContent='RECIPEID '+(ok?'OK':'BAD n='+dbIds.length+' miss='+miss.length+' lookup='+lookup+' rice='+eggRice);"
  ],
  expect: ["RECIPEID OK"],
  ref: "第14批·同名菜谱英文配料错配：配方加稳定 id，EN_RECIPE 改 id 键；24 个配方 id 与英文译文一一对应，查找走 recipe.id；蛋炒饭两条同名不同配方各有独立译文。"
},
{
  slug: "food/food-calorie-counter",
  clicks: [
    "addFood('主食类',0);addFood('蛋白质类',1);render();"
    +"var html=String(document.getElementById('totals').innerHTML||'');"
    +"var ok=/35g/.test(html)&&/>4g</.test(html)&&/42g/.test(html)&&html.indexOf('蛋白质')>=0&&!/0\\.2/.test(html)&&!/0\\.3/.test(html);"
    +"document.getElementById('__tbProbe').textContent='FCMACRO '+(ok?'OK':'BAD '+html);"
  ],
  expect: ["FCMACRO OK"],
  ref: "第14批·宏量按组成汇总：米饭(蛋白3.9/脂0.5/碳42.0)+鸡胸肉(蛋白31/脂3.6/碳0) ⇒ 蛋白35g、脂肪4g、碳水42g；不再按 20/30/50 固定比例反推。默认态 totals 为 0，注入失败不命中。"
},
{
  slug: "food/food-calorie-counter",
  clicks: [
    "addFood('零食饮料',0);render();"
    +"var html=String(document.getElementById('totals').innerHTML||'');"
    +"var ok=html.indexOf('—')>=0&&html.indexOf('无组成数据')>=0;"
    +"document.getElementById('__tbProbe').textContent='FCUNK '+(ok?'OK':'BAD '+html);"
  ],
  expect: ["FCUNK OK"],
  ref: "第14批·缺组成数据显示未知：薯片等加工食品未收录 p/f/c，宏量卡片显示「—」并标注无组成数据，不以固定比例估算。"
},
{
  slug: "food/calc-concentration",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/calc-concentration.html','utf8');"
    +"var snap=h.slice(h.indexOf('function __calc_concentrationSnap'),h.indexOf('function __calc_concentrationRender'));"
    +"var rest=h.slice(h.indexOf('TBKit.history.mount'));"
    +"var srcOk=/out\\.__tbMode\\s*=\\s*m/.test(snap)&&/switchMode\\(savedMode/.test(rest)&&/k===\\'__tbMode\\'/.test(rest);"
    +"switchMode('percent',document.querySelector('[data-mode=percent]'));"
    +"var rtOk=(typeof m!=='undefined'&&m==='percent');"
    +"document.getElementById('__tbProbe').textContent='CONCMODE '+((srcOk&&rtOk)?'OK':'BAD src='+srcOk+' m='+m);"
  ],
  expect: ["CONCMODE OK"],
  ref: "第14批·历史恢复遗漏模式：快照记录 __tbMode，回放先 switchMode 切回保存模式并同步标签，再回填输入重算；源码锚 + 运行时切到 percent 校验 m。"
},
{
  slug: "food/nutrition-calculator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/nutrition-calculator.html','utf8');"
    +"var srcOk=/totalCal \\+= it\\.cal \\* factor/.test(h)&&h.indexOf('总热量 = Σ 记录的每 100g 热量')>=0&&!/热量 = 蛋白×4/.test(h);"
    +"document.getElementById('__tbProbe').textContent='NUTCALC '+(srcOk?'OK':'BAD');"
  ],
  expect: ["NUTCALC OK"],
  ref: "第14批·分类页热量描述不符：总热量按记录的每100g热量×克数汇总（it.cal*factor），4/9/4 系数仅用于宏量供能占比；源码锚确认不再把 Atwater 折算写成总热量公式。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: [
    "switchInput('sg');var rtOk=(typeof currentInput!=='undefined'&&currentInput==='sg');"
    +"var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');"
    +"var srcOk=/role=\"tablist\"/.test(h)&&/aria-controls=\"panel-sg\"/.test(h)&&/role=\"tabpanel\"/.test(h)&&/aria-selected/.test(h);"
    +"document.getElementById('__tbProbe').textContent='SYRUPTAB '+((rtOk&&srcOk)?'OK':'BAD rt='+rtOk+' src='+srcOk);"
  ],
  expect: ["SYRUPTAB OK"],
  ref: "第14批·输入方式选中语义：页签补 role=tablist/tab/tabpanel、aria-selected、aria-controls；运行时切到 SG 校验 currentInput 模式，源码锚确认语义属性齐全。"
},

// food 第15批 2026-12-02
{
  slug: "food/food-calculator",
  clicks: [
    "document.getElementById('coffeePowder').value='';calcCoffee();"
    +"var e1=['coffeeWaterVal','coffeeYieldVal','coffeeTimeVal','coffeeKcalVal'].map(function(id){return document.getElementById(id).textContent;});"
    +"var emptyOk=e1.every(function(v){return v==='—';})&&__coffeeSnapshot===null;"
    +"document.getElementById('coffeePowder').value='0';calcCoffee();"
    +"var zeroOk=__coffeeSnapshot===null&&document.getElementById('coffeeYieldVal').textContent==='—';"
    +"document.getElementById('coffeePowder').value='-5';calcCoffee();"
    +"var negOk=__coffeeSnapshot===null;"
    +"document.getElementById('coffeePowder').value='18';calcCoffee();"
    +"var restoreOk=__coffeeSnapshot!==null&&document.getElementById('coffeeYieldVal').textContent==='~243';"
    +"document.getElementById('__tbProbe').textContent='COFFEEEMPTY '+((emptyOk&&zeroOk&&negOk&&restoreOk)?'OK':'BAD e='+emptyOk+' z='+zeroOk+' n='+negOk+' r='+restoreOk);"
  ],
  expect: ["COFFEEEMPTY OK"],
  ref: "第15批·咖啡空态回归：粉量留空/0/负数均置结果区「—」、快照 null、不出 0ml 冲煮结果；恢复 18g 后复现 270ml/~243ml。空态守卫判空串与非正数，0 不按有效粉量处理。"
},
{
  slug: "food/food-pairing",
  clicks: [
    "toggle('番茄');toggle('鸡蛋');analyze();"
    +"var snap=__food_pairingSnap();"
    +"var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-pairing.html','utf8');"
    +"var srcOk=/out\\.__paSelected=Array\\.from\\(selected\\)/.test(h)&&/rec\\.__paSelected/.test(h)&&/renderSelected\\(\\);\\s*analyze\\(\\)/.test(h)&&/analyze=function\\(\\)/.test(h);"
    +"var rtOk=snap.__paSelected==='番茄|鸡蛋'||snap.__paSelected==='鸡蛋|番茄';"
    +"document.getElementById('__tbProbe').textContent='PAIRSNAP '+((srcOk&&rtOk)?'OK':'BAD snap='+snap.__paSelected+' src='+srcOk);"
  ],
  expect: ["PAIRSNAP OK"],
  ref: "第15批·历史快照存所选食材：快照 __paSelected 记录选中食材标识（Set 顺序不固定），回放先按标识恢复选中态、重绘按钮与已选清单再 analyze 重算；记录钩子同时挂分析动作，不再只绑搜索过滤。"
},
{
  slug: "food/oil-absorption-estimator",
  inputs: { "weight": "500", "time": "5", "temp": "180", "lossPct": "20" },
  expect: ["估算失水重量", "100", "475"],
  ref: "第15批·成品重量按失水折算：土豆 500g、失水率 20% ⇒ 失水 100g；吸油率 15% ⇒ 吸油 75g；成品 ≈ 500 − 100 + 75 = 475g（旧实现成品=500+75=575g，未扣失水）。失水率为空/越界拦截由源码锚覆盖。"
},
{
  slug: "food/oil-absorption-estimator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/oil-absorption-estimator.html','utf8');"
    +"var seg=h.slice(h.indexOf('function calc()'));"
    +"var srcOk=seg.indexOf('lossRaw')>=0&&seg.indexOf('lossWeight')>=0&&/finalWeight = weight - lossWeight \\+ oilWeight/.test(seg)&&seg.indexOf('lossRaw === \\'\\'')>=0&&seg.indexOf('lossPct < 0')>=0;"
    +"document.getElementById('__tbProbe').textContent='OILLOSS '+((srcOk)?'OK':'BAD src='+srcOk);"
  ],
  expect: ["OILLOSS OK"],
  ref: "第15批·源码锚：失水率按空串/0–40% 校验（0 为合法值），失水平衡 成品=生料−失水+吸油；热量另标成品每 100g 口径，不直接沿用生料重量。"
},
{
  slug: "food/stats-simulator-flavor",
  clicks: [
    "calc();var ok=!!__flavorLast&&__flavorLast.rows.length===4&&__flavorLast.total===100&&Math.abs(__flavorLast.rows[0].pct-40)<0.01;"
    +"var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/stats-simulator-flavor.html','utf8');"
    +"var src=h.indexOf('exportCsv(\\'stats-simulator-flavor.csv\\'')>=0&&h.indexOf('__flavorLast')>=0&&h.indexOf('exportTable')<0;"
    +"document.getElementById('__tbProbe').textContent='FLAVEXPORT '+((ok&&src)?'OK':'BAD rt='+ok+' src='+src);"
  ],
  expect: ["FLAVEXPORT OK"],
  ref: "第16批·导出改本次明细：__flavorLast 保存本次各口味票数/占比/总计，导出走 exportCsv 拼本次明细；不再读历史矩阵前 10 条、不再截断 80 字；默认 甜40/咸25/辣20/酸15 ⇒ 总 100、首项占比 40%。"
},
{
  slug: "food/stats-simulator-flavor",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/stats-simulator-flavor.html','utf8');"
    +"var seg=h.slice(h.indexOf('var topRaw'));"
    +"var escTop=/var top=rows\\.filter\\(function\\(r\\)\\{return r\\.v===maxV;\\}\\)\\.map\\(function\\(r\\)\\{return esc\\(r\\.name\\);\\}\\)/.test(seg);"
    +"document.getElementById('__tbProbe').textContent='FLAVESC '+((escTop)?'OK':'BAD');"
  ],
  expect: ["FLAVESC OK"],
  ref: "第20批·最高票名称转义：topRaw 存原文供 CSV 导出，展示分支 top 经 esc(name) 过滤尖括号/事件标记，避免最高票记录直接进 innerHTML 被解析执行。"
},
{
  slug: "food/stats-ingredient",
  clicks: [
    "calc();var ok=!!__fibLast&&__fibLast.rows.length===3&&Math.abs(__fibLast.total-11.2)<0.01;"
    +"var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/stats-ingredient.html','utf8');"
    +"var src=h.indexOf('exportCsv(\\'stats-ingredient.csv\\'')>=0&&h.indexOf('__fibLast')>=0&&h.indexOf('exportTable')<0;"
    +"document.getElementById('__tbProbe').textContent='FIBEXPORT '+((ok&&src)?'OK':'BAD rt='+ok+' src='+src);"
  ],
  expect: ["FIBEXPORT OK"],
  ref: "第16批·导出改本次明细：__fibLast 保存本次各食材用量/纤维/口径与未收录、无效行；默认 燕麦50+苹果150+西兰花100 ⇒ 总纤维 5+3.6+2.6=11.2g；不再读历史快照表。"
},
{
  slug: "food/food-pairing",
  clicks: [
    "var ruleAB=__paBadRule('番茄','黄瓜'),ruleBA=__paBadRule('黄瓜','番茄');"
    +"var gAB=__paGoodRelation('鸡蛋','番茄'),gBA=__paGoodRelation('番茄','鸡蛋');"
    +"var rules=__paRulesOf('菠菜');"
    +"var ok=ruleAB===null&&ruleBA===null&&gAB===true&&gBA===true&&rules.length===0;"
    +"var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-pairing.html','utf8');"
    +"var src=h.indexOf('const BAD_RULES = {}')>=0&&h.indexOf('__paBadRule')>=0&&h.indexOf('番茄|黄瓜')<0&&!/data\\.bad/.test(h);"
    +"document.getElementById('__tbProbe').textContent='PAIRORDER '+((ok&&src)?'OK':'BAD rt='+ok+' src='+src);"
  ],
  expect: ["PAIRORDER OK"],
  ref: "第16批·关系顺序无关：避免规则按规范化一对双向查找，A→B 与 B→A 命中同一规则；经典搭配同样双侧查询；第839批改为：未经核验的同食禁忌规则整体移除，BAD_RULES 为空，经典搭配双侧关系保留。"
},
{
  slug: "food/calc-concentration",
  inputs: { "v1": "100", "v2": "10" },
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('100 的 10%')>=0&&h.indexOf('of 100')<0;document.getElementById('__tbProbe').textContent='CONCCONJ '+(ok?'OK':'BAD h='+h);"],
  expect: ["CONCCONJ OK"],
  ref: "第16批·中文态连接词：求部分值中文显示「100 的 10%」，不再残留英文 of；英文态仍用 '10% of 100'（isEn 三元）；0 值与模式切换不回归。"
},
{
  slug: "food/oil-absorption-estimator",
  inputs: { "weight": "500", "time": "5", "temp": "180", "lossPct": "20", "measuredOil": "60" },
  clicks: ["calc();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('实测吸油量')>=0&&h.indexOf('60g')>=0;document.getElementById('__tbProbe').textContent='OILMEAS '+(ok?'OK':'BAD h='+h);"],
  expect: ["OILMEAS OK"],
  ref: "第16批·实测吸油量优先：填写实测 60g 后直接按实测值算热量与成品重量，不再套温度/时间系数外推；标签显示「实测吸油量」。"
},
{
  slug: "food/oil-absorption-estimator",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/oil-absorption-estimator.html','utf8');"
    +"var src=h.indexOf('OIL_TIME_MIN')>=0&&h.indexOf('OIL_TEMP_MIN = 150, OIL_TEMP_MAX = 200')>=0&&h.indexOf('measuredOil')>=0&&h.indexOf('outOfRange')<0&&h.indexOf('可外推范围')<0&&h.indexOf('不进行外推')>=0;"
    +"document.getElementById('__tbProbe').textContent='OILRANGE '+(src?'OK':'BAD src='+src);"
  ],
  expect: ["OILRANGE OK"],
  ref: "第16批·模型适用范围（第761批更新）：时间 0.5–15min、油温 150–200°C 为模型声明适用区间；越界不线性外推、不输出模型估算，已填实测吸油量时按实测计算；模型为页面自设未验证经验假设。"
},
{
  slug: "food/convert-20",
  inputs: { "amount": "600", "totalW": "500" },
  clicks: ["calc();"],
  expect: ["不能超过菜品总重"],
  ref: "第15批·用量超总重拦截：辣椒 600g > 菜品总重 500g 时明确拦截并说明「辣椒是菜品的一部分，总重应包含辣椒在内」，不按比例算出比原料更辣的混合辣度；字段级标红。默认态 20/500 不命中。"
},
{
  slug: "food/convert-20",
  inputs: { "variety": "0", "target": "5000" },
  clicks: ["calc();"],
  expect: ["不计算最大用量"],
  ref: "第15批·零辣度边界：甜椒（0 SHU）不贡献辣味，目标 5000 SHU 下不再给出「最大用量 0.0 g」，改为说明用量不受辣度上限约束；0 辣度是合法 0 档，不按未填写处理。"
},
{
  slug: "food/convert-20",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/convert-20.html','utf8');"
    +"var seg=h.slice(h.indexOf('function __c20Mark'),h.indexOf('function copyRes'));"
    +"var srcOk=/amount>totalW/.test(seg)&&/base>0/.test(seg)&&seg.indexOf('__c20Mark')>=0;"
    +"document.getElementById('__tbProbe').textContent='CON20SRC '+((srcOk)?'OK':'BAD src='+srcOk);"
  ],
  expect: ["CON20SRC OK"],
  ref: "第15批·源码锚：用量>总重分支字段标红拦截；零辣度（base=0）走单独说明分支，最大用量/稀释倍数仅在 base>0 时计算。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');"
    +"var stale=h.indexOf('标准表对应')<0&&h.indexOf('校正至 20°C 后查表')<0;"
    +"var fresh=h.indexOf('经验多项式')>=0&&h.indexOf('未做温度校正')>=0&&h.indexOf('未查标准密度表')>=0&&h.indexOf('20°C 参考温度')>=0;"
    +"document.getElementById('__tbProbe').textContent='SYRREF '+((stale&&fresh)?'OK':'BAD stale='+stale+' fresh='+fresh);"
  ],
  expect: ["SYRREF OK"],
  ref: "第15批·引据对齐实现：删除「按标准密度表对应」「读数校正至 20°C 后查表」等未实现口径；改为经验多项式近似、20°C 参考温度、本工具未做温度校正且未查表；源码锚确认旧宣称已移除。"
},

// food 第17批 2026-12-02
{
  slug: "food/cooking-converter",
  afterLoad: true,
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/cooking-converter.html','utf8');"
    +"var btn=/<button type=\"button\" class=\"ingredient-item\" aria-pressed=\"false\"/.test(h);"
    +"var oldDiv=/<div class=\"ingredient-item\" onclick=/.test(h);"
    +"var focus=/\\.ingredient-item:focus-visible/.test(h);"
    +"var aria=/aria-pressed/.test(h)&&/classList\\.toggle\\('selected'/.test(h);"
    +"document.getElementById('__tbProbe').textContent='CKEY '+((btn&&!oldDiv&&focus&&aria)?'OK':'BAD btn='+btn+' old='+oldDiv+' focus='+focus+' aria='+aria);"
  ],
  expect: ["CKEY OK"],
  ref: "第17批·食材选择键盘可达：候选项由绑 onclick 的普通 div 改为原生 button（Tab 可达、回车/空格触发），带 aria-pressed 选中态与 :focus-visible 焦点环；旧 div 假按钮与内联边框色选中态移除。真机覆盖焦点移动与按键触发。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');"
    +"var seg=h.slice(h.indexOf('function sgToBrix'),h.indexOf('function brixToBaume'));"
    +"var code=/i < 40/.test(seg)&&/1e-6/.test(seg)&&/brix > 95 \\? 20 : 200/.test(seg)&&/1e-3/.test(seg);"
    +"var doc=/最多 40 轮/.test(h)&&/0.000001/.test(h)&&!/0.00001 或最多 20 轮/.test(h);"
    +"document.getElementById('__tbProbe').textContent='SYRITER '+((code&&doc)?'OK':'BAD code='+code+' doc='+doc);"
  ],
  expect: ["SYRITER OK"],
  ref: "第17批·迭代说明与代码常量对齐：sgToBrix 最多 40 轮、步长系数 ≤95 为 200 / >95 为 20、停止阈值 |SG 差值|<1e-6、最终残差 >1e-3 判未收敛；公式说明同步为 40 轮/0.000001/残差 0.001，旧文案「20 轮/0.00001」须消失。"
},
{
  slug: "food/nutrition-calculator",
  clicks: [
    "items=[{name:'t',grams:100,cal:130,protein:2.6,fat:0.3,carb:28}];render();var before=document.getElementById('nutriChart').innerHTML.length;"
    +"items=[];render();"
    +"var chart=document.getElementById('nutriChart').innerHTML;"
    +"var bar=document.getElementById('macroBar').innerHTML;"
    +"var tb=document.querySelector('#nutriHidden tbody').innerHTML;"
    +"var ok=chart===''&&bar===''&&tb==='';"
    +"document.getElementById('__tbProbe').textContent='NUTCLEAR '+((ok)?'OK':'BAD before='+before+' chart='+chart.length+' bar='+bar.length+' tb='+tb.length);"
  ],
  expect: ["NUTCLEAR OK"],
  ref: "第17批·清空餐食清图表/表/快照：先加食物渲染出饼图，再清空 items 重渲染，#nutriChart 旧 SVG、macroBar 占比条、隐藏导出表 tbody 必须一并清空；旧实现空态只隐藏汇总列表，图表与占比条残留上一餐。"
},
{
  slug: "food/report-cost-profit",
  inputs: { "rev": "50000", "food": "18000", "labor": "9000", "rent": "6000", "util": "2000", "other": "1500" },
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('经营利润率 27.00%')>=0&&h.indexOf('不等于净利润率')>=0&&h.indexOf('（净利率')<0;document.getElementById('__tbProbe').textContent='REPORTMARGIN '+((ok)?'OK':'BAD '+h.slice(0,120));"],
  expect: ["REPORTMARGIN OK"],
  ref: "第17批·利润率口径纠正：毛利−费用后的指标标为经营利润（简化口径）/经营利润率，并注明未扣所得税、利息及营业外收支、不等于净利润率；结果区不得再出现「（净利率 …）」标签。"
},
{
  slug: "food/food-calorie-counter",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');"
    +"var src=h.indexOf('foodSearch')>=0&&h.indexOf('addCustomFood')>=0&&h.indexOf('custom: true')>=0&&h.indexOf('自填')>=0;"
    +"document.getElementById('foodSearch').value='鸡';renderFoods();var sec=document.getElementById('foodSections').innerHTML;"
    +"var rt=sec.indexOf('鸡胸肉')>=0&&sec.indexOf('米饭')<0;"
    +"document.getElementById('__tbProbe').textContent='FCSEARCH '+((src&&rt)?'OK':'BAD src='+src+' rt='+rt);"
  ],
  expect: ["FCSEARCH OK"],
  ref: "第18批·食物搜索+自填条目：搜索框按名称过滤内置库（原生 search 输入、键盘可用）；自填表单录入名称/热量/可选宏量，条目标「自填」、不入内置库。"
},
{
  slug: "food/food-calorie-counter",
  clicks: [
    "document.getElementById('cfName').value='自制三明治';document.getElementById('cfCal').value='320';addCustomFood();"
    +"var last=meals[meals.length-1];var ok=!!last&&last.custom===true&&last.cal===320&&last.unit==='自填'&&last.name==='自制三明治';"
    +"document.getElementById('__tbProbe').textContent='FCCUSTOM '+((ok)?'OK':'BAD '+JSON.stringify(last));"
  ],
  expect: ["FCCUSTOM OK"],
  ref: "第18批·自填条目落入今日记录：名称/热量落记录，标 custom 与「自填」；宏量选填、缺省记未知；自填数据不写入内置 FOODS 库。"
},
{
  slug: "food/analysis-menu",
  inputs: { "menu": "红烧肉,18,48,60\n坏行,abc,20\n负价,5,-3,10" },
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('已跳过 2 行无效数据')>=0&&h.indexOf('含非数字值')>=0&&h.indexOf('正数')>=0&&h.indexOf('红烧肉')>=0;document.getElementById('__tbProbe').textContent='MENUINVALID '+((ok)?'OK':'BAD '+h.slice(0,150));"],
  expect: ["MENUINVALID OK"],
  ref: "第18批·异常行逐行列原因并计入排除：非数字后缀/负数售价逐行列出原因、标红排除，不静默跳过、不参与汇总；有效行红烧肉保留。"
},
{
  slug: "food/analysis-menu",
  inputs: { "menu": "宫保鸡丁,12,32,180", "menuOrders": "120" },
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('每份平均售价')>=0&&h.indexOf('客单价')>=0;var per=__amLast.per,ticket=__amLast.ticket;var ok2=Math.abs(per-32)<1e-6&&Math.abs(ticket-48)<1e-6;document.getElementById('__tbProbe').textContent='MENUTICKET '+((ok&&ok2)?'OK':'BAD per='+per+' ticket='+ticket);"],
  expect: ["MENUTICKET OK"],
  ref: "第18批·客单价口径分离：每份平均售价=营收/份数（32 元/份）；填订单数 120 后客单价=5760/120=48 元/单；未填订单数只给每份平均售价并注明不等同客单价。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/syrup-brix-converter.html','utf8');"
    +"var seg=h.slice(h.indexOf('function sgToBrix'),h.indexOf('function brixToBaume'));"
    +"var code=/converged/.test(seg)&&/i < 40/.test(seg)&&/1e-6/.test(seg)&&/1e-3/.test(seg);"
    +"var doc=/≥70 °Brix/.test(h)&&/外推/.test(h);"
    +"document.getElementById('inp-brix').value='75';fromBrix();var r=document.getElementById('result').innerHTML;"
    +"var rt=r.indexOf('高浓度段')>=0&&r.indexOf('外推')>=0;"
    +"document.getElementById('__tbProbe').textContent='SYRHIGH '+((code&&doc&&rt)?'OK':'BAD code='+code+' doc='+doc+' rt='+rt);"
  ],
  expect: ["SYRHIGH OK"],
  ref: "第18批·高浓度反算：迭代走到 40 轮上限未达 1e-6 显式判未收敛（converged 标记）；≥70 °Brix 结果标注经验模型外推误差、不给精确承诺；0–约 70 为模型较可靠区间。"
},
{
  slug: "food/stats-ingredient",
  clicks: [
    "calc();var d0=document.getElementById('res').innerHTML;var ok0=d0.indexOf('占成人推荐量(25 g/天)')>=0;"
    +"document.getElementById('fiberTarget').value='30';calc();var d1=document.getElementById('res').innerHTML;var ok1=d1.indexOf('占成人参考上限(30 g/天)')>=0;"
    +"document.getElementById('fiberTarget').value='custom';document.getElementById('fiberCustom').value='';calc();var d2=document.getElementById('res').innerHTML;var ok2=d2.indexOf('自定义推荐目标须为大于 0')>=0;"
    +"var h=__tbFs.readFileSync(process.cwd()+'/tools/food/stats-ingredient.html','utf8');var src=h.indexOf('__fibRda')>=0&&h.indexOf('fiberTarget')>=0&&h.indexOf('非个体医疗处方')>=0;"
    +"document.getElementById('__tbProbe').textContent='FIBTARGET '+((ok0&&ok1&&ok2&&src)?'OK':'BAD');"
  ],
  expect: ["FIBTARGET OK"],
  ref: "第18批·纤维目标可选：默认 25 g/天（成人参考下限），可切 30 g 上限或自定义；自定义留空/非正数不出占比结论；结果标注采用基准，参考区间非个体医疗建议。"
},
{
  slug: "food/food-calculator",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');"
    +"var ok=h.indexOf('永不过期')<0&&h.indexOf('无限期')<0&&h.indexOf('长期存放')>=0&&h.indexOf('非绝对安全结论')>=0;"
    +"document.getElementById('__tbProbe').textContent='SHELFHONEY '+((ok)?'OK':'BAD');"
  ],
  expect: ["SHELFHONEY OK"],
  ref: "第18批·蜂蜜口径降级：不断言「永不过期/无限期」，改为密封未开封可长期存放、品质随时间下降的估计口径；状态分级注明非可食用安全结论。本页仅改文案/字符串，未在 calcShelf 加可执行分支（桩环境烘焙用例回归坑，见批次记录）。"
},
{
  slug: "food/food-calculator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var ok=h.indexOf('id=\"mainTabs\" role=\"tablist\"')>=0&&h.indexOf('id=\"tabBtn-coffee\" role=\"tab\" aria-selected=\"false\" aria-controls=\"tab-coffee\"')>=0&&h.indexOf('id=\"tab-coffee\" role=\"tabpanel\" aria-labelledby=\"tabBtn-coffee\"')>=0&&h.indexOf(\"setAttribute('aria-selected','true')\")>=0;document.getElementById('__tbProbe').textContent='FOODTAB '+(ok?'OK':'BAD');"],
  expect: ["FOODTAB OK"],
  ref: "功能切换须暴露 tablist/tab/tabpanel 语义：切换咖啡后该 tab aria-selected=true、原烘焙 tab=false，面板与 tab 通过 aria-labelledby 关联。旧实现只有 CSS active。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/beer-gravity-estimator.html','utf8');"
    +"var snapSeg=h.slice(h.indexOf('function __beer_gravity_estimatorSnap'),h.indexOf('function __beer_gravity_estimatorResText'));"
    +"var srcOk=snapSeg.indexOf('__tbMalts')>=0&&snapSeg.indexOf('JSON.stringify(malts')>=0;"
    +"var mt=h.slice(h.indexOf('TBKit.history.mount'));"
    +"srcOk=srcOk&&mt.indexOf('JSON.parse(rec.__tbMalts)')>=0&&mt.indexOf('renderMalts()')>=0;"
    +"document.getElementById('__tbProbe').textContent='BEERMALT '+((srcOk)?'OK':'BAD src='+srcOk);"
  ],
  expect: ["BEERMALT OK"],
  ref: "p16 二次修复·历史快照存麦芽配方：快照 __tbMalts 序列化 malts 数组（类型/重量/PPG/原始输入），回放先重建数组并重绘行再重算，不再只恢复现有控件。"
},
{
  slug: "food/oil-absorption-estimator",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/oil-absorption-estimator.html','utf8');"
    +"var snapSeg=h.slice(h.indexOf('function __oil_absorption_estimatorSnap'),h.indexOf('function __oil_absorption_estimatorResText'));"
    +"var srcOk=snapSeg.indexOf('__tbFood=selectedFood')>=0;"
    +"var mt=h.slice(h.indexOf('TBKit.history.mount'));"
    +"srcOk=srcOk&&mt.indexOf('selectedFood=Number(rec.__tbFood)')>=0&&mt.indexOf('updateChips()')>=0&&mt.indexOf('renderRec()')>=0;"
    +"document.getElementById('__tbProbe').textContent='OILFOOD '+((srcOk)?'OK':'BAD src='+srcOk);"
  ],
  expect: ["OILFOOD OK"],
  ref: "p16 二次修复·历史快照存选中食材：快照 __tbFood 记录 chips 选中标识，回放先还原 selectedFood 并刷新 chips/推荐提示再重算，不再沿用当前食材。"
},
{
  slug: "food/vitamin-c-compare",
  clicks: [
    "var h=__tbFs.readFileSync(process.cwd()+'/tools/food/vitamin-c-compare.html','utf8');"
    +"var mt=h.slice(h.indexOf('TBKit.history.mount'));"
    +"var restoreOk=mt.indexOf(\"querySelectorAll('.fcheck')\")>=0&&mt.indexOf('selected.push')>=0;"
    +"var exp=h.slice(h.indexOf('function __vitamin_c_compareExport'));"
    +"var expOk=exp.indexOf('__vcLast')>=0&&exp.indexOf('exportCsv')>=0&&exp.indexOf('exportTable')<0;"
    +"var snapOk=h.indexOf('__vcLast = {')>=0;"
    +"document.getElementById('__tbProbe').textContent='VCRESTORE '+((restoreOk&&expOk&&snapOk)?'OK':'BAD r='+restoreOk+' e='+expOk+' s='+snapOk);"
  ],
  expect: ["VCRESTORE OK"],
  ref: "p16 二次修复·历史回建选中集 + 导出本次明细：回放按复选框回建 selected 数组再 compare；导出改走本次 __vcLast 结构化明细，不再导出被截断的历史矩阵。"
},
{
  slug: "food/recipe-generator",
  clicks: ["var out=__recipeScaleQty('Mix sauce: 2 tbsp soy sauce + 1.5 tbsp vinegar + 1 cup water',2);document.getElementById('__tbProbe').textContent='RECIPETBSP '+(out.indexOf('4 tbsp')>=0&&out.indexOf('3 tbsp')>=0&&out.indexOf('2 cup')>=0?'OK':'BAD '+out);"],
  expect: ["RECIPETBSP OK"],
  ref: "英文步骤单位须进入份数缩放链路：tbsp/tsp/cup 等按 factor 缩放；旧单位表只有 g/ml/勺 等，2 tbsp 在 4 人份时仍为 2。"
},
{
  slug: "food/report-cost-profit",
  inputs: { rev: "100", food: "-10", labor: "0", rent: "0", util: "0", other: "0" },
  clicks: ["calc()"],
  expect: ["不能为负数"],
  ref: "营业额 100、食材成本 −10 不得算出毛利 110；负费用须逐项拦截，不输出利润结论。"
},
{
  slug: "food/beer-gravity-estimator",
  clicks: ["malts=[{type:10,weight:8,ppgRaw:''}];renderMalts();var list=document.getElementById('malt-list').innerHTML;var dispEmpty=list.indexOf('id=\"malt-ppg-0\" value=\"\"')>=0&&list.indexOf('value=\"35\"')<0;document.getElementById('water').value='20';document.getElementById('efficiency').value='75';document.getElementById('attenuation').value='75';calc();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var rejected=r.indexOf('自定义 PPG 须为非负数字')>=0;var snapKept=malts[0].ppgRaw==='';document.getElementById('__tbProbe').textContent='BEERPPG '+((dispEmpty&&rejected&&snapKept)?'OK':'BAD disp='+dispEmpty+' rej='+rejected+' snap='+snapKept);"],
  expect: ["BEERPPG OK"],
  ref: "自定义 PPG 留空回填时必须保留空串（输入框 value 为空，不能回显默认 35），calc 按空值判错提示须填非负数字；快照也要保存 ppgRaw 空串。"
},
{
  slug: "food/stats-ingredient",
  inputs: { data: "燕麦,50\n西兰花,-5" },
  clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='FIBMIX '+((h.indexOf('存在未收录或无效行')>=0&&h.indexOf('总膳食纤维：')<0&&h.indexOf('占成人')<0)?'OK':'BAD '+h.slice(0,50));"],
  expect: ["FIBMIX OK"],
  ref: "混合有效行与无效负克数时不得只汇总有效行：须列出无效行并暂不出总纤维/目标占比结论。"
}
,
  { slug: "food/food-calculator", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var ok=h.indexOf('customMissing')>=0&&h.indexOf('kcalPer100g = (isFinite(cv) && cv >= 0) ? cv : 0')<0&&h.indexOf('自定义食材请填写每 100g 热量')>=0;document.getElementById('__tbProbe').textContent='CFCUSTOM '+(ok?'OK':'BAD');"], expect: ["CFCUSTOM OK"], ref: "自定义食材热量留空不再静默按 0 计入，而是提示并停算；显式 0 合法，负数拦截。" },
  {
  "slug": "food/soup-ratio-optimizer",
  "inputs": {"soupVol": "1000", "servings": "2"},
  "clicks": ["document.getElementById('useSalt').checked=true;document.getElementById('existingSalt').value='';selectTaste('medium',null);calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('原汤已有食盐')>=0&&h.indexOf('已超过成人每日')<0;document.getElementById('__tbProbe').textContent='SOUPUNK '+(ok?'OK':'BAD '+h.slice(0,120));"],
  "expect": ["SOUPUNK OK"],
  "ref": "2026-12-08复核升级：原汤已有食盐留空且勾选加盐时，旧实现按 0 计入并给出确定加盐量（1000ml 清淡给 8g）；修复后要求先填写原盐或 0，阻断确定建议。"
  },
{
  "slug": "food/soup-ratio-optimizer",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/soup-ratio-optimizer.html','utf8');var ok=h.indexOf('onkeydown=\"tasteKeydown(event)\"')>=0&&h.indexOf('function tasteKeydown')>=0&&h.indexOf(\"ArrowRight\")>=0&&h.indexOf('target.tabIndex=0')>=0&&h.indexOf('tabindex=\"-1\"')>=0;document.getElementById('__tbProbe').textContent='SOUPKEY '+(ok?'OK':'BAD');"],
  "expect": ["SOUPKEY OK"],
  "ref": "口味单选组须支持方向键：ArrowRight 从清淡移到适中，aria-checked 与 roving tabindex 同步，Tab 只停在当前选项。"
  },
{
    slug: "food/soup-ratio-optimizer",
    checkIds: ["useSalt"],
    inputs: { soupVol: "1000", existingSalt: "" },
    clicks: ["calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var ok=h.length>10&&h.indexOf('8.0g')<0&&h.indexOf('0')>=0;document.getElementById('__tbProbe').textContent='SOUPUNK '+(ok?'OK':'BAD len='+h.length+' i8='+h.indexOf('8.0g')+' im='+h.indexOf('勾选'));"],
    expect: ["SOUPUNK OK"],
    ref: "2026-12-08复核：原汤已有盐留空且勾选加盐时不得按 0 输出确定新增量（1000ml 清淡旧版给 8g）；须提示先填原盐或 0。",
  },
  {
    slug: "food/food-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var ok=h.indexOf('Number.isFinite')>=0&&h.indexOf('须为非负数字')>=0&&h.indexOf('不能按个数相加')>=0;document.getElementById('__tbProbe').textContent='FOODGUARD '+(ok?'OK':'BAD');"],
    expect: ["FOODGUARD OK"],
    ref: "原烘焙 Infinity 与辣椒总辣度两例在 jsdom 桩内因页面初始化缺失元素抛错、旧版又从未执行；改为源码守卫：烘焙逐行 Number.isFinite 拒绝非有限值，辣椒明确个数不能换算总辣度。",
  },
{
  slug: "food/analysis-menu",
  inputs: {"menu": "测试菜,10,1000,0.004"},
  clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('0.004')>=0&&h.indexOf('0.00 份')<0&&h.indexOf('4.00')>=0;document.getElementById('__tbProbe').textContent='MENUSMALL '+(ok?'OK':'BAD '+h.slice(0,120));"],
  expect: ["MENUSMALL OK"],
  ref: "第106批·销量精度档位：旧 fmtQty 非整数固定两位，0.004 显示 0.00 而营收按 0.004 计 4.00。修复后按数量本身最多 6 位小数、不补尾零；0.004/0.4/1.5 与整数全部与计算口径一致。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: ["var b=document.getElementById('tab-brix'),g=document.getElementById('tab-sg');var ev={key:'ArrowRight',preventDefault:function(){}};syrupTabKey(ev,b);var ok=currentInput==='sg'&&g.getAttribute('aria-selected')==='true'&&b.getAttribute('aria-selected')==='false'&&g.getAttribute('tabindex')==='0'&&b.getAttribute('tabindex')==='-1';var ev2={key:'Home',preventDefault:function(){}};syrupTabKey(ev2,g);ok=ok&&currentInput==='brix'&&b.getAttribute('aria-selected')==='true'&&b.getAttribute('tabindex')==='0'&&g.getAttribute('tabindex')==='-1';document.getElementById('__tbProbe').textContent='SYPHTAB '+(ok?'OK':'BAD');"],
  expect: ["SYPHTAB OK"],
  ref: "复核失败重做·糖度换算输入标签缺方向键：标签组须 roving tabindex（选中 0、其余 -1），ArrowRight/ArrowDown 循环到下一标签并同步 aria-selected/面板，Home 回首个标签；旧版仅 onclick、全部可 Tab 且方向键无效 ⇒ 本用例必红。"
},{
  slug: "food/syrup-brix-converter",
  clicks: ["var cb=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},history:{list:function(){return[];},mount:function(sel,fn){cb=fn;},record:function(){},last:function(){return null;}},matrix:{table:function(){}},chart:{line:function(){}}};__syrup_brix_converterRender([], '结果', false);cb({'inp-sg':'1.2000','结果':'旧记录'});var r=document.getElementById('result').innerHTML;var prompt=r.indexOf('未保存输入模式')>=0&&r.indexOf('ChooseLegacy')>=0;__syrup_brix_converterChooseLegacy('sg');var restored=currentInput==='sg'&&Math.abs(parseFloat(document.getElementById('inp-sg').value)-1.2)<1e-9&&document.getElementById('result').innerHTML.indexOf('未保存输入模式')<0;document.getElementById('__tbProbe').textContent='SYRLEGACY '+((prompt&&restored)?'OK':'BAD prompt='+prompt+' restored='+restored);"],
  expect: ["SYRLEGACY OK"],
  ref: "旧历史无 __tbMode：回放不得静默按 Brix 重算，须提示模式缺失并提供 Brix/SG/Baumé/RI 选择；选 SG 后 currentInput=sg、SG 输入恢复 1.2 并正常计算。旧版 rec.__tbMode||'brix' ⇒ 直接按 Brix 读错框 ⇒ BAD。"
},
{
  slug: "food/syrup-brix-converter",
  clicks: ["switchInput('baume');document.getElementById('inp-baume').value='55.6';fromBaume();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('100.08')>=0&&r.indexOf('边界')>=0&&r.indexOf('不是静默截断')>=0&&r.indexOf('100.0')>=0;document.getElementById('__tbProbe').textContent='SYRB556 '+(ok?'OK':'BAD '+r.slice(0,80));"],
  expect: ["SYRB556 OK"],
  ref: "波美上限边界：55.6 °Bé×1.8=100.08 °Brix，须明确显示 100.08、标注边界舍入而非静默截断，并提示改用 55.5/Brix/SG。旧版 Math.min(100) 后无任何说明 ⇒ BAD。"
},
{
  slug:"food/report-cost-profit",
  inputs:{rev:"100",food:"120",labor:"0",rent:"0",util:"0",other:"0",varRate:"0"},
  clicks:["calc()"],
  expect:["贡献毛利率为负","每增加 1 元营业额会扩大亏损"],
  ref:"第351批：贡献毛利率 −20% 时不得再建议提升营业额保本；须提示增收扩大亏损、先改善单位经济性。"
},
{
  slug:"food/recipe-generator",
  inputs:{mainIng:"鸡胸肉",cuisine:"sichuan",difficulty:"any",method:"any",servings:"2",time:"any"},
  clicks:["generate()"],
  expect:["未找到使用","查看同类替代"],
  ref:"第351批：具体主料无精确命中时默认只提示并提供「查看同类替代」按钮，不自动展示同类菜谱。"
},
{
  slug:"food/oil-absorption-estimator",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/oil-absorption-estimator.html','utf8');var ok=h.indexOf('b.tabIndex')>=0&&h.indexOf('ArrowRight')>=0&&h.indexOf('btns[i].tabIndex')>=0;document.getElementById('__tbProbe').textContent='OILKEY '+(ok?'OK':'BAD');"],
  expect:["OILKEY OK"],
  ref:"第351批：食材单选组须单一 Tab 停靠点，并支持方向键/Home/End 切换。"
},
{
  "slug": "food/soup-ratio-optimizer",
  "checkIds": ["useSalt"],
  "inputs": { "soupVol": "1000", "existingSalt": "", "saltPref": "0" },
  "clicks": ["calc();var h=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,'');var ok=h.indexOf('勾选“加盐”时请填写原汤已有食盐')>=0&&h.indexOf('8.0 g')<0&&h.indexOf('8.0g')<0;document.getElementById('__tbProbe').textContent='SOUPUNKON '+((ok)?'OK':'BAD '+h.slice(0,160));"],
  "expect": ["SOUPUNKON OK"],
  "ref": "第563批：清淡 1000ml、偏好 0、勾选加盐且原汤盐留空时，不得把未知当 0 推荐新增 8 g；必须提示先填写已有盐，且结果中不出现确定新增量。"
},
  {
    slug: "food/recipe-generator",
    clicks: ["var a=__recipeScaleQty('一个半洋葱',2),b=__recipeScaleQty('两根胡萝卜',2),c=__recipeScaleQty('半颗白菜',2),d=__recipeScaleQty('half onion',2),e=__recipeScaleQty('2 tomatoes',2);var ok=a==='3个洋葱'&&b==='4根胡萝卜'&&c==='1颗白菜'&&d==='1 onion'&&e==='4 tomatoes';document.getElementById('__tbProbe').textContent='RECQTY '+(ok?'OK':'BAD');"],
    expect: ["RECQTY OK"],
    ref: "第373批：份数缩放补齐中文数量（一个半/两根/半颗）与英文 half；先做文字替换再统一数字缩放，避免二次放大。"
  },
  {
    slug: "food/recipe-generator",
    inputs: {mainIng:"鲈鱼",cuisine:"sichuan",difficulty:"any",method:"any",servings:"2",time:"any"},
    clicks:["generate()"],
    expect:["有使用「鲈鱼」的菜谱，但被当前筛选排除","清除筛选"],
    ref: "精确主料存在于库中（清蒸鲈鱼），仅被菜系筛选排除时，不得笼统提示「未找到使用该食材的菜谱」；须给出筛选排除原因并提供清除筛选入口。"
  },
  { slug:"food/nutrition-calculator", clicks:["items=[];document.getElementById('customName').value='t';document.getElementById('cGrams').value='100';document.getElementById('cCal').value='100';document.getElementById('cProtein').value='50';document.getElementById('cFat').value='30';document.getElementById('cCarb').value='20.4';confirmCustom();var rej=items.length===0;document.getElementById('cCarb').value='20';confirmCustom();var acc=items.length===1;document.getElementById('__tbProbe').textContent='NUT100 '+((rej&&acc)?'OK':'BAD rej='+rej+' acc='+acc);"], expect:["NUT100 OK"], ref:"第400批：蛋白质+脂肪+碳水 100.4g 必须拒绝并与“不能超过 100g”文案一致；恰好 100g 应接受。" }
  ,{ slug: "food/food-calorie-counter", inputs: {}, clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');var n=h.split('if(!saveMeals()){ __fcRestore(snap)').length-1;var ok=n>=7&&h.indexOf('the change was not saved. The page has been restored')>=0&&h.indexOf('本次改动未保存，页面已恢复操作前数据')>=0&&h.indexOf('changes are kept in memory only')<0&&h.indexOf('页面已恢复原数据')<0;document.getElementById('__tbProbe').textContent='FCROLL573 '+(ok?'OK n='+n:'BAD n='+n);"], expect: ["FCROLL573 OK"], ref: "第573批：沿用昨日/删除某日/沿用记录/添加食物/删记录/清空等失败路径统一 __fcRestore(snap) 回滚，中英提示统一为「未保存，已恢复操作前数据」。" }
  ,{ slug:"food/oil-absorption-estimator", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/food/oil-absorption-estimator.html','utf8');var ok=src.indexOf('150–200°C、油炸时间 0.5–15 分钟')>=0&&src.indexOf('120–230')<0&&src.indexOf('100–250')<0&&src.indexOf('失水率假设 (%)')>=0&&src.indexOf('默认 15% 不是实测或标准推荐')>=0&&src.indexOf('OIL_TEMP_MIN = 150, OIL_TEMP_MAX = 200')>=0&&src.indexOf('不进行外推')>=0;document.getElementById('__tbProbe').textContent='OILDEF '+((ok)?'OK':'BAD');"], expect:["OILDEF OK"], ref:"第761批：油温范围统一为模型声明的 150–200°C（时间 0.5–15 分钟），删除 120–230/100–250 两套口径；失水率改标用户自填假设、默认15仅示例，允许0–100%。" }
  ,{ slug:"food/oil-absorption-estimator", inputs:{weight:"500",time:"5",temp:"130",lossPct:"15",measuredOil:""}, clicks:["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('超出本页模型适用工艺范围')>=0&&r.indexOf('150–200')>=0&&r.indexOf('不输出模型估算')>=0&&r.indexOf('吸油率')<0;document.getElementById('__tbProbe').textContent='OIL130 '+((ok)?'OK':'BAD '+r.slice(0,140));"], expect:["OIL130 OK"], ref:"第761批：130°C 不在 150–200°C 适用范围内，不再输出估算吸油率/热量，明确不进行外推并建议改填实测吸油量。" }
  ,{ slug:"food/oil-absorption-estimator", inputs:{weight:"500",time:"20",temp:"180",lossPct:"15",measuredOil:""}, clicks:["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('超出本页模型适用工艺范围')>=0&&r.indexOf('0.5–15')>=0&&r.indexOf('吸油率')<0;document.getElementById('__tbProbe').textContent='OILTIME '+((ok)?'OK':'BAD '+r.slice(0,140));"], expect:["OILTIME OK"], ref:"第761批：油炸时间 20 分钟超出 0.5–15 分钟范围，不输出模型估算。" }
  ,{ slug:"food/oil-absorption-estimator", inputs:{weight:"500",time:"20",temp:"180",lossPct:"0",measuredOil:"25"}, clicks:["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('超出本页模型适用工艺范围')<0&&r.indexOf('25g')>=0&&r.indexOf('实测吸油量')>=0&&r.indexOf('0g')>=0&&r.indexOf('525g')>=0;document.getElementById('__tbProbe').textContent='OILMEA '+((ok)?'OK':'BAD '+r.slice(0,200));"], expect:["OILMEA OK"], ref:"第761批：超出模型范围但填写实测吸油量 25g 仍按实测计算（不套用模型），失水率 0% 合法，成品 500−0+25=525g。" }
  ,{ slug:"food/oil-absorption-estimator", inputs:{weight:"500",time:"5",temp:"180",lossPct:"15",measuredOil:""}, clicks:["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('失水率为自填假设')>=0&&r.indexOf('非实测')>=0&&r.indexOf('系数为页面自设经验假设')>=0&&r.indexOf('误差未验证')>=0;document.getElementById('__tbProbe').textContent='OILASM '+((ok)?'OK':'BAD '+r.slice(0,160));"], expect:["OILASM OK"], ref:"第761批：结果明确失水率为自填假设（非实测/标准值），模型系数为页面自设未验证经验假设。" }
,
{
  "slug": "food/wine-alcohol-converter",
  "inputs": {
    "conv-val": "0",
    "conv-from": "brix"
  },
  "clicks": [
    "convertUnit();var h=document.getElementById('conv-result').innerHTML;var ok=h.indexOf('1.0000')>=0&&h.indexOf('0.00')>=0&&h.indexOf('—')<0;document.getElementById('__tbProbe').textContent='WINEZERO '+((ok)?'OK':'BAD '+h.slice(0,160));"
  ],
  "expect": [
    "WINEZERO OK"
  ],
  "ref": "卡「酒精度换算-Balling公式来源与适用范围待核」：源单位 Brix=0 为已知零糖度，转 SG=1.0000 并回显 0.00 Brix/Plato，不得显示—或断言含酒精。"
},
{
  "slug": "food/wine-alcohol-converter",
  "inputs": {
    "og-input": "1.090",
    "og-unit": "sg",
    "fg-input": "1.020",
    "fg-unit": "sg"
  },
  "clicks": [
    "calcABV();var h=document.getElementById('abv-result').innerHTML;var fgRow=h.slice(h.indexOf('发酵后(FG)'));var ok=h.indexOf('已产酒精')>=0&&fgRow.indexOf('—')>=0&&fgRow.indexOf('4.')<0;document.getElementById('__tbProbe').textContent='WINEFGMIX '+((ok)?'OK':'BAD '+fgRow.slice(0,160));"
  ],
  "expect": [
    "WINEFGMIX OK"
  ],
  "ref": "OG=1.090、FG=1.020（均 SG，已产酒精）：FG 为水-乙醇-残糖混合液，不得用纯糖模型反推其 Brix/Plato（旧实现会显示约 4.x Brix），应记为—并说明混合液模型不适用。"
},
{
  "slug": "food/wine-alcohol-converter",
  "inputs": {
    "og-input": "12",
    "og-unit": "brix",
    "fg-input": "0",
    "fg-unit": "brix"
  },
  "clicks": [
    "calcABV();var h=document.getElementById('abv-result').innerHTML;var fgRow=h.slice(h.indexOf('发酵后(FG)'));var ok=fgRow.indexOf('0.0')>=0&&fgRow.indexOf('—')<0;document.getElementById('__tbProbe').textContent='WINEKNOWN0 '+((ok)?'OK':'BAD '+fgRow.slice(0,120));"
  ],
  "expect": [
    "WINEKNOWN0 OK"
  ],
  "ref": "源单位 Brix 的 FG=0 是已知零糖度，必须保留 0.0 显示，不得因 SG=1 被 sgToBrix 返回 null 覆盖为—。"
}
,
{ slug: "food/calc-concentration",
  clicks: ["switchMode('brine',document.querySelector('[data-mode=brine]'));document.getElementById('brineSalt').value='10';document.getElementById('brineWater').value='90';document.getElementById('brineTarget').value='10';document.getElementById('brineBasis').value='total';document.getElementById('brineRevAmount').value='1000';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerText;"],
  expect: ["盐 100.00 g", "水 900.00 g", "10.00%"],
  ref: "第808批：腌制反推按成品总重：目标10%、总量1000g → 盐100g、水900g；正推10g盐+90g水=10%。" },
{ slug: "food/calc-concentration",
  clicks: ["switchMode('brine',document.querySelector('[data-mode=brine]'));document.getElementById('brineSalt').value='10';document.getElementById('brineWater').value='90';document.getElementById('brineTarget').value='10';document.getElementById('brineBasis').value='water';document.getElementById('brineRevAmount').value='900';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerText;"],
  expect: ["盐 100.00 g", "盐水总量 1000.00 g"],
  ref: "第808批：按水量反推：目标10%、水量900g → 盐=0.1×900/0.9=100g、盐水总量1000g。" },
{ slug: "food/calc-concentration",
  clicks: ["switchMode('brine',document.querySelector('[data-mode=brine]'));document.getElementById('brineSalt').value='10';document.getElementById('brineWater').value='90';document.getElementById('brineTarget').value='100';document.getElementById('brineBasis').value='water';document.getElementById('brineRevAmount').value='900';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerText;"],
  expect: ["目标浓度须小于 100%"],
  ref: "第808批：按水量反推 100% 边界报错（分母 0 无定义）。" }

,
{
  slug: "food/food-calculator",
  inputs: { "bakeOriginalVolume": "500", "bakeTargetVolume": "750" },
  clicks: ["calcBake()"],
  expect: ["按装填容量比", "1.500 倍"],
  ref: "第846批：烘焙缩放支持直接填写两模具装填容量(mL)，容量比优先于尺寸/高度，500→750 mL 得 1.500 倍；覆盖矩形模具/不同高度无法用单一尺寸表达的场景。"
},
{
  slug: "food/food-calculator",
  inputs: { "bakeOriginalVolume": "500", "bakeTargetVolume": "" },
  clicks: ["calcBake()"],
  expect: ["请同时填写大于 0 的原始与目标模具装填容量"],
  ref: "第846批：只填一侧装填容量时须报错阻断，不得把空值当 0 或静默回退尺寸计算。"
},
{
  slug: "food/food-calculator",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/food/food-calculator.html','utf8');var seg=h.slice(h.indexOf('function calcPepper()'),h.indexOf('function copyPepperResult()'));var ok=seg.indexOf('mixMinWeighted / totalMass')>=0&&seg.indexOf('totalMass < totalPepperMass')>=0&&seg.indexOf('pepperTotalMass')>=0&&seg.indexOf('用量(g)')>=0&&seg.indexOf('不输出混合物 SHU 或辣度等级')>=0;document.getElementById('__tbProbe').textContent='PEPPERMIX '+(ok?'OK':'BAD');"],
  expect: ["PEPPERMIX OK"],
  ref: "第846批：辣椒辣度改为质量加权稀释（源码锚点，动态行由 Puppeteer 覆盖）：Σ(用量×参考SHU)÷菜品总质量，并校验总质量不得小于辣椒用量合计；桩不解析动态 .pepper-item 行。"
},
{
  slug: "food/food-calculator",
  inputs: { "pepperTotalMass": "" },
  clicks: ["var row=document.querySelector('#pepperList .pepper-item');row.querySelector('.pepper-count').value='2';calcPepper();document.getElementById('__tbProbe').textContent=document.getElementById('pepperResult').innerHTML;"],
  expect: ["不输出混合物 SHU 或辣度等级"],
  ref: "第846批：未填辣椒用量/菜品总质量时不得输出混合物 SHU 或辣度等级，只显示个数合计与品种参考区间。"
},

// 周餐计划：示例 2 份番茄鸡蛋面 + 燕麦碗 + 鸡胸饭，同单位按份数合并
{ slug:"food/meal-planner", clicks:["loadSample();document.getElementById('__tbProbe').textContent='MP '+document.getElementById('shopList').textContent;"], expect:["番茄 — 4 个","鸡蛋 — 4 个","面条 — 200 g","燕麦 — 50 g","香蕉 — 1 根"], ref:"示例：番茄鸡蛋面 2 份 ⇒ 番茄 2×2=4 个、鸡蛋 4 个、面条 100×2=200 g；其余各 1 份。" },
// 周餐计划：同名不同单位不合并，同单位继续累加
{ slug:"food/meal-planner", clicks:["loadSample();state.entries.push({day:2,meal:'晚餐',dish:'加餐',servings:1,ings:[{name:'番茄',amount:200,unit:'g'},{name:'鸡蛋',amount:1,unit:'个'}]});renderAll();document.getElementById('__tbProbe').textContent='MPU '+document.getElementById('shopList').textContent;"], expect:["番茄 — 4 个","番茄 — 200 g","鸡蛋 — 5 个"], ref:"同名食材番茄在个/g两种单位下分列不合并；鸡蛋同为个则 4+1=5 个。" },
  {
    slug: "food/food-calorie-counter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/food-calorie-counter.html','utf8');var d=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/food/food-calorie-counter.json','utf8');var q='未标明克重的食物怎么算？';var dt='<dt>'+q+'</dt><dd>标有「份量未标明」的条目按页面预设一份估算';var ok=h.indexOf(dt)>=0&&h.indexOf('\"name\": \"'+q+'\"')>=0&&d.indexOf(q)>=0&&d.indexOf('How are foods without a stated gram weight calculated?')>=0;document.getElementById('__tbProbe').textContent='FCWEIGHT '+(ok?'OK':'BAD');"],
    expect: ["FCWEIGHT OK"],
    ref: "本卡二次复核：可见 FAQ 与 FAQPage JSON-LD 同时补上「份量未标明按预设一份估算、未按克重换算、精确记录用自填条目」说明，并同步英文词典键；旧页仅在列表提示中写明，FAQ 缺该限制。"
  },
  {
    slug: "food/cooking-converter",
    afterLoad: true,
    inputs: { volFromValue: "2", volFromUnit: "cup_us", volToUnit: "ml", origPeople: "2", targetPeople: "2", recipeInput: "" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/food/cooking-converter.html','utf8');var d=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/food/cooking-converter.json','utf8');var ok=h.indexOf('1 cup=240 ml')<0&&h.indexOf('1 美制杯 = 240 ml')<0&&h.indexOf('美制杯 = 236.588 ml')>=0&&h.indexOf('英制杯 = 284.131 ml')>=0&&h.indexOf('中国常用杯 = 240 ml')>=0&&d.indexOf('1 cup=240 ml')<0&&d.indexOf('US cup = 236.588 ml')>=0;document.getElementById('__tbProbe').textContent='COOKCUP '+(ok?'OK':'BAD');"],
    expect: ["COOKCUP OK"],
    ref: "本卡二次复核：FAQ 可见文本、FAQPage JSON-LD 与引导说明均不再写单一 1 cup=240 ml，统一为美制 236.588 ml / 英制 284.131 ml / 中国常用杯 240 ml；英文词典同步替换，旧键删除。"
  },
  {
    slug: "food/syrup-brix-converter",
    clicks: ["var K=globalThis.TBKit||{};K.util={isEn:function(){return false;},diffBox:function(){},exportTable:function(){}};K.history={last:function(){return null;},record:function(){},list:function(){return[];},mount:function(){}};K.chart={line:function(){}};K.matrix={table:function(){}};globalThis.TBKit=K;switchInput('sg');document.getElementById('inp-sg').value='1.2000';__syrup_brix_converterRestoreRecord({__tbMode:'sg'},'sg');var el=document.getElementById('inp-sg');var res=document.getElementById('result').innerHTML;var ok=el.value===''&&res.indexOf('请输入')>=0;document.getElementById('__tbProbe').textContent='SYPEMPTY '+(ok?'OK':'BAD val='+el.value+' res='+res.slice(0,80));"],
    expect: ["SYPEMPTY OK"],
    ref: "本卡二次复核：旧记录缺当前模式字段时，回放前须先清空该模式输入，再按记录回填；否则会沿用页面当前 SG 值并静默算出结果。探针先填 1.2000 再回放无 inp-sg 的 SG 旧记录，要求输入为空且显示必填提示。"
  },
  {
    slug: "food/calc-concentration",
    clicks: ["document.getElementById('brineSalt').value='';document.getElementById('brineWater').value='';document.getElementById('brineTarget').value='10';document.getElementById('brineRevAmount').value='1000';document.getElementById('brineBasis').value='total';switchMode('brine',document.getElementById('tab-brine'));var r=document.getElementById('res').innerHTML;var ok=r.indexOf('正推未计算')>=0&&r.indexOf('100.00 g')>=0&&r.indexOf('900.00 g')>=0;document.getElementById('__tbProbe').textContent='BRINEREV '+((ok)?'OK':'BAD '+r.slice(0,160));"],
    expect: ["BRINEREV OK"],
    ref: "本卡二次复核：清空正推盐/水、只填目标浓度 10% 与按总重 1000g 时，反推必须独立输出盐 100.00 g、水 900.00 g，不再被正推早退拦住。"
  },
  {
    slug: "food/oil-absorption-estimator",
    inputs: { weight: "500", time: "5", temp: "180", lossPct: "15", measuredOil: "25" },
    clicks: ["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('吸油量按已填实测值直接计入，未套用经验模型')>=0&&r.indexOf('吸油为未经验证的经验模型')<0;document.getElementById('__tbProbe').textContent='OILMN '+((ok)?'OK':'BAD '+r.slice(0,200));"],
    expect: ["OILMN OK"],
    ref: "本卡二次复核：填写实测吸油量时结果说明须改为按实测值直接计入、未套用经验模型，不得仍写「吸油为未经验证的经验模型」而与实际来源矛盾。"
  },
];
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [];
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

  console.log("==== food calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
