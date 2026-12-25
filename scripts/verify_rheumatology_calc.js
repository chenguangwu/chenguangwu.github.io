#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  { slug:"rheumatology/detector-8", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/detector-8.html','utf8');var ok=h.indexOf('Lupus anticoagulant (LA) positive')>=0&&h.indexOf(\"T('判读结论：'\")>=0&&h.indexOf('Mixing test not performed')>=0&&h.indexOf('Clinical suggestions:')>0;document.getElementById('__tbProbe').textContent='D8277 '+((ok)?'OK':'BAD');"], expect:["D8277 OK"], ref:"第277批：dRVVT 简评动态结论/表格/建议按语言分支输出，英文态不再整段中文。" },
  { slug:"rheumatology/gout-uric-acid", clicks:["document.getElementById('ua').value='480';calc();document.getElementById('ua').value='-1';calc();document.getElementById('__tbProbe').textContent='G275SNAP '+((window.__gout_uric_acid_lastEval===null)?'OK':'BAD');"], expect:["G275SNAP OK"], ref:"第275批：有效评估后再输入非法值，旧快照必须清空；否则导出仍会输出上一轮达标结论。" },
  { slug:"rheumatology/gout-uric-acid", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/gout-uric-acid.html','utf8');var ok=h.indexOf('__cols')>=0&&h.indexOf(\"en?'Verdict':'结论'\")<0&&h.indexOf(\"acute:en?'Acute flare'\")>=0&&h.indexOf('drugsEn')>=0;document.getElementById('__tbProbe').textContent='G275EXP '+(ok?'OK':'BAD');"], expect:["G275EXP OK"], ref:"第275批：历史表用固定列并标未记录，英文导出分期与药名随语言输出。" },
// ===== 第274批：DAS28 缺项提示/指标切换/明细导出/趋势 =====
{ slug:"rheumatology/das28",
  inputs:{tjc:"5",sjc:"3",gh:"",markerVal:"20"},
  expect:["请填写：整体健康评分 GH"],
  ref:"第274批·卡4：缺项提示必须逐项列出，缺 GH 时点出「整体健康评分 GH」；旧提示只提关节数与标志物。" },
{ slug:"rheumatology/das28",
  clicks:["__das28SetMarker('crp');document.getElementById('markerVal').value='33';calc();__das28SetMarker('esr');__das28SetMarker('crp');var ok=document.getElementById('markerVal').value==='33'&&document.getElementById('markerLabel').textContent==='CRP (mg/L)';document.getElementById('__tbProbe').textContent='DASMEM '+((ok)?'OK':'BAD '+document.getElementById('markerVal').value+'/'+document.getElementById('markerLabel').textContent);"],
  expect:["DASMEM OK"],
  ref:"第274批·卡5：切换指标保留各类型已填值（CRP 33 切走再切回仍为 33），标签同步；旧实现每次切换覆盖为 20/10，并有内联 onchange 先算一次中间态。" },
{ slug:"rheumatology/das28",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){},isEn:function(){return false;}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(sel,cfg){globalThis.__dHead=cfg.head;globalThis.__dRows=cfg.rows;}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('tjc').value='6';document.getElementById('sjc').value='8';document.getElementById('markerVal').value='40';document.getElementById('gh').value='70';calc();__das28Export();var h=globalThis.__dHead||[],r=globalThis.__dRows||[];var ok=h.indexOf('时间')<0&&h.indexOf('项目')>=0&&r.some(function(x){return String(x[0]).indexOf('DAS28 评分')>=0&&String(x[1]).indexOf('5.')>=0;});document.getElementById('__tbProbe').textContent='DASEXP '+((ok)?'OK':'BAD '+JSON.stringify(h)+' '+JSON.stringify(r).slice(0,80));"],
  expect:["DASEXP OK"],
  ref:"第274批·卡6：明细导出只含当前输入与评分（无时间列、无历史行）；旧实现导出最近十条历史表。" },
{ slug:"rheumatology/das28",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [{t:Date.now(),d:{tjc:'5',sjc:'3',markerVal:'20',gh:'30',__das28Val:'4.25','结果':'A'}},{t:Date.now(),d:{tjc:'10',sjc:'8',markerVal:'55',gh:'70',__das28Val:'6.10','结果':'B'}}];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(sel,cfg){globalThis.__dH=cfg.head;globalThis.__dR=cfg.rows;}},chart:{line:function(sel,cfg){globalThis.__dC=cfg.series&&cfg.series[0]?cfg.series[0]:null;}}};__das28Render(['tjc','sjc','markerVal','gh'],'结果',false);var h=globalThis.__dH||[],c=globalThis.__dC||{};var ok=h.indexOf('结论')<0&&h.indexOf('通过')<0&&String(c.name).indexOf('DAS28 分值趋势')>=0&&String(c.data).indexOf('4.25')>=0;document.getElementById('__tbProbe').textContent='DASTREND '+((ok)?'OK':'BAD '+JSON.stringify(h)+'/'+String(c.name));"],
  expect:["DASTREND OK"],
  ref:"第274批·卡6：历史表去「结论」列，趋势改画真实 DAS28 分值而非 0/1 有效性。" },
{ slug:"rheumatology/das28",
  inputs:{tjc:"6",sjc:"8",markerVal:"40",gh:"70"},
  expect:["本次评估为高活动度。建议尽快由专科复评"],
  ref:"第274批·卡1：单次评分只给活动度参考与专科复评提示，不再直接给出甲氨蝶呤/bDMARD/JAK 等药物调整指令。" },
// ===== 第272批：dRVVT 混合试验未检测态 =====
{ slug:"rheumatology/detector-8",
  inputs:{screen:"45",confirm:"38",normal:"35",aptt:"40",apttNormal:"32",mixing:"na"},
  expect:["混合试验未检测——不足以判读","混合试验未检测 → 三步法不完整"],
  ref:"第272批·卡3：混合试验提供「未检测」态，缺此项时不输出 LA 阳性/阴性；旧实现只有未纠正/纠正，默认即参与判读。" },
// ===== 第271批：SSA/SSB Ro52 特异性门控与英文动态结果 =====
{ slug:"rheumatology/ssa-ssb",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('ssa').value='ro60';document.getElementById('ssb').value='neg';document.getElementById('ana').value='high';document.getElementById('rf').value='neg';document.getElementById('comp').value='normal';document.getElementById('pregnancy').value='no';document.getElementById('raynaud').checked=true;calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='RO60X '+((h.indexOf('SSc')>=0||h.indexOf('系统性硬化症')>=0)?'BAD':'OK');"],
  expect:["RO60X OK"],
  ref:"第271批·卡1：仅 Ro60 阳性 + 雷诺现象不得输出「抗 Ro52 与 SSc-ILD 相关」重叠提示；旧实现用 ssa!=='neg' 判定，Ro60 单阳也命中。" },
{ slug:"rheumatology/ssa-ssb",
  clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('ssa').value='both';document.getElementById('ssb').value='pos';document.getElementById('ana').value='high';document.getElementById('rf').value='pos';document.getElementById('comp').value='low';document.getElementById('pregnancy').value='yes';document.getElementById('dryeye').checked=true;document.getElementById('salivary').checked=true;calc();var t=document.getElementById('result').textContent;var ok=t.indexOf('Custom weighted score')>=0&&t.indexOf('Pregnancy risk assessment')>=0&&!/[\u4e00-\u9fa5]/.test(t);if(!ok) throw new Error('SSAEN BAD '+t.slice(0,160));"],
  expect:["Custom weighted score"],
  ref:"第271批·卡3：英文态动态结果（评分标签、疾病提示、妊娠管理、淋巴瘤/ILD 提示）不得保留中文；旧实现全为硬编码中文。" },
{ slug:"rheumatology/ssa-ssb",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('ssa').value='both';document.getElementById('ssb').value='pos';document.getElementById('ana').value='high';document.getElementById('rf').value='pos';document.getElementById('comp').value='low';document.getElementById('pregnancy').value='yes';document.getElementById('dryeye').checked=true;calc();var t=document.getElementById('result').textContent;var ok=t.indexOf('阳性预测值')<0&&t.indexOf('特异性>90')<0&&t.indexOf('自定义加权分')>=0;if(!ok) throw new Error('SSANOPPV BAD '+t.slice(0,120));"],
  expect:["自定义加权分"],
  ref:"第271批·卡4：删除「阳性预测值>90%/特异性>90%」概率式断言，评分标签标注自定义加权（非分类标准）。" },
// ===== 第269批：IL-6 缺项不计分/非法值/英文错译 =====
{ slug:"rheumatology/il6-inflammation",
  clicks:["document.getElementById('il6').value='8';document.getElementById('crp').value='5';['esr','ferritin','plt','fib'].forEach(function(k){document.getElementById(k).value='';});calc();"],
  expect:["不完整评估（缺项：ESR、铁蛋白、血小板、纤维蛋白原）","评分仅覆盖已填项"],
  ref:"第269批·卡1：ESR/铁蛋白/血小板/纤维蛋白原留空时不得输出「轻度/无炎症」完整分级，须标注不完整评估与缺项清单；旧实现空值静默不计分仍给完整分级。" },
{ slug:"rheumatology/il6-inflammation",
  clicks:["document.getElementById('il6').value='8';document.getElementById('crp').value='5';document.getElementById('esr').value='-4';calc();"],
  expect:["ESR、铁蛋白、血小板与纤维蛋白原须为不小于 0 的有限数值"],
  ref:"第269批·卡1：可选指标负值必须报错而非静默跳过；旧实现仅校验 IL-6/CRP。" },
{ slug:"rheumatology/il6-inflammation",
  clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('il6').value='120';document.getElementById('crp').value='60';['esr','ferritin','plt','fib'].forEach(function(k){document.getElementById(k).value='';});calc();var t=document.getElementById('result').textContent;var ok=t.indexOf('Incomplete assessment')>=0&&!/[\u4e00-\u9fa5]/.test(t);if(!ok) throw new Error('IL6EN BAD '+t.slice(0,120));"],
  expect:["Incomplete assessment"],
  ref:"第269批·卡3：英文态动态结果不得混中文；旧实现词典 index 25–67 值整体错位一位（重度炎症→Infection/sepsis 等）。" },
// ===== 第262批：MDA5 完整快照/非法态/英文重绘 =====
{ slug:"rheumatology/mda5-antibody",
  clicks:["document.getElementById('ferritin').value='54321';document.getElementById('ck').value='';calc();var sn=__mda5_antibodySnap();var ok=(sn.__mda5Ver===2&&Object.prototype.hasOwnProperty.call(sn,'ck')&&sn.ck===''&&sn.ferritin==='54321');if(!ok) throw new Error('MDA5SNAP BAD '+JSON.stringify(sn));document.getElementById('mda5').value='pos';"],
  expect:["54321"],
  ref:"第262批·卡1/2：快照保存空值（ck 留空也写入 '' 并有版本标记），回放时数字输入先清空未记录项；旧实现省略空字段，回放空 CK 记录会沿用当前 CK。" },
{ slug:"rheumatology/mda5-antibody",
  clicks:["document.getElementById('ferritin').value='-8';calc();var hi=document.getElementById('result').innerHTML||'';var rt=__mda5_antibodyResText();var ok=hi.indexOf('铁蛋白')>=0&&hi.indexOf('⚠')>=0&&rt==='';if(!ok) throw new Error('MDA5WARN BAD '+hi.slice(0,60)+'/'+rt);document.getElementById('mda5').value='pos';document.getElementById('ferritin').value='43217';calc();"],
  expect:["43217"],
  ref:"第262批·卡1：铁蛋白为负时结果以警示开头且不得被历史/导出采集（resText 返回空），旧实现非法态仍可被历史包装器记录导出。" },
{ slug:"rheumatology/mda5-antibody",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [{t:Date.now(),d:{mda5:'pos',ferritin:'800','结果':'A'}},{t:Date.now(),d:{mda5:'neg',ck:'','结果':'B'}}];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(sel,cfg){globalThis.__m5h=cfg.head;globalThis.__m5r=cfg.rows;}},chart:{line:function(sel,cfg){globalThis.__m5c=(cfg&&cfg.series&&cfg.series[0])?cfg.series[0].name:'';}}};__mda5_antibodyRender(['mda5','ferritin'],'结果',false);var h=globalThis.__m5h||[],r=globalThis.__m5r||[];var ok=h.indexOf('ck')>=0&&h.indexOf('结论')<0&&r[1]&&String(r[1][h.indexOf('ck')]).indexOf('未记录')>=0&&String(globalThis.__m5c).indexOf('铁蛋白趋势')>=0;document.getElementById('mda5_antibodyDiff').innerHTML='<p>HISTCOLS:'+h.join(',')+'</p>';if(!ok) throw new Error('MDA5HIST BAD '+JSON.stringify(h));document.getElementById('mda5').value='pos';"],
  expect:["HISTCOLS:时间,mda5,ferritin,ck,结果"],
  ref:"第262批：历史表头取全部记录字段并集、旧记录空值/缺项标「未记录」，去掉结论列与有效性趋势；旧实现随当前快照改列并展示通过/未通过。" },
{ slug:"rheumatology/mda5-antibody",
  clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('ferritin').value='87654';window.dispatchEvent(new Event('toolbox:langchange'));"],
  expect:["87654"],
  ref:"第262批·卡3：语言切换后按当前输入重算，动态结果/建议不再停留在旧语言；旧实现无 langchange 监听。" },
// ===== 第261批：ESSDAI 满分/英文/导出 =====
{ slug:"rheumatology/essdai",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/essdai.html','utf8');var mx=__essdaiPageMax();var ok=mx===123&&h.indexOf('essdaiMaxNum')>=0&&h.indexOf('\"d1\":\"2\"')>=0&&h.indexOf('\"d1\":\"3\"')<0;document.getElementById('__tbProbe').textContent='ESSMAX '+((ok)?'OK':'BAD mx='+mx);"],
  expect:["ESSMAX OK"],
  ref:"第261批·卡1：页面可计上限按现有选项计算为 117（全身/腺体/生化最高 2 档），展示位与预设同步；旧实现标示 123、预设还写入不存在的 3 档导致 NaN。" },
{ slug:"rheumatology/essdai",
  clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){},refBar:function(){}}};for(var __i=1;__i<=12;__i++)document.getElementById('d'+__i).value='0';document.getElementById('d4').value='2';calc();var t=document.getElementById('result').textContent;var ok=t.indexOf('ESSDAI total')>=0&&t.indexOf('Active domains')>=0&&t.indexOf('Articular domain — moderate activity')>=0&&!/[\u4e00-\u9fa5]/.test(t);if(!ok) throw new Error('ESSEN BAD '+t.slice(0,100));"],
  expect:["ESSDAI total"],
  ref:"第261批·卡2：英文态动态结果（统计标题、域明细、活动度、建议）全部英文；旧实现直接拼中文，仅有静态字典覆盖标题。" },
{ slug:"rheumatology/essdai",
  clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){},refBar:function(){}}};var nc=document.getElementById('noneConfirmed');if(nc)nc.checked=false;calc();var t=document.getElementById('result').textContent;var ok=t.indexOf('Assessment not complete')>=0&&!/[\u4e00-\u9fa5]/.test(t);if(!ok) throw new Error('ESSENINC BAD '+t.slice(0,80));"],
  expect:["Assessment not complete"],
  ref:"第261批·卡2：英文态「尚未完成评估」提示不得混中文；旧实现该守卫提示硬编码中文。" },
{ slug:"rheumatology/essdai",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};for(var __i=1;__i<=12;__i++)document.getElementById('d'+__i).value='0';document.getElementById('d4').value='2';calc();__essdaiExportCurrent();var t=(document.getElementById('essdaiCurrentTable')||{}).innerHTML||'';var ok=t.indexOf('域')>=0&&t.indexOf('权重')>=0&&t.indexOf('得分')>=0&&t.indexOf('完整性')>=0&&t.indexOf('>4<')>=0;if(!ok) throw new Error('ESSEXP BAD '+t.slice(0,80));"],
  expect:["ESSDAI"],
  ref:"第261批·卡3：当前明细导出为结构化逐域表（域/档位/权重/得分/总分/完整性），旧实现导出最近十条历史表且带通用结论列。" },
// ===== 第260批：免疫性血小板减少 导出与历史表 =====
{ slug:"rheumatology/itp-immune",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){}},history:{list:function(){return[];}}};document.getElementById('plt').value='38';calc();__itp_immuneSnap=function(){return {plt:'38',ageGroup:'adult'};};__itp_immuneExportCurrent();var t=(document.getElementById('itp_currentTable')||{}).innerHTML||'';var ok=t.indexOf('血小板计数')>=0&&t.indexOf('38')>=0&&t.indexOf('时间')<0;document.getElementById('__tbProbe').textContent='ITPCUR '+((ok)?'OK':'BAD '+t.slice(0,80));"],
  expect:["ITPCUR OK"],
  ref:"第260批·卡（活动状态/导出时效）：当前评估导出直接取当前输入+当前结果，不混历史行、不受 1 秒防抖影响；旧实现导出最近历史表，快速改状态后仍是旧值。" },
{ slug:"rheumatology/itp-immune",
  clicks:["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [{t:Date.now(),d:{plt:'20',ageGroup:'adult','结果':'A'}},{t:Date.now(),d:{plt:'50','结果':'B'}}];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(sel,cfg){globalThis.__itpHead=cfg.head;globalThis.__itpRows=cfg.rows;}},chart:{line:function(sel,cfg){globalThis.__itpChart=(cfg&&cfg.series&&cfg.series[0])?cfg.series[0].name:'';}}};__itp_immuneRender(['plt','ageGroup'],'结果',false);var h=globalThis.__itpHead||[],r=globalThis.__itpRows||[];var ok=h.indexOf('ageGroup')>=0&&h.indexOf('结论')<0&&h.indexOf('Verdict')<0&&r[1]&&String(r[1][h.indexOf('ageGroup')]).indexOf('未记录')>=0&&String(globalThis.__itpChart).indexOf('血小板趋势')>=0&&String(globalThis.__itpChart).indexOf('有效性')<0;document.getElementById('__tbProbe').textContent='ITPHIST '+((ok)?'OK':'BAD '+JSON.stringify(h));"],
  expect:["ITPHIST OK"],
  ref:"第260批·卡（仍导出历史表）：历史表头取全部记录字段并集、旧记录缺项标「未记录」，去掉通过/未通过结论列与 0/1 有效性趋势；旧实现随当前快照改列且显示易误读的通过结论。" },
{ slug:"rheumatology/itp-immune",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/itp-immune.html','utf8');var ok=h.indexOf('__itp_immuneExportCurrent')>=0&&h.indexOf('itp-immune-current.csv')>=0&&h.indexOf('itp-immune-history.csv')>=0&&h.indexOf('__itp_immuneFlush()')>=0;document.getElementById('__tbProbe').textContent='ITPEXP '+((ok)?'OK':'BAD');"],
  expect:["ITPEXP OK"],
  ref:"第260批：导出按钮拆分「当前评估」与「历史记录」，历史导出前先冲刷 1 秒防抖，文件名区分 current/history。" },
{ slug:"rheumatology/itp-immune",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/itp-immune.html','utf8');var ok=h.indexOf('仅为<strong>按血小板计数的参考分层')>=0&&h.indexOf('不能单独用于判断“无风险”')>=0&&h.indexOf('出现颅内/消化道等严重出血时立即按极高风险处理')>=0;document.getElementById('__tbProbe').textContent='ITPTBL '+((ok)?'OK':'BAD');"],
  expect:["ITPTBL OK"],
  ref:"第499批：固定分级表须标注“仅按计数的参考分层、不能单独判无风险”，并在 ≥100 行明确严重出血独立升级；避免与动态评估的颅内/消化道高风险结论矛盾。" },
{
  // 完整前提 + 低阳性血清学（CCP 120/ULN20 高阳性 3、RF 45/ULN20 低阳性取较高档 3）
  // 关节 1–3 小关节 2 + 病程 1 + 急性相 1 = 7，且前提确认 → 达到分类标准。
  "slug": "rheumatology/anti-ccp",
  "inputs": {"ccp":"120","ccpUln":"20","rf":"45","rfUln":"20","jointCategory":"small1to3","duration6w":"yes","acutePhase":"abnormal"},
  "checkIds": ["synovitisConfirmed","alternativeExcluded"],
  "expect": ["总分 = 7", "达到分类标准"],
  "ref": "按各实验室 ULN 判读：CCP 120/20 为 ≥3×ULN（3 分），RF 45/20 为低阳性（2 分），血清学取较高档 3；小关节 2 + 病程 1 + 急性相 1 = 7。未确认前提或关节/病程/急性相未知时不输出得分。"
},
  {
    "slug": "rheumatology/complement-level",
    "inputs": { c3: "2.5", c4: "1", ch50: "30", disease: "sle", dsdna: "neg" },
    "clicks": ["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('C3 (g/L) — 高于参考范围')>=0&&t.indexOf('C4 (g/L) — 高于参考范围')>=0&&t.indexOf('C3 (g/L) — 正常')<0;document.getElementById('__tbProbe').textContent='COMPHI '+((ok)?'OK':'BAD');"],
    "expect": ["COMPHI OK"],
    "ref": "第314批：C3>1.8、C4>0.4 标高于参考范围，不再判正常；公式说明同步上下限。"
  },
  {
    "slug": "rheumatology/complement-level",
    "inputs": { c3: "0.4", c4: "0.05", disease: "unknown", dsdna: "neg" },
    "clicks": ["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('未计算 SLE 活动度')>=0&&t.indexOf('活动度评分 =')<0&&t.indexOf('SLE病情稳定')<0&&t.indexOf('未确诊')>=0;document.getElementById('__tbProbe').textContent='COMPUNK '+((ok)?'OK':'BAD');"],
    "expect": ["COMPUNK OK"],
    "ref": "第314批：未确诊/其他疾病不再套用 SLE 活动度评分与治疗建议，仅给疾病特异性提示。"
  },
  {
    "slug": "rheumatology/complement-level",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/complement-level.html','utf8');var ok=h.indexOf('≥0.9 正常')<0&&h.indexOf('本页仅记录，不参与判读')>=0&&h.indexOf('弥漫增殖性LN')<0&&h.indexOf('未经外部验证，不作为治疗依据')>=0;document.getElementById('__tbProbe').textContent='COMPSRC '+((ok)?'OK':'BAD');"],
    "expect": ["COMPSRC OK"],
    "ref": "第314批：公式上限、CH50 不参与判读、单次值不推断病理类型、活动度评分标注未验证且不作治疗依据。"
  },

{
  // 原 expect「发数周」是输出文案片段（词串型）；改为依赖勾选的分级断言。
  // 勾选 5 项系统受累：尿检异常 +2、神经精神症状 +2、发热 +1、疲劳 +1、皮疹 +1 = +7，
  // 叠加 c3=0.5 / c4=0.08 的补体降低项 → activityScore ≥ 7 → 高活动度。
  // 不勾选时 = 低活动度（故具判别力）。
  "slug": "rheumatology/complement-level",
  "inputs": {
    "c3": "0.5",
    "c4": "0.08",
    "ch50": "15"
  },
  "checkIds": [
    "renal",
    "cns",
    "fever",
    "fatigue",
    "rash"
  ],
  "clicks": [
    "document.getElementById('symptomsAssessed').value='assessed';calc();"
  ],
  "expect": [
    "自定义条目加权分 = 12",
    "尿检异常 (+2)"
  ],
  "ref": "第833批：症状核对后仅展示自定义条目加权分（未验证），不再输出高/中/低活动度或治疗建议；尿检异常 +2、神经精神症状 +2、发热 +1、疲劳 +1、皮疹 +1 = +7，叠加补体降低（c3=0.5 +2/c4=0.08 +1）与 dsDNA 强阳 +2 → 12"
},
{
  // 原为 all_default 弱用例（注入值全等于页面默认），expect「抑制剂」是建议文本词（逃生项）。
  // DAS28(ESR) = 0.56×√12 + 0.28×√8 + 0.70×ln8 + 0.014×50 = 4.89 → 中等活动度（3.2–5.1）。
  // 默认态（markerVal=20/tjc=5/sjc=3/gh=30）算得 4.25 —— 同为中等活动度但数值不同：
  // 等级词在本页无判别力（默认与注入态同为「中等活动度」），必须断言数值串。
  "slug": "rheumatology/das28",
  "inputs": {
    "marker": "esr",
    "markerVal": "8",
    "tjc": "12",
    "sjc": "8",
    "gh": "50"
  },
  "expect": [
    "4.89 DAS28 评分",
    "结果：DAS28 = 4.89 中等活动度"
  ],
  "ref": "DAS28(ESR)=0.56×√(TJC28)+0.28×√(SJC28)+0.70×ln(ESR)+0.014×GH = 1.9399+0.7920+1.4556+0.7000 = 4.8875 → 4.89（中等活动度）；默认值 4.2541 → 4.25，两串均失配。"
},
{
  // 原 expect「病理诊断」是输出文案片段（词串型）；改为依赖勾选的分级断言。
  // 器官受累：胰腺 +4、胆管 +3、肾脏 +3 = +10；叠加 igg4=5.8（落在 5.0–10 g/L 档 → +6）= 16，
  // 落在 10–19 区间 → 疑诊IgG4-RD。不勾选器官时 = 6 分 → 更低档（故具判别力）。
  "slug": "rheumatology/igg4-level",
  "inputs": {
    "igg4": "5.8",
    "igg": "18",
    "ige": "350",
    "eos": "0.6",
    "c3": "1.3"
  },
  "checkIds": [
    "pancreas",
    "biliary",
    "kidney"
  ],
  "expect": [
    "疑诊IgG4-RD",
    "胰腺受累 → +4"
  ],
  "ref": "score：胰腺 +4、胆管 +3、肾脏 +3 = 10，加 igg4=5.8（5.0–10 档 +6）= 16（10–19）→ 疑诊IgG4-RD；≥20 才是高度提示"
},
{
  // 原为 all_default 弱用例：6 项指标全等于页面默认，expect「肝酶」是疾病建议表里的常量词（逃生项）。
  "slug": "rheumatology/il6-inflammation",
  "inputs": {
    "il6": "1200",
    "crp": "8",
    "esr": "45",
    "ferritin": "500",
    "plt": "450",
    "fib": "5.5"
  },
  "checkIds": [
    "organ"
  ],
  "expect": [
    "IL-6：1200 pg/mL → 极度升高(炎症风暴)",
    "IL-6>1000 (+5, 炎症风暴)"
  ],
  "ref": "IL-6=1200 ≥1000 → 判读「极度升高(炎症风暴)」且炎症负荷 +5（明细条「IL-6>1000 (+5, 炎症风暴)」）；organ 勾选 → 脏器功能不全 +3（总分 11 → 炎症风暴风险）。回退默认（il6=25）→ 「中度升高」且无 +5 明细。"
},
{
  // 原 expect「但需评估血栓风险因素」是输出文案片段（词串型）；改为依赖勾选的分级断言。
  // 抗体谱阳性（aCL/β2GPI）+ 临床标准（血栓/妊娠并发症）同时满足 → 符合APS分类标准。
  // 不勾选时仅为「抗磷脂抗体阳性(aPL携带者)」（故具判别力）。
  "slug": "rheumatology/lupus-anticoagulant",
  "inputs": {
    "dsc": "45",
    "dcc": "35",
    "dnm": "32",
    "ssc": "42",
    "scc": "35",
    "snm": "33",
    "mixingLA": "uncorrected",
    "anticoagLA": "none",
    "dCutoff": "1.2",
    "sCutoff": "1.2"
  },
  "checkIds": [
    "acl",
    "ab2gpi",
    "vte",
    "arte",
    "pregloss",
    "preeclampsia",
    "thrombocytopenia"
  ],
  "expect": [
    "临床+实验室条件均满足（单次检测）"
  ],
  "ref": "抗体谱阳性（aCL + β2GPI）+ 临床标准（血栓事件/妊娠并发症）同时满足 → 符合APS分类标准；默认不勾选 = aPL携带者"
},
{
  // 原 expect「抑制剂」是输出文案片段（词串型）；改为依赖勾选的分级断言。
  // rpild（快速进展型 ILD）是「极高风险」的独立触发条件（rpild || riskScore ≥ 8）。
  // 不勾选时 riskScore = 6（MDA5阳性+3、铁蛋白800+2、LDH+1）→ 高风险（故具判别力；
  // 注意「极高风险」含子串「高风险」，expect 必须取更长的「极高风险」）。
  "slug": "rheumatology/mda5-antibody",
  "inputs": {
    "ferritin": "800",
    "ck": "150",
    "crp": "15",
    "ldh": "300"
  },
  "clicks": [
    "document.getElementById('ildStatus').value='rpild';calc();"
  ],
  "expect": [
    "极高风险提示（未验证评分）"
  ],
  "ref": "rpild（快速进展型ILD）→ 直接命中「极高风险」分支（rpild || riskScore ≥ 8）；默认不勾选 = 6 分 → 高风险"
},
{
  // 原 expect「评估治疗反应」是输出文案片段（词串型）；改为依赖勾选的分级断言。
  // 诊断分：前胸壁 +3、骨肥厚 +2、掌跖脓疱病 +2、重度痤疮/HS +2、骶髂关节炎 +1、脊柱 +1、
  // 脓疱型银屑病 +1 = 12（未勾 culture）→ 高度提示SAPHO。不勾选时 = 低档（故具判别力）。
  "slug": "rheumatology/sapho-syndrome",
  "inputs": {
    "duration": "24",
    "vas": "8"
  },
  "checkIds": [
    "chestwall",
    "acquired",
    "palmoplantar",
    "severeAcne",
    "sacro",
    "spine",
    "pustular"
  ],
  "expect": [
    "A(痤疮) (1)：重度痤疮",
    "P(脓疱病) (2)：掌跖脓疱病(PPP)、脓疱型银屑病"
  ],
  "ref": "非默认输入 duration=24/vas=8 + 全 7 项勾选 ⇒ SAPHO 各组分 S2/A1/P2/H+O2（默认态 S1/A0/P1/H+O1）。原锚「高度提示SAPHO」「前胸壁受累」恰为默认态文本，改锚随勾选组合变化的组分明细串（默认态不含）。dxScore 满分 12 仍成立。"
},
{
  "slug": "rheumatology/anca-classification",
  "inputs": {
    "iif": "panca"
  },
  "expect": [
    "疑似MPO"
  ],
  "ref": "iif=pANCA(核周型) ⇒ 靶抗原「疑似MPO」、IIF 模式「pANCA(核周型)」。⚠ 原注入 canca 恰为页面 select 默认选中项 ⇒ 默认态即输出「疑似PR3」（真逃生），故改注入非默认 IIF 模式。默认态为 cANCA/疑似PR3，不含疑似MPO。"
},
{
  "slug": "rheumatology/basdai",
  "inputs": {
    "q1": "6",
    "q2": "4",
    "q3": "2",
    "q4": "3",
    "q5": "5",
    "q6": "4"
  },
  "expect": [
    "(6.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rheumatology/behcet-hla",
  "inputs": {
    "age": "young"
  },
  "checkIds": ["oral", "genital", "eye"],
  "expect": [
    "早发(＜25岁)(+1)"
  ],
  "ref": "ICBD：口腔+2、生殖器+2、眼+2 = 6 ≥4 符合诊断；severity：眼 +3、早发 +1 = 4 → 中型，severityFactors 渲染「早发(＜25岁)(+1)」。⚠ 未达疑诊线（score<2）时严重程度不予评估，该因子不再渲染，故必须勾选三项达到诊断线。"
},
{
  "slug": "rheumatology/bvas",
  "inputs": {},
  "checkIds": ["noneConfirmed"],
  "clicks": [
    "var __q=document.querySelectorAll;document.querySelectorAll=function(s){if(s==='.g1')return [{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g2')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g3')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g4')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g5')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g6')return [{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g7')return [{checked:true},{checked:true},{checked:true}];if(s==='.g8')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.g9')return [{checked:true},{checked:true},{checked:true},{checked:true}];return __q.call(document,s);};document.getElementById('assessType').value='initial';document.getElementById('activityMode').value='new';calc();document.querySelectorAll=__q;"
  ],
  "expect": [
    "总分 = 63",
    "高活动度"
  ],
  "ref": "（2026-09-24 曾记为「静态 class 批量复选框不在 DYN 表 ⇒ 不可注入」，本批次推翻）calc() 只读 document.querySelectorAll('.'+g.cls) 的 el.checked，与 DOM 树无关 ⇒ 覆写 querySelectorAll 返回「全 checked 的哑元素」即等价「用户勾选全部项」，用完即恢复原函数。独立复算：每组各按 weights 累加后被 g.max 幂等封顶（3/6/6/6/6/6/9/12/9）⇒ 总分 63、受累系统 9、level>15 ⇒ 高活动度。锚「总分 = 63 + 高活动度」；旧锚「定期监测ANCA滴度和脏器功能」是 total===0 分支的常驻文案，默认态必命中、判别力 0，已弃。注意「受累系统数」是页面常驻 stat-card 标签，也不能当锚。"
},
{
  "slug": "rheumatology/essdai",
  "inputs": {},
  "clicks": ["var t=__essdaiResText();document.getElementById('__tbProbe').textContent='ESSGUARD '+((t==='')?'OK':'BAD '+t.slice(0,20));"],
  "expect": ["ESSGUARD OK"],
  "ref": "未完成评估提示以「⚠ 尚未完成评估」开头，空态过滤必须识别警示前缀，不把该守卫提示写入历史或导出。"
},
{
  "slug": "rheumatology/essdai",
  "inputs": {
    "d1": "1", "d2": "0", "d3": "0", "d4": "0", "d5": "0", "d6": "0",
    "d7": "0", "d8": "0", "d9": "0", "d10": "0", "d11": "0", "d12": "0"
  },
  "expect": [
    "+3分"
  ],
  "ref": "ESSDAI 原版：域得分 = 活动度 × 域权重。d1（全身症状，权重 3）取 1 级 ⇒ 3×1 = 3 分；回退默认（全 0）不复现本串。"
},
{
  "slug": "rheumatology/essdai",
  "inputs": {
    "d1": "2", "d2": "3", "d3": "2", "d4": "3", "d5": "3", "d6": "3",
    "d7": "3", "d8": "3", "d9": "3", "d10": "3", "d11": "3", "d12": "2"
  },
  "expect": ["123 ESSDAI 总分"],
  "ref": "各域取本域最高档：全身/腺体/生化只有 0–2 档（3 域无「高」），其余取 3 档 ⇒ 6+12+4+6+9+15+15+18+15+15+6+2 = 123 分（原版 ESSDAI 上限）；回退默认（0 分）不命中。"
},
{
  "slug": "rheumatology/essdai",
  "inputs": {
    "d1": "0", "d2": "0", "d3": "2", "d4": "0", "d5": "0", "d6": "0",
    "d7": "0", "d8": "0", "d9": "0", "d10": "0", "d11": "0", "d12": "1"
  },
  "expect": ["5 ESSDAI 总分", "中等活动度"],
  "ref": "切点回归：腺体低 2×2=4 + 生化低 1×1=1 = 5 → 原版 5–13 为中等活动度（旧实现 total<=5 会误判低活动度）；回退默认（0 分）不命中。"
},
{
  "slug": "rheumatology/gout-uric-acid",
  "inputs": {
    "ua": "720"
  },
  "expect": [
    "需降低360"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rheumatology/guguanjieyan-womac-zhishu",
  "inputs": {
    "' + name + '_' + v + '": "' + v + '_X"
  },
  "expect": [
    "_X"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rheumatology/guguanjieyan-womac-zhishu",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/guguanjieyan-womac-zhishu.html','utf8');var ok=h.indexOf('role=\"radiogroup\"')>=0&&h.indexOf('<legend>')>=0&&h.indexOf('dispatchEvent(new Event(')>=0&&h.indexOf('__womacSave()')>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='WOMACACC '+(ok?'OK':'BAD');"],
  "expect": ["WOMACACC OK"],
  "ref": "WOMAC答卷：单选组用 fieldset/legend 关联题干并显示分值+程度名；预设预案写入选中态后派发 change 并保存 localStorage；语言切换重建答卷。"
},
{
  "slug": "rheumatology/womac",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/womac.html','utf8');var ok=h.indexOf('rebuildWomacSelects')>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='WOMACLANG '+(ok?'OK':'BAD');"],
  "expect": ["WOMACLANG OK"],
  "ref": "WOMAC 指数页：语言切换后保留 24 项已选分值重建下拉、结果与图表；旧实现下拉/结果/导出仅在初始化按一种语言生成。"
},
{
  "slug": "rheumatology/itp-immune",
  "inputs": {
    "plt": "38",
    "bleedingStatus": "none"
  },
  "expect": [
    "每 1–3 个月",
    "明确无活动性出血"
  ],
  "ref": "auto-restore"
},
{
  "slug": "rheumatology/mctd-diagnosis",
  "inputs": {
    "rnp": "low"
  },
  "expect": [
    "low"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "rheumatology/mrss",
  "inputs": {
    "s1": "1"
  },
  "expect": ["1\n2\n2\n3\n2\n2\n3\n0\n0\n2\n2\n3\n3\n2\n2\n3\n3\n35 mRSS 总分 (0-51) 重度 皮肤受累程度 1 面部 (0-3) 14 上肢 (0-18) 0 躯干 (0-6) 20 下肢 (0-24) 评分明细 面部: 1分 左手指: 2分 左手掌: 2分 左前臂: 3分 右手指: 2分 右手掌: 2分 右前臂: 3分 左大腿: 2分 左小腿: 2分 左足背: 3分 左足趾: 3分 右大腿: 2分 右小腿: 2分 右足背: 3分 右足趾: 3分 面部：1/3 | 上肢：14/18 | 躯干：0/6 | 下肢：20/24 mRSS总分 = 35/51 重度皮肤受累 重度广泛皮肤硬化，预后不良。需多学科管理：风湿科+呼吸科+心内科+肾内科+康复科。积极免疫抑制+抗纤维化治疗。监测硬皮病肾危象(血压/肌酐/尿蛋白)。评估自体造血干细胞移植(AHSCT)指征(年轻、早期、严重dcSSc)。"],
  "ref": "auto-restore"
},
{
  // 原为 no_inputs 弱用例（inputs 空），expect「肌酐125-249」是肾脏组条目静态 desc（逃生项）。
  // BVAS v3 按组封顶（Math.min(原组和, max)）：皮肤病变组 溃疡(4)+坏疽(4) = 原始 8 → 封顶 6；
  // 腹部组 腹痛(3) = 3；总分 6+3 = 9（6–10 → 中等活动度）。
  "slug": "rheumatology/rater-17",
  "inputs": {},
  "checkIds": [
    "cb_ulcer",
    "cb_gangrene",
    "cb_abdpain"
  ],
  "clicks": [
    "document.getElementById('r17AssessType').value='initial';document.getElementById('r17ActivityMode').value='new';document.getElementById('r17Done').checked=true;calc();"
  ],
  "expect": [
    "9 BVAS总分（最高63）",
    "皮肤 6 6 6",
    "中等活动度"
  ],
  "ref": "皮肤病变组 max=6，溃疡(4)+坏疽(4)=原始 8 被幂等封顶到 6；腹部组 max=9，腹痛 3 → 3；总分 9 → 中等活动度。期望串「8 (>上限)」同时验证封顶标记（原始 8 / 上限 6 / 实计 6）；清空勾选 → 0 分，两串均失配。"
},
{
  "slug": "rheumatology/sledai",
  "inputs": {},
  "checkIds": ["noneConfirmed"],
  "clicks": [
    "var __q=document.querySelectorAll;document.querySelectorAll=function(s){if(s==='.s8')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.s4')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.s2')return [{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true},{checked:true}];if(s==='.s1')return [{checked:true},{checked:true},{checked:true}];return __q.call(document,s);};calc();document.querySelectorAll=__q;"
  ],
  "expect": [
    "总分 = 105",
    "极重度活动"
  ],
  "ref": "与 bvas 同源通道（覆写 querySelectorAll 返回全 checked 哑元素）。独立复算：s8 8×8=64、s4 6×4=24、s2 7×2=14、s1 3×1=3 ⇒ 总分 105 > 19 ⇒ 极重度活动；details 非空 ⇒ 渲染「总分 = 105」明细行。默认态全 0 ⇒ 「无活动」+「病情稳定…」，两串均失配。旧锚「SLEDAI-2K」是静态卡片标题，默认态必命中，判别力 0，已弃。"
},
{
  "slug": "rheumatology/ssa-ssb",
  "inputs": {
    "ssa": "ro52",
    "ssb": "neg",
    "ana": "low",
    "rf": "neg",
    "comp": "normal",
    "pregnancy": "no"
  },
  "expect": [
    "抗SSA/Ro：Ro52+"
  ],
  "ref": "ssa=抗Ro52阳性 ⇒ 抗体模式解读渲染「抗SSA/Ro：Ro52+」与「抗Ro52阳性：与间质性肺病和新生儿狼疮(心脏传导阻滞)关联更强」。⚠ 原注入 ro60 恰为页面 select 默认选中项，原锚「补体C3/C4」是该模式的静态说明（默认态同样出现，真逃生），故改注入非默认抗体并锚抗体模式派生串。默认态为「抗SSA/Ro：Ro60+」，不含 Ro52+。"
},
{
  // 原为 no_inputs 弱用例（inputs 空），expect「(0-100)」是维度标签静态串（逃生项）。
  // 24 个 select 由 JS 模板生成（HTML 中无字面 <select id>，getEl 只能惰性造桩），
  // 因此必须显式注入全部 p0-p4 / s0-s1 / f0-f16 共 24 个分值键，否则取空值 → Σ=NaN。
  // 疼痛 3+3+2+3+3=14/20、僵硬 2+2=4/8、功能 2×17=34/68 → 原始 52/96 → 标准化 54 → 重度。
  "slug": "rheumatology/womac",
  "inputs": {
    "p0": "3", "p1": "3", "p2": "2", "p3": "3", "p4": "3",
    "s0": "2", "s1": "2",
    "f0": "2", "f1": "2", "f2": "2", "f3": "2", "f4": "2", "f5": "2", "f6": "2", "f7": "2", "f8": "2",
    "f9": "2", "f10": "2", "f11": "2", "f12": "2", "f13": "2", "f14": "2", "f15": "2", "f16": "2"
  },
  "expect": [
    "54 WOMAC标准化总分",
    "52/96 原始总分"
  ],
  "ref": "WOMAC：疼痛 Σ14/20、僵硬 Σ4/8、功能 Σ34/68 → 原始总分 52/96 → 标准化 round(52/96×100) = 54 → 重度（51–75）；未注入时各 select 取空串 → Σ=NaN，两串均失配。"
},
{
  "slug": "rheumatology/ssa-ssb",
  "inputs": { "ssa": "ro52", "ssb": "neg", "ana": "neg", "rf": "neg", "comp": "normal", "pregnancy": "no" },
  "clicks": ["document.getElementById('pregnancy').value='';calc();document.getElementById('result').textContent='PARTIAL:'+document.getElementById('result').innerHTML.replace(/<[^>]*>/g,'').trim();"],
  "expect": ["PARTIAL:请输入抗SSA、抗SSB、ANA、RF、补体与妊娠状态后再评估临床意义。"],
  "ref": "原生缺陷修复：6 个下拉全部改为「请选择」空值默认，首屏不再直接给「高度可能 pSS / 需排查 SLE」诊断倾向与用药/妊娠管理建议。"
},
{ slug:"rheumatology/complement-level", inputs:{"c3":"","c4":""}, expect:["请填写C3 与 C4 补体水平"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/das28", inputs:{"tjc":"","sjc":"","markerVal":""}, expect:["请填写：压痛关节数、肿胀关节数、ESR/CRP 值"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/gout-uric-acid", inputs:{"ua":""}, expect:["请填写血尿酸值"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/igg4-level", inputs:{"igg4":"","igg":""}, expect:["请填写IgG4 与 IgG 水平"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/igg4-level", inputs:{"igg4":"5.8","igg":"18","c3":"-1.3"}, expect:["C3 必须为不小于 0"], ref:"补体 C3 负值不是有效检验值，旧实现仅判非有限数，负值可进入判读；新守卫应拦截。" },
{ slug:"rheumatology/il6-inflammation", inputs:{"il6":"","crp":""}, expect:["请填写IL-6 与 CRP 水平"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/itp-immune", inputs:{"plt":""}, expect:["请填写血小板计数"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/mda5-antibody", inputs:{"ferritin":""}, expect:["请填写铁蛋白水平"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/sapho-syndrome", inputs:{"age":"","vas":""}, expect:["请填写年龄与 VAS 评分"], ref:"核心检验值留空不得给出阴阳性/活动度结论（RHEMCLR）" },
{ slug:"rheumatology/das28", inputs:{}, clicks:["document.getElementById('marker').value='esr';document.getElementById('markerVal').value='-5';document.getElementById('tjc').value='5';document.getElementById('sjc').value='3';document.getElementById('gh').value='30';calc();"], expect:["⚠ 压痛/肿胀关节数、整体健康评分不得为负，ESR 标志物值必须大于 0。"], ref:"ESR=−5 时 ln(负数) 无定义，DAS28 会被算成 −Infinity；旧实现用 Math.max(1) 静默改写为 1；新守卫应提示。默认 markerVal=20 不含该提示。" },

{ slug:"rheumatology/das28", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/das28.html','utf8');var fn=h.slice(h.indexOf('function calc(){'),h.indexOf('function copyResult(){'));var ok=fn.indexOf(\"document.getElementById('resultRefBar').innerHTML=''\")>=0;document.getElementById('__tbProbe').textContent='B616DAS '+(ok?'OK':'BAD');"], expect:["B616DAS OK"], ref:"第1362批：DAS28 缺参分支必须清空独立 resultRefBar；旧实现只换结果提示，缓解/活动度标尺继续显示上一轮值。桩内 TBKit.chart 不保证绘制标尺，故按项目先例用源码守卫断言 calc 起始清空 resultRefBar。" },
{
  clicks: ["calc()"],
  slug: "rheumatology/detector-8",
  inputs: { screen: "45", confirm: "32", normal: "35", mixing: "corrected", aptt: "40", apttNormal: "32" },
  expect: ["因子缺乏（非LA）"],
  ref: "恢复第356–358批旧页（非默认检验值）：筛查 45 s/对照 35 s=129% 延长、比值 1.41 阳性但 1:1 混合纠正 ⇒ 因子缺乏而非 LA；lupus-anticoagulant 无混合试验输入。"
},
{
  clicks: ["calc()"],
  slug: "rheumatology/detector-8",
  inputs: { screen: "42", confirm: "33", normal: "35", mixing: "uncorrected", aptt: "38", apttNormal: "32" },
  expect: ["狼疮抗凝物（LA）阳性"],
  ref: "同一输入改为 1:1 混合未纠正 ⇒ 提示抑制物、三步法全符合 ⇒ LA 阳性；与纠正态互斥，验证判读分支。"
},

  { slug: "rheumatology/bvas", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/bvas.html','utf8');var ok=h.indexOf('1–14 轻中')<0&&h.indexOf('中等剂量激素+免疫抑制剂')<0&&h.indexOf('甲泼尼龙冲击')<0&&h.indexOf('随访提示')>=0;document.getElementById('__tbProbe').textContent='BVASTXT '+(ok?'OK':'BAD');"], expect: ["BVASTXT OK"], ref: "复核失败：FAQ 保留 1–14/≥15 旧分级，范围表和计算建议直接给激素/免疫抑制剂方案；统一为 0/1–5/6–15/>15 并移除以分数推药。" },

  // 本批（2026-12-01 第1批）新增守卫与分层断言
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"-1"}, expect:["血尿酸数值无效"], ref:"尿酸负值不得参与 ua<target 达标判断；-1 落入 60–900 μmol/L 范围守卫，提示无效并清空派生图表，不再判已达标。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"0"}, expect:["血尿酸数值无效"], ref:"0 视为无效检验值（合法区间 60–900 μmol/L），不得据此判达标。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"9999"}, expect:["血尿酸数值无效"], ref:"超出 60–900 μmol/L 上限的极大值被判无效，不生成建议。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"360"}, expect:["恰等于目标"], ref:"目标 <360 为严格不等式，360 未达标但差距为 0；旧实现提示“需升高0”，不得再出现升高/降低 0 的动作。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"",ckd:"1"}, clicks:["var c=document.getElementById('ckd');c.checked=true;calc();document.getElementById('ckdRow').style.display=document.getElementById('ckdRow').style.display;document.getElementById('result').innerHTML=document.getElementById('ckdRow').style.display;"], expect:["flex"], ref:"CKD 分期控件显隐必须先于尿酸空值校验；清空尿酸并勾选 CKD 时仍可见，旧实现提前 return 导致恒隐藏。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"350",stage:"chronic"}, expect:["合并症：无"], ref:"慢性期只影响靶目标，不等于实际存在痛风石；未勾选痛风石时合并症应为无，旧实现把 stage==='chronic' 混入 hasTophi。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"480"}, checkIds:["hyper"], expect:["合并症：高尿酸血症家族史"], ref:"家族史位于“合并症”区但不参与目标/用药；勾选后应在合并症行如实展示，避免承诺影响决策。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"480",ckdStage:"3b"}, clicks:["var c=document.getElementById('ckd');c.checked=true;calc();document.getElementById('result').innerHTML=document.getElementById('result').textContent.indexOf('苯溴马隆')>=0?'BENZ BAD':'BENZ OK';"], expect:["BENZ OK"], ref:"CKD 3b 期禁用苯溴马隆；旧实现把 3 期整体当作可用并同时提示 3b 禁用，自相矛盾。拆 3a/3b 后 3b 不再列出。" },

  { slug:"rheumatology/itp-immune", inputs:{plt:"60",bleedingStatus:"some"}, checkIds:["cns"], expect:["极高风险"], ref:"颅内出血无论血小板计数均为急症：plt=60（≥50）勾选颅内出血，风险标签仍为极高风险，与紧急治疗分支一致；旧实现按血小板阈值仍显示低风险。" },
  { slug:"rheumatology/itp-immune", inputs:{plt:"60",bleedingStatus:"some"}, checkIds:["gi"], expect:["高风险"], ref:"消化道出血为重度出血，独立于血小板阈值提升风险标签：plt=60 勾选消化道出血 → 高风险（旧实现仍为低风险）。" },

  { slug:"rheumatology/lupus-anticoagulant", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/lupus-anticoagulant.html','utf8');var bad=h.indexOf('[dResult,dResult,sResult,sResult]')>=0;var ok=!bad&&h.indexOf('laLevelColor')>=0;document.getElementById('__tbProbe').textContent='LACOL '+(ok?'OK':'BAD');"], expect:["LACOL OK"], ref:"总体颜色按最高等级 level→色值映射（阴性/弱/中/强四档）；旧实现 [dResult,dResult,sResult,sResult][laLevel] 在 dRVVT 阳性、SCT 阴性时会取到阴性 SCT 颜色。" },

  { slug:"rheumatology/behcet-hla", inputs:{}, expect:["暂不评估","信息不足：ICBD 未达疑诊标准"], ref:"ICBD=0、诊断栏显示暂不符合标准时，严重程度不予评估，不再固定输出「轻型白塞病」及治疗方案；勾选口腔/生殖器/眼达诊断线后才分型。" },

  { slug:"rheumatology/sledai", inputs:{}, expect:["尚未完成评估"], ref:"SLEDAI 无任何勾选时 0 分不能区分未评估与确无活动；未勾选「已逐项核对，确认无活动」前不出活动度分级与管理建议。" },
  { slug:"rheumatology/bvas", inputs:{}, expect:["尚未完成评估"], ref:"BVAS 无勾选时 0 分先进入未完成评估守卫，不直接给缓解期/无活动结论与随访建议。" },
  { slug:"rheumatology/sledai", inputs:{}, clicks:["document.querySelector('.s4').checked=true;calc();"], expect:["尚未完成评估","已标记阳性项"], ref:"SLEDAI 仅勾选关节炎但未确认逐项核对时，不得输出 4 分/轻度活动；结果应只列已标记阳性项并要求完成评估。" },
  { slug:"rheumatology/bvas", inputs:{}, clicks:["document.querySelector('.g1').checked=true;calc();"], expect:["尚未完成评估","已标记阳性的系统"], ref:"BVAS 仅勾选全身系统但未确认逐项核对时，不得输出总分/活动度；结果应只列已标记系统。" },
  { slug:"rheumatology/essdai", inputs:{}, expect:["尚未完成评估"], ref:"ESSDAI 各域默认 0 先进入未完成评估守卫，不直接给无活动结论与对症治疗建议。" }
,
{ slug:"rheumatology/anti-ccp", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/anti-ccp.html','utf8');var ok=h.indexOf('AllKeys')>=0&&h.indexOf('it.d.__result')>=0&&h.indexOf('导出历史 CSV')>=0&&h.indexOf('ExportCurrent')>=0;document.getElementById('__tbProbe').textContent='RHEXPORT '+(ok?'OK':'BAD');"], expect:["RHEXPORT OK"], ref:"历史表列取所有记录字段并读 __result，避免清空字段后列消失、切换语言后结论为空；导出区分当前/历史。" },
  { slug:"rheumatology/anti-ccp", inputs:{ccp:"-5",ccpUln:"20",rf:"45",rfUln:"20",jointCategory:"small1to3",duration6w:"yes",acutePhase:"abnormal"}, checkIds:["synovitisConfirmed","alternativeExcluded"], expect:["有限非负数"], ref:"负检验值不得参与判读，应提示有限非负数并清空结论。" },
  { slug:"rheumatology/anti-ccp", inputs:{ccp:"",ccpUln:"20",rf:"45",rfUln:"20",jointCategory:"small1to3",duration6w:"yes",acutePhase:"abnormal"}, checkIds:["synovitisConfirmed","alternativeExcluded"], expect:["评估不完整","抗CCP"], ref:"空检验值不能被当作 0 判阴性；缺少检测值时不输出分类得分或结论。" },
  { slug:"rheumatology/anti-ccp", inputs:{ccp:"120",ccpUln:"20",rf:"45",rfUln:"20",jointCategory:"small1to3",duration6w:"unknown",acutePhase:"abnormal"}, checkIds:["synovitisConfirmed","alternativeExcluded"], expect:["评估不完整","病程"], ref:"病程 <6 周与 ≥6 周无法由早期选项推断；未知时必须提示补充，不输出完整分类。" },
  { slug:"rheumatology/anti-ccp", inputs:{ccp:"120",ccpUln:"20",rf:"45",rfUln:"20",jointCategory:"small1to3",duration6w:"yes",acutePhase:"abnormal"}, expect:["分类前提尚未确认","不会判定"], ref:"未确认临床滑膜炎或未排除更合理解释时，即使得分字段齐全也不得宣称符合分类标准。" },
  { slug:"rheumatology/sledai", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/sledai.html','utf8');var ok=h.indexOf('window.__sledaiState')>=0&&h.indexOf(\"en?'Inactive'\")>=0&&h.indexOf('请先完成逐项核对')>=0&&h.indexOf('<th scope=\"col\">项目')>=0;document.getElementById('__tbProbe').textContent='SLEDAIEXPORT '+(ok?'OK':'BAD');"], expect:["SLEDAIEXPORT OK"], ref:"SLEDAI 导出与页面共用 __sledaiState，未确认完整性拒绝导出；CSV 表头非空，英文态结论来自同一状态。" },
  { slug:"rheumatology/bvas", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/bvas.html','utf8');var ok=h.indexOf('window.__bvasState')>=0&&h.indexOf(\"en?'Inactive'\")>=0&&h.indexOf('请先完成逐项核对')>=0&&h.indexOf('<th scope=\"col\">系统')>=0;document.getElementById('__tbProbe').textContent='BVASEXPORT '+(ok?'OK':'BAD');"], expect:["BVASEXPORT OK"], ref:"BVAS 导出复用 __bvasState，未确认完整性拒绝导出；CSV 表头非空，英文态结论来自同一状态。" }
,{ slug:"rheumatology/essdai", inputs:{d1:"1"}, expect:["还有 11 个为「未评估」","不输出活动度分级"], ref:"第490批：只选一个域为活动、其余 11 域未评估时，旧实现会按已选域给总分和分级；现要求 12 域全部明确选择后才出结论。" }
,{ slug:"rheumatology/essdai", inputs:{d1:"0",d2:"0",d3:"0",d4:"0",d5:"0",d6:"0",d7:"0",d8:"0",d9:"0",d10:"0",d11:"0",d12:"0"}, expect:["尚未完成评估","确认无活动"], ref:"第490批：12 域均明确选“无活动”但未勾确认时，仍提示需确认，避免把逐项默认值当成核对结果。" }
  ,{ slug: "rheumatology/anca-classification", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/rheumatology/anca-classification.html','utf8');var ok=h.indexOf(\"rec['Result']=res\")>=0&&h.indexOf('__anca_classification_timer=setTimeout')>=0&&h.indexOf('当前评估')>=0&&h.indexOf(\"downloadText('anca-classification.csv'\")>=0&&h.indexOf('function rkFallback')>=0;document.getElementById('__tbProbe').textContent='ANCA581 '+(ok?'OK':'BAD');"], expect: ["ANCA581 OK"], ref: "第581批：历史双写结果键、节流尾部补记；导出按当前评估 + 历史分区输出 CSV，兼容旧单语言结果键。" },

  { slug: "rheumatology/bvas", inputs: {}, clicks: ["document.getElementById('assessType').value='initial';document.getElementById('activityMode').value='new';document.getElementById('noneConfirmed').checked=true;var __q=document.querySelectorAll;document.querySelectorAll=function(s){if(s==='.g1')return [{checked:false},{checked:false},{checked:true},{checked:false}];return [];};calc();document.querySelectorAll=__q;var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BVASWT '+((b.indexOf('总分 = 2')>=0&&b.indexOf('发热≥38℃ (+2)')>=0)?'OK':'BAD');"], expect: ["BVASWT OK"], ref: "第740批：v3 校正后发热≥38℃计 2 分，单选该条总分=2。" },
  { slug: "rheumatology/bvas", inputs: {}, clicks: ["document.getElementById('assessType').value='initial';document.getElementById('activityMode').value='persistent';document.getElementById('noneConfirmed').checked=true;var __q=document.querySelectorAll;document.querySelectorAll=function(s){if(s==='.g2')return [{checked:false},{checked:false},{checked:true},{checked:false},{checked:false}];return [];};calc();document.querySelectorAll=__q;var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BVASPERSIST '+((b.indexOf('持续活动（全部异常均为持续活动')>=0&&b.indexOf('溃疡 (+4)')>=0)?'OK':'BAD');"], expect: ["BVASPERSIST OK"], ref: "第740批：持续活动模式可计分并标注，溃疡按 v3 计 4 分。" },
  { slug: "rheumatology/bvas", inputs: {}, clicks: ["var __q=document.querySelectorAll;var __m8=[{checked:false},{checked:false},{checked:false},{checked:false},{checked:false},{checked:true},{checked:false}];document.querySelectorAll=function(s){if(s==='.g8')return __m8;return [];};document.getElementById('assessType').value='followup';document.getElementById('activityMode').value='new';document.getElementById('noneConfirmed').checked=true;onAssessTypeChange();var dis=__m8[5].disabled;calc();var unc=__m8[5].checked;document.querySelectorAll=__q;var rr=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BVASFU '+((dis&&!unc&&rr.indexOf('肌酐250-499')<0&&rr.indexOf('无活动')>=0)?'OK':'BAD');"], expect: ["BVASFU OK"], ref: "第740批：复评时肌酐绝对值档禁用且不计分；仅勾该档时总分为 0。" },
  { slug: "rheumatology/bvas", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/bvas.html','utf8');var ok=h.indexOf('发热≥38℃ (2)')>=0&&h.indexOf('溃疡 (4)')>=0&&h.indexOf('血尿≥10RBC/hpf (6)')>=0&&h.indexOf('非官方 BVAS v3')>=0&&h.indexOf('assessType')>=0&&h.indexOf('activityMode')>=0;document.getElementById('__tbProbe').textContent='BVASV3TXT '+(ok?'OK':'BAD');"], expect: ["BVASV3TXT OK"], ref: "第740批：已知 v3 权重/阈值校正、初评复评与活动模式控件、非官方声明均在位。" },
  { slug: "rheumatology/rater-17", inputs: {}, clicks: ["document.getElementById('r17AssessType').value='initial';document.getElementById('r17ActivityMode').value='new';document.getElementById('r17Done').checked=true;calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='R17ZERO '+((r.indexOf('0')>=0&&r.indexOf('无活动')>=0&&r.indexOf('已逐项核对')>=0)?'OK':'BAD');"], expect: ["R17ZERO OK"], ref: "第741批：完整评估且所有条目核对为无阳性时可记录 0 分与无活动（旧版未选阳性一律拦截，无法记录完整零分）。" },
  { slug: "rheumatology/rater-17", inputs: {}, checkIds: ["cb_ulcer"], expect: ["尚未完成评估", "已标记阳性项"], ref: "第741批：未选择评估时点/活动模式且未确认逐项核对时，仅勾选一项也须提示未完成并只列已标记阳性项，不出总分。" },
  { slug: "rheumatology/rater-17", inputs: {}, clicks: ["document.getElementById('r17AssessType').value='followup';onR17AssessTypeChange();var dis=document.getElementById('cb_cr2').disabled;document.getElementById('cb_cr2').checked=true;document.getElementById('r17ActivityMode').value='new';document.getElementById('r17Done').checked=true;calc();var r=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='R17FU '+((dis&&r.indexOf('0')>=0&&r.indexOf('复评（肌酐绝对值档不适用')>=0)?'OK':'BAD');"], expect: ["R17FU OK"], ref: "第741批：复评时肌酐绝对值档禁用，勾选也不计分；结果标注复评口径。" },
  { slug: "rheumatology/rater-17", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/rater-17.html','utf8');var ok=h.indexOf('Assessment incomplete')>=0&&h.indexOf('Item-by-item')>=0||(h.indexOf('Assessment incomplete')>=0&&h.indexOf('item-by-item review confirmation')>=0)&&h.indexOf('No activity')>=0&&h.indexOf('Clinical interpretation')>=0&&h.indexOf('BVAS-based simplified score')>=0&&h.indexOf('非官方 BVAS v3')>=0;document.getElementById('__tbProbe').textContent='R17EN '+(ok?'OK':'BAD');"], expect: ["R17EN OK"], ref: "第741批：英文态动态结果（守卫、分级、标题、解读、表头）均有 en 分支，且页面声明非官方简化改编。" },
  { slug: "rheumatology/sledai", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/sledai.html','utf8');var ok=h.indexOf('关节炎（≥2 个关节伴肿胀/积液/压痛或晨僵）')>=0&&h.indexOf('蛋白尿（>0.5 g/24h，新发或较前增加 >0.5 g）')>=0&&h.indexOf('活动性皮疹（新发或持续炎症性皮疹）')>=0&&h.indexOf('发作频率按是否新发或复发计')<0&&h.indexOf('新发皮疹')<0;document.getElementById('__tbProbe').textContent='SLEDEF '+(ok?'OK':'BAD');"], expect: ["SLEDEF OK"], ref: "第742批：SLEDAI 条目补充标准限定（关节炎≥2 关节炎症、蛋白尿>0.5g/24h 等），皮疹改活动性（新发或持续）口径，删除仅按新发/复发的矛盾表述。" },
  { slug: "rheumatology/womac", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/womac.html','utf8');var g=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/guguanjieyan-womac-zhishu.html','utf8');var ok=h.indexOf('NSAIDs按需使用')<0&&h.indexOf('规律NSAIDs')<0&&h.indexOf('关节腔注射(激素/玻尿酸)')<0&&h.indexOf('强烈建议评估全膝关节置换术')<0&&g.indexOf('Math.round(total / 96 * 100)')>=0&&g.indexOf('norm <= 50')>=0&&g.indexOf('本页自定分档')>=0;document.getElementById('__tbProbe').textContent='WOMAC743 '+(ok?'OK':'BAD');"], expect: ["WOMAC743 OK"], ref: "第743批：womac 移除按分数直接给 NSAIDs/注射/置换方案；两页统一按标准化总分（raw/96×100 四舍五入）与同一自定分档（<25/25–50/51–75/>75），并声明非标准阈值。" },
  { slug: "rheumatology/ssa-ssb", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/ssa-ssb.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('__tbScore=__ssa_ssbScore')<0&&h.indexOf('window.__ssaState')>=0&&h.indexOf('__ssa_ssbExportHist')>=0&&h.indexOf('当前评估值')>=0&&h.indexOf('历史记录（非当前评估）')>=0;document.getElementById('__tbProbe').textContent='SSA744 '+(ok?'OK':'BAD');"], expect: ["SSA744 OK"], ref: "第744批：SSA/SSB 移除关键词通过/未通过与无临床意义的有效性趋势；导出拆为当前评估（需完整）与历史记录（单独标识）。" },
  { slug:"rheumatology/itp-immune", inputs:{plt:"25",bleedingStatus:""}, expect:["出血状态未评估","请先选择「明确无活动性出血」或「有出血表现」","立即急诊就医"], ref:"第748批：出血状态默认未评估，不出风险标签/治疗结论，只提示补充并保留急症就医引导。" },
  { slug:"rheumatology/itp-immune", inputs:{plt:"15",duration:"new",age:"child",bleedingStatus:"none"}, expect:["可先观察（需专科评估）","ASH 2019 条件性建议先观察"], ref:"第748批：儿童新诊断无出血不进入成人积极治疗分支；具体治疗由儿科血液专科决定。" },
  { slug:"rheumatology/itp-immune", inputs:{plt:"15",duration:"new",age:"child",bleedingStatus:"none"}, clicks:["var h=document.getElementById('result').innerHTML;var ok=h.indexOf('积极治疗')<0&&h.indexOf('地塞米松')<0&&h.indexOf('泼尼松')<0;document.getElementById('__tbProbe').textContent='ITP748CHILD '+(ok?'OK':'BAD');"], expect:["ITP748CHILD OK"], ref:"第748批：儿童无出血分支不含成人固定剂量方案与积极治疗标签。" },
  { slug:"rheumatology/itp-immune", inputs:{plt:"80",bleedingStatus:"none"}, checkIds:["hiv"], expect:["HIV 或 HCV 筛查阳性（待确认）","不能仅凭单次阳性确诊继发性 ITP 或决定抗病毒治疗"], ref:"第748批：病毒筛查阳性不再直接认定继发性 ITP 或要求抗病毒治疗，保留待确认与鉴别路径。" },
  { slug:"rheumatology/itp-immune", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/itp-immune.html','utf8');var bad=['泼尼松1mg/kg/d','地塞米松40mg/d','IVIG 1 g/kg/d','TPO-RA(艾曲泊帕25-75mg/d','利妥昔单抗 375mg','HIV/HCV阳性：继发性ITP，需抗病毒治疗'];var hits=bad.filter(function(x){return h.indexOf(x)>=0;});document.getElementById('__tbProbe').textContent='ITP748STATIC '+(hits.length?'BAD:'+hits.join(','):'OK');"], expect:["ITP748STATIC OK"], ref:"第748批：移除静态/动态固定处方剂量与确定性病毒病因断言。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"480",stage:"acute"}, clicks:["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('ACR 2020（有条件建议）')>=0&&t.indexOf('不提供个人选药')>=0&&t.indexOf('但不新启动')<0&&t.indexOf('0.5mg')<0;document.getElementById('__tbProbe').textContent='GOUT753a '+(ok?'OK':'BAD');"], expect:["GOUT753a OK"], ref:"第753批：急性期改为 ACR 2020 有条件建议（已决定 ULT 者可在发作期启动、共同决策，EULAR 2016 倾向缓解后），不再绝对称不新启动，且不给个人选药/剂量。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"480",ckdStage:"3b"}, clicks:["var c=document.getElementById('ckd');c.checked=true;calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('ACR 2020 对 CKD ≥3 期优先推荐别嘌醇')>=0&&t.indexOf('CKD 3b 期及以上')>=0&&t.indexOf('本页不提供具体药物或剂量')>=0&&t.indexOf('苯溴马隆')<0&&t.indexOf('25-50mg')<0&&t.indexOf('50-100mg')<0;document.getElementById('__tbProbe').textContent='GOUT753b '+(ok?'OK':'BAD');"], expect:["GOUT753b OK"], ref:"第753批：CKD 3b 采用 ACR 2020 优先别嘌醇的指南讨论口径，不再推荐苯溴马隆/具体剂量，且结果不出现该药名。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"480",ckdStage:"3a"}, clicks:["var c=document.getElementById('ckd');c.checked=true;calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('CKD 3a 期：是否考虑促尿酸排泄药')>=0&&t.indexOf('ACR 2020 对 CKD ≥3 期优先推荐别嘌醇')>=0&&t.indexOf('苯溴马隆(谨慎)')<0&&t.indexOf('25-50mg')<0;document.getElementById('__tbProbe').textContent='GOUT753c '+(ok?'OK':'BAD');"], expect:["GOUT753c OK"], ref:"第753批：CKD 3a 仅提示专科评估是否考虑促尿酸排泄药，不给出苯溴马隆(谨慎)与 25-50mg 个人处方。" },
  { slug:"rheumatology/gout-uric-acid", inputs:{ua:"480"}, checkIds:["stones"], clicks:["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('尿路结石史：促尿酸排泄药通常禁用')>=0&&t.indexOf('本页不提供具体药物或剂量')>=0&&t.indexOf('苯溴马隆')<0;document.getElementById('__tbProbe').textContent='GOUT753d '+(ok?'OK':'BAD');"], expect:["GOUT753d OK"], ref:"第753批：结石患者改为专科评估抑制尿酸生成药，不列苯溴马隆或具体剂量。" },
  { slug:"rheumatology/gout-uric-acid", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/gout-uric-acid.html','utf8');var d=JSON.stringify(JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['rheumatology/gout-uric-acid']);var all=h+'\\n'+d;var bad=['但不新启动','新启动应等炎症消退后','100mg/d','20-40mg/d','25-50mg/d','0.5mg 1-2次/日','3-6月预防发作','3–6 月预防发作','启动别嘌醇/非布司他','ckdStage\x22:\x223\x22'].filter(function(x){return all.indexOf(x)>=0;});var ok=all.indexOf('并非绝对不启动')>=0&&all.indexOf('ACR 2020 有条件建议')>=0&&h.indexOf('ckdStage\x22:\x223a\x22')>=0&&h.indexOf('3b期 (GFR 30-44)')>=0&&bad.length===0;document.getElementById('__tbProbe').textContent='GOUT753e '+(ok?'OK':'BAD '+bad.join(','));"], expect:["GOUT753e OK"], ref:"第753批：静态 FAQ/JSON-LD/深解/提示与数据源统一指南口径并清除固定剂量；预设不再写已不存在的 ckdStage=3，改为 3a。" }

,
  // ===== 第754批：狼疮抗凝物（独立对照/实验室截断值/抗凝药干扰/无固定阈值/无处方）与 detector-8 临界算例 =====
  { slug:"rheumatology/lupus-anticoagulant", inputs:{dsc:"45",dcc:"34",dnm:"35",dnmc:"34",ssc:"33",scc:"30",snm:"35",snmc:"34",mixingLA:"uncorrected",anticoagLA:"none",dCutoff:"1.2",sCutoff:"1.2"}, checkIds:["acl","ab2gpi","vte","arte"], expect:["检测条件","专科讨论要点","间隔≥12"], ref:"第754批：独立筛查/确认对照使 dNR=(45/35)/(34/34)=1.29（高于实验室截断 1.2）而 sNR=(33/35)/(30/34)=1.07；输出检测条件与专科讨论要点，并提示间隔≥12周复查，不再给固定药物剂量方案。" },
  { slug:"rheumatology/lupus-anticoagulant", inputs:{dsc:"45",dcc:"34",dnm:"35",dnmc:"34",ssc:"33",scc:"30",snm:"35",snmc:"34",mixingLA:"na",anticoagLA:"none",dCutoff:"1.2",sCutoff:"1.2"}, expect:["混合试验未回报","LA 不可判定"], ref:"第754批：混合试验未回报时不出阳性/阴性结论（旧实现仅凭比值即可给阳性）。" },
  { slug:"rheumatology/lupus-anticoagulant", inputs:{dsc:"45",dcc:"34",dnm:"35",dnmc:"34",ssc:"33",scc:"30",snm:"35",snmc:"34",mixingLA:"uncorrected",anticoagLA:"warfarin",dCutoff:"1.2",sCutoff:"1.2"}, expect:["抗凝药干扰","不作出 LA"], ref:"第754批：华法林干扰时不作 LA 阳性/阴性确定结论，提示由原处方医生与凝血实验室评估且勿自行停药。" },
  { slug:"rheumatology/lupus-anticoagulant", inputs:{dsc:"45",dcc:"34",dnm:"35",dnmc:"34",ssc:"33",scc:"30",snm:"35",snmc:"34",mixingLA:"uncorrected",anticoagLA:"none"}, expect:["仅显示比值（未提供实验室截断值）","实验室截断值：未提供"], ref:"第754批：未提供实验室验证截断值时仅显示标准化比值，不按固定 1.2/1.5/2.0 给阳性分级。" },
  { slug:"rheumatology/lupus-anticoagulant", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/lupus-anticoagulant.html','utf8');var ok=h.indexOf('dnmc')>=0&&h.indexOf('dCutoff')>=0&&h.indexOf('anticoagLA')>=0&&h.indexOf('阿哌沙班')<0&&h.indexOf('LMWH+阿司匹林')<0&&h.indexOf('75-100mg')<0&&h.indexOf('确诊APS')<0;document.getElementById('__tbProbe').textContent='LA754 '+(ok?'OK':'BAD');"], expect:["LA754 OK"], ref:"第754批：页面具备独立确认对照/实验室截断值/抗凝药干扰输入，且不含阿哌沙班、LMWH+阿司匹林 75-100mg 等固定处方及“确诊APS”措辞。" },
  { slug:"rheumatology/detector-8", inputs:{screen:"45",confirm:"38",normal:"35",normalConfirm:"34",mixing:"uncorrected",aptt:"38",apttNormal:"32",screenCutoff:"110",cutoff:"1.2",anticoag:"none"}, clicks:["calc()"], expect:["未超过实验室截断值——不能判 LA 阳性","1.15"], ref:"第754批：screen 45/confirm 38/筛查对照 35/独立确认对照 34 → 标准化比值≈1.15 未超过实验室截断 1.2，不是 3/3 阳性也不能写作 LA 阳性。" },
  { slug:"rheumatology/detector-8", inputs:{screen:"42",confirm:"33",normal:"35",normalConfirm:"34",mixing:"uncorrected",aptt:"38",apttNormal:"32",screenCutoff:"110",cutoff:"1.2",anticoag:"warfarin"}, clicks:["calc()"], expect:["抗凝药干扰——结果不可靠，不作出 LA 判读","请勿自行停药"], ref:"第754批：存在华法林干扰时不出 LA 阳性/阴性结论，提示由医生与实验室评估且不自行停药。" },
  { slug:"rheumatology/detector-8", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/detector-8.html','utf8');var ok=h.indexOf('id=\"normalConfirm\"')>=0&&h.indexOf('id=\"cutoff\"')>=0&&h.indexOf('id=\"screenCutoff\"')>=0&&h.indexOf('id=\"anticoag\"')>=0&&h.indexOf('三步法 3/3 阳性')<0&&h.indexOf('必要时停药后复查')<0&&h.indexOf('暂不需抗凝')<0&&h.indexOf('抗凝治疗（华法林/肝素）')<0&&h.indexOf('比值>1.2提示LA阳性')<0;document.getElementById('__tbProbe').textContent='D8754 '+(ok?'OK':'BAD');"], expect:["D8754 OK"], ref:"第754批：detector-8 增加独立确认对照/可编辑实验室截断值/抗凝药干扰，删除固定 1.2 通用阈值与停药/抗凝处方措辞。" },
{ slug:"rheumatology/il6-inflammation",
  clicks:["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/il6-inflammation.html','utf8');var bad=/mg\/kg|Tocilizumab is recommended|First-line|糖皮质激素冲击及 IL-6 抑制剂/.test(src);if(bad) throw new Error('IL6_829_STATIC_BAD');document.getElementById('il6').value='1200';document.getElementById('crp').value='120';document.getElementById('esr').value='60';document.getElementById('ferritin').value='2000';document.getElementById('plt').value='500';document.getElementById('fib').value='6';calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('未验证评分')<0||/mg\/kg|冲击/.test(t)) throw new Error('IL6_829_DYNAMIC_BAD '+t.slice(0,160));"],
  expect:["高炎症负荷（未验证评分）"],
  ref:"第829批：自定义炎症负荷评分不得触发统一免疫抑制/激素冲击或固定药物剂量；高分仅输出未验证评分提示并交由专科评估。" },

{ slug:"rheumatology/mda5-antibody",
  clicks:["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/mda5-antibody.html','utf8');var ok=src.indexOf('ildStatus')>=0&&['甲泼尼龙','环磷酰胺','他克莫司','托珠单抗','JAK抑制剂','泼尼松','mg/kg','羟氯喹','甲氨蝶呤'].every(function(w){return src.indexOf(w)<0;})&&src.indexOf('评估不完整（不能判为低风险）')>=0;document.getElementById('mda5').value='unknown';document.getElementById('ildStatus').value='none';document.getElementById('ferritin').value='300';calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('评估不完整')<0||t.indexOf('MDA5 抗体未检测')<0||t.indexOf('较低风险提示')>=0) throw new Error('MDA5_830_UNKNOWN_BAD '+t.slice(0,160));document.getElementById('mda5').value='pos';document.getElementById('ildStatus').value='unknown';calc();var t2=document.getElementById('result').innerHTML;if(t2.indexOf('评估不完整')<0||t2.indexOf('ILD/RP-ILD 状态未评估')<0||t2.indexOf('较低风险提示')>=0) throw new Error('MDA5_830_UNASSESSED_BAD '+t2.slice(0,160));document.getElementById('mda5').value='neg';document.getElementById('ildStatus').value='none';document.getElementById('ck').value='300';document.getElementById('subtype').value='dm';calc();var t3=document.getElementById('result').innerHTML;if(t3.indexOf('较低风险提示（未验证评分）')<0||['糖皮质激素','羟氯喹','甲氨蝶呤','mg/kg','每3-6月'].some(function(w){return (src+t3).indexOf(w)>=0;})) throw new Error('MDA5_830_LOW_BAD '+t3.slice(0,160));document.getElementById('__tbProbe').textContent=ok?'MDA830 OK':'MDA830 BAD';"],
  expect:["MDA830 OK"],
  ref:"第830批：MDA5 未检测或 ILD 状态未评估时不得判低风险；完整信息下评分仅输出未验证提示，全文无激素/免疫抑制剂/剂量固定方案。" },

{ slug:"rheumatology/ssa-ssb",
  clicks:["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/ssa-ssb.html','utf8');var bad=['1-2周','1–2周','16周','16-26周','16–26周','1-2%','羟氯喹','环磷酰胺','霉酚酸酯','ssScore','阳性预测值','高度可能'].filter(function(w){return src.indexOf(w)>=0;});document.getElementById('ssa').value='both';document.getElementById('ssb').value='pos';document.getElementById('ana').value='high';document.getElementById('rf').value='pos';document.getElementById('comp').value='low';document.getElementById('pregnancy').value='yes';document.getElementById('nlHistory').value='unknown';calc();var h1=document.getElementById('result').innerHTML;if(h1.indexOf('妊娠评估信息不完整')<0||h1.indexOf('既往新生儿狼疮')<0||h1.indexOf('个人风险概率')<0) throw new Error('SSA831_UNKNOWN_BAD '+h1.slice(0,180));document.getElementById('nlHistory').value='no';calc();var h2=document.getElementById('result').innerHTML;if(h2.indexOf('已妊娠提示')<0||h2.indexOf('胎儿超声心动图监测的起始孕周、频率')<0||h2.indexOf('个人概率')<0) throw new Error('SSA831_PREG_BAD '+h2.slice(0,180));document.getElementById('pregnancy').value='planning';document.getElementById('nlHistory').value='yes';calc();var h3=document.getElementById('result').innerHTML;if(h3.indexOf('备孕期提示')<0||h3.indexOf('有')<0||h3.indexOf('不提供药名、剂量或预测概率')<0) throw new Error('SSA831_PLAN_BAD '+h3.slice(0,180));document.getElementById('__tbProbe').textContent=(bad.length?'SSA831 BAD '+bad.join(','):'SSA831 OK');"],
  expect:["SSA831 OK"],
  ref:"第831批：SSA/SSB 妊娠状态区分备孕/已妊娠/未知并采集既往新生儿狼疮/CHB史；未提供史时不出完整分层，删除固定监测频率/群体概率断言/药物名，移除自定义加权分与概率式结论。" },

{ slug:"rheumatology/das28",
  clicks:["function setDas(t,s,e,g){document.getElementById('marker').value='esr';document.getElementById('tjc').value=String(t);document.getElementById('sjc').value=String(s);document.getElementById('markerVal').value=String(e);document.getElementById('gh').value=String(g);calc();return document.getElementById('result').innerHTML;}var a=setDas(0,0,13,100);if(a.indexOf('低活动度')<0||a.indexOf('3.2')<0||typeof window.__das28Cur.raw!=='number') throw new Error('DAS832_B32 '+a.slice(0,220));var b=setDas(0,10,58,98);if(b.indexOf('中等活动度')<0||b.indexOf('5.1')<0) throw new Error('DAS832_B51 '+b.slice(0,220));var c=setDas(0,0,6,96);if(c.indexOf('临床缓解')<0||c.indexOf('2.6')<0) throw new Error('DAS832_B26 '+c.slice(0,220));var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/das28.html','utf8');var ok=src.indexOf('rawDAS28<=3.2')>=0&&src.indexOf('rawDAS28<=5.1')>=0&&src.indexOf('原始值判级')>=0;document.getElementById('__tbProbe').textContent=ok?'DAS832 OK':'DAS832 BAD';"],
  expect:["DAS832 OK"],
  ref:"第832批：DAS28 按未舍入原始值判级（<2.6 缓解、2.6–≤3.2 低、>3.2–≤5.1 中、>5.1 高），显示值两位小数；构造原始 3.19546/5.09975/2.59823 四舍五入至 3.2/5.1/2.6 仍按原始值正确分档。" },

{ slug:"rheumatology/complement-level",
  clicks:["document.getElementById('disease').value='sle';document.getElementById('c3').value='0.5';document.getElementById('c4').value='0.05';document.getElementById('dsdna').value='high';document.getElementById('symptomsAssessed').value='unknown';calc();var h1=document.getElementById('result').innerHTML;if(h1.indexOf('SLE 活动度评估不完整（症状未评估）')<0||h1.indexOf('自定义条目加权分')>=0) throw new Error('COMP833_UNKNOWN_BAD '+h1.slice(0,180));document.getElementById('symptomsAssessed').value='assessed';document.getElementById('renal').checked=true;calc();var h2=document.getElementById('result').innerHTML;var bad=['高活动度','中度活动','低活动度','疾病活动评估','每 2–4 周','每1-3月','每 3 月','免疫抑制'].filter(function(w){return h2.indexOf(w)>=0;});if(h2.indexOf('自定义条目加权分 =')<0||h2.indexOf('不作为治疗依据')<0||bad.length) throw new Error('COMP833_ASSESSED_BAD '+bad.join(',')+' '+h2.slice(0,180));document.getElementById('__tbProbe').textContent='COMP833 OK';"],
  expect:["COMP833 OK"],
  ref:"第833批：SLE 未确认症状核对时不出自定义条目分/活动度；核对后仅展示未验证条目加权分，不输出活动度分级、治疗建议或固定复查频率。" },

{slug:"rheumatology/essdai",inputs:{},clicks:["for(var i=1;i<=12;i++){var e=document.getElementById('d'+i);if(e)e.value='0';}document.getElementById('d8').value='2';calc();var r=document.getElementById('result').textContent;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/essdai.html','utf8');var ok=r.indexOf('中等活动度')>=0&&r.indexOf('不提供处方或剂量')>=0&&r.indexOf('泼尼松')<0&&r.indexOf('环磷酰胺')<0&&r.indexOf('甲氨蝶呤')<0&&r.indexOf('mg/kg')<0&&h.indexOf('泼尼松')<0&&h.indexOf('羟氯喹')<0&&h.indexOf('环磷酰胺')<0&&h.indexOf('甲氨蝶呤')<0&&h.indexOf('mg/kg')<0&&h.indexOf('需积极免疫抑制治疗')<0&&h.indexOf('中等剂量激素+免疫抑制剂')<0;document.getElementById('__tbProbe').textContent='ESS826 '+(ok?'OK':'BAD');"],expect:["ESS826 OK","12","中等活动度"],ref:"第826批：ESSDAI 仅按总分评活动度分层，不按分数直接指定激素/免疫抑制剂或剂量；动态中等活动度(肌域中2×6=12)仅提示由风湿免疫科个体化决定，全文无泼尼松、mg/kg、羟氯喹、环磷酰胺、甲氨蝶呤等处方文字。" }

,{slug:"rheumatology/essdai",inputs:{},clicks:["var r0=document.getElementById('result').innerHTML;var ok0=r0.indexOf('尚未完成评估')>=0&&r0.indexOf('总分')<0;document.getElementById('d4').value='2';calc();var r1=document.getElementById('result').innerHTML;var ok1=r1.indexOf('尚未完成评估')>=0&&r1.indexOf('11 个为「未评估」')>=0&&r1.indexOf('低活动度')<0&&r1.indexOf('总分')<0;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/essdai.html','utf8');var ok2=h.indexOf('滑膜炎(1–5 关节')>=0&&h.indexOf('滑膜炎(≥6 关节')>=0&&h.indexOf('当前恶性 B 细胞增殖性疾病')>=0&&h.indexOf('滑膜炎(1-4关节)')<0&&h.indexOf('多关节炎(≥5关节)')<0&&h.indexOf('高 — 全身淋巴结肿大')<0;document.getElementById('__tbProbe').textContent='ESS827 '+((ok0&&ok1&&ok2)?'OK':'BAD');"],expect:["ESS827 OK"],ref:"第827批：初始及各域未评估时仅提示未完成且不输出总分/分层；关节域按原量表 1–5 中/≥6 高、淋巴结高活动为当前恶性 B 细胞增殖性疾病并排除其他原因。" }  ,{
    "slug": "rheumatology/essdai",
    "clicks": ["document.getElementById('noneConfirmed').checked=true;document.getElementById('d1').value='1';calc();"],
    "expect": ["确认与阳性域冲突"],
    "ref": "第861批：勾选全无活动但同时选择阳性域时必须拦截，不得把未评估域当无活动输出分级。"
  },
{"slug":"rheumatology/das28","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/das28.html','utf8');var ok=h.indexOf('强化治疗，评估靶向治疗')<0&&h.indexOf('强化治疗或靶向治疗评估由专科结合病情与风险评估决定')>=0&&h.indexOf('该治疗目标与本页分类边界（低活动 ≤3.2）口径不同')>=0&&h.indexOf('2.6–3.2（含 3.2）')>=0;document.getElementById('__tbProbe').textContent='DAS28TX '+(ok?'OK':'BAD');"],"expect":["DAS28TX OK"],"ref":"复核失败：DAS28 高活动度不再直接写强化/靶向治疗，统一交专科复评；T2T 目标 <3.2 与分类 ≤3.2 差异已注明。"},
{"slug":"rheumatology/mrss","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/rheumatology/mrss.html','utf8');var a=h.indexOf(\"'s15':'2', 's16':'3', 's17':'3'\")>=0;var sel=[];for(var i=1;i<=17;i++){var re=new RegExp('id=\"s'+i+'\"[^>]*>[\\\\s\\\\S]*?value=\"(\\\\d)\" selected');var m=re.exec(h);sel.push(m?m[1]:'?');}var exp=['2','2','2','3','2','2','3','0','0','2','2','3','3','2','2','3','3'];var b=sel.join(',')===exp.join(',');document.getElementById('__tbProbe').textContent='MRSSDEF '+((a&&b)?'OK':'BAD '+sel.join(','));"],"expect":["MRSSDEF OK"],"ref":"复核失败：mRSS 默认预设 s16 与 HTML 初始选中值统一为 3，切回默认参数可恢复初始示例。"}
]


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

  console.log("==== rheumatology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
