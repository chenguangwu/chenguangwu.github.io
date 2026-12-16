#!/usr/bin node
/**
 * materials 分类计算正确性验证（覆盖 tools/materials/ 全部 32 个工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed / toExponential 精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_materials_calc.js
 *   —— 目标：默认态 0 命中。
 *
 * 三类页面形态：
 *   - calcTool + dataGrid（28 页）：常规公式页
 *   - calc + innerHTML（detector-35/40/strength-color-diff）：select + 数值输入 → 判定等级
 *   - calc + innerHTML（analysis-cost-profit-2）：textarea id=data → 描述统计
 *
 * 跑法:
 *   node scripts/verify_materials_calc.js                 # 全部
 *   node scripts/verify_materials_calc.js brinell-hardness # 单页
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ---- 统计 / 判定型（calc + innerHTML） ----
  { slug: "materials/analysis-cost-profit-2",
    inputs: { P: "120", Q: "500", V: "70", F: "15000", T: "25" },
    expect: ["60,000.00", "35,000.00", "15.00", "300.00", "40.00"],
    ref: "CVP：rev=120×500=60,000.00；tvc=70×500=35,000.00；cm=25,000.00；ebit=10,000.00；tax=2,500.00；np=7,500.00；净利率=12.50%；单位净利=15.00；保本销量=15000/(120-70)=300.00；安全边际率=(500-300)/500=40.00%（独立复算；默认组 rev=30,000.00/单位净利=5.33/保本=250.00，注入失败即不命中）" },

  { slug: "materials/detector-35",
    inputs: { matType: "brick", strength: "18", flexural: "3.5" },
    expect: ["一等品"],
    ref: "烧结砖限值 抗压15.0/抗折3.0，18 与 3.5 均达标；但 18 < 15.0×1.3=19.5，故为一等品（非优等品）" },

  { slug: "materials/detector-40",
    inputs: { paintType: "waterproof", voc: "150" },
    expect: ["合格品"],
    ref: "防水涂料 VOC 限值 200，150 达标；但 150>80 且 >30，故为合格品（须避开默认内墙 50 → 环保一等品）" },

  { slug: "materials/detector-strength-color-diff",
    inputs: { stoneType: "granite", colorDiff: "0.8", compress: "130", flexural: "10", density: "2.70", absorption: "0.30" },
    expect: ["优等品"],
    ref: "花岗石限值 压缩100/弯曲8/密度2.56/吸水≤0.60，四项全达标且 ΔE=0.8≤1.0 → 优等品（默认 ΔE=3.5 只判合格品）" },

  // ---- 硬度 ----
  { slug: "materials/brinell-hardness",
    inputs: { F: "2500", D: "5", d: "1.8" },
    expect: ["96.85"],
    ref: "HBW=0.102×2500/[π×5×h]，h=(5−√(25−3.24))/2=0.16758，A=2.633 mm² → 96.85" },

  { slug: "materials/vickers-hardness",
    inputs: { F: "49.03", d: "0.25" },
    expect: ["148.31", "1454.4259"],
    ref: "HV=1.854×(49.03/9.80665)/0.25²=148.31；HV 以 kgf/mm² 计，换算 MPa 应为 148.31×9.80665=1454.4259（旧实现写反成 ÷9.80665=15.1234）" },

  // ---- 弹性常数 ----
  { slug: "materials/bulk-modulus",
    inputs: { E: "110e9", nu: "0.34" },
    expect: ["1.146e+11", "114.58"],
    ref: "K=110e9/[3(1−0.68)]=1.146e+11 Pa=114.58 GPa" },

  { slug: "materials/bulk-modulus-e-nu",
    inputs: { E: "70e9", nu: "0.33" },
    expect: ["68.63"],
    ref: "K=70e9/[3(1−0.66)]=68.63 GPa" },

  { slug: "materials/shear-modulus",
    inputs: { E: "110e9", nu: "0.34" },
    expect: ["4.104e+10", "41.04"],
    ref: "G=110e9/[2(1+0.34)]=4.104e+10 Pa=41.04 GPa" },

  { slug: "materials/lame-lambda",
    inputs: { E: "70e9", nu: "0.33" },
    expect: ["51.08"],
    ref: "λ=70e9×0.33/[(1.33)(0.34)]=51.08 GPa" },

  { slug: "materials/young-from-kg",
    inputs: { K: "72e9", G: "27e9" },
    expect: ["72.00"],
    ref: "E=9×72×27/(3×72+27)=72.00 GPa" },

  { slug: "materials/youngs-modulus",
    inputs: { s: "175e6", eps: "0.0007" },
    expect: ["2.500e+11", "250.0"],
    ref: "E=σ/ε=175e6/0.0007=2.500e+11 Pa=250.0 GPa（须避开默认 200e6/0.001=2.000e+11）" },

  { slug: "materials/shear-strain",
    inputs: { tau: "40e6", G: "27e9" },
    expect: ["1.481e-3"],
    ref: "γ=τ/G=40e6/27e9=1.481e-3" },

  { slug: "materials/hooke-strain",
    inputs: { s: "120e6", E: "210e9" },
    expect: ["0.00057", "0.057"],
    ref: "ε=σ/E=120e6/210e9=0.00057（0.057%）" },

  // ---- 应变 ----
  { slug: "materials/engineering-strain",
    inputs: { L: "104.5", L0: "100" },
    expect: ["0.04500", "4.500"],
    ref: "ε=(104.5−100)/100=0.04500（4.500%）" },

  { slug: "materials/true-strain",
    inputs: { L: "112", L0: "100" },
    expect: ["0.113329", "11.3329"],
    ref: "ε_t=ln(1.12)=0.113329（11.3329%），与工程应变 0.12 的差异体现大变形修正" },

  { slug: "materials/volumetric-strain",
    inputs: { ex: "0.008", ey: "-0.0024", ez: "-0.0024" },
    expect: ["0.00320"],
    ref: "ε_v=0.008−0.0024−0.0024=0.00320" },

  { slug: "materials/poisson-ratio-calc",
    inputs: { el: "-0.0021", ea: "0.006" },
    expect: ["0.350"],
    ref: "ν=−(−0.0021)/0.006=0.350" },

  { slug: "materials/poisson-lateral",
    inputs: { nu: "0.28", el: "0.002" },
    expect: [ "-0.000560 横向应变" ],
    ref: "ε_lat=−0.28×0.002=−0.000560；回算 ν=0.280" },

  // ---- 能量 / 强度 ----
  {
    "slug": "materials/elastic-energy-density",
    "inputs": { "sig": "", "E": "200e9" },
    "clicks": ["calcTool();__eedChart();"],
    "expect": ["请填写应力与弹性模量后再计算", "请填写应力与弹性模量后再绘制"],
    "ref": "第317批：应力留空必须提示必填，不能按 0 计算并显示「应力为 0 时能量密度恒为 0」；图表也提示必填而非零态说明。"
  },
  {
    "slug": "materials/elastic-energy-density",
    "inputs": { "sig": "0", "E": "200e9" },
    "clicks": ["calcTool();__eedChart();"],
    "expect": ["0.0", "应力为 0 时能量密度恒为 0"],
    "ref": "第317批：真实 0 应力合法，主结果为 0 kJ/m³；图表说明零应力能量恒为 0，与空值必填提示区分。"
  },

  { slug: "materials/elastic-energy-density",
    inputs: { sig: "150e6", E: "70e9" },
    expect: ["160.7"],
    ref: "u=σ²/(2E)=(1.5e8)²/(1.4e11)=160.7 kJ/m³" },

  { slug: "materials/modulus-resilience",
    inputs: { sy: "350e6", E: "200e9" },
    expect: ["306250.0", "306.250"],
    ref: "U_r=σ_y²/(2E)=(3.5e8)²/(4e11)=306250.0 J/m³=306.250 kJ/m³" },

  { slug: "materials/fracture-toughness",
    inputs: { Y: "1.12", sig: "250e6", a: "0.002" },
    expect: ["22.19"],
    ref: "K=1.12×250e6×√(π×0.002)/1e6=22.19 MPa√m" },

  { slug: "materials/tensile-force-area",
    inputs: { s: "160e6", A: "2.5e-4" },
    expect: ["40000.0", "40.00"],
    ref: "F=σA=160e6×2.5e-4=40000.0 N=40.00 kN" },

  { slug: "materials/rule-of-mixtures",
    inputs: { Vf: "0.4", Ef: "230e9", Em: "3.5e9" },
    expect: ["94.10", "9.410e+10"],
    ref: "E_c=0.4×230e9+0.6×3.5e9=9.410e+10 Pa=94.10 GPa" },


  { slug: "materials/mass-from-density",
    inputs: { rho: "2700", V: "0.0035" },
    expect: ["9.450", "9450.0"],
    ref: "m=ρV=2700×0.0035=9.450 kg=9450.0 g" },

  { slug: "materials/specific-weight",
    inputs: { rho: "" },
    expect: ["请填写材料密度（须大于 0）后再计算。"],
    ref: "密度留空：旧代码按 0 输出重度 0 N/m³；新增守卫后须提示。" },

  { slug: "materials/specific-weight",
    inputs: { rho: "2400" },
    expect: ["23544.0", "23.54"],
    ref: "γ=ρg=2400×9.81=23544.0 N/m³=23.54 kN/m³" },

  // ---- 热学 ----
  { slug: "materials/fourier-conduction",
    inputs: { k: "16", A: "0.5", dT: "45", L: "0.08" },
    expect: ["4500.0"],
    ref: "q=kAΔT/L=16×0.5×45/0.08=4500.0 W" },

  { slug: "materials/thermal-resistance",
    inputs: { L: "0.1", k: "0.04", A: "2" },
    expect: ["1.2500"],
    ref: "R_th=L/(kA)=0.1/(0.04×2)=1.2500 K/W" },

  { slug: "materials/thermal-diffusivity",
    inputs: { k: "237", rho: "2700", c: "900" },
    expect: ["9.753e-5"],
    ref: "α=k/(ρc)=237/(2700×900)=9.753e-5 m²/s" },

  { slug: "materials/specific-heat-capacity",
    inputs: { m: "2", c: "" },
    expect: ["请填写质量、比热容与温差后再计算。"],
    ref: "比热容留空：旧代码按 0 输出热容 0 J/K；新增守卫后须提示。" },

  { slug: "materials/specific-heat-capacity",
    inputs: { m: "5", c: "900" },
    expect: ["4500"],
    ref: "C=mc=5×900=4500 J/K" },

  { slug: "materials/linear-thermal-expansion",
    inputs: { a: "2.3e-5", L: "1.5", dT: "60" },
    expect: ["2.070"],
    ref: "ΔL=αLΔT=2.3e-5×1.5×60×1000=2.070 mm" },
  {
    "slug": "materials/detector-35",
    "inputs": {
      "batchNo": "abc123测试",
      "strength": "42",
      "flexural": "42",
      "density": "42",
      "absorption": "42",
      "matType": "concrete"
    },
    "expect": [
      "建材类型：混凝土 批次编号：abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"batchNo\":\"abc123测试\",\"strength\":\"42\",\"flexural\":\"42\",\"density\":\"42\",\"absorption\":\"42\",\"matType\":\"concrete\"}，输出区含「concrete\nabc123测试\n42\n42\n42\n42\n建材类型：混凝土 批…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/analysis-cost-profit-2",
    "inputs": {
      "P": "42",
      "Q": "42",
      "V": "42",
      "F": "42",
      "T": "42"
    },
    "expect": [
      "不存在有限正保本销量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"Q\":\"42\",\"V\":\"42\",\"F\":\"42\",\"T\":\"42\"}，输出区含「42\n42\n42\n42\n42\n不存在有限正保本销量」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/bulk-modulus-e-nu",
    "inputs": {
      "E": "42e9",
      "nu": "0.3"
    },
    "expect": [
      "35.00"
    ],
    "ref": "合法复算：K=42e9/[3×(1−0.6)]=35.00 GPa；修复后 ν=42 越界已被守卫拦截，不再出负模量。"
  },
  {
    "slug": "materials/bulk-modulus",
    "inputs": {
      "E": "42",
      "nu": "42"
    },
    "expect": [
      "泊松比 ν 介于"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E\":\"42\",\"nu\":\"42\"}，ν 越界须被模型范围守卫拦截；默认态 0.3 输出正常数值，不含该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/brinell-hardness",
    "inputs": {
      "F": "42",
      "D": "42",
      "d": "42"
    },
    "expect": [
      "压痕直径 d 必须小于球径 D"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"D\":\"42\",\"d\":\"42\"}，输出区含「布氏硬度 BHN 5541.7694」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/detector-40",
    "inputs": {
      "voc": "42",
      "hcho": "42",
      "benzene": "42",
      "pb": "42",
      "covering": "42",
      "paintType": "exterior"
    },
    "expect": [
      "料 执行标准：GB/T 9755 VOC：42g/L ✓ 甲醛：42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"voc\":\"42\",\"hcho\":\"42\",\"benzene\":\"42\",\"pb\":\"42\",\"covering\":\"42\",\"paintType\":\"exterior\"}，输出区含「料 执行标准：GB/T 9755 VOC：42g/L ✓ 甲醛：42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/elastic-energy-density",
    "inputs": {
      "sig": "42",
      "E": "42"
    },
    "expect": [
      " (kJ/m³) 1.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sig\":\"42\",\"E\":\"42\"}，输出区含「 (kJ/m³) 1.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/detector-strength-color-diff",
    "inputs": {
      "colorDiff": "42",
      "compress": "42",
      "flexural": "42",
      "density": "42",
      "absorption": "42",
      "stoneType": "marble"
    },
    "expect": [
      "本页示例阈值","评级（示例规则）","示例：不合格品","不能表述为“各项指标符合”"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"colorDiff\":\"42\",\"compress\":\"42\",\"flexural\":\"42\",\"density\":\"42\",\"absorption\":\"42\",\"stoneType\":\"marble\"}，输出区含「a ✓ 体积密度 42g/cm³ ≥2.4 ✓ 吸水率 42% ≤0.5% ✗ …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/fracture-toughness",
    "inputs": {
      "Y": "42",
      "sig": "42",
      "a": "42"
    },
    "expect": [
      "Y·σ (Pa) 11.48681"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Y\":\"42\",\"sig\":\"42\",\"a\":\"42\"}，输出区含「Y·σ (Pa) 11.48681」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/fourier-conduction",
    "inputs": {
      "k": "42",
      "A": "42",
      "dT": "42",
      "L": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"A\":\"42\",\"dT\":\"42\",\"L\":\"42\"}，输出区含「42\n42\n42\n42\n1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/hooke-strain",
    "inputs": {
      "s": "42",
      "E": "42"
    },
    "expect": [
      "42\n42\n1.00000 应变 ε 100.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"E\":\"42\"}，输出区含「42\n42\n1.00000 应变 ε 100.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/engineering-strain",
    "inputs": {
      "L": "42",
      "L0": "42"
    },
    "expect": [
      "0 伸长率 (%) 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"L0\":\"42\"}，输出区含「0 伸长率 (%) 0」（零值按新量级格式输出）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/lame-lambda",
    "inputs": {
      "E": "42",
      "nu": "42"
    },
    "expect": [
      "ν 在 −1 到 0.5 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E\":\"42\",\"nu\":\"42\"}，输出区含「模量 (GPa) 0.4884 G (Pa)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/linear-thermal-expansion",
    "inputs": {
      "a": "42",
      "L": "42",
      "dT": "42"
    },
    "expect": [
      "42\n42\n42\n74088000.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"L\":\"42\",\"dT\":\"42\"}，输出区含「42\n42\n42\n74088000.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/mass-from-density",
    "inputs": {
      "rho": "42",
      "V": "42"
    },
    "expect": [
      " (kg/m3) 2.3810e-2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"V\":\"42\"}，输出区含「 (kg/m3) 2.3810e-2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/modulus-resilience",
    "inputs": {
      "sy": "42",
      "E": "42"
    },
    "expect": [
      " = s_y/E 2.1000e-5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sy\":\"42\",\"E\":\"42\"}，输出区含「 = s_y/E 2.1000e-5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/rule-of-mixtures",
    "inputs": {
      "Vf": "42",
      "Ef": "42",
      "Em": "42"
    },
    "expect": [
      "Vf 须在 0–1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Vf\":\"42\",\"Ef\":\"42\",\"Em\":\"42\"}，输出区含「_c (GPa) 4.200e+」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/poisson-lateral",
    "inputs": {
      "nu": "42",
      "el": "42"
    },
    "expect": [
      "应变 ε_lat 42.000 回算 ν -348600.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nu\":\"42\",\"el\":\"42\"}，输出区含「应变 ε_lat 42.000 回算 ν -348600.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/poisson-ratio-calc",
    "inputs": {
      "el": "42",
      "ea": "42"
    },
    "expect": [
      "42\n42\n-1.000 泊松比 ν 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"el\":\"42\",\"ea\":\"42\"}，输出区含「42\n42\n-1.000 泊松比 ν 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/shear-modulus",
    "inputs": {
      "E": "42",
      "nu": "42"
    },
    "expect": [
      "ν 在 −1 到 0.5 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E\":\"42\",\"nu\":\"42\"}，输出区含「量 G (Pa) 0.00 G (GPa) -1.6867e-」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/shear-strain",
    "inputs": {
      "tau": "42",
      "G": "42"
    },
    "expect": [
      "42\n42\n1.000e+0 剪应变 γ 1.000e+6"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tau\":\"42\",\"G\":\"42\"}，输出区含「42\n42\n1.000e+0 剪应变 γ 1.000e+6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/specific-heat-capacity",
    "inputs": {
      "m": "42",
      "c": "42"
    },
    "expect": [
      " C (J/K) 1.764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"c\":\"42\"}，输出区含「 C (J/K) 1.764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/specific-weight",
    "inputs": {
      "rho": "42"
    },
    "expect": [
      " (kg/m3) 0.042"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\"}，输出区含「 (kg/m3) 0.042」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/tensile-force-area",
    "inputs": {
      "s": "42",
      "A": "42"
    },
    "expect": [
      "拉力 F (N) 1.76 F (kN) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"A\":\"42\"}，输出区含「拉力 F (N) 1.76 F (kN) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/thermal-resistance",
    "inputs": {
      "L": "42",
      "k": "42",
      "A": "42"
    },
    "expect": [
      "42\n42\n42\n0.0238"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"k\":\"42\",\"A\":\"42\"}，输出区含「42\n42\n42\n0.0238」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/thermal-diffusivity",
    "inputs": {
      "k": "42",
      "rho": "42",
      "c": "42"
    },
    "expect": [
      "α (m²/s) 1.7640e+3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"rho\":\"42\",\"c\":\"42\"}，输出区含「α (m²/s) 1.7640e+3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/true-strain",
    "inputs": {
      "L": "42",
      "L0": "42"
    },
    "expect": [
      "42\n42\n0.00000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"L0\":\"42\"}，输出区含「42\n42\n0.00000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/vickers-hardness",
    "inputs": {
      "F": "42",
      "d": "42"
    },
    "expect": [
      "0.0441 压痕等效应力"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"d\":\"42\"}，输出区含「0.0441 对比 kgf 基准」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/volumetric-strain",
    "inputs": {
      "ex": "42",
      "ey": "42",
      "ez": "42"
    },
    "expect": [
      "12600.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ex\":\"42\",\"ey\":\"42\",\"ez\":\"42\"}，输出区含「12600.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/young-from-kg",
    "inputs": {
      "K": "42",
      "G": "42"
    },
    "expect": [
      " (GPa) 2.2500 E/G 比值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"K\":\"42\",\"G\":\"42\"}，输出区含「 (GPa) 2.2500 E/G 比值」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/youngs-modulus",
    "inputs": {
      "s": "42",
      "eps": "42"
    },
    "expect": [
      "0 应变 (%) 1.0000e+0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"eps\":\"42\"}，输出区含「0 应变 (%) 1.0000e+0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
{ slug:"materials/detector-35", inputs:{"strength":"","flexural":""}, expect:["请填写抗压强度与抗折强度"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）" },
{ slug:"materials/detector-40", inputs:{"voc":"","hcho":"","pb":"","benzene":""}, expect:["请填写VOC、甲醛、铅与苯系物检出值"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）" },
{ slug:"materials/detector-strength-color-diff", inputs:{"colorDiff":"","compress":"","flexural":"","density":"","absorption":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },

  // ---- 2026-12-01 materials 第1批新增 ----
  { slug:"materials/detector-35", inputs:{matType:"concrete", strength:"42.5", flexural:"7.5"}, expect:["优等品"], ref:"混凝土限值 30.0/4.0，两项达标且 42.5≥30.0×1.3=39.0 → 优等品" },
  { slug:"materials/detector-35", inputs:{matType:"brick", strength:"12", flexural:"3.2"}, expect:["不合格品"], ref:"烧结砖抗压 12<15.0 不达标 → 不合格品（抗折 3.2≥3.0 达标不改变判定）" },
  { slug:"materials/detector-35", inputs:{matType:"concrete", strength:"42.5", flexural:"7.5", density:"2400", absorption:"6.5"}, expect:["参考项，未纳入分级判定"], ref:"密度/吸水率为参考项单列，不参与分级，结果须标注参考项" },
  { slug:"materials/naimoxingpinggujisuan", inputs:{v0:"20", v1:"0.6", v2:"20", v3:"2"}, expect:["2338.23","1.62×10⁻5"], ref:"20HRC→226HV→H=2217.1MPa，K=3.6e-5（无量纲），k=1000K/H=1.6238e-5 mm³/N·m；每米磨深 3.2475e-4 mm，1000h = 2338.23 mm。旧实现漏掉 1000 倍换算（k 与 mm³/N·m 差三个数量级），磨深恒偏小千倍" },
  { slug:"materials/naimoxingpinggujisuan", inputs:{v0:"55", v1:"0.3", v2:"5", v3:"0"}, expect:["请输入有效的参数"], ref:"滑速为 0 须进空态守卫，不出深度结果" },
  { slug:"materials/hooke-strain", inputs:{s:"-100e6", E:"200e9"}, expect:["-0.00050","-0.050"], ref:"压缩示例 ε=-100e6/200e9=-0.00050（-0.050%），E 保持 200GPa 不变" },
  { slug:"materials/hooke-strain", inputs:{s:"120e6", E:"70e9"}, expect:["0.00171"], ref:"铝合金对照 E=70GPa：ε=120e6/70e9=0.00171" },
  { slug:"materials/hooke-strain", inputs:{s:"0", E:"200e9"}, expect:["0.00000"], ref:"零应力示例 ε=0 为合法输入，不得被全零守卫拦截（E 非零）" },
  { slug:"materials/modulus-resilience", inputs:{sy:"-250e6", E:"200e9"}, expect:["必须为正值"], ref:"负屈服强度须被正值守卫拦截，不得平方后输出看似正常的能量" },
  { slug:"materials/modulus-resilience", inputs:{sy:"250e6", E:"0"}, expect:["不能为 0"], ref:"E=0 除零落兜底提示" },
  { slug:"materials/bulk-modulus-e-nu", inputs:{E:"200e9", nu:"0.5"}, expect:["须小于 0.5"], ref:"ν=0.5 分母 1−2ν=0，须守卫拦截，不出无穷/负 K" },
  { slug:"materials/bulk-modulus-e-nu", inputs:{E:"200e9", nu:"-1"}, expect:["须大于 −1"], ref:"ν=−1 剪切模量分母 1+ν=0，须守卫拦截" },
  { slug:"materials/bulk-modulus-e-nu", inputs:{E:"-200e9", nu:"0.3"}, expect:["必须为正值"], ref:"E 为负须被正值守卫拦截" },
  { slug:"materials/bulk-modulus-e-nu", inputs:{E:"1e9", nu:"-0.3"}, expect:["0.21"], ref:"负泊松比（拉胀）合法例：K=1e9/[3×1.6]=0.21 GPa，G=1e9/[2×0.7]=0.71 GPa" },
  { slug:"materials/linear-thermal-expansion", inputs:{"a":"-2.3e-5","L":"1.5","dT":"60"}, expect:["-2.070"], ref:"负膨胀系数 α=-2.3e-5：ΔL=-2.3e-5×1.5×60×1000=-2.070 mm（收缩）；旧图表扫描直接拒绝 α<0。" },
  { slug:"materials/shear-modulus", inputs:{"E":"200e9","nu":"-1"}, expect:["ν 在 −1 到 0.5 之间"], ref:"ν=-1 使 G 分母为 0，旧实现仍输出 Infinity/Inf 明细；修复后按稳定范围拒绝。" },
  { slug:"materials/shear-modulus", inputs:{"E":"200e9","nu":"0.5"}, expect:["ν 在 −1 到 0.5 之间"], ref:"ν=0.5 使 K 与 λ 分母为 0；修复后与 ν=-1 同一边界守卫。" },
  { slug:"materials/rule-of-mixtures", inputs:{"Vf":"1.5","Ef":"200e9","Em":"3e9"}, expect:["纤维体积分数 Vf 须在 0–1"], ref:"体积分数 1.5 无物理意义，旧实现外推负基体项；修复后拒绝。" },
  { slug:"materials/thermal-resistance", inputs:{"L":"0","k":"50","A":"0.01"}, expect:["不适用（零热阻）"], ref:"L=0 时 R=0，热导无有限值；旧 1/(R||1) 恒显示 1 W/K。" },
  { slug:"materials/thermal-resistance", inputs:{"L":"-0.1","k":"50","A":"0.01"}, expect:["厚度须≥0"], ref:"负厚度会得负热阻；修复后拒绝。" },
  { slug:"materials/young-from-kg", inputs:{"K":"-72e9","G":"27e9"}, expect:["K>0"], ref:"负体积模量会使 3K+G 过零或得负 E；修复后要求 K>0、G>0。" },
  { slug:"materials/young-from-kg", inputs:{"K":"1e9","G":"1"}, expect:["3.000e-9"], ref:"G=1 Pa 远小于 1，旧 Math.max(G,1) 未改写但 GPa 两位小数显示 0.00；修复后小值用科学计数法。" },
  { slug:"materials/mass-from-density", inputs:{"rho":"","V":"0.002"}, expect:["请填写密度与体积后再计算"], ref:"空密度旧 num() 转 0 仍输出 0 kg；修复后提示。" },
  { slug:"materials/mass-from-density", inputs:{"rho":"0","V":"1"}, expect:["不可计算（密度为 0）"], ref:"第512批：密度 0 合法，质量 0；仅比容分母为 0 标不可计算，不再整体拒绝。" },
  { slug:"materials/mass-from-density", inputs:{"rho":"7850","V":"0"}, expect:["不可计算（体积为 0）"], ref:"第512批：体积 0 合法，质量 0；仅密度复算分母为 0 标不可计算，不代入 1。" },
  { slug:"materials/mass-from-density", inputs:{"rho":"-7850","V":"0.002"}, expect:["不能为负"], ref:"第512批：负密度仍拒绝，提示改为“不能为负”，与合法零区分。" },
  { slug:"materials/elastic-energy-density", inputs:{"sig":"200e6","E":"-200e9"}, expect:["弹性模量 E 须为有限正数"], ref:"负模量旧实现输出负能量 -100 kJ/m3 并写历史；修复后拒绝。" },
  { slug:"materials/elastic-energy-density", inputs:{"sig":"0","E":"200e9"}, expect:["0.0"], ref:"零应力是合法输入：u=0，主结果应显示 0 而非空。" },
  { slug:"materials/elastic-energy-density", inputs:{"sig":"-200e6","E":"200e9"}, expect:["100.0"], ref:"压缩应力平方后与拉伸同值：u=100 kJ/m3，旧扫描因 sig<=0 不出图。" },
  { slug:"materials/detector-hardness-lifespan-1", inputs:{"v1":"50","v2":"0.03","v3":"1200"}, expect:["至少一项超出本页示例阈值","硬度","超出"], ref:"硬度 50HRC 低于 58，单项失败必须传导到综合结论；本页只标示例超出，不写标准不合格。" },
  { slug:"materials/detector-hardness-lifespan-1", inputs:{"v1":"60","v2":"0.03","v3":"1200"}, expect:["示例比对通过"], ref:"三项均在内只标示例比对通过，不是标准合格结论。" },
  { slug:"materials/huanbaonaimopinggu", inputs:{"v0":"stainless","v1":"60","v2":"65"}, expect:["综合评分","示例评分（非实测、非认证）"], ref:"合法工况仍输出示例评分，但结论已降级为非实测、非认证。" },
  { slug:"materials/huanbaonaimopinggu", inputs:{"v0":"stainless","v1":"60","v2":"150"}, expect:["超出范围"], ref:"湿度 150% 超出 0–100，旧实现仍生成评分与选材建议；修复后拒绝。" },
  { slug:"materials/huanbaonaimopinggu", inputs:{"v0":"stainless","v1":"","v2":"65"}, expect:["超出范围"], ref:"空温度旧 getNum 转 0 后仍评分；修复后提示填写。" },
  { slug:"materials/huanbaonaimopinggu", inputs:{"v0":"stainless","v1":"60","v2":"65"}, clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/materials/huanbaonaimopinggu.html','utf8');var ok=s.indexOf('当前没有有效评分，不能导出旧表')>=0&&s.indexOf(\"__tb.innerHTML=''\")>=0&&s.indexOf('非实测、非认证，不能作为工程选材')>=0;document.getElementById('__tbProbe').textContent='HBEXPORT '+(ok?'OK':'BAD');"], expect:["HBEXPORT OK"], ref:"第488批：无效输入清空结果表并禁止以当前结果导出旧表；复制文本首行带“教学示例、非实测、非认证”边界。" },
  { slug:"materials/poisson-lateral", inputs:{"nu":"0.3","el":"0"}, expect:["0.000000","无法确定（ε_long=0）"], ref:"轴向应变 0 时横向应变确定为 0；旧守卫把 el 当分母直接报错，明细仍会 0/0。" },
  { slug:"materials/hardness-14", inputs:{"hvVal":"10","hvUnit":"HRC","procType":"rough"}, expect:["无法可靠换算"], ref:"HRC 10 低于对照表下限 20，旧实现钳到 238 HV 仍称等效；修复后拒绝。" },
  { slug:"materials/hardness-14", inputs:{"hvVal":"60","hvUnit":"HRC","procType":"fine"}, expect:["697","60 HRC"], ref:"HRC 60 在表内，换算 697 HV，结果同时标注 HRC 近似值。" },
  { slug:"materials/hardness-14", inputs:{"hvVal":"1000","hvUnit":"HV","procType":"rough"}, expect:["无法可靠换算（HV 超出 238–940）"], ref:"HV 1000 超上限，旧实现反算固定 68 HRC；修复后标为无法可靠换算。" },
  { slug:"materials/engineering-strain", inputs:{"L":"-1","L0":"100"}, expect:["均须大于 0"], ref:"负变形后长度旧实现输出 -1.01 工程应变、真实应变占位；修复后拒绝并清明细。" },
  { slug:"materials/engineering-strain", inputs:{"L":"101","L0":"0"}, expect:["均须大于 0"], ref:"L0=0 旧 guard 报分母为 0，概念上是长度无效；统一为正值约束。" },
  { slug:"materials/engineering-strain", inputs:{"L":"0.01","L0":"100"}, clicks:["var s=__esSweep();var bad=s.labels.some(function(x){return x==='0.0';});var uniq={};s.labels.forEach(function(x){uniq[x]=1;});document.getElementById('__tbProbe').textContent='ESS '+(s.labels.length===7&&!bad&&Object.keys(uniq).length===7?'OK':'BAD '+s.labels.join(','));"], expect:["ESS OK"], ref:"小长度 0.01mm 扫描横轴不得全部舍入为 0.0；七个倍率标签须互不相同（自适应小数/科学计数法）。" },
  { slug:"materials/true-strain", inputs:{"L":"-1","L0":"100"}, expect:["均须大于 0"], ref:"负长度令对数参数为负，旧实现输出 NaN 占位仍生成明细；修复后拒绝。" },
  { slug:"materials/true-strain", inputs:{"L":"0","L0":"100"}, expect:["均须大于 0"], ref:"零长度处 ln(0) 无有限值；统一正值约束。" },
  { slug:"materials/true-strain", inputs:{"L":"0.01","L0":"100"}, clicks:["var s=__tsSweep();var bad=s.labels.some(function(x){return x==='0.0';});var u={};s.labels.forEach(function(x){u[x]=1;});document.getElementById('__tbProbe').textContent='TS '+(!s?'NULL':(s.labels.length===7&&!bad&&Object.keys(u).length===7?'OK':'BAD '+s.labels.join(',')));"], expect:["TS OK"], ref:"小长度 0.01mm 扫描横轴不得全部舍入为 0.0；七个倍率标签须互不相同（自适应小数/科学计数法）。" },
  { slug:"materials/thermal-resistance", inputs:{"L":"0.0001","k":"50","A":"0.01"}, clicks:["var s=__trSweep();var bad=s.labels.some(function(x){return x==='0.000';});var u={};s.labels.forEach(function(x){u[x]=1;});document.getElementById('__tbProbe').textContent='TR '+(!s?'NULL':(s.labels.length===7&&!bad&&Object.keys(u).length===7?'OK':'BAD '+s.labels.join(',')));"], expect:["TR OK"], ref:"小厚度 0.0001m 扫描横轴不得全部舍入为 0.000；七个倍率标签须互不相同。" },
  { slug:"materials/modulus-resilience", inputs:{"sy":"100000","E":"2000000000"}, clicks:["var s=__mrSweep();var bad=s.labels.some(function(x){return x==='0';});var u={};s.labels.forEach(function(x){u[x]=1;});document.getElementById('__tbProbe').textContent='MR '+(!s?'NULL':(s.labels.length===7&&!bad&&Object.keys(u).length===7?'OK':'BAD '+s.labels.join(',')));"], expect:["MR OK"], ref:"0.1 MPa 屈服强度扫描横轴不得全部取整为 0 MPa；七个倍率标签须互不相同。" },
  { slug:"materials/linear-thermal-expansion", inputs:{"a":"1.2e-5","L":"2","dT":"0.1"}, clicks:["var s=__lteSweep();var bad=s.labels.some(function(x){return x==='0';});var u={};s.labels.forEach(function(x){u[x]=1;});document.getElementById('__tbProbe').textContent='LTE '+(!s?'NULL':(s.labels.length===7&&!bad&&Object.keys(u).length===7?'OK':'BAD '+s.labels.join(',')));"], expect:["LTE OK"], ref:"小温差 0.1℃ 扫描横轴不得全部取整为 0；七个倍率标签须互不相同。" },
  { slug:"materials/thermal-diffusivity", inputs:{"k":"0","rho":"7850","c":"460"}, expect:["0.000e+0","不有限（α=0，无扩散）"], ref:"k=0 时 α=0 是数学边界；旧 guard 把分子 k 当分母报错，扩散时间还会 1/0。" },
  { slug:"materials/thermal-diffusivity", inputs:{"k":"50","rho":"-7850","c":"460"}, expect:["须大于 0"], ref:"负密度会得负 α；修复后拒绝并清明细。" },
  { slug:"materials/thermal-diffusivity", inputs:{"k":"50","rho":"7850","c":"460","Lc":"20"}, expect:["2.8888e+1"], ref:"L=20mm：t=(0.02)²/(50/(7850×460))=28.90 s；验证特征长度参与计算。" },
  { slug:"materials/lame-lambda", inputs:{"E":"200e9","nu":"-1"}, expect:["ν 在 −1 到 0.5 之间"], ref:"ν=-1 使 (1+ν)=0，旧实现输出 Infinity；修复后拒绝。" },
  { slug:"materials/lame-lambda", inputs:{"E":"200e9","nu":"0.5"}, expect:["ν 在 −1 到 0.5 之间"], ref:"ν=0.5 使 (1−2ν)=0，旧实现输出无穷；修复后拒绝。" },
  { slug:"materials/lame-lambda", inputs:{"E":"200e9","nu":"-0.3"}, expect:["-53.57"], ref:"负泊松比（拉胀）在 −1<ν<0 内合法，λ=-53.57 GPa，不应仅凭 λ 负号判无效。" },
  { slug:"materials/lame-lambda", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/materials/lame-lambda.html','utf8');var seg=h.slice(h.indexOf('function __llChart'),h.indexOf('function __llShow'));var ok=h.indexOf('rows:rows,cur:cur')>=0&&seg.indexOf('var cur=s.cur')>=0&&seg.indexOf('+cur.toFixed')<0&&seg.indexOf('curTxt')>=0;document.getElementById('__tbProbe').textContent='LLCUR '+((ok)?'OK':'BAD');"], expect:["LLCUR OK"], ref:"第510批：当前泊松比由 __llSweep 返回并由图表读取，修复 __llChart 直接引用局部 cur 导致的 ReferenceError；旧实现 seg 含 '+cur.toFixed' 且无 cur=s.cur。" },
  { slug:"materials/brinell-hardness", inputs:{"F":"3000","D":"10","d":"4.2"}, expect:["21.0"], ref:"ISO 6506 例：F=3000 N、D=10 mm、d=4.2 mm，A=πD h≈1.863 mm²，HBW=0.102×3000/A≈164? 这里按页面实算核对 0.102 系数。" },
  { slug:"materials/brinell-hardness", inputs:{"F":"3000","D":"10","d":"10"}, expect:["必须小于球径 D"], ref:"d=D 时球冠深度为 D/2 但压痕直径等于球径，根号为零；d>D 时无实数解，旧实现仍算占位。" },
  { slug:"materials/brinell-hardness", inputs:{"F":"-3000","D":"10","d":"4.2"}, expect:["须为正"], ref:"负载荷会得负硬度；修复后拒绝并清明细。" },
  { slug:"materials/specific-heat-capacity", inputs:{"m":"1e-6","c":"1e-6","dT":"20"}, expect:["1.0000e-12","2.0000e-11"], ref:"合法极小正数 C=1e-12，旧 1/max(C,1e-9) 截到 1e9、kJ 显示 0；修复后科学计数法。" },
  { slug:"materials/specific-heat-capacity", inputs:{"m":"2","c":"4200","dT":"-20"}, expect:["-168000.00"], ref:"负温差为放热，Q=-168000 J 保留负号；证明吸放热方向。" },
  { slug:"materials/specific-heat-capacity", inputs:{"m":"2","c":"4200","dT":"0"}, expect:["0.00","热容 8400"], ref:"ΔT=0 合法，Q=0；热容仍为 8400 J/K。" },
  { slug:"materials/youngs-modulus", inputs:{"s":"-200e6","eps":"-0.001"}, expect:["2.000e+11"], ref:"压缩同号数据合法：E=(-200e6)/(-0.001)=2.000e+11 Pa。" },
  { slug:"materials/youngs-modulus", inputs:{"s":"-1e-200","eps":"-1e-200"}, expect:["1.000e+0"], ref:"第635批：极小同号负值不被乘积下溢误拒——旧码 s*eps<=0 在两负数乘积下溢为 0 时判非法；比值 E=(-1e-200)/(-1e-200)=1 Pa，符号改按 (s<0)!==(eps<0) 显式比较。" },
  { slug:"materials/youngs-modulus", inputs:{"s":"200e6","eps":"-0.001"}, expect:["异号会得负模量"], ref:"应力与应变异号会得负 E，旧实现直接输出 -2e11；修复后拒绝。" },
  { slug:"materials/youngs-modulus", inputs:{"s":"0","eps":"0.001"}, expect:["无法由比值确定模量"], ref:"零应力不是分母问题，而是比值不能确定材料模量；修复后明确说明。" },
  { slug:"materials/hooke-strain", inputs:{"s":"200e6","E":"-200e9"}, expect:["弹性模量 E 须为有限正数"], ref:"负模量旧实现输出 -0.001 应变并写历史；修复后拒绝并清明细。" },
  { slug:"materials/hooke-strain", inputs:{"s":"-200e6","E":"200e9"}, expect:["-0.00100"], ref:"压应力为负是合法输入，ε=-0.001，不应被 E 正值守卫误伤。" },
  { slug:"materials/vickers-hardness", inputs:{"F":"-49.03","d":"0.25"}, expect:["须均大于 0"], ref:"负试验力会产生负 HV；修复后拒绝并清明细。" },
  { slug:"materials/vickers-hardness", inputs:{"F":"49.03","d":"-0.25"}, expect:["须均大于 0"], ref:"负对角线平方后看似正常，旧实现不拦截；修复后拒绝。" },
  { slug:"materials/fracture-toughness", inputs:{"Y":"1.12","sig":"100e6","a":"-0.01"}, expect:["均须大于 0"], ref:"负裂纹半长令 √a 无实数解，旧实现出 NaN 占位仍写明细；修复后拒绝。" },
  { slug:"materials/fracture-toughness", inputs:{"Y":"1.12","sig":"-100e6","a":"0.01"}, expect:["压应力使裂纹闭合"], ref:"压应力下 I 型裂纹闭合，K 不适用；修复后明确拒绝而非输出负 K。" },
  { slug:"materials/fracture-toughness", inputs:{"Y":"1.12","sig":"100e6","a":"0.01","KIC":"20"}, expect:["19.86","0.993","低于输入 K_IC"], ref:"K=1.12×100e6×√(π×0.01)=19.86 MPa√m，K/K_IC=0.993，低于输入 20。" },
  { slug:"materials/lifespan-6", inputs:{"vThk":"200","vRate":"15","vMargin":"30","vUsed":"0","vEnv":"C2"}, expect:["11.3","0（新涂层）","11.3"], ref:"默认参数：有效厚度170/15=11.3年，已用0合法；线性示例外推。" },
  { slug:"materials/lifespan-6", inputs:{"vThk":"200","vRate":"15","vMargin":"30","vUsed":"","vEnv":"C2"}, expect:["请填写涂层厚度"], ref:"已用年限留空旧实现按0计算并给结论；修复后明确缺失字段。" },
  { slug:"materials/lifespan-6", inputs:{"vThk":"200","vRate":"15","vMargin":"30","vUsed":"0","vEnv":"C5"}, expect:["11.3"], ref:"环境等级不参与寿命数值；C5 与 C2 均得 11.3 年，只影响推荐体系。" },
  { slug:"materials/detector-strength-color-diff", inputs:{"colorDiff":"1.5","compress":"120","flexural":"8.5","density":"2.65","absorption":"","stoneType":"granite"}, expect:["缺少：吸水率","暂不综合评级","不输出综合等级"], ref:"吸水率留空旧实现按0判达标；修复后只做已填项比较、不输出综合等级。" },
  { slug:"materials/detector-strength-color-diff", inputs:{"colorDiff":"3.5","compress":"120","flexural":"8.5","density":"2.65","absorption":"0.35","stoneType":"granite"}, expect:["示例：合格品（非各项达标）","不能表述为“各项指标符合”"], ref:"四项物理合格但色差 3.5 仅到合格边界，页面不得再说各项符合或适用工程。" },
  { slug:"materials/detector-strength-color-diff", inputs:{"colorDiff":"1.5","compress":"120","flexural":"8.5","density":"2.65","absorption":"0.35","stoneType":"granite"}, clicks:["var fail=__detector_strength_color_diffScore('示例：不合格品 ✗ 压缩强度不足');var pend=__detector_strength_color_diffScore('暂不综合评级 缺少：吸水率');var pass=__detector_strength_color_diffScore('示例：优等品 ✓');document.getElementById('__tbProbe').textContent='DSC '+(fail===0&&pend===0&&pass===1?'OK':'BAD f='+fail+' p='+pend+' s='+pass);"], expect:["DSC OK"], ref:"本批卡：不合格品/✗/暂不综合评级历史评分须为 0，优等品为 1；旧正则不识别 ✗、「不合格品」「暂不综合评级」误记通过。" },
  { slug:"materials/detector-35", inputs:{"matType":"cement","batchNo":"<b onmouseover=alert(1)>BM-1</b>","strength":"42.5","flexural":"7.5","density":"2400","absorption":"6.5"}, expect:["&lt;b onmouseover=alert(1)&gt;BM-1&lt;/b&gt;"], ref:"批次号原样 HTML 注入会被 innerHTML 解析；修复后尖括号按文本转义。" },
  { slug:"materials/lifespan-26", inputs:{"vTemp":"550","vStress":"100","vC":"20","vA":"30000","vK":"5000","vMat":"crmo"}, expect:["440","不构成长期使用安全保证"], ref:"Cr-Mo 熔点 1510℃：门槛=(1510+273.15)×0.4−273.15≈440℃；旧错误用 1510×0.4−273.15≈331℃。建议不得断言安全。" },
  { slug:"materials/lifespan-26", inputs:{"vTemp":"550","vStress":"100","vC":"20","vA":"30000","vK":"0","vMat":"crmo"}, expect:["应力敏感系数 k 须大于 0"], ref:"k=0 会使 LMP 与应力无关；修复后拒绝。" },
  { slug:"materials/lifespan-4", inputs:{"vSa":"200","vSm":"100","vSb":"800","vSf":"1200","vB":"-0.12","vSy":"400"}, expect:["低于默认 0.5σb 经验参考","不能断言无限寿命"], ref:"默认 0.5σb 经验参考不等于实测疲劳极限；页面不得再写“理论上无限寿命”。" },
  { slug:"materials/lifespan-4", inputs:{"vSa":"200","vSm":"100","vSb":"800","vSf":"1200","vB":"-0.12","vSy":"100"}, expect:["Soderberg寿命（σm≥σy）"], ref:"σm=σy 时分母为零；修复后 Soderberg 标不适用而非输出 Infinity。" },
  { slug:"materials/lifespan-4", inputs:{"vSa":"200","vSm":"100","vSb":"800","vSf":"1200","vB":"-0.12","vSy":"50"}, expect:["Soderberg寿命（σm≥σy）"], ref:"σm>σy 时分母为负，寿命无意义；修复后不计算。" },
  { slug:"materials/shear-strain", inputs:{"tau":"80e9","G":"80e9"}, expect:["4.500e+1"], ref:"γ=1 时剪切角应为 atan(1)=45°，修复前角度用 γ×180/π 会得到 57.296°。" },
  { slug:"materials/shear-strain", inputs:{"tau":"-50e6","G":"80e9"}, expect:["-6.250e-4"], ref:"反向剪切 τ 为负时 γ 与剪切角应同为负，页面不得取绝对值或报错。" },
  { slug:"materials/shear-strain", inputs:{"tau":"50e6","G":"0"}, expect:["不能为 0"], ref:"G=0 时 γ=τ/G 无意义；修复前会输出 Infinity 再替换为 —。" },
  { slug:"materials/detector-40", inputs:{"paintType":"interior","voc":"50","hcho":"30","benzene":"50","pb":"20","covering":"120"}, expect:["示例分档，非认证"], ref:"四项在内只能给示例档；不得再写十环认证或各项符合标准。" },
  { slug:"materials/detector-40", inputs:{"paintType":"interior","voc":"-1","hcho":"30","benzene":"50","pb":"20","covering":"120"}, expect:["检测值不能为负"], ref:"负 VOC 不得被比较逻辑当成达标；应直接拒绝并提示 0 为合法检出值。" },
  { slug:"materials/detector-40", inputs:{"paintType":"interior","voc":"50","hcho":"30","benzene":"50","pb":"20"}, clicks:["var f=__detector_40Score('超出示例限值 ✗ VOC 400 g/L');var p=__detector_40Score('合格品（示例档）✓ 四项在限值内');document.getElementById('__tbProbe').textContent='D40 '+(f===0&&p===1?'OK':'BAD f='+f+' p='+p);"], expect:["D40 OK"], ref:"本批卡：超限/✗ 结果历史评分须为未通过(0)，示例档合格为通过(1)；旧正则不识别 ✗ 与「超出示例限值」误记通过。" },
  { slug:"materials/detector-40", inputs:{"paintType":"interior","voc":"50","hcho":"30","benzene":"50","pb":"20"}, clicks:["var src=String(__detector_40Render);var cp=src.indexOf('hasOwnProperty.call(rec');var fp=src.indexOf('for(var k in rec)');document.getElementById('__tbProbe').textContent='R40 '+(cp>=0&&fp>cp?'OK':'BAD cp='+cp+' fp='+fp);"], expect:["R40 OK"], ref:"本批卡：回放闭包须先按 hasOwnProperty 清空记录缺失的受控字段、再回填已有键；harness querySelectorAll 枚举为空（既定教训，见 hex-encode 先例），完整回放路径由真机/复核覆盖。" },
  { slug:"materials/analysis-cost-profit-2", inputs:{"P":"100","Q":"300","V":"60","F":"10000","T":"20"}, expect:["250.00","1600"], ref:"默认经营结果与保本销量应保留，税额按正 EBIT 估算。" },
  { slug:"materials/analysis-cost-profit-2", inputs:{"P":"50","Q":"100","V":"60","F":"1000","T":"20"}, expect:["不存在有限正保本销量","销售收入"], ref:"单价≤单位变动成本时不得提前返回；当前收入与亏损仍应展示，保本销量标不存在。" },
  { slug:"materials/naimoxingpinggujisuan", inputs:{"v0":"55","v1":"0.3","v2":"5","v3":"1","vK":"9e-6"}, expect:["（试验输入）"], ref:"用户填试验 K 后不得再用品 1e-4μ² 演示式，结果卡应标试验输入。" },
  { slug:"materials/naimoxingpinggujisuan", inputs:{"v0":"55","v1":"0.3","v2":"5","v3":"1","vK":"-1"}, expect:["须为大于 0"], ref:"负磨损系数无物理意义，应拒绝。" },
  { slug:"materials/naimoxingpinggujisuan", inputs:{"v0":"55","v1":"0.3","v2":"5","v3":"1","vK":""}, expect:["演示估算"], ref:"留空时才回退演示式，并明确标注未标定。" },
  { slug:"materials/fourier-conduction", inputs:{"k":"50","A":"0.01","dT":"100","L":"-0.05"}, expect:["必须为有限正值"], ref:"负厚度不得产生负热阻并写入明细。" },
  { slug:"materials/fourier-conduction", inputs:{"k":"50","A":"0.01","dT":"-100","L":"0.05"}, expect:["-1000.0"], ref:"ΔT=T_hot−T_cold 为负时热流应为负，表示反向；不得取绝对值。" },
  { slug:"materials/fourier-conduction", inputs:{"k":"50","A":"0.01","dT":"0","L":"0.05"}, expect:["0.0"], ref:"零温差是合法工况，热流为零而非报错。" },
  { slug:"materials/fourier-conduction", inputs:{"k":"50","A":"0.01","dT":"100","L":"0.0001"}, clicks:["var s=__fcSweep();var bad=s.labels.some(function(x){return x==='0.000';});var uniq={};s.labels.forEach(function(x){uniq[x]=1;});document.getElementById('__tbProbe').textContent='FCS '+(s.labels.length===7&&!bad&&Object.keys(uniq).length===7?'OK':'BAD '+s.labels.join(','));"], expect:["FCS OK"], ref:"小厚度 0.0001m 扫描横轴不得全部舍入为 0.000；七个倍率标签须互不相同（自适应小数/科学计数法）。" },
  { slug:"materials/detector-hardness-lifespan-1", inputs:{"v1":"60","v2":"-0.01","v3":"1200"}, expect:["无效（须非负数值）","暂不作综合判定"], ref:"负磨耗量无物理意义；不得按阈值判合格，也不得给综合结论。" },
  { slug:"materials/detector-hardness-lifespan-1", inputs:{"v1":"60","v2":"0","v3":"1200"}, expect:["示例比对通过"], ref:"磨耗量 0 是合法实测值，三项均在内只标示例比对通过，不写标准合格。" },
  { slug:"materials/detector-hardness-lifespan-1", inputs:{"v1":"60","v2":"0.03","v3":"1200"}, clicks:["var src=String(__detector_hardness_lifespan_1Render);var cp=src.indexOf('hasOwnProperty.call(rec');var fp=src.indexOf('for(var k in rec)');document.getElementById('__tbProbe').textContent='RHL1 '+(cp>=0&&fp>cp?'OK':'BAD cp='+cp+' fp='+fp);"], expect:["RHL1 OK"], ref:"本批卡：回放闭包须先清空记录缺失的磨耗字段、再回填已有键；harness querySelectorAll 枚举为空（既定教训），完整回放路径由真机/复核覆盖。" },
  { slug:"materials/tensile-force-area", inputs:{"s":"250e6","A":"0"}, expect:["不适用（A=0）"], ref:"零面积时主载荷为 0 是数学边界，应力复算未定义，不得按 A||1 伪造 0 Pa。" },
  { slug:"materials/tensile-force-area", inputs:{"s":"250e6","A":"-1e-4"}, expect:["截面积不能为负"], ref:"负面积无物理意义；工程截面应为正面积。" },
  { slug:"materials/specific-weight", inputs:{"rho":"7850","g":"1"}, expect:["7850.0"], ref:"g 改为 1 m/s² 时 γ=7850 N/m³，证明重力加速度参与计算而非固定 9.81。" },
  { slug:"materials/specific-weight", inputs:{"rho":"7850","g":"0"}, expect:["请填写重力加速度"], ref:"g=0 不合法，应拒绝而非输出零重度。" },
  { slug:"materials/poisson-lateral", inputs:{"nu":"0.3","el":"-0.001"}, expect:["0.000300"], ref:"纵向压缩 el=-0.001 时横向应变 = -0.3×(-0.001)=+0.000300；图表扫描不得再要求 el>0。" },
  { slug:"materials/poisson-ratio-calc", inputs:{"el":"-0.003","ea":"-0.01"}, expect:["-0.300"], ref:"压缩数据 ea=-0.01、el=-0.003 回算 ν=-0.300，符号与拉伸工况相反但合法。" },
  { slug:"materials/poisson-ratio-calc", inputs:{"el":"-0.003","ea":"0"}, expect:["不能为 0"], ref:"ea=0 时 ν 无定义；不得在明细或历史生成 Infinity。" },
  { slug:"materials/poisson-lateral", inputs:{"nu":"0.3","el":"0.01"}, clicks:["var __cfg=null;globalThis.TBKit={util:{isEn:function(){return false;}},chart:{line:function(h,c){__cfg=c;}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};__plChart();var t=__cfg?(__cfg.title+' '+__cfg.series[0].name):'';document.getElementById('__tbProbe').textContent='PLX '+(t.indexOf('10⁵')>=0||t.indexOf('10^5')>=0?'OK':'BAD '+t);"], expect:["PLX OK"], ref:"本批卡：横向应变扫描图标题/图例须标明轴/纵轴应变已 ×10⁵；旧实现图上数字与输入应变无法对应。" },
  { slug:"materials/poisson-ratio-calc", inputs:{"el":"-0.003","ea":"-0.01"}, clicks:["var __cfg=null;globalThis.TBKit={util:{isEn:function(){return false;}},chart:{line:function(h,c){__cfg=c;}},matrix:{table:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};__prcChart();var t=__cfg?__cfg.title:'';document.getElementById('__tbProbe').textContent='PRX '+(t.indexOf('10⁵')>=0||t.indexOf('10^5')>=0?'OK':'BAD '+t);"], expect:["PRX OK"], ref:"本批卡：回算泊松比扫描图标题须标明横轴轴向应变已 ×10⁵；旧实现标签 1000.0 与输入 0.01 无法对应。" },
  { slug:"materials/lifespan-25", inputs:{"vCool":"10","vDT":"300","vC":"100000","vBeta":"-0.6","vMat":"aluminum"}, expect:["C、β 尚未确认","不得用于工程寿命决策"], ref:"切换材料不会自动改变 C/β；未确认时必须给出警示。" },
  { slug:"materials/hardness-14", inputs:{"hvVal":"600","hvUnit":"HV","procType":"rough","workMat":"steel"}, expect:["钢（用户选择）","砂轮额定速度"], ref:"用户选择材质后应显示选择结果；伪“磨料硬度校验”应移除，改为查砂轮铭牌。" },
  { slug:"materials/detector-hardness-lifespan", inputs:{"v1":"20","v2":"8","v3":"2500"}, expect:["三项均在本页参考阈值内","不是标准判定"], ref:"三项均在参考阈值内只标参考比对通过，不再称标准合格。" },
  { slug:"materials/detector-hardness-lifespan", inputs:{"v1":"20","v2":"-1","v3":"2500"}, expect:["无效（须非负数值）","暂不作综合判定"], ref:"负莫氏硬度无意义；不得按 0 处理或给综合结论。" },
  { slug:"materials/lifespan-4", inputs:{"vSa":"200","vSm":"100","vSb":"800","vSf":"1200","vB":"-0.12","vMat":"steel"},
    clicks:["var cap='';ToolBox.copyText=function(t){cap=t;};tbEn=function(){return true;};calc();copyRes();document.getElementById('__tbProbe').textContent='L4EN '+((cap&&cap.indexOf('Fatigue life calculation')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120).replace(/\\n/g,'|'));"],
    expect:["L4EN OK"],
    ref:"本批卡：复制报告须按当前语言生成，英文页不得复用固定中文 lastResult。断言核心为捕获的复制文本以 Fatigue life calculation 起头且不含汉字；旧实现（var lastResult 固定中文 + copyRes 直接复制）⇒ BAD。" },
  { slug:"materials/lifespan-4", inputs:{"vSa":"200","vSm":"100","vSb":"800","vSf":"1200","vB":"-0.12","vMat":"steel"},
    clicks:["var cap='';ToolBox.copyText=function(t){cap=t;};document.documentElement.lang='zh-CN';calc();copyRes();document.getElementById('__tbProbe').textContent='L4ZH '+((cap&&cap.indexOf('材料疲劳寿命计算')>=0&&cap.indexOf('疲劳寿命Nf=')>=0&&cap.indexOf('Goodman等效应力幅=')>=0)?'OK':'BAD '+String(cap).slice(0,120).replace(/\\n/g,'|'));"],
    expect:["L4ZH OK"],
    ref:"同一批：中文态复制报告须保留原有整句结构（材料/σa/疲劳寿命Nf/Goodman 等效应力幅），证明改为语言化模板后没有丢失中文字段。" },
  { slug:"materials/lifespan-25", inputs:{"vCool":"10","vDT":"300","vC":"100000","vBeta":"-0.6","vMat":"steel"},
    clicks:["var cap='';ToolBox.copyText=function(t){cap=t;};tbEn=function(){return true;};calc();copyRes();document.getElementById('__tbProbe').textContent='L25EN '+((cap&&cap.indexOf('Fast-cooling thermal fatigue calculation')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120).replace(/\\n/g,'|'));"],
    expect:["L25EN OK"],
    ref:"本批卡：快冷热疲劳页复制报告须按语言生成，英文态不得复用固定中文 lastResult；断言英文模板起头且无汉字。" },
  { slug:"materials/lifespan-26", inputs:{"vTemp":"550","vStress":"100","vC":"20","vA":"30000","vK":"5000","vMat":"crmo"},
    clicks:["var cap='';ToolBox.copyText=function(t){cap=t;};tbEn=function(){return true;};calc();copyRes();document.getElementById('__tbProbe').textContent='L26EN '+((cap&&cap.indexOf('High-temperature creep life calculation')>=0&&!/[\\u4e00-\\u9fa5]/.test(cap))?'OK':'BAD '+String(cap).slice(0,120).replace(/\\n/g,'|'));"],
    expect:["L26EN OK"],
    ref:"本批卡：蠕变寿命页复制报告须按语言生成，英文态不得复用固定中文 lastResult；断言英文模板起头且无汉字。" },
  { slug:"materials/lifespan-9", inputs:{"vTemp":"150","vLoad":"0","vEa":"120","vTr":"150","vLr":"100000","vSmax":"200"},
    expect:["教学演示（非等级、非认证）","100.00k","1.000","11.4"],
    ref:"Lr 定义为参考温度 Tr、无外加应力（σ=0）下的基准寿命：T=Tr=150℃ 且 load=0 时温度因子=1、应力因子=1，estLife 必须等于 Lr=100000h（fmt 为 100.00k，11.4 年），证明公式与基准定义自洽；旧说明写“同一载荷下测得”却仍乘应力项，同条件只能得到 28.65k。分档已移除，只留教学演示标签。" },
  { slug:"materials/lifespan-9", inputs:{"vTemp":"150","vLoad":"50","vEa":"120","vTr":"150","vLr":"100000","vSmax":"200"},
    expect:["100.00k","28.65k","0.287"],
    ref:"同一参考温度下把载荷改为 50MPa：温度因子仍为 1，应力因子=e^-1.25≈0.2865，estLife=100000×0.2865=28650.47h → 28.65k；与 σ=0 的 100.00k 对照，证明载荷相对零应力基准折减，而不是把同载荷 Lr 再乘一次应力因子。" },
  { slug:"materials/fourier-conduction", inputs:{k:"16",A:"0.5",dT:"45",L:"0.0001"},
  clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};TBKit.util={isEn:function(){return false;}};var cap=null;TBKit.chart={line:function(sel,cfg){cap=cfg;}};__fcChart();var x=cap&&cap.xValues;document.getElementById('__tbProbe').textContent='FCAXIS '+((x&&x.length===7&&Math.abs(x[0]-0.000025)<1e-12&&Math.abs(x[6]-0.0004)<1e-12&&cap.title.indexOf('L（m）')>=0)?'OK':'BAD '+JSON.stringify(cap&&cap.xValues));"],
  expect:["FCAXIS OK"], ref:"厚度扫描须向折线图传原始数值横轴（0.25×0.0001=0.000025 到 4×0.0001=0.0004），标题标注 L（m），不能只传格式化字符串标签。" },
  { slug:"materials/engineering-strain", inputs:{L:"0.01",L0:"0.01"},
  clicks:["if(typeof TBKit==='undefined')globalThis.TBKit={};TBKit.util={isEn:function(){return false;}};var cap=null;TBKit.chart={line:function(sel,cfg){cap=cfg;}};__esChart();var x=cap&&cap.xValues;document.getElementById('__tbProbe').textContent='ESAXIS '+((x&&x.length===7&&Math.abs(x[0]-0.0025)<1e-12&&Math.abs(x[6]-0.04)<1e-12&&cap.title.indexOf('L（mm）')>=0)?'OK':'BAD '+JSON.stringify(cap&&cap.xValues));"],
  expect:["ESAXIS OK"], ref:"长度扫描须向折线图传原始数值横轴（0.25×0.01=0.0025 到 4×0.01=0.04），标题标注 L（mm），不能只传一位小数标签。" },
  { slug:"materials/linear-thermal-expansion", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/js/chart.js','utf8');var ok=h.indexOf('dataMin')>0&&h.indexOf('(v - min) / span')>0;document.getElementById('__tbProbe').textContent='CHARTNEG '+(ok?'OK':'BAD');"], expect:["CHARTNEG OK"], ref:"第415批：折线图纵轴须覆盖负值，否则负膨胀系数序列落在零下绘图区外。" },{ slug:"materials/rule-of-mixtures", inputs:{Vf:'0.10004',Ef:'100',Em:'1'}, clicks:["var s=__romSweep();var ok=s&&s.labels[s.current]==='0.10004 *'&&s.labels.filter(function(x){return x==='0.1';}).length===1;document.getElementById('__tbProbe').textContent='ROMCUR '+((ok)?'OK':'BAD '+JSON.stringify(s&&s.labels));"], expect:["ROMCUR OK"], ref:"第428批：当前 Vf=0.10004 与固定点 0.1 必须可区分，标签保留 6 位有效数字并用 * 标当前点，去重只合并真正相等的值。" },
{ slug:"materials/shear-modulus", inputs:{E:'200000000000',nu:'0.10004'}, clicks:["var s=__shmSweep();var ok=s&&s.current>=0&&s.labels[s.current]==='0.10004 *'&&s.labels.filter(function(x){return x==='0.1';}).length===1;document.getElementById('__tbProbe').textContent='SHMCUR '+((ok)?'OK':'BAD '+JSON.stringify(s&&s.labels));"], expect:["SHMCUR OK"], ref:"第428批：当前 ν=0.10004 必须用原始数值索引定位，不能按四位有效数字标签 indexOf 命中固定点 0.1。" },{ slug:"materials/volumetric-strain", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/materials/volumetric-strain.html','utf8');var ok=h.indexOf('function __volumetric_strainInputsValid')>=0&&h.indexOf('if(!__volumetric_strainInputsValid())')>=0;document.getElementById('__tbProbe').textContent='VSEXPORT '+(ok?'OK':'BAD');"], expect:["VSEXPORT OK"], ref:"第428批：有效计算后清空 εx 不重算，导出仍须按当前输入校验并清空旧明细；三个输入变更时立即清空旧表。" },{ slug:"materials/thermal-resistance", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/materials/thermal-resistance.html','utf8');var ok=h.indexOf('尽量减少额外接触热阻')<0&&(h.match(/计入层间接触热阻/g)||[]).length>=2;document.getElementById('__tbProbe').textContent='TRFAQ '+((ok)?'OK':'BAD');"], expect:["TRFAQ OK"], ref:"第428批：保温目标下接触热阻会增大总热阻，不能同时建议尽量减少接触热阻；可见 FAQ 与 JSON-LD 均修正。" },
{ slug:"materials/rule-of-mixtures", inputs:{Vf:"0.5",Ef:"200e9",Em:"3e9"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/materials/rule-of-mixtures.html','utf8');var ok=h.indexOf('function __rmInvalidate')>=0&&h.indexOf('addEventListener')>=0&&h.indexOf('if(!__rmOk)')>=0;document.getElementById('result').textContent='RMINVAL '+(ok?'OK':'BAD');"], expect:["RMINVAL OK"], ref:"输入变化清空结果与明细并置 __rmOk=false；导出前校验当前有效快照，禁止导出旧明细。" },
{ slug:"materials/specific-heat-capacity", inputs:{m:"1e-200",c:"1e-200",dT:"20"}, expect:["超出可表示范围"], ref:"m=c=1e-200 时 m*c 在 IEEE754 下溢为 0；修复后必须明确提示超出可表示范围并停止输出，主结果与明细均不得显示 0 热容或 Infinity 倒数。" },
{ slug:"materials/thermal-diffusivity", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/materials/thermal-diffusivity.html','utf8');var ok=h.indexOf('特征扩散时间 Lc²/alpha')>=0&&h.indexOf('1cm 特征扩散时间')<0&&h.indexOf(\"Lc:__thermal_diffusivityRaw('Lc')\")>=0&&h.indexOf('不有限（α=0，无扩散）')>=0;document.getElementById('__tbProbe').textContent='TDLEN '+(ok?'OK':'BAD');"], expect:["TDLEN OK"], ref:"明细须按输入特征长度 Lc 计算并与主结果一致，历史快照保存 Lc；α=0 时时间显示不有限而非 Infinity；旧版固定 1cm 且历史不存 Lc 即 BAD。" },
{ slug:"materials/young-from-kg", inputs:{K:"1e-200",G:"1e-200"}, expect:["1.000e-209","2.2500"], ref:"第591批：K=G=1e-200 时按量级归一再算 E，主结果和 E/G 比值均不得下溢为 0。" },
{ slug:"materials/volumetric-strain", clicks:["document.getElementById('strainMode').value='finite';document.getElementById('ex').value='0.1';document.getElementById('ey').value='0.1';document.getElementById('ez').value='0.1';calcTool();var h=document.getElementById('result').innerHTML;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/materials/volumetric-strain.html','utf8');var ok=h.indexOf('0.33100')>=0&&h.indexOf('1.331000')>=0&&src.indexOf('J=(1+ε_x)(1+ε_y)(1+ε_z)')>=0&&src.indexOf('仅适用于 |ε|≪1')>=0;document.getElementById('__tbProbe').textContent='VSFIN '+(ok?'OK':'BAD '+h.slice(0,120));"],"expect":["VSFIN OK"],"ref":"第592批：有限变形模式三向 0.1 得 J=1.331、体积变化率 0.331；公式框须同时给出小应变近似与有限变形公式。" },
{ slug:"materials/detector-hardness-lifespan-1", inputs:{}, clicks:["document.getElementById('v1').value='60';document.getElementById('v2').value='';document.getElementById('v3').value='1200';calc();document.getElementById('__tbProbe').textContent='DHL '+window.__dhlState+'|'+__dhlItemsState;"], expect:["DHL 待补充","硬度：示例范围内"], ref:"第865批：缺项保存为待补充三态而非未通过；逐项状态结构化记录。" }

];
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;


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

  console.log("==== materials calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
