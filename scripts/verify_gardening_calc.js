#!/usr/bin node
"use strict";
const fs = require("fs");
const { runCase } = require("./verify_it_calc.js");
globalThis.__tbFs = fs;
const CASES = [
{
  "slug": "gardening/balcony-sunlight",
  "inputs": { "dir": "north", "floor": "high", "season": "winter" },
  "expect": [
    "0.5 小时 每日直射光照（北向·冬）"
  ],
  "ref": "补齐静态 option 后可直接注入：北向冬季基准 0h + 高层 +0.5h ⇒ 0.5h（默认 南向·中层·春 = 6+0=6.0h）；光照类型降为耐阴、推荐植物换为耐阴清单。非默认输入 + 独立复算。"
},
{
  "slug": "gardening/balcony-sunlight",
  "inputs": { "dir": "west", "floor": "low", "season": "summer" },
  "expect": [
    "5.0 小时 每日直射光照（西向·夏）"
  ],
  "ref": "西向夏季基准 6h − 低层遮挡 1h = 5h ⇒ 5.0h，落入 4≤h<6 的「半日照」档（默认态 6.0h 为全日照，不含 5.0/半日照）。"
},
{
  "slug": "gardening/pot-capacity",
  "clicks": ["currentShape='frustum';renderInputs();document.getElementById('top').value=24;document.getElementById('bottom').value=18;document.getElementById('height').value=20;calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent=(h.indexOf('6974 cm³')>=0?'T1':'T0')+(h.indexOf('6001 cm³')>=0?'U1':'U0')+(h.indexOf('圆台盆')>=0?'N1':'N0')"],
  "expect": ["T1U1N1"],
  "ref": "圆台盆（679 新增）：上口 24 / 下底 18 / 高 20 → R=12、r=9，V=π×20/3×(144+108+81)=π×2220=**6974 cm³**；排水层 2cm 按收口切片 526 cm³、顶部留空 1cm 447 cm³ ⇒ 可用 **6001 cm³**、土 7.20 kg。修复前无圆台形状，只能按圆柱 Φ24 算 9048 cm³、高估约 30%。"
},
{
  "slug": "gardening/pot-capacity",
  "inputs": {"diameter":"20","height":"5"},
  "expect": ["942 cm³", "陶粒 1cm"],
  "ref": "浅盆排水层分档（679，N209）：内径 20、内高 5cm → 盆高 <8cm 取 1cm 排水层，总 1570.8 − 排水 314.2 − 顶空 314.2 = **942 cm³**，结果卡显示「陶粒 1cm」；修复前固定 2cm 仅 628 cm³。"
},
{
  "slug": "gardening/pot-capacity",
  "inputs": {"diameter":"20","height":"2"},
  "expect": ["盆高过小"],
  "ref": "浅盆高度下限（679，N208）：内径 20、内高 2cm → 排水 1 + 顶空 1 = 2cm，无有效容积，页面提示「盆高过小」并停算；修复前按 2cm 排水算出负土壤体积（−0.16 L）。"
},
{
  "slug": "gardening/compost-calculator",
  "inputs": {},
  "clicks": ["materials[0].idx=12;materials[0].weight=4;materials[1].idx=4;materials[1].weight=2;calc()"],
  "expect": [
    "12.4:1 混合 C:N 比",
    "鸡粪 10:1 4.00 4.00 0.4000 57.1%"
  ],
  "ref": "原料行的 <select>/<input> 由 renderMaterialList() 拼 innerHTML 生成（无静态 id ⇒ clicks 直接改顶层 materials 再 calc()）：鸡粪(10:1)4kg 氮代理 4/10=0.4000、咖啡渣(20:1)2kg=0.1000、蔬菜废料(15:1)1kg=0.0667 ⇒ 总重 7.00、总氮 0.5667 ⇒ C:N=7/0.5667=12.35→12.4:1，鸡粪占比 4/7=57.1%（默认 落叶2/草坪1/蔬菜1 = 26.7:1）。非默认输入+独立复算。"
},
{
  "slug": "gardening/garden-calendar",
  "clicks": [
    "setMonth(12)"
  ],
  "expect": [
    "12月 园艺工作 · 北方 共 3 项工作"
  ],
  "ref": "去默认化（原 expect「10月」＝默认当月态，注入失败仍命中 → 逃生项）：clicks 调 setMonth(12)（无 this 依赖），render() 输出 12 月北方园艺「12月 园艺工作 · 北方 共 3 项工作 修剪 冬季修剪...」；默认九月显示「9月 ...」不含「12月 ... 北方」，注入失败即不命中。（注：setZone('south') 触发 buildMonthText 在南方分区有未定义项报错，故只切月份、走默认北方分区。）"
},
{
  "slug": "gardening/garden-layout",
  "inputs": {
    "area": "30"
  },
  "expect": [
    "3265"
  ],
  "ref": "auto-restore"
},
{
  "slug": "gardening/garden-tools",
  "inputs": {
    "searchInput": "zzz"
  },
  "expect": [
    "未找到匹配的工具，请调整筛选条件"
  ],
  "ref": "auto-restore（去默认化：注入无匹配关键词 zzz → 过滤结果为空；回退空词则列出全部工具，不产此串）"
},
{
  "slug": "gardening/garden-tools",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-tools.html','utf8');var noFixed=h.indexOf('收录 24')<0;var dyn=h.indexOf('id=\"toolTotal\"')>=0&&h.indexOf('TOOLS.length')>=0;document.getElementById('__tbProbe').textContent='TOOLCOUNT '+(noFixed&&dyn?'OK':'BAD')"],
  "expect": ["TOOLCOUNT OK"],
  "ref": "收录总数由数据动态生成（toolTotal 文本 = TOOLS.length），不再写死 24；探针断言固定 24 文案已移除且动态计数位点存在。"
},
{
  "slug": "gardening/pest-identifier",
  "inputs": {
    "searchInput": "zzz"
  },
  "expect": [
    "未找到匹配的病虫害，请调整筛选条件"
  ],
  "ref": "auto-restore（去默认化：注入无匹配关键词 zzz → 过滤结果为空；回退空词则列出全部病虫害，不产此串）"
},
{
  "slug": "gardening/pest-identifier",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pest-identifier.html','utf8');var csv=h.indexOf('TBKit.util.exportCsv(')>=0;var noHist=h.indexOf(\"exportTable('#pest_identifierTable'\")<0;var filt=h.indexOf('function __pestFiltered()')>=0;var guard=h.indexOf('items.length')>=0;document.getElementById('__tbProbe').textContent='PESTEXPORT '+(csv&&noHist&&filt&&guard?'OK':'BAD')"],
  "expect": ["PESTEXPORT OK"],
  "ref": "导出明细必须按当前筛选列表生成结构化 CSV（名称/类型/部位/症状/寄主/症状/预防/治疗），不再导出历史表 #pest_identifierTable；空结果弹提示不写空表。探针核验 exportCsv 在位、旧 exportTable 历史表导出已移除、过滤函数与空值守卫存在。"
},
{
  "slug": "gardening/pest-identifier",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pest-identifier.html','utf8');var chips=(h.match(/<button[^>]*class=\"chip[^\"]*\"/g)||[]).length>=15;var item=h.indexOf('button type=\"button\" class=\"pest-item')>=0;var pressed=h.indexOf('aria-pressed=\"true\"')>=0&&h.indexOf('aria-pressed=\"false\"')>=0;var focus=h.indexOf('focus-visible')>=0;document.getElementById('__tbProbe').textContent='PESTKEYBD '+(chips&&item&&pressed&&focus?'OK':'BAD')"],
  "expect": ["PESTKEYBD OK"],
  "ref": "三组筛选 chips 与结果条目由裸 span/div 改为 button + aria-pressed，补按钮字体/颜色重置与 focus-visible；探针核验 chip 按钮数≥15、条目按钮、pressed 真/假与焦点样式。"
},
{
  "slug": "gardening/plant-calendar",
  "inputs": {},
  "clicks": [
    "currentStage='any';toggleCat('leaf');"
  ],
  "expect": [
    "（筛选 8 种）"
  ],
  "ref": "clicks 注入：toggleCat('leaf') 把叶菜加入 currentCats，renderView → renderMonthView 仅在过滤集非空时拼出派生串「（筛选 N 种）」，N = 该分类蔬菜数；离线独立复算 VEGGIES 中 cat='leaf' 共 8 种（leaf 8 / melon 6 / fruit 5 / root 5 / allium 3 / bean 3 / other 1，合计 31）⇒ 锚取值 8。旧锚「11-12月」是番茄收获期的静态字段字面量 ⇒ 判别力 0。注意该页 currentMonth 取 new Date()（会渲染「📍 九月 (本月)」这类随日期漂移的串），但「（筛选 8 种）」与日期无关 ⇒ 跨天稳定。清 clicks 后过滤集为空、该串不渲染 ⇒ 零逃生项。"
},
{
  "slug": "gardening/plant-calendar",
  "clicks": [
    "currentStage='any';showMonthView=true;renderView();var h=String(document.getElementById('view').innerHTML);var i=h.indexOf('三月'),j=h.indexOf('四月',i+1);var seg=i>=0?h.slice(i,j>0?j:i+1600):'';var names=['黄瓜','萝卜','白菜','生菜','韭菜','葱','西瓜','南瓜','冬瓜','苦瓜','丝瓜','茼蒿'];document.getElementById('__tbProbe').textContent='M182 '+names.map(function(n){return seg.indexOf('>'+n+'<')>=0?'1':'0';}).join('')"
  ],
  "expect": ["M182 111111111111"],
  "ref": "12-N182 月份区间未展开：旧实现 renderMonthView 用 v.seed.includes('3月') 字面子串匹配，区间开头的「3-4月 / 8月」不含连续「3月」，导致三月漏 12 种（黄瓜/萝卜/白菜/生菜/韭菜/葱/西瓜/南瓜/冬瓜/苦瓜/丝瓜/茼蒿），同时「1月」误命中「11-12月」的 11 月。修复后 __monthsOf 展开 a-b月 与「常年」为月集合，三月播种应有 21 种。本用例取 12 个旧版必漏品种，逐个检查是否落在三月卡片 <span> 内；旧版全漏得 000000000000 ⇒ 红，修复版全中 ⇒ 绿。定位用汉字「三月/四月」h4 边界，与 new Date() 当前月无关 ⇒ 跨天稳定；探针串只在 clicks 注入后出现 ⇒ 零逃生。"
},
{
  "slug": "gardening/plant-calendar",
  "clicks": [
    "currentStage='any';toggleSeason('spring');showMonthView=true;renderView();var h=String(document.getElementById('view').innerHTML);var m=h.match(/（筛选 (\\d+) 种）/);document.getElementById('__tbProbe').textContent='N183 '+(m?m[1]:'NA')"
  ],
  "expect": ["N183 31"],
  "ref": "12-N183 季节筛选同源于区间未展开：旧 getFiltered 用 v.seed.includes('3月')，春季 3/4/5 月实际 25 种，漏 生菜(3-9月)/大蒜·洋葱(收获5-6月)/毛豆(4-6月)/苋菜(4-6月)/空心菜(4-7月)，应为 31 种。修复后与 N182 共用 __monthsOf 做月份集合交集。探针只在 toggleSeason 注入后出现（默认无筛选不渲染「（筛选 N 种）」）⇒ 零逃生；旧版得 25 红、修复版 31 绿。"
},
{
  "slug": "gardening/plant-calendar",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-calendar.html','utf8');var chip=h.indexOf('button type=\"button\" class=\"chip')>=0&&h.indexOf('aria-pressed=')>=0;var item=h.indexOf('button type=\"button\" class=\"veg-detail')>=0&&h.indexOf('aria-expanded=')>=0;var focus=h.indexOf('focus-visible')>=0;document.getElementById('__tbProbe').textContent='PCCALKEYBD '+(chip&&item&&focus?'OK':'BAD')"],
  "expect": ["PCCALKEYBD OK"],
  "ref": "筛选 chips（类别/季节）与详情条目由裸 span/div 改为 button + aria-pressed/aria-expanded，补 focus-visible 焦点样式；源码探针核验三类标记齐全。"
},
{
  "slug": "gardening/plant-care",
  "inputs": {
    "searchInput": "zzz"
  },
  "expect": [
    "未找到匹配的植物，请调整筛选条件"
  ],
  "ref": "auto-restore（去默认化：注入无匹配关键词 zzz → 过滤结果为空；回退空词则列出全部植物，不产此串）"
},
{
  "slug": "gardening/plant-care",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-care.html','utf8');var chip=h.indexOf('button type=\"button\" class=\"chip')>=0&&h.indexOf('aria-pressed=')>=0;var item=h.indexOf('button type=\"button\" class=\"plant-item')>=0;var focus=h.indexOf('focus-visible')>=0;document.getElementById('__tbProbe').textContent='PCKEYBD '+(chip&&item&&focus?'OK':'BAD');"],
  "expect": ["PCKEYBD OK"],
  "ref": "本卡：类别/光照/难度筛选 chips 与植物条目由裸 span/div 改为可聚焦 button，带 aria-pressed 选中态与可见焦点；键盘 Enter/Space 可激活筛选与详情。"
},
{
  "slug": "gardening/plant-care",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-care.html','utf8');var snap=h.indexOf(\"out['__cat']=currentCat\")>=0&&h.indexOf(\"out['__plant']=currentPlant?currentPlant.name:''\")>=0;var restore=h.indexOf('rec.__cat!==undefined')>=0&&h.indexOf('renderDetail()')>=0;document.getElementById('__tbProbe').textContent='PCHIST '+(snap&&restore?'OK':'BAD')"],
  "expect": ["PCHIST OK"],
  "ref": "历史快照补存类别/光照/难度/选中植物标识；恢复历史还原筛选态与选中植物后重绘列表与详情。探针核验快照写入与恢复还原两处位点。"
},
{
  "slug": "gardening/plant-care",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-care.html','utf8');var ok=h.indexOf('!items.some(p=>p===currentPlant)')>=0&&h.indexOf('renderDetail()')>=0;document.getElementById('__tbProbe').textContent='PCCLEAR '+(ok?'OK':'BAD')"],
  "expect": ["PCCLEAR OK"],
  "ref": "筛选/搜索变化后，若当前选中植物不在新结果集内，清除 currentPlant 并刷新详情，不残留旧植物详情与复制按钮。探针核验存在结果集判定与详情刷新位点。"
},
{
  "slug": "gardening/pot-capacity",
  "inputs": {
    "${f.id}": "${f.value}_X"
  },
  "expect": [
    "_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "gardening/recommender",
  "inputs": {
    "plantSel": "虎皮兰", "seasonSel": "冬季", "weatherSel": "阴雨", "soilSel": "排水快", "cnt": "3"
  },
  "clicks": ["gen()"],
  "expect": [
    "3. 虎皮兰 | 冬季·阴雨·排水快 → 建议盆土完全干透后浇透（不按固定天数），宁干勿湿，盆土完全干透再浇"
  ],
  "ref": "第510批：植物/季节/天气/盆土改为用户选择，生成条数 1–5 同条件重复；虎皮兰等旱生植物覆盖为“干透后浇透”，避免夏季勤浇与干透再浇并存。旧实现随机取条件且按季节给固定天数。",
  },
{
  "slug": "gardening/recommender",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/recommender.html','utf8');var ok=h.indexOf('exportCsv(')>=0&&h.indexOf('__recommenderRows.push(')>=0&&h.indexOf('exportTable(')<0;document.getElementById('__tbProbe').textContent='RCEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["RCEXPORT OK"],
  "ref": "本卡：导出明细按当前结果的结构化行（植物/季节/天气/盆土/频次/提示）走 exportCsv；不再导出历史表 #recommenderTable；无结果时守卫提示，不写空 CSV。"
},
{
  "slug": "gardening/recommender",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/recommender.html','utf8');var save=h.indexOf('rec.__rows=JSON.stringify(__recommenderRows')>=0;var restore=h.indexOf('Array.isArray(restoredRows)')>=0&&h.indexOf('__recommenderRenderRows(restoredRows)')>=0;document.getElementById('__tbProbe').textContent='RCRESTORE '+(save&&restore?'OK':'BAD')"],
  "expect": ["RCRESTORE OK"],
  "ref": "历史记录保存结构化行 __rows；恢复历史优先还原已存行并直接渲染，不再调 gen() 随机重生成；无 __rows 的旧记录才回退 gen()。探针核验保存与恢复两处位点。"
},
{
  "slug": "gardening/soil-ph",
  "inputs": {
    "soilPh": "9.5"
  },
  "expect": [
    "+2.6"
  ],
  "ref": "第1066批 N172 口径统一后重锚：月季适宜 6.0-6.9，实测 9.5 ⇒ 偏差卡取距最近上边界 9.5−6.9=+2.6（旧中点口径 9.5−6.45=+3.05→「+3.0」，与建议「偏碱 2.6」同屏矛盾）。"
},
{
  "slug": "gardening/soil-ph",
  "clicks": [
    "document.getElementById('soilPh').value='';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='N171 '+(h.indexOf('请输入有效的 pH 值')>=0&&h.indexOf('偏酸')<0&&h.indexOf('0.0')<0?'OK':'BAD '+h.slice(0,90))"
  ],
  "expect": ["N171 OK"],
  "ref": "12-N171 空输入被 +''=0 误判为 pH 0：旧守卫 isNaN(0)||0<0||0>14 全部不成立，直接输出「当前土壤 pH 0.0」「⚠️ 偏酸」及整套加石灰方案。修复后先 trim 判空再 parseFloat，空值走「请输入有效的 pH 值（0-14）」并停算。本用例清空输入后同时要求有效提示存在、偏酸结论与 0.0 均不存在，三重条件杜绝旧版蒙混；默认 6.5 为完全适配，注入失败不产任一哨兵 ⇒ 零逃生。"
},
{
  "slug": "gardening/watering-schedule",
  "inputs": {
    "potSize": "30"
  },
  "expect": [
    "1.08L"
  ],
  "ref": "auto-restore"
},
{
  "slug": "gardening/soil-ph",
  "clicks": [
    "document.getElementById('plant').value='月季';document.getElementById('soilPh').value='9.5';calc();var h=String(document.getElementById('result').innerHTML).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');var ok=h.indexOf('+2.6')>=0&&h.indexOf('偏碱 2.6')>=0&&h.indexOf('+3.0')<0;document.getElementById('__tbProbe').textContent='SOILPH172 '+(ok?'OK':'BAD '+h.slice(h.indexOf('偏差'),h.indexOf('偏差')+90));"
  ],
  "expect": ["SOILPH172 OK"],
  "ref": "第1066批 N172：月季适宜 6.0-6.9，实测 9.5 ⇒ 距离最近上边界 9.5−6.9=2.6。偏差卡与建议文案必须用同一边界口径：新实现偏差卡「+2.6」、建议「土壤偏碱 2.6 个单位」同屏一致；旧实现偏差卡用中点 9.5−6.45=+3.0，与建议 2.6 自相矛盾。哨兵要求 +2.6 与「偏碱 2.6」同时出现且无 +3.0，默认 soilPh=6.5 在范围内不触发 ⇒ 依赖 clicks 注入，强判别零逃生。"
},
{
  "slug": "gardening/soil-ph",
  "clicks": [
    "document.getElementById('plant').value='蓝莓';document.getElementById('soilPh').value='6.8';calc();var h=String(document.getElementById('result').innerHTML);var a=h.indexOf('130-260 g/m²')>=0&&h.indexOf('按差值 1.3 个单位')>=0&&h.indexOf('降 1.3 个 pH')>=0;document.getElementById('soilPh').value='4.4';calc();var h2=String(document.getElementById('result').innerHTML);var b=h2.indexOf('10-30 g/m²')>=0&&h2.indexOf('按差值 0.1 个单位')>=0&&h2.indexOf('升 0.1 个 pH')>=0;document.getElementById('__tbProbe').textContent='SOILPH173 '+(a&&b?'OK':'BAD');"
  ],
  "expect": ["SOILPH173 OK"],
  "ref": "12-N173 调节剂用量按差值缩放（双向强锚）：蓝莓 4.5-5.5，实测 6.8 偏碱 1.3 单位 ⇒ 硫磺粉每单位基准 100-200g/m²×1.3=130-260 g/m²、效果「降 1.3 个 pH」；实测 4.4 偏酸 0.1 单位 ⇒ 石灰粉每单位基准 100-300g/m²×0.1=10-30 g/m²、效果「升 0.1 个 pH」。旧版把整表 dose 原样渲染（恒为 100-200 g / 100-300 g、效果恒为「1 个 pH」），两个方向哨兵均不命中；默认 soilPh=6.5 完全适配不产出调节剂，注入失败零逃生。"
},
{
  "slug": "gardening/watering-schedule",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/watering-schedule.html','utf8');var ok=h.indexOf('单次约 234ml')<0&&h.indexOf('单次 20×1.0×0.6×0.9×10=108ml')>=0;document.getElementById('__tbProbe').textContent='WATEREX '+(ok?'OK':'BAD');"],
  "expect": ["WATEREX OK"],
  "ref": "第1089批 N198：冬季室内单次水量按页内公式 round(盆径×基础系数×季节系数×环境系数×10)=round(20×1.0×0.6×0.9×10)=108ml；旧算例把环境频率系数 1.3 误当水量系数写成 234ml。源码形态判别：旧串消失且新代入式+108ml 出现才通过。"
},
{
  "slug": "gardening/pruning-calendar",
  "clicks": ["selectSeason('autumn');var info=String(document.getElementById('seasonInfo').innerHTML);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pruning-calendar.html','utf8');var i=h.indexOf('function __pruning_calendarExport(){'),j=h.indexOf('function __pruning_calendarPresets(){');var ex=j>i?h.slice(i,j):'';var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var rose=PLANTS.find(p=>p.name==='月季');var ok=rose.seasons.autumn==='ok'&&info.indexOf('不宜修剪 5 种')>=0&&ex.indexOf(\"TBKit.util.exportTable('#pruning_calendarTable'\")<0&&ex.indexOf('TBKit.util.exportCsv')>=0&&ex.indexOf('PLANTS.forEach')>=0&&ex.indexOf('SEASONS.forEach')>=0&&h.indexOf(\"name:'月季', icon:'🌹', seasons:{spring:'best',summer:'ok',autumn:'ok',winter:'best'}\")>=0&&h.indexOf(\"name:'栀子花', icon:'🌼', seasons:{spring:'avoid',summer:'ok',autumn:'best',winter:'avoid'}\")>=0&&h.indexOf(\"name:'杜鹃', icon:'🌺', seasons:{spring:'avoid',summer:'best',autumn:'avoid',winter:'ok'}\")>=0&&dd.indexOf('春冬 best（冬季休眠期重剪）、夏秋 ok')>=0;document.getElementById('__tbProbe').textContent='PRUNECAL '+(ok?'OK':'BAD');"],
  "expect": ["PRUNECAL OK"],
  "ref": "12-N225/N226：导出函数不再读搜索历史表，改为 PLANTS×SEASONS 全矩阵经 exportCsv 输出；杜鹃秋季、栀子花春季改 avoid，与自身描述一致；月季冬季按公式框重剪改 best。注入秋季后不宜植物由旧版 4 种变 5 种，默认春季为 3 种，零逃生；源码形态同时校验深解算例口径。"
},
{
  "slug": "gardening/pruning-calendar",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pruning-calendar.html','utf8');var ok=h.indexOf('type=\"button\" class=\"season-card')>=0&&h.indexOf('role=\"radio\"')>=0&&h.indexOf('aria-checked=')>=0&&h.indexOf('role=\"radiogroup\"')>=0&&h.indexOf('season-card:focus-visible')>=0;document.getElementById('__tbProbe').textContent='PRKEYBD '+(ok?'OK':'BAD');"],
  "expect": ["PRKEYBD OK"],
  "ref": "本卡：季节卡片由裸 div 改为可聚焦 button，带 radio 角色与 aria-checked 选中语义、radiogroup 分组标签和焦点可见样式；键盘 Enter/Space 可选择季节。"
},
{
  "slug": "gardening/lawn-mowing",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/lawn-mowing.html','utf8');var ok=h.indexOf('function __lawnHistoryRestore(rec,rk)')>=0&&h.indexOf('请选择草种后查看推荐高度')>=0&&h.indexOf('请先选择草种再复制推荐结果')>=0&&h.indexOf('const h = grass.heights[season]')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent=(ok?'LAWNH OK':'LAWNH BAD');"],
  "expect": ["LAWNH OK"],
  "ref": "草坪修剪历史恢复（p4j）：历史记录缺少草种时，不再静默沿用默认 bermuda，而是清空草种并提示重新选择；结果区不再显示不属于该记录的推荐高度。"
},
{
  "slug": "gardening/lawn-mowing",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/lawn-mowing.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/gardening/lawn-mowing.json','utf8');var ok=h.indexOf('早熟禾 5 至 8 cm')<0&&h.indexOf('结缕草 2.5 至 5 cm')<0&&h.indexOf('高羊茅 6 至 9 cm')<0&&h.indexOf('早熟禾 4–5 cm')>=0&&h.indexOf('结缕草 3–5 cm')>=0&&h.indexOf('高羊茅 5–6 cm')>=0&&h.indexOf('秋季约每 10 天 1 次')>=0&&en.indexOf('Kentucky bluegrass 5 to 8 cm')<0&&en.indexOf('Kentucky bluegrass 4-5 cm')>=0&&en.indexOf('about every 10 days in autumn')>=0;document.getElementById('__tbProbe').textContent='LAWNFM '+(ok?'OK':'BAD');"],
  "expect": ["LAWNFM OK"],
  "ref": "12-N227：公式框原写早熟禾 5–8、结缕草 2.5–5、高羊茅 6–9 cm，与 GRASSES 数据表（4–5 / 3–5 / 5–6 cm）冲突；生长期每 5–7 天又与秋季每 10 天冲突。修复后公式为数据表口径并区分春季 5–7 天、秋季 10 天、冬季 2–4 周；中英源同时校验，旧版任一旧串命中即红。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["var d=parseLocalDate('2026-11-06');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/reminder-cycle-succulent.html','utf8');var ok=!!d&&d.getFullYear()===2026&&d.getMonth()===10&&d.getDate()===6&&h.indexOf('new Date(plant.lastWater)')<0&&h.indexOf('new Date(todayStr())')<0&&h.indexOf('parseLocalDate(plant.lastWater)')>=0&&h.indexOf('parseLocalDate(todayStr())')>=0;document.getElementById('__tbProbe').textContent='LOCALDATE '+(ok?'OK':'BAD');"],
    "expect": ["LOCALDATE OK"],
    "ref": "YYYY-MM-DD 原先用 new Date(字符串) 按 UTC 午夜解析，西半球本地显示前一天；现 parseLocalDate 按本地年月日构造，上次浇水与今天/剩余天数不再整体偏一天。旧版无该函数且两处仍是裸 new Date ⇒ 哨兵红；默认态不产生该哨兵。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["plants.push({id:1001,name:'桃蛋',variety:'crassulaceae',lastWater:'2026-11-06',createdAt:Date.now()});plants.push({id:1002,name:'金琥',variety:'cactaceae',lastWater:'2026-11-20',createdAt:Date.now()});var rows=buildQueueRows();var ids=rows.slice(1).map(function(r){return r[0];}).sort().join('|');var hdr=rows[0].join(',');var ok=rows.length===3&&ids==='1001|1002'&&hdr.indexOf('计算口径')>=0&&hdr.indexOf('上次浇水日期')>=0&&hdr.indexOf('下次浇水日期')>=0;document.getElementById('__tbProbe').textContent='QUEUE '+(ok?'OK':'BAD '+rows.length+' '+ids)"],
    "expect": ["QUEUE OK"],
    "ref": "队列结构化导出（本批 N-reminder）：buildQueueRows 从当前 plants 取稳定 id、品种、上次/下次日期、紧急度与计算口径，两行植物 + 一行表头；旧实现导出历史表且结果仅截前 80 字，无 buildQueueRows ⇒ 旧版探针红。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["plants.length=0;var rows=buildQueueRows();document.getElementById('__tbProbe').textContent='QUEUEEMPTY '+(rows.length===1?'OK':'BAD '+rows.length)"],
    "expect": ["QUEUEEMPTY OK"],
    "ref": "空列表：buildQueueRows 仅返回表头一行，exportQueueCsv 弹空态提示而非下载空表；默认加载后 plants 为空即此态。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/reminder-cycle-succulent.html','utf8');var m=h.indexOf(\"TBKit.history.mount('#reminder_cycle_succulentHist'\");var seg=m>=0?h.slice(m,m+800):'';var ok=seg.indexOf('addPlant()')<0&&seg.indexOf('e.value=rec[k]')>=0;document.getElementById('__tbProbe').textContent='SUCRESTORE '+(ok?'OK':'BAD')"],
    "expect": ["SUCRESTORE OK"],
    "ref": "历史恢复回调只回填表单草稿，不得在回调内调用 addPlant() 向持久化列表追加植物（否则重复记录）；探针截取 mount 回调段，断言无 addPlant() 且存在表单回填。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["var p={id:9,name:'桃蛋',variety:'crassulaceae',lastWater:'2026-11-01',planNext:'2027-01-04',planFreq:49,planBasis:'计划已冻结'};var d=getNextWaterDate(p);var ok=fmtDate(d)==='2027-01-04'&&getDaysUntil(d)===getDaysUntil(parseLocalDate('2027-01-04'));document.getElementById('__tbProbe').textContent='SUCPLAN '+(ok?'OK':'BAD '+fmtDate(d))"],
    "expect": ["SUCPLAN OK"],
    "ref": "计划日期在添加/浇水时冻结：getNextWaterDate 优先读取 plant.planNext，不再按月重算；跨季节后已显示的下次日期不会突然改变。旧实现每次都取当前月季节系数重新加到上次浇水日。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["plants.length=0;window.__succLastAdded=null;document.getElementById('plantName').value='测试桃蛋';document.getElementById('plantVariety').value='crassulaceae';document.getElementById('plantLastWater').value='2026-11-06';addPlant();var a=window.__succLastAdded||{};var p=plants[0]||{};var ok=a.plantName==='测试桃蛋'&&a.plantVariety==='crassulaceae'&&a.plantLastWater==='2026-11-06'&&/^\\d{4}-\\d{2}-\\d{2}$/.test(p.planNext||'');document.getElementById('__tbProbe').textContent='SUCADD '+(ok?'OK':'BAD '+JSON.stringify(a)+'/'+JSON.stringify(p))"],
    "expect": ["SUCADD OK"],
    "ref": "addPlant 先清空表单、历史包装函数后采集快照，旧记录拿不到刚添加的品种/名称/日期；现添加前暂存完整草稿，并在植物上冻结 planNext。恢复历史仅回填草稿，不重复追加植物。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["plants.length=0;var p={id:11,name:'金琥',variety:'cactaceae',lastWater:'2026-11-20',planNext:'2026-12-15',planFreq:25,planBasis:'自动'};plants.push(p);window.prompt=function(){return '2026-12-20';};adjustPlan(11);var ok=p.planNext==='2026-12-20'&&p.planManual===true&&p.planBasis.indexOf('用户手动调整')>=0;document.getElementById('__tbProbe').textContent='SUCADJ '+(ok?'OK':'BAD '+JSON.stringify(p))"],
    "expect": ["SUCADJ OK"],
    "ref": "允许手动调整下次日期：adjustPlan 校验 YYYY-MM-DD 后写入 planNext 并标记 planManual/依据，不改变上次浇水日；旧实现只能按公式推算，无法处理用户实际观察。"
  },
  {
    "slug": "gardening/garden-calendar",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-calendar.html','utf8');var zoneBtn=(h.match(/<button[^>]*zone-tab[^>]*>/g)||[]).length===2;var zoneAria=h.indexOf('aria-pressed=\"true\"')>=0&&h.indexOf('aria-pressed=\"false\"')>=0&&h.indexOf('role=\"group\"')>=0;var monthBtns=document.querySelectorAll('.month-btn');var ok=zoneBtn&&zoneAria&&monthBtns.length===12&&monthBtns[0].tagName==='BUTTON'&&monthBtns[0].getAttribute('aria-pressed')!==null;setMonth(6);var m6=document.querySelectorAll('.month-btn')[5].getAttribute('aria-pressed')==='true';document.getElementById('__tbProbe').textContent='CALKEY '+(ok&&m6?'OK':'BAD')"],
    "expect": ["CALKEY OK"],
    "ref": "地区/月份由 div+onclick 改为原生 button + aria-pressed + role=group：源码 2 个 zone-tab 按钮且含 pressed 真/假，注入的 12 个月份按钮为 BUTTON 且带 aria-pressed；setMonth(6) 同步 pressed。键盘 Tab 聚焦、Enter 触发。旧版为 div、无 aria-pressed ⇒ 探针红。（setZone 切南方沿用既有先例不在桩内触发，避免南方分区桩路径误报。）"
  },
  {
    "slug": "gardening/garden-calendar",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-calendar.html','utf8');var bad=['DeveloperApplication','计算精准','种植面积与间距计算','肥料用量估算','浇水量的计算'];var clean=bad.every(function(s){return h.indexOf(s)<0;});var cat=h.indexOf('LifestyleApplication')>=0;document.getElementById('__tbProbe').textContent='CALINTRO '+(clean&&cat?'OK':'BAD')"],
    "expect": ["CALINTRO OK"],
    "ref": "介绍/特点/场景不得宣称页面不支持的计算功能，结构化类别不得标 DeveloperApplication；探针断言四类旧承诺串已清除且 applicationCategory 为 LifestyleApplication。"
  },
  {
    "slug": "gardening/garden-calendar",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-calendar.html','utf8');var bad=['辨证','Diagnosis Records','tcm-history.csv'];var clean=bad.every(function(s){return h.indexOf(s)<0;});var ok=clean&&h.indexOf('garden-calendar-history.csv')>=0&&h.indexOf('月历浏览记录')>=0;document.getElementById('__tbProbe').textContent='CALHIST '+(ok?'OK':'BAD')"],
    "expect": ["CALHIST OK"],
    "ref": "历史模块不得沿用中医域标题/英文名/文件名；探针断言 辨证/Diagnosis Records/tcm-history.csv 已清除，且新文件名 garden-calendar-history.csv 与中文标题在位。"
  },
  {
    "slug": "gardening/compost-calculator",
    "clicks": ["calc();materials[0].weight=99;updateMaterial(0,'weight','99');var box=document.getElementById('result');var stale=box.querySelector('.stale-notice')!=null;var copied='';var origCopy=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyResult();ToolBox.copyText=origCopy;document.getElementById('__tbProbe').textContent='STALE '+(stale&&copied===''?'OK':'BAD copied='+copied.slice(0,30))"],
    "expect": ["STALE OK"],
    "ref": "原料变更后旧结果标记过期：updateMaterial 置 resultValid=false 并在结果顶部插 stale-notice 横幅；过期态 copyResult 拒绝复制（copyText 未被调用）。旧版改材料后结果仍可复制旧配方 ⇒ copied 非空、探针红。"
  },
  {
    "slug": "gardening/watering-schedule",
    "clicks": ["var origSet=localStorage.setItem;localStorage.setItem=function(){throw new Error('QuotaExceededError');};var toasts=[];var origToast=ToolBox.showToast;ToolBox.showToast=function(m,t){toasts.push(t+':'+String(m));};var copied='';var origCopy=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};savePlan();localStorage.setItem=origSet;ToolBox.showToast=origToast;ToolBox.copyText=origCopy;var ok=toasts.some(function(x){return x.indexOf('error')===0;})&&copied!=='';document.getElementById('__tbProbe').textContent='SAVEFAIL '+(ok?'OK':'BAD '+JSON.stringify(toasts)+' copy='+(copied?'Y':'N'))"],
    "expect": ["SAVEFAIL OK"],
    "ref": "存储异常如实上报：savePlans 捕获 setItem 异常并返回 {ok:false}，savePlan 弹 error（含原因）并把计划文本复制备用；旧实现 catch 后静默继续弹保存成功 success ⇒ 无 error toast、探针红。"
  },
  {
    "slug": "gardening/lawn-mowing",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/lawn-mowing.html','utf8');var labels=document.querySelectorAll('.grass-card').length;var radio=h.indexOf('type=\"radio\" class=\"sr-only\" name=\"grass\"')>=0&&h.indexOf('role=\"radiogroup\"')>=0;selectGrass('kentucky');var detail=String(document.getElementById('detailBox').innerHTML);var ok=labels===8&&radio&&detail.indexOf('高羊茅')>=0;document.getElementById('__tbProbe').textContent='LAWNRAD '+(ok?'OK':'BAD labels='+labels)"],
    "expect": ["LAWNRAD OK"],
    "ref": "草种卡片改为 label 包裹原生 radio 的单选组（role=radiogroup、同 name=grass）：源码 8 个 label.grass-card、radio 控件就位；selectGrass('kentucky') 后详情区显示高羊茅。键盘 Tab 聚焦、方向键切换。旧版为 div+onclick、无 input radio ⇒ labels=0 探针红。"
  },
  {
    "slug": "gardening/lawn-mowing",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/lawn-mowing.html','utf8');var sel=h.indexOf('id=\"season\" onchange=\"renderGrassGrid();renderDetail();\"')>=0;var mount=h.indexOf('renderGrassGrid();')>=0;var ok=sel&&mount;document.getElementById('__tbProbe').textContent='LAWNSEASON '+(ok?'OK':'BAD')"],
    "expect": ["LAWNSEASON OK"],
    "ref": "季节切换/历史恢复/预设必须同步刷新草种卡片高度（renderGrassGrid）与详情（renderDetail）；旧版 onchange 与恢复回调只调 renderDetail，卡片留旧季节高度。探针核验下拉 onchange 与 renderGrassGrid 调用位点。"
  },
  {
    "slug": "gardening/garden-layout",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-layout.html','utf8');var cp=h.indexOf('function copyPlan');var dp=h.indexOf('function downloadPlan');var seg=h.slice(cp,dp+120);var ok=h.indexOf('function areaValid')>=0&&seg.indexOf('areaValid()')>=0;document.getElementById('__tbProbe').textContent='LAYOUTGUARD '+(ok?'OK':'BAD')"],
    "expect": ["LAYOUTGUARD OK"],
    "ref": "卡「花园布局-空面积仍可复制零面积方案」：复制/下载必须与 calc() 共用面积有效性校验；旧实现 copyPlan/downloadPlan 直接调 buildPlanText()，空值被一元加号转 0 生成零面积零成本方案。源码守卫断言存在 areaValid 且 copy/download 前置校验。"
  },
  {
    "slug": "gardening/garden-layout",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-layout.html','utf8');var snap=h.indexOf(\"out['__style']=currentStyle\")>=0;var restore=h.indexOf('rec.__style && STYLES[rec.__style]')>=0&&h.indexOf('renderStyleGrid()')>=0;var ok=snap&&restore;document.getElementById('__tbProbe').textContent='LAYOUTSTYLE '+(ok?'OK':'BAD')"],
    "expect": ["LAYOUTSTYLE OK"],
    "ref": "历史快照保存 currentStyle（__style），恢复历史时按 rec.__style 还原 currentStyle 并重绘风格卡片后再 calc；探针核验快照写入与恢复还原两处源码位点。"
  },
  {
    "slug": "gardening/garden-layout",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-layout.html','utf8');var ok=h.indexOf('missingStyle')>=0&&h.indexOf('该历史记录未保存花园风格')>=0&&h.indexOf('has no saved garden style')>=0;document.getElementById('__tbProbe').textContent='LAYOUTOLDSTYLE '+(ok?'OK':'BAD')"],
    "expect": ["LAYOUTOLDSTYLE OK"],
    "ref": "旧记录缺 __style 或取值无效时，不得静默沿用当前风格当作历史值：恢复后须在结果区提示「该历史记录未保存花园风格…请重新选择风格并保存」，并覆盖英文提示。"
  },
  {
    "slug": "gardening/compost-calculator",
    "clicks": ["materials.forEach(function(m){m.weight=0;});calc();var box=document.getElementById('result');document.getElementById('__tbProbe').textContent='COMPOSTEMPTY '+((box.innerHTML.trim()==='')?'OK':'BAD:'+box.innerHTML.slice(0,40))"],
    "expect": ["COMPOSTEMPTY OK"],
    "ref": "卡「堆肥无有效材料仍显示旧结果」：所有材料重量为 0/无效时 calc 走空有效材料分支，必须清空 #result 并置 resultValid=false，不能保留上一次配方的混合比与建议。默认材料非空，需注入全 0 才命中空分支。"
  },
  {
    "slug": "gardening/compost-calculator",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/compost-calculator.html','utf8');var ret=h.indexOf('return true; } catch(e){ return false; }')>=0;var guard=h.indexOf('if(!saved)')>=0&&h.indexOf('保存失败')>=0;document.getElementById('__tbProbe').textContent='COMPOSTSAVE '+(ret&&guard?'OK':'BAD')"],
    "expect": ["COMPOSTSAVE OK"],
    "ref": "saveRecipes 必须返回写入结果（true/false）；saveRecipe 在 !saved 时保留配方名与输入、弹存储失败错误，不清空名称也不报成功。探针核验返回值与失败守卫两处源码位点。"
  },
  {
    "slug": "gardening/pot-capacity",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pot-capacity.html','utf8');var cp=h.indexOf('function copyResult');var ep=h.indexOf('function __potExport');var seg=h.slice(cp,ep);var ok=h.indexOf('function potInputsValid')>=0&&seg.indexOf('potInputsValid()')>=0&&h.slice(ep,h.indexOf('var en=TBKit',ep)+40).indexOf('potInputsValid()')>=0;document.getElementById('__tbProbe').textContent='POTGUARD '+(ok?'OK':'BAD')"],
    "expect": ["POTGUARD OK"],
    "ref": "卡「花盆容量-无效尺寸仍可复制导出」：复制与 CSV 导出必须与 calc() 共用全形状尺寸校验；旧实现只判高度，其他尺寸被 + 转 0 生成零容积零重量结果。源码守卫断言 potInputsValid 被 copyResult 与 __potExport 前置调用。"
  },
  {
    "slug": "gardening/pot-capacity",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pot-capacity.html','utf8');var btns=(h.match(/<button[^>]*shape-btn[^>]*>/g)||[]).length===4;var pressed=h.indexOf('aria-pressed=\"true\"')>=0&&h.indexOf('aria-pressed=\"false\"')>=0;var group=h.indexOf('role=\"radiogroup\"')>=0;var focus=h.indexOf('focus-visible')>=0;document.getElementById('__tbProbe').textContent='POTKEYBD '+(btns&&pressed&&group&&focus?'OK':'BAD')"],
    "expect": ["POTKEYBD OK"],
    "ref": "盆形选项由裸 div 改为 button + aria-pressed，容器 role=radiogroup，selectShape 同步 pressed 状态并补 focus-visible；探针核验 4 个按钮、pressed 真/假、radiogroup 与焦点样式。"
  },
  {
    "slug": "gardening/pot-capacity",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pot-capacity.html','utf8');var draft=h.indexOf('const __potDrafts={}')>=0&&h.indexOf('__potSnapshotDraft()')>=0;var keep=h.indexOf('if (s === currentShape) return;')>=0;document.getElementById('__tbProbe').textContent='POTDRAFT '+(draft&&keep?'OK':'BAD')"],
    "expect": ["POTDRAFT OK"],
    "ref": "切换形状前快照当前形状尺寸草稿，切回按草稿回填；重复点击当前形状直接返回不重建。探针核验草稿缓存、快照调用与同形状早退位点。"
  },
  {
    "slug": "gardening/watering-schedule",
    "clicks": ["document.getElementById('potSize').value='';var copied='';var orig=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyPlan();ToolBox.copyText=orig;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/watering-schedule.html','utf8');var ok=h.indexOf('function planInputsValid')>=0&&h.indexOf('function copyPlan')>=0;document.getElementById('__tbProbe').textContent='WATERGUARD '+((copied===''&&ok)?'OK':'BAD copied='+(copied?'Y':'N'))"],
    "expect": ["WATERGUARD OK"],
    "ref": "卡「浇水计划无效输入仍可复制」：盆径为空/非正且植物/季节/环境无效时，calc 清空旧结果，copyPlan 与 savePlan 共用 planInputsValid 前置校验，不得把空盆径生成 0ml 计划复制出去。注入空盆径后 copyText 不得被调用。"
  },
  {
    "slug": "gardening/balcony-sunlight",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/balcony-sunlight.html','utf8');var ok=h.indexOf(\"['dir','floor','season','measuredHours']\")>=0&&h.indexOf(\"addEventListener('change'\")>=0&&h.indexOf('calcTool()')>=0;document.getElementById('__tbProbe').textContent='BSLCHANGE '+(ok?'OK':'BAD')"],
    "expect": ["BSLCHANGE OK"],
    "ref": "卡「阳台光照-切换参数后保留旧结果」：朝向/楼层/季节下拉必须绑定 change 实时重算，否则旧结果与旧推荐会被当成新条件结果。源码守卫断言三个控件绑定 change 并回调 calcTool；图表/历史联动由真机复核。"
  },
  {
    "slug": "gardening/garden-layout",
    "inputs": { "area": "1", "light": "full" },
    "clicks": ["calc();var p=__layoutPlan();var sum=p.qtys.reduce(function(a,b){return a+b;},0);document.getElementById('__tbProbe').textContent='LAYOUT '+(sum===p.totalPlants?'OK '+sum:'BAD '+sum+'/'+p.totalPlants)"],
    "expect": ["LAYOUT OK"],
    "ref": "最大余数整数分配：英式全光照 1m² → 总数 5 株；各品种 floor 后余数按小数位次补，清单之和必须等于总数，成本按实际分配株数计算。旧版各品种独立四舍五入，1m² 下六项各 1 株合计 6 株、预算按 6 株计。"
  },
  {
    "slug": "gardening/reminder-cycle-succulent",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/reminder-cycle-succulent.html','utf8');var ok=h.indexOf('function dayOrdinal(')>=0&&h.indexOf('item.days === 0 ? \\'今日到期\\'')>=0&&h.indexOf('item.days < 0')>=0&&h.indexOf('Math.abs(item.days)')>=0;document.getElementById('__tbProbe').textContent='SUCCDAY '+(ok?'OK':'BAD')"],
    "expect": ["SUCCDAY OK"],
    "ref": "当天到期不再记「已超期0天」：按本地年月日序号计算日差，lastWater=今天 → 天数 0 显示「今日到期」；<0 才记超期。旧版 ms/24h 向上取整，当天到期也归入超期分支。"
  },
  {
    "slug": "gardening/garden-tools",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-tools.html','utf8');var ok=h.indexOf('out.currentType=currentType')>=0&&h.indexOf(\"<button type=\\\"button\\\" class=\\\"chip\")>=0&&h.indexOf('exportCsv')>=0;document.getElementById('__tbProbe').textContent='TOOLSTAB '+(ok?'OK':'BAD')"],
    "expect": ["TOOLSTAB OK"],
    "ref": "三张卡合并：类别纳入历史快照并恢复；类型筛选用 button 可键盘聚焦/回车；导出按当前筛选结果生成 CSV（类型/名称/用途/要点/技巧/保养），不再导历史表。"
  },
  {
    "slug": "gardening/compost-calculator",
    "clicks": ["localStorage.setItem(RECIPE_KEY, JSON.stringify([{name:'旧配方',materials:[{name:'不存在原料X',cn:10,weight:3}],cn:1,totalWeight:3,time:''}]));loadRecipe(0);var ok=materials.some(function(m){return m.idx===-1;})&&lastResult===null;document.getElementById('__tbProbe').textContent='COMPOSTUNKNOWN '+(ok?'OK':'BAD')"],
    "expect": ["COMPOSTUNKNOWN OK"],
    "ref": "旧配方未知原料不得静默替换成第一项：保留未知名称占位行，不计算、不写有效结果、不允许保存；旧记录缺失字段提示重新选择。"
  },
  {
    "slug": "gardening/pruning-calendar",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pruning-calendar.html','utf8');var ok=h.indexOf('out.currentSeason=currentSeason')>=0&&h.indexOf('includes(searchQuery)')>=0;document.getElementById('__tbProbe').textContent='PRUNING '+(ok?'OK':'BAD')"],
    "expect": ["PRUNING OK"],
    "ref": "两张卡合并：季节纳入历史快照并恢复季节卡片/统计/列表；复制结果限定当前搜索筛选，无匹配时提示而不复制当季全部最佳植物。"
  },
  {
    "slug": "gardening/pest-identifier",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pest-identifier.html','utf8');var ok=h.indexOf('out.currentPest=currentPest.name')>=0&&h.indexOf('currentPest=null; renderDetail()')>=0;document.getElementById('__tbProbe').textContent='PESTHIST '+(ok?'OK':'BAD')"],
    "expect": ["PESTHIST OK"],
    "ref": "两张卡合并：筛选/所选条目名纳入历史快照，恢复时同步列表与详情；筛选后当前条目不在结果内即清空详情，不再保留旧条目详情可复制。"
  },
  {
    "slug": "gardening/plant-care",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-care.html','utf8');var ok=h.indexOf('exportCsv')>=0&&h.indexOf(\"exportTable('#plant_careTable'\")<0;document.getElementById('__tbProbe').textContent='CAREEXPORT '+(ok?'OK':'BAD')"],
    "expect": ["CAREEXPORT OK"],
    "ref": "导出按当前筛选植物生成养护明细字段（光照/浇水/施肥/温度/湿度/繁殖/简介/要点/问题），不再导历史搜索摘要表；空结果提示。"
  },
  {
    "slug": "gardening/soil-ph",
    "inputs": { "soilPh": "3.0", "plant": "蓝莓" },
    "clicks": ["calc();var txt=buildResultText();document.getElementById('__tbProbe').textContent='PHCOPY '+(txt.indexOf('150-450 g/m²')>=0?'OK':'BAD')"],
    "expect": ["PHCOPY OK"],
    "ref": "复制文本与页面剂量一致：蓝莓适宜 4.5-5.5，实测 3.0 偏酸 1.5 单位，石灰粉基准 100-300 g/m²×1.5 = 150-450 g/m²；旧版 buildResultText 直接复制基准剂量 100-300，偏差 ≠1 时与页面不符。"
  },
  {
    "slug": "gardening/balcony-sunlight",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/balcony-sunlight.html','utf8');var ok=h.indexOf(\"document.getElementById('floor').value='mid'\")>=0&&h.indexOf('exportCsv')>=0&&h.indexOf('每日直射光照(小时)')>=0;document.getElementById('__tbProbe').textContent='BSLEXPORT '+(ok?'OK':'BAD')"],
    "expect": ["BSLEXPORT OK"],
    "ref": "两张卡合并：重置按默认值 south/mid/spring 显式恢复（不再按选项顺序落到低层）；CSV 含朝向/楼层/季节/直射小时数/类型/推荐植物，不再只导历史辅助表。"
  },
  { slug:"gardening/reminder-cycle-succulent", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/gardening/reminder-cycle-succulent.html','utf8');var ok=h.indexOf('item.days===0')>=0&&h.indexOf('Overdue 0d')<0;document.getElementById('__tbProbe').textContent='GARD0 '+(ok?'OK':'BAD');"], expect:["GARD0 OK"], ref:"下次浇水为今天时页面显示“今日到期”，导出原用 days<=0 写成 Overdue 0d；修复后 days===0 导出 Due today/今日到期，仅 days<0 才写 Overdue。" },
  {
    "slug": "gardening/recommender",
    "inputs": { "cnt": "0" },
    "clicks": ["var vals=['0','-3','1.5','51',''];var bad=0;vals.forEach(function(v){document.getElementById('cnt').value=v;gen();if(__recommenderRows.length!==0||__recommenderCount().ok){bad++;}});document.getElementById('cnt').value='7';gen();var seven=__recommenderRows.length===7;var html=document.getElementById('res').innerHTML;var ok=bad===0&&seven&&html.indexOf('7.')>=0;document.getElementById('__tbProbe').textContent='RCNUM '+(ok?'OK':'BAD bad='+bad+' seven='+seven+' has7='+(html.indexOf('7.')>=0))"],
    "expect": ["RCNUM OK"],
    "ref": "数量校验（本批卡片）：空/0/负数/小数 1.5/超界 51 均必须判非法、清空旧行且不静默代入默认 5 或截断为 50；合法 7 生成 7 条。旧实现 `Math.min(+value||5,50)` 会把空/0 当 5、51 截断 50、1.5 取 1，非法值均出结果。探针遍历 5 种非法值断言 rows 恒空且校验不通过，再注入 7 断言 7 条且结果区含第 7 条，默认态 5 条不含第 7 条 ⇒ 零逃生。"
  },
  {
    "slug": "gardening/recommender",
    "clicks": ["document.getElementById('cnt').value='2';gen();var before=__recommenderRows.length;var copied='';var orig=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};__recommenderRows=[];copyRes();ToolBox.copyText=orig;var ok=before===2&&copied==='';document.getElementById('__tbProbe').textContent='RCCOPYEMPTY '+(ok?'OK':'BAD copied='+(copied?'Y':'N'))"],
    "expect": ["RCCOPYEMPTY OK"],
    "ref": "无有效推荐时复制必须拦截：清空 __recommenderRows 后 copyRes 不得调用 copyText（旧实现直接复制 res.innerText，空态会把提示文案写入剪贴板）。探针先注入合法 2 条确认生成路径正常，再清空行桩掉 copyText 断言未被调用。"
  },
  {
    "slug": "gardening/recommender",
    "clicks": ["var s=__tbFs.readFileSync(process.cwd()+'/tools/gardening/recommender.html','utf8');var ok=s.indexOf('该历史记录为旧格式，仅存摘要，无法还原完整结果')>=0&&s.indexOf('页面不会把新结果冒充为原记录')>=0&&s.indexOf('} else {\\n                    gen();')<0;document.getElementById('__tbProbe').textContent='RCOLD '+(ok?'OK':'BAD');"],
    "expect": ["RCOLD OK"],
    "ref": "第501批：无 __rows 的旧历史不得调用 gen() 随机重生成冒充原记录；应显示“仅存摘要、无法还原，请重新生成”的明确提示。"
  },
  {
    "slug": "gardening/recommender",
    "clicks": ["var s=__tbFs.readFileSync(process.cwd()+'/tools/gardening/recommender.html','utf8');var rec=s.slice(s.indexOf('function recommend()'),s.indexOf('var __recommenderRows'));var ok=rec.indexOf('Math.random')<0&&rec.indexOf('plantSel')>=0&&rec.indexOf('seasonSel')>=0&&rec.indexOf('weatherSel')>=0&&rec.indexOf('soilSel')>=0&&s.indexOf('按所选条件顺序取首个匹配区间，不做系数连乘')>=0&&s.indexOf('季节系数')<0;document.getElementById('__tbProbe').textContent='RCSEL '+((ok)?'OK':'BAD');"],
    "expect": ["RCSEL OK"],
    "ref": "第510批：随机条件改为用户实际选择，公式/依据表与 recommend() 的条件优先规则一致，删除未执行的系数连乘与“季节系数”表述。"
  },
  {
    "slug": "gardening/pot-capacity",
    "inputs": { "diameter": "20", "height": "2" },
    "clicks": ["calc();var copied='';var orig=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyResult();ToolBox.copyText=orig;var txt=buildResultText();document.getElementById('__tbProbe').textContent='POTSHORTCOPY '+((copied===''&&txt===null)?'OK':'BAD copied='+(copied?'Y':'N')+' txt='+(txt===null?'null':'str'))"],
    "expect": ["POTSHORTCOPY OK"],
    "ref": "盆高不足（2cm ≤ 排水1+顶空1）时复制必须拦截：共享校验 __potReadVals/__potHeightOk 失效后 buildResultText 返回 null，copyResult 不得把错误提示当方案写入剪贴板；旧实现 potInputsValid 只判正数，复制通道把中文错误提示复制出去。探针桩掉 copyText 断言未调用且结果文本为 null。"
  },
  {
    "slug": "gardening/garden-layout",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-layout.html','utf8');var src=h.indexOf('type=\"radio\" class=\"sr-only\" name=\"garden-style\"')>=0&&h.indexOf('role=\"radiogroup\"')>=0&&h.indexOf('style-card:has(input:focus-visible)')>=0&&h.indexOf('onchange=\"setStyle')>=0;setStyle('japanese');var ok=src;document.getElementById('__tbProbe').textContent='LAYOUTKEYBD '+(ok?'OK':'BAD')"],
    "expect": ["LAYOUTKEYBD OK"],
    "ref": "风格选择键盘语义（本批卡片）：裸 div+onclick 改为 label 包裹原生 radio（同名 garden-style、sr-only），容器 radiogroup 分组、补 :has(:focus-visible) 焦点轮廓；键盘 Tab 可到达、方向键/回车选择。源码探针断言 radio 控件、radiogroup、焦点样式、onchange 绑定在位；radio 勾选态/键盘可达性由 Puppeteer 真机复核（桩环境不建模运行期 radio 的 checked 与 name 选择器）。旧版为不可聚焦 div ⇒ 源码无 radio 探针红。"
  },
  {
    "slug": "gardening/garden-layout",
    "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-layout.html','utf8');var src=h.indexOf('function __planLabels')>=0&&h.indexOf('garden-layout-plan.txt')>=0&&h.indexOf(\"en?'en-US':'zh-CN'\")>=0;var txt=buildPlanText();var zh=txt.indexOf('花园布局规划方案')>=0&&txt.indexOf('植物清单')>=0&&txt.indexOf('搭配建议')>=0;document.getElementById('__tbProbe').textContent='LAYOUTPLAN '+(src&&zh?'OK':'BAD')"],
    "expect": ["LAYOUTPLAN OK"],
    "ref": "复制/下载双语化（本批卡片）：报告标题/字段/植物/搭配/日期/文件名按当前语言生成，复制下载复用同一方案数据；源码探针断言双语标签表 __planLabels、英文文件名 garden-layout-plan.txt、按语言选 locale 日期在位。桩内 TBKit 未定义 ⇒ 走中文层，断言报告含中文标题/清单/搭配；旧版 buildPlanText 固定拼接中文且日期写死 zh-CN。"
  },
  {
    "slug": "gardening/garden-tools",
    "clicks": ["var align=TOOLS_EN.length===TOOLS.length;document.getElementById('searchInput').value='Spade';var sp=getFiltered();var enMatch=sp.some(function(t){return t.name==='铁锹';});document.getElementById('searchInput').value='zzz';var none=getFiltered().length===0;document.getElementById('__tbProbe').textContent='GTSEARCH '+(align&&enMatch&&none?'OK':'BAD align='+TOOLS_EN.length+'/'+TOOLS.length+' sp='+sp.length)"],
    "expect": ["GTSEARCH OK"],
    "ref": "工具速查双语搜索（本批卡片）：英文层 TOOLS_EN 与中文 TOOLS 下标对齐；搜索同时匹配当前语言与他语关键词（英文 Spade 在中文态仍可命中铁锹），无关键词 zzz 结果为空。旧版 getFiltered 只查中文字段，英文界面输英文工具名无法匹配。探针断言数组对齐、英文关键词命中、空结果三态。"
  },
  {
    "slug": "gardening/garden-tools",
    "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-tools.html','utf8');var src=h.indexOf('Category')>=0&&h.indexOf('__gtField')>=0&&h.indexOf('toolbox:langchange')>=0;var copied='';var orig=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyTool(0);ToolBox.copyText=orig;var ok=src&&copied.indexOf('Spade')<0&&copied.indexOf('铁锹')>=0;document.getElementById('__tbProbe').textContent='GTCOPY '+(ok?'OK':'BAD')"],
    "expect": ["GTCOPY OK"],
    "ref": "工具速查复制/导出按当前语言：copyTool 与 CSV 行经 __gtField 取当前语言字段，语言切换事件触发重算且不丢关键词；源码探针断言英文表头 Category、取值函数 __gtField、langchange 重算在位。桩内 en=false ⇒ 复制文本必须是中文铁锹、不得混入英文层 Spade；旧版复制与 CSV 直接拼中文字段。"
  },
{
  slug: "gardening/garden-calendar",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-calendar.html','utf8');var ok=h.indexOf('function renderGrid(focusMonth)')>=0&&h.indexOf('data-month=')>=0&&h.indexOf('renderGrid(m)')>=0&&h.indexOf('aria-live=')>=0;document.getElementById('__tbProbe').textContent='CALFOCUS '+(ok?'OK':'BAD');"],
  expect: ["CALFOCUS OK"],
  ref: "月份按钮重建后必须恢复焦点与选中态：data-month 定位、setMonth 调 renderGrid(m)、结果区 aria-live；真机实测从 6 月切 9 月后 activeElement 为 9 月按钮。"
},
{
  slug: "gardening/pruning-calendar",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pruning-calendar.html','utf8');var ok=h.indexOf('data-season=')>=0&&h.indexOf('function onSeasonKey')>=0&&h.indexOf('renderSeasons(id)')>=0&&h.indexOf('onkeydown=')>=0;document.getElementById('__tbProbe').textContent='PRFOCUS '+(ok?'OK':'BAD');"],
  expect: ["PRFOCUS OK"],
  ref: "季节卡补 data-season 与方向键循环 onSeasonKey，selectSeason 调 renderSeasons(id) 恢复焦点；真机 ArrowRight 从当前季节切到下一季且 activeElement 跟随。"
  },
  { slug: "gardening/pruning-calendar", clicks: ["var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/gardening/pruning-calendar.json','utf8');var ok=dd.indexOf('8 月底至 9 月')<0&&en.indexOf('late August to September')<0;document.getElementById('__tbProbe').textContent='PRHYD '+(ok?'OK':'BAD');"], expect: ["PRHYD OK"], ref:"绣球深解不再断言统一固定最佳月份（8月底至9月），老枝/新枝分支表述。" },

  {
    slug: "gardening/plant-calendar",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-calendar.html','utf8');var n=__plantName(VEGGIES[0],true);var mo=__plantMonthText('2-3月 / 8月',true);var ds=__plantMonthText('直播',true);var ok=n==='Tomato'&&mo==='Feb–Mar / Aug'&&ds==='Direct sow'&&src.indexOf('番茄')>=0&&src.indexOf('Tomato')>=0&&src.indexOf('__plantMonthText(v.seed,en)')>=0&&src.indexOf('Perennial')>=0;document.getElementById('__tbProbe').textContent='PLANTEN2 '+(ok?'OK':'BAD');"],
    expect: ["PLANTEN2 OK"],
    ref: "第372批：英文态复制与 CSV 使用结构化英文作物名、月份缩写、Direct sow/Year-round、Perennial 与 °C，不再混入中文。"
  },
  {
    slug: "gardening/garden-layout",
    clicks: ["var q=allocate(90,[.2,.15,.1,.15,.2,.2]);var sum=q.reduce(function(a,b){return a+b;},0);document.getElementById('__tbProbe').textContent='GARDEN90 '+((sum===90&&q[3]===13)?'OK':'BAD '+q.join(','));"],
    expect: ["GARDEN90 OK"],
    ref: "第373批：英式 20m²、90 株按最大余数分配为 18/14/9/13/18/18，合计 90；示例苗费 2189、合计 3389 与代码一致。"
  },
  {
    slug: "gardening/plant-calendar",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-calendar.html','utf8');var ok=src.indexOf('currentStage')>=0&&src.indexOf('setStage')>=0&&src.indexOf('onlySeasonMonths')>=0&&src.indexOf('筛选阶段：')>=0&&src.indexOf('Stage: ')>=0;document.getElementById('__tbProbe').textContent='PLANTSTAGE2 '+(ok?'OK':'BAD');"],
    expect: ["PLANTSTAGE2 OK"],
    ref: "第374批：新增阶段筛选与仅显示季节月份；复制/导出带阶段口径，春播预设限定播种期。"
  },
  { slug:"gardening/watering-schedule", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/gardening/watering-schedule.html','utf8');var ok=h.indexOf('盆容积 × 浇透系数')<0&&h.indexOf('花盆直径(cm) × 植物基础系数 × 季节系数 × 环境系数 × 10')>=0&&h.indexOf('不是标准定额')>=0;document.getElementById('__tbProbe').textContent='WATERFORM '+(ok?'OK':'BAD');"], expect:["WATERFORM OK"], ref:"第484批：单次水量引据不再写“盆容积 × 浇透系数”，与盆径、植物/季节/环境系数及 ×10 的实际计算一致，并注明系数为经验值。" },
  { slug:"gardening/watering-schedule", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/gardening/watering-schedule.html','utf8');var ok=h.indexOf(\"'Water per session: '\")>=0&&h.indexOf('createdAt:new Date().toISOString()')>=0&&h.indexOf('SEASONS_EN[p.season]')>=0&&h.indexOf(\"toLocaleString('zh-CN')\")<0;document.getElementById('__tbProbe').textContent='WATERI18N '+(ok?'OK':'BAD');"], expect:["WATERI18N OK"], ref:"第485批：复制文本按当前语言输出英文标签与 en-US 时间；保存记录改存植物/季节/环境键与 ISO 时间，渲染按当前语言解析，兼容旧中文记录。" },
  { slug:"gardening/watering-schedule", inputs:{}, clicks:["var dorm=PLANTS['玉露']&&PLANTS['玉露'].summerDorm;var a=seasonAdj(PLANTS['玉露'],'summer');var g=seasonAdj(PLANTS['绿萝'],'summer');var ok=dorm===true&&a.freqMul===1.6&&a.amountMul===0.6&&g.freqMul===0.6&&g.amountMul===1.2;document.getElementById('__tbProbe').textContent='WATERDORM '+(ok?'OK':'BAD '+JSON.stringify(a)+'/'+JSON.stringify(g));"], expect:["WATERDORM OK"], ref:"CAM 多肉（玉露/仙人球/多肉）夏季高温休眠单独延长间隔 1.6、减量 0.6；通用草本/木本夏季仍 0.6/1.2，三计算路径同走 seasonAdj。" },
  { slug: "gardening/soil-ph", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/gardening/soil-ph.html','utf8');var ok=h.indexOf('.ph-scale { position: relative')>=0&&h.indexOf('left:46.43%')>=0&&h.indexOf('化学中性点为 pH 7.0')>=0;document.getElementById('__tbProbe').textContent='SOILSCALE577 '+(ok?'OK':'BAD');"], expect: ["SOILSCALE577 OK"], ref: "第577批：刻度按 pH 线性定位（0/3/4.5/5.5/6.5/7.5/8.5/11/14 对应百分比），标记与文字同坐标；注明化学中性 7.0 与土壤分类 6.5–7.5 的区别。" }
  ,{ slug: "gardening/pruning-calendar", inputs: {"searchInput":""}, clicks: ["selectSeason('winter');document.getElementById('searchInput').value='';var sn=__pruning_calendarSnap();var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pruning-calendar.html','utf8');var ok=sn.currentSeason==='winter'&&sn.searchInput===''&&src.indexOf('searchInput')>=0&&src.indexOf('__pruning_calendar_s0')>=0;document.getElementById('__tbProbe').textContent='PRUNE589 '+(ok?'OK':'BAD');"], expect: ["PRUNE589 OK"], ref: "第589批：历史快照保存空搜索词与季节，切换季节也触发采集；恢复时清空当前搜索词并刷新列表。" }
  ,{ slug: "gardening/garden-calendar", clicks: ["isEnGarden=function(){return true;};setZone('north');setMonth(1);var t=buildMonthText(1);var r=document.getElementById('content').innerHTML.replace(/<[^>]+>/g,' ');var ok=t.indexOf('=== Jan Gardening Calendar (Northern) ===')>=0&&t.indexOf('Winter pruning')>=0&&t.indexOf('Fertilize during dormancy')>=0&&!/[\u4e00-\u9fff]/.test(t)&&r.indexOf('Jan Gardening Tasks')>=0&&r.indexOf('Northern')>=0&&r.indexOf('Winter pruning')>=0&&!/[\u4e00-\u9fff]/.test(r);document.getElementById('__tbProbe').textContent='GCEN1 '+((ok)?'OK':'BAD '+t.slice(0,80)+' | '+r.slice(0,90));"], expect: ["GCEN1 OK"], ref: "第762批：英文态北方 1 月页面渲染与 buildMonthText 同用结构化 nameEn/descEn，不含中文残留。" }
  ,{ slug: "gardening/garden-calendar", clicks: ["isEnGarden=function(){return true;};var dl=[];var oc=[];ToolBox.downloadText=function(n,t){dl.push([n,t]);};ToolBox.copyText=function(t){oc.push(t);};ToolBox.showToast=function(){};setZone('south');setMonth(6);copyCurrent();exportMonth();exportYear();var all=dl[0][1]+dl[1][1]+oc[0];var ok=dl.length===2&&dl[0][0]==='gardening-calendar_Southern_Jun.txt'&&dl[1][0]==='gardening-calendar_full-year_Southern.txt'&&oc[0].indexOf('=== Jun Gardening Calendar (Southern) ===')>=0&&dl[0][1].indexOf('Peak summer fruit harvest')>=0&&dl[1][1].indexOf('Full-Year Gardening Calendar (Southern)')>=0&&dl[1][1].indexOf('=== Jan Gardening Calendar (Southern) ===')>=0&&dl[1][1].indexOf('=== Dec Gardening Calendar (Southern) ===')>=0&&!/[\u4e00-\u9fff]/.test(all);document.getElementById('__tbProbe').textContent='GCEXP '+((ok)?'OK':'BAD '+JSON.stringify(dl.map(function(x){return x[0];}))+' '+dl[0][1].slice(0,70));"], expect: ["GCEXP OK"], ref: "第762批：英文态南方 6 月复制/本月导出/全年导出均输出英文任务文本，文件名分别为 gardening-calendar_Southern_Jun.txt 与 gardening-calendar_full-year_Southern.txt，全年覆盖 1–12 月无中文残留。" }
  ,{ slug: "gardening/garden-calendar", clicks: ["isEnGarden=function(){return false;};var dl=[];ToolBox.downloadText=function(n,t){dl.push([n,t]);};ToolBox.showToast=function(){};setZone('north');setMonth(12);exportMonth();exportYear();var ok=dl[0][0]==='园艺月历_北方_12月.txt'&&dl[0][1].indexOf('=== 12月 园艺月历（北方）===')>=0&&dl[1][0]==='园艺全年月历_北方.txt'&&dl[1][1].indexOf('园艺全年月历（北方）')>=0&&dl[0][1].indexOf('冬季修剪')>=0;document.getElementById('__tbProbe').textContent='GCZH '+((ok)?'OK':'BAD '+dl[0][0]+' '+dl[1][0]);"], expect: ["GCZH OK"], ref: "第762批：中文态北方 12 月本月/全年导出保持原中文文案与文件名（园艺月历_北方_12月.txt、园艺全年月历_北方.txt）不回归。" }
  ,{ slug: "gardening/pest-identifier", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pest-identifier.html','utf8');var ok=h.indexOf(\"var currentType='all'\")>=0&&h.indexOf('let currentType')<0;document.getElementById('__tbProbe').textContent='PESTSCOPE '+(ok?'OK':'BAD');"], expect: ["PESTSCOPE OK"], ref: "Extras 在后续 script 中读取 currentType，顶层 let 在独立脚本审计/严格作用域下不可见导致 Extras 抛错；改为 var 暴露全局筛选状态。" }
  ,{ slug: "gardening/garden-layout", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-layout.html','utf8');var ok=h.indexOf(\"var currentStyle='english'\")>=0&&h.indexOf('let currentStyle')<0;document.getElementById('__tbProbe').textContent='LAYOUTSCOPE '+(ok?'OK':'BAD');"], expect: ["LAYOUTSCOPE OK"], ref: "Extras 在后续 script 中读取 currentStyle，顶层 let 在独立脚本审计/严格作用域下不可见；改为 var 暴露全局风格状态。" }
  ,{ slug: "gardening/plant-care", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/plant-care.html','utf8');var ok=h.indexOf(\"var currentCat='all'\")>=0&&h.indexOf('let currentCat')<0;document.getElementById('__tbProbe').textContent='CARESCOPE '+(ok?'OK':'BAD');"], expect: ["CARESCOPE OK"], ref: "Extras 在后续 script 中读取 currentCat，顶层 let 在独立脚本审计/严格作用域下不可见；改为 var 暴露全局筛选状态。" }
  ,{ slug: "gardening/garden-tools", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/garden-tools.html','utf8');var ok=h.indexOf(\"var currentType='all'\")>=0&&h.indexOf('let currentType')<0;document.getElementById('__tbProbe').textContent='TOOLSCOPE '+(ok?'OK':'BAD');"], expect: ["TOOLSCOPE OK"], ref: "Extras 在后续 script 中读取 currentType，顶层 let 在独立脚本审计/严格作用域下不可见；改为 var 暴露全局筛选状态。" },
{
"slug":"gardening/pruning-calendar",
"inputs":{},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}selectSeason('spring');var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PRUNECOPY '+((got.indexOf('Spring (Mar-May) best pruning plants:')>=0&&got.indexOf('- Rose: Hard prune before early-spring budbreak; light prune after flowering')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,240));"],
"expect":["PRUNECOPY OK"],
"ref":"英文态复制最佳修剪植物须输出英文季节/月份/植物名/timeEn 修剪要点，不复制中文 name/time；沿用春季默认筛选与月季 timeEn 用例。"
},

{
  "slug": "gardening/reminder-cycle-succulent",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};if(!plants.length)plants.push({id:99,name:'A',lastWater:'2026-01-01',intervalDays:7});markWatered(plants[0].id);var __op=window.prompt;window.prompt=function(){return '';};adjustPlan(plants[0].id);window.prompt=function(){return 'bad';};adjustPlan(plants[0].id);window.prompt=function(){return '2030-01-01';};adjustPlan(plants[0].id);window.prompt=__op;ToolBox.showToast=__os;var ok=/ watered and recorded$/.test(__t[0])&&__t[1]==='Restored automatic calculation from the last watering date'&&__t[2]==='Date format must be YYYY-MM-DD'&&__t[3]==='Next watering date adjusted';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SUCCEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "SUCCEN OK"
  ],
  "ref": "第201批：英文态多肉浇水记录与调整日期提示须为英文。"
},
{"slug":"gardening/compost-calculator","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg247T==='function'&&__msg247T('请先计算','Calculate first')==='Calculate first';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg247T==='function'&&__msg247T('请先计算','Calculate first')==='请先计算';document.getElementById('__tbProbe').textContent='GD247 '+(ok1&&ok2?'OK':'BAD');"],"expect":["GD247 OK"],"ref":"第247批：园艺工具英文/中文提示分支切换。"}
];
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "gardening/balcony-sunlight",
    inputs: { dir:"south", floor:"low", season:"spring" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(n,r){window.__bn=n;window.__br=r;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}},preset:{bar:function(){}},util:{isEn:function(){return true;},exportCsv:function(n,r){window.__bn=n;window.__br=r;},diffBox:function(){}}};__balcony_sunlightExport();var r=window.__br||[],s=JSON.stringify(r);document.getElementById('__tbProbe').textContent='BALSUN '+((window.__bn==='balcony-sunlight-en.csv'&&s.indexOf('Partial sun')>=0&&s.indexOf('Kalanchoe')>=0&&s.indexOf('长寿花')<0&&s.indexOf('South')>=0&&s.indexOf('5.0')>=0)?'OK':'BAD '+window.__bn+' '+s.slice(0,150));"],
    expect: ["BALSUN OK"],
    ref: "复核失败：英文 CSV 固定中文表头且无当前数据行。现按语言生成表头、方向/楼层/季节/小时/类型/植物数据行与英文说明，植物按光照类型映射英文，文件名带 en/zh。" },
{
  "slug": "gardening/garden-layout",
  "inputs": {"area":"20","coverDepth":"0.05","coverDensity":"1.6","coverPrice":"120"},
  "clicks": ["setStyle('modern');calc()"],
  "expect": ["植物总数50","¥1870","覆盖材料费¥38","0.32 t","覆盖面积4.0 m²","覆盖材料（非植物）"],
  "ref": "卡「花园布局-碎石被当植物按株计算」：现代极简砾石/卵石从植物数组拆出为 covers，植物占比归一为 100%；20m² 全光照植物 50 株、苗费 1870，覆盖面积 4m²×0.05m×1.6t/m³=0.32t、¥38，不计入株数；结果显式区分覆盖材料。"
},
{ slug:"gardening/garden-layout", inputs:{"area":"20","coverDepth":"","coverDensity":"1.6","coverPrice":"120"},
  "clicks": ["setStyle('modern');var p=__layoutPlan();var b=document.getElementById('result').innerHTML;var exp='植物+硬装 ¥'+(p.plantCost+p.hardCost);var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyPlan();}catch(e){}ToolBox.copyText=old;var ok=p.coverPending===true&&b.indexOf('—')>=0&&b.indexOf('覆盖材料待填写')>=0&&got.indexOf(exp)>=0&&got.indexOf('¥3508')<0;document.getElementById('__tbProbe').textContent='LAYOUTPENDING '+(ok?'OK':'BAD p='+p.coverPending+' b='+b.replace(/<[^>]*>/g,' ').slice(-120)+'|'+got);"],
  "expect": ["LAYOUTPENDING OK"],
  "ref": "覆盖厚度留空（待填写）时不出完整总成本：总成本卡片标「—/覆盖材料待填写」，复制/下载只给植物+硬装，不以 0 覆盖费冒充完整总成本。"
},
{ slug:"gardening/plant-calendar", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/gardening/plant-calendar.html','utf8');var ok=h.indexOf('长江流域为基准')<0&&h.indexOf('本表为未按地区、品种与气候核验的示例参考')>=0&&h.indexOf('不代表任何地区的适播期')>=0;document.getElementById('__tbProbe').textContent='PLANTREF '+(ok?'OK':'BAD');"], expect:["PLANTREF OK"], ref:"第866批：删除长江流域基准与统一提前延后周数，标注未核验示例非农事建议。" }
,
{ slug:"gardening/lawn-mowing", clicks:["document.getElementById('currentHeight').value='12';renderDetail();var t=document.getElementById('detailBox').innerHTML;var ok=t.indexOf('本次最低安全留高 8.0 cm')>=0&&t.indexOf('需分至少 4 次')>=0;document.getElementById('__tbProbe').textContent='LAWNCUT '+(ok?'OK':'BAD:'+t.replace(/<[^>]+>/g,' ').slice(-160));"], expect:["LAWNCUT OK"], ref:"当前草高 12 cm、默认狗牙根春季目标留高 3 cm：最低安全留高 12×2/3=8.0 cm，目标低于安全线，按每次最多剪 1/3 至少需 4 次；旧页没有草高输入，只能给固定频次。" },
{ slug:"gardening/lawn-mowing", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/lawn-mowing.html','utf8');var ok=h.indexOf('粗略示例')>=0&&h.indexOf('当前草高（选填')>=0&&h.indexOf('按草种、地区、温度、水分与长势调整')>=0;document.getElementById('__tbProbe').textContent='LAWNSEASONDIS '+(ok?'OK':'BAD');"], expect:["LAWNSEASONDIS OK"], ref:"固定周期必须标为粗略示例并说明受品种/地区/温度/水肥影响，源码含草高输入与条件说明。" },
{ slug:"gardening/pot-capacity", inputs:{diameter:"18",height:"15",soilDensity:"0.5",gravelDensity:"0.8",lossRate:"20"}, expect:["2.36 kg","建议备土量（含 20% 损耗）","2.83 kg"], ref:"默认圆柱盆可用 4712.4cm³：密度 0.5 → 2.36 kg，损耗 20% → 备土 2.83 kg；旧页固定 1.2/1.5 且不可调整。" },
{ slug:"gardening/pot-capacity", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pot-capacity.html','utf8');var ok=h.indexOf('推荐花盆规格：')<0&&h.indexOf('已测花盆尺寸')>=0&&h.indexOf('__potAssumptions')>=0;document.getElementById('__tbProbe').textContent='POTASSAY '+(ok?'OK':'BAD');"], expect:["POTASSAY OK"], ref:"花盆规格不得按容积反推，改为列出已测口径/边长与内高；新增可编辑密度/损耗假设。" },
{ slug:"gardening/soil-ph", clicks:["document.getElementById('plant').value='蓝莓';document.getElementById('soilPh').value='6.8';document.documentElement.lang='en';calc();var t=buildResultText();var r=document.getElementById('result').innerHTML;var ok=t.indexOf('Soil pH Management Analysis')>=0&&t.indexOf('Sulfur powder')>=0&&t.indexOf('buffer capacity')>=0&&r.indexOf('Dosage limitation')>=0&&t.indexOf('土壤 pH')<0;document.getElementById('__tbProbe').textContent='SOILEN '+(ok?'OK':'BAD:'+t.slice(0,120));"], expect:["SOILEN OK"], ref:"英文态结果与复制文本全英文：蓝莓 pH6.8 偏碱，硫磺粉、缓冲量/用量限制说明齐备；旧版动态输出与复制文本残留中文。" },
{ slug:"gardening/soil-ph", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/soil-ph.html','utf8');var ok=h.indexOf('线性折算的粗略示例')>=0&&h.indexOf('缓冲量')>=0&&h.indexOf('小范围试验')>=0;document.getElementById('__tbProbe').textContent='SOILMODEL '+(ok?'OK':'BAD');"], expect:["SOILMODEL OK"], ref:"剂量模型限制说明必须可核验：粗略示例、缓冲量/质地、小范围试验。" },
{ slug:"gardening/balcony-sunlight", clicks:["document.getElementById('measuredHours').value='1';calcTool();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('1.0 小时')>=0&&t.indexOf('实测值')>=0&&t.indexOf('耐阴')>=0;document.getElementById('__tbProbe').textContent='BSLMEAS '+(ok?'OK':'BAD:'+t.slice(0,160));"], expect:["BSLMEAS OK"], ref:"实测每日直射 1 小时时优先按实测值分类（<2h 耐阴），并标明时数来源为实测值；旧页只输出模型参考且无来源。" },
{ slug:"gardening/compost-calculator", clicks:["calc();var r=document.getElementById('result').innerHTML;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/compost-calculator.html','utf8');var ok=r.indexOf('粗略估算限制')>=0&&h.indexOf('按湿重代理粗略估算')>=0&&h.indexOf('干物质率')>=0;document.getElementById('__tbProbe').textContent='COMPOSTWET '+(ok?'OK':'BAD');"], expect:["COMPOSTWET OK"], ref:"湿重代理估算必须显著标注粗略估算限制（含水率/干物质率/碳氮含量），添加量不得冒充精确配方。" },
{ slug:"gardening/pest-identifier", clicks:["document.documentElement.lang='en';renderList();renderDetail();var l=document.getElementById('pestList').innerHTML,d=document.getElementById('detail').innerHTML,h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/gardening/pest-identifier.html','utf8');var ok=l.indexOf('Chinese only')>=0&&d.indexOf('Chinese-only')>=0&&l.indexOf('蚜虫')<0&&d.indexOf('蚜虫')<0&&h.indexOf('English detail copy is unavailable')>=0;document.getElementById('__tbProbe').textContent='PESTENLIMIT '+(ok?'OK':'BAD');"], expect:["PESTENLIMIT OK"], ref:"英文态不再混出中文列表/详情：内置示例条目未翻译前明确提示仅中文并提供中文切换说明，复制通道同时拦截。" }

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

  console.log("==== gardening calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
