#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "safety/accident-stats",
  "inputs": {
    "hours": "750000",
    "fatal": "0",
    "severe": "1",
    "minor": "4",
    "lti": "3",
    "lostDays": "45"
  },
  "expect": [ "6.67 工伤频率" ],
  "ref": "auto-restore"
},
{
  "slug": "safety/analysis-3",
  "inputs": {
    "data": "203.0.113.7 ssh_fail\n203.0.113.7 ssh_fail\n203.0.113.7 ssh_fail\n203.0.113.7 ssh_fail\n192.168.1.5 login_fail",
    "thr": "3"
  },
  "expect": [
    "203.0.113.7 / ssh_fail：4 次"
  ],
  "ref": "同一 IP+事件 ≥3 次判定：203.0.113.7/ssh_fail 计 4 次 → 进可疑列表（独立计数）"
},
{
  "slug": "safety/assessor-drill",
  "inputs": {
    "people": "180",
    "floors": "6",
    "tStart": "09:00:00",
    "tEnd": "09:04:30"
  },
  "expect": [
    "40.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "safety/generator-21",
  "inputs": {
    "cnt": "12"
  },
  "expect": [
    "退热贴"
  ],
  "ref": "auto-restore（基础组必含 9 条，追加至 12 条时包含第 3 个可选条目）"
},
{
  "slug": "safety/generator-hazard",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "6."
  ],
  "ref": "auto-restore"
},
{
  "slug": "safety/hazard-checklist",
  "inputs": {
    "scenario": "建筑"
  },
  "expect": [
    "建筑"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "safety/ppe-replacement",
  "inputs": {
    "name": "安全帽",
    "cycle": "1095",
    "type": "呼吸器"
  },
  "expect": [ "还有 30" ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "safety/random-13",
  "inputs": {
    "cnt": "8"
  },
  "expect": [
    "6."
  ],
  "ref": "auto-restore"
},
{
  "slug": "safety/reminder-cycle-protection",
  "inputs": {
    "ppeCycle": "548"
  },
  "expect": [
    "548"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "safety/safety-quiz",
  "inputs": {},
  "clicks": [
    "shuffle=function(a){return a;};startQuiz();for(var i=0;i<qOrder.length;i++){choose(qOrder[i].a);nextQ();}"
  ],
  "expect": [
    "安全知识掌握优秀！"
  ],
  "ref": "startQuiz() 用 shuffle(QUESTIONS).slice(0,15) 随机抽题 ⇒ 顶层 shuffle 直接覆写成恒等（页面函数、非进程级全局），qOrder 即 QUESTIONS 前 15 题；再逐题 choose(qOrder[i].a) 全答对、nextQ() 推进（renderQ() 会重置 answered 门控）。 finishQuiz() 落 pct=100 分支 ⇒ 「安全知识掌握优秀！」。默认态 / 兜底阶段无参调 finishQuiz 时 score=0、wrongList 空 ⇒ 落「正确率较低…」+「无错题，全部答对！」两条（后者是 else 兜底分支，同 BATCH97，刻意不锚）。旧锚「15」是题数常量，默认态必命中，判别力 0，已弃。"
},
  // 注：safety/stats-report-frequency 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。,
  {
    "slug": "safety/haxijisuan",
    "inputs": {
      "input": "abc",
      "algo": "SHA-256"
    },
    "expect": [
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    ],
    "ref": "SHA-256('abc') = ba7816bf…15ad（NIST 标准值）。旧实现把算法名 replace('-','') 变成 'SHA256'（非法）⇒ crypto.subtle.digest 抛 Unrecognized algorithm name，任何输入都失败；修复后直接传 'SHA-256'。默认 algo=MD5、输入为空 ⇒ 显示「请输入文本」，不命中。"
  },
  {
    // 2026-11-05 随机源改 crypto.getRandomValues 后，原「生成密码 !jSW&t8zhK」锚点
    // 依赖 harness 的种子 Math.random，必然失效。随机内容不可断言，改为字符集/长度断言：
    // genPassword 固定 16 位，字符表剔除易混的 O/o/I/l/0/1，外加 8 个符号。
    "slug": "safety/manager",
    "clicks": [
      'genPassword();(function(){var p=document.getElementById("inPass").value;var ok=p.length===16&&/^[A-HJ-NP-Za-km-np-z2-9!@#$%^&*]+$/.test(p);document.getElementById("inPass").value=ok?"MANAGER-PWD-FMT-OK-16":"MANAGER-PWD-FMT-FAIL:"+p.length;})()'
    ],
    "expect": [
      "MANAGER-PWD-FMT-OK-16"
    ],
    "ref": "genPassword() 固定长度 16，字符表 = 大写去 I/O + 小写去 l/o + 数字去 0/1 + !@#$%^&* ⇒ 正则逐位校验字符集与长度；两次生成的随机内容不同，不锚具体串。默认页面不自动生成（inPass 为空）⇒ 不命中。生成路径已改 secureInt（crypto.getRandomValues + 拒绝采样）。"
  },
{
  "slug": "safety/self-test",
  "clicks": ["startQuiz();for(var k=0;k<10;k++){selectAnswer(currentQuiz[currentIdx].a);nextQ();}"],
  "expect": ["答对 10 / 10 题"],
  "ref": "10 题逐题选正确答案 currentQuiz[currentIdx].a 后 nextQ() ⇒ 得分 10/10，renderResult 输出「答对 10 / 10 题　评级：优秀」。"
       + "题目池随机抽 10 题，但「正确答案」按每题的 a 索引动态取，结果确定。默认态加载后停在「第 1 / 10 题」，无「答对 10 / 10 题」字样，零交集。"
},
{
  "slug": "safety/accident-stats",
  "inputs": { "fatal": "-1" },
  "expect": ["不能为负数"],
  "ref": "12-L5：负伤亡人数原先减少伤亡合计并拉低 FR/LTIFR；现在拒绝。默认 fatal=0 合法不出现该文案。"
},
{
  slug: "safety/haxijisuan",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/safety/haxijisuan.html','utf8');var ok=h.indexOf('function process(fromUser)')>=0&&h.indexOf('if(!t&&!fromUser)')>=0&&h.indexOf('process(true)')>=0&&h.indexOf('TextEncoder')>=0&&h.indexOf('本页不读取本地文件')>=0;document.getElementById('__tbProbe').textContent='HASHFILE '+(ok?'OK':'BAD');"],
  expect: ["HASHFILE OK"],
  ref: "第107批·哈希页能力边界：初始空态仍提示输入，点击计算允许空字符串（空字节摘要）；页面不再声称支持文件，文案统一为文本哈希；UTF-8 编码改用 TextEncoder，孤立代理码元按 U+FFFD 处理。源码守卫断言；空串/emoji/孤立代理/hello 真机与 Node crypto 对照。"
},
{
  "slug": "safety/reminder-cycle-protection",
  "clicks": ["var a=computeStatus({issueDate:'2099-01-01',cycleDays:365,inspections:[]});var b=computeStatus({issueDate:'2099-01-01',cycleDays:365,inspections:[{date:'2026-01-01',result:'不合格'}]});var c=computeStatus({issueDate:'2099-01-01',cycleDays:365,inspections:[{date:'2026-01-01',result:'不合格'},{date:'2026-02-01',result:'合格'}]});document.getElementById('__tbProbe').textContent='REMSTAT '+((a.status==='ok'&&b.status==='failed'&&c.status==='ok')?'OK':'BAD '+a.status+'/'+b.status+'/'+c.status);"],
  "expect": ["REMSTAT OK"],
  "ref": "最新检查不合格必须优先于周期状态（即使远未到期）；之后复查合格恢复 ok 并按到期队列排序。旧实现只看到期日，不合格记录被忽略。"
},
{
  "slug": "safety/ppe-replacement",
  "clicks": ["var ok=parseDate('2026-02-30')===null&&fmtDate(addDays(new Date(2026,11,31),1))==='2027-01-01'&&daysBetween(new Date(2026,11,22),new Date(2027,0,1))===10&&DUE_SOON_DAYS===7;document.getElementById('lastDate').value='2026-03-01';document.getElementById('cycle').value='';calcNext();var hidden=document.getElementById('nextHint').style.display==='none';document.getElementById('__tbProbe').textContent='PPEDATE '+((ok&&hidden)?'OK':'BAD '+ok+'/'+hidden);"],
  "expect": ["PPEDATE OK"],
  "ref": "非法日历日期 2026-02-30 与周期 abc 不再被 Date 溢出成 3 月或 parseInt 截断，统一提示周期须为正整数并隐藏旧结果；正常预览改用本地日历日差，统一 7 天临期阈值。"
},
{
  "slug": "safety/random-13",
  "clicks": ["document.getElementById('cnt').value='20';gen();var t1=document.getElementById('res').innerHTML;document.getElementById('cnt').value='';gen();var t2=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='R13CNT '+((t1.indexOf('生成数量须为')>=0&&t2.indexOf('生成数量须为')>=0)?'OK':'BAD '+t1+'|'+t2);"],
  "expect": ["R13CNT OK"],
  "ref": "生成数量 20 不再静默截断为 10，空值不再 ||5 回落 5：越界与空值均提示 1–10 整数。"
},
{
  "slug": "safety/generator-hazard",
  "clicks": ["document.getElementById('cnt').value='20';gen();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G22CNT '+((t.indexOf('生成数量须为')>=0)?'OK':'BAD '+t);"],
  "expect": ["G22CNT OK"],
  "ref": "隐患示例总数 10 条：输入 20 提示 1–10 整数并停止，不再静默只生成 10 条。"
},
{
  "slug": "safety/hazard-checklist",
  "clicks": ["var k='toolbox_hazard_list';localStorage.setItem(k,JSON.stringify([{id:'1',item:'A',risk:'高',resp:'',status:'已整改',note:'',date:'2026-01-01'},{id:'2',item:'B',risk:'中',resp:'',status:'已整改',note:'',date:'2026-01-01'}]));render();var t=document.getElementById('stats').innerHTML;var okRate=t.indexOf('100%')>=0&&t.indexOf('整改闭环率')>=0;confirm=function(){return false;};var before=localStorage.getItem(k);genTemplate();var kept=localStorage.getItem(k)===before;document.getElementById('__tbProbe').textContent='HAZCHECK '+((okRate&&kept)?'OK':'BAD '+t+' kept='+kept);"],
  "expect": ["HAZCHECK OK"],
  "ref": "两条均为「已整改」时整改闭环率应为 100%（已整改+已闭环口径）；重新生成清单前必须有覆盖确认，取消后原记录保持不变。"
},
{
  "slug": "safety/accident-stats",
  "clicks": ["document.getElementById('recordable').value='2';calc();var t=document.getElementById('result').innerHTML;document.getElementById('recordable').value='';calc();var t2=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='ACC '+((t.indexOf('0.80')>=0&&t.indexOf('>2<')>=0&&t.indexOf('可记录事件数')>=0&&t2.indexOf('2.00')>=0)?'OK':'BAD '+t.slice(0,180)+'||'+t2.slice(0,120));"],
  "expect": ["ACC OK"],
  "ref": "独立可记录事件数=2 时 TRIR=2×200000/500000=0.80；留空按伤亡人次 5 得 2.00，TRIR 分子与伤亡口径脱钩。"
},
{
  "slug": "safety/self-test",
  "clicks": ["startQuiz();for(var k=0;k<10;k++){if(k<8)selectAnswer(currentQuiz[currentIdx].a);else{var q=currentQuiz[currentIdx];selectAnswer((q.a+1)%q.opts.length);}nextQ();}var t=document.getElementById('quizArea').innerHTML;document.getElementById('__tbProbe').textContent='SELFTEST '+((t.indexOf('答对')>=0&&t.indexOf('80')>=0&&t.indexOf('良好')>=0&&t.indexOf('/ 10')>=0)?'OK':'BAD '+t.slice(0,120));"],
  "expect": ["SELFTEST OK"],
  "ref": "评级阈值与公式一致：80 分（答对 8 题）为良好（≥90 优秀、80–89 良好、60–79 及格），旧实现 80 即优秀。"
},
{
  "slug": "safety/analysis-3",
  "inputs": {"data":"1.1.1.1 x\n1.1.1.1 x\n1.1.1.1 x","thr":"1.5"},
  "clicks": ["calc();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='A3THR '+((t.indexOf('阈值须为 ≥1 的整数')>=0)?'OK':'BAD '+t);"],
  "expect": ["A3THR OK"],
  "ref": "阈值须为 ≥1 整数：1.5 不再被 parseFloat 接受并当 2 次计数，提示修正；空值/0 也不再 ||3 回落 3。"
},
{
  "slug": "safety/generator-21",
  "clicks": ["document.getElementById('scene').value='outdoor';document.getElementById('cnt').value='20';gen();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='G21SCENE '+((t.indexOf('当前场景共 14 条物品')>=0&&t.indexOf('9–14')>=0&&t.indexOf('基础组必选 9 条')>=0)?'OK':'BAD '+t);"],
  "expect": ["G21SCENE OK"],
  "ref": "户外场景条目=基础组9条+户外组5条=14条，输入 20 提示 1–14 整数；所选场景参与生成而非全部 15 条固定混合。"
},
{
  "slug": "safety/manager",
  "clicks": ["var a=__mgrCsvCell('=1+1'),b=__mgrCsvCell('x,\"y\"\\nz'),c=__mgrCsvCell('@SUM(A1)');document.getElementById('__tbProbe').textContent='MGRCSV '+((a===\"'=1+1\"&&b==='\"x,\"\"y\"\"\\nz\"'&&c===\"'@SUM(A1)\")?'OK':'BAD '+[a,b,c].join('|'));"],
  "expect": ["MGRCSV OK"],
  "ref": "CSV 导出防公式注入（= + - @ 制表符前加单引号）并按 RFC 转义逗号、双引号与换行；旧实现依赖隐藏 HTML 表格导出，未做公式前缀防护。"
},
{
  "slug": "safety/haxijisuan",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/safety/haxijisuan.html','utf8');var ok=h.indexOf(\"if(e.id==='input') continue;\")>=0&&h.indexOf('回放只恢复输入并重新计算，不自动复制')>=0;document.getElementById('__tbProbe').textContent='HASHHIST '+(ok?'OK':'BAD');"],
  "expect": ["HASHHIST OK"],
  "ref": "哈希历史快照排除明文输入 input，回放只恢复算法并重算，不自动复制到剪贴板。"
},
{
  "slug": "safety/reminder-cycle-protection",
  "clicks": ["var s1=computeStatus({issueDate:'2020-01-01',cycleDays:913,manufacturerExpiry:'2020-06-01',inspections:[]});var s2=computeStatus({issueDate:'2020-01-01',cycleDays:913,manufacturerExpiry:'2030-06-01',inspections:[]});var nd=s1.nextDue;var ok=s1.status==='overdue'&&s1.dueSource==='manufacturer'&&nd&&nd.getFullYear()===2020&&nd.getMonth()===5&&nd.getDate()===1&&s2.dueSource==='cycle';document.getElementById('__tbProbe').textContent='REMEXP '+(ok?'OK':'BAD '+JSON.stringify([s1,s2]));"],
  "expect": ["REMEXP OK"],
  "ref": "制造商到期日与领用+周期同时存在时取较早者并标注依据；未设置时按周期推算。"
},
{
  "slug": "safety/hazard-checklist",
  "clicks": ["localStorage.setItem('toolbox_hazard_list',JSON.stringify([{id:'1',item:'A',risk:'高',resp:'',status:'待排查',note:'',date:'2026-01-01'},{id:'2',item:'B',risk:'低',resp:'',status:'无隐患',note:'',date:'2026-01-01'},{id:'3',item:'C',risk:'中',resp:'',status:'已整改',note:'',date:'2026-01-01'},{id:'4',item:'D',risk:'高',resp:'',status:'已排查',note:'',date:'2026-01-01'}]));render();var st=document.getElementById('stats').innerHTML;var li=document.getElementById('listArea').innerHTML;var ok=st.indexOf('50%')>=0&&st.indexOf('无隐患')>=0&&li.indexOf('1/2')>=0&&li.indexOf('按已发现隐患计')>=0;document.getElementById('__tbProbe').textContent='HAZNOH '+(ok?'OK':'BAD '+st.slice(0,80)+'|'+li.slice(-120));"],
  "expect": ["HAZNOH OK"],
  "ref": "整改闭环率分母只计已发现隐患（已排查/已整改/已闭环），待排查与无隐患不计入；混合案例 1/2=50%。"
},
{
  "slug": "safety/analysis-3",
  "inputs": {"data":"not-an-ip event\n2001:db8::1 ssh_fail\n2001:db8::1 ssh_fail","thr":"2"},
  "clicks": ["calc();var t=document.getElementById('res').innerHTML;var ok=t.indexOf('>2</strong>')>=0&&t.indexOf('>1</strong>')>=0&&t.indexOf('2001:db8::1')>=0&&t.indexOf('跳过')>=0;document.getElementById('__tbProbe').textContent='A3SKIP '+(ok?'OK':'BAD '+t.slice(0,120));"],
  "expect": ["A3SKIP OK"],
  "ref": "非法 IP/时间戳格式行跳过并提示行数，IPv6 有效行仍按 IP+事件聚合，不再把任意首段当 IP。"
},
{
  "slug": "safety/detector-manager-protection",
  "clicks": ["var v1=document.getElementById('v1'),v2=document.getElementById('v2'),v3=document.getElementById('v3'),v4=document.getElementById('v4');v1.value='1';v2.value='';v3.value='3';v4.value='4';calc();var a=document.getElementById('res').innerHTML;v2.value='2';calc();var b=document.getElementById('res').innerHTML;var ok=a.indexOf('请填写危害类型')>=0&&a.indexOf('管理自查参考等级')<0&&b.indexOf('管理自查参考等级')>=0&&b.indexOf('非检测')>=0;document.getElementById('__tbProbe').textContent='DETPROT '+(ok?'OK':'BAD '+a.slice(0,60)+'|'+b.slice(0,80));"],
  "expect": ["DETPROT OK"],
  "ref": "空白暴露时长被拒绝且不输出风险等级；健康检查“无定期检查”(4) 为合法选项；结果标明管理自查参考、非检测合规结论。"
},
{
  "slug": "safety/assessor-drill",
  "clicks": ["var ok=fmtDur(59)==='59秒'&&fmtDur(60)==='1分0秒'&&fmtDur(3599)==='59分59秒'&&fmtDur(3600)==='1时0分0秒'&&fmtDur(3661)==='1时1分1秒';document.getElementById('target').value='300';calc();var t=document.getElementById('res').innerHTML;var ok2=t.indexOf('快于参考')>=0&&t.indexOf('自定义参考时长')>=0&&t.indexOf('不输出合格/不合格')>=0;document.getElementById('__tbProbe').textContent='ASSESSOR '+((ok&&ok2)?'OK':'BAD '+ok+'/'+ok2+'/'+t.slice(0,100));"],
  "expect": ["ASSESSOR OK"],
  "ref": "fmtDur 59/60/3599/3600/3661 秒进位与单位正确；自定义参考时长参与差值对比，且页面只显示差值、不判定合格/不合格。"
},
{
  "slug": "safety/generator-21",
  "clicks": ["document.getElementById('scene').value='outdoor';document.getElementById('cnt').value='11';document.getElementById('people').value='3';gen();var t=document.getElementById('res').innerHTML;var ok=t.indexOf('创可贴')>=0&&t.indexOf('止血带')>=0&&t.indexOf('手电筒')>=0&&t.indexOf('基础组 9 条始终包含')>=0&&t.indexOf('3 人')>=0;document.getElementById('__tbProbe').textContent='G21BASE '+(ok?'OK':'BAD '+t.slice(0,120));"],
  "expect": ["G21BASE OK"],
  "ref": "户外 11 条=基础组 9 条必含 + 前 2 个户外可选（止血带、手电筒），不再随机遗漏基础项；输出含使用人数与专业审核声明。"
},
{
  "slug": "safety/manager",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/safety/manager.html','utf8');var ks=['var lastSaveError=null','var vaultEpoch=0','STALE_EPOCH','await saveChain;','var backupPw=prompt','未清空输入','await saveVault()','WRITE_VERIFY_FAILED'];var miss=ks.filter(function(k){return h.indexOf(k)<0;});document.getElementById('__tbProbe').textContent='MGRRACE '+(miss.length?'BAD '+miss.join(','):'OK');"],
  "expect": ["MGRRACE OK"],
  "ref": "保存队列固定快照与主密码、错误向上传播并回滚输入；锁定/导出等待队列；导入先验证备份密码与记录再排空旧队列原子切换。"
},

{ slug:"safety/assessor-drill", inputs:{people:"180",floors:"6",tStart:"09:00:00",tEnd:"09:04:30"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='DRILLCOPY '+((got.indexOf('Emergency drill record')>=0&&got.indexOf('Evacuation duration: 4 min 30 s')>=0&&got.indexOf('Evacuation flow: 40.0 people/min')>=0&&got.indexOf('does not judge pass/fail')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"], expect:["DRILLCOPY OK"], ref:"英文态复制应急演练记录须输出英文标题/人数楼层/时长/流量/参考对比/免责声明，且时长用英文单位而非中文时分秒；数值同既有 40.0 人/分钟用例。" },
  {
    "slug": "safety/manager",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __c=[];ToolBox.copyText=function(t,m){__c.push(m);};var btn=document.createElement('button');btn.setAttribute('data-user','alice');copyUser(btn);var lbl=document.getElementById('addStrLbl');updateStrength('abc','addStr','addStrLbl');var ok=__c[0]==='Username copied'&&lbl&&lbl.textContent==='Strength: Weak';document.getElementById('__tbProbe').textContent='MGREN '+(ok?'OK':'BAD '+JSON.stringify({msg:__c[0],lbl:lbl&&lbl.textContent}));"
    ],
    "expect": [
      "MGREN OK"
    ],
    "ref": "第194批：英文态口令保管库复制账号提示须为 Username copied，动态强度标签须为 Strength: Weak；默认中文态不执行该 click。"
  },
  {
    "slug": "safety/hazard-checklist",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};restoreBackup();var ok=__t[0]==='No previous checklist backup to restore';document.getElementById('__tbProbe').textContent='HZEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "HZEN OK"
    ],
    "ref": "第197批：英文态隐患排查无可恢复备份提示须为英文；默认中文态不执行该 click。"
  },
{"slug":"safety/hazard-checklist","clicks":["var C=[],P=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};var op=window.prompt;window.prompt=function(m){P.push(String(m));return null;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};save([{id:'1',item:'A',risk:'中',resp:'',status:'待排查',note:'',date:'2026-01-01'}]);localStorage.setItem('toolbox_hazard_list_backup',JSON.stringify([{id:'2',item:'B',risk:'中',resp:'',status:'待排查',note:'',date:'2026-01-01'}]));restoreBackup();clearAll();addItem();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;window.prompt=op;}var ok=C[0]==='Restoring the previous checklist backup will overwrite the current 1 item(s). Continue?'&&C[1]==='Clear all checklist items?'&&P[0]==='Enter checklist item:';document.getElementById('__tbProbe').textContent='HZC '+(ok?'OK':'BAD '+JSON.stringify(C)+' P='+JSON.stringify(P));"],"expect":["HZC OK"],"ref":"第212批：英文态隐患排查恢复备份覆盖确认、清空确认与新增排查项提示英文；__hzT。"},
{"slug":"safety/reminder-cycle-protection","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};items=[{id:1,name:'A',type:'helmet',person:'P',mfg:'2026-01-01',expiry:'2027-01-01'}];delItem(1);clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete this supply record?'&&C[1]==='Clear all PPE records? This action cannot be undone!';document.getElementById('__tbProbe').textContent='RCP '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["RCP OK"],"ref":"第212批：英文态防护用品删除记录与清空确认英文；__rcp2T。"},
{"slug":"safety/manager","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};document.getElementById('setupPw1').value='abc';document.getElementById('setupPw2').value='abc';doSetup();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='The master password is weak. Use at least 8 characters with letters, numbers, and symbols. Continue anyway?';document.getElementById('__tbProbe').textContent='MGR '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["MGR OK"],"ref":"第217批：英文态密码管家弱主密码确认英文；__mgrT。"}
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

  console.log("==== safety calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

