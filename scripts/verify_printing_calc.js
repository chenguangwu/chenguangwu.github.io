#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "printing/analysis-7",
  "inputs": {
    "lux": "280,300,325,310,340,295,330,305,315"
  },
  "expect": [
    "311.1",
    "0.900",
    "0.824"
  ],
  "ref": "灯箱均匀度：9 点合计 2800 → 平均 311.1 cd/m²；U₁=280/311.111=0.900，U₂=280/340=0.824（独立复算，非页面默认测点）"
},
{
  "slug": "printing/box-area",
  "inputs": {
    "len": "203",
    "wid": "150",
    "hei": "80",
    "flap": "15",
    "bleed": "3"
  },
  "expect": [
    "203×150×80"
  ],
  "ref": "auto-restore"
},
{
  "slug": "printing/carton-design",
  "inputs": {
    "len": "123",
    "wid": "80",
    "hei": "60",
    "thick": "0.5",
    "volume": "500",
    "ratio": "1.5",
    "hwRatio": "1.0",
    "thick2": "0.5"
  },
  "expect": [
    "122×79×59"
  ],
  "ref": "auto-restore"
},
{
"slug": "printing/convert-gsm",
"inputs": {
"gsm": "157",
"rho": "1.05",
"thick": "0.15"
},
"expect": [
"0.1495 mm"
],
"ref": "复算：t = 157 ÷ (1000 × 1.05) = 0.149524 mm（149.5 μm，松厚度 0.952 cm³/g）；默认 80 gsm / 0.8 得 0.1000 mm ⇒ 不命中"
},
{
  "slug": "printing/ink-coverage",
  "inputs": {
    "width": "892",
    "length": "1194",
    "sheets": "5000",
    "coverage": "40",
    "film": "2.5",
    "colors": "4",
    "price": "60",
    "waste": "10"
  },
  "expect": [
    "405.86"
  ],
  "ref": "auto-restore"
},
{
  "slug": "printing/sheet-calc",
  "inputs": {
    "pages": "163",
    "copies": "2000",
    "waste": "5"
  },
  "checkIds": ["doubleSide"],
  "expect": [
    "12,600 张"
  ],
  "ref": "163 页 / 16 开 / 双面（页面默认 checked，桩内恒 false 故用 checkIds 还原）→ 5.09375 印张，按整张向上取整为 6；全张用纸 = 6×2000×1.05 = 12,600 张（25.2 令）。旧实现按小数印张算得 10,696.98 张，少备 15.1%"
},
{
  "slug": "printing/estimate-ink",
  "inputs": {
    "sArea": "3.21",
    "sCov": "40",
    "sThk": "1.5",
    "sDen": "1.1",
    "sCopies": "5000",
    "sPrice": "45",
    "cArea": "0.21",
    "cThk": "1.2",
    "cDen": "1.1",
    "cCopies": "10000",
    "cPrice": "50",
    "cWaste": "5",
    "cC": "30",
    "cM": "25",
    "cY": "35",
    "cK": "15"
  },
  "expect": [
    "2118.60"
  ],
  "ref": "auto-restore"
},
{
  "slug": "printing/estimate-ink",
  "inputs": {
    "cArea": "0.21",
    "cThk": "1.2",
    "cDen": "1.1",
    "cCopies": "1000",
    "cC": "-5",
    "cM": "25",
    "cY": "35",
    "cK": "15"
  },
  "expect": [
    "CMYK 各色覆盖率需填写 0–100% 的数值"
  ],
  "ref": "新增回归：青色覆盖率 -5 越界，必须给出校验提示而不是算出负墨量"
},

{
  "slug": "printing/analysis-7",
  "inputs": {"lux": "500"},
  "expect": ["不足以判断空间均匀度"],
  "ref": "第1118批：单点 U₁=1 不能判均匀性优；少于 3 个测点只给统计量，不判整面均匀度。"
},
{
  "slug": "printing/analysis-7",
  "inputs": {"lux": ""},
  "clicks": ["calc()"],
  "expect": ["请录入各测点亮度读数（cd/m²）"],
  "ref": "第1118批：清空输入须清除旧结论与参考标尺，不能保留上一次判读。"
},
{
  "slug": "printing/box-area",
  "inputs": {"len": "100","wid": "80","hei": "60","flap": "10","bleed": "3"},
  "clicks": ["document.getElementById('boxType').value='tray';document.getElementById('boxType').dispatchEvent(new Event('change',{bubbles:true}));calc();"],
  "expect": ["246×226"],
  "ref": "第1118批：托盘盒板长须含两侧侧高 H；100×80×60、粘口 10、出血 3 ⇒ 246×226 mm，旧版 126×226 长度不足。"
},
{
  "slug": "printing/sheet-calc",
  "inputs": {"pages": "1","format": "16","copies": "100","waste": "0"},
  "clicks": ["document.getElementById('doubleSide').checked=false;calc();"],
  "expect": ["7 理论下限（可跨册拼版）", "100 采购全张"],
  "ref": "第1118批：1 页 / 16 开 / 单面 / 100 册 ⇒ 独占 100 张、理论下限 7 张，明确区分独占与跨册拼版下限。"
},
{
  "slug": "printing/carton-design",
  "inputs": {"len": "123","wid": "80","hei": "60","thick": "0.5","glue": "0","margin": "0"},
  "expect": ["402×138"],
  "ref": "第1118批：粘口 0、余量 0 时展开 = 2×(122+79)=402 × (59+79)=138；旧版固定 15/5 得 417×143。"
},
{
  "slug": "printing/carton-design",
  "inputs": {"len": "123","wid": "80","hei": "60","thick": "0.5","glue": ""},
  "expect": ["粘口与余量须为 ≥0 的有限数值"],
  "ref": "第1118批：粘口留空不得按默认或 0 继续算，须显式填 0。"
},
{
  "slug": "printing/ink-coverage",
  "inputs": {"width":"892","length":"1194","sheets":"5000","coverage":"","film":"2.5","colors":"4","price":"60","waste":"10"},
  "expect": ["覆盖率必须填写"],
  "ref": "第1118批：覆盖率清空后不得按 0 输出零用墨。"
},
{
  "slug": "printing/ink-coverage",
  "inputs": {"width":"892","length":"1194","sheets":"5000","coverage":"0","film":"2.5","colors":"4","price":"","waste":"10"},
  "expect": ["未计算"],
  "ref": "第1118批：覆盖率 0 合法、用墨 0；单价留空成本显示未计算，不按 0 元。"
},
{
  "slug": "printing/ink-coverage",
  "inputs": {"width":"892","length":"1194","sheets":"5000","coverage":"40","film":"2.5","colors":"4","price":"60","waste":""},
  "expect": ["损耗率必须填写"],
  "ref": "第1118批：损耗率清空不得按 0 继续算。"
},
{
  "slug": "printing/estimate-ink",
  "inputs": {"sArea":"0.21","sCov":"40","sThk":"1.5","sDen":"1.1","sCopies":"1000","sPrice":""},
  "clicks": ["calcSingle();"],
  "expect": ["146.00", "mg"],
  "ref": "第1118批：单价留空走未计价分支，单张毫克 = 0.146 kg ÷ 1000 × 1,000,000 = 146.00 mg；旧版显示 0.15 mg（克错标毫克）。"
},
{
  "slug": "printing/convert-gsm",
  "inputs": {
    "gsm": "80",
    "rho": "0",
    "thick": "0.1"
  },
  "expect": [
    "纸张紧度 ρ 需填写 0.3–2.0 的数值"
  ],
  "ref": "新增回归：紧度 0 曾被静默替换为 0.0001 → 厚度 800.0000 mm。现应提示并拒绝计算；默认 0.8 不出现该提示"
},
{
  "slug": "printing/estimate-ink",
  "inputs": { "sCov": "60" },
  "expect": ["207.90"],
  "ref": "单字段注入（2026-11-05 补 oninput）：仅改覆盖率 60%、其余默认 ⇒ 千张墨量 207.90 g（默认为 138.60 g）⇒ 强判别。实时输入 250ms 防抖且不写历史，避免逐键刷屏。"
},
{
  "slug": "printing/estimate-ink",
  "clicks": [
    "function g(id,v,fn){document.getElementById(id).value=v;fn();return String(document.getElementById(id==='sCopies'?'sRes':'cRes').innerHTML);}var a=g('sCopies','1.5',calcSingle),b=g('cCopies','2.7',calcCmyk),c=g('sCopies','0',calcSingle);var ok=[a,b,c].every(function(x){return x.indexOf('印数需为正整数')>=0;});document.getElementById('__tbProbe').textContent='INK134 '+(ok?'OK':'BAD a='+a.slice(0,30)+' b='+b.slice(0,30)+' c='+c.slice(0,30));"
  ],
  "expect": ["INK134 OK"],
  "ref": "第1069批 N134：印数填小数（单色 1.5、CMYK 2.7）与 0 均应被拒「印数需为正整数」。旧实现用 parseInt 把 1.5→1、2.7→2 静默截断后照常出结果，0 靠 <1 拦截；新实现 readCopies 用 Number+Number.isInteger，三者均拦截。哨兵要求三场景全命中，默认 sCopies=5000/cCopies=10000 均为合法整数不触发 ⇒ 依赖 clicks 注入，强判别零逃生。"
},
{
  "slug": "printing/analysis-7",
  "inputs": {"lux": "280,abc,300"},
  "expect": ["测点「abc」不是有效的非负数值"],
  "ref": "非法测点须显式拦截，不得静默丢弃后仍输出均匀度"
},
{
  "slug": "printing/analysis-7",
  "inputs": {"lux": "0,0,0"},
  "expect": ["所有测点均为 0，无法计算均匀度"],
  "ref": "全零不得判「暗斑明显」，应提示无法计算"
},
{
  "slug": "printing/box-area",
  "inputs": {"len": "203","wid": "150","hei": "80","flap": "-5","bleed": "3"},
  "expect": ["粘口与出血须为非负数值"],
  "ref": "负粘口不得参与展开面积"
},
{
  "slug": "printing/carton-design",
  "inputs": {"len": "50","wid": "40","hei": "30","thick": "20","volume": "500","ratio": "1.5","hwRatio": "1.0","thick2": "0.5"},
  "expect": ["纸板厚须小于最小外尺寸的一半"],
  "ref": "纸板厚 20 > 最小尺寸 30 的一半，内尺寸将为负，必须拦截"
},
{
  "slug": "printing/ink-coverage",
  "inputs": {"width":"892","length":"1194","sheets":"5000","coverage":"120","film":"2.5","colors":"4","price":"60","waste":"10"},
  "expect": ["覆盖率须在 0–100%"],
  "ref": "覆盖率超 100% 必须拦截"
},
{
  "slug": "printing/ink-coverage",
  "inputs": {"width":"892","length":"1194","sheets":"5000","coverage":"40","film":"2.5","colors":"2.7","price":"60","waste":"10"},
  "expect": ["色数须为 1–8 的整数"],
  "ref": "色数 2.7 不得 parseInt 静默截断"
},
{
  "slug": "printing/sheet-calc",
  "inputs": {"pages":"163","copies":"2000","waste":"-5"},
  "expect": ["加放率须在 0–100%"],
  "ref": "负加放率不得减少用纸"
},
{
  "slug": "printing/carton-design",
  "inputs": {"volume":"1000","ratio":"2","hwRatio":"1.5","thick2":"","glue":"15","margin":"5"},
  "clicks": ["switchMode('volume');document.getElementById('thick2').value='';calcVol();var t=String(document.getElementById('resultVol').innerHTML);document.getElementById('__tbProbe').textContent='CDVTHICK '+(t.indexOf('纸板厚须大于 0')>=0?'OK':'BAD');"],
  "expect": ["CDVTHICK OK"],
  "ref": "按容积反算时纸板厚留空必须提示补填，不得按 0 计算；旧提示「留空按 0」与拦截分支矛盾。"
},
{
  "slug": "printing/carton-design",
  "inputs": {"volume":"1000","ratio":"2","hwRatio":"1.5","thick2":"0","glue":"15","margin":"5"},
  "clicks": ["switchMode('volume');calcVol();var t=String(document.getElementById('resultVol').innerHTML);document.getElementById('__tbProbe').textContent='CDVTHICK0 '+(t.indexOf('厚度填 0 不适用')>=0?'OK':'BAD');"],
  "expect": ["CDVTHICK0 OK"],
  "ref": "厚度显式填 0 属无效输入，必须提示，不得按无厚度计算。"
},
{
  "slug": "printing/analysis-7",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/analysis-7.html','utf8');var i=h.indexOf('n<3');var seg=h.slice(i,h.indexOf('}else{',i));var ok=seg.indexOf('resRefBar')>=0&&seg.indexOf(\"innerHTML=''\")>=0;document.getElementById('__tbProbe').textContent='A7REF '+(ok?'OK':'BAD');"],
  "expect": ["A7REF OK"],
  "ref": "测点少于 3 个时必须清空上次均匀度标尺与旧结果；旧实现 n<3 分支不清空 resRefBar，残留旧标尺。桩环境不渲染 TBKit.chart.refBar，故走源码段断言；真机由 Puppeteer 复核。"
},
{
  "slug": "printing/analysis-7",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/analysis-7.html','utf8');var ok=h.indexOf('267.55')>=0&&h.indexOf('16.36')>=0&&h.indexOf('234.11')<0&&h.indexOf('15.30')<0;document.getElementById('__tbProbe').textContent='A7EX '+(ok?'OK':'BAD');"],
  "expect": ["A7EX OK"],
  "ref": "示例标准差必须可由页面样本标准差公式复算：8 点方差 267.55、SD 16.36；旧值 234.11/15.30 与输入不符。"
},
{
  "slug": "printing/sheet-calc",
  "checkIds": ["doubleSide"],
  "clicks": ["if(typeof ToolBox==='undefined'){ToolBox={};}var cap=null;ToolBox.copyText=function(t){cap=t;};calc();copyResult();var ok1=!!cap&&String(cap).indexOf('张')>=0;cap=null;document.getElementById('pages').value='-3';calc();copyResult();document.getElementById('__tbProbe').textContent='SHEETCOPY '+(ok1&&cap===null?'OK':'BAD v='+String(cap&&cap.slice(0,20)));"],
  "expect": ["SHEETCOPY OK"],
  "ref": "正常有效结果必须可复制；旧门控按文案含「须」拦截，正常结果说明句被误拦。无效态不得复制。"
},
{
  "slug": "printing/sheet-calc",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/sheet-calc.html','utf8');var i=h.indexOf('默认参数');var seg=h.slice(i,h.indexOf('},',i));var ok=seg.indexOf('doubleSide')>=0;document.getElementById('__tbProbe').textContent='SHEETPRESET '+(ok?'OK':'BAD');"],
  "expect": ["SHEETPRESET OK"],
  "ref": "默认参数预设必须恢复双面选项；旧预设 values 不含 doubleSide，切换预设后遗留上一面/双面状态。"
},
{
  "slug": "printing/estimate-ink",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/estimate-ink.html','utf8');var i=h.indexOf('默认参数');var seg=h.slice(i,h.indexOf('}},',i));var ok=['sWaste','cWaste','cC','cM','cY','cK'].every(function(k){return seg.indexOf(k)>=0;});document.getElementById('__tbProbe').textContent='INKPRESET '+(ok?'OK':'BAD');"],
  "expect": ["INKPRESET OK"],
  "ref": "默认参数预设必须覆盖单色损耗勾选与 CMYK 四色覆盖率/损耗率；旧预设遗漏这些字段，切换预设后遗留上一状态。"
},
{
  "slug": "printing/box-area",
  "inputs": {"len":"200","wid":"150","hei":"80","flap":"15","bleed":"4"},
  "expect": ["723×253", "1,829.19"],
  "ref": "外接板口径：板长 715、板宽 245，两端各加 3 ⇒ 721×251 mm；外接板面积=721×251/100=1809.71 cm²。展开净面积 1229 cm² 与轮廓扩边估算 1286.96 cm² 另列，不得再标成外接矩形。"
},
{
  "slug": "printing/box-area",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/box-area.html','utf8');var ok=h.indexOf('外接板面积（含出血，cm²）')>=0&&h.indexOf('展开含出血估算（cm²）')>=0&&h.indexOf('含出血面积（cm²）')<0&&h.indexOf('换算用纸令数')<0;document.getElementById('__tbProbe').textContent='BAREA '+(ok?'OK':'BAD');"],
  "expect": ["BAREA OK"],
  "ref": "两套口径显式命名区分：外接板面积（含出血）与展开含出血估算分列；旧「含出血面积」混称与「换算用纸令数」表述必须移除。"
},
{
  "slug": "printing/convert-gsm",
  "inputs": {"gsm":"150","rho":"0.8","thick":""},
  "expect": ["0.1875 mm", "187.5 μm"],
  "ref": "本工具实际公式 t=GSM/(1000ρ)：150/(1000×0.8)=0.1875 mm=187.5 μm；示例与 FAQ 必须可由该式复算，不再套用无关 r=v×rate×f/t。"
},
{
  "slug": "printing/convert-gsm",
  "inputs": {"gsm":"","rho":"0.8","thick":"0.1875"},
  "expect": ["150.00 g/m²"],
  "ref": "反向 GSM=1000ρt=1000×0.8×0.1875=150 g/m²，与正向互算一致。"
},
{
  "slug": "printing/convert-gsm",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/convert-gsm.html','utf8');var ok=h.indexOf('r=v×rate×f/t')<0&&h.indexOf('GSM=1000×ρ×t')>=0&&h.indexOf('0.1875')>=0;document.getElementById('__tbProbe').textContent='GSMFAQ '+(ok?'OK':'BAD');"],
  "expect": ["GSMFAQ OK"],
  "ref": "FAQ 与示例只保留本工具实际使用的 t=GSM/(1000ρ)、GSM=1000ρt；无关单位换算骨架公式必须删除。"
},
{
  "slug": "printing/ink-coverage",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/ink-coverage.html','utf8');var ok=h.indexOf('墨膜厚度（g/m²')<0&&h.indexOf('单色满版单位面积用墨量')>=0&&h.indexOf('未按 C/M/Y/K 分别取覆盖率')>=0;document.getElementById('__tbProbe').textContent='INKCOV '+(ok?'OK':'BAD');"],
  "expect": ["INKCOV OK"],
  "ref": "g/m² 输入统一改称单位面积用墨量，不得再称墨膜厚度；明确各色共用同一覆盖率与用量、色数仅为倍乘系数。"
},
{
  "slug": "printing/analysis-7",
  "clicks": ["var src=String(__analysis_7Export);var ok=/exportCsv/.test(src)&&/__a7Current/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='A7EXP '+(ok?'OK':'BAD');"],
  "expect": ["A7EXP OK"],
  "ref": "明细导出由当前快照 __a7Current 生成（exportCsv），不读限长历史表 #analysis_7Table；无效态快照为 null 阻断导出。"
},
{
  "slug": "printing/box-area",
  "clicks": ["var src=String(__box_areaExport);var ok=/exportCsv/.test(src)&&/__baCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='BAEXP '+(ok?'OK':'BAD');"],
  "expect": ["BAEXP OK"],
  "ref": "明细导出由当前快照 __baCurrent 生成，不读历史表 #box_areaTable；尺寸/粘口出血非法时快照为 null。"
},
{
  "slug": "printing/sheet-calc",
  "clicks": ["var src=String(__sheet_calcExport);var ok=/exportCsv/.test(src)&&/__scCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='SCEXP '+(ok?'OK':'BAD');"],
  "expect": ["SCEXP OK"],
  "ref": "明细导出由当前快照 __scCurrent 生成并受 lastCalcValid 闸门，不读历史表 #sheet_calcTable。"
},
{
  "slug": "printing/ink-coverage",
  "clicks": ["var src=String(__ink_coverageExport);var ok=/exportCsv/.test(src)&&/__icCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='ICEXP '+(ok?'OK':'BAD');"],
  "expect": ["ICEXP OK"],
  "ref": "明细导出由当前快照 __icCurrent 生成，不读历史表 #ink_coverageTable；任一校验失败快照为 null。"
},
{
  "slug": "printing/carton-design",
  "clicks": ["var src=String(__carton_designExport);var ok=/exportCsv/.test(src)&&/__cdCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='CDEXP '+(ok?'OK':'BAD');"],
  "expect": ["CDEXP OK"],
  "ref": "明细导出由当前模式快照 __cdCurrent 生成（外尺寸→容积 / 容积→内尺寸），不读历史表 #carton_designTable。"
},
{
  "slug": "printing/estimate-ink",
  "clicks": ["var src=String(__estimate_inkExport);var ok=/exportCsv/.test(src)&&/__eiSnaps/.test(src)&&/__inkFlushPending/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='EIEXP '+(ok?'OK':'BAD');"],
  "expect": ["EIEXP OK"],
  "ref": "明细导出按当前页签取 __eiSnaps 快照并先 __inkFlushPending 提交防抖结果，不读历史表 #estimate_inkTable；单色/四色分别保存快照。"
},
{
  "slug": "printing/estimate-ink",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/printing/estimate-ink.html','utf8');var ok=['function __inkFlushPending','__eiOk[mode]=false','__eiSnaps[mode]=null','var rows=__eiSnaps[mode]','__estimate_ink_tail','function __estimate_inkPersist'].every(function(k){return h.indexOf(k)>=0;})&&h.indexOf('if(now-__estimate_ink_last<1000) return;')<0;document.getElementById('__tbProbe').textContent='EILIVE '+(ok?'OK':'BAD');"],
  "expect": ["EILIVE OK"],
  "ref": "输入防抖期间立即作废旧快照，复制/导出先冲刷待算结果再按页签取快照；历史节流改为尾随补记末次修改。"
},
{
  "slug": "printing/convert-gsm",
  "clicks": ["var src=String(__convert_gsmExport);var ok=/exportTable\\('#res'/.test(src)&&/__cgValid/.test(src)&&!/#convert_gsmTable/.test(src);document.getElementById('__tbProbe').textContent='CGEXP '+(ok?'OK':'BAD');"],
  "expect": ["CGEXP OK"],
  "ref": "导出读当前结果宿主 #res（当前有效换算），不读历史表 #convert_gsmTable；__cgValid=false 时阻断导出。"
},
{
  "slug": "printing/analysis-7",
  "clicks": ["try{document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';if(window.I18n&&I18n.get)I18n.get=function(){return 'en-US';};}catch(e){};calc();var __r=__pzRows(__a7Current,__pzMap_analysis_7);var ok=__r[0][0]==='Metric';document.getElementById('__tbProbe').textContent='A7EN '+(ok?'OK':'BAD '+JSON.stringify(__r[0]));"],
  "expect": ["A7EN OK"],
  "ref": "第299批：英文态导出改用当前语言字段与枚举，不再写死中文表头（A7EN）。"
},
{
  "slug": "printing/carton-design",
  "clicks": ["try{document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';if(window.I18n&&I18n.get)I18n.get=function(){return 'en-US';};}catch(e){};calcSize();var __r=__pzRows(__cdCurrent,__pzMap_carton_design);var ok=__r[0][0]==='Mode';document.getElementById('__tbProbe').textContent='CDEN '+(ok?'OK':'BAD '+JSON.stringify(__r[0]));"],
  "expect": ["CDEN OK"],
  "ref": "第299批：英文态导出改用当前语言字段与枚举，不再写死中文表头（CDEN）。"
},
{
  "slug": "printing/box-area",
  "clicks": ["try{document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';if(window.I18n&&I18n.get)I18n.get=function(){return 'en-US';};}catch(e){};calc();var __r=__pzRows(__baCurrent,__pzMap_box_area);var ok=__r[0][0]==='Item';document.getElementById('__tbProbe').textContent='BAEN '+(ok?'OK':'BAD '+JSON.stringify(__r[0]));"],
  "expect": ["BAEN OK"],
  "ref": "第299批：英文态导出改用当前语言字段与枚举，不再写死中文表头（BAEN）。"
},
{
  "slug": "printing/sheet-calc",
  "clicks": ["try{document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';if(window.I18n&&I18n.get)I18n.get=function(){return 'en-US';};}catch(e){};calc();var __r=__pzRows(__scCurrent,__pzMap_sheet_calc);var ok=__r[0][0]==='Item'&&__r.filter(function(x){return x[0]==='Print sides'&&(x[1]==='Single-sided'||x[1]==='Double-sided');}).length===1;document.getElementById('__tbProbe').textContent='SCEN '+(ok?'OK':'BAD '+JSON.stringify(__r[0]));"],
  "expect": ["SCEN OK"],
  "ref": "第299批：英文态导出改用当前语言字段与枚举，不再写死中文表头（SCEN）。"
},
{
  "slug": "printing/ink-coverage",
  "clicks": ["try{document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';if(window.I18n&&I18n.get)I18n.get=function(){return 'en-US';};}catch(e){};calc();var __r=__pzRows(__icCurrent,__pzMap_ink_coverage);var ok=__r[0][0]==='Item';document.getElementById('__tbProbe').textContent='ICEN '+(ok?'OK':'BAD '+JSON.stringify(__r[0]));"],
  "expect": ["ICEN OK"],
  "ref": "第299批：英文态导出改用当前语言字段与枚举，不再写死中文表头（ICEN）。"
},
{
  "slug": "printing/estimate-ink",
  "clicks": ["try{document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';if(window.I18n&&I18n.get)I18n.get=function(){return 'en-US';};}catch(e){};calcSingle(false);var __r=__pzRows(__eiCurrent,__pzMap_estimate_ink);var ok=__r[0][0]==='Item';document.getElementById('__tbProbe').textContent='EIEN '+(ok?'OK':'BAD '+JSON.stringify(__r[0]));"],
  "expect": ["EIEN OK"],
  "ref": "第299批：英文态导出改用当前语言字段与枚举，不再写死中文表头（EIEN）。"
},
{ slug:"printing/sheet-calc", inputs:{pages:"163",copies:"2000",waste:"5"}, checkIds:["doubleSide"], clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SHEETCOPY '+((got.indexOf('12,600')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["SHEETCOPY OK"], ref:"英文态复制印刷开纸/用纸结果须为英文结果文本且数值同既有 12,600 用例，不残留中文；输入 163 页/2000 册/5% 为既有非默认用例。" },];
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

  console.log("==== printing calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
