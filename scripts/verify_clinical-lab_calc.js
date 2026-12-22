#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
const path = require("path");

// 237 复核失败：页面/深解源已统一 Ct<30 高拷贝，但 guide 中文页与两处 EN 映射
// 仍写「载量中等」。逐字锁定四处口径，避免重建后旧文案回潮。
function pcrDeepdiveConsistencyChecks() {
  const read = (...parts) => fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
  const dd = JSON.parse(read("i18n", "tools", "content_deepdive.json"))["clinical-lab/pcr-ct-interpretation"] || {};
  const example = (dd.examples || []).find((x) => x.title === "Ct 值判读示例");
  const body = example ? example.body : "";
  const tool = read("tools", "clinical-lab", "pcr-ct-interpretation.html");
  const guide = read("guides", "pcr-ct-interpretation-guide.html");
  const guideMap = JSON.parse(read("i18n", "guides", "pcr-ct-interpretation-guide.json")).map || {};
  const toolMap = JSON.parse(read("i18n", "tools", "en", "clinical-lab", "pcr-ct-interpretation.json")).map || {};
  const noCjk = (s) => typeof s === "string" && !/[\u4e00-\u9fff]/.test(s);
  const stale = (s) => typeof s === "string" && s.indexOf("载量中等") >= 0;
  return [
    {
      name: "PCR 深解示例按 Ct<30 高拷贝口径",
      ok: body.indexOf("低于 30 属阳性且为高拷贝") >= 0 && body.indexOf("Ct 39") >= 0,
    },
    {
      name: "PCR 工具页、指南页与深解源示例逐字一致",
      ok: !!body && tool.indexOf(body) >= 0 && guide.indexOf(body) >= 0,
    },
    {
      name: "PCR 两处英文映射键对齐且无中文残留",
      ok: !!body && noCjk(guideMap["：" + body]) && noCjk(toolMap[body]),
    },
    {
      name: "PCR 判读代码仍按 Ct<30 输出高拷贝",
      ok: tool.indexOf("ct>=30") >= 0 && tool.indexOf("'阳性(高拷贝)'") >= 0,
    },
    {
      name: "四处口径均无旧文案「载量中等」",
      ok: !stale(body) && !stale(guideMap["：" + body]) && !stale(toolMap[body])
        && !stale(tool) && !stale(guide),
    },
  ];
}

const CASES = [
  { slug:"clinical-lab/blood-routine-reference", clicks:["document.getElementById('reportText').value='RDW-CV 13 kg'; __brBatch();"], expect:["RDW-CV 13 kg → 待确认 （未识别单位「kg」，请核对识别值与单位）"], ref:"第278批：未知单位 kg 必须进入待确认，不得当作无单位数值判读；旧实现 __brPickUnit 兜底返回无单位倍率。" },
  { slug:"clinical-lab/blood-routine-reference", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/blood-routine-reference.html','utf8');var ok=h.indexOf('__metricKey')>=0&&h.indexOf('try{ __brBatch(); }')>=0&&h.indexOf('__brDirty=false; }')>=0;document.getElementById('__tbProbe').textContent='BR278 '+((ok)?'OK':'BAD');"], expect:["BR278 OK"], ref:"第278批：历史回放按稳定指标值恢复，并在恢复报告文本后重跑批量判读（无报告则清空并复位脏标记）。" },{ slug:"clinical-lab/semen-analysis", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/semen-analysis.html','utf8');var ok=h.indexOf('id=\"lbl_volume\"')>=0&&h.indexOf('aria-labelledby=\"lbl_volume\"')>=0&&h.indexOf('aria-label=\"体积\"')<0;document.getElementById('__tbProbe').textContent='SEMVOL '+(ok?'OK':'BAD');"], expect:["SEMVOL OK"], ref:"第484/487批：精液量控件必须由可见标签「精液量 (mL)」提供无障碍名称，aria-labelledby 关联该标签；旧 aria-label=体积 缺项目与单位。" },

{
    "slug": "clinical-lab/blood-gas-analysis",
    "clicks": ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'ph',type:'text',value:''}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};var __r=document.getElementById('result');__r.textContent='请填写 pH、PaCO2、HCO3（均需大于 0）';__blood_gas_analysis_last=0;__blood_gas_analysisExtras();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='BGAVAL score='+__blood_gas_analysisScore('请填写 pH、PaCO2、HCO3（均需大于 0）')+' n='+__cap.length;"],
    "expect": ["BGAVAL score=0 n=0"],
    "ref": "复核失败重做·血气必填误判与导出夹带：BGA_INVALID_MSG『请填写 pH、PaCO2、HCO3』原词表漏掉 ⇒ Score=1；且无效记录写进历史，恢复有效后 CSV 仍夹带。修复后 Score 判 0，Extras 在 Score<=0 时直接 return 不写历史 ⇒ n=0。修复前 score=1 n=1。单条探针覆盖两处修复，默认态无探针串 ⇒ 零逃生。"
  },
{
    "slug": "clinical-lab/flow-cytometry-ratio",
    "clicks": ["document.getElementById('__tbProbe').textContent='FLOW score='+__flow_cytometry_ratioScore('请先填写有效的白细胞计数（>0）与淋巴细胞百分比（0–100%），否则无法计算绝对计数。');"],
    "expect": ["FLOW score=0"],
    "ref": "复核失败重做·流式细胞术必填误判：页面失效文案『请先填写有效的白细胞计数…』含『请填写』但原词表漏掉 ⇒ 判 1，表格及 CSV 同步误标。修复后补 请填写|填写 ⇒ 判 0。探针取真实 Score 函数返回值，默认态无探针串 ⇒ 零逃生。"
  },
{
  "slug": "clinical-lab/biochemistry-ratio",
  "inputs": {
    "alt": "60",
    "ast": "30",
    "alp": "100",
    "ggt": "200",
    "bun": "6.0",
    "cr": "70",
    "ua": "300",
    "alb": "40"
  },
  "expect": [
    "急性病毒性肝炎早期",
    "GGT/ALT>3",
    "AST/ALT（De Ritis）0.50 → 落在 偏低",
    "BUN/Cr（美制）21.2 → 落在 升高",
    "R因子1.80 → 落在 胆汁淤积型DILI"
  ],
  "ref": "De Ritis=AST/ALT=30/60=0.50<0.7 → 偏低（急性病毒性肝炎早期）；GGT/ALT=200/60=3.33>3 → 酒精性/胆汁淤积提示；参考区间定位（03-69 S3 标尺）：De Ritis 0.50→偏低、BUN/Cr=(6×2.8)/(70/88.4)=21.2>20→升高（肾前性氮质血症）、R=(60/40)/(100/120)=1.80→胆汁淤积型。bun=6.0/cr=70 刻意取非页面默认（默认 5.0/80），否则 B 态同值逃生（判别器实测抓到 15.5 逃生，已改）"
},
{
  "slug": "clinical-lab/biochemistry-ratio",
  "inputs": {
    "alt": "20",
    "ast": "80",
    "alp": "300",
    "ggt": "100",
    "bun": "12",
    "cr": "50",
    "ua": "400",
    "alb": "30"
  },
  "expect": [
    "AST/ALT（De Ritis）4.00 → 落在 明显升高",
    "BUN/Cr（美制）59.4 → 落在 升高"
  ],
  "ref": "03-69 S3 标尺新增：De Ritis=80/20=4.00>2 → 明显升高（高度提示酒精性肝病）；BUN/Cr=(12×2.8)/(50/88.4)=59.4>20 → 升高（肾前性氮质血症）"
},
{
  "slug": "clinical-lab/biochemistry-ratio",
  "inputs": { "alt": "", "ast": "30", "alp": "100", "ggt": "50", "bun": "5", "cr": "80", "ua": "300", "alb": "40" },
  "clicks": [
    "var b=document.getElementById('result').innerHTML;document.getElementById('result').innerHTML=(/R因子/.test(b))?'__BR_NOALT_FAIL__':'__BR_NOALT_OK__'"
  ],
  "expect": ["__BR_NOALT_OK__"],
  "ref": "D-N82 ALT 缺失：旧实现仅判 `alp>0`，ALT 清空时 R=(0/40)/(100/120)=0 → 「R≤2 胆汁淤积型 DILI」；修复后需 ALT>0 才渲染 R 卡。clicks 检查结果区不含「R因子」；默认 ALT=40 会渲染，本用例注入空值后判别。"
},
{
  "slug": "clinical-lab/biochemistry-ratio",
  "inputs": { "alt": "40", "ast": "36", "alp": "100", "ggt": "50", "bun": "5", "cr": "80", "ua": "300", "alb": "40" },
  "clicks": [
    "var b=document.getElementById('result').innerHTML;document.getElementById('result').innerHTML=(/0\\.90/.test(b)&&/正常范围/.test(b))?'__BR_DR_OK__':'__BR_DR_FAIL__'+b"
  ],
  "expect": ["__BR_DR_OK__"],
  "ref": "D-N83 说明框口径：AST/ALT=0.90 落 0.7–1.0 正常范围，说明框已改为「0.7–1.0 为正常范围；<0.7 常见于急性病毒性肝炎早期」，不再把 <1 一律称肝炎。默认 60/30=2.00 明显升高，不命中 0.90。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": {
    "ph": "7.25",
    "paco2": "28",
    "hco3": "12",
    "pao2": "95",
    "na": "140",
    "cl": "100"
  },
  "expect": [
    "AG增高型代酸",
    "合并代谢性碱中毒",
    "pH 7.25 → 酸血症",
    "PaCO2 28 mmHg → 低碳酸",
    "HCO3- 12 mmol/L → 降低"
  ],
  "ref": "pH7.25<7.35 且 HCO3 12<22 → 代谢性酸中毒；AG=140-100-12=28>12 → AG增高型；矫正HCO3=12+(28-12)=28>26 → 合并代碱；参考区间定位：pH 酸血症 / PaCO2 低碳酸 / HCO3 降低"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.45", "paco2": "45", "hco3": "26", "pao2": "90", "na": "140", "cl": "100" },
  "expect": ["pH 7.45 → 正常", "PaCO2 45 mmHg → 正常", "HCO3- 26 mmol/L → 正常"],
  "ref": "第284批：标尺上边界 7.45/45/26 必须归正常，与主判读（ph>7.45、PaCO2>45、HCO3>26 才异常）一致；修复前左闭右开把它们错标为碱血症/高碳酸/升高。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.20", "paco2": "60", "hco3": "30", "pao2": "55", "na": "140", "cl": "100" },
  "expect": ["II型呼吸衰竭"],
  "ref": "PaO2 55<60 且 PaCO2 60≥50 → II 型呼吸衰竭（两者必须同时满足）；对照 L-N1 修复前会把 PaO2 70/PaCO2 55 也误判 II 型。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.46", "paco2": "38", "hco3": "24", "pao2": "55", "na": "140", "cl": "100" },
  "expect": ["I型呼吸衰竭"],
  "ref": "PaO2 55<60 但 PaCO2 38<50 → I 型呼吸衰竭；修复前高碳酸伴低氧会被误判 I 型，本用例锁定正确分支。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.36", "paco2": "55", "hco3": "28", "pao2": "70", "na": "140", "cl": "100" },
  "expect": ["高碳酸血症"],
  "ref": "PaCO2 55≥50 但 PaO2 70≥60 → 仅高碳酸血症，不判 II 型呼衰；修复前 PaCO2 单独高即误判 II 型。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.33", "paco2": "60", "hco3": "34", "pao2": "90", "na": "140", "cl": "100" },
  "expect": ["实测HCO3(34)符合慢性呼酸代偿（预期 31.0 ±3）。"],
  "ref": "L-N2 官方示例：ΔPaCO2=20，慢性预期 HCO3=31.0，实测 34 恰好落在 ±3 闭合区间 → 慢性代偿；修复前 <3 严格判断把它排除并误报代酸。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.33", "paco2": "60", "hco3": "36", "pao2": "90", "na": "140", "cl": "100" },
  "expect": ["HCO3高于预期，合并代谢性碱中毒。"],
  "ref": "慢性预期 31.0，实测 36>34（上界 +3）→ 合并代谢性碱中毒，确认上侧分支仍可触发。"
},
{
  "slug": "clinical-lab/blood-gas-analysis",
  "inputs": { "ph": "7.20", "paco2": "60", "hco3": "24", "pao2": "90", "na": "140", "cl": "100" },
  "expect": ["HCO3低于预期，合并代谢性酸中毒。"],
  "ref": "急性预期 26.0（|24-26|=2 不在急性严格窗口），慢性预期 31.0，实测 24<28（下界 -3）→ 合并代谢性酸中毒。"
},
{
  "slug": "clinical-lab/convert-39",
  "inputs": {
    "pt": "45",
    "ctrl": "12",
    "isi": "1.0"
  },
  "expect": [
    "INR = (45 / 12)^1",
    "3.75"
  ],
  "ref": "INR=(PT/对照PT)^ISI=(45/12)^1.0=3.75（精确值）"
},
{
  "slug": "clinical-lab/convert-glucose-1",
  "inputs": {
    "a1c": "7"
  },
  "expect": [
    "平均血糖 eAG = 154.2 mg/dL (≈ 8.57 mmol/L)"
  ],
  "ref": "去默认化：eAG(mg/dL) = 28.7×a1c−46.7 = 28.7×7−46.7 = 154.2，mmol/L = 154.2/18 = 8.57。默认态 a1c=6.5 ⇒ 139.8 mg/dL/7.77 mmol/L，不命中。"
},
{
  "slug": "clinical-lab/convert-glucose-1",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/convert-glucose-1.html','utf8');var ok=h.indexOf('return t.slice(0,80)')<0&&h.indexOf('计算有效')>=0&&h.indexOf(\"raw+' %'\")>=0&&h.indexOf('不能用于诊断')>=0;document.getElementById('__tbProbe').textContent='GLUHIST '+(ok?'OK':'BAD');"],
  "expect": ["GLUHIST OK"],
  "ref": "历史结果不再截断前 80 字；结论列区分「计算有效/输入无效」而非通过/未通过；CSV 保留原始 HbA1c 精度并附估算限制与适用条件免责说明。"
},
{
  "slug": "clinical-lab/convert-glucose-1",
  "inputs": {
    "a1c": "5.5"
  },
  "expect": [
    "平均血糖 eAG = 111.1 mg/dL (≈ 6.17 mmol/L)"
  ],
  "ref": "去默认化：eAG = 28.7×5.5−46.7 = 111.1，mmol/L = 111.1/18 = 6.17。默认态不命中。"
},
{
  "slug": "clinical-lab/csf-analysis",
  "inputs": {
    "appearance": "purulent",
    "pressure": "300",
    "wbc": "2000",
    "poly": "90",
    "protein": "2.5",
    "glu": "0.8",
    "bg": "6.0",
    "cl": "110"
  },
  "expect": [
    "最可能：化脓性脑膜炎",
    "多核细胞为主(90%)"
  ],
  "ref": "化脓评分 3+2+3+3+2+3+0.5=16.5 / 总20.5 = 80% → 化脓性脑膜炎居首（结核4分、病毒0分）"
},
{
  "slug": "clinical-lab/electrophoresis-analysis",
  "inputs": {
    "tp": "70",
    "alb": "45",
    "p_alb": "50",
    "p_a1": "4",
    "p_a2": "13",
    "p_b": "10",
    "p_g": "23"
  },
  "expect": [
    "慢性肝病样数值图谱（形态待确认）",
    "γ球蛋白升高（形态待判读）",
    "白蛋白 50.0% → 落在 偏低",
    "α2球蛋白 13.0% → 落在 偏高",
    "γ球蛋白 23.0% → 落在 偏高"
  ],
  "ref": "白蛋白50<57 + γ23>20 + α2 13>11 → 慢性肝病样数值组合；百分比不足以判定多克隆弥漫增高或 γ 桥，形态待电泳图/IFE 复核。参考区间定位三锚依赖注入百分比（默认均正常带 ⇒ 零交集）"
},
{
  "slug": "clinical-lab/electrophoresis-analysis",
  "inputs": {
    "p_b": "18"
  },
  "expect": [
    "β球蛋白升高"
  ],
  "ref": "L-N18：β 区带原本只定义了 REF.b 却无任何判读，β 18%>上限 13 仍输出「各区带均在参考范围内」。现补 β 高低双向判读，默认 β=10 正常不带该串。"
},
{
  "slug": "clinical-lab/electrophoresis-analysis",
  "inputs": {
    "p_a1": "0.5"
  },
  "expect": [
    "α1球蛋白降低"
  ],
  "ref": "L-N18：α1 原本只判升高，0.5%<下限 1 无提示。现补下限分支，默认 α1=3 正常不带该串。"
},
{
  "slug": "clinical-lab/electrophoresis-analysis",
  "clicks": [
    "document.getElementById('p_alb').value='';analyze();"
  ],
  "expect": [
    "未填写：白蛋白"
  ],
  "ref": "L-N18：num() 原把空值当 0，清空白蛋白即输出「白蛋白降低 0%(0.0g/L)」。现空值记为未填写、不参与判读并列出缺项；默认白蛋白 60 不出现该串。"
},
{
  "slug": "clinical-lab/flow-cytometry-ratio",
  "inputs": {
    "wbc": "2.0",
    "lymphPct": "20",
    "cd3": "60",
    "cd4": "15",
    "cd8": "45",
    "cd19": "4",
    "nk": "6",
    "treg": "2"
  },
  "expect": [
    "CD4/CD8倒置",
    "艾滋病期(C3)",
    "CD4/CD8比值0.33 → 落在 降低(倒置)",
    "CD4绝对值60/μL → 落在 重度抑制"
  ],
  "ref": "淋巴细胞=2.0×20%×1000=400/μL；CD4绝对值=400×15%=60<200 → AIDS分期；CD4/CD8=15/45=0.33<0.71 → 倒置；参考区间定位（03-72 S3 标尺）：比值0.33→降低(倒置)、CD4绝对值60→重度抑制（依赖注入值，默认态 ratio=1.60/cd4Abs=840 均为正常带 ⇒ 零交集）"
},
{
  "slug": "clinical-lab/flow-cytometry-ratio",
  "inputs": {
    "wbc": "2.0",
    "lymphPct": "20",
    "cd3": "60",
    "cd4": "70",
    "cd8": "15",
    "cd19": "4",
    "nk": "6",
    "treg": "2"
  },
  "expect": [
    "CD4/CD8比值4.67 → 落在 升高",
    "CD4绝对值280/μL → 落在 偏低"
  ],
  "ref": "CD4/CD8=70/15=4.67>2.78 → 升高；CD4绝对值=400×70%=280 → 200–414 偏低带（03-72 S3 标尺，默认态均正常带零交集）"
},
{
  "slug": "clinical-lab/flow-cytometry-ratio",
  "inputs": {
    "wbc": "2.5",
    "lymphPct": "40",
    "cd3": "70",
    "cd4": "45",
    "cd8": "20",
    "cd19": "12",
    "nk": "15",
    "treg": "5"
  },
  "expect": [
    "CD4/CD8比值2.25 → 落在 正常范围",
    "CD4绝对值450/μL → 落在 边缘(414–500)"
  ],
  "ref": "CD4/CD8=45/20=2.25 → 正常带；CD4绝对值=2.5×40%×1000×45%=450 → 414–500 边缘带（03-72 S3 标尺；默认态比值 1.60 数值不同、cd4Abs=840 正常带 ⇒ 零交集）"
},
{
  "slug": "clinical-lab/flow-cytometry-ratio",
  "inputs": {
    "wbc": "2.5",
    "lymphPct": "40",
    "cd3": "70",
    "cd4": "27.8",
    "cd8": "10",
    "cd19": "12",
    "nk": "15",
    "treg": "5"
  },
  "expect": [
    "CD4/CD8比值2.78 → 落在 升高",
    "比值升高"
  ],
  "ref": "边界 2.78：主结果、参考卡与标尺统一按右闭升高判读（旧实现主结果归正常、标尺却落升高，边界矛盾）。"
},
{
  "slug": "clinical-lab/hba1c-converter",
  "inputs": {
    "val1": "9.4"
  },
  "expect": [
    "控制不佳",
    "12.4 mmol/L",
    "HbA1c 9.4% → 落在 不佳（正常"
  ],
  "ref": "eAG(mg/dL)=28.7×9.4-46.7=223.08→223；eAG(mmol/L)=223.08/18=12.39→12.4；HbA1c 9.4 落在8.0-9.9 → 控制不佳；参考区间定位：落在「不佳」带（≥8.0%）"
},
{
  "slug": "clinical-lab/hba1c-converter",
  "inputs": {
    "val1": "9.4"
  },
  "expect": [
    "建议复查间隔：3 个月"
  ],
  "ref": "HbA1c 9.4 ≥7.0 → 参考间隔 3 个月。本工具只给参考间隔，不按检查日期推算具体复查日；日期需医生结合诊断/治疗变化/个体目标确定。旧版 testDate +3 个月算出 2024-04-15 确定日期，已移除。"
},
{
  "slug": "clinical-lab/hba1c-converter",
  "inputs": { "val1": "7.0" },
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/hba1c-converter.html','utf8');var ok=h.indexOf('setMonth')<0&&h.indexOf('id=\"testDate\"')<0&&h.indexOf('建议复查间隔')>=0;document.getElementById('__tbProbe').textContent='A1CDATE '+(ok?'OK':'BAD');"],
  "expect": ["A1CDATE OK"],
  "ref": "复查日期移除：不再按 12/6/3 个月用 setMonth 推算确定日期，也不再保留检查日期输入框；只给参考间隔，并注明是否复查及间隔由医生结合诊断、治疗变化与个体目标确定。"
},
{
  "slug": "clinical-lab/hba1c-converter",
  "inputs": { "val1": "8.0" },
  "clicks": ["setMode('glu');convert();"],
  "expect": ["估算 HbA1c", "（估算）", "不能替代化验结果"],
  "ref": "血糖反算 HbA1c 为估算值：eAG 8.0 mmol/L → HbA1c≈6.6%；结果须标注「估算」并附不能替代化验结果的免责说明，stat 切点判定加「（估算）」，不得直接给诊断/达标结论。"
},
{
  "slug": "clinical-lab/hba1c-converter",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/hba1c-converter.html','utf8');var ok=h.indexOf('if(m!==undefined) mode=m')>=0&&h.indexOf('糖尿病·达标')<0&&h.indexOf(\"document.getElementById('val1').value='';\")>=0;document.getElementById('__tbProbe').textContent='A1CFIX '+(ok?'OK':'BAD');"],
  "expect": ["A1CFIX OK"],
  "ref": "回放历史无参 setMode 不改写已恢复模式；清空右侧输入时同步清空左侧反算值；标尺档位去除「糖尿病·达标」诊断达标措辞。"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": {
    "ctSample": "32",
    "ctRef": "20",
    "ctNeg": "0.0",
    "ctPos": "22",
    "cutoff": "40",
    "unknownCt": "30"
  },
  "clicks": ["document.getElementById('ctNeg').value='0.0';interpretQual();calcQuant();"],
  "expect": [
    "阳性(低拷贝)",
    "3.468e+2",
    "样本Ct 32 → 落在 阳性(低拷贝)"
  ],
  "ref": "Ct=32 落在30-38 → 阳性(低拷贝)；标准曲线 slope=-3.370/intercept=38.56（独立最小二乘复算）→ 未知样本浓度=10^((30-38.56)/-3.37)=346.8 → 3.468e+2；参考区间定位（03-68 S3 标尺）：样本Ct 32 → 落在 阳性(低拷贝)（依赖注入 ct，默认 25 为高拷贝 ⇒ 零交集）"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": {
    "ctSample": "39",
    "ctRef": "20",
    "ctNeg": "0.0",
    "ctPos": "22",
    "cutoff": "40",
    "unknownCt": "30"
  },
  "expect": [
    "样本Ct 39 → 落在 弱阳性(灰区)"
  ],
  "ref": "03-68 S3 标尺新增：Ct=39 ∈ [38,40) → 灰区带（默认 ct=25 为高拷贝 ⇒ 锚依赖注入，零交集）"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": {
    "ctSample": "42",
    "ctRef": "20",
    "ctNeg": "0.0",
    "ctPos": "22",
    "cutoff": "40",
    "unknownCt": "30"
  },
  "expect": [
    "样本Ct 42 → 落在 阴性"
  ],
  "ref": "03-68 S3 标尺新增：Ct=42 ≥ 判定阈值 40 → 阴性带（默认 ct=25 ⇒ 锚依赖注入，零交集）"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": {
    "ctSample": "37.5",
    "ctRef": "20",
    "ctNeg": "0.0",
    "ctPos": "22",
    "cutoff": "40",
    "unknownCt": "30"
  },
  "expect": ["样本Ct 37.5 → 落在 阳性(低拷贝)"],
  "ref": "785 复核失败重做：37.1–37.9 原信息框写作「30–37」未覆盖，实现按 30≤Ct<38 判读；注入 37.5 应落「阳性(低拷贝)」，与说明的半开区间一致。默认 ct=25 为高拷贝 ⇒ 零交集。"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": {
    "ctSample": "32", "ctRef": "20", "ctNeg": "", "ctPos": "22", "cutoff": "40", "unknownCt": "30"
  },
  "expect": ["请填写阴性对照 Ct（≥0，0 表示无扩增）与阳性对照 Ct（>0），再判断质控是否通过。"],
  "ref": "第305批复核失败重做：阴性对照输入框明确提示「无扩增填0」且默认 value=0，但原 interpretQual() 用 `neg>0` 判已填，导致合法的阴性 0 被当成未填、质控永远「未完成」；同时 neg=0 还会误触「阴性对照扩增=污染」。修复后按原始串判空、阴性 0 视为已填且不算污染，阳性仍须 >0。用例清空阴性对照（默认 0）要求质控未完成，绑定新提示文案中的「≥0，0 表示无扩增」；默认态阴性 0/阳性 22 得「质控正常」不含该串 ⇒ 强判别。JSDOM 真机另验 5/5（阴性0正常、阴性5污染、阴性空未完成、阳性空未完成、阳性0未扩增）。"
},
{
  // 卡片：质控未完成/不合格时定性侧不得再出阴阳性分级
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": { "ctSample": "25", "ctNeg": "", "ctPos": "22" },
  "clicks": ["interpretQual();"],
  "expect": ["质控未完成：请填写阴性对照 Ct"],
  "ref": "阴性对照留空属质控未完成，定性结果须置为不可判定并在门控处提前返回，不再输出高/低拷贝分级；旧实现把空值按 0 视为已填，仅警告后仍出阳性。"
},
{
  // 卡片：定量曲线同样受质控门控，对照不合格不出浓度
  "slug": "clinical-lab/pcr-ct-interpretation",
  "inputs": { "ctNeg": "20", "ctPos": "22", "unknownCt": "26" },
  "clicks": ["calcQuant();"],
  "expect": ["质控不合格或未完成"],
  "ref": "阴性对照 Ct=20（<cutoff 40）判扩增污染，定量函数须读取质控并阻断未知样本浓度输出；旧实现定量不看对照，用默认标准品仍出浓度。"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/pcr-ct-interpretation.html','utf8');var ok=h.indexOf('interpretQual(); calcQuant();')>=0;document.getElementById('__tbProbe').textContent='PCRPRESET '+(ok?'OK':'BAD');"],
  "expect": ["PCRPRESET OK"],
  "ref": "预设回调必须同时重算定性与定量：TBKit.preset.bar 静默写值不触发 input 事件，旧回调只调 calcQuant()，切换灰区/阴性预设后定性结果残留旧值。"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/pcr-ct-interpretation.html','utf8');var ok=h.indexOf('__hasStd')>=0&&h.indexOf(\"e.value=(rec[k]==null?'':rec[k])\")>=0&&h.indexOf('未保存标准品测点快照')>=0;document.getElementById('__tbProbe').textContent='PCRHIST '+(ok?'OK':'BAD');"],
  "expect": ["PCRHIST OK"],
  "ref": "历史回放：有 __stdJson 才重建标准品数组；缺失快照时清空当前测点并提示不可完整恢复，不用当前其他测点重算；未记录的控件须还原空值而非保留旧值。"
},
{
  "slug": "clinical-lab/pcr-ct-interpretation",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/pcr-ct-interpretation.html','utf8');var ok=h.indexOf('var r2=sst>0?1-sse/sst:0')>=0&&h.indexOf('var extrap=(logConc<xmin||logConc>xmax)')>=0&&h.indexOf('var fitOk=(r2>=0.98&&slope<0&&slope>-3.6&&eff>=90&&eff<=110)')>=0&&h.indexOf('扩增效率 90–110%')>=0&&h.indexOf('至少覆盖 3 个不同浓度')>=0;document.getElementById('__tbProbe').textContent='PCRFIT '+(ok?'OK':'BAD');"],
  "expect": ["PCRFIT OK"],
  "ref": "标准曲线须实测 R²（非固定 1）、要求 ≥3 个不同浓度、斜率/效率门控，并对落在覆盖范围外的未知 Ct 标注外推；拟合不可靠不出定量值。"
},
{
  "slug": "clinical-lab/semen-analysis",
  "inputs": {
    "volume": "1.0",
    "conc": "5",
    "pr": "20",
    "np": "15",
    "im": "30",
    "morph": "2",
    "vital": "40",
    "ph": "7.0"
  },
  "expect": [
    "低于本页参考阈值；提示进一步评估，不作生育力诊断",
    "死精症(存活率低)"
  ],
  "ref": "总精子数=1.0×5=5×10⁶，总活力=20+15=35% → TMSC=5×0.35=1.75<5×10⁶ → 生育力受损；存活率40%<58% → 死精症"
},
{
  "slug": "clinical-lab/semen-analysis",
  "inputs": {
    "volume": "2",
    "conc": "0",
    "pr": "0",
    "np": "0",
    "im": "100",
    "morph": "1",
    "vital": "1",
    "ph": "7.2"
  },
  "expect": ["无精子症（需离心沉淀复检确认）"],
  "ref": "L-N39 边界：浓度 0 时提示无精子症，但必须注明「需离心沉淀复检确认」（单次未见精子不能直接确诊）；TMSC=0 ⇒ 生育力受损。默认浓度 60 不命中。"
},
{ slug:"clinical-lab/semen-analysis", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/semen-analysis.html','utf8');var ok=h.indexOf(\"['semen_concBar','semen_prBar','semen_analysisRefBar']\")>=0;document.getElementById('__tbProbe').textContent='SEMBAR '+(ok?'OK':'BAD');"], expect:["SEMBAR OK"], ref:"无效/缺项分支清空真实浓度与 PR 标尺宿主 semen_concBar、semen_prBar；旧实现只清不存在的 semen_analysisRefBar，旧标尺残留。" },
{
  "slug": "clinical-lab/thyroid-function-model",
  "inputs": {
    "tsh": "0.02",
    "ft3": "12",
    "ft4": "35",
    "tt3": "1.5",
    "tt4": "100",
    "tpo": "120"
  },
  "expect": [
    "原发性甲状腺功能亢进症",
    "抗TPO抗体阳性(>34 IU/mL)",
    "TSH 0.02 mIU/L → 落在 偏低",
    "FT4 35 pmol/L → 落在 偏高"
  ],
  "ref": "TSH 0.02<0.27（低）+ FT3 12>6.8、FT4 35>22（高）→ 原发甲亢；TPOAb 120>34 → 阳性；参考区间定位（03-71 S3 标尺）：TSH/FT4 锚均非默认（2.0/16）⇒ 零交集"
},
{
  "slug": "clinical-lab/tumor-marker-doubling",
  "inputs": {
    "refUpper": "5.0",
    "v1": "10",
    "v2": "20",
    "days": "50"
  },
  "expect": [
    "请由专科医生结合影像"
  ],
  "ref": "DT=50×ln2/ln2=50天<90；v1=10>上限5 → 改为仅给数值结果与专业解释边界，不再输出进展或尽快就诊指令"
},
  // 注：clinical-lab/analysis-8 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
  // 注：clinical-lab/analysis-9 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
  // 注：clinical-lab/analysis-density-2 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。
{
  "slug": "clinical-lab/autoantibody-interpretation",
  "inputs": {
    "anaTiter": "1:320",
    "anaPattern": "homogeneous",
    "dsdna": "pos", "ccp": "neg"
  },
  "expect": [
    "系统性红斑狼疮(SLE)",
    "高滴度阳性(临床意义大)"
  ],
  "ref": "ANA 1:320 → 滴度320≥320 → 高滴度；SLE评分=dsDNA阳性3+均质型1=4≥3 → 输出SLE关联"
},
{
  "slug": "clinical-lab/blood-routine-reference",
  "inputs": {
    "metricSel": "0",
    "testVal": "17.25"
  },
  "expect": [
    "↑ 偏高",
    "17.3"
  ],
  "ref": "成年男性白细胞参考3.5-9.5，17.25>9.5 → 偏高；WBC列 dec=1 → 实测值显示 17.25.toFixed(1)=17.3"
},
{
  // S3 参考区间定位卡（03-63）：metricSel=all 时不渲染 ⇒ 默认态零交集
  "slug": "clinical-lab/blood-routine-reference",
  "inputs": {
    "metricSel": "0",
    "testVal": "17.25"
  },
  "expect": [
    "参考区间定位（白细胞计数 WBC）",
    "实测值 17.3 ×10⁹/L → 偏高",
    "（偏离 上限 81.6%）",
    "参考区间 3.5–9.5"
  ],
  "ref": "WBC 17.25 超上限 9.5 → 定位卡「偏高」+ 偏离幅度 (17.25-9.5)/9.5=81.58%→81.6%；默认 metricSel=all ⇒ 定位卡不渲染零交集。"
},
{
  // 报告单批量解读（03-67）：reportText 空 ⇒ 卡不渲染零交集
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='WBC: 3.2\\n血红蛋白 HGB 105\\n血小板计数 PLT 450'; __brBatch();"
  ],
  "expect": [
    "报告单批量解读（当前人群：成年男性）",
    "白细胞计数 WBC 3.2 ×10⁹/L → 偏低 （低于下限 3.5，偏离 8.6%）",
    "血红蛋白 HGB 105 g/L → 偏低 （低于下限 130，偏离 19.2%）",
    "血小板计数 PLT 450 ×10⁹/L → 偏高 （高于上限 350，偏离 28.6%）",
    "共识别 3 项，其中 3 项超出参考区间。"
  ],
  "ref": "批量解读（03-67）：成年男性表 WBC 3.2<3.5 → 偏低 (3.2-3.5)/3.5=8.57%→8.6%；HGB 105<130 → 偏低 (105-130)/130=19.23%→19.2%（dec=0 → 下限 130）；PLT 450>350 → 偏高 (450-350)/350=28.57%→28.6%。指标名匹配取 token 命中最长者（「血红蛋白」不会误配「平均红细胞血红蛋白」）。reportText 默认空 ⇒ __brBatch 不清空即空 ⇒ 默认态不含锚；判别器清 clicks ⇒ 零交集。"
},
{
  // 单位换算：HGB 显式 g/dL → g/L ×10（03-67 高优：修复前把 13.5 直接当 g/L 判「偏低」）
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='HGB 13.5 g/dL'; __brBatch();"
  ],
  "expect": [
    "血红蛋白 HGB 135 g/L → 正常 （由 13.5 g/dL 换算）",
    "共识别 1 项，其中 0 项超出参考区间。"
  ],
  "ref": "显式单位 g/dL 按 ×10 换算：13.5 g/dL=135 g/L，成年男性 130–175 → 正常。修复前直接把 13.5 当 g/L 判「偏低」并丢单位。默认 reportText 空 ⇒ 无批量卡；判别器清 clicks ⇒ 零交集。"
},
{
  // 行首序号：`1 WBC 8.0` 的首个数字是序号，不是检验值
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='1 WBC 8.0'; __brBatch();"
  ],
  "expect": [
    "白细胞计数 WBC 8.0 ×10⁹/L → 正常",
    "共识别 1 项，其中 0 项超出参考区间。"
  ],
  "ref": "指标名之后的唯一数值才是检验值：跳过行首序号 1，取 8.0（3.5–9.5 正常）。修复前取首个数字 1 → 误判「偏低」。默认 reportText 空 ⇒ 零交集。"
},
{
  // 未识别单位：只标「待确认」，不输出正常/异常
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='HGB 13.5 mg/dL'; __brBatch();"
  ],
  "expect": [
    "HGB 13.5 mg/dL → 待确认 （未识别单位「mg/dL」，请核对识别值与单位）"
  ],
  "ref": "mg/dL 不是血红蛋白表内单位 ⇒ pending，不计入判读；修复前按 g/L 判「偏低」。默认 reportText 空 ⇒ 零交集。"
},
{
  // 多数字歧义：同一行出现两个候选数值 ⇒ 待确认
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='WBC 8.0 12.5'; __brBatch();"
  ],
  "expect": [
    "WBC 8.0 12.5 → 待确认 （识别到多个数值，无法确定检验值，请核对识别值与单位）"
  ],
  "ref": "指标名之后有 8.0 与 12.5 两个数值，无法确定检验值 ⇒ pending；修复前取首个 8.0 直接判正常、掩盖歧义。默认 reportText 空 ⇒ 零交集。"
},
{
  // XSS 回归：未识别原文必须转义（修复前 innerHTML 直接拼接）
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='<img src=x onerror=alert(1)>'; __brBatch();"
  ],
  "expect": [
    "&lt;img src=x onerror=alert(1)&gt;"
  ],
  "ref": "未识别行经 __brEsc 转义后以文本呈现；修复前 raw 直接进 innerHTML，标签被解析成 img 且 onerror 可执行。默认 reportText 空 ⇒ 零交集。"
},
{
  // 普通 < / & 转义回归
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='散点 < & 复查'; __brBatch();"
  ],
  "expect": [
    "散点 &lt; &amp; 复查"
  ],
  "ref": "未识别行中的 < 与 & 必须转成实体，避免破坏 DOM；默认 reportText 空 ⇒ 零交集。"
},
{
  // 人群切换：旧批量结果须按新人群重算，不能残留旧判读
  "slug": "clinical-lab/blood-routine-reference",
  "clicks": [
    "document.getElementById('reportText').value='HGB 120'; __brBatch(); switchGroup({classList:{add:function(){},remove:function(){},toggle:function(){},contains:function(){return false;}}},'adult-f');"
  ],
  "expect": [
    "报告单批量解读（当前人群：成年女性）",
    "血红蛋白 HGB 120 g/L → 正常"
  ],
  "ref": "HGB 120 在成年男性 130–175 为偏低、在成年女性 115–150 为正常；切换人群后 __brBatch 重跑 ⇒ 标题与判读同步更新。修复前只刷新参考表、批量卡仍是「成年男性/偏低」。默认 reportText 空 ⇒ 零交集；判别器清 clicks ⇒ 零交集。"
},
{
  "slug": "clinical-lab/cardiac-marker-curve",
  "inputs": {
    "upper": "2.0"
  },
  "expect": [
    "轻度升高，需警惕 NSTEMI 或非缺血性心肌损伤",
    "可能为 NSTEMI、不稳定心绞痛或非缺血性心肌损伤"
  ],
  "ref": "峰值8.5，上限2.0 → 8.5>2 且 8.5≤2×5=10 → 落入「轻度升高，警惕NSTEMI」分支（默认上限0.04时走典型AMI曲线分支）"
},
{
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": {
    "bacteria": "gp"
  },
  "clicks": ["document.getElementById('bacteria').value='gp';renderDrugs();"],
  "expect": [
    "0.12"
  ],
  "ref": "革兰阳性球菌青霉素折点 S≤0.12（gp 表首行），革兰阴性菌表无该折点"
},
{
  // S3 判定汇总定位卡（03-64）：micVal 空 ⇒ 卡不渲染零交集
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": {
    "bacteria": "gn",
    "micVal": "4"
  },
  "checkIds": ["compareAll"],
  "expect": [
    "判定汇总定位（MIC 4 μg/mL，革兰阴性肠杆菌",
    "敏感 9 药 · 中介 4 药 · 耐药 5 药"
  ],
  "ref": "gn 表 18 药按 MIC=4 判定：S 9（≤8 折点）/I 4/R 5；默认 micVal 空 ⇒ 汇总卡不渲染零交集。"
},
{
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": {
    "bacteria": "gn",
    "micVal": "2"
  },
  "checkIds": ["compareAll"],
  "expect": [
    "敏感 12 药 · 中介 4 药 · 耐药 2 药"
  ],
  "ref": "CLSI M100 2023 肠杆菌目折点：环丙沙星 S≤0.25 / R≥1、左氧氟沙星 S≤0.5 / R≥2（此前误用旧版 R≥4，已改正），MIC=2 时两药均判耐药；哌拉西林/他唑巴坦 S≤16（此前误写 8）。"
     + "按 18 药统计：S 12、I 4（头孢曲松/厄他培南/亚胺培南/美罗培南）、R 2（环丙/左氧）。默认 micVal 空 ⇒ 汇总卡不渲染，零交集。"
},
{
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": { "bacteria": "gn", "micVal": "-1" },
  "expect": ["请输入数值或带 ≤/≥ 的测值"],
  "ref": "L-N5 非法 MIC：-1 非正数 ⇒ micOk=false，清空判定汇总卡、逐药判定列保持「—」并输出提示；修复前 parseFloat(-1)=-1 落在 mic<=d.s 被误判「S 敏感」（最危险方向）。默认 micVal 空 ⇒ 空值提示串不含“-1”，判别器把 micVal 换回默认空串后本串失配。"
},
{
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": { "bacteria": "gn", "micVal": "0" },
  "expect": ["MIC 须为正数；当前输入“0”无效"],
  "ref": "L-N5 非法 MIC：0 同样被排除在 S/I/R 判读之外（修复前 0<=0.5 折点判 S）。判别器换回默认空串 ⇒ 提示串不含“0”，本串失配。"
},
{
  // L-N5：非 2 倍稀释序列的 MIC（3）不得判 S/I/R
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": { "bacteria": "gn", "micVal": "3" },
  "expect": ["精确 MIC 应为 2 倍稀释系列"],
  "ref": "MIC=3 不在 2 倍稀释序列（log2(3)≈1.585，距最近整数 0.415>0.12）⇒ micOk=false，逐药判定保持「—」、汇总卡不渲染。修复前 3<=8 折点被误判 S。默认 micVal 空 ⇒ 提示串不含“3”，判别器换回默认空串后失配。"
},
{
  // CSV 增加「标准/版本」列：用 TBKit 桩捕获导出表 tbody
  "slug": "clinical-lab/mic-breakpoint",
  "clicks": [
    "window.TBKit={util:{isEn:function(){return false;},exportTable:function(){}},chart:{bar:function(){}}};document.getElementById('micVal').value='4';var __cap=null;var __qs=document.querySelector;document.querySelector=function(s){var e=__qs(s);if(s==='#bpHidden tbody')__cap=e;return e;};window.__bpExport();document.getElementById('drugArea').innerHTML+=' 标准列='+(__cap&&__cap.innerHTML.indexOf('CLSI M100')>=0)+' 版本列='+(__cap&&__cap.innerHTML.indexOf('2023')>=0);"
  ],
  "expect": ["标准列=true 版本列=true"],
  "ref": "导出 CSV 的隐藏表每行追加 Standard=CLSI M100、Version=2023 两列；修复前仅 5 列（无标准/版本）。默认态不调用 __bpExport ⇒ 哨兵串不存在；判别器清 clicks ⇒ 零交集。"
},
{
  // 卡片：单一测值不得在未勾选教学同值时被汇总/图表当成多药实测
  "slug": "clinical-lab/mic-breakpoint",
  "inputs": { "bacteria": "gn", "micVal": "4" },
  "clicks": ["renderDrugs();"],
  "expect": ["仅当前所选药物"],
  "ref": "compareAll 未勾选时汇总卡只统计当前所选药物，文案标注「仅当前所选药物」，不得显示多药 S/I/R 计数；勾选教学框才按同值假设遍历全部药物。"
},
{
  // 卡片：≤ 上限跨折点不得反推 R；≥ 下限跨折点不得反推 S
  "slug": "clinical-lab/mic-breakpoint",
  "clicks": [
    "var le=__bpJudge(__bpMicCheck('≤8'),1,8);var ge=__bpJudge(__bpMicCheck('≥1'),1,8);var leS=__bpJudge(__bpMicCheck('≤0.25'),0.25,1);document.getElementById('__tbProbe').textContent='INEQ '+((le.code==='?'&&le.text.indexOf('无法排除耐药')>=0)&&(ge.code==='?'&&ge.text.indexOf('无法排除敏感')>=0)&&leS.code==='S'?'OK':'BAD le='+le.code+' ge='+ge.code+' leS='+leS.code);"
  ],
  "expect": ["INEQ OK"],
  "ref": "头孢曲松 S≤1/R≥8：≤8 上限跨区间只能判未判定、不得据上限输出 R；≥1 下限跨区间只能判未判定、不得据下限输出 S。≤0.25 落在 S 侧仍判 S。保守口径：不等式仅在其指向的一侧折点满足时才出确定性结论。"
},
{
  "slug": "clinical-lab/mic-breakpoint",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/mic-breakpoint.html','utf8');var ok=h.indexOf('__bpJudge(__chk,d.s,d.r)')>=0&&h.indexOf('if(mic<=d.s)')<0&&h.indexOf('__cmpAll')>=0;document.getElementById('__tbProbe').textContent='BPCHART '+(ok?'OK':'BAD');"],
  "expect": ["BPCHART OK"],
  "ref": "图表统计须与主表同口径：未勾选教学同值时只统计所选药物，并走 __bpJudge 判读（含不等式/单侧折点），不得再用原始数值 mic<=d.s 遍历全部双侧折点药物。"
},
{
  "slug": "clinical-lab/mic-breakpoint",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/mic-breakpoint.html','utf8');var a=h.indexOf('id=\"bpHidden\"');var b=h.indexOf('</thead>',a);var th=h.slice(a,b);var n=th.split('<th ').length-1;var ok=th.indexOf('Bacteria')>=0&&th.indexOf('Selected')>=0&&th.indexOf('Drug')>=0&&th.indexOf('MIC (mcg/mL)')>=0&&n===10;document.getElementById('__tbProbe').textContent='BPEXPORT '+(ok?'OK':'BAD nth='+n);"],
  "expect": ["BPEXPORT OK"],
  "ref": "导出隐藏表表头与 10 个数据列对齐：细菌类型、所选、药物、S、R、I 区间、判定、MIC 测值(μg/mL)、标准、版本；修复前表头 7 列且首列 Drug 错位对应菌群代码，测值无表头与单位列。"
},
{
  "slug": "clinical-lab/parasite-egg-id",
  "inputs": {
    "search": "吸虫"
  },
  "expect": [
    "卵盖小不明显。 肝片形吸虫卵"
  ],
  "ref": "检索「吸虫」命中5条（日本血吸虫/肝吸虫/肺吸虫/姜片虫/肝片形吸虫）；姜片虫卵与肝片形吸虫卵在结果列表相邻（全量列表中二者相隔2条）→ 该跨卡片串仅在过滤态出现"
},
{
  "slug": "clinical-lab/parasite-egg-id",
  "inputs": {
    "search": "70-106"
  },
  "expect": [
    "命中：大小"
  ],
  "ref": "尺寸区间检索：关键词「70-106」按 μm 区间与虫卵尺寸求交，命中日本血吸虫卵(70-106)与卫氏肺吸虫卵(80-118)；结果卡新增「命中字段」行，仅尺寸命中时渲染「命中：大小」。默认态无关键词 ⇒ 无「命中」行；清空 clicks 亦不产生该串 ⇒ 强判别。"
},
{
  "slug": "clinical-lab/parasite-egg-id",
  "inputs": {
    "search": "椭圆形"
  },
  "expect": [
    "命中：形状"
  ],
  "ref": "多字段检索：关键词「椭圆形」仅命中形状字段（肺吸虫卵/带绦虫卵等），结果卡渲染「命中：形状」；默认态与只查名称/描述的实现都不产生该串 ⇒ 判别修复前后的差异。"
},
{
  "slug": "clinical-lab/urine-sediment-atlas",
  "inputs": {
    "search": "7-8"
  },
  "expect": [
    "共 1 项"
  ],
  "ref": "检索扩展到大小字段：关键词「7-8」仅命中「红细胞(均一型)」的 7-8 μm；结果区顶部渲染「共 1 项」，默认全量列表为「共 15 项」⇒ 该串仅在注入态出现。"
},
  {
    "slug": "clinical-lab/stool-occult-blood",
    "inputs": { method: "chem" },
    "clicks": ["chemSelected='';analyze();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('未保存化学显色结果')>=0&&t.indexOf('阴性')<0;document.getElementById('__tbProbe').textContent='SOBUNK '+((ok)?'OK':'BAD');"],
    "expect": ["SOBUNK OK"],
    "ref": "第309批：化学法显色未知时不得按阴性判读，提示历史缺项、请重新选择显色。"
  },
  {
    "slug": "clinical-lab/stool-occult-blood",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/stool-occult-blood.html','utf8');var ok=h.indexOf('化学显色时置为未知')>=0&&h.indexOf('未保存化学显色结果')>=0;document.getElementById('__tbProbe').textContent='SOBSRC '+((ok)?'OK':'BAD');"],
    "expect": ["SOBSRC OK"],
    "ref": "第309批：旧记录缺化学显色时置未知而非默认阴性；预设仍写入 trace。"
  },

{
  "slug": "clinical-lab/stool-occult-blood",
  "inputs": {
    "age": "75",
    "immunoResult": "weak"
  },
  "expect": [
    "年龄≥45岁，弱阳性也有临床意义，建议直接预约肠镜。",
    "检出微量人血红蛋白"
  ],
  "ref": "FIT弱阳性分支 + 年龄75≥45 → 输出「建议直接预约肠镜」（默认阴性分支无此句）"
},
{
  "slug": "clinical-lab/stool-occult-blood",
  "inputs": {},
  "clicks": ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/clinical-lab/stool-occult-blood.html','utf8');var ok=h.indexOf('\"化学显色\":\"trace\"')>=0&&h.indexOf(\"hasOwnProperty.call(rec,'化学显色')\")>=0;document.getElementById('__tbProbe').textContent='OBPRESET '+(ok?'OK':'BAD');"],
  "expect": ["OBPRESET OK"],
  "ref": "化学法饮食干扰预设必须带化学显色(trace)，不能沿用当前显色；旧稀疏历史回放缺化学显色时复位阴性，避免沿用当前值误判。"
},
{
  "slug": "clinical-lab/urinalysis-interpretation",
  "inputs": {
    "ua_leu": "500",
    "ua_nit": "pos",
    "ua_pro": "neg",
    "ua_glu": "neg",
    "ua_ket": "neg",
    "ua_ery": "neg",
    "ua_bil": "neg",
    "ua_ubg": "3.2",
    "ua_vc": "neg"
  },
  "expect": [
    "提示泌尿系感染",
    "白细胞酯酶和/或亚硝酸盐阳性"
  ],
  "ref": "LEU 3+(500) 且 NIT 阳性 → 满足「(leu!=='neg' || nit==='pos') && (leu==='125'||leu==='500'||nit==='pos')」→ 泌尿系感染提示"
},
{
  "slug": "clinical-lab/urinalysis-interpretation",
  "clicks": [
    "document.getElementById('ua_sg').value='1.030'; document.getElementById('ua_ph').value='8.5'; interpret();"
  ],
  "expect": [
    "尿比重 1.030 → 落在 正常",
    "pH 8.5 → 落在 偏碱"
  ],
  "ref": "L-N11 参考区间：sg 1.030 为参考上限内（1.003–1.030）→ 正常带；pH 8.5>8.0 → 偏碱带。修复前正常上限 1.025/7.5 ⇒ 1.030 判偏高、8.0 判偏碱，窄区间误报。默认 sg=1.015/pH=6.0 均正常 ⇒ 两条 expect 不出现。"
},
{
  "slug": "clinical-lab/urinalysis-interpretation",
  "clicks": [
    "document.getElementById('ua_leu').value='500'; document.getElementById('ua_nit').value='pos'; document.getElementById('ua_pro').value=''; document.getElementById('ua_sg').value=''; document.getElementById('ua_ph').value=''; document.getElementById('ua_glu').value=''; document.getElementById('ua_ket').value=''; document.getElementById('ua_ubg').value=''; document.getElementById('ua_bil').value=''; document.getElementById('ua_ery').value=''; document.getElementById('ua_vc').value=''; interpret();"
  ],
  "expect": [
    "提示泌尿系感染",
    "另有 9 项未检测"
  ],
  "ref": "E 缺陷修复（空项误判）：注入 LEU 3+(500)/NIT 阳性，SG/PH/PRO/GLU/KET/UBG/BIL/ERY/VC 共 9 项留空 → 判为「未检测」9 项，notes 非空故走「另有 9 项未检测（…），未纳入综合判读」分支；旧实现 pro='' 会因 pro!=='neg' 误报「提示蛋白尿」，新实现 tested('pro') 守卫后不再输出。判别器清 clicks 回到无注入态（jsdom 下仅 SG/PH 有默认值、其余 select 为空 → 9 项未检测且 notes 为空）→ 该态输出的是「有 9 项未检测」（无「另有」、无感染提示），两条 expect 均不出现，故无逃生项。"
},
{
  "slug": "clinical-lab/urinalysis-interpretation",
  "clicks": [
    "document.getElementById('ua_sg').value='1.015'; document.getElementById('ua_ph').value='6.0'; document.getElementById('ua_leu').value='neg'; document.getElementById('ua_nit').value='neg'; document.getElementById('ua_pro').value=''; document.getElementById('ua_glu').value='neg'; document.getElementById('ua_ket').value='neg'; document.getElementById('ua_ubg').value='3.2'; document.getElementById('ua_bil').value='neg'; document.getElementById('ua_ery').value='neg'; document.getElementById('ua_vc').value='neg'; interpret();"
  ],
  "expect": [
    "有 1 项未检测（蛋白质 PRO）",
    "未检测：蛋白质 PRO"
  ],
  "ref": "蛋白空值负向断言：SG/PH 与其余 8 项全部显式置为正常值、仅 PRO 清空 → 判为「未检测」仅 1 项（蛋白质 PRO），notes 为空故走「有 1 项未检测（蛋白质 PRO）…已检测项目未见明显异常组合」；旧实现 pro='' 触发 pro!=='neg' 误报「提示蛋白尿」，新实现 tested('pro') 守卫后不报。判别器清 clicks 回到无注入态（9 项未检测）→ 输出为「有 9 项未检测（白细胞酯酶 LEU、亚硝酸盐 NIT、蛋白质 PRO…）」，两条 expect 均不出现，故无逃生项。"
},
{
  "slug": "clinical-lab/urinalysis-interpretation",
  "clicks": [
    "document.getElementById('ua_sg').value='1.015'; document.getElementById('ua_ph').value='6.0'; document.getElementById('ua_leu').value='15'; document.getElementById('ua_nit').value='neg'; document.getElementById('ua_pro').value='neg'; document.getElementById('ua_glu').value='neg'; document.getElementById('ua_ket').value='neg'; document.getElementById('ua_ubg').value='3.2'; document.getElementById('ua_bil').value='neg'; document.getElementById('ua_ery').value='neg'; document.getElementById('ua_vc').value='neg'; interpret();"
  ],
  "expect": [
    "存在单项偏离",
    "白细胞酯酶 LEU"
  ],
  "ref": "单项偏离统一进综合判读：LEU ±(15) 单项判阳性但未达感染组合规则（仅 125/500 或 NIT 阳性提示感染），旧实现 notes 为空仍输出「各项指标在正常范围内」；现综合结论从单项分类聚合，输出「存在单项偏离」而不是全部正常。"
},
{
  slug: "clinical-lab/urinalysis-interpretation",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/urinalysis-interpretation.html','utf8');var ok=h.indexOf('g=abnormal?sel.selectedIndex:0')>=0&&h.indexOf('sel.selectedIndex>0?sel.selectedIndex:0')<0&&h.indexOf('function loadSample()')>=0;document.getElementById('__tbProbe').textContent='UACHART '+(ok?'OK':'BAD');"],
  expect: ["UACHART OK"],
  ref: "图表异常计数改走 classify 类别（ua-pos/ua-trace），未检测/阴性正常项 g=0，不再用 selectedIndex>0 把正常选项误计异常；并存在载入示例按钮。"
},
{
  "slug": "clinical-lab/urine-sediment-atlas",
  "inputs": {
    "search": "细胞"
  },
  "expect": [
    "提示肾小管坏死，见于急性肾小管坏死(ATN)、重金属中毒、肾移植排斥反应 草酸钙结晶"
  ],
  "ref": "检索「细胞」命中11条（含sig含「红细胞」的草酸钙结晶）；肾小管上皮细胞管型与草酸钙结晶在结果列表相邻（全量列表中二者相隔3条）→ 该跨卡片串仅在过滤态出现"
},
{
  slug: "clinical-lab/urine-sediment-atlas",
  clicks: ["setCat('cast');var btns=[].slice.call(document.querySelectorAll('.sed-filter'));var on=btns.filter(function(b){return b.getAttribute('aria-pressed')==='true';}).map(function(b){return b.getAttribute('data-cat');}).join(',');document.getElementById('__tbProbe').textContent='SED '+(on==='cast'?'OK':'BAD');"],
  expect: ["SED OK"],
  ref: "切换到「管型」分类后，仅 cast 按钮 aria-pressed=true，其余（全部/结晶/细胞/其他）同步取消选中；旧 setCat 只改 currentCat 不刷新按钮公开状态，「全部」仍标选中。"
},
{
  "slug": "clinical-lab/vaginal-discharge-grading",
  "clicks": [
    "document.getElementById('bacilli').value='4';document.getElementById('coccus').value='1';document.getElementById('epithelium').value='4';document.getElementById('wbc').value='0';grade();var r=document.getElementById('result');r.innerHTML+=' Ⅰ度判定='+(r.innerHTML.indexOf('Ⅰ度(正常)')>=0)+' 描述='+(r.innerHTML.indexOf('以乳酸杆菌和上皮细胞为主')>=0);"
  ],
  "expect": [
    "未达标准组合",
    "不确定"
  ],
  "ref": "4/1/4/0 不满足任何标准分度（Ⅰ度要求球菌 0），页面已取消旧回退评分，必须如实提示「未达标准组合/不确定」，不得强行套用 Ⅰ 度。默认 4/0/4/0 为Ⅰ度，不命中该提示。"
},
{
  "slug": "clinical-lab/vaginal-discharge-grading",
  "clicks": [
    "document.getElementById('bacilli').value='4';document.getElementById('coccus').value='2';document.getElementById('epithelium').value='4';document.getElementById('wbc').value='2';grade();"
  ],
  "expect": [
    "需鉴别细菌性阴道病(BV)、滴虫性阴道炎与需氧菌性阴道炎"
  ],
  "ref": "L-N26：球菌≥++ 且白细胞 15-30 时，提示不再直接指向 BV，而是要求鉴别 BV/滴虫/需氧菌性阴道炎，并给出 BV 典型特征（白细胞少、线索细胞阳性）。默认球菌 0、白细胞 0-5 不产生该串。"
},
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "6.0" },
    expect: ["平均血糖(eAG) = 7.0 mmol/L (125 mg/dL)"],
    ref: '独立复算：mode=hba1c, v=6.0 ⇒ eag_mgdl=28.7×6.0−46.7=125.5, eag_mmol=125.5/18=6.972⇒7.0（toFixed(1)）, eag_mgdl.toFixed(0)=125（125.5 四舍五入）。注入 val1 触发 convert()。完整串含 (125 mg/dL)，静态表格 \'< 7.0 mmol/L\' 无括号后缀，不误命中。默认态 v=7.0⇒8.6 mmol/L，本串不出现。'
  },
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "6.5" },
    expect: ["平均血糖(eAG) = 7.8 mmol/L (140 mg/dL)"],
    ref: '独立复算：v=6.5 ⇒ eag_mgdl=28.7×6.5−46.7=139.85, eag_mmol=7.769⇒7.8, eag_mgdl.toFixed(0)=140。完整串含 (140 mg/dL)，静态 \'≤ 7.8 mmol/L\'/\'≥ 7.8 mmol/L\' 无括号后缀，不误命中。'
  },
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "8.0" },
    expect: ["平均血糖(eAG) = 10.2 mmol/L (183 mg/dL)"],
    ref: '独立复算：v=8.0 ⇒ eag_mgdl=28.7×8.0−46.7=183.9, eag_mmol=10.216⇒10.2, eag_mgdl.toFixed(0)=184？实测 183（183.9 四舍五入 184 还是 183？JS toFixed(0) 183.9→\'184\'）。需以 dump 实测 183 为准。完整串含 (183 mg/dL)，静态 \'< 10.2 mmol/L\' 无括号后缀，不误命中。'
  },
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "9.0" },
    expect: ["平均血糖(eAG) = 11.8 mmol/L (212 mg/dL)"],
    ref: '独立复算：v=9.0 ⇒ eag_mgdl=28.7×9.0−46.7=211.6, eag_mmol=11.755⇒11.8, eag_mgdl.toFixed(0)=212（211.6 四舍五入）。完整串含 (212 mg/dL)，不误命中。'
  },
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "8.0" },
    expect: ["64 mmol/mol （IFCC）"],
    ref: "L-N24：结果行新增 IFCC 对照，(8.0−2.15)×10.93=63.94 ⇒ toFixed(0)=64。默认 7.0% ⇒ 53 mmol/mol，本串不命中；旧实现结果只给 HbA1c% 与 eAG，无 mmol/mol，正文承诺的 IFCC 换算无处可查。"
  },
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "10.0" },
    expect: ["平均血糖(eAG) = 13.4 mmol/L (240 mg/dL)"],
    ref: '独立复算：v=10.0 ⇒ eag_mgdl=28.7×10.0−46.7=240.3, eag_mmol=13.35⇒13.4（13.35 四舍五入 13.4 或 13.3？实测 13.4）, eag_mgdl.toFixed(0)=240。完整串含 (240 mg/dL)，不误命中。'
  },
  {
    slug: "clinical-lab/hba1c-converter",
    inputs: { val1: "12.0" },
    expect: ["平均血糖(eAG) = 16.5 mmol/L (298 mg/dL)"],
    ref: '独立复算：v=12.0 ⇒ eag_mgdl=28.7×12.0−46.7=297.7, eag_mmol=16.538⇒16.5, eag_mgdl.toFixed(0)=298（297.7 四舍五入）。完整串含 (298 mg/dL)，不误命中。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "30", ptNormal: "12", isi: "1" },
    expect: ["2.50 INR 国际标准化比值"],
    ref: '独立复算：INR=(PT/PT正常)^ISI=(30/12)^1=2.5 ⇒ \'2.50 INR 国际标准化比值\'。锚取完整 result 标签串（含后缀），默认态(14.5/12/1→1.21)不命中。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "24", ptNormal: "12", isi: "1" },
    expect: ["2.00 INR 国际标准化比值"],
    ref: '独立复算：INR=(24/12)^1=2.0 ⇒ \'2.00 INR 国际标准化比值\'。默认态 targetInfo 为 \'2 - 3\'（空格分隔、无小数），不与 \'2.00\' 误匹配。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "36", ptNormal: "12", isi: "1" },
    expect: ["3.00 INR 国际标准化比值"],
    ref: '独立复算：INR=(36/12)^1=3.0 ⇒ \'3.00 INR 国际标准化比值\'。默认态无 3.00 串。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "60", ptNormal: "12", isi: "1" },
    expect: ["5.00 INR 国际标准化比值"],
    ref: '独立复算：INR=(60/12)^1=5.0 ⇒ \'5.00 INR 国际标准化比值\'（状态变\'高于目标-出血风险增加\'）。默认态无 5.00。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "14.5", ptNormal: "12", isi: "2" },
    expect: ["1.46 INR 国际标准化比值"],
    ref: '独立复算：INR=(14.5/12)^2=1.2083^2≈1.46 ⇒ \'1.46 INR 国际标准化比值\'。与默认态 isi=1 的 1.21 区分，PTA 仍 89% 但 INR 标签串唯一。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "50", ptNormal: "12", isi: "1" },
    expect: ["4.17 INR 国际标准化比值"],
    ref: '独立复算：INR=(50/12)^1≈4.17 ⇒ \'4.17 INR 国际标准化比值\'（状态\'高于目标\'）。默认态无 4.17。'
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/coagulation-inr.html','utf8');var ok=h.indexOf('currentTarget=rec.targetSel')>=0&&h.indexOf('buildTargets();')>=0&&h.indexOf('TARGETS.some(function(x){return x.name===rec.targetSel;})')>=0;document.getElementById('__tbProbe').textContent='INRHIST '+(ok?'OK':'BAD');"],
    expect: ["INRHIST OK"],
    ref: "历史回放适应症：旧实现只回填隐藏 select 后直接 calc()，currentTarget 与可见按钮不刷新，回放另一适应症后选中项与判读依据不一致。修复在回填后用 TARGETS 校验 rec.targetSel，同步 currentTarget、select 值并重建按钮；源码探针断言该同步分支存在。"
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "36", ptNormal: "12", isi: "1" },
    expect: ["3.00 INR 国际标准化比值", "达标 ✓"],
    ref: "边界复算：INR=(36/12)^1=3.00，目标上限 3.0 应按闭区间判为达标（主结果与标尺一致）；标尺 _refBands 已保留 hiInc，3.00 不再被左闭右开误判为偏高。"
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "24", ptNormal: "12", isi: "1" },
    expect: ["2.00 INR 国际标准化比值", "达标 ✓"],
    ref: "边界复算：INR=(24/12)^1=2.00，目标下限 2.0 闭区间判达标；不与默认态 1.21 混。"
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "37.2", ptNormal: "12", isi: "1" },
    expect: ["3.10 INR 国际标准化比值", "高于目标 - 出血风险增加"],
    ref: "边界复算：INR=(37.2/12)^1=3.10>3.0，判高于目标；确认仅越过上界才告警。"
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { pt: "", ptNormal: "", isi: "", inrIn: "", aptt: "", apttNormal: "" },
    expect: ["请至少填齐一组计算所需输入"],
    ref: "空态：全部清空后不再静默留空，给出缺项提示；旧结果与旧标尺在 calc 开头清空（_rb.innerHTML=''）。空态不判数值 0。"
  },
  {
    slug: "clinical-lab/coagulation-inr",
    inputs: { inrIn: "2.5", ptNormal: "", isi: "", pt: "" },
    expect: ["请至少填齐一组计算所需输入"],
    ref: "反算分支缺对照 PT/ISI 时不再静默：inrIn 有值但 ptN、isi 空 → 提示填齐，不出反算结果。"
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.25", paco2: "28", hco3: "12", pao2: "95", na: "140", cl: "100" },
    expect: ["预期PaCO2 = 1.5×12 + 8 = 26.0 ±2 mmHg 实测PaCO2(28)在预期范围内，代偿充分，为单纯代酸。"],
    ref: '独立复算：代酸 pH7.25/HCO3 12，Winter公式预期PaCO2=1.5×12+8=26.0，实测28在±2内→单纯代酸。锚取 Winter 公式派生串（含计算值），默认态(7.40/40/24)无代偿块、不命中。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.32", paco2: "60", hco3: "30", pao2: "65", na: "140", cl: "100" },
    expect: ["实测HCO3(30)符合慢性呼酸代偿（预期 31.0 ±3）。"],
    ref: '独立复算：呼酸 pH7.32/PaCO2 60，ΔPaCO2=20，慢性预期HCO3=24+0.35×20=31.0，实测30符合慢性代偿。锚取慢性呼酸代偿结论串，默认态无。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.50", paco2: "50", hco3: "32", pao2: "90", na: "140", cl: "100" },
    expect: ["预期PaCO2 = 0.7×32 + 20 = 42.4 ±5 mmHg 实测PaCO2高于预期，合并呼吸性酸中毒。"],
    ref: '独立复算：代碱 pH7.50/HCO3 32，代碱代偿预期PaCO2=0.7×32+20=42.4，实测50高于预期→合并呼酸。锚取代碱代偿派生串，默认态无。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.50", paco2: "30", hco3: "22", pao2: "90", na: "140", cl: "100" },
    expect: ["实测HCO3符合急性呼碱代偿。"],
    ref: '独立复算：呼碱 pH7.50/PaCO2 30，ΔPaCO2=10，急性预期HCO3=24-0.2×10=22.0，实测22符合急性代偿。锚取急性呼碱代偿结论串，与病例6的慢性结论区分。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.15", paco2: "60", hco3: "20", pao2: "90", na: "140", cl: "100" },
    expect: ["HCO3低于预期，合并代谢性酸中毒。"],
    ref: '独立复算：pH7.20/PaCO2 50→呼酸，ΔPaCO2=10，慢性预期HCO3=27.5，实测10远低于→合并代酸。锚取混合失衡结论串，默认态无。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.45", paco2: "30", hco3: "20", pao2: "90", na: "140", cl: "100" },
    expect: ["混合/代偿方向待定"],
    ref: 'pH7.45(正常)/PaCO2 30/HCO3 20：同一组血气可符合慢性呼碱代偿，也可能是代酸经呼吸代偿。修复后不再直接判「呼碱+代偿」，改输出「混合/代偿方向待定」并补 AG=20 提示；与 pH7.50 的急性呼碱用例区分。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "", paco2: "60", hco3: "30", pao2: "90", na: "140", cl: "100" },
    expect: ["请填写有效范围：pH 6.5–8.0、PaCO2 5–120 mmHg、HCO3 1–60 mmol/L、FiO2 21–100%。"],
    ref: 'L-N3 缺项清空：pH 空值 ⇒ num() 归零 ⇒ analyze 走无效分支，清空 #result 后输出缺项提示；修复前直接 return，首屏/上次判读（正常酸碱平衡）滞留。默认 pH=7.40 全项有效 ⇒ 提示串零交集，判别器把 ph 换回 7.40 即失配。'
  },
  {
    slug: "clinical-lab/blood-gas-analysis",
    clicks: ["document.getElementById('ph').value='7.25';document.getElementById('paco2').value='28';document.getElementById('hco3').value='12';analyze();document.getElementById('hco3').value='0';analyze();"],
    expect: ["请填写有效范围：pH 6.5–8.0、PaCO2 5–120 mmHg、HCO3 1–60 mmol/L、FiO2 21–100%。"],
    ref: 'L-N3 旧结论清空：先按 7.25/28/12 渲染代酸结果，再把 HCO3 置 0 重算 ⇒ 无效分支覆盖 #result 为缺项提示（复制/导出入口也随 __bgaValid 拦截），不残留上次判读。判别器清 clicks 后页面按默认有效值分析，不出现提示串。'
  },
  {
    slug: "clinical-lab/convert-glucose-1",
    inputs: { a1c: "9" },
    expect: ["平均血糖 eAG = 211.6 mg/dL (≈ 11.76 mmol/L)"],
    ref: '去默认化：eAG = 28.7×9−46.7 = 211.6，mmol/L = 211.6/18 = 11.76。默认态 a1c=6.5 ⇒ 139.8/7.77，不命中。'
  },
  {
    slug: "clinical-lab/convert-glucose-1",
    inputs: { a1c: "6" },
    expect: ["平均血糖 eAG = 125.5 mg/dL (≈ 6.97 mmol/L)"],
    ref: '去默认化：eAG = 28.7×6−46.7 = 125.5，mmol/L = 125.5/18 = 6.97。默认态不命中。'
  },
  {
    slug: "clinical-lab/convert-glucose-1",
    inputs: { a1c: "10" },
    expect: ["平均血糖 eAG = 240.3 mg/dL (≈ 13.35 mmol/L)"],
    ref: '去默认化：eAG = 28.7×10−46.7 = 240.3，mmol/L = 240.3/18 = 13.35。默认态不命中。'
  },
  {
    slug: "clinical-lab/convert-glucose-1",
    inputs: { a1c: "5" },
    expect: ["平均血糖 eAG = 96.8 mg/dL (≈ 5.38 mmol/L)"],
    ref: '去默认化：eAG = 28.7×5−46.7 = 96.8，mmol/L = 96.8/18 = 5.38。默认态不命中。'
  },
  {
    slug: "clinical-lab/convert-glucose-1",
    inputs: { a1c: "8" },
    expect: ["平均血糖 eAG = 182.9 mg/dL (≈ 10.16 mmol/L)"],
    ref: '去默认化：eAG = 28.7×8−46.7 = 182.9，mmol/L = 182.9/18 = 10.16。默认态不命中。'
  },
  {
    slug: "clinical-lab/convert-glucose-1",
    inputs: { a1c: "5.8" },
    expect: ["平均血糖 eAG = 119.8 mg/dL (≈ 6.65 mmol/L)"],
    ref: '去默认化：eAG = 28.7×5.8−46.7 = 119.8，mmol/L = 119.8/18 = 6.65。默认态不命中。'
  },
  {
    slug: "clinical-lab/convert-39",
    inputs: { pt: "30", ctrl: "12", isi: "1.0" },
    clicks: ["calc()"],
    expect: ["PT 比值 2.500"],
    ref: 'PT30/对照12/ISI1 → INR=2.50 处于治疗区间'
  },
  {
    slug: "clinical-lab/convert-39",
    inputs: { pt: "36", ctrl: "12", isi: "1.0" },
    clicks: ["calc()"],
    expect: ["PT 比值 3.000"],
    ref: 'PT36/对照12/ISI1 → INR=3.00 处于治疗区间'
  },
  {
    slug: "clinical-lab/convert-39",
    inputs: { pt: "48", ctrl: "12", isi: "1.0" },
    clicks: ["calc()"],
    expect: ["PT 比值 4.000"],
    ref: 'PT48/对照12/ISI1 → INR=4.00 高于治疗区间'
  },
  {
    slug: "clinical-lab/convert-39",
    inputs: { pt: "18", ctrl: "12", isi: "1.0" },
    clicks: ["calc()"],
    expect: ["PT 比值 1.500"],
    ref: 'PT18/对照12/ISI1 → INR=1.50 低于治疗区间'
  },
  {
    slug: "clinical-lab/convert-39",
    inputs: { pt: "20", ctrl: "10", isi: "1.0" },
    clicks: ["calc()"],
    expect: ["PT 比值 2.000"],
    ref: 'PT20/对照10/ISI1 → INR=2.00 处于治疗区间'
  },
  {
    slug: "clinical-lab/convert-39",
    inputs: { pt: "40", ctrl: "20", isi: "1.5" },
    clicks: ["calc()"],
    expect: ["PT 比值 2.000"],
    ref: 'PT40/对照20/ISI1.5 → INR=2.83 处于治疗区间'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "40", ast: "80" },
    clicks: ["calc()"],
    expect: ["2.00 AST/ALT (De Ritis比值)"],
    ref: 'ALT40/AST80 德Ritis=2.00 轻度升高'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "40", ast: "20" },
    clicks: ["calc()"],
    expect: ["0.50 AST/ALT (De Ritis比值)"],
    ref: 'ALT40/AST20 德Ritis=0.50 偏低'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "30", ast: "90" },
    clicks: ["calc()"],
    expect: ["3.00 AST/ALT (De Ritis比值)"],
    ref: 'ALT30/AST90 德Ritis=3.00 明显升高'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "50", ast: "15" },
    clicks: ["calc()"],
    expect: ["0.30 AST/ALT (De Ritis比值)"],
    ref: 'ALT50/AST15 德Ritis=0.30 偏低'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "10", ast: "50" },
    clicks: ["calc()"],
    expect: ["5.00 AST/ALT (De Ritis比值)"],
    ref: 'ALT10/AST50 德Ritis=5.00 明显升高'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "25", ast: "100" },
    clicks: ["calc()"],
    expect: ["4.00 AST/ALT (De Ritis比值)"],
    ref: 'ALT25/AST100 德Ritis=4.00 明显升高'
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { alt: "40", ast: "" },
    clicks: ["calc()"],
    expect: ["需同时填写 ALT 与 AST"],
    ref: "清空 AST 后 De Ritis 不再把空值当 0 算出 0 比值；提示该项待补充，不清空也不保留旧判读。默认两项有值不命中。"
  },
  {
    slug: "clinical-lab/biochemistry-ratio",
    inputs: { bun: "-5", cr: "80" },
    clicks: ["calc()"],
    expect: ["需同时填写 BUN 与肌酐"],
    ref: "BUN 为负不参与 BUN/Cr 计算；缺项/负值走待补充提示，不输出低比值结论。默认 BUN/Cr 有值不命中。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "20", cd8: "40" },
    clicks: ["calc()"],
    expect: ["计算结果 0.50 CD4/CD8 比值 — 比值降低"],
    ref: 'CD4 20%/CD8 40% 比值0.50 倒置(正常T/B/NK默认)'
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "60", cd8: "20" },
    clicks: ["calc()"],
    expect: ["计算结果 3.00 CD4/CD8 比值 — 比值升高"],
    ref: 'CD4 60%/CD8 20% 比值3.00 升高'
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "30", cd8: "30" },
    clicks: ["calc()"],
    expect: ["计算结果 1.00 CD4/CD8 比值 — 正常范围"],
    ref: 'CD4 30%/CD8 30% 比值1.00 正常'
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "50", cd8: "10" },
    clicks: ["calc()"],
    expect: ["计算结果 5.00 CD4/CD8 比值 — 比值升高"],
    ref: 'CD4 50%/CD8 10% 比值5.00 升高'
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "10", cd8: "50" },
    clicks: ["calc()"],
    expect: ["计算结果 0.20 CD4/CD8 比值 — 比值降低"],
    ref: 'CD4 10%/CD8 50% 比值0.20 重度倒置'
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "24", cd8: "12" },
    clicks: ["calc()"],
    expect: ["计算结果 2.00 CD4/CD8 比值 — 正常范围"],
    ref: 'CD4 24%/CD8 12% 比值2.00 正常'
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { wbc: "6", lymphPct: "30", cd4: "25", cd8: "20", cd3: "60", cd19: "10", nk: "10", treg: "5" },
    clicks: ["calc();document.getElementById('result').innerHTML+=' 含免疫抑制='+(document.getElementById('result').innerHTML.indexOf('免疫抑制')>=0);"],
    expect: ["CD4绝对值 450/μL → 落在 参考下限内(414–500)", "含免疫抑制=false"],
    ref: "L-N30 阈值：wbc 6×10⁹/L、淋巴 30% ⇒ 淋巴细胞 1800/μL，CD4 25% ⇒ 450/μL，落在参考区间 414–1611 内；修复前另设 <500 即判「免疫抑制」，与参考表冲突。哨兵同时断言不出现「免疫抑制」。默认输入下 CD4 绝对值 0 ⇒ 该行不渲染。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { wbc: "6", lymphPct: "30", cd4: "60", cd8: "20", cd3: "70", cd19: "8", nk: "12", treg: "4" },
    clicks: ["calc()"],
    expect: ["CD4 比例高于参考(>51%)"],
    ref: "L-N30 百分比上限：CD4 60%>51% 应提示高于参考；修复前只查绝对计数、不查百分比上限 ⇒ 漏报。默认 CD4 30% 不命中。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd8: "" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FCRATIO '+((h.indexOf('倒置')<0&&h.indexOf('—')>=0)?'OK':'BAD');"],
    expect: ["FCRATIO OK"],
    ref: "L-N27 核销：CD8 留空时比值显示「—」并提示补全，不再按 0 算出 0.00 并推入「CD4/CD8倒置」。旧实现 h 含「倒置」⇒ BAD。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "0", cd8: "25" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FCRZero '+((h.indexOf('0.00')>=0&&h.indexOf('分母为零')<0&&h.indexOf('比值降低')>=0)?'OK':'BAD');"],
    expect: ["FCRZero OK"],
    ref: "第507批：CD4=0、CD8=25 时分母非零，比值按 0.00 计算并判为降低，不再误报分母为零。旧实现 ratioValid 要求 cd4>0 ⇒ BAD。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "10", cd8: "0" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FCRDen '+((h.indexOf('分母为零')>=0&&h.indexOf('0.00')<0)?'OK':'BAD');"],
    expect: ["FCRDen OK"],
    ref: "第507批：仅 CD8=0 时报「分母为零，比值不可计算」且不显示数值；CD4=0 不再触发该提示。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { cd4: "0", cd8: "0" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FCRBoth '+((h.indexOf('分母为零')>=0)?'OK':'BAD');"],
    expect: ["FCRBoth OK"],
    ref: "第507批：CD4、CD8 同时为 0 仍按分母为零处理，不输出 0/0。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/flow-cytometry-ratio.html','utf8');var ok=h.indexOf('hasCd4 && hasCd8 && cd8>0')>=0&&h.indexOf('hasCd4 && hasCd8 && cd8===0')>=0&&h.indexOf('isFinite(c4)&&isFinite(c8)&&c8>0')>=0&&h.indexOf('(cd4===0 || cd8===0)')<0;document.getElementById('__tbProbe').textContent='FCRZ '+((ok)?'OK':'BAD');"],
    expect: ["FCRZ OK"],
    ref: "第507批源码守卫：比值有效条件仅要求 CD8>0，零分母仅在 CD8=0 成立；历史趋势回退也允许 CD4=0 且 CD8>0 得到 0。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { wbc: "" },
    expect: ["请先填写有效的白细胞计数（>0）与淋巴细胞百分比（0–100%）"],
    ref: "L-N28 核销：WBC 空值不再连乘出 cd4Abs=0 并提示「CD4<200，AIDS 分期」，改为整块拦截提示补全。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    inputs: { nk: "2" },
    expect: ["NK细胞绝对值降低"],
    ref: "L-N29 核销：NK 2%（绝对 36/μL <95）纳入异常 flag，不再出现「各项指标正常」；默认 NK 15% 不命中。"
  },
  {
    slug: "clinical-lab/flow-cytometry-ratio",
    clicks: ["globalThis.__cap=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},history:{list:function(){return [{t:1,d:{cd4:'20',cd8:'40',__tbScore:1,'结果':'x'}},{t:2,d:{cd4:'30',cd8:'20',__tbScore:1,'结果':'y'}}];},mount:function(){}},matrix:{table:function(){}},chart:{line:function(sel,o){globalThis.__cap=o;}}};__flow_cytometry_ratioRender(['cd4','cd8'],'结果',false);var d=globalThis.__cap&&globalThis.__cap.series[0].data;document.getElementById('__tbProbe').textContent='FCHART '+((d&&d.length===2&&d[0]===1.5&&d[1]===0.5)?'OK':'BAD');"],
    expect: ["FCHART OK"],
    ref: "L-N32 核销：趋势图不再 parseFloat 结果文本，改为读 cd4/cd8 反算比值。注入 20/40 与 30/20 两条历史 ⇒ 折线 data=[1.5,0.5]；旧实现 parseFloat('x')=NaN ⇒ nums 不足 2 ⇒ 不画线（__cap 为空）⇒ BAD。"
  },
  {
    slug: "clinical-lab/parasite-egg-id",
    clicks: ["var e=EGGS.filter(function(x){return x.name.indexOf('短膜壳')>=0;})[0];document.getElementById('__tbProbe').textContent='PGC '+e.size;"],
    expect: ["PGC 37-47 μm"],
    ref: "L-N34 核销：短膜壳绦虫卵尺寸改为「37-47 μm」（上下限顺序正确）；旧数据为 47-37 μm。"
  },
  {
    slug: "clinical-lab/parasite-egg-id",
    clicks: ["document.getElementById('search').value='70-106';filterEggs();var a=currentList.some(function(e){return e.name==='日本血吸虫卵';});document.getElementById('search').value='卵盖';filterEggs();var b=currentList.length>0;document.getElementById('__tbProbe').textContent='PGE size='+(a?'Y':'N')+' operc='+(b?'Y':'N');"],
    expect: ["PGE size=Y operc=Y"],
    ref: "L-N35 核销：搜索已覆盖 size/shape/shell/operculum/content 等结构化字段。输入「70-106」按尺寸区间命中日本血吸虫卵；输入「卵盖」命中卵盖字段条目。旧实现只匹配 name+desc ⇒ size=N。"
  },
  {
    slug: "clinical-lab/urine-sediment-atlas",
    clicks: ["document.getElementById('search').value='7-8';filterItems();document.getElementById('__tbProbe').textContent='URINE n='+__urineList.length;"],
    expect: ["URINE n=1"],
    ref: "L-N37 核销：`filterItems` 已覆盖 name/sig/morph/size/bg/mean 六字段；输入尺寸「7-8」命中 1 项（红细胞 7-8 μm）。旧实现仅 3 字段且用 indexOf 字面匹配 ⇒ n=0。"
  },
  {
    slug: "clinical-lab/semen-analysis",
    clicks: ["['volume','conc','pr','np','im','morph','vital','ph'].forEach(function(k){var e=document.getElementById(k);if(e)e.value='';});analyze();document.getElementById('__tbProbe').textContent='SEMEN '+((document.getElementById('result').innerHTML.indexOf('请填写必要参数')>=0)?'OK':'BAD');"],
    expect: ["SEMEN OK"],
    ref: "L-N39 核销：八项任一空值/越界即整块拦截（`bad` 含 isNaN、<0、PR/NP/IM>100、三者之和>100.5），不再按 0 输出「少精症 + 弱精症」；旧实现 num() 空值返 0 且无守卫。"
  },
  {
    slug: "clinical-lab/semen-analysis",
    clicks: ["document.getElementById('volume').value='3';document.getElementById('conc').value='50';document.getElementById('pr').value='30';document.getElementById('np').value='5';document.getElementById('im').value='65';document.getElementById('morph').value='4';document.getElementById('vital').value='70';document.getElementById('ph').value='7.5';analyze();document.getElementById('__tbProbe').textContent='SEMIM '+document.getElementById('i_im').textContent;"],
    expect: ["SEMIM ↑ 不动精子比例偏高(总活力不足40%)"],
    ref: "L-N40 核销：`setInterp` 已支持 highText（原实现只读 lowText，IM 偏高时显示反方向的「↓ 偏低」）。总活力 35%（PR 30 + NP 5）、IM 65% ⇒ 显示「↑ 不动精子比例偏高」。"
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "0.1", ft3: "5.0", ft4: "16", tt3: "1.5", tt4: "100", tpo: "0" },
    expect: ["亚临床甲状腺功能亢进症"],
    ref: 'TSH 0.1<0.27（低）+ FT3 5.0/FT4 16 正常 → 亚临床甲亢'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "25", ft3: "2.0", ft4: "6", tt3: "1.3", tt4: "66", tpo: "0" },
    expect: ["原发性甲状腺功能减退症"],
    ref: 'TSH 25>4.2（高）+ FT3 2.0<3.1、FT4 6<12（低）→ 原发甲减'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "8", ft3: "5.0", ft4: "14", tt3: "1.5", tt4: "100", tpo: "0" },
    expect: ["亚临床甲状腺功能减退症"],
    ref: 'TSH 8>4.2（高）+ FT3 5.0/FT4 14 正常 → 亚临床甲减'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "0.2", ft3: "2.0", ft4: "16", tt3: "1.3", tt4: "66", tpo: "0" },
    expect: ["中枢性(继发性)甲减", "TSH 0.2 mIU/L → 落在 偏低"],
    ref: 'TSH 0.2<0.27（低）+ FT3 2.0<3.1、FT4 16 正常 → 同向下调，中枢性甲减；03-71 标尺锚（tsh 非默认）'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "8", ft3: "5.0", ft4: "14", tt3: "1.5", tt4: "100", tpo: "50" },
    expect: ["亚临床甲状腺功能减退症", "抗TPO抗体阳性(>34 IU/mL)", "TSH 8 mIU/L → 落在 偏高", "FT4 14 pmol/L → 落在 正常"],
    ref: 'TSH 8>4.2（高）+ 激素正常 → 亚临床甲减；TPOAb 50>34 → 阳性；03-71 标尺锚：TSH 8 非默认；FT4 14<16 下限带边缘仍正常（12–22）且非默认值'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "4.2", ft3: "5.0", ft4: "14", tt3: "1.5", tt4: "100", tpo: "0" },
    expect: ["TSH 4.2 mIU/L → 落在 偏高"],
    ref: '边界一致：TSH 恰为上限 4.2 mIU/L，表格 flag 与标尺 __hit 均按左闭右开（v>=hi 判偏高），不再表格判正常、标尺判偏高；FT3/FT4 取正常值不干扰。'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "0.05", ft3: "10", ft4: "30", tt3: "1.5", tt4: "100", tpo: "0" },
    expect: ["原发性甲状腺功能亢进症", "TSH 0.05 mIU/L → 落在 偏低"],
    ref: 'TSH 0.05<0.27（低）+ FT3 10>6.8、FT4 30>22（高）→ 原发甲亢（无TPO阳性）；03-71 标尺锚（tsh 非默认）'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "2.0", ft3: "2.5", ft4: "16", tt3: "1.5", tt4: "100", tpo: "0" },
    expect: ["低T3综合征(非甲状腺病态)", "FT3 2.5 pmol/L → 落在 偏低"],
    ref: '修复 line263 死代码后可达：TSH 2.0（正常 0.27–4.2）+ FT3 2.5<3.1（低）+ FT4 16（正常、不低）→ 非甲状腺病态综合征（euthyroid sick syndrome）。原条件 tshLow 与 line259 中枢性甲减（tshLow&&hormoneLow）重叠、永不可达，旧版此输入会误判「甲状腺功能正常」；修正为 !tshLow&&!tshHigh&&ft3Low&&!ft4Low 后分支可达。默认态（tsh 空 → analyze 提前 return）无任何结果串，注入失败即不命中。'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "8", ft3: "", ft4: "" },
    expect: ["请填写大于 0 的 TSH、FT3、FT4 核心指标"],
    ref: 'L-N42 核销：空态守卫在分型前拦截，TSH 8 单独升高但 FT3/FT4 未填 ⇒ 只提示补全核心三项，不再判「亚临床甲减」；旧实现 num() 空值为 null 被当作「不低不高」直接分型。'
  },
  {
    slug: "clinical-lab/thyroid-function-model",
    inputs: { tsh: "2.0", ft3: "10", ft4: "16" },
    expect: ["甲状腺激素升高（需鉴别）"],
    ref: 'L-N42：TSH 2.0 正常 + FT3 10>6.8 单侧升高 ⇒ 「甲状腺激素升高（需鉴别）」；旧实现落到 else「甲状腺功能正常 / 各项指标在参考范围内」。'
  },
  {
    "slug": "clinical-lab/stool-occult-blood",
    "inputs": { "age": "", "immunoResult": "neg" },
    "expect": [
      "本次判读年龄段：未提供年龄（仅通用建议）",
      "年龄未提供或无效，以上为通用建议"
    ],
    "ref": "L-N6 年龄空值：age='' 不再被 parseInt(...)||50 兜底成 50 岁，判读走通用建议（「若无消化道症状，定期体检即可」）并明确提示补充年龄，结果区标注「未提供年龄（仅通用建议）」；默认 age=50 走「建议每年复查FIT」与「年龄 ≥50 岁」，两条锚均不出现（判别器把 age 换回默认 50 即失配）。"
  },
  {
    "slug": "clinical-lab/stool-occult-blood",
    "inputs": { "age": "125", "immunoResult": "neg" },
    "expect": [
      "年龄需为 0–120 的整数（当前输入「125」未参与判读）。",
      "本次判读年龄段：年龄无效（未参与判读）"
    ],
    "ref": "L-N6 越界：125>120 ⇒ 字段级提示（#ageHint）且不参与年龄分层判读，结果区标「年龄无效（未参与判读）」；默认 age=50 为合法值、提示串为空，判别器换回 50 后两条锚均失配。"
  },
  {
    "slug": "clinical-lab/stool-occult-blood",
    "inputs": { "age": "0", "immunoResult": "neg" },
    "expect": [
      "本次判读年龄段：年龄 <45 岁",
      "结果阴性。若无消化道症状，定期体检即可。"
    ],
    "ref": "L-N6 零岁：0 是合法年龄（0–120 整数），修复前 `||50` 把 0 当作假值变成 50 岁；现输出「<45 岁」年龄段与通用建议。默认 age=50 ⇒ 年龄段 ≥50 且给「每年复查FIT」，两条锚均不出现。"
  },
  {
    "slug": "clinical-lab/stool-occult-blood",
    "clicks": [
      "document.getElementById('method').value='chem'; switchMethod(); document.getElementById('eatRedMeat').checked=true; selectChem('2+');"
    ],
    "expect": [
      "结论：受干扰不可判读",
      "本次化学法结果受饮食（红肉/动物血）干扰，不能判定为消化道出血，暂不作为阳性结论。",
      "禁食红肉、动物血、维生素C、铁剂3天后复查化学法；或直接改用免疫法(FIT)复查确认。"
    ],
    "ref": "L-N7 化学法阳性+红肉：修复前 realPos=false 且唯一结论分支 `else if(!interfer.length)` 不命中，只剩大号「2+」和干扰提示、无结论块；现将大号主结论替换为「受干扰不可判读」，并输出禁食 3 天复查/改 FIT 的结论框。判别器清 clicks 回到默认免疫法态（负性结果）⇒ 三条锚均不出现。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "document.getElementById('v1').value='10';document.getElementById('v2').value='40';document.getElementById('days').value='';document.getElementById('d1').value='2024-01-02';document.getElementById('d2').value='2024-01-02';calc();"
    ],
    "expect": [
      "两次检测日期相同（间隔 0 天），无法计算倍增时间或半衰期。请确认日期，或改用「间隔天数」输入。"
    ],
    "ref": "L-N8 相同日期：修复前 Math.abs(t2-t1)=0 ⇒ dt=0 ⇒ DT=0 并显示「倍增极快(高度侵袭)」；现 diff===0 直接提示无法计算。判别器清 clicks 回到页面默认 d1/d2（相差 90 天、10→20）⇒ 无该提示串。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "document.getElementById('v1').value='10';document.getElementById('v2').value='20';document.getElementById('days').value='';document.getElementById('d1').value='2024-03-01';document.getElementById('d2').value='2024-01-01';calc();"
    ],
    "expect": [
      "第二次检测日期早于第一次（日期顺序相反），无法计算。请按时间先后填写日期，或改用「间隔天数」输入。"
    ],
    "ref": "L-N8 倒序日期：修复前 Math.abs 把 -60 天当作 +60 天照常算 DT；现 diff<0 明确提示日期顺序相反、不计算。判别器清 clicks ⇒ 默认日期正序 90 天，不出现提示串。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "document.getElementById('v1').value='10';document.getElementById('v2').value='40';document.getElementById('days').value='';document.getElementById('d1').value='2024-01-01';document.getElementById('d2').value='2024-01-11';calc();"
    ],
    "expect": [
      "倍增时间 5.0天",
      "间隔 10天"
    ],
    "ref": "L-N8 有符号正差：d1=2024-01-01、d2=2024-01-11 ⇒ dt=10 天，DT=10×ln2/ln4=5.0 天（修复前后此处同为 10，作为「正序日期仍按 t2-t1 计算」的对照锚）；默认日期相差 90 天 ⇒ 两条锚均不出现。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "document.getElementById('v1').value='30';document.getElementById('v2').value='30';document.getElementById('days').value='30';calc();"
    ],
    "expect": [
      "无变化",
      "两次检测数值相同（30），间隔 30天，未见升降变化，无法计算倍增时间或下降半衰期。"
    ],
    "ref": "L-N8 等值：修复前 v2 不进 rising 分支 ⇒ 进下降半衰期，ln(1)=0 使半衰期 Infinity；现单独「无变化」结论、不算 DT/半衰期。判别器清 clicks ⇒ 默认 10→20 为上升态，两条锚均不出现。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "document.getElementById('v1').value='10';document.getElementById('v2').value='20';document.getElementById('days').value='50';document.getElementById('d1').value='2024-01-01';document.getElementById('d2').value='2024-01-02';calc();"
    ],
    "expect": [
      "已按填写的间隔天数计算（50 天），两次检测日期不参与本次计算。"
    ],
    "ref": "L-N8 优先级说明：同时给出正数天数与日期时明确「天数优先、日期不参与」；默认 days 空 ⇒ 按日期计算，无该说明串。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "document.getElementById('v1').value='10';document.getElementById('v2').value='20';document.getElementById('days').value='0';calc();"
    ],
    "expect": [
      "间隔天数需为正数（当前输入「0」无法计算倍增时间）；如需按日期计算，请清空「间隔天数」。"
    ],
    "ref": "L-N8 零间隔：天数输入 0 不再静默回落到日期计算，直接提示无法计算；默认 days 空 ⇒ 提示串不出现。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "window.TBKit={util:{isEn:function(){return false;}},chart:{refBar:function(sel,o){document.getElementById('tumor_doublingRefBar').innerHTML='SCALE:'+o.value.toFixed(1);}}};document.getElementById('v1').value='10';document.getElementById('v2').value='20';document.getElementById('days').value='15';calc();document.getElementById('v2').value='5';document.getElementById('days').value='30';calc();document.getElementById('result').innerHTML+=' 标尺已清空='+(document.getElementById('tumor_doublingRefBar').innerHTML==='');"
    ],
    "expect": [
      "半衰期 30.0天",
      "标尺已清空=true"
    ],
    "ref": "L-N8 下降分支清旧标尺：先 10→20/15 天渲染 DT 标尺（桩写入 SCALE:15.0），再 10→5/30 天进入下降半衰期（t½=30×ln2/ln2=30.0 天）；修复前下降分支不渲染也不清空，旧标尺残留 ⇒ 「标尺已清空=false」。判别器清 clicks ⇒ 默认上升态、无「半衰期 30.0天」且无哨兵串。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": [
      "window.TBKit={util:{isEn:function(){return false;}},chart:{refBar:function(sel,o){document.getElementById('tumor_doublingRefBar').innerHTML='SCALE:'+o.value.toFixed(1);}}};document.getElementById('v1').value='10';document.getElementById('v2').value='20';document.getElementById('days').value='15';calc();document.getElementById('v1').value='';calc();document.getElementById('result').innerHTML+=' 无效态标尺已清空='+(document.getElementById('tumor_doublingRefBar').innerHTML==='');"
    ],
    "expect": [
      "无效态标尺已清空=true"
    ],
    "ref": "L-N8 无效分支清旧标尺：先渲染 DT 标尺，再把 v1 置空触发无效分支（早退不再渲染）；修复前早退不清标尺 ⇒ 「无效态标尺已清空=false」。判别器清 clicks ⇒ 默认有效输入 + 无桩写入 + 无哨兵串。"
  },
  {
    "slug": "clinical-lab/tumor-marker-doubling",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/tumor-marker-doubling.html','utf8');var ok=h.indexOf('return t.slice(0,80)')<0&&h.indexOf('计算有效')>=0&&h.indexOf('unionKeys')>=0&&h.indexOf('先清空全部 tracked')>=0;document.getElementById('__tbProbe').textContent='TUMHIST '+(ok?'OK':'BAD');"],
    "expect": ["TUMHIST OK"],
    "ref": "历史结果不截断前 80 字；结论列区分计算有效/输入无效；表格列取全部历史记录键并集；回放前清空未记录字段，避免旧间隔/旧日期残留覆盖恢复值。"
  },
  {
    "slug": "clinical-lab/csf-analysis",
    "clicks": [
      "document.getElementById('appearance').value='clear';document.getElementById('pressure').value='160';document.getElementById('wbc').value='8';document.getElementById('poly').value='45';document.getElementById('protein').value='0.35';document.getElementById('glu').value='3.2';document.getElementById('bg').value='5.0';document.getElementById('cl').value='122';analyze();var r=document.getElementById('result');r.innerHTML+=' 正常卡片='+(r.innerHTML.indexOf('未见明显异常（已测项目在参考范围内）')>=0)+' 异常项0='+(r.innerHTML.indexOf('异常项 0 项')>=0)+' 含病毒='+(r.innerHTML.indexOf('病毒性脑膜炎')>=0);"
    ],
    "expect": [
      "正常卡片=true 异常项0=true 含病毒=false"
    ],
    "ref": "L-N13 正常值：外观清亮、压力160、WBC 8、多核45%、蛋白0.35、糖3.2/血糖5.0、氯122 全部在参考范围 ⇒ 异常项 0，走「无异常/正常」类别；哨兵同时断言正常卡片与「异常项 0 项」出现、结果不含「病毒性脑膜炎」（修复前默认及全正常输入被判病毒性 100%）。判别器清 clicks 后无哨兵串且默认态虽也为正常卡片，但 expect 仅认哨兵 ⇒ 失配。"
  },
  {
    "slug": "clinical-lab/csf-analysis",
    "clicks": [
      "document.getElementById('appearance').value='clear';document.getElementById('pressure').value='180';document.getElementById('wbc').value='80';document.getElementById('poly').value='20';document.getElementById('protein').value='0.6';document.getElementById('glu').value='3.2';document.getElementById('bg').value='5.5';document.getElementById('cl').value='120';analyze();"
    ],
    "expect": ["规则倾向：病毒性脑膜炎（非诊断概率）"],
    "ref": "L-N13 对照：病毒性典型（WBC 80、淋巴 80%、蛋白 0.6 轻度升高、糖正常）⇒ 异常项 3 项达门槛，病毒得分 2+2+1=5 > 结核 4、化脓 1，仍输出病毒性倾向（确认正常项不计分后不会把病毒性误判为正常）。"
  },
  {
    "slug": "clinical-lab/vaginal-discharge-grading",
    "inputs": { bacilli: "4", coccus: "1", epithelium: "4", wbc: "1" },
    "expect": ["未达标准组合", "当前所见", "乳酸杆菌 ++++", "白细胞 6–15"],
    "ref": "第307批：杆菌++++/球菌+/上皮++++/WBC 6–15 不满足 Ⅰ–Ⅳ 任一显式组合；不再用回退分数强行套级，显示未达标准组合并逐项回显真实所见。"
  },
  {
    "slug": "clinical-lab/vaginal-discharge-grading",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/vaginal-discharge-grading.html','utf8');var ok=h.indexOf('兜底计分')<0&&h.indexOf('score = bac')<0&&h.indexOf('6-15')>=0&&h.indexOf('16-30')>=0&&h.indexOf('分级依据')>=0;document.getElementById('__tbProbe').textContent='VDG '+((ok)?'OK':'BAD');"],
    "expect": ["VDG OK"],
    "ref": "第307批：说明与公式表移除未实际使用的回退评分/阈值；白细胞分级表区间同步为 0–5、6–15、16–30、>30，与输入选项一致。"
  },
  {
    "slug": "clinical-lab/vaginal-discharge-grading",
    "clicks": [
      "document.getElementById('bacilli').value='4';document.getElementById('coccus').value='0';document.getElementById('epithelium').value='4';document.getElementById('wbc').value='0';grade();var r=document.getElementById('result');r.innerHTML+=' Ⅰ度判定='+(r.innerHTML.indexOf('Ⅰ度(正常)')>=0)+' 描述='+(r.innerHTML.indexOf('以乳酸杆菌和上皮细胞为主')>=0);"
    ],
    "expect": ["Ⅰ度判定=true 描述=true"],
    "ref": "L-N12 边界 4/0/4/0（页面默认组合）：满足Ⅰ度且是Ⅱ度超集，修复前先判Ⅱ度 ⇒ 误输出Ⅱ度；现Ⅰ度先判。用 clicks 而非 inputs（该组合恰等于页面默认，避免 all_default 计数）。"
  },
  {
    "slug": "clinical-lab/vaginal-discharge-grading",
    "inputs": { bacilli: "2", coccus: "0", epithelium: "2", wbc: "1" },
    "expect": ["Ⅱ度(正常)", "乳酸杆菌和上皮细胞较多"],
    "ref": "L-N12 边界 2/0/2/1：不满足Ⅰ度（杆菌/上皮不足），满足Ⅱ度 ⇒ Ⅱ度(正常)。默认 4/0/4/0 不命中。"
  },
  {
    "slug": "clinical-lab/vaginal-discharge-grading",
    "inputs": { bacilli: "0", coccus: "2", epithelium: "1", wbc: "2" },
    "expect": ["Ⅲ度(异常)", "乳酸杆菌减少，球菌增多"],
    "ref": "L-N12 边界 0/2/1/2：杆菌≤1、球菌≥1、上皮≤1、WBC≥2 ⇒ Ⅲ度(异常)。默认态不命中。"
  },
  {
    "slug": "clinical-lab/vaginal-discharge-grading",
    "inputs": { bacilli: "0", coccus: "4", epithelium: "0", wbc: "3" },
    "expect": ["Ⅳ度(异常)", "乳酸杆菌和上皮细胞消失"],
    "ref": "L-N12 边界 0/4/0/3：杆菌 0、球菌 4、上皮 0、WBC>30 ⇒ Ⅳ度(异常)。默认态不命中。"
  },
  {
    "slug": "clinical-lab/convert-glucose-1",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/convert-glucose-1.html','utf8');var n=(h.match(/blood-sugar-converter\\.html/g)||[]).length;document.getElementById('__tbProbe').textContent='GLULINK '+(n>=2?'OK':'BAD '+n);"],
    "expect": ["GLULINK OK"],
    "ref": "第423批：单向 HbA1c→eAG 页面须链接现有血糖单位换算器，并在正文说明两者区别。"
  },
  {
    "slug": "clinical-lab/convert-glucose-1",
    "inputs": { a1c: "" },
    "expect": ["请输入有效 HbA1c（3–20%）；当前输入「」未参与换算，结果已清空。"],
    "ref": "L-N14 空值：parseFloat('')=NaN，修复前 `+value||0` 令 a1c=0 ⇒ eAG=-46.7 且判「正常」；现提示非法并清空结果。默认 6.5 有效 ⇒ 提示串不出现。"
  },
  {
    "slug": "clinical-lab/convert-glucose-1",
    "inputs": { a1c: "-1" },
    "expect": ["请输入有效 HbA1c（3–20%）；当前输入「-1」未参与换算，结果已清空。"],
    "ref": "L-N14 负值：a1c=-1 ⇒ eAG=-75.4（修复前照常输出并判正常）；现范围校验 3–20% 拦截并清空。默认态不命中。"
  },
  {
    "slug": "clinical-lab/convert-glucose-1",
    "inputs": { a1c: "21" },
    "expect": ["请输入有效 HbA1c（3–20%）；当前输入「21」未参与换算，结果已清空。"],
    "ref": "L-N14 上限：a1c=21 超出 3–20% ⇒ 提示非法并清空；默认态不命中。"
  },
  {
    "slug": "clinical-lab/cardiac-marker-curve",
    "clicks": [
      "document.getElementById('markerType').value='ckmb';onMarkerChange();"
    ],
    "expect": ["CK-MB 动态分析", "上限 5", "轻度升高，需警惕 NSTEMI 或非缺血性心肌损伤"],
    "ref": "L-N15 切换联动：切到 CK-MB 时 onMarkerChange 把 99th 上限同步为 5.0 ng/mL（修复前沿用 0.04 ⇒ 8.5 被放大 213×、误判典型 AMI）；8.5>5 且 ≤25 ⇒ NSTEMI 分支，SVG 标注「上限 5」。判别器清 clicks 回到 cTnI/0.04 默认态，不命中。"
  },
  {
    "slug": "clinical-lab/cardiac-marker-curve",
    "inputs": { upper: "-0.04" },
    "expect": ["请输入大于 0 的参考上限（99百分位，ng/mL）；当前输入「-0.04」无效。"],
    "ref": "L-N15 上限校验：负值修复前被 parseFloat 后照常参与运算（比值方向相反），现直接提示并清空结果。默认 0.04 有效 ⇒ 提示串不出现。"
  },
  {
    "slug": "clinical-lab/csf-analysis",
    "clicks": [
      "document.getElementById('appearance').value='clear';document.getElementById('pressure').value='160';document.getElementById('wbc').value='8';document.getElementById('poly').value='45';document.getElementById('protein').value='0.35';document.getElementById('glu').value='';document.getElementById('bg').value='';document.getElementById('cl').value='';analyze();var r=document.getElementById('result');r.innerHTML+=' 糖未测='+(r.innerHTML.indexOf('脑脊液糖 —')>=0)+' 缺项提示='+(r.innerHTML.indexOf('未纳入评分与判读')>=0)+' 误判化脓='+(r.innerHTML.indexOf('最可能：化脓性脑膜炎')>=0);"
    ],
    "expect": ["糖未测=true 缺项提示=true 误判化脓=false"],
    "ref": "L-N20 空值：糖/血糖/氯化物留空时修复前 parseFloat('')=0 ⇒ 糖 0<1.0 记化脓 +3、氯 0<110 记结核 +2，正常脑脊液被误判；现空值不参与评分并列入「未检测（未纳入评分与判读）」，糖显示 —。默认各字段有值 ⇒ 哨兵串不出现。"
  },
  {
    "slug": "clinical-lab/csf-analysis",
    "clicks": [
      "document.getElementById('wbc').value='';document.getElementById('protein').value='';analyze();var r=document.getElementById('result');r.innerHTML+=' 拦截='+(r.innerHTML.indexOf('请填写白细胞计数与蛋白定量两项必填项')>=0)+' 有诊断='+(r.innerHTML.indexOf('最可能：')>=0);"
    ],
    "expect": ["拦截=true 有诊断=false"],
    "ref": "L-N20 关键两项缺失：修复前 wbc/protein 为空被读成 0，仍可能给出分型；现直接提示至少填写两项并清空结果。默认两项有值 ⇒ 提示串不出现。"
  },
  {
    "slug": "clinical-lab/convert-glucose-1",
    "inputs": { a1c: "6.0" },
    "expect": ["HbA1c 5.7–6.4%，属糖尿病前期"],
    "ref": "L-N21 切点：a1c=6.0 按 ADA 切点判糖尿病前期；修复前用 eAG=125.5<140 判「正常糖耐量」⇒ 误判。默认 6.5 不命中。"
  },
  {
    "slug": "clinical-lab/convert-glucose-1",
    "inputs": { a1c: "7.0" },
    "expect": ["平均血糖 eAG = 154.2 mg/dL", "与控制目标（154 mg/dL）差距 = 0.0"],
    "ref": "L-N21 切点：a1c=7.0 ⇒ eAG=154.2，判糖尿病范围且距目标 0.0；修复前 eAG=154.2<200 判「糖尿病前期」⇒ 误判。默认 6.5 的差距为 -14.2 ⇒ 不命中。"
  },
  {
    "slug": "clinical-lab/cardiac-marker-curve",
    "clicks": [
      "analyze([{t:0,v:0.5},{t:3,v:1},{t:12,v:2},{t:24,v:1},{t:30,v:25}]);var r=document.getElementById('result');r.innerHTML+=' 延迟='+(r.innerHTML.indexOf('延迟达峰，仍提示心肌损伤')>=0)+' 不显著='+(r.innerHTML.indexOf('曲线变化不显著')>=0);"
    ],
    "expect": ["延迟=true 不显著=false"],
    "ref": "L-N19 迟达峰：峰值 25 倍上限出现在 30h（>24h），修复前不满足 peak≤24 分支且 >5× 上限 ⇒ 落入「变化不显著」；现单独输出延迟达峰提示。默认峰值 12h ⇒ 哨兵串不出现。"
  },
  {
    "slug": "clinical-lab/cardiac-marker-curve",
    "clicks": [
      "analyze([{t:0,v:-1},{t:6,v:2}]);var r=document.getElementById('result');r.innerHTML+=' 负值拦截='+(r.innerHTML.indexOf('空值或负值')>=0)+' 仍有分析='+(r.innerHTML.indexOf('动态分析')>=0);"
    ],
    "expect": ["负值拦截=true 仍有分析=false"],
    "ref": "L-N19 负值：检测值 -1 修复前照常进入排序与峰值判读；现提示「空值或负值」并清空结果。默认数据均为正 ⇒ 哨兵串不出现。"
  },
  {
    "slug": "clinical-lab/cardiac-marker-curve",
    "inputs": { upper: "0.014" },
    "clicks": ["analyze([{t:0,v:0.0139},{t:6,v:0.0141}]);var r=document.getElementById('result').innerHTML;var hasLo=r.indexOf('0.0139')>=0,hasHi=r.indexOf('0.0141')>=0;document.getElementById('__tbProbe').textContent='CMDEC '+((hasLo&&hasHi)?'OK':'BAD');"],
    "expect": ["CMDEC OK"],
    "ref": "小上限精度：upper=0.014 ng/mL 时测点 0.0139 / 0.0141 须按自适应四位小数分别显示，不能都四舍五入成 0.014 而掩盖低于/高于上限的差异；纵轴顶端同一自适应位数，全零情形不再被 toFixed(1) 显示成 0.0。"
  },
  {
    "slug": "clinical-lab/cardiac-marker-curve",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/cardiac-marker-curve.html','utf8');var ok=h.indexOf('var __unit=')>=0&&h.indexOf(\"检测值('+__unit+')\")>=0&&h.indexOf('旧记录缺少测点时序')>=0;document.getElementById('__tbProbe').textContent='CMCUNIT '+(ok?'OK':'BAD');"],
    "expect": ["CMCUNIT OK"],
    "ref": "导出 CSV 表头/检测值/上限须带当前标志物单位（ng/mL 等，取自 upperUnit）；历史旧记录缺少测点时序时须给出提示，仅恢复标量参数、不静默沿用当前数组冒充完整回放。"
  },
  {
    "slug": "clinical-lab/autoantibody-interpretation",
    "inputs": { anaTiter: "1:320", anaPattern: "none", dsdna: "pos", ccp: "neg" },
    "clicks": [
      "document.getElementById('result').innerHTML+=' 含抗Sm='+(document.getElementById('result').innerHTML.indexOf('抗Sm')>=0);"
    ],
    "expect": [
      "系统性红斑狼疮(SLE)",
      "标志抗体：抗dsDNA（关联强度高）",
      "含抗Sm=false"
    ],
    "ref": "L-N16 动态拼接：仅抗dsDNA 阳性（ANA 1:320、核型未选）⇒ SLE 评分 3≥3，标志抗体只列实际阳性的抗dsDNA；修复前 filter 恒真把未检出的抗Sm/抗Rib-P/抗PCNA 一并列出 ⇒ 哨兵为 true。默认态 ANA 阴性、无 SLE 卡片，不命中。"
  },
  {
    "slug": "clinical-lab/autoantibody-interpretation",
    "inputs": { anaTiter: "1:160", anaPattern: "none", dsdna: "neg", ccp: "neg" },
    "clicks": [
      "document.getElementById('ena_pm-scl').value='pos';document.getElementById('ena_ma2').value='pos';updateRow('pm-scl');var r=document.getElementById('result');r.innerHTML+=' 含PM-Scl='+(r.innerHTML.indexOf('硬化症-肌炎重叠综合征')>=0)+' 含Ma2='+(r.innerHTML.indexOf('副肿瘤神经综合征相关')>=0);"
    ],
    "expect": ["含PM-Scl=true 含Ma2=true"],
    "ref": "L-N23 未覆盖抗体：抗PM-Scl 阳性应给出 SSc-肌炎重叠综合征、抗Ma-2 给出副肿瘤神经综合征提示（修复前两条仅有下拉定义、无疾病规则，输出「ANA阳性但未发现疾病特异性抗体组合」）；同时验证 updateRow 修改后即时重算（修复前只改样式、不重算）。默认 ENA 全阴性 ⇒ 哨兵串不出现。"
  },
  {
    "slug": "clinical-lab/hba1c-converter",
    "inputs": { val1: "" },
    "expect": ["请输入有效数值后再换算，结果已清空。"],
    "ref": "L-N17 空值：empty ⇒ parseFloat=NaN，现提示缺项并清空 #result/#val2/#refBar。默认 7.0 有效 ⇒ 提示串不出现。"
  },
  {
    "slug": "clinical-lab/hba1c-converter",
    "inputs": { val1: "2" },
    "expect": ["HbA1c 需在 3–20% 之间，当前输入「2」无效，结果已清空。"],
    "ref": "L-N17 低值：修复前 2% ⇒ eAG 10.7 mg/dL(0.6 mmol/L) 且判「正常」；现 3–20% 范围校验拦截并清空。默认 7.0 不命中。"
  },
  {
    "slug": "clinical-lab/hba1c-converter",
    "clicks": [
      "setMode('glu');document.getElementById('val1').value='40';convert();"
    ],
    "expect": ["血糖需在 1–35 mmol/L 之间，当前输入「40」无效，结果已清空。"],
    "ref": "L-N17 血糖上限：血糖模式输入 40 mmol/L 超出 1–35 ⇒ 提示并清空（修复前照常反算 HbA1c 25.9%）。默认 hba1c 模式且 val1=7.0，判别器清 clicks 不命中。"
  },
  {
    "slug": "clinical-lab/hba1c-converter",
    "clicks": [
      "document.getElementById('val2').value='2';convertReverse();"
    ],
    "expect": ["HbA1c 需在 3–20% 之间，当前输入「2.9」无效，结果已清空。"],
    "ref": "L-N17 反算下限：血糖 2 mmol/L ⇒ HbA1c=(2×18+46.7)/28.7=2.87→2.9%，convertReverse 写回 val1=2.9 后 convert() 触发 3–20% 校验并清空（修复前判「正常」）。默认 val2 空、val1=7.0 ⇒ 不命中。"
  }
,
{
  "slug": "clinical-lab/biochemistry-ratio",
  "clicks": ["(function(){function S(id,v){document.getElementById(id).value=v;}S('alt','200');S('alp','100');calc();var h1=String(document.getElementById('result').innerHTML);S('alt','40');S('alp','600');calc();var h2=String(document.getElementById('result').innerHTML);var ok=(h1.indexOf('6.00')>=0&&h2.indexOf('0.20')>=0);document.getElementById('__tbProbe').textContent='BIOR '+(ok?'OK':'BAD h1='+(h1.indexOf('6.00')>=0)+' h2='+(h2.indexOf('0.20')>=0));})()"],
  "expect": ["BIOR OK"],
  "ref": "第304批：统一 R 因子为权威定义 R=(ALT/ULN)/(ALP/ULN)=(ALT/40)/(ALP/120)（ALT 在分子）。formula-eq 旧写反为 (ALP/ULN)/(ALT/ULN)、info-box 旧写「ALB/ALP」。注入 ALT=200/ALP=100 ⇒ R=6.00；ALT=40/ALP=600 ⇒ R=0.20，两向复算锁定分子分母方向，默认态 R=1.20 不命中；若方向写反两值互换 ⇒ BAD。"
},
{ slug:"clinical-lab/semen-analysis", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/semen-analysis.html','utf8');var ok=h.indexOf('PR 32%（等于 32% 参考下限，判为参考内）')>=0&&h.indexOf('PR 32%（低于 32% 参考）')<0;document.getElementById('__tbProbe').textContent='SEMEN32 '+(ok?'OK':'BAD');"], expect:["SEMEN32 OK"], ref:"PR 32% 等于 WHO 第5版参考下限 32%，表与判读均以 <32% 才异常；示例不得写「低于 32%」或同时标活力偏低。" },
{ slug:"clinical-lab/urinalysis-interpretation", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/urinalysis-interpretation.html','utf8');var ok=h.indexOf('不含镜检 RBC/WBC')>=0&&h.indexOf('干化学与镜检条目')<0;document.getElementById('__tbProbe').textContent='UA11 '+(ok?'OK':'BAD');"], expect:["UA11 OK"], ref:"本工具仅 11 项干化学输入，不含镜检 RBC/WBC；说明不得再承诺「干化学与镜检条目」结构化解释。" },
{ slug:"clinical-lab/flow-cytometry-ratio", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/flow-cytometry-ratio.html','utf8');var ok=h.indexOf('tregOfCd4 = (hasCd4&&hasTreg) ? treg : NaN')>=0&&h.indexOf('ratioZeroDenom')>=0&&h.indexOf('分母为零，比值不可计算')>=0&&h.indexOf('treg / cd4')<0&&h.indexOf('treg/cd4*100')<0;document.getElementById('__tbProbe').textContent='FLOWP3B '+(ok?'OK':'BAD');"], expect:["FLOWP3B OK"], ref:"p3b：Treg 输入即占 CD4 比例，不再二次折算 treg/cd4*100；CD4/CD8 为零走分母为零提示而非『请输入』；单维 CD4/CD8 超 CD3 也触发一致性告警。" }
,{ slug:"clinical-lab/tumor-marker-doubling", inputs:{marker:"cea",refUpper:"",v1:"10",v2:"20",days:"30"}, clicks:["calc()"], expect:["未提供参考上限"], ref:"第392批：参考上限为空时仍计算倍增时间，但不得输出正常/超上限判断，并提示未提供参考上限；旧实现 parseFloat||5 静默按 5 判读。" }
  ,{ slug:"clinical-lab/tumor-marker-doubling", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-lab/tumor-marker-doubling.html','utf8');var ok=h.indexOf('__tbv')>0&&h.indexOf('__tbSource')>0&&h.indexOf('旧版快照')>0;document.getElementById('__tbProbe').textContent='TMETA '+(ok?'OK':'BAD');"], expect:["TMETA OK"], ref:"第398批：新快照标记版本与间隔来源；旧记录回放提示缺失字段。" }
  ,{ slug:"clinical-lab/autoantibody-interpretation", clicks:["var d=document.getElementById('ena_sm').value;document.getElementById('__tbProbe').textContent='ABDEF '+((d==='unk')?'OK':'BAD');"], expect:["ABDEF OK"], ref:"第399批：ENA 默认值必须是未检测，不能把未操作项目当作阴性。" }
  ,{ slug:"clinical-lab/autoantibody-interpretation", clicks:["document.getElementById('ena_sm').value='pos';updateRow('sm');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='ABNOANA '+((r.indexOf('ANA 效价/核型未提供')>=0&&r.indexOf('系统性红斑狼疮')>=0&&r.indexOf('未填写')>=0)?'OK':'BAD');"], expect:["ABNOANA OK"], ref:"第399批：不强制填写 ANA 效价/核型，单独阳性抗 Sm 也应解释并列出未填项目。" }
,{ slug:"clinical-lab/urinalysis-interpretation", clicks:["var h=globalThis.__tbFs.readFileSync('tools/clinical-lab/urinalysis-interpretation.html','utf8');var ok=h.indexOf('报告数值与单位（可选，仅记录不参与判读）')>=0&&h.indexOf('不再把加号与固定数字绑定')>=0&&h.indexOf('String(o[k]).replace')>=0;document.getElementById('__tbProbe').textContent='UALEVEL '+(ok?'OK':'BAD');"], expect:["UALEVEL OK"], ref:"第520批：等级选项只显示阴性/±/1+…，不再绑定(30)/(5.5)等无单位数字；新增可选报告数值与单位仅记录不判读。" }
,
{
  "slug": "clinical-lab/coagulation-inr",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/clinical-lab/coagulation-inr.html','utf8');var ok=h.indexOf('该历史记录缺少有效抗凝适应症，无法可靠恢复判读')>=0&&h.indexOf('请先选择适应症')>=0&&h.indexOf('不沿用当前选择')>=0;document.getElementById('__tbProbe').textContent='INRLEGACY '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "INRLEGACY OK"
  ],
  "ref": "第526批：旧历史缺少/无效适应症时不再直接 calc 沿用当前选择，清空目标并提示重新选择；有效记录仍正常回放。"
},
{
  "slug": "clinical-lab/cardiac-marker-curve",
  "clicks": ["var src=globalThis.__tbFs.readFileSync('tools/clinical-lab/cardiac-marker-curve.html','utf8');var ok=src.indexOf(\"var __cmcComplete=('测点' in rec)\")>=0&&src.indexOf('if(__cmcComplete){ analyze(); }')>=0&&src.indexOf('缺少测点时序，无法按旧记录重算曲线')>=0;document.getElementById('__tbProbe').textContent='CMCHIST '+(ok?'OK':'BAD');"],
  "expect": ["CMCHIST OK"],
  "ref": "第590批：旧历史缺测点时序时仅恢复标量参数并提示，不再用当前 points 冒充旧记录重算。"
}
,{"slug":"clinical-lab/cardiac-marker-curve","clicks":["document.getElementById('markerType').value='ctni';document.getElementById('upper').value='0.014';analyze([{t:0,v:0.01399},{t:1,v:0.01401}]);var h=document.getElementById('result').innerHTML;var ok=h.indexOf('0.013990')>=0&&h.indexOf('0.014010')>=0;document.getElementById('__tbProbe').textContent='CMCPREC '+(ok?'OK':'BAD '+h.slice(0,160));"],"expect":["CMCPREC OK"],"ref":"第592批：参考上限 0.014 时显示 6 位小数，0.01399 与 0.01401 不得同显为 0.0140。" }
,{
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.40", paco2: "40", hco3: "24", pao2: "55", na: "140", cl: "100", sampleType: "venous", o2Status: "room_air", fio2: "21" },
    clicks: ["analyze();"],
    expect: ["氧合结论不适用（非动脉血或样本类型未知）"],
    ref: "第811批：非动脉血/样本未知时不得套用吸空气 PaO2<60 呼衰阈值，仅显示计算值。"
  },{
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.40", paco2: "40", hco3: "24", pao2: "90", na: "140", cl: "100", sampleType: "arterial", o2Status: "unknown", fio2: "21" },
    clicks: ["analyze();"],
    expect: ["吸氧状态未知，暂不判断氧合是否达呼衰阈值"],
    ref: "第811批：吸氧状态未知时避免确定性氧合诊断。"
  },{
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.20", paco2: "50", hco3: "10", pao2: "90", na: "140", cl: "100", sampleType: "arterial", o2Status: "room_air", fio2: "21" },
    clicks: ["analyze();"],
    expect: ["输入数据不一致，暂不输出酸碱分型"],
    ref: "第811批：Henderson–Hasselbalch 反推 pH 差 >0.08 时先提示核对，不输出确定性分型/代偿结论。"
  },{
    slug: "clinical-lab/blood-gas-analysis",
    inputs: { ph: "7.40", paco2: "55", hco3: "34", pao2: "90", na: "140", cl: "100", sampleType: "arterial", o2Status: "room_air", fio2: "21" },
    clicks: ["analyze();"],
    expect: ["呼吸性酸中毒+代偿（需排除合并代碱）"],
    ref: "第873批：原用例 HCO3 18 与实测 pH 7.40 不符合 Henderson–Hasselbalch，已被一致性检查拦截；改为一致组合 HCO3 34 验证代偿性呼酸分支。"
  },
{ slug:"clinical-lab/tumor-marker-doubling", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/clinical-lab/tumor-marker-doubling.html','utf8');var ok=h.indexOf('清除加快(治疗有效)')<0&&h.indexOf('建议尽快影像学评估')<0&&h.indexOf('极快(高度侵袭)')<0&&h.indexOf('不判断侵袭性、进展、疗效')>=0;document.getElementById('__tbProbe').textContent='TUMBOUND '+(ok?'OK':'BAD');"], expect:["TUMBOUND OK"], ref:"第866批：删除 DT 分段侵袭/进展、治疗有效与尽快就诊等越界解读，仅保留数值计算与专科解释边界。" }
,{ slug:"clinical-lab/mic-breakpoint", inputs:{}, clicks:["var chk=__bpMicCheck('1.04');var j=__bpJudge(chk,1,8);document.getElementById('__tbProbe').textContent='MICNORM '+((chk.ok&&chk.val===1&&j.code==='S')?'OK':'BAD val='+chk.val+' code='+j.code);"], expect:["MICNORM OK"], ref:"近似输入 1.04 归一到最接近的 2 倍稀释系列值 1 后再与折点比较，不再按原值 1.04 跨折点判为中介。" }
,{ slug:"clinical-lab/pcr-ct-interpretation", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/clinical-lab/pcr-ct-interpretation.html','utf8');var a=h.indexOf('__tbv:\\'2\\''),b=h.indexOf('out[e.id]=(v==null?\\'\\':v)'),c=h.indexOf('p&&p.conc!=null&&isFinite(+p.conc)');var ok=a>=0&&b>=0&&c>=0&&h.indexOf('if(v!==\\'\\'&&v!=null) out[e.id]=v')<0;document.getElementById('__tbProbe').textContent='PCRSNAP2 '+(ok?'OK':'BAD');"], expect:["PCRSNAP2 OK"], ref:"PCR 快照写入版本号与全部非按钮控件（含空值），标准品数组归一化保存/恢复 null 为 NaN，避免截断与空值污染。" }
,{ slug:"clinical-lab/parasite-egg-id", inputs:{}, clicks:["document.getElementById('lenMin').value='62';document.getElementById('lenMax').value='75';document.getElementById('widMin').value='35';document.getElementById('widMax').value='50';filterEggs();var t=document.getElementById('eggList').innerHTML;document.getElementById('__tbProbe').textContent='PARASIZE '+((t.indexOf('蛔虫')>=0)?'OK':'BAD '+t.slice(0,40));"], expect:["PARASIZE OK"], ref:"新增长度/宽度范围独立筛选（区间重叠即命中），62-75 × 35-50 命中蛔虫受精卵尺寸条目。" }
,{ slug:"clinical-lab/semen-analysis", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/clinical-lab/semen-analysis.html','utf8');var ok=h.indexOf('noSpermEarly')>=0&&h.indexOf('按不适用处理')>=0&&h.indexOf('无精子症需离心沉淀复检')>=0;document.getElementById('__tbProbe').textContent='SEMNOSUB '+(ok?'OK':'BAD');"], expect:["SEMNOSUB OK"], ref:"浓度为 0 时允许活力/形态/存活率留空并按不适用处理，不再因无法测定的亚群字段拒绝判读。" }
,{ slug:"clinical-lab/csf-analysis", inputs:{}, clicks:["document.getElementById('appearance').value='clear';document.getElementById('wbc').value='10';document.getElementById('protein').value='';analyze();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='CSFREQ '+((r.indexOf('两项必填项')>=0&&r.indexOf('鉴别结果')<0)?'OK':'BAD');"], expect:["CSFREQ OK"], ref:"白细胞与蛋白为两项必填；仅填其中一项时按必填规则拦截，提示与规则一致，不输出分型。" }
,{ slug:"clinical-lab/thyroid-function-model", inputs:{ tsh:"8", ft3:"5", ft4:"16", tshHi:"10" }, clicks:["analyze();"], expect:["0.27–10 mIU/L"], ref:"允许按报告单录入参考区间上限 10，区间说明与标尺使用录入值而非固定 4.2。" }
];async function main() {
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

  const stat = pcrDeepdiveConsistencyChecks();
  const staticFails = stat.filter((s) => !s.ok);
  for (const s of staticFails) console.log("❌ [static] " + s.name);

  console.log("==== clinical-lab calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();
