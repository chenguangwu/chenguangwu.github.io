#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
globalThis.__tbFs = fs;
const CASES = [
  { slug:"nephrology/jixingshensunshang-kdigo-fenqi", inputs:{"baseline":"80","current":"130","weight":"70","hours":"24","uo12":"0"}, clicks:["var r=document.getElementById('rrt');r.selectedIndex=1;r.value='no';calc();"], expect:["AKI 3 期（条件性：未确认尿量观察完整）"], ref:"第281批：未勾选观察完整性时，尿量驱动的分期必须标注条件性，不再直接断言 3 期。" },
  { slug:"nephrology/jixingshensunshang-kdigo-fenqi", inputs:{"baseline":"80","current":"130","weight":"","hours":"24","uo6":"","uo12":"","uo24":""}, clicks:["var r=document.getElementById('rrt');r.selectedIndex=1;r.value='no';calc();"], expect:["资料不完整","不能排除更重的分期","AKI 1 期"], ref:"第281批：肌酐已定 1 期但尿量未评估时，必须提示资料不完整、不能排除更重分期。" },
  { slug:"nephrology/jixingshensunshang-kdigo-fenqi", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/jixingshensunshang-kdigo-fenqi.html','utf8');var ok=h.indexOf('_pv(')>=0&&h.indexOf('Acute Kidney Injury (KDIGO Staging)')>=0&&h.indexOf('AKI stage 3')>=0&&h.indexOf('≥353.6')>=0&&h.indexOf('354µmol')<0;document.getElementById('__tbProbe').textContent='AKI281 '+((ok)?'OK':'BAD');"], expect:["AKI281 OK"], ref:"第281批：预设显式清空所有字段、英文标题/动态分期补齐、3 期绝对阈值统一 353.6。" },
  { slug:"nephrology/hematuria-source", inputs:{"rbcCount":"50","dysmorphic":"","g1":"","protein":"1.2"}, expect:["证据不足，暂不判定来源","下列评分仅覆盖已填项目"], ref:"第280批：畸变红细胞与G1均未测时无法评估肾小球源性，暂停来源判定；旧实现按蛋白+0分直接输出「非肾小球源性/混合性」。" },
  { slug:"nephrology/hematuria-source", inputs:{"rbcCount":"50","dysmorphic":"80","g1":"8","protein":"0.1"}, checkIds:["proteinuria"], expect:["输入冲突，请核对后判断"], ref:"第280批：定量 <0.5 与勾选「蛋白尿(≥0.5g/d)」冲突时不再继续给出来源分类。" },
  { slug:"nephrology/hematuria-source", inputs:{"rbcCount":"50","dysmorphic":"80","g1":"","protein":"1.2"}, expect:["评估不完整——缺项：棘形红细胞(G1)"], ref:"第280批：仅缺 G1 时仍按已填项分类，但必须标注结论不完整与缺项。" },
  { slug:"nephrology/hematuria-source", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/hematuria-source.html','utf8');var ok=h.indexOf('rec.__result=res;')>=0&&h.indexOf(\"it.d['Result']\")>=0&&h.indexOf('未勾选红细胞管型（未确认）')>=0;document.getElementById('__tbProbe').textContent='HS280 '+((ok)?'OK':'BAD');"], expect:["HS280 OK"], ref:"第280批：历史记录保存语言无关 __result 并按当前语言回退渲染；未勾选管型不再表述为「无」。" },
// ===== 第273批：肾活检 阴性/微量拆分与沉积部位未知态 =====
{ slug:"nephrology/renal-biopsy",
  clicks:["document.getElementById('lmGlomerular').value='normal';document.getElementById('lmTubulointerstitial').value='normal';document.getElementById('ifPattern').value='trace';ifPatternChanged();"],
  expect:["微量/非特异免疫荧光","不能据此确定沉积部位"],
  ref:"第273批·卡4：微量/非特异免疫荧光与阴性分开建模，且不要求选沉积部位即可解读；旧实现阴性与微量合并、任何情况都强制选部位。" },
{ slug:"nephrology/renal-biopsy",
  clicks:["document.getElementById('lmGlomerular').value='mesangial_prolif';document.getElementById('lmTubulointerstitial').value='normal';document.getElementById('ifPattern').value='iga_mesangial';document.getElementById('ifLocation').value='unknown';calc();"],
  expect:["沉积部位未注明","请核对原始报告"],
  ref:"第273批·卡4：阳性但报告未注明部位时可选「未检测/未知」，页面提示部位依赖判断无法给出，不虚构系膜区/毛细血管壁。" },
// ===== 第270批：eGFR 单位切换提示/G类别措辞/语言重算 =====
{ slug:"nephrology/calc-1",
  clicks:["document.getElementById('scrValue').value='88';document.getElementById('age').value='60';document.getElementById('sex').value='male';document.getElementById('scrUnit').value='mgdl';scrUnitChanged();"],
  expect:["已切换单位：肌酐已清空，请按新单位重新填写。"],
  ref:"第270批·卡3：单位切换不仅要清空肌酐，还必须明确告知已清空、需按新单位重填；旧实现只给通用「填写有效年龄与血肌酐」提示。" },
{ slug:"nephrology/calc-1",
  clicks:["document.getElementById('scrValue').value='120';document.getElementById('age').value='60';document.getElementById('sex').value='male';calc();"],
  expect:["eGFR G 类别：","单次 eGFR 只反映 G 类别；CKD 诊断需持续"],
  ref:"第270批·卡2：单次结果只能称 G 类别，不得直接标「CKD 分期」，并须提示 CKD 需持续 ≥3 个月 + 肾损伤标志。" },
{ slug:"nephrology/calc-1",
  clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('scrValue').value='120';document.getElementById('age').value='60';document.getElementById('sex').value='male';var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/calc-1.html','utf8');var ok=src.indexOf('toolbox:langchange')>=0&&src.indexOf('__calc_1_skip=true')>=0;document.getElementById('__tbProbe').textContent='EGFREN '+((ok)?'OK':'BAD');"],
  expect:["EGFREN OK"],
  ref:"第270批·卡4：语言切换需重算当前结果与历史表且不额外写历史；旧实现无 langchange 监听。桩内无法触发真实语言包替换，故按项目先例用源码哨兵断言。" },
// ===== 第268批：CKD 管理 旧结果作废 / ACR 负值 =====
{
  "slug": "nephrology/manager-1",
  "clicks": ["document.getElementById('patientAge').value='60';document.getElementById('patientSex').value='male';document.getElementById('scr').value='120';document.getElementById('acr').value='30';var __e='';try{calculate();}catch(e){__e=e.message;}var had=String(document.getElementById('resultArea').innerHTML||'').trim().length>0;__ckdMarkStale();var after=String(document.getElementById('resultArea').innerHTML||'').trim();var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/manager-1.html','utf8');var wired=src.indexOf('__ckdMarkStale')>=0&&src.indexOf('__ckdBindStale')>=0&&src.indexOf('__ckdStale')>=0;document.getElementById('ckdHidden').innerHTML='<p>DIRTY:'+((had&&after===''&&wired)?'OK':'BAD')+'</p>';"],
  "expect": ["DIRTY:OK"],
  "ref": "第268批·卡1：算出结果后修改肌酐，旧 eGFR/分期/建议立即清空（输入监听标脏）；旧实现只在校验失败时清结果，编辑后仍展示上一位患者的结论。"
},
{
  "slug": "nephrology/manager-1",
  "clicks": ["var msg='';try{ToolBox.showToast=function(m){msg=String(m||'');};}catch(e){}document.getElementById('patientAge').value='60';document.getElementById('patientSex').value='male';document.getElementById('scr').value='120';document.getElementById('acr').value='-5';calculate();var empty=String(document.getElementById('resultArea').innerHTML||'').trim()==='';document.getElementById('ckdHidden').innerHTML='<p>ACRNEG:'+(empty&&msg.indexOf('ACR 须填写')>=0?'OK':'BAD')+'</p>';"],
  "expect": ["ACRNEG:OK"],
  "ref": "第268批·卡4：ACR 填负数时明确提示「ACR 须填写 0 或正数（未检测请留空）」并停止计算，不再把负值当未检测静默处理；留空仍按未检测。"
},
// ===== 第267批·卡2：尿钠留空不得按 0 参与 FENa/UAG =====
{
  "slug": "nephrology/urine-electrolyte",
  "clicks": ["document.getElementById('uNa').value='';calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('请检查以下字段')>=0&&t.indexOf('尿钠')>=0&&t.indexOf('FENa')<0;if(!ok) throw new Error('UEMISS BAD '+t.slice(0,120));"],
  "expect": ["请检查以下字段"],
  "ref": "第267批·卡2：尿钠留空时列出缺失字段并停止计算，不再用 0 生成 FENa 0%/低尿钠/肾前性提示；旧实现 parseFloat||0 把未检测当零。"
},
// ===== 第267批：尿电解质 UAG 酸中毒前提 =====
{
  "slug": "nephrology/urine-electrolyte",
  "clicks": ["document.getElementById('sampleMode').value='24h';document.getElementById('uVol').value='2468';document.getElementById('uNa').value='50';document.getElementById('uK').value='40';document.getElementById('uCl').value='100';calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('24h混匀尿样')>=0&&t.indexOf('FENa')>=0&&t.indexOf('不作计算')>=0;if(!ok) throw new Error('UEUAG BAD '+t.slice(0,160));"],
  "expect": ["123"],
  "ref": "第746批：24h 混匀尿样模式计算 24h 排泄量（50×2.468≈123），不计算 FENa/UAG；UAG 条件化文案在即时尿模式断言。"
},
{
  "slug": "nephrology/urine-electrolyte",
  "clicks": ["document.getElementById('uNa').value='50';document.getElementById('uK').value='40';document.getElementById('uCl').value='90';calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('零值，处于中性区间')>=0&&t.indexOf('提示肾性产NH₄⁺减少（RTA）')<0;if(!ok) throw new Error('UEZERO BAD '+t.slice(0,160));"],
  "expect": ["零值，处于中性区间"],
  "ref": "第267批·卡5 + 第746批：UAG=0 按中性区间并注明 UAG 是尿铵间接估计，不再归入「正值→RTA」；现仅在即时尿模式计算 UAG。"
},
// ===== 第266批：尿白蛋白肌酐比 placeholder/零值检出限 =====
{
  "slug": "nephrology/uacr",
  "clicks": ["var fake={value:'mgdl',checked:true};document.querySelector=function(sel){if(String(sel).indexOf('unit')>=0)return fake;return null;};unitChanged();document.getElementById('resultRefBar').innerHTML='<p>PH:'+document.getElementById('ucr').placeholder+'</p>'"],
  "expect": ["PH:如 100"],
  "ref": "第266批·卡5：切到 mg/dL 后尿肌酐输入框示例同步为「如 100」；旧实现只改标签与清空数值，placeholder 仍停留在 mmol/L 的 8.8。"
},
{
  "slug": "nephrology/uacr",
  "clicks": ["document.getElementById('albumin').value='0';document.getElementById('ucr').value='8.8';calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('可能低于检验方法检出限')<0) throw new Error('UACRZERO BAD '+t.slice(0,120));"],
  "expect": ["可能低于检验方法检出限"],
  "ref": "第266批·卡2：白蛋白为 0 仍按 A1 显示，但补「可能低于检出限/稀释影响，请核对检验报告并复测」说明；旧实现只显示正常范围，用户会把 0 当成真实阴性。"
},
// ===== 第265批：肾病综合征 去无依据85% / 仅记录项说明 =====
{
  "slug": "nephrology/nephrotic-syndrome",
  "clicks": ["document.getElementById('age').value='middle';document.getElementById('onset').value='insidious';document.getElementById('lm').value='membranous';document.getElementById('if').value='igg_gb';document.getElementById('em').value='unknown';calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('膜性肾病(MN)')>=0&&t.indexOf('85%')<0&&t.indexOf('没有经校验的百分比')>=0;if(!ok) throw new Error('NSMATCH BAD '+t.slice(0,160));"],
  "expect": ["膜性肾病(MN)"],
  "ref": "第265批·卡3：膜性肾病结果只给「规则条件：高匹配」，不再出现无来源的「匹配度约 85%」，并明确匹配等级来自本页启发式规则、无经校验百分比。"
},
{
  "slug": "nephrology/nephrotic-syndrome",
  "clicks": ["document.getElementById('age').value='child';document.getElementById('onset').value='insidious';document.getElementById('lm').value='normal';document.getElementById('if').value='negative';document.getElementById('em').value='unknown';document.getElementById('hypertension').checked=true;calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('不参与分型规则：高血压')<0) throw new Error('NSHTN BAD '+t.slice(0,160));"],
  "expect": ["不参与分型规则：高血压"],
  "ref": "第265批·卡2：勾选高血压时结果明确标注「仅作记录、不参与分型规则」，不再让用户误以为影响分型；旧实现读取后完全未使用也无说明。"
},
{
  "slug": "nephrology/nephrotic-syndrome",
  "clicks": ["document.getElementById('age').value='child';document.getElementById('onset').value='insidious';document.getElementById('lm').value='normal';document.getElementById('if').value='negative';document.getElementById('em').value='unknown';var r=document.getElementById('steroidDepend');r.checked=true;var q=document.querySelector.bind(document);document.querySelector=function(sel){if(sel==='input[name=steroidStatus]:checked')return r;return q(sel);};calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('不参与分型规则：激素依赖')<0) throw new Error('NSSD BAD '+t.slice(0,160));"],
  "expect": ["不参与分型规则：激素依赖"],
  "ref": "第265批·卡2：激素依赖同样标明仅记录不参与规则；旧实现 steroidDepend 变量读取后未参与任何分支。"
},
// ===== 第264批：肾性贫血 EPO 零值/铁未评估/达标不给可执行剂量 =====
{
  "slug": "nephrology/renal-anemia-epo",
  "clicks": ["document.getElementById('ferritin').value='0';document.getElementById('tsat').value='25';calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('零值建议复核检验报告')<0) throw new Error('RAZERO BAD '+t.slice(0,80));"],
  "expect": ["零值建议复核检验报告"],
  "ref": "第264批·卡3：铁蛋白为 0 时缺铁分支必须带「零值建议复核检验报告」提示；旧实现 zeroNote 只拼到中文串尾部，英文分支丢失提示。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('ferritin').value='0';document.getElementById('tsat').value='25';calc();var t=document.getElementById('result').innerHTML;if(t.indexOf('Zero value: verify against the lab report')<0) throw new Error('RAZEROEN BAD '+t.slice(0,80));"],
  "expect": ["Zero value: verify against the lab report"],
  "ref": "第264批·卡3：英文态零值同样提示复核检验报告；旧实现英文分支没有 zeroNote。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "clicks": ["document.getElementById('ferritin').value='';document.getElementById('tsat').value='';calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('先评估铁状态')>=0&&t.indexOf('EPO单次剂量 (IU)')<0&&t.indexOf('减量25%')<0;if(!ok) throw new Error('RAIRON BAD '+t.slice(0,120));"],
  "expect": ["先评估铁状态"],
  "ref": "第264批·卡3/卡5：铁蛋白与 TSAT 都未填时只提示先评估铁状态，不给 EPO 数值也不展示剂量调整指令；旧实现铁未评估仍输出具体剂量与调整原则。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "clicks": ["document.getElementById('hgb').value='115';document.getElementById('targetHgb').value='110';calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('关于剂量调整')>=0&&t.indexOf('减量25%')<0&&t.indexOf('暂停EPO')<0;if(!ok) throw new Error('RANOTNEED BAD '+t.slice(0,120));"],
  "expect": ["关于剂量调整"],
  "ref": "第264批·卡5：HGB 达标（暂不需要 EPO）时不展示可执行的增减量/暂停恢复指令，只保留个体化说明；旧实现无条件展示「EPO剂量调整原则」清单。"
},
{
  "slug": "nephrology/ca-p-product",
  "inputs": {
    "calcium": "5.2",
    "phosphorus": "1.8",
    "albumin": "35",
    "pth": "300", "ckdStage": "g4"
  },
  "expect": [
    "5.30",
    "钙磷乘积 9.54 mmol²/L² → 落在 较高数值区间"
  ],
  "ref": "校正血钙 = 5.2 + 0.02×(40−35) = 5.30 mmol/L；Ca×P = 5.30 × 1.8 = 9.54 mmol²/L² ⇒ 落在较高数值区间（≥5.5，仅数学分区，非 KDIGO 达标或风险分层）"
},
{
  "slug": "nephrology/calc-1",
  "inputs": {
    "scrValue": "150",
    "age": "66",
    "sex": "female"
  },
  "expect": [
    "32.9","eGFR G 类别：","G3b（中-重度下降）"
  ],
  "ref": "独立复算：Scr 150 μmol/L ÷88.4 = 1.697 mg/dL，女性 66 岁，CKD-EPI 2021 ⇒ max(1.697/0.7,1)^−1.200=0.3456，142×0.3456×0.9938^66×1.012 ≈ 32.9 ⇒ G3b（30–44）。修复前公式实为 CKD-EPI 2009（141/−1.209/0.993/1.018）得 31.0，与页面自称的 2021 及引据表不符；本用例现锁定 2021 结果。默认态预填 88.4/58/男 ⇒ 不含该串 ⇒ 无逃生。"
},
{
  "slug": "nephrology/ckd-staging",
  "inputs": {
    "egfr": "68",
    "uacr": "150"
  },
  "expect": [ "2 肾功能轻度下降" ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/ckd-staging",
  "inputs": {
    "egfr": "28",
    "uacr": "400",
    "baseDate": "2024-01-15"
  },
  "expect": [
    "随访计划（基线 2024-01-15，很高风险）",
    "第1次复查：2024-05-15"
  ],
  "ref": "随访计划生成器（03-52）：egfr=28→G4、uacr=400→A3 ⇒ 很高风险 ⇒ 间隔 4 个月×3 次。2024-01-15 +4/+8/+12 个月 = 2024-05-15 / 2024-09-15 / 2025-01-15（2024 闰年含 2/29 不影响月加法）。默认 baseDate 为空 ⇒ 日程块不渲染，两条锚均随注入出现、零交集。"
},
{
  "slug": "nephrology/creatinine-clearance",
  "inputs": {
    "uCr24": "15",
    "uVol": "1500",
    "scr": "100",
    "bsa": "1.73"
  },
  "expect": [
    "(10000",
    "校正Ccr 104.2 mL/min → 落在 正常"
  ],
  "ref": "Ccr=(10000×1.04)/100=104.2 mL/min（BSA 1.73 无需校正）；参考区间定位：落在「正常」带（80–125 mL/min）"
},
{
  "slug": "nephrology/creatinine-clearance",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/creatinine-clearance.html','utf8');var ok=h.indexOf('Ccr 80–125（正常范围）')>=0&&h.indexOf('成人常见参考约 80–125 mL/min')>=0&&h.indexOf('80–120')<0;document.getElementById('__tbProbe').textContent='CCR125 '+(ok?'OK':'BAD');"],
  "expect": ["CCR125 OK"],
  "ref": "Ccr 参考定位文案须与主分级一致：正常带上限 125，不再残留 80–120；表内男女参考单独列 85–125/80–120 不参与该句。"
},
{
  "slug": "nephrology/dialysis-ktv",
  "inputs": {
    "preBUN": "38",
    "postBUN": "8",
    "duration": "240",
    "weightLoss": "2",
    "postWeight": "65"
  },
  "expect": [
    "spKt/V 高于目标（理想）"
  ],
  "ref": "spKt/V = -ln(8/38 - 0.008×4) + (4-3.5×0.2105)×2/65 ≈ 1.82 ≥ 目标1.2+0.2=1.4（freq 默认3次/周）→ 透析充分（理想）。原用例 expect 为派生公式片段「(4-3.5×0.2105)×2/65」，偏弱，改为充分性结论强串；默认参数算得不同 spKt/V，与「透析充分（理想）」零交集。S3 标尺 refBar(#ktvRefBar) 已加（bands: 不足/临界/达标/理想，max2.5）。"
},
{
  "slug": "nephrology/diuretic-conversion",
  "inputs": {
    "fromDose": "60"
  },
  "expect": [
    "60 × (40/40) = 60mg"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/edema-grading",
  "inputs": {
    "depth": "7",
    "recovery": "120", "location": "ankle", "bilateral": "yes"
  },
  "expect": [
    "3+"
  ],
  "ref": "auto-restore"
},
{"slug": "nephrology/edema-grading", "inputs": {"depth": "0", "recovery": "120", "location": "ankle", "bilateral": "yes"}, "expect": ["0（无可测凹陷）"], "ref": "Calzon 2023 凹陷深度分档；恢复时间不改变结果"},
{"slug": "nephrology/edema-grading", "inputs": {"depth": "1", "recovery": "120", "location": "ankle", "bilateral": "yes"}, "expect": ["½+"], "ref": "Calzon 2023 凹陷深度分档；恢复时间不改变结果"},
{"slug": "nephrology/edema-grading", "inputs": {"depth": "2", "recovery": "120", "location": "ankle", "bilateral": "yes"}, "expect": ["1+"], "ref": "Calzon 2023 凹陷深度分档；恢复时间不改变结果"},
{"slug": "nephrology/edema-grading", "inputs": {"depth": "4", "recovery": "120", "location": "ankle", "bilateral": "yes"}, "expect": ["2+"], "ref": "Calzon 2023 凹陷深度分档；恢复时间不改变结果"},
{"slug": "nephrology/edema-grading", "inputs": {"depth": "6", "recovery": "120", "location": "ankle", "bilateral": "yes"}, "expect": ["3+"], "ref": "Calzon 2023 凹陷深度分档；恢复时间不改变结果"},
{"slug": "nephrology/edema-grading", "inputs": {"depth": "8", "recovery": "120", "location": "ankle", "bilateral": "yes"}, "expect": ["4+"], "ref": "Calzon 2023 凹陷深度分档；恢复时间不改变结果"},
{
  "slug": "nephrology/hematuria-source",
  "inputs": {
    "rbcCount": "50",
    "dysmorphic": "80",
    "g1": "8",
    "protein": "1.2"
  },
  "expect": [
    "畸变红细胞80%"
  ],
  "ref": "auto-restore；百分比须在 0–100% 内"
},
{ slug:"nephrology/hematuria-source", inputs:{"rbcCount":"50","dysmorphic":"","g1":"8","protein":"1.2"}, expect:["畸变红细胞未检测 → 不计分"], ref:"缺项按未检测处理，不被当作 0% 阴性证据" },
{
  "slug": "nephrology/jixingshensunshang-kdigo-fenqi",
  "inputs": {
    "baseline": "120",
    "current": "180",
    "weight": "70",
    "uo6": "",
    "uo12": "",
    "uo24": "", "hours": "24", "rrt": "no"
  },
  "expect": [
    "1.5-1.9"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/jixingshensunshang-kdigo-fenqi",
  "inputs": {
    "baseline": "80", "current": "110", "weight": "70", "hours": "48", "rrt": "no"
  },
  "expect": ["48 小时内 ≥26.5"],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/jixingshensunshang-kdigo-fenqi",
  "inputs": {
    "baseline": "80", "current": "110", "weight": "70", "hours": "240", "rrt": "no"
  },
  "expect": ["未确认（肌酐时间窗超出7天）"],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/jixingshensunshang-kdigo-fenqi",
  "inputs": {
    "baseline": "80", "current": "110", "weight": "70", "hours": "", "rrt": "no"
  },
  "expect": ["未确认（肌酐时间窗缺失）"],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/jixingshensunshang-kdigo-fenqi",
  "inputs": {
    "baseline": "", "current": "", "weight": "", "hours": "-1", "rrt": "yes"
  },
  "expect": ["AKI 3 期", "已开始肾脏替代治疗"],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/manager-1",
  "inputs": {
    "patientAge": "83"
  },
  "expect": [
    "83"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "nephrology/microalbuminuria",
  "inputs": {
    "uacrVal": "68", "disease": "dm",
    "uacrMmol": "7.7",
    "concVal": "30",
    "h24Val": "40"
  },
  "expect": [ "参考区间定位 68.0" ],
  "ref": "UACR 68 mg/g 落在微量白蛋白尿带（30–300 mg/g）；7.7 mg/mmol×8.84≈68.1 mg/g，与 mg/g 框一致；参考区间定位文本随 uacrVal 联动"
},
{
  "slug": "nephrology/nephrotic-syndrome",
  "inputs": {
    "age": "young", "onset": "insidious", "lm": "normal", "if": "negative", "em": "foot_fusion"
  },
  "expect": [
    "成人起病常较儿童起效慢(需8-16周)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/peritoneal-equilibrium",
  "inputs": {
    "dialysateCr": "675",
    "plasmaCr": "800",
    "dialysateGlu": "25",
    "initialGlu": "75",
    "dpAlb": "0.03"
  },
  "expect": [
    "需综合评估的临床因素（非处方）"
  ],
  "ref": "第809批：删除按分型直接推荐的APD留腹/艾考糊精/转血透指令，改为非处方综合评估因素（默认高转运）。"
},
  {
    "slug": "nephrology/proteinuria-24h",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/proteinuria-24h.html','utf8');var ok=h.indexOf('UPCR≈0.7')<0&&h.indexOf('缺少同步尿肌酐')>=0&&h.indexOf('不能互相替代筛查')>=0;document.getElementById('__tbProbe').textContent='UPCRFAQ '+((ok)?'OK':'BAD');"],
    "expect": ["UPCRFAQ OK"],
    "ref": "第310批：删除无依据的 UPCR≈0.7×24h 固定换算，改为比值定义、肌酐排泄与留尿完整性限制，明确不能互相替代。"
  },

  {
    "slug": "nephrology/proteinuria-24h",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/proteinuria-24h.html','utf8');var ok=h.indexOf('window.__protState')>=0&&h.indexOf(\"document.getElementById('uVol').value=rec.uVol==null?'':rec.uVol\")>=0&&h.indexOf('__summary')>=0&&h.indexOf('__tbScore')<0;document.getElementById('__tbProbe').textContent='PREPLAY '+((ok)?'OK':'BAD');"],
    "expect": ["PREPLAY OK"],
    "ref": "第308批：回放前先清空全部输入，再按记录字段回填；旧记录缺失的尿量保持为空，不被当前值填充。"
  },

{
  "slug": "nephrology/proteinuria-24h",
  "inputs": {
    "protein24h": "5.5",
    "uVol": "1500"
  },
  "expect": [ "5.50 24h尿蛋白" ],
  "ref": "auto-restore"
},
{
  // 0.15 g/d 边界：<0.15 为正常，恰好 0.15 应落入轻度
  "slug": "nephrology/proteinuria-24h",
  "inputs": { "protein24h": "0.15", "uVol": "1500" },
  "expect": [ "轻度蛋白尿" ],
  "ref": "代码为 prot<0.15 正常、prot<0.5 轻度，故 0.15 应判「轻度蛋白尿」。默认 2.5 → 中度，回退默认不命中。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {
    "hgb": "128",
    "weight": "65",
    "ferritin": "200",
    "tsat": "25"
  },
  "expect": [
    "当前HGB(128)接近或达到目标(110)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/renal-biopsy",
  "inputs": {
    "lmGlomerular": "mesangial_prolif"
  },
  "expect": [
    "mesangial_prolif"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "nephrology/renal-tubular-acidosis",
  "inputs": {
    "bloodpH": "11.3",
    "hco3": "17",
    "urinepH": "6.5",
    "potassium": "3.2",
    "uag": "25",
    "feHco3": "2"
  },
  "expect": [ "17 血钾=3.2" ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/shenxiaoqiulvguolv-24h-jiganqingchu-ccr",
  "inputs": {
    "scr": "120",
    "ucr": "8.8",
    "vol": "1500",
    "height": "170",
    "weight": "65",
    "age": "40", "sex": "m"
  },
  "expect": [
    "76.4"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/urine-electrolyte",
  "inputs": {
    "uNa": "75",
    "uK": "40",
    "uCl": "60",
    "uVol": "1500",
    "sNa": "138",
    "sCr": "90",
    "uCr": "8"
  },
  "expect": [
    "0.61%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/urine-osmolality",
  "inputs": {
    "uOsm": "525",
    "sOsm": "295",
    "uVol": "60"
  },
  "expect": [
    "-0.78"
  ],
  "ref": "auto-restore"
},
{
  "slug": "nephrology/vascular-calcification",
  "inputs": {
    "l1a": "3",
    "l1p": "0",
    "l2a": "2",
    "l2p": "1",
    "l3a": "2",
    "l3p": "1",
    "l4a": "1",
    "l4p": "0"
  },
  "expect": [
    "总分10分"
  ],
  "ref": "auto-restore"
}
,
{
  "slug": "nephrology/uacr",
  "inputs": { "albumin": "30", "ucr": "10" },
  "expect": ["26.5 UACR (mg/g)"],
  "ref": "注入非默认白蛋白30/尿肌酐10（默认35/8.8）→ UACR=30/(8.8×0.113)=30/0.994≈26.5 mg/g（默认35.2）；26.5 为转换后数值，默认态不含，0 逃生。"
},
{
  "slug": "nephrology/proteinuria-24h",
  "inputs": { "protein24h": "" },
  "expect": ["留空不判读"],
  "ref": "空值不得按 0 判为正常：默认 2.5 g/d，注入空串后应显示「留空不判读」；discriminator 回退默认 2.5 即不再命中。"
},
{
  "slug": "nephrology/microalbuminuria",
  "inputs": { "uacrVal": "68", "disease": "dm" },
  "clicks": ["document.getElementById('uacrVal').value='';document.getElementById('uacrMmol').value='';calc();document.getElementById('result').textContent='PARTIAL:'+document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ').trim();"],
  "expect": ["PARTIAL:请选择基础疾病，并按所选单位填写有效的白蛋白尿数值"],
  "ref": "已选择基础疾病但清空 UACR 时应显示必填提示，不得按 0 判为正常。"
},
{
  "slug": "nephrology/ckd-staging",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/ckd-staging.html','utf8');var ok=h.indexOf('function __ckdRefBar(egfr)')>=0&&h.indexOf('try{ __ckdRefBar(parseFloat(')>=0&&h.indexOf('__ckdGBands')>=0;document.getElementById('__tbProbe').textContent='CKDREFBAR '+(ok?'OK':'BAD');"],
  "expect": ["CKDREFBAR OK"],
  "ref": "12-N29 同类时序缺陷：eGFR 分级标尺须在 TBKit 就绪后重绘；旧版 boot 只挂预设、bands 封闭在 calc 内 ⇒ 变红。默认态不产生该串，零逃生。"
},
{
  "slug": "nephrology/edema-grading",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/edema-grading.html','utf8');var ok=h.indexOf('value:score')>=0&&h.indexOf('min:0,max:4')>=0&&h.indexOf('lo:0.5,hi:1')>=0&&h.indexOf('{\"lo\":0,\"hi\":3')<0;document.getElementById('__tbProbe').textContent='EDEMABAR '+(ok?'OK':'BAD');"],
  "expect": ["EDEMABAR OK"],
  "ref": "12-N114：结果分级取深度/回弹较重档 score=1..4，参考标尺必须使用同一 score 与 1/2/3/4 分带；旧版按 depth 且用 0/3/5/7 分带 ⇒ 变红。默认态不产生该串，零逃生。"
},
{
    "slug": "nephrology/ckd-staging",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/ckd-staging.html','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/nephrology/ckd-staging.json','utf8');var d=JSON.parse(dd)['nephrology/ckd-staging'];var b1=d.examples[0].body,b2=d.examples[1].body;var ok=h.indexOf('cat=health,industry=nephrology,icon=🫘')>=0&&h.indexOf('applicationCategory\":\"MedicalApplication')>=0&&h.indexOf('UACR 不能留空')>=0&&h.indexOf('gStage==='+String.fromCharCode(39)+'G3a'+String.fromCharCode(39))>=0&&h.indexOf('risk='+String.fromCharCode(39)+'很高风险'+String.fromCharCode(39))>=0&&b1.indexOf('高风险')>=0&&b1.indexOf('2 次/年')>=0&&b1.indexOf('中风险')<0&&b2.indexOf('很高风险')>=0&&en.indexOf('high risk; follow up twice a year')>=0;document.getElementById('__tbProbe').textContent='CKDMETA '+(ok?'OK':'BAD');"],
    "expect": ["CKDMETA OK"],
    "ref": "12-N33/N34/N35/N36：风险矩阵按 A 分期区分 G3a+A3=很高风险、G3b+A1=高风险（与 KDIGO 热图一致），UACR 空值早退不落 A1；深解算例同步为 G3a+A2 高风险 2次/年、G4+A3 很高风险 ≥3次/年；分类 health/MedicalApplication，图标 🫘 不再被财务「分期→🏠」规则误伤。旧版任一旧串命中即红；默认态不产生该哨兵。"
  },
{ slug:"nephrology/hematuria-source", inputs:{"rbcCount":"","dysmorphic":"","g1":"","protein":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" }
,
{
  "slug": "nephrology/dialysis-ktv",
  "inputs": {
    "preBUN": "30", "postBUN": "10", "duration": "240",
    "frequency": "2", "weightLoss": "2", "postWeight": "65"
  },
  "expect": ["非每周3次：不输出固定充分性判定", "该频次不套用固定单次阈值"],
  "ref": "node 实跑：R=10/30=0.3333，t=4h，spKt/V=-ln(0.3333-0.032)+(4-3.5×0.3333)×2/65≈1.29；每周2次目标 1.8，1.29<1.6（目标−0.2）⇒ 透析不充分。标尺分带与主结论共用 1.8 目标。默认 freq=3、预填 25/8 ⇒ spKt/V 1.33 判「充分」，两态零交集。"
},
{
  "slug": "nephrology/dialysis-ktv",
  "clicks": ["document.getElementById('preBUN').value='20';document.getElementById('postBUN').value='25';calc();var rb=document.getElementById('ktvRefBar');var msg=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='KTVCLR '+((rb&&rb.innerHTML===''&&msg.indexOf('请输入有效的BUN数值')>=0)?'OK':'BAD');"],
  "expect": ["KTVCLR OK"],
  "ref": "BUN 前后倒置（post≥pre）走校验早退：旧标尺 #ktvRefBar 必须清空，不得与错误提示同屏。默认态标尺有内容，探针串仅注入态出现。"
},
{
  "slug": "nephrology/ca-p-product",
  "inputs": { "calcium": "2.2", "phosphorus": "1.8", "albumin": "-5", "ckdStage": "g3" },
  "expect": ["血清白蛋白输入无效"],
  "ref": "白蛋白 -5 g/L 属非法录入：旧逻辑 parseFloat||0 + albumin>0 静默跳过校正并出结论；修复后拦截提示、不出校正钙/乘积结论。默认白蛋白留空 ⇒ 走必填守卫，不命中该提示。"
},
{
  "slug": "nephrology/ca-p-product",
  "inputs": { "calcium": "2.3", "phosphorus": "1.2", "albumin": "", "ckdStage": "g3" },
  "expect": ["白蛋白未填写：校正钙按测得钙", "测得血钙（未校正）"],
  "ref": "白蛋白留空=未测定：按测得钙 2.30 计校正钙，Ca×P=2.76 达标；结果须明确标注未做白蛋白校正。默认态血钙留空先命中必填守卫，不产生该「未填写」句，零交集。"
},
{
  "slug": "nephrology/nephrotic-syndrome",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/nephrotic-syndrome.html','utf8');var ok=h.indexOf('type=\"radio\" name=\"steroidStatus\"')>=0&&h.indexOf('id=\"steroidNone\"')>=0&&h.indexOf('type=\"checkbox\" id=\"steroidResponse\"')<0;document.getElementById('__tbProbe').textContent='NEPHRADIO '+(ok?'OK':'BAD');"],
  "expect": ["NEPHRADIO OK"],
  "ref": "激素敏感/依赖/抵抗为互斥状态，改为单选组（含「未评估」默认项），不再允许同时勾选敏感与抵抗；旧三复选框标记须消失。默认态无探针串。"
},
{
  "slug": "nephrology/peritoneal-equilibrium",
  "inputs": { "dialysateCr": "450", "plasmaCr": "800", "dialysateGlu": "25", "initialGlu": "75", "dpAlb": "-0.03" },
  "expect": ["D/P 白蛋白输入无效"],
  "ref": "D/P 白蛋白 -0.03 非法：旧逻辑 parseFloat||0 后 dpAlb>0 静默跳过；修复后该指标标注无效、不参与解读，D/P Cr=0.56（低平均转运）等其他指标照常输出。默认 0.03 提供值 ⇒ 不命中。"
},
{
  "slug": "nephrology/peritoneal-equilibrium",
  "inputs": { "dialysateCr": "450", "plasmaCr": "800", "dialysateGlu": "25", "initialGlu": "75", "dpAlb": "" },
  "expect": ["D/P 白蛋白未填写：该指标未评估"],
  "ref": "留空=未评估：明确标注该指标未评估且不影响 Cr/Glu 分型；0 作为合法零值单独走数值分支，不在本用例。默认 0.03 提供值 ⇒ 不命中。"
},
{
  "slug": "nephrology/diuretic-conversion",
  "inputs": { "fromDose": "1", "fromDrug": "furosemide", "toDrug": "bumetanide" },
  "expect": [ "0.0250 mg" ],
  "ref": "呋塞米 1 mg → 布美他尼 1/40=0.025 mg；旧 toFixed(1) 显示 0.0 mg 掩盖非零小剂量，动态精度保留 4 位有效数字。默认 40 mg 兑托拉塞米 ⇒ 不含 0.0250。"
},
{
  "slug": "nephrology/diuretic-conversion",
  "inputs": { "fromDose": "1.234", "fromDrug": "furosemide", "toDrug": "torasemide" },
  "expect": [ "1.234 × (40/40) = 1.234mg", "1.234 × (20/40) = 0.617mg" ],
  "ref": "换算过程必须使用未舍入中间值，算式左右相等；旧版显示 1.2 × … = 0.617，过程与结果不一致。"
},
{
  "slug": "nephrology/diuretic-conversion",
  "inputs": { "fromDose": "0.000001", "fromDrug": "furosemide", "toDrug": "bumetanide" },
  "expect": [ "2.500e-8 mg" ],
  "ref": "呋塞米 1 µg → 布美他尼 1e-6×1/40=2.5e-8 mg；微小非零剂量须用科学计数显示，不得四舍五入成 0。"
},
{
  "slug": "nephrology/diuretic-conversion",
  "inputs": { "fromDose": "1.23456789", "fromDrug": "furosemide", "toDrug": "torasemide" },
  "expect": [ "1.23456789 × (40/40) = 1.23456789mg", "1.23456789 × (20/40) = 0.617283945mg" ],
  "ref": "换算过程按 12 位有效数字展示，输入 8 位小数须逐位复算、不得截到 6 位小数。"
},
{
  "slug": "nephrology/ckd-staging",
  "inputs": { "egfr": "28", "uacr": "400", "baseDate": "2025-10-31" },
  "expect": [ "第1次复查：2026-02-28" ],
  "ref": "月底跨月钳制：2025-10-31 +4 个月，2 月无 31 日，钳到 2026-02-28（非 3 月 3 日溢出）；很高风险间隔 4 个月×3 次。默认 baseDate 为空 ⇒ 日程块不渲染，锚点零交集。"
},
{
  "slug": "nephrology/manager-1",
  "inputs": { "patientAge": "55", "scr": "120", "acr": "", "acrUnit": "mgmmol" },
  "expect": [ "需ACR评估" ],
  "ref": "mg/mmol 下 ACR 留空：先判空再换算，两单位一致标未检测并暂停 ACR 风险分级，不落 A3；结果显示「需ACR评估」。默认 ACR 30 mg/g ⇒ 风险分层有结论，不命中。"
},
{
  "slug": "nephrology/manager-1",
  "inputs": { "patientAge": "55", "scr": "120", "acr": "30", "acrUnit": "mgg" },
  "clicks": ["var r=getRiskLevel('G3a','A2');var h=__tbFs.readFileSync(process.cwd()+'/tools/nephrology/manager-1.html','utf8');var ok=r&&r.name==='高风险'&&h.indexOf('中风险年度随访')<0&&h.indexOf('对照风险热图属高风险')>=0;document.getElementById('__tbProbe').textContent='CKDRISK '+(ok?'OK':'BAD');"],
  "expect": [ "CKDRISK OK" ],
  "ref": "G3a/A2 风险矩阵为高风险，旧深度解析却写「CKD-EPI 2021 得 G3a…中风险年度随访」且未提供公式输入；现示例按给定 eGFR/ACR 分期并对照热图，静态锁住矩阵与文案一致。"
},
{
  "slug": "nephrology/manager-1",
  "clicks": ["localStorage.removeItem('tb_ckd_patients');document.getElementById('patientAge').value='17';document.getElementById('scr').value='120';savePatient();var n=JSON.parse(localStorage.getItem('tb_ckd_patients')||'[]').length;document.getElementById('__tbProbe').textContent='CKDSAVE '+(n===0?'OK':'BAD '+n);"],
  "expect": [ "CKDSAVE OK" ],
  "ref": "保存与计算校验统一：年龄 17（<18）虽能填输入框，保存必须拒绝、不写本地记录；旧逻辑只查年龄零值/肌酐 NaN 会把无效 eGFR 持久化。默认 localStorage 为空 ⇒ 探针串仅注入态出现。"
},
{
  "slug": "nephrology/microalbuminuria",
  "inputs": { "uacrVal": "", "uacrMmol": "5.1", "disease": "dm" },
  "expect": [ "45.1" ],
  "ref": "只填 mg/mmol：5.1×8.84=45.08 mg/g，换算到统一口径参与分级（微量 30–300）；旧逻辑只读 mg/g 框、要求必填。默认两框均空 ⇒ 守卫提示，不命中 45.1。"
},
{
  "slug": "nephrology/microalbuminuria",
  "inputs": { "uacrVal": "68", "uacrMmol": "5.1", "disease": "dm" },
  "expect": [ "两个 UACR 输入不一致" ],
  "ref": "两框冲突：5.1 mg/mmol×8.84=45.2 mg/g，与 68 mg/g 相差 >10%，须提示核对单位与数值，不得静默采用某一框。默认两框空 ⇒ 守卫提示，不命中冲突句。"
},
{
  "slug": "nephrology/urine-osmolality",
  "inputs": { "uOsm": "400", "sOsm": "300", "uVol": "40", "scenario": "morning" },
  "expect": [ "低于晨尿参考下限", "单次结果本身不能判定浓缩功能受损" ],
  "ref": "场景代号须映射为中文场景名：第517批：晨尿参考下限 600，400 低于下限但单次不判定浓缩功能受损；不再拼内部值 morning。默认随机尿场景 ⇒ 不含「晨尿」。"
},
{
  "slug": "nephrology/calc-1",
  "inputs": { "scrValue": "150", "age": "150", "sex": "male" },
  "expect": [ "18–120 岁" ],
  "ref": "年龄上限校验：控件 max=120，计算须拒绝 >120；旧版只拒 <18，150 岁仍进公式出分级。默认年龄留空 ⇒ 走必填守卫，不命中该句。"
},
{
  "slug": "nephrology/jixingshensunshang-kdigo-fenqi",
  "inputs": { "baseline": "", "current": "", "weight": "", "hours": "", "rrt": "yes" },
  "expect": [ "AKI 3 期", "已开始肾脏替代治疗", "未评估" ],
  "ref": "RRT 独立判 3 期，但缺失肌酐的倍数/差值不得写成 0.00/0：肌酐行标「未评估」、数值卡为 —。旧版显示肌酐倍数 0.00、升高 0。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": { "hgb": "128", "weight": "65", "ferritin": "200", "tsat": "25" },
  "expect": [ "ESA 剂量：本页不提供", "达到或超过成人维持目标参考" ],
  "ref": "HGB 达标、暂不需要 EPO 时不展示可执行剂量：单次/周总量卡为「暂不需要」，不给出非零给药量。默认 hgb 85 ⇒ needsEPO=true，不命中该标签。"
},
{
  "slug": "nephrology/hematuria-source",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/hematuria-source.html','utf8');var ids=['cylinder','proteinuria','hypertension','dysuria','clot','pain'];var ok=ids.every(function(id){var m=h.match(new RegExp('id=\\\"'+id+'\\\"[^>]*'));return m&&m[0].indexOf('onchange=\\\"calc()\\\"')>=0;});document.getElementById('__tbProbe').textContent='HEMACB '+(ok?'OK':'BAD');"],
  "expect": [ "HEMACB OK" ],
  "ref": "六个伴随表现复选框须绑定 onchange=calc()，勾选/取消后立即重算，不能留旧结果待手动点击。"
},
{
  "slug": "nephrology/edema-grading",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/edema-grading.html','utf8');var ok=h.indexOf('by indentation depth only')>=0&&h.indexOf('rebound time')>=0&&h.indexOf('from depth, rebound time')<0;document.getElementById('__tbProbe').textContent='EDEMAEN '+(ok?'OK':'BAD');"],
  "expect": [ "EDEMAEN OK" ],
  "ref": "英文 SEO 摘要须与实际口径一致：仅按凹陷深度分级，恢复时间/部位/对称性单独记录；旧版 desc-en 称三者共同分级。"
},
  { slug: "nephrology/manager-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/manager-1.html','utf8');var n=(h.match(/ageRaw/g)||[]).length;var ok=h.indexOf('age > 120')>=0&&h.indexOf('Number.isInteger(age)')>=0&&n>=6;document.getElementById('__tbProbe').textContent='CKDAGE '+(ok?'OK':'BAD '+n);"], expect: ["CKDAGE OK"], ref: "CKD 评估、保存与导出都要求 18–120 的整数年龄：121 岁、18.5 岁都不得进入 eGFR 估算，不能只校验下限或用 parseInt 截断。" }  ,
  { slug: "nephrology/jixingshensunshang-kdigo-fenqi", inputs: { baseline: "120", current: "120", weight: "70", hours: "24", rrt: "no", uo6: "", uo12: "", uo24: "" }, expect: ["未确认（尿量未评估）", "不能判定为无 AKI"], ref: "肌酐按时间窗未达标准但尿量未提供时，不能把零期尿量当成阴性证据并显示「无 AKI」；应给出未确认并提示补尿量。旧实现显示「无 AKI」，修复后命中未确认串。" },
  { slug: "nephrology/jixingshensunshang-kdigo-fenqi", inputs: { baseline: "120", current: "120", weight: "70", hours: "24", rrt: "maintenance", uo6: "", uo12: "", uo24: "" }, expect: ["未确认（尿量未评估）", "肌酐未在本工具内分期"], ref: "既往维持性透析不属于本次 AKI 新启动 RRT，本工具也不计算其肌酐分期；不能显示「无 AKI」，应提示肌酐未评估/需专科结合既往基线。旧实现显示「无 AKI」，修复后命中未确认串。" },

{
  "slug": "nephrology/shenxiaoqiulvguolv-24h-jiganqingchu-ccr",
  "inputs": {"scr":"1e200","ucr":"1e200","vol":"1e200","height":"1e200","weight":"1e200","age":"40","sex":"m"},
  "expect": ["计算结果超出可表示范围或含无效值"],
  "ref": "第304批：1e200 输入本身有限但 BSA/清除率乘积溢出时，必须提示并退出，不得把 0 校正值误判为肾衰竭 G5。"
},
{ slug: "nephrology/jixingshensunshang-kdigo-fenqi", inputs: { baseline: "120", current: "120", weight: "70", hours: "24", rrt: "no", uo6: "420", uo12: "", uo24: "" }, expect: ["未确认（部分尿量时段未评估）", "12 小时", "不能判定为无 AKI"], ref: "只填 6 小时尿量且正常、12/24 小时空时，不得显示「无 AKI」；应标未确认并列出未评估时段。旧实现 uoAssessed=true 后直接走无 AKI 分支。" },
{
  "slug": "nephrology/peritoneal-equilibrium",
  "inputs": { "dialysateCr": "519", "plasmaCr": "800", "dialysateGlu": "25", "initialGlu": "75", "dpAlb": "0.03" },
  "expect": [ "0.6488", "低平均转运 (LA)" ],
  "ref": "D/P Cr=519/800=0.64875 靠近 0.65 界值：分型按未舍入值判低平均，显示须给 4 位小数 0.6488，不能四舍五入成 0.649/0.650 与分型看起来矛盾。"
},
{
  "slug": "nephrology/uacr",
  "inputs": { "albumin": "33.9", "ucr": "1" },
  "clicks": ["document.querySelector=function(sel){if(String(sel).indexOf('unit')>=0)return {value:'mmol',checked:true};return null;};document.getElementById('albumin').value='33.9';document.getElementById('ucr').value='1';calc();var st=window.__uacrState;var h=document.getElementById('result').textContent;var hr=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='UACR300 '+((st&&Math.abs(st.uacrMgG-300)<0.01&&st.grade.indexOf('A2')>=0&&hr.indexOf('不能据此确诊')>=0&&hr.indexOf('考虑ACEI/ARB治疗')<0)?'OK':'BAD');"],
  "expect": ["UACR300 OK"],
  "ref": "第745批：UACR=300 mg/g 按 KDIGO 30–300（含 300）归 A2；A2 文案不再直接判早期肾损伤/推荐 ACEI/ARB，改为说明单次异常需 3 个月内复查确认与临床个体化决策；标尺 A2 带 hiInc 与 calc 端点一致。"
},
{
  "slug": "nephrology/uacr",
  "inputs": { "albumin": "33.9", "ucr": "1" },
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/uacr.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('__tbScore')<0&&h.indexOf('window.__uacrState')>=0&&h.indexOf('hiInc')>=0&&h.indexOf('__uacrExportHist')>=0&&h.indexOf('性别差异')<0&&h.indexOf('历史记录（非当前评估）')>=0;document.getElementById('__tbProbe').textContent='UACR745 '+(ok?'OK':'BAD');"],
  "expect": ["UACR745 OK"],
  "ref": "第745批：UACR 页移除关键词通过与有效性趋势；历史改为语言无关语义键 __summary/__grade/__uacr 并兼容旧记录恢复；导出拆当前评估/历史；修正错误「性别差异阈值」引用。"
}

,
{
  "slug": "nephrology/proteinuria-24h",
  "inputs": { "protein24h": "4.2", "uVol": "1500" },
  "clicks": ["var st=window.__protState;var hr=document.getElementById('result').innerHTML;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/proteinuria-24h.html','utf8');var ok=st&&hr.indexOf('部分患者水肿可不明显')>=0&&h.indexOf('部分患者水肿可不明显')>=0&&h.indexOf('无水肿不能排除肾病综合征')>=0&&h.indexOf('性别差异')<0&&h.indexOf('有效性趋势')<0;document.getElementById('__tbProbe').textContent='PROT745 '+(ok?'OK':'BAD');"],
  "expect": ["PROT745 OK"],
  "ref": "第745批：肾病综合征口径统一为 KDIGO 2021 典型三联（肾病范围蛋白尿+低白蛋白血症+水肿），并明确部分患者水肿可不明显、无低白蛋白的大量蛋白尿不等同；移除关键词通过与有效性趋势，导出区分当前/历史。"
},
{
  "slug": "nephrology/shenxiaoqiulvguolv-24h-jiganqingchu-ccr",
  "inputs": { "scr": "120", "ucr": "8.8", "vol": "1500", "height": "170", "weight": "65", "age": "40", "sex": "m" },
  "clicks": ["var st=window.__ccrState;var hr=document.getElementById('res').innerHTML;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/shenxiaoqiulvguolv-24h-jiganqingchu-ccr.html','utf8');var ok=st&&h.indexOf('Math.abs(ccr-cg)/Math.abs(ccr)')>=0&&h.indexOf('Math.abs(ccrCorr-cg)/ccrCorr')<0&&h.indexOf('同为 mL/min')>=0&&h.indexOf('有效性趋势')<0&&h.indexOf('__tbScore')<0&&hr.indexOf('mL/min/1.73 m²')>=0;document.getElementById('__tbProbe').textContent='CCR745 '+(ok?'OK':'BAD');"],
  "expect": ["CCR745 OK"],
  "ref": "第745批：24h 肌酐清除率改为未校正实测 Ccr 与 CG（同为 mL/min）比较，BSA 校正值仅用于分期；差异>30% 不再直接判定留尿不全；移除关键词通过与有效性趋势，导出区分当前/历史。"
}

,
{
  "slug": "nephrology/urine-electrolyte",
  "inputs": { "uNa": "50", "uK": "40", "uCl": "100", "uVol": "1500", "sNa": "138", "sCr": "90", "uCr": "8" },
  "clicks": ["document.getElementById('sampleMode').value='spot';document.getElementById('akiStatus').value='aki_nodiu';calc();var st=window.__ueState;document.getElementById('__tbProbe').textContent='UE746a '+((st&&st.feNa<1&&st.feInterp.indexOf('线索')>=0&&st.feInterp.indexOf('确诊')>=0)?'OK':'BAD');"],
  "expect": ["UE746a OK"],
  "ref": "第746批：即时尿+同步血样且已确认 AKI 未用利尿剂时，FENa<1% 只称「可提供线索，不能单凭确诊」。"
},
{
  "slug": "nephrology/urine-electrolyte",
  "inputs": { "uNa": "50", "uK": "40", "uCl": "55", "uVol": "1500", "sNa": "138", "sCr": "90", "uCr": "8" },
  "clicks": ["document.getElementById('sampleMode').value='spot';document.getElementById('akiStatus').value='unknown';calc();var st=window.__ueState;document.getElementById('__tbProbe').textContent='UE746b '+((st&&st.feInterp.indexOf('不能据此判断')>=0&&st.uag>0&&st.uagInterp.indexOf('若同时存在代谢性酸中毒')>=0)?'OK':'BAD');"],
  "expect": ["UE746b OK"],
  "ref": "第746批：背景未知时不按 FENa 判肾前/肾性 AKI；UAG 正值仍限定代谢性酸中毒前提。"
},
{
  "slug": "nephrology/urine-electrolyte",
  "inputs": { "uNa": "150", "uK": "60", "uCl": "130", "uVol": "1500", "sNa": "136", "sCr": "90", "uCr": "7" },
  "clicks": ["document.getElementById('sampleMode').value='spot';document.getElementById('akiStatus').value='aki_diu';calc();var st=window.__ueState;document.getElementById('__tbProbe').textContent='UE746c '+((st&&st.feInterp.indexOf('利尿剂')>=0&&st.feInterp.indexOf('FEUN')>=0)?'OK':'BAD');"],
  "expect": ["UE746c OK"],
  "ref": "第746批：已确认 AKI 但使用利尿剂时 FENa 鉴别价值有限，提示可考虑 FEUN 并结合临床。"
},
{
  "slug": "nephrology/urine-electrolyte",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/urine-electrolyte.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('__tbScore')<0&&h.indexOf('sampleMode')>=0&&h.indexOf('akiStatus')>=0&&h.indexOf('__urine_electrolyteExportHist')>=0&&h.indexOf('window.__ueState')>=0&&h.indexOf('24h 排泄量仅适用于混匀')>=0;document.getElementById('__tbProbe').textContent='UE746d '+(ok?'OK':'BAD');"],
  "expect": ["UE746d OK"],
  "ref": "第746批：新增尿样类型与临床背景下拉、移除关键词通过与有效性趋势、导出拆当前/历史；静态结构断言。"
}

,
{
  "slug":"nephrology/nephrotic-syndrome",
  "clicks":["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/nephrotic-syndrome.html','utf8'); var bad=['Prednisone 60 mg','泼尼松60mg','1 mg/kg/d','1mg/kg/d','甲泼尼龙冲击','血浆置换(I型)','高危者(白蛋白<25g/L)抗凝',' prophylactic antibiotics when necessary']; var hits=bad.filter(function(b){return src.indexOf(b)>=0;}); document.getElementById('__tbProbe').textContent=hits.length?'NSBADLIST BAD:'+hits.join(','):'NSBADLIST OK';"],
  "expect":["NSBADLIST OK"]
},
{
  "slug":"nephrology/nephrotic-syndrome",
  "clicks":["document.getElementById('age').value='young';document.getElementById('lm').value='crescent';document.getElementById('em').value='foot_fusion';document.getElementById('onset').value='rapid'; document.getElementById('if').value='negative'; var o=document.getElementById('nsComplete'); if(o) o.checked=true; calc(); var h=document.getElementById('result').innerHTML; var bad=h.indexOf('肾新月体>50%')>=0||h.indexOf('新月体超过半数')>=0; var good=h.indexOf('新月体比例（是否 >50%）本页未采集')>=0; document.getElementById('__tbProbe').textContent=(!bad&&good)?'NSNEWC OK':'NSNEWC BAD:'+(bad?'50':'')+(good?'':'nomsg');"],
  "expect":["NSNEWC OK"]
},
{
  "slug":"nephrology/nephrotic-syndrome",
  "clicks":["document.getElementById('age').value='adult';document.getElementById('if').value='negative';document.getElementById('em').value='foot_fusion';document.getElementById('onset').value='rapid';document.getElementById('lm').value='normal';calc(); var h=document.getElementById('result').innerHTML; document.getElementById('__tbProbe').textContent=(h.indexOf('急进性起病是临床警示而非病理结论')>=0&&h.indexOf('>50%')<0)?'NSRPGN OK':'NSRPGN BAD';"],
  "expect":["NSRPGN OK"]
},
{
  "slug":"nephrology/nephrotic-syndrome",
  "clicks":["document.getElementById('age').value='adult';document.getElementById('lm').value='normal';document.getElementById('em').value='unknown';document.getElementById('onset').value='insidious'; document.getElementById('if').value='negative'; calc(); var h=document.getElementById('result').innerHTML; var n=(h.match(/不是本例的观察结果/g)||[]).length; document.getElementById('__tbProbe').textContent=n>=1?'NSOBS OK':'NSOBS BAD:'+n;"],
  "expect":["NSOBS OK"]
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {"hgb":"85","targetHgb":"110","weight":"65","dialysis":"hd","ferritin":"500","tsat":"30"},
  "expect": ["符合 KDIGO 2026 血透人群启动铁治疗的讨论条件","铁蛋白 ≤500 μg/L 且 TSAT ≤30%","本页不提供固定剂量"],
  "ref": "第749批：血透铁治疗按 KDIGO 2026 联合条件 ferritin ≤500 且 TSAT ≤30（含边界）判定，不再用 TSAT<20 或铁蛋白<200 单项判缺铁，也不给固定静脉铁剂量。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {"hgb":"95","targetHgb":"110","weight":"65","dialysis":"hd","ferritin":"501","tsat":"30"},
  "expect": ["未同时满足血透人群铁治疗讨论条件","不等于无需处理","Practice Point 2.2"],
  "ref": "第749批：未同时满足联合条件时不简单判为无须处理，并注明治疗中铁蛋白>700 或 TSAT≥40 可暂不常规补铁。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {"hgb":"90","targetHgb":"110","weight":"65","dialysis":"pd","ferritin":"90","tsat":"39"},
  "expect": ["符合 KDIGO 2026 腹透/非透析人群启动铁治疗的讨论条件","口服或静脉铁按偏好、耐受"],
  "ref": "第749批：腹透/非透析按 KDIGO 2026 2.3 两组联合条件（<100且<40%，或100–<300且<25%）判断，不套用血透阈值。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {"hgb":"95","targetHgb":"115","weight":"65","dialysis":"nondialysis","ferritin":"150","tsat":"26"},
  "expect": ["未同时满足腹透/非透析人群铁治疗讨论条件"],
  "ref": "第749批：非透析 ferritin=150 但 TSAT=26%（不满足<25%）不算符合联合条件。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {"hgb":"85","targetHgb":"110","weight":"65","dialysis":"pd","ferritin":"90","tsat":"35"},
  "expect": ["ESA 剂量：本页不提供","本页不提供剂量","ESA 参考（教育性，非处方）","成人 ESA 维持目标 Hb <115 g/L"],
  "ref": "第749批：停止以体重与透析方式生成 ESA 单次/周剂量与增减量指令；仅保留 KDIGO 2026 启动与 <115 g/L 目标参考。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/renal-anemia-epo.html','utf8');var bad=['50*weight','30*weight','40*weight','25*weight','20*weight','减量25%','增加剂量50%','每次100mg','total 500–1000 mg','总量500-1000mg','100-120（不超过130）','<500一般不需静脉铁','<20%需补铁','value=\"120\"'];var hits=bad.filter(function(x){return h.indexOf(x)>=0;});var ok=hits.length===0&&h.indexOf('铁蛋白 ≤500 μg/L 且 TSAT ≤30%')>=0&&h.indexOf('window.__raState')>=0&&h.indexOf('renal-anemia-history.csv')>=0&&h.indexOf('KDIGO 2026')>=0;document.getElementById('__tbProbe').textContent='RA749 '+(ok?'OK':'BAD '+hits.join(','));"],
  "expect": ["RA749 OK"],
  "ref": "第749批：静态断言移除全部按体重剂量公式/固定调整比例/固定静脉铁剂量/旧 KDIGO 目标与铁阈值表，更新为 KDIGO 2026 口径并拆分当前/历史导出。"
},
{
  "slug": "nephrology/renal-anemia-epo",
  "inputs": {"hgb":"85","targetHgb":"110","weight":"65","dialysis":"hd","ferritin":"0","tsat":"25"},
  "expect": ["零值建议复核检验报告"],
  "ref": "第749批：铁蛋白为 0 时仍附零值复核提示（保留 RAZERO 语义，联合条件判定不吞掉 zeroNote）。"
},
{
  "slug":"nephrology/renal-biopsy",
  "clicks":["document.getElementById('lmGlomerular').value='normal';document.getElementById('lmTubulointerstitial').value='normal';document.getElementById('ifPattern').value='negative';ifPatternChanged();document.getElementById('emFinding').value='unknown';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='RB750a '+((h.indexOf('电镜未检测：下文提及的电镜所见仅为典型描述，不是本例的观察结果')>=0&&h.indexOf('电镜未检测：足突融合为典型特征，但本例未观察到')>=0&&h.indexOf('EM足突广泛融合')<0)?'OK':'BAD');"],
  "expect":["RB750a OK"],
  "ref":"第750批：电镜未检测时 MCD 不再声称足突融合已观察到，顶部提示电镜所见仅为典型描述。"
},
{
  "slug":"nephrology/renal-biopsy",
  "clicks":["document.getElementById('lmGlomerular').value='crescent';document.getElementById('lmTubulointerstitial').value='normal';document.getElementById('ifPattern').value='linear';ifPatternChanged();document.getElementById('ifLocation').value='capillary';document.getElementById('emFinding').value='unknown';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='RB750b '+((h.indexOf('新月体比例（如是否 >50%）本页未采集')>=0&&h.indexOf('不能写成已阳性')>=0&&h.indexOf('新月体>50%')<0&&h.indexOf('血浆置换')<0)?'OK':'BAD');"],
  "expect":["RB750b OK"],
  "ref":"第750批：新月体线性免疫荧光分支不再断言新月体>50%或抗GBM抗体阳性，不给血浆置换等处方，改待确认与专科评估。"
},
{
  "slug":"nephrology/renal-biopsy",
  "clicks":["document.getElementById('lmGlomerular').value='focal_segmental';document.getElementById('lmTubulointerstitial').value='normal';document.getElementById('ifPattern').value='full_house';ifPatternChanged();document.getElementById('ifLocation').value='capillary';document.getElementById('emFinding').value='unknown';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='RB750c '+((h.indexOf('狼疮性肾炎 III型')<0&&h.indexOf('狼疮性肾炎 IV型')<0&&h.indexOf('不能仅凭光镜选项直接给出 II–V 型')>=0&&h.indexOf('受累肾小球比例')>=0)?'OK':'BAD');"],
  "expect":["RB750c OK"],
  "ref":"第750批：满堂亮不再按光镜节段性/弥漫增生直接映射狼疮 III/IV 型，说明需肾小球总数、受累比例、活动/慢性病变才能分类。"
},
{
  "slug":"nephrology/renal-biopsy",
  "clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/renal-biopsy.html','utf8');var bad=['新月体>50%，','抗GBM抗体阳性。','ANCA阳性。急症','需血浆置换+免疫抑制','狼疮性肾炎 III型(局灶增生型)','狼疮性肾炎 IV型(弥漫增生型)','EM足突广泛融合'];var hits=bad.filter(function(x){return h.indexOf(x)>=0;});document.getElementById('__tbProbe').textContent='RB750d '+(hits.length?'BAD:'+hits.join(','):'OK');"],
  "expect":["RB750d OK"],
  "ref":"第750批：静态移除将未采集比例/抗体写成事实、狼疮自动 III/IV 型与固定处方文本。"
},
{
  "slug":"nephrology/renal-biopsy",
  "clicks":["document.getElementById('lmGlomerular').value='focal_segmental';document.getElementById('lmTubulointerstitial').value='normal';document.getElementById('ifPattern').value='negative';ifPatternChanged();document.getElementById('emFinding').value='unknown';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='RB750e '+((h.indexOf('电镜未检测或未见足突融合：足突融合为典型所见，但本例未观察到')>=0)?'OK':'BAD');"],
  "expect":["RB750e OK"],
  "ref":"第750批：FSGS 电镜未知时不无条件声称 EM 足突融合已见。"
},
{
  "slug":"nephrology/ckd-staging",
  "inputs":{"egfr":"45","uacr":"300"},
  "clicks":["var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CKD751a '+((h.indexOf('A2')>=0&&h.indexOf('A2 中度升高')>=0&&h.indexOf('A3 重度升高')<0)?'OK':'BAD');"],
  "expect":["CKD751a OK"],
  "ref":"第751批：UACR=300 mg/g 按 KDIGO 2024 归 A2（30–300 含 300），主分期与参考区间标尺一致，不再同时出现 A3。"
},
{
  "slug":"nephrology/ckd-staging",
  "inputs":{"egfr":"45","uacr":"300.1"},
  "expect":["A3 重度升高"],
  "ref":"第751批：UACR>300 才归 A3。"
},
{
  "slug":"nephrology/ckd-staging",
  "inputs":{"egfr":"45","uacr":"299.9"},
  "expect":["A2 中度升高"],
  "ref":"第751批：UACR<300 归 A2。"
},
{
  "slug":"nephrology/urine-osmolality",
  "inputs":{"uOsm":"150","sOsm":"295","uVol":"60","scenario":"random"},
  "expect":["是否需要禁水-加压素试验，应由肾内科或内分泌科","请勿自行禁水或使用加压素/ADH 类药物"],
  "ref":"第751批：低尿渗动态结果只建议专科评估是否需要试验并明确不可自行禁水/用药。"
},
{
  "slug":"nephrology/urine-osmolality",
  "clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/urine-osmolality.html','utf8');var d=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['nephrology/urine-osmolality'];var body=d.examples[1].body;var ok=h.indexOf('查禁水试验')<0&&h.indexOf('治疗禁水后尿渗不升')<0&&h.indexOf('请勿自行禁水或使用加压素/ADH 类药物')>=0&&h.indexOf('须在医疗人员监测下进行')>=0&&body.indexOf('请勿自行禁水')>=0&&body.indexOf('肾内科/内分泌科')>=0;document.getElementById('__tbProbe').textContent='UOS751 '+((ok)?'OK':'BAD');"],
  "expect":["UOS751 OK"],
  "ref":"第751批：静态低渗示例与 deep-dive 正文同步改为专科评估+医疗监测+不自行禁水/用药（内容源 content_deepdive.json 已改）。"
},
{
  "slug":"nephrology/ca-p-product",
  "clicks":["var sv=function(id,v){document.getElementById(id).value=v;};sv('calcium','2.1');sv('phosphorus','1.9');sv('albumin','35');sv('ckdStage','g4');sv('pth','250');sv('pthULN','65');calc();var t=document.getElementById('result').innerHTML;var bad=['充分透析','低钙透析液','碳酸镧','骨化三醇','活性维生素D（骨化三醇'].filter(function(x){return t.indexOf(x)>=0});var ok=t.indexOf('管理讨论要点（教育性，非处方）')>=0&&t.indexOf('血磷高于参考范围')>=0&&bad.length===0;document.getElementById('__tbProbe').textContent='CP752a '+(ok?'OK':'BAD '+bad.join(','));"],
  "expect":["CP752a OK"],
  "ref":"第752批：G4 非透析高磷结果不得出现透析措施或具体药物处方，只给专科评估的管理讨论要点。"
},
{
  "slug":"nephrology/ca-p-product",
  "clicks":["var sv=function(id,v){document.getElementById(id).value=v;};sv('calcium','2.2');sv('phosphorus','1.8');sv('albumin','40');sv('ckdStage','g5');sv('pth','250');sv('pthULN','65');calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('非透析 CKD G3a–G5 的 iPTH 最优水平未知')>=0&&t.indexOf('不建议设统一目标')>=0&&t.indexOf('单次值不等于继发性甲旁亢')>=0&&t.indexOf('150-675')<0&&t.indexOf('2–9×')<0;document.getElementById('__tbProbe').textContent='CP752b '+(ok?'OK':'BAD');"],
  "expect":["CP752b OK"],
  "ref":"第752批：G5 非透析 iPTH 不套用 150–675 或 2–9 倍目标，改为最优水平未知+不设统一目标+不凭单次值确诊。"
},
{
  "slug":"nephrology/ca-p-product",
  "clicks":["var sv=function(id,v){document.getElementById(id).value=v;};sv('calcium','2.2');sv('phosphorus','1.8');sv('albumin','40');sv('ckdStage','dialysis');sv('pth','300');sv('pthULN','');calc();var t1=document.getElementById('result').innerHTML;var ok1=t1.indexOf('未提供实验室参考上限')>=0&&t1.indexOf('150-675')<0;sv('pthULN','75');calc();var t2=document.getElementById('result').innerHTML;var ok2=t2.indexOf('150–675')>=0&&t2.indexOf('2–9×实验室参考上限')>=0;document.getElementById('__tbProbe').textContent='CP752c '+((ok1&&ok2)?'OK':'BAD '+ok1+'/'+ok2);"],
  "expect":["CP752c OK"],
  "ref":"第752批：透析 iPTH 的 2–9 倍必须基于用户提供的实验室参考上限换算；未提供时不输出固定 150–675。"
},
{
  "slug":"nephrology/ca-p-product",
  "clicks":["var sv=function(id,v){document.getElementById(id).value=v;};sv('calcium','2.2');sv('phosphorus','1.0');sv('albumin','40');sv('ckdStage','g3');sv('pth','');sv('pthULN','');calc();var t=document.getElementById('result').innerHTML;var bad=['在目标范围内','血管钙化风险较低','需积极降磷治疗','显著升高'].filter(function(x){return t.indexOf(x)>=0});var ok=t.indexOf('钙磷乘积（仅数学计算）')>=0&&t.indexOf('不是 KDIGO 达标目标或风险分级')>=0&&bad.length===0;document.getElementById('__tbProbe').textContent='CP752d '+(ok?'OK':'BAD '+bad.join(','));"],
  "expect":["CP752d OK"],
  "ref":"第752批：Ca×P 数值不再输出达标/血管钙化低风险/积极降磷结论，只显示数学分区并说明 KDIGO 不推荐用乘积指导实践。"
},
{
  "slug":"nephrology/ca-p-product",
  "clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/ca-p-product.html','utf8');var bad=['2-9倍正常上限','G5/透析','目标值<55','目标值&lt;55','需积极降磷治疗','透析患者 Ca×P&lt;55','血管钙化风险较低','充分透析（增加透析频率或时间）'].filter(function(x){return h.indexOf(x)>=0});var ok=h.indexOf('非透析 CKD G3a–G5')>=0&&h.indexOf('透析 CKD G5D')>=0&&h.indexOf('KDIGO 2017 不建议用 Ca×P 指导临床决策')>=0&&h.indexOf('pthULN')>=0&&bad.length===0;document.getElementById('__tbProbe').textContent='CP752e '+(ok?'OK':'BAD '+bad.join(','));"],
  "expect":["CP752e OK"],
  "ref":"第752批：静态表分列非透析与透析、不再把 Ca×P<4.4 标为 KDIGO 目标；深解/提示/旧药物透析处方清除并新增 PTH 参考上限输入。"
},
{
  "slug":"nephrology/manager-1",
  "clicks":["var a=calcEGFRCrCys(1.2,1.2,60,false);var b=calcEGFRCys(1.2,60,false);var c=calcEGFRCrCys(1.2,1.2,60,true);var ok=Math.abs(a-66.6108)<0.01&&Math.abs(b-61.0327)<0.01&&Math.abs(c-55.9495)<0.05;document.getElementById('__tbProbe').textContent='CKD816F '+(ok?'OK':'BAD '+a.toFixed(3)+'/'+b.toFixed(3)+'/'+c.toFixed(3));"],
  "expect":["CKD816F OK"],
  "ref":"第815批：按 NIDDK CKD-EPI 2021 常数复算：男60岁 Scr1.2/Cys1.2 联合 66.61、单胱抑素 61.03；女性联合约 64.15。旧 -0.601/0.932/0.996/-1.312 必红。"
},{
  "slug":"nephrology/manager-1",
  "inputs":{"patientAge":"60","patientSex":"male","scr":"120","scys":"1.2","acr":"30","acrUnit":"mgg"},
  "clicks":["var __o=globalThis.TBKit||{};__o.util=__o.util||{};__o.util.isEn=function(){return true;};__o.chart=__o.chart||{bar:function(){},line:function(){}};__o.matrix=__o.matrix||{table:function(){}};__o.history=__o.history||{record:function(){},mount:function(){},list:function(){return[]}};__o.util.exportTable=__o.util.exportTable||function(){};globalThis.TBKit=__o;calculate();document.getElementById('__tbProbe').textContent='CKD816EN done';"],
  "expect":["CKD assessment result","Formula: CKD-EPI 2021 (creatinine + cystatin C)","CGA classification","Follow-up recommendations","CKD816EN done"],
  "ref":"第815批：英文态动态结果（标题/公式/分期/建议）随语言切换使用英文。"
},{
  "slug":"nephrology/manager-1",
  "inputs":{"patientAge":"60","patientSex":"male","scr":"800","acr":"30","acrUnit":"mgg"},
  "clicks":["var __o=globalThis.TBKit||{};__o.util=__o.util||{};__o.util.isEn=function(){return false;};__o.chart=__o.chart||{bar:function(){},line:function(){}};__o.matrix=__o.matrix||{table:function(){}};__o.history=__o.history||{record:function(){},mount:function(){},list:function(){return[]}};__o.util.exportTable=__o.util.exportTable||function(){};globalThis.TBKit=__o;calculate();document.getElementById('__tbProbe').textContent='CKD816G5 done';"],
  "expect":["单次估算值不能决定是否启动透析","本工具不自动要求启动","肾内科专科综合评估","CKD816G5 done"],
  "ref":"第815批：G5 不再凭单次数值直接要求启动透析或假定高钾酸中毒，改为尽快肾科综合评估与共享决策。"}
,{ slug:"nephrology/hematuria-source", inputs:{"rbcCount":"50","dysmorphic":"80","g1":"8","protein":"1.2"}, expect:["伴随表现未确认已核对","暂不输出来源倾向"], ref:"第834批：未确认伴随表现已核对时不出倾向、不出确定来源诊断；自定义评分未验证。" }
,{ slug:"nephrology/hematuria-source", inputs:{"rbcCount":"50","dysmorphic":"80","g1":"8","protein":"1.2","featuresAssessed":"assessed"}, expect:["倾向提示：肾小球来源相关特征较多（自定义未验证评分）","自定义未验证条目分：肾小球相关","不能用于确诊肾小球源性血尿"], ref:"第834批：已核对后仅给自定义未验证倾向提示，无确诊/固定检查或治疗建议。" }
,{ slug:"nephrology/hematuria-source", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/hematuria-source.html','utf8');var bad=['高度提示肾小球源性血尿','高度警惕泌尿系肿瘤','常见于IgA肾病','必要时肾穿刺活检','建议肾内科就诊','需排查：泌尿系感染','糖皮质激素'].filter(function(x){return h.indexOf(x)>=0;});var ok=bad.length===0&&h.indexOf('无痛性肉眼血尿需专科评估')>=0;document.getElementById('__tbProbe').textContent='HEM834 '+((ok)?'OK':'BAD '+bad.join('|'));"], expect:["HEM834 OK"], ref:"第834批：删除确定性肾小球/非肾小球来源分类与固定检查治疗建议。" }
];
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "nephrology/ca-p-product",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/ca-p-product.html','utf8');var a=h.indexOf(\"out[e.id]=(v==null?'':String(v));\")>=0;var b=h.indexOf('if(Object.prototype.hasOwnProperty.call(rec,e0.id)) continue;')>=0;document.getElementById('__tbProbe').textContent='CAPSNAP '+((a&&b)?'OK':'BAD a='+a+' b='+b);"],
    expect: ["CAPSNAP OK"],
    ref: "复核失败：历史快照丢弃空字段，回放清空 PTH 后仍保留当前 0/旧值。现快照保存全部输入（含空串），回放先清空记录中不存在的控件，再逐字段恢复。" },
{ slug:"nephrology/urine-osmolality", clicks:["document.getElementById('uVol').value='';var __oq=document.querySelectorAll;document.querySelectorAll=function(){return [document.getElementById('uOsm'),document.getElementById('sOsm'),document.getElementById('uVol'),document.getElementById('scenario')];};var sn=__urine_osmolalitySnap();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='UOSNAP '+((sn.__uoVer===2&&sn.uVol==='')?'OK':'BAD '+JSON.stringify(sn));"], expect:["UOSNAP OK"], ref:"第517批：历史快照保存空尿量并带 __uoVer:2，回放不会沿用当前尿量计算清除率。" }

,{ slug:"nephrology/urine-osmolality", inputs:{uOsm:"150",sOsm:"295",uVol:"60",scenario:"random"}, expect:["明显低渗（单次结果）","单次随机尿不能区分"], ref:"第517批：随机尿 150 不再直接称严重浓缩功能障碍/无法浓缩尿液，限定为单次稀释样本并需临床评估。" }

  ,{
    slug: "nephrology/dialysis-ktv",
    inputs: { preBUN: "25", postBUN: "8", duration: "5", frequency: "3", weightLoss: "2", postWeight: "65" },
    clicks: ["calc();"],
    expect: ["仅适用于单次透析 60–600 分钟"],
    ref: "第812批：极短时长不再输出负 eKt/V 或充分性判断，明确 60–600 分钟适用边界。"
  },{
    slug: "nephrology/dialysis-ktv",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/nephrology/dialysis-ktv.html','utf8');var ok=h.indexOf('toolbox:langchange')>=0&&h.indexOf('targetKtV=freq===3?1.2:null')>=0&&h.indexOf('eKtV<0')>=0;document.getElementById('__tbProbe').textContent='KTV812 '+((ok)?'OK':'BAD');"],
    expect: ["KTV812 OK"],
    ref: "第812批：监听语言切换保留输入重绘；非3次不设固定阈值；eKt/V 负值拦截。"
  }

];
  const __allCases = CASES.concat(__legacyCases);
  const cases = only.length ? __allCases.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases;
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

  console.log("==== nephrology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

