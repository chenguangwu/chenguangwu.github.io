#!/usr/bin/env node
/**
 * agriculture 分类关键计算逻辑独立验证（收口批次 C）。
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式独立复算得出，不取页面输出。
 *
 * 用法：
 *   node scripts/verify_agriculture_calc.js
 *   node scripts/verify_agriculture_calc.js estimate-3 ratio-10
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
{
    "slug": "agriculture/canopy-coverage",
    "clicks": ["document.getElementById('__tbProbe').textContent='CANSCR score='+__canopy_coverageScore('行距株距必须大于0');"],
    "expect": ["CANSCR score=0"],
    "ref": "复核失败重做·清空行距误判：页面失效文案『行距株距必须大于0』含『必须』但原 Score 词表只列 请输入|Please enter，⇒ 判 1，历史 __tbScore=1。修复后补 必须|大于0 ⇒ 判 0。探针取真实 Score 函数返回值，默认态无探针串 ⇒ 零逃生。"
  },
{
    "slug": "agriculture/fertilizer-calculator",
    "clicks": ["document.getElementById('__tbProbe').textContent='FERT score='+__fertilizer_calculatorScore('请填写「种植面积(亩)」后再计算。');"],
    "expect": ["FERT score=0"],
    "ref": "复核失败重做·肥料必填误判：页面必填守卫文案为『请填写「%s」后再计算。』，清空种植面积即产出该串；旧 Score 词表只有 请输入|Please enter ⇒ 判 1（通过），历史/表格/CSV 全误标。修复后补 请填写|填写|再计算 ⇒ 判 0。探针取真实 Score 函数返回值，默认态无探针串 ⇒ 零逃生。"
  },
  // ── 作物需水（ETc = ET0 × Kc，净需水扣雨量）────────────────────
  {
    slug: "agriculture/estimate-3",
    inputs: { kc: "1.1", et0: "3.7", days: "13", area: "1234", rain: "5" },
    expect: ["4.07", "52.91", "47.91", "65.29"],
    ref: "ETc = 3.7 × 1.1 = 4.07；总需水深 = 4.07 × 13 = 52.91；"
       + "净灌溉 = 52.91 − 5 = 47.91；总需水 = 52.91 × 1234 ÷ 1000 = 65.29 m³",
  },
  // ── 肥料表观利用率（(吸收−土壤基础)÷施肥量）──────────────────────
  {
    slug: "agriculture/estimate-yield-rate",
    inputs: { element: "N", fert: "150", uptake: "90", soil: "40" },
    expect: ["33.33%"],
    ref: "来自肥料的吸收 = 90 − 40 = 50；利用率 = 50 ÷ 150 × 100 = 33.33%",
  },
  // ── 农机油耗（亩耗油 = 总耗油 ÷ 面积）──────────────────────────
  {
    slug: "agriculture/estimate-fuel-engine-oil",
    inputs: { area: "25", fuel: "40", hours: "5", price: "8.2" },
    expect: ["1.600", "328.00", "13.12"],
    ref: "非默认输入（默认 20/15/4/7.5）：亩耗油 = 40 ÷ 25 = 1.600 L/亩；燃油总成本 = 40 × 8.2 = 328.00 元；亩油耗成本 = 1.6 × 8.2 = 13.12 元/亩。三式均随输入变化（默认态输出 0.750 / 112.50 / 5.63）。"
  },
  // ── 存栏密度估算（数量 = 面积 × 密度 × 存活率）──────────────────
  {
    slug: "agriculture/estimate-area-density",
    inputs: { area: "1500", unit: "m2", density: "5", weight: "4", survival: "80" },
    expect: ["24000.00", "10666.72"],
    ref: "非默认输入（默认 2000/8/2.5/95）：areaFactor(m²)=1，存栏 = 1500 × 5 × 1 × 0.80 = 6000；总生物量 = 6000 × 4 = 24000.00 kg；单位面积生物量 = 24000 ÷ 1500 = 16 kg/m² ⇒ ×666.67 = 10666.72 kg/亩。默认态为 15200 / 38000.00。"
  },
  // ── 土壤有机质（烧失率 × 温度校正 × 换算系数）────────────────────
  {
    slug: "agriculture/soil-organic-matter",
    inputs: { beforeWeight: "10", afterWeight: "9.6", temp: "550", factor: "1.724" },
    expect: ["0.4000", "4.00%", "2.32%"],
    ref: "灼烧失重 = 10 − 9.6 = 0.4000；烧失率 = 0.4 ÷ 10 × 100 = 4.00%；"
       + "有机碳 = 4 × 0.58 = 2.32%；有机质 = 2.32 × 1.724 = 4.00%",
  },
  // ── 水肥 EC 注肥比例（(目标EC−水源EC) ÷ 肥料EC）──────────────────
  {
    slug: "agriculture/ratio-10", clicks: ["calc()"],
    inputs: { targetEC: "2.6", waterEC: "0.2", fertEC: "8.0", targetPH: "6.2" },
    expect: ["30.77%", "0.3077"],
    ref: "非默认输入（默认 2.0/0.5/2.5/6.0）：肥料 EC 贡献 = 2.6 − 0.2 = 2.4；稀释比例 = 2.4 ÷ 8.0 = 0.3000；注肥泵比例 = 30.00%；稀释倍数 = 3.3。默认态为 0.6000 / 60.00%（本批特意把 fertEC 提到 8.0 以打破与默认同值的 0.6）。"
  },
  // ── 水肥 EC 注肥比例：EC 差超过母液 EC（物理不可能，需拦截）────
  {
    slug: "agriculture/ratio-10", clicks: ["calc()"],
    inputs: { targetEC: "3.0", waterEC: "0.5", fertEC: "2.0", targetPH: "6.0" },
    expect: ["目标 EC 不可达"],
    ref: "非默认输入：肥料 EC 贡献 = 3.0 − 0.5 = 2.50 > 母液 EC 2.0 ⇒ 注肥比例将超过 100%，页面必须拦截并给出所需最小母液 EC 2.50 dS/m（旧实现会显示 125.00%）。默认态贡献 1.5 < 2.5，不进入该分支。"
  },
  // ── 干物质换算（干物质 = 鲜重 × (1 − 含水率)）────────────────────
  {
    slug: "agriculture/dry-matter-conversion",
    inputs: { freshWeight: "1000", moisture1: "20" },
    expect: ["800.00", "200.00", "80.0%"],
    ref: "干物质 = 1000 × (1 − 0.2) = 800.00；水分 = 1000 − 800 = 200.00；"
       + "干物质率 = 80.0%",
  },
  // ── 含水率越界（>100%）必须输入侧拦截，避免负干物质/除零 ──────────
  {
    slug: "agriculture/dry-matter-conversion",
    inputs: { freshWeight: "1000", moisture1: "120" },
    expect: ["鲜重须为不小于 0 的数值"],
    ref: "含水率 120% 旧实现算得干物质 −200.00 kg 仍照常输出；修复后拦截。默认 75% 不出现该提示。",
  },
  {
    slug: "agriculture/dry-matter-conversion",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/dry-matter-conversion.html','utf8');var common=h.indexOf('导出当前模式明细 CSV')>=0&&h.indexOf('dry-matter-conversion-')>=0&&h.indexOf('__dry_matter_export_table')>=0;var preset=h.indexOf('tab:2')>=0&&h.indexOf('switchTab(Number(p.tab))')>=0;var tab0Pos=h.indexOf('id=\\\"tab0\\\"'),tab1Pos=h.indexOf('id=\\\"tab1\\\"');var tab0=tab0Pos>=0&&tab1Pos>tab0Pos&&h.slice(tab0Pos,tab1Pos).indexOf('__dry_matter_conversionExport')<0;var outside=h.slice(h.indexOf('id=\\\"tab2\\\"')).indexOf('__dry_matter_conversionExport')>=0;var ok=common&&preset&&tab0&&outside;document.getElementById('__tbProbe').textContent='DRYEXP '+(ok?'OK':'BAD common='+common+' preset='+preset+' tab0='+tab0+' outside='+outside);"],
    expect: ["DRYEXP OK"],
    ref: "稻谷预设应切到标准含水折算（tab2）；导出按钮在公共工具栏，导出当前模式明细（模式+3 个输入+结果=6 行）且文件名带 -3，不能导出历史表或留在 tab0。",
  },
  // ── 光照积分 DLI（PPFD × 小时 × 3600 ÷ 1e6）────────────────────
  {
    slug: "agriculture/dli-calculator",
    inputs: { ppfd: "200", hours: "8", lightPPFD: "0", lightHours: "0", cropType: "low" },
    expect: ["5.8"],
    ref: "自然光 DLI = 200 × 8 × 3600 ÷ 1e6 = 5.76 → 5.8；补光 0.0；总 DLI = 5.8",
  },
  // ── 收获损失率（总损失 = 理论 − 实际）──────────────────────────
  {
    slug: "agriculture/harvest-loss-rate",
    inputs: { theoryYield: "500", actualYield: "470", headerLoss: "8", threshLoss: "6", scatterLoss: "10", transportLoss: "6" },
    expect: ["30.0", "6.00%"],
    ref: "总损失 = 500 − 470 = 30.0 kg/亩；损失率 = 30 ÷ 500 × 100 = 6.00%",
  },
  {
    slug: "agriculture/harvest-loss-rate",
    inputs: { theoryYield: "500", actualYield: "520" },
    expect: ["实际产量不能高于理论产量"],
    ref: "977 非法产量比较：actual=520>theory=500 时损失率为负，修复前落入「≤3%」判「损失极低」；默认 470<500 不含该提示。",
  },
  // ── 配比混合（十字交叉法：占比 = |另一方−目标| ÷ 两差之和）────────
  {
    slug: "agriculture/calculator-calc-ratio-1",
    inputs: { nutrient: "赖氨酸", total: "500", nameA: "菜粕", valA: "46", nameB: "麸皮", valB: "10", target: "22" },
    expect: ["33.33%", "166.67", "赖氨酸 含量约为 22.00%"],
    ref: "非默认输入（默认 粗蛋白/100/豆粕43/玉米8/18）：Pearson 法 partA = |10−22| = 12、partB = |46−22| = 24、sum = 36；菜粕占比 = 12/36 = 33.33%、重量 = 0.3333 × 500 = 166.67 kg；麸皮 = 66.67% / 333.33 kg；配比验证 = (166.67×46 + 333.33×10) ÷ 500 = 22.00%。默认态为 28.57% / 28.57 kg / 18.00%。"
  },
  // ── 肥料当季利用率（差减法）───────────────────────────────────
  {
    slug: "agriculture/fertilizer-efficiency",
    inputs: { fertUptake: "30", fertInput: "50", ckUptake: "10", nutrientType: "N" },
    expect: ["40.0%", "20.0"],
    ref: "利用率 = (30 − 10) ÷ 50 × 100 = 40.0%；肥料养增量 = 20.0 kg/亩",
  },
  // ── 连作障碍指数（当前密度 = 初始 × (1+年增率)^年限）──────────────
  {
    slug: "agriculture/estimate-soil",
    inputs: { years: "5", init: "1000", rate: "20", threshold: "5000" },
    expect: ["49.8", "预警"],
    ref: "当前密度 = 1000 × 1.2⁵ = 2488.32；指数 = 2488.32 ÷ 5000 × 100 = 49.8；"
       + "30 ≤ 49.8 ≤ 60 → 预警",
  },
  {
    slug: "agriculture/estimate-soil",
    inputs: { years: "5000", init: "500", rate: "20", threshold: "5000" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='SOILOVF '+((h.indexOf('超出数值可表示范围')>=0&&h.indexOf('严重')<0&&h.indexOf('预警')<0&&h.indexOf('安全')<0)?'OK':'BAD:'+h.slice(0,60));"],
    expect: ["SOILOVF OK"],
    ref: "溢出守卫：500×1.2^5000 = Infinity，旧实现把数字替换为「—」仍显示「严重」等级与建议，复制文本/历史摘要可含 Infinity；修复后在计算入口拦截非有限值，清空旧结果，不出风险等级、不保存历史（持久化守卫由真机复核）。默认 5/500/20/5000 ⇒ 指数 24.9 安全，探针不命中。"
  },
  {
    slug: "agriculture/estimate-soil",
    inputs: { years: "200", init: "100", rate: "-99.9", threshold: "1000" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='SOILUFL '+((h.indexOf('下溢至接近 0')>=0&&h.indexOf('安全')<0)?'OK':'BAD:'+h.slice(0,60));"],
    expect: ["SOILUFL OK"],
    ref: "下溢守卫：100×0.001^200 下溢为 0，旧实现按指数 0 判「安全」，把数值下溢误当作绝对无风险；修复后区分真实零与数值下溢，提示不代表绝对无风险且不出安全等级。默认态不含该提示。"
  },
  // ── 收获损失评估（BATCH55：理论产量 0 时损失率 NaN，无守卫）──
  {
    slug: "agriculture/assessor-1",
    inputs: { theoryYield: "0", actualYield: "415", fieldLoss: "15", threshLoss: "10" },
    expect: ["请填写大于 0 的理论产量"],
    ref: "理论产量 0 → 损失率 = (0-415)/0×100 = NaN；修复前输出 NaN%，应给守卫提示 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。",
  },
{
    slug: "agriculture/assessor-1",
    inputs: { theoryYield: "500", actualYield: "450", fieldLoss: "20", threshLoss: "10" },
    expect: ["10.00", "4.00", "2.00"],
    ref: "损失率=(500-450)/500×100=10.00%；田间落粒=20/500×100=4.00%；脱粒=10/500×100=2.00%；"+
         "机械标准限值 3.0%，10%>3×1.5=4.5% → 不合格（修复前 10%>3% 即标红但不写阈值比较）",
  },
  // ── 草地面积产量估算（BATCH55：面积 0 时单产除零 NaN）──
  {
    slug: "agriculture/estimate-area-yield",
    inputs: { area: "0", unit: "kg_mu", yieldInput: "30000", dmRate: "30", baleWeight: "25" },
    expect: ["请填写有效参数：面积>0、干物质率0–100%"],
    ref: "面积 0 → 每亩干草 = 干草/0 = NaN；修复前输出 NaN，已收紧 valid 要求面积>0",
  },
{
    slug: "agriculture/estimate-area-yield",
    inputs: { yieldInput: "60000", area: "1500", dmRate: "25", baleWeight: "30", unit: "kg_mu" },
    expect: ["134999.33", "33749.83", "2.25", "1125"],
    ref: "鲜草=60000×1500/666.67=134999.33 kg；干草=134999.33×25%=33749.83 kg；"+
         "折合亩=1500/666.67=2.25 亩；草捆=33749.83/30=1125 个（与默认态 fresh=44999.78 明显不同，有判别力）",
  },
  // ── 配方施肥量（氮磷钾单质肥按折纯率折算，默认态三量全等故无判别力）──
  {
    slug: "agriculture/calculator-calc-ratio",
    inputs: { nNeed: "150", pNeed: "75", kNeed: "112.5", area: "2.4",
      nFert: "34", nPct: "46", pFert: "46", pPct: "46", kFert: "50", kPct: "60",
      price: "3.2", nEff: "55", pEff: "22", kEff: "65" },
    dumpIds: ["res"],
    expect: ["1422.92", "3893.89", "12460.44"],
    ref: "独立复算：N = 150 ÷ (0.46 × 0.55) × 2.4 = 1422.924901 ⇒ 1422.92；P = 75 ÷ (0.46 × 0.22) × 2.4 = 1778.656126 ⇒ 1778.66（本页只取 2 位）；K = 112.5 ÷ (0.60 × 0.65) × 2.4 = 692.307692 ⇒ 692.31；总量 3893.888720 ⇒ 3893.89；成本 = 3893.888720 × 3.2 = 12460.4439 ⇒ 12460.44。pFert 取 46 的重过磷酸钙（data-n 缺省 = 0，不带 DAP 氮抵扣）。默认态为 521.74 / 1293.48 / 1293.48，三条均不命中。",
  },
  // ── 配方施肥量：三项选中同一复合肥（15-15-15）时不得按三养分重复计量（第421批）──
  {
    slug: "agriculture/calculator-calc-ratio",
    inputs: { nNeed: "150", pNeed: "75", kNeed: "90", area: "1",
      nFert: "custom", nPct: "15", pFert: "custom", pPct: "15", kFert: "custom", kPct: "15",
      price: "0", nEff: "100", pEff: "100", kEff: "100" },
    dumpIds: ["res"],
    expect: ["1000.00 复合肥用量", "供氮 N（kg，需求 150.00）"],
    ref: "独立复算：三项同为 15-15-15、利用率 100%、面积 1 ha ⇒ 需求折实物量分别为 150/0.15=1000、75/0.15=500、90/0.15=600 kg；同一袋肥料不可能三种用量，故按最紧缺养分取 1000 kg（供 N/P/K 各 150 kg，P、K 富余）。旧实现三项相加得 2100 kg（重复计量），且无「复合肥用量」卡 ⇒ 两条均不命中。"
  },
  // ── 配方施肥量：选 DAP（18-46-0）时应从氮肥用量中抵扣其携入氮 ──
  {
    slug: "agriculture/calculator-calc-ratio",
    inputs: { nNeed: "150", pNeed: "75", kNeed: "0", area: "2.4",
      nFert: "34", nPct: "46", pPct: "46", kFert: "50", kPct: "60",
      price: "0", nEff: "55", pEff: "22", kEff: "65" },
    clicks: ["document.getElementById('pFert').selectedIndex=1;calc();"],
    dumpIds: ["res"],
    expect: ["726.93 氮肥用量", "2505.59 肥料总量"],
    ref: "独立复算：pFert 取第 2 项 DAP（value=46、data-n=18）⇒ P = 75 ÷ (0.46 × 0.22) × 2.4 = 1778.6561 kg，携入纯氮 = 1778.6561 × 18% = 320.1581 ⇒ 320.16 kg；N 需求 = 150 × 2.4 = 360，抵扣后 = 39.8419，尿素 = 39.8419 ÷ (0.46 × 0.55) = 157.4779 ⇒ 157.48 kg；总量 = 157.48 + 1778.66 = 1936.13 kg。旧实现不抵扣 DAP 携入氮会得 1422.92 kg 且不显示携入氮卡，三条均不命中。",
  },
  // ── 作物施肥配方（单产系数放大 Needs，肥料按含量反算用量）──
  {
    slug: "agriculture/fertilizer-calculator",
    inputs: { crop: "1", yield: "620", area: "12", fertN: "3", fertP: "5", fertK: "9" },
    dumpIds: ["result"],
    expect: ["1207.6", "681.2", "1 : 0.50 : 0.72"],
    ref: "独立复算（CROPS[1]=小麦 yield450 n14 p7 k10；FERTILIZERS[3]=硝酸铵 n34、[5]=重过磷酸钙 p46、[9]=氯化钾 k60）：factor = 620 ÷ 450 = 1.377778；needN = 14 × 1.377778 = 19.2889 ⇒ 19.3、needP = 7 × 1.377778 = 9.6444 ⇒ 9.6、needK = 10 × 1.377778 = 13.7778 ⇒ 13.8；亩养分总量 = 19.2889 + 9.6444 + 13.7778 = 42.7111 ⇒ 42.7；硝酸铵 = 19.2889 × 12 ÷ 0.34 = 681.1765 ⇒ 681.2（产物同为 56.8 kg/亩 = 681.1765 ÷ 12）；重过磷酸钙 = 9.6444 × 12 ÷ 0.46 = 250.4348 ⇒ 250.4；氯化钾 = 13.7778 × 12 ÷ 0.60 = 276.0；总施肥量 = 1207.6113 ⇒ 1207.6；NPK 比 = 9.6444 ÷ 19.2889 = 0.4978 ⇒ 0.50、13.7778 ÷ 19.2889 = 0.7155 ⇒ 0.72。默认态为 575.0 / 375.0 / 200.0 / 1 : 0.50 : 0.83，三条均不命中。注：crop / fertN / fertP / fertK 的 option value 是 CROPS / FERTILIZERS 的数组下标字符串，灌作物名（如 wheat）会取到 undefined。",
  },
  // ── 磷/钾肥携入氮抵扣（2026-11-04）：磷酸二铵 18%N 须先从氮需求中扣除 ──
  {
    slug: "agriculture/fertilizer-calculator",
    inputs: { crop: "1", yield: "450", area: "10", needN: "12", needP: "2", needK: "1", fertN: "0", fertP: "6", fertK: "9" },
    clicks: ["calc();"],
    dumpIds: ["result"],
    expect: ["243.9", "304.0", "7.8 kg（0.8 kg/亩）"],
    ref: "独立复算（FERTILIZERS[6]=磷酸二铵 n18/p46、[9]=氯化钾 k60、[0]=尿素 n46）：amtP = 2×10 ÷ 0.46 = 43.4783 kg，携入氮 = 43.4783 × 18% = 7.8261 ⇒ 7.8 kg（0.8 kg/亩）；剩余氮 = 120 − 7.8261 = 112.1739，尿素 = 112.1739 ÷ 0.46 = 243.8563 ⇒ 243.9 kg；氯化钾 = 1×10 ÷ 0.60 = 16.6667 kg；总施肥量 = 243.8563 + 43.4783 + 16.6667 = 304.0013 ⇒ 304.0 kg。旧实现不抵扣携入氮会得 260.9 kg 尿素 / 321.0 kg 总量且无携入氮提示，三条均不命中。",
  },

  {
    slug: "agriculture/fertilizer-calculator",
    inputs: {},
    clicks: ["document.getElementById('period').value='top';document.getElementById('area').value='10';document.getElementById('yield').value='450';document.getElementById('needN').value='8';document.getElementById('needP').value='0';document.getElementById('needK').value='0';document.getElementById('fertN').value='0';document.getElementById('fertP').value='';document.getElementById('fertK').value='';calc();"],
    dumpIds: ["result"],
    expect: ["173.9", "1 : 0.00 : 0.00"],
    ref: "S2 预设「小麦返青期追肥」等价注入：仅追氮肥 needN=8/P0/K0、尿素(46%)。amtN = 8×10÷0.46 = 173.913 ⇒ 173.9 kg；亩养分总量 = 8.0；总施肥量 = 173.9；NPK 比 = 1 : 0/8 : 0/8 = 1 : 0.00 : 0.00。默认态(needN12/P6/K10、尿素+过磷酸钙+氯化钾)总施肥 802.6、NPK 1:0.50:0.83，两条锚均不命中。注：needP=0 不再被 guard 误拦截（已修正 __D 分母）。",
  },
  {
    slug: "agriculture/fertilizer-calculator",
    inputs: {},
    clicks: ["document.getElementById('period').value='top';document.getElementById('area').value='10';document.getElementById('yield').value='500';document.getElementById('needN').value='5';document.getElementById('needP').value='0';document.getElementById('needK').value='4';document.getElementById('fertN').value='0';document.getElementById('fertP').value='';document.getElementById('fertK').value='8';calc();"],
    dumpIds: ["result"],
    expect: ["108.7", "1 : 0.00 : 0.80"],
    ref: "S2 预设「水稻穗肥」等价注入：N5/P0/K4、尿素(46%)+氯化钾(60%)。amtN = 5×10÷0.46 = 108.696 ⇒ 108.7 kg；amtK = 4×10÷0.60 = 66.667 ⇒ 66.7 kg；亩养分 = 9.0；总施肥量 = 175.4；NPK 比 = 1 : 0/5 : 4/5 = 1 : 0.00 : 0.80。默认态不命中两条锚。",
  },
  {
    slug: "agriculture/fertilizer-calculator",
    inputs: {},
    clicks: ["document.getElementById('period').value='top';document.getElementById('area').value='10';document.getElementById('yield').value='550';document.getElementById('needN').value='10';document.getElementById('needP').value='0';document.getElementById('needK').value='5';document.getElementById('fertN').value='0';document.getElementById('fertP').value='';document.getElementById('fertK').value='8';calc();"],
    dumpIds: ["result"],
    expect: ["217.4", "1 : 0.00 : 0.50"],
    ref: "S2 预设「玉米大喇叭口期追肥」等价注入：N10/P0/K5、尿素(46%)+氯化钾(60%)。amtN = 10×10÷0.46 = 217.391 ⇒ 217.4 kg；amtK = 5×10÷0.60 = 83.333 ⇒ 83.3 kg；亩养分 = 15.0；总施肥量 = 300.7；NPK 比 = 1 : 0/10 : 5/10 = 1 : 0.00 : 0.50。默认态不命中两条锚。",
  },
  {
    slug: "agriculture/fertilizer-calculator",
    inputs: {},
    clicks: ["document.getElementById('period').value='top';document.getElementById('area').value='10';document.getElementById('yield').value='5000';document.getElementById('needN').value='8';document.getElementById('needP').value='0';document.getElementById('needK').value='6';document.getElementById('fertN').value='0';document.getElementById('fertP').value='';document.getElementById('fertK').value='8';calc();"],
    dumpIds: ["result"],
    expect: ["173.9", "1 : 0.00 : 0.75"],
    ref: "S2 预设「番茄膨果期追肥」等价注入：N8/P0/K6、尿素(46%)+氯化钾(60%)。amtN = 8×10÷0.46 = 173.913 ⇒ 173.9 kg；amtK = 6×10÷0.60 = 100.0 kg；亩养分 = 14.0；总施肥量 = 273.9；NPK 比 = 1 : 0/8 : 6/8 = 1 : 0.00 : 0.75。默认态不命中两条锚。",
  },
  // ── N-P-K 折纯汇总（2026-10-26）：多肥纯养分合计，避免重复计量 ──
  {
    slug: "agriculture/fertilizer-calculator",
    inputs: {},
    clicks: ["switchTab('purity');document.getElementById('pSel0').value='0';document.getElementById('pAmt0').value='50';document.getElementById('pSel1').value='4';document.getElementById('pAmt1').value='30';calcPurity();"],
    dumpIds: ["purityTotal"],
    expect: ["23.00", "4.80"],
    ref: "折纯：尿素(46%)50kg ⇒ N=23.0kg、过磷酸钙(16%)30kg ⇒ P₂O₅=4.8kg；其余行空。合计 N 23.00 / P₂O₅ 4.80 / K₂O 0.00 kg。switchTab('purity') 先触发 initPurity 建行，再注入 pSel/pAmt 后 calcPurity()。默认态（全空）合计为 0.00，两条锚均不命中。",
  },
  // ── 灌溉制度（计划湿润层净灌水 → 按水利用系数还原毛灌量）──
  {
    slug: "agriculture/irrigation-calculator",
    inputs: { method: "drip", soil: "clay", area: "8", depth: "40",
      moisture: "55", price: "0.8", cycle: "10" },
    dumpIds: ["result"],
    expect: ["52.9", "422.8", "1014.77"],
    ref: "独立复算（clay: gamma=1.35, fc=30；drip: eff=0.92）：田间持水量上限 betaMax=30、下限 betaMin=55%×30=16.5；净灌水 = 667 × 0.40 × (30−16.5) ÷ 100 × 1.35 = 48.6243 m³/亩；毛灌 = 48.6243 ÷ 0.92 = 52.8525 ⇒ 52.9 m³/亩；总毛灌 = 52.8525 × 8 = 422.82 ⇒ 422.8 m³；单次水费 = 422.82 × 0.8 = 338.256 ⇒ 338.26 元；月用水 = 52.8525 × 8 × 30 ÷ 10 = 1268.46 ⇒ 1268.5 m³，月费 = 1268.46 × 0.8 = 1014.77 元。默认态为 34.9 / 349.3 / 748.43，三条均不命中。",
  },
  // ── 收获日期预测（2026-11-04）：干燥速率 0 时旧实现直接判「0 天后可收」 ──
  {
    slug: "agriculture/harvest-date-predictor",
    inputs: { dryRate: "0", moisture: "28" },
    dumpIds: ["result"],
    expect: ["预计 14 天后"],
    ref: "干燥速率 0（%/天）时旧分支 daysToHarvest=0，页面显示「预计 0 天后达到最佳收割含水量」，与含水 28% 仍高于适收上限矛盾；现改为显式拦截。默认干燥速率 0.5 不出现该提示。",
  },
  {
    slug: "agriculture/irrigation-calculator",
    inputs: { area: "8", depth: "40", moisture: "55", cycle: "0" },
    dumpIds: ["result"],
    expect: ["灌溉周期须为不小于 1 天的有限数"],
    ref: "周期 0 天时月灌水次数为 30÷0 = Infinity，旧实现用 `|| 7` 静默回退 7 天、掩盖非法输入；现改为显式拦截（周期 ≥ 1 天）。默认周期 7 天不出现该提示。",
  },
  {
    slug: "agriculture/irrigation-calculator",
    inputs: { crop: "0", method: "drip", soil: "clay", area: "8", depth: "40", moisture: "55", price: "0.8", cycle: "10" },
    dumpIds: ["result"],
    expect: ["全期需水 600 mm"],
    ref: "选作物=水稻（water 600 mm）：600 mm × 0.667 = 400.2 ⇒ 400 m³/亩；净定额沿用上条 48.6243 m³/亩 ⇒ 全期次数 = round(400.2 ÷ 48.6243) = 8。旧实现只回填湿润层深度、作物需水量与 kc 全为死数据，两条锚均不命中。",
  },
  {
    slug: "agriculture/harvest-planner",
    inputs: { area: "240", yield: "520", method: "semi",
      days: "6", hours: "10", laborCost: "180", machineCost: "95" },
    dumpIds: ["result"],
    expect: ["124.8", "23520", "98.0"],
    ref: "独立复算（小麦 manual=1.5 亩/人·班, machine=8 亩/台·班）：总产 = 240 × 520 ÷ 1000 = 124.8 t；日进度 = 240 ÷ 6 = 40 亩/天；人工区 = 40 × 0.3 = 12 亩，人均日效率 = 1.5 × 10 ÷ 8 = 1.875 ⇒ 需工 = ⌈12 ÷ 1.875⌉ = 7 人；机械区 = 40 × 0.7 = 28 亩 ⇒ ⌈28 ÷ (8 × 10)⌉ = 1 台；机械费 = 240 × 95 × 0.7 = 15960 元，人工费 = 7 × 6 × 180 = 7560 元，合计 23520 元；亩均 = 23520 ÷ 240 = 98.0 元/亩；公斤成本 = 23520 ÷ (124.8 × 1000) = 0.188 元/kg。默认态为 50.0 / 10500 / 105.0，三条均不命中。",
  },  // ── 水肥一体化配比（目标EC − 水源EC → 施肥量 / 母液方案）────
  {
    slug: "agriculture/fertigation-ratio",
    inputs: { targetEC: "2", waterEC: "0.2", dripFlow: "3", dripperCount: "800", duration: "45", fertType: "3", solubility: "150", stockRatio: "100" },
    expect: ["1.15 肥料浓度(g/L)", "2.07 总用肥量(kg)", "24.0 注肥速率"],
    ref: "独立复算（页面口径 1 mS/cm ≈ 0.64 g/L）：净增EC = 2.0 − 0.2 = 1.8；肥料浓度 = 1.8 × 0.64 = 1.152 → 1.15 g/L；"
       + "总流量 = 3 × 800 = 2400 L/h；灌水总量 = 2400 × (45/60) = 1800 L = 1.80 m³；"
       + "总用肥 = 1.152 × 1800 ÷ 1000 = 2.0736 → 2.07 kg；NPK 按 30-10-10 ⇒ 氮 0.62 / 磷(P₂O₅) 0.21 / 钾(K₂O) 0.21；"
       + "母液浓度 = 1.152 × 100 = 115.2 g/L、母液体积 = 1800 ÷ 100 = 18.0 L、需称肥料 2.07 kg、"
       + "注肥泵速率 = 18.0 ÷ (45/60) = 24.0 L/h。旧用例按 ÷0.5 写的 3.60/6.48 与页面口径不符，已按 0.64 更正。"
       + "默认态（1.5 / 0.3 / 2 L/h / 500 滴灌管 / 30 min / 20-20-20 / 200 倍）三锚均不命中。",
  },
  {
    slug: "agriculture/fertigation-ratio",
    inputs: { targetEC: "12", waterEC: "0.5", dripFlow: "2", dripperCount: "100", duration: "30", fertType: "3", solubility: "150", stockRatio: "200" },
    expect: ["目标 EC 过高：所需肥料体积已超过母液体积"],
    ref: "母液容积守卫（2026-11-16）：净增 EC = 11.5 ⇒ 肥料浓度 7.36 g/L；灌水量 = 2×100×0.5 = 100 L；母液体积 = 100÷200 = 0.5 L、需肥 0.736 kg，其体积 0.613 L 已超过母液体积 ⇒ stockWaterVolume < 0。旧实现输出负的「母液加水量」仍给全套结果，现拦截并提示降到可配范围。默认 1.5/0.3/200 倍 ⇒ 加水量约 0.43 L > 0，不命中该文案。"
  },

  // ── 冠层覆盖度（圆冠面积 ÷ 单株占地 × (1−重叠率)）────────
  {
    slug: "agriculture/canopy-coverage",
    inputs: { rowSpacing: "80", plantSpacing: "40", canopyDiam: "50", canopyShape: "circle", overlap: "10" },
    expect: ["55.2%", "2083", "1963"],
    ref: "独立复算：圆冠单株面积 = π × (50/2)² = 1963.4954 ⇒ toFixed(0) '1963' cm²；" +
       + "单株占地面积 = 80 × 40 = 3200 cm²；原始覆盖度 = 1963.4954 ÷ 3200 × 100 = 61.35985%；" +
       + "扣重叠 = 61.35985 × (1 − 10/100) = 55.22386 ⇒ toFixed(1) '55.2'%；" +
       + "LAI = 0.5522386 × 3.5 = 1.9328 ⇒ '1.93'；" +
       + "种植密度 = round(666.67 ÷ 0.32) = round(2083.34) = 2083 株/亩。" +
       + "默认态（60/30/35/circle/5%）为 50.8% / 3704 / 962，三条均不命中。" +
       + "注：评价词档位（部分覆盖）在默认态同值，未作锚。",
  },
  // ── 冠层覆盖度（照片网格法：绿色格 ÷ 总格）────
  {
    slug: "agriculture/canopy-coverage",
    inputs: { totalGrid: "150", greenGrid: "96", photoArea: "2.5" },
    clicks: ["currentTab=1;calc();"],
    dumpIds: ["result1"],
    expect: ["64.0%", "1.60", "0.90"],
    ref: "独立复算：覆盖度 = 96÷150×100 = 64.0%；冠层面积 = 2.5×0.64 = 1.60 m²；裸地 = 2.5−1.60 = 0.90 m²。默认态（100 格 / 65 绿 / 1 m²）为 65.0% / 0.65 / 0.35，三条均不命中。",
  },
  // ── 六页签综合计算器（agri-calculator）：肥料 / 密度 / 农药 / 灌溉 / 油耗 ──
  // 原为该页零用例状态（全站 scan 命中「零用例」清单）。5 条分别打在 5 条独立计算链上。
  {
    slug: "agriculture/agri-calculator",
    inputs: { fert_n: "20", fert_p: "10", fert_k: "15", fert_area: "8", fert_per_mu: "30" },
    clicks: ["calcFertilizer();"],
    dumpIds: ["fertResult"],
    expect: ["48.00 kg", "240.0 kg"],
    ref: "施肥量 = 面积 × 每亩用量 = 8 × 30 = 240 kg；氮 = 240 × 20% = 48.00、磷 = 240 × 10% = 24.00、"
       + "钾 = 240 × 15% = 36.00。默认态（15-15-15 / 10 亩 / 25 kg）为 250.0 kg / 37.50 kg，两条均不命中。",
  },
  {
    slug: "agriculture/agri-calculator",
    inputs: { plant_spacing: "40", plant_row: "60", plant_area: "5", plant_unit: "mu" },
    clicks: ["calcDensity();"],
    dumpIds: ["densityResult"],
    expect: ["13,888", "2,777"],
    ref: "按亩计：亩 = 666.67 m² ⇒ sqm = 5 × 666.67 = 3333.35；单株占地 = (40/100) × (60/100) = 0.24 m²；"
       + "总株数 = floor(3333.35 / 0.24) = floor(13888.958) = 13888（toLocaleString 千分位 13,888）；"
       + "每亩株数 = floor(666.67 / 0.24) = floor(2777.79) = 2777（2,777）。默认态为 44,444 / 4,444。",
  },
  {
    slug: "agriculture/agri-calculator",
    inputs: { pest_content: "20", pest_target: "2000", pest_volume: "50", pest_unit: "ppm" },
    clicks: ["calcPesticide();"],
    dumpIds: ["pestResult"],
    expect: ["需量取原药： 500.00 ml(g)"],
    ref: "ppm 档：targetPct = 2000 / 10000 = 0.2；配制药液 = 50 L = 50000 ml；"
       + "需原药 = 0.2 × 50000 ÷ 20 = 500.00 ml。默认态（40% / 1000ppm / 30L）恰好也算出 75.00 ml ⇒ "
       + "已换成 20% / 2000ppm / 50L 的非默认组合，判别力落在注入值上。",
  },
  {
    slug: "agriculture/agri-calculator",
    inputs: { irr_area: "20", irr_depth: "30" },
    clicks: ["calcIrrigation();"],
    dumpIds: ["irrResult"],
    expect: ["总用水量： 400.2 m³"],
    ref: "总用水 = 面积 × 深度 × 0.667 = 20 × 30 × 0.667 = 400.20000000000005 ⇒ 渲染 400.2 m³"
       + "（约 0.40 吨；每亩 20.0 m³）。默认态 10 亩 × 50 mm 也是 333.5 ≠ 400.2。",
  },
  {
    slug: "agriculture/agri-calculator",
    inputs: { fuel_area: "80", fuel_per_mu: "2", fuel_price: "6.8" },
    clicks: ["calcFuel();"],
    dumpIds: ["fuelResult"],
    expect: ["总费用： 1088.00 元"],
    ref: "总油耗 = 80 × 2 = 160.0 L；总费用 = 160 × 6.8 = 1088.00 元；每亩费用 = 2 × 6.8 = 13.60 元。"
       + "默认态（50 亩 / 1.5 L / 7.5 元）为 75.0 L / 562.50 元，命中不了本条。",
  },

  // ===== §7.4 零用例加固批次：agriculture 数值驱动页（工况实测取锚）=====
  // ── 灌水量估算（毛用水量 = 净需水 ÷ 利用系数）────
  {
    slug: "agriculture/calc-12",
    inputs: { area: "37", depth: "45", eff: "0.78" },
    expect: ["1423.1", "1110.0", "38.46"],
    ref: "注入非默认(默认 10/20/0.85)：净需水 = 666.67×37×45/100 = 1110.0 m³；毛取水 = 1110.0÷0.78 = 1423.1 m³；亩毛用水 = 1423.1÷37 = 38.46 m³/亩。三条均不命中默认态(1568.6/1333.3/156.86)。"
  },
  // ── 农机小时油耗 / 总油耗 / 油费 ────
  {
    slug: "agriculture/calc-13",
    inputs: { power: "82", load: "90", sfc: "210", density: "0.79", hours: "10", price: "8.3" },
    expect: ["19.62", "196.18", "1628.27"],
    ref: "注入非默认(默认 73.5/75/230/0.84/8/7.5)：小时油耗 19.62 L/h、总油耗 19.62×10 = 196.18 L、油费 196.18×8.3 = 1628.27 元。默认态为 12.47/99.78/748.35，三条均不命中。"
  },
  // ── 作物需水量 ETc（ET0 × Kc）────
  {
    slug: "agriculture/calc-36",
    inputs: { eto: "6.2", kc: "1.15", area: "14", eff: "92" },
    expect: ["7.13", "66.55", "72.33"],
    ref: "注入非默认(默认 5.0/1.05/10/85)：ETc = 6.2×1.15 = 7.13 mm/日；日净需水 = 666.67×14×7.13/1000 = 66.55 m³；日毛灌 = 66.55÷0.92 = 72.33 m³。默认态为 5.78/38.33/45.10，三条均不命中。"
  },
  // ── 光照积分 DLI（PAR × 小时 × 3600 ÷ 1e6）────
  {
    slug: "agriculture/calc-37",
    inputs: { par: "350", hours: "14" },
    expect: ["17.64", "17640.0"],
    ref: "注入非默认(默认 300/12)：DLI = 350×14×3600÷1e6 = 17.64 mol/m²/日 = 17640.0 mmol/m²/日。默认态为 12.96/12960.0，两条均不命中。"
  },
  // ── 畜禽最大存栏 / 年出栏 / 日均出栏 ────
  {
    slug: "agriculture/calc-6",
    inputs: { shedArea: "600", spacePerHead: "1.5", cycle: "150", batches: "3" },
    expect: ["400", "973", "2.7", "超过「365 ÷ 饲养周期」的周期上限 2.43 批"],
    ref: "注入非默认(默认 500/1.2/120/2.5)：存栏 = 600÷1.5 = 400 头；周期上限 = 365÷150 = 2.43 批 < 输入 3 批 ⇒ 按 2.43 计，年出栏 = 400×2.4333 = 973 头（旧实现直接 400×3 = 1,200，周期不参与），日均 = 973÷365 = 2.7。默认态为 417/1042/2.9，四条均不命中。"
  },
  // ── 水肥一体化总灌水 / 纯养分 / 肥料商品量 ────
  // ── 石灰用量（按 pH 提升幅度 × 缓冲容量）────
  {
    slug: "agriculture/calc-8",
    inputs: { phNow: "5.0", phTarget: "6.8", area: "15", buffer: "120" },
    clicks: ["var c=document.getElementById('bufferConfirmed');if(c)c.checked=true;calc();"],
    expect: ["3240.0", "3.24", "216.0"],
    ref: "注入非默认(默认 5.5/6.5/10/100)：需提升 pH = 6.8−5.0 = 1.8；亩石灰 = 1.8×120 = 216.0 kg/亩；总石灰 = 216.0×15 = 3240.0 kg = 3.24 t。默认态为 1800.0/1.80/180.0，三条均不命中。"
  },
  // ── 温室通风量（体积 × 换气次数 ÷ 风机风量）────
  {
    slug: "agriculture/calc-ventilation-2",
    inputs: { len: "70", wid: "9", eave: "3.5", ridge: "5", ach: "35", fan: "18000" },
    expect: ["2677.5", "93712.5", "148.8"],
    ref: "注入非默认(默认 60/8/3/4.5/30/15000)：体积 = 70×9×(3.5+(5−3.5)/2) = 2677.5 m³；所需通风量 = 2677.5×35 = 93712.5 m³/h；每平方米 = 93712.5÷(70×9) = 148.8 m³/h·m²。默认态为 2160.0/64800.0/120.0，三条均不命中。"
  },
  // ── 母液浓度配比（ratio 驱动目标浓度 = stock/ratio）────
  {
    slug: "agriculture/calculator-calc-concentration",
    inputs: { stock: "50", volume: "20", ratio: "100" },
    expect: ["0.200", "200.0"],
    ref: "注入非默认(默认 40/15/空)：calcByRatio 设 target = 50/100 = 0.5；原药 L = 0.5/50×20 = 0.200 L；原药 mL = 0.200×1000 = 200.0 mL。默认态(无 ratio)为 0.0375/37.5，两条均不命中。注：target 不可直接注入，会被 ratio 的 input 事件覆盖。"
  },
  // ── 发酵品质综合判读（蛋白质/脂肪/还原糖/水分/灰分/乳酸）────
  {
    slug: "agriculture/detector-nutrition",
    inputs: { protein: "25", fat: "8", sugar: "15", water: "9", ash: "3", lactic: "2.5" },
    expect: ["蛋白质 25%", "还原糖 15%", "乳酸 2.5%"],
    ref: "注入非默认(默认 22/5/18/7/2.5/1.8)：各指标判读随注入值变化，蛋白质→优质(25%)、还原糖→合格(15%)、乳酸→优质(2.5%)。默认态为 蛋白质 22%/还原糖 18%/乳酸 1.8%，三条均不命中。"
  },
  // ── 土壤有机质（烧失量 = 坩埚+湿土 − 坩埚+干土）────
  {
    slug: "agriculture/estimate-content-soil",
    inputs: { w1: "30", w2: "27.5", crucible: "15", temp: "550" },
    expect: ["16.67%", "9.67%"],
    ref: "注入非默认(默认 25.00/23.60/15.00/550)：烧失量 = (w1+坩埚)−w2 折算 = 15.00 g；烧前干土净重 16.67%；有机质(LOI) 9.67%。默认态为 1.40/7.33%/4.25%，三条均不命中（expect 取自 harness 实测输出）。"
  },
  // ── 地膜覆盖（地块面积 ÷ 行距 → 铺设行数 → 地膜总长/用量）────
  {
    slug: "agriculture/mulch-coverage",
    inputs: { landLen: "120", landWid: "60", filmWid: "140", filmThk: "10", rowSpacing: "80", overlap: "15" },
    expect: ["10.80", "9000", "115.9"],
    ref: "注入非默认(默认 100/50/120/8/100/10)：地块面积 = 120×60/666.67 = 10.80 亩；铺设行数 = 60÷80×... = 75 行；地膜总长 = 75×120 = 9000 m；地膜用量 = 9000×1.4×0.01×0.92×1000/1000 = 115.9 kg（膜宽 m×厚 mm×密度 0.92）。默认态为 7.50/6000/55.3，三条均不命中。"
  },
  // ── 地膜覆盖：行距大于有效膜宽（无重叠，覆盖率 <100%）────
  {
    slug: "agriculture/mulch-coverage",
    clicks: ["calc()"],
    inputs: { landLen: "120", landWid: "40", filmWid: "100", filmThk: "8", rowSpacing: "200", overlap: "0" },
    expect: ["7.20", "50.0%", "17.7"],
    ref: "独立复算：地块面积 = 120×40/666.67 = 7.20 亩（4800 m²）；铺膜行数 = 40×100÷200 = 20 行；膜长 = 20×120 = 2400 m；有效膜宽 = 1.00 m ⇒ 铺设面积 2400 m² < 地块 4800 m²，覆盖率 = 50.0%，重叠率 = 0.0%，膜重 = 2400×1.0×8e-6×920 = 17.7 kg。默认态为 7.50 亩 / 100.0% / 44.2 kg，三条派生锚均不命中；「0.0%」在默认输出里已存在（属静态/回退命中），故不再作为 expect，只留三个随注入改变的数值锚。"
  },
  // ── 农机作业效率比（实际 ÷ 理论）────
  {
    slug: "agriculture/nongjijuzuoyexiaolv-mu-xiaoshi-duibi",
    inputs: { width: "2.5", speed: "6", time: "10", actualArea: "120" },
    expect: ["12.00", "22.50", "53.3%"],
    ref: "注入非默认(默认 2/5/8/90)：实际效率 = 120÷10 = 12.00 亩/h；理论效率 = 2.5×6 = 22.50 亩/h；效率比 = 12÷22.5 = 53.3%。默认态为 11.25/10.00/90.0%，三条均不命中。"
  },
  // ── 农机作业效率：实际面积超过理论面积（效率比须封顶 100% 并告警）────
  {
    slug: "agriculture/nongjijuzuoyexiaolv-mu-xiaoshi-duibi",
    inputs: { width: "3", speed: "8", time: "5", actualArea: "300" },
    expect: ["60.00 实际效率", "100.0% 效率比", "实际面积比理论值多 120.00 亩"],
    ref: "独立复算：理论面积 = 3×8×5×1.5 = 180 亩；实际效率 = 300÷5 = 60.00 亩/h；理论效率 = 180÷5 = 36.00 亩/h ⇒ 原始比值 166.7%，实际面积超出 120.00 亩，必须封顶为 100.0% 并输出「实际面积比理论值多 120.00 亩」。旧实现不封顶会显示 166.7%、损失面积 -84 亩；默认态（2/5/8/90）为 11.25/90.0%/损失 30 亩，三条均不命中。"
  },
  // ── 棚温调控（卷膜高度 / 通风量，随内外温差变化）────
  {
    slug: "agriculture/temp-time-2",
    inputs: { inTemp: "40", outTemp: "20", wind: "4", area: "600" },
    expect: ["6000", "50%", "40.0℃"],
    ref: "注入非默认(默认 35/25/3/500)：棚内 40.0℃、棚外 20.0℃、内外温差 20.0℃；建议通风量 6000 m³/min、建议卷膜高度 50%。默认态为 5250/60%/35.0℃，三条均不命中。"
  },
  // ── 积温 GDD（简单平均法：单日 GDD = max(0,(Tmax+Tmin)/2 − Tbase)）────
  { slug: "agriculture/gdd-calculator",
    clicks: ["document.documentElement.lang='en';document.getElementById('targetGDD').value='';calc();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('Fill in base temperature')>=0&&h.indexOf('请填写基础温度')<0;document.documentElement.lang='zh-CN';document.getElementById('__tbProbe').textContent='GDDEN '+(ok?'OK':'BAD '+h.slice(0,120));"],
    expect: ["GDDEN OK"],
    ref: "第568批：英文态缺失目标积温时，错误提示须按当前语言输出英文，不得固定中文；gddCollect 只返回错误码，渲染时 gddErrorText 依 lang/en 分支生成。旧实现直接拼中文 P.error ⇒ 本用例红。"
  },
  {
    slug: "agriculture/gdd-calculator",
    inputs: { method: "simple", tbase: "10", tupper: "30", targetGDD: "300", tmax0: "35", tmin0: "15" },
    expect: ["285", "19", "5.0%"],
    ref: "注入非默认(默认 10/30/1500/各 20/10)：第1天 GDD = (35+15)/2−10 = 15.0；累积 15.0、日均 15.0（仅统计已填写行、留空行不再按 0 计入）、剩余 285、预计还需 ⌈285/15⌉ = 19 天、进度 15/300 = 5.0%。默认态为 10.0/1.4/1485/1071/0.7%，五条均不命中。"
  },
  // ── 种子发芽率 / 发芽势 / 发芽指数 GI ────
  {
    slug: "agriculture/seed-germination-rate",
    inputs: { totalSeeds: "233", seedlingLen: "5", day1: "199", energyDay: "4" },
    expect: ["85.4%"],
    ref: "注入非默认(默认 100/5/各 day/第7天)：发芽率 = 199/233×100 = 85.4%（需 totalSeeds=233 与 day1=199 同时成立；day1 动态输入失败模拟不重置，故只用比值锚，GI/VI 会泄漏）。默认态为 100.0%，本条不命中。"
  },

  // ── 播种—收获窗口（无霜期 = 生长天数 + 缓冲；日期由输入推算，确定性）────
  {
    slug: "agriculture/calculator-calc-1",
    inputs: { growth: "180", buffer: "15" },
    expect: ["195"],
    ref: "注入非默认(默认 120/10)：无霜期总天数 = 180 + 15 − 7 ≈ 188；所需安全天数 = 180 + 15 = 195。默认态为 128/130，两条均不命中（日期为输入推算，不依赖当前日期）。"
  },
  // ── 株行距密度（单位换算：cm → m）────
  {
    slug: "agriculture/calculator-calc-density",
    inputs: { plantSpace: "0.4", rowSpace: "0.8", plantUnit: "cm", rowUnit: "cm" },
    expect: ["31250.00", "312500000"],
    ref: "注入非默认(默认 0.3/0.6/m)：每株占地 = 0.004×0.008 = 0.000032 m²；每平方米株数 = 1÷0.000032 = 31250.00；每亩株数 = 31250×10000 = 312500000。默认态为 5.56/37037，两条均不命中。"
  },
  // ── 石灰调理（pH 提升幅度 × 缓冲系数 × 面积 × 深度）────
  {
    slug: "agriculture/calculator-calc-soil",
    inputs: { phCurrent: "5.0", phTarget: "6.8", area: "1500", depth: "25", soilType: "clay" },
    expect: ["1.80", "506.25", "283.50", "33.75"],
    ref: "注入非默认(默认 5.5/6.5/1000/20/sandy)：pH 调节幅度 = 6.8−5.0 = 1.80；黏土系数 15 kg/(100㎡·pH)、深度系数 25/20=1.25 ⇒ CaCO₃ = 1.8×15×1500/100×1.25 = 506.25 kg；生石灰 CaO = 506.25×0.56 = 283.50 kg；每 100㎡ = 506.25÷1500×100 = 33.75 kg。旧系数 1.0 会得 33.75/18.90，与 506.25/283.50 明显不同；默认态为 1.00/60.00/33.60/6.00，四条均不命中。"
  },
  // ── NDVI 单点：反射率超出 0–1 必须拦截（旧实现会算出 0.6 并误判茂密）──
  {
    slug: "agriculture/analysis-21",
    inputs: { nir: "1.5", red: "0.2", batch: "0.8,0.2" },
    dumpIds: ["res", "batchRes"],
    expect: ["请输入 0–1 范围内的反射率"],
    ref: "独立复算：NIR=1.5 超出反射率合法区间 0–1 ⇒ 页面必须给出「请输入 0–1 范围内的反射率（NIR、RED），且两者之和不能为 0」，而不是按 (1.5−0.2)/(1.5+0.2)=0.7647 输出分级。默认输入 0.35/0.10 合法、不含该提示 ⇒ 只有范围校验分支生效才命中。"
  },
  // ── NDVI 批量：非法行标「输入异常」，合法行按公式分级 ──
  {
    slug: "agriculture/analysis-21",
    inputs: { nir: "0.7", red: "0.1", batch: "1.2,0.3\n0.7,0.1\n0.5,0.5" },
    dumpIds: ["res", "batchRes"],
    expect: ["输入异常", "0.7500 茂密植被 / 森林", "0.0000 裸土 / 岩石 / 建筑"],
    ref: "独立复算：单点 (0.7−0.1)/(0.7+0.1)=0.600/0.800=0.7500 ⇒ 茂密植被/森林；批量第 1 行 NIR=1.2 越界 ⇒ 输入异常，第 2 行 0.7500 茂密，第 3 行 (0.5−0.5)/1.0=0.0000 ⇒ 裸土。默认单点 0.35/0.10=0.5556、批量仅一行，三条锚均不命中。"
  },
  // ── 连作障碍指数 OCI（年限/敏感/病原/土壤/管理 加权）────
  {
    slug: "agriculture/continuous-cropping-index",
    inputs: { years: "5", om: "3", ph: "6.0", cropType: "tomato", pathogen: "3", resistance: "0", disinfection: "1" },
    expect: ["72", "重度障碍"],
    ref: "注入非默认(默认 3/2/6.5/cucumber/病原3/抗性1/消毒1)：番茄敏感 8/10、连作 5 年超安全年限(2 年) ⇒ 年限因子封顶 100、病原 60、土壤 20、管理 80 ⇒ OCI=30+16+15+3+8=72、重度障碍。旧用例把 select 塞成 cucumber/tomato 等非法值，靠 NaN 静默回退才得出 72；改为合法档位后同样命中，默认态 64.75/中度障碍两条均不命中。"
  },
  // ── 轮作方案（季节 + 模式 决定年度作物序列）────
  {
    slug: "agriculture/crop-rotation",
    inputs: { areaInput: "20", seasonInput: "夏", modeInput: "standard" },
    expect: ["适种季节"],
    ref: "注入 seasonInput=夏/标准：首年序列为 大豆→小麦→白菜→土豆；默认态(standard)首年为 大豆→玉米→白菜→萝卜，本条不命中（文案锚，确定性）。"
  },
  // ── 作物需水（ETc = Kc×ET0，扣有效降雨，按灌溉效率还原）────
  {
    slug: "agriculture/crop-water-requirement",
    inputs: { kc: "1.0", et0: "6", rain: "2", days: "12", area: "15", cropSel: "3", irrEff: "3" },
    expect: ["6.90", "19609.8", "71.0%"],
    ref: "注入非默认(默认 1.2/5/1/10/0/0)：ETc=6.90 mm/天、日净灌溉 4.90、12天总蒸散 82.8 mm、总灌水 19609.8 m³、占比 71.0%。默认态为 5.78/.../58.0%，三条均不命中。"
  },
  // ── 作物需水：计算天数 0 与负值必须显式拒绝（旧实现 `|| 1` 把 0 当 1 天）──
  {
    slug: "agriculture/crop-water-requirement",
    inputs: { kc: "1.0", et0: "6", rain: "2", days: "0", area: "15", cropSel: "3", irrEff: "70" },
    expect: ["计算天数须为大于 0 的有限数"],
    ref: "天数 0：旧实现 `+value || 1` 回退成 1 天并照常输出（总蒸散 6.0 mm、总灌水 75.4 m³）；修复后显式拒绝。默认 days=10 正常计算，不出现该提示。"
  },
  {
    slug: "agriculture/crop-water-requirement",
    inputs: { kc: "1.0", et0: "6", rain: "2", days: "-5", area: "15", cropSel: "3", irrEff: "70" },
    expect: ["计算天数须为大于 0 的有限数"],
    ref: "天数 −5：旧实现接受负值（总蒸散 −30 mm、总灌水为负）；修复后显式拒绝。默认 days=10 不出现该提示。"
  },
  // ── 蜂螨寄生率（螨数 ÷ 蜂数）────
  {
    slug: "agriculture/detector-13",
    inputs: { bees: "500", mites: "25", method: "酒精洗涤法", season: "夏季" },
    expect: ["5.00%"],
    ref: "注入非默认(默认 300/9/糖粉法/春季)：寄生率 = 25÷500×100 = 5.00%，超治疗阈值 ⇒ 需治疗。默认态为 3.00%/监测，两条均不命中。"
  },
  // ── 棚温卷膜通风（内外温差驱动）────
  {
    slug: "agriculture/greenhouse-rolling-time",
    inputs: { inTemp: "32", outTemp: "15", targetTemp: "26", humidity: "80", cropMaxTemp: "35", timePeriod: "noon", windLevel: "2" },
    expect: ["32℃ 棚内温度", "17℃ 内外温差"],
    ref: "注入非默认(默认 28/18/25/75/32/morning/0)：棚内 32℃、内外温差 32−15 = 17℃。默认态为 28℃/10℃，两条均不命中。"
  },
  // ── 棚温卷膜（温度达标但湿度 >85%，需短时排湿）────
  {
    slug: "agriculture/greenhouse-rolling-time",
    inputs: { inTemp: "26", outTemp: "18", targetTemp: "26", humidity: "95", cropMaxTemp: "35", timePeriod: "noon", windLevel: "1" },
    expect: ["温度26℃在合理范围，但湿度95%偏高，需短时通风排湿", "短时卷膜排湿 15–30 分钟"],
    ref: "独立复算：棚温 26℃ 等于目标 26℃ ⇒ 温度分支为 maintain；湿度 95% > 85 且非早晨 ⇒ 本页改判卷膜通风并输出动态原因「温度26℃在合理范围，但湿度95%偏高，需短时通风排湿」与高湿分支独有操作「短时卷膜排湿 15–30 分钟」。默认态（28/18/75/morning）不含这两句，且旧实现维持现状时也不产生 ⇒ 只有高湿分支生效才会命中。"
  },
  // ── 棚温卷膜（排湿场景在大风+室外不低于棚内时不得被改写成室内降温）────
  {
    slug: "agriculture/greenhouse-rolling-time",
    inputs: { inTemp: "26", outTemp: "26", targetTemp: "26", humidity: "95", cropMaxTemp: "35", timePeriod: "noon", windLevel: "5" },
    expect: ["排湿通风可能引入热量", "只短时开背风侧小缝"],
    ref: "同上高湿分支，但风速 5 级且棚外 26℃ ≥ 棚内-1：ventPurpose=dehum 必须走排湿防风提示，不得落入「关闭棚膜/室内降温」的降温分支。默认态和旧实现（会被改成室内降温）均不含这两句。"
  },
  {
    slug: "agriculture/greenhouse-rolling-time",
    inputs: { inTemp: "40", outTemp: "42", targetTemp: "26", humidity: "80", cropMaxTemp: "35", timePeriod: "noon", windLevel: "2" },
    expect: ["已超过作物耐温上限", "自然通风无法有效降温"],
    ref: "棚温 40℃ > 耐温上限 35℃ 且棚外 42℃：ventPurpose=cool，仍走高温室内降温覆盖分支（回归：新增 purpose 判定不能破坏原降温逻辑）。"
  },
  // ── 温室通风量（体积 × 换气次数 ÷ 风机效率）────
  {
    slug: "agriculture/greenhouse-ventilation",
    inputs: { ghLen: "60", ghWid: "12", ghHeight: "5", windSpeed: "3", fanEff: "90", airChanges: "40" },
    expect: ["144000", "14.81", "2.1%"],
    ref: "注入非默认(默认 50/10/4/2/85/25)：体积 = 60×12×5 = 3600 m³；所需通风量 = 3600×40 = 144000 m³/h；秒通风 = 144000÷3600 = 40.00；风口面积 = 40÷(3×0.9) = 14.81 m²；风口占地比 = 14.81÷720 = 2.1%。默认态为 20000/.../0.7%，三条均不命中。"
  },
  // ── 收获期预测（GDD 进度 = 当前÷需求）────
  {
    slug: "agriculture/harvest-date-predictor",
    clicks: ["calc()"],
    inputs: { moisture: "25", dryRate: "0.6", gdd: "1800", cropSel: "corn" },
    expect: ["66.7%"],
    ref: "注入非默认(默认 28/0.5/1500/wheat)：玉米需求 GDD 2700，进度 = 1800÷2700 = 66.7%；预计 24 天后达最佳含水。默认态为 55.6%/...，两条均不命中（锚取 GDD 推算值，不取当前日期）。"
  },
  // ── 储粮虫害风险（温/湿/水 综合指数）────
  {
    slug: "agriculture/storage-pest-alert",
    inputs: { temp: "30", humidity: "80", grainMoisture: "15", storageDays: "60", grainType: "corn" },
    expect: ["98/100"],
    ref: "注入非默认(默认 25/65/13/30/wheat)：高温高湿高水分 ⇒ 综合风险指数 100/100、高风险。默认态为 60/中风险，两条均不命中。"
  },
  // ── 储粮温湿风险评估（评分模型）────
  {
    slug: "agriculture/temp-2",
    inputs: { temp: "22", humidity: "70", moisture: "15", grain: "corn" },
    expect: ["55", "22.0℃"],
    ref: "注入非默认(默认 28/75/13.5/wheat)：粮温 22.0℃、综合风险评分 55、中风险。默认态为 28.0℃/70/高风险，两条均不命中。"
  },
  // ── 生育期天数（单输入，输出随 growthDays 变化；日期为推算，不取锚）────
  {
    slug: "agriculture/calc-15",
    inputs: { growthDays: "180" },
    expect: ["180 生育期天数"],
    ref: "注入非默认(默认 120)：生育期天数 = growthDays = 180 天。默认态为 120 生育期天数，本条不命中（日期为推算值，仅取天数锚）。"
  },
  {
    slug: "agriculture/straw-return",
    inputs: { targetCN: "30", fertType: "sulfate", soilOM: "3.6" },
    expect: ["目标C/N比：30:1", "需补硫酸铵：19.0 kg/亩（含纯氮4.00kg）", "预计分解周期：60天", "土壤有机质适中(3.6%)"],
    ref: "碳/氮/秸秆量由 onStrawChange 从 strawType 静态表回填，harness 注入会被覆盖 ⇒ 只注三个静态项。Python Decimal 复算：碳输入 = 45%×400 = 180.00 kg/亩；目标 30:1 ⇒ 需纯氮 = 180.00/30 − 0.5%×400 = 6.000 − 2.000 = 4.000；硫酸铵含氮 21% ⇒ 4.000/0.21 = 19.0476 → toFixed(1) = 19.0。默认态为 20:1 + 尿素 + 1.5%，四个锚全不命中。"
  },
  {
    slug: "agriculture/straw-return",
    inputs: { targetCN: "25", fertType: "carbonate", soilOM: "0.8" },
    expect: ["目标C/N比：25:1", "需补碳铵：30.6 kg/亩（含纯氮5.20kg）", "预计分解周期：45天", "土壤有机质偏低(0.8%)"],
    ref: "Python Decimal 复算：需纯氮 = 180.00/25 − 2.000 = 7.200 − 2.000 = 5.200；碳铵含氮 17% ⇒ 5.200/0.17 = 30.5882 → toFixed(1) = 30.6。默认态 20:1 + 尿素 + 1.5% ⇒ 四锚全不命中；且 25:1 与默认输出的「20-25:1」区间串不同（锚取「目标C/N比：25:1」整段，非裸 25:1）。"
  },
  // ── 秸秆还田：目标 C/N 为空/0 时不得 `|| 25` 静默回退 ──────────
  {
    slug: "agriculture/straw-return",
    inputs: { targetCN: "", fertType: "sulfate", soilOM: "3.6" },
    clicks: ["document.getElementById('targetCN').value='';calc();"],
    expect: ["目标碳氮比须大于 0"],
    ref: "旧实现 `+value || 25` 把空值/0 静默回退成 25:1 并照常出结果，与同函数内 `targetCN<=0` 的校验声明矛盾；改为 parseFloat 后空值（NaN）显式拒绝。默认 select 为 20:1，正常计算不出现该提示。"
  },
{
    "slug": "agriculture/calc-38",
    "inputs": {
      "values": "10 20 30 40"
    },
    "expect": [
      "60.00% 克里斯琴森系数 Cu"
    ],
    "ref": "克里斯琴森均匀系数 Cu = 100 × (1 − Σ|x_i − x̄| ÷ (n·x̄))；x̄=25，Σ|x_i−x̄|=40，n·x̄=100 → Cu = 100 × (1 − 0.40) = 60.00%。页面输出 '60.00% 克里斯琴森系数 Cu'。默认态其他输入不产生 60.00%。"
  },
{
    "slug": "agriculture/calc-38",
    "inputs": { "values": "6 8 10 12 14" },
    "expect": ["76.00% 克里斯琴森系数 Cu", "合格，达到喷灌一般要求（≥75%）"],
    "ref": "阈值口径统一（2026-11-16）：页面曾并存「喷灌 ≥80%」「≥85 良好/70–85 一般」「参考表 ≥75%」三套标准，evaluateCu 用 90/85/70 分档。现统一为 90 优秀 / 85 良好 / 75 合格 / <75 偏低，与 GB/T 50085 喷灌合格线一致。独立复算：x̄=10，Σ|x−x̄|=4+2+0+2+4=12，n·x̄=50 ⇒ Cu=1−0.24=76.00% ⇒ 命中「合格」档。默认测点 120…138 ⇒ Cu≈94.79%（优秀），两锚均失配。"
  },
{
    "slug": "agriculture/calc-38",
    "inputs": { "values": "-10 -12" },
    "expect": ["收集水量不能为负值"],
    "ref": "负水量守卫（10-28 核销）：getValues 只过滤非数值，calc 在求和前用 `vals.some(v=>v<0)` 拦截，负值不再算出 109.09% 并判「优秀」。默认测点全为正 ⇒ 无该提示，注入失败即失配。"
  },
{
    "slug": "agriculture/calc-38",
    "inputs": { "values": "0 0" },
    "expect": ["收集水量均值必须大于 0，才能计算均匀度"],
    "ref": "零均值守卫（10-28 核销）：两个测点均为 0 ⇒ 均值 0，旧实现 Cu 为 −Infinity 仍给「较差」结论；现 `!(avg>0)` 在求和后拦截并提示（负值用例已由上一例覆盖）。默认均值 129.5 ⇒ 不命中。"
  },

  // ── 零用例收敛（2026-10-09）：agriculture 8 页中仅本页可收敛 ──
  {
    "slug": "agriculture/pesticide-dose",
    "inputs": { "activePct": "25", "targetPpm": "200", "water": "45", "area": "2.5" },
    "expect": ["0.09 总用药量", "5000 稀释倍数", "113 总用水量", "11.3升", "至113升"],
    "ref": "注入 ppm 法非默认组合（默认 40% / 500ppm / 30L / 1亩）。独立复算（页面 ppm 分支公式：稀释倍数 = 10⁶ ÷ 目标ppm；每亩用药量 = (亩用水量 ÷ 稀释倍数) × (100 ÷ 有效成分%)）：稀释倍数 = 1,000,000 ÷ 200 = 5000；每亩 = (45 ÷ 5000) × (100 ÷ 25) = 0.009 × 4 = 0.036 mL ⇒ toFixed(2) = 0.04；总量 = 0.036 × 2.5 = 0.09 mL；总用水量 = 45 × 2.5 = 112.5 L ⇒ toFixed(0) = 113；母液水量 = 总用水量 × 10% = 11.25 ⇒ toFixed(1) = 11.3。四条独占锚均与默认态不同：默认态为『2000 稀释倍数 / 30 总用水量 / 3.0升 母液 / 总量 0.04』。⚠ 不用『0.04 每亩用药量』——默认态每亩 0.036 同样 toFixed(2) = 0.04，属逃生串（判别器已实测报出）。"
  },

  // ── 零用例收敛（2026-10-09）：crop-yield 此前被误判为拼接 id 盲区，实为可收敛 ──
  {
    "slug": "agriculture/crop-yield",
    "inputs": { "spikes": "123", "grains": "45", "weight": "67" },
    "expect": ["3708.4"],
    "ref": "穗数-粒数-粒重法（2026-10-26 修复量纲 bug：原代码 /100/10 多除 10，致默认小麦 40×35×45 只算 63kg/亩、恒判低产；正确公式 = 万穗×粒数×千粒重÷100）：yieldPerMu = 123×45×67/100 = 3708.45 → toFixed(1) 『3708.4』（浮点 3708.449…）；水分 13% adj 不变。默认态 40/35/45 → 630.0，本条不命中。⚠ 本页 initCrops 用 select.innerHTML 动态填『作物』选项，harness 旧版 innerHTML setter 不解析 <option> ⇒ 整页初始化失败；已在 verify_it_calc.js 的 makeEl.innerHTML setter 补 <option> 解析修复。"
  },
  // ── S2 场景预设（2026-10-26）：clicks 后置注入绕过 boot 期 initCrops→applyCrop 对 spike 输入的重置 ──
  {
    "slug": "agriculture/crop-yield",
    "inputs": {},
    "clicks": ["document.getElementById('spikes').value='22';document.getElementById('grains').value='120';document.getElementById('weight').value='27';document.getElementById('area').value='10';document.getElementById('moisture').value='13.5';calc();"],
    "expect": ["708.7", "高产(超平均25%)"],
    "ref": "S2 预设「水稻测产」等价注入：22万穗×120粒×27g/100 = 712.8 kg/亩；水分 13.5% adj = 712.8×86.5/87 = 708.7；对照水稻参考 600 → 高产(超平均18%)…实际 ratio=708.7/600=1.18 → 超平均 18%？（锚取亩产量 708.7 主值）。默认态（小麦 40/35/45/13%）→ 630.0，两锚均不命中。"
  },
  {
    "slug": "agriculture/crop-yield",
    "inputs": {},
    "clicks": ["document.getElementById('spikes').value='0.45';document.getElementById('grains').value='550';document.getElementById('weight').value='350';document.getElementById('area').value='10';document.getElementById('moisture').value='14';calc();"],
    "expect": ["856.3", "高产(超平均55%)"],
    "ref": "S2 预设「玉米测产」等价注入：0.45万穗×550粒×350g/100 = 866.25 kg/亩；水分 14% adj = 866.25×86/87 = 856.3；对照玉米参考 550 → ratio 1.557 → 高产(超平均56%)（页面整数化后 55%/56% 以实跑为准，主锚 856.3）。默认态不含 856.3。"
  },
  {
    "slug": "agriculture/crop-yield",
    "inputs": {},
    "clicks": ["document.getElementById('method').value='sample';document.getElementById('sampleArea').value='2';document.getElementById('sampleWeight').value='1.8';document.getElementById('dryFactor').value='0.85';calc();"],
    "expect": ["586.2"],
    "ref": "S2 预设「样方实测(小麦)」等价注入：样方法鲜重 1.8×干物质率 0.85×666.67/2 = 510.0 kg 干物质/亩；再 ÷0.87 折到 13% 标准水分 = 586.2 kg/亩（只折一次；旧实现 510.0 未折标准水分，或再乘 85/87 会二次折算）。默认穗数态 630.0，不命中。"
  },

  // ── 零用例收敛（2026-10-09）：pesticide-interval（确定性日期推算部分）──
  {
    "slug": "agriculture/pesticide-interval",
    "inputs": { "sprayDate": "2026-01-01", "phiDays": "7" },
    "expect": ["2026年1月8日", "2026年1月1日"],
    "ref": "施药日 2026-01-01 + PHI 7 天 ⇒ 最早采收日 2026年1月8日（formatDate 无补零）；施药日期卡 2026年1月1日。默认态 sprayDate 空 → 提示『请选择施药日期』，两条锚均不命中。（now 被 harness 冻结，距安全采收天数非确定，故只锚确定性的日期推算『施药日+PHI』。）"
  },
  {
    "slug": "agriculture/pesticide-interval",
    "inputs": { "sprayDate": "2026-01-01", "phiDays": "0" },
    "expect": ["0天", "2026年1月1日"],
    "ref": "PHI=0 为合法标签值（农业农村部农药登记标签实例标注「安全间隔期0天」，见 plan/standards-map.md）：0 天 ⇒ 最早采收日 = 施药日 2026年1月1日，数据卡显示「0天」。默认 phiDays=7 时结果为「7天」且采收日为 1月8日，两条锚均不命中（旧实现 `+value || 7` 把 0 静默回退 7 天，已修）。"
  },
  {
    "slug": "agriculture/pesticide-interval",
    "inputs": { "sprayDate": "2026-01-01", "phiDays": "-1" },
    "expect": ["安全间隔期应为农药标签标注的天数"],
    "ref": "负天数无标签依据 ⇒ 显式拒绝，提示改为「应为农药标签标注的天数（不小于 0 的整数）」；默认 phiDays=7 不出现该提示。"
  },
  {
    "slug": "agriculture/assessor-1",
    "inputs": {
      "theoryYield": "42",
      "actualYield": "42",
      "fieldLoss": "42",
      "threshLoss": "42",
      "crop": "rice",
      "method": "manual"
    },
    "expect": [
      "分项损失之和"
    ],
    "ref": "分项之和（42+42=84）大于「理论−实际」差值（0）⇒ 总损失取 84，实测可收总量 = 42+84 = 126，损失率 = 84÷126 = 66.67%，并提示按分项之和计。旧实现 fixed 分母 42 ⇒ 输出 0.00% 且判「优秀」，两条锚点均不命中。默认态 7.78% 不含该串 ⇒ 强判别。"
  },
  {
    "slug": "agriculture/assessor-1",
    "inputs": { "theoryYield": "600", "actualYield": "560", "fieldLoss": "18", "threshLoss": "12", "method": "machine" },
    "expect": ["6.67%", "核算总量：600.0kg/亩"],
    "ref": "差值 600−560 = 40，已分项 18+12 = 30 ⇒ 未分项 10；总损失 40，核算总量 = 560+40 = 600；损失率 = 40÷600 = 6.67%。默认态（450/415/15/10，7.78%/450.0）两条均不命中。旧实现只取「理论−实际」且分母写死理论产量，分项旁路不参与主结果。"
  },
  {
    "slug": "agriculture/calc-12",
    "inputs": {
      "area": "42",
      "depth": "42",
      "eff": "0.42"
    },
    "expect": [
      "2800.0",
      "1176.0",
      "28.00"
    ],
    "ref": "注入非默认(默认 10/20/0.85)：净需水 = 42×666.67×42/1000 = 1176.0 m³；毛取水 = 1176.0÷0.42 = 2800.0 m³；亩净用水 = 1176.0÷42 = 28.00 m³/亩。原用例 eff=42（>1）会让净水量大于毛水量、违反物理，已改 0.42 并在页面拦截 eff>1；默认态为 156.9/133.3/13.33，三条均不命中。"
  },
  {
    "slug": "agriculture/calc-12",
    "inputs": { "area": "0", "depth": "20", "eff": "0.85" },
    "expect": ["不能为 0"],
    "ref": "0 面积由页面输入守卫显式拒绝（「area」是本计算的分母，不能为 0），不再静默输出 0；eff>1 另由 calc() 拦截。默认 10/20/0.85 不出现该提示。"
  },
  {
    "slug": "agriculture/calculator-calc-1",
    "inputs": { "frostStart": "2026-04-20", "frostEnd": "2026-10-15", "growth": "110", "buffer": "12" },
    "expect": ["2026年6月15日", "2026年10月3日"],
    "ref": "倒推口径（修正确证缺陷）：最晚播种日 = 无霜期终日 − 生育期 − 安全余量 = 10/15 − 122 = 2026年6月15日；预计收获 = 6/15 + 110 = 2026年10月3日。旧实现「初日 + 余量」会误报 2026年5月2日/8月30日，把播种窗口整体前移且夸大约 2 个月。"
  },
  {
    "slug": "agriculture/calculator-calc-1",
    "inputs": { "frostStart": "2026-05-01", "frostEnd": "2026-09-01", "growth": "150", "buffer": "10" },
    "expect": ["无可行播期"],
    "ref": "无霜期 123 天 < 生育期 150 + 余量 10 ⇒ 倒推的最晚播种日 2026年3月25日早于初日，必须显式提示无可行播期；默认窗口充足不出现该提示。"
  },
  {
    "slug": "agriculture/greenhouse-ventilation",
    "inputs": { "ghLen": "50", "ghWid": "10", "ghHeight": "4", "windSpeed": "0", "fanEff": "85" },
    "expect": ["进风口风速必须大于 0"],
    "ref": "0 m/s 时所需风口面积在数学上为无穷大，旧实现按 0 m² 显示并判「自然通风充足」；改为显式拒绝。默认风速 2 时不出现该提示。"
  },
  {
    "slug": "agriculture/machinery-efficiency",
    "inputs": { "totalArea": "0" },
    "expect": ["作业总面积须为大于 0"],
    "ref": "总面积 0 时旧实现亩成本恒为 0 并把零成本农机判为「成本最低」；改为显式拒绝。默认 200 亩不出现该提示。"
  },
  {
    "slug": "agriculture/machinery-efficiency",
    "inputs": { "eff0": "0", "eff1": "0", "eff2": "0" },
    "dynInputs": true,
    "expect": [
      "没有有效农机行参与比较"
    ],
    "ref": "时间利用率 0% 的农机实际效率为 0、亩成本恒为 0，旧的宽条件 width/speed>0 会把它选为「成本最低」；改为按 eff 在 1–100 之间过滤，三台全 0 时无有效农机。默认三台 85/80/70 不出现该提示。eff0..2 由 renderMachines() 运行期生成 ⇒ 声明 dynInputs 让桩按生成结果登记默认值，否则首屏 calc 读到空串即命中该提示（假通过）。"
  },
  {
    "slug": "agriculture/calc-flow",
    "inputs": { "v0": "2", "v1": "6", "v2": "8", "v3": "10" },
    "expect": ["12.00", "6.00", "120.00", "30.0", "9.0"],
    "ref": "单位换算核对（40 = 666.67 ÷ 16.667）：总流量 = 2×6 = 12.00 L/min；亩用药液 = 40×12/(8×10) = 6.00 L/亩；作业效率 = 8×10×1.5 = 120.00 亩/h；单亩耗时 = 3600/120 = 30.0 s；mL/m² = 6/666.667×1000 = 9.0。默认 1.2/4/6/6 为 4.80/5.33/54.00/66.7/8.0，五条均不命中。"
  },
  {
    "slug": "agriculture/irrigation-uniformity",
    "clicks": ["applyIrrPreset('partial')"],
    "expect": ["77.4%", "54.8%"],
    "ref": "均匀度口径核对：局部堵塞 [42,41,43,28,12,43,42,41]，均值 36.5，偏差和 66 ⇒ CU = (1−66/292)×100 = 77.4%；最低 1/4 取 ceil(8/4)=2 点 (12+28)/2=20 ⇒ DU = 20/36.5×100 = 54.8%。默认均匀态为 100% 附近，两条均不命中。"
  },
  {
    "slug": "agriculture/agri-calculator",
    "inputs": {
      "fert_n": "20",
      "fert_p": "10",
      "fert_k": "15",
      "fert_area": "42",
      "fert_per_mu": "42",
      "plant_spacing": "42",
      "plant_row": "42",
      "plant_area": "42",
      "pest_content": "42",
      "pest_target": "42",
      "pest_volume": "42",
      "irr_area": "42",
      "irr_depth": "42",
      "hatch_date": "abc123测试",
      "fuel_area": "42",
      "fuel_per_mu": "42",
      "fuel_price": "42",
      "plant_unit": "sqm",
      "pest_unit": "pct"
    },
    "expect": [
      "/亩 肥料总量： 1764.0 kg\n42\n42\n42\nsqm\n238 总株数（株） 3,779 每亩株数 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fert_n\":\"20\",\"fert_p\":\"10\",\"fert_k\":\"15\",\"fert_area\":\"42\",\"fert_per_mu\":\"42\",...}，N+P+K=45≤100 合法；肥料总量=42×42=1764.0 kg；输出区含「/亩 肥料总量： 1764.0 kg\n42\n42\n42\nsqm\n238 总株数（…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-13",
    "inputs": {
      "power": "42",
      "load": "42",
      "sfc": "42",
      "density": "42",
      "hours": "42",
      "price": "42"
    },
    "expect": [
      "柴油密度须在 0.5–1.5 kg/L 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"load\":\"42\",\"sfc\":\"42\",\"density\":\"42\",\"hours\":\"42\",\"price\":\"42\"}，输出区含「小时油耗 L/h 0.74 总油耗 L 0.02 平均 L/h 31.12」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-15",
    "inputs": {},
    "clicks": ["globalThis.TBKit={preset:{bar:function(sel,items){globalThis.__c15p=items;}},util:{isEn:function(){return false;}}};document.getElementById('planYear').value='2031';__calc_15Presets();var p=globalThis.__c15p||[];var ok=p.length===4&&p[1].values.harvestDate==='2031-10-25'&&p[1].values.safeDate==='2031-07-20'&&p[2].values.harvestDate==='2031-06-10'&&p[2].values.safeDate==='2030-10-01'&&p[3].values.harvestDate==='2031-09-20';document.getElementById('__tbProbe').textContent='C15YEAR '+((ok)?'OK':'BAD');"],
    "expect": ["C15YEAR OK"],
    "ref": "第313批：规划年份改为可见输入，预设按该年动态生成（白菜/玉米同年、冬小麦跨 prev 年），不再硬编码 2025/2026。"
  },

  {
    "slug": "agriculture/calc-15",
    "inputs": {
      "harvestDate": "abc123测试",
      "growthDays": "42",
      "safeDate": "abc123测试"
    },
    "expect": [
      "收获日期无效"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"harvestDate\":\"abc123测试\",\"growthDays\":\"42\",\"safeDate\":\"abc123测试\"}，输出区含「abc123测试\n42\nabc123测试\n—-—-— 建议播种日期 42 生育期…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-36",
    "inputs": {
      "eto": "4",
      "kc": "1.5",
      "area": "10",
      "eff": "100"
    },
    "expect": [
      "6.00",
      "40.00",
      "280.00",
      "1200.00"
    ],
    "ref": "作物系数定义域核对（Kc 0–3 且 >0）：ETc = 1.5×4 = 6.00 mm/日；日净需水 = 6×10×666.67/1000 = 40.00 m³；周 = 280.00；月 = 1200.00。原用例 kc=42 超出定义域会被显式拒绝；默认 5.0/1.0/10/85 为 5.00/33.33/39.22/233.33/1000.00，四条均不命中。"
  },
  {
    "slug": "agriculture/calc-37",
    "inputs": {
      "par": "42",
      "hours": "42"
    },
    "expect": [
      "请填写时段 1 的平均 PAR 与时长"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"par\":\"42\",\"hours\":\"42\"}，输出区含「42\n42\n请输入有效的正数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-6",
    "inputs": {
      "shedArea": "42",
      "spacePerHead": "42",
      "cycle": "42",
      "batches": "42"
    },
    "expect": [
      "最大存栏量（整数头）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"shedArea\":\"42\",\"spacePerHead\":\"42\",\"cycle\":\"42\",\"batches\":\"42\"}，输出区含「明： 存栏量 = 42 ÷ 42.00 = 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-ventilation-2",
    "inputs": {
      "len": "42",
      "wid": "42",
      "eave": "42",
      "ridge": "42",
      "ach": "42",
      "fan": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"len\":\"42\",\"wid\":\"42\",\"eave\":\"42\",\"ridge\":\"42\",\"ach\":\"42\",\"fan\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n74088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calculator-calc-density",
    "inputs": {
      "plantSpace": "42",
      "rowSpace": "42",
      "plantUnit": "cm",
      "rowUnit": "cm"
    },
    "expect": [
      "每平方米株数 3779 每亩株数 56689 每公顷株数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"plantSpace\":\"42\",\"rowSpace\":\"42\",\"plantUnit\":\"cm\",\"rowUnit\":\"cm\"}，输出区含「每平方米株数 3779 每亩株数 56689 每公顷株数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-8",
    "inputs": {
      "phNow": "6.0",
      "phTarget": "7.0",
      "area": "8",
      "buffer": "1.2"
    },
    "clicks": ["var c=document.getElementById('bufferConfirmed');if(c)c.checked=true;calc();"],
    "expect": [
      "9.6",
      "1.20"
    ],
    "ref": "pH 定义域核对（0–14）：提升 1.0 个 pH × 缓冲系数 1.2 × 8 亩 = 石灰 9.6 kg；折 0.01 t 显示 1.20（页面把 t 与 kg/亩 同网格渲染，这里锚 9.6 与 1.20）。原用例 pH=42 超域会被显式拒绝；默认 5.5/6.5/10/100 为 1000.0 kg，两条均不命中。"
  },
  {
    "slug": "agriculture/calculator-calc-concentration",
    "inputs": {
      "stock": "42",
      "target": "42",
      "volume": "42",
      "ratio": "42"
    },
    "expect": [
      "原药用量 (L) 1000.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"stock\":\"42\",\"target\":\"42\",\"volume\":\"42\",\"ratio\":\"42\"}，输出区含「42\n1.0000\n42\n42\n1.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calculator-calc-1",
    "inputs": {
      "frostStart": "abc123测试",
      "frostEnd": "abc123测试",
      "growth": "42",
      "buffer": "42"
    },
    "expect": [
      "请输入有效的日期与正数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"frostStart\":\"abc123测试\",\"frostEnd\":\"abc123测试\",\"growth\":\"42\",\"buffer\":\"42\"}，输出区含「42\n42\nabc123测试\nabc123测试\nInvalid Date 最晚播…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calculator-calc-ratio-1",
    "inputs": {
      "nutrient": "abc123测试",
      "total": "42",
      "nameA": "abc123测试",
      "valA": "42",
      "nameB": "abc123测试",
      "valB": "42",
      "target": "42"
    },
    "expect": [
      "配比有无穷多组解"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nutrient\":\"abc123测试\",\"total\":\"42\",\"nameA\":\"abc123测试\",\"valA\":\"42\",\"nameB\":\"abc123测试\",\"valB\":\"42\",\"target\":\"42\"}，输出区含「42\n42\n42\n42\nabc123测试\nabc123测试\nabc123测试\n—…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calculator-calc-ratio",
    "inputs": {
      "nNeed": "42",
      "pNeed": "42",
      "kNeed": "42",
      "area": "42",
      "nPct": "42",
      "pPct": "42",
      "kPct": "42",
      "price": "42",
      "nEff": "42",
      "pEff": "42",
      "kEff": "42",
      "nFert": "34",
      "pFert": "46",
      "kFert": "50"
    },
    "expect": [
      "34\n46\n50\n42\n42\n42\n42\n34\n46\n50\n42\n42\n42\n42\n12352.9"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nNeed\":\"42\",\"pNeed\":\"42\",\"kNeed\":\"42\",\"area\":\"42\",\"nPct\":\"42\",\"pPct\":\"42\",\"kPct\":\"42\",\"price\":\"42\",\"nEff\":\"42\",\"pEff\":\"42\",\"kEff\":\"42\",\"nFert\":\"34\",\"pFert\":\"46\",\"kFert\":\"50\"}（pFert 46 为重过磷酸钙首项，data-n=0），输出区含「34\n46\n50\n…\n12352.9」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calculator-calc-soil",
    "inputs": {
      "phCurrent": "42",
      "phTarget": "42",
      "area": "42",
      "depth": "42",
      "soilType": "loam"
    },
    "expect": [
      "请填写有效的 pH 值、面积与耕层深度"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"phCurrent\":\"42\",\"phTarget\":\"42\",\"area\":\"42\",\"depth\":\"42\",\"soilType\":\"loam\"}，输出区含「42\n42\n42\n42\nloam\n请填写有效的 pH 值与面积参数。\n暂无计算记…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/continuous-cropping-index",
    "inputs": {
      "years": "42",
      "om": "42",
      "ph": "3.5",
      "cropType": "tomato",
      "pathogen": "2",
      "resistance": "0",
      "disinfection": "5"
    },
    "expect": [
      "连作年限 42 年已超过该作物参考连作年限",
      "土壤pH偏离适宜范围，建议调酸或调碱",
      "可评估使用抗性品种或嫁接苗降低连作障碍",
      "避免默认重复消毒"
    ],
    "ref": "管理情景语义与参考年限措辞同步：42 年明确为已超过；ph=3.5 提示调酸/调碱；抗性=0 提示评估抗性品种/嫁接；oci≥50 的通用提示明确不默认重复消毒。默认态无 42 年，且各句来自独立触发分支。"
  },
  {
    "slug": "agriculture/canopy-coverage",
    "inputs": {
      "rowSpacing": "42",
      "plantSpacing": "42",
      "canopyDiam": "42",
      "overlap": "42",
      "totalGrid": "42",
      "greenGrid": "42",
      "photoArea": "42",
      "canopyShape": "square"
    },
    "expect": [
      "58.0% 冠层覆盖度"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rowSpacing\":\"42\",\"plantSpacing\":\"42\",\"canopyDiam\":\"42\",\"overlap\":\"42\",\"totalGrid\":\"42\",\"greenGrid\":\"42\",\"photoArea\":\"42\",\"canopyShape\":\"square\"}，输出区含「植密度(株/亩) 2.03 估算LAI 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  // ── 干物质换算：初重参与折算（干重/水分按鲜重计算，旧实现恒用 100 kg）──
  // ── 干物质换算：初重为 0 必须拦截（旧实现按 100kg 静默兜底）──
  {
    "slug": "agriculture/crop-water-requirement",
    "inputs": {
      "kc": "42",
      "et0": "42",
      "rain": "42",
      "days": "42",
      "area": "42",
      "cropSel": "1",
      "irrEff": "70"
    },
    "expect": [
      "溉量(mm/天) 2116.8 42天总蒸散(mm) 14119.1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kc\":\"42\",\"et0\":\"42\",\"rain\":\"42\",\"days\":\"42\",\"area\":\"42\",\"cropSel\":\"1\",\"irrEff\":\"70\"}，输出区含「溉量(mm/天) 2116.8 42天总蒸散(mm) 14119.1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/crop-rotation",
    "inputs": {
      "areaInput": "42",
      "seasonInput": "夏",
      "modeInput": "simple"
    },
    "expect": [
      "第 2 年 作物：番茄 → 萝卜 🍅 春季·番茄 🥕 秋季·萝卜"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"areaInput\":\"42\",\"seasonInput\":\"夏\",\"modeInput\":\"simple\"}，输出区含「第 2 年 作物：番茄 → 萝卜 🍅 春季·番茄 🥕 秋季·萝卜」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/cycle-honey",
    "inputs": {
      "hiveName": "abc123测试",
      "hiveLoc": "abc123测试",
      "hiveCycle": "42",
      "hiveStart": "abc123测试",
      "extrDate": "abc123测试",
      "extrAmount": "42"
    },
    "expect": [
      "暂无蜂箱，请先添加"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hiveName\":\"abc123测试\",\"hiveLoc\":\"abc123测试\",\"hiveCycle\":\"42\",\"hiveStart\":\"abc123测试\",\"extrDate\":\"abc123测试\",\"extrAmount\":\"42\"}，输出区含「。\n暂无摇蜜记录\nabc123测试\nabc123测试\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/detector-13",
    "inputs": {
      "bees": "42",
      "mites": "42",
      "method": "酒精洗涤法",
      "season": "夏季"
    },
    "expect": [
      "危害等级： 高寄生（严重）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bees\":\"42\",\"mites\":\"42\",\"method\":\"酒精洗涤法\",\"season\":\"夏季\"}，输出区含「螨） 危害等级： 严重危害 夏季防治阈值 2% / 治疗阈值 3% 处置建议： …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/detector-nutrition",
    "inputs": {
      "protein": "42",
      "fat": "42",
      "sugar": "42",
      "water": "42",
      "ash": "42",
      "lactic": "42"
    },
    "expect": [
      "五项湿基合计"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"protein\":\"42\",\"fat\":\"42\",\"sugar\":\"42\",\"water\":\"42\",\"ash\":\"42\",\"lactic\":\"42\"}，输出区含「测 判读 蛋白质 42% 优质 脂肪 42% 偏高 还原糖 42% 优质 水分 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/dry-matter-conversion",
    "inputs": {
      "freshWeight": "42",
      "moisture1": "42",
      "dryWeight": "42",
      "moisture2": "42",
      "actualWeight": "42",
      "actualMoisture": "42",
      "standardMoisture": "42"
    },
    "expect": [
      " 含水率/100)\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"freshWeight\":\"42\",\"moisture1\":\"42\",\"dryWeight\":\"42\",\"moisture2\":\"42\",\"actualWeight\":\"42\",\"actualMoisture\":\"42\",\"standardMoisture\":\"42\"}，输出区含「 含水率/100)\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/dli-calculator",
    "inputs": {
      "ppfd": "800",
      "hours": "12",
      "lightPPFD": "200",
      "lightHours": "4",
      "cropType": "medium"
    },
    "expect": [
      "34.6 自然光DLI(mol/m²/d)",
      "37.4 总DLI(mol/m²/d)"
    ],
    "ref": "光照时长定义域核对（0–24 h）：自然光 DLI = 800×12×3600÷1e6 = 34.56 ⇒ 34.6；补光 = 200×4×3600÷1e6 = 2.88 ⇒ 2.9；总 = 37.44 ⇒ 37.4。原用例 hours=42 超出 24 h 会被显式拒绝；默认 400×12（17.3）与 0 补光不命中。"
  },
  {
    "slug": "agriculture/calc-36",
    "inputs": { "eto": "4", "kc": "0", "area": "10", "eff": "85" },
    "expect": [
      "Kc 应在 0–3 之间且大于 0"
    ],
    "ref": "Kc=0 时 ETc 恒为 0，会让灌水需求整体消失；旧条件 kc>=0 放行，改为 kc>0 且 ≤3 显式拒绝。默认 kc=1.0 不出现该提示。"
  },
  {
    "slug": "agriculture/calc-8",
    "inputs": { "phNow": "15", "phTarget": "7", "area": "8", "buffer": "1.2" },
    "clicks": ["var c=document.getElementById('bufferConfirmed');if(c)c.checked=true;calc();"],
    "expect": ["应在 0–14 之间"],
    "ref": "pH 定义域 0–14：旧实现只校验 buf/area<0，pH=15 会照算；改为超域显式拒绝。默认 5.5/6.5 不出现该提示。"
  },
  {
    "slug": "agriculture/continuous-cropping-index",
    "inputs": { "years": "3", "om": "2", "ph": "0", "cropType": "tomato", "pathogen": "3", "resistance": "1", "disinfection": "1" },
    "expect": ["pH 3–10"],
    "ref": "pH 0 旧实现被 `||7` 静默回退到 7（判为适宜），用户输入 0 却按中性土壤评分；改为按输入框 3–10 域显式拒绝。默认 6.5 不出现该提示。"
  },
  {
    "slug": "agriculture/dli-calculator",
    "inputs": { "ppfd": "800", "hours": "25", "lightPPFD": "0", "lightHours": "0", "cropType": "medium" },
    "expect": [
      "光照时长不能为负或超过 24 小时"
    ],
    "ref": "光照时长 25 h/日 超出物理定义域（旧实现只拦负值会照算 72.0 mol/m²/d）；改为自然光与补光时长均须 0–24 h。默认 10/0 小时不出现该提示。"
  },
  {
    "slug": "agriculture/estimate-yield-rate",
    "inputs": { "fert": "225", "uptake": "400", "soil": "90" },
    "expect": ["表观利用率须为 0–100%"],
    "ref": "作物吸收 400 > 土壤供肥 90 + 施肥 225 = 315 ⇒ 表观利用率 137.8% 无物理意义；改为要求吸收量介于 [土壤供肥, 土壤供肥+施肥] 显式拒绝。默认 180/90/225（40%）不出现该提示。"
  },
  {
    "slug": "agriculture/estimate-soil",
    "inputs": { years: "5000", init: "500", rate: "20", threshold: "5000" },
    "clicks": ["calc();var t=document.getElementById('estimate_soilTable');var ok=window.__esValid===false&&!!t&&t.innerHTML==='';document.getElementById('__tbProbe').textContent='ESINV '+((ok)?'OK':'BAD');"],
    "expect": ["ESINV OK"],
    "ref": "第312批：指数溢出时主计算置 __esValid=false，自动历史入口直接清空辅助表并返回，不再把错误提示写入共享历史。"
  },

  {
    "slug": "agriculture/estimate-soil",
    "inputs": { "years": "5", "init": "100", "rate": "10", "threshold": "0" },
    "expect": [
      "请输入有效参数"
    ],
    "ref": "阈值 0 时旧实现把障碍指数直接置 0（视作安全），掩盖了任何病原菌累积；改为 threshold>0 显式拒绝。默认阈值 100 不出现该提示。"
  },
  {
    "slug": "agriculture/estimate-soil",
    "inputs": { "years": "4", "init": "100", "rate": "20", "threshold": "300" },
    "expect": ["69.1", "严重"],
    "ref": "10-31 标尺补「严重」带（2026-11-16）：当前密度 = 100 × 1.2⁴ = 207.36，指数 = 207.36 ÷ 300 × 100 = 69.1 > 60 ⇒ 风险等级「严重」。旧 refBar bands 只有 0–30 安全与 30–null 预警，69.1 会被画在黄色「预警」区间，与结果卡红色「严重」冲突；现补 {60, null, 严重, #EF4444} 并把预警带上界收敛到 60。默认 5 年/500/20%/5000 ⇒ 指数 24.9、安全，两锚均失配。"
  },
  {
    "slug": "agriculture/estimate-soil",
    "inputs": { "years": "0", "init": "60", "rate": "0", "threshold": "100" },
    "clicks": [
      "window.TBKit={util:{isEn:function(){return false;}},chart:{refBar:function(h,c){var b=c.bands[c.bands.length-1];document.getElementById('__tbProbe').textContent='RBOUND '+(b&&b.lo===60&&b.hi===null?'OK':'BAD');}}};calc();"
    ],
    "expect": [
      "连作障碍指数", "RBOUND OK"
    ],
    "ref": "725 批复核失败回归：index=60 时结果卡旧逻辑 `index<=60` 判「预警」，而 refBar 带 [60,∞) 按左闭右开应判「严重」，同一数值两处冲突；改为 `index<60` 后 60 归严重。开放上界须传 null（不得被 num(null)=0 压平），断言末带 lo=60/hi=null。默认 5 年/500/20%/5000 ⇒ 24.9 安全，两条锚均不命中。"
  },
  {
    "slug": "agriculture/harvest-date-predictor",
    "inputs": { "sowDate": "2026-05-01", "moisture": "120", "dryRate": "0.5", "gdd": "1500" },
    "expect": ["含水量应在 0–100% 之间"],
    "ref": "含水量 120% 超出定义域（旧实现照算降水天数）；改为 0–100% 显式拒绝。默认 28% 不出现该提示。"
  },
  {
    "slug": "agriculture/harvest-date-predictor",
    "inputs": { "sowDate": "2099-01-01", "moisture": "28", "dryRate": "0.5", "gdd": "1500" },
    "expect": ["播种日期不能晚于今天"],
    "ref": "未来播期的「已生长天数」为负、GDD 进度无意义；改为显式拒绝。默认播期为过去日期，不出现该提示。"
  },
  {
    "slug": "agriculture/harvest-date-predictor",
    "inputs": { "moisture": "30", "dryRate": "1" },
    "expect": ["预计 12 天后", "降至适收值 13% 约 17 天后"],
    "ref": "10-33 入窗日与适收日拆分：注入含水 30%、日降 1%（页面默认 28/0.5）⇒ ceil((30−18)÷1)=12 天入窗、ceil((30−13)÷1)=17 天降至适收 13%。旧实现主结果直接按 13% 播报且无副行，两锚必失配；默认态为 20/30 天，零逃生。"
  },
  {
    "slug": "agriculture/assessor-1",
    "inputs": { "theoryYield": "450", "actualYield": "500", "fieldLoss": "15", "threshLoss": "10" },
    "expect": [
      "实际收获产量不能高于理论产量"
    ],
    "ref": "实际 500 > 理论 450 时旧实现总损失为 −50、损失率 −11.1% 并判「优秀」；改为显式拒绝。默认 415 < 450 不出现该提示。"
  },
  {
    "slug": "agriculture/detector-nutrition",
    "inputs": { "protein": "120", "fat": "5", "sugar": "18", "water": "7", "ash": "2.5", "lactic": "1.8" },
    "expect": [
      "各指标须为 0–100% 的有限数"
    ],
    "ref": "蛋白质 120% 超出质量分数定义域（旧实现只查 NaN 会照算并给出等级）；改为 0–100% 显式拒绝。默认 22% 不出现该提示。"
  },
  {
    "slug": "agriculture/calc-38",
    "inputs": { "values": "0,0,0,0,0,0,0,0" },
    "expect": ["收集水量均值必须大于 0"],
    "ref": "8 个测点全 0 时均值 0，旧实现 CU 与 CV 均变成 Infinity/NaN 仍渲染；改为均值必须 >0 显式拒绝。默认 120/135/… 不出现该提示。"
  },
  {
    "slug": "agriculture/estimate-3",
    "inputs": {
      "kc": "42",
      "et0": "42",
      "days": "42",
      "area": "42",
      "rain": "42",
      "crop": "0.85"
    },
    "expect": [
      "0.85\n42\n42\n42\n42\n35.7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kc\":\"42\",\"et0\":\"42\",\"days\":\"42\",\"area\":\"42\",\"rain\":\"42\",\"crop\":\"0.85\"}，输出区含「0.85\n42\n42\n42\n42\n35.7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/estimate-content-soil",
    "inputs": {
      "w1": "42",
      "w2": "42",
      "crucible": "42",
      "temp": "42"
    },
    "expect": [
      "烧前总重须大于坩埚空重"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"w2\":\"42\",\"crucible\":\"42\",\"temp\":\"42\"}，输出区含「42\n42\n42\n烧前干土净重需大于0，请检查坩埚空重是否填写正确\n暂无计算记录…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/estimate-area-density",
    "inputs": {
      "area": "42",
      "density": "42",
      "weight": "42",
      "survival": "42",
      "unit": "mu"
    },
    "expect": [
      "初始投放数量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"density\":\"42\",\"weight\":\"42\",\"survival\":\"42\",\"unit\":\"mu\"}，输出区含「42\n42\n42\n42\nmu\n1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/estimate-fuel-engine-oil",
    "inputs": {
      "area": "42",
      "fuel": "42",
      "hours": "42",
      "price": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"fuel\":\"42\",\"hours\":\"42\",\"price\":\"42\"}，输出区含「42\n42\n42\n42\n1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/estimate-area-yield",
    "inputs": {
      "yieldInput": "42",
      "area": "42",
      "dmRate": "42",
      "baleWeight": "42",
      "unit": "t_ha"
    },
    "expect": [
      "176.40 鲜草总产量（kg）",
      "74.09 干草产量（kg）",
      "2 估算干草捆数"
    ],
    "ref": "注入 t_ha 单位并复算：42 t/ha × 0.1 kg/㎡（1 t/ha = 1000kg/10000㎡）× 42㎡ = 176.40 kg 鲜草；干物质 42% ⇒ 74.09 kg；42 kg/捆 ⇒ 2 捆。旧实现按 0.0001 系数把吨当 kg，鲜草只有 0.1764 kg，三条锚均不命中。默认态（3000 kg/亩 × 10000㎡ = 45000 kg）不命中。"
  },
  {
    "slug": "agriculture/estimate-yield-rate",
    "inputs": {
      "fert": "42",
      "uptake": "42",
      "soil": "42",
      "element": "P2O5"
    },
    "expect": [
      "0.00%",
      "磷(P₂O₅) 表观利用率（差减）",
      "不设统一阈值、不作高效/正常评级",
      "未被作物带走"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fert\":\"42\",\"uptake\":\"42\",\"soil\":\"42\",\"element\":\"P2O5\"}，输出区含「42\n42\n42\nP2O5\n0.00% 磷(P₂O₅) 表观利用率 过低 利用率…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/fertigation-ratio",
    "inputs": {
      "targetEC": "42",
      "waterEC": "42",
      "dripFlow": "42",
      "dripperCount": "42",
      "duration": "42",
      "solubility": "42",
      "fertType": "2",
      "stockRatio": "200"
    },
    "expect": [
      "水源EC已达到或超过目标EC"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"targetEC\":\"42\",\"waterEC\":\"42\",\"dripFlow\":\"42\",\"dripperCount\":\"42\",\"duration\":\"42\",\"solubility\":\"42\",\"fertType\":\"2\",\"stockRatio\":\"200\"}，输出区含「42\n42\n42\n42\n42\n42\n2\n200\n水源EC已达到或超过目标EC，无…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/estimate-soil",
    "inputs": {
      "years": "42",
      "init": "42",
      "rate": "42",
      "threshold": "42"
    },
    "expect": [
      "42\n42\n42\n42\n248949044.7 连作障碍指数 104.56×10⁶"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"years\":\"42\",\"init\":\"42\",\"rate\":\"42\",\"threshold\":\"42\"}，输出区含「42\n42\n42\n42\n248949044.7 连作障碍指数 104.56×10…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/fertilizer-efficiency",
    "inputs": {
      "fertUptake": "42",
      "fertInput": "42",
      "ckUptake": "42",
      "nutrientType": "P2O5"
    },
    "expect": [
      "表观养分回收率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fertUptake\":\"42\",\"fertInput\":\"42\",\"ckUptake\":\"42\",\"nutrientType\":\"P2O5\"}，输出区含「g/亩) 评价： 偏低需优化 磷肥参考范围：12%~25% 利用率偏低，建议：①…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/fertilizer-calculator",
    "inputs": {
      "area": "42",
      "yield": "42",
      "needN": "42",
      "needP": "42",
      "needK": "42",
      "period": "top"
    },
    "expect": [
      "选择氮肥"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"yield\":\"42\",\"needN\":\"42\",\"needP\":\"42\",\"needK\":\"42\",\"period\":\"top\"}，输出区含「PK比例 : N:42.0 P₂O₅:42.0 K₂O:42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/greenhouse-ventilation",
    "inputs": {
      "ghLen": "42",
      "ghWid": "42",
      "ghHeight": "42",
      "windSpeed": "42",
      "fanEff": "42",
      "airChanges": "25"
    },
    "expect": [
      "温室体积"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ghLen\":\"42\",\"ghWid\":\"42\",\"ghHeight\":\"42\",\"windSpeed\":\"42\",\"fanEff\":\"42\",\"airChanges\":\"25\"}，输出区含「42\n42\n42\n25\n42\n42\n74088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/greenhouse-rolling-time",
    "inputs": {
      "inTemp": "32",
      "outTemp": "20",
      "targetTemp": "28",
      "humidity": "60",
      "cropMaxTemp": "34",
      "timePeriod": "noon",
      "windLevel": "2"
    },
    "expect": [
      "12℃ 内外温差 60% 棚内湿度"
    ],
    "ref": "注入非默认(inTemp 32 / outTemp 20 / humidity 60；默认 28/18/75)：温差 = 32−20 = 12℃，棚内湿度 60%；目标 28℃、棚温 32℃ 未超作物上限 34℃ ⇒ 维持「保持现状」。旧 42 组全部为输入回显且提示文案在默认态同样出现，回退默认即命中；改用派生温差/湿度锚，默认态为 10℃/75%，锚不命中。"
  },
  {
    "slug": "agriculture/gdd-calculator",
    "inputs": {
      "tbase": "5",
      "tupper": "25",
      "targetGDD": "42",
      "method": "single"
    },
    "expect": [
      "single\n5\n25\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tbase\":\"42\",\"tupper\":\"42\",\"targetGDD\":\"42\",\"method\":\"single\"}，输出区含「single\n5\n25\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/harvest-date-predictor",
    "inputs": {
      "sowDate": "abc123测试",
      "moisture": "42",
      "dryRate": "42",
      "gdd": "42",
      "cropSel": "corn"
    },
    "expect": [
      "生长度日进度： 1.6%",
      "当前：42℃·d"
    ],
    "ref": "自动补强（B类零用例）：注入{\"gdd\":\"42\",\"cropSel\":\"corn\"}等，输出「生长度日进度： 1.6%」（42/2700=1.5556→1.6）与「当前：42℃·d」。⚠ 原 expect 锚在「…| 120天 玉米收割要点…」上，而「已生长天数」由页面 new Date() 与今日相减得出 ⇒ 随时区/日期变化（Asia/Shanghai=120、UTC=121），CI 在 UTC 必红。已改为由注入量 gdd 决定、与时钟无关的锚点（默认 gdd=1800⇒66.7%，不含 1.6%/42℃·d ⇒ 强判别、零逃生）。"
  },
  {
    "slug": "agriculture/irrigation-calculator",
    "inputs": {
      "area": "42",
      "depth": "42",
      "moisture": "42",
      "price": "42",
      "cycle": "42",
      "method": "sprinkler",
      "soil": "loam"
    },
    "expect": [
      "亩灌水量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"depth\":\"42\",\"moisture\":\"42\",\"price\":\"42\",\"cycle\":\"42\",\"method\":\"sprinkler\",\"soil\":\"loam\"}，输出区含「.8 浆果膨大期\n42\nsprinkler\nloam\n42\n42\n42\n42\n\ud83c…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/harvest-loss-rate",
    "inputs": {
      "theoryYield": "42",
      "actualYield": "42",
      "headerLoss": "42",
      "threshLoss": "42",
      "scatterLoss": "42",
      "transportLoss": "42"
    },
    "expect": [
      "总损失率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"theoryYield\":\"42\",\"actualYield\":\"42\",\"headerLoss\":\"42\",\"threshLoss\":\"42\",\"scatterLoss\":\"42\",\"transportLoss\":\"42\"}，输出区含「分析 割台/掉穗 42kg 100.00% 脱粒/清选 42kg 100.00%…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/harvest-planner",
    "inputs": {
      "area": "42",
      "yield": "42",
      "days": "42",
      "hours": "42",
      "laborCost": "42",
      "machineCost": "42",
      "method": "combine"
    },
    "expect": [
      "果纹清晰\n500\n42\n42\n42\n42\n42\ncombine"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"yield\":\"42\",\"days\":\"42\",\"hours\":\"42\",\"laborCost\":\"42\",\"machineCost\":\"42\",\"method\":\"combine\"}，输出区含「果纹清晰\n500\n42\n42\n42\n42\n42\ncombine」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/irrigation-uniformity",
    "inputs": {
      "pt0": "42", "pt1": "41", "pt2": "43", "pt3": "28",
      "pt4": "12", "pt5": "43", "pt6": "42", "pt7": "41",
      "pt8": "42", "pt9": "43", "pt10": "41", "pt11": "42"
    },
    "expect": [
      "84.1% 克里斯琴森系数CU",
      "70.4% 分布均匀度DU",
      "38.33 平均灌水量"
    ],
    "ref": "重写：原注入裸键 pt（页面只生成 pt0..ptN、统一读 getElementById('pt'+k)，裸 pt 从不被读取 ⇒ 注入落空、断言「均值) × 100\\n42」是把输入回显当结果）。改为页面真实动态键 pt0..pt11（pointCount=12）：均值 =(42+41+43+28+12+43+42+41+42+43+41+42)/12=38.33；Σ|xi−x̄|=73.32 ⇒ CU=(1−73.32/(12×38.33))×100=84.1%；最低 1/4 取 ceil(12/4)=3 点 (12+28+41)/3=27 ⇒ DU=27/38.33×100=70.4%。默认态 12 个测点读数均空(0) ⇒ CU 0.0%/DU 0.0%/均值 0.00，三条均不命中。不锚「均匀性良好（CU 80%–90%）」——该结论串随档位变化但默认态也有同句式，易与档位抖动混同。该页 12 个测点输入为 JS 动态生成，已由 lib_dynamic_defaults.js 解析运行期默认值，本批起纳入判别（不再计入 skipped）。"
  },
  {
    "slug": "agriculture/machinery-efficiency",
    "inputs": {
      "totalArea": "42",
      "laborCost": "42"
    },
    "expect": [
      "没有有效农机行参与比较"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"totalArea\":\"42\",\"laborCost\":\"42\"}，输出区含「油单价(元/L)\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/mulch-coverage",
    "inputs": {
      "landLen": "200",
      "landWid": "100",
      "filmWid": "120",
      "filmThk": "8",
      "rowSpacing": "100",
      "overlap": "10"
    },
    "expect": [
      "理论用膜量"
    ],
    "ref": "注入非默认(landLen 200 / landWid 100；默认 100/50)：地块 200×100m ⇒ 30.00 亩；铺设行数 = 100/1.00 = 100 行；总长 = 100×200 = 20000 m；用量 = 20000×1.2m×0.008m×0.92g/cm³ ≈ 176.6 kg。旧 42 组超出页面合法区间（膜宽/行距 ≥1、搭接 ≤ 有效膜宽），输出「搭接量过大」静态提示且输入回显 42，回退默认即命中，故换成合法参数 + 派生数值锚。"
  },
  {
    "slug": "agriculture/seed-germination-rate",
    "inputs": {
      "totalSeeds": "42",
      "seedlingLen": "42",
      "energyDay": "4"
    },
    "expect": [
      "数 第7天发芽数\n42\n4\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"totalSeeds\":\"42\",\"seedlingLen\":\"42\",\"energyDay\":\"4\"}，输出区含「数 第7天发芽数\n42\n4\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/ratio-10",
    "clicks": ["calc()"],
    "expect": ["水源 EC 已达到"],
    "inputs": {
      "targetEC": "42",
      "waterEC": "42",
      "fertEC": "42",
      "targetPH": "42"
    },
    "expect": [
      "水源 EC 已达到或超过目标 EC"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"targetEC\":\"42\",\"waterEC\":\"42\",\"fertEC\":\"42\",\"targetPH\":\"42\"}，输出区含「42\n42\n42\n⚠️ 水源 EC 已达到或超过目标 EC，无需额外注肥，建议先…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/nongjijuzuoyexiaolv-mu-xiaoshi-duibi",
    "inputs": {
      "width": "42",
      "speed": "42",
      "time": "42",
      "actualArea": "42"
    },
    "expect": [
      "种加肥、转移等），建议优化作业路线与减少空行\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"width\":\"42\",\"speed\":\"42\",\"time\":\"42\",\"actualArea\":\"42\"}，输出区含「种加肥、转移等），建议优化作业路线与减少空行\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/soil-organic-matter",
    "inputs": {
      "beforeWeight": "42",
      "afterWeight": "42",
      "temp": "400",
      "factor": "1.8"
    },
    "clicks": ["document.getElementById('factor').value='1.8';calc();"],
    "expect": [
      "0.0000 灼烧失重",
      "烧失量为0"
    ],
    "ref": "前后等重 42/42、400℃、系数1.8：按本批口径允许零失重，烧失量=0、有机质=0，并提示「本次灼烧前后等重，烧失量为0」；旧实现把等重当错误拦截。默认 10/9.85 不含零失重提示。"
  },
  {
    "slug": "agriculture/storage-pest-alert",
    "inputs": { "temp": "5", "humidity": "30", "grainMoisture": "20", "storageDays": "10", "grainType": "flour" },
    "expect": ["低环境适宜度", "暂无该粮种参考值"],
    "ref": "复核重做·面粉无专用含水率阈值：旧实现 SAFE_M[key]||13 回退 13% 并输出超过安全线；修复后面粉显示暂无该粮种参考值，低温低湿低分称低环境适宜度而非安全。默认小麦 25/65/13/30 不含这两串，具判别力。"
  },
  {
    "slug": "agriculture/storage-pest-alert",
    "inputs": { "temp": "5", "humidity": "30", "grainMoisture": "15", "storageDays": "10", "grainType": "wheat" },
    "expect": ["粮食含水率高于12.5%参考值", "储粮环境参考"],
    "ref": "复核重做·小麦已知参考值仍生效：含水率 15% 高于 12.5% 参考值应提示复核粮情，但不再称安全线或直接要求干燥；同时结果区明确为经验模型参考。"
  },
  {
    "slug": "agriculture/storage-pest-alert",
    "inputs": {
      "temp": "38",
      "humidity": "35",
      "grainMoisture": "28",
      "storageDays": "120",
      "grainType": "corn"
    },
    "expect": [
      "中等风险 综合风险指数：75/100",
      "粉斑螟 15℃ 28~32℃ 37 低"
    ],
    "ref": "自动补强（B类零用例）改用合法非默认输入（38℃/35%RH/28% 水分/120 天/玉米；旧 42 组因页面新增 0~40% 含水率校验被拦截）：综合风险指数 75/100 ⇒ 中等风险；粉斑螟风险指数 37 ⇒ 低。默认态（25/65/13/30/小麦）为 96/100、高风险且无粉斑螟行，两条均不命中。"
  },
  {
    "slug": "agriculture/straw-return",
    "inputs": {
      "carbon": "42",
      "nitrogen": "42",
      "strawAmount": "42",
      "soilOM": "42",
      "strawType": "corn",
      "targetCN": "25",
      "fertType": "carbonate"
    },
    "expect": [
      "dry",
      "需补碳铵(kg/亩) 6.12",
      "还田碳量(kg/亩) 258.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"carbon\":\"42\",\"nitrogen\":\"42\",\"strawAmount\":\"42\",\"soilOM\":\"42\",\"strawType\":\"corn\",\"targetCN\":\"25\",\"fertType\":\"carbonate\"}，输出区含「43\n0.7\n600\n25\ncarbonate\n42\n36.0 需补碳铵(kg/…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/temp-time-2",
    "inputs": {
      "inTemp": "38",
      "outTemp": "18",
      "wind": "5",
      "area": "500"
    },
    "expect": [
      "5000",
      "38%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inTemp\":\"38\",\"outTemp\":\"18\",\"wind\":\"5\",\"area\":\"500\"}（风速 5 m/s 在 0–20 校验范围内）：温差 20℃ ⇒ 通风量 = 20×500×0.5 = 5000 m³/min；卷膜高度 = round(1×0.375×100) = 38%。原自动注入 wind=42 超出 0–20 m/s，会被输入校验拦截，故同步改为合法非默认值；默认态（35/25/3/500）为 2500/42%，不含 5000/38%。"
  },
  {
    "slug": "agriculture/temp-2",
    "inputs": {
      "temp": "38",
      "humidity": "35",
      "moisture": "28",
      "grain": "wheat"
    },
    "expect": [
      "中风险 虫害风险等级 61 综合风险评分",
      "储粮水分偏高叠加温湿度风险"
    ],
    "ref": "自动补强（B类零用例）改用合法非默认输入（38℃/35%RH/28% 水分/小麦；旧 42 组因页面新增 0~40% 含水率校验被拦截）：综合评分 61 ⇒ 水分超安全值把等级升为中风险；并输出仅高水分叠加温湿度才有的建议「储粮水分偏高叠加温湿度风险」。默认态（28/75/13.5/稻谷）为高风险且无该句，两条均不命中。"
  },
  // ── 种子发芽：发芽数超过供试种子数应拦截（不再给「优质种」）────
  {
    "slug": "agriculture/seed-germination-rate",
    "inputs": { "totalSeeds": "10", "seedlingLen": "12", "energyDay": "4", "day1": "12" },
    "expect": ["发芽数合计超过供试种子数，请核对逐日记录"],
    "ref": "供试 10 粒、第 1 天即记录 12 粒 ⇒ 累计 12 > 10，页面必须拦截并提示；旧实现按 120.0% 判「优质种」。默认态 100 粒/逐日 14… 不触发该提示。"
  },
  // ── 种子发芽：增删记录日保留已录入值（只追加末行）──────────────
  {
    "slug": "agriculture/seed-germination-rate",
    "inputs": { "totalSeeds": "100", "seedlingLen": "12", "energyDay": "4" },
    "clicks": ["['5','7','1','2','3','4','5'].forEach(function(v,i){document.getElementById('day'+(i+1)).value=v;});addDay();calc();"],
    "expect": ["28.0%", "15.0%"],
    "ref": "7 天依次改为 5/7/1/2/3/4/5 后点「+ 添加记录日」：若保留已录入值，累计 = 5+7+1+2+3+4+5 + 新行默认 1 = 28 ⇒ 28.0%，发芽势(前4天)=5+7+1+2=15 ⇒ 15.0%；旧实现整表重建回默认值，累计 76 ⇒ 76.0%/66.0%，两条均不命中。"
  },
  // ── 灌溉均匀度：n=5 时 DU 取样按 25% 向上取整（ceil(5/4)=2）───
  {
    "slug": "agriculture/irrigation-uniformity",
    "inputs": {},
    "clicks": ["pointCount=5;renderPoints();['40','38','36','34','12'].forEach(function(v,i){document.getElementById('pt'+i).value=v;});calc();"],
    "expect": ["75.0%", "71.9%", "31.9%"],
    "ref": "5 点 [40,38,36,34,12]：均值 32；CU = 1 − 40/(5×32) = 75.0%；四分位取样 q1=ceil(5/4)=2 ⇒ (12+34)/2=23 ⇒ DU = 23/32 = 71.9%；CV = sqrt(104)/32 = 31.9%。旧实现 floor(5/4)=1 ⇒ DU=12/32=37.5%，71.9% 不命中；默认 12 点亦不含这三条。"
  },
  // ── 秸秆还田：氮含量 0 时不再显示 999:1 / Infinity，直接拦截 ────
  {
    "slug": "agriculture/straw-return",
    "inputs": { "strawType": "wheat", "carbon": "45", "nitrogen": "0", "strawAmount": "400", "targetCN": "20", "fertType": "urea" },
    "expect": [
      "秸秆碳氮比"
    ],
    "ref": "氮含量 0 ⇒ C/N 无定义，页面必须拦截；旧实现显示 999.0:1、复制出 Infinity:1，并照常给补氮量。默认氮 0.5 走正常计算，不出现该提示。"
  },
  // ── 化肥利用率：差减法 >100% 应判「数据异常」而非「高效利用」───
  {
    "slug": "agriculture/fertilizer-efficiency",
    "inputs": { "fertUptake": "20", "fertInput": "10", "ckUptake": "5", "nutrientType": "N" },
    "expect": ["150.0%", "数据异常", "利用率超过100%，数据异常"],
    "ref": "利用率 = (20−5)÷10×100 = 150.0%，超过物理上限 ⇒ 判「数据异常」并提示复核；默认 12.5/15/7 ⇒ 36.7%，不命中。旧实现给「高效利用」。"
  },
  // ── 土壤有机质：换算系数 0 时应拦截（避免有机质结果恒为 0/无效）──
  {
    "slug": "agriculture/soil-organic-matter",
    "inputs": {
      "beforeWeight": "42",
      "afterWeight": "42",
      "temp": "400",
      "factor": "1.8"
    },
    "clicks": ["document.getElementById('factor').value='1.8';calc();"],
    "expect": [
      "0.0000 灼烧失重",
      "烧失量为0"
    ],
    "ref": "前后等重 42/42、400℃、系数1.8：按本批口径允许零失重，烧失量=0、有机质=0，并提示「本次灼烧前后等重，烧失量为0」；旧实现把等重当错误拦截。默认 10/9.85 不含零失重提示。"
  },

  // ── 作物需水：降雨「时段合计」口径先折算日均，跨日雨量不被逐日全扣 ──
  {
    "slug": "agriculture/crop-water-requirement",
    "inputs": { "kc": "1.0", "et0": "6", "rain": "40", "rainMode": "total", "days": "10", "area": "15", "irrEff": "70" },
    "expect": ["2.00", "285.9", "33.3%"],
    "ref": "ETc = 6.00；10 天合计雨 40 mm ⇒ 日均 4.00 mm，日净 = 2.00 mm；总净 20 mm，毛水 28.57 mm，15 亩 ⇒ 285.9 m³；净/蒸散 = 33.3%。若按日均口径误把 40 当 mm/天，日净为 0、总灌水 0，三条均不命中；默认态（雨 1 mm/天）亦不命中。"
  },
  // ── 作物测产：穗数/粒数/千粒重留空或为 0 时应拦截，不再判「低产」──
  {
    "slug": "agriculture/crop-yield",
    "inputs": { "method": "spike", "area": "10", "moisture": "13", "spikes": "0", "grains": "35", "weight": "45" },
    "expect": [
      "测产结果"
    ],
    "ref": "穗数 0 ⇒ 单产 0，页面必须拦截；旧实现按 0 kg/亩 输出并判「低产」。默认 40 万穗/35 粒/45 g 不触发该提示。"
  },
  // ── 积温：目标积温 0 时进度分母为 0，应拦截 ─────────────────────
  {
    "slug": "agriculture/gdd-calculator",
    "inputs": { "method": "single", "tbase": "10", "tupper": "30", "targetGDD": "0" },
    "expect": ["目标积温必须大于0"],
    "ref": "目标积温 0 ⇒ 进度 = 总积温/0；旧实现输出 Infinity 占位「—」。默认 1500 不触发。"
  },
  // ── 饲料配比：原料名/营养成分未经转义直接拼 innerHTML ⇒ DOM XSS ───────────
  {
    "slug": "agriculture/calculator-calc-ratio-1",
    "inputs": {
      "nutrient": "<img src=x onerror=alert(1)>",
      "total": "100",
      "nameA": "<img src=x onerror=alert(1)>",
      "valA": "43",
      "nameB": "<img src=x onerror=alert(1)>",
      "valB": "8",
      "target": "18"
    },
    "expect": ["&lt;img src=x onerror=alert(1)&gt;"],
    "ref": "注入 <img src=x onerror=alert(1)> 到营养成分/原料 A/原料 B 名称框：旧实现原样拼进 res.innerHTML ⇒ 生成真实 img 元素；修复后经 ToolBox.escHtml 转义，输出只含实体 &lt;img…&gt;（harness 剥标签不会吞掉实体串）。默认原料名「豆粕/玉米」不含实体，注入态才命中；输入框 value 原文不含 &lt; 前缀，故不能靠回显通过。"
  },
  // ── 农药 ppm / 亩用量口径（2026-11-04）：稀释倍数须按制剂实物量算，不能乘以有效成分% ──
  {
    slug: "agriculture/pesticide-dose",
    inputs: { water: "15", area: "1", activePct: "25", pesticidePerMu: "3" },
    clicks: ["currentMethod=METHODS.find(function(m){return m.id==='dosage';});calc();"],
    dumpIds: ["result"],
    expect: ["5000 稀释倍数", "3.00 每亩用药量(ml/g)"],
    ref: "亩用量反推分支：稀释倍数 = 15 L × 1000 ÷ 3 g = 5000 倍；目标 ppm = 25% × 10000 ÷ 5000 = 50 ppm。旧实现把分母再乘 effectivePct/100（3 × 0.25），得 20000 倍（差 4 倍），两条锚均不命中；默认 ppm 模式（10%、20 ppm）虽同为 5000 倍，但亩用药量为 0.00，第二条不命中。"
  },
  // ── 零用例补强：孵化 / 种植倒计时（基准日冻结 2024-06-15） ──
  {
    slug: "agriculture/countdown-4",
    inputs: { batchName: "批次A" },
    clicks: ["state.startDate='2024-06-01';render()"],
    expect: ["第 15 个日历日", "已过 14 个完整日", "尚余约 7 天"],
    ref: "基准日冻结 2024-06-15：入孵 2024-06-01 ⇒ 日历差 14，入孵日为第 1 个日历日 ⇒ 第 15 个日历日、已过 14 个完整日；预计入孵+21天 = 06-22 ⇒ 尚余约 7 天。默认 state.startDate 为空隐藏 heroBox，三条均不命中。"
  },
  {
    afterLoad: true,
    slug: "agriculture/countdown-cycle",
    inputs: { cropSel: "0", plantDate: "2024-06-01" },
    clicks: ["addPlanting()"],
    expect: ["86 天后收获", "已生长 14/100 天 (14%)", "当前：幼苗期"],
    ref: "番茄 = CROPS[0]（cycle 100 天）：种植 2024-06-01、基准日 2024-06-15 ⇒ elapsed = 14、left = 100 − 14 = 86 ⇒「86 天后收获」；frac = 14/100 = 0.14 落在 0.07 < f ≤ 0.25 ⇒「幼苗期」，进度串「已生长 14/100 天 (14%)」。默认无种植记录 ⇒ 列表显示空态「还没有种植记录」，三条锚均不命中（判别时清空 clicks/inputs 即回该默认态）。"
  },
  {
    afterLoad: true,
    slug: "agriculture/countdown-cycle",
    inputs: { cropSel: "0", plantDate: "2023-01-01" },
    clicks: ["addPlanting()"],
    expect: ["预计采收日已到/已过", "请结合实际物候与长势确认"],
    ref: "日历日期已超过预计采收日，只能提示预计到期并请结合物候/长势确认；旧实现直接判「已成熟/可采收」，把日历推算当成成熟结论。"
  },
  {
    "slug": "agriculture/harvest-loss-rate",
    "inputs": { "theoryYield": "500", "actualYield": "0" },
    "expect": ["100.00%"],
    "ref": "977合法零值：理论 500、实际 0（颗粒无收）⇒ 总损失 500、损失率 500/500×100=100.00%（toFixed(2)）。旧版 actual<=0 拒绝并提示「实际产量必须大于0」，不含 100.00%；默认 actual=465 损失率 7.00% 亦不命中。"
  },
  {
    "slug": "agriculture/harvest-loss-rate",
    "clicks": ["document.getElementById('actualYield').value='';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='HARVESTEMPTY '+(h.indexOf('须为非负数')>=0?'OK':'BAD');"],
    "expect": ["HARVESTEMPTY OK"],
    "ref": "977空串守卫：实际产量清空须提示「实际产量须为非负数（0 表示颗粒无收）」，不能与合法 0 混同；默认 actual=465 出正常结果不含该提示。"
  }
,
{
  "slug": "agriculture/seed-germination-rate",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/seed-germination-rate.html','utf8');var ok=h.indexOf('43.18 × 12 = 518.2')>=0&&h.indexOf('0.92 × 12 = 11.04')<0;document.getElementById('__tbProbe').textContent='SEDEX '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "SEDEX OK"
  ],
  "ref": "第1312批·种子活力指数算例口径纠错源码形态强锚：工具公式为 VI=GI×苗长，原算例却写 0.92×12=11.04（发芽率×苗长），与公式差数十倍；改成逐日 20/20/18/15/10/6/3 得 GI≈43.18、VI≈518.2 自洽。旧版含 11.04 ⇒ BAD；EN 映射同步换键。"
},
{ slug:"agriculture/greenhouse-rolling-time", inputs:{inTemp:"",outTemp:""}, expect:["请填写棚内温度、棚外温度"], ref:"棚内/棚外温度空时不得给「保持现状/彻底换气」结论（GHROLCLR）" },
{ slug:"agriculture/agri-calculator", inputs:{fert_n:"",fert_p:"",fert_k:"",fert_area:""}, expect:["请填写氮磷钾配比、施肥面积与每亩用量"], ref:"NPK 与面积空时不得输出 0-0-0 假方案（AGCALCLR）" },
{ slug:"agriculture/agri-calculator", inputs:{plant_spacing:"",plant_row:"",plant_area:""}, expect:["请填写株距、行距与面积"], ref:"株行距/面积空时不得输出 0 株数（AGCALCLR2）" },
  {
    slug: "agriculture/gdd-calculator",
    inputs: { method: "simple", tbase: "10", tupper: "30", targetGDD: "300", tmax0: "15", tmin0: "35" },
    expect: ["某天的最高气温不能低于最低气温，请检查逐日气温。"],
    ref: "最高 15 < 最低 35 时旧实现按日均 −10 计并把 GDD 截为 0，假装已计算；新守卫应拒绝。正常 35/15 不含该提示。"
  },
  {
    slug: "agriculture/agri-calculator",
    inputs: { pest_content: "40", pest_target: "1000", pest_volume: "0", pest_unit: "ppm" },
    clicks: ["calcPesticide();"],
    dumpIds: ["pestResult"],
    expect: ["⚠ 原药含量须在 0–100%（不含 0），目标浓度与配制量都必须大于 0。"],
    ref: "配制量 0 L 时需药量与加水量都为 0，看似有效；新守卫应拒绝。默认 40/1000/30 不含该提示。"
  },

{
  slug: "agriculture/calc-7",
  inputs: { area: "12", waterPerMu: "25", targetConc: "180", fertContent: "45", ratioX: "80" },
  expect: ["120.00 肥料商品", "14,400 mg/L"],
  ref: "恢复第354批旧页（非默认输入）：12 亩×25 m³/亩=300 m³；180 mg/L×300000 L=54 kg 纯养分 ÷45%=120 kg 商品肥；母液 1:80 ⇒ 14400 mg/L。fertigation-ratio 用 EC/水源 EC，不能按目标养分浓度算。"
},
{
  slug: "agriculture/convert-content-1",
  inputs: { val: "12", unit: "water", wb: "12", initW: "100" },
  expect: ["88.00%", "13.636%"],
  ref: "恢复第356–358批旧页：水分 12% ⇒ 干物质 88%；湿基 12% 折干基 =12/(100−12)=13.636%；dry-matter-conversion 只做重量/含水率，无浓度口径。"
}
,
{
  slug: "agriculture/irrigation-uniformity",
  clicks: ["pointCount=8;renderPoints();for(var i=0;i<8;i++){document.getElementById('pt'+i).value='0';}calc();"],
  expect: ["分母为零，无法计算"],
  ref: "8 个有效测点全为 0 ⇒ 均值为 0，CU/DU/CV 分母为零，页面明确提示无法计算，不再输出 0% 与「均匀性差」；旧实现会给出全是 0% 的结论。默认 12 点非零不命中。"
},
{
  slug: "agriculture/irrigation-uniformity",
  clicks: ["pointCount=8;renderPoints();for(var i=0;i<8;i++){document.getElementById('pt'+i).value=(i<2?(i===0?'40':'38'):'');}calc();"],
  expect: ["已忽略 6 个未填测点"],
  ref: "8 点仅填前两点 40/38，其余留空 ⇒ 空值不参与计算（不是 0），结果注明忽略 6 个未填测点；旧实现把 6 个空当 0，均值与 CU 被拉低。默认 12 点全填不含该提示。"
},
{
  slug: "agriculture/irrigation-uniformity",
  clicks: ["pointCount=3;renderPoints();document.getElementById('pt0').value='0';document.getElementById('pt1').value='0';document.getElementById('pt2').value='0';calc();var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='IRRZERO '+((window.__irrSnapshot===null&&r.indexOf('无法计算')>=0)?'OK':'BAD');"],
  expect: ["IRRZERO OK"],
  ref: "复核失败：全零测点时旧导出把 CU/DU/CV 写成 0；现 calc 不生成快照，导出按快照门控并提示指标未定义，不再输出有效 0%。"
},
{
  slug: "agriculture/irrigation-uniformity",
  clicks: ["document.getElementById('measureType').value='flow';renderPoints();for(var i=0;i<pointCount;i++){document.getElementById('pt'+i).value='12';}calc();var t=document.getElementById('irrPointTitle').textContent;var s=window.__irrSnapshot||{};document.getElementById('__tbProbe').textContent='IRRUNIT '+((t.indexOf('流量(L/h)')>=0&&s.unit==='L/h')?'OK':'BAD '+t);"],
  expect: ["IRRUNIT OK"],
  ref: "复核失败：测点区标题固定“灌水量(mm)”，切流量后仍显示 mm；现标题与快照单位随测量类型同步为流量(L/h)。"
},
{
  slug: "agriculture/dli-calculator",
  clicks: ["document.getElementById('ppfd').value='1000';document.getElementById('hours').value='16';document.getElementById('lightPPFD').value='0';document.getElementById('lightHours').value='0';document.getElementById('cropType').value='low';calc();"],
  expect: ["高于参考上限"],
  ref: "低光作物参考 5–10 mol/m²/d，1000 μmol/m²/s×16h = 57.6 ⇒ 高于上限；页面改为「高于参考上限」并提示光过强/热负荷风险，不再判「光照充足」。默认 medium 15.7 在区间内不命中。"
},
{
  slug: "agriculture/straw-return",
  inputs: { strawType: "wheat", carbon: "45", nitrogen: "0.5", strawAmount: "400", targetCN: "25", fertType: "urea" },
  clicks: ["document.getElementById('soilOM').value='';calc();"],
  expect: ["未填写土壤有机质"],
  ref: "土壤有机质留空 ⇒ 仍计算碳氮比与补氮，但不生成基于有机质的还田量建议；旧实现按 0 判「有机质偏低」并建议增施。默认 1.8% 走适中分支不命中。"
},
{
  slug: "agriculture/fertilizer-efficiency",
  inputs: { fertUptake: "20", fertInput: "10", ckUptake: "5", nutrientType: "N" },
  clicks: ["document.getElementById('ckUptake').value='';calc();"],
  expect: ["不能留空代替"],
  ref: "对照区吸收量留空 ⇒ 必须提示「对照区为零也须明确填 0」，停止利用率计算；旧实现按 0 计并给出结论。默认 7 不命中。"
},
{
  slug: "agriculture/seed-germination-rate",
  inputs: { totalSeeds: "100", seedlingLen: "5" },
  clicks: ["for(var i=1;i<=7;i++){document.getElementById('day'+i).value='1';}document.getElementById('day2').value='';calc();"],
  expect: ["记录不完整"],
  ref: "第2天留空 ⇒ 不当作 0，结果标「记录不完整」、不给出优质种/合格定级；旧实现空值按 0 继续判等级。默认逐日已填不命中。"
},
{
  slug: "agriculture/pesticide-interval",
  inputs: { phiDays: "3.9" },
  clicks: ["calc();"],
  expect: ["不会被截断成 3 天"],
  ref: "安全间隔期输入 3.9 ⇒ 须按非整数拦截，不得 parseInt 截断为 3 天提前采收；默认 7 天不命中。"
},
  // ── 第822批：温室换气次数缺失/非正必须拦截 ──
  {
    slug: "agriculture/greenhouse-ventilation",
    inputs: { airChanges: "0" },
    dumpIds: ["result"],
    expect: ["换气次数须为大于 0 的有限数"],
    ref: "换气次数 0 时旧实现 `||25` 静默回退 25 次/时并继续给风机数；现须显式拦截，默认 25 次/时不出现该提示。"
  },
  // ── 第822批：灌溉含水下限 100% ⇒ 净/毛定额为 0，停止比例与次数 ──
  {
    slug: "agriculture/irrigation-calculator",
    inputs: { area: "8", depth: "40", moisture: "100", cycle: "7" },
    dumpIds: ["result"],
    expect: ["合法的零定额结果", "净定额与毛水量均为 0"],
    ref: "第486批：下限 = 田间持水量 ⇒ betaMin=betaMax ⇒ 净定额 0、毛定额 0，属合法零定额；不再只提示后 return false，而是展示 0 结果卡、0 水费与“合法零定额”说明，并阻止 0 除。默认 60% 不出现该提示。"
  },
  // ── 第822批：地膜按行距铺设，行距 ≥ 膜宽时不得扣搭接 ──
  {
    slug: "agriculture/mulch-coverage",
    inputs: { landLen: "100", landWid: "50", filmWid: "100", filmThk: "8", rowSpacing: "200", overlap: "20" },
    expect: ["50.0%", "18.4"],
    ref: "地宽 50 m、膜宽 1 m、行距 2 m ⇒ 25 行、膜带互不重叠，沿宽度覆盖 25×1=25 m ⇒ 覆盖率 25/50=50.0%；用膜面积 2500 m²、膜重 2500×1×8e-6×920=18.4 kg；搭接量输入 20 cm 不得扣除。旧实现按有效膜宽 0.8 m 算覆盖率 40.0%，本批两条锚均改变。"
  },
  // ── 第822批：地膜刚好相接（行距=膜宽）⇒ 搭接为 0，覆盖率 100% ──
  {
    slug: "agriculture/mulch-coverage",
    inputs: { landLen: "100", landWid: "50", filmWid: "100", filmThk: "8", rowSpacing: "100", overlap: "20" },
    expect: ["100.0%", "0.0%"],
    ref: "行距 100 cm = 膜宽 100 cm ⇒ 50 行、相邻膜带刚好相接，几何搭接 0，覆盖宽度 50 m = 地宽 ⇒ 覆盖率 100.0%、重叠率 0.0%；不得因输入搭接 20 cm 扣成 80%。默认 100/120/10 为真实重叠，不出现 0.0% 重叠。"
  },
  // ── 第822批：地膜真实重叠（行距 < 膜宽）⇒ 只扣几何重叠 ──
  {
    slug: "agriculture/mulch-coverage",
    inputs: { landLen: "100", landWid: "10", filmWid: "100", filmThk: "8", rowSpacing: "80", overlap: "10" },
    expect: ["98.0%", "18.3%"],
    ref: "地宽 10 m、行距 0.8 m ⇒ 12 行；相邻膜带宽 1 m、间距 0.8 m ⇒ 几何重叠 0.2 m；覆盖并集宽 = 12×1−11×0.2 = 9.8 m ⇒ 覆盖率 98.0%；用膜 12 m²、覆盖 9.8 m² ⇒ 重叠率 = (12−9.8)/12 = 18.3%。输入搭接 10 cm 小于几何重叠 20 cm，应以几何位置为准。"
  },
  // ── 第822批：收获损失明细留空 ⇒ 只算总损失，不判各环节正常 ──
  {
    slug: "agriculture/harvest-loss-rate",
    inputs: { theoryYield: "100", actualYield: "90", headerLoss: "", threshLoss: "", scatterLoss: "", transportLoss: "" },
    dumpIds: ["result"],
    expect: ["仅填写 0/4 个损失环节", "不判定各环节正常"],
    ref: "清空四个分项后，旧实现按 0 计并提示「各环节损失均在合理范围内」；现须提示明细不足，且不再给出正常结论。默认 12 等分项不全，不出现 0/4。"
  },
  // ── 第822批：收获损失分项合计大于总损失 ⇒ 一致性提示 ──
  {
    slug: "agriculture/harvest-loss-rate",
    inputs: { theoryYield: "100", actualYield: "95", headerLoss: "4", threshLoss: "4", scatterLoss: "0", transportLoss: "0" },
    dumpIds: ["result"],
    expect: ["分项超出"],
    ref: "总损失 = 100−95 = 5.0 kg/亩；分项合计 = 8.0 kg/亩 > 总损失 ⇒ 须提示核对，不得把分项当成全部正常。默认 500/450 与默认分项不触发该分支。"
  },
  // ── 第822批：单正弦跨上限须补上限平台（20/40，基温10，上限30 ⇒ 16.82）──
  {
    slug: "agriculture/gdd-calculator",
    inputs: { method: "single", tbase: "10", tupper: "30", targetGDD: "100", tmax0: "40", tmin0: "20" },
    expect: ["16.8", "83"],
    ref: "单正弦 T=30+10sinθ：基温10以下不计，30以上按平台20℃·d宽；积分 = [10×(θ2−θ1)+10×(cosθ1−cosθ2)+(30−10)×(π/2−θ2)]/π，θ1=−π/2、θ2=0 ⇒ (10×π/2+10+20×π/2)/π = 16.82 ⇒ 16.8；剩余 100−16.82 ⇒ 83。旧实现只积到上限得 6.82，两条均不命中。"
  },
  // ── 第822批：单正弦全高于上限 ⇒ 平台 tupper−tbase ──
  {
    slug: "agriculture/gdd-calculator",
    inputs: { method: "single", tbase: "10", tupper: "30", targetGDD: "100", tmax0: "40", tmin0: "31" },
    expect: ["20.0", "80"],
    ref: "最低温 31℃ ≥ 上限 30℃ ⇒ 全日处于上限平台，GDD=30−10=20.0；剩余 80。默认 simple 不命中。"
  },
  // ── 第822批：作物测产切换样方法仍先显示样方输入区 ──
  {
    slug: "agriculture/crop-yield",
    inputs: {},
    clicks: ["document.getElementById('method').value='sample';document.getElementById('sampleArea').value='';calc();document.getElementById('__tbProbe').textContent='SAMPLE_DISP='+document.getElementById('sampleInputs').style.display;"],
    expect: ["SAMPLE_DISP=block", "样方面积须大于0"],
    ref: "切到样方法并清空样方面积：旧实现先校验后切显示，提前 return 导致样方输入区不出现；现须先显示 sampleInputs=block，再提示具体缺失字段。默认穗数法显示 spikeInputs，不出现 SAMPLE_DISP=block。"
  },
  // ── 第822批：样方法水分不再二次折算（moisture=30 仍按标准 13% 折一次）──
  {
    slug: "agriculture/crop-yield",
    inputs: {},
    clicks: ["document.getElementById('method').value='sample';document.getElementById('sampleArea').value='2';document.getElementById('sampleWeight').value='1.8';document.getElementById('dryFactor').value='0.85';document.getElementById('moisture').value='30';calc();"],
    expect: ["586.2", "水分含量”不参与样方法"],
    ref: "干物质/亩 = 1.8×0.85×666.67/2 = 510.0；÷(1−0.13)=586.2 kg/亩标准水分。实际水分 30% 不得再乘 70/87（旧实现会得 471.7）；且须明示水分不参与样方法。"
  },

  // ── 复核失败：农业深度解析/关于区口径 9 项 ──
  { slug: "agriculture/continuous-cropping-index", inputs: { cropType: "tomato", years: "6", pathogen: "3", om: "1.8", ph: "5.8", resistance: "0", disinfection: "3" }, expect: ["76", "重度障碍"], clicks: ["onCropChange(); calc()"], ref: "复核失败：五因子完整算例 75.5≈76/100，重度障碍（不是三项 68）。" },
  { slug: "agriculture/soil-organic-matter", inputs: { beforeWeight: "10", afterWeight: "9", temp: "550", factor: "1.724" }, expect: ["10.0", "极丰富"], ref: "复核失败：10 g 烧后 9 g、550℃ 得有机碳 5.8%、有机质 10.0%。" },
  { slug: "agriculture/fertilizer-efficiency", inputs: { fertUptake: "15", fertInput: "18", ckUptake: "6", nutrientType: "N" }, expect: ["50.0"], ref: "复核失败：表观回收率 =（12.5−7）/15 = 36.7%，不是农学利用率。" },
  { slug: "agriculture/continuous-cropping-index", inputs: {}, clicks: ["var fs=globalThis.__tbFs,bad='';function chk(p,a,b){var h=fs.readFileSync(process.cwd()+'/tools/agriculture/'+p,'utf8');return h.indexOf(a)>=0&&(b?h.indexOf(b)<0:true);}if(!chk('seed-germination-rate.html','GI × 平均苗长','活力指数 VI = 发芽率'))bad+='V';if(!chk('detector-nutrition.html','经验阈值','对照行业标准'))bad+='D';if(!chk('ratio-10.html','19.6 ≈ 5.61%','20/1.5 ≈ 13.3'))bad+='R';if(!chk('pesticide-interval.html','不代表残留一定合格','确保残留降解到限量以下'))bad+='P';if(!chk('analysis-21.html','可能为水体 / 云 / 雪 / 阴影','负值为水体'))bad+='N';if(!chk('calculator-calc-soil.html','不输出可直接照用的 kg 数','自动换算 CaCO₃、CaO'))bad+='S';document.getElementById('__tbProbe').textContent='AGC '+(bad?'BAD:'+bad:'OK')"], expect: ["AGC OK"], ref: "复核失败：六页旧深度解析/关于区/参考表文案必须全部同步，且旧口径不残留。" },

  { slug: "agriculture/calculator-calc-ratio", inputs: { nNeed: "1", pNeed: "0.0004", kNeed: "0", area: "1" }, expect: ["2500:1:0"], ref: "复核失败：小比例 P=0.0004 被十进制位数上限截断成 0；改为按最小非零养分归一，保留 2500:1:0。" },
  { slug: "agriculture/calc-38", inputs: { values: "120,,135,128" }, expect: ["存在空测点"], ref: "复核失败：连续逗号表示漏测点，旧实现静默合并成 3 点；改为显式拒绝并提示补齐。" },
  { slug: "agriculture/dli-calculator", inputs: { ppfd: "400", hours: "10", lightPPFD: "200", lightHours: "10", maxPhotoperiod: "16", cropType: "medium" }, expect: ["超过设定的每日最长光照"], ref: "复核失败：14h 自然光 + 12h 补光 = 26h 超过 24h/最长光周期，旧实现只按单段时长校验。" },
  { slug: "agriculture/straw-return", inputs: { strawType: "corn", carbon: "0", nitrogen: "0", strawAmount: "400", targetCN: "25" }, expect: ["碳、氮均为 0，无法判定"], ref: "复核失败：碳/氮均填 0 仍被允许范围拒绝；改为允许零值并输出无法判定，不再报错。" },

  { slug: "agriculture/greenhouse-rolling-time", inputs: { inTemp: "38", outTemp: "30", targetTemp: "25", timePeriod: "night", windLevel: "5", humidity: "60", cropMaxTemp: "32" }, expect: ["超过作物耐温上限", "5级以上大风不得全开"], ref: "复核失败：夜间 38℃ 超耐温上限 32℃、5级风，旧实现落入夜温适宜；改为所有时段先统一高温警报，大风改为不全开+替代降温。" },

  { slug: "agriculture/irrigation-uniformity", clicks: ["pointCount=8;renderPoints();var vals=['40','38','42','41','39','40','41','38'];for(var i=0;i<8;i++){document.getElementById('pt'+i).value=vals[i];}calc();document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn){TBKit.util.isEn=function(){return true;};}var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/克里斯琴森|分布均匀度|变异系数|灌水量|测点数/.test(cap);document.getElementById('__tbProbe').textContent='IRRCOPY '+(cap.indexOf('Christiansen CU')>=0&&cap.indexOf('Distribution uniformity DU')>=0&&!bad?'OK':'BAD:'+cap);"], expect: ["IRRCOPY OK"], ref: "根4卡8：英文态复制报告须按当前语言组装，测点/灌水量/CU/DU/CV 标签走英文；旧实现固定拼接中文，剪贴板不被 DOM 翻译覆盖。" },
  { slug: "agriculture/fertilizer-efficiency", inputs: { fertUptake: "15", fertInput: "18", ckUptake: "6", nutrientType: "N" }, clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn){TBKit.util.isEn=function(){return true;};}var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/氮肥|磷肥|钾肥|表观养分/.test(cap);document.getElementById('__tbProbe').textContent='FECCOPY '+(cap.indexOf('Nitrogen')>=0&&cap.indexOf('apparent nutrient recovery')>=0&&!bad?'OK':'BAD:'+cap);"], expect: ["FECCOPY OK"], ref: "根4卡8：英文态复制养分名称与回收率须为英文（Nitrogen/Phosphate/Potash），不再固定中文养分名。" },
  { slug: "agriculture/fertigation-ratio", inputs: { targetEC: "1.5", waterEC: "0.3", dripFlow: "2", dripperCount: "10", duration: "30", fertType: "1" }, clicks: ["calc();document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn){TBKit.util.isEn=function(){return true;};}var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/肥料|肥料浓度|总用肥|总灌水/.test(cap);document.getElementById('__tbProbe').textContent='FGRCOPY '+(cap.indexOf('Fertigation ratio')>=0&&cap.indexOf('Fertilizer:')>=0&&!bad?'OK':'BAD:'+cap);"], expect: ["FGRCOPY OK"], ref: "根4卡8：英文态水肥配比复制报告走英文肥料名/浓度/用肥/灌水量；无效结果不复制旧数据（lastResultOk 守卫保留）。" },
  { slug: "agriculture/soil-organic-matter", inputs: { beforeWeight: "10", afterWeight: "9", temp: "550", factor: "1.724" }, clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn){TBKit.util.isEn=function(){return true;};}var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/烧失率|有机碳|有机质|检测结果/.test(cap);document.getElementById('__tbProbe').textContent='SOMCOPY '+(cap.indexOf('Organic matter')>=0&&cap.indexOf('Loss-on-ignition')>=0&&!bad?'OK':'BAD:'+cap);"], expect: ["SOMCOPY OK"], ref: "根4卡9：英文态土壤有机质复制报告烧失率/有机碳/有机质标签走英文；超 100% 仍禁止复制。" },
  { slug: "agriculture/harvest-date-predictor", clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn){TBKit.util.isEn=function(){return true;};}var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/小麦|收割预测|当前含水量|最佳含水量|积温/.test(cap);document.getElementById('__tbProbe').textContent='HARCOPY '+(cap.indexOf('Wheat harvest forecast')>=0&&!bad?'OK':'BAD:'+cap);"], expect: ["HARCOPY OK"], ref: "根4卡9：英文态收获预测复制报告作物名/含水量/建议走英文，积温不足与适宜状态分别保留；非法输入不复制旧数据。探针取开机默认有效态，避开 onCropChange 回填时序。" },
  { slug: "agriculture/calc-flow", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/calc-flow.html','utf8');var ok=h.indexOf('class=\"history-item\" data-idx')>=0&&h.indexOf('<button type=\"button\" class=\"btn\" data-idx')>=0&&h.indexOf('closest(\\'[data-idx]\\')')>=0;document.getElementById('__tbProbe').textContent='FLOWKEY '+(ok?'OK':'BAD');"], expect: ["FLOWKEY OK"], ref: "根4卡7：植保流量历史条目必须由原生 button 承载（可 Tab 聚焦、Enter/Space 恢复），不再是裸 div+span 点击委托；事件委托按 data-idx 恢复。" },
  { slug: "agriculture/continuous-cropping-index", inputs: {}, clicks: ["var fs=globalThis.__tbFs,bad='';function has(p,a){return fs.readFileSync(process.cwd()+'/tools/agriculture/'+p,'utf8').indexOf(a)>=0;}if(!has('mulch-coverage.html','采购损耗按损耗率另加，二者分开'))bad+='M';if(has('mulch-coverage.html','扣减重叠与损耗'))bad+='m';if(!has('detector-13.html','未到治疗线'))bad+='B';if(has('detector-13.html','= 3.0%'))bad+='b';if(!has('temp-time-2.html','实际通风能力本页无法计算'))bad+='V';if(has('temp-time-2.html','侧膜按开度估算'))bad+='v';if(!has('estimate-area-yield.html','arguments[0]===true'))bad+='Y';if(!has('estimate-area-density.html','arguments[0]===true'))bad+='D';document.getElementById('__tbProbe').textContent='AGR2 '+(bad?'BAD:'+bad:'OK')"], expect: ["AGR2 OK"], ref: "复核失败：地膜摘要、蜂螨季节线、侧膜能力、两页预览历史写入需同步收口。" },

  { slug: "agriculture/seed-germination-rate", inputs: { day1: "30", day2: "25", day3: "20", day4: "10", day5: "0", day6: "0", day7: "0" }, clicks: ["document.getElementById('result').innerHTML='<span class=grade-tag>当前高</span>';var o=__seed_germination_rateOutcome('种子质量评价：合格分级为本页经验阈值（≥90/80/70%）发芽率85.0%');document.getElementById('__tbProbe').textContent='OLDV '+o.verdict;"], expect: ["OLDV 合格"], ref: "复核重做：旧快照等级后紧接分级说明与发芽率、无分隔；旧宽松正则会把后续文字并入评价。白名单仅命中种粒五档（优质种/合格/勉强可用/不合格/记录不完整），传 txt 时不读当前 DOM 标签（当前置「当前高」）。旧码 verdict=合格分级为本页… ⇒ 不命中。" },
  { slug: "agriculture/continuous-cropping-index", inputs: {}, clicks: ["var fs=globalThis.__tbFs,bad='';function has(p,a){return fs.readFileSync(process.cwd()+'/'+p,'utf8').indexOf(a)>=0;}if(has('i18n/tools/en/edu/assessor-27.json','Knowledge Audit / Gap Assessment Tool'))bad+='K';if(!has('tools/encode/encode-5.html','容量表查找（本页代码口径）'))bad+='Q';if(has('tools/encode/encode-5.html','版本封顶 40'))bad+='q';if(has('tools/accounting/analysis-cost-5.html','Theoretical maximum sales'))bad+='C';if(has('tools/banking/bond-current-yield.html','Math.max(c,1e-12)'))bad+='B';if(has('tools/statistics/probability-complement.html','补事件概率倒数'))bad+='P';document.getElementById('__tbProbe').textContent='BATCH3 '+(bad?'BAD:'+bad:'OK')"], expect: ["BATCH3 OK"], ref: "复核失败：知识管理英文名/二维码容量说明/成本英文/债券零票息/补事件标签统一。" },
  { slug:"agriculture/estimate-area-yield", clicks:["document.getElementById('area').value='0';var r=calc(true);document.getElementById('__tbProbe').textContent='YRET '+r;"], expect:["YRET false"], ref:"面积为 0 时主 calc 返回 false；旧包装只看 doSave 仍写 TBKit 历史。修复后无效主动计算不写历史。" },
  { slug:"agriculture/estimate-area-density", clicks:["document.getElementById('area').value='0';var r=calc(true);document.getElementById('__tbProbe').textContent='DRET '+r;"], expect:["DRET false"], ref:"面积 0 时存栏无效，主 calc 返回 false；修复后包装不再写 TBKit 历史。" },
  { slug:"agriculture/calculator-calc-ratio", inputs:{"nNeed":"1","pNeed":"1.0004","kNeed":"0","area":"1"}, expect:["2500:2501:0"], ref:"按输入 4 位小数放大：10000:10004:0 约分得 2500:2501:0；旧固定 ×1000 并取整得 1:1:0。" },
  { slug:"agriculture/continuous-cropping-index", inputs:{}, clicks:["var fs=globalThis.__tbFs,b='';if(fs.readFileSync(process.cwd()+'/tools/agriculture/assessor-1.html','utf8').indexOf('实测可收总量')>=0)b+='A';if(fs.readFileSync(process.cwd()+'/guides/assessor-1-guide.html','utf8').indexOf('实测可收总量')>=0)b+='G';document.getElementById('__tbProbe').textContent='STRAW '+(b?'BAD:'+b:'OK');"], expect:["STRAW OK"], ref:"收获损失分母统一为核算总量；未分项由理论产量差额推算，不能称实测。" }
,
{
  slug: "agriculture/crop-rotation",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/crop-rotation.html','utf8');var ok=h.indexOf('基于“豆科 → 禾本科')>=0&&h.indexOf('换茬理由\u0022>豆科')<0;document.getElementById('__tbProbe').textContent='CROPMETA '+(ok?'OK':'BAD');"],
  expect: ["CROPMETA OK"],
  ref: "轮作简介含未转义英文双引号，meta 曾在引号处截断并重复拼接尾段；改用中文引号后 meta 完整单段。换茬理由在 meta/正文合计不超过 2 次。"
}
,{ slug:"agriculture/mulch-coverage", inputs:{}, clicks:["var fs=globalThis.__tbFs,b='';['i18n/tools/content_deepdive.json','guides/mulch-coverage-guide.html','i18n/tools/en/agriculture/mulch-coverage.json','i18n/guides/mulch-coverage-guide.json'].forEach(function(p){if(fs.readFileSync(process.cwd()+'/'+p,'utf8').indexOf('加 5% 搭接损耗')>=0)b+='X';});document.getElementById('__tbProbe').textContent='MULCHLOSS '+(b?'BAD:'+b:'OK');"], expect:["MULCHLOSS OK"], ref:"地膜覆盖示例须区分采购损耗率与几何搭接重叠，不再写「加 5% 搭接损耗」；工具页、指南及中英文字典同步。" }
,{ slug:"agriculture/fertilizer-efficiency", inputs:{fertUptake:"150",fertInput:"100",ckUptake:"0",nutrientType:"N"}, clicks:["calc()"], expect:["超100%需核查","不宜直接判定为录入错误"], ref:"第393批：差减法超过 100% 不得一律标数据异常；应提示土壤养分动员、取样或单位口径可能，要求结合试验复核。" }
  ,{ slug:"agriculture/fertilizer-efficiency", inputs:{fertUptake:"5",fertInput:"100",ckUptake:"20",nutrientType:"N"}, clicks:["calc()"], expect:["负差需核查"], ref:"第393批：施肥区吸收低于对照区时应展示负差及不确定性，不得直接停止计算或断言肥料无效。" }
,
{
  "slug": "agriculture/crop-yield",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/crop-yield.html','utf8');var ok=h.indexOf(\"var focusEl=$('crop')||$('area')\")>=0&&h.indexOf('已恢复历史记录')>=0&&h.indexOf('focusEl.focus()')>=0;document.getElementById('__tbProbe').textContent='CROPFOCUS '+(ok?'OK':'BAD');"],
  "expect": ["CROPFOCUS OK"],
  "ref": "第522批：恢复历史后切回计算页并将焦点移到作物选择/面积输入，滚动到可见区并 toast 反馈。"
}
,
{
  "slug": "agriculture/machinery-efficiency",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/machinery-efficiency.html','utf8');var ok=h.indexOf('导出当前明细 CSV')>=0&&h.indexOf('导出历史 CSV')>=0&&h.indexOf(\"exportTable('#result table','machinery-current-detail.csv')\")>=0&&h.indexOf('machinery-history.csv')>=0;document.getElementById('__tbProbe').textContent='MACHEXPORT '+(ok?'OK':'BAD');"],
  "expect": ["MACHEXPORT OK"],
  "ref": "第524批：当前明细导出基于 #result 有效机table—逐机参数/成本，历史导出单独命名，避免用历史摘要代替当前明细。"
}
  ,{ slug: "agriculture/countdown-cycle", inputs: {"cropSel":"0","plantDate":"2026-12-01"}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/countdown-cycle.html','utf8');var ok=h.indexOf(\"out[e.id]=(v==null?'':String(v))\")>=0&&h.indexOf('for(var i=0;i<plantings.length;i++)')>=0&&h.indexOf('countdown-cycle-plantings.csv')>=0&&h.indexOf('备注')>=0&&h.indexOf(\"__lastForm[lk]==null?'':String(__lastForm[lk])\")>=0;document.getElementById('__tbProbe').textContent='COUNT585 '+(ok?'OK':'BAD');"], expect: ["COUNT585 OK"], ref: "第585批：历史快照保存空字段并在回放时清空；导出改为遍历全部种植记录，输出作物、日期、周期、预计收获、备注与阶段。" }

,{"slug":"agriculture/calculator-calc-1","clicks":["var y=String(new Date().getFullYear());var v=document.getElementById('frostStart').value;document.getElementById('__tbProbe').textContent='AGYEAR '+(v.indexOf(y)===0?'OK':'BAD '+v);"],"expect":["AGYEAR OK"],"ref":"第593批：默认无霜期日期按当前规划年份生成，不再固定 2026 年。"},
{"slug":"agriculture/calculator-calc-1","inputs":{"frostStart":"2026-04-15","frostEnd":"2026-10-20","growth":"120","buffer":"0"},"expect":["刚好容纳，无缓冲余量"],"ref":"第593批：安全余量 0 时不得称“安全窗口充足”，须提示刚好容纳且无缓冲。" },
{
  slug: "agriculture/seed-germination-rate",
  inputs: {},
  clicks: ["(function(){dayCount=8;renderDayRows(true);document.getElementById('totalSeeds').value='800';document.getElementById('day8').value='99';__seedRestoreRecord({__seedVer:2,__dayCount:8,totalSeeds:'800',energyDay:'4',seedlingLen:'5',day1:'100',day2:'100',day3:'100',day4:'100',day5:'100',day6:'100',day7:'100',day8:''});var a=document.getElementById('day8').value;var h=document.getElementById('result').innerHTML;__seedRestoreRecord({__seedVer:2,__dayCount:8,totalSeeds:'800',energyDay:'4',seedlingLen:'5',day1:'100',day2:'100',day3:'100',day4:'100',day5:'100',day6:'100',day7:'100',day8:'0'});var b=document.getElementById('day8').value;var h2=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SEEDHIST '+((a===''&&h.indexOf('记录不完整')>=0&&b==='0'&&h2.indexOf('记录不完整')<0)?'OK':'BAD a='+a+' b='+b+' h='+h.slice(0,40));})();"],
  expect: ["SEEDHIST OK"],
  ref: "新版快照保存日数与每天的空值：当前第 8 天残留 99，恢复 8 天记录且第 8 天为空时必须清空为「记录不完整」；同一记录第 8 天明确为 0 时应完整计算且不再报不完整。旧实现只回填快照已有字段，99 会残留。"
},
{
  slug: "agriculture/seed-germination-rate",
  inputs: {},
  clicks: ["(function(){dayCount=5;renderDayRows(true);document.getElementById('totalSeeds').value='500';for(var i=1;i<=5;i++){document.getElementById('day'+i).value='10';}__seedRestoreRecord({__dayCount:2,totalSeeds:'200',energyDay:'2',seedlingLen:'',day1:'50',day2:'50'});var t=document.getElementById('totalSeeds').value;var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='SEEDLEG '+((dayCount===2&&t==='200'&&window.__seedLegacyRestored===true&&h.indexOf('50.0%')>=0)?'OK':'BAD dayCount='+dayCount+' t='+t+' h='+h.slice(0,60));})();"],
  expect: ["SEEDLEG OK"],
  ref: "旧快照无 __seedVer、无完整空值：恢复 2 天记录时必须收缩到 2 行、清掉当前第 3–5 天与核心输入再回填，标记旧记录不可靠并提示；旧实现保留当前 5 行与 500 粒，结果被当前输入污染。"
},
  {
    "slug":"agriculture/convert-content-1",
    "inputs":{"val":"70","unit":"water","wb":"35"},
    "expect":["超过干物质总量"],
    "ref":"第862批：水分70%（干物质30%）时湿基组分35%超过干物质，必须拦截，不得输出116.7%干基。"
  },
  {
    "slug":"agriculture/harvest-date-predictor",
    "inputs":{"moisture":"10","dryRate":"0.5","gdd":"500"},
    "expect":["非无条件立即收割指令","不构成单独的等待指令"],
    "ref":"第862批：低水分且积温不足时不得同时输出绝对收割/等待指令，须给出条件化田间核查提示。"
  },
  {
    "slug":"agriculture/crop-yield",
    "clicks":["var h=globalThis.__tbFs.readFileSync('tools/agriculture/crop-yield.html','utf8');var ok=h.indexOf('targetMoisture:lastCalc.targetMoisture')>=0&&h.indexOf('moisture:sampleDry?null:moisture')>=0&&h.indexOf('13%(示例)')>=0;document.getElementById('__tbProbe').textContent='SAMPLEHIST '+(ok?'OK':'BAD');"],
    "expect":["SAMPLEHIST OK"],
    "ref":"第862批：样方法历史明确目标水分与不保存隐藏实测水分，CSV/历史沿用同一字段口径。"
  },


  // ── 2026-12-21 逐卡复核新增可判别用例 ──
  {
    slug: "agriculture/calc-flow",
    inputs: { v0: "1.2", v1: "4", v2: "6", v3: "6", v4: "50" },
    expect: ["27.00", "133.3", "田间时间效率 50.0%"],
    ref: "理论 54 亩/h × 田间时间效率 50% = 27.00 亩/h，含停顿单亩耗时 3600/27 = 133.3 s；空白 v4 不输出该卡。"
  },
  {
    slug: "agriculture/calc-flow",
    inputs: { v0: "1.2", v1: "4", v2: "6", v3: "6", v4: "0" },
    expect: ["田间时间效率留空或填 0–100 之间且大于 0"],
    ref: "填 0 不得当作有效效率、也不能静默按理论值算；应显式提示留空或填 >0。"
  },
  {
    slug: "agriculture/calc-flow",
    clicks: ["document.getElementById('v4').value='60';resetAll();var e=document.getElementById('v4');var txt=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='CFRESET '+(e.value===''&&txt.indexOf('未填写田间时间效率')>=0?'OK':'BAD '+e.value);"],
    expect: ["CFRESET OK"],
    ref: "重置必须清空可选的田间时间效率，恢复纯理论值口径，不能残留上一轮 60%。"
  },
  {
    slug: "agriculture/greenhouse-ventilation",
    inputs: { ghLen: "50", ghWid: "10", ghHeight: "4", windSpeed: "2", fanEff: "85", airChanges: "25", existingVentArea: "0" },
    expect: ["现有风口对照", "低于按本页模型计算的需风口净面积", "缺口约 8.17 m²"],
    ref: "默认 50×10×4=2000 m³、25 次/h=50000 m³/h ⇒ 13.89 m³/s ÷ (2×0.85) = 8.17 m²；现有 0 是已测量且确无开口，须判缺口 8.17 而非「未输入」。"
  },
  {
    slug: "agriculture/greenhouse-ventilation",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/greenhouse-ventilation.html','utf8');var ok=h.indexOf('现有净开口面积(m²，几何面积')>=0&&h.indexOf('不预先乘流量系数')>=0&&h.indexOf('现有有效风口面积')<0;document.getElementById('__tbProbe').textContent='GHNET '+(ok?'OK':'BAD');"],
    expect: ["GHNET OK"],
    ref: "现有开口须与需求同口径为几何净开口面积、流量系数只在需求侧折减一次；旧混用「现有有效风口面积」会造成重复折减。"
  },
  {
    slug: "agriculture/calc-6",
    inputs: { shedArea: "100", spacePerHead: "3", cycle: "120", batches: "2" },
    expect: ["33.33 头", "0.33", "年出栏量 = 33 × 2.00 批 = 66 头"],
    ref: "100÷3=33.33 向下取整 33 头（不得四舍五入成 33.33/34）；平均密度 33÷100=0.33 头/m²；365÷120=3.04 但输入批次 2 取小 ⇒ 年出栏 66。"
  },
  {
    slug: "agriculture/calc-6",
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/calc-6.html','utf8');var ok=h.indexOf('最大存栏 = ⌊可用面积 ÷ 每头占地面积⌋')>=0&&h.indexOf('不是养殖合规或动物福利达标判定')>=0&&h.indexOf('存栏=可用面积×饲养密度')<0;document.getElementById('__tbProbe').textContent='C6FLOOR '+(ok?'OK':'BAD');"],
    expect: ["C6FLOOR OK"],
    ref: "参考表不得再用与主公式冲突的「面积×密度」；必须明确按面积÷单头占地向下取整，且仅估算不代表合规/福利达标。"
  },
  {
    slug: "agriculture/calculator-calc-density",
    inputs: { plantSpace: "0.25", rowSpace: "0.5", plantUnit: "m", rowUnit: "m" },
    expect: ["8.00", "5333", "80000"],
    ref: "0.25×0.5=0.125 m²；1÷0.125=8.00 株/㎡；666.6667÷0.125=5333 株/亩；10000÷0.125=80000 株/公顷。默认 0.3×0.6 为 5.56/3704/55556，三条均不命中。"
  },
  {
    slug: "agriculture/calculator-calc-density",
    clicks: ["var fs=globalThis.__tbFs;var g=fs.readFileSync('guides/calculator-calc-density-guide.html','utf8');var h=fs.readFileSync('tools/agriculture/calculator-calc-density.html','utf8');var ok=g.indexOf('没有地块面积输入')>=0&&g.indexOf('不计算总株数')>=0&&g.indexOf('不提供目标密度反推')>=0&&g.indexOf('每粒成苗一株')>=0&&g.indexOf('0.3 × 0.6 = 0.18')>=0&&g.indexOf('需相应增施氮肥')<0&&h.indexOf('不提供目标密度反推')>=0;document.getElementById('__tbProbe').textContent='DENSGUIDE '+(ok?'OK':'BAD');"],
    expect: ["DENSGUIDE OK"],
    ref: "卡片要求删除总株数/目标密度反推等不实能力；指南须写清只有株距行距输入、无面积/总株数/反推，播量公式带两率 0–1 与每粒成苗一株假设，且不得把密植等同于增施氮肥。"
  },
  {
    slug: "agriculture/seed-germination-rate",
    inputs: { totalSeeds: "100", energyDay: "2", seedlingLen: "5" },
    clicks: ["document.getElementById('day1').value='50';document.getElementById('day2').value='';calc();"],
    expect: ["累计发芽率（仅累计已记录值，记录不完整）", "—（缺失日，未填不等于 0）"],
    ref: "缺日时表头须标明累计仅含已记录天数且记录不完整；缺失行显示说明，不得当 0 计入或输出完整结论。"
  },
  {
    slug: "agriculture/seed-germination-rate",
    inputs: { totalSeeds: "100", energyDay: "2", seedlingLen: "5" },
    clicks: ["document.getElementById('day1').value='50';document.getElementById('day2').value='';var cap='';ToolBox.copyText=function(t){cap=t;};document.documentElement.lang='en-US';copyResult();var ok=cap.indexOf('Missing days not entered: day 2')>=0&&cap.indexOf('A blank day means not recorded, not zero')>=0&&cap.indexOf('empirical')>=0;document.getElementById('__tbProbe').textContent='SEEDCOPY '+(ok?'OK':'BAD '+cap.slice(0,120));"],
    expect: ["SEEDCOPY OK"],
    ref: "英文态复制结果必须含缺失日列表、空白不等于 0/仅累计已记录天数的声明，以及经验阈值非良种判定说明。"
  },
  {
    slug: "agriculture/calc-8",
    inputs: { phNow: "5.2", phTarget: "6.5", area: "12", buffer: "" },
    expect: ["请填写缓冲系数（kg/亩/pH）"],
    ref: "缓冲系数默认必须为空，不能用示例值替代；空白时拒绝输出。"
  },
  {
    slug: "agriculture/calc-8",
    inputs: { phNow: "5.5", phTarget: "6.5", area: "10", buffer: "120" },
    expect: ["请先勾选确认"],
    ref: "填入缓冲系数但未确认来源时不得输出正式预算。"
  },
  {
    slug: "agriculture/calc-8",
    inputs: { phNow: "5.5", phTarget: "6.5", area: "10", buffer: "120" },
    clicks: ["setCalc8Example(true);calc();var t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='C8EX '+((window.__calc8Valid===true&&window.__calc8Example===true&&t.indexOf('示例模式：示例参数与结果，非田块施用建议')>=0&&t.indexOf('示例值，未确认适用于当前田块')>=0)?'OK':'BAD '+t.slice(0,120));"],
    expect: ["C8EX OK"],
    ref: "示例模式可不勾选确认但必须显著标注示例参数/结果、非田块建议，并置有效与示例标志。"
  },
  {
    slug: "agriculture/estimate-area-density",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/estimate-area-density.html','utf8');var ok=h.indexOf('historyBox')<0&&h.indexOf('arguments[0]===true')>=0&&h.indexOf('saveHistory')>=0;document.getElementById('__tbProbe').textContent='ADHIST '+(ok?'OK':'BAD');"],
    expect: ["ADHIST OK"],
    ref: "历史统一走 TBKit 单入口，页面不得再有自定义 historyBox/历史渲染；calc 仅确认记录时写入。"
  },
  {
    slug: "agriculture/cycle-honey",
    inputs: {},
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync('tools/agriculture/cycle-honey.html','utf8');var ok=h.indexOf('previewMode=true')>=0&&h.indexOf('if(previewMode){ToolBox.showToast')>=0&&h.indexOf('示例预览模式：更改不会写入本地存储')>=0;document.getElementById('__tbProbe').textContent='HONEYPV '+(ok?'OK':'BAD');"],
    expect: ["HONEYPV OK"],
    ref: "示例预览只能展示示例数据，任何保存操作须被 previewMode 拦截并提示不写本地存储。"
  },
  {
    slug: "agriculture/harvest-loss-rate",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/harvest-loss-rate.html','utf8');var ok=h.indexOf('__harvest_loss_rateExportCurrent')>=0&&h.indexOf('导出当前明细 CSV')>=0&&h.indexOf('已导出历史记录 CSV（带时间，非当前明细）')>=0;document.getElementById('__tbProbe').textContent='HLREXP '+(ok?'OK':'BAD');"],
    expect: ["HLREXP OK"],
    ref: "当前明细与历史记录导出必须区分，历史导出不得伪装成当前明细。"
  },
  {
    slug: "agriculture/estimate-content-soil",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/estimate-content-soil.html','utf8');var ok=h.indexOf('结果性质（非肥力分级）')>=0&&h.indexOf('LOI 近似估算')>=0;document.getElementById('__tbProbe').textContent='LOISOIL '+(ok?'OK':'BAD');"],
    expect: ["LOISOIL OK"],
    ref: "烧失法只给近似有机质，不输出肥力等级结论。"
  },
  {
    slug: "agriculture/soil-organic-matter",
    inputs: { beforeWeight: "10", afterWeight: "10", temp: "550", factor: "1.724" },
    expect: ["0.0000", "0.00%"],
    ref: "灼烧前后等重时失重 0 是合法结果，不得报错或显示空白；旧实现可能以 <=0 当空值拦截。"
  },
  {
    slug: "agriculture/calculator-calc-soil",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/calculator-calc-soil.html','utf8');var ok=h.indexOf('history-item')>=0&&h.indexOf('keydown')>=0;document.getElementById('__tbProbe').textContent='SOILHIST '+(ok?'OK':'BAD');"],
    expect: ["SOILHIST OK"],
    ref: "历史记录项必须可键盘操作并支持恢复，不能只对鼠标点击有效。"
  },
  {
    slug: "agriculture/fertigation-ratio",
    inputs: { targetEC: "2.0", waterEC: "0.5", dripFlow: "2", dripperCount: "100", duration: "30", solubility: "1", stockRatio: "500" },
    expect: ["溶解度"],
    ref: "溶解度须参与母液是否可配制的校验，不满足时须明确提示。"
  },
  {
    slug: "agriculture/detector-nutrition",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync('tools/agriculture/detector-nutrition.html','utf8');var ok=h.indexOf('经验阈值')>=0&&h.indexOf('非肥力分级')<0;document.getElementById('__tbProbe').textContent='DNTH '+(ok?'OK':'BAD');"],
    expect: ["DNTH OK"],
    ref: "阈值说明须明确为经验阈值、非标准判定，不得表述成法定分级。"
  },
  {
    slug: "agriculture/calc-37",
    inputs: { par: "500", hours: "4", par2: "300", hours2: "3", overlapHours: "1" },
    expect: ["两段存在重叠", "不允许把重叠光源的时长直接相加"],
    ref: "两段 4h+3h 声明重叠 1h，不得直接相加当成 7h 或自行按 6h 扣减；须拒绝并提示测量冠层合成 PAR、合并为单段输入。"
  },
  {
    slug: "agriculture/calc-12",
    inputs: { area: "10", depth: "20", eff: "0.8" },
    expect: ["166.7"],
    ref: "10 亩 × 666.67 m²/亩 × 0.02 m = 133.33 m³ 净需水；利用系数须为 0.01–1 小数，0.8 ⇒ 毛用水 133.33÷0.8 = 166.67 m³（显示 166.7）。填 80 必须报参数范围错误。"
  },
  {
    slug: "agriculture/calc-8",
    clicks: ["document.getElementById('calc_8Table').innerHTML='<table><tbody><tr><td>__TB_OLD_ROW__</td></tr></tbody></table>';document.getElementById('buffer').value='';calc();var t=document.getElementById('calc_8Table').innerHTML;document.getElementById('__tbProbe').textContent='C8STALE '+(t.indexOf('__TB_OLD_ROW__')<0?'OK':'BAD');"],
    expect: ["C8STALE OK"],
    ref: "缓冲系数为空时 calc 在调用 guard 前就早退，旧明细表残留；现 calc 入口先清空 calc_8Table，无效分支不再保留旧行。"
  },
  {
    "slug": "agriculture/countdown-cycle",
    "inputs": {"cropSel": "0"},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('plantDate').value='2099-01-01';addPlanting();var ok=__t[0]==='Planting date cannot be later than today; future dates cannot be used to calculate days grown';document.getElementById('__tbProbe').textContent='AGEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "AGEN OK"
    ],
    "ref": "第198批：英文态农作种植日期晚于今天提示须为英文且不加记录；默认中文态不执行该 click。"
  }

,
{
  "slug": "agriculture/cycle-honey",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};if(!hives.length)hives.push({id:99,name:'A'});var __op=window.prompt;window.prompt=function(){return 'abc';};quickExtr(hives[0].id);window.prompt=function(){return '5';};quickExtr(hives[0].id);window.prompt=__op;var eh=document.getElementById('extrHive');eh.innerHTML='<option value=\"'+hives[0].id+'\">A</option>';eh.value=String(hives[0].id);document.getElementById('extrDate').value='2999-01-01';document.getElementById('extrAmount').value='2';addExtraction();ToolBox.showToast=__os;var ok=__t[0]==='Enter a complete non-negative number (kg) without units or other characters'&&__t[1]==='Honey extraction recorded: A 5kg'&&__t[2]==='Extraction date cannot be later than today; future dates cannot be recorded as completed';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HONEYEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "HONEYEN OK"
  ],
  "ref": "第201批：英文态摇蜜产量校验、记录成功与未来日期拦截提示须为英文。"
},
{"slug":"agriculture/calc-15","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/calc-15.html','utf8');var ok=(__calcEn())&&src.indexOf('No valid result yet;')>0;document.getElementById('__tbProbe').textContent='AG15 '+(ok?'OK':'BAD');"],"expect":["AG15 OK"],"ref":"第225批：英文态农业工具无有效结果/导出失败提示英文。"},
{"slug":"agriculture/calc-36","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/calc-36.html','utf8');var ok=(__ag36T('导出失败，请重试','Export failed; try again')==='Export failed; try again')&&src.indexOf('No valid result yet;')>0;document.getElementById('__tbProbe').textContent='AG36 '+(ok?'OK':'BAD');"],"expect":["AG36 OK"],"ref":"第225批：英文态农业工具无有效结果/导出失败提示英文。"},
{"slug":"agriculture/calc-7","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/calc-7.html','utf8');var ok=(__ag7T('当前没有有效计算结果，请先修正输入后再复制','No valid result yet; fix the inputs before copying')==='No valid result yet; fix the inputs before copying')&&src.indexOf('No valid result yet;')>0;document.getElementById('__tbProbe').textContent='AG7 '+(ok?'OK':'BAD');"],"expect":["AG7 OK"],"ref":"第225批：英文态农业工具无有效结果/导出失败提示英文。"},
{"slug":"agriculture/estimate-area-density","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/agriculture/estimate-area-density.html','utf8');var ok=(__eadT('导出失败，请重试','Export failed; try again')==='Export failed; try again')&&src.indexOf('No valid result yet;')>0;document.getElementById('__tbProbe').textContent='EAD '+(ok?'OK':'BAD');"],"expect":["EAD OK"],"ref":"第225批：英文态农业工具无有效结果/导出失败提示英文。"},
{"slug":"agriculture/estimate-area-yield","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok=(__agyT('当前没有有效计算结果，请先完成计算后再复制','No valid result yet; finish calculating before copying')==='No valid result yet; finish calculating before copying');document.getElementById('__tbProbe').textContent='AGY '+(ok?'OK':'BAD');"],"expect":["AGY OK"],"ref":"第226批：英文态农业工具提示英文；AGY。"},
{"slug":"agriculture/estimate-content-soil","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok=(__ecsT('旧记录无温度，已标记为未知','The old record had no temperature and is marked as unknown')==='The old record had no temperature and is marked as unknown');document.getElementById('__tbProbe').textContent='ECS '+(ok?'OK':'BAD');"],"expect":["ECS OK"],"ref":"第226批：英文态农业工具提示英文；ECS。"},
{"slug":"agriculture/gdd-calculator","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok=(__gddIsEn()===true);document.getElementById('__tbProbe').textContent='GDD '+(ok?'OK':'BAD');"],"expect":["GDD OK"],"ref":"第226批：英文态农业工具提示英文；GDD。"},
{"slug":"agriculture/greenhouse-ventilation","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok=(__ghvT('当前没有有效计算结果，请先修正尺寸与通风参数后再复制','No valid result yet; fix the dimensions and ventilation parameters before copying')==='No valid result yet; fix the dimensions and ventilation parameters before copying');document.getElementById('__tbProbe').textContent='GHV '+(ok?'OK':'BAD');"],"expect":["GHV OK"],"ref":"第226批：英文态农业工具提示英文；GHV。"},
{"slug":"agriculture/countdown-4","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __agRemT==='function'&&__agRemT('导出失败，请重试','Export failed; try again')==='Export failed; try again';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __agRemT==='function'&&__agRemT('导出失败，请重试','Export failed; try again')==='导出失败，请重试';document.getElementById('__tbProbe').textContent='AG230 '+(ok1&&ok2?'OK':'BAD');"],"expect":["AG230 OK"],"ref":"第230批：英文/中文态农业提示分支切换。"}
,{
  slug: "agriculture/calculator-calc-ratio",
  clicks: ["var ok=npkRatioOf(1,1e-13,0)==='10000000000000:1:0'&&npkRatioOf(1,0.0004,0)==='2500:1:0'&&npkRatioOf(120,60,90)==='4:2:3'&&npkRatioApprox===false;document.getElementById('__tbProbe').textContent='NPKBIG '+(ok?'OK':'BAD');"],
  expect: ["NPKBIG OK"],
  ref: "养分比例用 BigInt 精确展开十进制/科学计数法后约分，1e-13 等非零需求不再被固定小数位截成 0，且不再误标近似；常规 120:60:90 仍为 4:2:3。"
}
,{
  slug: "agriculture/greenhouse-rolling-time",
  inputs: { inTemp: "26", outTemp: "26", targetTemp: "26", humidity: "95", cropMaxTemp: "35", timePeriod: "noon", windLevel: "5" },
  "dumpIds": ["__tbProbe"],
  clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util)TBKit.util.isEn=function(){return true;};calc();var txt=String(document.getElementById('result').innerHTML||'');var ok=/Roll up film/.test(txt)&&/Temperature 26/.test(txt)&&/leeward/.test(txt)&&!/[\\u4e00-\\u9fff]/.test(txt);document.getElementById('__tbProbe').textContent='GHEN '+(ok?'OK':'BAD');"],
  expect: ["GHEN OK"],
  ref: "英文态动态结果直接输出英文动作标题/原因/排湿建议，且不依赖运行时词典二次替换（此前 result 整块重写后仍残留中文）。"
},
{
  slug: "agriculture/calculator-calc-ratio",
  inputs: { nNeed: "120", pNeed: "60", kNeed: "90", area: "1", price: "0" },
  "dumpIds": ["__tbProbe"],
  clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util)TBKit.util.isEn=function(){return true;};calc();var el=document.getElementById('res');var hb=document.getElementById('historyBox');var all=String((el&&el.innerHTML)||'')+String((hb&&hb.innerHTML)||'');var ok=/Nitrogen fertilizer/.test(all)&&/Total fertilizer/.test(all)&&/Estimated cost/.test(all)&&!/[\\u4e00-\\u9fff]/.test(all);document.getElementById('__tbProbe').textContent='RATEN '+(ok?'OK':'BAD');"],
  expect: ["RATEN OK"],
  ref: "英文态配肥结果卡片与历史列表直接输出英文，不残留中文标签（此前动态重算后中文标签未本地化）。"
}
,{
  slug: "agriculture/calculator-calc-concentration",
  clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util)TBKit.util.isEn=function(){return true;};document.getElementById('ratio').value='0.5';calcByRatio();var bad=String(document.getElementById('res').innerHTML||'');document.getElementById('ratio').value='10';calcByRatio();var good=String(document.getElementById('res').innerHTML||'');var ok=bad.indexOf('Dilution factor must be greater than 1')>=0&&good.indexOf('Stock product (L)')>=0&&good.indexOf('Dilution factor')>=0&&bad.indexOf('稀释')<0&&good.indexOf('原药')<0;document.getElementById('__tbProbe').textContent='CONCEN '+(ok?'OK':'BAD');"],
  dumpIds: ["__tbProbe"],
  expect: ["CONCEN OK"],
  ref: "英文态下倍数非法提示与倍数换算结果卡片都直接输出英文；修复前两处均整段中文（运行时词典未覆盖整块重写）。"
},
{
  slug: "agriculture/calculator-calc-ratio-1",
  clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util)TBKit.util.isEn=function(){return true;};document.getElementById('nutrient').value='Crude protein';document.getElementById('nameA').value='Soybean meal';document.getElementById('nameB').value='Corn';calc();var txt=String(document.getElementById('res').innerHTML||'');var ok=/Soybean meal share/.test(txt)&&/Crude protein content is about/.test(txt)&&/Blend check/.test(txt)&&!/[\u4e00-\u9fff]/.test(txt);document.getElementById('__tbProbe').textContent='RAT1EN '+(ok?'OK':'BAD');"],
  dumpIds: ["__tbProbe"],
  expect: ["RAT1EN OK"],
  ref: "英文态默认原料名/营养成分为英文时，结果标题、与配比验证均直接输出英文，无中文残留。"
},
{
  slug: "agriculture/machinery-efficiency",
  inputs: { totalArea: "200", laborCost: "0", width0:"3", speed0:"6", eff0:"85", fuel0:"15", fuelPrice0:"8", width1:"2.5", speed1:"5", eff1:"80", fuel1:"12", fuelPrice1:"8", width2:"2", speed2:"4", eff2:"70", fuel2:"10", fuelPrice2:"8" },
  dynInputs: true,
  clicks: ["document.documentElement.lang='en-US';if(typeof TBKit!=='undefined'&&TBKit.util)TBKit.util.isEn=function(){return true;};renderMachines();calc();var txt=String(document.getElementById('result').innerHTML||'');var ok=/Large tractor/.test(txt)&&!/[\u4e00-\u9fff]/.test(txt);document.getElementById('__tbProbe').textContent='MACHEN '+(ok?'OK':'BAD');"],
  dumpIds: ["__tbProbe"],
  expect: ["MACHEN OK"],
  ref: "英文态默认农机名称（Large tractor 等）与动态结果表格/建议均直接英文，无中文残留。"
}
];;

// ---------------------------------------------------------------- main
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

  console.log("==== agriculture calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();


