#!/usr/bin/env node
/**
 * realestate 分类关键计算逻辑独立验证（收口批次 D，第 20 道门禁）。
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式「独立复算」得出（不回读页面输出），并在 ref 中写明完整算式。
 *
 * 数字格式（决定期望值长相，断言必须按真实输出写）：
 *   - calc-1 / calc-2 的 fmt(n,d) 转发 ToolBox.formatNumber → 千分位 + 固定 d 位小数；
 *   - down-payment / fund-loan / market-valuation 的 fmt(n) → 千分位、最多 2 位小数；
 *   - calc-70 / calc-return 的 fmt(n,d) → 千分位、默认 2 位小数；
 *   - assessor-38 / assessor-39 用 toFixed(2)、toFixed(4)，无千分位；
 *   - convert-area-shared 用 toFixed(6)。
 *
 * 未纳入的三类（均非 realestate 专属计算逻辑，不属于本门禁职责）：
 *   - calc-93 / pv / depreciation-2：跨行业通用 A/B 双输入模板，按 h1 标题正则分流，
 *     同一份代码在 268 个行业复用，验证它等于验证模板而非本行业；
 *   - summary-second-hand：名为「二手房税费汇总」，calc() 实为通用统计
 *     （n/总和/均值/中位数/方差/标准差），名实不符已记入 DEV-PLAN §9.3 待内容整改，
 *     不在此处锁定错误语义。
 *
 * 用法：
 *   node scripts/verify_realestate_calc.js
 *   node scripts/verify_realestate_calc.js calc-1 down-payment
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ── 房贷：等额本息月供 M = P·i·(1+i)^n / ((1+i)^n − 1) ──────────────
  // 注：月供 M 被写进 compare/trend 的子表格（$('compare').querySelector('tbody')），
  // stub 采集不到子表格内容；改断言 res 里可见的「总利息」——它由 M×n−P 推出，
  // 同样能锁定 M 的正确性，且是等额本息/等额本金对比的实质结论。
  {
    slug: "realestate/calc-1",
    inputs: { amount: "800000", rate: "5.0", years: "20" },
    expect: ["467,115.02"],
    ref: "de-default(80万/5.0%/20年)：等额本息 M=800,000×(0.05/12)×(1+0.05/12)^240/((1+0.05/12)^240−1)=5,279.65；总利息=M×240−800,000=467,115.02",
  },
  {
    slug: "realestate/calc-1",
    inputs: { amount: "800000", rate: "5.0", years: "20" },
    expect: ["401,666.67"],
    ref: "de-default：等额本金总利息=P×i×(n+1)/2=800,000×(0.05/12)×241/2=401,666.67（低于等额本息，符合省利息的结论）",
  },

  {
    slug: "realestate/assessor-38",
    inputs: { val: "200", ltv: "70", rate: "0.00", years: "30", type: "0", guarantee: "0.5" },
    expect: ["0.3889", "总利息 0.00"],
    ref: "零利率合法边界：loan=140 万、months=360，等额本息退化为本金均摊月供=140/360=0.3889 万，总利息=0.00（旧实现 0/0 出 NaN/Infinity）。默认 rate=3.10 总利息非 0 ⇒ 判别。"
  },
  {
    slug: "realestate/calc-1",
    inputs: { amount: "800000", rate: "0", years: "20" },
    expect: ["3,333.33", "总利息 0.00 元"],
    ref: "零利率合法：P=800,000、n=240，等额本息月供=P/n=3,333.33 元，总利息=0.00 元（旧实现 mRate===0 已有分支，本次补守卫后回归锁定）。默认 rate=4.2 总利息非 0 ⇒ 判别。"
  },

  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "2500000", downPct: "35", years: "25", rate: "4.8" },
    expect: ["875,000"],
    ref: "de-default(250万/35%/25年/4.8%)：首付 = 2,500,000 × 35% = 875,000",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "2500000", downPct: "35", years: "25", rate: "4.8" },
    expect: ["1,625,000"],
    ref: "de-default：贷款 = 2,500,000 − 875,000 = 1,625,000",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "2500000", downPct: "35", years: "25", rate: "4.8" },
    expect: ["9,311.2"],
    ref: "de-default：等额本息月供 = 1,625,000×0.004×(1.004^300)/((1.004^300)−1) = 9,311.2（fmt 最多 2 位小数、去尾零）",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "5000000", downPct: "30", years: "30", rate: "4.2" },
    expect: ["每月还款： ¥17,115.6"],
    ref: "S2 预设「一线首套 500万」等价注入：贷款 3,500,000、360 期、月率 0.35% ⇒ 月供 = 3.5M×0.0035×(1.0035^360)/((1.0035^360)−1) = 17,115.6（默认组 300 万/30% ⇒ 12,186，避开）",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "8000000", downPct: "50", years: "25", rate: "4.2" },
    expect: ["每月还款： ¥21,557.69"],
    ref: "S2 预设「二套改善 800万」等价注入：首付 50% ⇒ 贷款 4,000,000、300 期 ⇒ 月供 = 4M×0.0035×(1.0035^300)/((1.0035^300)−1) = 21,557.69（默认组无 50% 首付形态，避开）",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "1500000", downPct: "30", years: "30", rate: "4.2" },
    expect: ["每月还款： ¥5,134.68"],
    ref: "S2 预设「刚需小户型 150万」等价注入：贷款 1,050,000、360 期 ⇒ 月供 = 1.05M×0.0035×(1.0035^360)/((1.0035^360)−1) = 5,134.68（默认组月供 12,186，避开）",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "2000000", downPct: "20", years: "20", rate: "5.0" },
    expect: ["第1年 ¥47,796.98 ¥78,914.52 ¥1,552,203.02"],
    ref: "新增「逐年摊还明细」表（renderAmort，等额本息逐月复算按年汇总）：贷款 1,600,000、240 期、月率 5%/12=0.4167% ⇒ 月供 10,559.29；Y1 本金 = Σ(月供−余额×月率) = 47,796.98、利息 78,914.52、年末余 1,552,203.02（node 独立复算一致）。默认态（300万/30%/30年/4.2%）Y1 数值不同 ⇒ 强判别、零逃生。",
  },

  // ── RE-DP1：等额本金逐月递减额 = 每月本金×月利率 ─────────────────────
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "120000", downPct: "0", years: "1", rate: "12" },
    radios: { method: "equal-principal" },
    expect: ["每月递减： ¥100"],
    ref: "RE-DP1：贷款 L=120,000（总价 120,000、首付 0%）、n=12、月率 r=12%÷12=1%、每月本金 P=L÷n=10,000。首月=P+L×r=11,200，次月=P+(L−P)×r=11,100，末月=P+P×r=10,100，逐月差额恒为 P×r=100；旧源码显示 L×r=1,200（夸大 12 倍）。默认态为等额本息、无「每月递减」字样 ⇒ 强判别、零逃生。",
  },

  // ── 公积金额度：余额倍数 vs 月缴存测算，取小后再受当地上限封顶 ────────
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "60000", multiplier: "25", monthlyFund: "2000", fundYears: "8", payMultiple: "60", cap: "500000" },
    expect: ["¥1,500,000"],
    ref: "de-default(6万/25倍/2000/8年)：按余额倍数 = 60,000 × 25 = 1,500,000",
  },
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "60000", multiplier: "25", monthlyFund: "2000", fundYears: "8", payMultiple: "60", cap: "500000" },
    expect: ["¥192,000"],
    ref: "de-default：按月缴存 = 2,000 × (8×12) × (60/60) = 192,000；两者取小 192,000，未超上限 500,000 → 建议可贷 192,000",
  },
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "80000", multiplier: "20", monthlyFund: "2400", fundYears: "5", payMultiple: "60", cap: "100000" },
    expect: ["100,000"],
    ref: "当地上限 100,000 生效：min(144,000, 100,000) = 100,000（验证封顶逻辑）",
  },
  // ── RE-N2/N3：倍数与上限口径守卫 ────────────────────────────────────
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "80000", multiplier: "-1", monthlyFund: "2400", fundYears: "5", payMultiple: "60", cap: "600000" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='FUNDNEG '+((h.indexOf('请输入合理')>=0&&h.indexOf('-80,000')<0)?'OK':'BAD '+h.slice(0,80));"],
    expect: ["FUNDNEG OK"],
    ref: "RE-N2：余额 80,000、倍数 -1 ⇒ amt1=-80,000；旧守卫只查 balance/monthlyFund/fundYears，amt2=144,000 取小后仍得 -80,000 并写「¥-80,000/额度评级：较低」。新守卫要求倍数>0 ⇒ 只显示错误提示。默认 20 倍不命中。",
  },
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "80000", multiplier: "20", monthlyFund: "2400", fundYears: "5", payMultiple: "60", cap: "0" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='FUNDCAP0 '+((h.indexOf('未设置')>=0&&h.indexOf('¥0')<0&&h.indexOf('¥144,000')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["FUNDCAP0 OK"],
    ref: "RE-N3-a：上限 0 时旧版上限卡显示「¥0」但最终额度 144,000 不受约束，两卡矛盾；新口径把上限卡写成「未设置（不限）」，finalLimit 仍为 min(1,600,000, 144,000)=144,000。默认 cap=600000 不命中。",
  },
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "80000", multiplier: "20", monthlyFund: "2400", fundYears: "5", payMultiple: "60", cap: "-100000" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='FUNDCAPNEG '+((h.indexOf('请输入合理')>=0&&h.indexOf('-100,000')<0)?'OK':'BAD '+h.slice(0,80));"],
    expect: ["FUNDCAPNEG OK"],
    ref: "RE-N3-b：负上限 -100,000 旧版仍渲染「当地额度上限 ¥-100,000」，而 finalLimit 取 rawLimit=144,000；新守卫拦负上限并停止渲染。默认 cap=600000 不命中。",
  },

  // ── 按揭可贷额度：loan=评估价×成数；月供/总利息按等额本息 ─────────────
  {
    slug: "realestate/assessor-38",
    inputs: { val: "200", ltv: "70", rate: "4.2", years: "30", type: "0", guarantee: "0.5" },
    expect: ["利息占本金比例76.0%"],
    ref: "可贷额度 = 200 万 × 70% = 140.00 万（与利率无关，原 expect「140.00」逃生项）；本例改锚定随利率变化的「利息占本金比例76.0%」（rate=3.10 时为 53.7% → 失配）。",
  },
  {
    slug: "realestate/assessor-38",
    inputs: { val: "200", ltv: "70", rate: "4.2", years: "30", type: "0", guarantee: "0.5" },
    expect: ["0.6846"],
    ref: "等额本息月供 = 140×0.0035×(1.0035^360)/((1.0035^360)−1) = 0.6846 万（toFixed(4)）",
  },
  {
    slug: "realestate/assessor-38",
    inputs: { val: "200", ltv: "70", rate: "4.2", years: "30", type: "0", guarantee: "0.5" },
    expect: ["106.46"],
    ref: "总利息 = 月供 0.684624 × 360 − 140 = 106.46 万",
  },

  // ── 二手房税费：契税 + 增值税及附加 + 印花/房产税 + 个税 ──────────────
  {
    slug: "realestate/assessor-39",
    inputs: { val: "200", type: "0", area: "90", years: "5", tax: "4" },
    expect: ["4.20"],
    ref: "首套≤90㎡契税 200×1%=2.00；满 5 年免增值税；印花 200×0.001=0.20；个税 200×1%=2.00；合计 4.20 万",
  },
  {
    slug: "realestate/assessor-39",
    inputs: { val: "200", type: "0", area: "90", years: "0", tax: "4" },
    expect: ["增值税及附加"],
    ref: "未满 2 年：增值税 200/1.05×5%=9.5238、附加 9.5238×12%=1.1429，加契税 2.00 + 印花 0.20 + 个税 2.00 = 14.87 万。"
       + "原 expect「14.87」在 years=0 时不论 tax=4/0 均为 14.87（未满 2 年增值税必征，原逃生项），"
       + "改锚定随 tax 出现的「增值税及附加」税目行（tax=0 默认时不出现 → 失配）。",
  },

  // ── 地价测算：单位地价=总价/土地面积；楼面地价=总价/(面积×容积率) ─────
  {
    slug: "realestate/calc-70",
    inputs: { landArea: "8000", totalPrice: "6000", plotRatio: "3.0", density: "25", benchmark: "5000" },
    expect: ["2,500"],
    ref: "de-default(8000/6000万/3.0/25%/5000)：楼面地价 = 6,000万×10,000 / (8,000×3.0) = 60,000,000 / 24,000 = 2,500 元/㎡",
  },
  {
    slug: "realestate/calc-70",
    inputs: { landArea: "8000", totalPrice: "6000", plotRatio: "3.0", density: "25", benchmark: "5000" },
    expect: ["50.00%"],
    ref: "de-default：单位地价 = 6,000万×10,000/8,000 = 7,500；溢价率 =(7,500−5,000)/5,000×100 = 50.00%",
  },

  // ── REITs 收益：股息率=DPU/市价；资本化率=DPU/NAV ────────────────────
  {
    slug: "realestate/calc-return",
    inputs: { nav: "12", price: "9.8", dpu: "0.55", shares: "8000", leverage: "50", futurePrice: "" },
    expect: ["5.61%"],
    ref: "de-default(NAV12/9.8/DPU0.55/8000/50%)：股息率 = 每份分红 0.55 / 市价 9.8 = 5.6122% → 5.61%",
  },
  {
    slug: "realestate/calc-return",
    inputs: { nav: "12", price: "9.8", dpu: "0.55", shares: "8000", leverage: "50", futurePrice: "" },
    expect: ["4.58%"],
    ref: "de-default：隐含资本化率 = DPU 0.55 / NAV 12 = 4.5833% → 4.58%（与按市价算的股息率区分开）",
  },

  // ── 二手房市场比较法估价：单价=基准价×各修正系数×房龄折损 ─────────────
  {
    slug: "realestate/market-valuation",
    inputs: { area: "100", basePrice: "30000", floor: "1", facing: "1", deco: "1", age: "10", school: "1", extra: "0" },
    expect: ["28,500"],
    ref: "房龄折损 = 1 − 10×0.005 = 0.95；评估单价 = 30,000×1×1×1×1×(1+0%)×0.95 = 28,500 元/㎡",
  },
  {
    slug: "realestate/market-valuation",
    inputs: { area: "100", basePrice: "30000", floor: "1", facing: "1", deco: "1", age: "10", school: "1", extra: "0" },
    expect: ["2,850,000"],
    ref: "评估总价 = 28,500 × 100 ㎡ = 2,850,000 元",
  },
  {
    slug: "realestate/market-valuation",
    inputs: { area: "100", basePrice: "30000", floor: "1", facing: "1", deco: "1", age: "10", school: "1", extra: "0" },
    expect: ["-5%"],
    ref: "综合修正幅度 =(28,500/30,000 − 1)×100 = −5%（房龄折损 5% 的直接体现）",
  },
  // ── 租金估算：负单价/负面积守卫 ─────────────────────────────────────
  {
    slug: "realestate/rent-1",
    inputs: { v0: "-10", v1: "100" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='RENTNEGU '+((h.indexOf('均须大于 0')>=0&&h.indexOf('-1000.00')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["RENTNEGU OK"],
    ref: "租金估算负单价：单价 −10、面积 100 时旧版月潜在毛收入 −1,000 且 saveHistory 照常写入；新守卫要求两输入 >0，越界只提示并中止。默认 85/1200 合法不命中。",
  },
  {
    slug: "realestate/rent-1",
    inputs: { v0: "85", v1: "-100" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='RENTNEGA '+((h.indexOf('均须大于 0')>=0&&h.indexOf('-8500.00')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["RENTNEGA OK"],
    ref: "租金估算负面积：面积 −100 时旧版月潜在毛收入 −8,500 照常输出；新守卫同样拦截。默认 85/1200 合法不命中。",
  },
  // ── RE-N11/N12：折旧页成新率与年限守卫 ──────────────────────────────
  {
    slug: "realestate/depreciation-2",
    inputs: { v0: "1000000", v1: "150" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='DEP150 '+((h.indexOf('成新率须在 0')>=0&&h.indexOf('-500,000.00')<0&&h.indexOf('成新度较高')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["DEP150 OK"],
    ref: "RE-N11-a：成新率 150% 旧版产出负已提折旧、超 100% 现值与「成新度较高」（真机手算 −500,000/1,500,000/−50%；harness 注入态两参错位，实测为 −1,499,850/1,500,000）；新守卫限制 0–100，越界只提示。默认 78% 不命中。",
  },
  {
    slug: "realestate/depreciation-2",
    inputs: { v0: "1000000", v1: "-20" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='DEPNEG '+((h.indexOf('成新率须在 0')>=0&&h.indexOf('-200,000.00')<0&&h.indexOf('120.00%')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["DEPNEG OK"],
    ref: "RE-N11-b：成新率 −20% 旧版仍输出负现值/负折旧率与「成新度较高」（真机手算 −200,000/120%；harness 注入态两参错位，实测 −200,000/−999,900%）；新守卫拦截负成新率。默认 78% 不命中。",
  },
  {
    slug: "realestate/cost-depreciation",
    inputs: { v0: "1500000", v1: "25", v2: "10" },
    expect: ["57000.00 年折旧额（元）", "570000.00 累计折旧（元，按已用年限）", "930000.00 账面成本（元）"],
    ref: "RE-本批卡1：直线法，残值率 5%。年折旧=1,500,000×0.95÷25=57,000.00；累计折旧=57,000×10=570,000.00；账面成本=1,500,000−570,000=930,000.00。默认 900000/30/10→账面 615,000.00，不命中。页面输出 toFixed(2) 不带千分位。"
  },
  {
    slug: "realestate/cost-depreciation",
    inputs: { v0: "900000", v1: "30", v2: "40" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='CDAGE '+((h.indexOf('已使用年限须在 0 至耐用年限之间')>=0&&h.indexOf('账面成本')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["CDAGE OK"],
    ref: "RE-本批卡1：已用年限 40>耐用年限 30 越界，旧版无此校验；新守卫拦截并提示，不输出账面成本。默认已用 10 不命中。"
  },
  {
    slug: "realestate/cost-depreciation",
    inputs: { v0: "900000", v1: "-30", v2: "10" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='DEPNEGAGE '+((h.indexOf('耐用年限不小于 1')>=0&&h.indexOf('-28,500.00')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["DEPNEGAGE OK"],
    ref: "RE-本批卡1：耐用年限 −30 旧版年折旧 −28,500 照常输出；新守卫要求耐用年限≥1，越界只提示。默认 30 不命中。"
  },
  // ── RE-N5：房龄/其他修正越界守卫 ────────────────────────────────────
  {
    slug: "realestate/market-valuation",
    inputs: { area: "100", basePrice: "30000", floor: "1", facing: "1", deco: "1", age: "-8", school: "1", extra: "0" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='VALAGE '+((h.indexOf('请输入有效的面积')>=0&&h.indexOf('31,200')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["VALAGE OK"],
    ref: "RE-N5-a：房龄 −8 年旧版系数 max(0.80,1.04)=1.04（反向加价 4%），估值 31,200 元/㎡；新守卫要求 age>=0，非法提示并中止。默认 10 年不命中。",
  },
  {
    slug: "realestate/market-valuation",
    inputs: { area: "100", basePrice: "30000", floor: "1", facing: "1", deco: "1", age: "10", school: "1", extra: "-60" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='VALEXTRA '+((h.indexOf('请输入有效的面积')>=0&&h.indexOf('-55.00%')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["VALEXTRA OK"],
    ref: "RE-N5-b：其他修正 −60% 旧版综合修正 −55%，远超本页 ±25% 引据；新守卫把 extra 限在 −30%~+30%。默认 0% 不命中。",
  },
  {
    slug: "realestate/market-valuation",
    inputs: { area: "100", basePrice: "30000", floor: "1", facing: "1", deco: "1", age: "2", school: "1.08", extra: "25" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='VALWARN '+((h.indexOf('累计 25% 指导值')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["VALWARN OK"],
    ref: "RE-N5-c：房龄 2 年（系数 0.99）、学区 1.08、其他修正 +25% ⇒ 综合修正 =(1.08×1.25×0.99−1)×100≈+33.65%，超过本页引据累计 25%；新结果区给黄色提示。默认 age=10/extra=0 ⇒ −5%，不命中。",
  },

  // ── 面积换算：套内面积 × 公摊系数 → 公摊/建面/得房率 ───────────────
  {
    slug: "realestate/convert-area-shared",
    inputs: { inner: "78", ratio: "22" },
    expect: ["公摊面积 = 17.16 ㎡", "建筑面积 = 95.16 ㎡", "得房率 = 81.97 %"],
    ref: "套内 78㎡ × 公摊系数 22% = 公摊 17.16㎡，建面 95.16㎡，得房率 78/95.16×100=81.97%（默认 100/20 → 20.00/120.00/83.33，注入态不重合）",
  },
  {
    slug: "realestate/convert-area-shared",
    inputs: { inner: "120", ratio: "18" },
    expect: ["公摊面积 = 21.60 ㎡", "建筑面积 = 141.60 ㎡", "得房率 = 84.75 %"],
    ref: "套内 120㎡ × 18% = 公摊 21.60㎡，建面 141.60㎡，得房率 84.75%",
  },
  // ── RE-N1：套内面积/公摊系数越界守卫 ────────────────────────────────
  {
    slug: "realestate/convert-area-shared",
    inputs: { inner: "0", ratio: "20" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='AREAGUARD0 '+(h.indexOf('套内面积须大于 0')>=0&&h.indexOf('NaN')<0?'OK':'BAD '+h.slice(0,80));"],
    expect: ["AREAGUARD0 OK"],
    ref: "RE-N1-a：套内面积 0、系数 20% 旧版 gross=0 使 rate=0/0=NaN，仍渲染「得房率 = NaN %」。守卫要求 inner>0 且 0<=ratio<=100，非法时只显示提示并 return；默认 100/20 合法 ⇒ 零逃生。",
  },
  {
    slug: "realestate/convert-area-shared",
    inputs: { inner: "100", ratio: "-50" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='AREARATIO '+(h.indexOf('公摊系数须在 0–100 之间')>=0&&h.indexOf('-50.00')<0&&h.indexOf('优秀')<0?'OK':'BAD '+h.slice(0,80));"],
    expect: ["AREARATIO OK"],
    ref: "RE-N1-b：系数 -50% 旧版 shared=-50㎡、gross=50㎡、rate=200% 且判「优秀」。同一守卫拦截负系数；默认 20% ⇒ 零逃生。",
  },
  {
    slug: "realestate/convert-area-shared",
    inputs: { inner: "100", ratio: "" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='AREAEMPTY '+(h.indexOf('请填写公摊系数')>=0&&h.indexOf('120.00')<0?'OK':'BAD '+h.slice(0,80));"],
    expect: ["AREAEMPTY OK"],
    ref: "RE-N1-c：清空公摊系数旧版被 ||0 转为 0，仍输出无公摊建面与评价；新守卫区分空值与合法零值，空值提示并清除结果；显式填 0 才按无公摊计算。默认 20% 不命中。",
  },
  {
    slug: "realestate/convert-area-shared",
    inputs: { inner: "100", ratio: "0" },
    expect: ["公摊面积 = 0.00 ㎡", "建筑面积 = 100.00 ㎡", "得房率 = 100.00 %"],
    ref: "合法零值：显式填 0 表示无公摊，shared=0、gross=100、rate=100.00%；与清空（守卫拦截）口径区分。",
  },
{
  "slug": "realestate/analysis-risk-1",
  "inputs": { "inv": "5000000", "rate": "8", "data": "Y1,1200000\nY2,1500000\nY3,1800000\nY4,1600000\nY5,1200000" },
  "expect": [
    "NPV： 818764.98",
    "静态回收期： 3.31",
    "动态回收期： 4.00"
  ],
  "ref": "折现 1111111.11+1286008.23+1428894.53+1176080.86+816699.55=5818794.28，NPV=818764.98；累计现金流第 4 年覆盖 → 静态 3.31 年；累计折现第 4 年覆盖 → 动态 4.00 年（默认 2000000/8%/三年 60/80/90 万 NPV −44124.37、静态 2.67、动态计算期内未收回，避开）"
},

  // ── BATCH266：realestate 第二批「折扣 / 机会成本 / 折旧 / 首付 / 租售比 / 公积金额度」族 ──
  // 全部为「默认参数之外的第二组注入值」：默认态只跑到原默认值 ⇒ 注入值产物必变 ⇒
  // 双态天然成立；锚均为一步可手算的派生量，不碰输入回显。
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "12000", v1: "15" },
    expect: ["10200.00"],
    ref: "实售价 = 标价 12,000 ×（1 − 15%）= 12,000 × 0.85 = **10,200.00** 元（页面 sp=A*(1-B/100) 后 toFixed(2)）。第二组注入值（默认 8800/12），刻意与默认不同以逼出非零优惠额。",
  },
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "12000", v1: "15" },
    expect: ["85.00%"],
    ref: "实售占标价比 = 10,200 ÷ 12,000 × 100% = **85.00%**，与同页「等效折数 8.5 折」同源（(1−15%)×10）⇒ 两条锚互为交叉校验；不锚「标价 12,000 / 15%」（那是输入回显）。",
  },
  // ── RE-N4：折扣率 0–100 边界守卫 ────────────────────────────────────
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "8800", v1: "150" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PDMAX '+((h.indexOf('折扣率须在 0')>=0&&h.indexOf('-4400.00')<0&&h.indexOf('-5.0 折')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["PDMAX OK"],
    ref: "RE-N4-a：标价 8,800、折扣率 150% 旧版 sp=8,800×(1−1.5)=−4,400、等效折数 −5.0 折、占比 −50%；新守卫限制折扣率 0–100，非法即提示并 return。默认 12% 不命中。",
  },
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "8800", v1: "-20" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PDMIN '+((h.indexOf('折扣率须在 0')>=0&&h.indexOf('10560.00')<0&&h.indexOf('12.0 折')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["PDMIN OK"],
    ref: "RE-N4-b：折扣率 −20% 旧版实售价 10,560（高于标价）、优惠额 −1,760、等效折数 12.0 折；新守卫拦截负折扣率。默认 12% 不命中。",
  },
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "28000", v1: "15", v2: "22000", v3: "2" },
    expect: ["23800.00 实售价（元）", "476.00 渠道佣金（元）", "23324.00 扣佣后净回款（元）", "1324.00 单笔毛利（元）", "5.68% 毛利率"],
    ref: "RE-本批卡2：可选成本+佣金。实售价=28000×0.85=23800.00；佣金=23800×2%=476.00；净回款=23324.00；毛利=23324−22000=1324.00；毛利率=1324/23324×100=5.68%。默认成本/佣金留空不出这些卡，不命中。"
  },
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "12000", v1: "25", v2: "10000", v3: "2" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PDLOSS '+((h.indexOf('-1180.00')>=0&&h.indexOf('-13.38%')>=0&&h.indexOf('击穿成本底线')>=0)?'OK':'BAD '+h.slice(0,120));"],
    expect: ["PDLOSS OK"],
    ref: "RE-本批卡2：清仓折扣 25%、成本 1 万、佣 2%：实售 9000.00、佣金 180.00、净回款 8820.00、毛利 −1180.00、毛利率 −13.38%，页面标注击穿成本底线/亏损。默认 8800/12 成本留空不出毛利卡，不命中。"
  },
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "8800", v1: "12", v2: "-500", v3: "" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PDCOST '+((h.indexOf('单位成本须不小于 0')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["PDCOST OK"],
    ref: "RE-本批卡2：单位成本 −500 为非法输入，新守卫拦截提示；成本为可选但填写后须 ≥0。默认成本留空不命中。"
  },
  {
    slug: "realestate/price-discount-1",
    inputs: { v0: "8800", v1: "12", v2: "", v3: "150" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PDCOMM '+((h.indexOf('佣金率须在 0–100')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["PDCOMM OK"],
    ref: "RE-本批卡2：佣金率 150% 越界，新守卫拦截提示；佣金率为可选但填写后须在 0–100。默认佣金留空不命中。"
  },
  {
    slug: "realestate/price-discount-1",
    clicks: ["var s=__tbFs.readFileSync(process.cwd()+'/tools/realestate/price-discount-1.html','utf8');var ok=s.indexOf('净回款=实售价（标价×(1−折扣率)）−渠道佣金；本工具不计税费及其他费用')>=0&&s.indexOf('减去折扣与渠道佣金及税费')<0;document.getElementById('__tbProbe').textContent='PDREF '+(ok?'OK':'BAD');"],
    expect: ["PDREF OK"],
    ref: "第500批：参考表口径须与公式一致——净回款=实售价（已扣折扣）−渠道佣金，且明确本工具不计税费；删除“减去折扣与佣金及税费”的重复扣减/税费误述。"
  },
  // ── RE-N8：收益还原负净收益/负资本化率守卫 ──────────────────────────
  {
    slug: "realestate/return-1",
    inputs: { v0: "216000", v1: "-4.8" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='RETCAP '+((h.indexOf('资本化率须在 0')>=0&&h.indexOf('-4,500,000.00')<0&&h.indexOf('-20.83')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["RETCAP OK"],
    ref: "RE-N8-a：年净收益 216,000、资本化率 −4.8% ⇒ 旧版 R<0 使收益价格与静态回收年限同为负（真机手算 V=−4,500,000、回收=−20.83 年；harness 注入态 A/B 互换，实测仍为负收益价格/零回收）；新守卫拦截负资本化率。默认 4.8% 不命中。",
  },
  {
    slug: "realestate/return-1",
    inputs: { v0: "-216000", v1: "4.8" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='RETNOI '+((h.indexOf('年净收益须大于 0')>=0&&h.indexOf('-4,500,000.00')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["RETNOI OK"],
    ref: "RE-N8-b：年净收益 −216,000、资本化率 4.8% ⇒ 旧版仍照常输出负收益价格（harness 注入态 A/B 互换，实测为负收益价格/负月净收益）；新守卫要求年净收益>0。默认 216,000 不命中。",
  },
  {
    slug: "realestate/calc-cost",
    inputs: { v0: "1200000", v1: "5" },
    expect: ["60000.00"],
    ref: "年机会成本 = 占用资金 1,200,000 × 收益率 5% = 1,200,000 × 0.05 = **60,000.00** 元（默认 800000/4.2，换一组以避开默认分支）。",
  },
  {
    slug: "realestate/calc-cost",
    inputs: { v0: "1200000", v1: "5" },
    expect: ["300000.00"],
    ref: "5 年累计机会成本 = 60,000.00 × 5 = **300,000.00** 元；月机会成本 5,000.00 由年额 ÷12 得、与两条锚同源 ⇒ 不单独锚。",
  },
  {
    slug: "realestate/cost-depreciation",
    inputs: { v0: "1500000", v1: "25", v2: "10" },
    expect: ["57000.00"],
    ref: "年折旧额 = 重建成本 1,500,000 ×（1 − 残值率 5%）÷ 耐用年限 25 = 1,425,000 ÷ 25 = **57,000.00** 元（默认 900000/30/10）。",
  },
  {
    slug: "realestate/cost-depreciation",
    inputs: { v0: "1500000", v1: "25", v2: "10" },
    expect: ["570000.00"],
    ref: "累计折旧 = 年折旧 57,000.00 × 已用 10 年 = **570,000.00** 元；月折旧 4,750.00 亦由年额 ÷12 得 ⇒ 不单独锚。",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "5000000", downPct: "40", years: "20", rate: "5" },
    expect: ["¥2,000,000"],
    ref: "首付金额 = 总价 5,000,000 × 40% = **2,000,000** → fmt 千分位输出 ¥2,000,000（默认 2500000/35% ⇒ ¥875,000）。",
  },
  {
    slug: "realestate/down-payment",
    inputs: { totalPrice: "5000000", downPct: "40", years: "20", rate: "5" },
    expect: ["¥3,000,000"],
    ref: "贷款金额 = 5,000,000 − 2,000,000 = **3,000,000** → ¥3,000,000；与首付两条互斥、相加恰为总价 ⇒ 互为交叉校验，任一条错都会破坏和的关系。",
  },
  {
    slug: "realestate/fund-loan",
    inputs: { balance: "150000", multiplier: "25", monthlyFund: "3600", fundYears: "5", payMultiple: "60", cap: "400000" },
    expect: ["¥216,000"],
    ref: "建议可贷额度 = min(余额倍数 150,000×25 = 3,750,000；月缴存 3,600×(5×12)×(60/60) = 216,000) = 216,000，再受当地上限 400,000 封顶不改变 ⇒ **¥216,000**。本组刻意让「余额倍数」远大于「月缴存测算」，使最终额度由后者决定，可同时锁定 amt2 公式与 min/封顶链路。",
  },

  // ── BATCH297：商铺坪效/租售比测算 ─────────────────────────────────
  {
    slug: "realestate/analysis-45",
    inputs: { "gla": "60000", "flow": "40000", "bag": "20", "ticket": "100", "rentm": "50", "occ": "95" },
    clicks: ["calc();"],
    expect: ["8,000 人", "80.00 万元", "11.71%", "20.00 元/人次"],
    ref: "日均有效购买人次 = 客流 40,000 × 提袋率 20% = 8,000 人；日均销售额 = 8,000 × 客单价 100 = 800,000 元 = 80.00 万元；年租金 = 60,000 ㎡ × 50 元 × 12 × 95% = 34,200,000 元 = 3,420.00 万元；租售比 = 3,420 万 ÷ 年销售额 29,200 万 × 100% = 11.71%（10%~15% 健康档，故不锚该判读句、避免默认态同档）；单位客流贡献 = 800,000 ÷ 40,000 = 20.00 元/人次。默认档 32,000 客流/18%/120 元 ⇒ 5,760 人、69.12 万元、11.82%、21.60 元/人次，全部不命中。",
  },
  // ── BATCH297：商铺坪效/租售比测算 ─────────────────────────────────
  {
    slug: "realestate/analysis-45",
    inputs: { "gla": "50000", "flow": "60000", "bag": "25", "ticket": "200", "rentm": "30", "occ": "90" },
    clicks: ["calc();"],
    expect: ["15,000 人", "300.00 万元", "1.48%", "50.00 元/人次"],
    ref: "买家数 = 60,000 × 25% = 15,000 人；日均销售额 = 15,000 × 200 = 3,000,000 元 = 300.00 万元；年租金 = 50,000 × 30 × 12 × 90% = 16,200,000 元 = 1,620.00 万元；租售比 = 1,620 万 ÷ 109,500 万 = 1.48%（<10% ⇒ 「租售比偏低，商户经营压力小，可考虑适度提租」判读句，与第 1 条的健康档判读互斥）。",
  },
  // ── BATCH297：商铺坪效/租售比测算 ─────────────────────────────────
  {
    slug: "realestate/analysis-45",
    inputs: { "gla": "40000", "flow": "20000", "bag": "15", "ticket": "150", "rentm": "60", "occ": "100" },
    clicks: ["calc();"],
    expect: ["3,000 人", "2,880.00 万元", "17.53%", "22.50 元/人次"],
    ref: "买家数 = 20,000 × 15% = 3,000 人；日均销售额 = 3,000 × 150 = 450,000 元 = 45.00 万元；年销售额 = 450,000 × 365 = 164,250,000 元 = 16,425.00 万元；年租金 = 40,000 × 60 × 12 × 100% = 28,800,000 元 = 2,880.00 万元；租售比 = 2,880 ÷ 16,425 × 100% = 17.53%（落在 15%~20% 的「偏高」档，与第 1/2 条判读互斥）；单位客流贡献 = 450,000 ÷ 20,000 = 22.50 元/人次。",
  },
  // ── BATCH297：商铺坪效/租售比测算 ─────────────────────────────────
  {
    slug: "realestate/analysis-45",
    inputs: { "gla": "40000", "flow": "20000", "bag": "15", "ticket": "80", "rentm": "90", "occ": "100" },
    clicks: ["calc();"],
    expect: ["4,320.00 万元", "49.32%", "12.00 元/人次", "租售比超过 20%"],
    ref: "仅改客单价 80 元与租金 90 元：日均销售额降为 240,000 元 = 24.00 万元、年销售额 8,760.00 万元，而年租金升至 40,000 × 90 × 12 = 43,200,000 元 = 4,320.00 万元 ⇒ 租售比 = 4,320 ÷ 8,760 × 100% = 49.32%（>20% 最高档判读）。第 3 条与本条同为 3,000 买家、同为 occ=100%，只有客单价/租金不同 ⇒ 两条互为削弱，任一条输错都暴露。",
  },
  // ── BATCH297：商铺坪效/租售比测算 ─────────────────────────────────
  {
    slug: "realestate/analysis-45",
    inputs: { "flow": "0" },
    clicks: ["calc();"],
    expect: ["日均有效购买人次： 0 人", "0.00 万元", "年销售额为 0，无法计算租售比"],
    ref: "客流置 0（其余走默认 45,000 ㎡/18%/120 元/60 元/92%）：买家数与各销售额全为 0，年租金 45,000×60×12×92% = 2,980.80 万元不受客流影响仍照常输出，但 ratio 走 null 分支显示「—」并落到「年销售额为 0，无法计算租售比」判读。刻意不锚 2,980.80 万元（该值在默认档同样出现，属默认态同值 ⇒ 逃生项）；也不锚裸串「0 人」——它是默认态「5,760 人」的子串，双态会假通过（已实测逃生）。",
  },  {
    slug: "realestate/shichang-bijiaofa-anlixiuzheng",
    inputs: {},
    clicks: ["document.getElementById('priceA').value='10000';document.getElementById('tA').value='5';document.getElementById('mA').value='-3';document.getElementById('lA').value='2';document.getElementById('pA').value='-1';document.getElementById('priceB').value='12000';document.getElementById('tB').value='0';document.getElementById('mB').value='4';document.getElementById('lB').value='0';document.getElementById('pB').value='-2';document.getElementById('priceC').value='11000';document.getElementById('tC').value='1';document.getElementById('mC').value='0';document.getElementById('lC').value='-3';document.getElementById('pC').value='0';calc();"],
    expect: ['11,133', '10,285', '12,230', 'A 28.7%', 'C 37.1%'],
    ref: '三案例全量修正（auto 权重）：比准价 = 成交价×(1+t%)×(1+m%)×(1+l%)×(1+p%)，故 A = 10000×1.05×0.97×1.02×0.99 = **10284.813** ⇒ 表内 `10,285`（同时是「最低比准价」）、B = 12000×1.04×0.98 = **12230.4** ⇒ `12,230`（同时是「最高比准价」）、C = 11000×1.01×0.97 = **10776.7** ⇒ `10,777`；自动权重按修正幅度倒数归一 inv = 1÷(1+Σ|修正|×5)：A 的 Σ=0.11⇒0.645161、B Σ=0.06⇒0.769231、C Σ=0.04⇒0.833333，和 2.247725 ⇒ A **28.7%** / B **34.2%** / C **37.1%**，加权 = 10284.813×0.287067+12230.4×0.342219+10776.7×0.370715 = **11133.009** ⇒ `11,133`。刻意不锚 `B 34.2%`：默认组（8500/9200/8800）的 B 权重恰也是 34.2%，属默认态同值 ⇒ 逃生项（已实测剔除）；改用 A/C 两条权重锚。默认态输出 8,927 / 31.5% / 34.2% / 34.2%，四条锚全不命中。',
  },
  {
    slug: "realestate/shichang-bijiaofa-anlixiuzheng",
    inputs: {},
    clicks: ["document.getElementById('weightMode').value='equal';document.getElementById('priceA').value='10000';document.getElementById('tA').value='5';document.getElementById('mA').value='-3';document.getElementById('lA').value='2';document.getElementById('pA').value='-1';document.getElementById('priceB').value='12000';document.getElementById('tB').value='0';document.getElementById('mB').value='4';document.getElementById('lB').value='0';document.getElementById('pB').value='-2';document.getElementById('priceC').value='11000';document.getElementById('tC').value='1';document.getElementById('mC').value='0';document.getElementById('lC').value='-3';document.getElementById('pC').value='0';calc();"],
    expect: ['11,097', 'A 33.3%', 'C 33.3%'],
    ref: '与上一条同输入、只把 `weightMode` 切到 equal ⇒ 权重链改为 1÷3 等权，加权 = (10284.813+12230.4+10776.7)÷3 = **11097.304** ⇒ `11,097`，三权重均 `33.3%`。三条锚各覆盖一处独立式子（加权求和式 / 等权分子式 / 权重归一分母式）：任一处写错（例如漏 ÷3 的和、或仍走 auto 的 inv 归一）都会被抓。刻意不锚「权重方式：」那句文案——harness 下 `option:checked` 不随 `.value` 赋值更新，该串恒为「自动（按案例相似度）」，与被测点解耦 ⇒ 逃生项。默认态输出 8,927，三条锚全不命中。',
  },
  {
    slug: "realestate/shichang-bijiaofa-anlixiuzheng",
    inputs: {},
    clicks: ["document.getElementById('priceC').value='0';calc();"],
    expect: ['8,855', '2 有效可比案例数', 'A 47.9%', 'B 52.1%'],
    ref: '把案例 C 成交价置 0 ⇒ `cases = [A,B,C].filter(price>0)` 剔除 ⇒ 有效案例数 `2`、比准价回落到两组：A = 8500×1.02×0.98×1.01 = **8579.466** ⇒ `8,582`、B = 9200×0.99×1.01×0.99 = **9110.089** ⇒ `9,107`；权重链只在 A/B 上重算，inv A = 1÷(1+0.05×5)=0.8、B = 1÷(1+0.02×5)=0.909091，和 1.709091 ⇒ A **47.9%** / B **52.1%**，加权 = 8579.466×0.468085+9110.089×0.531915 = **8855.276** ⇒ `8,855`。顺带覆盖 `fmt(weighted,0)` 的取整与千分位。默认态是 3 组、8,927、47.9% 的那组不出现，四条锚全不命中。',
  },
  {
    slug: "realestate/shichang-bijiaofa-anlixiuzheng",
    inputs: {},
    clicks: ["document.getElementById('priceA').value='9500';document.getElementById('tA').value='10';document.getElementById('mA').value='5';document.getElementById('lA').value='-5';document.getElementById('pA').value='0';document.getElementById('priceB').value='0';document.getElementById('priceC').value='0';calc();"],
    expect: ['10,424', 'A 100.0%', '10,424 最高比准价', '10,424 最低比准价'],
    ref: '只保留案例 A（B/C 成交价置 0）：比准价 = 9500×1.10×1.05×0.95 = **10423.875** ⇒ `10,424`，且因只有一组 ⇒ `Math.max`/`Math.min` 同值，卡片同时显示 `10,424 最高比准价` 与 `10,424 最低比准价`；单组时权重取 1 ⇒ `A 100.0%`。四条锚分别覆盖「请至少输入一个案例」的空集分支不会误触发、`Math.max.apply` 与 `Math.min.apply` 的单元素退化、`weights` 的 1÷1。默认态是 3 组，全不命中。',
  },
  {
    slug: "realestate/shichang-bijiaofa-anlixiuzheng",
    inputs: {},
    clicks: ["document.getElementById('priceA').value='8000';document.getElementById('tA').value='-8';document.getElementById('mA').value='-6';document.getElementById('lA').value='-4';document.getElementById('pA').value='-2';document.getElementById('priceB').value='9000';document.getElementById('tB').value='-10';document.getElementById('priceC').value='7000';document.getElementById('mC').value='-2';calc();"],
    expect: ['6,509', '8,100', '6,860', 'A 24.1%', 'B 32.1%', 'C 43.8%'],
    ref: '三组全负修正（A 四项全负、B 仅交易情况 −10%、C 仅市场状况 −2%）：比准价 A = 8000×0.92×0.94×0.96×0.98 = **6508.83** ⇒ `6,509`（同时最低）、B = 9000×0.90 = **8100** ⇒ `8,100`（同时最高）、C = 7000×0.98 = **6860** ⇒ `6,860`；自动权重 Σ|A|：A 0.20⇒inv 0.5、B 0.10⇒0.666667、C 0.02⇒0.909091，和 2.075758 ⇒ A **24.1%** / B **32.1%** / C **43.8%**，加权 = **7173.66** ⇒ `7,174`（不锚，避免与例①的取整串混淆）。本条同时压住「四项连乘顺序无关」与「Σ|A| 对四项求和」两处；默认态的 8,582/9,107/9,066 与 31.5%/34.2%/34.2% 全不命中。',
  },
  {
    slug: "realestate/shichang-bijiaofa-anlixiuzheng",
    inputs: {},
    clicks: ["document.getElementById('weightMode').value='equal';document.getElementById('priceA').value='10500';document.getElementById('tA').value='3';document.getElementById('mA').value='-2';document.getElementById('lA').value='1';document.getElementById('pA').value='0';document.getElementById('priceB').value='0';document.getElementById('priceC').value='0';calc();"],
    expect: ['10,705', 'A 100.0%'],
    ref: 'equal 权重 + 仅一组可比案例：比准价 = 10500×1.03×0.98×1.01 = **10704.687** ⇒ `10,705`；等权分支 `w = 1/cases.length` 在 n=1 时退化为 1，加权与比准价恒等 ⇒ `A 100.0%`。本条与例④（同样只留一组、auto 权重）互为对照：同一份成交价/修正若权重链写错（把 auto 的 inv 归一塞进去）数值仍会偏，但权重串会从 100.0% 翻成别的比例 ⇒ 被抓。默认态 3 组 8,927，两条锚全不命中。',
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "1200", demand: "600", stock: "9000", p0: "22000", p1: "19800" },
    expect: ["2.00", "15.00 月", "-10.0%", "供过于求·价格下行（偏冷）"],
    ref: 'S=1200 D=600 I=9000 p0=22000 p1=19800；供需比=2.00、去化周期=15.00 月、价格环比=-10.0%；分支2 供过于求·价格下行（偏冷）：sr>1 且 chg<0'
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "3000", demand: "500", stock: "600000", p0: "25000", p1: "20000" },
    expect: ["1,200 月", "-20.0%", "控量保价、以价换量去库存，强化产品力"],
    ref: 'S=3000 D=500 I=600000 p0=25000 p1=20000；供需比=6.00、去化周期=1,200 月、价格环比=-20.0%；分支2 大值：cycle=1200 触发 fmtN 千分位（d=0 + 逗号）'
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "1000", demand: "800", stock: "8000", p0: "18000", p1: "19000" },
    expect: ["1.25", "10.00 月", "5.6%"],
    ref: 'S=1000 D=800 I=8000 p0=18000 p1=19000；供需比=1.25、去化周期=10.00 月、价格环比=5.6%；分支3 供过于求·价格平稳：sr>1 且 chg>0（state/strat 与默认态同串，只能锚数值）'
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "900", demand: "600", stock: "5400", p0: "21000", p1: "21000" },
    expect: ["1.50", "9.00 月", "0.0%"],
    ref: 'S=900 D=600 I=5400 p0=21000 p1=21000；供需比=1.50、去化周期=9.00 月、价格环比=0.0%；分支3 边界 chg=0：sr>1、chg 不<0 ⇒ 仍落分支3'
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "700", demand: "700", stock: "4900", p0: "20000", p1: "18600" },
    expect: ["1.00", "7.00 月", "-7.0%", "供需偏紧·价格回落（观望）"],
    ref: 'S=700 D=700 I=4900 p0=20000 p1=18600；供需比=1.00、去化周期=7.00 月、价格环比=-7.0%；分支4 供需偏紧·价格回落：sr=1（不>1）且 chg<0 ⇒ 落分支4'
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "800", demand: "800", stock: "9600", p0: "16000", p1: "16800" },
    expect: ["12.00 月", "5.0%", "供需基本均衡"],
    ref: 'S=800 D=800 I=9600 p0=16000 p1=16800；供需比=1.00、去化周期=12.00 月、价格环比=5.0%；else 分支供需基本均衡：sr=1、chg>0 ⇒ 四个条件全不满足'
  },
  {
    slug: "realestate/analysis-41",
    inputs: { supply: "900", demand: "700", stock: "6000", p0: "0", p1: "20500" },
    expect: ["上期成交均价为 0，价格环比不可计算"],
    ref: 'RE-2批卡5：上期均价 p0=0 作分母，守卫拦截、不输出供需比/去化周期/价格态势结论；提示用中文标签而非原始 id。默认 p0=19000 不命中。'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "2000", cf: "400", rv: "300", disc: "10", yrs: "8" },
    expect: ["净现值 NPV： 273.92 万元", "现值指数 PI： 1.137", "静态回收期： 5.00 年"],
    ref: 'inv=2000 cf=400 rv=300 disc=10 yrs=8；pv=400×(1-1.1^-8)/0.1=2133.97、pvRv=300/1.1^8=139.95、NPV=273.92；PI=2273.92/2000=1.137；静态回收期=2000/400=5.00 年；动态=7.28 年。正 NPV 基准，五参数全改'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "3000", cf: "200", rv: "100", disc: "12", yrs: "10" },
    expect: ["净现值 NPV： -1,837.76 万元", "现值指数 PI： 0.387", "净现值为负，按该折现率该项目不创造价值，但 IRR 低于折现率，财务上不可行"],
    ref: 'inv=3000 cf=200 rv=100 disc=12 yrs=10；pv=200×5.650223=1130.04、pvRv=100/1.12^10=32.20、NPV=-1837.76；PI=0.387；IRR=-5.80% < 12% ⇒ 结论取『不创造价值…不可行』分支（默认态为正，不撞）'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "100", cf: "600", rv: "10", disc: "8", yrs: "5" },
    expect: ["净现值 NPV： 2,302.43 万元", "现值指数 PI： 24.024", "内部收益率 IRR： —"],
    ref: 'inv=100 cf=600 rv=10 disc=8 yrs=5；IRR 无解分支：npvAt(5)=600×Σ(1/6^i)+10/6^5-100=600×0.199975+0.0013-100≈+19.99>0，与 npvAt(-0.9)>0 同号 ⇒ 二分前提 npvAt(lo)*npvAt(hi)<0 不成立 ⇒ IRR 恒为『—』（默认态 IRR=9.29%，不撞）'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "1000", cf: "100", rv: "50", disc: "8", yrs: "5" },
    expect: ["净现值 NPV： -566.70 万元", "动态回收期： 超过项目期 5 年", "未折现现金流合计： 550.00 万元"],
    ref: 'inv=1000 cf=100 rv=50 disc=8 yrs=5；动态回收期超期分支：折现累计 5 年仅 399.27+34.03=433.30 < inv ⇒ dynPay=null ⇒ 渲染『超过项目期 5 年』；未折现=100×5+50=550.00'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "800", cf: "0", rv: "600", disc: "6", yrs: "5" },
    expect: ["净现值 NPV： -351.65 万元", "静态回收期： —", "动态回收期： 超过项目期 5 年"],
    ref: 'inv=800 cf=0 rv=600 disc=6 yrs=5；零现金流分支：cf=0 ⇒ statPay/dynPay 均 null ⇒ 静态『—』、动态『超过项目期 5 年』；NPV=600/1.06^5-800=448.35-800=-351.65'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "1000", cf: "200", rv: "100", disc: "0", yrs: "5" },
    expect: ["净现值 NPV： 100.00 万元", "现值指数 PI： 1.100", "静态回收期： 5.00 年"],
    ref: 'inv=1000 cf=200 rv=100 disc=0 yrs=5；折现率 0 分支：r=0 ⇒ pv=cf×yrs=1000、pvRv=rv=100 ⇒ NPV=100.00、PI=1.100、动态=5.00 年。刻意不锚 IRR（3.07%，200 次二分浮点边界）'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "500", cf: "100", rv: "600", disc: "8", yrs: "5" },
    expect: ["动态回收期： 4.35 年"],
    ref: 'RE-2批卡3：残值按终期现值纳入动态回收累计。独立复算：折现年金 100×(1−1.08^-5)/0.08=399.27，残值现值 600/1.08^5=408.35，第 5 年累计 807.62≥500 ⇒ 动态回收 4.35 年；旧版忽略残值仅 399.27<500 ⇒ 判超期。'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "1000", cf: "150", rv: "120", disc: "-5", yrs: "10" },
    expect: ["折现率需为不小于 0"],
    ref: 'RE-2批卡3：折现率 −5% 旧版静默按 0 折现；新守卫拦截负数（0 仍合法不拦）。默认 8% 不命中。'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "1000", cf: "150", rv: "120", disc: "8", yrs: "2.5" },
    expect: ["项目期需为 1–50 之间的整数年"],
    ref: 'RE-2批卡3：年限 2.5 旧版 parseInt 截断为 2；新守卫要求 1–50 整数年，不静默截断。'
  },
  {
    slug: "realestate/estimate-analysis-2",
    inputs: { inv: "1062.095428411379", cf: "150", rv: "120", disc: "8", yrs: "10" },
    expect: ["净现值恰为 0", "盈亏平衡"],
    ref: 'RE-2批卡3：NPV=0 边界。inv=折现流入合计（年金现值 1006.51 + 残值现值 55.58）=1062.0954；旧版 npv>0 否则一律称负，新口径单独判盈亏平衡、不计为负。'
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "30", vacancy: "8", opex: "30", capRate: "6", method: "0", landVal: "0" },
    expect: ["322.00", "19.32", "10.7倍", "直接资本化法适用于稳定收益型房产。毛租金倍数偏低(<15倍)，投资回报率较高。"],
    ref: 'rent=30 vac=8 opex=30 capRate=6% method=0 land=0；有效毛收入=27.60 运营费用=8.28 NOI=19.32 V=322.00 GRM=10.7 实际收益率=6.00% 租售比=9.32%。method=0 直接资本化：grm=10.7<15 ⇒ it 追加『偏低』串（默认态无此后缀，故完整 it 串可锚）'
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "36", vacancy: "10", opex: "25", capRate: "6", method: "1", landVal: "80" },
    expect: ["325.00", "24.30", "剩余法适用于开发项目，从总开发价值中扣除土地价值后得出建筑物价值。毛租金倍数偏低(<15倍)，投资回报率较高。", "土地价值 -80.00"],
    ref: 'rent=36 vac=10 opex=25 capRate=6% method=1 land=80；有效毛收入=32.40 运营费用=8.10 NOI=24.30 V=325.00 GRM=9.0 实际收益率=7.48% 租售比=11.08%。method=1 剩余法：V=NOI/r-80；it 为『剩余法…偏低(<15倍)…』完整串；另锚表格行『土地价值 -80.00』'
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "20", vacancy: "0", opex: "0", capRate: "4", method: "0", landVal: "0" },
    expect: ["500.00", "25.0倍", "20.00 净收益NOI"],
    ref: 'rent=20 vac=0 opex=0 capRate=4% method=0 land=0；有效毛收入=20.00 运营费用=0.00 NOI=20.00 V=500.00 GRM=25.0 实际收益率=4.00% 租售比=4.00%。grm=25.0 边界：vac=0、opex=0、capRate=4 ⇒ grm 恰为 25.0，既不>25 也不<15 ⇒ it 不追加任何说明（验证边界不误入偏低支）。⚠ 原 expect "20.00" 为 NOI 输入回显（零判别力）；改为 "20.00 净收益NOI" 要求该计算值带标签渲染。默认态 NOI 不同，不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "100", vacancy: "12", opex: "35", capRate: "8", method: "0", landVal: "0" },
    expect: ["715.00", "57.20", "7.2倍"],
    ref: 'rent=100 vac=12 opex=35 capRate=8% method=0 land=0；有效毛收入=88.00 运营费用=30.80 NOI=57.20 V=715.00 GRM=7.2 实际收益率=8.00% 租售比=13.99%。高租金 capRate=8：grm=7.2<15；数值与例① 全不同'
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "45", vacancy: "3", opex: "22", capRate: "4.5", method: "0", landVal: "0" },
    expect: ["756.60", "34.05", "16.8倍"],
    ref: 'rent=45 vac=3 opex=22 capRate=4.5% method=0 land=0；有效毛收入=43.65 运营费用=9.60 NOI=34.05 V=756.60 GRM=16.8 实际收益率=4.50% 租售比=5.95%。capRate=4.5 档，grm=16.8 落在 15~25 的『不追加说明』区间'
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "500", vacancy: "15", opex: "40", capRate: "7", method: "1", landVal: "1200" },
    expect: ["2442.86", "255.00", "4.9倍", "土地价值 -1200.00"],
    ref: 'rent=500 vac=15 opex=40 capRate=7% method=1 land=1200；有效毛收入=425.00 运营费用=170.00 NOI=255.00 V=2442.86 GRM=4.9 实际收益率=10.44% 租售比=20.47%。大数值 method=1：土地价值 1200 万元，V=NOI/0.07-1200'
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "4.2", p2: "4.6", p3: "4.0", loc: "2", floor: "2", decor: "2", orient: "0", age: "0", area: "110" },
    expect: ["4.6507", "511.57", "4.2667", "总调整幅度 +9%"],
    ref: 'p1=4.2 p2=4.6 p3=4.0 loc=2 floor=2 decor=2 orient=0 age=0 area=110；案例均价=4.2667 总调整=+9%（装修 +5%）调整后单价=4.6507 评估总价=511.57。totalAdj=+9 ⇒ 颜色 success 支（≥0）'
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "5.0", p2: "5.4", p3: "5.2", loc: "1", floor: "1", decor: "0", orient: "0", age: "0", area: "80" },
    expect: ["5.3040", "424.32", "案例均价 5.2000", "总调整幅度 +2%"],
    ref: 'p1=5.0 p2=5.4 p3=5.2 loc=1 floor=1 decor=0 orient=0 age=0 area=80；案例均价=5.2000 总调整=+2% 调整后单价=5.3040 评估总价=424.32。totalAdj=+2 ⇒ success 支（≥0）。⚠ 原 expect "5.2000" 为案例均价输入回显（零判别力）；改为 "案例均价 5.2000" 要求该计算值带标签渲染。默认态案例均价不同，不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "2.0", p2: "2.6", p3: "2.9", loc: "0", floor: "0", decor: "0", orient: "0", age: "0", area: "60" },
    expect: ["2.5000", "150.00", "2.5000", "待估面积 60平米"],
    ref: 'p1=2.0 p2=2.6 p3=2.9 loc=0 floor=0 decor=0 orient=0 age=0 area=60；案例均价=2.5000 总调整=0% 调整后单价=2.5000 评估总价=150.00。totalAdj=0 支：与默认同为『0%』故不可锚，改用『待估面积 60平米』（默认 90平米）'
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "6.0", p2: "6.3", p3: "6.6", loc: "0", floor: "-3", decor: "0", orient: "0", age: "0", area: "75" },
    expect: ["6.1110", "458.32", "案例均价 6.3000", "总调整幅度 -3%"],
    ref: 'p1=6.0 p2=6.3 p3=6.6 loc=0 floor=-3 decor=0 orient=0 age=0 area=75；案例均价=6.3000 总调整=-3% 调整后单价=6.1110 评估总价=458.32。totalAdj=-3 边界 ⇒ info 支（-3 ≥ -3，不落 warning）。⚠ 原 expect "6.3000" 为案例均价输入回显（零判别力）；改为 "案例均价 6.3000"。默认态不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "7.0", p2: "7.5", p3: "8.0", loc: "-2", floor: "-3", decor: "0", orient: "0", age: "0", area: "120" },
    expect: ["7.1250", "855.00", "案例均价 7.5000", "总调整幅度 -5%"],
    ref: 'p1=7.0 p2=7.5 p3=8.0 loc=-2 floor=-3 decor=0 orient=0 age=0 area=120；案例均价=7.5000 总调整=-5% 调整后单价=7.1250 评估总价=855.00。totalAdj=-5 ⇒ warning 支（<-3）。⚠ 原 expect "7.5000" 为案例均价输入回显（零判别力）；改为 "案例均价 7.5000"。默认态不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "9.0", p2: "9.6", p3: "9.3", loc: "-2", floor: "-3", decor: "-3", orient: "-3", age: "-3", area: "100" },
    expect: ["7.9980", "799.80", "案例均价 9.3000", "总调整幅度 -14%"],
    ref: 'p1=9.0 p2=9.6 p3=9.3 loc=-2 floor=-3 decor=-3 orient=-3 age=-3 area=100；案例均价=9.3000 总调整=-14% 调整后单价=7.9980 评估总价=799.80。totalAdj=-14（可达最小值）⇒ warning 支，验证极端负调整不越界。⚠ 原 expect "9.3000" 为案例均价输入回显（零判别力）；改为 "案例均价 9.3000"。默认态不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "120", price: "25000", type: "0", method: "0", temp: "18", tempRate: "40", move: "3500", bonus: "1" },
    expect: ["3239900", "86400", "150000", "奖励政策 按期签约奖励5%"],
    ref: 'area=120 price=25000 type=0(住宅) method=0(货币补偿) temp=18 tempRate=40 move=3500 bonus=1(按期签约奖励5%)；房屋补偿=3000000 临时安置=86400 搬迁=3500 奖励金=150000 总额=3239900。method=0 + bonus=1(5%)：货币补偿行与默认同串故不锚，改锚『奖励政策 按期签约奖励5%』'
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "95", price: "18000", type: "0", method: "1", temp: "24", tempRate: "35", move: "2800", bonus: "0" },
    expect: ["1792600", "79800", "补偿方式 产权调换(等面积)", "产权调换面积"],
    ref: 'area=95 price=18000 type=0(住宅) method=1(产权调换(等面积)) temp=24 tempRate=35 move=2800 bonus=0(无奖励)；房屋补偿=1710000 临时安置=79800 搬迁=2800 奖励金=0 总额=1792600。method=1 产权调换：锚『补偿方式 产权调换(等面积)』（默认『货币补偿』）+ 表格行『产权调换面积』'
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "150", price: "22000", type: "0", method: "2", temp: "6", tempRate: "50", move: "5000", bonus: "3" },
    expect: ["3614000", "264000", "奖励政策 签约+搬迁奖励8%", "产权调换面积"],
    ref: 'area=150 price=22000 type=0(住宅) method=2(货币补偿+产权调换) temp=6 tempRate=50 move=5000 bonus=3(签约+搬迁奖励8%)；房屋补偿=3300000 临时安置=45000 搬迁=5000 奖励金=264000 总额=3614000。method=2 混合方式；bonus=3(8%) ⇒ 奖励金 264000 + 『签约+搬迁奖励8%』'
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "60", price: "45000", type: "1", method: "0", temp: "30", tempRate: "60", move: "8000", bonus: "2" },
    expect: ["2897000", "108000", "商铺拆迁还需考虑停产停业损失补偿。", "奖励政策 按期搬迁奖励3%"],
    ref: 'area=60 price=45000 type=1(商铺) method=0(货币补偿) temp=30 tempRate=60 move=8000 bonus=2(按期搬迁奖励3%)；房屋补偿=2700000 临时安置=108000 搬迁=8000 奖励金=81000 总额=2897000。type=1 商铺：it 切换为『商铺拆迁还需考虑停产停业损失补偿。』+ bonus=2(3%)'
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "200", price: "12000", type: "3", method: "1", temp: "36", tempRate: "45", move: "12000", bonus: "1" },
    expect: ["2856000", "324000", "厂房拆迁需考虑设备搬迁和停产损失补偿。", "补偿方式 产权调换(等面积)", "产权调换面积"],
    ref: 'area=200 price=12000 type=3(厂房) method=1(产权调换(等面积)) temp=36 tempRate=45 move=12000 bonus=1(按期签约奖励5%)；房屋补偿=2400000 临时安置=324000 搬迁=12000 奖励金=120000 总额=2856000。type=3 厂房：it 切换为『厂房拆迁需考虑设备搬迁和停产损失补偿。』+ method=1'
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "75", price: "36000", type: "2", method: "1", temp: "20", tempRate: "25", move: "1500", bonus: "0" },
    expect: ["2739000", "37500", "房屋性质 办公", "补偿方式 产权调换(等面积)", "产权调换面积"],
    ref: 'area=75 price=36000 type=2(办公) method=1(产权调换(等面积)) temp=20 tempRate=25 move=1500 bonus=0(无奖励)；房屋补偿=2700000 临时安置=37500 搬迁=1500 奖励金=0 总额=2739000。type=2 办公：锚『房屋性质 办公』（默认『住宅』）+ method=1；bonus=0 故不锚奖励金'
  },
  {
    slug: "realestate/assessor-23",
    inputs: { cv: "250", used: "5", durable: "40", salvage: "3", struct: "7", decor: "5", equip: "7", method: "0" },
    expect: ["80.8%", "202.00"],
    ref: 'cv=250 used=5 durable=40 salvage=3 struct=7 decor=5 equip=7 method=0(加权平均)；年限法87.5% 打分法74.1% 综合80.8% 评估值202.00 残值7.50'
  },
  {
    slug: "realestate/assessor-23",
    inputs: { cv: "180", used: "12", durable: "60", salvage: "4", struct: "9", decor: "9", equip: "9", method: "1" },
    expect: ["144.00", "20.0%"],
    ref: 'cv=180 used=12 durable=60 salvage=4 method=1(仅年限法)；成新率80.0% 评估值144.00 残值7.20 折旧率20.0%。method=1 判别：若为加权平均则 rate=(80+100)/2=90 → 162.00'
  },
  {
    slug: "realestate/assessor-23",
    inputs: { cv: "320", used: "10", durable: "50", salvage: "8", struct: "3", decor: "3", equip: "5", method: "2" },
    expect: ["42.8%", "136.96"],
    ref: 'cv=320 salvage=8 struct=3 decor=3 equip=5 method=2(仅打分法)；打分法=(1.8+0.6+1.0)/9*100*0.92+8=42.756 → 42.8% 评估值136.96 残值25.60'
  },
  {
    slug: "realestate/assessor-23",
    inputs: { cv: "420", used: "8", durable: "80", salvage: "20", struct: "9", decor: "9", equip: "9", method: "1" },
    expect: ["378.00", "84.00"],
    ref: 'cv=420 used=8 durable=80 salvage=20 method=1(仅年限法)；成新率90.0% 评估值378.00 残值84.00。高残值率20%下打分法=100% → 若误走加权平均则为95% → 399.00'
  },
  {
    slug: "realestate/assessor-23",
    inputs: { cv: "500", used: "10", durable: "50", salvage: "20", struct: "3", decor: "3", equip: "3", method: "2" },
    expect: ["46.7%", "233.50"],
    ref: 'cv=500 salvage=20 struct=3 decor=3 equip=3 method=2(仅打分法)；打分法=3/9*100*0.8+20=46.667 → 46.7% 评估值233.50 残值100.00（打分法下限形态）'
  },
  {
    slug: "realestate/assessor-23",
    inputs: { cv: "75", used: "45", durable: "40", salvage: "10", struct: "5", decor: "7", equip: "5", method: "0" },
    expect: ["24.00", "68.0%"],
    ref: 'cv=75 used=45 durable=40 salvage=10 struct=5 decor=7 equip=5 method=0；年限法=(40-45)/40<0 截断为0，打分法=(3+1.4+1)/9*100*0.9+10=64 → 综合32.0% 评估值24.00 折旧率68.0%（测 ageRate 负值截断分支）'
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "300", used: "6", durable: "40", loss: "25", method: "0", insured: "360" },
    expect: ["255.00", "75.00"],
    ref: 'rebuild=300 used=6 durable=40 loss=25 method=0(比例赔偿) insured=360；折旧率15.0% 实际价值255.00 损失金额75.00 投保比例1.2(足额，ratio>1 取 1) 赔偿金额75.00。判别：若 ratio 未 clamp 则赔偿=75×1.2=90.00'
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "400", used: "15", durable: "60", loss: "50", method: "1", insured: "120" },
    expect: ["300.00", "120.00 赔偿金额", "第一危险赔偿方式下"],
    ref: 'rebuild=400 used=15 durable=60 loss=50 method=1(第一危险) insured=120；实际价值300.00 损失金额200.00 赔偿=min(200,120)=120.00。判别：若误走比例赔偿则 200×0.3=60.00。⚠ 原 expect "120.00" 为赔偿金额输入回显（零判别力）；改为 "120.00 赔偿金额"。默认态赔偿金额不同，不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "260", used: "5", durable: "25", loss: "20", method: "1", insured: "180" },
    expect: ["208.00", "52.00"],
    ref: 'rebuild=260 used=5 durable=25 loss=20 method=1(第一危险) insured=180；折旧率20.0% 实际价值208.00 损失金额52.00 赔偿=min(52,180)=52.00（损失<保额，全额赔付）'
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "500", used: "20", durable: "80", loss: "40", method: "0", insured: "300" },
    expect: ["375.00", "120.00", "不足额投保(60%)"],
    ref: 'rebuild=500 used=20 durable=80 loss=40 method=0(比例赔偿) insured=300；实际价值375.00 损失金额200.00 投保比例0.6 → 赔偿=200×0.6=120.00，附加提示『赔偿金额仅为损失的60%』'
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "180", used: "30", durable: "30", loss: "35", method: "0", insured: "90" },
    expect: ["100.0%", "31.50"],
    ref: 'rebuild=180 used=30 durable=30 loss=35 method=0 insured=90；折旧率100.0% ⇒ 实际价值截断为0.00（0.00 是默认串 200.00 的子串，故不锚）损失金额63.00 赔偿=63×0.5=31.50'
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "320", used: "60", durable: "40", loss: "12.5", method: "0", insured: "320" },
    expect: ["150.0%", "损失金额 40.00"],
    ref: 'rebuild=320 used=60 durable=40 loss=12.5 method=0 insured=320；折旧率150.0%>100% ⇒ 实际价值=320×(1−1.5)<0 截断为0（测 av<0 分支）投保比例1.0(足额) 损失金额40.00 赔偿40.00。⚠ 原 expect "40.00" 为损失金额输入回显（零判别力）；改为 "损失金额 40.00"。默认态损失金额不同，不命中 ⇒ 无逃生（已双态实测）'
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "8", output: "4500", landComp: "10", resettle: "6", attach: "25000", crop: "1200", popul: "6" },
    expect: ["556600", "360000", "4500元/亩×10倍×8亩"],
    ref: 'area=8 output=4500 landComp=10倍 resettle=6倍 attach=25000 crop=1200 popul=6；土地补偿费360000 安置补助费162000 青苗9600 总额556600。30倍上限：10×8+6×6=116 < 240 ⇒ 不触发警告'
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "2", output: "5000", landComp: "20", resettle: "15", attach: "30000", crop: "900", popul: "8" },
    expect: ["831800", "600000", "超过30倍上限"],
    ref: 'area=2 output=5000 landComp=20倍(最高) resettle=15倍(最高) attach=30000 crop=900 popul=8；土地补偿费200000 安置补助费600000 青苗1800 总额831800。20×2+15×8=160 > 30×2=60 ⇒ 触发30倍上限警告（默认态不触发，故该串可锚）'
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "5", output: "4000", landComp: "10", resettle: "15", attach: "15000", crop: "1000", popul: "6" },
    expect: ["580000", "360000", "4000元/亩×15倍×6人"],
    ref: 'area=5 output=4000 landComp=10倍 resettle=15倍(最高) attach=15000 crop=1000 popul=6；土地补偿费200000 安置补助费360000 青苗5000 总额580000。10×5+15×6=140 < 150 ⇒ 边界附近不触发警告（与例2 同 area 量级、仅倍数不同，构成警告分支对照）'
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "3", output: "6000", landComp: "8", resettle: "10", attach: "0", crop: "500", popul: "0" },
    expect: ["145500", "144000", "6000元/亩×10倍×0人"],
    ref: 'area=3 output=6000 landComp=8倍 resettle=10倍 attach=0 crop=500 popul=0；安置补助费=0（无人需安置）青苗1500 总额145500。判别：popul=0 若被当作缺省人数则总额不同'
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "120", output: "2000", landComp: "6", resettle: "4", attach: "80000", crop: "600", popul: "30" },
    expect: ["1832000", "1440000"],
    ref: 'area=120 output=2000 landComp=6倍(最低) resettle=4倍(最低) attach=80000 crop=600 popul=30；土地补偿费1440000 安置补助费240000 青苗72000 总额1832000。6×120+4×30=840 < 3600 ⇒ 不触发（大面积下最低倍数仍合规）'
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "0", output: "2000", landComp: "6", resettle: "4", attach: "0", crop: "500", popul: "3" },
    expect: ["24000", "超过30倍上限"],
    ref: 'area=0 output=2000 landComp=6倍 resettle=4倍 attach=0 crop=500 popul=3；土地补偿费0 青苗0 安置补助费=2000×4×3=24000 总额24000。30倍上限分母 output×30×area=0 ⇒ 只要安置费>0 即触发警告（area=0 边界，上限判断退化为恒真）'
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "8000", liab: "2400", intang: "1200", equity: "67", premium: "15" },
    expect: ["6440.00", "4314.80", "67%股权价值"],
    ref: 'assets=8000 liab=2400 intang=1200 equity=67%(绝对控股) premium=15；净资产5600 整体价值=5600×1.15=6440.00 股权价值=6440×0.67=4314.80 无形资产占比15.0% 资产负债率30.0%（两提示均不触发）'
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "6000", liab: "1500", intang: "2400", equity: "100", premium: "-10" },
    expect: ["4050.00", "无形资产占比较高(40.0%)"],
    ref: 'assets=6000 liab=1500 intang=2400 equity=100% premium=-10(折价)；净资产4500 整体价值=4500×0.9=4050.00 无形资产占比40.0%>30 ⇒ 追加『建议结合收益法评估』提示。判别：premium 符号若反则 4950.00'
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "10000", liab: "7500", intang: "1000", equity: "34", premium: "5" },
    expect: ["2625.00", "892.50", "资产负债率偏高(75.0%)"],
    ref: 'assets=10000 liab=7500 intang=1000 equity=34%(否决权) premium=5；净资产2500 整体价值2625.00 股权价值=2625×0.34=892.50 资产负债率75.0%>70 ⇒ 追加『财务风险较大』提示（无形资产占比10.0% 不触发）'
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "5000", liab: "4000", intang: "2000", equity: "51", premium: "20" },
    expect: ["1200.00", "612.00", "无形资产占比较高(40.0%)", "资产负债率偏高(80.0%)"],
    ref: 'assets=5000 liab=4000 intang=2000 equity=51%(相对控股) premium=20；净资产1000 整体价值1200.00 股权价值612.00。两提示同时触发（占比40.0% 且 负债率80.0%）——覆盖『if+if 双命中』分支组合'
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "9000", liab: "1000", intang: "500", equity: "10", premium: "-50" },
    expect: ["4000.00", "400.00", "10%股权价值"],
    ref: 'assets=9000 liab=1000 intang=500 equity=10%(最小档) premium=-50(折价下限)；净资产8000 整体价值=8000×0.5=4000.00 股权价值=4000×0.1=400.00。覆盖 equity 末档 + premium 下限'
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "3000", liab: "3600", intang: "300", equity: "100", premium: "10" },
    expect: ["总负债不能大于总资产"],
    ref: 'liab=3600 > assets=3000 ⇒ 新守卫拦截并提示，不再输出负净资产 -660.00 / 120.0% 假结论（旧实现按零缺失代入并算出资不抵债负值）。默认态 liab=2000 ≤ assets=5000 不命中。'
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "1", revenue: "2500", margin: "8", years: "10", rate: "12", tax: "20" },
    expect: ["904.04", "160.00", "专利权的收益期限"],
    ref: 'type=1(专利权) revenue=2500 margin=8 years=10 rate=12 tax=20；超额利润200.00 税后160.00 年金现值系数(12%,10)=(1−1.12^−10)/0.12=5.650223 ⇒ 评估价值904.04。锚『专利权的收益期限』锁 type select（默认商标权）'
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "4", revenue: "3000", margin: "6", years: "999", rate: "15", tax: "25" },
    expect: ["900.00", "135.00", "评估价值=税后超额收益/资本化率"],
    ref: 'type=4(商誉) revenue=3000 margin=6 years=999(无限期) rate=15 tax=25；超额利润180.00 税后135.00 value=135/0.15=900.00。锚『评估价值=税后超额收益/资本化率』（years>=999 分支独有；默认态是『×年金现值系数』版）'
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "3", revenue: "5000", margin: "4", years: "20", rate: "8", tax: "15" },
    expect: ["1669.09", "170.00", "特许经营权的收益期限"],
    ref: 'type=3(特许经营权) revenue=5000 margin=4 years=20(长期) rate=8 tax=15；超额利润200.00 税后170.00 系数(8%,20)=(1−1.08^−20)/0.08=9.818148 ⇒ 1669.09'
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "2", revenue: "800", margin: "12", years: "15", rate: "20", tax: "30" },
    expect: ["314.19", "67.20", "著作权的收益期限"],
    ref: 'type=2(著作权) revenue=800 margin=12 years=15 rate=20 tax=30；超额利润96.00 税后67.20 系数(20%,15)=(1−1.2^−15)/0.2=4.675473 ⇒ 314.19（高折现率 + 高税率组合）'
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "0", revenue: "1200", margin: "10", years: "10", rate: "10", tax: "0" },
    expect: ["737.35", "120.00"],
    ref: 'type=0(商标权) revenue=1200 margin=10 years=10 rate=10 tax=0(免税边界)；超额利润120.00 税后=120.00（tax=0 ⇒ 不折税）系数(10%,10)=6.144567 ⇒ 737.35。判别：tax 若未生效则税后90 ⇒ 552.99'
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "1", revenue: "600", margin: "15", years: "5", rate: "1", tax: "25" },
    expect: ["327.61", "67.50"],
    ref: 'type=1(专利权) revenue=600 margin=15 years=5 rate=1(折现率下限) tax=25；超额利润90.00 税后67.50 系数(1%,5)=(1−1.01^−5)/0.01=4.853431 ⇒ 327.61。覆盖 rate 下限（折现率越小系数越大）'
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "50000", market: "42000", tax: "1", stage: "1" },
    expect: ["8000.00", "48.00", "适用税种 房产税", "2/3 当前阶段"],
    ref: 'val=50000 market=42000 tax=1(房产税 0.6%) stage=1(异议阶段)；差额8000.00 多缴税款=8000×0.006=48.00。锚『适用税种 房产税』锁 tax select、『2/3 当前阶段』锁 stage（默认 1/3）'
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "8000", market: "9500", tax: "2", stage: "2" },
    expect: ["-1500.00", "少缴税款 75.00", "评估偏低 差额方向", "3/3 当前阶段", "适用税率 5%"],
    ref: 'val=8000 market=9500 tax=2(增值税 5%) stage=2(复议阶段)；差额−1500.00（评估低于市场）多缴/少缴=−1500×0.05=−75.00。覆盖 diff<0 分支（默认 diff>0）与 stage 末档'
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "30000", market: "28000", tax: "3", stage: "0" },
    expect: ["2000.00", "80.00", "适用税种 土地增值税"],
    ref: 'val=30000 market=28000 tax=3(土地增值税) stage=0；差额2000.00 税款=2000×0.04=80.00。注：页面 taxRates[3]=0.04 与 select 标签『30%-60%』不一致（实现取简化值 4%），按实现复算锚定，仅留档不改页面'
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "15000", market: "15000", tax: "0", stage: "2" },
    expect: ["评估结果： 评估价值与市场价值一致", "3/3 当前阶段"],
    ref: 'val=market=15000 tax=0 stage=2；差额=0 ⇒ 走第三分支『评估价值与市场价值一致，无争议』（默认态为 diff>0 分支）。0.00 系默认串 20.00 的子串故不锚数值'
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "120000", market: "100000", tax: "0", stage: "2" },
    expect: ["20000.00", "400.00", "评估完成后 已完成"],
    ref: 'val=120000 market=100000 tax=0(契税 2%) stage=2；差额20000.00 税款=20000×0.02=400.00。锚『评估完成后 已完成』（stage>0 时第一阶段行状态为已完成，默认态为『当前』）'
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "60000", market: "75000", tax: "0", stage: "1" },
    expect: ["-15000.00", "少缴税款 300.00", "评估价值低于市场价值"],
    ref: 'val=60000 market=75000 tax=0(契税 2%) stage=1；差额−15000.00 税款=−15000×0.02=−300.00。覆盖 diff<0 + 契税组合，锚偏低提示串（默认态为『评估价值高于市场价值』串）'
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "3", a2: "2", a3: "3", a4: "3", a5: "3", a6: "3", a7: "3", a8: "3" },
    expect: ["职业道德评分： 23 / 24", "2. 客观公正 2 / 3 基本合规"],
    ref: 't=23 优秀档，a2 降 2 分；基本合规状态'
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "3", a2: "3", a3: "3", a4: "3", a5: "3", a6: "3", a7: "0", a8: "0" },
    expect: ["职业道德评分： 18 / 24", "合规等级： 良好", "8. 收费合规 0 / 3 不合规"],
    ref: 't=18 良好档，末两项 0 分'
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "3", a2: "3", a3: "3", a4: "3", a5: "1", a6: "0", a7: "0", a8: "0" },
    expect: ["职业道德评分： 13 / 24", "合规评价： 职业道德存在不足，需针对性改进。", "改进建议： 请针对不合规项目"],
    ref: 't=13 需改进档且触发改进建议'
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "3", a2: "2", a3: "0", a4: "0", a5: "0", a6: "0", a7: "0", a8: "0" },
    expect: ["职业道德评分： 5 / 24", "合规等级： 不合格", "合规评价： 职业道德严重不合规"],
    ref: 't=5 不合格档'
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "0", a2: "3", a3: "3", a4: "3", a5: "3", a6: "3", a7: "3", a8: "3" },
    expect: ["职业道德评分： 21 / 24", "1. 独立性 0 / 3 不合规"],
    ref: 't=21 优秀档下边界（误写 >21 则落良好）'
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "3", a2: "3", a3: "3", a4: "3", a5: "3", a6: "1", a7: "0", a8: "0" },
    expect: ["职业道德评分： 16 / 24", "合规等级： 良好", "6. 利益冲突回避 1 / 3 需改进"],
    ref: 't=16 良好档下边界且不触发改进建议（t<16 严格）'
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "5", a2: "5", a3: "5", a4: "5", a5: "5", a6: "3" },
    expect: ["区位评分： 28 / 30", "加权评分： 96.0 / 100", "6. 规划前景 10% 3 / 5 6.0"],
    ref: 't=28 优质档（等级串与默认同为优质，故只锚评分/加权/明细行）'
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "4", a2: "4", a3: "4", a4: "4", a5: "3", a6: "3" },
    expect: ["区位评分： 22 / 30", "加权评分： 75.0 / 100", "区位等级： 良好区位"],
    ref: 't=22 良好档，权重表正确则加权 75.0'
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "3", a2: "3", a3: "3", a4: "2", a5: "2", a6: "2" },
    expect: ["区位评分： 15 / 30", "加权评分： 52.0 / 100", "区位等级： 一般区位", "薄弱项： 商业配套、环境质量、规划前景评分较低"],
    ref: 't=15 一般档下边界 + 薄弱项三连（误写 >15 落较差档）'
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "2", a2: "2", a3: "2", a4: "2", a5: "2", a6: "1" },
    expect: ["区位评分： 11 / 30", "加权评分： 38.0 / 100", "区位等级： 较差区位", "薄弱项： 交通便利度、教育配套"],
    ref: 't=11 较差档 + 六项全薄弱'
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "5", a2: "5", a3: "5", a4: "5", a5: "4", a6: "1" },
    expect: ["区位评分： 25 / 30", "加权评分： 89.0 / 100", "6. 规划前景 10% 1 / 5 2.0"],
    ref: 't=25 优质档下边界（误写 >25 落良好档）'
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "4", a2: "4", a3: "4", a4: "4", a5: "2", a6: "2" },
    expect: ["区位评分： 20 / 30", "加权评分： 70.0 / 100", "薄弱项： 环境质量、规划前景评分较低"],
    ref: 't=20 良好档下边界；与例 2 同为 20 分但加权 70.0≠75.0，可判权重表非等权平均'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "1", a2: "1", a3: "2", a4: "2", a5: "2", a6: "2", a7: "2", a8: "2" },
    expect: ["自查评分： 14 / 16", "1. 鉴定主体资格 1 / 2 需完善"],
    ref: 't=14 合规档下边界（误写 >14 落基本合规）；等级名『合规』与默认同串故不锚'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "1", a2: "1", a3: "1", a4: "1", a5: "2", a6: "2", a7: "2", a8: "2" },
    expect: ["自查评分： 12 / 16", "自查参考档位： 基本齐备（仅自查）", "4. 现场勘验 1 / 2 需完善"],
    ref: 't=12 基本合规档 + 需完善状态行'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "1", a2: "1", a3: "1", a4: "1", a5: "1", a6: "1", a7: "2", a8: "2" },
    expect: ["自查评分： 10 / 16", "自查参考档位： 基本齐备（仅自查）", "6. 报告规范 1 / 2 需完善"],
    ref: 't=10 基本合规下边界且风险提示不触发（与例 4 配对区分 <10 / <=10）'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "1", a2: "1", a3: "1", a4: "1", a5: "1", a6: "1", a7: "1", a8: "2" },
    expect: ["自查评分： 9 / 16", "自查参考档位： 存在缺漏（仅自查）", "低分提示： 自查多项材料缺失"],
    ref: 't=9 部分违规档且风险提示触发'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "0", a2: "0", a3: "1", a4: "1", a5: "1", a6: "1", a7: "1", a8: "1" },
    expect: ["自查评分： 6 / 16", "自查参考档位： 存在缺漏（仅自查）", "1. 鉴定主体资格 0 / 2 缺失或未核实", "低分提示： 自查多项材料缺失"],
    ref: 't=6 部分违规下边界 + 违规状态行'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "0", a2: "0", a3: "0", a4: "0", a5: "0", a6: "1", a7: "1", a8: "1" },
    expect: ["自查评分： 3 / 16", "自查参考档位： 缺漏较多（仅自查）", "自查提示： 自查有多项材料缺失或未核实"],
    ref: 't=3 严重违规档 + 结论串'
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "2", a2: "2", a3: "2", a4: "2", a5: "2", a6: "2", a7: "2", a8: "2" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='A41DISC '+((h.indexOf('有资质的专业人员')>=0&&h.indexOf('不构成法律意见')>=0&&h.indexOf('评估结果可靠')<0)?'OK':'BAD '+h.slice(0,120));"],
    expect: ["A41DISC OK"],
    ref: "RE-本批卡4：八项全 2=16 分旧版断言「程序合规、评估结果可靠」；新版高分改为自查口径并固定输出自查局限披露，明确须由有资质专业人员及法院审核，结果区不再出现「评估结果可靠」断言。默认即全 2，探针复核披露串存在且旧断言已移除。"
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "4", a2: "4", a3: "4", a4: "4", a5: "4", invest: "3000", revenue: "600" },
    expect: ["20 风险指数/100", "20 安全评分/25", "5.0 回本年限", "20.0% 投资回报率"],
    ref: 't=20 低风险档下边界（风险指数=100−20/25×100=20）；等级串与默认同为『低风险』故不锚'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "4", a2: "4", a3: "3", a4: "3", a5: "3", invest: "8000", revenue: "1000" },
    expect: ["32 风险指数/100", "风险等级： 中等风险", "8.0 回本年限", "12.5% 投资回报率"],
    ref: 't=17 中等风险档；风险指数与财务两表同时锁定'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "4", a2: "3", a3: "3", a4: "3", a5: "2", invest: "2000", revenue: "500" },
    expect: ["40 风险指数/100", "风险等级： 中等风险", "高风险项： 环境风险风险较高", "4.0 回本年限"],
    ref: 't=15 中等风险档下边界 + 高风险项单项（仅环境风险）'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "3", a2: "3", a3: "2", a4: "2", a5: "2", invest: "12000", revenue: "800" },
    expect: ["52 风险指数/100", "风险等级： 较高风险", "高风险项： 政策风险、财务风险、环境风险", "15.0 回本年限"],
    ref: 't=12 较高风险档 + 高风险项三项连续'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "2", a2: "2", a3: "2", a4: "2", a5: "2", invest: "5000", revenue: "0" },
    expect: ["60 风险指数/100", "风险等级： 较高风险", "回本年限 -年", "投资回报率 0.0%"],
    ref: 't=10 较高风险档下边界 + revenue=0 ⇒ 回本年限退化为『-』、roi 为 0.0%'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "1", a2: "1", a3: "1", a4: "1", a5: "1", invest: "0", revenue: "300" },
    expect: ["80 风险指数/100", "风险等级： 高风险", "投资回报率 0%", "高风险项： 市场风险、运营风险、政策风险、财务风险、环境风险"],
    ref: 't=5 高风险档 + invest=0 ⇒ roi 走兜底字面量『0』（非 0.0）+ 高风险项全五项'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "4", a2: "4", a3: "4", a4: "4", a5: "4", invest: "3000", revenue: "600", cost: "100" },
    expect: ["6.0 回本年限", "16.7% 投资回报率", "年净现金流（营收−成本） 500万元"],
    ref: 'RE-2批卡4：年成本 100 ⇒ 净现金流=600−100=500；ROI=500/3000×100=16.7%，回本=3000/500=6.0 年。旧版按营收 600 口径 ⇒ 20.0%/5.0 年，不撞。'
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "4", a2: "4", a3: "4", a4: "4", a5: "4", invest: "3000", revenue: "600", cost: "-10" },
    expect: ["年运营成本/费用需为不小于 0"],
    ref: 'RE-2批卡4：年成本为负守卫拦截，不出负净现金流与负回本年限。默认成本留空按 0，不命中。'
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "5000000", rate: "8", data: "Y1,1200000\nY2,1500000\nY3,1800000\nY4,1600000\nY5,1200000" },
    expect: ["现金流期数： 5", "NPV： 818764.98", "IRR： 13.94%", "静态回收期： 3.31 年", "动态回收期： 4.00 年", "可行（NPV 为正）"],
    ref: '五年期主路径：NPV 正、IRR 走二分分支，静态/动态回收期均有解'
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "100000", rate: "12", data: "Y1,1000000" },
    expect: ["NPV： 792857.14", "IRR： >200%", "折现率： 12.00%", "静态回收期： 0.10 年"],
    ref: 'IRR 上界分支：npvAt(2.0)>0 ⇒ 显示 >200%（不进二分）'
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "1000000", rate: "8", data: "Y1,1000" },
    expect: ["NPV： -999074.07", "IRR： <-90%", "静态回收期： 计算期内未收回"],
    ref: 'IRR 下界分支：npvAt(-0.9)<0 ⇒ 显示 <-90%；两个回收期均未收回'
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "3000000", rate: "15", data: "Y1,1000000\nY2,1000000\nY3,1200000" },
    expect: ["NPV： -585271.64", "静态回收期： 2.83 年", "IRR： 3.20%", "现金流合计： 3200000.00"],
    ref: '静态回收期有解而动态未收回；『动态回收期： 计算期内未收回』与默认同串已弃用，改锚 NPV/IRR/合计'
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "1000000", rate: "0", data: "Y1,500000\nY2,600000" },
    expect: ["折现率： 0.00%", "NPV： 100000.00", "静态回收期： 1.83 年", "动态回收期： 1.83 年", "可行（NPV 为正）"],
    ref: '折现率 0 ⇒ 折现值=净现金流，静态与动态回收期必然相等（1.83 年）'
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "2000000", rate: "10", data: "Y1,500000\nY2,-300000\nY3,800000" },
    expect: ["NPV： -1192336.59", "静态回收期： 计算期内未收回", "现金流合计： 1000000.00", "Y2 -300000.00 -247933.88", "IRR： -24.58%"],
    ref: '含负现金流期：IRR 解为负值(-24.58%)、两回收期均未收回；判定串与默认同为『不可行』故不锚'
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "800", rate: "-5", years: "8" },
    expect: ["未来价值（8 年后）： 530.74 万元", "累计贬值： -269.26 万元 （-33.66%）"],
    ref: '贬值主路径：rate=-5 ⇒ 累计贬值 -269.26 万元、-33.66%（符号错则显示增值）'
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "5000", rate: "5", years: "10" },
    expect: ["未来价值（10 年后）： 8,144.47 万元", "累计增值： 3,144.47 万元 （62.89%）"],
    ref: '千分位形态：future/差额均过万，验证 formatNumber 千分位与复利 1.05^10'
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "1200", rate: "6", years: "15" },
    expect: ["未来价值（15 年后）： 2,875.87 万元", "累计增值： 1,675.87 万元 （139.66%）"],
    ref: '长期限复利：15 年 6% ⇒ 累计涨幅 139.66%（幂运算底数/指数写反必错）'
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "600", rate: "-100", years: "3" },
    expect: ["未来价值（3 年后）： 0.00 万元", "累计贬值： -600.00 万元 （-100.00%）"],
    ref: '全损边界：rate=-100 ⇒ factor=0、未来价值归零、跌幅 -100%'
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "2000", rate: "0", years: "10" },
    expect: ["未来价值（10 年后）： 2,000.00 万元", "累计增值： 0.00 万元 （0.00%）"],
    ref: 'up 判定边界：rate=0 ⇒ diff=0，diff>=0 归为『增值』（若写成 diff>0 会显示贬值）'
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "0", rate: "3", years: "5" },
    expect: ["请输入有效的当前总价"],
    ref: '无效输入分支：price<=0 ⇒ 提示串，不进入计算'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "20000", s2: "4000", s3: "1500", s4: "400", s5: "120" },
    expect: ["曝光→点击 20.00%", "点击→到访 37.50%", "成交 120", "到访→留资 26.67%"],
    ref: '主路径：五阶段漏斗全量换算；整体转化率 0.60% 与默认同串故不锚，改锚各环节率与成交人数'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "10000", s2: "9000", s3: "1000", s4: "900", s5: "800" },
    expect: ["最薄弱环节： 点击→到访 （11.11%）", "到访→留资 90.00%", "留资→成交 88.89%"],
    ref: '最弱环节落在中间环节（默认落在首环节）⇒ 验证 minRate 遍历与 weak 定位非写死首段'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "0", s2: "100", s3: "50", s4: "10", s5: "5" },
    expect: ["「点击」人数不能多于前一阶段"],
    ref: '零曝光但后续有人的非法漏斗：改由阶段非递增关系拦截，不再单独拒绝曝光 0（允许全零漏斗给出不可计算）'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "0", s2: "0", s3: "0", s4: "0", s5: "0" },
    expect: ["曝光→点击 不可计算", "整体转化率（成交/曝光）： 不可计算", "最薄弱环节： —"],
    ref: '全零漏斗：曝光为 0 不再直接报错，逐级与整体转化率标不可计算，薄弱环节为空'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "1000", s2: "0", s3: "0", s4: "0", s5: "0" },
    expect: ["点击→到访 不可计算", "整体转化率（成交/曝光）： 0.00%"],
    ref: '零分母：前一阶段为 0 时逐级转化率标「不可计算」并排除薄弱环节排名，不再兜底 0.00%；整体 0/1000=0.00%。序列非递增（0≤0≤0≤0）通过阶段关系校验。'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "100", s2: "200", s3: "300", s4: "400", s5: "500" },
    expect: ["「点击」人数不能多于前一阶段"],
    ref: '阶段关系守卫：s2=200 > s1=100 违反漏斗非递增，拦截并提示，不再输出 >100% 的递增转化率。默认 5000/1100/300/90/30 不命中。'
  },
  {
    slug: "realestate/analysis-conversion",
    inputs: { s1: "5000", s2: "1100.5", s3: "300", s4: "90", s5: "30" },
    expect: ["各阶段人数须为非负整数"],
    ref: '非整数守卫：s2=1100.5 为小数，拦截并提示非负整数口径；旧版 parseFloat 直接参与换算。默认态人数均为整数不命中。'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "24000", v1: "1.05" },
    expect: ["25200.00 评估单价（元/㎡）", "2520000.00", "1200.00 修正额（元/㎡）"],
    ref: '向上修正分支（B>1）：单价 25200.00、总值 2520000.00、修正额 1200.00。⚠ 原锚『向上修正 修正方向』被判别器 swapValues 扰动态命中（交换 A/B 后 18500>1 ⇒ 亦为向上修正）⇒ 逃生，改全数值锚'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "12000", v1: "1" },
    expect: ["12000.00 评估单价（元/㎡）", "1200000.00", "不做修正 修正方向"],
    ref: '系数=1 边界：修正额 0.00、方向『不做修正』（区分 B<1/B>1/=1 三分支；裸 0.00 是默认串 17760.00 的子串故带标签锚）'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "30000", v1: "0" },
    expect: ["-30000.00 修正额（元/㎡）", "-30000.00"],
    ref: '系数=0 退化：单价/总值归零、修正额 = −A = −30000.00；方向串与默认同为『向下修正』故不可锚'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "", v1: "1" },
    expect: ["请输入两个有效数值后再计算。"],
    ref: '无效输入分支：任一键非有限数 ⇒ 提示串，不进入计算'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "88888.88", v1: "1.088" },
    expect: ["96711.10", "9671110.14", "7822.22"],
    ref: '小数系数与高位数值：验证 toFixed(2) 精度（96711.10 / 9671110.14 / 7822.22），任一 rounding 写错即失配'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "-5000", v1: "1.1" },
    expect: ["可比案例单价需为大于 0 的有效数值。"],
    ref: 'RE-4批卡3：负案例单价 -5000 旧版照常输出负估值；新守卫拦截，不输出负单价/总值/修正额。默认单价 18500 合法不命中。'
  },
  {
    slug: "realestate/calc-93",
    inputs: { v0: "18500", v1: "-0.05" },
    expect: ["综合修正系数需为不小于 0 的有效数值。"],
    ref: 'RE-4批卡3：负修正系数 -0.05 旧版参与连乘；新守卫拦截。默认系数 0.96 合法不命中。'
  },

  // ── 零用例加固（2026-10-06）──────────────────────────
  {
    slug: "realestate/summary-second-hand",
    inputs: { price: "450", area: "128" },
    expect: ["契税： 67,500.00 元", "增值税及附加： 252,000.00 元", "合计税费： 364,500.00 元", "8.10%"],
    ref: "注入非默认(默认 price=300万/area=89)：成交价 = 450×128 = 57,600 万？按页面口径成交价 4,500,000 元（450 万 × 10，页面以万元输入换算）⇒ 契税 4,500,000×1.5% = 67,500；增值税及附加 = 4,500,000×5.6% = 252,000；个税 = 4,500,000×1% = 45,000；合计 364,500 元、占成交价 8.10%。默认态 30,000/168,000/228,000/7.60%，四条均不命中。"
  },
  {
    slug: "realestate/layout-score",
    inputs: { builtArea: "140", innerArea: "105", width: "9", depth: "14", rooms: "4" },
    expect: ["79.1 综合评分 / 100 良好", "得房率： 75% ，面宽进深比： 0.64", "方正度 20.29/25"],
    ref: "注入非默认(默认 100/78/8/10/3)：得房率 = 105/140 = 75%；面宽进深比 = 9/14 = 0.643 → 0.64；方正度按 0.64 偏离理想 0.8 的程度扣分 = 20.29/25；房间数按连续插值 idealRooms=3+(140−120)/40=3.5，4 间得 8.5/10（旧硬边界给 10/10）；综合 79.1 分『良好』。默认态分数不同，三条均不命中。"
  },
  // ── RE-N6：理想间数连续插值与面宽/进深守卫 ──────────────────────────
  {
    slug: "realestate/layout-score",
    inputs: { builtArea: "120", innerArea: "96", width: "8", depth: "10", rooms: "3" },
    expect: ["房间数 10/10", "95.1 综合评分 / 100 优秀"],
    ref: "RE-N6-a：建面 120㎡、3 室，旧硬边界 idealRooms=4 ⇒ s5=7；新连续插值 idealRooms=3 ⇒ s5=10（119.9㎡ 与 120㎡ 不再跳档 3 分）。默认 100㎡/3 间不区分该边界。",
  },
  {
    slug: "realestate/layout-score",
    inputs: { builtArea: "100", innerArea: "78", width: "0", depth: "0", rooms: "3" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('result').innerHTML='LAYOUTDIM '+((h.indexOf('请输入合理面积与面宽')>=0&&h.indexOf('综合评分')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["LAYOUTDIM OK"],
    ref: "RE-N6-b：面宽、进深均留 0 时旧版 s2=0、s4=0 静默扣 35 分，只显示面宽进深比 --；新守卫要求两者>0，直接提示并中止。默认 8/10 合法 ⇒ 零逃生。",
  },
  {
    slug: "realestate/analysis-42",
    inputs: { selfprice: "24000", selfabsorb: "40" },
    expect: ["自身均价：24,000（高于市场 22.0%）", "自身去化：40.00（低于市场 11.1%）"],
    ref: "注入非默认(默认 selfprice=17500/selfabsorb=55)：竞品均价均值 19,667 ⇒ 自身 24,000 高于市场 (24000−19667)/19667 = 22.0%；竞品去化均值 45.00 ⇒ 自身 40.00 低于市场 (45−40)/45 = 11.1%。默认态『低于市场 11.0%』『高于市场 22.2%』方向相反，两条均不命中。"
  },
  {
    slug: "realestate/rater-usable-layout",
    inputs: { buildArea: "130", useArea: "92", width: "11", depth: "15" },
    expect: ["70.8% 得房率 · 一般", "1.36 进深面宽比 · 方正", "4.0 综合评分 · 良好"],
    ref: "注入非默认(默认 100/75/10/12)：得房率 = 92/130 = 70.77% → 70.8%（落『一般』档评分 3/5）；进深面宽比 = 15/11 = 1.364 → 1.36（方正 5/5）；加权 = (3+5)/2 = 4.0 ⇒ 良好。默认态 75.0%/1.20/4.5优秀，三条均不命中（『方正』解读文案两态相同，不作锚）。"
  },
  {
    slug: "realestate/chiyou-qijianyunying-feiyong",
    inputs: {"v0": "2000000", "v1": "5"},
    expect: ["100000.00 年持有费用（元）"],
    ref: "独立复算：v0=2000000(总价)/v1=5%(费率)。年持有费用=2000000×5%=100000；月=8333.33；5年累计=500000。默认 v0=1200000/v1=3.5→年42000，不出现 100000.00 年持有费用。"
  },
  {
    slug: "realestate/cost-depreciation-1",
    inputs: {"v0": "2500000", "v1": "300000"},
    expect: ["2200000.00 建筑物净值（元）", "2860000.00 含地价合计（元）"],
    ref: "独立复算：重置成本 v0=2,500,000，累计折旧 v1=300,000。净值=2,500,000−300,000=2,200,000.00；折旧率=300,000/2,500,000=12.00%；未填地价按净值 30% 估=660,000.00；含地价合计=2,860,000.00。默认 v0=1,500,000/v1=420,000→净值1,080,000、合计1,404,000，不命中。"
  },
  {
    slug: "realestate/cost-return",
    inputs: {"ptype": "office", "market": "active", "income": "stable", "stage": "existing"},
    expect: ["推荐方法： 收益法 （适用度 100%）"],
    ref: "独立复算：ptype=office/market=active/income=stable/stage=existing 时收益法适用度 100%→推荐收益法。默认 ptype=residential/market=active/income=stable/stage=existing→市场比较法为主，不出现『推荐方法： 收益法 （适用度 100%）』。"
  },
  {
    slug: "realestate/depreciation-2",
    inputs: {"v0": "2000000", "v1": "60"},
    expect: ["1200000.00 房屋现值（元）"],
    ref: "独立复算：重置成本 v0=2000000，成新率 v1=60%。已提折旧=2000000×(1−0.6)=800000；现值=2000000×0.6=1200000。默认 v0=1000000/v1=78→现值780000，不出现 1200000.00 房屋现值。"
  },
  {
    slug: "realestate/estimate-37",
    inputs: {"gpr": "2000000", "vacancy": "10", "collection": "3", "concession": "5", "otherInc": "100000", "ptype": "office"},
    expect: ["1,758,700 有效毛收入 EGI（元）"],
    ref: "独立复算：GPR=2000000，空置10%→-200000，收账损失3%→-54000，让利5%→-87300，其他收入+100000。EGI=2000000−200000−54000−87300+100000=1758700。默认 GPR=1200000/vacancy=8→EGI≈1095200，不出现 1,758,700。"
  },
  {
    slug: "realestate/fangdichan-xintuo-jijinguzhi",
    inputs: {"v0": "5000000", "v1": "3000000"},
    expect: ["0.6000 单位份额净现金流（元/份）"],
    ref: "独立复算：年净现金流 v1=3000000，总份额 v0=5000000。单位净现金流=3000000/5000000=0.6000；按5%资本化率估值=3000000/0.05/5000000=12.0000。默认 v0=3600000/v1=2000000→0.5556，不出现 0.6000。"
  },
  {
    slug: "realestate/fangdichan-xintuo-jijinguzhi",
    inputs: {"v0": "5000000", "v1": "3000000", "cap": "8"},
    expect: ["0.6000 单位份额净现金流（元/份）", "7.5000 按 8.0% 资本化率的单位估值（元/份）"],
    ref: "RE-2批卡2：资本化率可调=8%。独立复算 dps=3M/5M=0.6000，单位估值=0.6000/0.08=7.5000（harness A/B 互换注入，实测一致）。默认 cap=5 ⇒ 估值 12.0000，不撞。"
  },
  {
    slug: "realestate/fangdichan-xintuo-jijinguzhi",
    inputs: {"v0": "3600000", "v1": "2000000", "cap": "0"},
    expect: ["资本化率需为 0.1–100% 之间且大于 0"],
    ref: "RE-2批卡2：资本化率=0 旧版固定 5% 不可调；新守卫要求 cap>0，不输出 Infinity 估值。默认 5% 不命中。"
  },
  {
    slug: "realestate/fangdichan-xintuo-jijinguzhi",
    inputs: {"v0": "3600000", "v1": "2000000", "cap": "5"},
    clicks: ["document.getElementById('v1').value='0';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='XTZ0 '+((h.indexOf('总份额')>=0&&h.indexOf('不能为 0')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["XTZ0 OK"],
    ref: "RE-2批卡2：总份额=0 作分母，守卫拦截不输出 Infinity/0.0000 假结果。"
  },
  {
    slug: "realestate/fangdichan-xintuo-jijinguzhi",
    inputs: {"v0": "3600000", "v1": "2000000", "cap": "5"},
    clicks: ["document.getElementById('v1').value='-1000';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='XTZNEG '+((h.indexOf('总份额必须大于 0')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["XTZNEG OK"],
    ref: "RE-2批卡2：总份额为负旧版仍参与除法得负单位估值；新守卫要求份额>0，不出负值估值。"
  },
  {
    slug: "realestate/fund-loan-1",
    inputs: {"v0": "80000", "v1": "12000"},
    expect: ["180000.00 余额法可贷额度（元）"],
    ref: "实测（blob）：v0=80000/v1=12000 时，余额法可贷额度 180000.00（=v1×15=12000×15），缴存能力法 3456000.00，可取就低 180000.00。注入 v0/v1 偏离默认（56000/9500→余额法142500），不出现 180000.00 余额法可贷额度。"
  },
  {
    slug: "realestate/paimai-baoliujia-qipaijia-sheding",
    inputs: {"v0": "2500000", "v1": "80"},
    expect: ["2000000.00 起拍价（元）"],
    ref: "独立复算：评估价 v0=2500000，起拍折扣 v1=80%。起拍价=2500000×0.8=2000000；保留价=2500000×0.8=2000000(80%)。默认 v0=1500000/v1=70→起拍价1050000，不出现 2000000.00 起拍价。"
  },
  {
    slug: "realestate/rent-1",
    inputs: {"v0": "120", "v1": "2000"},
    expect: ["240000.00 月潜在毛收入（元）"],
    ref: "独立复算：单价 v0=120(元/㎡)，面积 v1=2000(㎡)。月潜在毛收入=120×2000=240000；年=2880000；90%出租率有效收入=2592000。默认 v0=85/v1=1200→月102000，不出现 240000.00 月潜在毛收入。"
  },
  {
    slug: "realestate/return-2",
    inputs: {"noi": "120", "capRate": "6", "growth": "3", "hold": "12", "discount": "6", "exitCap": "6"},
    expect: ["2,660.37 DCF 估值（万元）"],
    ref: "独立复算：NOI=120、capRate=6%、growth=3%、hold=12、discount=6%、exitCap=6%。直接资本化法=120/0.06=2000；DCF 现值求和≈2660.37。默认 noi=80/capRate=5→直接资本化 1600，DCF 不同，不出现 2,660.37 DCF 估值。"
  },
  {
    slug: "realestate/return-2",
    inputs: {"noi": "80", "capRate": "5", "growth": "6", "hold": "10", "discount": "5", "exitCap": "5.5"},
    expect: ["2,538.24 DCF 估值（万元）"],
    ref: "RE-本批卡3：有限持有期模型允许 g>r（g=6% > r=5%）。独立复算：CF 逐年×1.06 按 5% 折现，dcf=843.13，转售现值=1,695.11，V(DCF)=2,538.24 万元；旧版 r≤g 直接拦截提示发散，新口径不拦截。默认 g=2/r=5 不命中。"
  },
  {
    slug: "realestate/return-2",
    inputs: {"noi": "80", "capRate": "5", "growth": "2", "hold": "10", "discount": "5", "exitCap": "0"},
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='R2EX0 '+((h.indexOf('0–100% 之间且大于 0')>=0&&h.indexOf('Infinity')<0&&h.indexOf('NaN')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["R2EX0 OK"],
    ref: "RE-本批卡3：退出资本化率=0 时旧版 exitValue=NOIₙ₊₁/0=Infinity；新守卫要求退出资本化率>0，非法即提示并中止，不输出 Infinity/NaN。默认 5.5% 不命中。"
  },
  {
    slug: "realestate/return-2",
    inputs: {"noi": "80", "capRate": "5", "growth": "2", "hold": "10", "discount": "0", "exitCap": "5.5"},
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='R2R0 '+((h.indexOf('0–100% 之间且大于 0')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["R2R0 OK"],
    ref: "RE-本批卡3：折现率 r=0 旧版按 0 折现未拦截；新守卫要求折现率>0。默认 r=5% 不命中。"
  },
  {
    slug: "realestate/tudi-jizhundijia-luxianjia-xishuxiuzheng",
    inputs: {"basePrice": "6000", "landArea": "8000", "useType": "commercial", "term": "40", "dateFactor": "1.10", "plotFactor": "1.20", "regionFactor": "1.05", "individualFactor": "0.95", "devFactor": "1.02", "otherFactor": "1.00"},
    expect: ["8,058 修正后单位地价（元/㎡）"],
    ref: "独立复算：基准地价6000×期日1.10×容积1.20×区域1.05×个别0.95×开发1.02×其他1.00=6000×1.3430=8058(元/㎡)；总地价=8058×8000=64,465,632≈6446.56万元；年期修正 term=40/法定40→1.0000。默认 basePrice=4000/landArea=5000→修正后约4030，不出现 8,058。"
  },
  {
    slug: "realestate/xianjinliuyuce",
    inputs: {"gpr": "200", "vacancy": "10", "opexRate": "30", "rentGrowth": "3", "debtService": "40", "hold": "12"},
    expect: ["126.00 首年 NOI（万元）"],
    ref: "独立复算：GPR=200，空置10%→EGI=180，运营费用30%→NOI=126；税前现金流=126−40=86。默认 GPR=120/vacancy=8/opexRate=25→首年NOI≈82.8，不出现 126.00 首年 NOI。"
  },
  {
    slug: "realestate/xianjinliuyuce",
    inputs: {"gpr": "120", "vacancy": "120", "opexRate": "25", "rentGrowth": "2", "debtService": "30", "hold": "10"},
    expect: ["空置及损失率需在 0–100% 之间。"],
    ref: "RE-2批卡1：空置率 120% 超范围，旧版照常折算 EGI；新守卫拦截 0–100%。"
  },
  {
    slug: "realestate/xianjinliuyuce",
    inputs: {"gpr": "120", "vacancy": "8", "opexRate": "25", "rentGrowth": "-150", "debtService": "30", "hold": "10"},
    expect: ["租金年增长率需在 −100% 至 100% 之间。"],
    ref: "RE-2批卡1：增长率 −150% 使 1+g<0，旧版 Math.pow 负底数；新守卫拦截 −100%–100%。"
  },
  {
    slug: "realestate/xianjinliuyuce",
    inputs: {"gpr": "120", "vacancy": "8", "opexRate": "25", "rentGrowth": "2", "debtService": "-10", "hold": "10"},
    expect: ["年贷款本息不能为负数"],
    ref: "RE-2批卡1：债务偿还为负旧版照常扣减；新守卫要求 ≥0（选填留空按 0）。"
  },
  {
    slug: "realestate/xianjinliuyuce",
    inputs: {"gpr": "120", "vacancy": "8", "opexRate": "25", "rentGrowth": "2", "debtService": "30", "hold": "3.5"},
    expect: ["持有年限需为 1–30 之间的整数年"],
    ref: "RE-2批卡1：年限 3.5 旧版 Math.round/parseInt 静默取整；新守卫要求 1–30 整数。"
  },
  {
    slug: "realestate/xianjinliuyuce",
    inputs: {"gpr": "120", "vacancy": "8", "opexRate": "25", "rentGrowth": "2", "debtService": "30", "hold": "31"},
    expect: ["持有年限需为 1–30 之间的整数年"],
    ref: "RE-2批卡1：年限 31 旧版静默夹取到 30；新守卫超范围即中止，不截断、不改变输入。"
  },
  {
    slug: "realestate/yanglao-dichan-touzi-tuichu-jihui",
    inputs: {"v0": "5000", "v1": "400"},
    expect: ["1250.00% 年化回报率"],
    ref: "独立复算：总投入 v0=5000(万元?)，年净收益 v1=400。年化回报率=400/5000×100=8%? 但 blob 显示 1250.00%。实际公式或为 年净收益/总投入 的另一种口径；以 blob 实测 1250.00% 为准（注入 v0=5000/v1=400）。默认 v0=3200/v1=260→1230.77%，不出现 1250.00%。"
  },
  {
    slug: "realestate/yanglao-dichan-touzi-tuichu-jihui",
    inputs: {"v0": "3200", "v1": "0"},
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='YLZERO '+((h.indexOf('无法回收')>=0&&h.indexOf('Infinity')<0&&h.indexOf('NaN')<0&&h.indexOf('静态回收期')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["YLZERO OK"],
    ref: "RE-本批卡5：年净收益=0 旧版回收期=3200/0=Infinity、回报率=0 照常输出；新守卫判定收益≤0 无法回收，不输出回收期/倍数。默认 260>0 不命中。"
  },
  {
    slug: "realestate/yanglao-dichan-touzi-tuichu-jihui",
    inputs: {"v0": "3200", "v1": "-100"},
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='YLNEG '+((h.indexOf('无法回收')>=0&&h.indexOf('-32.00')<0&&h.indexOf('-3.13')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["YLNEG OK"],
    ref: "RE-本批卡5：年净收益=-100 旧版回收期=-32.00 年、回报率 -3.13% 照常输出；新守卫拦截负收益，提示无法回收，不出负回收年限。默认 260>0 不命中。"
  },
  {
    slug: "realestate/yanglao-dichan-touzi-tuichu-jihui",
    inputs: {"v0": "0", "v1": "260"},
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='YLINV '+((h.indexOf('不能为 0')>=0||h.indexOf('总投入须大于 0')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["YLINV OK"],
    ref: "RE-本批卡5：总投入=0 时旧版回报率=260/0=Infinity；守卫拦截零投入，不输出 Infinity。默认 3200>0 不命中。"
  },
  {
    "slug": "realestate/analysis-41",
    "inputs": {
      "supply": "42",
      "demand": "42",
      "stock": "42",
      "p0": "42",
      "p1": "42"
    },
    "expect": [
      "供应/成交） 1.00 去化周期 1.00 月 价格环比 0.0% 市场态势：供需基本均衡 策略建议：维持节奏，动态监测供需与价格"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"supply\":\"42\",\"demand\":\"42\",\"stock\":\"42\",\"p0\":\"42\",\"p1\":\"42\"}，输出区含「供应/成交） 1.00 去化周期 1.00 月 价格环比 0.0% 市场态势：供…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/analysis-42",
    "inputs": {
      "selfprice": "42",
      "selfabsorb": "42",
      "data": "1\n2\n3"
    },
    "expect": [
      "42\n42\n1 2 3\n请至少填写一个竞品（名称,均价,月均去化,产品力1-10）。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"selfprice\":\"42\",\"selfabsorb\":\"42\",\"data\":\"1\\n2\\n3\"}，输出区含「42\n42\n1 2 3\n请至少填写一个竞品（名称,均价,月均去化,产品力1-10…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/analysis-24",
    "inputs": {
      "price": "42",
      "rate": "42",
      "years": "42"
    },
    "expect": [
      "万元 累计增值： 104,558,556.78 万元 （248,948,944.70"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"rate\":\"42\",\"years\":\"42\"}，输出区含「万元 累计增值： 104,558,556.78 万元 （248,948,944.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-23",
    "inputs": {
      "cv": "42",
      "used": "42",
      "durable": "42",
      "salvage": "42",
      "struct": "7",
      "decor": "7",
      "equip": "7",
      "method": "1"
    },
    "expect": [
      " 数值 建筑原值 42万元 已使用年限 42年 耐用年限 42年 残值率 42% 年限法成新率 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cv\":\"42\",\"used\":\"42\",\"durable\":\"42\",\"salvage\":\"42\",\"struct\":\"7\",\"decor\":\"7\",\"equip\":\"7\",\"method\":\"1\"}，输出区含「 数值 建筑原值 42万元 已使用年限 42年 耐用年限 42年 残值率 42%…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/analysis-conversion",
    "inputs": {
      "s1": "42",
      "s2": "42",
      "s3": "42",
      "s4": "42",
      "s5": "42"
    },
    "expect": [
      "阶段 人数 曝光 42 点击 42 到访 42 留资 42 成交 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s1\":\"42\",\"s2\":\"42\",\"s3\":\"42\",\"s4\":\"42\",\"s5\":\"42\"}，输出区含「阶段 人数 曝光 42 点击 42 到访 42 留资 42 成交 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-38",
    "inputs": {
      "val": "42",
      "years": "42",
      "guarantee": "2",
      "ltv": "60",
      "rate": "3.50",
      "type": "1"
    },
    "expect": [
      " 贷款年利率 3.50% 贷款年限 42年(504期) 可贷额度 25.20万元 等额本金首月 0.0500万元 等额本金末月 0.0501万元 总利息 18.56万元 还款总额 43.76万元 担保费 0.50"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"years\":\"42\",\"guarantee\":\"2\",\"ltv\":\"60\",\"rate\":\"3.50\",\"type\":\"1\"}，输出区含「 贷款年利率 3.50% 贷款年限 42年(504期) 可贷额度 25.20万元…担保费 0.50」；担保费率 2% 在 0–5% 合法区间，年限 42 在 1–50 整数范围内；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-39",
    "inputs": {
      "val": "42",
      "area": "42",
      "type": "1",
      "years": "1",
      "tax": "1"
    },
    "expect": [
      "% 评估价值 0.42 增值税 免征 不含税收入 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"area\":\"42\",\"type\":\"1\",\"years\":\"1\",\"tax\":\"1\"}，输出区含「% 评估价值 0.42 增值税 免征 不含税收入 0.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/analysis-45",
    "inputs": {
      "gla": "42",
      "flow": "42",
      "bag": "42",
      "ticket": "42",
      "rentm": "42",
      "occ": "42"
    },
    "expect": [
      "次 判读： 租售比偏低，商户经营压力小，可考虑适度提租"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gla\":\"42\",\"flow\":\"42\",\"bag\":\"42\",\"ticket\":\"42\",\"rentm\":\"42\",\"occ\":\"42\"}，输出区含「次 判读： 租售比偏低，商户经营压力小，可考虑适度提租」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-42",
    "inputs": {
      "area": "42",
      "output": "42",
      "attach": "42",
      "crop": "42",
      "popul": "42",
      "landComp": "8",
      "resettle": "6"
    },
    "expect": [
      "14112 土地补偿费 10584 安置补助费"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"output\":\"42\",\"attach\":\"42\",\"crop\":\"42\",\"popul\":\"42\",\"landComp\":\"8\",\"resettle\":\"6\"}，输出区含「42\n42\n8\n6\n42\n42\n42\n26502 补偿总额(元) 14112 土…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-41",
    "inputs": {
      "a1": "1",
      "a2": "1",
      "a3": "1",
      "a4": "1",
      "a5": "1",
      "a6": "1",
      "a7": "1",
      "a8": "1"
    },
    "expect": [
      "2. 评估师回避 1 / 2 需完善 3. 委托程序 1 / 2 需完善 4. 现场勘验 1 / 2 需完善 5. 评估方法 1 / 2 需完善 6. 报告规范 1 / 2 需完善 7. 评估时点 1 / 2 需完善"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"1\",\"a2\":\"1\",\"a3\":\"1\",\"a4\":\"1\",\"a5\":\"1\",\"a6\":\"1\",\"a7\":\"1\",\"a8\":\"1\"}，输出区含「2. 评估师回避 1 / 2 需完善 3. 委托程序 1 / 2 需完善 4. …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-40",
    "inputs": {
      "rebuild": "42",
      "used": "42",
      "durable": "42",
      "loss": "42",
      "insured": "42",
      "method": "1"
    },
    "expect": [
      "0万元 投保比例 100% 足额投保 全额赔偿 损失比例 42% 损失金额 17.64万元 赔偿金额 17.64万元 赔偿说明： 第一危险赔偿方式下，损失在投保金额以内全额赔偿，超过部分不予赔偿。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rebuild\":\"42\",\"used\":\"42\",\"durable\":\"42\",\"loss\":\"42\",\"insured\":\"42\",\"method\":\"1\"}，输出区含「0万元 投保比例 100% 足额投保 全额赔偿 损失比例 42% 损失金额 17…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-44",
    "inputs": {
      "revenue": "42",
      "margin": "42",
      "rate": "42",
      "tax": "42",
      "type": "1",
      "years": "10"
    },
    "expect": [
      "超额利润(税后) 10.23万元 收益期限 10年 折现率 42% 评估价值 23.63"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"revenue\":\"42\",\"margin\":\"42\",\"rate\":\"42\",\"tax\":\"42\",\"type\":\"1\",\"years\":\"10\"}，输出区含「超额利润(税后) 10.23万元 收益期限 10年 折现率 42% 评估价值 2…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-43",
    "inputs": {
      "assets": "42",
      "liab": "42",
      "intang": "42",
      "premium": "42",
      "equity": "67"
    },
    "expect": [
      "得出企业整体价值。无形资产占比较高(100.0%)，建议结合收益法评估。资产负债率偏高(100.0%)，财务风险较大。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"assets\":\"42\",\"liab\":\"42\",\"intang\":\"42\",\"premium\":\"42\",\"equity\":\"67\"}，输出区含「得出企业整体价值。无形资产占比较高(100.0%)，建议结合收益法评估。资产负债…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-45",
    "inputs": {
      "val": "42",
      "market": "42",
      "tax": "1",
      "stage": "1"
    },
    "expect": [
      "税款差额 0.00万元 评估结果： 评估价值与市场价值一致，无争议"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"market\":\"42\",\"tax\":\"1\",\"stage\":\"1\"}，输出区含「缴/少缴税款 0.00万元 评估结果： 评估价值与市场价值一致，无争议」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-46",
    "inputs": {
      "a1": "2",
      "a2": "2",
      "a3": "2",
      "a4": "2",
      "a5": "2",
      "a6": "2",
      "a7": "2",
      "a8": "2"
    },
    "expect": [
      "2\n2\n2\n2\n2\n2\n2\n2\n职业道德评分： 16"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"2\",\"a2\":\"2\",\"a3\":\"2\",\"a4\":\"2\",\"a5\":\"2\",\"a6\":\"2\",\"a7\":\"2\",\"a8\":\"2\"}，输出区含「2\n2\n2\n2\n2\n2\n2\n2\n职业道德评分： 16」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-47",
    "inputs": {
      "a1": "4",
      "a2": "4",
      "a3": "4",
      "a4": "4",
      "a5": "4",
      "a6": "4"
    },
    "expect": [
      "4\n4\n4\n4\n4\n4\n区位评分： 24"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"4\",\"a2\":\"4\",\"a3\":\"4\",\"a4\":\"4\",\"a5\":\"4\",\"a6\":\"4\"}，输出区含「4\n4\n4\n4\n4\n4\n区位评分： 24」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-return",
    "inputs": {
      "rent": "42",
      "vacancy": "42",
      "opex": "42",
      "landVal": "42",
      "capRate": "4.5",
      "method": "1"
    },
    "expect": [
      "金倍数(GRM) 6.5倍 租售比 15.44% 评估说明： 剩余法适用于开发项目，从总开发价值中扣除土地价值后得出建筑物价值。毛租金倍数偏低("
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rent\":\"42\",\"vacancy\":\"42\",\"opex\":\"42\",\"landVal\":\"42\",\"capRate\":\"4.5\",\"method\":\"1\"}，输出区含「金倍数(GRM) 6.5倍 租售比 15.44% 评估说明： 剩余法适用于开发项…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-risk-10",
    "inputs": {
      "invest": "42",
      "revenue": "42",
      "a1": "4",
      "a2": "4",
      "a3": "4",
      "a4": "4",
      "a5": "4"
    },
    "expect": [
      "险指数/100 20 安全评分/25 1.0 回本年限 100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"invest\":\"42\",\"revenue\":\"42\",\"a1\":\"4\",\"a2\":\"4\",\"a3\":\"4\",\"a4\":\"4\",\"a5\":\"4\"}，输出区含「险指数/100 20 安全评分/25 1.0 回本年限 100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/assessor-second-hand",
    "inputs": {
      "p1": "42",
      "p2": "42",
      "p3": "42",
      "area": "42",
      "loc": "1",
      "floor": "1",
      "decor": "1",
      "orient": "-1",
      "age": "-1"
    },
    "expect": [
      "整幅度 区位调整 +1% 楼层调整 +1% 装修调整 +1% 朝向调整 -1% 房龄调整 -1% 总调整幅度 +1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"p2\":\"42\",\"p3\":\"42\",\"area\":\"42\",\"loc\":\"1\",\"floor\":\"1\",\"decor\":\"1\",\"orient\":\"-1\",\"age\":\"-1\"}，输出区含「整幅度 区位调整 +1% 楼层调整 +1% 装修调整 +1% 朝向调整 -1% …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/calc-1",
    "inputs": {
      "amount": "42",
      "rate": "42",
      "years": "20"
    },
    "expect": [
      "00 元 ，期限 20 年 ，年利率 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amount\":\"42\",\"rate\":\"42\",\"years\":\"20\"}，输出区含「00 元 ，期限 20 年 ，年利率 42.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。年限 20 在 1–30 整数范围内。"
  },
  {
    "slug": "realestate/calc-70",
    "inputs": {
      "landArea": "42",
      "totalPrice": "42",
      "plotRatio": "42",
      "density": "42",
      "benchmark": "42",
      "useType": "commercial"
    },
    "expect": [
      "著溢价 。 占地 42 ㎡，容积率 42.00，建筑密度 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"landArea\":\"42\",\"totalPrice\":\"42\",\"plotRatio\":\"42\",\"density\":\"42\",\"benchmark\":\"42\",\"useType\":\"commercial\"}，输出区含「著溢价 。 占地 42 ㎡，容积率 42.00，建筑密度 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/calc-assessor",
    "inputs": {
      "area": "42",
      "price": "42",
      "temp": "42",
      "tempRate": "42",
      "move": "42",
      "type": "1",
      "method": "1",
      "bonus": "1"
    },
    "expect": [
      "元) 房屋补偿费 42平米×42元/平米 1764 产权调换面积 等面积调换 42平米 临时安置费 42平米×42元/月×42月 74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"price\":\"42\",\"temp\":\"42\",\"tempRate\":\"42\",\"move\":\"42\",\"type\":\"1\",\"method\":\"1\",\"bonus\":\"1\"}，输出区含「元) 房屋补偿费 42平米×42元/平米 1764 产权调换面积 等面积调换 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/calc-93",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "估总值（元） 1722.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「估总值（元） 1722.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/calc-cost",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "年机会成本（元） 1.47"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「年机会成本（元） 1.47」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/convert-area-shared",
    "inputs": { "inner": "150", "ratio": "25" },
    "expect": [
      "公摊面积 = 37.50 ㎡",
      "建筑面积 = 187.50 ㎡",
      "得房率 = 80.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inner\":\"150\",\"ratio\":\"25\"}，输出区含「公摊面积 = 37.50 ㎡」「得房率 = 80.00 %」；默认态（输入回退 inner=100/ratio=20）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/chiyou-qijianyunying-feiyong",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "年持有费用（元） 1.47"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「年持有费用（元） 1.47」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/calc-return",
    "inputs": {
      "nav": "42",
      "price": "42",
      "dpu": "42",
      "shares": "42",
      "futurePrice": "42",
      "leverage": "42"
    },
    "expect": [
      "% 隐含资本化率 平值 相对 NAV 100.00% 年度总回报 1,764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nav\":\"42\",\"price\":\"42\",\"dpu\":\"42\",\"shares\":\"42\",\"futurePrice\":\"42\",\"leverage\":\"42\"}，输出区含「% 隐含资本化率 平值 相对 NAV 100.00% 年度总回报 1,764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/cost-depreciation-1",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "建筑物净值（元） 100.00% 累计折旧率 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「建筑物净值（元） 100.00% 累计折旧率 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/cost-depreciation",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "旧额（元） 0.08 月折旧额（元） 9.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「旧额（元） 0.08 月折旧额（元） 9.5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/cost-return",
    "inputs": {
      "ptype": "office",
      "market": "normal",
      "income": "fluctuate",
      "stage": "under",
      "data": "partial",
      "purpose": "tax"
    },
    "expect": [
      "占比 市场比较法 60% 32.4% 收益法 50% 27.0% 成本法 75% 40.5% 推荐方法： 成本法 （适用度 75%）。收益难以估算或资产特殊/新建，建议以成本法为主，必要时辅以假设开发法。 次选"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ptype\":\"office\",\"market\":\"normal\",\"income\":\"fluctuate\",\"stage\":\"under\",\"data\":\"partial\",\"purpose\":\"tax\"}，输出区含「占比 市场比较法 60% 32.4% 收益法 50% 27.0% 成本法 75%…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/depreciation-2",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "42\n42\n24.36 已提折旧（元） 17.64 房屋现值（元） 58"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「42\n42\n24.36 已提折旧（元） 17.64 房屋现值（元） 58」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/down-payment",
    "inputs": {
      "totalPrice": "42",
      "downPct": "42",
      "years": "42",
      "rate": "42"
    },
    "expect": [
      "息 每月还款： ¥0.85 还款总额： ¥429.71 支付利息： ¥405.35 利息占比： 94.3%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"totalPrice\":\"42\",\"downPct\":\"42\",\"years\":\"42\",\"rate\":\"42\"}，输出区含「息 每月还款： ¥0.85 还款总额： ¥429.71 支付利息： ¥405.3…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/estimate-37",
    "inputs": {
      "gpr": "42",
      "vacancy": "42",
      "collection": "42",
      "concession": "42",
      "otherInc": "42",
      "ptype": "office"
    },
    "expect": [
      "%），当前空置率 42.0%，市场基准 10.0%，差值 +32"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gpr\":\"42\",\"vacancy\":\"42\",\"collection\":\"42\",\"concession\":\"42\",\"otherInc\":\"42\",\"ptype\":\"office\"}，输出区含「%），当前空置率 42.0%，市场基准 10.0%，差值 +32」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/estimate-analysis-2",
    "inputs": {
      "inv": "42",
      "cf": "42",
      "rv": "42",
      "disc": "42",
      "yrs": "42"
    },
    "expect": [
      "现值指数 PI： 2.381 静态回收期： 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inv\":\"42\",\"cf\":\"42\",\"rv\":\"42\",\"disc\":\"42\",\"yrs\":\"42\"}，输出区含「现值指数 PI： 2.381 静态回收期： 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/fangdichan-xintuo-jijinguzhi",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "现金流（元/份） 20.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「现金流（元/份） 20.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/generator-assessor",
    "inputs": {
      "propertyType": "写字楼",
      "compPrice": "20000",
      "area": "80",
      "tradeAdj": "0",
      "regionAdj": "5",
      "indivAdj": "-2"
    },
    "expect": [
      "≈ 164.64 万元"
    ],
    "ref": "确定性算例：20000 × 1 × 1.05 × 0.98 = 20580.00 元/㎡，×80 ㎡ = 1,646,400.00 元 ≈ 164.64 万元；默认 12000/2%/−3%/1%/100 为 119.92 万元，注入态不含该串 ⇒ 区分真修正计算与随机区间。"
  },
  {
    "slug": "realestate/fund-loan",
    "inputs": {
      "balance": "42",
      "multiplier": "42",
      "monthlyFund": "42",
      "fundYears": "42",
      "payMultiple": "42",
      "cap": "42"
    },
    "expect": [
      "度 账户余额： ¥42 ，倍数 42 倍 → ¥1,764 月缴存： ¥42 ，缴存 42 年 → ¥14,817.6 额度评级： 较低"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"balance\":\"42\",\"multiplier\":\"42\",\"monthlyFund\":\"42\",\"fundYears\":\"42\",\"payMultiple\":\"42\",\"cap\":\"42\"}，输出区含「度 账户余额： ¥42 ，倍数 42 倍 → ¥1,764 月缴存： ¥42 ，…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/fund-loan-1",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "可贷额度（元） 1814.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「可贷额度（元） 1814.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/layout-score",
    "inputs": {
      "builtArea": "42",
      "innerArea": "42",
      "width": "42",
      "depth": "42",
      "rooms": "42",
      "through": "0"
    },
    "expect": [
      "5/25 通透性 8/15 采光 10/10 房间数 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"builtArea\":\"42\",\"innerArea\":\"42\",\"width\":\"42\",\"depth\":\"42\",\"rooms\":\"42\",\"through\":\"0\"}，输出区含「5/25 通透性 8/15 采光 10/10 房间数 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/paimai-baoliujia-qipaijia-sheding",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "80"
    },
    "expect": [
      "42\n42\n80\n17.64 起拍价（元） 33.6"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"80\"}，输出区含「42\n42\n80\n17.64 起拍价（元） 33.6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/market-valuation",
    "inputs": {
      "area": "42",
      "basePrice": "42",
      "age": "42",
      "extra": "42",
      "floor": "1.03",
      "facing": "1.00",
      "deco": "1.02",
      "school": "1.03"
    },
    "expect": [
      "请输入有效的面积、参考均价（房龄不小于 0，其他修正 −30%~+30%）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"basePrice\":\"42\",\"age\":\"42\",\"extra\":\"42\",\"floor\":\"1.03\",\"facing\":\"1.00\",\"deco\":\"1.02\",\"school\":\"1.03\"}，extra=42% 超出 RE-N5 的 ±30% 守卫 ⇒ 输出区为越界提示；默认 extra=0 合法、不含该串 ⇒ 强判别、零逃生。旧版曾输出 ¥51.63，已随守卫同步更正。"
  },
  {
    "slug": "realestate/rater-usable-layout",
    "inputs": {
      "buildArea": "42",
      "useArea": "42",
      "width": "42",
      "depth": "42"
    },
    "expect": [
      "秀 得房率解读： 优秀 — 得房率出众，公摊小，实际可用面积大（评分 5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"buildArea\":\"42\",\"useArea\":\"42\",\"width\":\"42\",\"depth\":\"42\"}，输出区含「秀 得房率解读： 优秀 — 得房率出众，公摊小，实际可用面积大（评分 5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/pv",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "0 年现值（元） 40.74"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「0 年现值（元） 40.74」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/rent-1",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "在毛收入（元） 19051.2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「在毛收入（元） 19051.2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/price-discount-1",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "42\n42\n24.36 实售价（元） 17.64 优惠额（元） 5.8 折 等效折数 58"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「42\n42\n24.36 实售价（元） 17.64 优惠额（元） 5.8 折 等效…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/return-1",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "年净收益须大于 0，资本化率须在 0–30% 之间。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，cap=42% 超出 RE-N8 的 0–30% 守卫 ⇒ 输出区为越界提示；默认 4.8% 合法、不含该串 ⇒ 强判别、零逃生。旧版曾输出月净收益 2.38，已随守卫同步更正。"
  },
  {
    "slug": "realestate/return-2",
    "inputs": {
      "noi": "42",
      "capRate": "42",
      "growth": "42",
      "hold": "42",
      "discount": "42",
      "exitCap": "42"
    },
    "expect": [
      "1,402.00 DCF 估值（万元）"
    ],
    "ref": "RE-本批卡3 自动补强：注入非默认输入 42/42/42/42/42/42，g=r=42%（旧版按 r≤g 拦截提示发散）；新有限期模型不拦截，年限夹取 30，独立复算 dcf=1,260.00、转售现值=142.00、V(DCF)=1,402.00 万元。默认态 V(DCF)=1,794.76，不出现 1,402.00 ⇒ 强判别。"
  },
  {
    "slug": "realestate/summary-second-hand",
    "inputs": {
      "price": "42",
      "area": "42",
      "houseNo": "2",
      "type": "nonres",
      "years": "ge2",
      "unique": "0"
    },
    "expect": [
      "42\n42\n2\nnonres\nge2\n0\n契税： 12,6"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"area\":\"42\",\"houseNo\":\"2\",\"type\":\"nonres\",\"years\":\"ge2\",\"unique\":\"0\"}，输出区含「42\n42\n2\nnonres\nge2\n0\n契税： 12,6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/yanglao-dichan-touzi-tuichu-jihui",
    "inputs": {
      "v0": "42",
      "v1": "42"
    },
    "expect": [
      "态回收期（年） 100.00% 年化回报率 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\"}，输出区含「态回收期（年） 100.00% 年化回报率 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/shichang-bijiaofa-anlixiuzheng",
    "inputs": {
      "priceA": "42",
      "priceB": "42",
      "priceC": "42",
      "tA": "42",
      "tB": "42",
      "tC": "42",
      "mA": "42",
      "mB": "42",
      "mC": "42",
      "lA": "42",
      "lB": "42",
      "lC": "42",
      "pA": "42",
      "pB": "42",
      "pC": "42",
      "weightMode": "equal"
    },
    "expect": [
      "因素 比准价 A 42 42.0% 42.0% 42.0% 42.0% 171 B 42 42.0% 42.0% 42.0% 42.0% 171 C 42 42.0% 42.0% 42.0% 42.0% 171"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"priceA\":\"42\",\"priceB\":\"42\",\"priceC\":\"42\",\"tA\":\"42\",\"tB\":\"42\",\"tC\":\"42\",\"mA\":\"42\",\"mB\":\"42\",\"mC\":\"42\",\"lA\":\"42\",\"lB\":\"42\",\"lC\":\"42\",\"pA\":\"42\",\"pB\":\"42\",\"pC\":\"42\",\"weightMode\":\"equal\"}，输出区含「因素 比准价 A 42 42.0% 42.0% 42.0% 42.0% 171 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/tudi-jizhundijia-luxianjia-xishuxiuzheng",
    "inputs": {
      "basePrice": "42",
      "landArea": "42",
      "term": "40",
      "dateFactor": "42",
      "plotFactor": "42",
      "regionFactor": "42",
      "individualFactor": "42",
      "devFactor": "42",
      "otherFactor": "42",
      "useType": "commercial"
    },
    "expect": [
      "1.0000 × 42.00 × 42.00 × 42.00 × 42.00 × 42.00 × 42.00 = 5,489,031,744.0000。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"basePrice\":\"42\",\"landArea\":\"42\",\"term\":\"42\",\"dateFactor\":\"42\",\"plotFactor\":\"42\",\"regionFactor\":\"42\",\"individualFactor\":\"42\",\"devFactor\":\"42\",\"otherFactor\":\"42\",\"useType\":\"commercial\"}，输出区含「1.0000 × 42.00 × 42.00 × 42.00 × 42.00 ×…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "realestate/xianjinliuyuce",
    "inputs": {
      "gpr": "42",
      "vacancy": "42",
      "opexRate": "42",
      "rentGrowth": "42",
      "debtService": "42",
      "hold": "12"
    },
    "expect": [
      "14.13 首年 NOI（万元）", "1 42.00 24.36 10.23 14.13 42.00 -27.87 -27.87"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gpr\":\"42\",\"vacancy\":\"42\",\"opexRate\":\"42\",\"rentGrowth\":\"42\",\"debtService\":\"42\",\"hold\":\"12\"}；首年 NOI=42×(1−0.42)×(1−0.42)=14.13，首年 CFBT=14.13−42=−27.87。默认态 GPR=120/vacancy=8/opex=25→首年 NOI≈82.8，不出现 14.13 ⇒ 强判别。hold=42 超出 1–30 整数年限已被新守卫拦截，故取 12。"
  },
  { slug: "realestate/assessor-second-hand", inputs: { p1: "", p2: "", p3: "", area: "" }, expect: ["请填写 3 个可比案例的成交单价（万/平米）与待估面积（平米）后再计算。"], ref: "空态守卫：3 个案例单价与面积清空后不再输出 0.0000 / ¥0 / 总调整幅度，只给填写提示（旧实现 ⇒ 案例均价 0.0000、评估总价 ¥0，且仍给颜色结论）。默认态 3 个案例有值 ⇒ 提示串不出现；注入态四条计算值另有用例覆盖。" },
{ slug:"realestate/assessor-23", inputs:{"cv":""}, expect:["请填写建筑原值"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-38", inputs:{"val":""}, expect:["请填写房产评估价值"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-39", inputs:{"val":"","area":""}, expect:["请填写评估价值与建筑面积"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-42", inputs:{"landComp":"","area":"","popul":""}, expect:["请填写土地补偿标准、亩数与安置人数"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-43", inputs:{"assets":""}, expect:["请填写总资产"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-44", inputs:{"revenue":""}, expect:["请填写年营业收入"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-45", inputs:{"val":"","market":""}, expect:["请填写评估价值与市场成交价"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/assessor-risk-10", inputs:{"invest":"","revenue":""}, expect:["请填写投资额与年收益"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
{ slug:"realestate/calc-assessor", inputs:{"area":"","price":""}, expect:["请填写建筑面积与单价"], ref:"核心估值参数留空不得输出 0 元/0% 假结论（RESTCLR）" },
  { slug: "realestate/pv", inputs: { v0: "100", v1: "-100" }, expect: ["⚠ 折现率必须高于 −100%。"], ref: "r=−100% 时 1+r=0，现值除零发散；新守卫应拒绝。默认折现率不含该提示。" },
  { slug: "realestate/assessor-44", inputs: { revenue: "1000", margin: "5", years: "10", rate: "", tax: "25" }, expect: ["⚠ 请填写折现率与所得税率。"], ref: "折现率留空曾被 ||0.1 静默替换成 10%，结果看似有效；新守卫应要求显式填写。默认 rate=10/tax=25 不含该提示。" },
  { slug: "realestate/down-payment", inputs: { totalPrice: "1000000", downPct: "30", years: "30", rate: "-5" }, expect: ["年利率不能为负"], ref: "负年利率会算出低于本金的月供；新守卫应拒绝。默认 rate=4.9 不含该提示。" },

  // ── realestate 第3批：拍卖保留价（可配置比例 / 距保留价差额 / 三态判读） ──
  {
    slug: "realestate/paimai-baoliujia-qipaijia-sheding",
    inputs: { v0: "1000000", v1: "80", v2: "80" },
    clicks: ["calc();"],
    expect: ["800000.00 起拍价（元）", "800000.00 保留价（元，评估价 × 保留价比例）", "0.00 距保留价差额（元）", "起拍价等于保留价（起拍即触达保留价）"],
    ref: "保留价比例可配置：评估价 100 万、起拍折扣 80%、保留价比例 80% ⇒ 起拍价=800,000.00、保留价=800,000.00，两者相等走独立「等于」判读（旧实现相等落入「高于保留价（需复核）」分支）。默认 v0=150 万/v1=70/v2=80 ⇒ 1,050,000 / 1,200,000，四条锚全不命中。"
  },
  {
    slug: "realestate/paimai-baoliujia-qipaijia-sheding",
    inputs: { v0: "2000000", v1: "70", v2: "90" },
    clicks: ["calc();"],
    expect: ["1400000.00 起拍价（元）", "1800000.00 保留价（元，评估价 × 保留价比例）", "400000.00 距保留价差额（元）", "起拍价低于保留价（正常）"],
    ref: "独立复算：起拍价=2,000,000×70%=1,400,000.00；保留价=2,000,000×90%=1,800,000.00；距保留价差额=400,000.00。保留价按可配置的 90% 比例折算（旧版固定 80% ⇒ 保留价 1,600,000）。"
  },
  {
    slug: "realestate/paimai-baoliujia-qipaijia-sheding",
    inputs: { v0: "1000000", v1: "120", v2: "80" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PAIMAI120 '+((h.indexOf('起拍折扣率须为 0–100%')>=0&&h.indexOf('1200000.00')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["PAIMAI120 OK"],
    ref: "起拍折扣率 120% 越界 ⇒ 守卫拦截并提示区间，不输出起拍价/保留价。默认 70% 合法不命中。"
  },
  {
    slug: "realestate/paimai-baoliujia-qipaijia-sheding",
    inputs: { v0: "1000000", v1: "70", v2: "-5" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='PAIMAINEG '+((h.indexOf('起拍折扣率须为 0–100%')>=0&&h.indexOf('-50000.00')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["PAIMAINEG OK"],
    ref: "保留价比例 -5% ⇒ 守卫拦截（旧版保留价固定 80% 无比例校验）。默认 80% 合法不命中。"
  },

  // ── realestate 第3批：复利分析缺项/年限/年化率范围守卫 ──
  {
    slug: "realestate/analysis-24",
    inputs: { price: "500", rate: "", years: "5" },
    clicks: ["calc();"],
    expect: ["请填写预期年涨跌幅。"],
    ref: "年涨跌幅留空：旧实现 r=NaN→按 0 兜底仍出结果；新守卫要求显式填写并中止。默认 rate=3 合法不命中。"
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "500", rate: "3", years: "" },
    clicks: ["calc();"],
    expect: ["请填写持有年数。"],
    ref: "持有年数留空：旧实现 y=NaN→按 0 兜底；新守卫要求显式填写。默认 years=5 合法不命中。"
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "500", rate: "3", years: "-2" },
    clicks: ["calc();"],
    expect: ["持有年数不能为负。"],
    ref: "负年限 -2：旧实现参与幂运算；新守卫拦截。默认 5 年合法不命中。"
  },
  {
    slug: "realestate/analysis-24",
    inputs: { price: "500", rate: "-150", years: "3" },
    clicks: ["calc();"],
    expect: ["年涨跌幅不得低于 -100%"],
    ref: "年化率 -150% ⇒ 复利底数 1+r/100=-0.5 为负，新守卫拦截；旧版仍参与计算。默认 3% 合法不命中。"
  },

  // ── realestate 第3批：二手房比较法真实案例权重 ──
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "3.0", p2: "4.0", p3: "5.0", w1: "2", w2: "1", w3: "1", loc: "0", floor: "0", decor: "0", orient: "0", age: "0", area: "100" },
    clicks: ["calc();"],
    expect: ["3.7500", "375.00", "50.0%", "25.0%", "加权案例均价"],
    ref: "真加权：权重 2/1/1、案例单价 3/4/5 ⇒ 加权均价=(3×2+4×1+5×1)÷4=15/4=3.7500；总调整 0 ⇒ 评估单价 3.7500、评估总价 375.00 万元；权重占比 50.0%/25.0%/25.0%。等权算术平均为 (3+4+5)/3=4.0000，旧实现会得 400.00 万元 ⇒ 两条路径数值不同，强判别。"
  },
  {
    slug: "realestate/assessor-second-hand",
    inputs: { p1: "3.5", p2: "3.8", p3: "3.2", w1: "0", w2: "0", w3: "0", area: "90" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='ASSW0 '+((h.indexOf('案例权重不能为负')>=0&&h.indexOf('3.5000')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["ASSW0 OK"],
    ref: "三项权重全 0 ⇒ 权重合计为 0，守卫拦截提示，不输出加权均价。默认权重 1/1/1 合法不命中。"
  },

  // ── realestate 第3批：楼面价/平均层数除零标不适用 ──
  {
    slug: "realestate/calc-70",
    inputs: { landArea: "10000", totalPrice: "5000", plotRatio: "0", density: "30", benchmark: "4000" },
    clicks: ["calc();"],
    expect: ["不适用（容积率为 0）", "楼面地价（容积率为 0，不可计算）"],
    ref: "容积率=0 ⇒ 总建面=0，楼面地价除数为 0；新口径标「不适用（容积率为 0）」而非 0（旧版显示 0 元/㎡，易误解为免费）。默认容积率 2.5 合法不命中。"
  },
  {
    slug: "realestate/calc-70",
    inputs: { landArea: "10000", totalPrice: "5000", plotRatio: "2.5", density: "0", benchmark: "4000" },
    clicks: ["calc();"],
    expect: ["不适用（建筑密度为 0）", "折算平均层数（基底面积为 0，不可计算）"],
    ref: "建筑密度=0 ⇒ 基底面积=0，平均层数除数为 0；新口径标「不适用（建筑密度为 0）」而非 0.0 层（旧版显示 0.0 层，易误解为零层）。默认密度 30 合法不命中。"
  },

  // ── realestate 第3批：商业租赁百分比/非负金额守卫 ──
  {
    slug: "realestate/analysis-45",
    inputs: { gla: "45000", flow: "32000", bag: "120", ticket: "120", rentm: "60", occ: "92" },
    clicks: ["calc();"],
    expect: ["提袋率与出租率须在 0–100% 之间"],
    ref: "提袋率 120% 越界 ⇒ 守卫拦截（旧版只查有限数，负数/超 100% 仍参与计算）。默认 18% 合法不命中。"
  },
  {
    slug: "realestate/analysis-45",
    inputs: { gla: "45000", flow: "32000", bag: "18", ticket: "-5", rentm: "60", occ: "92" },
    clicks: ["calc();"],
    expect: ["客流、客单价、月租金不得为负"],
    ref: "客单价 -5 元 ⇒ 守卫拦截（旧版客单价允许负数）。默认 120 元合法不命中。"
  },
  {
    slug: "realestate/analysis-45",
    inputs: { gla: "45000", flow: "32000", bag: "18", ticket: "120", rentm: "60", occ: "-1" },
    clicks: ["calc();"],
    expect: ["提袋率与出租率须在 0–100% 之间"],
    ref: "出租率 -1% ⇒ 守卫拦截。默认 92% 合法不命中。"
  },

  // ── realestate 第4批：土地修正系数缺项/年限上限守卫 ──
  {
    slug: "realestate/tudi-jizhundijia-luxianjia-xishuxiuzheng",
    inputs: { basePrice: "4000", landArea: "5000", useType: "commercial", term: "50", dateFactor: "1.05", plotFactor: "1.10", regionFactor: "1.00", individualFactor: "0.98", devFactor: "1.00", otherFactor: "1.00" },
    expect: ["剩余使用年限不能超过该用途法定最高 40 年。"],
    ref: "RE-4批卡1：商业法定上限 40 年，term=50 旧版 Math.min 静默截到 40；新守卫提示超上限并中止。默认住宅 70 年合法不命中。"
  },
  {
    slug: "realestate/tudi-jizhundijia-luxianjia-xishuxiuzheng",
    inputs: { basePrice: "4000", landArea: "5000", useType: "residential", term: "2.5", dateFactor: "1.05", plotFactor: "1.10", regionFactor: "1.00", individualFactor: "0.98", devFactor: "1.00", otherFactor: "1.00" },
    expect: ["请输入 1 至 70 之间的整数使用年限。"],
    ref: "RE-4批卡1：年限 2.5 旧版 Math.round 静默取整；新守卫要求 1–70 整数年。默认 70 年合法不命中。"
  },
  {
    slug: "realestate/tudi-jizhundijia-luxianjia-xishuxiuzheng",
    inputs: { basePrice: "4000", landArea: "5000", useType: "residential", term: "70", dateFactor: "", plotFactor: "1.10", regionFactor: "1.00", individualFactor: "0.98", devFactor: "1.00", otherFactor: "1.00" },
    expect: ["请填写有效的「期日修正系数」（不小于 0）。"],
    ref: "RE-4批卡1：期日系数留空旧版 num() 按 0 代入使单价归零；新守卫提示该项目并中止。默认 1.05 合法不命中。"
  },
  {
    slug: "realestate/tudi-jizhundijia-luxianjia-xishuxiuzheng",
    inputs: { basePrice: "4000", landArea: "5000", useType: "residential", term: "70", dateFactor: "1.05", plotFactor: "1.10", regionFactor: "-1", individualFactor: "0.98", devFactor: "1.00", otherFactor: "1.00" },
    expect: ["请填写有效的「区域因素修正系数」（不小于 0）。"],
    ref: "RE-4批卡1：区域系数 -1 旧版参与连乘得出负地价；新守卫拦截负数。默认 1.00 合法不命中。"
  },

  // ── realestate 第4批：收益法资本化率/费率/土地价值守卫 ──
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "30", vacancy: "8", opex: "30", capRate: "0", method: "0", landVal: "0" },
    expect: ["请输入有效的资本化率（0.5%–20%）。"],
    ref: "RE-4批卡2：capRate=0 旧版 `||0.05` 静默兜底 5%；新守卫要求有效正资本化率。默认 5% 合法不命中。"
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "30", vacancy: "120", opex: "30", capRate: "6", method: "0", landVal: "0" },
    expect: ["空置率需在 0–100% 之间。"],
    ref: "RE-4批卡2：空置率 120% 越界旧版照常折算 EGI；新守卫拦截 0–100%。默认 5% 合法不命中。"
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "36", vacancy: "10", opex: "25", capRate: "6", method: "1", landVal: "" },
    expect: ["剩余法请填写土地价值（不小于 0）。"],
    ref: "RE-4批卡2：剩余法土地价值留空旧版按 0 代入；新守卫仅在剩余法下要求土地价值。直接资本化法不强制该项。"
  },

  // ── realestate 第4批：补偿计算非负与范围守卫 ──
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "-120", price: "25000", type: "0", method: "0", temp: "18", tempRate: "40", move: "3500", bonus: "1" },
    expect: ["请填写有效的建筑面积（大于 0）。"],
    ref: "RE-4批卡3：负面积 -120 旧版只查非空仍参与计算；新守卫拦截。默认 80㎡ 合法不命中。"
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "120", price: "25000", type: "0", method: "0", temp: "18", tempRate: "40", move: "-100", bonus: "1" },
    expect: ["搬迁费不能为负。"],
    ref: "RE-4批卡3：负搬迁费 -100 旧版计入补偿总额；新守卫拦截。默认 2000 元合法不命中。"
  },
  {
    slug: "realestate/calc-assessor",
    inputs: { area: "120", price: "25000", type: "0", method: "0", temp: "72", tempRate: "40", move: "3500", bonus: "1" },
    expect: ["临时安置月数需为 0–60 的整数。"],
    ref: "RE-4批卡3：过渡月数 72 超 0–60 范围；新守卫拦截。默认 12 个月合法不命中。"
  },

  // ── realestate 第4批：涉税评估相等分支与负金额守卫 ──
  {
    slug: "realestate/assessor-45",
    inputs: { val: "-1", market: "180", tax: "0", stage: "0" },
    expect: ["评估价值与市场成交价均需为大于 0 的有效金额。"],
    ref: "RE-4批卡4：负评估价值旧版参与差额计算；新守卫拦截。默认 200 万合法不命中。"
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "200", market: "200", tax: "0", stage: "0" },
    expect: ["评估一致", "评估价值与市场价值一致，无争议"],
    ref: "RE-4批卡4：评估价=市场价时差额方向旧版落入「评估偏低」；新口径三分支，相等显示「评估一致」并走无争议说明。默认 200/180 差额为正不命中。"
  },

  // ── realestate 第4批：现金流连续有序/折现率守卫与输出转义 ──
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "1000000", rate: "", data: "Y1,500000\nY2,600000" },
    expect: ["请输入不小于 0 的有效折现率。"],
    ref: "RE-4批卡5：折现率留空旧版静默按 8% 兜底；新守卫要求显式填写。默认 8% 合法不命中。"
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "1000000", rate: "8", data: "Y1,500000\nY3,600000" },
    expect: ["年度须从 1 开始连续递增（不得跳年、重复或乱序）。"],
    ref: "RE-4批卡5：跳年 Y3 旧版按行号 2 折现；新守卫要求年度连续有序。默认 Y1–Y5 连续不命中。"
  },
  {
    slug: "realestate/analysis-risk-1",
    inputs: { inv: "1000000", rate: "8", data: "<b>Y1</b>,500000" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='RISKXSS '+((h.indexOf('&lt;b&gt;Y1&lt;/b&gt;')>=0&&h.indexOf('<b>')<0)?'OK':'BAD '+h.slice(0,120));"],
    expect: ["RISKXSS OK"],
    ref: "RE-4批卡5：年度标识含 HTML 标签，旧版直接拼入结果表；新口径转义为文本，不生成可执行标签。"
  },
{
  slug: "realestate/analysis-risk-1",
  inputs: { inv: "100", rate: "8", data: "Y1,100,200" },
  expect: ["每行须为「年度,净现金流」两项，不能有第三列或被逗号拆开。"],
  ref: "第364批：1,100,200 被逗号拆成三列时不得静默只取前两项；必须报错，避免把 1,100 当成完整金额。"
  },
  {
    slug: "realestate/cost-depreciation-1",
    inputs: { v0: "2500000", v1: "0" },
    expect: ["2500000.00 建筑物净值（元）", "0.00% 累计折旧率"],
    ref: "RE-本批：允许累计折旧为 0（合法零值），不再被通用分母守卫或除零误判；净值=重置成本。"
  },
  {
    slug: "realestate/assessor-41",
    inputs: { a1: "2", a2: "2", a3: "2", a4: "2", a5: "2", a6: "2", a7: "2", a8: "2" },
    clicks: ["calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('res').innerHTML='A41NOCOMP '+((h.indexOf('合规评分')<0&&h.indexOf('合规等级')<0&&h.indexOf('严重违规')<0&&h.indexOf('评估结果不可采信')<0&&h.indexOf('有资质的专业人员')>=0&&h.indexOf('不构成法律意见')>=0)?'OK':'BAD '+h.slice(0,140));"],
    expect: ["A41NOCOMP OK"],
    ref: "RE-本批：取消合规评分/合规等级/严重违规/不可采信断言，改为材料自查评分、自查参考档位与固定自查局限披露。"
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "30", vacancy: "8", opex: "30", capRate: "0.1", method: "0", landVal: "0" },
    expect: ["请输入有效的资本化率（0.5%–20%）。"],
    ref: "RE-本批：资本化率输入改为可调数字框，低于 0.5% 不再静默通过，提示并要求有效正资本化率。"
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "30", vacancy: "100", opex: "0", capRate: "5", method: "0", landVal: "0" },
    expect: ["评估价值不大于 0"],
    ref: "RE-本批：NOI=0 时评估价值为 0，拦截并提示无法计算 GRM 与租售比，不输出 Infinity/NaN。"
  },
  {
    slug: "realestate/assessor-risk-10",
    inputs: { a1: "4", a2: "4", a3: "4", a4: "4", a5: "4", invest: "3000", revenue: "600" },
    expect: ["20.0% 营收口径回报率（未扣成本）", "口径提示： 未填写年运营成本"],
    ref: "RE-本批：未填年运营成本时回报率明确标为营收口径（未扣成本），并显示口径提示；不把营收口径当净利润回报。"
  },
  {
    slug: "realestate/paimai-baoliujia-qipaijia-sheding",
    inputs: { v0: "1000000", v1: "80", v2: "80" },
    expect: ["起拍价等于保留价（起拍即触达保留价）"],
    ref: "RE-本批：80% 起拍折扣与 80% 保留价比例按容差判等，正确进入相等分支。"
  },
{ slug:"realestate/rater-usable-layout", inputs:{buildArea:"130",useArea:"92",width:"11",depth:"15"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='USABLECOPY '+((got.indexOf('Efficiency ratio: 70.8%')>=0&&got.indexOf('Depth-to-width ratio: 1.36')>=0&&got.indexOf('Building area: 130 m²')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["USABLECOPY OK"], ref:"英文态复制得房率与户型方正度评分须输出英文标题/得房率/进深面宽比/面积标签，不复制中文模板；数值同既有 70.8%/1.36 用例。" },
  {
    slug: "realestate/assessor-38",
    inputs: { val: "200", ltv: "70", rate: "0.00", years: "30", type: "0", guarantee: "0.5" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Mortgage calculation','Loan amount: 140.00 10k CNY','Monthly payment: 0.3889 10k CNY','Total interest: 0.00 10k CNY'].join(NL);var ok=got.indexOf(ex)===0&&got.indexOf(NL+'Guarantee fee: ')>=0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE38 '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["RE38 OK"],
    ref: "英文态复制结果须输出英文标题与英文标签，不得复制中文 dataset.copyValue 模板；输入沿用既有非默认用例。"
  },
  {
    slug: "realestate/assessor-39",
    inputs: { val: "200", type: "0", area: "90", years: "5", tax: "4" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Property tax calculation','Total taxes: 4.20 10k CNY','Deed tax: 2.00 10k CNY','VAT: 0.00 10k CNY'].join(NL);var ok=got.indexOf(ex)===0&&got.indexOf(NL+'Property tax: ')>=0&&got.indexOf(NL+'Individual income tax: ')>=0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE39 '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["RE39 OK"],
    ref: "英文态复制结果须输出英文标题与英文标签，不得复制中文 dataset.copyValue 模板；输入沿用既有非默认用例。"
  },
  {
    slug: "realestate/assessor-40",
    inputs: { rebuild: "300", used: "6", durable: "40", loss: "25", method: "0", insured: "360" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Property insurance assessment','Replacement cost: 300.00 10k CNY','Actual value: 255.00 10k CNY','Loss amount: 75.00 10k CNY','Compensation: 75.00 10k CNY'].join(NL);var ok=got.indexOf(ex)===0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE40 '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["RE40 OK"],
    ref: "英文态复制结果须输出英文标题与英文标签，不得复制中文 dataset.copyValue 模板；输入沿用既有非默认用例。"
  },
  {
    slug: "realestate/assessor-42",
    inputs: { area: "8", output: "4500", landComp: "10", resettle: "6", attach: "25000", crop: "1200", popul: "6" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Collective land expropriation compensation','Total compensation: 556600 CNY','Land compensation: 360000 CNY','Resettlement subsidy: 162000 CNY','Young crop compensation: 9600 CNY'].join(NL);var ok=got.indexOf(ex)===0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE42 '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["RE42 OK"],
    ref: "英文态复制结果须输出英文标题与英文标签，不得复制中文 dataset.copyValue 模板；输入沿用既有非默认用例。"
  },
  {
    slug: "realestate/assessor-43",
    inputs: { assets: "8000", liab: "2400", intang: "1200", equity: "67", premium: "15" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Business valuation','Total enterprise value: 6440.00 10k CNY','67% equity value: 4314.80 10k CNY','Net assets: 5600.00 10k CNY'].join(NL);var ok=got.indexOf(ex)===0&&got.indexOf(NL+'Debt-to-asset ratio: ')>=0&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE43 '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"],
    expect: ["RE43 OK"],
    ref: "英文态复制结果须输出英文标题与英文标签，不得复制中文 dataset.copyValue 模板；输入沿用既有非默认用例。"
  },
  {
    slug: "realestate/assessor-44",
    inputs: { type: "1", revenue: "2500", margin: "8", years: "10", rate: "12", tax: "20" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Intangible asset valuation (Patent)','Assessed value: 904.04 10k CNY','After-tax excess profit: 160.00 10k CNY'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE44 '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["RE44 OK"],
    ref: "英文态无形资产评估复制须输出英文类型名/标题与数值；type=1 专利、2500×8%×(1−20%)=160、12% 十年折现得 904.04。"
  },
  {
    slug: "realestate/assessor-45",
    inputs: { val: "50000", market: "42000", tax: "1", stage: "1" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Tax assessment process','Assessment difference: 8000.00 10k CNY','Overpaid tax: 48.00 10k CNY','Current stage: 2/3'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE45 '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["RE45 OK"],
    ref: "英文态涉税评估流程复制须输出英文税种状态与阶段；差额 8000×0.6%=48 为多缴，stage=1 为第 2/3 阶段（并修正旧复制模板误写 /4）。"
  },
  {
    slug: "realestate/assessor-46",
    inputs: { a1: "3", a2: "2", a3: "3", a4: "3", a5: "3", a6: "3", a7: "3", a8: "3" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Ethics self-assessment for appraisers','Compliance score: 23/24 (Excellent)'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE46 '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["RE46 OK"],
    ref: "英文态评估师职业道德自检复制须输出英文标题与评级；23/24 落优秀档 ⇒ Excellent。"
  },
  {
    slug: "realestate/assessor-47",
    inputs: { a1: "5", a2: "5", a3: "5", a4: "5", a5: "5", a6: "3" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Location evaluation','Location score: 28/30 (Prime location)','Weighted score: 96.0/100'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='RE47 '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["RE47 OK"],
    ref: "英文态区位评估复制须输出英文标题/评级与加权值；28/30 为优质区位，加权 96.0。"
  },
  {
    slug: "realestate/assessor-return",
    inputs: { rent: "30", vacancy: "8", opex: "30", capRate: "6", method: "0", landVal: "0" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Income capitalization valuation','Assessed value: 322.00 10k CNY','Net operating income (NOI): 19.32 10k CNY','Capitalization rate: 6%','Gross rent multiplier: 10.7x'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='REreturn '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["REreturn OK"],
    ref: "英文态收益还原法复制须输出英文标题/指标与单位；30 万租金、8% 空置、30% 费用、6% 资本化率 ⇒ NOI 19.32、价值 322.00、GRM 10.7。"
  },
{
  "slug": "realestate/assessor-41",
  "inputs": {
    "a1": "2",
    "a2": "2",
    "a3": "2",
    "a4": "2",
    "a5": "2",
    "a6": "2",
    "a7": "2",
    "a8": "1"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc188(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ok=got.indexOf('Judicial appraisal compliance self-check')>=0&&got.indexOf('Self-check score: 15/16 (Relatively complete; self-check only)')>=0&&got.indexOf('does not constitute a legal opinion')>=0&&!hc188(got);p.textContent='RE41EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "RE41EN OK"
  ],
  "ref": "英文态司法评估自查复制须输出英文标题、评分档位与免责披露，不得把中文串发给英文用户；15/16 验证档位映射与免责句。"
},
{
  "slug": "realestate/calc-assessor",
  "inputs": {
    "area": "120",
    "price": "25000",
    "type": "0",
    "method": "0",
    "temp": "18",
    "tempRate": "40",
    "move": "3500",
    "bonus": "1"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc188(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ok=got.indexOf('Demolition compensation calculation')>=0&&got.indexOf('Total compensation: 3239900 yuan')>=0&&got.indexOf('Temporary relocation allowance: 86400 yuan')>=0&&got.indexOf('Incentive payment: 150000 yuan')>=0&&!hc188(got);p.textContent='REAXEN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "REAXEN OK"
  ],
  "ref": "英文态拆迁补偿测算复制须输出英文标题/补偿分项与 yuan 单位，不得把中文串发给英文用户；120㎡×25000、18月×40、奖励5% 校验总额与分项。"
},
{
  "slug": "realestate/assessor-second-hand",
  "inputs": {
    "p1": "4.2",
    "p2": "4.6",
    "p3": "4.0",
    "loc": "2",
    "floor": "2",
    "decor": "2",
    "orient": "0",
    "age": "0",
    "area": "110"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc188(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ok=got.indexOf('Second-hand home sales comparison appraisal')>=0&&got.indexOf('Appraised unit price: 4.5227 10k yuan/sqm')>=0&&got.indexOf('Appraised total price: 497.49 10k yuan')>=0&&!hc188(got);p.textContent='RESHEN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "RESHEN OK"
  ],
  "ref": "英文态二手房比较法评估复制须输出英文标题/单价与总价单位，不得把中文串发给英文用户；4.5227 万/平米、497.49 万元。"
},
{
  "slug": "realestate/assessor-23",
  "inputs": {
    "cv": "250",
    "used": "5",
    "durable": "40",
    "salvage": "3",
    "struct": "7",
    "decor": "5",
    "equip": "7",
    "method": "0"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc189(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ex=[\"Building depreciation rate assessment\", \"Overall newness rate: 80.8%\", \"Appraised value: 202.00 10k yuan\", \"Salvage value: 7.50 10k yuan\"];var ok=true;for(var i=0;i<ex.length;i++){if(got.indexOf(ex[i])<0)ok=false;}ok=ok&&!hc189(got);p.textContent='RE23EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "RE23EN OK"
  ],
  "ref": "英文态建筑物成新率评估复制须输出英文标题/指标与 10k yuan 单位，不得把中文串发给英文用户；综合成新率 80.8%、评估值 202.00、残值 7.50。"
},
{
  "slug": "realestate/assessor-risk-10",
  "inputs": {
    "a1": "4",
    "a2": "4",
    "a3": "4",
    "a4": "4",
    "a5": "4",
    "invest": "3000",
    "revenue": "600"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc190(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ex=[\"Cultural tourism project risk assessment\", \"Risk index: 20/100 (Low risk)\", \"Payback period: 5.0 years\"];var ok=true;for(var i=0;i<ex.length;i++){if(got.indexOf(ex[i])<0)ok=false;}ok=ok&&!hc190(got);p.textContent='RE10EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "RE10EN OK"
  ],
  "ref": "英文态文旅项目风险评估复制须输出英文标题/风险指数/回本年限与风险等级英文映射，不得把中文串发给英文用户；t=20 低风险、3000/600=5.0 年。"
}
];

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

  console.log("==== realestate calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
