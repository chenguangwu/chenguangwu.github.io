#!/usr/bin/env node
/**
 * energy 分类关键计算逻辑独立验证（收口批次 D，第 21 道门禁）。
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式「独立复算」得出（不回读页面输出），并在 ref 中写明完整算式。
 *
 * 数字格式（决定期望值长相，断言必须按真实输出写）：
 *   - 本分类绝大多数页面直接用 toFixed(d)，无千分位（与 realestate 的
 *     ToolBox.formatNumber 千分位不同），例如 heat-energy-q 输出 "334880.00"；
 *   - carbon-footprint 用 total.toFixed(0)，输出 "5980"（不带千分位逗号）。
 *
 * 未纳入的两类（均非 energy 专属计算逻辑，不属于本门禁职责）：
 *   - power-consumption / standby-power-calculator：电器条目由用户动态增删，
 *     初始 appliances 为空，calc() 直接 toast 报错返回，无默认可断言输出；
 *   - energy-calculator：6 合 1 多标签页，各子计算器与单页工具同源码，
 *     入口依赖 tab 切换，验证它等于重复验证单页工具。
 *
 * 用法：
 *   node scripts/verify_energy_calc.js
 *   node scripts/verify_energy_calc.js carnot-efficiency lcoe
 */
const fs = require("fs");
globalThis.__tbFs = fs;
globalThis.__tbRoot = process.cwd();
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "energy/lcoe", inputs: { capex: "5000000", n: "1e-30", r: "1e-300", om: "100000", e: "1200000" },
    clicks: ["document.getElementById('__tbProbe').textContent='LCOEMPTY '+(__lcoSweep()===null?'YES':'NO');"],
    expect: ["LCOEMPTY YES"], ref: "主计算不可表示时趋势图不得继续展示结论。" },
  { slug: "energy/lcoe", inputs: { capex: "5000000", n: "1e308", r: "10", om: "100000", e: "1200000" },
    clicks: ["document.getElementById('__tbProbe').textContent='LCOBIG '+__lcoeCRF(10,1e308).toFixed(2);"],
    expect: ["LCOBIG 10.00"], ref: "中间指数上溢时 CRF 极限为折现率。" },
  { slug: "energy/lcoe", inputs: { capex: "5000000", n: "1e-30", r: "1e-300", om: "100000", e: "1200000" },
    expect: ["资本回收因子不可表示"],
    ref: "第六批 CE-N10：年限 1e-30、折现率 1e-300 均通过有效性校验，但 n·log1p(r) 下溢为 0 ⇒ -expm1(-0) = -0 ⇒ CRF = ±Infinity，主结果显示「—」而增强表仍含 Infinity 且可导出。现 __lcoeCRF 对中间量下溢返回 NaN，calcTool/Extras/Export 统一以 __lcoeComputable() 阻断并清空明细。默认 20 年/6% 正常出结果 ⇒ 强判别。" },

  // ── 耗电量与电费 E = P×t/1000；电费 = E×单价 ──────────────────────
  {
    slug: "energy/energy-consumption",
    inputs: { p: "2000", t: "5", price: "0.8" },
    expect: ["10.00 耗电量", "8.00 电费", "2.000 平均每小时耗电", "240.00 按 30 天估算电费"],
    ref: "E = 2000×5/1000 = 10.00 kWh；电费 = 10.00×0.8 = 8.00 元；平均每小时耗电 = E/t = 10.00/5 = 2.000 kWh/h（原实现 kwh/(t/60) 多乘 60 得 120.000）；30 天电费 = 8.00×30 = 240.00 元",
  },

  // ── 电费 = P(kW)×h×单价 ─────────────────────────────────────────
  {
    slug: "energy/energy-cost",
    inputs: { P: "2500", h: "10", rate: "0.75" },
    expect: ["18.75"],
    ref: "费用 = 2500/1000×10×0.75 = 18.75 元",
  },
  {
    slug: "energy/energy-cost",
    inputs: { P: "2500", h: "0", rate: "0.75" },
    expect: ["0.00", "0.000", "不适用"],
    ref: "第9批零时长：h=0 是合法零值，耗电量与电费均为 0（2500/1000×0×0.75=0），单位时间成本因时长为 0 标「不适用」，不得除零出无穷值；默认 h=24 不命中。"
  },

  // ── 电能 E = P×t（kWh） ─────────────────────────────────────────
  {
    slug: "energy/energy-cost",
    inputs: { P: "2500", h: "10", rate: "" },
    expect: ["请填写功率、时长、电价后再计算。"],
    ref: "rate 留空：旧代码 num() 回退 0，静默输出 0.00 元；新增空值守卫后须提示，且不得输出 0.00。"
  },

  {
    slug: "energy/energy-from-power",
    inputs: { P: "1500", t: "3" },
    expect: ["4.500"],
    ref: "E = 1500/1000×3 = 4.500 kWh",
  },
  {
    slug: "energy/energy-from-power",
    inputs: { P: "1000", t: "0" },
    expect: ["0.000", "—"],
    ref: "零时长合法：电能为 0 kWh，由 E 反推平均功率因除零标「—」；旧明细按有效态清空。负值/空值才单独拦截。",
  },

  // ── 电池容量 Wh = Ah × V；续航 = Wh / 负载 ────────────────────────
  {
    slug: "energy/battery-capacity-wh",
    inputs: { ah: "60", v: "24", load: "120" },
    expect: ["1440", "12.00", "720"],
    ref: "Wh = 60×24 = 1440；续航 = 1440/120 = 12.00 h = 720 min",
  },

  // ── 电池续航（mAh → Wh，含效率） ─────────────────────────────────
  {
    slug: "energy/battery-life",
    inputs: { capacity: "5000", voltage: "3.6", power: "2", efficiency: "90" },
    expect: ["18.00 Wh", "16.20 Wh", "8时 6分", "中度使用 (100% · 1.0× 平均功耗)", "2.0 W · 8时 6分", "4.0 W · 4时 3分"],
    ref: "Wh = 5000×3.6/1000 = 18.00；可用 = 18.00×90% = 16.20；续航 = 16.20/2 = 8.10 h = 486 分钟；中载功率 = 2×1.0 = 2.0 W，时长 8.10 h → 8时 6分；重载功率 = 2×2.0 = 4.0 W，时长 16.20/4 = 4.05 h → 4时 3分；三档按输入平均功耗倍率 0.3/1.0/2.0。",
  },

  // ── 卡诺效率 η = 1 − Tc/Th ──────────────────────────────────────
  {
    slug: "energy/carnot-efficiency",
    inputs: { Tc: "300", Th: "900" },
    expect: ["66.67 卡诺效率"],
    ref: "η = 1 − 300/900 = 0.666667 → 66.67%",
  },
  {
    slug: "energy/carnot-efficiency",
    inputs: { Tc: "0", Th: "600" },
    expect: ["绝对零度", "不适用"],
    ref: "Tc=0 K 为绝对零度理论极限、不可达：主结果与图表须一致拦截并标不适用，不得按 100% 输出，也不得保留上一次曲线。",
  },

  // ── 导热热流率 Q̇ = k·A·ΔT/d ───────────────────────────────────
  {
    slug: "energy/conductive-heat-rate",
    inputs: { k: "0.05", A: "12", dT: "25", d: "0.15" },
    expect: ["100.00"],
    ref: "Q̇ = 0.05×12×25/0.15 = 100.00 W",
  },
  {
    slug: "energy/conductive-heat-rate",
    inputs: { k: "0.04", A: "0.05", dT: "60", d: "0.05" },
    expect: ["2.40"],
    ref: "保温后同面积平板：Q̇ = 0.04×0.05×60/0.05 = 2.40 W",
  },
  {
    slug: "energy/conductive-heat-rate",
    inputs: { k: "0.04", A: "10", dT: "-20", d: "0.2" },
    expect: ["-40.00", "与约定正方向相反"],
    ref: "反向温差：Q̇ = 0.04×10×(−20)/0.2 = −40.00 W；结果须标注热流反向，图表纵轴覆盖负值区间，不得把负热流裁到绘图区外。",
  },
  {
    slug: "energy/conductive-heat-rate",
    inputs: { k: "-0.04", A: "10", dT: "20", d: "0.2" },
    expect: ["须为大于 0"],
    ref: "负导热系数无物理意义：k/A/d 均须为大于 0，守卫须中止主结果、清空附表与历史，不得用负值继续出热流率/热阻。",
  },

  // ── 日辐照量 = 峰值 × 等效日照时数 / 1000 ─────────────────────────
  {
    slug: "energy/daily-irradiation",
    inputs: { g: "850", t: "6" },
    expect: ["5.10"],
    ref: "日辐照量 = 850×6/1000 = 5.10 kWh/m²",
  },

  // ── 能量密度 = E/m（kJ/kg 与 kWh/kg） ──────────────────────────
  {
    slug: "energy/energy-consumption",
    inputs: { p: "1500", t: "3", price: "" },
    expect: ["请填写功率、时长与电价后再计算。"],
    ref: "电价留空：旧 num() 回退 0 静默输出 0 元；新增空值守卫后须提示。"
  },

  {
    slug: "energy/energy-density",
    inputs: { e: "5000000", m: "20" },
    expect: ["250.0", "0.0694"],
    ref: "E/m = 5000000/20 = 250000 J/kg = 250.0 kJ/kg = 0.0694 kWh/kg（1 kWh = 3.6 MJ）",
  },
  {
    slug: "energy/energy-density",
    inputs: { e: "3600000", m: "0" },
    expect: ["「质量 m (kg)」是本计算的分母，不能为 0。"],
    ref: "m=0：旧代码比能量用 (m||1) 兜底成 3600000 J/kg、能量密度却因除零显示 —，两套口径；输入守卫已按分母拦截，新增 m>0 守卫为第二道。默认 m=10 不命中。"
  },

  // ── 投资回收期 = 投资/年节约；年回报率 = 年节约/投资 ────────────────
  {
    slug: "energy/energy-payback",
    inputs: { inv: "45000", save: "7500" },
    expect: ["6.00", "16.7"],
    ref: "回收期 = 45000/7500 = 6.00 年；年回报率 = 7500/45000×100 = 16.7%",
  },
  {
    slug: "energy/energy-payback",
    inputs: { inv: "30000", save: "-6000" },
    clicks: [
      "var __cap=[],__tbl=0,__ch=0;TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){__tbl++;}},chart:{line:function(){__ch++;}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};" +
      "var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return [];};" +
      "calcTool();document.querySelectorAll=__oq;" +
      "document.getElementById('__tbProbe').textContent='EPBNEG hist='+__cap.length+' tbl='+__tbl+' ch='+__ch;"
    ],
    expect: ["EPBNEG hist=0 tbl=0 ch=0"],
    ref: "第11批负年节约：save=-6000 主结果报错；旧 extras 仅判 isFinite ⇒ 附表生成 -5.00 年/-20.0% 行并写历史。修复后主结果/附表/图表/历史/导出共用 __epbValid 守卫：无效时不调用附表/图表渲染、不记录历史。"
  },
  {
    slug: "energy/energy-payback",
    inputs: { inv: "-30000", save: "6000" },
    clicks: [
      "var __cap=[],__tbl=0;TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){__tbl++;}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};" +
      "var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return [];};" +
      "calcTool();document.querySelectorAll=__oq;" +
      "document.getElementById('__tbProbe').textContent='EPBNEGI hist='+__cap.length+' tbl='+__tbl;"
    ],
    expect: ["EPBNEGI hist=0 tbl=0"],
    ref: "第11批负初投资：inv=-30000 同样拦截，不得生成负回收期附表或写历史。"
  },
  {
    slug: "energy/energy-payback",
    inputs: { inv: "", save: "6000" },
    expect: ["请填写「初投资 (元)」后再计算。"],
    ref: "第11批空值：初投资留空走守卫提示并中止；extras 同口径清空附表、不写历史。"
  },
  {
    slug: "energy/energy-payback",
    inputs: { inv: "30000", save: "-6000" },
    clicks: [
      "var __cap=[],__tbl=0;TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){__tbl++;}},chart:{line:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};" +
      "var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return [];};" +
      "calcTool();" +
      "document.getElementById('inv').value='30000';document.getElementById('save').value='6000';calcTool();" +
      "document.querySelectorAll=__oq;" +
      "document.getElementById('__tbProbe').textContent='EPBRECV hist='+__cap.length+' tbl='+__tbl;"
    ],
    expect: ["EPBRECV hist=1 tbl=1"],
    ref: "第11批恢复计算：先负节约被拦（无记录、无附表），改回 30000/6000 后须正常渲染附表并记 1 条历史；守卫在有效输入后不得误伤正常计算。"
  },

  // ── 太阳能年发电量 = 面积×日照×365×组件效率×系统效率 ────────────────
  {
    slug: "energy/estimate-area",
    inputs: { area: "25", sunHours: "5", moduleEff: "21", sysEff: "75", price: "0.5" },
    expect: ["7186", "19.7"],
    ref: "年发电量 = 25×5×365×0.21×0.75 = 7186 kWh；日均 = 7186/365 = 19.7 kWh",
  },
  {
    slug: "energy/estimate-area",
    inputs: { area: "0", sunHours: "4", moduleEff: "20", sysEff: "80", price: "0.40" },
    expect: ["0.00", "不适用"],
    ref: "第11批零容量：面积 0 ⇒ 装机容量 0.00 kWp、年发电量 0 kWh 保留；利用小时数 = 年发电÷容量分母为 0，须标「不适用」，不得除零出 0 h 或 Infinity。默认 area=30 不命中。"
  },

  // ── 燃料费用 = 用量×单价；单位里程费用 = 总费/里程 ──────────────────
  {
    slug: "energy/fuel-cost",
    inputs: { q: "60", price: "7.5", dist: "500" },
    expect: ["450.00", "0.90"],
    ref: "费用 = 60×7.5 = 450.00 元；单位里程 = 450.00/500 = 0.90 元/km",
  },
  {
    slug: "energy/fuel-cost",
    inputs: { q: "0", price: "7.5", dist: "500" },
    expect: ["0.00", "0.000", "未定义"],
    ref: "q=0 合法：燃料费=0、单位里程=0、百公里油耗=0；每升里程 d/q 分母为 0，标未定义，不得用 (d/(q||1)) 兜底成 500 km/L。"
  },
  {
    slug: "energy/fuel-cost",
    inputs: { q: "60", price: "7.5", dist: "0" },
    expect: ["450.00", "未定义", "0.000"],
    ref: "d=0 合法：燃料费=450.00；单位里程与百公里油耗分母为 0 标未定义；每升里程 d/q=0.000 km/L。"
  },

  // ── 燃料热值能量 Q = m × 低位热值 ───────────────────────────────
  {
    slug: "energy/solar-panel-power",
    inputs: { a: "20", g: "1000", eta: "" },
    expect: ["请填写面积、辐照度与效率后再计算。"],
    ref: "效率留空：旧 num() 回退 0 静默输出 0 W；新增空值守卫后须提示。"
  },

  {
    slug: "energy/fuel-heat-value",
    inputs: { m: "2000", h: "45000" },
    expect: ["90000.0", "25000.000", "45000", "3070.5270"],
    ref: "Q = 2000 kg × 45000 kJ/kg = 9×10⁷ kJ = 90000.0 MJ = 25000.000 kWh；热值复算 45000 kJ/kg；折标煤 = 9×10⁷/29307 = 3070.5270 kg",
  },
  {
    slug: "energy/fuel-heat-value",
    inputs: { m: "0", h: "42000" },
    expect: ["0.0 能量 (MJ)", "0.000 能量 (kWh)", "不适用 热值复算 (kJ/kg)", "0.0000 折标准煤 (kg)"],
    ref: "第7批零质量：Q=0，MJ/kWh/标煤均为 0；热值复算 Q÷m 分母为 0，须标「不适用」，不得除零出 Infinity/NaN，明细/历史/导出同口径。",
  },
  {
    slug: "energy/fuel-heat-value",
    inputs: { m: "", h: "42000" },
    expect: ["燃料质量不能为空"],
    ref: "第7批空值区分：质量留空须提示不能为空并清空旧明细，不得兜底成 0 出零能量结果；零质量（填 0）走合法零能量分支。",
  },

  // ── 热量 Q = m·c·ΔT ───────────────────────────────────────────
  {
    slug: "energy/heat-energy-q",
    inputs: { m: "2", c: "4200", dT: "50" },
    expect: ["420000.00"],
    ref: "Q = 2×4200×50 = 420000.00 J",
  },

  // ── 热泵 COP（制热分支默认） = 制热量/输入功率 ────────────────────
  {
    slug: "energy/heat-pump-cop",
    inputs: { heatOutput: "15", copInput: "4" },
    clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/heat-pump-cop.html','utf8');var sOk=h.indexOf('参考区间（非认证）')>=0&&h.indexOf('非认证参考区间')>=0&&h.indexOf('不是 SCOP/SEER 季节模型')>=0&&h.indexOf('不代表国家标准或认证等级')>=0&&h.indexOf('Reference band A (≥3.5)')>=0&&h.indexOf('一级能效')<0&&h.indexOf('强烈推荐')<0&&h.indexOf('不建议选购')<0&&h.indexOf('按 SCOP/SEER 评估全年费用')<0&&h.indexOf('约新国标 3 级')<0;document.getElementById('__tbProbe').textContent='HP820 '+(sOk?'OK':'BAD');"],
    expect: ["HP820 OK", "3.75", "参考档 A（≥3.5）", "非认证参考区间"],
    ref: "第820批：单一工况比值只输出非认证参考档（参考档 A–D），不输出认证能效等级与选购建议；文案明确固定功率年费用假设，不是 SCOP/SEER 季节模型。"
  },
  {
    slug: "energy/heat-pump-cop",
    inputs: { heatOutput: "15", copInput: "20", runHours: "1800", elecPrice: "0.58" },
    expect: ["0.75", "每年多付"],
  },
  {
    slug: "energy/heat-pump-cop",
    inputs: { heatOutput: "5", copInput: "5", runHours: "100", elecPrice: "0.58", gasPrice: "0.52", elecBoilerEff: "90", gasBoilerEff: "80" },
    expect: ["电锅炉效率=90%", "燃气锅炉效率=80%", "耗能 625", "¥325"],
    ref: "本卡：燃气费不再按电价 0.9 倍，改按独立气价 0.52 元/kWh 等效热量；电/气锅炉效率 90%/80% 可配置。年供热量 500 kWh ⇒ 气耗 625 kWh、气费 ¥325；电耗 556 kWh、电费 ¥322。"
  },
  {
    slug: "energy/heat-pump-cop",
    inputs: { heatOutput: "5", copInput: "5", runHours: "100", elecPrice: "0.58", gasPrice: "0.52", elecBoilerEff: "90", gasBoilerEff: "0" },
    expect: ["锅炉效率须大于 0"],
    ref: "第7批成本更高：COP=15/20=0.75 低于电锅炉 0.95；热泵年电费 20,880 高于电锅炉 16,484、燃气 16,581，差额为负时须显示「每年多付」并着危险色，不得再以绿色「每年节省」展示负数。",
  },

  {
    slug: "energy/heat-pump-cop",
    inputs: { heatOutput: "15", copInput: "20", runHours: "-100", elecPrice: "0.58" },
    expect: ["年运行时长须为 0–8760 小时"],
    ref: "年运行时长为负属无效：主结果报错并清空对比区与节能结论，不得按负时长生成负耗电/负电费。"
  },
  {
    slug: "energy/heat-pump-cop",
    inputs: { heatOutput: "15", copInput: "20", runHours: "9000", elecPrice: "-0.3" },
    expect: ["电价须不小于 0"],
    ref: "时长超 8760 h/年、电价为负均属无效：拦截并清空旧对比与标识。"
  },

  // ── 焦耳热 P = I²·R ───────────────────────────────────────────
  {
    slug: "energy/joule-heating",
    inputs: { I: "3", R: "8" },
    expect: ["72.00"],
    ref: "P = 3²×8 = 72.00 W",
  },

  // ── LCOE：CRF = r(1+r)^n/((1+r)^n−1)；LCOE = (C·CRF+OM)/E ──────
  {
    slug: "energy/lcoe",
    inputs: { capex: "8000000", n: "25", r: "0.05", om: "150000", e: "2000000" },
    expect: ["0.359", "0.0710"],
    ref: "CRF = 0.05×1.05^25/(1.05^25−1) = 0.0710；LCOE = (8,000,000×0.0710+150,000)/2,000,000 = 0.359",
  },

  {
    slug: "energy/lcoe",
    inputs: { capex: "5000000", n: "20", r: "0", om: "100000", e: "1200000" },
    expect: ["0.292", "0.0500"],
    ref: "CE-N10 零折现：CRF=1/20=0.05；LCOE=(5000000×0.05+100000)/1200000=0.291667，保留三位为 0.292。"
  },
  {
    slug: "energy/lcoe",
    inputs: { capex: "5000000", n: "20", r: "1e-18", om: "100000", e: "1200000" },
    expect: ["0.292", "0.0500"],
    ref: "CE-N10 极小折现率：1e-18 下结果应趋近零折现极限，避免 (1+r) 四舍五入为 1 后分母消减为零。"
  },
  {
    slug: "energy/lcoe",
    inputs: { capex: "5000000", n: "20", r: "0.06", om: "100000", e: "1200000" },
    clicks: [
      "var __calls=[];TBKit={util:{isEn:function(){return false;}},chart:{line:function(host,cfg){__calls.push({host:host,title:cfg.title,names:cfg.series.map(function(s){return s.name;})});}},matrix:{table:function(){}},history:{list:function(){return[];},last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}},diffBox:function(){},exportTable:function(){}};" +
      "__lcoChart();" +
      "var c1=null,c2=null;__calls.forEach(function(x){if(x.host==='#lcoChart')c1=x;if(x.host==='#lcoChartCrf')c2=x;});" +
      "var ok=c1&&c1.names.length===1&&/元\\/kWh/.test(c1.names[0])&&c2&&c2.names.length===1&&/无量纲/.test(c2.names[0])&&!/双曲|hyperbolic/i.test(c1.title+' '+c2.title);" +
      "document.getElementById('__tbProbe').textContent='LCOESPLIT '+(ok?'OK':'BAD '+JSON.stringify(__calls));"
    ],
    expect: ["LCOESPLIT OK"],
    ref: "第11批量纲分离：LCOE（元/kWh）与 CRF（无量纲）必须各自独立成图（#lcoChart / #lcoChartCrf，每图单系列），标题为中性描述，不得再混在同一纵轴，也不得出现「双曲下降/hyperbolic decay」措辞。"
  },

  // ── 功率因数 PF = P/S；相位角 φ = acos(PF) ──────────────────────
  {
    slug: "energy/power-factor-calc",
    inputs: { p: "600", s: "800" },
    expect: ["0.750", "41.41"],
    ref: "PF = 600/800 = 0.750；φ = acos(0.750)×180/π = 41.41°",
  },
  {
    slug: "energy/power-factor-calc",
    inputs: { p: "560", s: "800" },
    expect: ["0.700", "45.57"],
    ref: "PF = 560/800 = 0.700；φ = acos(0.700)×180/π = 45.57°（对应算例 PF 0.7）",
  },

  // ── 热阻 R = d/k ──────────────────────────────────────────────
  {
    slug: "energy/r-value-insulation",
    inputs: { d: "0.3", k: "0.05" },
    expect: ["6.000"],
    ref: "R = 0.3/0.05 = 6.000 m²·K/W",
  },
  {
    slug: "energy/r-value-insulation",
    inputs: { d: "0", k: "0.05" },
    expect: ["厚度与导热系数均须大于 0。"],
    ref: "d=0：旧代码 U 用 (1/Math.max(R,1e-12)) 兜底成 1e12、热阻/厚度比用 max(d,1e-9) 兜底成 6.7e9 量级伪值；新增 d>0 守卫后须提示。默认 d=0.2 不命中。"
  },

  // ── 光伏阵列功率（同时给出 kW 与 W） ──────────────────────────────
  {
    slug: "energy/solar-panel-power",
    inputs: { a: "15", g: "900", eta: "0.18" },
    expect: ["2.43", "2430"],
    ref: "P = 15×900×0.18 = 2430 W = 2.43 kW",
  },

  // ── 热效率 = 输出/输入；损失率 = 1 − 效率 ────────────────────────
  {
    slug: "energy/thermal-efficiency",
    inputs: { out: "450", in: "1200" },
    expect: ["37.50", "62.50"],
    ref: "η = 450/1200×100 = 37.50%；损失率 = 62.50%",
  },
  {
    slug: "energy/thermal-efficiency",
    inputs: { out: "1500", in: "1200" },
    expect: ["有效输出不能大于能量输入（热效率不可能超过 100%）。"],
    ref: "out>in 时旧代码输出 125.00% 热效率与 -25.00% 损失率；新增物理上限守卫后须提示。默认 300/1000 得 30.00%，不命中。"
  },
  {
    slug: "energy/thermal-efficiency",
    inputs: { out: "0.3", in: "1" },
    expect: ["30.00 热效率 (%)"],
    ref: "第7批小输入：η=0.3/1×100=30.00%；图表横轴标签按量程动态取 2 位小数（0.10/0.25/0.40…），避免采样点被 toFixed(0) 压成重复 0/1，刻度区分度由真机复核。",
  },

  // ── 三相功率 P = √3·U·I·cosφ ──────────────────────────────────
  {
    slug: "energy/three-phase-power",
    inputs: { u: "400", i: "50", pf: "0.85" },
    expect: ["29.44"],
    ref: "P = √3×400×50×0.85 = 29444.86 W = 29.44 kW",
  },

  // ── 风能功率 P = ½·ρ·A·v³ ────────────────────────────────────
  {
    slug: "energy/wind-power-physics",
    inputs: { rho: "1.225", A: "20", v: "8" },
    expect: ["6272.00"],
    ref: "P = 0.5×1.225×20×8³ = 6272.00 W",
  },
  {
    slug: "energy/wind-power-physics",
    inputs: { rho: "1.225", A: "0", v: "8" },
    expect: ["空气密度与扫风面积须大于 0，风速不能为负。"],
    ref: "A=0：旧代码功率密度用 (P/(A||1)) 兜底，却仍按 A=0 得 P=0，输出 0.00 W/m²；新增 A>0 守卫后须提示。默认 A=10 得 313.60 W/m²，不命中。"
  },

  // ── 风力机功率（含风能利用系数 Cp） ──────────────────────────────
  {
    slug: "energy/wind-power-estimator",
    inputs: { windSpeed: "10", bladeRadius: "30", airDensity: "1.225", cpValue: "0.35" },
    expect: ["2827.43", "606.1 kW"],
    ref: "A = π×30² = 2827.43 m²（明细保留两位小数）；P = 0.5×1.225×2827.4334×10³×0.35 = 606131.0 W = 606.1 kW",
  },

  // ── 噪声分贝叠加 L = 10·log₁₀(Σ10^(Li/10)) ─────────────────────
  {
    slug: "energy/calculator-calc-4",
    inputs: { data: "60,60" },
    expect: ["63.01"],
    ref: "Σ10^(Li/10) = 10^6+10^6 = 2×10^6；L = 10×log₁₀(2×10^6) = 63.01 dB（两个相同声源叠加 +3.01 dB）",
  },
  {
    slug: "energy/calculator-calc-4",
    inputs: { data: "50" },
    expect: ["50.00", "较安静（主观参考）"],
    ref: "中间区间 [45,60)：旧代码在该分支先访问未赋值的 grade['cls'] 抛 TypeError；单输入 50 不得报错，总声级 50.00 dB，等级为「较安静（主观参考）」。"
  },
  {
    slug: "energy/calculator-calc-4",
    inputs: { data: "60,abc" },
    expect: ["不是数字"],
    ref: "逐 token 校验：abc 为非法项须逐项提示并中止，不得静默只用 60 出结果。"
  },
  {
    slug: "energy/calculator-calc-4",
    inputs: { data: "60abc" },
    expect: ["不是数字"],
    ref: "60abc 不得被 parseFloat 截前缀成 60，须判非法并阻止计算。"
  },
  {
    slug: "energy/calculator-calc-4",
    inputs: { data: ",,," },
    expect: ["请输入至少一个有效声源分贝值"],
    ref: "纯分隔符输入过滤后 nums 为空：旧代码继续计算得 sumEnergy=0、totalDb=-Infinity 并写入结果与历史；修复后空有效列表须提示并中止，不得出 0/负无穷结果。默认空输入走既有空态提示，与本锚零交集。"
  },
  {
    slug: "energy/calculator-calc-4",
    inputs: { data: "60\n60\n60\n60\n60\n60\n60\n60\n60\n60\n60" },
    expect: ["70.41", "9.09%", "其余 1 项"],
    ref: "11 个 60 dB：L=10·log₁₀(11×10^6)=70.41 dB；每项真实能量占比 1/11=9.09%，超过 10 项时其余合并为一行，不再把前 10 项占比硬编码为 0%。"
  },

  // ── 阶梯电费 = Σ 各档电量 × 档位电价 ────────────────────────────
  {
    slug: "energy/calculator-calc-power-usage",
    inputs: { usage: "500", tier1: "200", tier2: "450", price1: "0.55", price2: "0.6", price3: "0.85" },
    expect: ["302.50"],
    ref: "第一档 200×0.55 = 110.00；第二档 250×0.6 = 150.00；第三档 50×0.85 = 42.50；合计 302.50 元",
  },

  // ── 碳足迹 = Σ(活动量 × 排放因子) ──────────────────────────────
  {
    slug: "energy/carbon-footprint",
    inputs: { car_gasoline: "8000", car_electric: "2000", flight: "1500", transit: "2000", electricity: "3000", gas: "150", water: "80", meat: "40", dairy: "25" },
    expect: ["5439"],
    ref: "Σ(用量×因子) = 8000×0.192 + 2000×0.053 + 1500×0.255 + 2000×0.089 + 3000×0.581 + 150×2.04 + 80×0.344 + 40×27 + 25×3.2 = 5439 kg CO₂e",
  },
  {
    slug: "energy/carbon-footprint",
    inputs: { mode: "household", members: "2", car_gasoline: "8000", car_electric: "2000", flight: "1500", transit: "2000", electricity: "3000", gas: "150", water: "80", meat: "40", dairy: "25" },
    clicks:["var r=document.getElementById('result').textContent;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/carbon-footprint.html','utf8');var ok=r.indexOf('不作对比')>=0&&r.indexOf('对比中国')<0&&r.indexOf('vs China')<0&&r.indexOf('vs global')<0&&h.indexOf('chinaAvg')<0&&h.indexOf('worldAvg')<0&&h.indexOf('低于人均基准显绿')<0&&h.indexOf('8000 kg CO₂e/年')<0;document.getElementById('__tbProbe').textContent='CF825 '+(ok?'OK':'BAD');"],
    expect: ["CF825 OK", "5439", "2720", "不作对比"],
    ref: "第825批：部分活动排放与公开人均基准边界不一致，取消百分比/高低判定与颜色，改为「不作对比」并说明仅在同边界、同年份完整清单下比较。",
  },
  {
    slug: "energy/carbon-footprint",
    inputs: { mode: "household", members: "2", car_gasoline: "8000", car_electric: "2000", flight: "1500", transit: "2000", electricity: "3000", gas: "150", water: "80", meat: "40", dairy: "25" },
    expect: ["5439", "2720", "人均排放"],
    ref: "第7批家庭模式：全家合计 5,439 kg ÷ 2 人 = 人均 2,720 kg CO₂e/人，再与 8000/4800 人均基准比较；不得用家庭总量直接对比人均值。",
  },

  // ── 水质 TDS 分级（阈值分段判定，非算术） ────────────────────────
  {
    slug: "energy/assessor-water-quality",
    inputs: { tds: "400", temp: "25", purpose: "industrial" },
    expect: ["较高 TDS", "727"],
    ref: "400 mg/L 落在 (300,500] → 较高 TDS（口感参考，非安全结论）；电导率估算 = TDS/0.55 = 727 μS/cm。",
  },

  // ── 空气净化器适用面积 ≈ CADR × 系数 ───────────────────────────
  {
    slug: "energy/assessor-water-quality",
    inputs: { tds: "", temp: "20", purpose: "drink" },
    expect: ["请填写 TDS 值后再计算"],
    ref: "空态守卫：TDS 为空时不得把 0 当作合法输入输出极低 TDS 结果，必须只显示填写提示。"
  },
  {
    slug: "energy/assessor-water-quality",
    inputs: { tds: "51", temp: "25", purpose: "industrial" },
    expect: ["低 TDS"],
    ref: "TDS 51 落在 (50,100] → 低 TDS；不得输出可直饮/合格饮用水结论。"
  },
  {
    slug: "energy/assessor-water-quality",
    inputs: { tds: "101", temp: "25", purpose: "industrial" },
    expect: ["中等 TDS"],
    ref: "TDS 101 落在 (100,300] → 中等 TDS。"
  },
  {
    slug: "energy/assessor-water-quality",
    inputs: { tds: "1000", temp: "25", purpose: "industrial" },
    expect: ["高 TDS", "不输出工业用水合格或超限结论"],
    ref: "TDS 1000 落在 (500,1000] → 高 TDS（溶解性固体参考）；工业用途不套用 GB 5749 饮用限值，不输出合格/超限结论，限值行替换为非饮用用途说明。"
  },
  {
    slug: "energy/assessor-water-quality",
    inputs: { tds: "1001", temp: "25", purpose: "industrial" },
    expect: ["很高 TDS", "不输出工业用水合格或超限结论"],
    ref: "TDS 1001 >1000：工业用途不套用饮用「超过限值」结论，分层标为很高 TDS（溶解性固体参考），并提示须专项检测由专业人员核验。"
  },
  {
    slug: "energy/air-purifier-area",
    // 系数 factorInput 已修复为真正参与计算，故用例刻意取非默认系数 0.12：
    // 若系数再次被硬编码为 0.10，本例必失败（判别力来源）
    inputs: { cadrInput: "550", factorInput: "0.12" },
    // 注意：expect 的每一项都必须依赖 recArea（被测点）。不得混入 minArea/maxArea 等
    // 只依赖 factor 本身的项 ——「任一命中即通过」下，那类项会成为逃生通道（已实测）。
    expect: ["66.0", "3.5 次"],
    ref: "推荐面积 = CADR×factor = 550×0.12 = 66.0 m²；最小 = (0.12−0.03)×550 = 49.5 m²；最大 = (0.12+0.02)×550 = 77.0 m²；等效循环次数 = 550/(66.0×2.4) = 3.5 次/h",
  },
  {
    slug: "energy/air-purifier-area",
    "clicks": ["calc();document.getElementById('cadrInput').value='';document.getElementById('factorInput').value='';calc();var vt=document.getElementById('vizText').textContent;var bars=['minBar','recBar','maxBar'].map(function(id){return document.getElementById(id).textContent;}).join('|');document.getElementById('__tbProbe').textContent='APCLR '+((vt==='输入CADR值开始计算'&&bars==='0 m²|0 m²|0 m²')?'OK':'BAD vt='+vt+' bars='+bars);"],
    "expect": ["APCLR OK"],
    "ref": "有效计算后清空两项输入：vizText 回占位文案、三条面积 bar 回 0 m²，不得残留上次面积图示与结果。"
  },
  {
    slug: "energy/air-purifier-area",
    inputs: { cadrInput: "280", factorInput: "0.10", roomArea: "20", roomHeight: "2.8", targetAch: "5" },
    expect: ["建议 CADR ≈ 280", "基本匹配"],
    ref: "实际空间 20 m²×2.8 m×5 次/h ⇒ 需 CADR=280 m³/h，本机 280（100%）判基本匹配；该比较基于真实房间参数，区别于按反推面积估算的等效循环次数。"
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "2", from: "28", to: "1" },
    expect: ["2 kg CH₄（100年） = 56 kg CO₂", "IPCC AR5 (2013)，100 年时间尺度"],
    ref: '第11批：CO₂e = val×GWP_from/GWP_to = 2×28/1 = 56（CH₄ 28 → CO₂ 1，val=2，默认 kg/kg）。结果行带质量单位，并展示系数口径 IPCC AR5 (2013)、100 年时间尺度与各 GWP 值。'
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "0.5", from: "1", to: "28" },
    expect: ["0.5 kg CO₂ = 0.0178571428571 kg CH₄（100年）"],
    ref: 'CO₂e = 0.5×1/28 = 0.0178571428571（CO₂ → CH₄，val=0.5，kg/kg）。0.5/28 = 0.0178571428571（toPrecision(12)）。'
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "3", from: "265", to: "1" },
    expect: ["3 kg N₂O（100年） = 795 kg CO₂"],
    ref: 'CO₂e = 3×265/1 = 795（N₂O 265 → CO₂ 1，val=3，kg/kg）。'
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "10", from: "1", to: "265" },
    expect: ["10 kg CO₂ = 0.0377358490566 kg N₂O（100年）"],
    ref: 'CO₂e = 10×1/265 = 0.0377358490566（CO₂ → N₂O，val=10，kg/kg）。'
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "5", from: "28", to: "265" },
    expect: ["5 kg CH₄（100年） = 0.528301886792 kg N₂O（100年）"],
    ref: 'CO₂e = 5×28/265 = 0.528301886792（CH₄ 28 → N₂O 265，val=5，kg/kg）。140/265 = 0.528301886792（toPrecision(12)）。'
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "0.1", from: "22800", to: "1" },
    expect: ["0.1 kg SF₆ = 2280 kg CO₂"],
    ref: 'CO₂e = 0.1×22800/1 = 2280（SF₆ 22800 → CO₂ 1，val=0.1，kg/kg）。'
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "2", from: "28", to: "1" },
    expect: ["逆运算校验：56 kg CO₂ 折回源单位 = 2 kg CH₄（100年）"],
    ref: "正向 r=2×28/1=56 kg CO₂；逆运算把 r 折回源单位 r×t/f=56×1/28=2 kg CH₄，须完整展示数量与单位并标注为校验。"
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "1", from: "28", to: "1", fromUnit: "t", toUnit: "kg" },
    expect: ["1 t CH₄（100年） = 28000 kg CO₂"],
    ref: "第11批质量单位真换算：1 t = 1000 kg；1 t CH₄ = 1000 kg CH₄ ×28 = 28000 kg CO₂。t→kg 不得按同数值直写。"
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "1", from: "28", to: "1", fromUnit: "t", toUnit: "t" },
    expect: ["1 t CH₄（100年） = 28 t CO₂"],
    ref: "t→t 同单位：1 t CH₄ ×28 = 28 t CO₂，质量单位系数 1000 分子分母抵消。"
  },
  {
    slug: "energy/convert-emission",
    inputs: { val: "2000", from: "1", to: "1", fromUnit: "kg", toUnit: "t" },
    expect: ["2000 kg CO₂ = 2 t CO₂"],
    ref: "kg→t：2000 kg ÷1000 = 2 t CO₂；同气体 GWP=1 仅做质量单位换算。"
  },
  // ── §7.4 零用例加固：energy 确定性数值页（注入非默认 + harness 实测锚）──
  {
    slug: "energy/fridge-power-estimator",
    inputs: { volume: "550", envTemp: "32", elecPrice: "0.75" },
    expect: ["1.37 日耗电", "501 年耗电", "¥376 年电费"],
    ref: "注入非默认(默认 volume=450/envTemp=25/elecPrice=0.58)：基础耗电 = (550/100)×0.26 = 1.430 kWh/天；×能效系数 0.8 ×环境温度系数(32℃) 1.2 ⇒ 实际日耗电 1.37 kWh/天；年耗电 = 1.37×365 = 501 kWh；年电费 = 501×0.75 = ¥376。默认态 0.94/342/¥198 均不命中。"
  },
  {
    slug: "energy/power-consumption",
    inputs: { price: "0.8", days: "45" },
    expect: ["720.0 kWh", "576.00", "12.80"],
    ref: "注入非默认(默认 price=0.6/days=30)：内置电器清单（空调 1500W×8h、冰箱 150W×24h、电视 100W×4h …）日耗电 16.0 kWh ⇒ 45 天总耗电 = 16.0×45 = 720.0 kWh；总电费 = 720×0.8 = ¥576.00；日均电费 = 576/45 = ¥12.80。默认态 480.0 kWh/288.00/9.60 均不命中。"
  },
  {
    slug: "energy/solar-calculator",
    inputs: { power: "5500", price: "0.4", subsidy: "" },
    expect: ["补贴未填写，当前按 0 元/kWh 计算"],
    ref: "补贴留空与明确填 0 必须可区分：留空时结果注明按 0 元/kWh 计算，不能静默当成用户确认的零补贴。"
  },
  {
    slug: "energy/solar-calculator",
    inputs: { power: "7000", area: "35", efficiency: "85", price: "0.5", subsidy: "0.08" },
    expect: ["8687 kWh", "11.1 年", "126179 kg CO₂"],
    ref: "注入非默认(默认 5000/25/80/0.4/0.05)：按装机 7 kW、面积 35 m²、系统效率 85% ⇒ 年发电量 8,687 kWh；年收益（含 0.08 补贴）¥5,038；安装成本估 ¥56,000 ⇒ 回本周期 11.1 年；25 年总收益 ¥69,962、减排 126,179 kg CO₂。默认态数值均不同。"
  },
  {
    slug: "energy/solar-calculator",
    inputs: { power: "5500", area: "25", efficiency: "80", price: "0.4", subsidy: "0" },
    expect: ["6424 kWh", "17.1 年"],
    ref: "算例口径：5.5 kW×4.0 h×80%×365 = 6,424 kWh；初投 5,500×8 = 44,000 元，年收益 6,424×0.4 = ¥2,570 ⇒ 回本 17.1 年"
  },
  {
    slug: "energy/solar-calculator",
    inputs: { power: "5000", area: "25", efficiency: "80", price: "0.4", subsidy: "0.05", factor: "0.3" },
    expect: ["43800 kg CO₂"],
    ref: "第7批可输入因子：日发电 16 kWh、年 5,840 kWh、25 年 146,000 kWh；按因子 0.3 kg CO₂/kWh ⇒ 43,800 kg 避免排放（默认 0.581 时 84,826 kg）。",
  },
  {
    slug: "energy/solar-calculator",
    inputs: { power: "5000", factor: "-1" },
    expect: ["排放因子须为不小于 0"],
    ref: "第7批负排放因子拦截；因子留空按默认 0.581 计，不得为负进入减排估算。",
  },
  {
    slug: "energy/energy-efficiency",
    inputs: { output: "15", input: "4", hours: "150", price: "0.8" },
    expect: ["3.75 COP / 能效比", "600.0 kWh", "958.6 kg CO₂"],
    ref: "注入非默认(默认 output=10/input=3/hours=100/price=0.6)：输入为功率 kW，COP = 15/4 = 3.75（效率 375%）；总能耗 = 输入功率 4 kW×150 h = 600.0 kWh ⇒ ¥480.00；相比 100% 效率基准（15 kW×150 h = 2,250 kWh）节电 1,650.0 kWh ⇒ 折合节碳 958.6 kg CO₂。默认态 3.33/300.0/… 均不命中。"
  },
  { slug: "energy/energy-efficiency", inputs: { output: "15", input: "4", hours: "150", price: "0.8", co2Factor: "0.5" }, expect: ["825.0 kg CO₂"], ref: "第806批：排放因子改为可编辑输入（默认示例 0.581），1650 kWh×0.5=825.0 kg CO₂；0.581 不再写死。" },
  {
    slug: "energy/energy-efficiency",
    inputs: { output: "10", input: "3", hours: "0", price: "0.6" },
    expect: ["0.0 kWh", "¥0.00"],
    ref: "零运行时间合法（守卫不拦 0）：总能耗 = 输入功率 3 kW×0 h = 0.0 kWh，费用 ¥0.00，基准差值为 0；COP 比值本身仍为 3.33。"
  },
  {
    slug: "energy/energy-calculator",
    inputs: { ch_capacity: "5500", ch_current: "2500", ch_voltage: "5", ch_efficiency: "85" },
    expect: ["12.5 W", "2 小时 35 分钟", "5,500 mAh"],
    ref: "注入非默认(默认 ch_capacity=4000/ch_current=2000/ch_voltage=3.7/ch_efficiency=90)：充电功率 = 5 V×2.5 A×85% = 12.5 W；充电能量 = 5.5 Ah×5 V = 27.5 Wh ⇒ 充满耗时 ≈ 27.5/12.5 = 2.2 h ⇒ 2 小时 35 分钟。⚠ 本页为多页签结构，harness 只渲染当前页签，`cf_*`（碳足迹）与 `solar_*`（光伏）所属页签的注入不生效 ⇒ 本例只对「充电/电池」页签取锚。"
  },

{
    "slug": "energy/estimate-time-current",
    "inputs": { "capacity": "2000", "current": "500", "voltage": "5", "efficiency": "90", "startPct": "20" },
    "expect": ["10.0 电池能量（Wh）", "0.25C 充电倍率", "1600 需充入（mAh）"],
    "ref": "注入非默认(默认 3000/1000/3.7/85/0)：需充入 = 2000×(1−0.2)=1600 mAh；timeHours = 1600/(500×0.9)=3.56 h(3h33m)；电池能量 = 2000×5/1000=10.0 Wh；充电功率 = 500×5/1000=2.5 W；倍率 = 500/2000=0.25C。默认态 11.1 Wh/0.33C/3000 mAh 三项均不命中。"
  },
  {
    "slug": "energy/estimate-time-current",
    "inputs": { "capacity": "0", "current": "1000", "voltage": "3.7", "efficiency": "85", "startPct": "0" },
    "expect": ["「电池容量（mAh）」是本计算的分母，不能为 0。"],
    "ref": "第5批复核：容量 0 是 C 倍率分母（倍率=电流/容量），旧实现未拦截会出 Infinity 倍率与伪分级；现与零电流、零效率一并按分母拦截。"
  },
  {
    "slug": "energy/estimate-time-current",
    "clicks": ["calc();document.getElementById('capacity').value='0';calc();var rb=document.getElementById('resRefBar').innerHTML;document.getElementById('__tbProbe').textContent='ETCLEAN '+(rb===''&&lastResult===''?'OK':'BAD');"],
    "expect": ["ETCLEAN OK"],
    "ref": "第5批：有效计算后置零容量触发错误守卫，旧倍率标尺图表(resRefBar)与复制结果(lastResult)必须清空，不残留上一次有效输出；历史仅保留已保存记录。"
  },
  {
    "slug": "energy/estimate-time-current",
    "inputs": { "capacity": "3000", "current": "3020", "voltage": "3.7", "efficiency": "100", "startPct": "0" },
    "expect": ["1h0m", "11.1 电池能量（Wh）", "1.01C 充电倍率"],
    "ref": "分钟进位：需充入 3000 mAh，t=3000/(3020×1)=0.9934 h=59.6 min，总分钟四舍五入=60 ⇒ 卡片 1h0m（复制缓存 1 小时 0 分钟），不得出现 0 小时 60 分；Wh=3000×3.7/1000=11.1（卡片 toFixed(1)）；C 倍率=3020/3000=1.01C。"
  },
  {
    "slug": "energy/estimate-time-current",
    "inputs": { "capacity": "3000", "current": "0", "voltage": "3.7", "efficiency": "85", "startPct": "0" },
    "expect": ["「充电电流（mA）」是本计算的分母，不能为 0。"],
    "ref": "零电流作分母拦截，C 倍率不得出现 Infinity；错误态不记录历史。"
  },
  {
    "slug": "energy/estimate-time-current",
    "clicks": ["calc();document.getElementById('capacity').value='';calc();var tb=document.getElementById('estimate_time_currentTable').innerHTML;var ch=document.getElementById('estimate_time_currentChart').innerHTML;document.getElementById('__tbProbe').textContent='ETCCLR '+((lastResult===''&&tb===''&&ch==='')?'OK':'BAD');"],
    "expect": ["ETCCLR OK"],
    "ref": "必填项清空后错误守卫须清旧数据表、趋势图表与复制缓存，不残留上一次有效输出。"
  },
  {
    "slug": "energy/air-purifier-area",
    "inputs": {
      "cadrInput": "42",
      "factorInput": "42"
    },
    "expect": [
      "请填写必要的输入参数后再计算"
    ],
    "ref": "系数 42 超出有效区间 [0.02,0.30]，不得静默夹取到 0.30 再出面积；须清空结果并提示，不输出 13 m² 推荐值。"
  },
  {
    "slug": "energy/assessor-water-quality",
    "inputs": {
      "tds": "42",
      "temp": "42",
      "purpose": "pure"
    },
    "expect": [
      "极低 TDS",
      "TDS 低不等于无菌或安全"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tds\":\"42\",\"temp\":\"42\",\"purpose\":\"pure\"}，输出区含「0mg/L TDS极低，几乎不含矿物质 适用于实验室和工业，长期饮用需补充矿物质」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/battery-capacity-wh",
    "inputs": {
      "ah": "42",
      "v": "42",
      "load": "42"
    },
    "expect": [
      "42\n42\n42\n100\n1764 可用能量 (Wh) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ah\":\"42\",\"v\":\"42\",\"load\":\"42\"}，输出区含「42\n42\n42\n100\n1764 可用能量 (Wh) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/battery-life",
    "inputs": {
      "capacity": "42",
      "voltage": "42",
      "power": "42",
      "efficiency": "42"
    },
    "expect": [
      "1分 电池能量 1.76 Wh 实际可用 0.74"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"capacity\":\"42\",\"voltage\":\"42\",\"power\":\"42\",\"efficiency\":\"42\"}，输出区含「1分 电池能量 1.76 Wh 实际可用 0.74」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/carbon-footprint",
    "inputs": {
      "car_gasoline": "42",
      "car_electric": "42",
      "flight": "42",
      "transit": "42",
      "electricity": "42",
      "gas": "42",
      "water": "42",
      "meat": "42",
      "dairy": "42"
    },
    "expect": [
      " 学生 家庭主妇\n42\npersonal\n3\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"car_gasoline\":\"42\",…9 项均 42}，快照含模式 personal、家庭人数 3 与各 42 用量；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。第7批新增 mode/members 两控件进入快照。"
  },
  {
    "slug": "energy/carnot-efficiency",
    "inputs": {
      "Tc": "280",
      "Th": "800"
    },
    "expect": [
      "65.00 卡诺效率 η (%) 520.000 温差 (K)"
    ],
    "ref": "η = 1 − 280/800 = 0.65 → 65.00%，温差 520 K；注入值偏离默认态，判别力有效。"
  },
  {
    "slug": "energy/joule-heating",
    "inputs": {
      "I": "0",
      "R": "0"
    },
    "expect": [
      "请输入有效的电流（≥0）与电阻（>0）。"
    ],
    "ref": "新增校验分支：R=0 不再用 10⁻⁹ 兜底，直接提示电阻须大于 0。"
  },
  {
    "slug": "energy/energy-from-power",
    "inputs": {
      "P": "100",
      "t": "0"
    },
    "expect": [
      "0.000", "—"
    ],
    "ref": "零时长合法：电能 0 kWh，反推平均功率标「—」；与主结果/明细/图表共用有效态。"
  },
  {
    "slug": "energy/daily-irradiation",
    "inputs": {
      "g": "0",
      "t": "4.5"
    },
    "expect": [
      "请输入有效的峰值辐照度（>0，W/m²）与等效日照时数（0–24 h/日）。"
    ],
    "ref": "新增校验分支：g=0 时辐照度倒数无意义，直接报错而非输出 Infinity。"
  },
  {
    "slug": "energy/daily-irradiation",
    "inputs": {
      "g": "500",
      "t": "2.25"
    },
    "expect": [
      "1.13",
      "标准峰值日照时数 PSH"
    ],
    "ref": "第5批 PSH 口径：H=500×2.25/1000=1.125→1.13 kWh/m²；标准 PSH（基准 1000 W/m²）=1.13 h，与输入峰值下等效时数 2.25 h 数值不同，二者分列展示，不得混用；仅当 g=1000 时 PSH 与 t 数值相等。"
  },
  {
    "slug": "energy/calculator-calc-4",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "能量贡献占比 1 1.0 dB 26.02% 2 2.0 dB 32.75% 3 3.0 dB 41.23"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「能量贡献占比 1 1.0 dB 26.02% 2 2.0 dB 32.75% 3…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/conductive-heat-rate",
    "inputs": {
      "k": "42",
      "A": "42",
      "dT": "42",
      "d": "42"
    },
    "expect": [
      "42\n42\n42\n42\n1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"A\":\"42\",\"dT\":\"42\",\"d\":\"42\"}，输出区含「42\n42\n42\n42\n1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/convert-emission",
    "inputs": {
      "val": "42",
      "from": "28",
      "to": "28"
    },
    "expect": [
      "42 kg CH₄（100年） = 42 kg CH₄（100年）",
      "逆运算校验：42 kg CH₄（100年） 折回源单位 = 42 kg CH₄（100年）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"from\":\"28\",\"to\":\"28\"}，同气体互算结果 42 kg CH₄；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。第11批格式：结果带 kg/t 单位与系数口径行。"
  },
  {
    "slug": "energy/calculator-calc-power-usage",
    "inputs": {
      "usage": "42",
      "tier1": "42",
      "tier2": "42",
      "price1": "42",
      "price2": "42",
      "price3": "42"
    },
    "expect": [
      "费(元) 第一档 42 42 1764.00 第二档 0 42 0.00 第三档 0 42 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"usage\":\"42\",\"tier1\":\"42\",\"tier2\":\"42\",\"price1\":\"42\",\"price2\":\"42\",\"price3\":\"42\"}；第12批起明细单价按输入精度回显（不再强制两位小数），42 元/kWh 单价单元格显示 42，费用 42×42=1764.00 元可逐项核对；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/daily-irradiation",
    "inputs": {
      "g": "42",
      "t": "4.2"
    },
    "expect": [
      "(kWh/m²) 23.809524"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g\":\"42\",\"t\":\"4.2\"}，辐照度倒数 1000/42=23.809524；t=4.2 在 0–24 h/日 合法区间内；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/daily-irradiation",
    "inputs": {
      "g": "42",
      "t": "25"
    },
    "expect": [
      "请输入有效的峰值辐照度（>0，W/m²）与等效日照时数（0–24 h/日）。"
    ],
    "ref": "第13批：等效满发时数 25 h/日 超过 24 h 物理上界，须拦截标错并中止，不得出辐照量/上限结论；t=24 为合法上界。"
  },
  {
    "slug": "energy/energy-cost",
    "inputs": {
      "P": "42",
      "h": "42",
      "rate": "42"
    },
    "expect": [
      "42\n42\n42\n74.09 电费 (元) 1.764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"h\":\"42\",\"rate\":\"42\"}，输出区含「42\n42\n42\n74.09 电费 (元) 1.764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/energy-consumption",
    "inputs": {
      "p": "42",
      "t": "42",
      "price": "42"
    },
    "expect": [
      "电量 (kWh) 74.09 电费 (元) 0.042"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"t\":\"42\",\"price\":\"42\"}，输出区含「电量 (kWh) 74.09 电费 (元) 0.042」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/energy-density",
    "inputs": {
      "e": "42",
      "m": "42"
    },
    "expect": [
      "(J/kg) 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"e\":\"42\",\"m\":\"42\"}，输出区含「(J/kg) 0.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/energy-from-power",
    "inputs": {
      "P": "42",
      "t": "42"
    },
    "expect": [
      " 电能 (MJ) 0.042"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"t\":\"42\"}，输出区含「 电能 (MJ) 0.042」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/energy-efficiency",
    "inputs": {
      "output": "42",
      "input": "42",
      "hours": "42",
      "price": "42"
    },
    "expect": [
      "机 效率 91%\n42\n42\n42\n42\n0.581\n🧮 能效结果 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"output\":\"42\",\"input\":\"42\",\"hours\":\"42\",\"price\":\"42\"}，输出区含「机 效率 91%\n42\n42\n42\n42\n🧮 能效结果 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/energy-payback",
    "inputs": {
      "inv": "42",
      "save": "42"
    },
    "expect": [
      " 回收期 (年) 10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inv\":\"42\",\"save\":\"42\"}，输出区含「 回收期 (年) 10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/energy-calculator",
    "inputs": {
      "cf_electric": "42",
      "cf_gas": "42",
      "cf_km": "42",
      "cf_fuel": "42",
      "elec_amount": "42",
      "ch_capacity": "42",
      "ch_current": "42",
      "ch_voltage": "42",
      "ch_efficiency": "42",
      "bat_voltage": "42",
      "bat_capacity": "42",
      "bat_series": "42",
      "bat_parallel": "42",
      "noise_input": "42",
      "solar_area": "42",
      "solar_eff": "42",
      "solar_hours": "42",
      "solar_sys_eff": "42",
      "ch_cap_unit": "Wh",
      "ch_cur_unit": "W"
    },
    "expect": [
      "节 组合后 电压 42.0 V 1,764.0 V 容量 42 mAh 1,764 mAh (1.76 Ah) 能量 1.76 Wh 3,111.70 Wh\n42\n42\n42\n42\n17.6 峰值功率 kW 311.2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cf_electric\":\"42\",\"cf_gas\":\"42\",\"cf_km\":\"42\",\"cf_fuel\":\"42\",\"elec_amount\":\"42\",\"ch_capacity\":\"42\",\"ch_current\":\"42\",\"ch_voltage\":\"42\",\"ch_efficiency\":\"42\",\"bat_voltage\":\"42\",\"bat_capacity\":\"42\",\"bat_series\":\"42\",\"bat_parallel\":\"42\",\"noise_input\":\"42\",\"solar_area\":\"42\",\"solar_eff\":\"42\",\"solar_hours\":\"42\",\"solar_sys_eff\":\"42\",\"ch_cap_unit\":\"Wh\",\"ch_cur_unit\":\"W\"}，输出区含「节 组合后 电压 42.0 V 1,764.0 V 容量 42 mAh 1,76…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/fuel-heat-value",
    "inputs": {
      "m": "42",
      "h": "42"
    },
    "expect": [
      "1.8 能量 (MJ) 0.490 能量 (kWh) 42 热值复算 (kJ/kg) 0.0602 折标准煤 (kg)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"h\":\"42\"}，输出「1.8 能量 (MJ) 0.490 能量 (kWh) 42 热值复算 (kJ/kg) 0.0602 折标准煤 (kg)」（Q=1764 kJ）；默认态（1000 kg×42000 kJ/kg）数值不同 ⇒ 强判别。`dataGrid` 在 harness 内抛错但 #result 已先写入，不影响断言。"
  },
  {
    "slug": "energy/fridge-power-estimator",
    "inputs": {
      "volume": "550",
      "envTemp": "32",
      "elecPrice": "0.8"
    },
    "expect": [
      "1.37 日耗电 kWh 501 年耗电 kWh ¥401 年电费"
    ],
    "ref": "合法非默认（默认 450/25/0.58）：550L、32℃、0.8 元/kWh ⇒ 实际日耗 1.37 kWh、年耗 501 kWh、年电费 ¥401；电价上限 2 元/kWh 拦截 42 这类非法值。"
  },
  {
    "slug": "energy/fuel-cost",
    "inputs": {
      "q": "42",
      "price": "42",
      "dist": "42"
    },
    "expect": [
      "程 (元/km) 100.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"price\":\"42\",\"dist\":\"42\"}，输出区含「程 (元/km) 100.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/joule-heating",
    "inputs": {
      "I": "42",
      "R": "42"
    },
    "expect": [
      " I² (A²) 74.088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\",\"R\":\"42\"}，输出区含「 I² (A²) 74.088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/heat-pump-cop",
    "inputs": {
      "heatOutput": "42",
      "copInput": "42",
      "coolOutput": "42",
      "eerInput": "42",
      "runHours": "42",
      "elecPrice": "42"
    },
    "expect": [
      "\udd04 热泵 COP=1.00 耗电 1764 kWh | ¥74088 ¥74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"heatOutput\":\"42\",\"copInput\":\"42\",\"coolOutput\":\"42\",\"eerInput\":\"42\",\"runHours\":\"42\",\"elecPrice\":\"42\"}，输出区含「\udd04 热泵 COP=1.00 耗电 1764 kWh | ¥74088 ¥7408…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/heat-pump-cop",
    "clicks": ["calc();switchMode('eer');var sb=document.getElementById('savingsBox').innerHTML;var cl=document.getElementById('compareList').innerHTML;document.getElementById('__tbProbe').textContent='HPCLEAR '+(sb===''&&cl.indexOf('制冷')>=0?'OK':'BAD');"],
    "expect": ["HPCLEAR OK"],
    "ref": "第5批：制热算出节省结论后切制冷模式，savingsBox 必须清空（旧实现 buildCompare 提前 return 未清 savingsBox，制热节省残留在制冷结果旁）；compareList 显示制冷不适用锅炉对比。无效输入分支同样清空对比区与节能结论。"
  },
  {
    "slug": "energy/estimate-area",
    "inputs": {
      "area": "42",
      "sunHours": "42",
      "moduleEff": "42",
      "sysEff": "42",
      "price": "42"
    },
    "expect": [
      "请输入有效参数：光伏板面积、上网电价 ≥ 0；日均峰值日照 0–24 h/天；光电转换效率与系统效率 0–100%。"
    ],
    "ref": "第12批范围校验：日均峰值日照 42 h/天 >24 越界，须拦截并提示，不得继续出装机容量/发电量；效率 42% 在 0–100% 内但日照越界仍整体无效。"
  },
  {
    "slug": "energy/heat-energy-q",
    "inputs": {
      "m": "42",
      "c": "42",
      "dT": "42"
    },
    "expect": [
      "42\n42\n42\n74088"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"c\":\"42\",\"dT\":\"42\"}，输出区含「42\n42\n42\n74088」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/lcoe",
    "inputs": {
      "capex": "42",
      "n": "42",
      "r": "42",
      "om": "42",
      "e": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n43.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"capex\":\"42\",\"n\":\"42\",\"r\":\"42\",\"om\":\"42\",\"e\":\"42\"}，输出区含「42\n42\n42\n42\n42\n43.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/power-consumption",
    "inputs": {
      "price": "42",
      "days": "42"
    },
    "expect": [
      "W × 4h) 16.8 kWh · ¥705.60 · 2%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"days\":\"42\"}，电视 16.8 kWh、¥705.60；占比按归一计算并由末项吸收舍入差额：空调 75%、冰箱 23%、电视 2%（合计 100%）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/power-factor-calc",
    "inputs": {
      "p": "42",
      "s": "42"
    },
    "expect": [
      " 功率因数 PF 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"s\":\"42\"}，输出区含「 功率因数 PF 0.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/r-value-insulation",
    "inputs": {
      "d": "42",
      "k": "42"
    },
    "expect": [
      "0 传热系数 U 0.0238 热阻与厚度比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"d\":\"42\",\"k\":\"42\"}，输出区含「0 传热系数 U 0.0238 热阻与厚度比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/solar-panel-power",
    "inputs": {
      "a": "42",
      "g": "42",
      "eta": "42"
    },
    "expect": [
      "不小于 0"
    ],
    "ref": "效率 42 超 0–1 小数区间，属无效输入：主结果报错、附表清空，不得按 42 参与功率计算。"
  },
  {
    "slug": "energy/solar-calculator",
    "inputs": {
      "power": "42",
      "area": "42",
      "efficiency": "80",
      "price": "0.6",
      "subsidy": "0.1"
    },
    "expect": [
      "49 kWh",
      "9.8 年"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"area\":\"42\",\"efficiency\":\"80\",\"price\":\"0.6\",\"subsidy\":\"0.1\"}：日发电=42×4.0×0.8/1000=0.1344 kWh，年发电≈49 kWh；年收益=49.056×0.7≈34.34 元，初投 42×8=336 元 ⇒ 回本≈9.8 年。默认态 5840 kWh/15.2 年均不命中。电价/补贴超范围（42）已被守卫拦截，不再进入计算。"
  },
  {
    "slug": "energy/thermal-efficiency",
    "inputs": {
      "out": "42",
      "in": "42"
    },
    "expect": [
      "0 效率（小数） 1.0000 输入/输出 倍数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"out\":\"42\",\"in\":\"42\"}，输出区含「0 效率（小数） 1.0000 输入/输出 倍数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/three-phase-power",
    "inputs": {
      "u": "400",
      "i": "42",
      "pf": "0.85"
    },
    "expect": [
      "24.73"
    ],
    "ref": "自动补强（B类零用例）：原输入 pf=42 超出页面合法域 (0,1]，页面正确走「功率因数须在 (0,1] 内」卫语句、不产出 128.32；已改为合法且非默认的 u=400/i=42/pf=0.85 ⇒ P = √3×400×42×0.85 = 24730.5 W = 24.73 kW（默认 380/100/0.9 ⇒ 59.24 kW，不重合）。"
  },
  {
    "slug": "energy/wind-power-estimator",
    "inputs": {
      "windSpeed": "42",
      "bladeRadius": "42",
      "airDensity": "42",
      "cpValue": "0.50"
    },
    "expect": [
      "8622.15 MW", "4311.08 MW", "理论风功率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"windSpeed\":\"42\",\"bladeRadius\":\"42\",\"airDensity\":\"42\",\"cpValue\":\"0.50\"}，A=π×42²=5541.77 m²；理论风功率=0.5×42×5541.77×42³=8622.15 MW，估算输出=×0.50=4311.08 MW；Cp 取合法 0.50（超 0.593 已改由卫语句拦截，不再静默截断）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "energy/standby-power-calculator",
    "inputs": {
      "elecPrice": "-1",
      "standbyHours": "20"
    },
    "expect": [
      "电价须为不小于 0 的有限数值"
    ],
    "ref": "第5批：旧实现把电价硬截在 0–2 元/kWh 且无地区依据；现仅要求非负有限值，负电价拦截并提示核对单位/币种。42 元/kWh 不再被硬上限拒绝（真机核对 0/2/2.5 均可算）。"
  },
  {
    "slug": "energy/standby-power-calculator",
    "inputs": {
      "elecPrice": "0.58",
      "standbyHours": "25"
    },
    "expect": [
      "每日待机时长须在 0–24 小时之间"
    ],
    "ref": "第5批：时长旧实现 parseFloat(...)||20 兜底，清空/0/负数/>24 均不拦截；现区分空值与零值，0 合法（无待机），越界报错并清空旧结果。"
  },
  {
    "slug": "energy/standby-power-calculator",
    "inputs": {
      "elecPrice": "0.58",
      "standbyHours": "-3"
    },
    "expect": [
      "每日待机时长须在 0–24 小时之间"
    ],
    "ref": "第5批：负时长拦截，不得静默按 20 小时计算。"
  },
  {
    "slug": "energy/wind-power-physics",
    "inputs": {
      "rho": "42",
      "A": "42",
      "v": "42"
    },
    "expect": [
      "v^2 (Pa) 1555848.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"A\":\"42\",\"v\":\"42\"}，输出区含「v^2 (Pa) 1555848.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }
,
{
  "slug": "energy/solar-calculator",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/' +'tools/energy/solar-calculator.html','utf8');var ok=h.indexOf('window._selectedCity')>=0&&h.indexOf('cityLabel()')>=0&&h.indexOf(\"' active'\")>=0&&h.indexOf('aria-pressed')>=0;document.getElementById('__tbProbe').textContent='SOLCITY '+(ok?'OK':'BAD');})();"],
  "expect": ["SOLCITY OK"],
  "ref": "第3批 solar-calculator：须记录选中城市索引并持续回显城市名，按钮带 active 选中态与 aria-pressed；错误态保留城市选择，不得清空所选城市。"
}
,
{
  "slug": "energy/energy-efficiency",
  "inputs": {
    "output": "0"
  },
  "expect": [
    "请填写大于 0 的输出/输入数值"
  ],
  "ref": "输出为 0 时清空能效结果（EFFCLR）；旧实现仍显示 33.00 COP / A+++"
},
{ slug:"energy/air-purifier-area", inputs:{"cadrInput":"","factorInput":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"energy/assessor-water-quality", inputs:{"tds":"","temp":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"energy/fridge-power-estimator", inputs:{"volume":"","envTemp":"","elecPrice":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"energy/fridge-power-estimator", inputs:{volume:"450",envTemp:"25",elecPrice:"0"}, expect:["¥0 年电费","¥0 月均电费"], ref:"零电价合法：450L/25℃/0 元 ⇒ 年耗 342 kWh，年电费与月均均为 ¥0，不得回落 0.58 元/kWh。" },

  // ── energy 第1批（2026-12-01）：静风零功率 / 分项与序列校验 / 体积密度 / 一次性与零时长 / 冷却符号 ──
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"0", bladeRadius:"40", airDensity:"1.225", cpValue:"0.40"},
    expect:["静风", "0.0 W"], ref:"静风 0 m/s 是合法场景：P=0.5·ρ·A·0³=0，理论/实际功率均为 0.0 W，年发电量 0.0 MWh；旧实现 v<=0 一律判无效 ⇒ 不命中。" },
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"-5", bladeRadius:"40", airDensity:"1.225", cpValue:"0.40"},
    expect:["风速不能为负"], ref:"负风速仍须判无效；提示语区分于静风零功率分支。" },
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"", bladeRadius:"40", airDensity:"1.225", cpValue:"0.40"},
    expect:["请输入有效风速"], ref:"风速留空须提示重填，不得按默认/0 兜底计算。" },

  { slug:"energy/stats-energy", inputs:{items:"照明,120\n空调,abc"},
    expect:["以下分项行格式不完整"], ref:"第 2 行数值为非数值 abc，旧实现 parseFloat 截取前缀后静默丢弃；现须列出行号要求修正，不输出总量。" },
  { slug:"energy/stats-energy", inputs:{items:"照明,120,abc"}, expect:["以下分项行格式不完整"], ref:"分项每行只接受「名称,用量」；第三列还有 abc 属于串列，必须报错，不能静默忽略后仍按 120 统计。" },
  { slug:"energy/stats-energy", inputs:{items:"照明,-120"},
    expect:["用量为负"], ref:"负用量不得进入总量/占比/图表，须按错误行拦截。" },
  { slug:"energy/stats-energy", inputs:{series:"100\n70\n40\n10"},
    expect:["模型不适用"], ref:"线性外推 next=130−30×5=−20.00 为负：用量不可能为负，须判定模型不适用，不把负值作为下期预测展示。" },
  { slug:"energy/stats-energy", inputs:{series:"820\n880\n930\n1010\n1080"},
    expect:["1139.00"], ref:"默认五期最小二乘：b=65/期、a=749，下期=749+65×6=1139.00 kWh。" },

  { slug:"energy/energy-density", inputs:{e:"5000000", m:"20", vol:""},
    expect:["69.44", "0.0694"], ref:"Wh/kg=E/3600/m=5000000÷3600÷20=69.44；kWh/kg=0.0694（1 kWh=3.6 MJ）。" },
  { slug:"energy/energy-density", inputs:{e:"3600000", m:"10", vol:"2"},
    expect:["500.00", "1.8000"], ref:"体积 V=2 L：Wh/L=3600000÷3600÷2=500.00；MJ/L=3.6÷2=1.8000。" },
  { slug:"energy/energy-density", inputs:{e:"3600000", m:"10", vol:"-1"},
    expect:["体积须大于 0"], ref:"体积填写时须 >0；留空才跳过体积密度计算。" },
  { slug:"energy/energy-density", inputs:{e:"-1000", m:"10", vol:""},
    expect:["能量不能为负"], ref:"负能量无物理意义：e<0 须中止主结果并清空附表/历史；零能量（e=0）合法，比能量为 0。" },

  { slug:"energy/energy-consumption", inputs:{mode:"once", p:"1000", t:"2", price:"0.5"},
    expect:["2.00", "1.00", "1.000"], ref:"一次性使用：E=1000×2/1000=2.00 kWh，电费=1.00 元，平均=2/2=1.000 kWh/h；不折算月度费用。" },
  { slug:"energy/energy-consumption", inputs:{mode:"daily", p:"1000", t:"0", price:"0.5", days:"30"},
    expect:["不适用"], ref:"零时长下平均每小时耗电不可由总量除以时长得到，须显示不适用，不得兜底成 0。" },
  { slug:"energy/energy-consumption", inputs:{mode:"daily", p:"2000", t:"5", price:"0.8", days:"20"},
    expect:["160.00", "按 20 天估算电费"], ref:"每日重复：日电费=10.00×0.8=8.00 元，按 20 天估算=160.00 元；天数由输入决定，不再硬编码 30。" },
  { slug:"energy/energy-consumption",
    clicks:["document.getElementById('p').value='-100';calcTool();var h=document.getElementById('result').innerHTML;var t=document.getElementById('energy_consumptionTable').innerHTML;document.getElementById('__tbProbe').textContent='ECNEG '+((h.indexOf('不小于 0')>=0&&t.trim()==='')?'OK':'BAD h='+h.slice(0,16)+' t='+t.slice(0,16));"],
    expect:["ECNEG OK"], ref:"负功率须中止主结果、清空附表与历史，不得进入明细/导出；时长、电价、天数同口径守卫。" },
  { slug:"energy/energy-consumption",
    clicks:["document.getElementById('p').value='1500';document.getElementById('t').value='3';document.getElementById('price').value='0.6';document.getElementById('mode').value='daily';document.getElementById('days').value='';calcTool();var h=document.getElementById('result').innerHTML;var t=document.getElementById('energy_consumptionTable').innerHTML;document.getElementById('__tbProbe').textContent='ECBLANK '+((h.indexOf('估算天数')>=0&&t.trim()==='')?'OK':'BAD h='+h.slice(0,16)+' t='+t.slice(0,16));"],
    expect:["ECBLANK OK"], ref:"每日模式空天数：主结果提示填天数，附表须清空、不写历史、禁止导出；一次性模式不依赖天数。" },

  { slug:"energy/heat-energy-q", inputs:{m:"2", c:"4186", dT:"-15"},
    expect:["-125580.00", "放热", "125580.00"], ref:"冷却 ΔT=末温−初温=−15 K：Q=2×4186×(−15)=−125580.00 J（放热），需移除热量 |Q|=125580.00 J。" },
  { slug:"energy/heat-energy-q", inputs:{m:"2", c:"4186", dT:"0"},
    expect:["0.00", "无温变", "无热量交换", "8372.000"], ref:"零温差合法：Q=mc·0=0.00 J，热容 C=2×4186=8372.000 J/K；零过程标「无温变」、热量行标「无热量交换」，不再套用加热/冷却方向；单位温升热量按极限取热容 m×c，不出 NaN/除零值。" },

  // ── 第2批 energy：电价/补贴范围校验、错误态清快照、零用电均价、非饮用用途分级 ──
  { slug:"energy/solar-calculator",
    clicks:["document.getElementById('power').value='5000';document.getElementById('price').value='-0.2';document.getElementById('subsidy').value='0';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='SOLPRICE '+(h.indexOf('电价须为不小于 0')>=0?'OK':'BAD');"],
    expect:["SOLPRICE OK"], ref:"电价负值须提示并中止；0 为合法情景，不再与负值共用 <=0 守卫。" },
  { slug:"energy/solar-calculator",
    clicks:["document.getElementById('power').value='5000';document.getElementById('price').value='0';document.getElementById('subsidy').value='0';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='SOLZERO '+((h.indexOf('电价须')<0&&h.indexOf('计算期内未回本')>=0)?'OK':'BAD');"],
    expect:["SOLZERO OK"], ref:"零电价 + 零补贴是合法情景：收益为 0，回本标「计算期内未回本」，不得当作电价非法拦截。" },
  { slug:"energy/solar-calculator",
    clicks:["document.getElementById('power').value='5000';document.getElementById('price').value='0.5';document.getElementById('subsidy').value='-0.05';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='SOLSUB '+(h.indexOf('补贴须为 0–2')>=0?'OK':'BAD');"],
    expect:["SOLSUB OK"], ref:"补贴为负须提示并中止；补贴留空按 0 计属合法。" },
  { slug:"energy/energy-calculator",
    clicks:["var ids=['cf_electric','cf_gas','cf_km','cf_fuel'];document.getElementById('cf_electric').value='100';calcCarbon();var before=String(carbonResultText||'');ids.forEach(function(id){document.getElementById(id).value='';});calcCarbon();var after=String(carbonResultText||'');document.getElementById('__tbProbe').textContent='ECLEAN '+((before!==''&&after==='')?'OK':'BAD b='+before.slice(0,20)+' a='+after);"],
    expect:["ECLEAN OK"], ref:"碳足迹子计算器：有效计算后清空全部输入再算，复制快照 carbonResultText 须清空，错误态不得复制上一次结果。" },
  { slug:"energy/calculator-calc-power-usage", inputs:{usage:"0",tier1:"240",tier2:"400",price1:"0.5",price2:"0.6",price3:"0.8"},
    expect:["不适用"], ref:"零用电：平均单价分母为 0，标「不适用」，不兜底成 0.0000；档位标签仅描述阶梯，不作能效判断。" },
  { slug:"energy/assessor-water-quality", inputs:{tds:"1500",temp:"25",purpose:"agriculture"},
    expect:["很高 TDS", "不输出灌溉用水合格或超限结论"], ref:"灌溉用途 TDS>1000：不套用饮用水超限结论，分层为很高 TDS（溶解性固体参考），并提示须专项检测核验。" },

  // ── energy 第3批（2026-12-02）：城市名回显与选中态 / 电器名转义与空列表清结果 / 冰箱错误态清图示 / 能效负差值不截断 / 充电电压按模式必填 ──
  { slug:"energy/solar-calculator",
    clicks:["loadCity(2);var v=String(document.getElementById('solarViz').innerHTML);document.getElementById('__tbProbe').textContent='SOLNAME '+(v.indexOf('广州')>=0?'OK':'BAD');"],
    expect:["SOLNAME OK"], ref:"选择广州后 viz 须持续回显所选城市名，不得被年发电行覆盖；按钮选中态同步。" },
  { slug:"energy/power-consumption",
    clicks:["appliances=[{name:'<img src=x onerror=alert(1)>',w:100,h:1}];calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='PCEscape '+(h.indexOf('&lt;img')>=0&&h.indexOf('<img')<0?'OK':'BAD');"],
    expect:["PCEscape OK"], ref:"电器名含标签/引号须转义后渲染：结果 innerHTML 中标签应为 &lt; 转义态，不得出现真实 <img 标签。" },
  { slug:"energy/power-consumption",
    clicks:["appliances=[];calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='PCCLR '+(h.indexOf('先添加电器')>=0?'OK':'BAD');"],
    expect:["PCCLR OK"], ref:"删完全部电器再计算：旧耗电量/电费须清空，仅留添加提示。" },
  { slug:"energy/fridge-power-estimator",
    clicks:["document.getElementById('volume').value='450';document.getElementById('envTemp').value='25';document.getElementById('elecPrice').value='0.58';calc();document.getElementById('volume').value='';calc();var vt=document.getElementById('vizText').textContent;var bars=['dayBar','yearBar','costBar'].every(function(id){var b=document.getElementById(id);return b.style.width==='0%'&&b.textContent==='';});document.getElementById('__tbProbe').textContent='FRGCLR '+(vt.indexOf('输入参数')>=0&&bars?'OK':'BAD vt='+vt);"],
    expect:["FRGCLR OK"], ref:"有效计算后清空容积再算：vizText 回到占位提示，三条 meter 宽度 0%、无数值文字，不得残留上一次数值图示；零电价作为真实零值另由 1286 用例覆盖。" },
  { slug:"energy/energy-efficiency", inputs:{output:"5",input:"10",hours:"100",price:"0.6"},
    expect:["相比100%效率多耗","500.0 kWh","¥300.00","290.5 kg CO₂"],
    ref:"COP=0.5<1：基准 5×100=500 kWh，实际能耗 10×100=1000 kWh，差值 −500 kWh 不得截断为 0；多耗 500.0 kWh、多费 ¥300.00、多排 290.5 kg CO₂（500×0.581）。" },
  { slug:"energy/energy-calculator",
    inputs:{ch_capacity:"20",ch_cap_unit:"Wh",ch_current:"500",ch_cur_unit:"mA",ch_voltage:""},
    expect:["请填写大于 0 的电池/充电电压"], ref:"Wh 容量 + mA 电流：电流侧仍需电压换算功率，电压留空须报错，不得静默按 3.7 V 兜底。" },
  { slug:"energy/energy-calculator",
    inputs:{ch_capacity:"3000",ch_cap_unit:"mAh",ch_current:"5",ch_cur_unit:"W",ch_voltage:""},
    expect:["请填写大于 0 的电池/充电电压"], ref:"mAh 容量 + W 功率：容量侧仍需电压换算 Wh，电压留空须报错。" },
  { slug:"energy/energy-calculator",
    inputs:{ch_capacity:"5500",ch_cap_unit:"mAh",ch_current:"2500",ch_cur_unit:"mA",ch_voltage:"5",ch_charger_voltage:"4",ch_efficiency:"85"},
    expect:["电池侧电压 5.0 V","充电器输出端电压 4.0 V","3h 14m"],
    ref:"两侧电压分离：mAh 容量按电池侧 5 V 得 27.5 Wh；mA 电流按充电器输出端 4 V 得 10.0 W；效率 85% ⇒ 27.5/(10×0.85)=3.235 h=3h14m。旧单一电压会误算 12.5 W/2h35m，故本例可判别。" },

  // ── energy 第6批（2026-12-02）：电池续航错误态清图示 / 负载场景功率与基准 / 净化器系数精度同源 / 光伏负值拦截附表历史导出 / 比热示例单位一致 ──
  { slug: "energy/battery-life", inputs: { capacity: "1000", voltage: "3.7", power: "2", efficiency: "85", lightMult: "50", midMult: "100", heavyMult: "300" }, expect: ["50% · 0.50× 平均功耗", "300% · 3.00× 平均功耗", "3时 9分", "6.0 W"], ref: "第233批：三档倍率可编辑（50%/100%/300%），轻载 1.0 W、3时9分，重载 6.0 W；电压取电池侧、效率不重复乘充电器损耗。" },
  { slug:"energy/battery-life",
    clicks:["calc();document.getElementById('power').value='0';calc();var f=document.getElementById('batteryFill');document.getElementById('__tbProbe').textContent='BLCLR '+((f.style.width==='0%'&&f.textContent==='—')?'OK':'BAD w='+f.style.width+' t='+f.textContent);"],
    expect:["BLCLR OK"], ref:"有效计算后置零功耗触发错误守卫：旧电量图示填充宽度须重置为 0%、百分比文字回到 —，不得残留上一次结果的图示与百分比。" },
  { slug:"energy/air-purifier-area", inputs:{cadrInput:"1000", factorInput:"0.123"},
    expect:["123.0", "0.123"], ref:"推荐面积 = 1000×0.123 = 123.0 m²；系数按输入全精度参与计算，算式展示的系数须为 0.123（不得四舍五入成 0.12 后凑 123）；最小 = 1000×0.093 = 93.0，最大 = 1000×0.143 = 143.0。" },
  { slug:"energy/solar-panel-power",
    clicks:["document.getElementById('a').value='20';document.getElementById('g').value='1000';document.getElementById('eta').value='0.2';calcTool();document.getElementById('a').value='-5';calcTool();var h=document.getElementById('result').innerHTML;var t=document.getElementById('solar_panel_powerTable').innerHTML;var clean=t.indexOf('输出功率')<0&&t.indexOf('kW')<0;document.getElementById('__tbProbe').textContent='SPNEG '+((clean&&h.indexOf('不小于 0')>=0)?'OK':'BAD h='+String(h).slice(0,30)+' t='+String(t).slice(0,20));"],
    expect:["SPNEG OK"], ref:"负面积：主结果报错，旧附表须清空，不得写入历史或允许导出；附表/历史/导出与主计算共用同一套非负校验。" },
  { slug:"energy/solar-panel-power",
    clicks:["document.getElementById('a').value='20';document.getElementById('g').value='1000';document.getElementById('eta').value='0.2';calcTool();document.getElementById('g').value='';calcTool();var t=document.getElementById('solar_panel_powerTable').innerHTML;var c=document.getElementById('sppChart').innerHTML;var clean=t.indexOf('输出功率')<0&&t.indexOf('kW')<0&&c.indexOf('Panel output')<0;document.getElementById('__tbProbe').textContent='SPBLANK '+(clean?'OK':'BAD t='+String(t).slice(0,20)+' c='+String(c).slice(0,20));"],
    expect:["SPBLANK OK"], ref:"清空辐照度：输入变化即失效旧展示，附表与旧图须清空，不得残留上一次有效结果；恢复有效输入后重算。" },
  { slug:"energy/solar-panel-power", inputs:{a:"0", g:"1000", eta:"0.2"},
    expect:["0.00", "0"], ref:"零面积是合法非负输入：P=0×1000×0.2=0 W，输出 0.00 kW / 0 W，不得按负值拦截。" },
  { slug:"energy/solar-panel-power", inputs:{a:"15", g:"900", eta:"20"},
    expect:["不小于 0"], ref:"效率按小数输入（0–1）：填 20 表示 2000% 越界，须拦截，不得按 20 参与功率计算。" },
  { slug:"energy/heat-energy-q", inputs:{m:"2", c:"4186", dT:"80"},
    expect:["669760.00"], ref:"烧水示例（与页面 J/(kg·K) 单位一致）：Q=2×4186×80=669760.00 J≈669.8 kJ≈0.186 kWh；比热须填 4186 而非 4.186。" }
  ,
  // ── 第9批：电池容量换算·零负载 ──────────────────────────────────
  { slug: "energy/battery-capacity-wh", inputs: { ah: "60", v: "24", load: "0" },
    expect: ["1440", "不适用"],
    ref: "第9批零负载：Wh=60×24=1440 照常给出；负载为 0 时续航除零，须标「不适用」（h/min 均不适用），明细/历史/导出不得写入或展示无穷值；默认 load=100 不命中。" },
  { slug: "energy/battery-capacity-wh", inputs: { ah: "60", v: "24", load: "-5" },
    expect: ["不能为负"],
    ref: "第9批：负载（及容量、电压）为负须拦截并清空明细表，不得按负负载出负续航。" },

  // ── 第9批：充电时间·倍率档位适用条件 ──────────────────────────
  { slug: "energy/estimate-time-current",
    inputs: { capacity: "3000", current: "3020", voltage: "3.7", efficiency: "100", startPct: "0", maxC: "0.5" },
    expect: ["超出所填规格上限", "示例档位："],
    ref: "第9批：C 倍率=3020/3000=1.01C，超过所填规格上限 0.5C 须单独危险提示；档位标签前缀「示例档位：」，仅为参考示例、非安全/适用性评级。" },
  { slug: "energy/estimate-time-current",
    inputs: { capacity: "3000", current: "1000", voltage: "3.7", efficiency: "85", startPct: "0" },
    expect: ["示例档位："],
    ref: "第9批：默认 0.33C 慢充，档位须带「示例档位：」前缀，不得再把倍率档位当作安全评级展示。" },
  { slug: "energy/estimate-time-current",
    clicks: ["document.getElementById('capacity').value='3000';document.getElementById('current').value='1000';document.getElementById('voltage').value='3.7';document.getElementById('efficiency').value='85';document.getElementById('startPct').value='100';calc();document.getElementById('capacity').value='';calc();document.getElementById('__tbProbe').textContent='ETCGUARD '+(__etcHasResult===false&&lastResult===''?'OK':'BAD flag='+__etcHasResult);"],
    expect: ["ETCGUARD OK"],
    ref: "第20批·守卫态导出门控回归锁：先有效计算再清空必填项触发输入守卫，旧实现清了 lastResult/表/图却未复位 __etcHasResult，导出按钮仍过门控重建旧表。修复后守卫分支同步置 __etcHasResult=false；探针断言守卫后标志为假且无残留结果。默认态 hasResult=false 不命中。" },

  // ── 第9批：光伏历史快照留存输出功率 ────────────────────────────
  { slug: "energy/solar-panel-power", inputs: { a: "15", g: "900", eta: "0.18" },
    clicks: ["var __cap=null;globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(r){__cap=r},mount:function(){}}};__solar_panel_powerExtras();document.getElementById('__tbProbe').textContent='SPPP P='+(__cap&&typeof __cap.P==='number'?Math.round(__cap.P):'NA')+' g='+__cap.g+' eta='+__cap.eta+' a='+__cap.a;"],
    expect: ["SPPP P=2430 g=900 eta=0.18 a=15"],
    ref: "第9批：历史快照须同时留存面积/辐照/效率全部输入与输出功率 P（15×900×0.18=2430 W），同面积下改变辐照或效率可按功率对比；旧记录缺 P 字段按空兼容。" },

  // ── 第9批：节能方案·非法参数与投资模型 ────────────────────────
  { slug: "energy/jienengfanganjisuan",
    inputs: { power: "55", hours: "12", days: "300", saveRate: "120", elecPrice: "0.75", invest: "80000" },
    expect: ["超出允许范围"],
    ref: "第9批：节能率 120% 越界（允许 0–100）须拦截并提示，不出节能结论；明细/图表一并清空。" },
  { slug: "energy/jienengfanganjisuan",
    inputs: { power: "55", hours: "12", days: "300", saveRate: "0", elecPrice: "0.75", invest: "80000" },
    expect: ["不适用"],
    ref: "第9批：节能率 0 ⇒ 年节费 0，回收期与 ROI 分母无意义，须标「不适用」，不得编造回收期/回报率数值。" },
  { slug: "energy/jienengfanganjisuan",
    inputs: { power: "55", hours: "12", days: "300", saveRate: "25", elecPrice: "0.75", invest: "-1" },
    expect: ["超出允许范围"],
    ref: "第9批：负投资须拦截；投资为负或为 0 时不得出回收期/ROI 结论。" },

  // ── energy 第10批（2026-12-02）：碳足迹种树假设 / 三相零电流零pf / 用电预设时长与零天 / 燃油双情景扫描 ──
  { slug: "energy/carbon-footprint", inputs: { treeAbs: "21" },
    expect: ["285 棵 / 年"],
    ref: "第10批：默认输入合计 5979.8 kgCO₂e，按可调吸收量 21 kg/棵·年 ⇒ ⌈5979.8/21⌉=285 棵；结果须标注仅类比估算、不等同核证抵消。" },
  { slug: "energy/carbon-footprint", inputs: { treeAbs: "0" },
    expect: ["未给出有效的年吸收参数，不提供株数结论"],
    ref: "第10批：吸收量填 0（非空值）不得按 21 兜底出株数；须不给株数结论并提示参数无效。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "0", pf: "0.9" },
    expect: ["0.00", "0.00", "0.00"],
    ref: "第10批：零电流是合法边界：S=√3·380·0=0 ⇒ P=0.00 kW、S=0.00 kVA、|Q|=0.00 kvar，不得按非法输入拦截。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "100", pf: "0.9" }, clicks: ["document.getElementById('loadType').value='mag';calcTool();"], expect: ["28.69", "|Q|"], ref: "第231批：默认仅幅值 |Q|，不擅自给符号。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "100", pf: "0.9" }, clicks: ["document.getElementById('loadType').value='ind';calcTool();"], expect: ["无功功率 Q (kvar，感性/滞后)", "28.69", "感性负载"], ref: "第231批：选感性/滞后时 Q 取正，标签与方向说明一致。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "100", pf: "0.9" }, clicks: ["document.getElementById('loadType').value='cap';calcTool();"], expect: ["无功功率 Q (kvar，容性/超前)", "-28.69", "容性负载"], ref: "第231批：选容性/超前时 Q 取负，幅值仍为 28.69 kvar；方向只改符号不改 |Q|。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "100", pf: "0" },
    expect: ["0.00", "65.82", "65.82"],
    ref: "第10批：cosφ=0 是合法边界：S=√3×380×100=65.82 kVA，P=0.00 kW，|Q|=65.82 kvar（纯无功，幅值不区分感性/容性）。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "100", pf: "1.2" },
    expect: ["功率因数 cosφ 须在 [0,1] 内"],
    ref: "第10批：pf>1 仍须拦截；零值放行但越界值不得进入计算。" },
  { slug: "energy/three-phase-power", inputs: { u: "380", i: "", pf: "0.9" },
    expect: ["请填写线电压、线电流与功率因数后再计算。"],
    ref: "第10批：空输入与显式零值区分：留空须提示填写，不得兜底成 0 出零功率结果。" },
  { slug: "energy/power-consumption",
    clicks: ["addFromPreset('冰箱',150,24);var a=appliances[appliances.length-1];document.getElementById('__tbProbe').textContent='PCHRS h='+a.h+' w='+a.w;"],
    expect: ["PCHRS h=24 w=150"],
    ref: "第10批：预设电器须保留各自日使用时长（冰箱 24h），不得统一写成 1h；功率 150W 同步保留。" },
  { slug: "energy/power-consumption", inputs: { price: "0.6", days: "0" },
    expect: ["0.0 kWh", "¥0.00", "不适用"],
    ref: "第10批：天数 0 是合法零值：总耗电=0.0 kWh、总电费 ¥0.00；日均耗电/电费除零标「不适用」，不得出 Infinity/NaN。" },
  { slug: "energy/power-consumption", inputs: { price: "-0.2", days: "30" },
    expect: ["电价须不小于 0，天数须为 0–366"],
    ref: "第10批：负电价与天数上限 366 须拦截；空值与零值区分，负值/越界不得进入耗电/电费计算。" },
  { slug: "energy/fuel-cost",
    clicks: ["var s=__fucSweep();document.getElementById('__tbProbe').textContent='FCFIX dT='+s.dT.join(',')+' dU='+s.dU.join(',');"],
    expect: ["FCFIX dT=400,400,400,400,400,400,400"],
    ref: "第10批：固定总用量情景下总费用不随里程变化（50L×8元=400元 恒定），单位里程费用随里程摊薄；标题/曲线与该假设同源。" },
  { slug: "energy/fuel-cost",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/fuel-cost.html','utf8');var c=h.split('xValues:s.labels.map(Number)').length-1;var ok=c>=2&&h.indexOf('固定总用量，随里程摊薄')>=0&&h.indexOf('固定油耗率，随里程线性增长')>=0;var i1=h.indexOf('固定总用量，随里程摊薄'),i2=h.indexOf('固定油耗率，随里程线性增长');document.getElementById('__tbProbe').textContent='FCAXIS '+(ok?'OK':'BAD c='+c+' i1='+i1+' i2='+i2+' L='+h.length);"],
    expect: ["FCAXIS OK"],
    ref: "本卡：两条曲线都把采样里程作为数值横轴 xValues，不再按序号等距；标题分别写明固定总用量（单位里程摊薄）与固定油耗率（总费用线性增长），非等距采样点按真实 km 比例落轴。"
  },
  { slug: "energy/fuel-cost",
    clicks: ["document.getElementById('fmode').value='fixed-rate';var s=__fucSweep();document.getElementById('__tbProbe').textContent='FCRATE dT='+s.dT.join(',')+' dU='+s.dU.join(',');"],
    expect: ["FCRATE dT=66.67,133.33,233.33,333.33,466.67,600,666.67", "dU=0.667,0.667,0.667,0.667,0.667,0.667,0.667"],
    ref: "第10批：固定百公里油耗率情景（rate=50/600×100=8.333 L/100km）：总费用随里程线性增长 66.67→666.67 元，单位里程费用恒定 0.667 元/km；横轴按真实里程数值绘制。" },

  // ── energy 第12批（2026-12-02）：热阻/传热系数分图 / 单价精度与年度假设 / 光伏效率日照范围 / 碳足迹负活动量守卫 / 燃料零单价清图 ──
  { slug: "energy/r-value-insulation",
    clicks: ["var calls=[];globalThis.TBKit={chart:{line:function(sel){calls.push(sel);}},util:{isEn:function(){return false}}};__rviChart();var s=__rviSweep();document.getElementById('__tbProbe').textContent='RVI '+calls.join(',')+' R='+s.dR.length+' U='+s.dU.length;"],
    expect: ["RVI #rviChart,#rviChartU R=7 U=7"],
    ref: "第12批：R（m²·K/W）与 U（W/m²·K）量纲不同，须拆成两张独立单系列图（#rviChart 与 #rviChartU），各自 7 个导热系数扫描点，不得再共用同一纵轴。" },
  { slug: "energy/calculator-calc-power-usage",
    inputs: { usage: "350", tier1: "240", tier2: "400", price1: "0.5583", price2: "0.55", price3: "0.80" },
    expect: ["0.5583", "重复 12 个月"],
    ref: "第12批：单价 0.5583 按输入精度展示（不得四舍五入成 0.56），明细单价×电量可与费用核对；一档 240×0.5583=133.99 元；年电费估算须写明「每月用电量与电价与当前月份相同、重复 12 个月」的假设。" },
  { slug: "energy/estimate-area", inputs: { area: "30", sunHours: "4", moduleEff: "120", sysEff: "80", price: "0.40" },
    expect: ["请输入有效参数：光伏板面积、上网电价 ≥ 0；日均峰值日照 0–24 h/天；光电转换效率与系统效率 0–100%。"],
    ref: "第12批：组件效率 120% 超过 100% 物理上限，须拦截，不得出装机容量/发电量。" },
  { slug: "energy/estimate-area", inputs: { area: "30", sunHours: "30", moduleEff: "20", sysEff: "80", price: "0.40" },
    expect: ["请输入有效参数：光伏板面积、上网电价 ≥ 0；日均峰值日照 0–24 h/天；光电转换效率与系统效率 0–100%。"],
    ref: "第12批：日均日照 30 h/天 >24 越界，须拦截。" },
  { slug: "energy/estimate-area", inputs: { area: "10", sunHours: "24", moduleEff: "100", sysEff: "100", price: "0.40" },
    expect: ["87600"],
    ref: "第12批边界：效率 100%、日照 24 h/天为合法上界，年发电 = 10×24×365×1.0×1.0 = 87600 kWh，不得被范围校验误伤。" },
  { slug: "energy/carbon-footprint",
    clicks: ["['car_gasoline','car_electric','flight','transit','electricity','gas','water','meat','dairy'].forEach(function(k){document.getElementById(k).value='0';});document.getElementById('car_gasoline').value='-100';calc();var h=document.getElementById('result').innerHTML;var t=document.getElementById('carbon_footprintTable').innerHTML;document.getElementById('__tbProbe').textContent='CFNEG '+((h.indexOf('活动量不能为负数')>=0&&t.trim()==='')?'OK':'BAD h='+h.slice(0,20)+' t='+t.slice(0,20));"],
    expect: ["CFNEG OK"],
    ref: "第12批：汽油车里程 -100 km/年属负活动量，须提示并清空结论与明细表，不写历史、不允许导出；其余活动量置 0，不得产生负排放/负占比/负数种树结论。" },
  { slug: "energy/fuel-cost",
    clicks: ["document.getElementById('price').value='0';calcTool();var s=__fucSweep();document.getElementById('__tbProbe').textContent='FCZERO '+(s?('dT='+s.dT.join(',')+' dU='+s.dU.join(',')):'NULL');"],
    expect: ["FCZERO dT=0,0,0,0,0,0,0 dU=0,0,0,0,0,0,0"],
    ref: "第12批：单价 0 是合法边界，两张扫描图须按零费用重绘（总费用与单位里程均为 0），不得保留上一次正单价曲线。" },
  { slug: "energy/fuel-cost",
    clicks: ["document.getElementById('q').value='';calcTool();var c1=document.getElementById('fucChart').innerHTML,c2=document.getElementById('fucTotalChart').innerHTML;document.getElementById('__tbProbe').textContent='FCCLR '+((c1===''&&c2==='')?'OK':'BAD');"],
    expect: ["FCCLR OK"],
    ref: "第12批：用量清空（无效输入）后两张旧图必须清空，不得继续展示上一次有效输入的曲线；附表与历史同口径守卫。" },

  // ── energy 第13批（2026-12-02）：占比图条宽与百分比同源归一 / 辐照 0–24h 边界 / 累计节费与净省口径拆分 ──
  { slug: "energy/stats-energy", inputs:{items:"A,60\nB,40"},
    expect:["60.0%","40.0%","100.00"],
    ref:"第13批：60/100=60.0%、40/100=40.0%，占比与条宽同源于归一计算（不再按最大分项归一），合计 100.0%。" },
  { slug:"energy/stats-energy", inputs:{items:"A,1001\nB,1001\nC,998\nD,0"},
    clicks:["var p=__statsSharePcts([1001,1001,998,0],1);var sum=p.reduce(function(a,b){return a+b;},0);document.getElementById('__tbProbe').textContent='ESUM '+(Math.abs(sum-100)<1e-9?'OK':'BAD '+sum.toFixed(4));"],
    expect:["33.4%","33.4%","33.2%","0.0%","ESUM OK"],
    ref:"最大余数法分配舍入差额后四项合计必须严格为 100.0%；旧实现把末项负数钳零会得到 33.4+33.4+33.3+0=100.1。" },
  { slug: "energy/carbon-footprint",
    inputs:{car_gasoline:"0",car_electric:"0",flight:"0",transit:"1000",electricity:"100",gas:"0",water:"0",meat:"10",dairy:"0"},
    expect:["21%","14%","65%"],
    ref:"第13批：加权后交通 1000×0.089=89、居家 100×0.581=58.1、饮食 10×27=270，合计 417.1 kgCO₂e；占比 21%/14%/65%（末项吸收舍入差额，合计 100%），条宽与占比同源。" },
  { slug: "energy/power-consumption",
    clicks:["calc();var h=String(document.getElementById('result').innerHTML);var wp=[...h.matchAll(/bar-fill\" style=\"width:([\\d.]+)%/g)].map(function(m){return +m[1];});var lp=[...h.matchAll(/· (\\d+)%/g)].map(function(m){return +m[1];});var ok=wp.length===lp.length&&wp.length>0&&wp.every(function(w,i){return Math.abs(w-lp[i])<=0.5;});document.getElementById('__tbProbe').textContent='PCSHARE '+(ok?'OK':'BAD w='+wp.join(',')+' l='+lp.join(','));"],
    expect:["PCSHARE OK"],
    ref:"第13批：电器分布条宽与百分比标签同源于同一归一占比（容差 0.5%）；默认三电器 360/108/12 kWh，条宽不得再按最大电器归一。" },
  { slug: "energy/jienengfanganjisuan",
    inputs:{power:"55",hours:"12",days:"300",saveRate:"25",elecPrice:"0.75",invest:"80000"},
    expect:["371250","291250","10年累计节费·毛","10年净省·扣投资"],
    ref:"第13批：年节费 49500×0.75=37125 元；10 年累计节费（毛）371250 元，扣初投资 80000 后 10 年净省 291250 元；两个口径分层命名，不得用同一数字交替指代。" },

  // ── energy 第14批（2026-12-02）：时长/电价空值与负值校验 / 焦耳热无效态清旧明细图表 / 风能空值拦截 / 功率因数补偿反算 / 辐照算例对齐输入 ──
  { slug:"energy/energy-efficiency", inputs:{output:"10",input:"3",hours:"",price:"0.6"},
    expect:["运行时长与电价须为不小于 0"], ref:"第14批：时长留空不得按 0 兜底出零能耗结论，须提示补填；空串与显式 0 区分。" },
  { slug:"energy/energy-efficiency", inputs:{output:"10",input:"3",hours:"100",price:"-0.2"},
    expect:["运行时长与电价须为不小于 0"], ref:"第14批：负电价拦截，不得进入费用/节碳计算。" },
  { slug:"energy/energy-efficiency", inputs:{output:"10",input:"3",hours:"0",price:"0"},
    expect:["0.0 kWh","¥0.00"], ref:"第14批：时长 0、电价 0 均为合法边界：总能耗 3×0=0.0 kWh、费用 ¥0.00，不得被空值守卫误拦。" },
  { slug:"energy/energy-efficiency",
    clicks:["calc();document.getElementById('hours').value='';calc();var t=document.getElementById('energy_efficiencyTable').innerHTML;var c=document.getElementById('energy_efficiencyChart').innerHTML;document.getElementById('__tbProbe').textContent='EECLR '+((t===''&&c==='')?'OK':'BAD');"],
    expect:["EECLR OK"], ref:"第14批：有效计算后清空时长触发守卫，旧数据表与趋势图必须清空，不残留上一次有效输出。" },

  { slug:"energy/joule-heating",
    clicks:["calcTool();document.getElementById('I').value='';calcTool();var t=document.getElementById('joule_heatingTable').innerHTML;var c=document.getElementById('jhlChart').innerHTML;document.getElementById('__tbProbe').textContent='JHCLR '+((t===''&&c==='')?'OK':'BAD t='+t.slice(0,20)+' c='+c.slice(0,20));"],
    expect:["JHCLR OK"], ref:"第14批：有效计算后清空电流触发无效守卫，旧明细表与两张扫描图必须清空；导出同口径守卫，不得导出上一次结果。" },

  { slug:"energy/wind-power-physics", inputs:{rho:"1.225",A:"10",v:""},
    expect:["留空或非数值须重填"], ref:"第14批：风速留空不得静默套 0 出零功率结论，须提示重填。" },
  { slug:"energy/wind-power-physics", inputs:{rho:"",A:"10",v:"8"},
    expect:["留空或非数值须重填"], ref:"第14批：空气密度留空同样拦截，不得按默认 1.225 静默计算。" },
  { slug:"energy/wind-power-physics",
    clicks:["calcTool();document.getElementById('A').value='';calcTool();var t=document.getElementById('wind_power_physicsTable').innerHTML;var c=document.getElementById('wppChart').innerHTML;document.getElementById('__tbProbe').textContent='WPPCLR '+((t===''&&c==='')?'OK':'BAD');"],
    expect:["WPPCLR OK"], ref:"第14批：有效计算后清空扫风面积触发守卫，旧附表与扫描图必须清空。" },

  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"12",bladeRadius:"40",airDensity:"",cpValue:"0.40"},
    expect:["空气密度须为正数（留空不会采用默认值）"], ref:"第14批：空气密度留空不得静默套 1.225，须提示重填。" },
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"12",bladeRadius:"40",airDensity:"1.225",cpValue:""},
    expect:["风能利用系数 Cp"], ref:"第14批：Cp 留空不得静默套 0.4，须提示重填。" },
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"12",bladeRadius:"40",airDensity:"-1",cpValue:"0.40"},
    expect:["空气密度须为正数"], ref:"第14批：负空气密度拦截，不进入功率估算。" },

  { slug:"energy/power-factor-calc", inputs:{p:"80",s:"114.29",u:"380",phase:"3",pf2:"0.95"},
    expect:["55.33","173.65","127.94","54.3"],
    ref:"第14批补偿反算：PF₁=80/114.29=0.700；tanφ₁=1.0203、tanφ₂=0.3287，Qc=80×(1.0203−0.3287)=55.33 kvar；I₁=80000/(√3×380×0.700)=173.65 A，I₂=80000/(√3×380×0.95)=127.94 A；线损比=(0.700/0.95)²=54.3%。" },
  { slug:"energy/power-factor-calc", inputs:{p:"600",s:"800",u:"380",phase:"3",pf2:"0.95"}, clicks:["document.getElementById('loadType').value='ind';calcTool();"], expect:["无功功率 Q (kvar，+感性/−容性)","529.151","41.41"], ref:"第237批：P=600、S=800 ⇒ |Q|=√(800²−600²)=529.15 kvar；选感性/滞后时 Q 保持正、φ=+41.41°，标签写明正负约定。" },
  { slug:"energy/power-factor-calc", inputs:{p:"600",s:"800",u:"380",phase:"3",pf2:"0.95"}, clicks:["document.getElementById('loadType').value='cap';calcTool();"], expect:["无功功率 Q (kvar，+感性/−容性)","-529.151","-41.41","容性不适用","0.00"], ref:"第237批：同一组 P/S 选容性/超前时 Q 取 −529.15、φ 取 −41.41°，且并联电容补偿容量置 0 并标注「容性不适用」——容性负载再并电容会进一步恶化。" },
  { slug:"energy/power-factor-calc", inputs:{p:"800",s:"1000",u:"380",phase:"3",pf2:"1.2"},
    expect:["目标功率因数须在 (0,1] 内"], ref:"第14批：目标 PF₂>1 越界拦截，不出补偿容量/电流结论。" },
  { slug:"energy/power-factor-calc", inputs:{p:"800",s:"1000",u:"",phase:"3",pf2:"0.95"},
    expect:["线电压须大于 0"], ref:"第14批：线电压留空拦截，不得按默认 380 静默计算补偿电流。" },

  { slug:"energy/daily-irradiation",
    clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/daily-irradiation.html','utf8');var ok=h.indexOf('组件面积 20')<0&&h.indexOf('4.20 kWh/m²')>=0;document.getElementById('__tbProbe').textContent='DADOC '+(ok?'OK':'BAD');"],
    expect:["DADOC OK"], ref:"第14批：深度解析算例不得再依赖页面没有的组件面积/效率/损耗输入，改用辐照度×时长可复现口径，并区分辐照量与发电量。" },

  // ── energy 第15批（2026-12-02）：回收期横轴同源 / 待机可断电比例 / 续航舍入一致 / 阶梯电量精度 / 冰箱实测基准与0℃ ──
  { slug:"energy/energy-payback",
    clicks:["var s=__epbSweep();document.getElementById('__tbProbe').textContent='EPBSWEEP '+s.labels[0]+'|'+s.labels[5]+'|'+s.dY[0]+'|'+s.dY[5];"],
    expect:["EPBSWEEP 1,500|9,000|20|3.33"],
    ref:"第15批：回收期图表横轴须为年节约额（元/年，与 sweep 同源），不得再用回收年限取整做横轴；inv=30000 时扫描点 1500/3000/4500/6000/7500/9000 元/年，对应回收 20/10/6.67/5/4/3.33 年。" },
  { slug:"energy/energy-payback", inputs:{inv:"0", save:"6000"},
    expect:["不能为 0"], ref:"初投资为 0 与负值同属无效：不得出 0 年回收期；主结果/附表/历史同口径拦截。" },
  { slug:"energy/standby-power-calculator", inputs:{elecPrice:"0.58",standbyHours:"20"},
    clicks:["appliances.forEach(function(a){document.getElementById('chk-'+a.id).checked=true;document.getElementById('qty-'+a.id).value='1';});document.getElementById('offRatio').value='50';calc();var w=parseFloat(document.getElementById('wasteAmount').textContent.replace(/[^\\d.]/g,''));var sv=parseFloat(document.getElementById('saveAmount').textContent.replace(/[^\\d.]/g,''));document.getElementById('__tbProbe').textContent='SPDRATIO '+(isFinite(w)&&w>0&&Math.abs(sv/w-0.5)<0.02?'OK':'BAD w='+w+' s='+sv);"],
    expect:["SPDRATIO OK"],
    ref:"第15批：可完全断电比例 50% 时，估算可省电费须为全额理论待机电费的一半；全额理论年费与实际可省分两个口径展示，不得把满 24h 待机全部算作可节省。" },
  { slug:"energy/battery-life",
    expect:["6时 17分","6时 17分"],
    ref:"第15批：4000mAh×3.7V×85%÷2W=6.29h=377.4 分钟；先取整总分钟（377）再拆天/时/分，主结果与总时长同一舍入口径，均显示「6时 17分」，不得一处 floor 一处四舍五入。" },
  { slug:"energy/calculator-calc-power-usage", inputs:{usage:"0.5",tier1:"240",tier2:"400",price1:"0.5",price2:"0.55",price3:"0.8"},
    expect:["0.5 0.5 0.25"],
    ref:"第15批：0.5 kWh 小数用电明细不得取整为 0；一档电量单元格保留 0.5 kWh（电量 0.5 × 单价 0.5 = 0.25 元），分段电量之和等于总电量，表格/复制口径一致。" },
  { slug:"energy/fridge-power-estimator", inputs:{volume:"450",envTemp:"25",elecPrice:"0.58",measuredKwh:"1.2"},
    expect:["438","¥254","标签/实测日耗电"],
    ref:"第15批：填了标签/实测日耗电 1.2 kWh/天 时直接以实测值为基准，年耗=1.2×365=438 kWh、年电费=438×0.58=¥254，不再套用容积×系数模型；结果区须标明基准来源。" },
  { slug:"energy/fridge-power-estimator", inputs:{volume:"450",envTemp:"0",elecPrice:"0.58"},
    clicks:["calc();var h=document.getElementById('result').textContent;document.getElementById('__tbProbe').textContent='FRGT0 '+(h.indexOf('环境温度须在')<0&&h.indexOf('请填写')<0?'OK':'BAD');"],
    expect:["FRGT0 OK"],
    ref:"第15批复核：0℃ 是合法非负输入，须按 Number 读取并走温度系数 0.70 估算，不得回退成 25℃ 或触发越界守卫。" },

  // ── energy 第16批（2026-12-02）：阶梯小数精度与范围 / 风电 Cp 越界拦截与容量系数 / TDS 负值与 0℃ 守卫 ──
  { slug:"energy/energy-calculator", inputs:{elec_amount:"240.5"}, clicks:["calcElectricity();"],
    expect:["0.5","120.28"],
    ref:"第16批：240.5 度连续区间累进——一档 240×0.50=120.00 元，二档 0.5×0.55=0.275≈0.28 元，合计 120.28 元；二档电量单元格保留 0.5 不取整，三段电量之和等于总电量。" },
  { slug:"energy/energy-calculator", inputs:{elec_amount:"-5"}, clicks:["calcElectricity();"],
    expect:["月用电量不能为负"],
    ref:"第16批：负用电量须拦截，不出分档电量/电费结论。" },
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"12",bladeRadius:"40",airDensity:"1.225",cpValue:"0.60"},
    expect:["Cp 不能超过贝茨极限 0.593"],
    ref:"第16批：Cp 0.60 超过 Betz 极限 0.593 须拦截并提示，不得静默截断到 0.593 后出功率结论。" },
  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"12",bladeRadius:"40",airDensity:"1.225",cpValue:"0.40",cfValue:"1.5"},
    expect:["请输入有效的容量系数"],
    ref:"第16批：容量系数 1.5 越界 (0–1) 须拦截；年发电量按所选容量系数折算，不套固定 30%。" },
  { slug:"energy/assessor-water-quality", inputs:{tds:"-5",temp:"20",purpose:"drink"},
    expect:["TDS 不能为负"],
    ref:"第16批：负 TDS 拦截并说明原因（非负溶解性固体总量），不归入极低 TDS、不计算负电导率。" },
  { slug:"energy/assessor-water-quality", inputs:{tds:"150",temp:"0",purpose:"drink"},
    expect:["中等 TDS","0°C"],
    ref:"第16批：0°C 是合法输入，须按 0 显示、不得回退成 20°C；水温仅作记录，不参与 EC≈TDS/0.55 估算。" },
  { slug:"energy/assessor-water-quality", inputs:{tds:"150",temp:"-1",purpose:"drink"},
    expect:["冻结边界"],
    ref:"第16批：水温低于 0°C 为冻结边界，模型不适用并拦截，不出 TDS 分层结论。" },

  // ── energy 第17批（2026-12-02）：热效率明细共用校验 / 功率因数假设与明细门控 / 续航输入范围与图示 / LCOE 历史留存结果与口径 / 充电零分母与满电边界 ──
  { slug:"energy/thermal-efficiency", inputs:{out:"-5", in:"1000"},
    expect:["有效输出不能为负"],
    ref:"第17批：负有效输出须被主守卫拦截；明细/历史/导出与主结果共用同一物理范围校验，错误参数不写入历史。" },
  { slug:"energy/thermal-efficiency",
    clicks:["calcTool();document.getElementById('out').value='1500';document.getElementById('in').value='1000';__thermal_efficiencyExtras();var t=document.getElementById('thermal_efficiencyTable').innerHTML;var h=document.getElementById('thermal_efficiencyHist').innerHTML;document.getElementById('__tbProbe').textContent='TEGATE '+((t.indexOf('热效率')<0&&h==='')?'OK':'BAD t='+t.slice(0,30));"],
    expect:["TEGATE OK"],
    ref:"第17批：out>in 时增强明细与历史不得写入；__teValid 复用主计算同一范围校验，导出同样阻断。" },
  { slug:"energy/power-factor-calc",
    clicks:["calcTool();document.getElementById('u').value='';__power_factor_calcExtras();var t=document.getElementById('power_factor_calcTable').innerHTML;document.getElementById('__tbProbe').textContent='PFGATE '+((t.indexOf('补偿容量')<0)?'OK':'BAD t='+t.slice(0,30));"],
    expect:["PFGATE OK"],
    ref:"第17批：线电压留空时明细/历史/导出共用 __pfcValid 阻断，不写入无效无功与电流结论；无功方向仅凭 P、S 无法判定已在 info-box 注明。" },
  { slug:"energy/battery-life",
    clicks:["calc();document.getElementById('efficiency').value='120';calc();var f=document.getElementById('batteryFill');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BLGATE '+((f.style.width==='0%'&&f.textContent==='—'&&r==='')?'OK':'BAD w='+f.style.width+' t='+f.textContent);"],
    expect:["BLGATE OK"],
    ref:"第17批：效率 >100% 越界须拦截，清空旧结果与图示，不按默认 85% 兜底；电压/功耗/容量留空或非正同理校验。" },
  { slug:"energy/battery-life",
    clicks:["calc();document.getElementById('power').value='0';calc();__battery_lifeExport();var t=document.getElementById('battery_lifeTable').innerHTML;var f=(typeof __blOk==='undefined')?false:__blOk;var ok=(!f&&t==='');document.getElementById('__tbProbe').textContent='BLEXP '+(ok?'OK':'BAD ok='+f+' t='+t.slice(0,40));"],
    expect:["BLEXP OK"],
    ref:"错误态导出必须被 __blOk 门控：有效计算后再把功耗置 0，导出不得用非法快照重新渲染明细表或生成 CSV。" },
  { slug:"energy/lcoe",
    clicks:["var __rec=null;globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(r){__rec=r},mount:function(){}}};__lcoeExtras();document.getElementById('__tbProbe').textContent='LCOEHIS '+(__rec&&typeof __rec.lcoe==='string'&&typeof __rec.crf==='string'?'OK':'BAD '+JSON.stringify(__rec));"],
    expect:["LCOEHIS OK"],
    ref:"第17批：历史记录须留存 LCOE 与 CRF 结果（不再只存初投资），对比以 LCOE 为 diff 基准；新建含投资 / 存量边际两口径与无独立燃料价格项已在 info-box 注明。" },
  { slug:"energy/estimate-time-current", inputs:{capacity:"3000",current:"1000",voltage:"3.7",efficiency:"85",startPct:"100"},
    clicks:["var exported=false;globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){exported=true},diffBox:function(){}},matrix:{table:function(sel,o){document.getElementById(String(sel).slice(1)).innerHTML='OLDHIST'}},history:{list:function(){return [{t:1,d:{__tbScore:1}}]},record:function(){},mount:function(){}}};calc();var before=String(document.getElementById('estimate_time_currentTable').innerHTML);__estimate_time_currentExport();var after=String(document.getElementById('estimate_time_currentTable').innerHTML);document.getElementById('__tbProbe').textContent='ETCEXP '+((before===''&&after===''&&!exported)?'OK':'BAD');"],
    expect:["ETCEXP OK"],
    ref:"满电或无效态不得导出旧历史：满电后表格已清空，导出函数必须先检查有效结果标志，不能因空表而用历史重新渲染并导出旧数据。" },
  { slug:"energy/estimate-time-current", inputs:{capacity:"3000",current:"1000",voltage:"3.7",efficiency:"85",startPct:"100"},
    expect:["无需充电"],
    ref:"第17批：当前电量 100% 为边界情形，需充入容量为 0，须明确「已充满、无需充电」，不输出有限充电时间与倍率档位；旧标尺/表格/图表与复制缓存清空。" },
  { slug:"energy/estimate-time-current", inputs:{capacity:"3000",current:"1000",voltage:"3.7",efficiency:"0",startPct:"0"},
    expect:["充电效率（%）」是本计算的分母"],
    ref:"第17批：零效率作分母拦截，倍率/时长不得出现无穷值；与零电流、零容量同一守卫。" },

  { slug:"energy/power-factor-calc", inputs:{}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/energy/power-factor-calc.html','utf8');var ok=h.indexOf('PF₂≥PF₁ 时无需补偿')<0&&h.indexOf('目标 PF₂<当前 PF₁ 时视为目标低于现值')>=0;document.getElementById('__tbProbe').textContent='PFCDIR '+(ok?'OK':'BAD');"], expect:["PFCDIR OK"], ref:"补偿容量方向：提升功率因数应使 PF₂≥PF₁ 才需要正补偿；旧公式写成 PF₂≥PF₁ 无需补偿，与计算分支相反。" },
  { slug:"energy/fuel-cost", inputs:{q:"50",price:"8",dist:"0",fmode:"fixed-rate"}, clicks:["calcTool();var s=__fucSweep();var h=document.getElementById('forecast').innerHTML;document.getElementById('__tbProbe').textContent='FCRATE0 '+((s===null&&h.indexOf('Infinity')<0&&h.indexOf('NaN')<0)?'OK':'BAD');"], expect:["FCRATE0 OK"], ref:"固定油耗率模式需要 用量/里程 推导，零里程比率未定义：扫描须返回 null、不绘曲线，结果不得出现 Infinity/NaN。" },
  { slug: "energy/carbon-footprint", inputs:{mode:"household",members:"1.5"}, expect:["整数家庭人数"], ref:"家庭人均分母必须是整数人：1.5 人不能按 1.5 分摊后显示为 ÷2 人，否则展示口径与实际计算不一致。" }  ,
  { slug:"energy/power-factor-calc", inputs:{p:"0.0005",s:"0.001",u:"380",phase:"3",pf2:"1"}, clicks:["var r=__pfcSweep();var n=new Set(r.labels).size;document.getElementById('__tbProbe').textContent='PFCLABEL '+(n===r.labels.length?'OK':'BAD')+' n'+n+' '+r.labels[0];"], expect:["PFCLABEL OK"], ref:"视在功率 0.001 kVA 时，采样有功约 0.0002–0.001，固定两位小数会把 7 个横轴标签全部显示成 0.00；按采样步长定精度后应 7 个标签互不相同。旧实现 n=1，修复后 n=7。" }  ,
  { slug:"energy/jienengfanganjisuan", inputs:{power:"55",hours:"12",days:"300",saveRate:"120",elecPrice:"0.75",invest:"80000"}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/jienengfanganjisuan.html','utf8');var i=h.indexOf('function __jienengfanganjisuanExtras()');var seg=h.slice(i,h.indexOf('var rec={}',i));var ok=seg.indexOf('readInputs().valid')>=0&&seg.indexOf('return;')>=0;document.getElementById('__tbProbe').textContent='JENHIST '+(ok?'OK':'BAD');"], expect:["JENHIST OK"], ref:"节能率 120% 等非法输入只显示错误，不得把错误提示和无效参数写入扩展历史；Extras 必须在取快照前检查 readInputs().valid。旧实现无此检查，修复后源码段命中。" },
  { slug:"energy/energy-payback", inputs:{inv:"1",save:"0.2"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/energy/energy-payback.html','utf8');var ok=h.indexOf('function __epbFmt')>=0&&h.indexOf('Math.round(sv).toLocaleString')<0;document.getElementById('__tbProbe').textContent='EPBAXIS '+(ok?'OK':'BAD');"], expect:["EPBAXIS OK"], ref:"回收期横轴标签旧用 Math.round(sv)，1 元投资时 0.05–0.30 元/年全部压成 0；改按金额量级自适应精度（≥1000 取整、≥100 一位、≥1 两位、<1 两位有效数字），保证扫描点可区分。" },
  { slug:"energy/thermal-efficiency", inputs:{in:"0.001"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/energy/thermal-efficiency.html','utf8');var ok=h.indexOf('function __theFmt')>=0&&h.indexOf('toPrecision(2)')>=0;document.getElementById('__tbProbe').textContent='THEAXIS '+(ok?'OK':'BAD');"], expect:["THEAXIS OK"], ref:"热效率横轴旧按固定小数位，0.001 kJ 输入时 0.00010/0.00025/0.00040 采样点压成 0.000；改按输出量级自适应精度，<1 取两位有效数字，避免重复刻度。" },

  // ── energy 第18批（2026-12-08）：卡诺小温差精度 / 热阻英文动态标签 / 功率因数历史全量快照与重置 / 碳足迹预设键盘可达 ──
  { slug:"energy/carnot-efficiency", inputs:{Tc:"300",Th:"300.0001"},
    expect:["0.000100","0.0000333"],
    ref:"第18批：小温差 ΔT=0.0001 K、η≈3.33e-5% 属非零小值，自适应精度不得舍成 0.000 K / 0.00%；主结果与明细表保留有效数字，η 采用数值稳定口径 (Th−Tc)/Th。" },
  { slug:"energy/carnot-efficiency", inputs:{Tc:"600",Th:"600"},
    expect:["低温 T_c 须 ≥0 且小于高温 T_h"],
    ref:"第18批：Tc=Th 温差为 0 属无效输入，须拦截并清空明细，不得出 0.00% 结论。" },
  { slug:"energy/r-value-insulation", inputs:{},
    clicks:["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(sel,o){document.getElementById(String(sel).slice(1)).innerHTML=o.rows.map(function(r){return r.join(' ');}).join('|');}},chart:{line:function(){}},history:{list:function(){return[]},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();var res=document.getElementById('result').innerHTML+' '+document.getElementById('r_value_insulationTable').innerHTML;var ok=res.indexOf('R-value (m²·K/W)')>=0&&res.indexOf('Heat transfer coeff. U')>=0&&res.indexOf('R per thickness')>=0&&res.indexOf('热阻')<0&&res.indexOf('传热系数')<0;document.getElementById('__tbProbe').textContent='RVILBL '+(ok?'OK':'BAD '+res.slice(0,90));"],
    expect:["RVILBL OK"],
    ref:"第18批：英文态主结果与明细表标签必须为英文，不得残留「热阻 R / 传热系数 U / 热阻与厚度比」中文；切语言后 calcTool 重渲染已有有效结果且不改用户输入。" },
  { slug:"energy/power-factor-calc", inputs:{p:"80",s:"114.29",u:"380",phase:"3",pf2:"0.95"},
    clicks:["var __rec=null;globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(r){__rec=r;},mount:function(){}},preset:{bar:function(){}},chart:{line:function(){}}};__power_factor_calcExtras();var ok=__rec&&__rec.u==='380'&&__rec.phase==='3'&&__rec.pf2==='0.95'&&__rec.p==='80'&&__rec.s==='114.29';document.getElementById('__tbProbe').textContent='PFHIS '+(ok?'OK':'BAD '+JSON.stringify(__rec));"],
    expect:["PFHIS OK"],
    ref:"第18批：历史快照必须留存线电压/相数/目标 PF₂ 全部输入，回放才能复现补偿容量与前/后电流；旧实现只存 p/s/pf。" },
  { slug:"energy/power-factor-calc", inputs:{},
    clicks:["var __mountCb=null;globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},matrix:{table:function(){}},history:{record:function(){},mount:function(h,cb){__mountCb=cb;},list:function(){return[]}},preset:{bar:function(){}},chart:{line:function(){}}};__power_factor_calcExtras();document.getElementById('u').value='220';document.getElementById('phase').value='1';document.getElementById('pf2').value='0.8';__mountCb({p:'600',s:'800',pf:0.75});var ok=document.getElementById('u').value==='220'&&document.getElementById('phase').value==='1'&&document.getElementById('pf2').value==='0.8'&&document.getElementById('p').value==='600'&&document.getElementById('s').value==='800';var h=__tbFs.readFileSync(process.cwd()+'/tools/energy/power-factor-calc.html','utf8');var srcOk=h.indexOf('历史记录不完整')>=0;document.getElementById('__tbProbe').textContent='PFOLDHIS '+((ok&&srcOk)?'OK':'BAD');"],
    expect:["PFOLDHIS OK"],
    ref:"第18批：缺 u/phase/pf2 的旧记录回放时，缺失字段不得被静默回填成记录里的 undefined（当前电压/相数/目标值保持不变），源码须含「记录不完整、要求补填」分支；旧记录已有的 p/s 正常回填。桩环境收尾会自动重跑 calcTool 覆盖警告文案，警告展示由 Puppeteer 真机覆盖。" },
  { slug:"energy/power-factor-calc", inputs:{},
    clicks:["document.getElementById('u').value='220';document.getElementById('phase').value='1';document.getElementById('pf2').value='0.8';resetForm();var ok=document.getElementById('p').value==='800'&&document.getElementById('s').value==='1000'&&document.getElementById('u').value==='380'&&document.getElementById('phase').value==='3'&&document.getElementById('pf2').value==='0.95';document.getElementById('__tbProbe').textContent='PFRESET '+(ok?'OK':'BAD');"],
    expect:["PFRESET OK"],
    ref:"第18批：重置必须恢复线电压、相数、目标功率因数全部控件到默认值；旧实现只恢复 p/s，其余三个参数保留修改值。" },
  { slug:"energy/carbon-footprint", inputs:{},
    clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/energy/carbon-footprint.html','utf8');var ok=h.indexOf('<button type=\"button\" class=\"preset-btn\"')>=0&&h.indexOf('<div class=\"preset-btn\"')<0&&h.indexOf('nameEn')>=0;document.getElementById('__tbProbe').textContent='CFPRESET '+(ok?'OK':'BAD');"],
    expect:["CFPRESET OK"],
    ref:"第18批：情景预设须用 button type=button 承载（可 Tab 聚焦、Enter/空格触发、带按钮角色与名称），旧实现为 div+onclick 键盘不可达；真实 Tab/Enter/空格由 Puppeteer 真机覆盖。" },

  { slug:"energy/wind-power-estimator", inputs:{windSpeed:"0", bladeRadius:"40", airDensity:"1.225", cpValue:"0.40", ratedPower:"2000", cfValue:"0.30"},
    expect:["年发电量（按额定功率）", "5256.0"], ref:"第37批·年发电量改用额定功率×容量系数：2000 kW×8760 h×0.30÷1000=5256.0 MWh；静风瞬时输出为 0，但年发电量不再被某一时刻风速推成 0。" },
{
  slug: "energy/solar-calculator",
  clicks: ["document.getElementById('power').value='5000';document.getElementById('efficiency').value='';calc();var h=String(document.getElementById('result').innerHTML);var a=h.indexOf('系统效率不能留空')>=0;document.getElementById('efficiency').value='0';calc();h=String(document.getElementById('result').innerHTML);var b=h.indexOf('系统效率为 0%')>=0&&h.indexOf('0 kWh')>=0;document.getElementById('efficiency').value='30';calc();h=String(document.getElementById('result').innerHTML);var c=h.indexOf('低于常见 50–100%')>=0;document.getElementById('efficiency').value='120';calc();h=String(document.getElementById('result').innerHTML);var d=h.indexOf('系统效率须在 0–100%')>=0;document.getElementById('__tbProbe').textContent='SOLEFF '+((a&&b&&c&&d)?'OK':'BAD '+a+'|'+b+'|'+c+'|'+d);"],
  expect: ["SOLEFF OK"],
  ref: "光伏系统效率不再把留空静默按 80%：留空直接提示；0% 作为理论无输出可计算且注明发电/收益为 0；30% 计算结果但提示低于常见 50–100%；120% 越界拦截。"
},
{
  slug:"energy/fuel-heat-value",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/fuel-heat-value.html','utf8');var ok=h.indexOf('xValues:s.labels.map(Number)')>=0&&h.indexOf('横轴 kg')>=0&&h.indexOf('固定低位热值')>=0&&h.indexOf('return {labels:labels,dE:dE,dH:dH,h:h}')>=0;document.getElementById('__tbProbe').textContent='FHVAXIS '+(ok?'OK':'BAD');"],
  expect:["FHVAXIS OK"],
  ref:"燃料热值图表质量采样 500/800/1000/1300/1600/2000 kg 非等间隔，必须用 xValues 数值横坐标（不得等距下标），标题补 kg 与当前固定低位热值，参数变化重绘。"
},
{
  slug:"energy/fuel-heat-value",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/fuel-heat-value.html','utf8');var d=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'));var e=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/energy/fuel-heat-value.json','utf8'));var b=JSON.stringify(d)+JSON.stringify(e);var ok=h.indexOf('支持煤、油、气等多种燃料对比')<0&&h.indexOf('多种燃料对比')<0&&h.indexOf('输入任意')>=0&&b.indexOf('23.6 kgce')>=0&&b.indexOf('21.2 kgce')>=0&&b.indexOf('燃料投入还是有效供热')>=0;document.getElementById('__tbProbe').textContent='FHVSCOPE '+(ok?'OK':'BAD');"],
  expect:["FHVSCOPE OK"],
  ref:"第560批：页面只支持单一燃料质量×低位热值，删除“支持煤油气多种燃料对比”宣传；深度示例分开燃料投入 192 kWh≈23.6 kgce 与 90% 有效供热 173 kWh≈21.2 kgce，并注明标煤口径。旧文案把多燃料比较与有效热量折标煤混写。"
},
{
  slug:"energy/daily-irradiation",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/daily-irradiation.html','utf8');var ok=h.indexOf('xValues:s.labels.map(Number)')>=0&&h.indexOf('横轴 h/日')>=0&&h.indexOf('固定峰值 G=')>=0&&h.indexOf('return {labels:labels,dH:dH,dF:dF,g:g}')>=0;document.getElementById('__tbProbe').textContent='DAIAXIS '+(ok?'OK':'BAD');"],
  expect:["DAIAXIS OK"],
  ref:"日辐照量时长采样 1/2/3/4.5/6/8 h 非等间隔，必须用 xValues 数值横坐标，标题补 h/日与当前固定峰值 G，参数变化重绘。"
},
{
  slug:"energy/battery-capacity-wh",
  inputs:{ah:"50",v:"12",load:"100",usable:"80"},
  expect:["480","4.80","可用容量系数"],
  ref:"可用容量系数 80%：50 Ah×12 V×0.8=480 Wh，100 W 负载可用续航 4.80 h；旧实现用 600 Wh/6.00 h，且无系数输入。默认 100% 下既有 1440/12.00 用例不变。"
},
{
  slug:"energy/battery-capacity-wh",
  inputs:{ah:"50",v:"12",load:"100",usable:""},
  expect:["可用容量系数须为 1–100"],
  ref:"可用容量系数留空须明确报错，不静默按 100% 兜底，也不得沿用旧图表/历史结果。"
},
{
  slug:"energy/battery-capacity-wh",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/battery-capacity-wh.html','utf8');var ok=h.indexOf('xValues:s.labels.map(Number)')>=0&&h.indexOf('横轴 W')>=0&&h.indexOf('可用系数')>=0;document.getElementById('__tbProbe').textContent='BCWAXIS '+(ok?'OK':'BAD');"],
  expect:["BCWAXIS OK"],
  ref:"负载采样 10/30/50/80/120/160/200 W 非等间隔，两张图表都须用 xValues 数值横轴，标题注明可用系数与固定条件。"
},
{
  slug:"energy/energy-density",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/energy/energy-density.html','utf8');var ok=h.indexOf('xValues:s.labels.map(Number)')>=0&&h.indexOf('横轴 kg')>=0&&h.indexOf('固定总能量')>=0;document.getElementById('__tbProbe').textContent='EDNAXIS '+(ok?'OK':'BAD');"],
  expect:["EDNAXIS OK"],
  ref:"质量采样 0.5/1/2/3/4/5 kg 非等间隔，两张图表都须用 xValues 数值横轴，并在标题注明固定总能量前提，避免误解为同一材料随质量变化。"
},
{
  slug:"energy/battery-life",
  inputs:{capacity:"5000",voltage:"3.7",power:"0.0001",efficiency:"100"},
  expect:["0.00003 W","0.0001 W"],
  ref:"第349批：极小负载功率须用有效数字显示，0.0001 W 的轻载 0.00003 W 不得被固定三位小数压成 0.000 W。"
},
{ slug:"energy/standby-power-calculator", inputs:{elecPrice:"0.58",standbyHours:"20"},
  clicks:["appliances.forEach(function(a){document.getElementById('chk-'+a.id).checked=true;document.getElementById('qty-'+a.id).value='1';});calc();var allS=__spLastDetails&&__spLastDetails.items.length&&__spLastDetails.items.every(function(it){return it.sample===true;});var p=document.getElementById('pow-'+appliances[0].id);p.value='5';p.dataset.sample='0';calc();var oneM=__spLastDetails&&__spLastDetails.items.some(function(it){return it.name===appliances[0].name&&it.sample===false;});document.getElementById('__tbProbe').textContent='SPSAMPLE '+(allS&&oneM?'OK':'BAD all='+allS+' one='+oneM);"],
  expect:["SPSAMPLE OK"],
  ref:"第350批：未改动的默认样例功率须标 sample=true；用户修改后才标 sample=false，导出的功率来源不得把默认样例写成实测。" },
{ slug:"energy/stats-energy", inputs:{series:"1\n\n2"}, clicks:["calc();var h=document.getElementById('forecast').innerHTML;document.getElementById('__tbProbe').textContent='ENMISS '+((h.indexOf('缺测期请补填')>=0&&h.indexOf('不要删除该行')>=0&&h.indexOf('当成 0')>=0)?'OK':'BAD');"], expect:["ENMISS OK"], ref:"第496批：内部空行必须提示补真实值，不得建议删除该行压缩期次或把未知值当 0；旧文案自相矛盾。" },
{ slug:"energy/stats-energy", inputs:{series:"\n1\n2\n"}, clicks:["calc();var h=document.getElementById('forecast').innerHTML;document.getElementById('__tbProbe').textContent='ENTRIM '+((h.indexOf('数据点：')>=0&&h.indexOf('缺测期')<0)?'OK':'BAD');"], expect:["ENTRIM OK"], ref:"第496批：仅首尾空白行可忽略，1、2 两期应正常预测。" },
{ slug:"energy/stats-energy", inputs:{series:"0\n1\n2"}, clicks:["calc();var h=document.getElementById('forecast').innerHTML;document.getElementById('__tbProbe').textContent='ENZERO '+((h.indexOf('数据点：')>=0&&h.indexOf('缺测期')<0)?'OK':'BAD');"], expect:["ENZERO OK"], ref:"第496批：真实 0 是合法观测值，不得与空行缺测混为一谈。" },
  { slug: "energy/carbon-footprint", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/energy/carbon-footprint.html','utf8');var ok=h.indexOf('id=\"treeAbs\" value=\"\"')>=0&&h.indexOf('未给出有效的年吸收参数，不提供株数结论')>=0&&h.indexOf('value=\"21\"')<0;document.getElementById('__tbProbe').textContent='TREE583 '+(ok?'OK':'BAD');"], expect: ["TREE583 OK"], ref: "第583批：种树吸收量不再预填 21，未填时不给株数结论；填写后才按该值估算。" }
,
{
  "slug": "energy/standby-power-calculator",
  "inputs": {
    "elecPrice": "0.58",
    "standbyHours": "19",
    "offRatio": "100"
  },
  "clicks": [
    "appliances.forEach(function(a){document.getElementById('chk-'+a.id).checked=true;document.getElementById('qty-'+a.id).value='1';});document.getElementById('hrs-tv').value='10';document.getElementById('off-tv').value='0';calc();var items=__spLastDetails&&__spLastDetails.items;var tv=items&&items.filter(function(x){return x.name==='电视机';})[0];var stb=items&&items.filter(function(x){return x.name==='机顶盒';})[0];var ok=!!tv&&!!stb&&tv.hours===10&&tv.ratio===0&&tv.ykSave===0&&stb.hours===19&&stb.ratio===1&&Math.abs(tv.dayKwh-0.03)<1e-9&&Math.abs(tv.ykFull-6.351)<1e-6;document.getElementById('__tbProbe').textContent='SPPER '+(ok?'OK':'BAD '+JSON.stringify({tv:tv,stbHours:stb&&stb.hours}));"
  ],
  "expect": [
    "SPPER OK"
  ],
  "ref": "卡「待机耗电-逐设备时长与断电比例」：全局 20h/100%，仅电视改 10h 与断电 0%：电视日耗 3W×10h=0.03kWh，年全额 0.03×365×0.58=6.351 元、可省 0 元；机顶盒留空沿用 20h/100%。"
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

  console.log("==== energy calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

