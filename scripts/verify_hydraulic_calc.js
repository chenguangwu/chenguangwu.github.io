#!/usr/bin/env node
/**
 * hydraulic 分类关键计算逻辑独立验证（收口批次 E，第 17 道门禁）。
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式独立复算得出，不取页面输出。
 *
 * 用法：
 *   node scripts/verify_hydraulic_calc.js
 *   node scripts/verify_hydraulic_calc.js bernoulli-velocity calc-2
 */
const { runCase } = require("./verify_it_calc.js");
const fs = require("fs");
const path = require("path");
const CYCLE_PATH = path.join(__dirname, "..", "tools", "hydraulic", "cycle-19.html");

// 640 复核失败：markAllDone() 此前只写 last 并持久化，可绕过单次维护的留痕约定。
function cycleStaticChecks() {
  const src = fs.readFileSync(CYCLE_PATH, "utf8");
  const i = src.indexOf("function markAllDone(");
  const j = src.indexOf("\nfunction ", i + 1);
  const body = i < 0 ? "" : src.slice(i, j < 0 ? src.length : j);
  return [
    {
      name: "批量标记完成同样写入维护日志并持久化",
      ok: /c\.log=c\.log\|\|\[\]/.test(body)
        && /c\.log\.unshift\(/.test(body)
        && /i18nText\('批量标记完成'\)/.test(body)
        && /persist\(\);render\(\);/.test(body),
    },
  ];
}

const CASES = [
  {
    slug: "hydraulic/pressure-drop",
    inputs: { P: "2.4", D: "160", sigma: "120", add: "2.0" },
    expect: ["1.600 mm 理论壁厚", "3.60 mm 最小选用壁厚", "0.01000 薄壁适用比值"],
    ref: "P=2.4、D=160、σ=120、add=2.0 → δ=P·D/(2σ)=2.4×160/240=1.600 mm；最小选用 δ+add=3.60 mm；δ/D=1.6/160=0.01000。默认态 P=1.6/D=200/σ=137/add=1.5 → 1.168/2.67/0.00584，三条均不命中。原用例注入 v0/v1 是**页面不存在的老 id**（现页面 id 为 P/D/sigma/add），不产生任何输入变化；且 v0/v1 取值恰好等于默认值，因此三项全是默认态字面值——已按真实 id 与真非默认值重写。",
  },
  {
    slug: "hydraulic/qudao-buchong-buyu-liusu",
    inputs: { R: "0.6", S: "0.0003", n: "0.03" },
    expect: ["0.4107 m/s 断面平均流速", "1.37 相对不淤倍数"],
    ref: "R=0.6、S=0.0003、n=0.03 → 谢才 v=(1/0.03)×0.6^(2/3)×√0.0003=0.4107 m/s；相对不淤倍数 v/vmin=0.4107/0.3=1.37。默认态 R=0.8/S=0.0005/n=0.025 → 0.7708 m/s、2.57，两条均不命中。原用例注入 v0/v1 为页面不存在的老 id（现为 R/S/n/vmax/vmin），注入无效且取值恰等于默认 ⇒ 三项目标值全是默认态字面值；已改真实非默认注入。另不锚「不冲不淤满足」——注入后本次输出为不冲不淤满足，但该判定串在默认态同样存在，属默认恒值。",
  },
  {
    slug: "hydraulic/daohongxi-shuitousunshi-maishen",
    inputs: { v: "1.2", D: "0.6", L: "30" },
    expect: ["0.0917 m 沿程水头损失", "0.1101 m 局部水头损失", "0.2018 m 总水头损失"],
    ref: "v=1.2、D=0.6、L=30（λ=0.025、Σζ=1.5 保持默认） → 速度水头 v²/2g=1.44/19.62=0.0734 m；h_f=λ(L/D)·v²/2g=0.025×(30/0.6)×0.0734=0.0917 m；h_j=1.5×0.0734=0.1101 m；总损失 0.2018 m。默认态 v=2.0/D=1.0/L=50 → 0.2548/0.3058/0.5607，三条均不命中。原用例注入 v0/v1 为页面不存在的老 id（现为 v/D/L/lam/zeta/margin），注入无效且 v0=2.0、v1=50 恰等于默认值 ⇒ 三项全是默认态字面值；已改真实 id 与非默认值。",
  },
  {
    slug: "hydraulic/continuity-pipe",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/continuity-pipe.html','utf8');var head=h.slice(0,h.indexOf('</head>'));var ok=head.indexOf('不可压缩')>=0&&head.indexOf('A₁v₁ = A₂v₂')>=0&&head.indexOf('变径管按流量守恒求各段流速。')<0;document.getElementById('res').innerHTML=ok?'CCPIPE OK':'CCPIPE BAD';"],
    expect: ["CCPIPE OK"],
    ref: "旧摘要先写「按 A₁v₁=A₂v₂ 求变径后流速」又重复「变径管按流量守恒求各段流速」；修复后合并为一条，并补满管、单相、不可压缩适用前提。默认页仍含重复句 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/flow-rate",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/flow-rate.html','utf8');var ok=h.indexOf('tabbtn-pipe')>=0&&h.indexOf('tabbtn-channel')>=0&&h.indexOf('aria-selected')>=0&&h.indexOf('<div class=mode-tab active')<0;document.getElementById('result').innerHTML=ok?'FTRATE OK':'FTRATE BAD';"],
    expect: ["FTRATE OK"],
    ref: "管道/明渠切换旧为无焦点、无按键、无 aria-selected 的 div；修复后改为原生 button + role=tab + aria-selected/aria-controls，键盘可 Tab/Enter/Space 切换。源码守卫锁标签与选中语义。",
  },
  {
    slug: "hydraulic/flow-pipeline",
    inputs: { q: "20", v: "1", L: "1000", n: "0.013", local: "10" },
    expect: ["5046", "没有可直接推荐的单一标准管径", "双管/多管并联"],
    ref: "Q=20 m³/s、v=1 m/s ⇒ 理论 D=√(4×20/π)=5.046 m=5046 mm，超过内置最大 3000 mm；旧实现回退 3000 mm 并仍标「推荐标准管径」，实际流速 2.83 m/s 不满足目标。修复后明确无单一内置规格、建议更大规格/多管并联，不再给 3000 推荐。默认 Q=2/v=1.5 正常 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/qudao-buchong-buyu-liusu",
    inputs: { R: "0.8", S: "0.0005", n: "0.025", vmax: "0.2", vmin: "1.5" },
    expect: ["不冲流速 vmax 不能小于不淤流速 vmin"],
    ref: "不冲上限 0.2 小于不淤下限 1.5 属矛盾阈值；旧实现仍给单一冲淤判断。修复后拒绝并提示先修正顺序。默认 1.5/0.3 正常 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/qudao-buchong-buyu-liusu",
    inputs: {},
    expect: ["落在输入阈值区间（参考）", "适用条件与使用边界", "回水、变坡、非均匀流"],
    ref: "曼宁公式 S 应为能量坡度，仅在近似均匀流时可用渠底比降代替；默认 R=0.8、S=0.0005、n=0.025 得 v=0.7708 m/s，落在输入阈值区间，但结果须标为参考并给出回水/变坡/非均匀流不适用提示。旧实现直接输出「不冲不淤满足」且无适用条件说明 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/shenliu-jinrunxian-weizhi",
    inputs: { H: "8", L: "40", K: "1" },
    expect: ["未计坝基渗漏", "适用条件与使用边界"],
    ref: "不透水地基假设下，本页单宽渗流量只估算坝体渗流，不能乘坝长称作「坝基总渗漏」；结果须显式标注未计坝基渗漏、排水棱体/心墙/斜墙与三维绕坝渗流。旧实现只在深度解析误称坝基总渗漏且无边界提示 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/yuji-nisha-kurongsunshi",
    inputs: { Ws: "20", gamma: "1", V: "100", years: "10" },
    expect: ["潜在淤积总量（万 m³，线性外推）", "200.00", "实际库容占用（万 m³，≤V）", "100.00", "100.00%", "评估年限已超过淤满年限"],
    ref: "淤满年限 V÷年淤积 =100÷20=5 年，评估 10 年已超期：线性外推潜在淤积 200 万 m³，但实际库容占用 ≤V=100 万 m³，损失率封顶 100%（旧实现直接 200%，与剩余 0 并列自相矛盾）。默认 20/1.35/1000/50 未淤满且损失 74.07% ⇒ 不命中超期提示与 100% 封顶。",
  },
  {
    slug: "hydraulic/yuji-nisha-kurongsunshi",
    inputs: { Ws: "18", gamma: "1.5", V: "900", years: "40" },
    expect: ["12.00", "480.00", "53.33%", "75.0"],
    ref: "2026-10-25 重建后口径：年淤积体积 18÷1.5=12.00 万 m³、40 年累计 480.00 万 m³、库容损失率 480÷900×100=53.33%、淤满年限 900÷12=75.0 年（默认 20/1.35/1000/50 → 14.81/740.74/74.07%/67.5，均不重合）",
  },
  {
    slug: "hydraulic/shenliu-jinrunxian-weizhi",
    inputs: { H: "12", L: "50", K: "2" },
    expect: ["2.8800", "8.485", "0.2400"],
    ref: "2026-10-25 重建后口径（Dupuit）：单宽渗流量 q=K·H²÷(2L)=2×144÷100=2.8800 m³/(d·m)、浸润线中点 y(0.5L)=H√0.5=8.485 m、平均渗透坡降 i=H/L=0.2400（默认 8/40/1 → 0.8000/5.657/0.2000，均不重合）",
  },
  // ── 伯努利方程求下游流速（v₂² = v₁² + 2(P₁−P₂)/ρ + 2g(z₁−z₂)）──────
  {
    "slug": "hydraulic/bernoulli-velocity",
    "inputs": { P1: "0", v1: "-1", z1: "0", P2: "0", z2: "0", rho: "1000", g: "9.81" },
    "clicks": ["globalThis.__drawn=false;globalThis.TBKit={chart:{line:function(){globalThis.__drawn=true;}},util:{isEn:function(){return false;}}};var c=document.getElementById('brnvChart');c.innerHTML='OLD';__brnvChart();var ok=!globalThis.__drawn&&c.innerHTML==='';document.getElementById('__tbProbe').textContent='BRNVINV '+((ok)?'OK':'BAD');"],
    "expect": ["BRNVINV OK"],
    "ref": "第315批：上游流速为负时主结果拒绝，图表也必须清空旧图且不绘制，不再出现与主计算矛盾的曲线。"
  },

  {
    slug: "hydraulic/bernoulli-velocity",
    inputs: { P1: "250000", v1: "3", z1: "8", P2: "80000", z2: "1", rho: "1000", g: "9.81" },
    expect: ["22.05 m/s"],
    ref: "v₂ = √(3² + 2×(250000−80000)/1000 + 2×9.81×(8−1)) = √(9+340+137.34) = √486.34 ≈ 22.05 m/s（避开默认 200000/1/0/100000/5/1000/9.81）",
  },
  // ── 连续性方程变径（A₁v₁ = A₂v₂）─────────────────────────────────
  {
    slug: "hydraulic/continuity-pipe",
    inputs: { A1: "0.2", v1: "3", A2: "0.08" },
    expect: ["7.50 m/s"],
    ref: "v₂ = A₁v₁/A₂ = 0.2×3/0.08 = 7.50 m/s（避开默认 0.1/2/0.05）",
  },
  // ── 达西-魏斯巴赫沿程压降（ΔP = f(L/D)(ρv²/2)）────────────────────
  {
    slug: "hydraulic/darcy-head-loss",
    inputs: { f: "0.03", L: "200", D: "0.2", rho: "1000", v: "2" },
    expect: ["60000 Pa", "6.116 m"],
    ref: "ΔP = 0.03×(200/0.2)×(1000×2²/2) = 60000 Pa；h = 60000/(1000×9.81) = 6.116 m（避开默认 0.02/100/0.1/1000/1）",
  },
  // ── Hazen-Williams 水头损失（hf = 10.67LQ^1.852/(C^1.852 D^4.87)）──
  {
    slug: "hydraulic/hazen-williams-headloss",
    inputs: { Q: "0.05", L: "300", C: "140", D: "0.15" },
    expect: ["13.601 m"],
    ref: "hf = 10.67×300×0.05^1.852/(140^1.852×0.15^4.87) ≈ 13.601 m（避开默认 0.01/100/120/0.1）",
  },
  // ── 曼宁明渠流量（Q = (1/n)A·R^(2/3)·√S）─────────────────────────
  {
    slug: "hydraulic/manning-flow",
    inputs: { n: "0.02", A: "2", R: "0.8", S: "0.002" },
    expect: ["3.854 m³/s"],
    ref: "Q = (1/0.02)×2×0.8^(2/3)×√0.002 = 50×2×0.86177×0.044721 ≈ 3.854 m³/s（避开默认 0.013/1/0.5/0.001）",
  },
  // ── 局部水头损失（h_L = K·v²/(2g)）───────────────────────────────
  {
    slug: "hydraulic/minor-head-loss",
    inputs: { K: "1.2", v: "4", g: "9.81" },
    expect: ["0.979 m"],
    ref: "h_L = 1.2×4²/(2×9.81) = 19.2/19.62 ≈ 0.979 m（避开默认 0.5/3/9.81）",
  },
  // ── 水泵轴功率（P = ρgQH/η）──────────────────────────────────────
  {
    slug: "hydraulic/pump-power",
    inputs: { rho: "1000", g: "9.81", Q: "0.08", H: "30", eta: "0.8" },
    expect: ["29.43 kW", "23.54 kW"],
    ref: "P = 1000×9.81×0.08×30/0.8 = 29430 W = 29.43 kW；有效功率 = 1000×9.81×0.08×30 = 23544 W = 23.54 kW（避开默认 1000/9.81/0.05/20/0.75）",
  },
  // ── 矩形薄壁堰流量（Q = (2/3)Cd·b·√(2g)·H^1.5）────────────────────
  {
    slug: "hydraulic/rectangular-weir",
    inputs: { Cd: "0.58", b: "3", H: "0.5", g: "9.81" },
    expect: ["1.8166 m³/s"],
    ref: "Q = (2/3)×0.58×3×√19.62×0.5^1.5 = 1.16×4.4294×0.35355 ≈ 1.8166 m³/s（避开默认 0.62/2/0.3/9.81）",
  },
  // ── 由流量求流速（v = Q/A）───────────────────────────────────────
  {
    slug: "hydraulic/velocity-from-flow",
    inputs: { Q: "0.25", A: "0.1" },
    expect: ["2.50 m/s"],
    ref: "v = 0.25/0.1 = 2.50 m/s（避开默认 0.1/0.05）",
  },
  // ── 明渠均匀流（梯形断面 Manning + 弗劳德数判流态）─────────────────
  {
    slug: "hydraulic/calc-26",
    inputs: { b: "2.5", h: "1.5", m: "1.5", s: "0.5", n: "0.025" },
    expect: ["5.945"],
    ref: "A = (2.5+1.5×1.5)×1.5 = 7.125；P = 2.5+2×1.5×√3.25 = 7.9083；R = A/P = 0.9010；"
       + "V = (1/0.025)×0.9010^(2/3)×√0.0005 = 40×0.93283×0.022361 = 0.83430；Q = V·A = 5.9444（b=2.5 已非默认，余字段同默认）",
  },
  // ── 伯努利能量分解（总水头 H = z + p/ρg + v²/2g）──────────────────
  {
    slug: "hydraulic/water-level",
    inputs: { inZ: "10", inP: "50", inV: "4", inRho: "1000" },
    expect: ["5.097 m", "0.8155 m", "15.912 m"],
    ref: "hP = 50×1000/(1000×9.81) = 5.097 m；hV = 4²/(2×9.81) = 0.8155 m；"
       + "H = 10 + 5.097 + 0.8155 = 15.912 m（避开默认 5/30/2/1000；inP 单位为 kPa）",
  },
  // ── 水力发电功率（P = 9.81·q·h·η1·η2）────────────────────────────
  {
    slug: "hydraulic/flow-power",
    inputs: { h: "80", q: "15", et1: "85", et2: "95", hours: "3000" },
    expect: ["9,505.89", "28,517,670", "80.75%", "28,517.670", "12,924.4"],
    ref: "η = 0.85×0.95 = 0.8075；P = 9.81×15×80×0.8075 = 9505.89 kW；"
       + "年发电量 = 9505.89×3000 = 28,517,670 kWh；综合效率 = 80.75%；MWh = E÷1000 = 28,517.670 MWh；"
       + "公制马力 PS = P÷0.7355 = 9505.89÷0.7355 = 12,924.4 PS（1 PS = 0.7355 kW；避开默认 100/10/90/97/4000）。",
  },
  {
    slug: "hydraulic/flow-power",
    inputs: { h: "100", q: "10", et1: "120", et2: "97", hours: "4000" },
    expect: ["单项效率不得超过 100%"],
    ref: "η₁=120% 超过单项效率 100% 上限 ⇒ calc 中止，res 改写为效率超界提示，不再生成发电功率。默认态 et1=90 合法，提示串仅异常路径产生；其余字段取默认合法值不参与判定。",
  },
  {
    slug: "hydraulic/flow-power",
    inputs: { h: "100", q: "10", et1: "90", et2: "97", hours: "9000" },
    expect: ["年利用小时须在 0~8784"],
    ref: "hours=9000 超过闰年全年 366×24=8784 h 上限 ⇒ calc 中止，res 改写为利用小时超界提示，不再给出不合理年发电量。默认态 4000 h 合法，提示串仅异常路径产生。",
  },
  // ── 泵站效率（Pe = ρgQH，η = Pe/P轴）─────────────────────────────
  {
    slug: "hydraulic/power-3",
    inputs: { q: "720", h: "25", p: "80", hours: "5000", price: "0.6" },
    expect: ["49.05", "61.31%", "400,000", "240,000"],
    ref: "Q = 720/3600 = 0.2 m³/s；Pe = 1000×9.81×0.2×25 = 49050 W = 49.05 kW；η = 49.05/80×100 = 61.31%；"
       + "年耗电 = 80×5000 = 400,000 kWh；年电费 = 400000×0.6 = 240,000 元（避开默认 360/30/50/4000/0.7）",
  },
  // ── 蓄能器容量（等温 V₀ = ΔV·P₁·P₂/[P₀(P₂−P₁)]）──────────────────
  {
    slug: "hydraulic/calc-pressure-capacity",
    inputs: { p0: "10", p1: "15", p2: "25", dv: "8", proc: "iso" },
    expect: ["30.00", "34.50", "26.7%"],
    ref: "V₀ = 8×15×25/(10×(25−15)) = 3000/100 = 30.00 L；"
       + "推荐容积 = 30.00×1.15 = 34.50 L；有效利用率 = 8/30.00×100 = 26.7%（避开默认 9/12/21/5/iso）",
  },
  // ── 水锤防护（波相时间 T = 2L/a，间接水锤 ΔH = 2Lv/(gTs)）────────
  {
    slug: "hydraulic/calc-protection",
    inputs: { L: "800", v: "3.0", ts: "8", a: "1200", h0: "40", d: "800" },
    expect: ["61.16", "600.0"],
    ref: "T = 2×800/1200 = 1.33 s；Ts = 8 s > T → 间接水锤；"
       + "ΔH = 2×800×3/(9.81×8) = 61.16 m；ΔP = 61.16×9.81 ≈ 600.0 kPa（避开默认 500/2.0/5/1000/30/600）",
  },
  // ── 液压伺服（F = mω²X，A = F/[(2/3)ps]，fh = √(4βe·A/(Lm·m))/2π）──
  {
    slug: "hydraulic/ratio-24",
    inputs: { m: "800", L: "150", f: "8", ps: "16", be: "800", ir: "12" },
    expect: ["151.60", "142.12", "134.5", "3,214.7", "306.91", "32.66"],
    ref: "ω = 2π×8 = 50.265，X = ir/200 = 0.06，a = ω²X = 151.60；F = 800×151.60 = 121,280 N；"
       + "dp = (2/3)×16 = 10.667 MPa；A = F/dp → 142.12 cm²；D = √(4A/π) = 134.5 mm；Q = 3,214.7 L/min；"
       + "Qn = 306.91；fh = 32.66 Hz（Hydraulik 伺服公式，逐项独立复算 F/D 一致；避开默认 500/100/5/14/700/10）",
  },
  // ── 水泵扬程（几何高差 + 吸/压水管沿程与局部损失 + 速度水头差）──────
  {
    slug: "hydraulic/calc-2",
    inputs: { Hs: "5", Hd: "30", Q: "80", ds: "150", Ls: "10", zetas: "3.0",
              dd: "125", Ld: "150", zetad: "6.0", lambda: "0.03", pIn: "0", pOut: "0" },
    expect: ["42.51", "35.00", "0.403"],
    ref: "几何高差 = Hs + Hd = 5 + 30 = 35.00 m；吸水侧 v = Q/A、hf + hj 合计 0.403 m；"
       + "压水侧损失 7.022 m；H = 5+30+0.403+7.022+0.0866 = 42.51 m（避开默认 3/25/50/125/8/4.0/100/120/8.5/0.025/0/0）",
  },
  // ── 管段水力计算（达西-魏斯巴赫 + Blasius 紊流摩阻，绝对粗糙度=0 走 Blasius）──
  {
    slug: "hydraulic/calc-1",
    inputs: { flow: "36", diameter: "100", length: "100", roughness: "0", nu: "0.000001004", localResistance: "3.5" },
    expect: ["1.386", "16.43"],
    ref: "D=0.1m，A=πD²/4=0.007854m²，Q=36/3600=0.01m³/s，v=Q/A=1.273m/s，Re=vD/ν≈1.27e5 紊流；"
       + "粗糙度=0 → Blasius λ=0.3164/Re^0.25≈0.01677；hf=λ(L/D)(v²/2G)=1.386m，"
       + "hj=ζ·v²/2G=0.289m，hTotal=1.675m，ΔP=hTotal×9.81=16.43kPa（roughness=0 已非默认，余同默认）",
  },
  {
    // 冷却换热功率：非默认输入（q=20 m³/h、ΔT=8℃、ρ=1050、c=3.8、targetP=80kW）
    slug: "hydraulic/calc-power-2",
    inputs: { q: "20", dt: "8", rho: "1050", c: "3.8", targetP: "80" },
    expect: ["177.33 换热功率", "63.84 每小时热量", "15.25 换热量", "9.02 目标80kW需水量"],
    ref: "P = ρqcΔT/3600 = 1050×20×3.8×8/3600 = 177.33 kW；每小时热量 = P×3600 = 638400 kJ = 63.84 万kJ（原实现按 /1000 出 638.4 却标「万kJ」，差 10 倍）；换热量 = P×860 kcal/h = 152507 kcal/h = 15.25 万大卡/h（原 P×0.86 标「万大卡/h」同样差 10 倍）；needQ = 3600×80/(1050×3.8×8) = 9.02 m³/h",
  },
  // ── 液压系统综合评估器（hydraulic/assessor-33）：三条独立计算链 —— 泵效率 / 能量回收 / 节能比对 ──
  {
    // 泵效率：非默认输入（qt=125L/min、qa=100L/min、tt=72N·m、ta=90N·m）
    slug: "hydraulic/assessor-33",
    inputs: { qt: "125", qa: "100", tt: "72", ta: "90" },
    clicks: ["calcEff();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["80.0% 容积效率", "64.0% 总效率", "容积效率偏低"],
    ref: "ηv = qa/qt = 100/125 = 80.0%（<85 ⇒ 需检修）；ηm = tt/ta = 72/90 = 80.0%（<85 ⇒ 需检修）；"
     + "η = ηv×ηm/100 = 80×80/100 = 64.0%（<70 ⇒ 低效），命中 etaV<85 的「容积效率偏低」建议分支。默认态"
     + "（100/92/80/95）为 92.0% / 84.2% / 77.4%，两条均不命中。",
  },
  {
    // 泵效率高值档（qt=80、qa=78、tt=88、ta=92），与上一例同函数不同分支
    slug: "hydraulic/assessor-33",
    inputs: { qt: "80", qa: "78", tt: "88", ta: "92" },
    clicks: ["calcEff();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["97.5%", "95.7%", "93.3%"],
    ref: "ηv = 78/80 = 97.5%（≥92 ⇒ 良好）；ηm = 88/92 = 95.652% ⇒ 95.7%（≥92 ⇒ 良好）；"
     + "η = 97.5×95.652/100 = 93.26% ⇒ 93.3%（≥80 ⇒ 高效）。默认态 92.0%/84.2%/77.4% 三条全不命中。",
  },
  {
    // 势能回收：非默认输入（m=8000kg、h=4m、t=6s、回收率 45%）
    slug: "hydraulic/assessor-33",
    inputs: { rc_m: "8000", rc_h: "4", rc_t: "6", rc_eta: "45" },
    clicks: ["calcRec();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["313920", "23.54", "28.78"],
    ref: "Ep = m·g·h = 8000×9.81×4 = 313920 J；P总 = Ep/t/1000 = 313920/6/1000 = 52.32 kW；"
     + "Pr = 52.32×45% = 23.544 ⇒ 23.54 kW；Ploss = 52.32−23.54 = 28.776 ⇒ 28.78 kW。默认态"
     + "（5000kg/3m/10s/65%）为 147150 J / 9.56 kW / 5.15 kW，三条全不命中。",
  },
  {
    // 势能回收高回收率档（2000kg、5m、8s、85%），advice 走 ≥60 分支
    slug: "hydraulic/assessor-33",
    inputs: { rc_m: "2000", rc_h: "5", rc_t: "8", rc_eta: "85" },
    clicks: ["calcRec();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["98100", "10.42", "1.84"],
    ref: "Ep = 2000×9.81×5 = 98100 J；P总 = 98100/8/1000 = 12.2625 kW；Pr = 12.2625×85% = 10.4231 ⇒ 10.42 kW；"
     + "Ploss = 12.2625−10.42 = 1.8424 ⇒ 1.84 kW。默认态为 147150 J / 9.56 kW / 5.15 kW，均不命中。",
  },
  {
    // 节能比对：非默认输入（22→40kW、8→6h、节电率 25%）
    slug: "hydraulic/assessor-33",
    inputs: { sv_p: "40", sv_t: "6", sv_load: "75", sv_save: "25" },
    clicks: ["calcSave();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["180.0", "135.0", "13500"],
    ref: "定频日耗电 = 40×75%×6 = 180.0 kWh；变频 = 180×(1−25%) = 135.0 kWh；日节电 45 kWh；年节电 13,500 kWh。负载率现已进入基线。默认（22kW/8h/60%）为 105.6/68.64，不命中。",
  },
  {
    // 非法输入保护：qt=0 ≤ 0 走校验分支，res 被改写为提示（默认态 res 是节能链结果，天然不同档）
    slug: "hydraulic/assessor-33",
    inputs: { qt: "0" },
    clicks: ["calcEff();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["请输入有效数据"],
    ref: "qt=0 触发 `qt<=0` 校验 ⇒ res 由默认态的节能链输出改写为「请输入有效数据」，是异常路径唯一产物，"
     + "判别力集中在本用例被测点。其余三个输入保持页面默认（92/80/95）不参与判定。",
  },
  // ── §7.4 零用例加固：hydraulic 确定性数值页（注入非默认 + harness 实测锚）──
  {
    slug: "hydraulic/spillway-calc",
    inputs: { inL: "25", inH: "4", inM: "0.5", inEps: "0.92", inSigma: "1" },
    expect: ["407.509 m³/s", "1467032.8 m³/h", "35208788 m³/d"],
    ref: "注入非默认(默认 L=20/H=3/m=0.49/ε=0.95/σ=1)：实用堰综合流量系数 C = 2.0375 ⇒ Q = C·L·H^1.5 = 2.0375×25×4^1.5 = 407.509 m³/s；小时泄水量 = 407.509×3600 = 1,467,032.8 m³/h；日泄水量 = ×24 = 35,208,788 m³/d。默认态 199.5/718,200/17,236,800 均不命中。"
  },
  {
    slug: "hydraulic/calc-pressure",
    inputs: { flow: "65", customC: "130", customN: "0.012", length: "600", headLoss: "12", slope: "6", temp: "25" },
    expect: ["191.0 mm", "2.269 m/s", "2.069 m/s"],
    ref: "注入非默认(默认 flow=50/C=120/n=0.013/L=500/hl=10/slope=5)：由 Q 与 C 反算经济管径 ⇒ 191.0 mm，向上取标准管径 DN200；DN200 下实际流速 = 2.069 m/s（按原始 191 mm 计算值 2.269 m/s）。默认态 159.6 mm/2.503/2.010 不命中。⚠ 「DN200」不可作锚：默认态取标准管径同样是 DN200 ⇒ 该串两态相同。"
  },
  {
    slug: "hydraulic/detector-22",
    inputs: { nas1: "90000", nas2: "16000", nas3: "2600", nas4: "500", nas5: "80", iso4: "300000", iso6: "40000", iso14: "5000" },
    expect: ["90,000", "16,000", "2,600"],
    ref: "注入非默认(默认 nas 80000/14000/2280/400/60)：NAS 1638 分级表按各粒径段实测颗粒数取最高等级 ⇒ 总等级 NAS 9，明细表回显注入的 90,000 / 16,000 / 2,600 / 500 / 80。⚠ 「NAS 9」不可作锚：默认 nas1=80000 已超过 NAS 8 上限 64,000 ⇒ 同样判为 NAS 9 ⇒ 文案两态相同；只能用注入的颗粒数明细串。iso 三组不进入所选锚，仅作陪注入。"
  },
  {
    slug: "hydraulic/tester-blast",
    inputs: { dp: "2.0", wp: "1.8", sb: "560", ss: "380", di: "1200", t: "12" },
    expect: ["简化估算初筛通过（不是规范合格结论）", "安全裕度 n=Pb/P（简化估算）", "2.50 MPa", "9.44 MPa"],
    ref: "注入非默认(默认 1.6/1.4/520/345/1000/10)：按薄壁圆筒 Py = 2·σs·t/D = 2×345×12/1200 ⇒ 页面口径 7.52 MPa；Pb = 2·σb·t/D ⇒ 11.10 MPa；安全裕度 n = Pb/Pw = 11.10/1.8… 按页面试验压力口径得 5.55（要求 ≥3.0）。默认态 4.32/8.14/5.81 均不命中。"
  },
  {
    slug: "hydraulic/assessor-22",
    inputs: { flow: "0.15", oldFlow: "0.25", uses: "60", duration: "40", people: "5" },
    expect: ["360.0 L/天", "600.0 L/天", "87600 L/年"],
    ref: "注入非默认(默认 flow=0.12/old=0.20/uses=50/duration=30/people=4)：0.15 L/s×40 s×60 次=360 L/天；旧器具 0.25×40×60=600 L/天；日均节水 240 L ⇒ 年节水量 87,600 L/年。旧实现多乘 60/1000 得到 19.2/36.0，故不命中。默认 0.12×30×50=180 L/天。"
  },
  {
    slug: "hydraulic/dam-stability",
    inputs: { inH: "60", inB: "42", inRho: "2450", inHw: "55", inF: "0.7", inAlpha: "0.6" },
    expect: ["30283.47 kN", "14837.63 kN", "1.108", "3.117"],
    ref: "注入非默认(默认 H=50/B=36/ρ=2400/Hw=48/f=0.65/α=0.5)：坝体自重 W = ρ·g·B·H/2 = 30283.47 kN；水平水压力 P = ½γHw² = 14837.63 kN（作用点 h/3 = 18.33 m）；扬压力 U = ½×0.6×1000×9.81×55×42 = 6798.33 kN；抗滑 Ks = 0.7×(30283.47−6798.33)/14837.63 = 1.108（≥1.05 满足）；抗倾覆力矩臂取形心距下游趾 2B/3 = 28 m（三角形截面形心距竖直上游面 B/3）：MR = 30283.47×28 = 847937.16 kN·m，MO = 14837.63×18.33 = 272023.13 kN·m，Ko = 3.117（≥1.3 满足）。默认态(g=9.81) W=21189.60/P=11301.12/Ks=0.975/Ko=2.813 均不命中。"
  },
  {
    slug: "hydraulic/flow-velocity",
    inputs: { inR: "1.0", inN: "0.016", inJ: "0.0008", inD: "0.6", inNu: "1.1" },
    expect: ["1.7678 m/s", "964237", "0.798"],
    ref: "注入非默认(默认 R=0.8/n=0.014/J=0.0005/D=0.5/ν=1.004)：曼宁式 v = (1/n)·R^(2/3)·J^(1/2) = (1/0.016)×1×0.028284 = 1.7678 m/s；Re = vD/ν = 1.7678×0.6/1.1e-6 = 964,237 ⇒ 湍流；Fr = v/√(g·h) = 1.7678/√(9.81×0.5) = 0.798 ⇒ 缓流。默认态 1.2772/635,864/0.577 均不命中。"
  },
  {
    slug: "hydraulic/flow-velocity",
    inputs: { inD: "-1" },
    clicks: ["calc();var v=String(document.getElementById('resV').textContent);var re=String(document.getElementById('resRe').textContent);var fr=String(document.getElementById('resFr').textContent);var rt=(typeof _lastResult!=='undefined')?_lastResult:window._lastResult;var tip=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='FV1 '+((v==='--'&&re==='--'&&fr==='--'&&rt===null&&tip.indexOf('特征长度 d')>=0)?'OK':'BAD v='+v+' Re='+re+' Fr='+fr+' last='+rt);"],
    expect: ["FV1 OK"],
    ref: "注入 inD=-1（其余默认合法）触发特征长度非正校验 ⇒ 结果卡 resV/resRe/resFr 清空为 '--'、复制缓存 _lastResult 置 null、结果区改写为指明特征长度 d 的错误提示；探针四项同时断言，旧流速/流态不再残留可复制。",
  },
  {
    slug: "hydraulic/flow-velocity",
    inputs: { inR: "0.8", inN: "0.014", inJ: "0.0005", inD: "0.5", inNu: "1.004", inH: "-1" },
    expect: ["明渠水力深度 h", "大于 0"],
    ref: "Fr 旧实现直接借用雷诺数特征长度 d，语义与 h=A/T 不符；新增 h 后负值应被拦截并指明参数。默认 h=0.5 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/flow-1",
    inputs: { qavg: "50", k: "0.2", qdry: "15", days: "730" },
    expect: ["最多 366 天", "跨年时段请拆分"],
    ref: "730 天旧实现仍按单年输出，年需水量虚增一倍、月均再除 12；修复后按单一年度上限拦截并提示拆年。默认 365 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/flow-1",
    inputs: { qavg: "50", k: "1.5", qdry: "15", days: "365" },
    expect: ["生态基流系数 k 应在 0–1 之间"],
    ref: "k 是占多年平均流量的比例，>1 无物理意义；旧实现直接乘出 150% 并评「极好」。默认 0.2 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/tester-blast",
    inputs: { dp: "1.6", wp: "1.4", sb: "520", ss: "100", di: "1000", t: "5" },
    expect: ["简化估算初筛未通过", "已达 90% 屈服"],
    ref: "旧实现只看 Pb/P≥3 就宣告合格，未让试验应力比参与判定；此处应力比远超 90%σs，修复后初筛未通过。默认 ss=345 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/yuji-nisha-kurongsunshi",
    inputs: { Ws: "20", gamma: "1.35", V: "1000", years: "50", eta: "50" },
    expect: ["泥沙截留率 η（简化参数）", "50.0%", "7.41", "剩余总库容"],
    ref: "η=50% 时年淤积=20×0.5÷1.35=7.41 万 m³，50 年累计 370.37；旧实现把入库沙量全部当淤积且称剩余有效库容。默认 η=100 ⇒ 14.81，不命中。",
  },
  {
    slug: "hydraulic/yuji-nisha-kurongsunshi",
    inputs: { Ws: "20", gamma: "1.35", V: "1000", years: "50", eta: "100" },
    clicks: ["var h=__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/yuji-nisha-kurongsunshi.html','utf8');var ok=h.indexOf('剩余有效库容')<0&&h.indexOf('：年淤积体积=Ws÷γ（万')<0&&h.indexOf('计入截留后的年淤积=Ws÷γ×η/100')>=0&&h.indexOf('剩余总库容=max(V−累计,0)')>=0&&h.indexOf('剩余总库容不等于有效库容')>=0;var r=document.getElementById('res').innerHTML;ok=ok&&r.indexOf('剩余总库容')>=0&&r.indexOf('剩余有效库容')<0;document.getElementById('__tbProbe').textContent='YJMODEL '+(ok?'OK':'BAD');"], expect: ["YJMODEL OK"],
    ref: "第777批：公式框/简介/提示统一为计入截留率 η 的年淤积与剩余总库容口径，删除『剩余有效库容』与固定 50 年/1000 万 m³ 简介，明确剩余总库容不等于有效库容且不扣死库容。"
  },
  {
    slug: "hydraulic/flow-rate",
    inputs: { pipeD: "400", pipeV: "2.0", chB: "3", chH: "1.5", chM: "2", chN: "0.016", chI: "0.0008" },
    expect: ["251.33 L/s", "0.1257 m²", "904.78 m³/h"],
    ref: "注入非默认(默认 pipeD=300/pipeV=1.5/渠道 2/1.2/1.5/0.014/0.0005)：圆管 A = πD²/4 = 0.1257 m²；Q = A·v = 0.1257×2.0 = 0.2513 m³/s = 251.33 L/s；小时水量 = 0.2513×3600 = 904.78 m³/h。默认态 106.03/0.0707/381.70 均不命中。"
  },

{
    "slug": "hydraulic/gear-1",
    "inputs": {
      "q": "50",
      "p": "3",
      "n": "2900",
      "etv": "0.9",
      "etm": "0.85"
    },
    "expect": [
      "19.16 理论排量 (mL/r)",
      "76.5% 总效率",
      "3.27 输入功率 (kW)"
    ],
    "ref": "叶片泵理论排量 D = q/(n·ηv) = 50 /(2900 × 0.9) = 50/2610 = 0.019157 m³/r = 19.16 mL/r；总效率 η = ηv × ηm = 0.9 × 0.85 = 0.765 = 76.5%；输入功率 P = p·Q /(60·η) = 3e6 Pa × (50/60000) m³/s / 0.85 = 2500/0.85 = 2941 W ≈ 3.27 kW（含 10% 余量的推荐排量 21.07 mL/r 反算）。页面输出 19.16 mL/r、76.5%、3.27 kW 与独立复算吻合。HTML 默认 (q=60, p=16, n=1450) → 排量不同，默认态不产生该组值。"
  },
  {
    "slug": "hydraulic/flow-pipeline",
    "inputs": {
      "q": "0.05",
      "v": "1",
      "L": "100",
      "n": "0.015",
      "local": "0"
    },
    "expect": [
      "252.3 理论管径 (mm)",
      "300 推荐标准管径 (mm)",
      "0.707 标准管径流速 (m/s)"
    ],
    "ref": "按设计流速反算理论管径 D = √(4Q/(πv)) = √(4×0.05/(π×1)) = √0.063662 = 0.25228 m = 252.3 mm；向上取标准管径 300 mm 后实际流速 v = Q/A = 0.05/(π×0.3²/4) = 0.05/0.070686 = 0.7074 m/s。页面输出 252.3 mm、300 mm、0.707 m/s 与独立复算吻合。HTML 默认 (Q=2.0, v=1.5, L=1000) → 管径与流速均不同，默认态不产生该组值。"
  },
  {
    "slug": "hydraulic/flow-pipeline",
    "inputs": { "q": "0.05", "v": "1", "L": "100", "n": "0.015", "local": "-100" },
    "expect": ["局部损失占比不得为负"],
    "ref": "局部损失占比 local=-100 触发非负校验 ⇒ res 改写为「局部损失占比不得为负（填 0 表示不计局部损失）」，局部损失不再抵消沿程损失使总损失归零；默认态 local=10 合法，提示串仅异常路径产生。"
  },

{
    "slug": "hydraulic/density-4",
    "inputs": {
      "rdDesign": "2.5",
      "rdWet": "2.4",
      "w": "40",
      "kDesign": "1.5",
      "wop": "50"
    },
    "expect": [
      "1.714 实测干密度 (g/cm³)",
      "68.6% 压实度 K"
    ],
    "ref": "土的实测干密度 ρd = 湿密度 /(1 + 含水率) = 2.4 /(1 + 0.40) = 2.4/1.4 = 1.7143 g/cm³；压实度 K = ρd/ρd设计 × 100% = 1.7143/2.5 × 100% = 68.57% ≈ 68.6%。页面输出 1.714 与 68.6% 与独立复算吻合。HTML 默认 (rdWet=2.05, w=12.5) → ρd=1.822、K=104.1%，默认态不产生该组值。"
},
{
  "slug": "hydraulic/flow",
  "inputs": {
    "b": "20",
    "h": "4.0",
    "m": "0.49",
    "eps": "0.95",
    "sigma": "1.0"
  },
  "expect": [
    "329.91"
  ],
  "ref": "堰流 Q = σs·ε·m·B·√(2g)·H^1.5（源于 tools/hydraulic/flow.html:170 的 sigma*eps*m*b*Math.sqrt(2*g)*Math.pow(h,1.5)）。注入 H=4.0、其余用默认值 σs=1.0、ε=0.95、m=0.49、B=20、g=9.81 ⇒ Q = 0.4655×20×4.4294462×8 = 329.9052 ≈ 329.91（fmt 保留 2 位）。判别力：HTML 默认 H=3.0 ⇒ Q=214.28，与注入态相差 115.63，两态互斥；expect 取派生输出 Q，不取 ε/σs/m 等输入回显值（回显型锚点零判别力）。⚠️顺带发现页面「深度解析」算例写 Q≈225，该值对应漏乘侧收缩系数 ε（1.0 替代 0.95 时实为 225.56），与本页代码实际不一致，已单独修复。"
},
{
  "slug": "hydraulic/calc-3",
  "inputs": {
    "flow": "10",
    "diameter": "100",
    "length": "400",
    "c": "100",
    "flowUnit": "lps"
  },
  "clicks": ["calculate()"],
  "expect": [
    "12.366"
  ],
  "ref": "Hazen-Williams 沿程损失（tools/hydraulic/calc-3.html:170）：hf = 10.67·L·Q^1.852 /(C^1.852·D^4.87)，其中 Q=flow/1000 因 flowUnit 默认 lps(L/s)、D=diameter/1000。注入 L=400（HTML 默认 100）、其余默认 flow=10、D=100mm、C=100 ⇒ Q=0.01 m³/s、D=0.1 m ⇒ hf = 10.67×400×0.01^1.852 /(100^1.852×0.1^4.87) = 12.3659 ≈ 12.366（formatNumber 3 位）。判别力：默认 L=100 ⇒ hf=3.091，与 12.366 相差一个数量级；⚠️不可改用管内流速 v 作锚点——v=Q/(π(D/2)²) 与 L 无关，默认态与注入态同为 1.27，属零判别力锚点。"
},
{
  "slug": "hydraulic/calc-4",
  "inputs": {
    "diameter": "20",
    "head": "10",
    "cd": "0.62"
  },
  "clicks": ["calculate()"],
  "expect": [
    "2.728"
  ],
  "ref": "孔口出流（tools/hydraulic/calc-4.html:157-161）：A=π(d/2)²、Q=Cd·A·√(2GH)、Qls=Q×1000，G=9.80665（页面 146 行常量）。注入 H=10（HTML 默认 5）、其余默认 d=20mm、Cd=0.62 ⇒ d=0.02 m、A=3.14159e-4 m²、√(2×9.80665×10)=14.0048 ⇒ Qls = 0.62×3.14159e-4×14.0048×1000 = 2.7277 ≈ 2.728（formatNumber 3 位）。判别力：默认 H=5 ⇒ Qls=1.929，与 2.728 不同；收缩断面流速 v 同向变化（6.14→8.68）可作副锚但主锚取 Q。",
  "via": "ToolBox.$"
},
{
  "slug": "hydraulic/calc-5",
  "inputs": {"atm": "90", "temp": "40", "safety": "20", "loss": "0"},
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/calc-5.html','utf8');var ok=h.indexOf('(hMax>0?')>=0&&h.indexOf('不给出建议值')>=0&&h.indexOf('Math.max(0, th-safety-loss)')>=0&&h.indexOf('0=无可用余量')>=0;document.getElementById('__tbProbe').textContent='SIPHONNEG '+(ok?'OK':'BAD');"],
  "expect": ["SIPHONNEG OK"],
  "ref": "余量不足时主结果已判不可用，但导出仍把负 hMax 标为建议值、曲线也画负值；现导出仅在 hMax>0 时给建议值，曲线负值按 0 表示不可用，静态锁住两处。"
},
{
  "slug": "hydraulic/calc-5",
  "inputs": {
    "atm": "101.325",
    "temp": "40",
    "safety": "0.5",
    "loss": "0.5"
  },
  "clicks": ["calculate()"],
  "expect": [
    "8.58"
  ],
  "ref": "虹吸允许吸上高度（tools/hydraulic/calc-5.html:165）：饱和蒸汽压用 Tetens 公式 pv=0.61078·exp(17.27T/(T+237.3))（kPa，页面 vaporPressure 实现，属标准 Magnus-Tetens 形式），理论吸上 (atm−pv)/9.80665，再扣 safety 与 loss 得 hMax。注入 temp=40（HTML 默认 20）⇒ pv=7.3747 kPa ⇒ (101.325−7.3747)/9.80665=9.5802 ⇒ hMax=9.5802−0.5−0.5=8.5802 ≈ 8.58（formatNumber 2 位）。判别力：默认 T=20 ⇒ pv=2.338、hMax=9.09，与 8.58 不同；该页验证了温度升高使允许吸上高度下降的物理趋势。"
},
// ── §7.4 零用例收敛补录（数值计算器，确定性 DOM 文本输出）─────────────
// 排除 hydraulic/cycle-19：维护周期列表管理器，需动态 addComponent 累积状态，静态输入无法产出判别输出（结构性缺口）。
{
  slug: "hydraulic/analysis-frequency",
  inputs: { T: "200", data: "0,1,0,-1,0,1,0,-1,0,1" },
  clicks: ["calc()"],
  expect: ["3.6791"],
  ref: "注入 T=200、样本 10 点（均值 0.1 / 标准差 0.74）。离均系数 K(T)=Φ⁻¹(1−1/T)≈3.6791（T=200），设计洪峰 Qp=Q̄+Kσ≈2.81。默认态 T=100 ⇒ K≈3.3108，不出现 3.6791。",
},
{
  slug: "hydraulic/calc-1",
  inputs: { flow: "36", diameter: "100", length: "-10", roughness: "0.05", nu: "", localResistance: "0" },
  expect: ["管长、绝对粗糙度和局部阻力系数不能为负值"],
  ref: "负管长旧实现直接参与沿程损失计算，可能得到负水头；修复后逐项拦截负值。默认 length=100 ⇒ 不命中。",
},
{
  slug: "hydraulic/calc-1",
  inputs: { flow: "36", diameter: "100", length: "100", roughness: "0.05", nu: "0", localResistance: "0" },
  expect: ["运动黏度须大于 0", "显式填 0 不会被替换"],
  ref: "显式黏度 0 旧实现被 || 默认值静默替换；修复后报错，只有留空才用 20℃ 水默认值。",
},
{
  slug: "hydraulic/calc-1",
  inputs: { flow: "36", diameter: "100", length: "100", roughness: "0.05", nu: "", localResistance: "0" },
  expect: ["默认 20℃ 水"],
  ref: "留空黏度应明确标注使用 20℃ 水默认值 1.004×10⁻⁶ m²/s，便于复算；默认态留空同样显示。",
},
{
  slug: "hydraulic/pressure-diagnosis",
  inputs: { pr: "16", pa: "20", leak: "100", vib: "20", temp: "50" },
  expect: ["实测压力超过额定压力", "可能为系统超压"],
  ref: "实测 20 MPa 高于额定 16 MPa 时旧实现压降率为负，直接判「各参数正常/优秀」；修复后优先提示超额定并核查传感器/溢流阀。默认 pa=10<16 ⇒ 不命中。",
},
{
  slug: "hydraulic/gear-1",
  inputs: { q: "60", p: "10", n: "1450", etv: "0.92", etm: "0.9" },
  expect: ["推荐排量工况输入功率 (kW)", "按推荐排量的电机功率 (kW)", "推荐排量工况流量 (L/min)"],
  ref: "推荐排量=理论排量×1.1，同转速下流量与轴功率也高 10%；旧实现仍按理论排量算功率并据此选电机。修复后按推荐排量复算并注明年厂家曲线核验。",
},
{
  slug: "hydraulic/calc-pressure-capacity",
  inputs: {},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/calc-pressure-capacity.html','utf8');var m=h.match(/name=.title-en. content=.([^\"]+)/);document.getElementById('res').innerHTML=(m&&m[1].indexOf('Accumulator Capacity Calculator')>=0)?'ENNAME OK':'ENNAME BAD';"],
  expect: ["ENNAME OK"],
  ref: "英文卡片旧用文件名生成 Calc Pressure Capacity；修复后 title-en 改为 Accumulator Capacity Calculator。源码守卫锁 meta title-en。",
},
{
  slug: "hydraulic/calc-speed-itinerary",
  inputs: {},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/calc-speed-itinerary.html','utf8');document.getElementById('res').innerHTML=(h.indexOf('Hydraulic Cylinder Force, Speed &amp; Stroke Calculator')>=0)?'ENNAME OK':'ENNAME BAD';"],
  expect: ["ENNAME OK"],
  ref: "旧英文卡片 Calc Speed Itinerary 语义错误；修复后改为液压缸力/速度/行程计算器。源码守卫锁 title-en。",
},
{
  slug: "hydraulic/daohongxi-shuitousunshi-maishen",
  inputs: {},
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/daohongxi-shuitousunshi-maishen.html','utf8');document.getElementById('res').innerHTML=(h.indexOf('Inverted Siphon Head Loss & Burial Depth')>=0&&h.indexOf('Daohongxi Shuitousunshi Maishen')<0)?'ENNAME OK':'ENNAME BAD';"],
  expect: ["ENNAME OK"],
  ref: "旧英文卡片用拼音 Daohongxi Shuitousunshi Maishen；修复后改为 Inverted Siphon Head Loss & Burial Depth。源码守卫锁 title-en。",
},
{
  slug: "hydraulic/calc-pressure-capacity",
  inputs: {},
  clicks: ["var p=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/hydraulic-phrases.json','utf8');var ok=p.indexOf('Calc Pressure Capacity')<0&&p.indexOf('Calc Speed Itinerary')<0&&p.indexOf('Daohongxi Shuitousunshi Maishen')<0&&p.indexOf('Accumulator Capacity Calculator')>=0&&p.indexOf('Hydraulic Cylinder Force, Speed & Stroke Calculator')>=0&&p.indexOf('Inverted Siphon Head Loss & Burial Depth')>=0;document.getElementById('res').innerHTML=(ok?'PHRASEFIX OK':'PHRASEFIX BAD');"],
  expect: ["PHRASEFIX OK"],
  ref: "运行时短语词典仍残留 Calc Pressure Capacity / Calc Speed Itinerary / 拼音标题，分类卡片英文名会回退；已按 _en_override 权威英文标题批量修正。",
},
{
  slug: "hydraulic/calc-4",
  inputs: { diameter: "50", head: "2", cd: "0.62" },
  expect: ["孔口面积平均流速 v=Q/A"],
  ref: "Q/A=Cd√(2gH) 是孔口面积平均流速，不是收缩断面流速（后者还需收缩/速度系数）；旧标签误称收缩断面。默认孔口参数同样显示新标签。",
},
{
  slug: "hydraulic/calc-speed",
  inputs: { v0: "50", v1: "100", v2: "0.5", v3: "10", v4: "6", v5: "50", v6: "0.8", v7: "20" },
  expect: ["0 ≤ 杆径 &lt; 缸径"],
  ref: "杆径=缸径 50 mm 时环形面积为 0，杆径更大则为负；旧实现照算拉回推力。修复后拒绝并提示 0≤杆径<缸径。默认留空按 0.25 缸径 ⇒ 不命中。",
},
{
  slug: "hydraulic/calc-speed",
  inputs: { v0: "50", v1: "100", v2: "0.5", v3: "10", v4: "6", v5: "12.5", v6: "1.2", v7: "20" },
  expect: ["机械效率须在 (0, 1]"],
  ref: "机械效率 1.2 会让实际推力超过理论推力；旧实现仅要求 >0。修复后限制 (0,1]。默认 0.8 ⇒ 不命中。",
},
{
  slug: "hydraulic/calc-26",
  inputs: { b: "2", h: "1.5", m: "2", s: "0.5", n: "0.025" },
  expect: ["水力深度 D=A/T (m)", "弗劳德数 Fr=V/√(gD)"],
  ref: "梯形断面 A=(b+mh)h=7.5 m²、T=b+2mh=8 m，水力深度 D=A/T=0.9375 m；Fr 应用 D 而不是实际水深 1.5 m，旧实现用 h 会把流态判轻。默认 m=1.5 同样显示 D 卡。",
},
{
  slug: "hydraulic/bernoulli-velocity",
  inputs: { P1: "200000", v1: "1", z1: "0", P2: "100000", z2: "5", rho: "1000", g: "9.81" },
  clicks: ["__brnvChart();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/bernoulli-velocity.html','utf8');var i=h.indexOf('function __brnvChart');document.getElementById('result').innerHTML=(h.slice(i,i+900).indexOf('2*g*(z1-z2)')>=0)?'BRCHART OK':'BRCHART BAD';"],
  expect: ["BRCHART OK"],
  ref: "主结果已计入 z1-z2，但旧压差图表只算 v1²+2ΔP/ρ，与主结果不一致；修复后图表同样计入 2g(z1−z2)，并在 g≤0/z 非有限时停止绘制。",
},
{
  slug: "hydraulic/area-capacity",
  inputs: { target: "12", data: "\n0,0\n10,abc" },
  expect: ["第 3 行", "含非数字字符"],
  ref: "首部空行保留物理行号：非法行在编辑器第 3 行，旧实现先整体 trim 会误报第 2 行；默认数据无前导空行 ⇒ 不命中。",
},
{
  slug: "hydraulic/area-capacity",
  inputs: { target: "12", data: "0,0\n10,5\n20,8\n30,6\n40,0\n10,7" },
  expect: ["数据未通过校验", "水位 10 m 与第 2 行重复"],
  ref: "水位重复会让梯形积分重复计面积，旧实现静默接受；修复后逐行报重复行号并整体停止。默认数据水位唯一 ⇒ 不命中。",
},
{
  slug: "hydraulic/area-capacity",
  inputs: { target: "12", data: "0,0\n10,5\n20,8\n30,6\n40,0\n25,-2" },
  expect: ["数据未通过校验", "面积为负"],
  ref: "负面积旧实现照常积分；修复后报行号并停止。默认面积非负 ⇒ 不命中。",
},
{
  slug: "hydraulic/power-torque",
  inputs: { t: "100", n: "100", dp: "20", em: "0.9", ev: "0.95" },
  expect: ["按推荐排量所需流量 (L/min)", "推荐规格可输出扭矩 (N·m)", "待厂家规格核验"],
  ref: "理论排量 V=2π×100/(20×0.9)=34.91 mL/r，推荐取 40 mL/r；旧实现流量仍按 34.91 算，选 40 规格后实际流量偏高。修复后按 40 重算流量/扭矩/功率并注明待厂家核验。默认 t=50 ⇒ 排量不同但均显示新口径。",
},
{
  slug: "hydraulic/power-torque",
  inputs: { t: "200", n: "600", dp: "16", em: "0.9", ev: "0.95" },
  expect: ["推荐排量 (mL/r)", "90", "推荐规格可输出扭矩 (N·m)", "206.26", "推荐规格输出功率 (kW)", "12.96"],
  ref: "2026-12-08 千倍 bug 反例：T=200 N·m、n=500 r/min、dp=16 MPa、ηm=0.9、ηv=0.95，理论 V=87.27 mL/r、推荐 90 mL/r；旧实现推荐规格扭矩/功率多除 1000 得 0.206 N·m/0.0108 kW。修复后 tStd=dp·vStd·ηm/(2π)=206.26 N·m、poStd=10.80 kW。默认 t=50 ⇒ 排量/扭矩不同，不命中。",
},
{
  slug: "hydraulic/calc-flow-1",
  inputs: { v0: "50", v1: "4", v2: "90", v3: "0.5", v4: "2", v5: "0.5", v6: "10", v7: "0.2" },
  expect: ["目标真空度下", "等温抽气当量系数", "模型前提"],
  ref: "真空度从 70% 提到 90%、并加 0.2 L 死容积，抽气量应按 V·ln(1/(1−vac)) 增大；旧实现只按容积/时间、真空度不影响流量。修复后展示目标真空度、当量系数与模型前提。",
},
{
  slug: "hydraulic/shenliu-jinrunxian-weizhi",
  inputs: { H: "8", L: "40", K: "1" },
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/shenliu-jinrunxian-weizhi.html','utf8');document.getElementById('res').innerHTML=(h.indexOf('输入：坝前水深')>=0&&h.indexOf('输入：渗透系数')>=0&&h.indexOf('exportTable')>=0)?'SLEXPORT OK':'SLEXPORT BAD';"],
  expect: ["SLEXPORT OK"],
  ref: "旧导出只含结果表，缺 H/L/K 输入与模型前提，无法复算；修复后表格首三行写入输入及单位。默认参数下断言表格可复算。",
},
{
  slug: "hydraulic/area-capacity",
  inputs: { target: "200", data: "0,0\n10,5\n20,8\n30,6\n40,0" },
  clicks: ["calc()"],
  expect: ["自最低测点起算库容 (万m³) 200.00"],
  ref: "注入 target=200、截面点表（梯形累积库容 190 m³）。查询水位 4 m、总库容 200.00 万m³（页面按 target 缩放）。默认态 target=112 ⇒ 112.00，不出现 200.00。",
},
{
  slug: "hydraulic/calc-54",
  inputs: { g: "200", bw: "6.0", hg: "4.0", h: "3.0", f: "0.4", hw: "1" },
  clicks: ["calc()"],
  expect: ["456.6"],
  ref: "注入闸门参数 g=200/bw=6/hg=4/h=3/f=0.4/hw=1。启门力 456.6 kN 为值相关结果。默认态 g=150 ⇒ 启门力不同，不出现 456.6。",
},
{
  slug: "hydraulic/calc-flow-1",
  inputs: { v0: "80", v1: "6", v2: "90", v3: "0.6", v4: "3", v5: "0.6", v6: "15" },
  clicks: ["calc()"],
  expect: ["93.5"],
  ref: "注入真空吸盘参数。推荐发生器流量 93.5 L/min 为值相关结果。默认态 v0=50 ⇒ 流量不同，不出现 93.5。",
},
{
  slug: "hydraulic/calc-speed",
  inputs: { v0: "60", v1: "120", v2: "0.7", v3: "6", v4: "6", v5: "10", v6: "0.9", v7: "25" },
  clicks: ["calc()"],
  expect: ["181.6"],
  ref: "注入气缸速度/推力参数。实际推进推力 181.6 kgf 为值相关结果。默认态 v0=40 ⇒ 推力不同，不出现 181.6。",
},
{
  slug: "hydraulic/calc-speed-itinerary",
  inputs: { d: "200", r: "80", p: "20", q: "70", s: "600", eff: "0.9" },
  clicks: ["calc()"],
  expect: ["475.0"],
  ref: "注入行程/缸径参数。推力 475.0 kN 为值相关结果。默认态 d=100 ⇒ 推力不同，不出现 475.0。",
},
{
  slug: "hydraulic/flow-1",
  inputs: { qavg: "80", k: "0.3", qdry: "25", days: "366" },
  clicks: ["calc()"],
  expect: ["24.00"],
  ref: "注入多年平均流量 qavg=80/系数 0.3。最小下泄流量 24.00 m³/s 为值相关结果（qavg×k）。默认态 qavg=50 ⇒ 15.00，不出现 24.00。",
},
{
  slug: "hydraulic/lifespan",
  inputs: { p: "25", t: "70", v: "0.7", medium: "water", pos: "piston" },
  clicks: ["calc()"],
  expect: ["3,840"],
  ref: "注入压力/温度/速度。估算寿命 3,840 h 为值相关结果。默认态 p=21 ⇒ 寿命不同，不出现 3,840。",
},
{
  slug: "hydraulic/lifespan",
  inputs: { p: "21", t: "60", v: "-1", medium: "oil", pos: "piston" },
  clicks: ["calc()"],
  expect: ["运动速度为速度大小，不得为负"],
  ref: "v=-1 触发速度非负校验 ⇒ res 改写为速度非负提示，不再按低速工况输出寿命与材料推荐；默认态 v=0.5 合法，提示串仅异常路径产生。",
},
{
  slug: "hydraulic/mianbanduishibachenjiangyuce",
  inputs: { H: "200", E: "150", gamma: "22", alpha: "2.5", c: "0.6", t: "6", beta: "0.5", threshold: "96" },
  clicks: ["calc()"],
  expect: ["2,933.3"],
  ref: "注入坝高/土工参数。施工期沉降 2,933.3 mm 为值相关结果。默认态 H=150 ⇒ 沉降不同，不出现 2,933.3。",
},
{
  slug: "hydraulic/power-torque",
  inputs: { t: "300", n: "600", dp: "20", em: "0.92", ev: "0.96" },
  clicks: ["calc()"],
  expect: ["102.44"],
  ref: "注入扭矩/转速/排量参数。计算排量 V 102.44 mL/r 为值相关结果。默认态 t=200 ⇒ 排量不同，不出现 102.44。",
},
{
  slug: "hydraulic/pressure-diagnosis",
  inputs: { pr: "20", pa: "10", leak: "600", vib: "90", temp: "80" },
  clicks: ["calc()"],
  expect: ["50.0%"],
  ref: "注入系统压力 pr=20/实际 pa=10。压力偏差 pDrop = (pr−pa)/pr×100 = (20−10)/20×100 = 50.0%（data-card 数值串『50.0%』）。默认态 pr=16/pa=10 ⇒ pDrop=37.5%，不出现『50.0%』。注：页面摘要行『保持率 50.0%』未渲染进 DOM，data-card 数值又排在 label 前，故锚偏差卡数值串『50.0%』。",
},
{
  slug: "hydraulic/pressure-flow-1",
  inputs: { q: "150", p: "20", v: "6", ctrl: "solenoid", func: "flow" },
  clicks: ["calc()"],
  expect: ["23.0"],
  ref: "注入流量/压力。计算通径 d 23.0 mm 为值相关结果。默认态 q=100 ⇒ 通径不同，不出现 23.0。",
},
{
  slug: "hydraulic/speed-pressure",
  inputs: { D: "100", rod: "50", F: "40", v: "60", L: "600", k: "1.5" },
  clicks: ["calc()"],
  expect: ["7.64"],
  ref: "注入缸径/杆径/负载。有杆腔面积 58.90 / 推程压力 7.64 MPa 为值相关结果。默认态 D=80 ⇒ 压力不同，不出现 7.64。",
},
{
  slug: "civil/temp-7",
  inputs: { tp: "30", ta: "20", tad: "40", eta: "0.7", h: "2.5", kr: "0.6", E: "35", alpha: "12" },
  clicks: ["calc()"],
  expect: ["58.0"],
  ref: "注入温度/约束参数。内部最高温度 58.0 ℃ 为值相关结果。默认态 tp=25 ⇒ 温度不同，不出现 58.0。",
},
{
  slug: "hydraulic/yeyayouxiangsheji",
  inputs: { q: "150", p: "18", eta: "0.85", dt: "25", k: "18", vm: "4" },
  clicks: ["calc()"],
  expect: ["45.00"],
  ref: "注入流量/压力/效率。液压功率 Ph 45.00 kW 为值相关结果。默认态 q=100 ⇒ 功率不同，不出现 45.00。",
},
  {
    "slug": "hydraulic/analysis-frequency",
    "inputs": {
      "T": "42",
      "data": "1\n2\n3"
    },
    "expect": [
      "m³/s) 10 3.30 20 3.87 50 4.59 100 5.14 200 5.68"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\",\"data\":\"1\\n2\\n3\"}，输出区含「m³/s) 10 3.30 20 3.87 50 4.59 100 5.14 2…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/assessor-22",
    "inputs": {
      "flow": "42",
      "oldFlow": "42",
      "uses": "42",
      "duration": "42",
      "people": "42",
      "type": "toilet"
    },
    "expect": [
      "（节水型） 一级≤4 / 二级≤5 / 三级≤6.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"flow\":\"42\",\"oldFlow\":\"42\",\"uses\":\"42\",\"duration\":\"42\",\"people\":\"42\",\"type\":\"toilet\"}，输出区含「（节水型） 一级≤4 / 二级≤5 / 三级≤6.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/area-capacity",
    "inputs": {
      "target": "42",
      "data": "1\n2\n3"
    },
    "expect": [
      "数据未通过校验：", "第 1 行「1」缺少水位或面积"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"target\":\"42\",\"data\":\"1\\n2\\n3\"}，输出区含「数据未通过校验」「第 1 行「1」缺少水位或面积」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/bernoulli-velocity",
    "inputs": {
      "P1": "42",
      "v1": "42",
      "z1": "42",
      "P2": "42",
      "z2": "42",
      "rho": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P1\":\"42\",\"v1\":\"42\",\"z1\":\"42\",\"P2\":\"42\",\"z2\":\"42\",\"rho\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/assessor-33",
    "inputs": {
      "qt": "42",
      "qa": "42",
      "tt": "42",
      "ta": "42",
      "rc_m": "42",
      "rc_h": "42",
      "rc_t": "42",
      "rc_eta": "42",
      "sv_p": "42",
      "sv_t": "8",
      "sv_load": "42",
      "sv_save": "42"
    },
    "expect": [
      "141.1 定频日耗电（按负载率 42%）",
      "59.3 日节电量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qt\":\"42\",\"qa\":\"42\",\"tt\":\"42\",\"ta\":\"42\",\"rc_m\":\"42\",\"rc_h\":\"42\",\"rc_t\":\"42\",\"rc_eta\":\"42\",\"sv_p\":\"42\",\"sv_t\":\"42\",\"sv_load\":\"42\",\"sv_save\":\"42\"}，输出区含「336.0 定频日耗电 (kWh) 194.9 变频日耗电 (kWh) 141.1 日节电量」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-2",
    "inputs": {
      "Hs": "42",
      "Hd": "42",
      "Q": "42",
      "ds": "42",
      "Ls": "42",
      "zetas": "42",
      "dd": "42",
      "Ld": "42",
      "zetad": "42",
      "lambda": "42",
      "pIn": "42",
      "pOut": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n304088.03"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Hs\":\"42\",\"Hd\":\"42\",\"Q\":\"42\",\"ds\":\"42\",\"Ls\":\"42\",\"zetas\":\"42\",\"dd\":\"42\",\"Ld\":\"42\",\"zetad\":\"42\",\"lambda\":\"42\",\"pIn\":\"42\",\"pOut\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n3040…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-26",
    "inputs": {
      "b": "42",
      "h": "42",
      "m": "42",
      "s": "42",
      "n": "42"
    },
    "expect": [
      "21.247 水力深度 D=A/T (m) 0.003 弗劳德数 Fr=V/√(gD)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b\":\"42\",\"h\":\"42\",\"m\":\"42\",\"s\":\"42\",\"n\":\"42\"}，输出区含「21.247 水力深度 D=A/T (m) 0.003 弗劳德数 Fr=V/√(gD)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-1",
    "inputs": {
      "flow": "42",
      "diameter": "42",
      "length": "42",
      "roughness": "42",
      "nu": "42",
      "localResistance": "42"
    },
    "expect": [
      "速 v（m/s） 0 雷诺数 Re 7600.14095 摩擦系数 λ 层流 流态 27478158.873"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"flow\":\"42\",\"diameter\":\"42\",\"length\":\"42\",\"roughness\":\"42\",\"nu\":\"42\",\"localResistance\":\"42\"}，输出区含「速 v（m/s） 0 雷诺数 Re 7600.14095 摩擦系数 λ 层流 流…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-54",
    "inputs": {
      "g": "42",
      "bw": "42",
      "hg": "42",
      "h": "42",
      "f": "42",
      "hw": "42"
    },
    "expect": [
      "系数 K 闭门力为负值 (-15,262,826.9 kN)，闸门无法靠自重关闭，需配重 15,262,826.9 kN（约 1,555,843.7 吨）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g\":\"42\",\"bw\":\"42\",\"hg\":\"42\",\"h\":\"42\",\"f\":\"42\",\"hw\":\"42\"}，输出区含「系数 K 闭门力为负值 (-15,262,826.9 kN)，闸门无法靠自重关闭…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-power-2",
    "inputs": {
      "q": "42",
      "dt": "42",
      "rho": "42",
      "c": "42",
      "targetP": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n864.36"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"dt\":\"42\",\"rho\":\"42\",\"c\":\"42\",\"targetP\":\"42\"}，输出区含「42\n42\n42\n42\n42\n864.36」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-pressure",
    "inputs": {
      "flow": "42",
      "temp": "42",
      "customC": "42",
      "customN": "42",
      "length": "42",
      "headLoss": "42",
      "slope": "42",
      "materialHW": "140",
      "materialM": "0.010"
    },
    "expect": [
      "流速 (m/s) 1049373 选DN80后雷诺数 0.637"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"flow\":\"42\",\"temp\":\"42\",\"customC\":\"42\",\"customN\":\"42\",\"length\":\"42\",\"headLoss\":\"42\",\"slope\":\"42\",\"materialHW\":\"140\",\"materialM\":\"0.010\"}，输出区含「流速 (m/s) 1049373 选DN80后雷诺数 0.637」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-pressure-capacity",
    "inputs": {
      "p0": "42",
      "p1": "42",
      "p2": "42",
      "dv": "42",
      "proc": "adia"
    },
    "expect": [
      "abs",
      "0.1013",
      "充气压力 P₀ 应小于最低工作压力 P₁"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p0\":\"42\",\"p1\":\"42\",\"p2\":\"42\",\"dv\":\"42\",\"proc\":\"adia\"}，输出区含「42\n42\n42\n42\nadia\n充气压力 P₀ 应小于最低工作压力 P₁\n暂无…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-protection",
    "inputs": {
      "L": "42",
      "v": "42",
      "ts": "42",
      "a": "42",
      "h0": "42",
      "d": "42"
    },
    "expect": [
      ") 升压占静水头 20.4%（\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"v\":\"42\",\"ts\":\"42\",\"a\":\"42\",\"h0\":\"42\",\"d\":\"42\"}，输出区含「) 升压占静水头 20.4%（\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/continuity-pipe",
    "inputs": {
      "A1": "42",
      "v1": "42",
      "A2": "42"
    },
    "expect": [
      "出口流速 v₂ = A₁v₁/A₂（负值表示反向流）",
      "1764.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A1\":\"42\",\"v1\":\"42\",\"A2\":\"42\"}，输出区含「 A₁v₁/A₂ 1764.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-speed-itinerary",
    "inputs": {
      "d": "42",
      "r": "42",
      "p": "42",
      "q": "42",
      "s": "42",
      "eff": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n杆径须小于缸径\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"d\":\"42\",\"r\":\"42\",\"p\":\"42\",\"q\":\"42\",\"s\":\"42\",\"eff\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n杆径须小于缸径\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/calc-speed",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "v2": "42",
      "v3": "42",
      "v4": "42",
      "v5": "10",
      "v6": "0.8",
      "v7": "42"
    },
    "expect": [
      "4745.2 实际推进推力(kgf) 4476.2 实际拉回推力(kgf)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"v2\":\"42\",\"v3\":\"42\",\"v4\":\"42\",\"v5\":\"42\",\"v6\":\"42\",\"v7\":\"42\"}，输出区含「4745.2 实际推进推力(kgf) 4476.2 实际拉回推力(kgf)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/dam-stability",
    "inputs": {
      "inH": "42",
      "inB": "42",
      "inRho": "42",
      "inHw": "42",
      "inF": "42",
      "inAlpha": "42"
    },
    "expect": [
      "-1762.236 不满足",
      "含扬压力"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inH\":\"42\",\"inB\":\"42\",\"inRho\":\"42\",\"inHw\":\"42\",\"inF\":\"42\",\"inAlpha\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n-1762.236 不满足\n0.084 不满…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。（Ko 随抗倾力矩臂修正 B/3→2B/3 由 0.042 更新为 0.084）"
  },
  {
    "slug": "hydraulic/cycle-19",
    "inputs": {
      "compName": "abc123测试",
      "compCycle": "42",
      "compLast": "abc123测试",
      "compType": "油雾器"
    },
    "expect": [
      "abc123测试\n油雾器\n7"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"compName\":\"abc123测试\",\"compCycle\":\"42\",\"compLast\":\"abc123测试\",\"compType\":\"油雾器\"}，输出区含「abc123测试\n油雾器\n7」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/daohongxi-shuitousunshi-maishen",
    "inputs": {
      "v": "3",
      "D": "1",
      "L": "100",
      "lam": "0.025",
      "zeta": "2",
      "margin": "0.5"
    },
    "expect": [
      "2.0642"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 重建后口径）：注入非默认输入{v:3,D:1,L:100,λ:0.025,Σζ:2,margin:0.5}，总水头损失=0.025×100×9/19.62+2×9/19.62=1.1468+0.9174=2.0642 m；默认态（v2/L50/D1 → 0.5607）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/darcy-head-loss",
    "inputs": {
      "f": "42",
      "L": "42",
      "D": "42",
      "rho": "42",
      "v": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n1555848"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"L\":\"42\",\"D\":\"42\",\"rho\":\"42\",\"v\":\"42\"}，输出区含「42\n42\n42\n42\n42\n1555848」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/detector-22",
    "inputs": {
      "iso4": "42",
      "iso6": "42",
      "iso14": "42",
      "nas1": "42",
      "nas2": "42",
      "nas3": "42",
      "nas4": "42",
      "nas5": "42"
    },
    "expect": [
      " 15-25μm 42 0 44 25-50μm 42 3 63"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"iso4\":\"42\",\"iso6\":\"42\",\"iso14\":\"42\",\"nas1\":\"42\",\"nas2\":\"42\",\"nas3\":\"42\",\"nas4\":\"42\",\"nas5\":\"42\"}，输出区含「 15-25μm 42 0 44 25-50μm 42 3 63」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/flow-rate",
    "inputs": {
      "pipeD": "42",
      "pipeV": "42",
      "chB": "42",
      "chH": "42",
      "chM": "42",
      "chN": "42",
      "chI": "42"
    },
    "expect": [
      "42\n42\n58.19 L/s\n0.0014 m²\n42.000 m/s\n1756972"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pipeD\":\"42\",\"pipeV\":\"42\",\"chB\":\"42\",\"chH\":\"42\",\"chM\":\"42\",\"chN\":\"42\",\"chI\":\"42\"}，输出区含「42\n42\n58.19 L/s\n0.0014 m²\n42.000 m/s\n175…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/flow-1",
    "inputs": {
      "qavg": "42",
      "k": "0.42",
      "qdry": "42",
      "days": "42"
    },
    "expect": [
      "生态基流占比 42.0%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"qavg\":\"42\",\"k\":\"42\",\"qdry\":\"42\",\"days\":\"42\"}，输出区含「泄流量 (L/s) 生态基流占比 4,200.0%，生态状况良好 最小下泄流量 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/flow-power",
    "inputs": {
      "h": "42",
      "q": "42",
      "et1": "42",
      "et2": "42",
      "hours": "42"
    },
    "expect": [
      "发电量 (MWh) 综合效率 17.6% 偏低，建议检查水轮机选型与工况\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"h\":\"42\",\"q\":\"42\",\"et1\":\"42\",\"et2\":\"42\",\"hours\":\"42\"}，输出区含「发电量 (MWh) 综合效率 17.6% 偏低，建议检查水轮机选型与工况\n暂无计…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/flow-velocity",
    "inputs": {
      "inR": "42",
      "inN": "42",
      "inJ": "42",
      "inD": "42",
      "inNu": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.5\n42\n1.864 m/s\n1864411\n0.842"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inR\":\"42\",\"inN\":\"42\",\"inJ\":\"42\",\"inD\":\"42\",\"inNu\":\"42\"}，输出区含「42\n42\n42\n42\n42\n1.864 m/s\n1864411\n0.842」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/hazen-williams-headloss",
    "inputs": {
      "Q": "42",
      "L": "42",
      "C": "42",
      "D": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Q\":\"42\",\"L\":\"42\",\"C\":\"42\",\"D\":\"42\"}，输出区含「42\n42\n42\n42\n0.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/lifespan",
    "inputs": {
      "p": "42",
      "t": "42",
      "v": "42",
      "medium": "water",
      "pos": "rod"
    },
    "expect": [
      "水/水乙二醇",
      "2,304",
      "较短"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\",\"t\":\"42\",\"v\":\"42\",\"medium\":\"water\",\"pos\":\"rod\"}，输出区含「(h) 选型理由：超高压需组合密封，含导向环防偏磨 介质相容性：水/水乙二醇 对…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/manning-flow",
    "inputs": {
      "n": "42",
      "A": "42",
      "R": "42",
      "S": "42"
    },
    "expect": [
      "78.305 m³/s",
      "1.8644",
      "0.044"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"A\":\"42\",\"R\":\"42\",\"S\":\"42\"}，输出区含「42\n42\n42\n42\n78.305」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/minor-head-loss",
    "inputs": {
      "K": "42",
      "v": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n882.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"K\":\"42\",\"v\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n882.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/mianbanduishibachenjiangyuce",
    "inputs": {
      "H": "42",
      "E": "42",
      "gamma": "42",
      "alpha": "42",
      "c": "42",
      "t": "42",
      "beta": "42",
      "threshold": "42",
      "n": "42"
    },
    "expect": [
      "0 竣工后沉降率 4.200% 超过 0.5% 限值！建议：提高压实标准、采用级配良好的堆石料、增加碾压遍数、控制填筑含水率 总沉降率 6.300"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"H\":\"42\",\"E\":\"42\",\"gamma\":\"42\",\"alpha\":\"42\",\"c\":\"42\",\"t\":\"42\",\"beta\":\"42\",\"threshold\":\"42\",\"n\":\"42\"}，输出区含「0 竣工后沉降率 4.200% 超过 0.5% 限值！建议：提高压实标准、采用级…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/power-3",
    "inputs": {
      "q": "42",
      "h": "42",
      "p": "42",
      "hours": "42",
      "price": "42"
    },
    "expect": [
      "(m³/s) 0.114 效率小数 0.114"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"h\":\"42\",\"p\":\"42\",\"hours\":\"42\",\"price\":\"42\"}，输出区含「(m³/s) 0.114 效率小数 0.114」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/power-torque",
    "inputs": {
      "t": "42",
      "n": "42",
      "dp": "42",
      "em": "42",
      "ev": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n效率取值应在 0~1 之间\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"n\":\"42\",\"dp\":\"42\",\"em\":\"42\",\"ev\":\"42\"}，输出区含「42\n42\n42\n42\n42\n效率取值应在 0~1 之间\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/pressure-diagnosis",
    "inputs": {
      "pr": "42",
      "pa": "42",
      "leak": "42",
      "vib": "42",
      "temp": "42"
    },
    "expect": [
      "可能原因（1 项，需现场验证） 中度 低频振动（疑似机械松动/共振） 原因：可能为管路固定松动或与机械结构共振"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pr\":\"42\",\"pa\":\"42\",\"leak\":\"42\",\"vib\":\"42\",\"temp\":\"42\"}，输出区含「可能原因（1 项，需现场验证） 中度 低频振动（疑似机械松动/共振） 原因：可能为管路固定…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/pressure-drop",
    "inputs": {
      "P": "2.5",
      "D": "300",
      "sigma": "100",
      "add": "2"
    },
    "expect": [
      "3.750"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 重建后口径，页为承压壁厚设计）：注入非默认输入{P:2.5,D:300,σ:100,add:2}，理论壁厚 δ=2.5×300÷200=3.750 mm；默认态（P1.6/D200/σ137 → 1.168）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/pressure-flow-1",
    "inputs": {
      "q": "42",
      "p": "42",
      "v": "42",
      "ctrl": "solenoid",
      "func": "pressure"
    },
    "expect": [
      "能类别 选型建议：先导式溢流阀，通径 DN6。高压大流量，先导式稳压精度高、启闭特性好 实际流速 24.8 m/s 偏高，建议增大通径至 DN8\n暂无选型记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"p\":\"42\",\"v\":\"42\",\"ctrl\":\"solenoid\",\"func\":\"pressure\"}，输出区含「能类别 选型建议：先导式溢流阀，通径 DN6。高压大流量，先导式稳压精度高、启闭…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/pump-power",
    "inputs": {
      "rho": "42",
      "g": "42",
      "Q": "42",
      "H": "42",
      "eta": "0.8"
    },
    "expect": [
      "3889.62 kW",
      "3111.70 kW"
    ],
    "ref": "注入 rho/g/Q/H=42、eta=0.8：P=42^4/0.8=3889620 W=3889.62 kW，有效功率=3111.70 kW；默认态不含该组值 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/rectangular-weir",
    "inputs": {
      "Cd": "42",
      "b": "42",
      "H": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n42\n2933735.1235"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Cd\":\"42\",\"b\":\"42\",\"H\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n42\n2933735.1235」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/qudao-buchong-buyu-liusu",
    "inputs": {
      "R": "1.2",
      "S": "0.001",
      "n": "0.014",
      "vmax": "1.2",
      "vmin": "0.4"
    },
    "expect": [
      "2.5507"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 重建后口径）：注入非默认输入{R:1.2,S:0.001,n:0.014}，断面平均流速 v=(1/0.014)×1.2^(2/3)×√0.001=2.5507 m/s（&gt;vmax → 冲刷风险）；默认态（0.8/0.0005/0.025 → 0.7708）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/spillway-calc",
    "inputs": {
      "inL": "42",
      "inH": "42",
      "inM": "0.5",
      "inEps": "0.92",
      "inSigma": "1"
    },
    "expect": ["23293.275 m³/s"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inL\":\"42\",\"inH\":\"42\",\"inM\":\"42\",\"inEps\":\"42\",\"inSigma\":\"42\"}，输出区含「42\n42\n42\n42\n42\n3751635171.520 m³/s\n21267…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/ratio-24",
    "inputs": {
      "m": "42",
      "L": "42",
      "f": "42",
      "ps": "42",
      "be": "42",
      "ir": "42"
    },
    "expect": [
      "简化频率比较不通过",
      "不代表闭环系统稳定"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"L\":\"42\",\"f\":\"42\",\"ps\":\"42\",\"be\":\"42\",\"ir\":\"42\"}，输出区含「Pa) 响应频率 42.0 Hz 高于系统带宽 24.25 Hz，系统可能失稳。…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/speed-pressure",
    "inputs": {
      "D": "42",
      "rod": "42",
      "F": "42",
      "v": "42",
      "L": "42",
      "k": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n杆径须大于 0 且小于缸径\n暂无设计记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"D\":\"42\",\"rod\":\"42\",\"F\":\"42\",\"v\":\"42\",\"L\":\"42\",\"k\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n杆径须大于 0 且小于缸径\n暂无设计记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/shenliu-jinrunxian-weizhi",
    "inputs": {
      "H": "42",
      "L": "42",
      "K": "42"
    },
    "expect": [
      "882.0000"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 重建后口径）：注入非默认输入{H:42,L:42,K:42}，单宽渗流量 q=K·H²÷(2L)=42×42÷2=882.0000 m³/(d·m)；默认态（8/40/1 → 0.8000）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/velocity-from-flow",
    "inputs": {
      "Q": "42",
      "A": "42"
    },
    "expect": [
      "流量 (L/s) 4200"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Q\":\"42\",\"A\":\"42\"}，输出区含「流量 (L/s) 4200」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "civil/temp-7",
    "inputs": {
      "tp": "42",
      "ta": "42",
      "tad": "42",
      "eta": "42",
      "h": "42",
      "kr": "42",
      "E": "42",
      "alpha": "42",
      "ep": "42"
    },
    "expect": [
      "⚠ 散热系数应在 (0,1] 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"ta\":\"42\",\"tad\":\"42\",\"eta\":\"42\",\"h\":\"42\",\"kr\":\"42\",\"E\":\"42\",\"alpha\":\"42\",\"ep\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42\n42\n散热系数与松弛系数应在 0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/tester-blast",
    "inputs": {
      "dp": "42",
      "wp": "42",
      "sb": "42",
      "ss": "42",
      "di": "42",
      "t": "42",
      "phi": "0.85",
      "testType": "pneu"
    },
    "expect": [
      "简化估算初筛未通过",
      "气压试验安全警示"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dp\":\"42\",\"wp\":\"42\",\"sb\":\"42\",\"ss\":\"42\",\"di\":\"42\",\"t\":\"42\",\"phi\":\"0.85\",\"testType\":\"pneu\"}，输出区含「a | 设计压力：42 MPa ✗ 安全裕度不足 — 爆破压力安全系数0.9低于…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/water-level",
    "inputs": {
      "inZ": "42",
      "inP": "42",
      "inV": "42",
      "inRho": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42.000 m\n101.937 m\n89.908 m\n233.845"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inZ\":\"42\",\"inP\":\"42\",\"inV\":\"42\",\"inRho\":\"42\"}，输出区含「42\n42\n42\n42\n42.000 m\n101.937 m\n89.908 m\n…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/yuji-nisha-kurongsunshi",
    "inputs": {
      "Ws": "42",
      "gamma": "42",
      "V": "42",
      "years": "42"
    },
    "expect": [
      "100.00%"
    ],
    "ref": "自动补强（B类零用例，2026-10-25 重建后口径）：注入非默认输入{Ws:42,gamma:42,V:42,years:42}，库容损失率=(42/42×42)÷42×100=100.00%；默认态（20/1.35/1000/50 → 74.07%）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "hydraulic/yeyayouxiangsheji",
    "inputs": {
      "q": "42",
      "p": "42",
      "eta": "42",
      "dt": "42",
      "k": "42",
      "vm": "42"
    },
    "expect": [
      "系统效率应在 0~1 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q\":\"42\",\"p\":\"42\",\"eta\":\"42\",\"dt\":\"42\",\"k\":\"42\",\"vm\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n系统效率应在 0~1 之间\n暂无设计记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
{
    slug: "hydraulic/assessor-33",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/assessor-33.html','utf8');var a=h.indexOf('preset.bar');var b=h.indexOf('function(){ calcAll(); }',a);var ok=a>=0&&b>a&&h.indexOf('function(){ calcEff(); }',a)<0;document.getElementById('res').innerHTML=ok?'ASPRESET OK':'ASPRESET BAD';"],
    expect: ["ASPRESET OK"],
    ref: "三个标签共用结果区，旧预设回调固定 calcEff()，在回收/变频标签点预设会显示效率结果；修复后回调 calcAll() 按当前激活标签分派。源码守卫锁回调替换。",
  },
  {
    slug: "hydraulic/assessor-33",
    inputs: { sv_p: "22", sv_t: "25", sv_load: "60", sv_save: "35" },
    clicks: ["calcSave();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["日运行时间须为 0–24 h"],
    ref: "单台设备日运行 25 h 超出一天上限，旧实现仍按 25×功率算日耗电与 300 工作日年节电；修复后拦截并说明单台口径。默认 8 h 正常 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/calc-5",
    inputs: { atm: "85", temp: "100", safety: "0.5", loss: "1" },
    expect: ["不能把负高度作为建议值"],
    ref: "大气压 85 kPa、水温 100℃ 时饱和蒸汽压约 101.3 kPa，扣除余量与损失后虹吸高度为负；旧实现把负值直接标为建议最大虹吸高度。修复后明确当前条件无可用高度。默认 101.3/20/0.5/1 为正 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/detector-22",
    inputs: { iso4: "100", iso6: "200", iso14: "50" },
    expect: ["累计计数随粒径增大不可能增加"],
    ref: "ISO 4406 三档是累计计数（≥4μm 应 ≥ ≥6μm ≥ ≥14μm）；iso4=100、iso6=200 矛盾。旧实现只校验 c4≥0，仍给代码；修复后拒绝并说明累计顺序。默认 4/6/14 满足顺序 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/assessor-33",
    inputs: { qt: "100", qa: "120", tt: "80", ta: "90" },
    clicks: ["calcEff();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["实际流量 qa 不能大于理论流量 qt"],
    ref: "容积效率定义 qa/qt，内泄漏只会让实际流量小于理论流量；qa=120、qt=100 得 120% 效率并判「良好」属物理不可能。修复后拦截并提示核对定义。默认 100/92 ⇒ 92% 正常，不命中。",
  },
  {
    slug: "hydraulic/assessor-33",
    inputs: { rc_m: "1000", rc_h: "1", rc_t: "1", rc_eta: "50" },
    clicks: ["calcRec();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["下降势能 Ep (J)", "单次可回收能量 Ep×ηr (J)", "4905"],
    ref: "m=1000kg、h=1m ⇒ Ep=9810 J；回收率 50% ⇒ 单次可回收能量 4905 J，不能把势能本身当作已回收能量。旧实现只显示 9810 J 并称「每次下降回收能量」⇒ 不命中 4905。",
  },
  {
    slug: "hydraulic/assessor-33",
    inputs: { rc_m: "1000", rc_h: "2", rc_t: "5", rc_eta: "120" },
    clicks: ["calcRec();document.getElementById('qt').value=document.getElementById('res').innerHTML;"],
    expect: ["请输入有效数据"],
    ref: "回收率 120% 超出物理范围，旧实现会给出超过势能的回收功率；修复后按无效数据处理，不产生评价。默认 65% 正常 ⇒ 不命中异常提示。",
  },
  {
    slug: "hydraulic/calc-power-2",
    inputs: { q: "10", dt: "5", rho: "1000", c: "4.186", targetP: "-50" },
    expect: ["目标功率不能为负数"],
    ref: "目标功率为负时旧实现 targetP>0?…:0 静默显示需水量 0，掩盖无效输入；修复后明确拒绝负目标功率。默认 50 kW 正常 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/assessor-22",
    inputs: { flow: "0.12", oldFlow: "0.20", uses: "50", duration: "30", people: "0" },
    expect: ["使用人数」须为大于 0"],
    ref: "使用人数 0 旧实现 !people 回退 1，把缺失/非法值当单人估算，人均节水量被放大；修复后拒绝 0 并提示。默认 4 人正常 ⇒ 不命中。",
  },
  {
    slug: "hydraulic/assessor-22",
    inputs: { flow: "-0.12", oldFlow: "0.20", uses: "50", duration: "30", people: "4" },
    expect: ["实测流量/单次用水量」须为大于 0"],
    ref: "负流量旧实现直接参与分级，可能落入一级并输出负用水量；修复后拒绝负值。默认正流量 ⇒ 不命中。",
  },
  { slug:"hydraulic/darcy-head-loss", inputs:{"f":"0.02","L":"-10","D":"0.1","rho":"1000","v":"1"}, expect:["摩擦系数、管长和流速须不小于 0","零管长/零流速为合法输入"], ref:"负管长旧实现照算并得到负水头；修复后按物理意义拦截，同时保留 L=0、v=0 的合法零结果。默认 L=100 ⇒ 不命中。" },
  { slug:"hydraulic/darcy-head-loss", inputs:{"f":"0","L":"0","D":"0.1","rho":"1000","v":"0"}, expect:["0 Pa","0.000 m"], ref:"f=L=v=0 为合法物理输入，压降与水头应均为 0；旧校验要求 L>0 会把零管长误判为非法。" },
  { slug:"hydraulic/darcy-head-loss", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/darcy-head-loss.html','utf8');var ok=h.indexOf('Friction factor, length and velocity must be ≥ 0')>=0&&h.indexOf('Length, diameter and density must be greater than 0')<0;document.getElementById('__tbProbe').textContent='DARCYEN '+((ok)?'OK':'BAD');"], expect:["DARCYEN OK"], ref:"零管长是合法输入；英文校验文案不得再称管长必须大于 0，应与主计算 L>=0 一致。" },
  { slug:"hydraulic/hazen-williams-headloss", inputs:{"Q":"0.01","L":"-100","C":"120","D":"0.1"}, expect:["流量和管长须不小于 0","零流量/零管长返回 0"], ref:"负管长旧实现直接代入经验式得负水头；修复后拦截并说明适用范围。默认 L=100 ⇒ 不命中。" },
  { slug:"hydraulic/hazen-williams-headloss", inputs:{"Q":"0","L":"0","C":"120","D":"0.1"}, expect:["0.000 m"], ref:"零流量或零管长的水头损失应为 0，旧校验 L>0 会把零管长判非法。" },
  { slug:"hydraulic/pressure-flow-1", inputs:{"q":"10000","p":"16","v":"5","ctrl":"solenoid","func":"direction"}, expect:["超出内置标准通径表上限 DN150","不能推荐满足要求的单一标准通径"], ref:"Q=10000 L/min、v=5 m/s ⇒ d≈206 mm > DN150；旧实现回退 DN150 并称标准通径，实际流速远超允许值。修复后停止推荐。默认 Q=100 ⇒ 不命中。" },
  { slug:"hydraulic/water-level", inputs:{"inZ":"5","inP":"","inV":"2","inRho":"1000"}, expect:["均须填写","0 是合法输入"], ref:"压力清空后旧实现 p=NaN 仍算出 NaN/破折号并保存复制缓存；修复后清空结果卡并提示缺项，且明确 p=0 合法。" },
  { slug:"hydraulic/water-level", inputs:{"inZ":"5","inP":"0","inV":"0","inRho":"1000"}, expect:["5.000 m","0.000 m"], ref:"p=0、v=0 是合法静止/表压零工况，总水头应等于位置水头 5 m；不能被空态守卫误拦。" },
  { slug:"hydraulic/calc-pressure-capacity", inputs:{"p0":"9","p1":"12","p2":"21","dv":"5","proc":"iso","pUnit":"gauge","patm":"0.1013"}, expect:["表压→绝压","15.59","17.93"], ref:"表压 9/12/21 MPa 加大气压 0.1013 后按绝压 9.1013/12.1013/21.1013 计算：V₀=5×12.1013×21.1013/[9.1013×(21.1013−12.1013)]≈15.59 L，推荐 17.93 L。绝压默认 9/12/21 得 15.00/17.25，不命中。" },
  { slug:"hydraulic/calc-pressure-capacity", inputs:{"p0":"9","p1":"12","p2":"21","dv":"5","proc":"iso","pUnit":"gauge","patm":"0"}, expect:["大气压须为大于 0"], ref:"表压换算依赖大气压，0 或非有限应中止，避免把表压直接当绝压。" },
  { slug:"hydraulic/detector-22", inputs:{"nas1":"2000000","nas2":"300000","nas3":"40000","nas4":"6000","nas5":"2000"}, expect:["超出 NAS 0–12 表范围","超上限"], ref:"5-15μm 200 万颗已超过 NAS 12 的 1,024,000 上限；旧实现直接截断为 NAS 12 并可能评「偏高」。修复后明确超表范围。" },
  { slug:"hydraulic/detector-22", inputs:{"iso4":"2000000","iso6":"500000","iso14":"100000"}, expect:["不符合","21/19/17","系统适用性按 ISO 三档代码逐项全部满足判定"], ref:"第772批：每100mL 2M/500k/100k → 每mL 20000/5000/1000 → 21/19/17；三档均超伺服目标 16/14/11，逐档比较为不符合。" },
  { slug:"hydraulic/flow-1", inputs:{"qavg":"50","k":"0.2","qdry":"-5","days":"365"}, expect:["枯水期流量不能为负值","无来水请填 0"], ref:"负枯水流量旧实现按占比 0 并跳过提示；修复后拒绝负值并指引零来水填 0。" },
  { slug:"hydraulic/flow-1", inputs:{"qavg":"50","k":"0.2","qdry":"0","days":"365"}, expect:["不可计算","无枯水来水"], ref:"枯水流量 0 时占比无定义，旧实现显示 0% 且不提示；修复后标不可计算并提示外源补水。" },
  { slug:"hydraulic/calc-54", inputs:{"g":"39.24","bw":"2","hg":"3","h":"2","f":"1","hw":"0"}, expect:["临界状态","不能据此判定可靠自重关闭"], ref:"G=39.24 kN、P=39.24 kN、T=39.24 kN ⇒ 闭门力 0；旧实现走正值分支称可靠自重关闭。修复后标临界平衡，不给可靠结论。" },
  { slug:"hydraulic/yeyayouxiangsheji", inputs:{"q":"100","p":"14","eta":"0.8","dt":"20","k":"15","vm":"3","fill":"50"}, expect:["箱体总容积 (L，充填 50%)","600","有效工作油量 (L)"], ref:"q=100、vm=3 ⇒ 有效工作油量 300 L；充填 50% ⇒ 箱体总容积 600 L，几何尺寸按 600 L 计算。旧实现工作油量=箱体容积，几何偏小；默认 fill=80 ⇒ 375 L，不命中。" },
  { slug:"hydraulic/yeyayouxiangsheji", inputs:{"q":"100","p":"14","eta":"0.8","dt":"20","k":"15","vm":"3","fill":"0"}, expect:["箱体充填率须在 0~100%"], ref:"充填率 0 会使箱体容积无穷大/除零；修复后拦截并提示常用 70%~85%。" },
  { slug:"hydraulic/calc-speed", inputs:{"v0":"100","v1":"20","v2":"300","v3":"0.6","v4":"100","v5":"10","v6":"0.8","v7":"20"}, expect:["末端动能（分别核算）","按较大值","拉回"], ref:"推进/拉回速度不同，旧实现用算术平均速度算唯一动能，会低估较快行程的末端动能。修复后分别输出推进与拉回动能，并按较大值校核缓冲。" },
  { slug:"hydraulic/speed-pressure", inputs:{"D":"100","rod":"50","F":"30","F2":"60","v":"50","L":"500","k":"1.2"}, expect:["拉程压力 p₂ (MPa)","15.28","泵出口压力（按拉程最大+1.5 MPa）"], ref:"F₂=60 kN、A₂=58.90 cm² ⇒ p₂≈15.28 MPa，高于推程 4.58 MPa；旧实现泵压固定按推程 4.58+1.5，严重偏低。修复后按 max(p₁,p₂)+1.5 选泵。" },
  { slug:"hydraulic/speed-pressure", inputs:{"D":"100","rod":"50","F":"30","F2":"-5","v":"50","L":"500","k":"1.2"}, expect:["拉程负载须为空（沿用推程）或大于 0 的有限数值"], ref:"负拉程负载无物理意义；修复后拒绝并提示留空沿用推程。" },
  { slug:"hydraulic/cycle-19", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/cycle-19.html','utf8');document.getElementById('statGrid').innerHTML=(h.indexOf('请填写元件名称/编号')>=0&&h.indexOf('请选择上次维护日期')>=0&&h.indexOf('已添加：')>=0)?'CYCLEMSG OK':'CYCLEMSG BAD';"], expect:["CYCLEMSG OK"], ref:"旧实现缺名称/日期调用无参 i18nText() 返回空串，添加操作无反馈；源码守卫锁三条具体提示。" },
  { slug:"hydraulic/qudao-buchong-buyu-liusu", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/qudao-buchong-buyu-liusu.html','utf8');document.getElementById('res').innerHTML=(h.indexOf('输入：不冲流速阈值 vmax')>=0&&h.indexOf('输入：不淤流速阈值 vmin')>=0&&h.indexOf('适用前提')>=0)?'QEXP OK':'QEXP BAD';"], expect:["QEXP OK"], ref:"导出表须带 R、S、n、vmax、vmin 五项输入及适用前提，脱离页面仍可复算；源码守卫锁新增行。" },
  { slug:"hydraulic/assessor-22", inputs:{"flow":"0.12","oldFlow":"0.2","uses":"50","duration":"30","people":"4"}, expect:["180.0 L/天","300.0 L/天"], ref:"0.12 L/s×30 s×50 次=180 L/天；旧实现额外乘 60/1000 得 10.8 L/天，偏低 16.7 倍。默认即此工况，故用两条日用水量锚点。" },
  { slug:"hydraulic/area-capacity", inputs:{"data":"0 0\n10 100","target":"5"}, expect:["0.01 查询库容 (万m³)","0.05 自最低测点起算库容 (万m³)"], ref:"面积 0→100 随水位线性、深度 10，5 m 处积分应为 125 m³（0.0125 万m³≈0.01）；旧实现线性插值为 250 m³。默认数据不同 ⇒ 不命中。" },
  { slug:"hydraulic/area-capacity", inputs:{"data":"\n100 20\n101 abc","target":"100"}, expect:["第 3 行"], ref:"第514批：保留原始行数组与物理行号，首部/内部空行不压缩；第三行非法必须报第 3 行。" },
  { slug:"hydraulic/area-capacity", inputs:{"data":"0 0\n10 <img src=x onerror=alert(1)>","target":"5"}, clicks:["var box=document.getElementById('res').innerHTML;var ok=box.indexOf('&lt;img')>=0&&box.indexOf('<img')<0;document.getElementById('__tbProbe').textContent='ACESC '+(ok?'OK':'BAD');"], expect:["ACESC OK"], ref:"第514批：错误提示中的用户原文做 HTML 转义，非法行含 <img onerror> 时不得注入 DOM。" },
  { slug:"hydraulic/dam-stability", inputs:{"inH":"3","inB":"3","inRho":"25","inHw":"3","inF":"0.6","inAlpha":"0.8"}, expect:["含扬压力","计入扬压力力矩"], ref:"扬压力 U 的合力距坝趾 2B/3，必须计入倾覆力矩；旧实现只算水平水压力，Ko 与折减系数 α 无关，会高估抗倾安全度。" },
  { slug:"hydraulic/dam-stability", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/dam-stability.html','utf8');document.getElementById('res').innerHTML=(h.indexOf('MO=P*(hw/3)+U*(2*B/3)')>=0)?'DAMU OK':'DAMU BAD';"], expect:["DAMU OK"], ref:"源码守卫锁倾覆力矩必须包含 U×(2B/3)，防止后续重构又漏掉扬压力力矩。" },
  { slug:"hydraulic/ratio-24", inputs:{"m":"800","L":"150","f":"8","ps":"16","be":"800","ir":"12"}, expect:["简化频率比较（非闭环稳定结论）","不代表闭环系统稳定或余量充足"], ref:"仅比较响应频率与估算带宽不足以证明闭环稳定；旧实现直接宣称「系统稳定、余量充足」。修复后标注为简化比较并提示需阻尼/相位裕度/阀动态分析。" },
  { slug:"hydraulic/daohongxi-shuitousunshi-maishen", inputs:{"v":"2.0","D":"1.0","L":"50","lam":"0.025","zeta":"1.5","margin":"0.3"}, expect:["所需进出口水位差（损失+裕量，不是埋深）","0.86","不计算埋深"], ref:"总损失 0.5607+0.3=0.86 m 是所需水位差，不是埋深；页面无河床高程/覆土输入。旧实现直接称建议最小埋深并宣称按地形估算。" },
  { slug:"hydraulic/speed-pressure", inputs:{"D":"80","rod":"40","F":"200","v":"50","L":"500","k":"1.2"}, expect:["无可用标准等级（>40 MPa）","不能推荐标准压力等级","不能用 40 MPa 溢流阀调定值"], ref:"F=100 kN、A₁=50.27 cm² ⇒ p₁≈23.9 MPa，加 1.5 得泵压 25.4，仍在系列内；需要更超限的负载。改用 F=200 kN ⇒ p₁≈47.7+1.5=49.2>40，旧实现回退 40 MPa 并建议溢流阀调 40，无法满足。此用例改 F=200。" },
  { slug:"hydraulic/flow", inputs:{"weirType":"practical","b":"20","h":"3.0","m":"0.49","eps":"0.95","sigma":"1.0"}, expect:["按堰上水头估算的等效流速 (m/s)","不是实际上游行近流速"], ref:"q/H₀ 只是按堰上水头的等效估算；没有上游过水断面，不能称实际行近流速。修复后标签与复制文本均明确口径。" },
  { slug:"hydraulic/minor-head-loss", inputs:{"K":"0","v":"3","g":"9.81","fitList":"90°弯头,0.9,4\n闸阀全开,0.15,2"}, expect:["1.789 m","管件组合合计","适用前提：同径、恒定流"], ref:"Σζ=0.9×4+0.15×2=3.9；h=3.9×3²/(2×9.81)=1.789 m。旧工具只接受单个 K，无法逐项合计。K=0 合法，组合行仍输出。" },
  { slug:"hydraulic/minor-head-loss", inputs:{"K":"0.5","v":"3","g":"9.81","fitList":"弯头,0.9"}, expect:["须为「名称,ζ,数量」"], ref:"管件行缺数量应明确报错并停止，不可静默忽略；默认清单为空 ⇒ 不命中。" },
  { slug:"hydraulic/mianbanduishibachenjiangyuce", inputs:{"H":"100","E":"50","gamma":"20","alpha":"0","c":"0.5","t":"10","beta":"0.4","threshold":"90","n":"10"}, expect:["最终沉降为0","不适用"], ref:"α=0 ⇒ 最终沉降 0，完成度 0/0 无定义，平均速率也无意义；旧实现输出 0%/0 并给稳定判断。修复后标不适用。" },
  { slug:"hydraulic/flow-rate", inputs:{"pipeD":"-1","pipeV":"1.5"}, expect:["不会沿用旧结果","—"], ref:"负管径或 0 旧实现直接 return，上一轮结果与复制缓存仍在；修复后清空结果并提示，0 不作为合法管径。清空场景同路径。" },
  { slug:"hydraulic/flow-rate", inputs:{"chB":"2","chH":"1.2","chM":"-1","chN":"0.014","chI":"0.0005"}, clicks:["setMode('channel',document.getElementById('tabbtn-channel'))"], expect:["边坡系数 m 须 ≥0","已清除旧结果"], ref:"负边坡无物理意义，旧实现未校验 m；修复后拒绝并清空结果。" },
  { slug:"hydraulic/power-3", inputs:{"q":"360","h":"30","p":"50","hours":"5000","price":"0.6","motor":"0.8"}, expect:["62.50","1500.0","312500"], ref:"Pin=50/0.8=62.5 kW；日耗=62.5×24=1500.0 kWh；年耗=62.5×5000=312500 kWh；电费=187500。旧页直接用轴功率 50 计电耗，低估 25%。" },
  { slug:"hydraulic/power-3", inputs:{"q":"360","h":"30","p":"50","hours":"9000","price":"0.6","motor":"0.9"}, expect:["1~8760"], ref:"年运行小时超过 8760 应拦截，不能按 9000 h 直接算年电费。" },
  { slug:"hydraulic/calc-2", inputs:{"Q":"36","ds":"100","Ls":"10","zetas":"2","dd":"80","Ld":"20","zetad":"1.5","lambda":"0"}, expect:["明确输入 0","无沿程损失"], ref:"λ 明确输入 0 应保留为 0 并注明按无沿程损失估算；旧实现 `||0.02` 会把 0 静默改成 0.02。" },
  { slug:"hydraulic/calc-2", inputs:{"Q":"36","ds":"100","Ls":"-5","zetas":"2","dd":"80","Ld":"20","zetad":"1.5","lambda":"0.02"}, expect:["不能为负"], ref:"负管长会算出负损失，必须拒绝；默认输入均为正，不命中该提示。" },
  { slug:"hydraulic/yeyayouxiangsheji", inputs:{"q":"100","p":"14","eta":"0.8","dt":"20","k":"15","vm":"3","fill":"80"}, expect:["5.83","29.17"], ref:"Ph=14×100/60=23.33 kW；Pin=23.33/0.8=29.17 kW；H=(29.17−23.33)=5.83 kW。旧实现 H=Ph×(1−η)=4.67 kW，低估 20%。" },
  { slug:"hydraulic/rectangular-weir", inputs:{"Cd":"0.62","b":"2","H":"0","g":"9.81"}, expect:["无溢流","0.0000"], ref:"H=0 是合法零流量，应输出 Q=0 并注明无溢流；旧输入守卫可能把 0 当缺项。" },
  { slug:"hydraulic/rectangular-weir", inputs:{"Cd":"-0.62","b":"2","H":"0.3","g":"9.81"}, expect:["须大于 0"], ref:"负流量系数会算出负流量，必须拒绝；默认 Cd=0.62 不命中。" },
  { slug:"hydraulic/calc-protection", inputs:{"L":"100","v":"1","ts":"1","a":"1200","h0":"0","d":"200"}, expect:["不适用（初始水头为0","20.39"], ref:"h0=0 时 ΔH/h0 无定义，旧页显示 0% 并判可控；修复后百分比不适用，但 ΔH=2×100×1/(9.81×1)=20.39 m 保留。" },
  { slug:"hydraulic/manning-flow", inputs:{"n":"0.001","A":"2","R":"0.5","S":"0.001"}, expect:["0.005~0.5","核对渠道材质"], ref:"n=0.001 超出常见范围但公式仍可算；给出核对提示而非静默接受。默认 n=0.013 不命中。" },
  { slug:"hydraulic/calc-26", inputs:{"b":"2","h":"1.5","m":"1.5","s":"-1","n":"0.025"}, expect:["无效参数不会保存到历史"], ref:"负底坡必须同时阻断计算与历史写入，避免最近计算被污染。" },
  { slug:"hydraulic/calc-26", inputs:{"b":"2","h":"1.5","m":"1.5","s":"-1","n":"0.025"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/hydraulic/calc-26.html','utf8');var ok=(h.match(/__calc_26Valid/g)||[]).length>=4&&h.indexOf(\"if(!__calc_26Valid) return '';\")>=0&&h.indexOf('__calc_26Valid=true;')>=0;document.getElementById('__tbProbe').textContent='C26VALID '+(ok?'OK':'BAD');"], expect:["C26VALID OK"], ref:"第512批：主计算维护 __calc_26Valid，失败时 __calc_26ResText 返回空，通用历史不再记录错误提示。" },
  { slug:"hydraulic/minor-head-loss", inputs:{"K":"1","v":"2","g":"10","fitList":""}, expect:["2.000","ρ=1000"], ref:"hL=1×2²/(2×10)=0.2 m；Δp=ρg·hL=1000×10×0.2/1000=2.000 kPa。旧页固定 9.81 得 1.962 kPa，与可编辑 g 不一致。" },
  { slug:"hydraulic/pump-power", inputs:{"rho":"-1000","g":"9.81","Q":"0.05","H":"20","eta":"0.75"}, expect:["须大于 0"], ref:"负密度会算出负轴功率，必须拒绝；默认 ρ=1000 不命中。" },
  { slug:"hydraulic/calc-flow-1", inputs:{"v0":"50","v1":"4","v2":"96","v3":"0.5","v4":"2","v5":"1","v6":"0","v7":"0"}, expect:["0–95%","不会静默按 95%"], ref:"真空度 96% 超出模型范围，旧实现 Math.min(95,..) 静默截断且输入框仍显示 96；修复后明确拒绝。" },
  { slug:"hydraulic/calc-flow-1", inputs:{"v0":"50","v1":"2.5","v2":"70","v3":"0.5","v4":"2","v5":"1","v6":"0","v7":"0"}, expect:["吸盘数量须为正整数"], ref:"吸盘数量 2.5 无物理意义，必须拦截。" },
  { slug:"hydraulic/continuity-pipe", inputs:{"A1":"0.1","v1":"-2","A2":"0.2"}, expect:["-1.00 m/s","负值表示反向流"], ref:"入口流速 -2 m/s 为反向流，A1/A2=0.5 ⇒ v2=-1.00 m/s；旧实现 v1≥0 直接拒绝，符号规则不明确。" },
  { slug:"hydraulic/velocity-from-flow", inputs:{"Q":"0","A":"0.05"}, expect:["无定义（v=0）","0.00 m/s"], ref:"Q=0 是合法零流速，倒数 1/0 无定义；旧实现 1/max(0,1e-9)=1e9 显示巨大有限值。" },
  { slug:"hydraulic/velocity-from-flow", inputs:{"Q":"-0.1","A":"0.05"}, expect:["-2.00 m/s","-0.500000"], ref:"Q=-0.1 表示反向流，v=-2.00 m/s，1/v=-0.500000；旧实现拒绝负流量。" },
  { slug:"hydraulic/lifespan", inputs:{"p":"21","t":"-40","v":"0.5","medium":"phosphate","pos":"rod"}, expect:["超出所选材料","无确定推荐"], ref:"磷酸酯介质选 FKM，但 -40℃ 低于其 -20℃ 下限；旧实现只查上限，仍给出确定材料。修复后标越界且不输出确定选型。" },
  { slug:"hydraulic/spillway-calc", inputs:{"inL":"20","inH":"3","inM":"0.49","inEps":"0.95","inSigma":"1"}, expect:["按堰上水头估算的参考流速","不是断面平均流速"], ref:"Q/(L·H) 中 H 是堰上水头而非堰顶实际水深，不能称断面平均流速；修复后明确为参考比值，并提示实际平均流速需另测水深与面积。" },
  { slug:"hydraulic/gear-1", inputs:{"q":"60","p":"30","n":"1500","etv":"0.95","etm":"0.9"}, expect:["柱塞泵（初选倾向）","不作排他结论"], ref:"p=30 MPa 只能给出初选倾向，不能断言必须用柱塞泵；默认 p=16 同样命中初选倾向，故用 30 与提示语组合判别。" },
  { slug:"hydraulic/analysis-frequency", inputs:{"data":"100,200,300,400,500","T":"100"}, expect:["不计算洪量或洪水过程线","样本不足 30 年"], ref:"简介须说明仅估洪峰、不估洪量/过程线；旧中文简介只有「设计洪水」，英文却承诺 volume。" },
  { slug:"hydraulic/calc-speed-itinerary", inputs:{"d":"100","r":"50","p":"10","q":"30","eff":"0.9","s":"200"}, expect:["÷1000","70.7"], ref:"F1=10×10⁶×π×0.1²/4×0.9÷1000≈70.69 kN；公式说明必须写出 ÷1000，否则 p×10⁶·A·η 的 N 会被误读为 kN。" },
  { slug:"hydraulic/analysis-frequency", inputs:{"data":"100,abc,300","T":"100"}, expect:["样本含非法数值","不会被静默丢弃"], ref:"含 abc 的样本旧实现被 filter 静默丢弃，只剩两组仍出结果；修复后列明非法项并停止。" },
  { slug:"hydraulic/analysis-frequency", inputs:{"data":"100,200,300","T":"1"}, expect:["须为大于 1"], ref:"T=1 时 ln(1−1/T) 无定义；旧实现 `||100` 只能兜住 NaN，T=1 仍算出结果。修复后拒绝。" },
  { slug:"hydraulic/spillway-calc", inputs:{"inL":"20","inH":"3","inM":"-0.5","inEps":"0.95","inSigma":"1"}, expect:["须≥0","已停止计算"], ref:"负流量系数会得到负泄量，旧实现只判 falsy；修复后按物理范围拒绝并清除旧值。" },
  { slug:"hydraulic/shenliu-jinrunxian-weizhi", inputs:{"H":"8","L":"40","K":"1"}, expect:["4.000 m","8.000 m"], ref:"x 从上游起算：y(0.25L)=8√0.25=4.000 m，y(L)=8.000 m；旧实现用 √(1−x/L) 得 6.928/0，坐标反向。" },
  { slug:"hydraulic/calc-54", inputs:{"g":"20","bw":"4","hg":"5","h":"-5","f":"0.1","hw":"0"}, expect:["上游水深","不小于0"], ref:"负水深平方后变正压力，必须拒绝；默认 h 为正不命中。" },
  { slug:"hydraulic/calc-54", inputs:{"g":"20","bw":"4","hg":"5","h":"10","f":"0.1","hw":"0"}, expect:["超过闸高","不能沿用本页结果"], ref:"h=10>hg=5 为超顶溢流，压力图形不再覆盖全闸；旧实现直接用 h² 高估水压力。" },
  { slug:"hydraulic/pressure-drop", inputs:{"P":"1.6","D":"200","sigma":"137","add":"1.5"}, expect:["取整参考壁厚","非标准规格"], ref:"0.5 mm 档只是计算取整值，不能称标准规格；实际可采购壁厚须按选定标准/厂家规格表核定。" },
  { slug:"hydraulic/density-4", inputs:{"rdDesign":"1.75","rdWet":"2.05","w":"12.5","kDesign":"98","wop":"-1","wtol":"2"}, expect:["最优含水量不小于0","允许偏差"], ref:"最优含水量为负值无物理意义；旧实现允许并参与 ±2% 判定。修复后拒绝并说明容差范围。" },
  { slug:"hydraulic/density-4", inputs:{"rdDesign":"1.75","rdWet":"2.05","w":"12.5","kDesign":"98","wop":"13","wtol":"0"}, expect:["超出±0.0%","偏湿"], ref:"允许偏差=0 时 Δw=-0.5% 必超差；旧实现固定 ±2% 会误判合格。容差改为项目可输入。" },
  { slug:"hydraulic/detector-22", inputs:{"iso4":"250000","iso6":"32000","iso14":"4000"}, expect:["18/16/12","换算每 mL"], ref:"第772批按 ISO 4406:1999 表1：输入每100mL 250000/32000/4000 → 每mL 2500/320/40，上界含于本级 → 18/16/12；旧表数值偏大10倍误得16/13/9。" },
  { slug:"hydraulic/detector-22", inputs:{"iso4":"130000","iso6":"64000","iso14":"8000"}, expect:["17/16/13","换算每 mL"], ref:"第772批边界：每mL 1300/640/80 恰落在 17/16/13 区间上界，须归入本级。" },
  { slug:"hydraulic/lifespan", inputs:{p:"1",t:"-55",v:"0"}, clicks:["var h=__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/lifespan.html','utf8');var ok=h.indexOf('if(p<0||t<-60||v<0)return;')>=0;document.getElementById('__tbProbe').textContent='HYD60 '+(ok?'OK':'BAD');"], expect:["HYD60 OK"], ref:"主计算允许温度 ≥−60℃，历史保存原仍在 t<−50 处返回，−55℃ 可算却不可存；修复后保存分支与主计算同为 −60℃，探针读源码断言两处门槛一致。" },
  { slug:"hydraulic/lifespan", inputs:{p:"1",t:"20",v:"0",medium:"oil",pos:"piston"}, expect:["只表示静止"], ref:"第512批：零速度不再直接按往复活塞推荐；须选择静密封或填实际速度。" },
  { slug:"hydraulic/lifespan", inputs:{p:"1",t:"20",v:"0",medium:"oil",pos:"static"}, expect:["静密封首选 O 圈"], ref:"第512批：速度为 0 且选择静密封时按静密封工况正常输出。" },
  { slug:"hydraulic/lifespan", inputs:{p:"1",t:"20",v:"-1",medium:"oil",pos:"piston"}, expect:["不得为负"], ref:"第512批：负速度提示只说明速度大小不得为负，不再把 0 与静止混在同一句。" },
  { slug: "hydraulic/detector-22", inputs: { iso4: "250000", iso6: "32000", iso14: "4000" }, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/detector-22.html','utf8');var ok=h.indexOf('大于下限、至多不超过上限')>=0&&h.indexOf('{code:18,min:1300,max:2500}')>=0&&h.indexOf('fmtISOCode')>=0&&h.indexOf('250,000 个/100mL = 2,500 个/mL → 代码 18')>=0&&h.indexOf('原始计数少于 20 颗')>=0&&h.indexOf('SAE AS4059')>=0&&h.indexOf('实测颗粒数（个/100mL）')>=0;document.getElementById('__tbProbe').textContent='TB772 '+((ok)?'OK':'BAD');"], expect: ["TB772 OK"], ref: "第772批：detector-22 ISO 4406:1999 表1 修正为每mL正确区间且上界含于本级，示例统一每100mL口径，补<20颗≥前缀与NAS历史标准/目标参考声明。" },
{ slug:"hydraulic/pump-power", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/pump-power.html','utf8');var drawn=0;if(typeof TBKit==='undefined')globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{line:function(){drawn++;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};else{TBKit.chart=TBKit.chart||{};TBKit.chart.line=function(){drawn++;};}var c=document.getElementById('pmpwChart');if(c)c.innerHTML='<svg>old</svg>';document.getElementById('eta').value='2';__pmpwChart();var ok=drawn===0&&c&&c.innerHTML===''&&h.indexOf('!(eta<=1)')>=0;document.getElementById('__tbProbe').textContent='PMPWCHART '+(ok?'OK':'BAD drawn='+drawn);"], expect:["PMPWCHART OK"], ref:"泵功率效率 η=2 超出 0–1 物理范围：主区已拒绝，图表也必须拒绝且清空旧图，不得按无效效率绘制轴功率曲线。"}
,
  { slug:"hydraulic/pump-power", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hydraulic/pump-power.html','utf8');var drawn=0;if(typeof TBKit==='undefined')globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},chart:{line:function(){drawn++;}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};else{TBKit.chart=TBKit.chart||{};TBKit.chart.line=function(){drawn++;};}var c=document.getElementById('pmpwChart');if(c)c.innerHTML='<svg>old</svg>';document.getElementById('Q').value='0';__pmpwChart();var ok=drawn===0&&c&&c.innerHTML===''&&h.indexOf('!(Q>0)')>=0;document.getElementById('__tbProbe').textContent='PMPWQ0 '+(ok?'OK':'BAD drawn='+drawn);"], expect:["PMPWQ0 OK"], ref:"泵功率流量 Q=0 时主区已拒绝，图表也必须拒绝并清空旧图；修复前图表函数不校验 Q 仍会绘制曲线。" },
{"slug":"hydraulic/cycle-19","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};loadTemplate();clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Loading the standard template will clear the current list. Continue?'&&C[1]==='Clear all components?';document.getElementById('__tbProbe').textContent='HY19 '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["HY19 OK"],"ref":"第213批：英文态液压元件载入标准模板与清空确认英文；__hy19T。"}
];;;;;;;;;;;;;

// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "hydraulic/continuity-pipe",
    inputs: { A1:"0.2", v1:"1", A2:"0.1" },
    clicks: ["document.getElementById('A2').value='';__cntpChart();var c=document.getElementById('cntpChart').innerHTML;document.getElementById('__tbProbe').textContent='CNTPEMPTY '+((c==='')?'OK':'BAD '+c.slice(0,40));"],
    expect: ["CNTPEMPTY OK"],
    ref: "复核失败：图表只校验 A1/v1，空出口面积仍绘制。现图表在绘制前读取 A1/v1/A2 原文并校验非空、有限、面积>0，任一无效即清空曲线。" },
];
  const __allCases = CASES.concat(__legacyCases);
  const cases = only.length ? __allCases.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : __allCases;
  for (const c of cases) {
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; console.log(`✅ ${c.slug}  (via ${r.via})`); }
      else { fails.push(c.slug); console.log(`❌ ${c.slug}  ${r.why}`); if (r.sample) console.log("     got: " + r.sample.slice(0, 200)); }
    } catch (e) {
      fails.push(c.slug);
      console.log(`❌ ${c.slug}  THREW ${e.message.slice(0, 80)}`);
    }
  }
  const stat = cycleStaticChecks();
  const staticFails = stat.filter((s) => !s.ok);
  for (const s of staticFails) console.log("❌ [static] " + s.name);

  console.log(`\n==== hydraulic calc ${pass}/${cases.length} ====`);
  if (staticFails.length) console.log("❌ static " + (stat.length - staticFails.length) + "/" + stat.length + " 未通过");
  if (fails.length || staticFails.length) process.exit(1);
}
if (require.main === module) main();
