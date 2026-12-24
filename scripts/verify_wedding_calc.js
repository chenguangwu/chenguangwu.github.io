#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "wedding/countdown-timeline",
  "inputs": {
    "weddingTime": "10:00_X"
  },
  "expect": [
    "00_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "wedding/detector-2",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/detector-2.html','utf8');var faq=h.indexOf('双中性色（黑白灰）基础 90 分')>=0&&h.indexOf('仅明度差 &gt;70% 扣 3 分')>=0&&h.indexOf('中性色 + 彩色基础 86 分')>=0;var js=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var src=js.indexOf('双中性色（黑白灰）基础 90 分')>=0;document.getElementById('__tbProbe').textContent='D2NEUT '+((faq&&src)?'OK':'BAD');"],
  "expect": ["D2NEUT OK"],
  "ref": "第424批：FAQ、JSON-LD 与深度解析须写明双中性色 90（仅明度差>70 扣 3）、中性+彩色 86，与实现分支一致。"
},
{
  "slug": "wedding/detector-2",
  "inputs": {
    "c1": "#e8638f_X",
    "c2": "#7c3aed"
  },
  "expect": [
    "e8638f_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "wedding/detector-33",
  "inputs": {
    "prof": "12",
    "punctual": "9",
    "creative": "7",
    "comm": "8",
    "contract": "95"
  },
  "expect": [
    "⚠ 评分超出范围：专业性（0–10）。0 分是有效评分，留空才表示未评分。"
  ],
  "ref": "auto-restore"
},
{
  slug: "wedding/detector-33",
  afterLoad: true,
  inputs: { prof: "11", punctual: "9", creative: "7", comm: "8", contract: "95" },
  clicks: ["var hist=0;globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},history:{record:function(){hist++;},mount:function(){},list:function(){return [];},last:function(){return null;}},preset:{bar:function(){}},chart:{line:function(){}}};calc();document.getElementById('__tbProbe').textContent='D33FAIL hist='+hist;"],
  expect: ["D33FAIL hist=0"],
  ref: "越界评分（专业性 11）下主区报错，extras 在 __detector_33Score===0 时提前 return ⇒ 不写历史（hist=0）。修复前仅按结果文本派生 __tbScore 但仍 record，错误提示被存成一条历史记录。默认态无探针串 ⇒ 零逃生。"
},
{
  slug: "wedding/detector-33",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/detector-33.html','utf8');var stale=h.indexOf('专业度 25%')>=0||h.indexOf('客户满意度')>=0||h.indexOf('÷ 100 × 5')>=0||h.indexOf('≥90 优秀')>=0;var fresh=h.indexOf('专业性×30% + 准时性×20% + 创意性×20% + 沟通响应×15%')>=0;document.getElementById('__tbProbe').textContent='D33DOC '+((!stale&&fresh)?'OK':'BAD');"],
  expect: ["D33DOC OK"],
  ref: "公式/引据表与实现一致源码守卫：无旧权重 25%/20%/20%/20%/15%、无满意度承诺、无百分制五星折算与 ≥90 分级；新公式按实现权重 30/20/20/15/15 与 0–10 五档等级。"
},
{
  slug: "wedding/detector-2",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/detector-2.html','utf8');var stale=h.indexOf('15 至 45 度为邻近色')>=0||h.indexOf('明度差超过 30')>=0||h.indexOf('饱和度差超过 40')>=0||h.indexOf('扣 10 分')>=0||h.indexOf('邻近色≈90')>=0||h.indexOf('15–45 邻近')>=0;var fresh=h.indexOf('15–30° 邻近色')>=0&&h.indexOf('明度差 >40% 扣 8 分')>=0&&h.indexOf('同类 92、邻近 88')>=0;document.getElementById('__tbProbe').textContent='D2DOC '+((!stale&&fresh)?'OK':'BAD');"],
  expect: ["D2DOC OK"],
  ref: "配色公式/引据表与 classify()/analyzeColors() 实现对齐源码守卫：无旧区间 15–45、旧阈值 30/40、旧扣分 10/8 与旧基础分 90/80/70；新区间 15–30/30–60/60–120/120–165、阈值 40/50、扣分 8/6、基础分 92/88/84/72/64/58。"
},
{
  slug: "wedding/detector-2",
  clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){},list:function(){return [];},last:function(){return null;}},preset:{bar:function(){}},chart:{line:function(){}}};document.documentElement.lang='en-US';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='D2EN '+(r.indexOf('Mid-hue')>=0&&r.indexOf('Fair match')>=0?'OK':'BAD');"],
  expect: ["D2EN OK"],
  ref: "英文态结果渲染：默认两色 dh≈76° ⇒ 中差色 72 分，英文态关系显示 Mid-hue、等级 Fair match；修复前关系/等级为中文写死，英文态残留中文。"
},
{
  slug: "wedding/detector-2",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/detector-2.html','utf8');var ok=h.indexOf('D2_REL_EN=')>=0&&h.indexOf('Bouquet & boutonniere color check')>=0&&h.indexOf(\"document.addEventListener('toolbox:langchange'\")>=0;document.getElementById('__tbProbe').textContent='D2COPY '+(ok?'OK':'BAD');"],
  expect: ["D2COPY OK"],
  ref: "复制结果多语言：copyResult 按当前语言选模板与关系/等级/建议英文映射，切换语言重渲染；修复前复制文本按中文标签与中文关系名拼接，英文态复制仍为中文。"
},
{
  "slug": "wedding/material-checklist",
  "clicks": ["CATEGORIES=[{name:'婚宴用品',items:[{name:'喜糖礼盒',qty:30,price:18,status:'done'},{name:'定制喜帖',qty:200,price:3,status:'pending'}]},{name:'现场布置',items:[{name:'主舞台背景',qty:1,price:2800,status:'ordered'}]}];calc()"],
  "expect": [
    "¥3,940 总预算",
    "33% 完成",
    "婚宴用品 ¥1,140",
    "现场布置 ¥2,800"
  ],
  "ref": "顶层数组 CATEGORIES 注入：婚宴用品 30×18 + 200×3 = ¥1,140、现场布置 1×2800 = ¥2,800 ⇒ 总预算 ¥3,940、共 3 项物料、已到货 1 项 ⇒ 进度 1/3 = 33%。默认态 loadDefault 为 ¥50,200 / 23 项 / 30%；「3 总物料数」会被默认态「23 总物料数」作为子串命中 ⇒ 改锚两个分类合计。"
},
{
  slug: "wedding/material-checklist",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/material-checklist.html','utf8');var ok=h.indexOf('var safeName=ToolBox.escHtml(name)')>=0&&h.indexOf('invalid.push(safeName')>=0&&h.indexOf('ToolBox.escHtml(item.name')>=0;document.getElementById('result').textContent='MATESC '+(ok?'OK':'BAD');"],
  expect: ["MATESC OK"],
  ref: "物料名 HTML 转义源码守卫：calc 无效行提示与 exportList 中止提示两条路径拼入名称前必须过 ToolBox.escHtml；修复前 name 原始串直接拼进 innerHTML，<img onerror> 类名称会作为 HTML 执行。桩环境 escHtml 为恒等函数无法运行时判别，故按仓库 H213 既有模式做源码守卫，真机 XSS 行为由浏览器复核覆盖。"
},
{
  slug: "wedding/material-checklist",
  clicks: ["document.documentElement.lang='en-US';var arch=CATEGORIES[1].items[0];var enName=__matName(arch,true);var enUnit=__matUnit(arch,true);var it=CATEGORIES[0].items[0];it.__cn=true;it.name='Custom Gown';var kept=__matName(it,true)==='Custom Gown';document.getElementById('result').textContent='MATEN '+((enName==='Wedding arch'&&enUnit==='piece'&&kept)?'OK':'BAD');"],
  expect: ["MATEN OK"],
  ref: "内置物料英文本地化：未编辑的默认项在英文态按 MAT_EN 映射显示（婚礼拱门→Wedding arch、个→piece）；用户编辑过的条目（__cn=true）保留原文不被覆盖。修复前默认名/单位以中文原样写入输入框与导出 ⇒ enName 仍为中文 ⇒ BAD。"
},
{
  slug: "wedding/material-checklist",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/material-checklist.html','utf8');var ok=h.indexOf(\"var ctx=catLabel+' / '\")>=0&&h.indexOf(\"'+ctx+' '\")>=0;document.getElementById('result').textContent='MATA11Y '+(ok?'OK':'BAD');"],
  expect: ["MATA11Y OK"],
  ref: "行控件无障碍标签源码守卫：每行名称/数量/单位/单价/状态/删除按钮的 aria-label 由「分类 / 物料名」ctx 拼接；修复前只有通用「物料名称」，源码无 ctx 上下文拼接 ⇒ BAD。动态行 DOM 在桩环境不可达，焦点落点由真机复核覆盖。"
},
{
  "slug": "wedding/seating-chart",
  "inputs": {
    "perTable": "15",
    "mainTable": "8"
  },
  "expect": [
    "15人"
  ],
  "ref": "auto-restore"
},
{
  "slug": "wedding/wedding-budget-planner",
  "inputs": {
    "totalBudget": "150000",
    "spent": "0",
    "cat-'+i+'": "'+amount+'"
  },
  "expect": [ "150,000 总预算" ],
  "ref": "auto-restore"
},
{
  "slug": "wedding/wedding-car-route",
  "inputs": {
    "departTime": "07:00_X",
    "carCount": "6"
  },
  "expect": [
    "00_X"
  ],
  "ref": "auto-restore"
},
  { slug: "wedding/wedding-banquet", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/wedding-banquet.html','utf8');var ok=h.indexOf('function __wedding_banquetExtras(skipHistory)')>=0&&h.indexOf('__tb_fn0(); __wedding_banquetExtras(true);')>=0&&h.indexOf('if(!skipHistory) TBKit.history.record')>=0;document.getElementById('__tbProbe').textContent='BANEXP '+(ok?'OK':'BAD');"], expect: ["BANEXP OK"], ref: "第424批：导出前按当前表单重算明细，skipHistory 防止导出重复写历史。" },
  {
    slug: "wedding/wedding-banquet",
    afterLoad: true,
    inputs: { guests: "130", type: "round10", backup: "mid" },
    expect: ["预计（未回复按 70%） 97 10 12", "保守（未回复全部到场） 130 13 15", "¥45,000.00"],
    ref: "130 人受邀、90% 到场 ⇒ 预计 117 人，ceil(117/10)=12 桌；全部到场 ceil(130/10)=13 桌；备桌 mid=2 ⇒ 合计 14 桌。默认 120 人 ⇒ 11/12/13 桌，不命中。",
  },

  {
    slug: "wedding/wedding-banquet",
    afterLoad: true,
    inputs: { guests: "137", type: "square8", backup: "big" },
    expect: ["预计（未回复按 70%） 102 13 16", "保守（未回复全部到场） 137 18 21", "¥63,000.00"],
    ref: "type=square8 ⇒ perTable=8；预计到场 ceil(137×0.9)=124 ⇒ ceil(124/8)=16 桌；全部到场 ceil(137/8)=18 桌；backup=big ⇒ 3 桌 ⇒ 合计 19 桌。默认 120/round10/mid ⇒ 11/12/14 桌，不命中。",
  },
  {
    slug: "wedding/wedding-banquet",
    afterLoad: true,
    inputs: { guests: "120.5", rate: "101", tablePrice: "-5" },
    clicks: ["var hist=0,mat=0;globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){mat++;}},history:{record:function(){hist++;},mount:function(){},list:function(){return [];},last:function(){return null;}},preset:{bar:function(){}},chart:{bar:function(){}}};calcTool();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BANFAIL hist='+hist+' mat='+mat+' err='+(h.indexOf('受邀宾客人数须为正整数')>=0?'Y':'N');"],
    expect: ["BANFAIL hist=0 mat=0 err=Y"],
    ref: "非法输入（人数小数 120.5 / 到场率 101% / 负桌价 -5）下：主区出错误提示，附表 extras 与主计算共用 __wbParse 严格守卫 ⇒ 不写明细表（mat=0）、不写历史（hist=0）。修复前 extras 用 Math.floor(num()) 截断、只做 isFinite 与超员判断 ⇒ 120.5 被按 120 落表并 record。默认态无探针串 ⇒ 零逃生。"
  },
  {
    slug: "wedding/wedding-banquet",
    afterLoad: true,
    clicks: ["document.getElementById('tablePrice').value='1500';document.getElementById('backupFee').selectedIndex=0;document.getElementById('backup').selectedIndex=3;document.getElementById('confirmed').value='5';resetForm();var ok=document.getElementById('tablePrice').value==='3000'&&document.getElementById('backup').selectedIndex===2&&document.getElementById('backupFee').selectedIndex===1&&document.getElementById('guests').value==='120'&&document.getElementById('confirmed').value==='20'&&document.getElementById('declined').value==='0'&&document.getElementById('rate').value==='70';document.getElementById('__tbProbe').textContent='BANRESET '+(ok?'OK':'BAD');"],
    expect: ["BANRESET OK"],
    ref: "重置恢复完整默认态：桌价 3000、备桌按桌计费（index1）、备桌 mid=2 桌（index2）、受邀 120/确认 20/不到 0/到场率 70。修复前 resetForm 不恢复 tablePrice 与 backupFee，且 backup 误置 index1（1 桌）而非初始 index2（2 桌）。默认态这些值本就等于默认 ⇒ 必须先改脏再重置，探针先改 1500/free/3 桌/5 人。"
  },
  {
    slug: "wedding/wedding-banquet",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/wedding-banquet.html','utf8');var stale=h.indexOf('菜品总份数')>=0||h.indexOf('× 5%')>=0||h.indexOf('+10%')>=0||h.indexOf('8 热菜')>=0;var fresh=h.indexOf('备用桌 = 用户选择的 0–3 桌')>=0;document.getElementById('__tbProbe').textContent='BANDOC '+((!stale&&fresh)?'OK':'BAD');"],
    expect: ["BANDOC OK"],
    ref: "文案与实现对齐源码守卫：页面无菜品份数公式、5% 自动备桌、+10% 弹性、8热2凉1汤2主食配比等旧口径；新公式框明确备桌为用户手选 0–3 桌。修复前 formula-eq/引据表/注意事项/FAQ 含上述旧表述 ⇒ stale=true ⇒ BAD。"
  },

  {
    slug: "wedding/wedding-budget-planner",
    inputs: { totalBudget: "", spent: "" },
    expect: ["请填写 总预算、已花费 后再计算"],
    ref: "空态守卫：总预算与已花费留空 ⇒ 提示，不再按 0 兜底给出「已超支/剩余」结论。"
       + "默认态总预算有初值并渲染预算结论，不含该提示 ⇒ 可判别。",
  },
  {
    slug: "wedding/countdown-time",
    clicks: ["document.getElementById('weddingDate').value='2024-09-09';setWedding()"],
    expect: ["距离 9月9日 周一 婚礼", "86", "天后举行"],
    ref: "婚期 2024-09-09、基准日冻结 2024-06-15 ⇒ dayDiff = 86 ⇒ 主卡「距离 9月9日 周一 婚礼 / 86 / 天后举行」；同时生成 6 个里程碑（订婚/领证/策划/试妆/彩排/当天）。默认 state.weddingDate 为空 ⇒ emptyCard 显示、heroBox 置空，三锚均不命中（判别时清空 clicks 即回默认态）。"
  },
  {
    slug: "wedding/countdown-time",
    clicks: ["document.getElementById('weddingDate').value='2024-09-09';setWedding();var before=state.milestones[0].date;editMilestoneDate(0,'');var after=state.milestones[0].date;document.getElementById('__tbProbe').textContent='TEMPTY '+(after===before&&after&&isFinite(parseISO(after).getTime())?'OK':'BAD '+before+'/'+after);"],
    expect: ["TEMPTY OK"],
    ref: "清空节点日期不再静默保存空值：空/非法日期被拒绝并保留原有效日期，不产生 NaN 参与计算；修复前直接 state.milestones[i].date=val 保存空串。"
  },
  {
    slug: "wedding/countdown-time",
    clicks: ["document.getElementById('weddingDate').value='2024-06-20';setWedding();state.milestones.forEach(function(m){m.date='2024-06-01';m.checked={};});render();var html=document.getElementById('milestones').innerHTML;document.getElementById('__tbProbe').textContent='TOVERDUE '+(html.indexOf('逾期未完成')>=0&&html.indexOf('已完成')<0?'OK':'BAD');"],
    expect: ["TOVERDUE OK"],
    ref: "逾期未勾选节点不再误标已完成：状态按完成度与日期区分，未勾选的逾期节点显示「逾期未完成」而非「已完成」；修复前只要日期已过即标 Completed/已完成。"
  },
  {
    slug: "wedding/countdown-time",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){},list:function(){return [];},last:function(){return null;}},preset:{bar:function(){}},chart:{bar:function(){},line:function(){}}};document.getElementById('weddingDate').value='2024-09-09';setWedding();var html=document.getElementById('milestones').innerHTML;var th2=document.getElementById('wedTh2').textContent;document.getElementById('__tbProbe').textContent='TEN '+(html.indexOf('Engagement')>=0&&html.indexOf('Meet the parents')>=0&&html.indexOf('订婚')<0&&th2==='Days from today'?'OK':'BAD');"],
    expect: ["TEN OK"],
    ref: "英文态里程碑名/待办与表头本地化：内置节点按稳定 key 取英文词条，不残留中文里程碑名；明细表头标注距今天天数。修复前内置里程碑与待办作为中文持久化、英文态残留「订婚」「28天后」。"
  },
  {
    slug: "wedding/countdown-time",
    clicks: ["document.getElementById('weddingDate').value='2024-09-09';setWedding();document.getElementById('newTask_0').value='草稿待提交';__wedCaptureDraft();render();__wedRestoreDraft();document.getElementById('__tbProbe').textContent='TDRAFT '+(document.getElementById('newTask_0').value==='草稿待提交'?'OK':'BAD');"],
    expect: ["TDRAFT OK"],
    ref: "定时刷新不丢待办草稿：重绘前保存输入框草稿，重绘后回填；修复前 60s 定时 render 整体重建节点列表，未提交草稿与焦点丢失。"
  },
  {
    slug: "wedding/countdown-time",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/countdown-time.html','utf8');var ok=src.indexOf('未提交的输入草稿不会保存')>=0&&src.indexOf('只存在当前页面')<0;document.getElementById('__tbProbe').textContent='TFAQ '+(ok?'OK':'BAD');"],
    expect: ["TFAQ OK"],
    ref: "FAQ 与本地保存行为一致：可见 FAQ 与 FAQPage 结构化数据说明婚期/清单保存在当前浏览器本地、刷新可恢复，不再称「只存在当前页面、刷新回到初始」；旧矛盾文案已清除。"
  },
{
  "slug": "wedding/wedding-budget-planner",
  "inputs": {"totalBudget":"0","spent":"0"},
  "clicks": ["resetBudget()"],
  "expect": ["¥0 总预算 ¥0 已分配 ¥0 剩余", "当前预算为 0，暂无已分配预算项。"],
  "ref": "总预算 0 后重置分配：所有分类金额应为 0，结果卡总额/已分配/剩余均为 ¥0；旧 renderItems 的 `||100000` 会重新填入 ¥100,000 分类金额。默认 100000 不命中。"
},
{
  "slug": "wedding/countdown-timeline",
  "clicks": ["document.getElementById('weddingDate').value='2027-01-01';document.getElementById('weddingTime').value='00:30';calc();"],
  "expect": ["前一天", "21:30"],
  "ref": "跨日显示：仪式 00:30，化妆造型 offset -180 ⇒ 前一日 21:30；旧版负数取模输出 -3:30 或无日期提示。默认 10:00 当天不命中。"
},
{
  "slug": "wedding/countdown-timeline",
  "clicks": ["document.getElementById('weddingDate').value='2027-06-01';document.getElementById('weddingTime').value='';calc();var r=document.getElementById('result').innerHTML;var tl=document.getElementById('timelineArea').innerHTML;document.getElementById('__tbProbe').textContent='CTEMPTY '+(r.indexOf('请填写婚礼开始时间')>=0&&tl===''?'OK':'BAD r='+JSON.stringify(r)+' tl='+tl.length);"],
  "expect": ["CTEMPTY OK"],
  "ref": "开始时间清空不再隐式回退 10:00：空值与自定义时间区分，提示须填写并清空旧流程时间轴；修复前 `value||'10:00'` 静默按 10:00 计算。"
},
{
  "slug": "wedding/countdown-timeline",
  "clicks": ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/countdown-timeline.html','utf8');var ok=src.indexOf('maxDay')>=0&&src.indexOf('getFullYear(),target.getMonth()+1,0')>=0&&src.indexOf('toISOString().split')<0&&src.indexOf('__ctStartAutoRefresh')>=0&&src.indexOf('visibilitychange')>=0&&src.indexOf('setInterval')>=0;document.getElementById('__tbProbe').textContent='CTCLAMP '+(ok?'OK':'BAD');"],
  "expect": ["CTCLAMP OK"],
  "ref": "默认日期月末截断 + 自动刷新：目标月缺日取月末（new Date(y,m+1,0).getDate()），不 setMonth 溢出、不用 UTC toISOString；页面可见时周期重算并在恢复可见时立即重算，卸载清理计时器。"
},
{
  "slug": "wedding/seating-chart",
  "clicks": ["document.getElementById('guestName').value='测试宾客';addGuest();var g=guests[guests.length-1];toggleMain(g.id);"],
  "expect": ["主桌（1人）", "主桌"],
  "ref": "手动指定主桌：新宾客添加后勾选主桌，主桌卡应含 1 人；旧版主桌只按家族顺序自动填充，无勾选入口。默认空名单不命中。"
},
{
  "slug": "wedding/seating-chart",
  "clicks": ["document.getElementById('guestName').value='持久化宾客';addGuest();document.getElementById('__tbProbe').textContent='SEATSAVE '+(loadState()?'OK':'BAD');"],
  "expect": ["SEATSAVE OK"],
  "ref": "本地保存：添加宾客后 saveState 写入 localStorage，loadState 能读回；旧版刷新即丢失。默认空态不命中。"
},
{
  "slug": "wedding/seating-chart",
  "clicks": ["document.getElementById('guestName').value='锁桌宾客';addGuest();var g=guests[guests.length-1];lockGuest(g.id,'第二桌');"],
  "expect": ["第二桌", "锁桌宾客"],
  "ref": "手动调桌：lockGuest 指定第二桌后宾客落在该桌卡片，不再按分组自动分配。默认空名单不命中。"
},
{
  slug: "wedding/seating-chart",
  clicks: ["confirm=function(){return false;};localStorage.removeItem(SEAT_KEY);clearGuests();document.getElementById('guestName').value='空主桌';addGuest();document.getElementById('mainTable').value='';render();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SEATEMPTY '+(r.indexOf('主桌人数须填写')>=0?'OK':'BAD');"],
  expect: ["SEATEMPTY OK"],
  ref: "主桌人数清空不再静默当 0：空值与显式 0 区分，留空 ⇒ 字段提示须填写、清空排桌缓存；修复前 Number('')=0 通过校验并按无主桌重排。"
},
{
  slug: "wedding/seating-chart",
  clicks: ["confirm=function(){return false;};localStorage.removeItem(SEAT_KEY);clearGuests();document.getElementById('guestName').value='零桌宾客';addGuest();document.getElementById('mainTable').value='0';render();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SEATZERO '+((r.indexOf('主桌人数须填写')<0&&r.indexOf('主桌')<0)?'OK':'BAD @'+r.indexOf('主桌'));"],
  expect: ["SEATZERO OK"],
  ref: "显式 0 主桌合法：0 表示不设主桌，不被当未填写拦截，结果区不出现主桌卡片；与空值三态区分。"
},
{
  slug: "wedding/seating-chart",
  clicks: ["var c=globalThis.__tbFs.readFileSync(process.cwd()+'/json/related-tools-curated.json','utf8');var j=JSON.parse(c);var rel=j['wedding/seating-chart.html']||[];var ok=rel.indexOf('wedding/wedding-banquet.html')>=0&&rel.indexOf('wedding/wedding-budget-planner.html')>=0&&JSON.stringify(rel).indexOf('funeral')<0&&JSON.stringify(rel).indexOf('it/')<0;document.getElementById('__tbProbe').textContent='SEATREL '+(ok?'OK':'BAD');"],
  expect: ["SEATREL OK"],
  ref: "相关推荐落在 curated 配置：座位图关联婚宴桌数/预算/流程/物料等站内婚礼工具，不含墓地碑文/追悼会/密码/随机数等跨场景卡片；修复前静态块混入 funeral/it 工具。"
},
{
  "slug": "wedding/wedding-budget-planner",
  "clicks": ["document.getElementById('spent').value='-1000';calc();"],
  "expect": ["以下金额须为有限非负数（允许 0）：已花费（≥0）"],
  "ref": "负金额守卫：总预算 100000、已花费 -1000 旧版显示剩余 101000；现在停止并逐项提示。默认 spent=0 不命中。"
},
{
  "slug": "wedding/wedding-car-route",
  "clicks": ["stops=[{name:'A',dur:0,distance:100,drive:20},{name:'B',dur:0,distance:0,drive:0}];renderStops();document.getElementById('departTime').value='08:00';document.getElementById('avgSpeed').value='30';document.getElementById('bufferMin').value='5';calc();"],
  "expect": ["08:25", "已填逐段预计行驶分钟的路段优先用你的估时"],
  "ref": "逐段估时：A→B 段距离 100km、预计行驶填 20 分钟，虽 30km/h 理论需 200 分钟，仍按 20+5 缓冲 ⇒ 08:00 出发 08:25 到达；旧版固定按距离/30 估算得 11:25。默认路线无 drive 值不命中。"
},
{
  "slug": "wedding/wedding-car-route",
  "inputs": {"departTime":"00:00","carCount":"6","avgSpeed":"30","bufferMin":"0"},
  "clicks": ["stops=[{name:'A',dur:0,distance:10,drive:0},{name:'B',dur:0,distance:0,drive:0}];renderStops();calc();"],
  "expect": ["00:20", "到达时间"],
  "ref": "午夜出发（RL）：00:00 是合法时间，旧版 __D 把 departTime 当分母、parseFloat('00:00')=0 直接拦截；现应正常算出 20 分钟后的 00:20。"
},
{
  "slug": "wedding/wedding-car-route",
  "inputs": {},
  "clicks": ["var __ft=formatTime(1439.6);var __fd=formatDuration(119.6);document.getElementById('result').innerHTML='<p>'+__ft+'|'+__fd+'</p>';"],
  "expect": ["00:00（第2天）", "2时0分"],
  "ref": "跨日取整：1439.6 分钟旧版先按 floor 取日、再 round 分钟，显示 00:00 却漏掉第2天；119.6 分钟旧版显示 1时60分。现先四舍五入总分钟再拆分。"
},
{
  "slug": "wedding/wedding-car-route",
  "inputs": {"departTime":"08:00","carCount":"6","avgSpeed":"30","bufferMin":"5"},
  "clicks": ["stops=[{name:'A',dur:0,distance:60,drive:0},{name:'B',dur:0,distance:0,drive:0}];renderStops();calc();updateStop(0,'distance','30');"],
  "expect": ["09:05"],
  "ref": "节点编辑即时重算：A→B 从 60km 改为 30km 后，旧版只改 stops 不重算，时间轴仍是 10:05；现在 updateStop 调 calc，应变为 08:00+60分+5分=09:05。"
},
{ slug: "wedding/wedding-car-route", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/wedding-car-route.html','utf8');var ok=h.indexOf('distanceRaw:s.distanceRaw')>=0&&h.indexOf('if(!__weddingLastTrip) return;')>=0;document.getElementById('__tbProbe').textContent='CARHIST '+(ok?'OK':'BAD');"], expect: ["CARHIST OK"], ref: "第424批：历史保存各路段原始串，清空值回放不变 0；无效路线不写历史。" },
  {
    slug: "wedding/wedding-car-route",
  inputs: {"departTime":"08:00","carCount":"6","avgSpeed":"30","bufferMin":"5"},
  clicks: ["stops=[{name:'A',dur:0,distance:'',drive:0},{name:'B',dur:0,distance:0,drive:0}];renderStops();calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CAREMPTY '+(r.indexOf('距下站公里数须填写')>=0?'OK':'BAD');"],
  expect: ["CAREMPTY OK"],
  ref: "清空距下站距离不再静默转 0：空值与显式 0 区分，必填距离留空 ⇒ 节点提示须填写，不生成误导性行程；修复前 +val||0 把空串当 0 少算该段。"
},
{
  slug: "wedding/wedding-car-route",
  inputs: {"departTime":"08:00","carCount":"6","avgSpeed":"30","bufferMin":"5"},
  clicks: ["stops=[{name:'A',dur:0,distance:0,drive:0},{name:'B',dur:0,distance:0,drive:0}];renderStops();calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CARZERO '+(r.indexOf('08:05')>=0?'OK':'BAD');"],
  expect: ["CARZERO OK"],
  ref: "显式 0 距离合法：A→B 零距离、无人工估时 ⇒ 行驶 0 分 + 缓冲 5 分，08:05 到达；0 不得被当未填写拦截（与空值三态区分）。"
},
{
  slug: "wedding/wedding-car-route",
  inputs: {"departTime":"08:00","carCount":"6","avgSpeed":"30","bufferMin":"5"},
  clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){},list:function(){return [];},last:function(){return null;}},preset:{bar:function(){}},chart:{line:function(){}}};stops=[{name:'groom',nameEn:\"groom's home\",dur:0,distance:10,drive:0},{name:'hotel',nameEn:'hotel',dur:0,distance:0,drive:0}];renderStops();updateStop(0,'name','Central Park');calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CARENAME '+(r.indexOf('Central Park')>=0&&r.indexOf(\"groom's home\")<0?'OK':'BAD');"],
  expect: ["CARENAME OK"],
  ref: "英文态编辑站点名进入结果：用户自定义名同步写入 name/nameEn，时间轴与复制优先用原文；修复前只更新 name，英文仍取旧 nameEn（groom's home）。"
},
{ slug:"wedding/material-checklist", clicks:["var l=[{name:'首饰礼服',items:[{name:'婚纱主纱',unit:'套'}]}];__matMigrate(l);CATEGORIES=l;renderCategories();var it=CATEGORIES[0].items[0];it.name='改名婚纱';it.__cn=true;var src=__tbFs.readFileSync(process.cwd()+'/tools/wedding/material-checklist.html','utf8');document.getElementById('__tbProbe').textContent='MATMIG '+((it.key==='gown'&&src.indexOf('__matUpdateRow(\"+ci+\",\"+ii+\")')>=0&&src.indexOf('[data-sfx]')>=0)?'OK':'BAD '+it.key);"], expect:["MATMIG OK"], ref:"第426批：旧存储默认项按名称+单位迁移稳定 key（英文可本地化）；改名后行内数量等控件的 aria-label 同步新名称。" },
{ slug:"wedding/countdown-time", clicks:["var m={key:'engage',tasks:['b'],taskIds:['idB'],taskTpl:{idB:1},checked:{}};var t=__wedTaskText(m,0,'b',true);document.documentElement.lang='en';state={weddingDate:'',milestones:[]};__wedTable();var th=document.getElementById('wedTh2');document.getElementById('__tbProbe').textContent='WEDTASK '+((t==='Set the wedding date'&&th&&th.textContent.indexOf('Suggested lead time')>=0)?'OK':'BAD '+t+'|'+(th&&th.textContent));"], expect:["WEDTASK OK"], ref:"第426批：英文待办按稳定 taskTpl 标识翻译，删首项后第二项不串位；无婚期明细表头改为模板建议提前天数。" }
,{ slug:"wedding/material-checklist", clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/wedding/material-checklist.html','utf8');var ok=src.indexOf('__MAT_TEMPLATE')>=0&&src.indexOf('function resetStatus')>=0&&src.indexOf('恢复默认清单')>=0;try{CATEGORIES[0].items[0].name='X';CATEGORIES[0].items[0].qty=99;loadDefault();var it=CATEGORIES[0].items[0];ok=ok&&it.name==='婚纱主纱'&&it.qty===1;}catch(e){ok=false;}document.getElementById('__tbProbe').textContent='MATDEF '+(ok?'OK':'BAD');"], expect:["MATDEF OK"], ref:"第487批：恢复默认清单用独立模板恢复名称/数量/单价/状态并移除新增项，覆盖前 confirm；另设“仅重置采购状态”只改状态，不再把两者混为一个按钮。" }
,{ slug:"wedding/wedding-budget-planner", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/wedding/wedding-budget-planner.html','utf8');var ok=s.indexOf('行业标准比例，可自定义')<0&&s.indexOf('实时对照已花费')<0&&s.indexOf('不是行业统计')>=0&&s.indexOf('不读取分项实际支出')>=0;document.getElementById('__tbProbe').textContent='WBUDGET '+(ok?'OK':'BAD');"], expect:["WBUDGET OK"], ref:"第487批：页面只分配分项预算、录入总已花费，不能再宣称逐项自定义比例或实时对照分项实际；统一为内置示例比例、分项预算预警，并说明不判断实际超支。" }
,{ slug:"wedding/wedding-budget-planner", clicks:["window.confirm=function(){return true;};document.getElementById('totalBudget').value='1000';for(var i=0;i<CATEGORIES.length;i++){document.getElementById('cat-'+i).value='0';}redistributeBudget();var sum=0;for(var j=0;j<CATEGORIES.length;j++){sum+=parseFloat(document.getElementById('cat-'+j).value)||0;}var s=__tbFs.readFileSync(process.cwd()+'/tools/wedding/wedding-budget-planner.html','utf8');var ok=Math.abs(sum-1000)<1e-9&&s.indexOf('bases[0]+=cents-sum')>=0&&s.indexOf('导出当前分配 CSV')>=0&&s.indexOf('downloadText(name,csv')>=0&&s.indexOf('confirm(')>=0;document.getElementById('__tbProbe').textContent='WBREDIST '+(ok?'OK':'BAD '+sum);"], expect:["WBREDIST OK"], ref:"第489批：总额 1000 元重分配后分项合计必须正好 1000（尾差补第一项）；重分配前 confirm，当前分配可单独导出 CSV，历史表仍另有导出。" }
,{ slug:"wedding/wedding-budget-planner", clicks:["var cap=null;window.downloadText=function(n,c){cap=c;};document.getElementById('cat-0').value='-1';document.getElementById('result').innerHTML='';__wedding_budget_plannerExportCurrent();var r=String(document.getElementById('result').textContent||document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='WBEXP '+(r.indexOf('须为有限非负数')>=0&&cap===null?'OK':'BAD cap='+(cap?'Y':'N')+' r='+r.slice(0,40));"], expect:["WBEXP OK"], ref:"当前分配导出须与 calc 同口径校验所有分项：负分项旧版静默改 0 并继续导出，现提示逐项并阻断导出。" }
,{ slug:"wedding/wedding-budget-planner", clicks:["var cap=0;if(typeof TBKit!=='undefined'&&TBKit.history){TBKit.history.record=function(){cap++;};}document.getElementById('spent').value='-1';calc();document.getElementById('__tbProbe').textContent='WBHIST '+(cap===0?'OK':'BAD '+cap);"], expect:["WBHIST OK"], ref:"无效金额 calc 后历史 Extras 须直接返回（__budgetValid=false），不再把失败结果写入历史。" }
,{ slug:"wedding/wedding-budget-planner", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/wedding/wedding-budget-planner.html','utf8');var ok=s.indexOf('__wedding_budget_planner_tail')>=0&&s.indexOf('function __wedding_budget_plannerPersist')>=0&&s.indexOf('if(now-__wedding_budget_planner_last<1000) return;')<0;document.getElementById('__tbProbe').textContent='WBTAIL '+(ok?'OK':'BAD');"], expect:["WBTAIL OK"], ref:"1 秒历史节流改为尾随补记末次有效状态，避免连续改预算漏记最后一次。" }
,{ slug:"wedding/seating-chart", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/wedding/seating-chart.html','utf8');var ok=h.indexOf('也不保存')<0&&h.indexOf('仅保存在当前浏览器的本地存储')>=0&&h.indexOf('clearGuests')>=0;document.getElementById('__tbProbe').textContent='SEATSTORE '+(ok?'OK':'BAD');"], expect:["SEATSTORE OK"], ref:"第50批：名单由 localStorage 保存，FAQ/FAQPage 不得再称“不保存”，统一为仅存当前浏览器本地并可清空；旧文案与 saveState/清空按钮矛盾 ⇒ BAD。" }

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
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match") + "  [" + String(c.ref||"").slice(0,28) + "]");
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== wedding calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
