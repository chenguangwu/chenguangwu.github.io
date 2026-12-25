#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "ceramics/clay-shrinkage",
  "inputs": {
    "wet": "150",
    "dry": "135",
    "fired": "120",
    "targetFired": "200",
    "totalShrink": "18"
  },
  "clicks": [
    "calc();calcReverse()"
  ],
  "expect": [
    "20.00%",
    "10.00%",
    "11.11%",
    "243.90"
  ],
  "ref": "S干=(150−135)/150=10.00%、S烧=(135−120)/135=11.11%、S总=(150−120)/150=20.00%（独立复算）；反向 L₀=L₂/(1−S总)=200/(1−0.18)=243.90 mm。默认 120/112/100 ⇒ 6.67% / 10.71% / 16.67%、L₀=116.28 ⇒ 四个锚点全不命中。原 expect「公式」是 calcReverse 的 step-line 标签常量（默认态同样渲染）⇒ 已替换。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "inputs": {"wet":"100","dry":"120","fired":"130"},
  "clicks": ["calc();"],
  "expect": ["尺寸需满足 湿坯 ≥ 干坯 ≥ 烧成"],
  "ref": "注入 100/120/130（干坯大于湿坯、烧成大于干坯），calc() 报「尺寸需满足 湿坯 ≥ 干坯 ≥ 烧成」且不产生 .big-result；默认 120/112/100 合法 ⇒ 不含该错误串。"
},
{
  "slug": "ceramics/glaze-ratio",
  "inputs": {
    "totalW": "1500"
  },
  "clicks": ["calc();"],
  "expect": [
    "375.0"
  ],
  "ref": "1500g × 石英 25% = 375.0g；strict 默认口径合计 100% 不触发归一化提示。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "inputs": {"wet":"100","dry":"120","fired":"130"},
  "clicks": ["calc();"],
  "expect": ["尺寸需满足 湿坯 ≥ 干坯 ≥ 烧成"],
  "ref": "注入 100/120/130（干坯大于湿坯、烧成大于干坯），calc() 报「尺寸需满足 湿坯 ≥ 干坯 ≥ 烧成」且不产生 .big-result；默认 120/112/100 合法 ⇒ 不含该错误串。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["MATS[4].pct='-5';calc();"],
  "expect": [
    "比例须为 0–100 的有限数"
  ],
  "ref": "第 5 项氧化锌比例注入 -5，calc() 逐行校验后列出「第 5 项「氧化锌」比例须为 0–100 的有限数（当前 -5）」并清空称量表；默认全 0–100 合法 ⇒ 不出现该文案。"
},
{
  "slug": "ceramics/glaze-temp",
  "inputs": {
    "coneTargetTemp": "1150"
  },
  "expect": [
    "最接近测温锥：3 · 1152°C · 中温"
  ],
  "ref": "改用页面真实计算输入：#coneTargetTemp（默认 1200，oninput=__coneLookup）。注入 1150 ⇒ 与 CONES 最近的锥 4（1142°C，中温），差值 +8°C（「高于锥号 4（1142°C）8°C」）、华氏 ≈2102.0 °F。原断言「1060°C」是默认全量表 CONES 的常量行（锥 01），与输入无关 ⇒ 零判别力，且该页本就有可注入的计算器，无需以 no_inputs 兜底。"
},
{
  "slug": "ceramics/glaze-temp",
  "inputs": {"coneTargetTemp": "1200"},
  "clicks": ["__coneLookup();var r=document.getElementById('coneLookupResult').innerHTML;document.getElementById('__tbProbe').textContent='GTCALC '+((r.indexOf('锥号 5½')>=0&&r.indexOf('1203')>=0&&r.indexOf('2192.0')>=0)?'OK':'BAD');"],
  "expect": ["GTCALC OK"],
  "ref": "1200℃ 反查（Orton SSB 60°C/h 表）最近锥号 5½（1203℃，低 3℃），华氏 2192.0°F；锁定页面真实反查口径与官方表值。"
},
{
  "slug": "ceramics/glaze-temp",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/glaze-temp.html','utf8');var ok=h.indexOf(\"en?'RT→200°C':'室温→200°C'\")>=0;document.getElementById('__tbProbe').textContent='GTSTAGE '+(ok?'OK':'BAD');"],
  "expect": ["GTSTAGE OK"],
  "ref": "英文态阶段表首行温度区间须结构化双语：en 用 RT→200°C，中文才用室温→200°C；此前首行温度硬编码中文并随导出混入英文 CSV。"
},
{
  "slug": "ceramics/glaze-temp",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/glaze-temp.html','utf8');var bad=/钾长石|膨胀系数|成熟度可控|1220–1260|推荐上限/.test(h);document.getElementById('__tbProbe').textContent='GTCLAIM '+(bad?'BAD':'OK');"],
  "expect": ["GTCLAIM OK"],
  "ref": "页面不得残留虚构釉方输入、坯釉膨胀系数判断、釉面成熟度容差结论或无依据的过烧/欠烧阈值宣称；越界承诺已删除并降级为参考口径。"
},
{
  "slug": "ceramics/kiln-firing",
  "clicks": ["switchTab('porcelain');"],
  "expect": [
    "峰值温度 1300°C; 可计算段：升温 18.3 h + 保温 2.5–3.0 h + 慢冷 6.3 h = 约 27.0–27.5 小时（不含自然冷却段）。"
  ],
  "ref": "独立复算 porcelain：升温 (150−25)/50=2.5 +(600−150)/70=6.43 +(950−600)/100=3.5 +(1100−950)/50=3 +(1300−1100)/70=2.86 =18.29，保温 排湿1.5+氧化0.5+高保温0.5~1=2.5~3，慢冷 (1300−800)/80=6.25，合计 27.04~27.54 ⇒ 27.0–27.5 h；自然冷却未计入。switchTab() 切到 porcelain 后 render() 由 __kfEstimate 逐段按温度区间÷速率计保温，不再取静态 totalDesc。"
},
{
  "slug": "ceramics/wheel-speed",
  "inputs": {
    "diameter": "23"
  },
  "expect": [
    "0.230"
  ],
  "ref": "auto-restore"
}
,
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["MATS.forEach(function(m){m.pct=0;});MATS[0].pct=90;calc();var h=String(document.getElementById('result').innerHTML);var w=document.getElementById('w_0');document.getElementById('__tbProbe').textContent='TB828G '+((h.indexOf('严格口径要求配方合计')>=0&&h.indexOf('按比例归一化')>=0&&h.indexOf('需加水量')<0&&w&&w.value==='—')?'OK':'BAD');"],
  "expect": ["TB828G OK"],
  "ref": "strict 口径下合计 90%：停算并提示切「按比例归一化」，列出补足/扣减表，称量输入置 —，不输出需加水量。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["document.getElementById('sumMode').value='normalize';document.getElementById('totalW').value='1000';MATS.forEach(function(m){m.pct=0;});MATS[0].pct=99.6;renderMats();calc();var h=String(document.getElementById('result').innerHTML);var w=document.getElementById('w_0').value;document.getElementById('__tbProbe').textContent='GNORM '+((h.indexOf('原始配方合计 99.6%')>=0&&h.indexOf('最大单料调整 0.40')>=0&&w==='1000.0 g')?'OK':'BAD');"],
  "expect": ["GNORM OK"],
  "ref": "用户切到 normalize 并确认：99.6% 饱和配方按比例缩放到 100%，单料 1000g，显示原始合计与最大调整 0.40 个百分点。"
},
{
  "slug": "ceramics/wheel-speed",
  "inputs": {"diameter":"23","maxRpm":"60"},
  "expect": ["超过设备最高 60 rpm", "可用转速 ≈ 60 rpm（设备限幅后）"],
  "ref": "第828批：23cm 开孔标准偏好理论约 90 rpm，设备最高 60 rpm 时限幅到 60；旧实现硬编码 30–320 且仍称推荐。现在显示理论/可用/实际/偏差并明确限幅，探针断超限说明与可用转速文案。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["MATS[0].pct='';calc();var w=document.getElementById('w_0');document.getElementById('__tbProbe').textContent='GBLANK '+((document.getElementById('result').innerHTML.indexOf('比例为必填')>=0&&w&&w.value==='—')?'OK':'BAD');"],
  "expect": ["GBLANK OK"],
  "ref": "清空第 1 项比例后必须报“比例为必填”并把称量表置 —；旧实现把空串 Number 成 0 继续，可能显示合格。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["calc();var w=document.getElementById('w_0');var before=w.value;document.getElementById('totalW').value='0';calc();document.getElementById('__tbProbe').textContent='GTOTAL '+((before!=='—'&&before!=='')?'BEFORE_OK':'BEFORE_BAD')+' '+((w.value==='—')?'CLEAR_OK':'CLEAR_BAD');"],
  "expect": ["GTOTAL BEFORE_OK CLEAR_OK"],
  "ref": "先算有效配方，再把总重设为 0：原先提前 return 保留上一批克数，现同步把所有称量输入置 —。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["MATS[0].name='<img src=x onerror=window.__inj=1>';renderMats();calc();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/glaze-ratio.html','utf8');var seg=h.slice(h.indexOf('function renderMats'),h.indexOf('function updateMat'));var b=document.querySelectorAll('#result img').length,t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GINJ '+((seg.indexOf('innerHTML=')>=0&&seg.indexOf('+m.name')<0&&seg.indexOf('name.value=m.name')>=0)?'DOM_OK':'DOM_BAD')+' '+b+' '+(t.indexOf('&lt;img')>=0?'ESC_OK':'ESC_BAD');"],
  "expect": ["GINJ DOM_OK 0 ESC_OK"],
  "ref": "原料名通过 DOM value/textContent 与结果表 escHtml 输出，引号/尖括号不会生成真实 img 节点。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["var cb=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(sel,f){cb=f;}}};__glaze_ratioRender(['totalW'],'结果',false);cb({totalW:'500',method:'0.8',__mats:'[{\"name\":\"A料\",\"pct\":\"50\"},{\"name\":\"B料\",\"pct\":\"50\"}]'});document.getElementById('__tbProbe').textContent='GHIST '+MATS.length+' '+MATS[0].name+' '+MATS[0].pct;"],
  "expect": ["GHIST 2 A料 50"],
  "ref": "历史记录携带 __mats 完整清单；恢复时先重建列表再回填输入并计算，避免只恢复总重/方法。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "clicks": ["var cb=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(sel,f){cb=f;}}};__clay_shrinkageRender(['wet','dry','fired','targetFired','totalShrink'],'结果',false);cb({wet:'120',dry:'112',fired:'100',targetFired:'200',totalShrink:'20'});var r=document.getElementById('reverseResult').innerHTML;document.getElementById('__tbProbe').textContent='CHIST '+((r.indexOf('250.00')>=0)?'OK':'BAD');"],
  "expect": ["CHIST OK"],
  "ref": "恢复历史时同时重算正算与反算；旧实现只调 calc()，反算区仍留上一组结果。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["var cb=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(sel,f){cb=f;}}};__ceramic_firingRender(['fireType'],'结果',false);cb({fireType:'bisque',__clay:'porcelain'});document.getElementById('__tbProbe').textContent='CFCLAY '+selectedClay;"],
  "expect": ["CFCLAY porcelain"],
  "ref": "历史记录保存 __clay；恢复时先还原泥料选择再 renderCurve，跨泥料回放不被当前选择覆盖。"
},
{
  "slug": "ceramics/wheel-speed",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/wheel-speed.html','utf8');var i=h.indexOf('function copyResult');var seg=h.slice(i,i+420);document.getElementById('__tbProbe').textContent='WCOPY '+((seg.indexOf('#result .big-result')>=0&&seg.indexOf('当前没有有效计算结果')>=0&&seg.indexOf('拉坯转速结果')<0)?'OK':'BAD');"],
  "expect": ["WCOPY OK"],
  "ref": "无效直径时结果区无 .big-result，copyResult 必须提示而不是复制占位“拉坯转速结果”并报成功。"
},
{
  "slug": "ceramics/kiln-firing",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/kiln-firing.html','utf8');var i=h.indexOf('function __kfExport');var seg=h.slice(i,i+1200);var zh=__kfTr('排湿',false),en=__kfTr('排湿',true),nm=__kfName('素烧（Bisque）',true);document.getElementById('__tbProbe').textContent='KEXP '+((zh==='排湿'&&en==='Drying'&&nm==='Bisque'&&seg.indexOf('Type')>=0&&seg.indexOf('Stage')>=0&&seg.indexOf('Temp Range')>=0&&seg.indexOf('类型')>=0&&seg.indexOf('温度区间')>=0&&seg.indexOf('__kfTr(st[4],en)')>=0)?'OK':'BAD');"],
  "expect": ["KEXP OK"],
  "ref": "导出表头与每行字段按当前语言生成：中文态全中文表头/名称，英文态全英文名称、阶段、速率与保温；不再只切文件名。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/clay-shrinkage.html','utf8');var i=h.indexOf('data-related-tools');var seg=h.slice(i,i+1500);var n=seg.split('related-tool-card').length-1;var biz=seg.indexOf('../biz')>=0;document.getElementById('__tbProbe').textContent='CREL '+((n>=4&&!biz)?'OK':'BAD');"],
  "expect": ["CREL OK"],
  "ref": "相关工具改为陶瓷工序同类工具（泥料/釉料/拉坯/窑炉/烧成），不再推荐演讲计时、Markdown、Zalgo 等无关工具。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["document.getElementById('fireType').value='glaze';renderCurve();var a=__cfStageLines();document.getElementById('fireType').value='bisque';renderCurve();var b=__cfStageLines();document.getElementById('__tbProbe').textContent='CF573 '+((a.indexOf('300→573°C')>=0&&a.indexOf('573→600°C')>=0&&b.indexOf('300→573°C')>=0&&b.indexOf('573→600°C')>=0)?'OK':'BAD');"],
  "expect": ["CF573 OK"],
  "ref": "素烧/釉烧都把原 300→600 拆成 300→573 与 573→600 两段，600→800 明确写在石英转变之后；此前 573 转变点被压在一段内、文字位置错。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["var cap='';ToolBox.copyText=function(t){cap=String(t);};i18nText=function(){return '';};renderCurve();copyResult();document.getElementById('__tbProbe').textContent='CFCOPY '+((cap.indexOf('各阶段参数')>=0&&cap.indexOf('300→573°C')>=0&&cap.indexOf('573→600°C')>=0&&cap.indexOf('速率')>=0&&cap.indexOf('时长')>=0)?'OK':'BAD');"],
  "expect": ["CFCOPY OK"],
  "ref": "复制方案必须逐段含起止温度、速率、时长与说明，不能只复制峰值与合计。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["var csv='';ToolBox.downloadText=function(n,c){csv=String(c);};__cfExportCsv();document.getElementById('__tbProbe').textContent='CFCSV '+((csv.indexOf('300→573°C')>=0&&csv.indexOf('573→600°C')>=0&&csv.indexOf('起止温度')>=0&&csv.indexOf('速率')>=0&&csv.indexOf('时长')>=0)?'OK':'BAD');"],
  "expect": ["CFCSV OK"],
  "ref": "CSV 导出当前泥料/烧制类型的结构化阶段，含起止温度/速率/时长/说明与工艺示例备注。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["document.getElementById('fireScene').value='glaze_standard';__ceramicLoadScene();document.getElementById('fireScene').value='';document.getElementById('fireType').value='bisque';__ceramicLoadScene();var ft=document.getElementById('fireType').value,cl=selectedClay,sc=document.getElementById('fireScene').value;document.getElementById('__tbProbe').textContent='CFDEFAULT '+ft+'/'+cl+'/'+sc;"],
  "expect": ["CFDEFAULT bisque/stoneware/"],
  "ref": "先选釉烧标准曲线再点默认参数，必须回到页面初始态：素烧、炻器、无残留场景；此前默认预设只覆盖烧制类型，残留 glaze/stoneware。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;}},diffBox:function(){},exportTable:function(){}};var cap='';ToolBox.copyText=function(t){cap=String(t);};renderCurve();copyResult();var ok=cap.indexOf('Stage parameters')>=0&&cap.indexOf('Stoneware')>=0&&cap.indexOf('各阶段参数')<0;document.getElementById('__tbProbe').textContent='CFENCOPY '+(ok?'OK':'BAD');"],
  "expect": ["CFENCOPY OK"],
  "ref": "英文态复制方案：标题、泥料名、阶段名与表头全部英文，不得残留中文“各阶段参数/速率/时长”。"
},
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;}},diffBox:function(){},exportTable:function(){}};var csv='';ToolBox.downloadText=function(n,c){csv=String(c);};__cfExportCsv();var ok=csv.indexOf('Stage')>=0&&csv.indexOf('Temp range')>=0&&csv.indexOf('Rate')>=0&&csv.indexOf('Duration')>=0&&csv.indexOf('Description')>=0&&csv.indexOf('起止温度')<0&&csv.indexOf('约')<0;document.getElementById('__tbProbe').textContent='CFENCSV '+(ok?'OK':'BAD');"],
  "expect": ["CFENCSV OK"],
  "ref": "英文态 CSV 导出：表头与阶段说明全英文，不再只切文件名；此前导出内容仍为中文表头与阶段名。"
},
{
  "slug": "ceramics/kiln-firing",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/kiln-firing.html','utf8');var i=h.indexOf('function __kfExport');var seg=h.slice(i,i+1400);document.getElementById('__tbProbe').textContent='KFSCOPE '+((seg.indexOf('[cur]')>=0&&seg.indexOf('Object.keys(SCHED)')>=0&&seg.indexOf('kiln-firing-all-types.csv')>=0&&seg.indexOf('窑炉烧成曲线-全部类型.csv')>=0&&seg.indexOf('窑炉烧成曲线-\\'+SCHED[cur].name')>=0&&seg.indexOf('__kfName(s.name,en)')>=0)?'OK':'BAD');"],
  "expect": ["KFSCOPE OK"],
  "ref": "导出范围与按钮标签一致：cur 只取 [cur] 且文件名含当前类型；all 取 Object.keys(SCHED)、文件名含全部类型、每行带类型列。"
},
{
  "slug": "ceramics/glaze-temp",
  "clicks": ["document.getElementById('search').value='低温';renderTable();var n1=__coneFilterList().length;var h1=document.getElementById('refTable').innerHTML;document.getElementById('search').value='low';renderTable();var n2=__coneFilterList().length;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/glaze-temp.html','utf8');var seg=src.slice(src.indexOf('window.__coneExport'),src.indexOf('renderTable();'));document.getElementById('__tbProbe').textContent='GTSCOPE '+((n1===23&&n2===23&&h1.indexOf('低温')>=0&&seg.indexOf('var list=__coneFilterList()')>=0)?'OK':'BAD '+n1+' '+n2);"],
  "expect": ["GTSCOPE OK"],
  "ref": "搜索低温/英文 low 都命中 22 个低温锥；导出与表格共用 __coneFilterList()，不再只匹配锥号+温度。"
},
{
  "slug": "ceramics/wheel-speed",
  "inputs": {"diameter":"23","minRpm":"30","maxRpm":"60"},
  "clicks": ["calc();"],
  "expect": ["超过设备最高 60 rpm", "实际线速度比目标低 33%"],
  "ref": "23cm 理论约 90rpm 被最高 60rpm 压低，实际线速度应低于目标 33%；旧文案反写「比目标高」。"
},
{
  "slug": "ceramics/wheel-speed",
  "inputs": {"diameter":"40","minRpm":"120","maxRpm":"320"},
  "clicks": ["calc();"],
  "expect": ["低于设备最低 120 rpm", "实际线速度比目标高 132%"],
  "ref": "40cm 理论约 52rpm 被最低 120rpm 抬高，实际线速度应高于目标 132%；旧文案反写「比目标低」。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["document.getElementById('sumMode').value='normalize';MATS.forEach(function(m){m.pct=20;});renderMats();calc();var b=document.getElementById('w_0').value;MATS.forEach(function(m){m.pct=0;});calc();var a=document.getElementById('w_0').value;document.getElementById('__tbProbe').textContent='GZERO '+((b!=='—'&&a==='—')?'OK':'BAD');"],
  "expect": ["GZERO OK"],
  "ref": "归一化合计为 0 时必须清空各行只读称量（置 —），不得保留上一批有效配方的旧克数；修复前 w_0 残留 142.9 g ⇒ BAD。默认合法态不含本探针 ⇒ 零逃生。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["document.getElementById('sumMode').value='normalize';document.getElementById('totalW').value='1000';MATS.forEach(function(m){m.pct=0;});MATS[0].pct=50;renderMats();calc();var t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GNORMC '+((t.indexOf('归一化口径')>=0&&t.indexOf('需校准')<0)?'OK':'BAD:'+t);"],
  "expect": ["GNORMC OK"],
  "ref": "归一化模式结论按归一化口径表述（原始合计已等比缩放到 100%），不得再按原始合计写“需校准”；修复前结论为“配方合计 50.0%，需校准” ⇒ BAD。"
},
{
  "slug": "ceramics/glaze-ratio",
  "clicks": ["var row=document.getElementById('matList').children[0];var w=row&&row.children[2];var d=row&&row.children[3];var wl=w?w.getAttribute('aria-label'):'';var dl=d?d.getAttribute('aria-label'):'';document.getElementById('__tbProbe').textContent='GA11Y '+((wl.indexOf('称量')>=0&&dl.indexOf('删除')>=0)?'OK':'BAD w='+wl+' d='+dl);"],
  "expect": ["GA11Y OK"],
  "ref": "只读称量框带原料名+单位的可访问名称，删除按钮 aria-label 指明删除对象（原料名）；修复前两者均为 null ⇒ BAD。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "clicks": ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(r){recs.push(r);},mount:function(){}}};document.getElementById('wet').value='80';document.getElementById('dry').value='90';document.getElementById('fired').value='100';calc();document.getElementById('__tbProbe').textContent='CSHIST '+((clayForwardOk===false&&recs.length===0)?'OK':'BAD fwd='+clayForwardOk+' rec='+recs.length);"],
  "expect": ["CSHIST OK"],
  "ref": "非法正向（湿 80 < 干 90 < 烧 100）不得写入历史；修复前 extras 见结果非空即记录，旧报错文案无「错误/无效」关键字被评分 1 判通过 ⇒ BAD。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}}};document.getElementById('targetFired').value='100';document.getElementById('totalShrink').value='60';calcReverse();var t=document.getElementById('reverseResult').innerHTML;document.getElementById('__tbProbe').textContent='CSREV '+((clayReverseOk===false&&t.indexOf('0–50')>=0)?'OK':'BAD ok='+clayReverseOk);"],
  "expect": ["CSREV OK"],
  "ref": "反算总收缩率超过页面声明上限 50% 必须拒绝并提示 0–50%；修复前仅判 <100，60% 被接受给出 250mm ⇒ BAD。"
},
{
  "slug": "ceramics/clay-shrinkage",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/clay-shrinkage.html','utf8');var ok=h.indexOf(\"'wet':'60','dry':'56','fired':'50'\")>=0&&h.indexOf(\"'wet':'180','dry':'168','fired':'150'\")>=0&&h.indexOf(\"'wet':'240','dry':'224','fired':'200'\")>=0;document.getElementById('__tbProbe').textContent='CSPRES '+(ok?'OK':'BAD');"],
  "expect": ["CSPRES OK"],
  "ref": "小规模/大规模/极端工况预设必须同时回填湿坯、干坯、烧成三组尺寸；修复前旧预设只设 wet，dry/fired 残留上一组 ⇒ BAD。"
},
{
  "slug": "ceramics/wheel-speed",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/wheel-speed.html','utf8');var ok=h.indexOf(\"'minRpm':'30'\")>=0&&h.indexOf(\"'maxRpm':'320'\")>=0;document.getElementById('__tbProbe').textContent='WPRESET '+(ok?'OK':'BAD');"],
  "expect": ["WPRESET OK"],
  "ref": "默认参数预设必须连同设备最低/最高转速一起恢复初始 30/320 rpm；修复前只恢复直径/阶段/偏好，改坏设备范围后点默认仍残留旧约束 ⇒ BAD。"
},
{
  "slug": "ceramics/wheel-speed",
  "inputs": {"diameter":"15","stage":"opening","pref":"1.0","minRpm":"30","maxRpm":"320"},
  "clicks": ["calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='WCALC '+((r.indexOf('138')>=0&&r.indexOf('137.9')>=0)?'OK':'BAD');"],
  "expect": ["WCALC OK"],
  "ref": "15cm 开孔标准偏好：n=65/(π×0.15)≈137.9 rpm，取整 138 rpm，在 30–320 范围内未限幅；锁定真实输入口径，修复前演练虚构泥团重量/碗高/含水率。"
},
{
  "slug": "ceramics/wheel-speed",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/wheel-speed.html','utf8');var old=h.indexOf(\"Theoretical speed is within the machine ':'\")>=0;var ok=!old&&h.indexOf('machine range of ')>=0&&h.indexOf('no clamping triggered.')>=0;document.getElementById('__tbProbe').textContent='WENRANGE '+(ok?'OK':'BAD old='+old);"],
  "expect": ["WENRANGE OK"],
  "ref": "英文未限幅提示须为完整句：Theoretical speed is within the machine range of <min>–<max> rpm; no clamping triggered.；修复前英文分支只返回前缀，上下限与结论拼在中文分支内 ⇒ BAD。"
},
{
  "slug": "ceramics/kiln-firing",
  "clicks": ["var e=__kfEstimate(SCHED.stoneware);var ok=Math.abs(e.min-23.48)<0.1&&Math.abs(e.max-23.98)<0.1&&Math.abs(e.cool-5.6)<0.05;document.getElementById('__tbProbe').textContent='KFEST '+(ok?'OK':'BAD '+e.min+'/'+e.max+'/'+e.cool);"],
  "expect": ["KFEST OK"],
  "ref": "炻器预设可计算段：升温约 15.4h + 保温 2.5–3.0h + 慢冷 5.6h，合计约 23.5–24.0h；修复前示例文案称 11–13h，与阶段数据不符 ⇒ BAD。"
},
{
  "slug": "ceramics/kiln-firing",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/kiln-firing.html','utf8');var bad=/11–13|透明釉|8–10h|totalDesc/.test(h);document.getElementById('__tbProbe').textContent='KFEXAMPLE '+(bad?'BAD':'OK');"],
  "expect": ["KFEXAMPLE OK"],
  "ref": "页面不得残留虚构釉料输入、11–13h/8–10h 陈旧总时长与未使用的 totalDesc 字段；修复前示例与陈旧字段均在 ⇒ BAD。"
},
{
  "slug": "ceramics/glaze-temp",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ceramics/glaze-temp.html','utf8');var ok=h.indexOf(`['06',998,'低温']`)>=0&&h.indexOf(`['04',1063,'低温']`)>=0&&h.indexOf(`['6',1222,'中温']`)>=0&&h.indexOf(`['14',1365,'高温']`)>=0&&h.indexOf('Orton 温度对照表（2025）')>=0&&h.indexOf('Self-Supporting Regular')>=0&&h.indexOf('未逐项核对特定品牌')<0&&h.indexOf(`['06',952`)<0;document.getElementById('__tbProbe').textContent='ORTON2025 '+(ok?'OK':'BAD');"],
  "expect": ["ORTON2025 OK"],
  "ref": "卡「测温锥-零六锥温度与Orton资料不符」：全表按 Orton 官方 2025 温度对照表 Self-Supporting Regular（SSB）、末段 100°C 60°C/h、空气气氛 °C 列校正（06=998、04=1063、6=1222、14=1365 等），并注明锥型/升温速率/气氛与 90°弯倒判据；删除旧的通用未核对免责与 06=952 错值。"
}
,
{
  "slug": "ceramics/ceramic-firing",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;}},diffBox:function(){},exportTable:function(){}};var cap='',csv='';ToolBox.copyText=function(t){cap=String(t);};ToolBox.downloadText=function(n,c){csv=String(c);};document.getElementById('fireType').value='bisque';renderCurve();var dom=String(document.getElementById('curveStages').innerHTML||'');copyResult();__cfExportCsv();var ok1=dom.indexOf('Passive cooling')>=0&&dom.indexOf('自然降温')<0&&cap.indexOf('Rate Passive cooling')>=0&&csv.indexOf('Passive cooling')>=0&&csv.indexOf('自然降温')<0;var ok2=dom.indexOf('open only below 200°C')>=0&&dom.indexOf('do not open below')<0&&cap.indexOf('open only below 200°C')>=0&&csv.indexOf('do not open below')<0;document.getElementById('fireType').value='glaze';renderCurve();copyResult();__cfExportCsv();var dom2=String(document.getElementById('curveStages').innerHTML||'');var ok3=dom2.indexOf('Passive cooling')>=0&&dom2.indexOf('自然降温')<0&&dom2.indexOf('open only below 200°C')>=0&&cap.indexOf('Passive cooling')>=0&&csv.indexOf('Passive cooling')>=0&&csv.indexOf('do not open below')<0;document.getElementById('__tbProbe').textContent='CFCOOL '+((ok1?'BISQUE_OK ':'BISQUE_BAD ')+(ok2?'DIR_OK ':'DIR_BAD ')+(ok3?'GLAZE_OK':'GLAZE_BAD'));"],
  "expect": ["CFCOOL BISQUE_OK DIR_OK GLAZE_OK"],
  "ref": "英文态冷却阶段速率不再输出中文「自然降温」而用 Passive cooling（阶段列表、复制、CSV 三处），开窑说明改为 open only below 200°C，与中文「200°C 以下方可开窑」方向一致；素烧与釉烧两条阶段表都覆盖。"
}
,
{
  "slug": "ceramics/ceramic-firing",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};window.__cfCurrent=null;copyResult();__cfExportCsv();ToolBox.showToast=__os;var ok=__t[0]==='No valid curve to copy.'&&__t[1]==='No valid curve to export.';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CFEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "CFEN OK"
  ],
  "ref": "第201批：英文态陶瓷烧成无有效曲线时的复制/导出提示须为英文。"
}
];
async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  let __idx=0;
  for (const c of cases) {
    __idx++;
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; }
      else {
        fails.push(c.slug);
        console.log("❌ #" + __idx + " " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== ceramics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
