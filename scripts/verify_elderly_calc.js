#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "elderly/aid-height",
  "inputs": {
    "height": "170",
    "shoe": "2"
  },
  "expect": [
    "172.0"
  ],
  "ref": "身高170+鞋跟2=有效身高172.0；单手杖 round(172×0.46)=79 cm。独立复算 172.0 锚定有效身高派生量。"
},
{
  "slug": "elderly/aid-height",
  "clicks": ["var h=document.getElementById('height'),s=document.getElementById('shoe'),g=document.getElementById('grid'),st=document.getElementById('stage'),m=document.getElementById('methodList'),r=document.getElementById('result');function isErr(){var t=r.innerHTML||'';return t.indexOf('120–210')>=0||t.indexOf('鞋跟高度须在')>=0;}h.value='165';s.value='2';calc();var okBefore=(g.innerHTML!==''&&st.innerHTML!=='');h.value='248';s.value='2';calc();var hErr=isErr()&&r.innerHTML.indexOf('120')>=0&&g.innerHTML===''&&st.innerHTML===''&&m.innerHTML===''&&r.innerHTML.indexOf('185')<0;h.value='170';s.value='20';calc();var sErr=isErr()&&r.innerHTML.indexOf('0–10')>=0&&g.innerHTML==='';var bounds=true;[[120,0],[210,10],[119,0],[211,10],[170,-1],[170,11]].forEach(function(c){h.value=String(c[0]);s.value=String(c[1]);calc();var expectOk=(c[0]>=120&&c[0]<=210&&c[1]>=0&&c[1]<=10);if(expectOk===isErr())bounds=false;});h.value='170';s.value='2';calc();var okAfter=!isErr()&&r.innerHTML.indexOf('172.0')>=0&&g.innerHTML!=='';document.getElementById('__tbProbe').textContent='AIDHT '+(okBefore&&hErr&&sErr&&bounds&&okAfter?'OK':'BAD');"],
  "expect": ["AIDHT OK"],
  "ref": "范围校验+错误清旧结果：身高限 120–210、鞋跟 0–10；248 越界与鞋跟 20 越界必须报错，且网格/人形/方法清单同步清空、不留旧手杖高度；120/210/0/10 边界合法、119/211/-1/11 拦截；修复后回到合法输入可重新出结果。旧版仅判 <100、越界仍出有效身高与旧结果。"
},
{
  "slug": "elderly/assessor-35",
  "inputs": {
    "age": "113"
  },
  "clicks": ["for(var i=1;i<=10;i++){document.getElementById('a'+i).value=(i===2||i===3?5:10);}document.getElementById('a8').value=15;document.getElementById('a9').value=15;document.getElementById('cog').value='0';calc();"],
  "expect": [ "113 岁", "无依赖" ],
  "ref": "第759批：显式选满 10 项 ADL（满分 100）+ 认知正常 + 年龄 113 → 无依赖并回显 113 岁；未选 ADL 时不再自动出结论。"
},
{
  "slug": "elderly/assessor-36",
  "inputs": {
    "s1": "1", "s2": "0", "s3": "0", "s4": "0"
  },
  "expect": [
    "关注"
  ],
  "ref": "auto-restore"
},
{
  "slug": "elderly/assessor-37",
  "inputs": {
    "q1": "4", "q2": "5", "q3": "5", "q4": "5", "q5": "5"
  },
  "expect": [
    "均值4.80"
  ],
  "ref": "auto-restore"
},
{
  "slug": "elderly/assessor-risk-1",
  "inputs": {
    "e1": "2", "e2": "0", "e3": "0", "e4": "0", "e5": "0", "e6": "0", "e7": "0", "e8": "0"
  },
  "expect": [
    "加装夜灯和感应灯"
  ],
  "ref": "auto-restore"
},
{
  "slug": "elderly/bp-trend",
  "inputs": {
    "logPeriod": "上午"
  },
  "expect": [
    "上午"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "elderly/eldercare-level",
  "inputs": {},
  "checks": [
    "2"
  ],
  "expect": [
    "需高频照护，建议专业护理人员介入并评估康复计划。"
  ],
  "ref": "checks 注入：本页 7 个 radio 组（name=a0..a6，每题 0/1/2，HTML 默认选中第一项即 0 分）经 `document.querySelector('input[name=aN]:checked').value` 读数；harness 的 querySelector(':checked') 桩只认 `checks`（querySelectorAll 那条才认 radios），且把首个值返回给所有组 ⇒ 声明 checks:[\"2\"] 等价「7 题全选最重档」，独立复算 score=7×2=14 ≥10 ⇒ 三级（重度）+ 该照护建议。旧锚「1.」是题号列表字面量 ⇒ 判别力 0。清 checks 后落到默认 0 分项、score=0 ⇒ 一级（轻度）不产出该句 ⇒ 零逃生项。"
},
{
  "slug": "elderly/eldercare-level",
  "clicks": ["(function(){calc();var res0=document.getElementById('result').innerHTML;var prompt0=res0.indexOf('请先完成全部 7 项作答')>=0;var noLevel=res0.indexOf('三级')<0&&res0.indexOf('二级')<0&&res0.indexOf('一级')<0;var copied=false;var orig=ToolBox.copyText;ToolBox.copyText=function(){copied=true;};copyResult();ToolBox.copyText=orig;document.getElementById('__tbProbe').textContent='ELTC '+(prompt0&&noLevel&&!copied?'OK':'BAD');})();"],
  "expect": ["ELTC OK"],
  "ref": "无预选默认答案：加载不自动出结论；未答完调 calc 只给「请先完成全部 7 项作答」提示，不渲染任何等级；复制在未答完时被阻断，不调 copyText。旧版 7 组 radio 默认选中 0 分、首屏自动算出一级结论，复制可直接拷走空结果。"
},
{
  "slug": "elderly/fall-risk",
  "inputs": {},
  "clicks": [
    "getScore=function(){return 3;};renderAdvice();"
  ],
  "expect": [
    "卫生间、厨房铺设防滑地垫，保持地面干燥"
  ],
  "ref": "（2026-09-24 曾记为「getScore 走 input[name=..]:checked 属性选择器 ⇒ 结构性不可注入」，本批次推翻）getScore 是顶层函数声明，在页面作用域里可整体替换；覆写后直接调 renderAdvice() 即可让全部 12 条条件项入列，命中 e1 分支专属串。默认态 getScore 返回 null ⇒ items 为空，只 push「继续保持良好的居家与生活习惯」，不含该串。旧锚「行走时是否需要借助辅助器具或他人搀扶」是静态题干、默认态必命中，判别力 0，已弃。"
},
{
  "slug": "elderly/fall-risk",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/elderly/fall-risk.html','utf8');var noOld=h.indexOf('Morse 评分')<0&&h.indexOf('Morse 2009')<0&&h.indexOf('>45 高危')<0&&h.indexOf('条目加权求和')<0;var hasNew=h.indexOf('本页自建问卷')>=0&&h.indexOf('风险占比 &lt;25% / &lt;50% / &lt;75% / ≥75%')>=0&&h.indexOf('12 题选项分值累加')>=0;document.getElementById('__tbProbe').textContent='FR1287 '+(noOld&&hasNew?'OK':'BAD');"],
  "expect": ["FR1287 OK"],
  "ref": "12-L8 引据表模板串味：页面实为 12 题自建问卷（环境6+身体6）、满分 25、按风险占比 <25%/<50%/<75% 分低/中/高/极高，引据表却错挂 Morse 2009「>45 高危」（0-25 分体系永不可达、分级名也不属 Morse 口径）。本批删虚假 Morse 引用、改标真实自建口径。源码形态哨兵：旧版四项 Morse 串任一出现即红；修复版须同时含三个新口径串。默认态不产生该哨兵（仅在 clicks 读源码后出现），零逃生。"
},
{
  "slug": "elderly/fall-risk",
  "clicks": ["(function(){getScore=function(){return 0;};calcRisk();var beforeRes=document.getElementById('resultBox').innerHTML!=='';var beforeAdv=document.getElementById('adviceBox').innerHTML!=='';resetAll();var cleared=document.getElementById('resultBox').innerHTML===''&&document.getElementById('adviceBox').innerHTML===''&&document.getElementById('statGrid').innerHTML===''&&document.getElementById('fallChart').innerHTML===''&&document.getElementById('fallTbl').innerHTML==='';getScore=function(){return null;};var blocked=false;var origCopy=ToolBox.copyText;ToolBox.copyText=function(){blocked=true;};exportPlan();ToolBox.copyText=origCopy;document.getElementById('__tbProbe').textContent='FALL '+(beforeRes&&beforeAdv&&cleared&&!blocked?'OK':'BAD');})();"],
  "expect": ["FALL OK"],
  "ref": "重置必须同时清除结果、改善清单、统计卡、图表(fallChart)与明细(fallTbl)；答题不完整时导出/复制被阻断，不得调用 copyText 复制旧清单。旧版重置只清结果/清单/统计，图表与维度明细残留；复制在未答完时回退 calcRisk 仍复制旧项。"
},
{
  "slug": "elderly/reminder-time",
  "inputs": {
    "time1": "08:00",
    "time2": "20:00",
    "medHours": "12"
  },
  "expect": [
    "12"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
}
,
{
  "slug": "elderly/reminder-time",
  "clicks": ["(function(){document.getElementById('medName').value='测试药';var R={};function setH(v){document.getElementById('medFreqType').value='hours';onFreqTypeChange();document.getElementById('medHours').value=v;}setH('-2');addMed();R.neg=meds.length===0;setH('0');addMed();R.zero=meds.length===0;setH('7.5');addMed();R.nonInt=meds.length===0;setH('30');addMed();R.oob=meds.length===0;setH('6');addMed();R.valid=meds.length===1&&meds[0].times.length===4&&meds[0].times.indexOf('02:00')>=0;document.getElementById('__tbProbe').textContent='REM '+(R.neg&&R.zero&&R.nonInt&&R.oob&&R.valid?'OK':'BAD');})();"],
  "expect": ["REM OK"],
  "ref": "间隔小时数必须为 1–24 整数：负数/0/小数/超界一律拦截不入库（旧版 parseInt||8 兜底、负数 t+=h 进入死循环）；合法 6h 从 08:00 起按模 24 跨日排程 08/14/20/02，循环有上界不卡死。"
},
{
  "slug": "elderly/wheelchair-width",
  "inputs": { "sceneSel": "corridor", "chairSel": "electric", "useSel": "assist" },
  "expect": ["建议走廊净宽 ≥ 1500 mm"],
  "ref": "注入非默认场景 corridor/electric/assist（默认 door/manual/self）→ 输出段变「走廊通行 电动轮椅…建议走廊净宽 ≥ 1500 mm」；默认态为门洞 800mm，不含该串，0 逃生。"
},
{
  "slug": "elderly/wheelchair-width",
  "clicks": ["var src=globalThis.__tbFs.readFileSync('tools/elderly/wheelchair-width.html','utf8');document.getElementById('sceneSel').value='door';document.getElementById('useSel').value='self';var res={};['manual','electric','care'].forEach(function(c){document.getElementById('chairSel').value=c;calc();res[c]=document.getElementById('result').innerHTML;});var geo=res.manual.indexOf('>60<')>=0&&res.electric.indexOf('>50<')>=0&&res.care.indexOf('>30<')>=0;var noOld=res.manual.indexOf('操作余量')<0&&res.electric.indexOf('操作余量')<0;var srcSafe=src.indexOf('__tbScore')<0&&src.indexOf('__wheelchair_widthScore')<0&&src.indexOf('有效性趋势')<0&&src.indexOf('Validity trend')<0;document.getElementById('__tbProbe').textContent='WCHR '+(geo&&noOld&&srcSafe?'OK':'BAD');"],
  "expect": ["WCHR OK"],
  "ref": "门洞单侧几何净空=(800-轮椅宽)/2：手动680→60、电动700→50、护理740→30，随宽度重算，不再固定 60 且改称几何净空（非操作/安全余量）；参考建议无现场净宽输入，历史/导出不得出现通过/未通过判定与有效性趋势，记录不带 __tbScore。旧版三类均固定 60mm 且按错误词出 0/1 标通过。"
},
{
  "slug": 'elderly/bp-trend',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/elderly/bp-trend.html\',\'utf8\');var i=h.indexOf(\'function switchTab(name, ev){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'if(!name||!ev)\')>=0&&seg.indexOf(\'drawChart(); renderHistory(); return;\')>=0;document.getElementById(\'__tbProbe\').textContent=\'BPTRH0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['BPTRH0 OK'],
  "ref": "第1336批·历史恢复无参切换函数抛错修复源码形态强锚：旧版 function switchTab(name, ev){ 无参调用解引用参数抛错被 catch 吞、结果不重算；修复后无参分支安全重算本页主结果并 return。旧版无 ⇒ BAD。"
},
{
  "slug": "elderly/bp-trend",
  "clicks": ["(function(){logs.length=0;function set(id,v){document.getElementById(id).value=v;}set('logDate','2026-11-28');set('logPeriod','晨起');set('logSys','130');set('logDia','85');set('logHr','72');set('logGlu','5.8');set('logGluType','空腹');addLog();var validKept=logs.length===1;set('logSys','120');set('logDia','80');set('logHr','250');set('logGlu','');addLog();var hrRej=logs.length===1;set('logHr','');set('logGlu','99');addLog();var gluRej=logs.length===1;logs.length=0;logs.push({date:'2026-11-28',period:'晨起',sys:142,dia:92,hr:70,glu:null,gluType:'空腹',ts:3000});logs.push({date:'2026-11-27',period:'上午',sys:128,dia:82,hr:68,glu:null,gluType:'空腹',ts:1000});logs.push({date:'2026-11-27',period:'晚间',sys:156,dia:96,hr:74,glu:null,gluType:'空腹',ts:2000});sortLogs();var sorted=logs[0].sys===128&&logs[1].sys===156&&logs[2].sys===142;var orig=localStorage.setItem;localStorage.setItem=function(){throw new Error('QuotaExceeded');};logs.length=0;set('logDate','2026-11-28');set('logSys','120');set('logDia','80');set('logHr','');set('logGlu','');addLog();var rollback=logs.length===0;var failMsg=document.getElementById('latestBox').innerHTML.indexOf('保存失败')>=0;localStorage.setItem=orig;document.getElementById('__tbProbe').textContent='BPTR '+(validKept&&hrRej&&gluRej&&sorted&&rollback&&failMsg?'OK':'BAD');})();"],
  "expect": ["BPTR OK"],
  "ref": "①选填心率(30–220)/血糖(1–40)越界不入库；②排序主键为测量日期、同日以录入 ts 次级键，不按录入顺序；③localStorage 写失败时回滚刚推入记录、提示保存失败，不得显示已保存/成功。旧版选填不校验、按 ts 排序、save 吞异常恒提示成功。"
},
{ slug:"elderly/assessor-35", inputs:{"age":""}, expect:["请先完成全部 10 项 Barthel 条目与认知状态选择"], ref:"第759批：未作答任何 ADL 时只提示请先完成全部 10 项与认知选择，不输出任何等级结论（NUMCLR）。" },
{
  slug: "elderly/medication-schedule",
  inputs: { startDate: "2026-03-01", days: "3" },
  expect: ["2026-03-02", "00:00"],
  ref: "恢复第356–358批旧页并按真实时间轴重写：8 h 间隔从 08:00 起 ⇒ 次日 00:00 属 2026-03-02，跨午夜不得回挂到 3-01；旧实现每日重置会重复 00:00。reminder-time 只有日内时间，无开始日期/观察天数。"
},
{ slug:"elderly/medication-schedule", inputs:{startDate:"",days:"3"}, clicks:["render();"], expect:["请选择开始日期"], ref:"清空开始日期后不得静默用今天替代；应明确要求选择日期。" },
{ slug:"elderly/medication-schedule", inputs:{startDate:"2026-03-01",days:""}, expect:["观察天数须为 1–30 的整数"], ref:"清空观察天数后不得静默按 1 天计算；应明确报错。" },
{ slug:"elderly/medication-schedule", inputs:{startDate:"2026-03-01",days:"3"}, clicks:["list[0].interval='0';render();"], expect:["以下药物未排程","间隔须为 1–24 小时"], ref:"间隔 0 旧实现 Number(v)||24 静默变 24 小时；现标为未排程并保留其他有效药物。" },
{ slug:"elderly/medication-schedule", inputs:{startDate:"2026-03-01",days:"3"}, clicks:["list[0].name='<b>X</b>';renderInputs();render();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='MEDXSS '+((h.indexOf('<b>X')<0&&h.indexOf('&lt;b&gt;X&lt;/b&gt;')>=0)?'OK':'BAD');"], expect:["MEDXSS OK"], ref:"药名作为纯文本转义：结果区不得生成 <b> 元素，但应显示字面量 <b>X</b>；输入行用 DOM value 赋值，防属性逃逸。" },
{ slug:"elderly/medication-schedule", inputs:{startDate:"2026-03-01",days:"3"}, clicks:["var ms=[{name:'药A',dose:'1片',interval:'8',first:'08:00'},{name:'药B',dose:'2片',interval:'12',first:'09:00'},{name:'药C',dose:'3片',interval:'24',first:'10:00'}];var rec={startDate:'2026-04-01',days:'2',__meds:JSON.stringify(ms)};var ok=__medication_scheduleRestore(rec);var d=JSON.parse(__medication_scheduleSnap().__meds);document.getElementById('__tbProbe').textContent='MEDHIS '+((ok&&list.length===3&&list[0].name==='药A'&&d.length===3&&document.getElementById('startDate').value==='2026-04-01')?'OK':'BAD');"], expect:["MEDHIS OK"], ref:"历史记录须保存/恢复完整药物清单与日期；旧快照只收 id 控件，恢复时保留当前药单。" },
{ slug:"elderly/medication-schedule", inputs:{startDate:"2026-03-01",days:"3"}, clicks:["var before=list[0].name;var ok=__medication_scheduleRestore({startDate:'2026-04-01'});var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='MEDOLD '+((!ok&&list[0].name===before&&h.indexOf('缺少完整药物清单')>=0)?'OK':'BAD');"], expect:["MEDOLD OK"], ref:"旧记录无 __meds 时必须拒绝恢复且不覆盖当前药单，并提示无法安全恢复。" },
{ slug:"elderly/medication-schedule", inputs:{startDate:"2026-03-01",days:"30"}, clicks:["var src=__tbFs.readFileSync('tools/elderly/medication-schedule.html','utf8');list.length=0;list.push({name:'药A',dose:'1片',interval:'1',first:'00:00'},{name:'药B',dose:'1片',interval:'1',first:'00:00'});renderInputs();render();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('排程超过 1000 条')>=0&&h.indexOf('当前共 1440 条')>=0&&src.indexOf('stats.total>1000')>=0&&(src.split('stats.total>1000').length-1)>=2;document.getElementById('__tbProbe').textContent='MEDCAP '+(ok?'OK':'BAD h='+h.slice(0,60));"], expect:["MEDCAP OK"], ref:"两种药每小时一次、观察 30 天共 1440 条，超过 1000 上限时预览与导出均阻止，明确列出总数，不能静默截断成 1000 条不完整计划。" },
  { slug: "elderly/assessor-37", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/elderly/assessor-37.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('__tbScore=__assessor_37Score')<0&&h.indexOf('window.__assessor37State')>=0&&h.indexOf('rec.__total=st.total')>=0&&h.indexOf('历史记录（非当前评估）')>=0;document.getElementById('__tbProbe').textContent='ASS744 '+(ok?'OK':'BAD');"], expect: ["ASS744 OK"], ref: "第744批：assessor-37 结构化保存五维分/总分/均值/等级/建议，移除关键词通过与有效性趋势，导出区分当前与历史，节流补记尾随变更。" },

  { slug:"elderly/assessor-35", clicks:["var src=__tbFs.readFileSync('tools/elderly/assessor-35.html','utf8');var ok=src.indexOf('WS/T 431—2023')>=0&&src.indexOf('无依赖、61–99 分为轻度依赖、41–60 分为中度依赖、≤40 分为重度依赖')>=0&&src.indexOf('仅作照护提示，不参与分级')>=0&&src.indexOf('四级（自理）')<0&&src.indexOf('每周探访1次')<0;document.getElementById('__tbProbe').textContent='EL35A '+((ok)?'OK':'BAD');"], expect:["EL35A OK"], ref:"第759批：按 WS/T 431—2023 表1 自理能力分级改写公式与文案，删除四级/三级自创分级与固定探访频次。" }
  ,{ slug:"elderly/assessor-35", inputs:{age:"80"}, clicks:["function setAll(score){var ids=['a1','a2','a3','a4','a5','a6','a7','a8','a9','a10'];var max=[10,5,5,10,10,10,10,15,15,10];var rem=score;for(var i=0;i<10;i++){var v=Math.min(rem,max[i]);rem-=v;document.getElementById(ids[i]).value=String(v);}document.getElementById('cog').value='1';calc();}var r='';setAll(61);r=document.getElementById('res').innerHTML;var ok61=r.indexOf('轻度依赖')>=0;setAll(60);r=document.getElementById('res').innerHTML;var ok60=r.indexOf('中度依赖')>=0&&r.indexOf('每日探访')<0&&r.indexOf('每周探访')<0;setAll(40);r=document.getElementById('res').innerHTML;var ok40=r.indexOf('重度依赖')>=0;setAll(100);r=document.getElementById('res').innerHTML;var ok100=r.indexOf('无依赖')>=0&&r.indexOf('认知状况仅作照护提示')>=0&&r.indexOf('不提高或改变')>=0;document.getElementById('__tbProbe').textContent='EL35B '+((ok61&&ok60&&ok40&&ok100)?'OK':'BAD 61:'+ok61+' 60:'+ok60+' 40:'+ok40+' 100:'+ok100);"], expect:["EL35B OK"], ref:"第759批：阈值边界 61→轻度、60→中度、40→重度、100→无依赖；认知轻度下降不改变 100 分无依赖等级且明确仅作照护提示；结果不输出固定探访频次。" }
  ,{ slug:"elderly/assessor-35", clicks:["calc();var r=document.getElementById('res').innerHTML;var ok=r.indexOf('请先完成全部 10 项')>=0&&r.indexOf('无依赖')<0&&r.indexOf('轻度依赖')<0&&r.indexOf('中度依赖')<0&&r.indexOf('重度依赖')<0;document.getElementById('__tbProbe').textContent='EL35C '+((ok)?'OK':'BAD '+r.slice(0,120));"], expect:["EL35C OK"], ref:"第759批：首屏所有 ADL 下拉为未评估占位，加载即 calc 也不输出任何等级结论。" }
  ,{ slug:"elderly/assessor-35", inputs:{age:""}, clicks:["for(var i=1;i<=10;i++){document.getElementById('a'+i).value=String(document.getElementById('a'+i).options[document.getElementById('a'+i).options.length-1].value);}document.getElementById('cog').value='0';calc();var r=document.getElementById('res').innerHTML;var ok=r.indexOf('请填写必要的输入参数后再计算')>=0&&r.indexOf('%')<0&&r.indexOf('依赖')<0;document.getElementById('__tbProbe').textContent='EL35D '+((ok)?'OK':'BAD '+r.slice(0,120));"], expect:["EL35D OK"], ref:"第759批：ADL 全部作答但年龄为空时仍给明确输入提示，不出分级。" },
{ slug:"elderly/assessor-risk-1", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync('tools/elderly/assessor-risk-1.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('rec.__tbScore')<0&&h.indexOf('Current result')>=0&&h.indexOf('_timer=setTimeout')>=0;document.getElementById('__tbProbe').textContent='RISKHIST '+(ok?'OK':'BAD');"], expect:["RISKHIST OK"], ref:"第865批：删除无依据通过/未通过与有效性趋势，历史保留真实输入与结果，导出含当前评估与历史，节流尾随补记。" },
{
  "slug": "elderly/fall-risk",
  "inputs": {},
  "clicks": [
    "document.documentElement.lang='en-US';getScore=function(){return 3;};renderAdvice();unansweredCount=function(){return 0;};fallValid=true;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};ToolBox.showToast=function(){};exportPlan();ToolBox.copyText=oc;var ok=got.indexOf('Fall prevention checklist')===0&&got.indexOf('防跌倒改善清单')<0;p.textContent='FALLEN '+(ok?'OK':'BAD '+got.slice(0,160));"
  ],
  "expect": [
    "FALLEN OK"
  ],
  "ref": "英文态防跌倒改善清单导出标题须为 Fall prevention checklist，不得把中文『防跌倒改善清单』复制给英文用户；清单条目仍逐项输出。"
},
{"slug":"elderly/reminder-time","clicks":["var C=[],T=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};meds=[{id:1,name:'A',dose:'1',freqType:'daily',times:['08:00'],note:'',color:'#000'}];delMed(1);clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;ToolBox.showToast=oT;}var ok=C[0]==='Delete this medication?'&&C[1]==='Clear all medications?';document.getElementById('__tbProbe').textContent='ER '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["ER OK"],"ref":"第211批：英文态服药提醒删除药物与清空确认英文；__erT。"}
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

  console.log("==== elderly calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
