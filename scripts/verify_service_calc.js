#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "service/complaint-analysis",
  "clicks": [
    "var t='配送太慢了，等了三天才到'+String.fromCharCode(10)+'商品质量有问题，收到就坏了';document.getElementById('complaintText').value=t;calc();var st=document.getElementById('stats').innerHTML;var di=document.getElementById('distChart').innerHTML;document.getElementById('__tbProbe').textContent='CORIG '+((st.indexOf('2')>=0&&di.indexOf('物流')>=0&&di.indexOf('50.0%')>=0)?'OK':'BAD '+st);"
  ],
  "expect": ["CORIG OK"],
  "ref": "两条投诉分别命中物流（配送/慢）与质量（质量/坏了）⇒ 总数 2、物流 1 条占 50.0%。"
     + "原用例 expect「保修_X」直接抄自 keywords 输入框自身文本（collectStrings 收录该输入框的 value），与计算无关 ⇒ 逃生项，已重写。"
     + "不用「100% 分类覆盖率」：页面 fallback 会调 loadDemo()，10 条示例同样 0 未分类 ⇒ 该锚在注入失败时仍命中（逃生）；「2 投诉总数」「物流 1 (50.0%)」在示例态（10 条 / 物流 3）均不出现。"
},
{
  "slug": "service/csat-score",
  "inputs": {
    "s5": "120",
    "s4": "60",
    "s3": "20",
    "s2": "10",
    "s1": "6"
  },
  "clicks": ["calc()"],
  "expect": [
    "83.3% CSAT",
    "4.29 平均星级",
    "216 总评价数"
  ],
  "ref": "总评价数=120+60+20+10+6=216；CSAT=(120+60)/216=83.33%；"
     + "平均星级=(600+240+60+20+6)/216=4.287→4.29；NPS=(120−16)/216=48.1→48。"
     + "原 45/30/12/8/5 为默认态。等级词「良好」两态同现，不入断言。"
},
{
  "slug": "service/csat-score",
  "inputs": {
    "s5": "0",
    "s4": "0",
    "s3": "0",
    "s2": "0",
    "s1": "0"
  },
  "clicks": ["calc()"],
  "expect": [
    "请至少输入一条评价"
  ],
  "ref": "修复前全部清零仍输出 0.0% CSAT、「需改善」及 NaN% 星级分布；现提示补录"
},
{
  "slug": "service/csat-score",
  "inputs": {"s5":"10","s4":"0","s3":"0","s2":"0","s1":"-1"},
  "clicks": ["var cap=null,ot=ToolBox.copyText,ts=ToolBox.showToast;ToolBox.copyText=function(t){cap=String(t);};ToolBox.showToast=function(){};try{copyReport();}finally{ToolBox.copyText=ot;ToolBox.showToast=ts;}document.getElementById('__tbProbe').textContent='CSATCPY '+((cap===null||cap==='')?'OK':'BAD '+cap);"],
  "expect": ["CSATCPY OK"],
  "ref": "590：copyReport 原用 parseInt(v)||0 绕过 calc 校验，5星10/1星-1 会把 -1 截成 0 仍导出 10 人报告。修复后共用 readCounts 校验，非法输入直接拒绝、不复制。合法态默认 45/30/12/8/5 不触发探针串。"
},
{
  "slug": "service/csat-score",
  "inputs": {"s5":"50","s4":"30","s3":"12","s2":"5","s1":"3"},
  "clicks": ["var cap=null,ot=ToolBox.copyText;ToolBox.copyText=function(t){cap=String(t);};try{copyReport();}finally{ToolBox.copyText=ot;}document.getElementById('__tbProbe').textContent='CSATAGENT '+((cap&&cap.indexOf('NPS（星级代理）')>=0&&cap.indexOf('总评价：100人')>=0)?'OK':'BAD '+String(cap).slice(0,60));"],
  "expect": ["CSATAGENT OK"],
  "ref": "590：复制报告里的 NPS 需标注「星级代理」，与统计卡/公式框口径一致，避免误认为标准推荐意愿问卷。100 条评价导出报告须含该标注；旧源码仅写「NPS：」⇒ BAD。"
},
{
  "slug": "service/csat-score",
  "inputs": {"s5":"50","s4":"30","s3":"12","s2":"5","s1":"3"},
  "clicks": ["var cap=null,ot=ToolBox.copyText;ToolBox.copyText=function(t){cap=String(t);};var prevTB=globalThis.TBKit;globalThis.TBKit={util:{isEn:function(){return true;}}};try{copyReport();}finally{ToolBox.copyText=ot;globalThis.TBKit=prevTB;}var ok=!!cap&&cap.indexOf('CSAT Satisfaction Report')>=0&&cap.indexOf('NPS (star-based proxy)')>=0&&cap.indexOf('Total ratings: 100')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap);document.getElementById('__tbProbe').textContent='CSATEN '+(ok?'OK':'BAD '+String(cap).slice(0,50));"],
  "expect": ["CSATEN OK"],
  "ref": "881 复核失败重做：copyReport 原硬编码中文，英文态复制仍出中文报告（英文 DOM 探针覆盖不到剪贴板）。注入 isEn=true 捕获 copyText，断言英文报告串且零 CJK；旧实现输出中文 ⇒ BAD。合法态默认 45/30/12/8/5 不触发探针串。"
},
{
  "slug": "service/csat-score",
  "inputs": {
    "s5": "10",
    "s4": "0",
    "s3": "0",
    "s2": "0",
    "s1": "-3"
  },
  "clicks": ["calc()"],
  "expect": [
    "留空或负数无法统计"
  ],
  "ref": "修复前负人数直接参与合计，CSAT 失真；现拒绝负数"
},
{
  "slug": "service/response-time",
  "inputs": {
    "slaTarget": "45"
  },
  "expect": [
    "100.0%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "service/script-template",
  "clicks": ["showScript(SCRIPTS[5]);"],
  "expect": [
    "场景：致歉安抚"
  ],
  "ref": "独立复算：SCRIPTS[5] = {cat:'apology', catLabel:'致歉安抚', text:'实在不好意思让您久等了，感谢您的耐心，我们马上为您跟进处理。'}；showScript() 把「场景：致歉安抚」与该话术全文写进 #scriptDisplay（默认占位为「点击「随机抽取」按钮获取话术」+「支持按场景筛选…」）。锚取「场景：」+ 分类标签的复合串 —— 单锚话术正文会撞 #scriptList 里同条目的卡片预览，属默认态必命中串（即逃生项）。"
},
{
  "slug": "service/ticket-priority",
  "clicks": ["tickets=[{name:'支付页面报错',urgency:5,importance:4},{name:'发票开具咨询',urgency:2,importance:3},{name:'账号无法登录',urgency:4,importance:5}];render()"],
  "expect": [
    "1. 支付页面报错",
    "紧急度：5/5 · 重要度：4/5 · 最高优先 20",
    "发票开具咨询"
  ],
  "ref": "顶层数组 tickets 注入 3 条：score = urgency × importance ⇒ 支付页面报错 5×4 = 20（并列最高、排序取其先）、账号无法登录 4×5 = 20、发票开具咨询 2×3 = 6。默认态为源码内置 6 条工单（系统宕机 5/5、25 分），三串均不命中。"
},
{
  "slug": "service/response-time",
  "clicks": [
    "document.getElementById('slaTarget').value='0';calc();document.getElementById('__tbProbe').textContent='RTSLA='+((String(document.getElementById('stats').innerHTML).indexOf('SLA目标需为正数')>=0)?'Y':'N');"
  ],
  "expect": ["RTSLA=Y"],
  "ref": "修复前 SLA 目标清空或填 0 被静默按 30 分钟兜底；现判定目标无效，SLA 卡显示「--」并标注「SLA目标需为正数」，不再给出误导性的达标率。默认 30 不出现该文案。"
},
{
  "slug": "service/response-time",
  "clicks": [
    "tickets=[{id:'A',resp:5,solve:0,status:'resolved'},{id:'B',resp:10,solve:0,status:'pending'}];renderList();calc();document.getElementById('__tbProbe').textContent='RTRATE='+String(document.getElementById('stats').innerHTML).match(/([\\d.]+)%<\\/div><div class=\"lbl\">解决率/)[1];"
  ],
  "expect": ["RTRATE=50.0"],
  "ref": "修复前解决率分子只数 solve>0 的已解决工单，已解决但解决时间为 0 的被漏掉（本例得 0.0%）；现按状态统计已解决占比 1/2=50.0%。默认 8 条工单为 87.5%，不命中也无该探针串。"
},
{
  "slug": "service/response-time",
  "clicks": [
    "tickets=[{id:'A',resp:null,solve:60,status:'resolved'},{id:'B',resp:20,solve:60,status:'resolved'}];renderList();calc();document.getElementById('__tbProbe').textContent='RTEMPTY='+(String(document.getElementById('stats').innerHTML).indexOf('20.0分')>=0?'Y':'N');"
  ],
  "expect": ["RTEMPTY=Y"],
  "ref": "修复前空响应时间被当成 0 计入均值（两条得 10.0 分）；现未填写的响应时间不参与均值/分位数统计，仅 B 的 20.0 分入样。默认态无 RTEMPTY 探针串。"
},
{
  "slug": "service/response-time",
  "inputs": { "slaTarget": "45" },
  "clicks": [
    "tickets=[{id:'Z',resp:5,solve:0,status:'resolved'},{id:'Y',resp:15,solve:20,status:'resolved'}];renderList();calc();var s=String(document.getElementById('stats').innerHTML);var d=String(document.getElementById('detailBody').innerHTML);document.getElementById('__tbProbe').textContent='RTZERO10 '+(s.indexOf('10.0分')>=0&&d.indexOf('<td>0.0</td>')>=0?'OK':'BAD');"
  ],
  "expect": ["RTZERO10 OK"],
  "ref": "591 批复核失败回归：已解决且解决时间 0 分钟是合法采样，旧 `solve>0` 把 Z 排除在平均解决时间外只剩 20 分钟；现按 `solve>=0` 入样，两条 (0+20)/2=10.0 分，明细应显示 0.0 而非「-」。注入 SLA=45（默认 30）避免默认态。"
},
{
  "slug": "service/response-time",
  "inputs": { "slaTarget": "45" },
  "clicks": [
    "tickets=[{id:'N',resp:null,solve:5,status:'resolved'},{id:'M',resp:20,solve:null,status:'pending'}];renderList();calc();var d=String(document.getElementById('detailBody').innerHTML);var row=d.split('</tr>').filter(function(r){return r.indexOf('>N<')>=0;})[0]||'';document.getElementById('__tbProbe').textContent='RTNOSAMPLE '+(row.indexOf('<td>-</td><td>5.0</td>')>=0&&row.indexOf('超标')<0?'OK':'BAD');"
  ],
  "expect": ["RTNOSAMPLE OK"],
  "ref": "591 批复核失败回归：SLA 有效但响应时间未采样时，旧明细把 ok=false 直接显示「超标」，等于把「没数据」当成违规；现无采样显示「-」且不着红色。注入 N 行 resp=null 专锚该行，默认 8 单响应均非空。"
},
{
  "slug": "service/ticket-priority",
  "clicks": [
    "var esrc=/ToolBox\\.escHtml\\(r\\[0\\]\\)/.test(String(__tpTable));var csrc=/tb0\\.innerHTML=''/.test(String(__tpExtras));tickets=[{name:'A',urgency:5,importance:5}];render();tickets=[];render();var clr=document.getElementById('q1').innerHTML.indexOf('A')<0&&document.getElementById('prioList').innerHTML.indexOf('暂无工单')>=0;document.getElementById('__tbProbe').textContent='TPX '+(esrc&&csrc&&clr);"
  ],
  "expect": ["TPX true"],
  "ref": "修复前明细表把工单名直接拼进 innerHTML（注入路径），且空列表时 __tpExtras 提前 return 使明细表残留旧行；现明细表名经 ToolBox.escHtml 转义、空列表分支先清空 tbody 再返回。harness 的 escHtml 桩为恒等函数且 #tpChart 缺失导致 __tpTable 提前返回，故转义与清表用源码形态判定，空态 DOM 另行校验。默认 6 条工单不产生该探针串。"
}
  ,{
  "slug": "service/complaint-analysis",
  "inputs": {"complaintText":"快递延误五天还没到货，客服也不理人，要求退款。"},
  "expect": ["多标签投诉","1"],
  "ref": "第831批：同一条投诉同时命中物流/服务/售后，旧实现只取配置顺序第一个类别。现在全部保留为多标签，统计卡显示多标签投诉=1；各类别分别计数，页面说明占比合计可>100%。"
},{
  "slug": "service/response-time",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/service/response-time.html','utf8');document.getElementById('__tbProbe').textContent='TICKET831 '+((h.indexOf(\"status:'pending'\")>=0&&h.indexOf(\"t.solve>=0\")>=0&&h.indexOf('响应时长有效样本/总数')>=0)?'OK':'BAD');"],
  "expect": ["TICKET831 OK"],
  "ref": "第831批：新增工单旧默认 resolved+空时长，会抬高解决率。现在默认 pending（处理中）且不计入已解决；结果新增响应/解决有效样本卡。探针断源码默认态与 ≥0 样本口径（0 分钟计入）及有效样本卡存在；1129 批次将 >0 改为 ≥0。"
},{
  "slug": "service/csat-score",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/service/csat-score.html','utf8');document.getElementById('__tbProbe').textContent='CSAT831 '+((h.indexOf('单期快照')>=0&&h.indexOf('NPS 趋势参考')<0&&h.indexOf('不生成趋势线')>=0)?'OK':'BAD');"],
  "expect": ["CSAT831 OK"],
  "ref": "第831批：页面只算当前一组星级，无多期趋势。删除 SEO/正文的「NPS 趋势参考」，统一为「星级代理、单期快照」「不生成趋势线」；探针同时要求旧串消失。"
}
,
{
  "slug": "service/response-time",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/service/response-time.html','utf8');var ok=h.indexOf('导出工单明细 CSV')>=0&&h.indexOf('导出历史摘要 CSV')>=0&&h.indexOf('response-time-tickets.csv')>=0&&h.indexOf('t.resp<=sla')>=0&&h.indexOf('P90 是时长分位值，不等于 SLA 达标率')>=0&&h.indexOf('solve>=0')>=0;document.getElementById('__tbProbe').textContent='REXP '+((ok)?'OK':'BAD');"],
  "expect": ["REXP OK"],
  "ref": "工单明细 CSV 直接遍历 tickets 并附目标/样本口径，历史摘要另名导出；P90 说明改为分位值，解决时长过滤统一 >=0。"
},
{
  "slug": "service/ticket-priority",
  "clicks": ["tickets=[{name:'B',urgency:3,importance:4},{name:'A',urgency:4,importance:3},{name:'C',urgency:1,importance:1}];render();var x=document.getElementById('prioList').innerHTML;var n=(x.match(/优先处理（P2）/g)||[]).length;document.getElementById('__tbProbe').textContent='TPRIO '+((n===2&&x.indexOf('低优先级（P4）')>=0&&x.indexOf('最高优先')<0)?'OK':'BAD '+n);"],
  "expect": ["TPRIO OK"],
  "ref": "绝对分档：3×4 与 4×3 同为 12 分、同级 P2（旧排名法会分成两档）；1×1 单独存在为 P4，不再显示最高优先。"
},
{
  "slug": "service/ticket-priority",
  "clicks": ["tickets=[{name:'Infinity',urgency:2,importance:2},{name:'NaN',urgency:3,importance:3}];render();renderList();var c=clampTicketLevel('9')===5&&clampTicketLevel('-2')===1;var x=document.getElementById('prioList').innerHTML;var l=document.getElementById('ticketList').innerHTML;var ok=c&&x.indexOf('Infinity')>=0&&x.indexOf('NaN')>=0&&x.indexOf('无效值')<0&&l.indexOf('Infinity')>=0;document.getElementById('__tbProbe').textContent='TPNAME '+(ok?'OK':'BAD');"],
  "expect": ["TPNAME OK"],
  "ref": "复核失败：列表/排序/矩阵对拼入工单名称后的整段 HTML 匹配 Infinity/NaN，名称叫 Infinity 或 NaN 即整块报错；现只校验并夹紧紧急度/重要度 1–5，名称仅转义，合法名称不触发数值错误。"
},
{
  "slug": "service/script-template",
  "clicks": ["drawRandom(3);var cap1='',cap2='';var o=ToolBox.copyText;ToolBox.copyText=function(t){cap1=String(t);};copyPicked(0);ToolBox.copyText=function(t){cap2=String(t);};copyAllPicked();ToolBox.copyText=o;document.getElementById('__tbProbe').textContent='STCOPY '+((lastPicked.length===3&&cap1&&cap2.indexOf(cap1)>=0)?'OK':'BAD');"],
  "expect": ["STCOPY OK"],
  "ref": "多条抽取后 lastPicked 保留 3 条，单条复制与全部复制均可用；修复前 currentScript=null，copyCurrent 直接警告。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["document.getElementById('complaintText').value='物流太慢\\n物流很慢';calc();var w=document.getElementById('wordCloud').innerHTML;document.getElementById('__tbProbe').textContent='CWORD '+((w.indexOf('物流 (2)')>=0&&w.indexOf('物流太慢')<0)?'OK':'BAD '+w.slice(0,80));"],
  "expect": ["CWORD OK"],
  "ref": "中文无空格也按可解释词表命中：两条均含“物流”，按投诉条数计 2；修复前整句按空白切分，只得到“物流太慢”“物流很慢”各 1。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/service/complaint-analysis.html','utf8');var ok=h.indexOf('function __e(')>=0&&h.indexOf('__e(catDisplay(c.cat))')>=0&&h.indexOf('__e(catDisplay(c.key))')>=0&&h.indexOf('cat===RESERVED_CAT')>=0&&h.indexOf('+c.cat+')<0;document.getElementById('__tbProbe').textContent='CXSS '+((ok)?'OK':'BAD '+n);"],
  "expect": ["CXSS OK"],
  "ref": "自定义分类名必须经 __e 转义后进入分布图与明细表；行业验证器的 ToolBox.escHtml 是恒等桩，无法在 DOM 断言转义结果，故改为源码探针：__e 定义存在、分布/明细两处使用 __e(c.name)、无裸 +c.name+，且“其他”保留名被跳过。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["document.getElementById('complaintText').value='天气不错';setManualCat(0,'物流');var c=document.getElementById('catBody').innerHTML;document.getElementById('__tbProbe').textContent='CMANUAL '+((c.indexOf('物流')>=0&&c.indexOf('1')>=0)?'OK':'BAD '+c);"],
  "expect": ["CMANUAL OK"],
  "ref": "逐条人工修正：未命中任何关键词的“天气不错”可手动改为物流，分类统计随之更新；修复前无逐条修正入口。"
},
{
  "slug": "service/ticket-priority",
  "clicks": ["var __labels=[];TBKit={util:{isEn:function(){return false;}},chart:{bar:function(h,o){__labels=o.labels.slice();}},matrix:{table:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}},diffBox:function(){}};tickets=[{name:'A',urgency:2,importance:4},{name:'B',urgency:4,importance:2},{name:'C',urgency:1,importance:1}];render();var li=document.getElementById('prioList').innerHTML;var lo=li.indexOf('B')>0&&li.indexOf('B')<li.indexOf('A');var co=__labels[0]==='B'&&__labels[1]==='A';var shared=String(__tpTable).indexOf('rankTickets()')>=0&&String(__tpExtras).indexOf('rankTickets()')>=0;document.getElementById('__tbProbe').textContent='TPTIE '+((lo&&co&&shared)?'OK':'BAD L'+lo+' C'+co+' S'+shared);"],
  "expect": ["TPTIE OK"],
  "ref": "同分排序一致性回归：A(紧急2×重要4=8) 与 B(紧急4×重要2=8) 同分，并列时按紧急度 B 在前；主列表 innerHTML 与图表 labels 必须同序，明细表与图表共用 rankTickets() 同一排序（旧图表/明细只按分数排，保留录入序 A 在前）。桩环境 querySelector 不可达 tbody，明细表 DOM 顺序由真机 Puppeteer 覆盖。注入非默认 3 条工单，默认内置 6 条不命中。"
},
{
  "slug": "service/response-time",
  "clicks": ["tickets=[];renderList();calc();var s=String(document.getElementById('stats').innerHTML);var m=s.match(/<div class=\"val\">([^<]*)<\\/div><div class=\"lbl\">解决率<\\/div>/);var zero=/0\\.0%/.test(s);document.getElementById('__tbProbe').textContent='RTEMPTYRATE '+((m&&m[1]==='--'&&!zero)?'OK':'BAD rate='+(m&&m[1])+' zero='+zero);"],
  "expect": ["RTEMPTYRATE OK"],
  "ref": "空列表解决率回归：零工单时分母为零，解决率必须显示破折号 --，不得输出 0.0%（0% 会被理解为有工单但均未解决）；整卡片区也不应出现任何 0.0%。默认 8 条工单为 87.5%，不命中本探针。"
},
{
  "slug": "service/response-time",
  "clicks": ["tickets=[{id:'P1',resp:10,solve:null,status:'pending'}];renderList();calc();var s=String(document.getElementById('stats').innerHTML);var m=s.match(/<div class=\"val\">([^<]*)<\\/div><div class=\"lbl\">解决率<\\/div>/);document.getElementById('__tbProbe').textContent='RTZERO0 '+((m&&m[1]==='0.0%')?'OK':'BAD '+(m&&m[1]));"],
  "expect": ["RTZERO0 OK"],
  "ref": "有工单且已解决数为零时合法显示 0.0%（区别于空样本的 --）：单条处理中工单，解决率分子 1 未解决，0/1=0.0% 应保留，不得误判成空样本。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["document.getElementById('complaintText').value='配送太慢了，等了三天\\n客服态度很差，不理人';calc();setManualCat(1,'物流');var cap=null;var ot=ToolBox.copyText;ToolBox.copyText=function(t){cap=String(t);};copyReport();ToolBox.copyText=ot;var ok=cap&&cap.indexOf('投诉总数：2条')>=0&&cap.indexOf('物流')>=0&&cap.indexOf('详细分类请查看页面')<0;document.getElementById('__tbProbe').textContent='CPYREP '+((ok)?'OK':'BAD '+String(cap).slice(0,90));"],
  "expect": ["CPYREP OK"],
  "ref": "复制报告同源回归：报告必须取当前分析结果，含总数与分类汇总；第二条人工改判物流后汇总随之更新；旧版固定拼接中文标题+总数+“详细分类请查看页面”，不含分类。注入 2 条非默认文本，默认示例 10 条不命中。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["document.getElementById('complaintText').value='配送太慢了，等了三天\\n客服态度很差，不理人';calc();var rows=null;globalThis.TBKit=globalThis.TBKit||{util:{}};var oe=TBKit.util.exportCsv;TBKit.util.exportCsv=function(f,r){rows=r;};__complaintExportCurrent();TBKit.util.exportCsv=oe;var sum=rows&&rows.some(function(r){return r[0]==='投诉总数'&&r[1]===2;});var line=rows&&rows.some(function(r){return r[0]==='配送太慢了，等了三天';});document.getElementById('__tbProbe').textContent='CSVNOW '+((sum&&line)?'OK':'BAD '+JSON.stringify(rows&&rows.slice(0,3)).slice(0,120));"],
  "expect": ["CSVNOW OK"],
  "ref": "明细 CSV 同源回归：导出必须来自当前逐条投诉与分类结果，含汇总行（投诉总数=2）与逐条原文行；旧版导出的是限频历史表 #complaint_analysisTable，不代表当前结果。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["document.getElementById('complaintText').value='';calc();var copied=null;var ot=ToolBox.copyText;ToolBox.copyText=function(t){copied=String(t);};copyReport();var exp=0;globalThis.TBKit=globalThis.TBKit||{util:{}};var oe=TBKit.util.exportCsv;TBKit.util.exportCsv=function(){exp++;};__complaintExportCurrent();TBKit.util.exportCsv=oe;ToolBox.copyText=ot;document.getElementById('__tbProbe').textContent='CPYEMPTY '+((copied===null&&exp===0)?'OK':'BAD copy='+copied+' exp='+exp);"],
  "expect": ["CPYEMPTY OK"],
  "ref": "空输入拦截回归：无投诉内容时复制报告与导出明细 CSV 都必须被阻止（不写剪贴板、不触发下载）；旧版空输入仍复制“0 条报告”。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(){},exportTable:function(){}},chart:{},matrix:{},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}},diffBox:function(){}};document.getElementById('complaintText').value='配送太慢了，等了三天';calc();var cap=null;var ot=ToolBox.copyText;ToolBox.copyText=function(t){cap=String(t);};copyReport();ToolBox.copyText=ot;var ok=cap&&cap.indexOf('Complaint Analysis Report')>=0&&cap.indexOf('Total complaints: 1')>=0;document.getElementById('__tbProbe').textContent='CPYEN '+((ok)?'OK':'BAD '+String(cap).slice(0,80));"],
  "expect": ["CPYEN OK"],
  "ref": "英文态复制回归：isEn=true 时报告标题与总数走英文文案（Complaint Analysis Report / Total complaints: 1），不再硬编码中文报告。"
},

{
  "slug": "service/response-time",
  "clicks": ["var a=__csvCell('=1+1'),b=__csvCell('-3'),c=__csvCell('5'),d=__csvCell('@x');var ok=/^\"'=/.test(a)&&/^\"'-/.test(b)&&c==='\"5\"'&&/^\"'@/.test(d);document.getElementById('__tbProbe').textContent='RTCSV '+(ok?'OK':'BAD '+[a,b,c,d].join('|'));"],
  "expect": ["RTCSV OK"],
  "ref": "第303批：CSV 单元格对 = + - @ 开头内容前置单引号，防电子表格公式注入；普通数值不加前缀。"
},
{
  "slug": "service/response-time",
  "clicks": ["tickets=[{id:'T001',resp:5,solve:60,status:'resolved'},{id:'T003',resp:8,solve:70,status:'resolved'}];renderList();addTicket();var ids=tickets.map(function(t){return t.id;});var ok=ids.length===3&&ids[2]==='T004'&&new Set(ids).size===3;document.getElementById('__tbProbe').textContent='RTID '+(ok?'OK':'BAD '+ids.join(','));"],
  "expect": ["RTID OK"],
  "ref": "第303批：新增工单号按现有最大编号+1并查重，删除中间项后不再重复。"
},
{
  "slug": "service/response-time",
  "clicks": ["tickets=[{id:'T001',resp:5,solve:60,status:'resolved'}];renderList();updateTicket(0,'resp','-5');var src=String(__response_timeExport),ex=String(__response_timeExtras),rp=String(__response_timeRender);var ok=tickets[0].resp===-5&&/invalid/.test(src)&&/__tickets/.test(ex)&&/JSON.parse/.test(rp);document.getElementById('__tbProbe').textContent='RTNEG '+(ok?'OK':'BAD '+tickets[0].resp);"],
  "expect": ["RTNEG OK"],
  "ref": "第303批：负时长保留为负值并在导出中标 invalid（不与空值混同）；历史写入完整工单数组并在回放时解析，旧记录提示不完整。"
},
{
  "slug": "service/csat-score",
  "inputs": {"s5":"50","s4":"30","s3":"12","s2":"5","s1":"3"},
  "clicks": ["var rows=null,prev=globalThis.TBKit;globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(f,r){rows=r;},exportTable:function(){}},history:{list:function(){return [{t:Date.now(),d:{s5:'1'}}];}}};try{__csat_scoreExport();}finally{globalThis.TBKit=prev;}var s=rows?JSON.stringify(rows):'';var ok=s.indexOf('CSAT (%)')>=0&&s.indexOf('80.0')>=0&&s.indexOf('Total ratings')>=0&&s.indexOf('History')>=0&&s.indexOf('cross-period')>=0;document.getElementById('__tbProbe').textContent='CSATEXP '+((ok)?'OK':'BAD '+s.slice(0,160));"],
  "expect": ["CSATEXP OK"],
  "ref": "CSAT 导出改为当前有效结果的完整指标+五档人数+单独标识历史，不再只导出历史表；示例100条 CSAT=80.0%。"
},
{
  "slug": "service/script-template",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/service/script-template.html','utf8');var ok=h.indexOf('button type=\"button\" class=\"script-card\"')>=0&&h.indexOf(':focus-visible')>=0&&h.indexOf('<div class=\"script-card\"')<0;document.getElementById('__tbProbe').textContent='STBTN '+(ok?'OK':'BAD');"],
  "expect": ["STBTN OK"],
  "ref": "话术卡片改为原生 button，可 Tab 聚焦并用 Enter/Space 触发 useScript。"
},
{
  "slug": "service/complaint-analysis",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/service/complaint-analysis.html','utf8');var ok=catDisplay('__unclassified')==='其他（未分类）'&&h.indexOf('__e(catDisplay(c.cat))')>=0&&h.indexOf('__e(catDisplay(c.key))')>=0;document.getElementById('__tbProbe').textContent='CUNCL '+(ok?'OK':'BAD '+catDisplay('__unclassified'));"],
  "expect": ["CUNCL OK"],
  "ref": "未分类投诉在图表和明细只显示「其他（未分类）」，不暴露内部键 __unclassified。"
}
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
        console.log("❌ " + c.slug + " [" + (c.expect && c.expect[0]) + "]  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== service calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
