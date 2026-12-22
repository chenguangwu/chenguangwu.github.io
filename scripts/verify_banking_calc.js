#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "banking/tax-equivalent-yield",
  "inputs": { "muni": "0", "tax": "25" },
  "clicks": ["var __s=__teySweep();document.getElementById('result').innerHTML=String(__s?__s.rows.length+'|'+__s.rows[0].join('|'):'SWEEP_NULL');"],
  "expect": ["9|0|0.000|0.000"],
  "ref": "第五批 B-F3 复核重做：免税收益率 0% 时主结果已为 0，但附表分支仍判 >0 无效、不记历史；先用 3% 再改 0% 时 __teySweep() 因 muni<=0 返回 null 使图表保留旧曲线。现附表/历史统一 >=0、sweep 支持 0（9 档全部 0.000）、图表在无效态清空容器。注入态首行 = 9|0|0.000|0.000；默认 muni=3 ⇒ 4.000/1.000，不命中 ⇒ 强判别。"
},
{
  "slug": "banking/amortization-first-interest",
  "inputs": {
    "p": "750000",
    "r": "4.9"
  },
  "expect": [
    "3062.50 首月利息 I₁",
    "0.4083 首月利息占本金比 (%)"
  ],
  "ref": "2026-11-29 复核：移除无法由本金/利率推算的「首月还本金」卡，750000×4.9%/12=3062.50，占比 0.4083%。"
},
{
  "slug": "banking/apy-calculator",
  "inputs": {
    "r": "3.05",
    "n": "12"
  },
  "expect": [
    "1414.478"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/bond-current-yield",
  "inputs": {
    "c": "75",
    "p": "980"
  },
  "expect": [
    "7.653"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/break-even-savings",
  "inputs": {
    "rd": "5",
    "rl": "5"
  },
  "expect": [
    "50.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/continuous-compounding",
  "inputs": {
    "p": "15000",
    "r": "5",
    "t": "10"
  },
  "expect": [
    "24730.82"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/credit-card-interest-monthly",
  "inputs": {
    "bal": "1500",
    "dr": "0.0005",
    "days": "30"
  },
  "expect": [
    "22.50"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/credit-card-interest-monthly",
  "inputs": { "bal": "0", "dr": "0.0005", "days": "30" },
  "expect": ["0.00 利息 I (元)", "— 期间利率 (%)"],
  "ref": "B-F1（2026-11-16）：bal=0 是合法输入（利息 0），旧 __D 把欠款余额登记为分母并直接报「不能为 0」。现移除分母登记，bal=0 输出利息 0.00、期间利率「—」；默认 1000 ⇒ 15.00/1.5000%，不命中「—」锚。"
},
{
  "slug": "banking/credit-card-interest-monthly",
  "inputs": {
    "bal": "1000",
    "dr": "0",
    "days": "30"
  },
  "expect": ["0.00 利息 I (元)", "0.0000 年化利率（365天单利，%）"],
  "ref": "2026-11-29 复核：零日利率是合法免息场景，允许 dr=0、days=30；利息 0.00，年化按 365 天单利标注。默认 0.0005 ⇒ 不命中 0.00 锚。"
},
{
  "slug": "banking/debt-to-income",
  "inputs": { "debt": "0", "inc": "10000" },
  "expect": ["— 收入债务倍数"],
  "ref": "B-F2（2026-11-16）：旧公式 inc/max(debt,1) 在 debt=0 时把「收入债务倍数」显示成 10000.000（等于月收入本身）。现 debt<=0 时该行显示「—」；导出表同口径。默认 4500/10000 ⇒ 2.222，不命中。"
},
{
  "slug": "banking/debt-to-income",
  "inputs": {
    "debt": "1000",
    "inc": "0"
  },
  "expect": ["是本计算的分母"],
  "ref": "B-F2 边界：inc=0 时 DTI 无定义，__tbInputGuard 的零值分母表已把月收入登记为分母并提示「不能为 0」；本批另加了 inc<=0 的显式兜底（分母表命中时先返回）。默认 10000 ⇒ 不命中。"
},
{
  "slug": "banking/daily-interest",
  "inputs": {
    "p": "150000",
    "r": "3.65",
    "d": "100"
  },
  "expect": [
    "151500.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/debt-to-income",
  "inputs": {
    "debt": "4500",
    "inc": "10000"
  },
  "expect": [
    "45.0 债务收入比 DTI (%)"
  ],
  "ref": "独立复算：月债务 4500 / 月收入 10000 = 45.0% ⇒ DTI=45.0。⚠ 原 expect '4500' 是注入值回显（blob 含所有 el.value），零判别力，已改为计算结果串。默认态 0/0 ⇒ 0.0，不含该串 ⇒ 无逃生。"
},
{
  "slug": "banking/effective-annual-rate",
  "inputs": {
    "r": "9",
    "n": "12"
  },
  "expect": [
    "0.09381"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/emi-loan",
  "inputs": {
    "p": "750000",
    "r": "4.9",
    "y": "30"
  },
  "expect": [
    "1432962.15"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/emi-loan",
  "inputs": { "p": "600000", "r": "0", "y": "30" },
  "expect": ["1666.67 月供 EMI", "600000.00 还款总额"],
  "ref": "965 批零利率合法退化：r=0 时 EMI=P/N=600000/360=1666.67、还款总额=P=600000，守卫不再把 r 拦为分母。默认 r=4.9 ⇒ 1432962.15，不命中 ⇒ 强判别。真机 11/11。"
},
{
  "slug": "banking/emi-loan",
  "inputs": { "p": "600000", "r": "-1", "y": "30" },
  "expect": ["利率不得为负，年限必须为正且换算后为整数个月"],
  "ref": "负利率旧实现按 r=0 静默计算；现须明确拒绝，不得把 -1% 当零利率。"
},
{
  "slug": "banking/emi-loan",
  "inputs": { "p": "600000", "r": "4.9", "y": "0.4" },
  "expect": ["换算后为整数个月"],
  "ref": "0.4 年=4.8 个月，旧实现直接乘 12 产生非整数期；现须拒绝并提示按整数月。"
},
{
  "slug": "banking/present-value-annuity-due",
  "inputs": { "PMT": "100", "r": "0", "n": "12" },
  "expect": ["1200.00", "现值 PV (元)"],
  "ref": "零利率期初年金现值为 PMT×n=100×12=1200，旧公式除以 r 得 NaN；默认 r=0.005 不含 1200.00。"
},
{
  "slug": "banking/growing-annuity-pv",
  "inputs": { "C": "100", "r": "0.05", "g": "0.05", "n": "10" },
  "expect": ["952.38", "现值 PV (元)"],
  "ref": "r=g 时增长年金极限为 C·n/(1+r)=100×10/1.05=952.38；旧式除以 r−g 得到 NaN。"
},
{
  "slug": "banking/fd-quarterly",
  "inputs": {
    "p": "150000",
    "r": "3",
    "t": "5"
  },
  "expect": [
    "174177.62"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/fisher-real-rate",
  "inputs": {
    "nom": "9",
    "infl": "2"
  },
  "expect": [
    "6.863"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/future-value-annuity-due",
  "inputs": {
    "PMT": "150",
    "r": "0.005",
    "n": "12"
  },
  "expect": [
    "1859.59"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/growing-annuity-pv",
  "inputs": {
    "C": "150",
    "r": "0.05",
    "g": "0.02",
    "n": "10"
  },
  "expect": [
    "1258.22"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/loan-remaining-balance",
  "inputs": {
    "p": "750000",
    "r": "4.9",
    "y": "30",
    "k": "60"
  },
  "expect": [
    "687732.81"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/loan-tenure",
  "inputs": {
    "P": "15000",
    "r": "0.005",
    "PMT": "200"
  },
  "expect": [
    "94.2 还款期数 n (期)"
  ],
  "ref": "独立复算：n = −ln(1 − P·r/PMT)/ln(1+r) = −ln(1 − 75/200)/ln(1.005) = 0.4700/0.0049875 ≈ 94.2 期。⚠ 原 expect '15000' 为本金输入回显（零判别力），已改为期数结果串；默认态参数不同 ⇒ 不命中。"
},
{
  "slug": "banking/loan-to-value",
  "inputs": {
    "loan": "1200000",
    "val": "1000000"
  },
  "expect": [
    "120.0 贷款价值比 LTV (%)",
    "⚠ 贷款额高于抵押物价值，LTV 已超过 100%"
  ],
  "ref": "独立复算：贷款 1,200,000 / 抵押物价值 1,000,000 = 120.0% ⇒ LTV=120.0。⚠ 原 expect '1200000' 为输入值回显（零判别力），已改为计算结果串；默认态 0 ⇒ 0.0，不命中。F-N16：贷款高于价值须额外警示。"
},
{
  "slug": "banking/loan-total-interest",
  "inputs": {
    "p": "750000",
    "r": "4.9",
    "y": "30"
  },
  "expect": [
    "682962.15"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/loan-total-interest",
  "inputs": { "p": "600000", "r": "0", "y": "30" },
  "expect": ["0.00 贷款总利息", "1666.67 月供 EMI"],
  "ref": "965 批零利率合法退化：r=0 时总利息=0、月供=P/N=1666.67。默认 r=4.9 ⇒ 682962.15，不命中 ⇒ 强判别。真机 11/11。"
},
{
  "slug": "banking/net-worth",
  "inputs": {
    "assets": "750000",
    "liab": "200000"
  },
  "expect": [
    "550000 净资产 NW (元)"
  ],
  "ref": "独立复算：资产 750,000 − 负债 200,000 = 550,000。⚠ 原 expect '750000' 为输入值回显（零判别力），已改为净资产结果串；默认态 0 ⇒ ‘0 净资产 NW (元)’，不命中。"
},
{
  "slug": "banking/nominal-from-effective",
  "inputs": {
    "EAR": "3.05116",
    "n": "12"
  },
  "expect": [
    "148.382 名义年利率 r (%)"
  ],
  "ref": "独立复算：r = n[(1+EAR)^(1/n) − 1] = 12[(4.05116)^(1/12) − 1] = 12×0.12365 = 148.382%。⚠ 原 expect '3.05116' 为 EAR 输入回显（零判别力），已改为名义利率结果串；默认态不命中。"
},
{
  "slug": "banking/perpetuity-pv",
  "inputs": {
    "C": "150",
    "r": "0.05"
  },
  "expect": [
    "3000.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/present-value-annuity-due",
  "inputs": {
    "PMT": "150",
    "r": "0.005",
    "n": "12"
  },
  "expect": [
    "1751.55"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/rd-maturity",
  "inputs": {
    "p": "1500",
    "r": "8",
    "t": "1"
  },
  "expect": [
    "18793.99"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/rd-maturity",
  "inputs": { "p": "1000", "r": "0", "t": "2" },
  "expect": ["24000.00 到期金额 M", "0.00 利息总额"],
  "ref": "965 批零利率合法退化：r=0 时零复利退化为纯本金 P·t·12=1000×2×12=24000、利息=0。默认 r=8 ⇒ 18793.99，不命中 ⇒ 强判别。真机 14/14。"
},
{
  "slug": "banking/savings-goal-monthly",
  "inputs": {
    "fv": "300000",
    "r": "4",
    "y": "10"
  },
  "expect": [
    "244482.50"
  ],
  "ref": "auto-restore"
},
{
  "slug": "banking/savings-goal-monthly",
  "inputs": { "fv": "360000", "r": "0", "y": "10" },
  "expect": ["3000.00 每月应存 PMT", "360000.00 累计存入"],
  "ref": "965 批零利率合法退化：r=0 时每月应存=FV/N=360000/120=3000、累计=360000。默认 r=4 ⇒ 244482.50，不命中 ⇒ 强判别。真机 11/11。"
},
{
  "slug": "banking/tax-equivalent-yield",
  "inputs": {
    "muni": "3.03",
    "tax": "25"
  },
  "expect": [
    "4.040 应税投资所需税前收益率 (%)",
    "1.030 应税需高出的百分点"
  ],
  "ref": "口径改百分数后重写（2026-11-07）：免税 3.03%、边际税率 25% → TEY=3.03%÷0.75=4.040%；应税需高出 4.040−3.030=1.030 个百分点。默认 3/25 → 4.000%/1.000，两条锚点均零交集。"
},
{
  "slug": "banking/tax-equivalent-yield",
  "inputs": { "muni": "0", "tax": "25" },
  "expect": ["0.000 应税投资所需税前收益率 (%)", "0.000 应税需高出的百分点"],
  "ref": "2026-11-09 复核失败重做（B-F3 收益率边界把合法零值排除）：免税收益率 0%、边际税率 25%，修复前报「免税收益率须大于 0」；修复后允许 0%（TEY=0/(1−0.25)=0）。期望 TEY=0.000%、应税高出 0.000 个百分点。默认 3/25 → 4.000%/1.000，两条锚零交集。"
},
{
  "slug": "banking/apy-calculator",
  "inputs": {
    "r": "0.05",
    "n": "0"
  },
  "expect": [
    "⚠ 年复利次数 n 必须为正整数（如 12 表示每月复利）。"
  ],
  "ref": "F-N14：n=0 时 (1+r/n)^n 产生 Infinity 伪结果，必须拒绝并提示 n 为正整数。默认 n=12 ⇒ 不命中。"
},
{
  "slug": "banking/apy-calculator",
  "inputs": {
    "r": "-12",
    "n": "12"
  },
  "expect": [
    "⚠ 名义年利率 r 必须大于 −1（即 −100%）；r 按小数口径填写（0.05 = 5%）。"
  ],
  "ref": "F-N14：r=-12 小于 -1 会使 1+r/n 为负，n 为偶数时 pow 产生伪正数，必须拒绝。默认 r=0.05 ⇒ 不命中。"
},
{
  "slug": "banking/apy-calculator",
  "inputs": {
    "r": "5",
    "n": "12"
  },
  "expect": [
    "⚠ 当前 r=5 按小数口径识别为 500.00%；若想表达 5%，请填写 0.05（即 0.05）。"
  ],
  "ref": "F-N14：r=5 是百分数口径误填（页面按小数读取即 500%），须提示改填 0.05。默认 r=0.05 ⇒ 不命中。"
},
{
  "slug": "banking/loan-to-value",
  "inputs": {
    "loan": "-100000",
    "val": "1000000"
  },
  "expect": [
    "⚠ 贷款额须不小于 0，抵押物价值须大于 0。"
  ],
  "ref": "2026-11-29 复核：负贷款拒绝，提示改为「贷款额须不小于0、抵押物价值须大于0」；零贷款合法。默认 800000/1000000 ⇒ 不命中。"
},
{
  "slug": "banking/amortization-first-interest",
  "inputs": { "p": "", "r": "" },
  "expect": ["请填写「贷款本金 P」后再计算。"],
  "ref": "空态守卫（TOOLBOX-REQ-GUARD）：清空 p/r 后必须提示，不得渲染 0.00 结构化零值。"
},
{
  "slug": "banking/amortization-first-interest",
  "inputs": { "p": "500000", "r": "0" },
  "expect": ["0.00 首月利息 I₁", "0.0000 首月利息占本金比 (%)"],
  "ref": "合法 0 边界：r=0（零利率）正常计算 I₁=0，不再输出无法推算的首月还本金。"
},
{
  "slug": "banking/amortization-first-interest",
  "inputs": { "p": "0", "r": "4.9" },
  "expect": ["贷款本金须大于 0，年利率不得为负。"],
  "ref": "本金为 0 时主结果拒绝，辅助表同步清空且不得以 (P||1) 生成 0.0000% 或写入历史。"
},
{
  "slug": "banking/amortization-first-interest",
  "inputs": { "p": "500000", "r": "-1" },
  "expect": ["贷款本金须大于 0，年利率不得为负。"],
  "ref": "负年利率主结果拒绝，辅助表清空，不生成负利息明细。"
},
{
  "slug": "banking/continuous-compounding",
  "inputs": { "p": "", "r": "", "t": "" },
  "expect": ["请填写「本金 P」后再计算。"],
  "ref": "空态守卫：清空 p/r/t 后必须提示，不得渲染 0.00 结构化零值。"
},
{
  "slug": "banking/effective-annual-rate",
  "inputs": { "r": "", "n": "" },
  "expect": ["请填写「名义年利率 r」后再计算。"],
  "ref": "空态守卫：清空 r/n 后必须提示，不得渲染 0.000 结构化零值。"
},
{
  "slug": "banking/net-worth",
  "inputs": { "assets": "", "liab": "" },
  "expect": ["请填写「总资产」后再计算。"],
  "ref": "空态守卫：清空 assets/liab 后必须提示，不得渲染 0 净资产结构化零值。"
},
{
  "slug": "banking/net-worth",
  "inputs": { "assets": "500000", "liab": "0" },
  "expect": ["500000 净资产 NW (元) 0.00 负债率 (%)"],
  "ref": "合法 0 边界：liab=0（无负债）必须正常计算，不得被守卫拦掉。"
},
{
  "slug": "banking/tax-equivalent-yield",
  "inputs": { "muni": "", "tax": "" },
  "expect": ["请填写「免税收益率」后再计算。"],
  "ref": "空态守卫：清空 muni/tax 后必须提示，不得渲染 0.000 结构化零值。"
},
{
  "slug": "banking/loan-remaining-balance",
  "inputs": {"p":"500000","r":"0","y":"30","k":"60"},
  "expect": ["416666.67"],
  "ref": "零利率：B=P−P/N×k=500000−500000/360×60=416666.67；旧 Extras 的 emi 公式 0÷0 会得 NaN，表格与导出一并失真"
},
  { slug: "banking/fisher-real-rate",
    inputs: { nom: "", infl: "2" },
    expect: ["请填写名义利率与通胀率后再计算。"],
    ref: "名义利率留空：旧代码按 0% 输出实际利率约 −1.96%，把缺项当成零利率；新增守卫后须提示。" },
{
  "slug": "banking/loan-to-value",
  "inputs": { "loan": "800000", "val": "0" },
  "clicks": ["var tb=document.getElementById('loan_to_valueTable'),ch=document.getElementById('ltvChart');document.getElementById('__tbProbe').textContent='TB '+(tb&&tb.textContent.trim()?'STALE':'EMPTY')+' CH '+(ch&&ch.textContent.trim()?'STALE':'EMPTY');"],
  "expect": ["贷款额须不小于 0，抵押物价值须大于 0", "TB EMPTY CH EMPTY"],
  "ref": "第1065批：抵押物价值为 0 时主结果拒绝，附表也必须清空；旧 Extras 仅检查 isFinite，仍按 val=0 写 LTV Infinity/历史。探针明确要求表格为空。"
},
{
  "slug": "banking/loan-total-interest",
  "inputs": { "p": "600000", "r": "4.9", "y": "1.2" },
  "clicks": ["var tb=document.getElementById('loan_total_interestTable'),ch=document.getElementById('ltiChart');document.getElementById('__tbProbe').textContent='TB '+(tb&&tb.textContent.trim()?'STALE':'EMPTY')+' CH '+(ch&&ch.textContent.trim()?'STALE':'EMPTY');"],
  "expect": ["年限必须为正且换算后为整数个月", "TB EMPTY CH EMPTY"],
  "ref": "第1065批：年限 1.2 年不是整数月，主结果拒绝时附表不得仍按 18 个月生成；旧 Extras 只检查 isFinite。"
},
{
  "slug": "banking/loan-remaining-balance",
  "inputs": { "p": "600000", "r": "4.9", "y": "1", "k": "13" },
  "clicks": ["var tb=document.getElementById('loan_remaining_balanceTable'),ch=document.getElementById('lrbChart');document.getElementById('__tbProbe').textContent='TB '+(tb&&tb.textContent.trim()?'STALE':'EMPTY')+' CH '+(ch&&ch.textContent.trim()?'STALE':'EMPTY');"],
  "expect": ["已还期数必须是 0 ~ 12 之间的整数", "TB EMPTY CH EMPTY"],
  "ref": "第1065批：1 年期贷款已还 13 期越界，主结果拒绝时附表/历史必须停止；旧 Export 仍可从旧表导出。"
}
,
{
  "slug": "banking/present-value-annuity-due",
  "inputs": { "PMT": "1000", "r": "1e-17", "n": "12" },
  "expect": ["12000.00 现值 PV (元)", "12000.00 期末年金现值（对比）(元)"],
  "ref": "第1066批：每期 1000、利率 1e-17、12 期的合理极限为 12000；旧式 (1-(1+r)^-n)/r 因舍入归零输出 0。两项均要求 12000.00，避免只修主结果。"
},
{
  "slug": "banking/future-value-annuity-due",
  "inputs": { "PMT": "1000", "r": "1e-17", "n": "12" },
  "expect": ["12000.00 终值 FV (元)", "12000.00 期末年金终值（对比）(元)"],
  "ref": "第1066批：每期 1000、利率 1e-17、12 期终值极限 12000；旧式 (1+r)^n-1 归零。两项均要求 12000.00。"
},
{
  "slug": "banking/emi-loan",
  "inputs": { "p": "500000", "r": "1e-14", "y": "30" },
  "expect": ["1388.89 月供 EMI", "500000.00 还款总额"],
  "ref": "第1066批：本金 50 万、年利率 1e-14%、30 年的极限月供=500000/360=1388.89；旧式分子分母同归零会得 Infinity/NaN。与 r=0 的既有 1388.89 用例连续。"
}
,
{
  "slug": "banking/present-value-annuity-due",
  "inputs": { "PMT": "1000", "r": "0", "n": "12" },
  "expect": ["12000.00 现值 PV (元)", "12000.00 期末年金现值（对比）(元)"],
  "ref": "第1067批：零利率主结果与期末对比均须走 PMT*n 分支，附表不得再用除 r 公式得 NaN；两项同为 12000.00。"
},
{
  "slug": "banking/future-value-annuity-due",
  "inputs": { "PMT": "1000", "r": "0", "n": "12" },
  "expect": ["12000.00 终值 FV (元)", "12000.00 期末年金终值（对比）(元)"],
  "ref": "第1067批：零利率终值主结果与期末对比均须走 PMT*n 分支，附表不得再用 (1+r)^n-1 作分母；两项同为 12000.00。"
},
{
  "slug": "banking/savings-goal-monthly",
  "inputs": { "fv": "200000", "r": "0", "y": "10" },
  "expect": ["1666.67 每月应存 PMT", "200000.00 累计存入"],
  "ref": "第1067批：零利率目标月存=200000/120=1666.67，累计存入等于目标 200000.00；主结果与附表统一走零利率分支。"
},
{
  "slug": "banking/savings-goal-monthly",
  "inputs": { "fv": "200000", "r": "1e-14", "y": "10" },
  "expect": ["1666.67 每月应存 PMT", "200000.00 累计存入"],
  "ref": "第1067批：年利率 1e-14% 的极限月存应与零利率连续为 1666.67，避免 (1+i)^N-1 舍入归零。"
},

  { slug: "banking/bond-current-yield", inputs: { c: "0", p: "100" }, expect: ["当前收益率 CY (%)", "价格与票息比（零票息不适用）"], ref: "复核失败：零票息主结果不适用，附表却用 1e-12 构造 1e14；统一 c>0 才算比率。" },

  { slug: "banking/loan-total-interest", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/banking/loan-total-interest.html','utf8');var ok=h.indexOf('总利息随年限指数增长')<0&&h.indexOf('exponential growth')<0&&h.indexOf('不同期限的总利息与月供')>=0;document.getElementById('__tbProbe').textContent='LTITITLE '+(ok?'OK':'BAD');"], expect: ["LTITITLE OK"], ref: "复核失败：图表标题误称总利息随期限指数增长；改为中性的总利息与月供。" },
  { slug: "banking/growing-annuity-pv", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/banking/growing-annuity-pv.html','utf8');var ok=h.indexOf('0.62249')>=0&&h.indexOf('7,550.13')>=0&&h.indexOf('0.6188')<0&&h.indexOf('7,624')<0;document.getElementById('__tbProbe').textContent='GAPV '+(ok?'OK':'BAD');"], expect: ["GAPV OK"], ref: "复核失败：增长年金示例 0.6188/7,624 与公式不符；重算为 0.62249/7,550.13 并同步指南与词典。" },
{ slug: "banking/effective-annual-rate",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/banking/effective-annual-rate.html','utf8');var ok=h.indexOf('if (!__earOk) return;')>=0&&h.indexOf('Math.expm1')>=0&&h.indexOf('No valid EAR result')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='EARFIX '+(ok?'OK':'BAD');"],
  expect: ["EARFIX OK"],
  ref: "复核失败：无效利率/次数仍重建附加表与历史、导出不拦截，零利率图表残留，r 定义写错。现主校验门槛、稳定 expm1、清图与导出守卫。" },
{ slug: "banking/loan-tenure",
  clicks: ["var h=globalThis.__tbFs.readFileSync('tools/banking/loan-tenure.html','utf8');var ok=h.indexOf('if (!__loanTenureValid) return;')>=0&&h.indexOf('Math.max(1, Math.ceil(n - 1e-9))')>=0&&h.indexOf('275.2')>=0&&h.indexOf('PMT 恰好等于月息时本金不再减少')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TENFIX '+(ok?'OK':'BAD');"],
  expect: ["TENFIX OK"],
  ref: "复核失败：负月利率仍生成零利率表、极短期限 0 期、图表利息用小数期、示例算错。现主校验门槛、最少 1 期、图表整期模型、示例与措辞更正。" }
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

  console.log("==== banking calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
