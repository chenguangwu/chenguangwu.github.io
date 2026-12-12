#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "woodworking/angle-cut",
  "inputs": {
    "jointAngle": "135",
    "segments": "2",
    "miterAngle": "45",
    "bevelAngle": "0",
    "startWidth": "50",
    "endWidth": "20",
    "taperLength": "200"
  },
  "expect": [
    "67.50° 每侧斜接角",
    "22.50° 锯台设置角"
  ],
  "ref": "接头夹角135°：每侧斜接角=135÷2=67.50°，锯台=90−67.50=22.50°；旧公式额外把每段角再折半得56.25°。段数2/4 只影响多边形示意。"
},
{
  "slug": "woodworking/board-feet",
  "inputs": {
    "thicknessIn": "4",
    "widthIn": "6",
    "lengthFt": "8",
    "quantity": "1",
    "price": "5",
    "convertValue": "100"
  },
  "expect": [
    "16.0000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "woodworking/board-feet",
  "inputs": {
    "thicknessIn": "1",
    "widthIn": "6",
    "lengthFt": "8",
    "quantity": "2",
    "price": "2"
  },
  "clicks": [
    "calcBF();document.getElementById('thicknessIn').value='0';calcBF();document.getElementById('__tbProbe').textContent='BFINVALID '+(__lastBF===null?'OK':'BAD');"
  ],
  "expect": [
    "BFINVALID OK"
  ],
  "ref": "无效尺寸必须清空 __lastBF，防止导出当前明细时带出上一次有效结果"
},
{
  "slug": "woodworking/moisture-content",
  "inputs": {
    "wetWeight": "180",
    "dryWeight": "100"
  },
  "expect": [
    "每100cm收缩0.00cm"
  ],
  "ref": "auto-restore"
},
{
  "slug": "woodworking/mortise-size",
  "inputs": {
    "thickness": "30",
    "width": "80"
  },
  "expect": ["榫厚： 12 mm","实际板厚比 40%","贯通榫基准 40% × 1 倍率 × 硬度因子 1","榫宽： 56 mm","榫深： 90 mm"],
  "ref": "#861 榫厚倍率口径：贯通榫 1.0× 标准 = 板厚 40%，结果同时给出实际板厚比、榫型基准与硬度因子。"
},
{
  "slug": "woodworking/wood-screws",
  "inputs": {
    "totalThick": "45",
    "topThick": "15"
  },
  "expect": [
    "穿透下层约67%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "woodworking/board-feet",
  "inputs": {
    "thicknessIn": "0",
    "widthIn": "6",
    "lengthFt": "8",
    "quantity": "10",
    "price": "5"
  },
  "clicks": [
    "calcBF();var g=String(document.getElementById('bfGrid').innerHTML),r=String(document.getElementById('bfResult').innerHTML);document.getElementById('__tbProbe').textContent='BF0 '+((g===''&&r.indexOf('请输入有效尺寸')>=0)?'OK':'BAD');"
  ],
  "expect": [
    "BF0 OK"
  ],
  "ref": "厚度 0：旧代码只改结果文字、结果卡 bfGrid 仍保留上一次的 40 BF 汇总；现无效尺寸同时清空 bfGrid 与结果，避免旧采购数据被误读。默认 1×6×8×10 为有效输入，不命中。"
},
{
  "slug": "woodworking/board-feet",
  "inputs": {
    "thicknessIn": "1",
    "widthIn": "6",
    "lengthFt": "8",
    "quantity": "0",
    "price": "5"
  },
  "clicks": [
    "calcBF();var g=String(document.getElementById('bfGrid').innerHTML),r=String(document.getElementById('bfResult').innerHTML);document.getElementById('__tbProbe').textContent='BFQ '+((g===''&&r.indexOf('数量须为正整数')>=0)?'OK':'BAD');"
  ],
  "expect": [
    "BFQ OK"
  ],
  "ref": "数量 0：旧代码 parseInt(...)||1 把 0 静默改成 1 根并输出结果；现要求正整数，非法时清空结果卡并提示。默认 quantity=1 合法，不命中。"
},
{ slug:"woodworking/wood-screws", clicks:["document.getElementById('totalThick').value='10';document.getElementById('topThick').value='5';recommend();document.getElementById('__tbProbe').textContent='WS861 '+document.getElementById('result').innerText;"], expect:["WS861","无法选到不穿透的标准长度","穿入下层至少 5.0mm","总厚−2mm"], ref:"#861 薄板：总厚10/上层5 旧实现先限总厚再强制≥12并向上取整 → 推荐15mm 穿透；现明确无法满足并提供替代连接方式。" },
{ slug:"woodworking/wood-screws", clicks:["document.getElementById('totalThick').value='30';document.getElementById('topThick').value='30';recommend();document.getElementById('__tbProbe').textContent='WS861B '+document.getElementById('result').innerText;"], expect:["WS861B","上层厚度必须小于总厚度"], ref:"#861 板厚关系：上层等于总厚时下层为0，旧实现继续算穿透比例；现拦截。" },
{ slug:"woodworking/angle-cut", clicks:["document.getElementById('jointAngle').value='90';document.getElementById('segments').value='2';calcMiter();document.getElementById('__tbProbe').textContent='AC861 '+document.getElementById('miterResult').innerText;"], expect:["AC861","每侧斜接角： 45.00°","锯台设置角度（从垂直方向）： 45.00°"], ref:"#861 直角相框：90° 两根材料每侧切45°，锯台设45°；旧公式输出斜接67.5/锯台22.5。" },
{ slug:"woodworking/angle-cut", clicks:["document.getElementById('jointAngle').value='90';document.getElementById('segments').value='100000';calcMiter();document.getElementById('__tbProbe').textContent='AC861B '+document.getElementById('miterResult').innerText+'|'+document.getElementById('miterVis').innerHTML.length;"], expect:["AC861B","段数须为 2–12 的整数","|0"], ref:"#861 大段数：旧实现按段数循环生成SVG，100000 段可卡死；现范围校验并清空旧示意。" },
{ slug:"woodworking/angle-cut", clicks:["document.getElementById('jointAngle').value='90';document.getElementById('segments').value='2.5';calcMiter();document.getElementById('__tbProbe').textContent='AC861C '+document.getElementById('miterResult').innerText;"], expect:["AC861C","段数须为 2–12 的整数"], ref:"#861 小数段数：旧 parseInt 静默截断为2；现要求整数并提示。" },
{ slug:"woodworking/angle-cut", clicks:["document.getElementById('startWidth').value='50';document.getElementById('endWidth').value='50';document.getElementById('taperLength').value='200';calcTaper();document.getElementById('__tbProbe').textContent='AC861D '+document.getElementById('taperResult').innerText;"], expect:["AC861D","直切，无锥度","0° 直切","不需调整锯台角度"], ref:"#861 零锥度：起止宽相等时旧文本 1:Infinity 触发通用无效值替换；现显示直切与0锥度。" },
{ slug:"woodworking/angle-cut", clicks:["document.getElementById('startWidth').value='';document.getElementById('endWidth').value='20';document.getElementById('taperLength').value='200';calcTaper();document.getElementById('__tbProbe').textContent='AC861E '+document.getElementById('taperResult').innerText;"], expect:["AC861E","均须为大于 0 的有限数值","已清除旧结果"], ref:"#861 空宽度：旧 parseFloat||0 把空值当0；现拦截并清空旧结果。" },
{ slug:"woodworking/moisture-content", clicks:["document.getElementById('wetWeight').value='';document.getElementById('dryWeight').value='100';calc();document.getElementById('__tbProbe').textContent='MC861 '+document.getElementById('result').innerText;"], expect:["MC861","湿重不得留空","已清除旧结果"], ref:"#861 缺湿重：旧实现 wet=0 进入负含水率分支仍展示结果；现拦截并清空。" },
{ slug:"woodworking/moisture-content", clicks:["document.getElementById('wetWeight').value='90';document.getElementById('dryWeight').value='100';calc();document.getElementById('__tbProbe').textContent='MC861B '+document.getElementById('result').innerText+'|'+document.getElementById('dataGrid').innerHTML.length;"], expect:["MC861B","湿重不能小于绝干重量","|0"], ref:"#861 湿重<绝干重：旧实现提示数据异常但仍展示负含水率与收缩；现不输出结果卡。" },
{ slug:"woodworking/moisture-content", clicks:["document.getElementById('wetWeight').value='100';document.getElementById('dryWeight').value='100';calc();document.getElementById('__tbProbe').textContent='MC861C '+document.getElementById('result').innerText;"], expect:["MC861C","含水率： 0.00%","很低（近绝干）"], ref:"#861 湿重=绝干重：合法0%含水率，须正常计算，不得被空态/负值守卫拦截。" },
{ slug:"woodworking/moisture-content", clicks:["document.getElementById('wetWeight').value='';document.getElementById('dryWeight').value='100';calc();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__moisture_contentExport();document.getElementById('__tbProbe').textContent='MCEXP '+(calls.length===1&&calls[0]==='toast'?'OK':'BAD '+calls.join('|'));"], expect:["MCEXP OK"], ref:"本批卡：校验失败（湿重留空）后导出明细 CSV 必须拒绝，不调 exportTable，仅给无效提示；旧实现可导出旧历史表。" },
{ slug:"woodworking/angle-cut", clicks:["document.getElementById('jointAngle').value='90';document.getElementById('segments').value='100000';calcMiter();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__angle_cutExport();document.getElementById('__tbProbe').textContent='ACEXP '+(calls.length===1&&calls[0]==='toast'?'OK':'BAD '+calls.join('|'));"], expect:["ACEXP OK"], ref:"本批卡：段数非法（100000）后导出明细 CSV 必须拒绝，不调 exportTable，仅给无效提示；旧实现可导出截取结果文本拼成的历史表。" },
{ slug:"woodworking/mortise-size", clicks:["document.getElementById('thickness').value='';document.getElementById('width').value='80';calc();document.getElementById('__tbProbe').textContent='MS861 '+document.getElementById('result').innerText+'|'+document.getElementById('dataGrid').innerHTML.length;"], expect:["MS861","请填写大于 0 的板厚","|0"], ref:"#861 空板厚：旧 parseFloat||20 静默替换为20；现拦截并清空结果。" },
{ slug:"woodworking/mortise-size", clicks:["document.getElementById('thickness').value='20';document.getElementById('width').value='';calc();document.getElementById('__tbProbe').textContent='MS861B '+document.getElementById('result').innerText;"], expect:["MS861B","请填写大于 0 的板厚、板宽与榫厚倍率"], ref:"#861 空板宽：旧||80 静默替换；现拦截。" },
{ slug:"woodworking/mortise-size", clicks:["document.getElementById('thickness').value='25';document.getElementById('width').value='100';document.getElementById('jointType').value='dovetail';document.getElementById('ratio').value='1';document.getElementById('hardness').value='medium';calc();document.getElementById('__tbProbe').textContent='MS861C '+document.getElementById('result').innerText;"], expect:["MS861C","实际板厚比 60%","燕尾榫基准 60% × 1 倍率 × 硬度因子 1"], ref:"#861 比例口径：燕尾榫标准 1.0× 即板厚60%，结果明确实际比例与基准，不再把选项误读为40%。" },
{ slug:"woodworking/board-feet", clicks:["switchMode('convert',document.querySelector('.unit-tab:nth-child(2)'));document.getElementById('convertValue').value='';calcConvert();document.getElementById('__tbProbe').textContent='BF861 '+document.getElementById('convertResult').innerText;"], expect:["BF861","请填写要换算的数值"], ref:"#861 换算空值：旧 parseFloat||0 仍输出全0结果；现仅提示填写。" },
{ slug:"woodworking/board-feet", clicks:["switchMode('convert',document.querySelector('.unit-tab:nth-child(2)'));document.getElementById('convertValue').value='-10';calcConvert();document.getElementById('__tbProbe').textContent='BF861B '+document.getElementById('convertResult').innerText;"], expect:["BF861B","材积不能为负数"], ref:"#861 换算负值：旧实现计算负材积；现范围错误提示。" },
{ slug:"woodworking/board-feet", clicks:["switchMode('convert',document.querySelector('.unit-tab:nth-child(2)'));document.getElementById('convertValue').value='0';calcConvert();document.getElementById('__tbProbe').textContent='BF861C '+document.getElementById('convertResult').innerText;"], expect:["BF861C","板英尺(BF)： 0.0000","立方米(m³)： 0.000000"], ref:"#861 换算合法零：0 应正常换算为全0，不得被空值守卫拦截。" },{
  "slug": "woodworking/angle-cut",
  "inputs": {"startWidth":"50","endWidth":"20","taperLength":"200"},
  "clicks": ["document.getElementById('taperMode').value='both';calcTaper();document.getElementById('__tbProbe').textContent='ACTP-B '+document.getElementById('taperResult').innerText;"],
  "expect": ["ACTP-B","两侧对称切割","每侧角度： 4.29°","总锥角： 8.58°"],
  "ref": "两侧对称：宽差30mm、长200mm，每侧削15mm，角度atan(15/200)=4.29°，总锥角8.58°；旧实现只给一个未说明单/双侧的角。"
},
{
  "slug": "woodworking/angle-cut",
  "inputs": {"startWidth":"50","endWidth":"20","taperLength":"200"},
  "clicks": ["document.getElementById('taperMode').value='single';calcTaper();document.getElementById('__tbProbe').textContent='ACTP-S '+document.getElementById('taperResult').innerText;"],
  "expect": ["ACTP-S","仅切一侧","单侧切除角： 8.53°","总锥角： 8.53°"],
  "ref": "单侧切除：全部30mm宽差从一侧削去，角度atan(30/200)=8.53°；不能再按宽差一半给4.29°。"
},
{
  "slug": "woodworking/angle-cut",
  "inputs": {"startWidth":"20","endWidth":"50","taperLength":"200"},
  "clicks": ["document.getElementById('taperMode').value='both';calcTaper();document.getElementById('__tbProbe').textContent='ACTP-W '+document.getElementById('taperResult').innerText;"],
  "expect": ["ACTP-W","（放宽）","每侧角度： 4.29°"],
  "ref": "反向输入：起点窄于终点时应标“放宽”，不得沿用“收窄”；角度绝对值仍按宽差计算。"
},
{
  "slug": "woodworking/moisture-content",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/woodworking/moisture-content.html','utf8');var ok=h.indexOf('.mc-scale')>=0&&h.indexOf('[0,12,18,25,35].map')>=0&&h.indexOf('(v/35*100)')>=0&&h.indexOf('justify-content:space-between')<0;document.getElementById('__tbProbe').textContent='MCTICK '+(ok?'OK':'BAD');"],
  "expect": ["MCTICK OK"],
  "ref": "含水率标尺：0/12/18/25/35 刻度必须按真实数值 v/35*100 绝对定位，禁止再 space-between 等间距；指针仍按 mc/35 定位。桩内 querySelectorAll 不支持类选择器，故用源码守卫，刻度重合由真机覆盖。"
},
{
  "slug": "woodworking/mortise-size",
  "inputs": {"thickness":"30","width":"80"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/woodworking/mortise-size.html','utf8');var ok=h.indexOf('var ptd=')>=0&&h.indexOf('var tenonY2=')>=0&&h.indexOf('侧视（深×厚')>=0;document.getElementById('__tbProbe').textContent='MSDEPTH '+(ok?'OK':'BAD');"],
  "expect": ["MSDEPTH OK"],
  "ref": "榫深90/板厚30：侧视图榫深矩形高度必须取 ptd（由 td 缩放），不能再沿用 ptt（榫厚）；并明确标“侧视（深×厚，非比例）”。桩内无 SVG 布局，用源码守卫，实际比例由真机覆盖。"
},
{
  "slug": "woodworking/wood-screws",
  "inputs": {"totalThick":"45","topThick":"15"},
  "clicks": ["document.getElementById('jointType').value='pocket';recommend();var t=String(document.getElementById('result').innerHTML||'').replace(/<[^>]+>/g,' ');var ok=t.indexOf('口袋孔选型起点')>=0&&t.indexOf('本页不计算')>=0&&t.indexOf('穿透下层约')<0;document.getElementById('__tbProbe').textContent='WSPOCKET '+(ok?'OK':'BAD');"],
  "expect": ["WSPOCKET OK"],
  "ref": "口袋孔：不得再按垂直连接输出“穿透下层约X%”；只给沿斜孔轴线的长度起点，并明示垂直穿透需按夹具/孔角试钻，页面不计算。"
},
{
  slug:"woodworking/mortise-size",
  inputs:{thickness:"20",width:"80"},
  clicks:["document.getElementById('jointType').value='mortise';document.getElementById('ratio').value='1';document.getElementById('hardness').value='medium';calc();var t=String(document.getElementById('result').innerHTML||'').replace(/<[^>]+>/g,' ');var ok=t.indexOf('榫厚： 7 mm')>=0&&t.indexOf('榫宽： 40 mm')>=0&&t.indexOf('两侧肩宽： 20.0 mm')>=0&&t.indexOf('上下颊高： 6.5 mm')>=0;document.getElementById('__tbProbe').textContent='MSCLOSE '+(ok?'OK':'BAD')+'|'+t;"],
  expect:["MSCLOSE OK"],
  ref:"明榫 t20/w80：榫厚 round(20×0.33)=7，剩余13 两侧各6.5；榫宽 round(80×0.5)=40，剩余40 两侧各20；闭合 7+6.5+6.5=20、40+20+20=80。旧独立 round 得颊高7→合计21 不闭合。"
},
{
  slug:"woodworking/moisture-content",
  inputs:{wetWeight:"108",dryWeight:"100",targetMc:"8"},
  clicks:["calc();var t=String(document.getElementById('result').innerHTML||'').replace(/<[^>]+>/g,' ');var ok=t.indexOf('当前含水率已达到目标')>=0&&t.indexOf('吸湿方向')<0;document.getElementById('__tbProbe').textContent='MCREACH '+(ok?'OK':'BAD')+'|'+t;"],
  expect:["MCREACH OK"],
  ref:"目标=当前（108/100 → mc 8.00%，目标8%）：应判已达到，不提示吸湿；旧代码 target<mc 二元分支把相等归入吸湿。"
},
{
  slug:"woodworking/moisture-content",
  inputs:{wetWeight:"120",dryWeight:"100",fsp:"40",woodType:"pine"},
  clicks:["calc();var t=String(document.getElementById('result').innerHTML||'').replace(/<[^>]+>/g,' ');var ok=t.indexOf('径向收缩： 1.50%')>=0;document.getElementById('__tbProbe').textContent='MCFSP '+(ok?'OK':'BAD')+'|'+t;"],
  expect:["MCFSP OK"],
  ref:"FSP=40、松木径向3.0、mc=20：径向=3.0÷40×20=1.50%；旧固定30%说明会推 1.00%。"
},
{
  slug:"woodworking/wood-screws",
  inputs:{totalThick:"30",topThick:"15"},
  clicks:["recommend();var t=String(document.getElementById('result').innerHTML||'').replace(/<[^>]+>/g,' ');var ok=t.indexOf('#10 × 24mm')>=0&&t.indexOf('约60%')>=0;document.getElementById('__tbProbe').textContent='WS30 '+(ok?'OK':'BAD')+'|'+t;"],
  expect:["WS30 OK"],
  ref:"总厚30/上15/中硬/面板：候选枚举 5mm 长度档，#10×24 咬入9.0mm（约60%）；与指南算例一致，旧规则会向上取整到30mm 并报穿透约100%。"
},
{
  slug:"woodworking/board-feet",
  clicks:["switchMode('convert',document.querySelector('.unit-tab:nth-child(2)'));document.getElementById('convertValue').value='';calcConvert();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');}},export:{csv:function(n){calls.push('csv:'+n);}}};exportCurrent();copyResult();var ok=calls.length===2&&calls[0]==='toast'&&calls[1]==='toast';document.getElementById('__tbProbe').textContent='BFEXP '+(ok?'OK':'BAD '+calls.join('|'));"],
  expect:["BFEXP OK"],
  ref:"换算空值：旧 exportCurrent 在 __lastConvert 为空时回退 __board_feetExport() 导出板英尺模式历史；现换算模式无有效结果时导出与复制均拒绝并提示，不产生 CSV。"
},
{
  slug:"woodworking/board-feet",
  inputs:{convertValue:"100",fromUnit:"bf"},
  clicks:["switchMode('convert',document.querySelector('.unit-tab:nth-child(2)'));calcConvert();var rows=null,name='';globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){name=n;rows=r;}}};exportCurrent();var ok=name==='board-feet-convert.csv'&&rows&&rows[1][1].indexOf('100.0000')>=0;document.getElementById('__tbProbe').textContent='BFEXPC '+(ok?'OK':'BAD '+name+'|'+(rows?JSON.stringify(rows):'norows'));"],
  expect:["BFEXPC OK"],
  ref:"换算有效：100 BF 导出换算 CSV（板英尺 100.0000），不回退板英尺模式历史表。"
},
{
  slug:"woodworking/board-feet",
  inputs:{thicknessIn:"0",widthIn:"6",lengthFt:"8",quantity:"10",price:"5"},
  clicks:["calcBF();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__board_feetExport();var ok=__lastBF===null&&calls.length===1&&calls[0]==='toast';document.getElementById('__tbProbe').textContent='BFBADEXP '+(ok?'OK':'BAD '+calls.join('|')+' lastBF='+__lastBF);"],
  expect:["BFBADEXP OK"],
  ref:"板英尺模式无效尺寸：旧 __board_feetExport 直接渲染并导出历史表；现 __lastBF 为 null 时拒绝导出，不调 exportTable。"
},
{
  slug:"woodworking/mortise-size",
  inputs:{thickness:"30",width:"80"},
  clicks:["document.getElementById('jointType').value='through';document.getElementById('ratio').value='0.33';document.getElementById('hardness').value='medium';calc();var t=String(document.getElementById('result').innerHTML||'').replace(/<[^>]+>/g,' ');var ok=t.indexOf('榫厚： 4 mm')>=0&&t.indexOf('贯通榫基准 40% × 0.33 倍率')>=0&&t.indexOf('1/3')<0;document.getElementById('__tbProbe').textContent='MSRATIO '+(ok?'OK':'BAD '+t.slice(0,180));"],
  expect:["MSRATIO OK"],
  ref:"0.33× 基准：贯通榫板厚30/中硬，标准榫厚12mm，×0.33 → round(30×0.4×0.33×1.0)=4mm；是基准倍率而非板厚1/3（10mm）。"
},
{
  slug:"woodworking/mortise-size",
  inputs:{},
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/woodworking/mortise-size.html','utf8');var opt=h.match(/<option value=\"0\\.33\">([^<]+)<\\/option>/)[1];var ok=opt.indexOf('基准')>=0&&opt.indexOf('三分之一')<0&&h.indexOf('0.33× 基准后约 4mm')>=0;document.getElementById('__tbProbe').textContent='MSLABEL '+(ok?'OK':'BAD '+opt);"],
  expect:["MSLABEL OK"],
  ref:"选项守卫：0.33 选项必须标注为基准倍率、不含“三分之一”措辞，且表单说明给出 30mm→12mm→4mm 算例。"
}

,
{ slug:"woodworking/board-feet", clicks:["document.getElementById('thicknessIn').value='1e308';document.getElementById('widthIn').value='6';document.getElementById('lengthFt').value='8';document.getElementById('quantity').value='1';calcBF();var ok=(__lastBF===null);document.getElementById('__tbProbe').textContent='BFOVER '+((ok)?'OK':'BAD '+JSON.stringify(__lastBF));"], expect:["BFOVER OK"], ref:"尺寸溢出时必须清空当前结果快照，复制与导出不得输出 Infinity。" },
{ slug:"woodworking/board-feet", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/woodworking/board-feet.html','utf8');var d=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=(d.indexOf('MBF 仅作输出单位')>=0&&d.indexOf('与 MBF 之间互转')<0);document.getElementById('__tbProbe').textContent='BFMBF '+((ok)?'OK':'BAD');"], expect:["BFMBF OK"], ref:"MBF 仅作输出单位，深解不得再宣称 MBF 可参与输入互转。" }

// 第十四批 woodworking 修复回归
,{ slug:"woodworking/wood-screws", clicks:["document.getElementById('totalThick').value='';recommend();var __cp='';ToolBox.copyText=function(t){__cp=t;};copyResult();document.getElementById('__tbProbe').textContent='WSCOPY '+(__cp===''?'OK':'BAD:'+__cp);"], expect:["WSCOPY OK"], ref:"木螺丝：总厚留空为无效输入，错误提示写入结果区但复制守卫不得调用 copyText；旧实现无条件复制可把错误提示当推荐结果。" }
,{ slug:"woodworking/wood-screws", clicks:["document.getElementById('totalThick').value='10';document.getElementById('topThick').value='5';recommend();var __cp='';ToolBox.copyText=function(t){__cp=t;};copyResult();document.getElementById('__tbProbe').textContent='WSCOPY2 '+(__cp===''?'OK':'BAD:'+__cp);"], expect:["WSCOPY2 OK"], ref:"木螺丝：薄板无候选规格，结果为约束说明，复制守卫拒绝导出该错误提示。" }
,{ slug:"woodworking/wood-screws", clicks:["recommend();var __called=0;ToolBox.copyText=function(){__called=1;};copyResult();document.getElementById('__tbProbe').textContent='WSCOPY3 '+(__called===1?'OK':'BAD');"], expect:["WSCOPY3 OK"], ref:"木螺丝：默认有效推荐恢复后复制守卫必须放行（copyText 被调用）；桩内 innerText 取空，以调用标志判别。" }
,{ slug:"woodworking/moisture-content", clicks:["document.getElementById('targetMc').value='8';document.getElementById('fsp').value='40';__mcRestoreRecord({wetWeight:'120',dryWeight:'100',woodType:'pine',targetMc:'',fsp:'',__tbSnapV:1});var t=document.getElementById('targetMc').value,f=document.getElementById('fsp').value;document.getElementById('__tbProbe').textContent='MCREPLAY '+((t===''&&f==='')?'OK':'BAD t='+t+' f='+f);"], expect:["MCREPLAY OK"], ref:"含水率：快照显式保存空字符串，回放先复位再恢复；目标含水率与 FSP 留空不得沿用当前 8%/40%。" }
,{ slug:"woodworking/moisture-content", clicks:["document.getElementById('targetMc').value='8';document.getElementById('fsp').value='40';__mcRestoreRecord({wetWeight:'108',dryWeight:'100',woodType:'pine'});var t=document.getElementById('targetMc').value,f=document.getElementById('fsp').value;document.getElementById('__tbProbe').textContent='MCREPLAY2 '+((t===''&&f==='')?'OK':'BAD t='+t+' f='+f);"], expect:["MCREPLAY2 OK"], ref:"含水率：旧记录（无快照版本号）缺可选字段时按确认的空值策略复位为留空，不静默沿用当前输入。" }
,{ slug:"woodworking/moisture-content", clicks:["__mcRestoreRecord({wetWeight:'108',dryWeight:'100',woodType:'oak',targetMc:'8',fsp:'35',__tbSnapV:1});var t=document.getElementById('targetMc').value,f=document.getElementById('fsp').value,w=document.getElementById('woodType').value;document.getElementById('__tbProbe').textContent='MCREPLAY3 '+((t==='8'&&f==='35'&&w==='oak')?'OK':'BAD t='+t+' f='+f+' w='+w);"], expect:["MCREPLAY3 OK"], ref:"含水率：显式可选值回放必须正确恢复目标 8%、FSP 35、橡木；空值与显式值区分。" }
,{ slug:"woodworking/angle-cut", clicks:["var __btn={classList:{add(){},remove(){}}};switchMode('taper',__btn);document.getElementById('startWidth').value='';calcTaper();var __cp='';ToolBox.copyText=function(t){__cp=t;};copyResult();document.getElementById('__tbProbe').textContent='ACCOPY '+(__cp===''?'OK':'BAD:'+__cp);"], expect:["ACCOPY OK"], ref:"角度切割：锥切空宽度为无效结果，复制守卫按当前模式有效状态拒绝，错误提示不进剪贴板。" }
,{ slug:"woodworking/angle-cut", clicks:["var __btn={classList:{add(){},remove(){}}};switchMode('compound',__btn);document.getElementById('miterAngle').value='';calcCompound();var __cp='';ToolBox.copyText=function(t){__cp=t;};copyResult();document.getElementById('__tbProbe').textContent='ACCOPY2 '+(__cp===''?'OK':'BAD:'+__cp);"], expect:["ACCOPY2 OK"], ref:"角度切割：复合角空斜接角无效，复制守卫拒绝导出错误提示。" }
,{ slug:"woodworking/angle-cut", clicks:["var __btn={classList:{add(){},remove(){}}};switchMode('taper',__btn);calcTaper();var __called=0;ToolBox.copyText=function(){__called=1;};copyResult();document.getElementById('__tbProbe').textContent='ACCOPY3 '+(__called===1?'OK':'BAD');"], expect:["ACCOPY3 OK"], ref:"角度切割：锥切有效默认输入复制守卫放行（copyText 被调用）；内容正确性由真机探针复核。" }
,{ slug:"woodworking/angle-cut", clicks:["globalThis.TBKit={util:{isEn:function(){return true}}};calcCompound();var g=document.getElementById('compoundGrid').innerHTML;var ok=g.indexOf('Actual miter')>=0&&g.indexOf('Actual bevel')>=0&&g.indexOf('True cut')>=0&&g.indexOf('Angle sum')>=0&&g.indexOf('实际')<0&&g.indexOf('角度之和')<0;document.getElementById('__tbProbe').textContent='ACEN-C '+(ok?'OK':'BAD '+g);"], expect:["ACEN-C OK"], ref:"角度切割：英文复合角数据卡标签按当前语言生成，不得残留「实际斜接角/角度之和」中文。" }
,{ slug:"woodworking/angle-cut", clicks:["globalThis.TBKit={util:{isEn:function(){return true}}};document.getElementById('taperMode').value='both';calcTaper();var g=document.getElementById('taperGrid').innerHTML;var ok=g.indexOf('Angle per side')>=0&&g.indexOf('Total taper angle')>=0&&g.indexOf('Width diff / length')>=0&&g.indexOf('Width change rate')>=0&&g.indexOf('每侧')<0&&g.indexOf('总锥角')<0;document.getElementById('__tbProbe').textContent='ACEN-T '+(ok?'OK':'BAD '+g);"], expect:["ACEN-T OK"], ref:"角度切割：英文锥切数据卡每侧角度/总锥角/宽度差长度/宽度变化率均为英文，无中文残留。" }
,{ slug:"woodworking/board-feet", clicks:["var rows=null;globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(n,r){rows=r;}}};var __btn={classList:{add(){},remove(){}}};switchMode('bf',__btn);calcBF();exportCurrent();var flat=rows.map(function(r){return r.join('|');}).join(' ');var ok=flat.indexOf('Thickness (in)')>=0&&flat.indexOf('Unit price (USD/BF)')>=0&&flat.indexOf('产品厚')<0&&flat.indexOf('未填写')<0;document.getElementById('__tbProbe').textContent='BFCSV-EN '+(ok?'OK':'BAD '+flat);"], expect:["BFCSV-EN OK"], ref:"板英尺：英文明细 CSV 行名与单价状态按当前语言输出，不固定中文；默认价 5 为有效价格。" }
,{ slug:"woodworking/board-feet", clicks:["var rows=null;globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(n,r){rows=r;}}};var __btn={classList:{add(){},remove(){}}};switchMode('bf',__btn);document.getElementById('price').value='';calcBF();exportCurrent();var flat=rows.map(function(r){return r.join('|');}).join(' ');var ok=flat.indexOf('Blank')>=0&&flat.indexOf('未填写')<0;document.getElementById('__tbProbe').textContent='BFCSV-BLANK '+(ok?'OK':'BAD '+flat);"], expect:["BFCSV-BLANK OK"], ref:"板英尺：英文单价留空时 CSV 状态行输出 Blank，不是中文「未填写」；留空合法且不出费用行。" }
,{ slug:"woodworking/board-feet", clicks:["var rows=null;globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(n,r){rows=r;}}};var __btn={classList:{add(){},remove(){}}};switchMode('convert',__btn);document.getElementById('convertValue').value='100';document.getElementById('fromUnit').value='bf';calcConvert();exportCurrent();var flat=rows.map(function(r){return r.join('|');}).join(' ');var ok=flat.indexOf('Input value')>=0&&flat.indexOf('Board feet (BF)')>=0&&flat.indexOf('输入值')<0;document.getElementById('__tbProbe').textContent='BFCSV-C '+(ok?'OK':'BAD '+flat);"], expect:["BFCSV-C OK"], ref:"板英尺：英文换算明细 CSV 输入值/单位/各体积行名英文，单位代码映射为英文单位标签。" }
,{ slug:"woodworking/board-feet", clicks:["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/woodworking/board-feet.html','utf8'));var before=h.slice(0,h.indexOf('<div id=\"mode-bf\">'));var ok=before.indexOf('onclick=\"exportCurrent()\"')>=0&&h.split('onclick=\"exportCurrent()\"').length===2&&h.indexOf('导出历史 CSV')>=0;document.getElementById('__tbProbe').textContent='BFSHARE '+(ok?'OK':'BAD '+before.indexOf('onclick=\"exportCurrent()\"')+'|'+h.split('onclick=\"exportCurrent()\"').length);"], expect:["BFSHARE OK"], ref:"第514批：当前明细导出按钮移到两模式共享可见区，板英尺模式也可触发；历史导出保留独立命名。" },
,
{ slug:"woodworking/moisture-content", clicks:["document.getElementById('wetWeight').value='120';document.getElementById('dryWeight').value='100';document.getElementById('fsp').value='30.5';calc();document.getElementById('__tbProbe').textContent='MCFSPD '+document.getElementById('result').innerHTML;"], expect:["MCFSPD","纤维饱和点(30.5%)"], ref:"第355批：FSP 输入 30.5 时结果与明细须显示 30.5，不得四舍五入成 31 或 30。" },
{ slug:"woodworking/moisture-content", clicks:["document.getElementById('wetWeight').value='120';document.getElementById('dryWeight').value='100';document.getElementById('fsp').value='30';document.getElementById('targetMc').value='20';calc();document.getElementById('__tbProbe').textContent='MCEQ '+document.getElementById('result').innerText;"], expect:["MCEQ","当前含水率已达到目标"], ref:"第517批：目标含水率与当前 20% 相等时提示已达标，不再按吸湿方向提示。" }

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
        console.log("❌ " + c.slug + " [" + String(c.ref||"").slice(0,60) + "]  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== woodworking calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
