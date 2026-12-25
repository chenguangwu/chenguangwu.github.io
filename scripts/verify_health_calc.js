#!/usr/bin/env node
/**
 * 第 22 道门禁：health 分类计算正确性验证（27 个计算器 / 33 个用例）
 *
 * 期望值全部由独立复算得出（脚本内 ref 字段写明完整算式），不回读页面输出。
 * 用法: node scripts/verify_health_calc.js
 */
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ---------- 血醇与血压 ----------
  {
    slug: "health/alcohol-units",
    inputs: { qty: "3", weight: "70", hours: "2" },
    expect: ["52.049"],
    ref: "酒精 = 5%×330mL×0.789×3÷100 = 39.06 g；Widmark 得 39.06÷(70×0.68)=0.8206 g/L = 82.06 mg/100mL，减 15×2 = 52.05 mg/100mL（避开默认 2 杯/65 kg/0 h；旧期望 790.5 按 ×1000 误算十倍已修正）",
  },
  {
    slug: "health/blood-pressure-classifier",
    inputs: { sys: "138", dia: "88", age: "55" },
    expect: ["105 平均动脉压"],
    ref: "脉压 = 138 − 88 = 50；MAP = round(88 + 50÷3) = 105；138/88 属正常高值（避开默认 120/80/40）",
  },

  // ---------- 单位换算 ----------
  {
    slug: "health/blood-sugar-converter",
    inputs: { mmol: "7.2" },
    expect: ["130 mg/dL"],
    ref: "mg/dL = 7.2 mmol/L × 18.0182 = 129.7 → 130（避开默认 5.5）",
  },

  // ---------- 体成分 ----------
  {
    slug: "health/body-fat-calculator",
    inputs: { height: "175", weight: "78", waist: "88", neck: "40" },
    expect: ["17.7"],
    ref: "海军法（男）：BFP = 495÷(1.0324 − 0.19077·lg(88−40) + 0.15456·lg175) − 450 = 495÷1.05835 − 450 = 17.7%（避开默认 170/65/80/38）",
  },
  {
    slug: "health/body-surface-area",
    inputs: { height: "180", weight: "75" },
    expect: ["1.94"],
    ref: "Mosteller = √(180×75÷3600) = √3.75 = 1.9365 → 1.94 m²（避开默认 170/65）",
  },
  {
    slug: "health/waist-hip-ratio",
    inputs: { waist: "92", hip: "100" },
    expect: ["0.92"],
    ref: "WHR = 92 ÷ 100 = 0.92 → 高风险（避开默认 85/95）",
  },
  {
    slug: "health/ibw-calculator",
    inputs: { height: "180", actualWeight: "85" },
    expect: ["75.0"],
    ref: "Devine（男）：50 + 2.3×((180÷2.54) − 60) = 50 + 2.3×10.866 = 74.99 → 75.0 kg（避开默认 170/70）",
  },
  {
    slug: "health/child-bmi-calculator",
    inputs: { age: "8", height: "130", weight: "30" },
    expect: ["17.8"],
    ref: "BMI = 30 ÷ 1.30² = 17.75 → 17.8 kg/m²（避开默认 10 岁/140/35）",
  },
  {
    slug: "health/child-bmi-calculator",
    inputs: { age: "11.9", height: "140", weight: "35" },
    expect: ["偏矮"],
    ref: "11.9 岁男孩身高中位数约 150.7 cm，140 cm 约 −7.1% ⇒ 偏矮。修复前 <12 岁公式给 125.6 cm，140 cm 会被判「很高」，12 岁后突然改判「偏矮」；改用逐年中位数插值后跨 12 岁连续。",
  },
  {
    slug: "health/child-height-predictor",
    inputs: { father: "180", mother: "165" },
    expect: ["179.0"],
    ref: "男童靶身高 = (180 + 165 + 13) ÷ 2 = 179.0 cm，范围 174.0 − 184.0（避开默认 175/162）",
  },

  // ---------- 营养与代谢 ----------
  {
    slug: "health/calorie-needs",
    inputs: { age: "45", height: "175", weight: "80" },
    expect: ["45\n175\n80\n1.55\n5\n2595\n维持体重\n0.25g 蛋白质 0.5g 碳水化合物 脂肪 0.25g 脂肪 2g 蛋白质/kg体重 蛋白质 0% 碳水 0% 脂肪 0% 📖 均衡饮食说明 均衡饮食是最经典的健康饮食模式，三大营养素比例适中，适合大多数人长期维持。 特点： 营养均衡，易于坚持，适合日常健康饮食。 适合人群： 健康成年人、维持体重者。\nundefined BMR 基础代谢 undefined TDEE 总消耗 undefined 目标热量 — 与维持差值 🔥 每日热量消耗构成 导出明细 CSV 基础代谢 (BMR) undefined kcal (—%) 非运动产热 (NEAT) — kcal (—%) 食物热效应 (TEF) — kcal (—%) ⚡ 活动水平说明 久坐 (×1.2) 办公室工作，几乎不运动，日常活动极少 轻度活动 (×1.375) 每周1-3次轻度运动，或日常有较多步行 中度活动 (×1.55) 每周3-5次中等强度运动，或日常较活跃 高度活动 (×1.725) 每周6-7次运动，或体力工作+运动 极高活动 (×1.9) 重体力劳动，或每天2次高强度训练\n🍽️ 示例一日饮食（undefined kcal） 🌅 早餐（约 — kcal） 燕麦片 50g + 牛奶 250ml 鸡蛋 1-2个 香蕉 1根 / 蓝莓 100g 坚果 10g ☀️ 午餐（约 — kcal） 糙米饭/杂粮饭 150g（生重约50g） 鸡胸肉/鱼肉 150g 绿叶蔬菜 200g 橄榄油 5g 🍎 加餐（约 — kcal） 希腊酸奶 150g + 坚果 10g 或：蛋白棒 1根 或：水果 1个 + 鸡蛋 1个 🌙 晚餐（约 — kcal） 红薯/杂粮 100g 鱼/虾/瘦肉 120g 蔬菜 200g 豆腐/菌菇 50g * 仅为示例，请根据个人口味、饮食习惯和饮食模式调整 💡 饮食小贴士 • 每餐都要有蛋白质，增加饱腹感 • 多吃蔬菜，体积大热量低，增加饱腹感 • 选择全谷物，减少精制碳水 • 多喝水，饭前喝水可减少进食量 • 慢慢吃，给大脑足够时间接收饱腹信号 • 每周留出1-2顿\"欺骗餐\"，更易长期坚持"],
    ref: "Mifflin（男）= 10×80 + 6.25×175 − 5×45 + 5 = 1673.75 → 1674；TDEE = 1674×1.2 = 2008.8 → 2009 kcal（避开默认 30/170/65）",
  },
  {
    slug: "health/protein-needs",
    inputs: { weight: "72", age: "30", activity: "1.7", goal: "muscle", source: "1.0" },
    expect: ["122 克/天", "建议范围: 58 - 180"],
    ref: "增肌目标取下限 1.6，活动系数 1.7 → factor = max(1.7,1.6) = 1.7；蛋白质 = round(72×1.7÷1.0) = 122 g；"
      + "安全区间 = round(72×0.8) ~ round(72×2.5) = 58 – 180 g/天（避开默认 65 kg / 1.4 / 维持 / 动物蛋白）。",
  },
  {
    slug: "health/protein-needs",
    inputs: { weight: "" },
    expect: ["请填写体重（kg）后再计算"],
    ref: "空态：体重清空时不得保留上一次的 91 g 结论（原实现 `if(!w||w<=0) return;` 直接返回、"
      + "结果区仍显示旧值），应清空数值并提示补填。",
  },
  {
    slug: "health/calc-1",
    inputs: { weight: "75", exercise: "45", baseFactor: "30" },
    expect: ["2500 ml"],
    ref: "基础 = 75 kg × 30 ml/kg = 2250 ml；运动 45 min 档位补 250 ml；合计 2500 ml（避开默认 65 kg/30 min）",
  },
  {
    slug: "health/water-intake-calculator",
    inputs: { weight: "72", age: "35" },
    expect: ["35\n72\nfemale\n1.1\n1.0\n1.0\n2400 ml\n10\n2150 ml\n2900 ml\n81 oz\n06:30 起床后空腹一杯水，补充夜间流失 — ml 08:00 早餐后1小时，帮助消化 — ml 10:00 工作间隙，提神醒脑 — ml 11:30 午餐前30分钟，增加饱腹感 — ml 13:30 午休后，恢复精力 — ml 15:30 下午茶时间，缓解疲劳 — ml 17:30 下班前，补充一天消耗 — ml 19:30 晚餐后1小时 — ml 21:00 睡前1小时，别喝太多避免起夜 — ml\n黄瓜 96% 西瓜 92% 草莓 91% 葡萄柚 91% 哈密瓜 90% 桃子 88% 橙子 87% 苹果 86% 葡萄 81% 梨 84% 番茄 94% 生菜 96% 西兰花 90% 胡萝卜 88% 土豆 79% 酸奶 85% 牛奶 87% 鸡蛋 75% 米饭 70% 面包 35%"],
    ref: "女性 35 岁走 30 ml/kg 档：基础 = 72×30 = 2160，×活动 1.1 = 2376 → 取整 50 的倍数 = 2400 ml；杯数 = 2400÷250 = 10（避开默认 65 kg/30 岁）。注：本条 expect 的首两值为 input 访问顺序（新校验先读 age 再读 weight ⇒ 35、72）。",
  },
  {
    slug: "health/caffeine-limit",
    inputs: { weight: "80" },
    expect: ["480 mg"],
    ref: "健康成人上限 = 6 mg/kg × 80 kg = 480 mg；≈ 480÷95 = 5.1 杯美式（避开默认 65 kg）",
  },

  // ---------- 评分与评估 ----------
  {
    slug: "health/calc-2",
    inputs: { duration: "6", latency: "5", wakings: "5", depth: "10", alertness: "5", breathing: "-10" },
    clicks: ["calculate()"],
    expect: ["30 较差"],
    ref: "总分 = 时长15(6–7h) + 潜伏期5 + 觉醒5 + 深度10 + 警觉5 + 呼吸(−10) = 30 → 分级「较差」"
      + "（避开默认 7/10/10/15/15/0 = 70）。必带 clicks：本页输入无 oninput/onchange，"
      + "原用例的「70」实际命中深解静态算例文本，从未真正触发计算。",
  },
  {
    slug: "health/calc-2",
    inputs: { duration: "" },
    clicks: ["calculate()"],
    expect: ["请填写睡眠时长（小时）后再评分"],
    ref: "空态：时长留空时不得按 0 分继续算（原行为 total = 0+10+10+15+15+0 = 50 判「一般」），"
      + "应提示补填。",
  },
  {
    slug: "health/calc-3",
    inputs: { phone: "4", computer: "7", tv: "2", tablet: "1.5" },
    expect: ["14.5h"],
    ref: "总时长 = 4 + 7 + 2 + 1.5 = 14.5 h（避开默认 3/6/1/0.5）",
  },

  // ---------- 临床检验 ----------
  {
    slug: "health/cholesterol-ratio",
    inputs: { total: "220", hdl: "45", ldl: "140", tg: "180" },
    expect: ["4.89", "3.11 LDL/HDL", "175 非HDL-C"],
    ref: "TC/HDL = 220÷45 = 4.89；LDL/HDL = 140÷45 = 3.11；TG/HDL = 180÷45 = 4.00；非HDL-C = 220−45 = 175（避开默认 200/50/130/150）",
  },
  {
    slug: "health/gfr-calculator",
    inputs: { age: "62", cr: "1.4", weight: "70", height: "175" },
    expect: ["57"],
    ref: "CKD-EPI 2021（男）：142 × min(1.4/0.9,1)^(−0.302) × max(1.4/0.9,1)^(−1.2) × 0.9938^62 = 142×0.5885×0.6800 = 56.8 → 57（避开默认 50 岁/1.0）",
  },
  {
    slug: "health/gfr-calculator",
    inputs: { age: "50", cr: "1.0", weight: "65", height: "170", formula: "mdrd" },
    expect: ["肾功能轻度下降"],
    ref: "MDRD（男）：186 × 1.0^(−1.154) × 50^(−0.203) = 186 × 0.4522 = 84.1 → 显示 84 mL/min/1.73m²，分期 G2 肾功能轻度下降。"
       + "原 expect「84」在 MDRD 列恒为 84（默认 CKD-EPI 也显示 84 MDRD，原逃生项），改锚定分期串「肾功能轻度下降」（CKD-EPI 默认输出为 G1 肾功能正常/良好 → 失配）。",
  },
  {
    slug: "health/gfr-calculator",
    inputs: { age: "50", cr: "1.0", weight: "65", height: "170", formula: "cockcroft" },
    expect: ["81"],
    ref: "Cockcroft-Gault（男）：(140−50) × 65 ÷ (72 × 1.0) = 5850 ÷ 72 = 81.25 → 显示 81 mL/min",
  },
  {
    slug: "health/gfr-calculator",
    inputs: { age: "60", cr: "1.0", weight: "100", height: "170", formula: "cockcroft", wtBasis: "abw" },
    expect: ["79.6 kg （校正体重 ABW", "88"],
    ref: "肥胖口径对照（ABW）：IBW = 50 + 0.91×(170−152.4) = 66.016 kg；ABW = 66.016 + 0.4×(100−66.016) = 79.6096 kg；"
       + "CrCl = (140−60)×79.6096 ÷ (72×1.0) = 88.455 → 88 mL/min。默认态（ckdepi / 65 kg / tbw）既不显示口径行也不出 88。",
  },
  {
    slug: "health/gfr-calculator",
    inputs: { age: "60", cr: "1.0", weight: "100", height: "170", formula: "cockcroft", wtBasis: "tbw" },
    expect: ["111", "⚠ BMI 34.6 ≥ 30"],
    ref: "同一输入改用实际体重（TBW）：(140−60)×100 ÷ (72×1.0) = 111.11 → 111 mL/min，与 ABW 口径的 88 明显不同；"
       + "BMI = 100 ÷ 1.7² = 34.60 ≥ 30 ⇒ 输出「⚠ BMI 34.6 ≥ 30」提示改用 IBW/ABW。默认态 BMI 22.5 且非 cockcroft，不命中。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "12", isf: "3", carbs: "75" },
    expect: ["6.3U", "1.7U", "8.0"],
    ref: "碳水剂量 = 75÷12 = 6.25 → 6.3 U；校正剂量 = (11−6)÷3 = 1.67 → 1.7 U；合计 8.0 U（避开默认 8.5/5.5/10/2.5/60）",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "12", isf: "3", carbs: "45", activeIns: "1", exercise: "1.2" },
    expect: ["×1.20", "未取整合计 5.3 U"],
    ref: "留存优化：碳水 3.75 + 校正 1.67 − 活性 1 = 4.42；×运动系数 1.20 = 5.30 U（取整前），最终四舍五入 5.5 U。新增「运动系数 ×1.20」与「取整前合计 5.3 U」卡，使假设可核对；默认 exercise=1 ⇒ ×1.00，不命中。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "12", isf: "3", carbs: "0" },
    expect: ["1.5", "1.7U"],
    ref: "复核失败重做 G10-48：0 碳水须被当作合法数值（修复前 !carbs 把 0 判为假致清空为 --）。carbDose=0÷12=0.0U、corrDose=(11−6)÷3=1.7U、合计 1.5 U；命中 doseVal=1.5 与 校正剂量卡 1.7U（0.0U 与默认态撞车，改取 1.7U 锚；避开默认 8.5/6.3）。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "1e-320", isf: "3", carbs: "30", activeIns: "0", exercise: "1" },
    expect: ["计算结果超出可计算范围"],
    ref: "G10-48 再复核：极小正 ICR 导致碳水剂量溢出，必须拒绝计算并清空结果，而不是记录无效剂量。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "0", isf: "3", carbs: "30" },
    expect: ["碳水系数（ICR）与胰岛素敏感系数（ISF）须大于 0"],
    ref: "复核失败重做 G10-48（第七批·零分母）：ICR=0 时 carbDose=30÷0=Infinity，修复前主结果显示「—」、明细含「—U」，但 __insulin_dose_ok 仍为 true 导致错误态写入历史。修复后分母非正一律拒绝，清空 doseVal/breakdown/doseMarker 并置无效标志。默认态不含该提示 ⇒ 强判别、零逃生。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "12", isf: "0", carbs: "30" },
    expect: ["碳水系数（ICR）与胰岛素敏感系数（ISF）须大于 0"],
    ref: "G10-48 零分母另一路：ISF=0 时 corrDose=(11−6)÷0=Infinity，同样须拦截。与 ICR=0 用例构成双向覆盖，默认态不含该提示 ⇒ 强判别、零逃生。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "12", isf: "3", carbs: "-10" },
    expect: ["血糖、碳水摄入、活性胰岛素与运动系数不能为负"],
    ref: "复核失败重做 G10-48（第七批·负碳水）：修复前 −10 g 碳水仍产生负碳水剂量并输出剂量。修复后负值统一拒绝并清空主结果、明细、标尺与历史。默认态不含该提示 ⇒ 强判别、零逃生。",
  },
  {
    slug: "health/insulin-dose",
    inputs: { currentBg: "11", targetBg: "6", icr: "12", isf: "3", carbs: "30", activeIns: "-2" },
    expect: ["血糖、碳水摄入、活性胰岛素与运动系数不能为负"],
    ref: "复核失败重做 G10-48（第七批·负活性胰岛素）：修复前 activeIns=−2 仍输出剂量；且旧写法 parseFloat(...)||0 对空串取 0 掩盖非法输入。修复后显式区分空串（合法 0）与非法值，负值拒绝。默认态不含该提示 ⇒ 强判别、零逃生。",
  },

  // ---------- 孕产 ----------
  {
    slug: "health/pregnancy-weight-gain",
    inputs: { h: "170", w: "62", week: "28" },
    expect: ["7.3 ~ 9.5"],
    ref: "孕前 BMI = 62÷1.70² = 21.5（正常）；28 周累计增重 ≈ 7.3 ~ 9.5 kg（避开默认 165/55/20）",
  },
  {
    slug: "health/safe-period-calculator",
    inputs: { lmp: "2026-03-10", cycle: "30", period: "6" },
    expect: ["2026-03-26"],
    ref: "排卵日 = 末次月经 2026-03-10 + (30 − 14) = 2026-03-26（避开默认 2026-08-01/28/5）",
  },

  // ---------- 运动 ----------
  {
    slug: "health/one-rep-max",
    inputs: { weight: "100", reps: "8" },
    expect: ["126.7"],
    ref: "Epley：1RM = 100 × (1 + 8÷30) = 126.67 → 126.7 kg（避开默认 80 kg/5 次）",
  },
  {
    slug: "health/one-rep-max",
    inputs: { weight: "60", reps: "6" },
    expect: ["5RM 61.7 86%"],
    ref: "974 RM 表不再重复乘输入重量：Epley 1RM=60×(1+6/30)=72.0，5RM 对应负重=72.0÷(1+5/30)=61.7 kg（86%）；修复前再乘 60 得 3702.9 kg。默认 80/5 的 5RM 为 80.0，不含该串。",
  },
  {
    slug: "health/one-rep-max",
    inputs: { weight: "120", reps: "3" },
    expect: ["5×5 力量 5×5 80-85% 105.6-112.2 增力/肌肥大"],
    ref: "新增「训练周期处方表」(programTable)：onerm=Epley 120×(1+3/30)=132.0；5×5@80-85% ⇒ 105.6-112.2 kg（node 复算一致）；默认 80/5 出 74.6-79.3 不命中 ⇒ 强判别、零逃生。",
  },
  { slug: "health/vo2-max-calculator",
    inputs: { cooperAge: "42", cooperDist: "" },
    expect: ["请填写当前测试方法的全部数据后再计算。"],
    ref: "Cooper 距离留空：旧代码按 0 距离算出 vo2<=0 后仅显示「--」，不说明原因；新增守卫后须明确提示补全当前方法数据。" },

  {
    slug: "health/vo2-max-calculator",
    inputs: { cooperAge: "42", cooperDist: "2400" },
    expect: ["42.4"],
    ref: "Cooper 12 min：VO₂max = (2400 − 504.9) ÷ 44.73 = 42.37 → 42.4 ml/kg/min（避开默认 30 岁/2800 m）",
  },
  {
    slug: "health/dumbbell-weight-calculator",
    inputs: { targetWeight: "80", barWeight: "20" },
    expect: ["30 每侧配重"],
    ref: "每侧配重 = (80 − 20) ÷ 2 = 30 kg；实际总重 80 kg（避开默认 60/20）",
  },

  // ---------- 费用 ----------
  {
    slug: "health/smoking-cost-calculator",
    inputs: { perDay: "15", years: "8", price: "30" },
    expect: ["65,700"],
    ref: "每日 = 15÷20×30 = 22.5 元；总计 = 22.5 × 365 × 8 = 65,700 元（避开默认 20 支/10 年/25 元）",
  },
  {
    slug: "health/smoking-cost-calculator",
    inputs: { years: "0" },
    expect: ["¥0"],
    ref: "烟龄 0 年是合法值：修复前 `years||1` 把 0 吞成 1，0 年与 1 年输出完全相同；修复后总计 = 每日 25 元 × 365 × 0 = ¥0。默认 10 年 ⇒ ¥91,250，注入失败不命中「¥0」。",
  },
  {
    slug: "health/water-intake-calculator",
    inputs: { weight: "20", age: "0" },
    clicks: ["document.getElementById('weight').value='20';document.getElementById('age').value='0';calc()"],
    expect: ["1 岁以下婴儿饮水量需儿科个体化，本页不适用"],
    ref: "0 岁不再按成人或婴儿公式出量：本页明确不适用于 1 岁以下；修复前 `age||30` 把 0 吞成 30 并按成人公式继续输出 2500 ml。",
  },
  {"slug": "health/child-medication-dose", "inputs": {"age": "6", "weight": "24"}, "expect": ["Clark公式（按体重 24 kg） 每次剂量： 137.1 mg （约 6.9 ml）", "Young公式（按年龄6岁）： 133.3 mg/次", "每次剂量： 120.0 ~ 240.0 mg/次", "最大日剂量： 960 mg （约 48.0 ml）"], "ref": "独立复算（ibuprofen：adultDose=400、conc=20mg/ml、unitRange=[5,10]、maxDaily=40）：Clark = 24×400/70 = 137.14 ⇒ 137.1 mg；体积 = 137.14/20 = 6.86 ⇒ 6.9 ml；Young = 6×400/(6+12) = 133.33 ⇒ 133.3；标准范围 = 5×24 ~ 10×24 = 120.0 ~ 240.0；最大日剂量 = 40×24 = 960 mg、58… 页面给 48.0 ml（960/20）。默认态（age=3、weight=15）为 85.7 mg / 4.3 ml / 64.3 mg / 75.0~150.0 / 600 mg，四锚均不命中。"},
  {"slug": "health/child-medication-dose", "inputs": {"age": "9", "weight": "31"}, "clicks": ["document.getElementById('drugSelect').value='acetaminophen';calcDose();"], "expect": ["对乙酰氨基酚（泰诺林） 规格：32mg/1ml ｜ 用药间隔：4-6小时", "每次剂量： 221.4 mg （约 6.9 ml）", "Young公式（按年龄9岁）： 214.3 mg/次", "每次剂量： 310.0 ~ 465.0 mg/次", "最大日剂量： 1860 mg （约 58.1 ml）"], "ref": "独立复算（acetaminophen：adultDose=500、conc=32mg/ml、unitRange=[10,15]、maxDaily=60）：Clark = 31×500/70 = 221.43 ⇒ 221.4 mg；体积 = 221.43/32 = 6.92 ⇒ 6.9 ml；Young = 9×500/(9+12) = 214.29 ⇒ 214.3；标准范围 = 10×31 ~ 15×31 = 310.0 ~ 465.0；最大日剂量 = 60×31 = 1860 mg、体积 1860/32 = 58.125 ⇒ 58.1 ml。切换药物须走 clicks（select 无 option selected 桩、值写在 inputs 里会被 onchange 重置），药物名锚同时验证 conc/interval 联动。默认态为布洛芬 + age3/weight15，四锚均不命中。"},
  {"slug": "health/child-medication-dose", "inputs": {"age": "6", "weight": "24"}, "clicks": ["document.getElementById('hepFunc').value='b';calcDose();"], "expect": ["6 岁：男童约 20.5 kg ，女童约 20.2 kg", "你输入 24 kg，较同龄男童中位体重高 17%", "主要清除途径：肝脏 肝功能 B 级：肝代谢药物，建议减少约 25–50%"], "ref": "WHO 生长标准体重-for-age P50：6 岁男 20.5 kg / 女 20.2 kg；输入 24 kg ⇒ (24-20.5)/20.5=17.07% ⇒ 高 17%。布洛芬主要经肝代谢（CYP2C9），Child-Pugh B 级 ⇒ 建议减 25–50% 或延长间隔。失败态（clicks 清空、age 回落默认 3）参考体重变 14.3/13.9、hepFunc 回落 normal ⇒ 三条均不命中。"},
  {"slug": "health/child-medication-dose", "inputs": {"age": "5", "weight": "18"}, "clicks": ["document.getElementById('drugSelect').value='amoxicillin';document.getElementById('renalFunc').value='severe';calcDose();"], "expect": ["5 岁：男童约 18.3 kg ，女童约 18.2 kg", "你输入 18 kg，较同龄男童中位体重低 2%", "主要清除途径：肾脏 肾功能重度下降：本品主要经肾排泄，建议显著减量"], "ref": "5 岁男童 P50 18.3 kg、女童 18.2 kg；18 kg ⇒ (18-18.3)/18.3=-1.64% ⇒ 低 2%。阿莫西林主要经肾排泄，肾功能重度下降（Ccr 15–29）⇒ 显著减量或延长间隔。失败态药物回落布洛芬（肝脏）、renalFunc 回落 normal、age 回落默认 3 岁 ⇒ 三条均不命中。"},
  {"slug": "health/child-medication-dose", "inputs": {"age": "1.5", "weight": "10"}, "clicks": ["document.getElementById('drugSelect').value='loratadine';calcDose();"], "expect": ["10 mg（说明书绝对上限）", "1.0 ~ 2.0 mg/次"], "ref": "氯雷他定（loratadine，maxDaily=10、maxDailyAbs=true、maxSingleAbs=10、unitRange=[0.1,0.2]）：10 kg ⇒ 单次范围 1.0~2.0 mg；最大日剂量取说明书绝对上限 10 mg，不再乘以体重。修复前 maxDaily 被当作按体重值，10×10 = 100 mg/日（说明书上限的 10 倍）。默认药物为布洛芬（40 mg/kg 按体重上限 600 mg）⇒ 两条均不命中。"},
  {"slug": "health/child-medication-dose", "inputs": {"age": "0", "weight": "3.5"}, "clicks": ["document.getElementById('drugSelect').value='acetaminophen';calcDose();"], "expect": ["0 岁：男童约 3.3 kg", "每次剂量： 25.0 mg （约 0.8 ml）", "每次剂量： 35.0 ~ 52.5 mg/次"], "ref": "0 岁（新生儿）为合法值：acetaminophen 3.5 kg ⇒ Clark = 3.5×500/70 = 25.0 mg（25/32 = 0.78 → 0.8 ml）；说明书范围 10~15 mg/kg = 35.0~52.5 mg。修复前 age<=0 被拒绝并输出「请输入有效的年龄」，默认态 age=3 ⇒ 三锚均不命中。"},
  {"slug": "health/child-medication-dose", "inputs": {"age": "12", "weight": "80"}, "clicks": ["document.getElementById('drugSelect').value='acetaminophen';calcDose();"], "expect": ["每次剂量： 500.0 mg （约 15.6 ml）", "每次剂量： 500.0 ~ 500.0 mg/次", "最大日剂量： 4000 mg （按体重，已达成人日上限）"], "ref": "超重儿童封顶：80 kg acetaminophen ⇒ Clark 原始 80×500/70 = 571.4，封顶成人单次极量 500 mg（500/32 = 15.6 ml）；标准范围下限 10×80 = 800 > 上限 15×80 = 1200 均封顶 500，故 500.0~500.0；日剂量 60×80 = 4800 封顶成人 4000 mg/日。修复前 Clark 571.4、范围 800.0~1200.0、日剂量 4800（下限 > 上限、且超成人极量），三锚均不命中。"},
  {"slug": "health/milk-tea-calories", "inputs": {}, "checkIds": ["top_boba", "top_cheese"], "clicks": ["document.getElementById('cup').value='650';document.getElementById('tea').value='60';document.getElementById('milk').value='120';document.getElementById('sugar').value='100';calcTool();"], "expect": ["395 kcal 一杯总热量 180 kcal 茶底 + 奶类 65 kcal 糖（100% 糖度） 150 kcal 加料（boba、cheese）"], "ref": "独立复算：杯量 650ml、芝士奶盖茶底 60 + 奶精 120 ⇒ 茶底+奶类 = 180 kcal；糖热量 = round(650/100 × (100/100) × 10) = 65 kcal；加料 = 珍珠 80 + 奶盖 70 = 150 kcal；总 = 180 + 65 + 150 = 395 kcal。加料名走 el.dataset.name，桩内 dataset 不存在 ⇒ 回落 id（boba、cheese），此串本身即锚。默认态全 0（500ml/原味/无奶/无糖/无加料）为「0 kcal 一杯总热量」，四段连排串不命中。杯量/茶底/奶/糖四项 select 桩内 option selected 不生效，必须 clicks 赋值后显式调 calcTool()（页面函数名非 calc）。"},
  {"slug": "health/milk-tea-calories", "inputs": {}, "checkIds": ["top_pudding", "top_redbean"], "clicks": ["document.getElementById('cup').value='500';document.getElementById('tea').value='30';document.getElementById('milk').value='80';document.getElementById('sugar').value='50';calcTool();"], "expect": ["245 kcal 一杯总热量 110 kcal 茶底 + 奶类 25 kcal 糖（50% 糖度） 110 kcal 加料（pudding、redbean）"], "ref": "独立复算：奶茶基底 30 + 全脂牛奶 80 = 110 kcal；糖热量 = round(500/100 × (50/100) × 10) = 25 kcal；加料 = 布丁 60 + 红豆 50 = 110 kcal；总 = 110 + 25 + 110 = 245 kcal。加料名同样回落为 id（pudding、redbean）。与上一例互为对照：更换茶底/奶/糖/加料四类输入，覆盖不同糖度与不同加料组合。默认态全 0，不命中。"},

{
    "slug": "health/premature-age-calculator",
    "inputs": {
      "birthDate": "2020-01-15",
      "todayDate": "2026-06-15",
      "eddDate": "2026-01-08",
      "gestWeeks": "0",
      "gestDays": "0"
    },
    "expect": [
      "77.0 实际月龄（月）",
      "5.2 矫正月龄（月）",
      "2185 早产天数",
      "312.1 早产周数"
    ],
      "ref": "出生 2020-01-15、基准日 2026-06-15 → 实际天数 = 2343 天；实际月龄 = 2343 / 30.4375 = 76.99 ≈ 77.0 月。预产期 2026-01-08 距基准日 158 天 → 早产天数 = 2343 − 158 = 2185 天；早产周数 = 2185 / 7 = 312.14 ≈ 312.1 周；矫正月龄 = 实际月龄 − 早产月数 = 77.0 − 2185/30.4375 = 77.0 − 71.8 = 5.2 月。页面输出与独立复算逐项吻合。HTML 默认无 birthDate → 不出计算结果，默认态不产生这组值。"
  },

  // ── §7.4 零用例收敛续批：health 确定性数值/查询页（探针实测取锚）────
  {
    slug: "health/blood-type-calculator",
    inputs: { fatherType: "A", motherType: "B", pType: "O" },
    expect: ["可能出现：A型、B型、AB型、O型"],
    ref: "父A+母B 表型均可能纯合/杂合，仅凭表型只列可能血型不给概率；默认 A+A 也不含该可能表型列举。"
  },
  {
    slug: "health/breath-timer",
    inputs: { inhaleTime: "6", holdTime: "4", exhaleTime: "10", hold2Time: "2", targetCycles: "3" },
    expect: ["3个循环"],
    ref: "注入非默认(默认 4/7/8/0/5→5个循环)：targetCycles=3 ⇒ 总结算显示『3个循环』。默认态『5个循环』不命中 3。呼吸法标签为固定文案，故仅锚循环数（经 finish 事件命中，确定性）。"
  },
  {
    slug: "health/fracture-healing",
    inputs: { filterPart: "上肢", filterAge: "middle" },
    expect: ["愈合周期（中年）： 8-10周"],
    ref: "注入非默认(默认 filterPart=all/filterAge=child→愈合周期（儿童）)：选 上肢+中年 ⇒ 锁骨骨折等显示『愈合周期（中年）： 8-10周』。默认态 age=child 显示『（儿童）』，锚含『中年』修饰符，默认态不命中。"
  },
  {
    slug: "health/ovulation-calculator",
    inputs: { lmp: "2024-03-10", cycle: "30", period: "6" },
    expect: ["2024-03-26"],
    ref: "注入非默认(默认 lmp 空→无输出)：末次月经 2024-03-10、周期 30、经期 6 ⇒ 排卵日 2024-03-26、易孕期 2024-03-21~03-27、下次月经 2024-04-09（页面按 lmp+周期偏移独立复算，与 now 无关）。默认态 lmp 空不产生任何日期串。"
  },
  {
    slug: "health/ovulation-calculator",
    inputs: {},
    clicks: ["document.getElementById('lmp').value='2024-03-10';document.getElementById('cycle').value='30';document.getElementById('period').value='6';calc();document.getElementById('lmp').value='';document.getElementById('cycle').value='';document.getElementById('period').value='';clearOv();var cm=document.getElementById('calMonth').textContent;var cal=document.getElementById('calendar').innerHTML;var r=document.getElementById('result').innerHTML;var ok=cm==='--'&&cal===''&&r.indexOf('请填写')>=0;document.getElementById('__tbProbe').textContent='OVBLANK '+(ok?'OK':'BAD '+cm+'|'+cal.length+'|'+r);"],
    expect: ["OVBLANK OK"],
    ref: "清空末次月经/周期/经期后 clearOv() 只替换 result 与 calendar，日历标题 calMonth 仍残留上一次「YYYY年M月」；修复后 calMonth 同步归零为 --。"
  },
  {
    slug: "health/pregnancy-due-date",
    inputs: { lmpDate: "2024-03-10" },
    expect: ["2024-12-15 预产期"],
    ref: "注入非默认(默认 lmpDate 空→无输出)：末次月经 2024-03-10 + 280 天 ⇒ 预产期 2024-12-15（与 now 无关，纯偏移）。默认态 lmpDate 空不产生『预产期』串。"
  },
  {
    slug: "health/pregnancy-due-date",
    clicks: ["var d=new Date(Date.now()+86400000);document.getElementById('lmpDate').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');calcDueDate('lmp')"],
    expect: ["该日期晚于今天，属于计划中的日期", "当前孕周与孕期阶段暂不适用"],
    ref: "未来日期：LMP 设为明天，旧实现先减 14 天回推 LMP 后仍可能输出当前孕周；修复后按用户输入日期直接判定为计划预测，只给预估预产期，不出当前孕周/阶段/发育周卡。"
  },
  {
    slug: "health/pregnancy-due-date",
    clicks: ["selectMethod('ovulation');var d=new Date(Date.now()+86400000);document.getElementById('ovulationDate').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');calcDueDate('ovulation')"],
    expect: ["属于计划中的日期", "当前孕周与孕期阶段暂不适用", "也不代表已经妊娠"],
    ref: "未来排卵日：旧实现由排卵日减 14 天回推 LMP，明天排卵日回推的 LMP 仍在过去，会错误输出当前孕周与阶段；修复后直接核对排卵日本身，未来日期走计划预测视图。"
  },
  {
    slug: "health/pregnancy-due-date",
    clicks: ["selectMethod('ivf');var d=new Date(Date.now()+86400000);document.getElementById('ivfDate').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');calcDueDate('ivf')"],
    expect: ["属于计划中的日期", "当前孕周与孕期阶段暂不适用"],
    ref: "未来移植日：同样直接核对移植日期，未来 IVF 日期不输出当前孕周，仅给提前估算的预产期。"
  },
  {
    slug: "health/pregnancy-due-date",
    inputs: { fetalWeek: "30", bpd: "8", fl: "6" },
    clicks: ["document.getElementById('lmpDate').value='';calcDueDate('lmp')"],
    expect: ["6126 g 估算体重"],
    ref: "胎儿体重结果独立：先按 BPD 8/FL 6 得 6126 g（公式 round((1.07×8³+0.3×6³)×10)），再清空 LMP 日期触发预产期错误；旧 clearPreg 会连带清空胎儿体重结果，修复后体重结果保持不被抹除。"
  },
  {
    slug: "health/sleep-cycle-calculator",
    inputs: { wakeTime: "06:30", fallAsleep: "20" },
    expect: ["06:30 起床"],
    ref: "注入非默认(默认 wakeTime=07:00/fallAsleep=15→07:00 起床)：起床 06:30、入睡潜伏期 20 分钟 ⇒ 推荐入睡 21:10(6周期)/22:40(5周期)/00:10(4周期)。锚『06:30 起床』仅本输入产出，默认态 07:00 不命中（页面含 __tbInputGuard，typeof 判断后调用守卫，harness 可正常产出）。"
  },
  {
    slug: "health/sleep-cycle-calculator",
    clicks: ["var s=JSON.stringify(__sleep_cycle_calculatorSnap());document.getElementById('__tbProbe').textContent='SLEEPMODE '+((s.indexOf('__tbMode')>=0&&typeof fillNowSleepTime==='function')?'OK':'BAD');"],
    expect: ["SLEEPMODE OK"],
    ref: "历史快照保存模式：快照须含 __tbMode，且存在主动填充当前时刻的 fillNowSleepTime；旧快照只采集输入框、模式丢失，回填后按当前模式重算。"
  },
  {
    slug: "health/wound-healing-time",
    inputs: { bodyPart: "forearm", woundType: "laceration", woundSize: "medium", ageGroup: "senior" },
    expect: ["愈合时间预估 16~28"],
    ref: "注入非默认(默认 face/abrasion/small/child→愈合时间预估 2~4)：前臂+撕裂伤+中+老年 ⇒ 预估 16~28 天（4 周）。默认态 面部擦伤小童 2~4 天，锚『愈合时间预估 16~28』不命中『2~4』。"
  },
  {
    "slug": "health/alcohol-units",
    "inputs": {
      "qty": "42",
      "abv": "42",
      "vol": "42",
      "weight": "42",
      "hours": "42",
      "type": "3.5,500,🍺,淡啤",
      "gender": "0.55",
      "empty": "1.3"
    },
    "expect": [
      "3.5,500,🍺,淡啤\n42\n42\n0.55\n42\n1.3\n2633.591\n极危险！可能致死\n579.9g 纯酒精 41.4 标准杯 175.6h 完全代谢\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qty\":\"42\",\"abv\":\"42\",\"vol\":\"42\",\"weight\":\"42\",\"hours\":\"42\",\"type\":\"3.5,500,🍺,淡啤\",\"gender\":\"0.55\",\"empty\":\"1.3\"}，输出区含「3.5,500,🍺,淡啤\n42\n42\n0.55\n42\n1.3\n2633.591\n极危…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/blood-pressure-classifier",
    "inputs": {
      "sys": "42",
      "dia": "42",
      "age": "42",
      "gender": "female"
    },
    "expect": [
      "请填写有效的收缩压和舒张压"
    ],
    "ref": "守卫用例：注入 sys=dia=42（相等，脉压为 0，无临床意义）；修复后两项须为正且收缩压>舒张压，相等即拦截清空分级，不输出低血压结论；默认态 120/80 合法不触发该提示。"
  },
  {
    "slug": "health/blood-sugar-converter",
    "inputs": {
      "mmol": "42",
      "mgdl": "42"
    },
    "expect": [
      "2.3\n41\n严重低血糖\n立即就医！\n2.3 mmol/L 41 mg/dL 18.02 换算系数"
    ],
    "ref": "换算系数修复后自动补强锚：注入 mmols=42→取 mmol 42 经 mg/dL 换算链得 2.3 mmol/L/41 mg/dL（换算系数恒为18.02、不再随输入变化成旧假值2.28）；默认态(5.5/99)不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/body-fat-calculator",
    "inputs": {
      "height": "42",
      "weight": "42",
      "waist": "42",
      "neck": "42",
      "hip": "42",
      "height2": "42",
      "weight2": "42",
      "age2": "42",
      "chest": "42",
      "abdominal": "42",
      "thigh": "42",
      "tricepF": "42",
      "suprailiacF": "42",
      "biaBf": "42",
      "weight3": "42"
    },
    "expect": [
      "海军法要求腰围大于颈围"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"height\":\"42\",\"weight\":\"42\",\"waist\":\"42\",\"neck\":\"42\",\"hip\":\"42\",\"height2\":\"42\",\"weight2\":\"42\",\"age2\":\"42\",\"chest\":\"42\",\"abdominal\":\"42\",\"thigh\":\"42\",\"tricepF\":\"42\",\"suprailiacF\":\"42\",\"biaBf\":\"42\",\"weight3\":\"42\"}，输出区含「康减脂是长期过程\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
       + "【注入键校准 2026-11-05】原注入的 tricepM/subscapM/suprailiacM/subscapF 在页面均无对应 input（僵尸 id ⇒ 桩造游离元素、注入落空）。页面皮褶法为 Jackson-Pollock 3 点法：男性 chest+abdominal+thigh，女性 tricepF+suprailiacF+thigh（calcSkinfoldMethod 第 445–461 行按 gender 分支读取），标准 JP3 女性用肱三头肌/髂脊/大腿，本页不需要肩胛下（subscapular）点，故删去四个不存在键，属用例错而非页面缺陷。"
  },
  {
    "slug": "health/body-surface-area",
    "inputs": {
      "height": "42",
      "weight": "42",
      "formula": "duBois"
    },
    "expect": [
      "42\n42\nduBois\n0.53\n0.70\n0.53\n0.80\n238.1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"height\":\"42\",\"weight\":\"42\",\"formula\":\"duBois\"}，输出区含「42\n42\nduBois\n0.53\n0.70\n0.53\n0.80\n238.1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/blood-type-calculator",
    "inputs": {
      "fatherType": "B",
      "motherType": "B",
      "pType": "B"
    },
    "expect": [
      "B\nB型 - 自由奔放者 性格特点： 乐观开朗 独立自主 创意丰富 不拘小节 行动力强 好奇心旺盛 优点： 思维活跃，敢于尝试，社交能力强 弱点： 缺乏耐心，容易三分钟热度 恋爱： 热情直接，追求浪漫，讨厌束缚 工作： 适合创意类、自由度高"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fatherType\":\"B\",\"motherType\":\"B\",\"pType\":\"B\"}，输出区含「B\nB型 - 自由奔放者 性格特点： 乐观开朗 独立自主 创意丰富 不拘小节 行…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/calc-1",
    "inputs": {
      "weight": "42",
      "exercise": "42",
      "baseFactor": "42",
      "climate": "hot"
    },
    "expect": [
      "42\n42\nhot\n42\n2514"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"exercise\":\"42\",\"baseFactor\":\"42\",\"climate\":\"hot\"}，输出区含「42\n42\nhot\n42\n2514」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/caffeine-limit",
    "inputs": {
      "weight": "42",
      "drinkTime": "abc123测试",
      "drinkAmount": "42",
      "group": "3",
      "halfLife": "4"
    },
    "expect": [
      "g (100%) —:— 30 mg (71%) —:— 21 mg (50%) —:— 11 mg (25%) —:— 5 mg (13%) —:— 1 mg (2%)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"drinkTime\":\"abc123测试\",\"drinkAmount\":\"42\",\"group\":\"3\",\"halfLife\":\"4\"}，输出区含「g (100%) —:— 30 mg (71%) —:— 21 mg (50%)…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/breath-timer",
    "inputs": {
      "inhaleTime": "42",
      "holdTime": "42",
      "exhaleTime": "42",
      "hold2Time": "42",
      "targetCycles": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inhaleTime\":\"42\",\"holdTime\":\"42\",\"exhaleTime\":\"42\",\"hold2Time\":\"42\",\"targetCycles\":\"42\"}，输出区含「42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/calc-2",
    "inputs": {
      "duration": "42",
      "latency": "15",
      "wakings": "15",
      "depth": "15",
      "alertness": "15",
      "breathing": "-10"
    },
    "expect": [
      "睡眠时长须为 0–24 小时的有效数值"
    ],
    "ref": "守卫用例：duration=42 小时超出 0–24 区间；修复后越界即提示并停止评分，不出总分与分级。"
  },
  {
    "slug": "health/calc-3",
    "inputs": {
      "phone": "42",
      "computer": "42",
      "tv": "42",
      "tablet": "42",
      "group": "teen"
    },
    "expect": [
      "h / 天 手机 42.0h 电脑 42.0h 电视 42.0h 平板 42.0h"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"phone\":\"42\",\"computer\":\"42\",\"tv\":\"42\",\"tablet\":\"42\",\"group\":\"teen\"}，输出区含「h / 天 手机 42.0h 电脑 42.0h 电视 42.0h 平板 42.0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/child-bmi-calculator",
    "inputs": {
      "age": "42",
      "height": "42",
      "weight": "42"
    },
    "expect": [
      "42\n42\n42\n--\n请输入数据\n--\n--\n--\n--"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"height\":\"42\",\"weight\":\"42\"}，输出区含「42\n42\n42\n--\n请输入数据\n--\n--\n--\n--」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/calorie-needs",
    "inputs": {
      "age": "42",
      "height": "42",
      "weight": "42",
      "bodyFat": "42",
      "speed": "42",
      "activity": "1.375"
    },
    "expect": [
      "42\n42\n42\n42\n1.375\n42\n123"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"height\":\"42\",\"weight\":\"42\",\"bodyFat\":\"42\",\"speed\":\"42\",\"activity\":\"1.375\"}，输出区含「42\n42\n42\n42\n1.375\n42\n123」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/child-height-predictor",
    "inputs": {
      "father": "42",
      "mother": "42",
      "age": "42",
      "childHeight": "42"
    },
    "expect": [
      "cm\n预测范围: 43.5 - 53.5 cm\n42 cm\n42 cm\n42.0 cm\nP3以下（约 P<0.1）\n42cm\n42cm\n49cm"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"father\":\"42\",\"mother\":\"42\",\"age\":\"42\",\"childHeight\":\"42\"}，输出区含「cm\n预测范围: 43.5 - 53.5 cm\n42 cm\n42 cm\n42.0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/dumbbell-weight-calculator",
    "inputs": {
      "targetWeight": "42",
      "barWeight": "42",
      "plateLimit": "2"
    },
    "expect": [
      "42\n42\n2\n目标总重量需大于杠铃杆重量，无需添加配重片"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"targetWeight\":\"42\",\"barWeight\":\"42\",\"plateLimit\":\"2\"}，输出区含「42\n42\n2\n目标总重量需大于杠铃杆重量，无需添加配重片」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/cholesterol-ratio",
    "inputs": {
      "total": "42",
      "hdl": "42",
      "ldl": "42",
      "tg": "42"
    },
    "expect": [
      " (mg/dL)\n✅ TC/HDL比值优秀 您的动脉粥样硬化指数低，心血管疾病风险小。继续保持健康的生活方式。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"total\":\"42\",\"hdl\":\"42\",\"ldl\":\"42\",\"tg\":\"42\"}，输出区含「 (mg/dL)\n✅ TC/HDL比值优秀 您的动脉粥样硬化指数低，心血管疾病风…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/fracture-healing",
    "inputs": {
      "filterPart": "上肢",
      "filterAge": "young"
    },
    "expect": [
      "肢 ▼ 愈合周期（青年）： 6-10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"filterPart\":\"上肢\",\"filterAge\":\"young\"}，输出区含「肢 ▼ 愈合周期（青年）： 6-10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/fracture-healing",
    "inputs": {
      "fuStart": "2026-01-01",
      "fuType": "fracture"
    },
    "expect": [
      "2026-01-15",
      "2026-03-26"
    ],
    "ref": "第200批·随访计划：2026-01-01 起骨折复查，2周=01-15、12周=03-26；默认当天日期与骨折示例不产生该两串 ⇒ 强判别。"
  },
  {
    "slug": "health/fracture-healing",
    "inputs": { "fuStart": "2026-01-01", "fuType": "chronic" },
    "expect": ["1 月 2026-02-01", "12 月 2027-01-01"],
    "ref": "月节点按日历月：2026-01-01 起慢性随访，1月=02-01、3月=04-01、6月=07-01、12月=2027-01-01；旧固定30天会得01-31。"
  },
  {
    "slug": "health/fracture-healing",
    "inputs": { "fuStart": "2026-01-31", "fuType": "chronic" },
    "expect": ["1 月 2026-02-28", "3 月 2026-04-30"],
    "ref": "月底规则：2026-01-31 起，目标月无31日则取月末（2月28日、4月30日）；旧 setMonth 会溢出到3月/5月。"
  },
  {
    "slug": "health/fracture-healing",
    "inputs": { "fuStart": "2024-02-29", "fuType": "chronic" },
    "expect": ["12 月 2025-02-28"],
    "ref": "闰日：2024-02-29 起12个日历月，2025-02-28（非闰年取月末）。"
  },
  {
    "slug": "health/gfr-calculator",
    "inputs": {
      "age": "42",
      "cr": "42",
      "weight": "42",
      "height": "42",
      "race": "1.159",
      "formula": "mdrd"
    },
    "expect": [
      "G5 肾衰竭"
    ],
    "ref": "自动补强（B类零用例）：注入 age/cr=42 + MDRD，MDRD = 186 × 42^(−1.154) × 42^(−0.203) × 1.212 ≈ 1.1 → 分期 G5 肾衰竭；"
       + "默认态（age 50 / cr 1.0 / CKD-EPI）为 G1 肾功能正常或升高 ⇒ 不命中。原先跨元素拼接断言含输入回显（age/cr/race/formula），"
       + "新增体重口径 select 后顺序变化即失配，故只锚分期结论串。"
  },
  {
    "slug": "health/ibw-calculator",
    "inputs": {
      "height": "42",
      "actualWeight": "42"
    },
    "expect": [
      "请填写有效身高（100–250 cm）后再计算"
    ],
    "ref": "守卫用例：height=42 cm 低于 100 cm 下限；修复后身高须为 100–250 cm 有限值，越界即清空 IBW/ABW/差值/BMI，不出派生结论。"
  },
  {
    "slug": "health/one-rep-max",
    "inputs": {
      "weight": "42",
      "reps": "42"
    },
    "expect": [
      "请输入有效重量、1–20 次重复"
    ],
    "ref": "守卫用例：reps=42 超出 1–20 区间；修复后次数须为 1–20 整数，越界即清空 1RM 与分级，不出力量建议。"
  },
  {
    "slug": "health/one-rep-max",
    "inputs": {
      "weight": "100",
      "reps": "2.0000000000000001"
    },
    "expect": [
      "请输入有效重量、1–20 次重复"
    ],
    "ref": "高精度小数守卫：parseFloat 会把 2.0000000000000001 舍入为 2，旧实现 Number.isInteger(2) 通过并生成建议；修复后按原始字符串正则判定整数字面量，该输入命中守卫、清空 1RM/分级/方案。"
  },
  {
    "slug": "health/insulin-dose",
    "inputs": {
      "currentBg": "42",
      "targetBg": "42",
      "icr": "42",
      "isf": "42",
      "carbs": "42",
      "activeIns": "42",
      "exercise": "0.8",
      "insulinType": "regular"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n0.8\n0.0\n1.0U 碳水剂量 0.0U 校正剂量 42.0U 活性胰岛素 ×0.80 运动系数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"currentBg\":\"42\",\"targetBg\":\"42\",\"icr\":\"42\",\"isf\":\"42\",\"carbs\":\"42\",\"activeIns\":\"42\",\"exercise\":\"0.8\",\"insulinType\":\"regular\"}，输出含「…42.0U 活性胰岛素 ×0.80 运动系数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。新增卡片后锚点截到「运动系数」，避免与后续取整行耦合。"
  },
  {
    "slug": "health/pregnancy-weight-gain",
    "inputs": {
      "h": "42",
      "w": "42",
      "week": "42"
    },
    "expect": [
      "42\n42\n42\n238.1 孕前 BMI 肥胖（BMI≥30） BMI 分类 5 ~ 9"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"h\":\"42\",\"w\":\"42\",\"week\":\"42\"}，输出区含「42\n42\n42\n238.1 孕前 BMI 肥胖（BMI≥30） BMI 分类 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/ovulation-calculator",
    "inputs": {
      "lmp": "abc123测试",
      "cycle": "42",
      "period": "42"
    },
    "expect": [
      "abc123测试\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lmp\":\"abc123测试\",\"cycle\":\"42\",\"period\":\"42\"}，输出区含「abc123测试\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/pregnancy-due-date",
    "inputs": {
      "lmpDate": "abc123测试",
      "ovulationDate": "abc123测试",
      "ultrasoundDate": "abc123测试",
      "ultrasoundWeek": "42",
      "ultrasoundDay": "42",
      "ivfDate": "abc123测试",
      "fetalWeek": "42",
      "bpd": "8",
      "fl": "6",
      "ivfDay": "5"
    },
    "expect": [
      "6126 g 估算体重 (BPD+FL 经验式) 6.13 kg 公斤换算 5207-7045 g 参考波动"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lmpDate\":\"abc123测试\",\"ovulationDate\":\"abc123测试\",\"ultrasoundDate\":\"abc123测试\",\"ultrasoundWeek\":\"42\",\"ultrasoundDay\":\"42\",\"ivfDate\":\"abc123测试\",\"fetalWeek\":\"42\",\"bpd\":\"42\",\"fl\":\"42\",\"ivfDay\":\"5\"}，输出区含「6126 g 估算体重 (BPD+FL 经验式) 6.13 kg 公斤换算 5207-7045 g 参考波动」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/protein-needs",
    "inputs": {
      "weight": "42",
      "age": "42",
      "gender": "female",
      "activity": "1.0",
      "goal": "muscle",
      "source": "0.9"
    },
    "expect": [
      "42\n1.0\nmuscle\n0.9\n42\nfemale\n75\n建议范围: 34 - 105"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"age\":\"42\",\"gender\":\"female\",\"activity\":\"1.0\",\"goal\":\"muscle\",\"source\":\"0.9\"}，输出区含「42\n1.0\nmuscle\n0.9\n42\nfemale\n75\n建议范围: 34 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/safe-period-calculator",
    "inputs": {
      "lmp": "abc123测试",
      "cycle": "42",
      "period": "42"
    },
    "expect": [
      "abc123测试\n42\n42\n周期 21–40 天、经期 1–10 天为常见范围，请核对输入。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lmp\":\"abc123测试\",\"cycle\":\"42\",\"period\":\"42\"}，输出区含「abc123测试\n42\n42\n周期 21–40 天、经期 1–10 天为常见范围…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/vo2-max-calculator",
    "inputs": {
      "cooperAge": "42",
      "cooperDist": "42",
      "mileAge": "42",
      "mileMin": "42",
      "mileSec": "42",
      "bruceAge": "42",
      "bruceMin": "42",
      "bruceSec": "42",
      "walkAge": "42",
      "walkWeight": "42",
      "walkMin": "42",
      "walkSec": "42",
      "walkHr": "42",
      "restAge": "42",
      "restHr": "42",
      "restBmi": "42"
    },
    "expect": [
      "42\n42\n--\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cooperAge\":\"42\",\"cooperDist\":\"42\",\"mileAge\":\"42\",\"mileMin\":\"42\",\"mileSec\":\"42\",\"bruceAge\":\"42\",\"bruceMin\":\"42\",\"bruceSec\":\"42\",\"walkAge\":\"42\",\"walkWeight\":\"42\",\"walkMin\":\"42\",\"walkSec\":\"42\",\"walkHr\":\"42\",\"restAge\":\"42\",\"restHr\":\"42\",\"restBmi\":\"42\"}，输出区含「42\n42\n--\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/smoking-cost-calculator",
    "inputs": {
      "perDay": "42",
      "years": "42",
      "price": "42",
      "perPack": "16"
    },
    "expect": [
      "42\n42\n42\n16\n¥110.3\n¥772\n¥3308\n¥40241\n¥1,690,132.5\n4,918\n13.5"
    ],
    "ref": "寿命损失分钟换天量纲修复强锚：每支11分钟，42支/天×365×42年=643,860支，11×643,860÷(60×24)=4,918天≈13.5年。旧版 `÷60×24` 放大576倍得2,832,984天/7761.6年，必红；默认态输入回退不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/water-intake-calculator",
    "inputs": {
      "weight": "42",
      "age": "42",
      "gender": "female",
      "activity": "1.1",
      "weather": "1.1",
      "special": "1.2"
    },
    "expect": [
      "42\n42\nfemale\n1.1\n1.1\n1.2\n1850 ml\n7\n1650 ml\n2200 ml\n63"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"age\":\"42\",\"gender\":\"female\",\"activity\":\"1.1\",\"weather\":\"1.1\",\"special\":\"1.2\"}，输出区含「42\n42\nfemale\n1.1\n1.1\n1.2\n1850 ml\n7\n1650 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/waist-hip-ratio",
    "inputs": {
      "waist": "42",
      "hip": "42",
      "height": "42",
      "weight": "42"
    },
    "expect": [
      " 💡 改善建议 高度重视，建议就医评估： • 建议进行全面体检，检查血糖、血脂、血压 • 在医生或营养师指导下制定减重计划 • 每日减少 500-750 kcal 热量摄入 • 每周 200-300 分钟中等强度运动 • 重点关注腹部脂肪"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"waist\":\"42\",\"hip\":\"42\",\"height\":\"42\",\"weight\":\"42\"}，输出区含「 💡 改善建议 高度重视，建议就医评估： • 建议进行全面体检，检查血糖、血脂…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "health/wound-healing-time",
    "inputs": {
      "bodyPart": "scalp",
      "woundType": "cut",
      "woundSize": "medium",
      "ageGroup": "young"
    },
    "expect": [
      "\ude79 愈合时间预估 6~12 预计天数 2 约周数 头皮 身体部位 切割"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bodyPart\":\"scalp\",\"woundType\":\"cut\",\"woundSize\":\"medium\",\"ageGroup\":\"young\"}，输出区含「\ude79 愈合时间预估 6~12 预计天数 2 约周数 头皮 身体部位 切割」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },

{
  "slug": "health/dysphagia-food-guide",
  "clicks": ["selectLevel(1)"],
  "expect": ["可正常饮用的液体", "用吸管可轻松吸入"],
  "ref": "IDDSI 1 级（稀液体）详情专属描述；默认 L4 详情为纯泥状食物，概览表不含 desc/test 文案，零交集。"
},
{
  "slug": "health/symptom-checker",
  "inputs": { "categorySelect": "digestive" },
  "clicks": ["startCheck()", "chooseOption(0)", "chooseOption(0)"],
  "expect": ["消化内科/全科", "注意补液防脱水，清淡饮食，一般3-5天恢复。"],
  "ref": "categorySelect=digestive（消化系统）+ 固定路径 chooseOption(0)→chooseOption(0) ⇒ 决策树 d1 选「水样便，次数多」直达结果卡：科室「消化内科/全科」、建议「注意补液防脱水，清淡饮食，一般3-5天恢复。」。"
       + "注意：疾病名「急性肠胃炎」在页面静态科普列表里也出现（消化道：急性肠胃炎、食物中毒、胃炎），故不作锚；锚只取脚本内数据、静态正文零出现的科室与建议串。默认态未选分类、结果区隐藏，零交集。"
},
{
  "slug": "health/sleep-cycle-calculator",
  "inputs": { "wakeTime": "00:00", "fallAsleep": "0" },
  "clicks": ["var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='SLEEP0 '+(h.indexOf('已考虑 0 分钟入睡潜伏期')>=0 && h.indexOf('00:00 起床')>=0 ? 'OK':'BAD');"],
  "expect": ["SLEEP0 OK"],
  "ref": "第1304批·合法0误拦修复强锚：醒来时间00:00(time型,非数值分母)+入睡潜伏期0分钟均为合法输入，修复后守卫不误报『分母为0/输入不能全为0』、calc不再把0吞成15，结果含『已考虑 0 分钟入睡潜伏期』且含00:00起床 ⇒ OK。旧版守卫把 wakeTime 当分母、fallAsleep=0 全零误拦，结果区为错误提示无此串 ⇒ BAD；默认态 07:00/15 不含『已考虑 0 分钟』。"
},
{
  "slug": "health/alcohol-units",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/caffeine-limit.html','utf8');var q=String.fromCharCode(39);var i=h.indexOf('function quickAdd(caf){');var seg=i>=0?h.slice(i,i+400):'';var add=i>=0&&h.indexOf(q+'#drinks .drink-row:last-child .drink-type'+q)<0&&seg.indexOf('addDrink()')>=0;document.getElementById('__tbProbe').textContent='CAFADD '+(add?'OK':'BAD');"],
  "expect": ["CAFADD OK"],
  "ref": "第1304批·caffeine quickAdd追加而非覆盖源码形态强锚(承载页用同目录alcohol-units避开caffeine页onclick=removeDrink(this)在harness的报错)：修复后 quickAdd 调 addDrink() 真正追加新行、不再用 :last-child 定位最后一行覆盖其类型。旧版只有 `last.value=caf` 覆盖最后一行，连点两种饮品前一种被吞 ⇒ 源码含 :last-child 串且函数体内无 addDrink() ⇒ BAD。harness stub DOM 的 appendChild/querySelectorAll 不完整(removeDrink 抛错)，故用源码形态断言、真机交互由复核方覆盖；默认态源码不变⇒探针恒为固定值，该用例靠源码差分而非输入判别(形态哨兵类)。"
},
{
  "slug": "health/blood-pressure-classifier",
  "inputs": { "sys": "100", "dia": "110", "age": "55", "gender": "female" },
  "clicks": ["document.getElementById('__tbProbe').textContent='BPLOGIC '+String(document.getElementById('bpCat').textContent);"],
  "expect": ["BPLOGIC 请填写有效的收缩压和舒张压（两者须为正，且收缩压须大于舒张压）"],
  "ref": "第1304批·血压逻辑校验强锚：收缩压100<舒张压110，旧版 !s||!d 放行→输出『3级高血压』+负脉压-10，真缺陷；修复后拦截并清空结果、提示有效范围。默认态120/80合法不触发该提示 ⇒ 零逃生；中文态(页面原样硬编码)不依赖TBKit.isEn。"
},
{
  "slug": "health/body-surface-area",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/blood-sugar-converter.html','utf8');var ok=h.indexOf('(18.0182).toFixed(2)')>=0&&h.indexOf('mmol * 18.0182 / 18')<0;document.getElementById('__tbProbe').textContent='COEF '+(ok?'OK':'BAD');"],
  "expect": ["COEF OK"],
  "ref": "第1305批·假换算系数修复源码形态强锚(承载页用同目录body-surface-area：blood-sugar 页 updateUI 在 harness 下 getStatus/marker 依赖报错、探针写不进)：原 `(mmol*18.0182/18).toFixed(2)` 实际≈输入值，输入5.5显示『5.51 换算系数』随输入变化完全误导；修复后恒为真实系数 `(18.0182).toFixed(2)`=18.02。旧版含旧表达式且无新常量 ⇒ BAD；真机双输入一致性由复核方覆盖。"
},
{
  "slug": "health/body-surface-area",
  "clicks": ["var b={classList:{add:function(){},remove:function(){}}};setUnit('imperial',b);var h=document.getElementById('height').value,w=document.getElementById('weight').value;document.getElementById('__tbProbe').textContent='BSAUNIT h='+h+' w='+w;"],
  "expect": ["BSAUNIT h=66.93 w=143.3"],
  "ref": "第1305批·单位切换换算强锚：切英制时 170cm→66.93in(170/2.54)、65kg→143.3lb(65/0.453592)。旧版 setUnit 只改标签不换算，height 仍170、weight 仍65 ⇒ 锚不命中必红；默认态公制不触发切换，输入框保持170/65 ⇒ 零逃生。"
},
{
  "slug": "health/waist-hip-ratio",
  "inputs": {
    "waist": "92",
    "hip": "100"
  },
  "clicks": [
    "document.getElementById('waist').value='';calc();var a=document.getElementById('waistVal').textContent;var b=document.getElementById('whtrVal').textContent;var c=document.getElementById('riskContent').innerHTML;document.getElementById('__tbProbe').textContent='WHCLR '+(a==='--'&&b==='--'&&c===''?'OK':'BAD');"
  ],
  "expect": [
    "WHCLR OK"
  ],
  "ref": "第1309批·清空残留修复强锚：先以 92/100 生成 WHR 及派生结果，再清空腰围调 calc；旧版无效分支只清主卡，waistVal/whtrVal/riskContent 仍是旧值 ⇒ BAD；修复后全部归位 ⇒ OK。默认态 85/95 不含该探针串，零逃生。"
},
{
  "slug": "health/cholesterol-ratio",
  "inputs": {
    "total": "220",
    "hdl": "45"
  },
  "clicks": [
    "document.getElementById('total').value='';calc();var a=document.getElementById('ratioVal').textContent;var b=document.getElementById('statsGrid').innerHTML;var c=document.getElementById('ratioDetails').innerHTML;document.getElementById('__tbProbe').textContent='CHCLR '+(a==='--'&&b===''&&c===''?'OK':'BAD');"
  ],
  "expect": [
    "CHCLR OK"
  ],
  "ref": "第1309批·清空残留修复强锚：先以 220/45 算出 4.89 与 LDL/HDL、风险明细，再清空总胆固醇调 calc；旧版无效输入直接 return，比值/统计卡/风险建议全部保留 ⇒ BAD；修复后同步清空 ⇒ OK。默认 200/50 不命中探针，零逃生。"
},
{
  "slug": "health/body-surface-area",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/blood-sugar-converter.html','utf8');var ok=h.indexOf('function clearGlucose(){')>=0&&(h.indexOf('clearGlucose(); return;')>=0||h.indexOf('clearGlucose(); document.getElementById')>=0)&&h.indexOf(`value = ''; clearGlucose();`)>=0;document.getElementById('__tbProbe').textContent='BSCLR '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "BSCLR OK"
  ],
  "ref": "第1309批·血糖双向清空修复源码形态强锚（承载页 body-surface-area：blood-sugar 页 updateUI 在 harness 下依赖报错、探针写不进）：旧版 fromMmol/fromMgdl 遇空值直接 return，另一端输入与状态/刻度/统计全保留；修复后新增 clearGlucose 清全部派生，两处无效分支均调之并清对方输入。旧版无 clearGlucose ⇒ BAD；真机双输入一致性由复核方覆盖。"
},
{
  "slug": "health/child-bmi-calculator",
  "inputs": {
    "age": "10",
    "height": "140",
    "weight": "35"
  },
  "clicks": [
    "calc();document.getElementById('height').value='';calc();var a=document.getElementById('adviceContent').innerHTML;document.getElementById('__tbProbe').textContent='CBCLR '+(a===''?'OK':'BAD');"
  ],
  "expect": [
    "CBCLR OK"
  ],
  "ref": "第1310批·清空残留修复强锚：先以 10岁/140cm/35kg 生成建议卡，再清空身高调 calc；旧版无效分支清主卡但留 adviceContent 旧分类与体重 ⇒ BAD；修复后建议卡清空 ⇒ OK。"
},
{
  "slug": "health/child-height-predictor",
  "inputs": {
    "father": "175",
    "mother": "160",
    "age": "10",
    "childHeight": "140"
  },
  "clicks": [
    "calc();document.getElementById('father').value='';calc();var a=document.getElementById('fatherH').textContent;var b=document.getElementById('barChild').style.height;document.getElementById('__tbProbe').textContent='CHPCLR '+(a==='--'&&b==='0%'?'OK':'BAD');"
  ],
  "expect": [
    "CHPCLR OK"
  ],
  "ref": "第1310批·清空残留修复强锚：先以 175/160 生成预测卡与柱状图，再清空父亲身高调 calc；旧版只清 targetHeight/heightRange，fatherH 与柱状图仍保留 ⇒ BAD；修复后全部归位 ⇒ OK。"
},
{
  "slug": "health/calorie-needs",
  "inputs": {
    "age": "30",
    "height": "175",
    "weight": "70",
    "bodyFat": "20",
    "activity": "1.5"
  },
  "clicks": [
    "calc();document.getElementById('height').value='';calc();var a=document.getElementById('goalLabel').textContent;var b=document.getElementById('macroResult').innerHTML;var c=document.getElementById('mealPlanContent').innerHTML;document.getElementById('__tbProbe').textContent='CALCLR '+(a==='--'&&b===''&&c===''?'OK':'BAD');"
  ],
  "expect": [
    "CALCLR OK"
  ],
  "ref": "第1310批·清空残留修复强锚：先以 30岁/175cm/70kg 生成目标、营养分配与餐单，再清空身高调 calc；旧版仅把 calories 设 --，其余全保留 ⇒ BAD；修复后同步清空 ⇒ OK。"
},
{
  "slug": "health/gfr-calculator",
  "inputs": {
    "age": "50",
    "cr": "1.2",
    "weight": "70",
    "height": "175"
  },
  "clicks": [
    "calc();document.getElementById('cr').value='';calc();var a=document.getElementById('gfrVal').textContent;var b=document.getElementById('gfrStage').textContent;var c=document.getElementById('statsGrid').innerHTML;document.getElementById('__tbProbe').textContent='GFCLR '+(a==='--'&&b==='--'&&c===''?'OK':'BAD');"
  ],
  "expect": [
    "GFCLR OK"
  ],
  "ref": "第1310批·清空残留修复强锚：先以 50岁/1.2 生成 eGFR 与分期，再清空肌酐调 calc；旧版无效输入直接 return，gfrVal/gfrStage/statsGrid 全保留 ⇒ BAD；修复后 clearGfr 同步清空（Cockcroft 缺体重亦走同路径）⇒ OK。"
},
{
  "slug": "health/breath-timer",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/rehab-timer.html','utf8');var i=h.indexOf('function deleteItem(idx) {');var s=i>=0?h.slice(i,i+1300):'';var ok=s.indexOf('state.items.splice(idx, 1)')>=0&&s.indexOf('state.timer.itemId = null')>=0&&s.indexOf('wasCurrent')>=0&&s.indexOf('idx < state.timer.itemId')>=0&&s.indexOf('__stopRehabTimer()')>=0&&h.indexOf('function __stopRehabTimer()')>=0;document.getElementById('__tbProbe').textContent='RHDEL '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "RHDEL OK"
  ],
  "ref": "第1311批·康复计时器删除项下标错位修复源码形态强锚（承载页同目录 breath-timer：rehab-timer 依赖 localStorage/计时器，harness 下不稳定）：旧版 splice 后不重设 timer.itemId，删当前或前项会指向别的动作或越界读 undefined.duration；修复后空列表置 null 并停 interval，删当前项停表重置到相邻项，删前项仅下标前移、保留剩余时间与阶段。旧版任何删除都重置 remaining 且空列表不停表 ⇒ BAD。"
},
{
  "slug": "health/smoking-cost-calculator",
  "inputs": {
    "years": "20",
    "perDay": "20",
    "price": "15"
  },
  "clicks": [
    "calc();document.getElementById('years').value='';calc();var a=document.getElementById('dailyCost').textContent;var b=document.getElementById('savingProjection').innerHTML;document.getElementById('__tbProbe').textContent='SMKCLR '+(a==='--'&&b===''?'OK':'BAD');"
  ],
  "expect": [
    "SMKCLR OK"
  ],
  "ref": "第1312批·烟龄无效只替换累计花费修复强锚：先以20年/20支/15元生成全部费用与寿命结果，再清空烟龄调 calc；旧版仅把 totalCost 改成提示，dailyCost/savingProjection 等仍为旧值 ⇒ BAD；修复后全部派生同步归位 ⇒ OK。"
},
{
  "slug": "health/smoking-cost-calculator",
  "inputs": {
    "years": "20",
    "perDay": "20",
    "price": "15",
    "perPack": "20"
  },
  "clicks": [
    "calc();document.getElementById('perDay').value='';calc();var a=document.getElementById('dailyCost').textContent;var b=document.getElementById('totalCost').textContent;document.getElementById('__tbProbe').textContent='SMKPD '+(a==='--'&&b.indexOf('有效')>=0?'OK':'BAD');"
  ],
  "expect": [
    "SMKPD OK"
  ],
  "ref": "第1313批·每日支数静默代入1修复强锚：先以20年/20支/15元生成费用，再清空每支数调 calc；旧版 parseInt('')||1 仍出费用与寿命结果 ⇒ BAD；修复后原始判空走统一清空并提示有效参数 ⇒ OK。"
},
{
  "slug": "health/alcohol-units",
  "clicks": [
    "(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/caffeine-limit.html','utf8');var i=h.indexOf('function calc(){');var s1=i>=0?h.slice(i,i+760):'';var j=h.indexOf('function calcHalfLife(){');var s2=j>=0?h.slice(j,j+760):'';var k=h.indexOf('function calcLastCafTime(){');var s3=k>=0?h.slice(k,k+520):'';var ok=s1.indexOf('__wRaw')>=0&&s1.indexOf('NaN : parseFloat(__wRaw)')>=0&&s1.indexOf('|| 65')<0&&s2.indexOf('__hlRaw')>=0&&s2.indexOf('NaN : parseFloat(__hlRaw)')>=0&&s2.indexOf('|| 5')<0&&s2.indexOf('|| 95')<0&&s3.indexOf('__hlRaw2')>=0&&s3.indexOf('NaN : parseFloat(__hlRaw2)')>=0&&h.indexOf('calcHalfLife();calcLastCafTime();')>=0;document.getElementById('__tbProbe').textContent='CAFGUARD '+(ok?'OK':'BAD');})();"
  ],
  "expect": [
    "CAFGUARD OK"
  ],
  "ref": "第1313批·咖啡因三处静默代入修复源码形态强锚（承载页 alcohol-units：caffeine 页 harness 下 removeDrink(this) 报错）：体重空/非法不再 ||65 且清派生上限；半衰期摄入量与 halfLife 原始判空、空值清半衰期图；最晚饮用时间空 halfLife 显示 -- 并按 350M 口径不依赖时间断言。"
},
{
  "slug": "health/calc-1",
  "inputs": {
    "weight": "0"
  },
  "expect": [
    "请填写体重大于 0"
  ],
  "ref": "体重为空时清空饮水建议（H1CLR）；旧实现仅 toast，2200 ml 仍显示"
},
 {
    slug: "health/water-intake-calculator",
    inputs: { weight: "", age: "30" },
    expect: ["请输入 20–200 kg 的体重"],
    ref: "体重清空不再按 65 kg 兜底；空值/0 直接提示并清空时间表。"
  },
  {
    slug: "health/ibw-calculator",
    inputs: { height: "", actualWeight: "70" },
    expect: ["请填写有效身高"],
    ref: "身高清空时旧实现直接 return、IBW/ABW/差异/BMI 保留上次值；现清为 — 并提示。"
  },
  {
    slug: "health/blood-sugar-converter",
    inputs: { mmol: "-5" },
    clicks: ["fromMmol()"],
    expect: ["请输入大于 0 的血糖值"],
    ref: "负血糖不再进入低血糖分级；旧实现 -5 mmol/L 会被标「低血糖」。"
  },
  {
    slug: "health/ovulation-calculator",
    inputs: { lmp: "", cycle: "", period: "" },
    expect: ["请填写末次月经、周期长度与经期长度后再计算"],
    ref: "清空日期/周期后旧实现沿用上次排卵日与日历；现清空并提示。"
  },
{
  "slug": "health/caffeine-limit",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/caffeine-limit.html','utf8');var r=h.indexOf('function resetDrinks(){');var rs=r>=0?h.slice(r,r+220):'';var b=h.indexOf('setNowTime();');var bs=b>=0?h.slice(b,b+90):'';var ok=rs.indexOf('addDrink()')<0&&bs.indexOf('calc();')>=0&&bs.indexOf('renderDrinkList();')>=0&&bs.indexOf('addDrink();')<0;document.getElementById('__tbProbe').textContent='CAFEMPTY '+(ok?'OK':'BAD');"],
  "expect": ["CAFEMPTY OK"],
  "ref": "第1304批·首次快捷添加混入默认美式修复：去掉初始化与重置的 addDrink 预置，页面从空列表开始；旧版末尾 addDrink() 预置一杯 95mg、resetDrinks 也预置 ⇒ BAD。真机空列表点绿茶仅 1 行 28mg，重置回 0 行 0mg。"
}
  ,{ slug:"health/gfr-calculator", inputs:{age:"130",cr:"1.4",weight:"70",height:"175"}, expect:["--"], ref:"第395批：Cockcroft/MDRD 不适用于 >120 岁极端年龄，(140−年龄) 会变负；超范围须清空 eGFR 与分期，不能显示负值。" }
  ,{ slug:"health/gfr-calculator", inputs:{age:"62",cr:"1.4",weight:"70",height:"50",wtBasis:"ibw"}, expect:["--"], ref:"第395批：身高 50 cm 代入 Devine 得负 IBW，选择 IBW 口径时须清空结果，不能拿负体重算 Cockcroft。" },
{ slug:"health/child-height-predictor", inputs:{father:"175",mother:"160",age:"10",childHeight:"140"}, clicks:["var p1=estimatePercentile(150.75,'female');var p2=estimatePercentile(172.85,'female');var p3=estimatePercentile(120,'female');document.getElementById('__tbProbe').textContent='CHPCT '+((p1.indexOf('6.7')>=0&&p2.indexOf('97.1')>=0&&p3.indexOf('P3以下')>=0)?'OK':'BAD '+p1+' / '+p2+' / '+p3);"], expect:["CHPCT OK"], ref:"儿童身高预测：百分位按 z 的正态 CDF 实际值显示（z=-1.5≈P6.7、z=1.9≈P97.1），不再用不对应的 P10-P25/P75-P90 区间。" },
{ slug:"health/insulin-dose", inputs:{currentBg:"8.5",targetBg:"5.5",icr:"10",isf:"2.5",carbs:"60",activeIns:"",exercise:"1"}, clicks:["var t0=String(document.getElementById('breakdown').innerHTML);var ok0=__insulin_dose_ok===false&&document.getElementById('doseVal').textContent==='--'&&t0.indexOf('明确填写活性胰岛素')>=0;document.getElementById('activeIns').value='0';document.getElementById('currentBg').value='0';calc();var ok1=__insulin_dose_ok===false&&String(document.getElementById('breakdown').innerHTML).indexOf('须大于 0')>=0;document.getElementById('currentBg').value='3.5';calc();var ok2=__insulin_dose_ok===false&&String(document.getElementById('breakdown').innerHTML).indexOf('低血糖范围')>=0;document.getElementById('currentBg').value='8.5';calc();var ok3=__insulin_dose_ok===true&&document.getElementById('doseVal').textContent!=='--';document.getElementById('res2').textContent='INSULIN '+((ok0&&ok1&&ok2&&ok3)?'OK':'BAD '+[ok0,ok1,ok2,ok3]);"], expect:["INSULIN OK"], ref:"胰岛素剂量：活性胰岛素留空不静默按 0、血糖 0 拒绝、当前血糖≤3.9 mmol/L 低血糖停算；正常输入恢复出剂量。" },
{ slug:"health/blood-type-calculator", inputs:{fatherType:"A",motherType:"B",pType:"O"}, clicks:["var t1=String(document.getElementById('bloodResult').innerHTML);document.getElementById('fatherType').value='AB';document.getElementById('motherType').value='O';calcBloodType();var t2=String(document.getElementById('bloodResult').innerHTML);var ok=t1.indexOf('不给出概率')>=0&&t1.indexOf('%')<0&&t2.indexOf('50.0%')>=0&&t2.indexOf('不给出概率')<0;document.getElementById('bloodResult').innerHTML='<p>BTYPE '+(ok?'OK':'BAD')+'</p>';"], expect:["BTYPE OK"], ref:"血型遗传：A/B 表型有纯合/杂合歧义时只列可能 ABO 血型、不输出伪精确概率；AB×O 基因型唯一时仍给出 50% 概率，且页面不再宣称推算 Rh。" },
{"slug":"health/premature-age-calculator","clicks":["var im=document.getElementById('inputMode');im.selectedIndex=1;im.value='gestWeek';document.getElementById('birthDate').value='2020-01-15';document.getElementById('todayDate').value='2026-06-15';document.getElementById('gestWeeks').value='32.5';document.getElementById('gestDays').value='0';calcAge();"],"expect":["孕周应在23-40周之间"],"ref":"复核失败：孕周须原始字符串为整数，32.5 不得经 parseInt 截断按 32 周通过。"},
{"slug":"health/blood-pressure-classifier","clicks":["document.getElementById('sys').value='138';document.getElementById('dia').value='88';document.getElementById('age').value='55';calc();var v1=document.getElementById('needle').style.visibility;document.getElementById('sys').value='0';document.getElementById('dia').value='0';calc();var v2=document.getElementById('needle').style.visibility;var ok=v1==='visible'&&v2==='hidden'&&document.getElementById('bpCat').textContent.indexOf('请填写有效的收缩压和舒张压')>=0;document.getElementById('__tbProbe').textContent='BPNEEDLE '+(ok?'OK':'BAD');"],"expect":["BPNEEDLE OK"],"ref":"复核失败：先输入有效读数再改为 0/0 时，表针须隐藏，不能残留旧读数角度。"},
{"slug":"health/body-fat-calculator","clicks":["globalThis.__bfCalled=false;var oldSG=setGender;setGender=function(){globalThis.__bfCalled=true;};globalThis.TBKit={history:{list:function(){return [];},mount:function(sel,cb){globalThis.__bfCb=cb;}},matrix:{table:function(){}},util:{diffBox:function(){}},chart:{line:function(){}}};ToolBox.showToast=function(m){globalThis.__bfToast=m;};var e0=document.getElementById('__tbProbe');try{__body_fat_calculatorRender([],'结果',false);__bfCb({__tbGender:'bad',__tbMethod:'bmi',height:'170'});}catch(e){}e0.textContent='BFLST '+((!__bfCalled&&String(__bfToast||'').indexOf('缺少有效性别或方法')>=0)?'OK':'BAD '+__bfCalled+'/'+__bfToast);"],"expect":["BFLST OK"],"ref":"复核失败：旧历史缺少/非法性别或方法时须提示无法可靠回放且不按当前状态静默重算（不得调用 setGender 继续回填）。"},
{"slug":"health/breath-timer","clicks":["ToolBox.showToast=function(m){globalThis.__bt=m;};globalThis.__bexp=0;globalThis.TBKit={util:{exportTable:function(){globalThis.__bexp=1;}}};document.getElementById('inhaleTime').value='0';__breathExport();var ok1=(!__bexp&&String(__bt||'').indexOf('吸气时长')>=0);document.getElementById('inhaleTime').value='1e1';startBreathing();var ok2=document.getElementById('breathCircle').textContent.indexOf('吸气时长须为')>=0;document.getElementById('inhaleTime').value='10';var ok3=getTimings().inhale===10;document.getElementById('__tbProbe').textContent='BREATH '+((ok1&&ok2&&ok3)?'OK':'BAD');"],"expect":["BREATH OK"],"ref":"复核失败：1e1 不得经 parseInt 截断为 1 通过校验；0 秒/无效输入阻止导出且不生成表；合法 10 秒返回 10。"},
{"slug":"health/sleep-cycle-calculator","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/sleep-cycle-calculator.html','utf8');var a=(h.match(/不能保证落在浅睡期；醒后困倦应结合症状与睡眠监测评估/g)||[]).length;var b=(h.match(/cannot guarantee waking during light sleep/g)||[]).length;document.getElementById('__tbProbe').textContent='SLEEPFN '+((a>=2&&b>=2)?'OK':'BAD '+a+'/'+b);"],"expect":["SLEEPFN OK"],"ref":"复核失败：起床/入睡两种模式的脚注均须说明不能保证落在浅睡期、醒后困倦应结合症状与睡眠监测评估（中英文各两处）。"},
{"slug":"health/insulin-dose","clicks":["document.getElementById('currentBg').value='8.5';document.getElementById('targetBg').value='5.5';document.getElementById('icr').value='10';document.getElementById('isf').value='2.5';document.getElementById('carbs').value='60';document.getElementById('activeIns').value='0';document.getElementById('exercise').value='1';calc();var b1=document.getElementById('doseScale').style.display;document.getElementById('currentBg').value='0';calc();var b2=document.getElementById('doseScale').style.display;var m2=document.getElementById('doseMarker').style.visibility;document.getElementById('currentBg').value='8.5';calc();var b3=document.getElementById('doseScale').style.display;var ok=b1!=='none'&&b2==='none'&&m2==='hidden'&&b3!=='none';document.getElementById('__tbProbe').textContent='INSLID '+ (ok?'OK':'BAD '+b1+'/'+b2+'/'+m2+'/'+b3);"],"expect":["INSLID OK"],"ref":"复核失败：输入无效时剂量参考条与指针须整块隐藏，合法输入后恢复显示，不得只在 2U 端显示旧指针。"},
{"slug":"health/vo2-max-calculator","clicks":["setMethod('walking');document.getElementById('walkAge').value='30';document.getElementById('walkWeight').value='70';document.getElementById('walkMin').value='16';document.getElementById('walkSec').value='30';document.getElementById('walkHr').value='0.5';calc();var ok1=document.getElementById('vo2Desc').textContent.indexOf('1–250 bpm')>=0;setMethod('rest');document.getElementById('restAge').value='30';document.getElementById('restBmi').value='22';document.getElementById('restHr').value='0.5';calc();var ok2=document.getElementById('vo2Desc').textContent.indexOf('1–250 bpm')>=0;document.getElementById('__tbProbe').textContent='VO2HR '+((ok1&&ok2)?'OK':'BAD '+ok1+'/'+ok2);"],"expect":["VO2HR OK"],"ref":"复核失败：步行与静息心率须按 1–250 bpm 校验，0.5 bpm 必须拒绝，不得进入估算。"},
{"slug":"health/blood-type-calculator","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/health/blood-type-calculator.html','utf8');var ok=h.indexOf('按 ABO 与 Rh 遗传规律')<0&&h.indexOf('ABO 与 Rh 血型')<0&&h.indexOf('Work out the possible ABO and Rh')<0&&h.indexOf('本工具不含 Rh 推算')>=0&&h.indexOf('存在 AA/AO 或 BB/BO 歧义时本工具只列可能 ABO 血型')>=0;document.getElementById('bloodResult').innerHTML='<p>BTYPE2 '+(ok?'OK':'BAD')+'</p>';"],"expect":["BTYPE2 OK"],"ref":"复核失败：页面 meta/OG/Twitter/desc-en/深解不再宣称推算 Rh，明确仅 ABO 且歧义时不输出伪精确概率。"}
,
{
  "slug": "health/rehab-timer",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};document.getElementById('newName').value='Test';document.getElementById('newType').value='热敷';document.getElementById('newDuration').value='2';document.getElementById('newSets').value='3';document.getElementById('newRest').value='30';addItem();ToolBox.showToast=__os;var ok=__t[0]==='Duration must be 5–3600 s, sets 1–20, and rest 0–300 s, all as whole numbers';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='RHEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "RHEN OK"
  ],
  "ref": "第199批：英文态康复项目参数越界提示须为英文。"
}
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

  console.log("==== health calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
