#!/usr/bin node
/**
 * investment 分类计算正确性验证（覆盖 tools/investment/ 全部 24 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed / 插值算法精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_investment_calc.js
 *   —— 目标：默认态 0 命中。
 *
 * 跑法:
 *   node scripts/verify_investment_calc.js              # 全部
 *   node scripts/verify_investment_calc.js npv-calc     # 单页
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "investment/irr-calc", inputs: { cf0: "-100", cf1: "220", cf2: "-121.000001", cf3: "0", cf4: "0" },
    expect: ["未找到 IRR 零点"], ref: "判别式为负，近零残差不等于存在重根。" },
  { slug: "investment/irr-calc", inputs: { cf0: "-100", cf1: "220", cf2: "-120.999999", cf3: "0", cf4: "0" },
    expect: ["10.00 内部收益率 IRR (%)", "可能存在多重 IRR"], ref: "两根相邻但确实存在，应找到其中一根。" },
  { slug: "investment/irr-calc", inputs: { cf0: "0", cf1: "0", cf2: "0", cf3: "0", cf4: "0" },
    expect: ["所有现金流均为零", "无法确定唯一 IRR"], ref: "全零现金流在整个区间均为零，不能判定唯一解。" },
  { slug: "investment/irr-calc",
    inputs: { cf0: "-100", cf1: "220", cf2: "-121", cf3: "0", cf4: "0" },
    expect: ["10.00 内部收益率 IRR (%)"],
    ref: "第五批（IRR 重根）：现金流 -100,220,-121 在 r=10% 有偶重根（-100+220/1.1-121/1.1²=0），NPV 触零但不变号。旧扫描只找采样点为零/相邻变号，必然漏掉并断言「该现金流无解」。现细网格 + 对 |NPV| 最小点做局部三分搜索精化，残差落入相对容差即认定为根；找不到时也改为「未找到」而非「无解」。默认 -1000/300/400/500/200 ⇒ IRR≈20%，不含 10.00 锚 ⇒ 强判别。" },
  // ---- 时间价值 / 年金 ----
  { slug: "investment/annuity-fv-inv",
    inputs: { PMT: "2000", r: "0.03", n: "20" },
    expect: ["53740.75"],
    ref: "FV=2000×[(1.03²⁰−1)/0.03]=53740.75" },
  { slug: "investment/annuity-fv-inv",
    inputs: {},
    clicks: ["document.getElementById('tgPMT').value='1000';document.getElementById('tgn').value='10';document.getElementById('tgFV').value='20000';calcTargetReturn();var before=document.getElementById('targetReturnBox').innerHTML.length;var dbg=before+'/'+document.getElementById('tgPMT').value;document.getElementById('PMT').value='';calcTool();var tb=document.getElementById('targetReturnBox').innerHTML;var r=document.getElementById('result').innerHTML;var ok=before>0&&tb===''&&r.indexOf('请填写')>=0;document.getElementById('__tbProbe').textContent='ANNUITYTGTBLANK '+(ok?'OK':'BAD '+dbg+'|'+tb.length+'|'+r);"],
    expect: ["ANNUITYTGTBLANK OK"],
    ref: "目标收益率 secondary 面板 targetReturnBox 已算出旧值后，清空主计算 PMT 触发 __tbInputGuard 失败时只替换 result，targetReturnBox 仍保留上次反推月利率/IRR；现失败分支同步清空 targetReturnBox。" },

  { slug: "investment/future-value-inv",
    inputs: { PV: "25000", r: "0.045", n: "12" },
    expect: ["42397.04"],
    ref: "FV=25000×(1.045)¹²=42397.04" },

  { slug: "investment/present-value-inv",
    inputs: { FV: "21589", r: "0.08", n: "" },
    expect: ["请填写未来值、贴现率与期数后再计算。"],
    ref: "期数留空：旧 num() 回退 0 静默输出 FV 本身；新增空值守卫后须提示。" },
  { slug: "investment/present-value-inv",
    inputs: { FV: "50000", r: "0.065", n: "9" },
    expect: ["28367.66"],
    ref: "PV=50000/(1.065)⁹=28367.66" },

  // ---- 债券 ----
  { slug: "investment/bond-price",
    inputs: { face: "1000", cr: "6", ytm: "4.5", n: "8", freq: "2" },
    expect: ["1099.84"],
    ref: "freq=2：每期票息 30、贴现率 2.25%、16 期，P=Σ30/(1.0225)^t+1000/(1.0225)¹⁶=1099.84（票息率>YTM 故溢价）" },

  { slug: "investment/bond-ytm-approx",
    inputs: { C: "60", F: "1000", P: "980", n: "6" },
    expect: ["6.40"],
    ref: "YTM≈[60+(1000−980)/6]/[(1000+980)/2]=63.3333/990=6.40%" },

  { slug: "investment/yield-spread",
    inputs: { yb: "0.062", ybm: "0.028" },
    expect: ["340"],
    ref: "Spread=(0.062−0.028)×10000=340 bps（3.40 个百分点）" },

  // ---- 现金流评价 ----
  { slug: "investment/npv-calc",
    inputs: { cf0: "-2000", cf1: "600", cf2: "800", cf3: "700", cf4: "400", r: "9" },
    expect: ["47.70"],
    ref: "NPV=−2000+600/1.09+800/1.1881+700/1.295+400/1.4116=47.70（5 期全额参与，r 以百分比输入）" },

  { slug: "investment/irr-calc",
    inputs: { cf0: "-1500", cf1: "400", cf2: "600", cf3: "700", cf4: "350" },
    expect: ["13.75"],
    ref: "二分法求 NPV=0：IRR≈13.75%（页面 5 期现金流，第四期 350 亦参与求解）" },

  { slug: "investment/payback-period",
    inputs: { cf0: "-1800", cf1: "500", cf2: "600", cf3: "500", cf4: "450" },
    expect: ["3.44 年"],
    ref: "累计：−1800、−1300、−700、−200、+250；第 3→4 期转正，插值=3+200/450=3.44 年" },

  { slug: "investment/discounted-payback",
    inputs: { cf0: "-2000", cf1: "900", cf2: "900", cf3: "900", r: "8" },
    expect: ["2.55 年"],
    ref: "折现累计：−2000、−1166.67、−444.44、+269.86；插值=2+444.44/714.34=2.55 年（页面为 4 期 cf0…cf3）" },

  { slug: "investment/profitability-index",
    inputs: { cf0: "-2500", cf1: "900", cf2: "1000", cf3: "1100", r: "7" },
    expect: ["1.045", "2612.49"],
    ref: "PV=900/1.07+1000/1.1449+1100/1.2250=2612.49；PI=2612.49/2500=1.045（页面为 4 期 cf0…cf3）" },

  // ---- 收益率口径 ----
  { slug: "investment/geometric-mean-return",
    inputs: { r: "20, -10, 15" },
    expect: ["7.49"],
    ref: "序列按百分数录入（2026-11-07 口径统一）：g=[1.20×0.90×1.15]^(1/3)−1=7.49%（算术平均 8.33% 会高估）；默认 10/20/−5 → 7.84%，避开" },
  { slug: "investment/geometric-mean-return",
    inputs: { r: "10, -100" },
    expect: ["-100.00 几何平均收益率 g (%)"],
    ref: "2026-11-09 复核失败重做（B-F5 收益率边界把合法 −100% 排除）：序列 10,−100，修复前 v<=-100 拒绝并称复合倍数无意义；修复后仅拒绝 <−100%（增长因子 (1+r)<0），恰为 −100% 时 (1−1)=0、几何平均 = −100% 在数学上有定义。期望 g = −100.00%。默认 10/20/−5 → 7.84%，零交集。" },

  { slug: "investment/holding-period-return",
    inputs: { p0: "45", p1: "58", d: "3" },
    expect: ["35.56", "16.00"],
    ref: "HPR=(58−45+3)/45=35.56%；总收益=58−45+3=16.00" },

  { slug: "investment/real-rate-return",
    inputs: { nom: "0.062", inf: "0.021" },
    expect: ["4.02"],
    ref: "r_real=(1.062/1.021)−1=4.02%（减法近似 6.2%−2.1%=4.1% 略偏高）" },

  { slug: "investment/roi-calc",
    inputs: { gain: "4400", cost: "4000" },
    expect: ["10.00", "400.00"],
    ref: "ROI=(4400−4000)/4000=10.00%；净收益 400.00" },

  // ---- 估值与财务比率 ----
  { slug: "investment/dividend-payout-ratio",
    inputs: { DPS: "1.5", EPS: "4" },
    expect: ["37.5"],
    ref: "DPR=1.5/4=37.5%" },

  { slug: "investment/dividend-yield",
    inputs: { dps: "3.6", price: "45" },
    expect: ["8.00"],
    ref: "股息率=3.6/45=8.00%（须避开默认 3/60=5.00%）" },

  { slug: "investment/eps-calc",
    inputs: { ni: "2400000", pref: "400000", shares: "800000" },
    expect: ["2.50"],
    ref: "EPS=(2400000−400000)/800000=2.50（须先扣优先股股利）" },
  { slug: "investment/eps-calc",
    inputs: { ni: "0", pref: "0", shares: "1000" },
    expect: ["0.00 每股收益 EPS", "— 优先股股息占比 (%)"],
    ref: "净利润为 0：EPS=0.00 合法，优先股股息占比无定义显示 —，不以 ni||1 生成 0.000%。" },
  { slug: "investment/eps-calc",
    inputs: { ni: "1000", pref: "0", shares: "-10" },
    expect: ["流通股数必须大于 0，优先股股利不得为负。"],
    ref: "负流通股数拒绝计算并清空明细，不输出负 EPS。" },

  { slug: "investment/pe-ratio",
    inputs: { price: "42", eps: "2.5" },
    expect: ["16.80"],
    ref: "P/E=42/2.5=16.80 倍" },

  { slug: "investment/retention-ratio",
    inputs: { DPR: "" },
    expect: ["请填写股利支付率后再计算。"],
    ref: "DPR 留空：旧 num() 回退 0 静默输出留存率 100%；新增空值守卫后须提示。" },
  { slug: "investment/retention-ratio",
    inputs: { DPR: "55" },
    expect: ["45.0"],
    ref: "b=100−55=45.0%" },
  { slug: "investment/retention-ratio",
    inputs: { DPR: "0" },
    expect: ["100.0", "— 支付率倒数", "— 留存与支付之比"],
    ref: "DPR=0 合法（留存率 100%），但支付率倒数与留存/支付之比无定义，显示 — 而不是 1e11 量级伪倒数。" },
  { slug: "investment/dividend-yield",
    inputs: { dps: "0", price: "45" },
    expect: ["0.00 股息率 (%)", "— 股价与每股股利之比 (P/D)"],
    ref: "零股息合法：股息率为 0.00%，P/D 无定义显示 —，不得用 Math.max(d,1e-9) 生成 9000000000 级伪倍数。" },
  { slug: "investment/dividend-yield",
    inputs: { dps: "-1", price: "45" },
    expect: ["年每股股息不得为负"],
    ref: "负股息拒绝计算并清空明细，不输出负股息率。" },
  { slug: "investment/pe-ratio",
    inputs: { price: "100", eps: "-5" },
    expect: ["-20.00", "-5.0000 盈利收益率 (%)", "-0.050000 P/E 倒数"],
    ref: "负 EPS：P/E=-20.00，盈利收益率=-5.0000%，P/E 倒数=-0.050000；不得把负 EPS 钳成 1e-9 生成伪正倍数。" },

  { slug: "investment/sustainable-growth",
    inputs: { ROE: "15", b: "" },
    expect: ["请填写 ROE 与留存收益率后再计算。"],
    ref: "留存率留空：旧 num() 回退 0 静默输出 0%；新增空值守卫后须提示。" },
  { slug: "investment/sustainable-growth",
    inputs: { ROE: "18", b: "45" },
    expect: ["8.10"],
    ref: "g=ROE×b=18%×45%=8.10%" },
  { slug: "investment/sustainable-growth",
    inputs: { ROE: "100", b: "100" },
    expect: ["100.00 可持续增长率 g (%)", "— g 与 (1-g) 之比", "0.000 股利支付率 (%)"],
    ref: "g=100% 边界：增长率 100.00% 合法但 g/(1-g) 分母为 0，应显示 —，不以 1e-9 兜底生成 10 亿伪比。" },

  // ---- 风险 ----
  { slug: "investment/portfolio-beta",
    inputs: { w1: "0.5", b1: "1", w2: "0.5", b2: "" },
    expect: ["请填写两项权重与两项 β 后再计算。"],
    ref: "β2 留空：旧 num() 回退 0 静默输出组合 β；新增空值守卫后须提示。" },
  { slug: "investment/portfolio-beta",
    inputs: { w1: "0.7", b1: "1.15", w2: "0.3", b2: "0.9" },
    expect: ["1.075"],
    ref: "βp=0.7×1.15+0.3×0.9=1.075" },

  { slug: "investment/sortino-ratio",
    inputs: { rp: "11", rf: "2.5", dd: "5" },
    expect: ["1.700"],
    ref: "索提诺=(11−2.5)/5=1.700（仅用下行波动作分母）" },
  {
    "slug": "investment/annuity-fv-inv",
    "inputs": {
      "PMT": "42",
      "r": "42",
      "n": "42"
    },
    "expect": ["42\n42\n42\n4.033435666"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"PMT\":\"42\",\"r\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n4.033435666751225e+68」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/annuity-fv-inv",
    "inputs": {
      "tgPMT": "100",
      "tgn": "2",
      "tgFV": "210"
    },
    "expect": [
      "所需月利率: 10.00%",
      "等效年化收益率（IRR口径）: 213.84%"
    ],
    "ref": "2026-10-27 新增「止盈目标反推年化收益率」：注入每月定投100、期数2、目标210 ⇒ 由 FV=PMT·[(1+r)²−1]/r 反解 r=0.10（解析解：(1+2r+r²−1)/r=2.1 ⇒ 2+r=2.1 ⇒ r=0.10）；等效年化(1.1)^12−1=213.84%。默认态 tgPMT=100/tgn=10/tgFV=1000 ⇒ r≈0%、年化≈0%，两锚均不命中 ⇒ 强判别零逃生。"
  },
  {
    "slug": "investment/bond-ytm-approx",
    "inputs": {
      "C": "42",
      "F": "42",
      "P": "42",
      "n": "42"
    },
    "expect": [
      "42\n42\n42\n42\n100.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C\":\"42\",\"F\":\"42\",\"P\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n42\n100.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/bond-price",
    "inputs": {
      "face": "42",
      "cr": "42",
      "ytm": "42",
      "n": "42",
      "freq": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"face\":\"42\",\"cr\":\"42\",\"ytm\":\"42\",\"n\":\"42\",\"freq\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/discounted-payback",
    "inputs": {
      "cf0": "-5000",
      "cf1": "2000",
      "cf2": "2500",
      "cf3": "2500",
      "r": "12"
    },
    "expect": [
      "2.69 年 折现回收期"
    ],
    "ref": "B-N4 同批改写：逐期折现 −5000 / 1785.71 / 1992.98 / 1779.45，累计 −5000 / −3214.29 / −1221.30 / +558.15 ⇒ 回收期 = 2 + 1221.30/1779.45 = 2.686 → 2.69 年（默认 −1000/500/500/500、r=10 → 累计 −1000/−545.45/−132.23/+243.43 ⇒ 2+132.23/375.66=2.35 年，与注入态 2.69 年不同）。原用例 cf0=42 是正期初（回收期恒为 0 年，判别力弱），且 ref 被上一批误写成盈利指数文案，本次一并纠正。"
  },
  {
    "slug": "investment/discounted-payback",
    "inputs": { "cf0": "-1000", "cf1": "500", "cf2": "500", "cf3": "500", "r": "-100" },
    "expect": ["必须大于 −100"],
    "ref": "B-N4：贴现率 −100% 时折现因子 (1+r)^i 从第 1 期起为 0，逐期折现无定义，须明确拒绝而不是输出「未回收」。"
  },
  {
    "slug": "investment/dividend-payout-ratio",
    "inputs": {
      "DPS": "42",
      "EPS": "42"
    },
    "expect": [
      " DPR (%) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"DPS\":\"42\",\"EPS\":\"42\"}，输出区含「 DPR (%) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/eps-calc",
    "inputs": {
      "ni": "42",
      "pref": "42",
      "shares": "42"
    },
    "expect": [
      "0.00 归属普通股净利 10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ni\":\"42\",\"pref\":\"42\",\"shares\":\"42\"}，输出区含「 归属普通股净利 10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/dividend-yield",
    "inputs": {
      "dps": "42",
      "price": "42"
    },
    "expect": [
      "每股股利 (分) 100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dps\":\"42\",\"price\":\"42\"}，输出区含「每股股利 (分) 100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/future-value-inv",
    "inputs": {
      "PV": "42",
      "r": "42",
      "n": "42"
    },
    "expect": ["42\n42\n42\n1.694042980"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"PV\":\"42\",\"r\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n1.6940429800355145e+70」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/geometric-mean-return",
    "inputs": {
      "r": "25, -10, 30, 5"
    },
    "expect": [
      "11.32 几何平均收益率 g (%)",
      "1.535625 累计增长倍数"
    ],
    "ref": "四期非默认序列（口径改百分数后重写）：Π=1.25×0.90×1.30×1.05=1.535625，g=1.535625^0.25−1=11.32%；期数 4。默认 10/20/−5 → 7.84%/1.254000，两条锚点均零交集。"
  },
  {
    "slug": "investment/holding-period-return",
    "inputs": {
      "p0": "42",
      "p1": "42",
      "d": "42"
    },
    "expect": [
      "42\n42\n42\n100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p0\":\"42\",\"p1\":\"42\",\"d\":\"42\"}，输出区含「42\n42\n42\n100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/npv-calc",
    "inputs": {
      "cf0": "42",
      "cf1": "42",
      "cf2": "42",
      "cf3": "42",
      "cf4": "42",
      "r": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n117.41 净现值 NPV"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cf0\":\"42\",\"cf1\":\"42\",\"cf2\":\"42\",\"cf3\":\"42\",\"cf4\":\"42\",\"r\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n117.41 净现值 NPV」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/irr-calc",
    "inputs": {
      "cf0": "42",
      "cf1": "42",
      "cf2": "42",
      "cf3": "42",
      "cf4": "42"
    },
    "expect": [
      "内未找到 IRR 零点"
    ],
    "ref": "自动补强（B类零用例）· 第五批重做同步：注入全同号非默认输入{\"cf0\":\"42\",\"cf1\":\"42\",\"cf2\":\"42\",\"cf3\":\"42\",\"cf4\":\"42\"}，五期现金流全为正、无变号 ⇒ 页面判「搜索区间 [−99%, 1000%] 内未找到 IRR 零点」（IRR=NaN→显示「—」）。重根修复后判词由「内无 IRR 零点、该现金流无解」改为「内未找到…不能据此断言现金流无解」，不再把「搜索未命中」等同于数学上无解；默认态 -1000/300/400/500/200 含变号亦不出现该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/payback-period",
    "inputs": {
      "cf0": "42",
      "cf1": "42",
      "cf2": "42",
      "cf3": "42",
      "cf4": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n0.00 年 静态回收期"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cf0\":\"42\",\"cf1\":\"42\",\"cf2\":\"42\",\"cf3\":\"42\",\"cf4\":\"42\"}，输出区含「42\n42\n42\n42\n42\n0.00 年 静态回收期」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/pe-ratio",
    "inputs": {
      "price": "42",
      "eps": "42"
    },
    "expect": [
      "收益率（万分比） 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"eps\":\"42\"}，输出区含「收益率（万分比） 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/portfolio-beta",
    "inputs": {
      "w1": "42",
      "b1": "42",
      "w2": "42",
      "b2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n3528.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"b1\":\"42\",\"w2\":\"42\",\"b2\":\"42\"}，输出区含「42\n42\n42\n42\n3528.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/present-value-inv",
    "inputs": {
      "FV": "42",
      "r": "42",
      "n": "42"
    },
    "expect": [
      "PV (元) 0.000000 折现因子 42.00 贴现总额 (元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"FV\":\"42\",\"r\":\"42\",\"n\":\"42\"}，输出区含「PV (元) 0.000000 折现因子 42.00 贴现总额 (元)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/profitability-index",
    "inputs": {
      "cf0": "-1800",
      "cf1": "700",
      "cf2": "700",
      "cf3": "700",
      "r": "9"
    },
    "expect": [
      "0.984 盈利指数 PI",
      "1771.91 未来现金流现值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cf0\":\"42\",\"cf1\":\"42\",\"cf2\":\"42\",\"cf3\":\"42\",\"r\":\"42\"}，输出区含「 盈利指数 PI 65.08 未来现金流现值」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/retention-ratio",
    "inputs": {
      "DPR": "42"
    },
    "expect": [
      " 支付率倒数 1.380952 留存与支付之比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"DPR\":\"42\"}，输出区含「 支付率倒数 1.380952 留存与支付之比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/real-rate-return",
    "inputs": {
      "nom": "42",
      "inf": "42"
    },
    "expect": [
      "实际增长因子 0.023256 通胀折现因子"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nom\":\"42\",\"inf\":\"42\"}，输出区含「实际增长因子 0.023256 通胀折现因子」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/roi-calc",
    "inputs": {
      "gain": "42",
      "cost": "42"
    },
    "expect": [
      "0 投资回报倍数 — 回本所需周期数 42.00 回收总额"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gain\":\"42\",\"cost\":\"42\"}，输出区含「0 投资回报倍数 — 回本所需周期数 42.00 …」（gain=cost 时回本周期无定义显示 —）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/sortino-ratio",
    "inputs": {
      "rp": "42",
      "rf": "12",
      "dd": "9"
    },
    "expect": [
      "3.333 索提诺比率"
    ],
    "ref": "B-F4 同批改写：(42−12)/9=3.333。原用例 42/42/42 的 expect「 (rp-rf) 42.0」实际命中的是 ||1 兜底出来的假倍数 42.000，兜底已删除，故换成非零超额收益的三项输入。"
  },
  {
    "slug": "investment/sortino-ratio",
    "inputs": {
      "rp": "15",
      "rf": "15",
      "dd": "6"
    },
    "expect": [
      "— 下行风险/超额收益 倍数"
    ],
    "ref": "B-F4：超额收益 Rp−Rf=0 时倍数以 0 为分母，按「—」显示（原实现被 ||1 替换成 6.000 的假倍数）。"
  },
  {
    "slug": "investment/sortino-ratio",
    "inputs": {
      "rp": "15",
      "rf": "3",
      "dd": "-6"
    },
    "expect": [
      "必须大于 0"
    ],
    "ref": "B-F4：下行标准差为负时索提诺比率无定义，页面须拒绝而不是输出 −2.000。"
  },
  {
    "slug": "investment/sustainable-growth",
    "inputs": {
      "ROE": "42",
      "b": "42"
    },
    "expect": [
      " g (%) 0.2142"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ROE\":\"42\",\"b\":\"42\"}，输出区含「 g (%) 0.2142」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/yield-spread",
    "inputs": {
      "yb": "42",
      "ybm": "42"
    },
    "expect": [
      "0 利差 (%) 4200"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"yb\":\"42\",\"ybm\":\"42\"}，输出区含「0 利差 (%) 4200」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/yield-spread",
    "inputs": { "yb": "", "ybm": "" },
    "expect": ["请填写「债券收益率」后再计算。"],
    "ref": "空态守卫：清空 yb/ybm 后必须提示，不得渲染 0 利差结构化零值。"
  },
  { slug: "investment/bond-price", inputs: { face: "1000", cr: "5", ytm: "6", n: "10", freq: "0" }, expect: ["⚠ 面值必须大于 0"], ref: "付息频率 0 时 c=F*cr/0 得 Infinity；新守卫要求频率为正整数。默认 1000/5/6/10/2→925.61 不含该提示。" },
  { slug: "investment/npv-calc", inputs: { cf0: "0", cf1: "0", cf2: "0", cf3: "0", cf4: "0", r: "10" }, expect: ["⚠ 请至少填写一笔非零现金流。"], ref: "全部现金流为 0 时 NPV=0 会被当成有效结果；新守卫应提示。默认 −1000/300/400/500/200 不含该提示。" },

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

  console.log("==== investment calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();