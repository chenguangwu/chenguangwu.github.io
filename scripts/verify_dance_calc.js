#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "dance/bpm-rhythm",
  "inputs": {
    "bpm": "150",
    "beatsPerBar": "4",
    "beatsPerMove": "4",
    "duration": "60"
  },
  "expect": [
    "400.0 节拍间隔"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dance/choreography-timeline",
  "inputs": {
    "bpm": "123",
    "segCount": "6",
    "barsPerSeg": "4",
    "startTime": "0",
    "segName'+i+'": "'+name+'"
  },
  "expect": [
    "7.80秒"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dance/choreography-timeline",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/choreography-timeline.html','utf8');var bad=['exportTable(\\'#choreography_timelineTable\\'','Verdict','__tbScore','__choreography_timelineScore','未通过','Validity trend','有效性趋势'].some(function(k){return h.indexOf(k)>=0;});var csv=/TBKit\\.util\\.exportCsv\\('choreography-timeline\\.csv',rows\\)/.test(h);var debounce=/__chEditTimer=setTimeout\\(function\\(\\)\\{__chEditTimer=null;try\\{__choreography_timelineExtras\\(\\)/.test(h);var ok=!bad&&csv&&debounce;document.getElementById('__tbProbe').textContent='CHSRC '+(ok?'OK':'BAD bad='+bad+' csv='+csv+' debounce='+debounce);"],
  "expect": ["CHSRC OK"],
  "ref": "第867批：CSV 导出当前分段快照而非历史表；历史移除误导性通过/未通过 verdict 与有效性趋势；段名/描述编辑经 700ms 防抖补记历史（旧实现只包装 generate()，直接编辑段落不产生新快照）。"
},
{
  "slug": "dance/choreography-timeline",
  "inputs": {"bpm":"120","segCount":"3","barsPerSeg":"4","timeSig":"4","startTime":"0"},
  "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportCsv:function(fn,rows){__cap=rows;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};document.getElementById('segName1').value='我的中段';document.getElementById('segDesc1').value='转身定格';updateResult();__choreography_timelineExport();var rows=__cap;var r1=rows[1]||[],r2=rows[2]||[],r3=rows[3]||[];var ok=rows.length===6&&r1[3]==='0:00.0'&&r1[4]==='0:08.0'&&r2[4]==='0:16.0'&&r3[4]==='0:24.0'&&r2[1]==='我的中段'&&r2[2]==='转身定格'&&rows[5][1]==='0:24.0'&&segState[1].name==='我的中段';document.getElementById('__tbProbe').textContent='CHEXPORT '+(ok?'OK':'BAD rows='+JSON.stringify(rows));"],
  "expect": ["CHEXPORT OK"],
  "ref": "第867批：当前快照 CSV 逐段含名称/动作/起止时间/小节/拍号/BPM；编辑段落后 segState 同步、导出反映当前内容（旧导出抓历史表，可能缺编辑）。bpm120/4-4/4 小节 ⇒ 段时长 8.0s，总时长 24.0s。"
},
{
  "slug": "dance/flexibility-test",
  "inputs": {
    "reach": "18",
    "age": "25"
  },
  "expect": [ "18.0 成绩" ],
  "ref": "auto-restore"
},
{
  "slug": "dance/flexibility-test",
  "inputs": {"reach": "18", "age": "25"},
  "clicks": ["calc();var html=document.getElementById('result').innerHTML;var zones=(html.match(/flex-zone\" style=\"width:([\\d.]+%)/g)||[]).map(function(s){return s.match(/([\\d.]+%)/)[1];});var m=html.match(/flex-marker\" style=\"left:([\\d.]+%)/);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/flexibility-test.html','utf8');var ageOk=/id=\"age\"[^>]*min=\"6\"[^>]*max=\"69\"/.test(src);var ok=zones.length===5&&Math.abs(parseFloat(zones[0])-29.59)<0.01&&Math.abs(parseFloat(zones[1])-30.61)<0.01&&Math.abs(parseFloat(zones[2])-15.31)<0.01&&Math.abs(parseFloat(zones[3])-15.31)<0.01&&Math.abs(parseFloat(zones[4])-9.18)<0.01&&m&&Math.abs(parseFloat(m[1])-80.61)<0.01&&ageOk;document.getElementById('__tbProbe').textContent='FTGEO '+(ok?'OK':'BAD zones='+zones.join(',')+' marker='+(m&&m[1])+' ageOk='+ageOk);"],
  "expect": ["FTGEO OK"],
  "ref": "第866批：色带分段宽度须与等级阈值区间（较差1–30/一般30–60/及格60–75/良好75–90/优秀90–99）按 P1–P99 比例尺对齐；标记位置按 (P−1)/98 映射；年龄输入控件范围与计算校验 6–69 一致（旧实现带宽 10/20/30/15/25、标记 left=P%、控件 min5/max70）。"
},
{
  "slug": "dance/flexibility-test",
  "inputs": {"reach": "18", "age": "5"},
  "clicks": ["calc();"],
  "expect": ["年龄须为 6–69 的整数"],
  "ref": "第866批：年龄 5 低于校验下界，必须拒绝；与控件 6–69 范围一致。"
},
{
  "slug": "dance/partner-distance",
  "inputs": {
    "armSpan1": "173",
    "armSpan2": "160",
    "margin": "10"
  },
  "expect": [ "5.0 cm" ],
  "ref": "auto-restore"
},
{
  "slug": "dance/rotation-stability",
  "inputs": {
    "rotations": "11",
    "time": "4",
    "height": "165"
  },
  "expect": [
    "17.28"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dance/rotation-stability",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/rotation-stability.html','utf8');var th=(h.match(/<th scope=\"col\">/g)||[]).length;var tb=h.match(/<tbody>[\\s\\S]*?<\\/tbody>/)[0];var tds=(tb.match(/<td>/g)||[]).length;var bad=['需扶持','__tbScore','__rotation_stabilityScore','未通过','Verdict','exportTable(#rotation_stabilityTable','有效性趋势','Validity trend'].some(function(k){return h.indexOf(k)>=0;});var snap=h.indexOf('var __rotSnapshot=null')>=0&&h.indexOf(\"TBKit.util.exportCsv('rotation-stability.csv', rows)\")>=0;var ok=th===3&&tds===15&&!bad&&snap;document.getElementById('__tbProbe').textContent='ROTTABLE '+(ok?'OK':'BAD th='+th+' tds='+tds+' bad='+bad+' snap='+snap);"],
  "expect": ["ROTTABLE OK"],
  "ref": "第867批：参考表统一三列（圈数/4秒、角速度、说明），5 行各 3 格；旧四列缺格错位与「需扶持」无依据能力判断移除；导出改为当前快照 exportCsv，历史表不再被导出、不按错误词打通过/未通过结论，有效性趋势图移除。"
},
{
  "slug": "dance/rotation-stability",
  "inputs": {"rotations": "11", "time": "4", "height": "165"},
  "clicks": ["calc();var s=__rotSnapshot;var ok=s&&String(s.rr)==='11'&&String(s.rt)==='4'&&String(s.rh)==='165'&&Math.abs(s.omega-17.279)<0.01&&Math.abs(s.stability-34.652)<0.05&&Math.abs(s.dizzyRisk-72.185)<0.1;document.getElementById('__tbProbe').textContent='ROTSNAP '+(ok?'OK':'BAD '+JSON.stringify(s));"],
  "expect": ["ROTSNAP OK"],
  "ref": "第867批：快照由当前已验证计算结果缓存（ω=2π×11/4=17.279 rad/s，初级×定点 ⇒ 稳定指数 34.65、眩晕提示分 72.19）；旧实现导出历史表且 Verdict 与稳定指数/眩晕分无关。"
},
{
  "slug": "dance/tester-4",
  "afterLoad": true,
  "inputs": {
    "gender": "m",
    "age": "28",
    "score": "15"
  },
  "expect": [
    "参考百分位： P50",
    "男性，28 岁使用 24 岁组"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dance/tester-4",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/tester-4.html','utf8');var ages=(h.match(/['\"]age['\"]\\s*:\\s*['\"]([^'\"]+)['\"]/g)||[]).map(function(s){return s.match(/['\"]([^'\"]+)['\"]$/)[1];});var bad=ages.filter(function(a){var n=Number(a);return !Number.isInteger(n)||n<6||n>69;});var ok=ages.length===4&&bad.length===0;document.getElementById('__tbProbe').textContent='T4PRESET '+(ok?'OK':'BAD ages='+ages.join(','));"],
  "expect": ["T4PRESET OK"],
  "ref": "第866批：预设年龄必须落在页面自身校验范围（6–69 整数）；旧预设「小规模/大规模」填 12.5、37.5 直接触发年龄错误，无法出结果。"
},
{
  "slug": "dance/tester-4",
  "inputs": {"gender": "m", "age": "12.5", "score": "15"},
  "clicks": ["calc();"],
  "expect": ["年龄须为 6–69 的整数"],
  "ref": "第866批：半岁年龄不被接受；校验口径与输入控件 6–69 整数一致。"
},
{
  "slug": "dance/assessor-csat-1",
  "inputs": {},
  "clicks": ["document.getElementById('d_teach').value='5';document.getElementById('d_curr').value='4';document.getElementById('d_prog').value='5';document.getElementById('d_venue').value='4';document.getElementById('d_serv').value='5';calc()"],
  "expect": [
    "4.65 / 5.0 分",
    "教学质量 5.0分 1.25",
    "评估优秀"
  ],
  "ref": "五维 <select id=\"d_<key>\"> 由 renderInputs() 拼 innerHTML 生成（静态无 id ⇒ clicks 按 d_teach/d_curr/d_prog/d_venue/d_serv 赋值后调 calc()）：加权 5×0.25+4×0.20+5×0.25+4×0.15+5×0.15 = 1.25+0.80+1.25+0.60+0.75 = 4.65 ⇒ 优秀。高分提示只陈述综合结果，不再由总分反推“各维度均衡”。"
},
{
  "slug": "dance/assessor-csat-1",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/assessor-csat-1.html','utf8');var labelFor=(h.match(/for=\"'\\+ctrlId\\+'\"/g)||[]).length;var ariaDesc=(h.match(/aria-describedby=\"'\\+hintId\\+'\"/g)||[]).length;var hintIds=(h.match(/id=\"'\\+hintId\\+'\"/g)||[]).length;var bad=/各维度表现均衡|__tbScore/.test(h);var ok=labelFor===2&&ariaDesc===2&&hintIds===2&&!bad;document.getElementById('__tbProbe').textContent='CSATA1 '+(ok?'OK':'BAD for='+labelFor+' aria='+ariaDesc+' hint='+hintIds+' bad='+bad);"],
  "expect": ["CSATA1 OK"],
  "ref": "第867批：两模式各 5 个控件标签以 for 精确关联、提示段以 aria-describedby 关联；导出口径按语言生成，不再夹英文 single rating/valid samples；移除无依据的“各维度均衡”结论。"
},
{
  "slug": "dance/assessor-csat-1",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/assessor-csat-1.html','utf8');var hasDraft=/var __csatDraft=\\{single:\\{\\},avg:\\{\\}\\}/.test(h);var hasPrev=/var __csatPrevMode='single'/.test(h);var savePrev=/function __csatSaveDraft\\(\\)\\{\\s*var mode=__csatPrevMode/.test(h);var order=/renderInputs\\(\\)\\{[\\s\\S]*__csatSaveDraft\\(\\);[\\s\\S]*__csatRestoreDraft\\(\\);/.test(h);var resetClear=/__csatDraft\\[mode\\]=\\{\\}/.test(h);var ok=hasDraft&&hasPrev&&savePrev&&order&&resetClear;document.getElementById('__tbProbe').textContent='CSATDRAFT '+(ok?'OK':'BAD draft='+hasDraft+' prev='+hasPrev+' savePrev='+savePrev+' order='+order+' reset='+resetClear);"],
  "expect": ["CSATDRAFT OK"],
  "ref": "第867批：单人与平均分模式分别维护草稿（__csatDraft 按 single/avg 分桶）；renderInputs 先按上一模式 __csatPrevMode 归档、重建后按当前模式回填；重置清空当前模式草稿。真机 Puppeteer 复现：single 填 5/4/5/4/3 切 avg 填 4.2×5，切回 single 回填 5/4/5/4/3、avg 回填 4.2×5；桩环境不支持重复 innerHTML 重建，故以源码审计为准。"
},
{
  "slug": "dance/assessor-csat-1",
  "inputs": {},
  "clicks": ["document.getElementById('mode').value='avg';renderInputs();['a_teach','a_curr','a_prog','a_venue','a_serv'].forEach(function(id){document.getElementById(id).value='3.5';});calc();var r=String(document.getElementById('res').innerHTML);var dispOk=r.indexOf('3.50')>=0;var levelOk=r.indexOf('良好')>=0&&r.indexOf('优秀')<0&&r.indexOf('合格')<0;['a_teach','a_curr','a_prog','a_venue','a_serv'].forEach(function(id){document.getElementById(id).value='2.5';});calc();var r2=String(document.getElementById('res').innerHTML);var ok=dispOk&&levelOk&&r2.indexOf('2.50')>=0&&r2.indexOf('合格')>=0&&r2.indexOf('良好')<0;document.getElementById('__tbProbe').textContent='CSATTHR '+(ok?'OK':'BAD r='+r.slice(0,80)+' r2='+r2.slice(0,80));"],
  "expect": ["CSATTHR OK"],
  "ref": "第867批：平均分限一位小数；评级与展示按同一规则（两位小数四舍五入后的综合分）比较阈值，避免展示 3.50 却判良好/展示 2.50 却判合格的口径分裂；3.5→良好、2.5→合格。"
},
{
    "slug": "dance/partner-distance",
    "inputs": {"armSpan1":"170","armSpan2":"160","danceType":"salsa","moveType":"closed","margin":"10"},
    "expect": ["24% 几何占比"],
    "ref": "第865批：余量从理论间距中扣除，偏紧时应减小余量而不是增大；萨尔萨闭式 10 cm 余量舒适指数低于 50%。"
  },
  {
    "slug": "dance/partner-distance",
    "inputs": {"armSpan1":"170","armSpan2":"160","danceType":"salsa","moveType":"closed","margin":"0"},
    "expect": ["36% 几何占比"],
    "ref": "第865批：余量已为 0 时不能再提示减小余量，应改为选择更宽松持握。"
  },
  {
    "slug": "dance/bpm-rhythm",
    "inputs": {"bpm":"-30","beatsPerBar":"4","beatsPerMove":"4","duration":"60"},
    "clicks": ["calc();toggleMetronome();document.getElementById('__tbProbe').textContent='TB865B '+((metroTimer===null)?'OK':'BAD');"],
    "expect": ["TB865B OK","BPM 需为 40–240"],
    "ref": "第865批：节拍器独立读取输入，旧实现负 BPM 仍启动定时器；现与 calc 共用 40–240 校验，非法值不启动且提示。"
  },
  {
    "slug": "dance/bpm-rhythm",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/bpm-rhythm.html','utf8');var soundStrong=/playClick\\(pos%bpb===0\\)/.test(h);var visualStrong=/posInBar===0\\?'beat-dot strong'/.test(h);var oldSound=/playClick\\(pos===0\\)/.test(h);var ok=soundStrong&&visualStrong&&!oldSound;document.getElementById('__tbProbe').textContent='BPMSTRONG '+(ok?'OK':'BAD sound='+soundStrong+' visual='+visualStrong+' old='+oldSound);"],
    "expect": ["BPMSTRONG OK"],
    "ref": "第867批：强拍音与视觉强拍同按小节位置判定——每小节首拍（pos%bpb===0）给 880Hz，其余弱拍 440Hz；旧实现音频只在四小节总长度的第 0 拍响强拍，第 5、9、13 拍与视觉强拍不一致。"
  },
  {
    "slug": "dance/bpm-rhythm",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/bpm-rhythm.html','utf8');var floorEn=/completed beat intervals = floor\\(duration × BPM ÷ 60\\)/i.test(h);var noRound=!/Math\\.round|totalBeats/.test(h);var ok=floorEn&&noRound;document.getElementById('__tbProbe').textContent='BPMFORMULA '+(ok?'OK':'BAD floor='+floorEn+' noRound='+noRound);"],
    "expect": ["BPMFORMULA OK"],
    "ref": "第867批：英文公式与实际取整统一为 floor（完成拍间隔向下取整、含起始拍 +1、完整小节 floor）；旧英文写 Math.round 且用未定义的 totalBeats 名称，与 calc 的 Math.floor(dur×beatsPerSec+1e-9) 不一致。"
  },
  {
    "slug": "dance/bpm-rhythm",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/bpm-rhythm.html','utf8');var helper=/function __bpmBtnLabel\\(running\\)/.test(h);var stopUse=/stopMetronome\\(\\)\\{[\\s\\S]*__bpmBtnLabel\\(false\\)/.test(h);var startUse=/__bpmBtnLabel\\(true\\)/.test(h);var hardCoded=/textContent='[⏸▶] (停止|启动)节拍器'/.test(h);var ok=helper&&stopUse&&startUse&&!hardCoded;document.getElementById('__tbProbe').textContent='BPMBTN '+(ok?'OK':'BAD helper='+helper+' stop='+stopUse+' start='+startUse+' hard='+hardCoded);"],
    "expect": ["BPMBTN OK"],
    "ref": "第867批：启停按钮文案由 __bpmBtnLabel(running) 按当前语言与运行状态生成；主动停止、参数失效自动停止、启动后均不再写死中文“停止/启动节拍器”。"
  },
  {
    "slug": "dance/partner-distance",
    "inputs": {"armSpan1":"170","armSpan2":"160","danceType":"salsa","moveType":"closed","margin":"0"},
    "clicks": ["calc();var R=document.getElementById('dancerR');var line=document.getElementById('distLine');var c=document.getElementById('trajCircle');var rl=parseFloat(R.style.left),ll=parseFloat(line.style.left),lw=parseFloat(line.style.width),cw=parseFloat(c.style.width);var ok=Math.abs((rl-ll)-lw)<0.01&&Math.abs(cw-lw)<0.01&&lw>14;document.getElementById('__tbProbe').textContent='PDGEO '+(ok?'OK':'BAD rl='+rl+' ll='+ll+' lw='+lw+' cw='+cw);"],
    "expect": ["PDGEO OK"],
    "ref": "第866批：舞者位置、线段端点、轨迹圆共用同一缩放坐标；右舞者左缘=线段右端点，轨迹圆直径=2×半径×同一缩放（旧实现右舞者固定在 right:20px、圆按线长×0.8 绘制）。"
  },
  {
    "slug": "dance/partner-distance",
    "clicks": ["document.getElementById('armSpan1').value='';calc();document.getElementById('armSpan1').value='170';calc();var R=document.getElementById('dancerR');var line=document.getElementById('distLine');var lw=parseFloat(line.style.width);var ok=!!R&&lw>=14;document.getElementById('__tbProbe').textContent='PDREC '+(ok?'OK':'BAD lw='+lw);"],
    "expect": ["PDREC OK"],
    "ref": "第866批：非法输入只清数值/轨迹、不删示意图骨架；恢复有效输入后舞者、线段、标签仍可见（旧实现 __pdClear 清空 distVis.innerHTML，恢复后 updateVis 因找不到线/标签提前返回）。"
  },
  {
    "slug": "dance/tester-4",
    "inputs": {"age":"5","score":"15"},
    "clicks": ["calc();var bad=!__tester4Valid&&__t4Current.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/tester-4.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='T4V '+(bad&&exp?'OK':'BAD');"],
    "expect": ["T4V OK"],
    "ref": "年龄越界拒绝态快照清空：导出不再读限长历史表，改走当前快照 exportCsv；无效态不写历史。"
  },
  {
    "slug": "dance/tester-4",
    "inputs": {"age":"25","score":"15","gender":"m"},
    "clicks": ["calc();var ok=__tester4Valid===true&&__t4Current.length===6&&__t4Current[1][0]==='性别';document.getElementById('__tbProbe').textContent='T4VK '+(ok?'OK':'BAD');"],
    "expect": ["T4VK OK"],
    "ref": "合法输入快照含表头与性别/年龄/成绩/百分位/评级行。"
  },
  {
    "slug": "dance/flexibility-test",
    "inputs": {"reach":"99","age":"25"},
    "clicks": ["calc();var bad=__fxCurrent.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/flexibility-test.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='FXV '+(bad&&exp?'OK':'BAD');"],
    "expect": ["FXV OK"],
    "ref": "成绩越界拒绝态快照清空；导出走当前快照，不读历史表。"
  },
  {
    "slug": "dance/flexibility-test",
    "inputs": {"reach":"99","age":"25"},
    "clicks": ["var exp=0,toast=0;ToolBox.showToast=function(){toast++;};TBKit={util:{isEn:function(){return false;},exportCsv:function(){exp++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();__flexibility_testExport();var ok=toast===1&&exp===0&&__flexValid===false&&__fxCurrent.length===0;document.getElementById('__tbProbe').textContent='FXVG '+((ok)?'OK':'BAD toast='+toast+' exp='+exp+' valid='+__flexValid);"],
    "expect": ["FXVG OK"],
    "ref": "第868批：柔韧测试成绩越界时导出拒绝并给出本地化提示，不调用 exportCsv、不输出旧快照。"
  },
  {
    "slug": "dance/flexibility-test",
    "inputs": {"reach":"15","age":"25","gender":"male"},
    "clicks": ["calc();var ok=__fxCurrent.length===6&&__fxCurrent[1][0]==='参考百分位';document.getElementById('__tbProbe').textContent='FXVK '+(ok?'OK':'BAD');"],
    "expect": ["FXVK OK"],
    "ref": "合法输入快照含表头与百分位/成绩/年龄/性别/评级行。"
  },
  {
    "slug": "dance/partner-distance",
    "inputs": {"armSpan1":"100","armSpan2":"160","danceType":"salsa","moveType":"closed","margin":"10"},
    "clicks": ["calc();var bad=!__pdValid&&__pdCurrent.length===0;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/partner-distance.html','utf8');var exp=src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='PDV '+(bad&&exp?'OK':'BAD');"],
    "expect": ["PDV OK"],
    "ref": "臂展越界拒绝态：有效标志 false、快照清空，复制/导出/历史均不沿用旧结果；导出走当前快照。"
  },
  {
    "slug": "dance/partner-distance",
    "inputs": {"armSpan1":"170","armSpan2":"160","danceType":"salsa","moveType":"closed","margin":"10"},
    "clicks": ["calc();var ok=__pdValid===true&&__pdCurrent.length===10&&__pdCurrent[1][0]==='舞种';document.getElementById('__tbProbe').textContent='PDVK '+(ok?'OK':'BAD');"],
    "expect": ["PDVK OK"],
    "ref": "合法输入快照含表头与舞种/持握/臂展/间距/半径/范围/占比行。"
  },
  {
    "slug": "dance/partner-distance",
    "inputs": {"armSpan1":"170","armSpan2":"160","danceType":"salsa","moveType":"closed","margin":"10"},
    "clicks": ["var files=['choreography-timeline.html','tester-4.html','flexibility-test.html','partner-distance.html','rotation-stability.html','bpm-rhythm.html'];var bad=files.filter(function(f){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/'+f,'utf8');return h.indexOf('Verdict')>=0||h.indexOf('__tbScore')>=0||h.indexOf('有效性趋势')>=0||h.indexOf('Validity trend')>=0||h.indexOf('exportTable(')>=0;});document.getElementById('__tbProbe').textContent='DANCEHIST '+((bad.length===0)?'OK':'BAD '+bad.join(','));"],
    "expect": ["DANCEHIST OK"],
    "ref": "六个舞蹈工具均不得再记录/渲染 __tbScore、通过未通过结论或有效性趋势，也不得导出历史表（exportTable）：历史只保留输入与语义结果，当前结果导出走快照。"
  },
  {
    "slug": "dance/choreography-timeline",
    "inputs": {"bpm":"0","segCount":"2","barsPerSeg":"4","timeSig":"4","startTime":"0"},
    "clicks": ["var cc=0,cx=0;ToolBox.copyText=function(){cc++;};TBKit={util:{isEn:function(){return false;},exportCsv:function(){cx++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};generate();exportTimeline();__choreography_timelineExport();var r=String(document.getElementById('result').innerHTML);var ok=r.indexOf('BPM 须为 40–240')>=0&&cc===0&&cx===0;var carry=fmtTime(59.96)==='1:00.0'&&fmtTime(119.95)==='2:00.0';document.getElementById('__tbProbe').textContent='CHINV '+((ok&&carry)?'OK':'BAD ok='+ok+' carry='+carry+' cc='+cc+' cx='+cx);"],
    "expect": ["CHINV OK"],
    "ref": "第868批：BPM 非法时 generate 提示错误，文本复制与 CSV 导出均被拒绝且不调用；时间格式 59.96s/119.95s 正确进位为 1:00.0/2:00.0。"
  },
  {
    "slug": "dance/rotation-stability",
    "inputs": {"rotations":"0","time":"4","height":"165"},
    "clicks": ["var exp=0,cop=0,toast=0,rec=0;ToolBox.showToast=function(){toast++;};ToolBox.copyText=function(){cop++;};TBKit={util:{isEn:function(){return false;},exportCsv:function(){exp++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){rec++;},mount:function(){}},preset:{bar:function(){}}};calc();copyResult();__rotation_stabilityExport();var ok=__rotSnapshot===null&&exp===0&&cop===0&&toast>=2&&rec===0;document.getElementById('__tbProbe').textContent='ROTGUARD '+(ok?'OK':'BAD snap='+__rotSnapshot+' exp='+exp+' cop='+cop+' toast='+toast+' rec='+rec);"],
    "expect": ["ROTGUARD OK"],
    "ref": "第868批：旋转圈数非法时 calc 清空快照，复制/导出给本地化提示不输出旧结果，历史不记录错误态。"
  },
  {
    "slug": "dance/bpm-rhythm",
    "inputs": {"bpm":"120","beatsPerBar":"4","beatsPerMove":"1","duration":"10"},
    "clicks": ["var cap=null,toast=0;ToolBox.showToast=function(){toast++;};TBKit={util:{isEn:function(){return false;},exportCsv:function(fn,rows){cap=rows;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};document.getElementById('bpm').value='0';calc();var snapNull=__bpmSnapshot===null&&__bpmValid===false;copyResult();var copyGuard=toast===1;__bpm_rhythmExport();var expGuard=toast===2&&cap===null;document.getElementById('bpm').value='120';calc();__bpm_rhythmExport();var csvOk=cap&&cap[1][1]==='120'&&cap[5][1]==='500.00'&&cap[6][1]==='2.000'&&cap[9][1]==='20'&&cap[10][1]==='21'&&cap[11][1]==='5'&&cap[13][1]==='20';var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dance/bpm-rhythm.html','utf8');var clean=src.indexOf('__tbScore')<0&&src.indexOf('Verdict')<0&&src.indexOf('有效性趋势')<0&&src.indexOf('exportTable')<0&&src.indexOf('__bpmSnapshot')>=0;document.getElementById('__tbProbe').textContent='BPMCSV '+((snapNull&&copyGuard&&expGuard&&csvOk&&clean)?'OK':'BAD snap='+snapNull+' copy='+copyGuard+' exp='+expGuard+' csv='+csvOk+' clean='+clean);"],
    "expect": ["BPMCSV OK"],
    "ref": "第868批：BPM 非法时清空快照，复制/导出拒绝且不写历史；合法时导出当前计算结果（10s@120BPM ⇒ 500ms/拍、2s/小节、20 拍间隔、21 次击打、5 完整小节、20 动作），历史不再导出或输出 __tbScore/Verdict/有效性趋势。"
  },
  {
    "slug": "dance/bpm-rhythm",
    "inputs": {"bpm":"120","beatsPerBar":"4","beatsPerMove":"1","duration":"10"},
    "clicks": ["var rec=null;TBKit={util:{isEn:function(){return false;},exportCsv:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(r){rec=r;},mount:function(){}},preset:{bar:function(){}}};calc();document.getElementById('result').textContent='完成 20 个拍间隔';__bpm_rhythmSnap=function(){return {bpm:'120',beatsPerBar:'4',beatsPerMove:'1',duration:'10'};};__bpm_rhythm_last=0;__bpm_rhythmExtras();var ok=rec&&rec.bpm==='120'&&rec.beatsPerBar==='4'&&rec.duration==='10'&&rec.__tbScore===undefined&&Object.keys(rec).indexOf('__tbScore')<0&&String(rec['结果']).indexOf('完成 20 个拍间隔')>=0;document.getElementById('__tbProbe').textContent='BPMHIST '+((ok)?'OK':'BAD '+JSON.stringify(rec));"],
    "expect": ["BPMHIST OK"],
    "ref": "第868批：BPM 合法结果记入历史仅保存输入与语义结果，不附加 __tbScore/通过结论。"
  },
  {
    "slug": "dance/assessor-csat-1",
    "clicks": ["TBKit={util:{isEn:function(){return true;},exportTable:function(){}},chart:null};['d_teach','d_prog','d_serv'].forEach(function(id){document.getElementById(id).value='5';});['d_curr','d_venue'].forEach(function(id){document.getElementById(id).value='4';});calc();var r=String(document.getElementById('res').innerHTML);var ok=r.indexOf('Excellent')>=0&&r.indexOf('优秀')<0&&r.indexOf('Teaching Quality')>=0&&r.indexOf('教学质量')<0&&r.indexOf('Composite score:')>=0&&r.indexOf('综合评分')<0;document.getElementById('__tbProbe').textContent='CSATEN '+((ok)?'OK':'BAD '+r.slice(0,200));"],
    "expect": ["CSATEN OK"],
    "ref": "第868批：英文态下动态结果（评级、维度名、标签、建议）本地化，不夹中文优秀/教学质量/综合评分；评级内部仍保留中文键供导出映射。"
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
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== dance calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
