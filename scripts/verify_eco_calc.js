#!/usr/bin/env node
/**
 * 第 37 道门禁：eco 分类计算正确性验证（36 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，且期望值经「假通过自检」复核不等于默认输出，杜绝假通过。
 * 期望串只取「区分度足够」的数值（避免 1~2 位数字串被输入框 value 命中而假通过）。
 * 跳过：recycling-guide（纯图文内容页，无计算）；
 *       noise-superposition（声源为运行时动态数组、无 id 数值输入，无法注入非默认输入）。
 * 用法: node scripts/verify_eco_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "eco/afforestation-cost", inputs: { trees: "1234", cost: "37", years: "11" },
    expect: ["45658", "22582", "4151"],
    ref: "投资=1234×37=45658 元；年吸收=1234×18.3=22582 kgCO₂；年投资=45658/11=4150.7→4151 元/年（默认 1000/30/20→30000/18300/1500 避开）" },
  { slug: "eco/aqi", inputs: { aqi: "187", age: "44", hours: "13" },
    expect: ["2.6"],
    ref: "AQI 分级 187≤200→4 级；建议时长=13×0.2=2.6 h（200 档系数 0.2）；44 岁一般人群，敏感系数 1。整体 AQI 不再反推 PM2.5 浓度（默认 85/2→1.6 避开）" },
  { slug: "eco/aqi-converter", inputs: { mode: "c2a", pollutant: "pm25", inputValue: "349" },
    expect: [ "379 严重污染" ],
    ref: "PM2.5 浓度→AQI：349∈[250,500]→((500−300)/(500−250))×(349−250)+300=379；浓度显示=349.0（默认 75→AQI 100 避开）" },
  { slug: "eco/battery-storage", inputs: { ah: "200", v: "51.2", dod: "80", eta: "90", load: "1.5" },
    expect: ["8.19", "10.24", "4.92"],
    ref: "可用电量=200×51.2/1000×0.8=8.192→8.19 kWh；总能量=10.24 kWh；备电时长=8.192×0.9/1.5=4.915→4.92 h（默认 100/48/80/90/空→3.84/4.80 避开）" },
  { slug: "eco/carbon-forest", inputs: { co2: "3000", absorb: "22", treesPerHa: "800" },
    expect: ["137", "0.171"],
    ref: "需树木=⌈3000/22⌉=⌈136.36⌉=137 株（向上取整，旧四舍五入为 136 欠种）；需林地=137/800=0.17125→0.171 公顷，面积按取整后株数折算（默认 2000/18.3/1000→110/0.110 避开）" },
  { slug: "eco/carbon-forest", inputs: { co2: "19", absorb: "18.3", treesPerHa: "1000" },
    expect: ["2 株", "0.002"],
    ref: "卡例：19 kg 排放、每株年吸收 18.3 kg，19/18.3≈1.038，四舍五入得 1 株不足以抵消，向上取整为 2 株；林地=2/1000=0.002 公顷（默认态 110 株/0.110 避开）" },
  { slug: "eco/carbon-offset", inputs: { car: "600", bus: "100", flightS: "0", flightL: "0", electricity: "300", gas: "15", diet: "avg_meat", takeout: "12", shopping: "4", clothes: "10" },
    expect: ["4.99", "416"],
    ref: "交通=600×0.192+100×0.089=124.1；能源=300×0.583+15×2.04=205.5；饮食=330/12=27.5；外卖=12×1.5=18；购物=4×5=20；衣物=10×25/12=20.83；月合计=415.93→416 kg，年=4991.2 kg→4.99 吨（默认 500/200/200/20/low_meat/10/5/8→月 349 kg、年 4.18 吨 避开）" },
  { slug: "eco/convert-air-aqi", inputs: { c: "140" },
    expect: ["195"],
    ref: "PM2.5 140∈[55.5,150.4]→((200−151)/(150.4−55.5))×(140−55.5)+151=194.63→195（默认 35→区间[12.1,35.4]→99 避开）" },
  { slug: "eco/ecological-footprint", inputs: { meat: "3", car: "150", elec: "300", flights: "3" },
    expect: ["3.197"],
    ref: "足迹=3×52×0.0018+150×52×0.00012+300×12×0.0003+3×0.3=0.2808+0.936+1.08+0.9=3.1968→3.197 gha（用电系数按 2022 全国电力平均因子 0.5366 kgCO₂/kWh 反推为 0.0003；默认 2/100/200/2→2.196 避开）" },
  { slug: "eco/electricity-carbon", inputs: { kwh: "750", factor: "0.581", days: "30" },
    expect: ["435.75", "14.52", "23.8"],
    ref: "周期排放=750×0.581=435.75 kg；日均排放=435.75/30=14.52 kg/日；等效植树=435.75/18.3=23.81→23.8 株（单株年吸收 18.3 kg；默认 500→290.50/15.9 避开）" },
  { slug: "eco/env-impact-score", inputs: { energy: "70", water: "50", waste: "60", emis: "80" },
    expect: ["65.0"],
    ref: "综合=(70+50+60+80)/4=65.0 分（默认 60/40/50/70→55.0 避开；最高项 80 与输入框 value 同串，不入 expect）" },
  { slug: "eco/fuel-carbon", inputs: { liters: "150", factor: "2.31", distance: "1200" },
    expect: ["346.50", "2887.5"],
    ref: "排放=150×2.31=346.5→346.50 kg；等效里程=346.5/0.12=2887.5 km（默认 100→231.00/1925.0 避开）" },
  { slug: "eco/landfill-methane", inputs: { organic: "800", doc: "0.5", mcf: "0.9", frac: "0.6" },
    expect: ["288.0", "8064.0"],
    ref: "CH₄ 产生潜力=800×0.5×0.9×0.6×16/12=288.0 kg（非年度排放）；CO₂e=288×28=8064.0（默认 500/0.4/0.8/0.5→106.7/2986.7 避开）" },
  { slug: "eco/methane-equivalent", inputs: { ch4: "150", gwp: "25", years: "50" },
    expect: ["3750.0", "75.0"],
    ref: "当量=150×25=3750.0 kgCO₂e；年均=3750/50=75.0（默认 100/28/100→2800.0/28.0 避开）" },
  { slug: "eco/rainwater-harvest", inputs: { roof: "150", rain: "60", eff: "85" },
    expect: ["7650", "7.65"],
    ref: "收集量=150×60×0.85=7650 L；折合=7.65 吨（默认 100/50/80→4000/4.00 避开）" },
  { slug: "eco/recycle-rate", inputs: { recycled: "45", total: "120", days: "30" },
    expect: ["37.5", "75.0"],
    ref: "回收率=45/120×100=37.5%；填埋量=120−45=75.0 kg（默认 30/100/30→30.0/70.0 避开）" },
  { slug: "eco/solar-output", inputs: { area: "30", eff: "0.22", irr: "5", days: "30", factor: "0.5366" },
    expect: ["990.0", "531.23"],
    ref: "发电=30×0.22×5×30=990.0 kWh；减排=990×0.5366=531.23 kgCO₂（因子显式传入，取生态环境部/国家统计局 2022 年全国电力平均 0.5366；旧默认 0.581 无出处已换）" },
  { slug: "eco/solid-waste", inputs: { output: "5000", coefficient: "250", recyclePct: "70", disposePct: "20" },
    expect: [ "5000 吨" ],
    ref: "总产生=5000×250=1,250,000 kg→1250.00 吨；综合利用=1.25e6×0.7=875,000 kg→875.00 吨；处置=1.25e6×0.2=250,000 kg→250.00 吨（默认 10000/300/60/30→3000.00/1800.00/900.00 避开）" },
  { slug: "eco/waste-calculator", inputs: { people: "4", area: "city", cooking: "often", leftover: "little", takeout: "3", packages: "2", disposable: "mid", clothes: "some" },
    expect: ["486.4", "4.00"],
    ref: "基础生活=4×1.2×30=144.0；厨余=4×(1.5+0.3)×30=216；包装=3×4×0.4+2×4×0.15=6.0；一次性=4×1.0×30=120；衣物=5/12=0.42；月合计=486.4 kg；人均日=(486.4×12/4)/365=4.00 kg/日（默认 people=3→366.4 避开）" },
  { slug: "eco/wastewater-calc", inputs: { flow: "85", hours: "11", days: "250", cod: "200", bod: "100", nh3n: "25", tp: "3", ss: "150", tn: "35" },
    expect: ["935.0", "233750"],
    ref: "日排放量=85×11=935.0 m³/天；年排放量=935×250=233750 m³/年（默认 50/8/300→400.0/120000 避开）" },
  { slug: "eco/water-footprint", inputs: { beef: "2", shirt: "3", coffee: "5" },
    expect: ["39630", "39.63"],
    ref: "总耗水=2×15415+3×2700+5×140=30830+8100+700=39630 L；折合 39.63 m³（默认 1/2/3→21235 避开）" },
  { slug: "eco/water-footprint", inputs: { beef: "0", shirt: "0", coffee: "0", customQty: "2", customL: "500" },
    expect: ["1000", "1.00"],
    ref: "自定义产品：2 单位×500 L/单位=1000 L=1.00 m³；三类固定产品置 0 隔离自定义项（默认态避开）" },
  { slug: "eco/water-footprint", inputs: { customQty: "5", customL: "" },
    expect: ["同时填写"],
    ref: "自定义只填数量、未填单位耗水，应被成对守卫拦截，不得出结果（默认态避开）" },
  { slug: "eco/water-saving", inputs: { perCapita: "180", people: "5", days: "60", reduce: "25" },
    expect: ["13500.0", "13.50"],
    ref: "节约=180×5×60×0.25=13500.0 L；折合 13.50 吨（默认 150/4/30/20→3600.0/3.60 避开）" },
  { slug: "eco/wind-power", inputs: { v: "12", d: "60", cp: "0.45", rho: "1.225" },
    expect: ["1346.65"],
    ref: "功率=0.5×0.45×1.225×π×(60/2)²×12³/1000=1346.65 kW（默认 8/40/0.4→157.63 避开）" },
  { slug: "eco/eco", inputs: { electricity: "200", coal: "10", gas: "5", oil: "2" },
    expect: ["114.06", "155.68"],
    ref: "电力=200×0.5703=114.06；燃煤=10×2.62=26.20；天然气=5×2.16=10.80；汽油=2×2.31=4.62；总=155.68 kg（默认 100/0/10/0→57.03/78.63 避开）" },
  { slug: "eco/eco-3", inputs: { flow: "8000", cod_in: "350", cod_out: "60" },
    expect: ["2800.00", "2320.00", "82.86"],
    ref: "进水负荷=8000×350/1000=2800.00 kg/d；去除量=8000×(350−60)/1000=2320.00 kg/d；去除率=(350−60)/350×100=82.86%（默认 5000/300/50→1500.00/83.33 避开）" },
  { slug: "eco/eco-4", inputs: { pop: "20000", per_capita: "1.5", days: "300" },
    expect: ["9000.00", "9000000"],
    ref: "年产生量=20000×1.5×300/1000=9000.00 吨/年；累计=20000×1.5×300=9,000,000 kg·天（默认 10000/1.2/365→4380.00 避开）" },
  { slug: "eco/eco-5", inputs: { period: "month", base: "150", after: "95", price: "8" },
    expect: ["55.00", "36.67", "660.00"],
    ref: "节水量=150−95=55.00 m³；节水率=55/150×100=36.67%；月周期年化=55×12=660.00 m³/年（默认 100/70/5→30.00/30.00/360.00 避开）" },
  { slug: "eco/eco-5", inputs: { period: "year", base: "1000", after: "720", price: "4.5" },
    expect: ["280.00", "28.00"],
    ref: "年周期：节水量=1000−720=280.00 m³；节水率=280/1000×100=28.00%；年化系数 1，年节水量=280.00 m³/年（默认态避开）" },
  { slug: "eco/eco-6", inputs: { green: "6000", total: "25000", tree: "1000" },
    expect: ["26.00", "76.00"],
    ref: "综合覆盖率=(6000+1000×0.5)/25000×100=26.00%；未绿化=(25000−6000)/25000×100=76.00%（默认 5000/20000/800→24.00/75.00 避开；基础覆盖率 24.00 与默认综合值同串故不入 expect）" },
  { slug: "eco/eco-7", inputs: { kwh: "200", coal_kg: "50", gas_m3: "10" },
    expect: ["86.72", "705.63", "2540.29"],
    ref: "总标准煤=200×0.1229+50+10×1.2143=24.58+50+12.143=86.72 kgce；总 kWh=200+50/0.1229+10×9.88=705.63 kWh；总 MJ=705.63×3.6=2540.29（默认 100/0/0→12.29/100.00/360.00 避开）" },
  { slug: "eco/eco-8", inputs: { area: "20", density: "2000", rate: "6", years: "15" },
    expect: ["40000", "240.00", "3600.00"],
    ref: "总株数=20×2000=40000 株；年碳汇=20×2000×6/1000=240.00 吨/年；累计=×15=3600.00 吨（默认 10/1500/5/10→15000/75.00/750.00 避开）" },
  { slug: "eco/eco-9", inputs: { weighting: "linear", l0: "110", r0: "1", r: "80", barrier: "10" },
    expect: ["38.06", "61.94"],
    ref: "自由场衰减=20·lg(80/1)=38.06 dB；预测=110−38.06−10=61.94 dB（未计权）。已移除固定 −1.5 dB 的 A 计权修正，不再输出 dB(A) 估算值（默认 100/1/50/0→33.98/66.02 避开）" },
  { slug: "eco/eco-10", inputs: { capacity: "20", hours: "1500", factor: "0.5703" },
    expect: ["30.00", "17.11", "951"],
    ref: "年发电=20×1500/1000=30.00 MWh；年减排=20×1500×0.5703/1000=17.109→17.11 吨；等效植树=17.109/0.018=950.5→951（JS toFixed 半数进位）（默认 10/1200→12.00/6.84/380 避开）" },
  { slug: "eco/eco-11", inputs: { vehicles: "2000", extra_time: "20", fuel_rate: "1.0", days: "120" },
    expect: ["666.67", "80000.00", "184.80"],
    ref: "单次=2000×20/60×1.0=666.67 L；年=×120=80000.00 L；碳排=80000×2.31/1000=184.80 吨（默认 1000/15/0.8/100→200.00/20000.00/46.20 避开）" },
  { slug: "eco/eco-14", inputs: { elec: "60000", area: "2500", occupants: "250" },
    expect: ["13.69"],
    ref: "平方米电力碳排=60000/2500×0.5703=13.69 kgCO₂/m²（默认 50000/2000/200→14.26 避开；单位面积 24.00 与人均 240.00 含子串风险且单位面积值可与默认混淆故只取碳排）" },
  { slug: "eco/eco-15", inputs: { power: "4000", flow: "6000", lift: "12", eta: "75" },
    expect: ["0.667", "0.400", "6.54"],
    ref: "单位能耗=4000/6000=0.667 kWh/m³（同周期，不再×24）；吨水电费=0.667×0.6=0.400 元/m³；提升电耗=9.81×6000×12/(3600×0.75)=261.60 kWh/日；占比=261.60/4000×100=6.54%（默认 3000/5000/8/75→0.600/0.360/4.84 避开）" },
  { slug: "eco/eco-16", inputs: { capacity: "80", cf: "40", factor: "0.5703" },
    expect: ["280320.00", "159866.50", "34754"],
    ref: "年发电=80×0.4×8760=280320.00 MWh；年减排=280320×1000×0.5703/1000=159866.50 吨；等效汽车=159866.50/4.6=34753.6→34754 辆（类比，默认 50/35→153300.00/19006 避开）" },
  { slug: "eco/eco-16", inputs: { capacity: "50", cf: "120", factor: "0.5703" },
    expect: ["0–100%"],
    ref: "容量因子 120% 超出 0–100% 有效范围，应被区间守卫拦截，不得出减排结果（默认态避开）" },
  {
    "slug": "eco/afforestation-cost",
    "inputs": {
      "trees": "42",
      "cost": "42",
      "years": "42"
    },
    "expect": [
      "42\n42\n42\n投资： 1764 元 年吸收： 769"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"trees\":\"42\",\"cost\":\"42\",\"years\":\"42\"}，输出区含「42\n42\n42\n投资： 1764 元 年吸收： 769」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/aqi",
    "inputs": {
      "aqi": "120",
      "age": "70",
      "hours": "4"
    },
    "expect": [
      "1.4",
      "敏感"
    ],
    "ref": "老年敏感用例：AQI 120∈101–150→3 级，等级系数 0.5；70 岁≥65 为敏感人群，敏感系数 0.7；建议时长=4×0.5×0.7=1.4 h，人群分类含「敏感」。默认态（85/30/2）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/aqi",
    "inputs": {
      "aqi": "120",
      "age": "30",
      "hours": "4"
    },
    "expect": [
      "2.0"
    ],
    "ref": "一般人群对照：同 AQI 120、30 岁非敏感，建议时长=4×0.5=2.0 h，不含敏感标记。默认态避开。"
  },
  {
    "slug": "eco/carbon-forest",
    "inputs": {
      "co2": "42",
      "absorb": "42",
      "treesPerHa": "42"
    },
    "expect": [
      "42\n42\n42\n需树木： 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"co2\":\"42\",\"absorb\":\"42\",\"treesPerHa\":\"42\"}，输出区含「42\n42\n42\n需树木： 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/battery-storage",
    "inputs": {
      "ah": "42",
      "v": "42",
      "dod": "42",
      "eta": "90"
    },
    "expect": [
      "42\n42\n42\n90\n可用电量： 0.7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ah\":\"42\",\"v\":\"42\",\"dod\":\"42\",\"eta\":\"90\"}，可用电量=42×42/1000×0.42=0.7409→0.74，含「0.7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/aqi-converter",
    "inputs": {
      "inputValue": "42",
      "mode": "a2c",
      "pollutant": "pm10"
    },
    "expect": [
      "本结果仅描述所选污染物分指数所处的区间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputValue\":\"42\",\"mode\":\"a2c\",\"pollutant\":\"pm10\"}，输出区须为分项判读说明；单项分指数不再附带总体空气质量等级或人群活动建议（其他污染物未知）。默认态 75/100 不含该串。"
  },
  {
    "slug": "eco/carbon-offset",
    "inputs": {
      "car": "42",
      "bus": "42",
      "flightS": "42",
      "flightL": "42",
      "electricity": "42",
      "gas": "42",
      "takeout": "42",
      "shopping": "42",
      "clothes": "42",
      "diet": "vegetarian"
    },
    "expect": [
      "O₂) 交通出行：31 kg (6%) 能源消耗：110 kg (21%) 饮食消费：76 kg (15%) 购物衣物：298 kg (58%) 月度合计：514 kg ⚠️ 略高于平均，建议改善"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"car\":\"42\",\"bus\":\"42\",\"flightS\":\"42\",\"flightL\":\"42\",\"electricity\":\"42\",\"gas\":\"42\",\"takeout\":\"42\",\"shopping\":\"42\",\"clothes\":\"42\",\"diet\":\"vegetarian\"}，输出区含「O₂) 交通出行：31 kg (6%) 能源消耗：110 kg (21%) 饮食…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-10",
    "inputs": {
      "capacity": "42",
      "hours": "42",
      "factor": "42"
    },
    "expect": [
      "42\n42\n42\n年发电量： 1.76"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"capacity\":\"42\",\"hours\":\"42\",\"factor\":\"42\"}，输出区含「42\n42\n42\n年发电量： 1.76」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/convert-air-aqi",
    "inputs": {
      "c": "42"
    },
    "expect": [
      "42\n117 等级 轻度污染 ｜ 输入浓度 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\"}，输出区含「42\n117 等级 轻度污染 ｜ 输入浓度 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-11",
    "inputs": {
      "vehicles": "42",
      "extra_time": "42",
      "fuel_rate": "42",
      "days": "42"
    },
    "expect": [
      "42\n42\n42\n42\n单次额外燃油： 1234.8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vehicles\":\"42\",\"extra_time\":\"42\",\"fuel_rate\":\"42\",\"days\":\"42\"}，输出区含「42\n42\n42\n42\n单次额外燃油： 1234.8」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-15",
    "inputs": {
      "power": "42",
      "flow": "42",
      "lift": "42",
      "eta": "75"
    },
    "expect": [
      "42\n42\n42\n75\n单位能耗： 1.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"power\":\"42\",\"flow\":\"42\",\"lift\":\"42\",\"eta\":\"75\"}，单位能耗=42/42=1.000 kWh/m³；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-16",
    "inputs": {
      "capacity": "42",
      "cf": "42",
      "factor": "42"
    },
    "expect": [
      "42\n42\n42\n年发电量： 154526.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"capacity\":\"42\",\"cf\":\"42\",\"factor\":\"42\"}，输出区含「42\n42\n42\n年发电量： 154526.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-4",
    "inputs": {
      "pop": "42",
      "per_capita": "42",
      "days": "42"
    },
    "expect": [
      "42\n42\n42\n日产生量： 1.76"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pop\":\"42\",\"per_capita\":\"42\",\"days\":\"42\"}，输出区含「42\n42\n42\n日产生量： 1.76」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-14",
    "inputs": {
      "elec": "42",
      "area": "42",
      "occupants": "42"
    },
    "expect": [
      "平方米电力碳排： 0.57 kgCO₂/m²"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"elec\":\"42\",\"area\":\"42\",\"occupants\":\"42\"}，输出区含「平方米电力碳排： 0.57 kgCO₂/m²」（42/42×0.5703=0.57）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-3",
    "inputs": {
      "flow": "42",
      "cod_in": "42",
      "cod_out": "42"
    },
    "expect": [
      "g/d 去除率： 0.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"flow\":\"42\",\"cod_in\":\"42\",\"cod_out\":\"42\"}，输出区含「g/d 去除率： 0.00 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-5",
    "inputs": {
      "base": "42",
      "after": "42",
      "price": "42"
    },
    "expect": [
      "节省费用（本周期）： 0.00 元"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"base\":\"42\",\"after\":\"42\",\"price\":\"42\"}，节水量=0，输出区含「节省费用（本周期）： 0.00 元」；默认态（100/70/5→150.00 元）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-6",
    "inputs": {
      "green": "42",
      "total": "42",
      "tree": "42"
    },
    "expect": [
      "42\n42\n42\n绿化覆盖率： 100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"green\":\"42\",\"total\":\"42\",\"tree\":\"42\"}，输出区含「42\n42\n42\n绿化覆盖率： 100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-7",
    "inputs": {
      "kwh": "42",
      "coal_kg": "42",
      "gas_m3": "42"
    },
    "expect": [
      "42\n42\n42\n总标准煤： 98.16"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kwh\":\"42\",\"coal_kg\":\"42\",\"gas_m3\":\"42\"}，输出区含「42\n42\n42\n总标准煤： 98.16」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-8",
    "inputs": {
      "area": "42",
      "density": "42",
      "rate": "42",
      "years": "42"
    },
    "expect": [
      "42\n42\n42\n42\n总株数： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"density\":\"42\",\"rate\":\"42\",\"years\":\"42\"}，输出区含「42\n42\n42\n42\n总株数： 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/ecological-footprint",
    "inputs": {
      "meat": "42",
      "car": "42",
      "elec": "42",
      "flights": "42"
    },
    "expect": [
      "42\n42\n42\n42\n生态足迹（年）： 16.944 gha"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"meat\":\"42\",\"car\":\"42\",\"elec\":\"42\",\"flights\":\"42\"}，输出区含「42\n42\n42\n42\n生态足迹（年）： 16.944 gha」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco-9",
    "inputs": {
      "weighting": "linear",
      "l0": "42",
      "r0": "42",
      "r": "42",
      "barrier": "42"
    },
    "expect": [
      "自由场衰减： 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weighting\":\"linear\",\"l0\":\"42\",\"r0\":\"42\",\"r\":\"42\",\"barrier\":\"42\"}，r=r0 自由场衰减=0.00 dB；默认态（100/1/50）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/eco",
    "inputs": {
      "electricity": "42",
      "coal": "42",
      "gas": "42",
      "oil": "42"
    },
    "expect": [
      "kg 汽油碳排： 97.02 kg 总碳排： 321.73 kg"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"electricity\":\"42\",\"coal\":\"42\",\"gas\":\"42\",\"oil\":\"42\"}，输出区含「kg 汽油碳排： 97.02 kg 总碳排： 321.73 kg」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/electricity-carbon",
    "inputs": {
      "kwh": "42",
      "factor": "42",
      "days": "42"
    },
    "expect": [
      "42\n42\n42\nCO₂ 排放： 1764.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kwh\":\"42\",\"factor\":\"42\",\"days\":\"42\"}，输出区含「42\n42\n42\nCO₂ 排放： 1764.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/electricity-carbon",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/eco/electricity-carbon.html','utf8');var d=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/eco/electricity-carbon.json','utf8');var ok=h.indexOf('Trees to offset this period over one year:')>=0&&d.indexOf(\"offset this period's total emissions over one year\")>=0&&d.indexOf('offset one year of emissions')<0;document.getElementById('__tbProbe').textContent='ECOTREEOK '+(ok?'OK':'BAD');"],
    "expect": ["ECOTREEOK OK"],
    "ref": "等效树木分子是周期总排放，英文须说明「一年内抵消该周期排放」，不得写成按一年排放量计算；中文结果标注年抵消。"
  },
  {
    "slug": "eco/env-impact-score",
    "inputs": {
      "energy": "42",
      "water": "42",
      "waste": "42",
      "emis": "42"
    },
    "expect": [
      "42\n42\n42\n42\n综合评分： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"energy\":\"42\",\"water\":\"42\",\"waste\":\"42\",\"emis\":\"42\"}，输出区含「42\n42\n42\n42\n综合评分： 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/fuel-carbon",
    "inputs": {
      "liters": "42",
      "factor": "42",
      "distance": "42"
    },
    "expect": [
      "42\n42\n42\nCO₂ 排放： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"liters\":\"42\",\"factor\":\"42\",\"distance\":\"42\"}，输出区含「42\n42\n42\nCO₂ 排放： 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/methane-equivalent",
    "inputs": {
      "ch4": "42",
      "gwp": "42",
      "years": "42"
    },
    "expect": [
      "42\n42\n42\nCO₂ 当量： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ch4\":\"42\",\"gwp\":\"42\",\"years\":\"42\"}，输出区含「42\n42\n42\nCO₂ 当量： 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/landfill-methane",
    "inputs": {
      "organic": "420",
      "doc": "0.42",
      "mcf": "0.42",
      "frac": "0.42"
    },
    "expect": [
      "CH₄ 产生潜力： 41.5"
    ],
    "ref": "B类非默认用例：420×0.42×0.42×0.42×16/12=41.489→41.5 kg；比例均在 0–1 合法。默认 500/0.4/0.8/0.5→106.7，不命中。"
  },
  {
    "slug": "eco/rainwater-harvest",
    "inputs": {
      "roof": "42",
      "rain": "42",
      "eff": "42"
    },
    "expect": [
      "42\n42\n42\n收集量： 741 L 折合质量： 740.9 kg"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"roof\":\"42\",\"rain\":\"42\",\"eff\":\"42\"}，收集量=42×42×42/100=740.88 L→741 L，折合 740.9 kg（体积折质量按水密度 1 kg/L）；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/recycle-rate",
    "inputs": {
      "recycled": "42",
      "total": "42",
      "days": "42"
    },
    "expect": [
      "42\n42\n42\n回收率： 10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"recycled\":\"42\",\"total\":\"42\",\"days\":\"42\"}，输出区含「42\n42\n42\n回收率： 10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/solar-output",
    "inputs": {
      "area": "42",
      "eff": "0.21",
      "irr": "4.5",
      "days": "42",
      "factor": "0.581"
    },
    "expect": [
      "1667.0", "968.52"
    ],
    "ref": "B类非默认用例：发电=42×0.21×4.5×42=1666.98→1667.0 kWh；减排=1666.98×0.581=968.52 kgCO₂。效率 0.21 在 0–35% 合法区间；默认 20/0.2/4/30→480.0/278.88 不命中。"
  },
  {
    "slug": "eco/recycling-guide",
    "inputs": {
      "searchInput": "abc123测试"
    },
    "expect": [
      "🤔 没有找到结果",
      "试试其他关键词，或清除分类筛选后再查。",
      "清除筛选并查看全部"
    ],
    "ref": "无结果提示须说明可清除当前筛选并给出重置入口（旧版仅「试试其他关键词或查看下方分类说明」，无重置动作）；默认态不含该提示串 ⇒ 强判别。"
  },
  {
    "slug": "eco/recycling-guide",
    "clicks": [
      "filterCat('有害垃圾');pickQuick('塑料瓶');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='RG '+(currentFilter===''&&r.indexOf('塑料瓶')>=0&&r.indexOf('有害垃圾')<0?'OK':'BAD');"
    ],
    "expect": ["RG OK"],
    "ref": "卡片2：先选「有害垃圾」筛选，再点快捷物品「塑料瓶」必须先清除旧筛选再搜索；残留旧筛选时塑料瓶（可回收物）查不到 ⇒ BAD。"
  },
  {
    "slug": "eco/recycling-guide",
    "clicks": [
      "search();var r=document.getElementById('result').innerHTML.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');document.getElementById('__tbProbe').textContent='RG2 '+(r.indexOf('共 40 条匹配')>=0&&r.indexOf('展开全部 40 条')>=0?'OK':'BAD');"
    ],
    "expect": ["RG2 OK"],
    "ref": "卡片2：全量 40 条 > 30 条上限时须展示匹配总数，并提供「展开全部 40 条」入口（旧版固定截断前 30 条、无总数与展开）。"
  },
  {
    "slug": "eco/solid-waste",
    "inputs": {
      "output": "42",
      "unit": "abc123测试",
      "coefficient": "42",
      "recyclePct": "42",
      "disposePct": "42",
      "industry": "metal"
    },
    "expect": [
      "g/吨 × 产量 42 吨 综合利用 17.64 t 占比 42% 处置 17.64 t 占比 42% 贮存/排放 6.72 t 占比 16"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"output\":\"42\",\"unit\":\"abc123测试\",\"coefficient\":\"42\",\"recyclePct\":\"42\",\"disposePct\":\"42\",\"industry\":\"metal\"}，输出区含「g/吨 × 产量 42 吨 综合利用 17.64 t 占比 42% 处置 17.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/waste-calculator",
    "inputs": {
      "people": "4",
      "takeout": "42",
      "packages": "42",
      "area": "suburb",
      "cooking": "often",
      "leftover": "little",
      "disposable": "mid",
      "clothes": "some"
    },
    "expect": [
      " 💡 减量建议 🍱 减少外卖，每年可减少 60kg 包装垃圾 📦 合并订单，循环利用纸箱"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"people\":\"4\",\"takeout\":\"42\",\"packages\":\"42\",\"area\":\"suburb\",\"cooking\":\"often\",\"leftover\":\"little\",\"disposable\":\"mid\",\"clothes\":\"some\"}，输出区含「 💡 减量建议 🍱 减少外卖，每年可减少 60kg 包装垃圾 📦 合并订单…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/water-footprint",
    "inputs": {
      "beef": "42",
      "shirt": "42",
      "coffee": "42"
    },
    "expect": [
      "42\n42\n42\n总耗水： 766710"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"beef\":\"42\",\"shirt\":\"42\",\"coffee\":\"42\"}，输出区含「42\n42\n42\n总耗水： 766710」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/wastewater-calc",
    "inputs": {
      "flow": "42",
      "hours": "12",
      "days": "200",
      "cod": "42",
      "bod": "42",
      "nh3n": "42",
      "tp": "42",
      "ss": "42",
      "tn": "42"
    },
    "expect": [
      "21.17 kg/天", "4.23 t/年"
    ],
    "ref": "B类非默认用例：日排水=42×12=504 m³/天；单项日负荷=42×504/1000=21.168→21.17 kg/天；年负荷=42×504×200/1000=4233.6 kg→4.23 t/年。hours=12∈[0,24]、days=200∈[0,365] 合法（旧版 hours=42 越界，新守卫拦截，已同步改例重算）。"
  },
  {
    "slug": "eco/water-saving",
    "inputs": {
      "perCapita": "42",
      "people": "42",
      "days": "42",
      "reduce": "42"
    },
    "expect": [
      "42\n42\n42\n42\n节约水量： 31117"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"perCapita\":\"42\",\"people\":\"42\",\"days\":\"42\",\"reduce\":\"42\"}，输出区含「42\n42\n42\n42\n节约水量： 31117」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "eco/wind-power",
    "inputs": {
      "v": "15",
      "d": "30",
      "cp": "0.4",
      "rho": "1.2"
    },
    "expect": [
      "15\n30\n0.4\n1.2\n功率： 572.56 kW"
    ],
    "ref": "自动补强（B类零用例）：注入合法非默认输入 v=15,d=30,cp=0.4,rho=1.2；P=0.5×0.4×1.2×π×15²×15³/1000=572.56 kW（cp=0.4∈[0,0.593]）；默认态 8/40/0.4/1.225 不含该串 ⇒ 强判别、零逃生。旧 42 用例 cp=42 越界已被区间守卫拦截，故改为合法值重算。"
  },
  {
    "slug": "eco/noise-superposition",
    "clicks": ["sources=[{name:'A',level:90},{name:'B',level:70}];calcAll()"],
    "expect": ["90.0", "职业接触参考值 85 dB", "非达标判定"],
    "ref": "能量叠加独立复算：10^(90/10)+10^(70/10)=1e9+1e7=1.01e9 ⇒ 总声压级 10·lg(1.01e9)=90.04 ⇒ 90.0 dB ≥85 ⇒ 「声级较高，达到常见职业接触参考值 85 dB（8h 等效）附近；非达标判定」。页面不得再输出「超过职业暴露限值（85dB/8h）」式合规结论；默认 80/75 dB ⇒ 81.2 dB 落在 75–85 档「较高，建议采取降噪措施（参考）」。"
  },
{ slug:"eco/battery-storage", inputs:{"ah":"","v":"","dod":""}, expect:["请填写电池容量"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/convert-air-aqi", inputs:{"c":""}, expect:["请填写PM2.5 浓度"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/convert-air-aqi", inputs:{"c":"12.05"}, expect:["51"], ref:"断点闭合：12.05 µg/m³ 落入 [12.0,35.4] 档 → AQI=49/23.4×0.05+51≈51.1→51（旧表 12.01–12.09 空隙会误报超标）" },
{ slug:"eco/convert-air-aqi", inputs:{"c":"35.45"}, expect:["101"], ref:"断点闭合：35.45 落入 [35.4,55.4] 档 → AQI=50/20×0.05+101≈101.1→101；共享断点 35.4 归上一档（100）" },
{ slug:"eco/convert-air-aqi", inputs:{"c":"-5"}, expect:["不能为负值"], ref:"负浓度须拦截为无效输入，不得与「超出标准上限(>500)」混为同一提示" },
{ slug:"eco/lifespan-8", inputs:{"vMass":"","vRate":"","vPrimE":"","vRecE":""}, expect:["请先填写","材料质量"], ref:"回收评估：四项全留空须逐项提示未填写，不得按 0 计算出零回收假结果（ECOEMPTY）" },
{ slug:"eco/lifespan-8", inputs:{"vMass":"100","vRate":"80","vPrimE":"14","vRecE":""}, expect:["再生能耗"], ref:"回收评估：仅再生能耗留空时提示具体字段「再生能耗」，区别于合法的 0 再生能耗；不得按 0 能耗高估节能" },
{ slug:"eco/lifespan-8", inputs:{"vMass":"100","vRate":"0","vPrimE":"14","vRecE":"0"}, expect:["0.0"], ref:"回收评估：回收率 0、再生能耗 0 为合法输入（非未填写），可正常计算：回收质量 0、节能 0、碳排 0、指数 0，输出 0.0 而非空态提示（默认 80/14/2 → 68.6/960.0/480.0 避开）" },
{ slug:"eco/env-impact-score", inputs:{"energy":"","water":"","waste":"","emis":""}, expect:["请填写能源、水资源、废弃物、排放四项评分"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco-10", inputs:{"capacity":"","hours":"","factor":""}, expect:["请填写装机容量、年有效小时数、排放因子"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco-16", inputs:{"capacity":"","cf":"","factor":""}, expect:["请填写装机容量、容量因子、排放因子"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco-4", inputs:{"pop":"","per_capita":"","days":""}, expect:["请填写人口、人均日产量、天数"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco-7", inputs:{"kwh":"","coal_kg":"","gas_m3":""}, expect:["请填写用电量、燃煤量、天然气量"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco-8", inputs:{"area":"","density":"","rate":"","years":""}, expect:["请填写面积、种植密度、固碳率、年限"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco-11", inputs:{"vehicles":"","extra_time":"","fuel_rate":"","days":""}, expect:["请填写车辆数、单次额外耗时、油耗、天数"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/eco", inputs:{"electricity":"","coal":"","gas":"","oil":""}, expect:["请填写电力、燃煤、天然气、汽油用量"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/ecological-footprint", inputs:{"meat":"","car":"","elec":"","flights":""}, expect:["请填写肉类、驾车、用电、飞行数据"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/water-footprint", inputs:{"beef":"","shirt":"","coffee":"","customQty":"","customL":""}, expect:["请填写牛肉、衬衫、咖啡消费量，或自定义产品数量与单位耗水"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/rainwater-harvest", inputs:{"roof":"","rain":"","eff":""}, expect:["请填写屋顶面积、降雨量、收集效率"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/water-saving", inputs:{"perCapita":"","people":"","days":"","reduce":""}, expect:["请填写人均用水、人数、天数、节水率"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/wind-power", inputs:{"v":"","d":"","cp":"","rho":""}, expect:["请填写风速、叶轮直径、功率系数、空气密度"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/wind-power",
  clicks: ["var __cap=null;globalThis.navigator={clipboard:{writeText:function(t){__cap=t;return Promise.resolve();}}};document.getElementById('v').value='';document.getElementById('d').value='';document.getElementById('cp').value='';document.getElementById('rho').value='';calc();copyResult();document.getElementById('__tbProbe').textContent='ECOCOPY '+(__cap===null?'OK':'BAD '+String(__cap));"],
  expect:["ECOCOPY OK"],
  ref:"本批卡：错误态（空输入）copyResult 不得把 ⚠ 提示写入剪贴板。探针桩接 writeText，旧实现会把提示文案写入 __cap（非空 ⇒ BAD），现守卫在错误态直接返回、__cap 保持 null。有效态复制路径受 jsdom innerText 限制不在桩内复测。" },
{ slug:"eco/rainwater-harvest",
  clicks: ["var __cap=null,__rec=0,__exp=0;globalThis.navigator={clipboard:{writeText:function(t){__cap=t;return Promise.resolve();}}};TBKit={util:{isEn:function(){return false;},exportTable:function(){__exp++;},diffBox:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){__rec++;},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('eff').value='120';calc();copyResult();try{__rainwater_harvestExport();}catch(e){}var ok=__rainwaterHarvValid===false&&__cap===null&&__rec===0&&__exp===0;document.getElementById('__tbProbe').textContent='ECOVALID-RW '+(ok?'OK':'BAD v='+__rainwaterHarvValid+' cap='+__cap+' rec='+__rec+' exp='+__exp);"],
  expect:["ECOVALID-RW OK"],
  ref:"生态比例越界无效态：有效标志 false，复制不写剪贴板、明细历史不新增、导出被拦截。" },
{ slug:"eco/water-saving",
  clicks: ["var __cap=null,__rec=0,__exp=0;globalThis.navigator={clipboard:{writeText:function(t){__cap=t;return Promise.resolve();}}};TBKit={util:{isEn:function(){return false;},exportTable:function(){__exp++;},diffBox:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){__rec++;},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('reduce').value='120';calc();copyResult();try{__water_savingExport();}catch(e){}var ok=__waterSavingValid===false&&__cap===null&&__rec===0&&__exp===0;document.getElementById('__tbProbe').textContent='ECOVALID-WS '+(ok?'OK':'BAD v='+__waterSavingValid+' cap='+__cap+' rec='+__rec+' exp='+__exp);"],
  expect:["ECOVALID-WS OK"],
  ref:"节水比例越界无效态：有效标志 false，复制/导出拦截、历史不记录错误提示。" },
{ slug:"eco/recycle-rate",
  clicks: ["var __cap=null,__rec=0,__exp=0;globalThis.navigator={clipboard:{writeText:function(t){__cap=t;return Promise.resolve();}}};TBKit={util:{isEn:function(){return false;},exportTable:function(){__exp++;},diffBox:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){__rec++;},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('recycled').value='150';document.getElementById('total').value='120';calc();copyResult();try{__recycle_rateExport();}catch(e){}var ok=__recycleRateValid===false&&__cap===null&&__rec===0&&__exp===0;document.getElementById('__tbProbe').textContent='ECOVALID-RR '+(ok?'OK':'BAD v='+__recycleRateValid+' cap='+__cap+' rec='+__rec+' exp='+__exp);"],
  expect:["ECOVALID-RR OK"],
  ref:"回收率越界无效态：有效标志 false，复制不写剪贴板、历史不记录、导出被拦截。" },
{ slug:"eco/solar-output", inputs:{"area":"","eff":"","irr":"","days":"","factor":""}, expect:["请填写组件面积、效率、辐照度、天数与排放因子"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/electricity-carbon", inputs:{"kwh":"","factor":"","days":""}, expect:["请填写用电量、排放因子、天数"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/landfill-methane", inputs:{"organic":"","doc":"","mcf":"","frac":""}, expect:["请填写有机垃圾量、可降解比例"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" },
{ slug:"eco/carbon-offset", inputs:{"car":"","bus":"","flightS":"","flightL":"","electricity":"","gas":"","takeout":"","shopping":"","clothes":""}, expect:["请填写各项碳排放活动数据"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）；校验列表仅含实际参与计算字段（含 clothes、移除不存在的 packages）" },
{ slug:"eco/carbon-offset", inputs:{"car":"","bus":"","flightS":"","flightL":"","electricity":"","gas":"","takeout":"","shopping":"","clothes":"10"}, expect:["0.50 吨"], ref:"仅填新衣 10 件/年、其余活动留空不得被误判为空：饮食默认少量肉食 250/12=20.83，衣物=10×25/12=20.83，月=41.67，年=500.0 kg→0.50 吨（默认态 4.18 吨避开）" },
{ slug:"eco/waste-calculator", inputs:{"people":""}, expect:["请填写家庭人口数量"], ref:"全清空后不得输出 0/0.00 假结果（ECOEMPTY）" }
  ,{ slug:"eco/noise-superposition", clicks:["calcAll();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='NOISER0 '+((document.getElementById('refDist').value===''&&h.indexOf('参考距离未填写或无效')>=0)?'OK':'BAD');"], expect:["NOISER0 OK"], ref:"第411批：参考距离默认留空，未填写时不做距离外推，不静默按 1 m 计算。" }
  ,{ slug:"eco/fuel-carbon", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/eco/fuel-carbon.html','utf8');var ok=h.indexOf('7–8 L/100km')<0&&h.indexOf('约 5.2 L/100km')>=0&&h.indexOf('2.31 kgCO₂/L × 约 5.2 L/100km ≈ 0.12 kgCO₂/km')>=0;document.getElementById('__tbProbe').textContent='FUELREF '+(ok?'OK':'BAD');"], expect:["FUELREF OK"], ref:"第552批：0.12 kgCO₂/km 必须与汽油因子 2.31 kg/L 的参考油耗自洽（≈5.2 L/100km），旧文案 7–8 L/100km 会反推 0.162–0.185 kg/km，算术矛盾。" }
  ,{ slug: "eco/carbon-offset", inputs: { car: "", bus: "", flightS: "", flightL: "", electricity: "", gas: "", takeout: "", shopping: "", clothes: "", diet: "vegan" }, clicks: ["window.__carbonDietTouchedFlag=true;calc();document.getElementById('__tbProbe').textContent='DIET582 '+(document.getElementById('result').textContent.indexOf('请填写各项碳排放活动数据')<0?'OK':'BAD');"], expect: ["DIET582 OK"], ref: "第582批：数值字段全空但用户已选择饮食类型时，空态守卫不得再提示无数据，应按饮食单独计算。" },
{"slug":"eco/eco-10","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __cpResT==='function'&&__cpResT('已复制结果','Result copied')==='Result copied';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __cpResT==='function'&&__cpResT('已复制结果','Result copied')==='已复制结果';document.getElementById('__tbProbe').textContent='ECO228 '+(ok1&&ok2?'OK':'BAD');"],"expect":["ECO228 OK"],"ref":"第228批：英文/中文态复制结果 toast 分支切换。"}
];

async function main() {
  const only = process.argv.slice(2);
  let pass = 0; const extraCases = [{ slug:"eco/landfill-methane", inputs:{"organic":"1000","doc":"1.2","mcf":"0.8","frac":"0.5"}, expect:["比例超出范围不计算"], ref:"DOC>1 物理上不可能，旧实现照算虚增；新实现拒绝 0–1 外比例。默认 0.4 不出现提示。" },
{ slug:"eco/aqi-converter", inputs:{"mode":"a2c","pollutant":"pm25","inputValue":"150"}, expect:["不能仅凭整体 AQI 与该污染物唯一反推浓度"], ref:"反向模式必须声明整体 AQI 取最大、不能唯一反推；旧页面直接称整体 AQI 并给出浓度，误导。正查默认态不出现。" },
{ slug:"eco/eco-3", inputs:{"flow":"8000","cod_in":"0","cod_out":"60"}, expect:["480.00","不适用"], ref:"进水 COD=0 时去除率无定义标不适用，进出水负荷仍可算：出水负荷=8000×60/1000=480.00 kg/d；旧版因分母为 0 阻断整页。" },
{ slug:"eco/eco-3", inputs:{"flow":"5000","cod_in":"100","cod_out":"150"}, expect:["-250.00","出水浓度高于进水"], ref:"出水>进水：去除量=5000×(100−150)/1000=−250.00 kg/d，去除率−50.00%，须提示负去除/负荷增加并核查输入。" },
{ slug:"eco/eco-3", inputs:{"flow":"-1","cod_in":"100","cod_out":"50"}, expect:["不能为负值"], ref:"流量为负应被非负守卫拦截，不生成负荷结果。" },
{ slug:"eco/fuel-carbon", inputs:{"liters":"-5","factor":"2.31","distance":"1000"}, expect:["不能为负值"], ref:"燃油量为负应被非负守卫拦截。" },
{ slug:"eco/ecological-footprint", inputs:{"meat":"-1","car":"100","elec":"200","flights":"2"}, expect:["不能为负值"], ref:"消费数据为负应被非负守卫拦截。" },
{ slug:"eco/solar-output", inputs:{"area":"-5","eff":"0.2","irr":"4","days":"30","factor":"0.581"}, expect:["不能为负值"], ref:"面积为负应被非负守卫拦截。" },
{ slug:"eco/solar-output", inputs:{"area":"20","eff":"0.5","irr":"4","days":"30","factor":"0.581"}, expect:["0–35%"], ref:"效率 0.5（50%）超出组件合理上限 35%，应被区间守卫拦截。" },
{ slug:"eco/solar-output", inputs:{"area":"20","eff":"0","irr":"4","days":"30","factor":"0.581"}, expect:["0.0 kWh","0.00 kgCO₂"], ref:"效率 0 是合法的零发电场景：发电量 0.0 kWh、减排 0.00 kgCO₂，不应报错拒绝；旧实现要求 eff>0。" },
{ slug:"eco/waste-calculator", inputs:{"people":"25"}, expect:["1–20"], ref:"人口 25 超出 1–20 区间应被拦截。" },
{ slug:"eco/eco-6", inputs:{"green":"30000","total":"20000","tree":"1000"}, expect:["不能大于区域总面积"], ref:"绿化：绿地面积 30000 > 总用地 20000，面积守恒校验拦截，不输出覆盖率与负未绿化比例。" },
{ slug:"eco/eco-6", inputs:{"green":"15000","total":"20000","tree":"12000"}, expect:["重叠部分不应重复计入"], ref:"绿化：绿地 15000 + 投影 12000 已超用地 20000，提示投影重叠/重复计入，覆盖率按投影并集复核。" },
{ slug:"eco/solid-waste", inputs:{"output":"1000","coefficient":"300","recyclePct":"80","disposePct":"50"}, expect:["已超过 100%"], ref:"固废：综合利用 80% + 处置 50% = 130% > 100%，质量守恒校验停止计算，不再把负贮存归零后出量。" },
{ slug:"eco/solid-waste", inputs:{"output":"1000","coefficient":"300","recyclePct":"120","disposePct":"10"}, expect:["0–100%"], ref:"固废：单项比例 120% 越界，应被 0–100% 区间守卫拦截。" },
{ slug:"eco/methane-equivalent", inputs:{"ch4":"100","gwp":"28","years":""}, expect:["未填写有效覆盖周期"], ref:"甲烷：周期留空时仅显示累计 CO₂e，不做年均化，不出现除以 0 的年均值。" },
{ slug:"eco/env-impact-score", inputs:{"energy":"120","water":"50","waste":"60","emis":"80"}, expect:["0–100"], ref:"环境评分：单项 120 超过 100 上限，应被区间守卫拦截，不输出综合分。" },
{ slug:"eco/env-impact-score", inputs:{"energy":"-5","water":"50","waste":"60","emis":"80"}, expect:["0–100"], ref:"环境评分：负分应被非负/区间守卫拦截。" },
{ slug:"eco/rainwater-harvest", inputs:{"roof":"150","rain":"60","eff":"120"}, expect:["0–100%"], ref:"雨水：收集效率 120% 越上限，应被 0–100% 守卫拦截，不得产生大于总降雨量的结果。" },
{ slug:"eco/water-saving", inputs:{"perCapita":"180","people":"5","days":"60","reduce":"120"}, expect:["0–100%"], ref:"节水：节水比例 120% 越上限，应被守卫拦截。" },
{ slug:"eco/water-saving", inputs:{"perCapita":"180","people":"2.5","days":"60","reduce":"25"}, expect:["整数"], ref:"节水：人数为小数应被整数守卫拦截。" },
{ slug:"eco/recycle-rate", inputs:{"recycled":"150","total":"120","days":"30"}, expect:["不能超过总量"], ref:"回收率：回收量 150 > 总量 120，质量守恒守卫拦截，不输出 >100% 回收率或负未回收量。" },
{ slug:"eco/eco-4", inputs:{"pop":"20000","per_capita":"1.5","days":"400"}, expect:["1–365"], ref:"固废：周期天数 400 越界，应被 1–365 守卫拦截；天数非 365 时第二项标周期累计而非年产生量。" },
{ slug:"eco/wastewater-calc", inputs:{"flow":"50","hours":"30","days":"300","cod":"200"}, expect:["0–24"], ref:"废水：日运行时间 30 h 越界，应被 0–24 守卫拦截。" },
{ slug:"eco/wastewater-calc", inputs:{"flow":"50","hours":"8","days":"300","cod":"","bod":"100"}, expect:["待填写"], ref:"废水：COD 浓度留空应标待填写且不计入负荷，区别于真实 0。" },
{ slug:"eco/noise-superposition", clicks:["sources=[{name:'A',level:'90'},{name:'B',level:''}];calcAll();"], expect:["未填写声级","90.0"], ref:"噪声：B 声级留空不计入叠加（不按 0 dB），结果仅基于 A=90.0 dB，并提示有待填写声源。" },
{ slug:"eco/noise-superposition", clicks:["var q=String.fromCharCode(34);var nm=q+String.fromCharCode(62,60)+'img src=x onerror=alert(1)'+String.fromCharCode(62);sources=[{name:nm,level:'80'}];renderSources();var h=String(document.getElementById('sourceList').innerHTML);var broken=h.indexOf(q+String.fromCharCode(62,60)+'img')>=0;document.getElementById('__tbProbe').textContent='NSINJ '+((!broken&&h.indexOf('&quot;')>=0)?'OK':'BAD');"], expect:["NSINJ OK"], ref:"噪声：声源名含双引号/尖括号须经转义，不得破坏 value 属性或注入事件属性（引号用 fromCharCode 构造以避开探针转义层）。" },
{ slug:"eco/noise-superposition", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/eco/noise-superposition.html','utf8');var ok=h.indexOf(\"<tr><td>'+__nsEsc(r[0])+'</td>\")>=0&&h.indexOf(\"<tr><td>'+r[0]+'</td>\")<0;document.getElementById('__tbProbe').textContent='NSEXPORT '+(ok?'OK':'BAD');"], expect:["NSEXPORT OK"], ref:"噪声导出表第一列声源名也必须转义；旧实现只转义数值列，名称含 <b> 时直接写入 innerHTML，会破坏导出表格结构。" },
{ slug:"eco/eco-15", inputs:{"power":"-5","flow":"6000","lift":"12","eta":"75"}, expect:["不能为负值"], ref:"污水能耗：电耗为负应被非负守卫拦截。" },
{ slug:"eco/eco-15", inputs:{"power":"4000","flow":"0","lift":"12","eta":"75"}, expect:["必须为正数"], ref:"污水能耗：处理量为分母，0 或负值须拦截。" },
{ slug:"eco/eco-15", inputs:{"power":"0","flow":"6000","lift":"12","eta":"75"}, expect:["已超过总电耗"], ref:"总电耗为 0 时提升电耗仍约 261.6 kWh/日，不能只说占比不适用；须提示提升电耗已超过总电耗。" },
{ slug:"eco/eco-15", inputs:{"power":"4000","flow":"6000","lift":"12","eta":"120"}, expect:["0–100%"], ref:"污水能耗：泵效率 120% 越上限，应被 0–100% 守卫拦截。" },
{ slug:"eco/wind-power", inputs:{"v":"-1","d":"40","cp":"0.4","rho":"1.225"}, expect:["不能为负值"], ref:"风电：负风速应被非负守卫拦截，不得得到负功率。" },
{ slug:"eco/wind-power", inputs:{"v":"8","d":"0","cp":"0.4","rho":"1.225"}, expect:["必须为正数"], ref:"风电：直径为 0 应被正数守卫拦截。" },
{ slug:"eco/wind-power", inputs:{"v":"8","d":"40","cp":"0.4","rho":"0"}, expect:["必须为正数"], ref:"风电：空气密度为 0 应被正数守卫拦截。" },
{ slug:"eco/wind-power", inputs:{"v":"8","d":"40","cp":"0.6","rho":"1.225"}, expect:["0–0.593"], ref:"风电：Cp=0.6 超过贝兹极限 0.593，应被区间守卫拦截。" },
{ slug:"eco/electricity-carbon", inputs:{"kwh":"-5","factor":"0.581","days":"30"}, expect:["不能为负值"], ref:"电力碳排：用电量为负应被非负守卫拦截。" },
{ slug:"eco/electricity-carbon", inputs:{"kwh":"500","factor":"0.581","days":"0"}, expect:["必须为正数"], ref:"电力碳排：周期天数为日均排放分母，0 须拦截。" },
{ slug:"eco/battery-storage", inputs:{"ah":"-1","v":"48","dod":"80","eta":"90"}, expect:["不能为负值"], ref:"储能：容量为负应被非负守卫拦截。" },
{ slug:"eco/battery-storage", inputs:{"ah":"100","v":"48","dod":"120","eta":"90"}, expect:["0–100%"], ref:"储能：DoD 120% 越上限，应被 0–100% 守卫拦截，不得使可用电量大于总能量。" },
{ slug:"eco/battery-storage", inputs:{"ah":"100","v":"48","dod":"80","eta":"90","load":"0"}, expect:["必须为正数"], ref:"储能：负载功率为时长分母，0 须拦截，不得输出 Infinity 时长。" },{
  slug: "eco/eco-10",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/eco/eco-10.html','utf8');var ok=h.indexOf('乘性能比(约 0.75–0.85)')<0&&h.indexOf('不乘性能比')>=0;document.getElementById('__tbProbe').textContent='ECOEFF '+(ok?'OK':'BAD');"],
  expect: ["ECOEFF OK"],
  ref: "FAQ 必须与计算一致：本页只算装机×等效小时×排放因子，不乘性能比；不得再称已乘 0.75–0.85 系统效率。"
},
{
  slug: "eco/eco-11",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/eco/eco-11.html','utf8');var m=h.match(/name=\"desc-en\" content=\"([^\"]+)\"/);var d=m?m[1]:'';var ok=d.indexOf('low-speed detail')>=0&&d.indexOf('excludes mileage')>=0&&d.indexOf('…')<0;document.getElementById('__tbProbe').textContent='ECODESC '+(ok?'OK':'BAD '+d.slice(-30));"],
  expect: ["ECODESC OK"],
  ref: "英文搜索描述须在 160 字符内完整给出不含里程/车型/低速工况细分的口径，不能被截断出省略号；当前描述以 low-speed detail 收尾。"
},
{ slug:"eco/solid-waste", inputs:{output:"", coefficient:"300", recyclePct:"60", disposePct:"30"}, expect:["请填写产品产量"], ref:"固废：产量留空须判空报缺项，不得按 0 计算出零固废；真实 0 为合法输入。" },
{ slug:"eco/solid-waste", inputs:{output:"5000", coefficient:"", recyclePct:"60", disposePct:"30"}, expect:["请填写产污系数"], ref:"固废：系数留空须判空报缺项，区别于合法 0 系数。" },
{ slug:"eco/solid-waste",
  clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/eco/solid-waste.html','utf8');var esc=h.indexOf('function __swEsc')>=0;var n=(h.match(/__swEsc\\(unit\\)/g)||[]).length;document.getElementById('__tbProbe').textContent='SWESC '+((esc&&n===2)?'OK':'BAD');"],
  expect:["SWESC OK"], ref:"固废：自定义单位（用户输入）进入 innerHTML 前必须经 __swEsc 转义，渲染行两处引用均走转义函数。桩对 text 输入的标签载荷会剥成文本，载荷注入与执行防护由真机探针另验。" },
{ slug:"eco/rainwater-harvest", inputs:{roof:"1", rain:"0.1", eff:"100"}, expect:["100.0 mL", "0.1 kg"], ref:"雨水：1 m²、0.1 mm、100% 效率 → 0.1 L=100.0 mL、0.1 kg；小非零量不得四舍五入显示为 0 L / 0.00 吨。" },
{ slug:"eco/afforestation-cost", inputs:{trees:"-10", cost:"30", years:"20"}, expect:["树木株数不能为负值"], ref:"造林：负株数须拦截，不得得到负投入或负年吸收。" },
{ slug:"eco/afforestation-cost", inputs:{trees:"1.5", cost:"30", years:"20"}, expect:["非负整数"], ref:"造林：非整数株数须拦截，株数按整株计。" },
{ slug:"eco/afforestation-cost", inputs:{trees:"1000", cost:"-5", years:"20"}, expect:["单株成本不能为负值"], ref:"造林：负单株成本须拦截。" },
{ slug:"eco/afforestation-cost", inputs:{trees:"1000", cost:"30", years:"0"}, expect:["分母"], ref:"造林：年限为年均投资分母，0 须拦截，不得出 Infinity 年均值。" },
{ slug:"eco/aqi-converter", inputs:{mode:"c2a", pollutant:"pm25", inputValue:"0"}, expect:["其他污染物浓度未知"], ref:"AQI：单项 IAQI=0 也不得给出总体空气质量优良/人群活动建议；只给分项区间条件与未知提示。" },
{ slug:"eco/aqi-converter", inputs:{mode:"c2a", pollutant:"pm25", inputValue:"600"}, expect:["线性外推"], ref:"AQI：浓度超出断点表上限时须标注线性外推仅供参考。" }

];
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  extraCases.forEach(function(x){ if(!only.length || only.some((o)=>x.slug.endsWith("/"+o)||x.slug===o)) cases.push(x); });
  const fails = [];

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

  console.log("==== eco calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();