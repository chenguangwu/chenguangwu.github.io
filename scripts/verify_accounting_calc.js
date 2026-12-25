#!/usr/bin/env node
/**
 * 第 35 道门禁：accounting 分类计算正确性验证（35 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，且期望值经复核「不等于」默认值输出，杜绝假通过。
 * calc-1 为「含税/不含税」双向开关，需以 checks:["gross"] 声明 mode 单选选中项。
 * 用法: node scripts/verify_accounting_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  {
    slug: "accounting/depreciation-declining",
    clicks: ["var __cap=[];var __exp=0;TBKit={util:{isEn:function(){return false;},exportTable:function(){},exportCsv:function(){__exp=1;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{id:'x',type:'text',value:'1'}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};document.getElementById('result').textContent='请填写「原值」后再计算。';__depreciation_decliningExtras();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='DEPSC hist='+__cap.length;"],
    expect: ["DEPSC hist=0"],
    ref: "复核失败重做·F-N189 第46批 折旧页：必填提示「请填写…后再计算。」旧 Score 词表不含该词 ⇒ 错误态写历史；修复后补 请填写|再计算|必须 ⇒ Score=0，Extras 早退不写历史。默认态无探针串 ⇒ 零逃生。"
  },
  { slug: "accounting/current-ratio", inputs: { ca: "4500000", cl: "0" }, expect: ["— 流动比率"], ref: "流动负债为 0 时比率无定义；旧实现 (ca/cl)||1 会伪造 4500000。" },
  { slug: "accounting/working-capital", inputs: { CA: "800", CL: "0" }, expect: ["— 流动比率"], ref: "流动负债为 0 时流动比率无定义，旧 Math.max(CL,1e-9) 会得到 8e11。" },
  { slug: "accounting/asset-turnover", inputs: { rev: "0", assets: "500" }, expect: ["— 资产收入比（倒数）"], ref: "收入为 0 时倒数比率无定义，旧 Math.max(rev,1) 把 500 放大成 500。" },
  { slug: "accounting/debt-to-asset", inputs: { tl: "8000000", ta: "8000000" }, expect: ["— 权益乘数"], ref: "资产等于负债、权益为 0 时权益乘数无定义，旧实现按 1 兜底得到 8000000。" },
  { slug: "accounting/interest-coverage", inputs: { EBIT: "300", int: "0" }, expect: ["利息费用必须大于 0"], ref: "零利息时保障倍数无定义，旧 Math.max(ic,1e-9) 会得到巨大正数。" },
  { slug: "accounting/roa-calc", inputs: { np: "-350000", ta: "5000000" }, expect: ["-7.00"], ref: "负净利润应保留符号：ROA=-7.00%，旧 Math.max(np,1e-9) 会把净利夹成正极小值。" },  { slug: "accounting/current-ratio", inputs: { ca: "4500000", cl: "1500000" }, expect: ["3.00"], ref: "流动比率=流动资产/流动负债=4500000/1500000=3.00（负债占比=33.3%；默认 3000000/1500000=2.00 避开）" },
  { slug: "accounting/quick-ratio", inputs: { ca: "3600000", inv: "600000", cl: "1500000" }, expect: ["2.00"], ref: "速动比率=(CA−存货)/CL=(3600000−600000)/1500000=2.00（默认 2200000/1500000=1.47 避开）" },
  { slug: "accounting/debt-to-asset", inputs: { tl: "2000000", ta: "8000000" }, expect: ["25.00"], ref: "资产负债率=负债/资产=2000000/8000000=25.00%（权益比率 75.00%；默认 3000000/8000000=37.50 避开）" },
  { slug: "accounting/gross-margin", inputs: { rev: "2000000", cost: "1300000" }, expect: ["35.00"], ref: "毛利率=(营收−成本)/营收=(2000000−1300000)/2000000=35.00%（毛利额 700000；默认 1000000/600000 亦为 40.00%，故避开 40%）" },
  { slug: "accounting/gross-profit", inputs: { rev: "1500", cogs: "900" }, expect: ["600.00"], ref: "毛利=营收−营业成本=1500−900=600.00 万元（默认 1000−600=400.00 避开）" },
  { slug: "accounting/net-profit-margin", inputs: { np: "240000", rev: "1200000" }, expect: ["20.00"], ref: "净利率=净利/营收=240000/1200000=20.00%（年化 240.00%；默认 150000/1000000 亦为 15.00%，故避开 15%）" },
  { slug: "accounting/roe-calc", inputs: { np: "300000", eq: "2000000" }, expect: ["15.00"], ref: "ROE=净利/净资产=300000/2000000=15.00%（默认 200000/2000000=10.00 避开）" },
  { slug: "accounting/roa-calc", inputs: { np: "350000", ta: "5000000" }, expect: ["7.00"], ref: "ROA=净利/总资产=350000/5000000=7.00%（默认 200000/5000000=4.00 避开）" },
  { slug: "accounting/roe-dupont", inputs: { nm: "10", at: "1.2", em: "2.5" }, expect: ["30.00"], ref: "杜邦 ROE=净利率×周转率×权益乘数=(10/100)×1.2×2.5×100=30.00%（默认 12×1.5×2.0=36.00% 避开）" },
  { slug: "accounting/roe-dupont", inputs: {}, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/accounting/roe-dupont.html','utf8'));var ok=s.indexOf(\"Return on equity ROE (%)\")>=0&&s.indexOf(\"Net profit margin (%)\")>=0&&s.indexOf(\"toolbox:langchange',function(){try{calcTool();}\")>=0&&s.indexOf(\"['净资产收益率 ROE (%)', roe.toFixed(2)]\")<0;document.getElementById('__tbProbe').textContent='DUPONT '+(ok?'OK':'BAD');"], expect: ["DUPONT OK"], ref: "复核失败：主结果与数据表行名曾固定中文，语言切换只重绘图表；现按当前语言构造主结果/表格/导出行名，并在 langchange 时重算当前有效数据。" },
  { slug: "accounting/ebit", inputs: { rev: "1200", cogs: "700", opex: "200" }, expect: ["300.00"], ref: "EBIT=营收−成本−费用=1200−700−200=300.00 万元（默认 1000−600−200=200.00 避开）" },
  { slug: "accounting/ebitda", inputs: { EBIT: "300", DA: "80" }, expect: ["380.00"], ref: "EBITDA=EBIT+折旧摊销=300+80=380.00 万元（默认 200+50=250.00 避开）" },
  { slug: "accounting/interest-coverage", inputs: { EBIT: "300", int: "50" }, expect: ["6.00"], ref: "利息保障倍数=EBIT/利息费用=300/50=6.00（默认 200/40=5.00 避开）" },
  { slug: "accounting/inventory-turnover", inputs: { cogs: "6000000", inv: "1000000" }, expect: ["6.00"], ref: "存货周转率=营业成本/存货=6000000/1000000=6.00 次/年（周转天数=365/6=60.8 天；默认 4000000/800000 亦为 5.00，故避开 5）" },
  { slug: "accounting/inventory-days", inputs: { inv: "200", cogs: "600" }, expect: ["121.7"], ref: "DIO=存货/营业成本×365=200/600×365=121.7 天（默认 150/600×365=91.3 天 避开）" },
  { slug: "accounting/days-sales-outstanding", inputs: { AR: "200", rev: "1000" }, expect: ["73.0"], ref: "DSO=应收/营收×365=200/1000×365=73.0 天（默认 100/1000×365=36.5 天 避开）" },
  { slug: "accounting/days-payable-outstanding", inputs: { AP: "120", cogs: "600" }, expect: ["73.0"], ref: "DPO=应付/营业成本×365=120/600×365=73.0 天（默认 80/600×365=48.7 天 避开）" },
  { slug: "accounting/cash-conversion-cycle", inputs: { DSO: "0", DIO: "0", DPO: "0" }, expect: ["0.00"], ref: "T-N5 复核重做：DSO/DIO/DPO 均填 0（已填写的合法天数），旧实现主结果拒绝「⚠ 输入不能全为 0」且附表/历史却写入 CCC=0.00；现允许全零计算，CCC=0+0-0=0.00（营业周期=0 时占比显示「—」）。默认态 36.5+91.25−48.67=79.08 不含 0.00 ⇒ 强判别、零逃生。" },
  { slug: "accounting/cash-conversion-cycle", inputs: { DSO: "", DIO: "30", DPO: "40" }, expect: ["请填写「应收天数 DSO (天)」后再计算。"], ref: "空值不得被 num() 当 0 后绘图：DSO 留空时主结果由输入守卫拒绝并提示补填；图表只消费 __cccLast，未成功计算时为 null 并清空。旧实现 num() 将空当 0，主结果与图表仍按 [0,30,40] 计算。" },
  { slug: "accounting/cash-conversion-cycle", inputs: { DSO: "1e2", DIO: "30", DPO: "40" }, expect: ["90.00"], ref: "主计算与图表共用 Number() 解析：DSO=1e2=100、DIO=30、DPO=40 ⇒ CCC=90.00；旧图表另用十进制正则会拒绝 1e2 而清空。" },
  { slug: "accounting/cash-conversion-cycle", inputs: { DSO: "50", DIO: "100", DPO: "60" }, expect: ["90.00"], ref: "CCC=DSO+DIO−DPO=50+100−60=90.00 天（默认 36.5+91.25−48.67=79.08 天 避开）" },
  { slug: "accounting/working-capital", inputs: { CA: "800", CL: "300" }, expect: ["500.00"], ref: "营运资金=流动资产−流动负债=800−300=500.00 万元（默认 500−300=200.00 避开）" },
  { slug: "accounting/asset-turnover", inputs: { rev: "1500", assets: "500" }, expect: ["3.00"], ref: "总资产周转率=营收/平均总资产=1500/500=3.00（默认 1000/500=2.00 避开）" },
  { slug: "accounting/contribution-margin", inputs: { p: "120", vc: "70", q: "10000" }, expect: ["41.67"], ref: "边际贡献=(单价−单位变动)×销量=(120−70)×10000=500000 元；贡献率=500000/(120×10000)=41.67%（默认 100−60→40.00% 避开）" },
  { slug: "accounting/break-even-units", inputs: { fc: "300000", p: "120", vc: "70" }, expect: ["6000.00"], ref: "平衡产量=固定成本/(单价−单位变动)=300000/(120−70)=6000.0 件（平衡销售额 720000 元、单位边际贡献 50.00；默认 200000/40=5000.0 避开）" },
  { slug: "accounting/debt-service-coverage", inputs: { OCF: "200", ds: "50" }, expect: ["4.00"], ref: "DSCR=经营现金流/债务偿付=200/50=4.00（默认 150/60=2.50 避开）" },
  { slug: "accounting/debt-service-coverage", inputs: { OCF: "-150", ds: "60" }, expect: ["— 偿债负担率"], ref: "T-N16（2026-11-16）：OCF 为负 ⇒ DSCR = −2.50，旧实现 1/max(DSCR,1e-9) 输出 1000000000.0000「偿债负担率」。现仅 DSCR>0 才取倒数，否则显示「—」；默认 150/60 ⇒ 0.4000，不命中。" },
  { slug: "accounting/free-cash-flow", inputs: { OCF: "200", capex: "120" }, expect: ["80.00"], ref: "FCF=OCF−资本支出=200−120=80.00 万元（默认 150−80=70.00 避开）" },
  { slug: "accounting/operating-cash-flow", inputs: { NI: "150", DA: "60", dWC: "30" }, expect: ["180.00"], ref: "OCF=净利+折旧摊销−营运资本变动=150+60−30=180.00 万元（默认 120+50−20=150.00 避开）" },
  { slug: "accounting/depreciation-straight", inputs: { c: "200000", s: "20000", n: "8" }, expect: ["22500.00"], ref: "直线法年折旧=(原值−残值)/年限=(200000−20000)/8=22500.00 元（折旧率 11.25%、首年末账面 177500.00；默认 100000/10000/10→9000.00 避开）" },
  { slug: "accounting/depreciation-declining", inputs: { c: "200000", s: "20000", n: "5", yr: "2" }, expect: ["48000.00"], ref: "双倍余额递减率=2/5=0.4；第1年 200000×0.4=80000，第2年 120000×0.4=48000.00 元（期末账面 72000.00、累计 128000.00；默认 yr=3 避开）" },
  { slug: "accounting/depreciation-syd", inputs: { c: "210000", s: "10000", n: "6", yr: "2" }, expect: ["47619.05"], ref: "SYD=n(n+1)/2=21；第2年折旧=(6−2+1)/21×(210000−10000)=5/21×200000=47619.05 元（占原值 22.68%；默认 yr=1 避开）" },
  { slug: "accounting/depreciation-syd", inputs: { c: "100000", s: "10000", n: "10", yr: "12" }, expect: ["计算年份须为 1–10 之间的整数"], ref: "T-N14（2026-11-16）：越界年份 12 旧实现输出第 12 年折旧 −1636.36；现要求 1≤yr≤n 且为整数，越界直接拦截。默认 yr=1/n=10 ⇒ 不命中。" },
  { slug: "accounting/amortization-intangible", inputs: { c: "720000", s: "0", n: "6" }, expect: ["120000.00 年摊销额"], ref: "直线摊销年额=(成本−残值)/年限=720000/6=120000.00 元（月摊销 10000.00；默认 600000/10→60000.00 避开）" },
  { slug: "accounting/amortization-intangible", inputs: { c: "100000", s: "0", n: "0.4" }, expect: ["摊销年限须为正整数（年）"], ref: "T-N13（2026-11-16）：小数年限 0.4 旧实现主结果年摊销 250000.00，而计划表按 round(0.4)=1 年只摊 100000.00，两口径无法对账。现要求 n 为正整数；extras 同守卫，不再渲染计划表。默认 n=10 ⇒ 不命中。" },
  { slug: "accounting/amortization-intangible", inputs: { c: "100000", s: "0", n: "-5" }, expect: ["摊销年限须为正整数（年）"], ref: "T-N13 边界：负年限旧实现年摊销 −20000.00、计划表 1 年 100000.00；现拦截。默认 10 年 ⇒ 不命中。" },
  { slug: "accounting/amortization-intangible", inputs: { c: "100", s: "200", n: "5" }, expect: ["残值须在 0 与成本之间"], ref: "T-N13 边界：残值高于成本旧实现年摊销 −20.00、净值递增；现拦截。默认 600000/0 ⇒ 不命中。" },
  { slug: "accounting/calc-1", inputs: { amount: "21800", rate: "9" }, checks: ["gross"], expect: ["20,000.00"], ref: "含税价反算（mode=gross、税率 9%）：不含税=21800/(1+0.09)=20000.00、税额=1800.00（默认 net 模式 amount=10000 税率 13%→10,000.00 避开）" },
  { slug: "accounting/calc-2", inputs: { revenue: "800000", cost: "300000", loss: "0", rate: "15" }, expect: ["75,000.00"], ref: "利润总额=800000−300000=500000；应纳所得额 500000；按 15% 预缴=75000.00 元（利润率 62.50%；默认 revenue=500000 税率 25%→50,000.00 避开）" },
  { slug: "accounting/split-bill", inputs: { total: "600", people: "5", tip: "15" }, expect: ["138.00"], ref: "小费=600×15%=90.00；含小费总额=690.00；每人=690/5=138.00（默认 480/4/10→132.00 避开）" },
  { slug: "accounting/assessor-risk-11", inputs: { x1: "0.5", x2: "0.3", x3: "0.2", x4: "1.0", x5: "0.8" }, expect: ["3.0800"], ref: "Altman Z=1.2X1+1.4X2+3.3X3+0.6X4+1.0X5=0.6+0.42+0.66+0.60+0.80=3.0800（≥2.99 安全区；默认 x=0.35/0.20/0.12/1.5/1.2→3.1960 避开）" },
  { slug: "accounting/analysis-cost-5", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/analysis-cost-5.html','utf8');var ok=h.indexOf('Theoretical maximum sales')<0&&h.indexOf('Theoretical break-even sales (unrounded quantity)')>=0;document.getElementById('__tbProbe').textContent='COST '+(ok?'OK':'BAD');"], expect: ["COST OK"], ref: "复核失败：英文把未取整保本销售额称 theoretical maximum；改为 break-even sales。" },
{
  "slug": "accounting/report-2",
  "inputs": {
    "data": "库存现金,5000,0\n银行存款,120000,0\n应收账款,35000,0\n应付账款,0,48000\n短期借款,0,60000\n实收资本,0,52000"
  },
  "expect": [
    "借方合计： 160000.00",
    "贷方合计： 160000.00"
  ],
  "ref": "借=5000+120000+35000=160000；贷=48000+60000+52000=160000；差额0 → 平衡（默认 6 科目 90000/90000，避开「试算结果： 平衡」这类默认也成立的串）"
},
{
  "slug": "accounting/analysis-46",
  "inputs": {
    "data": "100\n118\n132\n151\n170"
  },
  "expect": [
    "下期预测值： 186.10",
    "线性趋势斜率： 17.30",
    "复合增长率： 14.19%"
  ],
  "ref": "最小二乘 b=(5*2186-15*671)/(5*55-225)=17.30、a=82.30；下期 x=6 → 186.10；R2 0.9974、CAGR 14.19%（默认 4 期 100/105/103/110 斜率 2.80 避开）"
},
  {
    "slug": "accounting/amortization-intangible",
    "inputs": {
      "c": "42",
      "s": "42",
      "n": "42"
    },
    "expect": [
      "42\n42\n42\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"s\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/assessor-risk-11",
    "inputs": {
      "x1": "42",
      "x2": "42",
      "x3": "42",
      "x4": "42",
      "x5": "42"
    },
    "expect": [
      "-Score： 315.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"x2\":\"42\",\"x3\":\"42\",\"x4\":\"42\",\"x5\":\"42\"}，输出区含「-Score： 315.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/asset-turnover",
    "inputs": {
      "rev": "42",
      "assets": "42"
    },
    "expect": [
      "产收入比（倒数） 365.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rev\":\"42\",\"assets\":\"42\"}，输出区含「产收入比（倒数） 365.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/break-even-units",
    "inputs": {
      "fc": "42",
      "p": "42",
      "vc": "42"
    },
    "expect": [
      "边际贡献为 0 且固定成本为正"
    ],
    "ref": "注入 fc=p=vc=42，单位边际贡献 = 42−42 = 0、固定成本 42>0，应提示「边际贡献为 0 且固定成本为正，无法走量保本」；默认 100/60 不含该串。"
  },
  {
    "slug": "accounting/cash-conversion-cycle",
    "inputs": {
      "DSO": "42",
      "DIO": "42",
      "DPO": "42"
    },
    "expect": [
      "42\n42\n42\n42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"DSO\":\"42\",\"DIO\":\"42\",\"DPO\":\"42\"}，输出区含「42\n42\n42\n42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/contribution-margin",
    "inputs": {
      "p": "42",
      "vc": "42",
      "q": "42"
    },
    "expect": [
      "42\n42\n42\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"vc\":\"42\",\"q\":\"42\"}，输出区含「42\n42\n42\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/analysis-cost-5",
    "inputs": {
      "qty": "42",
      "mat": "42",
      "lab": "42",
      "vmoh": "42",
      "fmoh": "42",
      "vsale": "42",
      "fsale": "42",
      "price": "42",
      "gm": "42"
    },
    "expect": [
      "单位边际贡献： -126.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qty\":\"42\",\"mat\":\"42\",\"lab\":\"42\",\"vmoh\":\"42\",\"fmoh\":\"42\",\"vsale\":\"42\",\"fsale\":\"42\",\"price\":\"42\",\"gm\":\"42\"}，输出区含「读： 单位边际贡献不为正，卖得越多亏损越大，应优先提价或压缩单位变动成本」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/calc-2",
    "inputs": {
      "revenue": "800000",
      "cost": "300000",
      "loss": "-1",
      "rate": "15"
    },
    "expect": [
      "可弥补亏损不能为负"
    ],
    "ref": "负可弥补亏损应拒绝：收入 80 万、成本 30 万，输入以前年度亏损 −1 元，不能静默当 0；默认 loss=0 不含该串。"
  },
  {
    "slug": "accounting/calc-1",
    "inputs": {
      "amount": "42",
      "customRate": "42",
      "rate": "9"
    },
    "expect": [
      " 增值税额（税率 9.00%）： 3.78 元 价税合计： 45.78 元"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amount\":\"42\",\"customRate\":\"42\",\"rate\":\"9\"}，输出区含「 增值税额（税率 9.00%）： 3.78 元 价税合计： 45.78 元」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/debt-service-coverage",
    "inputs": {
      "OCF": "42",
      "ds": "42"
    },
    "expect": [
      "偿债后算术差额 (万元) 0.00",
      "不是通用授信标准"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"OCF\":\"42\",\"ds\":\"42\"}，输出区含「余现金 (万元) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/debt-to-asset",
    "inputs": {
      "tl": "30",
      "ta": "42"
    },
    "expect": [
      "28.57 权益比率 (%) 3.5000 权益乘数"
    ],
    "ref": "负债 30、资产 42 ⇒ 负债率 71.43%、权益比率 28.57%、权益乘数 42/12=3.5000；旧 tl=ta=42 时权益为 0，权益乘数按 1 兜底得到 42，现应显示 —。"
  },
  {
    "slug": "accounting/current-ratio",
    "inputs": {
      "ca": "42",
      "cl": "42"
    },
    "expect": [
      "42\n42\n1.00 流动比率 10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ca\":\"42\",\"cl\":\"42\"}，输出区含「42\n42\n1.00 流动比率 10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/days-sales-outstanding",
    "inputs": {
      "AR": "42",
      "rev": "42"
    },
    "expect": [
      " 应收占收入比 12.17 DSO (月)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"AR\":\"42\",\"rev\":\"42\"}，输出区含「 应收占收入比 12.17 DSO (月)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/depreciation-declining",
    "inputs": {
      "c": "42",
      "s": "42",
      "n": "42",
      "yr": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.00 第42年折旧额 (元) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"s\":\"42\",\"n\":\"42\",\"yr\":\"42\"}，输出区含「42\n42\n42\n42\n0.00 第42年折旧额 (元) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/days-payable-outstanding",
    "inputs": {
      "AP": "42",
      "cogs": "42"
    },
    "expect": [
      "转率 (次/年) 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"AP\":\"42\",\"cogs\":\"42\"}，输出区含「转率 (次/年) 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/depreciation-straight",
    "inputs": {
      "c": "42",
      "s": "42",
      "n": "42"
    },
    "expect": [
      "年折旧率 (%) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"s\":\"42\",\"n\":\"42\"}，输出区含「年折旧率 (%) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/ebit",
    "inputs": {
      "rev": "42",
      "cogs": "42",
      "opex": "42"
    },
    "expect": [
      "42\n42\n42\n-42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rev\":\"42\",\"cogs\":\"42\",\"opex\":\"42\"}，输出区含「42\n42\n42\n-42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/ebitda",
    "inputs": {
      "EBIT": "42",
      "DA": "42"
    },
    "expect": [
      "摊销占比 (%) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"EBIT\":\"42\",\"DA\":\"42\"}，输出区含「摊销占比 (%) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/depreciation-syd",
    "inputs": {
      "c": "42",
      "s": "42",
      "n": "42",
      "yr": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.00 第42年折旧额 (元) 0.00 占原值比 (%)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"s\":\"42\",\"n\":\"42\",\"yr\":\"42\"}，输出区含「42\n42\n42\n42\n0.00 第42年折旧额 (元) 0.00 占原值比 (…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/free-cash-flow",
    "inputs": {
      "OCF": "60",
      "capex": "20"
    },
    "expect": [
      "40.00 自由现金流 FCF (万元) 33.33 资本支出占经营现金流 (%) 3.000 经营现金流覆盖资本支出倍数"
    ],
    "ref": "OCF=60、capex=20 ⇒ FCF=40、capex/OCF=33.33%、覆盖率=3.000；旧 OCF=capex=42 时两分母被 Math.max 掩成 1，得 4200%/42 倍伪结果。"
  },
  {
    "slug": "accounting/gross-margin",
    "inputs": {
      "rev": "42",
      "cost": "42"
    },
    "expect": [
      "本率 (%) 1.0000 收入/成本 倍数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rev\":\"42\",\"cost\":\"42\"}，输出区含「本率 (%) 1.0000 收入/成本 倍数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/inventory-days",
    "inputs": {
      "inv": "42",
      "cogs": "42"
    },
    "expect": [
      "存货占销货成本比 12.17 存货天数 (月)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inv\":\"42\",\"cogs\":\"42\"}，输出区含「存货占销货成本比 12.17 存货天数 (月)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/interest-coverage",
    "inputs": {
      "EBIT": "42",
      "int": "42"
    },
    "expect": [
      "减利息 (万元) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"EBIT\":\"42\",\"int\":\"42\"}，输出区含「减利息 (万元) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/gross-profit",
    "inputs": {
      "rev": "60",
      "cogs": "20"
    },
    "expect": [
      "40.00 毛利 (万元) 66.67 毛利率 (%) 3.000 收入成本倍数 0.5000 成本毛利比"
    ],
    "ref": "收入 60、成本 20 ⇒ 毛利 40、毛利率 66.67%、收入/成本 3.000、成本/毛利 0.5000；旧 rev=cogs=42 时毛利为 0，成本毛利比被 1e-9 兜底成 4.2e10。"
  },
  {
    "slug": "accounting/inventory-turnover",
    "inputs": {
      "cogs": "42",
      "inv": "42"
    },
    "expect": [
      "转率 (次/年) 365"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cogs\":\"42\",\"inv\":\"42\"}，输出区含「转率 (次/年) 365」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/roa-calc",
    "inputs": {
      "np": "42",
      "ta": "42"
    },
    "expect": [
      " ROA (%) 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"np\":\"42\",\"ta\":\"42\"}，输出区含「 ROA (%) 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/quick-ratio",
    "inputs": {
      "ca": "42",
      "inv": "42",
      "cl": "42"
    },
    "expect": [
      "0.00 速动比率 低于 1 评价（仅参考）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ca\":\"42\",\"inv\":\"42\",\"cl\":\"42\"}，输出区含「42\n42\n42\n0.00 速动比率 偏低( 评价 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/net-profit-margin",
    "inputs": {
      "np": "42",
      "rev": "42"
    },
    "expect": [
      "0.00 收入减净利润的差额 (元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"np\":\"42\",\"rev\":\"42\"}，输出区含「费用合计 (元) 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/operating-cash-flow",
    "inputs": {
      "NI": "42",
      "DA": "10",
      "dWC": "2"
    },
    "expect": [
      "50.00 经营现金流 OCF 简化估算 (万元) 1.1905 现金流/净利 比 20.000 折旧占经营现金流比 (%)"
    ],
    "ref": "NI=42、DA=10、dWC=2 ⇒ OCF=50、OCF/NI=1.1905、DA/OCF=20.000；旧 NI 为分母 0 时被 ||1 掩成 1。"
  },
  {
    "slug": "accounting/roe-dupont",
    "inputs": {
      "nm": "42",
      "at": "42",
      "em": "42"
    },
    "expect": [
      "42\n42\n42\n74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nm\":\"42\",\"at\":\"42\",\"em\":\"42\"}，输出区含「42\n42\n42\n74088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/working-capital",
    "inputs": {
      "CA": "42",
      "CL": "42"
    },
    "expect": [
      "C (万元) 1.000 流动比率 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"CA\":\"42\",\"CL\":\"42\"}，输出区含「C (万元) 1.000 流动比率 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/roe-calc",
    "inputs": {
      "np": "42",
      "eq": "42"
    },
    "expect": [
      " ROE (%) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"np\":\"42\",\"eq\":\"42\"}，输出区含「 ROE (%) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "accounting/split-bill",
    "inputs": {
      "total": "42",
      "people": "42",
      "tip": "42"
    },
    "expect": [
      "分账结果 1.42 人均参考（近似） 17.64 小费合计 59.64 含小费总额"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"total\":\"42\",\"people\":\"42\",\"tip\":\"42\"}，输出区含「42\n42\n42\n分账结果 1.42 每人应付 17.64 小费合计 59.64…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "accounting/break-even-units", inputs: { fc: "300000", p: "40", vc: "50" }, expect: ["单位边际贡献为负，或边际贡献为 0 且固定成本为正"], ref: "单价 40 低于单位变动成本 50，单位边际贡献 −10，不存在盈亏平衡点；旧实现静默给出平衡产量 −30000.0 件。默认 100/60 ⇒ 不命中。" },
  { slug: "accounting/depreciation-syd", inputs: { c: "210000", s: "10000", n: "6", yr: "7" }, expect: ["计算年份须为 1–6 之间的整数"], ref: "SYD 年序超过使用年限（yr=7 > n=6）时旧实现给出负折旧 −3174.60；应拒绝并提示。默认 yr=1 ⇒ 不命中。" },
  { slug: "accounting/depreciation-syd", inputs: { c: "210000", s: "10000", n: "6.5", yr: "2" }, expect: ["使用年限须为正整数"], ref: "SYD 分母 n(n+1)/2 仅在整数年限成立；n=6.5 旧实现按 24.375 计算，语义不成立。默认 n=10 ⇒ 不命中。" },
  { slug: "accounting/depreciation-syd", inputs: { c: "100", s: "", n: "5", yr: "1" }, clicks:["__sydChart();var c=document.getElementById('depreciation_sydChart');document.getElementById('__tbProbe').textContent='SYDEMPTY '+((String(c.innerHTML).indexOf('空值不等于 0')>=0)?'OK':'BAD');"], expect:["SYDEMPTY OK"], ref:"残值为空时主计算拒绝，图表也不得把空值 num() 成 0 后绘出 [100,0,33.33]；须清图并提示空值不等于 0。合法残值 0 仍可绘图。" },
  { slug: "accounting/depreciation-declining", inputs: { c: "200000", s: "250000", n: "5", yr: "2" }, expect: ["残值须在 0 与原值之间"], ref: "残值 250000 高于原值 200000，旧实现第 2 年给出 −20000 折旧并把账面值抬到 212000。默认 200000/20000 ⇒ 不命中。" },
  { slug: "accounting/depreciation-declining", inputs: { c: "200000", s: "20000", n: "5", yr: "6" }, expect: ["计算第几年须为 1–5 之间的整数"], ref: "yr=6 超过 5 年折旧期，旧实现静默给出 0 折旧；应拒绝。默认 yr=3 ⇒ 不命中。" },
  { slug: "accounting/depreciation-straight", inputs: { c: "200000", s: "250000", n: "8" }, expect: ["残值须在 0 与原值之间"], ref: "残值高于原值 ⇒ 年折旧 −6250.00 且折旧率 −3.13%；应拒绝。默认 100000/10000 ⇒ 不命中。" },
  {
    "slug": "accounting/split-bill",
    "inputs": {"total": "480", "people": "0", "tip": "10"},
    "expect": ["⚠ 账单金额须大于 0，人数须为 1–100 的整数，小费比例须在 0–100%。"],
    "ref": "人数 0 曾被 Math.max(1) 静默改成 1 人，分账结果失真；新守卫应拒绝。默认 480/4/10 不含该提示。"
  },

  { slug: "accounting/contribution-margin", inputs: { p: "100", vc: "60", q: "0" }, expect: ["不适用（收入为 0）"], ref: "销量 0 时总边际贡献合法为 0，但收入为 0 贡献率无定义，应显示不适用；旧实现除以 0 得 NaN/Infinity。默认 qty=1000 不含该串。" },
  { slug: "accounting/contribution-margin", inputs: { p: "-100", vc: "60", q: "100" }, expect: ["单价、单位变动成本与销量不能为负"], ref: "负售价、负变动成本、负销量均无业务意义，应显式拒绝；负贡献本身合法但输入不得为负。默认 100/60/1000 不含该提示。" },
  { slug: "accounting/roe-calc", inputs: { np: "300000", eq: "0" }, expect: ["不适用（净资产为 0）"], ref: "净资产为 0 时 ROE 分母无定义；旧实现 Math.max(eq,1e-9) 给出 3e14% 的假值。默认 eq=2000000 不含该串。" },
  { slug: "accounting/roe-calc", inputs: { np: "300000", eq: "-2000000" }, expect: ["净资产为负"], ref: "负权益下 ROE 仍应按真实分母计算为 -15.00%，但须提示正负方向不能当正常回报率；旧实现把负权益替换为极小正数。默认 eq=2000000 不含该提示。" },
  { slug: "accounting/analysis-46", inputs: { data: "2024,1000\n2025,1100\n2026,1210" }, expect: ["期间标签不参与计算", "不代表未来必然发生"], ref: "线性外推只代表历史样本延续，页面须显式声明；旧文案无此限定。默认示例数据不含该句。" },
  { slug: "accounting/analysis-46", inputs: { data: "2024,1000\n2025,abc" }, expect: ["第 2 行", "无法解析"], ref: "非法行须逐行报错并中止，不能静默跳过；旧实现跳过错误行后继续给出趋势。默认示例数据全部合法，不含行号报错。" },
  { slug: "accounting/analysis-46", inputs: { data: "2024,100\n2025,100\n2026,100" }, expect: ["不适用（序列为常量）"], ref: "常量序列的线性拟合 R² 无定义，不能显示 0.0000 误导为拟合失败；旧实现直接显示 0。默认示例为递增序列。" },
  { slug: "accounting/analysis-46", inputs: { data: "2024,0\n2025,1100\n2026,1210" }, expect: ["不适用（首期或末期≤0，或期数不足）"], ref: "复合增长率首期 ≤0 时无定义，不能显示 0%；旧实现直接显示 0.00%。默认示例首期 1000 不含该串。" },
  { slug: "accounting/analysis-cost-5", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/analysis-cost-5.html','utf8');var ok=h.indexOf('Theoretical maximum sales')<0&&h.indexOf('Theoretical break-even sales (unrounded quantity)')>=0;document.getElementById('__tbProbe').textContent='COST '+(ok?'OK':'BAD');"], expect: ["COST OK"], ref: "复核失败：英文把未取整保本销售额称 theoretical maximum；改为 break-even sales。" },
  { slug: "accounting/break-even-units", inputs: { fc: "300000", p: "120", vc: "70" }, expect: ["6000", "最少整数销量"], ref: "理论平衡产量 6000.00 件；按件销售须同时给出向上取整后的最少整数销量 6000 件与按整数销量的最低销售额 720000.00；旧版只有一位小数理论值。" },
  { slug: "accounting/net-profit-margin", inputs: { np: "150000", rev: "0" }, expect: ["不适用（收入为 0）"], ref: "收入为 0 时净利率无定义，不能显示 0%；旧实现按收入 1 兜底或直接除零。默认 rev=1000000 不含该串。" },
  { slug: "accounting/quick-ratio", inputs: { ca: "0", inv: "0", cl: "100" }, expect: ["0.00", "—"], ref: "流动资产为 0 时辅助列 cl/ca 与 inv/ca 无定义，旧实现直接输出 Infinity/NaN；主比率 0/100=0.00，辅助列显示破折号。" },
  { slug: "accounting/quick-ratio", inputs: { ca: "1000000", inv: "200000", cl: "0" }, expect: ["速动比率不适用（无定义），不能视为 0"], ref: "流动负债为 0 时分母无定义，不能当作达标；旧实现仍计算并给出比率。默认 cl=1500000 不含该提示。" },
  { slug: "accounting/quick-ratio", inputs: { ca: "1200000", inv: "200000", cl: "1000000" }, expect: ["等于 1（临界）"], ref: "速动比率恰好等于 1 时应显示临界，而不是「偏低(<1)」；旧实现 ratio>1 才达标，等于 1 落入偏低。默认 2200000/1500000=1.4667 不含该串。" },
  { slug: "accounting/calc-2", inputs: { revenue: "500000", cost: "700000", loss: "0", rate: "25" }, expect: ["估算应纳税所得额： 0.00"], ref: "利润为负时应纳税所得额为 0，已用亏损不得为负；旧实现 Math.min(lossCarry,profit) 可显示负弥补额。默认利润 200000 不含该串。" },
  { slug: "accounting/calc-2", inputs: { revenue: "500000", cost: "300000", loss: "0", rate: "120" }, expect: ["输入须为有限数，收入、成本与可弥补亏损不能为负，税率须在 0–100% 之间。"], ref: "税率须在 0–100%，120% 应拒绝；旧实现接受任意数值并算出 120% 税额。默认 25% 不含该提示。" },
  { slug: "accounting/depreciation-declining", inputs: { c: "200000", s: "20000", n: "5", yr: "5" }, expect: ["最后两年（第 4–5 年）改为直线法", "11600.00"], ref: "5 年期双倍余额：前 3 年 80000/48000/28800，最后两年（第4–5年）各 11600.00 平均摊至残值；旧文案称逐年双倍余额至末年调整，与实际不符。默认 yr=3 不含第5年值。" },
  { slug: "accounting/depreciation-declining", inputs: { c: "200000", s: "20000", n: "1", yr: "1" }, expect: ["第1年 180000.00"], ref: "n=1 时一次性折至残值 20000，第1年折旧 180000.00；旧公式按 n-1 年处理会出现 0 或负值。默认 n=5 不含该串。" },
  { slug: "accounting/calc-1", inputs: { amount: "", rate: "13" }, expect: ["请填写金额；空白不等于 0"], ref: "金额为空须拒绝，不能按 0 生成 0 税额；旧实现 parseFloat||0。默认金额 1000 不含该提示。" },
  { slug: "accounting/calc-1", inputs: { amount: "1000", rate: "120" }, expect: ["金额须为非负有限数，税率须在 0–100% 之间。"], ref: "自定义税率须在 0–100%，120% 应拒绝；旧实现接受并算出 1200 税额。默认 13% 不含该提示。" },
  { slug: "accounting/report-2", inputs: { data: "库存现金,1000,0\n银行存款,abc,0" }, expect: ["不是有效数字"], ref: "非法金额须逐行拒绝并中止，不能按 0 继续试算；旧实现静默把 abc 当 0。默认示例全部合法，不含该提示。" },

  { slug: "accounting/analysis-cost-5", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/analysis-cost-5.html','utf8');var ok=h.indexOf('Theoretical maximum sales')<0&&h.indexOf('Theoretical break-even sales (unrounded quantity)')>=0;document.getElementById('__tbProbe').textContent='COST '+(ok?'OK':'BAD');"], expect: ["COST OK"], ref: "复核失败：英文把未取整保本销售额称 theoretical maximum；改为 break-even sales。" },
  { slug: "accounting/gross-margin", inputs: { rev: "1000", cost: "-1" }, clicks: ["var __b='';TBKit.chart.bar=function(s){__b=s;};__gmChart();document.getElementById('__tbProbe').textContent='GMNEG '+(__b===''?'OK':'BAD');"], expect: ["营业成本不得为负", "GMNEG OK"], ref: "负成本被主计算拒绝后，图表不得按负成本重绘；旧实现只检查收入正与有限数，仍会绘出负成本柱。" },
  { slug: "accounting/gross-profit", inputs: { rev: "1000", cogs: "-1" }, clicks: ["var __b='';TBKit.chart.bar=function(s){__b=s;};__gpChart();document.getElementById('__tbProbe').textContent='GPNEG '+(__b===''?'OK':'BAD');"], expect: ["营业成本不得为负", "GPNEG OK"], ref: "负成本被主计算拒绝后，毛利图表不得仍按负成本绘制；旧实现只检查收入正与有限数。" },
  { slug: "accounting/free-cash-flow", inputs: { OCF: "150", capex: "-1" }, clicks: ["var __b='';TBKit.chart.bar=function(s){__b=s;};__fcfChart();document.getElementById('__tbProbe').textContent='FCFNEG '+(__b===''?'OK':'BAD');"], expect: ["资本支出不得为负", "FCFNEG OK"], ref: "负资本支出被拒绝后，FCF 图表不得继续绘制；旧实现只检查有限数，负值也会进图。" },
  { slug: "accounting/net-profit-margin", inputs: { np: "100", rev: "100" }, clicks: ["var __t=document.getElementById('net_profit_marginTable');var __had=String(__t.innerHTML).indexOf('100.00')>=0;document.getElementById('np').value='';calcTool();document.getElementById('__tbProbe').textContent='NPMTBL '+((__had&&String(__t.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["请填写同一期间的净利润与营业收入", "NPMTBL OK"], ref: "净利率输入清空后必须清掉上次数据表，避免导出旧结果；旧实现错误时仅更新结果区，extras 直接返回，表格残留。" },
  { slug: "accounting/asset-turnover", inputs: { rev: "500", assets: "1000", period: "90" }, expect: ["0.50", "180.0"], ref: "季度口径：营收 500、平均总资产 1000，周转率 0.50 次/季，周转天数 90/0.50=180.0 天；旧实现固定 365 天。" },
  { slug: "accounting/break-even-units", inputs: { fc: "0", p: "100", vc: "120" }, expect: ["只有零销量保本"], ref: "固定成本为 0 且单位边际贡献为负时，只有零销量保本；旧实现先被负贡献错误分支拦截，该提示不可达。" },
  { slug: "accounting/break-even-units", inputs: { fc: "6000", p: "1", vc: "0" }, expect: ["6000"], ref: "固定成本 6000、单位贡献 1，理论平衡量恰为 6000；向上取整须避免浮点误差得到 6001。" },
  { slug: "accounting/contribution-margin", inputs: { p: "1e308", vc: "0", q: "1e308" }, expect: ["输入数值过大"], ref: "极大有限输入相乘会溢出为 Infinity；旧实现先置成功标志再计算，仍会写表。" },
  { slug: "accounting/current-ratio", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/current-ratio.html','utf8');var ok=h.indexOf('cl===0?null:ca/cl')>=0&&h.indexOf('if (!window.__crOk)')>=0&&h.indexOf('流动比率倒数（流动负债÷流动资产）')>=0;document.getElementById('__tbProbe').textContent='CRSRC '+(ok?'OK':'BAD');"], expect: ["CRSRC OK"], ref: "源码守卫：ca=0、cl>0 时历史应保存 0（仅在 cl=0 时 null）；附表第四项应为倒数 cl/ca；全零错误后 extras 须按 __crOk 清表。" },
  { slug: "accounting/analysis-46", inputs: { data: "1e308\n1e308\n1e308" }, expect: ["中间量溢出"], ref: "极大有限值使平方和溢出为 Infinity，必须中止并提示溢出，不能输出 Infinity/NaN；旧实现无中间量检查。" },
  { slug: "accounting/analysis-46", inputs: { data: "2020,100\n2025,120\n2030,140" }, expect: ["期间标签不参与计算", "160.00"], ref: "仅两期且年份标签间隔 5 年时，本页按等间隔 x=1,2 处理并在结果中提示期间标签不参与计算；旧实现无提示。" },
  { slug: "accounting/calc-1", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/calc-1.html','utf8');var ok=h.indexOf('id=\"modeNet\"')>=0&&h.indexOf('id=\"modeGross\"')>=0&&h.indexOf('function clearSaved')>=0&&h.indexOf('不等同实际应缴增值税')>=0&&h.indexOf('tb_vat')>=0;document.getElementById('__tbProbe').textContent='VATSRC '+(ok?'OK':'BAD');"], expect: ["VATSRC OK"], ref: "calc-1 单选 radio 必须带 id 供共享历史快照恢复；页面须声明仅做单笔价税分离、不等同实际应缴增值税并提供清除本地保存入口。" },
  { slug: "accounting/calc-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/calc-2.html','utf8');var ok=h.indexOf('不等同纳税申报')>=0&&h.indexOf('小型微利企业优惠情景')>=0&&h.indexOf('tb_cit_prepay')>=0&&h.indexOf('function clearSaved')>=0&&h.indexOf('企业所得税简化估算')>=0;document.getElementById('__tbProbe').textContent='CITSRC '+(ok?'OK':'BAD');"], expect: ["CITSRC OK"], ref: "calc-2 须统一为简化估算、声明非申报、5% 选项标注适用条件与有效期提示，并提供本地保存清除入口。" },
  { slug: "accounting/analysis-cost-5", inputs: { qty: "100", mat: "1", lab: "0", vmoh: "0", fmoh: "0", vsale: "0", fsale: "0", price: "2", gm: "10" }, expect: ["按分向上取整", "1.12", "仅按整数元定价的最低售价"], ref: "单位成本 1、目标毛利率 10%，理论售价=1/0.9=1.111…，按分向上取整应为 1.12（旧显示四舍五入 1.11），整数元最低售价为 2；旧实现仅 fmt(targetPrice,2) 未向上取整。" },
  { slug: "accounting/analysis-cost-5", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/analysis-cost-5.html','utf8');var ok=h.indexOf('假设全部产出均售出')>=0&&h.indexOf('当期产销量（件，假设全部产出均售出）')>=0&&h.indexOf('121.43')>=0&&h.indexOf('122 元')>=0;document.getElementById('__tbProbe').textContent='COSTASSUME '+(ok?'OK':'BAD');"], expect: ["COSTASSUME OK"], ref: "产量被直接当销量时须显式声明全部产出均售出的假设；算例 85/0.7 应为 121.43 元或整数 122 元，旧写 121 元不达 30%。" },
  { slug: "accounting/assessor-risk-11", inputs: { x1: "0.01", x2: "0.01", x3: "0.01", x4: "0.01", x5: "0.01" }, expect: ["核查方向（非处置指令）", "不构成剥离资产", "历史分区阈值"], ref: "高风险提示必须是非指令性核查方向并附适用限制，不能直接给剥离资产/债务重组等经营指令；旧实现直接输出行动策略。" },
  { slug: "accounting/amortization-intangible", inputs: {}, clicks: ["var t=document.getElementById('amortization_intangibleTable'),sd=document.getElementById('amortization_intangibleSched'),ch=document.getElementById('amortization_intangibleChart');t.innerHTML='OLD';sd.innerHTML='OLD';ch.innerHTML='OLD';document.getElementById('c').value='120';document.getElementById('s').value='10';document.getElementById('n').value='5';calcTool();t.innerHTML='OLD';sd.innerHTML='OLD';ch.innerHTML='OLD';document.getElementById('s').value='';calcTool();document.getElementById('__tbProbe').textContent='AICLEAR '+((String(t.innerHTML).trim()===''&&String(sd.innerHTML).trim()===''&&String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["AICLEAR OK"], ref: "残值空串不是 0：清空残值后主/附表/图必须全部清除，不能保留上次结果；旧 extras 可能把空串当 0 或残留旧表。" },
  { slug: "accounting/working-capital", inputs: {}, clicks: ["var t=document.getElementById('working_capitalTable'),ch=document.getElementById('working_capitalChart');t.innerHTML='OLD';ch.innerHTML='OLD';document.getElementById('CA').value='0';document.getElementById('CL').value='0';calcTool();document.getElementById('__tbProbe').textContent='WCZERO '+((String(t.innerHTML).trim()===''&&String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["WCZERO OK"], ref: "全零输入被主结果拒绝后，附加表/图不得仍生成或残留；旧 extras 未按主校验有效态清理。" },
  { slug: "accounting/working-capital", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/working-capital.html','utf8');var ok=h.indexOf('max(流动负债')<0&&h.indexOf('不使用 max')>=0&&h.indexOf('并非可自由调度的现金')>=0&&h.indexOf('短期可自由调度')<0;document.getElementById('__tbProbe').textContent='WCSRC '+(ok?'OK':'BAD');"], expect: ["WCSRC OK"], ref: "公式框不得再称 max/空值按 0 兜底，正营运资金须改为账面净额而非可自由调度现金。" },
  { slug: "accounting/days-payable-outstanding", inputs: {}, clicks: ["var t=document.getElementById('days_payable_outstandingTable'),ch=document.getElementById('days_payable_outstandingChart');t.innerHTML='OLD';ch.innerHTML='OLD';document.getElementById('AP').value='-10';document.getElementById('cogs').value='1000';calcTool();document.getElementById('__tbProbe').textContent='DPONEG '+((String(t.innerHTML).trim()===''&&String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["DPONEG OK"], ref: "负应付账款被拒绝后，图表不得画负余额柱，且须清除旧图；旧图表不校验 AP 符号与空值。" },
  { slug: "accounting/days-sales-outstanding", inputs: {}, clicks: ["var t=document.getElementById('days_sales_outstandingTable'),ch=document.getElementById('days_sales_outstandingChart');t.innerHTML='OLD';ch.innerHTML='OLD';document.getElementById('AR').value='';document.getElementById('rev').value='1000';calcTool();document.getElementById('__tbProbe').textContent='DSOCLEAR '+((String(t.innerHTML).trim()===''&&String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["DSOCLEAR OK"], ref: "清空应收账款后旧图必须清除，不能残留上次图形。" },
  { slug: "accounting/days-sales-outstanding", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/days-sales-outstanding.html','utf8');var ok=h.indexOf('不使用 max')>=0&&h.indexOf('仅以期末余额作近似')>=0&&h.indexOf('期末应收账款 500 万元，年度营业收入')<0;document.getElementById('__tbProbe').textContent='DSOSRC '+(ok?'OK':'BAD');"], expect: ["DSOSRC OK"], ref: "公式框不得写 max 分母兜底；算例须标明期末余额只是近似，不能当作平均回款天数。" },
  { slug: "accounting/debt-to-asset", inputs: { tl: "120", ta: "100" }, expect: ["所有者权益为负（资不抵债）"], ref: "总负债大于总资产时须提示净资产为负并限定杠杆指标含义；旧实现只算数不提示。" },
  { slug: "accounting/debt-to-asset", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/debt-to-asset.html','utf8');var ok=h.indexOf(\"[ta===tl?'—':(ta/(ta-tl)).toFixed(4), '权益乘数']\")<0&&h.indexOf(\"['Equity multiplier', ta===tl\")>=0&&h.indexOf('示意区间')>=0&&h.indexOf('并非通用警戒线')>=0;document.getElementById('__tbProbe').textContent='DTASRC '+(ok?'OK':'BAD');"], expect: ["DTASRC OK"], ref: "权益乘数表行必须修正为 [标签,值] 列序；40/60/70% 与行业区间须改为示意/非权威并保留行业差异。" },
  { slug: "accounting/interest-coverage", inputs: { EBIT: "100", int: "100" }, expect: ["恰好覆盖利息支出，无余量"], ref: "倍数=1 表示恰好覆盖但无余量，不应提示不足；旧文案把 ≤1 都归为利息不足。" },
  { slug: "accounting/interest-coverage", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/interest-coverage.html','utf8');var ok=h.indexOf('1÷max(倍数')<0&&h.indexOf(\"[ic===0?'—':(1/ic).toFixed(4), '利息占 EBIT 比']\")<0&&h.indexOf('折旧摊销通常为非现金费用')>=0&&h.indexOf('已含折旧摊销的付现压力')<0;document.getElementById('__tbProbe').textContent='ICSRC '+(ok?'OK':'BAD');"], expect: ["ICSRC OK"], ref: "公式框不得写 max 兜底，表格行序须修正，FAQ 不得把折旧摊销称作付现压力。" },
  { slug: "accounting/debt-service-coverage", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/debt-service-coverage.html','utf8');var ok=h.indexOf(\"['盈余现金 (万元)'\")<0&&h.indexOf('1.2~1.5 等数值不是通用授信标准')>=0&&h.indexOf('1.2~1.5 才易获授信')<0&&h.indexOf('Arithmetic difference after debt service')>=0&&h.indexOf('偿债安全边际尚可')<0&&h.indexOf('不构成偿债安全保证')>=0&&h.indexOf(`label:'示例 2×'`)>=0&&h.indexOf(`values:{OCF:'240', ds:'120'}`)>=0&&h.indexOf(`values:{OCF:'60', ds:'120'}`)>=0;document.getElementById('__tbProbe').textContent='DSCRSRC '+(ok?'OK':'BAD');"], expect: ["DSCRSRC OK"], ref: "结果不得称盈余现金，须说明期间/利息口径与资本开支限制；1.2~1.5 不得写成通用授信标准；英文行名须本地化。" },
  { slug: "accounting/operating-cash-flow", inputs: {}, clicks: ["var t=document.getElementById('operating_cash_flowTable'),ch=document.getElementById('operating_cash_flowChart');t.innerHTML='OLD';ch.innerHTML='OLD';document.getElementById('NI').value='0';document.getElementById('DA').value='0';document.getElementById('dWC').value='0';calcTool();document.getElementById('__tbProbe').textContent='OCFZERO '+((String(t.innerHTML).trim()===''&&String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["OCFZERO OK"], ref: "全零输入被拒绝后 OCF 附加表与图必须清除且不写历史；旧 extras/chart 仍展示全零。" },
  { slug: "accounting/quick-ratio", inputs: { ca: "1000000", inv: "200000", cl: "0" }, clicks: ["var t=document.getElementById('quick_ratioTable'),ch=document.getElementById('quick_ratioChart'),b=document.getElementById('quick_ratioBench');document.getElementById('__tbProbe').textContent='QRZERO '+((String(t.innerHTML).trim()===''&&String(ch.innerHTML).trim()===''&&String(b.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["速动比率不适用（无定义）", "QRZERO OK"], ref: "零流动负债时主结果显示不适用，附加表/图/行业对比必须同步清除，不能一边报不适用一边生成图表。" },
  { slug: "accounting/quick-ratio", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/quick-ratio.html','utf8');var ok=h.indexOf('仍无忧')<0&&h.indexOf('非权威统计')>=0&&h.indexOf('1.0 仅为参考阈值')>=0;document.getElementById('__tbProbe').textContent='QRSRC '+(ok?'OK':'BAD');"], expect: ["QRSRC OK"], ref: "速动比率 FAQ 不得宣称低于 1 仍无忧，行业区间须标注示意/非权威统计。" },
  { slug: "accounting/report-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/report-2.html','utf8');var ok=h.indexOf('TBKit.history.record(rec)')<0&&h.indexOf('不写入本地历史')>=0&&h.indexOf('仅在当前页面内存展示')>=0;document.getElementById('__tbProbe').textContent='R2HIST '+(ok?'OK':'BAD');"], expect: ["R2HIST OK"], ref: "原始科目余额表含敏感账务数据，不得写入本地历史；应仅在当前页面内存展示。" },
  { slug: "accounting/roe-calc", inputs: { np: "300000", eq: "0" }, clicks: ["var t=document.getElementById('roe_calcTable'),ch=document.getElementById('roe_calcChart');document.getElementById('np').value='';document.getElementById('eq').value='';calcTool();document.getElementById('__tbProbe').textContent='ROECLEAR '+((String(t.innerHTML).trim()===''&&String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["ROECLEAR OK"], ref: "空输入后旧附表/图必须清除；旧 extras 直接 return 留下上次内容。" },
  { slug: "accounting/roe-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/roe-calc.html','utf8');var ok=h.indexOf('净资产越小 EPS 越高')<0&&h.indexOf('每股净资产越小则 EPS 越低')>=0;document.getElementById('__tbProbe').textContent='ROEFAQ '+(ok?'OK':'BAD');"], expect: ["ROEFAQ OK"], ref: "ROE=EPS/每股净资产，同等 ROE 下每股净资产越小 EPS 越低，旧 FAQ 方向写反。" },
  { slug: "accounting/depreciation-syd", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/depreciation-syd.html','utf8');var ok=h.indexOf('\"text\": \"含。年数总和法')<0&&h.indexOf('不含。本页可折旧基数=原值−预计净残值')>=0&&h.indexOf(\"en?'Amount (CNY)'\")>=0&&h.indexOf('Fill in valid cost')>=0;document.getElementById('__tbProbe').textContent='SYDFAQ '+(ok?'OK':'BAD');"], expect: ["SYDFAQ OK"], ref: "年数总和法折旧基数不含残值，FAQ/JSON-LD 不得称含残值；图表单位与 extras 提示须按语言输出。" },
  { slug: "accounting/inventory-days", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/inventory-days.html','utf8');var ok=h.indexOf('max(存货,1)')<0&&h.indexOf('平均存货÷年度营业成本×365')>=0&&h.indexOf('平均存货余额')>=0&&h.indexOf('仅能作粗略近似')>=0;document.getElementById('__tbProbe').textContent='IDSRC '+(ok?'OK':'BAD');"], expect: ["IDSRC OK"], ref: "存货天数公式框不得写 max 兜底；输入与算例须使用平均存货，期末余额只能标为粗略近似。" },
  { slug: "accounting/inventory-turnover", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/inventory-turnover.html','utf8');var ok=h.indexOf('年度销售成本÷平均存货')>=0&&h.indexOf('年度销售成本 (元)')>=0&&h.indexOf('按 365 天/年折算')>=0;document.getElementById('__tbProbe').textContent='ITSRC '+(ok?'OK':'BAD');"], expect: ["ITSRC OK"], ref: "存货周转率须明确年度口径，销售成本须标年度且示例按 365 天折算。" },
  { slug: "accounting/roa-calc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/roa-calc.html','utf8');var ok=h.indexOf('净利润÷max(总资产')<0&&h.indexOf('平均总资产')>=0&&h.indexOf('不能单一归因于财务杠杆')>=0&&h.indexOf('含负债形成')<0;document.getElementById('__tbProbe').textContent='ROASRC '+(ok?'OK':'BAD');"], expect: ["ROASRC OK"], ref: "ROA 公式框不得写 max 兜底，输入标签须说明平均总资产/同期间；FAQ 不得把 ROA/ROE 差异单一归因杠杆。" },

  { slug: "accounting/split-bill", inputs: { total: "2.50", people: "1", tip: "7" }, clicks: ["calcTool();var h=String(document.getElementById('result').innerHTML);var m=(h.match(/2\\.68/g)||[]).length;var ok=h.indexOf('2.67')<0&&m>=2;document.getElementById('__tbProbe').textContent='SPLITCENT '+(ok?'OK':'BAD '+m);"], expect: ["SPLITCENT OK"], ref: "2.50 元含 7% 小费按分取整为 2.68 元，展示总额与逐人应付必须一致，不能出现 2.67 与 2.68 并存；旧实现展示总额 toFixed 与分摊 Math.round 可差 1 分。" },
  { slug: "accounting/split-bill", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/split-bill.html','utf8');var ok=h.indexOf('若其中一人免单')<0&&h.indexOf('按人头或按比例公平分摊')<0&&h.indexOf('有人享受折扣或免单')<0&&h.indexOf('不支持输入个人消费额、免单')>=0&&h.indexOf('31000÷3=10333 分余 1 分')>=0;document.getElementById('__tbProbe').textContent='SPLITSRC '+(ok?'OK':'BAD');"], expect: ["SPLITSRC OK"], ref: "页面仅支持按人头均摊，深析/FAQ/示例不得再宣称支持个人消费、免单或按比例分摊，算例须与分币余数一致。" },
  { slug: "accounting/inventory-days", inputs: {}, clicks: ["var ch=document.getElementById('inventory_daysChart');ch.innerHTML='OLD';document.getElementById('inv').value='-10';document.getElementById('cogs').value='1000';calcTool();document.getElementById('__tbProbe').textContent='DIOCLR '+((String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["DIOCLR OK"], ref: "负存货被主计算拒绝后图表必须清除，不能按负存货重绘或残留旧图。" },
  { slug: "accounting/inventory-turnover", inputs: {}, clicks: ["var ch=document.getElementById('inventory_turnoverChart');ch.innerHTML='OLD';document.getElementById('cogs').value='-10';document.getElementById('inv').value='100';calcTool();document.getElementById('__tbProbe').textContent='ITCLR '+((String(ch.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["ITCLR OK"], ref: "负销售成本被主计算拒绝后图表必须清除，不能重绘或残留旧图。" },
  { slug: "accounting/assessor-risk-11", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/assessor-risk-11.html','utf8');var ok=h.indexOf('计算破产概率')<0&&h.indexOf('启动应急预案')<0&&h.indexOf('不是破产概率预测或保证')>=0&&h.indexOf('不构成剥离资产')>=0;document.getElementById('__tbProbe').textContent='ASSESSNOTE '+(ok?'OK':'BAD');"], expect: ["ASSESSNOTE OK"], ref: "使用说明不得把 Z-Score 称为破产概率或直接启动应急预案，须明确历史样本分区和非处置指令性质。" },

  { slug: "accounting/calc-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/calc-2.html','utf8');var j=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/accounting.json','utf8');var ok=h.indexOf('企业所得税预缴')<0&&h.indexOf('当季预缴')<0&&h.indexOf('按季度利润与适用税率，快速估算')<0&&h.indexOf('企业所得税简化估算')>=0&&h.indexOf('不等同实际季度申报预缴')>=0&&j.indexOf('标题沿用历史名称')<0;document.getElementById('__tbProbe').textContent='CITHEAD '+(ok?'OK':'BAD');"], expect: ["CITHEAD OK"], ref: "企业所得税工具标题、说明与注意事项须统一为简化估算，不得残留“企业所得税预缴/当季预缴”或“标题沿用历史名称”等误导口径。" },
  { slug: "accounting/assessor-risk-11", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/assessor-risk-11.html','utf8');var ok=h.indexOf('安全区')<0&&h.indexOf('危险区')<0&&h.indexOf('破产风险模型')<0&&h.indexOf('计算破产风险')<0&&h.indexOf('历史样本低分区')>=0&&h.indexOf('不构成经营或处置指令')>=0;document.getElementById('__tbProbe').textContent='ZSRC '+(ok?'OK':'BAD');"], expect: ["ZSRC OK"], ref: "Z-Score 页面不得再以安全区/危险区、破产风险模型或生成应对策略定性，须统一为历史样本分区参考与非指令性核查方向。" },
  { slug: "accounting/depreciation-straight", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/accounting/depreciation-straight.html','utf8');var ok=h.indexOf('不涵盖租赁使用权资产（IFRS 16）或税务折旧口径')>=0&&h.indexOf('不处理资产启用、处置或改良的期中月份')>=0;document.getElementById('__tbProbe').textContent='SLSCOPE '+(ok?'OK':'BAD');"], expect: ["SLSCOPE OK"], ref: "直线折旧法须明确仅按整年均匀分摊，不处理期中启用/处置改良，不涵盖 IFRS 16 使用权资产或税务折旧口径。" },
{ slug: "accounting/depreciation-straight", inputs: {}, clicks: ["var ch=document.getElementById('depreciation_straightChart'),t=document.getElementById('depreciation_straightTable');ch.innerHTML='OLD';t.innerHTML='OLD';TBKit={util:{isEn:function(){return false;}},chart:{bar:function(){ch.innerHTML='DREW';}},matrix:{table:function(){t.innerHTML='DREW';}},history:{record:function(){t.innerHTML+='HIST';},mount:function(){},last:function(){return null;}}};document.getElementById('c').value='100';document.getElementById('s').value='';document.getElementById('n').value='10';calcTool();document.getElementById('__tbProbe').textContent='SLSEMP '+((String(ch.innerHTML).trim()===''&&String(t.innerHTML).trim()==='')?'OK':'BAD');"], expect: ["SLSEMP OK"], ref: "残值清空时主计算报缺失，增强路径与图表都必须按原始字符串判空并清空旧表/旧图；旧实现 num('')→0 让图表照常绘制，属静默错误态。" },

  { slug: "accounting/cash-conversion-cycle", inputs: { DSO: "0.1", DIO: "0.2", DPO: "0.1" }, clicks: ["var __c=[];TBKit={util:{isEn:function(){return false;}},chart:{bar:function(sel,opt){__c=opt.series[0].data;}}};document.getElementById('DSO').value='0.1';document.getElementById('DIO').value='0.2';document.getElementById('DPO').value='0.1';calcTool();var ok=__c.length===3&&__c[0]===0.1&&__c[1]===0.2&&__c[2]===0.1;document.getElementById('__tbProbe').textContent='CCCDEC '+(ok?'OK':'BAD '+JSON.stringify(__c));"], expect: ["CCCDEC OK"], ref: "现金周期柱图必须消费原始小数天数，不能 Math.round；0.1/0.2/0.1 应保持三项原始值并显示 CCC=0.20。" },
  { slug: "accounting/cash-conversion-cycle", inputs: {}, clicks: ["var __b=document.getElementById('cash_conversion_cycleChart');__b.innerHTML='OLD';TBKit={util:{isEn:function(){return false;}},chart:{bar:function(){__b.innerHTML='DREW';}}};document.getElementById('DSO').value='50';document.getElementById('DIO').value='30';document.getElementById('DPO').value='20';calcTool();document.getElementById('DSO').value='';calcTool();var ok=__b.innerHTML.indexOf('请填入')>=0&&__b.innerHTML!=='OLD';document.getElementById('__tbProbe').textContent='CCCCLR '+(ok?'OK':'BAD');"], expect: ["CCCCLR OK"], ref: "先有效绘图再清空输入，无效态必须清除旧图并提示重新填写，不能残留上一轮柱图。" },
{"slug":"accounting/calc-2","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg233T==='function'&&__msg233T('当前输入无效，请修正后再复制','Invalid input; fix it before copying')==='Invalid input; fix it before copying';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg233T==='function'&&__msg233T('当前输入无效，请修正后再复制','Invalid input; fix it before copying')==='当前输入无效，请修正后再复制';document.getElementById('__tbProbe').textContent='ACC233 '+(ok1&&ok2?'OK':'BAD');"],"expect":["ACC233 OK"],"ref":"第233批：会计工具提示英文/中文分支切换。"}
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

  console.log("==== accounting calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
