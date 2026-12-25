#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "acupuncture/acupoint-injection",
  "inputs": {
    "points": "5"
  },
  "clicks": ["calc()"],
  "expect": [
    "本页不输出可执行剂量与操作步骤"
  ],
  "ref": "5 穴 × 1.00 ml/穴 = 5.00 ml 超过维生素 B12 单次上限 2 ml；新实现必须停止并明确不输出可执行剂量与步骤，不得再静默截断为 2.00 ml。"
},
{
  "slug": "acupuncture/acupoint-location",
  "inputs": { "realCm": "27", "targetCun": "6" },
  "clicks": ["selectRegion('chest');calc()"],
  "expect": [
    "3.00 每寸厘米",
    "18.00 cm",
    "天突(胸骨上窝)→歧骨(胸剑联合)"
  ],
  "ref": "selectRegion('chest') 自动选中首段「天突(胸骨上窝)→歧骨(胸剑联合)」（标准折量 9 寸）；实测 27 cm ⇒ 每寸 27/9 = 3.00 cm；目标 6 寸 ⇒ 定位 6×3.00 = 18.00 cm。默认态 currentPart 未选、realCm 为空 ⇒ result 只出提示文案，三串均不命中。"
},
{
  "slug": "acupuncture/acupoint-location",
  "inputs": { "realCm": "18", "targetCun": "2", "realDist": "5" },
  "clicks": ["selectRegion('upper');calc()"],
  "expect": [
    "5.00 cm ÷ 每寸折量 2.00 cm ≈ 2.50 寸"
  ],
  "ref": "upper 首段「腋前纹头→肘横纹」标准折量 9 寸；实测 18 cm ⇒ 每寸 2.00 cm；反算输入 5 cm ⇒ 5 ÷ 2.00 = 2.50 寸。该复合串只由反算分支拼出（旧实现无真实反算、只输出错误提示式），默认态 realDist 为空不命中 ⇒ 强判别。"
},
{
  "slug": "acupuncture/acupoint-location",
  "inputs": { "realCm": "36", "targetCun": "20" },
  "clicks": ["selectRegion('head');var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='ACUGUARD '+(h.indexOf('目标穴位距起点应在 0–12 寸之间')>=0&&h.indexOf('60.00 cm')<0?'OK':'BAD '+h.slice(0,90));"],
  "expect": ["ACUGUARD OK"],
  "ref": "N37 越界守卫：head 首段「前发际→后发际」标准折量 12 寸，目标 20 寸超出 0–12 ⇒ 提示越界且不渲染 60.00 cm。旧实现 targetCun>=0 无上限，20 寸算出 60.00 cm、无越界提示 ⇒ 旧版 BAD。默认 targetCun 为空不命中该哨兵 ⇒ 零逃生。"
},
{
  "slug": "acupuncture/acupoint-location",
  "inputs": { "realCm": "36", "targetCun": "0" },
  "clicks": ["selectRegion('head');calc()"],
  "expect": ["0.00 cm"],
  "ref": "12-N37：头部 12 寸段输入 0，位置为 0.00 cm。"
},
{
  "slug": "acupuncture/acupoint-location",
  "inputs": { "realCm": "36", "targetCun": "12" },
  "clicks": ["selectRegion('head');calc()"],
  "expect": ["36.00 cm"],
  "ref": "12-N37：头部 12 寸段输入上界 12，位置为 36.00 cm。"
},
{
  "slug": "acupuncture/acupoint-location",
  "inputs": { "realCm": "36", "targetCun": "12.1" },
  "clicks": ["selectRegion('head');calc()"],
  "expect": ["目标穴位距起点应在 0–12 寸之间"],
  "ref": "12-N37：头部 12 寸段输入 12.1 超出上界，应拒绝。"
},
  // 注：acupuncture/analysis-10 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  "slug": "acupuncture/bloodletting-therapy",
  "inputs": {
    "points": "6"
  },
  "expect": [
    "1.32ml"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/cupping-mark-analysis",
  "clicks": [
    "selectMark('red');analyze();"
  ],
  "expect": [
    "鲜红 辨证分析"
  ],
  "ref": "弱用例去默认化（BATCH118）：原锚默认态「5-7」（消退天数常量，判别力0）。clicks 经 selectMark('red')+analyze() 切到鲜红罐印，expect 锚「鲜红 辨证分析」标题 —— 页面默认 currentMark 为 purple（默认态渲染「紫红 辨证分析」），故红色分析只在非默认态出现；清 clicks 兜底遍历不产出该串 ⇒ 零逃生项（锚「紫红」会撞默认态，不可用）。"
},
{
  "slug": "acupuncture/cupping-pressure",
  "inputs": {
    "time": "10",
    "part": "shoulder"
  },
  "expect": [
    "255"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/deqi-sensation",
  "inputs": {
    "patientScore": "5",
    "doctorScore": "5",
    "propagation": "1"
  },
  "expect": [
    "2.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/ear-acupressure",
  "clicks": ["selectArea('三角窝');"],
  "expect": [
    "共找到 3 个耳穴"
  ],
  "ref": "独立复算：EAR_POINTS 中 area 含「三角窝」的共 3 条（神门等），selectArea 写 currentArea 后 renderList 按 area 子串过滤，命中分支渲染「共找到 <strong>3</strong> 个耳穴」；默认 currentArea='all' 渲染总数 42 ⇒ 串不同。注意空态串「未找到匹配耳穴」不可用：零参兜底 selectArea() 会把 searchPart 置 undefined、同样落空态，属逃生项。"
},
{
  "slug": "acupuncture/electroacupuncture",
  "inputs": {
    "duration": "20",
    "purpose": "spasm"
  },
  "clicks": ["recommend()"],
  "expect": [ "50 主频" ],
  "ref": "解痉目的默认选疏密波推荐之一，主频 50 Hz；显式轮询 recommend() 兼容无 change 派发的桩。"
},
{
  "slug": "acupuncture/flash-cupping",
  "inputs": {
    "time": "10",
    "part": "shoulder"
  },
  "expect": [
    "10分钟)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/guasha-direction",
  "inputs": {
    "purpose": "pain"
  },
  "expect": [
    "舒筋止痛可重点在阿是穴及痛点周围加重"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/intradermal-needle",
  "inputs": {
    "part": "face"
  },
  "expect": [
    "0.35"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/meridian-pathway",
  "inputs": {
    "sensType": "partial"
  },
  "expect": [
    "部分感传(短程)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/moxibustion-count",
  "inputs": {
    "moxaType": "aiJiong"
  },
  "expect": ["无明显反应 皮肤色白无温热感 局部温热 有温热感，皮肤略红 潮红红晕 皮肤潮红，温热舒适 灼热明显 灼热明显，红晕扩大 灼痛难忍 灼痛欲起泡，应止灸\n皮肤反应 基础壮数 判定 ● 无明显反应 3壮 皮肤色白无温热感 ● 局部温热 5壮 有温热感，皮肤略红 ● 潮红红晕 7壮 皮肤潮红，温热舒适 ● 灼热明显 9壮 灼热明显，红晕扩大 ● 灼痛难忍 止灸 灼痛欲起泡，应止灸 艾灸剂量原则： ①\"壮\"为艾炷灸的计量单位，每燃一个艾炷为一壮；②一般每穴 3-7 壮，急性病可至 7-10 壮；③以\"灸至皮肤潮红、患者温热舒适\"为适度；④化脓灸(瘢痕灸)每穴 5-9 壮，使局部组织烫伤化脓；⑤间接灸壮数可适当增加。\naiJiong\nmedium\nxu\nnormal\n灸法： 间接灸 ｜ 皮肤反应：潮红红晕 ｜ 证候：虚寒证 10 壮/穴（推荐） 范围 7 ~ 13 壮 7 反应基础壮 1.43 综合系数 ● 皮肤反应 施灸要点： · 间接灸，皮肤反应为「潮红红晕」时，推荐 10 壮。 间接灸(隔姜/隔蒜)每灸一壮更换衬垫，以局部温热红晕为度。"],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/needle-retention",
  "inputs": {
    "age": "elder",
    "cold": "1",
    "purpose": "calm"
  },
  "expect": [
    "43 分钟（建议留针）"
  ],
  "ref": "重写（原锚「1.10」= 默认态成人系数，注入 age=adult 与默认值相同 ⇒ 零判别力）。改注入非默认组合 老年/寒证/安神：基础 30 分 × 年龄系数 0.9 + 寒证延长 + 安神长留 ⇒ 综合系数 1.42、建议留针 43 分钟、范围 30~56 分钟。默认态（成人/一般调治）为 33 分钟/1.10，故该串不命中；不锚「慢性病基础留针 30 分钟」，那是与注入无关的固定说明。"
},
{
  "slug": "acupuncture/needling-depth",
  "inputs": {
    "bodyType": "fat",
    "ageGroup": "elder",
    "constitution": "weak"
  },
  "expect": ["0.43 寸 建议进针深度", "综合系数：0.87"],
  "ref": "重写（原锚是穴位/角度静态说明表，默认态恒在 ⇒ 零判别力）。改注入非默认 偏胖×1.2 / 老年×0.85 / 虚弱×0.85 ⇒ 综合系数 0.87，标准 0.5 寸 × 0.87 = 0.43 寸（约 1.0 cm）。默认态（适中/青中年/一般）为 1.00 / 0.50 寸，两条均不命中；不锚静态穴位表与角度表，它们与注入无关。"
},
{
  "slug": "acupuncture/pediatric-tuina",
  "inputs": {
    "constitution": "weak"
  },
  "expect": [
    "144"
  ],
  "ref": "auto-restore"
},
{ slug:"acupuncture/recommender-acupoint", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acupuncture/recommender-acupoint.html','utf8');var j=JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['acupuncture/recommender-acupoint'];var ok=h.indexOf('按调理目标推荐配穴')<0&&h.indexOf('随机抽取示例：开四关条目')>=0&&j.examples[0].title==='随机抽取示例：开四关条目'&&j.examples[0].body.indexOf('不提供穴位定位')>=0;document.getElementById('__tbProbe').textContent='ACUEX '+(ok?'OK':'BAD');"], expect:["ACUEX OK"], ref:"深度示例必须与固定资料随机抽取一致，不能宣称按目标推荐或提供定位；页面与数据源同步。" },
{
  "slug": "acupuncture/recommender-acupoint",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "6."
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/recommender-time",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "8. "
  ],
  "ref": "auto-restore(default-hit)（原断言为静态标题，注入失败仍命中 → 逃生项；改为断言条数/第8条）"
},
{
  "slug": "acupuncture/tuina-frequency",
  "inputs": {
    "duration": "8"
  },
  "expect": ["滚法 揉法 推法 拿法 按法 摩法 擦法 捏法 拨法 抖法 摇法 拨伸法 拍法 点法\n手法 频率(次/分) 力度 适用/要点 滚法 140~160 中 腕关节主动屈伸，压力持续，用于颈肩腰背 揉法 120~160 中 带动皮下组织，用于脾胃、躯干 推法 60~120 中 直线推动，平推/直推/分推 拿法 60~80 较强 捏而提起，用于颈项、肩部、四肢 按法 30~60 较强 垂直按压，逐渐用力，用于穴位 摩法 80~120 轻 环形抚摩，用于胸腹，宜轻缓 擦法 100~140 中 直线往返摩擦，以透热为度 捏法 60~90 中 捏脊常用，用于小儿及背部 拨法 40~60 较强 垂直肌纤维方向弹拨，解痉止痛 抖法 120~160 轻 抖动肢体，放松肌肉 摇法 20~40 中 摇动关节，柔和缓慢，用于关节 拨伸法 5~15 较强 拔伸牵引，持续缓慢，用于关节 拍法 60~100 中 虚掌拍打，用于腰背下肢 点法 30~50 强 点压穴位，由轻到重 手法基本要求： 持久（保持一定时间）、有力（力度适当）、均匀（节律一致）、柔和（轻而不浮重而不滞）、深透（力达病所）。频率与力度需配合，频率快则力度宜轻，频率慢则力度可稍重。\nrelax\nnormal\n8\n手法： 滚法 ｜ 标准频率 140~160 次/分 ｜ 力度：中 150 次/分钟（推荐） 范围 128 ~ 173 次/分 30 105 180 8 操作时长(分) 1200 总次数 0.40 单次秒数 操作要点： 腕关节主动屈伸，压力持续，用于颈肩腰背；中频偏柔和。 · 8分钟约操作 1200 次，单次约 0.40 秒。"],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/tuina-medium",
  "inputs": {
    "technique": "ca"
  },
  "expect": [
    "适配擦/推法"
  ],
  "ref": "auto-restore"
},
{
  "slug": "acupuncture/warm-needle-moxibustion",
  "inputs": {
    "ambTemp": "38"
  },
  "expect": [
    "38"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "acupuncture/acupoint-combination",
  "afterLoad": true,
  "inputs": {
    "diseaseCat": "内科",
    "diseaseKw": "失眠"
  },
  "expect": ["心肾不交加太溪+心俞"],
  "ref": "分类切到「内科」并按关键词「失眠」过滤 ⇒ 只剩失眠卡：神门+内关+三阴交+安眠；心肾不交加太溪+心俞（DISEASE_CATS['内科'] 首条）。"
       + "页面 initDiseaseCats() 用 innerHTML 填 <select> 后 renderDisease() 立刻读 .value，桩默认不会自动选中首项（读到空串 ⇒ DISEASE_CATS[''].filter 抛错）；"
       + "afterLoad 开启浏览器保真初始化（空 select 自动选首项）后可用。默认态分类为「头面五官」，不含该串 ⇒ 强判别、零逃生。"
},
{
  "slug": "acupuncture/acupoint-location",
  "clicks": ["var q=String.fromCharCode(39);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/acupuncture/acupoint-location.html','utf8');var ok=h.indexOf('胫骨内侧髁下缘→内踝尖')>=0&&h.indexOf('胫骨内侧髁下缘至内踝尖 13 寸')>=0&&h.indexOf('髌骨下缘→内踝尖')<0&&h.indexOf('脉中→耳根')<0&&h.indexOf('胸骨上穴')<0&&h.indexOf('胸骨上窝→剑突 9寸；脐中→耻骨联合上缘 5寸')>=0&&h.indexOf('navel to pubic symphysis = 5 cun')>=0;document.getElementById('__tbProbe').textContent='ACUGUDU '+(ok?'OK':'BAD');"],
  "expect": ["ACUGUDU OK"],
  "ref": "12-N38/N39/N40：下肢 13 寸段起点由「髌骨下缘」改为标准「胫骨内侧髁下缘」并与自身括注统一；参考表中英两栏改为与 BONE_DATA 一致的「胸骨上窝→剑突 9 寸；脐中→耻骨联合上缘 5 寸」，删除「脉中→耳根」错误骨度；N39 反算已用 realDist/cmPerCun 正确实现，源码核销。源码形态断言旧起点/旧骨度串消失、新中英串到位；旧版必红，默认态不产生该哨兵，零逃生。"
},
{
  "slug": 'acupuncture/acupoint-combination',
  "afterLoad": true,
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/acupuncture/acupoint-combination.html\',\'utf8\');var i=h.indexOf(\'function switchMode(m, btn){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'if(!m||!btn)\')>=0&&seg.indexOf(\'renderMethods(); else renderDisease(); return;\')>=0;document.getElementById(\'__tbProbe\').textContent=\'ACPCF0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['ACPCF0 OK'],
  "ref": "第1336批·历史恢复无参切换函数抛错修复源码形态强锚：旧版 function switchMode(m, btn){ 无参调用解引用参数抛错被 catch 吞、结果不重算；修复后无参分支安全重算本页主结果并 return。旧版无 ⇒ BAD。"
},
{ slug:"acupuncture/acupoint-injection", inputs:{"points":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"acupuncture/bloodletting-therapy", inputs:{"points":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"acupuncture/warm-needle-moxibustion", inputs:{ambTemp:"0"}, clicks:["simulate()"], expect:["环境：0℃","85 ℃ 针柄处演示参考温度（非皮温实测）"], ref:"环境温度 0℃ 合法：页面显示 0℃ 参与计算，峰值仍为 85℃；不得回落 25℃。标签已由「穴位局部峰值温度」改为针柄处演示参考温度。" },
{
  slug:"acupuncture/warm-needle-moxibustion",
  clicks:["selectSpec('large');var s=__warm_needle_moxibustionSnap();document.getElementById('result').innerHTML='WNHIST '+(s.specKey==='large'?'OK':'BAD '+s.specKey);"],
  expect:["WNHIST OK"],
  ref:"卡2：历史快照必须纳入艾段规格 specKey；旧版快照只收集有 ID 的表单控件，规格由按钮 JS 态维护、不入库，跨规格回填无法重现。切大段后快照 specKey=large ⇒ 旧版无该字段 BAD。"
},
{
  slug:"acupuncture/warm-needle-moxibustion",
  clicks:["document.getElementById('ambTemp').value='';simulate();"],
  expect:["请填写环境温度；0℃ 请显式填 0"],
  ref:"卡2：环境温度清空后走无效分支：清空旧曲线/旧结果并出明确提示，不出结论性判断。默认首屏结果区为空，不含该错误提示 ⇒ 强判别。空态守卫判空串而非数值 0（0℃ 合法）。"
},
{
  slug:"acupuncture/warm-needle-moxibustion",
  clicks:["document.getElementById('ambTemp').value='-5';simulate();"],
  expect:["环境温度须在 0–40℃ 之间"],
  ref:"卡2：超下限环境温度同样走无效清图分支并出范围提示，不得残留上一次温针灸曲线。默认态无此提示。"
},
{
  slug:"acupuncture/warm-needle-moxibustion",
  clicks:["var cap=null,cb=null;globalThis.TBKit={util:{isEn:function(){return false;}},preset:{bar:function(sel,items,c){cap=items;cb=c;}},history:{mount:function(){},list:function(){return [];},record:function(){},last:function(){return null}},matrix:{table:function(){}},chart:{line:function(){}},diffBox:function(){}};__warm_needle_moxibustionPresets();var ok=cap&&cap.length===4&&cap.every(function(p){return typeof p.values.specKey==='string'&&p.values.specKey!=='';});if(ok){var p0=cap[0].values;document.getElementById('specKey').value=p0.specKey;cb();ok=currentSpec===p0.specKey;}document.getElementById('result').innerHTML='WNPRE '+(ok?'OK':'BAD spec='+currentSpec);"],
  expect:["WNPRE OK"],
  ref:"卡2：预设必须显式携带 specKey 规格字段，回调经 syncSpecFromInput/renderSpecs 同步按钮态；旧版预设不重置规格，标签参数是否涵盖规格不明。"
},
{
  slug:"acupuncture/warm-needle-moxibustion",
  clicks:["var pick=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},history:{mount:function(h,f){pick=f;},list:function(){return [];},record:function(){},last:function(){return null}},matrix:{table:function(){}},chart:{line:function(){}}};__warm_needle_moxibustionRender(['numSeg'],'结果',false);pick({specKey:'large',numSeg:'2',tol:'normal',needleLen:'1.5',ambTemp:'25'});document.getElementById('result').innerHTML='WNREST '+(currentSpec==='large'&&document.getElementById('specKey').value==='large'?'OK':'BAD '+currentSpec);"],
  expect:["WNREST OK"],
  ref:"卡2：历史回填必须恢复艾段规格：回调先回填表单，再 syncSpecFromInput+renderSpecs 同步规格按钮后重算；旧版回填只恢复其他控件，simulate 仍按当前规格计算，不能重现历史结果。"
},
{
  slug:"acupuncture/warm-needle-moxibustion",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/acupuncture/warm-needle-moxibustion.html','utf8');var ok=h.indexOf('基于权威医学标准')<0&&h.indexOf('穴位局部峰值温度')<0&&h.indexOf('理想范围')<0&&h.indexOf('Warm-Needle Moxibustion Operation Spec')<0&&h.indexOf('Acupuncture Clinical Operation Guideline')<0&&h.indexOf('TCM Warm-Needle Technique Guideline')<0&&h.indexOf('针柄处演示参考温度')>=0&&h.indexOf('演示参数，未引用特定标准编号')>=0;document.getElementById('result').innerHTML='WNREF '+(ok?'OK':'BAD');"],
  expect:["WNREF OK"],
  ref:"卡1：无依据的权威宣称/虚构标准出处/临床舒适区间判定必须移除；峰值口径改为针柄处演示参考温度，表格第三列为口径备注而非标准出处。FAQ 保留的「温热舒适」是患者主观感受准则，不在禁用范围。旧版含上述串 ⇒ BAD。"
},
{
  slug:"acupuncture/warm-needle-moxibustion",
  inputs:{needleLen:"2",tol:"high",ambTemp:"30"},
  clicks:["selectSpec('large');simulate();"],
  expect:["大段(2.5cm)","78 ℃ 针柄处演示参考温度（非皮温实测）"],
  ref:"模型复算：大段基准 95 × 耐受好 1.10 × 针长衰减 1.5/2=0.75 ⇒ 78.375→78，下限环境+10=40 不生效；锚规格名与新标签峰值。默认中段/一般/1.5寸/25℃ 为 85，故 78 与大段名不命中默认态。"
},
{"slug":"acupuncture/deqi-sensation","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/acupuncture/deqi-sensation.html','utf8');var ok=typeof __acuT==='function'&&__acuT('该旧记录未保存感觉选择，已保留当前选择，请核对后再评分。','This old record did not save the sensation selection; the current selection was kept. Review it before scoring.')==='This old record did not save the sensation selection; the current selection was kept. Review it before scoring.'&&src.indexOf('__acuT(')>0;document.getElementById('__tbProbe').textContent='ACU '+(ok?'OK':'BAD');"],"expect":["ACU OK"],"ref":"第224批：英文态得气感旧记录缺感觉选项提示英文；__acuT。"}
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

  console.log("==== acupuncture calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
