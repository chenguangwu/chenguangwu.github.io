#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  slug: "funeral/reminder-3", inputs: {lYear:"2020"},
  clicks: ["var NativeDate=Date;Date=class extends NativeDate{constructor(...a){super(...(a.length?a:['2026-11-18T12:00:00']));}static now(){return new NativeDate('2026-11-18T12:00:00').getTime();}};var d=getNextDate({type:'lunar',yearly:true,lMonth:4,lDay:1,lLeap:true});var ok=d&&d.getFullYear()===2058&&lunarToSolar(2026,4,1,true)===null;Date=NativeDate;document.getElementById('__tbProbe').textContent='LEAPNEXT:'+(ok?'OK':'BAD');"],
  expect: ["LEAPNEXT:OK"], ref: "2026 年后闰四月下一次为 2058，且无该闰月时不转换。"
},
{
  "slug": "funeral/ceremony-timeline",
  "inputs": {
    "startTime": "09:00",
    "scale": "medium"
  },
  "expect": [
    "medium"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "funeral/funeral-budget-planner",
  "inputs": {
    "newCat": "ritual"
  },
  "expect": [
    "ritual"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "funeral/grave-design",
  "inputs": {
    "title": "故先考",
    "name": "李公讳某某",
    "birthYear": "一九四五年",
    "deathYear": "二〇二三年",
    "stoneW": "3.8",
    "stoneH": "1.0",
    "plotL": "2.5",
    "plotW": "1.5",
    "epitaph": "慈父一生勤俭持家，德厚流光，恩泽子孙。痛于二〇二三年某月某日溘然长逝，享年七十八岁。立碑永志，以示追思。"
  },
  "expect": [ "面积 3.80" ],
  "ref": "auto-restore"
},
{
  "slug": "funeral/memorial-date",
  "inputs": {
    "memTitle": "先考_X",
    "memName": ""
  },
  "expect": [
    "先考_X"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "funeral/urn-size",
  "inputs": {
    "weight": "98",
    "height": "170"
  },
  "expect": [
    "32×25×25"
  ],
  "ref": "auto-restore"
},
  {
    "slug": "funeral/reminder-3",
    "inputs": {
      "sName": "abc123测试",
      "sDate": "abc123测试",
      "lName": "abc123测试",
      "lYear": "42",
      "lMonth": "2"
    },
    "expect": [
      "，请在上方添加。\n⚠ 计算结果含无效值，请检查输入是否为有效正数。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sName\":\"abc123测试\",\"sDate\":\"abc123测试\",\"lName\":\"abc123测试\",\"lYear\":\"42\",\"lMonth\":\"2\"}，输出区含「，请在上方添加。\n⚠ 计算结果含无效值，请检查输入是否为有效正数。」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "funeral/ceremony-timeline",
    "clicks": [
      "steps=[{id:1,day:1,time:'23:30',name:'签到',dur:20,desc:''},{id:2,day:2,time:'00:15',name:'告别',dur:30,desc:''}];render();var h=String(document.getElementById('timeline').innerHTML),s=String(document.getElementById('summary').innerHTML);var cross=(h.indexOf('第2天 00:15')>=0&&h.indexOf('第2天 00:15')>h.indexOf('23:30'));steps=[{id:1,day:1,time:'09:00',name:'长会',dur:180,desc:''},{id:2,day:1,time:'10:00',name:'短会',dur:10,desc:''}];render();var w=String(document.getElementById('timelineWarn').innerHTML);var ov=w.indexOf('重叠 10 分钟')>=0&&w.indexOf('重叠 120 分钟')<0;document.getElementById('__tbProbe').textContent='CER='+(cross?'OK':'BAD')+' END='+(s.indexOf('第2天 00:45')>=0?'Y':'N')+' OV='+(ov?'Y':'N');"
    ],
    "expect": ["CER=OK END=Y OV=Y"],
    "ref": "跨日不再按录入顺序猜测：步骤显式写 day=1/2，render 按「天+时间」排序；23:30 第1天之后显示第2天 00:15，末环节 23:30+20+30=第2天 00:45。嵌套重叠（09:00–12:00 与 10:00–10:10）相交仅 10 分钟，不得按 120 分钟报重叠。默认态无该探针串。"
  },
  {
    "slug": "funeral/memorial-date",
    "clicks": ["var d=qingmingDate(2025);document.getElementById('__tbProbe').textContent='QM2025='+d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();"],
    "expect": ["QM2025=2025-4-4"],
    "ref": "清明用太阳视黄经=15°求解（UTC+8）：2025 年香港天文台年历为 4 月 4 日；旧白名单/2050 固定也会错。"
  },
  {
    "slug": "funeral/reminder-3",
    "clicks": ["var NativeDate=Date;Date=class extends NativeDate{constructor(...a){super(...(a.length?a:['2026-11-18T12:00:00']));}static now(){return new NativeDate('2026-11-18T12:00:00').getTime();}};var d1=getNextDate({type:'solar',date:'2024-02-29',yearly:true,leapRule:'feb28'});var d2=getNextDate({type:'solar',date:'2024-02-29',yearly:true,leapRule:'mar1'});var d3=getNextDate({type:'solar',date:'2024-02-29',yearly:true,leapRule:'leapOnly'});Date=NativeDate;document.getElementById('__tbProbe').textContent='LEAP='+(d1.getMonth()+'-'+d1.getDate())+'/'+(d2.getMonth()+'-'+d2.getDate())+'/'+d3.getFullYear();"],
    "expect": ["LEAP=1-28/2-1/2028"],
    "ref": "2月29日周年：非闰年按 2/28、3/1 或仅闰年（2028）三种策略，不再静默溢成 3 月且无提示。"
  },
  {
    "slug": "funeral/funeral-budget-planner",
    "clicks": ["items=[{id:1,name:'甲',cat:'basic',amt:0.01},{id:2,name:'乙',cat:'basic',amt:0.02},{id:3,name:'丙',cat:'basic',amt:0.03}];render();"],
    "expect": ["¥ 0.06","¥0.01"],
    "ref": "三项 0.01/0.02/0.03 分别显示 ¥0.01，总计 ¥0.06，不再全部取整为 0；机动费 0.01。"
  },
  {
    "slug": "funeral/grave-design",
    "inputs": {"name":""},
    "expect": ["当前不输出字数和吉凶判断","（姓名待填写）"],
    "ref": "空姓名只显示待填写占位，不计算可见字符数与生老病死苦。默认态不含该探针串。"
  },
  {
    "slug": "funeral/reminder-3",
    "clicks": ["var d=getNextDate({type:'lunar',lYear:2020,lMonth:5,lDay:5,lLeap:false,yearly:false});var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/funeral/reminder-3.html','utf8');var ok=!!d&&d.getFullYear()===2020&&h.indexOf('if(lDay>(isLeap?leapDays(lYear):monthDays(lYear,lMonth)))return null;')>=0&&h.indexOf('lunarToSolar(it.lYear,lm,ld,leap)')>=0&&h.indexOf('y<=2099')>=0&&h.indexOf('now.getFullYear()+20')<0;document.getElementById('__tbProbe').textContent='LUNARREM '+(ok?'OK':'BAD '+String(d&&d.getFullYear()));"],
    "expect": ["LUNARREM OK"],
    "ref": "一次性农历提醒按添加时选定的原年计算（2020 年五月初五仍落 2020 年，旧版从当前年起找会落 2026 年）；每年重复的闰月搜索覆盖数据表至 2099 年；lunarToSolar 增加农历大小月校验，小月三十日不再悄悄换算到下月。默认态不产生该哨兵。"
  },
  {
    "slug": "funeral/urn-size",
    "inputs": { "weight": "65", "height": "170", "ashVolumeL": "", "boxInnerL": "18", "boxInnerW": "12", "boxInnerH": "8" },
    "clicks": ["calc();var s=globalThis.__urnSnap;var t=document.getElementById('urnVerdict').innerHTML;var ok=!!s&&s.verdictLevel==='lack'&&Math.round(s.innerVolume)===1728&&s.innerVolume<s.ashVolume&&t.indexOf('内径不足')>=0;document.getElementById('__tbProbe').textContent='URNLACK '+(ok?'OK':'BAD '+JSON.stringify(s&&{lv:s.verdictLevel,iv:Math.round(s.innerVolume),av:Math.round(s.ashVolume)})+' '+t);"],
    "expect": ["URNLACK OK"],
    "ref": "实测内径 18×12×8=1728 cm³，小于估算骨灰约 2091 cm³（65kg 标准火化、密度 1100），必须判「内径不足」并提示；旧版只展示外径与建议容积，内径乘积未参与体积比较。非默认输入。"
  },
  {
    "slug": "funeral/urn-size",
    "inputs": { "weight": "65", "height": "170", "ashVolumeL": "1", "boxInnerL": "30", "boxInnerW": "20", "boxInnerH": "20" },
    "clicks": ["calc();var s=globalThis.__urnSnap;var t=document.getElementById('urnVerdict').innerHTML;var ok=!!s&&s.verdictLevel==='ok'&&Math.round(s.innerVolume)===12000&&Math.round(s.boxVolume)===1800&&t.indexOf('容积满足')>=0;document.getElementById('__tbProbe').textContent='URNOK '+(ok?'OK':'BAD '+JSON.stringify(s&&{lv:s.verdictLevel,iv:Math.round(s.innerVolume),bv:Math.round(s.boxVolume)})+' '+t);"],
    "expect": ["URNOK OK"],
    "ref": "实测骨灰 1 L=1000 cm³、建议容积 1800 cm³，内径 30×20×20=12000 cm³ ≥ 建议容积，判满足；含 1.8 倍余量比较。非默认输入。"
  },
  {
    "slug": "funeral/urn-size",
    "inputs": { "weight": "65", "height": "170", "ashVolumeL": "2.5", "boxInnerL": "18", "boxInnerW": "15", "boxInnerH": "15" },
    "clicks": ["calc();var s=globalThis.__urnSnap;var t=document.getElementById('urnVerdict').innerHTML;var ok=!!s&&s.verdictLevel==='tight'&&Math.round(s.innerVolume)===4050&&Math.round(s.ashVolume)===2500&&Math.round(s.boxVolume)===4500&&t.indexOf('余量偏小')>=0;document.getElementById('__tbProbe').textContent='URNTIGHT '+(ok?'OK':'BAD '+JSON.stringify(s&&{lv:s.verdictLevel,iv:Math.round(s.innerVolume),av:Math.round(s.ashVolume),bv:Math.round(s.boxVolume)})+' '+t);"],
    "expect": ["URNTIGHT OK"],
    "ref": "骨灰 2.5 L=2500 cm³，内径 18×15×15=4050 cm³ 能容纳但低于建议容积 4500 cm³（1.8 倍），判余量偏小；三档分级（不足/偏小/满足）。非默认输入。"
  },
  {
    "slug": "funeral/grave-design",
    "clicks": [
      "document.getElementById('signer').value='新落款某某';document.getElementById('folkRef').checked=true;document.getElementById('title').value='故先妣';",
      "__grave_designRestore({title:'故先考',name:'张公讳某',template:'custom',birthYear:'一九四零年',deathYear:'二〇二〇年',stoneW:'0.8',stoneH:'1.0',plotL:'2.5',plotW:'1.5',epitaph:'铭文一段'});",
      "var ok=document.getElementById('signer').value===''&&document.getElementById('folkRef').checked===false&&document.getElementById('title').value==='故先考'&&document.getElementById('name').value==='张公讳某';document.getElementById('__tbProbe').textContent='GDRSTORE '+(ok?'OK':'BAD signer='+document.getElementById('signer').value+' folk='+document.getElementById('folkRef').checked+' title='+document.getElementById('title').value);"
    ],
    "expect": ["GDRSTORE OK"],
    "ref": "旧稀疏记录未记录落款与吉凶复选框：回放前必须先复位全部字段，未记录的落款清空、复选框取消勾选，不得沿用当前「新落款某某/已勾选」；已记录字段（title/name 等）正常还原。非默认输入。"
  },
  {
    "slug": "funeral/memorial-date",
    "clicks": [
      "document.getElementById('memDay').value='2027-12-20';calc();var h=document.getElementById('dateList').innerHTML;var ok=h.indexOf('尚未逝世')>=0&&h.indexOf('-1周年')<0&&!/逝世-\\d/.test(h);document.getElementById('__tbProbe').textContent='MDFUTURE '+(ok?'OK':'BAD '+h.slice(0,160));"
    ],
    "expect": ["MDFUTURE OK"],
    "ref": "忌日 2027-12-20 晚于今天（未来日期）：必须标注尚未发生、不生成头七/百日/周年，旧版会从当前年搜索得到 2026 年日期并算出「逝世-1 周年」。固定探针日期由页面本地今天判定。非默认输入。"
  },
  {
    "slug": "funeral/memorial-date",
    "clicks": [
      "document.getElementById('memDay').value='1900-01-30';calc();var h1=document.getElementById('dateList').innerHTML;var rangeLow=h1.indexOf('超出农历换算支持范围')>=0&&h1.indexOf('undefined')<0;var up=solarToLunar(new Date(2100,0,1));var upOk=(up===null)&&!inLunarRange(new Date(2100,0,1));var before=solarToLunar(new Date(1899,11,31));var beforeOk=(before===null)&&!inLunarRange(new Date(1899,11,31));var ok=rangeLow&&upOk&&beforeOk;document.getElementById('__tbProbe').textContent='MDRANGE '+(ok?'OK':'BAD low='+rangeLow+' up='+upOk+' before='+beforeOk);"
    ],
    "expect": ["MDRANGE OK"],
    "ref": "农历历表支持 1900-01-31 至 2099-12-31：下界 1900-01-30 页面提示范围；2100-01-01 与 1899-12-31 函数级返回 null 且 inLunarRange=false，旧版负偏移/越界取月份得到 month=0、undefined 串。非默认边界输入。"
  },
  {
    "slug": "funeral/memorial-date",
    "clicks": [
      "var base=lunarToSolar(2020,4,1,true);var today=new Date(2026,11,8);var ann=nextLunarAnni(base,today);var l=ann?solarToLunar(ann):null;var tenL=nextAnniversaries(base,'lunar','feb28',today,10);var b=new Date(2024,2,12);var tenS=nextAnniversaries(b,'solar','feb28',today,10);var ok=!!ann&&l&&l.month===4&&l.day===1&&tenL.length===10&&tenS.length===10;document.getElementById('__tbProbe').textContent='MDLEAP '+(ok?'OK':'BAD ann='+String(ann&&ann.toISOString())+' L='+tenL.length+' S='+tenS.length);"
    ],
    "expect": ["MDLEAP OK"],
    "ref": "2020 闰四月初一原忌日：后续无同名闰月的年份按平月四月初一推算；农历与公历周年清单都预生成未来 10 期（ICS 多期导出共用）。固定 2026-12-08 探针日期。非默认输入。"
  },
  {
    "slug": "funeral/memorial-date",
    "clicks": [
      "document.getElementById('memDay').value='2027-12-20';saveReminder();document.getElementById('memDay').value='1900-01-30';saveReminder();document.getElementById('memDay').value='1899-12-31';saveReminder();var list=document.getElementById('reminderList').innerHTML;var ok=list.indexOf('原忌日')<0;document.getElementById('__tbProbe').textContent='MDSAVE '+(ok?'OK':'BAD '+list.slice(0,120));"
    ],
    "expect": ["MDSAVE OK"],
    "ref": "保存链路与页面计算共用同一校验：未来忌日、超范围日期（1900 前 / 2099 后）不得写入提醒列表；旧版保存仅检查日期非空。非默认输入。"
  },
  {
    "slug": "funeral/memorial-date",
    "clicks": [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/funeral/memorial-date.html','utf8');var guide=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/memorial-date-guide.html','utf8');var ok=h.indexOf('可以直接输入农历日期吗？')>=0&&h.indexOf('输入农历即给出对应公历祭扫日')<0&&guide.indexOf('可以直接输入农历日期吗？')>=0&&guide.indexOf('输入农历即给出对应公历祭扫日')<0;document.getElementById('__tbProbe').textContent='MDFAQ '+(ok?'OK':'BAD');"
    ],
    "expect": ["MDFAQ OK"],
    "ref": "FAQ 与结构化数据口径必须与真实能力一致：仅支持公历输入、农历仅用于周年推算；页面与指南页都不得再宣称「输入农历即给出公历」。源码级断言。"
  },
{
  slug: "funeral/funeral-budget-planner",
  clicks: ["items=[{id:1,name:'接运',cat:'basic',amt:800},{id:2,name:'花圈',cat:'ritual',amt:1200}];render();var tbl=__funeral_budget_plannerBuildExport(false);var cap=tbl?tbl.innerHTML:'';var legacy=__funeral_budget_plannerReadRecord({});var badCat=__funeral_budget_plannerReadRecord({__budgetItems:'[{\"name\":\"A\",\"cat\":\"bad\",\"amt\":1}]'});var okRec=__funeral_budget_plannerReadRecord({__budgetItems:'[{\"name\":\"新项\",\"cat\":\"service\",\"amt\":500}]'});__funeral_budget_plannerApplyRecord(okRec);var replaced=items.length===1&&items[0].name==='新项'&&document.getElementById('itemList').textContent.indexOf('接运')<0;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/funeral/funeral-budget-planner.html','utf8');var src=h.indexOf('rec.__budgetItems=JSON.stringify(items)')>=0&&h.indexOf('该旧记录未保存完整预算明细，无法恢复')>=0&&h.indexOf('恢复该记录会替换当前全部预算')>=0&&h.indexOf('hasOwnProperty.call(CATS')>=0;var ex=cap.indexOf('接运')>=0&&cap.indexOf('花圈')>=0&&cap.indexOf('预算总计')>=0&&cap.indexOf('机动费用')>=0;document.getElementById('__tbProbe').textContent='FBEXP '+((ex&&legacy===null&&badCat===null&&okRec&&okRec.length===1&&replaced&&src)?'OK':'BAD CAP='+cap.slice(0,160)+' EX='+ex+' SRC='+src+' REP='+replaced+' L='+legacy+' BC='+badCat+' R='+okRec.length);"],
  expect: ["FBEXP OK"],
  ref: "丧葬预算导出改为当前 items 的分类/项目/金额/总额/机动，不再导出历史摘要表；历史记录写入 __budgetItems 完整列表，恢复前校验分类必须属于 CATS 并确认替换，旧记录缺明细或分类非法则明确拒绝且不动当前预算。",
},{ slug:"funeral/urn-size", inputs:{weight:"98",height:"170"}, clicks:["document.documentElement.lang='en-US';try{calc();}catch(e){}var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='URNCOPY '+((got.indexOf('Cremation urn size reference')>=0&&got.indexOf('Estimated ash weight:')>=0&&got.indexOf('Outer dimensions:')>=0&&got.indexOf('Niche / placement space:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["URNCOPY OK"], ref:"英文态复制骨灰盒尺寸参考须输出英文标题/骨灰量/内径/外径/格位/提示标签，不残留中文模板；重量 98 与高度 170 为非默认输入。" },
{
"slug":"funeral/grave-design",
"inputs":{"title":"In memory of","name":"John Doe","birthYear":"1945","deathYear":"2023","epitaph":"Loving father and grandfather.","signer":"Family"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GRAVECOPY '+((got.indexOf('Born 1945, died 2023')>=0&&got.indexOf('Loving father and grandfather.')>=0&&got.indexOf('生于')<0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"],
"expect":["GRAVECOPY OK"],
"ref":"英文态复制碑文须以 Born/Died 英文格式输出生卒年而非中文「生于/卒于」，用户输入英文碑文原样复制；输入 1945/2023 为非默认年份。"
},
{
"slug":"funeral/ceremony-timeline",
"inputs":{"startTime":"09:00","scale":"medium"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}steps=[{day:1,time:'09:00',name:'Opening',dur:30,desc:'Welcome'}];render();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyTimeline();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CERECOPY '+((got.indexOf('Memorial service timeline:')>=0&&got.indexOf('09:00 Opening (30 min) - Welcome')>=0&&got.indexOf('Total steps 30 min; actual span 30 min (including gaps).')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"],
"expect":["CERECOPY OK"],
"ref":"英文态复制追悼会时间轴须输出英文标题/环节时间与分钟标签/合计与实际跨度说明，不复制中文模板；自定义环节 09:00 Opening 30 分钟为非默认数据。"
},
{
"slug":"funeral/funeral-budget-planner",
"inputs":{},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}lastBudget={items:[{cat:'Venue',name:'Hall',amt:1200}],total:1200,reserve:120,grand:1320};var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyBudget();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FBCOPY '+((got.indexOf('Funeral budget details (CNY, two decimals):')>=0&&got.indexOf('Venue - Hall: ¥1,200.00')>=0&&got.indexOf('Budget total: ¥1,200.00')>=0&&got.indexOf('Contingency reserve (10%, rounded to cents): ¥120.00')>=0&&got.indexOf('Grand total with reserve: ¥1,320.00')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"],
"expect":["FBCOPY OK"],
"ref":"英文态复制丧葬预算明细须输出英文标题/明细/预算总计/机动费用/含机动总预算，不复制中文模板；注入 1,200 元明细与 10% 机动费用 120 → 总 1,320 为非默认数据。"
},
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

  console.log("==== funeral calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
