#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
globalThis.__tbFs = fs;
const CASES = [
  {
    slug: "dermatology/actinic-keratosis",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"f1\",type:'text',value:\"3\"},{id:\"f2\",type:'text',value:\"3\"},{id:\"f3\",type:'text',value:\"3\"},{id:\"f4\",type:'text',value:\"0\"},{id:\"f5\",type:'text',value:\"0\"},{id:\"f6\",type:'text',value:\"0\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"f1\").value=\"3\";__els.find(function(e){return e.id===\"f1\";}).value=\"3\";document.getElementById(\"f2\").value=\"3\";__els.find(function(e){return e.id===\"f2\";}).value=\"3\";document.getElementById(\"f3\").value=\"3\";__els.find(function(e){return e.id===\"f3\";}).value=\"3\";document.getElementById(\"f4\").value=\"0\";__els.find(function(e){return e.id===\"f4\";}).value=\"0\";document.getElementById(\"f5\").value=\"0\";__els.find(function(e){return e.id===\"f5\";}).value=\"0\";document.getElementById(\"f6\").value=\"0\";__els.find(function(e){return e.id===\"f6\";}).value=\"0\";calc();__sync();__actinic_keratosisExtras();document.getElementById(\"f1\").value=\"1\";__els.find(function(e){return e.id===\"f1\";}).value=\"1\";document.getElementById(\"f2\").value=\"1\";__els.find(function(e){return e.id===\"f2\";}).value=\"1\";document.getElementById(\"f3\").value=\"1\";__els.find(function(e){return e.id===\"f3\";}).value=\"1\";document.getElementById(\"f4\").value=\"1\";__els.find(function(e){return e.id===\"f4\";}).value=\"1\";document.getElementById(\"f5\").value=\"1\";__els.find(function(e){return e.id===\"f5\";}).value=\"1\";document.getElementById(\"f6\").value=\"1\";__els.find(function(e){return e.id===\"f6\";}).value=\"1\";calc();__sync();__actinic_keratosisExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAILAK n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAILAK n=3 last={\"f1\":\"1\",\"f2\":\"1\",\"f3\":\"1\",\"f4\":\"1\",\"f5\":\"1\",\"f6\":\"1\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  {
    slug: "dermatology/gags-acne",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"loc0\",type:'text',value:\"4\"},{id:\"loc1\",type:'text',value:\"0\"},{id:\"loc2\",type:'text',value:\"0\"},{id:\"loc3\",type:'text',value:\"0\"},{id:\"loc4\",type:'text',value:\"0\"},{id:\"loc5\",type:'text',value:\"0\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"loc0\").value=\"4\";__els.find(function(e){return e.id===\"loc0\";}).value=\"4\";document.getElementById(\"loc1\").value=\"0\";__els.find(function(e){return e.id===\"loc1\";}).value=\"0\";document.getElementById(\"loc2\").value=\"0\";__els.find(function(e){return e.id===\"loc2\";}).value=\"0\";document.getElementById(\"loc3\").value=\"0\";__els.find(function(e){return e.id===\"loc3\";}).value=\"0\";document.getElementById(\"loc4\").value=\"0\";__els.find(function(e){return e.id===\"loc4\";}).value=\"0\";document.getElementById(\"loc5\").value=\"0\";__els.find(function(e){return e.id===\"loc5\";}).value=\"0\";calc();__sync();__gags_acneExtras();document.getElementById(\"loc0\").value=\"2\";__els.find(function(e){return e.id===\"loc0\";}).value=\"2\";document.getElementById(\"loc1\").value=\"2\";__els.find(function(e){return e.id===\"loc1\";}).value=\"2\";document.getElementById(\"loc2\").value=\"2\";__els.find(function(e){return e.id===\"loc2\";}).value=\"2\";document.getElementById(\"loc3\").value=\"2\";__els.find(function(e){return e.id===\"loc3\";}).value=\"2\";document.getElementById(\"loc4\").value=\"2\";__els.find(function(e){return e.id===\"loc4\";}).value=\"2\";document.getElementById(\"loc5\").value=\"2\";__els.find(function(e){return e.id===\"loc5\";}).value=\"2\";calc();__sync();__gags_acneExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAILGA n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAILGA n=3 last={\"loc0\":\"2\",\"loc1\":\"2\",\"loc2\":\"2\",\"loc3\":\"2\",\"loc4\":\"2\",\"loc5\":\"2\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  {
    slug: "dermatology/insect-bite-reaction",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"s1\",type:'text',value:\"2\"},{id:\"s2\",type:'text',value:\"2\"},{id:\"s3\",type:'text',value:\"2\"},{id:\"s4\",type:'text',value:\"2\"},{id:\"s5\",type:'text',value:\"2\"},{id:\"s6\",type:'text',value:\"2\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"s1\").value=\"2\";__els.find(function(e){return e.id===\"s1\";}).value=\"2\";document.getElementById(\"s2\").value=\"2\";__els.find(function(e){return e.id===\"s2\";}).value=\"2\";document.getElementById(\"s3\").value=\"2\";__els.find(function(e){return e.id===\"s3\";}).value=\"2\";document.getElementById(\"s4\").value=\"2\";__els.find(function(e){return e.id===\"s4\";}).value=\"2\";document.getElementById(\"s5\").value=\"2\";__els.find(function(e){return e.id===\"s5\";}).value=\"2\";document.getElementById(\"s6\").value=\"2\";__els.find(function(e){return e.id===\"s6\";}).value=\"2\";calc();__sync();__insect_bite_reactionExtras();document.getElementById(\"s1\").value=\"1\";__els.find(function(e){return e.id===\"s1\";}).value=\"1\";document.getElementById(\"s2\").value=\"1\";__els.find(function(e){return e.id===\"s2\";}).value=\"1\";document.getElementById(\"s3\").value=\"1\";__els.find(function(e){return e.id===\"s3\";}).value=\"1\";document.getElementById(\"s4\").value=\"1\";__els.find(function(e){return e.id===\"s4\";}).value=\"1\";document.getElementById(\"s5\").value=\"1\";__els.find(function(e){return e.id===\"s5\";}).value=\"1\";document.getElementById(\"s6\").value=\"1\";__els.find(function(e){return e.id===\"s6\";}).value=\"1\";calc();__sync();__insect_bite_reactionExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAILIB n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAILIB n=3 last={\"s1\":\"1\",\"s2\":\"1\",\"s3\":\"1\",\"s4\":\"1\",\"s5\":\"1\",\"s6\":\"1\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
  {
    slug: "dermatology/seborrheic-dermatitis",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:\"d1\",type:'text',value:\"3\"},{id:\"d2\",type:'text',value:\"3\"},{id:\"d3\",type:'text',value:\"3\"},{id:\"d4\",type:'text',value:\"3\"},{id:\"d5\",type:'text',value:\"3\"},{id:\"d6\",type:'text',value:\"2\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __sync=function(){var r=document.getElementById('result');r.textContent=String(r.innerHTML||'').replace(/<[^>]*>/g,'').replace(/\\s+/g,' ').trim();};document.getElementById(\"d1\").value=\"3\";__els.find(function(e){return e.id===\"d1\";}).value=\"3\";document.getElementById(\"d2\").value=\"3\";__els.find(function(e){return e.id===\"d2\";}).value=\"3\";document.getElementById(\"d3\").value=\"3\";__els.find(function(e){return e.id===\"d3\";}).value=\"3\";document.getElementById(\"d4\").value=\"3\";__els.find(function(e){return e.id===\"d4\";}).value=\"3\";document.getElementById(\"d5\").value=\"3\";__els.find(function(e){return e.id===\"d5\";}).value=\"3\";document.getElementById(\"d6\").value=\"2\";__els.find(function(e){return e.id===\"d6\";}).value=\"2\";calc();__sync();__seborrheic_dermatitisExtras();document.getElementById(\"d1\").value=\"1\";__els.find(function(e){return e.id===\"d1\";}).value=\"1\";document.getElementById(\"d2\").value=\"1\";__els.find(function(e){return e.id===\"d2\";}).value=\"1\";document.getElementById(\"d3\").value=\"1\";__els.find(function(e){return e.id===\"d3\";}).value=\"1\";document.getElementById(\"d4\").value=\"1\";__els.find(function(e){return e.id===\"d4\";}).value=\"1\";document.getElementById(\"d5\").value=\"1\";__els.find(function(e){return e.id===\"d5\";}).value=\"1\";document.getElementById(\"d6\").value=\"1\";__els.find(function(e){return e.id===\"d6\";}).value=\"1\";calc();__sync();__seborrheic_dermatitisExtras();document.querySelectorAll=__oq;var __lr=__cap[__cap.length-1]||{};var __o={};for(var __k in __lr){if(__k!=='结果'&&__k!=='__tbScore')__o[__k]=__lr[__k];}document.getElementById('__tbProbe').textContent='TAILSD n='+__cap.length+' last='+JSON.stringify(__o);"],
    expect: ["TAILSD n=3 last={\"d1\":\"1\",\"d2\":\"1\",\"d3\":\"1\",\"d4\":\"1\",\"d5\":\"1\",\"d6\":\"1\"}"],
    ref: "复核失败重做·F-N189 第46批（1 秒节流丢尾帧）：连续两次真实计算并各写一条历史，快速变更后的最终稳定状态必须进入历史；旧实现 `if(now-*_last<1000) return;` 直接丢弃后续更新，历史停在首次输入（n=1 且 last 为首组），修复后最后一条为第二组输入。用例自建 TBKit 桩 + querySelectorAll 桩走页面真实 Extras 路径，默认态不执行 clicks、无探针串 ⇒ 零逃生。"
  },
{
  // 原为 no_inputs 弱用例：expect「5-氟尿嘧啶(5-FU)乳膏」只在默认 1 级（轻度）分支出现，与输入无关。
  "slug": "dermatology/actinic-keratosis",
  "checkIds": [
    "r1",
    "r2"
  ],
  "expect": [
    "存在高危特征（快速增大、出血/溃疡）",
    "高危特征： 快速增大、出血/溃疡（已加4分）"
  ],
  "ref": "勾选 r1(快速增大)+r2(出血/溃疡) → isHighRisk=true → grade「高危病变」、恶变风险 >10%/年，并输出「存在高危特征（快速增大、出血/溃疡）」与「已加4分」。回退默认（四项均未勾选）→ 走 1/2/3 级分支，两串均不命中。"
},
{
  // 原为 all_default 弱用例：expect「12」= 默认态「0 / 12」里的分母，与输入无关。
  // 该页为脂溢性皮炎四项症状评分（红斑/脱屑/瘙痒/受累面积，各 0-3），满分 12。
  "slug": "dermatology/assessor-14",
  "inputs": {
    "d1": "3",
    "d2": "2",
    "d3": "3",
    "d4": "1"
  },
  "expect": [
    "9 / 12"
  ],
  "ref": "总分 = 3+2+3+1 = 9 → 渲染「严重程度评分： 9 / 12」并落重度分支（>7）。回退默认（d1..d4 全 0）→ 得 0 分、走轻度分支，串「9 / 12」不命中。"
},
{
  "slug": "dermatology/calc-1",
  "inputs": {
    "age": "45",
    "head": "9",
    "armR": "9",
    "armL": "9",
    "front": "18",
    "back": "18",
    "legR": "18",
    "legL": "18",
    "perineum": "1"
  },
  "expect": [
    "45"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  // 原为 no_inputs 弱用例：expect「瘙痒可外用弱效激素短程」属默认 I 级分支的建议文案，
  // 且该串只在 grade=1（默认）时出现，与勾选无关。
  // grade 只能由 selectGrade(btn,g) 点击改写，harness 无点击 ⇒ 恒为 1；可注入点是受累部位/感染警示。
  "slug": "dermatology/chilblain-grading",
  "checkIds": [
    "s1",
    "s2",
    "s3",
    "s5"
  ],
  "expect": [
    "受累部位：手、足、耳/鼻",
    "已继发感染，需局部抗感染处理"
  ],
  "ref": "勾选 s1(手)+s2(足)+s3(耳/鼻) → sites=[手,足,耳/鼻]，输出「受累部位：手、足、耳/鼻」；勾选 s5 → 输出感染警示「已继发感染，需局部抗感染处理」。回退默认（全未勾选）→ 无部位行、无警示，两串均不命中。"
},
{
  // 结构性不可注入（保留在 no_inputs 基线）：14 个过敏原卡片由 renderGrid() 拼 HTML 生成，
  "slug": "dermatology/contact-dermatitis-patch",
  "clicks": [
    "setReact({stopPropagation:function(){}},0,'++');setReact({stopPropagation:function(){}},1,'+');setReact({stopPropagation:function(){}},2,'+++');genAdvice();"
  ],
  "expect": [
    "斑贴试验判读：阳性 3 项、可疑 0 项"
  ],
  "ref": "选 3 个过敏原（0:++、1:+、2:+++）→ genAdvice 产出「斑贴试验判读：阳性 3 项、可疑 0 项」及各项规避建议；ICDRG 口径下 ?+ 不计阳性。回退默认（selections 空）→ genAdvice 早返回提示「请点击选择阳性的过敏原及反应强度」，该串不命中。"
},
{
  "slug": "dermatology/dermatoscopy-abcd",
  "inputs": {
    "borderScore": "7"
  },
  "expect": [
    "0.70"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dermatology/easi-eczema",
  "inputs": {
    "age": "adult",
    "h_e": "3", "h_i": "3", "h_x": "3", "h_l": "3", "h_a": "6",
    "u_e": "3", "u_i": "3", "u_x": "3", "u_l": "3", "u_a": "6",
    "t_e": "3", "t_i": "3", "t_x": "3", "t_l": "3", "t_a": "6",
    "l_e": "3", "l_i": "3", "l_x": "3", "l_l": "3", "l_a": "6"
  },
  "expect": ["72.0", "EASI 总分 / 重度"],
  "ref": "四区均取强度 3（4 项合计 12）、面积 6 级，成人权重 0.1/0.2/0.3/0.4 合计 1.0 ⇒ 总分 12×6×1.0=72.0（原量表满分，儿童权重合计同为 1.0）⇒「重度」。默认态各区强度 1–2、面积 1 ⇒ 远低于 7，零交集。原用例 expect「0.2」是儿童权重标签的弱锚（常量型）。"
},
{
  "slug": "dermatology/gags-acne",
  "inputs": {
    "loc0": "1"
  },
  "expect": ["1\n2\n2\n0\n0\n0\n10 GAGS 总分 / 轻度（最重部位：右颊） 治疗建议： 以外用治疗为主：维A酸类（阿达帕林）、过氧化苯甲酰，必要时联合外用抗生素。"],
  "ref": "6 部位制（胸部与上背合并、因子 3）：loc0=1×2 + loc1=2×2 + loc2=2×2 + loc5=0×3 = 10 分，最重部位右颊 4 分 ⇒ 轻度。默认态 loc0/loc1/loc2 均为 2、loc3–loc5 为 0（合计 12 分）⇒ 注入后回退默认不复现本串。"
},
{
  "slug": "dermatology/gags-acne",
  "inputs": {
    "loc0": "4", "loc1": "0", "loc2": "0", "loc3": "0", "loc4": "0", "loc5": "0"
  },
  "expect": ["8 GAGS 总分 / 轻度（最重部位：前额）"],
  "ref": "仅前额取结节（严重度 4）、其余 5 个部位 0 分 ⇒ 前额系数 2×4 = 8 分，最重部位前额 ⇒ 轻度。回退默认（12 分/轻度·最重部位右颊）不命中本串。"
},
{
  "slug": "dermatology/gags-acne",
  "inputs": {
    "loc0": "4", "loc1": "4", "loc2": "4", "loc3": "4", "loc4": "4", "loc5": "4"
  },
  "expect": ["44 GAGS 总分 / 极重度（最重部位：胸部/上背）"],
  "ref": "6 部位全取结节（4 分）⇒ 4×(2+2+2+1+1+3) = 44 分（Doshi 1997 原版满分），最重部位为系数 3 的胸部/上背（12 分）⇒ 极重度。回退默认（12 分/轻度）不命中。"
},
{
  // 原为 no_inputs 弱用例：expect「推荐外用20%氯化铝溶液」属默认 grade=2 分支建议文案，与勾选无关。
  // grade 同理只能由 selectGrade 点击改写（恒 2）；可注入点是部位/分型提示/警示。
  "slug": "dermatology/hdss-hyperhidrosis",
  "checkIds": [
    "s3",
    "s4",
    "s6",
    "s7",
    "s9a"
  ],
  "expect": [
    "部位：足底、头面部",
    "符合原发性局灶性多汗症特征"
  ],
  "ref": "勾选 s3(足底)+s4(头面部) → 输出「部位：足底、头面部」；勾选 s6+s7+s9a(睡眠停止) → primary=true → 输出分型提示「符合原发性局灶性多汗症特征（局灶、年轻发病、睡眠停止）」。回退默认（全未勾选、睡眠为不清楚/未评估）→ 无部位行、primary=false，也不触发夜间多汗警示，两串均不命中。"
},
{
  // 原为 no_inputs 弱用例：expect「局部冷敷15-20分钟」只在默认总分 ≤5（轻度）分支出现。
  "slug": "dermatology/insect-bite-reaction",
  "inputs": {
    "insectType": "bee"
  },
  "checkIds": [
    "sys1",
    "sys2",
    "sys3"
  ],
  "expect": [
    "发热、淋巴结肿大、全身皮疹",
    "蜂蜇伤特别注意"
  ],
  "ref": "勾选 sys1/2/3 → sysSymptoms 依次为 发热、淋巴结肿大、全身皮疹，sysScore=6 并输出「发热、淋巴结肿大、全身皮疹（已加6分）」；insectType=bee → 输出蜂蜇伤专属提示。回退默认（三项均未勾选、insectType=蚊虫）→ 两串均不命中。"
},
{
  "slug": "dermatology/leprosy-grading",
  "inputs": {
    "leprosyType": "BT"
  },
  "clicks": ["selectGrade({parentNode:{querySelectorAll:function(){return []}},classList:{add:function(){}}},'hand',0);selectGrade({parentNode:{querySelectorAll:function(){return []}},classList:{add:function(){}}},'eye',0);"],
  "expect": [
    "界限类偏结核样型(BT)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dermatology/miliaria-classification",
  "clicks": [
    "selectType({classList:{add(){},remove(){},toggle(){},contains(){return false;}}},1);calc();"
  ],
  "expect": [
    "红痱 Miliaria Rubra"
  ],
  "ref": "选第 1 型（红痱）→ selectType 切 currentType=1、calc 输出红痱分型（🔴 红痱 Miliaria Rubra…）。默认 currentType=0（晶痱），回退默认态不命中「红痱」。"
},
{
  "slug": "dermatology/onychomycosis-grading",
  "inputs": {
    "hyphae": "1"
  },
  "expect": ["1\n2\n0\n2\n1\n1\n2+ 中度 镜检负荷 3 ｜ 综合评分 7.6 管理建议： 中度真菌负荷。受累&lt;50%可外用联合口服；多甲受累或近端型建议口服特比萘芬/伊曲康唑，监测肝功能。"],
  "ref": "auto-restore"
},
{
  "slug": "dermatology/onychomycosis-grading",
  "inputs": {
    "hyphae": "1",
    "spore": "0",
    "yeast": "0",
    "nail": "1",
    "count": "1",
    "thick": "1"
  },
  "expect": [
    "1+ 轻度"
  ],
  "ref": "分档切点自洽性：micro=1、clin=1+1+1=3 ⇒ total=1×1.2+3=4.2。页面等级切点统一为 <5（与参考标尺 0–5 / 5–10 / ≥10 一致）⇒ 1+ 轻度。旧实现 `<=4` 与标尺 `<5` 边界不一致：4.2 文本判 2+、标尺却显示 1+；现两者一致。默认态 micro=4、clin=4 ⇒ 8.8 ⇒ 2+ 中度，不含「1+ 轻度」，注入失败即不命中。"
},
{
  // 原为 all_default 弱用例：expect「头颈(×0.1)」是数据卡片的静态标签，与输入无关。
  // PASI = Σ 区域系数×(E+I+D)×A；四区系数 0.1/0.2/0.3/0.4。
  "slug": "dermatology/pasi-score",
  "inputs": {
    "h_e": "1",
    "h_i": "1",
    "h_d": "1",
    "h_a": "1",
    "u_e": "2",
    "u_i": "2",
    "u_d": "2",
    "u_a": "2",
    "t_e": "3",
    "t_i": "3",
    "t_d": "3",
    "t_a": "3",
    "l_e": "4",
    "l_i": "4",
    "l_d": "4",
    "l_a": "4"
  },
  "expect": [
    "30.0 PASI 总分 / 重度"
  ],
  "ref": "头颈 0.1×(1+1+1)×1=0.3、上肢 0.2×(2+2+2)×2=2.4、躯干 0.3×(3+3+3)×3=8.1、下肢 0.4×(4+4+4)×4=19.2 → 合计 30.0 → 重度分支（>12）。回退默认（16 个 select 全 0）→ 0.0 分、轻度分支，串「30.0 PASI 总分 / 重度」不命中。"
},
{
  // 原为 all_default 弱用例：expect「0/10」= 默认态「符合特征 0/10 ｜ 核心特征 0/4」里的默认计分，与输入无关。
  "slug": "dermatology/pityriasis-rosea",
  "checkIds": [
    "f1",
    "f2",
    "f3",
    "f4",
    "f5",
    "f6",
    "f7",
    "f8"
  ],
  "expect": [
    "符合特征 8/10 ｜ 核心特征 4/4"
  ],
  "ref": "勾选 f1..f8 → score=8、coreFeats=4 → 满足 score≥8 且 core≥3 → 高度符合分支，并输出「符合特征 8/10 ｜ 核心特征 4/4」。回退默认（十项全未勾选）→ 「符合特征 0/10 ｜ 核心特征 0/4」、走尚需鉴别分支，不命中。"
},
{
  // 原为 all_default 弱用例：expect「14」= 默认态「VSS总分： 0 / 14」里的分母，与输入无关。
  // VSS（温哥华瘢痕量表）：厚度 0-3、血管分布 0-3、柔韧性 0-5、颜色 0-3，满分 14。
  "slug": "dermatology/rater-28",
  "inputs": {
    "v1": "1",
    "v2": "2",
    "v3": "3",
    "v4": "1"
  },
  "expect": [
    "VSS总分： 7 / 14"
  ],
  "ref": "总分 = 1+2+3+1 = 7 → 渲染「VSS总分： 7 / 14」并落中度疤痕分支（≤7）。回退默认（v1..v4 全 0）→ 「VSS总分： 0 / 14」轻度疤痕，不命中。"
},
{
  "slug": "dermatology/salt-alopecia",
  "inputs": {
    "top": "75",
    "back": "0",
    "right": "0",
    "left": "0"
  },
  "expect": [
    "30%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dermatology/scorad-index",
  "inputs": {
    "area": "30",
    "c1": "5",
    "c2": "3"
  },
  "expect": ["45.5 SCORAD 总分 / 中度 30 A 面积(%) 9 B 强度(18) 8 C 主观(20) 37.5 客观SCORAD"],
  "ref": "第930批：去掉原 expect 末尾的采集假象尾巴「\\nundefined%」——harness blob 采集到 id='undefined' 的空元素（elements 表含 'undefined':{ih:'',val:''}），被拼进文本；页面 result.innerHTML 真实输出止于「...系统用药。」，无 undefined%。锚的判别量（45.5 总分、A=30、B=9、C=8、客观 37.5）均随输入变化，默认态不含整串，判别力不变（注入态命中/默认态不含）。"
},
{
  // 原为 no_inputs 弱用例：expect「使用含2%酮康唑」是默认总分 ≤4（轻度）分支的建议文案，与输入无关。
  "slug": "dermatology/seborrheic-dermatitis",
  "inputs": {
    "d1": "1",
    "d2": "1",
    "d3": "1",
    "d4": "1",
    "d5": "1",
    "d6": "0"
  },
  "expect": [
    "5 分 脂溢性皮炎 / 中度"
  ],
  "ref": "总分 = 1+1+1+1+1+0 = 5 → 落中度分支（≤10）并渲染「5 分 脂溢性皮炎 / 中度」。回退默认（六项全 0）→ 「0 分 脂溢性皮炎 / 轻度」、使用含 2% 酮康唑建议，不命中。"
},
{
  "slug": "dermatology/vasi-vitiligo",
  "inputs": {
    "r1_u": "7",
    "r1_d": "100",
    "r2_u": "0",
    "r2_d": "100",
    "r3_u": "0",
    "r3_d": "100",
    "r4_u": "0",
    "r4_d": "100",
    "r5_u": "0",
    "r5_d": "100"
  },
  "expect": [
    "7.0%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "dermatology/vasi-vitiligo",
  "inputs": {
    "r2_u": "5",
    "r2_d": "95",
    "r3_u": "20",
    "r3_d": "60"
  },
  "expect": [
    "16.8%"
  ],
  "ref": "深解算例口径：双手 5 手掌单位 × 95% = 4.75，躯干 20 × 60% = 12，合计 16.75 → toFixed(1) 显示 16.8%。原正文写「16+12=28」既不符 Σ(u×d/100) 也不自洽，已改为 4.75+12=16.75。默认各 r*_u=0 ⇒ 合计 0.0%，注入失败不命中「16.8%」。"
},
{
  // 原为 all_default 弱用例：expect「色素(0-2)」是数据卡片的静态标签，与输入无关。
  // VSS（此处为 3 维 + 高度共 4 项）：色素 0-2、血管 0-3、柔韧 0-5、高度 0-3，满分 13。
  "slug": "dermatology/vss-scar",
  "inputs": {
    "p": "1",
    "v": "2",
    "pl": "3",
    "h": "1"
  },
  "expect": [
    "7 VSS 总分 / 中度（满分13）"
  ],
  "ref": "总分 = 1+2+3+1 = 7 → 落中度分支（≤7）并渲染「7 VSS 总分 / 中度（满分13）」。回退默认（p/v/pl/h 全 0）→ 「0 VSS 总分 / 轻度（满分13）」，不命中。"
},
{
  // 结构性不可注入（保留在 no_inputs 基线）：荧光色卡片由 renderGrid() 生成，疾病说明由 selectFluor(btn,i) 点击渲染；
  // 静态 HTML 无带 id 的表单控件 ⇒ 只能渲染默认空结果（renderGrid 不写 result）。
  "slug": "dermatology/wood-lamp",
  "inputs": {},
  "clicks": ["selectFluor({classList:{add:function(){},remove:function(){}}},1)"],
  "expect": ["「亮绿色」荧光对应的疾病"],
  "ref": "原判「结构性不可注入」有误：selectFluor(btn,i) 的 btn 只用于 classList 增删，传哑对象"
     + " {classList:{add,remove}} 即可（querySelectorAll('.fluor-btn') 返回空数组，forEach 安全）。"
     + "i=1 ⇒ data[1] 亮绿色 ⇒ 头癣（小孢子菌属）/ 铜绿假单胞菌感染。"
     + "原 expect「颜色加深/对比增强」是 renderGrid() 的分类名常量，默认态即命中 ⇒ 零判别力。",
},
{
  // 原为 no_inputs 弱用例：expect「72小时内抗病毒治疗」是默认总分 ≤3（低风险）分支的建议文案，与输入无关。
  "slug": "dermatology/zoster-phn",
  "inputs": {
    "age": "2",
    "pain": "2",
    "prodrome": "2",
    "rash": "0",
    "immuno": "0",
    "ophthalmic": "0",
    "dm": "0",
    "sex": "0"
  },
  "expect": [
    "6 分 PHN 中风险"
  ],
  "ref": "PHN 风险分 = 2+2+2+0+0+0+0+0 = 6 → 落中风险分支（≤7）并渲染「6 分 PHN 中风险」。回退默认（八项全 0）→ 「0 分 PHN 低风险」、72 小时抗病毒建议，不命中。"
},
{
  "slug": "dermatology/gags-acne",
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/GAGS 总分/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__GAGS_DEF_OK__':'__GAGS_DEF_FAIL__ '+__b;"],
  "expect": ["__GAGS_DEF_OK__"],
  "ref": "批 4 默认态：只出 GAGS 总分，结果区不含 分级/建议/诊断/治疗/风险。"
},
{
  "slug": "dermatology/gags-acne",
  "inputs": {"loc0":"2","loc1":"2","loc2":"2","loc3":"2","loc4":"2","loc5":"2"},
  "expect": ["中度"],
  "ref": "批 4 改动态：六部位均取 2 分 ⇒ 总分 24 落「中度」；确认 dirty 置位后分级文案才出现。"
},
{
  "slug": "dermatology/gags-acne",
  "inputs": {"loc0":"2","loc1":"2","loc2":"2","loc3":"2","loc4":"2","loc5":"2"},
  "clicks": ["resetAll();var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/GAGS 总分/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__GAGS_RST_OK__':'__GAGS_RST_FAIL__ '+__b;"],
  "expect": ["__GAGS_RST_OK__"],
  "ref": "批 4 重置态：先置 dirty 制造决策，再 resetAll() 恢复默认档位，决策文案消失。"
},
{
  "slug": "dermatology/actinic-keratosis",
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/总评分 \\/ 26/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__AK_DEF_OK__':'__AK_DEF_FAIL__ '+__b;"],
  "expect": ["__AK_DEF_OK__"],
  "ref": "批 4 默认态：只出总评分，结果区不含 分级/建议/诊断/治疗/风险。"
},
{
  "slug": "dermatology/actinic-keratosis",
  "inputs": {"f1":"3","f2":"3","f3":"3","f4":"0","f5":"0","f6":"0"},
  "expect": ["2级（中度）"],
  "ref": "批 4 改动态：基础分 9 ⇒ 落「2级（中度）」；确认 dirty 置位后分级文案才出现。"
},
{
  "slug": "dermatology/actinic-keratosis",
  "inputs": {"f1":"3","f2":"3","f3":"3","f4":"0","f5":"0","f6":"0"},
  "clicks": ["resetForm();var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/总评分 \\/ 26/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__AK_RST_OK__':'__AK_RST_FAIL__ '+__b;"],
  "expect": ["__AK_RST_OK__"],
  "ref": "批 4 重置态：复用既有「重置评分」→ resetForm() 清 dirty 后复算，决策文案消失。"
},
{
  "slug": "dermatology/insect-bite-reaction",
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/总分 \\/ 24/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__IB_DEF_OK__':'__IB_DEF_FAIL__ '+__b;"],
  "expect": ["__IB_DEF_OK__"],
  "ref": "批 4 默认态：只出总分，结果区不含 分级/建议/诊断/治疗/风险。"
},
{
  "slug": "dermatology/insect-bite-reaction",
  "inputs": {"s1":"2","s2":"2","s3":"2","s4":"2","s5":"2","s6":"2"},
  "expect": ["重度反应"],
  "ref": "六项局部体征各 2 分，总分 12，落入 12–17 分的重度反应区间。"
},
{
  "slug": "dermatology/insect-bite-reaction",
  "inputs": {"s1":"2","s2":"2","s3":"2","s4":"2","s5":"2","s6":"2"},
  "clicks": ["resetForm();var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/总分 \\/ 24/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__IB_RST_OK__':'__IB_RST_FAIL__ '+__b;"],
  "expect": ["__IB_RST_OK__"],
  "ref": "批 4 重置态：复用既有「重置评分」→ resetForm() 清 dirty 后复算，决策文案消失。"
},
{
  "slug": "dermatology/seborrheic-dermatitis",
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/脂溢性皮炎评分/.test(__b)&&/未评估/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__SD_DEF_OK__':'__SD_DEF_FAIL__ '+__b;"],
  "expect": ["__SD_DEF_OK__"],
  "ref": "本批默认态：六项均为未评估，只出评分占位，结果区不含 分级/建议/诊断/治疗/风险。"
},
{
  "slug": "dermatology/seborrheic-dermatitis",
  "inputs": {"d1":"3","d2":"3","d3":"3","d4":"3","d5":"3","d6":"2"},
  "expect": ["重度"],
  "ref": "批 4 改动态：总分 17 ⇒ 落「重度」；确认 dirty 置位后分级文案才出现。"
},
{
  "slug": "dermatology/seborrheic-dermatitis",
  "inputs": {"d1":"3","d2":"3","d3":"3","d4":"3","d5":"3","d6":"2"},
  "clicks": ["resetAll();var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/脂溢性皮炎评分/.test(__b)&&/未评估/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('result').innerHTML=__ok?'__SD_RST_OK__':'__SD_RST_FAIL__ '+__b;"],
  "expect": ["__SD_RST_OK__"],
  "ref": "本批重置态：resetAll() 把六项清回未评估，决策文案消失。"
},
{
  "slug": "dermatology/pasi-score",
  "clicks": ["var src=String(__pasi_scoreExport);var ok=src.indexOf('Object.keys(snap)')>=0&&src.indexOf('slice(0,12)')<0;document.getElementById('__tbProbe').textContent='PASIEXP '+(ok?'OK':'BAD');"],
  "expect": ["PASIEXP OK"],
  "ref": "N42 导出兜底字段完整性：PASI 快照共 16 字段（4 区 × E/I/D/A），无历史时导出兜底若 keys.slice(0,12) 会丢下肢 l_e/l_i/l_d/l_a。修复后 __pasi_scoreExport 用全量 Object.keys(snap)、无截断；旧版源码含 slice(0,12) ⇒ 变红。harness 的 querySelectorAll 返回空使 Snap 恒空、无法桩内驱动真实记录链，按既定教训（213 批）用源码形态判别，真机全链路由复核方覆盖。默认态不产生该串，零逃生。"
},
{
  "slug": "dermatology/pasi-score",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dermatology/pasi-score.html','utf8');var noBare=h.indexOf('content=\"Pasi Score\"')<0&&h.indexOf('>Pasi Score</h2>')<0&&h.indexOf('>Pasi Score</p>')<0;var okTitle=h.indexOf('content=\"PASI Score Calculator: Psoriasis Area and Severity Index\"')>=0;var okIntro=h.indexOf('Rate erythema, induration and desquamation (0-4) in four body regions')>=0;var okH2=h.indexOf('>📐 PASI Score (Psoriasis Area and Severity Index)</h2>')>=0;document.getElementById('__tbProbe').textContent='PASIINTRO '+(noBare&&okTitle&&okIntro&&okH2?'OK':'BAD');"],
  "expect": ["PASIINTRO OK"],
  "ref": "12-N43 英文首屏介绍补全：英文 title/desc/h2/首个 p 不再退化为裸名 Pasi Score；旧版源码四处均为裸名 ⇒ 变红。harness 不加载构建后静态正文，按源码形态判别；默认态不产生该串，零逃生。"
},
{ slug:"dermatology/scorad-index", inputs:{"c1":"","c2":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" }
,{
  "slug": "dermatology/pasi-score",
  "inputs": {"h_e":"4","h_i":"4","h_d":"4","h_a":"6","u_e":"4","u_i":"4","u_d":"4","u_a":"2","t_e":"0","t_i":"0","t_d":"0","t_a":"0","l_e":"0","l_i":"0","l_d":"0","l_a":"0"},
  "expect": ["12.0 PASI 总分 / 中度"],
  "ref": "PASI 边界：头颈 0.1×12×6=7.2 + 上肢 0.2×12×2=4.8 = 12.0；≤12 属中度。标尺 hi 原为 13，12.1–12.9 会显示重度而标尺仍在中度区间。"
},
{
  "slug": "dermatology/pasi-score",
  "inputs": {"h_e":"4","h_i":"4","h_d":"4","h_a":"6","u_e":"4","u_i":"4","u_d":"4","u_a":"2","t_e":"0","t_i":"0","t_d":"0","t_a":"0","l_e":"1","l_i":"0","l_d":"0","l_a":"1"},
  "expect": ["12.4 PASI 总分 / 重度"],
  "ref": "PASI 边界：12.0 + 下肢 0.4×1×1=0.4 = 12.4，>12 属重度；标尺同步 hi=12。"
},
{
  "slug": "dermatology/scorad-index",
  "inputs": {"area":"100","b1":"2","b2":"2","b3":"1","b4":"1","b5":"1","b6":"1","c1":"1","c2":"1"},
  "expect": ["50.0 SCORAD 总分 / 中度"],
  "ref": "SCORAD 边界：100/5=20 + 3.5×8=28 + 2 = 50.0；≤50 属中度。标尺 hi 原为 51，50.1–50.9 会显示重度而标尺仍在中度区间。"
},
{
  "slug": "dermatology/scorad-index",
  "inputs": {"area":"96","b1":"2","b2":"2","b3":"1","b4":"1","b5":"1","b6":"1","c1":"2","c2":"1"},
  "expect": ["50.2 SCORAD 总分 / 重度"],
  "ref": "SCORAD 边界：96/5=19.2 + 28 + 3 = 50.2，>50 属重度；标尺同步 hi=50。"
},
{
  "slug": "dermatology/salt-alopecia",
  "inputs": {"top":"80","back":"80","right":"50","left":"50"},
  "expect": ["69% SALT S3"],
  "ref": "SALT 算例：0.40×80+0.24×80+0.18×50+0.18×50=69.2，显示 69%，S3 中重度（50–74%）；旧算例称 40%/两侧10% 得60%，实际未计后部为 19.6%。"
},

{ slug:"dermatology/gags-acne", inputs:{loc0:"3",loc1:"3",loc2:"3",loc3:"2",loc4:"1",loc5:"0"}, expect:["21 GAGS 总分 / 中度"], ref:"中度痤疮预设应为 3,3,3,2,1,0：6+6+6+2+1=21，落 19–30 中度；旧预设 2,2,2,1,1,0 只有 14 分、显示轻度。" },
{ slug:"dermatology/gags-acne", inputs:{loc0:"4",loc1:"4",loc2:"4",loc3:"3",loc4:"2",loc5:"1"}, expect:["32 GAGS 总分 / 重度"], ref:"重度痤疮预设应为 4,4,4,3,2,1：8+8+8+3+2+3=32，落 31–38 重度；旧预设 3,3,3,2,2,1 只有 25 分、显示中度。" },
{"slug":"dermatology/easi-eczema","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/dermatology/easi-eczema.html','utf8');var dd=h.slice(h.indexOf('data-deep-dive'));var ok=dd.indexOf('四项严重度（各 0–3）')>=0&&dd.indexOf('四项严重度（各 0–4）')<0;document.getElementById('__tbProbe').textContent='EASIRANGE '+(ok?'OK':'BAD');"],"expect":["EASIRANGE OK"],"ref":"第261批：深度解析把四项严重度写成各 0–4，而同页选项与公式为各 0–3、满分 72；修复后深度解析必须统一为 0–3，且不得残留 0–4 旧文案。"}

,{
  "slug": "dermatology/contact-dermatitis-patch",
  "clicks": ["setReact({stopPropagation:function(){}},0,'-');setReact({stopPropagation:function(){}},1,'?+');setReact({stopPropagation:function(){}},2,'++');genAdvice();"],
  "expect": ["阳性 1 项", "可疑 1 项", "阴性 1 项", "阴性（已测）"],
  "ref": "本批：混合判读——0 已测阴性(-)、1 可疑(?+)、2 阳性(++)。结果区三类分列，阴性显式记录、不再与未检查混同；旧实现点阴性会 delete 该项，阴性条目丢失。"
},
{
  "slug": "dermatology/contact-dermatitis-patch",
  "clicks": ["setReact({stopPropagation:function(){}},0,'-');setReact({stopPropagation:function(){}},1,'-');genAdvice();"],
  "expect": ["阴性 2 项", "阴性（已测）"],
  "ref": "本批：纯阴性结果也应列出已测阴性项并给出口径提示，不再回退到「请点击选择阳性过敏原」的空态；旧实现 delete 后 selections 为空直接走空态分支。"
},
{
  "slug": "dermatology/hdss-hyperhidrosis",
  "expect": ["睡眠出汗情况尚未评估"],
  "ref": "本批：睡眠为「不清楚/未评估」（默认态，未选停止或持续）时不得当作夜间多汗阳性，只出中性待评估提示；旧实现以 !s9 一律判为警示条件，首屏即弹继发性多汗警示。"
},
{
  "slug": "dermatology/hdss-hyperhidrosis",
  "checkIds": ["s9b"],
  "expect": ["存在全身性/夜间多汗或非典型表现"],
  "ref": "本批：仅当明确选择「睡眠时仍持续出汗」(s9b) 才触发夜间多汗警示；未评估态不触发。回退默认（s9c 未评估）→ 警示串不命中。"
},
{
  "slug": "dermatology/calc-1",
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/请填写各部位实际烧伤面积/.test(__b)&&!/轻度烧伤|中度烧伤|重度烧伤|特重度烧伤/.test(__b);document.getElementById('__tbProbe').textContent='CALC1DEF '+(__ok?'OK':'BAD '+__b);"],
  "expect": ["CALC1DEF OK"],
  "ref": "本批空态：各部位烧伤面积留空时只出填写提示，不计算总面积、不出严重程度分级；未填写部位不计入总分。旧实现预填体表比例（合计 100%）首屏即判特重度。"
},
{
  "slug": "dermatology/calc-1",
  "inputs": {"head":"9","armR":"9","armL":"9","front":"0","back":"0","legR":"0","legL":"0","perineum":"0"},
  "expect": ["27.0%", "中度烧伤"],
  "ref": "本批算例：头颈 9 + 右上肢 9 + 左上肢 9 = 27.0%，落 10–29 中度烧伤区间；0 分部位为合法显式零分，不计入缺测。"
},
{
  "slug": "dermatology/seborrheic-dermatitis",
  "inputs": {"d1":"1"},
  "clicks": ["var __b=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/尚有 5 项体征未评估/.test(__b)&&!/轻度|中度|重度/.test(__b);document.getElementById('__tbProbe').textContent='SDPART '+(__ok?'OK':'BAD '+__b);"],
  "expect": ["SDPART OK"],
  "ref": "本批：仅评估 1 项、其余 5 项未选择时不得按默认值补全出分级；结果区只提示未评估项，不含轻/中/重度判断。"
},
{
  "slug": "dermatology/assessor-14",
  "expect": ["未评估"],
  "ref": "本批默认态：四项均为未评估，只出未评估提示，不出 0/12 评分与疾病结论。"
},
{
  "slug": "dermatology/assessor-14",
  "inputs": {"d1":"0","d2":"0","d3":"0","d4":"0"},
  "expect": ["未达评分标准"],
  "ref": "本批：四项显式评 0 分属「未达评分标准」的中性表述，不再断定为「轻度脂溢性皮炎」并给用药建议；评分结果不等于面诊诊断。"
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

  console.log("==== dermatology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
