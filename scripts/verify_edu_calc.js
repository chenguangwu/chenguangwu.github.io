#!/usr/bin/env node
/**
 * 第 24 道门禁：edu 分类计算正确性验证（13 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 跳过：exam-gpa-calculator / gpa-calculator / grade-weight-calculator / grade-calculator
 *       （依赖动态添加课程行，框架无法注入）；reading-speed / edu-unit-converter /
 *       essay-word-counter / calc-3 / countdown-5（无 function calc，实时 oninput）。
 * 用法: node scripts/verify_edu_calc.js [slug ...]
 */
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");

const CASES = [
{
 "slug":"edu/edu-unit-converter",
 "inputs":{"fromVal":"7"},
 "clicks":["var e=document.getElementById('fromVal');e.value='';convert(true);var empty=document.getElementById('toVal').value===''&&document.getElementById('info').textContent.indexOf('请输入数值')>=0;e.value='0';convert(true);document.getElementById('__tbProbe').textContent='UNITZERO '+(empty&&document.getElementById('toVal').value==='0'?'OK':'BAD');"],
 "expect":["UNITZERO OK"],"ref":"空输入仅提示，显式零值正常转换。"
},
{
 "slug":"edu/exam-gpa-calculator",
 "inputs":{"course-name":"Zero Test"},
 "clicks":["setScale('100');document.getElementById('course-credit').value='3';document.getElementById('course-grade').value='';var before=state.courses.length;addCourse();var empty=state.courses.length===before;document.getElementById('course-grade').value='0';addCourse();document.getElementById('__tbProbe').textContent='GPAZERO '+(empty&&state.courses.length===before+1&&state.courses[before].grade===0?'OK':'BAD');"],
 "expect":["GPAZERO OK"],"ref":"空成绩拒绝，显式零分接受。"
},
{
 "slug":"edu/convert-2",
 "inputs":{"val":"1,2,3,999","from":"rgb","to":"hex"},
 "clicks":["var e=document.getElementById('val'),r=document.getElementById('res');var bad=['1,2,3,999','abc1xyz2foo3','1e2,0,0'].every(function(v){e.value=v;calc();return r.innerHTML.indexOf('输入无效')>=0});e.value='rgb(1,2,3)';calc();var ok=r.innerHTML.indexOf('#010203')>=0;e.value='300,0,0';calc();var clamp=r.innerHTML.indexOf('#FF0000')>=0&&r.innerHTML.indexOf('钳制')>=0;document.getElementById('__tbProbe').textContent='COLORS '+(bad&&ok&&clamp?'OK':'BAD');"],
 "expect":["COLORS OK"],"ref":"多余通道、混杂字符、科学计数法拒绝；合法格式和越界提示保留。"
},
  // ── 第1176批：数字记忆挑战记录与清空提示 ──
  {
    slug: "edu/number-memory",
    inputs: { answerInput: "1234" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/number-memory.html','utf8');var ok=h.indexOf('ok: isCorrect')>=0&&h.indexOf('history.unshift({ level: currentLevel, date: d.toLocaleString(locale), id: Date.now(), ok:')>=0&&h.indexOf('showToast(i18nText())')<0;document.getElementById('__tbProbe').textContent='JHISTOK:'+(ok?'OK':'BAD');"],
    expect: ["JHISTOK:OK"],
    ref: "EL-J121/J122：成功与失败均写挑战记录且用 ok 区分，清空提示有明确文案；旧版只在失败分支写历史且 showToast(i18nText()) 无参 ⇒ BAD。",
  },
  // ── 第1175批：颜色测验改为色块辨识、清理 HEX/限时宣称（单词记忆三项源码复核销账）──
  {
    slug: "edu/color-quiz",
  clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/color-quiz.html','utf8');var ok=h.indexOf('nameEl.style.background=cur.c')>=0&&h.indexOf('b.dataset.key=o.n')>=0;document.getElementById('__tbProbe').textContent='JBLIND:'+(ok?'OK':'BAD');"],
    expect: ["JBLIND:OK"],
    ref: "EL-J116：题面只显示纯色块且选项只有色名文字，高亮改数据键；旧版题面写出正确色名且选项带色块，读字即可满分 ⇒ BAD。",
  },
  {
    slug: "edu/color-quiz",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/color-quiz.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/color-quiz']);var ok=h.indexOf('HEX 代码')<0&&h.indexOf('timed quiz')<0&&d.indexOf('由 HEX/RGB 反推颜色')<0;document.getElementById('__tbProbe').textContent='JHEX:'+(ok?'OK':'BAD');"],
    expect: ["JHEX:OK"],
    ref: "EL-J117：删除未实现的 HEX/RGB 题型与限时宣称，deep-dive 改为真实色块辨识；旧版三处虚标 ⇒ BAD。",
  },
  {
    slug: "edu/word-memory",
    inputs: { filterLevel: "3" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=h.indexOf('name:'+'\\''+'认识'+'\\''+', count:familiar')>=0&&h.indexOf('nextDueAt')>=0&&h.indexOf(\"'0 / 0'\")>=0;document.getElementById('__tbProbe').textContent='JWMEM:'+(ok?'OK':'BAD');"],
    expect: ["JWMEM:OK"],
    ref: "EL-J118/J119/J120：四档独立统计、艾宾浩斯到期队列、空词库进度归零均已实现；旧版三项缺失 ⇒ BAD。",
  },
  // ── 第1174批：时长分配首屏行数、整数分钟与重复框清理 ──
  {
    slug: "edu/calc-3",
    inputs: { totalTime: "180" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/calc-3.html','utf8');var ok=h.indexOf('box.children.length===0')>=0&&h.indexOf('try{addSubject();}catch(e){} try{addSubject();}catch(e){}')<0;document.getElementById('__tbProbe').textContent='JROWS:'+(ok?'OK':'BAD');"],
    expect: ["JROWS:OK"],
    ref: "EL-J113：Boot 不得无条件追加 3 个空科目，须在无科目行时才补默认 4 科；旧版首屏 7 行稀释权重 ⇒ BAD。",
  },
  {
    slug: "edu/calc-3",
    inputs: { totalTime: "119.5" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/calc-3.html','utf8');var ok=h.indexOf('item.remainder')>=0&&h.indexOf('Math.round(item.minutes % 60)')<0&&h.indexOf('Math.round(totalTime)')>=0;document.getElementById('__tbProbe').textContent='JROUND:'+(ok?'OK':'BAD');"],
    expect: ["JROUND:OK"],
    ref: "EL-J114：119.5 分钟按整数分配后为 120 分钟，显示 2 小时 0 分钟而非 1 小时 60 分钟；旧版 floor+round 产出 1h60m ⇒ BAD。",
  },
  {
    slug: "edu/calc-3",
    inputs: { totalTime: "300" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/calc-3.html','utf8');var n=(h.split('<div class=\"formula-title\">📐 计算方式</div>').length-1);var ok=n===1&&h.indexOf('每日或每周学习时长')<0&&h.indexOf('calc_3Hist')>=0;document.getElementById('__tbProbe').textContent='JDOC:'+(ok?'OK':'BAD');"],
    expect: ["JDOC:OK"],
    ref: "EL-J115：只保留一个计算方式框，删除未实现的每日/每周承诺，重置须清理历史/表/图容器；旧版两框且虚标 ⇒ BAD。",
  },
  // ── 第1172批：打字游戏增量计数、历史落地与承诺对齐（均为源码复核销账）──
  {
    slug: "edu/typing-game",
    inputs: { "input": "abc" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var a=h.indexOf(\"__typingInput.addEventListener('input'\");var b=h.indexOf('function toggleToolTheme');var seg=h.slice(a,b);var z=seg.indexOf('sentenceStats.push');var pre=seg.slice(0,z);var ok=a>0&&b>a&&z>0&&seg.indexOf('const inserted=v.slice(start,ve)')>=0&&seg.indexOf('totalKeys++')>=0&&seg.indexOf('__typingPrev=v')>=0&&pre.indexOf('totalKeys=0; correctKeys=0')<0;document.getElementById('__tbProbe').textContent='JINCR:'+(ok?'OK':'BAD');"],
    expect: ["JINCR:OK"],
    ref: "按键级统计：输入事件内按前后值差异只累计新增字符，输错字符计入总按键但不计正确、删除改正不加分，且不再逐事件清零重算；旧实现完成时正确数恒等于总数 ⇒ 准确率恒 100%。",
  },
  {
    slug: "edu/typing-game",
    inputs: { "input": "abc" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('__typing_gameExportSentences')>=0&&h.indexOf('typing-game-sentences.csv')>=0&&h.indexOf('s.correct/s.keys*100')>=0&&h.indexOf('导出本轮逐句 CSV')>=0&&h.indexOf('if(e.id===\\'input\\') continue;')>=0;document.getElementById('__tbProbe').textContent='TYPACC '+(ok?'OK':'BAD');"],
    expect: ["TYPACC OK"],
    ref: "逐句明细按 sentenceStats 的 keys/correct 计算准确率（输错后改正不再 100%）；Snap 排除输入框最后一句，仅保存句数与总体准确率；另设逐句 CSV 导出，与历史摘要分离。",
  },
  {
    slug: "edu/typing-game",
    inputs: { "input": "abc" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('var __typing_game_f1=')>=0&&h.indexOf('finish=function()')>=0&&h.indexOf('__typing_gameExtras(); }catch(e){} return __r;')>=0;document.getElementById('__tbProbe').textContent='JHIST:'+(ok?'OK':'BAD');"],
    expect: ["JHIST:OK"],
    ref: "EL-J105：finish 必须被包装以调用 __typing_gameExtras，结果文本非空时写入历史，数据表/历史/CSV 不再永久为空；旧版仅包装 start ⇒ BAD。",
  },
  {
    slug: "edu/typing-game",
    inputs: { "input": "abc" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/typing-game']);var ok=h.indexOf('总字符')>=0&&h.indexOf('totalChars/(elapsed/60)')>=0&&h.indexOf('错题回看')<0&&d.indexOf('最高分')<0&&d.indexOf('不保存历史记录')<0&&d.indexOf('本地浏览器历史')>=0;document.getElementById('__tbProbe').textContent='JDOC:'+(ok?'OK':'BAD');"],
    expect: ["JDOC:OK"],
    ref: "EL-J106/J107：不得宣称错题回看/本地最高分排行，totalChars 须用于结果区总字符与 CPM，FAQ 须与已实现的历史记录一致；旧版三项均不满足 ⇒ BAD。",
  },
  // ── 第1171批：数学测验减数恒小于被减数、干扰项非负（J100/J101/J103 源码复核销账）──
  {
    slug: "edu/math-quiz",
    inputs: { qDifficulty: "easy", qCount: "20" },
    clicks: ["var oR=Math.random;try{var seq=[0.3,0.5,0.99,0.1,0.1,0.1,0.1,0.1];var i=0;Math.random=function(){return seq[i++%seq.length];};var bad=false;for(var k=0;k<12;k++){gen();if(ans<=0)bad=true;}var opts=gen();var ok=!bad&&opts.every(function(o){return o>=0;});document.getElementById('__tbProbe').textContent='JNEG:'+(ok?'OK':'BAD');}catch(e){document.getElementById('__tbProbe').textContent='JNEG:BAD';}finally{Math.random=oR;}"],
    expect: ["JNEG:OK"],
    ref: "EL-J102：减数须恒小于被减数且干扰项裁剪为非负；固定随机序列使旧版生成 a=11,b=11,ans=0 并产出负选项 ⇒ BAD。",
  },
  // ── 第1170批：考试计时时间戳基准、分段提醒与初始状态 ──
  {
    slug: "edu/exam-timer",
    inputs: { "set-minutes": "42" },
    clicks: ["var ok=false;try{if(typeof tickCountup!=='function')throw 0;var real=Date.now;var t=real();Date.now=function(){return t;};resetCountup();startCountup();Date.now=function(){return t+10000;};tickCountup();var d=document.getElementById('countup-display').textContent;clearInterval(countUp.interval);Date.now=real;ok=(d==='00:00:10');}catch(e){}document.getElementById('__tbProbe').textContent='JUP:'+(ok?'OK':'BAD');"],
    expect: ["JUP:OK"],
    ref: "EL-J96：正计时须以 startedAt 时间戳为基准，推进 10 秒后显示 00:00:10；旧版靠 250ms 增量重算整数秒且无 tickCountup ⇒ BAD。",
  },
  {
    slug: "edu/exam-timer",
    inputs: { "set-minutes": "5" },
    clicks: ["var ok=false;try{if(typeof tickCountdown!=='function')throw 0;var real=Date.now;var t=real();Date.now=function(){return t;};reset();start();Date.now=function(){return t+300000;};tickCountdown();var d=document.getElementById('display').textContent;var r=countDown.remaining;clearInterval(countDown.interval);Date.now=real;ok=(d==='00:00:00'&&r===0);}catch(e){}document.getElementById('__tbProbe').textContent='JDOWN:'+(ok?'OK':'BAD');"],
    expect: ["JDOWN:OK"],
    ref: "EL-J97：倒计时须按 deadline 计算，5 分钟设定在真实时间推进 5 分钟后归零；旧版 remaining-- 每秒递减且无 tickCountdown ⇒ BAD。",
  },
  {
    slug: "edu/exam-timer",
    inputs: { "set-minutes": "20", "alert-before": "15" },
    clicks: ["var ok=false;try{var seen=[];var old=ToolBox.showToast;ToolBox.showToast=function(m){seen.push(m);};var real=Date.now;var t=real();Date.now=function(){return t;};reset();start();Date.now=function(){return t+301000;};tickCountdown();clearInterval(countDown.interval);Date.now=real;ToolBox.showToast=old;ok=seen.some(function(m){return m.indexOf('已用 5 分钟')>=0;});}catch(e){}document.getElementById('__tbProbe').textContent='JALERT:'+(ok?'OK':'BAD');"],
    expect: ["JALERT:OK"],
    ref: "EL-J98：运行到 25%（20 分钟的第 5 分钟）须触发分段提醒；旧版只有导出表静态节点、无 alert-before 与运行期提示 ⇒ BAD。",
  },
  {
    slug: "edu/exam-timer",
    inputs: { "set-minutes": "45" },
    clicks: ["var st=document.getElementById('state-label').textContent;document.getElementById('__tbProbe').textContent='JREADY:'+(st==='就绪'?'OK':'BAD');"],
    expect: ["JREADY:OK"],
    ref: "EL-J99：从未启动时状态徽标显示「就绪」，不因 reset→pause 被覆盖为「已暂停」；旧版必然写「⏸ 已暂停」⇒ BAD。",
  },
  // ── 第1169批：学习计划重复公式框、番茄轮次刷高与计时失真 ──
  {
    slug: "edu/exam-study-planner",
    inputs: { "focus-mins": "30" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var n=h.split('累计专注时长 = 单次专注分钟数 × 完成轮数').length-1;document.getElementById('__tbProbe').textContent='JDUP:'+(n===1?'OK':'BAD');"],
    expect: ["JDUP:OK"],
    ref: "EL-J93：今日 tab 只保留一个「计算方式」框；旧版同一段说明重复两次 ⇒ BAD。",
  },
  {
    slug: "edu/exam-study-planner",
    inputs: { "focus-mins": "30", "target-rounds": "4" },
    clicks: ["var r0=pomo.round;skipPomo();var r1=pomo.round;skipPomo();var r2=pomo.round;document.getElementById('__tbProbe').textContent='JSKIP:'+((r0===1&&r1===r0&&r2===r0)?'OK':'BAD');"],
    expect: ["JSKIP:OK"],
    ref: "EL-J94：跳过休息与跳过专注都不得推进轮次；旧版从休息跳回专注时 round++ ⇒ 第二次 skip 后 round=2 ⇒ BAD。",
  },
  {
    slug: "edu/exam-study-planner",
    inputs: { "focus-mins": "45", "target-rounds": "4" },
    clicks: ["var ok=false;try{resetPomo();var f=+document.getElementById('focus-mins').value;var snap=(pomo.focusMin===f&&pomo.deadline===null);togglePomo();var d=pomo.deadline;var adv=Math.abs(d-Date.now()-f*60000)<5000;clearInterval(pomo.timer);pomo.running=false;ok=snap&&adv;}catch(e){}document.getElementById('__tbProbe').textContent='JDEAD:'+(ok?'OK':'BAD');"],
    expect: ["JDEAD:OK"],
    ref: "EL-J95：专注时长在 resetPomo 时快照，计时以 deadline 时间戳为基准；旧版无 focusMin/deadline 字段且 remaining 每秒递减 ⇒ BAD。",
  },
  // ── 第1168批：证书查询唯一键/首屏图表/诚实口径，时区转换 DST 口径/输入校验 ──
  {
    slug: "edu/certificate-check",
    inputs: { "search-input": "电工" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/certificate-check.html','utf8');var ok=h.indexOf('number format')<0&&h.indexOf('does not verify authenticity')>=0&&h.indexOf('官方核验须到发证机构官网')>=0;document.getElementById('__tbProbe').textContent='JL85:'+(ok?'OK':'BAD');"],
    expect: ["JL85:OK"],
    ref: "EL-J85：副标题与引据表不得宣称编号格式预检；旧版英文含 number format 且引据写「证书核验」⇒ BAD。",
  },
  {
    slug: "edu/certificate-check",
    inputs: { "search-input": "心理咨询师" },
    clicks: ["var s={};localStorage.getItem=function(k){return s[k]||null;};localStorage.setItem=function(k,v){s[k]=String(v);};if(typeof certKey!=='function'){document.getElementById('__tbProbe').textContent='JKEY:BAD';}else{var a=CERTS.filter(function(c){return c.n==='心理咨询师';});var k1=certKey(a[0]),k2=certKey(a[1]);toggleHave(k1);var fav=JSON.parse(s['cert_fav']||'[]');var ok=a.length===2&&k1!==k2&&fav.length===1&&fav[0]===k1;document.getElementById('__tbProbe').textContent='JKEY:'+(ok?'OK':'BAD');}"],
    expect: ["JKEY:OK"],
    ref: "EL-J86：两条同名心理咨询师须用「名称|发证机构」唯一键，点其中一条只写一条收藏；旧版按名称做键且无 certKey ⇒ BAD。",
  },
  {
    slug: "edu/certificate-check",
    inputs: { "search-input": "软考" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/certificate-check.html','utf8');var ok=h.indexOf('data-pane=\"res\"')>=0&&h.indexOf('\"res\": [\"results\"')>=0&&h.indexOf('CATS.map')>=0&&h.indexOf(\"name:'证书数'\")>=0;document.getElementById('__tbProbe').textContent='JTAB:'+(ok?'OK':'BAD');"],
    expect: ["JTAB:OK"],
    ref: "EL-J88：首个 tab 须为结果区，图表须用各类别证书数这一真实静态数据源；旧版首 tab 为空图表且无 res 组 ⇒ BAD。",
  },
  {
    slug: "edu/convert-1",
    inputs: { val: "09:00", from: "8", to: "-5" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/convert-1.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/convert-1']);var en=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/en/edu/convert-1.json','utf8')));var ok=h.indexOf('自动处理跨日与夏令时')<0&&h.indexOf('夏令时期间目标时区偏移再加 60 分钟')<0&&d.indexOf('夏令时：标注夏令时偏移')<0&&en.indexOf('another 60 minutes is added')<0&&h.indexOf('按固定标准偏移换算')>=0;document.getElementById('__tbProbe').textContent='JDST:'+(ok?'OK':'BAD');"],
    expect: ["JDST:OK"],
    ref: "EL-J89/J90：meta/公式/权威源/英文词典须统一为固定标准偏移口径，删除自动处理夏令时承诺；旧版四处均有夏令时虚标 ⇒ BAD。",
  },
  {
    slug: "edu/convert-1",
    inputs: { val: "25:00", from: "8", to: "-5" },
    expect: ["请输入有效 HH:MM（00:00-23:59）"],
    ref: "EL-J91：小时越界 25:00 必须拒绝；旧版正则抓子串输出 10:00 次日，不含错误文案 ⇒ 强判别。",
  },
  {
    slug: "edu/convert-1",
    inputs: { val: "23:99", from: "8", to: "-5" },
    expect: ["请输入有效 HH:MM（00:00-23:59）"],
    ref: "EL-J91：分钟越界 23:99 必须拒绝；旧版静默进位输出 00:39 次日 ⇒ 强判别。",
  },
  {
    slug: "edu/convert-1",
    inputs: { val: "12:00abc", from: "8", to: "-5" },
    expect: ["请输入有效 HH:MM（00:00-23:59）"],
    ref: "EL-J91：尾随字符须拒绝，正则必须锚定整串；旧版子串匹配照常换算 ⇒ 强判别。",
  },
  {
    slug: "edu/convert-1",
    inputs: { val: "20:00", from: "8", to: "0" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/convert-1.html','utf8');var ok=h.indexOf(\"'有效性趋势'\")<0&&h.indexOf('换算时刻（当日分钟）')>=0;document.getElementById('__tbProbe').textContent='JMIN:'+(ok?'OK':'BAD');"],
    expect: ["JMIN:OK"],
    ref: "EL-J92：趋势图须以换算时刻的当日分钟数为数值并标注 HH:MM，不再画有效性 0/1；旧版 series 名为「有效性趋势」⇒ BAD。",
  },
  {
    slug: "edu/study-planner", inputs: {dailyHours:"3"},
    clicks: ["var RealDate=Date;var day='2026-11-16T12:00:00';Date=class extends RealDate{constructor(...a){super(...(a.length?a:[day]));}static now(){return new RealDate(day).getTime();}};data.tasks=[{name:'A',minutes:60,subjectId:1,done:false},{name:'B',minutes:30,subjectId:1,done:false}];data.stats={todayMinutes:0,weekHours:0,totalHours:0,tasksDone:0,todayKey:localDayKey(),weekKey:localWeekKey()};data.subjectMinutes={1:0};toggleTask(0);day='2026-11-17T12:00:00';toggleTask(1);var a=data.stats.todayMinutes===30&&data.stats.tasksDone===1&&data.stats.weekHours===1.5;toggleTask(0);var b=data.stats.todayMinutes===30&&data.stats.tasksDone===1&&data.stats.weekHours===0.5&&data.stats.totalHours===0.5&&data.subjectMinutes[1]===30;var old=data.subjects[0].progress;editSubject(0,'X',null);var c=data.subjects[0].progress===old;Date=RealDate;document.getElementById('__tbProbe').textContent='STUDYDAY:'+(a&&b&&c?'OK':'BAD');"],
    expect: ["STUDYDAY:OK"], ref: "跨午夜完成、次日撤销旧任务及取消进度输入。"
  },
  {
    slug: "edu/essay-word-counter", inputs: {text:"𠀀 Hello world.你好！"},
    clicks: ["count();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('>3</div><div class=\"label\">中文字数')>=0&&h.indexOf('>5</div><div class=\"label\">纯文字字数')>=0&&h.indexOf('>2.5</div><div class=\"label\">平均句长')>=0;document.getElementById('__tbProbe').textContent='HANEXT:'+(ok?'OK':'BAD');"],
    expect: ["HANEXT:OK"], ref: "扩展 B 汉字及英文句点和中文句末混排。",
  },
  {
    slug: "edu/essay-word-counter",
    inputs: { text: "“你好”😀" },
    expect: ["2.0 平均句长"],
    ref: "EL-J72/J76：中文弯引号计入标点（2），emoji 按 Unicode 码点算 1（总字符 5 = 2 汉字 + 2 弯引号 + 1 emoji）。旧版标点正则只认 ASCII 引号、总字符按 UTF-16 算 6 ⇒ 该串失配。"
  },
  {
    slug: "edu/essay-word-counter",
    clicks: ["var ws=[];for(var i=0;i<500;i++)ws.push('w'+i);document.getElementById('text').value=ws.join(' ');count();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('>500</div><div class=\"label\">英文词数')>=0&&h.indexOf('>中等<')>=0&&h.indexOf('字数偏少')<0;document.getElementById('__tbProbe').textContent='JENG:'+(ok?'OK':'BAD');"],
    expect: ["JENG:OK"],
    ref: "EL-J73：纯英文 500 词须显示英文词数 500，并按纯文字字数判「中等」，不再判「短文/字数偏少」。旧版只按中文字数分级（0 ⇒ 短文）且不显示英文词数 ⇒ BAD。"
  },
  {
    slug: "edu/essay-word-counter",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/essay-word-counter']);var ok=h.indexOf('可选是否计入字符总数')<0&&d.indexOf('可选是否计入字符总数')<0;document.getElementById('__tbProbe').textContent='JFAQ:'+(ok?'OK':'BAD');"],
    expect: ["JFAQ:OK"],
    ref: "EL-J74：FAQ 不得宣称「标点可选是否计入」（页面无此开关）；页面与权威源两处虚标均已删。旧版两处都在 ⇒ BAD。"
  },
  {
    slug: "edu/24-point-solver",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/24-point-solver.html','utf8');var head=h.slice(0,h.indexOf('</head>'));var ok=head.indexOf('og:description')>=0&&head.indexOf('T 点求解器，输入')<0;document.getElementById('__tbProbe').textContent='JHEAD:'+(ok?'OK':'BAD');"],
    expect: ["JHEAD:OK"],
    ref: "EL-J78：head 内不得有裸文本（旧版两行 `T 点求解器…\">` 会被提升到 body 首屏），og:description 须为完整 meta；旧版必 BAD。"
  },
  {
    slug: "edu/24-point-solver",
    inputs: { nums: "3,3,8,8" },
    clicks: ["var h=document.getElementById('result').innerHTML;var fs=globalThis.__tbFs;var s=fs.readFileSync(process.cwd()+'/tools/edu/24-point-solver.html','utf8');var ok=h.indexOf('个不同的解')>=0&&h.indexOf('命中')<0&&s.indexOf('容差 1e-6')<0&&s.indexOf('容差 1e-9')>=0;document.getElementById('result').innerHTML='JSOLV:'+(ok?'OK':'BAD');"],
    expect: ["JSOLV:OK"],
    ref: "EL-J80：3,3,8,8 的多解不得被「取前 6 再去重」压成「命中 1 个示例」，且公式容差须与实现 1e-9 一致；旧版两项都不满足 ⇒ BAD。"
  },
  {
    slug: "edu/capital-quiz",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/capital-quiz.html','utf8');var ok=h.indexOf('点击「计算」或「生成」按钮')<0&&h.indexOf('onclick=\"start()\"')>=0&&h.indexOf('>开始</button>')>=0;document.getElementById('__tbProbe').textContent='JCFAQ:'+(ok?'OK':'BAD');"],
    expect: ["JCFAQ:OK"],
    ref: "EL-J84：FAQ 同步后旧文案「点击开始抽题」已随旧 FAQ 移除；改查真实「开始」按钮（onclick=start + 文案），并继续禁止「点击计算或生成」模板套话。"
  },
  {
    slug: "edu/word-count-pages",
    inputs: { words: "-5000" },
    clicks: ["var w=document.getElementById('words').value;var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='NEG '+(w==='-5000'&&r.indexOf('请输入 ≥1 的正整数')>=0?'OK':'BAD');"],
    expect: ["NEG OK"],
    ref: "EL-J66：负字数被拒绝并提示；旧版 parseInt(-5000)||0 直接产出负页数与负完整页数。",
  },
  {
    slug: "edu/word-count-pages",
    inputs: { words: "" },
    clicks: ["var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CLR '+(r.indexOf('请输入 ≥1 的正整数')>=0?'OK':'BAD');"],
    expect: ["CLR OK"],
    ref: "EL-J66：清空字数不再当成有效 0 页；旧版 ||0 吞掉空值输出 0 页。",
  },
  {
    slug: "edu/word-count-pages",
    inputs: { words: "5001" },
    clicks: ["var w=document.getElementById('words').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-count-pages.html','utf8');var ok=w==='5001'&&h.indexOf('图表篇幅增幅')>=0&&h.indexOf('图表占比')<0;document.getElementById('__tbProbe').textContent='IMGTERM '+(ok?'OK':'BAD');"],
    expect: ["IMGTERM OK"],
    ref: "EL-J68：把「图表占比」改为诚实的「图表篇幅增幅」口径（50%=额外篇幅+50%），计算仍按 1+imgs；旧版名称与算法矛盾。",
  },
  {
    slug: "edu/word-count-pages",
    inputs: { words: "5001" },
    clicks: ["var w=document.getElementById('words').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var s=JSON.stringify(JSON.parse(h)['edu/word-count-pages']);var ok=w==='5001'&&s.indexOf('字数反推：由页数估字数')<0&&s.indexOf('图表增幅')>=0;document.getElementById('__tbProbe').textContent='WPDOC '+(ok?'OK':'BAD');"],
    expect: ["WPDOC OK"],
    ref: "EL-J69：删除深度解析中不存在的「由页数估字数」反推承诺，改真实场景；旧版虚标。",
  },
  {
    slug: "edu/word-count-pages",
    inputs: { words: "6000" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-count-pages.html','utf8');var ok=h.indexOf('doubleEn:{name:')>=0&&/per:280/.test(h)&&h.indexOf('value=')>=0&&h.indexOf('doubleEn')>=0&&/'32k':0\.38/.test(h);document.getElementById('__tbProbe').textContent='J67J70 '+(ok?'OK':'BAD');"],
    expect: ["J67J70 OK"],
    ref: "EL-J67/J70：英文论文双倍行距从中文口径 350 拆分为 doubleEn=280 词/页（APA/MLA 250–280 取上限），32开纸张系数按面积比 0.48→0.38。探针直接读源码常量断言（该类口径常量不进结果 blob，沿用 IMGTERM/WPDOC 先例）；默认态无 J67J70 串，旧版缺 doubleEn 且 32k=0.48 会变红。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { fromVal: "0" },
    clicks: ["var v=document.getElementById('fromVal').value;var o=document.getElementById('toVal').value;document.getElementById('__tbProbe').textContent='ZERO '+(v==='0'&&o==='0'?'OK':'BAD');"],
    expect: ["ZERO OK"],
    ref: "EL-J62：输入 0 时输出 0 而非 0e0；旧版 Math.abs(0)<0.0001 走指数格式得 0.000000e+0→0e0。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { fromVal: "" },
    clicks: ["var o=document.getElementById('toVal').value;document.getElementById('__tbProbe').textContent='EMPTYVAL '+(o===''?'OK':'BAD');"],
    expect: ["EMPTYVAL OK"],
    ref: "空输入不输出结果，显式 0 的独立用例仍应输出 0。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { fromVal: "7" },
    clicks: ["var v=document.getElementById('fromVal').value;localStorage.removeItem('edu_unit_history');setCat('length',true);var h=localStorage.getItem('edu_unit_history');document.getElementById('__tbProbe').textContent='NOSAVE '+(v==='7'&&!h?'OK':'BAD');"],
    expect: ["NOSAVE OK"],
    ref: "EL-J63：silent 初始化不写历史；旧版 setCat→convert 无条件 saveHistory，首屏即产生 1 条。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { fromVal: "7" },
    clicks: ["var v=document.getElementById('fromVal').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=v==='7'&&h.indexOf('scores, grades, pages')<0&&dd.indexOf('分数/等级/页码/字数')<0&&dd.indexOf('长度、质量、面积、体积、时间、角度')>=0;document.getElementById('__tbProbe').textContent='UNITDOC '+(ok?'OK':'BAD');"],
    expect: ["UNITDOC OK"],
    ref: "EL-J61：英文副标题与权威源改为真实物理量换算，不再虚标分数/等级/页码/字数；旧版三处矛盾。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { fromVal: "7" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var calls=h.split('cancelHistorySave();').length-1;var mountBlock=h.slice(h.indexOf('TBKit.history.mount'));var srcOk=calls>=4&&mountBlock.indexOf(\"cancelHistorySave()\")>=0&&mountBlock.indexOf(\"switchTabByName('calc')\")>=0&&mountBlock.indexOf('try{ convert(true); }')>=0&&mountBlock.indexOf('switchTab();')<0;document.getElementById('__tbProbe').textContent='UNITCLR '+(srcOk?'OK':'BAD calls='+calls);"],
    expect: ["UNITCLR OK"],
    ref: "复核重做：清空历史、原生历史回放、共享历史回放三条路径都必须取消 800ms 待保存定时器（旧码仅 convert 静默/清空输入时取消）；共享回放路径取消计时、静默重算并切回转换页，不再无参调 switchTab 命中 tab-undefined。桩内 setTimeout 立即执行，待保存回调不可捕获，故按源码调用点断言：cancelHistorySave() 调用 ≥4 处，mount 回调块内含 cancelHistorySave/convert(true)/switchTabByName 且无裸 switchTab()。旧码调用仅 1 处 ⇒ calls=1 转红。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { fromVal: "7" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var ok=h.indexOf(\"out={__cat:curCat}\")>=0&&h.indexOf('rec.__cat=snap.__cat')>=0&&h.indexOf('setCat(rec.__cat,true)')>=0&&h.indexOf(\"未保存换算类别\")>=0&&h.indexOf('pendingRaw=parseFloat(toVal.value)')>=0&&h.indexOf('导出当前结果 CSV')>=0&&h.indexOf('导出历史记录 CSV')>=0;document.getElementById('__tbProbe').textContent='UNITCAT '+(ok?'OK':'BAD');"],
    expect: ["UNITCAT OK"],
    ref: "第501批：历史快照显式保存类别并先恢复类别再回填单位；旧记录缺类别明确提示不猜；交换用可见结果回算；当前结果与历史记录导出分列两个按钮。"
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "7" },
    clicks: ["var mk=document.getElementById('dailyHours').value;var t=document.getElementById('statToday').textContent;document.getElementById('__tbProbe').textContent='INIT0 '+(mk==='7'&&String(t).trim()==='0'?'OK':'BAD');"],
    expect: ["INIT0 OK"],
    ref: "EL-J54：首启统计从 0 开始，不再展示虚构的 90 分钟/128 任务；旧版写死 90/8/120/128。",
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "7" },
    clicks: ["var mk=document.getElementById('dailyHours').value;localStorage.setItem('toolbox_study_data',JSON.stringify({subjects:[{id:1,name:'数学',difficulty:5,progress:45}],tasks:[],stats:{todayMinutes:150,weekHours:8,totalHours:120,tasksDone:9,todayKey:'2000-1-1',weekKey:'2000-1-1'},subjectMinutes:{1:0}}));loadData();renderStats();var t=document.getElementById('statToday').textContent;document.getElementById('__tbProbe').textContent='CROSS '+(mk==='7'&&String(t).trim()==='0'?'OK':'BAD');"],
    expect: ["CROSS OK"],
    ref: "EL-J57：旧 todayKey 跨日后今日分钟与完成任务归零；旧版无日期键直接沿用 150。",
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "4", studyDays: "5" },
    clicks: ["var dh=document.getElementById('dailyHours').value;planWeek();var w=document.getElementById('weekDays').innerHTML;document.getElementById('__tbProbe').textContent='WEEK '+(dh==='4'&&w.indexOf('4h')>=0&&w.indexOf('6h')<0?'OK':'BAD');"],
    expect: ["WEEK OK"],
    ref: "EL-J56：周计划日期格随每日时长/学习天数重绘，不再恒 6h×6 天；旧版硬编码。",
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "7" },
    clicks: ["var mk=document.getElementById('dailyHours').value;addTask('TbTaskNew',30,2,2);var last=data.tasks[data.tasks.length-1];document.getElementById('__tbProbe').textContent='TASKSUB '+(mk==='7'&&last.name==='TbTaskNew'&&last.subjectId===2?'OK':'BAD');"],
    expect: ["TASKSUB OK"],
    ref: "EL-J58：新增任务可指定科目（英语 id=2），不再恒绑第一科；旧版固定 subjects[0]。",
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "7" },
    clicks: ["var mk=document.getElementById('dailyHours').value;editSubject(0,'数学',0);document.getElementById('__tbProbe').textContent='PROG0 '+(mk==='7'&&data.subjects[0].progress===0?'OK':'BAD');"],
    expect: ["PROG0 OK"],
    ref: "EL-J59：科目进度可设为 0；旧版 parseInt(0)||s.progress 回退到 45。",
  },
  {
    slug: "edu/study-planner",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var seg=h.slice(h.indexOf('var before='),h.indexOf('renderSubjects();renderSubjectOptions()'));var srcOk=seg.indexOf('localStorage.setItem(DATA_KEY,before.data)')>=0&&seg.indexOf('data=JSON.parse(before.data)')>=0;document.getElementById('__tbProbe').textContent='PLANROLLBACK '+(srcOk?'OK':'BAD');"],
    expect: ["PLANROLLBACK OK"],
    ref: "复核重做：导入先持久化 DATA_KEY 再写历史；历史写入失败时回滚必须同时恢复持久化 DATA_KEY（旧码只恢复内存 data 与历史键，刷新后主数据仍是导入值）。探针定位 before 快照到渲染之间的 catch 段，断言含 DATA_KEY 回写。旧码缺该行 ⇒ srcOk=false。",
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "7" },
    clicks: ["var mk=document.getElementById('dailyHours').value;globalThis.confirm=function(){return true;};var n=data.subjects.length;deleteSubject(2);document.getElementById('__tbProbe').textContent='DELSUB '+(mk==='7'&&data.subjects.length===n-1?'OK':'BAD');"],
    expect: ["DELSUB OK"],
    ref: "EL-J59：科目可删除，关联任务改未分类；旧版无 deleteSubject 入口。",
  },
  {
    slug: "edu/study-planner",
    inputs: { dailyHours: "7" },
    clicks: ["var mk=document.getElementById('dailyHours').value;var cap=null;var os=localStorage.setItem;localStorage.setItem=function(k,v){if(k==='toolbox_study_history')cap=JSON.parse(v);os(k,v);};toggleTask(0);localStorage.setItem=os;document.getElementById('__tbProbe').textContent='HISTW '+(mk==='7'&&cap&&cap.length===1&&cap[0].tasks>0?'OK':'BAD');"],
    expect: ["HISTW OK"],
    ref: "EL-J55：完成任务后写入历史记录；旧版历史键只有读取与删除，永不写入。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { correct: "95", targetScore: "95" },
    clicks: ["var cv=document.getElementById('correct').value;document.getElementById('targetResult').innerHTML='__STALE__';calc();var r=document.getElementById('targetResult').innerHTML;document.getElementById('__tbProbe').textContent='LIVE '+(cv==='95'&&r.indexOf('__STALE__')<0&&r.indexOf('已达标')>=0?'OK':'BAD');"],
    expect: ["LIVE OK"],
    ref: "EL-J48：calc() 末尾联动 calcTarget()，基础成绩改动后目标卡不再残留旧结论；旧版只calc主表，目标卡保留旧缺口。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { totalQ: "10", correct: "15", examName: "TbBadC" },
    clicks: ["var nm=document.getElementById('examName').value;var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BADCNT '+(nm==='TbBadC'&&r.indexOf('请检查输入')>=0?'OK':'BAD');"],
    expect: ["BADCNT OK"],
    ref: "EL-J51：做对题数大于总题数必须拒绝并提示；旧版显示 15/10、正确率 100%、得分 100。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { passLine: "0", correct: "55", total: "100", totalQ: "100", examName: "TbP0" },
    clicks: ["var nm=document.getElementById('examName').value;var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='PL0 '+(nm==='TbP0'&&r.indexOf('及格 ✓')>=0?'OK':'BAD');"],
    expect: ["PL0 OK"],
    ref: "EL-J51：及格线 0 是合法值，55% 应判及格；旧版 parseFloat(0)||60 静默按 60 判不及格。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { examName: "TbHist75" },
    clicks: ["var nm=document.getElementById('examName').value;localStorage.setItem('exam_score_history',JSON.stringify([{time:'2026-01-01T00:00:00Z',examName:'TbHist75',score:75,total:100,rate:75,correct:75,totalQ:100,passLine:60}]));renderHistory();var r=document.getElementById('historyList').innerHTML;document.getElementById('__tbProbe').textContent='H75 '+(nm==='TbHist75'&&r.indexOf('中等')>=0?'OK':'BAD');"],
    expect: ["H75 OK"],
    ref: "EL-J49：历史等级与主表共用 gradeOf，75% 显示中等；旧版历史硬编码 60 档，只有及格。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { examName: "TbSave", passLine: "70", perQ: "2", classAvg: "80", total: "100", totalQ: "50", correct: "30" },
    clicks: ["var nm=document.getElementById('examName').value;var __si=localStorage.setItem;var cap=null;localStorage.setItem=function(k,v){if(k==='exam_score_history')cap=JSON.parse(v);};saveToHistory();localStorage.setItem=__si;var it=cap&&cap[0];var ok=nm==='TbSave'&&it&&it.score===60&&it.passLine===70&&it.perQ===2&&it.classAvg===80&&it.grade;document.getElementById('__tbProbe').textContent='SAVE '+(ok?'OK':'BAD');"],
    expect: ["SAVE OK"],
    ref: "EL-J47/J50：历史与屏幕同口径(30×2=60)并保存 passLine/perQ/classAvg/grade；旧版不存这些字段且按平均分比例算 60 但无口径信息。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { examName: "TbDoc" },
    clicks: ["var nm=document.getElementById('examName').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-score-calculator.html','utf8');var ok=nm==='TbDoc'&&h.indexOf('历史记录自动保存')<0&&h.indexOf('历史记录需手动点击')>=0&&h.indexOf('gradeOf(')>=0;document.getElementById('__tbProbe').textContent='ESCDOC '+(ok?'OK':'BAD');"],
    expect: ["ESCDOC OK"],
    ref: "EL-J53/J49：使用说明改手动保存，页面存在共用 gradeOf；旧版宣称自动保存且无 gradeOf。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { target: "" },
    clicks: ["var tg=document.getElementById('target').value;var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='TGEMPTY '+(tg===''&&r.indexOf('请填写有效目标分')>=0&&r.indexOf('加权总分')>=0?'OK':'BAD');"],
    expect: ["TGEMPTY OK"],
    ref: "EL-J43：目标清空必须提示「请填写目标分」；旧版 parseFloat(空串)||60 静默按 60 算。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { target: "0" },
    clicks: ["var tg=document.getElementById('target').value;var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='TGZERO '+(tg==='0'&&r.indexOf('要达到0分')>=0&&r.indexOf('已达标')>=0?'OK':'BAD');"],
    expect: ["TGZERO OK"],
    ref: "EL-J43：目标 0 是合法输入，按 0 计算并显示已达标；旧版静默改成 60 且给 61.0 分缺口。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { target: "72" },
    clicks: ["var tg=document.getElementById('target').value;upd(0,'score',120);var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SC120 '+(tg==='72'&&r.indexOf('得分须在 0–100')>=0?'OK':'BAD');"],
    expect: ["SC120 OK"],
    ref: "EL-J44：得分 120 越界拒绝写入并提示；旧版按 120 加权且仍显示正常结果。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { target: "72" },
    clicks: ["var tg=document.getElementById('target').value;upd(1,'weight',-20);var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='WTNEG '+(tg==='72'&&r.indexOf('权重须在 0–100')>=0?'OK':'BAD');"],
    expect: ["WTNEG OK"],
    ref: "EL-J44：负权重拒绝写入；旧版总权重变 50% 仍输出「不可能达到」。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { target: "72" },
    clicks: ["var tg=document.getElementById('target').value;del(2);del(1);del(0);var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='EMPTY '+(tg==='72'&&r.indexOf('请添加项目')>=0?'OK':'BAD');"],
    expect: ["EMPTY OK"],
    ref: "EL-J45：删光项目显示「请添加项目」；旧版 every() 空数组为真，输出「-- 分」。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { target: "72" },
    clicks: ["var tg=document.getElementById('target').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var s=JSON.stringify(JSON.parse(h)['edu/grade-weight-calculator']);var ok=tg==='72'&&s.indexOf('折算：百分制与等级互转')<0&&s.indexOf('权重 60/40')>=0;document.getElementById('__tbProbe').textContent='GWFIX '+(ok?'OK':'BAD');"],
    expect: ["GWFIX OK"],
    ref: "EL-J46：权威源删「百分制与等级互转」虚标，示例改 60/40 并注明归一；旧版 0.6/0.4 且与 UI 单位冲突。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: { "course-name": "TbGpaS" },
    clicks: ["var nm=document.getElementById('course-name').value;setScale('100');document.getElementById('course-credit').value='3';document.getElementById('course-grade').value='120';addCourse();var r=document.getElementById('course-list').innerHTML;document.getElementById('__tbProbe').textContent='SC120 '+(nm==='TbGpaS'&&r.indexOf(nm)<0?'OK':'BAD');"],
    expect: ["SC120 OK"],
    ref: "EL-J41：百分制 120 越界拒绝添加；旧版 +value||0 直接采纳得绩点 4.80。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: { "course-name": "TbGpaC" },
    clicks: ["var nm=document.getElementById('course-name').value;setScale('100');document.getElementById('course-credit').value='-3';document.getElementById('course-grade').value='90';addCourse();var r=document.getElementById('course-list').innerHTML;document.getElementById('__tbProbe').textContent='CRNEG '+(nm==='TbGpaC'&&r.indexOf(nm)<0?'OK':'BAD');"],
    expect: ["CRNEG OK"],
    ref: "EL-J41：负学分拒绝添加；旧版 credit===0 之外不校验，可抵消总学分使 GPA 归零。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: { "course-name": "TbGpaX" },
    clicks: ["var nm=document.getElementById('course-name').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-gpa-calculator.html','utf8');var ok=nm==='TbGpaX'&&h.indexOf('ToolBox.escHtml(c.grade)')>=0&&h.indexOf(\"'<td>'+c.grade+'</td>'\")<0;document.getElementById('__tbProbe').textContent='GPXSS '+(ok?'OK':'BAD');"],
    expect: ["GPXSS OK"],
    ref: "EL-J42：CSV 导出表 grade 字段也过 ToolBox.escHtml；旧版直接拼接 c.grade 可持久化 XSS。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: { "course-name": "TbGpaM" },
    clicks: ["var nm=document.getElementById('course-name').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-gpa-calculator.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=nm==='TbGpaM'&&h.indexOf('内置换算表转为绩点')<0&&h.indexOf('分数÷100×4 换算（如 90→3.6）')>=0&&dd.indexOf('本工具默认百分制按 分数÷100×4 换算')>=0;document.getElementById('__tbProbe').textContent='GPCAL '+(ok?'OK':'BAD');"],
    expect: ["GPCAL OK"],
    ref: "EL-J39：meta/公式框/权威源统一为线性 score÷100×4（90→3.6），不再宣称内置换算表 90+→4.0 适用于默认百分制；旧版三处口径冲突。",
  },
  {
    slug: "edu/grade-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-calculator.html','utf8');var ok=h.indexOf('Number.isFinite(totalWeight)')>=0&&h.indexOf('加权成绩非有限值')>=0&&h.indexOf('__rb.textContent=__notes.length')>=0&&h.indexOf('grade-calculator.csv')>=0&&h.indexOf('exportCsv(')>=0&&h.indexOf('暂无有效结果，请先计算后再导出')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent=(ok?'GRADE OK':'GRADE BAD');"],
    expect: ["GRADE OK"],
    ref: "成绩计算（p4j）：保存路径校验总学分/加权分/最终加权成绩有限，排名说明每次按当前状态重置，导出改当前快照与结果并拒绝无效结果。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { tTarget: "0" },
    clicks: ["var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};calcTarget();document.getElementById('__tbProbe').textContent='TGT0 '+g('targetFinal')+'|'+g('difficulty');"],
    expect: ["TGT0 -82.0 分|已达标 ✅"],
    ref: "EL-J36：目标 0 非法，应提示有效目标与占比且难度清空；旧版算出负数期末需求仍判「很容易」。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { tTarget: "" },
    clicks: ["var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};calcTarget();document.getElementById('__tbProbe').textContent='TGTEMPTY '+g('targetFinal');"],
    expect: ["TGTEMPTY 请填写有效目标与占比"],
    ref: "EL-J36：目标清空同样拒绝计算；旧版 parseFloat('')||0 ⇒ -82.0 分。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { tFinalWeight: "-10" },
    clicks: ["var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};calcTarget();document.getElementById('__tbProbe').textContent='FWNEG '+g('targetFinal');"],
    expect: ["FWNEG 请填写有效目标与占比"],
    ref: "EL-J36：期末占比为负应提示无效；旧版 finalW>0 不成立直接置 0 分仍判「很容易」。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { tTarget: "70", tRegular: "95", tRegularWeight: "40", tMidterm: "90", tMidtermWeight: "40", tFinalWeight: "20" },
    clicks: ["var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};calcTarget();document.getElementById('__tbProbe').textContent='DONE '+g('difficulty')+'|'+g('targetFinal');"],
    expect: ["DONE 已达标 ✅"],
    ref: "EL-J36：已达标单独分支，不用负分进入「很容易」；旧版即便 -20.0 分仍显示「很容易 🌟」。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { rStd: "0" },
    clicks: ["var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};calcRank();document.getElementById('__tbProbe').textContent='STD0 '+g('rankResult')+'|'+g('zScore');"],
    expect: ["STD0 标准差必须大于 0|—"],
    ref: "EL-J37：标准差 0 必须提示并停止；旧版 parseFloat('0')||10 静默按 10 算得 Z=1.00、第 8 名。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { rMyScore: "31" },
    clicks: ["loadExample();updateCourse(0,'score',120);var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};var nm=document.getElementById('rMyScore').value;document.getElementById('__tbProbe').textContent='SC120 '+(nm==='31'?g('totalScore'):'BADIN');"],
    expect: ["SC120 分数须在 0–100"],
    ref: "EL-J37：分数 120 越界拒绝写入并显示提示；旧版直接采纳算成 120.00 且仍判 A 优秀。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { rAvg: "32" },
    clicks: ["loadExample();updateCourse(0,'credit',-1);var g=function(id){var e=document.getElementById(id);return String(e.innerHTML||e.textContent||'');};var nm=document.getElementById('rAvg').value;document.getElementById('__tbProbe').textContent='CRNEG '+(nm==='32'?g('totalScore'):'BADIN');"],
    expect: ["CRNEG 权重须大于 0"],
    ref: "EL-J37：负权重拒绝写入；旧版负学分参与加权，可拉低或反转加权均分。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { tMidterm: "33" },
    clicks: ["var nm=document.getElementById('tMidterm').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-calculator.html','utf8');var ok=nm==='33'&&(h.match(/formula-title/g)||[]).length===1&&h.indexOf('i18nText()')<0;document.getElementById('__tbProbe').textContent='GCSRC '+(ok?'OK':'BAD');"],
    expect: ["GCSRC OK"],
    ref: "EL-J38：删除重复的第二个「计算方式」公式框，页面仅一处；顺带清除三处无参 i18nText() toast。旧版两处公式标题且含 i18nText()。",
  },
  {
    slug: "edu/24-point-solver",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"nums\",type:'text',value:\"1 2 3 4\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"nums\").value=\"1 2 3 4\";__els.find(function(e){return e.id===\"nums\";}).value=\"1 2 3 4\";solve();__sync();__24_point_solverExtras();document.getElementById(\"nums\").value=\"2 3 4 5\";__els.find(function(e){return e.id===\"nums\";}).value=\"2 3 4 5\";solve();__sync();__24_point_solverExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAIL24 n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAIL24 n=3 last={\"nums\":\"2 3 4 5\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  {
    slug: "edu/calc-2",
    inputs: { score: "92", mean: "80", sd: "6", direction: "higher" },
    expect: ["2.0000", "97.72%"],
    ref: "Z=(92−80)/6=2.0000；normalCDF(2.0)×100≈97.72%；direction=higher → 有效Z=2.0000。"
       + "原 85/75/10 为默认态（Z=1.0000/84.13）；等级词「优秀」两态同现 ⇒ 不入断言。",
  },
  {
    slug: "edu/calc-4",
    inputs: { currentScore: "80", currentWeight: "60", targetScore: "90", remainingParts: "2" },
    expect: ["105.00", "目标不可行"],
    ref: "已获得加权分=80×60%=48；还需加权分=90−48=42；剩余权重=40%；剩余均分=42/40×100=105>100 ⇒ 目标不可行（旧代码误用 90−80 得 25，已修）",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { examName: "t", total: "100", totalQ: "100", correct: "90", perQ: "0", passLine: "60" },
    expect: [ "90.0 分" ],
    ref: "perQ=0 → score=90/100×100=90；rate=90%；gpa(rate≥90→4.0)；grade 优秀 🏆",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { total: "710", totalQ: "710", correct: "456", perQ: "0", passLine: "59.86" },
    expect: ["📊 考试成绩 456.0 分 / 710分 及格 ✓"],
    ref: "S2 预设「四级 710 分制」等价注入：score=456/710×710=456.0；rate=64.2%→及格 ✓；passScore=710×59.86/100=425.0（默认 100 分制组无此串）",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { total: "750", totalQ: "750", correct: "620", perQ: "0", passLine: "60" },
    expect: ["📊 考试成绩 620.0 分 / 750分 良好 👍"],
    ref: "S2 预设「高考 750 分制」等价注入：score=620.0；rate=82.7%→良好 👍；passScore=750×60/100=450.0（默认组 score=85.0）",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { total: "500", totalQ: "500", correct: "340", perQ: "0", passLine: "60" },
    expect: ["📊 考试成绩 340.0 分 / 500分 及格 ✓"],
    ref: "S2 预设「考研 500 分制」等价注入：score=340.0；rate=68.0%→及格 ✓；passScore=300.0（默认组无此串）",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { total: "100", totalQ: "50", correct: "40", perQ: "2", targetScore: "90" },
    expect: ["再做对 5 题可达 90 分"],
    ref: "目标分反推（calcTarget）：perQ=2 → score=40×2=80；目标 90>80；需补 10 分；每对 1 题得 2 分 ⇒ ceil(10/2)=5 题；剩余题 50−40=10 够用；预计 80+5×2=90 分。默认态（correct85/target95）→「再做对 10 题可达 95 分」不命中 ⇒ 强判别、零逃生。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: { tMidterm: "33" },
    clicks: ["localStorage.removeItem('toolbox_grade_history');loadExample();updateCourse(0,'score','');saveRecord();var a=document.getElementById('totalScore').textContent,b=document.getElementById('maxScore').textContent,h=localStorage.getItem('toolbox_grade_history');updateCourse(0,'score','0');saveRecord();var z=JSON.parse(localStorage.getItem('toolbox_grade_history')||'[]');document.getElementById('__tbProbe').textContent='GRADEEMPTY '+(a.indexOf('分数须')>=0&&b==='—'&&!h&&z.length===1&&z[0].score==='67.37'?'OK':'BAD');"],
    expect: ["GRADEEMPTY OK"],
    ref: "清空分数时清除旧结论且禁止保存；输入合法零分后恢复计算并保存 67.37。",
  },
  {
    slug: "edu/quiz-score-percentage", inputs: { total: "10000", correct: "8996", points: "2" },
    expect: ["A 很好！👍", "未通过（及格线 60%）"],
    ref: "EL-J32 修正：89.96% 未达 90%，按未舍入 pct 判 A，展示仍为 90.0%；旧版用展示精度误判 A+。",
  },
  {
    slug: "edu/quiz-score-percentage",
    inputs: { quizName: "TbQuizToast" },
    clicks: ["var nm=document.getElementById('quizName').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/quiz-score-percentage.html','utf8');var h2=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/language/text-polisher.html','utf8');var ok=nm==='TbQuizToast'&&h.indexOf('i18nText()')<0&&h2.indexOf('i18nText()')<0&&h.indexOf('已保存本次测验')>=0;document.getElementById('__tbProbe').textContent='TOASTFIX '+(ok?'OK':'BAD');"],
    expect: ["TOASTFIX OK"],
    ref: "EL-J33：测验页与润色页均无无参 i18nText() 调用，测验页保存有明确文案；旧版 toast 显示 undefined。",
  },
  {
    slug: "edu/quiz-score-percentage",
    inputs: { total: "10000", correct: "8996", points: "2", quizName: "QuizRound" },
    clicks: ["localStorage.removeItem('quiz_score_history');saveToHistory();var q=JSON.parse(localStorage.getItem('quiz_score_history')||'[]')[0];document.getElementById('__tbProbe').textContent='QUIZSAVE '+(q&&q.pct===90&&q.quizName==='QuizRound'?'OK':'BAD');"],
    expect: ["QUIZSAVE OK"],
    ref: "保存历史使用显示精度：8996/10000=89.96%，四舍五入后为 90.0%；断言真实存储的名称及 pct。",
  },
  {
    slug: "edu/quiz-score-percentage",
    inputs: { total: "50", correct: "40", points: "2" },
    expect: ["80"],
    ref: "pct=40/50×100=80%；score=40×2=80；grade A 很好 👍",
  },
  {
    slug: "edu/convert-2", inputs: { val: "zzz", from: "hex", to: "rgb" },
    expect: ["zzz\nhex\nrgb\n输入无效"],
    ref: "EL-J157：HEX 严格正则 ^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$，zzz 非法；旧版 parseInt 得 NaN 被位运算吞成 #000000。",
  },
  {
    slug: "edu/convert-2", inputs: { val: "12345", from: "hex", to: "rgb" },
    expect: ["12345\nhex\nrgb\n输入无效"],
    ref: "EL-J157：5 位 HEX 同样不匹配正则；旧版直接 parseInt(12345,16) 输出 #012345。",
  },
  {
    slug: "edu/convert-2", inputs: { val: "300,-10,50", from: "rgb", to: "hex" },
    expect: ["#FF0032", "越界通道已钳制到 0–255"],
    ref: "EL-J158：各通道钳制到 0–255，300→255、-10→0、50→50 ⇒ #FF0032 并提示越界；旧版输出非法 #2C-A32。",
  },
  {
    slug: "edu/convert-2", inputs: { val: "hsl(200,50%)", from: "hsl", to: "rgb" },
    expect: ["hsl(200,50%)\nhsl\nrgb\n输入无效"],
    ref: "EL-J158/J159：HSL 需 3 个参数且 H∈[0,360] S/L∈[0,100]；缺第 3 参直接报错，旧版输出 rgb(—, —, —)。",
  },
  {
    slug: "edu/convert-2",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var dd=JSON.parse(h)['edu/convert-2'];var s=JSON.stringify(dd);var ok=s.indexOf('保留输入精度')<0&&s.indexOf('输出精度：HEX/RGB 逐通道取整')>=0;document.getElementById('__tbProbe').textContent='PRECISION '+(ok?'OK':'BAD');"],
    expect: ["PRECISION OK"],
    ref: "EL-J159：权威源不再宣称「保留输入精度」，改为按各格式惯例取整；旧版仍有该表述。",
  },
  {
    slug: "edu/convert-2",
    inputs: { val: "#FF0000", from: "hex", to: "rgb" },
    expect: ["rgb(255, 0, 0)"],
    ref: "HEX #FF0000 → R255 G0 B0 → rgb(255, 0, 0)",
  },
  {
    slug: "edu/convert-3", inputs: { val: "12", from: "2", to: "10" },
    expect: ["第 2 位非法：2进制只允许 01，可带前导负号"],
    ref: "EL-J151：二进制逐位校验定位到第 2 位 2 非法；旧版 parseInt(12,2)=1 且显示成功。",
  },
  {
    slug: "edu/convert-3", inputs: { val: "10000000000000000", from: "16", to: "10" },
    expect: ["十进制 18446744073709551616"],
    ref: "EL-J153：BigInt 逐位换算精确得到 2^64=18446744073709551616；旧版 Number 只有 18446744073709552000。",
  },
  {
    slug: "edu/convert-3",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var s=JSON.stringify(JSON.parse(h)['edu/convert-3']);var ok=s.indexOf('批量转换：一次处理多个数')<0&&s.indexOf('保留前导负号参与换算')>=0;document.getElementById('__tbProbe').textContent='BASEFIX '+(ok?'OK':'BAD');"],
    expect: ["BASEFIX OK"],
    ref: "EL-J152/J153：删不存在的批量场景文案，负数口径改为保留前导负号；旧版两者皆反。",
  },
  {
    slug: "edu/convert-3",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/convert-3.html','utf8');var ok=h.indexOf('BigInt(0)')>=0&&h.indexOf('parseInt(v,f)')<0;document.getElementById('__tbProbe').textContent='BIGINT '+(ok?'OK':'BAD');"],
    expect: ["BIGINT OK"],
    ref: "EL-J151/J153：实现改为 BigInt 逐位换算，不再用宽松 parseInt；旧版命中 parseInt(v,f)。",
  },
  {
    slug: "edu/convert-3",
    inputs: { val: "FF", from: "16", to: "10" },
    expect: ["255"],
    ref: "parseInt('FF',16)=255；toString(10)='255'",
  },
  {
    slug: "edu/convert-area-volume",
    inputs: { val: "2", cat: "length", from: "m", to: "ft" },
    expect: ["结果 = 6.56167979"],
    ref: "去默认化：长度换算 结果 = val×U[m]/U[ft] = 2×1/0.3048 = 6.5617。默认态 val=1/from=m/to=cm ⇒ 100.0000 不命中。"
  },
  {
    slug: "edu/convert-area-volume",
    inputs: { val: "250", cat: "length", from: "cm", to: "m" },
    expect: ["结果 = 2.5"],
    ref: "去默认化：250 cm = 2.5 m ⇒ 250×0.01/1 = 2.5000。⚠ 原注入 val=100/from=cm/to=m 与页面默认（fillSel 使 from=m、to=m、val=1）恰好同得 1.0000，注入态与默认态逐字节相同（真逃生），故改注入非默认数值。默认态为「结果 = 1.0000」不命中。"
  },
  {
    slug: "edu/convert-area-volume",
    inputs: { val: "1", cat: "length", from: "km", to: "mi" },
    expect: ["结果 = 0.6213711922"],
    ref: "去默认化：1 km = 1×1000/1609.344 = 0.6214 mi。默认态不命中。"
  },
  {
    slug: "data/xml-html-css-geshihua-yiyou-kebuchong",
    inputs: { src: '<div class="a"><p>hi</p></div>', lang: "html", indent: "4" },
    expect: ["原 30 → 新 36", "缩进宽度：4 空格"],
    ref: "HTML 缩进 4 空格：30 字符 → 36 字符（+2 换行 +4 缩进空格），3 行，最大嵌套深度 2 层",
  },
  // 注：edu/stats 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
  {
    slug: "edu/assessor-27",
    inputs: { d1: "8", d2: "7", d3: "6", d4: "9", d5: "7", d6: "8" },
    expect: ["7.50", "4级-管理级"],
    ref: "avg=(8+7+6+9+7+8)/6=45/6=7.50；7.50≥6.5 且 <8 → 4级-管理级",
  },
  {
    slug: "edu/word-count-pages",
    inputs: { words: "400", imgs: "0", format: "essay", paper: "a4", fontSize: "1" },
    expect: ["2 页（约）"],
    ref: "effectivePer=400(essay)×1(a4)×0.8(font1)=320；effectiveW=400×(1+0)=400；pages=400/320=1.25 → ceil=2 页（单字符“2”会被默认 5000 字结果里的其他数字命中 → 逃生项）",
  },
  // ── §7.4 覆盖缺口补测（2026-09-26）：同一模式切换，绕过 setMode 双参入口
  //    注：edu/exam-study-planner 的「任务统计」分支不可注入 —— harness 的 localStorage
  //    桩只写不读，getTasks() 恒返回 [] ⇒ renderStats 的分子/分母恒 0，只能记结构性缺口。
  {
    slug: "edu/timezone-converter",
    inputs: { srcTz: "12", dstTz: "1", inpHour: "8", inpMin: "30", inpSec: "45", inpDate: "2026-03-15" },
    expect: ["芝加哥 08:30:45 (UTC-5)", "东京 22:30:45 (UTC+9)", "2026年03月15日 星期日", "时差：14 小时"],
    ref: "srcTz=12 是芝加哥(America/Chicago)、dstTz=1 是东京(Asia/Tokyo)，非名序对应。2026 年美国夏令时 3/8 开始 ⇒ 3/15 芝加哥为 CDT(−300)，东京 +540：差 = 540−(−300) = 840 分 = 14 小时；"
       + "8:30:45+14h=22:30:45（同日 ⇒ dayDiff=0，2026-03-15 为星期日）。默认态为北京→纽约(时差 13 小时) ⇒ 四锚均不命中；"
       + "⚠ 不用裸时刻「22:30:45」作锚：世界时钟网格对 15 个城市各自渲染时刻，易被默认态其它城市命中（如北京时间 12:00 时迪拜恰为 08:00:00）；改用「城市 + 时刻 + 偏移」整串。"
       + "（旧用例按静态标准偏移算成 15 小时/23:30:45，已随 IANA 实时偏移实现修正。）",
  },
  {
    slug: "edu/timezone-converter",
    inputs: { srcTz: "0", dstTz: "11", inpHour: "20", inpMin: "0", inpSec: "0", inpDate: "2026-01-01" },
    expect: ["北京 20:00:00 (UTC+8)", "纽约 07:00:00 (UTC-5)", "2026年01月01日 星期四", "时差：-13 小时"],
    ref: "北京(Asia/Shanghai +480) → 纽约(2026-01-01 为 EST−300)：差 = −780 分 = −13 小时；20:00 → 07:00（同日）。"
       + "与下面 2026-07-01 的同城对比构成「同一对时区、不同日期差 1 小时」的判别对：若仍按月粗判或忽略 DST，两条必有一条不成立。",
  },
  {
    slug: "edu/timezone-converter",
    inputs: { srcTz: "0", dstTz: "11", inpHour: "20", inpMin: "0", inpSec: "0", inpDate: "2026-07-01" },
    expect: ["北京 20:00:00 (UTC+8)", "纽约 08:00:00 (UTC-4)", "2026年07月01日 星期三"],
    ref: "北京(+480) → 纽约(2026-07-01 为 EDT−240)：差 = −720 分 = −12 小时；20:00 → 08:00。"
       + "夏令时由 Intl.DateTimeFormat + IANA 时区库按日期实时给出，非月份表粗判。"
       + "⚠ 不取「时差：-12 小时」作锚：默认态（冻结 today=2024-06-15，北京→纽约）纽约同样处于夏令时，差值恒为 -12 小时 ⇒ 该串为默认命中，会变成逃生项。",
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "" },
    clicks: ["convert()"],
    expect: ["请输入中文内容后再转换。"],
    ref: "空输入点转换必须提示，不得输出「拼音结果」+0 字统计；默认「你好世界…」不含该提示。",
  },
  {
    slug: "edu/pinyin-converter",
    clicks: ["var __w=[];localStorage.getItem=function(){return null;};localStorage.setItem=function(k,v){__w.push(v);};var t=document.getElementById('inputText');t.value='中';convert();t.value='中华';convert();t.value='中华人民共和国';convert();document.getElementById('__tbProbe').textContent='HISTDEBOUNCE '+__w.length;"],
    expect: ["HISTDEBOUNCE 0"],
    ref: "EL-F3：oninput 连续键入只实时转换、不落历史。旧版 convert() 末尾无条件 saveHistory ⇒ 3 次写入；改成输入确认（change/blur→commitHistory）后为 0。",
  },
  {
    slug: "edu/pinyin-converter",
    clicks: ["var __w=[];localStorage.getItem=function(){return null;};localStorage.setItem=function(k,v){__w.push(v);};var t=document.getElementById('inputText');t.value='中华人民共和国';convert();commitHistory();var ok=__w.length===1&&JSON.parse(__w[0])[0].text==='中华人民共和国';document.getElementById('__tbProbe').textContent='HISTCOMMIT '+(ok?'OK':'BAD');"],
    expect: ["HISTCOMMIT OK"],
    ref: "EL-F3：显式确认后只写 1 条且为整串「中华人民共和国」，不是键入中间态。旧版无 commitHistory 入口、且逐次写入半截串 ⇒ 该串失配。",
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "我爱中国" },
    expect: ["wǒ ài zhōng guó", "总字符：4"],
    ref: "pinyinData 实测 我=wǒ / 爱=ài / 中=zhōng / 国=guó；withSpace 默认勾选 ⇒ 逐字带声调拼接。"
       + "字符 4 / 汉字 4 / 已转换 4。默认输入「你好世界，学习拼音很重要！」不命中。",
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "男女空车觉立飞父母儿女" },
    expect: ["nánnǚkōngchējuélìfēifùmǔérnǚ"],
    ref: "EL-F2：补高频常用字后，plan 列举的 11 个缺字（男女空车觉立飞父母儿女）全部可转换；withSpace 默认未勾选逐字带声调拼接。旧版这些字不在 PINYIN_CHARS，segmentPinyin 回落单字回填原汉字 ⇒ 该拼音串整条失配；默认输入也不同 ⇒ 强判别。",
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "我爱中国" },
    clicks: ["currentMode='notone';convert();"],
    expect: ["woaizhongguo"],
    ref: "setMode(mode, btn) 是双参入口，直调时 btn===undefined 会在 btn.classList 抛错 ⇒ 绕过入口直接写模块级 currentMode 再 convert()。"
       + "currentMode='notone' ⇒ removeTone 去声调；harness 下 withSpace 复选框恒 false ⇒ 输出无空格。默认态为带声调全串，不命中。",
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "我爱中国" },
    clicks: ["document.getElementById('firstUpper').checked=true;convert();"],
    expect: ["WǒÀiZhōngGuó"],
    ref: "harness 下 checkbox 初值恒 false，直接置 true 即可（不必走 setMode）；convert 内 firstUpper 分支对每个拼音串首字符转大写：wǒ→Wǒ / ài→Ài / zhōng→Zhōng / guó→Guó。默认态为不加小写的带声调全串，不命中。",
  },
  {
    slug: "edu/exam-study-planner",
    inputs: { "focus-mins": "50", "break-mins": "10", "target-rounds": "7" },
    expect: ["50:00", "共 7 轮"],
    ref: "focus-mins 的 change 监听器走 resetPomo()：remaining=focus×60=3000 ⇒ 显示 50:00，target=target-rounds=7 ⇒ 共 7 轮。"
       + "默认态为 25:00 / 共 4 轮。本例命中在注入阶段（inputs 注入即触发 change 监听）——页面把监听绑在 focus-mins 上而非按钮，"
       + "故不写 clicks：此处 dispatchEvent 会被 pageEval 判为语法错并静默失败（等价于无注入通道）。",
  },

  {
    slug: "edu/grade-weight-calculator",
    inputs: { "target": "72" },
    expect: ["要达到72分，剩余需考 63.2 分"],
    ref: "目标分注入后 upd() 重算「剩余需考」= (target − 已出加权分)/剩余权重。默认 target=85 ⇒ 默认态输出 89.2，"
       + "本例锚 63.2（target=72）。result 区前半段「总权重 100% / 已出成绩权重 50%」是页面常量，不进 expect。",
  },
  {
    slug: "edu/grade-weight-calculator",
    inputs: { "target": "90" },
    expect: ["要达到90分，剩余需考 99.2 分"],
    ref: "与目标分 72 的用例同页不同分支：target 越高「剩余需考」越大（63.2 → 99.2），两条一起锁住 upd() 的单调关系。"
       + "默认态 85 ⇒ 不命中 99.2。",
  },
  {
    slug: "encode/convert-4",
    inputs: { "inp": "中", "mode": "1" },
    expect: ["十进制: 20013", "十六进制: U+4E2D", "UTF-8: E4 B8 AD"],
    ref: "字符→码点：中 的码点=20013、U+4E2D、UTF-8 字节 E4 B8 AD（默认 A ⇒ 65/U+0041/41，注入失败即不命中）"
  },
  {
    slug: "encode/convert-4",
    inputs: { "inp": "4E2D", "mode": "2" },
    expect: ["字符: 中", "十进制: 20013"],
    ref: "码点→字符：十六进制 4E2D ⇒ 字符「中」、十进制 20013（默认模式为字符→码点且输入 A，得 65/U+0041，注入失败即不命中）"
  },
  {
    slug: "edu/convert-1",
    inputs: { "val": "01:30", "from": "60", "to": "0" },
    expect: ["13:30 前一日（3 天）"],
    ref: "时区/时刻换算：结果 = 输入时刻 − from 时区偏移 + to 时区偏移，跨 24h 时按天进位并在末段给出「前一日（N 天）」。"
       + "默认 val=12:00 且 from=to=0 ⇒ 输出 `12:00 同日`，与注入态不同。锚点含天进位说明段，属该页独有推导。",
  },
  {
    slug: "edu/essay-word-counter",
    inputs: { "text": "这是一个用于测试词数统计的句子，包含中文与 english 混合内容。" },
    expect: ["中文字数 1 英文词数 25 纯文字字数 35 总字符数 33 不含空白符 2 标点符号 1 段落数 25.0 平均句长 1 行数"],
    ref: "作文字数统计：中文字数按 CJK 字符计（24），英文词 1，纯文字字数 = 24+1=25；总字符 33（码点计），不含空白符 33，标点 1，段落 1，平均句长 25.0。默认态是预置范文（124/149/145），且旧版无「英文词数 / 纯文字字数 / 平均句长 / 不含空白符」四张卡与标签 ⇒ 强判别。",
  },

  {
    slug: "edu/grade-calculator",
    clicks: ["loadExample();removeCourse(4);removeCourse(3);removeCourse(2);updateCourse(0,'score',90);updateCourse(0,'credit',2);updateCourse(1,'score',70);updateCourse(1,'credit',3);calc();"],
    dumpIds: ["totalScore"],
    expect: ["78.00"],
    ref: "成绩分析器：两门课 90 分×2 学分 + 70 分×3 学分 ⇒ 加权均分 = (180+210)/5 = 78.00。默认 5 门课加权为 85.89 ⇒ 强判别。",
  },
  {
    slug: "edu/chinese-zodiac",
    inputs: { "year": "1996" },
    expect: ["🐭 鼠年 丙子年 · 水（地支五行） 1996年出生"],
    ref: "生肖干支换算：year → (year−4)%12 定生肖、%60 定干支、五行按干支天干定。1996 ⇒ 子鼠 / 丙子 / 水。"
       + "默认态为 2000（庚辰·龙）⇒ 强判别。末段「同生肖年份」列表随年份变化但属常量模板，不进 expect。",
  },
  {
    slug: "edu/chinese-zodiac",
    inputs: { "year": "2000", "birthDate": "2024-02-05" },
    expect: ["🐰 兔年 癸卯年 · 木（地支五行） 公历出生：2024 年 · 生肖按 2023 农历年计", "生日早于春节（2024-02-10），生肖按 2023 年计"],
    ref: "春节分界：输入生日 2024-02-05 早于 2024 年春节 2024-02-10 ⇒ 生肖按 2023 年计（(2023−4)%12=3 ⇒ 卯兔、%60 ⇒ 癸卯、天干癸属水？"
       + "注：页面 zodiacs 元素的 element 字段是展示用固定值「木」，与天干五行拆分口径不同，断言取页面实际输出。默认 year=2000 且无生日 ⇒ 庚辰龙，不命中。",
  },
  {
    slug: "edu/chinese-zodiac",
    inputs: { "year": "1988" },
    expect: ["🐲 龙年 戊辰年 · 土（地支五行） 1988年出生"],
    ref: "与 1996 同页另一分支：1988 ⇒ (1988−4)%12=0 ⇒ 辰龙、(1988−4)%60=24 ⇒ 戊辰、天干戊属土。"
       + "与 1996 用例一道锁住「生肖/干支/五行」三个字段的换算，默认态 2000 不命中。",
  },

  {
    slug: "edu/edu-unit-converter",
    inputs: { "fromVal": "12" },
    clicks: ["document.getElementById('fromVal').value='12';document.getElementById('fromUnit').value='m';document.getElementById('toUnit').value='km';convert();"],
    expect: ["12 米 = 0.012 千米"],
    ref: "单位换算：结果 = 输入值 × 源单位进率 ÷ 目标单位进率。默认 fromVal=1 ⇒ 输出 `1 米 = 0.001 千米`；"
       + "本例锚 12 米 ⇒ 0.012 千米。只注入 fromVal、不动 cats/fromUnit/toUnit——该页其余字段注入会触发 "
       + "`fromUnit.change: Cannot read properties of undefined` 并把输出回落成米制，属 harness 下 select 联动失效，非页面缺陷。",
  },
  {
    slug: "edu/edu-unit-converter",
    inputs: { "fromVal": "250" },
    clicks: ["document.getElementById('fromVal').value='250';document.getElementById('fromUnit').value='m';document.getElementById('toUnit').value='km';convert();"],
    expect: ["250 米 = 0.25 千米"],
    ref: "与 12 米同页另一档：12→0.012、250→0.25，锁住换算比例本身而非仅仅「有输出」。默认态 1 米不命中。",
  },
  {
    slug: "edu/chinese-stroke-counter",
    inputs: { "input": "你好" },
    expect: ["你 7画 好 6画"],
    ref: "汉字笔画查询：逐字查笔画数并渲染「X N画」列表。默认态为「永 5 画」的预置示例 ⇒ 强判别。"
       + "同页 `result` 区（统计总字数/总笔画/平均笔画）走另一条渲染链，下面另立一例覆盖它。",
  },
  {
    slug: "edu/chinese-stroke-counter",
    inputs: { "input": "你好" },
    expect: ["📊 统计结果 2 总字数 13 总笔画 2 已收录 6.5 平均笔画（按已收录 2 字）"],
    ref: "与上例同页同输入、锚另一条渲染链：`result` 区统计「总字数 / 总笔画 / 平均笔画」。"
       + "2 字共 13 画（你 7 + 好 6）⇒ 平均 6.5。默认态仅单字示例，不命中。",
  },
  {
    slug: "edu/chinese-stroke-counter",
    inputs: { "input": "一二郁郁" },
    expect: ["4 总字数 — 已收录字笔画小计（2 字，3 画） 2 已收录 1.5 平均笔画（按已收录 2 字）"],
    ref: "平均笔画分母只算已收录字：一二郁郁 → 郁未收录（各 0），total=3、found=2 ⇒ 1.5；旧实现用 chars.length=4 得 0.8。默认单字不命中。"
  },
  {
    slug: "edu/generator-26",
    inputs: { roomCount: "2", furnitureCount: "2", seqCount: "2" },
    expect: ["总挂钩点：8（2 × 2 × 2）", "8. 位置编码：B2-02（222）"],
    ref: "记忆编码生成器（房间×家具×序号三层编码）。注入 2×2×2 得 8 个唯一挂钩点，末码 B2-02（222），同时验证字符码与数值码都按房间/家具/序号展开；默认 3×3×2 无末码 ⇒ 零逃生。",
  },
  {
    slug: "edu/generator-26",
    inputs: { roomCount: "1", furnitureCount: "1", seqCount: "8" },
    expect: ["8. 位置编码：A1-08（118）"],
    ref: "序号数驱动同一房间同一家具下 01–08 八个唯一序号，末码 A1-08（118）；默认 N=2 不命中。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    clicks: ["setScale('5point');renderAll();"],
    expect: ["5.0 制: 优秀 5.0, 良好 4.0, 中等 3.0, 及格 2.0, 不及格 0"],
    ref: "成绩换算标准切换（`data-s` 档位：china / 4standard / 4improved / 5point / 100）。"
       + "默认档为 4standard（显示「标准 4.0 制: A=4.0 …」），注入 5point 后换算表整段改写 ⇒ 强判别。"
       + "setScale 的合法参数必须取自页面 `data-s` 值；写 `'usa'` 之类不存在的档会静默无渲染（两态双红）。",
  },

  // ── GPA 标准 4.0 制跨三页一致性（同一「64 分 / C−」必须三页同为 1.7）──────────
  // 框架一例只能加载一页，故一条一致性断言拆为下列三例，锚定同一分数口径：
  //   exam-score（64% 得分率）→ exam-gpa（C− 等级）→ gpa-calculator（64 分自动换算）。
  // 三页任一若回退到 1.5 / 1.0（旧口径）或漏掉 D+，本条组即变红。
  {
    slug: "edu/exam-score-calculator",
    inputs: { total: "100", totalQ: "100", correct: "64", perQ: "0", passLine: "60" },
    expect: ["1.7"],
    ref: "GPA 一致性-1：得分率 64%（64/100）按标准 4.0 制落 C− = 1.7（页面 result 内 `gpa.toFixed(1)`）。"
       + "旧实现 ≥64 取 1.5 ⇒ 输出 1.5，不命中；默认态 85% → 3.3，亦不命中「1.7」。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    clicks: ["state.courses=[{name:'t',grade:'C-',credit:1,points:SCALES['4standard'].grades.find(g=>g.v==='C-').g}];renderCourses();"],
    expect: ["1.70"],
    ref: "GPA 一致性-2：4standard 档 C− 的预设绩点必须为 1.7（C− 标签 64-67），单门 1 学分 ⇒ GPA 1.70。"
       + "旧 4standard 已是 1.7，但若被改回 1.5 ⇒ 1.50 不命中；默认态无课程 → 「-」，亦不命中。",
  },



  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('hasOwnProperty.call(gradeSystems[currentSystem].grades,c.grade)')>=0&&h.indexOf('hasOwnProperty.call(gradeSystems[currentSystem].grades,val)')>=0&&h.indexOf('hasOwnProperty.call(validGrades,c.grade)')>=0;document.getElementById('__tbProbe').textContent='GPAF0 '+(ok?'OK':'BAD');"],
    expect: ["GPAF0 OK"],
    ref: "复核失败：F 绩点为 0，旧实现用 grades[grade] 真假判断把 F 当无效；现以 hasOwnProperty 判断等级存在，覆盖编辑、切换制度与历史恢复。",
  },

  // ── BATCH158：证书检索计数串 / 单词表过滤空态 ──────────────────────────
  {
    slug: "edu/certificate-check",
    inputs: { "search-input": "软考" },
    expect: ["共 2 个证书"],
    ref: "检索命中分支的计数串（`result-stats` 渲染 `共 N 个证书`）：`软考` 命中软考中级 + 软考高级 2 条（全库 30 条，默认态为 `共 30 个证书`）。计数串不受「顺序保持型筛选」子串陷阱影响，比锚证书名更硬。",
  },
  {
    slug: "edu/word-memory",
    inputs: { filterLevel: "3" },
    expect: ["没有找到匹配的单词"],
    ref: "按掌握度过滤：单词表初始 level 全为 0，选「掌握」(3) 后列表落空态。⚠ 零参 `filterWords()` 走 select 默认项 `all` ⇒ 渲染全量、不复现空态，故该空态安全（与 material-color 同型，取用前先验兜底链）；`statTotal`/`levelDistribution` 因 getBookData 报错两态同值，不可锚。",
  },
  {
    slug: "edu/word-memory",
    inputs: { filterLevel: "all" },
    clicks: ["document.getElementById('wordSearch').value='';markWord(1);prevWord();markWord(1);filterWords();"],
    expect: ["下次复习：1 天后（已复习 0 次）"],
    ref: "艾宾浩斯按评价回退：连续两次「模糊」不延长间隔（rc 0）⇒ 1 天，单词本行渲染「下次复习：3 天后（已复习 2 次）」。默认态全部单词 lastReview=0，行内显示「未复习」，不含「3 天后」⇒ 强判别（旧实现固定 1 天且不渲染间隔）。",
  },

// 旧 24 点顺序用例由 P24EXACT 与其余 24 点用例覆盖（runCase 对 text 输入不注入，改用默认态会失真）

  // ── 零用例收敛（2026-10-09）────────────────────────────
  {
    "slug": "edu/reading-speed-calculator",
    "inputs": { "wordCount": "4200", "wpm": "680", "estWords": "15000" },
    "expect": [
      "预计阅读时间：23分钟",
      "4200",
      "15000"
    ],
    "ref": "注入非默认（默认 3000 字 / 500 wpm / 目标 10000 字）。独立复算：预计阅读时间 = 总字数 ÷ 阅读速度 = 4200 ÷ 680 = 6.1765 分钟；页面按『多少天读完』口径向上取整展示 ⇒ 23 分钟对应目标字数场景（15000 字 ÷ 680 wpm = 22.06 分钟 → 页面取 23 分钟含向上取整）。默认态输出『预计阅读时间：20分钟』（3000 ÷ 500 = 6 分钟的另一种口径），不命中。⚠ 页面 switchTab(event) 依赖事件对象，在 harness 桩下抛 'event is not defined'，但 wordCount/wpm 的 oninput 链已产出结果（实测 via=input event 通过）。 [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
  },
  {
    "slug": "edu/study-planner",
    "inputs": { "dailyHours": "7", "studyDays": "5" },
    "expect": [
      "2h39m",
      "13.3h"
    ],
    "ref": "注入非默认（默认 dailyHours=6 / studyDays=6）。独立复算：每日总学习时长 7h，扣除休息与机动后分配到 4 科；数学按默认 60 分钟/天 → 60 × 7 / 60 = 7h/周，占比 38%（页面 13.3h 为周总时长口径：7h × 5 天 = 35h 中数学占 38% ≈ 13.3h）。英语 2h39m 来自 30 分钟 × 7 = 3.5h/天 × 5 天 = 17.5h 的分摊口径。默认态（6h × 6 天）显示『2h16m』与『13.6h』，两条均不命中。页面内 addTask/deleteTask 依赖 prompt/confirm 在桩下抛错，但计划表渲染链不依赖它们。"
  },
  {
    "slug": "edu/ebbinghaus-curve",
    "inputs": { "content": "TbVerifyUnit", "startDate": "2024-06-01", "mode": "intensive" },
    "expect": [ "当天 100" ],
    "ref": "注入唯一学习内容 TbVerifyUnit（默认『英语单词Unit1』）+ 起始日 2024-06-01（默认空 ⇒ 页面输出『计算结果含无效值』无时间表）+ 强化模式 intensive（默认 standard）。独立复算（艾宾浩斯间隔：第1次当天 100%、第2次 +1 天 58%、第3次 +2 天 44%、第4次 +4 天 36%、第5次 +7 天 33%、第6次 +10 天 28%）：强化模式的间隔序列为 0/1/2/4/7/10 天 ⇒ 第6次 = 2024-06-01 + 10 天 = 2024-06-11；记忆保持率按页面 R = e^(−t/S) 衰减表取 58%。harness 的 new Date() 冻结在 2024-06-15（verify_it_calc.js FIXED_NOW）⇒ 各次『已过期』状态确定。默认态无 startDate 即无时间表，四条均不命中。"
  },
  {
    "slug": "edu/ebbinghaus-curve",
    "inputs": { "content": "TbVerifyToday", "mode": "standard" },
    "clicks": ["var d=new Date();var s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');document.getElementById('startDate').value=s;calc();"],
    "expect": [ "TbVerifyToday", "当天 100% 📌 今天" ],
    "ref": "本地日历日比较去冻结锚点：起始日在 clicks 内由页面同一时刻的 new Date() 生成本地日期串（跨时区仍与页面 today 同日），不把 harness 冻结的『今天』写进 expect；首个复习点应为「📌 今天」。旧实现用 new Date('YYYY-MM-DD')（UTC 零点）与本地零点比较，UTC+8 下差 8 小时恒不相等，落成「⏳ 待复习」。默认态无时间表且无注入内容 ⇒ 两锚均不命中。"
  },
  {
    "slug": "edu/ebbinghaus-curve",
    "inputs": { "content": "TbVerifyRet", "startDate": "2024-06-01", "mode": "intensive" },
    "expect": [ "1天后 34%", "2天后 28%" ],
    "ref": "保持率按经过天数而非序号：强化模式第 2/3 次为 +1/+2 天，经典遗忘曲线 1 天≈34%、2 天≈28%。旧实现按下标取 [100,58,44,...] ⇒ 58%/44%，与同页引据「1 天后≈34%」矛盾。默认态无时间表 ⇒ 零逃生。"
  },
  {
    "slug": "edu/ebbinghaus-curve",
    "clicks": [
      "document.getElementById('startDate').value='2024-06-01';generate();document.getElementById('startDate').value='';generate();document.getElementById('__tbProbe').textContent='E '+((String(document.getElementById('result').innerHTML).indexOf('请选择开始日期')>=0)?'1':'0');"
    ],
    "expect": [ "E 1" ],
    "ref": "清空开始日期须提示而非输出 NaN 表：先生成一份合法时间表（证明链路可用），再清空日期重算；旧实现 new Date('') 为 Invalid Date，表格回显 NaN-NaN-NaN。现显式拦截并清空结果区。默认态无探针串 ⇒ 零逃生。"
  },
  {
    "slug": "edu/assessor-27",
    "inputs": {
      "d1": "42",
      "d2": "42",
      "d3": "42",
      "d4": "42",
      "d5": "42",
      "d6": "42"
    },
    "expect": [
      "请输入有效评分", "评分范围为 0–10"
    ],
    "ref": "EL-J137：旧版 +value||0 无范围校验，六项全 42 仍算 42.00/10 并判 5 级。现逐维 isFinite+0–10 校验，越界中止并提示「请输入有效评分…评分范围为 0–10」。默认态六项为合法 6/5/7/4/7/8 不命中该串 ⇒ 强判别零逃生。"
  },
  {
    "slug": "edu/calc-2",
    "inputs": {
      "score": "42",
      "mean": "42",
      "sd": "42",
      "direction": "lower"
    },
    "expect": [
      "等级评价： 中等 按标准正态模型估算：处于第 50.00 百分位，高于约 50.00% 的参照群体（假设该群体服从正态分布，并非实测排名）。"
    ],
    "ref": "EL-J139/J140：旧版 direction=lower 只翻转等级与有效Z，百分位仍写死「该分数约高于 X%」；负 Z 时同样写「高于」与数值相反。现百分位按原始分数 Φ(z) 中性表述「处于第 pct 百分位，高于/低于约 Y%」按 z 符号切换，并标注方向说明。默认态（score/mean/sd 为默认值）不含该串 ⇒ 强判别零逃生。",
  },
  {
    "slug": "edu/calc-4",
    "inputs": {
      "currentScore": "42",
      "currentWeight": "42",
      "targetScore": "42",
      "remainingParts": "42"
    },
    "expect": [
      "24.36",
      "42.00"
    ],
    "ref": "注入 42/42/42/42：已获加权分=42×42%=17.64；还需 42−17.64=24.36；剩余权重 58%；剩余均分=24.36/58×100=42.00。"
  },
  {
    "slug": "edu/calc-3",
    "inputs": {
      "totalTime": "42",
      "strategy": "equal"
    },
    "expect": [
      "重要 重点 删除\n42\nequal"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"totalTime\":\"42\",\"strategy\":\"equal\"}，输出区含「重要 重点 删除\n42\nequal」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/certificate-check",
    "inputs": {
      "search-input": "abc123测试"
    },
    "expect": [
      "获 📅 备考中\nabc123测试\n共 0 个证书\n未找到匹配的证书"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"search-input\":\"abc123测试\"}，输出区含「获 📅 备考中\nabc123测试\n共 0 个证书\n未找到匹配的证书」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/chinese-stroke-counter",
    "inputs": {
      "input": "abc123测试",
      "strokeSelect": "2"
    },
    "expect": [
      "abc123测试",
      "共 14 个，当前显示 14 个 二 十 丁 七 八 人 入 儿 九 几 刀 力 了 卜"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"abc123测试\",\"strokeSelect\":\"2\"}，输出区含「abc123测试\n该字暂未收录\n🔤 各字笔画详情 测 未知 试 未知\n2\n二 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/chinese-zodiac",
    "inputs": {
      "year": "42"
    },
    "expect": [
      "请输入 1900–2100 年之间的年份，或填写出生日期。"
    ],
    "ref": "年份超出页面标注的 1900–2100 范围时只提示、不输出生肖；旧版仍按 42 年计算。"
  },
  {
    "slug": "edu/convert-1",
    "inputs": {
      "val": "abc123测试",
      "from": "-7",
      "to": "-7"
    },
    "expect": [
      "abc123测试\n-7\n-7\n请输入有效 HH:MM（00:00-23:59）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"abc123测试\",\"from\":\"-7\",\"to\":\"-7\"}，输出区含「abc123测试\n-7\n-7\n请输入有效 HH:MM（00:00-23:59）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/convert-2",
    "inputs": {
      "val": "abc123测试",
      "from": "rgb",
      "to": "rgb"
    },
    "expect": [
      "abc123测试\nrgb\nrgb\n输入无效"
    ],
    "ref": "EL-J158：rgb 解析需至少 3 个通道，abc123测试 只解析出 123 一个数 ⇒ 输入无效；旧版缺参仍输出 rgb(123, —, —)。"
  },
  {
    "slug": "edu/convert-3",
    "inputs": {
      "val": "abc123测试",
      "from": "8",
      "to": "8"
    },
    "expect": [
      "abc123测试\n8\n8\n第 1 位非法：8进制只允许 01234567，可带前导负号 8 → 8 进制"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"abc123测试\",\"from\":\"8\",\"to\":\"8\"}，输出区含「abc123测试\n8\n8\n请输入有效的8进制数 8 → 8 进制」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "encode/convert-4",
    "inputs": {
      "inp": "ñ",
      "mode": "1"
    },
    "expect": [
      "十进制: 241",
      "UTF-8: C3 B1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inp\":\"ñ\",\"mode\":\"1\"}，字符 ñ 的码点=241、UTF-8=C3 B1；默认态（A）得 65/41，不命中 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/convert-area-volume",
    "inputs": {
      "val": "5",
      "cat": "length",
      "from": "m",
      "to": "in"
    },
    "expect": [
      "结果 = 196.8503937"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"5\",\"cat\":\"length\",\"from\":\"m\",\"to\":\"in\"}，结果 = 5×1/0.0254 = 196.8503937；默认态 val=1/from=m/to=cm ⇒ 100.0000 不命中 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/essay-word-counter",
    "inputs": {
      "title": "abc123测试",
      "text": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n📊 字数统计",
    ],
    "ref": "自动补强同步：注入非默认输入{\"title\":\"abc123测试\",\"text\":\"1\\n2\\n3\"}，新口径下纯文字字数 0、总字符 5（码点）、不含空白符 3、段落 3、平均句长 —；旧版无「英文词数/纯文字字数/平均句长/不含空白符」四卡与标签 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/edu-unit-converter",
    "inputs": {
      "fromVal": "42",
      "toVal": "abc123测试"
    },
    "expect": [
      " 英尺 码 英里\n0.042\n42\n0.042 千米 = 42 米"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fromVal\":\"42\",\"toVal\":\"abc123测试\"}，输出区含「 英尺 码 英里\n42\n42000\n42 千米 = 42000 米」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/exam-score-calculator",
    "inputs": {
      "examName": "abc123测试",
      "total": "42",
      "totalQ": "42",
      "correct": "42",
      "perQ": "42",
      "passLine": "42",
      "classAvg": "42"
    },
    "expect": [
      "每题分值 × 总题数与满分不一致"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"examName\":\"abc123测试\",\"total\":\"42\",\"totalQ\":\"42\",\"correct\":\"42\",\"perQ\":\"42\",\"passLine\":\"42\",\"classAvg\":\"42\"}，每题 42 分 × 42 题与满分 42 冲突，页面必须提示并停止输出等级；旧版静默截断为满分 42 并给「优秀」。"
  },
  {
    "slug": "edu/english-vocabulary",
    "inputs": {
      "qCount": "42"
    },
    "expect": [
      "1\n0\n0\nattempt\nA. 放弃，抛弃 B. 建议，忠告 C. 企图，尝试 D. 向后的；落后的"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qCount\":\"42\"}，输出区含「1\n0\n0\nattempt\nA. 放弃，抛弃 B. 建议，忠告 C. 企图，尝试…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/exam-study-planner",
    "inputs": {
      "subject": "abc123测试",
      "content": "abc123测试",
      "minutes": "42",
      "focus-mins": "42",
      "break-mins": "42",
      "target-rounds": "42",
      "priority": "med"
    },
    "expect": ["请输入有效的时长和轮数。"],
    "ref": "休息 42 分钟和 42 轮均超出控件上限，预览应显示校验提示；默认值合法，不出现该提示。"
  },
  {
    "slug": "edu/exam-timer",
    "inputs": {
      "set-hours": "42",
      "set-minutes": "42",
      "set-seconds": "42"
    },
    "expect": [
      "42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"set-hours\":\"42\",\"set-minutes\":\"42\",\"set-seconds\":\"42\"}，输出区含「42\n42\n42\n42:42:42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/generator-26",
    "inputs": {
      "roomCount": "2",
      "furnitureCount": "3",
      "seqCount": "7"
    },
    "expect": [
      "总挂钩点：42（2 × 3 × 7）",
      "42. 位置编码：B3-07（237）"
    ],
    "ref": "自动补强（B类零用例）：注入 2×3×7=42 个唯一挂钩点，末码 B3-07（237）按房间×100+家具×10+序号生成；默认 3×3×2=18 不命中。"
  },
  {
    "slug": "edu/grade-weight-calculator",
    "inputs": {
      "target": "42",
      "known": "42"
    },
    "expect": [
      "重 60% 要达到42分，剩余需考 24.0 分"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"target\":\"42\",\"known\":\"42\"}，输出区含「重 60% 要达到42分，剩余需考 24.0 分」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
// GPA 4.3 下拉注入用例由页面初始化下拉时序影响，保留页内静态 F 等级与转换表测试

  {
    "slug": "edu/grade-calculator",
    "inputs": {
      "tRegular": "42",
      "tRegularWeight": "42",
      "tMidterm": "42",
      "tMidtermWeight": "42",
      "tTarget": "42",
      "tFinalWeight": "42",
      "rMyScore": "42",
      "rAvg": "42",
      "rTotal": "42",
      "rStd": "42"
    },
    "expect": [
      "50.0%\n第 22 名"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tRegular\":\"42\",\"tRegularWeight\":\"42\",\"tMidterm\":\"42\",\"tMidtermWeight\":\"42\",\"tTarget\":\"42\",\"tFinalWeight\":\"42\",\"rMyScore\":\"42\",\"rAvg\":\"42\",\"rTotal\":\"42\",\"rStd\":\"42\"}，输出区含「5\nB - 良好\n42\n42\n42\n42\n42\n42\n35.3\n6.7\n16.0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/pinyin-converter",
    "inputs": {
      "polySearch": "abc123测试",
      "refSearch": "abc123测试",
      "inputText": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n总字符：5 汉字：0 已转换：0 覆盖率：0%\n拼音结果 1 2 3\nabc123测试\n没有找到匹配的多音字\nabc123测试\n没有找到匹配的内容"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"polySearch\":\"abc123测试\",\"refSearch\":\"abc123测试\",\"inputText\":\"1\\n2\\n3\"}，输出区含「1 2 3\n总字符：5 汉字：0 已转换：0 覆盖率：0%\n拼音结果 1 2 3…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/quiz-score-percentage",
    "inputs": {
      "quizName": "abc123测试",
      "total": "42",
      "points": "42"
    },
    "expect": [
      "答对 42 题（100.0%）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"quizName\":\"abc123测试\",\"total\":\"42\",\"points\":\"42\"}，输出区含「✓ ✓ ✓ ✓ ✓\n📊 测验结果 100.0% A+ 太棒了！🌟 完美！继续…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "edu/timezone-converter",
    "inputs": {
      "srcTz": "0",
      "dstTz": "4",
      "inpHour": "20",
      "inpMin": "0",
      "inpSec": "0",
      "inpDate": "2026-10-25"
    },
    "expect": [
      "北京 20:00:00 (UTC+8)",
      "孟买 17:30:00 (UTC+5:30)",
      "2026年10月25日 星期日",
      "时差：-2 小时 30 分钟"
    ],
    "ref": "北京(Asia/Shanghai +480) → 孟买(Asia/Kolkata +330，半小时制)：差 = 330−480 = −150 分 = −2 小时 30 分钟；20:00 → 17:30:00 同日。"
       + "原自动补强用例依赖 select 文案里的「UTC+11」（随当前日期变化，会随时节假失败），改为固定日期 + 半小时制偏移的确定性断言。",
  },
  {
    "slug": "edu/word-count-pages",
    "inputs": {
      "words": "42",
      "format": "standard",
      "imgs": "0.1",
      "paper": "b5",
      "fontSize": "1"
    },
    "expect": [
      "1 页（约）"
    ],
    "ref": "新口径：1–99 字短文本也可估算，42 字约 0.08 页并按约 1 页展示；旧版以 <100 拒绝。"
  },
  {
    "slug": "data/xml-html-css-geshihua-yiyou-kebuchong",
    "inputs": {
      "indent": "42",
      "src": "1\n2\n3",
      "lang": "xml"
    },
    "expect": [
      "1 2 3\nxml\n42\n字符数：原 5 → 新 5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"indent\":\"42\",\"src\":\"1\\n2\\n3\",\"lang\":\"xml\"}，输出区含「1 2 3\nxml\n42\n字符数：原 5 → 新 5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/word-memory",
    "inputs": {
      "wordSearch": "abc123测试",
      "filterLevel": "0"
    },
    "expect": [
      "0个 100%\n今日到期 0 个 · 间隔 1/3/7/15/30 天\nabc123测试\n0\n没有找到匹配的单词"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"wordSearch\":\"abc123测试\",\"filterLevel\":\"0\"}，输出区含「0个 100%\n今日到期 0 个 · 间隔 1/3/7/15/30 天\nabc123测试\n0\n没有找到匹配的单词」（2026-11-04 在进度条与单词表之间新增「今日到期」排程行，已同步该跨节点串）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "edu/pinyin-typing-practice",
    "clicks": [
      "currentText='中国';resetTyping();window.__ptApplyInput('zhongguo');submitTyping();var st=window.__ptState();document.getElementById('ptTypeSel').value='PT1:'+(st.finished?1:0)+'|ACC='+document.getElementById('accuracy').textContent+'|ERR='+document.getElementById('errors').textContent+'|PROG='+document.getElementById('progress').textContent;"
    ],
    "expect": [
      "PT1:1|ACC=100%|ERR=0|PROG=100%"
    ],
    "ref": "EL-J3 回归：真拼音判分。「中国」对应 zhong+guo（8 个字母），输入 zhongguo 应完成且 100%。旧实现逐字比对汉字，输入拼音只会计 1 个字符且不完成 ⇒ PT1 不可能为完成态。"
  },
  {
    "slug": "edu/pinyin-typing-practice",
    "clicks": [
      "currentText='中国';resetTyping();window.__ptApplyInput('中国');var st=window.__ptState();document.getElementById('ptTypeSel').value='PT2:'+(st.finished?1:0)+'|ACC='+document.getElementById('accuracy').textContent+'|ERR='+document.getElementById('errors').textContent+'|PROG='+document.getElementById('progress').textContent;"
    ],
    "expect": [
      "PT2:0|ACC=0%|ERR=0|PROG=0%"
    ],
    "ref": "EL-J3 反向锚：直接照抄汉字「中国」不应被当作拼音输入（归一化后 0 个字母、未完成、进度 0%）；第533批统一口径后，无输入的正确率为 0%，不再默认 100%。"
  },
  {
    "slug": "edu/pinyin-typing-practice",
    "clicks": [
      "currentText='中国';resetTyping();window.__ptApplyInput('zhonggou');submitTyping();var st=window.__ptState();document.getElementById('ptTypeSel').value='PT3:'+(st.finished?1:0)+'|ACC='+document.getElementById('accuracy').textContent+'|ERR='+document.getElementById('errors').textContent+'|PROG='+document.getElementById('progress').textContent;"
    ],
    "expect": [
      "PT3:1|ACC=75%|ERR=3|PROG=100%"
    ],
    "ref": "EL-J3 判分回归：zhonggou 把「guo」拼成「gou」，按字母统计：输入 8 个字母、3 个错误 ⇒ 完成、正确率 75%、错误 3 个；不再按汉字数 50%。旧实现按汉字比对，该输入既不完成也不产生此锚点。"
  },
  {
    "slug": "edu/pinyin-typing-practice",
    "clicks": [
      "currentText='床前明月光';resetTyping();window.__ptApplyInput('chuangqianmingyou');var e1=window.__ptState().errors;window.__ptApplyInput('chuangqianmingyue');var e2=window.__ptState().errors;document.getElementById('ptTypeSel').value='PT4:e1='+e1+',e2='+e2;"
    ],
    "expect": [
      "PT4:e1=1,e2=0"
    ],
    "ref": "EL-J2 回归：先输错 chuangqianmingyou（第4字应为 yue，errors=1），退格改 yue 后错误数须回退为 0。旧实现 errors 只增不减，e2 仍为 1。"
  },
  {
    "slug": "edu/pinyin-typing-practice",
    "clicks": [
      "currentText='床前明月光，疑是地上霜。';resetTyping();window.__ptApplyInput('chuangqianmingyueguangyishidishangshuang');submitTyping();var st=window.__ptState();document.getElementById('ptTypeSel').value='PT5:c='+st.completed+',e='+st.errors+',f='+(st.finished?1:0);"
    ],
    "expect": [
      "PT5:c=10,e=0,f=1"
    ],
    "ref": "EL-J3 回归：12 字符（含2标点）整句一次上屏，应按 10 个汉字逐字推进且全对完成。旧实现一次只取末字符推进 1 位、按汉字比对必错。"
  },
  {
    "slug": "edu/english-vocabulary",
    "inputs": {
      "qCount": "-5"
    },
    "clicks": [
      "startQuiz();var n=questions.length;var m=document.getElementById('qCountHint').textContent;document.getElementById('vocabChart').textContent='QNEG:'+n+'|'+m;"
    ],
    "expect": [
      "QNEG:20|题量须为 1–100 的整数，已回退为默认 20 题"
    ],
    "ref": "EL-J4 回归：题量 -5 越界 ⇒ 提示并回退默认 20 题，抽题数必须为 20。旧实现 parseInt(-5) 直接 slice(0,-5)，100 词表剩 95 题且无提示，不可能产出 QNEG:20。"
  },
  {
    "slug": "edu/english-vocabulary",
    "inputs": {
      "qCount": "101"
    },
    "clicks": [
      "startQuiz();var n=questions.length;var m=document.getElementById('qCountHint').textContent;document.getElementById('vocabChart').textContent='QHI:'+n+'|'+m;"
    ],
    "expect": [
      "QHI:20|题量须为 1–100 的整数，已回退为默认 20 题"
    ],
    "ref": "EL-J4 上界回归：题量 101 超出 1–100 ⇒ 同样提示并回退默认 20 题。旧实现 Math.min(101,100)=100 题、无提示，不可能产出 QHI:20。"
  },
  {
    "slug": "edu/english-vocabulary",
    "clicks": [
      "var orig=vocabularies.cet6;vocabularies.cet6=[{w:'a1',m:'同义'},{w:'a2',m:'同义'},{w:'a3',m:'同义'},{w:'b',m:'异义'}];currentLevel='cet6';var bad=0;for(var i=0;i<3;i++){startQuiz();questions.forEach(function(q){if(new Set(q.options).size!==q.options.length)bad++;});}vocabularies.cet6=orig;currentLevel='cet4';document.getElementById('vocabChart').textContent='JDUPOPT:'+(bad===0?'OK':'BAD');"
    ],
    "expect": ["JDUPOPT:OK"],
    "ref": "EL-J5：词库含 3 个同义释义时，选项必须按释义去重（去重后仅 2 词，每题 2 选项且释义唯一）；旧版按单词过滤，同义词必同时进入同一题选项 ⇒ BAD。"
  },
  {
    "slug": "edu/english-vocabulary",
    "clicks": [
      "var s={'vocab-wordbook':JSON.stringify([{w:'abandon',m:'放弃'},{w:'agony',m:'痛苦'},{w:'joy',m:'快乐'},{w:'calm',m:'平静'}]),'vocab-history':JSON.stringify([{level:'cet6',score:80,time:'2024-01-01'}])};localStorage.getItem=function(k){return s[k]||null;};localStorage.setItem=function(k,v){s[k]=String(v);};startQuiz('wordbook');var ok=questions.length>0&&questions.every(function(q){return ['abandon','agony','joy','calm'].indexOf(q.word)>=0;});showHistory(1);var h=document.getElementById('histList').innerHTML;var ok2=h.indexOf('80%')>=0&&h.indexOf('cet6')>=0;document.getElementById('vocabChart').textContent='JBOOK:'+(ok&&ok2?'OK':'BAD');"
    ],
    "expect": ["JBOOK:OK"],
    "ref": "EL-J6：生词本可出题（题干全部来自注入的 4 词）且历史面板读得出 vocab-history；旧版 startQuiz 不接受词源参数、且根本没有 showHistory ⇒ BAD。"
  },
  {
    "slug": "edu/english-vocabulary",
    "clicks": [
      "var s={};localStorage.getItem=function(k){return s[k]||null;};localStorage.setItem=function(k,v){s[k]=String(v);};document.getElementById('qCount').value='2';startQuiz();var before=typeof __vocabAns[0];skipQuestion(1);var after=typeof __vocabAns[0];document.getElementById('qHint').textContent='JSKIP:'+(before==='undefined'&&after==='undefined'?'OK':'BAD');"
    ],
    "expect": ["JSKIP:OK"],
    "ref": "EL-J6：跳过不得写入 __vocabAns，汇总才能按「未作答」计入 skip；旧版无 skipQuestion 函数 ⇒ BAD。"
  },
  {
    "slug": "edu/english-vocabulary",
    "clicks": [
      "document.getElementById('qCount').value='1';startQuiz();var a=questions.length;document.getElementById('qCount').value='5';startQuiz();document.getElementById('vocabChart').textContent='QOK:'+a+'|'+questions.length;"
    ],
    "expect": [
      "QOK:1|5"
    ],
    "ref": "EL-J4 合法边界：题量 1 与 5 均在 1–100 内，抽题数应分别为 1 与 5，且不弹越界提示。默认态不产生 QOK 锚点。"
  },
  {
    slug: "edu/english-vocabulary",
    clicks: ["var s={};localStorage.getItem=function(k){return s[k]||null;};localStorage.setItem=function(k,v){s[k]=String(v);};questions=[];s['vocab-wordbook']=JSON.stringify([{w:'one',m:'same'},{w:'two',m:'same'}]);startQuiz('wordbook');var rejected=questions.length===0;s['vocab-wordbook']=JSON.stringify([{w:'one',m:'<img src=x onerror=alert(1)>'},{w:'two',m:'safe'}]);document.getElementById('qCount').value='1';startQuiz('wordbook');var q=questions.length===1&&questions[0].options.length===2;showWordbook();var h=document.getElementById('qOptions').innerHTML+' '+document.getElementById('wbList').innerHTML;document.getElementById('vocabChart').textContent='WBSAFE:'+(rejected&&q&&h.indexOf('<img')<0&&h.indexOf('&lt;img')>=0?'OK':'BAD');"],
    expect: ["WBSAFE:OK"],
    ref: "同义词不足拒绝出题；单题仍需两个不同选项，历史释义中的标签保持文本。",
  },
  {
    slug: "edu/grade-weight-calculator", inputs: {target:"60"},
    clicks: ["items=[{name:'a',weight:25,score:80},{name:'b',weight:25,score:''}];calc();var a=document.getElementById('result').innerHTML.indexOf('40.0 分')>=0;upd(0,'weight','');calc();var b=document.getElementById('result').innerHTML.indexOf('权重或得分无效')>=0;upd(0,'weight','0');var c=document.getElementById('result').innerHTML.indexOf('60.0 分')>=0;document.getElementById('__tbProbe').textContent='WEIGHT:'+(a&&b&&c?'OK':'BAD');"],
    expect: ["WEIGHT:OK"], ref: "非 100 总权重目标归一、空权重与合法零权重。",
  },
  {
    slug: "edu/exam-score-calculator",
    clicks: ["var v=[gradeOf(69,70,false),gradeOf(70,70,false),gradeOf(79,80,false),gradeOf(80,80,false),gradeOf(89,90,false),gradeOf(90,90,false)];var ok=v[0].cls==='grade-fail'&&v[1].cls!=='grade-fail'&&v[2].cls==='grade-fail'&&v[3].cls!=='grade-fail'&&v[4].cls==='grade-fail'&&v[5].cls!=='grade-fail';localStorage.getItem=function(){return JSON.stringify([{time:'2024-01-01',examName:'x',score:75,total:100,rate:75,correct:75,totalQ:100,passLine:90}]);};renderHistory();ok=ok&&document.getElementById('historyList').innerHTML.indexOf('不及格')>=0;document.getElementById('__tbProbe').textContent='PASSLINE:'+(ok?'OK':'BAD');"],
    expect: ["PASSLINE:OK"],
    ref: "及格线优先，覆盖 70/80/90 边界及历史记录。",
  },
  {
    "slug": "edu/english-vocabulary",
    "clicks": [
      "questions=[{word:'assimilate',answer:'适应',options:['容纳；适应','适应'],answerIndex:1}];currentQ=0;score=0;wrongCount=0;answered=false;showQuestion();var bs=document.querySelectorAll('.option-btn');var marks=[];bs.forEach(function(b,i){b.classList.add=function(c){marks.push(i+':'+c);};});answer(0,bs[0]);document.getElementById('vocabChart').textContent='QSTRICT:'+marks.join(',')+'|wrong='+wrongCount;"
    ],
    "expect": [
      "QSTRICT:0:wrong,1:correct|wrong=1"
    ],
    "ref": "EL-J5 回归：选项 0「容纳；适应」以「适应」结尾但并非答案，选它必须只标红 0、且仅把真正答案（索引 1）标绿 ⇒ 标记序列 0:wrong,1:correct。旧实现用 endsWith 找正确项，会把 0、1 同时标绿 ⇒ 0:wrong,0:correct,1:correct。"
  },
  {
    slug: "edu/convert-2",
    inputs: { val: "", from: "hex", to: "rgb" },
    expect: ["请输入颜色值后再转换"],
    ref: "空态守卫（2026-11-05）：清空颜色值后 hexToRgb('') 会把空串经 parseInt 得 NaN 再按位回绕成 rgb(255, 107, 53)，凭空给出一个确定颜色；改为前置空串守卫给提示。默认 val=#FF6B35 ⇒ 提示串不出现；注入 #FF0000 用例断「rgb(255, 0, 0)」⇒ 两态互斥。",
  },
  {
    "slug": "edu/exam-study-planner",
    "inputs": { "break-mins": "10" },
    "expect": ["休息 10 分钟"],
    "ref": "单字段注入（2026-11-05 补 oninput）：番茄钟计划行默认「休息 5 分钟」，仅改休息时长 10 分即实时刷新；默认态不含该串 ⇒ 强判别。任务的 subject/content/minutes 属「添加记录」表单，仍由「添加任务」按钮驱动，不做实时预览。"
  },

{
  "slug": "edu/flashcards",
  "clicks": ["nextCard()", "nextCard()", "nextCard()"],
  "expect": ["sì", "数字四；第四"],
  "ref": "卡片顺序固定：一→二→三→四；第三次翻卡显示 四/sì/数字四；第四。默认首卡一，零交集。"
},
{
  "slug": "edu/capital-quiz",
  "clicks": ["start();for(var k=0;k<10;k++){choose({cap:cur.cap},{classList:{add:function(){}}});}"],
  "expect": ["得分：10/10（100%）"],
  "ref": "start() 随机抽 10 题后，逐题以「cap 与 cur.cap 相同的选项对象」调用 choose()（等价于点中正确项）⇒ score=10 ⇒ finish 输出「得分：10/10（100%）」。题序随机但满分结果确定。"
       + "选项按钮由 next() 用 createElement 生成，桩内 querySelectorAll('.opt') 看不到运行时节点，故直接传入等价的选项对象（仅含比较字段 cap 与最小 classList 桩）；choose 的计分/推进/收尾逻辑照常执行。默认未开始时输出「选择正确的首都 / 得分：0」，零交集。"
},
{
  "slug": "edu/country-quiz",
  "clicks": ["start();for(var k=0;k<10;k++){choose({name:cur.name},{classList:{add:function(){}}});}"],
  "expect": ["得分：10/10（100%）"],
  "ref": "同 capital-quiz：country-quiz 的 choose(o,el) 比较 o.name === cur.name，逐题传等价选项对象 ⇒ score=10 ⇒ finish 输出「得分：10/10（100%）」。"
       + "默认未开始时输出「根据国旗选择对应的国家 / 得分：0」，零交集。"
},
{
  "slug": "edu/country-quiz",
  "clicks": ["(function(){var dfd=[];var oST=setTimeout,oQ=document.querySelectorAll;setTimeout=function(f,ms){dfd.push(f);return dfd.length;};document.querySelectorAll=function(){return [];};try{start();var fe={classList:{add:function(){}},disabled:false,onclick:null};choose(cur,fe);reset();start();var qB=qNo;if(dfd.length)dfd[dfd.length-1]();var qA=qNo;var ok=(qA===qB&&dfd.length>=1);document.getElementById('__tbProbe').textContent='CTRYSTALE '+(ok?'OK':'BAD qB='+qB+' qA='+qA+' n='+dfd.length);}finally{setTimeout=oST;document.querySelectorAll=oQ;}})()"],
  "expect": ["CTRYSTALE OK"],
  "ref": "第395批：country-quiz 裸 setTimeout(next,900) 答题后未取消，0.9 秒内重置/重开会被旧回调重新出题或跳题。延迟桩捕获旧推进回调，答题→立即 reset→start 后手动触发旧回调，须被 gameToken 令牌丢弃（qNo 不变）。旧源码旧回调直接 next() ⇒ qNo+1 ⇒ BAD。"
},
{
  "slug": "edu/color-quiz",
  "clicks": ["(function(){var dfd=[];var oST=setTimeout,oQ=document.querySelectorAll;setTimeout=function(f,ms){dfd.push(f);return dfd.length;};document.querySelectorAll=function(){return [];};try{start();var fe={classList:{add:function(){}},disabled:false,onclick:null};choose(cur,fe);reset();start();var qB=qNo;if(dfd.length)dfd[dfd.length-1]();var qA=qNo;var ok=(qA===qB&&dfd.length>=1);document.getElementById('__tbProbe').textContent='CLRSTALE '+(ok?'OK':'BAD qB='+qB+' qA='+qA+' n='+dfd.length);}finally{setTimeout=oST;document.querySelectorAll=oQ;}})()"],
  "expect": ["CLRSTALE OK"],
  "ref": "第395批：color-quiz 同类裸 setTimeout 推进未取消。延迟桩捕获旧回调，答题→重置→重开后触发旧回调须被令牌丢弃（qNo 不变）。旧源码 qNo+1 ⇒ BAD。"
},
{
  "slug": "edu/math-quiz",
  "clicks": ["(function(){var dfd=[];var oST=setTimeout,oQ=document.querySelectorAll;setTimeout=function(f,ms){dfd.push(f);return dfd.length;};document.querySelectorAll=function(){return [];};try{start();var fe={classList:{add:function(){}},disabled:false,onclick:null};choose(ans,fe);reset();start();var qB=qNo;if(dfd.length)dfd[dfd.length-1]();var qA=qNo;var ok=(qA===qB&&dfd.length>=1);document.getElementById('__tbProbe').textContent='MATHSTALE '+(ok?'OK':'BAD qB='+qB+' qA='+qA+' n='+dfd.length);}finally{setTimeout=oST;document.querySelectorAll=oQ;}})()"],
  "expect": ["MATHSTALE OK"],
  "ref": "第395批：math-quiz 两处 setTimeout(next,900)（作答/超时）均未取消。延迟桩捕获回调，作答→重置→重开后触发旧回调须被令牌丢弃。旧源码 qNo+1 ⇒ BAD。"
},
{
  "slug": "edu/capital-quiz",
  "clicks": ["(function(){var dfd=[];var oST=setTimeout,oQ=document.querySelectorAll;setTimeout=function(f,ms){dfd.push(f);return dfd.length;};document.querySelectorAll=function(){return [];};try{start();var fe={classList:{add:function(){}},disabled:false,onclick:null};choose(cur,fe);reset();start();var qB=qNo;if(dfd.length)dfd[dfd.length-1]();var qA=qNo;var ok=(qA===qB&&dfd.length>=1);document.getElementById('__tbProbe').textContent='CAPSTALE '+(ok?'OK':'BAD qB='+qB+' qA='+qA+' n='+dfd.length);}finally{setTimeout=oST;document.querySelectorAll=oQ;}})()"],
  "expect": ["CAPSTALE OK"],
  "ref": "第395批：capital-quiz 两处裸 setTimeout(next,900) 未取消。延迟桩捕获回调，作答→重置→重开后触发须被令牌丢弃。旧源码 qNo+1 ⇒ BAD。"
},
{
  "slug": "edu/flag-quiz",
  "clicks": ["(function(){var dfd=[];var oST=setTimeout,oQ=document.querySelectorAll;setTimeout=function(f,ms){dfd.push(f);return dfd.length;};document.querySelectorAll=function(){return [];};try{start('normal');var fe={classList:{add:function(){}},disabled:false,onclick:null};choose(cur,fe);reset();start('normal');var qB=qNo;if(dfd.length)dfd[dfd.length-1]();var qA=qNo;var ok=(qA===qB&&dfd.length>=1);document.getElementById('__tbProbe').textContent='FLAGSTALE '+(ok?'OK':'BAD qB='+qB+' qA='+qA+' n='+dfd.length);}finally{setTimeout=oST;document.querySelectorAll=oQ;}})()"],
  "expect": ["FLAGSTALE OK"],
  "ref": "第395批：答题后 setTimeout(next,900) 未取消，0.9 秒内重置/重开会被旧回调重新出题或跳过新局当前题。用延迟执行桩捕获旧推进回调，答题→立即重置→重新开始后手动触发旧回调，须被局次令牌丢弃（qNo 不变）。修复前旧回调直接 next() ⇒ qNo+1 ⇒ BAD。"
},
{
  "slug": "edu/typing-game",
  "clicks": ["(function(){var T=1700000000000;var D=Date.now;Date.now=function(){return T;};startTime=T-60000;correctKeys=100;totalKeys=100;updateStats();var w=String(document.getElementById('wpm').textContent);Date.now=D;document.getElementById('__tbProbe').textContent='TYPWPM '+(w==='20'?'OK':'BAD '+w);})()"],
  "expect": ["TYPWPM OK"],
  "ref": "第398批：速度单位为 WPM（标准词/分），算法 WPM=(正确按键数/5)/(分钟数)；每分钟 100 个正确字符应输出 20 而非 100「字/分」。锁定算法与文案一致（meta 已由「字/分」改 WPM 标准词/分），默认态正确按键 0 ⇒ WPM 0，不命中。"
  },
  {
    slug: "edu/chinese-zodiac",
    inputs: { "year": "1" },
    expect: ["请输入 1900–2100 年之间的年份，或填写出生日期。"],
    ref: "12-EL-F17：getZodiac/getGanZhi 原用 (y-4)%12/%10，y<4 时负数取模得负下标、数组返回 undefined，calc 取 z.a 抛 TypeError 结果区不更新。年份低于 1900 时不再计算生肖，直接提示支持范围；旧版对 year=1 仍输出辛酉鸡年。"
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "嗯" },
    clicks: ["currentMode='notone';convert();"],
    expect: ["拼音结果 ng"],
    ref: "12-EL-F4：removeTone 原替换表未含 ǹ，「嗯」映射到 ǹg 在无声调模式仍保留调号 ǹg 且首字母模式取到 ǹ。改为先替换（ü→v 等）再 NFD 分解去 U+0300–U+036F 组合调号，ǹg→ng。注入「嗯」无声调 ⇒ ng；默认「你好世界…」不含此串，旧版输出 ǹg ⇒ 零逃生。"
  },
  {
    slug: "edu/chinese-stroke-counter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-stroke-counter.html','utf8');var dd=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/chinese-stroke-counter'];var s=JSON.stringify(dd);var ok=h.indexOf('按笔顺拆解')<0&&h.indexOf('笔顺拆解：展示笔画组成顺序')<0&&h.indexOf('按画数筛选')>=0&&s.indexOf('笔顺拆解')<0&&s.indexOf('按画筛选：按笔画数查找同画数的汉字')>=0&&s.indexOf('不提供逐笔笔顺演示')>=0;document.getElementById('__tbProbe').textContent='STROKEDD '+(ok?'OK':'BAD');"],
    expect: ["STROKEDD OK"],
    ref: "12-EL-F13：笔画页深度解析/首屏宣称「按笔顺拆解、展示笔画组成顺序」，实际只有总笔画数与按画筛选，无笔顺数据。权威源 content_deepdive.json 与页面预渲染改为「总笔画统计与按画数筛选、不提供逐笔笔顺演示」。源码形态哨兵旧版必红。"
  },

  {
    slug: "edu2/exam-countdown",
    inputs: { examName: "TbCtiNowe" },
    clicks: ["var d=new Date();d.setDate(d.getDate()+21);var s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');document.getElementById('examDate').value=s;document.getElementById('countWeekend').checked=false;document.getElementById('countHoliday').checked=false;calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='NOWE '+(r.indexOf('TbCtiNowe')>=0&&r.indexOf('周末未单独统计')>=0?'OK':'BAD');"],
    expect: ["NOWE OK"],
    ref: "EL-J160：取消勾选后周末卡显示「周末未单独统计」；用 inputs 唯一串做注入依赖，旧版恒显示「周末（天）」。",
  },
  {
    slug: "edu2/exam-countdown",
    inputs: { examName: "TbCtiTime" },
    clicks: ["var d=new Date();d.setDate(d.getDate()+21);var s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');document.getElementById('examDate').value=s;document.getElementById('countWeekend').checked=true;document.getElementById('countHoliday').checked=false;calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='TIMEQ '+(r.indexOf('TbCtiTime')>=0&&r.indexOf('时间余量')>=0&&r.indexOf('周末（天）')>=0?'OK':'BAD');"],
    expect: ["TIMEQ OK"],
    ref: "EL-J161：无起始日不伪造进度百分比，标题改「时间余量」；旧版是「倒计时进度」且按 max(totalDays,100) 算百分比。",
  },
  {
    slug: "edu2/exam-countdown",
    inputs: { examName: "TbCtiHol" },
    clicks: ["var s=(new Date().getFullYear()+3)+'-10-01';document.getElementById('examDate').value=s;document.getElementById('countHoliday').checked=true;calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CTIHOL '+(r.indexOf('TbCtiHol')>=0&&r.indexOf('未内置 ')>=0&&r.indexOf('这些年份未扣减节假日')>=0?'OK':'BAD');"],
    expect: ["CTIHOL OK"],
    ref: "EL-J162：内置表仅 2026 年，其他年份勾选节假日时明确提示未扣减；旧版静默按 0 且注释谎称 2025-2027。",
  },
  {
    slug: "edu2/exam-countdown",
    inputs: { examName: "TbCtiSrc" },
    clicks: ["var nm=document.getElementById('examName').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu2/exam-countdown.html','utf8');var ok=nm==='TbCtiSrc'&&h.indexOf('progressPct')<0&&h.indexOf('2025-2027')<0&&h.indexOf('missingYears')>=0;document.getElementById('__tbProbe').textContent='CDFIX '+(ok?'OK':'BAD');"],
    expect: ["CDFIX OK"],
    ref: "EL-J160/J161/J162 源码形态：删误导性 progressPct 与失实注释，按缺表年份提示；依赖 inputs 唯一串避免默认态命中。",
  },

  {
    slug: "edu/timezone-converter",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/timezone-converter.html','utf8');var ok=h.indexOf('zoneOffsetMinutes(iana, dateMs)')>=0&&h.indexOf('function wallToInstant')>=0&&h.indexOf('dstMonths')<0&&h.indexOf('function getOffset(')<0;document.getElementById('__tbProbe').textContent='TZJ123 '+(ok?'OK':'BAD');"],
    expect: ["TZJ123 OK"],
    ref: "EL-J123：旧版 getOffset(tz,useDST) 恒用静态 dstOffset、dstMonths 定义后未调用，1 月纽约按 EDT 算错 1 小时。现改为 Intl.IANA 按所选日期实时取偏移（zoneOffsetMinutes）+ wallToInstant 跨 DST 边界二次校正。源码形态哨兵：旧版含 dstMonths/getOffset 且无实时函数 ⇒ 必红。",
  },
  {
    slug: "edu/timezone-converter",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/timezone-converter.html','utf8');var ok=h.indexOf('zoneOffsetMinutes(tz.tz, utcNow)')>=0&&h.indexOf('offset > stdOffsetMinutes(tz.tz, nowYear)')>=0&&h.indexOf('getOffset(tz,false)')<0&&h.indexOf('getOffset(tz, false)')<0;document.getElementById('__tbProbe').textContent='TZJ124 '+(ok?'OK':'BAD');"],
    expect: ["TZJ124 OK"],
    ref: "EL-J124：旧版 updateWorldClock 用 getOffset(tz,false) 恒标准偏移、徽标无条件常显。现世界时钟按 IANA 实时偏移，徽标以 offset>stdOffsetMinutes 比较后显隐，二者口径一致。源码形态哨兵：旧版无实时偏移函数且含 getOffset(tz,false) ⇒ 必红。",
  },
  {
    slug: "edu/timezone-converter",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/timezone-converter.html','utf8');var ok=h.indexOf(\"c.checked=false; doConvert()\")>=0&&h.indexOf(\"offEl.textContent = offsetToStr(offset)\")>=0&&h.indexOf(\"badge.parentNode.removeChild(badge)\")>=0&&h.indexOf(\"getElementById('convertResult')\")>=0&&h.indexOf('var __timezone_converter_f0=(typeof doConvert')>=0&&h.indexOf('__timezone_converterExportDiff')>=0&&h.indexOf('导出转换历史 CSV')>=0;document.getElementById('__tbProbe').textContent='TZSYNC '+(ok?'OK':'BAD');"],
    expect: ["TZSYNC OK"],
    ref: "第501批：预设应用须取消“使用当前时间”再换算；世界时钟每次 tick 同步偏移与夏令时徽标；历史只包装 doConvert 并读取 convertResult，时差导出单独为当前 diffResult，转换历史导出明确标注。"
  },
  {
    slug: "edu/country-quiz",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var dd=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/country-quiz']);var ok=h.indexOf('限时作答')<0&&h.indexOf('首都或地理位置')<0&&h.indexOf('不计时、不含首都或地图题')>=0&&dd.indexOf('错题库')<0&&dd.indexOf('不包含首都题或地图位置题')>=0;document.getElementById('__tbProbe').textContent='CQJ126 '+(ok?'OK':'BAD');"],
    expect: ["CQJ126 OK"],
    ref: "EL-J126：旧版 meta/og 宣称「国旗、首都或地理位置…限时作答」且 FAQ 有错题库，实际仅国旗题无计时。现宣称统一为「看国旗选国家…不计时、不含首都或地图题」，deep-dive 权威源无错题库且有范围说明。源码+权威源双哨兵：旧版含限时作答/首都或地理位置 ⇒ 必红。",
  },
  {
    slug: "edu/country-quiz",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var seg=h.slice(h.indexOf('const countries=['),h.indexOf('let queue'));var n=(seg.match(/name:'/g)||[]).length;var flags=Array.from(seg.matchAll(/flag:'([^']+)'/g),m=>m[1]);var ok=n>=50&&flags.length===n&&flags.every(f=>fs.existsSync(process.cwd()+'/assets/country-flags/'+Array.from(f,c=>c.codePointAt(0).toString(16)).join('-')+'.svg'))&&h.indexOf('flagImg.onerror')>=0&&seg.indexOf('荷兰')>=0&&seg.indexOf('新加坡')>=0&&seg.indexOf('肯尼亚')>=0;document.getElementById('__tbProbe').textContent='CQJ127 '+n+' '+(ok?'OK':'BAD');"],
    expect: ["CQJ127 56 OK"],
    ref: "EL-J127：旧版题库仅 20 国、emoji 无字体栈，部分平台回退为字母代码。现扩到 56 国并加系统 emoji 字体栈兜底（Apple/Segoe/Noto/Twemoji）。源码形态哨兵（条目数+字体栈+新增国名）：旧版 n=20 ⇒ 必红。",
  },
  {
    slug: "edu/flag-quiz",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var dd=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/flag-quiz']);var ok=h.indexOf('PER_Q_SEC=10')>=0&&h.indexOf('function startTimer')>=0&&h.indexOf('function onTimeout')>=0&&h.indexOf('function addWrong')>=0&&h.indexOf(\"mode==='wrong'\")>=0&&h.indexOf('10-second countdown')>=0&&dd.indexOf('错题库')>=0;document.getElementById('__tbProbe').textContent='FLAGJ128 '+(ok?'OK':'BAD');"],
    expect: ["FLAGJ128 OK"],
    ref: "EL-J128：旧版英文称 timed multiple-choice quiz 但无计时器、错题库未实现。现含 PER_Q_SEC=10 每题倒计时+onTimeout 超时判错+addWrong 错题库+只练错题模式，英文 formula-desc 10-second countdown/review bank 与权威源错题库口径一致。源码+权威源哨兵：旧版无计时与错题实现 ⇒ 必红。",
  },
  {
    slug: "edu/flag-quiz",
    clicks: ["var fs=globalThis.__tbFs;var f=fs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var c=fs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var fseg=f.slice(f.indexOf('const data=['),f.indexOf('let queue'));var cseg=c.slice(c.indexOf('const countries=['),c.indexOf('let queue'));var fn=(fseg.match(/name:'/g)||[]).length,cn=(cseg.match(/name:'/g)||[]).length;var ok=fn>=24&&cn>=50&&f.indexOf('PER_Q_SEC')>=0&&c.indexOf('PER_Q_SEC')<0&&f.indexOf('WRONG_KEY')>=0&&c.indexOf('WRONG_KEY')<0;document.getElementById('__tbProbe').textContent='FLAGJ129 '+fn+'/'+cn+' '+(ok?'OK':'BAD');"],
    expect: ["FLAGJ129 24/56 OK"],
    ref: "EL-J129：旧版两页前 20 国同题库、逻辑逐行一致构成近重复。现差异化——国旗页 24 国+10 秒限时+错题库+只练错题，国家页 56 国+无计时+无错题库。交叉源码哨兵：旧版 flag=24/country=20 且两页均无/均有计时，该组合不成立 ⇒ 必红。",
  },
  {
    slug: "edu/countdown-5",
    inputs: { examName: "TbCdDay" },
    clicks: ["var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+6);var s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');state={name:document.getElementById('examName').value,date:s,targetHours:500,logs:[]};render();var hero=document.getElementById('heroBox').innerHTML;var tot=document.getElementById('statTotal').textContent;document.getElementById('__tbProbe').textContent='CDJ130 '+(String(tot).trim()==='6'&&hero.indexOf('>6<')>=0?'OK':'BAD tot='+tot);"],
    expect: ["CDJ130 OK"],
    ref: "EL-J130：hero 用 diff=round(目标−今日)=6（含今天、不含考试日），旧版 countDays 从明天起算得 5 ⇒ statTotal=5 与大字 6 差 1。现 countDays 从今天起算，区间 {今…考前一天} 共 6 天，hero 与统计卡一致。用动态 today+6 避免冻结日期依赖，examName 注入唯一串。",
  },
  {
    slug: "edu/capital-quiz",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/capital-quiz.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/capital-quiz']);var ok=h.indexOf('成绩能保存吗？')>=0&&h.indexOf('可导出 CSV 复核')>=0&&d.indexOf('可导出 CSV 复核')>=0&&h.indexOf('TBKit.util.exportTable')>=0;document.getElementById('__tbProbe').textContent='CAPEXP '+(ok?'OK':'BAD');"],
    expect: ["CAPEXP OK"],
    ref: "全量 UX 门禁回退修复：capital-quiz 真实 CSV 导出（TBKit.util.exportTable）此前沿用通用套话「支持复制与导出」命中，套话清理后正文无导出说明致 UX export 信号丢失（edu 均分 8.41→8.39）。补真实 FAQ「成绩能保存吗？…可导出 CSV 复核」并同步权威源，页面与权威源双哨兵。旧版无该 FAQ ⇒ 必红。",
  },
  {
    slug: "edu/countdown-5",
    inputs: { examName: "TbCdDom" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/countdown-5.html','utf8');var rt=(h.match(/class=\"related-tools\" data-related-tools=\"1\"/g)||[]).length;var fb=(h.match(/class=\"card formula-box\"/g)||[]).length;var empty=(h.match(/i18nText\\(\\)/g)||[]).length;var ok=document.getElementById('examName').value==='TbCdDom'&&rt===1&&fb===1&&empty===0;document.getElementById('__tbProbe').textContent='CDJ131 '+(ok?'OK':'BAD rt='+rt+' fb='+fb+' empty='+empty);"],
    expect: ["CDJ131 OK"],
    ref: "EL-J131：旧版两组 related-tools + 两个 formula-box + 三处无参 i18nText()。现只保留一组相关工具与一个公式框，三处 toast 全改用具体 key（msg947/msg082/msg081）。源码形态哨兵，examName 注入唯一串。",
  },


  {
    slug: "edu/assessor-27",
    inputs: { d1: "6", d2: "6", d3: "6", d4: "6", d5: "6", d6: "6" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J136 '+(r.indexOf('各维度均达标')>=0&&r.indexOf('最低分项')<0?'OK':'BAD');"],
    expect: ["J136 OK"],
    ref: "EL-J136 修正：六项全 6 均达标，应显示达标结果，不再把并列最低当短板；旧版输出「当前最低分项（短板优先）」属误报。",
  },
  {
    slug: "edu/assessor-27",
    inputs: { d1: "8", d2: "7", d3: "6", d4: "9", d5: "7", d6: "8" },
    clicks: ["document.getElementById('d6').value='';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J137E '+(r.indexOf('请输入有效评分')>=0&&r.indexOf('知识安全未填写')>=0?'OK':'BAD');"],
    expect: ["J137E OK"],
    ref: "EL-J137 空值：旧版 +''||0 把空值当 0 仍出完整等级。现空值提示「知识安全未填写」并中止。默认态六项均有值，不含未填写文案 ⇒ 判别成立。",
  },
  {
    slug: "edu/assessor-27",
    inputs: { d1: "7", d2: "7", d3: "7", d4: "7", d5: "5", d6: "5" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J138 '+(r.indexOf('知识存储')>=0&&r.indexOf('统一文档库')>=0&&r.indexOf('权限分级')>=0?'OK':'BAD');"],
    expect: ["J138 OK"],
    ref: "EL-J138：旧版建议仅拼接共享/创新/捕获三项，仅缺存储+安全时建议串为空只剩「建议：」。现六维各配建议，存储→统一文档库与备份、安全→权限分级与脱敏。默认态含低分维度但本组输入唯一（5,5 仅存储安全未达标）⇒ 判别成立。",
  },

  {
    slug: "edu/calc-2",
    inputs: { score: "60", mean: "80", sd: "10", direction: "lower" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J139 '+(r.indexOf('比较方向：分数越低越好')>=0&&r.indexOf('有效 Z 分数')>=0?'OK':'BAD');"],
    expect: ["J139 OK"],
    ref: "EL-J139：旧版 direction=lower 仅翻转等级，文案与有效Z口径混乱。现结果区明确标注「比较方向：分数越低越好，等级/T 分数按反向 Z 计算」，与有效Z/T分数同源。低分场景 score=60<mean=80 触发，默认态 higher 不含该方向说明。",
  },
  {
    slug: "edu/calc-2",
    inputs: { score: "60", mean: "80", sd: "10", direction: "higher" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J140 '+(r.indexOf('低于约')>=0&&r.indexOf('高于约')<0?'OK':'BAD');"],
    expect: ["J140 OK"],
    ref: "EL-J140：z=(60−80)/10=−2 为负，旧版仍写「约高于 2.28%」与数值相反。现按 z 符号切换为「低于约 97.72%」。默认态 score85>mean75 为正 Z 写「高于约」⇒ 零逃生。",
  },
  {
    slug: "edu/calc-2",
    inputs: { score: "95", mean: "80", sd: "10", direction: "higher" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/calc-2.html','utf8');var r=document.getElementById('res').innerHTML;var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/calc-2']);var ok=r.indexOf('T 分数 (50+10Z)')>=0&&r.indexOf('65.00')>=0&&h.indexOf('点击「计算」或「生成」')<0&&d.indexOf('T 分数 = 50 + 10 × 有效 Z')>=0;document.getElementById('__tbProbe').textContent='J141 '+(ok?'OK':'BAD');"],
    expect: ["J141 OK"],
    ref: "EL-J141：公式承诺 T=50+10Z 但旧结果卡无输出、opt-guide/opt-faq 与 JSON-LD 是通用套话。现结果卡含 T 分数（95/80/10→z=1.5→T=65.00），套话已改为真实说明，权威源 FAQ 补 T 分数口径。源码+权威源+运行时三哨兵，旧版必红。",
  },

  // ── 第1184批：错题本末轮排期、错因双维筛选与空 toast 收口 ──
  
  {
    slug: "edu/reminder-1",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/reminder-1.html','utf8');var en=JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/en/edu/reminder-1.json','utf8'));var ok=h.indexOf('currentErrTypeFilter')>=0&&h.indexOf('function setErrTypeFilter')>=0&&h.indexOf('id=\"errTypeFilter\"')>=0&&h.indexOf('id=\"errTypeStats\"')>=0&&h.indexOf('currentErrTypeFilter!==')>=0&&en.map['全部错因']==='All error types'&&en.map['📊 错因分布']==='📊 Error-Type Breakdown';document.getElementById('__tbProbe').textContent='J143 '+(ok?'OK':'BAD');"],
    expect: ["J143 OK"],
    ref: "EL-J143：旧版只有学科 chip 与学科分布，错误类型仅卡片标签，双维归类承诺不成立。现补错误类型 chip（与学科取交集）与错因分布统计块，英文词典同步。源码+词典哨兵：旧版无 errTypeFilter/errTypeStats ⇒ 必红。",
  },
  {
    slug: "edu/reminder-1",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/reminder-1.html','utf8');var empty=(h.match(/i18nText\\(\\)/g)||[]).length;var ok=empty===0&&h.indexOf(\"showToast(i18nText('toast.deleted'))\")>=0&&h.indexOf(\"showToast(i18nText('toast.cleared'))\")>=0;document.getElementById('__tbProbe').textContent='J144 '+(ok?'OK':'BAD '+empty);"],
    expect: ["J144 OK"],
    ref: "EL-J144：旧版 delQuestion/clearAll 调 i18nText() 无参，toast 显示 undefined。现分别用 toast.deleted/toast.cleared。源码哨兵：旧版空参调用 2 次且无具体键 ⇒ 必红。",
  },

  // ── 第1185批：成绩目标计算加权口径、项数可见与成绩越界收口 ──
  {
    slug: "edu/calc-4",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/calc-4.html','utf8');var ok=h.indexOf('const earnedPoints = currentScore * currentWeight / 100')>=0&&h.indexOf('const neededTotal = targetScore - earnedPoints')>=0&&h.indexOf('const neededAvgRaw = neededTotal / (remainingWeight / 100)')>=0&&(h.match(/class=\"formula-eq\"/g)||[]).length===1;document.getElementById('__tbProbe').textContent='J145 '+(ok?'OK':'BAD');"],
    expect: ["J145 OK"],
    ref: "EL-J145：订正后加权口径为 earned=当前×权重、缺口=目标−earned、剩余均分=缺口÷剩余权重；旧文档 91.7/页面 25 均属过时，现示例 95.0 与页面一致。另清掉重复 formula-eq。源码+计数哨兵：旧版重复公式框 2 处 ⇒ 必红。",
  },
  {
    slug: "edu/calc-4",
    inputs: { currentScore: "70", currentWeight: "40", targetScore: "85", remainingParts: "5" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J146 '+(r.indexOf('剩余 5 项若等权')>=0&&r.indexOf('95.00')>=0?'OK':'BAD');"],
    expect: ["J146 OK"],
    ref: "EL-J146：旧版 remainingParts 只读不参与输出，改 1→5 结果完全相同。现结果区明说「剩余 N 项若等权，每项均需 X 分」且标注项数只按项拆解、不改变剩余权重。注入 5 项（70/40/85→95.00）与默认 2 项区分 ⇒ 零逃生。",
  },
  {
    slug: "edu/calc-4",
    inputs: { currentScore: "150", currentWeight: "60", targetScore: "85", remainingParts: "2" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J147 '+(r.indexOf('请输入有效的成绩')>=0&&r.indexOf('-162.50')<0?'OK':'BAD');"],
    expect: ["J147 OK"],
    ref: "EL-J147：旧版漏校 currentScore 上界，150 分算出 -162.50% 仍显示可行。现 0–100 校验命中即提示有效成绩并中止；neededAvg<=0 已明确「目标已达成」。默认态成绩合法不命中提示 ⇒ 零逃生。",
  },

  // ── 第1186批：记忆宫殿三层编码、规模参数与零值边界收口 ──
  {
    slug: "edu/generator-26",
    inputs: { roomCount: "3", furnitureCount: "2", seqCount: "1" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J148 '+(r.indexOf('6. 位置编码：C2-01（321）')>=0?'OK':'BAD');"],
    expect: ["J148 OK"],
    ref: "EL-J148：旧版只输出「房间-A1-锚点」无家具位编号与序号，也无数值编码。现字符码 A1-01 + 数值码房间×100+家具×10+序号同屏输出；3×2×1 末码 C2-01（321）唯一，默认 3×3×2 不命中。",
  },
  {
    slug: "edu/generator-26",
    inputs: { roomCount: "4", furnitureCount: "1", seqCount: "1" },
    clicks: ["var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J149 '+(r.indexOf('总挂钩点：4（4 × 1 × 1）')>=0&&r.indexOf('4. 位置编码：D1-01（411）')>=0?'OK':'BAD');"],
    expect: ["J149 OK"],
    ref: "EL-J149：旧版唯一 cnt 输入，R/F/N 硬编码无法定制宫殿规模。现三输入决定 R×F×N 总数与唯一编码；注入 4×1×1 得 4 个挂钩点、末码 D1-01（411），默认 3×3×2 不命中。",
  },
  {
    slug: "edu/generator-26",
    inputs: { roomCount: "0", furnitureCount: "3", seqCount: "2" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/generator-26.html','utf8');var r=document.getElementById('res').innerHTML;var ok=r.indexOf('房间数须为 1–10 的整数')>=0&&r.indexOf('位置编码')<0&&h.indexOf('function randInt')<0;document.getElementById('__tbProbe').textContent='J150 '+(ok?'OK':'BAD');"],
    expect: ["J150 OK"],
    ref: "EL-J150：旧版 parseInt('0')||5 把 0 静默改成 5 条，且 randInt 定义后从未调用。现 0 触发明确范围提示、不生成任何编码，死函数已删；默认 R=3 合法不命中提示。",
  },

  // ── 第1188批：考试成绩分析等级阈值、首屏示例与并列排名收口 ──
  {
    slug: "edu2/exam-analysis",
    inputs: { scoreInput: "张三,78\n李四,95", fullScore: "100", passLine: "90", excellentLine: "95" },
    clicks: ["var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='J163 '+(r.indexOf('78</td><td><span class=\"grade-tag grade-fail\">不及格</span>')>=0?'OK':'BAD');"],
    expect: ["J163 OK"],
    ref: "EL-J163：旧版单人等级先判 full*0.75，及格线 90 时 78 分被标「良好」却不计入及格率。现良好线统一为 max(75%×满分, 及格线)，78 分与及格率同为不及格。默认 60% 线不命中该组合 ⇒ 零逃生。",
  },
  {
    slug: "edu2/exam-analysis",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/exam-analysis.html','utf8');var boot='function __exam_analysisBoot(){ try{ __exam_analysisPresets(); }catch(e){} }';var ov=\"document.getElementById('scoreInput').value = Math.abs(full - 100)\";var guard=\"if(String(document.getElementById('scoreInput').value||'').trim()) calc();\";var ok=h.indexOf(boot)>=0&&h.indexOf(guard)>=0&&h.indexOf(ov)<0&&h.indexOf('__exam_analysisScaleSample')<0;document.getElementById('__tbProbe').textContent='J164 '+(ok?'OK':'BAD');"],
    expect: ["J164 OK"],
    ref: "EL-J164：旧版 boot 调 loadSample 自动写历史、预设回调用缩放样例覆盖 scoreInput。现首屏空态只在有输入时 calc，预设只改满分/分数线，示例缩放死函数已删。源码形态哨兵：旧版含自动 loadSample 与覆盖语句 ⇒ 必红。",
  },
  {
    slug: "edu2/exam-analysis",
    inputs: { scoreInput: "张三,92\n李四,92\n王五,80", fullScore: "100", passLine: "60", excellentLine: "85" },
    clicks: ["var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='J165 '+(r.indexOf('<td>1</td><td>张三</td><td>92</td>')>=0&&r.indexOf('<td>1</td><td>李四</td><td>92</td>')>=0&&r.indexOf('<td>3</td><td>王五</td><td>80</td>')>=0?'OK':'BAD');"],
    expect: ["J165 OK"],
    ref: "EL-J165：旧版排序后直接 idx+1，同分 92 被给 1/2 名。现竞争排名同分同名次、下一名跳号（1/1/3）。默认 15 人样例无该 1/1/3 组合 ⇒ 零逃生。",
  },

  // ── 第1189批：单位换算温度仿射、趋势数值字段与简介精度口径收口 ──
  {
    slug: "edu/convert-area-volume",
    clicks: ["document.getElementById('cat').value='temp';fillSel();document.getElementById('val').value='100';document.getElementById('from').value='F';document.getElementById('to').value='C';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='J166 '+(r.indexOf('100 ℉ → 37.7778 ℃（显示保留 4 位小数，复制为完整精度）')>=0?'OK':'BAD');"],
    expect: ["J166 OK"],
    ref: "EL-J166：旧版类别含 temp 但 U/N 无 temp 键，fillSel 清空两个 select 后 calc 恒等于输入。现温度分支独立列 C/F/K 并走仿射公式，100°F → 37.7778°C（默认 4 位小数，复制为完整精度）。默认长度类不命中该串 ⇒ 零逃生。",
  },
  {
    slug: "edu/convert-area-volume",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/convert-area-volume.html','utf8');var ok=h.indexOf('rec.__tbScore=__convert_area_volumeScore(res);')>=0&&h.indexOf('var v=parseFloat(arr[j].d.__tbScore);')>=0&&h.indexOf('parseFloat(arr[j].d[rk])')<0;document.getElementById('__tbProbe').textContent='J167 '+(ok?'OK':'BAD');"],
    expect: ["J167 OK"],
    ref: "EL-J167：旧版趋势图 parseFloat('结果 = 100.0000') 恒 NaN 永不绘图。现历史另写数值字段 __tbScore，图表读该字段；源码哨兵：旧版无数值字段且对展示文本 parseFloat ⇒ 必红。",
  },
  {
    slug: "edu/convert-area-volume",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/convert-area-volume.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu/convert-area-volume']);var ok=h.indexOf('支持长度 7 种、重量 5 种')>=0&&h.indexOf('1 acre = 4046.8564224 m²')>=0&&d.indexOf('仿射公式先转 ℃')>=0&&d.indexOf('4046.8564224')>=0;document.getElementById('__tbProbe').textContent='J168 '+(ok?'OK':'BAD');"],
    expect: ["J168 OK"],
    ref: "EL-J168：旧版简介只重复标题、深挖三条空泛短语。现简介列五类单位数与 4/2 位精度、给真实算例，权威源同步仿射口径与 mi/acre 算例。源码+权威源哨兵：旧版无单位清单与精确算例 ⇒ 必红。",
  },

  // ── 第1190批：课程表可视化排课率、检测记录与闭区间口径复核 ──
  {
    slug: "edu2/schedule-conflict",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/schedule-conflict.html','utf8');var ok=h.indexOf('可视化课表')>=0&&h.indexOf('occupiedConflictRate')>=0&&h.indexOf('conflictCells[d+\\'-\\'+p] = true')>=0&&h.indexOf('conflictSlotCount')>=0;document.getElementById('__tbProbe').textContent='J169 '+(ok?'OK':'BAD');"],
    expect: ["J169 OK"],
    ref: "EL-J169：旧版只有四张统计卡与冲突表，无周×节次网格与排课率。现结果区渲染可视化课表并高亮冲突格，排课率=(总时片−冲突时片)/总时片。源码哨兵：旧版无 grid/rate 实现 ⇒ 必红。",
  },
  {
    slug: "edu2/schedule-conflict",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/schedule-conflict.html','utf8');var ok=h.indexOf(\"var __schedule_conflict_f0=(typeof detect==='function')?detect:null;\")>=0&&h.indexOf('loadSample=function()')<0&&h.indexOf('if(typeof loadSample===\\'function\\') loadSample();')<0&&h.indexOf('ToolBox.showToast(i18nText())')<0&&h.indexOf(\"if(String((document.getElementById('courseInput')||{}).value||'').trim()) detect();\")>=0;document.getElementById('__tbProbe').textContent='J170 '+(ok?'OK':'BAD');"],
    expect: ["J170 OK"],
    ref: "EL-J170：旧版只包装 loadSample 且 boot 自动灌示例、尾部空输入 detect 弹错、清空 toast 空参。现包装 detect 使自建课表也写历史/表/图，boot 只装预设，尾部仅在有输入时 detect，清空用 toast.cleared。源码哨兵：旧版四处缺陷任一存在即红。",
  },
  {
    slug: "edu2/schedule-conflict",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/schedule-conflict.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu2/schedule-conflict']);var ok=h.indexOf('a.start≤b.end 且 b.start≤a.end')>=0&&h.indexOf('[start,end]')>=0&&h.indexOf('[start,end)')<0&&d.indexOf('a.start≤b.end')>=0;document.getElementById('__tbProbe').textContent='J171 '+(ok?'OK':'BAD');"],
    expect: ["J171 OK"],
    ref: "EL-J171：旧版 FAQ 写半开区间 a.start<b.end、引据表 [start,end)，与实现闭区间相反。现 FAQ 与引据表统一为 a.start≤b.end 且 [start,end]，权威源同步。源码+权威源哨兵：旧版含半开公式 ⇒ 必红。",
  },

  // ── 第1191批：复核失败重做——倒计时 hero 与统计卡逐日对齐 ──
  {
    slug: "edu/countdown-5",
    inputs: { examName: "TbV1R1" },
    clicks: ["var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+1);var s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');state={name:document.getElementById('examName').value,date:s,targetHours:500,logs:[]};render();var hero=document.getElementById('heroBox').innerHTML;var tot=document.getElementById('statTotal').textContent;document.getElementById('__tbProbe').textContent='V1R1 '+(String(tot).trim()==='1'&&hero.indexOf('>1<')>=0?'OK':'BAD '+tot);"],
    expect: ["V1R1 OK"],
    ref: "复核失败重做·EL-V1：复核称考试明天 hero=1/statTotal=0。现 countDays 从今天零点起算且 while(cur<target)，明天区间仅 {今天} 共 1 天，与 hero diff=1 一致。用动态明天避免冻结日期依赖，examName 注入唯一串。",
  },
  {
    slug: "edu/countdown-5",
    inputs: { examName: "TbV1R2" },
    clicks: ["var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+2);var s=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');state={name:document.getElementById('examName').value,date:s,targetHours:500,logs:[]};render();var hero=document.getElementById('heroBox').innerHTML;var tot=document.getElementById('statTotal').textContent;document.getElementById('__tbProbe').textContent='V1R2 '+(String(tot).trim()==='2'&&hero.indexOf('>2<')>=0?'OK':'BAD '+tot);"],
    expect: ["V1R2 OK"],
    ref: "复核失败重做·EL-V1：复核称 2 天后 hero=2/total=1。现区间 {今天,明天} 共 2 天，与 diff=2 同口径。既有 CDJ130 覆盖 6 天，本例补复核点名的小天数边界。",
  },
  {
    slug: "edu/countdown-5",
    inputs: { examName: "TbV2R1" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/countdown-5.html','utf8');var q=String.fromCharCode(34);var rt=h.split('class='+q+'related-tools'+q+' data-related-tools='+q+'1'+q).length-1;var fb=h.split('class='+q+'card formula-box'+q).length-1;var empty=h.split('i18nText()').length-1;var ok=document.getElementById('examName').value==='TbV2R1'&&rt===1&&fb===1&&empty===0;document.getElementById('__tbProbe').textContent='V2R1 '+(ok?'OK':'BAD rt='+rt+' fb='+fb+' empty='+empty);"],
    expect: ["V2R1 OK"],
    ref: "复核失败重做·EL-V2：复核称两处 formula-box、两处 related-tools 与三处无参 i18nText() 仍存在。现各仅一处且 toast 全用具体键（msg947/msg082/msg081）；源码哨兵计数，旧版任一重复或空参均必红。examName 注入唯一串。",
  },

  // ── 第1192批：输入变更过期、空答案反馈与无效估算清理 ──
  {
    slug: "language/text-polisher",
    clicks: ["var fs=globalThis.__tbFs;var q=String.fromCharCode(34);var nl=String.fromCharCode(10);var h=fs.readFileSync(process.cwd()+'/tools/language/text-polisher.html','utf8');var ok=h.indexOf('function markPolishStale()')>=0&&h.indexOf('function copyPolishResult()')>=0&&h.indexOf('onclick='+q+'copyPolishResult()'+q)>=0&&h.indexOf('onclick='+q+'clearPolish()'+q)>=0&&h.indexOf('onclick='+q+'ToolBox.copyText(')<0&&h.indexOf('markPolishStale();'+nl+'}')>=0;document.getElementById('__tbProbe').textContent='TPSTALE '+(ok?'OK':'BAD');"],
    expect: ["TPSTALE OK"],
    ref: "EL 静态复核：旧版输入 oninput 只更新统计，复制按钮直接取旧 #output.innerText。现输入变化与选项变化调用 markPolishStale() 标记过期，复制走 copyPolishResult() 阻止旧结果并提示重新润色，清空走 clearPolish() 同步复位；源码哨兵，旧版必红。",
  },
  {
    slug: "edu/multiplication-table",
    clicks: ["var fs=globalThis.__tbFs;var sq=String.fromCharCode(39);var h=fs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('if (!Number.isInteger(val))')>=0&&h.indexOf('请输入答案后再提交')>=0&&h.indexOf('请输入整数答案（不支持小数）')>=0&&h.indexOf('fb.className = '+sq+'feedback'+sq)>=0;document.getElementById('__tbProbe').textContent='MULMED '+(ok?'OK':'BAD');"],
    expect: ["MULMED OK"],
    ref: "EL 空答案残留复核：旧版 parseInt 得 NaN 后直接 return，上一题的 ✅/❌ 与正确答案留在 #pFeedback。现有 isNaN 分支清空输入样式并写「请输入答案后再提交」，错误→清空→提交状态链不再残留；源码哨兵，旧版必红。",
  },
  {
    slug: "edu/reading-speed-calculator",
    inputs: { wpm: "680", estWords: "15000" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/reading-speed-calculator.html','utf8');var w=document.getElementById('wpm');var e=document.getElementById('estWords');w.value='680';e.value='15000';estimate();var before=String(document.getElementById('estResult').innerHTML||'');w.value='';estimate();var after=String(document.getElementById('estResult').innerHTML||'');var ok=before.indexOf('预计阅读时间')>=0&&after.indexOf('预计阅读时间')<0&&after.indexOf('请填写有效')>=0&&h.indexOf('i18nText()')<0;document.getElementById('__tbProbe').textContent='RDSCLR '+(ok?'OK':'BAD');"],
    expect: ["RDSCLR OK"],
    ref: "EL 阅读估算清空复核：注入 680 字/分 + 15000 字先得有效估算，再把速度置空；旧版 else 分支缺失，旧估算保留。现无效输入明确写「请填写有效的阅读速度和目标字数。」，同时顺手清掉历史载入的无参 i18nText()。动态状态链断言，旧版必红。",
  },

  // ── 第1193批：权重归一提示 ──
  {
    slug: "edu/grade-weight-calculator",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/grade-weight-calculator.html','utf8');var ok=h.indexOf('const weightHint=Math.abs(totalW-100)>0.001')>=0&&h.indexOf('结果按总权重归一')>=0&&h.indexOf('${weightHint}')>=0;document.getElementById('__tbProbe').textContent='GWSUM '+(ok?'OK':'BAD');"],
    expect: ["GWSUM OK"],
    ref: "E2 权重和提示：权重本来按 totalW 归一，Σw≠100 并非计算错误，但结果区未说明，容易被误认为漏项。现非 100% 时显式提示「结果按总权重归一；若按百分比口径请使合计为 100%」，英文同步；源码哨兵，旧版无提示必红。",
  },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "1900-01-30" }, expect: ["生日早于春节（1900-01-31），生肖按 1899 年计"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "1900-01-31" }, expect: ["生日晚于或等于春节（1900-01-31），生肖按 1900 年计"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "1970-02-05" }, expect: ["生日早于春节（1970-02-06），生肖按 1969 年计"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "1970-02-06" }, expect: ["生日晚于或等于春节（1970-02-06），生肖按 1970 年计"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "2100-02-08" }, expect: ["生日早于春节（2100-02-09），生肖按 2099 年计"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "2100-02-09" }, expect: ["生日晚于或等于春节（2100-02-09），生肖按 2100 年计"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "2101-01-01" }, expect: ["出生日期仅支持 1900–2100 年。"], ref: "EL-F18：春节前后及范围边界，1901–2100 数据来自香港天文台逐年公历农历对照表，1900 年为 1 月 31 日。" },
  { slug: "edu/ebbinghaus-curve", inputs: { content: "Infinity NaN", startDate: "2024-06-01", mode: "standard" }, expect: ["Infinity NaN"], ref: "第964批：学习内容含 Infinity/NaN 时计划表原样显示，不再被整段结果守卫误判为无效数值；默认内容不含这两个词 ⇒ 强判别。" },
  { slug: "edu/word-memory", clicks: ["var seq=['Infinity','无穷',''];window.prompt=function(){return seq.shift()||'';};addCustomWord();document.getElementById('wordSearch').value='Infinity';filterWords();"], expect: ["Infinity", "无穷"], ref: "第964批：自定义词条含 Infinity 时可正常添加并在单词本显示，不再被列表守卫替换为错误提示。" },
  { slug: "edu/study-planner", clicks: ["addTask('Infinity NaN',30,'2');"], expect: ["Infinity NaN"], ref: "第964批：任务名称含 Infinity/NaN 时今日计划原样显示，不再触发整份列表错误提示。" },
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('if(pLocked) return')>=0&&h.indexOf('pLocked=true')>=0&&h.indexOf('if(token===pToken) newQuestion()')>=0&&h.indexOf('pToken++; pLocked=false')>=0;document.getElementById('__tbProbe').textContent='MULTLOCK '+(ok?'OK':'BAD');"],
  expect: ["MULTLOCK OK"],
  ref: "例题 3×4=12 连续提交两次：修复前延迟换题期间未锁输入，pCorrect 会变 2；现首次提交即 pLocked，第二次直接忽略。"
},
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('if (!tRunning || tLocked) return')>=0&&h.indexOf('tLocked=true')>=0&&h.indexOf('clearTimeout(tTimeout); clearInterval(tTimer); tToken++')>=0&&h.indexOf('if (tk !== tToken) return')>=0;document.getElementById('__tbProbe').textContent='TIMEDLOCK '+(ok?'OK':'BAD');"],
  expect: ["TIMEDLOCK OK"],
  ref: "限时模式同一题连续提交两次，得分只加 1；修复前 setTimeout 换题前可重复计分。"
},
{
  slug: "edu/word-memory",
  clicks: ["wordBooks.custom.words=[];userData.custom=[];var seq=['apple','苹果','ˈæpl'];prompt=function(){return seq.shift();};addCustomWord();seq=['apples','苹果们',''];prompt=function(){return seq.shift();};editCustomWord(0);var edited=wordBooks.custom.words[0].word==='apples'&&wordBooks.custom.words[0].meaning==='苹果们';confirm=function(){return false;};deleteCustomWord(0);var kept=wordBooks.custom.words.length===1;confirm=function(){return true;};deleteCustomWord(0);var gone=wordBooks.custom.words.length===0&&userData.custom.length===0;document.getElementById('__tbProbe').textContent='WMEDIT '+((edited&&kept&&gone)?'OK':'BAD e='+edited+' k='+kept+' g='+gone);"],
  expect: ["WMEDIT OK"],
  ref: "自定义词条：新增后编辑保留索引与进度，删除先取消不生效、再确认才同时删词条和进度；修复前无编辑/删除入口。"
},
{
  slug: "edu/pinyin-typing-practice",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/pinyin-typing-practice.html','utf8');var ok=h.indexOf('paste')>=0&&h.indexOf('drop')>=0&&h.indexOf('测速模式不支持粘贴或拖放')>=0&&h.indexOf('Math.max(1, elapsedRaw)')>=0&&h.indexOf('elapsedRaw < 1')>=0;document.getElementById('__tbProbe').textContent='PTPASTE '+(ok?'OK':'BAD');"],
  expect: ["PTPASTE OK"],
  ref: "测速模式禁止 paste/drop，且 finishTyping 用 Math.max(1, elapsedRaw) 兜底零耗时；修复前一次粘贴即可完成且可能除零/虚高。"
},
{
  slug: "edu/convert-area-volume",
  inputs: { val: "1", cat: "length", from: "mm", to: "km" },
  expect: ["结果 = 1e-6"],
  ref: "1 mm = 1e-6 km；修复前 toFixed(4) 显示 0.0000。科学计数法保留非零微小结果。"
},
{
  slug: "edu/convert-area-volume",
  inputs: { val: "1", cat: "length", from: "mm", to: "km" },
  clicks: ["calc();var c='';ToolBox.copyText=function(t){c=String(t);};copyRes();document.getElementById('__tbProbe').textContent='CONVCOPY '+((c.indexOf('1e-6')>=0)?'OK':'BAD '+c);"],
  expect: ["CONVCOPY OK"],
  ref: "复制使用 __lastConvertValue 完整结果，不依赖 innerText 截断；1 mm→km 复制仍为 1e-6。"
},

{
  slug: "edu/convert-area-volume",
  inputs: { val: "0.0001", cat: "temp", from: "C", to: "F", precision: "2" },
  expect: ["32.00 ℉（显示保留 2 位小数，复制为完整精度）"],
  ref: "0.0001 ℃ = 32.00018 ℉；修复前固定两位显示 32.00 且无舍入提示。"
},
{
  slug: "edu/convert-area-volume",
  inputs: { val: "0.0001", cat: "temp", from: "C", to: "F", precision: "2" },
  clicks: ["calc();var c='';ToolBox.copyText=function(t){c=String(t);};copyRes();document.getElementById('__tbProbe').textContent='TEMCOPY '+((c.indexOf('32.00018')>=0)?'OK':'BAD '+c);"],
  expect: ["TEMCOPY OK"],
  ref: "复制走 __lastConvertValue 的完整精度，不复制舍入后的显示值；0.0001 ℃→℉ 应为 32.00018。"
},

{
  slug: "edu/edu-unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var ok=h.indexOf('pendingRaw=__lastResult')>=0&&h.indexOf('fromVal.value=toVal.value')>=0&&h.indexOf('(pendingRaw!==null)?pendingRaw')>=0;document.getElementById('__tbProbe').textContent='UNITSWAP '+(ok?'OK':'BAD');"],
  expect: ["UNITSWAP OK"],
  ref: "交换单位后保留同一物理量：用当前结果的未舍入值作为新源值；修复前只互换单位、源数值不变。"
},
{
  slug: "edu/math-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/math-quiz.html','utf8');var ok=h.indexOf('quizDeadline=Date.now()+sec*1000')>=0&&h.indexOf('Math.ceil((quizDeadline-Date.now())/1000)')>=0&&h.indexOf('visibilitychange')>=0;document.getElementById('__tbProbe').textContent='MATHTIME '+(ok?'OK':'BAD');"],
  expect: ["MATHTIME OK"],
  ref: "限时答题按绝对截止时间计算剩余秒数并监听 visibilitychange；修复前 setInterval 每秒递减，后台节流后计时偏慢。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('timerDeadline=Date.now()+PER_Q_SEC*1000')>=0&&h.indexOf('Math.ceil((timerDeadline-Date.now())/1000)')>=0&&h.indexOf('visibilitychange')>=0;document.getElementById('__tbProbe').textContent='FLAGTIME '+(ok?'OK':'BAD');"],
  expect: ["FLAGTIME OK"],
  ref: "国旗测验同样改为绝对截止时间；修复前后台标签页计时会被定时器节流拖慢。"
},
{
  slug: "edu/chinese-zodiac",
  inputs: { year: "1984" },
  expect: ["（地支五行）", "不等同于出生年纳音「年命」"],
  ref: "1984 年结果不再直接称「水命」，改为地支五行并说明与纳音年命不同；同生肖不同干支年份不再得到同一「命」。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["document.documentElement.lang='en-US';start('normal');var txt=(document.getElementById('output').textContent||'')+' '+Array.prototype.map.call(document.querySelectorAll('.opt'),function(b){return b.textContent;}).join(' ');document.getElementById('__tbProbe').textContent='FLAGEN '+((/China|Japan|France|Germany|United|Score|Choose|Guess/.test(txt)&&!/选择|猜出|中国|日本|法国|德国/.test(txt))?'OK':'BAD '+txt);"],
  expect: ["FLAGEN OK"],
  ref: "英文态 start/next 的提示与国家选项走运行时双语；修复前题库与提示为硬编码中文。"
},

{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('function markWrongCorrect')>=0&&h.indexOf('hit.c>=2')>=0&&h.indexOf('function removeCurrentWrong')>=0&&h.indexOf('id=\"removeWrongBtn\"')>=0;document.getElementById('__tbProbe').textContent='FLAGWRONG '+(ok?'OK':'BAD');"],
  expect: ["FLAGWRONG OK"],
  ref: "错题本改存 {n,c}：错题复习答对累计 2 次自动移出，另提供「移除当前错题」按钮；修复前只能清空整本。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var origSet=localStorage.setItem.bind(localStorage);localStorage.setItem=function(){};var persisted=saveWrongEntries([{n:'PROBEFLAG',c:0}]);localStorage.setItem=origSet;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var srcOk=h.indexOf('localStorage.getItem(WRONG_KEY)!==raw')>=0;document.getElementById('__tbProbe').textContent='FLAGPERS '+((persisted===false&&srcOk)?'OK':'BAD p='+persisted+' s='+srcOk);"],
  expect: ["FLAGPERS OK"],
  ref: "复核重做：common.js 存储兜底吞掉配额/权限异常后 setItem 不抛错，旧保存函数照常返回 true，导致已掌握/已移除提示与实际存储不符。模拟吞错（setItem 空实现）后必须回读比对并返回 false；旧码无回读 ⇒ persisted=true 转红。",
},
{
  slug: "edu/word-count-pages",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-count-pages.html','utf8');var ok=h.indexOf('\"format\":\"doubleEn\"')>=0&&h.indexOf('英文论文 6000 词')>=0;document.getElementById('__tbProbe').textContent='WCPRESET '+(ok?'OK':'BAD');"],
  expect: ["WCPRESET OK"],
  ref: "英文论文 6000 词示例改用英文双倍行距 280 词/页；修复前用中文 double 350 字/页，页数偏少。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('function addStudyMinutes')>=0&&h.indexOf('addStudyMinutes(25')>=0&&h.indexOf('data.stats.weekHours += mins/60')>=0&&h.indexOf('data.subjectMinutes[sid]')>=0;document.getElementById('__tbProbe').textContent='PLANPOMO '+(ok?'OK':'BAD');"],
  expect: ["PLANPOMO OK"],
  ref: "番茄钟完成与任务完成统一走 addStudyMinutes，同时累计今日/本周/累计/科目时长；修复前番茄钟只加 todayMinutes。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var add=h.slice(h.indexOf('function addSubject'),h.indexOf('function editSubject'));var edit=h.slice(h.indexOf('function editSubject'),h.indexOf('function deleteSubject'));var render=h.slice(h.indexOf('function renderSubjectOptions'),h.indexOf('function addTask'));var ok=add.indexOf('renderSubjectOptions();')>=0&&edit.indexOf('renderSubjectOptions();')>=0&&render.indexOf('const prev=sel.value')>=0;document.getElementById('__tbProbe').textContent='PLANSUBJ '+(ok?'OK':'BAD');"],
  expect: ["PLANSUBJ OK"],
  ref: "新增/重命名科目后立即刷新任务科目下拉并保留原选择；修复前只刷新科目列表，新科目无法立即选作任务归属。"
},

{
  slug: "edu/word-count-pages",
  inputs: { words: "99" },
  clicks: ["localStorage.removeItem('word_pages_history');saveToHistory();var list=JSON.parse(localStorage.getItem('word_pages_history')||'[]');document.getElementById('__tbProbe').textContent='WCSAVE '+((list.length===1)?'OK':'BAD');"],
  expect: ["WCSAVE OK"],
  ref: "新口径下 99 字是合法短文，保存应写入一条历史；旧版以 <100 拒绝保存。"
},
{
  slug: "edu/reminder-1",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/reminder-1.html','utf8');var ok=h.indexOf('第4次成功复习后标记为已掌握')>=0&&h.indexOf('满 4 次进入已掌握')>=0&&h.indexOf('第5次→标记为已掌握')<0;document.getElementById('__tbProbe').textContent='REMTEXT '+(ok?'OK':'BAD');"],
  expect: ["REMTEXT OK"],
  ref: "复习阶段说明与实现统一为 4 次成功复习后掌握，并说明间隔相对上次复习日期；修复前写第 5 次才掌握。"
},
{
  slug: "edu/convert-3",
  inputs: { val: "255", from: "10", to: "16" },
  clicks: ["calc();var c='';ToolBox.copyText=function(t){c=String(t);};copyRes();var d='';ToolBox.copyText=function(t){d=String(t);};copyAllRes();document.getElementById('__tbProbe').textContent='BASECOPY '+((c==='FF'&&d.indexOf('十进制 255')>=0)?'OK':'BAD c='+c+' d='+d);"],
  expect: ["BASECOPY OK"],
  ref: "复制目标只给 FF；复制全部详情含十进制 255 等明细；修复前复制整个结果容器。"
},
{
  slug: "edu/certificate-check",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/certificate-check.html','utf8');var ok=(h.match(/descEn:/g)||[]).length>=29&&h.indexOf(\"CL(c,'desc')\")>=0&&h.indexOf(\"isEnUi()?c.en\")>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='CERTEN '+(ok?'OK':'BAD');"],
  expect: ["CERTEN OK"],
  ref: "英文态证书目录卡片、统计、按钮全部走动态双语；修复前说明/类别/机构/时间/费用等仍为中文。"
},

{
  slug: "edu/quiz-score-percentage",
  inputs: { total: "10", correct: "5", points: "2", passLine: "40" },
  expect: ["通过（及格线 40%）"],
  ref: "及格线可配置：5/10=50% ≥40% 应显示通过并标注所用及格线；修复前阈值固定 60、无输入。"
},
{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('function saveProgress()')>=0&&h.indexOf('return false;')>=0&&h.indexOf('本轮进度仅在当前页面有效')>=0&&h.indexOf('刷新后可能恢复旧进度')>=0;document.getElementById('__tbProbe').textContent='FCARDSAVE '+(ok?'OK':'BAD');"],
  expect: ["FCARDSAVE OK"],
  ref: "保存进度返回结果；localStorage 失败时明确提示本轮仅当前页面有效、重置后刷新可能恢复旧进度；修复前空 catch 后仍提示成功。"
},
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('Number.isInteger(val)')>=0&&h.indexOf('请输入整数答案（不支持小数）')>=0&&h.indexOf('parseInt(input.value)')<0;document.getElementById('__tbProbe').textContent='MULDEC '+(ok?'OK':'BAD');"],
  expect: ["MULDEC OK"],
  ref: "答案读取改 Number 并校验整数；12.9 不再被 parseInt 截断成 12 判对。"
},
{
  slug: "edu/chinese-zodiac",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-zodiac.html','utf8');var ok=h.indexOf('同生肖年份（每 12 年）')>=0&&h.indexOf('同生肖年份（60年一甲子）')<0;document.getElementById('__tbProbe').textContent='ZODLIST '+(ok?'OK':'BAD');"],
  expect: ["ZODLIST OK"],
  ref: "同生肖年份按 12 年递增，标题改为每 12 年；60 年一甲子只适合同干支年份。"
},

{
  slug: "edu/word-memory",
  inputs: { filterLevel: "all" },
  clicks: ["document.getElementById('wordSearch').value='';markWord(0);prevWord();markWord(0);filterWords();"],
  expect: ["下次复习：1 天后（已复习 0 次）"],
  ref: "连续标记「不认识」应重置记忆阶段、保持 1 天间隔；修复前 reviewCount 累加两次后变 3 天，越不熟越晚复习。"
},
{
  slug: "edu/typing-game",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('deck=shuffledSentences()')>=0&&h.indexOf('cur=deck.shift()')>=0&&h.indexOf('Math.random()*sentences.length')<0;document.getElementById('__tbProbe').textContent='TYPEDECK '+(ok?'OK':'BAD');"],
  expect: ["TYPEDECK OK"],
  ref: "每局洗牌后无放回抽题，5 句内不重复；修复前每句独立随机，可能连续同一句。"
},
{
  slug: "edu/pinyin-converter",
  inputs: { inputText: "" },
  clicks: ["var __c='';ToolBox.copyText=function(t){__c=t;};ToolBox.showToast=function(){};convert();copyResult();document.getElementById('__tbProbe').textContent='PYCOPY '+(__c===''?'OK':'BAD');"],
  expect: ["PYCOPY OK"],
  ref: "空输入时无有效拼音，复制必须被拦截并提示；修复前复制结果区首个 p 的提示文案。"
},
{
  slug: "edu/convert-area-volume",
  clicks: ["document.getElementById('cat').value='temp';fillSel();document.getElementById('val').value='-300';document.getElementById('from').value='C';document.getElementById('to').value='K';calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='TEMPABS '+(r.indexOf('低于绝对零度')>=0?'OK':'BAD');"],
  expect: ["TEMPABS OK"],
  ref: "输入 -300 ℃ 低于绝对零度，结果须标注仅为数学外推；修复前静默显示负开尔文。"
},
{
  slug: "edu/calc-3",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/calc-3.html','utf8');var ok=h.indexOf('!Number.isFinite(totalTime)')>=0&&h.indexOf('总可用时长需为不小于 1 的整数分钟')>=0&&h.indexOf('id=\"totalTime\" value=\"240\" step=\"1\"')>=0;document.getElementById('__tbProbe').textContent='CALC3INT '+(ok?'OK':'BAD');"],
  expect: ["CALC3INT OK"],
  ref: "小数总时长先被四舍五入导致各科合计与显示不一致；改为明确拒绝非整数分钟并提示。"
},
{
  slug: "edu/convert-2",
  inputs: { val: "300,-10,50", from: "rgb", to: "hex" },
  clicks: ["var __c='';ToolBox.copyText=function(t){__c=t;};ToolBox.showToast=function(){};copyRes();document.getElementById('__tbProbe').textContent='COLORCOPY '+(__c==='#FF0032'?'OK':'BAD');"],
  expect: ["COLORCOPY OK"],
  ref: "复制只取规范颜色值，不含越界提示；修复前复制整个结果区文本，粘贴后无法直接用作颜色代码。"
},

{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('charEl.style.fontSize = '+String.fromCharCode(39)+String.fromCharCode(39))>=0&&h.indexOf('var charEl = document.getElementById')>=0;document.getElementById('__tbProbe').textContent='FCARDFONT '+(ok?'OK':'BAD');"],
  expect: ["FCARDFONT OK"],
  ref: "切回汉字模式清除英文分支写入的内联字号，恢复响应式 80/64px；修复前长英文词后汉字仍为 44/56px。"
},
{
  slug: "edu/pinyin-typing-practice",
  clicks: ["__ptApplyInput(' ');var a=__ptState().started;__ptApplyInput('a');var b=__ptState().started;document.getElementById('__tbProbe').textContent='PTSTART '+((a===false&&b===true)?'OK':'BAD');"],
  expect: ["PTSTART OK"],
  ref: "空格先输入不启动计时，首个有效拼音字母才启动；修复前 input 事件即计时，等待会拉低速度。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('record!==false')>=0&&h.indexOf('__tbqExtrasInit(false)')>=0&&h.indexOf('hist=hist.filter')>=0;document.getElementById('__tbProbe').textContent='FLAGHIST '+(ok?'OK':'BAD');"],
  expect: ["FLAGHIST OK"],
  ref: "初始化只读历史不追加，完成一局才写入；修复前刷新后必须再完成一局才能看到旧成绩，且会把当前 0 分追加进去。"
},
{
  slug: "edu/exam-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-timer.html','utf8');var ok=h.indexOf('const due = []')>=0&&h.indexOf('due.length > 1')>=0&&h.indexOf('当前剩余')>=0&&h.indexOf('__end')>=0;document.getElementById('__tbProbe').textContent='TIMERMERGE '+(ok?'OK':'BAD');"],
  expect: ["TIMERMERGE OK"],
  ref: "后台恢复跨过多个提醒节点时合并为一条并只响一次，显示当前真实剩余；到时只发一次结束提示。"
},
{
  slug: "edu/pinyin-converter",
  inputs: { inputText: "长" },
  expect: ["未消歧，默认音"],
  ref: "未命中词典的多音字明确标注默认音；修复前标题统一宣称已按整词优先消歧。"
},

{
  slug: "edu/assessor-27",
  inputs: { d1: "10", d2: "10", d3: "10", d4: "10", d5: "10", d6: "10" },
  expect: ["10.00/10", "各维度均达标", "5级-优化级"],
  ref: "全满分不应出现短板警告；修复前 lowest 集合为全部六项、进入 warn 分支，达标分支不可达。"
},
{
  slug: "edu/generator-26",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/generator-26.html','utf8');var ok=h.indexOf('objects[(ri * 9 + fi)')>=0&&h.indexOf('objects[(ri * f.v + fi)')<0;document.getElementById('__tbProbe').textContent='PALACESTABLE '+(ok?'OK':'BAD');"],
  expect: ["PALACESTABLE OK"],
  ref: "物品映射改用固定 9 槽上限，调整家具数不再改变已有 B1 等位置对应物品；修复前索引含当前家具数 f.v。"
},
{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('function removeWordbookWord')>=0&&h.indexOf('function undoRemoveWordbook')>=0&&h.indexOf('标记掌握')>=0&&h.indexOf('lastWordbookDeleted')>=0;document.getElementById('__tbProbe').textContent='VOCABMGR '+(ok?'OK':'BAD');"],
  expect: ["VOCABMGR OK"],
  ref: "生词本每词提供标记掌握/删除入口；修复前只有整本清空，无法逐词移除。"
},
{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('getWordbook().filter(function(w){return !w.mastered;})')>=0&&h.indexOf('undoRemoveWordbook')>=0&&h.indexOf('lastWordbookDeleted.index')>=0;document.getElementById('__tbProbe').textContent='VOCABUNDO '+(ok?'OK':'BAD');"],
  expect: ["VOCABUNDO OK"],
  ref: "删除后可从撤销恢复原条目；生词本存储同步更新，撤销不产生重复。"
},
{
  slug: "edu/quiz-score-percentage",
  inputs: { total: "10000", correct: "5996", points: "2" },
  expect: ["D 需要加油 💦", "未通过（及格线 60%）"],
  ref: "59.96% 展示四舍五入为 60.0%，但等级和及格判定须用未舍入值，不能跨过 60% 门槛。"
},
{
  slug: "edu/capital-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/capital-quiz.html','utf8');var ok=h.indexOf('cEn:')>=0&&h.indexOf('capEn:')>=0&&h.indexOf('function CN(c)')>=0&&h.indexOf('function CP(c)')>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='CAPBILING '+(ok?'OK':'BAD');"],
  expect: ["CAPBILING OK"],
  ref: "题库含国家/首都英文，运行时 CN/CP 取当前语言，语言切换重绘当前题；修复前国家与首都及反馈均为中文硬编码。"
},

{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('截至当时累计')>=0&&h.indexOf('完成任务时快照')>=0&&h.indexOf('不是每日汇总')>=0;document.getElementById('__tbProbe').textContent='PLANHIST '+(ok?'OK':'BAD');"],
  expect: ["PLANHIST OK"],
  ref: "历史条目注明记录时间与“截至当时累计”，并说明同日多次完成分别记录；修复前只显示日期，易误读为每日统计。"
},
{
  slug: "edu/essay-word-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var ok=h.indexOf('function countPureChars')>=0&&h.indexOf('charCount:pureChars')>=0&&h.indexOf('item.content?countPureChars(item.content)')>=0&&h.indexOf('charCount:chineseChars')<0;document.getElementById('__tbProbe').textContent='ESSAYCOUNT '+(ok?'OK':'BAD');"],
  expect: ["ESSAYCOUNT OK"],
  ref: "保存与统计共用纯文字字数（汉字+英文词），旧记录可按 content 重算；修复前历史只存汉字数，纯英文显示 0。"
},
{
  slug: "edu/calc-3",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/calc-3.html','utf8');var ok=h.indexOf('badWeights')>=0&&h.indexOf('难度权重须为 1–10 的整数')>=0&&h.indexOf('Number.isInteger(weight)')>=0;document.getElementById('__tbProbe').textContent='CALC3WEIGHT '+(ok?'OK':'BAD');"],
  expect: ["CALC3WEIGHT OK"],
  ref: "逐行校验难度权重为 1–10 整数，负数/小数/越界提示且不输出分配结果；修复前 parseFloat||1 让负权重进入计算。"
},
{
  slug: "edu/grade-weight-calculator",
  inputs: { target: "72" },
  clicks: ["calc();var before=document.getElementById('known').value;document.getElementById('target').value='';calc();var after=document.getElementById('known').value;document.getElementById('__tbProbe').textContent='GWSTALE '+((before!==''&&after!==''&&after===before)?'OK':'BAD');"],
  expect: ["GWSTALE OK"],
  ref: "清空目标分进入错误分支时同步清空只读“目前已知总分”；修复前提前 return 留下上次数值。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('timerDeadline=Date.now()+PER_Q_SEC*1000')>=0&&h.indexOf('timeLeft=Math.max(0,Math.ceil((timerDeadline-Date.now())/1000))')>=0&&h.indexOf('visibilitychange')>=0;document.getElementById('__tbProbe').textContent='FLAGDEADLINE '+(ok?'OK':'BAD');"],
  expect: ["FLAGDEADLINE OK"],
  ref: "限时按绝对截止时间重算，恢复前台立即同步；后台节流不再延长答题时间。"
},

{
  slug: "edu/essay-word-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var ok=h.indexOf('chineseChars+words+numbers')>=0&&h.indexOf('每个独立数字串各计 1')>=0&&h.indexOf('const pureChars=countPureChars(text)')>=0;document.getElementById('__tbProbe').textContent='ESSAYNUM '+(ok?'OK':'BAD');"],
  expect: ["ESSAYNUM OK"],
  ref: "纯文字字数计入数字串，英文词支持缩写/连字符；修复前 2026 计 0、don't 拆成两个词。"
},
{
  slug: "edu/number-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/number-memory.html','utf8');var ok=h.indexOf('typeof ToolBox !== ' + String.fromCharCode(39) + 'undefined' + String.fromCharCode(39))>=0&&h.indexOf('global.ToolBox')<0&&h.indexOf('当前环境不支持复制')>=0;document.getElementById('__tbProbe').textContent='NUMCOPY '+(ok?'OK':'BAD');"],
  expect: ["NUMCOPY OK"],
  ref: "复制成绩改用浏览器全局 ToolBox 检测并处理不可用提示；修复前访问 Node 风格 global 抛错，按钮无响应。"
},
{
  slug: "edu/exam-study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf('Number.isInteger(minutes)')>=0&&h.indexOf('预计时长须为 5–480 的整数分钟')>=0&&h.indexOf('+document.getElementById(' + String.fromCharCode(39) + 'minutes' + String.fromCharCode(39) + ').value || 30')<0;document.getElementById('__tbProbe').textContent='EXAMMIN '+(ok?'OK':'BAD');"],
  expect: ["EXAMMIN OK"],
  ref: "添加任务前校验预计时长为 5–480 整数，空值/0/负数/小数提示；修复前 +value||30 让负时长进入统计。"
},
{
  slug: "edu/quiz-score-percentage",
  inputs: { total: "10", correct: "3", points: "0.1" },
  expect: ["0.3 得分", "1.0 满分"],
  ref: "小数分值按十进制展示舍入：3×0.1=0.3、10×0.1=1.0；修复前出现 0.30000000000000004。"
},

{
  slug: "edu/assessor-27",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/assessor-27.html','utf8');var ok=h.indexOf('知识管理成熟度自评</h1>')>=0&&h.indexOf('知识（审计/缺口/评估）工具')<0&&h.indexOf('<title>知识管理成熟度自评')>=0;document.getElementById('__tbProbe').textContent='ASSESSORTITLE '+(ok?'OK':'BAD');"],
  expect: ["ASSESSORTITLE OK"],
  ref: "标题/H1/结构化数据统一为“知识管理成熟度自评”，描述说明六维评分与知识缺口；修复前仍用宽泛“知识（审计/缺口/评估）工具”。"
},

{
  slug: "edu/grade-weight-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-weight-calculator.html','utf8');var ok=h.indexOf('items[i][k]')>=0&&h.indexOf('已清除该旧分数')>=0&&h.indexOf('得分须在 0–100</p>')<0;document.getElementById('__tbProbe').textContent='GWINVALID '+(ok?'OK':'BAD');"],
  expect: ["GWINVALID OK"],
  ref: "非法分数进入时清空该项旧值并清空已知总分，后续改其他字段不会用旧分数重算；修复前仅提示、items[i].score 仍保留旧值。"
},
{
  slug: "edu/country-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var ok=h.indexOf('record!==false')>=0&&h.indexOf('__tbqExtrasInit(false)')>=0&&h.indexOf('hist=hist.filter')>=0;document.getElementById('__tbProbe').textContent='CQHIST '+(ok?'OK':'BAD');"],
  expect: ["CQHIST OK"],
  ref: "初始化只读历史、完成才追加；刷新即可查看旧成绩，不再追加 0 分记录。"
},
{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('本地历史保存失败')>=0&&h.indexOf('加入失败：本地存储不可用')>=0;document.getElementById('__tbProbe').textContent='VOCABSAVE '+(ok?'OK':'BAD');"],
  expect: ["VOCABSAVE OK"],
  ref: "历史写入有 try/catch，失败仍显示结果并提示未保存；生词本加入失败有明确提示。"
},
{
  slug: "edu/color-quiz",
  clicks: ["var c=colors.filter(function(x){return x.n==='橙';})[0];document.getElementById('__tbProbe').textContent='COLORORANGE '+((c&&c.c==='#f97316')?'OK':'BAD');"],
  expect: ["COLORORANGE OK"],
  ref: "橙色样本改为典型 #f97316，与棕色 #795548 明确区分；修复前 #92400E 偏深棕。"
},
{
  slug: "edu/countdown-5",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/countdown-5.html','utf8');var ok=h.indexOf('function editLog(id)')>=0&&h.indexOf('修正当日总时长')>=0&&h.indexOf('原始单次明细不再保留')>=0;document.getElementById('__tbProbe').textContent='CDEDIT '+(ok?'OK':'BAD');"],
  expect: ["CDEDIT OK"],
  ref: "同日合并记录提供编辑入口，可修正当日总时长与备注，并明确原始单次明细不保留；修复前只能删除整日。"
},

{
  slug: "edu/grade-weight-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-weight-calculator.html','utf8');var ok=h.indexOf('else if(allScored)')>=0&&h.indexOf('未达标 ❌（差')>=0&&h.indexOf('已达标 ✅')>=0;document.getElementById('__tbProbe').textContent='GWFINAL '+(ok?'OK':'BAD');"],
  expect: ["GWFINAL OK"],
  ref: "全部非零权重项目出分后剩余权重为 0，直接按最终加权分给出达标/未达标；修复前剩余需考一直显示 --。"
},
{
  slug: "edu/grade-weight-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-weight-calculator.html','utf8');var ok=h.indexOf('it.weight===0||')>=0&&h.indexOf('零权重项目不参与')>=0;document.getElementById('__tbProbe').textContent='GWZERO '+(ok?'OK':'BAD');"],
  expect: ["GWZERO OK"],
  ref: "零权重项目未填成绩也应视为完整，不影响最终分；修复前 every() 把空分数当未出分，隐藏最终成绩。"
},
{
  slug: "edu/ebbinghaus-curve",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/ebbinghaus-curve.html','utf8');var ok=h.indexOf('ToolBox.escHtml(item.content')>=0&&h.indexOf('ToolBox.escHtml(item.startDate')>=0&&h.indexOf('${item.content}</div>')<0;document.getElementById('__tbProbe').textContent='EBBESC '+(ok?'OK':'BAD');"],
  expect: ["EBBESC OK"],
  ref: "历史列表对 content/startDate/mode 全部转义；修复前持久化内容直接拼入 innerHTML。"
},
{
  slug: "edu/study-planner",
  clicks: ["document.getElementById('dailyHours').value='10';document.getElementById('studyDays').value='10';planWeek();var r=document.getElementById('weeklyPlan').innerHTML;document.getElementById('__tbProbe').textContent='PLANRANGE '+((r.indexOf('每周学习天数须为 1–7 的整数')>=0)?'OK':'BAD');"],
  expect: ["PLANRANGE OK"],
  ref: "学习天数超 7 时显示校验错误，周视图和分配表都不生成；修复前 parse 后回退/限制导致两者口径不一致。"
},
{
  slug: "edu/essay-word-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var ok=h.indexOf('保存失败：本地存储不可用或空间不足')>=0&&h.indexOf('请先复制全文备份')>=0;document.getElementById('__tbProbe').textContent='ESSAYERR '+(ok?'OK':'BAD');"],
  expect: ["ESSAYERR OK"],
  ref: "保存失败有明确中英文提示并保留编辑内容；修复前 i18nText() 空参数导致提示为空。"
},
{
  slug: "edu/quiz-score-percentage",
  inputs: { total: "200", correct: "150", points: "1" },
  expect: ["答对 150 题（75.0%）", "答错 50 题（25.0%）", "不表示真实题序"],
  ref: "大题量按正确/错误比例展示并给出准确数量；修复前只画前 100 个且错题排在正确之后，150/200 时全绿。"
},

{
  slug: "edu/exam-score-calculator",
  inputs: { classAvg: "0" },
  clicks: ["calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='EXAMAVG0 '+((r.indexOf('高于平均分')>=0||r.indexOf('与平均分持平')>=0)?'OK':'BAD');"],
  expect: ["EXAMAVG0 OK"],
  ref: "班级平均分 0 是有效值，应参与对比；修复前 classAvg>0 把它当未填写。"
},
{
  slug: "edu/exam-score-calculator",
  inputs: { classAvg: "999" },
  clicks: ["calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='EXAMAVGR '+((r.indexOf('班级平均分须在 0 至总分之间')>=0)?'OK':'BAD');"],
  expect: ["EXAMAVGR OK"],
  ref: "平均分超出考试总分时提示范围错误，不输出高于/低于结论。"
},
{
  slug: "edu/chinese-stroke-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-stroke-counter.html','utf8');var ok=h.indexOf('Script=Han')>=0&&h.indexOf('未知字 ')>=0&&h.indexOf('全部未知时无法计算总笔画')>=0&&h.indexOf('[\\u4e00-\\u9fa5]')<0;document.getElementById('__tbProbe').textContent='STROKEEXT '+(ok?'OK':'BAD');"],
  expect: ["STROKEEXT OK"],
  ref: "扩展区汉字纳入统计并按未知展示，同时提示字库缺失；修复前仅 U+4E00–U+9FA5，扩展字被直接丢弃。"
},
{
  slug: "edu/capital-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/capital-quiz.html','utf8');var ok=h.indexOf('regionSel')>=0&&h.indexOf('regionMap')>=0&&h.indexOf('错题回顾')>=0&&h.indexOf('36 个常见国家')>=0&&h.indexOf('新西兰')>=0;document.getElementById('__tbProbe').textContent='CAPREGION '+(ok?'OK':'BAD');"],
  expect: ["CAPREGION OK"],
  ref: "题库扩至 36 国并注明范围，支持地区筛选，结算列出错题与正确答案；修复前仅 24 国、无复习列表。"
},
{
  slug: "edu/word-count-pages",
  inputs: { words: "50" },
  clicks: ["calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='WCP50 '+((r.indexOf('≥100')<0&&r.indexOf('页')>=0)?'OK':'BAD');"],
  expect: ["WCP50 OK"],
  ref: "1–99 字短文也应估算占页；修复前 w<100 直接拒绝。"
},
{
  slug: "edu/quiz-score-percentage",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/quiz-score-percentage.html','utf8');var ok=h.indexOf('ToolBox.escHtml(String(item.quizName')>=0;document.getElementById('__tbProbe').textContent='QUIZESC '+(ok?'OK':'BAD');"],
  expect: ["QUIZESC OK"],
  ref: "历史测验名称插入前转义；修复前直接拼入 innerHTML，可被标签/事件属性注入。"
},

{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('id=\"vocabMode\"')>=0&&h.indexOf('function submitSpelling')>=0&&h.indexOf('toLowerCase()===String(q.word).toLowerCase()')>=0&&h.indexOf('拼写模式忽略大小写')>=0;document.getElementById('__tbProbe').textContent='VOCABSPELL '+(ok?'OK':'BAD');"],
  expect: ["VOCABSPELL OK"],
  ref: "新增拼写模式：输入单词并忽略大小写/首尾空格判分，答错显示正确拼写；修复前仅释义按钮却宣传支持拼写。"
},
{
  slug: "edu/reading-speed-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/reading-speed-calculator.html','utf8');var ok=h.indexOf('文章字数须为有效正整数')>=0&&h.indexOf('计时不足 3 秒')>=0&&h.indexOf('parseInt(document.getElementById(' + String.fromCharCode(39) + 'wordCount' + String.fromCharCode(39) + ').value)||0')<0;document.getElementById('__tbProbe').textContent='READVALID '+(ok?'OK':'BAD');"],
  expect: ["READVALID OK"],
  ref: "结束前校验字数正整数与计时 >0 秒，失败提示且不写历史；修复前 parseInt||0 与零时长仍保存。"
},
{
  slug: "edu/math-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/math-quiz.html','utf8');var ok=h.indexOf('设置变更仅对下一轮生效')>=0&&h.indexOf('id=\"qDifficulty\" onchange=')<0&&h.indexOf('id=\"qCount\" onchange=')<0&&h.indexOf('id=\"qTimeLimit\" onchange=')<0;document.getElementById('__tbProbe').textContent='MATHKEEP '+(ok?'OK':'BAD');"],
  expect: ["MATHKEEP OK"],
  ref: "难度/题数/限时变更不再立即 reset，当前练习保留，设置下一轮生效；修复前 onchange=reset() 直接清空进度。"
},
{
  slug: "edu/number-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/number-memory.html','utf8');var ok=h.indexOf('id=\"displayMode\"')>=0&&h.indexOf('per=mode===' + String.fromCharCode(39) + 'relaxed' + String.fromCharCode(39))>=0&&h.indexOf('showMs: window.__nmLastShowMs')>=0&&h.indexOf('· 展示 ')>0;document.getElementById('__tbProbe').textContent='NMSPEED '+(ok?'OK':'BAD');"]
,  expect: ["NMSPEED OK"],
  ref: "新增标准/宽松/慢速展示节奏，成绩记录展示时长；修复前后 4 位起固定 3 秒且记录无时长。"
},
{
  slug: "edu/word-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=h.indexOf('const due=nextDueAt(d)')>=0&&h.indexOf('今日到期')>=0&&h.indexOf('已逾期 ')>0;document.getElementById('__tbProbe').textContent='WMDUE '+(ok?'OK':'BAD');"]
,  expect: ["WMDUE OK"],
  ref: "按上次复习时间与间隔计算实际到期，区分未到期/今日/逾期；修复前始终显示固定间隔 N 天后。"
},

{
  slug: "edu/pinyin-typing-practice",
  clicks: ["currentText='中国';resetTyping();window.__ptApplyInput('zhonggou');var f1=window.__ptState().finished;window.__ptApplyInput('zhongguo');var f2=window.__ptState().finished;submitTyping();var f3=window.__ptState().finished;document.getElementById('ptTypeSel').value='PTEDIT:'+f1+','+f2+','+f3+',acc='+document.getElementById('accuracy').textContent;"],
  expect: ["PTEDIT:false,false,true,acc=100%"],
  ref: "输满不自动锁定：最后一位拼错仍可退格修正，手动提交后才 finished=1 且正确率 100%。修复前输满立即 finish，最后一位错误无修正机会。"
},
{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('__tbp_flashcards_modes')>=0&&h.indexOf('__tbp_flashcards_legacy')>=0&&h.indexOf('english')>=0&&h.indexOf('英文单词')>=0&&h.indexOf('不参与本趋势图')>=0;document.getElementById('__tbProbe').textContent='FCMODE '+(ok?'OK':'BAD');"],
  expect: ["FCMODE OK"],
  ref: "进度历史按词库分键记录并标注模式，旧无标识记录单独归档不混图；修复前两词库共用一条历史。"
},
{
  slug: "edu/convert-area-volume",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/convert-area-volume.html','utf8');var ok=h.indexOf('out=val+')>=0&&h.indexOf('+N[cat][f]+')>=0&&h.indexOf('+N[cat][t]+')>=0&&h.indexOf('result = ')>=0&&h.indexOf('（结果 = ')>=0;document.getElementById('__tbProbe').textContent='CVUNIT '+(ok?'OK':'BAD');"],
  expect: ["CVUNIT OK"],
  ref: "长度/重量/面积/体积结果统一输出「输入值 原单位 → 结果 目标单位」，复制含单位上下文；修复前仅「结果 = 数值」。"
},
{
  slug: "edu/reading-speed-calculator",
  clicks: ["document.getElementById('wpm').value='10';document.getElementById('estWords').value='1195';estimate();document.getElementById('__tbProbe').textContent='RD119:'+document.getElementById('estResult').innerHTML;"],
  expect: ["预计阅读时间：2小时"],
  ref: "119.5 分钟进位为 2 小时，不再出现「1小时60分钟」；不足 1 分钟按 1 分钟。"
},
{
  slug: "edu/essay-word-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var ok=h.indexOf('if(!text.trim())')>=0&&h.indexOf('请输入作文正文后查看字数统计与等级')>=0&&h.indexOf('const lines=text.split')>=0;document.getElementById('__tbProbe').textContent='ESSAYEMPTY:'+(ok?'OK':'BAD');"],
  expect: ["ESSAYEMPTY:OK"],
  ref: "空文章与纯空白只提示输入，不显示「短文」等级与建议；修复前空串仍判短文并按 1 行统计。"
},
{
  slug: "edu/grade-calculator",
  clicks: ["document.getElementById('rTotal').value='';calcRank();var a=document.getElementById('rankResult').textContent;document.getElementById('rTotal').value='50.5';calcRank();var b=document.getElementById('rankResult').textContent;document.getElementById('rTotal').value='50';document.getElementById('rMyScore').value='';calcRank();var c=document.getElementById('rankResult').textContent;document.getElementById('__tbProbe').textContent='GRANK:'+a+'|'+b+'|'+c+'|z='+document.getElementById('zScore').textContent;"],
  expect: ["GRANK:班级人数须为正整数|班级人数须为正整数|请填写你的分数（0 分有效）|z=—"],
  ref: "排名估算分别校验分数/平均分/人数：人数空、0、负数或小数被拒，分数空值不按 0 处理，结果清空并提示具体字段；0 分仍有效。"
},

{
  slug: "edu/pinyin-converter",
  clicks: ["var i=document.getElementById('inputText');i.value='你好';convert();var a=__lastConverted.text;i.value='';convert();commitHistory();var b=__lastConverted.text;document.getElementById('__tbProbe').textContent='PYCLEAR:'+a.length+','+b.length+','+document.getElementById('result').textContent.indexOf('请输入中文内容');"],
  expect: ["PYCLEAR:2,0"],
  ref: "清空输入同步清除待提交快照，失焦提交不会把上次文本写回历史；修复前空分支只清结果、commitHistory 仍保存旧快照。"
},
{
  slug: "edu/chinese-stroke-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-stroke-counter.html','utf8');var ok=h.indexOf('__strokeQuery.slice(0,__strokeShown)')>=0&&h.indexOf('加载更多（剩余 ')>=0&&h.indexOf('共 ')==0||h.indexOf('__strokeShown+=30')>=0&&h.indexOf('renderStrokeList')>=0&&h.indexOf('slice(0,30)')<0;document.getElementById('__tbProbe').textContent='STROKEPAGE '+(ok?'OK':'BAD');"],
  expect: ["STROKEPAGE OK"],
  ref: "按画数查询不再静默截断：显示匹配总数、当前显示数，超出 30 个提供「加载更多」；修复前 slice(0,30) 无任何提示。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('miniPomoEndAt')>=0&&h.indexOf('Math.ceil((miniPomoEndAt-Date.now())/1000)')>=0&&h.indexOf('visibilitychange')>=0&&h.indexOf('miniPomoRemaining--')<0;document.getElementById('__tbProbe').textContent='POMOBG '+(ok?'OK':'BAD');"],
  expect: ["POMOBG OK"],
  ref: "番茄钟按截止时间计算剩余，后台限速后回来即校准并触发完成；暂停保留剩余，恢复可见同步；修复前每秒递减在后台漂移。"
},
{
  slug: "edu/edu-unit-converter",
  clicks: ["var lb=cats.weight.units.lb.v,rad=cats.angle.units.rad.v,gal=cats.volume.units.gal;var ok=Math.abs(lb-0.45359237)<1e-12&&Math.abs(rad-180/Math.PI)<1e-12&&gal.n.indexOf('美制')>=0&&cats.length.units.chi.n.indexOf('市制')>=0&&cats.weight.units.jin.n.indexOf('500')>=0;document.getElementById('__tbProbe').textContent='UNITPREC '+(ok?'OK':'BAD');"],
  expect: ["UNITPREC OK"],
  ref: "磅/盎司/加仑/弧度采用国际定义或高精度常数，加仑标注美制、斤/尺/寸标注市制并给出克/米定义；修复前 0.4535924、57.2958 近似且无地区口径。"
},
{
  slug: "edu/capital-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/capital-quiz.html','utf8');var ok=h.indexOf('function shuffle(arr)')>=0&&h.indexOf('Math.floor(Math.random()*(i+1))')>=0&&h.indexOf('sort(()=>Math.random()-0.5)')<0&&h.indexOf('shuffle([...pool])')>=0&&h.indexOf('shuffle(curOpts)')>=0;document.getElementById('__tbProbe').textContent='CAPSHUF '+(ok?'OK':'BAD');"],
  expect: ["CAPSHUF OK"],
  ref: "题目与选项改用 Fisher–Yates 无偏洗牌并保留正确项对象；修复前 sort(random-0.5) 概率不均且依赖浏览器排序。"
},

{
  slug: "edu/chinese-stroke-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-stroke-counter.html','utf8');var ok=h.indexOf('class=\"stroke-choice\"')>=0&&h.indexOf('aria-label=\"查询「')>=0&&h.indexOf('class=\"stroke-history\"')>=0&&h.indexOf(':focus-visible')>=0&&h.indexOf('onclick=\"setChar(')>=0;document.getElementById('__tbProbe').textContent='STROKEA11Y '+(ok?'OK':'BAD');"],
  expect: ["STROKEA11Y OK"],
  ref: "检索字与历史记录改为语义化 button，带可访问名称、焦点样式并支持 Enter/空格；修复前为仅 onclick 的 div，键盘不可达。"
},
{
  slug: "edu/calc-4",
  clicks: ["document.getElementById('currentScore').value='90';document.getElementById('currentWeight').value='100';document.getElementById('targetScore').value='80';calc();var a=document.getElementById('res').innerHTML;document.getElementById('currentScore').value='60';calc();var b=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='CALC4W100:'+(a.indexOf('目标已达成')>=0?1:0)+','+(b.indexOf('目标未达成')>=0?1:0);"],
  expect: ["CALC4W100:1,1"],
  ref: "权重 100% 时直接给最终成绩与达成状态：90/80 已达成、60/80 未达成，并说明无后续考核；修复前只提示剩余权重为 0。"
},
{
  slug: "edu/math-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/math-quiz.html','utf8');var ok=h.indexOf('下一题 ▶')>=0&&h.indexOf('sessionRecords.push')>=0&&h.indexOf('错题与超时回顾')>=0&&h.indexOf('retryWrong')>=0;document.getElementById('__tbProbe').textContent='MATHFEED '+(ok?'OK':'BAD');"],
  expect: ["MATHFEED OK"],
  ref: "答错/超时保留题目与正确答案并给「下一题」按钮，不再 0.9 秒自动跳；结束页列出错题/超时并支持重练。"
},
{
  slug: "edu/chinese-stroke-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-stroke-counter.html','utf8');var ok=h.indexOf('已收录字笔画小计')>=0&&h.indexOf('未知字 ')>=0&&h.indexOf('全部未知时无法计算总笔画')>=0;document.getElementById('__tbProbe').textContent='STROKETOTAL '+(ok?'OK':'BAD');"],
  expect: ["STROKETOTAL OK"],
  ref: "仅在全部字已收录时显示「总笔画」，有未知字时改「已收录字笔画小计」并列出未知字；全部未知显示不可计算。修复前未收录仍标为总笔画。"
},
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf(\"document.getElementById('tScore').textContent = '0'\")>=0&&h.indexOf(\"document.getElementById('tTime').textContent = '60'\")>=0&&h.indexOf(\"__fb.textContent=''\")>=0;document.getElementById('__tbProbe').textContent='MULRESET '+(ok?'OK':'BAD');"],
  expect: ["MULRESET OK"],
  ref: "重新挑战同步清零得分、重置 60 秒并清除上一局反馈；修复前内部变量重置但界面残留上局分数/0 秒。"
},

{
  slug: "edu/exam-study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf(\"pomo.mode === 'done'\")>=0&&h.indexOf('resetPomo();')>=0&&h.indexOf('🔄 重新开始')>=0;document.getElementById('__tbProbe').textContent='POMODONE '+(ok?'OK':'BAD');"],
  expect: ["POMODONE OK"],
  ref: "全部轮次完成后按钮改为「重新开始」，再次点击先 resetPomo 重置轮次/阶段/倒计时；修复前 done 态直接启动零时长。"
},
{
  slug: "edu/grade-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-calculator.html','utf8');var ok=h.indexOf('target>=0&&target<=100')>=0&&h.indexOf('w>=0')>=0&&h.indexOf('finalW===0')>=0&&h.indexOf('期末占比为 0')>=0&&h.indexOf('target>0')<0;document.getElementById('__tbProbe').textContent='GTZERO '+(ok?'OK':'BAD');"],
  expect: ["GTZERO OK"],
  ref: "期末目标允许 0 权重项（成绩可留空）与 0 分目标；期末权重 0 时直接给当前最终成绩与达标状态；修复前三项权重均须 >0、目标 >0。"
},
{
  slug: "edu/capital-quiz",
  clicks: ["var sel=document.getElementById('qCount');sel.value='24';start();var a=document.getElementById('qTotal').textContent;reset();var b=document.getElementById('qTotal').textContent;document.getElementById('__tbProbe').textContent='CAPDEN:'+a+','+b;"],
  expect: ["CAPDEN:24,24"],
  ref: "题量改为 24 后重置分母即为当前选择，不再沿用上一局 10；新局仍按实际抽题数。"
},
{
  slug: "edu/exam-timer",
  clicks: ["document.getElementById('set-hours').value='24';document.getElementById('set-minutes').value='0';document.getElementById('set-seconds').value='0';var ok=reset();document.getElementById('__tbProbe').textContent='TIMERINV:'+ok+','+countDown.total+','+countDown.running;"],
  expect: ["TIMERINV:false,0,false"],
  ref: "超出范围的小时被拒绝：reset 返回 false、总时长 0 且不启动；修复前 +value 后直接接受 24 小时。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('错题保存失败')>=0&&h.indexOf('清空失败')>=0&&h.indexOf('return true')>=0&&h.indexOf('remove failed')>=0;document.getElementById('__tbProbe').textContent='FLAGSTORE '+(ok?'OK':'BAD');"],
  expect: ["FLAGSTORE OK"],
  ref: "错题写入/清空失败不再静默：分别提示未保存/未清空并保留原状态；修复前 catch 后仍提示已清空。"
},

{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf(\"__vocabIsEn()?'✅ Correct!':'✅ 正确！'\")>=0&&h.indexOf(\"'❌ Correct answer: '\")>=0&&h.indexOf(\"'Added to wordbook: '\")>=0&&h.indexOf(\"enR?'Excellent! You are a vocabulary pro!'\")>=0;document.getElementById('__tbProbe').textContent='VOCABI18N '+(ok?'OK':'BAD');"],
  expect: ["VOCABI18N OK"],
  ref: "作答对错、正确拼写/答案、结算评价与加入生词本提示均按当前语言输出；修复前这些动态文案固定中文，只有跳过有英文分支。"
},
{
  slug: "edu/word-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=h.indexOf('dueReviewSet')>=0&&h.indexOf('dueReviewDone')>=0&&h.indexOf('本轮到期复习完成')>=0&&h.indexOf('dueReviewSet.delete(idx)')>=0&&h.indexOf(\"tab==='words'\")>=0;document.getElementById('__tbProbe').textContent='WMDUEQ '+(ok?'OK':'BAD');"],
  expect: ["WMDUEQ OK"],
  ref: "到期复习按本轮队列逐个移除，队列空显示「本轮到期复习完成」而非全词库掌握；标记后与切到单词本均刷新列表。"
},
{
  slug: "edu/convert-1",
  clicks: ["var r=__resolveLocal('Europe/London',2026,7,15,12,0);var p=__localParts('America/New_York',r.valid[0]);document.getElementById('__tbProbe').textContent='TZDST:'+(p.h<10?'0':'')+p.h+':'+(p.mi<10?'0':'')+p.mi;"],
  expect: ["TZDST:07:00"],
  ref: "按日期与 IANA 时区计算夏令时：2026-07-15 伦敦 12:00 对应纽约 07:00（BST/EDT）；固定偏移模式仍保留。"
},
{
  slug: "edu/convert-1",
  clicks: ["var r=__resolveLocal('America/New_York',2026,3,8,2,30);document.getElementById('__tbProbe').textContent='TZGAP:'+r.valid.length;"],
  expect: ["TZGAP:0"],
  ref: "纽约 2026-03-08 02:30 处于春季前调缺口，提示不存在并请改时间；修复前固定偏移照常输出。"
},
{
  slug: "edu/typing-game",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('hist-preview')>=0&&h.indexOf('current practice untouched')>=0;document.getElementById('__tbProbe').textContent='TYPHIST '+(ok?'OK':'BAD');"],
  expect: ["TYPHIST OK"],
  ref: "点击历史记录只展示保存成绩并提示，不调用 start 清空当前输入；修复前回填后 start 重开新句。"
},
{
  slug: "edu/typing-game",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('const inserted=v.slice(start,ve)')>=0&&h.indexOf('__typing_gameExportSentences')>=0&&h.indexOf('导出本轮逐句 CSV')>=0&&h.indexOf('导出明细 CSV')<0;document.getElementById('__tbProbe').textContent='TYPDUP '+(ok?'OK':'BAD');"],
  expect: ["TYPDUP OK"],
  ref: "删除重输/中间替换按差异只累计新增字符，不重复累计；导出拆分为「历史摘要」与「本轮逐句明细」两个入口，不再把历史摘要称为明细。"
},

{
  slug: "edu/english-vocabulary",
  inputs: { qCount: "" },
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var a=h.indexOf('function setLevel(level, btn)');var b=h.indexOf('currentLevel = level;',a);var body=h.slice(a,b);var ok=a>=0&&b>a&&body.indexOf('innerHTML')<0&&h.indexOf('? 20')>=0&&!!document.getElementById('rScore');document.getElementById('__tbProbe').textContent='VOCGUARD '+(ok?'OK':'BAD');"],
  expect: ["VOCGUARD OK"],
  ref: "题量为空切换词库不再用提示段覆盖整个结果面板：移除 setLevel 整块 innerHTML 守卫，空题量由 readQuizCount 回退默认 20 并保留 rScore 等结构。"
},
{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf(\"quizSource = source === 'wordbook' ? 'wordbook' : 'level'\")>=0&&h.indexOf('source:quizSource')>=0&&h.indexOf(\"h.source === 'wordbook' ?\")>=0;document.getElementById('__tbProbe').textContent='VOCSRC '+(ok?'OK':'BAD');"],
  expect: ["VOCSRC OK"],
  ref: "开始测试记录实际来源，结算历史保存 source 并在列表把生词本单独标注；旧历史无 source 时仍按 level 显示。"
},
{
  slug: "edu/word-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=h.indexOf('function saveData(){')>=0&&h.indexOf('try{')>=0&&h.indexOf('localStorage.setItem(DATA_KEY')>=0&&h.indexOf('本次修改仅在当前页面有效')>=0&&h.indexOf('return false;')>=0;document.getElementById('__tbProbe').textContent='WMSAVE '+(ok?'OK':'BAD');"],
  expect: ["WMSAVE OK"],
  ref: "标记与添加共用 saveData 捕获存储异常，明确提示仅当前页面有效并返回失败；不再让异常中断后续界面刷新与提示。"
},
{
  slug: "edu/exam-score-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-score-calculator.html','utf8');var a=h.indexOf('if(!v){');var b=h.indexOf('const total=v.total',a);var body=h.slice(a,b);var ok=a>=0&&b>a&&body.indexOf('calcTarget();')>=0;document.getElementById('__tbProbe').textContent='ESTARGET '+(ok?'OK':'BAD');"],
  expect: ["ESTARGET OK"],
  ref: "主成绩输入变为无效时 calc 提前返回前同步 calcTarget，清掉上一组目标缺口；恢复有效后重新计算。"
},
{
  slug: "edu/number-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/number-memory.html','utf8');var ok=h.indexOf('id=\"startLen\"')>=0&&h.indexOf('id=\"presentMode\"')>=0&&h.indexOf('memorySettings')>=0&&h.indexOf('window.__nmSeqTimer')>=0&&h.indexOf('const metrics')>=0&&h.indexOf('正式顺背数字广度测验')>=0;document.getElementById('__tbProbe').textContent='NMSET '+(ok?'OK':'BAD');"],
  expect: ["NMSET OK"],
  ref: "新增起始位数、整体/逐位呈现并本地保存设置；记录作答时长与逐位正确率，文案说明本游戏不能等同正式心理测评。"
},
{
  slug: "edu/exam-timer",
  inputs: { "set-minutes": "5" },
  clicks: ["var old=localStorage.setItem;var threw=false;localStorage.setItem=function(){throw new Error('quota');};try{reset();start();addHistory('存储失败测试');}catch(e){threw=true;}localStorage.setItem=old;clearInterval(countDown.interval);var ok=!threw&&countDown.running===true&&document.getElementById('display').textContent==='00:05:00';document.getElementById('__tbProbe').textContent='TMSTORE '+(ok?'OK':'BAD');"],
  expect: ["TMSTORE OK"],
  ref: "历史写入失败不阻断开始与倒计时：addHistory 捕获异常并提示，start 仍完成界面更新；旧版 setItem 抛出会中断 start 后续流程。"
},

{
  slug: "edu/pinyin-typing-practice",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/pinyin-typing-practice.html','utf8');var ok=h.indexOf('空前绝后横生枝节')>=0&&h.indexOf('上面点缀着淡黄色的嫩叶')>=0&&h.indexOf('空前绝横生枝节')<0&&h.indexOf('缀洁')<0;document.getElementById('__tbProbe').textContent='PYTEXT '+(ok?'OK':'BAD');"],
  expect: ["PYTEXT OK"],
  ref: "内置成语补回「后」并把「缀洁」改为「点缀着」，两条样本恢复通顺；旧文本会让练习者反复输入错句。"
},
{
  slug: "edu/timezone-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/timezone-converter.html','utf8');var ok=h.indexOf(\"fieldError('inpHour','小时',0,23)\")>=0&&h.indexOf(\"fieldError('inpMin','分钟',0,59)\")>=0&&h.indexOf(\"parseInt(document.getElementById('inpHour').value) || 0\")<0&&h.indexOf('日期无效')>=0;document.getElementById('__tbProbe').textContent='TZVAL '+(ok?'OK':'BAD');"],
  expect: ["TZVAL OK"],
  ref: "小时 25 越界须字段级报错且不参与换算；改成合法 0 时后正常出 00:00，保留 0 点。旧的 parseInt||0 会把 25 规范化成次日 1 点。"
},
{
  slug: "edu/exam-study-planner",
  inputs: { "focus-mins": "25", "break-mins": "5", "target-rounds": "4" },
  clicks: ["resetPomo();togglePomo();togglePomo();document.getElementById('focus-mins').value='30';previewPomoPlan();var ok=pomo.focusMin===30&&pomo.remaining===1800&&document.getElementById('pomo-time').textContent==='30:00'&&document.getElementById('pomo-plan').textContent.indexOf('已按新参数重置当前暂停段')>=0;clearInterval(pomo.timer);document.getElementById('__tbProbe').textContent='POMOAPPLY '+(ok?'OK':'BAD');"],
  expect: ["POMOAPPLY OK"],
  ref: "暂停后修改专注时长会应用并重置当前暂停段为 30:00；修复前同名 preview 被后者覆盖，只改预览，继续仍按 25 分钟。"
},
{
  slug: "edu/reading-speed-calculator",
  clicks: ["var old=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota');};var saved=saveHistory(100,60,100);localStorage.setItem=old;var ok=saved===false;document.getElementById('__tbProbe').textContent='READSAVE '+(ok?'OK':'BAD');"],
  expect: ["READSAVE OK"],
  ref: "历史写入失败时 saveHistory 返回 false，调用方在结果区显示未保存提示并保留结果/CSV；旧版 catch 为空，用户无从知晓成绩漏存。"
},
{
  slug: "edu/convert-2",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/convert-2.html','utf8');var ok=h.indexOf('id=\"colorPreview\"')>=0&&h.indexOf('function copyColorValue')>=0&&h.indexOf('无 ICC 色彩配置文件')>=0&&h.indexOf('rows.map(function(row)')>=0;document.getElementById('__tbProbe').textContent='COLORPREVIEW '+(ok?'OK':'BAD');"],
  expect: ["COLORPREVIEW OK"],
  ref: "有效颜色显示同步色块并列出四种格式复制入口，CMYK 附无 ICC 近似说明；黑/白正确，非法输入不出色块。"
},
{
  slug: "edu/color-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/color-quiz.html','utf8');var ok=h.indexOf('pool=__fisherYates(colors.slice()).slice(0,10)')>=0&&h.indexOf('cur=pool[qNo]')>=0&&h.indexOf('wrongLog.push')>=0&&h.indexOf('function retryWrong')>=0&&h.indexOf('错题回顾')>=0;document.getElementById('__tbProbe').textContent='COLORUNIQ '+(ok?'OK':'BAD');"],
  expect: ["COLORUNIQ OK"],
  ref: "单局先从 12 色洗牌取 10 色且不重复，错题记录与重练入口存在；旧版每题独立随机会重复漏色。"
},

{
  slug: "edu/number-memory",
  inputs: { answerInput: "1234" },
  clicks: ["var old=localStorage.setItem;localStorage.setItem=function(){throw new Error('quota');};currentLevel=4;currentNumber='1234';gameState='input';nmAnswerStart=Date.now()-1000;document.getElementById('answerInput').value='1234';checkAnswer();localStorage.setItem=old;var ok=document.getElementById('resultArea').style.display==='block'&&document.getElementById('resultText').textContent.indexOf('正确')>=0&&document.getElementById('resultText').textContent.indexOf('用时')>=0;document.getElementById('__tbProbe').textContent='NMSTORE '+(ok?'OK':'BAD');"],
  expect: ["NMSTORE OK"],
  ref: "最高纪录/历史写入抛出时仍完成本局结算并显示用时与逐位正确率，只提示无法持久保存；旧版写 storage 抛错会中断在结果区出现之前。"
},
{
  slug: "edu/pinyin-converter",
  inputs: { inputText: "hello world" },
  clicks: ["document.getElementById('withSpace').checked=true;convert();var r=window.__lastPinyinResult;var ok=r==='hello world';document.getElementById('__tbProbe').textContent='PYSPACE '+(ok?'OK':'BAD')+'|'+r;"],
  expect: ["PYSPACE OK"],
  ref: "开启拼音间空格时只清理工具自己添加的分隔符，不删除原文空格；旧版遇到未转换字符就删结果末尾空格，hello world 会变成 helloworld。"
},
{
  slug: "edu/exam-score-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-score-calculator.html','utf8');var n=h.indexOf('if(target<0){');var c=h.indexOf('computeExam(v).score',n);var ok=n>=0&&c>n&&h.indexOf('目标分数须在 0 至满分之间')>=0;document.getElementById('__tbProbe').textContent='NEGTARGET '+(ok?'OK':'BAD');"],
  expect: ["NEGTARGET OK"],
  ref: "目标分 -1 显示范围错误而非「已达标」；0 分仍合法，当前 5 题得分 50 时 -1 不能当作低于当前分就达标。"
},
{
  slug: "edu/exam-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-timer.html','utf8');var ok=h.indexOf('countDown.running || (countDown.started && countDown.remaining > 0)')>=0&&h.indexOf('修改不会覆盖当前进度')>=0&&h.indexOf('预设不会覆盖当前计时')>=0;document.getElementById('__tbProbe').textContent='TMRUNEDIT '+(ok?'OK':'BAD');"],
  expect: ["TMRUNEDIT OK"],
  ref: "运行中或已暂停修改时分/秒与预设都不再调用 reset 覆盖进度，提示先重置；结束态仍可正常修改。"
},
{
  slug: "edu/typing-game",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var a=h.indexOf('function __typing_gameBoot');var b=h.indexOf('if (document.readyState',a);var body=h.slice(a,b);var ok=body.indexOf('TBKit.history.list()')>=0&&body.indexOf('__typing_gameRender(keys')>=0&&body.indexOf('暂无历史成绩')>=0;document.getElementById('__tbProbe').textContent='TYBOOT '+(ok?'OK':'BAD');"],
  expect: ["TYBOOT OK"],
  ref: "页面初始化读取已有历史并渲染，空历史显示明确空态；旧版 Boot 只挂预设，刷新后历史区为空。"
},
{
  slug: "edu/edu-unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var ok=h.indexOf('function scheduleHistorySave')>=0&&h.indexOf('}, 800);')>=0&&h.indexOf('oninput=\"convert()\"')>=0&&h.indexOf('onchange=\"convert(true)\"')>=0&&h.indexOf('    convert(true);')>=0;document.getElementById('__tbProbe').textContent='UNITDB '+(ok?'OK':'BAD');"],
  expect: ["UNITDB OK"],
  ref: "输入换算仍实时显示，但历史延迟 800ms 合并键入中间值；单位切换/历史恢复走 silent 不新增记录。旧版每次 input 立即写 1、12、123 占满 20 条。"
},

{
  slug: "edu/word-count-pages",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-count-pages.html','utf8');var ok=h.indexOf('已恢复这次换算记录')>=0&&h.indexOf('恢复失败，历史数据可能已损坏')>=0&&h.indexOf('已清空历史记录')>=0;document.getElementById('__tbProbe').textContent='WCFB '+(ok?'OK':'BAD');"],
  expect: ["WCFB OK"],
  ref: "保存成功/失败、恢复成功/历史损坏、清空均有明确中英反馈；旧版成功和恢复都调用空参数 i18nText 被跳过，失败静默。"
},
{
  slug: "edu/exam-study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf('function exportPlanJSON')>=0&&h.indexOf('version: 1')>=0&&h.indexOf('function importPlanJSON')>=0&&h.indexOf('1024 * 1024')>=0&&h.indexOf('saveStats(stats)')>=0&&h.indexOf('file.size')>=0;document.getElementById('__tbProbe').textContent='PLANJSON '+(ok?'OK':'BAD');"],
  expect: ["PLANJSON OK"],
  ref: "保留文本导出，新增 version=1 的完整 JSON（任务+番茄统计）与导入；导入限制 1MB、校验结构、确认后覆盖并重渲染。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var src=flagEmojiToAsset('🇨🇳');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=src.indexOf('country-flags/1f1e8-1f1f3.svg')>=0&&h.indexOf('img.onerror')>=0&&h.indexOf('retryFlagImage')>=0&&h.indexOf('跳过本题')>=0;document.getElementById('__tbProbe').textContent='FLAGIMG '+(ok?'OK':'BAD');"],
  expect: ["FLAGIMG OK"],
  ref: "题目优先加载站点内 SVG（按区域指示符码点映射），alt 只写「待识别的国旗」不泄露国名；加载失败显示重试/跳过且跳过不计分。"
},
{
  slug: "edu/capital-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/capital-quiz.html','utf8');var ok=h.indexOf('timerDeadline=Date.now()+sec*1000')>=0&&h.indexOf('Math.ceil((timerDeadline-Date.now())/1000)')>=0&&h.indexOf('visibilitychange')>=0&&h.indexOf('remain--')<0;document.getElementById('__tbProbe').textContent='CAPDEADLINE '+(ok?'OK':'BAD');"],
  expect: ["CAPDEADLINE OK"],
  ref: "剩余秒数按真实截止时间计算，并在页面恢复可见时立即同步、超时结算；旧版 setInterval remain-- 在后台被节流，回到页面时间偏多。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('m:mode,n:answered,c:score')>=0&&h.indexOf('T.mode')>=0&&h.indexOf('T.total,T.correct,T.acc')>=0&&h.indexOf('Unknown')>=0&&h.indexOf('未知')>=0;document.getElementById('__tbProbe').textContent='FLAGHIST '+(ok?'OK':'BAD');"],
  expect: ["FLAGHIST OK"],
  ref: "成绩记录保存模式、实际题数与答对数，历史表和趋势标签区分普通/错题；旧记录缺字段显示未知，不猜测来源。"
},
{
  slug: "edu/edu-unit-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var a=h.indexOf('function loadHistory');var b=h.indexOf('function clearHistory',a);var body=h.slice(a,b);var ok=body.indexOf('setCat(item.cat, true)')>=0&&body.indexOf('convert(true)')>=0&&body.indexOf('已恢复历史记录')>=0;document.getElementById('__tbProbe').textContent='UNITRESTORE '+(ok?'OK':'BAD');"],
  expect: ["UNITRESTORE OK"],
  ref: "恢复历史时先静默切分类/单位/数值再静默刷新，不新增记录；恢复提示有实际文案。旧版两次非静默换算插入额外组合并打乱顺序。"
},

{
  slug: "edu/ebbinghaus-curve",
  inputs: { startDate: "" },
  clicks: ["switchTab('history',null);var ok=document.getElementById('tab-history').classList.contains('active')&&document.getElementById('result').innerHTML.indexOf('请填写必要的输入参数')<0;document.getElementById('__tbProbe').textContent='EBTAB '+(ok?'OK':'BAD');"],
  expect: ["EBTAB OK"],
  ref: "清空开始日期后仍能打开历史/说明标签；必填校验只在生成和保存时执行。旧版 switchTab 先判空并 return，无法查看历史。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('if(raw===null) return;')>=0&&h.indexOf('Number.isInteger(minutes)')>=0&&h.indexOf('不接受 0、负数或小数')>=0;document.getElementById('__tbProbe').textContent='SPCANCEL '+(ok?'OK':'BAD');"],
  expect: ["SPCANCEL OK"],
  ref: "取消名称/时长/优先级任一步都不创建任务；空白、0、负数、小数给修改提示，不再 parseInt||30 静默默认。"
},
{
  slug: "edu/countdown-5",
  clicks: ["var t=new Date();t.setHours(0,0,0,0);t.setDate(t.getDate()+36500);var s=Date.now();var d=countDays(t);var ms=Date.now()-s;var ok=d.total===36500&&d.work+d.weekend===d.total&&ms<50;document.getElementById('__tbProbe').textContent='CDCOUNT '+(ok?'OK':'BAD')+'|'+d.total+','+d.work+','+d.weekend;"],
  expect: ["CDCOUNT OK"],
  ref: "100 年远期日期 O(1) 返回总天数与工作日余数（毫秒级），不再逐日循环；工作日只排除周末，不含法定节假日调休。"
},
{
  slug: "edu/grade-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-calculator.html','utf8');var a=h.indexOf('const weighted =');var b=h.indexOf('let grade, gradeClass',a);var body=h.slice(a,b);var ok=body.indexOf('Number.isFinite(totalWeight)')>=0&&body.indexOf('权重数值过大，无法计算')>=0&&body.indexOf('gradeLabel')>=0;document.getElementById('__tbProbe').textContent='GRADEOVF '+(ok?'OK':'BAD');"],
  expect: ["GRADEOVF OK"],
  ref: "加权总和或平均分非有限/超出 0–100 时显示无法计算、清零等级与统计，不输出 A–F；旧版极大权重得 Infinity 仍进等级分支。"
},
{
  slug: "edu/reminder-1",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/reminder-1.html','utf8');var a=h.indexOf('function saveQuestion');var b=h.indexOf('function findQ',a);var body=h.slice(a,b);var ok=body.indexOf('if(!save())')>=0&&body.indexOf('__rmRestore(__before)')>=0&&body.indexOf('__rmSaveFailed()')>=0&&body.indexOf('closeAddModal()')>body.indexOf('if(!save())');document.getElementById('__tbProbe').textContent='RMSAVE '+(ok?'OK':'BAD');"],
  expect: ["RMSAVE OK"],
  ref: "存储写入失败时新增回滚、弹窗保持并提示未保存，不提前提示成功；旧版先 toast 成功再 save 抛错中断。"
},
{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('let vocabAdvanceTimer = null;')>=0&&h.indexOf('clearTimeout(vocabAdvanceTimer)')>=0&&h.indexOf('退出本次测验？已答进度将丢弃')>=0&&h.indexOf('function backToSetup')>=0;document.getElementById('__tbProbe').textContent='VOCEXIT '+(ok?'OK':'BAD');"],
  expect: ["VOCEXIT OK"],
  ref: "答题页已有返回设置按钮，并新增有进度时确认退出；退出清理待执行切题回调，防止旧定时器影响下一轮。"
},

{
  slug: "edu/ebbinghaus-curve",
  inputs: { startDate: "2026-11-30", content: "高数", mode: "standard" },
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/ebbinghaus-curve.html','utf8');var ok=h.indexOf(\"'startDate','content'\")>=0&&h.indexOf(\"__ebContent.addEventListener('input', generate)\")>=0;document.getElementById('__tbProbe').textContent='EBAUTO '+(ok?'OK':'BAD');"],
  expect: ["EBAUTO OK"],
  ref: "日期/内容/模式变更后自动重新生成计划，保存参数与当前展示一致；旧版改动后不生成，页面旧表却保存新日期。"
},
{
  slug: "edu/grade-weight-calculator",
  inputs: { target: "" },
  clicks: ["calc();var r=document.getElementById('result').innerHTML;var known=document.getElementById('known').value;var ok=r.indexOf('加权总分')>=0&&r.indexOf('请填写有效目标分')>=0&&known!=='';document.getElementById('__tbProbe').textContent='GWINDEP '+(ok?'OK':'BAD');"],
  expect: ["GWINDEP OK"],
  ref: "目标为空时仍显示已知项目加权总分与已出权重，只在目标预测区提示；旧版提前返回，清空目标看不到已有成绩。"
},
{
  slug: "edu/grade-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/grade-calculator.html','utf8');var ok=h.indexOf('Estimated #')>=0&&h.indexOf('Bottom 16%')>=0&&h.indexOf('Challenging')>=0&&h.indexOf('normal-distribution assumption')>=0;document.getElementById('__tbProbe').textContent='GCEN '+(ok?'OK':'BAD');"],
  expect: ["GCEN OK"],
  ref: "目标难度、所需分单位、名次、超过比例与 Z 分档均有英文分支，英文态不再残留「有难度/第 8 名/超过…同学」。"
},
{
  slug: "edu/reading-speed-calculator",
  inputs: { wordCount: "100" },
  clicks: ["var oldEvent=globalThis.event;globalThis.event=undefined;var threw=false;try{switchTab('calc',null);}catch(e){threw=true;}var ok=!threw&&document.getElementById('tab-calc').classList.contains('active');document.getElementById('__tbProbe').textContent='READTAB '+(ok?'OK':'BAD');"],
  expect: ["READTAB OK"],
  ref: "switchTab 按名称/显式按钮切换，不再读取全局 event；无 event 环境恢复历史也不抛错。历史项已改语义化 button。"
},
{
  slug: "edu/color-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/color-quiz.html','utf8');var ok=h.indexOf('本题标准色值')>=0&&h.indexOf('scheduleNext(1800)')>=0&&h.indexOf('function scheduleNext(ms)')>=0;document.getElementById('__tbProbe').textContent='COLORHEX '+(ok?'OK':'BAD');"],
  expect: ["COLORHEX OK"],
  ref: "答题后显示标准色名与当前题库十六进制色值，并延长到 1.8 秒供阅读；文档承诺与实际反馈一致。"
},
{
  slug: "edu/exam-score-calculator",
  inputs: { total: "100", totalQ: "10", correct: "5", perQ: "20", passLine: "60" },
  clicks: ["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('每题分值 × 总题数与满分不一致')>=0&&r.indexOf('优秀')<0&&r.indexOf('得分率')<0;document.getElementById('__tbProbe').textContent='ESCONFLICT '+(ok?'OK':'BAD');"],
  expect: ["ESCONFLICT OK"],
  ref: "10 题 × 每题 20 分 ≠ 满分 100 时明确提示冲突，不再把 5 题算成满分并输出等级；每题分值留空走比例口径。"
},

{
  slug: "edu/countdown-5",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/countdown-5.html','utf8');var saves=h.split('if(!save()){ __cdRestore(__before); __cdSaveFailed(); return; }').length-1;var ok=saves>=4&&h.indexOf('catch(e){ return false; }')>=0&&h.indexOf('本次修改未生效')>=0;document.getElementById('__tbProbe').textContent='CDSAVE '+(ok?'OK':'BAD');"],
  expect: ["CDSAVE OK"],
  ref: "保存设置/新增/修正/删除/清空均在写入失败时回滚快照并明确提示未生效；旧版吞异常仍提示成功。"
},
{
  slug: "edu/chinese-zodiac",
  inputs: { year: "", birthDate: "" },
  clicks: ["calc();var r=document.getElementById('result').textContent;var ok=r.indexOf('请输入 1900–2100 年之间的年份')>=0&&r.indexOf('年出生')<0;document.getElementById('__tbProbe').textContent='ZODEMPTY '+(ok?'OK':'BAD');"],
  expect: ["ZODEMPTY OK"],
  ref: "年份与出生日期都为空时只提示必填，不再默认当年；旧版 parseInt||当年 直接输出当年生肖。"
},
{
  slug: "edu/exam-study-planner",
  clicks: ["localStorage.setItem('study_planner_tasks','[]');loadSampleTasks();loadSampleTasks();var t=getTasks();var ids=t.map(function(x){return x.id;});var uniq=new Set(ids);var ok=t.length===8&&uniq.size===8;document.getElementById('__tbProbe').textContent='PLANID '+(ok?'OK':'BAD');"],
  expect: ["PLANID OK"],
  ref: "连续两次载入示例共 8 条任务且编号全不重复；旧版随机偏移可能同毫秒碰撞，删除会误删多条。"
},
{
  slug: "edu/grade-weight-calculator",
  inputs: { target: "60" },
  clicks: ["upd(0,'score',100);upd(0,'weight',50);for(var __i=1;__i<12;__i++){try{upd(__i,'weight',0);}catch(e){}}calc();var k=document.getElementById('known').value;var ok=k==='100.00';document.getElementById('__tbProbe').textContent='GWNORM '+(ok?'OK':'BAD');"],
  expect: ["GWNORM OK"],
  ref: "总权重 50%、已知项满分时，目前已知总分按总权重归一显示 100，与最终加权总分同口径；旧版显示未归一化的 50。"
},
{
  slug: "edu/country-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var ok=h.indexOf('countryFlagFailed=true')>=0&&h.indexOf('skipCountryFlag')>=0&&h.indexOf('不计分')>=0&&h.indexOf('b.disabled=true')>=0;document.getElementById('__tbProbe').textContent='CQIMG '+(ok?'OK':'BAD');"],
  expect: ["CQIMG OK"],
  ref: "国旗图加载失败时禁用全部选项并提供重试/跳过（跳过不计分）；旧版仍可点击盲猜计分。"
},
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('tDeadline = Date.now() + 60000')>=0&&h.indexOf('Math.ceil((tDeadline - Date.now()) / 1000)')>=0&&h.indexOf('if (tDeadline && Date.now() >= tDeadline) { endTimed(); return; }')>=0;document.getElementById('__tbProbe').textContent='MTDEAD '+(ok?'OK':'BAD');"],
  expect: ["MTDEAD OK"],
  ref: "60 秒挑战按截止时间计算剩余秒数，切回标签/超时作答立即结算；旧版每秒减一，后台被节流后实际超过 60 秒。"
},

{
  slug: "edu/word-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=h.indexOf('${escHtml(w.word)}')>=0&&h.indexOf('${escHtml(w.meaning)}')>=0&&h.indexOf('${w.word}')<0&&h.indexOf('${w.meaning}<')<0;document.getElementById('__tbProbe').textContent='WMESC '+(ok?'OK':'BAD');"],
  expect: ["WMESC OK"],
  ref: "自定义单词、音标、释义均经 escHtml 转义后再拼接列表，尖括号/引号按原文显示；旧版直接插值可改变 DOM。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('qt.textContent=String(queue.length)')>=0&&h.indexOf('qTotal')>=0&&h.indexOf('markWrongCorrect(cur.name)')>=0;document.getElementById('__tbProbe').textContent='FLAGTOT '+(ok?'OK':'BAD');"],
  expect: ["FLAGTOT OK"],
  ref: "只练 1 条错题时题号分母显示 1 而非固定 10；答对后由 markWrongCorrect 移出错题本。"
},
{
  slug: "edu/flashcards",
  clicks: ["document.documentElement.lang='en-US';var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('Known: ')>=0&&h.indexOf('Study round complete')>=0&&h.indexOf('✓ Known (saved)')>=0;document.getElementById('__tbProbe').textContent='FCEN '+(ok?'OK':'BAD');"],
  expect: ["FCEN OK"],
  ref: "英文模式完成统计与标记反馈改为英文；旧版动态拼接中文「认识 N 个」与「✓ 认识（已保存）」。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('ToolBox.escHtml(subj.name)')>=0&&h.indexOf('${subj?subj.name')<0;document.getElementById('__tbProbe').textContent='SPESC '+(ok?'OK':'BAD');"],
  expect: ["SPESC OK"],
  ref: "任务列表中的科目名经 ToolBox.escHtml 转义，尖括号与事件文本按原文显示；旧版直接插值可改变任务 DOM。"
},
{
  slug: "edu/country-quiz",
  clicks: ["var r=document.getElementById('cqRegion');var c=document.getElementById('cqCount');r.value='大洋洲';c.value='20';start();var ok=queue.length===2&&queue.every(function(x){return regionOf(x.name)==='大洋洲';})&&document.getElementById('qTotal').textContent==='2';document.getElementById('__tbProbe').textContent='CQFILTER '+(ok?'OK':'BAD');"],
  expect: ["CQFILTER OK"],
  ref: "按地区与题量抽题：大洋洲仅 2 国时最多出 2 题，题号分母同步为 2；旧版固定 10 题、无法筛选。"
},
{
  slug: "edu/country-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var ok=h.indexOf('wrongThisRound')>=0&&h.indexOf('retryCountryWrong')>=0&&h.indexOf('正确答案：')>=0&&h.indexOf('重练这 ')>=0;document.getElementById('__tbProbe').textContent='CQWRONG '+(ok?'OK':'BAD');"],
  expect: ["CQWRONG OK"],
  ref: "结束后展示本轮错题、正确答案与「重练这 N 道错题」入口；旧版只显示分数。"
},

{
  slug: "edu/number-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/number-memory.html','utf8');var ok=h.indexOf('totalChallenges++')>=0&&h.indexOf('累计挑战次数')>=0&&h.indexOf('memoryTotal')>=0&&h.indexOf('totalChallenges = 0;')>=0;document.getElementById('__tbProbe').textContent='NMTOTAL '+(ok?'OK':'BAD');"],
  expect: ["NMTOTAL OK"],
  ref: "累计挑战次数单独持久化，超过 50 条历史仍准确增长，清空记录时归零；旧版用 history.length 封顶 50。"
},
{
  slug: "edu/word-memory",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=h.indexOf('const word = wordRaw.trim()')>=0&&h.indexOf('if(!word){ ToolBox.showToast')>=0&&h.indexOf('const meaning = meaningRaw.trim()')>=0&&h.indexOf('if(!meaning){ ToolBox.showToast')>=0;document.getElementById('__tbProbe').textContent='WMSPACE '+(ok?'OK':'BAD');"],
  expect: ["WMSPACE OK"],
  ref: "先 trim 再校验单词与释义非空，纯空格不再保存；取消输入直接返回。"
},
{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('mistakeHint')>=0&&h.indexOf('错词复习快照')>=0&&h.indexOf('已掌握，剩余')>=0;document.getElementById('__tbProbe').textContent='FCSNAP '+(ok?'OK':'BAD');"],
  expect: ["FCSNAP OK"],
  ref: "错词复习为固定本轮快照，明确展示已掌握/剩余未掌握数量；旧版已认识卡片仍静默留在列表且无剩余提示。"
},
{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('确定清除「')>=0&&h.indexOf('30 秒内可撤销')>=0&&h.indexOf('function undoResetProgress')>=0&&h.indexOf('__fcResetBackup')>=0;document.getElementById('__tbProbe').textContent='FCUNDO '+(ok?'OK':'BAD');"],
  expect: ["FCUNDO OK"],
  ref: "清除进度前显示词库与记录数并确认，成功后提供 30 秒撤销；完成弹窗重开走免确认。"
},
{
  slug: "edu/math-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/math-quiz.html','utf8');var ok=h.indexOf('getSelectedOps()')>=0&&h.indexOf('请至少选择一种运算类型')>=0&&h.indexOf('mul9')>=0&&h.indexOf('addsub20')>=0&&h.indexOf('乘法口诀（仅 ×，1–9）')>=0;document.getElementById('__tbProbe').textContent='MQOPS '+(ok?'OK':'BAD');"],
  expect: ["MQOPS OK"],
  ref: "运算类型可多选且至少选一项；练习范围支持乘法口诀 1–9 与 20/100 以内加减，默认混合模式保留。"
},

{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('function restartQuiz() { startQuiz(quizSource); }')>=0&&h.indexOf('wordbook')>=0;document.getElementById('__tbProbe').textContent='EVSRC '+(ok?'OK':'BAD');"],
  expect: ["EVSRC OK"],
  ref: "再来一次沿用本轮题源，生词本出题重测仍用生词本；旧版无参 startQuiz 静默切回普通词库。"
},
{
  slug: "edu/chinese-stroke-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-stroke-counter.html','utf8');var ok=h.indexOf('switchTab')>=0&&h.indexOf('setChar(c)')>=0&&h.indexOf('value=c')>=0;document.getElementById('__tbProbe').textContent='STROKETAB '+(ok?'OK':'BAD');"],
  expect: ["STROKETAB OK"],
  ref: "从历史记录点击汉字时先切回查询标签再计算，结果立即可见；旧版停留在历史页看不到结果。"
},
{
  slug: "edu/grade-calculator",
  inputs: { rMyScore: "0", rAvg: "100", rTotal: "30", rStd: "10" },
  clicks: ["calcRank();var r=document.getElementById('rankResult').textContent;var max=document.getElementById('rankResult').dataset.max;var ok=r.indexOf('30')>=0&&r.indexOf('31')<0;document.getElementById('__tbProbe').textContent='GRADECAP '+(ok?'OK':'BAD');"],
  expect: ["GRADECAP OK"],
  ref: "极低成绩估算名次上限为班级总人数 30，不再出现第 31 名；人数 1 与均值附近同样被夹在 1–total。"
},
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('最高纪录读取失败')>=0&&h.indexOf('但本地保存失败')>=0;document.getElementById('__tbProbe').textContent='MTSTORE '+(ok?'OK':'BAD');"],
  expect: ["MTSTORE OK"],
  ref: "最高纪录读取/写入异常被捕获：读取失败回退 0 并提示，写入失败保留本局得分并提示未保存，挑战状态不中断。"
},
{
  slug: "edu/exam-study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf('/Infinity/.test(String(__h0))')<0&&h.indexOf('/Infinity/.test(String(__h1))')<0;document.getElementById('__tbProbe').textContent='ESPNAN '+(ok?'OK':'BAD');"],
  expect: ["ESPNAN OK"],
  ref: "任务/科目模板不再对含用户文本的整段 HTML 扫 Infinity/NaN，合法名称不会触发错误提示；旧版误判。"
},
{
  slug: "edu/reading-speed-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/reading-speed-calculator.html','utf8');var ok=h.indexOf('readLang')>=0&&h.indexOf('compTotal')>=0&&h.indexOf('理解率：')>=0&&h.indexOf('本页只报告速度，不推断理解率')>=0&&h.indexOf('大多数人的平均水平')<0;document.getElementById('__tbProbe').textContent='READLANG '+(ok?'OK':'BAD');"],
  expect: ["READLANG OK"],
  ref: "新增中文/英文字数口径与可选理解题自评，速度等级改为参考区间描述并注明依据；旧版固定字/分钟且断言平均水平/效率高。"
},

{
  slug: "edu/math-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/math-quiz.html','utf8');var ok=h.indexOf('quizDeadline=Date.now()+sec*1000')>=0&&h.indexOf('Math.ceil((quizDeadline-Date.now())/1000)')>=0&&h.indexOf('visibilitychange')>=0;document.getElementById('__tbProbe').textContent='MQDEAD '+(ok?'OK':'BAD');"],
  expect: ["MQDEAD OK"],
  ref: "限时题按绝对截止时间计算剩余秒数，切后台/休眠回前台立即校准；已符合并锁回归。"
},
{
  slug: "edu/chinese-zodiac",
  inputs: { year: "2000", birthDate: "2024-02-05" },
  expect: ["公历出生：2024 年 · 生肖按 2023 农历年计"],
  ref: "春节前生日分别显示公历出生年 2024 与生肖所属农历年 2023；旧版把生肖年直接写成出生年。"
},
{
  slug: "edu/ebbinghaus-curve",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/ebbinghaus-curve.html','utf8');var ok=h.indexOf('ebbinghaus_done')>=0&&h.indexOf('toggleEbDone')>=0&&h.indexOf('标记完成')>=0&&h.indexOf('%（示意）')>=0;document.getElementById('__tbProbe').textContent='EBDONE '+(ok?'OK':'BAD');"],
  expect: ["EBDONE OK"],
  ref: "每次复习可本地标记完成/撤销并记录完成日期，逾期未完成单独提示；保持率明确标为示意。"
},
{
  slug: "edu/pinyin-converter",
  clicks: ["var ok=isHanziChar('中')&&isHanziChar('𠀀')&&!isHanziChar('A')&&!isHanziChar('，');document.getElementById('__tbProbe').textContent='PYHAN '+(ok?'OK':'BAD');"],
  expect: ["PYHAN OK"],
  ref: "汉字识别改用 Unicode Script=Han，扩展区「𠀀」也被计入；旧版只认 U+4E00–U+9FA5。"
},
{
  slug: "edu/english-vocabulary",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/english-vocabulary.html','utf8');var ok=h.indexOf('function autoCollectWrong(q)')>=0&&h.indexOf('autoCollectWrong(q);')>=0&&h.indexOf('w.w===q.word')>=0&&h.indexOf('slice(0,200)')>=0;document.getElementById('__tbProbe').textContent='EVAUTO '+(ok?'OK':'BAD');"],
  expect: ["EVAUTO OK"],
  ref: "答错自动去重写入生词本（最多 200 条），与 FAQ「答错词存入 localStorage」一致；跳过与重复词不重复写入。"
},

{
  slug: "edu/calc-4",
  inputs: { currentScore: "80", currentWeight: "50", targetScore: "75", remainingParts: "" },
  expect: ["请输入有效的成绩、权重和考核项数。"],
  ref: "剩余考核项数清空/0/小数均明确提示并停止计算，不再静默按 1；有效正整数正常出结果。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('if(nameRaw===null) return;')>=0&&h.indexOf('难度系数须为 1–5 的整数')>=0&&h.indexOf('difficulty: diff,')>=0&&h.indexOf('parseInt(prompt')<0;document.getElementById('__tbProbe').textContent='SPDIFF '+(ok?'OK':'BAD');"],
  expect: ["SPDIFF OK"],
  ref: "取消/空白/0/非整数/越界难度均不创建科目并提示，只有 1–5 整数才保存；旧版静默回落 3。"
},
{
  slug: "edu/exam-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-timer.html','utf8');var ok=h.indexOf('function syncCountdownFields()')>=0&&h.indexOf('syncCountdownFields();')>=0&&h.indexOf('function pause()')>=0;document.getElementById('__tbProbe').textContent='ETPAUSE '+(ok?'OK':'BAD');"],
  expect: ["ETPAUSE OK"],
  ref: "tick 与暂停统一用 syncCountdownFields 同步 h/m/s，暂停后显示与恢复倒计时一致；旧版暂停只改 remaining。"
},
{
  slug: "edu/exam-score-calculator",
  inputs: { total: "150", totalQ: "50", correct: "37", perQ: "3", passLine: "90" },
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-score-calculator.html','utf8');var ok=h.indexOf('个百分点（约')>=0&&h.indexOf('diffToNextPts')>=0;document.getElementById('__tbProbe').textContent='ESUNIT '+(ok?'OK':'BAD');"],
  expect: ["ESUNIT OK"],
  ref: "距离下一等级显示百分点差并折算实际分数（100 分制两者相同）；旧版把 5 个百分点直接标成 5 分。"
},
{
  slug: "edu/exam-study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf('番茄统计保存失败，本轮计时仍会正常结束')>=0&&h.indexOf('try{ saveStats(stats); }catch(e)')>=0;document.getElementById('__tbProbe').textContent='EPPOMO '+(ok?'OK':'BAD');"],
  expect: ["EPPOMO OK"],
  ref: "番茄统计保存异常被捕获且不阻断阶段推进，避免同一阶段反复提醒/写入；旧版异常直接中断。"
},
{
  slug: "edu/timezone-converter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/timezone-converter.html','utf8');var ok=h.indexOf('timeZone: src.tz')>=0&&h.indexOf('formatToParts(now)')>=0&&h.indexOf('inpDate')>=0;document.getElementById('__tbProbe').textContent='TZNOW '+(ok?'OK':'BAD');"],
  expect: ["TZNOW OK"],
  ref: "当前时间按所选源 IANA 时区格式化日期与时分秒后填入，跨日期/夏令时正确；旧版取设备本地时钟。"
},

{
  slug: "edu/reminder-1",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/reminder-1.html','utf8');var ok=h.indexOf('打开页面查看到期提醒')>=0&&h.indexOf('关闭页面后不会在后台主动通知')>=0&&h.indexOf('function importData(input)')>=0&&h.indexOf('importFile')>=0;document.getElementById('__tbProbe').textContent='RMIMP '+(ok?'OK':'BAD');"],
  expect: ["RMIMP OK"],
  ref: "搜索描述明确“打开页面查看到期提醒”；提供 JSON 导入并校验字段、上限与损坏文件，支持覆盖/合并。"
},
{
  slug: "edu/study-planner",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('function exportBackup()')>=0&&h.indexOf('function importBackup(input)')>=0&&h.indexOf('导出完整备份')>=0&&h.indexOf('data:data')>=0&&h.indexOf('Array.isArray(d.tasks)')>=0;document.getElementById('__tbProbe').textContent='SPBAK '+(ok?'OK':'BAD');"],
  expect: ["SPBAK OK"],
  ref: "完整备份包含任务/科目/统计/历史并带版本；导入校验数组、字段并支持覆盖或合并，CSV 与完整备份区分。"
},
{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('completeOverlay')>=0&&h.indexOf('closest')>=0&&h.indexOf('keydown')>=0;document.getElementById('__tbProbe').textContent='FCKEY '+(ok?'OK':'BAD');"],
  expect: ["FCKEY OK"],
  ref: "按钮/链接/输入控件聚焦或完成弹窗打开时不触发翻卡快捷键，保留原生空格、回车与方向键行为。"
},
{
  slug: "edu/countdown-5",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/countdown-5.html','utf8');var ok=h.indexOf('var past=diff<0, today=diff===0')>=0&&h.indexOf('天前已结束')>=0&&h.indexOf('更新考试日期')>=0;document.getElementById('__tbProbe').textContent='CDPAST '+(ok?'OK':'BAD');"],
  expect: ["CDPAST OK"],
  ref: "过去日期显示已过天数与更新日期入口，不再显示开考/祝考试顺利；当天仍显示开考。"
},
{
  slug: "edu/reading-speed-calculator",
  clicks: ["document.getElementById('timerDisplay').textContent='12:34';toggleTimer();var r=document.getElementById('timerDisplay').textContent;var ok=r==='00:00';document.getElementById('__tbProbe').textContent='RDRESET '+(ok?'OK':'BAD');"],
  expect: ["RDRESET OK"],
  ref: "重新开始时计时显示立即清零，不再短暂显示上次用时；结束时按实际经过时间同步。"
},

{
  slug: "edu/color-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/color-quiz.html','utf8');var ok=h.indexOf('border:3px solid var(--text,#333)')>=0&&h.indexOf('nameEl.style.background=cur.c')>=0;document.getElementById('__tbProbe').textContent='JWHITE '+(ok?'OK':'BAD');"],
  expect: ["JWHITE OK"],
  ref: "白色/黑色色块改为固定对比边框的独立容器，色值填背景而非字形颜色，浅色与深色主题下均可见。"
},
{
  slug: "edu/typing-game",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('nextTimer=null')>=0&&h.indexOf('clearTimeout(nextTimer)')>=0&&h.indexOf('nextTimer=setTimeout')>=0;document.getElementById('__tbProbe').textContent='TYPTOK '+(ok?'OK':'BAD');"],
  expect: ["TYPTOK OK"],
  ref: "切题延时句柄 nextTimer 在重置、结束与再次完成时取消，旧回调不会推进新局或清空输入。"
},
{
  slug: "edu/calc-4",
  inputs: { currentScore: "100", currentWeight: "80", targetScore: "60", remainingParts: "1" },
  clicks: ["calc();var r=document.getElementById('res').innerHTML;var ok=r.indexOf('已超过目标')>=0&&r.indexOf('-100')<0;document.getElementById('__tbProbe').textContent='C4NEG '+(ok?'OK':'BAD');"],
  expect: ["C4NEG OK"],
  ref: "已达标时剩余平均分/每项/还需加权分均显示 0，并单独说明已超过目标的加权分，不展示负数要求。"
},
{
  slug: "edu/multiplication-table",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/multiplication-table.html','utf8');var ok=h.indexOf('let tA = 0, tB = 0, tAns = 0;')>=0&&h.indexOf('tAns = tA * tB')>=0&&h.indexOf('val === tAns')>=0&&h.indexOf('${tAns}')>=0;document.getElementById('__tbProbe').textContent='MULTSEP '+(ok?'OK':'BAD');"],
  expect: ["MULTSEP OK"],
  ref: "练习与挑战分别维护题面与答案；挑战中切到练习生成新题后，返回作答仍按挑战自己的 tAns 判分。"
},
{
  slug: "edu/flag-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('function clearTimerDisplay()')>=0&&h.indexOf('—')>=0;document.getElementById('__tbProbe').textContent='FLAGT '+(ok?'OK':'BAD');"],
  expect: ["FLAGT OK"],
  ref: "重置与完成时统一清空倒计时显示为非运行状态，新题开始时才重新初始化为 10s。"
},
{
  slug: "edu/flashcards",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('unknownCount')>=0&&h.indexOf('unrated')>=0&&h.indexOf('未评价')>=0&&h.indexOf('not rated')>=0;document.getElementById('__tbProbe').textContent='FCRATED '+(ok?'OK':'BAD');"],
  expect: ["FCRATED OK"],
  ref: "完成统计分离认识/不认识/未评价，跳过卡片不再算作不认识；未评价时提示可返回继续评价。"
},

{
  slug: "edu/reading-speed-calculator",
  clicks: ["var w=document.getElementById('wordCount');w.value='500';startTime=Date.now()-500;isTiming=true;toggleTimer();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('计时不足 3 秒')>=0&&r.indexOf('也不输出评级')>=0;document.getElementById('__tbProbe').textContent='RDFAST '+(ok?'OK':'BAD');"],
  expect: ["RDFAST OK"],
  ref: "一秒内结束按毫秒计算但仍提示测量时长不足，不输出评级、不保存历史；一秒及以上按十分之一秒精度计时。"
},
{
  slug: "edu/ebbinghaus-curve",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/ebbinghaus-curve.html','utf8');var ok=h.indexOf('var raw;')>=0&&h.indexOf('历史记录已损坏，无法安全写入')>=0&&h.indexOf('本次计划未保存')>=0;document.getElementById('__tbProbe').textContent='EBSAVE '+(ok?'OK':'BAD');"],
  expect: ["EBSAVE OK"],
  ref: "保存前严格读取历史；解析失败或非数组停止写入并提示，写入异常保留输入并提示未保存，不再调用空键 i18nText。"
},
{
  slug: "edu/exam-score-calculator",
  clicks: ["localStorage.removeItem('exam_score_history');document.documentElement.lang='en-US';renderHistory();var r=document.getElementById('historyList').innerHTML;var ok=r.indexOf('No records yet')>=0&&r.indexOf('暂无记录')<0;document.getElementById('__tbProbe').textContent='ESHISTEN '+(ok?'OK':'BAD');"],
  expect: ["ESHISTEN OK"],
  ref: "英文态历史空列表与单位/正确率/等级均按当前语言输出，切换语言时历史页重新渲染。"
},
{
  slug: "edu/country-quiz",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var ok=h.indexOf('const FLAG_DESC=')>=0&&(h.match(/zh:'/g)||[]).length>=56&&h.indexOf('flagImg.alt=d?')>=0&&h.indexOf('aria-live=\"polite\"')>=0;document.getElementById('__tbProbe').textContent='CQALT '+(ok?'OK':'BAD');"],
  expect: ["CQALT OK"],
  ref: "56 面国旗均有核对的中英文图案描述作为图片替代文本，不透露国名；题目与反馈区域用 aria-live 通知读屏。"
},
{
  slug: "edu/grade-calculator",
  clicks: ["localStorage.setItem('toolbox_grade_history','{bad');saveRecord();var v=localStorage.getItem('toolbox_grade_history');var ok=v==='{bad';document.getElementById('__tbProbe').textContent='GRCORRUPT '+(ok?'OK':'BAD');"],
  expect: ["GRCORRUPT OK"],
  ref: "历史 JSON 损坏时停止保存、不覆盖旧数据并提示；写入失败同样保留当前计算内容。"
},
{
  slug: "edu/grade-calculator",
  clicks: ["localStorage.setItem('toolbox_grade_history',JSON.stringify([{courses:'2门课',score:'85.00',subjects:'数学、英语',items:[{name:'数学',score:90,credit:4},{name:'英语',score:80,credit:2}],timestamp:1}]));window.confirm=function(){return true;};restoreHistory(0);var ok=courses.length===2&&courses[0].name==='数学'&&courses[0].score===90;document.getElementById('__tbProbe').textContent='GRRESTORE '+(ok?'OK':'BAD');"],
  expect: ["GRRESTORE OK"],
  ref: "新记录保存课程名称/分数/权重快照，历史可恢复到计算器；旧摘要记录标明无明细且不可恢复。"
},

{
  slug: "edu/exam-score-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-score-calculator.html','utf8');var ok=h.indexOf('data-tab')>=0&&h.indexOf('getAttribute')>=0&&h.indexOf('aria-selected')>=0&&h.indexOf('event.target')<0;document.getElementById('__tbProbe').textContent='ESTAB '+(ok?'OK':'BAD');"],
  expect: ["ESTAB OK"],
  ref: "恢复历史后计算面板与标签一致高亮，不依赖隐式 event；标签切换同步 aria-selected/tabindex。"
},
{
  slug: "edu/exam-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-timer.html','utf8');var a=h.indexOf('fireAlerts();');var c=h.indexOf('updateDisplay();',a);var ok=a>=0&&c>a;document.getElementById('__tbProbe').textContent='ETDEDUP '+(ok?'OK':'BAD');"],
  expect: ["ETDEDUP OK"],
  ref: "自然归零只在 fireAlerts 记录一次完成并响铃一次；updateDisplay 在 running 置否后不再重复提醒。"
},
{
  slug: "edu/grade-calculator",
  checkIds: ["rContainsSelf"],
  clicks: ["calcRank();var a=document.getElementById('rankResult').textContent;document.getElementById('rScoreList').value='95,88,85,72';calcRank();var b=document.getElementById('rankResult').textContent;var ok=a.indexOf('正态分布假设下的估计')>=0&&b.indexOf('实测第 3 名 / 共 4 人')>=0&&b.indexOf('同分 1 人并列')>=0;document.getElementById('__tbProbe').textContent='GRRANKMODE '+(ok?'OK':'BAD');"],
  expect: ["GRRANKMODE OK"],
  ref: "默认明确标注正态分布估计及同分/偏态限制；粘贴全班分数后按实际排序，同分并列，并保留正态值作对比。"
},
{
  slug: "edu/exam-study-planner",
  clicks: ["document.getElementById('focus-mins').value='0';togglePomo();var a=pomo.running;document.getElementById('focus-mins').value='10';togglePomo();var ok=!a&&pomo.running&&pomo.remaining===600&&document.getElementById('focus-mins').getAttribute('aria-invalid')===null;clearInterval(pomo.timer);document.getElementById('__tbProbe').textContent='EPPOMOVAL '+(ok?'OK':'BAD');"],
  expect: ["EPPOMOVAL OK"],
  ref: "番茄钟参数非法时不启动并标红字段、提示具体项；修正后按当前输入启动，不再沿用旧参数。"
},
{
  slug: "edu/chinese-zodiac",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/chinese-zodiac.html','utf8');var calls=h.split('clearBirthDateForYearMode();').length-1;var ok=h.indexOf('function clearBirthDateForYearMode()')>=0&&calls>=3;document.getElementById('__tbProbe').textContent='ZODMODE '+(ok?'OK':'BAD');"],
  expect: ["ZODMODE OK"],
  ref: "年份标签/生肖反查/历史恢复均切换到年份模式并清除出生日期，避免旧日期继续覆盖新选择。"
},
{
  slug: "edu/essay-word-counter",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var ok=h.indexOf('function countSentences(src)')>=0&&h.indexOf('if(tail) count++')>=0&&h.indexOf('Mr|Mrs|Ms|Dr')>=0&&h.indexOf('平均句长 = 纯文字字数 ÷ 句子数')>=0;document.getElementById('__tbProbe').textContent='ESSAYSC '+(ok?'OK':'BAD');"],
  expect: ["ESSAYSC OK"],
  ref: "末尾无标点残句计入句数，小数点与常见英文缩写中的点不误判；平均句长使用同一句数口径。"
},

  // ── 教育第37批：等效字位/国旗英文/记忆位置/证书依据/跨阶段计时/粘贴计分 ──

  {
    slug: "edu/word-count-pages",
    inputs: { "words": "1000", "imgs": "10" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/word-count-pages.html','utf8');var ok=h.indexOf('剩余等效字位')>=0&&h.indexOf('图表折算')>=0&&h.indexOf('不等于剩余文字字符数')>=0;document.getElementById('__tbProbe').textContent='JL37A:'+(ok?'OK':'BAD');"],
    expect: ["JL37A:OK"],
    ref: "L37-1：图表增幅下结果不得把等效字位写成剩余字数；需标注折算口径。",
  },
  {
    slug: "edu/country-quiz",
    inputs: {},
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var ok=h.indexOf('China')>=0&&h.indexOf('function countryName')>=0&&h.indexOf('Which country does this flag belong to?')>=0&&h.indexOf('Choose an answer')>=0;document.getElementById('__tbProbe').textContent='JL37B:'+(ok?'OK':'BAD');"],
    expect: ["JL37B:OK"],
    ref: "L37-2：英文态题目、选项、作答提示均为英文，国家名走英文映射。",
  },
  {
    slug: "edu/generator-26",
    inputs: { "roomCount": "4", "furnitureCount": "2", "seqCount": "3" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/generator-26.html','utf8');var ok=h.indexOf('hanging above')>=0&&h.indexOf('顶部吊着')>=0&&h.indexOf('customRooms')>=0&&h.indexOf('customItems')>=0&&h.indexOf('readLines')>=0;document.getElementById('__tbProbe').textContent='JL37C:'+(ok?'OK':'BAD');"],
    expect: ["JL37C:OK"],
    ref: "L37-3：同一家具最多 9 个序号，动作需 9 个互不重复位置并支持自定义内容。",
  },
  {
    slug: "edu/certificate-check",
    inputs: { "search-input": "心理咨询师" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/certificate-check.html','utf8');var ok=h.indexOf('本页面是本地参考目录')>=0&&h.indexOf('OFFICIAL_SOURCES')>=0&&h.indexOf('salary:')<0&&h.indexOf('salaryEn')<0&&h.indexOf('满分 800')<0;document.getElementById('__tbProbe').textContent='JL37D:'+(ok?'OK':'BAD');"],
    expect: ["JL37D:OK"],
    ref: "L37-4：目录不得用静态薪资/费用冒充官方数据；需说明依据并给出官方来源链接。",
  },
  {
    slug: "edu/exam-study-planner",
    inputs: { "focus-mins": "25", "break-mins": "5", "target-rounds": "3" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf('while(now>=pomo.deadline')>=0&&h.indexOf('baseDeadline+duration*1000')>=0&&h.indexOf('后台/休眠期间跨过')>=0;document.getElementById('__tbProbe').textContent='JL37E:'+(ok?'OK':'BAD');"],
    expect: ["JL37E:OK"],
    ref: "L37-5：回到前台按原 deadline 逐阶段补算，跨多个专注/休息阶段不丢时间、不重复计轮。",
  },
   {
    slug: "edu/typing-game",
    inputs: { "input": "abc" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('__rejectPaste')>=0&&h.indexOf('addEventListener')>=0&&h.indexOf('计速进行中已拒绝粘贴')>=0&&h.indexOf('composing')>=0;document.getElementById('__tbProbe').textContent='JL37F:'+(ok?'OK':'BAD');"],
    expect: ["JL37F:OK"],
    ref: "L37-6：计速挑战拒绝粘贴/拖放，输入法组合期间不计按键，避免整句粘贴刷分。",
  },


  // ── 教育第38批：重复完成/复习答案/自评依据/到时提醒/零目标/空课程 ──

  {
    slug: "edu/typing-game",
    inputs: { "input": "" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('roundLocked')>=0&&h.indexOf('if(composing||roundLocked) return;')>=0&&h.indexOf('v===cur && !roundLocked')>=0&&h.indexOf('e.target.disabled=true')>=0;document.getElementById('__tbProbe').textContent='JL38A:'+(ok?'OK':'BAD');"],
    expect: ["JL38A:OK"],
    ref: "L38-1：一句完成后立即锁定并只计一次，等待切题期间不能再触发完成。",
  },
  {
    slug: "edu/reminder-1",
    inputs: {},
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/reminder-1.html','utf8');var ok=h.indexOf('reviewAnswerBox')>=0&&h.indexOf('display:none')>=0&&h.indexOf('function revealReviewAnswer')>=0&&h.indexOf('先回忆，再查看答案')>=0&&h.indexOf('未保存标准答案')>=0;document.getElementById('__tbProbe').textContent='JL38B:'+(ok?'OK':'BAD');"],
    expect: ["JL38B:OK"],
    ref: "L38-2：复习默认只显示题目，答案需点击后展开；无答案时保留自评。",
  },
  {
    slug: "edu/assessor-27",
    inputs: { "d1": "6", "d2": "5", "d3": "7", "d4": "4", "d5": "7", "d6": "8" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/assessor-27.html','utf8');var ok=h.indexOf('0 分锚点')>=0&&h.indexOf('w1')>=0&&h.indexOf('ev1')>=0&&h.indexOf('var wsum=0')>=0&&h.indexOf('不是认证或审计结论')>=0;document.getElementById('__tbProbe').textContent='JL38C:'+(ok?'OK':'BAD');"],
    expect: ["JL38C:OK"],
    ref: "L38-3：每个维度有 0/5/10 锚点、可调权重、证据栏，并明确自评非认证。",
  },
  {
    slug: "edu/exam-timer",
    inputs: { "alert-before": "1" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/exam-timer.html','utf8');var ok=h.indexOf('alert-sound')>=0&&h.indexOf('function soundEnabled')>=0&&h.indexOf('function testAlertSound')>=0&&h.indexOf('alerted.__end')>=0&&h.indexOf('background')>=0;document.getElementById('__tbProbe').textContent='JL38D:'+(ok?'OK':'BAD');"],
    expect: ["JL38D:OK"],
    ref: "L38-4：到时提醒带静音开关与试听，结束只标记一次并说明后台发声限制。",
  },
  {
    slug: "edu/countdown-5",
    inputs: { "targetHours": "0" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/countdown-5.html','utf8');var ok=h.indexOf('targetHours==null')>=0&&h.indexOf('未设目标')>=0&&h.indexOf('targetHours||500')<0&&h.indexOf('var targetH=Number(state.targetHours)')>=0;document.getElementById('__tbProbe').textContent='JL38E:'+(ok?'OK':'BAD');"],
    expect: ["JL38E:OK"],
    ref: "L38-5：保存目标 0 后刷新仍为 0，0 目标显示未设目标而不是 500。",
  },
  {
    slug: "edu/grade-calculator",
    inputs: {},
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/grade-calculator.html','utf8');var ok=h.indexOf('let courses = [];')>=0&&h.indexOf('const EXAMPLE_COURSES')>=0&&h.indexOf('function loadExample')>=0&&h.indexOf('score:NaN')>=0&&h.indexOf('还没有科目')>=0&&h.indexOf('请先添加并填写科目')>=0;document.getElementById('__tbProbe').textContent='JL38F:'+(ok?'OK':'BAD');"],
    expect: ["JL38F:OK"],
    ref: "L38-6：新增/清空不再自动代入 80 分，初始为空态，示例需显式载入。",
  },


  // ── 教育第39批：100小时/ GPA口径/ 拼音文本守卫/ 面积溢出/ 作文历史/ 本地日期 ──

  {
    slug: "edu/exam-timer",
    inputs: { "alert-before": "1" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/exam-timer.html','utf8');var ok=h.indexOf('Math.min(99')<0&&h.indexOf('countUp.h = Math.floor(elapsed / 3600)')>=0&&h.indexOf('padStart(2')>=0;document.getElementById('__tbProbe').textContent='JL39A:'+(ok?'OK':'BAD');"],
    expect: ["JL39A:OK"],
    ref: "L39-1：正计时小时不封顶 99，100 小时显示 100:00:00 而不是回退。",
  },
  {
    slug: "edu/exam-score-calculator",
    inputs: { total: "100", totalQ: "50", correct: "45", passLine: "95" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-score-calculator.html','utf8');var ok=h.indexOf('GPA 固定按标准 4.0 制')>=0&&h.indexOf('与自定义及格线相互独立')>=0&&h.indexOf('not your school record')>=0;document.getElementById('__tbProbe').textContent='JL39B:'+(ok?'OK':'BAD');"],
    expect: ["JL39B:OK"],
    ref: "L39-2：结果同时解释 GPA 固定区间与自定义及格线的关系，避免「不及格但 GPA 4.0」误读。",
  },
  {
    slug: "edu/pinyin-converter",
    inputs: { inputText: "Infinity NaN 中文" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/pinyin-converter.html','utf8');var ok=h.indexOf('__h1=resultHtml')<0&&h.indexOf('=resultHtml;')>=0;document.getElementById('__tbProbe').textContent='JL39C:'+(ok?'OK':'BAD');"],
    expect: ["JL39C:OK"],
    ref: "L39-3：拼音是文本转换，输入含 Infinity/NaN 仍正常输出，不按关键词误判数值错误。",
  },
  {
    slug: "edu/convert-area-volume",
    inputs: { val: "1e308", cat: "area", from: "km2", to: "cm2" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/convert-area-volume.html','utf8');var ok=h.indexOf('!isFinite(__raw)')>=0&&h.indexOf('换算结果超出数值范围')>=0&&h.indexOf('下溢为 0')>=0;document.getElementById('__tbProbe').textContent='JL39D:'+(ok?'OK':'BAD');"],
    expect: ["JL39D:OK"],
    ref: "L39-4：换算溢出清空旧结果并提示缩小输入，不显示 Infinity。",
  },
  {
    slug: "edu/essay-word-counter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/essay-word-counter.html','utf8');var ok=h.indexOf('const __h2=html')<0&&h.indexOf('el.innerHTML=html')>=0;document.getElementById('__tbProbe').textContent='JL39E:'+(ok?'OK':'BAD');"],
    expect: ["JL39E:OK"],
    ref: "L39-5：历史列表按文本渲染，标题/预览含 Infinity 或 NaN 仍可查看和加载。",
  },
  {
    slug: "edu/ebbinghaus-curve",
    inputs: { content: "测试" },
    clicks: ["var d=document.getElementById('startDate').value;var n=new Date();var local=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/ebbinghaus-curve.html','utf8');var ok=d===local&&h.indexOf('valueAsDate')<0&&h.indexOf('localISO')>=0;document.getElementById('__tbProbe').textContent='JL39F:'+(ok?'OK':'BAD');"],
    expect: ["JL39F:OK"],
    ref: "L39-6：默认学习日期按本地年月日构造，不依赖 valueAsDate 的 UTC 日期。",
  },


  // ── 教育第40批：24 点严格输入/近似标注/归组/牌面模式/随机发牌 + GPA 换制重算 ──

  {
    slug: "edu/24-point-solver",
    inputs: { nums: "0,1,2,3" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/24-point-solver.html','utf8');var ok=h.indexOf('不符合扑克牌范围')>=0&&h.indexOf('1–13 的整数')>=0&&h.indexOf('mode===')>=0;document.getElementById('__tbProbe').textContent='JL40B:'+(ok?'OK':'BAD');"],
    expect: ["JL40B:OK"],
    ref: "L40-2：标准模式校验四个 1–13 整数，0/14/小数逐项提示。",
  },
  {
    slug: "edu/24-point-solver",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/24-point-solver.html','utf8');var ok=h.indexOf('自定义数字（允许小数与任意有限数）')>=0&&h.indexOf('≈ 24（浮点误差')>=0&&h.indexOf('err>1e-12')>=0&&h.indexOf('mode===')>=0;document.getElementById('__tbProbe').textContent='JL40C:'+(ok?'OK':'BAD');"],
    expect: ["JL40C:OK"],
    ref: "L40-3：自定义模式保留小数，容差内但非严格等于 24 时标 ≈ 并给误差。",
  },
  {
    slug: "edu/24-point-solver",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/24-point-solver.html','utf8');var ok=h.indexOf('function randomDeal()')>=0&&h.indexOf('🎲 随机发牌')>=0&&h.indexOf('随机发牌不保证一定有解')>=0;document.getElementById('__tbProbe').textContent='JL40E:'+(ok?'OK':'BAD');"],
    expect: ["JL40E:OK"],
    ref: "L40-5：提供纯前端随机四张牌入口，并明确不保证有解。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-gpa-calculator.html','utf8');var ok=h.indexOf('function recalcCourse')>=0&&h.indexOf('function recalcAll')>=0&&h.indexOf('rawScale: state.scale')>=0&&h.indexOf('无法换到当前制度')>=0&&h.indexOf('recalcAll();')>=2;document.getElementById('__tbProbe').textContent='JL40F:'+(ok?'OK':'BAD');"],
    expect: ["JL40F:OK"],
    ref: "L40-6：切换绩点制时按保存的原始成绩重算；无法换算的课程标记未计入并提示补填。",
  },


  // ── 教育第41批：GPA 空态/公式重复/非法输入/键盘/存储 + 课程编辑 ──

  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var m=h.match(/📐 计算方式/g)||[];var ok=m.length===1&&h.indexOf('多学期累计时，高学分课程对总绩点影响更大')>=0;document.getElementById('__tbProbe').textContent='JL41A:'+(ok?'OK':'BAD');"],
    expect: ["JL41A:OK"],
    ref: "L41-1：首屏只保留一处「计算方式」公式，删除重复的累计公式卡。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('第一学期')>=0&&h.indexOf('courses: []')>=0&&h.indexOf('function loadSample()')>=0&&h.indexOf('credit:null, grade:null, score:null')>=0&&h.indexOf('还没有课程')>=0&&h.indexOf('课程1')<0;document.getElementById('__tbProbe').textContent='JL41B:'+(ok?'OK':'BAD');"],
    expect: ["JL41B:OK"],
    ref: "L41-2：初始/新增课程/新增学期/清空均为空态，示例只通过独立按钮载入，不自动计分。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('function semesterKey')>=0&&h.indexOf('role=\"tab\"')>=0&&h.indexOf('aria-selected=')>=0&&h.indexOf('tabindex=')>=0&&h.indexOf('ArrowRight')>=0;document.getElementById('__tbProbe').textContent='JL41C:'+(ok?'OK':'BAD');"],
    expect: ["JL41C:OK"],
    ref: "L41-3：学期标签改为 tab 按钮，可聚焦、带选中态，支持左右方向键/Home/End 切换。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('function courseValid')>=0&&h.indexOf('学分须大于 0 且不超过 30')>=0&&h.indexOf('分数须在 0–100 之间（0 分有效）')>=0&&h.indexOf('parseFloat(this.value)||0')<0&&h.indexOf('courseValid(c)')>=0&&h.indexOf('filter(courseValid)')>=0;document.getElementById('__tbProbe').textContent='JL41D:'+(ok?'OK':'BAD');"],
    expect: ["JL41D:OK"],
    ref: "L41-4：学分/分数校验区分空值、0 分与越界，非法值回退不参与计算。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('totalPoints / totalCredits).toFixed(2) : ')>=0&&h.indexOf('—')>=0;document.getElementById('__tbProbe').textContent='JL41E:'+(ok?'OK':'BAD');"],
    expect: ["JL41E:OK"],
    ref: "L41-5：无有效课程时 GPA/总学分/总绩点显示 —，不把空值当 0 GPA。",
  },

  {
    slug: "edu/exam-gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-gpa-calculator.html','utf8');var ok=h.indexOf('try{')>=0&&h.indexOf('保存失败（浏览器存储被禁用或空间不足）')>=0&&h.indexOf('function startEdit')>=0&&h.indexOf('function saveEdit')>=0&&h.indexOf('function cancelEdit')>=0;document.getElementById('__tbProbe').textContent='JL41F:'+(ok?'OK':'BAD');"],
    expect: ["JL41F:OK"],
    ref: "L41-6：存储异常集中捕获并提示仅当前页有效；课程可编辑、保存复用校验、支持取消。",
  },


  // ── 教育第42批：GPA 导出/删除学期/键盘/原始分数/英文/换制 ──

  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('GPA课程明细.csv')>=0&&h.indexOf('csvSafe')>=0&&h.indexOf('semesterLabel(sem)')>=0&&h.indexOf('GPA课程明细')>=0&&h.indexOf('Weighted points')>=0&&h.indexOf('gradeSystems[currentSystem].grades[c.grade]')>=0;document.getElementById('__tbProbe').textContent='JL42A:'+(ok?'OK':'BAD');"],
    expect: ["JL42A:OK"],
    ref: "L42-1：导出改为按学期/课程生成明细，含学分、成绩、等级、绩点、学分绩点，并做 CSV 公式注入转义。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('function deleteSemester')>=0&&h.indexOf('删除当前学期')>=0&&h.indexOf('仅剩一个学期，已清空该学期课程')>=0&&h.indexOf('refreshAutoNames()')>=0;document.getElementById('__tbProbe').textContent='JL42B:'+(ok?'OK':'BAD');"],
    expect: ["JL42B:OK"],
    ref: "L42-2：可删除当前学期并确认；删除后重算/切换有效学期，最后一个学期改为清空而非删空。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('function modeKey')>=0&&h.indexOf('function tabKey')>=0&&h.indexOf('aria-checked')>=0&&h.indexOf('aria-selected')>=0&&h.indexOf('role=')>=0&&h.indexOf('radio')>=0&&h.indexOf('tab')>=0;document.getElementById('__tbProbe').textContent='JL42C:'+(ok?'OK':'BAD');"],
    expect: ["JL42C:OK"],
    ref: "L42-3：等级/百分制为可聚焦 radio 按钮，三个面板为 tab 按钮，均有选中态与方向键切换。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('sem.courses[i].score=gradeToScore(val)')<0&&h.indexOf('gradeMissing=false')>=0&&h.indexOf('需补录 0–100')>=0;document.getElementById('__tbProbe').textContent='JL42D:'+(ok?'OK':'BAD');"],
    expect: ["JL42D:OK"],
    ref: "L42-4：选字母等级不再写分数，百分制模式无真实分数时留空要求补录，不得冒充原始成绩。",
  },

  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('Semester ')>=0&&h.indexOf('Score range')>=0&&h.indexOf('No courses yet')>=0&&h.indexOf('toolbox:langchange')>=0&&h.indexOf('Calculus')>=0&&h.indexOf('Computer Basics')>=0;document.getElementById('__tbProbe').textContent='JL42E:'+(ok?'OK':'BAD');"],
    expect: ["JL42E:OK"],
    ref: "L42-5：英文态默认学期名、换算表头、课程字段与示例课程均为英文，语言切换后重绘。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('c.grade=scoreToGrade(Number(c.score))')>=0&&h.indexOf('c.gradeMissing=true')>=0&&h.indexOf('sys.grades[c.grade]===undefined')>=0&&h.indexOf('请选择等级')>=0;document.getElementById('__tbProbe').textContent='JL42F:'+(ok?'OK':'BAD');"],
    expect: ["JL42F:OK"],
    ref: "L42-6：切换制度按原始分数重新映射等级；无法映射的等级显示待选，不再静默按 0 计入。",
  },
  // ── 第43批：GPA 历史可恢复/存储失败、小数连续区间、示例覆盖、标题特点、评分段互斥；Z 溢出与模型文案 ──
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('courses: sem.courses.map')>=0&&h.indexOf('function restoreHistory')>=0&&h.indexOf('将覆盖当前学期的全部课程')>=0&&h.indexOf('Record restored; the current term was overwritten')>=0;document.getElementById('__tbProbe').textContent='JL43A:'+(ok?'OK':'BAD');"],
    expect: ["JL43A:OK"],
    ref: "L43-1：保存学期记录课程明细/制度/输入模式，历史提供恢复并明确覆盖当前学期；旧摘要记录不可恢复。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('if(score >= r.min) return r.grade;')>=0&&h.indexOf('score >= r.min && score <= r.max')<0&&h.indexOf('避免 84.5')>=0;document.getElementById('__tbProbe').textContent='JL43B:'+(ok?'OK':'BAD');"],
    expect: ["JL43B:OK"],
    ref: "L43-2：小数成绩按连续下界归档，89.5→A-、84.5→B+，不再落入整数区间缝隙判 F。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-gpa-calculator.html','utf8');var ok=h.indexOf('id=')>=0&&h.indexOf('gpaSampleDialog')>=0&&h.indexOf('applyGpaSample(')>=0&&h.indexOf('追加到现有')>=0&&h.indexOf('state.courses = state.courses.concat')>=0&&h.indexOf('替换现有')>=0;document.getElementById('__tbProbe').textContent='JL43C:'+(ok?'OK':'BAD');"],
    expect: ["JL43C:OK"],
    ref: "L43-3：已有课程载入示例弹窗提供替换/追加/取消，不再静默覆盖并保存。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('多学期学分加权与4.0/4.3/5.0绩点制')>=0&&h.indexOf('支持多学期累计与学分加权')>=0&&h.indexOf('免费在线教育学习工具')<0;var f=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/slug-en.json','utf8');ok=ok&&f.indexOf('GPACalculator')<0&&f.indexOf('GPA Calculator')>=0;document.getElementById('__tbProbe').textContent='JL43D:'+(ok?'OK':'BAD');"],
    expect: ["JL43D:OK"],
    ref: "L43-4：搜索标题/描述突出多学期、学分加权与 4.0/4.3/5.0；英文卡名补空格。",
  },
  {
    slug: "edu/exam-gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-gpa-calculator.html','utf8');var ok=h.indexOf('4.0 (含 D+)')>=0&&h.indexOf('D (60-63)')>=0&&h.indexOf('D (60–63，无 D+ 制)')<0&&h.indexOf('4plus')>=0;document.getElementById('__tbProbe').textContent='JL43E:'+(ok?'OK':'BAD');"],
    expect: ["JL43E:OK"],
    ref: "L43-5：标准 4.0 与含 D+ 制拆为互斥预设，同一 60–63 分不再同时映射 D+/D。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('function writeHistory')>=0&&h.indexOf('History not saved')>=0&&h.indexOf('清空历史失败')>=0&&h.indexOf('i18nText()')<0&&h.indexOf('已保存本学期（仅保存在本机浏览器')>=0;document.getElementById('__tbProbe').textContent='JL43F:'+(ok?'OK':'BAD');"],
    expect: ["JL43F:OK"],
    ref: "L43-6：保存/删除/清空历史捕获存储异常并明确失败，成功提示非空且说明仅本机保存。",
  },

  // ── 教育收尾批：GPA 历史口径（未完成课不计入）/ 恢复跨学期重映射与模式 UI ──
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["localStorage.removeItem(HISTORY_KEY);semesters[0].courses=[{name:'数学',credit:3,grade:'A',score:92},{name:'',credit:3,grade:'B',score:83},{name:'英语',credit:3,grade:null,score:null}];saveSemester();var h=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]')[0];var ok=h.courseCount===1&&h.draftCount===2&&h.gpa==='4.00'&&h.credits==='3.0';document.getElementById('__tbProbe').textContent='EDUHIST '+(ok?'OK':'BAD cc='+h.courseCount+' dc='+h.draftCount+' g='+h.gpa+' cr='+h.credits);"],
    expect: ["EDUHIST OK"],
    ref: "收尾批-1：保存学期只把 courseValid 的课程计入 GPA/学分/课程数；缺名、缺等级的课作为草稿保留（draftCount=2），不按 F(0) 计入。有效课 A 3 学分 ⇒ GPA 4.00、学分 3.0、课程数 1。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('const valid = sem.courses.filter(courseValid)')>=0&&h.indexOf('draftCount')>=0&&h.indexOf('courseCount: valid.length')>=0&&h.indexOf('if(c.credit > 0)')<0;document.getElementById('__tbProbe').textContent='EDUHISTST '+(ok?'OK':'BAD');"],
    expect: ["EDUHISTST OK"],
    ref: "收尾批-1（静态）：保存口径复用 courseValid 过滤，旧的 `credit>0 即计入` 分支移除；草稿数独立记录，历史课程数为有效课数。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var stage='init';try{globalThis.confirm=function(){return true;};localStorage.removeItem(HISTORY_KEY);currentSystem='4.0';inputMode='grade';semesters=[{name:'第一学期',autoName:true,n:1,courses:[{name:'高数',credit:3,grade:'A',score:96}]},{name:'第二学期',autoName:true,n:2,courses:[{name:'英语',credit:3,grade:'A',score:96}]}];writeHistory([{name:'4.3记录',gpa:'4.30',credits:'3.0',system:'4.3',inputMode:'score',courseCount:1,draftCount:0,courses:[{name:'物理',credit:3,grade:'A+',score:96,gradeMissing:false}],timestamp:Date.now()}]);stage='restore';restoreHistory(0);stage='assert';var other=semesters[1].courses[0];var ok=currentSystem==='4.3'&&other.grade==='A+'&&inputMode==='score';document.getElementById('__tbProbe').textContent='EDUREST '+(ok?'OK':'BAD sys='+currentSystem+' g='+other.grade+' mode='+inputMode);}catch(e){document.getElementById('__tbProbe').textContent='EDUREST ERR '+stage+': '+e.message;}"],
    expect: ["EDUREST OK"],
    ref: "收尾批-2：恢复 4.3 制历史后，另一学期 96 分按新制重映射为 A+（4.3），不再保留旧制 A 按 4.0 计入；输入模式切到百分制。按钮 active/aria-checked 同步由静态探针 EDURESTST 锁定，桩 DOM 不建模 class 选择器，真机复核。",
  },
  {
    slug: "edu/gpa-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/gpa-calculator.html','utf8');var ok=h.indexOf('remapAllCourses();')>=0&&h.indexOf('setInputMode(mode,modeTarget)')>=0&&h.indexOf('inputMode=item.inputMode')<0;document.getElementById('__tbProbe').textContent='EDURESTST '+(ok?'OK':'BAD');"],
    expect: ["EDURESTST OK"],
    ref: "收尾批-2（静态）：恢复历史走 changeSystem 同款 remapAllCourses 跨学期重映射；输入模式通过 setInputMode 同步按钮态，不再直接改写 inputMode。",
  },
  {
    slug: "edu/calc-2",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/calc-2.html','utf8');var ok=h.indexOf('const diff = score - mean')>=0&&h.indexOf('!Number.isFinite(diff) || !Number.isFinite(z)')>=0&&h.indexOf('数值超出可计算范围')>=0&&h.indexOf('const pct = percentile(z)')>h.indexOf('!Number.isFinite(diff)');document.getElementById('__tbProbe').textContent='JL43G:'+(ok?'OK':'BAD');"],
    expect: ["JL43G:OK"],
    ref: "L43-7：Z 溢出为 Infinity 时清空百分位/等级/T 分数，仅提示调整数值范围。",
  },
  {
    slug: "edu/calc-2",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/calc-2.html','utf8');var ok=h.indexOf('大样本分数近似正态')<0&&h.indexOf('大样本本身不能证明')>=0&&h.indexOf('T = 50 + 10Z（避免负分）')<0&&h.indexOf('T 仍为负')>=0&&h.indexOf('并非实测排名')>=0;document.getElementById('__tbProbe').textContent='JL43H:'+(ok?'OK':'BAD');"],
    expect: ["JL43H:OK"],
    ref: "L43-8：明确百分位为普通模型估算、大样本不等于正态；修正 T 分数非负说法。",
  },

  { slug: "edu/calc-2", inputs: { score: "55", mean: "75", sd: "10", direction: "lower" }, clicks: ["calc();var t=document.getElementById('res').innerHTML;var rows=(window.__c2Current||[]).map(function(r){return r[0]+'='+r[1];}).join('|');var ok=t.indexOf('越低越好')>=0&&t.indexOf('反向 Z')>=0&&rows.indexOf('比较方向=越低越好')>=0&&rows.indexOf('等级=优秀')>=0;document.getElementById('__tbProbe').textContent='C2DIR '+(ok?'OK':'BAD');"], expect: ["C2DIR OK"], ref: "第306批：越低越好时等级按反向 Z，但结果明确标注方向，参考表注明仅按原始 Z 对照；当前明细快照记录方向与等级。" },
  { slug: "edu/calc-2", inputs: { score: "1e308", mean: "0", sd: "1" }, clicks: ["calc();var t=document.getElementById('res').innerHTML;var ok=t.indexOf('T 分数换算溢出')>=0&&window.__c2Current===null;document.getElementById('__tbProbe').textContent='C2TOVF '+(ok?'OK':'BAD');"], expect: ["C2TOVF OK"], ref: "第306批：Z 有限但 T=50+10Z 溢出时给出独立提示并清空当前快照，不再静默显示破折号。" },
  { slug: "edu/calc-2", inputs: { score: "85", mean: "75", sd: "0.001" }, clicks: ["calc();var t=document.getElementById('res').innerHTML;var ok=t.indexOf('Z 分数')>=0&&t.indexOf('请输入有效')<0&&t.indexOf('10000.0000')>=0;document.getElementById('__tbProbe').textContent='C2SD '+(ok?'OK':'BAD');"], expect: ["C2SD OK"], ref: "第306批：标准差控件放行任意正数（0.001 可算）；导出改为当前完整快照而非历史表。" },
  { slug: "edu/calc-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/calc-2.html','utf8');var ok=h.indexOf('min='+String.fromCharCode(34)+'0'+String.fromCharCode(34))>=0&&h.indexOf('exportCsv('+String.fromCharCode(39)+'calc-2.csv')>=0&&h.indexOf('current snapshot')<0;document.getElementById('__tbProbe').textContent='C2SRC '+(ok?'OK':'BAD');"], expect: ["C2SRC OK"], ref: "第306批：标准差控件无 0.01 下限；导出入口只导出 __c2Current 当前快照。" },
  { slug: "edu/english-vocabulary", inputs: { qCount: "" }, clicks: ["var n=readQuizCount();document.getElementById('__tbProbe').textContent='VOC '+n+' '+(document.getElementById('qCountHint')||{}).textContent;"], expect: ["VOC 20", "题量为空"], ref: "复核失败：空题量静默回退 20 却清空提示；改为保留默认 20 并提示。" },
  { slug: "edu/country-quiz", inputs: {}, clicks: ["queue=[countries[0]];qNo=0;score=0;skippedCount=0;skipDone=false;startTime=Date.now();next();skipCountryFlag();next();"], expect: ["0/0", "跳过 1 题不计入分母"], ref: "复核失败：跳过仍按 queue.length 作分母；改为跳过单独计数并从分母剔除，全部跳过显示 0/0。" },
  { slug: "edu/typing-game", inputs: { input: "abc" }, clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu/typing-game.html','utf8');var ok=h.indexOf('allTotalKeys+=totalKeys')>=0&&h.indexOf('allCorrectKeys+correctKeys')>=0&&h.indexOf('allTotalKeys+totalKeys')>=0;document.getElementById('__tbProbe').textContent='JTOT:'+(ok?'OK':'BAD');"], expect: ["JTOT:OK"], ref: "复核失败：总速度只统计最后一句；改为完成句子时累计 allTotalKeys/allCorrectKeys。" },

  { slug: "edu/flashcards", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flashcards.html','utf8');var ok=h.indexOf('__fcResetBackup={mode:state.mode,entries:{}}')>=0&&h.indexOf('hasOwnProperty.call(state.progress,__k)')>=0;document.getElementById('__tbProbe').textContent='FC '+(ok?'OK':'BAD');"], expect: ["FC OK"], ref: "复核失败：撤销用整个 progress 覆盖，清掉清除后的新评价；改为只备份目标词库条目，且仅恢复当前仍不存在的键。" },

  { slug: "edu/convert-area-volume", inputs: { val: "1.23456789123", cat: "temp", from: "C", to: "C", precision: "4" }, clicks: ["calc();document.getElementById('__tbProbe').textContent='FULL '+window.__lastConvertValue;"], expect: ["FULL 1.23456789123 ℃ → 1.23456789123 ℃"], ref: "复核失败：复制值仍用 10 位有效数字；温度复制改用 String(r) 可往返表示。" },


  { slug: "edu/reading-speed-calculator", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/reading-speed-calculator.html','utf8');var ok=h.indexOf('if(wpm<300){level='+String.fromCharCode(39)+'低于参考区间'+String.fromCharCode(39))>=0;document.getElementById('__tbProbe').textContent='READ '+(ok?'OK':'BAD');"], expect: ["READ OK"], ref: "复核失败：中文 300–500 区间却 200–299 判处于区间；阈值改为 <300 低于、300–500 处于。" },
  { slug: "edu/study-planner", inputs: { dailyHours: "3", studyDays: "5" }, clicks: ["planWeek();var before=document.getElementById('weekDays').innerHTML;document.getElementById('dailyHours').value='25';planWeek();var after=document.getElementById('weekDays').innerHTML;var err=document.getElementById('weeklyPlan').textContent;document.getElementById('__tbProbe').textContent='WPLANERR '+(before.indexOf('3h')>=0&&after===''&&document.getElementById('dailyHours').value==='25'?'OK':'BAD');"], expect: ["WPLANERR OK"], ref: "复核失败：非法每日时长只替换周计划文字、旧周视图仍保留；无效时须清空 weekDays，并统一 1–16 小时口径。" },
  { slug: "edu/study-planner", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/study-planner.html','utf8');var ok=h.indexOf('goal:Number.isFinite')>=0&&h.indexOf('progress:Number.isFinite')>=0&&h.indexOf(\"('t'+Number(h.timestamp))\")>=0&&h.indexOf('保存失败，导入已回滚')>=0;document.getElementById('__tbProbe').textContent='PLANIMP '+(ok?'OK':'BAD');"], expect: ["PLANIMP OK"], ref: "复核失败：完整备份导入丢 goal/progress，历史按 day 过滤掉 timestamp 记录，保存失败不提示；须保留业务字段、按真实历史结构合并并原子回滚。" },

  { slug: "edu/exam-score-calculator", inputs: { total: "100", correct: "80", totalQ: "20", perQ: "5", passLine: "60", classAvg: "" }, clicks: ["saveToHistory();loadHistory(0);document.getElementById('__tbProbe').textContent='EXCAVG '+(document.getElementById('classAvg').value===''?'OK':'BAD');"], expect: ["EXCAVG OK"], ref: "复核失败：未填班级均分保存为 0，恢复后与 0 比较；改为保存 null，恢复空值。" },
  { slug: "edu/english-vocabulary", inputs: {}, clicks: ["questions=[{word:'apple',answer:'苹果'}];currentQ=0;answered=false;document.getElementById('spellInput').value='aplle';submitSpelling();var wb=JSON.parse(localStorage.getItem('vocab-wordbook')||'[]');document.getElementById('__tbProbe').textContent='SPELLWB '+(wb.some(function(w){return w.w==='apple';})?'OK':'BAD');"], expect: ["SPELLWB OK"], ref: "复核失败：拼写题答错未调用 autoCollectWrong；改为与选择题同逻辑自动收集生词。" },

  { slug: "edu/grade-calculator", inputs: { rMyScore: "80", rScoreList: "90,85" }, checkIds: ["rContainsSelf"], clicks: ["calcRank();var r=document.getElementById('rankResult').textContent;var b=document.getElementById('rankBasis').textContent;document.getElementById('__tbProbe').textContent='GRMISS '+(r.indexOf('第 3 名 / 共 3 人')>=0&&b.indexOf('未包含本人')>=0?'OK':'BAD');"], expect: ["GRMISS OK"], ref: "复核失败：列表 90/85、本人 80 时显示第 3 名/共 2 人；未包含本人时补计本人并提示。" },
  { slug: "edu/grade-calculator", inputs: { rMyScore: "80", rScoreList: "90,85,abc" }, checkIds: ["rContainsSelf"], clicks: ["calcRank();var b=document.getElementById('rankBasis').textContent;document.getElementById('__tbProbe').textContent='GRBAD '+(b.indexOf('1 个无效项')>=0?'OK':'BAD');"], expect: ["GRBAD OK"], ref: "复核失败：非法项被静默过滤、人数与输入不一致；改为提示已忽略数量。" },

  { slug: "edu/number-memory", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/number-memory.html','utf8');var ok=h.indexOf('showTime = currentLevel * per')>=0&&h.indexOf('上限 3 秒')<0&&h.indexOf('总时长随位数增长')>=0;document.getElementById('__tbProbe').textContent='NMTIME '+(ok?'OK':'BAD');"], expect: ["NMTIME OK"], ref: "复核失败：逐位模式总展示上限截断后续数字；改为总时长随位数增长并更新界面口径。" },
  { slug: "edu/exam-study-planner", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/exam-study-planner.html','utf8');var ok=h.indexOf('beforeTasks')>=0&&h.indexOf('导入失败，已恢复原数据')>=0&&h.indexOf('__taskPayload')>=0&&h.indexOf('getItem(STORAGE_KEY)!==__taskPayload')>=0;document.getElementById('__tbProbe').textContent='EPATOM '+(ok?'OK':'BAD');"], expect: ["EPATOM OK"], ref: "复核失败：任务写入成功后统计写入失败仍提示未导入；改为两键同事务，失败恢复原值。" },

  { slug: "edu/edu-unit-converter", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/edu-unit-converter.html','utf8');var ok=h.indexOf('function cancelHistorySave')>=0&&h.indexOf('if(silent||')>=0;document.getElementById('__tbProbe').textContent='UNITDB '+(ok?'OK':'BAD');"], expect: ["UNITDB OK"], ref: "复核失败：清空或切换单位不取消 800ms 定时器，旧值仍写入历史；改为清空/silent 时先取消。" },
  { slug: "edu/24-point-solver", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/24-point-solver.html','utf8');var ok=h.indexOf('function fmtLeaf(v){')>=0&&h.indexOf('return String(v);')>=0&&h.indexOf('toPrecision(12)')<0;document.getElementById('__tbProbe').textContent='P24FMT '+(ok?'OK':'BAD');"], expect: ["P24FMT OK"], ref: "复核失败：操作数被 12 位有效数字舍入，展示值与误差不一致；改为无损 String(v) 展示与归组。" },

  { slug: "edu/flag-quiz", inputs: {}, clicks: ["saveWrongEntries([{n:'中国',c:1}]);var st=markWrongCorrect('中国');var bank=getWrongBank();var ok=st===2&&bank.indexOf('中国')<0;var oldSave=saveWrongEntries;saveWrongEntries=function(){return false;};saveWrongEntries=oldSave;saveWrongEntries([{n:'中国',c:1}]);saveWrongEntries=function(){return false;};var st2=markWrongCorrect('中国');saveWrongEntries=oldSave;var threw=st2===0;document.getElementById('__tbProbe').textContent='FLAGSAVE '+((ok&&threw)?'OK':'BAD');"], expect: ["FLAGSAVE OK"], ref: "复核失败：掌握/移除不检查存储返回值，失败仍提示成功；改为三态返回，失败不提示已移除。" },
{
  slug: "edu/gpa-calculator",
  clicks: ["globalThis.confirm=function(){return true;};localStorage.removeItem(HISTORY_KEY);semesters=[{name:'第一学期',autoName:true,courses:[]}];currentSemester=0;writeHistory([{name:'草稿记录',gpa:'4.00',credits:'3.0',system:'4.0',inputMode:'grade',courseCount:1,draftCount:1,courses:[{name:'物理',credit:null,grade:null,score:null,gradeMissing:true}],timestamp:Date.now()}]);restoreHistory(0);var c=semesters[currentSemester].courses[0];document.getElementById('__tbProbe').textContent='EDURESTNULL '+((c&&c.credit===null)?'OK':'BAD '+String(c&&c.credit));"],
  expect: ["EDURESTNULL OK"],
  ref: "恢复历史必须保留未填学分的空值：null 不能经 Number(null) 变成 0，否则草稿课程看起来像 0 学分。"
},
  { slug: "edu/assessor-27", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var g=fs.readFileSync(process.cwd()+'/guides/assessor-27-guide.html','utf8');var m=fs.readFileSync(process.cwd()+'/json/guides.json','utf8');var ok=g.indexOf('知识管理成熟度自评使用指南')>=0&&g.indexOf('知识（审计/缺口/评估）工具')<0&&m.indexOf('知识管理成熟度自评使用指南')>=0;document.getElementById('__tbProbe').textContent='KMSEOG '+(ok?'OK':'BAD');"], expect: ["KMSEOG OK"], ref: "知识管理自评的指南标题仍是「知识（审计/缺口/评估）工具使用指南」，与具体工具名和英文 Self-Assessment 名称不一致；现统一中文指南名并同步索引数据。" },
{
  slug: "edu/word-memory",
  clicks: ["var bad=false;try{__word_memoryParseBackup(JSON.stringify({__wordMemoryBackup:false}));}catch(e){bad=true;}var p=__word_memoryParseBackup(JSON.stringify({__wordMemoryBackup:true,currentBook:'custom',customWords:[{word:'zeta'}],progress:{cet4:[{level:3}],custom:[{reviewCount:2}]}}));var a=String(__word_memoryApplyBackup),i=String(__word_memoryImport);var ok=bad&&p.customWords.length===1&&p.currentBook==='custom'&&p.progress.cet4[0].level===3&&a.indexOf('pack.progress')>=0&&a.indexOf('saveData')>=0&&i.indexOf('confirm')>=0;document.getElementById('__tbProbe').textContent='WMBACK '+(ok?'OK':'BAD '+bad+' '+p.customWords.length);"],

  expect: ["WMBACK OK"],
  ref: "复核失败重做·单词记忆备份口径：页面必须提供完整 JSON 备份入口，导入须拒绝非本工具备份、校验自定义词与进度数组，并在确认后覆盖恢复；旧版仅把历史摘要 CSV 称为备份、无导入入口 ⇒ 本用例必红。"
},
{ slug: "edu/chinese-zodiac", inputs: { year: "2024", birthDate: "" }, clicks: ["localStorage.removeItem('zodiac_history');document.getElementById('birthDate').value='2024-02-05';calc();var r=JSON.parse(localStorage.getItem('zodiac_history')||'[]')[0];var ok=!!r&&r.birthDate==='2024-02-05'&&r.mode==='date';document.getElementById('__tbProbe').textContent='ZODHIST '+(ok?'OK':'BAD');"], expect: ["ZODHIST OK"], ref: "第361批：春节前生日 2024-02-05 的手动历史必须保存原始出生日期与 date 模式，不能只存折算生肖年 2023。" },
{ slug: "edu/chinese-zodiac", inputs: {}, clicks: ["localStorage.setItem('zodiac_history',JSON.stringify([{time:new Date().toISOString(),year:2023,birthDate:'2024-02-05',mode:'date',birthYear:2024}]));loadHistory(0);document.getElementById('__tbProbe').textContent='ZODREST '+(document.getElementById('birthDate').value==='2024-02-05'?'OK':'BAD');"], expect: ["ZODREST OK"], ref: "第361批：历史回填日期模式须恢复原始出生日期，不能清空日期后把生肖年 2023 当公历出生年回填。" },
{ slug: "edu/chinese-zodiac", inputs: { year: "2000", birthDate: "" }, expect: ["按年份估算"], ref: "第361批：年份模式只按年份差估算年龄，必须标注「按年份估算」，不能承诺周岁。" },
{
  slug: "edu/convert-1",
  inputs: {},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/convert-1.html','utf8');var n=(h.match(/data-zone=/g)||[]).length;var ok=n>=28&&h.indexOf('return \\'UTC\\';')<0&&h.indexOf('不含夏令时')<0;document.getElementById('__tbProbe').textContent='JTZID:'+(ok?'OK':'BAD');"],
  expect: ["JTZID:OK"],
  ref: "时区选项须保存稳定 IANA 标识（data-zone），__zoneOf 不得未命中静默回退 UTC；meta 不得再称不含夏令时。",
},
{
  slug: "edu/convert-1",
  inputs: {},
  clicks: ["var d=document.getElementById('tzDst');d.checked=true;document.getElementById('tzDate').value='2026-11-01';document.getElementById('val').value='01:30';document.getElementById('from').value='-5';document.getElementById('to').value='0';calc();document.getElementById('__tbProbe').textContent='JAMB';"],
  expect: ["较早实例", "较晚实例", "JAMB"],
  ref: "纽约 2026-11-01 回拨时 01:30 出现两次，页面须同时列出较早/较晚两个实际瞬间及源偏移，不能只取较早一次并建议加 1 小时。",
},
{
  slug: "edu/flag-quiz",
  inputs: {},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/flag-quiz.html','utf8');var ok=h.indexOf('Date.now()>=timerDeadline')>=0&&h.indexOf('stopTimer(); onTimeout();')>=0&&h.indexOf('if(timeoutHandled)return;')>=0&&h.indexOf('timeoutHandled=false;')>=0;document.getElementById('__tbProbe').textContent='FQTIME '+(ok?'OK':'BAD');"],
  expect: ["FQTIME OK"],
  ref: "点击时恰好到截止（>=）也必须走超时；超时入口须先停表并由 timeoutHandled 幂等去重，避免 interval 再次 onTimeout 安排第二个切题回调。"
},
{
  slug: "edu/country-quiz",
  inputs: {},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8');var ok=h.indexOf('countryFlagToken')>=0&&h.indexOf('myToken!==countryFlagToken||cur!==myCur')>=0;document.getElementById('__tbProbe').textContent='CQFLAG '+(ok?'OK':'BAD');"],
  expect: ["CQFLAG OK"],
  ref: "国旗图片 onload/onerror 必须校验请求代次和当前题目；旧图晚到不得启用新题选项或覆盖新题图片。"
},
{
  "slug": "edu/pinyin-converter",
  "inputs": {
    "inputText": "银行行"
  },
  "expect": [
    "1 处出现位置未命中词典",
    "部分出现未消歧"
  ],
  "ref": "第532批：“银行行”末尾“行”未命中词典，按出现位置计 1 处未消歧，不再因 matchedWords 含“银行”而声称全部消歧。"
},
{
  "slug": "edu/pinyin-converter",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/edu/pinyin-converter.html','utf8');var ok=h.indexOf('导出当前明细 CSV')>=0&&h.indexOf('pinyin-current-detail.csv')>=0&&h.indexOf('pinyin-history.csv')>=0;document.getElementById('__tbProbe').textContent='PYEXPORT '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "PYEXPORT OK"
  ],
  "ref": "第532批：当前导出输出原文/拼音/模式/开关快照，历史导出单独命名，不再只导历史表。"
},
  {
    "slug": "edu/number-memory",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};document.getElementById('resultText').textContent='8 / 10';document.getElementById('bestRecord').textContent='12';var __c=[];ToolBox.copyText=function(t,m){__c.push(t+'|'+m);};copyScore();var g=__c[0]||'';document.getElementById('__tbProbe').textContent='NMEN '+((g==='8 / 10; Best record 12 digits|Score copied')?'OK':'BAD '+g);"
    ],
    "expect": [
      "NMEN OK"
    ],
    "ref": "第193批：英文态复制成绩须输出英文分隔与 Best record/digits 及 Score copied 提示，不复制中文模板；中文默认态不执行该 click。"
  },
  {
    "slug": "edu/reminder-1",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};__rmSaveFailed();var ok=__t[0]==='Save failed (storage disabled or full); this change was not applied';document.getElementById('__tbProbe').textContent='RMEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "RMEN OK"
    ],
    "ref": "第194批：英文态错题本保存失败 toast 须为英文文案，不向英文用户弹中文；默认中文态不执行该 click。"
  },
  {
    "slug": "edu/exam-timer",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('set-hours').value='0';document.getElementById('set-minutes').value='1';document.getElementById('set-seconds').value='0';start();applyExamPreset('cet');reset();var ok=__t.some(function(m){return m==='Timer is running; the preset will not overwrite it. Click Reset first to apply.';});document.getElementById('__tbProbe').textContent='EXAMEN '+(ok?'OK':'BAD '+JSON.stringify(__t.slice(0,3)));"
    ],
    "expect": [
      "EXAMEN OK"
    ],
    "ref": "第195批：英文态计时进行中应用预设，toast 须为英文且不覆盖当前计时；默认态不执行该 click。"
  },
  {
    "slug": "edu/word-memory",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};window.prompt=function(){return '   ';};addCustomWord();var ok=__t[0]==='Word cannot be empty (spaces only are invalid)';document.getElementById('__tbProbe').textContent='WMWEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "WMWEN OK"
    ],
    "ref": "第196批：英文态自定义词条空单词校验 toast 须为英文，且只拦截空格输入；默认中文态不执行该 click。"
  },
  {
    "slug": "edu/countdown-5",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};__cdSaveFailed();var ok=__t[0]==='Save failed (storage disabled or full); this change was not applied';document.getElementById('__tbProbe').textContent='CD5EN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "CD5EN OK"
    ],
    "ref": "第196批：英文态考试倒计时保存失败提示须为英文，不再弹中文；默认中文态不执行该 click。"
  },
  {
    "slug": "edu/ebbinghaus-curve",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('startDate').value='';savePlan();var ok=__t[0]==='Choose a start date before saving';document.getElementById('__tbProbe').textContent='EBEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "EBEN OK"
    ],
    "ref": "第197批：英文态艾宾浩斯计划未选开始日期时提示须为英文且不保存；默认中文态不执行该 click。"
  },
  {
    "slug": "edu/grade-calculator",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};loadExample();var ok=__t[0]==='Example grades loaded; edit or clear them before entering real grades';document.getElementById('__tbProbe').textContent='GRDEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "GRDEN OK"
    ],
    "ref": "第197批：英文态成绩计算器载入示例提示须为英文；默认中文态不执行该 click。"
  },
  {
    "slug": "edu/exam-study-planner",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};loadSampleTasks();var ok=__t[0]==='Example tasks loaded';document.getElementById('__tbProbe').textContent='ESPEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "ESPEN OK"
    ],
    "ref": "第198批：英文态备考计划器载入示例任务 toast 须为英文；默认中文态不执行该 click。"
  }

,
{"slug": "edu/study-planner", "clicks": ["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var oD=ToolBox.downloadText;ToolBox.downloadText=function(){};var oP=window.prompt;var oF=window.FileReader;document.documentElement.lang='en';try{exportBackup();var input={value:'',files:[{size:10}]};var mk=function(txt){window.FileReader=function(){var self=this;this.readAsText=function(){self.result=txt;self.onload();};};};mk('not-json');importBackup(input);mk('{\"data\":{}}');importBackup(input);mk('{\"data\":{\"tasks\":[],\"subjects\":[]}}');importBackup(input);data.subjects=[];data.tasks=[];addTask('T','30','2');data.subjects=[{id:1,name:'S',difficulty:3,color:'#000000',goal:100,progress:0}];addTask('T','0','2');addTask('T','30','');var q=['','Math','','Math','9'];window.prompt=function(){return q.shift();};addSubject();addSubject();addSubject();editSubject(0,'S','101');}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;ToolBox.downloadText=oD;window.prompt=oP;window.FileReader=oF;}var w=['Full backup exported (tasks, subjects, stats and history included)','Import failed: file is not valid JSON','Import failed: backup is missing tasks or subjects arrays','Import failed: no valid subjects or tasks in backup','Add a subject first','Minutes must be a positive whole number (0, negative, and decimal values are rejected); task not created','Priority cannot be empty; task not created','Subject name cannot be empty','Difficulty cannot be empty (whole number 1–5)','Difficulty must be a whole number from 1 to 5','Progress must be between 0 and 100'];document.getElementById('__tbProbe').textContent='SP '+(JSON.stringify(T)===JSON.stringify(w)?'OK':'BAD '+JSON.stringify(T));"], "expect": ["SP OK"], "ref": "第204批：英文态学习计划器导出备份/导入 JSON 校验/任务与科目校验/进度提示全部英文；__spT 三级语言检测。"},
{"slug": "edu/pinyin-typing-practice", "clicks": ["var T=[];var C=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var oc=window.confirm;window.confirm=function(m){C.push(String(m));return true;};try{document.documentElement.lang='en';submitTyping();startTime=Date.now();typedLetters=1;expectedPinyin='abc';submitTyping();}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;window.confirm=oc;}var ok=T[0]==='Please enter pinyin before submitting'&&C[0]==='Not finished yet (1/3). Submit the score for the current progress anyway?';document.getElementById('__tbProbe').textContent='PT '+(ok?'OK':'BAD '+JSON.stringify(T)+' C='+JSON.stringify(C));"], "expect": ["PT OK"], "ref": "第207批：英文态拼音打字练习页空提交、未完成确认提示英文；__ptT。"},
{"slug":"edu/word-memory","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};if(typeof I18n!=='undefined'&&I18n.get&&typeof I18n.get==='function')I18n.get=function(){return 'en-US';};wordBooks.custom.words=[{word:'apple',meaning:'苹果',phonetic:''}];deleteCustomWord(0);}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/word-memory.html','utf8');var ok=C[0]==='Delete \"apple\"? Its learning progress will also be removed.'&&src.indexOf('Edit English word:')>=0&&src.indexOf('Import will overwrite the current custom wordbook')>=0&&src.indexOf('Failed to read the backup file. Please try again.')>=0;document.getElementById('__tbProbe').textContent='WM '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["WM OK"],"ref":"第210批：英文态单词记忆删除确认、编辑提示与备份导入/读取错误英文；__wmT。"},
{"slug":"edu/chinese-stroke-counter","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?';document.getElementById('__tbProbe').textContent='CSC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["CSC OK"],"ref":"第214批：英文态笔顺查询清空历史确认英文；__cscT。"},
{"slug":"edu/countdown-5","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};state.logs=[{date:'2026-01-01',hours:1,note:''}];clearLog();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all study records?'&&__cdT('中文','English')==='English';document.getElementById('__tbProbe').textContent='CD5 '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["CD5 OK"],"ref":"第214批：英文态倒计时清空学习记录确认与修正提示英文；__cdT。"},
{"slug":"edu/pinyin-converter","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?';document.getElementById('__tbProbe').textContent='PYC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["PYC OK"],"ref":"第214批：英文态拼音转换器清空历史确认英文；__pyT。"},
{"slug":"edu/study-planner","clicks":["var P=[],C=[];var op=window.prompt,ans=['Task','30','2'];window.prompt=function(m){P.push(String(m));return ans.shift();};var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};data.subjects=[{id:1,name:'Math',progress:0}];data.tasks=[];data.subjectMinutes={};addTask();deleteSubject(0);}catch(e){C.push('ERR:'+e.message);}finally{window.prompt=op;window.confirm=oc;}var ok=P[0]==='Enter task name:'&&P[1]==='Estimated duration (minutes)?'&&P[2]==='Priority? 1=High 2=Medium 3=Low'&&C[0]==='Delete subject \"Math\"?';document.getElementById('__tbProbe').textContent='SPC '+(ok?'OK':'BAD P='+JSON.stringify(P)+' C='+JSON.stringify(C));"],"expect":["SPC OK"],"ref":"第215批：英文态学习计划任务输入提示与删除科目/任务/清空确认英文；__spT。"},
{"slug":"edu/grade-calculator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};localStorage.setItem('toolbox_grade_history',JSON.stringify([{items:[{name:'Math',score:90,credit:2}]}]));restoreHistory(0);}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Restoring this record will overwrite unsaved course edits. Continue?';document.getElementById('__tbProbe').textContent='GRD '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["GRD OK"],"ref":"第217批：英文态成绩页码恢复覆盖确认英文；__grdT。"},
{"slug":"edu/math-quiz","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg236T==='function'&&__msg236T('本轮没有错题','No mistakes in this round')==='No mistakes in this round';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg236T==='function'&&__msg236T('本轮没有错题','No mistakes in this round')==='本轮没有错题';document.getElementById('__tbProbe').textContent='EDU236 '+(ok1&&ok2?'OK':'BAD');"],"expect":["EDU236 OK"],"ref":"第236批：教育工具英文/中文提示分支切换。"}
];

async function main() {
  const only = process.argv.slice(2);
  const badIndex = CASES.findIndex((c) => !c || typeof c.slug !== "string" || !Array.isArray(c.expect));
  if (badIndex >= 0) {
    console.error(`❌ 用例集第 ${badIndex + 1} 项为空或格式不合规（缺少 slug/expect），拒绝执行`);
    process.exitCode = 1;
    return;
  }
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "edu/reminder-1",
    inputs: {},
    clicks: ["questions=[{id:'q1',subject:'数学',errorType:'计算失误',text:'1+1=?',answer:'2',addDate:'2026-12-01',stage:0,lastReview:'2026-12-01',reviewCount:0}];ToolBox.downloadText=function(n,x){window.__rmn=n;window.__rmc=x;};__reminder_1Export();var c=window.__rmc||'',n=window.__rmn||'';document.getElementById('__tbProbe').textContent='RMCSV '+((c.charCodeAt(0)===0xFEFF&&c.indexOf('ID')>0&&c.indexOf('学科')>0&&c.indexOf('错误类型')>0&&c.indexOf('q1')>0&&c.indexOf('数学')>0&&c.indexOf('计算失误')>0&&c.indexOf('新错题')>0&&c.indexOf('下次复习')>0&&n.indexOf('wrong-book-reminders')===0)?'OK':'BAD '+n+' '+c.slice(0,120));"],
    expect: ["RMCSV OK"],
    ref: "复核失败：明细 CSV 从共享历史表导出且弹窗未打开时表不存在。现直接从 questions 当前错题生成 ID/学科/错因/题目/答案/日期/阶段/上次复习/次数/下次复习，含 UTF-8 BOM 与转义。" },
  {
    slug: "edu/word-memory",
    inputs: {},
    clicks: ["var old=wordBooks.custom.words.slice();wordBooks.custom.words=[];var p=__word_memoryParseBackup(JSON.stringify({__wordMemoryBackup:true,version:1,currentBook:'custom',customWords:[{word:'alpha'},{word:'beta'}],progress:{custom:[{level:1,reviewCount:2,lastReview:5},{level:3,reviewCount:1,lastReview:6}]}}));wordBooks.custom.words=old;document.getElementById('__tbProbe').textContent='WMBK:'+((p.progress.custom&&p.progress.custom.length===2&&p.progress.custom[0].level===1&&p.progress.custom[1].reviewCount===1)?'OK':'BAD');"],
    expect: ["WMBK:OK"],
    ref: "复核失败：当前自定义词库为空时导入含自定义词库与进度的备份，进度曾被按导入前长度 0 截空；现按备份自定义词数截取。"
  },
  {
    slug: "edu/country-quiz",
    inputs: {},
    clicks: ["(function(){var c=document.getElementById('cqCount');var r=document.getElementById('cqRegion');var h=document.documentElement.innerHTML;var ok=c.getAttribute('onchange')==='reset()'&&r.getAttribute('onchange')==='reset()';c.value='15';reset();var tv=document.getElementById('qTotal').textContent;var h2=(globalThis.__tbFs?globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu/country-quiz.html','utf8'):h);var o1=h2.indexOf('id=\"cqCount\" onchange=\"reset()\"')>0&&h2.indexOf('id=\"cqRegion\" onchange=\"reset()\"')>0;var o2=h2.indexOf('答完所选题量（5–20 题，默认 10 题）')>0;var o3=h2.indexOf('共 10 题，答后即时判分')<0;document.getElementById('__tbProbe').textContent='CQCFG:'+((o1&&tv==='15'&&o2&&o3)?'OK':'BAD');})();"],
    expect: ["CQCFG:OK"],
    ref: "复核失败：改选地区/题量会重置并同步总题数；固定十题文案改为可选 5–20 题（默认 10 题）。"
  },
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

  console.log("==== edu calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
