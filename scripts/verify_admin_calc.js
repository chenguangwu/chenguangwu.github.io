#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "finance/register-depreciation",
  "inputs": {
    "aName": "注塑机",
    "aCat": "机械设备",
    "aCost": "48000",
    "aSalvage": "3000",
    "aLife": "6",
    "aMethod": "ddb",
    "aDate": "2024-03-15"
  },
  "clicks": ["addAsset()", "renderList()", "renderSummary()"],
  "expect": [
    "¥32,000.00",
    "¥16,000.00",
    "双倍余额递减法"
  ],
  "ref": "双倍余额递减法年折旧率=2/6 ⇒ 首年折旧=48000×(2/6)=16000.00；账面净值=48000−16000=32000.00。"
     + "原 expect「电子设备」是资产类别下拉的默认项（静态文本，回退默认仍命中 ⇒ 逃生项），"
     + "且 10000/500/5 全为默认态。注：兜底阶段无参 addAsset() 会再追加一项，故断言须落在 click 阶段产物。",
  },
{
  "slug": "admin/supplies-forecast",
  "inputs": {
    "window": "2",
    "safetyFactor": "1.5"
  },
  "expect": [
    "151.5 下月预测",
    "227.3 建议采购量"
  ],
  "ref": "非默认输入（默认 window=3 / safetyFactor=1.2）：data 六个月的 120/135/128/142/155/148 是页面顶层常量，不随输入变化。移动平均窗口取 2 ⇒ 下月预测 nextMa = (155+148)÷2 = 151.5；建议采购量 = 151.5 × 1.5 = 227.25 ⇒ fmt 取 1 位小数 = 227.3。默认态为 148.3 / 178.0（两串均不含）。注：月均 138.0、最高 155.0、波动范围 120.0~155.0 只由常量 data 决定、与注入字段无关 ⇒ 默认态同样命中，故一律不锚（BATCH98 教训：锚点在默认态命中即零判别力）。"
},
{
  "slug": "admin/supplies-forecast",
  "inputs": {
    "window": "2",
    "safetyFactor": "1.5",
    "stockNow": "10",
    "inTransit": "5"
  },
  "expect": [
    "212.3 建议采购量",
    "可用库存 15"
  ],
  "ref": "窗口 2 ⇒ 预测 151.5；缓冲 = 151.5×(1.5−1)=75.75，目标库存 227.25；可用 = 现有 10 + 在途 5 = 15；建议采购 = max(0,227.25−15)=212.25 ⇒ 212.3。旧实现把 151.5×1.5 直接当采购量（227.3）且不读库存/在途，故两串均不命中旧口径。"
},
{
  "slug": "admin/travel-subsidy",
  "inputs": {
    "mealStd": "150",
    "transStd": "120"
  },
  "expect": [
    "4,890 预计报销合计",
    "1,050 伙食补助"
  ],
  "ref": "非默认输入（默认 mealStd=100 / transStd=80）：trips 三条为页面顶层常量（北京/一类城市/3天、成都/三类城市/2天、苏州/四类城市/2天，共 7 天）。伙食合计 = 150×7 = 1,050；交通合计 = 120×7 = 840；住宿 = 500×3 + 400×2 + 350×2 = 3,000；补贴总额 = 1,050+840+3,000 = 4,890。默认态为 700 / 560 / 4,260（两串均不含）。注：出差天数 7、住宿限额 3,000 与注入字段无关（只随常量 trips 与城市档位变化）⇒ 不锚。"
},
{
  "slug": "admin/travel-subsidy",
  "inputs": {
    "mealStd": "150",
    "transStd": "120",
    "actualHotel": "2000"
  },
  "expect": [
    "3,890 预计报销合计",
    "2,000 住宿可报销"
  ],
  "ref": "非默认输入 + 实际住宿费 2,000：伙食 1,050、交通 840、住宿上限 3,000；实际住宿 2,000 未超上限，可报销 2,000，预计报销合计 = 1,050+840+2,000 = 3,890。默认 actualHotel 为空时按上限估算 4,890，故两串均不命中默认态。"
},
{
  "slug": "admin/analysis-30",
  "inputs": {
    "data": "办公用品,20000,23500\n差旅费,50000,42000\n水电费,30000,34500\n通讯费,12000,10800\n维修费,15000,15000"
  },
  "expect": [
    "预算合计： 127000.00",
    "预算执行率： 99.06%",
    "总差异： -1200.00"
  ],
  "ref": "预算127000、实际125800、总差异−1200、执行率99.06%；超支2项合计8000（默认3项预算65000/实际63000、差异−2000，且默认最大超支项同为水电费，故 avoid 该项、改断言总差异）"
},
{
  "slug": "admin/checker-manager-training-hr",
  "clicks": [
    "MODULES.forEach(function(m,mi){m.items.forEach(function(it,ii){document.getElementById('m'+mi+'_'+ii).value='2';});});calc()"
  ],
  "expect": [
    "全部项目已落实",
    "8/8"
  ],
  "ref": "静态控件数为 0（12 个评分 select 由 MDULES 遍历运行期拼 innerHTML 生成，id 形如 m0_0…m2_3），故用 clicks 在页面作用域内把全部 select 置为已落实（2 分）后调 calc()。三个模块各 4 项 × 2 分 = 24 满分 ⇒ 全 2 分后 totalScore=24、rate=100% ⇒ 走 gaps 为空的分支渲染「全部项目已落实」，模块表每行得分列为 8/8。默认态全 0 分 ⇒ rate=0%、渲染「需整改项（12）」、模块列 0/8（两串均不含，原 expect「0/8」即默认渲染串、零判别力，已废弃）。"
},
{
  "slug": "admin/meeting-conflict",
  "clicks": [
    "events=[{name:'甲',start:'08:00',end:'09:30'},{name:'乙',start:'09:00',end:'11:00'},{name:'丙',start:'13:00',end:'14:00'}];renderList();render()"
  ],
  "expect": [
    "冲突：甲 与 乙",
    "重叠时段：09:00 - 09:30（重叠 30 分钟）",
    "270分钟"
  ],
  "ref": "静态控件数为 0（日程行由 renderList() 运行期拼 innerHTML），故用 clicks 在页面作用域重写顶层 events 数组后调 renderList()/render()。三条日程：甲 08:00-09:30、乙 09:00-11:00（二者重叠 09:00-09:30 = 30 分钟）、丙 13:00-14:00 ⇒ 有效日程 3、冲突 1 处、总时长 = 90+120+60 = 270 分钟。页面默认 events 为晨会/产品评审/午餐/客户拜访/部门周会（2 处冲突、总时长 360、时间范围 09:00-16:00）⇒ 三串均不含（原 expect「00-16」即默认渲染的时间范围串、零判别力，已废弃）。"
},
{
  "slug": "admin/version-control",
  "inputs": {
    "fileName": "项目方案书",
    "author": "张三",
    "changeNote": "",
    "bumpType": "minor"
  },
  "expect": [
    "0.1.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "admin/version-control",
  "clicks": ["versions=[];localStorage.clear();document.getElementById('newVer').value='v1.2.3';document.getElementById('changeNote').value='测试修订';addVersion();document.getElementById('newVer').value='VC'+versions.length"],
  "expect": ["VC0"],
  "ref": "拒绝 v 前缀：SemVer 只接受 主.次.修订，v 前缀非法。addVersion 若未校验会 unshift 一条记录 ⇒ versions.length=1 ⇒ VC1；修复后保持 0 ⇒ VC0。默认建议版本为 0.1.0，不含 VC0。"
},
{
  "slug": "admin/version-control",
  "clicks": ["versions=[{ver:'0.1.0'},{ver:'2.0.0'},{ver:'1.5.0'}];document.getElementById('bumpType').value='major';updateSuggestVer()"],
  "expect": ["3.0.0"],
  "ref": "建议版本按数值最高记录取基准：最高 2.0.0，主版本 +1 ⇒ 3.0.0。旧实现取 versions[0]（0.1.0）⇒ 1.0.0，故 3.0.0 不命中旧口径；默认 versions 为 0.1.x，也不含 3.0.0。"
},
{
  "slug": "admin/version-control",
  "clicks": ["document.getElementById('fileName').value='新项目名';saveCurrent();render();document.getElementById('newVer').value='NAME:'+document.getElementById('fileName').value"],
  "expect": ["NAME:新项目名"],
  "ref": "编辑文件名后 saveCurrent 必须同步 currentFile；render 不得再用旧 currentFile 覆盖输入框。旧实现 save 不同步、render 回写旧值 ⇒ 输入框回到默认「项目方案书」⇒ NAME:项目方案书，不命中。"
},
{
  "slug": "admin/free-slot-finder",
  "clicks": ["participants=[{name:'A',busy:'09:30-10:30,14:00-15:00'},{name:'B',busy:'10:00-11:00'},{name:'C',busy:'13:00-14:00'}];document.getElementById('workStart').value='09:00';document.getElementById('workEnd').value='18:00';document.getElementById('duration').value='30';document.getElementById('buffer').value='10';document.getElementById('meetingDate').value='2026-11-28';findSlots()"],
  "expect": ["11:10", "15:10", "2 个共同空闲候选"],
  "ref": "工作 09:00–18:00，缓冲 10 分钟：A 忙 09:30–10:30、14:00–15:00；B 忙 10:00–11:00；C 忙 13:00–14:00。加缓冲并合并后忙碌为 09:20–11:10、12:50–15:10，剩余 ≥30 分钟的候选为 11:10–12:50（100 分钟）、15:10–18:00（09:00–09:20 仅 20 分钟被排除）。默认无忙碌时仅 1 个全天候选，故两起点与数量均不命中默认态。"
}

,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["participants=[{name:'A',busy:'次日01:00-02:00'}];document.getElementById('workStart').value='22:00';document.getElementById('workEnd').value='06:00';document.getElementById('duration').value='30';document.getElementById('buffer').value='0';findSlots();document.getElementById('__tbProbe').textContent=document.getElementById('slotResult').textContent;"], expect:["22:00","02:00","2 个共同空闲候选"], forbidden:["01:00-02:00（0"], ref:"跨午夜窗口 22:00–06:00 下，次日01:00-02:00 必须映射到 D+1 并裁剪，空闲为 22:00–01:00、02:00–06:00；不带“次日”的 01:00 仍是当天。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["participants=[{name:'<img src=x onerror=alert(1)>',busy:'<b>09:00-10:00</b>'}];findSlots();document.getElementById('__tbProbe').textContent=document.getElementById('slotResult').innerHTML;"], expect:["&lt;b&gt;09:00-10:00&lt;/b&gt;","&lt;img src=x"], forbidden:["<b>09:00-10:00</b>","<img src=x"], ref:"错误提示中的姓名与不可识别忙碌原文必须转义后插入，不能把用户标签当 HTML 解析。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["participants=[{name:'A',busy:'09:00-18:00'}];document.getElementById('duration').value='30';findSlots();document.getElementById('duration').value='45';invalidateSlots();document.getElementById('__tbProbe').textContent='STALE '+(lastSnapshot===null&&lastSlots.length===0?'OK':'BAD');"], expect:["STALE OK"], ref:"查找后修改会议时长必须使旧候选和复制快照失效，不能拿旧区间配新时长复制。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["participants=[{name:'A',busy:'09:00-18:00'}];document.getElementById('workStart').value='09:00';document.getElementById('workEnd').value='18:00';document.getElementById('duration').value='30';findSlots();document.getElementById('__tbProbe').textContent=document.getElementById('slotResult').textContent;"], expect:["不要删除真实忙碌","核对是否有录入错误"], ref:"无空档建议必须让用户核对录入/协商真实日程，不能建议删除真实忙碌制造假空闲。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/free-slot-finder.html','utf8');var q=(h.match(/\"@type\": \"Question\"/g)||[]).length;var ok=q===3&&h.indexOf('个人忙碌误填到其他人行。 结束时间')<0&&(h.match(/class=\"breadcrumb\"/g)||[]).length===1&&(h.match(/tool-guide-link/g)||[]).length===1;document.getElementById('__tbProbe').textContent='SHFA '+q+' '+(ok?'OK':'BAD');"], expect:["SHFA 3 OK"], ref:"FAQPage 两问必须拆成独立实体；面包屑与指南入口各只保留一组。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/free-slot-finder.html','utf8');var blk=h.match(/<script type=\"application\\/ld\\+json\">([\\s\\S]*?)<\\/script>/g);var faq=blk.map(function(s){return s.replace(/<[^>]+>/g,'');}).filter(function(s){return s.indexOf('FAQPage')>=0;})[0];var d=JSON.parse(faq);var ok=d.mainEntity.length===3&&d.mainEntity[0].acceptedAnswer.text.indexOf('结束时间等于开始')<0&&d.mainEntity[2].name.indexOf('会议邀请')>=0;document.getElementById('__tbProbe').textContent='FAQJSON '+(ok?'OK':'BAD');"], expect:["FAQJSON OK"], ref:"FAQPage JSON-LD 必须是合法 JSON：旧版第二问闭合后多出 } 和 },，整条结构化数据解析失败、三问无法作为独立实体；修复后 JSON.parse 通过，第一问答案不得混入第二问。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/free-slot-finder.html','utf8');var ok=/addEventListener\\('input'[\\s\\S]*?\\},false\\)/.test(h)&&h.indexOf('lastSnapshot=null;saveState();return;')>=0&&h.indexOf('制造空闲。</div>\\';saveState();return;')>=0;document.getElementById('__tbProbe').textContent='DRAFT '+(ok?'OK':'BAD');"], expect:["DRAFT OK"], ref:"草稿保存时序：输入监听改为冒泡阶段（内联处理器先更新 participants 数组，监听再存草稿，避免 capture 阶段先存旧值）；输入错误与无空档两个提前返回分支也先 saveState() 持久化草稿。" }
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["participants=[{name:'A',busy:'23:00-25:00'}];document.getElementById('workStart').value='22:00';document.getElementById('workEnd').value='06:00';document.getElementById('duration').value='30';document.getElementById('buffer').value='0';findSlots();document.getElementById('__tbProbe').textContent=document.getElementById('slotResult').textContent;"], expect:["不合法（须为 00:00–23:59）"], forbidden:["00:00"], ref:"越界钟点（25:00）必须判非法：旧实现 toMin 返回 null 后先与偏移量相加变成 0，null 检查失效，误接受为 00:00 区间；现先校验 null 再加偏移量。合法 22:00–06:00 窗口不命中该提示。" }

,{ slug:"admin/meeting-conflict", inputs:{}, clicks:["events=[{name:'缺结束',start:'09:00',end:''},{name:'Infinity 项目',start:'09:00',end:'10:00'}];renderList();render();__mcExtras();__mcTable();document.getElementById('__tbProbe').textContent=document.getElementById('eventList').textContent+'|'+document.getElementById('conflictResult').textContent+'|'+document.getElementById('stats').textContent+'|'+document.getElementById('mcTbody').textContent+'|'+document.getElementById('mcChart').textContent;"], expect:["未检测：缺少开始或结束时间","Infinity 项目","09:00-10:00"], forbidden:["00:00 - 10:00","计算结果含无效值","缺结束"], ref:"无效日程不得在明细/图表显示 00:00 与 600 分钟；含 Infinity/NaN 的日程名称不能触发数值守卫，图表只纳入有效日程，表格显示未检测原因。" }
,{ slug:"admin/meeting-conflict", inputs:{}, clicks:["events=[{name:'缺结束',start:'09:00',end:''}];renderList();render();document.getElementById('__tbProbe').textContent=document.getElementById('stats').textContent+'|'+document.getElementById('timeline').textContent;"], expect:["暂无","暂无日程"], forbidden:["00:00-24:00"], ref:"全部日程无效时时间范围必须显示暂无，不能回退到 00:00-24:00 被误解为覆盖全天。" }
,{ slug:"admin/meeting-conflict", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/meeting-conflict.html','utf8');var ok=h.indexOf('!e.start||!e.end')>=0&&h.indexOf('未检测：')>=0;document.getElementById('__tbProbe').textContent='MCSTART '+(ok?'OK':'BAD');"], expect:["MCSTART OK"], ref:"缺少开始或结束时间均在 detect 判为未检测，明细无效行显示原因与「—」；空开始/结束不得经 toMin 回退 00:00 并计 600 分钟。" },
{
  slug: "admin/multi-timezone-meeting",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/admin/multi-timezone-meeting.html','utf8');var ok=h.indexOf(\"bar(x.iv,'#93c5fd',y)\")>=0&&h.indexOf('var cy=base-rowH')>=0&&h.indexOf(\"bar(common,'#059669',cy)\")>=0&&h.indexOf(\"bar(x.iv,'#93c5fd')\")<0;document.getElementById('__tbProbe').textContent='MTZBAR '+(ok?'OK':'BAD');"],
  expect: ["MTZBAR OK"],
  ref: "时间轴 Canvas 每位参与者色条须按自身行 y 绘制，共同时段单独一行；旧 bar 固定用 base-rows*rowH，所有色条叠在首行。"
},{ slug:"admin/multi-timezone-meeting", inputs:{}, clicks:["var a=Date.UTC(2026,11,1,15,30),b=Date.UTC(2026,11,1,16,30);document.getElementById('__tbProbe').textContent='MTZR '+fmtRange(a,b,'Asia/Shanghai')+' | '+fmtRange(a,b,'UTC');"], expect:["MTZR 2026-12-01 23:30–2026-12-02 00:30 | 2026-12-01 15:30–16:30"], ref:"跨午夜共同时间终点须带日期（上海 23:30→次日 00:30），同日区间仍可省略终止日期（UTC 15:30–16:30）。" }
,{
  slug: "admin/analysis-30",
  inputs: { data: "A,0,0\nB,100,80" },
  expect: ["预算执行率： 80.00%", "项预算为 0"],
  ref: "零预算单项 A 分母为 0 只意味该项执行率不可计算；总预算 100>0，总执行率 = 80/100 = 80.00% 仍可计算。旧实现只要存在零预算项就称总执行率不可计算，与同区 80% 自相矛盾。"
}
,{
  slug: "admin/analysis-30",
  inputs: { data: "A,0,50" },
  expect: ["不可计算（预算合计为 0）", "预算合计为 0 但实际支出 50.00"],
  ref: "仅一行预算 0、实际 50 ⇒ 预算合计为 0，总执行率才不可计算，并保留实际支出 50.00 供核对预算来源。"
}
,{
  slug: "admin/detector-time",
  clicks: ["function mk(v,si){return {value:v,selectedIndex:si==null?-1:si,closest:function(){return null;}};}var fakes=[{querySelectorAll:function(){return [mk('部门周例会'),mk('date',0),mk(''),mk('09:00'),mk('10:00')];}},{querySelectorAll:function(){return [mk('项目评审'),mk('week',1),mk(''),mk('09:30'),mk('11:00')];}},{querySelectorAll:function(){return [mk('客户拜访'),mk('week',3),mk(''),mk('14:00'),mk('16:00')];}}];var oq=document.querySelectorAll;document.querySelectorAll=function(s){if(s==='#rows .input-row')return fakes;return oq.call(document,s);};var p=__dtRows();var col=__dtCollect();document.querySelectorAll=oq;document.getElementById('res').textContent='DTE valid='+p.valid.length+' invalid='+p.invalid.length+' collect='+col.length+' reason='+(p.invalid[0]?p.invalid[0].reason:'');"],
  expect: ["DTE valid=2 invalid=1 collect=2", "未填有效日期"],
  ref: "首行按日期但清空日期：__dtRows 判未检测 1 条、有效 2 条；图表 __dtCollect 只纳入 2 条有效日程；空日期行不参与重叠计算。导出复用同一解析，未检测行状态以「未检测」开头并带原因，不再标「正常」。"
}
,{
  slug: "admin/detector-time",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/detector-time.html','utf8');var es=String(__dtmExport);var ok=h.indexOf('var parsed=__dtRows()')>=0&&es.indexOf('__dtRows()')>=0&&es.indexOf('exportTable')>=0;document.getElementById('res').textContent='DTEEXP '+(ok?'OK':'BAD');"],
  expect: ["DTEEXP OK"],
  ref: "导出函数必须复用 __dtRows() 的统一解析/校验结果，不得再独立解析日期时间、把空日期行当正常导出。"
}
,{
  slug: "admin/checker-manager-training-hr",
  clicks: ["calc();"],
  expect: ["评估不完整", "按已核查 0/12 项计", "待核查不等于未落实"],
  ref: "初次打开所有下拉为待核查（空值）：不计 0 分、不生成整改清单、不出具完整分级；结果提示评估不完整、按已核查项算部分得分并列出待核查项。旧实现默认按未落实 0 分计，打开即 0% 需重点整改。"
}
,{
  slug: "admin/checker-manager-training-hr",
  clicks: ["MODULES.forEach(function(m,mi){m.items.forEach(function(it,ii){var s=document.getElementById('m'+mi+'_'+ii);if(ii===0)s.value='0';else s.value='';});});calc();"],
  expect: ["需整改项", "未落实", "评估不完整"],
  ref: "部分选择：仅明确选 0 的项进整改清单（未落实），其余留空项列待核查；空选项不计作 0 分，待核查与未落实三态区分。"
}
,{
  slug: "admin/checker-manager-training-hr",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/checker-manager-training-hr.html','utf8');var ok=h.indexOf('for=\"')>=0&&h.indexOf(\"'+id+'\")>=0&&h.indexOf('<option value=\"\">待核查</option>')>=0;document.getElementById('res').textContent='CKLBL '+(ok?'OK':'BAD');"],
  expect: ["CKLBL OK"],
  ref: "每个项目 label 的 for 绑定对应唯一 select id；待核查空选项作为三态之一存在，不再默认选中未落实。"
}
,{
  slug: "admin/version-control",
  clicks: ["versions=[];localStorage.clear();var cap=null;globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){cap=rows;}}};versions.push({ver:'1.0.0',type:'patch',author:'<img src=x onerror=alert(1)>',date:'2024/06/15 08:00',note:'<b>粗体</b>, \"引号\", 换行X第二行'});exportCsv();var note=cap&&cap[1][4],auth=cap&&cap[1][2];var f1=!!cap&&cap.length===2;var f2=note&&note.indexOf('<b>粗体</b>')>=0;var f3=auth&&auth.indexOf('<img src=x')>=0;var src=String(exportCsv);var f4=src.indexOf('verHidden')<0&&src.indexOf('exportCsv')>=0;document.getElementById('verList').textContent='VCXSS '+(f1&&f2&&f3&&f4?'OK':'BAD '+f1+f2+f3+f4);"],
  expect: ["VCXSS OK"],
  ref: "CSV 直接从结构化记录生成：作者/说明按原文进单元格（标签字面保留、不被 innerHTML 解析、不拼隐藏 HTML 表），逗号/引号/换行由 exportCsv 统一加引号转义。旧实现拼 HTML 经 host.innerHTML 解析，<b> 被吞、事件属性可能执行。真机 <img onerror>/<script> 载荷注入另由 Puppeteer 覆盖。"
}
,{
  slug: "admin/supplies-forecast",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/supplies-forecast.html','utf8');var ok=h.indexOf('out.__tbData=data.map')>=0&&h.indexOf('data=rec.__tbData')>=0&&h.indexOf('renderList()')>=0&&h.indexOf('缺少月度明细')>=0;document.getElementById('forecastResult').textContent='SNHIST '+(ok?'OK':'BAD');"],
  expect: ["SNHIST OK"],
  ref: "历史快照保存有序月份与原始数量（__tbData）；回放先重建月度数组与列表再恢复参数重算一次；旧记录缺 __tbData 时提示无法完整恢复，不把当前序列伪装成原始数据。"
}
,{
  slug: "admin/travel-subsidy",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/admin/travel-subsidy.html','utf8');var ok=h.indexOf('out.__tbTrips=trips.map')>=0&&h.indexOf('trips=rec.__tbTrips')>=0&&h.indexOf('renderList()')>=0&&h.indexOf('缺少行程明细')>=0;document.getElementById('totalResult').textContent='TRHIST '+(ok?'OK':'BAD');"],
  expect: ["TRHIST OK"],
  ref: "历史快照保存完整有序行程（__tbTrips：城市/类别/天数/夜数）；回放先重建行程明细再统一重算；旧记录缺行程明细时明确提示无法完整恢复。"
}
,{ slug:"admin/free-slot-finder", inputs:{}, clicks:["participants=[{name:'A',busy:'23:00-次日01:00'}];document.getElementById('workStart').value='22:00';document.getElementById('workEnd').value='06:00';document.getElementById('duration').value='30';document.getElementById('buffer').value='0';findSlots();document.getElementById('__tbProbe').textContent=document.getElementById('slotResult').textContent;"], expect:["22:00","2 个共同空闲候选","01:00"], forbidden:["23:00-次日01:00（60"], ref:"混合跨日写法 23:00-次日01:00 必须映射到 23:00–25:00，空闲为 22:00–23:00、次日01:00–06:00；旧正则不支持终点带次日标记会整段判无法识别。" },
{
  "slug": "admin/checker-manager-training-hr",
  "clicks": ["MODULES.forEach(function(m,mi){m.items.forEach(function(it,ii){document.getElementById('m'+mi+'_'+ii).value='';});});document.getElementById('m0_0').value='2';calc();var res=String(document.getElementById('res').innerHTML);var ok1=res.indexOf('已核查 1/4 项')>=0&&res.indexOf('>100%<')>=0&&res.indexOf('2/2')>=0&&res.indexOf('0/8')<0;globalThis.TBKit=globalThis.TBKit||{};TBKit.util=TBKit.util||{};TBKit.util.exportTable=function(){};var trs=[];var oq=document.querySelector;document.querySelector=function(sel){if(sel==='#secHidden tbody')return {innerHTML:'',appendChild:function(x){trs.push(x);}};return oq.call(document,sel);};__secExport();var t=trs.map(function(tr){return (tr&&tr.children?Array.prototype.map.call(tr.children,function(td){return td.textContent||'';}).join('|'):String(tr&&tr.textContent||''));}).join('||');var ok2=t.indexOf('模块小计（已核查 1/4 项）')>=0&&t.indexOf('2/2')>=0&&t.indexOf('25%')<0;document.getElementById('__tbProbe').textContent='ADMINMOD '+((ok1?'UI_OK ':'UI_BAD ')+(ok2?'CSV_OK':'CSV_BAD'));"],
  "expect": ["ADMINMOD UI_OK CSV_OK"],
  "ref": "待核查项按已核查口径剔除：模块仅首项已落实（2 分）其余 3 项待核查时，模块达成率 100%、得分 2/2 并标注已核查 1/4 项，不再显示 25% 或 2/8；导出模块小计同样为 2/2 并标注已核查 1/4 项。"
},
  {
    slug: "admin/free-slot-finder",
    inputs: {},
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';participants=[{name:'A',busy:'09:30-10:30,14:00-15:00'},{name:'B',busy:'10:00-11:00'},{name:'C',busy:'13:00-14:00'}];document.getElementById('workStart').value='09:00';document.getElementById('workEnd').value='18:00';document.getElementById('duration').value='30';document.getElementById('buffer').value='10';document.getElementById('meetingDate').value='2026-11-28';findSlots();var got='',msg='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);msg=String(m||'');};copySlots();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ok=got.indexOf('Common free slots (2026-11-28, UTC+8, meeting 30 min, buffer 10 min):')===0&&got.indexOf(NL+'1. 11:10-12:50 (100 min)'+NL)>=0&&got.indexOf(NL+'2. 15:10-18:00 (170 min)'+NL)>=0&&msg==='Common free slots copied'&&!hasCjk(got+msg);document.getElementById('__tbProbe').textContent='SLOTEN '+(ok?'OK':'BAD '+JSON.stringify({got:got,msg:msg}));"],
    expect: ["SLOTEN OK"],
    ref: "英文态复制共同空闲候选：标题/行格式/复制提示必须为英文，且含两条候选 11:10-12:50 与 15:10-18:00；旧实现只输出中文模板。"
  },
{"slug":"admin/version-control","clicks":["var T=[],C=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};document.getElementById('newVer').value='v1.0.0';addVersion();document.getElementById('newVer').value='1.0.0';document.getElementById('changeNote').value='test';versions=[{ver:'1.0.0',author:'A',note:'n',type:'patch',date:'2026-01-01'}];addVersion();clearAll();}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;window.confirm=oc;}var ok=T[0].indexOf('Version must follow SemVer:')===0&&T[1]==='Version 1.0.0 already exists; use a new version number.'&&C[0]==='Clear all version records? This action cannot be undone.';document.getElementById('__tbProbe').textContent='VCI '+(ok?'OK':'BAD '+JSON.stringify(T)+' C='+JSON.stringify(C));"],"expect":["VCI OK"],"ref":"第212批：英文态版本控制 SemVer 校验、重复版本提示与清空确认英文；__vcT。"}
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

  console.log("==== admin calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
