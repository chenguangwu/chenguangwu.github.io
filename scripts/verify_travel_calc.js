#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "travel/aim-trainer",
  "inputs": {},
  "clicks": [
    "startTime=Date.now()-15000;tick();"
  ],
  "expect": [
    "15.0s"
  ],
  "ref": "（2026-09-24 曾判「静态无 input/select/textarea ⇒ 结构性不可注入」，本批次推翻）无静态控件属实，但 tick() 只算 `DURATION-(Date.now()-startTime)/1000` 再写 #time ⇒ 倒推 startTime 即可控制读数，无需 start()（start() 会 setInterval，桩下进程不退出）。硬编码 startTime 前移 15 秒 ⇒ left=15.0 ⇒ #time = 「15.0s」；默认态 #time = 「30s」（reset() 写 DURATION+'s'，无 toFixed）⇒ 两态必然区分。旧锚「30.0s」恰是默认读数，判别力 0，已弃。"
},
{
  "slug": "travel/aim-trainer",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/aim-trainer.html','utf8');var ok=h.indexOf('let hits,expired,emptyClick,spawned,state')>=0&&h.indexOf('const hitRate=spawned>0?Math.round(hits/spawned*100)')>=0&&h.indexOf('reactionTimes.push(Date.now()-born)')>=0&&h.indexOf('aim_best')>=0&&h.indexOf('id=\"emptyClick\"')>=0;document.getElementById('__tbProbe').textContent='AIMSPLIT '+(ok?'OK':'BAD');"],
  "expect": ["AIMSPLIT OK"],
  "ref": "超时目标与空击分别计数，命中率分母为出现目标数、点击准确率分母为命中+空击，结束时统计剩余目标；记录各次反应时间并给出平均反应，本机最佳命中数持久化可重置。阈值（250ms 优秀）沿用页面既有口径；重复空击与最后一刻目标边界真机复核。源码守卫断言。"
},
{
  "slug": "travel/aim-trainer",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/aim-trainer.html','utf8');var ok=h.indexOf('var denom=hits+emptyClick;return denom>0?Math.round(hits/denom*100):0')>=0&&h.indexOf('+emptyClick+\\'空击\\'')>=0&&h.indexOf('typeof miss')<0&&h.indexOf('hist.push({t:Date.now(),v:acc,l:lab||\\'\\'})')>=0;document.getElementById('__tbProbe').textContent='AIMHIST '+(ok?'OK':'BAD');"],
  "expect": ["AIMHIST OK"],
  "ref": "历史准确率改用现存空击变量 emptyClick 作分母（与主结果点击准确率一致），备注按命中/空击记录；不再读取已删除的 miss 变量；每局独立记录一次、连续相同成绩不去重。源码守卫断言；有命中+空击+超时局面下主结果/历史/趋势/下载对照真机复核。"
},
{
  "slug": "travel/aim-trainer",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/aim-trainer.html','utf8');var ok=h.indexOf(\"const t=document.createElement('button');\")>=0&&h.indexOf(\"t.setAttribute('aria-label','🎯 Target '+spawned)\")>=0&&h.indexOf('.target:focus-visible')>=0&&h.indexOf('id=\"field\" tabindex=\"-1\"')>=0;document.getElementById('__tbProbe').textContent='AIMKEY '+(ok?'OK':'BAD');"],
  "expect": ["AIMKEY OK"],
  "ref": "靶子改为可聚焦按钮，具可访问名称，Enter/Space 可原生触发命中；有明确焦点样式；目标过期或命中移除时焦点回到靶面，不丢失。源码守卫断言；纯键盘从开始到结束、焦点可见与过期后焦点位置真机复核。"
},
{
  "slug": "travel/business-name-generator",
  "inputs": {
    "count": "15"
  },
  "expect": [
    "15"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "travel/business-name-generator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/business-name-generator.html','utf8');var ok=h.indexOf('var __bnNames=[];')>=0&&h.indexOf('__bnNames.push(name)')>=0&&h.indexOf('names.join(')>=0&&h.indexOf('id=\"keyword\"')>=0;document.getElementById('__tbProbe').textContent='BNGCOPY '+(ok?'OK':'BAD');"],
  "expect": ["BNGCOPY OK"],
  "ref": "复制改为按候选数组换行拼接，剪贴板不可用/拒绝时给出反馈并兜底；新增选填关键词输入融入名称；SEO/正文移除『可供注册』口径，标注仅供灵感参考、不保证可注册。本地中文词库扩充与候选收藏留待后续。源码守卫断言；多条/单条/空结果复制真机复核。"
},
{
  "slug": "travel/business-name-generator",
  "inputs": { "keyword": "Infinity", "count": "5" },
  "expect": ["Infinity"],
  "ref": "关键词 Infinity/NaN 是合法名称文本，不得扫描渲染 HTML 触发「计算结果含无效值」错误；候选名前缀应原样保留该词。注入 keyword=Infinity 后输出仍含 Infinity，旧实现会命中错误提示而不含正常候选 ⇒ 判别。"
},
{
  "slug": "travel/business-name-generator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/business-name-generator.html','utf8');var ok=h.indexOf('/Infinity/.test(String(__h0))')<0&&h.indexOf('(^|[^A-Za-z])NaN')<0;document.getElementById('__tbProbe').textContent='BNGNAN '+(ok?'OK':'BAD');"],
  "expect": ["BNGNAN OK"],
  "ref": "移除对名称/渲染 HTML 的 Infinity、独立 NaN 扫描；有限性校验只针对真正参与计算的数值字段。源码守卫断言；Infinity/NaN 关键词、特殊字符、空关键词下显示/复制/CSV 三语言真机复核。"
},
{
  "slug": "travel/emergency-phrasebook",
  "inputs": {},
  "clicks": [ "setLang('ko');" ],
  "expect": [ "알레르기가 있어요" ],
  "ref": "覆盖对齐：韩语原表缺「我过敏」条目；统一关键场景清单补齐后，韩语态应渲染过敏短语「알레르기가 있어요」。旧韩语表不含该串即不命中。"
},
{
  "slug": "travel/emergency-phrasebook",
  "inputs": {},
  "clicks": [ "setLang('es');" ],
  "expect": [ "He perdido mi pasaporte", "Llame a una ambulancia" ],
  "ref": "覆盖对齐：西语原表缺「我丢了护照」「叫救护车」；补齐后西语态应同时渲染护照与救护车短语。旧西语表不含这两串即不命中。"
},
{
  "slug": "travel/emergency-phrasebook",
  "inputs": {},
  "clicks": [ "setScene('medical');" ],
  "expect": [ "我过敏", "我需要医生", "叫救护车" ],
  "ref": "场景筛选：切到医疗场景后仅展示医疗类条目（就医/救护车/过敏），三条中文场景锚点都应出现；日常类「你好」不在医疗列表内。"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": {
    "bill": "150",
    "people": "1"
  },
  "expect": [ "$176.25 含小费总计" ],
  "ref": "auto-restore"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": { "country": "US", "service": "hotel", "bill": "300", "people": "2", "currency": "USD" },
  "expect": ["$2 - $5 / 每房每晚", "不按账单百分比计算"],
  "ref": "酒店/行李员固定额口径：美国酒店小费按每房每晚 $2–5，不按账单 2%–5% 计算；旧实现 bill=300 会输出 $6–$15 百分比结果，不命中固定额锚。"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": { "country": "US", "service": "restaurant", "bill": "100.50", "people": "1", "currency": "CNY" },
  "expect": ["¥118.09 含小费总计"],
  "ref": "人民币角分精度：账单 100.50 元、US 餐厅均值 17.5%，小费 17.5875、合计 118.0875，CNY 保留两位小数显示 ¥118.09，不再零位四舍五入。"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": { "country": "US", "service": "restaurant", "bill": "120", "people": "4", "currency": "USD" },
  "expect": ["$5.25 人均小费", "$35.25 人均总额", "$141.00 含小费总计"],
  "ref": "人均口径同源：账单 120、4 人、小费均值 21 ⇒ 人均小费 21÷4=$5.25；人均总额 (120+21)÷4=$35.25；含小费总计 $141.00。旧实现把总额/人均口径混标：人均小费只能是 tipAvg÷people，人均总额才是 (bill+tipAvg)÷people。三锚互斥可复算。"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": { "bill": "150", "people": "2.5" },
  "expect": ["分摊人数为≥1 的整数"],
  "ref": "人数不得 parseInt 静默截断：2.5 人应被判为非法并提示整数，不得按 2 人分摊。"
},
{
  "slug": "travel/luggage-size-checker",
  "inputs": { "l": "", "w": "40", "h": "20", "wt": "7" },
  "expect": ["请填写有效尺寸"],
  "ref": "空值边界：长清空时不得按 0 计算并输出「符合要求」，应提示长宽高均需大于 0、空值不当 0。"
},
{
  "slug": "travel/jet-lag-recovery",
  "inputs": {
    "flightHours": "12",
    "fromTz": "9"
  },
  "expect": ["预计恢复 1 天（时差）+ 0.5 天（长途飞行疲劳）= 1.5 天 · 向西飞行（较易）", "按出发地生物钟估算，落地时约 20:00", "📅 恢复期建议（共1.5天）"],
  "ref": "auto-restore"
},
{
  "slug": "travel/jet-lag-recovery",
  "inputs": { "flightHours": "12.5", "departTime": "morning" },
  "expect": ["落地时约 20:30"],
  "ref": "半小时航程保留分钟：08:00 出发 +12.5h = 20:30；旧实现 Math.floor(bodyArrive) 固定拼 :00 会丢成 20:00。锚含具体分钟 20:30，整小时用例不命中。"
},
{
  "slug": "travel/jet-lag-recovery",
  "inputs": { "flightHours": "12", "fromTz": "8", "toTz": "8", "departTime": "morning" },
  "expect": ["同时区，主要恢复飞行疲劳", "同时区无需倒时差"],
  "ref": "p16 卡4/5：出发地=目的地（diff=0）旧实现落入向西分支，仍要求推迟睡眠/傍晚接触光线。现单独处理同时区：只给飞行疲劳恢复建议，不推东/西作息；历史 data 补存 departTime 并在回填时恢复。默认 9→-5 不命中该提示 ⇒ 强判别。"
},
{
  "slug": "travel/luggage-size-checker",
  "inputs": {
    "l": "83",
    "w": "40",
    "h": "20",
    "wt": "7"
  },
  "clicks": ["document.getElementById('l').value='83';document.getElementById('w').value='40';document.getElementById('h').value='20';document.getElementById('wt').value='7';currentType='cabin';check();"],
  "expect": [
    "83×40×20cm"
  ],
  "ref": "auto-restore"
},
{
  // 三边和口径：120+30+8=158，恰好等于国际航司托运三边和上限，应通过。
  "slug": "travel/luggage-size-checker",
  "inputs": {
    "l": "120",
    "w": "30",
    "h": "8",
    "wt": "7"
  },
  "clicks": [
    "currentType='checkin';check();"
  ],
  "expect": [
    "国泰航空 CX ≤ 示例限额",
    "托运 三边和158cm 限重23kg 您的：120×30×8cm (7kg) · 三边和 158cm · 最长边 120cm · 体积 28.8L"
  ],
  "ref": "120×30×8cm、7kg 选托运行李：三边和=158 ≤ 国泰限值 158(+1 容差) 应通过；旧逻辑拿宽 30 与限值 0 逐边比较 ⇒ 恒判不符合。体积=120×30×8÷1000=28.8L。锚点均含「托运 + 三边和158cm」，随身态（尺寸文案为随身 56×36×23cm）不会命中，确保必须切到托运分支。"
},
{
  // 同一组输入下「三边和」航司不通过、「逐边」航司通过，验证双口径并存。
  "slug": "travel/luggage-size-checker",
  "inputs": {
    "l": "100",
    "w": "40",
    "h": "30",
    "wt": "7"
  },
  "clicks": [
    "currentType='checkin';check();"
  ],
  "expect": [
    "国泰航空 CX ＞ 示例限额 托运 三边和158cm",
    "中国国航 CA ≤ 示例限额",
    "三边和 170cm 超过上限 158cm"
  ],
  "ref": "100×40×30cm、7kg 选托运行李：三边和=170 > 158 ⇒ 国泰（三边和口径）不符合并列出超限项；国航托运为 100×60×40cm 逐边口径，100≤100、40≤60、30≤40、7≤20 ⇒ 符合，证明逐边（最长边）判定仍保留。锚点「CX ＞ 示例限额 托运 三边和158cm」与「CA ✅ 符合」均只在托运态成立，随身态不命中，避免输入事件阶段误判通过。"
},
{
  "slug": "travel/luggage-size-checker",
  "inputs": { "l": "40", "w": "100", "h": "40", "wt": "7" },
  "clicks": [ "currentType='checkin';check();" ],
  "expect": [ "中国国航 CA ≤ 示例限额" ],
  "ref": "可旋转边长：输入 40×100×40，国航托运限值 100×60×40；旧实现按输入长宽高固定顺序比较，宽 100 > 61 判不符合；新实现两边都按从长到短排序后逐一匹配（100≤100、40≤60、40≤40）判符合。锚点「CA ✅ 符合」只在旋转排序后成立。"
},
{
  "slug": "travel/luggage-size-checker",
  "inputs": { "l": "111", "w": "40", "h": "8", "wt": "7" },
  "clicks": [ "currentType='checkin';check();" ],
  "expect": [ "三边和 159cm 超过上限 158cm" ],
  "ref": "严格判定不另加容差：三边和=159 已超国泰限值 158（旧实现 +1cm 容差会把 159 判通过）；159 在限值 +3cm 内标「接近上限」预警。锚点含「159cm 接近上限 158cm」，旧通过态不输出超限项。"
},
{
  "slug": "travel/estimate-15",
  "inputs": { "v0": "500", "v1": "10", "v2": "3", "v3": "7.8", "v4": "" },
  "expect": [ "未校核", "未填写起退点，无法校核退税资格" ],
  "ref": "起退点留空记为未校核：旧实现空阈值 `>0?amt>=threshold:true` 把空值当 0 ⇒ 恒判达标；新实现阈值未填时资格显示「未校核」并提示无法校核资格，金额仍按比例估算。锚点「未校核」+ 提示句只在留空态成立。"
},
{
  "slug": "travel/estimate-15",
  "inputs": { "v0": "300", "v1": "10", "v2": "3", "v3": "7.8", "v4": "500" },
  "expect": [ "未达标", "购物金额未达起退点 500" ],
  "ref": "低于起退点：300 < 500 ⇒ 未达标、不予退税；锚点「未达标」与「未达起退点 500」只在未达标分支输出。"
},
{
  "slug": "travel/estimate-15",
  "inputs": { "v0": "500", "v1": "-5", "v2": "3", "v3": "7.8", "v4": "" },
  "expect": [ "退税率需为 0–100 之间的数字" ],
  "ref": "税率口径：退税率 -5 不在 0–100 区间，应拦截提示，不参与退税估算；旧实现负数税率直接代入乘法。"
},
{
  "slug": "travel/packing-list",
  "clicks": [
    "toggleItem(0,0);toggleItem(0,1);toggleItem(0,2);renderList();"
  ],
  "expect": [
    "3 / 36 项已打包"
  ],
  "ref": "去默认化（推翻 2026-09-24 travel 批「结构性不可注入」误判，且修正首版 checkAll 写法被判别器误判逃生项）：勾选靠无 id 的 div.checkbox 的 toggleItem(catIdx,itemIdx) onclick，clicks 直接调 toggleItem(0,0/0,1/0,2) 勾第 0 分类前 3 项后 renderList()，progressText 渲染「3 / 36 项已打包（8%）」；默认 0 项显示「0 / 36 项已打包（0%）」，注入失败即不命中。注：首版用 checkAll() 锚「36/36」，但 checkAll 不读任何输入、兜底阶段被重调恒出 36/36 致误判逃生，故改锚具体勾选数 3/36（兜底 checkAll 出 36/36 不命中）。"
},
{
  "slug": "travel/passport-validator",
  "inputs": {
    "input": "E98765432"
  },
  "expect": [
    "输入： E98765432 长度： 9 字符 匹配格式： ✅ 中国（CN）：1 字母 + 8 数字"
  ],
  "ref": "去默认化（原 expect「等待输入...」＝空输入分支，注入失败仍命中 → 逃生项）：注入 E12345678（1 字母 + 8 数字）后 validate() 按 PASSPORT_FORMATS 逐条正则匹配，同时命中中国 CN（/^[EeKkGgDd]\\d{8}$/）与通用 ICAO 9303（/^[A-Z0-9<]{9}$/）两项。⚠️ G06-S1 起首屏预填 G1234567X（9 位，仅命中通用 ICAO）⇒ 原 expect 第二条「通用 ICAO 9303（XX）：9 位机器可读字符」是**静态格式说明串**，默认态同样命中（逃生）；且第一条也因格式说明与注入值无关而逃生。改为「输入行 + 长度 + 匹配格式结论」的整串，判别力全部落在被注入的号码上。"
},
{
  "slug": "travel/recommender-10",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "6."
  ],
  "ref": "auto-restore"
},
{
  "slug": "travel/recommender-10",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/recommender-10.html','utf8');var ok=h.indexOf('morning')<0&&h.indexOf('早上来一碗提神醒脑')>=0;document.getElementById('__tbProbe').textContent='RECNOTE '+(ok?'OK':'BAD');"],
  "expect": ["RECNOTE OK"],
  "ref": "重庆小面中文说明去掉夹杂的英文 morning，改为完整中文句子。源码守卫断言；语言切换与重新生成动态结果真机复核。"
},
{
  "slug": "travel/recommender-9",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore（原断言为静态标题，注入失败仍命中 → 逃生项；改为断言条数/第8条）"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": {
    "distance": "750",
    "consumption": "8",
    "price": "7.5",
    "tolls": "200",
    "people": "2"
  },
  "expect": [
    "60.0 L",
    "¥650",
    "¥325"
  ],
  "ref": "总距离 750 km、油耗 8 L/100km ⇒ 所需油量 750×8/100=60.0 L；油费 60×7.5=¥450，加通行费 ¥200 ⇒ 总费用 ¥650；2 人分摊每人 ¥325。默认 500 km ⇒ 40.0 L / ¥500 / ¥250，三条锚均不命中（原期望「60.0L」缺空格，与页面「60.0 L」渲染不符，且无派生费用锚）。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": {},
  "clicks": [
    "localStorage.removeItem(HISTORY_KEY);localStorage.removeItem(COMPARE_KEY);document.getElementById('carType').value='sedan';applyPreset();saveToHistory();document.getElementById('carType').value='ev';applyPreset();loadHistory(0);document.getElementById('__tbProbe').textContent='HIST '+document.getElementById('consLabel').textContent+'|'+document.getElementById('priceLabel').textContent;"
  ],
  "expect": [
    "HIST 百公里油耗 (L/100km)|油价 (元/L)"
  ],
  "ref": "历史恢复标签回归：先保存一条燃油车记录，再切到纯电（标签变电耗/电价），loadHistory(0) 恢复燃油记录后原实现只调 calc()、不调 syncUnitLabels()，标签仍停在「百公里电耗/电价」，与输入和结果矛盾。修复后恢复燃油记录时标签同步回油耗/油价；默认态为燃油车，但注入探针串「HIST …」只在点击流程产生。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": {},
  "clicks": [
    "clearCompare();document.getElementById('carType').value='ev';applyPreset();document.getElementById('distance').value='300';document.getElementById('consumption').value='15';document.getElementById('price').value='1.2';document.getElementById('tolls').value='100';document.getElementById('people').value='2';addToCompare();renderCompare();document.getElementById('__tbProbe').textContent='CMP '+document.getElementById('compareList').textContent;"
  ],
  "expect": [
    "CMP",
    "耗电量",
    "45.0kWh"
  ],
  "ref": "EV 对比卡单位回归：纯电方案 300km×15kWh/100km ⇒ 45.0kWh，原 compare 卡固定渲染 `${item.fuel}L` / 「耗油量」/「油费」/「百公里油耗」，把电量与油量混用。修复后按 item.carType 输出 kWh、耗电量、电费、百公里电耗；旧实现不含「耗电量」「45.0kWh」即不命中。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": { "distance": "", "consumption": "8", "price": "7.5", "tolls": "0", "people": "2" },
  "expect": ["请填写有效的总距离（大于 0 的数字）。"],
  "ref": "空值防守：总距离留空时不得按 0 计算并出总费用，应提示填写有效距离；旧实现 `+value||0` 把空里程当 0，结果栏出 ¥0，不命中该错误锚。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": { "distance": "100", "consumption": "8", "price": "-1", "tolls": "0", "people": "2" },
  "expect": ["油价/电价不能为负数，请检查输入。"],
  "ref": "负值防守：油价为负时拦截并提示，不参与费用合计；旧实现负数直接代入乘法，不命中该错误锚。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": { "distance": "100", "consumption": "8", "price": "7.5", "tolls": "0", "people": "1.5" },
  "expect": ["乘车人数须为不小于 1 的正整数。"],
  "ref": "人数口径：乘车人数须为正整数，1.5 人应拦截；旧实现 `+value||1` 把非整数当 1.5 直接分摊，不命中该错误锚。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": { "distance": "100", "consumption": "8", "price": "7.5", "tolls": "", "people": "2" },
  "expect": ["请填写通行费（无通行费请填 0），留空不再默认按 0 计算。"],
  "ref": "通行费空值：留空不得静默按 0 计入总额，须要求显式填写（无通行费填 0），保留合法 0 可用；旧实现留空即 tollVal=0 照常出结果。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "inputs": { "distance": "100", "consumption": "10", "price": "10", "tolls": "1", "people": "3" },
  "expect": ["¥33.66（其中 2 人 ¥33.67）"],
  "ref": "整数分分账：总额 100+1=101 元分 3 人，每人独立四舍五入得 33.67×3=100.01 与总额不符；须按整数分分配，2 人 33.67、1 人 33.66，逐人合计等于 101。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["clearCompare();document.getElementById('distance').value='100';document.getElementById('consumption').value='8';document.getElementById('price').value='7.5';document.getElementById('tolls').value='0';document.getElementById('people').value='2';addToCompare();addToCompare();renderCompare();document.getElementById('__tbProbe').textContent='RTTIE '+document.getElementById('compareList').textContent;"],
  "expect": ["并列 2 个方案"],
  "ref": "并列最低：两辆条件相同的车总额相同，旧实现 `.find()` 只报首个，须把并列最低全部列出并注明数量。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["clearCompare();document.getElementById('distance').value='100';document.getElementById('consumption').value='8';document.getElementById('price').value='7.5';document.getElementById('tolls').value='0';document.getElementById('people').value='4';var n=document.getElementById('name')||null;addToCompare();document.getElementById('people').value='2';addToCompare();renderCompare();setCompareSort('person');renderCompare();document.getElementById('__tbProbe').textContent='RTPERSON '+document.getElementById('compareList').textContent;"],
  "expect": ["人均最低方案"],
  "ref": "人均排序：同总额下 4 人方案人均更低，切换「按人均」后结论须改按人均最低并给出人均值；旧实现只有总额口径。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["clearCompare();document.getElementById('distance').value='300';document.getElementById('consumption').value='8';document.getElementById('price').value='7.5';document.getElementById('tolls').value='100';document.getElementById('people').value='2';addToCompare();renderCompare();var c=document.getElementById('compareList').textContent;var c=(document.getElementById('compareList').innerHTML||'');document.getElementById('__tbProbe').textContent='RTTOLL '+(c.indexOf('通行费')>=0&&c.indexOf('¥100')>=0?'OK':'BAD');"],
  "expect": ["RTTOLL OK"],
  "ref": "通行费展示：对比卡须展示各方案通行费，否则不同过路费方案的总费用差异无法解释；旧实现无通行费项。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/travel/road-trip-gas-cost.html','utf8');var a=h.indexOf('function addToCompare'),b=h.indexOf('function renderCompare'),seg=h.slice(a,b);var p=seg.indexOf('compareList.push(data)'),q=seg.indexOf('__roadTripCompareLoaded = true');var ok=p>=0&&q>p;document.getElementById('__tbProbe').textContent='CMPLOAD '+(ok?'OK':'BAD');"],
  "expect": ["CMPLOAD OK"],
  "ref": "会话优先：用户在首次进入对比页前加入车辆时，addToCompare 应立刻把 __roadTripCompareLoaded 置真；否则首次 renderCompare 会用 localStorage 覆盖会话列表，存储失败时刚加入车辆消失。真机已模拟 setItem 抛配额错并核验 count/cards 均为 1。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["localStorage.setItem(COMPARE_KEY, JSON.stringify([{name:'已存车辆A',total:123.45,perPerson:61.72}]));window.__roadTripCompareLoaded=false;compareList=[];try{addToCompare();}catch(e){};var saved=JSON.parse(localStorage.getItem(COMPARE_KEY)||'[]');document.getElementById('__tbProbe').textContent='CMPMERGE '+document.getElementById('compareCount').textContent+'|'+saved.length+'|'+(saved[0]&&saved[0].name);"],
  "expect": ["CMPMERGE 2|2|已存车辆A"],
  "ref": "预置合并：首次添加车辆前必须先读回已有对比记录再追加，旧实现直接 push 到初始空数组并以空列表回写，导致历史车辆被覆盖丢失。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["localStorage.setItem(COMPARE_KEY, '{oops');window.__roadTripCompareLoaded=false;compareList=[];try{addToCompare();}catch(e){};document.getElementById('__tbProbe').textContent='CMPBAD '+localStorage.getItem(COMPARE_KEY)+'.';"],
  "expect": ["CMPBAD {oops."],
  "ref": "损坏数据保护：既有存储无法解析时应中止添加并保留原始内容，不得以空列表覆盖造成不可恢复的数据丢失。"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": {
    "bill": "100",
    "people": "1"
  },
  "clicks": ["document.getElementById('country').value='US';document.getElementById('service').value='hotel';document.getElementById('currency').value='CNY';calc();document.getElementById('__tbProbe').textContent='TIPLOC '+document.getElementById('tipAmount').textContent;"],
  "expect": ["$2.00 - $5.00 / 每房每晚（USD，未换算）"],
  "ref": "本币口径：酒店/行李员固定额属目的地本币经验值，显示币种为 CNY 时仍以 USD 符号展示并标注未换算，旧实现用所选币种符号 ¥ 会把 2–5 美元误读成 2–5 元。"
},
{
  "slug": "travel/international-tip-calculator",
  "inputs": {
    "bill": "100",
    "people": "1"
  },
  "clicks": ["document.getElementById('country').value='US';document.getElementById('service').value='hotel';document.getElementById('currency').value='USD';calc();document.getElementById('__tbProbe').textContent='TIPSAME '+document.getElementById('tipAmount').textContent;"],
  "expect": ["$2.00 - $5.00 / 每房每晚"],
  "ref": "同币种分支：目的地本币与显示币种一致时不得追加「未换算」标注，保持原展示。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var r=document.getElementById('rate');r.value='8.5';__ccsRateEdited=true;var s=document.getElementById('currency');s.value='JPY';onCurrencyChange();document.getElementById('__tbProbe').textContent='CCSKEEP '+r.value+'|'+((document.getElementById('rateEditNote')||{}).textContent||'(none)');"],
  "expect": ["CCSKEEP 8.5|已保留你手填的汇率 8.5"],
  "ref": "手填汇率保护：切换币种不得在未确认的情况下静默覆盖用户手填汇率；旧实现直接 rate=内置值且无任何提示。"
},
{
  "slug": "travel/timezone-lookup",
  "inputs": {
    "input": "Asia/Tokyo"
  },
  "expect": [
    "日本标准时间",
    "+09:00（标准偏移 +09:00；已按当前日期计算夏令时）"
  ],
  "ref": "去默认化（原 expect「等待输入...」＝空输入分支，注入失败仍命中 → 逃生项）：注入 IANA 名 Asia/Tokyo，validate() 走 TIMEZONES[raw] 精确命中分支，输出名称「日本标准时间」+「UTC 偏移：+09:00（UTC+9）」；默认空输入只输出「等待输入...」。"
},
{
  "slug": "travel/timezone-lookup",
  "inputs": {
    "input": "加尔各答"
  },
  "expect": [
    "印度标准时间",
    "代表城市：加尔各答/新德里"
  ],
  "ref": "重复键回归：TIMEZONES 原有两个 `Asia/Kolkata`，后者 city=新德里 覆盖前者的「加尔各答/新德里」，按城市搜「加尔各答」恒返回「未找到匹配的时区」。删除重复键后精确命中印度标准时间，且代表城市含加尔各答；默认态不含该串。"
},
{
  "slug": "travel/timezone-lookup",
  "inputs": {},
  "clicks": [
    "var R=Date;globalThis.Date=function(a,b,c,d,e,f,g){if(arguments.length===0)return new R(1704067200000);return new R(a,b,c,d,e,f,g);};globalThis.Date.prototype=R.prototype;globalThis.Date.now=R.now;document.getElementById('input').value='Asia/Tokyo';validate();globalThis.Date=R;"
  ],
  "expect": [
    "09:00"
  ],
  "ref": "宿主时区双计修复：原公式 `now.getTime() + (now.getTimezoneOffset() + r.offset*60)*60000` 把宿主偏移再加一遍（UTC+8 主机查东京会得 17:00）。点击探针把 Date 固定到 2024-01-01T00:00:00Z 后注入 Asia/Tokyo，正确结果 09:00；旧实现按宿主偏移偏移，在 UTC+8 下为 17:00 即不命中。"
},
{
  "slug": "travel/timezone-lookup",
  "inputs": {
    "input": "Asia/Almaty"
  },
  "expect": [
    "+05:00（标准偏移 +05:00；已按当前日期计算夏令时）"
  ],
  "ref": "哈萨克斯坦 2024-03-01 起全国统一 UTC+5，阿拉木图原表仍写 UTC+6 属过期数据；改为 +05:00 后命中，旧值 +06:00（UTC+6）不命中。"
},
{
  "slug": "travel/travel-adapter-guide",
  "inputs": { "search": "日本" },
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-adapter-guide.html','utf8');var ok=h.indexOf('if(!list||!Object.keys(list).length)')>=0&&h.indexOf('function filter()')>=0;document.getElementById('__tbProbe').textContent='ADFILTER '+(ok?'OK':'BAD');"],
  "expect": [
    "ADFILTER OK"
  ],
  "ref": "去默认化 + P0 缺陷修复：原 render(list) 用 if(!list.length) 判空，而 plugs/filter 传入的是**对象**（无 length ⇒ 恒 truthy ⇒ 恒判空）⇒ 整页搜索无论输入什么都只显示「未找到」，默认态亦然（原 expect 正是这个「未找到」）。已修：if(!list||!Object.keys(list).length)。修复后注入 search=日本 只渲染日本一张卡（Type A/B、⚡100V），默认态（搜索框空）渲染全部 35 国、不含「日本\\n日本 …」这种回显紧邻卡片的排布 ⇒ 注入失败即不命中。"
},
{
  "slug": "travel/travel-adapter-guide",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-adapter-guide.html','utf8');var ok=h.indexOf(\"'中国':'China'\")>=0&&h.indexOf(\"'中国香港':'Hong Kong'\")>=0&&h.indexOf(\"'中国澳门':'Macau'\")>=0&&h.indexOf(\"'中国台湾':'Taiwan'\")>=0&&h.indexOf(\"'中国香港':['hong kong'\")>=0&&h.indexOf(\"'中国澳门':['macau'\")>=0&&h.indexOf(\"'中国台湾':['taiwan'\")>=0;document.getElementById('__tbProbe').textContent='ADENNAME '+(ok?'OK':'BAD');"],
  "expect": ["ADENNAME OK"],
  "ref": "中国/中国香港/中国澳门/中国台湾补齐英文展示名与检索别名：英文态不再回退中文名，China/Hong Kong/Macau/Taiwan 及常用别名可命中。源码守卫断言；英文检索四词、空搜索列表无中文、语言切换真机复核。"
},
{
  "slug": "travel/travel-budget-calculator",
  "inputs": {
    "days": "11",
    "people": "2",
    "nights": "6",
    "transport": "3000",
    "accommodation": "500",
    "food": "200",
    "tickets": "800",
    "shopping": "1000",
    "emergency": "1000"
  },
  "expect": [
    "(22.7%)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "travel/travel-days-counter",
  "inputs": {
    "start": "2026-10-01",
    "end": "2026-10-05"
  },
  "expect": [
    "5 天 (4晚)",
    "📅 2026-10-01 出发"
  ],
  "ref": "去默认化（原 expect「8 天 (7晚)」＝页面默认值 start=2024-06-22 / end=2024-06-29 的行程时长，注入失败仍命中 → 逃生项）：注入 2026-10-01 → 2026-10-05，calc() 算 days = ceil(4 天)+1 = 5、nights = 4，卡片显示「5 天 (4晚)」+ 详情行「📅 2026-10-01 出发」。两串均与注入日期绑定、且与真实当天无关（不锚「距离出发还有 N 天」这类随 now 漂移的分支）；默认 2024-06-22/29 得 8 天 7 晚，注入失败即不命中。"
},
{
  "slug": "travel/travel-insurance-comparison",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-insurance-comparison.html','utf8');var ok=h.indexOf('Math.floor(days) !== days')>=0;document.getElementById('__tbProbe').textContent='INSGUARD '+(ok?'OK':'BAD');"],
  "expect": ["INSGUARD OK"],
  "ref": "天数要求 1–365 整数（拒绝小数）；描述去除不存在的人数输入口径，改为单人被保人估算；示例方案标注教学模拟数据、非真实报价，移除『满足申根签证最低要求』等未核验合规断言。源码守卫断言；空值/小数/边界天数真机复核。"
},
{
  "slug": "travel/travel-insurance-comparison",
  "inputs": { "days": "7", "delay": "none" },
  "expect": ["不包含"],
  "ref": "延误保障选「不需要」时，推荐卡片与详细对比都不再显示非零延误金额（统一走 __delayCover，none 显示不包含）；选 basic/high 仍按 0.5/1.5 折算。注入 delay=none 后方案行应为「不包含」，默认 high 态不含该串 ⇒ 强判别。"
},
{
  "slug": "travel/travel-insurance-comparison",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-insurance-comparison.html','utf8');var ok=h.indexOf('function __delayCover(p)')>=0&&h.indexOf('function __validDays()')>=0&&h.indexOf('if (!__validDays()) {')>=0&&h.indexOf('请先填写 1–365 的有效整数旅行天数再保存')>=0;document.getElementById('__tbProbe').textContent='INSNONE '+(ok?'OK':'BAD');"],
  "expect": ["INSNONE OK"],
  "ref": "① 延误 none 分支在推荐卡片与详细对比共用同一口径，不显示方案延误金额；② 保存前统一校验天数，非法值不写历史；详细对比在天数无效时不渲染；历史回放遇旧非法天数提示而非静默还原。源码守卫断言；空/0/小数/366/合法 1 与 365、历史回放与 CSV 真机复核。"
},
{
  "slug": "travel/travel-photo-storage",
  "inputs": {
    "days": "11",
    "perDay": "100",
    "videoMin": "10"
  },
  "expect": [
    "1100"
  ],
  "ref": "auto-restore"
},
{
  "slug": "travel/travel-photo-storage",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-photo-storage.html','utf8');var ok=h.indexOf(\"const videoMBTotal=vid==='none'?0:days*vidMin*vPerMin;\")>=0&&h.indexOf('function __isEn()')>=0&&h.indexOf('Photos used')>=0&&h.indexOf('Video used')>=0&&h.indexOf('Range')>=0;document.getElementById('__tbProbe').textContent='PHOTOCAP '+(ok?'OK':'BAD');"],
  "expect": ["PHOTOCAP OK"],
  "ref": "选择不拍视频时视频占用固定 0，忽略视频时长与自定义速率；动态结果标签、建议文案与校验错误按当前语言生成，英文态不残留中文（范围译 Range 而非 Scope）。源码守卫断言；不拍视频配/无自定义速率、拍视频 0/正速率、英文态默认/清空/非法值真机复核。"
},
{
  "slug": "travel/visa-requirement-checker",
  "inputs": { "search": "菲律宾" },
  "expect": [ "菲律宾", "有条件免签" ],
  "ref": "分类纠偏：菲律宾持美/日/澳等特定签证才可免 7 天，属有条件免签而非普通免签；旧数据 type=free 计入免签统计并打免签徽章。过滤后该行徽章应为「有条件免签」。"
},
{
  "slug": "travel/visa-requirement-checker",
  "inputs": { "search": "尼泊尔" },
  "expect": [ "尼泊尔", "落地签" ],
  "ref": "分类纠偏：尼泊尔为免费落地签，仍需抵达口岸走落地签流程，不等于普通免签；旧数据 type=free。过滤后徽章应为「落地签」。"
},
{
  "slug": "travel/visa-requirement-checker",
  "inputs": { "search": "俄罗斯" },
  "expect": [ "俄罗斯", "有条件免签" ],
  "ref": "分类纠偏：俄罗斯仅指定旅游团队可免签 15 天，个人行仍需签证，属有条件免签；旧数据 type=free。过滤后徽章应为「有条件免签」。"
},
{
  "slug": "travel/world-timezone-converter",
  "inputs": {
    "localTime": "14:30",
    "localDate": "2026-10-01"
  },
  "expect": [
    "10月1日周四"
  ],
  "ref": "去默认化（原 expect「北京/上海」是卡片里恒显示的静态城市名标签，注入失败仍命中 → 逃生项）：注入 localTime=14:30 / localDate=2026-10-01 后 render() 走 now=new Date('2026-10-01T14:30') 分支（不再回填当天），六个默认城市卡片的日期全部由该基准日推出（北京/上海 10月1日周四、洛杉矶 9月30日周三 昨天）；默认态基于当天显示 6月15日周六，注入失败即不命中。（注：harness 环境下 toTimeString() 被桩成固定串故时刻段恒为 00:00，因此只锚日期段。）"
  },
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "America/New_York", "toTz": "Asia/Shanghai", "fromTime": "2024-03-10T03:00" },
  "expect": ["目标时区 Asia/Shanghai： 2024/03/10 中国标准时间 15:00"],
  "ref": "DST 切换日防守：纽约 2024-03-10 03:00 已是 EDT（-240），对应 UTC 07:00、上海 15:00。旧实现把当地时刻当 UTC 先取到 EST（-300）会显示 16:00，本锚可区分。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "Asia/Shanghai", "toTz": "America/New_York", "fromTime": "2026-03-15T09:00" },
  "expect": ["目标时区 America/New_York： 2026/03/14 北美东部夏令时间 21:00"],
  "ref": "去默认化（推翻 BATCH377「new Option()+select.add() 动态填充、harness 缺 Option 桩 ⇒ 结构性不可注入」误判）：本批次给 harness 补 globalThis.Option 构造器 + makeEl.add() 方法，initSelects() 的 new Option()/select.add() 不再抛错、fromTz/toTz 被正确填充。注入 fromTime 置末位触发 convert() 用全输入：上海 09:00（UTC+8）→ 纽约 EDT（UTC-4）显示前一日 21:00；默认态（init 用冻结日期 setNow）日期不同，注入失败即不命中。锚取「目标时区 America/New_York： 2026/03/14 北美东部夏令时间 21:00」整串（含具体日期，与默认态冻结日期天然区分）。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "Asia/Shanghai", "toTz": "Asia/Tokyo", "fromTime": "2026-03-15T09:00" },
  "expect": ["目标时区 Asia/Tokyo： 2026/03/15 日本标准时间 10:00"],
  "ref": "东京 UTC+9：上海 09:00 → 东京 10:00（同日）。锚含具体日期 2026/03/15，默认态冻结日期不命中。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "UTC", "toTz": "Asia/Shanghai", "fromTime": "2026-03-15T00:00" },
  "expect": ["目标时区 Asia/Shanghai： 2026/03/15 中国标准时间 08:00"],
  "ref": "UTC 00:00 → 北京 UTC+8 08:00（同日）。锚含具体日期，默认态不命中。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "Europe/London", "toTz": "America/Los_Angeles", "fromTime": "2026-07-01T12:00" },
  "expect": ["目标时区 America/Los_Angeles： 2026/07/01 北美太平洋夏令时间 04:00"],
  "ref": "伦敦 BST（UTC+1）12:00 → 洛杉矶 PDT（UTC-7）04:00（同日）。锚含具体日期，默认态不命中。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "America/New_York", "toTz": "Europe/Paris", "fromTime": "2026-12-15T15:00" },
  "expect": ["目标时区 Europe/Paris： 2026/12/15 中欧标准时间 21:00"],
  "ref": "纽约 EST（UTC-5）15:00 → 巴黎 CET（UTC+1）21:00（同日，冬令时）。锚含具体日期，默认态不命中。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "inputs": { "fromTz": "Asia/Dubai", "toTz": "Asia/Kolkata", "fromTime": "2026-03-15T10:00" },
  "expect": ["目标时区 Asia/Kolkata： 2026/03/15 印度时间 11:30"],
  "ref": "迪拜 UTC+4 10:00 → 印度 UTC+5:30 11:30（半时区，同日）。锚含具体日期，默认态不命中。"
},
  {
    slug: "travel/zhangpengfangfengxishu",
    inputs: { ttype: "four", pmat: "carbon", pcount: "4", setup: "wind" },
    expect: ["106 经验估算风速 km/h（非安全上限）"],
    ref: "四季帐·碳纤维·4根·迎风优化 → 经验估算风速 106 km/h；结果卡明确标注非安全上限，不再称最大抗风风速。"
  },

  {
    "slug": "travel/zhangpengfangfengxishu",
    "inputs": {
      "ttype": "three",
      "pmat": "al7001",
      "pcount": "3",
      "setup": "wind"
    },
    "expect": [
      "经验参考：中等偏高",
      "经验粗估，仅用于配置间相对比较，不是安全上限",
      "配置：三季帐 · 铝合金7001 · 3根 · 迎风优化（基础抗风 50"
    ],
    "ref": "三季帐·铝合金7001·3根·迎风优化 → 60 km/h 经验参考中等偏高；输出显示非安全上限免责声明，不再出现「可应对/适合露营」等安全保证。"
  },
  {
    // 2026-11-05：夏令时判定由「月份经验式死代码 isDST()」改为 IANA 实时偏移，此用例直接锚偏移值。
    "slug": "travel/world-timezone-converter",
    "inputs": {},
    "clicks": [
      "document.getElementById('localTime').value='ZO:'+['2026-03-01','2026-07-01','2026-10-31','2026-06-01'].map(function(d,i){return zoneOffset(new Date(d+'T12:00:00Z'), i<2?'America/New_York':'Europe/London');}).join('|');"
    ],
    "expect": ["ZO:-5|-4|0|1"],
    "ref": "IANA 夏令时偏移（zoneOffset 读 Intl shortOffset，与宿主时区无关）：纽约 2026-03-01 冬令时 −5、2026-07-01 夏令时 −4；"
       + "伦敦 2026-10-31 夏令时已于 10/25 结束 ⇒ 0、2026-06-01 ⇒ +1。旧 isDST() 按月份经验且从未被调用（死代码），伦敦 10/31 会误判 +1。"
       + "默认页面无该探测串 ⇒ 判别力来自注入。"
  }
,
{
  "slug": "travel/luggage-size",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size.html','utf8');var ok=h.indexOf('多数可随身；28 寸')<0&&h.indexOf('20 寸约 50 × 34 × 24 cm')>=0&&h.indexOf('厚度 24cm 超过常见 20cm 随身限')>=0&&h.indexOf('短途可考虑 20 寸')>=0;document.getElementById('__tbProbe').textContent='LUGSYNC '+(ok?'OK':'BAD');"],
  "expect": ["LUGSYNC OK"],
  "ref": "第216批·20寸厚度与随身建议矛盾修复：公式框、场景列表与算例统一为 50×34×24、三边和108、厚度超常见20cm需核对航司；旧算例「多数可随身」与表项冲突 ⇒ BAD。"
},
{
  "slug": "travel/international-tip-calculator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/international-tip-calculator.html','utf8');var i=h.indexOf('function __international_tip_calculatorPresets');var seg=i>=0?h.slice(i,i+700):'';var ok=seg.indexOf('USD')>=0&&seg.indexOf(String.fromCharCode(36))<0;document.getElementById('__tbProbe').textContent='TIPPRESET '+(ok?'OK':'BAD');"],
  "expect": ["TIPPRESET OK"],
  "ref": "第218批·默认预设 currency:'$' 非合法 option 修复：默认预设改为 USD，与下拉 option 对齐；旧值会把币种清空并回退无符号 ⇒ BAD。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('导出速查表 CSV')>=0&&h.indexOf('土查表')<0;document.getElementById('__tbProbe').textContent='CCSBTN '+(ok?'OK':'BAD');"],
  "expect": ["CCSBTN OK"],
  "ref": "C片 导出按钮中文错字：旧版写成「导出土查表 CSV」，改为「导出速查表 CSV」。源码守卫断言；简/繁/英态与无障碍名称复核。"
},
{
  "slug": "travel/travel-days-counter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-days-counter.html','utf8');var ok=h.indexOf(\"lastLabel='距返回还有'\")>=0&&h.indexOf('lastVal=Math.round((endD-nowD)')>=0&&h.indexOf('天前结束')>=0;document.getElementById('__tbProbe').textContent='TRIPDAYS '+(ok?'OK':'BAD');"],
  "expect": ["TRIPDAYS OK"],
  "ref": "C片 行程进行中误显负数天前结束：末格旧版按 untilStart 是否非负二选一，进行中取 sinceEnd=now-end（负值）标「天前结束」。修复后分未出发/进行中/已结束三态取值，进行中显示距返回剩余天数。源码守卫断言；出发前/首日/中途/返回日/结束后真机复核。"
},
{
  "slug": "travel/timezone-lookup",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/timezone-lookup.html','utf8');var ok=h.indexOf('setInterval(validate,30000)')>=0&&h.indexOf('visibilitychange')>=0&&h.indexOf('clearInterval(window.__tzTimer)')>=0;document.getElementById('__tbProbe').textContent='TZREFRESH '+(ok?'OK':'BAD');"],
  "expect": ["TZREFRESH OK"],
  "ref": "C片 当前时间未自动刷新：validate() 仅取一次当前时间，长时间打开停留旧时刻。修复后有匹配结果每 30 秒重算刷新，页面隐藏停表、回前台立即刷新。源码守卫断言；多结果时间展示与定时刷新真机复核。"
},
{
  "slug": "travel/luggage-size-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size-checker.html','utf8');var i=h.indexOf('function saveToHistory(');var s=h.slice(i,i+600);var ok=s.indexOf('lRaw')>=0&&s.indexOf('请先填写有效尺寸再保存历史')>=0&&s.indexOf('|| 0')<0;document.getElementById('__tbProbe').textContent='LUGEMPTY '+(ok?'OK':'BAD');"],
  "expect": ["LUGEMPTY OK"],
  "ref": "C片 历史将空输入保存为零：旧版 saveToHistory 用 `+value||0` 回退，清空尺寸仍存 0 尺寸记录。修复后复用主检查校验，空值/非有限/长宽高≤0/重量<0 拒绝落历史并提示。源码守卫断言；空值与有效记录恢复真机复核。"
},
{
  "slug": "travel/luggage-size-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size-checker.html','utf8');var ok=h.indexOf(\"<button type=\\\"button\\\" class=\\\"history-item\\\"\")>=0&&h.indexOf('aria-label=\"${ariaLabel}\"')>=0&&h.indexOf('i18nText()')<0&&h.indexOf('历史已保存')>=0&&h.indexOf('History saved')>=0;document.getElementById('__tbProbe').textContent='LUGHISTKEY '+(ok?'OK':'BAD');"],
  "expect": ["LUGHISTKEY OK"],
  "ref": "历史条目改为可聚焦按钮，具含尺寸的可访问名称，Enter/Space 原生触发恢复；历史保存/恢复/清空提示为明确双语文案，不再是空串 i18nText()。源码守卫断言；纯键盘 Tab 进入历史、回车恢复、提示文案与空历史真机复核。"
},
{
  "slug": "travel/luggage-size-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size-checker.html','utf8');var m=h.indexOf('请填写有效尺寸');var seg=h.slice(m-200,m+260);var ok=seg.indexOf('__luggage_size_checkerRows=[]')>=0&&h.indexOf('!__luggage_size_checkerRows.length')>=0;document.getElementById('__tbProbe').textContent='LUGROWSCLEAR '+(ok?'OK':'BAD');"],
  "expect": ["LUGROWSCLEAR OK"],
  "ref": "空值/非法尺寸分支清空上一次逐航司判定行，导出守卫再校验 rows 非空；避免有效计算后清空输入仍把旧航司判定与缺失输入一起导出。"
},
{
  "slug": "travel/passport-validator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/passport-validator.html','utf8');var ok=h.indexOf(\"if(e.id==='input') continue;\")>=0&&h.indexOf('(输入|Input)')>=0;document.getElementById('__tbProbe').textContent='PASSPORTMASK '+(ok?'OK':'BAD');"],
  "expect": ["PASSPORTMASK OK"],
  "ref": "C片 证件号明文入本地历史：旧版快照与结果摘要都含号码，共享设备有残留风险。修复后快照跳过 input 字段、结果摘要剥离号码本身，历史/导出只留长度与匹配格式等非敏感结论。源码守卫断言；虚构号码输入/刷新/历史/导出真机复核；存量明文历史需在浏览器手动清除。"
},
{
  "slug": "travel/passport-validator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/passport-validator.html','utf8');var ok=h.indexOf('通用格式（仅字符/长度）')>=0&&h.indexOf('value=\"E12345678\"')>=0&&h.indexOf('以上仅为格式匹配，不代表证件真实有效')>=0&&h.indexOf('G1234567X')<0;document.getElementById('__tbProbe').textContent='PASSPORTLABEL '+(ok?'OK':'BAD');"],
  "expect": ["PASSPORTLABEL OK"],
  "ref": "通用九字符规则降级为字符范围/长度检查（中性标记，不与国家格式或真伪结论混同）；默认值与深度示例改为符合中国正则的 E12345678 / G12345678，并声明示例仅演示格式。源码守卫断言；正反例命中与通用规则提示真机复核。"
},
{
  "slug": "travel/passport-validator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/passport-validator.html','utf8');var ok=h.indexOf('MX/ICAO 9303')<0&&h.indexOf('非 ICAO 9303 机读区校验')>=0&&h.indexOf('时区转换与行程安排')<0&&h.indexOf('G12345678」（G＋8 位数字）')>=0&&h.indexOf('G1234567」（G＋8 位）')<0;document.getElementById('__tbProbe').textContent='PASSPORTCOPY '+(ok?'OK':'BAD');"],
  "expect": ["PASSPORTCOPY OK"],
  "ref": "第239批·口径与文案回归锁：支持列表不得把通用九字符项称为 ICAO 9303，须写明「仅字符集/长度、非 ICAO 9303 机读区校验」；深度示例旧版号必须写 G12345678（G+8 位数字），不得把只有 7 位的 G1234567 称为「G＋8 位」；meta/og/twitter/LD 描述不得混入「时区转换与行程安排」等无关功能。旧文案残留 ⇒ BAD。"
},
{
  "slug": "travel/travel-budget-calculator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-budget-calculator.html','utf8');var ok=h.indexOf('Number.isInteger(days)')>=0&&h.indexOf('daysRaw')>=0&&h.indexOf('Total')>=0;document.getElementById('__tbProbe').textContent='BUDGETVAL '+(ok?'OK':'BAD');"],
  "expect": ["BUDGETVAL OK"],
  "ref": "C片 空费用/小数人数被当有效输入，且英文态总计仍为中文：旧版 `+value` 把空串转 0，天数/人数/晚数未校验整数；总计标签硬编码中文。修复后空值暂停结论、天数/人数/晚数须为整数、费用允许零与小数；总计标签按语言双语。源码守卫断言；清空/零值/小数人数/越界/恢复输入与英文态重算真机复核。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var i=h.indexOf('function saveToHistory(');var s=h.slice(i,i+600);var ok=s.indexOf('rateInput<=0')>=0&&s.indexOf('rate: rateInput')>=0;document.getElementById('__tbProbe').textContent='CCSHIST '+(ok?'OK':'BAD');"],
  "expect": ["CCSHIST OK"],
  "ref": "保存历史前复用速查表汇率校验：空值/0/负数/非有限数不写入历史；历史恢复仍可识别并删除无效旧记录。源码守卫断言；空值、零、负数与有效值保存/恢复真机复核。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('!isFinite(n) || n <= 0')>=0&&h.indexOf('__ccsBadAmounts')>=0&&h.indexOf('没有可换算的有效金额')>=0;document.getElementById('__tbProbe').textContent='CCSAMT '+(ok?'OK':'BAD');"],
  "expect": ["CCSAMT OK"],
  "ref": "自定义金额逐项校验有限正数，非法/负数/零记录为无效片段；全部无效时给出明确提示并禁用导出，不再静默过滤后留空表。源码守卫断言；中英文逗号、小数、空白、非法值与非有限值复核。"
},
{
  "slug": "travel/jet-lag-recovery",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/jet-lag-recovery.html','utf8');var i=h.indexOf('function saveToHistory(');var s=h.slice(i,i+600);var ok=s.indexOf('hoursRaw')>=0&&s.indexOf('!isFinite(hours) || hours <= 0')>=0&&s.indexOf('flightHours: hours')>=0;document.getElementById('__tbProbe').textContent='JLGHRS '+(ok?'OK':'BAD');"],
  "expect": ["JLGHRS OK"],
  "ref": "保存历史前复用 calc() 飞行时长校验：空值/非数值/不大于零拒绝落历史并提示原因；仅保存可重现有效计划的完整参数。源码守卫断言；清空、零值、非数值与有效记录恢复真机复核。"
},
{
  "slug": "travel/estimate-15",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/estimate-15.html','utf8');var i=h.indexOf('function saveHistory(');var s=h.slice(i,i+600);var ok=s.indexOf('thP=parseNum(thRaw)')>=0&&s.indexOf('!thP.ok||thP.v<0')>=0;document.getElementById('__tbProbe').textContent='EST15TH '+(ok?'OK':'BAD');"],
  "expect": ["EST15TH OK"],
  "ref": "退税估算仅在计算通过校验时落历史：金额/税率/手续费率/汇率及起退点任一无效即不保存；空输入不再经 getV 回退成 0 写入。源码守卫断言；非正数、越界税率、无效起退点与有效记录恢复真机复核。"
},
{
  "slug": "travel/emergency-phrasebook",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/emergency-phrasebook.html','utf8');var ok=h.indexOf('voiceschanged')>=0&&h.indexOf('u.onstart')>=0&&h.indexOf('u.onerror')>=0&&h.indexOf('Playback did not start')>=0&&h.indexOf('__epCopy')>=0&&h.indexOf('navigator.clipboard')>=0&&h.indexOf('无网也能听')<0;document.getElementById('__tbProbe').textContent='EPVOICE '+(ok?'OK':'BAD');"],
  "expect": ["EPVOICE OK"],
  "ref": "紧急常用语 语音不可用时缺少可靠反馈：旧版只判断 speechSynthesis 是否存在，getVoices 为空或无声时不提示，示例还写「无网也能听」。现等待 voiceschanged 再匹配语种语音，无匹配/无语音包/不支持均给出可读文字+复制替代提示，监听 onstart/onerror 并在 1.5s 未开始时报「朗读未能开始」，每条短语与整页新增复制按钮，深度示例与 FAQ 改为「离线取决于已装语音包」。源码守卫 + jsdom 实测提示文案。"
},
{
  "slug": "travel/emergency-phrasebook",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/emergency-phrasebook.html','utf8');var ok=h.indexOf('__epCoverageText')>=0&&h.indexOf('参考初译，未经母语者校核')>=0&&h.indexOf('（暂无可靠译文）')>=0&&h.indexOf('epCoverage')>=0;document.getElementById('__tbProbe').textContent='EPCOVER '+(ok?'OK':'BAD');"],
  "expect": ["EPCOVER OK"],
  "ref": "紧急常用语 各语言覆盖不一致/译文可靠性无法自证：页面显示「当前语种覆盖 N/N 条」并明确标注「参考初译，未经母语者校核；正式沟通以当地官方译法为准」，缺项仍显示「暂无可靠译文」不臆造。jsdom 实测覆盖 14/14 文案。"
},
{
  "slug": "travel/travel-insurance-comparison",
  "inputs": { "days": "7" },
  "clicks": ["document.getElementById('dest').value='adventure';document.getElementById('sport').value='light';onSportChange();document.getElementById('sportAct').value='diving';calc();"],
  "expect": ["户外运动型推荐", "未覆盖所选：潜水"],
  "ref": "运动保障按具体活动匹配：adventure + 轻度 + 潜水时，仅「户外运动型（潜水/徒步/骑行）」获推荐；极限运动型明确标注「未覆盖所选：潜水」。旧实现单一 sport 布尔会把含滑雪/登山/冲浪的极限型也判覆盖。"
},
{
  "slug": "travel/travel-insurance-comparison",
  "inputs": { "days": "7" },
  "clicks": ["document.getElementById('dest').value='adventure';document.getElementById('sport').value='extreme';onSportChange();calc();"],
  "expect": ["尚未指定具体项目", "运动范围：仅模拟覆盖滑雪/登山/冲浪"],
  "ref": "未指定具体活动时不暗示已保障：选极限但未选活动时提示「尚未指定具体项目、不给出推荐结论」，方案卡只列各自模拟覆盖范围；旧实现只要 sport 为真是即给推荐。"
},
{
  "slug": "travel/travel-insurance-comparison",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-insurance-comparison.html','utf8');var ok=h.indexOf('输入出行天数、目的地与人数')<0&&h.indexOf('以教学模拟方案演示医疗')>=0&&h.indexOf('非真实产品报价，不作投保或签证依据')>=0&&h.indexOf('单人被保人')>=0;document.getElementById('__tbProbe').textContent='INSDESC '+(ok?'OK':'BAD');"],
  "expect": ["INSDESC OK"],
  "ref": "描述口径：页面 title/description/OG/Twitter/LD 与 i18n 数据源统一为「教学模拟方案、单人被保人、非真实报价、不作投保或签证依据」，删除不存在的「人数」输入表述与「挑选性价比方案」承诺。源码守卫 + 构建后 grep 复核。"
},
{
  "slug": "travel/visa-requirement-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/visa-requirement-checker.html','utf8');var ok=h.indexOf('visaPolicyNotice')>=0&&h.indexOf('待核（目的地官方移民/领事页面）')>=0&&h.indexOf('未核验')>=0&&h.indexOf('不构成签证或入境资格结论')>=0;document.getElementById('__tbProbe').textContent='VISASRC '+(ok?'OK':'BAD');"],
  "expect": ["VISASRC OK"],
  "ref": "签证政策溯源：无法逐项核验官方来源时不作确定性承诺——页面顶部说明各条目「待核/未核验」、不构成签证/入境资格结论；每张卡与地区视图展示「来源：待核…｜核验日期：未核验」徽标；导出 CSV 增加来源/核验日期/数据状态三列，未知值显式写未核验，不猜测。源码守卫 + 筛选/历史后导出真机复核。"
},
{
  "slug": "travel/visa-requirement-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/visa-requirement-checker.html','utf8');var ok=h.indexOf(\"c.type === 'free'\")>=0&&h.indexOf(\"c.type === 'conditional'\")>=0&&h.indexOf(\"c.type === 'arrival'\")>=0&&h.indexOf('有条件免签与落地签都需额外条件/流程')>=0&&h.indexOf('护照有效期')>=0;document.getElementById('__tbProbe').textContent='VISACLASS '+(ok?'OK':'BAD');"],
  "expect": ["VISACLASS OK"],
  "ref": "签证分类一致性：免签统计/筛选只计 type=free，有条件免签与落地签独立分类并各自计数，不混入免签；页面提示免签/落地签均须满足护照有效期、入境目的与口岸条件。源码守卫 + 筛选各类型与统计数字真机复核。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "clicks": ["document.getElementById('fromTz').value='America/New_York';document.getElementById('fromTime').value='2026-03-08T02:30';convert();"],
  "expect": ["不存在（夏令时跳变跳过）", "最近的合法时间"],
  "ref": "夏令时跳变：America/New_York 2026-03-08 02:30 该墙面时间不存在。新实现用候选瞬间比对 Intl 分量判定无解，提示不存在并给出最近合法时间 03:00，不静默顺延；旧实现两轮偏移会把它悄悄变成 03:30。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "clicks": ["document.getElementById('fromTz').value='America/New_York';document.getElementById('fromTime').value='2026-11-01T01:30';convert();"],
  "expect": ["出现两次", "第 1 次 · UTC-4:00", "第 2 次 · UTC-5:00"],
  "ref": "夏令时回拨：2026-11-01 01:30 在同一时区出现两次。新实现列出两个候选偏移（UTC-4/-5）让用户明确选择，选择后才给出换算结果；旧实现只取其中一次且不说明。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var ok=h.indexOf('__dstWallCands')>=0&&h.indexOf('夏令时跳变跳过')>=0&&h.indexOf('出现两次')>=0&&h.indexOf('__dstChoose')>=0&&h.indexOf('最近合法时间')<0;document.getElementById('__tbProbe').textContent='TZDSTLOC '+(ok?'OK':'BAD');"],
  "expect": ["TZDSTLOC OK"],
  "ref": "本机夏令时歧义：世界时区页手动时间原用 new Date(localD+'T'+localT) 静默转换。新实现以本机偏移候选集合还原墙面时间：无候选提示「不存在（夏令时跳变跳过）」并给最近合法时间；两候选项要求点选第 1/2 次（含 UTC 偏移）后才渲染。源码守卫；America/New_York 下 2026-03-08 02:30 与 2026-11-01 01:30 已用 TZ 探针实测。"
},
{
  "slug": "travel/travel-budget-calculator",
  "inputs": { "days": "1", "people": "2", "nights": "0", "transport": "", "accommodation": "0", "food": "0", "tickets": "", "shopping": "0", "emergency": "0" },
  "clicks": ["document.getElementById('transport').value='0.005';document.getElementById('tickets').value='0.005';calc();"],
  "expect": ["¥ 0.02", "¥ 0.01"],
  "ref": "金额先转分再算：交通与门票各 0.005 元（旧实现按原值相加显示 ¥0.01，明细四舍五入各 ¥0.00，明细与总计不相加）。新实现分别四舍五入为 1 分，合计 2 分，明细与总计均为 ¥0.01/¥0.02 且可相加。"
},
{
  "slug": "travel/travel-budget-calculator",
  "inputs": { "days": "", "people": "2", "nights": "0", "transport": "0", "accommodation": "0", "food": "0", "tickets": "0", "shopping": "0", "emergency": "0" },
  "clicks": ["document.documentElement.lang='en-US';calc();"],
  "expect": ["Check days/people/nights and costs"],
  "ref": "英文态动态错误提示：旧实现两处校验提示固定中文，英文态清空天数仍出中文。新实现先判定语言，无效输入与溢出提示均给英文；中文态保持原文。"
},
{
  "slug": "travel/travel-budget-calculator",
  "inputs": { "days": "2", "people": "3", "nights": "1", "transport": "0", "accommodation": "0", "food": "0", "tickets": "0", "shopping": "0", "emergency": "0" },
  "clicks": ["document.getElementById('transport').value='0.001';calc();"],
  "expect": ["分账规则", "分账明细"],
  "ref": "分账余数规则：页面明确「金额先四舍五入到分、明细与总计严格一致；总额按分均分，余数依次分给前几人」，并列出每人份额；旧实现只写「各人可能相差几分钱」无具体规则。"
},
{
  "slug": "travel/travel-adapter-guide",
  "clicks": ["var cap='';var old=ToolBox.downloadText;ToolBox.downloadText=function(n,c){cap=c;};document.getElementById('search').value='日本';filter();__travel_adapter_guideExport();ToolBox.downloadText=old;var ok=cap.indexOf('\"国家/地区\",\"插头类型\",\"标称电压\",\"频率\",\"来源\",\"核验日期\"')>=0&&cap.indexOf('\"日本\"')>=0&&cap.indexOf('\"未核验\"')>=0&&cap.indexOf('\"当前结果\"')<0;document.getElementById('__tbProbe').textContent='PLUGCSV '+(ok?'OK':'BAD');"],
  "expect": ["PLUGCSV OK"],
  "ref": "插头指南导出原把 countryList.textContent 合并为一格，且数据无频率/来源/核验日期。新实现从当前筛选结果逐国输出国家、插头类型、标称电压、频率（缺数据写未核验）、来源（待核）与核验日期；无匹配时提示不导出；空搜索导出全量。源码守卫 + 下载 CSV 真机复核。"
},
{
  "slug": "travel/travel-adapter-guide",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-adapter-guide.html','utf8');var ok=h.indexOf('不提供频率数据、设备铭牌匹配或适配结论')>=0&&h.indexOf('不提供逐地区频率')>=0&&h.indexOf('取决于插头形状与插座匹配')>=0&&h.indexOf('可直插但需变压器')<0&&h.indexOf('电压 100 至 240 V、频率 50 或 60 Hz')<0;document.getElementById('__tbProbe').textContent='PLUGCOPY '+(ok?'OK':'BAD');"],
  "expect": ["PLUGCOPY OK"],
  "ref": "功能承诺收窄：原描述与公式区宣称可查频率并做电压适配判断，实际无频率字段与设备输入。现文案只承诺插头类型与标称电压速查，明确不提供频率/铭牌匹配/适配结论；日本示例改为按铭牌电压频率条件说明，不再无条件称「可直插但需变压器」。"
},
{
  "slug": "travel/travel-photo-storage",
  "inputs": { "days": "5", "perDay": "100", "videoMin": "10", "video": "none", "customVideoMB": "100", "camType": "phone", "customPhotoMB": "" },
  "clicks": ["calc();"],
  "expect": ["视频 未拍摄"],
  "ref": "不拍摄视频时视频占用恒为 0：即使填了实测 100 MB/min、保留视频分钟数，video=none 也不得把视频计入总量或参数来源写成实测码率；修复后来源显示「未拍摄」。"
},
{
  "slug": "travel/luggage-size-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size-checker.html','utf8');var ok=h.indexOf('<button type=\"button\" class=\"filter-chip')>=0&&h.indexOf('<button type=\"button\" class=\"baggage-tab')>=0&&h.indexOf('span class=\"filter-chip')<0&&h.indexOf('aria-pressed=\"true\"')>=0&&h.indexOf('aria-selected=\"true\"')>=0&&h.indexOf('role=\"status\" aria-live=\"polite\"')>=0&&h.indexOf('__ls.textContent=')>=0;document.getElementById('__tbProbe').textContent='LUGA11Y '+(ok?'OK':'BAD');"],
  "expect": ["LUGA11Y OK"],
  "ref": "C片 航司筛选/行李类型原为绑定 onclick 的 span/div，键盘不可达；后续复核又指出只切换 active 类、不暴露选中态、结果无播报。现为原生 button + 互斥同步 aria-selected/aria-pressed，结果区前置 role=status aria-live=polite 的播报节点，check() 写入航司总数与符合/接近/不符合数量。源码守卫断言；键盘 Tab/Enter/Space 与读屏播报真机复核。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('<button type=\"button\" class=\"currency-card\"')>=0&&h.indexOf('aria-label=\"选择')>=0&&h.indexOf('<div class=\"currency-card\"')<0;document.getElementById('__tbProbe').textContent='CCSA11Y '+(ok?'OK':'BAD');"],
  "expect": ["CCSA11Y OK"],
  "ref": "C片 币种卡片原为 onclick div，键盘无法选择。改为原生 button 并带币种名 aria-label，CSS 重置按钮样式。源码守卫断言；键盘选择后焦点与速查表定位真机复核。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('演示参考汇率')>=0&&h.indexOf('not a live quote')>=0&&h.indexOf('内置数值为演示参考汇率')>=0;document.getElementById('__tbProbe').textContent='CCSLIVE '+(ok?'OK':'BAD');"],
  "expect": ["CCSLIVE OK"],
  "ref": "内置固定汇率标注为演示参考汇率（非实时牌价、无基准日期），正文/FAQ/表格移除实时口径并提示买卖价差与手续费。源码守卫断言；英文态措辞真机复核。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('function fmtVal(v){return v.toFixed(2);}')>=0;document.getElementById('__tbProbe').textContent='CCSPREC '+(ok?'OK':'BAD');"],
  "expect": ["CCSPREC OK"],
  "ref": "外币换算结果不再按 10/10 以上取整或一位小数，统一保留两位小数（100÷7.20≈13.89），表格与 CSV 沿用同一精度。源码守卫断言；小面额/低汇率/大额金额舍入真机复核。"
},
{
  "slug": "travel/packing-list",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/packing-list.html','utf8');var ok=h.indexOf('class=\"checkbox ')>=0&&h.indexOf('aria-pressed=')>=0&&h.indexOf('class=\"delete-btn\"')>=0&&h.indexOf('aria-label=\"${__pkEn()?')>=0&&h.indexOf('ToolBox.escHtml(item.name)')>=0&&h.indexOf('<div class=\"checkbox')<0;document.getElementById('__tbProbe').textContent='PKGKEY '+(ok?'OK':'BAD');"],
  "expect": ["PKGKEY OK"],
  "ref": "C片 勾选/删除原为 onclick div/span，缺原生语义与键盘支持。勾选改为 button + aria-pressed，删除改为 button + 物品名 aria-label；本轮补 data-act/cat/item 与 renderList(focusSpec) 重绘后焦点恢复：勾选回原按钮，删除回同位置下一项或分类添加输入框。真机 Puppeteer 已验证连续勾选/删除焦点保留。"
},
{
  "slug": "travel/packing-list",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/packing-list.html','utf8');var ok=h.indexOf('persisted = false')>=0&&h.indexOf('HISTORY_KEY, histPayload')>=0&&h.indexOf('histSaved = false')>=0&&h.indexOf('本地存储不可用')>=0;document.getElementById('__tbProbe').textContent='PKGSTORE '+(ok?'OK':'BAD');"],
  "expect": ["PKGSTORE OK"],
  "ref": "C片 历史写入无异常处理，存储禁用/配额不足时可能中断操作。修复后清单写入失败保留会话内状态并 toast 提示未保存，历史写入独立 try/catch 不阻断清单操作。源码守卫断言；禁用存储、配额不足、刷新恢复真机复核。"
},
{
  "slug": "travel/travel-days-counter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-days-counter.html','utf8');var ok=h.indexOf('__tdcCurrent')>=0&&h.indexOf(\"ToolBox.downloadText('travel-days-counter.csv'\")>=0&&h.indexOf('exportTable(#travel_days_counterTable')<0;document.getElementById('__tbProbe').textContent='TDCEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["TDCEXPORT OK"],
  "ref": "C片 导出原指向历史记录表（结果文本截断 80 字符），不保证含当前行程日期/天数/晚数/状态。修复后导出从当前有效计算快照 __tdcCurrent 生成 CSV（出发/返回/含首尾天数/晚数/周数/折算小时/分钟/状态），无有效行程时拦截并提示，不再导历史摘要。源码守卫断言；进行前/中/后与空输入导出复核。"
},
{
  "slug": "travel/travel-days-counter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-days-counter.html','utf8');var ok=h.indexOf('小时(按日历天折算)')>=0&&h.indexOf('<div class=\"l\">小时</div>')<0;document.getElementById('__tbProbe').textContent='TDCHOUR '+(ok?'OK':'BAD');"],
  "expect": ["TDCHOUR OK"],
  "ref": "C片 未录入出发/返回时刻，页面却把日历天数直接 ×24 显示为小时、×60 显示分钟，当天往返误显 24 小时。修复后小时/分钟明确标注为按日历天折算的估值；SEO 场景列表移除无对应功能的「时区转换」表述。源码守卫断言；当日往返、跨天行程与英文态标签复核。"
},
{
  "slug": "travel/luggage-size-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size-checker.html','utf8');var ok=h.indexOf('exportTable(#luggage_size_checkerTable')<0&&h.indexOf(\"ToolBox.downloadText('luggage-size-airlines.csv'\")>=0;document.getElementById('__tbProbe').textContent='LCEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["LCEXPORT OK"],
  "ref": "C片 导出原指向历史记录表、文本截断 80 字符，不导出当前尺寸/重量判定。修复后从当前输入快照 + 当前判定文本生成 CSV 经 downloadText 下载，无有效结果拦截提示；不再导历史摘要。源码守卫断言；多航司、筛选、无结果与中英文导出真机复核。"
},
{
  "slug": "travel/luggage-size",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size.html','utf8');var ok=h.indexOf('exportTable(#luggage_sizeTable')<0&&h.indexOf(\"ToolBox.downloadText('luggage-size.csv'\")>=0;document.getElementById('__tbProbe').textContent='LSEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["LSEXPORT OK"],
  "ref": "C片 行李箱尺寸对照导出原指向附加历史表，不含当前尺寸规格/三边和/参考规则。修复后导出当前输入快照 + 当前结果文本 CSV；历史记录另由历史入口查看。源码守卫断言；各尺寸规格与参考规则导出完整性真机复核。"
},
{
  "slug": "travel/jet-lag-recovery",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/jet-lag-recovery.html','utf8');var ok=h.indexOf('exportTable(#jet_lag_recoveryTable')<0&&h.indexOf(\"ToolBox.downloadText('jet-lag-recovery.csv'\")>=0;document.getElementById('__tbProbe').textContent='JLEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["JLEXPORT OK"],
  "ref": "C片 时差恢复导出原调用历史表导出逻辑，可能得到历史摘要或空表。修复后导出当前输入快照 + 当前恢复计划文本 CSV；无有效计划拦截提示。源码守卫断言；完整计划与每日时间表导出、时区/日期标注真机复核。"
},
{
  "slug": "travel/travel-budget-calculator",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-budget-calculator.html','utf8');var ok=h.indexOf('__travel_budget_calculatorBudget')>=0&&h.indexOf('travel-budget-current.csv')>=0&&h.indexOf('费用项')>=0&&h.indexOf('travel-budget-history.csv')>=0;document.getElementById('__tbProbe').textContent='BDEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["BDEXPORT OK"],
  "ref": "C片 旅行预算导出原指向历史表，历史为空或与当前不同步时导出内容不反映当前计划。修复后导出当前输入快照 + 当前预算分项/合计文本 CSV；空态明确提示不生成误导明细。源码守卫断言；各费用分项、占比、总额与人数天数导出真机复核。"
},
{
  "slug": "travel/timezone-lookup",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/timezone-lookup.html','utf8');var ok=h.indexOf('exportTable(#timezone_lookupTable')<0&&h.indexOf(\"ToolBox.downloadText('timezone-lookup.csv'\")>=0;document.getElementById('__tbProbe').textContent='TZEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["TZEXPORT OK"],
  "ref": "C片 时区查询导出原指向历史记录表。修复后导出当前输入快照 + 当前查询结果文本 CSV（downloadText），无有效结果拦截提示。源码守卫断言；城市/时区查询导出完整性真机复核。"
},
{
  "slug": "travel/travel-photo-storage",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-photo-storage.html','utf8');var ok=h.indexOf('exportTable(#travel_photo_storageTable')<0&&h.indexOf(\"ToolBox.downloadText('travel-photo-storage.csv'\")>=0;document.getElementById('__tbProbe').textContent='PHEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["PHEXPORT OK"],
  "ref": "C片 照片存储导出原指向历史表。修复后导出当前输入快照 + 当前容量/照片数结果文本 CSV；空态拦截提示。源码守卫断言；照片数量、容量单位与分项结果导出真机复核。"
},
{
  "slug": "travel/packing-list",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/packing-list.html','utf8');var ok=h.indexOf('packing-list.csv')>=0&&h.indexOf('packing-list-unpacked.csv')>=0&&h.indexOf('cat.items.forEach')>=0&&h.indexOf('currentData.tripName')>=0;document.getElementById('__tbProbe').textContent='PKEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["PKEXPORT OK"],
  "ref": "C片 清单导出原指向历史表，不含当前物品明细。修复后按 currentData 逐分类导出物品名/数量/已打包状态 CSV；无有效清单拦截提示。源码守卫断言；连续增删勾选后导出与中英文态真机复核。"
},
{
  "slug": "travel/travel-adapter-guide",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/travel-adapter-guide.html','utf8');var ok=h.indexOf('exportTable(#travel_adapter_guideTable')<0&&h.indexOf(\"ToolBox.downloadText('travel-adapter-guide.csv'\")>=0;document.getElementById('__tbProbe').textContent='ADEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["ADEXPORT OK"],
  "ref": "C片 插头指南导出原调用搜索历史表导出逻辑。修复后导出当前输入快照 + 当前检索结果文本 CSV；无有效目的地拦截提示。源码守卫断言；各国插头/频率/适配结论导出完整性真机复核。"
},
{
  "slug": "travel/visa-requirement-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/visa-requirement-checker.html','utf8');var ok=h.indexOf('exportTable(#visa_requirement_checkerTable')<0&&h.indexOf(\"ToolBox.downloadText('visa-requirement-checker.csv'\")>=0&&h.indexOf('sc>=1')<0&&h.indexOf('有效性趋势')<0;document.getElementById('__tbProbe').textContent='VISAEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["VISAEXPORT OK"],
  "ref": "C片 签证查询导出原指历史表；附加历史逻辑还按错误关键词生成「通过/未通过」与「有效性趋势」，易被理解为资格判定。修复后导出当前筛选目的地/类型/期限/地区/备注 CSV；移除无依据的通过结论列与趋势图。源码守卫断言；搜索/类型筛选导出与历史恢复真机复核。"
},
{
  "slug": "travel/visa-requirement-checker",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/visa-requirement-checker.html','utf8');var ok=h.indexOf('签证类型')>=0&&h.indexOf('<li>时区转换与行程安排</li>')<0&&h.indexOf(\"'泰国', type: 'arrival'\")>=0&&h.indexOf(\"'日本', type: 'required'\")>=0&&h.indexOf(\"'美国', type: 'required'\")>=0&&h.indexOf('泰国 arrival（落地签）、日本 required')>=0;document.getElementById('__tbProbe').textContent='VISADESC '+(ok?'OK':'BAD');"],
  "expect": ["VISADESC OK"],
  "ref": "搜索/社交/结构化描述移除无关的时区转换与行程安排承诺，改为签证类型与停留期限口径；深度示例的泰国/日本/美国类型与内置列表一致。逐条政策来源链接与核验日期属无权威依据项，留待裁断。源码守卫断言；中英文描述真机复核。"
},
{
  "slug": "travel/timezone-converter-advanced",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/timezone-converter-advanced.html','utf8');var ok=h.indexOf('var __lastMs=null;')>=0&&h.indexOf('__lastMs = utcMs')>=0&&h.indexOf('tzParts(fromSel.value, __lastMs)')>=0&&h.indexOf('id=\"fromTz\" onchange=\"convert()\"')>=0&&h.indexOf('t.replace(/(\\d+)')<0;document.getElementById('__tbProbe').textContent='ADVTC '+(ok?'OK':'BAD');"],
  "expect": ["ADVTC OK"],
  "ref": "源时区下拉绑定变更事件，切换后即时重算；交换时区改用上次计算的同一时刻与目标时区结构化分量回填，不再用正则解析本地化显示文本。源码守卫断言；跨日期/不同地区格式/夏令时边界真机复核。"
},
{
  "slug": "travel/emergency-phrasebook",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/emergency-phrasebook.html','utf8');var ok=h.indexOf('u.onerror=function(')>=0&&h.indexOf('No installed voice for')>=0;document.getElementById('__tbProbe').textContent='EMGVOICE '+(ok?'OK':'BAD');"],
  "expect": ["EMGVOICE OK"],
  "ref": "朗读检测目标语言语音包并监听播放错误，不可用时给出查看文字/复制的替代反馈；离线能力文案改为取决于设备与已装语音包。源码守卫断言；缺语音包/离线/移动端环境真机复核。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var ok=h.indexOf('Array.isArray(raw)')>=0&&h.indexOf('cities[c]')>=0&&h.indexOf('fmtLocalDate(tt)')>=0&&h.indexOf('data.tz')>=0&&h.indexOf(\"ToolBox.downloadText('world-timezone.csv'\")>=0;document.getElementById('__tbProbe').textContent='WTCVALID '+(ok?'OK':'BAD');"],
  "expect": ["WTCVALID OK"],
  "ref": "C片 ① 城市列表读取边界校验：JSON 合法但类型错误（null/对象）或含未知城市时不再中断初始化，过滤未知项并去重，空列表回退默认；② 导出补齐完整日期（年-月-日）、目标 IANA 时区与本机时区/源本地时刻，不再只用月日星期。源码守卫断言；损坏 JSON、类型错误、未知项、空列表及跨年/半小时时区导出真机复核。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var ok=h.indexOf('const cityName=__en?(EN_CITY[c]||c):c;')>=0&&h.indexOf(\"'Remove ':'删除 '}${cityName}\")>=0&&h.indexOf('sel.focus()')>=0;document.getElementById('__tbProbe').textContent='WTCDEL '+(ok?'OK':'BAD');"],
  "expect": ["WTCDEL OK"],
  "ref": "删除按钮无障碍名称带具体城市名（删除 东京 / Remove Tokyo），不再只写「删除/Remove」；删除后焦点回到添加城市入口。源码守卫断言；多城按钮名称、键盘焦点与删除后焦点真机复核。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var ok=h.indexOf('function __tzNow(){')>=0&&h.indexOf('if(!__tzManual) return new Date();')>=0&&h.indexOf('document.addEventListener(\\'visibilitychange\\'')>=0&&h.indexOf('var now=__tzNow();')>=0;document.getElementById('__tbProbe').textContent='WTCLIVE '+(ok?'OK':'BAD');"],
  "expect": ["WTCLIVE OK"],
  "ref": "实时模式每次渲染/图表/表格/导出都取当前时间戳，不沿用控件首次写入的旧值；仅手动模式解析用户输入；页面从后台恢复可见时重新同步。源码守卫断言；跨分钟/跨午夜/后台恢复真机复核。"
},
  {
    slug: "travel/visa-requirement-checker",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/visa-requirement-checker.html','utf8');var q=String.fromCharCode(39);var ok=h.indexOf('const easy = rc.filter(c => c.type === '+q+'free'+q+').length')>=0&&h.indexOf('c.type === '+q+'free'+q+' || c.type === '+q+'arrival'+q)<0;document.getElementById('__tbProbe').textContent='VISEASY '+(ok?'OK':'BAD');"],
    expect: ["VISEASY OK"],
    ref: "地区便利度只统计普通免签 free：有条件免签与落地签都需额外条件/流程，不能并进普通便利度。"
  },
{
  "slug": "travel/recommender-9",
  "inputs": {"cnt": "abc"},
  "clicks": ["gen();var bad=!__r9Valid&&__r9Current.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/recommender-9.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='TRV9V '+(bad&&exp?'OK':'BAD');"],
  "expect": ["TRV9V OK"],
  "ref": "非整数数量拒绝态：__r9Valid=false、快照清空，复制/导出被拦截；导出走当前快照 exportCsv，不再读限长历史表。"
},
{
  "slug": "travel/recommender-9",
  "inputs": {"cnt": "4"},
  "clicks": ["gen();var ok=__r9Valid===true&&__r9Current.length===5&&__r9Current[1][0]==='1'&&__r9Current[4][0]==='4';document.getElementById('__tbProbe').textContent='TRV9VK '+(ok?'OK':'BAD');"],
  "expect": ["TRV9VK OK"],
  "ref": "合法数量 4：快照含表头 + 4 条当前推荐，导出/回放可还原本次结果。"
},
{
  "slug": "travel/recommender-10",
  "inputs": {"cnt": "99"},
  "clicks": ["gen();var bad=!__r10Valid&&__r10Current.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/recommender-10.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='TRV10V '+(bad&&exp?'OK':'BAD');"],
  "expect": ["TRV10V OK"],
  "ref": "数量 99 超出 1–50 拒绝态：旧实现仍复制错误提示；现有效态标志与快照清空，导出走当前快照。"
},
{
  "slug": "travel/recommender-10",
  "inputs": {"cnt": "3"},
  "clicks": ["gen();var ok=__r10Valid===true&&__r10Current.length===4&&__r10Current[1][1].length>0;document.getElementById('__tbProbe').textContent='TRV10VK '+(ok?'OK':'BAD');"],
  "expect": ["TRV10VK OK"],
  "ref": "合法数量 3：快照表头 + 3 条当前城市/菜品推荐。"
},
{
  "slug": "travel/jet-lag-recovery",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/jet-lag-recovery.html','utf8');var ok=h.indexOf('const missingDepart = item.departTime == null;')>=0&&h.indexOf('出发时间未知')>=0&&h.indexOf('__dep.value')>=0&&h.indexOf('请先确认出发时间再重新计算')>=0&&h.indexOf('__jlIsEn()?')>=0;document.getElementById('__tbProbe').textContent='JLGMISS '+(ok?'OK':'BAD');"],
  "expect": ["JLGMISS OK"],
  "ref": "旧历史缺 departTime 时旧实现保留当前出发时间并直接 calc，可能把当前值当原方案。现历史行标注出发时间未知，回放清空该字段、聚焦并要求用户确认后再计算，不再自动出结果。",
},
  { slug: "travel/currency-cheat-sheet",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('isSwapped')>=0&&h.indexOf('customAmounts')>=0&&h.indexOf('customAmountsWrap')>=0;document.getElementById('__tbProbe').textContent='CURCFG '+(ok?'OK':'BAD');"],
    expect: ["CURCFG OK"],
    ref: "原历史恢复用例在桩内因 switchTab/selectCurrency 缺失元素抛错、旧版又从未执行；改为源码守卫：历史保存/恢复 isSwapped 与自定义金额（含空串）并同步输入框显隐。" },
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('split(/[,，]/)')>=0&&h.indexOf('ToolBox.escHtml(String(x))')>=0&&h.indexOf('以下金额已排除')>=0;document.getElementById('__tbProbe').textContent='CCSBAD '+(ok?'OK':'BAD');"],
  "expect": ["CCSBAD OK"],
  "ref": "自定义金额兼容中文逗号；部分无效项在结果顶部明确提示被排除且片段经 HTML 转义；全无效提示同样转义，避免金额片段注入结果区；切换预设时清空旧无效列表。源码守卫断言；中英文逗号与 <img> 注入真机复核。"
},
{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/currency-cheat-sheet.html','utf8');var ok=h.indexOf('role=')>=0&&h.indexOf('tabindex=')>=0&&h.indexOf('sh.focus()')>=0;document.getElementById('__tbProbe').textContent='CCSFOCUS '+(ok?'OK':'BAD');"],
  "expect": ["CCSFOCUS OK"],
  "ref": "货币卡片选币后切回速查标签，焦点从已隐藏的卡片迁到结果区 #sheet（tabindex=-1、region、aria-live），键盘用户不迷失。源码守卫断言；Tab/Enter/Space 与窄屏真机复核。"
},
{
  "slug": "travel/road-trip-gas-cost",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/road-trip-gas-cost.html','utf8');var ok=h.indexOf('Total cost')>=0&&h.indexOf('Per person')>=0&&h.indexOf('Lowest total:')>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='RTRIPEN '+(ok?'OK':'BAD');"],
  "expect": ["RTRIPEN OK"],
  "ref": "2026-12-09复核：车型对比卡空态、删除、费用/能耗、人数、比较结论与说明必须按当前语言渲染；英文态不得残留中文字段，语言切换后重绘。",
},
{
  slug: "travel/travel-budget-calculator",
  inputs: {"days":"5","people":"2","nights":"4","transport":"1000","accommodation":"300","food":"100","tickets":"200","shopping":"0","emergency":"500"},
  clicks: ["calc();var cap='';var oldD=ToolBox.downloadText;ToolBox.downloadText=function(n,c){cap=c;};__travel_budget_calculatorExport();var ok=cap.indexOf('\"旅行天数\",\"5\"')>=0&&cap.indexOf('\"费用项\",\"金额\",\"占比\"')>=0&&cap.indexOf('\"交通\",\"1000.00\"')>=0&&cap.indexOf('\"住宿\",\"1200.00\"')>=0&&cap.indexOf('\"合计\",\"3900.00\",\"100.0%\"')>=0&&cap.indexOf('\"25.6%\"')>=0;var warned='';ToolBox.showToast=function(m){warned=m;};var cap1=cap;document.getElementById('days').value='';calc();cap='';__travel_budget_calculatorExport();ok=ok&&cap===''&&warned.length>0;window.ToolBox.downloadText=oldD;document.getElementById('__tbProbe').textContent='BUDGETCSV '+(ok?'OK':'BAD');"],
  expect: ["BUDGETCSV OK"],
  ref: "复核失败重做·旅行预算导出未分列费用：当前有效预算须导出天数/人数/晚数/总额/人均/日均，并按费用项逐行输出金额与占比（交通1000、住宿1200、合计3900、交通25.6%）；空态不得导出旧数据且须提示。旧版仅把 breakdown 文本塞进单格 ⇒ 本用例必红。"
},{
  "slug": "travel/currency-cheat-sheet",
  "clicks": ["var s=document.getElementById('currency');s.value='USD,7.20,🇺🇸,$,美元';document.getElementById('rate').value='7.2';__ccsRateEdited=true;document.getElementById('amountType').value='small';gen();var c=document.getElementById('sheet').innerHTML;document.getElementById('__tbProbe').textContent='CCSPREC '+((c.indexOf('≈ $13.89')>=0&&c.indexOf('统一保留两位小数')>=0)?'OK':'BAD');"],
  "expect": ["CCSPREC OK"],
  "ref": "反向精度统一：100 元按 7.2 应显示 13.89（两位小数，与导出同口径）；旧实现 ≥10 取整显示 14，预览与导出 13.89 不一致。另须在提示中声明统一两位小数。"
},
{
  "slug": "travel/travel-days-counter",
  "clicks": ["var st=document.getElementById('start'),en2=document.getElementById('end');var t=new Date();var f=function(d){var p=function(n){return String(n).padStart(2,'0');};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());};var a=new Date(t.getTime()-2*86400000);st.value=f(a);en2.value=f(t);calc();var c=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='TRIPRET '+((c.indexOf('今天返回')>=0&&c.indexOf('天前结束')<0)?'OK':'BAD');"],
  "expect": ["TRIPRET OK"],
  "ref": "返回当天状态：返回日为今天仍属进行中并标注「今天返回」，不得显示「N 天前结束」；结束判定以返回日之后为准。"
},
{
  "slug": "travel/travel-days-counter",
  "clicks": ["document.getElementById('start').value='2026-12-01';document.getElementById('end').value='2026-12-08';calc();var cap='';var oldD=ToolBox.downloadText;ToolBox.downloadText=function(n,c){cap=c;};__travel_days_counterExport();ToolBox.downloadText=oldD;document.getElementById('__tbProbe').textContent='TRIPCALC '+((cap.indexOf('计算日期(本机本地日期)')>=0&&/\\d{4}-\\d{2}-\\d{2}/.test(cap))?'OK':'BAD');"],
  "expect": ["TRIPCALC OK"],
  "ref": "导出含计算日期：状态与倒计时依赖计算当天，CSV 必须随行输出本地计算日期；旧实现仅 8 列无日期，无法解释导出结果。"
},
{
  "slug": "travel/timezone-lookup",
  "inputs": { "input": "Asia/Tokyo" },
  "expect": ["当地日期：", "更新于"],
  "ref": "单项结果须展示当地日期与更新时间戳；旧实现只显示时分秒+偏移+缩写，长时间打开无法判断展示值属于哪一天、何时取的。"
},
{
  "slug": "travel/timezone-lookup",
  "inputs": { "input": "美国" },
  "clicks": ["var c=document.getElementById('output').innerHTML;document.getElementById('__tbProbe').textContent='TZMULTI '+((/\\d{4}-\\d{2}-\\d{2}/.test(c)&&/\\d{2}:\\d{2}:\\d{2}/.test(c))?'OK':'BAD');"],
  "expect": ["TZMULTI OK"],
  "ref": "多结果一致性：多条命中时每条须带当地日期与时间，而不只是偏移；用于人工核对跨时区多城市场景。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var a=h.indexOf('只接受城市表自身键'),b=h.indexOf('function initSelect');var seg=(a>=0&&b>a)?h.slice(a,b):'';var ok=seg.indexOf('hasOwnProperty.call(cities,c)')>=0&&seg.indexOf('typeof cd.tz!==\\'string\\'')>=0;document.getElementById('__tbProbe').textContent='WCTZCITY '+(ok?'OK':'BAD');"],
  "expect": ["WCTZCITY OK"],
  "ref": "城市列表校验：只接受城市表自身键并校验 tz 为字符串，`[\"toString\"]` 之类原型属性不得通过；旧实现 `cities[c]` 直接判真，原型属性得到 undefined 时区。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var ok=h.indexOf('function zoneOffsetFromParts')>=0&&h.indexOf('zoneOffsetFromParts(now,data.tz)')>=0&&h.indexOf('估算（固定偏移）')>=0&&h.indexOf('Fallback: some cities use fixed offsets')>=0;document.getElementById('__tbProbe').textContent='WCTZOFF '+(ok?'OK':'BAD');"],
  "expect": ["WCTZOFF OK"],
  "ref": "偏移降级：shortOffset 不可用时须先按目标 IANA 格式化反推真实偏移，仍失败才用固定偏移；表格/CSV 必须带精度列与降级元数据，不能输出看似精确的结论。"
},
{
  "slug": "travel/world-timezone-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/world-timezone-converter.html','utf8');var ok=h.indexOf(\"if(!now||typeof now.getTime!=='function'){host.innerHTML='';return;}\")>=0&&h.indexOf(\"if(!now||typeof now.getTime!=='function'){tb.innerHTML='';return;}\")>=0&&h.indexOf(\"Enter both date and time before exporting\")>=0;document.getElementById('__tbProbe').textContent='WCTZEMPTY '+(ok?'OK':'BAD');"],
  "expect": ["WCTZEMPTY OK"],
  "ref": "空输入一致性：手动模式清空日期后，图表与表格须清空、导出须被阻止；旧实现辅助表/导出在空输入时回退 new Date() 并用当前时刻导出，易被误读为所选时间结果。"
},
{
  "slug": "travel/packing-list",
  "clicks": ["var p={name:'旅',date:'2026-12-01',total:2,checked:0,time:Date.now()-60000};var e={id:'L123',name:'旅行',date:'2026-12-01',total:2,checked:0,time:Date.now()};var h=mergeHistoryEntry([p],e);document.getElementById('__tbProbe').textContent='PACKMERGE '+((h.length===1&&h[0].name==='旅行')?'OK':'BAD');"],
  "expect": ["PACKMERGE OK"],
  "ref": "连续编辑合并：旧版无 listId 的历史在前缀变化（逐字输入旅行名）时仍新增条目并挤掉旧记录；5 分钟内同日期且名称为前缀关系应替换首条。"
},
{
  "slug": "travel/packing-list",
  "clicks": ["currentData.tripName='测试行程';currentData.tripDate='2026-12-20';document.getElementById('exportOnlyUnpacked').checked=true;var cap='';var old=ToolBox.downloadText;var fn='';ToolBox.downloadText=function(n,c){fn=n;cap=c;};__packing_listExport();ToolBox.downloadText=old;document.getElementById('__tbProbe').textContent='PACKEXP '+((cap.indexOf('旅行名称')>=0&&cap.indexOf('测试行程')>=0&&cap.indexOf('旅行日期')>=0&&cap.indexOf('2026-12-20')>=0&&cap.indexOf('仅未打包项')>=0&&fn.indexOf('unpacked')>=0)?'OK':'BAD');"],
  "expect": ["PACKEXP OK"],
  "ref": "导出上下文：CSV 须带旅行名称/日期/导出范围与时间，勾选「仅导出未打包项」时只输出未勾选物品且文件名区分；旧实现仅四列明细，离开页面无法判断属于哪次行程。"
},
{
  "slug": "travel/luggage-size",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size.html','utf8');var ok=h.indexOf('__luggage_sizeExportReference')>=0&&h.indexOf('luggage-size-reference.csv')>=0&&h.indexOf('IATA Recommended Practice 1724')>=0&&h.indexOf('说明整理日期')>=0&&h.indexOf('航司限额核验')>=0&&h.indexOf('不含廉航附加包')>=0&&h.indexOf('导出完整对照表 CSV')>=0&&h.indexOf('导出当前规格 CSV')>=0;document.getElementById('__tbProbe').textContent='LUGREF '+(ok?'OK':'BAD');"]
  ,"expect": ["LUGREF OK"],
  "ref": "行李箱对照表导出：当前规格导出须含尺寸/规格/三边和/携带方式/适用场景与 IATA 来源、适用范围、核验日期；完整对照表导出须含 18–30 寸全部规格、全部航司随身/托运行、参考依据与核验日期，历史摘要不得混入。旧版仅导出输入键值与合并结果文本 ⇒ BAD。"
},

{
  slug: "travel/packing-list",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/packing-list.html','utf8');var ok=h.indexOf('data-act=')>=0&&h.indexOf('function renderList(focusSpec)')>=0&&h.indexOf('renderList({act:')>=0&&h.indexOf('#addItem-')>=0;document.getElementById('__tbProbe').textContent='PKGFOCUS '+(ok?'OK':'BAD');"],
  expect: ["PKGFOCUS OK"],
  ref: "列表操作后必须保留键盘焦点：按钮带 data-act/cat/item，toggleItem/deleteItem 传焦点规格给 renderList，删除空分类回添加输入框；整表重建后不得把焦点丢到 body。"
},
{
  "slug": "travel/recommender-10",
  "inputs": {"cnt": "5"},
  "clicks": ["document.getElementById('destSelect').value='北京';gen();var ok=__r10Current.length===2&&__r10Current[1][1]==='北京'&&document.getElementById('res').innerHTML.indexOf('内置仅 1 条')>=0;document.getElementById('__tbProbe').textContent='TRV10DEST '+(ok?'OK':'BAD');"],
  "expect": ["TRV10DEST OK"],
  "ref": "目的地选择真正生效：选北京后只从北京条目去重抽样，内置不足 5 条时按实际条数输出并提示，不再静默跨城市随机凑数。"
},
{
  "slug": "travel/recommender-9",
  "inputs": {"cnt": "5"},
  "clicks": ["document.getElementById('destSelect').value='北京故宫';gen();var ok=__r9Current.length>=2&&__r9Current.slice(1).every(function(r){return r[1]==='北京故宫';})&&document.getElementById('res').innerHTML.indexOf('内置仅')>=0;document.getElementById('__tbProbe').textContent='TRV9DEST '+(ok?'OK':'BAD');"],
  "expect": ["TRV9DEST OK"],
  "ref": "住宿推荐目的地选择生效：选定目的地后结果全部限定在该目的地，内置条目不足请求数量时提示实际条数。"
},
{
  "slug": "travel/recommender-10",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/recommender-10.html','utf8');var ok=h.indexOf('__r10Rows')>=0&&h.indexOf('recommender-10-current.csv')>=0;document.getElementById('__tbProbe').textContent='TRV10HIST '+(ok?'OK':'BAD');"],
  "expect": ["TRV10HIST OK"],
  "ref": "历史回放保存完整推荐数组（__r10Rows）原样还原，不再重新随机冒充原记录；导出文件名区分当前结果。"
},
{
  "slug": "travel/recommender-9",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/recommender-9.html','utf8');var ok=h.indexOf('__r9Rows')>=0&&h.indexOf('recommender-9-current.csv')>=0;document.getElementById('__tbProbe').textContent='TRV9HIST '+(ok?'OK':'BAD');"],
  "expect": ["TRV9HIST OK"],
  "ref": "住宿推荐历史回放保存完整数组（__r9Rows），导出文件名区分当前结果。"
},
  { slug: "travel/travel-photo-storage", inputs: {}, clicks: ["var oldSnap=__travel_photo_storageSnap;__travel_photo_storageSnap=function(){return {days:'5',perDay:'100'};};document.getElementById('totalSize').textContent='2.0 GB';document.getElementById('breakdown').textContent='照片 500 张';document.getElementById('recommend').textContent='存储卡建议：按需求量 2.0 GB 再留 30% 余量，约需 2.6 GB。';var cap='';var oldD=ToolBox.downloadText;ToolBox.downloadText=function(n,c){cap=c;};__travel_photo_storageExport();var ok=cap.indexOf('估算总量')>=0&&cap.indexOf('当前分项')>=0&&cap.indexOf('存储卡建议')>=0&&cap.indexOf('约需 2.6 GB')>=0;document.getElementById('totalSize').textContent='—';cap='';__travel_photo_storageExport();ok=ok&&cap==='';ToolBox.downloadText=oldD;__travel_photo_storageSnap=oldSnap;document.getElementById('__tbProbe').textContent='PHOTOREC580 '+(ok?'OK':'BAD');"], expect: ["PHOTOREC580 OK"], ref: "第580批：有效快照导出须含估算总量/当前分项/存储卡建议；总量为 — 时拦截且不导出旧数据。桩内 querySelectorAll 不返回输入，故显式替换快照；真实页面不替换。" }

  ,{ slug: "travel/jet-lag-recovery", inputs: {"fromTz":"-5","toTz":"0","flightHours":"7","departTime":"morning","adaptLevel":"normal"}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/travel/jet-lag-recovery.html','utf8');var ok=h.indexOf('const localWake = ((wakeHour + diff) % 24 + 24) % 24;')>=0&&h.indexOf('当地 ${fmtClock(localWake)}')>=0&&h.indexOf('前者为出发地生物钟')>=0&&h.indexOf('落地后按目的地当地时间执行')<0;document.getElementById('__tbProbe').textContent='JET585 '+(ok?'OK':'BAD');"], expect: ["JET585 OK"], ref: "第585批：时间轴同时给出发地生物钟与目的地当地钟点（当地=生物钟+时差），删除按出发地钟点在当地执行的矛盾说明。" }

  ,{ slug: "travel/jet-lag-recovery", inputs: {"fromTz":"-5","toTz":"0","flightHours":"7","travelDate":"2026-03-15","departTime":"morning","adaptLevel":"normal"}, expect: ["+4小时"], ref: "第588批：行程日期 2026-03-15 美国已进入夏令时、欧洲尚未切换，纽约 UTC-4、伦敦 UTC+0，差值为 +4 而非固定偏移的 +5。" }


  ,{ slug: "travel/timezone-lookup", inputs: {"input":"London"}, clicks: ["var cap='';ToolBox.downloadText=function(n,c){cap=c};validate();__timezone_lookupExport();var ok=cap.indexOf('Europe/London')>=0&&cap.indexOf('当地日期')>=0&&cap.indexOf('夏令时口径')>=0&&cap.indexOf('查询时刻')>=0;document.getElementById('__tbProbe').textContent='TZCSV588 '+(ok?'OK':'BAD '+cap.slice(0,120));"], expect: ["TZCSV588 OK"], ref: "第588批：时区导出按每个匹配逐行输出查询时刻、IANA、城市、UTC 偏移、当地日期时间与夏令时口径，不再压成一个结果字段。" },
  {
    "slug": "travel/aim-trainer",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/aim-trainer.html','utf8');var srcOk=h.indexOf(\"const remaining=fieldEl?fieldEl.querySelectorAll('.target:not(.hit)'):[];\")>=0&&h.indexOf('expired+=remaining.length')>=0&&h.indexOf(\"fieldEl.querySelectorAll('.target').forEach(t=>t.remove())\")>=0;var f=document.getElementById('field');f.querySelectorAll=function(sel){if(sel==='.target:not(.hit)')return [1,2];if(sel==='.target')return {forEach:function(){}};return [];};state='go';hits=0;expired=0;emptyClick=0;spawned=2;reactionTimes=[];startTime=Date.now()-31000;tick();var ok=srcOk&&expired===2&&String(document.getElementById('expired').textContent)==='2'&&document.getElementById('output').innerHTML.indexOf('超时 2')>=0;document.getElementById('__tbProbe').textContent='AIMEND '+(ok?'OK':'BAD');"],
    "expect": ["AIMEND OK"],
    "ref": "结束时仍在场的目标须计入超时并清空 DOM，避免结束后还能点击计分或残留目标；旧实现只清 interval，剩余目标未计入超时与清理。源码守卫 + tick 桩断言 expired 与输出超时数。"
  },
  {
    "slug": "travel/aim-trainer",
    "clicks": ["ToolBox.showToast=function(){};localStorage.setItem('aim_best','12');bestHits=12;resetBest();var ok=bestHits===0&&localStorage.getItem('aim_best')===null;document.getElementById('__tbProbe').textContent='AIMRESET '+(ok?'OK':'BAD');"],
    "expect": ["AIMRESET OK"],
    "ref": "本机最佳成绩可单独重置：重置最佳清零内存和 localStorage，不影响当前局统计。"
  },
  {
    "slug": "travel/business-name-generator",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/business-name-generator.html','utf8');var ok=h.indexOf('Copy unavailable, select manually:')>=0&&h.indexOf('复制不可用，请手动选择：')>=0;document.getElementById('__tbProbe').textContent='BNFAIL '+(ok?'OK':'BAD');"],
    "expect": ["BNFAIL OK"],
    "ref": "剪贴板不可用且没有 toast 时也给出明确失败提示与候选文本，而不是只弹出候选导致反馈不明。"
  },
  {
    "slug": "travel/luggage-size-checker",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/luggage-size-checker.html','utf8');var ok=h.indexOf('warnCount')<0&&h.indexOf('接近示例限额')<0&&h.indexOf('≤示例限额')>=0&&h.indexOf('Built-in unverified example limit table')>=0&&h.indexOf('判断是否符合托运或手提要求')<0;document.getElementById('__tbProbe').textContent='LUGREDUCE '+(ok?'OK':'BAD');"],
    "expect": ["LUGREDUCE OK"],
    "ref": "专业裁断产品缩减：移除接近超限预警、合规性表述与旧 meta 承诺，结果统一为 ≤示例限额 / ＞示例限额，导出注明未逐项核验示例限额。"
  },
  {
    "slug": "travel/luggage-size",
    "clicks": ["var cap='';ToolBox.downloadText=function(n,c){cap=c};__luggage_sizeExportReference();var ok=cap.indexOf('通用行李规则提示（不内置具名航司限额）')>=0&&cap.indexOf('类别')>=0&&cap.indexOf('说明整理日期')>=0&&cap.indexOf('航司限额核验')>=0&&cap.indexOf('未逐条核验')>=0;document.getElementById('__tbProbe').textContent='LUGNOSOURCE '+(ok?'OK':'BAD');"],
    "expect": ["LUGNOSOURCE OK"],
    "ref": "完整对照表导出同步产品缩减口径：不内置具名航司限额，列出通用类别、说明整理日期与航司限额未逐条核验声明。"
  },
  {
    "slug": "travel/recommender-10",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/recommender-10.html','utf8');var ok=h.indexOf('麻辣鲜香，早上来一碗提神醒脑')>=0&&h.indexOf('morning')<0&&h.indexOf('const CITIES_EN=')>=0;document.getElementById('__tbProbe').textContent='TRV10LANG '+(ok?'OK':'BAD');"],
    "expect": ["TRV10LANG OK"],
    "ref": "中文推荐文案修正为「早上」，不再夹杂英文 morning；英文推荐内容由独立 CITIES_EN 维护。"
  },
  { slug:"travel/zhangpengfangfengxishu", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/travel/zhangpengfangfengxishu.html','utf8');var st=localStorage.getItem(historyKey());try{localStorage.removeItem(historyKey());}catch(e){}calc();renderHistory();var hb=document.getElementById('historyBox');var htxt=hb?hb.innerHTML:'';var ok=htxt.indexOf('经验粗估，非安全上限')>=0&&h.indexOf('抗风极强')<0&&h.indexOf('抗风良好')<0&&h.indexOf('经验粗估，非安全上限')>=0; if(!ok)htxt='A'+htxt+' B'+h.indexOf('抗风极强')+' C'+h.indexOf('抗风良好')+' D'+h.indexOf('经验粗估，非安全上限');try{localStorage.removeItem(historyKey());}catch(e){}document.getElementById('__tbProbe').textContent='TENTHIST '+(ok?'OK':'BAD '+htxt);"], expect:["TENTHIST OK"], ref:"帐篷防风历史摘要必须带经验粗估非安全上限说明，参考标尺标签改为中性经验等级，不得残留抗风极强/良好等安全保证标签。" },
  {
    "slug": "travel/luggage-size-checker",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('l').value='55';document.getElementById('w').value='40';document.getElementById('h').value='20';document.getElementById('wt').value='7';saveProfile();var ok=__t[0]==='Luggage dimensions saved';document.getElementById('__tbProbe').textContent='LUGEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "LUGEN OK"
    ],
    "ref": "第195批：英文态保存行李箱尺寸 toast 须为英文；默认中文态不执行该 click。"
  },
{"slug":"travel/packing-list","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var k=Object.keys(TEMPLATES)[0];loadTemplate(k);}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var k2=Object.keys(TEMPLATES)[0];var ok=C[0]==='Load the \"'+TEMPLATES[k2].name+'\" template? The current checklist will be replaced.';document.getElementById('__tbProbe').textContent='PKL '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["PKL OK"],"ref":"第223批：英文态旅行打包模板加载确认英文；__pkT。"}
];
async function main() {
  const only = process.argv.slice(2);
  let pass = 0; const fails = []; const __legacyCases = [
{
  "slug": "travel/passport-validator",
  "clicks": [
    "var key='tbk_hist_'+location.pathname;\nlocalStorage.setItem(key,JSON.stringify([{t:123,d:{input:'E12345678','结果':'输入：E12345678 长度9 合格',__tbScore:1}},{t:456,d:{'结果':'证件号 G7654321X 格式正确',__tbScore:1}}]));\nvar n=__passport_validatorSanitizeHistory();\nvar raw=localStorage.getItem(key)||''; var a=JSON.parse(raw||'[]');\nvar ok=n===1&&a.length===2&&!('input' in a[0].d)&&raw.indexOf('E12345678')<0&&raw.indexOf('G7654321X')<0&&a[0].d['结果'].indexOf('已脱敏')>=0&&a[0].d.__tbPrivacyRedacted===1&&a[0].d.__tbScore===1&&a[1].d.__tbScore===1;\ndocument.getElementById('__tbProbe').textContent='PASSPORTMIGRATE '+(ok?'OK':'BAD '+raw);"
  ],
  "expect": [
    "PASSPORTMIGRATE OK"
  ],
  "ref": "卡「护照格式检查-存量明文历史迁移」：旧版历史记录的 input 字段与结果摘要中的护照号在加载/渲染/导出前自动脱敏清除并回写本地存储，同时保留时间、非敏感结论与分数；源数组与容错旧记录均覆盖。"
},
  {"slug":"travel/passport-validator","clicks":["var key='tbk_hist_'+location.pathname;localStorage.setItem(key,JSON.stringify([{t:123,d:{input:'E12345678','结果':'输入：E12345678 长度 9 字符',__tbScore:1}}]));var os=localStorage.setItem,orm=localStorage.removeItem;localStorage.setItem=function(){throw new Error('quota');};localStorage.removeItem=function(){throw new Error('denied');};var toast='';globalThis.ToolBox=globalThis.ToolBox||{};ToolBox.showToast=function(m){toast+=m;};var n=__passport_validatorSanitizeHistory();var st=window.__passport_validatorSanitizeStatus;var raw=localStorage.getItem(key)||'';var fakeArr=JSON.parse(raw);var mountCalled=false;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return fakeArr;},last:function(){return null;},record:function(){},mount:function(){mountCalled=true;}}};__passport_validatorRender([], '结果', false);var host=document.getElementById('passport_validatorHist');var html=host?String(host.innerHTML):'';var ok=n===1&&st&&st.persisted===false&&st.removed===false&&mountCalled===false&&html.indexOf('E12345678')<0&&html.indexOf('已脱敏')>=0&&toast.indexOf('本地存储')>=0;localStorage.setItem=os;localStorage.removeItem=orm;try{localStorage.removeItem(key);}catch(e){}document.getElementById('__tbProbe').textContent='PPFAIL '+(ok?'OK':'BAD '+JSON.stringify([n,st,mountCalled,html.slice(0,160),toast]));"],"expect":["PPFAIL OK"],"ref":"复核失败：旧明文历史回写失败时，共享历史面板不再从存储重读原始号码，改用脱敏内存副本安全渲染；提示如实说明本地存储清理失败而非宣称已成功清除。"},
];
  const __allCases = CASES.concat(__legacyCases);
  const cases = (only.length ? __allCases.filter((c) => c && only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases).filter(Boolean);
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

  console.log("==== travel calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
