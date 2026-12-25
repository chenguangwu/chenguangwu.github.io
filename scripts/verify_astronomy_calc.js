#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
globalThis.__tbRoot = process.cwd();
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{ "slug":"astronomy/atmospheric-refraction", "inputs":{"h":"5"}, "clicks":["globalThis.TBKit={chart:{line:function(sel,opt){var a=opt.series[0].data;document.getElementById('__tbProbe').textContent='CHART '+a[0]+' '+a[1]+' '+a[18];}}};__atrfChart()"], "expect":["CHART 34.433 9.92 0"], "ref":"图表视高度 0、5、90 度分别与反求主结果一致。" },
{
    "slug": "astronomy/observation-conditions",
    "clicks": ["var oldEn=__plIsEn;__plIsEn=function(){return false};calcPlanets(2026,6,21,90);var zh=String(document.getElementById('planetVisibility').innerHTML);__plIsEn=function(){return true};calcPlanets(2026,6,21,-90);var en=String(document.getElementById('planetVisibility').innerHTML);__plIsEn=oldEn;document.getElementById('__tbProbe').textContent='ASTROWORD '+(/木星/.test(zh)&&/土星/.test(zh)&&/距角偏小/.test(zh)&&/距角较大/.test(zh)&&!/不可见|条件良好|整夜可见/.test(zh)&&/Jupiter/.test(en)&&/Saturn/.test(en)&&/Small elongation/.test(en)&&/Large elongation/.test(en)&&!/Not visible|Good conditions|visible all night/.test(en)?'OK':'BAD');"],
    "expect": ["ASTROWORD OK"],
    "ref": "复核真实行星表在南北极的中英文距角评价，不以距角推断当地可见或观测条件。"
  },
{
    "slug": "astronomy/observation-conditions",
    "clicks": ["calcPlanets(2024,1,1,39.9);var h=String(document.getElementById('planetVisibility').innerHTML);document.getElementById('__tbProbe').textContent='ASTROHON '+(h.indexOf('距角评价')>=0&&h.indexOf('整夜可见')<0&&h.indexOf('距角偏小')>=0?'OK':'BAD');"],
    "expect": ["ASTROHON OK"],
    "ref": "复核失败重做·行星表冒称当地可见：旧表头『观测评价』且结论写『接近冲日·整夜可见』，但 calcPlanets 只用日期与地心黄经距角、与经纬度无关。修复后表头改『距角评价』、结论文案中性化为『距角有利/距角偏小』，表格说明明确为地心距角且与观测地无关。修复前 BAD。默认态无探针串 ⇒ 零逃生。"
  },
{
    "slug": "astronomy/observation-conditions",
    "clicks": ["calcPlanets(2024,1,1,90);var a=String(document.getElementById('planetVisibility').innerHTML);calcPlanets(2024,1,1,0);var b=String(document.getElementById('planetVisibility').innerHTML);document.getElementById('__tbProbe').textContent='ASTROLOC '+(a.indexOf('极圈内')>=0&&a.indexOf('90.0°')>=0&&b.indexOf('极圈内')<0?'OK':'BAD');"],
    "expect": ["ASTROLOC OK"],
    "ref": "复核失败重做·同一天改坐标行星表完全一致：修复后 calcPlanets 接收纬度，极圈(|lat|>=66.56°)时追加位置相关的『极昼/极夜由当地太阳高度主导』提示，非极圈不追加。用例注入纬度 90 与 0 各算一次：修复前两者都无提示 BAD、修复后北极有提示且赤道无提示 OK。默认态无探针串 ⇒ 零逃生。"
  },
{
  "slug": "astronomy/apparent-magnitude-distance",
  "inputs": {
    "m": "4",
    "M": "1"
  },
  "expect": [
    "129.863"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/atmospheric-refraction",
  "inputs": {
    "h": "45"
  },
  "expect": [
    "0.0169",
    "44.9831"
  ],
  "ref": "视高度 45° 数值反求真高度 44.9831°，折射约 1.0133′。"
},
{
  "slug": "astronomy/atmospheric-refraction",
  "inputs": {
    "h": "-5"
  },
  "expect": [
    "视高度角需填写 0–90° 的有效数值"
  ],
  "ref": "新增回归：负高度角曾被当作有效输入直接算（-5° 时公式仍返回数值）。现应提示并拒绝计算；默认 30° 不出现该提示"
},
{
  "slug": "astronomy/atmospheric-refraction",
  "clicks": ["var fs=globalThis.__tbFs,root=globalThis.__tbRoot;function rd(p){try{return fs.readFileSync(root+'/'+p,'utf8')}catch(e){return ''}};var html=rd('tools/astronomy/atmospheric-refraction.html'),zh=rd('i18n/tools/astronomy.json'),ov=rd('i18n/tools/_en_override.json'),en=rd('i18n/tools/en/astronomy/atmospheric-refraction.json');var ok=html.indexOf('输入天体真高度角，用Bennett近似公式')<0&&html.indexOf('Bennett 近似')<0&&html.indexOf('地平高度角')<0&&html.indexOf('Saemundsson')>=0&&html.indexOf('视高度角')>=0&&zh.indexOf('输入观测视高度角')>=0&&zh.indexOf('Saemundsson')>=0&&zh.indexOf('Bennett')<0&&ov.indexOf('astronomy/atmospheric-refraction')>=0&&ov.indexOf('Atmospheric Refraction Calculator for Apparent Altitude')>=0&&ov.indexOf('Saemundsson')>=0&&en.indexOf('Bennett')<0&&en.indexOf('True altitude angle (degrees)')<0&&en.indexOf('地平高度角')<0;document.getElementById('__tbProbe').textContent='ATRFMETA '+(ok?'OK':'BAD');"],
  "expect": ["ATRFMETA OK"],
  "ref": "N105/N106 源码形态回归：公式系数属于 Saemundsson 且页面输入为观测视高度角，实际先反求真高度；meta/og/JSON-LD、中文 i18n 源、英文覆盖与英译词典不得再残留 Bennett 署名、真高度角输入或地平高度角旧口径。默认态无探针串，零逃生。"
},

{
  "slug": "astronomy/convert-18",
  "inputs": { "val": "540", "mode": "p2h" },
  "expect": ["海拔 h = 5003.5 m"],
  "ref": "气压 540 hPa → 海拔=44330·(1−(540/1013.25)^(1/5.255))=5003.5 m（默认 1013.25 得 0.0 m，注入态不重合）"
},
{
  "slug": "astronomy/convert-18",
  "inputs": { "val": "5360", "mode": "h2p" },
  "expect": ["气压 P = 514.76 hPa"],
  "ref": "海拔 5360 m → 气压=1013.25·(1−5360/44330)^5.255=514.76 hPa"
},
{
  "slug": "astronomy/convert-18",
  "inputs": { "val": "0", "mode": "h2p" },
  "expect": ["气压 P = 1013.25 hPa"],
  "ref": "零海拔是合法值：0 m → 气压=1013.25·(1−0/44330)^5.255=1013.25 hPa；旧 `+value||0` 虽把 0 当 0，但空输入也走同一结果，无法区分。"
},
{
  "slug": "astronomy/convert-18",
  "inputs": { "val": "", "mode": "h2p" },
  "expect": ["请填写气压或海拔后再计算"],
  "ref": "空输入先提示，不得把空字符串当作海平面 0 米而输出 1013.25 hPa。"
},
{
  "slug": "astronomy/crater-estimator",
  "inputs": {
    "diameter": "150",
    "density": "3000",
    "velocity": "20",
    "angle": "45"
  },
  "expect": [
    "1.060e+18"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/gravitational-force",
  "inputs": {
    "m1": "5.97e24",
    "m2": "7.35e22",
    "r": "1.0e8"
  },
  "expect": [
    "2.929e+21 引力 F (N)"
  ],
  "ref": "独立复算：F = G·m₁·m₂/r² = 6.674e−11 × 5.97e24 × 7.35e22 / (1.0e8)² = 2.929e21 N。⚠ 原用例注入 '5.97e24_X' 并断言同串（输入回显、零判别力）；默认参数（地月 3.84e8）算得 1.986e20 N，与本串不同 ⇒ 无逃生（已实测）。"
},
{
  "slug": "astronomy/horizon-distance",
  "inputs": {
    "h": "4.7"
  },
  "expect": [
    "7.739 视线切线距离"
  ],
  "ref": "独立复算：d_sight = √(2Rh+h²) = √(2×6371000×4.7+4.7²) ≈ 7739 m = 7.739 km；旧近似 √(2Rh) 为 7.738 km。"
},
{
  "slug": "astronomy/hubble-redshift-distance",
  "inputs": {
    "z": "3.01"
  },
  "expect": [
    "12891.08"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/humidity-calculator",
  "inputs": {
    "tDry": "38",
    "tWet": "20",
    "pAtm": "1013.25"
  },
  "expect": [
    "66.22"
  ],
  "ref": "auto-restore"
},
{ slug: "astronomy/humidity-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/humidity-calculator.html','utf8');var ok=h.indexOf('\"tDry\":\"15\",\"tWet\":\"10\",\"pAtm\":\"506.63\"')>=0&&h.indexOf('\"tDry\":\"15\",\"tWet\":\"10\",\"pAtm\":\"600\"')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HUMPRE '+(ok?'OK':'BAD');"],
  expect: ["HUMPRE OK"],
  ref: "复核失败：低值预设只改气压、沿用当前干湿球，若当前湿球高于新干球或为空则整套预设直接报错；现低值/低气压预设均给出完整干球/湿球/气压组合（15/10/506.63、15/10/600），湿球不高于干球。" },
{
  "slug": "astronomy/kepler-equation",
  "inputs": {
    "Mdeg": "135",
    "e": "0.1"
  },
  "expect": [
    "138.776"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/kepler-third-period",
  "inputs": {
    "a": "1.496e11",
    "M": "3.978e30"
  },
  "expect": [
    "258.25 轨道周期 T (天)"
  ],
  "ref": "独立复算：T = 2π√(a³/(GM)) = 2π√((1.496e11)³/(6.674e−11×3.978e30)) ≈ 2.231e7 s = 258.25 天。⚠ 原用例注入 '1.496e11_X' 并断言同串（输入回显、零判别力）；默认中心天体质量 1.989e30 得 365.22 天，与本串不同 ⇒ 无逃生（已实测）。"
},
{
  "slug": "astronomy/light-travel-time",
  "inputs": {
    "d": "5.0e11"
  },
  "expect": [
    "27.8 min"
  ],
  "ref": "独立复算：t = d/c = 5.0e11/2.998e8 = 1667.8 s = 27.8 min（自适应单位保留 3 位有效数字）。默认 1 AU ⇒ 8.32 min，与本串不同 ⇒ 无逃生。"
},
{
  "slug": "astronomy/light-travel-time",
  "inputs": { "d": "1e-320" },
  "expect": ["双精度下溢为 0", "无法表示"],
  "ref": "复核失败：1e-320 是非零可表示距离，但除以光速下溢为 0；现明确提示无法表示，并清空旧辅助表/图表、拦截导出。"
},
{
  "slug": "astronomy/light-travel-time",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/light-travel-time.html','utf8');var ok=h.indexOf('window.__lttValid=true')>=0&&h.indexOf('if(!window.__lttValid)')>=0&&h.indexOf('if(__tb)__tb.innerHTML')<0&&h.indexOf('__tbClear([\\'light_travel_timeTable\\',\\'lttChart\\'])')>=0;document.getElementById('__tbProbe').textContent='LTTUNDER '+(ok?'OK':'BAD');"],
  "expect": ["LTTUNDER OK"],
  "ref": "复核失败：下溢分支引用了未赋值的 __tb，旧表不会被清空、导出仍可用；现统一 __tbClear + __lttValid 门控，并移除裸 __tb 引用。"
},
{
  "slug": "astronomy/magnitude-comparator",
  "inputs": {
    "nameA": "太阳",
    "magA": "-39.7",
    "nameB": "满月",
    "magB": "-12.6"
  },
  "expect": [
    "1.4437×10"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/moon-illumination",
  "inputs": {
    "D": "7"
  },
  "expect": [
    "45.9"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/observation-conditions",
  "inputs": {
    "latInput": "22.3193",
    "lonInput": "114.1694",
    "cloudInput": "85"
  },
  "expect": [
    "5.2 / 10 观测条件：一般"
  ],
  "ref": "独立复算：云量 85% ⇒ 天气项 3.2、光污染 6.0、月光 5.7 加权得 5.2/10 ⇒ 评级「一般」。⚠ 原 expect '59.9042' 为纬度输入回显（零判别力）。首版改锚「6.5/10 良好」经判别器实测为逃生（默认云量即 6.5），故改用 cloud=85 的 5.2/10 ⇒ 默认态不含该串。"
},
{
  "slug": "astronomy/observation-conditions",
  "inputs": {
    "dateInput": "2026-06-01"
  },
  "expect": [
    "距角 58.7°"
  ],
  "ref": "行星可见性模块：注入固定日期 2026-06-01（默认态为「今天」，距角随日变化 ⇒ 注入失败必变红）。JPL 近似轨道要素算得该日太阳黄经 70.66°、土星地心黄经 12.0° ⇒ 距角 58.7°，评价串「条件良好（距角 58.7°）」。expect 带「距角」上下文，避免裸数字被其它数值子串误命中。"
},
{
  "slug": "astronomy/schwarzschild-radius",
  "inputs": {
    "M": "4.0e30"
  },
  "expect": [
    "5.94066 史瓦西半径 r_s (km)"
  ],
  "ref": "独立复算：r_s = 2GM/c² = 2×6.674e−11×4.0e30/(3.0e8)² = 5.941e3 m = 5.941 km。⚠ 原用例注入 '1.989e30_X' 并断言同串（输入回显、零判别力）；默认 M=1.989e30 得 2.954 km，与本串不同 ⇒ 无逃生。"
},
{
  "slug": "astronomy/solar-declination",
  "inputs": {
    "N": "258"
  },
  "expect": [
    "2.216"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/stellar-parallax",
  "inputs": {
    "p": "3.1"
  },
  "expect": [
    "0.323"
  ],
  "ref": "auto-restore"
},
{
  "slug": "astronomy/tide-estimator",
  "inputs": {
    "range": "5",
    "lat": "30",
    "date": "2026-06-21"
  },
  "expect": [
    "6.70 m"
  ],
  "ref": "预测潮差 = range×倍率 = 5×1.34 = 6.70（原断言“5.9 天”是月龄，与 range 无关 → 逃生项）"
}
,
  {
    "slug": "astronomy/sunrise-sunset",
    "inputs": {"inputDate":"2026-06-21","inputLat":"39.9","inputLon":"116.4","inputTz":"8"},
    "clicks": ["calc()"],
    "expect": ["04:46 日出时间", "19:46 日落时间"],
    "ref": "注入非默认 inputDate=2026-06-21(默认空→不计算日出日落) + lat=39.9/lon=116.4/tz=8：夏至北半球日出 04:46、日落 19:46（基于日期+经纬度+时区确定性，不依赖 now）。锚 now 无关值，规避「太阳当前高度 40.5°」等 now 相关串。默认态 inputDate 空→不计算→不命中。"
  }
  ,{
    "slug": "astronomy/earth-curvature",
    "inputs": { "obsHeight": "10", "targetDist": "50", "targetHeight": "20" },
    "expect": ["117.62", "11.29"],
    "ref": "默认 obsHeight=1.7/targetDist=10/targetHeight=5(无折射)→地平线4.65km/遮挡2.24m/可见2.76m。注入 obsHeight=10/targetDist=50/targetHeight=20→地平线=3.57×√10=11.29km、遮挡=(50−11.29)²/(2×6371)×1000=117.62m(目标20m<117.62m→完全遮挡)。锚 117.62 与 11.29，均≠默认态，零逃生。"
  }
  ,{
    "slug": "astronomy/earth-curvature",
    "inputs": { "obsHeight": "-1", "targetDist": "50" },
    "clicks": ["calc();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__earth_curvatureExport();document.getElementById('__tbProbe').textContent='ECEXP '+(calls.length===1&&calls[0]==='toast'?'OK':'BAD '+calls.join('|'));"],
    "expect": ["ECEXP OK"],
    "ref": "本批卡：观察者高度非法（-1）后导出明细 CSV 必须拒绝，不调 exportTable，仅给无效提示；旧实现可导出限十条历史表。"
  }
  ,{
    "slug": "astronomy/earth-curvature",
    "inputs": { "obsHeight": "10", "targetDist": "50", "targetHeight": "" },
    "clicks": ["calc();__ecCapture();var cur=__ecCurrent;var ok=!!cur&&!!cur.p;var d='null';if(ok){d='obs='+cur.obsHeight+' th='+JSON.stringify(cur.targetHeight)+' hor='+cur.p.horizon.toFixed(2);ok=ok&&cur.obsHeight==='10'&&cur.targetHeight===''&&Math.abs(cur.p.horizon-3.57*Math.sqrt(10))<0.02;};document.getElementById('__tbProbe').textContent='ECOK '+(ok?'OK':'BAD')+' '+d;"],
    "expect": ["ECOK OK"],
    "ref": "第291批：目标高度留空必须保留空值状态且成功结果进入 __ecCurrent；导出改由快照生成，不再 exportTable 限长历史表。"
  }
  ,{
    "slug": "astronomy/solar-elevation",
    "inputs": { "dateInput": "2024-06-21", "timeInput": "12:00", "latInput": "40", "lonInput": "116" },
    "expect": ["73.03°", "166.00° 南", "太阳时 11:42"],
    "ref": "NOAA 口径独立复算：2024-06-21 12:00（UTC+8）、lon=116 ⇒ 经度时差 (116−120)/15h = −16 min、EoT≈−1.7 min ⇒ 太阳时 11:42；赤纬 23.45°，H=(11.7−12)×15=−4.5°；sin h = sin40°·sin23.45° + cos40°·cos23.45°·cosH = 0.2563+0.7006 = 0.9563 ⇒ h=73.03°；方位角 166.00°（正南偏东 14°）。默认 lat=39.9042/lon=116.4074、日期空（冻结日 2024-06-15，赤纬 23.31°）⇒ 高度角约 73.4°、无「166.00° 南」，三锚均不命中。"
  }
,
 {"slug":"astronomy/atmospheric-refraction","inputs":{"h":"5"},"expect":["9.920","4.8347"],"ref":"视高度 5°：反求真高度约 4.834659°，R≈9.92047′；默认输入 0° 不产生 9.920，注入失败必红。"},
 {"slug":"astronomy/atmospheric-refraction","inputs":{"h":"5"},"expect":["9.920","4.8347"],"ref":"视高度 5°：真高度约 4.834659°，R≈9.92047′，验证数值反求。"},
 {"slug":"astronomy/atmospheric-refraction","inputs":{"h":"90"},"expect":["0.000","90.0000"],"ref":"天顶截除经验式微小负值。"},
 {"slug":"astronomy/atmospheric-refraction","inputs":{"h":"91"},"clicks":["var called=0;globalThis.TBKit={util:{isEn:function(){return false;}},chart:{line:function(){called++;}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;}},preset:{bar:function(){}}};calcTool();var empty=document.getElementById('atrfChart').innerHTML.trim()==='';document.getElementById('__tbProbe').textContent='ATRF '+(called===0&&empty?'OK':'BAD called='+called+' len='+document.getElementById('atrfChart').innerHTML.length);"],"expect":["ATRF OK"],"ref":"本批卡：输入 91° 非法后包装层不得无条件重绘参考曲线；图表保持清空、chart.line 不被调用，语言切换同样不得重绘。"},
 {"slug":"astronomy/convert-18","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/convert-18.html','utf8');var ok=h.indexOf('const H_MIN=-5000.01,H_MAX=11000.02,P_MIN=226.37,P_MAX=1776.72')>=0&&h.indexOf('气压须在 226.37–1776.72 hPa')>=0&&h.indexOf('海拔须在 −5000–11000 m')>=0;document.getElementById('__tbProbe').textContent='ASTMOD '+(ok?'OK':'BAD');"],"expect":["ASTMOD OK"],"ref":"对流层模型边界守卫：气压与海拔统一在 −5000～11000 m / 226.37～1776.72 hPa，11 km 以上提示改用分层标准大气。"},
  { slug: "astronomy/schwarzschild-radius", inputs: { M: "1e-290" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('下溢/上溢')>=0&&h.indexOf('0.0000e+0')<0;document.getElementById('__tbProbe').textContent='SCHAREA '+(ok?'OK':'BAD '+h.slice(0,200));"],
    expect: ["SCHAREA OK"],
    ref: "第569批：M=1e-290 时 r_s≈1.485e-317 m 可表示，视界面积 4πr² 下溢为 0；旧实现显示 0.0000e+0 把正面积误报为零，现按 log10 还原数量级并标注下溢/上溢。默认太阳质量面积正常，不命中该串。"
  },
  { slug: "astronomy/schwarzschild-radius",
    inputs: { M: "" },
    expect: ["请填写天体质量（须大于 0）后再计算。"],
    ref: "质量留空：旧代码按 0 kg 输出 r_s=0 与视界面积 0；新增守卫后须提示。" },
  { slug: "astronomy/moon-illumination",
    inputs: { D: "" },
    expect: ["请填写月龄（0–29.53 天）后再计算。"],
    ref: "月龄留空：旧代码按 0 天输出新月 0% 照明；新增守卫后须提示。" },


  {"slug":"astronomy/solar-elevation","inputs":{"dateInput":"2024-06-21","timeInput":"12:00","latInput":"40","lonInput":"116"},
    "clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/solar-elevation.html','utf8');var en=h.indexOf('Solar elevation calculation')>=0&&h.indexOf('Polar day: the sun does not set all day')>=0&&h.indexOf('Polar night: the sun does not rise all day')>=0&&h.indexOf('function bearingDirEn')>=0;var zh=h.indexOf('太阳高度角计算结果')>=0&&h.indexOf('极昼，太阳全天不落')>=0&&h.indexOf('太阳方位角 A:')>=0;document.getElementById('__tbProbe').textContent='SOLE '+((en&&zh)?'OK':'BAD en='+en+' zh='+zh);"],
    "expect":["SOLE OK"],
    "ref":"本批卡：太阳高度复制报告须按当前语言生成（旧实现 copyResult 固定拼简体中文，英文态复制仍是中文）。真机行为（EN 复制无汉字、ZH 复制保留方位角 166.00°）由 puppeteer 覆盖；桩内做源码守卫，断言英文/中文两套模板与英文方位名分支同时存在，任一缺失即红。"},

  { slug: "astronomy/solar-elevation", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/solar-elevation.html','utf8');document.getElementById('__tbProbe').textContent=(h.indexOf('输入的 UTC 偏移')>=0&&h.indexOf('太阳时=本地时间−估算时区')<0)?'SOLAR OK':'SOLAR BAD';"], expect: ["SOLAR OK"], ref: "复核失败：公式说明把手动时区写作估算时区；统一为输入的 UTC 偏移，经度估算仅作默认填充。" },

  { slug: "astronomy/stellar-parallax", inputs: { p: "1e-320" }, expect: ["视差过小"], ref: "复核失败：p=1e-320 取倒数溢出 Infinity 仍置 valid 并写历史；改为有限性检查、清附表、不写历史。" },
  { slug: "astronomy/stellar-parallax", inputs: { p: "1e308" }, expect: ["视差过小"], ref: "复核重做：p=1e308 时 d=1e-308 有限、距离换算未溢出，但 p×1000（mas）=1e311 溢出 Infinity；旧检查未覆盖该换算，附表破折号仍写历史。现把 p*1000 纳入有限性守卫，判无效、清附表、不记历史。" },
  { slug: "astronomy/horizon-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/horizon-distance.html','utf8');var ok=h.indexOf('低高度下约 h/(4R)')>=0&&h.indexOf('相对误差约 h/(2R)')<0;document.getElementById('__tbProbe').textContent='HOR '+(ok?'OK':'BAD');"], expect: ["HOR OK"], ref: "复核失败：低高度相对误差一阶系数应为 h/(4R)，页面误写 h/(2R)。" },
  { slug: "astronomy/horizon-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/horizon-distance.html','utf8');var ok=h.indexOf('2*6371000*h+h*h')>=0&&h.indexOf('不含大气折射')>=0&&h.indexOf('!isFinite(eye)||eye<0')>=0&&h.indexOf('Math.sqrt(2*6371000*h);')<0;document.getElementById('__tbProbe').textContent='HORCHART '+(ok?'OK':'BAD');"], expect: ["HORCHART OK"], ref: "地平线图表改用与主结果一致的精确切线公式 √(2Rh+h²)，标题明确不含大气折射；同时校验地面海拔与眼高两个输入，任一空值/负值即清图提示，不再只查海拔。" },
  { slug: "astronomy/solar-elevation", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/solar-elevation.html','utf8');var ok=h.indexOf('默认 UTC+8')>=0&&h.indexOf('时区默认由经度估算')<0&&h.indexOf('默认按 round(经度/15) 估算')<0;document.getElementById('__tbProbe').textContent='SOLTZ '+(ok?'OK':'BAD');"], expect: ["SOLTZ OK"], ref: "复核失败：页面说明称时区默认由经度估算，实际默认 UTC+8，仅估算按钮按经度填值。" },
{
  slug: "astronomy/sunrise-sunset",
  inputs: {"inputDate":"2026-06-21","inputLat":"35.1234","inputLon":"116.4074","inputTz":"8"},
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/astronomy/sunrise-sunset.html','utf8');var ok=h.indexOf('r.lat.toFixed(4)')>=0&&h.indexOf('r.lon.toFixed(4)')>=0&&h.indexOf('r.lat.toFixed(2)')<0;document.getElementById('__tbProbe').textContent='SSEXP '+(ok?'OK':'BAD');"],
  expect: ["SSEXP OK"],
  ref: "导出当前结果必须保留输入坐标精度：纬度 35.1234、经度 116.4074 不得被 toFixed(2) 舍成 35.12/116.41。"
},
  { slug: "astronomy/magnitude-comparator", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/magnitude-comparator.html','utf8');var i=h.indexOf('function __magnitude_comparatorExport');var j=h.indexOf('function __magnitude_comparatorPresets',i);var seg=h.slice(i,j);var ok=seg.indexOf('!isFinite(ratio)||ratio<=0')>=0&&seg.indexOf('no valid result to export')>=0;document.getElementById('__tbProbe').textContent='MAGEXP '+(ok?'OK':'BAD');"], expect: ["MAGEXP OK"], ref: "导出必须复用主计算的亮度比溢出/下溢守卫：无有效结果时不能把“超出数值表示范围”或 0 写进 CSV。" },
{ slug: "astronomy/convert-15",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/convert-15.html','utf8');var ok=h.indexOf('if(tnt===0&&E>0)')>=0&&h.indexOf('无法给出 TNT 数值')>=0&&h.indexOf('cannot be represented')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TNTUNDER '+(ok?'OK':'BAD');"],
  expect: ["TNTUNDER OK"],
  ref: "复核失败：非零能量换算 TNT 下溢为 0 后仍标为有效。现检测 tnt===0 且 E>0 时停止输出、提示无法表示，并禁止记录/导出。" },
{ slug: "astronomy/humidity-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/humidity-calculator.html','utf8');var ok=h.indexOf('toolbox:langchange')>=0&&h.indexOf('__humidity_calculator_skip=true')>=0&&h.indexOf('calc(); }catch(e){} finally')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HUMLANG '+(ok?'OK':'BAD');"],
  expect: ["HUMLANG OK"],
  ref: "复核失败：解析期 calc() 后无语言事件重绘，首个英文态和切换后动态明细停留旧语言。现监听 toolbox:langchange，重绘时临时置 skip，避免重复写历史。" },
{ slug: "astronomy/sunrise-sunset",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/sunrise-sunset.html','utf8');var ok=h.indexOf('非真实瞬时位置')>=0&&h.indexOf('实时计算太阳高度角')<0;document.getElementById('__tbProbe').textContent='SSMODE '+(ok?'OK':'BAD');"],
  expect: ["SSMODE OK"],
  ref: "第565批：太阳位置是「所选日期 + 当前当地钟点」的模拟，简介与功能特点不得再称实时计算太阳高度角/方位角；须明示不等同当前真实瞬时位置。" },
{ slug: "astronomy/sunrise-sunset",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/sunrise-sunset.html','utf8');var ok=h.indexOf('function formatDuration(hours,en)')>=0&&h.indexOf('function azimuthDirection(az,en)')>=0&&h.indexOf('toolbox:langchange')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SSLANG '+(ok?'OK':'BAD');"],
  expect: ["SSLANG OK"],
  ref: "复核失败：英文态结果卡/位置/时间轴/太阳提示混入中文标点、方向名与时长单位，语言切换也不重绘。现时长、方位、标点全部按语言生成，监听工具箱语言事件重算且不重复写历史。" },
{ slug: "astronomy/crater-estimator",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/crater-estimator.html','utf8');var ok=h.indexOf('__crater_estimatorAirburst')>=0&&h.indexOf('mt<=0||Dt<=0')>=0&&h.indexOf('nameEn:')>=0&&h.indexOf('toolbox:langchange')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CRLANG '+(ok?'OK':'BAD');"],
  expect: ["CRLANG OK"],
  ref: "复核失败：空爆预设常规重算/历史回放丢失场景，极端小当量仍出结论，英文态结果与复制摘要不随语言切换。现持久化空爆状态、拦截 mt/Dt 下溢、译已知坑名并监听语言事件重绘。" }
  ,{ slug: "astronomy/crater-estimator", inputs: { diameter: "0.000001", density: "3000", velocity: "20", angle: "45" },
  expect: ["不适用", "已超出 20/5/1 psi"],
  ref: "第728批：直径 1e-6 m ⇒ 动能约 3e-7 J，远低于 1 MJ 的 20/5/1 psi 超压标度有效下限；结果必须给「不适用」+「已超出 …适用范围」提示，不再输出非物理的严重破坏半径与建筑摧毁结论（旧实现给出 9e-5 km）。" }
  ,{ slug: "astronomy/gravitational-force", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/gravitational-force.html','utf8');var ok=h.indexOf('Math.log10(Number.MAX_VALUE)')>=0&&h.indexOf('低于双精度最小正数，非精确零')>=0&&h.indexOf('F:underRange?FText')>=0;document.getElementById('__tbProbe').textContent='GRFUNDER576 '+(ok?'OK':'BAD');"], expect: ["GRFUNDER576 OK"], ref: "第576批：上界用 Number.MAX_VALUE；下溢用 10^logF 文本并标注非精确零。" }
  ,{ slug: "astronomy/stellar-parallax", inputs: { p: "10000" }, expect: ["1.00e-4", "1.00e-7"], ref: "恒星视差 p=10000 角秒 ⇒ d=1e-4 pc、1e-7 kpc；主结果与附表统一有效数字/科学计数法，不再把非零距离舍入为 0.000。" }
  ,{ slug: "astronomy/apparent-magnitude-distance", inputs: { m: "-2000", M: "0" }, expect: ["超出可表示数值范围", "下溢为 0"], ref: "距离模数 m-M=-2000 ⇒ 10^(-399) 下溢为 0；旧实现显示 0 pc 且视差 infinity，现拒绝并提示数值超范围，不写历史/明细/导出。" }
  ,{ slug: "astronomy/apparent-magnitude-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/apparent-magnitude-distance.html','utf8');var ok=h.indexOf('window.__amdValid=true')>=0&&h.indexOf('if(window.__amdValid!==true)')>=0&&h.indexOf('__amdFmt(d)')>=0&&h.indexOf('d.toFixed(3)')<0;document.getElementById('__tbProbe').textContent='AMDRANGE '+(ok?'OK':'BAD');"], expect: ["AMDRANGE OK"], ref: "距离模数下溢/溢出守卫与统一格式化（__amdFmt）不得回退到 toFixed 零显示。" }
  ,{ slug: "astronomy/light-travel-time", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/light-travel-time.html','utf8');var ok=h.indexOf('if(window.__lttValid===true)')>=0&&h.indexOf(\"else{var __lc=document.getElementById('lttChart');if(__lc)__lc.innerHTML='';}\")>=0&&h.indexOf('d 为有效非负有限值')>=0&&h.indexOf('校验：距离 d 为有效正数')<0;document.getElementById('__tbProbe').textContent='LTTCHART '+(ok?'OK':'BAD');"], expect: ["LTTCHART OK"], ref: "光行时错误态不再被外层无条件重画 1–10 AU 示例曲线；公式说明改为非负有限值（0 合法）。" }
  ,{ slug: "astronomy/kepler-equation", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/kepler-equation.html','utf8');var ok=h.indexOf('0.8379')>=0&&h.indexOf('1.2881')>=0&&h.indexOf('1.2189')<0&&h.indexOf('1.1620')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='KEPEX '+(ok?'OK':'BAD');"], expect: ["KEPEX OK"], ref: "M=1 rad、e=0.3 的牛顿迭代：分母 1-0.3cos1≈0.8379，E1≈1.3013，收敛解 E≈1.2881 rad；旧算例分母 1.1620/结果 1.2189 错误。" }
  ,{ slug: "astronomy/observation-conditions", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/astronomy/observation-conditions.html','utf8');var ok=h.indexOf('不等于全天都是天文暗夜')>=0&&h.indexOf('暗夜窗口覆盖全天')<0&&h.indexOf('does not guarantee astronomical darkness')>=0;document.getElementById('__tbProbe').textContent='OBSPOLAR '+(ok?'OK':'BAD');"], expect: ["OBSPOLAR OK"], ref: "极夜不等于全天天文暗夜：需提示极圈附近仍可能有曙暮光，不能宣称暗夜窗口覆盖全天。" }
  ,{ slug: "astronomy/schwarzschild-radius", inputs: {}, clicks: ["document.getElementById('M').value='4.0e30';var cap={};globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(sel,o){cap.table=o;}},history:{record:function(r){cap.rec=r;},mount:function(){},list:function(){return[];},last:function(){return null;}},preset:{bar:function(){}}};calcTool();var rows=cap.table&&cap.table.rows;var ok=!!(rows&&rows.length>=4&&rows[3][1]==='4.4349e+8'&&cap.rec&&cap.rec.r_km==='5.94066');document.getElementById('__tbProbe').textContent='SCHNEST '+(ok?'OK':'BAD '+JSON.stringify(cap));"], expect: ["SCHNEST OK"], ref: "__schAreaText 原为 calcTool 内局部函数，Extras 调用抛 ReferenceError 被包装 try/catch 吞掉 ⇒ 明细表与历史恒空；提升为全局后 M=4e30 的视界面积 4.4349e+8 m² 与历史 r_km=5.94066 km 均恢复写入。" }
,{ slug:"astronomy/tide-estimator", inputs:{range:"5",lat:"30",date:"2026-06-21"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TIDECOPY '+((got.indexOf('Tide height estimation result')>=0&&got.indexOf('High / low tide times:')>=0&&got.indexOf('High tide')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["TIDECOPY OK"], ref:"英文态复制潮汐估算结果须输出英文标题/日期/数据卡标签/高低潮时间，不复制中文 DOM 标签；数值同既有 6.70m 用例。" }];
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "astronomy/convert-15",
    clicks: ["var got=null;TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){got=r;}},history:{list:function(){return [{t:Date.now(),d:{__tbScore:1}},{t:Date.now(),d:{__c15:{raw:6,u:'mag',M:6,E:6.31e13,tnt:15000}}}]}}};__convert_15ExportHistory();var ok=!!got&&got.length===3&&got[1][0]!==''&&got[1][6].indexOf('旧记录')>=0&&got[2][1]===6&&got[2][2]==='震级'&&Math.abs(parseFloat(got[2][3])-6)<1e-9;document.getElementById('__tbProbe').textContent='C15HIST '+(ok?'OK':'BAD');"],
    expect: ["C15HIST OK"],
    ref: "复核失败：历史只存结果文本，无结构化输入/单位/结果，也无独立历史导出。现每条记录附带 __c15 结构化快照，新增导出历史 CSV；缺快照旧记录标注「旧记录：缺少结构化字段」而不从当前输入补造。"
  },
  {
    "slug": "astronomy/stellar-parallax",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/stellar-parallax.html','utf8');var ok=h.indexOf('function __spSig(x,n)')>=0&&h.indexOf('toExponential(')>=0&&h.indexOf('__spSig(d,3)')>=0&&h.indexOf('__spSig(d * 3.262,3)')>=0&&h.indexOf('__spSig(d/1000,3)')>=0;document.getElementById('__tbProbe').textContent='PARASIG '+(ok?'OK':'BAD');"],
    "expect": ["PARASIG OK"],
    "ref": "第36批：极大视差导致极小非零距离时统一有效数字/科学记数，不显示 0.000。"
  }
  ,{
    "slug": "astronomy/kepler-third-period",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/astronomy/kepler-third-period.html','utf8');var ok=h.indexOf('function __kplChart()')>=0&&h.indexOf('cc.innerHTML=')>=0&&h.indexOf('!(M>0)||!isFinite(a0)||!(a0>0)')>=0;document.getElementById('__tbProbe').textContent='KPLCHART '+(ok?'OK':'BAD');"],
    "expect": ["KPLCHART OK"],
    "ref": "第36批：开普勒图表在质量/半长轴任一无效时清空旧图并提示，不再残留旧曲线。"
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

  console.log("==== astronomy calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
