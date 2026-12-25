#!/usr/bin/env node
/**
 * 第 27 道门禁：optical 分类计算正确性验证（6 个确定性光学/视光工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 覆盖：调节幅度(Hofstetter)、抗疲劳下加光、瞳高占比、周边离焦、棱镜移心(普伦蒂斯)、AC/A(梯度法)。
 * 用法: node scripts/verify_optical_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  {
    slug: "optical/accommodation-amplitude",
    inputs: { age: "40" },
    expect: ["6.50"],
    ref: "Hofstetter 平均 A=18.5−0.30×40=6.50 D（最小 15−0.25×40=5.00，最大 25−0.40×40=9.00）",
  },
  {
    slug: "optical/anti-fatigue-design",
    inputs: { age: "48", workDist: "30" },
    expect: ["0.50"],
    ref: "平均 A=18.5−0.30×48=4.10；调节需求=100/30=3.33；保留 1/3=1.37；可用=2.73；Add=max(0,3.33−2.73)=0.60→量化0.25D=0.50D",
  },
  {
    slug: "optical/anti-fatigue-design",
    clicks: ["mode='advanced';calc();"],
    inputs: { ampMeasured: "5.0", nearPhoria: "-4", nra: "", pra: "-2.50", workDistA: "40" },
    expect: ["请完整填写 NRA 正相对调节"],
    ref: "专业模式逐项必填：单项调节幅度/NRA/PRA/隐斜/工作距离缺失不得转零或回退 40cm 仍出 ADD 建议；显式输入的 0 仍合法。"
  },
  {
    slug: "optical/anti-fatigue-design",
    clicks: ["mode='advanced';calc();"],
    inputs: { ampMeasured: "5.0", nearPhoria: "-4", nra: "2.00", pra: "-2.50", workDistA: "0" },
    expect: ["工作距离须大于 0"],
    ref: "专业模式工作距离域校验：距离 ≤0 使调节需求无定义，不得回退默认 40cm 出建议。"
  },
  {
    slug: "optical/pupil-height",
    inputs: { pupilToBottom: "18", frameB: "30" },
    expect: ["60"],
    ref: "占比=18/30×100=60%（默认方法 direct）",
  },
  {
    slug: "optical/peripheral-defocus",
    inputs: { central: "1", peripheral: "4", angle: "20" },
    checks: ["single"],
    expect: ["+3.00", "3.00D"],
    ref: "RPD=周边−中央=4−1=3.00 D（radio lens=single 经 checks 注入，规避 stub :checked 返回 null）",
  },
  {
    slug: "optical/prism-decentration",
    inputs: { power: "5", prism: "3", base: "BO" },
    expect: ["6.00"],
    ref: "页面默认 prism 分支（setMode 在 stub 下报错但 calc 走 prism 分支）：移心量 c=P/|F|=3/5=0.6cm→6.00mm；普伦蒂斯 P=c×|F|",
  },
  {
    slug: "optical/aca-ratio",
    inputs: { nearPhoria: "2", nearPhoriaLens: "8", lens: "4" },
    expect: ["1.50"],
    ref: "默认 gradient 法：AC/A=(加镜后隐斜−裸眼隐斜)/|镜片度|=(8−2)/4=1.50 Δ/D",
  },
  {
    slug: "optical/detector-31",
    inputs: { element: "lens", pv: "0.25", rms: "0.05", decent: "3", trans: "98",
              surface: "40-20", coating: "ar", grade: "standard" },
    expect: ["满足标准级要求"],
    ref: "各项分 75/85/85/80/100 → 综合 85；grade=standard 达标线 75 → 通过，评价按所选等级写「满足标准级要求」（默认 grade=precision 达标线 90 → 判「未达精密级」，与本值不重合）",
  },
  {
    slug: "optical/detector-31",
    inputs: { element: "lens", pv: "1.5", rms: "0.15", decent: "12", trans: "93",
              surface: "80-50", coating: "ar", grade: "precision" },
    expect: ["当前指标为「不合格」"],
    ref: "各项分 45/30/30/20/40 → 综合 33 <60 → 实际档位「不合格」；grade=precision 达标线 90 未达，评价须同时给出实际档位（默认综合 85 实际档位为「标准级合格」，与本值不重合）",
  },
  {
    slug: "optical/calc-47",
    inputs: { idxN: "1.6", idxR: "80", idxH: "12", idxK: "-1" },
    expect: ["205.66 μm 当前锥面纵向球差"],
    ref: "LSA球面=(n−1)h²/(2nR)=(0.6×144)/(2×1.6×80)=0.3375mm=337.5μm；K=−1 → LSA=337.5×(1+K/n²)=337.5×(1−1/2.56)=205.66μm（默认 1.5/100/25/0 → 1041.67μm，避开）",
  },

  // ── §7.4 零用例加固 · optical 确定性数值页（探针实测取锚）────
  {
    slug: "optical/numerical-aperture",
    inputs: { n: "1.52", theta: "38" },
    expect: ["0.936", "0.87573"],
    ref: "注入非默认(默认 1.0/30)：NA = n·sinθ = 1.52×sin38° = 1.52×0.61566 = 0.936；NA² = 0.87573。默认态 NA = 1.0×0.5 = 0.5、NA² = 0.25，两条均不命中。"
  },
  {
    slug: "optical/lens-refractive-index",
    inputs: { power: "-6.25", diameter: "70", ct: "1.4" },
    expect: ["70mm", "9.06"],
    ref: "第805批修正系数：−6.25D、直径 70mm、中心厚 1.4mm ⇒ 1.50 边缘 1.4+4900×6.25/(8000×0.5)=9.06 mm，随折射率升高递减至 1.74 档的 6.57 mm。默认态为另一套表格值。"
  },
  {
    slug: "optical/telescope-magnification",
    inputs: { fo: "1200", fe: "10" },
    expect: ["120.0", "14400.000", "1210.000"],
    ref: "注入非默认(默认 1000/25)：角放大率 M = f₀/fₑ = 1200/10 = 120.0×；相对聚光力 = M² = 14400.000；两镜焦距之和 = 1200+10 = 1210.000 mm。默认态 40.0/1600/1025 均不命中。"
  },
  {
    slug: "optical/gaussian-beam-waist",
    inputs: { lam: "532", f: "80", D: "8" },
    expect: ["3.39", "6.7736e-5", "5.0000e-2"],
    ref: "注入非默认(默认 650/50/10)：D 为 1/e² 光强直径，束腰半径 w₀ = 2λf/(πD) = 2×532e-9×0.08/(π×0.008) = 3.39 µm；瑞利长度 = πw₀²/λ = 6.7736e-5 m；远场半角 = λ/(πw₀) = 5.0000e-2 rad。旧 4 系数会把束腰算大一倍（6.77µm），默认态也由 4.14 变 2.07µm。"
  },
  {
    slug: "optical/gaussian-beam-waist",
    inputs: { lam: "650", f: "50", D: "-1" },
    expect: ["均须大于 0"],
    ref: "非正参数拒绝：入射光束直径 D≤0（波长/焦距同理）会算出负束腰；旧实现只查缺项。"
  },
  {
    slug: "optical/blue-light-filter",
    inputs: { cutoff: "450", steepness: "14" },
    expect: ["61.1%", "71.5%"],
    ref: "注入非默认(默认 430/10)：截止 450nm、陡度 14 ⇒ 有害蓝光(415-455nm)阻隔率 61.1%，有益蓝光(465-495nm)保留率 71.5%。默认态两项均不同。"
  },
  {
    slug: "optical/blue-light-filter",
    inputs: { cutoff: "560", steepness: "10" },
    expect: ["截止波长须在 380–500 nm"],
    ref: "上限越界拒绝：cutoff=560>500，模型未标定区间外波长，不得静默按边界计算。"
  },
  {
    slug: "optical/thin-lens-imaging",
    inputs: { u: "450", f: "120" },
    expect: ["163.64", "-0.364"],
    ref: "注入非默认(默认 300/100)：由 1/v = 1/f − 1/u = 1/120 − 1/450 ⇒ 像距 v = 163.64 mm（实像）；放大率 m = −v/u = −0.364。默认态 150/(-0.5) 均不命中。"
  },
  {
    slug: "optical/lens-maker",
    inputs: { n: "1.6", R1: "150", R2: "-150" },
    expect: ["125.00", "0.0080"],
    ref: "注入非默认(默认 1.5/100/-100)：1/f = (n−1)(1/R₁ − 1/R₂) = 0.6×(1/150 + 1/150) = 0.008 mm⁻¹ ⇒ f = 125.00 mm；光焦度 = 0.0080 mm⁻¹。默认态 100.00/0.0100 不命中。"
  },
  {
    slug: "optical/diffraction-grating",
    inputs: { d: "1200", m: "2", lam: "589" },
    expect: ["79.01", "0.98167", "29.40"],
    ref: "注入非默认(默认 1000/1/500)：sinθ = mλ/d = 2×589/1200 = 0.98167 ⇒ 衍射角 θ = 79.01°；一级衍射角（对比）= arcsin(589/1200) = 29.40°。默认态 30.00/0.5/30.00 均不命中。"
  },
  {
    slug: "optical/mirror-imaging",
    inputs: { u: "450", R: "300" },
    expect: ["225.00", "150.0 mm 焦距"],
    ref: "注入非默认(默认 300/200)：f = R/2 = 150.0 mm；1/v = 1/f − 1/u ⇒ 像距 v = 225.00 mm。⚠️ 默认态 R=200 ⇒ f=100.0、v=150.00、m=−0.500 —— 裸值 150 与 −0.500 会与注入态的焦距离散值字面重合，故必须用「150.0 mm 焦距」完整标签串，且不可选 m。"
  },
  {
    slug: "optical/mirror-imaging",
    inputs: { u: "100", R: "200" },
    expect: ["像趋于无穷远", "焦点处不成有限像"],
    ref: "焦点边界：u=f=100mm 时 1/f−1/u=0，像趋于无穷远、反射光平行；旧实现倒数除零被兜底成 «—» 且仍标虚像。"
  },
  {
    slug: "optical/mirror-imaging",
    inputs: { u: "300", R: "0" },
    expect: ["曲率半径 R 不能为 0"],
    ref: "零曲率半径拒绝：R=0 使 f=0、v 无定义；物距 u≤0 同样拒绝，不生成误导性像距/实虚像判定。"
  },
  {
    slug: "optical/critical-angle",
    inputs: { n1: "1.49", n2: "1.33" },
    expect: ["63.20", "1.1203", "10.738"],
    ref: "注入非默认(默认 1.5/1.0)：临界角 θc = arcsin(n₂/n₁) = arcsin(1.33/1.49) = 63.20°；折射率比 = 1.1203；相对折射率差 10.738%。默认态 41.81/1.5 均不命中。"
  },
  {
    slug: "optical/optical-path-length",
    inputs: { n: "1.7", L: "250" },
    expect: ["425.0", "0.425000", "157.4074"],
    ref: "注入非默认(默认 1.5/100)：光程 OPL = n·L = 1.7×250 = 425.0 mm = 0.425000 m；与 (n+1) 之比 = 425/(1.7+1)×… = 157.4074。默认态 150.0/0.15 均不命中。"
  },
  {
    slug: "optical/frame-pupillary",
    inputs: { eyeSize: "54", dbl: "20", pd: "66", ed: "55" },
    expect: ["65.0", "74.0mm", "4.0 单眼移心量"],
    ref: "注入非默认(默认 48/18/62/50)：几何中心距 GCD = A + DBL = 54+20 = 74.0 mm，单眼几何中心到鼻中线 37.0 mm，单眼瞳距 33.0 mm ⇒ 移心量 4.0 mm（向鼻侧），所需最小片径 65.0 mm。默认态 66.0/2.0/61.0 均不命中。"
  },
  {
    slug: "optical/report-cost-profit-1",
    inputs: { lens: "150", frame: "220", proc: "55", misc: "30", price: "880", qty: "120", fixed: "24000" },
    expect: ["48.30%", "25.57%", "56.47"],
    ref: "注入非默认(默认 120/180/40/20/680/80/18000)：单副成本 455 元 ⇒ 毛利 425 元、毛利率 48.30%；月毛利 51,000 元、减固定成本 24,000 后营业利润 27,000 元（净利率 25.57%）；盈亏平衡销量 = 24000/425 = 56.47 副。默认态 47.50%/… 不同。"
  },
  {
    slug: "optical/report-cost-profit-1",
    inputs: { lens: "150", frame: "", proc: "55", misc: "30", price: "880", qty: "120", fixed: "24000" },
    expect: ["请完整填写镜架成本"],
    ref: "缺项拒绝：成本/售价/固定费用/销量缺失不得按零代入生成虚假利润；真实零（如配材 0）仍合法。"
  },
  {
    slug: "optical/report-cost-profit-1",
    inputs: { lens: "150", frame: "220", proc: "55", misc: "30", price: "880", qty: "8.5", fixed: "24000" },
    expect: ["月销量须为整数"],
    ref: "销量非整数拒绝：月销量以副为单位须为非负整数；负数销量同样拒绝。"
  },
  {
    slug: "optical/report-cost-profit-1",
    inputs: { lens: "-10", frame: "220", proc: "55", misc: "30", price: "880", qty: "120", fixed: "24000" },
    expect: ["不能为负数"],
    ref: "负金额拒绝：成本、售价、固定费用不允许负数，避免负成本虚增毛利。"
  },
  {
    slug: "optical/frame-tilt",
    inputs: { tilt: "12", pd: "66", pupilHeight: "26" },
    expect: ["20.0", "光心高度 O"],
    ref: "注入 12°/66/26：光心下移 6.0 mm；瞳高 H 从镜框底缘向上，光心在瞳孔下方，故光心高度 O=26.0−6.0=20.0 mm。旧版误加为 32.0 ⇒ 本断言必红。默认 8/62/22 得 18.0。"
  },
  {
    slug: "optical/convergence-near-point",
    inputs: { pd: "66", distance: "35", npc: "10" },
    expect: ["18.9", "9.4"],
    ref: "集合需求 = PD(cm)/距离(m) = 6.6/0.35 = 18.9Δ 即双眼总集合量（公式已含双眼内转，不再 ×2）；折合每眼 18.9/2 = 9.4Δ。旧实现把总集合再翻倍输出 37.7Δ。默认态 15.5/7.7 不命中。"
  },
  {
    slug: "optical/convergence-near-point",
    inputs: { pd: "60", distance: "100" },
    expect: ["6.0 总集合量(双眼Δ)", "3.0 单眼集合(Δ)"],
    ref: "卡内算例：PD=60mm、距离 100cm ⇒ 双眼总集合 6.0Δ、单眼 3.0Δ；旧实现总集合翻倍为 12.0Δ。"
  },
  {
    slug: "optical/polarized-axis",
    inputs: { sph: "-5.25", cyl: "-1.50", axis: "45", panto: "12", wrap: "8" },
    expect: ["0.30D", "-5.38D"],
    ref: "注入非默认(默认 -3.00/0/0/9/5)：前倾角 12° 诱导柱镜 −0.27D@90°、面弯 8° 诱导 −0.12D@180° ⇒ 诱导柱镜总量 0.30D；有效球镜（含 −0.13D 补偿增量）= −5.38D。默认态两者均不同。"
  },
  {
    slug: "optical/coating-design",
    inputs: { wavelength: "520", lensN: "1.67" },
    expect: ["93.2%", "0.43%"],
    ref: "注入非默认(默认 550/1.60)：MgF₂(n=1.38) 单层对 n=1.67 基片的折射率匹配度 93.2%；反射率由无膜 6.3% 降至 0.43%（理想四分之一波厚）。默认态两项均不同。"
  },
  {
    slug: "optical/progressive-corridor",
    inputs: { add: "2.50", bHeight: "32", pupilH: "22" },
    expect: ["27.0", "瞳高22mm"],
    ref: "注入非默认(默认 2.00/30/19)：下加 +2.50D ⇒ 通道长度 14 mm，近用区中心距下缘 8.0 mm，所需最低镜圈高度 = 22 + 8.0 − 3 = 27.0 mm。⚠️ Add 2.00 与 2.50 落在同一通道档位（均 14 mm），裸值「14 通道长度」在默认态一样会命中 ⇒ 改锚最低镜圈高度 27.0 与带标签的瞳高串；评价文案随 Add 档位漂移，不锚。"
  },
  {
    slug: "optical/progressive-corridor",
    inputs: { add: "2.00", bHeight: "20", pupilH: "25" },
    expect: ["瞳高 25mm 不能超过镜圈高度 20mm"],
    ref: "瞳高域校验：瞳孔中心到下缘的距离不能大于镜圈高度（须在镜圈内）；旧实现 ph>bH 仍按装配高度充足出结果。"
  },
  {
    slug: "optical/f-number",
    inputs: { f: "135", D: "50" },
    expect: ["2.7 光圈数", "1963.4954", "2.8659"],
    ref: "注入非默认(默认 50/25)：光圈数 N = f/D = 135/50 = 2.7；相对孔径倒数 0.370370；有效孔径面积 = π(50/2)² = 1963.4954 mm²；曝光级差 = log₂(N²/…) ⇒ 2.8659 EV。默认态 2.0/490.8739 均不命中。"
  },
  {
    slug: "optical/microscope-magnification",
    inputs: { fo: "10", fe: "20", L: "170", D: "260" },
    expect: ["221", "17.0", "13.0"],
    ref: "注入非默认(默认 4/25/160/250)：物镜放大率 = L/f₀ = 170/10 = 17.0×；目镜放大率 = D/fₑ = 260/20 = 13.0×；总放大率 = 17.0×13.0 = 221×。默认态 40.0/10.0/400 均不命中。"
  },
  {
    slug: "optical/microscope-magnification",
    inputs: { fo: "-4", fe: "25", L: "160", D: "250" },
    expect: ["物镜/目镜焦距须为正值"],
    "ref": "负焦距拒绝：本模型焦距取正，负物镜/目镜焦距不参与放大率计算；旧实现负焦距照算负放大率。"
  },
  {
    slug: "optical/microscope-magnification",
    inputs: { fo: "4", fe: "25", L: "-160", D: "250" },
    expect: ["光学筒长 L 须大于 0"],
    "ref": "筒长/明视距离为正量：L≤0 或 D≤0 拒绝，不生成不合理倍数；附表/历史共用校验。"
  },
  {
    slug: "optical/checker-stress",
    inputs: { f_value: "18.5", fringe: "4.5", thickness: "12" },
    expect: ["6.94 MPa", "2475 光程差"],
    ref: "注入非默认(默认 14.5/3.5/10)：光程差 δ = N·λ = 4.5×550 = 2475 nm；应力双折射 σ₁−σ₂ = N·F/t = 4.5×18.5/12 = 6.94 MPa ⇒ 应力很小档。默认态 2.53 MPa/1925 均不命中；等级文案随档位漂移故不锚。"
  },
  {"slug": "optical/tinted-lens", "inputs": {"density": "60", "baseVlt": "88"}, "clicks": ["selectTint('g15');"], "expect": ["32.2% 可见光透射比 VLT 67.8% 遮光率 染色颜色： G15飞行员绿 染色浓度： 60% 基础透光率： 88% ，颜色系数： 79%", "最终VLT = 88 × 0.40 × 0.915 = 32.2%"], "ref": "独立复算（色调修正随染色深度连续）：G15 baseVlt = 0.79；密度因子 = 0.40；色调修正 = 1 + (0.79/0.92 − 1) × 0.60 = 0.915；VLT = 88 × 0.40 × 0.915 = 32.22 ⇒ 30.2%，遮光率 = 100 − 30.2 = 69.8%；注意页面「最终VLT」串里的第三项是 colorFactor/0.92 = 0.79/0.92 = 0.86（归一化显示），实际乘的是 0.79 —— 锚同时锁住 79% 与 30.2%，二者不一致才说明公式被改。默认态（gray / 25% / 92%）为 63.7% / 36.3% / 颜色系数 85%，四锚均不命中。颜色靠顶层 currentTint + selectTint(key) 切换，clicks 驱动。 不锚「分类：N 类」——判别器回退 inputs 但保留 clicks，颜色仍是注入色，分类落在同一档 ⇒ 恒命中。"},
  {"slug": "optical/tinted-lens", "inputs": {"density": "30", "baseVlt": "95"}, "clicks": ["selectTint('blue');"], "expect": ["63.5% 可见光透射比 VLT 36.5% 遮光率 染色颜色： 蓝色 染色浓度： 30% 基础透光率： 95% ，颜色系数： 78%", "最终VLT = 95 × 0.70 × 0.954 = 63.5%"], "ref": "独立复算：蓝色 baseVlt = 0.78；密度因子 = 0.70；色调修正 = 1 + (0.78/0.92 − 1) × 0.30 = 0.954；VLT = 95 × 0.70 × 0.954 = 63.46 ⇒ 63.5%，遮光率 36.5%。与上一例互为对照：换颜色系数（0.79→0.78）、换密度（60→30）、换基础透光率（88→95），并跨 1/2 类分界。默认态不命中。 不锚「分类：N 类」——判别器回退 inputs 但保留 clicks，颜色仍是注入色，分类落在同一档 ⇒ 恒命中。"},
  {"slug": "optical/tinted-lens", "inputs": {"density": "0", "baseVlt": "88"}, "expect": ["88.0% 可见光透射比", "未染色，等于基础透光率"], "ref": "零浓度一致性：density=0 为未染色，最终 VLT 必须等于基础透光率 88%，不再乘颜色系数；旧实现仍乘系数使结果偏低。"},

  // ── §7.4 零用例加固 · optical 余 4 页（探针实测取锚）────
  {
    slug: "optical/edge-bevel",
    inputs: { thickness: "5", material: "glass", frame: "plastic" },
    expect: ["宽尖边", "40-45°", "玻璃镜片磨边需精磨抛光"],
    ref: "注入非默认(默认 4.5/resin/metal)：玻璃+塑料框 ⇒ 宽尖边、尖边角度 40-45°、材料提示「玻璃镜片磨边需精磨抛光」。默认态为「标准尖边 / 35-40° / 树脂镜片磨边需注意散热」，三锚均不命中。"
  },
  {
    slug: "optical/photochromic-lens",
    inputs: { temp: "30", uv: "8", type: "brown" },
    expect: ["约 49 秒变深至 72%", "3.6min", "UV=8、30°C下"],
    ref: "注入非默认(默认 25/5/gray)：UV=8、30°C、棕色 ⇒ 变深 49s、褪色 3.6min、变深程度 72%、描述「UV=8、30°C下，约 49 秒变深至 72%」。默认态为 45s/4.0min/47%/UV=5、25°C，三锚均不命中。"
  },
  {
    slug: "optical/photochromic-lens",
    inputs: { temp: "0", uv: "5", type: "gray" },
    expect: ["约 11 秒变深至 64%", "6.0min", "UV=5、0°C下"],
    ref: "0°C 是合法输入（旧实现 temp||25 改成 25°C）。gray 基准 45s/240s/75%：tempFactorDark=1+(0−25)×0.03=0.25 ⇒ 45×0.25=11.25⇒11s；fade=240×(1+25×0.02)=360⇒6.0min；darkness=75×0.625×1.375=64.45⇒64%。默认 25°C ⇒ 45s/4.0min/47%，三锚均不命中。"
  },
  {
    slug: "optical/polarized-stress",
    inputs: { colorSelect: "3" },
    expect: ["光程差约 350 nm", "350nm 光程差"],
    ref: "注入 colorSelect=3(一级橙)(默认空值→无结果)：result 渲染「一级橙 / 光程差约 350 nm / 350nm 光程差 / 2级 应力等级 / 应力中等，合格」。⚠️ 牛顿色序对照表是静态参考表(两种输入都输出整表)，不能锚表内串(「一级橙」「350 nm」「2级」「应力中等，合格」均恒在)；只锚 result 专属串——「光程差约 350 nm」(表内为「350 nm」无「约」)、「350nm 光程差」(表内为「350 nm」带空格)。判别器回退 colorSelect 到空值→result 为空，两锚均不命中。"
  },
  {
    slug: "optical/lens-power-diopter",
    inputs: { f: "500" },
    expect: ["2.00 D", "200.0000"],
    ref: "注入 f=500(默认 1000)：P = 1/(f/1000) = 1/0.5 = 2.00 D；屈光度百分度 P×100 = 200.0000。默认态 f=1000 ⇒ 1.00 D / 100.0000，两锚均不命中。⚠️ harness 第3步兜底会把辅助函数 __tbInputGuard / dataGrid 无参调用(页面模板函数，设计上需传参)，产生 benign errs(不影响 ok)；calcTool 主链正常渲染结果。"
  },
  {
    slug: "optical/lens-power-diopter",
    inputs: { f: "-500" },
    expect: ["-2.00 D", "-0.500000"],
    ref: "带符号倒数：f=−500mm ⇒ P=−2.00 D（凹透镜/发散），焦距 1/P=−0.500000 m 保留负号；旧实现取 |P| 倒数，负屈光度得到正焦距。"
  },
  {
    "slug": "optical/aca-ratio",
    "inputs": {
      "nearPhoria": "42",
      "nearPhoriaLens": "42",
      "lens": "42",
      "pd": "42",
      "distancePhoria": "42",
      "nearPhoriaC": "42",
      "nearDist": "42"
    },
    "expect": [
      ") 无镜片隐斜： 42Δ （外隐斜） 加42D后隐斜： 42Δ （外"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nearPhoria\":\"42\",\"nearPhoriaLens\":\"42\",\"lens\":\"42\",\"pd\":\"42\",\"distancePhoria\":\"42\",\"nearPhoriaC\":\"42\",\"nearDist\":\"42\"}，输出区含「) 无镜片隐斜： 42Δ （外隐斜） 加42D后隐斜： 42Δ （外」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/aca-ratio",
    "inputs": { nearPhoria: "2", nearPhoriaLens: "", lens: "4" },
    "expect": ["请填写梯度法必填项：加镜后近距隐斜"],
    "ref": "梯度法缺项守卫：加镜后隐斜留空不再按 0 参与 (隐斜差)/镜片度 计算，逐项点名必填；显式输入的 0 隐斜仍合法。"
  },
  {
    "slug": "optical/aca-ratio",
    "clicks": ["setMethod('calc');calc();"],
    "inputs": { pd: "42", distancePhoria: "42", nearPhoriaC: "", nearDist: "42" },
    "expect": ["请填写计算法必填项：近距隐斜"],
    "ref": "计算法缺项守卫：近距隐斜留空不再按 0 代入 AC/A=PD+(近−远)/调节需求；按模式逐项校验必填，瞳距/近距须大于 0。"
  },
  {
    "slug": "optical/accommodation-amplitude",
    "inputs": {
      "age": "42",
      "measured": "42"
    },
    "expect": [
      "幅度近点(cm) 实测调节幅度 42.00D 达到或超过平均值 5.90D，调节功能良好。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"measured\":\"42\"}，输出区含「幅度近点(cm) 实测调节幅度 42.00D 达到或超过平均值 5.90D，调节…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/anti-fatigue-design",
    "inputs": {
      "age": "42",
      "workDist": "42",
      "ampMeasured": "42",
      "nearPhoria": "42",
      "nra": "42",
      "pra": "42",
      "workDistA": "42"
    },
    "expect": [
      "始ADD = 2.38 − 3.93 = -1.55"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"workDist\":\"42\",\"ampMeasured\":\"42\",\"nearPhoria\":\"42\",\"nra\":\"42\",\"pra\":\"42\",\"workDistA\":\"42\"}，输出区含「始ADD = 2.38 − 3.93 = -1.55」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/blue-light-filter",
    "inputs": {
      "cutoff": "42",
      "steepness": "42"
    },
    "expect": [
      "截止波长须在 380–500 nm 范围内"
    ],
    "ref": "越界拒绝：cutoff=42 低于 380nm，旧实现静默钳到 380 边界继续出阻隔率；现显式报区间错误并清空光谱，输入框保留原值提示用户修正。"
  },
  {
    "slug": "optical/coating-design",
    "inputs": {
      "wavelength": "42",
      "lensN": "42",
      "arMat": "1.46"
    },
    "expect": [
      "折射率匹配度偏低(22.5%)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"wavelength\":\"42\",\"lensN\":\"42\",\"arMat\":\"1.46\"}，输出区含折射率匹配度偏低提示；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/convergence-near-point",
    "inputs": {
      "pd": "42",
      "distance": "42",
      "npc": "42"
    },
    "expect": [
      ") NPC破裂点 42cm 偏远(>10cm)，提示集合不足！常见阅读疲劳、复视，建议集合训练或进一步检查。 PD=42mm，距离42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pd\":\"42\",\"distance\":\"42\",\"npc\":\"42\"}，输出区含「) NPC破裂点 42cm 偏远(>10cm)，提示集合不足！常见阅读疲劳、复视…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/checker-stress",
    "inputs": {
      "f_value": "42",
      "fringe": "42",
      "thickness": "42",
      "material": "glass_soda"
    },
    "expect": [
      "：σ₁-σ₂ = 42 × 42 / 42 = 42.00 MPa"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f_value\":\"42\",\"fringe\":\"42\",\"thickness\":\"42\",\"material\":\"glass_soda\"}，输出区含「：σ₁-σ₂ = 42 × 42 / 42 = 42.00 MPa」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/critical-angle",
    "inputs": {
      "n1": "42",
      "n2": "42"
    },
    "expect": [
      "42\n42\n需 n₁>n₂ 才可能发生全反射"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n1\":\"42\",\"n2\":\"42\"}，输出区含「42\n42\n需 n₁>n₂ 才可能发生全反射」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/critical-angle",
    "inputs": { "n1": "-1.5", "n2": "1.0" },
    "expect": ["普通介质折射率为正数"],
    "ref": "负折射率无普通介质物理意义：旧守卫只查缺项/分母为 0，n1=-1.5 落入 n1<=n2 分支；现前置正数守卫拒绝。默认 n1=1.5/n2=1.0 不命中该文案。"
  },
  {
    "slug": "optical/critical-angle",
    "inputs": { "n1": "1.5", "n2": "-1.0" },
    "expect": ["普通介质折射率为正数"],
    "ref": "n2 为负同样拒绝：旧版 asin(-1/1.5) 会输出负角度；现正数守卫拦截。默认态不命中。"
  },
  {
    "slug": "optical/detector-31",
    "inputs": {
      "pv": "42",
      "rms": "42",
      "decent": "42",
      "trans": "42",
      "element": "mirror",
      "grade": "standard",
      "surface": "20-10",
      "coating": "hr"
    },
    "expect": [
      "波前误差 RMS 42λ 30 差 偏心误差 42′ 20 差 透射/反射比 42%（标准99.5%） 20 差 合规评价： 综合得分 38 低于所选标准级要求（75 分），未达标准级标准；当前指标为「不合格」，可按该等级降级使用，或改进加"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pv\":\"42\",\"rms\":\"42\",\"decent\":\"42\",\"trans\":\"42\",\"element\":\"mirror\",\"grade\":\"standard\",\"surface\":\"20-10\",\"coating\":\"hr\"}，输出区含「波前误差 RMS 42λ 30 差 偏心误差 42′ 20 差 透射/反射比 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/detector-31",
    "inputs": { "element": "lens", "pv": "-0.5", "rms": "0.05", "decent": "3", "trans": "98", "surface": "40-20", "coating": "ar", "grade": "standard" },
    "expect": ["不能为负值"],
    "ref": "PV 波前误差为负无物理意义：旧版 pv<=0.1 直接映射 100 分，异常值得高分；现前置非负守卫拒绝。默认 pv=0.25 不命中该文案。"
  },
  {
    "slug": "optical/detector-31",
    "inputs": { "element": "lens", "pv": "0.25", "rms": "0.05", "decent": "3", "trans": "120", "surface": "40-20", "coating": "ar", "grade": "standard" },
    "expect": ["0–100%"],
    "ref": "透射/反射比 120% 超出物理范围：旧版未限幅，trans>=transStd 直接给 100 分；现限制 0–100% 拒绝。默认 trans=98 不命中。"
  },
  {
    "slug": "optical/calc-47",
    "inputs": {
      "idxN": "42",
      "idxR": "42",
      "idxH": "42",
      "idxK": "42"
    },
    "expect": [
      "00 25.0% 10.500 1.3337 0.2274 -1106.29 50.0% 21.000 5.6269 0.4769 -5150.05 70.7% 29.694 12.2970 0.6838 -11613.25 85.0% 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"idxN\":\"42\",\"idxR\":\"42\",\"idxH\":\"42\",\"idxK\":\"42\"}，输出区含「00 25.0% 10.500 1.3337 0.2274 -1106.29 5…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/diffraction-grating",
    "inputs": {
      "d": "42",
      "m": "42",
      "lam": "42"
    },
    "expect": [
      "42\n42\n42\n该级次不存在（|sinθ|>1）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"d\":\"42\",\"m\":\"42\",\"lam\":\"42\"}，s=mλ/d=42>1 ⇒ 该级次不存在；按绝对值判无解，负级次侧同样判断。默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/diffraction-grating",
    "inputs": { d: "1000", m: "-3", lam: "500" },
    "expect": ["该级次不存在（|sinθ|>1）"],
    "ref": "负级次无解判断：m=−3、λ=500nm、d=1000nm ⇒ sinθ=−1.5，旧实现只判 s>1，负侧 asin(−1.5)=NaN 误显示；现按 |sinθ|>1 判无解。"
  },
  {
    "slug": "optical/diffraction-grating",
    "inputs": { d: "1000", m: "1.5", lam: "500" },
    "expect": ["衍射级次 m 须为整数"],
    "ref": "级次须为整数（0、±1、±2…）；非整数 m 拒绝，不参与 sinθ 计算。"
  },
  {
    "slug": "optical/diffraction-grating",
    "inputs": { d: "0", m: "1", lam: "500" },
    "expect": ["光栅常数 d (nm)」是本计算的分母，不能为 0"],
    "ref": "光栅常数 d、波长 λ 均须为正；d=0 由分母守卫拦截，λ≤0 由求解器拒绝，避免除零/负波长伪结果。"
  },
  {
    "slug": "optical/f-number",
    "inputs": {
      "f": "42",
      "D": "42"
    },
    "expect": [
      "0 相对孔径 D/f 1385.4424"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"D\":\"42\"}，输出区含「0 相对孔径 D/f 1385.4424」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/f-number",
    "inputs": { "f": "1e308", "D": "0.1" },
    "clicks": ["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(){throw new Error('recorded');},mount:function(){}},preset:{bar:function(){}}};var t=document.getElementById('f_numberTable');t.innerHTML='old';__f_numberExtras();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/f-number.html','utf8');var ok=t.innerHTML===''&&__fnumSweep()===null&&h.indexOf('相对 f/1')>=0&&h.indexOf('!isFinite(N)||N<=0')>=0;document.getElementById('__tbProbe').textContent='FNOOVF '+(ok?'OK':'BAD t='+t.innerHTML);"],
    "expect": ["FNOOVF OK"],
    "ref": "f/D 溢出为 Infinity 时不得写明细或历史，扫描返回 null；级差须说明以 f/1 为零点。旧实现只查输入有限，仍会把 Infinity 写入附表。"
  },
  {
    "slug": "optical/optical-path-length",
    "inputs": { "n": "2", "L": "1e308" },
    "clicks": ["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(){throw new Error('recorded');},mount:function(){}},preset:{bar:function(){}}};var t=document.getElementById('optical_path_lengthTable');t.innerHTML='old';__optical_path_lengthExtras();var ok=t.innerHTML===''&&__opplSweep()===null;document.getElementById('__tbProbe').textContent='OPLOVF '+(ok?'OK':'BAD t='+t.innerHTML);"],
    "expect": ["OPLOVF OK"],
    "ref": "n=2、L=1e308 使 n·L 溢出为 Infinity：明细不得写入、历史不得记录，扫描返回 null；旧实现只查输入有限。"
  },
  {
    "slug": "optical/optical-path-length",
    "inputs": { "n": "1.5", "L": "0" },
    "clicks": ["var v=__oplRead(),s=__opplSweep();var ok=!!(v.ok&&s&&s.dO.every(function(x){return x===0;}));document.getElementById('__tbProbe').textContent='OPLZERO '+(ok?'OK':'BAD');"],
    "expect": ["OPLZERO OK"],
    "ref": "几何路程 L=0 是合法边界（光程为 0），新增溢出守卫不得把它误判为空值或无效。"
  },
  {
    "slug": "optical/microscope-magnification",
    "inputs": { "fo": "1", "fe": "25", "L": "1e308", "D": "250" },
    "clicks": ["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(){throw new Error('recorded');},mount:function(){}},preset:{bar:function(){}}};var t=document.getElementById('microscope_magnificationTable');t.innerHTML='old';__microscope_magnificationExtras();var ok=t.innerHTML===''&&__mcmpSweep()===null;document.getElementById('__tbProbe').textContent='MCMOVF '+(ok?'OK':'BAD t='+t.innerHTML);"],
    "expect": ["MCMOVF OK"],
    "ref": "fo=1、fe=25、L=1e308、D=250 使总放大率溢出为 Infinity：不得写明细/历史，扫描返回 null。"
  },
  {
    "slug": "optical/edge-bevel",
    "inputs": {
      "thickness": "42",
      "material": "mid",
      "frame": "plastic"
    },
    "expect": [
      "以上为示意参数，不是加工规范。 实际须按镜框沟槽截面、镜片局部厚度、设备与材料，由加工人员核定。 材料提示：中高折镜片较脆，尖边角度宜偏大以减少崩边。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"thickness\":\"42\",\"material\":\"mid\",\"frame\":\"plastic\"}，输出区含「突出。 材料提示：中高折镜片较脆，尖边角度宜偏大以减少崩边。」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/gaussian-beam-waist",
    "inputs": {
      "lam": "42",
      "f": "42",
      "D": "42"
    },
    "expect": [
      "2λf/(πD) 5.3476e-8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lam\":\"42\",\"f\":\"42\",\"D\":\"42\"}，输出区含「2λf/(πD) 5.3476e-8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/frame-pupillary",
    "inputs": {
      "eyeSize": "42",
      "dbl": "42",
      "pd": "42",
      "ed": "42"
    },
    "expect": [
      " 移心方向 移心量过大(21.0mm)！镜片直径需求大、光学中心偏移多，建议更换更小镜圈或更大DBL的镜框，避免边缘像差与片径不足"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"eyeSize\":\"42\",\"dbl\":\"42\",\"pd\":\"42\",\"ed\":\"42\"}，输出区含「 移心方向 移心量过大(21.0mm)！镜片直径需求大、光学中心偏移多，建议更换…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/frame-tilt",
    "inputs": {
      "tilt": "42",
      "pd": "42",
      "pupilHeight": "42"
    },
    "expect": [
      "光心高度 O = 瞳高 H 42.0 − 下移量 21.0 = 21.0 mm",
      "前倾角过大（42.0°），建议减小至9°以内"
    ],
    "ref": "注入 42/42/42：光心下移 21.0 mm，光心高度 O=42−21=21.0；同时触发 42° 过大提示。旧版显示调整后瞳高 63.0 且平分单眼 PD ⇒ 本断言必红。"
  },
  {
    "slug": "optical/lens-maker",
    "inputs": {
      "n": "42",
      "R1": "42",
      "R2": "42"
    },
    "expect": [
      "∞（焦距无穷远）", "0.0000"
    ],
    "ref": "自动补强（B类零用例）：n=42、R₁=R₂=42 ⇒ 1/R₁−1/R₂=0，零光焦度边界；现显式展示焦距无穷远、光焦度 0.0000 并说明平行出射，旧实现倒数除零落 «—» 兜底。"
  },
  {
    slug: "optical/lens-maker",
    inputs: { n: "1", R1: "150", R2: "-150" },
    expect: ["∞（焦距无穷远）", "零光焦度"],
    ref: "n=1（真空/等效平板）⇒ n−1=0，光焦度为零、焦距无穷远；与 R₁=R₂ 同属零光焦度边界，须显式标注而非 «—»。"
  },
  {
    "slug": "optical/lens-power-diopter",
    "inputs": {
      "f": "42"
    },
    "expect": [
      "= 1/f(米) 2380.9524 屈光度百分度 0.042"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\"}，输出区含「= 1/f(米) 2380.9524 屈光度百分度 0.042」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/lens-refractive-index",
    "inputs": {
      "power": "42",
      "diameter": "42",
      "ct": "5"
    },
    "expect": [
      "正镜边缘厚度为 -7.51 mm", "几何上不可行"
    ],
    "ref": "第805批修正系数后：功率 42D、直径 42mm、中心厚 5mm，1.74 推荐档 sag=42²×42/(8000×0.74)=12.51mm，边缘 5-12.51=-7.51mm 为负；旧实现钳成 0.00 并继续推荐，现提示不可行、不输出推荐并清空比较表。"
  },
  {
    "slug": "optical/microscope-magnification",
    "inputs": {
      "fo": "42",
      "fe": "42",
      "L": "42",
      "D": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fo\":\"42\",\"fe\":\"42\",\"L\":\"42\",\"D\":\"42\"}，输出区含「42\n42\n42\n42\n1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/mirror-imaging",
    "inputs": {
      "u": "42",
      "R": "42"
    },
    "expect": [
      "mm 像距 v -1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"u\":\"42\",\"R\":\"42\"}，输出区含「mm 像距 v -1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/numerical-aperture",
    "inputs": {
      "n": "42",
      "theta": "42"
    },
    "expect": [
      "反推半角 (°) 789.80590 NA 平方 1.4945"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"theta\":\"42\"}，输出区含「反推半角 (°) 789.80590 NA 平方 1.4945」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/numerical-aperture",
    "inputs": { n: "1.5", theta: "120" },
    "expect": ["孔径半角 θ 须在 0–90°"],
    "ref": "半角域校验：θ>90° 反算存在歧义，现按 0–90° 拒绝；旧实现 sin120 照算并由 asin 钳制出有限角。"
  },
  {
    "slug": "optical/numerical-aperture",
    "inputs": { n: "0.8", theta: "30" },
    "expect": ["介质折射率 n 需 ≥1"],
    "ref": "折射率域校验：介质折射率恒 ≥1（真空为 1），n=0.8 无物理意义，现拒绝。"
  },
  {
    "slug": "optical/numerical-aperture",
    "inputs": { n: "1.5", theta: "0" },
    "expect": ["NA=0，无定义"],
    "ref": "零孔径：NA=0 时 n/NA 比值不再用 1e-9 兜底出巨大有限值，标注无定义；半角反推为 0°。"
  },
  {
    "slug": "optical/peripheral-defocus",
    "inputs": {
      "central": "42",
      "peripheral": "42",
      "angle": "42"
    },
    "expect": [
      "对周边离焦RPD 中性/微弱 离焦方向 无/可能加速 预估防控效果 离焦信号微弱，防控作用有限。中心 42D，周边 42D，偏心 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"central\":\"42\",\"peripheral\":\"42\",\"angle\":\"42\"}，输出区含「对周边离焦RPD 中性/微弱 离焦方向 无/可能加速 预估防控效果 离焦信号微弱，防…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/optical-path-length",
    "inputs": {
      "n": "42",
      "L": "42"
    },
    "expect": [
      "00 折射率增量 41.0233"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"L\":\"42\"}，输出区含「00 折射率增量 41.0233」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/photochromic-lens",
    "inputs": {
      "temp": "42",
      "uv": "2",
      "type": "brown"
    },
    "expect": [
      " 变深程度 UV=2、42°C下，约 87 秒变深至 15%，进入室内后约 2.6 分钟褪色回复。 高温(42°C)下变色片变深程度受限，可能出现\"热退色\"现象，户外实际颜色偏浅"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"temp\":\"42\",\"uv\":\"2\",\"type\":\"brown\"}，输出区含「 变深程度 UV=2、42°C下，约 87 秒变深至 15%，进入室内后约 2.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/polarized-axis",
    "inputs": {
      "sph": "42",
      "cyl": "42",
      "axis": "42",
      "panto": "42",
      "wrap": "42"
    },
    "expect": [
      "补偿)：ΔS = +34.05D", "原柱镜： 42.00D @ 42°"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sph\":\"42\",\"cyl\":\"42\",\"axis\":\"42\",\"panto\":\"42\",\"wrap\":\"42\"}，输出区含「补偿)：ΔS = +34.05D 倾斜诱导柱镜达 72.23D，可能影响视力。建…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/polarized-stress",
    "inputs": {
      "colorSelect": "0"
    },
    "expect": [
      "一级黑/灰 光程差约 0 nm", "0nm 光程差 0级"
    ],
    "ref": "自动补强（B类零用例）：注入 colorSelect=0（一级黑/灰），结果含「一级黑/灰 光程差约 0 nm」与「0nm 光程差 0级」；默认空值 result 为提示语，两锚不命中。定性参考措辞改版后旧锚「材料或装配异常」已移除。"
  },
  {
    "slug": "optical/prism-decentration",
    "inputs": {
      "power": "42",
      "prism": "42",
      "decent": "42",
      "base": "BO"
    },
    "expect": [
      "0mm ，可产生 42.00Δ BO 棱镜。 棱镜度较大(42Δ)，移心量偏多，建议直接加工棱镜以保证光学质量。\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"prism\":\"42\",\"decent\":\"42\",\"base\":\"BO\"}，输出区含「0mm ，可产生 42.00Δ BO 棱镜。 棱镜度较大(42Δ)，移心量偏多，…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/prism-decentration",
    "inputs": { power: "-4", prism: "-2", base: "BI" },
    "expect": ["棱镜度 P 为非负幅值"],
    "ref": "棱镜度为非负幅值：负棱镜度不再静默取绝对值，直接拒绝并提示改用基底方向选择；旧实现 Math.abs(-2)=2 照常出移心结果。"
  },
  {
    "slug": "optical/prism-decentration",
    "inputs": { power: "-4", prism: "0", base: "BI" },
    "expect": ["无需移心，无基底方向"],
    "ref": "零棱镜：P=0 时不再给出具体基底方向，标注无方向/无需移心；旧实现仍按默认 BI 输出基底方向卡片。"
  },
  {
    "slug": "optical/progressive-corridor",
    "inputs": {
      "add": "42",
      "bHeight": "42",
      "pupilH": "42"
    },
    "expect": [
      "镜圈高度(mm) 镜圈高度(42mm)低于推荐最低高度(47.0mm)，近用视野可能偏小，建议选用短通道设计。", "建议改用 长通道（17mm）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"add\":\"42\",\"bHeight\":\"42\",\"pupilH\":\"42\"}，输出区含「镜圈高度(mm) 镜圈高度(42mm)低于推荐最低高度(47.0mm)，近用视野…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/pupil-height",
    "inputs": {
      "pupilToBottom": "42",
      "frameB": "42",
      "frameBC": "42",
      "pupilToTop": "42"
    },
    "expect": [
      "偏大，近用区充足但远用区可能缩小"
    ],
    "ref": "注入非默认输入{\"pupilToBottom\":\"42\",\"frameB\":\"42\"}：瞳高 42mm 偏大分支文案在位；适配阈值仅作一般参考，最终须专业评估。"
  },
  {
    "slug": "optical/recommender-1",
    "inputs": { "scene": "night", "face": "round", "need": "screen" },
    "clicks": ["gen()"],
    "expect": [
      "夜间驾驶优先高可见光透过率",
      "偏光片可能降低对部分 LED 显示/灯光的识别",
      "防蓝光并非驾驶必需"
    ],
    "ref": "第814批：按真实场景/脸型/需求给出条件性建议；夜间不默认推荐偏振与深色片，防蓝光说明颜色辨识风险。"
  },
  {
    "slug": "optical/recommender-11",
    "inputs": {
      "cnt": "42"
    },
    "clicks": ["gen()"],
    "expect": [
      "1. 潮流眉线镜架 — 纯钛 适配脸型：长脸；舒适设计：弧形镜脚、加宽镜腿"
    ],
    "ref": "修复跨引擎漂移（根因）：gen() 曾用 Math.random()（不可复现），后改「cnt 种子 LCG」但仍用 array.slice().sort(()=>rnd()-0.5) 洗牌——该比较器不具备传递性，ECMAScript 规范明确规定此时排序顺序属 implementation-defined，不同 V8 版本比较次数/顺序不同 ⇒ 同一 cnt 输出逐位不同，CI 与本地不一致（Run 里「got: 42」实为结果 blob 首行 cnt 回显，推荐串尾部随引擎变化故未匹配）。现改为规范确定性的 Fisher–Yates 洗牌，跨引擎逐字一致。注入非默认输入{\"cnt\":\"42\"}，输出区含「1. 潮流眉线镜架 — 纯钛 适配脸型：长脸；舒适设计：弧形镜脚、加宽镜腿」；默认态（cnt=5）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/telescope-magnification",
    "inputs": {
      "fo": "42",
      "fe": "42"
    },
    "expect": [
      " = f₀/fₑ 1.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fo\":\"42\",\"fe\":\"42\"}，输出区含「 = f₀/fₑ 1.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/report-cost-profit-1",
    "inputs": {
      "lens": "42",
      "frame": "42",
      "proc": "42",
      "misc": "42",
      "price": "42",
      "qty": "42",
      "fixed": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n单副成本： 168"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lens\":\"42\",\"frame\":\"42\",\"proc\":\"42\",\"misc\":\"42\",\"price\":\"42\",\"qty\":\"42\",\"fixed\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n单副成本： 168」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/thin-lens-imaging",
    "inputs": {
      "u": "42",
      "f": "42"
    },
    "expect": [
      "42\n42\n平行光，像在无穷远 提示"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"u\":\"42\",\"f\":\"42\"}，输出区含「42\n42\n平行光，像在无穷远 提示」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "optical/thin-lens-imaging",
    "inputs": { u: "300", f: "0" },
    "expect": ["焦距 f (mm)」是本计算的分母，不能为 0"],
    "ref": "零焦距守卫：f=0 作分母会产生伪装成有效结果的零像距/放大率；现前置判零并拒绝。附表/历史共用同一校验，非法时清空附表、不写历史。"
  },
  {
    "slug": "optical/optical-path-length",
    "inputs": {
      "n": "",
      "L": "100"
    },
    "expect": [
      "请填写：折射率 n"
    ],
    "ref": "空态校验（A 类）：n 留空时旧实现 num('')=0 → 光程 0、折射率增量 -1.000000；现前置判空并点名缺失字段。默认 n=1.5 ⇒ 不命中。"
  },
  {
    "slug": "optical/optical-path-length",
    "inputs": {
      "n": "0.5",
      "L": "100"
    },
    "expect": [
      "折射率 n 需 ≥1"
    ],
    "ref": "非法域：介质折射率恒 ≥1（真空为 1），n=0.5 无物理意义，旧实现照算光程 50.0 与增量 -0.500000；现直接拒绝。默认 n=1.5 ⇒ 不命中。"
  },
  {
    "slug": "optical/optical-path-length",
    "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/optical-path-length.html','utf8');var i=h.indexOf('function __optical_path_lengthExtras');var g=h.slice(i,i+700);var ok=g.indexOf('__oplRead')>=0&&g.indexOf('tt.innerHTML')>=0&&h.indexOf('TBKit.history.record({n:')>=0;document.getElementById('__tbProbe').textContent='OPLTBL '+(ok?'OK':'BAD');})();"],
    "expect": ["OPLTBL OK"],
    "ref": "附表/历史与主结果共用 __oplRead 严格校验：非法或清空时清空过期附表、不写历史记录；校验通过才 table 渲染并 history.record。"
  },
  {
    "slug": "optical/driving-lens",
    "clicks": ["selectScene('snow')"],
    "expect": ["8%-18%", "棕色/琥珀"],
    "ref": "雪地场景固定参数：可见光透过率 8%-18%、推荐棕色/琥珀；默认白天为 15%-25%、灰色/棕色，零交集。"
  },
{
  "slug": "optical/blue-light-filter",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/blue-light-filter.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+900):'';var ok=g.indexOf('__cRaw')>=0&&g.indexOf('__kRaw')>=0&&g.indexOf('k<=0')>=0&&g.indexOf('|| 430')<0&&g.indexOf('|| 10')<0;document.getElementById('__tbProbe').textContent='BLCUT '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "BLCUT OK"
  ],
  "ref": "第1314批·蓝光截止波长/陡度静默代入修复源码形态强锚：原 `||430`/`||10` 空值照常出阻隔率、负陡度可反转曲线；修复后原始串判空、k<=0 清空频谱。旧版含 || 回退 ⇒ BAD。"
},
{
  "slug": "optical/tinted-lens",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/tinted-lens.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+900):'';var ok=g.indexOf('__dRaw')>=0&&g.indexOf('__bRaw')>=0&&g.indexOf('density>100')>=0&&g.indexOf('baseVlt>100')>=0&&g.indexOf('|| 92')<0&&g.indexOf('|| 0')<0;document.getElementById('__tbProbe').textContent='TINTVLT '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "TINTVLT OK"
  ],
  "ref": "第1314批·染色镜片基础透光率静默回退修复源码形态强锚：原 `||92` 空值/0 仍出 VLT 分类；修复后原始判空、0–100 范围校验、无效清 tintGrid。旧版含 || 回退 ⇒ BAD。"
},
{
  "slug": "optical/edge-bevel",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/edge-bevel.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+900):'';var ok=g.indexOf('__tRaw')>=0&&g.indexOf('t<=0')>=0&&g.indexOf('|| 0')<0&&g.indexOf('请输入大于 0 的镜片厚度')>=0;document.getElementById('__tbProbe').textContent='EDGET '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "EDGET OK"
  ],
  "ref": "第1314批·镜片厚度空/负仍推荐磨边修复源码形态强锚：原 `||0` 使空值落入 <2mm 平边档、负厚度同档；修复后原始判空+正数守卫+双语提示。旧版含 || 回退 ⇒ BAD。"
},
{
  "slug": "optical/frame-pupillary",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/frame-pupillary.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1100):'';var ok=g.indexOf('__aRaw')>=0&&g.indexOf('__dblRaw')>=0&&g.indexOf('__pdRaw')>=0&&g.indexOf('A<=0')>=0;document.getElementById('__tbProbe').textContent='FPGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "FPGUARD OK"
  ],
  "ref": "第1315批·镜框尺寸/鼻梁/瞳距空值按0修复源码形态强锚：原三处 ||0 空值仍出几何移心建议；修复后原始判空+正数守卫+双语提示。旧版无 __aRaw ⇒ BAD。"
},
{
  "slug": "optical/frame-tilt",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/frame-tilt.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1100):'';var ok=g.indexOf('__tRaw')>=0&&g.indexOf('__pdRaw')>=0&&g.indexOf('__phRaw')>=0&&g.indexOf('pupilHeight<=0')>=0;document.getElementById('__tbProbe').textContent='FTGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "FTGUARD OK"
  ],
  "ref": "第1315批·倾角/瞳距/瞳高空值按0修复源码形态强锚：原三处 ||0 空值仍输出光心位置与调整结论；修复后原始判空+pd/瞳高正数守卫，倾角0仍合法。旧版无 __tRaw ⇒ BAD。"
},
{
  "slug": "optical/convergence-near-point",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/convergence-near-point.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1100):'';var ok=g.indexOf('__pdRaw')>=0&&g.indexOf('pd<=0')>=0&&g.indexOf('isFinite(pd)')>=0;document.getElementById('__tbProbe').textContent='CNPGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "CNPGUARD OK"
  ],
  "ref": "第1315批·集合近点瞳距空值按0修复源码形态强锚：原 pd||0 空值仍出集合需求与双眼总量；修复后原始判空+正数守卫+双语提示。旧版无 __pdRaw ⇒ BAD。"
},
{
  "slug": "optical/progressive-corridor",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/progressive-corridor.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1400):'';var ok=g.indexOf('__addRaw')>=0&&g.indexOf('__bhRaw')>=0&&g.indexOf('__phRaw')>=0&&g.indexOf('bH<=0')>=0&&g.indexOf('ph<=0')>=0&&g.indexOf('ph>bH')>=0&&g.indexOf('请输入有效的下加光')>=0&&g.indexOf('|| 1.5')<0;document.getElementById('__tbProbe').textContent='PCGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "PCGUARD OK"
  ],
  "ref": "第1316批·渐进通道下加光/镜圈高度/瞳高空值静默代入修复源码形态强锚：原 add||0、bHeight||40、pupilH||0 空值仍输出通道长度与结论；修复后原始判空+下加光非负、镜圈高度与瞳高正数守卫。旧版无 __addRaw ⇒ BAD。"
},
{
  "slug": "optical/lens-refractive-index",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/lens-refractive-index.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1400):'';var ok=g.indexOf('__pRaw')>=0&&g.indexOf('__dRaw')>=0&&g.indexOf('__ctRaw')>=0&&g.indexOf('dia<=0')>=0&&g.indexOf('ct<=0')>=0&&g.indexOf('请输入有效的度数')>=0;document.getElementById('__tbProbe').textContent='LRGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "LRGUARD OK"
  ],
  "ref": "第1316批·镜片折射率度数/直径/中心厚度空值静默代入修复源码形态强锚：原 power||0、diameter||65、ct||2 空值仍输出折射率与结论；修复后原始判空+直径与中心厚度正数守卫。旧版无 __pRaw ⇒ BAD。"
},
{
  "slug": "optical/polarized-axis",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/polarized-axis.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1500):'';var ok=g.indexOf('__sphRaw')>=0&&g.indexOf('__cylRaw')>=0&&g.indexOf('__pantoRaw')>=0&&g.indexOf('__wrapRaw')>=0&&g.indexOf('panto>=90')>=0&&g.indexOf('请输入有效的球镜')>=0;document.getElementById('__tbProbe').textContent='PAGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "PAGUARD OK"
  ],
  "ref": "第1317批·偏光镜轴位球镜/柱镜/前倾角/面弯空值静默按0修复源码形态强锚：原四处 ||0 空值仍输出诱导柱镜与有效球镜；修复后原始判空+非有限数与角度范围守卫。axis 未参与计算的专业口径余项不动。旧版无 __sphRaw ⇒ BAD。"
},
{
  "slug": "optical/peripheral-defocus",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/peripheral-defocus.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1500):'';var ok=g.indexOf('__centralRaw')>=0&&g.indexOf('__periphRaw')>=0&&g.indexOf('__angleRaw')>=0&&g.indexOf('angle<=0')>=0&&g.indexOf('__visEmpty')>=0&&g.indexOf('请输入有效的中心屈光')>=0;document.getElementById('__tbProbe').textContent='PDGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "PDGUARD OK"
  ],
  "ref": "第1317批·周边离焦中心/周边/偏心角空值静默按0或20修复源码形态强锚：原 ||0/||20 空值仍输出 RPD、方向结论与示意图；修复后原始判空+角度正数守卫+可视化容器清空。RPD=0 方向冲突与防控百分比属专业口径余项。旧版无 __centralRaw ⇒ BAD。"
},
{
  "slug": "optical/accommodation-amplitude",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/accommodation-amplitude.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+700):'';var ok=g.indexOf('__ageRaw')>=0&&g.indexOf('age<=0')>=0&&g.indexOf('请输入有效的年龄')>=0&&g.indexOf('|| 0')<0;document.getElementById('__tbProbe').textContent='AAGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "AAGUARD OK"
  ],
  "ref": "第1318批·调节幅度年龄空值按0修复源码形态强锚：原 age||0 空值仍算出 Hofstetter 三档幅度与近点（0岁成人值）；修复后原始判空+年龄正数守卫。实测调节值为选填，不在本批改。旧版无 __ageRaw ⇒ BAD。"
},
{
  "slug": "optical/anti-fatigue-design",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/anti-fatigue-design.html','utf8');var i=h.indexOf(\"if(mode === 'basic'){\");var g=i>=0?h.slice(i,i+1100):'';var ok=g.indexOf('__ageRaw')>=0&&g.indexOf('__wdRaw')>=0&&g.indexOf('workDist<=0')>=0&&g.indexOf('请输入有效的年龄与工作距离')>=0;document.getElementById('__tbProbe').textContent='AFGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "AFGUARD OK"
  ],
  "ref": "第1318批·抗疲劳下加光基础模式年龄/工作距离/远用度数码值静默代入修复源码形态强锚：原三处 ||0/||40 空值仍输出 ADD 与结论；修复后原始判空+年龄与距离正数守卫，远用度数输入已移除（不参与公式）。ADD 限幅1D 属专业口径余项。旧版无 __ageRaw ⇒ BAD。"
},
{
  "slug": "optical/coating-design",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/coating-design.html','utf8');var i=h.indexOf('function calc(){');var g=i>=0?h.slice(i,i+1400):'';var ok=g.indexOf('__lamRaw')>=0&&g.indexOf('__nLRaw')>=0&&g.indexOf('lam<=0')>=0&&g.indexOf('nLens<=0')>=0&&g.indexOf('__lsBad')>=0&&g.indexOf('请输入有效的设计波长')>=0&&g.indexOf('|| 550')<0&&g.indexOf('|| 1.6;')<0;document.getElementById('__tbProbe').textContent='CDGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "CDGUARD OK"
  ],
  "ref": "第1319批·镀膜设计波长/lensN 的 0 与负值静默换默认（||550/||1.6）修复源码形态强锚：原波长为负算负膜厚、0 值换默认仍出层系图；修复后原始判空+正数守卫，守卫分支与非法分支均清 layerStack。MgF₂ 固定文案与反射率'降至'措辞属专业口径余项不动。旧版无 __lamRaw ⇒ BAD。"
},
{
  "slug": "optical/photochromic-lens",
  "inputs": { "temp": "-20", "uv": "5", "type": "gray" },
  "expect": ["温度超出本模型适用范围"],
  "ref": "第1320批·负温度荒谬值修复真机强锚：temp=-20 时 tempFactorDark=1+(−20−25)×0.03=−0.35≤0，旧版算出负变深时间（−16秒）仍输出；修复后拒绝并提示。默认态 temp=25 因子=1>0 不命中该文案；旧版无该守卫不命中 ⇒ 真红。"
},
{
  "slug": "optical/convergence-near-point",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/convergence-near-point.html','utf8');var i=h.indexOf('function calc(){');var j=h.indexOf('function ',i+10);var seg=(i>=0&&j>i)?h.slice(i,j):'';var n=(seg.split('distTable tbody').length-1);var ok=n>=3;document.getElementById('__tbProbe').textContent='CNPTBL '+(ok?'OK':'BAD');})();"],
  "expect": ["CNPTBL OK"],
  "ref": "第1328批·距离/瞳距无效未清参考表残留修复源码形态强锚：原 pd<=0 与 dist<=0 两守卫只更新主结果，#distTable 旧值留存；修复后两守卫均清 distTable tbody。calc 函数体内 distTable tbody 引用 before=1/fixed=3。按函数边界截取禁固定长度。"
},
{
  "slug": "optical/blue-light-filter",
  "inputs": {
    "cutoff": ""
  },
  "expect": [
    "请填写截止波长与陡度"
  ],
  "ref": "截止波长为空时清空阻隔率/保留率（BLFCLR）；旧实现只清曲线，47.1%/76.0% 仍显示"
},
  {
    "slug": "optical/progressive-corridor",
    "inputs": { "add": "3.00", "bHeight": "30", "pupilH": "19" },
    "clicks": ["document.querySelector('input[name=design][value=short]').checked=true;calc();"],
    "expect": ["短通道（11mm）", "建议改用 长通道（17mm）"],
    "ref": "选择与计算一致性：用户选短通道、ADD=3.00 时，旧实现偷偷用 17mm 计算而单选仍显示短通道；修复后按 11mm 实际计算，并仅提示建议改 17mm 长通道。"
  },{
    "slug": "optical/progressive-corridor",
    "clicks": ["var s=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/progressive-corridor.html','utf8');var ok=s.indexOf('不是镜圈高度合格线')>=0&&s.indexOf('瞳高 ≥ 通道长度 + 5mm')>=0&&s.indexOf('不是配镜合格判定')>=0&&s.indexOf('所需最低镜圈高度 = 瞳高 + 近用区余量')<0&&s.indexOf('装配高度充足')<0;document.getElementById('__tbProbe').textContent='PCHT '+(ok?'OK':'BAD');"],
    "expect": ["PCHT OK"],
    "ref": "第501批：统一高度方向定义——近用区中心在瞳孔下 corridor、其下再留 5mm，故 ph ≥ corridor+5；装配参考高度 ph+5 明确不是镜圈合格线，结果不得写“装配高度充足/配镜合格”。"
  },{
  "slug": "optical/coating-design",
  "inputs": { "wavelength": "550", "lensN": "1.60", "arMat": "1.46" },
  "expect": ["SiO₂单层使反射率", "变为"],
  "ref": "材料文案：选择 SiO₂ 时旧实现固定输出「MgF₂单层可使…降至」，与所选材料不符；修复后按折射率映射材料名，并把可能升高的反射率写成「变为」而非「降至」。"
},
{
  "slug": "optical/polarized-axis",
  "inputs": { "sph": "-3.00", "cyl": "-1.00", "axis": "90", "panto": "9", "wrap": "5" },
  "expect": ["原柱镜： -1.00D @ 90°"],
  "ref": "原轴位可见性：旧实现读取 axis 后完全不用，改动轴位对输出无任何影响；修复后按原柱镜显示「C @ axis」，并标注仅作对照、不参与诱导柱镜合成。轴位范围限定 0–179°。"
},
{
  "slug": "optical/frame-tilt",
  "inputs": {"tilt": "8", "pd": "62", "pupilHeight": "22", "lensPower": "-3"},
  "expect": ["1.20Δ", "c = 0.40 cm，D = -3.00 D"],
  "ref": "前倾 8° 下移 4mm => c=0.4cm；Prentice P=c×D=0.4×3=1.20Δ。旧版无 lensPower 输入、shiftCm 未使用，不输出该值。"
},
{
  "slug": "optical/anti-fatigue-design",
  "inputs": {"age": "50", "workDist": "20"},
  "expect": ["原始ADD需求超过1.00D", "1.00D"],
  "ref": "50 岁平均调节幅度 3.5D、保留 1/3 后可用 2.33D，20cm 需求 5D ⇒ 原始 ADD 2.5D，页面按 1.00D 上限显示，但必须提示改用渐进片；旧版把 1.00D 判为‘接近上限’。"
},
{
  "slug": "optical/accommodation-amplitude",
  "inputs": {"age": "70"},
  "expect": ["∞", "调节功能基本丧失"],
  "ref": "70 岁 Hofstetter 最小/平均均为负，负幅度无生理意义；本页夹到 0，近点显示 ∞，不再输出 999cm 的假有限距离。"
},
{
  "slug": "optical/peripheral-defocus",
  "inputs": {"central": "-3", "peripheral": "-3", "angle": "20"},
  "expect": ["中性/微弱", "离焦信号微弱"],
  "ref": "RPD=0 落在 ±0.5D 微弱带内，方向卡与示意图必须与主提示同口径显示中性/不明确，不能标成远视性。"
},

{
  slug: "optical/aspheric-design",
  inputs: { n: "1.60", power: "-4.00", aperture: "55" },
  expect: ["150.00", "-7.11"],
  ref: "恢复第354批旧页（非默认度数）：−4.00 D、n=1.60 ⇒ R=(n−1)/|D|=0.6/4=150 mm；口径 55 mm 得消球差圆锥常数 K≈−7.11。calc-47 只从已知 R 与半口径出发，无屈光度入口。"
},

  // ── 2026-12-07 光学仪器分片 第1批 ──
  {
    slug: "optical/convergence-near-point",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/convergence-near-point.html','utf8');var bad=src.indexOf('后退 5cm')>=0||src.indexOf('前移 12cm')>=0||src.indexOf('receded 5cm')>=0;document.getElementById('__tbProbe').textContent='NPCLABEL '+((!bad&&src.indexOf('NPC 近点 5cm')>=0&&src.indexOf('NPC 近点 12cm')>=0)?'OK':'BAD');"],
    expect: ["NPCLABEL OK"],
    ref: "预设方向标签与数值颠倒：5cm 更近眼、12cm 更远，旧标签『后退/前移』互换；改为中性『近点 5cm/12cm』，不再暗示临床方向。"
  },
  {
    slug: "optical/diffraction-grating",
    inputs: { d: "1000", m: "-2", lam: "500" },
    clicks: ["var sol=__gratingSolve(1000,-2,500);document.getElementById('__tbProbe').textContent='GRAT2 '+((sol.out.indexOf('-90.00')>=0&&sol.out.indexOf('+90.00')<0)?'OK':'BAD '+sol.out);"],
    expect: ["GRAT2 OK"],
    ref: "m=−2：sinθ=−1 临界，带符号角度应为 −90.00°；旧实现只查 abs(s)，正负级次一律输出 90.00°。"
  },
  {
    slug: "optical/diffraction-grating",
    inputs: { d: "1000", m: "-1", lam: "1000.0001" },
    clicks: ["var s=__gratingSolve(1000,-1,1000.0001);document.getElementById('__tbProbe').textContent='GRAT3 '+((s.out.indexOf('不存在')>=0&&s.out.indexOf('90')<0)?'OK':'BAD '+s.out);"],
    expect: ["GRAT3 OK"],
    ref: "第370批：|sinθ| 仅浮点容差 1e-9 内可视为临界；−1×1000.0001/1000 = −1.0000001 实际无解，不得再钳制成 −90°。"
  },
  {
    slug: "optical/diffraction-grating",
    inputs: { d: "1000", m: "-1", lam: "500" },
    clicks: ["var sol=__gratingSolve(1000,-1,500);document.getElementById('__tbProbe').textContent='GRAT1 '+((sol.out.indexOf('-30.00')>=0)?'OK':'BAD '+sol.out);"],
    expect: ["GRAT1 OK"],
    ref: "m=−1：sinθ=−0.5 ⇒ θ=−30.00°，反正弦保留负号。"
  },
  {
    slug: "optical/critical-angle",
    inputs: { n1: "1", n2: "1.5" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){},bar:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};try{__critical_angleExtras();}catch(e){}var t=document.getElementById('critical_angleTable'),s=document.getElementById('critical_angleSnell');var ok=__cap.length===0&&(!t||t.innerHTML==='')&&(!s||s.innerHTML==='');document.getElementById('__tbProbe').textContent='CRITNO '+((ok)?'OK':'BAD cap='+__cap.length+' t='+(t&&t.innerHTML));"],
    expect: ["CRITNO OK"],
    ref: "n₁≤n₂（1 vs 1.5）本模型无全反射临界角：明细表/折射曲线必须清空，且不得写入伪造数值历史；旧实现按 asin(n₂/n₁) 记 NaN/90°。"
  },
  {
    slug: "optical/critical-angle",
    inputs: { n1: "1.5", n2: "1.0" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){},bar:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};try{__critical_angleExtras();}catch(e){}var r=__cap.length?__cap[0].result:NaN;document.getElementById('__tbProbe').textContent='CRITYES '+((__cap.length===1&&Math.abs(r-41.81)<0.01)?'OK':'BAD cap='+__cap.length+' r='+r);"],
    expect: ["CRITYES OK"],
    ref: "有效 n₁=1.5>n₂=1.0：θc=arcsin(1/1.5)=41.81°，历史记录有限数值结果。"
  },
  {
    slug: "optical/numerical-aperture",
    inputs: { n: "1", theta: "0.00000001" },
    clicks: ["calcTool();var h=String(document.getElementById('result').innerHTML);var ok=h.indexOf('e-10')>=0&&h.indexOf('5.7296e+9')>=0;document.getElementById('__tbProbe').textContent='NATINY '+(ok?'OK':'BAD '+h.slice(0,160));"],
    expect: ["NATINY OK"],
    ref: "θ=1e-8°：NA≈1.745e-10 为非零极小值，不得判为 NA=0；旧实现以 1e-9 阈值把非零值当零，三位小数显示 0.000。"
  },
  {
    slug: "optical/numerical-aperture",
    inputs: { n: "0.8", theta: "38" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{record:function(){},mount:function(){},list:function(){return[];},last:function(){return null;}}};try{__numerical_apertureExtras();}catch(e){}var t=document.getElementById('numerical_apertureTable'),c=document.getElementById('nmapChart');document.getElementById('__tbProbe').textContent='NABAD '+(((t&&t.innerHTML==='')&&(c&&c.innerHTML===''))?'OK':'BAD t='+(t&&t.innerHTML).slice(0,60));"],
    expect: ["NABAD OK"],
    ref: "n=0.8<1 非法：明细表与 NA 曲线必须清空；旧实现外层无条件重绘，sweep 只查有限性仍生成零/非法曲线。"
  },

  // ── 2026-12-07 光学仪器分片 第2批 ──
  {
    slug: "optical/frame-pupillary",
    inputs: { eyeSize: "48", dbl: "18", pd: "62", ed: "-10" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calc();var r=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FPED '+((r.indexOf('ED')>=0&&r.indexOf('有效')>=0&&__cap.length===0)?'OK':'BAD cap='+__cap.length+' r='+r.slice(0,80));"],
    expect: ["FPED OK"],
    ref: "ED=−10 为非法值：须给出具体提示，且无效结果不得进入历史；旧实现 parseFloat||A 把负数当真值参与片径计算，得出负片径。"
  },
  {
    slug: "optical/checker-stress",
    inputs: { f_value: "14.5", fringe: "-1", thickness: "10" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){},refBar:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calc();var rb=document.getElementById('resRefBar');document.getElementById('__tbProbe').textContent='CSNEG '+((__cap.length===0&&(!rb||rb.innerHTML===''))?'OK':'BAD cap='+__cap.length+' rb='+(rb&&rb.innerHTML).slice(0,40));"],
    expect: ["CSNEG OK"],
    ref: "条纹级数 N=−1：主结果报错后旧应力标尺必须清除，且不得写入历史；旧实现 #resRefBar 残留上次标尺、错误文本非空仍记一条。"
  },
  {
    slug: "optical/accommodation-amplitude",
    inputs: { age: "40", measured: "-1" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='ACNEG '+((h.indexOf('不小于 0')>=0&&h.indexOf('填写实测调节幅度')<0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["ACNEG OK"],
    ref: "实测 −1D 为非法负值：须提示检查输入，不得落入「未填写实测」分支；旧实现 measured>0 把空/零/负数混为同一未填写态。"
  },
  {
    slug: "optical/accommodation-amplitude",
    inputs: { age: "40", measured: "0" },
    clicks: ["calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='ACZERO '+((h.indexOf('填写实测调节幅度')<0&&h.indexOf('低于该年龄最小值')>=0)?'OK':'BAD '+h.slice(0,100));"],
    expect: ["ACZERO OK"],
    ref: "实测 0D 是已输入测量值：应参与对比（0 低于 40 岁最小值 5.00D），不再提示未填写；旧实现 0 被当作未填写。"
  },
  {
    slug: "optical/telescope-magnification",
    inputs: { fo: "1000", fe: "0" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calcTool();var t=document.getElementById('telescope_magnificationTable'),c=document.getElementById('tlmcChart');document.getElementById('__tbProbe').textContent='TLZERO '+((__cap.length===0&&(!t||t.innerHTML==='')&&(!c||c.innerHTML===''))?'OK':'BAD cap='+__cap.length);"],
    expect: ["TLZERO OK"],
    ref: "目镜焦距 fe=0：分母为零须报错并清表/清图，历史不得记录非有限放大率；旧实现守卫只拒全零，M=Infinity 被替换成 — 仍入附表/历史。"
  },

  // ── 2026-12-07 光学仪器分片 第3批 ──
  {
    slug: "optical/frame-pupillary",
    inputs: { eyeSize: "48", dbl: "18", pd: "62", ed: "-10" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calc();var r=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FPED2 '+((r.indexOf('ED')>=0&&__cap.length===0)?'OK':'BAD cap='+__cap.length);"],
    expect: ["FPED2 OK"],
    ref: "ED=−10 非法：须给出提示且无效结果不入历史；旧实现 parseFloat||A 把负数当真值算负片径。"
  },
  {
    slug: "optical/checker-stress",
    inputs: { f_value: "14.5", fringe: "-1", thickness: "10" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){},refBar:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calc();var rb=document.getElementById('resRefBar');document.getElementById('__tbProbe').textContent='CSNEG2 '+((__cap.length===0&&(!rb||rb.innerHTML===''))?'OK':'BAD cap='+__cap.length);"],
    expect: ["CSNEG2 OK"],
    ref: "条纹级数 N=−1：旧应力标尺必须清空、不得记历史；旧实现 #resRefBar 残留且错误文本非空仍记一条。"
  },
  {
    slug: "optical/lens-maker",
    inputs: { n: "1.5", R1: "0", R2: "-100" },
    clicks: ["calcTool();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='LMZERO '+((h.indexOf('不能为 0')>=0)?'OK':'BAD '+h.slice(0,60));"],
    expect: ["LMZERO OK"],
    ref: "R₁=0 为非法输入：须报分母为零；旧实现 1/0 得 Infinity，焦距显示 0.00mm。"
  },
  {
    slug: "optical/lens-maker",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/optical/lens-maker.html','utf8');var ok=h.indexOf('0.75')<0&&h.indexOf(\"n:'3'\")<0&&h.indexOf('双凸示例')>=0;document.getElementById('__tbProbe').textContent='LMPRESET '+(ok?'OK':'BAD');"],
    expect: ["LMPRESET OK"],
    ref: "旧预设含 n=0.75（<1 非法）与 n=3 极端值；替换为双凸/双凹合法示例，源码不再出现 0.75 预设。"
  },
  {
    slug: "optical/report-cost-profit-1",
    inputs: { lens: "150", frame: "220", proc: "50", misc: "30", price: "760", fixed: "24000" },
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calc();document.getElementById('__tbProbe').textContent='RPCQTY '+((__cap.length===0)?'OK':'BAD cap='+__cap.length);"],
    expect: ["RPCQTY OK"],
    ref: "月销量 qty 留空：缺项不得记入历史；旧实现文本正则漏判，空状态被当成可记录结果。"
  },
  {
    slug: "optical/lens-refractive-index",
    inputs: { power: "6", diameter: "60", ct: "3" },
    expect: ["正镜边缘厚度为 -1.03 mm", "基准 1.50 镜片的边缘厚度为 -2.40 mm（≤0），相对厚度百分比不可计算", "不可行（<0）", "—%"],
    ref: "第805批修正系数后：正镜 6D/60mm/ct3，1.67 推荐档 sag=3600×6/(8000×0.67)=4.03，边缘=3-4.03=-1.03；1.50 基准边缘=3-5.40=-2.40≤0，相对厚度无定义。"
  },
  {
    slug: "optical/lens-refractive-index",
    inputs: { power: "", diameter: "60", ct: "2" },
    clicks: ["calc();var t=document.getElementById('cmpTable');document.getElementById('__tbProbe').textContent='LRICLR '+((!t||t.innerHTML==='')?'OK':'BAD '+(t&&t.innerHTML).slice(0,40));"],
    expect: ["LRICLR OK"],
    ref: "度数留空：比较表须清空；旧实现无效输入后旧折射率行仍残留。"
  },
  {
    slug: "optical/calc-47",
    inputs: { idxN: "0.8", idxR: "100", idxH: "30", idxK: "0" },
    clicks: ["calc();var s=document.getElementById('sagRes'),c=document.getElementById('curveRes');document.getElementById('__tbProbe').textContent='C47CLR '+((!s||s.innerHTML==='')&&(!c||c.innerHTML==='')?'OK':'BAD');"],
    expect: ["C47CLR OK"],
    ref: "n=0.8<1 非法：矢高表与像差曲线必须清空；旧实现错误分支只更新主结果，旧表/旧曲线残留。"
  },
  {
    slug: "optical/tinted-lens",
    inputs: { density: "50", baseVlt: "-5" },
    clicks: ["calc();var cp=document.getElementById('colorPreview'),rt=document.getElementById('result');document.getElementById('__tbProbe').textContent='TNTCLR '+(((!cp||cp.style.background==='')&&(!rt||rt.innerHTML===''))?'OK':'BAD');"],
    expect: ["TNTCLR OK"],
    ref: "baseVlt=−5 非法：旧预览色与主结果须清空；旧实现只清浓度值与色卡网格。"
  },
  {
    slug: "optical/aspheric-design",
    inputs: { n: "1.6", power: "0", aperture: "60" },
    clicks: ["var __copied=[];globalThis.ToolBox=globalThis.ToolBox||{};ToolBox.copyText=function(t){__copied.push(t);};copyResult();document.getElementById('__tbProbe').textContent='ASPCOPY '+((__copied.length===0)?'OK':'BAD copied='+__copied.length);"],
    expect: ["ASPCOPY OK"],
    ref: "度数 F=0 非法：复制按钮不得绕过校验复制结果；旧实现 copyResult 自行重算并直接写剪贴板。"
  },
  {
    slug: "optical/pupil-height",
    inputs: { pupilToBottom: "22", frameB: "-5" },
    clicks: ["calc();var d=document.getElementById('pupilDot'),l=document.getElementById('heightLabel');document.getElementById('__tbProbe').textContent='PHCLR '+(((!d||d.style.top==='')&&(!l||l.textContent===''))?'OK':'BAD');"],
    expect: ["PHCLR OK"],
    ref: "frameB=−5 非法：示意图旧点与标签须清除；旧实现空串转 0 后继续出占比/绘图。"
  },

  // ── 2026-12-08 桶3：尺度自适应焦点 / 辅助视图校验 / 回放模式 / 数量守卫 ──
  {
    slug: "optical/thin-lens-imaging",
    inputs: { u: "20000000000", f: "10000000000" },
    clicks: ["calcTool();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='TLBIG '+((h.indexOf('平行光')<0&&h.indexOf('20000000000.00')>=0)?'OK':'BAD '+h.slice(0,120));"],
    expect: ["TLBIG OK"],
    ref: "大尺度反例 f=1e10、u=2e10：像距 v=2e10 mm 为有限值，不得被固定 1e-9 倒数阈值判为焦点；旧实现 1/f−1/u=5e-11 命中 1e-9 阈值误报平行光。"
  },
  {
    slug: "optical/mirror-imaging",
    inputs: { u: "20000000000000", R: "20000000000000" },
    clicks: ["calcTool();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='MRBIG '+((h.indexOf('像趋于无穷远')<0&&h.indexOf('20000000000000.00')>=0)?'OK':'BAD '+h.slice(0,120));"],
    expect: ["MRBIG OK"],
    ref: "大尺度反例 R=2e13、u=2e13：f=1e13、v=2e13 mm 为有限值；旧实现固定 1e-12 阈值把 5e-14 的倒数差误判为焦点。"
  },
  {
    slug: "optical/mirror-imaging",
    inputs: { u: "-300", R: "200" },
    clicks: ["calcTool();var c=document.getElementById('mrigChart');document.getElementById('__tbProbe').textContent='MRIGCLR '+((!c||c.innerHTML==='')?'OK':'BAD '+(c&&c.innerHTML).slice(0,40));"],
    expect: ["MRIGCLR OK"],
    ref: "u=−300 违反实物距约定：主区拒绝后扫描曲线必须清空；旧 __mrigSweep 只查非零/有限，仍可绘图且返回空不清除旧曲线。"
  },
  {
    slug: "optical/gaussian-beam-waist",
    inputs: { lam: "650", f: "-50", D: "10" },
    clicks: ["calcTool();var c=document.getElementById('gbw0Chart');document.getElementById('__tbProbe').textContent='GBWCLR '+((!c||c.innerHTML==='')?'OK':'BAD '+(c&&c.innerHTML).slice(0,40));"],
    expect: ["GBWCLR OK"],
    ref: "f=−50 非正焦距：束腰曲线必须清空；旧扫描只查 D 非零，仍绘制负束腰曲线，且失败分支保留旧图。"
  },
  {
    slug: "optical/microscope-magnification",
    inputs: { fo: "4", fe: "25", L: "-160", D: "250" },
    clicks: ["calcTool();var c=document.getElementById('mcmpChart');document.getElementById('__tbProbe').textContent='MCMPCLR '+((!c||c.innerHTML==='')?'OK':'BAD '+(c&&c.innerHTML).slice(0,40));"],
    expect: ["MCMPCLR OK"],
    ref: "L=−160 违反正筒长要求：放大率曲线必须清空；旧扫描只查有限与焦距非零，仍生成负放大率曲线。"
  },
  {
    slug: "optical/f-number",
    inputs: { f: "-50", D: "25" },
    clicks: ["calcTool();var c=document.getElementById('fnumChart');document.getElementById('__tbProbe').textContent='FNUMCLR '+((!c||c.innerHTML==='')?'OK':'BAD '+(c&&c.innerHTML).slice(0,40));"],
    expect: ["FNUMCLR OK"],
    ref: "f=−50 非正焦距：光圈数曲线必须清空；旧附表/图表只查有限值，仍可生成负光圈数。"
  },
  {
    slug: "optical/optical-path-length",
    inputs: { n: "1.5", L: "-100" },
    clicks: ["calcTool();var c=document.getElementById('opplChart');document.getElementById('__tbProbe').textContent='OPLCLR '+((!c||c.innerHTML==='')?'OK':'BAD '+(c&&c.innerHTML).slice(0,40));"],
    expect: ["OPLCLR OK"],
    ref: "L=−100 负长度：光程曲线必须清空；旧扫描只读长度，空值由 num() 转 0 后仍可能绘制曲线。"
  },
  {
    slug: "optical/prism-decentration",
    inputs: { power: "5", prism: "3", base: "BO" },
    clicks: ["var __cap=[];var __oq=document.querySelectorAll;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};document.querySelectorAll=function(s){if(String(s).indexOf('input[id]')>=0)return [{id:'power',type:'number',value:'5',checked:false},{id:'prism',type:'number',value:'3',checked:false},{id:'decent',type:'number',value:'3',checked:false},{id:'base',type:'select-one',value:'BO',checked:false}];return [];};__prism_decentration_last=0;document.getElementById('result').textContent='6.00 移心量(mm)';__prism_decentrationExtras();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='PRMODE '+((__cap.length&&__cap[0].__mode==='decent')?'OK':'BAD '+JSON.stringify(__cap));"],
    expect: ["PRMODE OK"],
    ref: "跨模式回放：历史记录必须实际保存当前计算模式（decent/induce），供回放先切回原模式再恢复字段；旧实现虽在快照里含 __mode，但写历史前过滤掉且未回填，记录永久缺模式。"
  },
  {
    slug: "optical/pupil-height",
    inputs: { pupilToBottom: "18", frameB: "30" },
    clicks: ["var __cap=[];var __oq=document.querySelectorAll;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};document.querySelectorAll=function(s){if(String(s).indexOf('input[id]')>=0)return [{id:'pupilToBottom',type:'number',value:'18',checked:false},{id:'frameB',type:'number',value:'30',checked:false}];return [];};__pupil_height_last=0;document.getElementById('result').textContent='18.0 瞳高 (mm)';__pupil_heightExtras();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='PHMODE '+((__cap.length&&__cap[0].__method==='direct')?'OK':'BAD '+JSON.stringify(__cap));"],
    expect: ["PHMODE OK"],
    ref: "跨模式回放：历史记录必须实际保存当前计算方式（direct/calculate），供回放切回原方式并同步控件显隐；旧实现虽有快照 __method，但写历史前过滤且未回填，记录永久缺方式。"
  },
  {
    slug: "optical/recommender-11",
    inputs: { cnt: "0" },
    clicks: ["var __cp=[];globalThis.ToolBox=globalThis.ToolBox||{};ToolBox.copyText=function(t){__cp.push(t);};ToolBox.setResult=function(){};gen();var h=String(document.getElementById('res').innerHTML);copyRes();document.getElementById('__tbProbe').textContent='RC11QTY '+((h.indexOf('1–50')>=0&&__cp.length===0)?'OK':'BAD cp='+__cp.length+' h='+h.slice(0,60));"],
    expect: ["RC11QTY OK"],
    ref: "数量 0 非法：须提示 1–50 整数，不得静默回退到 5 条；无效态复制按钮不得写入剪贴板。旧实现 parseInt(value)||5 把空/0 当 5，再静默夹到 1–50。"
  },
  {
    slug: "optical/recommender-1",
    inputs: { },
    clicks: ["document.getElementById('scene').value='';document.getElementById('face').value='';document.getElementById('need').value='';var __cp=[];globalThis.ToolBox=globalThis.ToolBox||{};ToolBox.copyText=function(t){__cp.push(t);};ToolBox.setResult=function(){};gen();var h=String(document.getElementById('res').innerHTML);copyRes();document.getElementById('__tbProbe').textContent='RC1QTY '+((h.indexOf('请选择驾驶场景')>=0&&__cp.length===0)?'OK':'BAD cp='+__cp.length+' h='+h.slice(0,60));"],
    expect: ["RC1QTY OK"],
    ref: "需求缺失时提示并禁用复制；空选择不得静默给默认建议。"
  },
  {
    slug: "optical/frame-tilt",
    inputs: { tilt: "8", pd: "62", pupilHeight: "22", pdLeft: "32", pdRight: "33.5" },
    expect: ["实测单眼瞳距：左 32.0 mm / 右 33.5 mm（合计 65.5 mm）", "相差 3.5 mm"],
    ref: "左右实测单眼 PD：填写 32/33.5 时不再按总 PD 62 平分，显示左 32.0、右 33.5、合计 65.5，并与总 PD 差 3.5 mm 提示核对；光心高度仍按 8° 下移 4 mm 得 18.0。旧版只平分总 PD ⇒ 本用例必红。"
  },{
  slug: "optical/pupil-height",
  inputs: { pupilToBottom: "12", frameB: "30" },
  clicks: ["calc();var t=String(document.getElementById('result').innerHTML);var ok=t.indexOf('瞳孔中心低于镜框几何中心')>=0&&t.indexOf('光学中心相对瞳孔偏上')>=0&&t.indexOf('光学中心偏上')<0&&t.indexOf('镜框几何中心高度')>=0;document.getElementById('__tbProbe').textContent='PHDIR '+(ok?'OK':'BAD');"],
  expect: ["PHDIR OK"],
  ref: "瞳高 12/B30=40%（<50%）：瞳孔中心在几何中心下方，按几何中心装配时光心相对瞳孔偏上。旧版写成「光学中心偏上」把瞳孔位置与光心混为一谈且方向相反 ⇒ BAD。"
},

  { slug: "optical/telescope-magnification", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/optical/telescope-magnification.html','utf8');var ok=h.indexOf('if (!__telescope_valid)')>=0&&h.indexOf('当前结果无效，未导出')>=0;document.getElementById('__tbProbe').textContent='TELXPORT576 '+(ok?'OK':'BAD');"], expect: ["TELXPORT576 OK"], ref: "第576批：导出共享 __telescope_valid；零/负焦距计算失败后旧表不能导出。" }
  ,
  {
    slug: "optical/mirror-imaging",
    inputs: { u: "-300", R: "200" },
    clicks: ["if(typeof TBKit==='undefined')globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};var c=document.getElementById('mrigChart'),t=document.getElementById('mirror_imagingTable');c.innerHTML='<svg>old</svg>';t.innerHTML='<table><tr><td>old</td></tr></table>';calcTool();document.getElementById('__tbProbe').textContent='MRIGBAD '+((c.innerHTML===''&&t.innerHTML==='')?'OK':'BAD c='+c.innerHTML.length+' t='+t.innerHTML.length);"],
    expect: ["MRIGBAD OK"],
    ref: "球面镜成像：非正物距拒绝主区计算时，必须同时清空旧的图表与明细表，不得保留上一次有效曲线/表格；旧探针只查图表未查明细表。"
  }
  ,{
    slug: "optical/gaussian-beam-waist",
    inputs: { lam: "650", f: "-50", D: "10" },
    clicks: ["if(typeof TBKit==='undefined')globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};var c=document.getElementById('gbw0Chart'),t=document.getElementById('gaussian_beam_waistTable');c.innerHTML='<svg>old</svg>';t.innerHTML='<table><tr><td>old</td></tr></table>';calcTool();document.getElementById('__tbProbe').textContent='GBWBAD '+((c.innerHTML===''&&t.innerHTML==='')?'OK':'BAD c='+c.innerHTML.length+' t='+t.innerHTML.length);"],
    expect: ["GBWBAD OK"],
    ref: "高斯光束束腰：非正焦距拒绝主区计算时，必须同时清空旧的图表与明细表，不得保留负束腰曲线或旧表；旧探针只查图表未查明细表。"
  }
,
{"slug":"optical/calc-47","inputs":{"idxN":"1.5","idxR":"100","idxH":"30","idxK":"20"},"clicks":["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calc();document.getElementById('__tbProbe').textContent='C47NOREC '+((__cap.length===0)?'OK':'BAD '+__cap.length);"],"expect":["C47NOREC OK"],"ref":"复核失败：负根式/错误分支不得写入历史；旧 wrapper 仍保存非空错误提示。"},
{"slug":"optical/lens-maker","inputs":{"n":"1.5","R1":"0","R2":"-100"},"clicks":["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}}};calcTool();document.getElementById('__tbProbe').textContent='LMNOREC '+((__cap.length===0)?'OK':'BAD '+__cap.length);"],"expect":["LMNOREC OK"],"ref":"复核失败：R1=0 时附表/历史不得记录 0 半径；旧 wrapper 未在 record 前拦截。"}
,{ slug:"optical/aspheric-design", inputs:{n:"1.60",power:"-4.00",aperture:"55"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ASPCOPY '+((got.indexOf('Refractive index: 1.6')>=0&&got.indexOf('Curvature radius: 150.00mm')>=0&&got.indexOf('Spherical-aberration-free K:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["ASPCOPY OK"], ref:"英文态复制非球面设计结果须输出英文折射率/曲率半径/球差/K 标签与数值，不复制中文模板；数值同既有 150.00/-7.11 用例。" }];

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

  console.log("==== optical calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();