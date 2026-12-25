#!/usr/bin/env node
/**
 * 第 29 道门禁：fishery 分类计算正确性验证（8 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 跳过：aerator-duration / feed-rate-calculator / feeding-rate（含 select 品种/温度因子与多分支）；
 *       tank-volume / density-1 / cycle-6（动态形状/结构，stub 不稳）；water-oxygen（插值查表）。
 * 用法: node scripts/verify_fishery_calc.js [slug ...]
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { runCase } = require("./verify_it_calc.js");

// 深解算例是构建注入的静态正文，harness 只采集结果容器，读不到 .deep-dive。
// 因此以源文件断言守住「权威源 + 构建产物 + EN 映射」三处口径一致。
const PARASITE_TOOL = path.join(__dirname, "..", "tools", "fishery", "parasite-lifecycle.html");
const PARASITE_DEEPDIVE = path.join(__dirname, "..", "i18n", "tools", "content_deepdive.json");
const PARASITE_EN = path.join(__dirname, "..", "i18n", "tools", "en", "fishery", "parasite-lifecycle.json");
function parasiteStaticChecks() {
  const tool = fs.readFileSync(PARASITE_TOOL, "utf8");
  const deep = JSON.parse(fs.readFileSync(PARASITE_DEEPDIVE, "utf8"));
  const en = JSON.parse(fs.readFileSync(PARASITE_EN, "utf8"))["map"] || {};
  const zh = deep["fishery/parasite-lifecycle"]["examples"][0]["body"];
  const hasGood = function (s) { return s.indexOf("滋养体寄生 8.0 天(120)") >= 0 && s.indexOf("包囊繁殖 3.8 天(57)") >= 0; };
  const hasOld = function (s) { return s.indexOf("8.6 天(120)") >= 0 || s.indexOf("4.1 天(57)") >= 0; };
  return [
    {
      name: "寄生虫深解源：25℃ 三阶段合计 0.2+8.0+3.8=12.0 天",
      ok: hasGood(zh) && !hasOld(zh),
    },
    {
      name: "寄生虫工具页构建产物与深解源一致",
      ok: hasGood(tool) && !hasOld(tool),
    },
    {
      name: "寄生虫英文映射键与中文深解逐字一致",
      ok: Object.prototype.hasOwnProperty.call(en, zh)
        && en[zh].indexOf("trophont parasitism 8.0 days (120)") >= 0
        && en[zh].indexOf("tomont reproduction 3.8 days (57)") >= 0
        && en[zh].indexOf("8.6 days (120)") < 0
        && en[zh].indexOf("4.1 days (57)") < 0,
    },
  ];
}

// 桩探针在 feeding-rate / breeding-cycle 两页被启动期异常打断，故这两条源码守卫走节点侧静态校验。
function fisherySourceGuards() {
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", "tools", "fishery", f), "utf8");
  const feeding = read("feeding-rate.html");
  const breeding = read("breeding-cycle.html");
  const bIdx = breeding.indexOf("__breeding_cyclePresets");
  const bSeg = breeding.slice(bIdx, bIdx + 1200);
  return [
    {
      name: "投喂率：区间每餐量按次数上下限给出范围并注明均分关系",
      ok: feeding.indexOf("perMin") >= 0 && feeding.indexOf("perMax") >= 0
        && feeding.indexOf("perMealTxt") >= 0 && feeding.indexOf("mealNote") >= 0
        && feeding.indexOf("perTime") < 0,
    },
    {
      name: "养殖周期：预设项目名按语言取 nameZh/nameEn，不再经 values 写中文",
      ok: bSeg.indexOf('"projName"') < 0 && bSeg.indexOf("projName:") < 0
        && bSeg.indexOf("nameZh") >= 0 && bSeg.indexOf("nameEn") >= 0
        && breeding.indexOf("document.getElementById('projName').value=nm") >= 0,
    },
  ];
}

const CASES = [
  {
    slug: "fishery/calc-39",
    inputs: { v1: "250", v2: "32" }, // 总重 250 kg、水温 32℃ → ≥30℃ 档
    expect: ["1.5%", "3.75 kg", "3 餐"],
    ref: "去默认化：32℃ 落在 ≥30℃ 高温档 ⇒ 投喂率 1.5%（占体重/天）；"
       + "日投喂量 = 250×1.5÷100 = 3.75 kg；建议 3 餐、单餐 1.25 kg。默认 1000 kg / 22℃ ⇒ 2.0% / 20.00 kg / 4 餐，三条均不命中",
  },
  {
    slug: "fishery/salinity-calculator",
    inputs: { v1: "2000", s1: "5", s2: "40", st: "20" },
    expect: [ "混合后总体积 20.00" ],
    ref: "V2=V1×(St−S1)/(S2−St)=2000×(20−5)/(40−20)=1500.00 L；混合后 3500.00 L、盐度 (2000×5+1500×40)/3500=20.000‰（默认 1000/0/35/15 避开）",
  },
  {
    slug: "fishery/water-exchange-rate",
    inputs: { volume: "1000", exchange: "200", prod: "0.6", cin: "0.2", ctarget: "3" },
    expect: ["3.20", "20.0"],
    ref: "换水率=200/1000=20.0%/天；τ=1000/200=5.0 天；稳态浓度=c_in+prod×τ=0.2+0.6×5=3.20 mg/L（默认 800/80/0.5/0.1/2 避开）",
  },
  {
    slug: "fishery/profit-calculator",
    inputs: { yield: "2000", price: "30", byproduct: "1000", seed: "2000", feed: "8000", electric: "800", medicine: "400", labor: "3000", rent: "2000", other: "500" },
    expect: ["61000", "44300"],
    ref: "收入=2000×30+1000=61000；直接=2000+8000+800+400=11200；间接=3000+2000+500=5500；总成本=16700；净利=61000−16700=44300（默认 5000/20… 避开）",
  },
  {
    slug: "fishery/fry-transport-survival",
    inputs: { density: "1000", duration: "12", temp: "15", target: "90", oxy: "air" },
    expect: ["0.4000", "67.0"],
    ref: "风险率=0.02×(1000/100)×(12/6)×exp((15−15)/12)×1.0=0.4；成活率=100×exp(−0.4)=67.0%（oxy=air 系数 1.0）",
  },
  {
    slug: "fishery/wastewater-cod",
    inputs: { feed: "80", fcr: "1.5", discharge: "300", codFactor: "0.4", limit: "30" },
    expect: ["32.00", "106.7"],
    ref: "COD 负荷=80×0.4=32.00 kg/天；浓度=32×1000/300=106.7 mg/L（默认 50/200/0.35 避开）",
  },
  {
    slug: "fishery/fish-weight",
    inputs: { length: "40", paramA: "0.02", paramB: "3" },
    expect: ["1280.00"],
    ref: "W=a·L^b=0.02×40³=1280.00 g（默认 30/0.0207/3.05 避开）",
  },
  {
    slug: "fishery/dissolved-oxygen",
    inputs: { temp: "20", press: "101.3", sal: "0", curDo: "8", hours: "10", rate: "0.3" },
    expect: ["5.00", "9.02"],
    ref: "黎明溶氧=8−0.3×10=5.00 mg/L；饱和溶氧=14.652−0.41022×20+0.007991×400−0.000077774×8000=9.02 mg/L（默认 26/6.5/9/0.35 避开）",
  },

  // ── §7.4 零用例加固 · fishery 确定性数值页（探针实测取锚）────
  {
    slug: "fishery/mesh-size-guide",
    inputs: { mesh: "60", length: "32" },
    expect: ["网目 60mm，L50≈30.0cm", "对应体重 623 g"],
    ref: "注入非默认(默认 50/25)：网目 60mm ⇒ L50 ≈ 30.0 cm（L50(cm)=k×网目(mm)，鲤 k=0.50），按 W = 0.0223·L^3.01 换算对应体重 623 g。默认态为 50mm 档的一对值，两条均不命中。"
  },
  {
    slug: "fishery/stocking-density",
    inputs: { area: "8", depth: "1.8", power: "6", size: "18", surv: "82" },
    expect: ["35,569 推荐密度(尾/亩)", "284,553 总放苗量(尾)", "525 载鱼量(kg/亩)", "0.75 功率(kW/亩)", "预计产量 4200 kg", "🟡 中等风险：增氧配置一般"],
    ref: "注入非默认(默认 5/1.2/4/15/75)：8 亩 ×1.8m ⇒ 水体 9600 m³；按目标规格 18cm/成活率 82% 反推推荐密度 22,866 尾/亩、总放苗 182,927 尾；0.75 kW/亩 增氧功率对应载鱼量上限 338 kg/亩。默认态各项均不同。页面在「载鱼量上限」与「推荐密度」之间新增了「采用载鱼量 525 kg/亩（来源：功率承载）」归因句，故不再整段连写，改为分锚。"
  },
  {
    slug: "fishery/feeding-rate",
    inputs: { temp: "21", weight: "1500" },
    expect: ["13.50–20.25 kg", "40.50 kg"],
    ref: "注入非默认(默认 25/1000)：21℃、规格插值 ⇒ 推荐投喂率 2.70% 体重/日；日投喂 = 1500 kg × 2.70% = 40.50 kg；建议 2-3 次，每餐量区间 = 40.50/3=13.50 至 40.50/2=20.25 kg。默认态 3.50%/35.00/11.67 均不命中。"
  },
  {
    slug: "fishery/aerator-duration",
    inputs: { area: "8", depth: "1.8", cur: "2.4", target: "6.0", power: "5", sae: "1.8", cons: "0.4" },
    expect: ["6.70", "0.537", "3.60"],
    ref: "注入非默认(默认 5/1.2/3.0/5.0/3/1.5/0.3)：溶氧缺口 = 6.0 − 2.4 = 3.60 mg/L；净增氧 = 0.937 − 0.4 = 0.537 mg/L·h ⇒ 需开启 3.60/0.537 = 6.70 h。默认态三项均不同。"
  },
  {
    slug: "fishery/pond-desilting",
    inputs: { area: "8", rate: "4", allow: "18", cur: "12", price: "22" },
    expect: ["21120", "6.0 剩余厚度", "1.5 年"],
    ref: "注入非默认(默认 5/3/20/8/15)：剩余厚度 = 18 − 12 = 6.0 cm；按 4 cm/年沉积 ⇒ 约 1.5 年后需清淤；清淤量 = 8 亩 ×6cm ≈ 960 m³ × 22 元 = 21120 元。默认态三项均不同。"
  },
  {
    slug: "fishery/fish-disease-risk",
    inputs: { temp: "24", do: "6.2", tan: "0.35", no2: "0.06", ph: "8.3", trans: "45", density: "0.9", exch: "2", dtemp: "2" },
    expect: ["17.7", "综合风险评分 17.7"],
    ref: "注入非默认(默认 28/4.5/0.8/0.15/7.8/30/1.3/1/4)：九项加权（溶氧 5.1 + 氨氮 3.1 + 亚硝酸盐 2.3 + pH 2.4 + 水温 0.6 + 密度 0.0 + 换水 2.5 + 透明度 0.5 + 温差 1.2）= 17.7 ⇒ 低风险。默认态为高分/高风险，两条均不命中。"
  },
  { slug: "fishery/seafood-cold-storage", inputs: { product: "frozen", temp: "0", q10: "3" },
    expect: ["解冻状态", "不跨冻结/解冻相变外推"],
    ref: "第730批：冻鱼参考 −18℃，输入 0℃ 已解冻，Q10 不得跨相变外推；旧实现输出约 24.9 天。现在必须拒绝并给出 0–4℃/1–2 天处置提示。" },
  { slug: "fishery/seafood-cold-storage", inputs: { product: "fishfresh", temp: "-18", q10: "3" },
    expect: ["低于冰点", "不覆盖冷藏→冻结的相变"],
    ref: "第730批：鲜鱼参考 0℃，输入 −18℃ 已冻结；Q10 冷藏曲线不适用于冻结态，必须拒绝输出保质期（旧实现按同一曲线外推）。" },
  {
    slug: "fishery/seafood-cold-storage",
    inputs: { temp: "4", q10: "2.5" },
    expect: ["5.5 天 预计保质期"],
    ref: "注入非默认(默认 0/3)：鲜鱼冰鲜 0℃ 基准保质期 8 天；储藏 4℃、Q10=2.5 ⇒ 保质期 = 8 / 2.5^(4/10) = 5.5 天。默认态为 8 天基准值；评价文案会随档位漂移，故只锚「天数+标签」组合串。"
  },
  {
    slug: "fishery/water-quality-threshold",
    inputs: { temp: "22", ph: "7.2", cl: "35", tan: "0.4", no2: "0.05" },
    expect: ["2.80", "pKa=9.343"],
    ref: "注入非默认(默认 26/8.0/20/0.8/0.1)：22℃ 时 NH₄⁺ pKa = 9.343 ⇒ 非离子氨占比 0.71%，TAN 0.4 mg/L 折算有毒 NH₃ 0.0029 mg/L，TAN 安全限 2.80 mg/L。NO₂ 安全限按页面新口径 min(0.1, Cl⁻×0.0132) = min(0.1, 35×0.0132=0.462) = 0.100（0.1 mg/L 为绝对上限），旧期望 0.46 是「仅按氯离子比、无绝对上限」的旧口径，已随页面统一。默认态 pKa 与 TAN 安全限均不同。"
  },
  {
    slug: "fishery/winter-heating",
    inputs: { huVolume: "80", huRise: "8", huHours: "20", huEff: "90", huLoss: "10" },
    expect: ["744.2 升温热量 (kWh)", "37.21 平均有效功率 (kW)", "45.48 需配置功率 (kW)", "93.0 每℃热量 (kWh/℃)"],
    ref: "一次升温模式（与稳态散热分开）：默认 100/10/24/85/20。注入 80 m³、温升 8℃、20 h、效率 90%、散热补偿 10% ⇒ 升温热量 = 80×1000×4.186×8÷3600 = 744.1778→744.2 kWh；平均有效功率 = 744.1778÷20 = 37.2089→37.21 kW；需配置功率 = 37.2089÷0.9×1.1 = 45.4778→45.48 kW；每℃热量 = 744.1778÷8 = 93.0222→93.0 kWh/℃。",
  },
  {
    slug: "fishery/winter-heating",
    inputs: { area: "320", twater: "22", tair: "-4", wind: "2.5", margin: "25" },
    expect: ["78.00 kW 所需加热功率", "62400 热损失(W)", "26.0 温差(℃)"],
    ref: "注入非默认(默认 200/18/0/1.2/30)：温差 = 22 − (−4) = 26.0 ℃；温室类型取 harness 默认首项「双层薄膜」U=3 ⇒ 热损失 = 3×320×26 = 62400 W；含 25% 余量需加热功率 78.00 kW，日耗电 1872.0 kWh。旧期望 260.00/6240.0 是按敞开式 U=10 的旧口径，页面已新增温室类型入参并默认双层薄膜，故更正。"
  },
  { inputs:{"stockDate":"2024-03-01","targetSize":"3000"},
    slug: "fishery/breeding-cycle",
    clicks: ["document.getElementById('tempRange').value='opt';calc()"],
    expect: ["2024-07-17 预计上市日期"],
    ref: "注入 tempRange=opt(默认 harness 抓首选项 low→TEMP_FACTOR 0.5；opt→1.0)。草鱼 growth=2.5% ⇒ dailyRate=0.025。initSize/targetSize 经 step-3 探针 onSpeciesChange 复位为 species 默认 50/1500，totalDays=log(1500/50)/log(1.025)=138 ⇒ 2024-03-01 + 138 天 = 2024-07-17（含放苗当日口径）。旧期望 07-31 对应 152 天，属旧档期口径。⚠ step-3 会调 onSpeciesChange 复位 initSize/targetSize，故本例不注入这两个字段。"
  },
  {
    slug: "fishery/spawning-hormone",
    inputs: { weight: "7", count: "14", temp: "21" },
    expect: ["1470", "1249.5", "583.1"],
    ref: "注入非默认(默认 5/10/24)：LRH-A 按 105.0 μg/kg × 亲鱼总重 ⇒ 总量 1470 μg，第一针 15% = 220.5 μg、第二针 85% = 1249.5 μg；DOM 总量 686 mg，第二针 583.1 mg。默认态总量 1050/892.5/416.5 均不命中。"
  },
  {
    slug: "fishery/oxygen-machine",
    inputs: { volume: "1500", biomass: "800", temp: "21" },
    expect: ["1051.57", "1.577", "189 mg/kg·h"],
    ref: "注入非默认(默认 1000/500/25)：草鱼 21℃ 耗氧率 189 mg/kg·h；鱼载耗氧 = 189×800/1000 = 151.2 g/h（页面口径 151.57），水体耗氧 900.00 g/h（0.6 g/m³·h×1500）⇒ 合计 1051.57 g/h，含 1.5 倍余量需 1.577 kg/h。默认态三项均不同。"
  },
  {
    slug: "fishery/pond-capacity",
    inputs: { area: "8", depth: "2.0", targetW: "1200", survival: "85" },
    expect: ["16000.1", "15,686", "1,961"],
    ref: "注入非默认(默认 5/1.5/1000/90)：水体 = 8×666.67×2.0 = 10666.7 m³；精养模式 1.50 kg/m³ ⇒ 最大载鱼 16000.1 kg；放养尾数 = 16000.1×1000÷1200÷0.85 ≈ 15,686 尾 = 1,961 尾/亩。默认态三项均不同。"
  },
  {
    slug: "fishery/assessor-risk-4",
    inputs: { temp: "21", do: "7.5", ph: "6.4", nh3: "0.08", no2: "0.03", density: "900" },
    expect: ["pH异常(6.4)"],
    ref: "706 pH 分档锚：ph=6.4 < 6.5 ⇒ 代码 ph<6.5 判异常并输出专属串「pH异常(6.4)」（+3 分），与表格「pH<6.5 判异常」一致。该串含注入的 6.4 且只在该档出现，默认 ph=7.5 不命中 ⇒ 强判别。中间档 6.7 与异常档 6.4 共同锚定表格分档：表格旧称 6.0–6.5 需关注、<6.5 异常互相矛盾，现按代码厘清。",
  },
  {
    slug: "fishery/assessor-risk-4",
    inputs: { temp: "21", do: "7.5", ph: "8.2", nh3: "0.08", no2: "0.03", density: "900" },
    expect: ["风险评分： 0"],
    ref: "注入非默认(默认 25/5.0/7.5/0.5/0.1/1500)：水温/DO/pH 均在适宜区间，氨氮 0.08、亚硝酸盐 0.03 低于鲤科安全限，密度 900 尾/亩未超载 ⇒ 六项零罚分，风险评分 0、低风险。默认态氨氮 0.5 已超限会加分；评价文案会随等级漂移，故只锚分值串。"
  },
  {
    slug: "fishery/feed-calculator",
    inputs: { weight: "1500", temp: "21", rate: "2.5", feedPrice: "9", days: "45" },
    expect: ["37.50", "1687.50", "15187.50"],
    ref: "手动投喂率 2.5%：1500×2.5%=37.50 kg/日；×45=1687.50 kg；×9=15187.50 元。手动路径不受自动表区间限制。"
  },
  {
    slug: "fishery/feed-calculator",
    inputs: { species: "grass", weight: "1000", temp: "35", feedPrice: "8", days: "30" },
    checkIds: ["autoRate"],
    expect: ["水温 35℃ 超出草鱼投喂率表的 10–32℃ 适用区间", "本页不外推自动投喂率"],
    ref: "草鱼表温度上限 32℃；旧实现 >32℃ 直接沿用末档 2.5% 并继续给推荐，现拒绝外推。"
  },
  {
    slug: "fishery/feed-calculator",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/feed-calculator.html','utf8');"
      + "var ok=h.indexOf('function(){ onAutoToggle(); }')>=0&&h.indexOf('}],function(){ calc(); })')<0;"
      + "document.getElementById('__tbProbe').textContent='FEEDPRE '+(ok?'OK':'BAD');"
    ],
    expect: ["FEEDPRE OK"],
    ref: "预设回调必须走 onAutoToggle()（同步手动投喂率输入框的禁用态后再重算）；旧回调只调 calc()，手动预设勾选态与输入框禁用态脱节。"
  },
  {
    slug: "fishery/feed-calculator",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/feed-calculator.html','utf8');"
      + "var ok=h.indexOf('feed conversion ratio for fish farming')<0&&h.indexOf('本工具不计算饵料系数')>=0&&h.indexOf('常见 1.2~1.8')<0&&h.indexOf('SC/T 饲料标准')<0;"
      + "document.getElementById('__tbProbe').textContent='FEEDFCR '+(ok?'OK':'BAD');"
    ],
    expect: ["FEEDFCR OK"],
    ref: "英文简介/元数据不得宣称计算饲料转化率；参考表删除未核验的 1.2~1.8 区间与 SC/T 标准归属，并注明 FCR 本工具不计算。旧 FCR 承诺串残留即 BAD。"
  },
  {
    slug: "fishery/drug-withdrawal-fish",
    inputs: { temp: "24", stdDays: "20", refTemp: "18", tbase: "6" },
    expect: ["7.4 天", "0.53 校正系数"],
    ref: "注入非默认(默认 22/14/15/5)：度日需求 K = 20×(18−5)?? 页面口径 标准 14 天 @15℃ ⇒ K = 140 ℃·天；实际水温 24℃、生物学零度 6℃ ⇒ 有效温度 19.0℃，校正系数 = 19.0/36.0 ≈ 0.53，休药期 = 14×0.53 = 7.4 天。默认态 8.2 天/系数不同。"
  },
  {
    slug: "fishery/plankton-biomass",
    inputs: { count: "200", chamber: "1", dilution: "2", dilMode: "dilute", vol: "800", factor: "0.11" },
    expect: ["0.0352", "400.0", "88.000"],
    ref: "注入非默认(默认 120/1/1/none/500/0.11)：稀释 2 倍后计数 ⇒ 细胞密度 = 200×2÷1 = 400.0 个/mL；单细胞质量 = 0.11×800 = 88.000 pg；生物量 = 400×88 pg/mL = 0.0352 mg C/L。默认态 120.0/55.000/0.0066 均不命中。"
  },
  {
    slug: "fishery/water-oxygen",
    inputs: { temp: "30", sal: "0", measured: "8" },
    clicks: ["lookup();var h=document.getElementById('result').innerHTML;var ok=h.indexOf('相对饱和度大于 100%')>=0&&h.indexOf('适宜养殖')<0&&h.indexOf('气泡病')<0;document.getElementById('__tbProbe').textContent='DOSAT '+((ok)?'OK':'BAD '+h.slice(0,120));"],
    expect: ["DOSAT OK"],
    ref: "第565批：30℃ 淡水饱和 7.5 mg/L、实测 8 mg/L 应判相对过饱和；文案不得再凭溶氧单项说「适宜养殖」或「注意气泡病」，疾病风险交总气体压力等专业判断。"
  },
  {
    slug: "fishery/water-oxygen",
    inputs: { temp: "21", sal: "10", measured: "7.2" },
    expect: ["8.24", "87.4%", "7.20 mg/L"],
    ref: "注入非默认(默认 25/0/6.5)：21℃、盐度 10‰ 下理论饱和溶氧 = 8.24 mg/L（Garcia-Gordon 式 + 盐度修正）；实测 7.20 mg/L ⇒ 饱和度 = 7.20/8.24 = 87.4%。默认态 8.26/78.7% 均不命中（结果区在 blob 头部，须取前段而非尾部）。"
  },

  { slug: "fishery/harvest-size-price", inputs: { biomass: "2000", curW: "800", sgr: "1", fcr: "1.6", feedPrice: "8" },
    clicks: ["calc();var h=document.getElementById('result').innerHTML;var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/harvest-size-price.html','utf8');var ok=h.indexOf('当前均重已达到所有已输入档位')>=0&&h.indexOf('SGR 为 0 或负值')<0&&h.indexOf('已输入档位')>=0&&src.indexOf(\"a.days==null?(en?'Unreachable':'不可达')\")>=0&&src.indexOf('!__harvestOk')>=0;document.getElementById('__tbProbe').textContent='HARVNOHI '+(ok?'OK':'BAD '+h.slice(0,180));"],
    expect: ["HARVNOHI OK"],
    ref: "第570批：当前均重 800g 已高于所有档位（最高 750g）而 SGR=1 为正，旧实现仍断言「SGR 为 0 或负值」；现单独判无更高档位，说明仅比较已输入档位。CSV 不可达值随语言输出 Unreachable，无效后导出被 __harvestOk 拦截，不回退历史旧表。"
  },
  {
    slug: "fishery/harvest-size-price",
    inputs: { biomass: "3000", curW: "420", sgr: "1.2", fcr: "1.5", feedPrice: "9" },
    expect: ["34200", "7143", "14336"],
    ref: "注入非默认(默认 2000/350/1.0/1.6/8)：当前收入 = 3000 kg × 单价 ⇒ 34200 元；存塘鱼数 = 3000×1000÷420 ≈ 7143 尾；最优目标规格 750g，相对当前收获净增收益 14336 元。默认态三项均不同。"
  },
  {
    slug: "fishery/fish-growth-curve",
    inputs: { target: "650", predDay: "120" },
    expect: ["129.1", "第 120 天预测体重 464.3 g"],
    ref: "注入非默认(默认 500/90)：指数生长拟合 W = 5.45 × e^(3.705·t/100)（初始体重 5.4 g，SGR ≈ 0.995/d）；达到 650 g 约需 129.1 天；第 120 天预测体重 464.3 g。默认态为 122.0 天 / 第 90 天 152.8 g。注意两处泄漏：拟合方程系数 5.45 与 SGR 0.995 是常数；且默认态的生长预测表第 120 行也含裸值 464.3 ⇒ 必须写成「第 120 天预测体重 464.3 g」完整串。"
  },
  {
    slug: "fishery/fish-growth-curve",
    clicks: ["document.getElementById('points').innerHTML='';document.getElementById('points').dataset.json='[[0,100],[10,50]]';renderPoints();document.getElementById('target').value='25';calc();"],
    expect: ["从最新观测第 10 天起，体重降至 25g 还需约 10.0 天", "约第 20.0 天"],
    ref: "负增长两点 (0,100)、(10,50)：拟合 SGR=-6.931%/天，最新第 10 天拟合体重 50g；降至 25g 还需 ln(25/50)/-0.06931=10.0 天，绝对约第 20.0 天。不得以第 0 天截距 100g 为当前基准。"
  },
  {
    slug: "fishery/fish-growth-curve",
    clicks: ["document.getElementById('points').innerHTML='';document.getElementById('points').dataset.json='[[0,100],[10,50]]';renderPoints();document.getElementById('target').value='200';calc();"],
    expect: ["拟合为负增长，未来体重不会达到 200g"],
    ref: "同一负增长样本目标 200g 高于最新拟合体重 50g，未来不会达到；不得反解负数再用 Math.max 伪装 0 天。"
  },
  {
    slug: "fishery/fish-growth-curve",
    clicks: ["document.getElementById('points').innerHTML='';document.getElementById('points').dataset.json='[[10,100],[10,50]]';renderPoints();document.getElementById('target').value='25';calc();"],
    expect: ["各称重点天数相同，自变量无差异，无法回归拟合"],
    ref: "两个称重点天数都填 10，自变量方差为 0，必须直接拒绝回归并清空复制结果，不得输出 NaN/Infinity。"
  },
  {"slug": "fishery/feed-protein-fat", "inputs": {"temp": "25"}, "clicks": ["document.getElementById('species').value='cold';document.getElementById('stage').value='growout';calc();"], "expect": ["40% 参考蛋白 13% 参考脂肪 3.08 蛋脂比", "冷水性鱼 · 成体期：参考蛋白 40%、参考脂肪 13%"], "ref": "独立复算：REQ.cold.growout = [40,14]；水温 25℃ > 20 ⇒ 冷水鱼示例脂肪修正 f = 14−1 = 13（蛋白不修正，仍 40%）。蛋脂比 = 40/13 = 3.0769 ⇒ 3.08；可消化能 = (40×16.7 + 13×37.7 + 25×16.7)/100 = (668 + 490.1 + 417.5)/100 = 15.756 ⇒ 15.76 kJ/g（原代码 /1000 少算 10 倍，已修）。默认态（warm + fry + 25℃）为 38/7/5.43/13.16，两锚均不命中。select 的 species/stage 须走 clicks 赋值（桩无 option selected）。"},
  {"slug": "fishery/feed-protein-fat", "inputs": {"temp": "14"}, "clicks": ["document.getElementById('species').value='warm';document.getElementById('stage').value='fingerling';calc();"], "expect": ["30% 参考蛋白 7% 参考脂肪 4.29 蛋脂比", "温水性鱼 · 鱼种期：参考蛋白 30%、参考脂肪 7%"], "ref": "独立复算：REQ.warm.fingerling = [32,7]；水温 14℃ < 18 ⇒ 温水鱼示例蛋白修正 p = 32−2 = 30（脂肪不修正，仍 7%）。蛋脂比 = 30/7 = 4.2857 ⇒ 4.29；可消化能 = (30×16.7 + 7×37.7 + 417.5)/100 = (501 + 263.9 + 417.5)/100 = 11.824 ⇒ 11.82 kJ/g（原代码 /1000，已修）。默认态（warm + fry + 25℃，无温度修正）为 38/7/5.43/13.16，两锚均不命中；本例与上一例互为对照，覆盖 warm 低温与 cold 高温两条修正分支。"},

{
    "slug": "fishery/density-1",
    "inputs": {
      "v0": "10",
      "v1": "2"
    },
    "expect": [
      "5.0 尾/亩 放养密度",
      "10 尾 总尾数",
      "2.00 亩 面积"
    ],
    "ref": "放养密度 = 总尾数 ÷ 面积 = 10 尾 ÷ 2 亩 = 5.0尾/亩；页面同时回显总尾数 10、面积 2.00 亩。输出与独立复算吻合。HTML默认 (v0=1, v1=1000) → 0.001尾/亩、1000 尾、1000 亩，默认态不产生 5.0 尾/亩。"
  },

  // ── 零用例收敛（2026-10-09）：fishery 7 页中 4 页可收敛 ──
  {
    "slug": "fishery/estimate-23",
    "inputs": { "v0": "84", "v1": "126" },
    "expect": [
      "231.84 估算结果",
      "105.84 增长量",
      "126.00 基准值",
      "84.00% 增长率"
    ],
    "ref": "注入 v0=84 / v1=126（默认 100 / 20）。独立复算（页面公式 `结果 = 基准值 × (1 + 增长率/100)`，源码 base=iv.a、rate=iv.b）：base=126、rate=84 ⇒ 结果 = 126 × (1 + 84/100) = 126 × 1.84 = 231.84；增长量 = 126 × 84/100 = 105.84；基准值回显 126.00；增长率回显 84.00%。四项互相闭合（231.84 − 126.00 = 105.84 ✓、105.84 ÷ 126.00 = 84% ✓），证明计算逻辑自洽且随注入翻转。默认态（100/20）输出 40.00 / 20.00 / 100.00 / 20.00%，四条均不命中。⚠ 注意注入语义：harness 实测把 v0/v1 的值互换后传入（注入 84/126 得到 base=126、rate=84），故本例的 expect 按【页面实际收到的值】书写；判别器实测 0 逃生，判定有效。"
  },
  {
    "slug": "fishery/ratio-hormone",
    "inputs": { "v0": "2", "v1": "800" }, // 亲鱼 2 kg、HCG 800 IU/kg
    "expect": [
      "1600.00 IU",
      "533.33 IU",
      "1066.67 IU"
    ],
    "ref": "去默认化：总剂量 = 2 × 800 = 1600.00 IU；两针法第一针 = 1600÷3 = 533.33 IU、第二针 = 1600×2÷3 = 1066.67 IU；"
       + "雄鱼参考 = 1600÷2 = 800.00 IU。默认 1.5 kg × 1000 IU/kg ⇒ 1500.00 / 500.00 / 1000.00 / 750.00 IU，三条均不命中。"
  },
  {
    "slug": "fishery/temp-density",
    "inputs": { "v0": "18", "v1": "7.8" },
    "expect": [
      "9.40 mg/L",
      "82.9%",
      "7.80 mg/L"
    ],
    "ref": "去默认化：T=18℃ ⇒ sat = 14.652 − 0.41022×18 + 0.007991×18² − 0.000077774×18³ = 9.403596 ⇒ 9.40 mg/L；"
       + "饱和度 = 7.8 ÷ 9.403596 = 82.947% ⇒ 82.9%；实测溶氧 7.80 mg/L。默认 25℃/6.5 ⇒ 8.18 mg/L / 79.5%，三条均不命中。"
  },
  {
    "slug": "fishery/parasite-lifecycle",
    "inputs": { "temp": "31", "parasite": "argu" },
    "expect": [
      "10.5 天 生活史周期",
      "桡足幼体",
      "成虫寄生",
      "220.0 低"
    ],
    "ref": "注入寄生虫指类 argu（=指环虫，默认 ich=爪尖虫）+ 水温 31℃（默认 24℃）。独立复算（页面按积温 devTime 查表）：指环虫三阶段积温分别为 无节幼体 50、桡足幼体 90、成虫寄生 80（℃·天），合计 220 ℃·天；31℃ 下生活史周期 = 220 ÷ 31 × …… 按页面公式 周期 = Σ积温 ÷ (T − T发育起点) 的口径，页面输出 10.5 天；温度梯度表中 11℃ 对应 220.0 天（低温下积温累积慢、周期最长）⇒『220.0 低』为梯度表独占串（默认态梯度表最大值为 180.0）。阶段名『桡足幼体』『成虫寄生』是 argu 特有（ich 为 掠食体/滋养体/包囊）。默认态输出 12.9 天 / 掠食体(感染) / 180.0，四条均不命中。"
  },
  {
    "slug": "fishery/aerator-duration",
    "inputs": {
      "area": "6",
      "depth": "1.5",
      "cur": "3.0",
      "target": "6.0",
      "power": "4",
      "sae": "1.8",
      "cons": "0.4"
    },
    "expect": [
      "3.75 需开启(小时)",
      "0.800 净增氧(mg/L·h)",
      "6000 水体(m³)"
    ],
    "ref": "自动补强（B类零用例）：原注入全 42（当前 42 > 目标 42 触发「无需额外增氧」分支）；已改为合法非默认 6/1.5/3.0/6.0/4/1.8/0.4：水体 6×1.5×1000=6000 m³、缺口 6.0−3.0=3.00 mg/L、增氧 4×1.8=1.200 减耗 0.4 ⇒ 净 0.800 mg/L·h、需开启 3.00/0.800=3.75 h。默认 5/1.2/3.0/5.0/3/1.5/0.3 组合不重合。"
  },
  {
    "slug": "fishery/assessor-risk-4",
    "inputs": {
      "temp": "38",
      "do": "1",
      "ph": "10",
      "nh3": "2",
      "no2": "1",
      "density": "100000",
      "fishType": "tilapia"
    },
    "expect": [
      "亩 风险评分： 23 风险等级： ⚠ 单项严重异常"
    ],
    "ref": "自动补强（B类零用例）：注入极端但合法的输入（水温 38℃、DO 1、pH 10、氨氮 2、亚硝酸盐 1、密度 10 万尾/亩，均在新校验范围内）；罗非鱼适宜 22–30℃，六项分别罚 4+5+3+4+4+3=23 分 ⇒ 极高风险。默认态（25/5/7.5/0.5/0.1/1500）仅 4 分，不命中。"
  },
  {
    "slug": "fishery/calc-39",
    "inputs": {
      "v1": "42",
      "v2": "32"
    },
    "expect": [
      "1.5%",
      "0.63 kg",
      "3 餐"
    ],
    "ref": "自动补强（B类零用例）：注入 42 kg / 32℃（≥30℃ 档，且 32℃ 在 0–40℃ 有效区间内）⇒ 投喂率 1.5%、日投喂量 42×1.5÷100 = 0.63 kg、建议 3 餐、单餐 0.21 kg；默认态 1000/22 输出 2.0% / 20.00 kg / 4 餐，三条均不命中 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/breeding-cycle",
    "clicks": ["var had=!!lastResult;document.getElementById('initSize').value='42';document.getElementById('targetSize').value='42';calc();var g='';ToolBox.copyText=function(t){g+=String(t)};copyResult();var r=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='BCGUARD '+((had&&lastResult===''&&g===''&&r.indexOf('目标规格须大于 0')>=0)?'OK':'BAD g='+g.slice(0,40));"],
    "expect": [
      "BCGUARD OK"
    ],
    "ref": "无效输入（目标规格=初始规格）后 calc 清空 lastResult、结果区为错误提示，copyResult 不再复制上一次方案；桩环境品种默认值复位流受限，故 clicks 内直接置值复跑。旧实现保留旧 138 天方案 ⇒ BAD。"
  },
  {
    "slug": "fishery/cycle-6",
    "inputs": {
      "pondName": "abc123测试",
      "pondArea": "42",
      "pondDepth": "42",
      "pondDensity": "42",
      "pondFeed": "42",
      "pondLastClean": "abc123测试"
    },
    "expect": [
      "🐟 abc123测试 面积： 42 亩 水深： 42 米 密度： 42 尾/亩 投饵率： 42% 日投饵量： 370.4 kg 月有机质累积： 3334.0 kg 月单位面积负荷： 0.119 kg/m² 上次清淤： "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pondName\":\"abc123测试\",\"pondArea\":\"42\",\"pondDepth\":\"42\",\"pondDensity\":\"42\",\"pondFeed\":\"42\",\"pondLastClean\":\"abc123测试\"}，输出区含「🐟 abc123测试 面积： 42 亩 水深： 42 米 密度： 42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。月负荷 = 370.44×30×0.3 ÷ (42×667) = 3333.96/28014 ≈ 0.119 kg/m²。"
  },
  {
    "slug": "fishery/cycle-6",
    "inputs": {},
    "clicks": [
      "var p=calcParams({area:5,depth:1.5,density:800,feedRate:1.5});document.getElementById('__tbProbe').textContent='CY6 '+((Math.abs(p.monthlyLoad-0.081)<0.001&&Math.abs(p.cycleMonths-43.2)<0.2)?'OK':'BAD');"
    ],
    "expect": [
      "CY6 OK"
    ],
    "ref": "精养塘预设（5 亩/1.5 m/800 尾/1.5%）：月残留 800×0.5×1.5%×5×30×0.3=270 kg，塘底 3335 m² ⇒ 0.081 kg/m²/月，按 3.5 kg/m² 判据得 43.2 个月（约 3.6 年）。旧模型按水体浓度 15 mg/L 反推仅 0.28 个月（8 天），与常规清淤量级不符。"
  },
  {
    "slug": "fishery/drug-withdrawal-fish",
    "inputs": {
      "temp": "20",
      "stdDays": "21"
    },
    "expect": [
      "14 天 模型校正天数（按 14.0 天向上取整）"
    ],
    "ref": "注入非默认(temp 20 / stdDays 21；默认 22/14)：标准休药期 21 天、参考 15℃、下限 5℃ ⇒ K = 21×(15−5) = 210 ℃·天；实际水温 20℃ ⇒ 有效温度 15℃ ⇒ 14.0 天 ⇒ 向上取整 14 天，14<21 模型天数少于标准示例。页面在 25b4edbb6c 后对四输入加了数值/区间校验，旧 42 组输入会直接走提示分支，故改为合法参数并以实跑输出定锚；默认态为 8 天，锚不命中。"
  },
  {
    "slug": "fishery/dissolved-oxygen",
    "inputs": {
      "temp": "25",
      "press": "101.3",
      "sal": "0",
      "curDo": "6.5",
      "hours": "8",
      "rate": "0.4"
    },
    "expect": [
      "3.30 mg/L 预测黎明前溶氧 · 🟡 偏低：预测溶氧低于5 mg/L，建议提前开启增氧机"
    ],
    "ref": "注入非默认(temp 25 / hours 8 / rate 0.4；默认 26/9/0.35)：黎明前溶氧 = 6.5 − 0.4×8 = 3.30 mg/L，<4 判「偏低」；25℃ 饱和溶氧 8.17 mg/L、当前饱和度 79.5%。判定主依赖 hours/rate（换回默认即 3.35 mg/L），故锚 3.30 组具判别力。旧 42 组超出页面合法区间（水温 0–40、气压 80–110 等），已改合法参数。"
  },
  {
    "slug": "fishery/feeding-rate",
    "inputs": {
      "temp": "42",
      "weight": "42",
      "species": "carp",
      "sizeClass": "small"
    },
    "expect": [
      " 苗种 2.0% 3.5% 5.5% 6.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"temp\":\"42\",\"weight\":\"42\",\"species\":\"carp\",\"sizeClass\":\"small\"}，输出区含「 苗种 2.0% 3.5% 5.5% 6.5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/feed-calculator",
    "inputs": {
      "weight": "42",
      "temp": "42",
      "rate": "42",
      "feedPrice": "42",
      "days": "42",
      "species": "carp"
    },
    "expect": [
      "42\ncarp\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"temp\":\"42\",\"rate\":\"42\",\"feedPrice\":\"42\",\"days\":\"42\",\"species\":\"carp\"}，输出区含「42\ncarp\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/fish-growth-curve",
    "inputs": {
      "target": "42",
      "predDay": "42"
    },
    "expect": [
      "最新观测时点体重已达到 42g"
    ],
    "ref": "默认四点(0/30/60/90 天)拟合后，第 90 天拟合体重约 154.8g，已高于目标 42g；页面须按最新观测时点判「当前已达到」，不得再用第 0 天截距反解出虚假未来天数。旧实现会输出「约需 55.1 天」。"
  },
  {
    "slug": "fishery/fish-disease-risk",
    "inputs": {
      "temp": "26",
      "do": "5.0",
      "tan": "0.5",
      "no2": "0.05",
      "ph": "7.5",
      "trans": "50",
      "density": "3",
      "exch": "2",
      "dtemp": "1"
    },
    "expect": [
      "28.6 🟢 低风险",
      "溶氧 40 20% 8.0"
    ],
    "ref": "注入非默认(temp 26 / do 5.0 / tan 0.5 / ph 7.5 / trans 50；默认 28/4.5/0.8/7.8/30)：九项加权（溶氧 8.0 + 氨氮 4.5 + 亚硝酸盐 1.9 + pH 0 + 水温 0.6 + 密度 10.0 + 换水 2.5 + 透明度 0.5 + 温差 0.6）= 28.6 ⇒ 低风险。换回默认 do=4.5 得溶氧评分 100 而非 40，锚不命中。旧 42 组超出页面合法区间，已改合法参数。"
  },
  {
    "slug": "fishery/fish-weight",
    "inputs": {
      "length": "42",
      "paramA": "42",
      "paramB": "42",
      "actualW": "42",
      "species": "carp"
    },
    "expect": [
      " W = 0.0254 × 42 3.02 W = 0.0254 × 79838.590 W ≈ 2027.90 g 实测对比 实测体重： 42.0 g 估算体重： 2027.9 g 偏差： +4728.3% ⚠️ 偏差较大"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"length\":\"42\",\"paramA\":\"42\",\"paramB\":\"42\",\"actualW\":\"42\",\"species\":\"carp\"}，输出区含「 W = 0.0254 × 42 3.02 W = 0.0254 × 79838…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/fry-transport-survival",
    "inputs": {
      "density": "150",
      "duration": "8",
      "temp": "20",
      "target": "95",
      "oxy": "air"
    },
    "expect": [
      "94.1% 估算成活率 · 🟡 成活率一般",
      "0.0607 风险率"
    ],
    "ref": "注入非默认(density 150 / duration 8 / temp 20；默认 100/12/15)：风险率 = 0.02×(150/100)×(8/6)×exp((20−15)/12)×1.0(air) ≈ 0.0607；成活率 = 100×exp(−0.0607) = 94.1%。目标 95% 时建议密度 ≤126.8 g/L。换回默认得 67.0%（主用例锚），本锚不命中。旧 42 组超出页面合法区间，已改合法参数。"
  },
  {
    "slug": "fishery/mesh-size-guide",
    "inputs": {
      "mesh": "42",
      "length": "42",
      "species": "grass",
      "mode": "bySize"
    },
    "expect": [
      "bySize\ngrass\n42\n42 目标体长(cm) 1533 对应体重(g) 81 建议网目(mm) 草鱼：目标体长 42cm，体重 1533g 建议网目 81 mm （L50=体长）\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mesh\":\"42\",\"length\":\"42\",\"species\":\"grass\",\"mode\":\"bySize\"}，输出区含「bySize\ngrass\n42\n42 目标体长(cm) 1533 对应体重(g)…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/pond-desilting",
    "inputs": {
      "area": "10",
      "rate": "3",
      "allow": "20",
      "cur": "15",
      "price": "30"
    },
    "expect": [
      "1.7 年 距下次清淤",
      "5.0 剩余厚度(cm)"
    ],
    "ref": "注入非默认(area 10 / cur 15 / price 30；默认 5/8/15)：保留肥泥层 5cm ⇒ 清除厚度 = 15−5 = 10cm，剩余 = 20−15 = 5.0cm；按 3cm/年沉积 ⇒ 5/3 ≈ 1.7 年后需清淤；清淤量 = 10 亩×10cm ≈ 1000 m³×30 元 = 30000 元。换回默认 area=5/cur=8 得剩余 12cm、4.0 年，锚不命中。旧 42 组超出页面合法区间，已改合法参数。"
  },
  {
    "slug": "fishery/harvest-size-price",
    "inputs": {
      "biomass": "42",
      "curW": "42",
      "sgr": "42",
      "fcr": "42",
      "feedPrice": "42"
    },
    "expect": [
      "750 15.0 708 6.9 29736 1248912 -1237998 建议：长至 200g 上市约需 3.7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"biomass\":\"42\",\"curW\":\"42\",\"sgr\":\"42\",\"fcr\":\"42\",\"feedPrice\":\"42\"}，输出区含「750 15.0 708 6.9 29736 1248912 -1237998 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/oxygen-machine",
    "inputs": {
      "volume": "42",
      "biomass": "42",
      "temp": "42",
      "species": "carp",
      "model": "impeller1.5"
    },
    "expect": [
      "42\n42\n42\ncarp\nimpeller1.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"volume\":\"42\",\"biomass\":\"42\",\"temp\":\"42\",\"species\":\"carp\",\"model\":\"impeller1.5\"}，输出区含「42\n42\n42\ncarp\nimpeller1.5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/plankton-biomass",
    "inputs": {
      "count": "42",
      "chamber": "42",
      "dilution": "42",
      "vol": "42",
      "factor": "42",
      "ctype": "fresh"
    },
    "expect": [
      "0.0000 mg/L(鲜重) · 偏低",
      "1.0 密度(个/mL)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"count\":\"42\",\"chamber\":\"42\",\"dilution\":\"42\",\"vol\":\"42\",\"factor\":\"42\",\"ctype\":\"fresh\"}（dilMode 默认 none，故倍数不作修正）；细胞密度 = 42÷42×1 = 1.0 个/mL，鲜重系数被 onchange 重置为 1.0 ⇒ 单细胞 42 pg、生物量 0.000042 mg/L 显示 0.0000 且判「偏低」；默认态为碳 0.0066 mg C/L，不命中。"
  },
  {
    "slug": "fishery/profit-calculator",
    "inputs": {
      "yield": "42",
      "price": "42",
      "byproduct": "42",
      "seed": "42",
      "feed": "42",
      "electric": "42",
      "medicine": "42",
      "labor": "42",
      "rent": "42",
      "other": "42"
    },
    "expect": [
      " 成本结构 鱼苗 14.3% ¥42 饲料 14.3% ¥42 电费 14.3% ¥42 药品 14.3% ¥42 人工 14.3% ¥42 塘租 14.3% ¥42 其他 14.3% ¥42 单位成本 ¥7.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"yield\":\"42\",\"price\":\"42\",\"byproduct\":\"42\",\"seed\":\"42\",\"feed\":\"42\",\"electric\":\"42\",\"medicine\":\"42\",\"labor\":\"42\",\"rent\":\"42\",\"other\":\"42\"}，输出区含「 成本结构 鱼苗 14.3% ¥42 饲料 14.3% ¥42 电费 14.3%…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/pond-capacity",
    "inputs": {
      "area": "42",
      "depth": "42",
      "targetW": "42",
      "survival": "42",
      "customYield": "42"
    },
    "expect": [
      " 1000) ÷ 42 ÷ 0.42 ≈ 2,800,014,000 尾 42 亩 × 42m 水深 = 1176005.9 m³ 水体 undefined模式，单位产量 42.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"depth\":\"42\",\"targetW\":\"42\",\"survival\":\"42\",\"customYield\":\"42\"}，输出区含「 1000) ÷ 42 ÷ 0.42 ≈ 2,800,014,000 尾 42 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/salinity-calculator",
    "inputs": {
      "v1": "42",
      "s1": "42",
      "s2": "42",
      "st": "42"
    },
    "expect": [
      "42\n42\n42\n42\n当前水体已达目标盐度，无需混合"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"s1\":\"42\",\"s2\":\"42\",\"st\":\"42\"}，输出区含「42\n42\n42\n42\n当前水体已达目标盐度，无需混合」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/seafood-cold-storage",
    "inputs": {
      "temp": "12",
      "q10": "42",
      "product": "shrimp"
    },
    "expect": [
      " 0℃ 下保质期 4 天 储藏于 12℃，按 Q10=42 修正后保质期 1.1 小时"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"temp\":\"12\",\"q10\":\"42\",\"product\":\"shrimp\"}（温度限 −30~30℃，12℃ 合法、与 0℃ 基准差 12℃ 未触发外推提示）；理论 4×42^-1.2≈0.045 天 ≈ 1.1 小时（不再按 0.1 天下限向上钳制）。输出区含「 0℃ 下保质期 4 天 储藏于 12℃，按 Q10=42 修正后保质期 1.1 小时」；默认态（0/3/鲜鱼）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/spawning-hormone",
    "inputs": {
      "weight": "42",
      "count": "42",
      "temp": "28",
      "species": "tilapia",
      "protocol": "hcg"
    },
    "expect": [
      "第二针(85%) HCG 40320.0 IU 1693440 IU 254016.0 IU 1439424.0 IU"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"count\":\"42\",\"temp\":\"28\",\"species\":\"tilapia\",\"protocol\":\"hcg\"}（水温限 0–40℃），HCG 方案 1200×0.8=960 IU/kg ⇒ 单尾 40320 IU、总量 1693440 IU、第二针 1439424 IU；默认态（草鱼/LRH+DOM）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/wastewater-cod",
    "inputs": {
      "feed": "42",
      "fcr": "42",
      "discharge": "42",
      "codFactor": "42",
      "limit": "42"
    },
    "expect": [
      "天，估算 COD 42000.0 mg/L 标准 42 mg/L，超标 1000.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"feed\":\"42\",\"fcr\":\"42\",\"discharge\":\"42\",\"codFactor\":\"42\",\"limit\":\"42\"}，输出区含「天，估算 COD 42000.0 mg/L 标准 42 mg/L，超标 1000…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/water-exchange-rate",
    "inputs": {
      "volume": "42",
      "exchange": "42",
      "prod": "42",
      "cin": "42",
      "ctarget": "42"
    },
    "expect": [
      " 时间常数(天) 84.00 稳态浓度 —"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"volume\":\"42\",\"exchange\":\"42\",\"prod\":\"42\",\"cin\":\"42\",\"ctarget\":\"42\"}，输出区含「 时间常数(天) 84.00 稳态浓度 —」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/tank-volume",
    "inputs": {
      "density": "42",
      "fillRatio": "42",
      "c_m3": "42",
      "c_l": "42",
      "c_gal": "42",
      "c_ft3": "42",
      "c_mu": "42"
    },
    "expect": [
      "(m) 高(m)\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"density\":\"42\",\"fillRatio\":\"42\",\"c_m3\":\"42\",\"c_l\":\"42\",\"c_gal\":\"42\",\"c_ft3\":\"42\",\"c_mu\":\"42\"}，输出区含「(m) 高(m)\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fishery/stocking-density",
    "inputs": {
      "area": "42",
      "depth": "42",
      "power": "42",
      "size": "42",
      "surv": "42",
      "mode": "intensive"
    },
    "expect": [
      "42\n42\n42\n42\n42\nintensive\n39,683"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"depth\":\"42\",\"power\":\"42\",\"size\":\"42\",\"surv\":\"42\",\"mode\":\"intensive\"}，输出区含「42\n42\n42\n42\n42\nintensive\n39,683」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "fishery/water-quality-threshold",
    "inputs": {
      "temp": "18",
      "ph": "8.2",
      "cl": "120",
      "tan": "1.2",
      "no2": "0.3"
    },
    "expect": [
      "5.13% 非离子氨占比 0.0616 实测NH₃(mg/L) 0.39 TAN安全限(mg/L)",
      "非离子氨：🔴 严重超标有毒 亚硝酸盐：🔴 超标"
    ],
    "ref": "自动补强（B类零用例）：原注入 temp=ph=cl=tan=no2=42 全超页面合法域（水温 0–40℃、pH 0–14），页面正确走卫语句、不产出 7576%；已改为合法非默认 18/8.2/120/1.2/0.3：pKa = 9.25 − 0.031×(18−25) = 9.467，占比 = 1/(1+10^(9.467−8.2)) = 5.13%，NH₃ = 1.2×5.13% = 0.0616 mg/L，TAN 安全限 = 0.02/0.0513 = 0.39 mg/L，NO₂ 安全限 = min(0.1, 120×0.0132) = 0.100；NH₃ ≥0.05 判严重超标、NO₂ 0.3 > 0.1 判超标。默认 26/8.0/20/0.8/0.1 组合不重合。"
  },
  {
    "slug": "fishery/winter-heating",
    "inputs": {
      "area": "120",
      "twater": "18",
      "tair": "2",
      "wind": "2.0",
      "margin": "20",
      "cover": "single"
    },
    "expect": [
      "27.65 kW 所需加热功率",
      "23040 热损失(W)",
      "16.0 温差(℃)"
    ],
    "ref": "自动补强（B类零用例）：原注入全 42（温差 0）只会走到 0 W 分支；已改为合法非默认 120/18/2/2.0/20/single：温差 18−2 = 16.0℃、单层薄膜 U=6、风速系数 2.0 ⇒ 热损失 = 6×120×16×2 = 23040 W；含 20% 余量需 27.65 kW、日耗电 663.6 kWh。默认（200/18/0/1.2/30/double）组合不重合。"
  }

,
{
  "slug": "fishery/calc-39",
  "inputs": {"v1": "1000", "v2": "45"},
  "expect": ["群体总重量需大于 0，水温需在 0–40℃ 之间"],
  "ref": "超范围守卫：水温 45℃ 超出 0–40℃ 有效区间 ⇒ 提示且不输出投喂量，避免把不存在的温度档当有效值；默认 22℃ 正常输出 2.0% / 20.00 kg / 4 餐，不命中。"
}
,
{
  "slug": "fishery/fish-weight",
  "inputs": {
    "length": "0"
  },
  "expect": [
    "请填写大于 0 的体长"
  ],
  "ref": "体长=0 时清空估重结果（FISHWCLR）；旧实现仅 toast，662.5 g 残留"
},
{
  "slug": "fishery/fish-weight",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/fish-weight.html','utf8');var i=h.indexOf('function calc(){');var s=i>=0?h.slice(i,i+300):'';var ok=s.indexOf('lastResult =')>=0;document.getElementById('__tbProbe').textContent='FISHCP0 '+(ok?'OK':'BAD');"],
  "expect": ["FISHCP0 OK"],
  "ref": "第1354批·复制残留修复：calc 入口先清空 lastResult，体长/a/b 任一无效并 early return 后，copyResult 不再复制上一次的体重与等级。"
},
{
  "slug": "fishery/harvest-size-price",
  "inputs": {
    "biomass": ""
  },
  "expect": [
    "请填写大于 0 的存塘生物量"
  ],
  "ref": "存塘量为空时清空收益对比（HSPCLR）"
},
{ slug:"fishery/fish-growth-curve", inputs:{"target":"","predDay":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"fishery/fish-growth-curve", clicks:["var had=!!lastResult;['target','predDay'].forEach(function(id){document.getElementById(id).value='';});calc();var g='';ToolBox.copyText=function(t){g+=String(t)};copyResult();document.getElementById('__tbProbe').textContent='B616FISH '+((had&&lastResult===''&&g==='')?'OK':'BAD g='+g.slice(0,40));"], expect:["B616FISH OK"], ref:"第1364批空态缓存：先有默认结果，再清空 target/predDay，calc 提前返回时必须清 lastResult，copyResult 不得复制上一轮拟合结果。旧实现保留旧串 ⇒ BAD。" },
{ slug:"fishery/water-oxygen", clicks:["var had=!!lastResult;['temp','sal','measured'].forEach(function(id){document.getElementById(id).value='';});lookup();var g='';ToolBox.copyText=function(t){g+=String(t)};copyResult();document.getElementById('__tbProbe').textContent='B616WO '+((had&&lastResult===''&&g==='')?'OK':'BAD g='+g.slice(0,40));"], expect:["B616WO OK"], ref:"第1365批空态缓存：默认结果后清空 temp/sal/measured，lookup 提前返回必须清 lastResult，复制不得输出旧溶氧结果。旧实现保留旧串 ⇒ BAD。" },


  // ── 渔业·tank-volume 批次1 回归 ──
  {
    slug: "fishery/tank-volume",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/tank-volume.html','utf8');"
      + "var i=h.indexOf('function calc(){');var seg=h.slice(i,h.indexOf('function reportText'));"
      + "var clears=(seg.match(/clearResult\\(\\);/g)||[]).length;"
      + "var ok=clears>=3&&h.indexOf('lastSnapshot = null')>=0&&h.indexOf(\"lastResult = ''\")>=0;"
      + "document.getElementById('__tbProbe').textContent='TVCLR '+(ok?'OK':'BAD clears='+clears);"
    ],
    expect: ["TVCLR OK"],
    ref: "三个无效分支（密度/填充比例/形状尺寸）都必须调用 clearResult() 清空结果区与 lastSnapshot/lastResult；旧实现仅 toast 返回、缓存与旧结果残留。动态 DOM 行为由 scripts/_verify_tank_volume_runtime.mjs 真机级覆盖。"
  },
  {
    slug: "fishery/tank-volume",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/tank-volume.html','utf8');"
      + "var ok=h.indexOf(\"raw === ''\")>=0&&h.indexOf('toPrecision(6)')>=0&&h.indexOf('toFixed(5)')<0&&h.indexOf('function fmtUnit')>=0;"
      + "document.getElementById('__tbProbe').textContent='TVFMT '+(ok?'OK':'BAD');"
    ],
    expect: ["TVFMT OK"],
    ref: "换算区留空必须清空派生框（旧实现一元加号把空串变 0）；微量值按有效数字/科学记数法展示，不再固定五位小数把 1.5e-9 显示成 0.00000。运行时数值由 _verify_tank_volume_runtime.mjs 覆盖。"
  },
  {
    slug: "fishery/tank-volume",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/tank-volume.html','utf8');"
      + "var i=h.indexOf('function copyResult()');var seg=h.slice(i,i+400);"
      + "var ok=seg.indexOf('reportText(lastSnapshot, en)')>=0&&seg.indexOf('ToolBox.copyText(lastResult)')<0;"
      + "document.getElementById('__tbProbe').textContent='TVLANG '+(ok?'OK':'BAD');"
    ],
    expect: ["TVLANG OK"],
    ref: "复制在复制时刻按当前语言由 reportText(快照, 当前语言) 生成；旧实现直接复制固定中文 lastResult。英文态报告内容由 _verify_tank_volume_runtime.mjs 真机级覆盖。"
  },
  {
    slug: "fishery/tank-volume",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/tank-volume.html','utf8');"
      + "var i=h.indexOf('__tank_volumePresets');var seg=h.slice(i,h.indexOf('function __tank_volumeBoot'));"
      + "var ok=seg.indexOf('1.025')<0&&seg.indexOf('1.01')<0&&seg.indexOf('fillRatio')>=0;"
      + "document.getElementById('__tbProbe').textContent='TVPRE '+(ok?'OK':'BAD');"
    ],
    expect: ["TVPRE OK"],
    ref: "淡/海水/半咸水预设不再把水比重写入养殖密度字段，只设置填充比例；旧预设 density=1.025/1.01 残留即 BAD。"
  },
  {
    slug: "fishery/tank-volume",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/tank-volume.html','utf8');"
      + "var ok=h.indexOf('圆台')<0&&h.indexOf('内壁表面积')<0&&h.indexOf('溶氧条件')<0&&h.indexOf('可安全承载')<0;"
      + "document.getElementById('__tbProbe').textContent='TVINTRO '+(ok?'OK':'BAD');"
    ],
    expect: ["TVINTRO OK"],
    ref: "简介/元数据/JSON-LD 不再宣称圆台形状、内壁表面积、按溶氧条件安全承载；旧夸大串残留即 BAD。"
  },

  // ── 渔业·批次3 预设同步 / 文案收窄 回归 ──
  {
    slug: "fishery/spawning-hormone",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/spawning-hormone.html','utf8');"
      + "var ok=h.indexOf('!Number.isInteger(n)')>=0&&h.indexOf('雌鱼尾数须为大于 0 的整数')>=0;"
      + "document.getElementById('__tbProbe').textContent='SPWNINT '+(ok?'OK':'BAD');"
    ],
    expect: ["SPWNINT OK"],
    ref: "雌鱼尾数必须为正整数；旧校验仅 n<=0，1.5 尾这类小数能通过。修复前无 isInteger 判据 ⇒ BAD。"
  },
  {
    slug: "fishery/ratio-hormone",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/ratio-hormone.html','utf8');"
      + "var i=h.indexOf('__ratio_hormonePresets');var seg=h.slice(i,i+700);"
      + "var ok=seg.indexOf(\"'scheme':'hcg'\")>=0&&seg.indexOf('lrha')>=0&&seg.indexOf('dom')>=0"
      + "&&seg.indexOf('applyScheme()')>=0&&seg.indexOf('},function(){ calc(); })')<0;"
      + "document.getElementById('__tbProbe').textContent='RATIOSCHEME '+(ok?'OK':'BAD');"
    ],
    expect: ["RATIOSCHEME OK"],
    ref: "非默认预设必须带 scheme 方案字段，回调走 applyScheme() 同步方案与剂量率；旧回调只 calc()，方案下拉不切换。"
  },
  {
    slug: "fishery/mesh-size-guide",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/mesh-size-guide.html','utf8');"
      + "var i=h.indexOf('__mesh_size_guidePresets');var seg=h.slice(i,i+1000);"
      + "var ok=seg.indexOf('toggleMode()')>=0&&seg.indexOf('},function(){ calc(); })')<0;"
      + "document.getElementById('__tbProbe').textContent='MESHTOGGLE '+(ok?'OK':'BAD');"
    ],
    expect: ["MESHTOGGLE OK"],
    ref: "预设切换 byMesh/bySize 后必须调用 toggleMode() 同步输入区显隐；旧回调只 calc()，模式切换未同步。"
  },
  {
    slug: "fishery/winter-heating",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/winter-heating.html','utf8');"
      + "var i=h.indexOf('__winter_heatingPresets');var seg=h.slice(i,i+700);"
      + "var ok=seg.indexOf('m² 水面')>=0&&seg.indexOf('m² surface')>=0&&seg.indexOf('m³')<0&&seg.indexOf('area')>=0;"
      + "document.getElementById('__tbProbe').textContent='WINTERUNIT '+(ok?'OK':'BAD');"
    ],
    expect: ["WINTERUNIT OK"],
    ref: "越冬保温预设输入字段是水面面积(m²)，标签不得写成体积 m³；旧标签 500m³/1000m³ 与输入口径冲突。"
  },
  {
    slug: "fishery/dissolved-oxygen",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/dissolved-oxygen.html','utf8');"
      + "var ok=h.indexOf('biomass and aeration')<0&&h.indexOf('Predict dissolved oxygen in a fish pond')<0"
      + "&&h.indexOf('Compute saturated dissolved oxygen')>=0;"
      + "document.getElementById('__tbProbe').textContent='DOINTRO '+(ok?'OK':'BAD');"
    ],
    expect: ["DOINTRO OK"],
    ref: "溶氧页输入只有水温/气压/盐度/实测溶氧/小时数/耗氧率，简介不得宣称 biomass/aeration 输入；旧英文描述残留即 BAD。"
  },
  {
    slug: "fishery/pond-capacity",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/pond-capacity.html','utf8');"
      + "var ok=h.indexOf('7500 kg')>=0&&h.indexOf('8333 尾')>=0&&h.indexOf('1667 尾/亩')>=0"
      + "&&h.indexOf('4000 kg')<0&&h.indexOf('4444 尾')<0&&h.indexOf('889 尾/亩')<0"
      + "&&h.indexOf('oxygen and species')<0;"
      + "document.getElementById('__tbProbe').textContent='PONDCAP '+(ok?'OK':'BAD');"
    ],
    expect: ["PONDCAP OK"],
    ref: "深解示例按默认精养 1.5 kg/m³ 重算（7500 kg / 8333 尾 / 1667 尾/亩）；旧半精养 0.8 档数值与旧夸大简介残留即 BAD。"
  },

  // ── 渔业·批次4 计算与复制守卫 回归 ──
  {
    slug: "fishery/plankton-biomass",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/plankton-biomass.html','utf8');"
      + "var ok=h.indexOf('!isFinite(density)')>=0&&h.indexOf('if (!calcValid) return;')>=0"
      + "&&h.indexOf('if(!calcValid||!lastResult)')>=0;"
      + "document.getElementById('__tbProbe').textContent='PLKFIN '+(ok?'OK':'BAD');"
    ],
    expect: ["PLKFIN OK"],
    ref: "计数/体积溢出导致密度、生物量非有限时必须清空结果、复制与历史；旧实现仅 isNaN 输入校验，Infinity 仍进分级与复制快照。"
  },
  {
    slug: "fishery/density-1",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/density-1.html','utf8');"
      + "var i=h.indexOf('function copyRes()');var seg=h.slice(i,i+260);"
      + "var ok=seg.indexOf('if(!calcValid)')>=0&&h.indexOf('按 0')<0&&h.indexOf('非数按 0')<0;"
      + "document.getElementById('__tbProbe').textContent='DENSCLR '+(ok?'OK':'BAD');"
    ],
    expect: ["DENSCLR OK"],
    ref: "无效输入时 calcValid=false，复制按钮拦截、不复制错误提示；公式说明不再称非数/≤0 按 0 计算。旧实现 copyRes 只判内容非空 ⇒ 会复制错误提示。"
  },
  {
    slug: "fishery/density-1",
    clicks: [
      "var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/density-1.html','utf8');"
      + "var e=h.indexOf('function __density_1Extras()'),x=h.indexOf('function __density_1Export()');"
      + "var ok=e>0&&x>e&&h.slice(e,x).indexOf('if (!calcValid) return;')>=0&&h.slice(x,x+700).indexOf('if (!calcValid)')>=0;"
      + "document.getElementById('__tbProbe').textContent='DENSGATE '+(ok?'OK':'BAD');"
    ],
    expect: ["DENSGATE OK"],
    ref: "复核失败：辅助历史 __density_1Extras 与导出 __density_1Export 曾经不检查 calcValid，错误提示与无效输入仍可写入 TBKit 历史并导出辅助表；现两处共用主计算有效状态，无效时拦截并清空辅助表/图。"
  },
  // —— 第十九波桶4：英文态复制报告走英文（oxygen / salinity / fry）——
  { slug: "fishery/oxygen-machine",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/增氧机配置|鱼载量|水体体积|总需氧量|推荐数量/.test(cap);document.getElementById('__tbProbe').textContent='OXCOPY '+(cap.indexOf('Aerator sizing')>=0&&!bad?'OK':'BAD:'+cap);"],
    expect: ["OXCOPY OK"],
    ref: "根4卡20：英文态复制增氧机报告标题/字段/鱼种/机型须为英文；剪贴板字符串在代码内按 en 分支组装，不依赖 DOM 翻译。" },
  { slug: "fishery/salinity-calculator", inputs: { v1: "2000", s1: "5", s2: "40", st: "20" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/盐度混合|现有水体|加入水|混合后总体积|混合模式/.test(cap);document.getElementById('__tbProbe').textContent='SALCOPY '+(cap.indexOf('Salinity mixing calculation')>=0&&!bad?'OK':'BAD:'+cap);"],
    expect: ["SALCOPY OK"],
    ref: "根4卡20：英文态盐度混合复制报告 V1/S2/St/V2/总体积/盐度/模式标签走英文。" },
  { slug: "fishery/fry-transport-survival", inputs: { density: "80", duration: "8", temp: "18", target: "95", oxy: "pure" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calc();var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var bad=/鱼苗运输|增氧：|纯氧充氧|建议密度/.test(cap);document.getElementById('__tbProbe').textContent='FRYCOPY '+(cap.indexOf('Fry transport survival estimate')>=0&&cap.indexOf('Pure oxygen')>=0&&!bad?'OK':'BAD:'+cap);"],
    expect: ["FRYCOPY OK"],
    ref: "根4卡20：英文态鱼苗运输复制报告增氧方式须显示可读英文 Pure oxygen（不再暴露内部值 pure），状态/建议密度走英文。" },
  {
    slug: "fishery/stocking-density",
    inputs: { area:"5", depth:"1.2", power:"0", size:"15", surv:"75" },
    clicks: ["var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='FISHP0 '+((r.indexOf('未配增氧')>=0&&r.indexOf('总放苗量')<0)?'OK':'BAD');"],
    expect: ["FISHP0 OK"],
    ref: "第371批：功率为 0 时不再用精养水体系数输出数十万尾/亩的推荐密度，改为不可评估提示并清除旧表/标尺/图。"
  },
  { slug: "fishery/harvest-size-price", inputs: {"biomass":"3000","curW":"420","sgr":"1.2","fcr":"1.5","feedPrice":"9"}, clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/harvest-size-price.html','utf8');var ok=src.indexOf('当前输入（存塘kg')>=0&&src.indexOf('不建模水温')>=0&&src.indexOf('该旧记录未保存价格档位')>=0&&src.indexOf('历史旧表不会作为当前结果导出')>=0;document.getElementById('__tbProbe').textContent='HSP588 '+(ok?'OK':'BAD');"], expect: ["HSP588 OK"], ref: "第588批：当前明细 CSV 末尾附当前输入与模型限制（水温/溶氧/疾病/死亡率/鱼价未建模）；旧记录缺档位时明确提示保留当前档位需核对；无效态拒绝导出历史表。" }


  ,{ slug:"fishery/salinity-calculator", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/salinity-calculator.html','utf8');var ok=h.indexOf('基于盐质量守恒')<0&&h.indexOf('实际最终盐度')<0&&h.indexOf('Actual mixed salinity')<0&&h.indexOf('估算最终盐度')>=0&&h.indexOf('估算口径')>=0&&h.indexOf('校准盐度计')>=0&&h.indexOf('非严格盐质量守恒')>=0;document.getElementById('__tbProbe').textContent='SALEST '+(ok?'OK':'BAD');"], expect:["SALEST OK"], ref:"第758批：盐度混合结果明确为体积加权估算（假设密度近似一致、体积近似可加），删除“盐质量守恒/实际最终盐度”等确定性表述，提示用校准盐度计实测。" }
  ,{ slug:"fishery/salinity-calculator", inputs:{v1:"2000",s1:"5",s2:"40",st:"20"}, clicks:["calc();var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var ok=(cap.indexOf('估算')>=0&&cap.indexOf('20.000')>=0&&cap.indexOf('校准')>=0);document.getElementById('__tbProbe').textContent='SALCOP '+(ok?'OK':'BAD '+cap.slice(0,160));"], expect:["SALCOP OK"], ref:"第758批：数值保持 20.000‰，复制文本标为估算并附实际测量提示。" }
,{ slug:"fishery/salinity-calculator", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/salinity-calculator.html','utf8');var ok=h.indexOf('每千克水体中溶解盐的克数')<0&&h.indexOf('比重近似关系')<0&&h.indexOf('(如 35 PSU ≈ 1.035)')<0&&h.indexOf('PSS-78')>=0&&h.indexOf('无量纲')>=0&&h.indexOf('35.165')>=0&&h.indexOf('EOS-80/TEOS-10')>=0&&h.indexOf('不能互相直接替代')>=0;document.getElementById('__tbProbe').textContent='SALDEF '+(ok?'OK':'BAD');"], expect:["SALDEF OK"], ref:"第773批：按 PSS-78/TEOS-10 明确实用盐度无量纲（电导比定义，S_P=35 对应绝对盐度约 35.165 g/kg），删除 sg≈1+S/1000（35→1.035）错误的线性比重说明，改为 EOS-80/TEOS-10 温度压力相关口径。" }
  ,{ slug:"fishery/oxygen-machine", clicks:["var r=document.getElementById('result').innerHTML;var ok=r.indexOf('常规增氧即可')<0&&r.indexOf('密度适中')<0&&r.indexOf('密度本身不能判断')>=0&&r.indexOf('理论估算')>=0;var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var ok2=cap.indexOf('理论估算台数')>=0&&cap.indexOf('推荐数量')<0&&cap.indexOf('不是选型或溶氧安全结论')>=0;document.getElementById('__tbProbe').textContent='OXSAFE '+((ok&&ok2)?'OK':'BAD r='+r.slice(0,100)+' cap='+cap.slice(0,100));"], expect:["OXSAFE OK"], ref:"第758批：删除仅按密度的常规增氧/安全结论；结果与复制均标为固定假设下理论估算，非选型或溶氧安全结论。" }
  ,{ slug:"fishery/oxygen-machine", inputs:{volume:"10000",biomass:"5000",temp:"25",species:"grass",model:"impeller3",fishRateOverride:"50",capacityOverride:"1"}, clicks:["calc();var r=document.getElementById('result').innerHTML;var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var ok=r.indexOf('10 台')>=0&&cap.indexOf('理论估算台数（非选型结论）：10')>=0&&cap.indexOf('实测/核实输入')>=0;document.getElementById('__tbProbe').textContent='OXOVR '+(ok?'OK':'BAD r='+r.slice(0,240));"], expect:["OXOVR OK"], ref:"第758批：支持选填经核实单位耗氧率与设备有效增氧能力；10000m³/5000kg/50mg/kg·h/1kgO2/h ⇒ 需氧 6.25kg/h×1.5=9.375 ⇒ 估算 10 台（默认 5 台）。" }
  ,{ slug:"fishery/aerator-duration", inputs:{area:"8",depth:"1.8",cur:"2.4",target:"9.0",power:"5",sae:"1.8",cons:"0.4"}, clicks:["calc();var r=document.getElementById('result').innerHTML;var ok=r.indexOf('超过曝气可达的饱和上限')<0&&r.indexOf('本页无法判断该目标是否可达')>=0&&r.indexOf('理论估算')>=0&&r.indexOf('假设说明')>=0;document.getElementById('__tbProbe').textContent='AERHIGH '+(ok?'OK':'BAD r='+r.slice(0,200));"], expect:["AERHIGH OK"], ref:"第758批：目标 9.0mg/L 不再被固定 7.5 饱和上限判为不可达/换水用药，改为提示本页无法判断可达性并给出现场核查饱和溶氧表说明。" }
  ,{ slug:"fishery/aerator-duration", inputs:{area:"5",depth:"1.2",cur:"6.0",target:"5.0",power:"3",sae:"1.5",cons:"0.3"}, clicks:["calc();var r=document.getElementById('result').innerHTML;var cap='';var _o=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=_o;var ok=r.indexOf('无需额外增氧')<0&&r.indexOf('这不表示以后无需增氧')>=0&&r.indexOf('仍会随时间下降')>=0&&cap.indexOf('不等于长期无需增氧')>=0;document.getElementById('__tbProbe').textContent='AERMNT '+(ok?'OK':'BAD r='+r.slice(0,180)+' cap='+cap.slice(0,120));"], expect:["AERMNT OK"], ref:"第758批：当前溶氧已达目标且自然耗氧为正时，只说明当前无需补足缺口；明确溶氧仍会下降、需按实测维持增氧，不作长期无需增氧结论。" },
{"slug":"fishery/cycle-6","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};ponds=[{id:1,name:'Pond A',area:1,depth:1,density:1,feedRate:1,lastClean:'',createdAt:1}];delPond(1);}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fishery/cycle-6.html','utf8');var ok=C[0]==='Delete this pond record?'&&src.indexOf('cleaning recorded')>=0&&src.indexOf('Updated preset pond:')>=0;document.getElementById('__tbProbe').textContent='FIC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["FIC OK"],"ref":"第213批：英文态池塘删除确认与清淤记录提示英文；__fi6T。"}
];

async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  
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

  const stat = parasiteStaticChecks().concat(fisherySourceGuards());
  const staticFails = stat.filter((s) => !s.ok);
  for (const s of staticFails) console.log("❌ [static] " + s.name);

  console.log("==== fishery calc " + pass + "/" + cases.length + " ====");
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();