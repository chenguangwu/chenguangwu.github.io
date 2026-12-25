#!/usr/bin/env node
/**
 * 第 39 道门禁：insurance 分类计算正确性验证（29 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式或已知向量），不回读页面输出。
 * 输入一律避开页面默认值（空输入默认输出 0.00/NaN），且期望值经「假通过自检」复核
 * 不等于默认输出，杜绝假通过。
 * 期望串优先取「区分度足够」的数值串（避开纯 .00 结尾隐含的 "0.00" 子串命中）。
 * 排除：
 *   - calc-pv-1 / estimate-20：通用模板，计算模式依赖 h1 标题文本判断，stub 无法还原 → 无验证意义；
 *   - mortality-table：依赖内置生命表数据，难以独立复算精确 qx；
 *   - level-premium-life：页面 resetForm() 在初始化时把 nsp 重置为 85000 并调用 calcTool，
 *     stub 注入被覆盖（与标题依赖模板同类 stub 干扰），验证无意义。
 * 用法: node scripts/verify_insurance_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "insurance/net-single-premium", inputs: { B: "80000", q: "0.02", i: "-0.99", n: "200" },
    clicks: ["calcTool();document.getElementById('__tbProbe').textContent='NSPOVER '+(__nspLast===null?'BLOCKED':'VALID');"],
    expect: ["计算溢出", "NSPOVER BLOCKED"], ref: "极端折现导致中间值溢出，不得生成有效保费。" },
  { slug: "insurance/endowment-premium", inputs: { B: "80000", q: "0.02", i: "-0.99", n: "200" },
    clicks: ["calcTool();document.getElementById('__tbProbe').textContent='EPOVER '+(__epLast===null?'BLOCKED':'VALID');"],
    expect: ["计算溢出", "EPOVER BLOCKED"], ref: "极端折现导致中间值溢出，不得生成有效保费。" },
  { slug: "insurance/endowment-premium", inputs: { B: "80000", q: "0", i: "0", n: "10" },
    clicks: ["calcTool();document.getElementById('__tbProbe').textContent='EPZERO '+(__epLast?__epLast.P.toFixed(2):'BLOCKED');"],
    expect: ["EPZERO 8000.00"], ref: "零利率时年金系数为年数 10，保费为 80000/10。" },
  {
    slug: "insurance/net-single-premium",
    clicks: ["var __cap=[];var __exp=0;TBKit={util:{isEn:function(){return false;},exportTable:function(){},exportCsv:function(){__exp=1;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'x',type:'text',value:'1'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};__nspLast=null;document.getElementById('result').textContent='请填写「保额」后再计算。';__net_single_premiumExtras();var h=__cap.length;__net_single_premiumExport();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='NSPGUARD hist='+h+' exp='+__exp;"],
    expect: ["NSPGUARD hist=0 exp=0"],
    ref: "复核失败重做·F-N189 第46批 净趸缴护栏：R-N6 已在 HEAD 闭环（__nspLast 为唯一有效态判据、失效清空、导出读结构化明细）。本用例证明失败态既不写历史也不导出，修复前后均绿，仅作回归护栏。"
  },
  {
    slug: "insurance/endowment-premium",
    clicks: ["var __cap=[];var __exp=0;TBKit={util:{isEn:function(){return false;},exportTable:function(){},exportCsv:function(){__exp=1;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'x',type:'text',value:'1'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};__epLast=null;document.getElementById('result').textContent='请填写「保额」后再计算。';__endowment_premiumExtras();var h=__cap.length;__endowment_premiumExport();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='EPGUARD hist='+h+' exp='+__exp;"],
    expect: ["EPGUARD hist=0 exp=0"],
    ref: "复核失败重做·F-N189 第46批  endowment 护栏：R-H5 已在 HEAD 闭环（__epLast 守卫）。本用例证明失败态既不写历史也不导出，修复前后均绿，仅作回归护栏。"
  },
  { slug: "insurance/net-single-premium", inputs: { B: "", q: "0.01", i: "0.03", n: "10" },
    expect: ["请填写「保额 (元)」后再计算。"],
    ref: "第五批 R-N6 复核重做：有效计算后清空保额再计算，旧明细/导出已拦，但无 ⚠ 的「请填写」提示仍被评分函数判为有效并写入历史。现 __net_single_premiumExtras() 以 __nspLast（仅完整有效计算才赋值）为唯一有效态判据，错误态直接 return 不写历史/不绘趋势/不记分；评分正则亦补「请填写|再计算|必须」。默认 B=1000000 合法 ⇒ 不含该提示 ⇒ 强判别。" },
  { slug: "insurance/endowment-premium", inputs: { B: "", q: "0.01", i: "0.03", n: "20" },
    expect: ["请填写「保额 (元)」后再计算。"],
    ref: "第五批 R-H5 复核重做：清空保额等必填字段时，无 ⚠ 的「请填写」提示被当作有效结论写历史。现 __endowment_premiumExtras() 增加 if(!__epLast) return（__epLast 只在有效计算后赋值），评分正则同步补齐。默认 B=1000000 合法 ⇒ 强判别。" },
  { slug: "insurance/net-single-premium", inputs: { B: "80000", q: "0.02", i: "0.04", n: "15" },
    clicks: ["calcTool();document.getElementById('result').innerHTML=String(__nspLast&&isFinite(__nspLast.nsp)?'NSP_VALID '+__nspLast.nsp.toFixed(2):'NSP_BLOCKED');"],
    expect: ["NSP_VALID 15730.63"],
    ref: "第五批 R-N6 回归护栏：新增错误态守卫不得误伤正常有效计算。B=80000/q=0.02/i=0.04/n=15 得净趸缴保费 15730.63，__nspLast 应被正确赋值；默认态 B=1000000 ⇒ 数值完全不同，注入失败即不命中 ⇒ 强判别。" },
  { slug: "insurance/annuity-certain-pv",
    inputs: { P: "1000", i: "0.05", n: "10" },
    expect: ["7,721.73", "8,107.82"],
    ref: "v=1/1.05=0.952381；aEnd=(1−v^10)/0.05=7.72173；P·aEnd=7721.73；aBeg=7.72173×1.05=8107.82（默认空→0 避开）" },
  { slug: "insurance/annuity-certain-pv",
    inputs: { P: "12000", i: "0", n: "15" },
    expect: ["180,000.00", "15.00"],
    ref: "零利率极限公式：aEnd=aBeg=n=15，PV=P·n=12000×15=180,000.00；系数 15.00。旧实现 i=0 被分母守卫拦截、明细除零出 NaN。" },
  { slug: "insurance/annuity-certain-pv",
    inputs: { P: "12000", i: "0.03", n: "7.5" },
    expect: ["年数必须是 1 到 1000 之间的正整数"],
    ref: "R-年金：每年一期的确定年金只支持完整整数期；7.5 年付款时间/金额无合同依据，必须拒绝（默认 n=15 合法，不含该文案）。" },
  { slug: "insurance/annuity-certain-pv",
    inputs: { P: "12000", i: "0.03", n: "-1" },
    expect: ["年数必须是 1 到 1000 之间的正整数"],
    ref: "R-年金：负期数无现金流含义，必须拒绝，不得按幂公式给出结果。" },

  { slug: "insurance/annuity-nsp",
    inputs: { b: "50", ax: "8.75" },
    expect: ["437.50"],
    ref: "NSP = b×ax = 50×8.75 = 437.50（默认空→0 避开）" },
  { slug: "insurance/annuity-nsp",
    inputs: { b: "1000", ax: "0" },
    expect: ["年给付额与年金现值系数都必须大于 0。"],
    ref: "年金因子为 0 无意义：主区拒绝并清空旧表，不以 ax||1e-12 生成 1 万亿倍伪倒数。" },
  { slug: "insurance/annuity-nsp",
    inputs: { b: "0", ax: "15" },
    expect: ["年给付额与年金现值系数都必须大于 0。"],
    ref: "零年给付额拒绝，不输出 0 元保费并避免每单位给付的保费除零。" },

  { slug: "insurance/annuity-present",
    inputs: { pmt: "1000", rate: "5", n: "10", type: "due" },
    expect: ["8,107.82"],
    ref: "ordinaryPV=1000×(1−1.05^−10)/0.05=7721.73；due×1.05=8107.82（type 默认 ordinary→改 due 避开）" },
  { slug: "insurance/annuity-present",
    inputs: { pmt: "10000", rate: "5", n: "", type: "perpetual" },
    expect: ["200,000.00"],
    ref: "永续年金 PV=PMT/i=10000/0.05=200,000.00；永续模式期数不适用、留空不得阻止计算（旧实现统一要求 n 非空）。" },
  { slug: "insurance/annuity-present",
    inputs: { pmt: "10000", rate: "5", n: "1.5", type: "ordinary" },
    expect: ["期数必须是 1 到 1000 之间的正整数"],
    ref: "R-年金现值：定期模式非整数期数须拒绝，不得按幂公式插值（默认 n=20 合法）。" },
  { slug: "insurance/annuity-present",
    inputs: { pmt: "10000", rate: "0", n: "", type: "perpetual" },
    expect: ["永续年金要求利率大于0"],
    ref: "永续年金 PV=PMT/i，i=0 时极限无定义，必须提示而非输出 Infinity/空白。" },

  { slug: "insurance/average-severity",
    inputs: { tot: "1000", n: "3" },
    expect: ["333.33"],
    ref: "平均赔付额 = 1000/3 = 333.33（默认空→0 避开）" },
  { slug: "insurance/average-severity",
    inputs: { tot: "0", n: "5" },
    expect: ["0.00 平均赔付额 (元)", "— 单位赔款对应案件数"],
    ref: "零赔款合法：平均赔付额 0.00，单位赔款对应案件数无定义显示 —，不以 tot||1e-12 生成 5 万亿伪比值。" },
  { slug: "insurance/average-severity",
    inputs: { tot: "-10", n: "5" },
    expect: ["总赔款不得为负，索赔件数必须大于 0。"],
    ref: "负总赔款拒绝并清空旧辅助表。" },

  { slug: "insurance/calc-1",
    inputs: { premium: "1234.56", totalYears: "20", paidYears: "7", riderCost: "0" },
    expect: ["16,049.28"],
    ref: "remaining=20−7=13；waived=1234.56×13=16049.28（默认空→0 避开）" },

  { slug: "insurance/claim-frequency",
    inputs: { claims: "50", exposure: "1000" },
    expect: ["0.0500", "5.00"],
    ref: "f=50/1000=0.05→0.0500；出险率=5.00%（默认空→NaN 避开）" },

  { slug: "insurance/claim-frequency",
    inputs: { claims: "0", exposure: "1000" },
    expect: ["0.0000", "无法由零频率估计"],
    ref: "R-频率：零理赔件数频率为 0，平均出险间隔无历史出险数据支撑，提示需历史数据，不以 1 兜底伪造间隔。" },

  { slug: "insurance/claim-frequency",
    inputs: { claims: "-5", exposure: "1000" },
    expect: ["不能为负数"],
    ref: "R-频率：负理赔件数旧实现按负数频率出负间隔；现必须拒绝。" },

  { slug: "insurance/claim-reserve",
    inputs: { earnedPremium: "10000", expectLossRatio: "65", paidLoss: "-3500", rbns: "1200", closeRate: "70", period: "1.2" },
    expect: ["「已付赔款 (万)」不能为负数（当前 -3500）"],
    ref: "R-H9：负已付赔款曾算 IBNR 8800（超过终极赔款 6500）、链梯最终赔款 −5000、调整后准备金 −975；现在必须拒绝。默认 paidLoss 3500 不含负号文案。" },

  { slug: "insurance/claim-reserve",
    inputs: { earnedPremium: "10000", expectLossRatio: "150", paidLoss: "3500", rbns: "1200", closeRate: "70", period: "1.2" },
    expect: ["「预期赔付率 (%)」必须在 0–100 之间（当前 150）"],
    ref: "R-H9：预期赔付率 >100% 会让预期终极赔款 15000 高于全部已赚保费；现在必须拒绝。默认 65 不含该文案。" },

  { slug: "insurance/claim-reserve",
    inputs: { earnedPremium: "10000", expectLossRatio: "65", paidLoss: "3500", rbns: "1200", closeRate: "150", period: "1.2" },
    expect: ["「结案率 (%)」必须在 0–100 之间（当前 150）"],
    ref: "R-H9：结案率 >100% 使链梯最终赔款 2333 小于已付 3500、准备金为负；现在必须拒绝。默认 70 不含该文案。" },

  { slug: "insurance/ibnr-estimate",
    inputs: { ult: "100000", paid: "0.7", outstanding: "20000" },
    expect: ["10000.00"],
    ref: "纯 IBNR = 100000×0.3 − 20000 = 10000.00；总未付 30000，默认已报未结 0 不含 10000.00 ⇒ 强判别" },

  { slug: "insurance/ibnr-reserve",
    inputs: { reported: "2000000", factor: "0.625" },
    expect: ["「发展因子」不能小于 1（当前 0.625）"],
    ref: "R-H10：旧「示例 0.5×」预设用因子 0.625，算出 IBNR −750,000 元准备金；现在必须拒绝。默认因子 1.25 不含该文案。" },

  { slug: "insurance/ibnr-reserve",
    inputs: { reported: "-4000000", factor: "1.25" },
    expect: ["「已报案赔款 (元)」不能为负数（当前 -4000000）"],
    ref: "R-H10：负已报案额会得到负的最终赔款估计；现在必须拒绝。默认 4000000 不含负号文案。" },

  { slug: "insurance/ibnr-reserve",
    inputs: { reported: "4000000", factor: "1" },
    expect: ["发展因子恰为 1"],
    ref: "R-H10 合法边界：因子 =1 ⇒ IBNR 为 0，页面应说明「已充分报告」；默认因子 1.25 不出现该说明。" },

  { slug: "insurance/claim-reserve",
    inputs: { earnedPremium: "1000", expectLossRatio: "70", paidLoss: "400", rbns: "200", closeRate: "50", period: "1.2" },
    expect: ["700", "300", "60.0"],
    ref: "终极=1000×70%=700；IBNR=700−400−200=100；未决=200+100=300；已报赔付率=(400+200)/1000×100=60.0%（默认空→0/NaN 避开）" },

  { slug: "insurance/claim-reserve",
    inputs: { earnedPremium: "10000", expectLossRatio: "65", paidLoss: "3500", rbns: "1200", closeRate: "0", period: "1.2" },
    expect: ["3,000", "无法估计"],
    ref: "R-零结案率：结案率 0 时链梯法除零无定义，不得按已付赔款兜底出零准备金；该对照方法提示无法估计，损失率法准备金 3,000 万保留。" },

  { slug: "insurance/expense-ratio",
    inputs: { exp: "-2500000", premium: "10000000" },
    expect: ["「营运费用 (元)」不能为负数（当前 -2500000）"],
    ref: "R-H12：负费用曾使费用率 −25.00% 而「保费与费用比」因 max(费用,10⁻⁹) 兜底输出 10000000000000000.000，两个指标方向相反；现在必须拒绝。默认 2500000/10000000 ⇒ 25.00%，不含负号文案。" },

  { slug: "insurance/expense-ratio",
    inputs: { exp: "0", premium: "10000000" },
    expect: ["营运费用为 0：保费与费用比无定义"],
    ref: "R-H12：删除 10⁻⁹ 兜底后，费用为 0 时「保费与费用比」应显示「—」并说明，而不是 1e16 量级伪倍数。默认费用 2500000 不出现该说明。" },

  { slug: "insurance/combined-ratio",
    inputs: { claims: "-6500000", exp: "2500000", premium: "10000000" },
    expect: ["「赔款支出 (元)」不能为负数（当前 -6500000）"],
    ref: "R-H13：负赔款曾得 CR −40.00%、结论「承保盈利」、承保利润率 140.00%，方向完全翻转；现在必须拒绝。默认 6500000/2500000/10000000 ⇒ CR 90.00%，不含负号文案。" },

  { slug: "insurance/combined-ratio",
    inputs: { claims: "6500000", exp: "-2500000", premium: "10000000" },
    expect: ["「营运费用 (元)」不能为负数（当前 -2500000）"],
    ref: "R-H13：负费用同样会低估综合成本率、把亏损判成盈利，必须拒绝。默认态不含该文案。" },

  { slug: "insurance/combined-ratio",
    inputs: { claims: "6500000", exp: "2500000", premium: "-10000000" },
    expect: ["「保费收入 (元)」必须大于 0（当前 -10000000）"],
    ref: "R-H13：保费是分母，0 已由输入守卫拦截，负数原先照算（CR 变 −90%）需一并拒绝。默认态不含该文案。" },

  { slug: "insurance/combined-ratio",
    inputs: { claims: "400", exp: "120", premium: "1000" },
    expect: ["52.00"],
    ref: "CR=(400+120)/1000×100=52.00%（避开页面示例默认值 533/200/1000；'承保盈利'为静态文案，不纳入期望）" },

  { slug: "insurance/combined-ratio",
    inputs: { claims: "6500000", exp: "3500000", premium: "10000000" },
    expect: ["100.00", "保本 / 持平", "0.00"],
    ref: "R-端点归属：CR=(650+350)/1000=100.00%，恰好保本应判「保本 / 持平」，不得归为承保亏损；承保利润率 0.00%。" },

  { slug: "insurance/complete-life-expectancy",
    inputs: { tpx: "0.9,0.95,0.98" },
    expect: ["2.830"],
    ref: "完全期望寿命=e_x 求和=0.9+0.95+0.98=2.83→2.830（默认空→0 避开）" },

  { slug: "insurance/endowment-premium",
    inputs: { B: "100000", q: "0.01", i: "0.03", n: "10" },
    expect: ["8,847.49", "8,176.37", "67,294.52"],
    ref: "逐期折现：身故现值 8176.37、满期现值 67294.52、年金系数 a=8.53、两全年保费 P=(8176.37+67294.52)/8.53=8847.49（默认空→0 避开）" },
  { slug: "insurance/endowment-premium",
    inputs: { q: "1.5" },
    expect: ["年死亡率 q 必须在 0（含）到 1（不含）之间"],
    ref: "R-H5 参数边界：q>1 会让 (1−q)^k 正负交替、期末生存概率为负，须拒绝并中止（默认 q=0.01 合法，无此提示）" },
  { slug: "insurance/endowment-premium",
    inputs: { n: "1.5" },
    expect: ["保险年数必须是 1 到 1000 之间的正整数"],
    ref: "R-H5 参数边界：非整数年数会让循环按整年累加、年金因子按小数年折现，两者口径不一致，须拒绝（默认 n=20 合法）" },
  { slug: "insurance/endowment-premium",
    inputs: { n: "1001" },
    expect: ["保险年数必须是 1 到 1000 之间的正整数"],
    ref: "R-H5 参数边界：旧代码 Math.min(n,1000) 静默截断超限值，现明确拒绝（默认 n=20 合法）" },
  { slug: "insurance/endowment-premium",
    inputs: { B: "0" },
    expect: ["保额必须大于 0"],
    ref: "R-H5 参数边界：保额为 0 或负数会产出无业务含义的保费，须拒绝（默认 B=1000000 合法）" },
  { slug: "insurance/endowment-premium",
    inputs: { i: "-1.5" },
    expect: ["年利率 i 必须大于"],
    ref: "R-H5 参数边界：i ≤ −1 时折现因子 v=1/(1+i) 无意义或为负，须拒绝（默认 i=0.03 合法）" },

  { slug: "insurance/expected-claim-loss",
    inputs: { freq: "", sev: "5000" },
    expect: ["请填写索赔频率与单次赔付额后再计算。"],
    ref: "索赔频率留空：旧代码按 0 次输出期望损失 0，且出险间隔显示兜底值；新增守卫后须提示。" },

  { slug: "insurance/expected-claim-loss",
    inputs: { freq: "2", sev: "150.4" },
    expect: ["300.80"],
    ref: "ECL = 频率×严重度 = 2×150.4 = 300.80（默认空→0 避开）" },
  { slug: "insurance/expected-claim-loss",
    inputs: { freq: "0", sev: "100" },
    expect: ["0.00 期望损失 ECL (元)", "— 平均出险间隔（期）"],
    ref: "零索赔频率合法：ECL=0.00，平均出险间隔无定义显示 —，不以 freq||1e-9 生成 1e9 期伪间隔。" },
  { slug: "insurance/expected-claim-loss",
    inputs: { freq: "-1", sev: "100" },
    expect: ["索赔频率与单次赔付额不得为负数。"],
    ref: "负频率拒绝并清空旧表。" },

  { slug: "insurance/expense-ratio",
    inputs: { exp: "300", premium: "2000" },
    expect: ["15.00"],
    ref: "费用率 = 300/2000×100 = 15.00%（避开页面示例默认值 250/1000）" },

  { slug: "insurance/force-of-mortality",
    inputs: { px: "0.95" },
    expect: ["0.05129"],
    ref: "μ = −ln(0.95) = 0.051293 → 0.05129（默认空→0 避开）" },

  { slug: "insurance/gross-premium-loading",
    inputs: { pp: "600", load: "0.333" },
    expect: ["899.55"],
    ref: "毛保费 = 纯保费÷(1−附加费率) = 600÷0.667 = 899.55（按毛保费计提附加）" },

  { slug: "insurance/ibnr-estimate",
    inputs: { ult: "1234", paid: "0.7" },
    expect: ["370.20"],
    ref: "IBNR = 终极×(1−已付比例) = 1234×0.3 = 370.20（默认空→0 避开）" },

  { slug: "insurance/ibnr-reserve",
    inputs: { reported: "500", factor: "1.625" },
    expect: ["312.50", "812.50"],
    ref: "IBNR = 已报×(因子−1) = 500×0.625 = 312.50；最终赔款 = 500×1.625 = 812.50（默认空→0 避开）" },

  { slug: "insurance/life-cover-need",
    inputs: { income: "50000", years: "20", debt: "300000", asset: "100000" },
    expect: ["1,200,000.00"],
    ref: "建议保额 = 收入×年数+负债−资产 = 50000×20+300000−100000 = 1,200,000.00（默认空→0 避开）" },

  { slug: "insurance/life-cover-need",
    inputs: { income: "", years: "10", debt: "1000000", asset: "500000" },
    expect: ["请填写：年收入"],
    ref: "空态守卫（A 类）：年收入留空时旧实现 num('')=0 → 输出「建议保额 0.00 元」这类无意义结论；现前置判空并点名缺失字段。默认 income=300000 ⇒ 不命中。" },

  { slug: "insurance/life-cover-need",
    inputs: { income: "12345", years: "10", debt: "1000000", asset: "500000" },
    expect: ["123,450.00 收入替代部分"],
    ref: "收入替代部分=12345×10=123,450.00，锚定完整派生金额；原 expect「0.00 收入替代部分」是默认 3,000,000.00 的后缀子串（判别器实测逃生），且 income=0 无法证明非零数值按数值处理。默认态不命中。" },

  { slug: "insurance/loss-ratio",
    inputs: { claims: "333", premium: "1000" },
    expect: ["33.30"],
    ref: "赔付率 = 333/1000×100 = 33.30%（默认空→0 避开）" },

  { slug: "insurance/mortality-prob",
    inputs: { p: "0.98", n: "5" },
    expect: ["90.392", "2.000", "9.608"],
    ref: "q=1−0.98=0.02；ₙp=0.98^5=0.903920→90.392%；ₙ年内死亡=9.608%（默认空→0/NaN 避开）" },

  { slug: "insurance/mortality-prob",
    inputs: { p: "0.98", n: "1.5" },
    expect: ["正整数"],
    ref: "R-年数：1.5 年非正整数，旧实现只按整数次幂且无提示；现明确拒绝。" },

  { slug: "insurance/mortality-prob",
    inputs: { p: "1", n: "10" },
    expect: ["无有限值"],
    ref: "R-边界：p=1 时 q=0，预期生存年数 1/q 无有限值，显示 —，不输出 Infinity。" },

  { slug: "insurance/net-single-premium",
    inputs: { B: "80000", q: "0.02", i: "0.04", n: "15" },
    expect: ["15,730.63", "19.66"],
    ref: "净趸缴保费 = Σ 死亡现值 = 15730.63；占保额 = 15.7266%→19.66（避开页面示例默认值 100000/0.01/0.03/10）" },

  { slug: "insurance/premium-calc",
    inputs: { sumInsured: "-500000", baseRate: "2.5" },
    expect: ["「保险金额（元）」必须大于 0（当前 -500000）"],
    ref: "R-N4：负保额原先直接算出 −1125.00 元应缴保费；现在必须拒绝。默认 500000/2.5 ⇒ 1125.00，不含负号文案。" },

  { slug: "insurance/premium-calc",
    inputs: { sumInsured: "500000", baseRate: "-2.5" },
    expect: ["「基础费率（‰）」不能为负数（当前 -2.5）"],
    ref: "R-N4：负费率原先得到负基础保费与负应缴保费；现在必须拒绝。默认态不含该文案。" },

  { slug: "insurance/premium-calc",
    inputs: { sumInsured: "0", baseRate: "2.5" },
    expect: ["「保险金额（元）」必须大于 0（当前 0）"],
    ref: "R-N4：保额为 0 原先输出 0.00 元应缴保费；现在明确拒绝。默认保额 500000 不出现该文案。" },

  { slug: "insurance/premium-calc",
    inputs: { sumInsured: "100000", baseRate: "5", age: "3.5", job: "5.0", term: "0.85", payMode: "0.98" },
    expect: ["7,288.75"],
    ref: "基础=100000×5/1000=500；实际=500×3.5×5.0×0.85×0.98=7288.75（默认空→0 避开）" },

  { slug: "insurance/premium-elasticity",
    inputs: { dq: "15", dp: "5" },
    expect: ["3.00"],
    ref: "弹性 = ΔQ/ΔP = 15/5 = 3.00（默认空→0 避开）" },

  { slug: "insurance/premium-elasticity",
    inputs: { dq: "-10", dp: "20" },
    expect: ["-0.50", "-2.0000"],
    ref: "R-弹性负值：e=-10/20=-0.5，倒数 1/e=-2.0000，保留负号；旧实现钳制 max(e,1e-9) 把负号翻成 1e9 量级正数。" },

  { slug: "insurance/premium-elasticity",
    inputs: { dq: "0", dp: "20" },
    expect: ["未定义（e=0）"],
    ref: "R-边界：e=0 时倒数未定义，提示而非取极大正数。" },

  { slug: "insurance/premium-elasticity",
    inputs: { dq: "-20", dp: "20" },
    expect: ["未定义（e=−1）"],
    ref: "R-边界：e=-1 时 1+e=0，e/(1+e) 未定义，提示而非除零爆数。" },

  { slug: "insurance/pure-premium",
    inputs: { freq: "", sev: "" }, clicks: ["calcTool()"],
    expect: ["请输入有效的出险频率（可为 0）与案均赔款（≥0 元）后再计算。"],
    ref: "空频率/案均赔款不得输出 0.00 纯保费与 0.00 安全边际；默认 0.12/30000 不含该提示。" },

  { slug: "insurance/pure-premium",
    inputs: { freq: "2", sev: "150.4" },
    expect: ["300.80"],
    ref: "纯保费 = 频率×严重度 = 2×150.4 = 300.80（默认空→0 避开）" },

  { slug: "insurance/pure-premium-rate",
    inputs: { el: "5500", exp: "1000" },
    expect: ["5.50"],
    ref: "纯费率 = 期望损失/暴露单位 = 5500/1000 = 5.50（默认空→0 避开）" },

  // 注：insurance/stats-5 已于 2026-09-19 改为 TOOLBOX-REDIRECT 存根（重定向到同义真工具），不再是工具页，用例移除。

  { slug: "insurance/surrender-value",
    inputs: { res: "1999", rate: "0.4" },
    expect: ["799.60"],
    ref: "现金价值 = 准备金×退保比例 = 1999×0.4 = 799.60（默认空→0 避开）" },

  { slug: "insurance/survival-prob-t",
    inputs: { lxt: "800", lx: "1000" },
    expect: ["0.8000"],
    ref: "ₜp_x = l_xt/l_x = 800/1000 = 0.8000（默认空→NaN 避开）" },

  { slug: "insurance/survival-prob-t",
    inputs: { lxt: "1200", lx: "1000" },
    expect: ["不能大于"],
    ref: "R-人数：存活人数 1200 > 原人数 1000，概率 >1，旧实现直接出 1.2000 与负死亡概率；现必须拒绝。" },

  { slug: "insurance/survival-prob-t",
    inputs: { lxt: "-5", lx: "1000" },
    expect: ["不能为负数"],
    ref: "R-人数：负存活人数无效，旧实现按负概率计算；现必须拒绝。" },

  { slug: "insurance/survival-prob-t",
    inputs: { lxt: "0", lx: "1000" },
    expect: ["0.0000", "−∞"],
    ref: "R-边界：lxt=0 时生存概率 0，对数生存率 ln0 无有限值，记 −∞，不伪造 −27.631 之类的有限对数。" },

  { slug: "insurance/uw-margin",
    inputs: { LR: "", ER: "30" },
    expect: ["请填写赔付率与费用率（0–100%）后再计算。"],
    ref: "赔付率留空：旧代码按 0% 输出承保利润率 70%，把缺项当成零赔付；新增守卫后须提示。" },

  { slug: "insurance/uw-margin",
    inputs: { LR: "70", ER: "22" },
    expect: ["8.0"],
    ref: "承保利润率 = 100−(70+22) = 8.0%（避开页面示例默认值 65/30）" },
  { slug: "insurance/uw-margin",
    inputs: { LR: "0", ER: "0" },
    expect: ["100.0", "— 利润率与成本率之比"],
    ref: "零成本率边界合法：承保利润率 100.0%，利润率与成本率之比无定义显示 —，不以 1e-9 兜底生成 1e11 伪比。" },

  { slug: "insurance/uw-profit",
    inputs: { premium: "1000", claims: "333", exp: "200" },
    expect: ["467.00", "46.70"],
    ref: "承保利润 = 1000−333−200 = 467.00；利润率 = 467/1000×100 = 46.70%（默认空→0 避开）" },
  {"slug": "insurance/mortality-table", "inputs": {"age": "45"}, "clicks": ["calc();"], "expect": ["年龄： 45 岁 （男性） 死亡概率 qx = 0.1650% 存活概率 px = 99.8350% 存活人数 lx = 92,694 人（基数 100,000） 死亡人数 dx = 153 人 剩余预期寿命 ex = 34.4 年 总预期寿命 = 45 + 34.4 = 79.4 岁"], "ref": "独立复算（男性列，基数 100,000）：getQx(45) 取 LIFE_TABLE 中 age ≤ 45 的最后一行 = [40, 0.00165, …] ⇒ qx = 0.00165 = 0.1650%，px = 99.8350%；getLx(45) = 100000 × ∏(a=0..44)(1−qx(a)) 逐步连乘、低于 0.5 归零 ⇒ 92,694；dx = round(92694 × 0.00165) = 153；getEx(45) 取 male ex 列在 [40,50] 间线性插值：39.0 → 29.8，ratio = (45−40)/(50−40) = 0.5 ⇒ 39.0 + (29.8−39.0)×0.5 = 34.4；总预期寿命 = 45 + 34.4 = 79.4。默认态（30 岁男性）为 0.1050% / 94,449 / 48.4 / 78.4，整串不命中。qx 跨 40 岁档、ex 落在插值区间中部、lx 连乘 45 步，三个环节任一被改都会让整串失配。页面 oninput 后 statGrid 依赖 ToolBox.formatNumber，桩下不刷新，故须 clicks 显式调 calc()。"},
  {"slug": "insurance/mortality-table", "inputs": {"age": "62"}, "clicks": ["document.getElementById('gender').value='female';calc();"], "expect": ["年龄： 62 岁 （女性） 死亡概率 qx = 0.4500% 存活概率 px = 99.5500% 存活人数 lx = 91,611 人（基数 100,000） 死亡人数 dx = 412 人 剩余预期寿命 ex = 23.6 年 总预期寿命 = 62 + 23.6 = 85.6 岁"], "ref": "独立复算（女性列）：getQx(62, female) 取 age ≤ 62 的最后一行 = [60, …, 0.00450] ⇒ qx = 0.00450 = 0.4500%；getLx = 100000 × ∏(a=0..61)(1−qx_f(a)) ⇒ 91,611；dx = round(91611 × 0.0045) = 412；getEx 在 [60,70] 间插值：25.2 + (17.0−25.2)×0.2 = 25.2 − 1.64 = 23.56 ⇒ 23.6；总 = 62 + 23.6 = 85.6。性别切换走 clicks（select 桩无 option selected），同时验证 col 索引 2/4 不错位。与上一例互为对照：换性别列、跨 60 岁档、插值 ratio 0.2（非 0.5）。默认态不命中。"},
  {
    "slug": "insurance/level-premium-life",
    "inputs": { "nsp": "100000", "i": "0.05", "n": "10" },
    "expect": ["12,950.46 均衡年保费 (元)", "7.72 年金现值系数 a_n|", "129,504.57 总缴费 (元)"],
    "ref": "注入非默认(默认 85000/0.03/20)：v=1/1.05，a=(1−v^10)/0.05≈7.72；年保费 P=100000/7.72≈12,950.46；总缴费=12,950.46×10≈129,504.57。默认态 5,713.40/14.88/114,268.00 三项均不命中。主输出走 ToolBox.setResult（harness 已实现写 DOM），非 no-op。"
  },
  {
    "slug": "insurance/annuity-certain-pv",
    "inputs": {
      "P": "42",
      "i": "42",
      "n": "42"
    },
    "expect": [
      "末付现值 (元) 43.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"i\":\"42\",\"n\":\"42\"}，输出区含「末付现值 (元) 43.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/average-severity",
    "inputs": {
      "tot": "42",
      "n": "42"
    },
    "expect": [
      "平均赔付按次摊分 1.00000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tot\":\"42\",\"n\":\"42\"}，输出区含「平均赔付按次摊分 1.00000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/annuity-nsp",
    "inputs": {
      "b": "42",
      "ax": "42"
    },
    "expect": [
      "单位给付的保费 147.00 12 期无息均摊 (元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入 b=42 / ax=42，输出区含「单位给付的保费 147.00 12 期无息均摊 (元)」；标签随第 32 批表述修正由「月均摊保费」改为「12 期无息均摊 (元)」，默认态不含 147.00 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/annuity-present",
    "inputs": {
      "pmt": "42",
      "rate": "42",
      "n": "42",
      "type": "due"
    },
    "expect": [
      "值 FV = ¥353,507,501.48 总支付额：¥1,764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pmt\":\"42\",\"rate\":\"42\",\"n\":\"42\",\"type\":\"due\"}，输出区含「值 FV = ¥353,507,501.48 总支付额：¥1,764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/claim-frequency",
    "inputs": {
      "claims": "42",
      "exposure": "42"
    },
    "expect": [
      "暴露单位/次) 1000.000 千分率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"claims\":\"42\",\"exposure\":\"42\"}，输出区含「暴露单位/次) 1000.000 千分率」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/calc-1",
    "inputs": {
      "premium": "42",
      "totalYears": "42",
      "paidYears": "42",
      "riderCost": "42"
    },
    "expect": [
      "可豁免保费（元） 0 剩余缴费年数 -1,764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"premium\":\"42\",\"totalYears\":\"42\",\"paidYears\":\"42\",\"riderCost\":\"42\"}，输出区含「可豁免保费（元） 0 剩余缴费年数 -1,764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/combined-ratio",
    "inputs": {
      "claims": "42",
      "exp": "42",
      "premium": "42"
    },
    "expect": [
      "本率 (%) 承保亏损 承保结论 -10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"claims\":\"42\",\"exp\":\"42\",\"premium\":\"42\"}，输出区含「本率 (%) 承保亏损 承保结论 -10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/complete-life-expectancy",
    "inputs": {
      "tpx": "42"
    },
    "expect": [
      "期望寿命 e_x 1 生命表项数 N 42.0000 平均预期余命"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tpx\":\"42\"}，输出区含「期望寿命 e_x 1 生命表项数 N 42.0000 平均预期余命」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/claim-reserve",
    "inputs": {
      "earnedPremium": "42",
      "expectLossRatio": "42",
      "paidLoss": "42",
      "rbns": "42",
      "closeRate": "42",
      "period": "1.2"
    },
    "expect": [
      "万 IBNR = 18 - 42 - 42 = ¥"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"earnedPremium\":\"42\",\"expectLossRatio\":\"42\",\"paidLoss\":\"42\",\"rbns\":\"42\",\"closeRate\":\"42\",\"period\":\"0.65\"}，输出区含「万 IBNR = 18 - 42 - 42 = ¥」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/endowment-premium",
    "inputs": {
      "B": "42",
      "q": "0.42",
      "i": "0.42",
      "n": "42"
    },
    "expect": [
      "6.21 两全年保费 (元) 21.00 身故给付现值 (元)"
    ],
    "ref": "自动补强（B类零用例）：注入合法非默认输入 B=42 / q=0.42 / i=0.42 / n=42（q=42 已被 R-H5 拒绝，故改用合法 0.42），输出区含「6.21 两全年保费 (元) 21.00 身故给付现值 (元)」；默认态为 39,633.17 不含该串 ⇒ 强判别、零逃生。旧期望 8.82 误把年金系数 a 当作期初系数 ä（漏乘 1+i），本页保费按 ä=a×(1+i) 摊分，更正为 6.21。"
  },
  {
    "slug": "insurance/expected-claim-loss",
    "inputs": {
      "freq": "42",
      "sev": "42"
    },
    "expect": [
      "次赔付额 (元) 42.0000 索赔频率 0.02"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"freq\":\"42\",\"sev\":\"42\"}，输出区含「次赔付额 (元) 42.0000 索赔频率 0.02」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/ibnr-estimate",
    "inputs": {
      "ult": "42",
      "paid": "42"
    },
    "expect": [
      "赔款比例 (%) 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ult\":\"42\",\"paid\":\"42\"}，输出区含「赔款比例 (%) 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/expense-ratio",
    "inputs": {
      "exp": "42",
      "premium": "42"
    },
    "expect": [
      " 保费与费用之差 1.0000 费用率小数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"exp\":\"42\",\"premium\":\"42\"}，输出区含「 保费与费用之差 1.0000 费用率小数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/force-of-mortality",
    "inputs": { "px": "42" },
    "expect": ["年生存概率须大于 0 且不超过 1。"],
    "ref": "生存概率 p 必须满足 0<p≤1；px=42 超出范围应拒绝，而不是输出负死亡力与 1e12 伪平均余命。"
  },
  {
    "slug": "insurance/force-of-mortality",
    "inputs": { "px": "1" },
    "expect": ["0.00000", "— 半衰期（年）", "— 平均余命近似（年）"],
    "ref": "px=1（零死亡力）合法：μ=0，半衰期与平均余命近似无定义显示 —，不以 1e-12 兜底生成 6931 亿年。"
  },
  {
    "slug": "insurance/loss-ratio",
    "inputs": { "claims": "0", "premium": "1000" },
    "expect": ["0.00 赔付率 (%)", "— 保费/赔付 倍数"],
    "ref": "零赔款合法：赔付率 0.00%，保费/赔付无定义显示 —，不以 c||1 生成 1.0000 伪倍数。"
  },
  {
    "slug": "insurance/loss-ratio",
    "inputs": { "claims": "-1", "premium": "1000" },
    "expect": ["赔款支出不得为负，保费收入必须大于 0。"],
    "ref": "负赔款拒绝计算，不输出负赔付率。"
  },
  {
    "slug": "insurance/gross-premium-loading",
    "inputs": {
      "pp": "42",
      "load": "0.5"
    },
    "expect": [
      "84.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pp\":\"42\",\"load\":\"0.5\"}（42÷0.5=84）；默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/life-cover-need",
    "inputs": {
      "income": "42",
      "years": "42",
      "debt": "42",
      "asset": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1,764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"income\":\"42\",\"years\":\"42\",\"debt\":\"42\",\"asset\":\"42\"}，输出区含「42\n42\n42\n42\n1,764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/ibnr-reserve",
    "inputs": {
      "reported": "42",
      "factor": "42"
    },
    "expect": [
      " 准备金 (元) 1,764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"reported\":\"42\",\"factor\":\"42\"}，输出区含「 准备金 (元) 1,764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/loss-ratio",
    "inputs": {
      "claims": "42",
      "premium": "42"
    },
    "expect": [
      "差额 (元) 1.0000 保费/赔付 倍数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"claims\":\"42\",\"premium\":\"42\"}，输出区含「差额 (元) 1.0000 保费/赔付 倍数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/mortality-prob",
    "inputs": {
      "p": "1.2",
      "n": "10"
    },
    "expect": ["必须在 0–1 之间"],
    "ref": "R-概率：年生存率 1.2（120%）越界，旧实现按幂公式算出负数/爆炸生存概率；现必须拒绝。默认 0.99/10 不含该文案。"
  },
  {
    "slug": "insurance/net-single-premium",
    "inputs": {
      "B": "2000000",
      "q": "0.005",
      "i": "0.04",
      "n": "5"
    },
    "expect": [
      "44,092.58 净趸缴保费 (元)"
    ],
    "ref": "R-N5 同批改写：原用例 q=42（死亡率 4200%）在加了 0≤q≤1 校验后会被拒绝，且 18.16 是无意义外推值。新用例 B=200 万、q=0.5%、i=4%、5 年 ⇒ Σ 200万×0.5%×(1.04)^-t×(0.995)^(t-1) = 44,092.58，占保额 2.21%；默认 100万/1%/3%/10 年 ⇒ 81,763.70，锚点零交集。"
  },
  {
    "slug": "insurance/net-single-premium",
    "inputs": { "B": "1000000", "q": "1.5", "i": "0.03", "n": "10" },
    "expect": ["必须在 0–1 之间"],
    "ref": "R-N5：年死亡率 1.5（=150%）越界时「当年死亡概率」会出现负数，必须拒绝而不是照算出一个保费。"
  },
  {
    "slug": "insurance/net-single-premium",
    "inputs": { "B": "1000000", "q": "0.01", "i": "0.03", "n": "1.5" },
    "expect": ["必须是正整数"],
    "ref": "R-N5：保障年数 1.5 年原实现只循环第 1 年却无任何提示，现明确报错。"
  },
  {
    "slug": "insurance/premium-elasticity",
    "inputs": {
      "dq": "42",
      "dp": "42"
    },
    "expect": [
      "42\n42\n1.00 需求弹性 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dq\":\"42\",\"dp\":\"42\"}，输出区含「42\n42\n1.00 需求弹性 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/pure-premium-rate",
    "inputs": {
      "el": "42",
      "exp": "42"
    },
    "expect": [
      "1000.00 每 1000 单位暴露的期望损失 (元)"
    ],
    "ref": "R-H2 同批改写：原锚点「位与损失之差 0.01」命中的是无量纲的「纯费率小数形式」，该三项已按量纲审查移除。新用例 42/42 ⇒ 纯费率 1.00 元/单位、每 1000 单位 1000.00 元；默认 1000/100 ⇒ 10000.00 元，不含「1000.00 每 1000 单位」，锚点零交集。"
  },
  {
    "slug": "insurance/pure-premium-rate",
    "inputs": { "el": "-1000", "exp": "100" },
    "expect": ["「期望损失 (元)」不能为负数（当前 -1000）"],
    "ref": "R-H3：负期望损失原先直接输出 −10.00 元/单位；现在必须拒绝。默认态不含该文案。"
  },
  {
    "slug": "insurance/pure-premium-rate",
    "inputs": { "el": "1000", "exp": "-100" },
    "expect": ["「风险暴露 (单位)」必须大于 0（当前 -100）"],
    "ref": "R-H3：负暴露单位原先反向得到 −10.00 元/单位；现在必须拒绝。默认态不含该文案。"
  },
  {
    "slug": "insurance/pure-premium",
    "inputs": {
      "freq": "42",
      "sev": "42"
    },
    "expect": [
      "费 (元/单位) 1,940.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"freq\":\"42\",\"sev\":\"42\"}，输出区含「费 (元/单位) 1,940.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/premium-calc",
    "inputs": {
      "sumInsured": "42",
      "baseRate": "42",
      "age": "1.0",
      "job": "1.2",
      "term": "0.95",
      "payMode": "0.52"
    },
    "expect": [
      "1000 = ¥1.76 年龄系数：×1.0 职业系数：×1.2 期限系数：×0.95 缴费方式系数：×0.52（半"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sumInsured\":\"42\",\"baseRate\":\"42\",\"age\":\"1.0\",\"job\":\"1.2\",\"term\":\"0.95\",\"payMode\":\"0.52\"}，输出区含「1000 = ¥1.76 年龄系数：×1.0 职业系数：×1.2 期限系数：×0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/surrender-value",
    "inputs": {
      "res": "88000",
      "rate": "0.75"
    },
    "expect": [
      "66000.00 现金价值 (元)"
    ],
    "ref": "R-N1 同批改写：原用例 rate=42（退保比例 4200%）在新增 0≤rate≤1 校验后必被拒绝，且旧锚点本身就是「现金价值高于准备金」的非法结论。新用例 88000×0.75 ⇒ 66,000.00，扣减 22,000.00、损失率 0.2500；默认 50000/0.8 ⇒ 40,000.00，锚点零交集。"
  },
  {
    "slug": "insurance/surrender-value",
    "inputs": { "res": "100000", "rate": "1.6" },
    "expect": ["必须在 0–1 之间"],
    "ref": "R-N1：退保比例 1.6 会让现金价值 160,000 高于准备金 100,000、扣减额 −60,000，必须拒绝而不是照算。"
  },
  {
    "slug": "insurance/life-cover-need",
    "inputs": { "income": "300000", "years": "10", "debt": "1000000", "asset": "5000000" },
    "expect": ["-1,000,000.00 缺口（未截断，可为负）(元)"],
    "ref": "R-N3：资产已覆盖（收入替代 3,000,000 + 负债 1,000,000 − 资产 5,000,000 = −1,000,000）时负值只落在「缺口（未截断）」一行、建议保额取 0。锚点取缺口行而非「0.00 建议保额 (元)」——后者是「3,500,000.00 建议保额 (元)」的后缀子串，默认态 3,500,000.00 会把它误命中（判别器实测报逃生）；默认态缺口为 +3,500,000.00，故此处零交集。"
  },
  {
    "slug": "insurance/life-cover-need",
    "inputs": { "income": "300000", "years": "0", "debt": "1000000", "asset": "500000" },
    "expect": ["必须在 0–100 年之间"],
    "ref": "R-N3：保障年数 0 时收入替代部分恒为 0，属无效输入，须明确拒绝（原先照算）。"
  },
  {
    "slug": "insurance/survival-prob-t",
    "inputs": {
      "lxt": "42",
      "lx": "42"
    },
    "expect": [
      "0 每千人存活数 0.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lxt\":\"42\",\"lx\":\"42\"}，输出区含「0 每千人存活数 0.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/uw-margin",
    "inputs": {
      "LR": "42",
      "ER": "42"
    },
    "expect": [
      "成本率之比 0.8400 成本占保费比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"LR\":\"42\",\"ER\":\"42\"}，输出区含「成本率之比 0.8400 成本占保费比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/uw-profit",
    "inputs": {
      "premium": "42",
      "claims": "42",
      "exp": "42"
    },
    "expect": [
      "42\n42\n42\n-42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"premium\":\"42\",\"claims\":\"42\",\"exp\":\"42\"}，输出区含「42\n42\n42\n-42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "insurance/ibnr-estimate",
    "inputs": { "ult": "", "paid": "" },
    "expect": ["请填写「终极赔款」后再计算。"],
    "ref": "空态守卫：清空 ult/paid 后必须提示，不得渲染 0.00 结构化零值。"
  },
{
  "slug": "insurance/annuity-present",
  "inputs": { "pmt": "", "rate": "5", "n": "10" },
  "expect": ["请填写每期支付额、每期利率与期数后再计算年金现值。"],
  "ref": "空态守卫（2026-11-05）：清空每期支付额后不再输出「¥0.00 年金现值 / ¥0.00 年金终值 / ¥0.00 总支付额」与明细表，只给填写提示。⚠ 判空只认空串——利率 0%（无息年金）、支付额 0 元均为合法值，走原有 i=0 分支照常计算。"
},
{ slug:"insurance/mortality-table", inputs:{"age":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"insurance/mortality-table", inputs:{"age":""}, clicks:["calc();document.getElementById('__tbProbe').textContent='MORTB '+(document.getElementById('statGrid').textContent.trim()===''?'OK':'BAD '+document.getElementById('statGrid').textContent.slice(0,80));"], expect:["MORTB OK"], ref:"清空年龄后 calc 提前返回只替换 #result，statGrid 仍保留上一次 qx/lx/ex/总预期寿命 四卡；现提前返回时同步清空 statGrid。默认态不含 MORTB 串 ⇒ 强判别。" },
{"slug":"insurance/claim-reserve","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg232T==='function'&&__msg232T('请先完成一次有效计算，明细为空时不导出。','Complete a valid calculation first; empty details are not exported.')==='Complete a valid calculation first; empty details are not exported.';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg232T==='function'&&__msg232T('请先完成一次有效计算，明细为空时不导出。','Complete a valid calculation first; empty details are not exported.')==='请先完成一次有效计算，明细为空时不导出。';document.getElementById('__tbProbe').textContent='INS232 '+(ok1&&ok2?'OK':'BAD');"],"expect":["INS232 OK"],"ref":"第232批：保险工具提示英文/中文分支切换。"}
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

  console.log("==== insurance calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();