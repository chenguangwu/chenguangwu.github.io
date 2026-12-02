#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
globalThis.__tbFs = fs;
const CASES = [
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
    "钙磷乘积 9.54 mmol²/L² → 落在 显著升高"
  ],
  "ref": "校正血钙 = 5.2 + 0.02×(40−35) = 5.30 mmol/L；Ca×P = 5.30 × 1.8 = 9.54 mmol²/L² ⇒ 落在「显著升高」带（≥5.5）"
},
{
  "slug": "nephrology/calc-1",
  "inputs": {
    "scrValue": "150",
    "age": "66",
    "sex": "female"
  },
  "expect": [
    "eGFR： 32.9 mL/min/1.73m² CKD 分期： G3b（中-重度下降）"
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
  "ref": "Ccr=(10000×1.04)/100=104.2 mL/min（BSA 1.73 无需校正）；参考区间定位：落在「正常」带（80–120 mL/min）"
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
    "透析充分（理想）"
  ],
  "ref": "spKt/V = -ln(8/38 - 0.008×4) + (4-3.5×0.2105)×2/65 ≈ 1.82 ≥ 目标1.2+0.2=1.4（freq 默认3次/周）→ 透析充分（理想）。原用例 expect 为派生公式片段「(4-3.5×0.2105)×2/65」，偏弱，改为充分性结论强串；默认参数算得不同 spKt/V，与「透析充分（理想）」零交集。S3 标尺 refBar(#ktvRefBar) 已加（bands: 不足/临界/达标/理想，max2.5）。"
},
{
  "slug": "nephrology/diuretic-conversion",
  "inputs": {
    "fromDose": "60"
  },
  "expect": [
    "60.0mg"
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
    "uacrMmol": "5.1",
    "concVal": "30",
    "h24Val": "40"
  },
  "expect": [ "参考区间定位 68.0" ],
  "ref": "UACR 68 mg/g 落在微量白蛋白尿带（30–300 mg/g）；参考区间定位文本随 uacrVal 联动"
},
{
  "slug": "nephrology/nephrotic-syndrome",
  "inputs": {
    "age": "young", "onset": "insidious", "lm": "normal", "if": "negative", "em": "foot_fusion"
  },
  "expect": [
    "但成人起效慢(需8-16周)"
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
    "短时多次交换(每次留腹1-2h)"
  ],
  "ref": "auto-restore"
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
  "clicks": ["document.getElementById('uacrVal').value='';calc();document.getElementById('result').textContent='PARTIAL:'+document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ').trim();"],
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
  "expect": ["透析不充分", "目标spKt/V：1.8"],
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
  "expect": ["白蛋白未填写：校正钙按测得钙"],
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

  console.log("==== nephrology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
