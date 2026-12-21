#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
const path = require("path");
const ROLL_PATH = path.join(__dirname, "..", "tools", "paper", "roll-length.html");

// 2026-11-28 复核：不足一整圈但长度为正时，计算与复制都必须允许，
// 输出小数圈数；不得再用「无法形成有效缠绕层数」拒绝。
function rollLengthStaticChecks() {
  const src = fs.readFileSync(ROLL_PATH, "utf8");
  const body = (name) => {
    const i = src.indexOf("function " + name + "(");
    if (i < 0) return "";
    const j = src.indexOf("\nfunction ", i + 1);
    return src.slice(i, j < 0 ? src.length : j);
  };
  const calc = body("calcLen");
  const copy = body("copyResult");
  const render = body("__roll_lengthRender");
  const extras = body("__roll_lengthExtras");
  const calcGuard = /turns\s*=\s*\(D - d\) \/ \(2 \* t\)/.test(calc)
    && /turns\s*<\s*1/.test(calc);
  const copyGuard = !/无法形成有效缠绕层数/.test(copy);
  // 平均周长按连续圈数折算（长度 ÷ turns），不再用取整层数 layers 除。
  const avgCircGuard = /lengthMm\s*\/\s*turns/.test(calc) && !/lengthM\s*\/\s*layers/.test(calc);
  // 历史恢复后长度/直径两个模式都要重算。
  const restoreGuard = /calcLen\(\)/.test(render) && /calcDia\(\)/.test(render);
  // 历史结论由结构化有效标志驱动，无通过/未通过与二值趋势。
  const histGuard = !/__tbScore=__roll/.test(src) && !/en\?'Pass'/.test(src)
    && /__tbStatus='ok'/.test(src) && !/['\"]Validity trend['\"]|['\"]有效性趋势['\"]/.test(src)
    && /__rollValidLen/.test(src) && /__rollValidDia/.test(src);
  return [
    {
      name: "纸卷长度不足一圈仍按小数圈数输出且复制不拦截",
      ok: calcGuard && copyGuard,
    },
    {
      name: "平均周长按连续圈数折算，历史回放同时刷新长度与直径",
      ok: avgCircGuard && restoreGuard,
    },
    {
      name: "纸卷历史只记计算成功且无通过/未通过结论与二值趋势",
      ok: histGuard,
    },
  ];
}

const BASIS_PATH = path.join(__dirname, "..", "tools", "paper", "basis-weight.html");
function basisWeightStaticChecks() {
  const src = fs.readFileSync(BASIS_PATH, "utf8");
  const copy = src.slice(src.indexOf("function copyAll()"), src.indexOf("var refData"));
  // GSM 复制必须携带固定基准：500 张、889×1194mm 大度纸。
  const copyGuard = /500/.test(copy) && /889×1194/.test(copy) && /fixed basis/.test(copy);
  // 反算输入与规格控件同处令重标签页（knownReamKg 在 tab-ream 之后）。
  const reamTab = src.indexOf('id="tab-ream"');
  const reverse = src.indexOf('id="knownReamKg"');
  const reverseTabGuard = reamTab >= 0 && reverse > reamTab;
  // 历史结论结构化，无通过/未通过与二值趋势。
  const lbGuard = !/0\.895/.test(src) && /1\.170/.test(src);
  const histGuard = lbGuard && !/__tbScore=__basis/.test(src) && !/en\?'Pass'/.test(src)
    && /__tbStatus='ok'/.test(src) && !/['\"]Validity trend['\"]|['\"]有效性趋势['\"]/.test(src)
    && /__bwValidGsm/.test(src) && /__bwValidReam/.test(src);
  return [
    { name: "GSM 复制携带固定 500 张大度基准；反算位于令重标签页", ok: copyGuard && reverseTabGuard },
    { name: "克重历史只记计算成功且无通过/未通过结论与二值趋势；大度令重换算统一 1.170", ok: histGuard },
  ];
}

const PEEL_PATH = path.join(__dirname, "..", "tools", "paper", "strength-10.html");
function strength10StaticChecks() {
  const src = fs.readFileSync(PEEL_PATH, "utf8");
  const carbon = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "carbon-5.html"), "utf8");
  const peelGuard = /aria-label="剥离力 \(N\)"/.test(src) && /aria-label="试样宽度 \(mm\)"/.test(src)
    && !/swapValues\(\)/.test(src) && /onclick="resetAll\(\)"/.test(src)
    && /r\.value=''/.test(src) && /saveHistory\(A,B,isNaN\(R\)\?null:R\)/.test(src)
    && /__strength_10Snapshot=document\.getElementById\('res'\)\.innerText/.test(src)
    && /if\(!__strength_10Valid\|\|!__strength_10Snapshot/.test(src)
    && /r:\(r==null\?null:r\)/.test(src) && /restoreHistory\([^)]*,r\)/.test(src)
    && /__tbStatus='ok'/.test(src) && !/__tbScore/.test(src)
    && !/ISO 16260/.test(src) && /测试方法、角度、速度、基材与试样状态/.test(src);
  const carbonGuard = /aria-label="绝干浆量 \(kg\)"/.test(carbon) && /aria-label="加填率 \(%\)"/.test(carbon)
    && !/swapValues\(\)/.test(carbon) && /values:\{'v0':'800','v1':'15','v2':'70'\}/.test(carbon)
    && /r:r,time/.test(carbon) && /restoreHistory\([^)]*,r\)/.test(carbon)
    && /示例留着率可修改，默认 70%/.test(carbon) && /__tbStatus='ok'/.test(carbon) && !/__tbScore/.test(carbon);
  return [
    { name: "剥离强度：无障碍/无互换、历史含参考基准、复制与历史仅有效态输出", ok: peelGuard },
    { name: "填料添加：历史与预设含示例留着率、说明与输入口径一致、无通过未通过历史", ok: carbonGuard },
  ];
}

const CONC_PATH = path.join(__dirname, "..", "tools", "paper", "calc-concentration-1.html");
function concStaticChecks() {
  const src = fs.readFileSync(CONC_PATH, "utf8");
  // 体积按升数校验（无百分比上限），目标浓度才限 0–100%；说明与代码口径一致。
  const descGuard = /正的有限升数/.test(src) && /目标浓度可选，填写须 &gt;0 且 ≤100%/.test(src);
  // 旧历史缺失目标/体积按 null 存，摘要不拼百分号，回放回填空串。
  const histNullGuard = /h\.target==null/.test(src) && /h\.vol==null\?''/.test(src)
    && !/'%·目标'\+h\.target/.test(src) && /targetProvided\?target:null/.test(src);
  // TBKit 历史结构化状态，无通过/未通过与二值趋势。
  const tbGuard = !/__tbScore=__calc/.test(src) && !/en\?'Pass'/.test(src)
    && /__tbStatus='ok'/.test(src) && !/['\"]Validity trend['\"]|['\"]有效性趋势['\"]/.test(src) && /if\(!__concValid\) return;/.test(src);
  return [
    { name: "体积/目标浓度范围说明与校验口径分离；空目标历史不显示 null%", ok: descGuard && histNullGuard },
    { name: "浓度历史只记计算成功且无通过/未通过结论与二值趋势", ok: tbGuard },
  ];
}

const PULP_PATH = path.join(__dirname, "..", "tools", "paper", "pulp-yield.html");
function pulpYieldStaticChecks() {
  const src = fs.readFileSync(PULP_PATH, "utf8");
  // 超百警告按未舍入得率判断，不用 toFixed 后的值。
  const copyGuard = /yieldRaw>100/.test(src) && !/parseFloat\(yieldRate\)>100/.test(src);
  // 公式框/深水区不得仅凭得率直接归为机械浆/半化学浆/化学浆。
  const verdictGuard = !/高得率浆（机械浆）/.test(src) && !/属『化学浆』/.test(src)
    && /不能单独判定浆种/.test(src);
  const tbGuard = !/__tbScore=__pulp/.test(src) && !/en\?'Pass'/.test(src)
    && /__tbStatus='ok'/.test(src) && !/['\"]Validity trend['\"]|['\"]有效性趋势['\"]/.test(src) && /if\(!__yieldValid\) return;/.test(src);
  return [
    { name: "得率超百警告按未舍入值判断；说明不按得率直接定浆种", ok: copyGuard && verdictGuard },
    { name: "得率历史只记计算成功且无通过/未通过结论与二值趋势", ok: tbGuard },
  ];
}

const GRADE_PATH = path.join(__dirname, "..", "tools", "paper", "paper-grade.html");
function strengthStaticChecks() {
  const s9 = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "strength-9.html"), "utf8");
  const s1 = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "strength-1.html"), "utf8");
  const conc = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "calc-concentration-1.html"), "utf8");
  const moist = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "moisture-calc.html"), "utf8");
  const naipo = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "naipo-dingpo-zhishu.html"), "utf8");
  const det = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "detector-17.html"), "utf8");
  const carbon = fs.readFileSync(path.join(__dirname, "..", "tools", "paper", "carbon-5.html"), "utf8");
  return [
    { name: "纸浆浓度校验绝干率/体积/目标并声明纤维守恒", ok: /__concValid/.test(conc) && /dryPct>100/.test(conc) && /vol<=0/.test(conc) && /target<=0\|\|target>100/.test(conc) && /绝干纤维守恒/.test(conc) },
    { name: "水分阈值改为参考区间且复制复用校验", ok: /__moistureValid/.test(moist) && /文化用纸常见参考区间/.test(moist) && /不是所有纸种的标准限值/.test(moist) && /validateMoisture\(\)/.test(moist.slice(moist.indexOf('function copyResult'), moist.indexOf('var refData'))) },
    { name: "水分预设成对更新湿重与绝干重、不制造干重>湿重", ok: /"dryWeight":"46"/.test(moist) && /"dryWeight":"138"/.test(moist) && /"dryWeight":"184"/.test(moist) && !/\"dryWeight\":\"92\"/.test(moist) },
    { name: "耐破移除跨量纲互换并统一标签与校验", ok: !/swapValues|互换 A\/B|评分 A|评分 B/.test(naipo) && /__naipoValid/.test(naipo) && /耐破度须大于 0/.test(naipo) && /纸样定量须大于 0/.test(naipo) && /不是标准限值/.test(naipo) },
    { name: "纸病改为参考阈值、严格校验并禁止无效复制", ok: !/GB\/T|15442|不合格品|合格品/.test(det) && /__detValid/.test(det) && /__dNum/.test(det) && /单项超出参考阈值/.test(det) && /不能为负/.test(det) && /area<=0/.test(det) && /非国家标准合格判定/.test(det) && /__detValid\)\{ToolBox\.showToast/.test(det) },
    { name: "撕裂页移除跨量纲互换与固定1.5倍结论", ok: !/1\.5|swapValues|互换 A\/B/.test(s9) && /撕裂力（实测，mN）/.test(s9) && /纸样定量（g\/m²）/.test(s9) },
    { name: "纸箱抗压区分计算与堆码有效性并保存ECT模式", ok: /baseValid/.test(s1) && /stackValid/.test(s1) && /ectMode/.test(s1) && /ectDirect/.test(s1) && /未保存 ECT 输入模式/.test(s1) },
    { name: "纸箱抗压失败重置有效标志、复制用快照、直接模式豁免系数", ok: /__s1Snapshot/.test(s1) && /__s1Valid=false;__s1Snapshot='';/.test(s1) && /if\(ectMode==='estimate'\)\{/.test(s1) && !/\[L,W,dMm,eff\]/.test(s1) && /__s1Snapshot=document\.getElementById/.test(s1) && /ToolBox\.copyText\(__s1Snapshot\)/.test(s1) },
    { name: "填料添加无效态重置快照、复制只取成功结果", ok: /__carbon_5Snapshot/.test(carbon) && /__carbon_5Valid=false;__carbon_5Snapshot='';/.test(carbon) && /__carbon_5Snapshot=document\.getElementById/.test(carbon) && /ToolBox\.copyText\(__carbon_5Snapshot\)/.test(carbon) },
    { name: "耐破历史只记计算成功且无通过/未通过结论", ok: /if\(!__naipoValid\) return;/.test(naipo) && !/__tbScore=__naipo/.test(naipo) && !/en\?'Pass'/.test(naipo) && /__tbStatus='ok'/.test(naipo) && /计算成功/.test(naipo) && !/['\"]Validity trend['\"]|['\"]有效性趋势['\"]/.test(naipo) },
    { name: "撕裂历史只记计算成功、回放恢复自定义参考值", ok: /if\(!__strength9Valid\) return;/.test(s9) && !/__tbScore=__strength/.test(s9) && !/en\?'Pass'/.test(s9) && /saveHistory\(A,B,refRaw\)/.test(s9) && /refEl\.value=/.test(s9) && /__tbStatus='ok'/.test(s9) },
    { name: "纸病历史按结构化状态标注且无通过结论", ok: /var __detStatus='invalid'/.test(det) && /rec\.__tbStatus=__detStatus/.test(det) && !/__tbScore=__detector/.test(det) && !/en\?'Pass'/.test(det) && /__detStatusLabel/.test(det) && /未检出/.test(det) && /尺寸未知/.test(det) },
  ];
}
function paperGradeStaticChecks() {
  const src = fs.readFileSync(GRADE_PATH, "utf8");
  const filter = src.slice(src.indexOf("function filterTable()"), src.indexOf("</script>", src.indexOf("function filterTable()")));
  const exp = src.slice(src.indexOf("window.__pgExport=function()"), src.indexOf("function __pgFillTabs", src.indexOf("window.__pgExport=function()")));
  return [
    { name: "纸种搜索纳入分类标题并处理空态", ok: /catMatch/.test(filter) && /g\.name/.test(filter) && /pgEmpty/.test(filter) && /cat\.style\.display/.test(filter) },
    { name: "导出改为带指标名和单位的长表", ok: /Paper type/.test(exp) && /Metric/.test(exp) && /Unit/.test(exp) && /Coating deviation/.test(exp) && /Basis weight/.test(exp) && /Bursting strength/.test(exp) && !/Cross-direction fold/.test(exp) },
    { name: "等级表文案走双语映射、表格/图表/导出同源渲染", ok: /var PG_T\s*=/.test(src) && /function __pgRenderTables\(\)/.test(src) && /labels:\[.*\]\.map\(pgT\)/.test(src) && /pgT\(r\[0\]\)/.test(src) && /pgT\(r\[r\.length-1\]\)/.test(src) && /__pgRenderTables\(\)/.test(src) },
  ];
}

const CASES = [
{
  "slug": "paper/basis-weight",
  "inputs": {
    "gsmInput": "120",
    "reamGsm": "70"
  },
  "expect": [ "120.0 g/m²" ],
  "ref": "auto-restore"
},
{
  clicks: ["calc()"],
  "slug": "paper/detector-17",
  "inputs": {
    "defSize": "5.5",
    "defPerSqm": "8",
    "area": "10"
  },
  "expect": [ "参考阈值" ],
  "ref": "纸病结果改为参考阈值口径"
},
{
  "slug": "paper/moisture-calc",
  "inputs": {
    "wetWeight": "150",
    "dryWeight": "92"
  },
  "expect": [
    "38.67%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "paper/pulp-yield",
  "inputs": {
    "rawInput": "1500",
    "pulpInput": "480"
  },
  "expect": [
    "0.3200"
  ],
  "ref": "auto-restore"
},
{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": {
    "outerDia": "1500",
    "coreDia": "76",
    "paperThk": "0.1",
    "targetLen": "500",
    "coreDia2": "76",
    "paperThk2": "0.1"
  },
  "expect": [
    "17626094"
  ],
  "ref": "auto-restore"
},
{
  "slug": "paper/calc-concentration-1",
  "inputs": {
    "wet": "750",
    "dry": "20",
    "vol": "480",
    "target": "3"
  },
  "expect": [
    "4250.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "paper/carbon-5",
  "inputs": {
    "v0": "1000",
    "v1": "20"
  },
  "expect": [
    "12.28%",
    "0.1400",
    "16.67%"
  ],
  "ref": "v0=1000,v1=20 → 成纸灰分=0.7×20/(100+0.7×20)×100=12.28%、填料纤维比 0.7×20/100=0.1400、加入量占比 200/1200=16.67%（默认 800/15 → 9.50%/0.1050/13.04%；swap 84.85%/5.6000/90.91%，均不重合；第 1/2 行 200.00/140.00 为对称量，不作 expect）"
},
{
  "slug": "paper/carbon-5",
  "inputs": {"v0": ""},
  "expect": ["绝干浆量"],
  "ref": "绝干浆量留空必须报错，复制不得把错误提示当结果。"
},
{
  "slug": "paper/naipo-dingpo-zhishu",
  "inputs": {
    "v0": "350",
    "v1": "80"
  },
  "expect": [
    "4.375",
    "3.57",
    "45.83%"
  ],
  "ref": "v0=350,v1=80 → 耐破指数=350/80=4.375 kPa·m²/g、换算 350×0.0102=3.57 kgf/cm²、相对 3.0 基准 (4.375-3)/3×100=45.83%（默认 250/60 → 4.167/2.55/38.89%；swap 0.240/0.61/-92.00%，均不重合）"
},
{
  "slug": "paper/strength-1",
  "inputs": {
    "rctFace": "6000",
    "rctLiner": "4000",
    "rctMed": "2500",
    "d": "3.6",
    "eff": "0.5",
    "ectDirect": "",
    "L": "400",
    "W": "300",
    "H": "300",
    "sf": "3",
    "boxWt": "15"
  },
  "expect": [
    "(6000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "paper/strength-10",
  "inputs": {
    "v0": "180",
    "v1": "75"
  },
  "expect": [
    "2400.0",
    "2.4000",
    "24.00"
  ],
  "ref": "v0=180,v1=75 → 剥离强度=180×1000/75=2400.0 N/m、2.4000 kN/m、每厘米 24.00 N/cm；参考基准留空，不再输出 1.0 kN/m 富余度（默认 100/50 → 2000.0/2.0000/20.00）"
},
{
  "slug": "paper/strength-9",
  "inputs": {
    "v0": "750",
    "v1": "80"
  },
  "expect": [
    "9.375",
    "937.5",
    "17.19%"
  ],
  "ref": "v0=750,v1=80 → 撕裂指数=750/80=9.375 mN·m²/g、每 100 g/m² 归一化 937.5 mN、相对 8.0 基准 (9.375-8)/8×100=17.19%（默认 500/60 → 8.333/833.3/4.17%；swap 0.120/12.0/-98.50%，均不重合）"
},
{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": { "targetLen": "500", "coreDia2": "-76", "paperThk2": "0.1" },
  "expect": ["纸芯外径不能留空，且需为 ≥0 的数值"],
  "ref": "12-K6：负纸芯内径旧实现仍算 D=263.5 mm、壁厚 169.8 mm、层数 1698；现在拒绝。默认纸芯 76 合法不出现该文案。"
},
{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": { "targetLen": "600", "coreDia2": "100", "paperThk2": "0.15" },
  "expect": ["353.0 mm"],
  "ref": "12-K6 回归（避开默认 500/76/0.1）：D=√(4×0.15×600000/π+100²)=√124591.56=353.0 mm。"
},
{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": { "outerDia": "130", "coreDia": "100", "paperThk": "10" },
  "expect": ["0.54 m", "361"],
  "ref": "圈数 1.5（不足取整 2 层）：长度 π(130²−100²)/(4×10)=541.92mm=0.54m；平均周长=长度÷连续圈数=361.28mm（旧实现除以 2 层得 271mm，小于纸芯周长 314mm）。"
},
{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": { "outerDia": "100", "coreDia": "-10", "paperThk": "0.1" },
  "expect": ["纸芯外径需≥0"],
  "ref": "12-K6 续：calcLen 旧实现只校验 D>d 与 t>0，负纸芯照样算出长度；现拒绝并提示纸芯内径 ≥0。"
},
{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": { "outerDia": "100", "coreDia": "99.5", "paperThk": "1" },
  "expect": ["0.08 m", "0.25 圈"],
  "ref": "外径与纸芯差 0.5 mm、纸厚 1 mm ⇒ 0.25 圈（不足一整圈），连续面积模型长度 π×(100²−99.5²)/(4×1)=78.54 mm=0.08 m；正长度不得拒绝。"
},
{ slug:"paper/detector-17", inputs:{"defSize":"","defPerSqm":"","area":""}, expect:["请完整填写最大缺陷尺寸"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{
  "slug": "paper/roll-length",
  "clicks": ["document.getElementById('outerDia').value='200';document.getElementById('coreDia').value='';document.getElementById('paperThk').value='0.1';calcLen();document.getElementById('__tbProbe').textContent=document.getElementById('lenResult').innerText;"],
  "expect": ["纸芯外径不能留空"],
  "ref": "清空纸芯不得按 0 计算；必须明确输入 0 才允许无缝纸芯。"
},
{
  "slug": "paper/pulp-yield",
  "clicks": ["document.getElementById('rawInput').value='1000';document.getElementById('pulpInput').value='';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerText;"],
  "expect": ["必须是有限数值"],
  "ref": "纸浆重量留空不得按 0 输出 0% 得率。"
},
{
  "slug": "paper/pulp-yield",
  "clicks": ["document.getElementById('rawInput').value='1000';document.getElementById('pulpInput').value='-50';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerText;"],
  "expect": ["纸浆重量不能为负"],
  "ref": "负纸浆重量不得得到负得率。"
},
{
  "slug": "paper/pulp-yield",
  "clicks": ["document.getElementById('rawInput').value='1000';document.getElementById('pulpInput').value='480';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerText;"],
  "expect": ["中低得率区间（40–60%）","不能单独判定浆种"],
  "ref": "48% 只给得率区间，不再宣称是化学浆。"
},
{
  "slug": "paper/pulp-yield",
  "clicks": ["document.getElementById('rawInput').value='100';document.getElementById('pulpInput').value='100.004';calc();document.getElementById('__tbProbe').textContent=document.getElementById('result').innerText;"],
  "expect": ["超过 100%"],
  "ref": "100.004% 未舍入即超百，主结果必须警告；复制同样按未舍入值带警告。"
},
{
  "slug": "paper/basis-weight",
  "clicks": ["document.getElementById('knownReamKg').value='12.5';calcReverseGsm();document.getElementById('__tbProbe').textContent=document.getElementById('reverseResult').innerText;"],
  "expect": ["29.09 g/m²"],
  "ref": "787×1092mm、500 张/令，12.5kg 反算 12.5×1000/(0.787×1.092×500)=29.09 g/m²。"
},
{
  "slug": "paper/strength-9",
  "clicks": ["document.getElementById('v0').value='-5';document.getElementById('v1').value='60';calc();document.getElementById('__tbProbe').textContent=document.getElementById('res').innerText;"],
  "expect": ["撕裂力不能为负"],
  "ref": "负撕裂力不得得到负指数；旧实现仍可计算。"
},
{
  "slug": "paper/strength-1",
  "inputs": {"sf":"0"},
  "expect": ["堆码参数不完整", "最大堆码层数"],
  "ref": "安全系数为 0 时仍可给出 ECT/BCT，但不得给出安全载荷与堆码结论，也不得保存历史。"
},
{
  "slug": "paper/strength-1",
  "inputs": {"boxWt":"0"},
  "expect": ["堆码参数不完整"],
  "ref": "箱重为 0 时不得显示最大堆码层数 1 的假安全结论。"
},
{
  "slug": "paper/calc-concentration-1",
  "inputs": {"dry":"120"},
  "expect": ["≤100%"],
  "ref": "绝干率超过 100% 必须拒绝，不得算出比湿浆还重的绝干纤维。"
},
{
  "slug": "paper/calc-concentration-1",
  "inputs": {"vol":"0"},
  "expect": ["正的有限升数"],
  "ref": "体积填 0 不得静默按 0 跳过体积浓度。"
},
{
  "slug": "paper/moisture-calc",
  "inputs": {"wetWeight":"","dryWeight":"92"},
  "expect": ["请填写有效的湿重与绝干重"],
  "ref": "湿重留空不得按 0 计算。"
},
{
  "slug": "paper/moisture-calc",
  "inputs": {"wetWeight":"90","dryWeight":"95"},
  "expect": ["干重不应大于湿重"],
  "ref": "干重大于湿重时不得输出负含水率。"
},
{
  "slug": "paper/naipo-dingpo-zhishu",
  "inputs": {"v0":"0","v1":"60"},
  "expect": ["耐破度须大于 0"],
  "ref": "耐破度 0 不得得到 0 指数与 -100% 偏差的伪结果。"
},
{
  "slug": "paper/naipo-dingpo-zhishu",
  "inputs": {"v0":"250","v1":"0"},
  "expect": ["分母，不能为 0"],
  "ref": "定量 0 不得触发除零（通用分母守卫）。"
},


{
  clicks: ["calc()"],
  "slug": "paper/detector-17",
  "inputs": {"defSize":"2.5","defPerSqm":"8","area":"10"},
  "expect": ["两项均超出参考阈值"],
  "ref": "尺寸与密度均超阈值时提示两项均超出，不再写不合格品。"
},
{
  clicks: ["calc()"],
  "slug": "paper/detector-17",
  "inputs": {"defSize":"5","defPerSqm":"3","area":"10"},
  "expect": ["单项超出参考阈值"],
  "ref": "仅尺寸超阈值时不得判为参考优等/参考一等。"
},

{
  clicks: ["calcLen()"],
  "slug": "paper/roll-length",
  "inputs": {"outerDia":"1000","coreDia":"100","paperThk":"0.1"},
  "expect": ["7775442"],
  "ref": "纸芯外径 100mm：π×(1000²−100²)/(4×0.1)≈7775442 mm；旧 76mm 内径为 7808621，不同。"
},
{
  "slug": "paper/strength-10",
  "inputs": {"v0":"180","v1":"75","v2":"1.2"},
  "expect": ["100.00%","参考基准由你填写"],
  "ref": "自填 1.2 kN/m：(2.4/1.2−1)×100=100.00%，且明确为用户自填、非通用标准。"
},
{
  "slug": "paper/strength-10",
  "inputs": {"v0":"-5","v1":"50"},
  "expect": ["剥离力」须不小于 0"],
  "ref": "负剥离力必须拒绝，不再算出负强度。"
},
{
  "slug": "paper/basis-weight",
  "clicks": ["document.getElementById('knownReamKg').value='12.5';calcReverseGsm();document.getElementById('reamSize').value='a4';document.getElementById('reamSize').dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('__tbProbe').textContent=document.getElementById('reverseResult').innerText;"],
  "expect": ["g/m²"],
  "ref": "反算后切换规格，反算区必须自动重算（A4 面积变化，结果不再是 29.09）。"
},
{
  "slug": "paper/carbon-5",
  "inputs": {"v0":"800","v1":"-10","v2":"70"},
  "expect": ["加填率」须不小于 0"],
  "ref": "负加填率必须拒绝，不再得到 -80kg 的伪结果。"
},
{
  "slug": "paper/strength-1",
  "inputs": {"rctFace":"","rctLiner":"4000","rctMed":"2500"},
  "expect": ["估算模式须完整填写三项环压值"],
  "ref": "估算模式清空面纸环压不得再按 0 计算，必须提示补填或改用直接 ECT。"
},
{
  "slug": "paper/strength-1",
  "inputs": {"rctFace":"","rctLiner":"","rctMed":"","ectDirect":"7000"},
  "expect": ["直接输入 7000"],
  "ref": "直接 ECT 模式完全忽略三项环压；环压留空仍可算 BCT。"
},
{
  "slug": "paper/strength-1",
  "inputs": {"rctFace":"","rctLiner":"","rctMed":"","ectDirect":"7000","eff":""},
  "expect": ["直接输入 7000"],
  "ref": "直接 ECT 模式不使用换算系数，系数留空不应阻断 BCT。"
},
{
  clicks: ["calc()"],
  "slug": "paper/detector-17",
  "inputs": {"defState":"measured","defSize":"2.5","defPerSqm":"0","area":"10"},
  "expect": ["相互矛盾"],
  "ref": "尺寸>0 而密度=0 必须拒绝，不生成等级。"
},
{
  clicks: ["calc()"],
  "slug": "paper/detector-17",
  "inputs": {"defState":"none","defSize":"0","defPerSqm":"0","area":"10"},
  "expect": ["不生成参考等级","未检出"],
  "ref": "未检出明确记录 0/0，只说明未检出，不生成等级。"
},
{
  clicks: ["calc()"],
  "slug": "paper/detector-17",
  "inputs": {"defState":"unknown","defSize":"0","defPerSqm":"12","area":"10"},
  "expect": ["尺寸未知","不生成参考等级"],
  "ref": "尺寸未知只输出估计缺陷数，不硬凑 0 尺寸等级。"
},

];

async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { clicks: ["calc()"], slug: "paper/strength-10",
    inputs: { v0:"", v1:"50", v2:"1.0" },
    expect: ["「剥离力」不能为空"], ref: "剥离力空值必须拒绝且不输出有效快照。" },
  { clicks: ["calc()"], slug: "paper/strength-10",
    inputs: { v0:"100", v1:"50", v2:"1.0" },
    expect: ["2000.0", "相对自填基准富余度", "基材与试样状态"], ref: "剥离强度换算与用户自填基准比较，不带通用默认阈值。" },
  { clicks: ["calc()"], slug: "paper/carbon-5",
    inputs: { v0:"800", v1:"15", v2:"50" },
    expect: ["120.00", "60.00"], ref: "示例留着率改为 50% 时留在量随之变化，不可沿用固定 70%。" },
  { slug: "paper/carbon-5",
    inputs: { v0:"1e308", v1:"20", v2:"70" },
    clicks: ["calc();var snap=(typeof __carbon_5Snapshot==='string')?__carbon_5Snapshot:'';var ok=(typeof __carbon_5Valid!=='undefined')&&__carbon_5Valid===false&&snap==='';document.getElementById('__tbProbe').textContent='PAPEROVF '+((ok)?'OK':'BAD valid='+(typeof __carbon_5Valid)+' snap='+snap.slice(0,30));"],
    expect: ["PAPEROVF OK"],
    ref: "复核失败：1e308×20% 溢出仍置有效并复制。现先计算全部派生量并逐一 isFinite，溢出即 fail 清空有效态和快照，不保存历史。" },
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

  const stat = strength10StaticChecks().concat(rollLengthStaticChecks()).concat(basisWeightStaticChecks()).concat(concStaticChecks()).concat(pulpYieldStaticChecks()).concat(paperGradeStaticChecks()).concat(strengthStaticChecks());
  const staticFails = stat.filter((s) => !s.ok);
  for (const s of staticFails) console.log("❌ [static] " + s.name);

  console.log("==== paper calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();
