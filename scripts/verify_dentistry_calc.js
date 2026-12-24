#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
  {
    slug: "dentistry/caries-risk",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[];for(var __i=1;__i<=9;__i++){__els.push({id:'f'+__i,type:'text',value:''});}var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};var __set=function(v){for(var i=1;i<=9;i++){var id='f'+i;document.getElementById(id).value=String(v);__els[i-1].value=String(v);}};__set(1);calc();__sync();__caries_riskExtras();__set(3);calc();__sync();__caries_riskExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent=(__cap.length===3&&__o.f1==='3'&&__o.f9==='3'?'TAILOK':'TAILBAD n='+__cap.length+' last='+JSON.stringify(__o));"],
    expect: ["TAILOK"],
    ref: "F-N189 尾帧节流：九项全部填写后连续两次计算（全1→全3），第二次最终状态必须进入历史；旧 1 秒节流会丢弃第二次更新。"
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
  "expect": ["2\nincisor\nincisor\npremolar\nmolar\n🦷 基牙 前磨牙 138mm² ⬛ 桥体 切牙 126mm² ⬛ 桥体 切牙 126mm² 🦷 基牙 磨牙 310mm² 448 基牙面积和 (mm²) 252 缺失牙面积和 (mm²) 1.78 面积比 基牙/缺失牙面积比 0 0.8 临界 1.0 达标 1.5 充足 符合Ante法则 建议：基牙面积比达到 Ante 法则参考值；仅作面积比参考，固定桥是否可行须结合牙周支持、咬合与修复专业评估。"],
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
  "slug": "dentistry/bruxism-force",
  "inputs": {"episodes":"0","duration":"8","emg":"60","mvc":"600","sleep":"7"},
  "expect": ["累计负荷"],
  "ref": "事件次数 0 为合法零值：零事件可计算，峰值力与累计负荷出结果，不被判为非法输入。"
},
{
  "slug": "dentistry/bruxism-force",
  "clicks": ["document.getElementById('emg').value='0';document.getElementById('episodes').value='20';document.getElementById('duration').value='8';document.getElementById('mvc').value='600';document.getElementById('sleep').value='7';calc();var b=document.getElementById('result').innerHTML;var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='BRXEMG '+(b.indexOf('有效正数')>=0&&got===''?'OK':'BAD b='+b+'|'+got);"],
  "expect": ["BRXEMG OK"],
  "ref": "EMG=0 与复制同守卫：肌电比例须为有效正数，拒绝零肌电并拦截复制。"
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
  "inputs": {"f1":"1","f2":"0","f3":"0","f4":"0","f5":"0","f6":"0","f7":"0","f8":"0","f9":"0"},
  "clicks": ["__markScaleDirty();calc();"],
  "expect": ["1/27", "自查提示：偏低"],
  "ref": "九项等权自查：九项全部明确填写（f1=1、其余为 0）→ 总分 1/27、偏低；旧加权实现 f1=1 输出 94% 避龋机会，已废弃。缺项态不得计算总分由 partial 用例覆盖。"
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
    "示意分期（未区分临床/病理）",
    "不提供固定生存率"
  ],
  "ref": "T1N0M0 只出简化示意分期与免责声明，不提供固定 5 年生存率或确定性治疗指令；旧生存率数字不得再出现。"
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
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=__b.indexOf('0/9')>=0&&__b.indexOf('尚缺 9 项')>=0&&__b.indexOf('不生成总分')>=0&&__b.indexOf('九项因素总分')<0&&__b.indexOf('自查提示：')<0&&__b.indexOf('风险等级')<0;document.getElementById('result').innerHTML=__ok?'__CR_DEF_OK__':'__CR_DEF_FAIL__ '+__b;"],
  "expect": ["__CR_DEF_OK__"],
  "ref": "默认态：九项均为未知/未测，只出 0/9 与缺 9 项提示，不生成总分、等级或自查提示。"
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
  "clicks": ["resetAll();var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=__b.indexOf('0/9')>=0&&__b.indexOf('尚缺 9 项')>=0&&__b.indexOf('不生成总分')>=0&&__b.indexOf('九项因素总分')<0&&__b.indexOf('自查提示：')<0;document.getElementById('result').innerHTML=__ok?'__CR_RST_OK__':'__CR_RST_FAIL__ '+__b;"],
  "expect": ["__CR_RST_OK__"],
  "ref": "重置态：resetAll() 把九项设回未评估/空值并重新计算，结果回 0/9 未评估提示，不再显示总分或自查提示。"
},



{
  "slug": "dentistry/caries-risk",
  "clicks": ["var v={f1:3,f2:3,f3:3,f4:3,f5:3,f6:3,f7:1,f8:1,f9:1};Object.keys(v).forEach(function(k){document.getElementById(k).value=String(v[k]);});__scaleDirty=true;calc();var t=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='CR59 '+((t.indexOf('21/27')>=0&&t.indexOf('自查提示：偏高')>=0)?'OK':'BAD');"],
  "expect": ["CR59 OK"],
  "ref": "九项等权：f1–f6=3、f7–f9=1 ⇒ 总分 21/27，自查提示偏高；旧加权 55 分口径已废弃。"
},
{
  "slug": "dentistry/caries-risk",
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;var msg='';var oldT=ToolBox.showToast;ToolBox.showToast=function(m){msg=String(m);};try{resetAll();}catch(e){}ToolBox.showToast=oldT;document.getElementById('__tbProbe').textContent='CR63 '+((got.indexOf('已完成 0/9')>=0&&got.indexOf('不输出总分')>=0&&msg.indexOf('已重置九项')>=0)?'OK':'BAD '+got+'|'+msg);"],
  "expect": ["CR63 OK"],
  "ref": "复制未完成态只输出已完成数/缺项并声明不输出总分；重置 toast 明确九项回到未评估状态。"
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
},
{
  "slug": "dentistry/complete-denture",
  "inputs": {"rest":"113","occlusal":"72","age":"65","targetFS":"120"},
  "expect": ["目标间隙须不小于 0 且小于息止位距"],
  "ref": "新增：targetFS 不小于 rest 时拒绝计算并提示（不再静默算出负 VDO）。"
},
{
  "slug": "dentistry/complete-denture",
  "inputs": {"rest":"113","occlusal":"72","age":"65","targetFS":"3"},
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='CDCOPY '+(got.indexOf('目标间隙')>=0&&got.indexOf('推荐VDO')>=0?'OK':'BAD '+got);"],
  "expect": ["CDCOPY OK"],
  "ref": "新增：copyResult 输出目标间隙并复算推荐 VDO。"
},
{
  "slug": "dentistry/bridge-span",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/bridge-span.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('固定桥设计可行。')<0&&h.indexOf('fixed bridge design is feasible')<0&&dd.indexOf('固定桥设计可行；')<0&&h.indexOf('综合评估')>=0;document.getElementById('__tbProbe').textContent='BSPAN '+(ok?'OK':'BAD');"],
  "expect": ["BSPAN OK"],
  "ref": "新增：Ante 面积比仅作参考，移除固定桥可行性确定性结论（HTML + deepdive 同查）。"
},
{
  "slug": "dentistry/bridge-span",
  "clicks": ["document.getElementById('missingNum').value='3';document.getElementById('missingTooth1').value='molar';document.getElementById('missingTooth2').value='molar';document.getElementById('missingTooth3').value='molar';updateMissing();var vis=document.getElementById('missingExtra3').style.display;var r=String(document.getElementById('result').innerHTML).replace(/<[^>]*>/g,' ');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/bridge-span.html','utf8');var afterOK=h.indexOf('function(){ updateMissing(); })')>=0;document.getElementById('__tbProbe').textContent='BPRESET '+(afterOK&&vis!=='none'&&r.indexOf('930')>=0?'OK':'BAD after='+afterOK+' vis='+vis+' r='+r);"],
  "expect": ["BPRESET OK"],
  "ref": "新增：三颗预设 after 回调走 updateMissing 显隐第三牙位，第三颗磨牙计入缺失面积和 930。"
},
{
  "slug": "dentistry/root-canal-length",
  "inputs": {"xray":"24","mag":"5","file":"20","remain":"1","stoppoint":"0.5","safe":"0.5"},
  "clicks": ["document.getElementById('remain').value='';var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='RCFILE '+(got.indexOf('插锉法数据不完整')>=0&&got.indexOf('仅按影像法')>=0?'OK':'BAD '+got);"],
  "expect": ["RCFILE OK"],
  "ref": "新增：插锉法只填一半时 copy 明确标注仅按影像法换算。"
},
{
  "slug": "dentistry/root-canal-length",
  "inputs": {"xray":"24","mag":"5","file":"20","remain":"1","stoppoint":"0.5","safe":"-1"},
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='RCNEG '+(got===''?'OK':'BAD '+got);"],
  "expect": ["RCNEG OK"],
  "ref": "新增：safe<0 时 copyResult 拦截，不复制非法工作长度。"
},
{
  "slug": "dentistry/tooth-preparation",
  "inputs": {"angle":"5","height":"8","diameter":"6","type":"crown"},
  "expect": ["按当前近似模型", "不替代修复专业临床评估"],
  "ref": "新增：高分结果附近似模型声明与不替代修复专业评估提示，不再承诺可常规修复。"
},
{
  "slug": "dentistry/tooth-preparation",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/tooth-preparation.html','utf8');var ok=h.indexOf('可常规修复。')<0&&h.indexOf('routine restoration is feasible')<0&&h.indexOf('不替代修复专业临床评估')>=0;document.getElementById('__tbProbe').textContent='TOOTHP '+(ok?'OK':'BAD');"],
  "expect": ["TOOTHP OK"],
  "ref": "新增：源码守卫移除可常规修复确定性文案。"
},
{
  "slug": "dentistry/tooth-preparation",
  "clicks": ["document.getElementById('angle').value='-5';document.getElementById('height').value='5';document.getElementById('diameter').value='8';calc();var b=document.getElementById('result').innerHTML;var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='TOOTHBAD '+(b.indexOf('0–180')>=0&&got===''?'OK':'BAD b='+b+'|'+got);"],
  "expect": ["TOOTHBAD OK"],
  "ref": "新增：负聚合角被主计算与复制同一校验拦截，不输出极佳评价。"
},
{
  "slug": "dentistry/tooth-preparation",
  "inputs": {"angle":"180","height":"5","diameter":"8"},
  "expect": ["0%"],
  "ref": "180° 固位力相对值夹到 0%（cos 夹取 ≥0），不出现负值。"
},
{
  "slug": "dentistry/dental-arch-development",
  "inputs": {"age":"12","gender":"boy","ucWidth":"30","lcWidth":"25","leeway":"0","dentition":"permanent"},
  "expect": ["不在 5–6 岁乳牙列参考值适用范围"],
  "ref": "新增：年龄/牙列不适用时不给正常/偏窄分级。"
},
{
  "slug": "dentistry/dental-arch-development",
  "inputs": {"age":"5","gender":"boy","ucWidth":"29","lcWidth":"23","leeway":"0","dentition":"primary"},
  "clicks": ["calc();var b=document.getElementById('result').innerHTML;var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='DARCH '+((b.indexOf('大致相符')>=0&&b.indexOf('正常参考范围')<0&&got.indexOf('上颌宽度')>=0&&got.indexOf('不替代正畸专业评估')>=0)?'OK':'BAD '+b+'|'+got);"],
  "expect": ["DARCH OK"],
  "ref": "新增：5 岁乳牙列正常宽度提示为大致相符，copy 带上/下颌宽度与不替代专业评估。"
},
{
  "slug": "dentistry/dental-arch-development",
  "inputs": {"age":"5","gender":"boy","ucWidth":"-1","lcWidth":"23","leeway":"0","dentition":"primary"},
  "expect": ["牙弓宽度须为有效正数"],
  "ref": "新增：负宽度输入不参与比较并提示核对。"
},
{
  "slug": "dentistry/dental-arch-development",
  "inputs": {"age":"5","gender":"boy","ucWidth":"28","lcWidth":"","leeway":"0","dentition":"primary"},
  "expect": ["请同时填写上下颌宽度后再比较"],
  "ref": "新增：仅单侧宽度时提示补全，不误判。"
},
{
  "slug": "dentistry/oral-ulcer",
  "clicks": ["document.getElementById('size').value='4';document.getElementById('count').value='1-5';document.getElementById('healtime').value='7-14';document.getElementById('duration').value='active';document.getElementById('large').checked=true;calc();"],
  "expect": ["输入冲突"],
  "ref": "新增：直径/愈合符合轻型却勾选单发大溃疡时输出输入冲突，不输出确定分型。"
},
{
  "slug": "dentistry/oral-ulcer",
  "clicks": ["document.getElementById('size').value='4';document.getElementById('count').value='1-5';document.getElementById('healtime').value='7-14';document.getElementById('duration').value='active';document.getElementById('large').checked=true;calc();var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='OUCOPY '+(got===''?'OK':'BAD '+got);"],
  "expect": ["OUCOPY OK"],
  "ref": "新增：冲突态 copyResult 被拦截，不复制分型。"
},
{
  "slug": "dentistry/salivary-flow",
  "inputs": {"volume":"4.2","time":"5","type":"unstimulated","method":"spitting"},
  "expect": ["静息全唾液流率（吐出法）", "806"],
  "ref": "新增：静息全唾液吐出法（0.7 mL/min）保留全唾液标签与清醒 16 小时日分泌外推 672mL。"
},
{
  "slug": "dentistry/salivary-flow",
  "inputs": {"volume":"3.5","time":"5","type":"unstimulated","method":"catheter"},
  "expect": ["不直接套用参考阈值", "不适用", "该采样方法不适用全唾液阈值"],
  "ref": "新增：单腺体导管法不套用静息全唾液阈值，不推算日分泌。"
},
{
  "slug": "dentistry/salivary-flow",
  "inputs": {"volume":"3.5","time":"5","type":"unstimulated","method":"catheter"},
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='SALCOPY '+(got.indexOf('不直接套用全唾液静息参考阈值')>=0&&got.indexOf('不适用日分泌外推')>=0?'OK':'BAD '+got);"],
  "expect": ["SALCOPY OK"],
  "ref": "新增：copy 注明采样口径不适用的边界。"
},
{
  "slug": "dentistry/alveolar-bone-loss",
  "inputs": {"remaining":"13","rootLen":"13","type":"horizontal","method":"ratio"},
  "clicks": ["calc();var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='ALV0 '+(b.indexOf('未见骨吸收')>=0&&b.indexOf('轻度骨吸收')<0?'OK':'BAD '+b);"],
  "expect": ["ALV0 OK"],
  "ref": "新增：remaining=rootLen 时明确未见骨吸收，不属于轻度。"
},
{
  "slug": "dentistry/alveolar-bone-loss",
  "inputs": {"remaining":"9","rootLen":"13","type":"horizontal","method":"cej"},
  "expect": ["CEJ至根尖法"],
  "ref": "新增：CEJ 至根尖法在结果中注明测量方法。"
},
{
  "slug": "dentistry/alveolar-bone-loss",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/alveolar-bone-loss.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var di=dd.indexOf('dentistry/alveolar-bone-loss');var dseg=dd.slice(di,di+6000);var ok=h.indexOf('常需拔除')<0&&dseg.indexOf('III 度')<0&&(h.indexOf('25/50/66')>=0||h.indexOf('25/50/66%')>=0);document.getElementById('__tbProbe').textContent='ALVSRC '+(ok?'OK':'BAD');"],
  "expect": ["ALVSRC OK"],
  "ref": "新增：移除旧 1/3 三分法与常需拔除文案，统一 25/50/66 简化教学口径并同步 deepdive。"
},
{
  "slug": "dentistry/gingival-index",
  "clicks": ["calc();var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GIDEF '+(b.indexOf('尚无已评估位点')>=0&&b.indexOf('>牙龈健康<')<0?'OK':'BAD '+b);"],
  "expect": ["GIDEF OK"],
  "ref": "新增：默认全部未评估时不输出牙龈健康结论。"
},
{
  "slug": "dentistry/gingival-index",
  "clicks": ["document.getElementById('t16_0').value='0';document.getElementById('t16_bop').value='0';calc();var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GIPART '+(b.indexOf('数据不完整')>=0&&b.indexOf('>牙龈健康<')<0&&b.indexOf('已评估')>=0?'OK':'BAD '+b);"],
  "expect": ["GIPART OK"],
  "ref": "新增：只填 1 个位点时输出数据不完整警告，不输出牙龈健康。"
},
{
  "slug": "dentistry/gingival-index",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/gingival-index.html','utf8');var ok=h.indexOf('_missing')>=0&&h.indexOf('value=\"na\"')>=0&&h.indexOf('未评估')>=0&&h.indexOf('__giCollect')>=0&&h.indexOf('assessedSites')>=0;document.getElementById('__tbProbe').textContent='GISRC '+(ok?'OK':'BAD');"],
  "expect": ["GISRC OK"],
  "ref": "新增：源码守卫缺牙/缺失选项、未评估默认值与 __giCollect 计数路径。"
},
{
  "slug": "dentistry/implant-dimensions",
  "inputs": {"position":"molar","boneWidth":"11.5","boneHeight":"12","boneType":"2","wallReserve":"1.5","apexReserve":"2"},
  "expect": ["示例规格：直径 5mm × 长度 10mm", "不构成手术指令", "不判定种植可行性"],
  "ref": "新增：自定义余量 1.5/2.0 时 maxD=8.5、maxL=10，示例规格 5×10 并带假设性免责。"
},
{
  "slug": "dentistry/sialography",
  "clicks": ["document.getElementById('f_normal').checked=true;document.getElementById('f_punctate').checked=true;calc();var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SIALO '+(b.indexOf('输入冲突')>=0&&b.indexOf('舍格伦')<0?'OK':'BAD '+b);"],
  "expect": ["SIALO OK"],
  "ref": "新增：正常导管与异常征象同选时输出输入冲突，不输出疾病匹配。"
},
{
  "slug": "dentistry/sialography",
  "clicks": ["document.getElementById('f_normal').checked=true;document.getElementById('f_punctate').checked=true;calc();var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='SIALOCOPY '+(got===''?'OK':'BAD '+got);"],
  "expect": ["SIALOCOPY OK"],
  "ref": "新增：输入冲突态 copyResult 被拦截。"
},
{
  "slug": "dentistry/sialography",
  "clicks": ["document.getElementById('f_stricture').checked=true;calc();var b=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SIASTR '+(b.indexOf('尚未纳入现有疾病特征匹配')>=0&&b.indexOf('导管狭窄/纤细')>=0?'OK':'BAD b='+b);"],
  "expect": ["SIASTR OK"],
  "ref": "新增：狭窄征象未建模时出未纳入提示（不静默忽略）。"
},
{
  "slug": "dentistry/oral-cancer-screening",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/oral-cancer-screening.html','utf8');var ok=h.indexOf('5年生存率')<0&&h.indexOf('可手术')<0&&h.indexOf('教学性示意分组')>=0;document.getElementById('__tbProbe').textContent='OCSRC '+(ok?'OK':'BAD');"],
  "expect": ["OCSRC OK"],
  "ref": "新增：源码守卫移除固定生存率与确定性治疗指令。"
},
{
  "slug": "dentistry/oral-cancer-screening",
  "inputs": {"t":"1","n":"0","m":"0"},
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='OCCOPY '+((got.indexOf('示意分期')>=0&&got.indexOf('不作诊断或治疗依据')>=0)?'OK':'BAD '+got);"],
  "expect": ["OCCOPY OK"],
  "ref": "新增：copy 结果含示意分期与不提供固定生存率声明。"
},
{
  "slug": "dentistry/calc-1",
  "inputs": {"d":"3","m":"1","f":"4"},
  "expect": ["D+M+F = 8", "龋病经历计数"],
  "ref": "新增：DMFT 结果解释为龋病经历计数（不只是风险提示）。"
},
{
  "slug": "dentistry/calc-1",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dentistry/calc-1.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('龋病风险较高')<0&&h.indexOf('龋病经历计数')>=0&&dd.indexOf('定位高风险牙位')<0&&h.indexOf('classify')>=0;document.getElementById('__tbProbe').textContent='DMFTSRC '+(ok?'OK':'BAD');"],
  "expect": ["DMFTSRC OK"],
  "ref": "新增：源码/deepdive 移除龋病高风险牙位预测口径，改为经历计数。"
},
{
  "slug": "dentistry/caries-risk",
  "inputs": {"f1":"1"},
  "expect": ["1/9", "尚缺 8 项"],
  "ref": "新增：九项未填全时只显示 1/9 与缺项，不计算总分或等级。"
},
{
  "slug": "dentistry/caries-risk",
  "inputs": {"f1":"1","f2":"1","f3":"1","f4":"1","f5":"1","f6":"1","f7":"1","f8":"1","f9":"1"},
  "expect": ["9/27", "自查提示：偏低"],
  "ref": "新增：九项全部为 1 时总分 9/27、偏低。"
},
{
  "slug": "dentistry/caries-risk",
  "inputs": {"f1":"1","f2":"1","f3":"1","f4":"1","f5":"1","f6":"1","f7":"1","f8":"1","f9":"1"},
  "clicks": ["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};try{copyResult();}catch(e){}ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='CRCOPY '+(got.indexOf('九项自查总分=9/27')>=0?'OK':'BAD '+got);"],
  "expect": ["CRCOPY OK"],
  "ref": "新增：九项填全后 copy 返回 9/27 总分。"
},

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
