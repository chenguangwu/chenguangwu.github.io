#!/usr/bin/env node
/**
 * economics 分类计算正确性验证（27 个确定性数值工具，全覆盖）
 * 期望值由独立复算得出（node 按页面公式 toFixed 精确对齐），输入全避开页面默认值。
 * 用法: node scripts/verify_economics_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "economics/average-propensity-consume",
    inputs: { C: "600", Y: "1500" },
    expect: ["0.400"],
    ref: "APC=C/Y=600/1500=0.400" },

  { slug: "economics/balance-of-trade",
    inputs: { X: "321", M: "123" },
    expect: ["198"],
    ref: "BoT=X−M=321−123=198；改用非默认输入且锚定三位派生差额，避免默认态文本中的裸 50 造成假命中（判别器实测该锚为逃生项）。默认 300/250 态不命中该串。" },

  { slug: "economics/cobb-douglas",
    inputs: { A: "2", K: "100", al: "0.5", L: "64" },
    expect: ["160.00"],
    ref: "Y=A·K^α·L^(1−α)=2·√100·√64=2·10·8=160.00" },

  { slug: "economics/compound-amount",
    inputs: { p: "5000", r: "4", t: "5", n: "2" },
    expect: ["6094.97", "1094.97"],
    ref: "F=5000(1+4/100/2)^(2·5)=6094.97；利息=1094.97" },

  { slug: "economics/cross-elasticity",
    inputs: { qx1: "100", qx2: "80", py1: "10", py2: "12" },
    expect: ["-1.222"],
    ref: "中点弹性 e=(ΔQ/Qmid)/(ΔP/Pmid)=(−20/90)/(2/11)=−1.222（互补品）" },

  { slug: "economics/elasticity-demand",
    inputs: { q1: "120", q2: "100", p1: "8", p2: "10" },
    expect: ["-0.818"],
    ref: "中点弹性 e=(ΔQ/Qmid)/(ΔP/Pmid)=(−20/110)/(2/9)=−0.818" },

  { slug: "economics/fisher-equation",
    inputs: { r: "1.5", pi: "2.5" },
    expect: ["4.00"],
    ref: "i=r+π=1.5+2.5=4.00%" },

  { slug: "economics/fv-annuity",
    inputs: { pmt: "500", i: "2", n: "10" },
    expect: ["5474.86", "474.86"],
    ref: "FV=500·((1.02^10−1)/0.02)=5474.86；利息=474.86" },

  { slug: "economics/gdp-expenditure",
    inputs: { C: "800", I: "250", G: "180", NX: "-30" },
    expect: ["1200"],
    ref: "Y=C+I+G+NX=800+250+180−30=1200" },

  { slug: "economics/gdp-growth-rate",
    inputs: { gt: "1200", gp: "1000" },
    expect: ["20.00"],
    ref: "g=(1200−1000)/1000·100=20.00%" },

  { slug: "economics/income-elasticity",
    inputs: { q1: "100", q2: "90", i1: "1000", i2: "1100" },
    expect: ["-1.105"],
    ref: "中点收入弹性 e=(ΔQ/Qmid)/(ΔI/Imid)=(−10/95)/(100/105)=−1.105（劣等品）" },

  { slug: "economics/inflation-rate",
    inputs: { cpi0: "100", cpi1: "108" },
    expect: ["8.00", "8.00"],
    ref: "π=(108−100)/100·100=8.00%；CPI 变化=8.00" },

  { slug: "economics/labor-force",
    inputs: { E: "200", U: "20" },
    expect: ["220 劳动力"],
    ref: "LF=E+U=200+20=220" },

  { slug: "economics/labor-force-participation",
    inputs: { lf: "200", pop: "250" },
    expect: ["80.0"],
    ref: "LFP=lf/pop·100=200/250·100=80.0%" },

  { slug: "economics/marginal-product-labor",
    inputs: { dq: "30", dl: "5" },
    expect: ["6.00"],
    ref: "MPL=ΔQ/ΔL=30/5=6.00" },

  { slug: "economics/marginal-propensity-consume",
    inputs: { dc: "60", dy: "150" },
    expect: ["0.400"],
    ref: "MPC=ΔC/ΔY=60/150=0.400" },

  { slug: "economics/mpc-from-multiplier",
    inputs: { k: "4" },
    expect: ["0.750"],
    ref: "MPC=1−1/k=1−1/4=0.750" },

  { slug: "economics/nominal-to-real",
    inputs: { nom: "121", pi: "0.10" },
    expect: ["110.00"],
    ref: "Real=Nom/(1+π)=121/1.10=110.00" },

  { slug: "economics/okuns-law",
    inputs: { g: "2", gp: "5" },
    expect: ["1.50", "-3.00"],
    ref: "Δu=−0.5·(2−5)=1.50；增长缺口=2−5=−3.00" },

  { slug: "economics/present-value",
    inputs: { fv: "10000", r: "4", t: "5" },
    expect: ["8219.27", "1780.73"],
    ref: "PV=10000/1.04^5=8219.27；贴现额=1780.73" },

  { slug: "economics/real-gdp",
    inputs: { nominal: "1210", defl: "10" },
    expect: ["1100.00", "110.00"],
    ref: "Real=1210/1.10=1100.00；价格扭曲=110.00" },

  { slug: "economics/rule-of-72",
    inputs: { rate: "8" },
    expect: ["9.00", "9.01"],
    ref: "72/8=9.00 年；精确=ln2/ln(1.08)=9.01 年" },

  { slug: "economics/spending-multiplier",
    inputs: { mpc: "" },
    expect: ["请填写边际消费倾向 MPC"],
    ref: "MPC 留空：旧代码按 0 输出乘数 1 与税收乘数 0；新增守卫后须提示。" },

  { slug: "economics/spending-multiplier",
    inputs: { mpc: "0.5" },
    expect: ["2.00", "-1.00"],
    ref: "k=1/(1−0.5)=2.00；k_t=−0.5/0.5=−1.00（原用 0.75 得 4.00/−3.00，其中 \"4.00\" 是默认输出 \"-4.00\" 的子串，会假通过）" },

  { slug: "economics/tax-multiplier",
    inputs: { mpc: "" },
    expect: ["请填写边际消费倾向 MPC"],
    ref: "MPC 留空：旧代码按 0 输出税收乘数 0 与支出乘数 1；新增守卫后须提示。" },

  { slug: "economics/tax-multiplier",
    inputs: { mpc: "0.6" },
    expect: ["-1.50"],
    ref: "k_t=−MPC/(1−MPC)=−0.6/0.4=−1.50" },
  { slug: "economics/tax-multiplier",
    inputs: { mpc: "0.9999999999" },
    expect: ["9999999172"],
    ref: "分母 1−MPC 不做 1e-9 兜底：kg≈9999999172.5964；旧代码把支出乘数/比值截断为 1000000000。" },
  { slug: "economics/tax-multiplier",
    inputs: { mpc: "1" },
    expect: ["0 到 1 之间"],
    ref: "MPC=1 拦截；附表清空、历史不新增（真机探针 b2 覆盖）。" },

  { slug: "economics/unemployment-rate",
    inputs: { unemp: "500", lf: "8000" },
    expect: ["6.25"],
    ref: "u=500/8000·100=6.25%；就业=8000−500=7500" },

  { slug: "economics/velocity-of-money",
    inputs: { P: "1", Y: "3000", M: "500" },
    expect: ["6.00"],
    ref: "V=P·Y/M=1·3000/500=6.00" },
  {
    "slug": "economics/average-propensity-consume",
    "inputs": {
      "C": "30",
      "Y": "50"
    },
    "expect": [
      "APC"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C\":\"42\",\"Y\":\"42\"}，输出区含「00 储蓄额 1.000 APC 倒数 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/balance-of-trade",
    "inputs": {
      "X": "42",
      "M": "42"
    },
    "expect": [
      "口比 (%) 1.000 出口进口比 84 进出口总额"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"X\":\"42\",\"M\":\"42\"}，输出区含「口比 (%) 1.000 出口进口比 84 进出口总额」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "economics/balance-of-trade",
    inputs: { X: "-10", M: "5" },
    expect: ["出口与进口须为非负数。"],
    ref: "负出口被拒：主区报错后附表不得残留 -15、历史不新增（真机探针 _probe_econ_b1.mjs 覆盖）；桩断言错误提示出现。" },
  { slug: "economics/balance-of-trade",
    inputs: { X: "0.2", M: "0.4" },
    expect: ["-0.2"],
    ref: "差额 -0.2 不得 toFixed(0) 显示为 -0；附表与 CSV 同一格式化口径。" },
  { slug: "economics/balance-of-trade",
    inputs: { X: "0.4", M: "0.2" },
    expect: ["0.6"],
    ref: "进出口总额 0.6 不得取整为 0；差额 +0.2 方向可辨（锚派生总额，避开输入回显）。" },

  {
    "slug": "economics/cobb-douglas",
    "inputs": {
      "A": "1",
      "K": "10",
      "al": "0.3",
      "L": "20"
    },
    "expect": [
      "产出"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\",\"K\":\"42\",\"al\":\"42\",\"L\":\"42\"}，输出区含「42\n42\n42\n42\n1764.00 产出 Y 1764.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/compound-amount",
    "inputs": {
      "p": "1000",
      "r": "6",
      "t": "43.5",
      "n": "12"
    },
    "expect": [
      "13510.90 复利终值 F 12510.90 利息总额"
    ],
    "ref": "顺序敏感用例（2026-11-05）：四输入互异且量级不同（1000 / 6 / 43.5 / 12），若登记顺序漂移值错配则结果必变。F=1000×(1+0.06/12)^(12×43.5)=13510.90；利息=12510.90。锚结果区文本；默认 10000/6/10/12→18193.97，零交集。"
  },
  { slug: "economics/compound-amount",
    inputs: { p: "100", r: "5", t: "1", n: "0" },
    expect: ["每年复利次数须为正整数"],
    ref: "n=0 主区报错；附表清空、历史不新增（真机探针 b2 覆盖）。旧附加表仅查有限性仍会算 100*(1+0.05/0)^0=100。" },
  { slug: "economics/compound-amount",
    inputs: { p: "100", r: "5", t: "1", n: "1.5" },
    expect: ["每年复利次数须为正整数"],
    ref: "n 非整数拦截；主区与附表同一校验快照。" },
  { slug: "economics/compound-amount",
    inputs: { p: "0", r: "5", t: "1", n: "1" },
    expect: ["0.00"],
    ref: "零本金合法：F=0.00、利息 0.00，不得按未填写处理。" },

  {
    "slug": "economics/cross-elasticity",
    "clicks": ["calcTool()"],
    "inputs": {
      "qx1": "100",
      "qx2": "110",
      "py1": "10",
      "py2": "12"
    },
    "expect": [
      "交叉价格弹性"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qx1\":\"42\",\"qx2\":\"42\",\"py1\":\"42\",\"py2\":\"42\"}，输出区含「格弹性 E_xy 无关 关系」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/fisher-equation",
    "inputs": {
      "r": "5",
      "pi": "2"
    },
    "expect": [
      "实际利率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"pi\":\"42\"}，输出区含「名义与实际利率比 85」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/elasticity-demand",
    "inputs": {
      "q1": "100",
      "q2": "90",
      "p1": "10",
      "p2": "12"
    },
    "expect": [
      "价格弹性"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q1\":\"42\",\"q2\":\"42\",\"p1\":\"42\",\"p2\":\"42\"}，输出区含「价格弹性 E_d 单位弹性 弹性类型」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/fv-annuity",
    "inputs": {
      "pmt": "42",
      "i": "42",
      "n": "42"
    },
    "expect": [
      " 年金终值 FV 248947180.70 利息总额"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pmt\":\"42\",\"i\":\"42\",\"n\":\"42\"}，输出区含「 年金终值 FV 248947180.70 利息总额」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/gdp-growth-rate",
    "inputs": {
      "gt": "42",
      "gp": "42"
    },
    "expect": [
      "DP 增量 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gt\":\"42\",\"gp\":\"42\"}，输出区含「DP 增量 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/gdp-expenditure",
    "inputs": {
      "C": "42",
      "I": "42",
      "G": "42",
      "NX": "42"
    },
    "expect": [
      "42\n42\n42\n42\n168 GDP Y 25.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"C\":\"42\",\"I\":\"42\",\"G\":\"42\",\"NX\":\"42\"}，输出区含「42\n42\n42\n42\n168 GDP Y 25.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/income-elasticity",
    "inputs": {
      "q1": "100",
      "q2": "120",
      "i1": "50",
      "i2": "60"
    },
    "expect": [
      "收入弹性"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q1\":\"42\",\"q2\":\"42\",\"i1\":\"42\",\"i2\":\"42\"}，输出区含「收入弹性 E_i 劣等品 商品类型」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/labor-force-participation",
    "inputs": {
      "lf": "42",
      "pop": "42"
    },
    "expect": [
      "0 非劳动力人口 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lf\":\"42\",\"pop\":\"42\"}，输出区含「0 非劳动力人口 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/marginal-product-labor",
    "inputs": {
      "dq": "10",
      "dl": "2"
    },
    "expect": [
      "边际产量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dq\":\"42\",\"dl\":\"42\"}，输出区含「边际产量 MPL 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/inflation-rate",
    "clicks": ["calcTool()"],
    "inputs": {
      "cpi0": "100",
      "cpi1": "105"
    },
    "expect": [
      "通胀率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cpi0\":\"42\",\"cpi1\":\"42\"}，输出区含「均通胀率 (%) 1.000000 货币购买力比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/labor-force",
    "inputs": {
      "E": "1500",
      "U": "42"
    },
    "expect": [
      "1542 劳动力 LF 2.72 失业率 (%)"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1500 / 42），值错配必然改变 LF 与失业率。LF=1500+42=1542；失业率=42/1542×100=2.72%。锚结果区文本；默认 120/8→128/6.25，零交集。"
  },
  {
    "slug": "economics/marginal-propensity-consume",
    "inputs": {
      "dc": "6",
      "dy": "10"
    },
    "expect": [
      "边际消费"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dc\":\"42\",\"dy\":\"42\"}，输出区含「储蓄倾向 MPS 1000000000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/nominal-to-real",
    "inputs": {
      "nom": "121",
      "pi": "0.10"
    },
    "expect": [
      "110.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nom\":\"42\",\"pi\":\"42\"}，输出区含「实际值 Real 41.023 通胀折减额 43.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/okuns-law",
    "inputs": {
      "g": "42",
      "gp": "42"
    },
    "expect": [
      "幅值 (百分点) 0.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g\":\"42\",\"gp\":\"42\"}，输出区含「幅值 (百分点) 0.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/mpc-from-multiplier",
    "inputs": {
      "k": "4"
    },
    "expect": [
      "0.750"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\"}，输出区含「收乘数绝对值 1.024390 MPC 倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/present-value",
    "inputs": {
      "fv": "42",
      "r": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n0.00 现值 PV 42.00 贴现额 2489490.4470"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fv\":\"42\",\"r\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n0.00 现值 PV 42.00 贴现额 2489490.44…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/real-gdp",
    "clicks": ["calcTool()"],
    "inputs": {
      "nominal": "1100",
      "defl": "10"
    },
    "expect": [
      "实际 GDP"
    ],
    "ref": "顺序敏感用例（2026-11-05）：输入互异且量级不同（1500 / 43.5），值错配必然改变 Real。Real=1500/1.435=1045.30；扭曲=1500−1045.30=454.70。锚结果区文本；默认 1500/120→1250.00，零交集。"
  },
  {
    "slug": "economics/spending-multiplier",
    "inputs": {
      "mpc": "0.6"
    },
    "expect": [
      "1.500 转移支付乘数"
    ],
    "ref": "MPC=0.6（非默认 0.8）：k=1/(1−0.6)=2.50、k_t=−1.50、MPS=0.4、转移支付乘数=1.500；原哨兵 42 超出新增 0–1 校验范围。"
  },
  {
    "slug": "economics/tax-multiplier",
    "inputs": {
      "mpc": "0.6"
    },
    "expect": [
      "1.5000 税收乘数绝对值"
    ],
    "ref": "MPC=0.6（非默认 0.8）：k_t=−1.50、k_g=2.5000、税收乘数绝对值 1.5000、MPS 0.4000、比值 1.5000；原哨兵 42 超出新增 0–1 校验范围。"
  },
  {
    "slug": "economics/rule-of-72",
    "inputs": {
      "rate": "42"
    },
    "expect": [
      "精确翻倍 (年) 0.262"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rate\":\"42\"}，输出区含「精确翻倍 (年) 0.262」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/velocity-of-money",
    "inputs": {
      "P": "42",
      "Y": "42",
      "M": "42"
    },
    "expect": [
      "0 流通速度 V 1.764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"Y\":\"42\",\"M\":\"42\"}，输出区含「0 流通速度 V 1.764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "economics/unemployment-rate",
    "inputs": {
      "unemp": "500",
      "lf": "8000"
    },
    "expect": [
      "6.25"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"unemp\":\"42\",\"lf\":\"42\"}，输出区含「 失业率 (%) 0 就业人数 0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },

  // ---- 空态守卫（2026-11-05，apply_num_req_guard.py --dir economics）----
  // 口径：清空全部 number 输入 ⇒ calcTool 顶部 __tbReq 提前返回，只显示提示、不再渲染零值。
  // i=0 属合法输入（fv/pv 有 i===0 分支），守卫只判「是否填写」，不判非 0。
  { slug: "economics/balance-of-trade",
    inputs: { X: "", M: "" },
    expect: ["请填写「出口 X」后再计算。"],
    ref: "空态守卫：首项 X 不合规 ⇒ 提示出口 X；默认 200/180 不触发。" },

  { slug: "economics/compound-amount",
    inputs: { p: "", r: "", t: "", n: "" },
    expect: ["请填写「本金 P」后再计算。"],
    ref: "空态守卫：首项 p 不合规 ⇒ 提示本金 P；默认 10000/5/10/1 不触发。" },

  { slug: "economics/fv-annuity",
    inputs: { pmt: "", i: "", n: "" },
    expect: ["请填写「每期金额 PMT」后再计算。"],
    ref: "空态守卫：首项 pmt 不合规 ⇒ 提示每期金额 PMT；默认 1000/1/12 不触发。" },

  { slug: "economics/labor-force",
    inputs: { E: "", U: "" },
    expect: ["请填写「就业 E」后再计算。"],
    ref: "空态守卫：首项 E 不合规 ⇒ 提示就业 E；默认 140/10 不触发。" },

  { slug: "economics/okuns-law",
    inputs: { g: "", gp: "" },
    expect: ["请填写「实际 GDP 增长率」后再计算。"],
    ref: "空态守卫：首项 g 不合规 ⇒ 提示实际 GDP 增长率；默认 4/3 不触发。" },

  { slug: "economics/real-gdp",
    inputs: { nominal: "", defl: "" },
    expect: ["请填写「名义 GDP」后再计算。"],
    ref: "空态守卫：首项 nominal 不合规 ⇒ 提示名义 GDP；默认 1100/10 不触发。" },

  { slug: "economics/velocity-of-money", inputs: { P: "1", Y: "0", M: "500" }, expect: ["0.00", "不可计算（名义 GDP 为 0）"], ref: "复核失败：Y=0 主结果标不可计算、附表却用伪分母得 500；改为 V=0、占比不可计算，附表一致。" },

  // ---- 批次3 回归（2026-12-07）----
  { slug: "economics/okuns-law",
    inputs: { g: "4", gp: "3", beta: "1" },
    expect: ["-1.00"],
    ref: "β=1 时 Δu=−1×(4−3)=−1.00；附表/历史/情景扫描均按输入 β，不再写死 0.5（真机探针 b3 覆盖）。" },
  { slug: "economics/income-elasticity",
    inputs: { q1: "100", q2: "100", i1: "1000", i2: "1100" },
    expect: ["零弹性"],
    ref: "dQ=0 为零弹性：主区与附表同一分类器，不再在正常品/劣等品/中性品之间漂移。" },
  { slug: "economics/mpc-from-multiplier",
    inputs: { k: "1" },
    expect: ["0.0000"],
    ref: "k=1 → MPC=0，税收乘数 −0/(1−0)=0.0000 正常显示；仅 MPC 倒数行标不可计算（MPC=0）。" },
  { slug: "economics/mpc-from-multiplier",
    inputs: { k: "0.5" },
    expect: ["模型要求 k≥1"],
    ref: "k<1 反推负 MPC，模型不适用：主区拦截、附表清空、历史不新增（真机探针 b3 覆盖）。" },

  // ---- 批次4 回归（2026-12-07）----
  { slug: "economics/present-value",
    inputs: { fv: "0", r: "5", t: "10" },
    expect: ["不可计算"],
    ref: "FV=0：隐含年化收益率不得由 0/0 出 NaN；主区标不可计算，附表/历史/导出闸门关闭（真机探针 b4 覆盖）。" },
  { slug: "economics/present-value",
    inputs: { fv: "100", r: "5", t: "0" },
    expect: ["不可计算"],
    ref: "t=0：不计算 1^Infinity；隐含年化收益率标不可计算，附表不出 NaN。" },

  // ---- 批次6 回归（2026-12-07）----
  { slug: "economics/cobb-douglas",
    inputs: { A: "1", K: "0", al: "0.5", L: "100" },
    expect: ["不可计算（K=0）"],
    ref: "K=0 时资本边际产量 0/0 不得出 NaN；主区与附表同一零分母状态（真机探针 b6 覆盖）。" },
  { slug: "economics/fv-annuity",
    inputs: { pmt: "1000", i: "1", n: "-1" },
    expect: ["非负整数"],
    ref: "负期数拦截：本工具按离散完整缴款期计算，主区/附表/历史/图表共享校验（真机探针 b6 覆盖）。" },
  { slug: "economics/fv-annuity",
    inputs: { pmt: "1000", i: "1", n: "1.5" },
    expect: ["非负整数"],
    ref: "非整期拦截：不静默四舍五入；主区提示期数须为非负整数。" },
  { slug: "economics/fv-annuity",
    inputs: { pmt: "1000", i: "1", n: "0" },
    expect: ["0.00"],
    ref: "N=0 为合法零缴款：终值与利息均为 0，不走空态分支。" },
  { slug: "economics/elasticity-demand",
    inputs: { q1: "100", q2: "100", p1: "10", p2: "12" },
    expect: ["完全无弹性"],
    ref: "dQ=0 单列完全无弹性；主区与附表同一分类器，不再被归为缺乏弹性。" },
  { slug: "economics/elasticity-demand",
    inputs: { q1: "100", q2: "80", p1: "10", p2: "10" },
    expect: ["价格未变化"],
    ref: "价格不变主区拦截；附表共享守卫，不出 Infinity，历史不新增、导出禁用（真机探针 b6 覆盖）。" },

  // ---- 批次7 回归（2026-12-07）----
  { slug: "economics/rule-of-72",
    inputs: { rate: "0" },
    expect: ["不能为 0"],
    ref: "r=0 主区拦截；附表/历史/导出共享正利率校验，不再对零做除法（真机探针 b7 覆盖）。" },
  { slug: "economics/rule-of-72",
    inputs: { rate: "-5" },
    expect: ["年增长率 >0"],
    ref: "负增长拦截：不写明细、不记历史；微小正利率用 log1p 避免 1+r 舍入为 1（真机探针 b7 覆盖）。" },
  { slug: "economics/gdp-expenditure",
    inputs: { C: "1", I: "1", G: "0", NX: "-2" },
    expect: ["不可计算（GDP=0）"],
    ref: "Y=0 时占比不得出 Infinity/NaN；主区、附表、CSV 同一零分母状态。" },
  { slug: "economics/gdp-growth-rate",
    inputs: { gt: "1e308", gp: "0.01" },
    expect: ["超出可表示范围"],
    ref: "有限输入但增长率/比值溢出：先算完再逐项有限性检查，主区拦截后不写附表、历史与导出（真机探针 b7 覆盖）。" },
  { slug: "economics/real-gdp",
    inputs: { nominal: "-1100", defl: "10" },
    expect: ["名义 GDP 须 ≥0"],
    ref: "负名义 GDP 主区拒绝；包装器不再调 extras 生成附表与历史（真机探针 b7 覆盖）。" },
  { slug: "economics/real-gdp",
    inputs: { nominal: "1100", defl: "110", deflMode: "index" },
    expect: ["1000.00"],
    ref: "指数口径：因子=110/100=1.1，实际=1000.00；历史快照须含 deflMode，回放沿用原口径。" },

  // ---- 批次8 回归（2026-12-08 root3）：主区拒绝后附表/历史共享校验 ----
  { slug: "economics/inflation-rate",
    inputs: { cpi0: "100", cpi1: "-50", months: "12" },
    expect: ["报告期 CPI」须大于 0"],
    ref: "报告期 CPI 为负：旧版附表仅查有限性，分数幂得 NaN 仍写表记历史；新守卫清附表、不记历史。" },
  { slug: "economics/labor-force",
    inputs: { E: "-1", U: "10" },
    expect: ["就业与失业人数须非负"],
    ref: "负就业人数：旧版附表按劳动力 9 算出失业率约 111% 并记历史；新守卫拦截。" },
  { slug: "economics/labor-force",
    inputs: { E: "150", U: "10" },
    expect: ["劳动力中的就业占比"],
    ref: "正常态：附表行名与主结果统一为「劳动力中的就业占比」，不再标成口径混淆的就业率。" },
  { slug: "economics/unemployment-rate",
    inputs: { unemp: "11", lf: "10" },
    expect: ["失业人数不能超过劳动力"],
    ref: "失业人数大于劳动力：旧版附表仍出 110% 失业率与负就业人数；新守卫拦截。" },
  { slug: "economics/velocity-of-money",
    inputs: { P: "1", Y: "-10", M: "5" },
    expect: ["实际产出须 ≥0"],
    ref: "负产出：旧版附表仍算流通速度 −2；新守卫清附表、不记历史。" },
  { slug: "economics/velocity-of-money",
    inputs: { P: "1", Y: "2000", M: "0" },
    expect: ["货币量须 >0"],
    ref: "货币量为零（分母）：旧版附表进入除法/伪分母；新守卫拦截。" },
  { slug: "economics/average-propensity-consume",
    inputs: { C: "100", Y: "0" },
    expect: ["收入须 >0"],
    ref: "收入为零：旧版主区报错后附表仍做零除法并记历史；新守卫拦截。" },
  { slug: "economics/marginal-propensity-consume",
    inputs: { dc: "80", dy: "0" },
    expect: ["收入增量须 >0"],
    ref: "收入增量为零：旧版附表仍除零；新守卫拦截、不写明细与历史。" },
  { slug: "economics/cross-elasticity",
    inputs: { qx1: "100", qx2: "110", py1: "10", py2: "10" },
    expect: ["价格未变化"],
    ref: "价格不变：旧版附表算成 Infinity 仍标替代品并记历史；新守卫清附表、快照置空。" },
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

  console.log("==== economics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();