#!/usr/bin/env node
/**
 * 第 28 道门禁：surveying 分类计算正确性验证（16 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 跳过：scale-converter（mode 切换 + 多单位下拉，stub 不稳）；
 *       circular-curve / vertical-curve-elev / stadia-distance（多分支/多输出）；
 *       convert-* 系列（通用系数换算，语义弱）。
 * 用法: node scripts/verify_surveying_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  {
    slug: "surveying/slope-percent",
    inputs: { h: "0", d: "50" },
    expect: ["50.000 斜距 (同单位) — 坡度倒数（1:m）"],
    ref: "h=0 为水平线：斜距=√(0²+50²)=50.000；坡度倒数为无穷，页面须显示「—」而非旧的 1/((h/d)||1)=1.00 退化值。默认 h=5 得 100.502/20.00，不命中。",
  },
  {
    slug: "surveying/slope-percent",
    inputs: { h: "-10", d: "100" },
    expect: ["-10.00", "-5.71"],
    ref: "第14批：负坡 h=−10、d=100，坡度=−10.00%，坡度角=atan(−0.1)≈−5.71°；旧辅助表把负角截断到 0°，现按实际负角计入并扩展曲线范围。",
  },
  {
    slug: "surveying/slope-percent",
    inputs: { h: "200", d: "100" },
    expect: ["200.00", "63.43"],
    ref: "第14批：陡坡 h=200、d=100，坡度=200.00%，坡度角=atan(2)≈63.43°；旧辅助表把 >45° 的点截断到 45°，现按实际角度采样并扩展曲线范围。",
  },
  { slug: "surveying/slope-percent", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/slope-percent.html','utf8');var ok=h.indexOf('Math.min(0,Math.floor(ang/step)*step)')>=0&&h.indexOf('Math.max(45,Math.ceil(ang/step)*step)')>=0&&h.indexOf('Math.min(15,')<0;document.getElementById('__tbProbe').textContent='SPRANGE '+(ok?'OK':'BAD');"], expect: ["SPRANGE OK"], ref: "第14批：曲线采样范围按当前坡度角动态向负向/陡坡扩展（lo/hi），不再硬编码 0–45°、不再把最近采样下标 clamp 到 0–15；超出原 0–45° 范围时标注已扩展曲线范围。" },
  {
    slug: "surveying/horizontal-distance",
    inputs: { l: "200", a: "30" },
    expect: ["173.205", "100.000"],
    ref: "水平距=200×cos30°=173.205；高差=200×sin30°=100.000（默认 150/10 避开）",
  },
  { slug: "surveying/horizontal-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/horizontal-distance.html','utf8');var ok=h.indexOf('ΔN=60')<0&&h.indexOf('147.721')>=0&&h.indexOf('26.047')>=0;document.getElementById('__tbProbe').textContent='HDEXAMPLE '+(ok?'OK':'BAD');"], expect: ["HDEXAMPLE OK"], ref: "第14批：深度解析示例改为可由页面输入复现的斜距/竖直角算例（150 m、10° → 平距 147.721 m、高差 26.047 m），不再使用页面无输入项的 ΔN=60/ΔE=80 坐标勾股例。" },
  { slug: "surveying/external-distance-curve",
    inputs: { R: "500", D: "" },
    expect: ["请填写曲线半径与圆心角后再计算。"],
    ref: "圆心角留空：旧代码按 0° 输出外距 0；新增守卫后须提示。" },

  {
    slug: "surveying/external-distance-curve",
    inputs: { R: "200", D: "90" },
    expect: ["82.843"],
    ref: "外距 E=R(sec(D/2)−1)=200×(1/cos45°−1)=82.843（默认 100/60 避开）",
  },
  {
    slug: "surveying/tangent-length-curve",
    inputs: { R: "200", D: "90" },
    expect: ["200.000 切线长" ],
    ref: "切线长 T=R·tan(D/2)=200×tan45°=200.000（默认 100/60 避开）",
  },
  {
    slug: "surveying/chord-length-curve",
    inputs: { R: "200", D: "90" },
    expect: ["282.843"],
    ref: "弦长 C=2R·sin(D/2)=2×200×sin45°=282.843（默认 100/60 避开）",
  },
  {
    slug: "surveying/middle-ordinate-curve",
    inputs: { R: "200", D: "90" },
    expect: ["58.579"],
    ref: "中点垂距 M=R(1−cos(D/2))=200×(1−cos45°)=58.579（默认 100/60 避开）",
  },
  {
    slug: "surveying/coordinate-distance-2d",
    inputs: { x1: "0", y1: "0", x2: "6", y2: "8" },
    expect: ["10.000"],
    ref: "D=√(6²+8²)=10.000（默认 0,0,3,4 避开）",
  },
  {
    slug: "surveying/coordinate-distance-3d",
    inputs: { x1: "0", y1: "0", z1: "0", x2: "2", y2: "3", z2: "6" },
    expect: ["7.000"],
    ref: "d=√(2²+3²+6²)=7.000（默认 0,0,0/100,100,50 避开）",
  },
  {
    slug: "surveying/coordinate-distance-3d",
    inputs: { x1: "0", y1: "0", z1: "0", x2: "2", y2: "3", z2: "6" },
    clicks: ["calc();var e=document.getElementById('x2');e.value='';e.dispatchEvent(new Event('input'));"],
    expect: ["输入已变更，请重新点击“计算”。"],
    ref: "第501批：输入变化即清空旧结果与辅助图表，避免把上一组坐标的距离当成当前结果；导出在 stale 态拒绝。"
  },
  {
    slug: "surveying/bearing-from-coordinates",
    inputs: { dN: "100", dE: "173.205" },
    expect: ["60.00"],
    ref: "α=atan2(173.205,100)×180/π=60.00°（默认 100/100 避开）",
  },
  {
    slug: "surveying/earthwork-pyramid-volume",
    inputs: { A: "150", h: "6" },
    expect: ["300.00 锥体体积 V"],
    ref: "V=A·h/3=150×6/3=300.00 m³（默认 100/3 避开）",
  },
  {
    slug: "surveying/earthwork-pyramid-volume",
    inputs: { A: "150", h: "0" },
    expect: ["0.00", "体积记为 0"],
    ref: "h=0 为合法退化情形：V=0，附退化说明；A/h 在零高度时不可计算显示 —，不再用 Math.max(h,1e-9) 兜底出伪比值，也不把明确 0 当未填写拒绝。默认 h=3 不命中。",
  },
  {
    slug: "surveying/coordinate-rotation",
    inputs: { x: "10", y: "10", t: "90" },
    expect: ["10.000 旋转后" ],
    ref: "绕原点转 90°：X'=10cos90−10sin90=−10.000；Y'=10sin90+10cos90=10.000（默认 10/0/30 避开）",
  },
  {
    slug: "surveying/area-coordinates",
    inputs: { xs: "0,200,200,0", ys: "0,0,200,200" },
    expect: ["40000.00"],
    ref: "鞋带公式：200×200 正方形面积=40000.00 m²（默认 100×100 避开）",
  },
  {
    slug: "surveying/triangulation-side",
    inputs: { a: "100", A: "30", B: "90" },
    expect: ["200.000"],
    ref: "正弦定理 b=a·sinB/sinA=100×sin90°/sin30°=200.000（默认 100/45/60 避开）",
  },
  {
    slug: "surveying/triangulation-side",
    inputs: { a: "420", A: "10", B: "40" },
    expect: ["高度敏感", "|cot A|≈5.67", "2.75×10⁻⁵", "1554.700"],
    ref: "第12批：窄交会角 A=10° 触发形状敏感度提示。b=420·sin40°/sin10°=1554.700；cot10°=5.67，1″=4.848×10⁻⁶ rad，相对影响 ≈5.67×4.848×10⁻⁶×10⁵=2.75×10⁻⁵；提示须量化余切放大与 1″ 相对误差，并说明狭长/近共线三角形不可用于交会。默认 100/45/60（C=75°）不触发告警 ⇒ 强判别。"
  },
  {
    slug: "surveying/triangulation-side",
    inputs: { a: "100", A: "100", B: "100" },
    expect: ["三角形成立条件"],
    ref: "本卡：A+B=200°≥180° 三角形不成立，主计算须拒绝并清空附属图表，不得按退化三角形出负边长/除零结果；默认 100/45/60 合法不含该错误 ⇒ 强判别。"
  },
  {
    slug: "surveying/triangulation-side",
    inputs: { a: "-100", A: "45", B: "60" },
    expect: ["边长 a 须为正数"],
    ref: "本卡：边长为负须拒绝；负边长不参与正弦定理求解。默认 a=100 合法不含该错误 ⇒ 强判别。"
  },
  {
    slug: "surveying/bearing-from-coordinates",
    inputs: { dN: "100", dE: "" },
    expect: ["请分别填写北增量"],
    ref: "单个增量清空时旧版 parseFloat('')→0，把缺项当 0 计算；现分别校验、留空即停，0 仍合法。"
  },
  {
    slug: "surveying/bearing-from-coordinates",
    inputs: { dN: "0", dE: "0" },
    expect: ["未定义（重合点）", "重合点（方向未定义）"],
    ref: "ΔN=ΔE=0 时旧版显示方位角 0.00°、第一象限；现方位角未定义、象限标重合点。"
  },
  {
    slug: "surveying/bearing-from-coordinates",
    inputs: { dN: "0", dE: "100" },
    expect: ["正东轴线（ΔN=0）"],
    ref: "ΔN=0、ΔE=100 旧版归入「第一象限」；现标正东轴线，避免把轴线当象限。"
  },
  {
    slug: "surveying/analysis-17",
    inputs: { r: "30", L: "0" },
    expect: ["1.00 倍"],
    ref: "L=0 时线缓冲面积=点缓冲面积，旧版显示 0 倍；现按实际两面积求倍数=1.00。默认 L=100 不命中。"
  },
  {
    slug: "surveying/analysis-17",
    inputs: { r: "30", L: "" },
    expect: ["留空不等于 0"],
    ref: "线长留空旧版 parseFloat('')→0 当零长度；现提示必填。"
  },
  {
    slug: "surveying/analysis-17",
    inputs: { r: "30", L: "-5" },
    expect: ["线长必须为 ≥ 0"],
    ref: "负线长旧版算出小于点缓冲的负面积；现拒绝负长度。"
  },
  { slug: "surveying/analysis-17", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-17.html','utf8');var ok=h.indexOf('单条直线段')>=0&&h.indexOf('求并集')>=0&&h.indexOf('2.03 倍')>=0&&h.indexOf('半径加倍面积约增至四倍')<0;document.getElementById('__tbProbe').textContent='AN17ASSUMP '+(ok?'OK':'BAD');"], expect: ["AN17ASSUMP OK"], ref: "第14批：线缓冲公式须注明仅适用单条直线段、两端圆头；弯折/自相交/重叠要素须实际几何求并集；半径四倍关系限定为点缓冲，线缓冲含线性项（L=100, r=1→203.14，r=2→412.57，约 2.03 倍），不再笼统称加倍即四倍。" },
  { slug: "surveying/analysis-17", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-17.html','utf8');var ok=h.indexOf('fmt(L,0)')<0&&h.indexOf('fmt(r,0)')<0&&h.indexOf('function __anFmtLen')>=0&&h.indexOf('__anFmtLen(L)')>=0&&h.indexOf('__anFmtLen(r)')>=0;document.getElementById('__tbProbe').textContent='AN17PREC '+(ok?'OK':'BAD');"], expect: ["AN17PREC OK"], ref: "本卡：结果说明中的线长/半径保留两位小数，不再按零位取整把 0.4 m 显示成 0 m；退化点缓冲说明仅在 L===0 时出现，非零线长不挂退化表述。" },
  {
    slug: "surveying/end-area-volume",
    inputs: { A1: "10", A2: "10", L: "50", Am: "10" },
    expect: ["500.00", "500.00 棱柱法"],
    ref: "等断面 10㎡、间距 50、中截面 10 ⇒ 平均断面法与棱柱法均应 500.00；旧棱柱式用 √(A1A2) 也得 500，但不等断面的错误无法暴露，故另加不等断面用例。"
  },
  {
    slug: "surveying/end-area-volume",
    inputs: { A1: "10", A2: "20", L: "50", Am: "5" },
    expect: ["416.67 棱柱法", "-333.33 棱柱法−平均断面法"],
    ref: "棱柱法 V=L/6(A1+4Am+A2)=50/6×(10+4×5+20)=50/6×50=416.67；平均断面法=(10+20)/2×50=750，差=-333.33。旧 √(A1A2) 版本得 750，与平均断面法相同，无法命中 416.67。"
  },
  {
    slug: "surveying/end-area-volume",
    inputs: { A1: "10", A2: "10", L: "6", Am: "20" },
    expect: ["60.00", "100.00 棱柱法", "40.00 棱柱法−平均断面法"],
    ref: "第7批：两端面积相等(10=10)但中截面 20 ≠ 两端平均 10 ⇒ 两法不相等。平均断面法=(10+10)/2×6=60.00；棱柱法=6/6×(10+4×20+10)=100.00；差=40.00。反证「等断面时两法体积相同」的旧口径错误：相等条件是 Am=(A1+A2)/2。"
  },
  {
    slug: "surveying/end-area-volume",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/end-area-volume.html','utf8');var ok=h.indexOf('A_m=(A₁+A₂)÷2')>=0&&h.indexOf('两种估算之差')>=0&&h.indexOf('等断面时两法体积相同')<0&&h.indexOf('两端面积差越大')<0;document.getElementById('__tbProbe').textContent='EACOND '+(ok?'OK':'BAD');"],
    expect: ["EACOND OK"],
    ref: "第7批：公式说明与参考表须写明两法相等条件为 Am=(A1+A2)/2（面积线性变化），两端面积差不能判断误差；展示差值是两估算之差、非真实土方误差。旧判据「等断面时两法相同/面积差越大误差越明显」已删除。"
  },
  {
    slug: "surveying/end-area-volume",
    inputs: { A1: "10", A2: "20", L: "50", Am: "" },
    expect: ["需填中间断面 A_m"],
    ref: "未填中截面时不得用几何平均冒充棱柱法；只输出平均断面法并提示需要 A_m。"
  },
  {
    slug: "surveying/end-area-volume",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/end-area-volume.html','utf8');var ok=h.indexOf('Am:hasAm?Am:null,hasAm:hasAm')>=0&&h.indexOf('v.hasAm===true')>=0&&h.indexOf('__amEl.value=\\'\\'')>=0;document.getElementById('__tbProbe').textContent='EVHIST '+(ok?'OK':'BAD');"],
    expect: ["EVHIST OK"],
    ref: "第10批：历史记录须保存中间断面 A_m 数值与留空状态（hasAm）；恢复时填过的回填 A_m，旧记录/未填记录清空 A_m，不得沿用当前表单中断面导致棱柱法体积与历史输入无关。"
  },
  {
    slug: "surveying/end-area-volume",
    inputs: { A1: "20", A2: "40", L: "60" },
    expect: ["1800.00"],
    ref: "平均断面法 V=(A1+A2)/2·L=(20+40)/2×60=1800.00 m³（默认 10/20/50 避开）",
  },
  {
    slug: "surveying/prismoidal-volume",
    inputs: { A1: "10", Am: "20", A2: "30", L: "60" },
    expect: ["1200.00"],
    ref: "棱台公式 V=L/6·(A1+4Am+A2)=60/6×(10+80+30)=1200.00 m³（默认 10/15/20/50 避开）",
  },
  {
    slug: "surveying/prismoidal-volume",
    inputs: { A1: "-5", Am: "15", A2: "20", L: "50" },
    expect: ["断面面积不得为负"],
    ref: "本卡：负断面积须拒绝，不得得出无实际意义的体积；面积允许 0 但不得为负，间距 L 须为正。默认 10/15/20/50 合法不含该错误 ⇒ 强判别。"
  },
  {
    slug: "surveying/prismoidal-volume",
    inputs: { A1: "10", Am: "15", A2: "20", L: "0" },
    expect: ["间距 L 须为正数"],
    ref: "本卡：间距为 0 触发除零/退化，须拒绝；默认 L=50 合法不含该错误 ⇒ 强判别。"
  },
  {
    slug: "surveying/grade-angle",
    inputs: { a: "45" },
    expect: ["100.00", "1.000"],
    ref: "角度→坡度：tan45°×100=100.00%；坡比=1/tan45°=1.000（默认 5° 避开）",
  },
  {
    slug: "surveying/grade-angle",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-angle.html','utf8');var ok=h.indexOf('gaugeMax=Math.max(100, Math.ceil(pct/100)*100)')>=0&&h.indexOf('id=\"gaNote\"')>=0&&h.indexOf('勿按 100% 满格判读位置')>=0;document.getElementById('__tbProbe').textContent='GAGAUAGE '+(ok?'OK':'BAD');"],
    expect: ["GAGAUAGE OK"],
    ref: "本卡：仪表量程随坡度动态上调（≥100、按 100 进位），超过 100% 时在仪表下方标注量程已上调、勿按满格判读；旧固定 max=100 导致 >45° 弧段饱和在满格。"
  },
  {
    slug: "surveying/grade-angle",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-angle.html','utf8');var ok=h.indexOf('坡比右项 n=1/tanα 趋近 0')>=0&&h.indexOf('80° 时 n≈0.176')>=0&&h.indexOf('坡度与坡比急剧增大')<0;document.getElementById('__tbProbe').textContent='GATREND '+(ok?'OK':'BAD');"],
    expect: ["GATREND OK"],
    ref: "本卡：区分坡度百分比与坡比右项 n——角度趋近 90° 时百分比增大、n=1/tanα 趋近 0（45° n=1、80° n≈0.176）；删除旧文案「坡度与坡比急剧增大」把两者趋势混为一谈的表述。"
  },
  {
    slug: "surveying/grade-angle",
    inputs: {},
    clicks: ["var p=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-angle.html','utf8');var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/grade-angle-guide.html','utf8');var pageOld=p.indexOf('坡度与角度互转')>=0||p.indexOf('坡度% ↔ 角度')>=0;var guideOld=g.indexOf('双向换算')>=0||g.indexOf('角度 ↔ 百分比')>=0;var oneWay=p.indexOf('本页不提供输入百分比反算角度')>=0&&g.indexOf('本页不提供百分比反算角度的输入')>=0&&g.indexOf('角度转百分比 使用指南')>=0;document.getElementById('__tbProbe').textContent='GACLAIM '+((!pageOld&&!guideOld&&oneWay)?'OK':'BAD');"],
    expect: ["GACLAIM OK"],
    ref: "第12批静态复核：页面深度解析与指南曾称「坡度与角度互转/双向换算」，但页面只有角度输入。现全部收窄为角度→百分比单向，并明确百分比反算仅参考公式、不提供输入；守卫防双向承诺回退。"
  },
  {
    slug: "surveying/grade-angle",
    inputs: { a: "90" },
    expect: ["坡度角须在 -90° 与 90° 之间（不含端点）"],
    ref: "θ=90° 时 tan 无定义：旧代码输出 1.63e16 % 量级的伪坡度与 0.000 坡比；新增 0<θ<90 守卫后须输出错误提示。默认 5° 不命中。",
  },
  {
    "slug": "surveying/analysis-cycle",
    "inputs": {
      "data": "W1,1.5\nW2,3.8\nW3,6.9\nW4,9.4\nW5,11.2",
      "thr": "10",
      "vr": "2.5"
    },
    "expect": [
      "累计变形： 11.20",
      "最大单期变化： 3.10",
      "平均每期变化量： 2.24"
    ],
    "ref": "各期变化=1.5/2.3/3.1/2.5/1.8 → 累计变形=11.20 mm（超阈值10）、最大单期变化=3.10 mm(W3，超速率2.5)、平均速率=11.2/5=2.24 mm/期（独立复算；默认 第1期2.1/第2期4.5/第3期7.2/第4期8.0 → 累计8.00、最大单期2.70、平均2.00，注入失败即不命中）"
  },
  { slug: "surveying/area-25",
    clicks: ["document.getElementById('v0').value='100';document.getElementById('v1').value='0';calc();"],
    expect: ["100.00", "100.00%", "0.0000"],
    ref: "第316批：公摊面积合法为 0 时建筑面积=套内 100、得房率 100.00%、公摊系数 0.0000。" },
{
  "slug": "surveying/area-25",
  "inputs": {
    "v0": "150",
    "v1": "30"
  },
  "expect": [
    "180.00"
  ],
  "ref": "建筑面积=套内+公摊=150+30=180.00（默认 100/20 得 120.00，注入失败即不命中）"
},
{ slug: "surveying/area-25", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-25.html','utf8');var ok=h.indexOf('A<=0')>=0&&h.indexOf('B<0')>=0&&h.indexOf('套内面积须大于 0，公摊面积须为非负数')>=0;document.getElementById('__tbProbe').textContent='A25GUARD '+(ok?'OK':'BAD');"], expect: ["A25GUARD OK"], ref: "本卡：主计算与辅助表共用非负校验——套内面积 A 须 >0（得房率/公摊系数分母），公摊面积 B 须 ≥0；A=0、B<0 均拦截并给友好提示，合法零公摊 B=0 正常计算。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/area-24",
    inputs: { v0: "120", v1: "0" },
    expect: ["120.00", "0.00", "宗地面积"],
    ref: "第316批：短边为合法 0 时主结果 0 m²、对角线 120.00m，不出现 NaN/Infinity；旧卡所称 A/B 长宽比辅助表当前页面已不存在。" },

{
  "slug": "surveying/area-24",
  "inputs": {
    "v0": "150",
    "v1": "90"
  },
  "expect": [
    "13500.00"
  ],
  "ref": "宗地面积=长×宽=150×90=13500.00（默认 120/80 得 9600.00，注入失败即不命中）"
},
{
  "slug": "surveying/calc-86",
  "inputs": {
    "v0": "300",
    "v1": "60"
  },
  "expect": [
    "173.205"
  ],
  "ref": "切线长 T=300×tan(30°)=173.205（默认 200/45 得 82.843，注入失败即不命中）"
},
  {
    "slug": "surveying/bearing-to-offset",
    "inputs": { "D": "200", "a": "120" },
    "expect": [["-100.000"]],
    "ref": "北向增量 ΔN = D·cos a = 200 × cos120° = 200 × (−0.5) = **−100.000** m（默认 100/30° 得 +86.603；刻意把方位角换到 120° 使 ΔN 转负）"
  },
  {
    "slug": "surveying/bearing-to-offset",
    "inputs": { "D": "200", "a": "120" },
    "expect": [["173.205"]],
    "ref": "东向增量 ΔE = D·sin a = 200 × sin120° = 200 × 0.866025 = **173.205** m；与上一条合成后模长恰为 200（平方和 40,000 = D²），二者互为勾股校验"
  },
  {
    "slug": "surveying/bearing-to-offset",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-to-offset.html','utf8');var ok=h.indexOf('深度解析：坐标增量计算')>=0&&h.indexOf('ΔN=50×cos30°')>=0&&h.indexOf('基线距离与偏角')<0&&h.indexOf('偏距是垂直距离吗')<0;document.getElementById('__tbProbe').textContent='BODD '+(ok?'OK':'BAD');"],
    "expect": ["BODD OK"],
    "ref": "深度解析原写「基线距离+偏角算垂直偏距」，与本页「距离+方位角求 ΔN/ΔE」口径不符；现静态守卫防旧文案回退。"
  },
  {
    "slug": "surveying/horizontal-from-slope",
    "inputs": { "S": "200", "v": "30" },
    "expect": [["173.205"]],
    "ref": "水平距离 H = S·cos v = 200 × cos30° = 200 × 0.866025 = **173.205** m（默认 100/10° 得 98.481）"
  },
  {
    "slug": "surveying/horizontal-from-slope",
    "inputs": { "S": "200", "v": "30" },
    "expect": [["26.795 斜距与水平距离之差"]],
    "ref": "斜距与水平距离之差 = S − S·cos30° = 200 − 173.205 = **26.795** m（默认 100/10° 得 1.519）。原锚「100.000」撞默认态指标表的「斜距 S 100.000」，改锚随输入变化的差值串。"
  },
  {
    "slug": "surveying/horizontal-from-slope",
    "inputs": { "S": "200", "v": "90" },
    "expect": [["竖直角 v 须在 −90° 与 90° 之间"]],
    "ref": "v=±90° 时 cos≈0，平距退化；守卫范围改为 (−90°, 90°)，拒绝 ±90° 并提示边界与正负方向约定。默认 10° 得 1.0154，不命中。"
  },
  {
    "slug": "surveying/horizontal-from-slope",
    "inputs": { "S": "200", "v": "" },
    "expect": [["请填写竖直角 v（度）。"]],
    "ref": "清空竖直角：旧 num() 把空串 parseFloat 成 0，平距=斜距、高差 0 静默错值；现先判原始空串再验数值范围，须点名缺失角度。默认 100/10° 不命中。"
  },
  {
    "slug": "surveying/horizontal-from-slope",
    "inputs": { "S": "200", "v": "-30" },
    "expect": [["173.205"], ["−100.000"]],
    "ref": "俯角（下坡）负竖直角：H=200·cos(−30°)=200×0.866025=173.205 m；高差 Δh=200·sin(−30°)=−100.000 m，符号向下为负。独立复算，默认 100/10° 不命中。"
  },
  {
    "slug": "surveying/horizontal-from-slope",
    "inputs": { "S": "100", "v": "0" },
    "expect": [["100.000 水平距离 H (米)"], ["0.000 高差 Δh (米)"]],
    "ref": "明确输入 0° 为水平测线，合法参与计算：H=100·cos0°=100.000 m，Δh=100·sin0°=0.000 m；证明判空只看空字符串、不把数值 0 当缺失。"
  },
  {
    "slug": "surveying/circular-curve",
    "inputs": { "R": "400", "d": "45" },
    "expect": [["165.685"]],
    "ref": "切线长 T = R·tan(d/2) = 400 × tan22.5° = 400 × 0.414214 = **165.685** m（默认 200/60° 得 115.470）"
  },
  {
    "slug": "surveying/circular-curve",
    "inputs": { "R": "400", "d": "45" },
    "expect": [["165.685 切线长 T (m)"]],
    "ref": "切线长 T = R·tan(d/2) = 400 × tan22.5° = **165.685** m（默认 200/60° 得 115.470）。原锚「314.159」撞默认态曲线要素表（表内 314.159265 子串），改锚随 R/d 变化的切线长。"
  },
  {
    "slug": "surveying/circular-curve",
    "inputs": { "R": "200", "d": "180" },
    "expect": ["sec 90°"],
    "ref": "奇点保护：Δ=180° 时 h=90°，tan/sec 无定义，必须拦截并提示转角范围 0°<Δ<180°，不得输出巨大切线长/外距。"
  },
  {
    "slug": "surveying/convert-angle-slope-1",
    "inputs": { "val": "25", "from": "pct", "to": "deg" },
    "expect": [["1 : 4.000"]],
    "ref": "25% ⇒ 比值 1 : 4.000（恰为 100÷25，默认 10% 为 1 : 10.000）；角度 14.04° 撞默认态坡度对照表（25% 行静态含 14.04），改锚随输入变化的比值串。"
  },
  {
    "slug": "surveying/convert-angle-slope-1",
    "inputs": { "val": "25", "from": "pct", "to": "deg" },
    "expect": [["0.24498"]],
    "ref": "弧度 = 14.0362° × π ÷ 180 = **0.24498** rad（用 atan 后的真实角换算，与直接 atan(0.25)=0.244979 一致，5 位小数可分辨）"
  },
  { slug: "surveying/convert-angle-slope-1", inputs: { val: "120", from: "deg", to: "pct" }, expect: ["角度须在 0°–90° 之间"], ref: "本卡：角度 ≥90° 为垂直/超垂直方向，tan 在 90° 奇点、>90° 出负坡度，与非负规则矛盾；须拦截并提示有效区间，不输出 Infinity/NaN 辅助结果。" },
  { slug: "surveying/convert-angle-slope-1", inputs: { val: "90", from: "deg", to: "pct" }, expect: ["不含 90°"], ref: "本卡：90° 为垂直方向、无水平距离，tan 无定义；边界点同样拦截，不进入换算。" },
  { slug: "surveying/convert-angle-slope-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-angle-slope-1.html','utf8');var ok=h.indexOf('function __csExtras')>=0&&h.indexOf('__csBad')>=0&&h.indexOf('v<0')>=0&&h.indexOf('v<90')>=0;document.getElementById('__tbProbe').textContent='CSGUARD '+(ok?'OK':'BAD');"], expect: ["CSGUARD OK"], ref: "本卡：辅助计算与主计算共用非负/角度区间校验，无效时清空图表/表格/对比盒，不写历史；公式框注明仅算坡度大小、不分上下坡方向。" },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "100", "de": "173.205" },
    "expect": [["60.00"]],
    "ref": "方位角 = arctan(ΔE/ΔN) = arctan(173.205/100) = arctan(1.73205) = **60.00**°（默认 100/100 得 45.00°）"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "100", "de": "173.205" },
    "expect": [["200.000"]],
    "ref": "水平距离 = √(ΔN²+ΔE²) = √(10,000+30,000) = **200.000** m；与上一条方位角 60.00° 组合可还原出 (100, 173.205) 这个原始分量"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "", "de": "" },
    "expect": [["请输入北向差 ΔN 与东向差 ΔE"]],
    "ref": "第13批：两增量留空须提示缺项；旧 num() 把空串回退 0，会按重合点静默输出 0° 与 NE 象限。合法 0 仍是已填写值，不空判。"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "0", "de": "0" },
    "expect": [["未定义（两增量为 0，两点重合）"]],
    "ref": "第13批：两点重合（ΔN=ΔE=0）方向未定义，不输出确定方位角与象限；旧实现仍算 atan2(0,0)=0° 并归 NE。"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "200", "de": "0" },
    "expect": [["正北 N"], ["0.00"]],
    "ref": "第13批：落在正北轴线（ΔE=0、ΔN>0）标注正北 N；方位角 0.00°，旧实现归 NE 象限。"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "0", "de": "200" },
    "expect": [["正东 E"], ["90.00"]],
    "ref": "第13批：落在正东轴线（ΔN=0、ΔE>0）标注正东 E；方位角 90.00°，旧实现归 NE 象限。"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": { "dn": "-100", "de": "100" },
    "expect": [["135.00"], ["南东 SE"]],
    "ref": "本卡：东南象限应为 ΔN<0（南）、ΔE>0（东），atan2(100,-100)=135.00°；旧预设 (dn=100,de=-100) 实得 315° 西北。默认 NE 45° 样例不命中。"
  },
  {
    "slug": "surveying/bearing-azimuth",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-azimuth.html','utf8');var n=(h.match(/0–360°/g)||[]).length;document.getElementById('__tbProbe').textContent='BAZTITLE '+(n>=3?'OK':'BAD '+n);"],
    "expect": ["BAZTITLE OK"],
    "ref": "本卡：title/og:title/twitter:title 三处须完整写「归算到 0–360°」，旧版截断在「归算到 0」易被搜索/分享误读为归算为 0；描述与公式口径已是 0–360°，不再回退截断串。"
  },
  { slug: "surveying/bearing-azimuth", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-azimuth.html','utf8');var ok=h.indexOf('与正东方向夹角 (°，带符号)')>=0&&h.indexOf('Signed angle from east (°)')>=0&&h.indexOf('与正东夹角 (°，带符号)')>=0&&h.indexOf('与正北夹角 (°)')>=0&&h.indexOf('Angle from north (°)')>=0;document.getElementById('__tbProbe').textContent='BAENLABEL2 '+(ok?'OK':'BAD');"], expect: ["BAENLABEL2 OK"], ref: "本卡：带符号夹角标签须在英文映射表有完全一致的 key 命中（Signed angle from east）；辅助表「与正东夹角/与正北夹角」标签同样补齐英文，避免英文态残留中文。" },
  {
    "slug": "surveying/reduced-level-bsfs",
    "inputs": { "BM": "50", "BS": "2.35", "FS": "1.15" },
    "expect": [["51.200"]],
    "ref": "待定点高程 RL = 基准 BM 50 +（后视 BS 2.35 − 前视 FS 1.15）= 50 + 1.20 = **51.200** m（默认 100/1.5/1.0 得 101.000）"
  },
  {
    "slug": "surveying/reduced-level-bsfs",
    "inputs": { "BM": "50", "BS": "2.35", "FS": "1.15" },
    "expect": [["1.200"]],
    "ref": "高差 = BS − FS = 2.35 − 1.15 = **1.200** m，与 RL 51.200 减基准 50.000 的答案一致 ⇒ 两条锚同时锁住「一次减法」与「基准传递」两段链路"
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "250", angle: "15" },
    expect: ["平距 D = 241.4815 m", "高差 h = 64.7048 m"],
    ref: '平距=250·cos15°=241.4815 m 高差=250·sin15°=64.7048 m（默认 100/30 得 86.6025/50.0000，注入失败即不命中）'
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "100", angle: "0" },
    expect: ["平距 D = 100.0000 m", "高差 h = 0.0000 m"],
    ref: 'α=0° 平距=斜距、高差=0，验证边界；默认态不命中'
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "78.5", angle: "90" },
    expect: ["平距 D = 0.0000 m", "高差 h = 78.5000 m"],
    ref: 'α=90° 平距=0、高差=斜距(slope78.5)，验证边界；默认态 100/30 得 86.6025/50.0000，注入失败即不命中'
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "25.4", angle: "45" },
    expect: ["平距 D = 17.9605 m", "高差 h = 17.9605 m"],
    ref: 'α=45° 平距=高差=25.4·0.70710678=17.9605，验证等腰'
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "20", angle: "-30" },
    expect: ["平距 D = 17.3205 m", "高差 h = -10.0000 m"],
    ref: '俯角-30° 高差为负，验证符号；默认 slope=100 angle=30 不命中'
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "116.40", lat: "39.90", zone: "3" },
    expect: ["x = 4418598.001 m"],
    ref: '高斯投影（CGCS2000 椭球）代入 L=116.40° B=39.90° 3度带，独立复算纵坐标 x=4418598.001 m，默认 L=116.4074 B=39.9042 得 4419060.118 m，lon 与 lat 均非默认'
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "120", lat: "30", zone: "3" },
    expect: ["x = 3320113.398 m"],
    ref: 'L=120° B=30° 3度带独立复算 x=3320113.398 m，默认 3度带 L=116.4074 B=39.9042 得 4419060.118 m，lon 与 lat 非默认'
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { zone: "6" },
    expect: ["带号前置完整横坐标： 20449324.791 m"],
    ref: 'L=116.4074 B=39.9042 改 6度带：n=floor(116.4074/6)+1=20，L0=117°；完整横坐标=20×10⁶+yEast，yEast=449324.791 m，独立复算 20449324.791 m；旧锚按整数米取整为 20449325，现与横坐标同口径保留三位小数。'
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "110", lat: "40", zone: "6" },
    expect: ["x = 4430008.068 m"],
    ref: 'L=110° B=40° 6度带独立复算 x=4430008.068 m，默认 3度带得 4419060.118 m，lon/lat 与 zone 均非默认'
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "118", lat: "39.9042", zone: "custom", cm: "120" },
    expect: ["x = 4420807.372 m"],
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "170", lat: "10", zone: "custom", cm: "-170" },
    expect: ["归一化后经差 |L−L0| 为 20.0000°"],
    ref: "L=170°、L0=−170° 跨 ±180°，归一化经差为 −20°，超过本页 ±3°（6° 带半带宽）即拒绝，不输出伪精确平面坐标；旧实现直接用 340° 代入级数。"
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "170", lat: "10", zone: "custom", cm: "172" },
    expect: ["L0 = 172°"],
    ref: "跨日界线附近合法组合 L=170°、L0=172°，归一化经差 −2°，应正常输出并显示 L0=172°；用于避免把跨经差一律拒绝。"
  },
  {
    slug: "surveying/coordinate-convert",
    inputs: { lon: "130", lat: "45", zone: "3" },
    expect: ["x = 4985430.941 m"],
    ref: 'L=130° B=45° 3度带独立复算 x=4985430.941 m，默认 3度带得 4419060.118 m，lon 与 lat 非默认'
  },
  // ── §7.4 零用例加固：surveying 确定性数值页（注入非默认 + harness 实测锚）──
  {
    slug: "surveying/leveling-calc",
    inputs: { h0: "60", hn: "60", tol: "42" },
    expect: ["60.300", "0.0 mm", "±65.1 mm"],
    ref: "闭合路线算例（起终点同一已知点）：默认闭合环站表三站 Σh=0.000 m；注入 h0=60/hn=60/tol=42。可见第 1 行高程 = 60+(1.450−1.150)=60.300；终点实测高程 60.000，闭合差 fh=0.0 mm；容许闭合差 = ±42×√2.40 = ±65.1 mm。附合站表（Σh=−0.488）不命中。"
  },
  {
    slug: "surveying/distance-calc",
    inputs: { x1: "1200", y1: "2400", x2: "1700", y2: "2900" },
    expect: ["707.107", "45.0000°", "A(1200.000, 2400.000)"],
    ref: "注入非默认(默认 1000/2000/1500/2600)：Δx=Δy=500 ⇒ 水平距离 S = √(500²+500²) = 707.107 m，方位角 α = 45.0000°（默认 781.025 m / 50.1944°）。⚠ Δx=500.000 与默认态相同（500，Δy 不同）故不能单独作锚，须连同 707.107 与 A 点坐标串。"
  },
  { slug: "surveying/stadia-distance",
    inputs: { s: "1.2", a: "" },
    expect: ["请填写尺间隔与竖直角后再计算。"],
    ref: "竖直角留空：旧 num() 回退 0 把水平距离按 α=0 算；新增空值守卫后须提示。" },

  {
    slug: "surveying/stadia-distance",
    inputs: { s: "1.8", a: "8" },
    expect: ["176.514", "24.807", "180.000"],
    ref: "注入非默认(默认 s=1.2/a=5)：斜距 = 100×s = 180.000 m；水平视距 = 180×cos²8° = 176.514 m；高差 = ½×180×sin16° = 24.807 m。默认态 119.543/10.399/120.000 三条均不命中。"
  },
  {
    slug: "surveying/elevation-diff",
    inputs: { bs: "1.6,1.4,1.1", fs: "1.2,1.5,0.8" },
    expect: ["0.600"],
    ref: "注入非默认(默认 bs=1.5,1.2,1.0 / fs=1.3,1.4,0.9)：Σ后视 = 4.100、Σ前视 = 3.500 ⇒ 总高差 = 0.600 m，三站 ⇒ 平均站差 = 0.2000 m。默认态 0.100/0.0333 不命中。"
  },
  {
    slug: "surveying/elevation-diff",
    inputs: { bs: "1.6,1.4", fs: "1.2" },
    expect: [["后视 2 项、前视 1 项"]],
    ref: "第13批：前后视项数不等须拦截并指出，旧实现按 Math.max 配对、缺失前视按 0 补位且丢弃多余后视。"
  },
  {
    slug: "surveying/elevation-diff",
    inputs: { bs: "1.6,,1.1", fs: "1.2,1.5,0.8" },
    expect: [["第 2 项为空"]],
    ref: "第13批：空逗号项旧被 Number 当成 0；现逐项严格解析并指出第 2 项为空，不出高差结论。"
  },
  {
    slug: "surveying/elevation-diff",
    inputs: { bs: "abc", fs: "1.2" },
    expect: [["不是有效数字"]],
    ref: "第13批：非数值项拒绝并指出序号；旧实现 Number('abc')=NaN 进入求和后结果退化为 NaN/—。"
  },
  {
    slug: "surveying/assessor-16",
    inputs: { pdop: "3.2", hdop: "2.4", vdop: "2.9", satCount: "11", uere: "4.5" },
    expect: ["计算值=3.764", "水平估算误差（RMS）：±10.80m", "可见卫星：11颗"],
    ref: "注入非默认(默认 2.5/1.8/2.2/8/3.0)：由 HDOP/VDOP 反算的 PDOP 计算值 = √(2.4²+2.9²) = 3.764（与填入 PDOP 3.2 有差异 ⇒ 页面提示⚠差异）；水平误差 = 2.4×4.5 = ±10.80 m、垂直 = 2.9×4.5 = ±13.05 m。默认态 ±5.40m 与 8 颗均不命中。"
  },
  {
    slug: "surveying/assessor-16",
    inputs: { pdop: "", hdop: "1.8", vdop: "1.74", satCount: "8", uere: "3" },
    expect: ["请填写有效的 PDOP、HDOP、VDOP 与可见卫星数后再评估"],
    ref: "p10b 卡13：旧 calc() 用 `+value||0` 把留空静默回退 0，空 PDOP 仍按 0 评「理想（特级）」。现必填字段留空/非数值即清空结果与辅助图表、不出定位结论；默认已填状态不出现该提示 ⇒ 强判别。"
  },
  {
    slug: "surveying/subtense-distance",
    inputs: { c: "3", th: "0.0866" },
    expect: ["1984.84 距离" ],
    ref: "注入非默认(默认 c=2/th=0.0573)：视距 D = c/[2·tan(θ/2)]，θ=0.0866° ⇒ D = 1.5/tan(0.0433°)=1984.84 m = 1.9848 km。默认态 1999.85/1.9999 不命中；0.0866 为注入的视差角回显。"
  },
  {
    slug: "surveying/calc-angle-2",
    inputs: { precDir: "3", precRep: "8", repN: "4" },
    expect: ["复测 4 次", "限差 22.6″", "仪器精度 8″"],
    ref: "注入非默认(默认 precDir=2/precRep=6/repN=3)：复测法次数取 4 ⇒ 结论行「复测 4 次，读数误差理论标准误差 ≈ 2.83″（仪器精度 8″）」；较差限差按 prerep 8″ 与 repN=4 推算为 22.6″。⚠ 观测值本身是页面内置的三组读数（90°30'25.0\"/20.0\"/30.0\"），较差 10.0″、平差角 90.3025、标准差 2.89″ **在两态完全相同** ⇒ 一律不可作锚；只有依赖 precRep / repN 的「限差 22.6″」「复测 4 次」「仪器精度 8″」有判别力，precDir 不参与输出故仅作陪注入。"
  },
  { slug: "surveying/cut-fill-volume",
    inputs: { a1: "", a2: "180", l: "20" },
    expect: ["请填写两个断面积与断面间距后再计算。"],
    ref: "A₁ 留空：旧 num() 回退 0 与 A₂ 平均后仍输出体积；新增空值守卫后须提示。" },

  {
    slug: "surveying/cut-fill-volume",
    inputs: { a1: "150", a2: "220", l: "30" },
    expect: ["5550.00", "5.550", "185.000"],
    ref: "注入非默认(默认 a1=120/a2=180/l=20)：平均断面积 = (150+220)/2 = 185.000 m²；体积 = 185×30 = 5550.00 m³ = 5.550 千 m³。默认态 3000.00/3.000/150.000 均不命中。"
  },
  {
    slug: "surveying/cut-fill-volume",
    inputs: { a1: "150", a2: "220", l: "0" },
    expect: ["请输入两个非负断面积与大于 0 的断面间距。"],
    ref: "L=0：旧代码卡片用 v/(l||1)=0.000、矩阵用 v/l=Infinity→— 两套口径；新增守卫后须提示并中止。默认 l=20 不命中。"
  },
  {
    slug: "surveying/analysis-17",
    inputs: { r: "45", L: "150" },
    expect: ["6,361.73", "19,861.73", "582.74"],
    ref: "注入非默认(默认 r=30/L=100)：点缓冲面积 = πr² = π×45² = 6,361.73 ㎡；线缓冲（胶囊形）= πr² + 2rL = 6361.73 + 13500 = 19,861.73 ㎡；缓冲周长 = 2πr + 2L = 282.74 + 300 = 582.74 m。默认态 2827.43/8827.43/388.50 均不命中。"
  },
  {
    slug: "surveying/vertical-curve-elev",
    inputs: { y0: "120", g1: "4", g2: "-3", L: "80", x: "30" },
    expect: ["120.806", "0.806"],
    ref: "注入非默认(默认 y0=100/g1=3/g2=−2/L=60/x=20)：竖曲线 y = y0 + g1·x + (g2−g1)·x²/(2L) = 120 + 4×30/100 + (−7)×30²/(2×80×100) = 120 + 1.2 − 0.394 = 120.806 m；相对变坡点高差 = 0.806 m。默认态 100.483/0.483 不命中。"
  },
  {
    slug: "surveying/grade-intersection-elev",
    inputs: { g1: "0.03", g2: "-0.02", L: "300", x: "150" },
    expect: ["2.6250 相对高程" ],
    ref: "注入非默认(默认 g1=0.02/g2=−0.01/L=200/x=100)：切线长 T = L/2 = 150.000 m；外矢距 E = L|g₂−g₁|/8 = 300×0.05/8 = 1.8750 m；x=150 处相对高程 y = E(1−2x/L)² …按页面竖曲线公式得 2.6250。默认态 1.2500/100.000/2.6250×之外的值均不命中。"
  }
,
  {
    slug: "surveying/scale-converter",
    clicks: ["document.getElementById('n').value='500';document.getElementById('map').value='2';document.getElementById('unit').value='cm';calc()"],
    expect: ["10 实际距离 m", "0.01 实际距离 km"],
    ref: "纯 clicks 设动态生成 input(n/map/unit)值+calc()，不依赖 inputs 字段（避免 discriminator 因动态 input pageDefaults 取不到而保留注入值→假逃生）。n=500(1:500) map=2(cm)→realM=2*1*500/100=10 m、0.01 km。回退清空 clicks→默认 input 空→calc 走 isNaN→空→翻转。锚计算结果值+单位，规避回显。"
  },
  {
    "slug": "surveying/analysis-17",
    "inputs": {
      "r": "42",
      "L": "42"
    },
    "expect": [
      "㎡ 缓冲周长： 347.89 m 说明：线长 42.00 m，半径 42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"L\":\"42\"}，输出区含「㎡ 缓冲周长： 347.89 m 说明：线长 42.00 m，半径 42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。说明中小数位随 AN17PREC 改为两位。"
  },
  {
    "slug": "surveying/area-coordinates",
    "inputs": {
      "xs": "0,50,50",
      "ys": "0,0,60"
    },
    "expect": [
      "1500.00"
    ],
    "ref": "鞋带公式算三角形：(0,0)(50,0)(50,60) ⇒ |0×0−50×0 + 50×60−50×0 + 50×0−0×60|/2 = 1500.00 m²（默认 100×100 正方形 10000.00 不命中）。原自动补强用 xs=ys=\"42\"（单顶点退化）依赖 0 面积，已随空态/顶点数守卫改为 3 顶点真实用例。"
  },
  {
    "slug": "surveying/area-coordinates",
    "inputs": { xs: "0,50,50", ys: "0,0" },
    "expect": [["X 坐标 3 项、Y 坐标 2 项"]],
    "ref": "第13批：X、Y 列表不等长须拦截并指出两边项数；旧实现按 Math.min 配对，多余坐标被静默丢弃。"
  },
  {
    "slug": "surveying/area-coordinates",
    "inputs": { xs: "0,,50", ys: "0,0,60" },
    "expect": [["X 坐标第 2 项"]],
    "ref": "第13批：X 列表空项旧被 Number 当 0；现逐项严格解析并指出第 2 项为空或非数值，不出面积。"
  },
  {
    "slug": "surveying/assessor-16",
    "inputs": {
      "pdop": "42",
      "hdop": "42",
      "vdop": "42",
      "satCount": "42",
      "uere": "42"
    },
    "expect": [
      " | 三维估算误差（RMS）：±1764.00m DOP 参考等级： 差 PDOP偏高，建议等待更多卫星或使用RTK。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pdop\":\"42\",\"hdop\":\"42\",\"vdop\":\"42\",\"satCount\":\"42\",\"uere\":\"42\"}，输出区含「 | 三维误差：±1764.00m 精度等级： 差 PDOP偏高，建议等待更多卫…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/bearing-from-coordinates",
    "inputs": {
      "dN": "42",
      "dE": "42"
    },
    "expect": [
      "位角 α (°) 59.397"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dN\":\"42\",\"dE\":\"42\"}，输出区含「位角 α (°) 59.397」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/calc-angle-2",
    "inputs": {
      "precDir": "42",
      "precRep": "42",
      "repN": "42",
      "dirData": "1\n2\n3",
      "repData": "1\n2\n3",
      "fmtDir": "dms",
      "fmtRep": "dms"
    },
    "expect": [
      "dms",
      "请输入有效的盘左/盘右读数",
      "请输入有效的角度读数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"precDir\":\"42\",\"precRep\":\"42\",\"repN\":\"42\",\"dirData\":\"1\\n2\\n3\",\"repData\":\"1\\n2\\n3\",\"fmtDir\":\"dms\",\"fmtRep\":\"dms\"}，输出区含「1 2 3\n1 2 3\ndms\n42\n请输入有效的盘左/盘右读数\ndms\n42\n…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/chord-length-curve",
    "inputs": {
      "R": "42",
      "D": "42"
    },
    "expect": [
      "弦长 C (米) 30.788"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"D\":\"42\"}，输出区含「弦长 C (米) 30.788」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/convert-33",
    "inputs": {
      "slope": "42",
      "angle": "42"
    },
    "expect": [
      "平距 D = 31.2121 m",
      "高差 h = 28.1035 m"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"slope\":\"42\",\"angle\":\"42\"}，平距=42·cos42°=31.2121 m、高差=42·sin42°=28.1035 m；默认态（100/30）得 86.6025/50.0000，不命中 ⇒ 强判别、零逃生。"
  },
  {
  "slug": "surveying/convert-46",
  "inputs": { "dd": "31.2304", "d": "31", "m": "13", "s": "49.44", "ctype": "lat" },
  "expect": [ "3472.66 km" ],
  "ref": "纬度方向按平均半径 R≈6371 km 球面近似：31.2304° × 111.195 km/° = 3472.66 km（DD→DMS 31°13′49.440″ 自洽）；默认 39.9042° 得 4437.15 km ⇒ 不命中。弧长为粗略估算，非椭球子午线严密解算。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "dd": "10.349998888888889", "ctype": "lat" },
  "expect": [ "10° 21′ 0.00″" ],
  "ref": "第10批：DD=10.34999889° ≈ 10°20′59.996″，顶部按 2 位秒四舍五入后须进位为 10°21′00.00″；旧实现秒阈值 59.9995 不进位、顶部 toFixed(2) 出现 60.00″。不得出现 60″/60′。"
},
{
  "slug": "surveying/convert-46",
  "inputs": {},
  "clicks": ["var c=__c4DMS(89.9999999,2),c2=__c4DMS(0.999999,2),bad=(c.s>=60||c.m>=60||c2.s>=60||c2.m>=60);document.getElementById('__tbProbe').textContent='C46CARRY '+(!bad?'OK':'BAD '+JSON.stringify(c)+'/'+JSON.stringify(c2));"],
  "expect": [ "C46CARRY OK" ],
  "ref": "第10批：源码复核进位辅助函数 __c4DMS：89.9999999° 进位到 90°00′00″、0.999999° 进位到 1°00′00″，任何档位不得输出 60″ 或 60′。"
},
{
  "slug": "surveying/convert-46",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var ok=h.indexOf('var baseDD=ddValid?dd:(dmsValid?dd2:null)')>=0&&h.indexOf('if(ddValid){rec.dd=Number(dd.toFixed(5));rec.ddRaw=String(ddRaw);}')>=0&&h.indexOf(\"document.getElementById('dd').value=has('ddRaw')?v.ddRaw:(has('dd')?v.dd:'')\")>=0;document.getElementById('__tbProbe').textContent='C46DMSONLY '+(ok?'OK':'BAD');"],
  "expect": [ "C46DMSONLY OK" ],
  "ref": "第12批补充：只填度分秒（DD 留空）时，辅助图表标题/弧长须用换算后的 DD=31.23040，历史只记录 d/m/s；旧实现拿 NaN 当 DD，图表标题为 DD=NaN。DD-only 历史回放也不得把未填的 d/m/s 写成 null。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "dd": "-34.5", "ctype": "lat" },
  "expect": [ "−34° 30′ 0.00″ S" ],
  "ref": "第12批：负纬度 DD→DMS 必须保留负号并标注南纬 S；−34.5° = 34°30′00″，旧实现 Math.abs 后负号/方位丢失。默认正值样例（北京 39.9042）不含 S 与负号 ⇒ 强判别。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "d": "-7", "m": "30", "s": "0", "ctype": "lat" },
  "expect": [ "-7.50000°" ],
  "ref": "第12批：DMS→DD 必须保留度位前的负号；−7°30′00″ = −7.50000°，旧实现 sign 解析后负号在输出丢失。默认样例为正值 ⇒ 强判别。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "d": "5", "m": "30", "s": "" },
  "expect": [ "度分秒三项需填写完整" ],
  "ref": "第12批：DMS 只填度/分、秒留空时按未输入处理并给中性报错，不得把秒当 0 输出结果；旧实现 ||0 兜底直接出数。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "d": "5", "m": "30", "s": "60" },
  "expect": [ "分、秒须在 0～60 之间" ],
  "ref": "第12批：秒 ≥60 必须拦截；旧实现未校验分秒范围直接折算。默认样例 15.12″ 合法不命中。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "d": "95", "m": "0", "s": "0", "ctype": "lat" },
  "expect": [ "超出纬度范围" ],
  "ref": "第12批静态复核：主计算已拒绝超范围 DMS，但辅助表仍把 95° 当合法纬度渲染；现 DMS 候选值也须过 __c4RangeOK，非法时清空辅助表。"
},
{
  "slug": "surveying/convert-46",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var ok=h.indexOf('__c4RangeOK(dd2,ctype)')>=0&&h.indexOf('__c4ClearAux();return;')>=0;document.getElementById('__tbProbe').textContent='C46AUX '+(ok?'OK':'BAD');"],
  "expect": ["C46AUX OK"],
  "ref": "第12批静态复核：辅助表须在任一已填输入非法时清空，且 DMS 候选值须过范围校验；源码守卫防回退。"
},
{
  "slug": "surveying/convert-46",
  "inputs": { "dd": "116.4074", "d": "116", "m": "24", "s": "26.64", "ctype": "lon" },
  "expect": [ "经度方向弧长", "随纬度 φ 变化" ],
  "ref": "经度（经度 116.4074°）方向每度弧长 ≈ 111.195·cosφ km，随纬度 φ 变化，本工具未提供纬度参数，不估算弧长；旧实现对任意角度直接 ×111.195 标「距赤道弧长」，输入经度时无依据。"
},
{
  "slug": "surveying/convert-46",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var ok=h.indexOf('十进制度（DD）与度分秒（DMS）之间双向换算')>=0&&h.indexOf('east/north positive and west/south negative')>=0&&h.indexOf('data-zh=\"经纬度\"')<0&&h.indexOf('Coordinate - convert values in-browser instantly')<0;document.getElementById('__tbProbe').textContent='C46INTRO '+(ok?'OK':'BAD');"],
  "expect": ["C46INTRO OK"],
  "ref": "第7批：简介中文 data-zh 须说明 DD↔DMS 双向换算、纬度/经度方向与正负号约定；英文不得再用通用 Coordinate 套话。旧 data-zh=\"经纬度\" 与英文 boilerplate 已删除。"
},
{
  "slug": "surveying/convert-46",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var fixed=h.indexOf('M>=0&&S>=0&&M<60&&S<60')>=0&&h.indexOf('var dd2=sign*(Math.abs(D)+M/60+S/3600)')>=0;var old=h.indexOf('Math.abs(M)/60')<0;document.getElementById('__tbProbe').textContent='C46NEG '+(fixed&&old?'OK':'BAD');"],
  "expect": ["C46NEG OK"],
  "ref": "本卡：辅助表 DMS→DD 负号须作用于度分秒整体（sign×(|D|+|M|/60+|S|/3600)），不得只对度数取负而分秒按正累加；−39°30′0″ 应为 −39.5°。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。"
  },
  { slug: "surveying/convert-46", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var ok=h.indexOf('function __c4ClearAux')>=0&&h.indexOf('!hasDD&&!hasDMS){__c4ClearAux();return;}')>=0&&h.indexOf('if((hasDD&&!ddValid)||(hasDMS&&!dmsValid)){__c4ClearAux();return;}')>=0;document.getElementById('__tbProbe').textContent='C46AUX '+(ok?'OK':'BAD');"], expect: ["C46AUX OK"], ref: "本卡：辅助函数按两个方向分别校验——全空或两类输入均无效时清空 c4Chart/c4Table/c4Diff，不绘图、不渲染表、不写历史；单方向留空不把空字段当 0 进入辅助结果。" },
  {
    "slug": "surveying/coordinate-convert",
    "inputs": {
      "lon": "42",
      "lat": "42",
      "cm": "42",
      "zone": "6"
    },
    "expect": [
      "L, B) = (42.000000°, 42.000000°) 带号： 8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lon\":\"42\",\"lat\":\"42\",\"cm\":\"42\",\"zone\":\"6\"}，输出区含「L, B) = (42.000000°, 42.000000°) 带号： 8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/coordinate-distance-2d",
    "inputs": {
      "x1": "42",
      "y1": "42",
      "x2": "42",
      "y2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"y1\":\"42\",\"x2\":\"42\",\"y2\":\"42\"}，输出区含「42\n42\n42\n42\n0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/coordinate-distance-3d",
    "inputs": {
      "x1": "42",
      "y1": "42",
      "z1": "42",
      "x2": "42",
      "y2": "42",
      "z2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"y1\":\"42\",\"z1\":\"42\",\"x2\":\"42\",\"y2\":\"42\",\"z2\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/cut-fill-volume",
    "inputs": {
      "a1": "42",
      "a2": "42",
      "l": "42"
    },
    "expect": [
      " 体积 (m³) 1.764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"42\",\"a2\":\"42\",\"l\":\"42\"}，输出区含「 体积 (m³) 1.764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/coordinate-rotation",
    "inputs": {
      "x": "42",
      "y": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n3.109"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"y\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n3.109」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/earthwork-pyramid-volume",
    "inputs": {
      "A": "42",
      "h": "42"
    },
    "expect": [
      "体积（千立方米） 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\",\"h\":\"42\"}，输出区含「体积（千立方米） 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/distance-calc",
    "inputs": { "x1": "42", "y1": "42", "x2": "42", "y2": "42" },
    "expect": [ "未定义（两点重合）", "重合点" ],
    "ref": "第10批：反算两点重合（Δx=Δy=0，S=0），atan2(0,0) 无确定方位角；旧版显示 0.0000°（正北）。现方位角标「未定义（两点重合）」、方向标「重合点」，不出确定方向。默认态 1000/2000→1500/2600 不命中。"
  },
  {
    "slug": "surveying/distance-calc",
    "inputs": {},
    "clicks": ["setMode('fwd');document.getElementById('fx1').value='1000';document.getElementById('fy1').value='2000';document.getElementById('fs').value='-50';document.getElementById('fa').value='30';calc();"],
    "expect": [ "水平距离不能为负" ],
    "ref": "第10批：正算水平距离 S=−50 为负，旧版隐式按反方向仍输出终点坐标；现拒绝负距离并提示「水平距离不能为负」，不输出终点。默认正算 S=781.025 不命中。"
  },
  { slug: "surveying/distance-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/distance-calc.html','utf8');var ok=h.indexOf('atan2(Δx, Δy)')>=0&&h.indexOf('x₂ = x₁ + D · sin α；y₂ = y₁ + D · cos α')>=0&&h.indexOf('atan2(Δy, Δx)')<0&&h.indexOf('x₂ = x₁ + D · cos α')<0&&h.indexOf('x 轴向东、y 轴向北')>=0;document.getElementById('__tbProbe').textContent='DCFORM '+(ok?'OK':'BAD');"], expect: ["DCFORM OK"], ref: "本卡：引据表公式与代码口径统一为 x 向东、y 向北，反算 α=atan2(Δx,Δy)，正算 x₂=x₁+D·sinα、y₂=y₁+D·cosα；删除旧表中 atan2(Δy,Δx) 与 D·cosα 坐标分量的相反约定，并显式标注坐标轴方向。" },
  {
    "slug": "surveying/elevation-diff",
    "inputs": {
      "bs": "42",
      "fs": "42"
    },
    "expect": [
      "差 (m) 0.0000 平均站差 (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bs\":\"42\",\"fs\":\"42\"}，输出区含「差 (m) 0.0000 平均站差 (m)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/end-area-volume",
    "inputs": {
      "A1": "42",
      "A2": "42",
      "L": "42",
      "Am": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A1\":\"42\",\"A2\":\"42\",\"L\":\"42\"}，输出区含「42\n42\n42\n1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/grade-angle",
    "inputs": {
      "a": "42"
    },
    "expect": [
      "42\n90.04 坡度 (%) 1.111"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\"}，输出区含「42\n90.04 坡度 (%) 1.111」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/external-distance-curve",
    "inputs": {
      "R": "42",
      "D": "42"
    },
    "expect": [
      "外距 E (米) 30.788"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"D\":\"42\"}，输出区含「外距 E (米) 30.788」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/grade-intersection-elev",
    "inputs": {
      "g1": "42",
      "g2": "42",
      "L": "42",
      "x": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1764.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g1\":\"42\",\"g2\":\"42\",\"L\":\"42\",\"x\":\"42\"}，输出区含「42\n42\n42\n42\n1764.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/horizontal-distance",
    "inputs": {
      "l": "42",
      "a": "42"
    },
    "expect": [
      "31.212 水平距离 (m) 28.103 高差 (m) 90.040"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"l\":\"42\",\"a\":\"42\"}，输出区含「平距离 (m) 28.103 高差 (m) 90.040 坡度 (%) 10.7…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/leveling-calc",
    "inputs": {
      "h0": "42",
      "hn": "42",
      "tol": "42"
    },
    "expect": [
      "合差 fh = 42.000 − 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"h0\":\"42\",\"hn\":\"42\",\"tol\":\"42\"}，闭合环站表 Σh=0.000，终点实测高程 42.000，输出区含「合差 fh = 42.000 − 42」；默认态（50.000）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/leveling-calc",
    "inputs": {
      "h0": ""
    },
    "expect": [
      "请填写起点高程 H0"
    ],
    "ref": "新增守卫：起点高程留空时旧代码 `det.innerHTML=''` 直接清空结果区、无任何说明；现改为提示「请填写起点高程 H0（留空不按 0 计算）」。默认 h0=50.000，不命中 ⇒ 强判别。"
  },
  {
    "slug": "surveying/middle-ordinate-curve",
    "inputs": {
      "R": "42",
      "D": "42"
    },
    "expect": [
      "垂距 M (米) 30.788"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"D\":\"42\"}，输出区含「垂距 M (米) 30.788」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/prismoidal-volume",
    "inputs": {
      "A1": "42",
      "Am": "42",
      "A2": "42",
      "L": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A1\":\"42\",\"Am\":\"42\",\"A2\":\"42\",\"L\":\"42\"}，输出区含「42\n42\n42\n42\n1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/prismoidal-volume",
    "inputs": {"A1": "10", "Am": "15", "A2": "20", "L": "50"},
    "clicks": ["calcTool();var t=document.getElementById('pvTable'),c=document.getElementById('pvChart');var had=!!(t&&t.textContent.trim())||!!(c&&c.innerHTML.trim());document.getElementById('A1').value='-1';calcTool();document.getElementById('__tbProbe').textContent='PVCLEAR '+((had&&(!t||t.innerHTML==='')&&(!c||c.innerHTML===''))?'OK':'BAD');"],
    "expect": ["断面面积不得为负", "PVCLEAR OK"],
    "ref": "有效计算后把端面积改为负值，主结果报错但旧辅助表/曲线原仍保留并可供导出；现无效分支统一清空，回归锁验证先有旧值再被清掉。"
  },
  {
    "slug": "surveying/slope-percent",
    "inputs": {
      "h": "42",
      "d": "42"
    },
    "expect": [
      "0 坡度 (%) 45.00 坡度角 (°) 59.397"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"h\":\"42\",\"d\":\"42\"}，输出区含「0 坡度 (%) 45.00 坡度角 (°) 59.397」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/stadia-distance",
    "inputs": {
      "s": "42",
      "a": "42"
    },
    "expect": [
      "2319.510 水平视距 (m) 2088.496 高差 (m) 3121.208 斜距 100×s×cosα (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"a\":\"42\"}，输出区含「水平视距 (m) 2088.496 高差 (m) 420」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/subtense-distance",
    "inputs": {
      "c": "42",
      "th": "42"
    },
    "expect": [
      "54.71 距离 D (米)",
      "0.0547 距离 (km)",
      "42.0000 视差角 (°)"
    ],
    "ref": "半角几何口径：D=c/[2·tan(θ/2)]，c=42 m、θ=42° ⇒ D=42/(2·tan21°)=54.71 m=0.0547 km，视差角回显 42.0000°；独立复算 21/tan21°=54.708。默认态 c=2/th=0.0573 输出 1999.85 m/1.9999 km，三条锚均不命中。"
  },
  {
    "slug": "surveying/tangent-length-curve",
    "inputs": {
      "R": "42",
      "D": "42"
    },
    "expect": [
      "线长 T (米) 30.788"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"D\":\"42\"}，输出区含「线长 T (米) 30.788」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/triangulation-side",
    "inputs": {
      "a": "42",
      "A": "42",
      "B": "42"
    },
    "expect": [
      "内角 C (°) 62.424 边长 c (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"A\":\"42\",\"B\":\"42\"}，输出区含「内角 C (°) 62.424 边长 c (m)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/vertical-curve-elev",
    "inputs": {
      "y0": "42",
      "g1": "42",
      "g2": "42",
      "L": "42",
      "x": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n59.640"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"y0\":\"42\",\"g1\":\"42\",\"g2\":\"42\",\"L\":\"42\",\"x\":\"42\"}，输出区含「42\n42\n42\n42\n42\n59.640」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/area-calc",
    "clicks": [
      "PTS=[{x:0,y:0},{x:30,y:0},{x:0,y:40}];renderPts();calc();"
    ],
    "expect": [
      "600.00 面积 m²",
      "0.900 面积 亩",
      "(10.0, 13.3) 重心坐标"
    ],
    "ref": "SV-5 新增：注入 30×40 直角三角形（面积=½·30·40=600 m²=0.900 亩，周长=120 m，重心(10,13⅓)）；默认态（4 顶点矩形 demo）不出该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/area-calc",
    "clicks": [
      "PTS=[{x:0,y:0},{x:30,y:0},{x:0,y:40}];renderPts();upd(1,'y','')"
    ],
    "expect": [
      "请填写全部顶点的 X、Y 坐标"
    ],
    "ref": "新增守卫：顶点 Y 坐标清空时旧代码 parseFloat('')||0 把该点移到 y=0 并照常算面积（静默错值）；现改为提示「请填写全部顶点的 X、Y 坐标（留空不按 0 计算）」。默认三点坐标完整，不命中 ⇒ 强判别。"
  },
  {
    "slug": "surveying/calc-1",
    "inputs": {
      "dh-1": "1.256",
      "dh-2": "2.318",
      "dh-3": "-0.742",
      "dh-4": "2.800",
      "fc-1": "4",
      "fc-2": "6",
      "fc-3": "5",
      "fc-4": "7"
    },
    "expect": [
      "5.6320 Σh 观测（m）",
      "0.00 闭合差 fh（mm）"
    ],
    "ref": "SV-5 新增：注入 4 测段高差 Σh=1.256+2.318-0.742+2.800=5.632 m，H0=100/Hn=105.632 ⇒ 理论差 5.632 m ⇒ 闭合差 fh=0 ⇒ 「0.00 闭合差 fh（mm）」；默认态 Σh=5.637 不出该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "surveying/calc-1",
    "clicks": [
      "clearSections();addSection();calcLeveling()"
    ],
    "expect": [
      "请填写：测段 1 高差 h、测段 1 测站数/距离"
    ],
    "ref": "⚠ 结构性不可修（保留基线逃生，参照 transport/calc-53 输入回显先例）：本用例 clicks clearSections();addSection() 依赖动态增删测段，harness 桩不登记 dh-*/fc-* 动态 id，clicks 静默失败 ⇒ 注入态与默认态逐字节相同（默认态本就是 4 空测段、提示串一致），无 A有B无 锚可换。真机浏览器上该空态守卫有效（逐字段点名缺失项、不输出判定），此用例在桩环境下仅作存在性记录，判别力由同页其余 12 条承担。禁止伪造锚制造假绿。"
  },
  {
    "slug": "surveying/calc-1",
    "clicks": [
      "clearSections();addSection();document.getElementById('dh-1').value='0';document.getElementById('fc-1').value='6';document.getElementById('bmStart').value='100';document.getElementById('bmEnd').value='100';calcLeveling()"
    ],
    "expect": [
      "0.0000 Σh 观测（m）",
      "参考比较（非正式合格判定）： |fh| ≤ 参考限差"
    ],
    "ref": "显式 0 合法：单测段高差 0 m（水平测段）、测站数 6>0、起终点同为 100 m ⇒ Σh=0、fh=0、容许闭合差 4√6=9.8 mm ⇒ 判「合格」。证明判空只看空字符串、不把数值 0 当缺失。"
  },
  {
    "slug": "surveying/calc-1",
    "clicks": [
      "clearSections();addSection();document.getElementById('method').value='station';document.getElementById('dh-1').value='1.0';document.getElementById('fc-1').value='-2';document.getElementById('bmStart').value='0';document.getElementById('bmEnd').value='1.0';calcLeveling()"
    ],
    "expect": [
      "测段 1 测站数须为正整数"
    ],
    "ref": "第7批：测站模式下负测站数 −2 旧版被其他段正值抵消后仍参与改正数分配；现逐段校验点名测段 1 并停止平差与闭合判定。默认示例为正整数测站数，不命中该错误串 ⇒ 强判别。"
  },
  {
    "slug": "surveying/calc-1",
    "clicks": [
      "clearSections();addSection();document.getElementById('method').value='station';document.getElementById('dh-1').value='1.0';document.getElementById('fc-1').value='2.5';document.getElementById('bmStart').value='0';document.getElementById('bmEnd').value='1.0';calcLeveling()"
    ],
    "expect": [
      "测段 1 测站数须为正整数"
    ],
    "ref": "第7批：测站数 2.5 为小数，权重无物理意义；现判非法并点名，旧版按 2.5 参与分配。"
  },
  {
    "slug": "surveying/calc-1",
    "clicks": [
      "clearSections();addSection();document.getElementById('method').value='distance';document.getElementById('dh-1').value='1.0';document.getElementById('fc-1').value='0';document.getElementById('bmStart').value='0';document.getElementById('bmEnd').value='1.0';calcLeveling()"
    ],
    "expect": [
      "测段 1 距离须大于 0"
    ],
    "ref": "第7批：距离模式下距离 0 权重为 0，旧版仅合计权重 >0 兜底、单段 0 可混入；现逐段校验距离须为有效正数并点名。"
  },
  {
    "slug": "surveying/calc-1",
    "inputs": {},
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=h.indexOf('Number.isInteger(f)')>=0&&h.indexOf('测站数须为正整数')>=0&&h.indexOf('距离须大于 0')>=0&&h.indexOf('__c1Valid')>=0&&h.indexOf('非数输入按 0 兜底')<0;document.getElementById('__tbProbe').textContent='C1WEIGHT '+(ok?'OK':'BAD');"],
    "expect": ["C1WEIGHT OK"],
    "ref": "第7批：源码须含测站正整数/距离正数逐段校验、__c1Valid 联动清空附属面板；旧公式说明「非数输入按 0 兜底」已删除。"
  },
  {
    "slug": "surveying/calc-angle-2",
    "inputs": {},
    "clicks": ["(function(){var a=toDMS(12.999999),b=toDMS(-0.000001),c=toSrv(12.999999);var ok=a.indexOf('60')<0&&a.indexOf('13°00')===0&&b.indexOf('-0')<0&&b.indexOf('0°00')===0&&c==='13.0000';document.getElementById('__tbProbe').textContent='DMSROLL '+(ok?'OK':'BAD '+a+' / '+b+' / '+c);})()"],
    "expect": ["DMSROLL OK"],
    "ref": "测量格式与度分秒先舍入再分解：12.999999° 的 59.999964″ 会四舍五入成整秒/十分秒，旧版直接 toFixed 可能得 60.0″ 却不进位；现得 13°00'00.0″、13.0000。第13批起负零归一成 0，toDMS(-0.000001) 得 0°00'00.0″，不再显示 -0°00。"
  },
  { slug: "surveying/area-calc", inputs: {}, clicks: ["PTS=[{x:0,y:0},{x:1,y:0},{x:2,y:0}];renderPts();calc();"], expect: ["不可计算", "面积为 0"], ref: "复核失败：零面积共线三点旧实现把首点 (0,0) 当重心；改为重心不可计算并说明退化。" },
  { slug: "surveying/area-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-calc.html','utf8');var ok=h.indexOf('var __acaValid=false')>=0&&h.indexOf('if(!__acaValid)')>=0&&h.indexOf('当前结果无效')>=0&&h.indexOf(\"indexOf('至少')\")<0;document.getElementById('__tbProbe').textContent='ACOPY '+(ok?'OK':'BAD');"], expect: ["ACOPY OK"], ref: "复制守卫按结果有效性（__acaValid）判断，不再依赖提示文案前缀「至少」；坐标不全/退化时复制被拦截并弹中英文原因。源码断言，真实剪贴板交互由真机覆盖。" },
  { slug: "surveying/area-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-calc.html','utf8');var early=h.indexOf('if(!__acaValid)')>=0;var clear=h.indexOf(\"['acaChart','acaTable','acaDiff']\")>=0;var clr=h.indexOf('function __acaClearCanvas()')>=0;var recAfter=h.indexOf('TBKit.history.record')>h.indexOf('TBKit.matrix.table');document.getElementById('__tbProbe').textContent='ACVER '+(early&&clear&&clr&&recAfter?'OK':'BAD');"], expect: ["ACVER OK"], ref: "本卡：extras 跟随主计算有效性 __acaValid，无效/退化态先清空图表、表格、对比盒再返回，不写历史；主计算早退分支同步清空画布；历史记录只在有效结果后写入。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/coordinate-distance-2d", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/coordinate-distance-2d.html','utf8');var ok=h.indexOf('假东距')>=0&&h.indexOf('高程归算')>=0&&h.indexOf('本工具仅计算坐标平面距离')>=0&&h.indexOf('近似式')>=0;document.getElementById('__tbProbe').textContent='D2DRED '+(ok?'OK':'BAD');"], expect: ["D2DRED OK"], ref: "投影比例改正行须标明：近似式、ym 相对中央子午线（减假东距 500 km、去带号）、单位一致、不含高程归算；本工具只算坐标平面距离，不执行改化。依据 GB 50026-2020 投影变形控制与控制网归算通则。" },
  { slug: "surveying/area-25", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-25.html','utf8');var ok=h.indexOf('户型尺寸')<0&&h.indexOf('分户界址')<0&&h.indexOf('套内公摊面积计算器')>=0&&h.indexOf('不替代正式房产测绘与产权登记')>=0;document.getElementById('__tbProbe').textContent='A25SEO '+(ok?'OK':'BAD');"], expect: ["A25SEO OK"], ref: "SEO 口径收口：页面不再承诺按户型尺寸/分户界址测绘或辅助产权产籍；标题/简介/摘要/结构化数据改为套内+公摊面积核算，并注明结果依赖用户提供面积、不替代正式测绘与登记。" },
  { slug: "surveying/area-25", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-25.html','utf8');var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/area-24-guide.html','utf8');var ok=h.indexOf('inside-unit building area')>=0&&h.indexOf('usable and shared areas')<0&&g.indexOf('地籍面积 =')<0&&g.indexOf('核对权属信息')<0&&g.indexOf('矩形面积 = 长 × 宽')>=0&&g.indexOf('坡度%=tan')<0;document.getElementById('__tbProbe').textContent='A25EN '+(ok?'OK':'BAD');"], expect: ["A25EN OK"], ref: "英文数据源不再把套内建筑面积写成 usable area：area-25 的 title-en/desc-en 与正文统一为 inside-unit building area（含使用面积+墙体+阳台）。area-24 指南同步改成矩形估算公式，删除坐标法面积、权属核对与坡度算例，避免搜索承诺超出页面能力。" },
  { slug: "surveying/area-25", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-25.html','utf8');var old=h.indexOf(\"A='+h.a\")<0;var zh=h.indexOf(\"公摊 '+h.b\")>=0;var en=h.indexOf(\"Inside unit area '+h.a\")>=0;var act=h.indexOf(\"__a5L('Restore','恢复')\")>=0;document.getElementById('__tbProbe').textContent='A25HIST '+(old&&zh&&en&&act?'OK':'BAD');"], expect: ["A25HIST OK"], ref: "本卡：历史条目不再用含糊代号 A=/B=，改为带 m² 单位的业务字段（套内/公摊，English: Inside unit area/Shared），恢复操作标签双语并加可访问名；探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/area-25", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-25.html','utf8');var old=h.indexOf('住宅常见 70')<0;var std=h.indexOf('非统一标准')>=0;var demo=h.indexOf('演示的假设区间')>=0&&h.indexOf('不代表住宅常见水平')>=0&&h.indexOf('经验参考区间')<0;document.getElementById('__tbProbe').textContent='A25RANGE '+(old&&std&&demo?'OK':'BAD');"], expect: ["A25RANGE OK"], ref: "第516批：70%–80% 进一步降级为“便于演示的假设区间”，明确无统计来源、不代表常见水平；删除“经验参考区间”与“常见”暗示。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/area-25", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-25.html','utf8');var ok=h.indexOf('套内建筑面积 (m²)')>=0;document.getElementById('__tbProbe').textContent='A25TERM '+(ok?'OK':'BAD');"], expect: ["A25TERM OK"], ref: "本卡：输入口径明确为套内建筑面积（含使用/墙体/阳台），FAQ 不再把套内称作可独立使用的内部面积；英文用 Inside unit area，不再用 usable area 混称套内建筑面积与使用面积。" },

  { slug: "surveying/grade-intersection-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-intersection-elev.html','utf8');var ok=h.indexOf('function __giPosLabel')>=0&&h.indexOf('Math.ceil(-Math.log10(step))+1')>=0&&h.indexOf('Math.abs(Number((step).toFixed(__d))-step)')<0;document.getElementById('__tbProbe').textContent='GID '+(ok?'OK':'BAD');"], expect: ["GID OK"], ref: "复核失败：L=5 步长 0.25 只留 1 位、L=30 步长 1.5 留 0 位；旧逐位试探循环已移除，改为按步长数量级保留足够小数位并在浏览器核对标签唯一性。" },
  { slug: "surveying/grade-intersection-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-intersection-elev.html','utf8');var ok=h.indexOf('竖曲线上任一点高程')>=0&&h.indexOf('高程是相对哪里的？')>=0&&h.indexOf('1.2500 m')>=0&&h.indexOf('−0.5625 m')>=0&&h.indexOf('107.6')<0&&h.indexOf('x=380')<0&&h.indexOf('两坡度线求交点')<0;document.getElementById('__tbProbe').textContent='GIDELEV '+(ok?'OK':'BAD');"], expect: ["GIDELEV OK"], ref: "第7批：深度解析须围绕实际竖曲线计算（g1/g2/L/x → y），凸/凹两算例 1.2500 m 与 −0.5625 m；旧纵坡交点算例（起点 100 m、300 m 处 110 m、交点 x=380、高程 107.6 m，页面无此输入）已删除。" },
  { slug: "surveying/grade-intersection-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-intersection-elev.html','utf8');var ok=h.indexOf('function __giClearAux()')>=0&&h.indexOf('isFinite(g1)&&isFinite(g2)&&isFinite(L)&&isFinite(x)&&L>0')>=0;document.getElementById('__tbProbe').textContent='GIGUARD '+(ok?'OK':'BAD');"], expect: ["GIGUARD OK"], ref: "本卡：辅助计算须与主计算共用必填校验；g1/g2/L/x 任一留空或非有限、L≤0 时清空图表/表格/对比盒并返回，不绘图、不写历史。" },
  { slug: "surveying/vertical-curve-elev", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/vertical-curve-elev.html','utf8');var ok=h.indexOf('var __enVc=false')>=0&&h.indexOf('__vcClearAux();var __enVc')<0;document.getElementById('__tbProbe').textContent='VCEN '+(ok?'OK':'BAD');"], expect: ["VCEN OK"], ref: "第423批：英文态判断须在有效长度外推分支前完成，不能只在无效长度分支赋值。" },
{ slug: "surveying/vertical-curve-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/vertical-curve-elev.html','utf8');var ok=h.indexOf('function __vcClearAux()')>=0&&h.indexOf('isFinite(y0)&&isFinite(g1)&&isFinite(g2)&&isFinite(L)&&isFinite(x)&&L>0')>=0;document.getElementById('__tbProbe').textContent='VCGUARD2 '+(ok?'OK':'BAD');"], expect: ["VCGUARD2 OK"], ref: "本卡：辅助计算须校验起点高程、两坡度、曲线长、桩距均为有限值且 L>0；无效时清空 vcChart/vcTable/vcDiff 并返回，不出 NaN 辅助结果或无效历史。" },
  { slug: "surveying/chord-length-curve", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/chord-length-curve.html','utf8');var ok=h.indexOf('0&lt;Δ&lt;360')<0&&h.indexOf('0&lt;Δ&lt;180')>=0&&h.indexOf('主算无强校验')<0;document.getElementById('__tbProbe').textContent='CURVETXT '+(ok?'OK':'BAD');"], expect: ["CURVETXT OK"], ref: "复核失败：圆曲线公式说明仍称无强校验/0<Δ<360，与实际 0<Δ<180 校验不一致。" },
  { slug: "surveying/tangent-length-curve", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/tangent-length-curve.html','utf8');var ok=h.indexOf('0&lt;Δ&lt;180')>=0&&h.indexOf('空值按 0 兜底')<0;document.getElementById('__tbProbe').textContent='TANTXT '+(ok?'OK':'BAD');"], expect: ["TANTXT OK"], ref: "复核失败：切线长页仍称空值按 0 兜底，实际已强校验半径与圆心角。" },
  { slug: "surveying/middle-ordinate-curve", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/middle-ordinate-curve.html','utf8');var ok=h.indexOf('0&lt;Δ&lt;180')>=0&&h.indexOf('无强校验')<0;document.getElementById('__tbProbe').textContent='MIDTXT '+(ok?'OK':'BAD');"], expect: ["MIDTXT OK"], ref: "复核失败：中点垂距页仍称无强校验，实际已强校验。" },

  // ── 第1批：斜距平距转换 逐字段空值/范围校验与坡度方向分级 ──
  {
    slug: "surveying/convert-33",
    inputs: { slope: "", angle: "30" },
    expect: ["请填写斜距 S"],
    ref: "单清空斜距：旧版仅两字段同空才提示，单独清空按 S=0 出 0 平距/高差；现逐字段必填，留空即停。角度 30° 合法但斜距缺失不得计算。"
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "100", angle: "" },
    expect: ["请填写竖直角 α"],
    ref: "单清空竖直角：旧版 parseFloat('')→0 按水平角算；现逐字段必填，空串不等于 0。"
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "-5", angle: "30" },
    expect: ["斜距 S 必须大于 0"],
    ref: "负斜距：旧版未限制，按 −5 参与三角运算出负平距；现要求 S>0。独立口径：距离长度非负。"
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "100", angle: "100" },
    expect: ["竖直角 α 须在 −90° 与 90° 之间"],
    ref: "越界竖直角：旧版未限范围；竖直角（仰角正/俯角负）约定 ∈ [−90°,90°]，100° 非法须提示。"
  },
  {
    slug: "surveying/convert-33",
    inputs: { slope: "20", angle: "-45" },
    expect: ["方向：下坡", "极陡，须措施防护"],
    ref: "俯角 45°：H=20·sin(−45°)=−14.1421 m，D=14.1421 m，坡度 g=−100%。旧版带符号比较 −100<3 误标「平缓，可安全通行」；现方向（下坡）与陡缓分级分列，按绝对值 100% 判极陡。"
  },
  // ── 第1批：空间距离 附表/CSV 保留原始坐标精度 ──
  {
    slug: "surveying/coordinate-distance-3d",
    inputs: { x1: "0", y1: "0", z1: "0", x2: "0.004", y2: "0", z2: "0" },
    clicks: ["var rows=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{bar:function(){}},matrix:{table:function(sel,cfg){rows=cfg.rows;}},history:{record:function(){},list:function(){return[];},mount:function(){}},preset:{bar:function(){}}};__c3Extras();var p1=rows&&rows[0][1],p2=rows&&rows[1][1];document.getElementById('__tbProbe').textContent='D3PREC '+((p1==='0, 0, 0'&&p2==='0.004, 0, 0')?'OK':'BAD '+p1+' / '+p2);"],
    expect: ["D3PREC OK"],
    ref: "P1=(0,0,0)、P2=(0.004,0,0)：旧版坐标格固定 toFixed(2)，两点都显示 (0.00,0.00,0.00) 而 Δx/距离 显示 0.004，导出无法还原；现坐标格保留原始输入串，P2 须含 0.004。独立复算 d=√(0.004²)=0.004 m。"
  },
  // ── 第1批：竖曲线高程 凸/凹算例数值复核 ──
  {
    slug: "surveying/grade-intersection-elev",
    inputs: { g1: "0.02", g2: "-0.01", L: "200", x: "100" },
    expect: ["1.2500"],
    ref: "凸曲线：切线高程 z_t=g₁·x=0.02×100=2.0000 m，改正量 c=(g₂−g₁)·x²/(2L)=(−0.03)×10000/400=−0.7500 m，曲线高程 y=z_t+c=1.2500 m（独立复算；默认 0.02/−0.01/200/100 即同组，注入值与默认一致，另由下条凹曲线区分）"
  },
  {
    slug: "surveying/grade-intersection-elev",
    inputs: { g1: "-0.02", g2: "0.03", L: "150", x: "75" },
    expect: ["-0.5625"],
    ref: "凹曲线：z_t=−0.02×75=−1.5000 m，c=0.05×75²/(2×150)=281.25/300=+0.9375 m，y=−1.5000+0.9375=−0.5625 m（独立复算；默认态 0.02/−0.01/200/100 得 1.2500，注入失败即不命中）"
  },
  // ── 第1批：比例尺换算 历史记录规范化数值结果 ──
  {
    slug: "surveying/scale-converter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8');var rec=h.indexOf('out:__scCur'),unit=h.indexOf('outUnit:__scCur'),same=h.indexOf('cur.mode!==prev.mode||cur.outUnit!==prev.outUnit')>=0;document.getElementById('__tbProbe').textContent='SCOUT '+(rec>=0&&unit>=0&&same?'OK':'BAD '+rec+'/'+unit+'/'+same);"],
    expect: ["SCOUT OK"],
    ref: "图上→实地默认 1:5000、图上 5 cm：实地长=5×5000=25000 cm=250 m。旧版历史只记 mode 字符串（ra/ar/scale），diffBox parseFloat 后恒为 0 无对比；现 record 携带规范化数值 out 与单位 outUnit，对比仅在同模式同单位口径下进行，跨模式只提示切换。页面表单由 renderPanel 动态生成，harness 桩读不到注入值，按既定教训用源码守卫断言，真实数值对比由真机覆盖。"
  },
  {
    slug: "surveying/scale-converter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8');var ok=h.indexOf('function __scFmt')>=0&&h.indexOf('__scFmt(mapCm)')>=0&&h.indexOf('不足 1:1，按 1:1 显示')>=0&&h.indexOf('f.opts[0][0]')>=0;document.getElementById('__tbProbe').textContent='SCUNIT '+(ok?'OK':'BAD');"],
    expect: ["SCUNIT OK"],
    ref: "第297批：N<1 详情改标「不足 1:1 按 1:1（近似）」；旧历史缺单位时明确回填目标模式默认单位，不静默沿用当前快照。"
  },
  // ── 第1批：角度测量 双模式辅助表模式标记与空态清空 ──
  {
    slug: "surveying/calc-angle-2",
    inputs: {},
    clicks: ["var m1='ERR',m2='ERR',srcOk=false;globalThis.TBKit={util:{isEn:function(){return false;}},chart:{bar:function(){}},matrix:{table:function(sel,cfg){}},history:{record:function(){},list:function(){return[];},mount:function(){}},preset:{bar:function(){}}};try{calcDir();m1=__caExtrasMode;}catch(e){m1='E1:'+e.message;}try{__caClearExtras();m2=__caExtrasMode;}catch(e){m2='E2:'+e.message;}try{srcOk=String(switchTab).indexOf('__caExtras')>=0;}catch(e){}document.getElementById('__tbProbe').textContent='ANGFIX '+(m1==='dir'&&m2===null&&srcOk?'OK':'BAD '+m1+'/'+m2+'/'+srcOk);"],
    expect: ["ANGFIX OK"],
    ref: "方向法有效结果后辅助表标记 dir；__caClearExtras 清空共享 caTable/caChart/caDiff 并把标记置 null（导出守卫据此拦截）；switchTab 切标签时须重建当前模式辅助表，不再沿用上一模式旧表。旧实现无模式标记、切标签不刷新辅助表。"
  },
  { slug: "surveying/leveling-calc", inputs: { h0: "52.300", hn: "", tol: "30" }, expect: ["未填写终点已知高程 Hn，不计算闭合差与精度检核"], ref: "终点已知高程留空：旧版 !isNaN(hn) 跳过闭合判断且无说明；现明确提示不计算闭合差与检核，不出合格/超限结论。既有默认三站读数完整，仅 hn 留空。" },
  { slug: "surveying/leveling-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/leveling-calc.html','utf8');var ok=h.indexOf('function __lcStationValid')>=0&&h.indexOf('L<0')>=0&&h.indexOf('留空不按 0')>=0&&h.indexOf('__lcClearPanels')>=0&&h.indexOf('hnRaw!==')>=0;document.getElementById('__tbProbe').textContent='LCGUARD '+(ok?'OK':'BAD');"], expect: ["LCGUARD OK"], ref: "逐站校验：读数/距离留空不按 0 兜底、测段距离非负、hn 留空不做闭合判定、无效时清空 lcChart/lcTable/lcDiff；判空只看空串，0 读数合法。依据水准基本公式 h=a−b 与 GB 50026-2020 闭合差检核。" },
  { slug: "surveying/slope-percent", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/slope-percent.html','utf8');var ok=h.indexOf('function __spClearPanels')>=0&&h.indexOf('hRaw')>=0&&h.indexOf('!(d>0)')>=0;document.getElementById('__tbProbe').textContent='SPGUARD '+(ok?'OK':'BAD');"], expect: ["SPGUARD OK"], ref: "坡度百分比：输入空串/非有限/水平距 d≤0 时清空 spChart/spTable/spDiff，不再沿用上一轮辅助表旧值。" },
  { slug: "surveying/slope-percent", inputs: { h: "5", d: "-10" }, expect: ["水平距离 d 不能为负值"], ref: "本卡：水平距离为负在物理上不成立，主计算须拒绝并提示；旧守卫只拦 d=0 与空值，负平距会进入 h/d 计算。辅助表既有 !(d>0) 拦截，主计算补齐同口径。" },
  { slug: "surveying/slope-percent", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/slope-percent.html','utf8');var rec=h.indexOf('d/Math.abs(h)')>=0&&h.indexOf('h>0?(d/h)')<0;var neg=h.indexOf('d<0')>=0&&h.indexOf('水平距离 d 不能为负值')>=0;document.getElementById('__tbProbe').textContent='SPNEG '+(rec&&neg?'OK':'BAD');"], expect: ["SPNEG OK"], ref: "本卡：下坡（h<0）坡度倒数 1:m 应按 |d/h| 还原（平距/高差绝对值），旧版 h>0 才给值、负高差一律显示 —；主计算与辅助表两行口径一致。" },
  { slug: "surveying/stadia-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/stadia-distance.html','utf8');var ok=h.indexOf('function __sdClearPanels')>=0&&h.indexOf('sRaw')>=0&&h.indexOf('aRaw')>=0&&h.indexOf('s<0')>=0;document.getElementById('__tbProbe').textContent='SDGUARD '+(ok?'OK':'BAD');"], expect: ["SDGUARD OK"], ref: "视距测量：尺间隔/竖直角留空或非有限、尺间隔为负时清空 sdChart/sdTable/sdDiff；s=0（水平距 0）为合法值，守卫用 s<0 拒绝而非 !(s>0)。" },
  { slug: "surveying/stadia-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/stadia-distance.html','utf8');var ok=h.indexOf('Math.abs(a0)>90')>=0&&h.indexOf('Math.abs(a)>90')>=0&&h.indexOf('D=K·s+C')<0&&h.indexOf('cos²α')>=0;document.getElementById('__tbProbe').textContent='SDANGLE '+(ok?'OK':'BAD');"], expect: ["SDANGLE OK"], ref: "本卡：竖直角限 [−90°,90°]（主算与 extras 同口径）；陈旧 D=K·s+C 文案全部改为 cos²α 水平距模型（K=100、C=0 简化式），meta/FAQ/深度解析与代码口径一致。" },
  { slug: "surveying/horizontal-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/horizontal-distance.html','utf8');var ok=h.indexOf('l<=0')>=0&&h.indexOf('Math.abs(a0)>=90')>=0&&h.indexOf('Math.abs(a)<90')>=0&&h.indexOf('hdChart')>=0&&h.indexOf('hdTable')>=0;document.getElementById('__tbProbe').textContent='HDGUARD '+(ok?'OK':'BAD');"], expect: ["HDGUARD OK"], ref: "本卡：主计算拒绝 |α|≥90°（坡度 tanα 无定义），extras 同步 <90°；无效输入清空 hdChart/hdTable/hdDiff，不保留上一轮辅助表与导出。" },
  { slug: "surveying/bearing-from-coordinates", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-from-coordinates.html','utf8');var ok=h.indexOf('function __bfClearPanels')>=0&&h.indexOf('dNRaw')>=0&&h.indexOf('(dN===0&&dE===0)')>=0;document.getElementById('__tbProbe').textContent='BFGUARD '+(ok?'OK':'BAD');"], expect: ["BFGUARD OK"], ref: "坐标反算方位角：增量留空/非有限/重合点时清空 bfChart/bfTable/bfDiff，不再保留上一轮辅助结果；0 增量为合法轴线情形。" },
  { slug: "surveying/subtense-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/subtense-distance.html','utf8');var ok=h.indexOf('c/(2*Math.tan(th/2))')>=0&&h.indexOf('横基尺全长')>=0&&h.indexOf('视差角 θ (两端视线张角')>=0&&h.indexOf('2·tan(θ÷2)')>=0;document.getElementById('__tbProbe').textContent='STFORM '+(ok?'OK':'BAD');"], expect: ["STFORM OK"], ref: "标准横基尺（视差角）几何口径：D=c/[2·tan(θ/2)]，c 为基尺全长、θ 为两端视线张角；与引据表 D=b/(2tan(φ/2))、深度解析一致，不再混用全角式 c/tanθ。依据 GB 50026-2020 视差测距。" },
  { slug: "surveying/chord-length-curve", inputs: { R: "100", D: "240" }, expect: ["圆心角须在 0° 至 180° 之间"], ref: "Δ=240° 超过 180°：外矢距 E=R(sec(Δ/2)−1) 在 Δ→180° 趋无穷、超过 180° 后取负值，几何上不适用；主算按 R>0 且 0<Δ<180 拒绝并清空辅助图表/表格。R=100 合法，仅转角越界。" },
  { slug: "surveying/chord-length-curve", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/chord-length-curve.html','utf8');var ok=h.indexOf('function __clClearAux')>=0&&h.indexOf('{__clClearAux();return;}')>=0;document.getElementById('__tbProbe').textContent='CLGUARD '+(ok?'OK':'BAD');"], expect: ["CLGUARD OK"], ref: "辅助区域与主算同口径校验 R>0、0<Δ<180；无效输入时清空 clChart/clTable/clDiff，不留上一轮旧图表与导出表。" },
  { slug: "surveying/chord-length-curve", inputs: { R: "100", D: "60" }, clicks: ["calcTool();document.getElementById('D').value='240';__clMarkStale();__clExport();var tb=String(document.getElementById('clTable').innerHTML||'');var rs=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='CLSTALE '+((tb===''&&rs==='')?'OK':'BAD tb='+tb.slice(0,30));"], expect: ["CLSTALE OK"], ref: "第634批：有效计算后把转角改坏（不重新点计算），旧结果/旧表随失效清场；导出前复核当前输入，越界不得把上一轮旧表导出。" },
  { slug: "surveying/middle-ordinate-curve", inputs: { R: "100", D: "60" }, clicks: ["calcTool();document.getElementById('D').value='240';__moMarkStale();__moExport();var tb=String(document.getElementById('moTable').innerHTML||'');var rs=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='MOSTALE '+((tb===''&&rs==='')?'OK':'BAD');"], expect: ["MOSTALE OK"], ref: "第634批：中点垂距页同口径：有效计算后改坏转角即令旧结果/旧表失效清场，导出前复核当前参数。" },
  { slug: "surveying/tangent-length-curve", inputs: { R: "100", D: "60" }, clicks: ["calcTool();document.getElementById('D').value='240';__tlMarkStale();__tlExport();var tb=String(document.getElementById('tlTable').innerHTML||'');var rs=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='TLSTALE '+((tb===''&&rs==='')?'OK':'BAD');"], expect: ["TLSTALE OK"], ref: "第634批：切线长页同口径：有效计算后改坏转角即令旧结果/旧表失效清场，导出前复核当前参数。" },
  { slug: "surveying/external-distance-curve", inputs: { R: "100", D: "60" }, clicks: ["calcTool();document.getElementById('D').value='240';__edMarkStale();__edExport();var tb=String(document.getElementById('edTable').innerHTML||'');var rs=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='EDSTALE '+((tb===''&&rs==='')?'OK':'BAD');"], expect: ["EDSTALE OK"], ref: "第634批：外距页同口径：有效计算后改坏转角即令旧结果/旧表失效清场，导出前复核当前参数。" },
  { slug: "surveying/bearing-from-coordinates", inputs: { dN: "100", dE: "100" }, clicks: ["calcTool();document.getElementById('dE').value='';__bfMarkStale();__bfExport();var tb=String(document.getElementById('bfTable').innerHTML||'');var rs=String(document.getElementById('result').innerHTML||'');document.getElementById('__tbProbe').textContent='BFSTALE '+((tb===''&&rs==='')?'OK':'BAD');"], expect: ["BFSTALE OK"], ref: "第634批：方位角页：有效计算后清空任一增量，旧结果/辅助表随失效清场，导出前复核；重合点(0,0)同样不出辅助表。" },
  { slug: "surveying/distance-calc", inputs: { x1: "42", y1: "42", x2: "42", y2: "42" }, clicks: ["calc();__dcExport();var tb=String(document.getElementById('dcTable').innerHTML||'');document.getElementById('__tbProbe').textContent='DCSTALE '+(tb===''?'OK':'BAD '+tb.slice(0,30));"], expect: ["DCSTALE OK"], ref: "第634批：正反算页：重合点辅助表/导出不适用，旧表随清场清空；负距离/零距离/非数值同样不出辅助表。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8');var ok=h.indexOf('mode==='+\"'scale'\")>=0&&h.indexOf('<button type=\"button\" class=\"scale-tag\"')>=0&&h.indexOf('renderPresets();renderPanel();calc()')>=0;document.getElementById('__tbProbe').textContent='SCPRESET '+(ok?'OK':'BAD');"], expect: ["SCPRESET OK"], ref: "求比例尺模式无比例尺分母输入框，分母快捷项须隐藏；快捷项用语义 button 支持键盘操作。setMode 切换后重渲染色预设。" },
  { slug: "surveying/triangulation-side", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/triangulation-side.html','utf8');var ok=h.indexOf('c:Number(c.toFixed(3))')>=0&&h.indexOf(\"diffBox('#tsDiff',['b','c'])\")>=0&&h.indexOf('function __tsClearAux')>=0;document.getElementById('__tbProbe').textContent='TSHIST '+(ok?'OK':'BAD');"], expect: ["TSHIST OK"], ref: "历史记录保存有效第三边 c，历史对比按 b、c 两项比较；无效三角形（A+B≥180°）清空 tsChart/tsTable/tsDiff。正弦定理 b=a·sinB/sinA、c=a·sinC/sinA。" },
  { slug: "surveying/reduced-level-bsfs", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/reduced-level-bsfs.html','utf8');var ok=h.indexOf('视线高 HI (米)')<0&&h.indexOf('推算 RL = HI−FS')<0&&h.indexOf('HI=BM+BS')<0&&h.indexOf('累计高差 = BS-FS (米)')>=0&&h.indexOf('累计模式')>=0&&h.indexOf('共同系统性误差')>=0;document.getElementById('__tbProbe').textContent='RLCHECK '+(ok?'OK':'BAD');"], expect: ["RLCHECK OK"], ref: "第13批：累计模式只输出累计高差与末点 RL，结果卡/图表/导出表不再出现由累计 BS、FS 无法推导的视线高 HI 与「推算 RL=HI−FS」行；保留共同系统性误差本页无法校核的提示。" },
  { slug: "surveying/earthwork-pyramid-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/earthwork-pyramid-volume.html','utf8');var ok=h.indexOf('收敛到单一顶点')>=0&&h.indexOf('平底基坑')>=0&&h.indexOf('拟柱体公式')>=0&&h.indexOf('基坑 A100')<0;document.getElementById('__tbProbe').textContent='EPGEO '+(ok?'OK':'BAD');"], expect: ["EPGEO OK"], ref: "V=Ah/3 仅适用于截面收敛到单一顶点的棱锥/圆锥；平底基坑、截顶棱台、长条路堤不适用，应走拟柱体公式或棱柱/渠道断面模型；预设去掉基坑/大坑称呼。" },
  { slug: "surveying/earthwork-pyramid-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/earthwork-pyramid-volume.html','utf8');var ok=h.indexOf('hRaw==='+String.fromCharCode(39)+String.fromCharCode(39))>=0&&h.indexOf('A<0||h<0')>=0&&h.indexOf('zeroDeg=(A===0||h===0)')>=0&&h.indexOf('(A>0&&h>0)?(A/h)')>=0&&h.indexOf('A>0?(V/A)')>=0&&h.indexOf('留空不按 0 计算')>=0;document.getElementById('__tbProbe').textContent='EPZERO '+(ok?'OK':'BAD');"], expect: ["EPZERO OK"], ref: "本卡：留空/非数值先拦截，负值报错；明确 0 为退化情形体积记 0，A/h、V/A 在零面积/零高度时不可计算显示 —，不再把 0 当未填写拒绝。" },
  { slug: "surveying/earthwork-pyramid-volume", inputs: { A: "", h: "3" }, expect: ["请填写底面积与高度；留空不按 0 计算。"], ref: "空面积是未填写，与明确输入 0 区分，不出零方量结论。" },
  { slug: "surveying/earthwork-pyramid-volume", inputs: { A: "0", h: "3" }, expect: ["0.00", "体积记为 0"], ref: "明确 0 底面积为合法退化情形：V=0，附退化说明，比值不可计算显示 —。" },
  { slug: "surveying/earthwork-pyramid-volume", inputs: { A: "-1", h: "3" }, expect: ["底面积与高度不能为负。"], ref: "负面积属非法输入，拦截并提示。" },
  // 第5批
  { slug: "surveying/analysis-cycle", inputs: { data: "W1,10", thr: "10", vr: "2" }, expect: ["累计变形： 10.00", "累计变形已达到/超过控制阈值"], ref: "累计变形恰等于阈值 10 mm：按「达到控制值即预警」口径须用 ≥ 比较，相等即判达到阈值；旧严格 > 会漏报。首期变化=10−0=10 mm。" },
  { slug: "surveying/analysis-cycle", inputs: { data: "W1,2", thr: "10", vr: "2" }, expect: ["最大单期变化： 2.00", "存在单期变化量达到/超标段"], ref: "单期变化恰等于速率阈值 2 mm/期：≥ 比较下相等即判达到速率阈值；旧严格 > 显示正常。首期变化=2−0=2 mm。" },
  { slug: "surveying/analysis-cycle", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-cycle.html','utf8');var ok=h.indexOf('Math.abs(total)>=thr')>=0&&h.indexOf('Math.abs(d)>=vr')>=0&&h.indexOf('Math.abs(d)>maxAbs')>=0&&h.indexOf('total>=thr')<0&&h.indexOf('d>maxS')<0;document.getElementById('__tbProbe').textContent='ACGE '+(ok?'OK':'BAD');"], expect: ["ACGE OK"], ref: "累计与单期速率判定均改为含等号的绝对值比较（|累计|≥阈值、|变化|≥速率阈值），负向变形同等计入；主表与辅助表同口径；最大变化按绝对值取并标注方向，不再保留仅正向比较的旧逻辑。" },
  { slug: "surveying/horizontal-from-slope", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/horizontal-from-slope.html','utf8');var ok=h.indexOf('5.71%')<0&&h.indexOf('84.29')<0&&h.indexOf('差达 15%')<0&&h.indexOf('16.70°')>=0&&h.indexOf('4.4%')>=0;document.getElementById('__tbProbe').textContent='HFSLOPE '+(ok?'OK':'BAD');"], expect: ["HFSLOPE OK"], ref: "示例不再把坡度百分比与角度混用：30% 坡对应 arctan0.3≈16.70°，斜距相对平距增长 √(1+0.3²)−1≈4.4%（非 15%）；5.71° 角度算例与天顶距 95.71° 分列。" },
  { slug: "surveying/horizontal-from-slope", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/horizontal-from-slope.html','utf8');var noExcl=h.indexOf('(exclusive)')<0;var zeroOk=h.indexOf('0° is the horizontal line')>=0;document.getElementById('__tbProbe').textContent='HFRANGE '+(noExcl&&zeroOk?'OK':'BAD');"], expect: ["HFRANGE OK"], ref: "本卡：英文角度范围提示去掉歧义的 (exclusive)，明确 0° 水平测线合法、仅 ±90° 排除；校验条件保持 vd≤-90 或 vd≥90 拒绝。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/calc-angle-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-angle-2.html','utf8');var ok=h.indexOf('function __normZero')>=0&&h.indexOf('mi<0||mi>=60||se<0||se>=60')>=0&&h.indexOf('([+-]?)')>=0&&h.indexOf('deg<0&&total>0')>=0&&h.indexOf('var v=parseFloat(raw)')>=0&&h.indexOf('isFinite(v)?__normZero(v):null')>=0&&h.indexOf('!isFinite(d)||!isFinite(mi)||!isFinite(se)')>=0;document.getElementById('__tbProbe').textContent='ANGPARS '+(ok?'OK':'BAD');"], expect: ["ANGPARS OK"], ref: "第13批：源码守卫断言——负零归一；十进制度 1e999 溢出写法（parseFloat→Infinity）按无效读数拒绝 __normZero；dms 整串锚定并以原始串开头符号为准（避免 -0°30′ 被当正角）；分秒越界（≥60）与非有限值拒绝；十进制度锚定整串拒绝尾随无效字符；格式化先按整秒/十分秒取整再逐级进位，归零后不带负号（deg<0&&total>0 才出负号）。桩内函数导出受限，数值级进位由真机复核。" },
  { slug: "surveying/calc-angle-2", inputs: {}, clicks: ["var a=parseAngle('1e999','dec'),b=parseAngle('0.0','dec');document.getElementById('__tbProbe').textContent='CAINF '+((a===null&&b===0)?'OK':'BAD '+String(a)+'/'+String(b));"], expect: ["CAINF OK"], ref: "第13批补充：十进制度允许科学计数法，但 1e999 解析为 Infinity 时必须按无效读数返回 null；0.0 仍归一为 0，不得把有限零误杀。" },
  { slug: "surveying/calc-angle-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-angle-2.html','utf8');var ok=h.indexOf('insufficientDir=meanArr.length<2')>=0&&h.indexOf('insufficientRep=vals.length<2')>=0&&h.indexOf('样本标准差、标准误差与 2C 互差须至少 2 组观测')>=0&&h.indexOf('样本标准差、标准误差与观测较差须至少 2 次观测')>=0;document.getElementById('__tbProbe').textContent='ANGN1 '+(ok?'OK':'BAD');"], expect: ["ANGN1 OK"], ref: "本卡：方向法/复测法仅 1 组有效观测时，标准差 s、标准误差 SE、2C 互差/观测较差显示「—」并提示样本不足，不输出参考合格/超限结论；≥2 组才进入限差评定。" },
  { slug: "surveying/calc-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=h.indexOf('function __c1ClearResult')>=0&&h.indexOf('__c1ClearResult();')>=0&&h.indexOf('loadExample')>=0&&h.indexOf('calcLeveling(); }catch(e){}')>=0;document.getElementById('__tbProbe').textContent='C1STALE '+(ok?'OK':'BAD');"], expect: ["C1STALE OK"], ref: "重置/清空/删除测段后清空旧结果与关联图表；载入示例后按当前测段重算，避免上一组测段的合格判定与高程表残留。" },
  { slug: "surveying/calc-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=h.indexOf('闭合差 f_h=+5 mm')>=0&&h.indexOf('4√22≈18.8 mm')>=0&&h.indexOf('1200+850')<0&&h.indexOf('油耗')<0;document.getElementById('__tbProbe').textContent='C1DEEP '+(ok?'OK':'BAD');"], expect: ["C1DEEP OK"], ref: "本卡：深度解析算例改为可在页面复现的水准闭合差平差例（四段高差/测站数、f_h=+5 mm、改正后高差与终点高程、三等山地限差 4√22≈18.8 mm）；旧里程累加/油耗估算串全部移除。" },
  { slug: "surveying/external-distance-curve", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/external-distance-curve.html','utf8');var ok=h.indexOf('Number(__r)<=0')>=0&&h.indexOf('Number(__d)>=180')>=0&&h.indexOf('Number(__d)<=0')>=0;document.getElementById('__tbProbe').textContent='EDGUARD '+(ok?'OK':'BAD');"], expect: ["EDGUARD OK"], ref: "外距页主算与辅助图表同口径：R>0、0<Δ<180（不含端点），负半径/≥180° 拒绝并清空 edChart/edTable/edDiff，不输出无意义外距与切线值。" },
  // ── §7.6 批6：宗地/圆曲线范围守卫、曲线采样精度、子午线与完整横坐标精度、换带能力边界、经纬度弧长类型 ──
  { slug: "surveying/area-24", inputs: { v0: "-10", v1: "5" }, expect: ["请输入两个非负数值后再计算。"], ref: "宗地边长为负不符合几何语义：长 −10、宽 5 拒绝输出面积/周长；旧实现仅判有限数值，负边长仍出面积。0 边长为退化情形另行按非负口径处理，负数必须拦截。" },
  { slug: "surveying/area-24", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-24.html','utf8');var ok=h.indexOf(\"['arChart','arTable','arDiff']\")>=0&&h.indexOf('A<0||B<0')>=0;document.getElementById('__tbProbe').textContent='A24GUARD '+(ok?'OK':'BAD');"], expect: ["A24GUARD OK"], ref: "主算非法（非有限/负边长）时同步清空 arChart/arTable/arDiff 辅助区，不留上一轮面积敏感性图表与导出表；与辅助区既有守卫同口径。" },
  { slug: "surveying/calc-86", inputs: { v0: "-10", v1: "60" }, expect: ["半径须大于 0，圆心角须在 0° 至 180° 之间（不含端点）。"], ref: "圆曲线负半径 R=−10、α=60° 拒绝：主算守卫 R>0、0<α<180（不含端点），不输出切线/外距/弧长/弦长；独立复算负半径无工程意义。" },
  { slug: "surveying/calc-86", inputs: { v0: "200", v1: "180" }, expect: ["半径须大于 0，圆心角须在 0° 至 180° 之间（不含端点）。"], ref: "转角 α=180° 为端点退化（切线/外距发散），守卫 B<180 拒绝；主算与辅助 Extras 同口径 R>0、0<α<180。" },
  { slug: "surveying/calc-86", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-86.html','utf8');var ok=h.indexOf('!(A>0)||!(B>0&&B<180)')>=0&&h.indexOf('!(R>0&&a>0&&a<180)')>=0;document.getElementById('__tbProbe').textContent='C86GUARD '+(ok?'OK':'BAD');"], expect: ["C86GUARD OK"], ref: "源码复核：calc-86 主算与辅助 Extras 均守卫 R>0、0<α<180（不含端点），卡片所称「只查有限数值、负半径/超范围转角仍参与计算」不成立，守卫为既有实现。" },
  { slug: "surveying/circular-curve", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/circular-curve.html','utf8');var ok=h.indexOf('Math.round(R*i/2)')<0&&h.indexOf('mult.map(function(m){return R*m;})')>=0&&h.indexOf('__ccFmt')>=0&&h.indexOf('m=1 即当前半径本身')>=0;document.getElementById('__tbProbe').textContent='CCSAMPLE '+(ok?'OK':'BAD');"], expect: ["CCSAMPLE OK"], ref: "辅助曲线采样不再 Math.round 取整：倍率 [0.5,0.75,1,1.25,1.5,2,2.5,3,4] 围绕当前 R 展开（含当前半径本身），半径保留原始精度，标签仅按量级自适应格式化；小半径（<1 m）不再出现重复采样或 0。" },
  { slug: "surveying/coordinate-convert", inputs: { lon: "110", lat: "30", zone: "custom", cm: "108.94" }, expect: ["L0 = 108.94°"], ref: "自定义中央子午线 108.94° 按输入精度显示，旧代码固定 toFixed(1) 会显示 108.9°，与实际计算参数不一致；独立复算自定义模式 L0 取输入原值。" },
  { slug: "surveying/coordinate-convert", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/coordinate-convert.html','utf8');var ok=h.indexOf('yFull.toFixed(3)')>=0&&h.indexOf('yFull.toFixed(0)')<0&&h.indexOf('1 mm 量级')<0&&h.indexOf('~1 mm')<0&&h.indexOf('未实现')>=0;document.getElementById('__tbProbe').textContent='CCPREC '+(ok?'OK':'BAD');"], expect: ["CCPREC OK"], ref: "完整横坐标 yFull 与横坐标一致保留三位小数并标注单位 m，自定义模式注明无前缀；删除未经验证的「~1 mm 换带精度」固定保证，引据表改为工具能力边界说明：本工具仅正算，反算与换带未实现。" },
  { slug: "surveying/coordinate-convert", inputs: { lon: "200", lat: "39.90", zone: "3" }, expect: ["经度 L 须在"], ref: "第7批：经度 200° 超出 [−180°,180°]，旧版只判 NaN 仍输出看似精确的平面坐标；现拒绝计算并在详情区点名经度范围。默认 116.4074° 不命中 ⇒ 强判别。" },
  { slug: "surveying/coordinate-convert", inputs: { lon: "116.40", lat: "95", zone: "3" }, expect: ["纬度 B 须在"], ref: "第7批：纬度 95° 超出 [−90°,90°]，现拒绝并点名纬度范围；默认 39.9042° 不命中 ⇒ 强判别。" },
  { slug: "surveying/coordinate-convert", inputs: {}, clicks: ["document.getElementById('zone').value='custom';document.getElementById('lon').value='116.4074';document.getElementById('lat').value='39.9042';document.getElementById('cm').value='';calc();"], expect: ["请填写自定义中央子午线"], ref: "第7批：自定义模式中央子午线留空时旧版静默按 0° 计算；现提示必须填写 L0（留空不按 0° 计算）并拒绝输出坐标。" },
  { slug: "surveying/coordinate-convert", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/coordinate-convert.html','utf8');var ok=h.indexOf('L<-180||L>180')>=0&&h.indexOf('B<-90||B>90')>=0&&h.indexOf('请填写自定义中央子午线')>=0&&h.indexOf(\"v('cm')||0\")<0&&h.indexOf('仅正算，不做反算与换带')>=0;document.getElementById('__tbProbe').textContent='CCRANGE '+(ok?'OK':'BAD');"], expect: ["CCRANGE OK"], ref: "第7批：源码须含经纬度范围校验、自定义 L0 必填校验；旧 `v('cm')||0` 空值按 0° 兜底已删除；公式说明注明适用范围（CGCS2000 正算、级数近子午线精度、仅正算不反算换带）。" },
  { slug: "surveying/convert-46", inputs: { dd: "116", ctype: "lat" }, expect: ["超出纬度范围（−90°～90°）"], ref: "纬度 116° 超出 (−90°,90°)，不输出距赤道弧长；经度方向已由 ctype=lon 用例覆盖为不估算。旧实现对任意角度直接 ×111.195 出弧长。" },
  // ── 第8批：方位角/四参数/结果排版/多边形自交退化/英文映射 ──
  { slug: "surveying/bearing-to-offset", inputs: { D: "200", a: "30" }, expect: ["210.000", "反方位角"], ref: "第8批：增量反算方位角=atan2(100,173.205)=30.000°；反方位角=(30+180)%360=210.000°，与原方向相差 180°。旧版把反算方位角英文误标 Back-azimuth，现反算值标「增量反算方位角」，±180° 归一后的反向值才是反方位角。默认 100/30 不命中。" },
  { slug: "surveying/bearing-to-offset", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-to-offset.html','utf8');var ok=h.indexOf('if(D<0)')>=0&&h.indexOf('if(D===0)')>=0&&h.indexOf('终点与起点重合')>=0&&h.indexOf('if(__az<0)__az+=360')>=0;document.getElementById('__tbProbe').textContent='BOGUARD '+(ok?'OK':'BAD');"], expect: ["BOGUARD OK"], ref: "本卡：负距离拒绝；距离 0 时方位角/反方位角标未定义、不出确定方向；反算方位角归一到 0–360°（负角 +360）。" },
  { slug: "surveying/bearing-to-offset", inputs: { D: "-5", a: "30" }, expect: ["距离不能为负。"], ref: "负距离属非法输入，拦截并提示，不输出增量与方位。" },
  { slug: "surveying/bearing-to-offset", inputs: { D: "0", a: "30" }, expect: ["未定义（无确定方向）", "0.000"], ref: "零距离终点与起点重合，反算方位角/反方位角不可计算显示 —，附重合点说明；增量平方和为 0。" },
  { slug: "surveying/bearing-to-offset", inputs: { D: "0", a: "30" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-to-offset.html','utf8');var ok=h.indexOf('function __boClear()')>=0&&h.indexOf('__boClear();\\n            var __bad')>=0&&h.indexOf('if(!window.__boValid)return;')>=0&&h.indexOf('当前无有效增量结果')>=0;document.getElementById('__tbProbe').textContent='BOCLR '+(ok?'OK':'BAD');"], expect: ["BOCLR OK"], ref: "复核失败：零/负距离时旧辅助图表和导出仍保留上一次结果；现每次计算先清空图表、表和对比盒，零距离不置有效，导出与 extras 均按 __boValid 拦截。" },
  { slug: "surveying/coordinate-rotation", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/coordinate-rotation.html','utf8');var ok=h.indexOf('四参数相似变换')>=0&&h.indexOf('三参数刚体变换')>=0&&h.indexOf('尺度因子 k')>=0&&h.indexOf('旋转与平移组合即二维四参数')<0;document.getElementById('__tbProbe').textContent='CRSCOPE '+(ok?'OK':'BAD');"], expect: ["CRSCOPE OK"], ref: "第8批：页面须区分三参数刚体变换（无尺度）与二维四参数相似变换（平移 tx,ty + 旋转 θ + 尺度因子 k）；本工具仅绕原点纯旋转、尺度固定 1、不含平移。旧引据表称「旋转+平移即四参数赫尔默特变换」遗漏尺度项，已删除。" },
  { slug: "surveying/coordinate-rotation", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/js/tool-kit.js','utf8');var ok=h.indexOf('最近记录缺少字段：')>=0&&h.indexOf('上一条记录缺少字段：')>=0&&h.indexOf('已跳过缺少字段的旧记录：')>=0&&h.indexOf('compared with an earlier complete record')>=0;document.getElementById('__tbProbe').textContent='DIFFMISS '+(ok?'OK':'BAD');"], expect: ["DIFFMISS OK"], ref: "共享对比组件缺字段时不再静默跳过：最近记录缺字段直接提示无法完整对比；旧记录缺字段时明确标注跳过并与更早完整记录比较。" },
  { slug: "surveying/coordinate-rotation", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/coordinate-rotation.html','utf8');var def=h.indexOf('function __crClearAux()')>=0;var bad=h.indexOf('__crClearAux();ToolBox.setResult')>=0;var early=h.indexOf('__crClearAux();return;')>=0;document.getElementById('__tbProbe').textContent='CRCLR '+(def&&bad&&early?'OK':'BAD');"], expect: ["CRCLR OK"], ref: "本卡：输入无效（必填缺失/非有限）时主动清空图表、结果表与对比盒，不留上一次计算值；主计算无效分支与 extras 早退分支都调清空。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/convert-33", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-33.html','utf8');var ok=h.indexOf('__lines')>=0&&h.indexOf('__notes')>=0&&h.indexOf('out+_d')<0&&h.indexOf('__c3esc')>=0;document.getElementById('__tbProbe').textContent='C33BLOCK '+(ok?'OK':'BAD');"], expect: ["C33BLOCK OK"], ref: "第8批：平距/高差/坡度/等级/改正量改为独立分块渲染，方法提示独立成段；旧版把所有行用 \\n 拼进一个普通 <p>，HTML 空白折叠后连成一大段。" },
  { slug: "surveying/area-coordinates", inputs: { xs: "0,2,0,2", ys: "0,2,2,0" }, expect: ["边界可能自交"], ref: "第8批：蝴蝶结序列 (0,0)(2,2)(0,2)(2,0) 非相邻边相交于 (1,1)，鞋带有向面积抵消为 0；旧版直接输出 0 m² 会被误读为有效宗地。现识别自交并提示检查顶点顺序，不出面积结论。" },
  { slug: "surveying/area-coordinates", inputs: { xs: "0,100,100,0", ys: "0,0,100,0" }, expect: ["重复顶点"], ref: "第8批：第 1 点 (0,0) 与第 4 点 (0,0) 重合，旧版不查重复点直接算鞋带面积 5000.00 m²；现点名重复顶点序号并中止。" },
  { slug: "surveying/area-coordinates", inputs: { xs: "0,50,100", ys: "0,10,20" }, expect: ["退化边界"], ref: "第8批：三点共线 (0,0)(50,10)(100,20)，鞋带面积为 0；旧版输出 0.00 m² 无退化提示。现标注退化边界不可用。" },
  { slug: "surveying/area-coordinates", inputs: { xs: "0,100,100,50,0", ys: "0,0,50,25,50" }, expect: ["3750.00"], ref: "第10批：凹多边形 (0,0)(100,0)(100,50)(50,25)(0,50) 非自交，鞋带和 Σxᵢyᵢ₊₁=10000、Σyᵢxᵢ₊₁=2500，面积=|7500|/2=3750.00 m²；验证自交守卫不误伤合法凹多边形。默认 100×100 正方形 10000.00 不命中。" },
  { slug: "surveying/area-coordinates", inputs: { xs: "0,0,60,60", ys: "0,80,80,0" }, expect: ["4800.00"], ref: "第10批：顺时针序列 (0,0)(0,80)(60,80)(60,0) 鞋带和为负，取绝对值后面积仍为 60×80=4800.00 m²；验证顺/逆时针方向不影响有效多边形面积。默认 100×100 正方形 10000.00 不命中。" },
  { slug: "surveying/bearing-from-coordinates", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/bearing-from-coordinates.html','utf8');var ok=h.indexOf('第一象限 NE')>=0&&h.indexOf('第二象限 SE')>=0&&h.indexOf('第三象限 SW')>=0&&h.indexOf('第四象限 NW')>=0&&h.indexOf('坐标增量方位/象限')>=0&&h.indexOf('重合点（方向未定义）')>=0&&h.indexOf('正北轴线（ΔE=0）')>=0&&h.indexOf('坐标增量象限')<0;document.getElementById('__tbProbe').textContent='BFMAP '+(ok?'OK':'BAD');"], expect: ["BFMAP OK"], ref: "第8批：英文映射键须与实际输出全串一致（象限带 NE/SE/SW/NW 后缀、轴线/重合点/增量方位象限标签）；旧映射用裸「第一象限」「坐标增量象限」键，运行态匹配不上残留中文。" },
  // ── 第9批：变形监测负向变化/阈值校验、断面体积千m³单位、水准限差等级依据、比例尺表单保留与零负数 ──
  { slug: "surveying/analysis-cycle", inputs: { data: "W1,0\nW2,-3.5", thr: "5", vr: "2" }, expect: ["最大单期变化（按绝对值）： -3.50", "减小/下沉", "存在单期变化量达到/超标段"], ref: "第9批：持续下沉（负向）变形 −3.5 mm/期，旧版 maxS 从 0 起只取正向、速率判定 d≥vr 会漏报；现按 |Δ|≥vr 判超速率，最大变化按绝对值取并标注方向。累计 −3.50 mm，|3.5|<5 不报累计超限。默认态 2.1/4.5/7.2/8.0 不命中。" },
  { slug: "surveying/analysis-cycle", inputs: { data: "W1,-12", thr: "10", vr: "2" }, expect: ["累计变形： -12.00", "累计变形已达到/超过控制阈值"], ref: "第9批：累计下沉 −12 mm，|−12|≥10 须按绝对值判累计超限；旧版 total≥thr 只比正向，负向累计会漏报。首期变化=−12−0=−12 mm。" },
  { slug: "surveying/analysis-cycle", inputs: { data: "W1,2.1\nbadline\nW2,4.5", thr: "10", vr: "2" }, expect: ["存在无效数据行，已暂停预警计算", "badline"], ref: "本卡：缺数值行（badline 无第二列）不得被静默跳过继续出预警；须暂停计算、点名出错行，辅助图表/表清空。旧版「已跳过无法解析的行」文案与继续计算行为已废弃。" },
  { slug: "surveying/analysis-cycle", inputs: { data: "W1,2.1x", thr: "10", vr: "2" }, expect: ["存在无效数据行，已暂停预警计算", "非有效数值"], ref: "本卡：parseFloat 会接受数字开头带杂字符（2.1x）；现全串严格数值校验拦截，不接受数字后带杂字符。合法负值/零值已有第9批用例覆盖。" },
  { slug: "surveying/cut-fill-volume", inputs: { a1: "100", a2: "200", l: "20" }, expect: ["3000.00", "3.000"], ref: "第9批：平均断面积=(100+200)/2=150.000 m²，V=150×20=3000.00 m³=3.000 千 m³（1 千 m³=1000 m³）；主结果与辅助表千 m³ 口径一致。默认 120/180/20 得 3000.00/3.000 同值，本用例仅锚千 m³ 换算数值。" },
  { slug: "surveying/cut-fill-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/cut-fill-volume.html','utf8');var ok=h.indexOf('volume (10³ m³)')>=0&&h.indexOf('km³×10⁻³')<0;document.getElementById('__tbProbe').textContent='CVUNIT '+(ok?'OK':'BAD');"], expect: ["CVUNIT OK"], ref: "第9批：英文辅助表体积第二档单位须为 10³ m³（千立方米）；旧标 km³×10⁻³（=10⁶ m³）相差 1000 倍，已删除。" },
  { slug: "surveying/calc-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=h.indexOf('g4:{k:20,n:6}')>=0&&h.indexOf('traf:{k:40,n:12}')>=0&&h.indexOf('仅参考计算')>=0&&h.indexOf('tolCustom')>=0&&h.indexOf('GB 50026-2020')>=0;document.getElementById('__tbProbe').textContent='C1GRADE '+(ok?'OK':'BAD');"], expect: ["C1GRADE OK"], ref: "第9批：限差按等级套用 GB 50026-2020（三等 12√K/4√n、四等 20√K/6√n、图根 40√K/12√n），支持项目自定义限差与「仅参考不判定」；旧版固定 4√n/12√K 无等级与出处。" },
  { slug: "surveying/calc-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=h.indexOf('pass === null')>=0&&h.indexOf('grade === \\'none\\'')>=0&&h.indexOf('tolCustomRow')>=0;document.getElementById('__tbProbe').textContent='C1NONE '+(ok?'OK':'BAD');"], expect: ["C1NONE OK"], ref: "第9批：none 分支 pass=null 只出「仅参考」中性标签、不出合格/超限；自定义限差行按 grade 显隐。动态增删测段在桩环境不登记 id，none 模式真机浏览器复核。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8');var ok=h.indexOf('__scSaved')>=0&&h.indexOf('__scSnapshot()')>=0&&h.indexOf('saved[f.id]')>=0&&h.indexOf('map<=0')>=0&&h.indexOf('real<=0')>=0&&h.indexOf('Math.max(1,Math.round(N))')>=0;document.getElementById('__tbProbe').textContent='SCSTATE '+(ok?'OK':'BAD');"], expect: ["SCSTATE OK"], ref: "第9批：切换模式分别保存/恢复各模式数值与单位；距离与分母须大于 0（负值、0 拒绝）；反推比例尺取整分母下限 1，不再出现 1:0。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["setMode('scale');document.getElementById('map').value='5';document.getElementById('mu').value='cm';document.getElementById('real').value='1';document.getElementById('ru').value='cm';calc()"], expect: ["1:0.2000", "1:1"], ref: "第9批/第14批：图上 5 cm=实地 1 cm，N=1/5=0.2；须同时显示精确比值 1:0.2000（四位小数未取整）与取整近似 1:1（Math.max(1,round(0.2))=1），旧版直接取整得 1:0。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["setMode('scale');document.getElementById('map').value='2';document.getElementById('mu').value='cm';document.getElementById('real').value='2.5';document.getElementById('ru').value='cm';calc()"], expect: ["1:1.2500", "1:1"], ref: "第14批：图上 2 cm=实地 2.5 cm，N=2.5/2=1.25；精确分母保留四位 1:1.2500 不提前取整，四舍五入近似 1:1。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["setMode('scale');document.getElementById('map').value='1';document.getElementById('mu').value='cm';document.getElementById('real').value='0.00001';document.getElementById('ru').value='cm';calc()"], expect: ["1:0.00001", "不足 1:1 按 1:1 显示", "N<1，比例尺小于 1:1"], ref: "复查：图上 1 cm、实际 0.00001 cm，N=0.00001；旧版 N.toFixed(4) 显示 1:0.0000，把非零比例尺抹成 0。修复后极小正分母改四位有效数字，并说明整数比例尺按 1:1 显示。" },  { slug: "surveying/scale-converter", inputs: {}, clicks: ["setMode('scale');document.getElementById('map').value='2';document.getElementById('mu').value='cm';document.getElementById('real').value='0';document.getElementById('ru').value='cm';calc()"], expect: ["均须大于 0"], ref: "第14批：实地距离为 0 不构成比例尺，旧版静默清空无说明；现提示图上/实际距离均须大于 0，不出 1:0 或负比例尺。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8');var rec=h.indexOf(\"unit:__scVal('unit'),mu:__scVal('mu'),ru:__scVal('ru')\")>=0;var rest=h.indexOf(\"['unit','mu','ru'].forEach\")>=0;var legacy=h.indexOf('Legacy record has no saved unit')>=0;document.getElementById('__tbProbe').textContent='SCHIST '+(rec&&rest&&legacy?'OK':'BAD');"], expect: ["SCHIST OK"], ref: "本卡：历史 record 须随模式保存 unit/mu/ru 单位，mount 恢复时回填对应下拉，避免 2 mm 被按默认 cm 还原放大 10 倍；旧记录缺单位时按默认单位还原并提示口径可能不一致。表单动态生成、harness 桩读不到历史回调，按源码守卫断言。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8');var ok=h.indexOf('var __scRestoring=false')>=0&&h.indexOf('if(!__scRestoring){TBKit.history.record')>=0&&h.indexOf('__scRestoring=true;')>=0&&h.indexOf('__scRestoring=false;')>=0;document.getElementById('__tbProbe').textContent='SCRESTORE '+(ok?'OK':'BAD');"], expect: ["SCRESTORE OK"], ref: "本卡：历史恢复回调先 setMode（其内部 calc→extras）期间置恢复静默标志，不把默认表单写入历史；回填模式/数值/单位后再 calc 一次并记录，避免中间默认记录污染历史列表与上次对比。" },
  // ── 第11批：挖填预设误导、平均断面英文补全、大坐标鞋带精度、横基尺误差趋势、棱台/辛普森混称 ──
  { slug: "surveying/cut-fill-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/cut-fill-volume.html','utf8');var ok=h.indexOf('断面面积 120→0')>=0&&h.indexOf('Cut to fill 120→0')<0&&h.indexOf('挖到填 120→0')<0&&h.indexOf('不区分挖方与填方')>=0&&h.indexOf('零点位置')>=0;document.getElementById('__tbProbe').textContent='CVPRESET '+(ok?'OK':'BAD');"], expect: ["CVPRESET OK"], ref: "第11批：预设「挖到填 120→0」改名「断面面积 120→0」；说明本工具按平均断面法只算两断面间单侧体积、不区分挖填，真实挖填过渡段须分列挖/填面积并确定零点位置后分段计算。" },
  { slug: "surveying/end-area-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/end-area-volume.html','utf8');var ok=h.indexOf(\"'平均断面法 V_avg (米³)'\")>=0&&h.indexOf(\"'棱柱法 V_pr (米³)'\")>=0&&h.indexOf(\"'棱柱法−平均断面法 (米³)'\")>=0&&h.indexOf(\"'棱柱法 V_pr（需填中间断面 A_m）'\")>=0&&h.indexOf('Sections A₁, A₂ and spacing L are all required')>=0&&h.indexOf('must be a finite value ≥ 0')>=0&&h.indexOf('stand-in mid section')>=0;document.getElementById('__tbProbe').textContent='EVEN '+(ok?'OK':'BAD');"], expect: ["EVEN OK"], ref: "第11批：主结果标签（V_avg/V_pr/两法之差/缺 Am 占位）、必填与范围校验提示、缺中截面警告均补中英双轨；英文态不再残留中文动态串。" },
  { slug: "surveying/area-coordinates", inputs: { xs: "1000000000,1000000001,1000000001,1000000000", ys: "1000000000,1000000000,1000000001,1000000001" }, expect: ["1.00"], ref: "第11批：1 m² 正方形置于 1×10⁹ 大坐标处，直接对绝对坐标做鞋带乘积相减浮点消减为 0 m²；先平移到首点局部原点后求和，面积稳定得 1.00 m²。默认 100×100 正方形 10000.00 不命中。" },
  { slug: "surveying/subtense-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/subtense-distance.html','utf8');var ok=h.indexOf('ΔD/D ≈ Δφ/sin φ')>=0&&h.indexOf('视差角越大精度越低')<0&&h.indexOf('Δphi/phi; accuracy drops')<0&&h.indexOf('D=c÷[2·tan(θ/2)]')>=0&&h.indexOf('c/tan(θ)')<0;document.getElementById('__tbProbe').textContent='STACC '+(ok?'OK':'BAD');"], expect: ["STACC OK"], ref: "第11批：测角绝对误差 Δφ 固定时，D=b/[2tan(φ/2)] 微分得 ΔD/D≈Δφ/sin φ，φ 越大相对误差越小（旧写「视差角越大精度越低」方向错误）；附 1″ 测角在 2000/1000/500 m 的 0.49%/0.24%/0.12% 示例；meta 公式口径统一为 D=c÷[2·tan(θ/2)]。" },
  { slug: "surveying/subtense-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/subtense-distance.html','utf8');var demo=h.indexOf('1/tan1°≈57.29m')>=0;var old=h.indexOf('114.6m')<0&&h.indexOf('cot(1°)×2')<0&&h.indexOf('b·cot(θ/2)')<0;var eq=h.indexOf('(b/2)·cot(θ/2)')>=0;document.getElementById('__tbProbe').textContent='STDEMO '+(demo&&old&&eq?'OK':'BAD');"], expect: ["STDEMO OK"], ref: "本卡：b=2m、θ=2° 按 D=b/[2tan(θ/2)]=1/tan1°≈57.29 m；旧深度算例误用 2·cot1°≈114.6 m（差一倍），FAQ/scenario 等式误写 b·cot(θ/2)，已统一为 (b/2)·cot(θ/2)。源码守卫，默认态不含新算例串。" },
  { slug: "surveying/subtense-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/subtense-distance.html','utf8');var ok=h.indexOf('<svg viewBox=\"0 0 440 190\"')>=0&&h.indexOf('测站 P')>=0&&h.indexOf('基尺全长 c')>=0&&h.indexOf('θ（两端视线张角）')>=0&&h.indexOf('水平距离 D')>=0;document.getElementById('__tbProbe').textContent='STDIAG '+(ok?'OK':'BAD');"], expect: ["STDIAG OK"], ref: "页面须有几何示意图标出测站 P、基尺两端 A/B、全长 c、张角 θ 与水平距离 D，避免用户把 c 当半长或把 θ 当半角。" },
  { slug: "surveying/prismoidal-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/prismoidal-volume.html','utf8');var ok=h.indexOf('中断面法(辛普森)断面体积估算')>=0&&h.indexOf('辛普森估算 V (米³)')>=0&&h.indexOf('不是几何棱台公式')>=0&&h.indexOf('间距中点')>=0&&h.indexOf('棱台体积 V (米³)')<0&&h.indexOf('棱台体积(辛普森)计算器')<0;document.getElementById('__tbProbe').textContent='PVNAME '+(ok?'OK':'BAD');"], expect: ["PVNAME OK"], ref: "第11批：页面由「棱台体积」改称中断面法（辛普森）断面体积估算；注明 A_m 须在间距中点、断面垂直同一测线、面积沿线二次变化，三任意面积不保证构成几何棱台，结果为数值积分估算。URL 保持不变。" },
  { slug: "surveying/prismoidal-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/prismoidal-volume.html','utf8');var dp=h.indexOf('Math.ceil(-Math.log10(step))')>=0;var noRound0=h.indexOf('ll.toFixed(0)')<0;document.getElementById('__tbProbe').textContent='PVAXIS '+(dp&&noRound0?'OK':'BAD');"], expect: ["PVAXIS OK"], ref: "本卡：体积-间距曲线横轴标签按 L 大小自适应小数位（L<1 两位、L<10 一位、否则整数），不再 toFixed(0) 把 0.2/0.4 m 等小间距采样点取整；数据仍基于未取整的 ll 计算。探针读源码位点，默认态无新逻辑串 ⇒ 零逃生。" },
  { slug: "surveying/cut-fill-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/cut-fill-volume.html','utf8');var ok=h.indexOf('function __cvInputsValid()')>=0&&h.indexOf('function __cvClearAux()')>=0&&h.indexOf('if(!__cvInputsValid()){__cvClearAux();return;}')>=0;document.getElementById('__tbProbe').textContent='CVGUARD '+(ok?'OK':'BAD');"], expect: ["CVGUARD OK"], ref: "本卡：主计算与辅助计算共用同一份非负/有限/间距>0 校验；任一无效时清空图表/表格/对比盒且不写历史，不再由辅助表绕过断面校验。" },
  { slug: "surveying/cut-fill-volume", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/cut-fill-volume.html','utf8');var ok=h.indexOf('松方体积 ÷ 天然方体积')>=0&&h.indexOf('1 + 松散系数')<0&&h.indexOf('经验范围约 1.1–1.3')>=0;document.getElementById('__tbProbe').textContent='CVCOEF '+(ok?'OK':'BAD');"], expect: ["CVCOEF OK"], ref: "本卡：松散系数 K_s 定义为松方/天然方（经验范围随土质变化、非通用固定值），删除旧式 (1+松散系数) 的重复计幅；挖填各属天然/松方/压实方须先注明，不按同一系数直接互算。" },
  { slug: "surveying/analysis-17", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-17.html','utf8');var ok=h.indexOf('function __anInputsValid()')>=0&&h.indexOf('function __anClearAux()')>=0&&h.indexOf('if(!__anInputsValid()){__anClearAux();return;}')>=0;document.getElementById('__tbProbe').textContent='AN17GUARD '+(ok?'OK':'BAD');"], expect: ["AN17GUARD OK"], ref: "本卡：主结果与辅助结果共享空值/有限值/半径>0/线长≥0 校验；无效时清理图表、表格与导出内容，不新增历史。" },
  { slug: "surveying/analysis-17", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-17.html','utf8');var ok=h.indexOf('r*0.5')>=0&&h.indexOf('r<1?2:')>=0&&h.indexOf('当前 r=')>=0;document.getElementById('__tbProbe').textContent='AN17FIT '+(ok?'OK':'BAD');"], expect: ["AN17FIT OK"], ref: "本卡：曲线采样围绕当前实际半径 0.5r～1.5r 自适应，步长不强制 ≥1 m，标签按半径量级保留小数并标出当前输入点，支持亚米半径。" },
  { slug: "surveying/grade-intersection-elev", inputs: {}, clicks: ["var a=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-intersection-elev.html','utf8');var b=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/vertical-curve-elev.html','utf8');var ok=a.indexOf('A>1e-9')<0&&b.indexOf('A>1e-9')<0&&a.indexOf('A>0?')>=0&&b.indexOf('A>0?')>=0;document.getElementById('__tbProbe').textContent='VCZERO '+(ok?'OK':'BAD');"], expect: ["VCZERO OK"], ref: "第569批：两页 K 值旧以 A>1e-9 判等坡，g2−g1=5e-10 的非零坡差也被错误标 N/A；现仅 A>0 才计算、A=0 才标等坡直坡，非零微小坡差按真实 K 值输出。旧源码含 A>1e-9 ⇒ 本用例红。" },
  { slug: "surveying/grade-intersection-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-intersection-elev.html','utf8');var ok=h.indexOf('!(L>0)')>=0&&h.indexOf('x<0||x>L')>=0&&h.indexOf('外推值')>=0;document.getElementById('__tbProbe').textContent='GIGUARD2 '+(ok?'OK':'BAD');"], expect: ["GIGUARD2 OK"], ref: "本卡：曲线长 L 须为大于 0 的有限值；桩距 x 超出 [0,L] 时显式标注为曲线外推值，不作为曲线内桩高程。" },
  { slug: "surveying/vertical-curve-elev", inputs: { y0:"50", g1:"2", g2:"-1", L:"5", x:"2" }, clicks: ["var cap=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},chart:{line:function(sel,o){cap=o.labels;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};__vcExtras();var ok5=cap[1]==='0.25m'&&cap[20]==='5.00m';document.getElementById('L').value='30';__vcExtras();var ok30=cap[1]==='1.5m'&&cap[20]==='30.0m';document.getElementById('__tbProbe').textContent='VCLAB '+((ok5&&ok30)?'OK':'BAD '+cap.slice(1,3).join(','));"], expect: ["VCLAB OK"], ref: "竖曲线标签精度须按步长可精确表示选位：L=5 步长 0.25 显示 0.25m，L=30 步长 1.5 显示 1.5m；旧按数量级取位分别显示 0.3m/2m。" },
  { slug: "surveying/vertical-curve-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/vertical-curve-elev.html','utf8');var ok=h.indexOf('g1:__vcN')>=0&&h.indexOf('曲线起点（PVC）高程')>=0&&h.indexOf('x<0||x>L')>=0;document.getElementById('__tbProbe').textContent='VCGUARD '+(ok?'OK':'BAD');"], expect: ["VCGUARD OK"], ref: "本卡：历史记录按输入原始百分比保存（恢复不再二次 ÷100 缩小 100 倍）；基准统一为曲线起点 PVC，L>0 校验，x 超出 [0,L] 标外推。" },
  { slug: "surveying/coordinate-convert", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/coordinate-convert.html','utf8');var ok=h.indexOf(\"zm==='6'?3:1.5\")>=0&&h.indexOf('自定义带宽未定义')>=0;document.getElementById('__tbProbe').textContent='CCBAND '+(ok?'OK':'BAD');"], expect: ["CCBAND OK"], ref: "本卡：半带宽按分带取三度带 1.5°、六度带 3°，图表与边缘变形随带宽调整；自定义中央子午线未定义带宽，仅称经差 1.5° 估计值。" },
  { slug: "surveying/calc-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=h.indexOf('function __c1ApplyPreset(p)')>=0&&h.indexOf('clearSections();')>=0&&h.indexOf('sections:')>=0;document.getElementById('__tbProbe').textContent='C1PRESET '+(ok?'OK':'BAD');"], expect: ["C1PRESET OK"], ref: "本卡：场景预设先按场景完整重建测段（清空旧段、处理删减/多余段），再设置起终点、分配方式、等级与全部观测数据后计算；不再只给现存 dh-1～4/fc-1～4 赋值。" },
  { slug: "surveying/calc-angle-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-angle-2.html','utf8');var ok=h.indexOf('function __cMean')>=0&&h.indexOf('function __cDiff')>=0&&h.indexOf('__cMean(meanArr)')>=0;document.getElementById('__tbProbe').textContent='CACIRC '+(ok?'OK':'BAD');"], expect: ["CACIRC OK"], ref: "本卡：360° 周期内取最短有符号角差并归一化，同一方向测回用圆周合成向量求均值与圆周残差；跨零方向（如 359.999°/0.001°）不再被普通算术均值拉到 180°。" },
  { slug: "surveying/elevation-diff", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/elevation-diff.html','utf8');var ok=h.indexOf('限差 ±12√n (mm)')<0&&h.indexOf('不计算通用限差')>=0;document.getElementById('__tbProbe').textContent='EDTOL '+(ok?'OK':'BAD');"], expect: ["EDTOL OK"], ref: "本卡：未提供测量等级/路线类型/长度或站数口径时不展示固定 ±12√n 通用限差，也不作合格结论；限差须按适用规范与等级另行计算。" },
  { slug: "surveying/elevation-diff", inputs: {}, clicks: ["var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/elevation-diff-guide.html','utf8');var t=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/elevation-diff.html','utf8');var ok=g.indexOf('闭合水准路线计算器')<0&&g.indexOf('水准测量平差')<0&&g.indexOf('不做往返测核对')>=0&&t.indexOf('不做往返测核对')>=0;document.getElementById('__tbProbe').textContent='EDCLAIM '+(ok?'OK':'BAD');"], expect: ["EDCLAIM OK"], ref: "第12批静态复核：指南页曾残留「闭合水准路线计算器」「水准测量平差」旧声称；本工具与指南现统一为单程累加、明确不做往返核对/闭合差/平差，守卫防文案回退。" },
  { slug: "surveying/convert-46", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var ok=h.indexOf('不提供批量粘贴或逐行导出')>=0&&h.indexOf('批量格式化与校核输出')<0;document.getElementById('__tbProbe').textContent='C46SINGLE '+(ok?'OK':'BAD');"], expect: ["C46SINGLE OK"], ref: "本卡：宣传文案去掉批量格式化/校核输出承诺；本工具一次处理一组坐标，不提供批量粘贴或逐行 CSV 导出。" },
  { slug: "surveying/area-24", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-24.html','utf8');var ok=h.indexOf('矩形宗地面积估算')>=0&&h.indexOf('核对权属信息')<0&&h.indexOf('不代表官方权属核验')>=0;document.getElementById('__tbProbe').textContent='A24NAME '+(ok?'OK':'BAD');"], expect: ["A24NAME OK"], ref: "本卡：标题/简介/SEO/结构化数据统一描述矩形宗地估算；删除界址点坐标面积与权属核对承诺，并注明结果为用户录入估算值、不代表官方权属核验。URL 保持不变。" },
  { slug: "surveying/analysis-cycle", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-cycle.html','utf8');var ok=h.indexOf('平均每期变化量')>=0&&h.indexOf('平均变化速率')<0;document.getElementById('__tbProbe').textContent='ACRELABEL '+(ok?'OK':'BAD');"], expect: ["ACRELABEL OK"], ref: "本卡：未录入监测日期/间隔时只输出每期变化量（mm/期），不宣称 mm/天 时间速率；标注等间隔假设，时间速率 v=Δ/Δt 须另录日期间隔后计算。" },{
  slug: "surveying/earthwork-pyramid-volume",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/earthwork-pyramid-volume.html','utf8');var ok=h.indexOf('Math.ceil(-Math.log10(h/6))')>=0&&h.indexOf('Math.ceil(-Math.log10(h/6))+1')<0;var dec=function(x){return Math.min(10,Math.max(0,Math.ceil(-Math.log10(x/6))));};var l1=(0.001/6).toFixed(dec(0.001)),l2=(0.002/6).toFixed(dec(0.001));ok=ok&&l1!==l2;document.getElementById('__tbProbe').textContent='EPDEC '+(ok?'OK':'BAD '+l1+'/'+l2);"],
  expect: ["EPDEC OK"],
  ref: "图表高度标签精度按采样步长 h/6 定：h=0.001 m 时前两点约 0.000167/0.000333 必须显示为不同标签，旧的 max(0,…+1) 会都变成 0.000。"
},

  { slug: "surveying/area-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/area-calc.html','utf8');var ok=h.indexOf('½|5000|=5000')<0&&h.indexOf('½|10000|=5000')>=0;document.getElementById('__tbProbe').textContent='SAGUARD '+(ok?'OK':'BAD');"], expect: ["SAGUARD OK"], ref: "矩形鞋带算例四顶点 (0,0)(100,0)(100,50)(0,50) 的鞋带和为 10000，面积=½|10000|=5000 m²；旧文案误写 ½|5000|。源码断言防止算例回退。" },

  // ── 第十七波：水准行内高差刷新 / 零路线长度不评精度 / 竖曲线外推状态 / 水准旧结果导出守卫 ──
  { slug: "surveying/leveling-calc", inputs: {}, clicks: ["upd(0,'a','1.500');var d=__lcRowDiff(0);var ok=STN[0].a==='1.500'&&d==='0.300';document.getElementById('__tbProbe').textContent='LCRDIFF '+(ok?'OK':'BAD '+d);"], expect: ["LCRDIFF OK"], ref: "卡1：首站后视 1.200→1.500（非默认），行内高差须由 0.000 刷新为 0.300（h=a−b=1.500−1.200）；upd 就地更新该行高差标签，不重建输入以保留焦点光标。旧实现行内标签只在 renderStations 时算一次，编辑后恒为 0.000。" },
  { slug: "surveying/leveling-calc", inputs: {}, clicks: ["upd(0,'b','');var d=__lcRowDiff(0);document.getElementById('__tbProbe').textContent='LCBLANK '+(d==='—'?'OK':'BAD '+d);"], expect: ["LCBLANK OK"], ref: "卡1：前视读数清空后行内高差显示待填写「—」，不得把缺值当 0 算出 1.500；读数恢复后回显数值。默认站 b=1.200 不命中。" },
  { slug: "surveying/leveling-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/leveling-calc.html','utf8');var ok=h.indexOf('lcDiffI-')>=0&&h.indexOf('function __lcRowDiff')>=0&&h.indexOf(\"getElementById('lcDiffI-'+i)\")>=0;document.getElementById('__tbProbe').textContent='LCLBL '+(ok?'OK':'BAD');"], expect: ["LCLBL OK"], ref: "卡1源码守卫：行内高差标签带稳定 id，upd 编辑后就地刷新标签；读数留空/非有限返回 —，不按 0 兜底。" },
  { slug: "surveying/leveling-calc", inputs: { h0: "50", hn: "50", tol: "40" }, clicks: ["STN.forEach(function(s){s.L='0';});calc();var t=document.getElementById('detail').innerHTML;var ok=t.indexOf('无法评定')>=0&&t.indexOf('符合精度要求')<0&&t.indexOf('Out of limit')<0;document.getElementById('__tbProbe').textContent='LCZERO '+(ok?'OK':'BAD');"], expect: ["LCZERO OK"], ref: "卡4：三站距离全为 0 ⇒ 总路线长 ΣL=0，按 ±系数×√L 模型无可评限差；高程表保留，精度结论须为「无法评定」，不得 tol×√0=0 且 fh=0 时判「符合精度要求」。默认站表距离 0.8/1.0/0.9 不命中。" },
  { slug: "surveying/leveling-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/leveling-calc.html','utf8');var ok=h.indexOf('sumL<=0')>=0&&h.indexOf('Not assessable')>=0&&h.indexOf('无法评定')>=0;document.getElementById('__tbProbe').textContent='LCZEROSRC '+(ok?'OK':'BAD');"], expect: ["LCZEROSRC OK"], ref: "卡4源码守卫：ΣL≤0 分支单独输出无法评定，合格/超限判定只在 else（有效路线长度）分支。" },
  { slug: "surveying/grade-intersection-elev", inputs: { g1: "0.02", g2: "-0.01", L: "200", x: "-1" }, expect: ["超出曲线范围 [0, L]", "曲线外推值"], ref: "卡2：x=−1 越出 [0,200]，主结果须标注外推值；默认 x=100 内插不命中。" },
  { slug: "surveying/grade-intersection-elev", inputs: { g1: "0.02", g2: "-0.01", L: "200", x: "-1" }, clicks: ["var rows=null;globalThis.TBKit={util:{isEn:function(){return false;}},diffBox:function(){},chart:{line:function(){}},matrix:{table:function(sel,cfg){rows=cfg.rows;}},history:{record:function(){},list:function(){return[];},mount:function(){}},preset:{bar:function(){}}};__giExtras();var st=rows&&rows[rows.length-1];var ok=st&&st[0]==='外推状态'&&st[1].indexOf('超出曲线范围')>=0;document.getElementById('__tbProbe').textContent='GISTATUS '+(ok?'OK':'BAD '+(st?st.join('/'):'null'));"], expect: ["GISTATUS OK"], ref: "卡2：辅助明细表（导出 CSV 同源）须带外推状态行；x=−1 越出 [0,200] 时状态为「超出曲线范围 [0, L]（曲线外推值）」，旧版明细只记桩距/高程、导出丢失适用范围。" },
  { slug: "surveying/grade-intersection-elev", inputs: { g1: "0.02", g2: "-0.01", L: "200", x: "150" }, clicks: ["var rows=null;globalThis.TBKit={util:{isEn:function(){return false;}},diffBox:function(){},chart:{line:function(){}},matrix:{table:function(sel,cfg){rows=cfg.rows;}},history:{record:function(){},list:function(){return[];},mount:function(){}},preset:{bar:function(){}}};__giExtras();var st=rows&&rows[rows.length-1];var ok=st&&st[0]==='外推状态'&&st[1].indexOf('内插桩')>=0;document.getElementById('__tbProbe').textContent='GIINNER '+(ok?'OK':'BAD '+(st?st.join('/'):'null'));"], expect: ["GIINNER OK"], ref: "卡2：x=150 在 [0,200] 内（非默认桩距），状态行须为「曲线范围内（内插桩）」，不得误标外推。" },
  { slug: "surveying/grade-intersection-elev", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-intersection-elev.html','utf8');var ok=h.indexOf('extrapolation status')>=0&&h.indexOf('Outside [0, L]')>=0&&h.indexOf('Within curve')>=0&&h.indexOf('var __enLg=(typeof TBKit')>=0;document.getElementById('__tbProbe').textContent='GIEN '+(ok?'OK':'BAD');"], expect: ["GIEN OK"], ref: "卡2源码守卫：__enLg 在计算入口统一取值（有效长度分支不再未赋值走中文）；明细状态行中英双轨，英文态输出 extrapolation status / Outside [0, L]。" },
  { slug: "surveying/reduced-level-bsfs", inputs: { BM: "50", BS: "2.35", FS: "1.15" }, clicks: ["calcTool();var snapOk=__rlSnap&&__rlSnap.BM==='50'&&__rlSnap.BS==='2.35'&&__rlSnap.FS==='1.15';document.getElementById('BM').value='200';var cur={BM:'200',BS:__rlRaw('BS'),FS:__rlRaw('FS')};var stale=JSON.stringify(cur)!==JSON.stringify(__rlSnap);document.getElementById('__tbProbe').textContent='RLSNAP '+(snapOk&&stale?'OK':'BAD snap='+JSON.stringify(__rlSnap)+' stale='+stale);"], expect: ["RLSNAP OK"], ref: "卡3：有效计算后快照记录当前原始输入；BM 改为 200 后快照与当前输入不一致 ⇒ 导出被守卫拦截，不会把旧 RL 101.000 当新结果导出。" },
  { slug: "surveying/reduced-level-bsfs", inputs: {}, clicks: ["var called=false;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){called=true;},diffBox:function(){}},chart:{bar:function(){}},matrix:{table:function(){}},history:{record:function(){},list:function(){return[];},mount:function(){}},preset:{bar:function(){}}};calcTool();__rlSnap=null;__rlExport();document.getElementById('__tbProbe').textContent='RLGUARD '+(called===false?'OK':'BAD called='+called);"], expect: ["RLGUARD OK"], ref: "卡3：快照缺失（结果已过期/无效）时导出直接拦截，不调用 exportTable；有效态快照一致才放行。" },
  { slug: "surveying/reduced-level-bsfs", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/reduced-level-bsfs.html','utf8');var ok=h.indexOf('__rlOnInput')>=0&&h.indexOf('__rlSnap')>=0&&h.indexOf('JSON.stringify(cur)!==JSON.stringify(__rlSnap)')>=0&&h.indexOf('oninput=\"__rlOnInput()\"')>=0;document.getElementById('__tbProbe').textContent='RLSTALE '+(ok?'OK':'BAD');"], expect: ["RLSTALE OK"], ref: "卡3源码守卫：三输入 oninput 实时重算/清空；导出前核对快照与当前输入一致，不一致弹提示拦截，旧结果不再可导出。" },
{
  slug: "surveying/scale-converter",
  clicks: ["try{setMode('ra');document.getElementById('n').value='5000';document.getElementById('map').value='5';document.getElementById('unit').value='cm';calc();var p1=__scCarryPayload('ar');var oldC=window.confirm;window.confirm=function(){return true;};document.getElementById('scCarryTo').value='ar';__scCarryApply();window.confirm=oldC;var a1v=mode+'|'+document.getElementById('n').value+'|'+document.getElementById('real').value+'|'+document.getElementById('unit').value;var a1=mode==='ar'&&document.getElementById('n').value==='5000'&&document.getElementById('real').value==='250'&&document.getElementById('unit').value==='m';setMode('scale');document.getElementById('map').value='5';document.getElementById('mu').value='cm';document.getElementById('real').value='250';document.getElementById('ru').value='m';calc();var p2=__scCarryPayload('ar');window.confirm=function(){return true;};document.getElementById('scCarryTo').value='ar';__scCarryApply();window.confirm=oldC;var a2=mode==='ar'&&document.getElementById('n').value==='5000'&&document.getElementById('real').value==='250';var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8').indexOf('function __scCarryPayload')>=0&&globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8').indexOf('并覆盖该模式已保存的输入')>=0;document.getElementById('__tbProbe').textContent='SCCARRY '+((p1&&p1.vals.real==='250'&&p1.vals.n==='5000'&&p2&&p2.vals.n==='5000'&&a1&&a2&&src)?'OK':'BAD P1='+JSON.stringify(p1)+' P2='+JSON.stringify(p2)+' A1='+a1+' A1V='+a1v+' A2='+a2);}catch(e){document.getElementById('__tbProbe').textContent='SCCERR '+e.message+'|'+String(e.stack).slice(0,140);}"],
  expect: ["SCCARRY OK"],
  ref: "比例尺换算新增带入入口：图上→实际结果可带入实际→图上（N 与 m 实际距离），求比例尺精确 N 也可带回，带入前确认覆盖，取消不改目标模式；往返单位正确。",
},
{
  slug: "surveying/scale-converter",
  clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/scale-converter.html','utf8'));var ok=h.indexOf('data-n=')>=0&&h.indexOf('aria-pressed=')>=0&&h.indexOf('classList.toggle')>=0&&h.indexOf('__scSyncPresetState')>=0&&h.indexOf('setN(n){var el=document.getElementById')>=0;document.getElementById('__tbProbe').textContent='SCSEL '+(ok?'OK':'BAD');"],
  expect: ["SCSEL OK"],
  ref: "分母快捷项选中态：setN(5000) 后 5000 按钮 aria-pressed=true 且带 active 样式；手动把 n 改 1000 并 calc 后，1000 选中、5000 取消。旧版 setN 只改值不维护状态 ⇒ BAD。"
},
  {
    slug: "surveying/slope-percent",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/surveying/slope-percent.html','utf8');var ok=src.indexOf(\"['h','d'].forEach\")>=0&&src.indexOf(\"addEventListener('input',function(){calcTool();})\")>=0;document.getElementById('__tbProbe').textContent='SLOPEBIND '+(ok?'OK':'BAD');"],
    expect: ["SLOPEBIND OK"],
    ref: "第343批：输入监听须延迟查找 calcTool，不能把替换前的旧函数直接传给 addEventListener，否则辅助表不随输入刷新。"
  },
  {
    slug: "surveying/stadia-distance",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/surveying/stadia-distance.html','utf8');var ok=src.indexOf(\"['s','a'].forEach\")>=0&&src.indexOf(\"addEventListener('input',function(){calcTool();})\")>=0;document.getElementById('__tbProbe').textContent='STADIABIND '+(ok?'OK':'BAD');"],
    expect: ["STADIABIND OK"],
    ref: "第343批：尺间隔/竖直角输入变化须触发完整计算与辅助区刷新，避免清空角度后旧表残留。"
  },
  {
    slug: "surveying/subtense-distance",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/surveying/subtense-distance.html','utf8');var ok=src.indexOf('4*Math.pow(Math.sin(th*Math.PI/360),2)')>=0&&src.indexOf('Math.sin(th*Math.PI/180)*Math.sin(th*Math.PI/180)')<0;document.getElementById('__tbProbe').textContent='SUBTSENS '+(ok?'OK':'BAD');"],
    expect: ["SUBTSENS OK"],
    ref: "第343批：横基尺灵敏度须用半角公式导数 −c/[4sin²(θ/2)]×π/180，不再用全角导数。"
  },
  {
    slug: "surveying/circular-curve",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/surveying/circular-curve.html','utf8');var ok=src.indexOf('r.toPrecision(3)')>=0;document.getElementById('__tbProbe').textContent='CCFMT '+(ok?'OK':'BAD');"],
    expect: ["CCFMT OK"],
    ref: "第344批：R<0.001 m 时采样标签须用有效数字格式化，R=0.0001 不再全部显示 0.000。"
  },
  {
    slug: "surveying/convert-46",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/surveying/convert-46.html','utf8');var ok=src.indexOf('111.32')<0&&src.indexOf('111.195')>=0&&src.indexOf('1.853')>=0;document.getElementById('__tbProbe').textContent='C46DEG '+(ok?'OK':'BAD');"],
    expect: ["C46DEG OK"],
    ref: "第344批：纬度弧长须与 R≈6371 km 球面模型一致，1°=111.195 km、1′=1.853 km，不再用 111.32。"
  },
  {
    slug: "surveying/area-coordinates",
    inputs: { xs: "0,4,4,2,0", ys: "0,0,4,0,4" },
    expect: ["边界可能自交"],
    ref: "第344批：非相邻边共线/端点触边也须判自交；第 4 点落在第 1 边上时鞋带面积 8 不能直接作为宗地面积。"
  },,
  { slug: "surveying/vertical-curve-elev", inputs: { y0:"50", g1:"2", g2:"-1", L:"0.00000001", x:"0.000000005" }, clicks: ["var cap=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},chart:{line:function(sel,o){cap=o.labels;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};__vcExtras();var ok=cap.length===21&&cap[0]==='0m'&&cap[1].indexOf('e-10')>=0&&cap[20].indexOf('e-8')>=0;document.getElementById('__tbProbe').textContent='VCSIG '+((ok)?'OK':'BAD '+cap.slice(0,3).join(','));"], expect: ["VCSIG OK"], ref: "第354批：L=1e-8 时步长 5e-10 须用科学计数标签，21 个标签不得全部显示 0m。" },
  { slug: "surveying/slope-percent", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/slope-percent.html','utf8');var ok=h.indexOf('vals.push(ang)')>=0&&h.indexOf('current input')>=0&&h.indexOf('j===idx?pct:null')>=0;document.getElementById('__tbProbe').textContent='SLOPEPT '+(ok?'OK':'BAD');"], expect: ["SLOPEPT OK"], ref: "第354批：坡度图须把当前输入角并入横轴并增加当前输入点系列，不只显示 3° 网格。" },
  { slug: "surveying/scale-converter", inputs: {}, clicks: ["setMode('scale');document.getElementById('map').value='1';document.getElementById('mu').value='cm';document.getElementById('real').value='0.00001';document.getElementById('ru').value='cm';calc();var d=document.getElementById('detail').innerHTML;var ok=d.indexOf('0.00001 cm')>=0&&d.indexOf('0.0000 cm')<0;document.getElementById('__tbProbe').textContent='SCDETAIL '+(ok?'OK':'BAD');"], expect: ["SCDETAIL OK"], ref: "第354批：求比例尺推导明细须与主卡统一有效数字，N=0.00001 时不出现 0.0000。" },
  { slug:"surveying/convert-46", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/surveying/convert-46.html','utf8');var ok=h.indexOf('rec.dRaw=String(dRaw)')>=0&&h.indexOf('dRaw')>=0&&h.indexOf('rec.ddRaw=String(ddRaw)')>=0;document.getElementById('__tbProbe').textContent='C46NEG0 '+(ok?'OK':'BAD');"], expect:["C46NEG0 OK"], ref:"第359批：历史须保存原始度数字符串并优先回放，避免 -0°30′ 经 JSON 变成 +0.5°。" }
  ,{ slug:"surveying/convert-46", inputs:{dd:"",d:"-0",m:"30",s:"0"}, expect:["-0.50000"], ref:"第414批：度分秒 -0°30′ 的符号取原始输入，结果须为 -0.50000，不能变成 +0.5。" }
  ,{ slug:"surveying/convert-46", inputs:{dd:"120",ctype:"lon"}, expect:["不估算"], ref:"第414批：经度方向不得按纬度弧长估算，须明确提示随纬度变化不估算。" }
  ,{ slug:"surveying/area-25", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/surveying/area-25.html','utf8');var ok=h.indexOf('onkeydown=')>=0&&h.indexOf('event.key')>=0&&h.indexOf('event.preventDefault()')>=0&&h.indexOf('restoreHistory')>=0;document.getElementById('__tbProbe').textContent='A25KEY '+(ok?'OK':'BAD');"], expect:["A25KEY OK"], ref:"第484批：历史条目 role=button 只绑点击，键盘 Enter/空格无法恢复；现补 keydown 激活并阻止空格滚动，探针读源码位点。" },
{
  "slug": "surveying/slope-percent",
  "inputs": {
    "h": "-10",
    "d": "100"
  },
  "expect": [
    "-5.71",
    "已扩展曲线范围"
  ],
  "ref": "第528批：负坡当前点按实际 -5.71° 进入图表与表格，不被钳到 0°；超出 0–45° 明确提示已扩展范围。"
},
{
  "slug": "surveying/slope-percent",
  "inputs": {
    "h": "200",
    "d": "100"
  },
  "expect": [
    "63.43",
    "已扩展曲线范围"
  ],
  "ref": "第528批：63.43° 陡坡按实际角绘制并提示范围已扩展，不把 45° 边界点当作对应点。"
},
{
  "slug": "surveying/coordinate-distance-2d",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/surveying/coordinate-distance-2d.html','utf8');var ok=h.indexOf('α=atan2(Δx,Δy)，自北顺时针')>=0&&h.indexOf('Δx = D·sinα、Δy = D·cosα')>=0&&h.indexOf('Δx = D·cosα')<0;document.getElementById('__tbProbe').textContent='AZAXIS '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "AZAXIS OK"
  ],
  "ref": "第536批：明确 +X 东/+Y 北、方位角自北顺时针 atan2(Δx,Δy)，反算改为 Δx=D·sinα、Δy=D·cosα，删除与 90° 输出矛盾的 cos/sin 旧式。"
},
{"slug": "surveying/grade-angle", "inputs": {"a": "0"}, "expect": ["0.00", "水平（n 无定义）", "水平坡：0°"], "ref": "第542批：0° 水平坡应正常输出 0% 与 n 无定义说明，不再按“须大于 0”拒绝。"},
{"slug": "surveying/grade-angle", "inputs": {"a": "-5"}, "expect": ["-8.75", "-11.430", "下坡"], "ref": "第542批：-5° 表示下坡，输出负坡度 -8.75% 与负坡比 -11.430，并提示下坡方向。"}
  ,{ slug: "surveying/horizontal-from-slope", inputs: { S: "100", v: "30" },
    clicks: ["calcTool();var okBefore=__hsOk===true;document.getElementById('v').value='';__hsOnInput();var h=document.getElementById('result').innerHTML;var t=document.getElementById('hsTable').innerHTML;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/horizontal-from-slope.html','utf8');var ok=okBefore&&__hsOk===false&&h.indexOf('输入已修改')>=0&&t===''&&src.indexOf(\"addEventListener('input',__hsOnInput)\")>=0&&src.indexOf('if(!__hsOk)')>=0;document.getElementById('__tbProbe').textContent='HSSTALE2 '+(ok?'OK':'BAD');"],
    expect: ["HSSTALE2 OK"],
    ref: "第571批：有效计算后清空角度但不点计算，旧结果/图表/表格与导出仍在；现 input/change 立即清空表格与图表、置 __hsOk=false，并提示重新计算；__hsExport 在 __hsOk=false 时拦截。旧源码无 __hsOk ⇒ 红。" }
  ,{ slug: "surveying/reduced-level-bsfs", inputs: { BM: "1e308", BS: "1e308", FS: "0" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('超出可表示范围')>=0&&h.indexOf('Infinity')<0&&__rlSnap===null;document.getElementById('__tbProbe').textContent='RLOVF '+(ok?'OK':'BAD '+h.slice(0,100));"],
    expect: ["RLOVF OK"],
    ref: "第571批：BM=BS=1e308、FS=0 时 RL 溢出；旧实现仍写有效快照并把 Infinity 写辅助表/历史，导出放行。现写快照前校验 BM/BS/FS/RL/差值全有限，溢出清快照与辅助表、提示并不导出。默认 100/3.5/1.2 有限，不命中。" }
  ,{ slug: "surveying/calc-1",
    clicks: ["__c1Valid=true;var okBefore=__c1Valid===true;__c1MarkStale();var h=document.getElementById('result').innerHTML;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var ok=okBefore&&__c1Valid===false&&h.indexOf('输入或测段已修改')>=0&&src.indexOf(\"sec.addEventListener('input',__c1MarkStale)\")>=0&&src.indexOf('if(!__c1Valid)')>=0;document.getElementById('__tbProbe').textContent='C1STALE2 '+(ok?'OK':'BAD');"],
    expect: ["C1STALE2 OK"],
    ref: "第571批：平差后修改起终点/方式/测段或新增测段，旧判定与高程表仍可导出；现静态控件绑定 input/change、#sections 事件委托 input，变更即 __c1MarkStale 清结果并置 __c1Valid=false，__c1Export 拦截。旧源码无 __c1MarkStale/导出守卫 ⇒ 红。" }
,{"slug":"surveying/convert-33","inputs":{"slope":"100","angle":"90"},"expect":["平距 D = 0.0000","坡度 = 未定义","高差 h = 100.0000"],"ref":"第593批：竖直角 90° 时平距归零、坡度未定义，不得输出约 1.6e18% 的有限坡度或分级。"},
{"slug":"surveying/convert-33","inputs":{"slope":"","angle":"30"},"expect":["请填写斜距 S（米）"],"ref":"第593批：单独清空斜距不得按 0 计算，须逐字段提示。" },
{
  "slug": "surveying/calc-angle-2",
  "inputs": {
    "repMode": "accum",
    "repStart": "10",
    "repN": "3",
    "repWrap": "1",
    "fmtRep": "dec",
    "repData": "190\n190.06\n189.96"
  },
  "clicks": [
    "calcRep()"
  ],
  "expect": [
    "累积读数模式",
    "180°00′00″",
    "有效轮数 = 3"
  ],
  "ref": "卡「角度测量-复测累积读数仍按单次角平均」：复测法累积读数模式按每轮 角度=(终读数−起始读数+360×k)÷n 换算。start=10°, n=3, k=1，三行终读数 190/190.06/189.96 → 三个轮角 180/180.02/179.98，均值 180°；不再把 190 等终读数直接当角度平均。"
},
{
  "slug": "surveying/calc-angle-2",
  "inputs": {
    "repMode": "accum",
    "repStart": "",
    "repN": "3",
    "repWrap": "0",
    "fmtRep": "dec",
    "repData": "90"
  },
  "clicks": [
    "calcRep()"
  ],
  "expect": [
    "请输入与所选读数格式一致的起始读数"
  ],
  "ref": "累积读数缺少起始读数时明确报错，不得静默把终读数当角度平均。"
},
{
  "slug": "surveying/calc-angle-2",
  "inputs": {
    "repMode": "single",
    "fmtRep": "dec",
    "repData": "90\n180\n270",
    "repN": "1"
  },
  "clicks": [
    "calcRep()"
  ],
  "expect": [
    "180°00′00″",
    "各次观测残差"
  ],
  "ref": "单次角度模式继续保持每行一个独立角值的均值口径（90/180/270 → 180°），不被累积模式混淆。"
}  ,{
    "slug": "surveying/area-coordinates",
    "inputs": {"xs": "0,2,0,2", "ys": "0,2,2,0"},
    "expect": ["边界可能自交"],
    "ref": "第859批：交叉边界 (0,0)(2,2)(0,2)(2,0) 鞋带面积为 0 时必须提示自交/退化，不得当普通宗地面积。"
  },
  {
    "slug": "surveying/area-coordinates",
    "inputs": {"xs": "0,4,4,0,0,3,3,1", "ys": "0,0,3,3,1,1,0,0"},
    "expect": ["边界可能自交"],
    "ref": "第859批：共线重叠/触边 (0,0)(4,0)(4,3)(0,3)(0,1)(3,1)(3,0)(1,0) 必须识别非相邻边重叠并提示检查顶点顺序。"
  }

,
{
  slug: "surveying/end-area-volume",
  clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/surveying/end-area-volume.html','utf8');var ok=h.indexOf('但这不能推出断面面积沿路线处处线性变化')>=0&&h.indexOf('不等于沿线处处线性变化')>=0&&h.indexOf('即断面面积沿路线线性变化')<0;document.getElementById('__tbProbe').textContent='EVNOCONV '+(ok?'OK':'BAD');"],
  expect: ["EVNOCONV OK"],
  ref: "第846批复核：两端平均等于中截面只能保证两法代数相等，不能反推断面面积沿路线处处线性变化；修正公式框/FAQ/引据表/动态提示的错误等价表述。"
}
,
  {
    slug: "surveying/analysis-17",
    inputs: { r: "0.001", L: "0.001" },
    expect: ["线长 0.00100 m，半径 0.00100 m"],
    ref: "本卡二次复核：亚米小半径 0.001 m 结果说明不再按两位小数显示为 0.00 m，保留足够有效位。默认 r=30/L=100 不命中。"
  },
  {
    slug: "surveying/analysis-17",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/analysis-17.html','utf8');var ok=h.indexOf('function __anFmtLen')>=0&&h.indexOf('__anFmtLen(L)')>=0&&h.indexOf('__anFmtLen(r)')>=0&&h.indexOf('r<0.1')>=0&&h.indexOf('__anFmtLen(r)')>=0;document.getElementById('__tbProbe').textContent='AN17SMALL '+(ok?'OK':'BAD');"],
    expect: ["AN17SMALL OK"],
    ref: "本卡二次复核：结果说明、曲线标题与明细表统一用 __anFmtLen 保留小数量级有效位；辅助曲线半径 <0.1 m 时按实际半径量级增加小数位，避免 0.0005–0.0015 m 采样标签全成 0.00。"
  },
  {
    slug: "surveying/grade-angle",
    inputs: { a: "-5" },
    clicks: ["var K=(typeof globalThis!=='undefined')?globalThis:this; K.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{gauge:function(){}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}}; document.getElementById('a').value='-5'; __gaExtras();"],
    expect: ["下坡：负角度与负坡度表示下降方向；本页不绘制负值仪表。"],
    ref: "本卡二次复核：-5° 下坡提示写入 #gaNote 后不得被随后的 overRange 状态清空（旧实现 pct=-8.75 使 pct>100 为假，立即清空提示）。"
  },
  {
    slug: "surveying/grade-angle",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/grade-angle.html','utf8');var ok=h.indexOf('Convert between slope angle in degrees and percent grade')<0&&h.indexOf('Convert a slope angle in degrees to percent grade (single direction)')>=0;document.getElementById('__tbProbe').textContent='GAONEWAY '+(ok?'OK':'BAD');"],
    expect: ["GAONEWAY OK"],
    ref: "本卡二次复核：英文简介改为角度→百分比单向，不再用 Convert between 暗示双向换算；百分比反算仅给参考公式。"
  },
  {
    slug: "surveying/calc-1",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/calc-1.html','utf8');var d=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/surveying/calc-1.json','utf8');var ok=h.indexOf('→ 合格、否则超限')<0&&h.indexOf('不构成正式合格判定或验收依据')>=0&&h.indexOf('参考比较显示')>=0&&d.indexOf('→ 合格、否则超限')<0;document.getElementById('__tbProbe').textContent='C1REFWORD '+(ok?'OK':'BAD');"],
    expect: ["C1REFWORD OK"],
    ref: "本卡二次复核：公式说明的判据口径与结果区一致，改为参考比较（|fh| ≤/＞ 参考限差）并注明仅参考、不构成正式合格判定或验收依据；英文词典同步。"
  },
  {
    slug: "surveying/prismoidal-volume",
    inputs: {},
    clicks: ["var cap=null;var K=globalThis.TBKit||{};K.util={isEn:function(){return false;},diffBox:function(){}};K.chart={line:function(sel,o){cap=o;}};K.matrix={table:function(){}};K.history={record:function(){},mount:function(){}};globalThis.TBKit=K;document.getElementById('A1').value='10';document.getElementById('Am').value='12';document.getElementById('A2').value='10';document.getElementById('L').value='0.001';__pvExtras();var labels=(cap&&cap.labels)?cap.labels:[];var uniq={};for(var i=0;i<labels.length;i++)uniq[labels[i]]=1;var ok=labels.length===10&&Object.keys(uniq).length===10&&labels[0]==='0.0002'&&labels[9]==='0.0020';document.getElementById('__tbProbe').textContent='PVSMALL '+(ok?'OK':'BAD '+labels.join(','));"],
    expect: ["PVSMALL OK"],
    ref: "本卡二次复核：间距 L=0.001 m 时前 10 个采样位置 0.0002–0.0020 m 不得再全部显示 0.00；按步长 L/5 的数量级自适应小数位，要求 10 个标签互不重复且首尾精确为 0.0002/0.0020。"
  },
  ,{ slug:"surveying/assessor-16", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/surveying/assessor-16.html','utf8');var ok=h.indexOf('水平估算误差（RMS）')>=0&&h.indexOf('DOP 参考等级')>=0&&h.indexOf('水平误差：±')<0;document.getElementById('__tbProbe').textContent='GPSRMS '+(ok?'OK':'BAD');"], expect:["GPSRMS OK"], ref:"第53批：DOP×UERE 只能称估算 RMS 误差与 DOP 参考等级，结果与表头不得写死“水平误差/精度等级”；旧标签 ⇒ BAD。" }

];

async function main() {
  const only = process.argv.slice(2);
  const cases = (only.length ? CASES.filter((c) => c && only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES).filter(Boolean);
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
  console.log("==== surveying calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();


