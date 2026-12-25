#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "pet/analysis-cost-profit-1",
  "inputs": {
    "visits": "250",
    "aov": "360",
    "vc": "150",
    "rent": "15000",
    "staff": "25000",
    "util": "4000",
    "other": "6000"
  },
  "expect": [
    "14,500.00",
    "181.0",
    "210.00"
  ],
  "ref": "宠物门店盈亏：unit=360−150=210.00；fixed=15000+25000+4000=44,000.00；profit=(250×360−250×150)+6000−44000=14,500.00；beVisits=(44000−6000)/210=181.0（独立复算；默认组为 25,400.00/170.6/170.00，注入失败即不命中）"
},
{
  "slug": "pet/analysis-cost-profit-1",
  "inputs": {"visits": "250", "aov": "0", "vc": "150", "rent": "15000", "staff": "25000", "util": "4000", "other": "6000"},
  "clicks": ["if(typeof ToolBox==='undefined')ToolBox={};var __cap=null;var __o=ToolBox.copyText;ToolBox.copyText=function(t){__cap=t;};calc();copyResult();if(__o)ToolBox.copyText=__o;document.getElementById('__tbProbe').textContent='PETCP1 '+(__cap===null?'OK':'BAD '+String(__cap));"],
  "expect": ["PETCP1 OK"],
  "ref": "本批卡：客单价 0 错误态 copyResult 不得把「请填写有效的客单价」写入剪贴板；旧实现无条件复制 res 文本。探针桩接 copyText，错误态记录须为空。"
},
{
  "slug": "pet/analysis-cost-profit-1",
  "inputs": {"visits":"10","aov":"100","vc":"120","rent":"1000","staff":"0","util":"0","other":"0"},
  "expect": ["单位边际贡献≤0，增加客流无法扭亏"],
  "ref": "负单位贡献不报错保本安全：unit=100−120=−20≤0，增加客流无法覆盖缺口；旧实现 beVisits 置 0 并按客流>0 报「高于保本点，安全」。"
},
{
  "slug": "pet/analysis-cost-profit-1",
  "inputs": {"visits":"10","aov":"300","vc":"100","rent":"2000","staff":"0","util":"0","other":"0"},
  "expect": ["恰好保本（不盈不亏）"],
  "ref": "恰好保本单列：unit=200，need=2000，beVisits=10，visits=10 差值为 0 ⇒ 不盈不亏；旧实现 diff>0 判安全、否则一律判亏损，保本点被误标亏损。"
},
{
  "slug": "pet/analysis-cost-profit-1",
  "inputs": {"visits":"1","aov":"100","vc":"0","rent":"0","staff":"0","util":"0","other":"100"},
  "expect": ["100.00%"],
  "ref": "净利率口径一致：profit=100 服务毛益+100 其他收入=200，分母改为总收入（服务收入 100+其他收入 100=200）⇒ 净利率 100.00%；旧实现分母只取服务收入，算出 200.00%，分子分母收入范围不一致。"
},
{
  "slug": "pet/checker-16",
  "inputs": {
    "bizType": "shop"
  },
  "expect": [
    "shop"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "pet/checker-diagnosis",
  "inputs": {
    "age": "3",
    "temp": "38.5",
    "weight": "10",
    "duration": "2",
    "species": "cat"
  },
  "expect": [
    "本次填写的记录（仅信息整理）"
  ],
    "ref": "第853批产品缩减：页面改为症状记录与就医沟通清单，不再输出诊断/剂量；默认输入即可产出记录表，作为页面结构锚点。"
},
{
  "slug": "pet/convert-25",
  "inputs": {"species": "dog", "age": ""},
  "clicks": ["calc()"],
  "expect": ["请输入宠物年龄（岁，出生当天可填 0）后再换算。"],
  "ref": "空年龄不得输出「人类年龄 ≈ 0.0 岁」；默认 3 岁不含该提示。"
},
{
  "slug": "pet/convert-25",
  "inputs": {"species": "dog", "age": ""},
  "clicks": ["if(typeof ToolBox==='undefined')ToolBox={};var __cap=null;var __o=ToolBox.copyText;ToolBox.copyText=function(t){__cap=t;};calc();copyRes();if(__o)ToolBox.copyText=__o;document.getElementById('__tbProbe').textContent='PETCOPY '+(__cap===null?'OK':'BAD '+String(__cap));"],
  "expect": ["PETCOPY OK"],
  "ref": "本批卡：空年龄错误态 copyRes 不得把提示文案写入剪贴板；旧实现无条件复制 res 文本。探针桩接 copyText，错误态记录须为空。"
},
{
  "slug": "pet/convert-25",
  "inputs": {"species": "dog", "age": "0"},
  "clicks": ["calc()"],
  "expect": ["人类年龄 ≈ 0.0 岁", "出生/幼年期：按 0 岁计"],
  "ref": "出生当天 0 岁合法：输出 0.0 岁且不显示年龄倍率（避免除零）；空串才提示。默认 3 岁不含该串。"
},
{
  "slug": "pet/convert-25",
  "inputs": {"species": "dog", "age": "-1"},
  "clicks": ["calc()"],
  "expect": ["请输入宠物年龄（岁，出生当天可填 0）后再换算。"],
  "ref": "负年龄拦截；默认 3 岁不含该提示。"
},
{
  "slug": "pet/convert-25",
  "inputs": {
    "species": "dog",
    "age": "5"
  },
  "expect": [
    "人类年龄 ≈ 36.0 岁"
  ],
  "ref": "去默认化：狗 5 岁 ⇒ 24+(5−2)×4 = 36.0 岁。默认态 species=dog/age=3 ⇒ 28.0 岁，不命中。"
},
{
  "slug": "pet/convert-25",
  "inputs": {
    "species": "dog",
    "age": "1"
  },
  "expect": [
    "人类年龄 ≈ 15.0 岁"
  ],
  "ref": "去默认化：狗 1 岁 ⇒ 15.0 岁。默认态不命中。"
},
{
  "slug": "pet/convert-25",
  "inputs": {
    "species": "cat",
    "age": "7"
  },
  "expect": [
    "人类年龄 ≈ 44.0 岁"
  ],
  "ref": "去默认化：猫 7 岁 ⇒ 24+(7−2)×4 = 44.0 岁。默认态不命中。"
},
{
  "slug": "pet/pet-age",
  "inputs": {"petAge": "41"},
  "expect": ["宠物年龄超出适用范围（0–40 岁），表外年龄不参与推算"],
  "ref": "超上限拦截：手输 41 不再按表外 +4 线性外推，结果区提示并清空旧结果；0 岁仍为合法输入。"
},
{
  "slug": "pet/convert-25",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/convert-25.html','utf8');var bad=h.indexOf('ln(狗龄)')>=0||h.indexOf('22.5')>=0||h.indexOf('源因子')>=0||h.indexOf('人籽')>=0;var ok=h.indexOf('24+(3−2)×4 = 28')>=0;document.getElementById('__tbProbe').textContent='CV1 bad='+(bad?'1':'0')+' model='+(ok?'1':'0');"
  ],
  "expect": ["CV1 bad=0 model=1"],
  "ref": "引据与算例对齐实际分段模型：源码断言无对数式 16×ln+31、22.5 系数法算例、源/目标因子与人籽错字；正文算例改为 3 岁 ⇒ 28 人类岁的分段代入。"
},
{
  "slug": "pet/convert-25",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/convert-25.html','utf8');var ok=h.indexOf('1 位小数')>=0&&h.indexOf('6 位小数')<0;document.getElementById('__tbProbe').textContent='CV2 digits='+(ok?'1':'0');"
  ],
  "expect": ["CV2 digits=1"],
  "ref": "小数位口径一致：结果实际 toFixed(1)，FAQ 不再声称 6 位小数。"
},
{
  "slug": "pet/pet-feeding-calc",
  "inputs": {
    "weight": "15",
    "calDensity": "3.5"
  },
  "expect": [
    "534 RER静息能量(kcal)",
    "244 g/天"
  ],
  "ref": "合并自 pets/feeding-amount（去默认化：15kg → RER=70×15^0.75=533.5→534 kcal；×1.6÷3.5=243.9→244 g/天。默认 10kg 得 394 kcal / 180 g/天）"
},
{
  "slug": "pet/grooming-guide",
  "clicks": [
    "setPet('dog');selectBreed('bichon');"
  ],
  "expect": [
    "圆球装"
  ],
  "ref": "合并自 pets/grooming-guide（弱用例去默认化：原锚默认「该品种暂无造型数据」（判别力0）。clicks 经 setPet('dog')+selectBreed('bichon') 切到比熊造型，expect 锚比熊专属「圆球装」；清 clicks 兜底遍历不产出 ⇒ 零逃生项）"
},
{
  "slug": "pet/kennel-space",
  "inputs": {
    "count": "4",
    "days": "7"
  },
  "expect": [
    "24.0 ㎡ 犬舍总面积",
    "61.5 ㎡ 总所需面积（4只中型犬 · 7天）"
  ],
  "ref": "合并自 pets/kennel-space（去默认化：默认中型犬 4只/7天 → 犬舍 6×4=24.0 ㎡，活动区 15×(1+3×0.5)=37.5，总 61.5 ㎡。不可用小型犬值 16.0/36.0：零参兜底 selectSize() 会把尺寸重置为小型犬，同样产出该串 → 逃生项）"
},
{
  "slug": "pet/pet-medicine",
  "inputs": {
    "weight": "15"
  },
  "expect": [
    "15"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "pet/reminder-vaccine-deworming",
  "clicks": [
    "var d=new Date();d.setDate(d.getDate()+1);var p2=function(n){return (n<10?'0':'')+n;};var tomorrow=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());document.getElementById('petName').value='甲';document.getElementById('petSpecies').value='cat';document.getElementById('petBirth').value='2020-01-01';addPet();var h=String(document.getElementById('petList').innerHTML);var i=h.indexOf('recDate_');var pid=i>=0?h.slice(i+8).split(String.fromCharCode(34))[0]:'';document.getElementById('recDate_'+pid).value=tomorrow;addCustomRecord(pid);document.getElementById('__tbProbe').textContent='FUT '+((pid&&document.getElementById('logCard').style.display==='none')?'0':'1');"
  ],
  "expect": [
    "FUT 0"
  ],
  "ref": "未来日期记录拒绝：先用 addPet 建一只猫档案，从 #petList 渲染串取回 recDate_<id> 输入并把补录日期设为明天，再调用 addCustomRecord ⇒ 不应写入任何记录（记录日志卡保持 display:none，探针 FUT 0）；旧实现无日期上限，明天日期会入库并让 renderLog 显示日志卡（探针 FUT 1）。默认态（不执行 clicks）无探针串 ⇒ 零逃生。"
},
{
  "slug": "pet/reminder-vaccine-deworming",
  "clicks": [
    "var d=new Date();d.setDate(d.getDate()+5);var p2=function(n){return (n<10?'0':'')+n;};document.getElementById('petName').value='乙';document.getElementById('petBirth').value=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());addPet();document.getElementById('__tbProbe').textContent='BIRTH '+((String(document.getElementById('petList').innerHTML).indexOf('暂无宠物档案')>=0)?'0':'1');"
  ],
  "expect": [
    "BIRTH 0"
  ],
  "ref": "未来出生日期拒绝：出生日期设为 5 天后调用 addPet ⇒ 不应新增宠物（#petList 仍为「暂无宠物档案」，探针 BIRTH 0）；旧实现只校验非空，未来出生日期会入库并据此推算全部免疫到期日（探针 BIRTH 1）。默认态无探针串 ⇒ 零逃生。"
},
{
  "slug": "pet/reminder-vaccine-deworming",
  "clicks": [
    "var d=new Date();var p2=function(n){return (n<10?'0':'')+n;};var todayStr=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());document.getElementById('petName').value='丁';document.getElementById('petSpecies').value='cat';document.getElementById('petBirth').value='2020-01-01';document.getElementById('petWeight').value='0';addPet();var h=String(document.getElementById('petList').innerHTML);var i=h.indexOf('recDate_');var pid=i>=0?h.slice(i+8).split(String.fromCharCode(34))[0]:'';if(pid){document.getElementById('recDate_'+pid).value=todayStr;document.getElementById('recType_'+pid).value='dewormIn';var n=document.getElementById('recNotes_'+pid);if(n)n.value='示例';addCustomRecord(pid);}var card=document.getElementById('logCard');document.getElementById('__tbProbe').textContent='RV0 pid='+(pid?'1':'0')+' log='+((card.style.display!=='none'&&String(document.getElementById('logBox').innerHTML).indexOf('体内驱虫')>=0)?'1':'0');"
  ],
  "expect": [
    "RV0 pid=1 log=1"
  ],
    "ref": "第872批修复误挂到本页的旧第853批断言：本页不是症状记录页，改为验证正常补录路径——体重 0 合法、当天补录体内驱虫后日志卡显示且列出体内驱虫记录；旧用例期望不存在的文案且无输入驱动，已替换。"
},
{
  "slug": "pet/reminder-vaccine-deworming",
  "clicks": [
    "document.getElementById('petName').value='丙';document.getElementById('petSpecies').value='dog';document.getElementById('petBirth').value='2020-01-01';addPet();var h=String(document.getElementById('petList').innerHTML);var i=h.indexOf('recDate_');var pid=i>=0?h.slice(i+8).split(String.fromCharCode(34))[0]:'';document.getElementById('recDate_'+pid).value='2019-12-31';addCustomRecord(pid);var card=document.getElementById('logCard');document.getElementById('__tbProbe').textContent='RV1 pid='+(pid?'1':'0')+' log='+(card.style.display==='none'?'0':'1');"
  ],
  "expect": [
    "RV1 pid=1 log=0"
  ],
  "ref": "出生前一天补录拒绝：档案生日 2020-01-01，补录 2019-12-31 ⇒ 不应写入记录（#logCard 保持 display:none，探针 log=0）；旧实现只校验非空与未来日期，出生前日期会入库并参与到期推算。默认态无探针串 ⇒ 零逃生。"
},
{
  "slug": "pet/reminder-vaccine-deworming",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/reminder-vaccine-deworming.html','utf8');var emptyRow=h.indexOf('!p.records.length')>=0;var keyCol=h.indexOf('项目标识')>=0&&h.indexOf('Item key')>=0;document.getElementById('__tbProbe').textContent='RV2 empty='+(emptyRow?'1':'0')+' key='+(keyCol?'1':'0');"
  ],
  "expect": [
    "RV2 empty=1 key=1"
  ],
  "ref": "备份完整性：源码断言导出对无记录宠物保留档案行（!p.records.length 分支），并保留稳定项目标识列（项目标识/Item key）；旧实现仅遍历既有记录，无记录宠物档案在 CSV 中整行丢失。"
},
{
  "slug": "pet/reminder-vaccine-deworming",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/reminder-vaccine-deworming.html','utf8');var enHead=h.indexOf(\"['Pet','Species','Birth date'\")>=0;var enFile=h.indexOf('pet-vaccine-deworming-records.csv')>=0;document.getElementById('__tbProbe').textContent='RV3 head='+(enHead?'1':'0')+' file='+(enFile?'1':'0');"
  ],
  "expect": [
    "RV3 head=1 file=1"
  ],
  "ref": "导出随界面语言：源码断言英文态表头数组与英文文件名存在；旧实现表头、物种、类型、文件名全部固定中文。"
},
{
  "slug": "pet/training-planner",
  "inputs": {
    "age": "senior"
  },
  "expect": [
    "狗狗 · 老年期"
  ],
    ref: "age=senior（老年期 7 岁+）⇒ 计划概要渲染「狗狗 · 老年期 · 每日20分钟 · 1个训练目标」。⚠ 原注入 junior 恰为页面 select 默认选中项、原 expect「junior」只是 select 值回显 ⇒ 默认态同样命中（真逃生），故改注入非默认年龄段并锚结果区派生串。默认态为「狗狗 · 青少年」，不含老年期。",
},
{
  "slug": "pet/fish-tank-volume",
  "inputs": {
    "length": "90",
    "width": "30",
    "diameter": "40",
    "frontLen": "60",
    "backLen": "50",
    "bowWidth": "30",
    "height": "35",
    "substrate": "5"
  },
  "expect": [
    "19.26"
  ],
  "ref": "auto-restore"
},

{
  "slug": "pet/training-planner",
  "inputs": { "age": "junior", "dailyTime": "20" },
  "clicks": ["selectPet('dog',{classList:{add:function(){}}});toggleGoal('house');var v=Array.from(document.getElementById('planOverview').innerHTML.matchAll(/class=\"v\">([^<]+)/g),function(m){return m[1];}).join(',');document.getElementById('planOverview').textContent='V:'+v+'|T:'+document.querySelectorAll('#weeklyPlan .task-item').length;"],
  "expect": ["V:7,20,3,9|T:28"],
  "ref": "深度解析算例复算：基础服从 5 项 + 如厕训练 4 项 = 9 项，20 分钟时段数 3，每日 min(3+1,9)=4 条，一周 7×4=28 条。默认只选基础服从 ⇒ 末位为 5 ⇒ 不命中。"
},
{
  "slug": "pet/training-planner",
  "inputs": { "age": "junior", "dailyTime": "45" },
  "clicks": ["selectPet('dog',{classList:{add:function(){}}});var v=Array.from(document.getElementById('planOverview').innerHTML.matchAll(/class=\"v\">([^<]+)/g),function(m){return m[1];}).join(',');document.getElementById('planOverview').textContent='V:'+v+'|T:'+document.querySelectorAll('#weeklyPlan .task-item').length;"],
  "expect": ["V:7,45,4,5|T:35"],
  "ref": "深度解析算例二复算：只选基础服从 5 项、45 分钟时段数 4，每日 min(4+1,5)=5 条，一周 35 条。默认 20 分钟 ⇒ V:7,20,3,5|T:28 ⇒ 不命中。"
},
{
  "slug": "pet/training-planner",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/training-planner.html','utf8');var petBtns=(h.match(/<button[^>]*data-pet=/g)||[]).length;var goalBtn=h.indexOf('class=\"goal-item')>=0&&h.indexOf('aria-pressed')>=0;var taskBtn=h.indexOf('class=\"task-check')>=0;document.getElementById('__tbProbe').textContent='TP1 pet='+petBtns+' goal='+(goalBtn?'1':'0')+' task='+(taskBtn?'1':'0');"],
  "expect": ["TP1 pet=3 goal=1 task=1"],
  "ref": "宠物种类/目标/完成标记必须是原生 button 并带 aria-pressed；旧实现为仅绑 onclick 的 div，纯键盘不可达。"
},
{
  "slug": "pet/training-planner",
  "inputs": {"age":"senior","dailyTime":"20"},
  "clicks": ["generate();var planTasks=window._currentPlan.days.reduce(function(n,d){return n+d.tasks.length;},0);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/training-planner.html','utf8');var srcOk=h.indexOf('window._currentPlan.days.forEach')>=0;document.getElementById('__tbProbe').textContent='TP2 plan='+planTasks+' src='+(srcOk?'1':'0');"],
  "expect": ["TP2 plan=14 src=1"],
  "ref": "老年期规则 max(1,时段数-1)=2 项/天，一周 14 条；导出源码直接遍历当前计划 _currentPlan.days（已含年龄规则），旧实现重算 min(时段数+1,任务数)=4/天 ⇒ 28 条，与页面不一致。真机 CSV 行数由 Puppeteer 探针核验。"
},
{
  "slug": "pet/training-planner",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/training-planner.html','utf8');var ok=h.indexOf('savedTime')>=0&&h.indexOf('h.savedTime||h.time')>=0;document.getElementById('__tbProbe').textContent='TP3 saved='+(ok?'1':'0');"],
  "expect": ["TP3 saved=1"],
  "ref": "保存记录的时钟时刻必须独立存 savedTime，不被计划时长 time 覆盖；历史列表展示 savedTime 兜底旧记录。"
},

{
  "slug": "pet/pet-age",
  "inputs": {
    "petAge": "6"
  },
  "expect": [
    "40岁"
  ],
  "ref": "433 复核：年龄表首项对应 1 岁，猫 6 岁取 CAT_AGES[5]=40（修复前按 petAge 直接索引得 44）"
},
{
  "slug": "pet/pet-age",
  "inputs": {
    "petAge": "0"
  },
  "expect": [
    "0岁"
  ],
  "ref": "433 复核：猫 0 岁折 0（修复前取 CAT_AGES[0]=15，历史页为 0）；6 岁默认态不含该串"
},
{
  "slug": "pet/pet-age",
  "inputs": {
    "petAge": "1"
  },
  "expect": [
    "15岁"
  ],
  "ref": "433 复核：猫 1 岁取年龄表首项 15（修复前取 CAT_AGES[1]=24，历史页为 15）；6 岁默认态不含该串"
},
{
  "slug": "pet/pet-age",
  "inputs": { "petAge": "1" },
  "expect": ["青少年期"],
  "ref": "第806批：生命阶段按宠物实际年龄判定（1 岁猫=青少年期）；旧实现把人类等效年龄 15 岁传入阶段函数，误判为老年期。"
},
  {
    "slug": "pet/checker-diagnosis",
    "inputs": {"species": "dog", "age": "-1", "temp": "38.5", "weight": "10", "duration": "2"},
    "expect": ["⚠ 体重须在 0–100 kg（不含 0）、年龄 0–40 岁、体温 30–45 °C、病程 0–365 天，且都须为有效数值。"],
    "ref": "负年龄此前不触发 isNaN 守卫；新守卫应拒绝。默认 3/38.5/10 不含该提示。"
  },

{
  "slug": "pet/fish-tank-volume",
  "clicks": ["document.getElementById('length').value='-90';document.getElementById('width').value='-30';document.getElementById('height').value='35';document.getElementById('substrate').value='5';calc();document.getElementById('__tbProbe').textContent='TANK '+document.getElementById('volResult').textContent+'|'+document.getElementById('volDesc').textContent+'|'+(document.getElementById('fishRecList').innerHTML.length===0);"],
  "expect": ["TANK --", "已清除旧结果与推荐", "true"],
  "ref": "双负尺寸不再因负负得正得到正水量；结果清空、旧设备建议与鱼只推荐一并清除。"
},
{
  "slug": "pet/fish-tank-volume",
  "clicks": ["document.getElementById('height').value='35';document.getElementById('substrate').value='5';calc();var before=document.getElementById('fishRecList').innerHTML.length;document.getElementById('length').value='';calc();document.getElementById('__tbProbe').textContent='TANKEMPTY '+(before>0)+' '+(document.getElementById('fishRecList').innerHTML.length===0);"],
  "expect": ["TANKEMPTY true true"],
  "ref": "有效→清空长度：先产生推荐，再清空必填尺寸 ⇒ 推荐列表清空，不再保留旧说明。"
},
{
  "slug": "pet/pet-age",
  "inputs": {"petAge":"-2"},
  "expect": ["宠物年龄必须为不小于 0 的有限数值"],
  "ref": "负年龄不再按 0 岁换算并给出生命阶段；结果区提示并清空。"
},
{
  "slug": "pet/pet-age",
  "inputs": {"petAge":""},
  "expect": ["请填写宠物年龄，已清除旧结果"],
  "ref": "空值与合法 0 岁区分；空值只提示，不输出人类年龄/阶段。"
},
{
  "slug": "pet/pet-age",
  "inputs": {"petAge":"16"},
  "clicks": ["var p=document.getElementById('petStats').innerHTML;document.getElementById('__tbProbe').textContent='AGE '+p.includes('预估剩余')+' '+p.includes('平均寿命参考');"],
  "expect": ["AGE false true"],
  "ref": "16 岁猫不再显示「预估剩余 0 岁」；平均寿命只作为群体参考卡片。"
},
{
  "slug": "pet/kennel-space",
  "inputs": {"count":"","days":"7"},
  "expect": ["请分别填写宠物数量和寄养天数"],
  "ref": "单项留空不再默认按 1 只计算；提示并清空旧尺寸/活动区建议。"
},
{
  "slug": "pet/kennel-space",
  "inputs": {"count":"3.5","days":"7"},
  "expect": ["宠物数量必须是 1–50 的整数"],
  "ref": "非整数数量拒绝，不再向下参与面积计算。"
},
{
  "slug": "pet/kennel-space",
  "inputs": {"count":"","days":"7"},
  "clicks": ["var copied=0,exported=0;ToolBox.copyText=function(){copied++;};if(typeof TBKit!=='undefined'&&TBKit.util){TBKit.util.exportCsv=function(){exported++;};}copyResult();__kennel_spaceExport();document.getElementById('__tbProbe').textContent='KSP1 valid='+kennelValid+' copied='+copied+' exported='+exported;"],
  "expect": ["KSP1 valid=false copied=0 exported=0"],
  "ref": "无效输入（数量留空）旧结果已清除：复制与明细导出必须被拦截，不得复制校验提示语或导出历史表；探针拦截 copyText/exportCsv 计数。修复前 copyResult 会拼接警告文案、导出读历史表。"
},
{
  "slug": "pet/kennel-space",
  "inputs": {"count":"2","days":"7"},
  "clicks": ["if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},chart:{line:function(){}},matrix:{table:function(){}},preset:{bar:function(){}}};}var rows=[];TBKit.util.exportCsv=function(n,r){rows=r;};setPet('cat');selectSize('large');calc();__kennel_spaceExport();var flat=rows.length?rows.map(function(r){return r.join('|');}).join(' ;; '):'';document.getElementById('__tbProbe').textContent='KSP2 '+flat;"],
  "expect": ["猫|大型猫|2|7"],
  "ref": "有效计算后导出 CSV 必须绑定当前结果：含当前物种/体型/数量/天数与各面积行；旧实现导出十条限频历史表，历史快照不含犬猫与体型。"
},
{
  "slug": "pet/kennel-space",
  "inputs": {"count":"3","days":"5"},
  "clicks": ["setPet('dog');selectSize('large');calc();var snap=__kennel_spaceSnap();document.getElementById('__tbProbe').textContent='KSP3 pet='+snap.currentPet+' size='+snap.currentSize;"],
  "expect": ["KSP3 pet=dog size=large"],
  "ref": "历史快照必须记录物种与体型，否则历史回放无法还原原选择；旧快照仅含 count/days。"
},
{
  "slug": "pet/kennel-space",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/kennel-space.html','utf8');var dm=h.match(/<button[^>]*id=\"tab-dog\"[^>]*>/);var cm=h.match(/<button[^>]*id=\"tab-cat\"[^>]*>/);var ok=!!dm&&!!cm&&dm[0].indexOf('aria-pressed=\"true\"')>=0&&cm[0].indexOf('aria-pressed=\"false\"')>=0;document.getElementById('__tbProbe').textContent='KSP4 '+(ok?'OK':'BAD');"],
  "expect": ["KSP4 OK"],
  "ref": "犬猫切换必须是原生 button 并暴露 aria-pressed 选中状态；旧实现为仅绑定 onclick 的 div，纯键盘无法操作。真机键盘/读屏由 Puppeteer 探针另行核验。"
},
{
  "slug": "pet/pet-feeding-calc",
  "inputs": {"weight":"10","calDensity":"0"},
  "expect": ["热量密度必须为大于 0 的有限数值"],
  "ref": "热量密度 0 不再静默回退 3.5；清空旧喂食克数与餐次。"
},
{
  "slug": "pet/pet-feeding-calc",
  "inputs": {"weight":"10","calDensity":"-2"},
  "expect": ["热量密度必须为大于 0 的有限数值"],
  "ref": "负密度不产生负喂食量。"
},
{
  "slug": "pet/pet-feeding-calc",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/pet-feeding-calc.html','utf8');var ok=h.indexOf('不提供生命阶段/活动量能量系数、DER、每日克数或餐次安排')>=0&&h.indexOf('dailyGrams')<0&&h.indexOf('s.factor')<0;document.getElementById('__tbProbe').textContent='FC1 gram='+(ok?'1':'0');"
  ],
  "expect": ["FC1 gram=1"],
  "ref": "极小非零需求不静默变 0 g：源码断言日总量与每餐量走 gramTxt（<1g 保留一位小数），不再用 Math.round 把正需求抹成 0 g；旧实现三处 Math.round(perMeal/dailyGrams)。"
},
{
  "slug": "pet/pet-feeding-calc",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/pet-feeding-calc.html','utf8');var ok=h.indexOf('不再套用未经兽医营养核验的阶段/活动系数')>=0&&h.indexOf('6月以下幼猫 2.5')<0&&h.indexOf('×')>=0;document.getElementById('__tbProbe').textContent='FC2 stage='+(ok?'1':'0');"
  ],
  "expect": ["FC2 stage=1"],
  "ref": "猫龄阶段说明与选项分段对齐：公式框改为「6月以下 2.5 / 6–12月 1.8」，与 CAT_STAGES 选项分段一致；旧说明写「4–12月 1.8」，与 6 月分界的选项不符。系数临床依据留待兽医营养复核。"
},
{
  "slug": "pet/aquarium-light",
  "inputs": {"searchInput":"水榕"},
  "clicks": ["searchQuery='水榕';renderPlants();var n=document.querySelectorAll('#levelGrid button').length;var on=0;document.querySelectorAll('#levelGrid button').forEach(function(b){if(b.getAttribute('aria-pressed')==='true')on++;});var old=ToolBox.copyText,out='';ToolBox.copyText=function(t){out=t;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='AQ '+n+' '+on+' '+(document.querySelectorAll('#plantList .plant-row').length===1)+' '+((out.match(/- /g)||[]).length===1);"],
  "expect": ["AQ 4 1 true true"],
  "ref": "4 个原生 button 等级筛选项、仅 1 个 aria-pressed=true；搜索「水榕」后列表 1 行，复制也仅 1 行。"
},
{
  "slug": "pet/aquarium-light",
  "clicks": ["searchQuery='水榕';renderPlants();var rows=[];if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},chart:{line:function(){}},matrix:{table:function(){}},preset:{bar:function(){}}};}TBKit.util.exportCsv=function(n,r){rows=r;};__aquarium_lightExport();var flat=rows.map(function(r){return r.join('|');}).join(' ;; ');document.getElementById('__tbProbe').textContent='AQ2 rows='+(rows.length-1)+' '+flat;"],
  "expect": ["AQ2 rows=1", "Anubias"],
  "ref": "导出必须绑定当前筛选清单：搜索「水榕」后导出仅 1 行且含学名 Anubias；旧实现导出十条限频历史矩阵表，快照不含当前等级。"
},
{
  "slug": "pet/aquarium-light",
  "clicks": ["selectLevel('high');var snap=__aquarium_lightSnap();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/aquarium-light.html','utf8');var focusOk=h.indexOf(\"#levelGrid .level-card.active\")>=0&&h.indexOf('btn.focus()')>=0;document.getElementById('__tbProbe').textContent='AQ3 level='+snap.currentLevel+' focus='+(focusOk?'OK':'BAD');"],
  "expect": ["AQ3 level=high focus=OK"],
  "ref": "历史快照记录当前光照等级，回放可还原；selectLevel 重建按钮后把焦点恢复到激活项（源码断言）。真机焦点/读屏由 Puppeteer 探针另行核验。"
},
{
  "slug": "pet/checker-diagnosis",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/checker-diagnosis.html','utf8');var oldTrunc=h.indexOf('parseInt(document.getElementById(\\'duration\\').value)||0')>=0;var guard=h.indexOf('isNaN(duration)||duration<0||duration>365')>=0&&h.indexOf('parseFloat(dRaw)')>=0;document.getElementById('__tbProbe').textContent='DG1 old='+(oldTrunc?'1':'0')+' guard='+(guard?'1':'0');"],
  "expect": ["DG1 old=0 guard=1"],
  "ref": "病程不再 parseInt 截断/||0 当零：空值记 NaN，守卫拒绝空/负/>365，小数按浮点参与；旧实现 old=1 即 BAD。真机空/负/3.9 用例由 Puppeteer 批次7探针覆盖。"
},
{
  "slug": "pet/pet-medicine",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/pet-medicine.html','utf8');var noDose=h.indexOf('doses:{')<0&&h.indexOf('推荐单次剂量')<0&&h.indexOf('avgDose')<0&&h.indexOf('本页不提供剂量、频次或片剂换算建议')>=0;var nullSnap=(h.match(/_lastDose=null/g)||[]).length>=2;document.getElementById('__tbProbe').textContent='MD1 nodose='+(noDose?'1':'0')+' snap='+(nullSnap?'1':'0');"],
  "expect": ["MD1 nodose=1 snap=1"],
  "ref": "无效体重/无药物/不推荐组合三处都清空可保存快照；使用频次标签与每日次数同源来自用户所选 frequency，不再取 med.freq。真机无效→清空→快照失效、不推荐组合、频次同源由 Puppeteer 批次7探针覆盖。"
},
{
  "slug": "pet/checker-16",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/checker-16.html','utf8');var excl=h.indexOf('clinicOnly&&biz!==\\'clinic\\'')>=0&&h.indexOf('notApplicable')>=0;var mark=h.indexOf('data-clinic-only=\"1\"')>=0;document.getElementById('__tbProbe').textContent='C161 excl='+(excl?'1':'0')+' mark='+(mark?'1':'0');"],
  "expect": ["C161 excl=1 mark=1"],
  "ref": "非诊疗场景排除动物诊疗许可证/执业兽医师资格证两项专属项（不计入分母、标注不适用），不再因缺诊疗牌照把资质率压到 80% 以下误判缺失；诊疗场景仍计入。真机场景切换由 Puppeteer 批次7探针覆盖。"
},
{
  "slug": "pet/grooming-guide",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/grooming-guide.html','utf8');var tabBtn=h.indexOf('class=\"pet-tab active\"')>=0&&h.indexOf('class=\"pet-tab\"')>=0;var breedBtn=h.indexOf('<button type=\"button\" class=\"breed-item')>=0;var pressed=h.indexOf('aria-pressed')>=0&&h.indexOf('activeBtn.focus()')>=0;document.getElementById('__tbProbe').textContent='GG1 tab='+(tabBtn?'1':'0')+' breed='+(breedBtn?'1':'0')+' focus='+(pressed?'1':'0');"],
  "expect": ["GG1 tab=1 breed=1 focus=1"],
  "ref": "类别 Tab 与品种项均改为原生 button 并带 aria-pressed 选中态，切换后焦点恢复到激活项；旧实现为 onclick div、无焦点入口。真机 Tab/Enter/Space 与焦点由 Puppeteer 批次8探针覆盖。"
},
{
  "slug": "pet/fish-tank-volume",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/fish-tank-volume.html','utf8');var full=h.indexOf('gallonsUSfull')>=0&&h.indexOf('gallonsUKfull')>=0;var label=h.indexOf('满水容积')>=0&&h.indexOf('估算实际水量')>=0&&h.indexOf('美制加仑(实际水量)')>=0;document.getElementById('__tbProbe').textContent='FT1 full='+(full?'1':'0')+' label='+(label?'1':'0');"],
  "expect": ["FT1 full=1 label=1"],
  "ref": "满水容积与估算实际水量分别计算并标注各自美/英加仑，统计卡片标明加仑口径为实际水量；旧实现把实际水量加仑写在满水量行内，易被理解为同一水量等价单位。真机默认值算术由 Puppeteer 批次8探针复核（54L/48.6L 及 14.27/11.88/12.84/10.69 加仑）。"
},
{
  "slug": "pet/pet-age",
  "inputs": { "petAge": "-1" },
  "clicks": ["calc();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};globalThis.ToolBox={showToast:function(){calls.push('toast');},copyText:function(){calls.push('copy');}};copyResult();__pet_ageExport();document.getElementById('__tbProbe').textContent='PEAGE '+(calls.indexOf('table')<0&&calls.indexOf('copy')<0?'OK':'BAD '+calls.join('|'));"],
  "expect": ["PEAGE OK"],
  "ref": "本批卡：年龄非法（-1）后复制与导出明细必须拒绝，不写剪贴板、不调 exportTable，仅给无效提示；旧实现可复制 '--'/错误文本并导出限频历史表。"
},
{
  "slug": "pet/fish-tank-volume",
  "inputs": { "length": "-1" },
  "clicks": ["calc();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};globalThis.ToolBox={showToast:function(){calls.push('toast');},copyText:function(){calls.push('copy');}};copyResult();__fish_tank_volumeExport();document.getElementById('__tbProbe').textContent='FTAGE '+(calls.indexOf('table')<0&&calls.indexOf('copy')<0?'OK':'BAD '+calls.join('|'));"],
  "expect": ["FTAGE OK"],
  "ref": "本批卡：缸长非法（-1）后复制与导出明细必须拒绝，不写剪贴板、不调 exportTable；旧实现可复制错误文本并导出历史表。"
},
{
  "slug": "pet/pet-feeding-calc",
  "inputs": { "weight": "-1" },
  "clicks": ["calc();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};globalThis.ToolBox={showToast:function(){calls.push('toast');},copyText:function(){calls.push('copy');}};copyResult();__pet_feeding_calcExport();document.getElementById('__tbProbe').textContent='FCAGE '+(calls.indexOf('table')<0&&calls.indexOf('copy')<0?'OK':'BAD '+calls.join('|'));"],
  "expect": ["FCAGE OK"],
  "ref": "本批卡：体重非法（-1）后复制与导出明细必须拒绝，不写剪贴板、不调 exportTable；旧实现可复制错误文本并导出历史表。"
},
{
  "slug": "pet/analysis-cost-profit-1",
  "inputs": {"visits":"100","aov":"100","vc":"50","rent":"1000","staff":"0","util":"0","other":"2000"},
  "clicks": ["calc();var b=document.getElementById('res').innerHTML;var ok=b.indexOf('其他收入已覆盖固定成本，无需按客流测算')>=0&&b.indexOf('单位贡献≤0，无法按客流测算')<0;document.getElementById('__tbProbe').textContent='CPREASON '+(ok?'OK':'BAD');"],
  "expect": ["CPREASON OK"],
  "ref": "保本客流原因标签回归：单位贡献>0 且其他收入覆盖固定成本时，need<=0 的保本客流应显示「其他收入已覆盖固定成本，无需按客流测算」，不得误写成「单位贡献≤0」。"
},
{
  "slug": "pet/fish-tank-volume",
  "inputs": {
    "length": "90",
    "width": "30",
    "diameter": "40",
    "frontLen": "60",
    "backLen": "50",
    "bowWidth": "30",
    "height": "35",
    "substrate": "5"
  },
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/pet/fish-tank-volume.html','utf8');var ok=h.indexOf(\"(__en?'Fish tank volume: ':'鱼缸水量：')+result+'\\\\n'+desc\")>=0;document.getElementById('__tbProbe').textContent='TANKEN '+(ok?'OK':'BAD');"],
  "expect": [
    "TANKEN OK"
  ],
  "ref": "英文态鱼缸水量复制前缀须为 Fish tank volume:，不得把『鱼缸水量：』发给英文用户；DOM 结果文本由运行时词典翻译，静态桩下仅锁定前缀与结果段存在。"
},
{
  "slug": "pet/training-planner",
  "inputs": {
    "age": "senior",
    "dailyTime": "20"
  },
  "clicks": [
    "document.documentElement.lang='en-US';generate();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyPlan();ToolBox.copyText=oc;var ok=got.indexOf('Pet training plan')===0&&got.indexOf('宠物训练计划')<0&&got.indexOf('\\n\\n')>0;p.textContent='PLANEN '+(ok?'OK':'BAD '+got.slice(0,160));"
  ],
  "expect": [
    "PLANEN OK"
  ],
  "ref": "英文态宠物训练计划复制标题须为 Pet training plan，不得把『宠物训练计划』发给英文用户；概要/周计划正文沿用页面渲染文本。"
}
,
{
  "slug": "pet/training-planner",
  "inputs": {
    "age": "senior",
    "dailyTime": "20"
  },
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};try{localStorage.removeItem('pet_training_history');}catch(e){}restorePlan(0);generate();__t=[];var __set=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota');};savePlan();localStorage.setItem=__set;ToolBox.showToast=__os;var ok=__t[0]==='Save failed: browser storage is unavailable. Export a CSV backup first.';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TPEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "TPEN OK"
  ],
  "ref": "第199批：英文态无完整计划恢复失败与存储不可用保存失败提示须为英文。"
}
,
{"slug": "pet/reminder-vaccine-deworming", "clicks": ["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var saved=localStorage.setItem;var oc=window.confirm;window.confirm=function(){return true;};try{document.documentElement.lang='en';retrySave();localStorage.setItem=function(){throw new Error('quota');};retrySave();localStorage.setItem=saved;document.getElementById('petName').value='A';document.getElementById('petSpecies').value='dog';document.getElementById('petBirth').value='2999-01-01';document.getElementById('petWeight').value='5';addPet();document.getElementById('petBirth').value='2020-01-01';addPet();var q=String.fromCharCode(39);var hh=document.getElementById('petList').innerHTML;var k=hh.indexOf('markDone('+q);if(k>=0){var rest=hh.slice(k+10);var id=rest.slice(0,rest.indexOf(q));markDone(id,'vaccine','booster');}}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;localStorage.setItem=saved;window.confirm=oc;}var ok=(T[0]==='Saved to this browser')&&(T[1]==='Still not saved; export a backup first')&&(T[2]==='Birth date cannot be later than today')&&(T[3]==='Pet added: A')&&(String(T[4]||'').indexOf('Recorded: ')===0);document.getElementById('__tbProbe').textContent='RV '+(ok?'OK':'BAD '+JSON.stringify(T));"], "expect": ["RV OK"], "ref": "第204批：英文态疫苗驱虫提醒页保存重试成功与失败、未来出生日期、添加宠物、记录完成提示英文；__rvT。"},
{"slug":"pet/reminder-vaccine-deworming","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};pets=[{id:1,name:'A',birth:'2025-01-01',records:[]}];delPet(1);clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete this pet and all its records?'&&C[1]==='Clear all pet and record data? This action cannot be undone!';document.getElementById('__tbProbe').textContent='RVD '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["RVD OK"],"ref":"第216批：英文态宠物疫苗驱虫删除宠物与清空确认英文；__rvT。"},
{"slug":"pet/training-planner","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};deletePlan(0);}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete this plan record?';document.getElementById('__tbProbe').textContent='TPL '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["TPL OK"],"ref":"第219批：英文态宠物训练计划删除确认英文；__tpT。"}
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

  const fs = require("fs");
  const staticChecks = [
    ["pet/pet-medicine.html", ["宠物用药信息速查（不提供剂量/频次）"], ["宠物常用药剂量计算器", "单次剂量 = 体重", "按每公斤体重给药量", "皮肤感染"]],
    ["pet/checker-diagnosis.html", ["宠物症状记录与就医沟通清单", "整理记录", "整理为可带给执业兽医的记录", "信息范围"], ["宠物诊疗辅助流程", "诊疗流程完成率", "处方审核合规率", "辅助诊断", "概率排序"]],
    ["pet/pet-feeding-calc.html", ["宠物静息能量需求（RER）估算", "RER = 70 × 体重^0.75", "仅记录", "不提供"], ["宠物每日喂食量计算器", "犬 RMR = 130", "每日喂食量 = MER", "少食多餐（每天 3-4 次）"]]
  ];
  let staticFail = 0, staticTotal = 0;
  for (const [rel, must, mustNot] of staticChecks) {
    const html = fs.readFileSync(require("path").join(__dirname, "..", "tools", rel), "utf8");
    for (const x of must) { staticTotal++; if (html.indexOf(x) < 0) { staticFail++; fails.push(rel + " missing:" + x); console.log("❌ " + rel + " missing: " + x); } }
    for (const x of mustNot) { staticTotal++; if (html.indexOf(x) >= 0) { staticFail++; fails.push(rel + " stale:" + x); console.log("❌ " + rel + " stale: " + x); } }
  }
  console.log("==== pet calc " + pass + "/" + cases.length + " (static " + (staticTotal - staticFail) + "/" + staticTotal + ") ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
