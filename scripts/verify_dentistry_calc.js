#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  {
    slug: "dentistry/caries-risk",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"f1\",type:'text',value:\"1\"},{id:\"f2\",type:'text',value:\"1\"},{id:\"f3\",type:'text',value:\"1\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"f1\").value=\"1\";__els.find(function(e){return e.id===\"f1\";}).value=\"1\";document.getElementById(\"f2\").value=\"1\";__els.find(function(e){return e.id===\"f2\";}).value=\"1\";document.getElementById(\"f3\").value=\"1\";__els.find(function(e){return e.id===\"f3\";}).value=\"1\";calc();__sync();__caries_riskExtras();document.getElementById(\"f1\").value=\"3\";__els.find(function(e){return e.id===\"f1\";}).value=\"3\";document.getElementById(\"f2\").value=\"3\";__els.find(function(e){return e.id===\"f2\";}).value=\"3\";document.getElementById(\"f3\").value=\"3\";__els.find(function(e){return e.id===\"f3\";}).value=\"3\";calc();__sync();__caries_riskExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAILCR n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAILCR n=3 last={\"f1\":\"3\",\"f2\":\"3\",\"f3\":\"3\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
{
  "slug": "dentistry/alveolar-bone-loss",
  "inputs": {
    "remaining": "12",
    "rootLen": "14", "type": "horizontal", "method": "ratio"
  },
  "expect": [
    "85.7%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/alveolar-bone-loss",
  "clicks": ["document.getElementById('remaining').value='15';document.getElementById('rootLen').value='10';calc();var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='ALVBAD '+((got==='')?'OK':'BAD '+got);"],
  "expect": ["ALVBAD OK"],
  "ref": "剩余骨高 15>根长 10 属错误态：复制须被同一校验拦截，剪贴板不得出现 −50% 吸收率或 150% 支持率。"
},
  // 注：dentistry/analysis-11 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  "slug": "dentistry/bite-contact",
  "inputs": {
    "lf": "38",
    "rf": "25",
    "lb": "30",
    "rb": "20"
  },
  "expect": [
    "33.6%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/bridge-span",
  "inputs": {
    "missingNum": "2"
  },
  "expect": ["2\nincisor\nincisor\npremolar\nmolar\n🦷 基牙 前磨牙 138mm² ⬛ 桥体 切牙 126mm² ⬛ 桥体 切牙 126mm² 🦷 基牙 磨牙 310mm² 448 基牙面积和 (mm²) 252 缺失牙面积和 (mm²) 1.78 面积比 基牙/缺失牙面积比 0 0.8 临界 1.0 达标 1.5 充足 符合Ante法则 建议：基牙支持力充足，固定桥设计可行。"],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/bruxism-force",
  "inputs": {
    "episodes": "23",
    "duration": "8",
    "emg": "60",
    "mvc": "600",
    "sleep": "7"
  },
  "expect": [
    "66240"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/bruxism-force",
  "inputs": {
    "episodes": "20",
    "duration": "8",
    "emg": "90",
    "mvc": "600",
    "sleep": "7"
  },
  "expect": [
    "重度磨牙症",
    "86400"
  ],
  "ref": "自建复合分：事件 20 次/夜→3 分、EMG 90%MVC→3 分，合计 6 分 ⇒ 重度磨牙症；峰值力 600×90%=540N，累计负荷 540×20×8=86400 N·s。"
     + "默认态（12 次/60%MVC ⇒ 4 分中度）不含「重度磨牙症」与 86400 ⇒ 强判别。该分档为工具自建，页面已标注非 ICSD 原文分级。"
},
{
  "slug": "dentistry/calc-1",
  "inputs": {
    "d": "5",
    "m": "3",
    "f": "4"
  },
  "expect": [
    "D+M+F = 12（恒牙龋坏、缺失、充填牙数之和）"
  ],
  "ref": "DMFT = D+M+F = 5+3+4 = 12 > 10 ⇒ classify 返回「龋病风险较高」（默认 d/m/f 为空 ⇒ 显示空态提示）。结论串随输入连续变化，且非静态文案（原 expect「DMFT」相关单值零判别力）。"
},
// 已移除 dentistry/calc-1 的空态守卫用例（inputs 0/0/0 + click 清空，expect「请填写龋坏（D）…」）。
// 原因：该页 DOMContentLoaded 启动即执行 `calc(1)`（explicit=1），而三个输入默认 value 均为空 ⇒
// 默认加载态**本来**就渲染同一条 tip-error「请填写…」，清空再点计算与默认态逐字节相同 ⇒ 判别力 0。
// 该 slug 另保留「5/3/4 ⇒ D+M+F = 12」与「0/0/0 ⇒ D+M+F = 0」两条可判别用例，故按纪律删除本条。
{
 "slug": "dentistry/calc-1",
 "inputs": {
   "d": "0",
   "m": "0",
   "f": "0"
 },
 "expect": [
   "D+M+F = 0（恒牙龋坏、缺失、充填牙数之和）"
 ],
 "ref": "0 是合法牙数（不是空输入）：d=m=f=0 → DMFT=0、风险较低，必须正常输出；若守卫误把数值 0 当空、或页面仍吞掉 0，则该串不出现。默认态为空 ⇒ 显示提示，故本用例非 all_default。"
},
{
  "slug": "dentistry/caries-risk",
  "inputs": {
    "f1": "1"
  },
  "clicks": ["document.getElementById('f1').value='1';__markScaleDirty();calc();"],
  "expect": [
    "1/27",
    "自查提示：偏低"
  ],
  "ref": "九项等权自查：f1=1 → 总分 1/27、偏低；旧加权实现 f1=1 输出 94% 避龋机会，已废弃。"
},
{
  "slug": "dentistry/complete-denture",
  "inputs": {
    "rest": "113",
    "occlusal": "72",
    "age": "65",
    "targetFS": "3"
  },
  "expect": [
    "110.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/complete-denture",
  "clicks": ["document.getElementById('rest').value='70';document.getElementById('occlusal').value='66';document.getElementById('targetFS').value='4';calc();var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='CDCPY '+((got.indexOf('VDO=66.0')>=0&&got.indexOf('67.0')<0)?'OK':'BAD '+got);"],
  "expect": ["CDCPY OK"],
  "ref": "目标间隙 4 mm：复制的推荐 VDO 须用 rest−4=66.0 mm，不得沿用固定 3 mm 得 67.0 mm；复制与主结果同一口径。"
},
{
  "slug": "dentistry/dental-arch-development",
  "inputs": {
    "age": "12",
    "ucWidth": "28",
    "lcWidth": "22",
    "leeway": "0"
  },
  "expect": [
    "12岁"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/dental-arch-development",
  "inputs": {
    "age": "12",
    "ucWidth": "28",
    "lcWidth": "22",
    "leeway": ""
  },
  "expect": [
    "间隙未测量"
  ],
  "ref": "替牙间隙留空属未测状态，不得按 0 兜底成「间隙基本平衡」；须提示补充测量，已实测为 0 才走平衡分支。"
},
{
  "slug": "dentistry/gingival-index",
  "inputs": {
    "t16_0": "3",
    "t16_1": "3",
    "t16_2": "3",
    "t16_3": "3",
    "t16_bop": "1",
    "t21_0": "0",
    "t21_1": "0",
    "t21_2": "0",
    "t21_3": "0",
    "t21_bop": "0",
    "t24_0": "0",
    "t24_1": "0",
    "t24_2": "0",
    "t24_3": "0",
    "t24_bop": "0",
    "t36_0": "0",
    "t36_1": "0",
    "t36_2": "0",
    "t36_3": "0",
    "t36_bop": "0",
    "t41_0": "0",
    "t41_1": "0",
    "t41_2": "0",
    "t41_3": "0",
    "t41_bop": "0",
    "t44_0": "0",
    "t44_1": "0",
    "t44_2": "0",
    "t44_3": "0",
    "t44_bop": "0"
  },
  "expect": [
    "17% BOP阳性率"
  ],
  "ref": "6 牙 × 4 位点全部显式注入（动态 id `<tooth>_<si>`，未注入的位点 parseInt('')=NaN 会让 GI 整体变 NaN）：t16 四位点均 3、其余 0 ⇒ GI = 12/24 = 0.50（轻度牙龈炎）；BOP 仅 t16 为 1 ⇒ 1/6 = 16.67% → toFixed(0) = 17%（默认全 0 ⇒ GI 0.00「牙龈健康」/ BOP 0%「BOP阴性/极少」）。"
},
{
  "slug": "dentistry/implant-dimensions",
  "inputs": {
    "boneWidth": "11.5",
    "boneHeight": "12", "position": "molar", "boneType": "2"
  },
  "expect": [ "9.5 最大可用直径" ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/oral-cancer-screening",
  "inputs": {
    "t": "1",
    "n": "0",
    "m": "0"
  },
  "expect": [
    "5年生存率75-85%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/oral-ulcer",
  "inputs": {
    "size": "8", "count": "1-5", "duration": "active", "healtime": "7-14"
  },
  "expect": [
    "中间型/需进一步评估"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/orthodontic-force",
  "inputs": {
    "force": "90",
    "rsa": ""
  },
  "expect": [
    "0.692"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/periodontal-pocket",
  "inputs": {
    "pd": "8",
    "gmcej": "1"
  },
  "expect": [
    "9.0mm"
  ],
  "ref": "auto-restore"
},

{
  "slug": "dentistry/root-canal-length",
  "inputs": {
    "xray": "36",
    "mag": "5",
    "file": "20",
    "remain": "1",
    "safe": "0.5"
  },
  "expect": [
    "27.62"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/root-canal-length",
  "clicks": ["document.getElementById('xray').value='36';document.getElementById('mag').value='5';document.getElementById('file').value='20';document.getElementById('remain').value='1';document.getElementById('stoppoint').value='0';document.getElementById('safe').value='0';calc();var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='RCCPY '+((got.indexOf('27.62')>=0&&got.indexOf('34.29')<0)?'OK':'BAD '+got);"],
  "expect": ["RCCPY OK"],
  "ref": "同时提供插锉数据时，复制的实际牙长须取两法平均 27.62 mm，不得退回影像法单值 34.29 mm；复制与主结果同一计算入口。"
},
{
  "slug": "dentistry/salivary-flow",
  "inputs": {
    "volume": "6.5",
    "time": "5"
  },
  "expect": [
    "1248"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/sialography",
  "checkIds": [
    "f_punctate",
    "f_globular",
    "f_cavitary"
  ],
  "expect": [
    "舍格伦综合征(Sjögren)"
  ],
  "ref": "勾选点状/球状/囊状扩张三项 ⇒ 「舍格伦综合征」命中 3 个特征（慢性复发性涎腺炎仅命中点状+球状 2 项）居首，confidence = 3/5 = 60% ⇒ 「较符合」。默认无勾选 ⇒ calc 早退输出「请勾选观察到的影像特征后判读。」"
},
{
  "slug": "dentistry/tongue-oral-health",
  "inputs": {
    "color": "red"
  },
  "expect": [
    "主要体质 阴虚内热",
    "调护建议 滋阴清热"
  ],
  "ref": "color=red（红舌）⇒ 主要体质「阴虚内热」（符合度 100%）、调护建议「滋阴清热：忌辛辣煎炸…」。⚠ 原注入 color=normal 恰为页面 select 默认选中项 ⇒ 默认态输出同样命中「保持均衡饮食与口腔卫生」（真逃生），故改注入非默认舌色。默认态为「正常/平和」，不含阴虚内热/滋阴清热。"
},
{
  "slug": "dentistry/tooth-preparation",
  "inputs": {
    "angle": "15",
    "height": "5",
    "diameter": "8"
  },
  "expect": [
    "7.5°"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/wisdom-tooth",
  "inputs": {
    "winter": "distoangular"
  },
  "expect": [ "4 方向评分", "远中阻生去骨量大" ],
  "ref": "winter=distoangular（远中阻生）⇒ Winter 方向评分 4（默认 mesioangular 为 1）、附加因素「远中阻生去骨量大」、总难度分 8（默认 5）。⚠ 原注入 mesioangular 恰为页面 select 默认选中项 ⇒ 默认态即输出「1 方向评分」（真逃生），故改注入非默认方向。"
},
{
  "slug": "dentistry/zirconia-aesthetics",
  "inputs": {
    "position": "premolar"
  },
  "expect": [ "1100 抗弯强度" ],
  "ref": "auto-restore"
},
{
  "slug": "dentistry/oral-cancer-screening",
  "inputs": { "t": "1", "n": "0", "m": "0" },
  "clicks": ["document.getElementById('m').value='';calc();document.getElementById('result').textContent='PARTIAL:'+document.getElementById('result').innerHTML.replace(/<[^>]*>/g,'').trim();"],
  "expect": ["PARTIAL:请输入原发肿瘤 T、淋巴结 N 与远处转移 M 后再分期。"],
  "ref": "原生缺陷修复：T/N/M 三个下拉改为「请选择…」空值默认，首屏不再直接给出 III 期与治疗方案。"
},
{
  "slug": "dentistry/oral-cancer-screening",
  "inputs": { "t": "is", "n": "0", "m": "0" },
  "expect": ["0期"],
  "ref": "正例：选择 Tis/N0/M0 后照常出 0 期（恢复原结论，空值占位不改变计算）。"
},
{
  "slug": "dentistry/caries-risk",
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/九项因素总分/.test(__b)&&/当前为默认评分/.test(__b)&&!/自查提示|风险等级|风险分级|建议|诊断|治疗/.test(__b);document.getElementById('result').innerHTML=__ok?'__CR_DEF_OK__':'__CR_DEF_FAIL__ '+__b;"],
  "expect": ["__CR_DEF_OK__"],
  "ref": "默认态：只出九项因素总分 0/27，结果区不含自查提示/建议/诊断/治疗。"
},
{
  "slug": "dentistry/caries-risk",
  "inputs": {"f1":"3","f2":"3","f3":"3","f4":"3","f5":"3","f6":"3","f7":"3","f8":"3","f9":"3"},
  "expect": ["27/27", "自查提示：偏高"],
  "ref": "九项均 3 分 ⇒ 总分 27/27，自查提示偏高；确认 dirty 后提示文案才出现。"
},
{
  "slug": "dentistry/caries-risk",
  "inputs": {"f1":"3","f2":"3","f3":"3","f4":"3","f5":"3","f6":"3","f7":"3","f8":"3","f9":"3"},
  "clicks": ["resetAll();var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/九项因素总分/.test(__b)&&/当前为默认评分/.test(__b)&&!/自查提示|风险等级|风险分级|建议|诊断|治疗/.test(__b);document.getElementById('result').innerHTML=__ok?'__CR_RST_OK__':'__CR_RST_FAIL__ '+__b;"],
  "expect": ["__CR_RST_OK__"],
  "ref": "重置态：resetAll() 九项归 0 并清 dirty，自查提示与建议消失。"
},



{
  "slug": "dentistry/caries-risk",
  "clicks": ["var v={f1:3,f2:3,f3:3,f4:3,f5:3,f6:3,f7:1,f8:1,f9:1};Object.keys(v).forEach(function(k){document.getElementById(k).value=String(v[k]);});__scaleDirty=true;calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='CR59 '+((t.indexOf('21/27')>=0&&t.indexOf('自查提示：偏高')>=0)?'OK':'BAD');"],
  "expect": ["CR59 OK"],
  "ref": "九项等权：f1–f6=3、f7–f9=1 ⇒ 总分 21/27，自查提示偏高；旧加权 55 分口径已废弃。"
},
{
  "slug": "dentistry/caries-risk",
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;var msg='';var oldT=ToolBox.showToast;ToolBox.showToast=function(m){msg=String(m);};try{resetAll();}catch(e){}ToolBox.showToast=oldT;document.getElementById('__tbProbe').textContent='CR63 '+((got.indexOf('九项自查总分')>=0&&msg.indexOf('已重置')>=0)?'OK':'BAD');"],
  "expect": ["CR63 OK"],
  "ref": "N63：`i18nText()` 无参调用改为中英直出文案——复制结果返回含「九项自查总分」的完整文本，重置 toast 返回「已重置九项因素」；旧实现两个提示串都取不到 key。默认态不执行 clicks，不出现 CR63 探针。"
},
{
  "slug": "dentistry/periodontal-pocket",
  "clicks": ["var q=String.fromCharCode(39);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/periodontal-pocket.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/dentistry/periodontal-pocket.json','utf8');var ok=h.indexOf('exportCsv('+q+'periodontal-pocket-sites.csv'+q+',rows)')>=0&&h.indexOf('exportTable(')<0&&h.indexOf('临床附着丧失 CAL (mm)')>=0&&dd.indexOf('轻度 CAL 1~2mm')<0&&dd.indexOf('正常 0–1mm、轻度 2–3mm、中度 4–5mm、重度 ≥6mm')>=0&&en.indexOf('simplified CAL grading')>=0;document.getElementById('__tbProbe').textContent='CALGRADE '+(ok?'OK':'BAD');"],
  "expect": ["CALGRADE OK"],
  "ref": "12-N122/N123：FAQ 分档由旧「轻度1~2/中度3~4」改为与代码、表格、引据一致的简化 CAL 分档（0–1/2–3/4–5/≥6）；导出由 TBKit 历史表改为已记录位点的「PD/GM/CAL/简化分档」CSV，无位点时提示先添加。旧版旧 FAQ 与 exportTable 命中 ⇒ 变红；默认态不产生该哨兵，零逃生。"
},
{
  "slug": "dentistry/periodontal-pocket",
  "inputs": { "pd": "2", "gmcej": "-3" },
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='PPCOPY '+((got.indexOf('CAL=0.0mm')>=0&&got.indexOf('-1.0')<0)?'OK':'BAD '+got);"],
  "expect": ["PPCOPY OK"],
  "ref": "PD=2、龈缘距离=-3：原始和=-1，页面 CAL 按 0 计；复制必须复用同一校验与钳制结果，输出 CAL=0.0mm，不得输出原始和 -1.0mm。"
},
{
  "slug": "dentistry/periodontal-pocket",
  "inputs": { "pd": "-1", "gmcej": "2" },
  "expect": ["PD 不能为负值"],
  "ref": "PD=-1 为非法输入：结果区给出明确提示，不出 CAL 数值与分级结论；复制/加记录走同一校验。"
},
{
  "slug": "dentistry/orthodontic-force",
  "inputs": { "force": "20", "movement": "tipping", "tooth": "incisor", "rsa": "" },
  "clicks": ["var h1=document.getElementById('result').innerHTML;var m1=/left:([0-9.]+)%/.exec(h1);var e=document.getElementById('force');e.value='21';calc();var h2=document.getElementById('result').innerHTML;var m2=/left:([0-9.]+)%/.exec(h2);var p1=parseFloat(m1[1]),p2=parseFloat(m2[1]);document.getElementById('__tbProbe').textContent='OFPIX '+((Math.abs(p1-50)<0.01&&p2>p1&&p2<51.5)?'OK':'BAD '+p1+'/'+p2);"],
  "expect": ["OFPIX OK"],
  "ref": "倾斜移动软下限 20g：旧映射 20g 指针 12.5%、刚过 20 跳到约 50%；修复后两段在 softMin 连续，20g=50%，21g≈50.83% 仅微增，不发生临界点跳变。"
},
{
  "slug": "dentistry/bite-contact",
  "inputs": { "lf": "0", "rf": "0", "lb": "30", "rb": "20" },
  "clicks": ["var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BCZERO '+((h.indexOf('后/前比不可计算')>=0&&h.indexOf('前后比异常')<0)?'OK':'BAD');"],
  "expect": ["BCZERO OK"],
  "ref": "左右前牙均 0、后牙有值：后/前比分母为 0 不可计算，页面须说明不可计算且不基于无定义比值给「前后比异常」结论；四象限百分比分布保留。"
},
{
  "slug": "dentistry/bite-contact",
  "inputs": { "lf": "", "rf": "25", "lb": "25", "rb": "25" },
  "clicks": ["var old=ToolBox.showToast;var msg='';ToolBox.showToast=function(m){msg=String(m);};normalize();ToolBox.showToast=old;var lf=document.getElementById('lf').value;document.getElementById('__tbProbe').textContent='BCNORM '+((msg.indexOf('非负数值')>=0&&lf==='')?'OK':'BAD '+lf+'/'+msg);"],
  "expect": ["BCNORM OK"],
  "ref": "左前留空时点归一化：旧实现 parseFloat||0 把空值当 0 并覆盖输入；修复后归一化前做与主计算一致的完整性/非负校验，失败时保留原值并提示，真实 0 仍可参与归一化。"
},
{
  "slug": "dentistry/calc-1",
  "inputs": { "d": "1", "m": "", "f": "" },
  "expect": ["请完整填写"],
  "ref": "仅填 D=1：旧实现其余空项按 0 累加直接出 DMFT 1；修复后要求三项均明确填写（0 表示该类为零），留空即提示，不出结论。"
},
{
  "slug": "dentistry/calc-1",
  "inputs": { "d": "1.9", "m": "0", "f": "0" },
  "expect": ["非负整数"],
  "ref": "D=1.9：旧 parseInt 截断为 1；修复后小数判非法，提示须为 0–32 非负整数，不出 DMFT 数值与分级。"
},
{
  "slug": "dentistry/calc-1",
  "inputs": { "d": "30", "m": "3", "f": "0" },
  "expect": ["超过恒牙总数 32"],
  "ref": "D+M+F=33>32：总数超过恒牙总数，提示核对各项牙数，不输出风险分级结论。"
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

  console.log("==== dentistry calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
