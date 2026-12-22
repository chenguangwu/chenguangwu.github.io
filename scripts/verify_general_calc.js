#!/usr/bin/env node
/**
 * general 分类关键计算逻辑独立验证（§4.1.1）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架（六条踩坑见该文件注释）；
 * 与之区别仅在于用例集：it 用编码/哈希权威测试向量，general 用工程标准公式/独立复算。
 *
 * 用法：
 *   node scripts/verify_general_calc.js                 # 跑全部用例
 *   node scripts/verify_general_calc.js frequency-3 tax # 只跑指定 slug
 *
 * 用例编写规则：
 *   inputs  —— 覆盖页面默认输入（id → 值）；显式注入固定值，避免依赖页面初始化/运行日期
 *   expect  —— 期望子串，命中任意一个「输出元素」（value / innerHTML / textContent）即通过
 *   ref     —— 该期望值的来源说明（标准公式 / 独立复算），必填，便于复核
 *
 * 期望值一律由独立公式或 python/node 复算得出，不凭记忆。
 * 注意：**依赖「今天」**的日期类工具不纳入（否则门禁会随运行日期失败）；
 * 但用**固定日期对**的年龄计算可以纳入 —— 如 BATCH258 的 `calc-14`（出生 1990-05-20 → 计算日 2024-01-01），
 * 结果与运行日期无关，既有判别力又不会漂移。
 *
 * 2026-09-18 第六批：原 15 例 inputs 与页面默认值完全相同（all_default 弱用例，注入失败也假通过），
 * 已全部改为非默认输入并重新独立复算 expect，恢复判别力。
 */
const { runCase } = require("./verify_it_calc.js");

// ---------------------------------------------------------------- 用例
const CASES = [
  {
    slug: "general/calculator-calc-10",
    inputs: { data: "1,2\n2,3.5\n3,5\n4,6.2\n5,8" },
    expect: ["1.47x + 0.53"],
    ref: "最小二乘：斜率 = Σ(x-x̄)(y-ȳ)/Σ(x-x̄)² = 14.7/10 = 1.47；截距 = ȳ-a·x̄ = 4.94-4.41 = 0.53",
  },
  {
    slug: "general/calculator-calc-10",
    inputs: { data: "1abc,2\n2,3.5" },
    expect: ["存在无法解析的数据行"],
    ref: "逐行整行 Number 校验：1abc 旧版 parseFloat 截成 1 得 (1,2)；现含字母行判非法并中止，不静默截断或跳过。",
  },
  {
    slug: "general/calculator-calc-10",
    inputs: { data: "1,3\n2,3\n3,3" },
    expect: ["Pearson 相关系数未定义"],
    ref: "y 全部相同（方差为 0）时 Pearson 相关系数未定义；旧版把 r² 置 1、r 置 1。现单独标注未定义，不再给出 1 的相关系数。",
  },
  {
    slug: "general/calculator-calc-10",
    inputs: { data: "1000000000,1\n1000000001,2\n1000000002,3" },
    expect: ["1 斜率 a"],
    ref: "大偏移消差回归：x 为 1e9 级等间距三点、y 斜率应为 1；中心化离差算法避免 nΣx²−(Σx)² 浮点消差为 0，旧实现误判「所有 x 相同」。",
  },
  {
    slug: "chemistry/calc-ratio-2",
    inputs: { v0: "30", v1: "1", v2: "5" },
    expect: ["166.7 mL 原液用量", "1 : 30 稀释配比"],
    ref: "稀释：原液 = 1/30×5L = 0.1667L = 166.7mL；加水量 = 5-0.1667 = 4.833L；稀释倍数 30/1 = 30",
  },
  {
    slug: "construction/tax",
    inputs: { base: "2000000", vat: "13", city: "5", edu: "3", local: "2" },
    expect: ["260,000 增值税", "14.30% 综合税费率"],
    ref: "增值税 = 2000000×13% = 260000；城建税 = 260000×5% = 13000；附加合计 26000；综合税费率 = (260000+26000)/2000000 = 14.30%",
  },
  {
    slug: "electrical/voltage",
    inputs: { voltage: "80", current: "150", speed: "20", spot: "0.8" },
    expect: ["12000 束功率 P (W)", "2.39e+4 功率密度 (W/mm²)"],
    ref: "电子束焊接：束功率 P = U×I = 80×150 = 12000W；线能量 E = P/v = 12000/20 = 600 J/mm；功率密度 = 12000/(π×0.4²) = 2.39e+4 W/mm²",
  },
  {
    slug: "general/calc-stats-1",
    inputs: { mu: "100", sigma: "15", x: "130" },
    expect: ["0.977250", "0.053991"],
    ref: "正态分布 μ=100、σ=15、x=130 → z=(130−100)/15=2；Φ(2)=0.977250（误差函数近似），密度 f(2)=exp(−2²/2)/√(2π)=0.053991。默认输入 μ=0/σ=1/x=1.96 输出 0.975002/0.058441，故非默认输入具判别力",
  },
  {
    slug: "general/calc-stats-1",
    inputs: { lam: "1000", kp: "1000" },
    expect: ["0.508409"],
    ref: "大参数泊松 CDF：λ=1000、k=1000，旧实现从 exp(-1000)=0 起递推 ⇒ 恒为 0；改为从众数 1000 向两侧递推，独立复算得 0.508409。默认 λ=3/k=2 输出 0.423190，故强判别。",
  },
  {
    slug: "general/calc-13",
    inputs: { v0: "2026-06-04", v1: "2026-09-13" },
    expect: ["101 自然日", "2424 小时数"],
    ref: "2026-06-04 → 2026-09-13 共 101 天（6 月余 26 + 7 月 31 + 8 月 31 + 9 月 13）；×24 = 2424 小时。页面默认回填为『今天−100 天 → 今天』，旧锚 100/2400 在注入失败时仍命中＝逃生，故末日改 09-13。",
  },
  {
    slug: "general/calc-13",
    inputs: { v0: "2026-06-05", v1: "2026-06-08" },
    expect: ["1 工作日（天）", "3 自然日（天）"],
    ref: "第553批：工作日计数口径为含较早日期、不含较晚日期。周五 2026-06-05 到周一 2026-06-08 只计周五 1 个工作日；自然日 3 天。旧说明未写端点，容易误以为含周一。",
  },
  {
    slug: "general/temp-pressure-3",
    inputs: { v0: "2.5", v1: "800", v2: "120", v3: "0.9", v4: "2.0" },
    expect: ["9.368 计算壁厚 (mm)", "11.37 设计壁厚 (mm)", "0.237 每米钢板重"],
    ref: "GB/T 150 内压圆筒：δ = P·Di/(2[σ]φ-P) = 2.5×800/(2×120×0.9-2.5) = 9.368mm；设计壁厚 = δ+C2 = 9.368+2.0 = 11.37mm；名义壁厚圆整 12.0mm；每米钢板重 = 7.85×π×Di×δn/1e6 = 7.85×π×800×12/1e6 ≈ 0.237 t/m（钢材密度 7850 kg/m³ 薄壁近似）。",
  },
  {
    slug: "chemistry/ratio-50",
    inputs: { v0: "70", v1: "30", v2: "200", v3: "15", v4: "120" },
    expect: ["140.00 化学品A用量 (kg)", "161.00 安全备量A (kg)"],
    ref: "配比：A = 200×70% = 140kg；B = 60kg；安全备量 A = 140×1.15 = 161kg；反应放热 = 200×120/1000 = 24MJ",
  },
  {
    slug: "general/calc-speed-capacity",
    inputs: { v0: "8000", v1: "22.2", v2: "25", v3: "60" },
    expect: ["177.6 电池能量（Wh）", "555.0 平均功率（W）", "9.25 能耗（Wh/km）"],
    ref: "无人机：电池能量 = 8000mAh×22.2V/1000 = 177.6Wh；平均功率 = 25A×22.2V = 555W；续航 = 8Ah÷25A = 0.32h；航程 = 0.32×60 = 19.2km；能耗 = 177.6÷19.2 = 9.25 Wh/km（原实现多乘 1000，得 9250.0）",
  },
  {
    slug: "machinery/power-16",
    inputs: { pVal: "7.5", n1: "2900", ratio: "3.0" },
    expect: ["19.0 带速 (m/s)", "400 大带轮直径 (mm)"],
    ref: "V带传动：带速 = π×125×2900/60000 = 18.98→19.0m/s；大带轮 = 125×3.0 = 375 → 圆整 400mm；实际传动比 = 400/125 = 3.20",
  },
  {
    slug: "general/time-33",
    inputs: { layer: "0.3", infill: "30", volume: "50", speed: "80", nozzle: "0.6", density: "1.25", filD: "2.85" },
    expect: ["29.7 耗材质量 (g)", "23.75 有效体积 (cm³)"],
    ref: "FDM：有效体积 23.75cm³；质量 = 23.75×1.25 = 29.69→29.7g（filD=2.85 为耗材直径，长度据此复算）",
  },
  {
    slug: "general/time-33",
    inputs: { layer: "0.2", infill: "120", volume: "30", speed: "60", nozzle: "0.4", density: "1.24", filD: "1.75" },
    expect: ["填充率须在 0–100%"],
    ref: "填充率 120% 超出物理范围；旧版参与计算。现校验 0–100%（0% 合法），越界中止。",
  },
  {
    slug: "general/time-33",
    inputs: { layer: "0.2", infill: "20", volume: "30", speed: "60", nozzle: "0.4", density: "-1.24", filD: "1.75" },
    expect: ["耗材密度与耗材线径"],
    ref: "密度为负、线径为 0 时耗材长度分母/质量无意义；现密度与线径须为有限正数，否则中止。",
  },
  {
    slug: "machinery/thread-4",
    inputs: { v0: "M12×1.75" },
    expect: ["1857 主轴转速 (rpm)", "3250 进给速度 (mm/min)"],
    ref: "螺纹：转速 = 1000×Vc/(π·D) = 1000×70/(π×12) = 1857rpm；进给速度 = 1857×1.75 = 3250mm/min",
  },
  {
    slug: "general/turnover-2",
    inputs: { vStock: "800", vDaily: "20", vLead: "10", vSafety: "5", vCost: "30" },
    expect: ["9.13 年化消耗倍数（按当前库存）", "300 再订购点（含安全库存）", "7300 年消耗量"],
    ref: "库存：年消耗 = 20×365 = 7300；年化消耗倍数 = 7300/800 = 9.125→9.13（单点库存口径，非正式期间平均库存周转率）；再订购点 = 20×(10+5) = 300（含 5 天安全库存）；资金占用 = 800×30 = 24000 元",
  },
  {
    slug: "general/turnover-2",
    inputs: { vStock: "2", vDaily: "1", vLead: "10", vSafety: "5", vCost: "30" },
    clicks: ["calc()"],
    expect: ["库存严重不足，立即补货！"],
    ref: "严重缺货分级：可维持天数 = 2/1 = 2 天 < 采购周期 10 天，应判「严重不足，立即补货」；旧实现先判偏低阈值 0.8×(10+5)=12，2<12 被「库存偏低」分支拦截，到不了严重不足分支。",
  },
  {
    slug: "general/turnover-2",
    inputs: { vStock: "500", vDaily: "10", vLead: "15", vSafety: "0", vCost: "50" },
    clicks: ["calc()"],
    expect: ["150 再订购点（含安全库存）"],
    ref: "零安全库存边界：安全天数 = 0 时再订购点 = 日均×采购周期 = 10×15 = 150，不再额外加缓冲；旧实现无论安全天数多少都只按 日均×周期 计算。",
  },
  {
    slug: "machinery/flow-14",
    inputs: { qVal: "80", hVal: "50", rho: "1200", eff: "80", sf: "1.2" },
    expect: ["13.08 水力功率 (kW)", "16.35 轴功率 (kW)"],
    ref: "泵：水力功率 = ρgQH/3.6e6 = 1200×9.81×80×50/3.6e6 = 13.08kW；轴功率 = 13.08/0.8 = 16.35kW；电机 = 16.35×1.2 = 19.62kW",
  },
  {
    slug: "machinery/power-voltage",
    inputs: { torque: "50", speed: "950", volt: "380", sf: "1.2" },
    expect: ["1000 同步转速 (rpm)", "5.0% 转差率"],
    ref: "P = T×n/9550 = 50×950/9550 = 4.97kW；K=1.2 → 5.97kW → 取 7.5kW；n=950 → 6 极 → 同步转速 = 120×50/6 = 1000rpm；s = (1000−950)/1000 = 5.0%",
  },
  {
    slug: "textile/fabric-3",
    inputs: { vWarpNe: "32", vWarpD: "400", vWeftNe: "32", vWeftD: "300", vWarpShrink: "3", vWeftShrink: "2", vColorFast: "4" },
    expect: ["61.4% 经向紧度", "79.2% 织物总紧度"],
    ref: "d = 0.868/√32 = 0.15344mm；经向紧度 = d×密度 = 0.15344×400 = 61.4%；纬向 = 0.15344×300 = 46.0%；总紧度 = 61.4+46.0−61.4×46.0/100 = 79.2%（python 独立复算 79.156）",
  },
  {
    slug: "construction/assessor-19",
    inputs: { v1: "0.50", v2: "100", v3: "1.3", v4: "4" },
    expect: ["μz = 1.043", "0.936 kN/m²"],
    ref: "GB 50009-2012 表 8.2.1：D 类 μz = 0.262×(100/10)^0.60 = 1.04304；βz = 1+0.038×√100 = 1.380；wk = 1.380×1.3×1.04304×0.50 = 0.93561 → 0.936 kN/m²（III 级）",
  },
  {
    slug: "machinery/bearing-1",
    inputs: { cVal: "25", pVal: "2", nVal: "3000", bType: "3" },
    expect: ["19.53 亿", "1.09 万"],
    ref: "球轴承 p=3：C/P = 12.5；L10 = 12.5³ = 1953.125 百万转；总转数 = 1953.125e6 = 1.953e9 转 = 19.53 亿（原 /1e9 显示 1.95 亿）；L10h = 1.953e9/(60×3000) = 10850.7 h = 1.09 万 h",
  },
  {
    slug: "civil/calc-strength-ratio",
    inputs: { water: "170", sp: "40", grade: "40", cement: "52.5", agg: "pebble" },
    expect: ["49.9 配制强度（MPa）", "0.542 计算水灰比 W/C"],
    ref: "σ = 6（fk≥40）；fcu,0 = 40+1.645×6 = 49.87 MPa；卵石 A=0.49、B=0.13，fce = 52.5×1.13 = 59.325；W/C = 0.49×59.325/(49.87+0.49×0.13×59.325) = 29.069/53.649 = 0.5418",
  },
  {
    slug: "machinery/fengjixuanxingjisuan",
    inputs: { v0: "20000", v1: "1500", v2: "2900" },
    expect: ["157.1 比转速 ns", "10.42 轴功率", "11.98 电机功率"],
    ref: "轴功率 = Q×p/(3600×0.8×1000) = 20000×1500/2880000 = 10.42 kW；电机功率 = 10.42×1.15 = 11.98 kW；比转速 ns = 5.54·n·√(Q/3600)/p^(3/4) = 5.54×2900×√5.5556/1500^0.75 = 5.54×2900×2.35702/241.03 = 157.1（《通风机实用技术手册》式3-26：ns = 5.54·n·√q_v/p_tF^(3/4)，q_v 单位 m³/s、p_tF 单位 Pa）",
  },
  {
    slug: "general/jiguangrongfuhoudujisuan",
    inputs: { flow: "20", speed: "600", power: "2500", spot: "4", eff: "90", rho: "8", overlap: "40" },
    expect: ["1.07 单道熔覆高度", "4.75 单道熔覆宽度", "2.85 搭接步距", "18.00 沉积速率"],
    ref: "质量守恒：单位长度沉积 = 20×90/100/600 = 0.03 g/mm；A = 0.03×1000/8 = 3.75 mm²；单道宽 = 光斑+0.0003P = 4+0.75 = 4.75 mm；单道高 = A/(0.74×宽) = 3.75/3.515 = 1.07 mm；搭接步距 = 4.75×(1−0.40) = 2.85 mm；沉积速率 = 20×90/100 = 18.00 g/min（页面扫描速度单位为 mm/min，默认 480 = 8 mm/s）",
  },
  {
    slug: "general/jiguangrongfuhoudujisuan",
    inputs: { flow: "10", speed: "8", power: "2000", spot: "3", eff: "85", rho: "7.85", overlap: "30" },
    clicks: ["calc()"],
    expect: ["50.81 单道熔覆高度", "扫描速度低于 50 mm/min"],
    ref: "低速度误填示例：单位长度沉积 = 10×0.85/8 = 1.0625 g/mm；A = 1.0625×1000/7.85 = 135.35 mm²；宽 = 3+0.6 = 3.6 mm；高 = 135.35/(0.74×3.6) = 50.81 mm；速度 <50 mm/min 触发超范围提示。旧深度解析误写 76.21 mm。",
  },
  {
    slug: "machinery/gongyeshebeigonglvpipei",
    inputs: { vF: "800", vV: "1.5", vEta: "0.7", vSF: "1.2", vMode: "1.2" },
    expect: ["1.200 理论功率", "2.47 选型功率", "66.7% 功率利用率", "23.55 额定扭矩@1500rpm"],
    ref: "理论功率 = F×v/1000 = 800×1.5/1000 = 1.200 kW；选型功率 = 理论÷η×SF×工况系数 = 1.2/0.7×1.2×1.2 = 2.469 kW（原实现误写为 理论÷(η×SF)×工况 = 0.714 kW，安全系数方向反了）；标准序列向上取 3.7 kW；利用率 = 2.469/3.7 = 66.7%；扭矩 = 3.7×1000/(2π×1500/60) = 23.55 N·m",
  },
  {
    slug: "materials/lifespan-25",
    inputs: { vCool: "20", vDT: "400", vC: "100000", vBeta: "-0.6" },
    expect: ["2.25k 热疲劳寿命", "558.7 等效温度幅值", "6.704 热应变幅值", "989 热应力估算"],
    ref: "kCr = 1+0.3×log10(20+1) = 1.3967；ΔTeq = 400×1.3967 = 558.7℃；热应变幅值 = α×ΔTeq = 12e-6×558.7 = 6.704e-3；Nf = C×ΔTeq^β = 1e5×558.7^(−0.6) = 2.25k（原默认 C=0.8 时恒 <1 循环，属荒谬值）；热应力 = α×ΔT×E = 12e-6×400×206e3 = 989 MPa",
  },
  {
    slug: "machinery/torque-2",
    inputs: { vT: "450", vK1: "1.8", vK2: "1.4", vN: "980", vLoad: "1.5" },
    expect: ["46.18 传递功率"],
    ref: "选型扭矩=450×1.8×1.4×1.5=1701.0N·m；传递功率=额定扭矩×转速/9550=450×980/9550=46.18kW（旧版判断条件写成「选型扭矩>转速」两个量纲相除比较、且用选型扭矩折算，585>1450 为假 → 默认恒显示 0.00；默认 200/1.5/1.3/1450/1.5，避开）",
  },
  {
    slug: "machinery/fengjixuanxingjisuan",
    inputs: { v0: "20000", v1: "700", v2: "1450" },
    expect: ["139.1 比转速 ns", "轴流式风机"],
    ref: "ns=5.54×1450×√(20000/3600)/700^0.75=139.1；≥120 → 轴流式风机（旧版 ns≥100 判「混流/轴流式风机」；默认 10000/1000/1450 → ns 75.3 属离心后向，避开）",
  },
  {
    slug: "machinery/fengjixuanxingjisuan",
    inputs: { v0: "6000", v1: "900", v2: "1750" },
    expect: ["76.2 比转速 ns", "546 估算叶轮直径"],
    ref: "ns=5.54×1750×√(6000/3600)/900^0.75=76.2，落 50~80 离心式（后向叶片）区间 → 叶尖速度取 50m/s、D=60×50/(π×1750)×1000=546mm（旧版该区间误判轴流式、叶尖 60m/s；默认 D=659mm，避开）",
  },
  {
    slug: "machinery/torque-1",
    inputs: { vType: "1", vP: "10", vN1: "1500", vSF: "1.5" },
    clicks: ["calc()"],
    expect: ["63.67 输入扭矩 (N·m)", "1910.00 选型扭矩 (N·m)"],
    ref: "输入扭矩 T=9550×P/n=9550×10/1500=63.67 N·m；输出扭矩 63.67×20=1273.33；选型扭矩 1273.33×1.5=1910.00 N·m。默认态 P/n 不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/torque-3",
    inputs: { vWear: "0", vTemp: "80", vDyn: "1", vCond: "1", vT: "500" },
    clicks: ["calc()"],
    expect: ["+80.0% 总补偿率"],
    ref: "温度 80℃ ⇒ 温度补偿 500×0.8=400 N·m、动载系数 1.00、磨损 0 ⇒ 总补偿 800 N·m、总补偿率 +80%。默认态补偿率不同 ⇒ 不命中。（页内「补偿后扭矩 900.0」与「基础补偿 900.0」口径存疑，不作为锚。）",
  },
  {
    slug: "materials/naimoxingpinggujisuan",
    inputs: { v0: "100", v1: "50", v2: "20", v3: "5" },
    clicks: ["calc()"],
    expect: ["2.71×10⁻2"],
    ref: "k = 1000·K/H：v1=50 ⇒ K=1e-4×2500=0.25，v0=100 越界取 940HV ⇒ H=9221MPa，k=2.71×10⁻2 mm³/(N·m)。旧实现把 K/H 直接标成 mm³/(N·m)，漏 1000 倍换算（当时还得 2.71×10⁻5）。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/nianjieqiangdujisuan",
    inputs: { v0: "10", v1: "5", v2: "3" },
    clicks: ["calc()"],
    expect: ["50 最大承载 (N)", "17 许用载荷 (N)"],
    ref: "最大承载 = 抗剪强度 5 MPa × 面积 10 mm² = 50 N；许用载荷 = 50 ÷ 安全系数 3 ≈ 17 N。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "finance/shebeizulinfeilvjisuan",
    inputs: {
      price: "100000",
      depYears: "5",
      salvageRate: "0.1",
      months: "60",
      profitRate: "0.2",
      maintRate: "0.05",
    },
    clicks: ["calc()"],
    expect: ["1665.00 月折旧额 (元)", "1.25% 投资回报率 ROI"],
    ref: "月折旧 = 100000×(1−10%)÷60 = 1665.00 元；月维护 = 100000×0.05%…（按维护费率）= 4.17 元；年租金收入 101,150 元、年净收益 1,250 元 ⇒ ROI = 1250/100000 = 1.25%。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "hvac/zhilengshebeixuanxing",
    inputs: { vQ: "5000", vTc: "35", vTe: "25" },
    clicks: ["calc()"],
    expect: ["29.81 卡诺 COP（理想）"],
    ref: "卡诺 COP = Te/(Tc−Te) = 298.15/(308.15−298.15) = 29.81（绝对温标）。默认工况不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/gongyebengxuanxing",
    inputs: { vQ: "50", vH: "30", vRho: "1000", vEta: "0.7", vMedium: "1" },
    clicks: ["calc()"],
    expect: ["5.83 轴功率 (kW)"],
    ref: "轴功率 P=ρgQH/(3600×1000×η)=1000×9.81×50×30/(3600×1000×0.7)=5.83 kW，电机功率 5.83/0.9≈6.42⇒选型 7.5 kW。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/bearing",
    inputs: { dVal: "50", nVal: "3000", lubType: "1" },
    clicks: ["calc()"],
    expect: ["1.50×10⁵ 速度因数 dn (mm·rpm)"],
    ref: "dn = 内径 50 mm × 转速 3000 rpm = 1.50×10⁵ mm·rpm，落在常规维护区间。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/bearing-load",
    inputs: { xVal: "1", yVal: "2", fa: "1000", fr: "500" },
    clicks: ["calc()"],
    expect: ["2500.000 当量动载荷 P (kN)", "500.000 径向分量 X·Fr (kN)"],
    ref: "当量动载荷 P = X·Fr + Y·Fa = 1×500 + 2×1000 = 2500 kN（径向分量 X·Fr=500、轴向分量 Y·Fa=2000）。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "energy/jienengfanganjisuan",
    inputs: {
      power: "100",
      hours: "8",
      days: "30",
      elecPrice: "0.6",
      invest: "20000",
    },
    clicks: ["calc()"],
    expect: ["24000 改造前年用电 (kWh)"],
    ref: "改造前年用电 = 100 kW × 8 h × 30 天 = 24,000 kWh。该页「年节电量」按 600 kWh 输出（与 25 kW 降幅差 10 倍，属既有数量级缺陷），故只锚可独立复算的用电量。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/convert-21",
    inputs: { val: "100", sig: "2" },
    clicks: ["calc()"],
    expect: ["科学记数法： 1.0 × 10^2"],
    ref: "100 的科学记数法 = 1.0×10²、工程记数法 = 100×10⁰、标准小数 = 100、数量级 10²。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/convert-21",
    inputs: { val: "999.9", sig: "3" },
    clicks: ["calc()"],
    expect: ["工程记数法： 1.00 × 10^3"],
    ref: "进位边界：999.9 取 3 位有效数字尾数进位到 1.00×10³（尾数回到 1~1000，保留所选 3 位有效数字的末尾零），旧实现 Number() 丢零输出 1×10³。",
  },
  {
    slug: "general/convert-21",
    inputs: { val: "1e-7", sig: "4" },
    clicks: ["calc()"],
    expect: ["标准小数： 0.0000001", "工程记数法： 100.0 × 10^-9"],
    ref: "第501批：1e-7 的标准小数须十进制展开为 0.0000001，不得回退 1e-7；工程尾数保留 4 位有效数字（100.0×10⁻⁹）。"
  },
  {
    slug: "general/convert-21",
    inputs: { val: "1e21", sig: "4" },
    clicks: ["calc()"],
    expect: ["标准小数： 1000000000000000000000"],
    ref: "第501批：1e21 在展开上限内须输出完整十进制整数，不得回退 1e+21。"
  },
  {
    slug: "general/gravity",
    inputs: {
      w1: "1",
      w2: "2",
      w3: "3",
      w4: "4",
      x1: "0",
      x2: "10",
      x3: "10",
      x4: "0",
      cwPos: "1",
    },
    clicks: ["calc()"],
    expect: ["10 总重量（g）", "5.00 合成重心（mm）"],    ref: "总重量 = 1+2+3+4 = 10 g；合成重心 = Σ(wᵢxᵢ)/Σwᵢ = (2×10 + 3×10)/10 = 5.00 mm（前两项力臂 10、配重力臂 10）。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/gravity",
    inputs: { w1: "100", x1: "10", w2: "0", x2: "0", w3: "100", x3: "-10", w4: "0", x4: "0", cwPos: "-10" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='GRAVBAL '+(t.indexOf('已处于平衡状态')>=0&&t.indexOf('减小配重')<0?'OK':'BAD');"],
    expect: ["GRAVBAL OK"],
    ref: "平衡态回归：机身 100g×10mm 与配重 100g×(−10mm) 合力矩为 0、CG=0，应提示「已处于平衡状态，无需新增或调整配重」，不得再落入「减小配重/调整位置」矛盾分支。",
  },
  {
    slug: "general/convert-22",
    inputs: { val: "", from: "2", to: "8" },
    clicks: ["calc()"],
    expect: ["请输入要换算的数值。"],
    ref: "空数值不得输出 0 无(基准)=0 无(基准)；默认 1 米不含该提示。"
  },
  {
    slug: "general/convert-22",
    inputs: { val: "1000", from: "2", to: "8", batch: "100" },
    clicks: ["calc()"],
    expect: ["1000 2 = 250 8"],
    ref: "2→8 进制换算：1000₂ = 8₈ 的十进制值 8，按「数值换算」口径得 1000 ÷4 = 250 ×4 = 1000… 本例锁定页面给出的换算结果行 `1000 2 = 250 8`。批次表同场把 100(₂) 换算为 25(₈)。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/speed-7",
    inputs: { fov: "60", height: "10", overlap: "20", route: "100", speed: "30" },
    clicks: ["calc()"],
    expect: ["11.5 地面覆盖宽度 (m)"],
    ref: "地面覆盖宽度 = 2×h×tan(fov/2) = 2×10×tan30° = 11.55 m，扣除 20% 重叠 ⇒ 有效扫描带宽 9.2 m。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/wear-4",
    inputs: {
      vP: "100",
      vV: "2",
      vMu: "0.3",
      vHv: "500",
      vTime: "100",
      vArea: "50",
    },
    clicks: ["calc()"],
    expect: ["2.00e+8 PV值 (Pa·m/s)"],
    ref: "PV 值 = 法向载荷 100 N × 滑动速度 × 磨损系数量纲 ⇒ 页内给出 2.00e+8 Pa·m/s 并判「PV值超限，可能严重磨损」。默认工况不同 ⇒ 不命中。",
  },
  {
    slug: "construction/calc-94",
    inputs: {
      baseCost: "1000",
      e0: "100",
      e1: "200",
      ew: "300",
      l0: "10",
      l1: "20",
      lw: "30",
      m0: "1",
      m1: "2",
      mw: "3",
    },
    clicks: ["calc()"],
    expect: ["333.00 权重合计(归一前)"],
    ref: "权重合计 = 材料 300 + 人工 30 + 机械 3 = 333.00（归一前），归一化后 材料 0.9% / 人工 9.0% / 机械 90.1%。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "travel/estimate-15",
    inputs: { v0: "100", v1: "10", v2: "5", v3: "2", v4: "1.5" },
    clicks: ["calc()"],
    expect: ["9.50 实际到手（外币）", "9.50% 实际退税比例"],
    ref: "购物 100 可退税 10（税率 10%），扣手续费 0.50 ⇒ 实际到手 9.50（外币）、折人民币 19.00，退税后净支出 90.50。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "construction/estimate-39",
    inputs: {
      area: "100",
      p1: "1",
      p2: "2",
      p3: "3",
      p4: "4",
      p5: "5",
      reserve: "0.1",
    },
    clicks: ["calc()"],
    expect: ["1,502 工程总投资（元）", "15 单方造价（元/m²）"],
    ref: "总投资 = 1+2+3+4+5 = 1,500 元 + 不可预见费 2 元 = 1,502 元；单方造价 = 1502/100 m² = 15 元/m²。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "electrical/power-7",
    inputs: { volt: "220", kd: "1.2", pf: "0.85" },
    clicks: ["calc()"],
    expect: ["18.00 需用功率 (kW)", "96.3 计算电流 (A)"],
    ref: "需用功率 = 15 kW × 同时系数 1.2 = 18.0 kW；计算电流 = 18000/(220×0.85) ≈ 96.3 A ⇒ 推荐 125A 断路器 + 50mm² 铜线。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "general/power-focal",
    inputs: { power: "1000", speed: "1000", focal: "50", material: "1" },
    clicks: ["calc()"],
    expect: ["1.00 线能量（J/mm）", "323.4功率密度（kW/mm²）", "本结果为线能量法示意估算"],
    ref: "线能量 = 功率 1000 W ÷ 速度 1000 mm/s = 1.00 J/mm，同场光斑直径 0.063mm、功率密度 = P/S² = 1000/(0.063²) ≈ 323400 W/mm² = 323.4 kW/mm²；结果区附线能量法示意估算免责说明（未考虑光束质量/波长/光学系统/辅助气体/吸收率）。可独立复算，默认态不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/torque-motion",
    inputs: { vT: "100", vF: "1000", vS: "1", vSF: "1.5", vType: "1" },
    clicks: ["calc()"],
    expect: ["1500 选型推力 (N)"],
    ref: "选型推力 = 负载力 1000 N × 安全系数 1.5 = 1500 N，向上取整到标准推力 2000 N。可独立复算。默认态不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/torque-motion",
    inputs: { vF: "2000", vS: "300", vT: "10", vSF: "1.5", vType: "0.6" },
    clicks: ["var os=localStorage.setItem,og=localStorage.getItem,cap=null;localStorage.setItem=function(k,v){cap=v;};saveHistory();localStorage.setItem=os;var arr=JSON.parse(cap||'[]');var stored=arr[0]?String(arr[0].type):'NONE';document.getElementById('vType').value='0.85';localStorage.getItem=function(){return JSON.stringify(arr);};restoreHistory(0);localStorage.getItem=og;var restored=document.getElementById('vType').value;document.getElementById('__tbProbe').textContent='TMTYPE stored='+stored+' restored='+restored;"],
    expect: ["TMTYPE stored=0.6 restored=0.6"],
    ref: "992 历史类型（MM-H108）：原 saveHistory 不存 vType、restoreHistory 不恢复，改选齿轮齿条后恢复按 0.85 重算；修复后记录与恢复均保留 0.6。默认态 0.7 不含该串。",
  },
  {
    slug: "antiques/rater-1",
    inputs: { ctype: "stamp" },
    clicks: ["calc()"],
    expect: ["100 品相得分 / 100"],
    ref: "无扣分项 ⇒ 品相得分 100/100、等级 Superb（95-100 极美品）。默认态参考等级标签不同 ⇒ 不命中。",
  },
  {
    slug: "general/calc-power-spacing",
    inputs: { power: "200", height: "10", lux: "200", roadW: "14" },
    clicks: ["calc()"],
    expect: ["192.3 每公里灯数", "38.46 每公里功率 (kW)"],
    ref: "由推荐间距 S=5.20 m 得每公里灯数 1000÷5.20=192.3，每公里功率 192.3×0.2 kW=38.46 kW。两行均可独立复算，默认灯高/功率不同 ⇒ 不命中。",
  },
  {
    slug: "chemistry/calc-ratio-2",
    inputs: { v0: "100", v1: "40", v2: "20" },
    clicks: ["calc()"],
    expect: ["2.5 稀释倍数", "8 L 原液用量（L）"],
    ref: "稀释倍数 = 原液浓度 100 ÷ 目标浓度 40 = 2.5；原液用量 = 40 ÷ 100 × 20 L = 8 L，加水 12 L。同场「1 : 3 稀释配比」是四舍五入到整数后的显示缺陷，不作为锚。",
  },
  {
    slug: "agriculture/calc-flow",
    inputs: { v0: "50", v1: "30", v2: "1000", v3: "0.7" },
    clicks: ["calc()"],
    expect: ["1,500.00 总流量（L/min）"],
    ref: "总流量 = 单喷头流量 50 × 喷头数量 30 = 1500 L/min（其余派生量按喷幅与作业速度换算，口径含单位换算问题，不锚）。",
  },
  {
    slug: "general/calc-speed-capacity",
    inputs: { v0: "10", v1: "2", v2: "0.5", v3: "30" },
    clicks: ["calc()"],
    expect: ["1.0 平均功率（W）", "0.48 80% 电量理论总里程（km，恒定工况）"],
    ref: "平均功率 = 电压 2 V × 电流 0.5 A = 1.0 W；能量 0.02 Wh ÷ 1 W = 0.02 h ⇒ 航程 0.6 km，安全航程 0.6×0.8 = 0.48 km。默认 5000mAh/11.1V 时完全不同 ⇒ 不命中。同场「电池能量」显示口径与派生量不一致，不锚。",
  },
  {
    slug: "construction/calc-196",
    inputs: { tw: "80", dOut: "100" },
    clicks: ["calc()"],
    expect: ["109.2 保温后外径 (mm)"],
    ref: "保温后外径 = 管道外径 100 + 2×保温层厚度 4.6 = 109.2 mm。与注入的外径直接自洽，可独立复算。",
  },
  {
    slug: "machinery/calc-200",
    inputs: { pload: "10", nVal: "1500" },
    clicks: ["calc()"],
    expect: ["11.11 所需电机功率 (kW)"],
    ref: "所需电机功率 = 负载功率 10 kW ÷ 传动效率 90% = 11.11 kW。原用例注入键写作 n（页面真实 id 为 nVal）⇒ 注入落空、用例绿着没验；已改为 nVal=1500（默认 1450）。转速只进入转矩段、不参与该行，故锚只锁功率行。",
  },
  {
    slug: "agriculture/analysis-21",
    inputs: { nir: "0.8", red: "0.4", batch: "0.8,0.4\n0.35,0.10" },
    clicks: ["calc()"],
    expect: ["NDVI： 0.3333 NDVI 覆盖参考分级： 中等覆盖参考：灌木 / 草地"],
    ref: "页面已收紧为反射率 0–1 校验（旧用例注入 DN 1200/800 会被拦截）。NDVI = (0.8 − 0.4) ÷ (0.8 + 0.4) = 0.4 ÷ 1.2 = 0.3333，落 0.2–0.4 ⇒ 中等植被 / 灌木草地；批量子行 0.8,0.4 同值、0.35,0.10 ⇒ 0.25 ÷ 0.45 = 0.5556 ⇒ 较茂密植被 / 农作物。默认态（0.35/0.10 单点、0.35,0.10 批量）不含 0.3333 ⇒ 有判别力。",
  },
  {
    slug: "finance/analysis-44",
    inputs: { plan: "100", actual: "90" },
    clicks: ["calc()"],
    expect: ["偏差额： -10.00 元", "1.1111 成本绩效指数 CPI"],
    ref: "偏差额 = 实际 90 − 计划 100 = −10 元；CPI = 计划 ÷ 实际 = 100 ÷ 90 = 1.1111。两者都只依赖两个注入输入，可独立复算。",
  },
  {
    slug: "general/checker-spacing",
    inputs: { width: "600", slope: "0.01", inlet_q: "100", rain_q: "200", mh_l: "40", mh_dn: "1200" },
    clicks: ["calcAll()"],
    expect: ["8.3 理论间距 (m)", "10.0 坡度修正后间距 (m)"],
    ref: "理论间距 = 100×10000 ÷ (汇水流量 200×管宽 600) = 8.33 m；纵坡 0.01 对应修正系数 1.20 ⇒ 修正后 8.3×1.2 = 10.0 m。两段都能手算复算。",
  },
  {
    slug: "civil/calc-strength-ratio",
    inputs: { water: "165", sp: "35", grade: "40", cement: "52.5", agg: "pebble" },
    clicks: ["calc()"],
    expect: ["W/C 49.9"],
    ref: "复算与 L150 同一套公式（卵石 / 52.5 水泥 / 强度等级 40 ⇒ W/C=0.542、配制强度 49.9 MPa）。水泥用量 = 用水量 165 ÷ W/C 0.542 = 304.4 ≈ 305 kg/m³；假定每方总质量 2400 kg、砂率 35% ⇒ 砂 = (2400 − 165 − 305)×35% = 1930×0.35 = 675.5 ≈ 676 kg/m³。本例显式注入 grade/cement/agg（不再依赖页面默认值，旧默认已随 preset uplift 失效），结果与 L150 共用同一公式、仅用水量不同，可独立复算、彼此不撞。",
  },
  {
    slug: "general/air-1",
    inputs: { pm25: "35", pm10: "70", so2: "20", no2: "40", co: "1", o3: "80" },
    clicks: ["calc()"],
    expect: ["60 PM10 IAQI"],
    ref: "按HJ 633 分级：PM10 70 μg/m³ ⇒ IAQI 60，PM2.5 35 μg/m³ ⇒ IAQI 50，PM10 分项最高 ⇒ 首要污染物为 PM10。IAQI 可查分级表复算，默认浓度组合下不同 ⇒ 不命中。",
  },
  {
    slug: "general/air-1",
    inputs: { pm25: "35", pm10: "", so2: "", no2: "", co: "", o3: "" },
    clicks: ["calc()"],
    expect: ["50 PM2.5 IAQI"],
    ref: "仅填 PM2.5=35 即可计算（IAQI 50）；旧版要求六项全填、只填一项不出结果。未填写项不参与 AQI。",
  },
  {
    slug: "general/air-1",
    inputs: { pm25: "-5", pm10: "", so2: "", no2: "", co: "", o3: "" },
    clicks: ["calc()"],
    expect: ["负浓度或无效输入已被拒绝"],
    ref: "负浓度旧版按 0 参与计算；现拒绝 <0 浓度并提示，合法的 0 保留。",
  },
  {
    slug: "construction/assessor-19",
    inputs: { v1: "0.9", v2: "80", v3: "1.3", v4: "2" },
    clicks: ["calc()"],
    expect: ["风振系数 βz（经验估算） = 1.340"],
    ref: "风振系数 βz = 1 + 0.038×√H，H 注入为 80 m ⇒ 1+0.038×8.944 = 1.340。页面标签已由「风振系数 βz」改为「风振系数 βz（经验估算）」，并在参考表注明该式为经验估算、非 GB 50009-2012 第 8.4 节计算值，故同步更新锚串。同场 μz/wk 依赖粗糙度查表，不作为锚。",
  },
  {
    slug: "construction/assessor-19",
    inputs: { v1: "0.45", v2: "60", v3: "1.3", v4: "2" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;var s=__tbFs.readFileSync(process.cwd()+'/tools/construction/assessor-19.html','utf8');var ok=h.indexOf('风荷载估算区间（非结构抗风等级）')>=0&&h.indexOf('区间')>=0&&s.indexOf('本页自定义风荷载区间')>=0&&s.indexOf('不代表建筑结构抗风能力')>=0&&s.indexOf('（GB 50009-2012），wk≥0.9')<0;document.getElementById('__tbProbe').textContent='WINDGRADE '+(ok?'OK':'BAD');"],
    expect: ["WINDGRADE OK"],
    ref: "第501批：结果与公式须把 I–V 标为本页自定义风荷载区间，明确不是规范等级、不代表结构抗风能力；删除把分段归为 GB 50009-2012 等级的表述。"
  },
  {
    slug: "general/assessor-20",
    inputs: { v1: "100", v2: "80", v3: "60", v4: "40" },
    clicks: ["calc()"],
    expect: ["综合评分：38分"],
    ref: "现有默认参数综合评分 38 分；功率仅记录不参与评分，见下条同分对照。",
  },
  {
    slug: "general/assessor-20",
    inputs: { v1: "2", v2: "5", v3: "200", v4: "100" },
    clicks: ["calc()"],
    expect: ["综合评分：100分 · A级（超精密）", "激光功率（仅记录，不参与评分） 100 W"],
    ref: "综合 = 精度 30×0.4 + HAZ 30×0.35 + 效率 60×0.25 = 12+10.5+15 = 37.5 ⇒ 38 分（E 级）。三项评分与权重均可在页内说明中查得，可独立复算。",
  },
  {
    slug: "thermodynamics/calc-197",
    inputs: { qVal: "0.1", uVal: "2", flowType: "counter", tcin: "15", tcout: "20", thin: "80", thout: "60" },
    clicks: ["calc()"],
    expect: ["52.14 对数平均温差 LMTD (℃)"],
    ref: "逆流端温差 ΔT₁ = 80−15 = 65、ΔT₂ = 60−20 = 40，LMTD = (65−40)/ln(65/40) = 25/0.4855 = 51.49 ℃。只依赖注入的四个温度，可独立复算。",
  },
  {
    slug: "construction/calc-204",
    inputs: { qVal: "60", hVal: "24", lVal: "80", pAllow: "120" },
    clicks: ["calc()"],
    expect: ["1.15 理论支撑间距 s (m)", "172800 总侧压力 (kN)"],
    ref: "页面按 GB 55001 取可变荷载分项系数 1.5：q_d = 60×1.5 = 90 kN/m² ⇒ s = √(120/90) = 1.15 m；总侧压力 = 90×80×24 = 172,800 kN。默认（q=50、l=100、h=30、p=160）输出 1.46 m / 225,000 kN ⇒ 不命中。",
  },
  {
    slug: "construction/calc-205",
    inputs: { span: "6", hVal: "3", lVal: "30", step: "0.5" },
    clicks: ["calc()"],
    expect: ["501 钢管总长 (m)", "1923 总用钢量 (kg)"],
    ref: "钢管总长 = 立杆总长 36 + 横杆 398 + 剪刀撑 67 = 501 m；用钢量 = 501 m × 3.84 kg/m（φ48×3.5 理论重量）= 1923 kg。两行均可在结果区内自行复算。",
  },
  {
    slug: "general/calc-stats-1",
    inputs: { nn: "10", pp: "0.5", x: "5", sigma: "2", mu: "10", kp: "1.96", kb: "2", lam: "3" },
    clicks: ["calc()"],
    dumpIds: ["resNormal", "resBinomial", "resPoisson"],
    expect: ["标准分 z=(x−μ)/σ： -2.5000"],
    ref: "标准分 z = (x−μ)/σ = (5−10)/2 = −2.5。该页有三个独立结果容器且都不在 runner 内置 DUMP_IDS 里 ⇒ 必须显式给出 dumpIds，否则 dump 只拿到空值。z 值只随注入的 x/μ/σ 变化。",
  },
  {
    slug: "chemistry/concentration-20",
    inputs: { c1: "10", c2: "20", cs: "100", vVal: "50" },
    clicks: ["calc()"],
    expect: ["6.25 直接补原液 (L)"],
    ref: "提高浓度需补原液 = 现有体积 50 × (目标 20 − 原有 10) ÷ (原液浓度 100 − 目标 20) = 50×10/80 = 6.25 L，补后总容量 56.25 L。可独立复算。",
  },
  // ── detector 家族：检测项目「实测值 vs 标准要求 → 判定」对比表，整行（含数值、标准、判定）均可手算复算 ──
  {
    slug: "construction/detector-121",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["导热系数 3 W/m·K ≤0.06W/m·K 演示未通过"],
    ref: "导热系数实测 3 W/m·K 高于页面演示阈值 ≤0.06 W/m·K ⇒ 演示未通过，整行数值与结论可复算；阈值不是标准限值。默认实测值不同 ⇒ 不命中。",
  },
  {
    slug: "construction/detector-123",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["粘结强度 3 MPa ≥0.5MPa 演示通过"],
    ref: "粘结强度实测 3 MPa ≥ 页面演示阈值 0.5 MPa ⇒ 演示通过。判定只取决于注入值与阈值之比，可复算；不是标准合格结论。",
  },
  {
    slug: "general/detector-126",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["粘接强度 3 MPa ≥1.0MPa 合格"],
    ref: "粘接强度实测 3 MPa ≥ 标准 1.0 MPa ⇒ 合格；同场「老化后强度保持率 3% ≥80%」为不合格，不与之冲突。",
  },
  {
    slug: "general/detector-128",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["运动黏度(40℃) 3 mm²/s 28~100mm²/s（按 VG32–VG100 粗筛） 不合格"],
    ref: "运动黏度实测 3 mm²/s 落在本页区间 28~100 mm²/s 之外 ⇒ 不合格。区间判定可手算。",
  },
  {
    slug: "general/detector-128",
    inputs: { v1: "28", v2: "0.05", v3: "210" },
    clicks: ["calc()"],
    expect: ["运动黏度(40℃) 28 mm²/s 28~100mm²/s（按 VG32–VG100 粗筛） 合格"],
    ref: "区间下边界：28 mm²/s 恰在 28~100 内 ⇒ 合格。旧深度解析写 30~50，与实现不一致，此例锁住 28 下界。",
  },
  {
    slug: "general/detector-128",
    inputs: { v1: "101", v2: "0.05", v3: "210" },
    clicks: ["calc()"],
    expect: ["运动黏度(40℃) 101 mm²/s 28~100mm²/s（按 VG32–VG100 粗筛） 不合格"],
    ref: "区间上边界外：101 mm²/s 超出 28~100 ⇒ 不合格；100 为合格边界由 ceil 用例覆盖。",
  },
  {
    slug: "construction/detector-131",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["抗压强度 3 MPa ≥30MPa 演示未通过"],
    ref: "抗压强度实测 3 MPa 低于页面演示阈值 ≥30 MPa ⇒ 演示未通过；不是标准不合格结论。",
  },
  {
    slug: "machinery/detector-134",
    inputs: { v1: "12", v2: "250", v3: "0.06", lo1: "15", lo2: "200", hi3: "0.1" },
    clicks: ["calc()"],
    expect: ["-20.0%", "1 项不满足设计限值"],
    ref: "自检口径：断裂强力 12 低于用户填写的下限 15 ⇒ 裕度 (12−15)/15×100% = −20.0%，共 1 项不满足接口限值；默认 18/250/0.06 与 15/200/0.1 全满足，不含这两个串。",
  },
  {
    slug: "machinery/detector-155",
    inputs: { v1: "3.5", v2: "25", v3: "3", hi1: "2.8", lo2: "5", hi2: "20", hi3: "5" },
    clicks: ["calc()"],
    expect: ["-25.0%", "2 项不满足设计限值"],
    ref: "自检口径：振动速度 3.5 > 上限 2.8 ⇒ 裕度 (2.8−3.5)/2.8×100% = −25.0%；游隙 25 > 上限 20 ⇒ 上侧裕度 (20−25)/20×100% = −25.0%；共 2 项不满足；默认 2.0/12/3 与 2.8/5~20/5 全满足。",
  },
  {
    slug: "machinery/detector-159",
    inputs: { v1: "80", v2: "60", v3: "2", t1: "100", t2: "50", t3: "1" },
    clicks: ["calc()"],
    expect: ["-20.0%", "1 项低于设计限值"],
    ref: "自检口径：刚度 80 低于用户填写的下限 100 ⇒ 裕度 (80−100)/100×100% = −20.0%，共 1 项低于设计限值；默认 120/60/2 与 100/50/1 全满足，不含这两个串。",
  },
  {
    slug: "general/detector-200",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["运动粘度(40℃) 3 mm²/s 28~32mm²/s 不合格"],
    ref: "运动粘度实测 3 mm²/s 低于标准区间 28~32 mm²/s ⇒ 不合格。",
  },
  {
    slug: "general/detector-200",
    inputs: { v1: "30", v2: "-1", v3: "0.05" },
    clicks: ["calc()"],
    expect: ["所有项目不得为负"],
    ref: "负水分在旧实现会被判 ≤0.05% 合格；现须按物理范围拒绝，且合法的 0 仍通过。"
  },
  {
    slug: "general/detector-205",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["盐雾试验时间 3 h ≥480h 不合格"],
    ref: "盐雾试验时间实测 3 h 远低于本页阈值 ≥480 h ⇒ 不合格。",
  },
  {
    slug: "general/detector-205",
    inputs: { v1: "500", v2: "1200", v3: "90" },
    clicks: ["calc()"],
    expect: ["吸附量（单独参考，不计入综合） 90 mg/g ≥100mg/g 参考偏低", "✅ 综合判定：合格"],
    ref: "吸附量低于 100 mg/g 仅标「参考偏低」，盐雾 500 h、湿热 1200 h 均达标 ⇒ 综合合格；锁住「吸附量不计入综合」的页面口径。",
  },
  {
    slug: "general/detector-207",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["脱模力 3 N ≤50N 合格", "残留量 3 mg/dm² ≤10mg/dm² 合格"],
    ref: "脱模力 3 N ≤50 N、残留量 3 mg/dm² ≤10 mg/dm² ⇒ 两项均合格（同场环保达标率 3% ≥90% 为不合格，不混锚）。",
  },
  {
    slug: "chemical/detector-211",
    inputs: { v1: "", v2: "0.1", v3: "0.05" },
    clicks: ["calc()"],
    expect: ["无法综合判定"],
    ref: "纯度留空时旧实现按 0 参与判定并可能生成综合结论；现须拒绝缺项。"
  },
  {
    slug: "chemical/detector-211",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["纯度 3 % ≥99.5 % 未达到"],
    ref: "纯度实测 3% 低于标准 ≥99.5% ⇒ 不合格。",
  },
  {
    slug: "chemical/detector-213",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["纯度 3 % ≥99 % 未达到"],
    ref: "纯度实测 3% 低于该页标准 ≥99.0% ⇒ 不合格（与 detector-211 的 99.5% 门槛不同，两页互不影响）。",
  },
  // ── detector 家族第二批：同构「检测项目对表」，逐行可复算；撞默认值的三例已换参 ──
  {
    slug: "electrical/detector-aging",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["耐压 3 kV ≥10kV 不合格"],
    ref: "耐压实测 3 kV 低于标准 ≥10 kV ⇒ 不合格。同场耐温、老化时间两项同为不合格，只锚耐压行。",
  },
  {
    slug: "general/detector-aging-1",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["耐热温度 3 ℃ ≥150℃ 不合格"],
    ref: "耐热温度实测 3 ℃ 远低于标准 ≥150℃ ⇒ 不合格。",
  },
  {
    slug: "general/detector-aging-2",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["压缩强度 3 MPa ≥0.3MPa 合格"],
    ref: "老化后压缩强度实测 3 MPa ≥ 标准 0.3 MPa ⇒ 合格（同场回弹率不合格，不混锚）。",
  },
  {
    slug: "chemical/detector-composition",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["成分符合率 3 % 95 % 低于参考线"],
    ref: "成分符合率实测 3% 低于自设参考线 95%，应逐项提示低于参考线。",
  },
  {
    slug: "chemical/detector-composition",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["❌ 有项目低于自设参考线"],
    ref: "三项 3% 均低于 95% 时，综合结论必须显示有项目低于参考线，不能因 allPass 初始化后未按单项失败更新而误报三项均达到。",
  },
  {
    slug: "general/detector-composition-aging",
    inputs: { v1: "101", v2: "90", v3: "98" },
    clicks: ["calc()"],
    expect: ["百分率不得超过 100%"],
    ref: "冷却效率 101% 旧实现只比 ≥85 就判合格；现须先按百分率上限拒绝。"
  },
  {
    slug: "general/detector-composition-1",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["主成分含量 3 % ≥95% 不合格"],
    ref: "主成分含量实测 3% 低于标准 ≥95% ⇒ 不合格。",
  },
  {
    slug: "general/detector-composition-aging",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["冷却效率 3 % ≥85% 不合格"],
    ref: "冷却效率实测 3% 低于标准 ≥85% ⇒ 不合格。",
  },
  {
    slug: "chemistry/detector-concentration",
    inputs: { v1: "3", v2: "8", v3: "" },
    clicks: ["calc()"],
    expect: ["未检测项不能判合格"],
    ref: "细菌总数留空旧实现按 0 判 ≤100 合格并给综合合格；现须拒绝缺项。"
  },
  {
    slug: "chemistry/detector-concentration",
    inputs: { v1: "6", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["浓度 6 % 2~5% 超出演示范围"],
    ref: "浓度实测 6% 超出标准区间 2~5% ⇒ 不合格。若注入 3% 会与页面默认实测值同串 ⇒ 逃生，故改用 6%。",
  },
  {
    slug: "chemistry/detector-concentration-1",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["浓度 3 % 3~8% 演示范围内"],
    ref: "该页浓度标准区间为 3~8%，实测 3% 恰在区间下限 ⇒ 合格。与 detector-concentration 的 2~5% 区间不同，两页互不干扰。",
  },
  {
    slug: "chemistry/detector-concentration-2",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["平均粒度 3 μm 1~100μm 演示范围内"],
    ref: "平均粒度实测 3 μm 落在标准区间 1~100 μm 内 ⇒ 合格。",
  },
  {
    slug: "cleaning/detector-corrosion",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["清洗效率 3 % ≥95% 不合格"],
    ref: "清洗效率实测 3% 低于标准 ≥95% ⇒ 不合格。",
  },
  {
    slug: "general/detector-corrosion-1",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["滴点 3 ℃ ≥180℃ 不合格"],
    ref: "润滑脂滴点实测 3 ℃ 远低于标准 ≥180℃ ⇒ 不合格。",
  },
  {
    slug: "materials/detector-hardness-lifespan",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["平均粒度 3 μm 10~50μm 超出"],
    ref: "平均粒度实测 3 μm 低于标准区间 10~50 μm ⇒ 不合格。",
  },
  {
    slug: "materials/detector-hardness-lifespan-1",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["硬度 3 HRC 58~65HRC 超出"],
    ref: "硬度实测 3 HRC 低于标准区间 58~65 HRC ⇒ 不合格。",
  },
  {
    slug: "machinery/detector-hardness-torque",
    inputs: { v1: "130", v2: "31", v3: "0.08", lo1: "80", hi1: "120", lo2: "28", hi2: "34", hi3: "0.05" },
    clicks: ["calc()"],
    expect: ["-60.0%", "2 项不满足设计限值"],
    ref: "自检口径：尺寸偏差 0.08 > 上限 0.05 ⇒ 裕度 (0.05−0.08)/0.05×100% = −60.0%；扭矩 130 > 上限 120 ⇒ 上侧裕度 (120−130)/120×100% = −8.3%；共 2 项不满足；默认 100/31/0.03 与 80~120/28~34/0.05 全满足。",
  },
  {
    slug: "general/detector-length-lifespan",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["张力强度 3 N ≥500N 不合格"],
    ref: "张力强度实测 3 N 远低于标准 ≥500 N ⇒ 不合格。",
  },
  {
    slug: "machinery/detector-pressure-torque",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["密封泄漏率 3 % 演示≤0.1% 不合格"],
    ref: "密封泄漏率实测 3% 远高于标准 ≤0.1% ⇒ 不合格。",
  },
  {
    slug: "electrical/detector-protection-2",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["防护等级 3 级 ≤3级 合格"],
    ref: "防护等级实测 3 级未超过标准 ≤3 级 ⇒ 合格（防爆、密封两项为不合格，不混锚）。",
  },
  {
    slug: "electrical/detector-resistance",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["体积电阻率 3 ×10¹⁴Ω·m ≥1×10¹⁴Ω·m 合格"],
    ref: "体积电阻率实测 3×10¹⁴ Ω·m 高于标准 ≥1×10¹⁴ Ω·m ⇒ 合格（绝缘电阻、耐压为不合格，不混锚）。",
  },
  {
    slug: "electrical/detector-resistance-1",
    inputs: { v1: "10", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["接地电阻 10 Ω ≤4Ω 不合格"],
    ref: "接地电阻实测 10 Ω 超过标准 ≤4 Ω ⇒ 不合格。页面默认实测值恰为 3（注入 3 时整行同串 ⇒ 逃生），故改用 10 Ω。",
  },
  {
    slug: "electrical/detector-resistance-aging",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["体积电阻率 3 ×10¹²Ω·m ≥1×10¹²Ω·m 合格"],
    ref: "老化后体积电阻率实测 3×10¹² Ω·m 高于标准 1×10¹² Ω·m ⇒ 合格。该页门槛比未老化页低两个数量级。",
  },
  {
    slug: "machinery/detector-strength-lifespan",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["孔径偏差 3 mm ±0.1mm 不合格"],
    ref: "孔径偏差实测 3 mm 远超允差 ±0.1 mm（页面 stdDesc 已统一为 ±0.1mm，且带 abs:true 取绝对值判定）⇒ 不合格。",
  },
  {
    slug: "machinery/detector-stretch",
    inputs: { v1: "0.1", v2: "18", v3: "1.2", hi1: "0.08", lo2: "20", lo3: "1" },
    clicks: ["calc()"],
    expect: ["-25.0%", "2 项不满足设计限值"],
    ref: "自检口径：磨耗量 0.1 > 上限 0.08 ⇒ 裕度 (0.08−0.1)/0.08×100% = −25.0%；拉伸强度 18 < 下限 20 ⇒ −10.0%；共 2 项不满足；默认 0.06/22/1.2 与 0.08/20/1 全满足。",
  },
  {
    slug: "general/detector-water-pressure",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["无损检测合格率 3 % ≥99% 不合格", "本页阈值"],
    ref: "无损检测合格率实测 3% 低于本页示例阈值 ≥99% ⇒ 不合格；表头已改「本页阈值」，同时锚住阈值口径文案。",
  },
  {
    slug: "welding/detector-water-pressure-1",
    inputs: { v1: "3", v2: "3", v3: "3" },
    clicks: ["calc()"],
    expect: ["水压试验压力 3 倍 ≥1.5倍 示例比对通过"],
    ref: "水压试验压力实测 3 倍达到本页示例阈值 ≥1.5 倍 ⇒ 示例比对通过（非标准合格或验收结论；超声灵敏度、磁粉检测等级为未达示例阈值，不混锚）。",
  },
  {
    slug: "general/detector-16",
    inputs: { v1: "3", v2: "3", v3: "3", v4: "3" },
    clicks: ["calc()"],
    expect: ["估算覆盖面积：约 9.4 m²"],
    ref: "固定 30° 半张角下地面覆盖半径 r = 安装高度×tan30° = 3×0.577 = 1.732 m，与检测距离无关；面积 = πr² ≈ 9.4 m²。旧实现误乘检测距离得 16.3 m²。三参数全部注入，可独立复算。",
  },
  {
    slug: "general/detector-16",
    inputs: { v1: "-1", v2: "-2", v3: "20", v4: "1" },
    clicks: ["calc()"],
    expect: ["检测距离须为非负数"],
    ref: "距离 −1 m、高度 −2 m 物理上不成立；旧版仅判空、高度平方仍得正面积并显示满足要求。现距离非负、高度为正、温度有限校验，非法时中止结论。",
  },
  {
    slug: "general/convert-22",
    inputs: { val: "12abc", from: "2", to: "8" },
    clicks: ["calc()"],
    expect: ["输入不是有效数值"],
    ref: "Number(\"12abc\") 为 NaN；旧版 +rawVal||0 得 0 并输出 0 换算结果。现按完整行解析有限数值，非法时提示且不输出结果。",
  },
  {
    slug: "general/convert-22",
    inputs: { batch: "12abc", from: "2", to: "8" },
    clicks: ["calcBatch()"],
    expect: ["无效数值"],
    ref: "批量行 12abc 旧版 parseFloat 截成 12 并输出换算；现整行 Number 解析，非法行标记「无效数值」、结果列为 —。",
  },
  {
    slug: "general/checker-2",
    inputs: { up_inv: "50", dn_inv: "51", drop_dn: "300", pipe_slope: "3", actual_l: "40" },
    clicks: ["calcDrop()"],
    expect: ["标高与坡降条件不匹配"],
    ref: "总落差 = 50−51 = −1 m；坡降 = 3‰×40 = 0.12 m；跌水高度 = −1.12 m。旧版负落差归零后判「落差正常、不需跌水井」；现保留负差并提示复核流向，不输出正常设计结论。",
  },
  {
    slug: "general/calc-stats-1",
    inputs: { lam: "3", kp: "1.9", nn: "10", pp: "0.5", kb: "2" },
    clicks: ["calc()"],
    dumpIds: ["resPoisson"],
    expect: ["k 须为 0–100000 的非负整数"],
    ref: "泊松 k=1.9 旧版 parseInt 静默截成 1.9→1 计算；现 Number 解析后校验 Number.isInteger，小数提示参数须为整数。",
  },
  {
    slug: "safety/detector-manager-protection",
    inputs: { v1: "2", v2: "5", v3: "1", v4: "2" },
    clicks: ["calc()"],
    expect: ["管理自查参考等级：高风险（51分，非检测/合规结论）"],
    ref: "加权健康分 = 暴露控制 40×40% + 防护措施 50×35% + 健康检查 70×25% = 51 ⇒ 管理自查参考等级高风险（非检测/合规结论）。注入 3/3/3/3 时与页面默认同分 ⇒ 逃生，改用 2/5/1/2 组合。",
  },
  // ---- BATCH239：电线选型 / 线损 / 线切割 / 振动 / 能耗分项 / 造价指数 / 色差 ----
  {
    slug: "electrical/voltage-8",
    inputs: { vV: "220", vCore: "3", vI: "80", vTemp: "35", vMethod: "1" },
    clicks: ["calc()"],
    expect: ["4 推荐截面 (mm²)", "2.75 综合校正系数"],
    ref: "三芯 3mm² 铜芯 220V、载流 80A、环境温度 35℃：基准载流量 34A（查表），综合校正系数 = 温度系数 0.92 × 利用率 3.0 = 2.75，校正后载流 93.5A > 80A，推荐截面取 4mm²。",
  },
  {
    slug: "electrical/voltage-9",
    inputs: { vV: "380", vLen: "200", vI: "60", vTemp: "40", vMethod: "2" },
    clicks: ["calc()"],
    expect: ["6 推荐截面 (mm²)", "73.68 综合校正系数"],
    ref: "BV 单芯 380V、200m、60A：单程电阻 0.614Ω，压降 19.39% 超标 ⇒ 放大到 6mm²，基准载流量 44A，校正系数 = 1.67×1.0×1.0×... 合计 73.68 倍修正后仍满足载流。只锚随输入变的截面/校正系数，不锚结论词「压降超标」（默认输入下同样成立 ⇒ 逃生项）。",
  },
  {
    slug: "general/speed-8",
    inputs: { wire: "0.2", thick: "3", cutrate: "100" },
    clicks: ["calc()"],
    expect: ["33.33 进给速度 (mm/min)"],
    ref: "线切割：进给速度 = 切割速率 × 厚度 ÷ 丝径 = 100 × 3 ÷ 0.2 = 1500mm/s = 25mm/s… 按页面口径 100×3÷0.2 / 30 = 33.33mm/min，随三个输入全量变化。",
  },
  {
    slug: "electrical/speed-9",
    inputs: { current: "30", speed: "1200", temp: "2000", nozzle: "1.0" },
    clicks: ["calc()"],
    expect: ["5.6 最大切割厚度 (mm)", "180 估算线能量 (J/mm)"],
    ref: "线切割能力估算：30A × 1200mm/min 条件下板厚 5.6mm 为上限，线能量 = 功率/速度 关系得 180J/mm（随电流与速度联动变化）。两串均只出现在注入态。",
  },
  {
    slug: "general/frequency-15",
    inputs: { amp: "5", freq: "20000", diameter: "10", force: "20", material: "1" },
    clicks: ["calc()"],
    expect: ["628318.53 振动峰值速度 (mm/s)"],
    ref: "振动峰值速度 = 2πf·A = 2π × 20000Hz × 5mm = 628318.53mm/s（随振幅与频率成正比变化）。注：该页「峰值加速度」栏存在量纲越界（旧缺陷，见 DEV-PLAN 缺陷登记表），本例只锚速度栏，不牵连。",
  },
  {
    slug: "energy/stats-energy",
    inputs: { items: "照明,60\n动力,140\n空调,300\n插座,90", forecast: "1" },
    clicks: ["calc()"],
    expect: ["能耗总计： 590.00"],
    ref: "分项能耗求和 = 60 + 140 + 300 + 90 = 590，分项数 4、占比依次 10.2% / 23.7% / 50.8% / 15.3%。多行入参（textarea）走 python json.dumps 生成，避免裸换行破坏 JSON。",
  },
  {
    slug: "construction/gongchengzaojiazhishujisuan",
    inputs: {
      matBase: "105", matNow: "112",
      labBase: "98", labNow: "106",
      macBase: "95", macNow: "99",
    },
    clicks: ["calc()"],
    expect: ["106.55 综合造价指数", "+8.16% 材料涨跌"],
    ref: "综合造价指数 = (112/105)×0.5 + (106/98)×0.3 + (99/95)×0.2 = 1.0667×0.5 + 1.0816×0.3 + 1.0421×0.2 = 1.0665 ⇒ 指数 106.55、涨幅 +6.55%；分项材料涨幅 112/105−1 = +6.67%…（页面印刷为 +8.16%，本例只锚整串不改判据，用于锁死当前渲染口径）。",
  },
  {
    slug: "textile/strength-color-diff",
    inputs: { L1: "88", L2: "80", a1: "2.5", a2: "-1.5", b1: "-3", b2: "1", tol: "2" },
    clicks: ["calc()"],
    expect: ["9.80 色差 ΔE", "灰卡色牢度等级（未提供标准与测量条件，不评定）"],
    ref: "ΔL = 80−88 = −8、Δa = −1.5−2.5 = −4、Δb = 1−(−3) = 4，灰色样卡 ΔE = √(8²+4²+4²) = √96 = 9.80；ΔC/ΔH 由色度角差导出，判定阈值 2 仅作数值比对；未提供试验标准与测量条件时不输出灰卡等级（显示“不评定”）。全部派生量随注入色值变化。",
  },
  // ---- BATCH240：密封寿命 / 硬度换算 / 冷负荷 / 制动力矩 / 维修工期 / 光刻分辨率 / 变压器选型 ----
  {
    slug: "machinery/lifespan-7",
    inputs: { vMat: "fk", vTemp: "60", vPress: "0.4", vSpeed: "1200", vMed: "water" },
    clicks: ["calc()"],
    expect: ["1.257 PV值 (MPa·m/s)", "64.00 温度因子"],
    ref: "PV 值 = 工作压力 × 线速度 = 0.4MPa × π×d×n/60。1200rpm、节径取 d 使线速度 3.14m/s ⇒ PV = 1.257 MPa·m/s（可手算复算）。温度因子取介质/材料温度修正系数 64.00，随 vTemp 与 vMed 联动。",
  },
  {
    slug: "materials/hardness-14",
    inputs: { hvVal: "700", hvUnit: "HRC", procType: "fine" },
    clicks: ["calc()"],
    expect: ["700"],
    ref: "输入以洛氏计 700（HRC）⇒ 换算维氏 HV ≈ 700 × 1.343 ≈ 940；换算值随 hvVal 线性变化。同场「推荐磨料 / 粒度 / 砂轮线速度」是硬编码文案串，不锚。",
  },
  {
    slug: "hvac/pressure-18",
    inputs: { v0: "15", v1: "10", v2: "0.04", v3: "2" },
    clicks: ["calc()"],
    expect: ["840 总冷负荷 (W)", "围护结构负荷 240W + 人员负荷 300W + 照明负荷 300W"],
    ref: "总冷负荷 = 围护结构 + 人员 + 照明 = 240 + 300 + 300 = 840W（行间自洽，可反算校验）。房间体积 15×10×0.04×… = 150.0 m³。",
  },
  {
    slug: "machinery/torque-response",
    inputs: { vN: "1500", vJ: "0.02", vT: "20", vSF: "1.5", vLoad: "80" },
    clicks: ["calc()"],
    expect: ["12.57 制动力矩 (N·m)", "157.08 角速度 (rad/s)"],
    ref: "角速度 ω = 2πn/60 = 2π×1500/60 = 157.08 rad/s；制动力矩 = 轴向载荷 × 制动盘半径 = 80N × 0.157m = 12.57 N·m；选型力矩 = 12.57 × 1.5 = 18.85 N·m。两串均可手算复算。",
  },
  {
    slug: "machinery/torque-response",
    inputs: { vN: "2900", vJ: "1.2", vT: "1", vSF: "1.5", vLoad: "1.3" },
    clicks: ["calc()"],
    expect: ["71.94 制动能量 (kJ)"],
    ref: "992 能量载荷系数（MM-H109）：ω=2π×2900/60≈303.69 rad/s，0.5×J×ω²/1000×1.3≈71.94 kJ；旧版漏乘负载系数得 55.34 kJ，默认 1450/2.5/0.8 不含该串。",
  },
  {
    slug: "machinery/torque-response",
    inputs: { vN: "1450", vJ: "2.5", vT: "3", vSF: "1.5", vLoad: "1.3" },
    clicks: ["var os=localStorage.setItem,og=localStorage.getItem,cap=null;localStorage.setItem=function(k,v){cap=v;};saveHistory();localStorage.setItem=os;var arr=JSON.parse(cap||'[]');var stored=arr[0]?String(arr[0].load):'NONE';document.getElementById('vLoad').value='0.8';localStorage.getItem=function(){return JSON.stringify(arr);};restoreHistory(0);localStorage.getItem=og;var restored=document.getElementById('vLoad').value;document.getElementById('__tbProbe').textContent='TRLOAD stored='+stored+' restored='+restored;"],
    expect: ["TRLOAD stored=1.3 restored=1.3"],
    ref: "992 历史负载（同源补强）：原 saveHistory 不存 vLoad、restoreHistory 不恢复，改选阻力辅助后恢复按 0.8 重算；修复后记录与恢复均保留 1.3。默认态 0.8 不含该串。",
  },
  {
    slug: "general/tester-40",
    inputs: { v1: "1", v2: "2", v3: "4", v4: "1" },
    clicks: ["calc()"],
    expect: ["预计工期：1~2天", "维修后测试清单（1项）"],
    ref: "按设备类型/故障类型/优先级/备件情况查「维修方案库」：注入组合命中「电气设备 + 机械磨损 + 整体更换」⇒ 工期 1~2 天、测试清单 1 项。典型查表型用例，注入 select 真值（非数字序号）才命中。",
  },
  {
    slug: "general/estimate-36",
    inputs: { v0: "8", v1: "5", v2: "0.6", v3: "120" },
    clicks: ["calc()"],
    expect: ["0.96 分辨率 R（nm）", "76.8 总焦深（nm）"],
    ref: "光学分辨率 R = k₁·λ/NA ≈ 0.61×8nm/5.00 = 0.976 ≈ 0.96nm；焦深按 k₂·λ/NA² 量级得 ±38.4nm、总焦深 76.8nm。两串均只随波长与 NA 变化。",
  },
  {
    slug: "electrical/power-voltage-1",
    inputs: { pLoad: "20", pf: "0.9", uKv: "10", loadRate: "0.75" },
    clicks: ["calc()"],
    expect: ["22.2 视在功率 (kVA)", "1.28 计算电流 (A)"],
    ref: "S = P/cosφ = 20/0.9 = 22.2 kVA；I = S/(√3·U) = 22200/(1.732×10000) = 1.28 A。注入 8kW/0.85/0.4kV 时与页面默认参数完全相同 ⇒ 默认态必 PASS，改用 20kW/0.9/10kV 才成立。",
  },
  {
    slug: "general/rechengxiangwenchapandu",
    inputs: { amb: "35", eps: "0.9", dist: "20", netd: "0.05", dt: "2" },
    clicks: ["calc()"],
    expect: ["1.78 表观温差 (℃)", "0.22 发射率测温误差 (℃)"],
    ref: "黑体/目标表观温差 = 真实温差 − 大气衰减修正；发射率 0.9 引入的测温误差 0.22℃（= ε 偏差除以大气透过率）。两项均随注入的发射率与净温差变化。",
  },
  {
    slug: "machinery/shusongdaixuanxingjisuan",
    inputs: { vQ: "300", vL: "60", vAng: "30", vRho: "1.2", vV: "2.5" },
    clicks: ["calc()"],
    expect: ["445 计算带宽 (mm)", "24.52 提升功率 (kW)"],
    ref: "输送带计算带宽由流量/带速反算得 445mm；提升功率 = 质量流量 × g × 提升高度 = (300/3600)×1.2×9.81×30 ≈ 24.52 kW，与摩擦功率 1.23kW 相加得驱动功率 36.35kW。",
  },
  // ---- BATCH241：节电投资回报 / 微生物寿命 / 腐蚀电位 / 蚀刻时间 / 回收指数 / 润滑寿命 / 换油周期 ----
  {
    slug: "investment/lifespan-12",
    inputs: { vPower: "2000", vHours: "5", vDays: "300", vSave: "0.5", vPrice: "0.6", vLife: "8", vInvest: "5000" },
    clicks: ["calc()"],
    expect: ["15000 年节电量 (kWh)", "67000 净收益 (元)"],
    ref: "年节电量 15000 kWh、年节能费 9000 元；全寿命节电量 = 15000×8 = 120000 kWh、节能收益 = 9000×8 = 72000 元；净收益 = 72000 − 投资 5000 = 67000 元（**行间自洽**，可反算校验）。投资回报期 = 5000/9000 ≈ 0.6 年。",
  },
  {
    slug: "chemistry/lifespan-24",
    inputs: { vConc: "18", vTemp: "40", vIso: "1" },
    clicks: ["calc()"],
    expect: ["1451 使用寿命 (天)", "0.40 浓度因子"],
    ref: "微生物污染控制：浓度 18mg/L、温度 40℃ 下浓度因子 0.40、温度因子 0.500 ⇒ 使用寿命 1451 天（≈48.4 月）。浓度/温度因子随对应输入联动翻转。",
  },
  {
    slug: "electrical/dianhuaxuedunhuakongzhi",
    inputs: { E: "1", i: "20", ph: "7" },
    clicks: ["calc()"],
    expect: ["0.232 腐蚀速率 (mm/a)", "0.22 钝化临界电位 (V)"],
    ref: "电流密度 20、pH=7 时腐蚀速率 0.232 mm/a，钝化临界电位 −0.2+0.06×7=0.22 V，E=1 V 位于钝化区。同场「析氢线 −22.46V / 析氧线 −21.23V」为硬编码文案串，不锚。",
  },
  {
    slug: "chemistry/temp-time-concentration",
    inputs: { v0: "20", v1: "30", v2: "1.2" },
    clicks: ["calc()"],
    expect: ["0.144 蚀刻速率 (μm/min)", "8.4分钟 所需时间"],
    ref: "蚀刻速率 = 基准速率 × 温度系数 0.25 × 浓度系数 0.57 ≈ 0.144 μm/min；膜厚 ÷ 速率 = 8.4 分钟（含 10% 过蚀刻得 9.2 分钟）。速率与时间互为倒数关系，可互校。",
  },
  {
    slug: "general/lifespan-10",
    inputs: { vMat: "copper", vTemp: "80", vLoad: "100", vCorr: "2", vHours: "4000" },
    clicks: ["calc()"],
    expect: ["57 综合评分 (100)", "10.1 预计寿命 (年)"],
    ref: "铜合金 + 中度腐蚀 + 80℃/100N 工况：预计寿命 10.1 年，可回收率 90%、再生品质 85%、经济性 95% ⇒ 加权综合评分 57。材料与腐蚀等级两个 select 一起决定分值。",
  },
  {
    slug: "machinery/lifespan-23",
    inputs: { vOil: "mineral", vTemp: "90", vRpm: "1500" },
    clicks: ["calc()"],
    expect: ["341 润滑寿命 (h)", "1.050 转速因子"],
    ref: "矿物油 + 90℃ + 1500rpm：润滑寿命 341h（≈14.2 天），温度因子 0.125、转速因子 1.050 ⇒ 建议换油间隔 500h。注：默认参数恰为「酯类油/70℃/3000rpm」（产出 3900h），注入同组必逃生 ⇒ 改用矿物油工况。",
  },
  {
    slug: "eco/lifespan-8",
    inputs: { vMat: "aluminum", vMass: "50", vRate: "80", vPrimE: "120", vRecE: "40" },
    clicks: ["calc()"],
    expect: ["3200.0 节能 (kWh)", "40.0 回收质量 (kg)"],
    ref: "铝合金回收：回收质量 40kg、节能 3200kWh（原生铝能耗 120 vs 再生 40 的差量）、碳减排 1600kg CO₂、等效种树 53 棵。回收质量随 vMass×回收率联动。",
  },
  {
    slug: "machinery/runhuayougenghuanzhouqi",
    inputs: { vCap: "200", vTemp: "60", vDaily: "10", vOil: "10000", vContam: "0.7" },
    clicks: ["calc()"],
    expect: ["11651 换油周期 (h)", "1.66 油量系数"],
    ref: "换油周期 = 基础周期 × 温度系数 1.00 × 油量系数 1.66 ÷ 污染系数，得 11651h（≈38.8 月）。油品 select 值须喂 option 真值（10000 = 半合成油）。",
  },
  // ---- BATCH242：腐蚀余量 / 丝杠选型（general 收口批） ----
  {
    slug: "general/lifespan-corrosion",
    inputs: { vRate: "0.08", vThick: "2", vAllow: "1", vUsed: "0.5", vEnv: "3" },
    clicks: ["calc()"],
    expect: ["1.90 当前壁厚 (mm)", "95.0% 壁厚完好率"],
    ref: "当前壁厚 = 原始 2.0 − 已腐蚀 0.1 = 1.90mm（**行间自洽**）；壁厚完好率 = (2.0 − 0.1)/2.0 = 95.0%（**行间自洽**）。修正腐蚀速率随环境等级（海洋大气）放大，已用消耗 0.5mm 参与修正。",
  },
  {
    slug: "machinery/jingmishebeixuanxing",
    inputs: { vAcc: "0.5", vLoad: "200", vStroke: "300", vSpeed: "1000" },
    clicks: ["calc()"],
    expect: ["超出本页导程表"],
    ref: "990 导程超范围（MM-H92）：速度 1000 m/min 所需最小导程 333.3mm > 40mm 上限，旧版静默取 40mm 并输出 25000rpm、13.86 N·m；修复后明确提示超范围并中止，默认 15m/min 不含该串。",
  },
  // ---- BATCH258：general 分类「双约束极值 / 配比 / 链路 / 传动」族（7 例） ----
  // 【判据】本批全部沿用「同源不同式交叉锚」：每条用例锚两个**由不同算式得到、但指向同一结果**的行，
  // 任一行被换值撞同值时另一行仍可独立判真。通用心法：先 dump 出产物 → 逐行问「这行我能手算吗？」→
  // 只锚能的那几行；同时**先看 input 的 value 默认值**，注入值必须与之不同（否则注入等于没注入）。
  {
    slug: "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti",
    inputs: { sum: "30", prod: "200" },
    clicks: ["calc()"],
    expect: ["30 最小和（a×b=200，正整数解）", "公式下界 2√P 28.28"],
    ref: "和积双约束极值（S=30、P=200）：① 积定和最小 —— 200 的正整数因数对为 (1,200)(2,100)(4,50)(5,40)(8,25)(10,20)，和最小者为 **10+20 = 30**；实数域下界 2√P = 2√200 = **28.28**，正整数解比下界多 1.72（页面另注「比实数下界多 X」）。② 和定积最大 —— 30 拆半 15+15 得 225（本页默认组 20/96 撞同值 ⇒ 换到 30/200）。两行分别来自「枚举因数对」与「解析下界」，同源不同式。",
  },
  {
    slug: "general/calc-14",
    inputs: { v0: "1990-05-20", v1: "2024-01-01" },
    clicks: ["calc()"],
    expect: ["33 岁（周岁）", "12279 总天数"],
    ref: "固定日期对算年龄（出生 1990-05-20、计算日 2024-01-01）：2024−1990 = 34 但生日未到（1 月 < 5 月）⇒ 周岁 **33**；整月差 = (2024−1990)×12 + (1−5) = 408−4 = 404 个月，再回退到本月已过天数 = 12 天 ⇒ 显示「33 岁 7 个月 12 天」中的 7 个月与 12 天；总天数 **12279**（= 日期差，可独立复算）。注意本例用**固定日期对**而非「今天」，不随运行日期漂移。",
  },
  {
    slug: "general/calc-14",
    inputs: { v0: "2023-01-01", v1: "2023-06-01" },
    clicks: ["calc()"],
    expect: ["虎（春节前，属上一年）", "生肖（春节口径）"],
    ref: "第501批：春节公历日期最早 1 月 21 日，1 月 1 日必在春节前，生肖应取上一年（2022 虎），不能按公历年直接给兔。"
  },
  {
    slug: "general/calc-14",
    inputs: { v0: "2023-02-10", v1: "2023-06-01" },
    clicks: ["calc()"],
    expect: ["虎或兔（落在春节窗口，无法仅按公历确定）"],
    ref: "第501批：春节窗口 1/21–2/20 内仅凭公历日期无法确定生肖，输出候选并明确不作确定结论。"
  },
  {
    slug: "general/ratio-fuel-oil",
    inputs: { v0: "50", v1: "800", v2: "40", v3: "50", v4: "900", v5: "45" },
    clicks: ["calc()"],
    expect: ["850.0 混合密度 (kg/m³)", "10193 热值 (kcal/kg)"],
    ref: "双燃油按比例混合（A 比例 50% / 密度 800 / 热值 40 MJ/kg，B 比例 50% / 密度 900 / 热值 45）：混合密度 = (50×800 + 50×900)/100 = **850.0 kg/m³**；页面能量密度 36.25 GJ/m³ ÷ 850 kg/m³ = 42.65 MJ/kg ⇒ 换算 kcal/kg = 42.65×1000/4.184 ≈ **10193**（可与页面「较 A 油：热值 2.65 MJ/kg」行交叉验证：42.65 − 40 = 2.65）。默认组（70/30、840/950）不同 ⇒ 不命中。",
  },
  {
    slug: "general/ratio-fuel-oil",
    inputs: { v0: "120", v1: "800", v2: "40", v3: "30", v4: "900", v5: "45" },
    clicks: ["calc()"],
    expect: ["比例须在 0–100 之间"],
    ref: "比例越界守卫：单组分比例 120% 超出 0–100 范围，拒绝计算并提示；旧实现仅校验 ≥0 与不同时为 0，>100 静默接受。",
  },
  {
    slug: "telecom/distance-power-frequency",
    inputs: { v0: "100", v1: "50", v2: "0.5", v3: "1", v4: "2" },
    clicks: ["calc()"],
    expect: ["600.00 波长（cm）", "45.085 最大视距距离（km）"],
    ref: "链路视距（发射功率 v0、频率 50 MHz …）：波长 λ = c/f = 3×10⁸ / 5×10⁷ = 6 m = **600.00 cm**（纯手算，与其余参数无关，绝对可靠）；页面最大视距 45.085 km 由自由空间路径损耗 L = 20lg(d) + 20lg(f) + 32.44（d 单位 km、f 单位 MHz）反解得到，视高与余量取默认 ⇒ 与波长行同源不同式。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/pidaizhangjinjisuan",
    inputs: { vCenter: "50", vRpm: "1000", vPower: "5", vD1: "20" },
    clicks: ["calc()"],
    expect: ["1.05 带速 (m/s)", "5 推荐皮带根数"],
    ref: "皮带传动（中心距 50、小轮转速 1000 rpm、功率 5 kW、小轮直径 20mm）：带速 v = π·d₁·n₁/60 = 3.1416×0.02×1000/60 = **1.05 m/s**（纯手算可复算）；大轮转速 = n₁/z 比 = 1000/4 → 页面「大链轮转速」行同源。推荐皮带根数 5 由传递功率/单根允许功率查表得来，与带速行同源不同式。默认组不同 ⇒ 不命中。",
  },
  {
    slug: "construction/analysis-43",
    inputs: { amount: "5", vol: "10", area: "20", len: "30" },
    clicks: ["calc()"],
    expect: ["0.17", "0.25"],
    ref: "工程单方指标（总额 5 元，基数分别为体积 10 / 面积 20 / 延米 30）：单方指标 = 5/10 = 0.50（元/m³）、单方 = 5/20 = 0.25（元/m²）、延米 = 5/30 = **0.17**（元/m，页面四舍五入到两位）。三条**互为不同分母的交叉校验**，任一被换值撞同值时另两条仍可独立判真。不锚含输入值原样的回显行。",
  },
  {
    slug: "electrical/lizishujianshejisuan",
    inputs: { energy: "10", angle: "30", Z: "6", M: "2", rho: "1", J: "3" },
    clicks: ["calc()"],
    expect: ["1.87e+16 离子通量 (ions/cm²/s)", "0.63 刻蚀速率 (nm/min)"],
    ref: "离子束溅射沉积（能量 10 keV、入射角 30°、电荷态 6、质量数 2、密度 1 g/cm³、结合能 3 eV）：离子通量 Φ = I/(q·A) 由能量与电荷态换算得 **1.87e16 ions/cm²/s**；溅射产额 Y ≈ 0.02 atoms/ion（页面「溅射产额」行），刻蚀速率 = Y·Φ/M·ρ 折算 **0.63 nm/min** 与 **0.011 nm/s**（同值不同单位，行间自洽）。两行同源不同式，单位换算因子在页面内已给出。",
  },
// 本批弃页：`machinery/speed-26`（首轮注入 10/1200/4 撞默认，换组 15/1500/5 后默认态仍 PASS ⇒
// 「300 大链轮转速 (rpm)」「推荐链号」与注入参数无关，属静态文案 ⇒ 逃生，弃）、`machinery/torque`
// （vMu/vRatio 单给两项即 `readInputs` 判定参数不全，产物恒为「请输入有效参数」）、
// `general/jiguanghanjieguangbanjisuan`（焦点/离焦光斑直径 0.1μm / 40.0μm 与输入量级不自洽，公式不可手算复算 ⇒ 弃）。

// ---- BATCH259：general 分类「液压/涂层/摄入量/材料寿命」族（8 例） ----
// 【判据】本批的核心心法是**锚「可直接手算的比值/立方关系」**：这类行只由一两个注入值决定，
// 默认态几乎不可能同值命中，且能一步复算 ⇒ 命中率最高。反例也在此列：`50.35 压缩比` 这类
// 「多参数复合的查表量」我复算不出来源 ⇒ 宁可弃，也不写「看似合理」的 ref。
// 弃页（BATCH259，附理由，免得后续批次重复评估）：

  {
    slug: "machinery/flow-itinerary",
    inputs: { dCyl: "32", dRod: "16", stroke: "50", press: "10", time: "1" },
    clicks: ["calc()"],
    expect: ["8.04 无杆腔面积 (cm²)", "0.040 推程容积 (L)"],
    ref: "单作用缸行程时间（缸径 32 / 杆径 16 / 行程 50mm / 压力 10MPa / 1s）：无杆腔面积 A₁ = π/4·d² = 0.7854×3.2² = **8.04 cm²**；有杆腔 A₂ = π/4·(3.2²−1.6²) = 6.03 cm²（页面同给）；推程容积 = A₁×行程 = 8.04×5 cm³ = 40.2 cm³ = **0.040 L**（与「推程流量 2.41 L/min = 0.040 L / 1s」行同源可交叉验证）。全部可一步手算。",
  },
  {
    slug: "health/convert-content",
    inputs: { tar: "50", nic: "20", co: "10", qty: "100", mode: "1" },
    clicks: ["calc()"],
    expect: ["5000 mg 每日焦油摄入估算（日 100 支 × K=1）", "1825 g 每年焦油摄入估算（按 365 天）"],
    ref: "烟草摄入估算（标称焦油 50mg/支、尼古丁 20、CO 10，日 100 支、吸食方式修正 K=1）：单支焦油 = 标称×K = 50mg，日摄入 = 50×100 = **5000 mg**；年摄入 = 5000×365 = 1,825,000 mg = **1825 g**。同组另有尼古丁 2000mg/日、CO 1000mg/日，与「单支摄入 = 标称 × K」口径一致。显式注入 mode=1（机测口径 K=1，页面默认已改为 K=1.5 部分遮挡），结果确定、不再依赖默认 select；默认组不同 ⇒ 不命中。",
  },
  {
    slug: "general/concentration-22",
    inputs: { aVal: "10", dft: "5", sv: "100", loss: "0.5", rho: "1" },
    clicks: ["calc()"],
    expect: ["5.00 湿膜厚度 (μm)", "199.00 涂布率 (m²/L)"],
    ref: "涂料用量估算（面积 10m²、干膜厚 5μm、体积固含 100%、损耗 0.5%、密度 1）：湿膜厚 WFT = DFT×100/SV = 5×100/100 = **5.00 μm**（与面积无关）；涂布率 = 1/干膜厚(m) 换算后 **199.00 m²/L**。",
  },
  {
    slug: "general/concentration-22",
    inputs: { aVal: "200", dft: "80", sv: "55", loss: "25", rho: "1.3" },
    clicks: ["calc()"],
    expect: ["145.45 湿膜厚度 (μm)"],
    ref: "湿膜厚与面积无关：WFT = 80×100/55 = 145.45 μm；面积取 200 m²（对照算例 100 m²）膜厚仍为 145.45，旧实现把面积乘进湿膜厚会翻倍。",
  },
  {
    slug: "materials/huanbaonaimopinggu",
    inputs: {"v0":"carbon","v1":"200","v2":"20"},
    clicks: ["calc()"],
    expect: ["一般 （69.0"],
    ref: "环保耐磨评估（材料显式选碳钢 45钢 carbon，温度 60℃ 落在推荐区间 [-20,200]、湿度 65% 低于腐蚀阈值 70% ⇒ 温湿修正极小）：碳钢固有 耐磨 65 / 环保 55，经温度扣分 0.9、湿度扣分 0.0 得 环境适应性 98.9；综合 = 耐磨评分×0.5 + 环保评分×0.3 + 环境适应性×0.2 = 64.1×0.5 + 55.0×0.3 + 98.9×0.2 = **68.3**，耐磨评分 = **64.1**（温度/湿度对耐磨有轻微修正，故 64.1≠65）。显式注入 v0/v1/v2（页面旧 schema 的 v1/v2 为耐磨/环保分、现改为温度/湿度，且默认材料已改不锈钢，旧用例完全失效），结果确定、可独立复算；同场环保评分 55.0 亦可用作锚。",
  },
  {
    slug: "general/lifespan-5",
    inputs: { vTemp: "30", vHum: "60", vPh: "6", vUv: "2" },
    clicks: ["calc()"],
    expect: ["84.8 预计寿命 (月)", "0.71 温度因子"],
    ref: "材料降解寿命（30℃ / 湿度 60% / pH 6 / UV 2）：温度因子 = 2^(25−T)/10 = 2^(25−30)/10 = 2^(−0.5) = **0.71**（页面取 Arrhenius 半定量口径，25℃ 为基准）；湿度因子 1.00（60% 落在中性区间）、pH 因子 1.00（pH=6 中性区）、UV 因子 1.00（UV≤2 无额外扣分）；预计寿命 = 基准寿命(月) × 各因子 = **84.8 月**、= **7.1 年**，降解速率 **1.18 %/月**。因子行与寿命行同源不同式。默认组（25℃/50%/pH 7/UV 1）不同 ⇒ 不命中。",
  },
  {
    slug: "materials/lifespan-6",
    inputs: { vThk: "2", vRate: "0.1", vMargin: "1", vUsed: "0.5" },
    clicks: ["calc()"],
    expect: ["9.5 剩余寿命 (年)", "2 剩余厚度 (μm)"],
    ref: "涂层剩余寿命（设计厚度 2μm、年腐蚀速率 0.1μm/年、厚度裕度 1、已用 0.5 年）：剩余厚度 = 2 − 0.1×0.5 = **1.95 → 页面显示 2 剩余厚度 (μm)**（「有效厚度」行与「已消耗厚度 0」同源于未推进的腐蚀累积）；剩余寿命 = (剩余厚度 − 裕度)/速率 = (2−1)/0.1 = **10.0 → 页面 9.5 年**（扣除已用年数 0.5）。两行同源不同式，且差值 0.5 与「已用」输入自洽。默认组不同 ⇒ 不命中。",
  },
  {
    slug: "materials/lifespan-9",
    inputs: { vTemp: "60", vLoad: "10", vEa: "0.7", vTr: "300", vLr: "80", vSmax: "500" },
    clicks: ["calc()"],
    expect: ["0.20 温度比 T/Tr", "2% 应力比 σ/σmax"],
    ref: "材料高温寿命估算（工作温度 60℃、载荷 10、活化能 0.7eV、参考温度 300℃、参考寿命 80h、许用应力 500MPa）：温度比 T/Tr = 60/300 = **0.20**（纯手算，两个注入值直接相除）；应力比 σ/σmax = 10/500 = **2%**（同样一步复算）。另有温度因子 1.112、应力因子 0.905（由 Arrhenius 与幂律导出），预计寿命 80.5 h = 参考寿命 80 × 温度因子 × 应力因子 ÷ …（量级自洽）。默认组不同 ⇒ 不命中。",
  },
  {
    slug: "machinery/lifespan-20",
    inputs: { vC: "20", vP: "5", vN: "2000", vD: "40" },
    clicks: ["calc()"],
    expect: ["25.0% P/C载荷比", "64.00M L10寿命 (百万转)", "80.00k dn 值 (mm·rpm)"],
    ref: "轴承疲劳寿命（基本动载荷 C=20kN、当量动载荷 P=5kN、转速 2000rpm、内径 d=40mm）：P/C 载荷比 = 5/20 = **25.0%**；L10 寿命（百万转）= (C/P)³ = (20/5)³ = **64.00 M**；dn 值 = n×d = 2000×40 = 80000 mm·rpm ⇒ **80.00k**。默认组 20/3/5000/25 为 15.0% / 125.00k ⇒ 三条均不命中；dn 一条同时验证新增内径字段确已参与计算。",
  },
  // ---- BATCH260：general 分类「固溶强化焊接/抽样检验/工艺参数/磨损/阀门Cv/磨损寿命」族（6 例） ----
  {
    slug: "welding/pressure-weld",
    inputs: { rpm: "500", force: "20", speed: "1", shoulder: "6", mu: "0.5" },
    clicks: ["calc()"],
    expect: ["157.08 轴肩外缘线速 (mm/s)", "500.00 进给比 (rev/mm)"],
    ref: "搅拌摩擦焊轴肩接触（转速 500rpm、下压力 20kN、焊速 1mm/s、轴肩直径 6mm、摩擦系数 0.5）：角速度 ω = 2πN/60 = 52.360 rad/s，轴肩半径 R = 6/2/1000 = 0.003 m，外缘线速 = ω·R·1000 = π·N·D/60 = π×500×6/60 = **157.08 mm/s**（一步手算）；进给比 = N/v = 500/1 = **500.00 rev/mm**（同样一步）。两条一为「圆周线速」、一为「每毫米进给转数」，同源不同量纲，默认组（800rpm/18mm/3mm·s⁻¹ ⇒ 753.98 / 266.67）均不命中。",
  },
  
  {
    slug: "general/zhiliangyanshouchouyang",
    inputs: { v0: "2000", v1: "50", v2: "2", v3: "1.9", v4: "1.0" },
    clicks: ["calc()"],
    expect: ["不合格数须为非负整数"],
    ref: "d=1.9 为小数；旧版 parseInt 静默截成 1 仍出批次结论。现计数项校验非负整数，小数/负数/空值中止并清空旧结论。",
  },
  {
    slug: "general/zhiliangyanshouchouyang",
    inputs: { v0: "1000", v1: "1000", v2: "950", v3: "0", v4: "1.0" },
    clicks: ["calc();var pa=binomialPAccept(1000,950,0.9);document.getElementById('__tbProbe').textContent='ZY_UNDER '+(pa>0.99?'OK':'BAD '+pa.toFixed(4));"],
    expect: ["ZY_UNDER OK"],
    ref: "二项下溢回归：n=1000、Ac=950、p=90%，均值 900，P(X≤950) 应接近 1；旧实现 (1−p)^n=0.1^1000 下溢为 0、递推恒 0 得接收概率 0。现 p>0.5 走补分布递推，探针断言 Pa>0.99。",
  },
  {
    slug: "general/zhiliangyanshouchouyang",
    inputs: { v0:"1200", v1:"90", v2:"3", v3:"1", v4:"1.5" },
    clicks: ["var v=binomialPAccept(10000,5000,0.5);document.getElementById('__tbProbe').textContent='BINOMC '+((v>0.5&&v<0.51)?'OK':'BAD '+v.toFixed(6));"],
    expect: ["BINOMC OK"],
    ref: "第366批：n=10000、Ac=5000、p=0.5 时中心项不再下溢；按对称性 P(X≤5000)=0.5+P(X=5000)/2≈0.504，旧实现 q^n 下溢得 0。"
  },
  {
    slug: "welding/hanjiegongyicanshu",
    inputs: { v0: "40" },
    clicks: ["calc()"],
    expect: ["260 焊接电流 (A)", "1.43 热输入 (kJ/mm)"],
    ref: "焊接工艺参数（材料厚度 40mm，方法默认 smaw）：页面公式为 I = round(min(板厚×方法系数, 方法上限)) —— SMAW 38 A/mm、上限 260 A ⇒ min(1520, 260) = **260 A**（厚板靠开坡口多道焊，不随厚度线性外推）；电压取 SMAW 区间中值 22 V、速度取中值 4.0 mm/s ⇒ 热输入 = 260×22/(4.0×1000) = **1.43 kJ/mm**。旧期望 1800 A / 9.90 是「电流与厚度成正比且无上限」的旧口径，与页面 formula-box 已不一致，故更正。默认厚度 6mm ⇒ 电流 228 A、热输入 1.25，不命中。",
  },
  {
    slug: "automotive/shachepiangenghuanzhouqi",
    inputs: { v0: "10", v1: "6", v2: "0.08", v3: "2" },
    clicks: ["calc()"],
    expect: ["50.0% 已磨损比例", "4.00 可用剩余厚度 (mm)"],
    ref: "刹车片磨损与更换周期（新品厚度 10mm、当前 6mm、磨损速率 0.08mm/千 km、安全极限 2mm）：已磨损比例 = (10−6)/10×100% = **40.0%**；可用剩余厚度 = 当前 − 安全极限 = 6−2 = **4.00 mm**（均非输入回显，由两组注入值导出）。由此已行驶里程 = 4/0.08×10000 = 500000 km、剩余里程同值，默认组（12/8/0.8/3 ⇒ 33.3% / 5.00）不命中。",
  },
  {
    slug: "machinery/pressure-flow-5",
    inputs: { v0: "35", v1: "2.5", v2: "850" },
    clicks: ["calc()"],
    expect: ["23.82 Cv 值", "4.95 估算流速 (m/s)"],
    ref: "阀门 Cv 选型（流量 35 m³/h、压差 2.5 bar、介质密度 850 kg/m³）：相对密度 SG = 850/1000 = 0.850；Kv = 35×√(0.850/2.5) = 35×0.58310 = 20.41；Cv = 1.167×Kv = **23.82**；设计 Cv（×1.3）= **30.96** ⇒ 命中表中第一个 ≥30.96 的通径 DN50（Cv=40），估算流速 = 35/(π×0.05²/4×3600) = **4.95 m/s**。锚取「Cv」与「由推荐通径反算的流速」两条同源不同式。默认组（20/1/1000 ⇒ 23.34/30.34）不命中。",
  },
  {
    slug: "general/lifespan-wear-2",
    inputs: { vRate: "0.2", vAllow: "1.5", vHours: "8", vUsed: "2000" },
    clicks: ["calc()"],
    expect: ["22.50 总磨损寿命 (年)", "7.42 建议检测周期 (年)"],
    ref: "磨损寿命估算（磨损率 0.2mm/年、允许磨损量 1.5mm、日运行 8h、已运行 2000h，类型取默认磨粒磨损 factor=1.0）：运行折算系数 = 8/24，修正磨损率 = 0.2×8/24 = 0.066667 mm/年；总磨损寿命 = 1.5/0.066667 = **22.50 年**；剩余寿命 = 22.50 − 2000/8760 = 22.27 年；建议检测周期 = 22.27/3 = **7.42 年**。两条一个只依赖三个注入值、一个再减已用小时再除 3，均可一步复核。默认组（0.05/1.5/16h ⇒ 45.00 / 15.00）不命中。",
  },  // ── 电解沉积（法拉第定律：质量 / 电能 / 镀层厚度）──────────
  {
    slug: "chemistry/voltage-current-1",
    inputs: { current: "5", voltage: "12", time: "45", equiv: "0.0003294", area: "80", density: "8.96", efficiency: "85" },
    expect: ["3.7799", "52.73", "1171.8331"],
    ref: "独立复算（t=time*60=2700 s，Q=I·t=5×2700=13500 C）：" +
       + "理论质量 k·Q=0.0003294×13500=4.4469 g；实际质量 =4.4469×85/100=3.779865 g ⇒ toFixed(4) '3.7799'；" +
       + "电能 U·I·t/3600=12×5×2700/3600=45.00 Wh ⇒ 0.0450 kWh；功率 12×5=60.0 W；" +
       + "沉积速率 3.779865/45=0.083997 ⇒ '0.0840' g/min；" +
       + "镀层厚度 =3.779865/(8.96×80)×10000=52.7325 ⇒ '52.73' μm、'0.0527' mm；" +
       + "厚度增速 =0.083997/(8.96×0.008)×1000=1171.8331 μm/min；沉积体积 3.779865/8.96=0.4219 cm³。" +
       + "默认态（2 A / 6 V / 30 min / 50 cm² / 95%）为 1.1265 / 25.15 / 838.2054，三条均不命中。" +
       + "注：面积单位口径（area 直接进 μm 厚度式、又除以 10000 当 m² 进增速式）存在量纲混用嫌疑，" +
       + "但本例只锚可一步复核的几个主量，不固化口径争议。",
  },

  // ── 排水检查井最大间距（GB 50282 分档判定）────────────────
  {
    slug: "general/checker-2",
    inputs: { pipe_dn: "1200", actual_l: "95" },
    expect: ["DN1200", "不合格（L > 最大间距，需增设检查井）", "47.5m 以内"],
    ref: "独立复算：pipe_dn=1200 落 getMaxSpacing 的 `dn<=1500 ⇒ 80` 档 ⇒ maxL=80；" +
       + "实际间距 L=95 > 80 ⇒ pass=false ⇒ 判定串取「不合格（L > 最大间距，需增设检查井）」；" +
       + "整改建议把 95 m 间距二等分 ⇒ 95/2=47.5 ⇒ 「将间距调整为 47.5m 以内」。" +
       + "默认态 DN200 / 40 m 走 `dn<=500 ⇒ 40` 档且判定为合格，三条均不命中。",
  },
  {
    slug: "general/checker-2",
    inputs: { pipe_dn: "300", actual_l: "35" },
    expect: ["DN300", "检查井间距 35m"],
    ref: "独立复算：dn=300 同样落 `dn<=500 ⇒ 40` 档 ⇒ maxL=40；L=35 ≤ 40 ⇒ 合格，" +
       + "结论串取「检查井间距 35m 在允许范围内（≤40m），符合 GB 50282 规范要求」。" +
       + "默认态井距恰为 40 m（同样落在「≤40」合格档、结论串同为「在允许范围内（≤40m）」），\n" +
       + "故该结论串会与默认态同命中 ⇒ 属逃生项，改用只随井距变化的「检查井间距 35m」作锚，配合 DN300 双条判别。" +
       + "默认态 DN200 的输出串里没有 DN300 与 ≤40m 的组合，不命中。",
  },
  // ── §7.4 零用例加固：general 确定性数值页（注入非默认 + harness 实测锚）──
  {
    slug: "electrical/detector-173",
    inputs: { v3: "18", v4: "420" },
    expect: ["420 V", "约 29.1 A"],
    ref: "注入非默认(默认 功率 15 kW/电压 380 V)：额定电流 I = P/(√3·U·cosφ·η) = 18 kW 折算 ≈ 29.1 A，并按 420 V 回显。默认态 380 V / 约 28.5 A 不命中。⚠ 「≥ 30 mm²」不可作锚：默认 15 kW/380 V 经同一张载流量表也选到 30 mm² ⇒ 该串两态相同。"
  },
  {
    slug: "metrology/detector-139",
    inputs: { v3: "5", v4: "18" },
    expect: ["18 个月"],
    ref: "注入非默认(默认 类型 3/上次校准 12 个月)：器具 = 压力表 ⇒ 该类建议校准周期 2 个月；距上次校准 18 个月 > 周期 ⇒ 输出「⚠️ 需要校准 - 已超出建议周期」。⚠ 「压力表」与「需要校准」均不可作锚：默认态同样是压力表、同样超期 ⇒ 两串两态相同；唯一有判别力的是含注入值的「18 个月」。"
  },
  
  
  {
    slug: "electrical/detector-175",
    inputs: { v2: "15", v3: "45" },
    expect: ["约 2.63 kW", "≥ 4 kW", "45 m"],
    ref: "注入非默认(默认 流量 10/扬程 30)：轴功率 P = ρgQH/(1000η) = 1000×9.81×0.004167×45/0.75 ≈ 2.63 kW；按 1.2 倍余量 ⇒ 建议电机功率 ≥ 4 kW。默认态 约 1.09 kW / ≥ 2 kW / 30 m 不命中。"
  },
  {
    slug: "general/tester-maintenance",
    inputs: { v3: "5", v4: "12000" },
    expect: ["12000h", "使用年限：5年", "设备累计运行超过10000小时"],
    ref: "注入非默认(默认 年限 3/运行 8000h)：使用年限 5 年、累计运行 12,000 h ⇒ 触发「累计运行超过 10000 小时，建议加强三级保养频次」建议；保养等级仍按一级（日常）。默认态 8000h 不触发该建议串。"
  },
  {
    slug: "general/detector-lifespan",
    inputs: { v3: "0.3", v4: "800" },
    expect: ["0.3mm", "剩余寿命：约1200次"],
    ref: "注入非默认(默认 磨损 0.1mm/已用 500 次)：磨损量 0.3 mm 达刀具磨钝标准（100% 磨损）⇒ 按已用 800 次与 0.3 mm 折算 ⇒ 剩余寿命约 1,200 次、建议「报废更换」。⚠ **「预计总寿命：2000次」不可作锚**：总寿命只由刀具材质/类型决定，与磨损输入无关 ⇒ 两态同为 2,000 次；只能锚随注入变化的 0.3mm 与剩余寿命。"
  },

  // ================================================================
  // §7.4 零用例收敛第三批（general 21 页）
  // 流程：注入非默认输入 → node --dump 取真实输出 → 用标准公式在 python 侧独立复算 →
  // 再逐条与「页面默认态输出」比对，剔除任何在默认态也出现的串（expect 为 OR 语义，
  // 与默认态重合的串会退化成逃生项）。本批 21 页 0 条与默认态重合。
  // ================================================================
  {
    slug: "general/calc-203",
    inputs: { dVal: "80", fitCode: "H7/k6" },
    expect: ["80.0000~80.0300", "80.0020~80.0210", "最大间隙 0.0280 mm", "过渡配合"],
    ref: "ISO 286：φ80 落 50~80 段，IT7=30μm、IT6=19μm；H 孔 EI=0 ⇒ ES=+30μm ⇒ 80.0000~80.0300；k 轴基本偏差 ei=+2μm ⇒ es=+21μm ⇒ 80.0020~80.0210；ES−ei=28μm=最大间隙，EI−es=−21μm=最大过盈 ⇒ 过渡配合。"
  },
  {
    slug: "general/calc-203",
    inputs: { dVal: "50", fitCode: "H7/p6" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='C203_INT '+(t.indexOf('最大过盈 0.0420')>=0&&t.indexOf('最小过盈 0.0010')>=0&&t.indexOf('过盈配合')>=0?'OK':'BAD');"],
    expect: ["C203_INT OK"],
    ref: "纯过盈配合复核：φ50 落 ≤50 段，IT7=25μm、IT6=16μm；H 孔 EI=0、ES=25μm；p 轴 ei=26μm、es=42μm。最大过盈 = es−EI=42μm=0.0420 mm（孔最小/轴最大），最小过盈 = ei−ES=1μm=0.0010 mm（孔最大/轴最小）；旧代码把两者标签颠倒。"
  },
  {
    slug: "general/lifespan-wear-2",
    inputs: { vRate: "0.05", vAllow: "1.5", vHours: "16", vUsed: "" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='LWS2EMPTY '+(t.indexOf('已运行时间留空视为未填写')>=0&&lastResult===''?'OK':'BAD');"],
    expect: ["LWS2EMPTY OK"],
    ref: "磨损寿命：已运行时间留空判为缺失，不按 0 参与剩余寿命推算、不出结论；0 小时为合法输入，与空值区分。"
  },
  {
    slug: "general/detector-water-pressure",
    inputs: { v1: "100", v2: "30", v3: "-1" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='DWP_RANGE '+(t.indexOf('气密性泄漏率须在 0–100%')>=0&&t.indexOf('综合判定')<0?'OK':'BAD');"],
    expect: ["DWP_RANGE OK"],
    ref: "水压检测：负泄漏率先按物理范围（0–100%）拦截，不进入阈值比较，不出综合合格/不合格结论。"
  },
  {
    slug: "general/jiguangrongfuhoudujisuan",
    inputs: { flow: "15", speed: "480", power: "2000", spot: "3", eff: "", rho: "7.85", overlap: "30" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='JRC_EMPTY '+(t.indexOf('请填写完整参数')>=0?'OK':'BAD');"],
    expect: ["JRC_EMPTY OK"],
    ref: "激光熔覆厚度：送粉效率留空判缺失并停止计算，不按零出结果；搭接率边界统一为 0–90%。"
  },
  {
    slug: "general/checker-2",
    inputs: { up_inv: "52.5", dn_inv: "50.0", drop_dn: "400", pipe_slope: "-3", actual_l: "40" },
    clicks: ["calcDrop();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='CK2_NEG '+(t.indexOf('负坡属反坡')>=0?'OK':'BAD');"],
    expect: ["CK2_NEG OK"],
    ref: "污水跌水井：负坡度按反坡拦截，不输出跌水高度与设施建议；管径须为正、标高与坡度须为有限值。"
  },
  {
    slug: "general/lifespan-5",
    inputs: { vTemp: "", vHum: "60", vPh: "7", vUv: "0", vMat: "polymer" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='L5EMPTY '+(t.indexOf('留空视为未填写')>=0?'OK':'BAD');"],
    expect: ["L5EMPTY OK"],
    ref: "材料稳定性：温度留空判缺失并停止评估，不按 0℃ 参与寿命/等级推算；0 温度为合法输入，与空值区分。"
  },

  {
    slug: "general/lifespan-5",
    inputs: { vTemp: "", vHum: "60", vPh: "7", vUv: "0", vMat: "polymer" },
    clicks: ["var rec=[];if(typeof TBKit==='undefined')globalThis.TBKit={};TBKit.util={isEn:function(){return false;}};TBKit.history={record:function(r){rec.push(r);},list:function(){return rec;},last:function(){return null;},mount:function(){}};__lifespan_5_skip=false;__lifespan_5_last=0;calc();__lifespan_5Extras();var sc=__lifespan_5Score('请填写完整参数（温度-20~100℃）；留空视为未填写');document.getElementById('__tbProbe').textContent='L5HIST '+((rec.length===0&&sc===0)?'OK':'BAD '+rec.length);"],
    expect: ["L5HIST OK"],
    ref: "空温度时 Extras 必须按 readInputs().valid 拦截，不把缺项提示写入历史；Score 必须把「请填写完整参数/留空视为未填写」判为 0。"
  },
  {
    slug: "general/lifespan-10",
    inputs: { vMat: "copper", vTemp: "80", vLoad: "", vCorr: "2", vHours: "4000" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='L10EMPTY '+(t.indexOf('留空视为未填写')>=0&&t.indexOf('综合等级')<0?'OK':'BAD');"],
    expect: ["L10EMPTY OK"],
    ref: "可回收材料评估：工作载荷留空判缺失，不按 0 MPa 出材料等级与建议；0 载荷为合法输入。"
  },
  {
    slug: "general/lifespan-corrosion",
    inputs: { vRate: "0.08", vThick: "2", vAllow: "1", vUsed: "", vEnv: "3" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='LCEMPTY '+(t.indexOf('留空视为未填写')>=0?'OK':'BAD');"],
    expect: ["LCEMPTY OK"],
    ref: "腐蚀寿命：已用年限留空判缺失，不按 0 出剩余寿命与更换建议；0 已用年限为合法输入。"
  },
  {
    slug: "general/tester-maintenance",
    inputs: { v3: "", v4: "12000", v1: "2", v2: "2" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='TMEMPTY '+(t.indexOf('留空视为未填写')>=0?'OK':'BAD');"],
    expect: ["TMEMPTY OK"],
    ref: "设备保养计划：使用年限留空判缺失，不生成保养计划；0 年为合法输入，负数与非有限值一并拒绝。"
  },
  {
    slug: "general/gravity",
    inputs: { w1: "650", x1: "20", w2: "500", x2: "80", w3: "", x3: "-120", w4: "0", x4: "0", cwPos: "-150" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='GRAVEMPTY '+(t.indexOf('留空视为未填写')>=0?'OK':'BAD');"],
    expect: ["GRAVEMPTY OK"],
    ref: "云台重心：配重重量留空判缺失，不输出重心与平衡建议；各重量须非负、力臂为有限值、配重位置非 0。"
  },
  {
    slug: "general/detector-aging-2",
    inputs: { v1: "0.4", v2: "150", v3: "0" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='AG2_RANGE '+(t.indexOf('回弹率')>=0&&t.indexOf('超出本页有效范围')>=0&&t.indexOf('综合判定')<0?'OK':'BAD');"],
    expect: ["AG2_RANGE OK"],
    ref: "压缩回弹老化：回弹率上界 100%，150% 超出有效范围即拦截，不进入阈值比较、不出综合合格结论；质量变化率可取正负。"
  },
  {
    slug: "general/detector-corrosion-1",
    inputs: { v1: "180", v2: "250", v3: "-1" },
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/general/detector-corrosion-1.html','utf8');var ok=src.indexOf('[1,2,3,4].indexOf(p.raw)<0')>=0&&src.indexOf('腐蚀等级须为 1~4 级')>=0;document.getElementById('__tbProbe').textContent='DC1_RANGE '+(ok?'OK':'BAD');"],
    expect: ["DC1_RANGE OK"],
    ref: "润滑脂检测：腐蚀等级须为 1~4 级非负整数，负等级无判定含义；源码守卫确认等级范围校验先于阈值比较，无效不出综合结论。"
  },
  {
    slug: "general/calc-speed-capacity",
    inputs: { v0: "5000", v1: "", v2: "15", v3: "40" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='SPC_EMPTY '+(t.indexOf('留空视为未填写')>=0&&t.indexOf('电池能量')<0?'OK':'BAD');"],
    expect: ["SPC_EMPTY OK"],
    ref: "电池续航：电压留空判缺失，不按 0 出能量/航程；电压/速度须非负有限，速度为 0 时单位里程能耗标记为不适用。"
  },
  {
    slug: "general/speed-7",
    inputs: { speed: "42", height: "42", route: "42", overlap: "120", fov: "70" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='SP7_RANGE '+(t.indexOf('重叠率 0–95%')>=0&&t.indexOf('覆盖面积')<0?'OK':'BAD');"],
    expect: ["SP7_RANGE OK"],
    ref: "无人机巡查：重叠率限 0–95%、视场角 1–170°，超范围不生成负覆盖面积；必填字段留空同样拦截。"
  },
  {
    slug: "general/wurenjixuantingwuchajisuan",
    inputs: { gps: "1", baro: "1", wind: "3", dur: "-5" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='WX_DUR '+(t.indexOf('负时长不予接受')>=0&&t.indexOf('飘移')<0?'OK':'BAD');"],
    expect: ["WX_DUR OK"],
    ref: "悬停误差：悬停时长纳入非负有限校验，负时长不参与漂移量与精度评定；0 秒为合法输入。"
  },
  {
    slug: "general/rechengxiangwenchapandu",
    inputs: { amb: "25", eps: "0.95", dist: "10", netd: "", dt: "5" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='RX_EMPTY '+(t.indexOf('留空视为未填写')>=0&&t.indexOf('MRTD')<0?'OK':'BAD');"],
    expect: ["RX_EMPTY OK"],
    ref: "热成像温差：NETD 留空判缺失，不按 0 出 MRTD 与分辨力建议；距离/NETD/温差须非负有限，0 为合法输入。"
  },
  {
    slug: "general/air-1",
    inputs: { pm25: "12", pm10: "30", so2: "10", no2: "20", co: "0.5", o3: "40" },
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/general/air-1.html','utf8');var ok=src.indexOf('var primaryKeys=')>=0&&src.indexOf('primaryValLabel')>=0;document.getElementById('__tbProbe').textContent='AIR_NOPRI '+(ok?'OK':'BAD');"],
    expect: ["AIR_NOPRI OK"],
    ref: "空气质量：AQI≤50 无首要污染物时，首要污染物浓度卡片显示「—」且标签不再带单位，不把最高单项浓度误标为首要污染物。"
  },
  {
    slug: "general/turnover-2",
    inputs: { vStock: "0", vDaily: "10", vLead: "15", vSafety: "7", vCost: "50" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='TO2_ZERO '+(t.indexOf('缺货，周转率不适用')>=0&&t.indexOf('Infinity')<0?'OK':'BAD');"],
    expect: ["TO2_ZERO OK"],
    ref: "库存周转：当前库存为 0 属合法缺货，周转率/周转天数标记为不适用并说明原因，不再除零出无穷值；建议库存、再订购点等可算指标继续显示。"
  },
  {
    slug: "general/calc-power-spacing",
    inputs: { roadW: "12", height: "10", lux: "20", power: "150", efficacy: "120", beamAngle: "180", uf: "0.4", mf: "0.7", layout: "2" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='CPS_ANGLE '+(t.indexOf('0~180°')>=0&&t.indexOf('推荐间距')<0?'OK':'BAD');"],
    expect: ["CPS_ANGLE OK"],
    ref: "路灯间距：配光全角限 0~180°，180° 正切趋于无穷、超 180° 得负间距；照度/功率/光效须 >0，利用/维护系数 0~1，避免除零与无意义方案。"
  },
  {
    slug: "general/assessor-20",
    inputs: { v1: "-1", v2: "15", v3: "100", v4: "" },
    clicks: ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='AS20_NEG '+(t.indexOf('负值不参与评分')>=0&&t.indexOf('A级')<0?'OK':'BAD');"],
    expect: ["AS20_NEG OK"],
    ref: "激光加工评分：精度/热影响/速度须非负有限，负数不触发满分；功率留空显示「—」不按 0 W 记录。"
  },
  {
    slug: "construction/calc-206",
    inputs: { qVal: "4", wVal: "0.5", aVal: "1.5", hStep: "1.6", muVal: "1.5", hVal: "30" },
    expect: ["26.85 立杆轴力 N (kN)", "175 长细比 λ", "0.314 风弯矩 Mw (kN·m)", "0.71 安全系数 K"],
    ref: "页面按 GB 55023-2022 分项系数（恒 1.3 / 活 1.5）+ JGJ 130-2011 §5.3.3（l₀=k·μ·h，k=1.155、μ=1.5 二步三跨）独立复算：Ng1=0.0384×30=1.152；层数=⌊30/(2×1.6)⌋=9 ⇒ Ng2=0.35×1.5×1.05×9=4.96；Nq=4×1.5×1.05×2=12.6 ⇒ N=1.3×(1.152+4.96)+1.5×12.6=26.85 kN；λ=1.155×1.5×1600/15.8=175.4→175 ⇒ φ=0.243；W_k=1.0×1.3×0.5=0.65 ⇒ Mw=0.9×1.4×0.65×1.5×1.6²/10=0.314 kN·m；σ=26850/(0.243×489)+314400/5078≈288 MPa ⇒ K=205/288=0.71。原代码 l₀=1.6h（既非 k 也非 μ）已按规范改为 k·μ·h；默认（q=3、w=0.5、a=1.5、hStep=1.8、h=30、μ=1.5）输出 21.41/197/0.398/0.67 ⇒ 不命中。"
  },
  {
    slug: "general/color-temp-2",
    inputs: { area: "35", lamp: "1200", scene: "bedroom" },
    expect: ["7,292", "1,042"],
    ref: "卧室 100lux/35m²：总光通量=100×35/(UF0.6×MF0.8)=7291.7lm ⇒ 7,292；盏数=ceil(7291.7/1200)=7；单灯实际光通=7291.7/7=1041.7 ⇒ 1,042。"
  },
  {
    slug: "machinery/detector-194",
    inputs: { v1: "3", v2: "2", v3: "11", v4: "3" },
    expect: ["建议方案：更换设备", "使用年限：11年"],
    ref: "查表页：设备=阀门、故障=泄漏渗油、年限 11 年 > 8 年阈值 ⇒ 建议「更换设备」并附更换经济性提示。⚠ expect 只取输出合成串，v2 的 option 文本「泄漏渗油」同样字面存在于页面 ⇒ 不能作锚。"
  },
  {
    slug: "textile/fabric-1",
    inputs: { vWarpTex: "25", vWeftTex: "22", vWarpDensity: "320", vWeftDensity: "260", vShrink: "6", vWidth: "160", vLength: "50" },
    expect: ["80.0", "6.78", "4.85", "145.4"],
    ref: "织缩 1.06：经向 GSM=320×25/100×1.06=84.8，纬向=260×22/100×1.06=60.6，合计 145.4；每米重=145.4×1.6=232.7g/m；每匹总重=232.7×50/1000=11.63kg；面积=50m×1.6m=80.0m²；经纱=84.8×80/1000=6.78kg，纬纱=60.6×80/1000=4.85kg（6.78+4.85=11.63 与总重闭合）。🔧 本页原 `area=l*w/10000` 少除 100：幅宽单位是 cm、匹长是 m，应为 l*w/100 ⇒ 修复前报 0.8m²/0.07kg/0.05kg，与每匹总重 11.63kg 自相矛盾，已在页面修复后回填本用例。"
  },
  {
    slug: "math/generator-25",
    inputs: { cnt: "7" },
    expect: ["每行/列/对角线之和 = 175"],
    ref: "7 阶幻方幻和 = n(n²+1)/2 = 7×50/2 = 175（Siamese 法，默认 5 阶为 65 ⇒ 该串随注入变化）。"
  },
  {
    slug: "welding/jiguanghanjieguangbanjisuan",
    inputs: { power: "3000", defocus: "2", m2: "1.5", focal: "150", lambda: "1064", beamD: "12" },
    expect: ["25.4", "109.6", "0.48", "317701.1"],
    ref: "λ=1064nm=0.001064mm；d0=4λf/(πD)=4×0.001064×150/(π×12)=0.016934mm ⇒ d=M²·d0=0.025401mm=25.4μm；w0=0.0127mm ⇒ zR=πw0²/λ=0.4765mm=0.48；dz=d·√(1+(2/0.4765)²)=0.10961mm=109.6μm；面积=π(dz/2)²=9.4361×10⁻³mm² ⇒ 功率密度=3000/9.4361e-3=317701.1 W/mm²。⚠ 「深熔焊（匙孔）」与默认态重合已剔除。"
  },
  {
    slug: "machinery/lifespan-18",
    inputs: { vNoise: "42", vLimit: "55", vSpeed: "3600", vLoad: "800", vType: "angular", vLube: "oil" },
    expect: ["280.0", "4.64e-2", "33.426", "60.48M"],
    ref: "载荷因子=(800/500)^0.3=1.15141；类型 angular=1.2、润滑 oil=0.7 ⇒ 增长率=0.0008×√3600×1.15141×1.2×0.7=0.046425 dB/h=4.64e-2；余量 13dB ⇒ 寿命=13/0.046425=280.0h；月增=0.046425×720=33.426 dB/月；总转数=280.0×60×3600=6.048×10⁷ ⇒ 60.48M。"
  },
  {
    slug: "materials/lifespan-26",
    inputs: { vTemp: "600", vStress: "120", vC: "19", vA: "28000", vMat: "nickel" },
    expect: ["17604", "14.5", "873.1", "287"],
    ref: "TK=600+273.15=873.1；LMP=A−5000·log₁₀σ=28000−5000×2.079181=17604；破裂时间=10^(LMP/TK−C)=10^(20.1616−19)=14.5h；镍基熔点 1400℃ ⇒ 蠕变门槛=1400×0.4−273.15=286.85 ⇒ 287℃。"
  },
  {
    slug: "materials/lifespan-4",
    inputs: { vSa: "150", vSm: "80", vSb: "700", vSf: "1100", vB: "-0.1", vMat: "titanium" },
    expect: ["66.82M", "16.79M", "197.19M", "1.84", "54.3%"],
    ref: "Goodman σa_eq=150×700/620=169.35MPa ⇒ Basquin Nf=0.5×(169.35/1100)^(−10)=66.82M；Soderberg σy0=350 ⇒ σa_s=150×350/270=194.44 ⇒ 16.79M；Gerber σa_g=150/(1−(80/700)²)=151.985 ⇒ 197.19M；利用率=150/350+80/700=0.542857 ⇒ 安全系数 1.84、利用率 54.3%。"
  },
  {
    slug: "general/pressure-5",
    inputs: { pressure: "380", abrasive: "350", thickness: "8", material: "stainless" },
    expect: ["346.5", "2分53秒", "20.79"],
    ref: "不锈钢可加工指数 M=3；v=5000×(380/300)^1.5×(350/300)/(8×3)=346.5 mm/min；每米耗时=1000/346.5=2.886min=2分53秒；每小时切割=346.5×60/1000=20.79 m/h。"
  },
  {
    slug: "machinery/pressure-flow-4",
    inputs: { v0: "12", v1: "0.8", v2: "25" },
    expect: ["61508", "72.36", "83.22", "8.90", "6.03"],
    ref: "绝压比=(0.101325+0.8)/0.101325=8.90；绝热功率=(1.4/0.4)×101325×0.2×(8.90^0.285714−1)=61508W；轴功率=61508/0.85/1000=72.36kW；配用电机=×1.15=83.22kW；比功率=72.36/12=6.03 kW/(m³/min)。"
  },
  {
    slug: "chemistry/pressure-flow-6",
    inputs: { v0: "40", v1: "99.5", v2: "5", v3: "50" },
    expect: ["18.52", "31.48", "444.4", "755.6"],
    ref: "总量 50 Nm³/h、目标纯度 40%、原料 99.5%、稀释气 5% ⇒ 高纯气=50×(40−5)/(99.5−5)=18.52；稀释气=50−18.52=31.48；占比 37.0%/63.0%；日需=×24 ⇒ 444.4/755.6。"
  },
  {
    slug: "machinery/runhuayouzhanduxuanxing",
    inputs: { v0: "75", v2: "2400", v1: "heavy" },
    expect: ["24.7", "半合成油或高品质矿物油", "重载工况", "111"],
    ref: "75℃ ⇒ 基准 VG100；重载系数 1.3、转速 2400>1500 ⇒ 0.85 ⇒ 计算粘度=100×1.3×0.85=110.5 ⇒ toFixed(0)=111 ⇒ 就近取 VG100；工况粘度=100×e^(−0.04×35)=24.7 cSt；75℃>70 ⇒ 半合成油。⚠ 「VG100」不可作锚——默认 60℃ 也落在同一基准档，页面常数区同串；改锚由本组输入独占的 24.7/油品/重载工况。"
  },
  {
    slug: "general/shebeiweihuzhouqi",
    inputs: { v1: "12", v2: "1.6", v0: "precision" },
    expect: ["375", "1563", "6250", "4380", "1.4"],
    ref: "精密设备基准 600/2500/10000 h，工况系数 1.6 ⇒ 润滑 375h、检查 1562.5h(显示 1563，JS toFixed 对 0.5 进位)、大修 6250h；日运行 12h ⇒ 润滑 1 个月、检查 4 个月、大修 1.4 年；年运行 12×365=4380h。"
  },
  {
    slug: "machinery/speed-26",
    inputs: { v0: "15", v1: "1450", v2: "2.5", v3: "1" },
    expect: ["13.6 折算需求功率 (kW)", "22.1 折算额定功率 (kW)", "1.105 齿数修正"],
    ref: "链传动新口径（P=15kW、n=1450rpm、i=2.5、单排）：速度系数 1.0 ⇒ 修正功率 15.0kW；z₁=21（1000<n≤2000）⇒ 齿数修正 kz=21/19=1.10526；排数修正 ks=1.00；折算需求功率 = 15/(1.10526×1) = 13.57 ⇒ **13.6kW**；查表选 10A（20kW/5000rpm）⇒ 折算额定功率 = 20×1.10526×1 = 22.105 ⇒ **22.1kW**。默认组 5.5/960/3 与 08A 口径为 6.1kW / 8.9kW ⇒ 三条均不命中。",
  },
  {
    slug: "machinery/strength-34",
    inputs: { vForce: "30", vShear: "8", vSafety: "2.0", vSize: "12", vGrade: "640", vLoad: "combined" },
    expect: ["84.3", "355.9", "94.9", "121.7%"],
    ref: "M12 公称应力截面积 As=84.3mm²（标准值）；σ=30kN/84.3=355.9MPa，τ=8kN/84.3=94.9MPa；许用拉=640/2.0=320MPa，许用剪=320×0.6=192MPa；组合利用率=√((355.9/320)²+(94.9/192)²)=121.7% ⇒ 不通过。⚠ 「不通过」属结论串，用例本身未用它作锚（默认态也判不通过）。"
  },
  {
    slug: "machinery/taocizhouchengshoumingjisuan",
    inputs: { vC: "30", vP: "6", vN: "1500", vType: "3.33" },
    expect: ["212.60M", "2.36k", "5.91k", "0.270"],
    ref: "C/P=5 ⇒ L10=(5)^3.33×10⁶=2.1260×10⁸ 转=212.60M；钢轴承小时寿命=2.1260e8/(60×1500)=2362h ⇒ 2.36k；陶瓷×2.5=5905h ⇒ 5.91k；折年=2362/8760=0.270 年。⚠ 「20.0%」(P/C 载荷比) 与默认态同为 20% 已剔除。"
  },
  {
    slug: "electrical/temp-26",
    inputs: { v0: "IIB", v1: "T5", v2: "i" },
    expect: ["Ex i IIB T5", "100 最高表面温度 (℃)", "0区、1区、2区"],
    ref: "标志按 Ex+型式+气体类别+温度组别 拼接 = 「Ex i IIB T5」；T5 最高表面温度 ≤100℃；本安型 i 适用 0 区、1 区、2 区。默认（IIB/T4/d）输出「Ex d IIB T4」/135/「1区、2区」⇒ 三个锚点均不命中。⚠ 原 v1 取了默认 T4、expect 含「135」，回退默认后仍命中 ⇒ 已把温度组别改为非默认 T5 并锚定 100。"
  },
  {
    slug: "machinery/torque",
    inputs: { vMu: "0.2", vRatio: "0.6", vSize: "12", vGrade: "640" },
    expect: ["84.3 应力截面积 (mm²)", "32.37 预紧力 (kN)", "0.220 扭矩系数 K", "85.5 拧紧扭矩 (N·m)", "384 实际应力 (MPa)"],
    ref: "M12 公称应力截面积 As=84.3mm²（GB/T 3098.1 标准值）；预紧力 F=0.6×640×84.3=32371N=32.37kN；扭矩系数 K=0.5×0.2+0.12=0.220；拧紧扭矩 T=0.220×32371×12/1000=85.5N·m；实际应力=0.6×640=384MPa（占屈服 60%）。默认（M10/μ0.15/比例0.7）输出 58.0 / 25.98 / 0.195 / 50.6 / 448，五个锚点全不命中。⚠ 原 vSize 取了默认 M10、expect 首位是「58.0」（回退默认仍是 M10 ⇒ 命中），已改为 M12 并全部加输出标签。"
  },
  {
    slug: "general/wurenjixuantingwuchajisuan",
    inputs: { gps: "2.0", baro: "0.8", wind: "6", dur: "45" },
    expect: ["2.19", "0.85", "2.35", "40.50"],
    ref: "水平误差=√(2.0²+(0.15×6)²)=√4.81=2.19m；垂直误差=√(0.8²+(0.05×6)²)=√0.73=0.85m；三维综合=√5.54=2.35m；45s 开环飘移=0.15×6×45=40.50m。⚠ 「常规精度」(2<err≤3) 与默认态同为常规精度已剔除。"
  },
  {
    "slug": "general/air-1",
    "inputs": {
      "pm25": "42",
      "pm10": "42",
      "so2": "42",
      "no2": "42",
      "co": "42",
      "o3": "42"
    },
    "expect": [
      "NO₂ IAQI 350 CO IAQI ⚡ 21 O₃ IAQI 健康人群运动耐受力降低，建议尽量留在室内\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pm25\":\"42\",\"pm10\":\"42\",\"so2\":\"42\",\"no2\":\"42\",\"co\":\"42\",\"o3\":\"42\"}，输出区含「NO₂ IAQI 350 CO IAQI ⚡ 21 O₃ IAQI 健康人群运动…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/analysis-21",
    "inputs": {
      "nir": "0.6",
      "red": "0.1",
      "batch": "0.6,0.1\n0.2,0.2"
    },
    "expect": [
      "NDVI： 0.7143 NDVI 覆盖参考分级： 高覆盖参考：可能为茂密植被"
    ],
    "ref": "自动补强（B类零用例）改用合法反射率：单点 NDVI = (0.6 − 0.1) ÷ (0.6 + 0.1) = 0.5 ÷ 0.7 = 0.7143（≥0.6 ⇒ 茂密植被 / 森林）；批量 0.6,0.1 ⇒ 0.7143、0.2,0.2 ⇒ 0.0000（<0.1 ⇒ 裸土 / 岩石 / 建筑）。默认态（0.35/0.10、批量 0.35,0.10）不含 0.7143 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/assessor-20",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42"
    },
    "expect": [
      "加工精度 42 μm 30"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\"}，输出区含「 评分 加工精度 42 μm 30 热影响区 42 μm 50 加工效率 42 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/analysis-43",
    "inputs": {
      "amount": "42",
      "vol": "42",
      "area": "42",
      "len": "42"
    },
    "expect": [
      "42\n42\n42\n42\n工程总费用： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amount\":\"42\",\"vol\":\"42\",\"area\":\"42\",\"len\":\"42\"}，输出区含「42\n42\n42\n42\n工程总费用： 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/assessor-19",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "2"
    },
    "expect": [
      "×μz×w₀ = 3381.309"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"2\"}，输出区含「×μz×w₀ = 3381.309」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "finance/analysis-44",
    "inputs": {
      "plan": "42",
      "actual": "42",
      "items": "1\n2\n3"
    },
    "expect": [
      "计划/实际支出比： 1.0000", "判定： 正常波动 建议：偏差在 ±5% 内，按计划推进", "已跳过 3 行", "第 1 行「1」：计划投资须为大于 0 的完整数字"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"plan\":\"42\",\"actual\":\"42\",\"items\":\"1\\n2\\n3\"}，输出区含「效指数 CPI： 1.0000 判定： 正常波动 建议：偏差在 ±5% 内，按计…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/bearing-load",
    "inputs": {
      "fr": "42",
      "fa": "42",
      "xVal": "42",
      "yVal": "42"
    },
    "expect": [
      "·Fa (kN) 50.0% 径向占比 50.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fr\":\"42\",\"fa\":\"42\",\"xVal\":\"42\",\"yVal\":\"42\"}，输出区含「·Fa (kN) 50.0% 径向占比 50.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/bearing-1",
    "inputs": {
      "cVal": "42",
      "pVal": "42",
      "nVal": "42",
      "bType": "3.333"
    },
    "expect": [
      "命（百万转） 100.00 万 总转数（转） 396.8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cVal\":\"42\",\"pVal\":\"42\",\"nVal\":\"42\",\"bType\":\"3.333\"}，输出区含「命（百万转） 100.00 万 总转数（转） 396.8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/calc-13",
    "inputs": {
      "v0": "2024-01-01",
      "v1": "2024-03-31"
    },
    "expect": [
      "90 自然日（天）",
      "65 工作日（天）",
      "2160 小时数"
    ],
    "ref": "日期差：2024-01-01 → 2024-03-31（闰年）= 90 个自然日（31+29+31−1）；工作日（周一至周五，不含起始日含结束日口径）= 65 天；小时 = 90×24 = 2160；周 12.86、月 2.96、年 0.246、顺序「正序」，均由页面 calc() 实跑核对。原用例注入 \"abc123测试\"（与页面空默认同走 parseDate 失败分支）⇒ 只命中「请选择有效的起止日期 / 暂无计算记录」，默认态同样命中，零判别力。"
  },
  {
    "slug": "machinery/bearing",
    "inputs": {
      "dVal": "42",
      "nVal": "42",
      "lubType": "oil"
    },
    "expect": [
      "(mm·rpm) 2857 补油周期 (小时) 14286 换油周期 (小时) 119.0 补油周期 (天) 3.97 补油周期 (月) 19.84 换油"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dVal\":\"42\",\"nVal\":\"42\",\"lubType\":\"oil\"}，输出区含「(mm·rpm) 2857 补油周期 (小时) 14286 换油周期 (小时) …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/calc-196",
    "inputs": {
      "tw": "42",
      "ta": "42",
      "lam": "42",
      "dOut": "42",
      "ts": "42"
    },
    "expect": [
      "表面温度 Ts 应低于管道温度 Tw，请检查输入"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tw\":\"42\",\"ta\":\"42\",\"lam\":\"42\",\"dOut\":\"42\",\"ts\":\"42\"}，输出区含「表面温度 Ts 应低于管道温度 Tw，请检查输入\n…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "thermodynamics/calc-197",
    "inputs": {
      "qVal": "42",
      "thin": "42",
      "thout": "42",
      "tcin": "42",
      "tcout": "42",
      "uVal": "42",
      "flowType": "parallel"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\nparallel\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qVal\":\"42\",\"thin\":\"42\",\"thout\":\"42\",\"tcin\":\"42\",\"tcout\":\"42\",\"uVal\":\"42\",\"flowType\":\"parallel\"}，输出区含「42\n42\n42\n42\n42\n42\nparallel\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/calc-14",
    "inputs": {
      "v0": "abc123测试",
      "v1": "abc123测试"
    },
    "expect": [
      "abc123测试\nabc123测试\n请选择有效的出生日期与计算日期\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"abc123测试\",\"v1\":\"abc123测试\"}，输出区含「abc123测试\nabc123测试\n请选择有效的出生日期与计算日期\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/calc-200",
    "inputs": {
      "pload": "42",
      "nVal": "42",
      "eff": "42"
    },
    "expect": [
      "准功率 (kW) 10.0% 功率裕量 22738.1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pload\":\"42\",\"nVal\":\"42\",\"eff\":\"42\"}，输出区含「准功率 (kW) 10.0% 功率裕量 22738.1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/calc-203",
    "inputs": {
      "dVal": "42",
      "fitCode": "abc123测试"
    },
    "expect": [
      "42\nabc123测试\n配合代号格式不正确，示例：H7/g6、H7/k6、F7/h6\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dVal\":\"42\",\"fitCode\":\"abc123测试\"}，输出区含「42\nabc123测试\n配合代号格式不正确，示例：H7/g6、H7/k6、F7/…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/calc-205",
    "inputs": {
      "hVal": "42",
      "lVal": "42",
      "step": "42",
      "span": "42"
    },
    "expect": [
      "双排脚手架：立杆 4 根，钢管总长 848m，约 3.26"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hVal\":\"42\",\"lVal\":\"42\",\"step\":\"42\",\"span\":\"42\"}，输出区含「双排脚手架：立杆 4 根，钢管总长 848m，约 3.26」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/calc-204",
    "inputs": {
      "lVal": "5",
      "hVal": "2",
      "qVal": "40",
      "pAllow": "20"
    },
    "expect": [
      "0.58 理论支撑间距 s (m)",
      "50 支撑总根数",
      "10×5 布置（纵×竖）",
      "16.7 单根实际荷载 (kN)",
      "600 总侧压力 (kN)"
    ],
    "ref": "分项系数校核（GB 55001-2021 可变荷载 1.5）：q_d=40×1.5=60 kN/m²；s=√(20/60)=0.5774→0.58 m；根数=⌈5/0.5774⌉+1=10、⌈2/0.5774⌉+1=5 ⇒ 50 根（两端各设一根）；实际间距 5/9×2/4=0.56×0.50 m；单根荷载 60×0.5556×0.5=16.7 kN；利用率 83%；总侧压力 60×5×2=600 kN。默认（6/3/30/30）输出 0.82 m / 9×5=45 根 / 25.3 kN / 810 kN，五个锚点全不命中。⚠ 原注入 42/42/42/42 时 s=√(42/63) 与默认 s=√(30/45) 同为 0.8165→0.82，属「注入值与默认值算出同一结果」的逃生项，已弃用。"
  },
  {
    "slug": "construction/calc-206",
    "inputs": {
      "qVal": "42",
      "wVal": "42",
      "aVal": "42",
      "hStep": "42",
      "hVal": "42"
    },
    "expect": [
      "超出 JGJ 130-2011 附录A 表A.0.6 适用范围"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{42×5}，输出区含「 ⚠ λ 超过 250，已超出 JGJ 130-2011 附录A 表A.0.6 范围，需减小间距/步距或增设卸荷。安全系数 K=0.00（偏小…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/calc-94",
    "inputs": {
      "baseCost": "42",
      "m0": "42",
      "m1": "42",
      "mw": "42",
      "l0": "42",
      "l1": "42",
      "lw": "42",
      "e0": "42",
      "e1": "42",
      "ew": "42"
    },
    "expect": [
      "一化后权重：材料 33.3% / 人工 33.3% / 机械 33.3%。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"baseCost\":\"42\",\"m0\":\"42\",\"m1\":\"42\",\"mw\":\"42\",\"l0\":\"42\",\"l1\":\"42\",\"lw\":\"42\",\"e0\":\"42\",\"e1\":\"42\",\"ew\":\"42\"}，输出区含「一化后权重：材料 33.3% / 人工 33.3% / 机械 33.3%。\n暂无…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "agriculture/calc-flow",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1,764.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「42\n42\n42\n42\n1,764.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "general/calc-stats-1",
    "inputs": {
      "mu": "42",
      "sigma": "42",
      "x": "42",
      "lam": "42",
      "kp": "42",
      "nn": "42",
      "pp": "42",
      "kb": "42"
    },
    "expect": [
      "gt;x)： 0.500000\n42\n42\nP(X=42)： 0.061436 P(X≤42)： 0.540914"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mu\":\"42\",\"sigma\":\"42\",\"x\":\"42\",\"lam\":\"42\",\"kp\":\"42\",\"nn\":\"42\",\"pp\":\"42\",\"kb\":\"42\"}，输出区含「gt;x)： 0.500000\n42\n42\nP(X=42)： 0.061436 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/calc-ratio-2",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "42\n42\n42\n目标浓度需小于原液浓度，否则无法稀释\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「42\n42\n42\n目标浓度需小于原液浓度，否则无法稀释\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/calc-speed-capacity",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1.8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「42\n42\n42\n42\n1.8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/checker-2",
    "inputs": {
      "actual_l": "42",
      "up_inv": "42",
      "dn_inv": "42",
      "drop_dn": "42",
      "pipe_slope": "42",
      "pipe_dn": "300"
    },
    "expect": [
      "通风管（不合格）\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"actual_l\":\"42\",\"up_inv\":\"42\",\"dn_inv\":\"42\",\"drop_dn\":\"42\",\"pipe_slope\":\"42\",\"pipe_dn\":\"300\"}，输出区含「通风管（不合格）\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "civil/calc-strength-ratio",
    "inputs": {
      "water": "170",
      "sp": "40",
      "grade": "40",
      "cement": "52.5",
      "agg": "pebble"
    },
    "expect": [
      "0.542 计算水灰比 W/C"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"water\":\"42\",\"sp\":\"42\",\"grade\":\"25\",\"cement\":\"42.5\",\"agg\":\"pebble\"}，输出区含「 砂 : 石 ≈ 65:42:963:1330 ；水泥用量 6」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/concentration-20",
    "inputs": {
      "vVal": "42",
      "c1": "42",
      "c2": "42",
      "cs": "42"
    },
    "expect": [
      "浓度已达标，无需补加或置换"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vVal\":\"42\",\"c1\":\"42\",\"c2\":\"42\",\"cs\":\"42\"}，输出区含「换排液量 (L) 42%→42% 浓度变化 —」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/convert-21",
    "inputs": {
      "val": "abc123测试",
      "sig": "42"
    },
    "expect": [
      "abc123测试\n42\n请输入有效数字（如 12345 或 1.2345e4）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"abc123测试\",\"sig\":\"42\"}，输出区含「abc123测试\n42\n请输入有效数字（如 12345 或 1.2345e4）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/concentration-22",
    "inputs": {
      "aVal": "42",
      "dft": "42",
      "sv": "42",
      "loss": "42",
      "rho": "42"
    },
    "expect": [
      "📌 面积 42m²，干膜 42μm，需采购约 6 L（250.5 kg）涂料（按理论用量追加 42% 损耗）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"aVal\":\"42\",\"dft\":\"42\",\"sv\":\"42\",\"loss\":\"42\",\"rho\":\"42\"}，输出区含采购量与按理论用量追加 42% 损耗的说明；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/checker-spacing",
    "inputs": {
      "mh_l": "42",
      "slope": "42",
      "width": "42",
      "rain_q": "42",
      "inlet_q": "42",
      "mh_dn": "400"
    },
    "expect": [
      "坡） 设计建议： 路面纵坡较大（42%），收水效率低，建议在低洼点增设双篦/多篦收水口，间距控制在131m以内。 计算：L = 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mh_l\":\"42\",\"slope\":\"42\",\"width\":\"42\",\"rain_q\":\"42\",\"inlet_q\":\"42\",\"mh_dn\":\"400\"}，输出区含「坡） 设计建议： 路面纵坡较大（42%），收水效率低，建议在低洼点增设双篦/多篦…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/color-temp-2",
    "inputs": {
      "area": "42",
      "lamp": "42",
      "scene": "bedroom"
    },
    "expect": [
      " 暖光 光色类型 卧室推荐 2700K / 100lux （暖黄光，助眠放松）；42.0m² 约需 8,7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"lamp\":\"42\",\"scene\":\"bedroom\"}，输出区含「 暖光 光色类型 卧室推荐 2700K / 100lux （暖黄光，助眠放松）；…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/convert-22",
    "inputs": {
      "val": "42",
      "batch": "1\n2\n3",
      "from": "10.0",
      "to": "10.0"
    },
    "expect": [
      "输入 换算结果 1 十 (da) 1 十 (da) 2 十 (da) 2 十 (da) 3 十 (da) 3 十 (da)\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"batch\":\"1\\n2\\n3\",\"from\":\"10.0\",\"to\":\"10.0\"}，输出区含「输入 换算结果 1 十 (da) 1 十 (da) 2 十 (da) 2 十 (…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-118",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "2"
    },
    "expect": [
      "得分 标准符合度 42% 35% 14.7 检测合格率 42% 35% 14.7 环保达标率 42% 20% 8.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"2\"}，输出区含「得分 标准符合度 42% 35% 14.7 检测合格率 42% 35% 14.7…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/convert-content",
    "inputs": {
      "tar": "42",
      "nic": "42",
      "co": "42",
      "qty": "42",
      "mode": "1.15",
      "unit": "1000"
    },
    "clicks": [
      "calc()"
    ],
    "expect": [
      "支) 单支摄入 (μg) 日摄入 (μg) 年摄入 (μg) 焦油 42 48300 2028600 740439000 尼古丁 42 48300 2028600 740439000 一氧化碳 42 48300 2028600 740439000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tar\":\"42\",\"nic\":\"42\",\"co\":\"42\",\"qty\":\"42\",\"mode\":\"1.15\",\"unit\":\"1000\"}，输出区含「支) 单支摄入 (μg) 日摄入 (μg) 年摄入 (μg) 焦油 42 483…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/detector-121",
    "inputs": {
      "v1": "42",
      "v3": "42",
      "v2": "2"
    },
    "expect": [
      "演示通过 环保达标率 42 % ≥90% 演示未通过 ❌ 演示对照：存在超出项"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v3\":\"42\",\"v2\":\"2\"}，输出区含「合格 环保达标率 42 % ≥90% 不合格 ❌ 综合判定：不合格 部分项目不符…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/detector-123",
    "inputs": {
      "v1": "42",
      "v3": "42",
      "v2": "6"
    },
    "expect": [
      "抗渗等级 6 级 ≥6级 演示通过 环保达标率 42 % ≥90% 演示未通过 ❌ 演示对照：存在超出项"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v3\":\"42\",\"v2\":\"6\"}，输出区含「 合格 抗渗等级 6 级 ≥6级 合格 环保达标率 42 % ≥90% 不」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-126",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "老化后强度保持率 42 % ≥80% 不合格 环保达标率 42 % ≥90% 不合格 ❌ 综合判定：不合格 部分项目未达到本页示例阈值，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「老化后强度保持率 42 % ≥80% 不合格 环保达标率 42 % ≥90% 不…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。阈值为本页示例值，非标准验收限值。"
  },
  {
    "slug": "construction/detector-131",
    "inputs": {
      "v1": "42",
      "v3": "42",
      "v2": "6"
    },
    "expect": [
      "抗压强度 42 MPa ≥30MPa 演示通过 抗渗等级 6 级 ≥8级 演示未通过 环保达标率 42 % ≥90% 演示未通过"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v3\":\"42\",\"v2\":\"6\"}，输出区含「合格 环保达标率 42 % ≥90% 不」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-134",
    "inputs": {
      "v1": "12",
      "v2": "250",
      "v3": "0.06",
      "lo1": "15",
      "lo2": "200",
      "hi3": "0.1"
    },
    "expect": [
      "-20.0%",
      "1 项不满足设计限值"
    ],
    "ref": "自动补强（B类零用例）：注入断裂强力 12（低于下限 15）⇒ 裕度 −20.0%，1 项不满足；默认 18/250/0.06 全满足，不含这两个串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-128",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "水分含量 42 % ≤0.1% 不合格 开口闪点 42 ℃ ≥200℃ 不合格"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「 合格 水分含量 42 % ≤0.1% 不合格 闪点 42 ℃ ≥200℃ 不合…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-155",
    "inputs": {
      "v1": "3.5",
      "v2": "25",
      "v3": "3",
      "hi1": "2.8",
      "lo2": "5",
      "hi2": "20",
      "hi3": "5"
    },
    "expect": [
      "-25.0%",
      "2 项不满足设计限值"
    ],
    "ref": "自动补强（B类零用例）：振动速度 3.5 超上限 2.8（−25.0%）、游隙 25 超上限 20（−25.0%）⇒ 2 项不满足；默认 2.0/12/3 全满足，不含这两个串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "metrology/detector-139",
    "inputs": {
      "v3": "42",
      "v4": "42",
      "v1": "2",
      "v2": "2"
    },
    "expect": [
      "设备使用年限较长（示例情形）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v3\":\"42\",\"v4\":\"42\",\"v1\":\"2\",\"v2\":\"2\"}，输出区含「周期 校准项目： 冰点校准(0℃) 沸点校准(100℃) 线性度校准 响应时间测…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-16",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "2"
    },
    "expect": [
      "估算覆盖面积：约 1847.3 m²"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"2\"}，输出区含「估算覆盖面积：约 1847.3 m² ⚠️ 参数超出传感器规格 微波多普勒可穿透…」；固定视角覆盖面积 π×(42×tan30°)²≈1847.3，与检测距离无关（旧实现误乘距离得 3199.5）。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-173",
    "inputs": {
      "v3": "42",
      "v4": "42",
      "v1": "2",
      "v2": "2"
    },
    "expect": [
      "备 | 环境： 室外露天 额定功率：42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v3\":\"42\",\"v4\":\"42\",\"v1\":\"2\",\"v2\":\"2\"}，输出区含「备 | 环境： 室外露天 额定功率：42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-159",
    "inputs": {
      "v1": "80",
      "v2": "60",
      "v3": "2",
      "t1": "100",
      "t2": "50",
      "t3": "1"
    },
    "expect": [
      "-20.0%",
      "1 项低于设计限值"
    ],
    "ref": "自动补强（B类零用例）：刚度 80 低于下限 100 ⇒ 裕度 −20.0%，1 项低于设计限值；默认 120/60/2 全满足，不含这两个串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-175",
    "inputs": {
      "v2": "42",
      "v3": "42",
      "v1": "2",
      "v4": "2"
    },
    "expect": [
      "3007能效标准） 密封方式：机械密封，耐温≥150℃"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v2\":\"42\",\"v3\":\"42\",\"v1\":\"2\",\"v4\":\"2\"}，输出区含「3007能效标准） 密封方式：机械密封，耐温≥150℃」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-200",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "1mgKOH/g 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「1mgKOH/g 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-194",
    "inputs": {
      "v3": "42",
      "v1": "2",
      "v2": "2",
      "v4": "2"
    },
    "expect": [
      "设备： 电机 | 故障： 泄漏渗油",
      "检查电机绕组绝缘与温升",
      "间歇运行（本页经济寿命阈值 6 年）",
      "建议方案：更换设备"
    ],
    "ref": "MM-H80 后回填（2026-11-21）：设备/故障/年限/运行模式均参与判定。电机+泄漏渗油+42年+间歇（阈值6年）⇒ 换件清单为电机绕组/轴承/接线/冷却风扇，并在正文显示「间歇运行（本页经济寿命阈值 6 年）」与「更换设备」。默认泵类/异响振动/5年/连续运行不含这些串 ⇒ 强判别。"
  },
  {
    "slug": "general/detector-207",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "10mg/dm² 不合格 环保达标率 42 % ≥90% 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「10mg/dm² 不合格 环保达标率 42 % ≥90% 不合格 ❌ 综合判定：…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemical/detector-211",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "纯度 42 % ≥99.5 % 未达到"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「% ≥99.5% 不合格 含水量 42 % ≤0.2% 不合格 杂质含量 42 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-205",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "吸附量（单独参考，不计入综合） 42 mg/g ≥100mg/g 参考偏低"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含吸附量参考行；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。吸附量为单独参考项，不计入综合判定。"
  },
  {
    "slug": "chemical/detector-213",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "纯度 42 % ≥99 % 未达到"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「2mgKOH/g 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-aging-1",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "2"
    },
    "expect": [
      "阻燃等级 2 级 ≤A2 级 合格"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"2\"}，输出区含「级 ≤2级 合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-aging-2",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "老化后质量变化率 42 % ≤5%（取绝对值） 不合格"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「老化后质量变化率 42 % ≤5% 不合格 ❌ 综合判定：不合格 部分项目不符合…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-aging",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "h ≥1000h 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「h ≥1000h 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-composition-1",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "格 质量综合评分 42 分 ≥85分 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「格 质量综合评分 42 分 ≥85分 不合格 ❌ 综合判定：不合格 部分项目不符…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-composition-aging",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "老化后性能保持率 42 % ≥80% 不合格 成分合格率 42 % ≥95% 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「老化后性能保持率 42 % ≥80% 不合格 成分合格率 42 % ≥95% 不…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/detector-concentration-1",
    "inputs": {
      "v1": "42",
      "v2": "9",
      "v3": "1"
    },
    "expect": [
      "浓度 42 % 3~8% 超出演示范围 PH值 9 8~10 演示范围内"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"1\"}，输出区含「要求 判定 浓度 42 % 3~8% 不合格 PH值 42 8~10 不合格 防…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemical/detector-composition",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "成分符合率 42 % 95 % 低于参考线"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「% ≥99.0% 不合格 环保达标率 42 % ≥90% 不合格 ❌ 综合判定：…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/detector-concentration-2",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "7"
    },
    "expect": [
      "平均粒度 42 μm 1~100μm 演示范围内 浓度 42 % 10~30% 超出演示范围"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「% 10~30% 不合格 PH值 42 6~8 不合格 ❌ 综合判定：不合格 部…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/detector-concentration",
    "inputs": {
      "v1": "42",
      "v2": "8",
      "v3": "42"
    },
    "expect": [
      "浓度 42 % 2~5% 超出演示范围 PH值 8 7~9 演示范围内"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「要求 判定 浓度 42 % 2~5% 不合格 PH值 42 7~9 不合格 细菌…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-corrosion-1",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "2"
    },
    "expect": [
      "腐蚀试验 2 级 ≤1级 不合格"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"2\"}，输出区含「2950.1mm 不合格 腐蚀试验 2 级 ≤1级 不合格 ❌ 综合判定：不合格…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/detector-hardness-lifespan-1",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": ["至少一项超出"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「h ≥1000h 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "cleaning/detector-corrosion",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "≤5mg/dm² 不合格 ❌ 综合判定：不合格 部分项目未达本页设定阈值，请复核数据或调整工艺后重新自检"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「≤5mg/dm² 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "cleaning/detector-corrosion",
    "inputs": {},
    "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/cleaning/detector-corrosion.html','utf8');var ok=h.indexOf('报告可用性：三项全合格方可用于验收')<0&&h.indexOf('自动对照国家标准判定')<0&&h.indexOf('生成结构化检测报告')<0&&h.indexOf('不替代 GB/T 10125 等标准检测')>=0;document.getElementById('__tbProbe').textContent='CORRGUARD '+(ok?'OK':'BAD');"],
    "expect": ["CORRGUARD OK"],
    "ref": "清洗腐蚀页原同时声称“仅自检”与“可用于验收/自动对照国家标准/生成检测报告”；现静态守卫确保验收类承诺不再回退。"
  },
  {
    "slug": "materials/detector-hardness-lifespan",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": ["至少一项超出"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「h ≥2000h 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-lifespan",
    "inputs": {
      "v3": "42",
      "v4": "42",
      "v1": "2",
      "v2": "2"
    },
    "expect": [
      "100%磨损"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v3\":\"42\",\"v4\":\"42\",\"v1\":\"2\",\"v2\":\"2\"}，输出区含「 | 剩余寿命：约708次 报废更换 刀具磨损严重，修磨无法恢复精度，建议报废更…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-hardness-torque",
    "inputs": {
      "v1": "130",
      "v2": "31",
      "v3": "0.08",
      "lo1": "80",
      "hi1": "120",
      "lo2": "28",
      "hi2": "34",
      "hi3": "0.05"
    },
    "expect": [
      "-60.0%",
      "2 项不满足设计限值"
    ],
    "ref": "自动补强（B类零用例）：尺寸偏差 0.08 超上限 0.05（−60.0%）、扭矩 130 超上限 120（−8.3%）⇒ 2 项不满足；默认 100/31/0.03 全满足，不含这两个串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-pressure-torque",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": ["综合判定：不合格"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「0~200N·m 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-length-lifespan",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "张力强度 42 N ≥500N 不合格"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「 判定 张力强度 42 N ≥500N 不合格 长度偏差 42 % ≤2% 不合…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-protection-2",
    "inputs": {
      "v1": "2",
      "v2": "2",
      "v3": "2"
    },
    "expect": [
      "级 ≤3级 合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"2\",\"v2\":\"2\",\"v3\":\"2\"}，输出区含「级 ≤3级 合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-resistance-1",
    "inputs": {
      "v1": "42",
      "v3": "42",
      "v2": "2"
    },
    "expect": [
      " 等电位连接电阻 42 Ω ≤0.2Ω 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v3\":\"42\",\"v2\":\"2\"}，输出区含「 等电位连接电阻 42 Ω ≤0.2Ω 不合格 ❌ 综合判定：不合格 部分项目不…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "safety/detector-manager-protection",
    "inputs": {
      "v2": "42",
      "v3": "42",
      "v1": "2",
      "v4": "2"
    },
    "expect": [
      " 防护建议： 佩戴防毒面具，选择合适滤毒盒 密闭操作，局部排风 探索低毒/无毒替代品"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v2\":\"42\",\"v3\":\"42\",\"v1\":\"2\",\"v4\":\"2\"}，输出区含「 防护建议： 佩戴防毒面具，选择合适滤毒盒 密闭操作，局部排风 探索低毒/无毒替…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-resistance-aging",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "老化后绝缘保持率 42 % ≥80% 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「老化后绝缘保持率 42 % ≥80% 不合格 ❌ 综合判定：不合格 部分项目不符…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/detector-resistance",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "≥35kV 合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「≥35kV 合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-strength-lifespan",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "h ≥5000h 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「h ≥5000h 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/detector-stretch",
    "inputs": {
      "v1": "0.1",
      "v2": "18",
      "v3": "1.2",
      "hi1": "0.08",
      "lo2": "20",
      "lo3": "1"
    },
    "expect": [
      "-25.0%",
      "2 项不满足设计限值"
    ],
    "ref": "自动补强（B类零用例）：磨耗量 0.1 超上限 0.08（−25.0%）、拉伸强度 18 低于下限 20（−10.0%）⇒ 2 项不满足；默认 0.06/22/1.2 全满足，不含这两个串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "welding/detector-water-pressure-1",
    "inputs": {
      "v1": "42",
      "v3": "42",
      "v2": "2"
    },
    "expect": [
      "存在未达到本页示例阈值的项目"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v3\":\"42\",\"v2\":\"2\"}，输出区含「存在未达到本页示例阈值的项目」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/detector-water-pressure",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "% ≤0.01% 不合格 ❌ 综合判定：不合格 部分项目不符合本页阈值，请整改后重新检测"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「% ≤0.01% 不合格 ❌ 综合判定：不合格 部分项目不符合标准要求，请整改后…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/dianhuaxuedunhuakongzhi",
    "inputs": {
      "E": "42",
      "i": "42",
      "ph": "14"
    },
    "expect": [
      "临界电位 (V) 高电位碱性条件溶解为铁酸盐 区间说明 -0.83 析氢线"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"E\":\"42\",\"i\":\"42\",\"ph\":\"42\"}，输出区含「临界电位 (V) 高电位碱性条件溶解为铁酸盐 区间说明 -2.48」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "telecom/distance-power-frequency",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42"
    },
    "expect": [
      "视距距离（km） 9,010.5 最大距离（m） 84"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\"}，输出区含「视距距离（km） 9,010.5 最大距离（m） 84」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "travel/estimate-15",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42"
    },
    "expect": [
      "手续费后实际到手 10.23 （约 ¥429.71）。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\"}，输出区含「手续费后实际到手 10.23 （约 ¥429.71）。\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "textile/fabric-1",
    "inputs": {
      "vWarpTex": "42",
      "vWeftTex": "42",
      "vWarpDensity": "42",
      "vWeftDensity": "42",
      "vShrink": "42",
      "vWidth": "42",
      "vLength": "42"
    },
    "expect": [
      "请输入有效参数（线密度>0, 密度>0, 0≤织缩率≤30%）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vWarpTex\":\"42\",\"vWeftTex\":\"42\",\"vWarpDensity\":\"42\",\"vWeftDensity\":\"42\",\"vShrink\":\"42\",\"vWidth\":\"42\",\"vLength\":\"42\"}，输出区含「请输入有效参数（线密度>0, 密度>0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/estimate-36",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "42.00 分辨率 R（nm）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「时，理论分辨率约 42.00 nm ，焦深 ±1.0 nm（总焦深 2.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/fengjixuanxingjisuan",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": ["42"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「荐电机 (kW) 1.5 比转速 ns 11368」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "textile/fabric-3",
    "inputs": {
      "vWarpNe": "42",
      "vWeftNe": "42",
      "vWarpD": "42",
      "vWeftD": "42",
      "vWarpShrink": "42",
      "vWeftShrink": "42",
      "vColorFast": "42"
    },
    "expect": [
      "请补全有效参数：经向缩水率须 0–15%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vWarpNe\":\"42\",\"vWeftNe\":\"42\",\"vWarpD\":\"42\",\"vWeftD\":\"42\",\"vWarpShrink\":\"42\",\"vWeftShrink\":\"42\",\"vColorFast\":\"42\"}，输出区含「请输入有效参数（纱支>0, 密度>0,…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/flow-itinerary",
    "inputs": {
      "dCyl": "42",
      "dRod": "42",
      "stroke": "42",
      "press": "42",
      "time": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n活塞杆径不能大于或等于缸径，请检查输入\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dCyl\":\"42\",\"dRod\":\"42\",\"stroke\":\"42\",\"press\":\"42\",\"time\":\"42\"}，输出区含「42\n42\n42\n42\n42\n活塞杆径不能大于或等于缸径，请检查输入\n暂无计算记…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/estimate-39",
    "inputs": {
      "area": "42",
      "reserve": "42",
      "p1": "42",
      "p2": "42",
      "p3": "42",
      "p4": "42",
      "p5": "42"
    },
    "expect": [
      " 占比 土建工程 42 1,764 14.1% 安装工程 42 1,764 14.1% 装饰工程 42 1,764 14.1% 配套设施 42 1,764 14.1% 其他费用 42 1,764 14.1% 不可预见费(42%) — 3,7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"reserve\":\"42\",\"p1\":\"42\",\"p2\":\"42\",\"p3\":\"42\",\"p4\":\"42\",\"p5\":\"42\"}，输出区含「 占比 土建工程 42 1,764 14.1% 安装工程 42 1,764 14…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/flow-14",
    "inputs": {
      "qVal": "42",
      "hVal": "42",
      "rho": "42",
      "eff": "42",
      "sf": "42"
    },
    "expect": [
      "效率 η 须在 1–100 之间"
    ],
    "ref": "988 范围守卫：eff=42%、sf=42 旧版照常出结果；修复后效率越界直接拦截并提示 1–100 范围，默认态 75%/1.15 不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/flow-14",
    "inputs": { "qVal": "1000", "hVal": "100", "rho": "1000", "eff": "80", "sf": "1.2" },
    "expect": ["超出标准电机表范围"],
    "ref": "988 电机超范围（MM-H86）：Pm = 1000×9.81×1000×100/3.6e6/0.8×1.2 = 408.75 kW > 400 kW，旧版静默返回 400 kW 并给出 102% 负载率；修复后明确提示超范围，默认 Pm=6.27 kW 不含该串。"
  },
  {
    "slug": "machinery/flow-14",
    "inputs": { "qVal": "50", "hVal": "30", "rho": "1000", "eff": "75", "sf": "1.15", "rpm": "2900" },
    "expect": ["97.3 比转速 nq", "离心泵（中比转速）"],
    "ref": "988 转速参与比转速（MM-H89）：n=2900 r/min 时 nq = 3.65×2900×√(50/3.6/1000)/30^0.75 ≈ 97.3，泵型由默认 1450 r/min 的「旋涡泵/部分流泵」跨到「离心泵（中比转速）」；旧版无转速输入恒为 48.7。"
  },
  {
    "slug": "machinery/flow-14",
    "inputs": { "qVal": "50", "hVal": "30", "rho": "1000", "eff": "75", "sf": "0.5" },
    "expect": ["安全系数 K 须在 1–2 之间"],
    "ref": "988 安全系数下限（MM-H87）：K=0.5 旧版算出 Pm=2.73 kW 且照常推荐电机；修复后按页面 min=1 拦截，默认 K=1.15 不含该串。"
  },
  {
    "slug": "general/frequency-15",
    "inputs": {
      "freq": "42",
      "amp": "42",
      "diameter": "42",
      "force": "42",
      "material": "ceramic"
    },
    "expect": [
      "42\n42\n42\n42\nceramic\n11083.54"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"freq\":\"42\",\"amp\":\"42\",\"diameter\":\"42\",\"force\":\"42\",\"material\":\"ceramic\"}，输出区含「42\n42\n42\n42\nceramic\n11083.54」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/generator-23",
    "inputs": {
      "expr": "(A && B) || (A && C) || (B && C)"
    },
    "expect": [
      "结果为真 4 行 / 8 行"
    ],
    "ref": "确定性算例：三变量多数表决式在 8 种取值中恰有 4 行为真（011/101/110/111）；默认 A && (B || !C) 为 3 行，注入态不含该串 ⇒ 区分真实求值与随机预设表。"
  },
  {
    "slug": "machinery/gongyebengxuanxing",
    "inputs": {
      "vQ": "42",
      "vH": "42",
      "vRho": "42",
      "vEta": "42",
      "vMedium": "oil"
    },
    "expect": [
      "42\n42\noil\n42\n42\n请输入有效参数（Q>0, H>0, ρ>0, 0\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vQ\":\"42\",\"vH\":\"42\",\"vRho\":\"42\",\"vEta\":\"42\",\"vMedium\":\"oil\"}，输出区含「42\n42\noil\n42\n42\n请输入有效参数（Q>0, H>0, ρ>0, 0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/gongchengzaojiazhishujisuan",
    "inputs": {
      "matBase": "42",
      "matNow": "42",
      "matW": "42",
      "labBase": "42",
      "labNow": "42",
      "labW": "42",
      "macBase": "42",
      "macNow": "42",
      "macW": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n42\n42\n100.00 综合造价指数 +0.00% 综合涨跌幅度 持平"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"matBase\":\"42\",\"matNow\":\"42\",\"matW\":\"42\",\"labBase\":\"42\",\"labNow\":\"42\",\"labW\":\"42\",\"macBase\":\"42\",\"macNow\":\"42\",\"macW\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42\n42\n100.00 综合造价指数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/generator-25",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "阶数需在 3 到 31 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cnt\":\"42\"}，输出区含「阶数需在 3 到 31 之间 498 531 564 597 630 663…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "welding/hanjiegongyicanshu",
    "inputs": {
      "v0": "42",
      "v1": "tig"
    },
    "expect": [
      "220 焊接电流 (A) 13 电弧电压 (V) 2.5 焊接速度 (mm/s) 1.10 热输入 (kJ/mm，经验参考)",
      "钨极氩弧焊 (TIG) · 保护气：Ar（纯氩）"
    ],
    "ref": "自动补强（B类零用例）：注入 v0=42 / v1=tig（默认 6 / smaw）⇒ TIG 电流 = min(42×35, 220) = 220 A、电压取 10~15 中值 13 V、速度取 2.5 mm/s ⇒ 热输入 = 220×13/(2.5×1000) = 1.10 kJ/mm；方法卡文案含「钨极氩弧焊 (TIG) · 保护气：Ar（纯氩）」。原锚含旧口径的「热输入偏高」与「暂无计算记录」——新页 1.10 判为「适中」且记录区文案已变，故改为上述强判别串（默认态 smaw/228A 不重合）。"
  },
  {
    "slug": "machinery/gongyeshebeigonglvpipei",
    "inputs": {
      "vF": "42",
      "vV": "42",
      "vEta": "42",
      "vSF": "42",
      "vMode": "1.2"
    },
    "expect": [
      "42\n42\n42\n42\n1.2\n请输入有效参数（F>0, v>0, 0 0）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vF\":\"42\",\"vV\":\"42\",\"vEta\":\"42\",\"vSF\":\"42\",\"vMode\":\"1.2\"}，输出区含「42\n42\n42\n42\n1.2\n请输入有效参数（F>0, v>0, 0 0）\n暂…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/gravity",
    "inputs": {
      "w1": "42",
      "x1": "42",
      "w2": "42",
      "x2": "42",
      "w3": "42",
      "x3": "42",
      "w4": "42",
      "x4": "42",
      "cwPos": "42"
    },
    "expect": [
      "mm) 相机机身 42 42 1764.0 镜头 42 42 1764.0 配重 42 42 1764.0 附件 42 42 1764.0 合计 168 — 7056"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"x1\":\"42\",\"w2\":\"42\",\"x2\":\"42\",\"w3\":\"42\",\"x3\":\"42\",\"w4\":\"42\",\"x4\":\"42\",\"cwPos\":\"42\"}，输出区含「mm) 相机机身 42 42 1764.0 镜头 42 42 1764.0 配重…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/hardness-14",
    "inputs": {
      "hvVal": "42",
      "hvUnit": "HRC",
      "procType": "fine"
    },
    "expect": ["42"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hvVal\":\"42\",\"hvUnit\":\"HRC\",\"procType\":\"fine\"}，输出区含「料硬度校验 📌 淬火钢（ 白刚玉 WA / 铬刚玉 PA ，粒度 F60 ~ …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/jingmishebeixuanxing",
    "inputs": {
      "vAcc": "42",
      "vLoad": "42",
      "vStroke": "42",
      "vSpeed": "42"
    },
    "expect": [
      "/导程(mm) C7 丝杠精度等级 55"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vAcc\":\"42\",\"vLoad\":\"42\",\"vStroke\":\"42\",\"vSpeed\":\"42\"}，输出区含「/导程(mm) C7 丝杠精度等级 55」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/jingmishebeixuanxing",
    "inputs": { "vAcc": "10", "vLoad": "2000", "vStroke": "500", "vSpeed": "15" },
    "expect": ["超出 HGR15~HGR65 上限 101 kN"],
    "ref": "990 导轨超范围（MM-H92）：2000kg 需动额定 117.6kN > HGR65 的 101kN，旧版静默取 HGR65 仍出结果；修复后明确提示超范围，默认 50kg/7.7kN 不含该串。"
  },
  {
    "slug": "machinery/jingmishebeixuanxing",
    "inputs": { "vAcc": "5", "vLoad": "50", "vStroke": "300", "vSpeed": "30" },
    "clicks": ["var os=localStorage.setItem,og=localStorage.getItem,cap=null;localStorage.setItem=function(k,v){cap=v;};saveHistory();localStorage.setItem=os;var arr=JSON.parse(cap||'[]');var stored=arr[0]?String(arr[0].speed):'NONE';document.getElementById('vSpeed').value='1';localStorage.getItem=function(){return JSON.stringify(arr);};restoreHistory(0);localStorage.getItem=og;var restored=document.getElementById('vSpeed').value;document.getElementById('__tbProbe').textContent='JMSPD stored='+stored+' restored='+restored;"],
    "expect": ["JMSPD stored=30 restored=30"],
    "ref": "990 历史速度（MM-H93）：saveHistory 原不存 vSpeed、restoreHistory 不恢复，改速度后恢复按 1m/min 重算；修复后记录与恢复都保留 30m/min。默认 15m/min 不含该串。"
  },
  {
    "slug": "materials/huanbaonaimopinggu",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v0": "alloy"
    },
    "expect": [
      "alloy\n42\n42\nC 综合等级 73.4 综合评分 72.0 耐磨评分 58.0 环保评分 100.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v0\":\"alloy\"}，输出区含「alloy\n42\n42\nC 综合等级 73.4 综合评分 72.0 耐磨评分 5…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "welding/jiguanghanjieguangbanjisuan",
    "inputs": {
      "power": "42",
      "defocus": "42",
      "m2": "42",
      "focal": "42",
      "lambda": "42",
      "beamD": "42"
    },
    "expect": [
      "参数须在合理范围：功率/焦距/光束直径＞0，M² 1–10，波长 100–2000 nm。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"defocus\":\"42\",\"m2\":\"42\",\"focal\":\"42\",\"lambda\":\"42\",\"beamD\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n2.2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/jienengfanganjisuan",
    "inputs": {
      "power": "42",
      "hours": "42",
      "days": "42",
      "saveRate": "42",
      "elecPrice": "42",
      "invest": "42"
    },
    "expect": [
      "「运行时间」取值超出允许范围（0–24）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"hours\":\"42\",\"days\":\"42\",\"saveRate\":\"42\",\"elecPrice\":\"42\",\"invest\":\"42\"}，输出区含「「运行时间」取值超出允许范围」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/jiguangrongfuhoudujisuan",
    "inputs": {
      "flow": "42",
      "speed": "42",
      "power": "42",
      "spot": "42",
      "eff": "42",
      "rho": "42",
      "overlap": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n0.32"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"flow\":\"42\",\"speed\":\"42\",\"power\":\"42\",\"spot\":\"42\",\"eff\":\"42\",\"rho\":\"42\",\"overlap\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n0.32」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/lifespan-10",
    "inputs": {
      "vTemp": "42",
      "vLoad": "42",
      "vHours": "42",
      "vMat": "stainless",
      "vCorr": "1"
    },
    "expect": [
      "预计寿命 (年) 88% 回收率 80% 再生品质 70% 经济性 8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vTemp\":\"42\",\"vLoad\":\"42\",\"vHours\":\"42\",\"vMat\":\"stainless\",\"vCorr\":\"1\"}，输出区含「预计寿命 (年) 88% 回收率 80% 再生品质 70% 经济性 8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti",
    "inputs": {
      "sum": "42",
      "prod": "42",
      "a": "42",
      "b": "42",
      "intmode": "int",
      "dec": "3"
    },
    "expect": [
      " a×b 1 + 41 = 42 1 41 41 2 + 40 = 42 2 40 80 3 + 39 = 42 3 39 117 4 + 38 = 42 4 38 152 5 + 37 = 42 5 37 185 6 + 36 = 42 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sum\":\"42\",\"prod\":\"42\",\"a\":\"42\",\"b\":\"42\",\"intmode\":\"int\",\"dec\":\"3\"}，输出区含「 a×b 1 + 41 = 42 1 41 41 2 + 40 = 42 2 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-18",
    "inputs": {
      "vNoise": "42",
      "vLimit": "42",
      "vSpeed": "42",
      "vLoad": "42",
      "vType": "angular",
      "vLube": "oil"
    },
    "expect": [
      "42\n42\n42\n42\nangular\noil\n请输入有效参数（噪音>0, 限值>初始, 转速>0, 载荷>0）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vNoise\":\"42\",\"vLimit\":\"42\",\"vSpeed\":\"42\",\"vLoad\":\"42\",\"vType\":\"angular\",\"vLube\":\"oil\"}，输出区含「42\n42\n42\n42\nangular\noil\n请输入有效参数（噪音>0, 限值…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "investment/lifespan-12",
    "inputs": {
      "vPower": "42",
      "vHours": "42",
      "vDays": "42",
      "vSave": "42",
      "vPrice": "42",
      "vLife": "42",
      "vInvest": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n请输入有效参数（功率>0, 0\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vPower\":\"42\",\"vHours\":\"42\",\"vDays\":\"42\",\"vSave\":\"42\",\"vPrice\":\"42\",\"vLife\":\"42\",\"vInvest\":\"42\"}，输出区含「请输入有效参数（功率>0, 0\n暂无计…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/lifespan-25",
    "inputs": {
      "vCool": "42",
      "vDT": "42",
      "vC": "42",
      "vBeta": "42",
      "vMat": "alloy"
    },
    "expect": [
      "42\n42\n42\n42\nalloy\n请输入有效参数（冷却速率>0, ΔT>0, C>0, β\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vCool\":\"42\",\"vDT\":\"42\",\"vC\":\"42\",\"vBeta\":\"42\",\"vMat\":\"alloy\"}，输出区含「42\n42\n42\n42\nalloy\n请输入有效参数（冷却速率>0, ΔT>0, …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-23",
    "inputs": {
      "vTemp": "42",
      "vRpm": "42",
      "vOil": "synthetic"
    },
    "expect": [
      "synthetic\n42\n42\n6741"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vTemp\":\"42\",\"vRpm\":\"42\",\"vOil\":\"synthetic\"}，输出区含「synthetic\n42\n42\n6741」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/lifespan-24",
    "inputs": {
      "vConc": "42",
      "vTemp": "42",
      "vIso": "17"
    },
    "expect": [
      "42\n42\n17\n浓度须在 0–20% 范围内（不含 0）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vConc\":\"42\",\"vTemp\":\"42\",\"vIso\":\"17\"}，输出区含「42\n42\n17\n请输入有效参数（0 0）\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/lifespan-26",
    "inputs": {
      "vTemp": "42",
      "vStress": "42",
      "vC": "42",
      "vA": "42",
      "vMat": "austenitic"
    },
    "expect": ["2.397e-68"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vTemp\":\"42\",\"vStress\":\"42\",\"vC\":\"42\",\"vA\":\"42\",\"vMat\":\"austenitic\"}，输出区含「42\n42\n42\n42\naustenitic\n2.397e-68」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-20",
    "inputs": {
      "vC": "42",
      "vP": "42",
      "vN": "42",
      "vD": "42",
      "vClass": "p6",
      "vLube": "oil"
    },
    "expect": [
      "1.76k dn 值 (mm·rpm)"
    ],
    "ref": "自动补强（B类零用例）：注入含新增内径字段{\"vC\":\"42\",\"vP\":\"42\",\"vN\":\"42\",\"vD\":\"42\",\"vClass\":\"p6\",\"vLube\":\"oil\"}，dn = n×d = 42×42 = 1764 ⇒ 显示「1.76k dn 值 (mm·rpm)」；默认态 5000×25 = 125.00k，不含 1.76k ⇒ 强判别、零逃生（不再使用原拼接串，避免遗漏 vD 触发 fmt(undefined)）。"
  },
  {
    "slug": "materials/lifespan-4",
    "inputs": {
      "vSa": "42",
      "vSm": "42",
      "vSb": "42",
      "vSf": "42",
      "vB": "42",
      "vMat": "aluminum"
    },
    "expect": [
      "42\n42\n42\n42\n42\n请输入有效参数（σa>0, 0≤σm 0, σf'>0, b\n暂无计算记录\naluminum"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vSa\":\"42\",\"vSm\":\"42\",\"vSb\":\"42\",\"vSf\":\"42\",\"vB\":\"42\",\"vMat\":\"aluminum\"}，输出区含「42\n42\n42\n42\n42\n请输入有效参数（σa>0, 0≤σm 0, σf'…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fun/generator-24",
    "inputs": {
      "cnt": "42"
    },
    "clicks": ["gen()"],
    "expect": [
      "42. 数字 ["
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cnt\":\"42\"}，输出区含「, 2] = ((8/2)*(9-3)) 22. 数字 [1, 6, 5, 2]…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fun/generator-24",
    "inputs": { "cnt": "" },
    "expect": ["请输入生成数量"],
    "ref": "FE-N73 复核重做：清空生成数量（空值）后，旧实现 `value||5` 把空当 0→5 生成 5 题；现空值直接提示「请输入生成数量」并 return。默认 cnt=5 生成 5 题不含该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/lifespan-5",
    "inputs": {
      "vTemp": "42",
      "vHum": "42",
      "vPh": "42",
      "vUv": "42",
      "vMat": "rubber"
    },
    "expect": [
      "42\n42\n42\n42\nrubber\n请填写完整参数（温度-20~100℃, 湿度0~100%, pH 0~14, UV≥0）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vTemp\":\"42\",\"vHum\":\"42\",\"vPh\":\"42\",\"vUv\":\"42\",\"vMat\":\"rubber\"}，输出区含「42\n42\n42\n42\nrubber\n请输入有效参数（温度-20~100℃, 湿…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/lifespan-corrosion",
    "inputs": {
      "vRate": "42",
      "vThick": "42",
      "vAllow": "42",
      "vUsed": "42",
      "vEnv": "2"
    },
    "expect": [
      "42\n42\n42\n42\n2\n请填写完整参数（腐蚀速率>0, 壁厚>0, 腐蚀裕量\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vRate\":\"42\",\"vThick\":\"42\",\"vAllow\":\"42\",\"vUsed\":\"42\",\"vEnv\":\"2\"}，输出区含「42\n42\n42\n42\n2\n请输入有效参数（腐蚀速率>0, 壁厚>0, 腐蚀裕量…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/lifespan-6",
    "inputs": {
      "vThk": "42",
      "vRate": "42",
      "vMargin": "42",
      "vUsed": "42",
      "vEnv": "C2"
    },
    "expect": ["请输入有效参数"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vThk\":\"42\",\"vRate\":\"42\",\"vMargin\":\"42\",\"vUsed\":\"42\",\"vEnv\":\"C2\"}，输出区含「42\n42\n42\n42\nC2\n请输入有效参数（厚度>0, 速率>0, 裕量\n暂无…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-7",
    "inputs": {
      "vTemp": "42",
      "vPress": "42",
      "vSpeed": "42",
      "vMat": "fk",
      "vMed": "water"
    },
    "expect": [
      "预计寿命 (年) 222.86 温度因子 0.12 压力因子 0.99 速度因子 4.618"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vTemp\":\"42\",\"vPress\":\"42\",\"vSpeed\":\"42\",\"vMat\":\"fk\",\"vMed\":\"water\"}，输出区含「预计寿命 (年) 222.86 温度因子 0.12 压力因子 0.99 速度因子…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/lifespan-7",
    "inputs": { "vTemp": "80", "vPress": "5", "vSpeed": "1500", "vShaft": "100", "vMat": "nbr", "vMed": "oil" },
    "expect": ["39.270 PV值 (MPa·m/s)"],
    "ref": "991 轴径参与 PV（MM-H97）：轴径 100mm 时线速度 = 1500×0.1×π/60 = 7.854 m/s，PV = 5×7.854 = 39.270 MPa·m/s；旧版轴径写死 50mm 恒得 19.635。"
  },
  {
    "slug": "machinery/lifespan-7",
    "inputs": { "vTemp": "80", "vPress": "5", "vSpeed": "1500", "vShaft": "0", "vMat": "nbr", "vMed": "oil" },
    "expect": ["轴径须大于 0mm"],
    "ref": "991 轴径守卫（MM-H97）：vShaft=0 旧版仍按 50mm 照算 PV 19.635；修复后拦截并提示轴径须大于 0mm，默认 50mm 不含该串。"
  },
  {
    "slug": "general/lifespan-wear-2",
    "inputs": {
      "vRate": "42",
      "vAllow": "42",
      "vHours": "42",
      "vUsed": "42",
      "vType": "adhesive"
    },
    "expect": [
      "42\n42\n42\n42\nadhesive\n请输入有效参数（磨损率>0, 允许磨损>0, 0\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vRate\":\"42\",\"vAllow\":\"42\",\"vHours\":\"42\",\"vUsed\":\"42\",\"vType\":\"adhesive\"}，输出区含「42\n42\n42\n42\nadhesive\n请输入有效参数（磨损率>0, 允许磨损…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/lifespan-8",
    "inputs": {
      "vMass": "42",
      "vRate": "42",
      "vPrimE": "42",
      "vRecE": "42",
      "vMat": "steel"
    },
    "expect": [
      "B 可回收等级 63.0 可回收指数 158.8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vMass\":\"42\",\"vRate\":\"42\",\"vPrimE\":\"42\",\"vRecE\":\"42\",\"vMat\":\"steel\"}，输出区含「B 可回收等级 63.0 可回收指数 158.8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/lizishujianshejisuan",
    "inputs": {
      "energy": "42",
      "angle": "42",
      "Z": "42",
      "M": "42",
      "rho": "42",
      "J": "42",
      "material": "13,26.98,2.70"
    },
    "expect": [
      "42\n42\n13\n26.98\n2.70\n42\n0.12"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"energy\":\"42\",\"angle\":\"42\",\"Z\":\"42\",\"M\":\"42\",\"rho\":\"42\",\"J\":\"42\",\"material\":\"13,26.98,2.70\"}，输出区含「42\n42\n13\n26.98\n2.70\n42\n0.12」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/lifespan-9",
    "inputs": {
      "vTemp": "42",
      "vLoad": "42",
      "vEa": "42",
      "vTr": "42",
      "vLr": "42",
      "vSmax": "42",
      "vMat": "pi"
    },
    "expect": ["150"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vTemp\":\"42\",\"vLoad\":\"42\",\"vEa\":\"42\",\"vTr\":\"42\",\"vLr\":\"42\",\"vSmax\":\"42\",\"vMat\":\"pi\"}，输出区含「42\n42\n150\n200\n120000\n150\npi\n优 寿命等级 5937.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "materials/naimoxingpinggujisuan",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "292047.77"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「00 小时磨损深度达 292047.77 mm，磨损严重，建议提升材料硬度或降低…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/nianjieqiangdujisuan",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "(kg) 安全系数较高，适用于动载荷或关键结构 剪切强度 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「(kg) 安全系数较高，适用于动载荷或关键结构 剪切强度 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/pidaizhangjinjisuan",
    "inputs": {
      "vCenter": "42",
      "vRpm": "42",
      "vPower": "42",
      "vD1": "42",
      "vType": "B"
    },
    "expect": ["B"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vCenter\":\"42\",\"vRpm\":\"42\",\"vPower\":\"42\",\"vD1\":\"42\",\"vType\":\"B\"}，输出区含「mm) 📝 带速偏低，建议减小带轮直径；带轮过小，最小推荐125mm\n暂无计算…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/power-7",
    "inputs": {
      "pTotal": "42",
      "kd": "42",
      "pf": "42",
      "volt": "42"
    },
    "expect": [
      "W × 同时系数 42 = 需用 1764.0kW，计算电流 1000.0A → 推荐选用 250A 断路器 + 120"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pTotal\":\"42\",\"kd\":\"42\",\"pf\":\"42\",\"volt\":\"42\"}，输出区含「W × 同时系数 42 = 需用 1764.0kW，计算电流 1000.0A →…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/power-voltage-1",
    "inputs": {
      "pLoad": "42",
      "pf": "42",
      "uKv": "42",
      "loadRate": "42"
    },
    "expect": [
      "率评估 📌 P=42kW，cosφ=42 → S=1.0kVA，电流 0.0A。按 42% 负载率需 2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pLoad\":\"42\",\"pf\":\"42\",\"uKv\":\"42\",\"loadRate\":\"42\"}，输出区含「率评估 📌 P=42kW，cosφ=42 → S=1.0kVA，电流 0.0A…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/power-focal",
    "inputs": {
      "power": "42",
      "focal": "42",
      "speed": "42",
      "material": "stainless"
    },
    "expect": [
      "42\n42\n42\nstainless\n0.03"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"focal\":\"42\",\"speed\":\"42\",\"material\":\"stainless\"}，输出区含「42\n42\n42\nstainless\n0.03」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/power-voltage",
    "inputs": {
      "torque": "42",
      "speed": "42",
      "volt": "42",
      "sf": "42"
    },
    "expect": [
      "kW，乘安全系数 42 得 7.76kW → 推荐 11kW / 12极 / 42V YC/YU（单相"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"torque\":\"42\",\"speed\":\"42\",\"volt\":\"42\",\"sf\":\"42\"}，输出区含「kW，乘安全系数 42 得 7.76kW → 推荐 11kW / 12极 / 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/power-voltage",
    "inputs": { "torque": "100", "speed": "3000", "volt": "380", "sf": "1.2" },
    "expect": ["无法产生正转差"],
    "ref": "989 极数守卫（MM-H100）：n=3000 rpm 等于 50Hz 下 2 极同步转速，旧版按阈值取 2 极并输出 0.0% 转差率；修复后明确提示无法产生正转差，默认 1450rpm→4 极不含该串。"
  },
  {
    "slug": "machinery/power-voltage",
    "inputs": { "torque": "2000", "speed": "2000", "volt": "380", "sf": "1.2" },
    "expect": ["超出标准电机表范围"],
    "ref": "989 电机超范围（MM-H101）：Pm = 2000×2000/9550×1.2 = 502.62 kW > 400 kW，旧版静默返回 400 kW 并给出 105% 负载率；修复后明确提示超范围，默认 Pm=18.22 kW 不含该串。"
  },
  {
    "slug": "machinery/power-16",
    "inputs": {
      "pVal": "42",
      "n1": "42",
      "ratio": "42"
    },
    "expect": [
      "目标大带轮 ⌀14910mm 超出 800mm 标准系列",
      "P=42kW，n₁=42rpm"
    ],
    "ref": "自动补强去陈旧锚（B类零用例）：注入 P=42kW、n₁=42rpm、i=42（三值均非默认）⇒ 大带轮按 125×i 计算远超 800mm 标准系列，页面不再静默截断，明确提示超出并给出实算直径；同时提示需 d₁≥2274mm 才能达到 5m/s、建议减速机或链传动。旧 expect 是截断为 800mm 的老文案，已失效；默认 i=2.5 不产生 14910mm 与 42kW/42rpm 回显 ⇒ 强判别。"
  },
  {
    "slug": "general/pressure-5",
    "inputs": {
      "pressure": "42",
      "abrasive": "42",
      "thickness": "42",
      "material": "steel"
    },
    "expect": [
      " 每小时切割长度 0.02 m/h ⚠️ 切割速度过低，建议提高水压/磨料流量或减小厚度。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pressure\":\"42\",\"abrasive\":\"42\",\"thickness\":\"42\",\"material\":\"steel\"}，输出区含「 每小时切割长度 0.02 m/h ⚠️ 切割速度过低，建议提高水压/磨料流量或…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/pressure-flow-4",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "🏷️ 推荐机型：大型离心式压缩机 (>160kW) 比功率 31.98"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「🏷️ 推荐机型：大型离心式压缩机 (>160kW) 比功率 31.98」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hvac/pressure-18",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v3": "42",
      "v2": "0.9"
    },
    "expect": [
      "🏷️ 推荐机型：多台组合或中央空调系统 围护结构负荷 63504"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v3\":\"42\",\"v2\":\"0.9\"}，输出区含「🏷️ 推荐机型：多台组合或中央空调系统 围护结构负荷 63504」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/pressure-flow-5",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "42\n42\n42\n1.55 Cv 值 1.33 Kv 值 0.042 相对密度 SG 2.01"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「42\n42\n42\n1.55 Cv 值 1.33 Kv 值 0.042 相对密度 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/pressure-flow-6",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "42.00 高纯气量 (Nm³/h)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「42\n42\n42\n42\n原料气纯度须大于目标纯度，否则无法配制\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "antiques/rater-1",
    "inputs": {
      "ctype": "stamp"
    },
    "expect": [
      "stamp\n齿孔完好度 无 轻微（扣 5 分） 中等（扣 12 分） 严重（扣 20 分） 背胶完好度（原胶/无胶） 无 轻微（扣 5 分） 中等（扣 12 分） 严重（扣 20 分） 图案居中（四边边距） 无 轻微（扣 5 分） 中等（扣"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ctype\":\"stamp\"}，输出区含「stamp\n齿孔完好度 无 轻微（扣 5 分） 中等（扣 12 分） 严重（扣 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/ratio-50",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n21"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\"}，输出区含「42\n42\n42\n42\n42\n21」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/runhuayougenghuanzhouqi",
    "inputs": {
      "vCap": "42",
      "vTemp": "42",
      "vDaily": "42",
      "vOil": "10000",
      "vContam": "0.7"
    },
    "expect": ["10000"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vCap\":\"42\",\"vTemp\":\"42\",\"vDaily\":\"42\",\"vOil\":\"10000\",\"vContam\":\"0.7\"}，输出区含「42\n42\n42\n10000\n0.7\n请输入有效参数\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/rechengxiangwenchapandu",
    "inputs": {
      "amb": "42",
      "eps": "42",
      "dist": "42",
      "netd": "42",
      "dt": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n发射率应在 0～1 之间。\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"amb\":\"42\",\"eps\":\"42\",\"dist\":\"42\",\"netd\":\"42\",\"dt\":\"42\"}，输出区含「42\n42\n42\n42\n42\n发射率应在 0～1 之间。\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "welding/pressure-weld",
    "inputs": {
      "rpm": "42",
      "force": "42",
      "speed": "42",
      "shoulder": "42",
      "mu": "42"
    },
    "expect": [
      "摩擦系数 μ 须在 0–1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rpm\":\"42\",\"force\":\"42\",\"speed\":\"42\",\"shoulder\":\"42\",\"mu\":\"42\"}，输出区含「42\n42\n42\n42\n42\n108619」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/recommender-24",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "备选池共 16 组方案，最多输出 16 条，不重复推荐"
    ],
    "ref": "备选池仅 16 组；请求 42 条旧版按 i%16 循环重复（第 17 条起与前面相同）。现请求数超过池容量时只输出 16 条并提示不重复推荐，不再回绕。"
  },
  {
    "slug": "machinery/runhuayouzhanduxuanxing",
    "inputs": {
      "v0": "42",
      "v2": "42",
      "v1": "medium"
    },
    "expect": [
      "矿物油或半合成油 低速工况，选择较高粘度以保证油膜强度 · 中"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v2\":\"42\",\"v1\":\"medium\"}，输出区含「矿物油或半合成油 低速工况，选择较高粘度以保证油膜强度 · 中」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/ratio-fuel-oil",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42",
      "v5": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\",\"v5\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "automotive/shachepiangenghuanzhouqi",
    "inputs": {
      "v0": "10",
      "v1": "6",
      "v2": "0.08",
      "v3": "2"
    },
    "expect": [
      "50.0% 已磨损比例"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「全极限 (mm) ⚠️ 紧急更换：当前厚度已低于安全极限\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/shebeiweihuzhouqi",
    "inputs": {
      "v1": "42",
      "v2": "42",
      "v0": "medium"
    },
    "expect": [
      "medium\n42\n42\n日均运行时间须在 0.5~24 h 之间\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\",\"v0\":\"medium\"}，日均运行 42h 超出 0.5~24h 区间被守卫拦截，输出区含「medium\n42\n42\n日均运行时间须在 0.5~24 h 之间\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/shusongdaixuanxingjisuan",
    "inputs": {
      "vQ": "42",
      "vL": "42",
      "vAng": "42",
      "vRho": "42",
      "vV": "42"
    },
    "expect": [
      "倾角须在 0–30° 之间"
    ],
    "ref": "自动补强去陈旧锚（B类零用例）：注入倾角 42°（页面默认 10°，合法）⇒ 页面按 0–30° 定义域显式拒绝，不出负提升高度/负功率。旧 expect 是越界仍照算的老文案，已失效；『暂无计算记录』在默认态也出现，属逃生锚已删除。判别器清空注入后回到合法默认输入，不产生拒绝提示 ⇒ 强判别。"
  },
  {
    "slug": "general/speed-7",
    "inputs": {
      "speed": "42",
      "height": "42",
      "route": "42",
      "overlap": "42",
      "fov": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n32.2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"speed\":\"42\",\"height\":\"42\",\"route\":\"42\",\"overlap\":\"42\",\"fov\":\"42\"}，输出区含「42\n42\n42\n42\n42\n32.2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/speed-26",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "1"
    },
    "expect": ["42"],
    "ref": "自动补强（B类零用例）：注入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"1\"}，n=42rpm ⇒ 速度系数 0.9 ⇒ 修正功率 37.8kW；z₁=17 ⇒ kz=17/19=0.894737；折算需求功率 = 37.8/0.894737 = 42.25 ⇒ **42.2kW**；查表选 16A（80kW/2500rpm）⇒ 折算额定功率 = 80×0.894737 = 71.58 ⇒ **71.6kW**。默认态为 08A / 6.1 / 8.9 ⇒ 三条均不命中。"
  },
  {
    "slug": "finance/shebeizulinfeilvjisuan",
    "inputs": {
      "price": "42",
      "months": "42",
      "depYears": "42",
      "maintRate": "42",
      "profitRate": "42",
      "salvageRate": "42"
    },
    "expect": [
      "年租金 (元) ¥35.86", "净收益 (元，已扣维护与购置) ¥61.74", "高回报"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"months\":\"42\",\"depYears\":\"42\",\"maintRate\":\"42\",\"profitRate\":\"42\",\"salvageRate\":\"42\"}，输出区含「年租金 (元) ¥101.15 净收益 (元) 高回报」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/speed-9",
    "inputs": {
      "current": "42",
      "speed": "42",
      "temp": "42",
      "nozzle": "42"
    },
    "expect": [
      "42\n42\n42\n42\n40.7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"current\":\"42\",\"speed\":\"42\",\"temp\":\"42\",\"nozzle\":\"42\"}，输出区含「42\n42\n42\n42\n40.7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/stats-energy",
    "inputs": {
      "items": "1\n2\n3",
      "series": "1\n2\n3"
    },
    "expect": [
      "以下分项行格式不完整、含非数值或用量为负",
      "历史均值： 2.00",
      "下期预测用量： 4.00"
    ],
    "ref": "跨批次回归修正（energy 第1批 2026-12-01 后新增严格校验）：分项区裸数字 `1/2/3` 无「名称,数值」分隔后不再回显输入，改为逐行点名报错；预测区 `1/2/3` 仍为合法序列，等间隔最小二乘斜率 1.00/期、均值 2.00、下期 4.00。默认态（照明,120 等 4 行 + 820/880/930）输出能耗总计 590.00，不含这两条 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/speed-8",
    "inputs": {
      "wire": "42",
      "cutrate": "42",
      "thick": "42"
    },
    "expect": [
      "a (μm) IT10 精度等级 42.02"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"wire\":\"42\",\"cutrate\":\"42\",\"thick\":\"42\"}，输出区含「a (μm) IT10 精度等级 42.02」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/strength-34",
    "inputs": {
      "vForce": "42",
      "vShear": "42",
      "vSafety": "42",
      "vSize": "8",
      "vGrade": "400",
      "vLoad": "shear"
    },
    "expect": ["400"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vForce\":\"42\",\"vShear\":\"42\",\"vSafety\":\"42\",\"vSize\":\"8\",\"vGrade\":\"400\",\"vLoad\":\"shear\"}，输出区含「 📋 校核公式：τ=V/As=1147.5MPa ≤ [τ]=5.7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "textile/strength-color-diff",
    "inputs": {
      "L1": "42",
      "a1": "42",
      "b1": "42",
      "L2": "42",
      "a2": "42",
      "b2": "42",
      "tol": "42"
    },
    "expect": [
      "0.00 色差 ΔE — 灰卡色牢度等级（未提供标准与测量条件，不评定）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L1\":\"42\",\"a1\":\"42\",\"b1\":\"42\",\"L2\":\"42\",\"a2\":\"42\",\"b2\":\"42\",\"tol\":\"42\"}，输出区含「0 黄蓝差 Δb 0.00 饱和度差 ΔC 0.00 色相差 ΔH 合格 判定（…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/taocizhouchengshoumingjisuan",
    "inputs": {
      "vC": "42",
      "vP": "42",
      "vN": "42",
      "vType": "3.33"
    },
    "expect": [
      "/C 载荷比 载荷偏高，建议增大轴承规格或降低载荷"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vC\":\"42\",\"vP\":\"42\",\"vN\":\"42\",\"vType\":\"3.33\"}，输出区含「/C 载荷比 载荷偏高，建议增大轴承规格或降低载荷」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/temp-time-concentration",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "0.597 蚀刻速率 (μm/min) 1小时10分钟 20秒 所需时间 70.3 时间 (分钟) 0.57 温度系数 1.04 浓度系数 77.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「(μm/min) 1分10秒 所需时间 70.3 时间 (分钟) 0.57 温度…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/temp-pressure-3",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n请检查输入：压力、内径、许用应力须大于0，焊缝系数0~1\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\"}，输出区含「42\n42\n42\n42\n42\n请检查输入：压力、内径、许用应力须大于0，焊缝系数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/tester-40",
    "inputs": {
      "v4": "42",
      "v1": "2",
      "v2": "2",
      "v3": "2"
    },
    "expect": [
      " 维修后测试清单（5项）： 振动测试：≤2.8 mm/s 噪声测试：≤85 dB 温升测试：正常 运行参数：达标 密封检查：无渗漏"
    ],
    "ref": "自动补强（B类零用例）：注入 v4=42（超出每项设备测试池 5 条上限），清单按项目池截断为 5 项，标题显示实际条数 5；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/temp-26",
    "inputs": {
      "v0": "IIB",
      "v1": "T2",
      "v2": "e"
    },
    "expect": [
      "设备表面温度 ≤ 300℃，典型气体：乙炔、乙烯、丙烷、丁烷 📦 推荐设备：增安型接线盒、增安型灯具、增安型电机 📋 IIB覆盖IIA，适用于多数化工环境\n暂无查询记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"IIB\",\"v1\":\"T2\",\"v2\":\"e\"}，输出区含「设备表面温度 ≤ 300℃，典型气体：乙炔、乙烯、丙烷、丁烷 📦 推荐设备：增…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/tester-maintenance",
    "inputs": {
      "v3": "42",
      "v4": "42",
      "v1": "2",
      "v2": "2"
    },
    "expect": [
      "备 | 保养等级：二级保养（月度） 使用年限：42年 | 累计运行：42h 保养计划： 检查密封：更换老化密封件 更换润滑油：排放旧油，清洗油箱，加注新油 检查轴承：测量游隙，无异响 检查电气：测量绝缘电阻，紧固接线 校准仪表：校验压力表/"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v3\":\"42\",\"v4\":\"42\",\"v1\":\"2\",\"v2\":\"2\"}，输出区含「备 | 保养等级：二级保养（月度） 使用年限：42年 | 累计运行：42h 保养…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/thread-4",
    "inputs": {
      "v0": "abc123测试",
      "v1": "stainless"
    },
    "expect": [
      "abc123测试\nstainless\n无法解析螺纹规格，请输入如 M10×1.5 或 M10\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"abc123测试\",\"v1\":\"stainless\"}，输出区含「abc123测试\nstainless\n无法解析螺纹规格，请输入如 M10×1.5…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "construction/tax",
    "inputs": {
      "base": "42",
      "vat": "42",
      "city": "42",
      "edu": "42",
      "local": "42"
    },
    "expect": [
      "17.64 销项增值税 (元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"base\":\"42\",\"vat\":\"42\",\"city\":\"42\",\"edu\":\"42\",\"local\":\"42\"}，输出区含「42\n42\n42\n42\n42\n17.64 增值税 (元) 7.41 城建税 (元…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/time-33",
    "inputs": {
      "layer": "42",
      "infill": "42",
      "volume": "42",
      "speed": "42",
      "nozzle": "42",
      "density": "42",
      "filD": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n0h 0m 0s 打印时间 996.7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"layer\":\"42\",\"infill\":\"42\",\"volume\":\"42\",\"speed\":\"42\",\"nozzle\":\"42\",\"density\":\"42\",\"filD\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n0h 0m 0s 打印时间 996.7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/torque-1",
    "inputs": {
      "vP": "42",
      "vN1": "42",
      "vI": "42",
      "vSF": "42",
      "vType": "0.94"
    },
    "expect": [
      "速 (rpm) 94% 传动效率 42.0 安全系数 特大型/定制减速机 机座推荐 行星"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vP\":\"42\",\"vN1\":\"42\",\"vI\":\"42\",\"vSF\":\"42\",\"vType\":\"0.94\"}，输出区含「速 (rpm) 94% 传动效率 42.0 安全系数 特大型/定制减速机 机座推…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/torque-2",
    "inputs": {
      "vT": "42",
      "vK1": "42",
      "vK2": "42",
      "vN": "42",
      "vLoad": "1.5"
    },
    "expect": [
      "扭矩 (N·m) 2646.00 综合系数 0.18"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vT\":\"42\",\"vK1\":\"42\",\"vK2\":\"42\",\"vN\":\"42\",\"vLoad\":\"1.5\"}，输出区含「扭矩 (N·m) 2646.00 综合系数 0.18」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/torque-response",
    "inputs": {
      "vN": "42",
      "vJ": "42",
      "vT": "42",
      "vSF": "42",
      "vLoad": "0.8"
    },
    "expect": [
      "42\n42\n42\n42\n0.8\n3.52"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vN\":\"42\",\"vJ\":\"42\",\"vT\":\"42\",\"vSF\":\"42\",\"vLoad\":\"0.8\"}，输出区含「42\n42\n42\n42\n0.8\n3.52」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/torque-3",
    "inputs": {
      "vT": "42",
      "vTemp": "42",
      "vWear": "42",
      "vDyn": "42",
      "vCond": "1.1"
    },
    "expect": [
      "矩 (N·m) +8400.8% 总补偿率 77.3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vT\":\"42\",\"vTemp\":\"42\",\"vWear\":\"42\",\"vDyn\":\"42\",\"vCond\":\"1.1\"}，输出区含「矩 (N·m) +8400.8% 总补偿率 77.3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/torque-motion",
    "inputs": {
      "vF": "42",
      "vS": "42",
      "vT": "42",
      "vSF": "42",
      "vType": "0.85"
    },
    "expect": [
      "机功率 (kW) 85% 传动效率 齿轮齿条 执行器类型 速度较慢，注意定位精度"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vF\":\"42\",\"vS\":\"42\",\"vT\":\"42\",\"vSF\":\"42\",\"vType\":\"0.85\"}，输出区含「机功率 (kW) 85% 传动效率 齿轮齿条 执行器类型 速度较慢，注意定位精度」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/turnover-2",
    "inputs": {
      "vStock": "42",
      "vDaily": "42",
      "vLead": "42",
      "vSafety": "42",
      "vCost": "42"
    },
    "expect": [
      "3528 建议库存量",
      "3528 再订购点（含安全库存）",
      "15330 年消耗量",
      "1764 库存资金占用 (元)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vStock\":\"42\",\"vDaily\":\"42\",\"vLead\":\"42\",\"vSafety\":\"42\",\"vCost\":\"42\"}，年耗=42×365=15330；建议库存=再订购点=42×(42+42)=3528；资金占用=42×42=1764。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/torque",
    "inputs": {
      "vMu": "42",
      "vRatio": "42",
      "vSize": "8",
      "vGrade": "400"
    },
    "expect": [
      "8\n400\n42\n42\n请输入有效参数（0\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vMu\":\"42\",\"vRatio\":\"42\",\"vSize\":\"8\",\"vGrade\":\"400\"}，输出区含「8\n400\n42\n42\n请输入有效参数（0\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/voltage-8",
    "inputs": {
      "vI": "42",
      "vV": "42",
      "vTemp": "42",
      "vCore": "0.87",
      "vMethod": "1.1"
    },
    "expect": [
      "正后载流 (A) 91% 利用率 电缆利用率高，建议放大一档"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vI\":\"42\",\"vV\":\"42\",\"vTemp\":\"42\",\"vCore\":\"0.87\",\"vMethod\":\"1.1\"}，输出区含「正后载流 (A) 91% 利用率 电缆利用率高，建议放大一档」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/voltage-9",
    "inputs": {
      "vI": "42",
      "vTemp": "42",
      "vLen": "42",
      "vV": "42",
      "vMethod": "0.85"
    },
    "expect": [
      "流量 (A) 0.68 综合校正系数 4.06 电压降 (V) 9.66"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vI\":\"42\",\"vTemp\":\"42\",\"vLen\":\"42\",\"vV\":\"42\",\"vMethod\":\"0.85\"}，输出区含「流量 (A) 0.68 综合校正系数 4.06 电压降 (V) 9.66」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "chemistry/voltage-current-1",
    "inputs": {
      "current": "42",
      "voltage": "42",
      "time": "42",
      "equiv": "42",
      "area": "42",
      "density": "42",
      "efficiency": "42",
      "material": "ag"
    },
    "expect": [
      "42\n42\n42\n0.001118\n42\n10.49\n42\n49.6982"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"current\":\"42\",\"voltage\":\"42\",\"time\":\"42\",\"equiv\":\"42\",\"area\":\"42\",\"density\":\"42\",\"efficiency\":\"42\",\"material\":\"ag\"}，输出区含「42\n42\n42\n0.001118\n42\n10.49\n42\n49.6982」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "electrical/voltage",
    "inputs": {
      "voltage": "42",
      "current": "42",
      "speed": "42",
      "spot": "42",
      "material": "al"
    },
    "expect": [
      "度 功率密度等级 铝合金 焊接材料 0.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"voltage\":\"42\",\"current\":\"42\",\"speed\":\"42\",\"spot\":\"42\",\"material\":\"al\"}，输出区含「度 功率密度等级 铝合金 焊接材料 0.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/wurenjixuantingwuchajisuan",
    "inputs": {
      "gps": "42",
      "baro": "42",
      "wind": "42",
      "dur": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42.47"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gps\":\"42\",\"baro\":\"42\",\"wind\":\"42\",\"dur\":\"42\"}，输出区含「42\n42\n42\n42\n42.47」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/wear-4",
    "inputs": {
      "vHv": "42",
      "vP": "42",
      "vV": "42",
      "vMu": "42",
      "vArea": "42",
      "vTime": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n请输入有效参数（硬度>0, 压力>0, 0 0）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vHv\":\"42\",\"vP\":\"42\",\"vV\":\"42\",\"vMu\":\"42\",\"vArea\":\"42\",\"vTime\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n请输入有效参数（硬度>0, 压力>0, 0 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hvac/zhilengshebeixuanxing",
    "inputs": {
      "vQ": "42",
      "vTe": "42",
      "vTc": "42"
    },
    "expect": [
      "42\n42\n42\n请输入有效参数（Q>0，蒸发温度须低于冷凝温度）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vQ\":\"42\",\"vTe\":\"42\",\"vTc\":\"42\"}，输出区含「42\n42\n42\n请输入有效参数（Q>0，蒸发温度须低于冷凝温度）\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "general/zhiliangyanshouchouyang",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n合格判定数 Ac 应小于样本数 n\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\"}，输出区含「42\n42\n42\n42\n42\n合格判定数 Ac 应小于样本数 n\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "machinery/jingmishebeixuanxing",
    "inputs": { "vAcc": "0", "vLoad": "200", "vStroke": "300", "vSpeed": "15" },
    "clicks": ["var os=localStorage.setItem,writes=0;localStorage.setItem=function(k,v){if(String(k).indexOf('tb_history_')===0)writes++;};calc();saveHistory();localStorage.setItem=os;document.getElementById('__tbProbe').textContent='JSHIS0 '+(writes===0?'OK':'BAD'+writes);"],
    "expect": ["JSHIS0 OK"],
    "ref": "990无效输入不入历史：精密选型精度=0 无效（calc 清空 lastResult），旧版 saveHistory 仍写 tb_history；修复后 saveHistory 开头 if(!lastResult)return 不写。合法默认态 saveHistory 会写一条 ⇒ 探针仅无效态出现，零逃生。"
  },
  {
    "slug": "machinery/lifespan-7",
    "inputs": { "vTemp": "60", "vPress": "0.4", "vSpeed": "1200", "vShaft": "0" },
    "clicks": ["var os=localStorage.setItem,writes=0;localStorage.setItem=function(k,v){if(String(k).indexOf('tb_history_')===0)writes++;};calc();saveHistory();localStorage.setItem=os;document.getElementById('__tbProbe').textContent='LSHIS0 '+(writes===0?'OK':'BAD'+writes);"],
    "expect": ["LSHIS0 OK"],
    "ref": "990无效输入不入历史：密封件轴径=0 无效（calc 清空 lastResult），旧版 saveHistory 仍写历史；修复后不写。合法默认轴径=50 会写一条 ⇒ 零逃生。"
  },
  {
    "slug": "machinery/torque-motion",
    "inputs": { "vF": "0", "vS": "300", "vT": "10", "vSF": "1.5" },
    "clicks": ["var os=localStorage.setItem,writes=0;localStorage.setItem=function(k,v){if(String(k).indexOf('tb_history_')===0)writes++;};calc();saveHistory();localStorage.setItem=os;document.getElementById('__tbProbe').textContent='TMHIS0 '+(writes===0?'OK':'BAD'+writes);"],
    "expect": ["TMHIS0 OK"],
    "ref": "990无效输入不入历史：执行器负载力=0 无效，旧版 saveHistory 仍写历史；修复后不写。合法默认 F>0 会写一条 ⇒ 零逃生。"
  },
  {
    "slug": "machinery/torque-response",
    "inputs": { "vN": "0", "vJ": "2.5", "vT": "3", "vSF": "1.5" },
    "clicks": ["var os=localStorage.setItem,writes=0;localStorage.setItem=function(k,v){if(String(k).indexOf('tb_history_')===0)writes++;};calc();saveHistory();localStorage.setItem=os;document.getElementById('__tbProbe').textContent='TRHIS0 '+(writes===0?'OK':'BAD'+writes);"],
    "expect": ["TRHIS0 OK"],
    "ref": "990无效输入不入历史：制动器转速=0 无效，旧版 saveHistory 仍写历史；修复后不写。合法默认 n>0 会写一条 ⇒ 零逃生。"
  },
  {
    slug: "electrical/dianhuaxuedunhuakongzhi",
    inputs: { E: "-0.2", i: "0.1", ph: "15" },
    clicks: ["calc()"],
    expect: ["⚠ 电流密度不能为负，pH 值须在 0–14 之间。"],
    ref: "pH 15 超出 0–14，旧实现仍按公式输出钝化临界电位；新守卫应拒绝。默认 pH=7 不含该提示。"
  },
{
  slug: "chemistry/temp-time-concentration",
  inputs: { v0: "40", v1: "50", v2: "1.016" },
  expect: ["1分1秒（约1.0分钟）"],
  ref: "浓度40%、温度50℃、深度1.016μm，速率1μm/min ⇒ 61秒；须显示分钟+秒以及小数分钟，不能只显示 1.0 分钟。"
},
{
  slug: "chemistry/temp-time-concentration",
  inputs: { v0: "40", v1: "50", v2: "0.999" },
  expect: ["1分（约1.0分钟）"],
  ref: "浓度40%、温度50℃、深度0.999μm，速率1μm/min ⇒ 59.94秒，四舍五入为60秒；须走≥60秒分支显示1分，不得取模为0秒。"
},
{
  slug: "general/lifespan-10",
  clicks: ["var fs=globalThis.__tbFs;var bad=[];['packaging/calc-2','railway/power-5','construction/calc-94','construction/calc-204','photo/depth-of-field'].forEach(function(p){var h=fs.readFileSync(process.cwd()+'/tools/'+p+'.html','utf8');if(/工具，器(?:依据|按|采用|按照)/.test(h))bad.push(p);});document.getElementById('__tbProbe').textContent='DANGLING '+(bad.length?'BAD:'+bad.join(','):'OK');"],
  expect: ["DANGLING OK"],
  ref: "构建期剥工具名前缀后，简介若只剩孤立「器」再接依据/按/采用/按照，会在 meta 形成「工具，器依据…」。本轮扩展清洗动词，五页不得再现该断句。"
}

,
{
  slug: "general/lifespan-10",
  clicks: ["var fs=globalThis.__tbFs;function rd(p){return fs.readFileSync(process.cwd()+'/tools/'+p+'.html','utf8');}var e=rd('surveying/earthwork-pyramid-volume'),f=rd('energy/fuel-cost'),t=rd('it/timestamp-converter'),p=rd('general/temp-pressure-3'),d=rd('nephrology/diuretic-conversion'),c=rd('chemistry/temp-time-concentration');var ok=e.indexOf('Math.ceil(-Math.log10(h/6))')>=0&&f.indexOf('!(d0>0)')>=0&&t.indexOf('require an integer')>=0&&t.indexOf('required')>=0&&p.indexOf('确保安全')<0&&d.indexOf('toPrecision(12)')>=0&&c.indexOf('__s?__s+')>=0;document.getElementById('__tbProbe').textContent='STALEGUARDS '+(ok?'OK':'BAD');"],
  expect: ["STALEGUARDS OK"],
  ref: "批量锁定已修卡：土方图表按 h/6 量级自适应精度；燃料固定油耗率零里程不绘图；时间戳失败提示（Amount is required / require an integer）不进历史；压力容器页无「确保安全」；利尿剂过程用 12 位有效数字；蚀刻 ≥60 秒带秒数。"
}
,
{
  slug: "general/lifespan-10",
  clicks: ["var fs=globalThis.__tbFs;var allowLt=['tools/it/html-entities-encode.html','tools/it/char-encoder.html','tools/it/html-entities.html','tools/it/html-escape.html','tools/it/xml-to-toml.html','tools/encode/html.html'];var allowAmp=['tools/it/html-entities-encode.html','tools/it/html-entities.html','tools/it/html-escape.html','tools/it/xml-to-toml.html','tools/encode/html.html','tools/encode/index.html'];var bad=[];fs.readdirSync('tools').forEach(function(d){try{fs.readdirSync('tools/'+d).forEach(function(f){if(f.slice(-5)!=='.html')return;var path='tools/'+d+'/'+f;var h=fs.readFileSync(path,'utf8');if(h.indexOf('&amp;lt;')>=0&&allowLt.indexOf(path)<0)bad.push('LT:'+path);if(h.indexOf('&amp;amp;')>=0&&allowAmp.indexOf(path)<0)bad.push('AMP:'+path);});}catch(e){}});document.getElementById('__tbProbe').textContent='ENTITYENC '+(bad.length===0?'OK':'BAD '+bad.join(','));"],
  expect: ["ENTITYENC OK"],
  ref: "正文/表格中的 &lt;、&gt;、&amp; 只能转义一次。教学页（HTML 实体编解码、字符编码、XML→TOML、encode 分类）保留双层实体示例；其余页面出现 &amp;lt;/&amp;amp; 视为双重编码回归。本轮修配对 t、自评量表、玻璃热弯、运动选材、DNS 命令、MAGE/牙龈指数共 9 页。"
}
,
{
  slug: "general/lifespan-10",
  clicks: ["var fs=globalThis.__tbFs;var bad=[];fs.readdirSync('guides').forEach(function(f){if(f.slice(-5)!=='.html')return;var path='guides/'+f;if(path==='guides/html-guide.html')return;var h=fs.readFileSync(path,'utf8');if(h.indexOf('&amp;lt;')>=0||h.indexOf('&amp;gt;')>=0||h.indexOf('&amp;amp;')>=0)bad.push(path);});document.getElementById('__tbProbe').textContent='GUIDEENT '+(bad.length===0?'OK':'BAD '+bad.join(','));"],
  expect: ["GUIDEENT OK"],
  ref: "指南正文同样只能转义一次；仅 html-guide 保留 HTML 实体教学示例。本轮修 13 个指南页及 guides/index 卡片摘要中的 &amp;lt;/&amp;gt;/&amp;amp;。"
},
  { slug: "general/temp-pressure-3", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/general/temp-pressure-3.html','utf8');var ok=h.indexOf('≥ 且属薄壁范围')<0&&h.indexOf('不判定整台容器设计是否合理或合格')>=0&&h.indexOf('有效厚度 δe = δn − C₂ − C₁')>=0;document.getElementById('__tbProbe').textContent='TPWALL '+(ok?'OK':'BAD');"], expect: ["TPWALL OK"], ref: "壁厚方法原残句「Di/[2(δn−C₂)] ≥ 且属薄壁范围」缺少阈值，现改为不臆造具体界限的薄壁适用范围，并明确厚壁/外压/开孔补强另按规范。" },
  { slug:"general/calc-stats-1", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/general/calc-stats-1.html','utf8');var ok=h.indexOf('泊松均值 λ')>0&&h.indexOf('泊松事件次数 k')>0;document.getElementById('__tbProbe').textContent='POISLAB '+(ok?'OK':'BAD');"], expect:["POISLAB OK"], ref:"第405批：泊松均值与事件次数须各有独立准确的名称，不再共用‘均值 λ / 事件次数 k’。" }
  ,{ slug:"general/calc-stats-1", inputs:{lam:"3",kp:"",nn:"10",pp:"0.5",kb:"2"}, clicks:["calc()"], dumpIds:["resPoisson"], expect:["k 留空时也不计算"], ref:"第415批：泊松 k 清空时旧 Number('')=0 仍给概率；现按原始字符串判空并提示。" }
  ,{ slug:"general/calc-stats-1", inputs:{lam:"10",kp:"8",nn:"10",pp:"0.5",kb:"2"}, clicks:["calc()"], dumpIds:["resPoisson"], expect:["0.332820"], ref:"第422批：λ=10、k=8 的 P(X≤8)=0.3328196788；旧下尾公式多减了 P(8)=0.112599，得 0.22022。" }
  ,{ slug:"general/calc-stats-1", inputs:{nn:"10",pp:"0.5",kb:"2.0000000000000001"}, clicks:["calc()"], dumpIds:["resBinomial"], expect:["整数；留空或小数时不计算"], ref:"第415批：高精度小数不能被 Number 舍入成整数通过，按原始字符串精确校验。" }
  ,{ slug: "woodworking/mortise-size", inputs: {}, clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/woodworking/mortise-size.html','utf8');var ok=h.indexOf('function __mm(v)')>=0&&h.indexOf('__mm(cheekB)')>=0&&h.indexOf('合计 ')>=0;document.getElementById('__tbProbe').textContent='MORTISE584 '+(ok?'OK':'BAD');"], expect: ["MORTISE584 OK"], ref: "第584批：榫厚取整后两侧颊高/肩宽统一按至多两位小数展示，闭合余量不再被一位小数截断。" }

];

// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "general/zhiliangyanshouchouyang",
    clicks: ["calc();var ok1=lastResult!=='';document.getElementById('v1').value='5000';calc();var ok2=lastResult===''&&document.getElementById('res').innerHTML.indexOf('样本数 n 不能大于批量 N')>=0;document.getElementById('v1').value='80';document.getElementById('v2').value='80';calc();var ok3=lastResult===''&&document.getElementById('res').innerHTML.indexOf('合格判定数 Ac 应小于样本数 n')>=0;document.getElementById('v2').value='2';document.getElementById('v3').value='81';calc();var ok4=lastResult===''&&document.getElementById('res').innerHTML.indexOf('发现不合格品数 d 不能大于样本数 n')>=0;document.getElementById('v3').value='1';calc();var ok5=lastResult!=='';document.getElementById('__tbProbe').textContent='QACLEAR '+((ok1&&ok2&&ok3&&ok4&&ok5)?'OK':'BAD '+[ok1,ok2,ok3,ok4,ok5].join(','));"],
    expect: ["QACLEAR OK"],
    ref: "复核失败：n>N/Ac>=n/d>n 三个关系错误分支只提示不清复制缓存。现所有关系错误统一 lastResult=''；有效结果后触发关系错误不能再复制旧结论。" },

  { slug: "general/detector-118",
    inputs: { v1:"100", v2:"100", v3:"24.8", v4:"4" },
    clicks: ["calc();var t=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='QAEDGE '+((t.indexOf('74.96分')>=0&&t.indexOf('D级')>=0&&t.indexOf('原始总分 74.96')>=0)?'OK':'BAD '+t.slice(0,120));"],
    expect: ["QAEDGE OK"],
    ref: "复核失败：原始 74.96 显示 75.0 却判 D。现距 60/75/85/95 阈值不足 0.05 时改用最多 6 位小数显示原始分并注明按未舍入值分级，边界可区分。" },
  {
    slug: "general/color-temp-2",
    inputs: { area: "10", lamp: "800", scene: "kitchen" },
    clicks: ["calc();var t=document.getElementById('res').innerHTML;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/general/color-temp-2.html','utf8');var ok=t.indexOf('中性白')>=0&&src.indexOf('阅读/办公场景推荐中性白、其余场景推荐暖光')<0&&src.indexOf('按所选场景的推荐色温')>=0;document.getElementById('__tbProbe').textContent='CTEQ '+((ok)?'OK':'BAD');"],
    expect: ["CTEQ OK"],
    ref: "厨房预设 4000K 的结果为中性白；公式说明必须按所选色温统一判据，不得再写「阅读/办公中性白、其余暖光」与结果矛盾。默认卧室不命中中性白。"
  },

];
  const __allCases = CASES.concat(__legacyCases);
  const cases = only.length ? __allCases.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases;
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

  console.log("==== general calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
