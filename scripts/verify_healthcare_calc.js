#!/usr/bin/env node
/**
 * 第 23 道门禁：healthcare 分类计算正确性验证（35 个工具 / 35 个用例）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 用法: node scripts/verify_healthcare_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
globalThis.__tbFs = fs;
const path = require("path");

// 425 复核失败：指南正文曾套用通用统计模板，与三列收支汇总工具不符。
function analysisReportCostGuideChecks() {
  const read = (...parts) => fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
  const guide = read("guides", "analysis-report-cost-guide.html");
  const tool = read("tools", "healthcare", "analysis-report-cost.html");
  const en = JSON.parse(read("i18n", "guides", "analysis-report-cost-guide.json")).map || {};
  const ldBlocks = [...guide.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const jsonLd = ldBlocks.find((b) => /"@type"\s*:\s*"FAQPage"/.test(b)) || "";
  const visibleFaq = [...guide.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]);
  const ldFaq = [...jsonLd.matchAll(/"name":\s*"([^"]+)"/g)].map((m) => m[1]);
  const stale = ["均值 x̄", "方差 σ²", "质量月报", "方差用 n", "中位数 = 排序后"];
  return [
    {
      name: "财务指南已清除通用统计模板口径",
      ok: stale.every((s) => guide.indexOf(s) < 0 && !Object.keys(en).some((k) => k.indexOf(s) >= 0)),
    },
    {
      name: "财务指南正文按科室收支三列口径",
      ok: guide.indexOf("结余 = 收入 − 成本") >= 0
        && guide.indexOf("科室盈亏盘点") >= 0
        && guide.indexOf("收入为 0 的科室怎么处理？") >= 0
        && tool.indexOf("成本率") >= 0 && tool.indexOf("结余率") >= 0,
    },
    {
      name: "结构化 FAQ 与可见 FAQ 逐字一致",
      ok: ldFaq.length === visibleFaq.length && visibleFaq.length > 0
        && visibleFaq.every((q, i) => q === ldFaq[i]),
    },
    {
      name: "英文映射覆盖新正文且无旧统计键",
      ok: !!en["财务（成本/利润/报表）分析使用指南"]
        && !!en["：内科,100,70 与 外科,80,90 ⇒ 收入合计 180.00、成本合计 160.00、结余 +20.00、全院成本率 88.89%、结余率 +11.11%；结余最高为内科（+30.00），亏损科室 1 个（外科 −10.00）。若两科室均为 100,100，则结余 0.00、结余率 0.00%、亏损科室 0 个。"]
        && stale.every((s) => !Object.keys(en).some((k) => k.indexOf(s) >= 0)),
    },
  ];
}

const CASES = [
  // ---------- 儿科给药与剂量 ----------
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "80", dose: "15", conc: "32" },
    expect: ["单次药量： 31.3", "已按 1000 mg 封顶"],
    ref: "体重+单次双封顶：80 kg×15 mg/kg = 1200 mg，超过成人单次极量 1000 mg ⇒ 单次按 1000 mg 封顶 = 31.25 → 31.3 mL；日总量上限 min(80×60=4800, 4000)=4000 mg，故日上限 = floor(4000/1000)=4 次。修复前未做单次封顶，输出 37.5 mL/1200 mg 且日上限 3 次（超过成人单次极量）。默认 15kg/15mg/kg 为 7.0 mL，两锚均不命中。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "20", dose: "10", conc: "32" },
    expect: ["单次药量： 6.3"],
    ref: "单次液量 = 20×10÷32 = 6.25 → 6.3 mL；日上限次数 = ⌊20×60÷32÷6.25⌋ = 6。⚠ 原锚裸「6.3」被 03-47 新增 refWeightBox 静态提示「16.3 kg」子串误伤（默认态命中→逃生项），改「单次药量： 6.3」派生串（默认 7.0 不含）。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "20", dose: "5", conc: "32" },
    expect: ["对乙酰氨基酚单次剂量须在 10–15 mg/kg 范围内"],
    ref: "卡4 复核：页面说明书写明 ≥3 月龄单次 10–15 mg/kg，旧实现未限制剂量范围，dose=5 仍输出日上限次数；现越界即停算并提示，不再给出给药量。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "20", dose: "12", conc: "32" },
    expect: ["日上限次： 5 次"],
    ref: "每日上限按对乙酰氨基酚 60 mg/kg/d 反推：日总量上限 = 20×60 = 1200 mg，单次 20×12 = 240 mg ⇒ ⌊1200÷240⌋ = 5 次（旧实现按 75 mg/kg 得 ⌊1500÷240⌋ = 6 次，超过现行上限）。默认 15kg/15mg/kg 输出「日上限次：4 次」，与本用例零交集。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "20", dose: "10", conc: "32", liver: "c" },
    expect: ["Child-Pugh C 级肝功能不全：对乙酰氨基酚以肝清除为主，应避免使用"],
    ref: "drug-dosing 模板铺开（03-47）：肝功能 C 级红字警示（对乙酰氨基酚肝清除为主）。默认 liver=normal 无该串 ⇒ 判别力成立。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "15", dose: "80", conc: "32" },
    expect: ["对乙酰氨基酚单次剂量须在 10–15 mg/kg 范围内"],
    ref: "卡4 复核：dose=80 mg/kg 远超页面所述 10–15 mg/kg 单次范围，旧实现仍输出 1000 mg 封顶与超日上限提示；现按范围守卫直接拒绝，不输出任何给药体积。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "5", age: "0.17", dose: "15", conc: "32" },
    expect: ["3 月龄以下婴儿发热应及时就医"],
    ref: "D-N16（2026-11-16）：年龄输入曾只调用 updateWeightHint()，不触发 calc()，先按默认 4 岁算出剂量后再改年龄会保留旧结果。现 oninput 同时调用 calc()，0.17 岁（≈2 月龄）立即出现就医警示。默认 age=4 ⇒ 不命中。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "20", dose: "10", conc: "32" },
    expect: ["当前体重偏差 23%"],
    ref: "WHO P50 中位体重核对：age 默认 4 岁/男 P50=16.3 kg，|20−16.3|÷16.3=22.7%→toFixed(0)=23%。默认 weight=15 偏差 8% ⇒ 随注入变化、零交集。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "6", dose: "15", conc: "32", age: "0.15" },
    expect: ["3 月龄以下婴儿发热应及时就医，不建议自行使用退热药"],
    ref: "D-N16：age=0.15 岁 = 1.8 月龄，＜3 月龄 ⇒ 拒绝计算并提示就医；旧实现年龄只读不分支、仍输出 2.8 mL，默认 age=4 岁也不含该提示 ⇒ 零命中。",
  },
  {
    slug: "healthcare/antipyretic-dose",
    inputs: { weight: "6", dose: "15", conc: "32", age: "0.4" },
    expect: ["6 月龄及以下婴儿用药需医师评估，请遵医嘱。"],
    ref: "D-N16：age=0.4 岁 = 4.8 月龄 ⇒ 仍计算单次 2.8 mL，并追加 ≤6 月龄医师评估提示；默认 4 岁无该提示 ⇒ 强判别。",
  },
  {
    slug: "healthcare/healthcare",
    inputs: { adult_dose: "500", child_weight: "100", adult_weight: "70", max_factor: "1" },
    expect: ["受限剂量： 500.00"],
    ref: "按体重 = 500×(100÷70) = 714.29 mg；受限 = min(714.29, 500×1) = 500.00 mg（最大倍数 ≥1，成人剂量封顶生效）；比例 = 100÷70×100 = 142.86%。默认 500/20/70/2 → 受限 142.86，注入失败即不命中。",
  },
  {
    slug: "healthcare/healthcare",
    inputs: { adult_dose: "500", child_weight: "20", adult_weight: "70", max_factor: "0" },
    expect: ["最大倍数限制须 ≥ 1"],
    ref: "D-N6：max_factor=0 时旧实现受限剂量 = min(142.86, 500×0) = 0.00 mg，静默输出 0 剂量。修复后 <1 拒绝计算并提示「最大倍数限制须 ≥ 1」，不再输出 0 mg；默认 max_factor=2 正常计算，不含该提示 ⇒ 判别力成立。",
  },
  {
    slug: "healthcare/healthcare",
    inputs: { adult_dose: "0", child_weight: "20", adult_weight: "70", max_factor: "2" },
    expect: ["成人剂量须大于 0 mg"],
    ref: "D-N6（0 值分支）：成人剂量填 0 时旧实现输出「按体重剂量 0.00 / 受限剂量 0.00 mg」，既无意义又静默；修复后拒绝计算并提示。默认 500 mg 正常，不含该串 ⇒ 零命中。",
  },
  {
    slug: "healthcare/bsa-calculator",
    inputs: { weight: "8", height: "70", age: "0" },
    expect: ["BSA： 0.400", "所用公式： Haycock"],
    ref: "D-N30 0 岁分支：Haycock = 0.024265×8^0.5378×70^0.3964 = 0.400 m²；旧条件 age>0 把 0 岁排除，走 DuBois 0.007184×8^0.425×70^0.725 = 0.386 并标「成人，≥18 岁」。默认 65kg/170cm/30 岁 ⇒ 1.754/DuBois，不命中。",
  },
  {
    slug: "healthcare/weight-dosage",
    inputs: { weight: "18", mgkg: "12", freq: "3" },
    expect: ["216.0", "72.0"],
    ref: "日剂量 = 18×12 = 216 mg/天；单次 = 216÷3 = 72 mg/次",
  },

  // ---------- 评分类 ----------
  {
    slug: "healthcare/apgar",
    inputs: { appearance: "2", pulse: "2", grimace: "1", activity: "2", respiration: "2" },
    expect: ["9"],
    ref: "Apgar = 2+2+1+2+2 = 9 分（7–10 为正常）",
  },
  {
    slug: "healthcare/chads-vasc",
    inputs: { c: "1", h: "1", d: "0", s: "0", v: "1", sex_f: "0", ageBand: "0" },
    expect: ["3", "高危"],
    ref: "CHA₂DS₂-VASc = 心衰1 + 高血压1 + 血管病1 = 3 分 → 高危；年龄 <65 不计分。危险因素由是/否下拉选择，年龄三档互斥。",
  },
  {
    slug: "healthcare/morse",
    inputs: { hist: "0", sec_diag: "15", aid: "0", iv: "20", gait: "10", mental: "15" },
    expect: ["60"],
    ref: "Morse = 0+15+0+20+10+15 = 60 → >50 高风险",
  },
  {
    slug: "healthcare/nrs2002",
    inputs: { bmi: "3", weight_loss: "1", intake: "2", severity: "2", age70: "0" },
    expect: ["营养受损评分： 3 分 总分： 5 分"],
    ref: "营养受损 = max(3,1,2) = 3（修复前三项相加得 6）；总分 = 3+2+0 = 5（修复前 8）；≥3 → 存在营养风险。默认 1/1/1/2/1 得 1/4，不命中；不锚「存在营养风险： 是」，默认 4 分同样为「是」，会逃生。",
  },
  {
    slug: "healthcare/nrs2002",
    inputs: { bmi: "5", weight_loss: "0", intake: "0", severity: "0", age70: "0" },
    expect: ["请为每项输入 0–3 的整数分值，不能留空或超出范围"],
    ref: "越界拒绝：bmi=5 超出 0–3，直接提示并清空结果（不再静默限幅）；默认 1/1/1/2/1 合法，不出现该提示。",
  },
  {
    slug: "healthcare/wells",
    inputs: { dvt: "1", pe: "1", hr: "0", imm: "1", dvt_hist: "0", hem: "1", cancer: "0" },
    expect: ["评分： 8.5 分"],
    ref: "卡12 复核：Wells 各项只允许 0/1，权重由公式乘以 3/1.5/1；有效二元输入 1/1/0/1/0/1/0 = 3+3+0+1.5+0+1+0 = 8.5（半分保留），>6 高度；默认 7.5 → 8.5 零交集。",
  },
  {
    slug: "healthcare/checker-manager",
    inputs: { s0: "10", s1: "10", s2: "10", s3: "10", s4: "10", s5: "10", s6: "10", s7: "10", temp: "22", humid: "50" },
    expect: ["100.0"],
    ref: "总分 = 8×10 = 80，达标率 = 80÷80×100 = 100.0%",
  },

  // ---------- 血压与循环 ----------
  {
    slug: "healthcare/blood-pressure-grade",
    inputs: { sys: "130", dia: "85" },
    expect: ["脉压： 45 mmHg"],
    ref: "脉压 = 130−85 = 45 mmHg；收缩压 130/舒张压 85 属中国指南正常高值（修复前误判「3 等级」）。默认 120/80 同判正常高值但脉压 40，不命中；不锚「分级： 正常高值」，默认态同样命中会逃生。",
  },
  {
    slug: "healthcare/blood-pressure-grade",
    inputs: { sys: "140", dia: "90" },
    expect: ["脉压： 50 mmHg", "分级： 1 级高血压"],
    ref: "脉压 = 140−90 = 50 mmHg；收缩压 140 且舒张压 90 → 1 级高血压（修复前误判「4 等级」）。默认 120/80 为正常高值，不命中。",
  },
  {
    slug: "healthcare/blood-pressure-grade",
    inputs: { sys: "80", dia: "120" },
    expect: ["收缩压须大于舒张压"],
    ref: "收缩压 80 < 舒张压 120，物理上不可能 → 拒绝计算并提示（修复前输出「5 等级、脉压 −40」）。默认 120/80 有效，不命中。",
  },
  {
    slug: "healthcare/map",
    inputs: { sbp: "135", dbp: "85", hr: "70" },
    expect: ["101.7", "50"],
    ref: "MAP = 85 + (135−85)÷3 = 85 + 16.667 = 101.7 mmHg；脉压 = 50；≥70 判为正常",
  },
  {
    slug: "healthcare/qtc",
    inputs: { qt: "420", hr: "50", formula: "1" },
    expect: ["383.4"],
    ref: "RR = 60÷50 = 1.2 s；Bazett（下拉默认）= 420÷√1.2 = 420÷1.09545 = 383.4 ms；性别默认男 ⇒ 上限 450 ms、判未延长。",
  },
  {
    slug: "healthcare/qtc",
    inputs: { qt: "500", hr: "50", formula: "1" },
    expect: ["判定： 延长", "456.4"],
    ref: "D-N33：QT=500、HR=50、Bazett：RR=1.2，QTc=500÷√1.2=456.4 ms，超过男上限 450 ⇒ 判「延长」；默认 400/75 得 447.2/未延长，注入后不再命中默认串。",
  },

  // ---------- 体成分与代谢 ----------
  {
    slug: "healthcare/bmi-calculator",
    inputs: { height: "175", weight: "70", waist: "80", targetWeight: "65" },
    expect: ["22.9"],
    ref: "BMI = 70 ÷ 1.75² = 70 ÷ 3.0625 = 22.857 → 22.9 kg/m²",
  },
  {
    slug: "healthcare/bmi-calculator",
    inputs: { height: "175", weight: "" },
    expect: ["请输入身高和体重"],
    ref: "空值守卫：体重留空时主结果提示「请输入身高和体重」，理想体重/健康建议等依赖结果一并清除、不沿用旧数据；默认有效态不显示该提示。",
  },
  {
    slug: "healthcare/bmr-calculator",
    inputs: { weight: "80", height: "175", age: "30", sex: "1" },
    expect: ["1749"],
    ref: "Mifflin-St Jeor（男）= 10×80 + 6.25×175 − 5×30 + 5 = 800 + 1093.75 − 150 + 5 = 1748.75 → 1749 kcal/天",
  },
  {
    slug: "healthcare/body-fat-estimator",
    inputs: { weight: "70", height: "175", age: "30", sex: "1" },
    expect: ["22.9", "18.1"],
    ref: "BMI = 70÷1.75² = 22.857；体脂率 = 1.2×22.857 + 0.23×30 − 10.8 − 5.4 = 27.43 + 6.9 − 16.2 = 18.13 → 18.1%",
  },
  {
    slug: "healthcare/bsa-calculator",
    inputs: { weight: "70", height: "175", age: "30" },
    expect: ["1.848"],
    ref: "Du Bois = 0.007184 × 70^0.425 × 175^0.725 = 0.007184 × 6.0843 × 42.284 = 1.848 m²",
  },
  {
    slug: "healthcare/bsa-calculator",
    inputs: { weight: "10", height: "80", age: "2" },
    expect: ["BSA： 0.476", "所用公式： Haycock"],
    ref: "D-N30：2 岁 10kg/80cm ⇒ Haycock = 0.024265×10^0.5378×80^0.3964 = 0.476 m²；旧实现忽略年龄、恒用 DuBois 得 0.458，且页内无公式标签 ⇒ 默认成人 1.754/DuBois 亦不命中。",
  },
  {
    slug: "healthcare/ibw",
    inputs: { height: "175", sex: "1" },
    expect: ["70.6", "77.6", "63.5"],
    ref: "Devine（男）= 50 + 0.91×(175−152.4) = 50 + 20.566 = 70.6 kg；上限 ×1.1 = 77.6；下限 ×0.9 = 63.5",
  },
  {
    slug: "healthcare/map",
    inputs: { sbp: "180", dbp: "120", hr: "90" },
    expect: ["MAP： 140.0", "偏高（需排查）"],
    ref: "D-N34 高值分级：MAP = 120 + (180−120)/3 = 140.0；旧实现 m≥70 一律「正常」，现 ≥100 判「偏高（需排查）」。默认 120/80 ⇒ 93.3 正常，不命中。",
  },
  {
    slug: "healthcare/map",
    inputs: { sbp: "90", dbp: "40", hr: "110" },
    expect: ["MAP： 56.7", "偏低", "心率： 110 次/分"],
    ref: "D-N34 低值 + 心率展示：90/40 ⇒ MAP = 40 + 50/3 = 56.7、脉压 50.0 ⇒ 偏低；心率 110 仅记录不参与公式，避免字段读入后成为死输入。",
  },
  {
    slug: "healthcare/map",
    inputs: { sbp: "80", dbp: "120" },
    expect: ["舒张压不得高于收缩压"],
    ref: "D-N34 顺序守卫：舒张压 120 > 收缩压 80 ⇒ 拒绝计算，不输出负脉压与错误分级。",
  },
  {
    slug: "healthcare/ideal-weight",
    inputs: { height: "180", sex: "0" },
    expect: ["70.5"],
    ref: "D-N35 Devine（女 180 cm）= 45.5 + 2.3×(180/2.54−60) = 45.5 + 2.3×10.866 = 70.5 kg；默认 170/男 ⇒ 65.9，不命中。",
  },
  {
    slug: "healthcare/ideal-weight",
    inputs: { height: "150", sex: "1" },
    expect: ["身高需 ≥ 152.4 cm"],
    ref: "D-N35 身高守卫：150 cm 低于 5 英尺 ⇒ 拒绝并提示改用儿科/专用公式；旧实现输出 Devine 50+2.3×(−0.94)=47.8 并继续渲染。",
  },
  {
    slug: "healthcare/ibw",
    inputs: { height: "100", sex: "0" },
    expect: ["公式不适用于此身高范围"],
    ref: "D-N28 负值守卫：女性 100 cm ⇒ 45.5 + 0.91×(100−152.4) = −2.2 kg；旧实现输出 IBW −2.2、上限 −2.4、下限 −2.0。修复后拒绝并提示公式不适用。默认 170/男 ⇒ 66.0 kg 正常，不含该串。",
  },
  {
    slug: "healthcare/ibw",
    inputs: { height: "148", sex: "1" },
    expect: ["身高低于 150 cm"],
    ref: "D-N28 低身高提示：男 148 cm ⇒ 50 + 0.91×(148−152.4) = 46.0 kg（正值但偏低），追加 Devine 适用范围提示；默认 170 cm 不命中。",
  },
  {
    slug: "healthcare/ibw",
    inputs: { height: "170", sex: "1", tbw: "100" },
    expect: ["校正体重 ABW： 79.6", "（IBW + 0.4 × (实际体重 − IBW)）"],
    ref: "ABW = IBW + 0.4×(TBW−IBW)：170 cm 男 IBW = 50 + 0.91×17.6 = 66.016；TBW 100 kg ⇒ 66.016 + 0.4×(100−66.016) = 79.6096 → 79.6。默认态（170 cm 男、TBW 留空）不输出 ABW 行 ⇒ 两条均不命中（不复用默认就有的「IBW 66.0」串）。",
  },
  {
    slug: "healthcare/ideal-weight",
    inputs: { height: "175", sex: "1" },
    expect: ["Devine）： 70.5", "Hamwi： 72.0", "Robinson： 68.9"],
    ref: "175 cm 男性，in=68.8976、超出 8.8976 英寸：Devine = 50+2.3×8.8976 = 70.46 ⇒ 70.5；Hamwi = 48+2.7×8.8976 = 72.02 ⇒ 72.0；Miller = 56.2+1.41×8.8976 = 68.75 ⇒ 68.7；Robinson = 52+1.9×8.8976 = 68.91 ⇒ 68.9。默认态 170 cm 男性为 65.9 / 66.9 / 64.9 / 64.8，均不命中。旧用例只锚 Devine 单值，已随四公式实现更新。"
  },
  {
    slug: "healthcare/healthcare-5",
    inputs: { weight: "65", activity: "1.2", goal: "1.5" },
    expect: ["62.4", "93.6", "31.2"],
    ref: "维持 = 65×0.8×1.2 = 62.4 g；目标 = 62.4×1.5 = 93.6 g（1.44 g/kg/日）；每餐 = 93.6÷3 = 31.2 g（D-N36 由四餐改三餐，与引据「宜分三餐均匀摄入」一致）",
  },
  {
    slug: "healthcare/healthcare-5",
    inputs: { weight: "70", activity: "1", goal: "0.8" },
    expect: ["44.8", "14.9", "低于 WHO/FAO/UNU 成人最低 0.8 g/kg/日"],
    ref: "D-N36 低蛋白提示：70×0.8×1 = 56.0；×0.8 = 44.8 g；÷3 = 14.9 g；折合 0.64 g/kg/日 <0.8 ⇒ 红字提示。旧实现静默输出 0.64 g/kg 的「减脂」方案。默认 1.2/1.2 ⇒ 1.152 g/kg，不命中。",
  },
  {
    slug: "healthcare/healthcare-5",
    inputs: { weight: "70", activity: "0.5", goal: "1.2" },
    expect: ["活动系数 1–2.5"],
    ref: "D-N36 白名单：活动系数 0.5 越界 ⇒ 拒绝并提示常用范围，不再输出减半的蛋白质需求。",
  },
  {
    slug: "healthcare/blood-pressure-grade",
    inputs: { sys: "145", dia: "85" },
    expect: ["单纯收缩期高血压", "脉压： 60"],
    ref: "D-N48 分级：145/85 ⇒ 收缩压 ≥140 且舒张压 <90 ⇒ 单纯收缩期高血压；脉压 60。旧实现默认 120/80 输出「3 等级」，现为「正常高值」。",
  },
  {
    slug: "healthcare/blood-pressure-grade",
    inputs: { sys: "185", dia: "115" },
    expect: ["3 级高血压"],
    ref: "D-N48 高值分支：185/115 ⇒ 收缩压 ≥180 或舒张压 ≥110 ⇒ 3 级高血压。",
  },
  {
    slug: "healthcare/blood-pressure-grade",
    inputs: { sys: "80", dia: "120" },
    expect: ["收缩压须大于舒张压"],
    ref: "D-N48 顺序守卫：舒张压 120 > 收缩压 80 ⇒ 拒绝计算，不输出负脉压。",
  },
  {
    slug: "healthcare/healthcare-4",
    inputs: { dyspnea: "0", rest: "0", limits: "1" },
    expect: ["NYHA 分级： 3 级", "答案存在矛盾"],
    ref: "D-N50 矛盾守卫：勾「活动明显受限」但气短为 0 ⇒ 判 3 级并红字提示复核；旧实现判 I 级无症状。默认 1/0/0 走 II 级，不命中。",
  },
  {
    slug: "healthcare/healthcare-4",
    inputs: { dyspnea: "", rest: "", limits: "" },
    expect: ["请完整填写三项"],
    ref: "D-N50 空态守卫：三项全空 ⇒ 拒绝判读；旧实现按 0 计 ⇒ I 级无症状。",
  },
  {
    slug: "healthcare/fat-loss-deficit",
    inputs: { loss: "5", days: "10", targetWeight: "70" },
    expect: ["超过 1000 kcal/天"],
    ref: "减脂缺口高强度提示（763 批补查）：5×7700 = 38500 kcal，÷10 = 3850 kcal/天；超过 1000 ⇒ 红字提示延长周期/咨询营养师。既有 4 kg/50 天 ⇒ 616 不命中。判别器实测数值锚「3850」在默认快照也命中（页面固定算例），已移除，仅留依赖输入的提示锚。",
  },
  {
    slug: "healthcare/fat-loss-deficit",
    inputs: { loss: "50", days: "30", targetWeight: "50" },
    expect: ["起始体重： 100.0"],
    ref: "边界复核（本批纠正错误守卫）：起始体重 = 目标体重 + 减重 = 50+50 = 100.0 kg，减重 ≥ 目标体重并不构成非法；旧实现误判「减重 ≥ 目标体重 ⇒ 起始体重 ≤0」而拒绝该合法输入。总缺口 50×7700=385000 kcal，日缺口 12833 kcal/天。默认 5/60/60 ⇒ 起始 65.0，不命中。",
  },
  {
    slug: "healthcare/fat-loss-deficit",
    inputs: { loss: "4", days: "50", targetWeight: "70" },
    expect: ["30800", "616", "74"],
    ref: "总缺口 = 4×7700 = 30800 kcal；日缺口 = 30800÷50 = 616；起始体重 = 70+4 = 74 kg",
  },
  {
    slug: "healthcare/water-intake",
    inputs: { weight: "70", activity: "1.2", climate: "1.1" },
    expect: ["3234", "13"],
    ref: "饮水量 = 70×35×1.2×1.1 = 3234 mL；杯数 = 3234÷250 = 12.94 → 13 杯",
  },
  {
    slug: "healthcare/water-intake",
    inputs: { weight: "-5", activity: "1.2", climate: "1" },
    expect: ["请填写有效的体重"],
    ref: "体重负数：旧实现空值/零按 0 兜底仍出结果；现逐项校验，体重须为正有限值，非法即停算清结果。默认 70kg 正常出结果 ⇒ 强判别。",
  },
  {
    slug: "healthcare/water-intake",
    inputs: { weight: "70", activity: "0", climate: "1.1" },
    expect: ["请填写有效的活动系数"],
    ref: "活动系数 0：校验须点名具体字段「活动系数」，不能只笼统列出三个字段；体重与气候合法时不得改报体重错误。",
  },
  {
    slug: "healthcare/apgar",
    inputs: { appearance: "3", pulse: "3", grimace: "3", activity: "3", respiration: "3" },
    expect: ["每项须为 0、1 或 2 分"],
    ref: "Apgar 五项均填 3：旧实现只校验非空/有限，得出 15 分并判「正常」；现校验离散取值 0/1/2，越界即停算、不出总分与临床结论。默认全 2 正常出结果 ⇒ 强判别。",
  },

  // ---------- 肾功 ----------
  {
    slug: "healthcare/egfr",
    inputs: { scr: "100", age: "60", sex: "1", race: "1" },
    expect: ["70.1", "2"],
    ref: "CKD-EPI（男）：Scr = 100÷88.4 = 1.1312 mg/dL；min(1.1312÷0.9,1) = 1 → 1；max = 1.2569 → 1.2569^(−1.209) = 0.75839；0.993^60 = 0.65605；eGFR = 141×0.75839×0.65605 = 70.15 → 70.1，60–89 为 G2 期",
  },
  {
    slug: "healthcare/egfr",
    inputs: { scr: "120", age: "65", sex: "1", race: "0" },
    expect: ["54.3", "G3a"],
    ref: "B1 回归：种族系数注入 0（旧实现直接乘 0 ⇒ eGFR 0.0、误判 5 期）。修正后 0 按无校正系数 1 处理：Scr=120÷88.4=1.3575 mg/dL，max(1.3575÷0.9,1)=1.5083 → ^(−1.209)=0.60843；0.993^65=0.63346；eGFR=141×0.60843×0.63346=54.34 → 54.3，45–59 为 G3a。默认态 80/50/男 ⇒ 98.6/G1，与本用例零交集。",
  },
  {
    slug: "healthcare/egfr-calculator",
    inputs: { scr: "1.2", age: "60", sex: "2" },
    expect: ["45.8"],
    ref: "MDRD（女）= 175 × 1.2^(−1.154) × 60^(−0.203) × 0.742 = 175 × 0.81033 × 0.43550 × 0.742 = 45.83 → 45.8 mL/min/1.73m²",
  },
  {
    slug: "healthcare/egfr-calculator",
    inputs: { scr: "120", age: "65", sex: "2", scrUnit: "umol" },
    expect: ["39.1", "G3b"],
    ref: "D-N31 µmol/L + 分期：120 µmol/L ÷ 88.4 = 1.3575 mg/dL；女 65 岁 ⇒ 175×1.3575^(−1.154)×65^(−0.203)×0.742 = 39.13 → 39.1，落在 30–44 ⇒ G3b。修复前无单位切换（120 被当 mg/dL ⇒ 0.9）、无分期。判别器实测单位串「mL/min/1.73m²」在默认快照也命中，已移除，仅留依赖输入的数值与分期锚。",
  },
  {
    slug: "healthcare/gfr-cockcroft",
    inputs: { age: "50", weight: "70", scr: "80", sex: "1", height: "155" },
    expect: ["98.83"],
    ref: "D-N22：CrCl = (140−50)×70 ÷ [72×(80÷88.4)] = 96.6875 mL/min；BSA(DuBois, 70kg/155cm) = 0.007184×70^0.425×155^0.725 = 1.6925 m²；归一 = 96.6875×1.73÷1.6925 = 98.83。旧实现身高硬编码 170 cm ⇒ 得 92.43，注入后零命中。",
  },
  {
    slug: "healthcare/gfr-cockcroft",
    inputs: { age: "60", weight: "65", scr: "90", sex: "0" },
    expect: ["60.30"],
    ref: "Scr = 90÷88.4 = 1.01810 mg/dL；CrCl = (140−60)×65 ÷ (72×1.01810) × 0.85 = 5200÷73.303×0.85 = 60.30 mL/min",
  },
  {
    slug: "healthcare/gfr-cockcroft",
    inputs: { age: "60", weight: "100", scr: "90", sex: "1", height: "170", wtBasis: "abw" },
    expect: ["CrCl： 86.88", "计算体重：79.6 kg（校正体重 ABW"],
    ref: "肥胖口径：170 cm 男 IBW = 50 + 0.91×17.6 = 66.016；ABW = 66.016 + 0.4×(100−66.016) = 79.6096 → 79.6 kg；CrCl = (140−60)×79.6096 ÷ (72×90/88.4) = 6368.77÷73.30 = 86.88 mL/min。默认口径 TBW（70 kg）得 96.69 且显示「实际体重 TBW」⇒ 两条均不命中。",
  },
  {
    slug: "healthcare/gfr-cockcroft",
    inputs: { age: "50", weight: "70", scr: "80", sex: "1", height: "0" },
    expect: ["身高必须大于 0（用于体表面积归一）"],
    ref: "G01-A3：身高 0 会让 BSA=0、归一值除零，旧实现只拦负值（__N）与纯分母零（__D），身高 0 仍输出 CrCl 与 BSA 0。注入身高 0 ⇒ 守卫提示；默认身高 170 不含该串 ⇒ 强判别。",
  },

  // ---------- 输液与电解质 ----------
  {
    slug: "healthcare/healthcare-2",
    inputs: { volume: "250", time_min: "60", drop: "15" },
    expect: ["3750", "62.50", "0.96"],
    ref: "总滴数 = 250×15 = 3750 滴；滴速 = 3750÷60 = 62.50 滴/分；秒/滴 = 60÷62.5 = 0.96",
  },
  {
    slug: "healthcare/healthcare-2",
    inputs: { volume: "1000", time_min: "240", drop: "15" },
    expect: ["≈65 滴/分"],
    ref: "D-N17（2026-11-16）：新增泵速（mL/h）与 5 滴/分档位提示。1000 mL / 240 min ⇒ 62.5 滴/分，按 5 取整 ⇒ 65 滴/分。默认 500/120/20 ⇒ 83.3 → ≈85，不命中。"
  },
  {
    slug: "healthcare/healthcare-2",
    inputs: { volume: "500", time_min: "2", drop: "20" },
    expect: ["输液时间须在 5–1440 分钟之间"],
    ref: "D-N17 边界：时间 2 分钟旧实现输出 5000.0 滴/分的物理不可能值；现要求 5–1440 分钟。默认 120 ⇒ 不命中。"
  },
  {
    slug: "healthcare/healthcare-2",
    inputs: { volume: "500", time_min: "120", drop: "42" },
    expect: ["非常用滴系数（10/15/20/60 滴/mL）"],
    ref: "D-N17 提示：42 滴/mL 不属于常用规格，计算照常但追加核对输液器提示；默认 drop=20 ⇒ 不命中。"
  },
  {
    slug: "healthcare/healthcare-3",
    inputs: { na_inf: "140", tbw: "35", target: "132", current: "120" },
    expect: ["0.56"],
    ref: "预期升幅 = (140−120) ÷ (35+1) = 20÷36 = 0.5556 → 0.56 mmol/L；目标差距 = 132−120 = 12 mmol/L",
  },
  {
    slug: "healthcare/healthcare-3",
    inputs: { na_inf: "154", tbw: "30", target: "135", current: "120" },
    expect: ["不输出达到目标所需总液量、24 小时 mL/h 或可直接执行的输液速度"],
    ref: "卡2 复核：单升估算不能线性外推多升输注的总液量与 24h mL/h，现只给每升理论升幅与警示，不再输出 13.7 L / 570 mL/h 等可执行速度。",
  },
  {
    slug: "healthcare/healthcare-3",
    inputs: { na_inf: "154", tbw: "30", target: "125", current: "130" },
    expect: ["目标血钠低于当前血钠"],
    ref: "D-N21 反向目标守卫：目标 125 < 当前 130 ⇒ 差距 −5.0，须红字提示核对目标/当前值，不得输出负液量或负速度。默认 130 > 118 ⇒ 不命中。",
  },
  {
    slug: "healthcare/healthcare-3",
    inputs: { na_inf: "110", tbw: "30", target: "130", current: "120" },
    expect: ["输注液钠浓度须高于当前血钠"],
    ref: "D-N21 无提升守卫：输注液钠 110 ≤ 当前 120 ⇒ 每升升幅 ≤ 0，须提示无法提升血钠，不得输出 Infinity/负液量。默认 154 > 118 ⇒ 不命中。",
  },
  {
    slug: "healthcare/parkland",
    inputs: { weight: "60", tbsa: "25", hours: "6" },
    expect: ["6000", "3000", "3000", "2250"],
    ref: "Parkland 24h = 4×60×25 = 6000 mL；前 8h 半量 3000、后 16h 半量 3000；6h 处于前 8h 段 ⇒ 累计应输 = 3000×6÷8 = 2250 mL（分段累计；旧实现按 24h 均摊为 1500，少 750）。默认 70/30/0 ⇒ 8400/4200/4200/0，注入值全非默认。",
  },
  {
    slug: "healthcare/parkland",
    inputs: { weight: "60", tbsa: "25", hours: "8" },
    expect: ["当前累计应输（按 8h/16h 分段）： 3000"],
    ref: "8h 边界：前 8h 应达到半量 3000 mL（6000 的 1/2），旧实现为 6000×8÷24 = 2000。输入 60/25/8 全非默认。",
  },
  {
    slug: "healthcare/parkland",
    inputs: { weight: "60", tbsa: "25", hours: "12" },
    expect: ["当前累计应输（按 8h/16h 分段）： 3750"],
    ref: "12h 处于后 16h 段：3000 + 3000×(12−8)÷16 = 3000 + 750 = 3750 mL；旧实现 6000×12÷24 = 3000。",
  },
  {
    slug: "healthcare/parkland",
    inputs: { weight: "60", tbsa: "25", hours: "30" },
    expect: ["当前累计应输（按 8h/16h 分段）： 6000", "已输注时间超过 24 小时"],
    ref: "超过 24h 守卫：hours=30 钳到 24 ⇒ 累计 = 半量 3000 + 3000×(24−8)÷16 = 6000（24h 总量封顶），并提示已超 24h；旧实现 6000×30÷24 = 7500，超过总量且无上限提示。",
  },
  {
    slug: "healthcare/healthcare-4",
    inputs: { dyspnea: "1", rest: "0", limits: "1" },
    expect: ["3", "III 明显受限"],
    ref: "静息无症状 + 有呼吸困难 + 活动受限 → NYHA III 级（明显受限）",
  },
  {
    slug: "healthcare/resp-rate",
    inputs: { rr: "24", age: "40", state: "1" },
    expect: ["呼吸过速（3 级）", "偏离范围中值： 8"],
    ref: "成人 18–<65 岁范围 12–20，24 > 20 → 呼吸过速（3 级）；偏离范围中值 |24−16| = 8。默认 16 → 正常、偏离 0，不命中这两串 ⇒ 强判别。",
  },
  {
    slug: "healthcare/resp-rate",
    inputs: { rr: "40", age: "0.5", state: "1" },
    expect: ["参考范围（婴儿（&lt;1 岁））： 30–60 次/分"],
    ref: "D-N47 年龄分段：0.5 岁 40 次/分落在婴儿 30–60 ⇒ 正常；旧实现固定 12–20 判「3 级异常」并显示偏离 24。判别器实测「状态： 正常 （1 级）」在默认快照也命中，已移除，仅留依赖年龄分段的参考区间锚。",
  },
  {
    slug: "healthcare/resp-rate",
    inputs: { rr: "30", age: "30", state: "2" },
    expect: ["运动后（不按静息分级）", "运动上限参考： 40"],
    ref: "D-N47 运动态：30 次/分、state=2 ⇒ 不按静息 12–20 分级，仅给运动上限参考；旧实现仍判「3 级异常」而同一卡片写「运动上限 40」，自相矛盾。",
  },

  // ---------- 血醇 ----------
  {
    slug: "healthcare/bac-calculator",
    inputs: { volume: "500", abv: "5", weight: "70", sex: "1", hours: "1" },
    expect: ["0.026"],
    ref: "酒精 = 500×5÷100×0.789 = 19.725 g；BAC = 19.725÷(0.68×70)÷10 = 0.041439 − 0.015×1 = 0.026439 → 0.026 g/100mL",
  },

  // ---------- 孕产与儿童 ----------
  {
    slug: "healthcare/due-date-calc",
    inputs: { lmp: "140", cycleLen: "28", ovulationDay: "14" },
    expect: [ "20.0 周" ],
    ref: "孕周 = 140÷7 = 20.0 周；距预产期 = 280−140 = 140 天；距排卵 = 140−14 = 126 天",
  },
  {
    slug: "healthcare/bmi-2",
    inputs: { age: "8", bmi: "20", sex: "1" },
    expect: ["0.32"],
    ref: "Z = (20 − 16.5 − 8×0.35) ÷ 2.2 = 0.7÷2.2 = 0.318 → 0.32（|Z| < 2 判为正常）",
  },

  // ---------- 统计、心率与能量 ----------
{
  "slug": "healthcare/analysis-report-cost",
  "inputs": { "data": "内科,1200000,980000\n外科,1500000,1350000\n儿科,600000,720000\n检验科,900000,540000" },
  "expect": [
    "收入合计： 4200000.00",
    "收支结余： +610000.00",
    "成本率： 85.48%"
  ],
  "ref": "收入=1200000+1500000+600000+900000=4200000；成本=980000+1350000+720000+540000=3590000；结余=+610000；成本率=3590000/4200000=85.48%（默认三科室 2250000/2070000/结余+180000，避开）"
},
  {
    slug: "healthcare/heart-rate-zones",
    inputs: { age: "40", rhr: "60", lthr: "170", maxhrInput: "190" },
    expect: ["180", "156"],
    ref: "Karvonen（默认 hrr 法）：最大心率 = 220−40 = 180；HRR = 180−60 = 120；Z3 上限 = 60 + 120×0.8 = 156",
  },
  {
    slug: "healthcare/tdee-calculator",
    inputs: { age: "30", height: "175", weight: "80", bf: "20", act: "1.55" },
    expect: ["1752", "2716"],
    ref: "给体脂率 20% 时走 Katch-McArdle：瘦体重 = 80×(1−20÷100) = 64 kg；BMR = 370 + 21.6×64 = 1752.4 → 1752；TDEE = 1752×1.55 = 2715.6 → 2716 kcal（活动系数 1.55 为默认中强度）",
  },

  {
    slug: "healthcare/tdee-calculator",
    inputs: { age: "30", height: "175", weight: "80", bf: "20", act: "1.55" },
    clicks: ["setGoal('lose');var a=String(document.getElementById('goalContent').innerHTML);setGoal('gain');var b=String(document.getElementById('goalContent').innerHTML);var same=a.indexOf('燕麦50g')>=0&&b.indexOf('燕麦50g')>=0;var budget=a.indexOf('目标餐次预算：约')>=0&&b.indexOf('目标餐次预算：约')>=0;var caveat=a.indexOf('不是按食材营养数据称重计算的实际热量')>=0&&b.indexOf('不是按食材营养数据称重计算的实际热量')>=0;document.getElementById('__tbProbe').textContent='TDBUDGET '+((same&&budget&&caveat)?'OK':'BAD '+same+'/'+budget+'/'+caveat);"],
    expect: ["TDBUDGET OK"],
    ref: "固定食材份量在减脂与增肌下必须保持同一份示例，餐次数字明确标为按目标总热量分配的目标预算，并说明不是按食材营养数据称重计算，避免同份食物在不同目标下被误读为热量变化。"
  },
  { slug: "healthcare/analysis-report-cost", inputs: {data:"騼杖,300000,270000\n心内科,500000,460000\n皮屏小,200000,220000\n急費科,120000,100000"}, expect: ["1120000.00"], ref: "粘贴区四行「科室,收入,成本」：收入合计 = 300,000+500,000+200,000+120,000 = **1,120,000.00**；成本合计 1,050,000.00，收支结余 = +70,000.00（默认 3 科室 2,250,000.00，注入失败即不命中）" },
  { slug: "healthcare/analysis-report-cost", inputs: {data:"騼杖,300000,270000\n心内科,500000,460000\n皮屏小,200000,220000\n急費科,120000,100000"}, expect: ["93.75%"], ref: "成本率 = 成本合计 1,050,000 ÷ 收入合计 1,120,000 × 100% = **93.75%**（默认 2,070,000÷2,250,000 得 92.00%）；结余率 6.25% 与之相加为 100%" },
  { slug: "healthcare/analysis-report-cost", inputs: {data:"騼杖,300000,270000\n心内科,500000,460000\n皮屏小,200000,220000\n急費科,120000,100000"}, expect: ["心内科"], ref: "结余最高科室取各行结余最大值：骨科 +30,000、心内科 +40,000、皮肤科 −20,000、急诊科 +20,000 ⇒ **心内科**（默认「内科」）；同组亏损科室数 = 1（皮肤科成本 > 收入）" },
  {
    "slug": "healthcare/antipyretic-dose",
    "inputs": {
      "weight": "42",
      "dose": "42",
      "conc": "42"
    },
    "expect": [
      "对乙酰氨基酚单次剂量须在 10–15 mg/kg 范围内"
    ],
    "ref": "卡4 复核：42 mg/kg 超出 10–15 mg/kg/次范围，现停算并提示；旧实现会按单次极量封顶输出 23.8 mL。"
  },
  {
    "slug": "healthcare/apgar",
    "inputs": {
      "appearance": "42",
      "pulse": "42",
      "grimace": "42",
      "activity": "42",
      "respiration": "42"
    },
    "expect": [
      "42\n42\n42\n42\n4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"appearance\":\"42\",\"pulse\":\"42\",\"grimace\":\"42\",\"activity\":\"42\",\"respiration\":\"42\"}，输出区含「42\n42\n42\n42\n4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/bac-calculator",
    "inputs": {
      "volume": "500",
      "abv": "40",
      "weight": "60",
      "sex": "2",
      "hours": "1"
    },
    "expect": [
      "BAC： 0.463 g/100mL"
    ],
    "ref": "自动补强（合法非默认女性）：500×40/100×0.789 ÷ (0.55×60) ÷10 − 0.015×1 = 157.8/33/10 − 0.015 = 0.463 g/100mL；默认态 350/5/70/男/2h ⇒ 0.260，不含该串。原注入 sex=42 为非法性别，已被枚举守卫拦截，改为合法女性输入。"
  },
  {
    "slug": "healthcare/bac-calculator",
    "inputs": { volume: "350", abv: "5", weight: "70", sex: "42", hours: "2" },
    "expect": ["请选择合法性别"],
    "ref": "性别枚举守卫：sex=42 既非 1（男）也非 2（女），旧实现按女性公式计算；修复后停止并清空结果、提示选择合法性别。默认态男 ⇒ 提示串不出现。"
  },
  {
    "slug": "healthcare/bac-calculator",
    "inputs": { volume: "350", abv: "150", weight: "70", sex: "1", hours: "2" },
    "expect": ["酒精度须在 0–100% 之间"],
    "ref": "酒精度范围守卫：ABV=150% 超出 0–100% 合理区间，旧实现照常参与计算；修复后拒绝并提示。默认 5% ⇒ 不命中。"
  },
  {
    "slug": "healthcare/bac-calculator",
    "inputs": { volume: "350", abv: "5", weight: "70", sex: "1", hours: "-2" },
    "expect": ["饮酒时长不能为负"],
    "ref": "时长非负守卫：hours=-2 旧实现 max(0,…) 钳制为 0.000；修复后拒绝负值并提示。默认 2h ⇒ 不命中。"
  },
  {
    "slug": "healthcare/bmi-2",
    "inputs": {
      "age": "42",
      "bmi": "42",
      "sex": "1"
    },
    "expect": [
      " 百分位近似： 100.0 % 评估： 超重"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"bmi\":\"42\",\"sex\":\"1\"}，输出区含「 百分位近似： 100.0 % 评估： 超重」；非法性别（非 0/1）现走守卫提示，不再按默认性别计算。",
  },
  {
    "slug": "healthcare/bmr-calculator",
    "inputs": {
      "weight": "42",
      "height": "42",
      "age": "42",
      "sex": "42"
    },
    "expect": [
      "性别须为 1（男）或 2（女）"
    ],
    "ref": "旧自动补强用例编码了非法性别被接受的缺陷：sex=42 旧实现仍出 BMR；现性别仅接受 1/2，非法即停算、不出估算。合法 80/175/30/1 仍得 1749 kcal/天 ⇒ 强判别。"
  },
  {
    "slug": "healthcare/body-fat-estimator",
    "inputs": {
      "weight": "42",
      "height": "42",
      "age": "42",
      "sex": "42"
    },
    "expect": [
      "性别须为 1（男）或 2（女）"
    ],
    "ref": "旧自动补强用例编码了非法性别被接受的缺陷：sex=42 旧实现仍出 BMI/体脂率；现性别仅接受 1/2，非法即停算、不出估算结果。合法 70/175/30/1 仍得 22.9/18.1 ⇒ 强判别。"
  },
  {
    "slug": "healthcare/bmi-calculator",
    "inputs": {
      "height": "42",
      "weight": "42",
      "waist": "42",
      "targetWeight": "42"
    },
    "expect": [
      "42\n42\n42\n42\n238.1\n肥胖"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"height\":\"42\",\"weight\":\"42\",\"waist\":\"42\",\"targetWeight\":\"42\"}，输出区含「42\n42\n42\n42\n238.1\n肥胖」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/bsa-calculator",
    "inputs": {
      "weight": "42",
      "height": "42",
      "age": "42"
    },
    "expect": [
      "42\n42\n42\nBSA： 0.529 m²"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"height\":\"42\",\"age\":\"42\"}，输出区含「42\n42\n42\nBSA： 0.529 m²」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/chads-vasc",
    "inputs": {
      "c": "1",
      "h": "1",
      "d": "1",
      "s": "1",
      "v": "1",
      "sex_f": "1",
      "ageBand": "2"
    },
    "expect": [
      "评分： 9 分 风险分层： 高危"
    ],
    "ref": "自动补强：注入合法非默认输入（6 项危险因素全「是」+ 年龄 ≥75），评分=1+1+1+2+1+1+2=9 分 高危；默认态（h=1、<65）=1 分低中危，不含该串 ⇒ 强判别、零逃生。非法 42 已被是/否与年龄枚举守卫拦截。"
  },
  {
    "slug": "healthcare/checker-manager",
    "inputs": {
      "s0": "9",
      "s1": "9",
      "s2": "9",
      "s3": "9",
      "s4": "9",
      "s5": "9",
      "s6": "9",
      "s7": "9",
      "temp": "15",
      "humid": "45"
    },
    "expect": [
      "72/80"
    ],
    "ref": "自动补强（B类零用例）：八项全 9 分 = 72/80（90.0%），温湿度达标；默认态 66/80 不含该串。越界分（>10 或 <1）与空温湿度现走守卫提示，不再按 0 计入。"
  },
  {
    "slug": "healthcare/due-date-calc",
    "inputs": {
      "lmp": "42",
      "cycleLen": "35",
      "ovulationDay": "10"
    },
    "expect": [
      "当前孕周： 6.0 周 距预产期： 245 天 距排卵期： 32 天"
    ],
    "ref": "自动补强（B类零用例）：lmp=42、周期 35 天 ⇒ 孕周 6.0、距预产期 = 280+(35−28)−42 = 245 天、距排卵 42−10=32 天；旧实现忽略周期得 238 天，默认态 100 天不含该串。空 lmp 现走守卫提示，不再按 0 计算。"
  },
  {
    "slug": "healthcare/due-date-calc",
    "inputs": { "lmp": "42", "cycleLen": "35", "ovulationDay": "" },
    "expect": ["245 天", "21 天"],
    "ref": "周期 35 天、排卵日留空：预产期仍按 245 天校正；排卵日缺省按周期−14 = 21，距排卵 = 42−21 = 21 天。旧实现排卵日固定 14、预产期固定 238。"
  },
  {
    "slug": "healthcare/due-date-calc",
    "inputs": { "lmp": "42", "cycleLen": "10", "ovulationDay": "10" },
    "expect": ["周期天数须为 15–60 天"],
    "ref": "周期 10 天超出 15–60：拒绝计算并提示周期范围，不得静默按 10 天参与校正。默认 28 天不含该提示。"
  },
  {
    "slug": "healthcare/due-date-calc",
    "inputs": { "lmp": "42", "cycleLen": "28", "ovulationDay": "40" },
    "expect": ["排卵日须为周期第 1–28 天的整数"],
    "ref": "排卵日 40 超过周期 28：拒绝计算并点名合法区间，不得把排卵日算到周期之外。默认排卵日 14 不含该提示。"
  },
  {
    "slug": "healthcare/due-date-calc",
    "inputs": { "lmp": "300", "cycleLen": "28", "ovulationDay": "14" },
    "expect": ["已超过预产期"],
    "ref": "lmp 300 超过 280 天：显示「已超过预产期 20 天」，不得输出负的「距预产期 -20 天」。默认 lmp100 不含该提示。"
  },
  {
    "slug": "healthcare/egfr",
    "inputs": {
      "scr": "150",
      "age": "70",
      "sex": "0",
      "race": "1.159"
    },
    "expect": [
      "eGFR： 34.9",
      "G3b"
    ],
    "ref": "CKD-EPI 2009 女性（sex=0）+ 非裔系数 1.159：Scr=150 µmol/L→1.6968 mg/dL，141×1^−0.329×2.424^−1.209×0.993^70×1.018×1.159=34.88→34.9，分期 G3b（原自动补强用例注入 sex=42 为非法选项，页面被 __tbInputGuard 拦截，期望串恒不成立，已改为合法非默认输入）"
  },
  {
    "slug": "healthcare/gfr-cockcroft",
    "inputs": {
      "age": "42",
      "weight": "42",
      "scr": "42",
      "sex": "1",
      "height": "170"
    },
    "expect": [
      "CrCl： 120.32"
    ],
    "ref": "自动补强（合法非默认男性）：CrCl = (140−42)×42 ÷ (72×(42÷88.4)) × 1 = 120.32 mL/min；默认态 50 岁/70kg/80µmol/L ⇒ 96.69 ⇒ 不命中。原注入 sex=42、height=42 为非法取值（性别非 1/0、身高低于 50cm），已被范围/枚举守卫拦截，改为合法输入。"
  },
  {
    "slug": "healthcare/gfr-cockcroft",
    "inputs": { age: "50", weight: "70", scr: "80", sex: "42", height: "170" },
    "expect": ["性别须为 1（男）或 0（女）"],
    "ref": "性别枚举守卫：sex=42 非法，旧实现 `sex?1:0.85` 将非 1 值一律按男性计算；修复后拒绝并提示。默认男 ⇒ 提示串不出现。"
  },
  {
    "slug": "healthcare/gfr-cockcroft",
    "inputs": { age: "10", weight: "70", scr: "80", sex: "1", height: "170" },
    "expect": ["年龄须在 18–120 岁之间"],
    "ref": "年龄范围守卫：age=10 不在 18–120 成人区间（CG 式不适用儿童），旧实现照常计算；修复后拒绝并提示。默认 50 岁 ⇒ 不命中。"
  },
  {
    "slug": "healthcare/egfr-calculator",
    "inputs": {
      "scr": "2.5",
      "age": "72",
      "sex": "2"
    },
    "expect": [
      "eGFR： 18.9",
      "G4"
    ],
    "ref": "MDRD 简化式：175×2.5^−1.154×72^−0.203×0.742（女性）=18.93→18.9，分期 G4（原自动补强用例注入 sex=42 为非法选项，被输入守卫拦截，期望串恒不成立，已改为合法非默认输入）"
  },
  {
    "slug": "healthcare/egfr-calculator",
    "inputs": { scr: "1.0", age: "50", sex: "42" },
    "expect": ["请选择合法性别（男/女）"],
    "ref": "性别枚举守卫：sex=42 既非 1（男）也非 2（女），旧实现 `sex===2?0.742:1` 将其他值一律按男性计算；修复后显式拒绝并提示。默认男 ⇒ 提示串不出现。"
  },
  {
    "slug": "healthcare/fat-loss-deficit",
    "inputs": {
      "loss": "42",
      "days": "42",
      "targetWeight": "42"
    },
    "expect": [
      "起始体重： 84.0"
    ],
    "ref": "自动补强：减重 42 / 42 天 / 目标 42 kg ⇒ 总缺口 323400 kcal，日缺口 7700 kcal/天，起始体重 = 42+42 = 84.0 kg。旧错误守卫在「减重 ≥ 目标体重」时拒绝该输入，本批已删除；默认态 4/50/70 ⇒ 起始 74.0，不命中。"
  },
  {
    "slug": "healthcare/healthcare-2",
    "inputs": {
      "volume": "42",
      "time_min": "42",
      "drop": "42"
    },
    "expect": [
      "42\n42\n42\n总滴数： 1764 滴 滴速： 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"volume\":\"42\",\"time_min\":\"42\",\"drop\":\"42\"}，输出区含「42\n42\n42\n总滴数： 1764 滴 滴速： 42.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/healthcare-3",
    "inputs": {
      "na_inf": "42",
      "target": "42",
      "current": "42"
    },
    "expect": [
      "每输注 1 L 预期升幅： 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"na_inf\":\"42\",\"target\":\"42\",\"current\":\"42\"}，输出区含「每输注 1 L 预期升幅： 0.00」（745 批标签改为每升口径）；默认态升幅 0.84 ⇒ 零逃生。"
  },
  {
    "slug": "healthcare/healthcare-3",
    "inputs": {
      "na_inf": "160",
      "tbw": "40",
      "target": "135",
      "current": "120"
    },
    "expect": [
      "每输注 1 L 预期升幅： 0.98",
      "不输出达到目标所需总液量、24 小时 mL/h 或可直接执行的输液速度"
    ],
    "ref": "卡2 复核：非默认输入下仍保留单升理论升幅 0.98 mmol/L，但删除总液量 15.4 L 与 24h 641 mL/h 外推，改为明确警示不能线性外推、不得直接作为输液速度。"
  },
  {
    "slug": "healthcare/healthcare-5",
    "inputs": {
      "weight": "42",
      "activity": "2",
      "goal": "1.5"
    },
    "expect": [
      "维持需求： 67.2 g 目标需求： 100.8 g（2.40 g/kg/日） 每餐建议（三餐均分）： 33.6 g"
    ],
    "ref": "自动补强（B类零用例）：注入 42 kg/活动 2/目标 1.5，输出「维持需求： 67.2 g 目标需求： 100.8 g（2.40 g/kg/日） 每餐建议（三餐均分）： 33.6 g」；默认 70/1.2/1.2 ⇒ 目标 80.6、每餐 26.9，整串零交集。活动/目标已加白名单，原 42/42 输入会走越界提示，故更新为合法非默认值。"
  },
  {
    "slug": "healthcare/healthcare-4",
    "inputs": {
      "dyspnea": "0",
      "rest": "1",
      "limits": "0"
    },
    "expect": [
      "NYHA 分级： 4 级 解释： IV 静息症状"
    ],
    "ref": "边界分支：静息症状=1 ⇒ IV 级；默认 1/0/0 走 II 级，不出现该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/healthcare",
    "inputs": {
      "adult_dose": "42",
      "child_weight": "42",
      "adult_weight": "42",
      "max_factor": "42"
    },
    "expect": [
      "42\n42\n42\n42\n按体重剂量： 42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"adult_dose\":\"42\",\"child_weight\":\"42\",\"adult_weight\":\"42\",\"max_factor\":\"42\"}，输出区含「42\n42\n42\n42\n按体重剂量： 42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/ibw",
    "inputs": {
      "height": "42",
      "sex": "42"
    },
    "expect": [
      "身高须为 100–250 cm 的正数"
    ],
    "ref": "D-N28 身高守卫：height=42 cm 越界（<100）⇒ 拒绝计算并提示「身高须为 100–250 cm 的正数」，不再输出负 IBW（修复前 -50.5 kg）。默认 height=170 合法，不含该提示 ⇒ 判别力成立。"
  },
  {
    "slug": "healthcare/ideal-weight",
    "inputs": {
      "height": "42",
      "sex": "42"
    },
    "expect": [
      "身高需 ≥ 152.4 cm（5 英尺）才能套用这些公式"
    ],
    "ref": "身高 42 cm 低于 5 英尺基准 ⇒ 页面走「公式外推不可靠」保护分支，不再输出负值（旧断言 -54.5 kg 是未加保护的负值外推，已随实现修正）。默认态 170 cm 正常输出，不含该警告串。"
  },
  {
    "slug": "healthcare/heart-rate-zones",
    "inputs": {
      "age": "42",
      "rhr": "42",
      "lthr": "42",
      "maxhrInput": "42"
    },
    "expect": [
      "Z3 Z4 Z5\n42 静息 137 有氧起点 151 无氧起点 178 最大\n💚 静息心率：优秀 运动员水平，心肺功能很好"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"rhr\":\"42\",\"lthr\":\"42\",\"maxhrInput\":\"42\"}，输出区含「Z3 Z4 Z5\n42 静息 137 有氧起点 151 无氧起点 178 最大\n…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/map",
    "inputs": {
      "sbp": "42",
      "dbp": "42",
      "hr": "42"
    },
    "expect": [
      "42\n42\n42\nMAP： 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sbp\":\"42\",\"dbp\":\"42\",\"hr\":\"42\"}，输出区含「42\n42\n42\nMAP： 42.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/morse",
    "inputs": {
      "hist": "42",
      "sec_diag": "42",
      "aid": "42",
      "iv": "42",
      "gait": "42",
      "mental": "42"
    },
    "expect": [
      "各评分项须取量表规定的分值"
    ],
    "ref": "旧自动补强用例编码了「越界分值被接受」的缺陷：六项均填 42 旧实现得总分 252；现按量表受控分值校验，越界即停算、不出总分与风险等级。合法 0/15/0/20/10/15 仍得 60 ⇒ 强判别。"
  },
  {
    slug: "healthcare/healthcare",
    inputs: { adult_dose: "500", child_weight: "0", adult_weight: "70", max_factor: "2" },
    expect: ["儿童体重与参考成人体重均须为正数"],
    ref: "儿童体重填 0：旧实现按 0 兜底给出 0 mg 结果；现体重须为正有限值，0/负数即停算。默认 20kg 正常出结果 ⇒ 强判别。"
  },
  {
    slug: "healthcare/qtc",
    inputs: { qt: "1", hr: "20", formula: "3" },
    expect: ["校正后的 QTc 不在合理范围"],
    ref: "QT 1ms、心率 20、Framingham：1+154×(1−3)=−307 ms 为非正值；旧实现仍判「未延长」，现结果非正/非有限即停算、不出延长判定。默认 400/75/Bazett 正常出结果 ⇒ 强判别。"
  },
  {
    slug: "healthcare/healthcare-2",
    inputs: { volume: "10", time_min: "60", drop: "10" },
    expect: ["低于 5 滴/分"],
    ref: "10 mL/60 min/10 滴每 mL：滴速 = 10×10÷60 ≈ 1.67 滴/分，5 滴档位取整为 0；旧实现显示「≈0 滴/分」易被当作可执行设置，现低速档位改为警示、不给零档位。默认 20 滴系数正常出档位 ⇒ 强判别。"
  },
  {
    "slug": "healthcare/nrs2002",
    "inputs": {
      "bmi": "3",
      "weight_loss": "0",
      "intake": "0",
      "severity": "3",
      "age70": "1"
    },
    "expect": [
      "营养受损评分： 3 分 总分： 7 分"
    ],
    "ref": "边界分支：营养受损 max(3,0,0)=3、总分 3+3+1=7；默认 1/1/1/2/1 得 1/4，不命中 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/qtc",
    "inputs": {
      "qt": "420",
      "hr": "50",
      "formula": "2"
    },
    "expect": [
      "所用公式： Fridericia",
      "395.2"
    ],
    "ref": "D-N33：公式下拉选 2=Fridericia，RR=60÷50=1.2，QTc=420÷∛1.2=420÷1.062659=395.2 ms；旧实现忽略公式字段、恒输出 Bazett 447.2，且不含「Fridericia」标签 ⇒ 默认态零命中。"
  },
  {
    "slug": "healthcare/parkland",
    "inputs": {
      "weight": "42",
      "tbsa": "42",
      "hours": "42"
    },
    "expect": [
      "42\n42\n42\n24h 总量： 7056"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"tbsa\":\"42\",\"hours\":\"42\"}，输出区含「42\n42\n42\n24h 总量： 7056」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/resp-rate",
    "inputs": {
      "rr": "42",
      "age": "30",
      "state": "2"
    },
    "expect": [
      "运动后（不按静息分级）",
      "运动上限参考： 40"
    ],
    "ref": "运动态分支：state=2 时不按静息范围分级，仅给 40 次/分上限；默认 state=1 走静息分级，不含这两串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/water-intake",
    "inputs": {
      "weight": "42",
      "activity": "42",
      "climate": "42"
    },
    "expect": [
      "42\n42\n42\n推荐饮水量： 259308"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"activity\":\"42\",\"climate\":\"42\"}，输出区含「42\n42\n42\n推荐饮水量： 259308」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/tdee-calculator",
    "inputs": {
      "age": "42",
      "height": "170",
      "weight": "42",
      "bf": "42",
      "act": "1.375"
    },
    "expect": [
      "量 (kcal) 77g 蛋白质 139g 碳水化合物 41"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"height\":\"42\",\"weight\":\"42\",\"bf\":\"42\",\"act\":\"1.375\"}，输出区含「量 (kcal) 77g 蛋白质 139g 碳水化合物 41」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "healthcare/weight-dosage",
    "inputs": {
      "weight": "42",
      "mgkg": "42",
      "freq": "8"
    },
    "expect": [
      "日剂量： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入，日剂量 = 42×42 = 1764 mg/天（freq 取 8，满足 1–24 整数限界）。⚠ 03-48 在 freq 后插入 age/sex 输入 + refWeightBox 容器，原值序列锚「42\n42\n42\n日剂量： 1764」断链，改派生串「日剂量： 1764」（默认 20×10=200 不含）⇒ 强判别、零逃生。2026-11-16 freq 由 42 改为 8（D-N14 限界）。"
  },
  {
    "slug": "healthcare/weight-dosage",
    "inputs": {
      "weight": "18",
      "mgkg": "12",
      "freq": "3"
    },
    "expect": [
      "当前体重偏差 10%"
    ],
    "ref": "WHO P50 中位体重核对（03-48）：age 默认 4 岁/男 P50=16.3 kg，|18−16.3|÷16.3=10.4%→10%。默认 weight=20 偏差 23% ⇒ 随注入变化、零交集。"
  },
  {
    "slug": "healthcare/weight-dosage",
    "inputs": { "weight": "20", "mgkg": "10", "freq": "0.5" },
    "expect": ["每日次数须为 1–24 的整数"],
    "ref": "D-N14（2026-11-16）：freq=0.5 旧实现输出日剂量 200.0、单次 400.0（单次 > 日总量）。现要求 1≤freq≤24 且为整数，0.5 直接拦截；默认 freq=2 ⇒ 不命中。"
  },
  {
    "slug": "healthcare/weight-dosage",
    "inputs": { "weight": "20", "mgkg": "10", "freq": "100" },
    "expect": ["每日次数须为 1–24 的整数"],
    "ref": "D-N14 上界：freq=100 旧实现输出单次 2.0 mg 且不提示；现 1–24 限界。默认 2 ⇒ 不命中。"
  },
  {
    "slug": "healthcare/wells",
    "inputs": {
      "dvt": "42",
      "pe": "42",
      "hr": "42",
      "imm": "42",
      "dvt_hist": "42",
      "hem": "42",
      "cancer": "42"
    },
    "expect": [
      "各项只能填 0（无）或 1（有）的整数"
    ],
    "ref": "卡12 复核：Wells 各项须为 0/1 离散值，42 超出二元范围必须拒绝；旧实现允许任意非负数并输出 525 分高度。"
  },
  { slug: "healthcare/apgar",
    inputs: { appearance: "", pulse: "", grimace: "", activity: "", respiration: "" },
    expect: ["请填写全部 Apgar 项目（0–2 分）后再判读。"],
    ref: "空态守卫：五项全清空后不再按 0 计算（旧实现 → 总分 0「重度窒息」），只输出填写提示。显式填 0 仍视为合法评分（0 分 = 重度窒息），故守卫按存在性判断而非「0 即无效」。默认态全 2 ⇒ 提示串不出现。" },
  { slug: "healthcare/chads-vasc",
    inputs: { c: "", h: "", d: "", s: "", v: "", sex_f: "", ageBand: "" },
    expect: ["请逐项选择危险因素与年龄分组后再判读。"],
    ref: "空态守卫：各项全清空后旧实现按 0 计 → 评分 0「低危」；改为只输出选择提示。显式全选「否」+ <65 仍判 0 分低危（合法）。默认态 h=1 ⇒ 评分 1「低中危」，提示串不出现。" },
  { slug: "healthcare/morse",
    inputs: { hist: "", sec_diag: "", aid: "", iv: "", gait: "", mental: "" },
    expect: ["请填写全部 Morse 跌倒评分项后再判读。"],
    ref: "空态守卫：六项全清空后旧实现按 0 计 → 总分 0「低风险」；改为只输出填写提示。显式全填 0 仍为 0 分（合法）。默认态 25/15/15/20/10/15=100「高风险」，提示串不出现。" },
  { slug: "healthcare/wells",
    inputs: { dvt: "", pe: "", hr: "", imm: "", dvt_hist: "", hem: "", cancer: "" },
    expect: ["请逐项填写 Wells 评分后再判读。"],
    ref: "空态守卫：七项全清空后旧实现按 0 计 → 评分 0「低度」；改为只输出填写提示。显式全填 0 仍判低度（合法）。默认态 1/1/1/1/1/0/0=7.5「高度」，提示串不出现。" },
  { slug: "healthcare/healthcare-5",
    inputs: { weight: "", activity: "", goal: "" },
    expect: ["请填写体重与活动系数（均需大于 0）后再判读。"],
    ref: "空态守卫：体重/活动系数/目标系数清空或为 0 时旧实现输出 0.0g（伪剂量）；改为范围提示。默认态 70/1.2/1.2 ⇒ 提示串不出现。" },
{
  "slug": "healthcare/heart-rate-zones",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync('tools/healthcare/heart-rate-zones.html','utf8');var i=h.indexOf('function calc(){');var seg=i>=0?h.slice(i,i+1200):'';var ok=seg.indexOf('__hrzClear')>=0&&seg.indexOf('isFinite(parseFloat(s))')>=0&&seg.indexOf('rhr>=maxHr')>=0&&seg.indexOf('lt<=rhr||lt>=maxHr')>=0&&seg.indexOf('|| 30')<0&&seg.indexOf('|| 65')<0&&seg.indexOf('|| 190')<0;document.getElementById('__tbProbe').textContent='HRZGUARD '+(ok?'OK':'BAD');})();"],
  "expect": ["HRZGUARD OK"],
  "ref": "第1307批·心率区间空值与倒置修复源码形态强锚：calc 须 rawNum 判空/isFinite、无 ||30/65/190 默认回退、rhr<maxHr、乳酸阈 lt 在(rhr,maxHr)之间，无效走 __hrzClear 清全部区间与评价。旧版四处 || 回退且无关系校验、lactate 法 maxHr190/lthr190 得 Z4 190-181 倒置 ⇒ BAD；真机交互由复核方覆盖。"
}
,
{
  "slug": "healthcare/bmr-calculator",
  "inputs": {
    "weight": "",
    "height": "",
    "age": "",
    "sex": ""
  },
  "expect": [
    "体重、身高、年龄须为正数"
  ],
  "ref": "全空时不得算出 -161 kcal/天（BMRCLR）；旧实现无守卫，性别空即走女性分支。现空值/非正/非法性别统一拦截。"
},
{
  "slug": "healthcare/ideal-weight",
  "inputs": {
    "sex": ""
  },
  "expect": [
    "请选择性别后再计算"
  ],
  "ref": "性别未选时不得静默按女性公式给理想体重（IWCLR）"
},
{ slug:"healthcare/bmi-2", inputs:{"age":"10","bmi":"20","sex":"1"}, expect:["50.0 %"], ref:"10 岁男、BMI 20：z=(20−16.5−3.5)/2.2=0，正态 CDF=0.5 → 50.0%，验证 erf 近似回退可用" },
{ slug:"healthcare/bmi-2", inputs:{"age":"10","bmi":"20","sex":"1"}, clicks:["var h=__tbFs.readFileSync('tools/healthcare/bmi-2.html','utf8');var ok=h.indexOf('浏览器会得 NaN')<0&&h.indexOf('Math.erf 缺失时自动补齐')>=0&&h.indexOf('typeof Math.erf')>=0;document.getElementById('__tbProbe').textContent='ERFGUARD '+(ok?'OK':'BAD');"], expect:["ERFGUARD OK"], ref:"旧说明称页面调用 Math.erf 会得 NaN，与内置近似回退实现矛盾；现静态守卫防旧文案回退并确认回退仍在位" },
{ slug:"healthcare/due-date-calc", inputs:{"lmp":"","cycleLen":"","ovulationDay":""}, expect:["请填写末次月经距今天数"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）；lmp 必填正数，周期/排卵日缺省兜底" },
{ slug:"healthcare/water-intake", inputs:{"weight":"","activity":"","climate":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
  {
    "slug": "healthcare/tdee-calculator",
    "inputs": {"age": "5", "height": "170", "weight": "65", "bf": "", "act": "1.375"},
    "expect": ["本工具仅适用于 18–120 岁成年人"],
    "ref": "5 岁儿童被当作成人套 Mifflin 公式仍出 TDEE；新守卫应拒绝并提示仅适用于 18–120 岁成年人。默认 30/170/65 不含该提示。"
  },


{ slug:"healthcare/tdee-calculator", inputs:{age:"10",height:"140",weight:"35",bf:"",act:"1.55"}, expect:["本工具仅适用于 18–120 岁成年人"], ref:"TDEE 成人公式年龄边界：10 岁未填体脂不得套用 Mifflin-St Jeor 并生成减脂目标，必须拦截并提示未成年人改用儿童青少年方法或专业评估。" },
{ slug:"healthcare/tdee-calculator", inputs:{age:"17",height:"170",weight:"60",bf:"",act:"1.55"}, expect:["本工具仅适用于 18–120 岁成年人"], ref:"17 岁为未成年人，即使身高体重接近成人也不得输出成人 TDEE/减脂建议；旧实现允许 10–120 岁 ⇒ 会算出结果。" },
{ slug:"healthcare/tdee-calculator", inputs:{age:"30",height:"175",weight:"80",bf:"5",act:"1.55"}, expect:["体脂率 5% 不在 Katch-McArdle"], ref:"体脂率 5% 是表单合法值但不在 Katch 常用 5%–50% 开区间：必须显式说明已改用 Mifflin-St Jeor，不能静默切换。" },
{ slug:"healthcare/tdee-calculator", inputs:{age:"30",height:"175",weight:"80",bf:"5.1",act:"1.55"}, expect:["已使用 Katch-McArdle：体脂率 5.1%"], ref:"体脂率 5.1% 在 5%–50% 开区间，必须显式说明使用 Katch-McArdle，与实际计算一致。" },
{ slug:"healthcare/tdee-calculator", inputs:{age:"30",height:"175",weight:"80",bf:"",act:"1.55"}, expect:["未填写体脂率，使用 Mifflin-St Jeor"], ref:"体脂率留空时明确使用 Mifflin-St Jeor，不得让用户误以为按 0% 体脂走了 Katch。" },{
  slug: "healthcare/bmi-calculator",
  inputs: { height: "175", weight: "70" },
  clicks: ["var h=String(globalThis.__tbFs.readFileSync('tools/healthcare/bmi-calculator.html','utf8'));var off=h.indexOf('bmi_auto_history_off')>=0;var clr=h.indexOf('TBKit.history.clear')>=0;var all=h.indexOf('clearAutoHistory()')>=0;var lim=h.indexOf('最近 50 条')>=0&&h.indexOf('最近 20 条')>=0;var toggle=h.indexOf('bmiAutoHistOff')>=0;var ok=off&&clr&&all&&lim&&toggle;document.getElementById('__tbProbe').textContent='BMIAUTO '+(ok?'OK':'BAD');"],
  expect: ["BMIAUTO OK"],
  ref: "BMI 自动历史开关：bmi_auto_history_off=1 时有效计算不得写 TBKit 历史（rec=0）；关闭开关后恢复写入；清空自动快照须调用 TBKit.history.clear 并清空快照表。旧版无开关、清空仅删 bmi_history ⇒ BAD。"
}
,{
  slug: "healthcare/bmi-calculator",
  inputs: { height: "170", weight: "65", waist: "90" },
  clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};calc();var t=String(document.getElementById('adviceContent').innerHTML);var ok=t.indexOf('≠')<0&&t.indexOf('separate risk threshold')>=0&&t.indexOf('not interchangeable')>=0&&t.indexOf('Elevated')>=0;document.getElementById('__tbProbe').textContent='WHTR '+(ok?'OK':'BAD');"],
  expect: ["WHTR OK"],
  ref: "腰高比 90/170=0.529：英文态须输出 Elevated 与「本页 0.49–<0.54 分层 vs 心血管风险 WHtR≥0.5 是另一套界限、不可互换/不可单独诊断」的说明。旧版只称≥0.5风险增加，未解释 0.49–0.54 偏高带，且状态名仍中文 ⇒ BAD。"
}
,{
  slug: "healthcare/bmi-calculator",
  inputs: { height: "1", weight: "70" },
  clicks: ["calc();var t=document.getElementById('idealWeightContent').innerHTML;var ok=t.indexOf('100–250')>=0&&t.indexOf('已清除')>=0&&t.indexOf('Devine')<0&&t.indexOf('-87.1')<0;document.getElementById('__tbProbe').textContent='BMIEXT '+(ok?'OK':'BAD '+t.slice(0,80));"],
  expect: ["BMIEXT OK"],
  ref: "身高 1 cm 极端输入：理想体重区须提示成人公式范围 100–250 cm、检查单位并清除结论，不得显示 Devine −87.1 kg 等负值。旧版仅判非零有限 ⇒ BAD。"
 },

{ slug:"healthcare/gfr-cockcroft", inputs:{age:"50",weight:"70",scr:"88.4",sex:"1",height:"50",wtBasis:"ibw"}, clicks:["calc()"], expect:["Devine 理想体重公式得到非正数"], ref:"第392批：身高 50 cm 代入 Devine 男性 IBW=50+0.91×(50−152.4) 为负，选择 IBW 口径时必须拒绝，不能拿负体重算 CrCl。" }
  ,{ slug:"healthcare/egfr-calculator", inputs:{scr:"1",age:"50",sex:"3",scrUnit:"mgdl"}, clicks:["calc()"], expect:["请选择合法性别"], ref:"第392批：性别只接受 1/2，枚举外值不得按男性计算。" }
  ,{ slug: "healthcare/body-fat-estimator", inputs: {"weight":"20","height":"180","age":"1","sex":"1"}, expect: ["超出 Deurenberg"], ref: "第588批：儿童极端组合算出负体脂时不再输出数值，提示超出公式合理范围并建议其他方法；女性预设性别编码改为 2。" }

  ,{ slug: "healthcare/body-fat-estimator", inputs: {"weight":"65","height":"170","age":"30","sex":"1"}, clicks: ["document.querySelectorAll('#body_fat_estimatorPresets button')[2].click()"], expect: ["30.7", "体脂率"], ref: "第588批：中年女性预设 sex 由 0 改为 2，点击后不再触发非法性别，按 60kg/165cm/42 岁算出 30.7%。" }

  ,{ slug:"healthcare/bmi-calculator", inputs:{height:"170",weight:"69.2155"}, expect:["正常","69.36"], ref:"第756批：BMI=69.2155/1.7²≈23.95 按未舍入值 <24 判正常；中国标准正常范围上限按开放边界 24×1.7²=69.36 kg 显示（需 <69.36），旧实现按 23.9 舍入得 69.1 与分类矛盾。" }
  ,{ slug:"healthcare/bmi-calculator", inputs:{height:"170",weight:"69.36"}, expect:["超重","69.36"], ref:"第756批：体重 69.36 kg 对应 BMI=24.0，按 24 ≤ BMI < 28 应判超重，不得因显示舍入误归正常。" }
  ,{ slug:"healthcare/bmi-calculator", inputs:{height:"175",weight:"70"}, expect:["76.56","73.5"], ref:"第756批：WHO 正常范围上限按 25×1.75²=76.56 kg 向下截断、中国标准按 24×1.75²=73.5 kg（开放上限），不再使用 24.9/23.9 系数。" }
  ,{ slug:"healthcare/bmi-calculator", clicks:["var h=String(globalThis.__tbFs.readFileSync('tools/healthcare/bmi-calculator.html','utf8'));var ok=h.indexOf('18 岁及以上成人')>=0&&h.indexOf('儿童、青少年、孕妇')>=0&&h.indexOf('chinaMax:Math.floor(24*hM*hM*100)/100')>=0&&h.indexOf('whoMax:Math.floor(25*hM*hM*100)/100')>=0&&h.indexOf('每日减少 500-750')<0&&h.indexOf('300-500 kcal')<0&&h.indexOf('2型糖尿病风险')<0&&h.indexOf('getRiskLevel')<0;document.getElementById('__tbProbe').textContent='BMI756 '+((ok)?'OK':'BAD');"], expect:["BMI756 OK"], ref:"第756批：页面明确成人适用范围与不适用人群，开放上限按 24/25 未舍入计算，并清理固定热量处方与个体疾病风险分级。" },
{ slug:"healthcare/bmr-calculator", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync('tools/healthcare/bmr-calculator.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('rec.__tbScore')<0&&h.indexOf('Current result')>=0&&h.indexOf('_timer=setTimeout')>=0;document.getElementById('__tbProbe').textContent='BMRHIST '+(ok?'OK':'BAD');"], expect:["BMRHIST OK"], ref:"第865批：BMR 历史删除通过/未通过及有效性趋势，导出当前 BMR 结果与历史，节流尾随补记。" },
{"slug":"healthcare/bmr-calculator","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg240T==='function'&&__msg240T('复制失败，请手动复制','Copy failed; copy manually')==='Copy failed; copy manually';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg240T==='function'&&__msg240T('复制失败，请手动复制','Copy failed; copy manually')==='复制失败，请手动复制';document.getElementById('__tbProbe').textContent='HC240 '+(ok1&&ok2?'OK':'BAD');"],"expect":["HC240 OK"],"ref":"第240批：医疗计算工具英文/中文提示分支切换。"},
{"slug":"healthcare/apgar","inputs":{"appearance":"2","pulse":"2","grimace":"1","activity":"2","respiration":"2"},"clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};calc();var t=document.getElementById('result').textContent;if(/[\u4e00-\u9fff]/.test(t))throw new Error('CJK '+t.slice(0,80));"],"expect":["Apgar total score:","Score range:","Note: the Apgar score"],"ref":"第261批：英文态 Apgar 总分、评分区间与说明须完整英文输出，不得残留中文评分区间。"}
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

  const stat = analysisReportCostGuideChecks();
  const staticFails = stat.filter((s) => !s.ok);
  for (const s of staticFails) console.log("❌ [static] " + s.name);

  console.log("==== healthcare calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();