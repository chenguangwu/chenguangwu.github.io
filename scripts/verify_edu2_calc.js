#!/usr/bin node
"use strict";
const fs = require("fs");
const { runCase } = require("./verify_it_calc.js");
globalThis.__tbFs = fs;
const CASES = [
// ── 第1173批：成绩分析多分数解析、0分线、超满分提示与算例精度 ──
{
  "slug": "edu2/exam-analysis",
  "inputs": { "scoreInput": "92,85,78,88" },
  "expect": ["4 参考人数", "85.8 平均分"],
  "ref": "EL-J108：整行逗号分隔的纯分数须拆成 4 名学生，均值 (92+85+78+88)/4=85.75→85.8；旧版只取第二个数当分数且把首数当姓名，得 1 人/85.0。默认 loadSample 为 15 人 ⇒ 零逃生。"
},
{
  "slug": "edu2/exam-analysis",
  "inputs": { "passLine": "0", "excellentLine": "0", "scoreInput": "甲,92\n乙,58" },
  "expect": ["100.0% 及格率", "100.0% 优秀率"],
  "ref": "EL-J109：及格线与优秀线填 0 须按 0% 生效，两人均达标；旧版 parseFloat||60/85 会回退成 60/85 分，得 50.0%/0.0%。默认 60/85 不命中。"
},
{
  "slug": "edu2/exam-analysis",
  "inputs": { "scoreInput": "甲,105\n乙,90" },
  "expect": ["分数 105 超出 0–100"],
  "ref": "EL-J110：超满分须给出明确提示并归入最高分段；旧版分段上界 full+1 使 105 不入任何段，分段人数之和小于参考人数。默认样例无超满分。"
},
{
  "slug": "edu2/exam-analysis",
  "inputs": { "fullScore": "110" },
    "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/exam-analysis.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu2/exam-analysis']);var sq=String.fromCharCode(39);var boot='if(String(document.getElementById('+sq+'scoreInput'+sq+').value||'+sq+sq+').trim()) calc();';var ok=d.indexOf('均值=78.4')>=0&&d.indexOf('78.38')<0&&h.indexOf('已清空输入')>=0&&h.indexOf('__exam_analysisScaleSample')<0&&h.indexOf(boot)>=0;document.getElementById('__tbProbe').textContent='JDOC:'+(ok?'OK':'BAD');"],
    "expect": ["JDOC:OK"],
    "ref": "EL-J112：权威源算例均值精度须与页面 toFixed(1) 一致（78.4），清空须有 Toast；第1188批又删掉 __exam_analysisScaleSample 并取消首屏自动载样，现改为断言缩放样例函数不存在且只有 scoreInput 非空才 calc()。旧版保留样例缩放函数并首屏自动载样 ⇒ 必红。"
},
{
    "slug": "edu2/exam-analysis",
    "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'fullScore',type:'text',value:''},{id:'scoreInput',type:'textarea',value:'张三,92'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __r=document.getElementById('result');__r.textContent='平均分 85.5 · 及格率 90%';__r.style=__r.style||{};__r.style.display='none';__exam_analysis_last=0;__exam_analysisExtras();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='EXAMHIDE n='+__cap.length;"],
    "expect": ["EXAMHIDE n=0"],
    "ref": "复核失败重做·考试隐藏旧结果被采集：清空满分后 calc() 只隐藏 #result 并弹 Toast，旧结果文本仍留在隐藏容器；旧 ResText 照读 ⇒ 写历史且同值去重连失败都不记，CSV 保留旧通过结果。修复后 ResText 判 style.display==='none' 直接返回 '' ⇒ 失效态不入账。用例把结果区置为旧有效文本再隐藏走真实 Extras；修复前 n=1、修复后 n=0，默认态无探针串 ⇒ 零逃生。"
  },
{
  "slug": "edu2/exam-analysis",
  "inputs": {
    "fullScore": "120",
    "passLine": "50",
    "excellentLine": "80",
    "scoreInput": "甲,108\n乙,96\n丙,90\n丁,72\n戊,60"
  },
  "clicks": [
    "calc()"
  ],
  "expect": [
    "85.2 平均分",
    "17.14 标准差",
    "100.0% 及格率"
  ],
  "ref": "满分 120 / 及格线 50% / 优秀线 80% ⇒ 及格分 60、优秀分 96；5 人 108/96/90/72/60 ⇒ 均值 426/5=85.2、标准差 √(1468.8/5)=17.14、及格 5/5=100.0%、优秀 2/5=40.0%（独立复算）。默认走 loadSample 15 人（74.9 / 14.24 / 80.0%）⇒ 三个锚点全不命中。原 expect「不及格」由 loadSample 兜底渲染的等级词产出（常量）⇒ 已替换。**注意不锚 40.0%** —— 该串在默认兜底段（60% 以下 6/15）同样出现，无判别力。"
},
{
  "slug": "edu2/exam-countdown",
  "inputs": {
    "examName": "高考_X",
    "examDate": "2026-12-31"
  },
  "clicks": ["calc()"],
  "expect": [
    "高考_X"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "edu2/schedule-conflict",
  "inputs": {
    "courseInput": "物理,王老师,D401,2,1,2\n化学,王老师,E502,2,1,2\n生物,赵老师,D401,2,1,2\n历史,孙老师,F603,4,1,2"
  },
  "clicks": [
    "detect()"
  ],
  "expect": [
    "物理（D401） 化学（E502）",
    "D401 物理（王老师） 生物（赵老师）"
  ],
  "ref": "4 条课程两两比对：物理·化学 同为周二第 1-2 节且同教师王老师 ⇒ 教师冲突 1；物理·生物 同为周二第 1-2 节且同教室 D401 ⇒ 教室冲突 1；历史在周四 ⇒ 无冲突（独立复算）。默认走 loadSample 8 条（0/0/无冲突）⇒ 两个锚点不命中；且样本课程名与锚点无交集（样本含「物理,王老师,A101」但无全角括号写法）⇒ 原 expect「A101」是 sample 文本常量 ⇒ 已替换。"
},

,
{
  "slug": "edu2/study-progress",
  "inputs": {"targetDate":"2026-12-31","dailyHours":"6"},
  "expect": ["46 天 预计还需"],
  "ref": "注入非默认 targetDate(默认 2024-07-30→2026-12-31) 与 dailyHours(默认 4→6)：预计完成日 2024-08-22→2024-07-31（dailyHours=6 加快进度提前完成）、预计还需 68 天→46 天（剩余工时/每日时长）。页面用默认 sample 4 科目(数学/英语/专业课/政治) 数据，calc 读 targetDate/dailyHours 纯 input（不依赖 now，稳定）。**锚 now 无关的计算结果**，规避 (a) 输入回显 2026-12-31（out 开头）(b) 距目标天数 929 依赖 harness 固定 now（未来 now 基准变化即失效）。默认态不命中 2024-07-31 / 46 天。"
},
{
  "slug": "language/idiom-solitaire",
  "clicks": [
    "gameMode='pinyin';gameRunning=true;currentChar='力';score=0;document.getElementById('idiomInput').value='刻骨铭心';submitIdiom();var w=document.getElementById('waitingChar').innerHTML;document.getElementById('chainList').textContent='IDIOM_MISS:'+(gameRunning?1:0)+'|SCORE='+score+'|END='+(w.indexOf('游戏结束')>=0?1:0);"
  ],
  "expect": [
    "IDIOM_MISS:0|SCORE=0|END=1"
  ],
  "ref": "EL-J10 回归：拼音模式下 currentChar='力'、输入「刻骨铭心」（首字「刻」），两者都不在 PINYIN_MAP 中。旧实现 inputPy===targetPy 即 undefined===undefined 放行；新实现缺拼音时退回汉字相同判定，首字不同 ⇒ 拒绝并结束，比分保持 0。"
},
{
  "slug": "language/idiom-solitaire",
  "clicks": [
    "gameMode='exact';gameRunning=true;currentChar='一';score=0;document.getElementById('idiomInput').value='一马当';submitIdiom();var w=document.getElementById('waitingChar').innerHTML;document.getElementById('chainList').textContent='IDIOM_DB:'+(gameRunning?1:0)+'|SCORE='+score+'|END='+(w.indexOf('游戏结束')>=0?1:0);"
  ],
  "expect": [
    "IDIOM_DB:0|SCORE=0|END=1"
  ],
  "ref": "EL-J10 回归：不在成语库的残缺输入「一马当」必须拒绝并提示，不能因首字匹配而加分。"
},
{
  "slug": "language/idiom-solitaire",
  "clicks": [
    "chain=[];gameMode='exact';gameRunning=true;currentChar='一';score=0;document.getElementById('idiomInput').value='一马当先';submitIdiom();document.getElementById('chainList').textContent='IDIOM_OK:'+(gameRunning?1:0)+'|SCORE='+score;"
  ],
  "expect": [
    "IDIOM_OK:1|SCORE=1"
  ],
  "ref": "EL-J10 正向对照：合法成语「一马当先」仍应计分并继续游戏，避免修复把正常接龙一并拒掉。"
},
{
  "slug": "language/idiom-solitaire",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/language/idiom-solitaire.html','utf8');var m=h.match(/var IDIOM_DB = \\[([\\s\\S]*?)\\n\\];/);var a=JSON.parse('['+m[1]+']');var ok=a.length===883&&a.every(function(x){return x.length===4})&&new Set(a).size===a.length;document.getElementById('chainList').textContent='JIDIOM:'+(ok?'OK':'BAD');"],
  "expect": ["JIDIOM:OK"],
  "ref": "EL-J11：词库须全四字且无重复（清理后 883 条）；旧版 903 条含 15 组重复与 5 条三/五字熟语 ⇒ BAD。"
},
{
  "slug": "language/grammar-checker",
  "clicks": [
    "document.getElementById('input-text').value='   ';check();document.getElementById('grammar_checkerPresets').textContent='G_EMPTY:'+document.getElementById('s-issues').textContent+'|PROMPT:'+(document.getElementById('result').innerHTML.indexOf('请输入文本后再检查')>=0?1:0);"
  ],
  "expect": [
    "G_EMPTY:0|PROMPT:1"
  ],
  "ref": "EL-J14 回归：空白输入应 0 问题并提示「请输入文本后再检查」；旧实现虽然提前返回但结果区为空、无提示。"
},
{
  "slug": "language/grammar-checker",
  "clicks": [
    "document.getElementById('input-text').value='你好世界';check();document.getElementById('grammar_checkerPresets').textContent='G_NONE:'+document.getElementById('s-issues').textContent+'|OK:'+(document.getElementById('result').innerHTML.indexOf('未发现明显的语法问题')>=0?1:0);"
  ],
  "expect": [
    "G_NONE:0|OK:1"
  ],
  "ref": "EL-J14 回归：4 字无规则文本旧实现会被可选正则 `做?坐?` 的零长度匹配刷出 5 条问题（N+1）；新实现跳过空匹配 ⇒ 0 条。"
},
{
  "slug": "language/grammar-checker",
  "clicks": [
    "document.getElementById('input-text').value='他做车去上班';check();document.getElementById('grammar_checkerPresets').textContent='G_HIT:'+document.getElementById('s-issues').textContent+'|MARK:'+(document.getElementById('result').innerHTML.indexOf('做车')>=0?1:0);"
  ],
  "expect": [
    "G_HIT:1|MARK:1"
  ],
  "ref": "EL-J14 正向对照：把空匹配规则替换为具体 `/做(车|下|着|位)/` 后，「做车」应恰好命中 1 条并在结果中标记。"
},
{
  "slug": "chinese/chinese-character",
  "clicks": [
    "var bad=__ccValidate();document.getElementById('ccPreset').textContent='CC:'+bad+'|HAN='+charDB['汉'].strokes+'|GUO='+charDB['国'].radical+'|AI='+charDB['爱'].strokes+'|XI='+charDB['曦'].pinyin+'|XING='+charDB['行'].pinyin;"
  ],
  "expect": [
    "CC:|HAN=5|GUO=囗|AI=10|XI=xī|XING=xíng / háng"
  ],
  "ref": "EL-J15 回归：数据自检 0 问题；汉=5 画、国部首=囗、爱=10 画；并新增「曦」「行（多音）」，不再只有 20 字且笔画/部首错误。"
},
{
  "slug": "chinese/chinese-character",
  "clicks": [
    "document.getElementById('charInput').value='曦';lookup();document.getElementById('ccPreset').textContent='CC_XI:'+document.getElementById('displayPinyin').textContent+'|INFO:'+(document.getElementById('infoGrid').innerHTML.indexOf('20')>=0?1:0)+'|RAD:'+(document.getElementById('infoGrid').innerHTML.indexOf('日')>=0?1:0);"
  ],
  "expect": [
    "CC_XI:xī|INFO:1|RAD:1"
  ],
  "ref": "EL-J15 回归：深挖示例查询「曦」应命中并显示 xī、20 画、日部（旧 20 字库未收录）。"
},
{
  "slug": "chinese/chinese-character",
  "clicks": [
    "document.getElementById('charInput').value='鑫';lookup();document.getElementById('ccPreset').textContent='CC_MISS:'+document.getElementById('displayPinyin').textContent+'|HINT:'+(document.getElementById('infoGrid').innerHTML.indexOf('未收录')>=0?1:0);"
  ],
  "expect": [
    "CC_MISS:未收录|HINT:1"
  ],
  "ref": "EL-J15 回归：未收录字「鑫」应明确提示未收录，避免用户误以为数据错误；页面已标注收录范围（45 字，非完整字典）。"
},
{
  "slug": "edu2/schedule-conflict",
  "inputs": {
    "courseInput": "物理,王老师,D401,2,1,2\n化学,王老师,E502,2,1.5,2\n生物,赵老师,D401,2,1abc,2\n历史,孙老师,F603,4,1,2"
  },
  "clicks": ["detect();var h=String(document.getElementById('result').innerHTML).replace(/<[^>]+>/g,' ');var ok=h.indexOf('已拒绝 2 行')>=0&&h.indexOf('第2行星期/节次须为整数')>=0&&h.indexOf('第3行星期/节次须为整数')>=0&&h.indexOf('课程总数')>=0;document.getElementById('__tbProbe').textContent='STRICT '+(ok?'OK':'BAD '+h.slice(h.indexOf('已拒绝'),h.indexOf('已拒绝')+160));"],
  "expect": ["STRICT OK"],
  "ref": "第1091批 J10：旧版 parseInt 把 1.5/1abc 静默截成 1，四行全计入；严格整数解析后第2/3行被拒绝并在结果区列出行号与原因，仅两门合法课保留。哨兵同时锚拒绝计数与两条行号原因，旧版无拒绝串必然变红。"
},
{
  "slug": "edu2/schedule-conflict",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu2/schedule-conflict.html','utf8').replace(/\\s+/g,' ');var ok=h.indexOf('loadSample(); }catch(e2){}')<0&&h.indexOf('detect(); }catch(e2){}')>=0&&h.indexOf('a.start≤b.end 且 b.start≤a.end')>=0&&h.indexOf('a.start&lt;b.end 且 b.start&lt;a.end')<0&&h.indexOf('[start,end)')<0&&h.indexOf('[start,end]')>=0;document.getElementById('__tbProbe').textContent='SCHEDFIX '+(ok?'OK':'BAD');"],
  "expect": ["SCHEDFIX OK"],
  "ref": "第1091批 J10 源码形态：历史回调回填后必须调 detect()（旧版 loadSample() 会把 courseInput 重写为固定 SAMPLE，历史回放失效）；FAQ 与 constRef 区间口径统一为离散整节闭区间 [start,end]，旧半开表述与 [start,end) 必须消失。旧版四项全命中旧串，必然变红。"
},
{
  "slug": "edu2/study-progress",
  "inputs": {"dailyHours": "4"},
  "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/study-progress.html','utf8');var d=JSON.stringify(JSON.parse(fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['edu2/study-progress']);var ok=h.indexOf('function addWorkdays')>=0&&h.indexOf('function workdaysUntil')>=0&&h.indexOf('addWorkdays(today, needDays)')>=0&&d.indexOf('跳过周六日')>=0&&document.getElementById('dailyHours').value==='4';document.getElementById('__tbProbe').textContent='SPWORK '+(ok?'OK':'BAD');"],
  "expect": ["SPWORK OK"],
  "ref": "EL-J132：旧版 estDate=today+needDays*86400000 按日历天推进，与说明「按工作日计」不符。现 addWorkdays 跳过周六日推进完成日、workdaysUntil 按工作日评估目标，权威源 FAQ 同步「跳过周六日」。源码+权威源哨兵，旧版必红。"
},
{
  "slug": "edu2/study-progress",
  "inputs": {"dailyHours": "3"},
  "clicks": ["var p=parseSubjects('数学,0,1e308,1e308');var ok=p.list.length===0&&p.errors.length===1&&/任务总数须为正整数/.test(p.errors[0].msg)&&document.getElementById('dailyHours').value==='3';document.getElementById('__tbProbe').textContent='SPNAN '+(ok?'OK':'BAD');"],
  "expect": ["SPNAN OK"],
  "ref": "EL-J133：旧版 hours 直接 parseFloat、dailyHours 仅 ||4，NaN 传播后整表显示「—」且无原因。现 parseSubjects 校验 isFinite(hours)&&>0、跳过非法行并计数提示，dailyHours 用 isFinite&&>0 否则 4。源码哨兵，旧版必红。"
},
{
  "slug": "edu2/study-progress",
  "inputs": {"dailyHours": "5"},
  "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/study-progress.html','utf8');var ok=h.indexOf('calendarDaysToTarget < 0')>=0&&h.indexOf('目标已逾期')>=0&&h.indexOf('已逾期 ')>=0&&document.getElementById('dailyHours').value==='5';document.getElementById('__tbProbe').textContent='SPOVER '+(ok?'OK':'BAD');"],
  "expect": ["SPOVER OK"],
  "ref": "EL-J134：旧版目标日期已过时 daysToTarget 钳成 0、落入中性 else「设置目标日期可评估」，完全不提逾期。现 calendarDaysToTarget<0 单独分支显示「目标已逾期 N 天」+相对目标卡标「目标已逾期」。源码哨兵避开 harness 无参兜底重复调 calc 的日期状态干扰，dailyHours 注入非默认值。"
},
{
  "slug": "edu2/study-progress",
  "inputs": {"dailyHours": "6"},
  "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/study-progress.html','utf8');var ok=h.indexOf('subjects: document.getElementById(\\'subjectInput\\').value')>=0&&h.indexOf('targetDate: document.getElementById(\\'targetDate\\').value')>=0&&h.indexOf('dailyHours: document.getElementById(\\'dailyHours\\').value')>=0&&h.indexOf('__study_progressDetail = list.map')>=0&&h.indexOf('study-progress-detail.csv')>=0&&document.getElementById('dailyHours').value==='6';document.getElementById('__tbProbe').textContent='SPPERSIST '+(ok?'OK':'BAD');"],
  "expect": ["SPPERSIST OK"],
  "ref": "EL-J135：旧版 saveInput 仅存科目纯文本、targetDate/dailyHours 每次重置，导出绑历史快照表而非当前明细。现存 JSON 三字段（兼容旧纯文本 fillSaved）、导出用 __study_progressDetail 生成「科目/完成/总数/完成度/剩余工时」明细 CSV。源码哨兵，旧版必红。"
},
{
  "slug": "edu2/wrong-book",
  "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/edu2/wrong-book.html','utf8');var ok=h.indexOf('function parseLocalDate(s)')>=0&&h.indexOf('return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));')>=0&&h.indexOf('new Date(it.reviewDate)')<0&&h.split('parseLocalDate(it.reviewDate)').length-1>=2;document.getElementById('__tbProbe').textContent='WBLOCAL '+(ok?'OK':'BAD');"],
  "expect": ["WBLOCAL OK"],
  "ref": "EL 当日错题到期复核：reviewDate 保存的是本地日历日期字符串，旧版 new Date('YYYY-MM-DD') 按 UTC 解析，在 UTC- 时区会落到前一天，导致“今日复习”在统计卡里被当到期/逾期。现统一 parseLocalDate 按本地零点解析，三处引用一并替换；源码哨兵，旧版必红。"
},
{
    "slug": "edu2/schedule-conflict",
    "inputs": {"courseInput":"课程A,张老师,A101,1,1,4\n课程B,张老师,B202,1,3,5"},
    "clicks": ["detect();"],
    "expect": ["第3-4节","重叠区间","课程1 第1-4节","课程2 第3-5节"],
    "ref": "第866批：教师冲突明细显示实际交集 3-4 节，而不是第一门课的完整 1-4 节。"
  },
  {
    "slug": "edu2/schedule-conflict",
    "inputs": {"courseInput":"课程A,toString,constructor,1,1,2"},
    "clicks": ["detect();"],
    "expect": ["未检测到任何冲突"],
    "ref": "第866批：单门课的教师/教室名为 toString/constructor 时，Set 去重不应把原型属性当作已有值而误报冲突。"
  },
  {
    "slug": "edu2/study-progress",
    "inputs": {"subjectInput":"数学,0,1e308,1e308","dailyHours":"4","targetDate":""},
    "expect": ["任务总数须为正整数"],
    "ref": "第866批：1e308×1e308 溢出为 Infinity，旧实现逐日循环不终止；现校验乘积与 needsDays 上限并提示。"
  },
  {
    "slug": "edu2/study-progress",
    "inputs": {"subjectInput":"数学,0,1,1","dailyHours":"1","targetDate":""},
    "clicks": ["document.getElementById('targetDate').value=fmtDate(new Date());calc();"],
    "expect": ["没有可用工作日"],
    "ref": "第866批：目标为今天时 workdaysUntil 不含今天，旧页面落入通用建议；现明确说明没有可用工作日、按当前规则无法完成。"
  },
{
  slug: "edu2/exam-analysis",
  inputs: {"scoreInput":"90,80,70"},
  clicks: ["var recs=[],cleared=false;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},history:{list:function(){return[];},record:function(r){recs.push(r);},last:function(){return null;},clear:function(){cleared=true;recs=[];}},matrix:{table:function(){}},chart:{line:function(){}}};var oldQ=document.querySelectorAll;document.querySelectorAll=function(s){if(String(s).indexOf('input[id]')>=0)return [{id:'scoreInput',type:'textarea',value:'90'},{id:'fullScore',type:'text',value:'100'}];return oldQ(s);};var r=document.getElementById('result');r.style=r.style||{};r.textContent='平均分 85.5 · 及格率 90%';r.style.display='block';document.getElementById('saveHistory').checked=false;__exam_analysisExtras(true);var n0=recs.length;document.getElementById('saveHistory').checked=true;__exam_analysisExtras(true);var n1=recs.length;document.querySelectorAll=oldQ;var oldC=window.confirm;window.confirm=function(){return true;};__examClearHistory();window.confirm=oldC;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu2/exam-analysis.html','utf8');var ok=src.indexOf('if(!consent || !consent.checked) return;')>=0&&src.indexOf('saveHistory')>=0&&src.indexOf('function __examClearHistory')>=0&&src.indexOf('清除本地历史')>=0;document.getElementById('__tbProbe').textContent='EXHIST '+((n0===0&&n1>=1&&cleared&&ok)?'OK':'BAD n0='+n0+' n1='+n1+' c='+cleared+' s='+ok);"],
  expect: ["EXHIST OK"],
  ref: "考试成绩默认不写历史：未勾选“保存本次成绩到本机历史”时分析不产生记录；勾选后才记录；提供“清除本地历史”独立入口并清空记录/表/图表。"
},
{
  "slug": "edu/pinyin-typing-practice",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/edu/pinyin-typing-practice.html','utf8');var ok=h.indexOf('已输入字符数 − 错误字母数')>=0&&h.indexOf('typedCount - wrongLetters')>=0&&h.indexOf('err: errors + letterErrors')>=0&&h.indexOf('不输出净速度或平均击键间隔')>=0;document.getElementById('__tbProbe').textContent='PTSTAT '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "PTSTAT OK"
  ],
  "ref": "第533批：实时/提交/快照统一按已输入字符扣除错误字母计速度与正确率，未完成音节不再显示 100%/0%，并移除未实现的净速度/击键间隔承诺。"
},
{"slug":"edu2/wrong-book","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};data=[{id:1,subject:'Math',question:'1+1',answer:'2',reason:'x',status:'new',reviewDate:'2026-01-01'}];clearAllData();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all 1 wrong item(s)? This action cannot be undone!';document.getElementById('__tbProbe').textContent='WBC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["WBC OK"],"ref":"第216批：英文态错题本清空全部确认英文；__wbT。"}
];
async function main() {
  const only = process.argv.slice(2);
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "edu2/wrong-book",
    clicks: ["data=[{id:'t1',subject:'数学',type:'choice',question:'题干,带逗号 \"引号\"',answer:'解析<1>',reason:'计算失误',status:'pending',reviewDate:'2026-12-09',created:'2026-12-01'},{id:'t2',subject:'数学',type:'fill',question:'第二题',answer:'',reason:'概念不清',status:'mastered',reviewDate:'2026-12-10',created:'2026-12-02'}];document.getElementById('filterStatus').value='pending';ToolBox.downloadText=function(n,x){window.__csv=x;window.__nm=n;};__wrong_bookExport();var csv=window.__csv||'',nm=window.__nm||'';document.getElementById('__tbProbe').textContent='WBCSV '+((csv.indexOf('\ufeff\"ID\",\"科目\",\"类型\",\"题干\",\"解析\",\"错误原因\",\"状态\",\"复习日\",\"创建时间\"')===0&&csv.indexOf('题干,带逗号 \"\"引号\"\"')>0&&csv.indexOf('第二题')<0&&nm.indexOf('pending')>0)?'OK':'BAD nm='+nm+' csv='+csv.slice(0,120));"],
    expect: ["WBCSV OK"],
    ref: "复核失败：明细 CSV 从历史表导出且不随筛选。现直接从当前错题数组按筛选生成，含 ID/科目/类型/题干/解析/原因/状态/复习日/创建时间，字段转义，文件名带筛选范围。" },

  { slug: "edu2/wrong-book",
    clicks: ["localStorage.setItem('toolbox_wrong_book',JSON.stringify([{id:'real1',subject:'数学',type:'choice',question:'真实题',answer:'A',reason:'粗心大意',status:'pending',reviewDate:'2026-12-20',created:'2026-12-01'}]));data=JSON.parse(localStorage.getItem('toolbox_wrong_book'));var okConfirm=false;globalThis.confirm=function(){okConfirm=true;return true;};__wrong_bookLoadScene();var bk=localStorage.getItem('toolbox_wrong_book_pre_preset')||'';var hasDemo=data.length>1&&String(data[0].id).indexOf('demo_')===0;var btn=document.getElementById('wrong_bookRestorePreset').style.display;localStorage.setItem('toolbox_wrong_book',JSON.stringify(data));__wrong_bookRestorePreset();var back=data.length===1&&data[0].id==='real1';document.getElementById('__tbProbe').textContent='WBPRESET '+((okConfirm&&bk.indexOf('real1')>0&&hasDemo&&btn===''&&back&&localStorage.getItem('toolbox_wrong_book_pre_preset')===null)?'OK':'BAD confirm='+okConfirm+' bk='+bk.slice(0,30)+' demo='+hasDemo+' btn='+btn+' back='+back);"],
    expect: ["WBPRESET OK"],
    ref: "复核失败：预设无提示替换真实错题，随后保存会永久覆盖。现载入前确认并把真实数据备份到独立 localStorage 键，显示“恢复载入前数据”，恢复时校验备份、保存并清除备份。" },

  { slug: "edu2/wrong-book",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/edu2/wrong-book.html','utf8');var rowOk=src.indexOf('class=\"history-item\" role=\"button\" tabindex=\"0\" data-wb-id=\"')>=0;data=[{id:'real1',subject:'数学',type:'choice',question:'真实题',answer:'A',reason:'粗心大意',status:'pending',reviewDate:'2026-12-20',created:'2026-12-01'}];render();var row=document.createElement('div');row.focus=function(){};openEdit('real1',row);var aria=document.getElementById('formModal').getAttribute('aria-hidden');var focusOk=(__wbReturnFocus===row);closeForm(false);var aria2=document.getElementById('formModal').getAttribute('aria-hidden');var restoreOk=String(closeForm).indexOf('__wbReturnFocus')>=0;document.getElementById('__tbProbe').textContent='WBFOCUS '+((rowOk&&focusOk&&aria==='false'&&aria2==='true'&&restoreOk)?'OK':'BAD row='+rowOk+' focus='+focusOk+' aria='+aria+'/'+aria2+' restore='+restoreOk);"],
    expect: ["WBFOCUS OK"],
    ref: "复核失败：条目仅可点击、弹窗开合不管理焦点。现条目保留 role=button/tabindex/data-wb-id，openEdit 记录触发元素并把焦点移入首个字段，closeForm 归还条目，保存/删除后焦点落到对应条目或添加按钮。" },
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

  console.log("==== edu2 calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

