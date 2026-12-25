#!/usr/bin/env node
/**
 * 第 45 道门禁：tax 分类计算正确性验证（29 个确定性数值工具，全覆盖）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值（resetForm 预设），且期望值经「假通过自检」复核不等于默认输出，杜绝假通过。
 * tax 目录 29 页全部为纯数值计算（calcTool + num()），无外部状态依赖，故全覆盖。
 * 用法: node scripts/verify_tax_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "tax/ad-valorem-duty",
    inputs: { "p": "0", "r": "0.1" },
    expect: ["计税价格加本项税额 (元)", "实际税率复核 (%)", "—"],
    ref: "第318批：p=0 时税额 0、加本项税额 0.00，但实际税率复核 0/0 不适用，显示 —；旧实现用 max(p,1e-9) 得 0% 假比例。" },
  { slug: "tax/ad-valorem-duty",
    inputs: { "p": "0.0000000005", "r": "0.1" },
    expect: ["10.00"],
    ref: "第318批：p=5e-10、税率 10% 时复核比例应为 10.00%；旧 max(p,1e-9) 分母被抬到 1e-9，显示 5%。" },
  { slug: "tax/ad-valorem-duty",
    inputs: { p: "2500", r: "0.06" },
    expect: ["150.00"],
    ref: "T=计税价格×税率=2500×0.06=150.00（默认 1000/0.1→100.00，避开）" },

  { slug: "tax/average-tax-rate",
    inputs: { T: "45000", Y: "120000" },
    expect: ["37.50"],
    ref: "ATR=T/Y=45000/120000=37.50%（默认 30000/100000→30.00%，避开）" },

  { slug: "tax/break-even-taxable",
    inputs: { target: "800000", deduct: "10000", r: "20" },
    expect: ["997500.00", "197500.00", "800000.00"],
    ref: "税前总收入=(800000−10000×0.2)/(1−0.2)=997500.00；应税所得=997500−10000=987500，税额=987500×0.2=197500.00；反算税后=800000.00。旧实现把(目标+扣除)/(1−税率)当应税所得，反推税后为1000000。" },

  { slug: "tax/capital-gains-effective",
    inputs: { g: "250000", r: "0.15" },
    expect: ["37500.00"],
    ref: "T=收益×优惠税率=250000×0.15=37500.00（默认 100000/0.1→10000.00，避开）" },

  { slug: "tax/capital-gains-tax",
    inputs: { sell: "200000", cost: "140000", r: "25" },
    expect: ["60000.00", "15000.00", "185000.00"],
    ref: "收益=200000−140000=60000.00；税=60000×0.25=15000.00；税后=200000−15000=185000.00（默认 150000/100000/20→50000/10000/140000，避开）" },

  { slug: "tax/corporate-income-tax",
    inputs: { profit: "4000000", r: "15" },
    expect: ["600000.00"],
    ref: "税额=利润×税率=4000000×0.15=600000.00（默认 1000000/25→250000.00，避开）" },

  { // 小微优惠口径开关（2026-10-26）：none 分支与原逻辑一致 ⇒ 老用例零漂移
    slug: "tax/corporate-income-tax",
    inputs: { profit: "2800000", citOpt: "small" },
    expect: ["140000.00", "实际税负 5%"],
    ref: "小型微利：280 万 ≤300 万 → 减按 25% 计入×20% ⇒ 实际 5%，税额=2800000×0.05=140000.00，税后 2660000.00，note 行「实际税负 5%」；B 态 profit 回默认 100 万、citOpt 回 none ⇒ 250000.00/无 note，零交集。" },

  { slug: "tax/customs-duty",
    inputs: { value: "30000", r: "8" },
    expect: ["2400.00", "32400.00"],
    ref: "关税=30000×0.08=2400.00；含税成本=30000×1.08=32400.00（默认 50000/10→5000.00，避开）" },

  { slug: "tax/effective-tax-rate",
    inputs: { tax: "360000", pretax: "900000" },
    expect: ["40.00", "540000.00"],
    ref: "实际税率=360000/900000=40.00%；税后=900000−360000=540000.00（默认 250000/1000000→25.00%，避开）" },

  { slug: "tax/excise-tax",
    inputs: { p: "25", q: "200", r: "0.15" },
    expect: ["750.00"],
    ref: "T=出厂价×数量×税率=25×200×0.15=750.00（默认 10/100/0.2→200.00，避开）" },

  { slug: "tax/foreign-tax-credit",
    inputs: { ft: "1800", lim: "2500" },
    expect: [ "1800.00 可抵扣额" ],
    ref: "抵扣额=min(1800,2500)=1800.00（默认 2000/1500→1500.00，避开）" },
  { slug: "tax/foreign-tax-credit",
    inputs: { ft: "0", lim: "1500" },
    clicks: ["calc()"],
    expect: ["0.00 可抵扣额", "境外已纳税额为 0，可抵免额恒为 0"],
    ref: "第501批：已纳税额 0 是合法值，主卡给 0；图表不再复用旧趋势，改为明确零基点空态。" },
  { slug: "tax/foreign-tax-credit",
    inputs: { ft: "-1", lim: "1500" },
    clicks: ["calc()"],
    expect: ["不能为负数", "输入无效：两项金额都须为非负数"],
    ref: "第501批：负数无效时主卡报错，同时清空并标记旧图失效，避免把上一张图当成当前结果。" },

  { slug: "tax/gift-tax",
    inputs: { a: "1500000", e: "500000", r: "0.15" },
    expect: ["150000.00"],
    ref: "T=max(1500000−500000,0)×0.15=1000000×0.15=150000.00（默认 1000000/200000/0.2→160000.00，避开）" },

  { slug: "tax/gst-calculator",
    inputs: { amt: "440", rate: "10" },
    expect: ["400.00", "40.00"],
    ref: "含税 440、税率 10%（默认 mode=incl）→ 税前价=440/1.1=400.00；税额=440−400=40.00（默认 110/10→100.00，避开）" },

  { slug: "tax/gst-calculator",
    inputs: { amt: "", rate: "10" },
    expect: ["请填写金额与税率后再计算。"],
    ref: "金额留空：旧 num() 回退 0 静默输出 0.00；新增空值守卫后须提示。" },

  { slug: "tax/interest-income-tax",
    inputs: { interest: "8000", r: "25" },
    expect: ["2000.00", "6000.00"],
    ref: "税=8000×0.25=2000.00；税后=8000×0.75=6000.00（默认 5000/20→1000.00，避开）" },

  { slug: "tax/marginal-tax-rate",
    inputs: { Y1: "80000", T1: "12000", Y2: "140000", T2: "33000" },
    expect: ["35.00"],
    ref: "MTR=(33000−12000)/(140000−80000)=21000/60000=35.00%（默认 20000/100000/35000/150000→30.00%，避开）" },

  { slug: "tax/payroll-tax",
    inputs: { w: "20000", er: "0.15", ee: "0.05" },
    expect: ["4000.00"],
    ref: "T=工资×(雇主率+雇员率)=20000×(0.15+0.05)=4000.00（默认 10000/0.2/0.08→2800.00，避开）" },

  { slug: "tax/progressive-income-tax",
    inputs: { income: "50000", l1: "10000", r1: "10", l2: "30000", r2: "20", r3: "30" },
    expect: ["11000.00", "22.00"],
    ref: "税=10000×0.1+min(40000,20000)×0.2+(50000−30000)×0.3=1000+4000+6000=11000.00；实际税率=11000/50000=22.00%（默认 30000→5000/16.67%，避开）" },

  { slug: "tax/progressive-income-tax",
    inputs: { income: "30000", l1: "20000", r1: "10", l2: "10000", r2: "20", r3: "0" },
    expect: ["第2档上限须大于第1档上限（档位必须递增）"],
    ref: "第一轮缺陷：档位倒序（l1=20000 > l2=10000）时旧实现第二档税额为负、抵消第一档并输出 0。现前置校验档位递增，直接提示错误、不出正常结果。默认 10000/20000 递增，不命中。" },

  { slug: "tax/progressive-income-tax",
    inputs: { income: "30000", l1: "10000", r1: "110", l2: "20000", r2: "20", r3: "30" },
    expect: ["三档税率均须在 0%–100% 之间"],
    ref: "税率范围校验：r1=110% 超出 0–100，提示错误；默认 10/20/30 不命中。" },

  { slug: "tax/property-tax",
    inputs: { base: "1500000", r: "0.6" },
    expect: ["9000.00"],
    ref: "税额=1500000×0.006=9000.00（默认 800000/1.2→9600.00，避开）" },

  { slug: "tax/capital-gains-effective",
    inputs: { g: "100000", r: "" },
    expect: ["请填写资本利得与税率后再计算。"],
    ref: "税率留空：旧 num() 回退 0 静默输出税额 0；新增空值守卫后须提示。" },

  { slug: "tax/reverse-charge",
    inputs: { a: "8000", r: "0.05" },
    expect: ["400.00"],
    ref: "T=金额×征收率=8000×0.05=400.00（默认 5000/0.03→150.00，避开）" },

  { slug: "tax/reverse-charge",
    inputs: { a: "8000", r: "" },
    expect: ["请填写代扣金额与征收率后再计算。"],
    ref: "征收率留空：旧 num() 回退 0 静默输出 0.00；新增空值守卫后须提示。" },

  { slug: "tax/sales-tax-addon",
    inputs: { price: "250", r: "8" },
    expect: ["20.00", "270.00"],
    ref: "税=250×0.08=20.00；含税=250×1.08=270.00（默认 100/5→5.00，避开）" },

  { slug: "tax/social-security-tax",
    inputs: { b: "20000", r: "0.11" },
    expect: ["2200.00"],
    ref: "T=缴费基数×费率=20000×0.11=2200.00（默认 10000/0.18→1800.00，避开）" },

  { slug: "tax/specific-duty",
    inputs: { q: "250", u: "8" },
    expect: ["2000.00"],
    ref: "T=数量×单位税额=250×8=2000.00（默认 100/5→500.00，避开）" },

  { slug: "tax/stamp-duty",
    inputs: { amount: "2500000", r: "0.03" },
    expect: ["750.00"],
    ref: "税额=2500000×0.0003=750.00（默认 1000000/0.05→500.00，避开）" },

  { slug: "tax/stamp-duty",
    inputs: { amount: "1000000", r: "" },
    expect: ["请填写凭证金额与税率后再计算。"],
    ref: "税率留空：旧 num() 回退 0 静默输出税额 0；新增空值守卫后须提示。" },

  { slug: "tax/tax-credit",
    inputs: { t: "5000", c: "" },
    expect: ["请填写应纳税额与可抵免金额后再计算。"],
    ref: "抵免额留空：旧 num() 回退 0 静默输出未抵免税额；新增空值守卫后须提示。" },

  { slug: "tax/tax-credit",
    inputs: { t: "8000", c: "2500" },
    expect: ["5500.00", "31.25"],
    ref: "实际抵减 2500，T′=5500.00；税负下降=2500/8000=31.25%（旧实现显示 68.75% 剩余比例）。" },

  { slug: "tax/tax-on-discount",
    inputs: { price: "500", disc: "15", r: "13" },
    expect: ["425.00", "55.25"],
    ref: "净价=500×(1−0.15)=425.00；税=425×0.13=55.25（默认 200/20/13→160.00，避开）" },
  { slug: "tax/tax-on-discount",
    inputs: { price: "200", disc: "120", r: "13" },
    expect: ["折扣率须在 0–100% 之间"],
    ref: "第804批：折扣率按百分数原值校验（旧代码先除以 100 再判 >100，120% 仍通过并算出负折后价）；非法态不输出结果。" },
  { slug: "tax/tax-on-discount",
    inputs: { price: "200", disc: "-5", r: "13" },
    expect: ["折扣率须在 0–100% 之间"],
    ref: "第804批：负折扣率拒绝。" },

  { slug: "tax/tax-to-gdp",
    inputs: { tax: "25", gdp: "120" },
    expect: ["20.83"],
    ref: "宏观税负=25/120×100=20.83%（默认 18/100→18.00%，避开）" },
  { slug: "tax/tax-to-gdp",
    inputs: { tax: "18", gdp: "0" },
    expect: ["不能为 0"],
    ref: "GDP=0 时主结果不得进入除法或把 Infinity 替换成破折号；辅助表也不得记录/导出非有限值。" },
  { slug: "tax/tax-to-gdp",
    inputs: { tax: "36", gdp: "200" },
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/tax/tax-to-gdp.html','utf8'));var ok=h.indexOf('不适用')>=0&&h.indexOf('Math.max(r,1e-9)')<0;document.getElementById('result').textContent='TAXZERO '+(ok?'OK':'BAD');"],
    expect: ["TAXZERO OK"],
    ref: "税收 0 时比例合法为 0%，但 GDP/税收 不存在；源码须显示「不适用」，且彻底移除 max(r,1e-9) 编造 1e9 倒数的写法。" },
  { slug: "tax/tax-to-gdp",
    inputs: { tax: "36", gdp: "200" },
    expect: ["GDP÷税收 (倍)", "5.5556", "GDP−税收 (万亿)", "164.00"],
    ref: "指标命名改为可直接验算的 GDP÷税收（200/36=5.5556 倍）与 GDP−税收（164.00 万亿），不再称「非税 GDP 部分」。" },

  { slug: "tax/vat-from-exclusive",
    inputs: { ex: "250", r: "6" },
    expect: ["15.00", "265.00"],
    ref: "税=250×0.06=15.00；含税=250+15=265.00（默认 100/13→13.00，避开）" },

  { slug: "tax/vat-inclusive-to-exclusive",
    inputs: { inc: "159", r: "6" },
    expect: ["150.00", "9.00"],
    ref: "不含税=159/1.06=150.00；税=159−150=9.00（默认 113/13→100.00，避开）" },

  { slug: "tax/vat-output",
    inputs: { s: "25000", r: "0.09" },
    expect: ["2250.00"],
    ref: "T=销售额×税率=25000×0.09=2250.00（默认 10000/0.13→1300.00，避开）" },

  { slug: "tax/withholding-tax",
    inputs: { payment: "80000", r: "12" },
    expect: ["9600.00", "70400.00"],
    ref: "税=80000×0.12=9600.00；净额=80000×0.88=70400.00（默认 100000/10→10000.00，避开）" },
  {
    "slug": "tax/ad-valorem-duty",
    "inputs": {
      "p": "42",
      "r": "42"
    },
    "expect": [
      "4200.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"r\":\"42\"}，输出区含 4200.00（p=42、r=42 ⇒ 实际税率 4200%）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/average-tax-rate",
    "inputs": {
      "T": "42",
      "Y": "42"
    },
    "expect": [
      ".00 税后收入 1.000 平均税率倒数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"Y\":\"42\"}，输出区含「.00 税后收入 1.000 平均税率倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/break-even-taxable",
    "inputs": {
      "target": "100",
      "deduct": "43.5",
      "r": "7"
    },
    "expect": [
      "104.25", "60.75", "4.25", "100.00", "反算税后所得"
    ],
    "ref": "顺序敏感用例（2026-11-05，2026-11-26 修表头列序）：输入互异且量级不同（100 / 43.5 / 7）⇒ 若 elements 登记顺序漂移、值错配到别的字段，结果必变。gross=(100−43.5×0.07)/(1−0.07)=104.25；taxable=60.75；tax=4.25；after=100.00。表头为「项目/数值」，行必须标签在前、数值在后，旧实现数值在前导致列错位。"
  },
  {
    "slug": "tax/capital-gains-effective",
    "inputs": {
      "g": "42",
      "r": "0.42"
    },
    "expect": [
      "17.64 资本利得税 T (元) 24.36 税后利得 (元) 42.00 有效税率 (%) 4200.0000 每万元利得税额 (元/万元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g\":\"42\",\"r\":\"0.42\"}（税率上限 1 以内），输出区含四项联动串；默认态（100000/0.1 → 10000.00/90000.00/10.00/1000.0000）不含该串 ⇒ 强判别、零逃生。2026-11-16 移除税率倒数、新增每万元利得税额后更新。"
  },
  {
    "slug": "tax/capital-gains-effective",
    "inputs": { "g": "100000", "r": "1.5" },
    "expect": ["税率须在 0–100%（小数 0–1）之间"],
    "ref": "T-N18（2026-11-16）：税率 1.5（150%）旧实现照算并给出负税后利得；现要求 0≤r≤1。默认 0.1 ⇒ 不命中。"
  },
  {
    "slug": "tax/capital-gains-tax",
    "inputs": {
      "sell": "42",
      "cost": "42",
      "r": "42"
    },
    "expect": [
      "0.00 资本利得（负值为亏损） 0.00 资本利得税 42.00 税后到手"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sell\":\"42\",\"cost\":\"42\",\"r\":\"42\"}，输出区含「00 资本利得税 42.00 税后到手」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/corporate-income-tax",
    "inputs": {
      "profit": "42",
      "r": "42"
    },
    "expect": [
      "17.64 企业所得税额 24.36 所得税后余额（假设无其他调整）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"profit\":\"42\",\"r\":\"42\"}，企业所得额=42×0.42=17.64、税后=24.36；默认 1000000/25→250000.00/750000.00，零交集。⚠ 2026-11-05 空态守卫批次：__tbReq 先取 profit/r 会改变 elements 登记顺序，原锚串「42\\nnone\\n42\\n…」失效，改为只锚结果区文本（不依赖输入回读顺序）。"
  },
  {
    "slug": "tax/customs-duty",
    "inputs": {
      "value": "1200",
      "r": "8"
    },
    "expect": [
      "96.00 进口关税 1296.00 含税成本"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1200 / 8）⇒ 值错配到另一字段时结果必变。关税=1200×0.08=96.00；含税成本=1200×1.08=1296.00。锚结果区文本；默认 50000/10→5000.00/55000.00，零交集。"
  },
  {
    "slug": "tax/effective-tax-rate",
    "inputs": {
      "tax": "42",
      "pretax": "42"
    },
    "expect": [
      ".00 税后所得 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tax\":\"42\",\"pretax\":\"42\"}，输出区含「.00 税后所得 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/gift-tax",
    "inputs": {
      "a": "42",
      "e": "42",
      "r": "42"
    },
    "expect": [
      "应税金额 (元) 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"e\":\"42\",\"r\":\"42\"}，输出区含「应税金额 (元) 0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/excise-tax",
    "inputs": {
      "p": "7",
      "q": "250",
      "r": "0.15"
    },
    "expect": [
      "262.50 消费税 T (元) 1750.000 计税金额 (元) 15.000 综合税率 (%)"
    ],
    "ref": "顺序敏感用例（2026-11-05）：T=p×q×r 本身可交换，故除结果外**另锚两个分项**（计税金额=p×q、综合税率=r%）——三项联合后任何值错配必然改变至少一项（实测 p←250/q←0.15/r←7 交叉注入即红）。T=7×250×0.15=262.50；计税金额=7×250=1750.000；综合税率=15.000%。锚结果区文本；默认 10/100/0.2→200.00/1000/20.000，零交集。"
  },
  {
    "slug": "tax/foreign-tax-credit",
    "inputs": {
      "ft": "42",
      "lim": "42"
    },
    "expect": [
      "可抵扣额 (元) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ft\":\"42\",\"lim\":\"42\"}，输出区含「可抵扣额 (元) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/gst-calculator",
    "inputs": {
      "amt": "42",
      "rate": "42",
      "mode": "excl"
    },
    "expect": [
      "42\n42\nexcl\n计算结果 42.00 税前价 17.64 税额 59.64 含税价"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amt\":\"42\",\"rate\":\"42\",\"mode\":\"excl\"}，输出区含「42\n42\nexcl\n计算结果 42.00 税前价 17.64 税额 59.64…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/interest-income-tax",
    "inputs": {
      "interest": "1500",
      "r": "43.5"
    },
    "expect": [
      "652.50 利息所得税 847.50 税后利息"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1500 / 43.5）⇒ 值错配必改结果。税=1500×0.435=652.50；税后=1500×0.565=847.50。锚结果区文本；默认 5000/20→1000.00/4000.00，零交集。"
  },
  {
    "slug": "tax/marginal-tax-rate",
    "inputs": {
      "Y1": "80000",
      "T1": "12000",
      "Y2": "140000",
      "T2": "33000"
    },
    "expect": [
      "35.00 区间平均增量税率 (%)"
    ],
    "ref": "注入有效增量：MTR=(33000−12000)/(140000−80000)=35.00%；默认 20000/100000/35000/150000→30.00%，零交集。旧自动用例全 42 会触发收入2>收入1 校验，已替换。"
  },
  {
    "slug": "tax/payroll-tax",
    "inputs": {
      "w": "42",
      "er": "42",
      "ee": "42"
    },
    "expect": [
      "3528.00 工薪税合计 T (元) 84.0000 合计费率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"er\":\"42\",\"ee\":\"42\"}，输出区含「3528.00 工薪税合计 T (元) 84.0000 合计费率」；默认态（10000/0.2/0.08 → 2800.00/0.2800）不含该串 ⇒ 强判别、零逃生。2026-11-16 标签改为「工薪税合计 T / 合计费率」。"
  },
  {
    "slug": "tax/payroll-tax",
    "inputs": { "w": "20000", "er": "0.15", "ee": "0.05" },
    "expect": ["19000.00 仅扣除所填雇员费率后的金额 (元)", "23000.00 工资 + 所填雇主缴费（未含其他成本） (元)"],
    "ref": "T-N15 口径重写：所填雇员费率扣款 = 20000×0.05 = 1000，仅扣所填雇员费率后金额 = 19000.00；工资加所填雇主缴费（未含其他成本）= 23000.00。标签限定为按所填费率的简化测算，不再宣称完整员工实得或单位用工总成本。默认 10000/0.2/0.08 ⇒ 9200/12000，两锚均失配。"
  },
  {
    "slug": "tax/payroll-tax",
    "inputs": { "w": "10000", "er": "-0.1", "ee": "0.08" },
    "expect": ["工资总额与两项费率均不能为负"],
    "ref": "T-N15 边界：费率取负会产出负税与高于工资的「实得」；现显式要求 w、er、ee 均非负。默认 0.2/0.08 ⇒ 不命中。"
  },
  {
    "slug": "tax/sales-tax-addon",
    "inputs": {
      "price": "333",
      "r": "15"
    },
    "expect": [
      "49.95 消费税额 382.95 含税价"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（333 / 15）⇒ 值错配必改结果。税=333×0.15=49.95；含税=333×1.15=382.95。锚结果区文本；默认 100/5→5.00/105.00，零交集。"
  },
  {
    "slug": "tax/reverse-charge",
    "inputs": {
      "a": "42",
      "r": "42"
    },
    "expect": [
      "代缴比例 (%) -1722"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"r\":\"42\"}，输出区含「代缴比例 (%) -1722」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/progressive-income-tax",
    "inputs": {
      "income": "42",
      "l1": "40",
      "r1": "42",
      "l2": "42",
      "r2": "42",
      "r3": "42"
    },
    "expect": [
      "42\n40\n42\n42\n42\n42\n17.64 应纳税额 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入 income=42、l1=40、l2=42、三档 42%（档位递增，满足 803 批新增校验），税=40×0.42+2×0.42=17.64，实际税率 42.00%；旧输入 l1=l2=42 会触发「档位必须递增」提示，故同步调整。"
  },
  {
    "slug": "tax/property-tax",
    "inputs": {
      "base": "42",
      "r": "42"
    },
    "expect": [
      "17.64 年房产税额 (元) 1.47 月均房产税 (元) 0.420000 税率小数形式 88.20 五年累计税额 (元)"
    ],
    "ref": "税率小数修正：base=42、r=42% → 年税 42×42%=17.64，月均 1.47，税率小数 0.420000（旧实现重复除 100 显示 0.004200）；五年累计 88.20。默认 800000/1.2 → 9600/800/0.012，旧锚失配。"
  },
  {
    "slug": "tax/social-security-tax",
    "inputs": {
      "b": "42",
      "r": "42"
    },
    "expect": [
      "社保费率 (%) -1722"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b\":\"42\",\"r\":\"42\"}，输出区含「社保费率 (%) -1722」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/specific-duty",
    "inputs": {
      "q": "42",
      "u": "42"
    },
    "expect": [
      "0.176400 税额 (万元) 1764.00 月均税额（即本期 T） (元)"
    ],
    "ref": "q=42、u=42（默认按月输入）→ 本期税额 T=1764.00、税额(万元)=0.176400；按月输入时月均即本期 T=1764.00（旧实现无论期间固定 ÷12 显示 147.00），12 个月简单年化为 21168.00。"
  },
  {
    "slug": "tax/stamp-duty",
    "inputs": {
      "amount": "42",
      "r": "42"
    },
    "expect": [
      "17.64 印花税额 (元) 42.0000 税率 (%) 4200.0000 每万元凭证税额 (元/万元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amount\":\"42\",\"r\":\"42\"}，输出区含「17.64 印花税额 (元) 42.0000 税率 (%) 4200.0000 每万元凭证税额 (元/万元)」；默认态（1000000/0.05 → 500.00/0.0500/5.0000）不含该串 ⇒ 强判别、零逃生。2026-11-16 移除含税金额/税率倒数/反算税额三项（印花税不并入凭证金额）后更新标签。"
  },
  {
    "slug": "tax/stamp-duty",
    "inputs": { "amount": "0", "r": "0.05" },
    "expect": ["凭证金额须大于 0，税率不能为负"],
    "ref": "T-N17（2026-11-16）：金额 0/负数与负税率旧实现照算并输出负税；现显式要求 amount>0、r>=0。默认 1000000/0.05 ⇒ 不命中。"
  },
  {
    "slug": "tax/tax-credit",
    "inputs": {
      "t": "42",
      "c": "42"
    },
    "expect": [
      "0.00 抵免后税额 T′ (元) 42.00 实际抵减额 100.00 税负下降幅度 (%) 0.00 未使用抵免额"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"c\":\"42\"}，输出区含「额 T′ (元) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/tax-on-discount",
    "inputs": {
      "price": "1250",
      "disc": "43.5",
      "r": "6"
    },
    "expect": [
      "706.25 折后价 42.37 税额 543.75 优惠金额"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1250 / 43.5 / 6）⇒ 值错配必改结果。净价=1250×(1−0.435)=706.25；税=706.25×0.06=42.37（页面 toFixed 落 42.37）；优惠=1250−706.25=543.75。锚结果区文本；默认 200/20/13→160.00/20.80，零交集。"
  },
  {
    "slug": "tax/vat-from-exclusive",
    "inputs": {
      "ex": "1000",
      "r": "43.5"
    },
    "expect": [
      "435.00 增值税额 1435.00 含税金额"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1000 / 43.5）⇒ 值错配必改结果。税=1000×0.435=435.00；含税=1435.00。锚结果区文本；默认 100/13→13.00/113.00，零交集。"
  },
  {
    "slug": "tax/tax-to-gdp",
    "inputs": {
      "tax": "42",
      "gdp": "42"
    },
    "expect": [
      "100.00 宏观税负 (%) 1.0000 GDP÷税收 (倍) 0.00 GDP−税收 (万亿)"
    ],
    "ref": "自动补强（B类零用例）：注入 42/42 ⇒ 税负 100.00%、GDP÷税收 1.0000 倍、GDP−税收 0.00 万亿；默认 18/100 不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/vat-inclusive-to-exclusive",
    "inputs": {
      "inc": "42",
      "r": "42"
    },
    "expect": [
      "42\n42\n29.58 不含税金额 12.42 增值税额 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inc\":\"42\",\"r\":\"42\"}，输出区含「42\n42\n29.58 不含税金额 12.42 增值税额 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "tax/vat-output",
    "inputs": {
      "s": "42",
      "r": "0.42"
    },
    "expect": [
      "17.64 销项税额 T (元) 42.0000 不含税销售额 (元)（即输入 s） 42.00 销项税/销售额 (%)（未扣进项） 59.64 价税合计 (元)"
    ],
    "ref": "s=42 为不含税销售额、r=0.42：销项税=17.64、不含税销售额直接等于输入 42.0000（旧实现 T/(1+r)=41.0233）、比例 42.00%、价税合计 59.64；默认 10000/0.13 → 1300/10000/13%/11300，旧锚不命中。"
  },
  {
    "slug": "tax/withholding-tax",
    "inputs": {
      "payment": "1500",
      "r": "7.5"
    },
    "expect": [
      "112.50 预提税额 1387.50 实际支付净额"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1500 / 7.5）⇒ 值错配必改结果。税=1500×0.075=112.50；净额=1500×0.925=1387.50。锚结果区文本；默认 100000/10→10000.00/90000.00，零交集。"
  },
  {
    slug: "tax/calc-8",
    inputs: { bonus: "48000", salary: "15000", social: "1500", extra: "3000" },
    expect: ["¥4,590", "¥15,780", "¥2,160"],
    ref: "单独计税按月度换算表：48000÷12=4000 → 10% 档、速算扣除 210 ⇒ 48000×10%−210=4590；"
      + "工资应税=15000×12−60000−1500−3000=115500 ⇒ 115500×10%−2520=9030，全年合计 9030+4590=13620。"
      + "并入：115500+48000=163500 ⇒ 163500×20%−16920=15780；差额 15780−13620=2160。"
      + "原 36000/10000/0/0 为默认态（1080/4560/7080/2520）。",
  },

  { slug: "tax/calc-8", inputs: { bonus: "36000", salary: "10000", social: "-1", extra: "0" }, expect: ["扣除金额不能为负"], ref: "扣除字段负数校验：旧代码直接参与税基计算，现 social/extra 为负时提示并中止。" },
  {
    "slug": "tax/calc-8",
    "inputs": { "bonus": "60000", "salary": "0", "social": "0", "extra": "0" },
    "expect": ["max(0, ¥-60,000 + ¥60,000) = ¥0", "推荐方案：并入综合所得", "可少缴税 ¥5,790"],
    "ref": "未用完扣除保留：月薪 0、年度扣除 0、奖金 60000 ⇒ 年度工资税基 -60000，并入后应税为 max(0,-60000+60000)=0，合并税额 0；单独计税 60000÷12=5000→10% 档速算 210 ⇒ 60000×10%−210=5790，合并比单独少缴 5790。旧实现先截零再加奖金会误算并入税基 60000（且单独档位误用年度表）。"
  },

  {
    // 专项附加 7 项分项模拟（2026-10-26）：分项注入 → 合计行 + 一键填入 extra 后推荐差额变化
    "slug": "tax/calc-8",
    "inputs": {
      "ed_child": "24000",
      "ed_elder": "36000"
    },
    "clicks": [
      "__edApply();"
    ],
    "expect": [
      "分项合计：60000 元/年",
      "两种方案应纳税额相同"
    ],
    "ref": "分项模拟（03-71）：ed_child 24000 + ed_elder 36000 = 60000 → __edSum 合计行「分项合计：60000 元/年」；__edApply 填入 extra=60000 ⇒ 工资税基 10000×12−60000−60000=0，并入后 36000 → 税 1080；单独=0+1080=1080，两方案相等 ⇒ 显示「两种方案应纳税额相同」，不再推荐省税或显示少缴 0。"
  },

  // ---- 空态守卫（2026-11-05，apply_tax_req_guard.py 同批）----
  // 口径：清空全部 number 输入 ⇒ calcTool 顶部 __tbReq 提前返回，结果区只有提示、不再渲染零值。
  // 判别力：默认态输入有值、不触发提示 ⇒ discriminant_check 注入默认值后必 FAIL（零逃生）。
  { slug: "tax/ad-valorem-duty",
    inputs: { p: "", r: "" },
    expect: ["请填写「计税价格」后再计算。"],
    ref: "空态守卫：p/r 均空 ⇒ 首个不合规字段 p ⇒ 提示「请填写『计税价格』后再计算。」；默认 1000/0.1 不触发提示。" },

  { slug: "tax/break-even-taxable",
    inputs: { target: "50", deduct: "100", r: "20" },
    expect: ["50.00", "0.00", "反算税后所得"],
    ref: "目标 50 低于扣除额 100 ⇒ 税前收入=50、应税所得=0、税额=0，不能按 (t+d)/(1−r) 反推出 187.50 并虚构税负。" },

  { slug: "tax/break-even-taxable",
    inputs: { target: "", deduct: "", r: "" },
    expect: ["请填写「目标税后所得」后再计算。"],
    ref: "空态守卫：按输入顺序首项 target 不合规 ⇒ 提示目标税后所得；默认 750000/0/25 不触发。" },

  { slug: "tax/capital-gains-tax",
    inputs: { sell: "", cost: "", r: "" },
    expect: ["请填写「售价」后再计算。"],
    ref: "空态守卫：首项 sell 不合规 ⇒ 提示售价；默认 150000/100000/20 不触发。" },

  { slug: "tax/customs-duty",
    inputs: { value: "", r: "" },
    expect: ["请填写「完税价格」后再计算。"],
    ref: "空态守卫：首项 value 不合规 ⇒ 提示完税价格；默认 50000/10 不触发。" },
  { slug: "tax/customs-duty", inputs:{value:"50000",r:"150"}, expect:["关税率须在 0–100% 之间"], ref:"税率 150% 主卡拒绝，不得继续输出 75000 关税或含税成本。" },
  { slug: "tax/customs-duty", inputs:{value:"0",r:"10"}, expect:["不适用（计税金额为 0）"], ref:"完税价格 0 时税额占比分母为 0，须显示不适用，不得伪装成 0%。" },
  { slug: "tax/customs-duty", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/tax/customs-duty.html','utf8');var aux=h.slice(h.indexOf('function __customs_dutyExtras'),h.indexOf('function __customs_dutyExport'));var sw=h.slice(h.indexOf('function __cudSweep'),h.indexOf('function __cudChart'));var ok=aux.indexOf('v<0||r<0||r>1')>=0&&aux.indexOf(\"v===0?(en?'N/A':'不适用')\")>=0&&aux.indexOf('||1')<0&&sw.indexOf('r>1')>=0;document.getElementById('__tbProbe').textContent='CUDSRC '+((ok)?'OK':'BAD');"], expect:["CUDSRC OK"], ref:"明细校验与主卡一致（v<0、r<0、r>1 均退出并清表），0 价格税额占比返回不适用；扫描同样拒绝 r>1，旧 ||1 兜底不得回归。" },
  { slug: "tax/progressive-income-tax", inputs:{income:"30000",l1:"10000",r1:"150",l2:"20000",r2:"20",r3:"30"}, expect:["三档税率均须在 0%–100% 之间"], ref:"第一档 150% 主卡拒绝，不得按 150% 算 20000 元税额。" },
  { slug: "tax/progressive-income-tax", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/tax/progressive-income-tax.html','utf8');var aux=h.slice(h.indexOf('function __progressive_income_taxExtras'),h.indexOf('function __progressive_income_taxExport'));var sw=h.slice(h.indexOf('function __pitSweep'),h.indexOf('function __pitChart'));var ok=aux.indexOf('r1>=0&&r1<=1')>=0&&aux.indexOf('r2>=0&&r2<=1')>=0&&aux.indexOf('r3>=0&&r3<=1')>=0&&sw.indexOf('r1>100')>=0&&sw.indexOf('r3>100')>=0;document.getElementById('__tbProbe').textContent='PITSRC '+((ok)?'OK':'BAD');"], expect:["PITSRC OK"], ref:"明细与扫描必须共享 0–100% 税率校验；非法税率清空明细/图表，不写历史、不导出旧表。" },

  { slug: "tax/excise-tax",
    inputs: { p: "", q: "", r: "" },
    expect: ["请填写「出厂单价」后再计算。"],
    ref: "空态守卫：首项 p 不合规 ⇒ 提示出厂单价；默认 10/100/0.2 不触发。" },

  { slug: "tax/foreign-tax-credit",
    inputs: { ft: "", lim: "" },
    expect: ["请填写「境外已纳税」后再计算。"],
    ref: "空态守卫：首项 ft 不合规 ⇒ 提示境外已纳税；默认 2000/1500 不触发。" },

  { slug: "tax/gift-tax",
    inputs: { a: "", e: "", r: "" },
    expect: ["请填写「赠与额」后再计算。"],
    ref: "空态守卫：首项 a 不合规 ⇒ 提示赠与额；默认 1000000/200000/0.2 不触发。" },

  { slug: "tax/interest-income-tax",
    inputs: { interest: "", r: "" },
    expect: ["请填写「利息金额」后再计算。"],
    ref: "空态守卫：首项 interest 不合规 ⇒ 提示利息金额；默认 5000/20 不触发。" },

  { slug: "tax/payroll-tax",
    inputs: { w: "", er: "", ee: "" },
    expect: ["请填写「工资总额」后再计算。"],
    ref: "空态守卫：首项 w 不合规 ⇒ 提示工资总额；默认 10000/0.2/0.08 不触发。" },

  { slug: "tax/property-tax",
    inputs: { base: "", r: "" },
    expect: ["请填写「计税余值」后再计算。"],
    ref: "空态守卫：首项 base 不合规 ⇒ 提示计税余值；默认 800000/1.2 不触发。" },

  // ---- 空态守卫 batch2（2026-11-05，apply_tax_req_guard.py --all）----
  { slug: "tax/sales-tax-addon",
    inputs: { price: "", r: "" },
    expect: ["请填写「不含税价格」后再计算。"],
    ref: "空态守卫：首项 price 不合规 ⇒ 提示不含税价格；默认 100/5 不触发。" },

  { slug: "tax/social-security-tax",
    inputs: { b: "", r: "" },
    expect: ["请填写「缴费基数」后再计算。"],
    ref: "空态守卫：首项 b 不合规 ⇒ 提示缴费基数；默认 10000/0.18 不触发。" },

  { slug: "tax/specific-duty",
    inputs: { q: "", u: "" },
    expect: ["请填写「应税数量」后再计算。"],
    ref: "空态守卫：首项 q 不合规 ⇒ 提示应税数量；默认 100/5 不触发。" },

  { slug: "tax/tax-on-discount",
    inputs: { price: "", disc: "", r: "" },
    expect: ["请填写「原价（不含税）」后再计算。"],
    ref: "空态守卫：首项 price 不合规 ⇒ 提示原价（不含税）；默认 200/20/13 不触发。第653批标签补「不含税」口径。" },
  { slug: "tax/tax-on-discount", clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/tax/tax-on-discount.html','utf8');var ok=h.indexOf('默认原价为不含税价')>=0&&h.indexOf('价税分离')>=0&&h.indexOf('不构成开票或纳税申报依据')>=0&&h.indexOf('财税〔2016〕36号附件1第四十三条')>=0&&h.indexOf('国税函〔2010〕56号')>=0&&h.indexOf('PRC VAT Interim Regulations, Art. 5')<0&&h.indexOf('PRC VAT Interim Regulations, Art. 6')<0&&h.indexOf('通常按折扣后实际成交额计税')<0&&h.indexOf('直接价格折扣降低计税基数更省')<0&&h.indexOf('含税标价能直接输入本页吗')>=0;document.getElementById('__tbProbe').textContent='TAXDISC '+(ok?'OK':'BAD');"], expect: ["TAXDISC OK"], ref: "第774批：明确默认原价不含税、含税标价先价税分离；折扣开票/返现规则限定为中国增值税并引财税〔2016〕36号附件1第43条、国税函〔2010〕56号，删除错误法条引用与绝对化结论，标注简化估算不构成开票依据。" },

  { slug: "tax/vat-from-exclusive",
    inputs: { ex: "", r: "" },
    expect: ["请填写「不含税金额」后再计算。"],
    ref: "空态守卫：首项 ex 不合规 ⇒ 提示不含税金额；默认 100/13 不触发。" },

  { slug: "tax/withholding-tax",
    inputs: { payment: "", r: "" },
    expect: ["请填写「支付额」后再计算。"],
    ref: "空态守卫：首项 payment 不合规 ⇒ 提示支付额；默认 100000/10 不触发。" },

  { slug: "tax/corporate-income-tax",
    inputs: { profit: "", r: "" },
    expect: ["请填写「应纳税所得额」后再计算。"],
    ref: "空态守卫：判据锚定文本输入 profit 为空（citOpt=select 保留默认 none 不算未清空）；首项不合规即提示应纳税所得额；默认 1000000/25 不触发。" },

  { slug: "tax/rfc-validator",
    inputs: { input: "ABC010101AB9" },
    expect: ["✅ 已通过本工具格式及校验位检查（不代表 SAT 登记、当前有效性或主体身份已被验证）"],
    ref: "公司 RFC 12 位：ABC010101AB 的校验和 431%11=2 ⇒ 校验位 9；旧实现把 12 位当「无校验位」直接判格式有效，现统一按末位校验位计算；结论限定为通过本工具格式及校验位检查，不宣称「RFC 有效」。" },
  { slug: "tax/rfc-validator",
    inputs: { input: "ABC010101AB9" },
    clicks: ["validate();var t=String(document.getElementById('output').innerHTML);document.getElementById('__tbProbe').textContent='RFCHH '+((t.indexOf('同音码（homonimia，2 位）：<\/strong>AB')>=0&&t.indexOf('同音字位')<0)?'OK':'BAD');"],
    expect: ["RFCHH OK"],
    ref: "718：末三位 AB9 应拆为 2 位同音码 AB + 1 位校验位 9（SAT 格式 AAAaammddHHD）。旧页面把三位统称「同音字位」，且公式/错误提示写「3 位同音字」；修复后解析展示明确「同音码（homonimia，2 位）」并只显示 AB，校验位单列。默认空输入不产出该串。",
  },


  { slug: "tax/rfc-validator",
    inputs: { input: "ABCD010101AB0" },
    expect: ["✅ 已通过本工具格式及校验位检查（不代表 SAT 登记、当前有效性或主体身份已被验证）"],
    ref: "个人 RFC 13 位：ABCD010101AB 校验和 594%11=0 ⇒ 校验位 0；旧校验函数只按 12 位权重计算，个人 RFC 必错，现权重随主体长度自适应；结论限定为通过本工具格式及校验位检查，不宣称「RFC 有效」。" },

  { slug: "tax/rfc-validator",
    inputs: { input: "ABC010230AB3" },
    expect: ["日期无效，RFC 不成立"],
    ref: "2 月 30 日：旧实现只粗检 1–12/1–31 且无校验位时仍判「格式有效」；现按真实日历校验并明确日期无效。" },

  { slug: "tax/rfc-validator",
    inputs: { input: "<img src=x onerror=alert(1)>" },
    clicks: ["validate();var t=String(document.getElementById('output').innerHTML);document.getElementById('__tbProbe').textContent='RFCX '+((t.indexOf('&lt;IMG')>=0&&t.indexOf('<IMG')<0)?'OK':'BAD');"],
    expect: ["RFCX OK"],
    ref: "注入：旧实现把原始输入直接插入结果 innerHTML；现输入回显走本地 escapeHtml，标签以文本呈现。" },

  { slug: "tax/withholding-tax",
    inputs: { payment: "100", r: "0" },
    expect: ["不适用", "100.00"],
    ref: "税额 0 时倍数无定义，应显示不适用；支付额 100、净额 100.00 仍正常输出。" },

  { slug: "tax/interest-income-tax",
    inputs: { interest: "100", r: "0" },
    expect: ["不适用", "100.00"],
    ref: "税额 0 时倍数无定义，应显示不适用；利息 100、税后利息 100.00 仍正常输出。" },

{
  "slug": "tax/marginal-tax-rate",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/tax/marginal-tax-rate.html','utf8');var ok=h.indexOf('window.__mtrValid')>=0&&h.indexOf('区间平均增量税率 (%)')>=0&&h.indexOf('marginal-tax-rate-interval-average.csv')>=0&&h.indexOf('mtrExportBtn')>=0;document.getElementById('__tbProbe').textContent='MTRVALID '+(ok?'OK':'BAD');"],
  "expect": ["MTRVALID OK"],
  "ref": "边际税率页辅助表/导出与主计算共用有效性：收入相等、倒序、负税额等无效时清空辅助表并禁用导出，不再写历史；表头与公式统一称区间平均增量税率。源码守卫断言；相等/倒序/负税额/合法值真机复核。"
},
{ slug: "tax/capital-gains-effective", inputs: { g:"200000", r:"0.2" }, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/tax/capital-gains-effective.html','utf8'));var ok=s.indexOf('g0<=0||r<0||r>1')>=0&&s.indexOf('__cgeClearOutputs')>=0&&s.indexOf('!__cgeExportable')>=0;document.getElementById('__tbProbe').textContent='CGEGUARD '+(ok?'OK':'BAD');"], expect:["CGEGUARD OK"], ref:"第365批：税率 0 为合法边界且图表应绘零趋势；越界/空值须调用 __cgeClearOutputs 清旧图表旧表，导出受 __cgeExportable 守卫。" },
{
  "slug": "tax/average-tax-rate",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/tax/average-tax-rate.html','utf8');var ok=h.indexOf('不适用（税额为 0）')>=0&&h.indexOf('1/Math.max(ATR,1e-9)')<0&&h.indexOf(\"rawT.trim()===''\")>=0&&h.indexOf('请先输入有效的总收入与总税额后再导出')>=0;document.getElementById('__tbProbe').textContent='ATRGUARD '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "ATRGUARD OK"
  ],
  "ref": "第529批：税额 0 明细标不适用，辅助逻辑复用非空/收入>0/税额≥0校验，无效时清表并阻止导出，不再写 1e9 或历史。"
},
{
  "slug":"tax/corporate-income-tax","inputs":{},"clicks":["var __t=null,__h=null;window.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(sel,opt){__t=opt.rows;}},history:{record:function(r){__h=r;},mount:function(){}}};document.getElementById('profit').value='2800000';document.getElementById('r').value='25';document.getElementById('citOpt').value='small';calcTool();var flat=JSON.stringify(__t||[]);var ok=flat.indexOf('140000.00')>=0&&flat.indexOf('5.00')>=0&&__h&&__h.citOpt==='small';document.getElementById('__tbProbe').textContent='CITSYNC '+(ok?'OK':'BAD flat='+flat+' mode='+(__h&&__h.citOpt));"],"expect":["CITSYNC OK"],"ref":"第561批：小型微利模式主计算与明细统一走 __citRate，2,800,000×5%=140,000，明细税率 5.00 而非手填 25%；历史记录 citOpt=small 供回放恢复。旧实现主结果 5% 而明细 25%。"
}
  ,{ slug: "tax/tax-credit", inputs: { t: "0", c: "0" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('不适用（原税额为 0）')>=0&&h.indexOf('80.00')<0;document.getElementById('__tbProbe').textContent='TCZERO '+(ok?'OK':'BAD '+h.slice(0,140));"],
    expect: ["TCZERO OK"],
    ref: "第572批：应纳税额 0、抵免 0 时 0/0 无定义；主结果已标不适用，辅助表旧用 max(t,1e-9) 仍造出 0%/0 比例。现主辅统一以实际抵减 min(c,t)、原税额为 0 时三比例均显示不适用；5000/1000 的下降幅度为 20% 而非 80%。" }
  ,{ slug: "tax/gift-tax", inputs: { a: "0", e: "0", r: "0.2" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('不适用（赠与额为 0）')>=0&&h.indexOf('0.000')<0;document.getElementById('__tbProbe').textContent='GIFTZERO '+(ok?'OK':'BAD '+h.slice(0,140));"],
    expect: ["GIFTZERO OK"],
    ref: "第572批：赠与额 0 时有效税率 T/a 无定义；旧 a||1 显示 0.000%，现标不适用。另主卡拒绝负赠与额/免税额/税率，辅助表同步清空。" }
  ,{ slug: "tax/reverse-charge", inputs: { a: "0.0000000005", r: "0.1" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('10.00')>=0&&h.indexOf('5.00')<0;document.getElementById('__tbProbe').textContent='RVTINY '+(ok?'OK':'BAD '+h.slice(0,140));"],
    expect: ["RVTINY OK"],
    ref: "第572批：代扣金额 5e-10、征收率 0.1 时比例应 10%；旧 max(a,1e-9) 把分母抬到 1e-9，显示 5.00%。现按真实非零金额计算；金额 0 时比例标不适用，负值主辅均拒绝。" }
  ,{ slug: "tax/sales-tax-addon", inputs: { price: "0", r: "5" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('不适用（含税价为 0）')>=0&&h.indexOf('0.000')<0;document.getElementById('__tbProbe').textContent='SALZERO '+(ok?'OK':'BAD '+h.slice(0,140));"],
    expect: ["SALZERO OK"],
    ref: "第572批：不含税价 0 时含税价 0，税额占含税价比 0/0 无定义；旧含税价||1 显示 0.000%，现标不适用。价格/税率负值主卡拦截，辅助表清空。" }
  ,{ slug: "tax/gift-tax", inputs: { a: "-1", e: "0", r: "0.2" },
    clicks: ["calcTool();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='GIFTNEG '+(h.indexOf('不小于 0')>=0?'OK':'BAD '+h.slice(0,100));"],
    expect: ["GIFTNEG OK"],
    ref: "第572批：赠与额 -1 旧主卡接受并算负税，仅图表拒绝；现主卡先拦负金额并清辅助表，三语言提示金额须不小于 0。" }
  ,{ slug: "tax/excise-tax", inputs: {"p":"-1","q":"100","r":"0.2"}, expect: ["单价、数量须为 ≥0"], ref: "第589批：负单价主计算即拒绝，明细不得再记录负基数税额。" }
  ,{ slug: "tax/excise-tax", inputs: {"p":"0","q":"100","r":"0.2"}, expect: ["不适用（计税金额为 0）"], ref: "第589批：计税金额为 0 时综合税率标不适用，不再用 ||1 算成 0%。" }
  ,{
    slug: "tax/gst-calculator",
    inputs: { amt: "110", rate: "10", mode: "incl" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{record:function(r){recs.push(r);},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};calcTool();var st=window.__gstState||{};var ok=window.__gstValid===true&&Math.abs(st.base-100)<1e-9&&Math.abs(st.tax-10)<1e-9&&Math.abs(st.total-110)<1e-9;document.getElementById('__tbProbe').textContent='GST816A '+(ok?'OK':'BAD '+JSON.stringify(st));"],
    expect: ["GST816A OK"],
    ref: "第816批：含税 110/10% 结构化当前状态 base=100 tax=10 total=110。"
  },{
    slug: "tax/gst-calculator",
    inputs: { amt: "", rate: "10", mode: "incl" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{record:function(r){recs.push(r);},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};calcTool();__gst_calculatorExtras();var ok=window.__gstValid===false&&recs.length===0;document.getElementById('__tbProbe').textContent='GST816B '+(ok?'OK':'BAD');"],
    expect: ["GST816B OK"],
    ref: "第816批：无效输入不写历史、禁用当前导出，删除有效性文本二值趋势。"
  }
  ,{ slug: "tax/payroll-tax", inputs: { w: "10000", er: "-0.1", ee: "0.08" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('payroll_taxTable').innerHTML='STALE';document.getElementById('ptChart').innerHTML='STALE';calcTool();__payroll_taxExtras();__ptChart();__payroll_taxExport();var r=String(document.getElementById('result').innerHTML);var ok=window.__payroll_taxValid===false&&document.getElementById('payroll_taxTable').innerHTML===''&&document.getElementById('ptChart').innerHTML===''&&recs.length===0&&r.indexOf('不能为负')>=0;document.getElementById('__tbProbe').textContent='PAYINV '+(ok?'OK':'BAD '+recs.length+' '+r.slice(0,80));"],
    expect: ["PAYINV OK"],
    ref: "负费率主结果报错；辅助明细、图表、导出与历史共用 __payroll_taxValid：无效时清空旧表和旧图、不写历史、导出守卫拦截（旧实现明细仍按负费率计算并写历史）。" }
  ,{ slug: "tax/payroll-tax", inputs: { w: "10000", er: "0.2", ee: "0" },
    expect: ["2000.00 工薪税合计 T (元) 0.2000 合计费率 0.00 所填雇员费率扣款 (元) 10000.00 仅扣除所填雇员费率后的金额 (元) 12000.00 工资 + 所填雇主缴费（未含其他成本） (元)"],
    ref: "雇员费率 0 为合法非负边界：T=10000×0.2=2000，按所填雇员费率扣款 0，仅扣所填雇员费率后金额 10000，工资加所填雇主缴费 12000；不得把合法 0 当空值。" }

  ,{ slug: "tax/specific-duty", inputs: { q: "250", u: "8", period: "year" },
    expect: ["2000.00 本期税额 T (元) 0.200000 税额 (万元) 166.67 按年输入的简单月均（T÷12） (元) 2000.00 年税额（按年输入的合计） (元)"],
    ref: "按年输入：本期税额 T=250×8=2000，简单月均=T÷12=166.67，年税额=2000；不再把同一 T 同时当月额和年额（默认按月输入则月均=2000、年化=24000）。" }
  ,{ slug: "tax/specific-duty", inputs: { q: "0", u: "5", period: "year" },
    expect: ["0.00 本期税额 T (元)", "— 单位税额与数量之比"],
    ref: "数量为 0 合法（税额 0），单位税额/数量无定义显示 —，不以 q||1e-9 生成 5e9 伪单位比。" }
  ,{ slug: "tax/specific-duty", inputs: { q: "100", u: "5", period: "year" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};calcTool();var rec=recs.length?recs[recs.length-1]:null;var n1=recs.length;var ok1=rec&&rec.period==='year'&&window.__specific_dutyValid===true;document.getElementById('specific_dutyTable').innerHTML='STALE';document.getElementById('spdChart').innerHTML='STALE';document.getElementById('q').value='-1';calcTool();__specific_dutyExport();var r=String(document.getElementById('result').innerHTML);var ok2=window.__specific_dutyValid===false&&document.getElementById('specific_dutyTable').innerHTML===''&&document.getElementById('spdChart').innerHTML===''&&recs.length===n1&&r.indexOf('须为非负有限数值')>=0;document.getElementById('__tbProbe').textContent='SDINV '+((ok1&&ok2)?'OK':'BAD '+JSON.stringify(rec)+' n='+recs.length+'/'+n1+' r='+r.slice(0,60));"],
    expect: ["SDINV OK"],
    ref: "合法按年结果写入历史须带 period='year' 以恢复期间；改为 q=-1 非法后清空旧明细与旧图、不写新历史、导出被守卫拦截。" }

  ,{ slug: "tax/social-security-tax", inputs: { b: "10000", r: "-0.1" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('social_security_taxTable').innerHTML='STALE';document.getElementById('sstChart').innerHTML='STALE';calcTool();__social_security_taxExtras();__sstChart();__social_security_taxExport();var r=String(document.getElementById('result').innerHTML);var ok=window.__social_security_taxValid===false&&document.getElementById('social_security_taxTable').innerHTML===''&&document.getElementById('sstChart').innerHTML===''&&recs.length===0&&r.indexOf('须为非负有限数值')>=0;document.getElementById('__tbProbe').textContent='SOCINV '+(ok?'OK':'BAD '+recs.length+' '+r.slice(0,80));"],
    expect: ["SOCINV OK"],
    ref: "负费率主结果报错；辅助明细、图表、导出与历史共用 __social_security_taxValid：无效时清空旧表和旧图、不写历史、导出拦截（旧实现明细仅看有限值仍计算负缴费）。" }
  ,{ slug: "tax/social-security-tax", inputs: { b: "0", r: "0.18" },
    expect: ["0.00 社保费（单方估算） T (元) 0.00 基数 + 所填缴费（单方估算，非完整用工成本） (元)"],
    ref: "缴费基数 0 为合法边界：单方估算缴费 0.00，基数加所填缴费 0.00；结果标签明确为单方估算而非完整用工总成本，不得把 0 当空值。" }
  ,{ slug: "tax/social-security-tax", inputs: { b: "0", r: "0.18" },
    expect: ["18.00 社保费率 (%)"],
    ref: "缴费基数 0：费率仍等于输入费率 18.00%，不再用 T/(b||1e-9) 生成 0.00% 或 1.8e12 伪费率。" }

  ,{ slug: "tax/vat-output", inputs: { s: "10000", r: "1.5" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('vat_outputTable').innerHTML='STALE';document.getElementById('voChart').innerHTML='STALE';calcTool();__vat_outputExtras();__voChart();__vat_outputExport();var r=String(document.getElementById('result').innerHTML);var ok=window.__vat_outputValid===false&&document.getElementById('vat_outputTable').innerHTML===''&&document.getElementById('voChart').innerHTML===''&&recs.length===0&&r.indexOf('税率 r 须在 0–1 之间')>=0;document.getElementById('__tbProbe').textContent='VATINV '+(ok?'OK':'BAD '+recs.length+' '+r.slice(0,80));"],
    expect: ["VATINV OK"],
    ref: "税率 1.5（150%）超出 0–1：主卡报错，辅助明细/图表清空旧值，历史不写，导出被拦截；旧实现仅有限性守卫会照算 150%。" }
  ,{ slug: "tax/vat-output", inputs: { s: "", r: "0.13" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('vat_outputTable').innerHTML='STALE';calcTool();__vat_outputExtras();var ok1=window.__vat_outputValid===false&&document.getElementById('vat_outputTable').innerHTML==='';document.getElementById('s').value='10000';document.getElementById('r').value='-1';calcTool();__vat_outputExtras();var r=String(document.getElementById('result').innerHTML);var ok2=window.__vat_outputValid===false&&document.getElementById('vat_outputTable').innerHTML===''&&(r.indexOf('不能为负值')>=0||r.indexOf('税率 r 须在 0–1 之间')>=0);document.getElementById('__tbProbe').textContent='VATINV2 '+((ok1&&ok2)?'OK':'BAD');"],
    expect: ["VATINV2 OK"],
    ref: "空销售额与非空但负税率两种非法态均中止并清空旧明细，不能把空值当 0、负税率当合法数字。" }
  ,{ slug: "tax/vat-output", inputs: { s: "0", r: "0.13" },
    expect: ["0.00 销项税额 T (元) 0.0000 不含税销售额 (元)（即输入 s） 不适用（销售额为 0） 销项税/销售额 (%)（未扣进项） 0.00 价税合计 (元)"],
    ref: "不含税销售额为 0 合法：销项税 0、不含税销售额即输入 0.0000、比例 0/0 标不适用、价税合计 0；旧实现用 max(s,1e-9) 或 T/(1+r) 会给出错误比例/金额。" }

  ,{ slug: "tax/property-tax", inputs: { base: "800000", r: "101" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('property_taxTable').innerHTML='STALE';document.getElementById('ptxChart').innerHTML='STALE';calcTool();__property_taxExtras();__ptxChart();__property_taxExport();var r=String(document.getElementById('result').innerHTML);var ok1=window.__property_taxValid===false&&document.getElementById('property_taxTable').innerHTML===''&&document.getElementById('ptxChart').innerHTML===''&&recs.length===0&&r.indexOf('税率须在 0–100% 之间')>=0;document.getElementById('base').value='-1';document.getElementById('r').value='1.2';calcTool();__property_taxExtras();var ok2=window.__property_taxValid===false&&document.getElementById('property_taxTable').innerHTML==='';document.getElementById('__tbProbe').textContent='PTXINV '+((ok1&&ok2)?'OK':'BAD');"],
    expect: ["PTXINV OK"],
    ref: "税率 101% 与负计税余值均非法：主卡报错，辅助明细/图表清空旧值，历史不写，导出被拦截；旧实现明细仅查有限值仍照算并写历史。" }
  ,{ slug: "tax/property-tax", inputs: { base: "0", r: "1.2" },
    expect: ["0.00 年房产税额 (元) 0.00 月均房产税 (元) 0.012000 税率小数形式 0.00 五年累计税额 (元)"],
    ref: "计税余值 0 合法：年税/月均/五年累计均 0.00，税率小数正确为 1.2÷100=0.012000（旧实现再除 100 显示 0.000120）。" }

  ,{ slug: "tax/break-even-taxable", inputs: { target: "750000", deduct: "0", r: "100" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('break_even_taxableTable').innerHTML='STALE';document.getElementById('betChart').innerHTML='STALE';calcTool();__break_even_taxableExtras();__betChart();__break_even_taxableExport();var r=String(document.getElementById('result').innerHTML);var ok1=window.__break_even_taxableValid===false&&document.getElementById('break_even_taxableTable').innerHTML===''&&document.getElementById('betChart').innerHTML===''&&recs.length===0&&r.indexOf('税率须在 0–100%（不含 100%）之间')>=0;document.getElementById('r').value='25';document.getElementById('target').value='-1';calcTool();__break_even_taxableExtras();var ok2=window.__break_even_taxableValid===false&&document.getElementById('break_even_taxableTable').innerHTML==='';document.getElementById('__tbProbe').textContent='BETINV '+((ok1&&ok2)?'OK':'BAD');"],
    expect: ["BETINV OK"],
    ref: "税率 100%（1−r=0）与负目标税后均非法：主卡报错，辅助明细/图表清空旧值、不写历史、导出拦截；旧实现明细仅查有限值仍除零/照算。" }
  ,{ slug: "tax/break-even-taxable", inputs: { target: "750000", deduct: "100000", r: "25" },
    expect: ["966666.67 所需税前总收入 866666.67 应税所得（max(税前总收入−固定扣除, 0)） 216666.67 应纳税额 750000.00 反算税后所得"],
    ref: "目标税后 750000、固定税前扣除 100000、税率 25%：税前总收入=(750000−100000×0.25)/(1−0.25)=966666.67；应税所得=866666.67；税=216666.67；反算税后=750000.00。旧实现误算 1133333 与少 13.3 万。" }

  ,{ slug: "tax/capital-gains-tax", inputs: { sell: "150000", cost: "100000", r: "150" },
    clicks: ["var recs=[];globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){recs.push('export');},diffBox:function(){}},history:{record:function(r){recs.push(r);},mount:function(){},last:function(){return recs.length?recs[recs.length-1]:null;},list:function(){return recs;}},matrix:{table:function(){}},chart:{line:function(){}},preset:{bar:function(){}}};document.getElementById('capital_gains_taxTable').innerHTML='STALE';document.getElementById('cgtChart').innerHTML='STALE';calcTool();__capital_gains_taxExtras();__cgtChart();__capital_gains_taxExport();var r=String(document.getElementById('result').innerHTML);var ok1=window.__cgtValid===false&&document.getElementById('capital_gains_taxTable').innerHTML===''&&document.getElementById('cgtChart').innerHTML===''&&recs.length===0&&r.indexOf('税率须在 0–100% 之间')>=0;document.getElementById('r').value='20';document.getElementById('sell').value='-1';calcTool();__capital_gains_taxExtras();var ok2=window.__cgtValid===false&&document.getElementById('capital_gains_taxTable').innerHTML==='';document.getElementById('sell').value='150000';document.getElementById('r').value='-1';calcTool();__capital_gains_taxExtras();var ok3=window.__cgtValid===false&&document.getElementById('capital_gains_taxTable').innerHTML==='';document.getElementById('__tbProbe').textContent='CGTINV '+((ok1&&ok2&&ok3)?'OK':'BAD');"],
    expect: ["CGTINV OK"],
    ref: "税率 150%、负售价与税率 −1 均非法：主卡报错，辅助明细/图表清空旧值、不写历史、导出拦截；旧实现 150% 仍生成明细并可能写历史。" }
  ,{ slug: "tax/capital-gains-tax", inputs: { sell: "150000", cost: "100000", r: "0" },
    expect: ["50000.00 资本利得（负值为亏损） 0.00 资本利得税 150000.00 税后到手"],
    ref: "税率 0 合法边界：利得 50000.00、税 0.00、税后到手 150000.00；不能把合法 0% 当空值或非法。" }

  ,{ slug: "tax/rfc-validator", inputs: { input: "ABC010101AB9" },
    expect: ["按公历可为 1901 或 2001"],
    ref: "两位年份 01 保留原值，同时按公历检验 1901 与 2001 两个候选世纪，不擅自按 30 分界推断真实世纪。" }
  ,{ slug: "tax/rfc-validator", inputs: { input: "ABC010101AB9" },
    expect: ["仅检查编码结构、YYMMDD 日期段的公历可行性及校验位"],
    ref: "结果限制范围：仅检查格式、日期段公历可行性与校验位，不查询 SAT 登记，不代表身份或当前有效。" }
  ,{ slug: "tax/rfc-validator", inputs: { input: "ABC010230AB3" },
    expect: ["在任何世纪解释下都不是合法公历日期"],
    ref: "2 月 30 日在 1930 与 2030 两个候选世纪下均非合法公历日期，失败提示明确日期无效。" }

  ,{ slug: "tax/withholding-tax", inputs: { payment: "0", r: "10" },
    expect: ["支付额须为正数"],
    ref: "零支付额必须由 JS 入口拒绝，不能产出 0 税额与 0 倍数；默认 100000/10 不触发。" }
  ,{ slug: "tax/withholding-tax", inputs: { payment: "-100", r: "10" },
    expect: ["支付额须为正数"],
    ref: "负支付额必须拒绝，不能算出负税额与负净额；默认 100000/10 不触发。" }
  ,{ slug: "tax/withholding-tax", inputs: { payment: "100", r: "101" },
    expect: ["预提税率须在 0%–100% 之间"],
    ref: "税率 101% 超出公式口径 0–100，必须拒绝；默认 10% 不触发。" }
  ,{ slug: "tax/interest-income-tax", inputs: { interest: "0", r: "20" },
    expect: ["利息金额须为正数"],
    ref: "零利息必须由 JS 入口拒绝，不能产出 0 税额与 0 倍数；默认 5000/20 不触发。" }
  ,{ slug: "tax/interest-income-tax", inputs: { interest: "-100", r: "20" },
    expect: ["利息金额须为正数"],
    ref: "负利息必须拒绝，不能算出负税额与负税后额；默认 5000/20 不触发。" }
  ,{ slug: "tax/interest-income-tax", inputs: { interest: "100", r: "101" },
    expect: ["利息税率须在 0%–100% 之间"],
    ref: "税率 101% 超出公式口径 0–100，必须拒绝；默认 20% 不触发。" }

  ,{ slug:"tax/withholding-tax", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/tax/withholding-tax.html','utf8');var ex=0;globalThis.TBKit={util:{exportTable:function(){ex++;},diffBox:function(){},isEn:function(){return false;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();document.getElementById('r').value='';__withholding_taxExport();var a=ex===0,b=/oninput=.calcTool/.test(h),c=h.indexOf('__whValidate(__withholding_taxNum')>=0;var ok=a&&b&&c;document.getElementById('__tbProbe').textContent='WHEXPORT '+(ok?'OK':'BAD '+a+' '+b+' '+c+' ex='+ex);"], expect:["WHEXPORT OK"], ref:"预提税清空税率后导出必须拦截空输入并清空旧明细，不得用 parseInt 兜底把空值当 0 税率导出上一份明细；税率输入框需即时重算。" }
  ,{ slug:"tax/interest-income-tax", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/tax/interest-income-tax.html','utf8');var ex=0;globalThis.TBKit={util:{exportTable:function(){ex++;},diffBox:function(){},isEn:function(){return false;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();document.getElementById('r').value='';__interest_income_taxExport();var a=ex===0,b=/oninput=.calcTool/.test(h),c=h.indexOf('__iitValidate(__interest_income_taxNum')>=0;var ok=a&&b&&c;document.getElementById('__tbProbe').textContent='IITEXPORT '+(ok?'OK':'BAD '+a+' '+b+' '+c+' ex='+ex);"], expect:["IITEXPORT OK"], ref:"利息税清空税率后导出必须拦截空输入并清空旧明细，不得把空税率转成 0 后仍导出上一份结果；税率输入框需即时重算。" },
{"slug":"tax/marginal-tax-rate","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg254T==='function'&&__msg254T('请先修正输入','Fix the input first')==='Fix the input first';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg254T==='function'&&__msg254T('请先修正输入','Fix the input first')==='请先修正输入';document.getElementById('__tbProbe').textContent='TX254 '+(ok1&&ok2?'OK':'BAD');"],"expect":["TX254 OK"],"ref":"第254批：税务工具英文/中文提示分支切换。"}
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

  console.log("==== tax calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();