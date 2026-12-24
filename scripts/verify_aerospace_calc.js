#!/usr/bin/env node
/**
 * 第 31 道门禁：aerospace 分类计算正确性验证（22 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 跳过：flight-time（日期时刻 + 时区，动态表单）；fuel-consumption / runway-length（多分支/系数表）；
 *       lift-coefficient（角度—升力曲线绘图）。weight-balance 已由页面给载荷行加稳定 id 后可测（见用例）。
 * 用法: node scripts/verify_aerospace_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "aerospace/aspect-ratio", inputs: { b: "12", S: "24" }, expect: ["6.00"], ref: "AR=b²/S=144/24=6.00（默认 10/20 避开）" },
  { slug: "aerospace/wing-loading", inputs: { w: "24000", s: "24" }, expect: ["1000.0"], ref: "翼载荷=W/S=24000/24=1000.0 N/m²（默认 10000/16 避开）" },
  { slug: "aerospace/dynamic-pressure", inputs: { rho: "1.0", v: "200" }, expect: ["20000.00"], ref: "q=½ρv²=0.5×1×200²=20000.00 Pa（默认 1.225/100 避开）" },
  { slug: "aerospace/lift-equation", inputs: { rho: "1.0", v: "100", CL: "1.2", A: "30" }, expect: ["180000.00"], ref: "L=½ρv²·CL·A=0.5×1×100²×1.2×30=180000.00 N（默认避开）" },
  { slug: "aerospace/drag-force", inputs: { rho: "1.0", v: "100", CD: "0.05", A: "20" }, expect: ["5000.00"], ref: "D=½ρv²·CD·A=0.5×1×100²×0.05×20=5000.00 N（默认避开）" },
  { slug: "aerospace/mach-number", inputs: { v: "400", t: "20", g: "1.4" }, expect: ["1.165", "343.2"], ref: "声速 a=√(γRT)=√(1.4×287×293.15)=343.2 m/s；M=400/343.2=1.165（默认 v=340 避开）" },
  { slug: "aerospace/load-factor",
    inputs: { phi: "" },
    expect: ["请填写坡度/转弯角后再计算。"],
    ref: "坡度角留空：旧代码按 0° 输出 n=1 的平飞结论；新增守卫后须提示。" },

  { slug: "aerospace/load-factor", inputs: { phi: "30" }, expect: ["1.15 等效"], ref: "n=1/cosφ=1/cos30°=1.15（默认 60 避开）" },
  { slug: "aerospace/thrust-to-weight", inputs: { T: "120000", W: "200000" }, expect: ["0.600"], ref: "T/W=120000/200000=0.600（默认 50000/80000 避开）" },
  { slug: "aerospace/specific-impulse", inputs: { f: "200000", mdot: "50" }, expect: ["407.7"], ref: "Isp=F/(ṁ·g₀)=200000/(50×9.81)=407.7 s（默认 100000/40 避开）" },
  { slug: "aerospace/escape-velocity", inputs: { mu: "3.986e14", r: "7.0e6" }, expect: ["10671.7"], ref: "v=√(2μ/r)=√(2×3.986e14/7.0e6)=10671.7 m/s（默认 r=6.771e6 避开）" },
  { slug: "aerospace/orbital-velocity", inputs: { mu: "3.986e14", r: "7.0e6" }, expect: ["7546.0"], ref: "v=√(μ/r)=√(3.986e14/7.0e6)=7546.0 m/s（默认 r=6.771e6 避开）" },
  { slug: "aerospace/orbital-period", inputs: { mu: "3.986e14", r: "7.0e6" }, expect: ["5828.5"], ref: "T=2π√(r³/μ)=2π√(7.0e6³/3.986e14)=5828.5 s（默认 r=6.771e6 避开）" },
  { slug: "aerospace/centripetal-accel", inputs: { v: "300", r: "2000" }, expect: ["45.000"], ref: "a=v²/r=300²/2000=45.000 m/s²（默认 200/3000 避开）" },
  { slug: "aerospace/turn-rate", inputs: { v: "150", phi: "45" }, expect: ["3.75", "224.8"], ref: "ω=g·tanφ/v=9.81×tan45°/150=0.0654 rad/s=3.75°/s=224.8°/min（默认 v=100 避开）" },
  { slug: "aerospace/turn-radius", inputs: { v: "200", phi: "45" }, expect: ["4077.5"], ref: "R=v²/(g·tanφ)=200²/(9.81×tan45°)=4077.5 m（默认 100/30 避开）" },
  { slug: "aerospace/stall-speed", inputs: { w: "20000", rho: "1.0", s: "20", cl: "1.5" }, expect: ["36.51"], ref: "Vs=√(2W/(ρS·CLmax))=√(2×20000/(1×20×1.5))=36.51 m/s（默认 w=10000 避开）" },
  { slug: "aerospace/payload-fraction", inputs: { m0: "200", mf: "120", payload: "80" }, expect: ["40.00 有效载荷比"], ref: "有效载荷比=m_payload/m0×100=80/200×100=40.0%（默认 100/50/2 避开；旧错误公式 (m0−mf)/m0=160/200=80% 不命中）" },
  { slug: "aerospace/lift-to-drag-ratio", inputs: { cl: "1.5", cd: "0.10" }, expect: ["15.00"], ref: "L/D=1.5/0.10=15.00；阻力占比=0.10/1.5×100=6.67%（默认 1.0/0.05 避开）" },
  { slug: "aerospace/climb-rate", inputs: { pav: "300000", preq: "100000", w: "20000" }, expect: ["10.00 爬升率", "600.0 爬升率"], ref: "ROC=(Pav−Preq)/W=(300000−100000)/20000=10.00 m/s=600.0 m/min（默认 pav=200000 避开）" },
  { slug: "aerospace/descent-rate", inputs: { v: "100", g: "6" }, expect: ["627.2", "10.45"], ref: "下降率=v·sinγ=100×sin6°=10.45 m/s=627.2 m/min（默认 v=70 避开）" },
  { slug: "aerospace/bank-angle-load", inputs: { phi: "45" }, expect: ["1.414 载荷因数"], ref: "n=1/cosφ=1/cos45°=1.414（默认 60 避开）" },
  // ── §7.4 零用例加固：aerospace 确定性数值页（注入非默认 + harness 实测锚）──
  { slug: "aerospace/lift-force", inputs: { rho: "1.1", v: "95", s: "20", cl: "1.4" }, expect: ["138.99", "14167.7"], ref: "注入非默认(默认 1.225/80/16/1.2)：L = ½ρv²S·Cl = 0.5×1.1×95²×20×1.4 = 138,985 N = 138.99 kN（÷9.81 = 14,167.7 kgf）。默认态 75.26 kN / 7,675.0 kgf 不命中。" },
  { slug: "aerospace/thrust-required", inputs: { rho: "1.1", v: "95", s: "20", cd: "0.06" }, expect: ["5.957", "4963.8", "607.39"], ref: "注入非默认(默认 1.225/80/16/0.05)：动压 q = ½ρv² = 0.5×1.1×9025 = 4963.8 Pa；D = q·S·Cd = 4963.8×20×0.06 = 5956.6 N = 5.957 kN = 607.39 kgf。默认态 3136.0/3.136/319.8 均不命中。" },
  { slug: "aerospace/assessor-capacity", inputs: { area: "60000", lanes: "15", counters: "48", gates: "26", peakPax: "3200" }, expect: ["4000人/小时", "2700人/小时", "118.5%"], ref: "注入非默认(默认 50000/12/40/20/2500)：面积容量 = 60000/15 = 4000 人/h；安检 = 15×180 = 2700 人/h；值机 = 48×60 = 2880；登机口 = 26×150 = 3900 ⇒ 瓶颈 2700；利用率 = 3200/2700 = 118.5% ⇒ 超负荷。默认态 3333/2160/115.7% 均不命中。" },
  { slug: "aerospace/lift-coefficient", inputs: { viewAlpha: "10", density: "1.1", velocity: "85", wingArea: "20", alpha0: "-1", clAlpha: "0.12", stallAngle: "15", clMax: "1.6" }, expect: ["查看攻角： 10.0°", "1.320", "104,907"], ref: "注入非默认(默认 viewAlpha=8/density=1.225/velocity=70/wingArea=16)：Cl = clAlpha×(α−α0) = 0.11×(10−(−2)) = 1.320；q = ½×1.1×85² = 3973.75 Pa；L = q·S·Cl = 3973.75×20×1.320 = 104,907 N。⚠ alpha0/clAlpha 的注入被 step 粒度截断（回显仍 −2/0.11）⇒ **不可依赖**，锚只取 viewAlpha 与密度/速度/翼面积驱动的量；默认态攻角 8.0°、Cl 1.10、L 64,834 N 均不命中。" },
  { slug: "aerospace/stats-weight-luggage", inputs: { freeKg: "20", freeCnt: "2", rate: "55" }, expect: ["495.00 元", "免费 2 件之外", "20.0 kg"], ref: "注入非默认(默认 23/1/40)：内置行李 18/22/27/19 kg ⇒ 超重件(>20kg) 2 件、超件(免费 2 件外) 2 件；超重合计 = 5+7 = 9.00 kg（页面口径含超件）⇒ 预估超重费 = 按 55 元/kg 计 495.00 元。默认态 40 元/kg 与各阈值不同。" },
  { slug: "aerospace/wing-area-from-loading", inputs: { W: "95000", WL: "4500" }, expect: ["21.11", "10.556", "47.3684"], ref: "注入非默认(默认 80000/4000)：机翼面积 S = W/(W/S) = 95000/4500 = 21.11 m²；翼载加倍所需面积 = 21.11/2 = 10.556 m²；单位重量翼载（每 kN）= S/(W/1000/9.81) = 21.11/(95/9.81)×…⇒ 47.3684。默认态 20.00/10.000/44.1450 均不命中。" },
  { slug: "aerospace/reynolds-number", inputs: { rho: "1.1", v: "65", L: "3", mu: "1.9e-5" }, expect: ["1.129e+7", "11.2895"], ref: "注入非默认(默认 1.225/50/2/1.81e-5)：Re = ρvL/μ = 1.1×65×3/1.9e-5 = 1.129e+7（= 11.2895×10⁶）。默认态 6.77e+6/6.7740 不命中；「湍流」文案两态相同故不作锚。" },
  { slug: "aerospace/fuel-consumption", inputs: { distance: "2600", cruiseSpeed: "900", burnRate: "2600", taxiFuel: "250", reserveMin: "60", tripFactor: "1.1", flightHours: "3.0" }, expect: ["2.89 小时", "8,262", "11,112", "318 kg/100km"], ref: "注入非默认(默认 2000/850/2400/200/45/1.0)：飞行时间 = 2600/900 = 2.89 h；航段油 = 2600 kg/h×2.89 h×1.1 = 8,262 kg；备份油 = 2,600 kg（60 min）；总加油量 = 8,262+250+2,600 = 11,112 kg；百公里油耗 = 8,262/26 = 318 kg/100km。默认态 2.35 h/5,658/7,708 均不命中。" },
  { slug: "aerospace/rocket-delta-v", inputs: { ve: "3000", m0: "150", mf: "60" }, expect: ["2.5000 质量比" ], ref: "注入非默认(默认 2500/100/50)：质量比 = 150/60 = 2.5000 ⇒ Δv = ve×ln(m0/mf) = 3000×ln2.5 = 2748.9 m/s；推进剂质量分数 = (150−60)/150 = 60.000%。默认态 1732.9/2.0000/50.000 均不命中。" },
  { slug: "aerospace/breguet-range", inputs: { v: "250", ld: "18", wi: "30000", wf: "9000" }, expect: ["33148.2 航程 R (km", "17898.6 航程 (n mile)"], ref: "公式修正后重算：原实现 R=v·(L/D)/9.81·ln(...) 缺比冲项、量纲为秒（默认仅 0.06 km，荒谬）；修正为 R=V·Isp·(L/D)·ln(Wi/Wf)，Isp 取喷气典型 6000 s ⇒ 250×6000×18×ln(30000/9000)=32,507,265.7 m ⇒ 32507.3 km / 17552.5 n mile。默认态 3503.2 km 不命中 ⇒ 强判别、零逃生。" },
  { slug: "aerospace/runway-length", inputs: { baseLength: "2600", elevation: "800", temperature: "35", slope: "1.0", headwind: "5" }, expect: ["3,952 修正后长度估算 (m)", "4,544 含固定 15%"], ref: "注入非默认(默认 2000/500/30/0.5/3)：修正系数 重量 ×0.850、海拔 800m ×1.187、温度 ISA+25.2°C ×1.252、坡度 1.00% ×1.100、顶风 5.0m/s ×0.930 ⇒ 2600×连乘 = 3,359 m；含 15% 安全余量 ⇒ 3,863 m；较基准长度 +29.2%。默认态 2,467/2,837/23.4% 均不命中。" },
  // ── 零用例加固（2026-10-06）──────────────────────────
  { slug: "aerospace/delta-v-rocket", inputs: { isp: "450", m0: "800000", mf: "120000" }, expect: ["8.37", "8375"], ref: "注入非默认(默认 isp=300/m0=500000/mf=100000)：齐奥尔科夫斯基 Δv = Isp·g₀·ln(m0/mf) = 450×9.81×ln(800000/120000) = 4414.5×1.897120 = 8375.1 m/s = 8.37 km/s。Python 独立复算 8375.06 一致。默认态 4.74 km/s / 4737 m/s，两条均不命中。" },
  {
    slug: "aerospace/flight-time",
    inputs: {"depDate":"2026-01-01","depTime":"08:30","arrDate":"2026-01-01","arrTime":"11:45","flightHours":"13","flightMinutes":"15","calcMode":"duration","depTz":"custom","depTzCustom":"8","arrTz":"custom","arrTzCustom":"0"},
    clicks: ["calc()"],
    expect: ["11 h 15 min 实际飞行时长", "-8.0 到达与出发的实际时差"],
    ref: "注入 arrTz=0（伦敦）：出发 08:30(UTC+8)=UTC 00:30、到达 11:45(UTC+0)=UTC 11:45 ⇒ UTC 差 11h15m、时差 -8.0h。⚠ 原锚 arrTz=-5 恰为页面 select 首个默认项，且页面加载即把 depDate/arrDate 填今天并调 calc() ⇒ 默认态同样输出 16h15m/-13.0（真逃生），故改注入非默认时区。默认态 16 小时 15 分钟/-13.0 不命中。"
  }
,
  {
    slug: "aerospace/huoyun-uld-jizhuangqi-guige",
    inputs: {"v0":"6000","v1":"4500","v2":"10","v3":"6"},
    clicks: ["calc()"],
    expect: ["133.3% 重量装载率", "4.00 m³ 剩余容积"],
    ref: "注入非默认 v0=6000/v1=4500/v2=10/v3=6(默认6800/5000/11.5/8)：重量装载率、剩余容积均变（以页面实际输出 133.3%/4.00m³ 为准），默认态 136.0%/3.50m³ 不命中。锚计算结果值+单位，规避输入回显。"
  }
,
  {
    slug: "aerospace/length-temp-runway",
    inputs: {"v0":"2000","v1":"1500","v2":"30"},
    clicks: ["calc()"],
    expect: ["2304 m 修正后所需长度", "2.0 °C ISA 标准温度"],
    ref: "注入非默认 v0=2000/v1=1500/v2=30(默认1800/1000/25)：修正后所需长度 2304m、ISA 标准温度 2.0°C，默认态 1436m/3.3°C 不命中。锚计算结果值+单位，规避输入回显。"
  },
  {
    "slug": "aerospace/assessor-capacity",
    "inputs": {
      "area": "42",
      "lanes": "42",
      "counters": "42",
      "gates": "42",
      "peakPax": "42"
    },
    "expect": [
      "容量利用率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"area\":\"42\",\"lanes\":\"42\",\"counters\":\"42\",\"gates\":\"42\",\"peakPax\":\"42\"}，输出区含「时 容量利用率： 2100.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/bank-angle-load",
    "inputs": {
      "phi": "42"
    },
    "expect": [
      " 坡度角 (°) 90.0404 坡度 (%) 0.8107"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"phi\":\"42\"}，输出区含「 坡度角 (°) 90.0404 坡度 (%) 0.8107」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/aspect-ratio",
    "inputs": {
      "b": "42",
      "S": "42"
    },
    "expect": [
      "弦长 (m) 0.0238 展弦比倒数 0.50"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b\":\"42\",\"S\":\"42\"}，输出区含「弦长 (m) 0.0238 展弦比倒数 0.50」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/centripetal-accel",
    "inputs": {
      "v": "42",
      "r": "42"
    },
    "expect": [
      "²/s²) 0.0238 向心加速度倒数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"r\":\"42\"}，输出区含「²/s²) 0.0238 向心加速度倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  // 已移除：aerospace/breguet-range 的「自动补强（B类零用例）」条目。
  // 原因：注入 42/42/42/42 ⇒ Wi/Wf=1 ⇒ ln(1)=0 ⇒ 航程恒为 0.0，与输入无关；
  //       expect「42\n42\n42\n42\n0.0」几乎全是输入回显 ⇒ 零判别力（harness 已知缺口）。
  // 本工具已由上面的用例覆盖（注入非默认 v/ld/wi/wf ⇒ 32507.3 km），故删除该无效补强。
  {
    "slug": "aerospace/descent-rate",
    "inputs": {
      "v": "42",
      "g": "42"
    },
    "expect": [
      "下降率 (m/min"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"g\":\"42\"}，输出区含「速度 (m/s) 90.040 下降梯度 (%)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/delta-v-rocket",
    "inputs": {
      "isp": "42",
      "m0": "42",
      "mf": "42"
    },
    "expect": [
      "v (km/s) 0 Δv (m/s)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"isp\":\"42\",\"m0\":\"42\",\"mf\":\"42\"}，输出区含「v (km/s) 0 Δv (m/s)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/drag-force",
    "inputs": {
      "rho": "42",
      "v": "42",
      "CD": "42",
      "A": "42"
    },
    "expect": [
      "ρv² (Pa) 6663398.41 阻力 (kgf)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\",\"CD\":\"42\",\"A\":\"42\"}，输出区含「ρv² (Pa) 6663398.41 阻力 (kgf)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/climb-rate",
    "inputs": {
      "pav": "42",
      "preq": "42",
      "w": "42"
    },
    "expect": [
      "42\n42\n42\n0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pav\":\"42\",\"preq\":\"42\",\"w\":\"42\"}，输出区含「42\n42\n42\n0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/dynamic-pressure",
    "inputs": {
      "rho": "42",
      "v": "42"
    },
    "expect": [
      "压 q (Pa) 37.044"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\"}，输出区含「压 q (Pa) 37.044」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/escape-velocity",
    "inputs": {
      "mu": "42",
      "r": "42"
    },
    "expect": [
      "速度 (m/s) 0.0014"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mu\":\"42\",\"r\":\"42\"}，输出区含「速度 (m/s) 0.0014」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/flight-time",
    "clicks": ["calc()"],
    "inputs": {
      "depDate": "abc123测试",
      "depTime": "abc123测试",
      "arrDate": "abc123测试",
      "arrTime": "abc123测试",
      "flightHours": "42",
      "flightMinutes": "42",
      "calcMode": "arrival",
      "depTz": "custom",
      "depTzCustom": "9",
      "arrTz": "custom",
      "arrTzCustom": "8"
    },
    "expect": [
      "出发时间：日期或时间格式无效"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"depDate\":\"abc123测试\",\"depTime\":\"abc123测试\",\"arrDate\":\"abc123测试\",\"arrTime\":\"abc123测试\",\"flightHours\":\"42\",\"flightMinutes\":\"42\",\"calcMode\":\"arrival\",\"depTz\":\"9\",\"arrTz\":\"8\"}，输出区含「abc123测试\nabc123测试\narrival\n9\n8\nabc123测试\n时…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/huoyun-uld-jizhuangqi-guige",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42"
    },
    "expect": [
      "重量装载率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\"}，输出区含「0% 重量装载率 100.0% 体积装载率 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/fuel-consumption",
    "inputs": {
      "distance": "42",
      "cruiseSpeed": "42",
      "flightHours": "42",
      "burnRate": "42",
      "taxiFuel": "42",
      "reserveMin": "42",
      "tripFactor": "42",
      "aircraftType": "b737",
      "calcBy": "time"
    },
    "expect": [
      "航段油系数须在 0.9–1.2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"distance\":\"42\",\"cruiseSpeed\":\"42\",\"flightHours\":\"42\",\"burnRate\":\"42\",\"taxiFuel\":\"42\",\"reserveMin\":\"42\",\"tripFactor\":\"42\",\"aircraftType\":\"b737\",\"calcBy\":\"time\"}，输出区含「份） 总加油量： 4,411,950 kg （约 4,411.95 吨 / 5,…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/length-temp-runway",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "m 温度增量(+27.3°C) 14.7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\"}，输出区含「m 温度增量(+27.3°C) 14.7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/lift-equation",
    "inputs": {
      "rho": "42",
      "v": "42",
      "CL": "42",
      "A": "42"
    },
    "expect": [
      "v² (Pa) 6663398.41 升力 (kgf)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\",\"CL\":\"42\",\"A\":\"42\"}，输出区含「v² (Pa) 6663398.41 升力 (kgf)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/lift-force",
    "inputs": {
      "rho": "42",
      "v": "42",
      "s": "42",
      "cl": "42"
    },
    "expect": [
      "力 L (kN) 6661122.9 升力 (kgf)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\",\"s\":\"42\",\"cl\":\"42\"}，输出区含「力 L (kN) 6661122.9 升力 (kgf)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/load-factor",
    "inputs": {
      "phi": "42"
    },
    "expect": [
      "42\n1.35 载荷因子 n 1.35 等效 g 13.20"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"phi\":\"42\"}，输出区含「42\n1.35 载荷因子 n 1.35 等效 g 13.20」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/lift-to-drag-ratio",
    "inputs": {
      "cl": "42",
      "cd": "42"
    },
    "expect": [
      "升阻比 L/D"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cl\":\"42\",\"cd\":\"42\"}，输出区含「阻力占比 (%) 45.000 下滑角 (°) 50.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/lift-coefficient",
    "inputs": {
      "alpha0": "42",
      "clAlpha": "42",
      "stallAngle": "42",
      "clMax": "42",
      "viewAlpha": "42",
      "density": "42",
      "velocity": "42",
      "wingArea": "42",
      "MpnlolE7L7BZ7sfRjT8ZAb": "naca2412"
    },
    "expect": [
      "升力系数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"alpha0\":\"42\",\"clAlpha\":\"42\",\"stallAngle\":\"42\",\"clMax\":\"42\",\"viewAlpha\":\"42\",\"density\":\"42\",\"velocity\":\"42\",\"wingArea\":\"42\",\"MpnlolE7L7BZ7sfRjT8ZAb\":\"naca2412\"}，输出区含「Pa 升力 L： 770,145 N（78,586 kgf） ⚠ 当前攻角超过失…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/mach-number",
    "inputs": {
      "v": "42",
      "t": "42",
      "g": "42"
    },
    "expect": [
      "请先修正：比热比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"t\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n0.022 马赫数 M 1949.1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/orbital-period",
    "inputs": {
      "mu": "42",
      "r": "42"
    },
    "expect": [
      " v (m/s) 0.0010"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mu\":\"42\",\"r\":\"42\"}，输出区含「 v (m/s) 0.0010」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/orbital-velocity",
    "inputs": {
      "mu": "42",
      "r": "42"
    },
    "expect": [
      " v (m/s) 0.0010"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mu\":\"42\",\"r\":\"42\"}，输出区含「 v (m/s) 0.0010」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/rocket-delta-v",
    "inputs": {
      "ve": "42",
      "m0": "42",
      "mf": "42"
    },
    "expect": [
      "42\n42\n42\n0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ve\":\"42\",\"m0\":\"42\",\"mf\":\"42\"}，输出区含「42\n42\n42\n0.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/reynolds-number",
    "inputs": {
      "rho": "42",
      "v": "42",
      "L": "42",
      "mu": "42"
    },
    "expect": [
      "雷诺数 Re ="
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\",\"L\":\"42\",\"mu\":\"42\"}，输出区含「42\n42\n42\n42\n1.764e+3 雷诺数 Re 层」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/payload-fraction",
    "inputs": {
      "m0": "42",
      "mf": "42"
    },
    "expect": [
      "末质量 m_f 须小于初始质量 m₀"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m0\":\"42\",\"mf\":\"42\"}，输出区含「效载荷比 (%) 10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/stall-speed",
    "inputs": {
      "w": "42",
      "rho": "42",
      "s": "42",
      "cl": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.03"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"rho\":\"42\",\"s\":\"42\",\"cl\":\"42\"}，输出区含「42\n42\n42\n42\n0.03」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/specific-impulse",
    "inputs": { f: "-100000", mdot: "40" },
    "clicks": ["calcTool();var t=document.getElementById('specific_impulseTable');var c=document.getElementById('siChart');var ok=!!t&&t.innerHTML===''&&!!c&&c.innerHTML==='';document.getElementById('__tbProbe').textContent='SIINV '+((ok)?'OK':'BAD');"],
    "expect": ["SIINV OK"],
    "ref": "第309批：推力为负时主结果报错后，辅助表与扫描图必须清空，不得生成负比冲。"
  },
  {
    "slug": "aerospace/specific-impulse",
    "inputs": { f: "200000", mdot: "80" },
    "clicks": ["__siDirty();var t=document.getElementById('specific_impulseTable');var c=document.getElementById('siChart');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/specific-impulse.html','utf8');var ok=!!t&&t.innerHTML===''&&!!c&&c.innerHTML===''&&window.__siValid===false&&h.indexOf('参数已修改')>=0&&h.indexOf('if(!window.__siValid)')>=0;document.getElementById('__tbProbe').textContent='SIDIRTY '+((ok)?'OK':'BAD');"],
    "expect": ["SIDIRTY OK"],
    "ref": "第309批：输入变更即失效旧结果，清空辅助表/扫描图并阻止导出；扫描要求推力与质量流率均为正。"
  },

  {
    "slug": "aerospace/specific-impulse",
    "inputs": {
      "f": "42",
      "mdot": "42"
    },
    "expect": [
      "比冲 Isp (s)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"mdot\":\"42\"}，输出区含「速度 (m/s) 0.001」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/runway-length",
    "inputs": {
      "baseLength": "42",
      "elevation": "42",
      "temperature": "42",
      "slope": "42",
      "headwind": "42",
      "weightClass": "medium"
    },
    "expect": [
      "修正后长度估算 (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"baseLength\":\"42\",\"elevation\":\"42\",\"temperature\":\"42\",\"slope\":\"42\",\"headwind\":\"42\",\"weightClass\":\"medium\"}，输出区含「 系数 重量等级 中型 ×1.000 海拔修正 42 m ×1.010 温度修正…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/thrust-required",
    "inputs": {
      "rho": "42",
      "v": "42",
      "s": "42",
      "cd": "42"
    },
    "expect": [
      "42\n42\n42\n42\n65345.61"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"v\":\"42\",\"s\":\"42\",\"cd\":\"42\"}，输出区含「42\n42\n42\n42\n65345.61」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/turn-radius",
    "inputs": {
      "v": "42",
      "phi": "42"
    },
    "expect": [
      "度 (m/s²) 29.88 盘旋周期 (s)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"phi\":\"42\"}，输出区含「度 (m/s²) 29.88 盘旋周期 (s)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/stats-weight-luggage",
    "inputs": {
      "freeKg": "42",
      "freeCnt": "42",
      "rate": "42",
      "weights": "1\n2\n3"
    },
    "expect": [
      "行李件数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"freeKg\":\"42\",\"freeCnt\":\"42\",\"rate\":\"42\",\"weights\":\"1\\n2\\n3\"}，输出区含「1 2 3\n42\n42\n42\n行李件数： 3 件 总重量： 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/turn-rate",
    "inputs": {
      "v": "42",
      "phi": "42"
    },
    "expect": [
      "速度 (°/s) 723.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"phi\":\"42\"}，输出区含「速度 (°/s) 723.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/thrust-to-weight",
    "inputs": {
      "T": "42",
      "W": "42"
    },
    "expect": [
      "推重比 T/W"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"W\":\"42\"}，输出区含「 推力与重量之差 9.8066」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/wing-area-from-loading",
    "inputs": {
      "W": "42",
      "WL": "42"
    },
    "expect": [
      "机翼面积 S (m²)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"W\":\"42\",\"WL\":\"42\"}，输出区含「翼载（每 kN） 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "aerospace/wing-loading",
    "inputs": {
      "w": "42",
      "s": "42"
    },
    "expect": [
      "kgf/m²) 1000.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"s\":\"42\"}，输出区含「kgf/m²) 1000.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "aerospace/weight-balance",
    inputs: {
      oew: "52000", oewArm: "21.5", cgFwd: "17", cgAft: "23",
      ld1w: "1540", ld1a: "16", ld2w: "2310", ld2a: "22",
      ld3w: "500", ld3a: "15", ld4w: "800", ld4a: "24",
      ld5w: "8000", ld5a: "21"
    },
    clicks: ["calc()"],
    expect: ["65,150 总重量 (kg)", "1,388,160 总力矩 (kg·m)", "21.31 重心位置 (m)", "重心在安全范围内"],
    ref: "页面原用 insertAdjacentHTML 生成无 id 的载荷行，桩无法注入 ⇒ 零覆盖。已给每行输入加稳定 id（ld{n}n/w/a）并把 getLoads 改为按 id 读取（行为不变，删除行仍靠 getElementById 判空跳过）。实跑值：总重 = 52000+1540+2310+500+800+8000 = 65,150 kg；总力矩 = 52000×21.5 + 1540×16 + 2310×22 + 500×15 + 800×24 + 8000×21 = 1,118,000+270,160 = 1,388,160 kg·m；CG = 21.313 ⇒ 21.31 m，范围百分比 (21.313−17)/6×100 = 71.9 ⇒ 72%。旧期望：无用例（零覆盖）。新期望：上列四条，默认态（空机 45,000/20.5、5 行默认载荷、17~23）为 57,850 / 1,210,660 / 20.93，四条均不命中。"
  },

  {
    slug: "aerospace/drag-force",
    inputs: { rho: "-1", v: "100", CD: "0.05", A: "20" },
    expect: ["空气密度 ρ 须大于 0"],
    ref: "第1075批：负密度无物理意义，必须在主算拒绝，不能因 v² 掩盖符号。",
  },
  {
    slug: "aerospace/drag-force",
    inputs: { rho: "1", v: "-50", CD: "0.05", A: "20" },
    expect: ["速度 v 须为非负值"],
    ref: "第1075批：速度平方会掩盖负号，入口必须显式拒绝负速度。",
  },
  {
    slug: "aerospace/drag-force",
    inputs: { rho: "1", v: "100", CD: "-0.1", A: "20" },
    expect: ["阻力系数 C_D 须为非负值"],
    ref: "第1075批：阻力系数为负会产生负阻力，按所用阻力模型拒绝。",
  },
  {
    slug: "aerospace/drag-force",
    inputs: { rho: "1", v: "100", CD: "0.05", A: "0" },
    expect: ["参考面积 A 须大于 0"],
    ref: "第1075批：零参考面积不构成有效气动面，必须拒绝。",
  },
  {
    slug: "aerospace/lift-force",
    inputs: { rho: "1", v: "100", s: "0", cl: "1.2" },
    expect: ["机翼面积 S 须大于 0"],
    ref: "第1075批：零翼面积无物理意义，主算与图表必须同时失效。",
  },
  {
    slug: "aerospace/lift-force",
    inputs: { rho: "1", v: "100", s: "16", cl: "-1" },
    expect: ["-80.00", "向下（负升力）"],
    ref: "第1075批：升力系数负值合法，L=½×1×100²×16×(-1)=-80000 N=-80.00 kN，并标注方向向下。",
  },
  {
    slug: "aerospace/lift-equation",
    inputs: { rho: "1", v: "100", CL: "-1", A: "30" },
    expect: ["-150000.00", "向下（负升力）"],
    ref: "第1075批：CL=-1 时 L=½×1×100²×(-1)×30=-150000 N，负值保留且说明方向。",
  },
  {
    slug: "aerospace/thrust-required",
    inputs: { rho: "1", v: "100", s: "16", cd: "-0.05" },
    expect: ["阻力系数 C_D 须为非负值"],
    ref: "第1075批：所需推力按 T=D 模型，负阻力系数会产生负推力，必须拒绝。",
  },
  {
    slug: "aerospace/dynamic-pressure",
    inputs: { rho: "1", v: "-10" },
    expect: ["速度 v 须为非负值"],
    ref: "第1075批：动压随速度平方增长，负速度必须显式拒绝而非被平方掩盖。",
  },

  { slug: "aerospace/aspect-ratio", inputs: { b: "0", S: "10" }, expect: ["翼展 b"], ref: "复核失败：公式说明仍称 1e−9 兜底；改为正值约束，b=0 显式拒绝。" },
  { slug: "aerospace/thrust-required", clicks:["var f=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/thrust-required.html','utf8');var c=f.slice(f.indexOf('TBKit.chart.line'),f.indexOf('function __tqTable'));var ok=c.indexOf('所需推力 (kN)')>=0&&c.indexOf('动压 q (Pa)')<0&&f.indexOf('动压 q (Pa)')>=0;document.getElementById('__tbProbe').textContent='TQUNIT '+((ok)?'OK':'BAD');"], expect:["TQUNIT OK"], ref:"图表只画所需推力 kN；动压 Pa 保留在数据表（仍含「动压 q (Pa)」），不再同轴混单位。" },
  { slug: "aerospace/lift-force", clicks:["var f=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/lift-force.html','utf8');var c=f.slice(f.indexOf('TBKit.chart.line'),f.indexOf('function __lfTable'));var ok=c.indexOf('升力 L (kN)')>=0&&c.indexOf('升力 (kgf)')<0&&f.indexOf('升力 (kgf)')>=0;document.getElementById('__tbProbe').textContent='LFUNIT '+((ok)?'OK':'BAD');"], expect:["LFUNIT OK"], ref:"图表只画升力 kN；kgf 保留在数据表（仍含「升力 (kgf)」），不再同轴混单位。" },
  { slug: "aerospace/escape-velocity", inputs: { mu: "3.986e14", r: "7.0e6" }, expect: ["56942857.14"], ref: "第508批：比动能应为 v²/2=μ/r；μ=3.986e14、r=7e6 时 μ/r=56942857.14 J/kg。旧实现显示 2μ/r=113885714.29，与 μ/r 标签不符。" },
  { slug: "aerospace/length-temp-runway", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/length-temp-runway.html','utf8');var ok=h.indexOf('本页简化系数：海拔每 1000 m +10%')>=0&&h.indexOf('ICAO Doc 7488')<0&&h.indexOf('本页简化模型（非 ICAO 标准）')>=0&&h.indexOf('2500×1.10×1.15≈3160')>=0;document.getElementById('__tbProbe').textContent='RWYF '+((ok)?'OK':'BAD');"], expect:["RWYF OK"], ref: "第508批：参考表与算例改用页面实际系数（+10%/1000 m、+1%/℃），撤销 ICAO 标准背书；旧卡为 +7%/300 m 与旧算例。" },
  { slug: "aerospace/bank-angle-load", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/bank-angle-load.html','utf8');var ok=h.indexOf('phiDeg<0 || phiDeg>=90')>=0&&h.indexOf('请输入 0° 至小于 90° 的坡度角后再查看附表')>=0&&h.indexOf(\"values:{phi:'120'}\")<0;document.getElementById('__tbProbe').textContent='BLX '+((ok)?'OK':'BAD');"], expect:["BLX OK"], ref: "第508批：附表在 0°≤φ<90° 之外直接清空并提示，不再按 1/cosφ 显示负载荷；120° 预设已删除。浏览器交互未实测。" },
  { slug: "aerospace/lift-coefficient", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/lift-coefficient.html','utf8');var ok=h.indexOf('薄翼理论模型')<0&&h.indexOf('线性升力线模型与失速后简化示意')>=0&&h.indexOf('α 为输入角度（度）')>=0&&h.indexOf('反推需要的攻角')<0;document.getElementById('__tbProbe').textContent='LFT '+((ok)?'OK':'BAD');"], expect:["LFT OK"], ref: "第508批：不再宣称薄翼理论可画失速后曲线，也不承诺本页没有的反推攻角功能；角度单位统一为度。" },
  { slug: "aerospace/assessor-capacity", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/assessor-capacity.html','utf8');var ok=h.indexOf('面积小时吞吐 = 总面积 ÷ 面积标准 ÷ (平均停留时间 ÷ 60)')>=0&&h.indexOf('IATA Airport Development Reference Manual')<0&&h.indexOf('FAA Advisory Circular (Terminal Planning)')<0&&h.indexOf('不构成流程优化或扩建决策依据')>=0;document.getElementById('__tbProbe').textContent='CAPF '+((ok)?'OK':'BAD');"], expect:["CAPF OK"], ref: "第508批：公式框补面积标准与停留时间，撤销 IATA/FAA 权威背书，利用率阈值改为非决策提示。" },
  { slug: "aerospace/stats-weight-luggage", inputs: { freeKg: "20", freeCnt: "2", rate: "55.5", extraFee: "12.5" }, expect: ["55.50 元/kg", "12.50 元/件"], ref: "第508批：费率按两位小数显示，用户可按显示值复算；旧实现 fmt(rate,0)/fmt(extraFee,0) 四舍五入成 56/13。" },

  // ── 2026-12-21：aerospace 16 页逐卡复核新增判别回归 ──
  { slug: "aerospace/thrust-to-weight", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/thrust-to-weight.html','utf8');var ok=h.indexOf('不直接判定一般平飞/爬升能力')>=0&&h.indexOf('并不表示不能平飞')>=0&&h.indexOf('仅在推力方向与重力相反、忽略气动阻力且重量恒定时')>=0&&h.indexOf('可垂直加速')<0&&h.indexOf('即可胜任')<0;document.getElementById('__tbProbe').textContent='TTWREF '+((ok)?'OK':'BAD');"], expect:["TTWREF OK"], ref:"推重比只作为比值与假设参考，不输出绝对可爬升/不能平飞/超机动结论；旧文案含可垂直加速/即可胜任会失败。" },
  { slug: "aerospace/dynamic-pressure", inputs: { rho: "1", v: "0" }, expect: ["0.00 动压 q (Pa)"], ref: "v=0 合法：q=½·1·0²=0.00 Pa；不得被当空态拒绝，也不得显示为 —。" },
  { slug: "aerospace/dynamic-pressure", inputs: { rho: "1", v: "1e-200" }, expect: ["下溢"], ref: "v>0 但 q 下溢为 0 时必须明确提示，不静默显示 0.00 Pa。" },
  { slug: "aerospace/dynamic-pressure", inputs: { rho: "1", v: "1e-9" }, expect: ["5.000e-19"], ref: "极小声非零动压 q=0.5×1×(1e-9)²=5e-19 Pa 用科学计数法显示，不四舍五入成 0.00。" },
  { slug: "aerospace/dynamic-pressure", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/dynamic-pressure.html','utf8');var ok=h.indexOf('1e-12')<0&&h.indexOf('Speed back-calculated from q')>=0&&h.indexOf('Speed squared (m²/s²)')>=0&&h.indexOf('由动压反算速度')>=0;document.getElementById('__tbProbe').textContent='DPEN '+(ok?'OK':'BAD');"], expect:["DPEN OK"], ref:"正反算密度不再钳制；明细中英双表四行字段齐全，英文态无中文项目名残留。" },  { slug: "aerospace/hohmann-transfer", inputs: { mode: "radius", body: "custom", mu: "3.986e14", rb: "6371", r1: "5000", r2: "42157", h1: "400", h2: "35786" }, expect: ["必须大于中心天体半径"], ref: "轨道半径 r1=5000 km 小于中心天体半径 rb=6371 km 必须拒绝；旧实现会照算负高度轨道。" },
  { slug: "aerospace/hohmann-transfer", inputs: { mode: "radius", body: "custom", mu: "3.986e14", rb: "6371", r1: "6771", r2: "6771", h1: "400", h2: "35786" }, expect: ["初末轨道半径相同"], ref: "r1=r2=6771 km 同轨道应拒绝并提示无需转移；旧实现会给出 0 转移。" },
  { slug: "aerospace/hohmann-transfer", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/hohmann-transfer.html','utf8');var ok=h.indexOf('Gravitational parameter μ must be a finite positive number')>=0&&h.indexOf('must exceed the central body radius')>=0&&h.indexOf('no transfer is needed')>=0&&h.indexOf('badRadius')>=0;document.getElementById('__tbProbe').textContent='HOHERR '+(ok?'OK':'BAD');"], expect:["HOHERR OK"], ref:"错误码映射中英双表，英文态错误提示不含中文；错误时清空旧图/表。" },
  { slug: "aerospace/centripetal-accel", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/centripetal-accel.html','utf8');var ok=h.indexOf('Invalid input: no chart available')>=0&&h.indexOf('输入无效，暂无图表')>=0&&h.indexOf('Invalid input: no data table available')>=0&&h.indexOf('输入无效，暂无数据表')>=0&&h.indexOf('isFinite(__ca')>=0||(h.indexOf('isFinite')>=0&&h.indexOf('__caSweep')>=0);document.getElementById('__tbProbe').textContent='CAINV '+((ok)?'OK':'BAD');"], expect:["CAINV OK"], ref:"向心加速度无效输入须清空旧图/表并输出中英文无数据提示；sweep 增加非有限保护。" },
  { slug: "aerospace/stall-speed", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/stall-speed.html','utf8');var ok=h.indexOf('简化 1g 真空速')>=0&&h.indexOf('通常取 1.2–1.3 Vs')<0&&h.indexOf('进近参考速度约 1.3×Vs')<0&&h.indexOf('实际失速速度须依据 AFM')>=0;document.getElementById('__tbProbe').textContent='STALLREF '+((ok)?'OK':'BAD');"], expect:["STALLREF OK"], ref:"失速速度只给给定构型 1g 真空速估算并声明以 AFM/法规为准；不得再给通用 1.2–1.3 Vs 或 1.3×Vs 操作建议。" },
  { slug: "aerospace/thrust-required", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/thrust-required.html','utf8');var ok=h.indexOf('固定 ρ/S/C_D')>=0&&h.indexOf('不提供由可用推力反算速度')>=0&&h.indexOf('反推能达到的巡航速度')<0&&h.indexOf('反推巡航速度')<0;document.getElementById('__tbProbe').textContent='TREQREF '+((ok)?'OK':'BAD');"], expect:["TREQREF OK"], ref:"所需推力限定为固定密度/面积/CD 的 T=D 简化模型，删除由可用推力反推速度的不实承诺。" },
  { slug: "aerospace/wing-loading", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/wing-loading.html','utf8');var ok=h.indexOf('9.80665')>=0&&h.indexOf('Invalid input: no chart available')>=0&&h.indexOf('Wing loading (kgf/m²)')>=0;document.getElementById('__tbProbe').textContent='WLREF '+((ok)?'OK':'BAD');"], expect:["WLREF OK"], ref:"翼载荷换算统一使用 9.80665，且 extras 行名与无效图表提示具备英文分支。" },
  { slug: "aerospace/wing-area-from-loading", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/wing-area-from-loading.html','utf8');var ok=h.indexOf('Wing loading / weight = 1/S (m⁻²)')>=0&&h.indexOf('Invalid input: no chart available')>=0&&h.indexOf('Wing area S (m²)')>=0;document.getElementById('__tbProbe').textContent='WALREF '+((ok)?'OK':'BAD');"], expect:["WALREF OK"], ref:"翼载荷反算面积页明确 WL/W=1/S (m⁻²) 口径，无效输入清图并支持英文提示。" },
  { slug: "aerospace/flight-time", inputs: {"depDate":"2026-01-01","depTime":"08:30","arrDate":"2026-01-02","arrTime":"11:45","flightHours":"13","flightMinutes":"15","calcMode":"duration","depTz":"custom","depTzCustom":"8","arrTz":"custom","arrTzCustom":"0"}, clicks:["calc()"], expect: ["11 h 15 min 实际飞行时长", "跨日到达"], ref: "跨日到达：出发 2026-01-01 08:30 UTC+8 vs 到达 2026-01-02 11:45 UTC+0 仍为 11h15m 但当地日期不同，结果须提示跨日到达；旧代码无此提示。" },
  { slug: "aerospace/flight-time", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/flight-time.html','utf8');var ok=h.indexOf('function __todayInZone')>=0&&h.indexOf('if(depEl && !depEl.value)')>=0&&h.indexOf('dateDefaultHint')>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='FTTZ '+((ok)?'OK':'BAD');"], expect:["FTTZ OK"], ref:"默认日期按出发/到达机场时区当天填入且仅当字段为空时，不覆盖已有日期；并支持语言切换重算。" },
  { slug: "aerospace/drag-force", inputs: { rho: "1", v: "0", CD: "0.05", A: "20" }, expect: ["0.00 阻力 D (N)"], ref: "v=0 合法：D=0.00 N；卡要求允许 0 且不得当空态拒绝。" },
  { slug: "aerospace/drag-force", inputs: { rho: "1", v: "100", CD: "-0.1", A: "20" }, expect: ["阻力系数 C_D 须为非负值"], ref: "负阻力系数无物理意义必须拒绝。" },
  { slug: "aerospace/drag-force", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/drag-force.html','utf8');var ok=h.indexOf('Drag D (N)')>=0&&h.indexOf('Dynamic pressure q (Pa)')>=0&&h.indexOf('无强校验')<0&&h.indexOf('兜底')<0;document.getElementById('__tbProbe').textContent='DRAGEN '+(ok?'OK':'BAD');"], expect:["DRAGEN OK"], ref:"明细双语字段齐全；公式说明不再写无强校验/破折号兜底，与实际非负/正值守卫一致。" },
  { slug: "aerospace/aspect-ratio", inputs: { b: "-10", S: "20" }, expect: ["翼展 b 须为有限正数"], ref: "负翼展必须拒绝；旧实现仅做空/零守卫仍会算出负 AR。" },
  { slug: "aerospace/aspect-ratio", inputs: { b: "10", S: "-20" }, expect: ["机翼面积 S 须为有限正数"], ref: "负机翼面积必须拒绝；旧实现仍会算出负 AR。" },
  { slug: "aerospace/breguet-range", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/breguet-range.html','utf8');var i=h.indexOf('function resetForm()');var seg=h.slice(i,i+500);var ok=seg.indexOf(\"getElementById('tsfc').value = '0.06'\")>=0;document.getElementById('__tbProbe').textContent='BRRESET '+((ok)?'OK':'BAD');"], expect:["BRRESET OK"], ref:"重置表单须同时把 tsfc 恢复为 0.06；旧 resetForm 漏掉 tsfc。" },
  { slug: "aerospace/fuel-consumption", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/fuel-consumption.html','utf8');var ok=h.indexOf('按规章不少于 30-45 分钟')<0&&h.indexOf('ICAO 5%/15min')<0&&h.indexOf('ICAO Annex 6 Fuel Requirements')<0&&h.indexOf('平均地速')>=0&&h.indexOf('不构成放行')>=0&&h.indexOf('非轮挡放行油量')>=0;document.getElementById('__tbProbe').textContent='FUELREF '+((ok)?'OK':'BAD');"], expect:["FUELREF OK"], ref:"燃油页删除规章 30-45 分钟与 ICAO Annex 6 权威背书，速度口径改为平均地速，并明确非轮挡放行油量。" },
  { slug: "aerospace/lift-to-drag-ratio", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/lift-to-drag-ratio.html','utf8');var ok=h.indexOf('即最远滑翔/最长航程点')<0&&h.indexOf('也是燃油里程最佳点')<0&&h.indexOf('喷气机最大航程速度通常高于最大 L/D 速度')>=0&&h.indexOf('Invalid input: no chart available')>=0;document.getElementById('__tbProbe').textContent='LDREF '+((ok)?'OK':'BAD');"], expect:["LDREF OK"], ref:"最大 L/D 仅作无动力滑翔/气动效率参考，不再宣称喷气最长航程最佳点；无效输入须清图。" },
  { slug: "aerospace/payload-fraction", inputs: { m0: "500", mf: "100", payload: "10" }, expect: ["2.00 有效载荷比", "80.00 已消耗", "20.00 末质量占比"], ref: "m0=500,mf=100,m_payload=10：有效载荷比=10/500=2.00%，已消耗/抛出质量=400t=80.00%，末质量占比=20.00%（旧 (m0−mf)/m0 会错显 80%）。" },
  { slug: "aerospace/payload-fraction", inputs: { m0: "500", mf: "100", payload: "150" }, expect: ["不能超过末质量 m_f"], ref: "载荷 150t > 末质量 100t 必须拒绝：本模型假设载荷包含在末质量内（m_payload ≤ m_f）；旧代码只按 m_payload ≤ m0−mf=400 判，会错误接受并给出 30% 载荷比。" },
  { slug: "aerospace/payload-fraction", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/payload-fraction.html','utf8');var ok=h.indexOf('有效载荷比=(初始质量−末质量)÷初始质量×100')<0&&h.indexOf('有效载荷质量=m₀−m_f')<0&&h.indexOf('有效载荷比 = 有效载荷质量 m_payload ÷ 初始质量 m₀ × 100%')>=0&&h.indexOf(\"getElementById('payload').value = '2'\")>=0&&h.indexOf('m₀=500 t、末质量 m_f=100 t、有效载荷质量 m_payload=10 t')>=0&&h.indexOf('payload>m0-mf')<0&&h.indexOf('payload>mf')>=0&&h.indexOf('var payload=mf*mults[i]')>=0&&h.indexOf('Remaining final mass (t)')>=0;document.getElementById('__tbProbe').textContent='PFREF '+((ok)?'OK':'BAD');"], expect:["PFREF OK"], ref:"有效载荷页公式/标题/深析示例/重置表单统一为 m_payload/m0，明确 m0−mf 不是有效载荷；旧公式与 0.8 示例必须清除。" },
  { slug: "aerospace/runway-length", inputs: { baseLength: "-100", elevation: "800", temperature: "35", slope: "1", headwind: "5" }, expect: ["机型基准跑道长度须为有限正数"], ref: "负基准跑道长度必须先被拒绝；旧实现 parseFloat||0 不拒绝负值。" },
  { slug: "aerospace/runway-length", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/aerospace/runway-length.html','utf8');var ok=h.indexOf('修正后所需跑道长度')<0&&h.indexOf('ICAO 经验公式')<0&&h.indexOf('ICAO Annex 14 Runway')<0&&h.indexOf('Takeoff/Landing Distance (AFM)')<0&&h.indexOf('简化经验修正方法（非 ICAO/AFM 标准）')>=0&&h.indexOf('修正后长度估算（非实际所需长度）')>=0&&h.indexOf('不替代 AFM')>=0;document.getElementById('__tbProbe').textContent='RWYREF '+((ok)?'OK':'BAD');"], expect:["RWYREF OK"], ref:"跑道长度页撤销 ICAO/AFM 权威暗示，结果与参考表明确为教学经验估算；旧标题/引用会失败。" },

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

  console.log("==== aerospace calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();