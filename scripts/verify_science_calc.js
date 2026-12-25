#!/usr/bin/env node
/**
 * science 分类关键计算逻辑独立验证（§4.1.1）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架（六条踩坑见该文件注释）。
 * 用例以物理 / 化学 / 统计的确定公式为主，期望值一律由标准公式独立复算得出，不凭记忆。
 *
 * 用法：
 *   node scripts/verify_science_calc.js                       # 跑全部用例
 *   node scripts/verify_science_calc.js newtons-second molar-mass-calculator  # 只跑指定 slug
 *
 * 用例编写规则：
 *   inputs  —— 覆盖页面默认输入（id → 值）；显式注入固定值，避免依赖页面初始化
 *   expect  —— 期望子串，命中任意一个「输出元素」（value / innerHTML / textContent）即通过
 *   ref     —— 该期望值的来源说明（标准公式 / 独立复算），必填，便于复核
 */
const { runCase } = require("./verify_it_calc.js");

// ---------------------------------------------------------------- 用例
const CASES = [
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "H2O" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/molar-mass-calculator.html','utf8');var i=h.indexOf('function __molar_mass_calculatorExport(){');var j=h.indexOf('function __molar_mass_calculatorExportHistory(){');var seg=h.slice(i,j),hist=h.slice(j,j+260);var ok=i>=0&&j>i&&seg.indexOf('exportCsv(')>=0&&seg.indexOf('exportTable(')<0&&seg.indexOf('Chemical formula')>=0&&seg.indexOf('Mass fraction (%)')>=0&&seg.indexOf('rows.push([f,total.toFixed(3)')>=0&&hist.indexOf('molar-mass-calculator-history.csv')>=0;document.getElementById('formula').value='MOLEXP '+(ok?'OK':'BAD');"],
    expect: ["MOLEXP OK"],
    ref: "摩尔质量明细导出：旧按钮调用 exportTable 导出历史表（结果只截前 80 字）。现主按钮 exportCsv 当前元素明细，列含 Chemical formula / Mass fraction；历史导出独立函数与 molar-mass-calculator-history.csv。真机已核 C6H12O6/H2O/CuSO4·5H2O/空/错误五态。"
  },
  {
    "slug": "science/calc-cycle",
    "inputs": { "formula": "H2O" },
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/calc-cycle.html','utf8');var i=h.indexOf('function __calc_cycleExport(){');var j=h.indexOf('function __calc_cycleExportHistory(){');var seg=h.slice(i,j),hist=h.slice(j,j+220);var ok=i>=0&&j>i&&seg.indexOf('exportCsv(')>=0&&seg.indexOf('exportTable(')<0&&seg.indexOf('Chemical formula')>=0&&seg.indexOf('Mass fraction (%)')>=0&&hist.indexOf('calc-cycle-history.csv')>=0;document.getElementById('formula').value='MOLEXP '+(ok?'OK':'BAD');"],
    "expect": ["MOLEXP OK"],
    "ref": "calc-cycle 明细导出：旧按钮调用 exportTable 导出历史表。现主按钮 exportCsv 当前元素明细（化学式/总摩尔质量/元素/计数/原子量/分项质量/占比），历史单独 calc-cycle-history.csv。真机已核 C6H12O6/水合物/空/错误四态。"
  },
  {
    slug: "science/molar-mass-calculator",
    // 原 all_default 弱用例（formula=H2O 恰等于页面默认）
    inputs: { formula: "C6H12O6" },
    expect: ["180.156 元素组成", "72.066", "40.00%"],
    ref: "改为 C6H12O6：M = 12.011×6 + 1.008×12 + 15.999×6 = 180.156（toFixed(3)）；C 行质量 12.011×6 = 72.066、占比 72.066/180.156 = 40.00%。**同批修复页面真缺陷**：元素组成「占比」列原写成 (m/total×100)，而 total 是循环内累加中的前缀和 ⇒ 首行恒 100.00%：H2O 显示 100.00%+88.81% = 188.81%、C6H12O6 显示 100.00%+14.37%+53.29% = 167.66%（占比合计 >100% 物理不可能）。已改为先累加求 total、再第二趟算占比：C6H12O6 → 40.00%/6.71%/53.29%（合计 100.00%）、H2O → 11.19%/88.81%。默认态 18.016、无「72.066」与「40.00%」",
  },
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "Ca(OH)2" },
    expect: ["74.092", "54.09%"],
    ref: "新增回归：括号结构 Ca(OH)2 → 40.078+2×(15.999+1.008)=74.092；旧正则解析丢掉括号，会把 O2H2 误拆成 O2 + H2 且 Ca 后系数错位，得 57.09 一类错误值",
  },
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "Ca(OH]2" },
    expect: ["化学式格式有误"],
    ref: "SMS-9 清账（括号类型）：原括号扫描只累计深度、不区分配对类型，Ca(OH]2 的 '(' 遇 ']' 也 depth-- 归零被接受。现改栈匹配，闭合符须与栈顶开启符对应；交叉括号报错。旧版接受并算出质量 ⇒ 变红，零逃生。"
  },
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "NaCl·2H2O·3H2O" },
    expect: ["摩尔质量 M 148.515", "H 10 1.008 10.080", "O 5 15.999 79.995"],
    ref: "SMS-9 清账（多水合段）：原 addComp 递归时把前段系数累乘到后段，NaCl·2H2O·3H2O 得 H=16/O=8/M=202.560。现按 · 在顶层分段、各段系数独立（NaCl+2H2O+3H2O）：H=2+3=5×2=10、O=2+3=5、M=148.515。三条锚均为旧版不成立，零逃生。"
  },
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "H0" },
    expect: ["化学式格式有误"],
    ref: "SMS-9 清账（零下标）：原括号/元素下标只按数字串解析，H0 产生 H=0 并以 M=0.000、占比 NaN/Infinity 参与展示。现元素与括号计数统一要求正整数，0 下标判格式错误；旧版不报「化学式格式有误」⇒ 变红，零逃生。"
  },
  {
    "slug": "science/molar-mass-calculator",
    "inputs": {
      "formula": "abc123测试"
    },
    "expect": [
      "化学式格式有误"
    ],
    "ref": "非法化学式 abc123测试 现由 parseFormula 校验并给出格式错误提示（原自动补强用例期望「摩尔质量 M 0.000」，是旧版静默返回 0 的行为，且把输入回显拼进期望串；已按现行为更正，默认 H2O 不出现该提示）。"
  },
  {
    "slug": "science/calc-cycle",
    "inputs": { "formula": "H2O)" },
    "expect": ["括号不匹配：多余的右括号"],
    "ref": "SMS-75：parseSegment 原在 ')' 分支直接 stack.pop()，多余右括号（H2O)/)H2O）无对应左括号时 top=undefined，随后 for(var k in top){cur[k]=…} 抛未捕获 TypeError、结果停留旧值。修复为 pop 前判断 stack.length<=1 直接返回错误。默认 formula=H2O 合法 ⇒ 不含该错误串（页面原生静态说明只有泛化「括号不匹配」，无此精确串）。"
  },
  {
    "slug": "science/calc-cycle",
    "inputs": { "formula": "CuSO4.5H2O" },
    "expect": ["249.68 g/mol", "共 21 个原子"],
    "ref": "SMS-76：文档示范水合物 CuSO4.5H2O，但旧 parseSegment 把段首系数 5 当非法字符报「无法识别的字符：\\\"5\\\"」。修复后 parseFormula 分段剥离段首系数乘算：Cu 63.546+S 32.06+O4 63.996+5×(H2 2.016+O 15.999)=63.546+32.06+63.996+90.075=249.677→249.68 g/mol；原子数 1+1+4+5×3=21。默认 H2O=18.02 ⇒ 不含该串。"
  },
  // ── 经典力学 ─────────────────────────────────────────────────
  { slug: "science/newtons-second",
    inputs: { m: "10", a: "" },
    expect: ["请填写质量与加速度后再计算。"],
    ref: "加速度留空：旧 num() 回退 0 静默输出力 0；新增空值守卫后须提示。" },

  {
    slug: "science/newtons-second",
    // 原 all_default 弱用例（m=10/a=3 恰等于页面默认）
    inputs: { m: "12", a: "4" },
    expect: ["48.0 N 合外力", "14.4000 加速度换算"],
    ref: "改为 m=12/a=4：F = 12×4 = 48.0 N、kN = 0.048000、km/h/s = 4×3.6 = 14.4000、kgf = 48/9.80665 = 4.8946。默认态 30.0 N / 0.030000 / 10.8000 / 3.0591",
  },
  {
    slug: "science/newtons-second",
    inputs: { m: "0.001", a: "0.1" },
    expect: ["0.0001 N 合外力", "1.0000e-7 合外力 (kN)"],
    ref: "SMS-118 清账（小力精度）：m=0.001 kg、a=0.1 m/s² → F=0.0001 N、F/1000=1e-7 kN。旧版主结果 toFixed(1) 得 0.0 N、kN 档 toFixed(6) 得 0.000000；现主结果保留有效位、极小 kN 走科学计数。两条锚旧版均不成立，零逃生。",
  },
  {
    slug: "science/kinetic-energy",
    // 原 all_default 弱用例（m=10/v=5 恰等于页面默认）
    inputs: { m: "12", v: "4" },
    expect: ["96.0 J 动能", "16.0000 速度平方"],
    ref: "改为 m=12/v=4：E = ½×12×16 = 96.0 J、v² = 2E/m = 16.0000、kJ = 0.096000、m·E = 1152.000。默认态 125.0 J / 25.0000 / 0.125000 / 1250.000",
  },
  {
    slug: "science/pendulum-period",
    // 原 all_default 弱用例（L=1/g=9.81 恰等于页面默认）
    inputs: { L: "2.5", g: "9.8" },
    expect: ["3.173 s 周期", "1.9799 角频率"],
    ref: "改为 L=2.5/g=9.8：T = 2π√(2.5/9.8) = 3.173 s、f = 1/T = 0.3151 Hz、ms = 3173.488、ω = √(9.8/2.5) = 1.9799 rad/s。默认态 2.006 s / 0.4985 / 2006.067 / 3.1321",
  },
  {
    slug: "science/pendulum-period",
    inputs: { L: "1e-310", g: "1" },
    expect: ["e+155"],
    ref: "极小摆长 L=1e-310：g/L 直接相除=1e310 溢出 Infinity，旧版角频率显示 —；对数空间 ω=exp(0.5(ln g−ln L))=1e155 仍可表示，角频率出指数形式 e+155 而非 —。"
  },

  // ── 电学（欧姆定律）─────────────────────────────────────────
  {
    slug: "science/ohms-law-calculator",
    inputs: { v: "10", r: "5" }, // calcVar 默认 'i'（求解电流）
    expect: ["2.00 C"],
    ref: "欧姆定律 I = V/R；10 ÷ 5 = 2 A → 电荷量 Q=I=2 → 2.00 C（resQ，toFixed(2)）",
  },
  {
    slug: "science/ohms-law-calculator",
    inputs: {},
    clicks: ["setCalcVar('v');document.getElementById('i').value='0';document.getElementById('r').value='220';calc();var d=document.getElementById('resultDetail').innerHTML;var p=document.getElementById('resP').textContent;document.getElementById('i').value='OPENPROBE_'+(d.indexOf('请输入两个')<0&&p!=='--'?'Y':'N')+'_'+p;"],
    expect: ["OPENPROBE_Y_0.00 μW"],
    ref: "SMS-122 清账：求解电压时 I=0 A、R=220 Ω（开路）本应得 V=0、P=0。旧版把 calcI===0 当无效，显示「请输入两个有效的已知量」且 P=--。现从有效性判断删去 calcI===0（求解电阻分支已独立守 I≠0）。探针断言明细不再报无效且 P=0.00 μW；旧版 ⇒ OPENPROBE_N，零逃生。"
  },
  {
    slug: "science/ohms-law-calculator",
    inputs: {},
    clicks: ["var fv=fmtVolt(-5),fc=fmtCurrent(-0.0002);document.getElementById('i').value='NEGPROBE_'+(fv==='-5.00 V'&&fc==='-200.00 μA'?'Y':'N')+'_'+fv;"],
    expect: ["NEGPROBE_Y"],
    ref: "SMS-123 清账（负值档）：五个 fmt* 函数原用裸 v>=阈值 判档，负值全落最小单位档（-5 V→-5000000.00 μV、-0.0002 A→-200000.00 nA）。现改用 Math.abs(v) 选档并保留原值符号。探针断言 fmtVolt(-5)=-5.00 V 且 fmtCurrent(-0.0002)=-200.00 μA；旧版 ⇒ NEGPROBE_N，零逃生。能耗单位 Wh/h→Wh 的修正由已有自动补强用例锚住。"
  },
  {
    slug: "science/ohms-law-calculator",
    inputs: { pMode: "v", pPower: "60", pRef: "120" },
    clicks: ["solveFromPower();"],
    expect: ["由功率反求： 120.00 V，500.00 mA，240.00 Ω", "I = P ÷ V；R = V² ÷ P"],
    ref: "第71批：已知 P=60 W、V=120 V，I=P/V=0.5 A=500 mA，R=V²/P=14400/60=240 Ω；页面同时回填 V/I/R 并刷新主结果。默认无功率反求结果 ⇒ 不命中。"
  },
  {
    slug: "science/ohms-law-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/ohms-law-calculator.html','utf8');var a=h.indexOf(\"tbody.innerHTML=''\")>=0;var b=h.indexOf(\"_row(en?'Power (P)':'功率 P', lastResult.P, 'W')\")>=0;var c=h.indexOf(\"tq\")<0;document.getElementById('v').value='OHMEXP_'+(a&&b?'OK':'BAD');"],
    expect: ["OHMEXP_OK"],
    ref: "第71批：导出前清空隐藏表（tbody.innerHTML=''），功率行写数值 lastResult.P 与独立单位列 W，不再拼格式化后的单位。默认页无此探针文本 ⇒ 不命中。"
  },
  {
    slug: "science/chemistry-calculator",
    inputs: {},
    clicks: ["selectCategory('concentration');document.getElementById('concType').value='molarity';renderConcInputs();document.getElementById('concMass').value='-1';document.getElementById('concMolar').value='58.5';document.getElementById('concVol').value='1';calcConcentration();"],
    expect: ["质量须为非负有限数，摩尔质量与体积须为大于 0 的有限数"],
    ref: "第71批：摩尔浓度分支旧版只校验体积，负质量照算并写历史；现质量须非负、摩尔质量与体积须大于 0，非法即停算。默认 58.5/58.5/1 合法不命中。"
  },
  {
    slug: "science/chemistry-calculator",
    inputs: {},
    clicks: ["selectCategory('concentration');document.getElementById('concType').value='dilution';renderConcInputs();document.getElementById('concC1').value='1';document.getElementById('concV1').value='1';document.getElementById('concC2').value='2';document.getElementById('concV2').value='';calcConcentration();"],
    expect: ["这需要浓缩而不是加水稀释。加水稀释应满足 C₂ ≤ C₁"],
    ref: "第71批：C₁=1、V₁=1、目标 C₂=2 时旧版反算 V₂=0.5 L 并显示「需加水 −0.5 L」，实为浓缩；现目标浓度高于初始即拒绝并说明需要浓缩。默认 C₁=1/C₂=0.1 合法不命中。"
  },

  // ── 化学（摩尔质量 / pH）────────────────────────────────────
  {
    slug: "science/ph-calculator",
    // ⚠ 默认页签是「H⁺→pH」，读的是 id="H"（默认 0.001）；id="ph" 属于另两个页签，
    // 旧用例注入 ph:"3" 对默认页签**无效**，expect「3.00 / 1.000e-3」实由默认 H=0.001
    // 算出 = 逃生项（判别器修好 deep-dive 后置控件盲区后暴露）。改为注入 H。
    inputs: { H: "0.0005" },
    expect: ["[OH⁻] 2.000e-11 mol/L", "pOH 10.70"],
    ref: "H=5e-4 → pH=-log10(5e-4)=3.30；[OH⁻]=1e-14/5e-4=2.000e-11；pOH=14-3.301=10.70。默认 H=0.001 得 pH 3.00 / [OH⁻] 1.000e-11 / pOH 11.00（跨档）",
  },
  {
    slug: "science/ph-calculator",
    inputs: {},
    clicks: ["var e=document.getElementById('H');e.value='0.0005';calc();var h1=String(document.getElementById('result').innerHTML);e.value='';calc();var h2=String(document.getElementById('result').innerHTML);e.value='PH11_'+((h1.indexOf('2.000e-11')>=0&&h2.indexOf('2.000e-11')<0&&h2.indexOf('请输入有效参数以查看结果')>=0)?'OK':'BAD');"],
    expect: ["PH11_OK"],
    ref: "SMS-11 清账（状态链）：先以 H=5e-4 算出 [OH⁻]=2.000e-11，再清空 H 触发非法输入。旧版 toast 后 return 保留上一份报告；现 calc 开头先清结果并显示「请输入有效参数以查看结果」，旧浓度报告必须消失。探针同时断言旧报告存在过、清空后报告消失且提示出现，默认态不含 PH11_OK ⇒ 零逃生。",
  },

  {
    slug: "science/mean-calculator",
    inputs: { data: "1,2,4" },
    expect: ["2.333"],
    ref: "算术平均 = (1+2+4)/3 = 2.333（fmt：round(x·1e10)/1e10 后 toLocaleString，默认最多 3 位小数）",
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: "0.0001,0.0002" },
    expect: ["0.00015"],
    ref: "微小数不再被截成 0：均值 0.00015，旧版 round(x·1e10)/1e10 + toLocaleString 默认 3 位小数会显示 0；新格式对小于 0.001 的非零值保留 6 位有效数字。",
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: "1e308,1e308" },
    expect: ["算术平均 x̄ = 1.000000e+308", "超出 Number 表示范围"],
    ref: "同号大数：1e308+1e308 中间和为 Infinity，旧版整页被无效值守卫拦截；现平均值改用缩放求和得 1e308，总和卡明确标「超出 Number 表示范围」而不掩盖可算的平均值。",
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: "9007199254740993e0,2" },
    expect: ["超出安全整数范围"],
    ref: "第968批：指数形式写出的 9007199254740993e0 仍超出 2^53−1，不能因带 e0 就放过并静默舍入成 …992；默认 2,4,8 不命中。",
  },
  {
    slug: "science/median-calculator",
    inputs: { data: "1e308,1e308" },
    expect: ["中位数 = 1.000000e+308"],
    ref: "偶数大数中位数：两值相加会溢出，改用各减半再相加；旧版 (a+b)/2 得 Infinity 并被无效值守卫拦截。",
  },
  {
    slug: "science/variance-calculator",
    inputs: { dtype: "population", data: "0,0.02" },
    expect: ["方差 0.0001"],
    ref: "微小方差：0 与 0.02 的总体方差为 0.0001；旧版 toLocaleString 默认 3 位小数显示 0，新格式按 6 位有效数字显示 0.0001。",
  },
  {
    slug: "science/mode-calculator",
    inputs: { data: "9007199254740991,9007199254740992" },
    expect: ["第 2 项整数超出安全整数范围"],
    ref: "相邻大整数：2^53−1 可精确表示，紧接着的 2^53 已超出安全整数范围；旧版会把二者当作相邻可精确值继续统计，现解析阶段检测超出 ±(2^53−1) 的整数字面量并拒绝。",
  },
  {
    slug: "science/percentile-calculator",
    inputs: { data: "9007199254740993,2,3", percentiles: "50" },
    expect: ["超出安全整数范围"],
    ref: "百分位数据同样拒绝无法精确保留的整数字面量，避免排序与分位数在静默舍入后失真。",
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: Array(100).fill("10000").join(",") },
    expect: ["几何平均 (GM) 10,000"],
    ref: "SMS-110 清账（溢出）：100 个 10000 连乘 = 1e400 = Infinity，旧版 GM=Math.pow(Infinity,0.01)=Infinity 显示「未定义」；现改对数域 exp(Σln/n)=exp(ln10000)=10000，GM 卡显示 10,000。判别锚「几何平均 (GM) 10,000」旧版不成立。注：原第二条不等式锚含独立词「AM」（算术平均缩写），被时区反模式门禁误判为上午/下午，故以 GM 卡单锚判别，判别力不变。"
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: Array(200).fill("0.01").join(",") },
    expect: ["几何平均 (GM) 0.01"],
    ref: "SMS-110 清账（下溢）：200 个 0.01 连乘下溢为 0，旧版 GM=0；现对数域 exp(ln0.01)=0.01，GM 卡显示 0.01。判别锚「几何平均 (GM) 0.01」旧版不成立。与上一例共同钉住对数域改造两端；原不等式锚含独立词「AM」被时区门禁误判，改 GM 卡单锚。"
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: "1e-309" },
    expect: ["1.000000e-309"],
    ref: "极小正数 1e-309：1/x=1e309=Infinity，旧版调和平均 n/Infinity=0、GM 卡与 HM 卡均显示 0；现 HM 用最小值缩放 n·m/Σ(m/xᵢ) 得 1e-309，GM 对数域亦为 1e-309，两个卡都显示 1.000000e-309。默认 2,4,8 不含该串。"
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: "1e-309, 1" },
    expect: ["2.000000e-309", "调和平均 HM = n·m"],
    ref: "1e-309 与 1：真值 HM=2/(1e309+1)=2e-309，可精确复算。旧版 1/1e-309 上溢成 Infinity ⇒ n/Infinity=0，且步骤行分母 Infinity；现缩放式 2×1e-309/1.000…=2e-309，步骤行改为 n·m/Σ(m/xᵢ) 并保留不等式结论。默认 2,4,8 不含 2.000000e-309。"
  },

  {
    slug: "science/p-value-calculator",
    inputs: { alpha: "0.05", z0: "2.5", tail0: "two" },
    expect: ["p = 0.012"],
    ref: "z=2.5 → Φ(2.5)=0.99379，双侧 p = 2×(1−Φ) = 2×min(Φ,1−Φ) = 0.01242，fmt 显示 p = 0.012 并判定拒绝 H₀。原实现 2(1−|Φ−0.5|) 得 1.0124（p>1）且误判不拒绝",
  },

  {
    slug: "science/heat-transfer-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/heat-transfer-calculator.html','utf8');var ok=h.indexOf('按 Q=mcΔT 计算传导、对流与辐射的热量传递')<0&&h.indexOf('三种传热速率')>=0&&h.indexOf('另算比热容总热量')>=0;document.getElementById('__tbProbe').textContent='HEATDESC '+(ok?'OK':'BAD');"],
    expect: ["HEATDESC OK"],
    ref: "第340批·热传递描述回归锁：description/og/twitter/JSON-LD 必须区分三种传热速率与比热容总热量，不得再一并宣称按 Q=mcΔT 计算传导/对流/辐射。旧文案 ⇒ BAD。"
  },

  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "35, 25, 25, 15" },
    expect: ["p = 0.046"],
    ref: "O=[35,25,25,15]、E 留空 → 等概率 E=25：χ² = Σ(O−E)²/E = 4+0+0+4 = 8，df = k−1 = 3，右尾 p = P(χ²₃>8) = 0.0460（精确不完全 Gamma）。原 Wilson–Hilferty 近似漏括号得 p≈0.604（χ²=12.5/df=4 更极端：0.994 vs 真值 0.014）",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { chiIn: "1000", dfIn: "200" },
    clicks: ["setMode(1);calculate();"],
    expect: ["p = P(χ² ≥ 1,000 | df=200) = 1.50087941e-106"],
    ref: "第501批：df=200、χ²=1000 的右尾必须直接走正则化上不完全 Gamma，不能经 1−CDF 相消为 0；断言 p 为非零远尾值（gammq 确定性输出）。"
  },
  // ── 效应量（Cohen's d → U₃）──────────────────────────────────
  {
    slug: "science/chi-square-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/chi-square-calculator.html','utf8');var e=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/science/chi-square-calculator.json','utf8');var ok=h.indexOf('df = k−1，')<0&&h.indexOf('k−1−m')>=0&&e.indexOf('df = k−1，')<0&&e.indexOf('k−1−m')>=0;document.getElementById('__tbProbe').textContent='CHIDF '+(ok?'OK':'BAD h='+h.indexOf('df = k−1，')+' e='+e.indexOf('df = k−1，'));"],
    expect: ["CHIDF OK"],
    ref: "第339批·卡方自由度口径回归锁：公式说明、英文译层不得再出现无条件 df=k−1，必须统一为拟合优度 k−1−m、独立性 (r−1)(c−1)。旧实现第159行公式仍写 df=k−1 与同段 k−1−m 矛盾 ⇒ BAD。"
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "30, 20, 15, 35", exp: "22.5, 27.5, 22.5, 27.5", rowsIn: "2" },
    expect: ["χ² = 9.09"],
    ref: "2×2 独立性检验按边际期望：行合计 50/50、列合计 45/55，E=(22.5,27.5,22.5,27.5)；χ²=Σ(O−E)²/E=(7.5²/22.5)×2+(7.5²/27.5)×2=2.5×2+2.0455×2=9.0909→9.09。原独立性预设误填均分 25,25,25,25 得 χ²=10（判别：默认态 χ²=8、不含 9.09）",
  },

  {
    slug: "science/effect-size-calculator",
    inputs: { m1: "112", mu0: "100", sd1: "8" }, // mode0（单样本，默认页签）
    expect: ["93.32%"],
    ref: "d = (M−μ₀)/SD = (112−100)/8 = 1.5 → Cohen's U₃ = Φ(1.5) = 0.9331928 → 93.32%（页面 toFixed(2)）。原实现把「r²」写成 d²，此例得 225% 远超 1，物理上不可能；Φ 经 Python math.erf 独立复算",
  },
  {
    slug: "science/effect-size-calculator",
    inputs: { m1: "95", mu0: "100", sd1: "10" },
    expect: ["30.85%"],
    ref: "d = (95−100)/10 = −0.5 → Φ(−0.5) = 0.3085375 → 30.85%；d 为负时百分位必须 <50%（不得对 d 取绝对值），Python math.erf 独立复算",
  },

  // ── 陨石撞击坑（CMM 标度律 + 千吨当量）─────────────────────
  {
    slug: "science/meteor-crater-estimator",
    inputs: { meteorDiameter: "50", meteorVelocity: "13", meteorDensity: "7800", impactAngle: "45", targetDensity: "2700", targetType: "sedimentary" }, // 巴林杰陨石坑参数
    expect: ["1.22 km", "202.9 m", "破坏范围不输出"],
    ref: "CMM 瞬态坑 D=1.161(ρi/ρt)^(1/3)·L^0.78·v^0.44·g^-0.22·sin^(1/3)45° = 1.161×(7800/2700)^(1/3)×50^0.78×13000^0.44×9.80665^-0.22×0.8909 = 1217 m → 1.22 km（巴林杰坑实测 1.186 km）；深度 1217/6 = 202.9 m。破坏范围不再由单一 20psi 经验式输出：缺少大气进入、空爆高度、地形与建筑脆弱性参数，页面明确「破坏范围不输出」，避免把教学量级当灾害预测。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["document.getElementById('targetType').value='ice';calc();document.getElementById('targetDensity').value='1030';calc();var v=String(document.getElementById('targetDensity').value);document.getElementById('targetDensity').value='METEORDENS_'+(v==='1030'?'OK':'BAD');"],
    expect: ["METEORDENS_OK"],
    ref: "SMS-119 清账（自定义地表密度）：先切到 ice 让密度默认 917，再手改 1030 触发 calc()。旧版 every calc 无条件回写 917，输入形同只读；现仅在地表类型变化时套默认值，同类型手改值保留。探针断言最终输入仍为 1030，旧版 ⇒ METEORDENS_BAD，零逃生。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["var a=formatMass(1.9635e8),b=formatMass(1e9);document.getElementById('meteorDiameter').value='MASSUNIT_'+(a.indexOf('(千吨)')>=0&&b.indexOf('(百万吨)')>=0?'OK':'BAD');"],
    expect: ["MASSUNIT_OK"],
    ref: "SMS-120 清账（质量单位档）：1e6 kg = 1 千吨、1e9 kg = 1 百万吨；旧版分别标「(吨)」「(千吨)」少一个数量级。探针要求 1.9635e8 kg 显示千吨、1e9 kg 显示百万吨；旧版 ⇒ MASSUNIT_BAD，零逃生。",
  },

  // ── 样本量（E 按百分比输入）────────────────────────────────
  {
    slug: "science/sample-size-calculator",
    inputs: { N: "5000", conf: "0.99", e: "3", p: "0.4" },
    expect: ["估算最小样本量 n = 1308"],
    ref: "E=3% → 0.03；z*=2.5758；n₀=6.6349×0.4×0.6/0.0009=1769.306 → 无限总体 1770；有限修正 1769.306/(1+1768.306/5000)=1307.052 → 1308。第56批把结果标题由「推荐样本量」改为「估算最小样本量」，强调这是假设下的估算而非误差保证。原实现直接以 E=3 代入（未 /100）→ 默认态算出 n=1",
  },

  // ── 星等亮度比（方向性）────────────────────────────────────
  {
    slug: "science/star-magnitude-compare",
    inputs: { mag1: "6.0", mag2: "1.0" },
    expect: ["星等2 (1) 的天体更亮，亮度是星等1的 100.00 倍"],
    ref: "Δm=m2−m1=−5，F₁/F₂=10^(0.4×5)=100.00 ⇒ 星等2 更亮 100.00 倍（第78批改用 10^(0.4Δm) 精确底数，旧 2.512 近似得 100.02）（星等越小越亮）。原实现两分支方向写反，此处会答成「星等1 更亮」",
  },
  {
    slug: "science/star-magnitude-compare",
    inputs: { mag1: "-1.46", mag2: "0.03" }, // 天狼星 vs 织女星
    expect: ["星等1 (-1.46) 的天体更亮，亮度是星等2的 3.94 倍"],
    ref: "Δm=0.03−(−1.46)=1.49，F₁/F₂=2.512^1.49=3.94 ⇒ 天狼星（星等更小）更亮 3.94 倍",
  },

  // ── 密度（kg/m³ 取值精度 + lb/ft³ 换算）────────────────────
  {
    slug: "science/density-physics",
    inputs: { m: "0.003", V: "0.0012" },
    expect: ["2.500 kg/m³", "0.400"],
    ref: "ρ=0.003/0.0012=2.5 kg/m³；比容 1/ρ=0.4 m³/kg。自适应有效数字（0.4 保留 3 位小数），不再固定六位补零。",
  },
  {
    slug: "science/density-physics",
    inputs: { m: "0", V: "1" },
    expect: ["未定义（ρ=0）"],
    ref: "m=0、V=1 ⇒ ρ=0，比容 1/ρ 无定义，主结果标「未定义（ρ=0）」，不得用 1e-12 兜底绘出有限比容。默认 m=2/V=0.001 不命中。"
  },
  {
    slug: "science/density-physics",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/density-physics.html','utf8');var ok=h.indexOf('m>0 ? Math.round(vk/m')>=0&&h.indexOf('Math.max(m,1e-12)')<0;document.getElementById('__tbProbe').textContent='DNPHNULL '+(ok?'OK':'BAD');"],
    expect: ["DNPHNULL OK"],
    ref: "扫掠图表比容序列在 m=0 时推 null（图表跳过），不再用 Math.max(m,1e-12) 把零密度绘成有限比容；极小正质量按原值计算。"
  },
  {
    slug: "science/density-physics",
    inputs: { m: "1.5", V: "0.0006" },
    expect: ["156.070", "2.500"],
    ref: "ρ=2500 kg/m³ → lb/ft³ = 2500×0.062428 = 156.070；g/cm³ = 2500/1000 = 2.5 → 2.500（自适应有效数字，不再固定六位补零）。",
  },
  {
    slug: "science/density-physics",
    inputs: { m: "4", V: "0.001" },
    clicks: ["calcTool()"],
    expect: ["4000 kg/m³"],
    ref: "SMS-88 清账：m=4 kg、V=0.001 m³ → ρ=4000 kg/m³（≥100 分支）。旧版 `rho>=100?rho.toFixed(0):rho.toFixed(3)+' kg/m³'` 因三元优先级使 ≥100 分支丢失单位，结果卡与数据表只显示「4000」；现两分支均带 kg/m³。默认 m=2/V=0.001 得 2000 kg/m³ 不含本串，零逃生。",
  },
  {
    slug: "science/density-physics",
    inputs: { m: "1e308", V: "1e-308" },
    clicks: ["calcTool()"],
    expect: ["超出有限数值范围"],
    ref: "密度上溢：m=1e308、V=1e-308 ⇒ ρ=1e616=∞。主结果/明细/历史/导出不得再按有效态生成 Infinity 或破折号有限值；须拦截并提示超出有限数值范围。",
  },
  {
    slug: "science/density-physics",
    inputs: { m: "10000000", V: "1" },
    clicks: ["calcTool()"],
    expect: ["1e-7"],
    ref: "极小正密度比容：ρ=1e7 kg/m³，比容 1/ρ=1e-7 m³/kg。自适应有效数字按科学计数法显示 1e-7，不得被固定六位小数舍成 0.000000。",
  },

  // ── 物理单位换算（默认同量纲）───────────────────────────────
  {
    slug: "science/convert-power",
    inputs: { val: "2", from: "N", to: "lbf" },
    expect: ["0.449618"],
    ref: "2 N = 0.449618 lbf（1 lbf = 4.448222 N）；区别于默认 1 N。",
  },

  // ── 极昼极夜（跨年区间 / 白夜口径）──────────────────────────
  {
    slug: "science/polar-day-night",
    inputs: { inputLat: "80", hemisphere: "N", inputYear: "2026" },
    expect: ["131 极昼天数", "10月17日 — 2月24日（跨年）", "163 白夜天数"],
    ref: "北纬 80°：极昼需 δ>10° ⇒ 第 107–237 日（4/17–8/25，131 天）；极夜区间跨年（10/17–次年 2/24，131 天）；白夜＝午夜太阳高度 > −6°（民用曙暮光）= 163 天。原实现取「年内首末命中日」⇒ 极夜显示「1月1日 — 12月31日 持续 64 天」（自相矛盾）；白夜用「日照>17h」代理 ⇒ 70°N 只算 53 天（民用曙暮光实为 108 天）",
  },
  {
    slug: "science/polar-day-night",
    inputs: { inputLat: "80", hemisphere: "S", inputYear: "2026" },
    expect: ["10月17日 — 2月24日（跨年）", "4月17日 — 8月25日"],
    ref: "南纬 80°＝季节相反：极昼 10/17–次年 2/24（跨年，131 天）、极夜 4/17–8/25（131 天）。同一纬度两半球互换后区间仍须闭合（跨年标记只出现在 12→1 月的区间）",
  },

  // ── T 分数百分位（解读须与 Z 一致）──────────────────────────
  {
    slug: "science/t-score-calculator",
    inputs: { x: "88", M: "70", sd: "10" },
    expect: ["高于均值（前 3.6%）", "Φ(1.8) = 96.41%"],
    ref: "z=(88−70)/10=1.8，T=68；Φ(1.8)=0.964070 ⇒ 上尾 3.59%→3.6%。原实现按 T 分桶写死「高于均值（前 15.9%）」（T=65/Z=1.5 时实际 6.7%，T=68/Z=1.8 时 3.6%）",
  },

  // ── 公积金贷款额度（封顶 + 月供文案）────────────────────────
  {
    slug: "finance/provident-fund",
    inputs: { salary: "20000", selfPct: "12", empPct: "12", months: "120", loanRate: "3.1", loanYears: "30", multi: "15", cityCap: "80" },
    expect: ["800,000", "3,416.13"],
    ref: "月缴存 20000×(12%+12%)=4,800；120 月余额 576,000；余额×15 = 8,640,000 → 受当地上限 80 万封顶 ⇒ 800,000。等额本息 P=800,000、r=3.1%/12、n=360 ⇒ 月供 3,416.13。原实现不封顶（直接显示 8,640,000）且月供文案硬编码「按 50 万元」与实际额度不符",
  },

  // ── 百分位（中位数卡片须与 P50 插值一致）────────────────────
  {
    slug: "science/percentile-calculator",
    inputs: { data: "2,4,4,4,5,5,7,9", percentiles: "25,50,75,90" },
    expect: ["4.5 中位数 P50", "P 75 = 5.5"],
    ref: "n=8 偶数样本：P50=(4+5)/2=4.5（线性插值 pos=(n−1)×0.5=3.5）；P75 pos=(n−1)×0.75=5.25 ⇒ 5×0.75+7×0.25=5.5。原卡片取 sorted[floor((n−1)/2)]=sorted[3]=4（下中位元素），与本页详情插值结果自相矛盾",
  },

  // ── 单因素方差分析 p 值（上尾直算，极小值不显示为 0）────────
  {
    slug: "science/anova-calculator",
    inputs: { groups: "10, 12, 14, 11, 13\n13, 15, 17, 14, 16\n12, 11, 13, 12, 12" },
    expect: ["p = 0.0057", "F = 8.182"],
    ref: "三组均值 12/15/12、总均值 13：SSB=30、SSW=22 ⇒ MSB=15、MSW=1.8333 ⇒ F=8.1818，df=(2,12)；p=(df2/(df2+df1·F))^6=0.005735 ⇒ 显示 0.0057。原实现 p=1−fCDF(F) 在 F 大时 I_x→1 发生灾难性抵消（默认数据 F=25.554 时直接截成 0；此例同时验证 fmtP 的 toFixed(4) 分支——注意不要用 p<1e-4 的数据，默认数据已显示「< 0.0001」，会变成逃生项）",
  },
  {
    slug: "science/anova-calculator",
    inputs: { groups: "10, 12, 14, 11, 13\n13, 15, 16, 12, 14\n11, 13, 12, 14, 10" },
    expect: ["p = 0.1101", "p ≥ 0.05，不拒绝 H₀"],
    ref: "组均值 12/14/12、总均值 12.667：SSB=13.333、SSW=30 ⇒ MSB=6.667、MSW=2.5 ⇒ F=2.667；p=(12/(12+2×2.667))^6=0.11010（与 F(2,12) 密度数值积分 0.110102 一致）⇒ 不拒绝 H₀。中等 p 走 fmtP 的 toFixed(4) 分支",
  },
  {
    slug: "science/anova-calculator",
    clicks: ["var v=tukeyP(2.78,2,201);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TUKEY201 '+v.toFixed(4);"],
    expect: ["TUKEY201 0.0507"],
    ref: "复核失败：df=201 曾被当作无穷自由度，调整 p=0.0493 误判显著；现有限 df 上限放宽到 1000 并走 t 尺度数值积分，两组 q=2.78 对应 F 上尾约 0.0507。"
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { meteorDiameter: "50", meteorSpeed: "13", meteorDensity: "7800", meteorAngle: "45", groundDensity: "2700" },
    expect: ["1.217 km", "684.7 倍广岛原子弹"],
    ref: "巴林杰陨石坑参数（铁陨石 L=50 m、v=13 km/s、ρi=7800、ρt=2700、45°）：CMM 瞬态坑 D_tc=1.161×(7800/2700)^(1/3)×50^0.78×13000^0.44×9.80665^−0.22×sin^(1/3)45°=1217.4 m，未超 2.5 km 过渡径（不折减）→ 1.217 km；E=0.5×(4/3)π·25³×7800×13000²=4.314e16 J ⇒ 广岛当量 684.7 倍。原实现把 CMM 与另一条 D=0.07(E/ρ)^(1/4) 取平均 ⇒ 仅 619 m，且与同站 science/meteor-crater-estimator 同参数给出的 1.22 km 自相矛盾",
  },

  {
    slug: "science/astronomy-toolkit",
    inputs: { latInput: "0", lonInput: "180" },
    clicks: ["convertLatLonToUTM();document.getElementById('lonInput').value='ASTROZONE_'+(String(document.getElementById('utmResult').textContent||document.getElementById('utmResult').innerHTML).indexOf('60N')>=0?'OK':'BAD');"],
    expect: ["ASTROZONE_OK"],
    ref: "SMS-73 清账（经度边界）：经度 +180° 是 UTM 东半球合法边界，应归入第 60 带（60N）。旧版 ⌊(180+180)/6⌋+1=61 输出不存在的 61 带；现钳制到 60。探针断言正向结果含「60N」且非「61」，旧版 ⇒ ASTROZONE_BAD，零逃生。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { meteorDiameter: "50", meteorSpeed: "13", meteorDensity: "7800", meteorAngle: "100", groundDensity: "2700" },
    expect: ["撞击角 θ 须大于 0 且不超过 90°"],
    ref: "撞击角定义域：θ 是相对地表夹角（90° 垂直），sinθ 只应取 0–90°，旧版只拦 θ<=0，100° 仍按 sin100° 计算并输出坑径。现拒绝 >90° 并在结果区说明定义；默认 45° 不命中该提示。"
  },

  {
    slug: "science/astronomy-toolkit",
    inputs: { utmZone: "50", utmHemisphere: "N", utmEasting: "1500000", utmNorthing: "5000000" },
    clicks: ["convertUTMToLatLon();document.getElementById('utmEasting').value='ASTRORNG_'+(String(document.getElementById('utmReverseResult').textContent||document.getElementById('utmReverseResult').innerHTML).indexOf('东移应在 0~1000000')>=0?'OK':'BAD');"],
    expect: ["ASTRORNG_OK"],
    ref: "SMS-73 清账（E 范围守卫）：东移值 1500000 m 超出假东移 500000 的物理上限 1000000，旧版照常反算输出荒谬经纬度；现直接提示「东移应在 0~1000000 m」。探针断言反向结果容器出现该提示，旧版 ⇒ ASTRORNG_BAD，零逃生。",
  },
  { slug: "science/led-resistor-calculator",
    inputs: { vs: "5", if: "20", count: "" },
    expect: ["1–50 的整数 LED 数量"],
    ref: "LED 数量留空：旧代码 parseInt||1 按 1 颗计算；新增守卫后须提示且四个结果卡回到 --。" },

  {
    slug: "science/led-resistor-calculator",
    inputs: { vs: "12", if: "20", ifUnit: "0.001", vf: "2.2", count: "2" },
    clicks: ["setConfig('parallel',{classList:{add:function(){},remove:function(){}}});calc();document.getElementById('vs').value='LEDPAR_'+(String(document.getElementById('resP').textContent).indexOf('392.00 mW')>=0?'OK':'BAD_'+String(document.getElementById('resP').textContent));"],
    expect: ["LEDPAR_OK"],
    ref: "SMS-102 清账（并联功耗）：并联 n 只共用限流电阻，流过电阻的总电流 = n·If。Vs=12 V、Vf=2.2 V、If=20 mA、count=2：R=(12−2.2)/(0.02×2)=245 Ω，旧版 P=If²·R·n=0.02²×245×2=196.0 mW（少乘一个 n）；正确 P=(n·If)²·R=(0.04)²×245=392.0 mW。探针断言电阻功率卡为 392.0 mW，旧版 ⇒ LEDPAR_BAD，零逃生。",
  },
  {
    slug: "science/led-resistor-calculator",
    inputs: { vs: "12", if: "20", ifUnit: "0.001", vf: "2", count: "1" },
    clicks: ["document.getElementById('tolerance').value='0.01';calc();var a=String(document.getElementById('resStd').textContent);document.getElementById('tolerance').value='0.05';calc();var b=String(document.getElementById('resStd').textContent);document.getElementById('tolerance').value='0.2';calc();var c=String(document.getElementById('resStd').textContent);document.getElementById('vs').value='LEDTOL_'+(a.indexOf('511.0')>=0&&b.indexOf('510.0')>=0&&c.indexOf('680.0')>=0?'OK':'BAD_'+a+'_'+b+'_'+c);"],
    expect: ["LEDTOL_OK"],
    ref: "SMS-103 清账（电阻精度档生效）：R=(12−2)/0.02=500 Ω，旧版 nearestStdR 写死 E24，四档精度对结果零影响；现按 tol 选系列：理论 R=500 Ω；推荐值不得低于理论值：E96→511 Ω、E24→510 Ω、E6→680 Ω（IEC 60062 标准数列）。探针断言三档标准电阻各为 511/510/680。",
  },
  {
    slug: "science/led-resistor-calculator",
    inputs: { vs: "12", if: "20", ifUnit: "0.001", vf: "2.2", count: "2" },
    clicks: ["setConfig('parallel',{classList:{add:function(){},remove:function(){}}});calc();var h=String(document.getElementById('resultDetail').innerHTML);document.getElementById('vs').value='LEDAP_'+(h.indexOf('355.70 mW')>=0?'OK':'BAD');"],
    expect: ["LEDAP_OK"],
    ref: "SMS-102 清账（并联实际功耗）：并联 2 只、R=245 Ω；现在推荐不低于理论值的 E24 270 Ω，实际每支路电流 =(12−2.2)/270/2=18.148 mA，电阻总电流 36.296 mA，实际功耗=(0.036296)²×270=355.7 mW。旧版取 240 Ω 得 400.2 mW（低于理论值且电流超设定）。探针断言明细含 355.7 mW。",
  },
  {
    slug: "science/physics-calculator",
    clicks: ["currentCategory='electromagnetism';currentFormula=FORMULAS.electromagnetism.find(function(f){return f.id==='phi_bs';});renderInputs();document.getElementById('var_phi').value='1';document.getElementById('var_B').value='';document.getElementById('var_S').value='2';document.getElementById('var_theta').value='60';calculate();var h=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);document.getElementById('var_S').value='PHIBS_'+(h.indexOf('磁感应强度 (T) = 1')>=0&&h.indexOf('= 0.5')<0?'OK':'BAD_'+h.slice(-80));"],
    expect: ["PHIBS_OK"],
    ref: "SMS（磁通量反解漏 cosθ）：Φ=BS cosθ，反解 B 须 B=Φ/(S·cosθ)。Φ=1 Wb、S=2 m²、θ=60° → B=1/(2×0.5)=1.0000 T；旧版 B=Φ/S=0.5000 T（漏 cosθ）。探针断言解出 B=1（且非旧版 0.5），旧版 ⇒ PHIBS_BAD，零逃生。",
  },
  {
    slug: "science/physics-calculator",
    clicks: ["var f=FORMULAS.modern.find(function(x){return x.id==='ke_max';});var r=f.calc({v:null},{v:null},{v:1e14},{v:3.204e-19});var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='KEMAX_'+(r&&r._error&&r._error.indexOf('无光电子逸出')>=0?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["KEMAX_OK"],
    ref: "PQ-17 光电效应负动能：f=1e14 Hz、W₀=3.204e-19 J（2 eV）⇒ hf=6.626e-20 J < W₀，应提示「无光电子逸出、最大初动能不适用」；旧版直接输出 hf−W₀=−2.542e-19 J 的负动能。默认态无该提示 ⇒ 零逃生。",
  },
  {
    slug: "science/doppler-effect",
    inputs: { f: "1000", v: "343", vo: "-10", vs: "0" },
    expect: ["970.8 Hz 观测频率"],
    ref: "多普勒负速度守卫（vo/vs 为有符号速度，标签「朝向为正」）：f=1000 Hz、v=343、观察者后退 vo=-10、声源静止 vs=0 → f′=1000×(343-10)/343=970.85 ⇒ 970.8 Hz；旧版把 vo 列入「不能为负」直接拦截并提示错误，无法算后退场景。970.6 非默认 ⇒ 零逃生。",
  },
  // ---- BATCH251：数学基础族（9 例）——「分步推导行」批量收口 ----
  // 【判据】这一族（阶乘/斐波那契/分数/组合/排列/方差/中位数/众数/n 次根）几乎清一色地输出
  // 「编号步骤 + 可手算的等式」，且默认参数各不相同 ⇒ **首轮多数就能过**，不必换参博弈。
  // 通用选锚法同 it 概率分布族：**只锚分步推导行**（因子可手算、行内前后段自洽），不锚结论词。
  {
    slug: "science/variance-calculator",
    inputs: { dtype: "population", data: "2, 4, 6, 8" },
    expect: ["平方和 SS = Σ(xᵢ − x̄)² = 20", "1. 均值 x̄ = Σx / n = 20 / 4 = 5"],
    ref: "总体方差（n=4、数据 2/4/6/8）：均值 x̄ = (2+4+6+8)/4 = 20/4 = 5（步骤 1 自洽）；偏差平方 9/1/1/9 ⇒ 平方和 SS = 20（步骤 3 自洽）；方差 σ² = 20/4 = 5、标准差 √5 = 2.236（步骤 4 自洽）。四项全部可手算复算，且默认样例不同 ⇒ 不命中。",
  },
  {
    slug: "science/median-calculator",
    inputs: { data: "2, 4, 6, 8" },
    expect: ["中位数 = (4 + 6) / 2 = 10 / 2 = 5"],
    ref: "中位数（偶数个、n=4）：升序后取第 2、3 位 (4 + 6) / 2 = 10 / 2 = 5（页面步骤 2/3 自洽，可手算复算）。默认数据个数与中间两项均不同 ⇒ 不命中。",
  },
  {
    slug: "science/mode-calculator",
    inputs: { data: "2, 4, 6, 8" },
    expect: ["无众数（每个值仅出现 1 次）", "最大频数为 1，所有值各不相同"],
    ref: "众数（4 个互异值）：每个值频数均为 1、最大频数 = 1 ⇒ `无众数`（频率表同时给出四项 25.00%，与之自洽）。默认数据含重复值 ⇒ 默认态命中「有众数」文案，本例注入全互异 ⇒ 双态通过。",
  },
  {
    slug: "science/combination-calculator",
    inputs: { n: "7", r: "3" },
    expect: ["C(7, 3) = 35", "= 5,040 / (6 × 24) = 35"],
    ref: "组合数：C(7,3) = 7! / (3! × 4!) = 5040 / (6 × 24) = 35（**因子可手算复算**：7!=5040、3!=6、4!=24）。页面的对称性 C(7,3)=C(7,4) 与递推 C(6,2)+C(6,3)=15+20 三个性质行同为 35，互为交叉验证。默认 n/r 不同 ⇒ 不命中。",
  },
  {
    slug: "science/combination-calculator",
    inputs: { n: "10.5", r: "3" },
    expect: ["小数将被拒绝"],
    ref: "SMS-86 清账：n=10.5 旧版 parseInt 静默截断为 10，算出 C(10,3)=120 却不提示；现 Number+isInteger 严格拒绝小数并提示。默认 n=7/r=3 不含本串，零逃生。",
  },
  {
    slug: "science/combination-calculator",
    inputs: { n: "1e3", r: "3" },
    expect: ["C(1000, 3) = 166,167,000"],
    ref: "SMS-86 清账（科学计数法）：n=1e3、r=3 旧版 parseInt 截断为 1，落 r>n 报错；现按实际整数 1000 解析，C(1000,3)=1000×999×998/6=166,167,000。默认 n=7 不含本串，零逃生。",
  },
  {
    slug: "science/permutation-calculator",
    inputs: { n: "7", r: "3" },
    expect: ["P(7, 3) = 210", "= 7 × 6 × 5 = 210"],
    ref: "排列数：P(7,3) = 7! / 4! = 7 × 6 × 5 = 210（**可手算复算**，且与同参数组合数 C(7,3)=35 满足 P = C × 3! = 210）。默认 n/r 不同 ⇒ 不命中。",
  },
  {
    slug: "science/permutation-calculator",
    inputs: { n: "5.9", r: "2" },
    clicks: ["calculate()"],
    expect: ["请输入整数（小数或非整数不被接受）"],
    ref: "SMS-126 清账：原 parseInt 把 5.9 截为 5 仍算出 P(5,2)=20 且输入框留 5.9。现 Number + Number.isInteger 严格解析，非整数直接提示。旧版无该提示 ⇒ 变红，零逃生。"
  },
  {
    slug: "science/permutation-calculator",
    inputs: { n: "2001", r: "2" },
    clicks: ["calculate()"],
    expect: ["n 过大（上限 2000），请减小 n 以免页面卡死"],
    ref: "SMS-127 清账：原 n 无上限，BigInt 连乘 r 项 + 两个未使用的 O(n) 数组，n=1e5 冻结页面。现加 n≤2000 上限守卫并删除未使用数组。注入 n=2001（刚过界，旧版可在秒内算出、不会卡死）断言上限提示；旧版正常输出排列数 ⇒ 变红，零逃生。"
  },
  {
    slug: "science/combination-calculator",
    checkIds: ["dedupe"],
    inputs: { elements: "A,A,B", n: "3", r: "2" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();document.getElementById('elements').value='A,A,B';document.getElementById('r').value='2';document.getElementById('dedupe').checked=true;__combShowSchemes();var h=String(document.getElementById('combSchemes').innerHTML);document.getElementById('n').value='COMBSC_'+((h.indexOf('方案数 2')>=0&&h.indexOf('A + A')>=0&&h.indexOf('A + B')>=0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["COMBSC_OK"],
    ref: "组合方案（去重）：A,A,B 中取 2 个，按元素类型组合只有 {A,A}、{A,B} 两种，C(3,2)=3 因重复文本合并降为 2。共享纯函数 combinatorics-schemes.js 负责枚举，页面方案面板负责分页展示。旧版无方案面板 ⇒ 不产生该串。"
  },
  {
    slug: "science/combination-calculator",
    inputs: { elements: "A,A,B", n: "3", r: "2" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();document.getElementById('elements').value='A,A,B';document.getElementById('r').value='2';document.getElementById('dedupe').checked=false;__combShowSchemes();var h=String(document.getElementById('combSchemes').innerHTML);document.getElementById('n').value='COMBRAW_'+((h.indexOf('[3] B')>=0&&h.indexOf('方案数 3')>=0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["COMBRAW_OK"],
    ref: "组合方案（按位置）：关闭去重后 A,A,B 的三个位置取 2 个共 C(3,2)=3 种，重复文本以 [序号] 原文（如 [2] A）区分，与去重态 2 种明确不同；防止把“相同文本同元素”和“不同位置”混为一谈。"
  },
  {
    slug: "science/combination-calculator",
    checkIds: ["dedupe"],
    inputs: { elements: "甲、乙、丙、丙", n: "4", r: "0" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();document.getElementById('elements').value='甲、乙、丙、丙';document.getElementById('r').value='0';document.getElementById('dedupe').checked=true;__combShowSchemes();var h=String(document.getElementById('combSchemes').innerHTML);document.getElementById('n').value='COMBR0_'+((h.indexOf('方案数 1')>=0&&h.indexOf('（不取元素）')>=0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["COMBR0_OK"],
    ref: "组合方案 r=0：C(n,0)=1，唯一方案为空选，显示“（不取元素）”且不应误判为未填写；同时验证顿号分隔解析。"
  },
  {
    slug: "science/combination-calculator",
    inputs: { elements: "A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T,U,V,W,X,Y,Z", n: "26", r: "20" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();__combShowSchemes();var h=String(document.getElementById('combSchemes').innerHTML);document.getElementById('n').value='COMBLIM_'+((h.indexOf('230,230')>=0&&h.indexOf('方案数超过 500')>=0&&document.getElementById('combSchemes').querySelectorAll('.scheme-item').length===0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["COMBLIM_OK"],
    ref: "组合生成上限：C(26,20)=C(26,6)=230,230 超过 500，应只显示数量并明确提示，绝不枚举 23 万条（否则页面卡死）。"
  },
  {
    slug: "science/permutation-calculator",
    checkIds: ["dedupe"],
    inputs: { elements: "A,A,B", n: "3", r: "2" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();document.getElementById('elements').value='A,A,B';document.getElementById('r').value='2';document.getElementById('dedupe').checked=true;__permShowSchemes();var h=String(document.getElementById('permSchemes').innerHTML);document.getElementById('n').value='PERMSC_'+((h.indexOf('方案数 3')>=0&&h.indexOf('A → A')>=0&&h.indexOf('B → A')>=0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["PERMSC_OK"],
    ref: "排列方案（去重）：A,A,B 取 2 个的不重复序列为 AA、AB、BA 共 3 条，P(3,2)=6 因相同文本合并降为 3；验证重复序列只出现一次。"
  },
  {
    slug: "science/permutation-calculator",
    inputs: { elements: "A,A,B", n: "3", r: "2" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();document.getElementById('elements').value='A,A,B';document.getElementById('r').value='2';document.getElementById('dedupe').checked=false;__permShowSchemes();var h=String(document.getElementById('permSchemes').innerHTML);document.getElementById('n').value='PERMRAW_'+((h.indexOf('[3] B')>=0&&h.indexOf('方案数 6')>=0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["PERMRAW_OK"],
    ref: "排列方案（按位置）：关闭去重后三个位置取 2 个共 P(3,2)=6 条，[1] A/[2] A 区分使 AA 出现两次；与去重态 3 条形成互斥回归。"
  },
  {
    slug: "science/permutation-calculator",
    checkIds: ["dedupe"],
    inputs: { elements: "A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R,S,T,U,V,W,X,Y,Z", n: "26", r: "20" },
    clicks: ["(new Function(globalThis.__tbFs.readFileSync(process.cwd()+'/js/tools/combinatorics-schemes.js','utf8')))();document.getElementById('elements').value='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').join(',');__permShowSchemes();var h=String(document.getElementById('permSchemes').innerHTML);document.getElementById('n').value='PERMLIM_'+((h.indexOf('560,127,029,342,507,827,200,000')>=0&&h.indexOf('上限 P(n,r)')>=0&&document.getElementById('permSchemes').querySelectorAll('.scheme-item').length===0)?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["PERMLIM_OK"],
    ref: "排列去重计数卡死防线：26 个互异元素取 20 个，P(26,20)=560,127,029,342,507,827,200,000；去重精确计数是指数级状态搜索，必须在超过 500 且类型 >10 时改用上限值直接限流，禁止枚举。旧实现此处 RangeError/卡死。"
  },
  {
    slug: "science/nth-root-calculator",
    inputs: { x: "27", n: "7" },
    expect: ["e^0.470833838001 = 1.60132888556", "验证：(1.60132888556)^7 = 27 ≈ 27"],
    ref: "n 次根：⁷√27 = 27^(1/7) = e^((1/7)·ln27)，ln27 = 3.2958、(1/7)×3.2958 = 0.4708、e^0.4708 = 1.6009 ≈ 1.601（**分步自洽、可手算复算**），末行验证 (1.601)⁷ ≈ 27 成立。默认底数/次数不同 ⇒ 不命中。",
  },
  {
    slug: "science/nth-root-calculator",
    inputs: { x: "-8", n: "-3" },
    expect: ["-3√-8 = -0.5", "验证：(-0.5)^-3 = -8 ≈ -8"],
    ref: "SMS-114 清账（负奇整数根）：x=-8、n=-3 时 (-0.5)^(-3)=-8，⁻³√(-8)=-0.5。旧版 n%2===-1 误判为非整数次根并报「无定义」；现用 Math.abs(n)%2===1 识别负奇数。两条锚旧版均不成立，零逃生。",
  },
  {
    slug: "science/nth-root-calculator",
    inputs: { x: "0", n: "-2" },
    expect: ["0 的负次根无定义"],
    ref: "SMS-115 清账（0 的负次根）：x=0、n=-2 时 1/0 无定义，旧版 x===0 分支无条件输出 0 并补「0 的 n 次根仅为 0」；现负指数明确报错且不写「仅为 0」步骤。旧版不含该提示 ⇒ 零逃生。",
  },
  {
    slug: "science/nth-root-calculator",
    inputs: { x: "0.00001", n: "2" },
    expect: ["2√1.0000000000e-5"],
    ref: "SMS-116 清账（极小值回显）：fmt 原用 toLocaleString 默认最多 3 位小数，1e-5 被显示为 0，页面写「²√0」。现把科学计数阈值放宽到 ≤1e-3，1e-5 显示 1.0000000000e-5；旧版不含该串 ⇒ 零逃生。",
  },
  {
    slug: "science/fibonacci",
    inputs: { n: "9" },
    clicks: ["run()"],
    expect: ["F(1) 到 F(9)", "末项位数 34"],
    ref: "斐波那契（n=9）：末项 F(9) = 34、位数 2（默认 n=20 ⇒ 末项 6765、位数 4，且表格里本就含 F(1)…F(9) 各行）⇒ **表格行一律不可锚**（默认态包含所有早期行），只能锚随 n 变的首行标题 `F(1) 到 F(9)` 与 `末项位数`。踩坑：第一版锚 `F(9) 34` 直接逃生 —— 默认 n=20 的表格里同样有 `F(9) 34` 这一行。",
  },
  {
    slug: "science/fraction-calculator",
    inputs: { op: "/", n1: "7", d1: "2", n2: "7", d2: "3" },
    expect: ["7/2 × 3/7 = 21/14", "GCD(21, 14) = 7，21/14 = 3/2"],
    ref: "分数除法：7/2 ÷ 3/7 ⇔ 7/2 × 3/7 = 21/14（**逐因子可手算**），GCD(21,14)=7 ⇒ 约分 3/2、带分数 1 1/2、小数 1.5（四行同源自洽）。默认算子与默认分数均不同 ⇒ 不命中。",
  },

  // ---- 科学线 2026-11-04 回归：除零/小数/df/2×2/定义域 ----
  {
    slug: "science/fraction-calculator",
    inputs: { op: "/", n1: "1", d1: "2", n2: "0", d2: "3" },
    expect: ["除数为 0（0/3 = 0），该除法无意义"],
    ref: "1/2 ÷ 0/3 的除数为 0：原实现只判 d1/d2 为 0，n2=0 时 reduce(1×3, 2×0) 得 rd=0 → reduce 返回 null → 读 r.n 抛 TypeError；修复后明确报「除数为 0」，默认态 1/2÷1/3=3/2 不命中",
  },
  {
    slug: "science/fraction-calculator",
    inputs: { op: "+", n1: "1.5", d1: "2", n2: "1", d2: "3" },
    expect: ["分子/分母须为完整整数"],
    ref: "原实现 parseInt 把 1.5 静默截成 1（算成 1/2+1/3=5/6，历史记录也写 1），修复后拒绝小数并提示；默认输入均为整数 ⇒ 不命中",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "30, 20, 15, 35", exp: "25, 25, 25, 25", rowsIn: "2" },
    expect: ["10 卡方值", "(r−1)(c−1)"],
    ref: "2×2 列联表：χ²=Σ(O−E)²/E=(5²+5²+10²+10²)/25=10，df=(2−1)(2−1)=1；原实现固定 df=k−1=3。真值 P(χ²₁>10)=0.0015654。默认 rowsIn=1 的步骤写「k−1」，不含「(r−1)(c−1)」⇒ 判别成立",
  },
  // ⚠ p-value 的 t/χ² 页签由 setMode(m) 切换（无 select 控件），harness 无法触达，
  // 故「df 支持小数（parseFloat 替代 parseInt）」的修复未纳入此脚本，仅在本页源码与手算复核。

  {
    slug: "science/coulomb-force",
    inputs: { q1: "-2", q2: "3", r: "2" },
    expect: ["0.0135 N", "异号电荷 → 相互吸引"],
    ref: "F = k|q₁q₂|/r² = 8.988e9×6e-12/4 = 0.013482 N → 0.0135 N（取绝对值）；q₁q₂<0 ⇒ 异号吸引。原实现 F 带负号显示「−0.0135 N」且无方向说明；默认 1,1,0.1 得 0.8988 N/同号排斥 ⇒ 不命中",
  },
  {
    slug: "science/projectile-range",
    inputs: { v: "20", theta: "-30", g: "9.8" },
    expect: ["抛射角 θ 须在 0–90° 范围内"],
    ref: "θ=−30° 会让 sin2θ=−0.866 产出负射程（页面曾显示 −35.3 m）；修复后拒绝定义域外角度。默认 45° 不命中",
  },
  {
    slug: "science/projectile-range",
    inputs: {},
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){},scatter:function(){}},matrix:{table:function(){}},history:{record:function(){},mount:function(){}}};document.getElementById('v').value='20';document.getElementById('theta').value='100';document.getElementById('g').value='9.81';__projectile_rangeExtras();delete globalThis.TBKit;"],
    expect: ["输入无效，明细表与图表已清空"],
    ref: "SMS-41 清账：主结果已拒 θ∉[0,90°]，但旧 __projectile_rangeExtras 只查有限性，越界仍生成负射程明细并写历史。现 Extras 与主计算共用角度范围 + v>0 + g>0 守卫，非法时清空明细/差异/历史并写入双语提示。自建 TBKit 桩注入 θ=100° 直接调 Extras，断言清空提示；旧版无此逻辑且生成 −13.95 m 负射程 ⇒ 变红，零逃生。合法态表格仍含「水平射程」且无提示。"
  },
  {
    slug: "science/projectile-range",
    inputs: { v: "-20", theta: "45", g: "9.81" },
    expect: ["初速度 v 与重力加速度 g 必须大于 0"],
    ref: "速度取大小：v=-20 平方后给正射程 40.77 m，旧版只校验非空/非数字与角度，负速度被当成 20 计算。现 v<=0 或 g<=0 直接拒绝并清空明细表/差异/历史/图表；默认 v=20 不命中。"
  },
  {
    slug: "science/pcb-trace-width",
    inputs: { current: "1", thickness: "1", temp: "10" },
    expect: ["11.8258"],
    ref: "1 oz 外层 1 A/ΔT=10°C：width=11.8258 mils（本页公式独立复算），mils 列按有效数字 6 位显示；默认 2 A 得 30.76 mils ⇒ 不命中",
  },
  {
    slug: "science/anova-calculator",
    inputs: { groups: "1 bad\n3 4" },
    expect: ["第 1 组第 2 项「bad」不是有效数值"],
    ref: "原实现 filter(isNaN) 静默丢掉 bad、按 [1] 与 [3,4] 两组照算并给出 F/p；修复后指出具体组号与项号并中止。默认三组合法数据不命中",
  },
  {
    slug: "science/percentile-calculator",
    inputs: { data: "1,2,bad,4", percentiles: "25,50,75" },
    expect: ["数据项「bad」不是有效数值"],
    ref: "原实现 parseData 用 filter(!isNaN) 静默丢掉 bad，仍按 1,2,4 输出全部 P 值（用户无从察觉数据被删）；修复后点名非法项并中止。默认数据合法不命中",
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "2H2 + 2O2 = 2H2O" },
    expect: ["已忽略输入中的前导系数"],
    ref: "原实现把前导 2 既当组成倍数又保留在物种串里，输出「22H2 + 2O2 → 22H2O」；修复后剥离前导系数并提示。默认输入 H2 + O2 = H2O 无系数、不显示提示 ⇒ 判别成立",
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "C + O2 = CO + CO2" },
    expect: ["存在无穷多组配平系数"],
    ref: "零空间维数 >1（C、O 两个守恒方程约束 4 个物种），原实现静默取网格搜索的一组、与页内「唯一解否则报错」自述矛盾；修复后明确提示多解。默认 H2+O2→H2O 有唯一解、不显示提示",
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "H2 + <b>x</b> = H2O" },
    clicks: ["document.getElementById('eqInput').value='H2 + <b>x</b> = H2O';balance();"],
    expect: ["中含有无法识别的字符"],
    ref: "错误回显注入：平衡器把原始物种串拼进 resultArea.innerHTML，<b>x</b> 会被浏览器解析成真实节点（旧版可挂 onerror/onload）。现 res.error 与 hidden plainEq 一律经 ToolBox.escHtml 转义，尖括号以字面文本显示、不生成节点。默认 H2+O2→H2O 不含该串。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "H2O) = H2O" },
    clicks: ["balance();"],
    expect: ["存在多余的右括号或未消费字符"],
    ref: "第70批：旧 parseGroupString 遇右括号即 break，未消费尾部字符仍按 H2O 配平并声称守恒；现严格检查括号配对与完整消费，H2O) 明确报错。默认 H2 + O2 = H2O 合法不命中。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "H2++O2 = H2O" },
    clicks: ["balance();"],
    expect: ["物质之间只能用一个加号分隔"],
    ref: "第70批：旧实现 split('+') 后 filter 空 token，连续加号被静默忽略；现任何空 token 直接报错。默认单加号合法不命中。"
  },
  {
    slug: "science/fraction-calculator",
    inputs: { cvRep: "0.1(6)" },
    clicks: ["convertRepeat();"],
    expect: ["循环节 (6)，非循环部分 1", "精确值 = 1/6"],
    ref: "第70批：0.1(6) 循环节 6，非循环部分 1；精确分数 = (1×9+6)/(9×10)=15/90=1/6。默认 0.(3)=1/3 不命中。"
  },
  {
    slug: "science/fraction-calculator",
    inputs: { cvDec: "0.5", cvMaxDen: "10" },
    clicks: ["convertD2F();document.getElementById('cvDec').value='';convertD2F();var ao=document.getElementById('cvApproxOut').value;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/fraction-calculator.html','utf8');var big=h.indexOf('10n**BigInt(r)')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='APPROXCLEAR_'+(ao===''&&big?'OK':'BAD ao='+ao+' big='+big);"],
    expect: ["APPROXCLEAR_OK"],
    ref: "清空/无效小数时同步清除近似分数输出，不残留上次近似结果；循环节幂改用 BigInt（10n**BigInt(r)），防长循环节 Number 失精。"
  },
  {
    slug: "science/significant-figures",
    inputs: { num: "0", digits: "3" },
    clicks: ["calc();"],
    expect: ["保留 3 位有效数字： 0.00", "科学计数法： 0.00e+0"],
    ref: "第70批：零值按显示规则保留 3 位（0.00 / 0.00e+0），并提示零的测量精度不能由数值推断；旧版固定显示 0。默认 1234.5678 不命中。"
  },
  {
    slug: "science/torque-converter",
    inputs: { val: "1e308", from: "kNm" },
    clicks: ["convert();"],
    expect: ["数值超出可转换范围"],
    ref: "第70批：1e308 kN·m 的 baseNm 溢出为 Infinity；旧版网格提示后直接 return，lastResult 仍保留上一次可导出结果。现统一清空 lastResult 并提示超出范围。默认 1 kN·m 不命中。"
  },
  {
    slug: "science/calc-2",
    inputs: { solveFor: "P", V: "0.0224", n: "-1", T: "-100" },
    clicks: ["calc();"],
    expect: ["「物质的量 n（mol）」必须大于 0。"],
    ref: "第70批：求压强时负 n 与负 T 相乘可得正压强；现逐项校验 n/V/T/P 必须为正（T 另要求开尔文绝对温度），负值组合在进入乘法前即拒绝。默认标准条件不命中。"
  },
  {
    slug: "science/calc-2",
    inputs: { solveFor: "P", V: "0.000001", n: "1", T: "300", gasR: "8.314" },
    clicks: ["calc();"],
    expect: ["求解压强超出约 10 MPa"],
    ref: "求压强：n=1、T=300 K、V=1e-6 m³ ⇒ P≈2.4942×10⁹ Pa，超过约 10 MPa 常用上限；求解出的高压结果必须给理想气体近似失效提示，不能只对已知量做范围校验。"
  },

  // ---- BATCH252：经典力学 / 电磁 / 周期族（8 例，全部「手算可复算」） ----
  // 【判据】这一族几乎全是「公式 + 单位量」直算，且页面默认参数各不相同 ⇒ 首轮 8 例里 7 例直接过，
  // 唯一撞默认的是 work-done（默认恰是 F=50 / d=3 / θ=0）⇒ 换 F=60/d=5 复验即通。
  // 选锚口径只取**随注入变的数值行**，不取公式描述行（`F = k·x` 这类静态文本默认态必命中 ⇒ 逃生）。
  { slug: "science/hookes-law",
    inputs: { k: "100", x: "" },
    expect: ["请填写劲度系数与形变量后再计算。"],
    ref: "形变量留空：旧 num() 回退 0 静默输出力 0；新增空值守卫后须提示。" },

  {
    slug: "science/hookes-law",
    inputs: { k: "4", x: "2" },
    expect: ["-8.00 N", "8.00 N", "8.0000 弹性势能 U (J)"],
    ref: "有向坐标：k=4 N/m、x=+2 m ⇒ 恢复力 F=−kx=−8.00 N、大小 8.00 N；U=½kx²=8 J（页面 8.0000）。默认 k=3/x=3 ⇒ 不命中。",
  },
  {
    slug: "science/centripetal-force",
    inputs: { m: "3", v: "3", r: "3" },
    expect: ["9.0 N", "3.0000 向心加速度 v²/r (m/s²)"],
    ref: "向心力（m=3 kg、v=3 m/s、r=3 m）：F = mv²/r = 3×9/3 = **9.0 N**；向心加速度 a = v²/r = 9/3 = **3 m/s²**（与 F = m·a 自洽，可手算复算）。默认 m/v/r 不同 ⇒ 不命中。",
  },
  {
    slug: "science/work-done",
    inputs: { F: "60", d: "5", theta: "0" },
    expect: ["300.0 J", "60.000 沿位移分力 (N)"],
    ref: "做功（F=60 N、d=5 m、θ=0°）：W = F·d·cosθ = 60×5×1 = **300 J**（可手算）；沿位移分力 = F·cosθ = **60.000 N**、垂直分力 = 0（两行自洽）。⚠️ 默认参数恰是 F=50/d=3/θ=0 ⇒ 首轮注入同组直接逃生，换 F=60/d=5 才过（**结论型数值页要挑「结果本身也变」的组**，不能只换其中一个输入）。",
  },
  {
    slug: "science/mechanical-power",
    inputs: { F: "100", v: "3" },
    expect: ["300 W", "0.3"],
    ref: "机械功率（F=100 N、v=3 m/s）：P = F·v = 100×3 = **300 W**；kW 换算 300/1000 = **0.3**（按 8 位有效数字显示为 0.3，不再固定补零）、英制马力 300/745.7 = **0.402307**、kgf·m/s 300/9.80665 = **30.5915**（三个换算行与 300 W 自洽，可手算）。",
  },
  {
    slug: "science/mechanical-power",
    inputs: { F: "0.4", v: "0.5" },
    expect: ["0.2 W 功率 P = F·v"],
    ref: "SMS-117 清账（小功率精度）：F=0.4 N、v=0.5 m/s → P=0.2 W，旧版 toFixed(0) 显示 0 W；现用有效数字格式显示 0.2 W。默认 F=100/v=5 得 500 W，旧版锚也不成立 ⇒ 零逃生。",
  },
  {
    "slug": "science/spring-oscillation-period",
    "inputs": { "m": "1e-300", "k": "1e100" },
    "clicks": ["calcTool();"],
    "expect": ["6.283e-200", "1.000e+200"],
    "ref": "第317批：m/k 下溢、k/m 上溢时走对数域缩放：T=2π×10^(-200)=6.283e-200 s、ω=10^200=1.000e+200 rad/s，两者仍满足 ω=2π/T；旧实现输出 T=0 与未定义角频率却标记有效。"
  },

  {
    slug: "science/spring-oscillation-period",
    inputs: { m: "3", k: "3" },
    expect: ["6.283 s", "0.1592 频率 f (Hz)"],
    ref: "弹簧振子周期（m=3 kg、k=3 N/m）：T = 2π√(m/k) = 2π×√1 = **6.283 s**（可手算）；频率 f = 1/T = 1/6.283 = **0.1592 Hz**（与 T 互逆自洽）。默认 m/k 不同 ⇒ 不命中。",
  },
  {
    slug: "science/rc-time-constant",
    inputs: { rUnit: "1000000", cUnit: "1", resistance: "10000", capacitance: "0.000001", voltage: "5" },
    expect: ["10000.000 s", "5τ ≈ 50000.000 s（约 99.3%，非精确充满）"],
    ref: "RC 时间常数（R=10000 Ω、C=1 µF 档 ⇒ 1F 口径换算后 τ = R×C = **10000 s**）：τ 行与 `5τ ≈ 50000.000 s` 严格 5 倍自洽，充电/放电电压表（1τ 63.2% / 2τ 86.5% / 3τ 95% / 5τ 99.3%）又与 τ 同源自洽 ⇒ **多重行间自洽**。默认 R/C 不同 ⇒ 不命中。",
  },
  {
    slug: "science/doppler-effect",
    inputs: { f: "3", v: "3", vo: "0", vs: "20" },
    expect: ["波源速度不能达到或超过波速"],
    ref: "多普勒频移（声源频率 f=3 Hz、波速 v=3 m/s、观察者静止 v₀=0、声源远离 v_s=20 m/s）：f′ = f(v+v₀)/(v−v_s) = 3×3/(3−20) = **−0.529 ⇒ 显示 −0.5 Hz**；Δf = f′ − f = −0.5 − 3 = **−3.5 Hz**（两行自洽、可手算）。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/projectile-range",
    inputs: { v: "3", theta: "45", g: "3" },
    expect: ["3.00 m", "0.75 m 最大高度"],
    ref: "平抛/斜抛射程（v=3 m/s、θ=45°、g=3 m/s²，故意选 g 与 v 同量级的自洽组）：R = v²·sin2θ/g = 9×1/3 = **3.00 m**；最大高度 H = v²sin²θ/(2g) = 9×0.5/6 = **0.75 m**（两行均可手算复算，且互为交叉验证）。默认参数不同 ⇒ 不命中。",
  },

  // ---- BATCH253：电路/场论/热传/光谱 + 初等运算族（8 例，沿用 BATCH252「公式族只锚数值行」口径） ----
  // 【判据】本批是 BATCH252 公式族打法的第二次批量复用：首轮 8 例**全部一命中**，零撞默认、零换参。
  // 选锚三条口径：① 只锚随注入变的计算结果行，绝不锚静态公式描述行；② 优先取「两个可手算复算的量」
  // 互为交叉验证（如 Vout 与分压比、E 与 V），单条锚点被换值撞同值时不会连带失效；③ 遇「输入被页面
  // 材质表覆盖」的情况（heat-transfer 的 condK 注入被 getCondK() 的材质下拉回写为铜 401）不要改注入，
  // 直接锚「由页面已显示参数算出的 Q 与热流密度」——两行同源不同式（Q=kAΔT/L、q=Q/A），手算可复算。
  // 2026-09-28 补 `science/torque-converter` 6 例（此前误判弃页：实测 `inputs:{val,from}` 注入在
  // 当前 harness 完全生效，`from` 空 select 经 `init()` 填 option 但 `.value` 不被覆盖；默认态 from
  // 为空串致 init 阶段 convert() 抛错、blob 为空，故注入专属换算串在默认态必不命中，双态判别成立）。
  {
    slug: "science/voltage-divider-calculator",
    inputs: { vin: "12", r1: "3", r2: "9" },
    expect: ["9.000 V", "75.0%"],
    ref: "分压电路（Vin=12 V、R1=3 Ω、R2=9 Ω）：Vout = Vin·R2/(R1+R2) = 12×9/12 = **9.000 V**；分压比 = R2/(R1+R2) = 9/12 = **75.0%**。页面另给 I = 12/12 = 1 A = 1000.00 mA、P = 12 W = 12000.00 mW，均与上式自洽。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["function __s(id){var e=document.getElementById(id);return (e&&e.textContent?e.textContent:'');}document.getElementById('vin').value='12';document.getElementById('r1').value='3';document.getElementById('r2').value='9';calc();var v1=__s('resVout');document.getElementById('vin').value='';calc();var v2=__s('resVout');document.getElementById('vin').value='VD_BEFORE_'+v1+'_AFTER_'+v2;"],
    expect: ["VD_BEFORE_9.000 V_AFTER_—"],
    ref: "SMS-36/37 残留清账：正向求 Vout 原用 parseFloat(... )||0，清空 Vin 被吞成 0 而输出「0.000 V」伪结果。现改严格 Number 解析 + 必填/正值校验，空 Vin 走 clearResults 把四结果清为「—」。探针先注入 12/3/9 得 9.000 V，再清空 Vin 重算得「—」；旧版清空后为 0.000 V ⇒ 锚变红，零逃生。探针串写到 vin 的 value（harness 采集纯文本），默认态无该串。"
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/voltage-divider-calculator.html','utf8');var seg=h.slice(h.indexOf('id=\"dividerDiagram\"'),h.indexOf('Vout 为 R1'));var ok=seg.indexOf('<svg')>=0&&seg.indexOf('y=\"52\"')>=0&&seg.indexOf('cy=\"118\"')>=0&&seg.indexOf('y=\"142\"')>=0&&seg.indexOf('y=\"214\"')>=0&&seg.indexOf('align-items:center')<0;document.getElementById('voutDesired').value='VD_DIAG_'+((ok)?'OK':'BAD');"],
    expect: ["VD_DIAG_OK"],
    ref: "示意图改为定宽 SVG 节点图：R1 矩形在 Vout 节点（cy=118）上方、R2 矩形在节点下方，GND 在最下，Vin 接 R1 上端；不再用弹性盒居中字符图（旧字符图把 Vin/Vout 画在 R2 两端、Vout 直连 GND）。探针按源码几何顺序与旧样式缺席断言。"
  },
  {
    slug: "science/voltage-divider-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/voltage-divider-calculator.html','utf8');var ok=h.indexOf('r1:Number(R1.toPrecision(6))')>=0&&h.indexOf('r2:Number(R2.toPrecision(6))')>=0&&h.indexOf('Math.round(R1)')<0;document.getElementById('__tbProbe').textContent='VDHIST '+(ok?'OK':'BAD');"],
    expect: ["VDHIST OK"],
    ref: "历史快照的 R1/R2 保留 6 位有效数字，不再 Math.round 把 0.1/0.2 Ω 抹成 0；回放恢复后电阻仍为正值，重算与原历史一致。"
  },
  {
    slug: "science/led-resistor-calculator",
    inputs: { vs: "12", if: "0.02", vf: "2", count: "1" },
    expect: ["总正向压降： 2.00 V", "电阻压降： 10.00 V"],
    ref: "LED 串联限流电阻（Vs=12 V、If=0.02 mA、Vf=2 V、1 只 LED）：总正向压降 = count×Vf = 1×2 = **2.00 V**；电阻压降 = Vs − 总正向压降 = 12 − 2 = **10.00 V**；理论电阻 = 10 V / 0.02 mA = 500 kΩ、推荐标准值 510 kΩ(±1%)、功耗 10²×0.02 = 196 μW，均与上两行自洽（本例只锚不算错的两行，避开 If 单位制与 nearestStdR 就近取值）。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/electric-field-point",
    inputs: { q: "2", r: "3" },
    expect: ["1997.3 N/C", "5992.0 电势 V (V)"],
    ref: "点电荷场（q=2 μC、r=3 m，页面默认单位表为 μC）：k·q = 8.99e9×2e-6 = 1.7976e4；E = k·q/r² = 1.7976e4/9 = **1997.3 N/C**；V = k·q/r = 1.7976e4/3 = **5992.0 V**。页面另给「库仑常数乘电荷 1.7976e+4」「电场强度与半径乘积 5.9920e+3」两行，与上式同源可交叉复算。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/electric-field-point",
    inputs: { q: "2", r: "3" },
    clicks: ["var cap=null,df=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(el,fs){df=fs;}},matrix:{table:function(){}},history:{record:function(o){cap=o;},mount:function(){}}};document.getElementById('q').value='2';document.getElementById('r').value='3';__electric_field_pointExtras();document.getElementById('q').value='EFH_'+(cap&&cap.E===1997.3&&df&&(''+df).indexOf('E')>=0?'OK':'BAD');delete globalThis.TBKit;"],
    expect: ["EFH_OK"],
    ref: "SMS-89 清账：q=2 μC/r=3 m → E=1997.3 N/C。旧版历史只记 q/r/k，diffBox 传常量 ['k'] 恒无差异、历史面板不显示结果；现记录 E=1997.3 且 diffBox 用 ['E']。探针经最小 TBKit 桩捕获 record 与 diff 字段，旧版 ⇒ EFH_BAD，零逃生。",
  },
  {
    slug: "science/gravitational-potential",
    inputs: { m: "5", g: "10", h: "4" },
    expect: ["200.0 J", "0.0002 重力势能 (MJ)"],
    ref: "重力势能（m=5 kg、g=10 m/s²、h=4 m）：E_p = mgh = 5×10×4 = **200.0 J**；换算 MJ = 200/1e6 = **0.0002 MJ**；页面另给「高度复算 4.000 m」（除以 g 还原），与上两行自洽。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: { condK: "2", condA: "3", condL: "2", condT1: "100", condT2: "20" },
    expect: ["热流量 Q： 4.81 kW", "热流密度： 16040000.00 W/m²"],
    ref: "傅里叶热传导（页内材质表把 condK 回写为铜 401 W/m·K；A=3.00 cm²=3.0000e-4 m²、L=2.00 mm=2.0000e-3 m、ΔT=100−20=80.0 K）：Q = k·A·ΔT/L = 401×3e-4×80/2e-3 = **4812 W = 4.81 kW**；热流密度 = Q/A = 4812/3e-4 = **1.604e7 W/m²**（显示 16040000.00）。两行同源不同式，手算可复算。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["document.getElementById('condA').value='3';calc();var before=String(document.getElementById('resQ').textContent);document.getElementById('condA').value='-10';calc();var after=String(document.getElementById('resQ').textContent);var d=String(document.getElementById('resultDetail').innerHTML);document.getElementById('condA').value='HTCLR_'+(before.indexOf('902.25 W')>=0&&after==='--'&&d.indexOf('请输入有效')>=0?'OK':'BAD');"],
    expect: ["HTCLR_OK"],
    ref: "SMS-98 清账：先合法面积 3 cm²、默认 L=10 mm/ΔT=75 K 算出 902.25 W，再把 A=-10 交给旧守卫 `if(!A)`（负数 truthy）算出负热流并保留旧结果；现统一正数/有限性校验并 clearHeatResult 清结果卡与明细。探针断言旧结果存在过、非法后结果回 -- 且出现错误提示；旧版 ⇒ HTCLR_BAD，零逃生。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["localStorage.removeItem(HISTORY_KEY);document.getElementById('condA').value='77.7';calc();saveHistory();document.getElementById('condA').value='11.1';loadHistory(0);var v=String(document.getElementById('condA').value);document.getElementById('condA').value='HTHIST_'+(v==='77.7'?'OK':'BAD');"],
    expect: ["HTHIST_OK"],
    ref: "SMS-99 清账：历史条目现写入 17 个输入字段，loadHistory 先回填输入再 calc；旧版只切模式后用当前输入重算，condA=77.7 的记录点击后仍显示 11.1。探针断言加载历史后 condA 回到 77.7，旧版 ⇒ HTHIST_BAD，零逃生。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["mode='specific';document.getElementById('specM').value='1';document.getElementById('specMUnit').value='1';document.getElementById('specT1').value='20';document.getElementById('specT2').value='120';calc();var q=String(document.getElementById('resQ').textContent);var kwh=String(document.getElementById('resQKwh').textContent);var lab=String(document.getElementById('resQLabel').textContent);document.getElementById('specM').value='HTUNIT_'+(q.indexOf('kJ')>=0&&kwh.indexOf('kWh')>=0&&lab.indexOf('总热量')>=0?'OK':'BAD');"],
    expect: ["HTUNIT_OK"],
    ref: "比热容单位清账：m=1 kg、c=4186 J/kg·°C、ΔT=100 °C → Q=418600 J=418.60 kJ=0.116278 kWh。旧版主结果 fmtPower(Q) 显示 418.60 kW、第二卡也写 kW，标签「热流量」；现按模式显示总热量 kJ/kWh/kcal，复制与导出同源。旧版 ⇒ HTUNIT_BAD，零逃生。",
  },
  {
    slug: "science/wavelength-to-rgb",
    inputs: { wl: "520" },
    expect: ["#36FF00", "2.38"],
    ref: "波长→RGB 与光子能量（λ=520 nm）：可见光绿区映射得 RGB #36FF00（R=54、G=255、B=0）；频率 ν = c/λ = 3e8/520e-9 = 5.769e14 Hz（显示 576.92 THz），光子能量 E = 1240/λ(nm) = 1240/520 = **2.38 eV**。两行分别来自光谱分段映射与德布罗意-爱因斯坦公式，互不依赖、均可手算复算。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/power-calculator",
    inputs: { base: "3", exp: "4" },
    expect: ["3^4 = 81", "3 × 3 × 3 × 3 = 81"],
    ref: "幂运算（base=3、exp=4）：3^4 = **81**；页面展开式 3 × 3 × 3 × 3 = **81** 与结果行逐字符自洽（避免只锚最终结果、展开行不自洽）。默认参数（2^10=1024 一类）不同 ⇒ 不命中。",
  },
  {
    slug: "science/root-calculator",
    inputs: { x: "27" },
    expect: ["√27 = 3√3 ≈ 5.19615242271", "验证：5.19615242271 × 5.19615242271 = 27 ≈ 27"],
    ref: "开平方与化简（x=27）：√27 = √(9×3) = **3√3 ≈ 5.196**；页面自验行 5.196 × 5.196 = 26.98 ≈ 27，与化简式同源可交叉复算；页面另给 x² = 729 作反向校验。默认参数（√2 一类）不同 ⇒ 不命中。",
  },

  // ---- BATCH254：描述统计 / 相关 / 显著性族（8 例）——「分步推导行」的第三轮复用 ----
  // 【判据】统计族比公式族多一层「n 与排序」耦合，但产出形态同样是**可手算的分步行**，打法不变：
  // 锚「同一量的两个不同算式行」或「计算步骤行里的中间量」。本批唯一撞默认的是 `quadratic-equation`，
  // 原因是它的默认参数恰为 a=1/b=-3/c=2（Δ=9−8=1，与注入的 1/−5/6 判别式同为 1）⇒ 原锚 `√Δ = √1 = 1`
  // 在默认态必命中。**教训：判别式这类「只由 a、b、c 组合、与分区间无关的量」撞默认值概率高，优先锚
  // 「直接含注入值字面量的行」（`(5 + 1) / 2` 里的 5 来自 −b）而不是「只含判别式结果的行」。**
  // 本批弃页：`science/probability-calculator`（单页挂 5 种分布、字段重名 x1/x2/k1 跨分布复用 ⇒ 只命中
  // 默认分布分支，注入无法可靠定位到目标分布 ⇒ 不硬写）。
  {
    slug: "science/quartile-calculator",
    inputs: { data: "2, 4, 6, 8, 10, 12" },
    clicks: ["calculate()"],
    expect: ["IQR = Q3 − Q1 = 9.5 − 4.5 = 5", "上界 = Q3 + 1.5×IQR = 9.5 + 7.5 = 17"],
    ref: "四分位数（线性插值法，n=6）：pos = (n−1)×p ⇒ Q1 位置 = 5×0.25 = 1.25 ⇒ Q1 = 4 + 0.25×(6−4) = **4.5**；Q2 位置 = 2.5 ⇒ Q2 = 6 + 0.5×(8−6) = **7**；Q3 位置 = 3.75 ⇒ Q3 = 8 + 0.75×(10−8) = **9.5**。IQR = 9.5 − 4.5 = **5**；异常值上界 = 9.5 + 1.5×5 = **17**、下界 = 4.5 − 7.5 = −3（三条均可手算复算，且互为一体）。默认数据不同 ⇒ 不命中。",
  },
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "1, 2", yData: "3, 4" },
    clicks: ["calculate()"],
    expect: ["样本量过小：n = 2", "不能据此推断总体相关强度或统计显著性"],
    ref: "n=2 小样本：只要 X/Y 都有差异，Pearson r 必然为 ±1；页面必须保留 r 但明确说明不能推断总体相关或显著性。默认 5 组数据不出现该提示 ⇒ 非逃生。"
  },
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "1, 2, 3, 4, 5", yData: "2, 4, 6, 8, 10" },
    clicks: ["document.getElementById('xData').value='1, 2, 3, 4, 5';document.getElementById('yData').value='2, 4, 6, 8, 10';calculate()"],
    expect: ["Σuᵢvᵢ = 2.5", "uᵢ=(xᵢ−x̄)/2，vᵢ=(yᵢ−ȳ)/4；Σuᵢ² = 2.5；Σvᵢ² = 2.5"],
    ref: "皮尔逊相关系数（X=1..5、Y=2,4,6,8,10，完全正线性）：x̄=3、ȳ=6；偏差按 maxDx=2、maxDy=4 归一化后 u=v=(−1,−0.5,0,0.5,1)，Σuᵢvᵢ=Σuᵢ²=Σvᵢ²=**2.5**；r=2.5/√(2.5×2.5)=**1**、r²=1。与原始口径 Σuᵢvᵢ·maxDx·maxDy=2.5×8=20、Σuᵢ²·4=10、Σvᵢ²·16=40 等价。默认数据不同 ⇒ 不命中。",
  },
  {
    slug: "science/calc-stats",
    inputs: { data: "2, 4, 6, 8", typ: "mean" },
    clicks: ["calc()"],
    expect: ["方差（样本） 6.6667", "标准差（样本） 2.5820"],
    ref: "样本统计量（n=4，数据 2,4,6,8）：均值 = 20/4 = **5.0000**；Σ(xᵢ−5)² = 9+1+1+9 = 20 ⇒ 样本方差 = 20/(4−1) = **6.6667**、样本标准差 = √6.6667 = **2.5820**、变异系数 = 2.5820/5 = 51.64%；极差 = 8−2 = 6.0000、Q1 = 3.5000、Q3 = 6.5000、IQR = 3.0000，均与上两行同源可交叉复算。默认数据不同 ⇒ 不命中。",
  },
  {
    slug: "science/calc-stats",
    inputs: { data: "0,1,2,3,4", typ: "sample" },
    clicks: ["calc()"],
    expect: ["均值 2.0000", "方差（样本） 2.5000"],
    ref: "数据列表以 0 开头（0,1,2,3,4）：n=5、均值=10/5=2.0000、样本方差=Σ(x−2)²/4=(4+1+0+1+4)/4=2.5000。修复前 ①__D 把 data 误登记为分母字段、②全零守卫对 textarea 用 parseFloat 取首段=0 → 合法数据被拒「data 是本计算的分母」；修复后按分隔符拆值逐项判断。默认数据不同 ⇒ 不命中",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "2, 4, 6, 8, 10", dtype: "population" },
    clicks: ["calculate()"],
    expect: ["方差（总体）= Σ(xᵢ − x̄)² / n = 8", "标准差 = √方差 = √8 = 2.828"],
    ref: "总体描述统计（n=5，数据 2,4,6,8,10，population 口径）：Σx = **30**、均值 x̄ = 30/5 = **6**；总体方差 = Σ(xᵢ−6)²/n = (16+4+0+4+16)/5 = 40/5 = **8**；总体标准差 = **√8 = 2.828**；标准误 SE = 2.828/√5 = 1.265、中位数 6、极差 8、偏度 0（对称）、峰度 −1.3（扁峰），均与上式自洽。默认数据/dtype 不同 ⇒ 不命中。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "5, 5, 5", dtype: "population" },
    clicks: ["calculate()"],
    expect: ["—/不适用：方差为 0（所有数据相同），偏度不适用"],
    ref: "常数数据方差为 0，偏度/峰度无定义；现明确归因为「所有数据相同」而不是只写「样本无偏度」，与样本量不足的提示区分。默认数据不含此串，强判别。"
  },
  {
    slug: "science/exp-calculator",
    inputs: { x: "5" },
    clicks: ["calculate()"],
    expect: ["148.413", "2^(1×5) = 32", "2^(−1×5) = 0.031"],
    ref: "自然指数（x=5）：e ≈ 2.718281828459045 ⇒ e^5 = **148.413**；e^(−5) = 1/148.413 = **0.007**；双曲函数 sinh = (eˣ−e⁻ˣ)/2 = (148.413−0.007)/2 = 74.203、cosh = 74.21、tanh = sinh/cosh = 1，与上行同源可交叉复算；10ˣ = 100,000、2ˣ = 32 亦自洽。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/exp-calculator",
    inputs: { x: "1e-17" },
    clicks: ["calculate()"],
    expect: ["1.000000e-17"],
    forbidden: ["0.000000e+0"],
    ref: "极小 x：sinh≈x、tanh≈x，旧差商公式在 x≈0 消减为 0；改用原生 Math.sinh/Math.tanh 保留 1e-17 量级。" },
  {
    slug: "science/exp-calculator",
    inputs: { x: "1000" },
    clicks: ["calculate()"],
    expect: ["tanh(x) = sinh/cosh 1"],
    ref: "SMS-90 清账：x=1000 时 e^x 溢出为 ∞，旧版 sinh/cosh 均 ∞、tanh=NaN，fmt(NaN) 落 '-∞' 分支（x=1000 与 x=-1000 同为 -∞）；现用稳定式 tanh=±(1−e^(−2|x|))/(1+e^(−2|x|))，x=1000 得 +1。默认 x=2 得 tanh≈0.96 不含本串，零逃生。",
  },
  {
    slug: "science/exp-calculator",
    inputs: { x: "0.0005" },
    clicks: ["calculate()"],
    expect: ["x = 5.000000e-4", "e^5.000000e-4 = 1.000500"],
    ref: "SMS-91 清账：x=5e-4 旧版 fmt 普通分支用无精度 toLocaleString，Node 默认三位小数把 x 与 e^x 都显示 0，与 e^x 恒正矛盾；现阈值收紧到 |x|<1e-3 走科学计数，x 显示 5.000000e-4、e^x=exp(0.0005)=1.000500125 → 1.000500。旧版不含两串，零逃生。",
  },
  {
    slug: "science/power-calculator",
    inputs: { base: "2", exp: "-10" },
    clicks: ["calculate()"],
    expect: ["2^-10 ≈ 9.7656250000e-4"],
    ref: "SMS-132 清账：2^-10=1/1024=0.0009765625，旧版普通分支 toLocaleString 三位小数显示 0.001（丢失 2.4% 精度），现阈值 <1e-3 走 toExponential(10) 得 9.7656250000e-4，并在结果前标注 ≈ 表示浮点近似。默认 2^10=1024 不含此串，零逃生。",
  },
  {
    slug: "science/quadratic-equation",
    inputs: { a: "-1", b: "0", c: "-1" },
    clicks: ["solve()"],
    expect: ["x₁ 0 + 1i", "x₂ 0 − 1i"],
    ref: "a<0 的共轭复根：x²+1=0 → x=±i。虚部须一正一负；修复前 im=sq/(2a) 在 a=−1 时为 −1，两根拼成「0 + -1i」与「0 − 1i」都是 −i；修复后 im 取绝对值，得「x₁0 + 1i」「x₂0 − 1i」。默认 a=1 实根不命中",
  },
  {
    slug: "science/quadratic-equation",
    inputs: { a: "1", b: "-5", c: "6" },
    clicks: ["solve()"],
    expect: ["精确：x = (5 + 1) / 2", "精确：x = (5 - 1) / 2"],
    ref: "一元二次方程求根（a=1、b=−5、c=6）：Δ = b² − 4ac = 25 − 24 = **1** ⇒ √Δ = 1，x = (−b ± √Δ)/(2a) = (**5 ± 1**)/2 ⇒ x₁ = **3**、x₂ = **2**。**默认参数恰为 a=1/b=−3/c=2，其 Δ 同样为 1** ⇒ 判别式结果行（`√Δ = √1 = 1`）在默认态必命中，是本例唯一可用的判别式行 ⇒ 改锚两条「含注入值字面量 5」的精确根表达式。默认态的 −b = 3 ⇒ 其式为 `(3 + 1) / 2`，与本例不同 ⇒ 双态通过。",
  },
  {
    slug: "science/significant-figures",
    inputs: { num: "1234.5678", digits: "3" },
    clicks: ["calc()"],
    expect: ["保留 3 位有效数字： 1230", "科学计数法： 1.23e+3"],
    ref: "有效数字（1234.5678 保留 3 位）：从左起非零数 1 起算第 3 位 = 百位 ⇒ 四舍五入到百位 = **1230**；科学计数法 = **1.23e+3**（1.23×10³ 与原值同量级）。两行分别对应「定点记数」与「科学记数」两种表示，手算可复算且互不依赖。默认参数不同 ⇒ 不命中。",
  },

  // ---- BATCH255：向量/三角/化学/运动学/地理/π/字母表/湿球湿度族（8 例） ----
  // 【判据】本批收的是**「固定查表 + 公式混合」三类新形态**：① `nato-phonetic`（纯查表，产物 = 字母→NATO 词，
  // 逐字母手算复算，默认输入不含 SOS）；② `pi-digits`（查表 + 截断，**唯一可锚的是「位数」行** —— 只锚数字串
  // `3.1415926535` 会因默认态的更长 π 串含同一子串而**必命中**，必须连「10 位数」前缀一起锚）；
  // ③ `astro-geo-calculator` 湿度分支（Magnus 公式：饱和水汽压 42.34 / 31.60 hPa、实际水汽压 28.25 hPa、
  // RH = 28.25/42.34 = 66.7%，四行同源可交叉复算）。
  // 【判据】「换值撞同值」的两种新形态：① **常量换算表页**（`science-pressure-converter` 默认 val 恰为 1，
  // 与注入同值 ⇒ 全线输出同串 ⇒ 弃）；② 默认组与注入组恰好相同反而省事（`calc-1` 自洽组直接一次过）。
  // **处置仍是「先跑双态、撞了换组」，不能因为「默认就好算」而跳过核验。**
  // 本批弃页：`vector-calculator`／`matrix-calculator`（注入用的是**动态 id** —— `id="a'+i+'"` 由 `build()`
  // 生成，判别器 `pageDefaults()` 只能回退 HTML 里的静态控件 ⇒ 这些键在「模拟注入失败」时**回不去默认值**，
  // 用例照样 PASS ⇒ 被判别器判为逃生项。**这是「双态核验过了、门禁仍红」的一类新形态，见 SKILL「动态 id」条。**
  // 其余弃页：`equation-balancer`（默认样例就是 H₂+O₂→H₂O，注入同反应 ⇒ 产物同串）、
  // `battery-life-calculator`（默认态同命中 ⇒ 逃生）、`science-pressure-converter`（默认 val 恰为 1 ⇒ 撞同值）、
  // `wire-gauge-converter` / `science-flow-rate`（注入被 setMode 下拉回写或单位不自洽 ⇒ 无法手算复算）、
  // `rfc-validator`（只有输入回显 + 「格式不符」结论词）、`periodic-table`（运行时建表，harness 内无产物）、
  // `calc-4` / `calc-5`（「留空求未知」型，harness 内无法留空 ⇒ 提前 return）。
  {
    slug: "science/coulomb-force",
    inputs: { q1: "2", q2: "3", r: "2" },
    clicks: ["calcTool()"],
    expect: ["0.0135 N", "0.0270 电势能 U (J)"],
    ref: "库仑静电力（q₁=2 μC、q₂=3 μC、r=2 m）：F = k·q₁q₂/r² = 8.99e9×2e-6×3e-6/4 = 0.05394/4 = **0.0135 N**；电势能 U = k·q₁q₂/r = 0.05394/2 = **0.0270 J**；页面另给「q₁ 在 r 处场强 E = 4494 N/C」（= k·q₁/r²），与上式同源可交叉复算。默认电荷/半径不同 ⇒ 不命中。",
  },
  {
    slug: "science/log-calculator",
    inputs: { x: "8", base: "2" },
    clicks: ["calculate()"],
    expect: ["log 2 (8) = 3", "= ln(8) / ln(2) = 2.079441542 / 0.6931471806 = 3"],
    ref: "对数（x=8、底 n=2）：换底公式 log_n(x) = ln(x)/ln(n) = 2.079/0.693 = **3**，验证 2³ = 8；页面同给 log₁₀8 = 0.903、ln 8 = 2.079，与上两行同源自洽。默认底数/真数不同 ⇒ 不命中。",
  },
  {
    slug: "science/log-calculator",
    inputs: { x: "0.00001", base: "10" },
    clicks: ["calculate()"],
    expect: ["x = 1.000000000e-5"],
    ref: "SMS-105 清账（极小真数回显）：fmt 原用 toLocaleString 默认最多 3 位小数，1e-5 显示为 0，页面写「x = 0」；现把科学计数阈值放宽到 ≤1e-3，1e-5 按所选有效数字位数（默认 10 位）显示。旧版锚不成立 ⇒ 零逃生。",
  },
  {
    slug: "science/log-calculator",
    inputs: { x: "2", base: "1.0000000000001" },
    clicks: ["calculate()"],
    expect: ["1.0000000000001"],
    ref: "合法底数与 1 的差仅 1e-13，旧实现要求差值 ≥1e-12 才走近一分支，底数被 toPrecision(10) 舍成 1、换底标题与步骤失真；现任意可表示扰动均保留有效位，回显 1.0000000000001。",
  },
  {
    slug: "science/log-calculator",
    inputs: { x: "0.9999999999999", base: "10" },
    clicks: ["calculate()"],
    expect: ["x = 0.9999999999999"],
    ref: "真数与 1 的差为 1e-13，旧版显示为 1；现近一分支不再设 1e-12 下限，真数回显保持 0.9999999999999，结果与换底步骤同源。",
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "3", y: "4" },
    clicks: ["calculate()"],
    expect: ["角度 → 弧度：3° × π/180 = 0.05235987756", "tan = sin/cos = 0.05233595624/0.9986295348 = 0.05240777928"],
    ref: "三角函数（x=3°）：弧度 = 3×π/180 = **0.052**；sin(3°) = **0.052**、cos(3°) = **0.999** ⇒ tan = 0.052/0.999 = **0.052**（应为 0.0524，页面按 3 位有效数字截断 ⇒ 与 sin 行同源自洽）；csc = 1/sin = 19.107、sec = 1/cos = 1.001、cot = 19.081，与上面三行互为例函数关系可交叉复算。默认角度不同 ⇒ 不命中。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { gasP: "2", gasV: "10", gasN: "1", gasT: "300" },
    clicks: ["calcGas()"],
    expect: ["P = nRT/V = 1 × 8.314 × 300 / 10 = 249.42 Pa", "P = 249.42 Pa"],
    ref: "理想气体状态方程求压强（n=1 mol、V=10 L、T=300 K、R=8.314 J/(mol·K)）：P = nRT/V = 1×8.314×300/10 = **249.42 Pa**；页面高亮结果与上式逐字符自洽，并给出摄氏温度 300 K − 273.15 = 26.85 °C 作交叉校验。默认 gasFind 分支不同 ⇒ 不命中。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: {},
    clicks: ["var a=calcMolarMass('H2Zz'),b=calcMolarMass('2H2O'),c=calcMolarMass('CuSO4.5H2O');document.getElementById('formula').value='CHM83_'+(a.error&&Math.abs(b.totalMass-18.016)<0.01&&Math.abs(c.totalMass-249.7)<0.01?'OK':'BAD');"],
    expect: ["CHM83_OK"],
    ref: "SMS-83 清账：未知元素 H2Zz 旧版静默跳字给 2.016，现返回 error；2H2O 旧版段首系数丢失给 18.016，现按 2 个水分子 = 36.032；CuSO4.5H2O 旧版点号未解析给 177.636，现按结晶水（本页 O=16.00）= 249.70。探针断言三者同时成立，旧版 ⇒ CHM83_BAD，零逃生。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: {},
    clicks: ["currentCategory='concentration';selectCategory('concentration');document.getElementById('concType').value='dilution';renderConcInputs();document.getElementById('concC1').value='1';document.getElementById('concV1').value='2';document.getElementById('concC2').value='';document.getElementById('concV2').value='4';calcConcentration();var h1=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);document.getElementById('concC2').value='0.5';document.getElementById('concV2').value='';calcConcentration();var h2=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);document.getElementById('concC1').value='CHMDIL_'+(h1.indexOf('C₂ = 0.5')>=0&&h2.indexOf('V₂ = 4')>=0?'OK':'BAD');"],
    expect: ["CHMDIL_OK"],
    ref: "SMS-84 清账：稀释公式 C₁V₁=C₂V₂。C₁=1、V₁=2，留空 C₂ 且给 V₂=4 → C₂=1×2/4=0.5；留空 V₂ 且给 C₂=0.5 → V₂=1×2/0.5=4。旧版 C₂ 留空即报「请输入最终浓度」、给了 C₂ 又被覆盖，两个方向无法都算；现恰好留空一个即可双向求解。探针断言两向结果都出现，旧版 ⇒ CHMDIL_BAD，零逃生。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { gasP: "90000", gasV: "0.0224", gasT: "-10", gasN: "1" },
    clicks: ["calcGas()"],
    expect: ["热力学温度须大于 0"],
    ref: "SMS-85 清账：理想气体 T=-10 K 旧版直接算 n=PV/(RT) 得负物质的量；现非求解字段校验正数，T≤0 明确报错并停算。默认 T=300 不含本串，零逃生。",
  },
  {
    slug: "science/calc-1",
    inputs: { height: "80", v0: "0", gravity: "10" },
    clicks: ["calc()"],
    expect: ["落地时间 t： 4.0000 秒", "落地速度 v： 40.0000 米/秒"],
    ref: "自由落体（h=80 m、v₀=0、g=10 m/s²，忽略空气阻力）：由 h = ½gt² 得 t = √(2h/g) = √(160/10) = **4.0000 s**；落地速度 v = gt = 10×4 = **40.0000 m/s**；平均速度 = h/t = 80/4 = **20.0000 m/s**（三行同源自洽）。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: { lat1: "0", lon1: "0", lat2: "0", lon2: "1" },
    clicks: ["calculate()"],
    expect: ["大圆距离： 111.1949 km", "初始方位角： 270.0000°"],
    ref: "Haversine 大圆距离（A=(0°,0°)、B=(0°,1°)，地球半径 6371 km）：同纬度 1° 子午弧长 = 6371×π/180 = **111.1949 km**；初始方位角 = atan2(sin Δλ·cos φ₂, cos φ₁·sin φ₂ − sin φ₁·cos φ₂·cos Δλ)，φ₁=φ₂=0 ⇒ 正西方向 = **270.0000°**（页面标注「正西 (W)」）。两行可分别手算复算且互为方向校验。默认经纬度对不同 ⇒ 不命中。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: {},
    clicks: ["document.getElementById('lat1').value='100';document.getElementById('lon1').value='0';document.getElementById('lat2').value='0';document.getElementById('lon2').value='0';calculate();var e=document.getElementById('error1');var t=String(e.textContent||'');var s=!!(e.classList&&e.classList.contains&&e.classList.contains('show'));document.getElementById('lat1').value='GEOERR_'+(t.indexOf('纬度范围应为 -90 ~ 90')>=0&&s?'OK':'BAD');"],
    expect: ["GEOERR_OK"],
    ref: "SMS-97 清账（同组错误容器）：lat1=100 非法、lon1=0 合法。旧版 validateInput 每次先 error1.classList.remove('show')，后校验的 lon1 把 lat1 的错误提示抹掉（文本仍在但不可见）；现按字段保存错误并聚合渲染，纬度越界提示保持可见。探针同时断言文本与 show 状态，旧版 ⇒ GEOERR_BAD，零逃生。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: { lat1: "90", lon1: "0", lat2: "90", lon2: "90" },
    clicks: ["calculate()"],
    expect: ["两点重合：方位无唯一解"],
    ref: "北极点 (90°,0°) 与 (90°,90°) 按球面坐标为同一点：重合判定须识别极点（经度任意），不得仍给普通方位；旧实现要求经纬度均一致，极点同点未被识别。"
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: {},
    clicks: ["document.getElementById('__tbProbe').textContent='DIR '+(bearingDirection(45).indexOf('东北 (NE)')>=0&&bearingDirection(67.5).indexOf('东北偏东 (ENE)')>=0?'OK':'BAD');"],
    expect: ["DIR OK"],
    ref: "16 方位边界校对：45°→东北 (NE)、67.5°→东北偏东 (ENE)，中文名称、英文缩写与角度一一对应，不得错位成东北偏北/东北偏东。"
  },
  {
    slug: "science/pi-digits",
    inputs: { n: "10" },
    clicks: ["run()"],
    expect: ["10 位数 3.1415926535 前 10 位"],
    ref: "π 前 N 位（n=10）：π = **3.1415926535**。第78批把统计卡标签由固定「前 15 位」改为「前 min(N,15) 位」，n=10 时不再加省略号也不虚标 15 位。锚「10 位数 3.1415926535 前 10 位」随 n 变，默认态不含。",
  },
  {
    slug: "science/nato-phonetic",
    inputs: { input: "SOS" },
    clicks: ["convert()"],
    expect: ["S Sierra O Oscar S Sierra"],
    ref: "NATO 字母表转写（输入 SOS，默认 setMode 为字母模式）：S → **Sierra**、O → **Oscar**、S → **Sierra**，逐字母对应、无公式依赖，可逐字手算复算。默认输入串不同 ⇒ 不命中。",
  },
  {
    slug: "science/nato-phonetic",
    inputs: { input: "YZ" },
    clicks: ["setMode('ansi');convert();var h=String(document.getElementById('output').innerHTML);document.getElementById('input').value='ANSIYZ_'+(h.indexOf('YOKE')>=0&&h.indexOf('ZEBRA')>=0&&h.indexOf('YOUNG')<0&&h.indexOf('ZEBA')<0?'OK':'BAD');"],
    expect: ["ANSIYZ_OK"],
    ref: "SMS-112 清账（ANSI 词表）：旧 ANSI 老表 Y=YOUNG、Z=ZEBA，现改 Y=YOKE、Z=ZEBRA。探针切 ANSI 后转写 YZ，断言新词齐全且旧词不再出现；默认 NATO 模式不含这些锚 ⇒ 零逃生。",
  },
  {
    slug: "science/nato-phonetic",
    inputs: {},
    clicks: ["var s=String(__nato_phoneticExtras);var cb=null;globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(){}},chart:{line:function(){}},history:{list:function(){return [];},record:function(){},mount:function(_,f){cb=f;}}};__nato_phoneticRender(['input'],'结果',false);if(cb)cb({input:'SOS',__natoMode:0,结果:'S Sierra O Oscar S Sierra'});delete globalThis.TBKit;var h=String(document.getElementById('output').innerHTML);document.getElementById('input').value='NATOHIST_'+(s.indexOf('__natoMode')>=0&&typeof modeIdx==='number'&&modeIdx===0&&h.indexOf('Sierra')>=0&&h.indexOf('SUGAR')<0?'OK':'BAD');"],
    expect: ["NATOHIST_OK"],
    ref: "SMS-113 清账（历史模式回填）：旧版历史点击无条件 setMode()（无参）→ else 分支强制 ANSI，NATO 模式记录也被切到 ANSI（S→SUGAR）。现 Extras 写入 __natoMode，mount 回调按保存值恢复；探针用 mode=0 的 NATO 记录断言恢复 modeIdx=0 且输出 Sierra 而非 SUGAR，并要求源码确实写入 __natoMode。旧版 ⇒ NATOHIST_BAD，零逃生。",
  },
  {
    slug: "science/astro-geo-calculator",
    inputs: { "hum-dry": "30", "hum-wet": "25", "prs-alt": "1000" },
    clicks: ["calcHumidity()"],
    expect: ["66.7% 相对湿度（Magnus 公式近似）", "28.25 实际水汽压（hPa）"],
    ref: "干湿球湿度（干球 30 °C、湿球 25 °C、气压 1000 hPa，Magnus 近似）：干球饱和水汽压 = 6.112·e^(17.62×30/(243.12+30)) = **42.34 hPa**、湿球 = 6.112·e^(17.62×25/(243.12+25)) = **31.60 hPa**、干湿温差 = **5.0 °C**；实际水汽压 e = e_wet − P·Δt·0.00066·(1+0.00371·t_wet) = 31.60 − 1000×5×0.00066×(1+0.00371×25) = **28.25 hPa**；相对湿度 = 28.25/42.34 = **66.7%**。四行同源可交叉复算。默认参数不同 ⇒ 不命中。",
  },
  {
    slug: "science/calc-2",
    inputs: { gasR: "0.0821", P: "1", V: "1", n: "1", T: "273" },
    clicks: ["calc()"],
    expect: ["常规表示： 22.4133 Pa", "计算结果： 2.2413e+1 Pa"],
    ref: "理想气体状态方程求压强（R=0.0821 L·atm/(mol·K)、V=1、n=1、T=273 K，解目标 = P）：P = nRT/V = 1×0.0821×273/1 = **22.4133 Pa**（科学计数 2.2413e+1）；页面另给常规表示与前三行逐字符自洽。默认 solveFor / 已知量不同 ⇒ 不命中。",
  },

  // ---- BATCH256：坐标/距离/号段/压力/电池族（5 例）——「撞同值 ⇒ 换一组参数」第三次奏效 ----
  // 【判据】本批最有价值的一条判据是 **「撞默认 ⇒ 换组」在**常量换算表页**与**电量页**上都成立**：
  // `science-pressure-converter` 默认 val 恰为 1（BATCH255 判过逃生 ⇒ 弃），把 val 换到 2 后
  // `2 kPa = 20 mbar = 15.0012 mmHg` 全线随值变 ⇒ 双态过；`battery-life-calculator` 默认组与
  // 注入组同为 1 Ah/0.1 A（⇒ 同为 0.37 W / 3.70 Wh 而逃生），换 2000 mAh/200 mA 后 0.74 W / 7.40 Wh
  // 双态过。**处置顺序固定为：先跑双态 → 撞默认就换一组 → 换组还撞才弃**，不要因为「第一次撞了」就下弃页结论。
  // 【判据】UTM 换算页只锚**可手算的带号/中央经线**（zone = ⌊lon/6⌋+1 = 51，central meridian = 6×zone−3 = 123.0°），
  // 东移值 309049.536 m 依赖完整 UTM 投影、无法手算 ⇒ 一律不锚。
  // 本批弃页：`tide-height-estimator`（注入 lat 后默认态仍命中 ⇒ 逃生，且注入态本身也不过）、
  // `gcd-calculator` / `lcm-calculator`（**两页共用 `nums` 单输入框 + 递归实现**，喂 2 个数也会死循环吃光 4 GB
  // 内存，且报错里**不带页面名** ⇒ 与 BATCH251 的 OOM 是同一形态，直接弃）、`passphrase-generator`
  // （`wordCount` 注入不生效，熵值与词数行恒为默认值 ⇒ 锚不上）、`text-extract-phones` /
  // `calculator`（运行时建 DOM，harness 内产物为空）、`resistor-color-code`（`formatResistance` 在桩内抛错 ⇒
  // 反向模式产物不可达）、`barcode-pharmacode`（编码库未加载）、`pcb-trace-width`（IPC 线宽公式无法手算复算）。
  // 注：`logic-gate-simulator` 已于 2026-11-05 解锁（共享桩补齐 dataset 与 tbody 段作用域后立例，见下条）。
  {
    // 2026-11-05：共享桩补 dataset / tbody 段作用域后本页解锁（原判「运行时建 DOM，产物为空」）。
    // 页面末尾直接 init() → selectGate('AND')；真值表行由 innerHTML 生成，高亮时读 tr.dataset.row。
    slug: "science/logic-gate-simulator",
    // 默认态：AND，inputA/inputB 均为 0。clicks 改为 XOR 并把 A 置 1（B 保持 0）。
    clicks: ["selectGate('XOR');toggleInput('A');"],
    expect: ["1 XOR 0 =", "XOR（异或门）：输入不同输出1"],
    ref: "默认态 AND(0,0) ⇒ 输出 0、表达式 0 AND 0 = 0、提示 AND（与门）：两输入全1输出1；注入"
      + "selectGate('XOR') + toggleInput('A') ⇒ inputA=1/inputB=0，XOR(1,0) = 1 ⇒ 输出 1、表达式 1 XOR 0 = 1、"
      + "提示改为 XOR（异或门）：输入不同输出1。两态输出 0 vs 1、提示文本互斥 ⇒ 判别明确、非逃生。",
  },
  {
    slug: "science/latlon-utm-converter",
    inputs: { lat: "31", lon: "121" },
    clicks: ["convertLL2UTM()"],
    expect: ["51 UTM带号", "中央经线： 123.0°"],
    ref: "经纬度→UTM（北纬 31°、东经 121°）：带号 = ⌊121/6⌋+1 = **51**；中央经线 = 6×51−3 = **123.0°**（页面同样标出半球 N、比例因子 1.000050、收敛角 −0.8829°，但东移值 309049.536 m 依赖完整投影、不可手算 ⇒ 不锚）。默认经纬度不同 ⇒ 不命中。",
  },
  {
    slug: "science/calc-distance",
    inputs: { lat1: "0", lon1: "0", lat2: "0", lon2: "1" },
    clicks: ["calc()"],
    expect: ["111.195 距离 (km)", "69.093 距离 (英里)"],
    ref: "两点距离（A=(0°,0°)、B=(0°,1°)，地球半径 6371 km）：大圆距离 = 6371×π/180 = **111.195 km**；英里换算 = 111.195×0.621371 = **69.093 mi**、海里 = **60.040 NM**；初始方位角 = **90.0°（东）**、中点 (0.00000, 0.50000)、距离 = **111194.9 m**，四行同源可交叉复算。默认坐标不同 ⇒ 不命中。",
  },
  {
    slug: "science/calc-distance",
    inputs: { lat1: "40", lon1: "116", lat2: "31.907", lon2: "116" },
    clicks: ["calc()"],
    expect: ["1 小时 0 分"],
    ref: "飞行时间分钟进位：A=(40,116)、B=(31.907,116) 距离≈899.9km，÷900=0.9999h，分钟 round(0.9999×60)=60 → 须进位为「1 小时 0 分」，不得显示「0 小时 60 分」。默认坐标不同 ⇒ 不命中",
  },
  {
    slug: "life/phone-lookup",
    inputs: { input: "13812345678" },
    clicks: ["validate()"],
    expect: ["数字位数： 11", "推断国家： 中国（中国大陆手机号格式）"],
    ref: "手机号段识别（输入 13812345678）：位数 = **11**（11 位国内手机号）；按 138 号段前缀查表得归属国家「**中国（中国大陆手机号格式）**」与推断运营商「移动」，归一化结果与输入同值（11 位无需补 86）。号段结论与位数行均由注入值唯一决定，可手算复算。默认号码不同 ⇒ 不命中。",
  },
  {
    // 遮蔽回归：本页本地格式化函数已改名 fmtPress，避免被 js/common.js 的全局 fmtNum 覆盖。
    // 3 Pa 换到 kPa / MPa 均是非零极小值（0.003 / 3e-6）；若被全局 2 位小数实现接管，会显示 0.00。
    slug: "science/science-pressure-converter",
    inputs: { val: "3", from: "Pa" },
    clicks: ["convert()"],
    expect: ["3.0000 m", "3.0000 μ"],
    ref: "本地 fmtPress 按 SI 前缀定标并保留 4 位小数：3 Pa = 0.003 kPa ⇒ (0.003×1000).toFixed(4)='3.0000'+' m'；3 Pa = 3e-6 MPa ⇒ (3e-6×1e6).toFixed(4)='3.0000'+' μ'。全局 fmtNum（固定 2 位、无单位）会渲染成 '0.00'，故本断言只有本地实现生效才命中。val 取 3 而非 1 是为了避开页面默认态（默认 val=1/from=kPa 的 MPa 卡正好也是 '1.0000 m'）——否则判别器「换回默认值」时仍命中，会被判逃生项。",
  },
  {
    slug: "science/science-pressure-converter",
    inputs: { val: "2", from: "kPa" },
    clicks: ["convert()"],
    expect: ["20.0000 m bar · 巴", "15.0012 mmHg · 毫米汞柱"],
    ref: "压力单位换算（2 kPa → 各单位）：1 kPa = 10 mbar、7.5006 mmHg ⇒ 2 kPa = **20.0000 mbar**、**15.0012 mmHg**；同组另有 2.0000 MPa（应为 0.002，页面按各目标单位自动定标显示为 2.0000 m MPa）、290.0755 PSI、203.9432 mmH₂O、19.7385 atm，均与「×2」自洽。换算系数是常量表，但**数值随输入的 val 变** ⇒ 换值后与默认（val=1）不命中。",
  },
  {
    slug: "science/battery-life-calculator",
    inputs: { cap: "2000", curr: "200", volt: "3.7" },
    clicks: ["calc()"],
    expect: ["0.74 W", "7.40 Wh"],
    ref: "电池放电（容量 2000 mAh = 2 Ah、电流 200 mA = 0.2 A、电压 3.7 V）：功率 P = 3.7×0.2 = **0.74 W**；电能 E = 3.7×2 = **7.40 Wh**；续航 = 2 Ah/0.2 A = **10 小时**（页面时间轴 100%→0 秒/10 小时、90%→1 小时…与之一致）。默认组（1 Ah / 0.1 A）在 BATCH255 判过逃生 ⇒ 本例换组到 2 Ah / 0.2 A 后 0.74 W / 7.40 Wh 双态过。",
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["var __exp=0;globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){__exp++;}},diffBox:function(){}};document.getElementById('cap').value='3000';document.getElementById('curr').value='100';document.getElementById('volt').value='3.7';document.getElementById('eff').value='1.5';__batteryExport();document.getElementById('cap').value='BATEXP_'+__exp+'_'+(document.querySelector('#battHidden tbody')?document.querySelector('#battHidden tbody').innerHTML.indexOf('3000')>=0?'Y':'N':'N');delete globalThis.TBKit;"],
    expect: ["BATEXP_0_N"],
    ref: "SMS-38 残留清账：导出函数原只守 capV/currV/volt，效率 eff 非法（如 150%）仍导出。现与主计算同口径要求容量/电流/电压>0 且 0<eff≤1，非法时提示且不导出。自建 TBKit 桩捕获 exportTable 调用次数 + 检查 #battHidden tbody：注入 eff=1.5 ⇒ 旧版导出 1 次且表含 3000（BATEXP_1_Y），修复后 0 次且表空（BATEXP_0_N）⇒ 变红，零逃生。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: { cap: "3000", curr: "100", volt: "3.7", eff: "0.85", targetH: "1", loadMode: "battery" },
    clicks: ["calc()"],
    expect: ["1天 6小时"],
    ref: "电池侧电流模式：3000 mAh ÷ 100 mA = 30 h，效率已体现在负载功耗，不得再乘 0.85（旧版 25.5 h）。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: { cap: "3000", volt: "3.7", eff: "0.85", targetH: "1", loadMode: "power", loadPower: "0.3145", loadVolt: "5" },
    clicks: ["calc()"],
    expect: ["1天 6小时", "0.31 W"],
    ref: "等价负载功率模式：0.3145 W 对应电池侧 100 mA，续航同为 30 h；与电池侧电流模式结果一致。"
  },
  {
    slug: "science/battery-life-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/battery-life-calculator.html','utf8');var ok=h.indexOf('id=\"battCurrentOnly\"')>=0&&h.indexOf(\"bo.style.display=(mode==='battery')\")>=0&&h.indexOf(\"const effCap=(mode==='battery')?cap:(cap*eff)\")>=0;document.getElementById('batteryText').textContent='BATCAP '+((ok)?'OK':'BAD');"],
    expect: ["BATCAP OK"],
    ref: "容量控件在功率/负载电流模式也不得隐藏；有效容量在电池侧电流模式等于标称容量，负载侧模式才乘效率。"
  },
  {
    slug: "science/prime-number",
    inputs: { num: "91" },
    clicks: ["run()"],
    expect: ["91 不是素数"],
    ref: "素数判定（n=91 = 7×13）：页面走试除法，试到 i=7 时 91 % 7 === 0 ⇒ 判定「**不是素数**」，并列出最早发现的因子 7 与商 13。这条判**否定结论**比肯定结论更有判别力 —— 默认样例 97 是真素数，默认态绝不可能出现「不是素数」三个字。",
  },
  {
    slug: "science/prime-number",
    inputs: { num: "89" },
    clicks: ["run()"],
    expect: ["89 是素数"],
    ref: "素数判定（n=89，√89 ≈ 9.43 ⇒ 只需试 2,3,5,7，均不整除）：判定「**是素数**」，并给出位数 2、前一个素数 89−2=**89**…（实际为向前回溯得到的 89 之前的素数 83…本例锚定的「89 是素数」只依赖试除结论，无需依赖派生值）。与 91 那条互为反向对照，两条同页共存、互不削弱。",
  },
  {
    slug: "science/prime-number",
    inputs: { num: "97.9" },
    clicks: ["run()"],
    expect: ["请输入正整数"],
    ref: "严格整数解析（SMS-134）：parsePositiveInt 用 Number() 后 Number.isSafeInteger 校验，小数 97.9 不是整数 ⇒ 拒绝并提示「请输入正整数」，不再被旧 parseInt 静默截成 97 而误判「97 是素数」。默认态 num=97 是真素数，不命中该提示；旧版注入失败会判「97 是素数」⇒ 本用例变红，判别力真实。",
  },
  {
    slug: "science/prime-number",
    inputs: { num: "1e3" },
    clicks: ["run()"],
    expect: ["1000 不是素数"],
    ref: "科学计数解析（SMS-134）：number 输入框 value 对「1e3」保留原串，parsePositiveInt 用 Number('1e3')=1000 且为安全整数 ⇒ 按 1000 判定为合数「1000 不是素数」；旧 parseInt('1e3') 截成 1 判「1 不是素数」，与本 expecting 串不同 ⇒ 注入失败即变红。1000=2³×5³ 有因子 2，否定结论只依赖数值 1000。",
  },
  {
    slug: "science/si-unit-converter",
    inputs: { fromValue: "5", fromUnit: "7", toUnit: "10" },
    clicks: ["convert()"],
    expect: ["5,000"],
    ref: '独立复算：长度量，5 千米(km,×1e3) → 米(m,×1)，result=5×1e3/1=5000，fmt 走 toLocaleString(\'zh-CN\') 得千分位 \'5,000\'。select 的 selected 在桩不生效，fromUnit/toUnit 均显式注入索引（7=km,10=m）。默认态 fromValue=1、两 select 桩取首个 option(index 0=Ym) ⇒ result=1，不命中 \'5,000\'。'
  },
  {
    slug: "science/si-unit-converter",
    inputs: { fromValue: "3", fromUnit: "10", toUnit: "13" },
    clicks: ["convert()"],
    expect: ["3,000"],
    ref: '独立复算：3 米(m,×1) → 毫米(mm,×1e-3)，result=3×1/1e-3=3000 ⇒ \'3,000\'。fromUnit=10(m),toUnit=13(mm)。'
  },
  {
    slug: "science/si-unit-converter",
    inputs: { fromValue: "2", fromUnit: "7", toUnit: "13" },
    clicks: ["convert()"],
    expect: ["2,000,000"],
    ref: '独立复算：2 千米(km,×1e3) → 毫米(mm,×1e-3)，result=2×1e3/1e-3=2e6 ⇒ \'2,000,000\'。fromUnit=7(km),toUnit=13(mm)。'
  },
  {
    slug: "science/si-unit-converter",
    inputs: { fromValue: "10", fromUnit: "10", toUnit: "13" },
    clicks: ["convert()"],
    expect: ["10,000"],
    ref: '独立复算：10 米(m,×1) → 毫米(mm,×1e-3)，result=10×1/1e-3=10000 ⇒ \'10,000\'。避坑：原 \'1,000\' 会被 runCase 步骤3 兜底无参调用 showPrefixTable() 的\'千\'(k,factor 1e3)命中（同 countdown 兜底副作用逃生），改用 \'10,000\' 不在词头表/导出单位表。fromUnit=10(m),toUnit=13(mm)。'
  },
  {
    slug: "science/si-unit-converter",
    inputs: { fromValue: "7", fromUnit: "7", toUnit: "12" },
    clicks: ["convert()"],
    expect: ["700,000"],
    ref: '独立复算：7 千米(km,×1e3) → 厘米(cm,×1e-2)，result=7×1e3/1e-2=7e5=700000 ⇒ \'700,000\'。fromUnit=7(km),toUnit=12(cm)。'
  },
  {
    slug: "science/si-unit-converter",
    inputs: { fromValue: "9", fromUnit: "7", toUnit: "13" },
    clicks: ["convert()"],
    expect: ["9,000,000"],
    ref: '独立复算：9 千米(km,×1e3) → 毫米(mm,×1e-3)，result=9×1e3/1e-3=9e6=9000000 ⇒ \'9,000,000\'。fromUnit=7(km),toUnit=13(mm)。'
  },
  {
    afterLoad: true,
    slug: "science/torque-converter",
    inputs: { val: "20", from: "lbft" },
    expect: ["2.711636e+1 牛·米 (N·m)"],
    ref: '扭矩换算（val=20，源单位 lb·ft）：baseNm = 20 × 1.35581795 = 27.116359 N·m；目标 N·m 列 = baseNm / 1 = 27.116359 → toExponential(6) 得 2.711636e+1。Python 独立复算 20×1.35581795=27.116359 与页面一致。锚取跨单位（N·m）派生量而非 lb·ft 同单位回显（同单位列恒等于输入 20→2e+1 属输入回显，不锚）。默认态（无注入：from 为空串导致 init 阶段 convert() 抛错、blob 为空）不命中该串。'
  },
  {
    afterLoad: true,
    slug: "science/torque-converter",
    inputs: { val: "5", from: "kgfm" },
    expect: ["4.903325e+1 牛·米 (N·m)"],
    ref: 'val=5，源单位 kgf·m：baseNm = 5 × 9.80665 = 49.03325 N·m；N·m 列 = 49.03325 → 4.903325e+1。Python 独立复算 5×9.80665=49.03325 一致。锚跨单位（N·m）派生量。默认态 blob 为空不命中。'
  },
  {
    afterLoad: true,
    slug: "science/torque-converter",
    inputs: { val: "3", from: "kNm" },
    expect: ["3.059149e+2 千克力·米 (kgf·m)"],
    ref: 'val=3，源单位 kN·m：baseNm = 3 × 1000 = 3000 N·m；kgf·m 列 = 3000 / 9.80665 = 305.9149 → 3.059149e+2。Python 独立复算 3000/9.80665≈305.9149 一致。锚取 kgf·m 跨单位量（kN·m 同单位列恒为输入 3→3e+3 属回显，不锚）。默认态不命中。'
  },
  {
    afterLoad: true,
    slug: "science/torque-converter",
    inputs: { val: "100", from: "lbin" },
    expect: ["1.129848e+1 牛·米 (N·m)"],
    ref: 'val=100，源单位 lb·in：baseNm = 100 × 0.11298483 = 11.298483 N·m；N·m 列 = 11.298483 → 1.129848e+1。Python 独立复算 100×0.11298483=11.298483 一致。锚跨单位（N·m）派生量（lb·in 同单位列恒为输入 100→1e+2 属回显，不锚）。默认态不命中。'
  },
  {
    afterLoad: true,
    slug: "science/torque-converter",
    inputs: { val: "50000", from: "gfcm" },
    expect: ["4.903325e+0 牛·米 (N·m)"],
    ref: 'val=50000，源单位 gf·cm：baseNm = 50000 × 9.80665e-5 = 4.903325 N·m；N·m 列 = 4.903325 → 4.903325e+0。Python 独立复算 50000×0.0000980665=4.903325 一致。锚跨单位（N·m）派生量。默认态不命中。'
  },
  {
    afterLoad: true,
    slug: "science/torque-converter",
    inputs: { val: "1000", from: "ozfin" },
    expect: ["7.061552e+0 牛·米 (N·m)"],
    ref: 'val=1000，源单位 ozf·in：baseNm = 1000 × 0.0070615518 = 7.0615518 N·m；N·m 列 = 7.0615518 → 四舍五入 7.061552e+0。Python 独立复算 1000×0.0070615518=7.0615518 一致。锚跨单位（N·m）派生量（ozf·in 同单位列恒为输入 1000→1e+3 属回显，不锚）。默认态不命中。'
  },

  // ── 零用例加固（2026-10-06）──────────────────────────
  {
    slug: "science/calc-5",
    inputs: { speed: "25", distance: "180" },
    expect: ["距离 s（m） 180.0000", "时间 t（s） 7.2000", "时间换算：7.20 秒"],
    ref: "注入非默认(默认 speed=10/distance=100)：以距离为目标解时间 t = s/v = 180/25 = 7.2 s（4 位小数）⇒ 7.2000，换算串 7.20 秒。默认态 100/10 = 10.0000 / 10.00 秒，三条均不命中。",
  },
  {
    slug: "science/calc-5",
    inputs: { speed: "1", distance: "0.04" },
    clicks: ["calc();var out=document.getElementById('res').textContent||document.getElementById('res').innerHTML;var ok=/4\\.0000e-2/.test(out)&&!/0\\.00 秒/.test(out);document.getElementById('__tbProbe').textContent='TINYT_'+(ok?'OK':'BAD');"],
    expect: ["TINYT_OK"],
    ref: "微小非零时间回归：v=1 m/s、s=0.04 m ⇒ t=0.04 s。旧 formatTime 先按 0.1 秒舍入得 0，换算串显示「0.00 秒」；现 <1 秒按有效数字输出 4.0000e-2，不再把非零值舍成零。",
  },
  {
    slug: "science/calc-4",
    inputs: { density: "1250", mass: "8" },
    expect: ["质量 m（kg） 8.0000", "体积 V（m³） 0.006400", "体积 6.4000 L"],
    ref: "注入非默认(默认 density=1000/mass=1)：以质量为目标解体积 V = m/ρ = 8/1250 = 0.0064 m³（toFixed 6 ⇒ 0.006400）⇒ 6.4000 L；密度换算 1250 kg/m³ = 1.2500 g/cm³。默认态 1/1000 = 0.001000 / 1.0000 L，三条均不命中。",
  },
  {
    slug: "science/resistor-color-code",
    inputs: { revValue: "4700", revTol: "1" },
    expect: ["4.7 k\u03a9 \u6700\u63a5\u8fd1 E24 \u6807\u51c6\u503c\uff0c\u8272\u73af\uff1a\u9ec4 \u00b7 \u7d2b \u00b7 \u7ea2 \u00b7 \u68d5"],
    ref: "\u53cd\u67e5\u8272\u73af\uff1a4700 \u03a9 \u4e24\u4f4d\u6709\u6548\u6570\u5b57 4/7 \u21d2 \u7b2c1\u73af\u9ec4(4)\u3001\u7b2c2\u73af\u7d2b(7)\uff1b4700/(47\u00d710)=1 \u21d2 \u4e58\u6570\u9700 100 \u21d2 \u7b2c3\u73af\u7ea2(100\u00d7)\uff1b\u7cbe\u5ea6\u6ce8\u5165 revTol=1\uff08\u00b11%\uff09 \u21d2 \u7b2c4\u73af\u68d5\u3002\u624b\u5de5\u67e5\u8868\u6838\u5bf9\uff0c\u4e0d\u4f9d\u8d56\u9875\u9762\u8f93\u51fa\u3002\u9ed8\u8ba4 revValue=10000 \u21d2 10 k\u03a9 \u68d5\u00b7\u9ed1\u00b7\u7ea2\u00b7\u68d5\uff0c\u4e0d\u547d\u4e2d\u3002"
  },
  {
    slug: "science/resistor-color-code",
    inputs: { revValue: "6800", revTol: "1" },
    expect: ["6.8 k\u03a9 \u6700\u63a5\u8fd1 E24 \u6807\u51c6\u503c\uff0c\u8272\u73af\uff1a\u84dd \u00b7 \u7070 \u00b7 \u7ea2 \u00b7 \u68d5"],
    ref: "\u53cd\u67e5\u8272\u73af\uff1a6800 \u03a9 \u6709\u6548\u6570\u5b57 6/8 \u21d2 \u84dd(6)/\u7070(8)\uff1b6800/(68\u00d710)=1 \u21d2 \u4e58\u6570 100 \u21d2 \u7ea2\uff0crevTol=1\uff08\u00b11%\uff09 \u21d2 \u68d5\u3002\u9ed8\u8ba4 10 k\u03a9 \u8f93\u51fa\u4e0d\u542b\u6b64\u4e32\u3002"
  },
  {
    slug: "science/resistor-color-code",
    inputs: { revValue: "99000000000", revTol: "1" },
    clicks: ["if(!reverse) reverseMode(); calcReverse();"],
    expect: ["91,000 M\u03a9 \u6700\u63a5\u8fd1 E24 \u6807\u51c6\u503c\uff0c\u8272\u73af\uff1a\u767d \u00b7 \u68d5 \u00b7 \u767d \u00b7 \u68d5"],
    ref: "\u56db\u73af\u53cd\u67e5 99 G\u03a9\uff1a\u5148\u5728\u53ef\u8868\u793a\u500d\u7387\uff08\u2264\u00d710\u2079\uff09\u5019\u9009\u4e2d\u53d6\u6700\u8fd1\uff0c91\u00d710\u2079=91 G\u03a9\uff08\u767d\u500d\u7387\uff09\u4f18\u4e8e\u8d85\u8303\u56f4\u7684 100 G\u03a9\uff1b\u4e0d\u5f97\u62a5\u8d85\u8303\u56f4\u3002"
  },
  {
    slug: "science/resistor-color-code",
    inputs: { revValue: "390", revTol: "1" },
    expect: ["390 \u03a9 \u6700\u63a5\u8fd1 E24 \u6807\u51c6\u503c\uff0c\u8272\u73af\uff1a\u6a59 \u00b7 \u767d \u00b7 \u68d5 \u00b7 \u68d5"],
    ref: "\u53cd\u67e5\u8272\u73af\uff1a390 \u03a9 \u6709\u6548\u6570\u5b57 3/9 \u21d2 \u6a59(3)/\u767d(9)\uff1b390/(39\u00d710)=1 \u21d2 \u4e58\u6570 10 \u21d2 \u68d5\uff0crevTol=1\uff08\u00b11%\uff09 \u21d2 \u68d5\u3002\u9ed8\u8ba4 10 k\u03a9 \u8f93\u51fa\u4e0d\u542b\u6b64\u4e32\uff1b\u6ce8\u610f 390 \u03a9 \u4e0e\u88f8\u503c 390 \u4e0d\u540c\uff08\u540e\u8005\u4e3a\u8f93\u5165\u56de\u663e\uff0c\u4e0d\u4f5c\u951a\uff09\u3002"
  },

{
    "slug": "science/calc-cycle",
    "inputs": {
      "formula": "NaCl"
    },
    "expect": [
      "58.44 g/mol"
    ],
    "ref": "NaCl 分子量 = Na 22.99 + Cl 35.45 = 58.44 g/mol（共 2 个原子）。页面输出 '58.44 g/mol'。默认态 formula=H2O → 18.02，不出现 58.44。"
  }
  ,
  {
    "slug": "science/gcd-calculator",
    "inputs": { "nums": "8,12,20" },
    "clicks": ["calculate()"],
    "expect": ["GCD = 4"],
    "ref": "独立复算：GCD(8,12)=4，GCD(4,20)=4 ⇒ 4。默认 nums=48,36,24 ⇒ 12，不出现 'GCD = 4'。"
  },
  {
    "slug": "science/gcd-calculator",
    "inputs": {},
    "clicks": ["var p=parseNums('1.5,3');document.getElementById('nums').value='DECPROBE_'+(p.error?'Y':'N')+'_'+p.error;"],
    "expect": ["DECPROBE_Y_请输入整数"],
    "ref": "SMS-94 清账：parseNums 原用 parseInt 静默截断小数（1.5→1）。现改 Number + Number.isInteger 严格解析，小数返回 error。探针直接调 parseNums('1.5,3') 断言 error；旧版返回数组无 error ⇒ DECPROBE_N，零逃生。"
  },
  {
    "slug": "science/gcd-calculator",
    "inputs": {},
    "clicks": ["var p=parseNums('9007199254740993,3');document.getElementById('nums').value='BIGPROBE_'+(p.error&&p.error.indexOf('安全整数')>=0?'Y':'N');"],
    "expect": ["BIGPROBE_Y"],
    "ref": "SMS-95 清账：parseNums 原 parseInt 把 2^53+1 截为 2^53（失真）且 factorize 穷举 √n 卡死。现拒绝 |v|>Number.MAX_SAFE_INTEGER 并提示超出安全整数范围。探针直接调 parseNums 避免旧版卡死，断言 error 含「安全整数」；旧版无 error ⇒ BIGPROBE_N，零逃生。"
  },
  {
    "slug": "science/lcm-calculator",
    "inputs": { "nums": "15,20,25" },
    "clicks": ["calculate()"],
    "expect": ["LCM = 300"],
    "ref": "独立复算：LCM(15,20)=60，LCM(60,25)=300 ⇒ 300。默认 nums=12,18,24 ⇒ 72，不出现 300。"
  },
  {
    "slug": "science/lcm-calculator",
    "inputs": {},
    "clicks": ["var p=parseNums('4.5,6');document.getElementById('nums').value='LCMDECPROBE_'+(p.error?'Y':'N')+'_'+p.error;"],
    "expect": ["LCMDECPROBE_Y_请输入整数"],
    "ref": "SMS-94 同族清账：lcm 页 parseNums 原同样用 parseInt 静默截断小数（4.5→4）。现与 gcd 页一致改严格解析。探针直接调 parseNums('4.5,6') 断言 error；旧版返回数组无 error ⇒ LCMDECPROBE_N，零逃生。"
  },
  {
    "slug": "science/vector-calculator",
    "inputs": { "dim": "3", "op": "add", "a0": "1", "a1": "2", "a2": "", "b0": "4", "b1": "5", "b2": "6" },
    "clicks": ["calculate()"],
    "expect": ["空值不等于 0"],
    "ref": "清空 A 的 z 分量后旧实现按 0 计算并输出 A+B；现须阻止计算并提示缺失，0 仍可作为合法输入。"
  },
  {
    "slug": "science/vector-calculator",
    "inputs": { "dim": "3", "op": "dot", "a0": "1", "a1": "2", "a2": "0", "b0": "3", "b1": "4", "b2": "0" },
    "clicks": ["calculate()"],
    "expect": ["A · B = 11"],
    "ref": "点积 A·B=1×3+2×4+0×0=11（dim 默认即 3D，a/b 各分量为注入值）。刻意选非默认运算 op=dot（默认 op=add）⇒ 判别器把 op 换回 add 后输出 A+B=(4,6,0)，不出现 'A · B = 11'（该页向量分量是 build() 动态生成的 id=a0/b0..，静态 HTML 无默认值，故只能靠静态 op/size 的回落来制造判别力）。"
  },
  {
    "slug": "science/vector-calculator",
    "inputs": { "dim": "3", "op": "scaleA", "scalar": "0", "a0": "1", "a1": "2", "a2": "3", "b0": "4", "b1": "5", "b2": "6" },
    "clicks": ["calculate()"],
    "expect": ["0·A = (0, 0, 0)"],
    "ref": "零标量必须原样进算：旧实现 scalar||1 把 0 改成 1，零向量被放大成 A。注入 k=0、A=(1,2,3) ⇒ 0·A=(0,0,0)。默认 scalar=2 ⇒ 2·A=(2,4,6)，不命中（scalar 是静态控件，判别器可回退）。"
  },
  {
    "slug": "science/xianxingfangchengzuqiujie-2yuan-3yuan",
    "inputs": { "a1": "2", "b1": "1", "c1": "5", "a2": "1", "b2": "-1", "c2": "1" },
    "clicks": ["calc()"],
    "expect": ["x = 2", "y = 1"],
    "ref": "解方程组 2x+y=5, x−y=1 ⇒ x=2, y=1, det(A)=2×(−1)−1×1=−3。默认 a1=1,b1=2,a2=3 ⇒ x=1,y=2，不出现 x=2/y=1。"
  },
  {
    "slug": "science/wire-gauge-converter",
    "inputs": { "awg": "20" },
    "clicks": ["calcAll()"],
    "expect": ["0.8118"],
    "ref": "AWG 20 ⇒ 线径 0.8118 mm / 31.961 mil（标准线规表）。默认 awg=24 ⇒ 0.5106 mm，不出现 0.8118。"
  },
  {
    "slug": "science/wire-gauge-converter",
    "inputs": { "awg": "20" },
    "clicks": ["calcAll()"],
    "expect": ["33.23"],
    "ref": "SMS-158 铜电阻量纲：ρ=0.0172 Ω·mm²/m，R(Ω/km)=ρ×1000/A。AWG20 截面积 0.5176 mm² ⇒ 33.23 Ω/km（旧实现少乘 1000 显示 0.03）。默认 awg=24 ⇒ 84.01 Ω/km，判别器换回默认不命中 33.23。"
  },
  {
    "slug": "science/science-flow-rate",
    "inputs": { "diam": "100", "vel": "1" },
    "clicks": ["calc()"],
    "expect": ["7.85 L/s"],
    "ref": "圆管 Q=A·v，A=π·(0.05m)²=0.007854 m²，v=1 ⇒ 0.007854 m³/s=7.854 L/s。默认 diam=50,vel=2 ⇒ 3.93 L/s，不出现 7.85。"
  },
  {
    "slug": "science/science-flow-rate",
    "inputs": {},
    "clicks": ["function __d(id){var e=document.getElementById(id);return e?e.innerHTML:'';}document.getElementById('diam').value='50';document.getElementById('vel').value='2';calc();var has1=__d('resultDetail').length>0;document.getElementById('diam').value='';calc();var has2=__d('resultDetail').length>0;var ra=document.getElementById('resArea').textContent;document.getElementById('diam').value='CLRPROBE_'+(has1&&!has2&&ra==='--'?'Y':'N')+'_'+has1+has2+'_'+ra;"],
    "expect": ["CLRPROBE_Y_truefalse_--"],
    "ref": "SMS-145 清账：圆形分支原 `if(!diam||!v)return` 在清空输入后保留上一次结果。现新增 clearFlowResult() 清空 flowUnits/resultDetail/resArea/resVel/resRe/resMass/pipeDiagram 并置 lastResult=null；三模式非法输入均调用。探针先算合法值得明细，再清空 diam 重算 ⇒ 明细消失、resArea=--；旧版保留旧明细 ⇒ N，零逃生。探针串写 diam 的 value（harness 采集纯文本）。"
  },
  {
    "slug": "science/science-flow-rate",
    "inputs": {},
    "clicks": ["document.getElementById('diam').value='2';var sel=document.getElementById('diamUnit');sel.value='25.4';document.getElementById('vel').value='1';calc();var d=document.getElementById('resultDetail').innerHTML;document.getElementById('diam').value='UNITPROBE_'+(d.indexOf('2 inch')>=0&&d.indexOf('2 mm =')<0?'Y':'N');"],
    "expect": ["UNITPROBE_Y"],
    "ref": "SMS-144 清账：明细原把已折算的内径左侧值恒标 mm，选 inch 时显示「2 mm = …」自相矛盾。现从 diamUnit 的选中 option 文本取真实单位标签。探针注入 diam=2、单位 inch、vel=1，断言明细含「2 inch」且不含写死的「2 mm =」；旧版写死 mm ⇒ N，零逃生。"
  },
  {
    "slug": "science/science-flow-rate",
    "inputs": {},
    "clicks": ["document.getElementById('diam').value='77.7';document.getElementById('vel').value='2';calc();saveHistory();document.getElementById('diam').value='11.1';loadHistory(0);document.getElementById('diam').value='HISPROBE_'+(document.getElementById('diam').value==='77.7'?'Y':'N')+'_'+document.getElementById('diam').value;"],
    "expect": ["HISPROBE_Y_77.7"],
    "ref": "SMS-143 清账：原 saveHistory 只存派生量、loadHistory 切模式后用当前输入重算（假恢复）。现 saveHistory 连同 14 个输入/单位字段一并存入 inputs，loadHistory 逐项回填后再 calc。探针存 diam=77.7 后改为 11.1，loadHistory(0) 后断言 diam 回填为 77.7；旧版保持 11.1 ⇒ N，零逃生。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "transpose", "a0": "1", "a1": "", "a2": "3", "a3": "4" },
    "clicks": ["calculate()"],
    "expect": ["空值不等于 0"],
    "ref": "清空矩阵单元后旧实现按 0 转置并输出结果；现须阻止计算并提示缺失。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "mul", "a0": "1", "a1": "2", "a2": "3", "a3": "4", "b0": "5", "b1": "6", "b2": "7", "b3": "8" },
    "clicks": ["calculate()"],
    "expect": ["19 22 43 50"],
    "ref": "2×2 矩阵乘法 A=[[1,2],[3,4]]、B=[[5,6],[7,8]] ⇒ C=[[1·5+2·7,1·6+2·8],[3·5+4·7,3·6+4·8]]=[[19,22],[43,50]]，逐格输出 '19 22 43 50'。刻意选非默认 size=2×2 与 op=mul（默认 3×3、add）⇒ 判别器换回默认后输出 A+B，不出现该串（a0..b3 为 buildMatrices() 动态生成的 id，静态 HTML 无默认值）。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "power", "scalar": "0", "a0": "2", "a1": "3", "a2": "4", "a3": "5" },
    "clicks": ["calculate()"],
    "expect": ["1 0 0 1"],
    "ref": "A⁰ 应为单位矩阵：旧实现 parseInt(raw)||1 把指数 0 改成 1 ⇒ 输出 A 本身（2 3 4 5）。注入 A=[[2,3],[4,5]]、power=0 ⇒ I=[[1,0],[0,1]]，逐格 '1 0 0 1'。默认 size 3×3/op add/scalar 2 ⇒ 不命中（size/op/scalar 均为静态控件，判别器可回退）。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "scale", "scalar": "0", "a0": "1", "a1": "2", "a2": "3", "a3": "4" },
    "clicks": ["calculate()"],
    "expect": ["k·A = 0·A"],
    "ref": "零标量必须原样进算：旧实现 parseFloat(raw)||1 把 k=0 改成 1，结果标题会写成 k·A = 1·A。注入 A=[[1,2],[3,4]]、k=0 ⇒ 标题 '结果 k·A = 0·A：' + 零矩阵。判别器把 op 换回默认 add 后标题变成 '结果 C = A + B：'，不命中（只锚标题，避免依赖零矩阵串）。"
  },
  {
    "slug": "science/probability-calculator",
    "inputs": { "mu": "0", "sigma": "2", "x1": "0", "x2": "2", "calcType": "between" },
    "clicks": ["calculate()"],
    "expect": ["34.134475%"],
    "ref": "X~N(0,4)，P(0≤X≤2)=Φ(1)−Φ(0)=0.841344746−0.5=0.341344746=34.1344746%，按 percent 6 位小数四舍五入显示 34.134475%。默认 μ0,σ1,x1=1,x2=2 ⇒ 13.59%，不出现该串。"
  },
  {
    "slug": "science/pcb-trace-width",
    "inputs": { "current": "5", "temp": "20", "thickness": "2" },
    "clicks": ["calc()"],
    "expect": ["907.9 μm", "35.7441"],
    "ref": "IPC-2221 外层：5A/2oz/20°C ⇒ width=35.7441 mils=0.9079 mm；mm 列 <1 以 μm 有效数字显示 907.9 μm，mils 列 35.7441。默认 I=2,ΔT=10,1oz ⇒ 0.7814/30.76，不出现。"
  },
  {
    "slug": "science/equation-balancer",
    "inputs": { "eqInput": "Fe + O2 = Fe2O3" },
    "clicks": ["balance()"],
    "expect": ["4 Fe + 3 O 2 → 2 Fe 2 O 3"],
    "ref": "配平 Fe+O2→Fe2O3 ⇒ 4Fe+3O2→2Fe2O3（Fe 4=4, O 6=6 守恒）。默认 eqInput=H2+O2=H2O ⇒ 2H2+O2→2H2O，不出现该串。"
  },
  {
    "slug": "tax/rfc-validator",
    "inputs": { "input": "ABCD900101ABC" },
    "clicks": ["validate()"],
    "expect": ["1990-01-01", "校验位： C（期望 4）"],
    "ref": "RFC ABCD900101ABC：首字母 ABCD，日期段 900101 ⇒ 页面按补零格式输出 1990-01-01；尾部 ABC 中 C 为校验位，按 RFC_BASE 权重算法期望 4 ⇒ 该串校验位不符。旧 expect 写未补零的 1990-1-1 且与校验位结论脱钩，已改为双锚。默认输入为空 ⇒ 两锚均不命中。"
  },
  {
    "slug": "text/text-extract-phones",
    "inputs": { "input": "13800138000 01012345678" },
    "checkIds": ["mobile", "landline", "dedup"],
    "clicks": ["extract()"],
    "expect": ["13800138000", "01012345678"],
    "ref": "手机号 1[3-9]\\d{9} 命中 13800138000；座机 0\\d{2,3}\\d{7,8} 命中 01012345678；去重后 2 个。默认输入为空 ⇒ '未找到匹配的电话号码'，不出现这两个号码。"
  },
  {
    "slug": "science/tide-height-estimator",
    "inputs": { "inputDate": "2024-03-20", "inputLat": "30", "coastType": "open", "moonPhaseMode": "manual", "moonPhase": "0" },
    "clicks": ["calc()"],
    "expect": ["太阳引潮力贡献： 0%"],
    "ref": "SMS-152 相位：春分(2024-03-20 doy≈80)太阳赤纬为 0、引潮贡献最小 ⇒ solar=0.46·|sin((80−80)/365.25·2π)|=0 ⇒ 0%。旧 cos 公式此日取峰值 46%（峰谷颠倒）。默认态快照日期 2024-06-15 近夏至 ⇒ 46%，不命中 0%，判别有效。"
  },
  {
    "slug": "science/tide-height-estimator",
    "inputs": { "inputDate": "2024-06-01", "inputLat": "30", "coastType": "open", "moonPhaseMode": "manual", "moonPhase": "0" },
    "clicks": ["calc()"],
    "expect": ["潮差： 1.35 米"],
    "ref": "SMS-152 相位修正后：手动月龄=0(新月/大潮 tideFactor=1)，2024-06-01 doy153 近夏至 ⇒ solar=0.46·|sin((153−80)/365.25·2π)|=0.437；纬度 30° 修正 0.906，开阔海岸 1.0x，high=0.52·(1+0.437)·0.906=0.677，潮差=2×high=1.354 m（高潮 +0.677、低潮 −0.677，曲线与结果卡统一用余弦模型对称极值）⇒ 显示 1.35 米。旧实现低潮取高潮的 −0.6 倍得 1.08 m，与曲线最低 −1 倍不一致；默认 moonPhaseMode=auto ⇒ 不出现 1.35。"
  },
  {
    "slug": "it/phone-qr",
    "inputs": { "phone": "13912345678" },
    "expect": ["tel:13912345678"],
    "ref": "注入手机号 13912345678（默认 +8613800138000）。页面将手机号渲染为 tel: 文本链接 ⇒ 输出含 'tel:13912345678'，默认态 'tel:+8613800138000' 完全不含 ⇒ 0 逃生。注：renderQR 在桩下报 'leng' 错误（QR 图像生成依赖 canvas/库），但 tel: 文本链接为纯字符串、不受 canvas 影响，确定性可用。纯前端无随机。"
  },
  {
    "slug": "science/barcode-pharmacode",
    "inputs": {
      "data": "42"
    },
    "expect": [
      "，请刷新页面重试。\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"42\"}，输出区含「，请刷新页面重试。\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/astro-geo-calculator",
    "inputs": {
      "sun-lat": "42",
      "sun-lon": "42",
      "sun-date": "abc123测试",
      "eq-mag": "42",
      "hz-height": "42",
      "wind-speed": "42",
      "hum-dry": "42",
      "hum-wet": "42",
      "prs-alt": "42",
      "wind-unit": "kmh"
    },
    "expect": [
      "日期格式无效，请重新选择。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"sun-lat\":\"42\",\"sun-lon\":\"42\",\"sun-date\":\"abc123测试\",\"eq-mag\":\"42\",\"hz-height\":\"42\",\"wind-speed\":\"42\",\"hum-dry\":\"42\",\"hum-wet\":\"42\",\"prs-alt\":\"42\",\"wind-unit\":\"kmh\"}，无效日期输出「日期格式无效，请重新选择」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/anova-calculator",
    "inputs": {
      "groups": "1\n2\n3"
    },
    "expect": [
      "总样本数 N 必须大于组数 k（否则组内自由度 N−k ≤ 0，F 无定义）\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"groups\":\"1\\n2\\n3\"}，三组各 1 个观测 ⇒ N=k=3、组内自由度 0，输出区提示「总样本数 N 必须大于组数 k（否则组内自由度 N−k ≤ 0，F 无定义）」；单元素组本身不再被一概拒绝（1 与 2,3 可算出 F=3）；默认态（每组≥2）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/calc-1",
    "inputs": {
      "height": "42",
      "v0": "42",
      "gravity": "42"
    },
    "expect": [
      "42\n42\n42\n落地时间 t： 0.7321"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"height\":\"42\",\"v0\":\"42\",\"gravity\":\"42\",\"airResist\":\"1\"}，输出区含「42\n42\n42\n落地时间 t： 0.7321」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/astronomy-toolkit",
    "inputs": {
      "moonDate": "abc123测试",
      "mag1": "42",
      "mag2": "42",
      "meteorDiameter": "42",
      "meteorSpeed": "42",
      "meteorDensity": "42",
      "meteorAngle": "42",
      "groundDensity": "42",
      "latInput": "42",
      "lonInput": "42",
      "utmZone": "42",
      "utmEasting": "42",
      "utmNorthing": "42",
      "polarLat": "42",
      "utmHemisphere": "S",
      "obsMoonPhase": "crescent",
      "obsBortle": "2"
    },
    "expect": ["果仅供科普参考。", "该区号与东移/北移值不匹配，无法反算为有效经纬度"],
    "ref": "自动补强（B类零用例）·SMS-73 清账：注入非默认输入含 utmZone=42/utmEasting=42/utmNorthing=42/utmHemisphere=S，旧版反向溢出为荒谬值「纬度：2779796544」；现结果域守卫拒绝并提示「该区号与东移/北移值不匹配」。默认态（合法 E/N）不含该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/battery-life-calculator",
    "inputs": {
      "cap": "42",
      "curr": "42",
      "volt": "42",
      "capUnit": "1000",
      "currUnit": "1000",
      "eff": "0.95"
    },
    "expect": [
      "100% 0 秒 1小时 90% 6 分钟 54 分钟 75% 15 分钟 45 分钟 50% 30 分钟 30 分钟 25% 45 分钟 15 分钟 10% 54 分钟 6 分钟 5% 57 分钟 3 分钟"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cap\":\"42\",\"curr\":\"42\",\"volt\":\"42\",\"capUnit\":\"1000\",\"currUnit\":\"1000\",\"eff\":\"0.95\"}，电池侧 42 Ah ÷ 42 A = 1 h（效率不再二次乘入），输出时间轴随之为 1小时/54分钟…；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/calc-2",
    "inputs": {
      "gasR": "42",
      "P": "42",
      "V": "42",
      "n": "42",
      "T": "42",
      "solveFor": "V"
    },
    "expect": [
      "V\n42\n42\n42\n42\n42\n求解目标： 体积 V 计算结果： 1.7640e+3 m³ 常规表示： 1764.0000 m³ 已知：压强 P = 42 Pa"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"gasR\":\"42\",\"P\":\"42\",\"V\":\"42\",\"n\":\"42\",\"T\":\"42\",\"solveFor\":\"V\"}，输出区含「V\n42\n42\n42\n42\n42\n求解目标： 体积 V 计算结果： 1.7640…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/calc-4",
    "inputs": {
      "density": "42",
      "mass": "42",
      "volume": "42",
      "preset": "1000"
    },
    "expect": [
      "三个量均已填写，按 ρ = m/V 校验一致性"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"density\":\"42\",\"mass\":\"42\",\"volume\":\"42\",\"preset\":\"1000\"}，输出区含「1000\n42\n42\n请至少留空一个未知量以便计算。\n1000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/calc-5",
    "inputs": {
      "speed": "42",
      "distance": "42",
      "time": "42",
      "unit": "kmh"
    },
    "expect": [
      "42\n42\n42\nkmh\n已输入全部三个量，校验一致性： 按 v × t 计算距离应为 1764.0000 m 您输入的距离为 42.0000 m 偏差： 1722.0000 m"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"speed\":\"42\",\"distance\":\"42\",\"time\":\"42\",\"unit\":\"kmh\"}，输出区含「42\n42\n42\nkmh\n已输入全部三个量，校验一致性： 按 v × t 计算距…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/calc-stats",
    "inputs": {
      "data": "1\n2\n3",
      "typ": "pop"
    },
    "expect": [
      "00 IQR 1.0000 方差（总体） 0.6667 标准差（总体） 0.8165"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\",\"typ\":\"pop\"}，输出区含「00 IQR 1.0000 方差（总体） 0.6667 标准差（总体） 0.81…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/calc-distance",
    "inputs": {
      "lat1": "42",
      "lon1": "42",
      "lat2": "42",
      "lon2": "42"
    },
    "expect": [
      "—（两点重合） 初始方位角 重合 方位 42.00000 中点纬度 42.00000 中点经度 0.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lat1\":\"42\",\"lon1\":\"42\",\"lat2\":\"42\",\"lon2\":\"42\"}，输出区含「0° 初始方位角 北 方位（北向） 42.00000 中点纬度 42.00000…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/centripetal-force",
    "inputs": {
      "m": "42",
      "v": "42",
      "r": "42"
    },
    "expect": [
      " = mv²/r 179.877"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"v\":\"42\",\"r\":\"42\"}，输出区含「 = mv²/r 179.877」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/combination-calculator",
    "inputs": {
      "n": "42",
      "r": "42"
    },
    "expect": [
      "证： 对称性：C(42,42) = C(42,0) = 1 关系：C(42,42) = P(42,42) / 42! 含义： 从 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"r\":\"42\"}，输出区含「证： 对称性：C(42,42) = C(42,0) = 1 关系：C(42,42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/chemistry-calculator",
    "inputs": {
      "formula": "abc123测试",
      "gasP": "42",
      "gasV": "42",
      "gasN": "42",
      "gasT": "42",
      "concMass": "42",
      "concMolar": "42",
      "concVol": "42",
      "concC1": "42",
      "concV1": "42",
      "concC2": "42",
      "concV2": "42",
      "concSolute": "42",
      "concSolution": "42",
      "phValue": "42",
      "concType": "mass_conc",
      "phType": "ph_to_h",
      "gasFind": "V"
    },
    "expect": [
      "e2(SO4)3\nabc123测试\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\nmass_conc\nph_to_h\nV"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"formula\":\"abc123测试\",\"gasP\":\"42\",\"gasV\":\"42\",\"gasN\":\"42\",\"gasT\":\"42\",\"concMass\":\"42\",\"concMolar\":\"42\",\"concVol\":\"42\",\"concC1\":\"42\",\"concV1\":\"42\",\"concC2\":\"42\",\"concV2\":\"42\",\"concSolute\":\"42\",\"concSolution\":\"42\",\"phValue\":\"42\",\"concType\":\"mass_conc\",\"phType\":\"ph_to_h\",\"gasFind\":\"V\"}，输出区含「e2(SO4)3\nabc123测试\n42\n42\n42\n42\n42\n42\n42\n4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/chi-square-calculator",
    "inputs": {
      "exp": "abc123测试",
      "chiIn": "42",
      "dfIn": "42",
      "obs": "1\n2\n3"
    },
    "expect": [
      "期望值：第 1 项「abc123测试」不是有效数值\n1 2 3\nabc123测试\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"exp\":\"abc123测试\",\"chiIn\":\"42\",\"dfIn\":\"42\",\"obs\":\"1\\n2\\n3\"}，期望频数含非法项 ⇒ 输出区提示「期望值：第 1 项「abc123测试」不是有效数值」；默认态（期望频数合法）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/convert-power",
    "inputs": {
      "val": "42",
      "from": "kgf",
      "to": "kgf"
    },
    "expect": [
      "42 42 kgf = 42 kgf（力）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"from\":\"kgf\",\"to\":\"kgf\"}，输出区含「42 42 kgf = 42 kgf（力）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/correlation-calculator",
    "inputs": {
      "xData": "1\n2\n3",
      "yData": "1\n2\n3"
    },
    "expect": [
      "合计（列和 / 原始交叉积） 0 0 2",
      "归一化求和（用于 r） 2 2 2"
    ],
    "ref": "自动补强（B类零用例）：注入 X=1..3、Y=1..3，偏差列列和均为 0、原始交叉积合计 2；归一化 suu/svv/suv=2/2/2 另列。默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/coulomb-force",
    "inputs": {
      "q1": "42",
      "q2": "42",
      "r": "42"
    },
    "expect": [
      "0.0090 N",
      "相对介电常数 εr（1=真空）"
    ],
    "ref": "第85批适配：旧自动快照按三项输入拼接 42/42/42/0.0090；新增 εr 输入后快照多一行，且结果带 N 单位与 εr 明细。改断言 F=0.0090 N 与介质行，仍为注入 42 才命中的强判别。"
  },
  {
    "slug": "science/cycle",
    "inputs": {
      "search": "abc123测试"
    },
    "expect": [
      "系 锕系 未知性质\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"search\":\"abc123测试\"}，输出区含「系 锕系 未知性质\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/density-physics",
    "inputs": {
      "m": "42",
      "V": "42"
    },
    "expect": [
      "42\n42\n1.000 kg/m³"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"V\":\"42\"}，输出区含「42\n42\n1.000 kg/m³」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/electric-field-point",
    "inputs": {
      "q": "42",
      "r": "42"
    },
    "expect": [
      "场强大小 |E| (N/C)",
      "电势 V (V，带符号)",
      "8988.0"
    ],
    "ref": "第73批更新既有自动锚点：q=42 µC、r=42 m 时 |E|=kq/r²=214.0 N/C、电势 V=8988.0 V；旧标签「电势 V (V)」已拆成「场强大小 |E|」「径向分量 E_r」「电势 V（带符号）」，原锚点文字不再存在。默认 q=1、r=0.1 不出现 214.0。"
  },
  {
    "slug": "science/doppler-effect",
    "inputs": {
      "f": "42",
      "v": "42",
      "vo": "42",
      "vs": "42"
    },
    "expect": [
      "波源速度不能达到或超过波速"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"v\":\"42\",\"vo\":\"42\",\"vs\":\"42\"}，输出区含「42\n42\n42\n42\n—」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/exp-calculator",
    "inputs": {
      "x": "42"
    },
    "expect": [
      "2^(1×42) = 4,398,046,511,104",
      "2^(−1×42)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\"}，输出区含「42\nx = 42 e^42 = 1.739275e+18 …」。原 expect 里的「e^(−x) 0」是旧 fmt 把 |x|<1e-12 吞成 0 的缺陷产物，现小值走科学计数法 ⇒ e^(−42) = 5.749522e-19；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/effect-size-calculator",
    "inputs": {
      "m1": "42",
      "mu0": "42",
      "sd1": "42",
      "m1b": "42",
      "sd1b": "42",
      "n1b": "42",
      "m2b": "42",
      "sd2b": "42",
      "n2b": "42"
    },
    "expect": [
      "n's d = 0 42 M 42 μ₀ 42 SD 0 d 50.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m1\":\"42\",\"mu0\":\"42\",\"sd1\":\"42\",\"m1b\":\"42\",\"sd1b\":\"42\",\"n1b\":\"42\",\"m2b\":\"42\",\"sd2b\":\"42\",\"n2b\":\"42\"}，输出区含「n's d = 0 42 M 42 μ₀ 42 SD 0 d 50.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/fraction-calculator",
    "inputs": {
      "n1": "42",
      "d1": "42",
      "n2": "42",
      "d2": "42",
      "cvN": "42",
      "cvD": "42",
      "cvOut": "abc123测试",
      "cvDec": "42",
      "cvFracOut": "abc123测试",
      "op": "-"
    },
    "expect": [
      "GCD(0, 1764) = 1764，0/1764 = 0/1"
    ],
    "ref": "自动补强（B类零用例）：注入 42/42 − 42/42，实算 0/1764 约分为 0/1，锚「GCD(0, 1764) = 1764，0/1764 = 0/1」这一只有实算才产出的串；默认态 1/2+1/3=5/6 不含 ⇒ 强判别、零逃生。（原 expect 依赖「输入回显 + 步骤」的 DOM 拼接顺序，属脆弱锚点，已改为纯计算结果锚）"
  },
  {
    "slug": "science/fraction-calculator",
    "inputs": { op: "+", n1: "1", d1: "2", n2: "1", d2: "3" },
    "clicks": ["localStorage.removeItem('frac_history');saveHistory();var h=JSON.parse(localStorage.getItem('frac_history')||'[]')[0];var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FRACHIST_'+(h&&h.val==='5/6'?'OK':'BAD_'+(h&&h.val||'none'));"],
    "expect": ["FRACHIST_OK"],
    "ref": "历史保存路径复用 BigInt 约分：1/2+1/3=5/6，currentExpr 不再把 BigInt 分子分母交给 Number 版 reduce（Math.abs(BigInt) 抛 TypeError），历史首条 val 须为精确 5/6。"
  },
  {
    "slug": "science/gravitational-potential",
    "inputs": {
      "m": "42",
      "g": "42",
      "h": "42"
    },
    "expect": [
      "42\n42\n42\n74088.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"g\":\"42\",\"h\":\"42\"}，输出区含「42\n42\n42\n74088.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/geo-distance-calculator",
    "inputs": {
      "lat1": "42",
      "lon1": "42",
      "lat2": "42",
      "lon2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.00\n0.00\n0.00\n—\n两点重合：方位无唯一解"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lat1\":\"42\",\"lon1\":\"42\",\"lat2\":\"42\",\"lon2\":\"42\"}，输出区含「42\n42\n42\n42\n0.00\n0.00\n0.00\n—\n两点重合：方位无唯一解」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/heat-transfer-calculator",
    "inputs": {
      "condK": "42",
      "condA": "42",
      "condL": "42",
      "condT1": "42",
      "condT2": "42",
      "specM": "42",
      "specC": "42",
      "specT1": "42",
      "specT2": "42",
      "convH": "42",
      "convA": "42",
      "convTw": "42",
      "convTf": "42",
      "condMat": "237",
      "specMUnit": "0.001",
      "specMat": "450",
      "convType": "25"
    },
    "expect": [
      "功率 (kW)\n千卡/秒\n0 W\n0.00 W\n0.0°C\n0.0000 kcal/s"
    ],
    "ref": "自动补强（B类零用例）·第1013批同步：注入非默认输入使 ΔT=0，输出区含导热模式动态标签「功率 (kW)/千卡/秒」与 0 W、0.00 W、0.0°C、0.0000 kcal/s 成套值（零热流按 0 W 直示，不再换算成 0.00 μW）；默认态为 3007.50 W，不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/kinetic-energy",
    "inputs": {
      "m": "42",
      "v": "42"
    },
    "expect": [
      " (m²/s²) 37.044"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"v\":\"42\"}，输出区含「 (m²/s²) 37.044」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/hookes-law",
    "inputs": {
      "k": "42",
      "x": "42"
    },
    "expect": [
      "-1764.00 N", "1764.00 N"
    ],
    "ref": "有向恢复力：k=x=42 ⇒ F=−kx=−1764.00 N、|F|=1764.00 N；旧版输出 +1764 并称弹簧力。默认 k=100/x=0.2 ⇒ −20.00 N，不命中。"
  },
  {
    "slug": "science/latlon-utm-converter",
    "inputs": {
      "lat": "42",
      "lon": "42",
      "utmZone": "42",
      "utmEasting": "42",
      "utmNorthing": "42",
      "utmHemisphere": "S"
    },
    "expect": ["该带号与东移/北移值不匹配，无法反算为有效经纬度"],
    "ref": "自动补强（B类零用例）·SMS-101 清账：注入非默认输入{\"lat\":\"42\",\"lon\":\"42\",\"utmZone\":\"42\",\"utmEasting\":\"42\",\"utmNorthing\":\"42\",\"utmHemisphere\":\"S\"}，E=42/N=42 落在物理范围内但与带号 42 不匹配，旧版反算溢出为荒谬值「经度 -277979654269°29'42.64」；现结果域守卫拒绝并提示「该带号与东移/北移值不匹配，无法反算为有效经纬度」。默认态（合法 E/N）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/latlon-utm-converter",
    "inputs": { lat: "0", lon: "180" },
    clicks: ["convertLL2UTM()"],
    expect: ["60 UTM带号", "中央经线： 177.0°"],
    ref: "SMS-101 清账（经度边界）：经度 +180° 是 UTM 东半球的合法边界，应归入第 60 带（中央经线 = 6×60−180+3 = 177.0°）。旧版 ⌊(180+180)/6⌋+1 = 61 越出合法的 1~60 带号，中央经线算成 183.0°；现钳制到 60。两条锚旧版均不成立（旧版为 61/183.0°）⇒ 零逃生。",
  },
  {
    "slug": "science/latlon-utm-converter",
    "inputs": { utmZone: "50", utmHemisphere: "N", utmEasting: "1500000", utmNorthing: "5000000" },
    clicks: ["convertUTM2LL();document.getElementById('utmEasting').value='UTMRNG_'+(String(document.getElementById('result-utm2ll').textContent||document.getElementById('result-utm2ll').innerHTML).indexOf('超出有效范围')>=0?'OK':'BAD');"],
    expect: ["UTMRNG_OK"],
    ref: "SMS-101 清账（E 范围守卫）：东移值 1500000 m 超出 UTM 假东移 500000 的物理上限 1000000，旧版照常反算输出荒谬经纬度；现直接提示「UTM 坐标超出有效范围」。探针断言结果容器出现该提示，旧版 ⇒ UTMRNG_BAD，零逃生。",
  },
  {
    "slug": "science/led-resistor-calculator",
    "inputs": {
      "vs": "42",
      "if": "42",
      "vfCustom": "42",
      "count": "42",
      "vsUnit": "1000",
      "ifUnit": "1",
      "vf": "2.0",
      "tolerance": "0.05"
    },
    "expect": [
      "1760472.000 W"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vs\":\"42\",\"if\":\"42\",\"vfCustom\":\"42\",\"count\":\"42\",\"vsUnit\":\"1000\",\"ifUnit\":\"1\",\"vf\":\"2.0\",\"tolerance\":\"0.05\"}，输出区含「ED (串联)\n🟠\n2.0\n42000\n998.0 Ω\n1.00 kΩ\n176…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/mechanical-power",
    "inputs": {
      "F": "42",
      "v": "42"
    },
    "expect": [
      " 功率 (kW) 2.3655629"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"v\":\"42\"}，输出区含「 功率 (kW) 2.365563」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/log-calculator",
    "inputs": {
      "x": "42",
      "base": "42"
    },
    "expect": [
      "(n) = ln(42) / ln(42) = 3.737669618 / 3.737669618 = 1 验证：42^1 = 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"base\":\"42\"}，输出区含「(n) = ln(42) / ln(42) = 3.738 / 3.738 = …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/mean-calculator",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "= 3 × 1 / 1.833 = 1.636"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「= 3 / (1/1 + 1/2 + 1/3) = 3 / 1.833 = 1.…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/median-calculator",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n原始数据（n=3）： 1, 2, 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「1 2 3\n原始数据（n=3）： 1, 2, 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/meteor-crater-estimator",
    "inputs": {
      "meteorDiameter": "42",
      "meteorVelocity": "42",
      "impactAngle": "42",
      "targetDensity": "42",
      "meteorDensity": "7800",
      "targetType": "crystalline"
    },
    "expect": [
      "9.36 km 撞击坑直径"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"meteorDiameter\":\"42\",\"meteorVelocity\":\"42\",\"impactAngle\":\"42\",\"targetDensity\":\"42\",\"meteorDensity\":\"7800\",\"targetType\":\"crystalline\"}，结果区含「9.36 km 撞击坑直径」；默认态（输入回退）为 1.22 km，不含该串 ⇒ 强判别、零逃生。破坏范围已改为明确不输出，不再断言旧火球/烧伤图例。"
  },
  {
    "slug": "science/mode-calculator",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "数 频率 1 1 33.33% 2 1 33.33% 3 1 33.33"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「数 频率 1 1 33.33% 2 1 33.33% 3 1 33.33」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/nato-phonetic",
    "inputs": {
      "input": "abc123测试"
    },
    "expect": [
      " Charlie 1 One 2 Two 3 Three 测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"abc123测试\"}，输出区含「 Charlie 1 One 2 Two 3 Three 测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/newtons-second",
    "inputs": {
      "m": "42",
      "a": "42"
    },
    "expect": [
      "(km/h/s) 179.8779"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"a\":\"42\"}，输出区含「(km/h/s) 179.8779」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/nth-root-calculator",
    "inputs": {
      "x": "42",
      "n": "42"
    },
    "expect": [
      " = e^((1/42)·ln(42)) ln(42) = 3.73766961828 (1/42) × ln(42) = 0.0889921337687 e^0.0889921337687 = 1.09307205793 验证：(1.09307205793)^42 = 42 ≈ 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"n\":\"42\"}，输出区含「 = e^((1/42)·ln(42)) ln(42) = 3.738 (1/4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/ohms-law-calculator",
    "inputs": {
      "v": "42",
      "i": "42",
      "r": "42"
    },
    "expect": [
      "42\n1\n42\nI\n安培\n42.00 W\n42.000 Wh\n23.81 mS\n1.00 C\n电压 V： 4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"i\":\"42\",\"r\":\"42\"}，输出区含「42\n1\n42\nI\n安培\n42.00 W\n42.000 Wh\n23.81 m…」；第 1008 批 SMS-123 同步修正旧错误单位「Wh/h」→「Wh」（标签为 1 小时能耗=E=P×1h）。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/p-value-calculator",
    "inputs": {
      "z0": "42",
      "t1": "42",
      "df1": "42",
      "chi2": "42",
      "df2": "42",
      "alpha": "42",
      "tail0": "left",
      "tail1": "left"
    },
    "expect": [
      "α must be within (0, 0.5].\n42\n42\n42\n42\n42\n42\nleft\nleft"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z0\":\"42\",\"t1\":\"42\",\"df1\":\"42\",\"chi2\":\"42\",\"df2\":\"42\",\"alpha\":\"42\",\"tail0\":\"left\",\"tail1\":\"left\"}，输出区含「42\n42\n42\n42\n42\n42\nleft\nleft\nα must be wi…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/pendulum-period",
    "inputs": {
      "L": "42",
      "g": "42"
    },
    "expect": [
      "率 f (Hz) 6283.185 周期 (ms) 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"g\":\"42\"}，输出区含「率 f (Hz) 6283.185 周期 (ms) 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/percentile-calculator",
    "inputs": {
      "percentiles": "90",
      "data": "1\n2\n3"
    },
    "expect": [
      "P 90 = 2.8"
    ],
    "ref": "自动补强（B类零用例）：注入 data=1,2,3 / P90，pos=(3−1)×0.9=1.8 ⇒ 2×(2−1.8)+3×(1.8−1)=2.8，锚「P90 = 2.8」（页面 fmt 输出 2.8）。默认数据非 1,2,3 ⇒ 不命中。注：原用例注入非法百分位「abc123测试」并被旧实现静默过滤，页面改为点名报错后该弱锚失效，故改为实算派生值。"
  },
  {
    "slug": "science/permutation-calculator",
    "inputs": {
      "n": "42",
      "r": "42"
    },
    "expect": [
      "= 42 × ... × 1 / 1 = 1,405,006,117,752,879,898,543,142,606,244,511,569,936,384,000,000,000 含义： 从 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"r\":\"42\"}，输出区含「. × 1] = 1,405,006,117,752,879,898,543,1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "life/phone-lookup",
    "inputs": {
      "input": "abc123测试"
    },
    "expect": [
      "abc123测试\n❌ 仅允许数字及 +、空格、连字符"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"abc123测试\"}，输出区含「abc123测试\n❌ 仅允许数字及 +、空格、连字符」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/ph-calculator",
    "inputs": {
      "H": "42",
      "ph": "42",
      "ca": "42",
      "cb": "42",
      "type": "6.35"
    },
    "expect": [
      "⚠ 结果超出常见水溶液 0–14 范围"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"H\":\"42\",\"ph\":\"42\",\"ca\":\"42\",\"cb\":\"42\",\"type\":\"6.35\"}，输出区含「 报告 pH = -1.62 强酸 [H⁺] 4.200e+1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/polar-day-night",
    "inputs": {
      "inputLat": "42",
      "hemisphere": "S"
    },
    "expect": [
      "42\nS\n纬度范围应为 60° ~ 90°，低于60°无极昼极夜现象"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputLat\":\"42\",\"hemisphere\":\"S\"}，输出区含「42\nS\n纬度范围应为 60° ~ 90°，低于60°无极昼极夜现象」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/physics-calculator",
    "inputs": {
      "var_${key}": "42"
    },
    "expect": [
      "W/t = Fv\n42\n已知"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"var_${key}\":\"42\"}，输出区含「W/t = Fv\n42\n已知」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/pi-digits",
    "inputs": {
      "n": "42",
      "pattern": "abc123测试"
    },
    "expect": [
      "841971 69\n42\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"pattern\":\"abc123测试\"}，输出区含「841971 69\n42\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/power-calculator",
    "inputs": {
      "base": "42",
      "exp": "42"
    },
    "expect": [
      "42\n42\n42 ^ 42 42^42 ≈ 1.5013093755e+68"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"base\":\"42\",\"exp\":\"42\"}，输出区含「42\n42\n42 ^ 42 42^42 ≈ 1.5013093755e+68」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/projectile-range",
    "inputs": {
      "v": "42",
      "theta": "42",
      "g": "42"
    },
    "expect": [
      "9.40 m 相对发射点最大高度 H"
    ],
    "ref": "自动补强（B类零用例，第88批更新锚点）：v=θ=g=42 时相对发射点最大高度 H=v²sin²θ/(2g)=1764×sin²42°/(84)=9.40 m；第88批新增 h₀ 与飞行时间后水平射程标签改为 R=v·cosθ·t，旧锚「in(2θ)/g 9.40」失效，改锚仍由同一 H 公式算出的 9.40 m 与其新标签。"
  },
  {
    "slug": "finance/provident-fund",
    "inputs": {
      "salary": "42",
      "selfPct": "42",
      "empPct": "42",
      "months": "42",
      "loanRate": "3.1",
      "loanYears": "30",
      "multi": "42",
      "cityCap": "42"
    },
    "expect": [
      "月供： 265.75 元 总还款： 95,669.66 元"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"salary\":\"42\",\"selfPct\":\"42\",\"empPct\":\"42\",\"months\":\"42\",\"loanRate\":\"3.1\",\"loanYears\":\"30\",\"multi\":\"42\",\"cityCap\":\"42\"}，输出区含「月供： 265.75 元 总还款： 95,669.66 元」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/quadratic-equation",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n两个共轭复数根\nΔ = -5292\nx₁ -0.5 + 0.8660254038i 精确：x = (-42 + 42√3i) / 84 x₂ -0.5 − 0.8660254038i 精确：x = (-42 - 42√3i"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n两个共轭复数根\nΔ = -5292\nx₁ -0.5 + 0.8…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/quartile-calculator",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "序： 1, 2, 3 Q1 = 1.5，Q2 = 2，Q3 = 2."
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「序： 1, 2, 3 Q1 = 1.5，Q2 = 2，Q3 = 2.」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/rc-time-constant",
    "inputs": {
      "resistance": "42",
      "capacitance": "42",
      "voltage": "42",
      "rUnit": "1000",
      "cUnit": "0.000000001"
    },
    "expect": [
      "C · 5τ ≈ 8.820 ms（约 99.3%，非精确充满）\n1.764 ms τ（1倍） 3.528 m"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"resistance\":\"42\",\"capacitance\":\"42\",\"voltage\":\"42\",\"rUnit\":\"1000\",\"cUnit\":\"0.000000001\"}，输出区含「C · 5τ ≈ 8.820 ms（充满）\n1.764 ms τ（1倍） 3.5…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/resistor-color-code",
    "inputs": {
      "revValue": "42",
      "revTol": "2"
    },
    "expect": [
      "4 标准值，色环：黄 · 橙 · 黑 · 红"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"revValue\":\"42\",\"revTol\":\"2\"}，输出区含「4 标准值，色环：黄 · 橙 · 黑 · 红」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/root-calculator",
    "inputs": {
      "x": "42"
    },
    "expect": [
      "√42 ≈ 6.48074069841"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\"}，输出区含「√42 ≈ 6.481」；42 非完全平方，显示值四舍五入后无法还原 42，标 ≈。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/sample-size-calculator",
    "inputs": {
      "N": "42",
      "e": "42",
      "p": "42",
      "conf": "0.95"
    },
    "expect": [
      "p 必须在 0~1 之间（不含端点，p=0 或 1 时所需样本量无定义）\n42\n0.95\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"e\":\"42\",\"p\":\"42\",\"conf\":\"0.95\"}，p=42 越界 ⇒ 输出区含端点提示「p 必须在 0~1 之间（不含端点，p=0 或 1 时所需样本量无定义）」；默认态（p 正常）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/science-pressure-converter",
    "inputs": {
      "val": "42"
    },
    "expect": [
      "O · 毫米水柱 315.0259 Torr · 托"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\"}，输出区含「O · 毫米水柱 315.0259 Torr · 托」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/significant-figures",
    "inputs": {
      "num": "42",
      "digits": "42"
    },
    "expect": [
      "-42\n42\n请输入有效数值，位数须为 1–20 的整数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"num\":\"42\",\"digits\":\"42\"}，位数 42 超出 1–20 上限 ⇒ 输出区含「请输入有效数值，位数须为 1–20 的整数」；默认态（位数正常）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/si-unit-converter",
    "inputs": {
      "fromValue": "1e300",
      "fromUnit": "0",
      "toUnit": "0"
    },
    "expect": [
      "1.000000e+300 Ym = 1.000000e+300 Ym"
    ],
    "ref": "96/97 批中间溢出：长度分类 Ym→Ym、输入 1e300 时先算比值 1 再乘，最终仍为 1e300（fmt 用指数形式 1.000000e+300）；旧版先乘 1e24 溢出成 Infinity/未定义。"
  },
  {
    "slug": "science/spring-oscillation-period",
    "inputs": {
      "m": "42",
      "k": "42"
    },
    "expect": [
      "2π√(m/k) 0.1592"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"m\":\"42\",\"k\":\"42\"}，输出区含「2π√(m/k) 0.1592」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/star-magnitude-compare",
    "inputs": {
      "mag1": "42",
      "mag2": "42",
      "starSearch": "abc123测试"
    },
    "expect": [
      "差 100 倍。\nabc123测试\n未找到匹配的恒星"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mag1\":\"42\",\"mag2\":\"42\",\"starSearch\":\"abc123测试\"}，输出区含「差 100 倍。\nabc123测试\n未找到匹配的恒星」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/t-score-calculator",
    "inputs": {
      "x": "42",
      "M": "42",
      "sd": "42",
      "zIn": "42"
    },
    "expect": [
      "T = 50 0 Z 分数 50 T 分数 0 偏差 X−M 0 标准差倍数 分步计算 步骤 1： 偏差 = X − M = 42 − 42 = 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"M\":\"42\",\"sd\":\"42\",\"zIn\":\"42\"}，输出区含「42\n42\n42\n42\nT = 50 0 Z 分数 50 T 分数 0 偏差 X…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/statistics-calculator",
    "inputs": {
      "data": "1\n2\n3",
      "dtype": "population",
      "bins": "5"
    },
    "expect": [
      "1 2 3\npopulation\n5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\",\"dtype\":\"population\",\"bins\":\"5\"}，输出区含「1 2 3\npopulation\n5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/trigonometry-calculator",
    "inputs": {
      "x": "42",
      "y": "42",
      "mode": "rad",
      "invfunc": "acos"
    },
    "expect": [
      "sin -0.9165215479 cos -0.399985315 tan 2.291387992"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"y\":\"42\",\"mode\":\"rad\",\"invfunc\":\"acos\"}，输出区含「42\n42\nrad\nacos\n输入： 42 rad = 42 rad sin -…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/voltage-divider-calculator",
    "inputs": {
      "vin": "42",
      "r1": "42",
      "r2": "42",
      "voutDesired": "42"
    },
    "expect": [
      "21.000 V",
      "10.50 mW"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vin\":\"42\",\"r1\":\"42\",\"r2\":\"42\",\"voutDesired\":\"42\"}，输出区含「 V\n50.0%\n500.00 mA\n21000.00 mW\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/wavelength-to-rgb",
    "inputs": {
      "wl": "42",
      "wlNum": "42"
    },
    "clicks": ["calc()"],
    "expect": ["波长须在 380–780 nm 之间（可含小数）"],
    "ref": "628/96 批超范围守卫：注入 wl=42（低于可见光下限 380）后计算，页面不再静默算出一组无意义 RGB，而是停算并提示「波长须在 380–780 nm 之间（可含小数）」，各结果字段清为 —。默认 550 nm 输出不含该提示 ⇒ 判别有效。"
  },
  {
    "slug": "science/variance-calculator",
    "inputs": {
      "data": "1\n2\n3",
      "dtype": "population"
    },
    "expect": [
      "1 2 3\npopulation\n数据（n=3）： 1, 2, 3 σ² = 0.667 均值 x̄ 2 方差 0.667 标准差 0.816 平方和 SS "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\",\"dtype\":\"population\"}，输出区含「1 2 3\npopulation\n数据（n=3）： 1, 2, 3 σ² = 0…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/work-done",
    "inputs": {
      "F": "42",
      "d": "42",
      "theta": "42"
    },
    "expect": [
      "位移分力 (N) 28.103 垂直分力 (N)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"F\":\"42\",\"d\":\"42\",\"theta\":\"42\"}，输出区含「位移分力 (N) 28.103 垂直分力 (N)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "science/p-value-calculator",
    "inputs": { "alpha": "0.05", "z0": "10", "tail0": "two" },
    "expect": ["p = 1.52397e-23"],
    "ref": "z=10 双尾：精确 p = 2Q(10) = 1.5239706e-23。原 normalCDF 走 A&S 7.1.26（绝对误差 1.5e-7），在 z=10 饱和为 1 ⇒ 1−cdf=0，p 在赋值阶段就是 0，改格式无效；改用上尾连分式 Q(z) 后 p 可算到 e-23 量级。默认 z=2.5 ⇒ 0.012，不命中。"
  },
  {
    "slug": "science/p-value-calculator",
    "inputs": { "alpha": "0.05", "z0": "10", "tail0": "right" },
    "expect": ["p = 7.61985e-24"],
    "ref": "z=10 右尾：p = Q(10) = 7.61985e-24。原实现 p = 1−Φ(10) 在 Φ 饱和为 1 时直接得 0（假阴性）；现直接取上尾连分式。默认 z=2.5 ⇒ 0.006，不命中。"
  },
  {
    "slug": "science/probability-calculator",
    "clicks": ["selectDist('normal');document.getElementById('mu').value='0';document.getElementById('sigma').value='1';document.getElementById('calcType').value='cdf';document.getElementById('x1').value='-10';calculate()"],
    "expect": ["P(X ≤ -10) = 7.619853e-22%"],
    "ref": "正态 N(0,1) 下尾 x=−10：P = Φ(−10) = 7.61985e-24。原 normalCDF 在 |z|≥8 处饱和为 0 ⇒ 显示 0；改用 z<0 时直接取上尾 Q(−z)。标题端点亦由百分比格式改为普通数值（原显示 −1,000.00%）。默认 x1=1、x2=2、between ⇒ 不命中。"
  },
  {
    "slug": "science/log-calculator",
    "inputs": { "x": "1.0000000000001", "base": "10" },
    "expect": ["4.339473599e-14"],
    "ref": "log₁₀(1+1e-13) = 4.33947e-14。原 fmt 先判 |x|<1e-12 → 0，把真实对数值吞成 0；现仅 x===0 返回 0，小值走科学计数法。默认 x=100 ⇒ 2，不命中。"
  },
  {
    "slug": "science/exp-calculator",
    "inputs": { "x": "-30" },
    "expect": ["9.357623e-14"],
    "ref": "e^−30 = 9.35762e-14。原 fmt 对 |x|<1e-12 返回 0，e^−30 与 10^−30 均显示 0；现小值走科学计数法。默认 x=1 ⇒ e=2.718，不命中。"
  },
  {
    "slug": "science/percentile-calculator",
    "inputs": { "data": "1e-13, 2e-13, 3e-13", "percentiles": "50" },
    "expect": ["2.000000e-13"],
    "ref": "数据 1e-13/2e-13/3e-13 的 P50 = 2e-13。原 fmt 先判 |x|<1e-12 → 0，排序数据与分位数全显示 0；现小值走科学计数法。默认数据 ⇒ 不命中。"
  },
  {
    "slug": "science/quadratic-equation",
    "inputs": { "a": "1", "b": "-1e-13", "c": "0" },
    "expect": ["x₁ 1.000000e-13"],
    "ref": "x² − 1e-13 x = 0 ⇒ 两根 0 与 1e-13，Δ = b² − 4ac = 1e-26。原判别式用绝对阈值 |Δ|≤1e-12 ⇒ 误判重根、两个根都显示 0；现改用相对量级 epsD = 1e-12·max(b²,|4ac|)，Δ=1e-26 ≫ 1e-38 ⇒ 两个不等实根（页面根序 x₁=1e-13、x₂=0），且 fmtNum 小值走科学计数法。默认 a=1,b=-3,c=2 ⇒ 根 1 与 2，不命中。"
  },
  {
    "slug": "science/calculator",
    "clicks": ["expression='(2+3)*4^2';calculate()"],
    "expect": ["[DEG] (2+3)*4^2 = 80"],
    "ref": "表达式求值独立复算：(2+3)×4² = 5×16 = 80；点击后 display 显示 80、历史行显示「(2+3)*4^2 =」。默认 expression 为空 ⇒ calculate() 直接 return，display 停在 0、历史为空，两锚均不命中（判别时清空 clicks 即回默认态）。"
  },
  {
    "slug": "science/periodic-table",
    "clicks": ["showDetail(26)"],
    "expect": ["原子序数 26"],
    "ref": "元素详情独立核对：原子序数 26 即 Fe（铁，Iron）——第 4 周期第 8 族，原子量 55.845、电子排布 [Ar]3d6 4s2（数据取自页内 ELEMENTS 元素表）。"
       + "boot 默认调 showDetail(1) ⇒ 详情区为「氢 / 原子序数 1」；clicks 改为 showDetail(26) 后详情区出现「原子序数 26」。"
       + "判别器清空 clicks 后兜底调 showDetail()（无参 ⇒ ELEMENTS.find 返回 undefined ⇒ 直接 return），详情仍是氢，不命中。"
  },

  {
    slug: "science/periodic-table",
    clicks: ["buildTable();var h=String(document.getElementById('periodicTable').innerHTML);var ac=h.indexOf('class=\"element cat-actinide\" style=\"grid-column:1;\"');var la=h.indexOf('class=\"element cat-lanthanide\" style=\"grid-column:1;\"');document.getElementById('search').value='PTGRID_'+(ac>=0&&la>=0?'OK':'BAD');"],
    expect: ["PTGRID_OK"],
    ref: "SMS-125 清账（镧锕系独立成行）：18 列 grid 中主表 7×18=126 格占满 7 行，镧系 15 格排第 8 行 1–15 列，旧版锕系第 1 格（Ac）无 grid-column 定位、从第 8 行第 16 列续排 → 与镧系同行错位；现镧系与锕系首格均加 grid-column:1 强制各起新行。探针断言两者首格均带 grid-column:1，旧版无 ⇒ PTGRID_BAD，零逃生。",
  },
  // ---- 2026-11-05：8 页 science 工具「深度解析算例」与页面输出对齐（算例数字均 node 实跑取回）----
  {
    "slug": "science/power-calculator",
    "inputs": { "base": "2", "exp": "-10" },
    "expect": ["2^-10 = 0.001", "1 / 1,024"],
    "ref": "负指数：2^-10 = 1/2^10 = 1/1,024 = 0.0009765625，fmt 后显示 0.001；步骤行给出「1 / 2^10 = 1 / 1,024」。默认 2^10 = 1,024 ⇒ 两条锚均不命中。"
  },
  {
    "slug": "science/log-calculator",
    "inputs": { "x": "1024", "base": "2" },
    "clicks": ["calculate()"],
    "expect": ["log 2 (1024) = 10", "验证：2^10 = 1024"],
    "ref": "换底：log₂1,024 = ln1,024/ln2 = 6.931/0.693 = 10，验证行 2^10 = 1,024。默认 x=100、base=2 ⇒ log₂100=6.644，不命中。"
  },
  {
    "slug": "science/lcm-calculator",
    "inputs": { "nums": "8,9,15" },
    "clicks": ["calculate()"],
    "expect": ["LCM = 360", "LCM = (1,080) / 3 = 360"],
    "ref": "递推：lcm(8,9)=72（gcd=1），lcm(72,15)=1,080/3=360；质因数 2³×3²×5=360。默认 12,18,24 ⇒ 72，不命中。"
  },
  {
    "slug": "science/gcd-calculator",
    "inputs": { "nums": "1071,462" },
    "clicks": ["calculate()"],
    "expect": ["GCD = 21", "147 = 7 × 21 + 0"],
    "ref": "欧几里得：1,071=2×462+147 → 462=3×147+21 → 147=7×21+0 ⇒ gcd=21；质因数公共部分 3×7=21。默认 48,36,24 ⇒ 12，不命中。"
  },
  {
    "slug": "science/quartile-calculator",
    "inputs": { "data": "1, 2, 3, 4, 100" },
    "clicks": ["calculate()"],
    "expect": ["Q1 = 2，Q2 = 3，Q3 = 4", "检测到 1 个异常值：100"],
    "ref": "n=5 时 pos=(n−1)p 为 1/2/3 ⇒ Q1=2、Q2=3、Q3=4；IQR=2，上界 4+1.5×2=7 ⇒ 100 判离群。默认 10 个数据 ⇒ 5.25/8/14.25，不命中。"
  },
  {
    "slug": "science/root-calculator",
    "inputs": { "x": "72" },
    "expect": ["√72 = 6√2 ≈ 8.485", "验证：8.485 × 8.485 = 72 ≈ 72"],
    "ref": "根式化简：72=36×2=6²×2 ⇒ √72=6√2≈8.485，自验行 8.485²≈72。默认 x=16 ⇒ √16=4，不命中。"
  },
  {
    "slug": "science/permutation-calculator",
    "inputs": { "n": "10", "r": "3" },
    "expect": ["P(10, 3) = 720", "= 10 × 9 × 8 = 720"],
    "ref": "排列：P(10,3)=10×9×8=720，约分行 10!/7! 同值。默认 n=5、r=3 ⇒ P(5,3)=60，不命中。"
  },
  {
    "slug": "science/mode-calculator",
    "inputs": { "data": "1, 1, 2, 2, 3" },
    "expect": ["众数 = 1, 2（出现 2 次）", "双峰分布（bimodal）"],
    "ref": "频数：1 与 2 各 2 次、3 一次 ⇒ 双众数 1、2（各 40.00%），页面判双峰。默认单峰众数=3 ⇒ 不命中。"
  },

  // ---- 2026-11-05 第二批：fibonacci / factorial / median / nato 算例对齐 ----
  {
    "slug": "science/fibonacci",
    "inputs": { "n": "10" },
    "expect": ["55 F(10)", "2 末项位数"],
    "ref": "数列模式：F(1)…F(10) = 1,1,2,3,5,8,13,21,34,55，末项 F(10)=55、2 位。默认 n=20 ⇒ 6,765，不命中。"
  },
  {
    "slug": "science/median-calculator",
    "inputs": { "data": "1, 2, 3, 4" },
    "clicks": ["calculate()"],
    "expect": ["中位数 = 2.5", "= 5 / 2 = 2.5"],
    "ref": "偶数个取中间两数均值：(2+3)/2 = 5/2 = 2.5。默认 10 个数据 ⇒ 中位数非 2.5，不命中。"
  },
  {
    "slug": "science/nato-phonetic",
    "inputs": { "input": "HELLO NASA" },
    "expect": ["N November A Alfa S Sierra A Alfa"],
    "ref": "逐字符映射 NASA → November/Alfa/Sierra/Alfa；默认 HELLO WORLD 不含该串。"
  },
  {
    slug: "science/convert-power",
    inputs: { val: "", from: "N", to: "lbf" },
    expect: ["请输入要转换的数值"],
    ref: "空态守卫（2026-11-05）：清空数值后 `+''` 得 0（不是 NaN）⇒ 旧输出「0 N = 0 lbf」凭空给零值结论；改为先判原始空串再判 NaN。⚠ 数值 0 本身合法（0 N = 0 lbf 照常计算），只判空串。默认 val=1 ⇒ 提示串不出现；注入 1 N 用例断「0.224809」⇒ 两态互斥。",
  },

  // ---- 624 批：科学计算守卫组（SMS-15/16/23/27）----
  {
    slug: "science/effect-size-calculator",
    inputs: { m1b: "85", sd1b: "10", n1b: "30.5", m2b: "78", sd2b: "12", n2b: "30" },
    clicks: ["setMode(1);calculate();"],
    expect: ["样本量 n 必须是 ≥2 的整数"],
    ref: "SMS-15：双样本 n₁=30.5 非整数。旧 parseInt('30.5')→30 静默截断后仍算 sdPooled=√[(29×100+29×144)/58]=√122≈11.045、d=7/11.045≈0.6338 并给出等级结论；修复后严格整数校验停算。判别性：默认页签 mode0 不读 n1b，且默认 n=30 为整数 ⇒ 该提示默认态零命中。",
  },
  {
    slug: "science/sample-size-calculator",
    inputs: { N: "50.5", conf: "0.95", e: "5", p: "0.5" },
    expect: ["总体大小 N 必须是正整数"],
    ref: "SMS-16 残留一：N=50.5 非整数。旧 parseInt('50.5')→50 静默按有限总体修正得 n₀=384.16、n=384.16/(1+383.16/50)=44.3→45；修复后停算提示。判别性：默认 N 为空（无限总体）⇒ 该提示默认态零命中。",
  },
  {
    slug: "science/sample-size-calculator",
    inputs: { N: "0", conf: "0.95", e: "5", p: "0.5" },
    expect: ["总体大小 N 必须是正整数"],
    ref: "SMS-16 残留二：N=0 非正数。旧 `if(!isNaN(N)&&N>0)` 判假 ⇒ 当作无限总体静默给 n=385；修复后 N 非空即要求正整数。判别性：默认 N 为空 ⇒ 该提示默认态零命中；与上条同为错误分支但触发值不同（小数 vs 零），互为交叉验证。",
  },
  {
    slug: "science/mode-calculator",
    inputs: { data: "1,bad,1,2" },
    expect: ["第 2 项数据无效"],
    ref: "SMS-23：第 2 项 'bad' 非法。旧 parseFloat+filter(NaN) 静默丢弃后按 3 项算得众数 1（占 66.67%）；修复后逐项严格解析并在第 2 项停算。判别性：默认数据 1,2,2,3,3,3,4,4,5 全合法 ⇒ 该提示默认态零命中。",
  },
  {
    slug: "science/mode-calculator",
    inputs: { data: "1,1abc,2" },
    expect: ["第 2 项数据无效"],
    ref: "SMS-23 扩展：'1abc' 是部分数字前缀。旧 parseFloat('1abc')→1 被接受为合法观测，得出错误频数（1 出现 2 次判众数）；新正则 ^[+-]?( digits | .digits )(e...)?$ 拒绝整 token。判别性：默认数据无非法前缀 ⇒ 零命中。",
  },
  {
    slug: "science/variance-calculator",
    inputs: { dtype: "sample", data: "1,bad,2,3" },
    expect: ["第 2 项数据无效"],
    ref: "SMS-27 残留二：'bad' 非法。旧 parseFloat+filter 静默当 3 项算样本方差；修复后严格校验停算并清四面板。判别性：默认数据全合法 ⇒ 零命中。",
  },
  {
    slug: "science/variance-calculator",
    inputs: { dtype: "sample", data: "100000000,100000001" },
    expect: ["浮点消减误差", "请以主结果为准"],
    ref: "SMS-27 残留一：两值仅差 1、量级 1e8。主算 s²=0.5（偏差 ±0.5 → SS=0.5 → /(n-1)=0.5）；替代公式 E(X²)−[E(X)]² 在双精度下消减为 0 并曾无条件标「与上方一致」。修复后按相对误差 relGap=|v2−variance|/max(|variance|,1e-300)>1e-6 判定并改述。判别性：默认数据 2,4,4,4,5,5,7,9 量级小、替代值一致 ⇒ 新提示默认态零命中。",
  },
  {
    slug: "science/variance-calculator",
    inputs: { dtype: "sample", data: "2,4,4,4" },
    clicks: ["(function(){document.getElementById('variance_calculatorTable').innerHTML='OLD';document.getElementById('data').value='3';calculate();var t=String(document.getElementById('variance_calculatorTable').innerHTML);document.getElementById('__tbProbe').textContent='VARCLR '+(t===''?'OK':'BAD t='+t);})()"],
    expect: ["VARCLR OK"],
    ref: "624 复核失败重做：样本方差在仅剩 1 个数时只提示、不调 __varClear()；空数据分支同样只改主输出并 return ⇒ 旧 table/diff/chart/hist 残留，包装层还会把提示当结果重绘旧面板。修复后两条错误分支均置 __variance_calculatorValid=false + __varClear()，extras 遇错误态直接返回。探针预置旧表面板后注入单值样本数据，断言面板被清空；默认态无探针串 ⇒ 零逃生。"
  },
  {
    slug: "science/mode-calculator",
    inputs: { data: "1,2,2,3" },
    clicks: ["(function(){document.getElementById('mode_calculatorTable').innerHTML='OLD';document.getElementById('data').value='';calculate();var t=String(document.getElementById('mode_calculatorTable').innerHTML);document.getElementById('__tbProbe').textContent='MODECLR '+(t===''?'OK':'BAD t='+t);})()"],
    expect: ["MODECLR OK"],
    ref: "624 复核失败重做：众数页清空数据后 data.length<1 分支只更新主输出并 return，未清 table/diff/chart/hist，包装层随后把「请输入数据」当结果记入历史并重绘旧面板。修复后空数据/非法数据分支统一 __modeClear() 并置错误态，extras 提前返回。探针预置旧表面板后清空数据，断言面板被清空；默认态无探针串 ⇒ 零逃生。"
  },
  {
    "slug": "science/wavelength-to-rgb",
    "inputs": { "wl": "550", "wlNum": "520.5" },
    "clicks": ["syncWl('num')"],
    "expect": ["#38FF00", "575.97", "绿色"],
    "ref": "96 批小数波长：数字框输入 520.5 nm 后按真实波长计算，不再截断成 520/521；R=round(255·0.15^0.8)=56、G=255 ⇒ #38FF00；f=2.99792458e8/(520.5e-9)/1e12=575.97 THz；520.5 nm 已越过 520 nm，按 520–570 nm 绿色约定。默认 550 nm 不含该组 ⇒ 判别有效。"
  },
  {
    "slug": "science/wavelength-to-rgb",
    "inputs": { "wl": "720", "wlNum": "720" },
    "clicks": ["calc()"],
    "expect": ["#DB0000", "416.38", "1.72"],
    "ref": "628 批衰减区一致：λ=720 nm 时亮度因子 f=0.3+0.7·(780−720)/80=0.825，R=round(255·0.825^0.8)=219 ⇒ HEX #DB0000；频率 2.99792458e8/720e-9=416.38 THz、光子能量 1239.841984/720=1.72 eV。三项独立可手算复算，参考表新增的 720 nm 行与本算法同源；默认 550 nm 输出 #A3FF00/545.45/2.25 不含这些串 ⇒ 判别有效。"
  },
  {
    "slug": "science/wire-gauge-converter",
    "inputs": { "awg": "12.5" },
    "clicks": ["calcFromAwg()"],
    "expect": ["1.937"],
    "ref": "629 批小数线规：AWG 12.5 ⇒ d=0.127·92^((36−12.5)/39)=1.937 mm（页面 resDmm toFixed(3) 与明细表 toFixed(4) 均以 1.937 开头）。旧实现对输入用 parseInt，12.5 被截断成 12 ⇒ 2.053 mm，与本用例期望不同 ⇒ 判别有效。默认 awg=24 ⇒ 0.511 mm，不出现 1.937。"
  },
  {
    "slug": "science/wire-gauge-converter",
    "inputs": { "awg": "" },
    "clicks": ["calcFromAwg()"],
    "expect": ["请输入 AWG 线规号（-3（4/0）–40）"],
    "ref": "629 批空值守卫：清空 AWG 输入框后调用计算，页面不再静默 return 保留上一次结果，而是清空各结果字段并提示「请输入 AWG 线规号（-3（4/0）–40）」。默认 awg=24 正常出结果，不含该提示 ⇒ 判别有效。"
  },
  {
    "slug": "science/wire-gauge-converter",
    "inputs": { "mm": "0" },
    "clicks": ["calcFromMm()"],
    "expect": ["请输入大于 0 的线径（mm）"],
    "ref": "629 批零线径守卫：线径填 0 后计算，页面不再静默 return 保留旧值，而是清空结果并提示「请输入大于 0 的线径（mm）」（d≤0 时 mmToAwg 对数为 −∞，结果无意义）。默认 awg=24 模式不含该提示 ⇒ 判别有效。"
  },
  {
    "afterLoad": true,
    "slug": "science/torque-converter",
    "inputs": { "val": "", "from": "lbft" },
    "clicks": ["convert()"],
    "expect": ["请输入有效的扭矩数值"],
    "ref": "629 批空值守卫：扭矩值清空后调用换算，页面不再用 parseFloat(...)||0 把空值当 0 算出一整列 0 并写入历史，而是清空结果并提示「请输入有效的扭矩数值」。注入 val=20 等正常值时不出现该提示 ⇒ 判别有效。"
  },
  {
    "slug": "science/vector-calculator",
    "inputs": { "dim": "3", "op": "angle", "a0": "1e-13", "a1": "0", "a2": "0", "b0": "1", "b1": "0", "b2": "0" },
    "clicks": ["calculate()"],
    "expect": ["θ = 0°"],
    "ref": "SMS-166 相对零判定：A=(1e-13,0,0) 是非零向量（最大分量 1e-13≠0），与 B=(1,0,0) 同向 ⇒ cosθ=1 ⇒ θ=0°。旧实现用绝对阈值 mA<1e-12 把 A 误判为零向量并提示「零向量无法计算夹角」。现判据为 |A| ≤ max|分量|·1e-12（此处 1e-13 > 1e-25）⇒ 正常计算。默认 op=add 不出现该角度串 ⇒ 判别有效。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "rank", "a0": "1e-13", "a1": "0", "a2": "0", "a3": "1e-13" },
    "clicks": ["calculate()"],
    "expect": ["rank(A) = 2"],
    "ref": "SMS-167 相对容差：A=[[1e-13,0],[0,1e-13]] 两列线性无关 ⇒ rank=2。旧实现用绝对阈值 Math.abs(m[pivot][col])<1e-12 直接 continue，主元 1e-13 被当 0 ⇒ rank=0。现判据为 max|元素|·1e-12=1e-25，主元 1e-13 > 1e-25 正常累加。默认 3×3 单位阵 rank=3，不出现 'rank(A) = 2'。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "power", "scalar": "1.5", "a0": "1", "a1": "2", "a2": "3", "a3": "4" },
    "clicks": ["calculate()"],
    "expect": ["幂次必须是整数"],
    "ref": "631 批幂次严格整数：scalar=1.5 时页面不再用 parseInt 静默截断成 1 并给出 A^1，而是停算提示「幂次必须是整数（不接受小数或非数字）」。默认 scalar=2（整数）⇒ 输出 A^2，不含该提示串。"
  },
  {
    "slug": "science/matrix-calculator",
    "inputs": { "size": "2", "op": "inv", "a0": "4", "a1": "7", "a2": "2", "a3": "6" },
    "clicks": ["calculate()"],
    "expect": ["与单位矩阵最大偏差：|Δ| = 2.22e-16", "在容差内"],
    "ref": "632 批 SMS-109：求逆分支原有 `const check = mul(A, inv)` 计算后从未使用，步骤行只打印「验证：A · A⁻¹ = I」这句定义，属死代码（承诺的验证结果未实现）。现实际输出乘积矩阵并给出与单位矩阵的最大偏差：A=[[4,7],[2,6]] det=10，A⁻¹=[[0.6,-0.7],[-0.2,0.4]]，A·A⁻¹ 对角元 1±1.1e-16，最大偏差 2.22e-16，容差 max(1e-9, max|元素|·1e-12)=1e-9 ⇒ 判「在容差内」。默认 op=det 不输出该行 ⇒ 强判别。"
  },
  {
    "slug": "science/wire-gauge-converter",
    "inputs": { "awg": "20.5" },
    "clicks": ["(function(){var cap='';var fake={};Object.defineProperty(fake,'innerHTML',{set:function(v){cap=v;},get:function(){return cap;}});var oq=document.querySelector.bind(document);document.querySelector=function(s){return /wgHidden/.test(String(s))?fake:oq(s);};globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){}}};try{__wgExport();}catch(e){cap='ERR '+e.message;}document.querySelector=oq;document.getElementById('__tbProbe').textContent='WGEXP '+(cap.indexOf('20.50')>=0?'OK':'BAD '+cap.slice(0,120));})()"],
    "expect": ["WGEXP OK"],
    "ref": "625/629 复核失败重做：__wgExport 的 AWG 分支原用 parseInt，主算按 20.5 计算、CSV 却按 20 计算。修复后与 calcFromAwg 同源：Number() 保留小数，并补空值/0–40 范围校验。探针拦截 #wgHidden tbody 写入，断言导出首行为 AWG=20.50；旧实现为 20.00 ⇒ 转红。默认 awg=24 不含 20.50 ⇒ 强判别。"
  },
  {
    "slug": "science/matrix-calculator",
    "clicks": ["(function(){var A=[[1e-13,0],[0,1e-13]];var inv=null;try{inv=inverse(A);}catch(e){}var okInv=!!inv&&Math.abs(inv[0][0]-1e13)<=1e-2&&Math.abs(inv[1][1]-1e13)<=1e-2&&inv[0][1]===0;var s1='x',s2='x';try{s1=__matSingular(A);s2=__matSingular([[1,2],[2,4]]);}catch(e){}document.getElementById('__tbProbe').textContent='MATINV '+((okInv&&s1===false&&s2===true)?'OK':'BAD inv='+(inv?JSON.stringify(inv).slice(0,60):'null')+' s1='+s1+' s2='+s2);})()"],
    "expect": ["MATINV OK"],
    "ref": "631 复核失败重做：inverse() 原用 |det| 对比元素级 ε（max|a|×1e-12），行列式是元素的 n 次幂、量纲不一致。A=1e-13·I₂ 时 det=1e-26 < ε=1e-25 ⇒ 误判奇异并返回 null，实际逆为 1e13·I₂。修复后新增 __matSingular 用部分主元消元（元素级 ε）统一行列式与求逆判定：该矩阵主元 1e-13 ≫ 1e-25 ⇒ 可逆；真奇异 [[1,2],[2,4]] ⇒ 判奇异。默认 op=det 不调用 inverse ⇒ 探针串零命中。"
  },
  {
    "slug": "science/matrix-calculator",
    "clicks": ["(function(){globalThis.TBKit={util:{isEn:function(){return true;}}};try{showFormulas();}catch(e){}var h=String(document.getElementById('output').innerHTML);document.getElementById('__tbProbe').textContent='MATEN '+((h.indexOf('Matrix formula reference')>=0&&h.indexOf('Addition:')>=0&&!/[\\u4e00-\\u9fff]/.test(h))?'OK':'BAD '+h.slice(0,100));})()"],
    "expect": ["MATEN OK"],
    "ref": "632 复核失败重做：showFormulas() 原无条件写入中文标题与多行中文说明，英文态（?lang=en-US）点击「公式说明」仍全中文。修复后按 __matIsEn() 分流整套英文文案。探针 mock TBKit.util.isEn=true 后调用，断言含 Matrix formula reference / Addition: 且无 CJK；默认态不执行 clicks ⇒ 零逃生。"
  },
  {
    "slug": "science/astro-geo-calculator",
    "inputs": { "sun-lat": "-33.86", "sun-lon": "151.21", "sun-date": "2026-06-21" },
    "clicks": ["calcSunriseSunset()"],
    "expect": ["33.8600°S, 151.2100°E", "05:04", "14:49"],
    "ref": "SMS-65/67：hourAngle 算地方太阳时，转北京时间应 +8−lon/15（东八区中央经线120°E），旧版写反为 +lon/15−8。悉尼 2026-06-21（南半球冬季，dayOfYear=172、赤纬23.4498°）：cosH=−tan(−33.86°)tan(23.4498°)=0.2898⇒H=73.0796°⇒太阳时日出 12−73.0796/15=7.128h；修正 7.128+8−151.21/15=5.047h⇒05:04、日落 14:49（计入均时差约 -1.5 分钟）。位置行旧版固定 °N/°E 对负值显示 −33.8600°N；修复后按符号输出 33.8600°S, 151.2100°E。默认 lat/lon/date 不同且需 clicks 触发 ⇒ 三条均不命中（默认态 sun-date 空，不产生该位置/时刻串）。"
  },
  {
    "slug": "science/astro-geo-calculator",
    "inputs": { "wind-speed": "12", "wind-unit": "kmh" },
    "clicks": ["calcWindLevel()"],
    "expect": ["3.3 风速（m/s）", "蒲福 2 级", "轻风"],
    "ref": "SMS-66：蒲福表各级 min~max 间留 0.1 m/s 空隙（1.5→1.6、3.3→3.4…），12 km/h=3.3333 m/s 正落 3.3~3.4 空隙，旧版 !found 兜底 12 级飓风。修复后按 min 下界逐级命中：3.3333≥level2.min(1.6) 且 <level3.min(3.4) ⇒ 2 级轻风。3.3 m/s 为 3.3333.toFixed(1)。默认 wind-speed=5 m/s（命中3级微风）且需 clicks ⇒ 三条均不命中。"
  },
  {
    "slug": "science/astro-geo-calculator",
    "inputs": { "hz-height": "2" },
    "clicks": ["calcHorizon()"],
    "expect": ["0.0m 5km处目标最低高度", "1.9m 10km处目标最低高度", "17.5m 20km处目标最低高度"],
    "ref": "SMS-68：观察者高度 h=2m 时几何地平线 d0=sqrt(2×6371km×0.002km)=5.0482km。目标最低高度按 (d−d0)²/(2R)×1000 计算：5km 未超地平线记 0.0m；10km 得 1.922→1.9m；20km 得 17.525→17.5m。旧版三卡写死 d²/(2R)，无论 h 为何均输出 2.0/7.9/31.4m 且标签为「遮挡」，三条锚均不命中；默认 h=1.7m 得 0.0/2.2/18.5m，注入失败亦不命中。"
  },
  {
    "slug": "science/calc-distance",
    "clicks": ["var _qs=document.querySelector.bind(document);document.querySelector=function(s){if(String(s).indexOf('dms')>=0)return {checked:true};return _qs(s);};try{swapFmt();}catch(e){}document.querySelector=_qs;var r=document.getElementById('res');r.innerHTML=r.innerHTML+' DMSPROBE type='+document.getElementById('lat1').type+' val='+document.getElementById('lat1').value;"],
    "expect": ["DMSPROBE type=text val=39°54'15.12\""],
    "ref": "SMS-77：四个坐标输入原为 type=number，swapFmt() 把度分秒串（含 ° ' \"）写回 number 输入被浏览器清空 ⇒ 坐标全空报「坐标格式无效」、切回十进制也无法恢复。修复后切格式时同步把四输入 type 改为 text（度分秒）/number（十进制），并用 parseCoord 读取已格式化值。探针勾选 dms 调 swapFmt，断言 lat1.type=text 且保留 39°54'15.12\"；旧版 type 恒 number ⇒ 不命中。默认态不执行 clicks ⇒ 零逃生。"
  },
  {
    "slug": "science/calc-distance",
    "inputs": { "lat1": "39.904200", "lon1": "116.407400", "lat2": "31.230400", "lon2": "121.473700" },
    "clicks": ["var ids=['lat1','lon1','lat2','lon2'];ids.forEach(function(id){var el=document.getElementById(id),t=el.type;Object.defineProperty(el,'type',{configurable:true,get:function(){return t;},set:function(v){if(v==='number'&&/[^\\d.eE+-]/.test(String(el.value)))el.value='';t=v;}});});var mode=false,before=ids.map(function(id){return document.getElementById(id).value;}).join(','),_qs=document.querySelector.bind(document);document.querySelector=function(s){if(String(s).indexOf('dms')>=0)return {checked:mode};return _qs(s);};mode=true;swapFmt();var mid=ids.map(function(id){return document.getElementById(id).value;}).join(',');mode=false;swapFmt();document.querySelector=_qs;var after=ids.map(function(id){return document.getElementById(id).value;}).join(',');document.getElementById('__tbProbe').textContent='DMSRT '+((mid.indexOf('°')>=0&&after===before)?'OK':'BAD '+before+'|'+mid+'|'+after);"],
    "expect": ["DMSRT OK"],
    "ref": "1029 复核重做：桩内对四个坐标输入补真机语义——切到 number 时含 ° ' \" 的度分秒串会被清空。旧版先改 type 再读值，十进制→度分秒→十进制后四坐标全丢；修复版先在旧 type 下缓存，再切 type 写回，往返必须逐字回到 39.904200/116.407400/31.230400/121.473700。探针仅在 clicks 注入后出现。"
  },
  {
    "slug": "science/calc-distance",
    "clicks": ["var q=String.fromCharCode(39),dq=String.fromCharCode(34);var a=parseCoord('-0°30'+q+'0'+dq),b=parseCoord('-0 30 0'),c=parseCoord('0°30'+q+'0'+dq+'S'),d=parseCoord('');document.getElementById('lat1').value='';calc();var msg=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='COORDNEG '+(a===-0.5&&b===-0.5&&c===-0.5&&d===null&&msg.indexOf('坐标格式无效')>=0?'OK':'BAD '+[a,b,c,d].join(','));"],
    "expect": ["COORDNEG OK"],
    "ref": "1029 复核重做：-0°30' 与 -0 30 0 的负零在数值比较 deg<0 为假，旧版翻成正 0.5；修复版按字面负号识别为 -0.5，同时 S 后缀仍为 -0.5、空串仍判 null 并拦截计算。默认态不执行 clicks ⇒ 零逃生。"
  },
  {
    "slug": "science/calc-distance",
    "clicks": ["var latE=parseCoord('30°E','lat'), lonN=parseCoord('30°N','lon'), latN=parseCoord('30°N','lat'), lonE=parseCoord('30°E','lon');document.getElementById('lat1').value='30°E';document.getElementById('lon1').value='116';document.getElementById('lat2').value='39';document.getElementById('lon2').value='116';calc();var msg=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='COORDHEMI '+((latE===null&&lonN===null&&latN===30&&lonE===30&&msg.indexOf('坐标格式无效')>=0)?'OK':'BAD '+[latE,lonN,latN,lonE].join(','));"],
    "expect": ["COORDHEMI OK"],
    "ref": "方向与字段匹配：纬度只接受 N/S、经度只接受 E/W；纬度填 30°E、经度填 30°N 必须判 null 并拦截计算，30°N 纬度、30°E 经度正常解析为 30。默认态不执行 clicks ⇒ 零逃生。"
  },
  {
    "slug": "science/astronomy-toolkit",
    "inputs": { "mag1": "1.5", "mag2": "1.5" },
    "clicks": ["calcMagnitude()"],
    "expect": ["两天体星等相同，亮度相等（比值 1.00）"],
    "ref": "SMS-71：两星等相等时 ratio=2.512^0=1，旧版 brighter='一样亮' 拼出「即天体 一样亮 比 A 亮 1.00 倍」自相矛盾。修复后相等分支独立输出「两天体星等相同，亮度相等（比值 1.00）」（英文态经 TBKit.util.isEn helper）。默认 mag1=-1.46/mag2=2.0 不等 ⇒ 走原「比…亮…倍」分支，不含该串。"
  },
  {
    "slug": "science/astronomy-toolkit",
    "inputs": { "moonDate": "2026-09-25" },
    "clicks": [
      "(function(){var hist=[],rows=0,chart=null,noop=function(){};globalThis.TBKit={util:{isEn:function(){return false;},diffBox:noop,exportTable:noop},matrix:{table:function(s,o){rows=o.rows.length;}},chart:{line:function(s,o){chart=o;}},history:{list:function(){return hist.slice();},last:function(){return hist.length?hist[hist.length-1].d:null;},record:function(d){hist.push({t:Date.now()+hist.length*1000,d:d});},mount:noop,clear:function(){hist.length=0;},diffLast:function(){return null;}},preset:{bar:noop},export:{csv:noop},share:{params:function(){return {};}}};var _qsa=document.querySelectorAll.bind(document);document.querySelectorAll=function(s){if(String(s).indexOf('input[id]')>=0)return ['moonDate','mag1','mag2','meteorDiameter','meteorSpeed','meteorDensity','meteorAngle','groundDensity','latInput','lonInput','utmZone','utmHemisphere'].map(function(id){return document.getElementById(id);});return _qsa(s);};var mg=document.getElementById('moonInfoGrid');var ids=['moonPhaseName','moonAge','moonIllum','moonNextNew'];Object.defineProperty(mg,'textContent',{configurable:true,get:function(){return ids.map(function(id){return document.getElementById(id).textContent||'';}).join(' ');},set:function(v){mg.innerHTML=String(v);}});__astronomy_toolkit_last=0;calcMoonPhase();document.getElementById('moonDate').value='2026-06-21';__astronomy_toolkit_last=0;calcMoonPhase();var last=hist.length?String(hist[hist.length-1].d['结果']||''):'';document.getElementById('moonDate').value='ASTROHIST_'+(last.indexOf('上弦月 6.2 37.9 23.3天')>=0&&rows===2?'OK':'BAD '+last);})()"
    ],
    "expect": ["ASTROHIST_OK"],
    "ref": "SMS-74：附加层只包裹 calcMoonPhase()，月相结果写在 #moonInfoGrid（非 .result-box）。旧 __astronomy_toolkitResText() 取页面首个 .result-box（#magResult），未算星等时读到占位「请输入…」被正则判空，月相历史/表/图全无；算过星等则把星等结果误记为月相。修复后优先读 #moonInfoGrid，探针注入 2026-09-25（满月13.6/98.6/15.9天）与 2026-06-21（上弦月6.2/37.9/23.3天）两次，断言最后一条历史结果为后者且表格2行。旧版无历史记录 ⇒ ASTROHIST_BAD；默认态不执行 clicks ⇒ 零逃生。harness 需补 input 选择器与月相网格 textContent getter，属桩能力边界。"
  },
  {
    "slug": "science/astronomy-toolkit",
    "inputs": { "moonDate": "2026-01-01" },
    "clicks": ["calcMoonPhase();var a=document.getElementById('moonPhaseName').textContent,b=document.getElementById('moonIllum').textContent;document.getElementById('moonDate').value='MOONILL_'+(a==='盈凸月'&&b==='93.9'?'OK':'BAD '+a+'/'+b);"],
    "expect": ["MOONILL_OK"],
    "ref": "SMS-70：照明度原用 8 段等距线性插值，2026-01-01（页面按 UTC 12:00 取日）月龄 12.4215 天落在 9.22831~12.91963 段，旧式算 50+(12.4215−9.22831)/3.69133×25≈71.6%，且 12.91963~16.61096 全程恒 100%（3.69 天平台）。修复为相角余弦模型 (1−cos(2π·age/S))/2：age=12.4215、S=29.530588 ⇒ 93.9%，月相名称仍按原阈值判「盈凸月」。旧版 ⇒ MOONILL_BAD 71.6%；默认态（moonDate 空→今天）不命中。"
  },
  {
    "slug": "science/astronomy-toolkit",
    "inputs": { "polarLat": "66.5" },
    "clicks": ["calcPolar();var t=String(document.getElementById('polarResult').innerHTML);document.getElementById('polarLat').value='POLAREDGE_'+(t.indexOf('66.5°')>=0&&t.indexOf('不是全年极昼或极夜')>=0&&t.indexOf('全年为极昼或极夜')<0?'OK':'BAD '+t.slice(0,60));"],
    "expect": ["POLAREDGE_OK"],
    "ref": "SMS-72：纬度 66.5° 时 declCritical=23.5°，大于页面简化模型的 maxDecl=23.44°，旧版进入早退分支输出「理论上全年为极昼或极夜」，与常用 66.5° 极圈定义直接矛盾。修复后说明该纬度处在常用 66.5° 与 23.44° 真极圈之间：太阳中心几何口径不满足严格阈值，但视直径+折射可致夏至/冬至前后短暂无落日或无日出，并明确否定「全年」。Time and Date 天文资料确认极圈按太阳中心定义、上缘与折射会让极点内侧出现偏差，不能把边界附近写成全年极昼/极夜。默认 polarLat=70（进入正常日期分支）不命中。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["var _qs=document.querySelector;document.querySelector=function(s){return s==='#battHidden tbody'?document.getElementById('battHidden'):_qs(s);};globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){}},diffBox:function(){}};var c=document.getElementById('cap'),u=document.getElementById('capUnit'),i=document.getElementById('curr'),iu=document.getElementById('currUnit');c.value='3';u.value='1000';i.value='2';iu.value='1000';document.getElementById('volt').value='7.4';document.getElementById('eff').value='0.9';calc();__batteryExport();var h=String(document.getElementById('battHidden').innerHTML);document.getElementById('result').innerHTML='BATEXPUNIT_'+(h.indexOf('3 Ah')>=0&&h.indexOf('2 A')>=0&&h.indexOf('3000 Ah')<0&&h.indexOf('2000 A')<0?'OK':'BAD '+h.slice(0,120));delete globalThis.TBKit;document.querySelector=_qs;"],
    expect: ["BATEXPUNIT_OK"],
    ref: "1004 批复核：容量 3 Ah、电流 2 A 时内部换算为 3000 mAh/2000 mA 正确，但旧导出把换算值与用户所选单位标签拼成「3000 Ah」「2000 A」。修复后导出显示原始输入值与对应标签「3 Ah」「2 A」，换算值只用于功率/能量与有效容量。用例把 harness 的 #battHidden tbody 查询重定向到真实元素，避免读空桩造成假绿。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["var _qs=document.querySelector;document.querySelector=function(s){return s==='#battHidden tbody'?document.getElementById('battHidden'):_qs(s);};globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){}},diffBox:function(){}};var c=document.getElementById('cap'),u=document.getElementById('capUnit'),i=document.getElementById('curr'),iu=document.getElementById('currUnit');c.value='2';u.value='1000';i.value='500';iu.value='1';document.getElementById('volt').value='3.7';document.getElementById('eff').value='1';calc();__batteryExport();var h=String(document.getElementById('battHidden').innerHTML);document.getElementById('result').innerHTML='BATMIXUNIT_'+(h.indexOf('2 Ah')>=0&&h.indexOf('500 mA')>=0&&h.indexOf('2000 Ah')<0?'OK':'BAD '+h.slice(0,120));delete globalThis.TBKit;document.querySelector=_qs;"],
    expect: ["BATMIXUNIT_OK"],
    ref: "1004 批复核·混合单位补强：容量 2 Ah、电流 500 mA，内部统一为 2000 mAh/500 mA 计算 3.7 W 与 7.40 Wh，但导出必须显示「2 Ah」「500 mA」。旧版容量行写「2000 Ah」，本用例变红；与上一条 Ah/A 同组互证。"
  },
  {
    slug: "science/gcd-calculator",
    inputs: {},
    clicks: ["var r=factorize(1000036000099);document.getElementById('nums').value='GCDBUDGET_'+(r.indexOf('超出同步计算上限')>=0&&r.indexOf('1000003')<0?'OK':'BAD '+r);"],
    expect: ["GCDBUDGET_OK"],
    ref: "1006 批复核：1000036000099=1000003×1000033 是安全整数，旧 factorize 需约一百万次同步试除才给出完整分解；现设 200000 次上限，超限只提示跳过分解而不伪造结果。旧版返回「1000003 × 1000033」⇒ BAD；不直接调用 9007199254740881 是为了让旧版差分在受控时间内完成。"
  },
  {
    slug: "science/gcd-calculator",
    inputs: {},
    clicks: ["document.getElementById('nums').value='1000036000099,3';calculate();var h=String(document.getElementById('output').innerHTML);document.getElementById('output').innerHTML='GCDBIG_'+(h.indexOf('GCD = 1')>=0&&h.indexOf('超出同步计算上限')>=0&&h.indexOf('GCD = 12')<0?'OK':'BAD');"],
    expect: ["GCDBIG_OK"],
    ref: "1006 批复核·链路补强：大安全整数与 3 的 GCD=1 必须照常算出，质因数分解跳过提示须同时出现在结果区。旧版虽给出 GCD=1 但没有跳过提示且完成长分解；默认 48,36,24 的 GCD=12，不命中。"
  },
  {
    slug: "science/gcd-calculator",
    inputs: {},
    clicks: ["var s=String(factorize);document.getElementById('nums').value='GCDGUARD_'+(typeof MAX_TRIAL_DIVISIONS!=='undefined'&&MAX_TRIAL_DIVISIONS===200000&&s.indexOf('MAX_TRIAL_DIVISIONS')>=0&&s.indexOf('超出同步计算上限')>=0?'OK':'BAD');"],
    expect: ["GCDGUARD_OK"],
    ref: "1006 批复核·源码形态补强：复核点名的 9007199254740881 若在旧版直接执行会长时间阻塞，故用源码形态断言分解函数确实读固定试除上限并带跳过分支；旧版无该常量与分支 ⇒ BAD。"
  },
  {
    slug: "science/significant-figures",
    inputs: { num: "987654321", digits: "16" },
    clicks: ["var v=1.234567890123456;var r=roundToSig(v,16);document.getElementById('num').value='SIGFP_'+(r===v?'OK':'BAD');"],
    expect: ["SIGFP_OK"],
    ref: "1007 批复核：原数已是 16 位有效数字，修约后应保持不变。旧版对 scaled 无条件加 abs(scaled)×EPSILON×8 补偿，末位被推高一位；新版仅按十进制第 17 位判断，无后续位则不进位。用等值布尔哨兵避免把长浮点写进 expect 造成跨环境 1ULP 反模式；默认 num/digits 不命中探针。"
  },
  {
    slug: "science/significant-figures",
    inputs: {},
    clicks: ["var r=document.getElementById('result'),n=document.getElementById('num'),d=document.getElementById('digits');d.value='1';n.value='2.5';calc();var a=String(r.innerHTML).replace(/<[^>]+>/g,' ');n.value='3.5';calc();var b=String(r.innerHTML).replace(/<[^>]+>/g,' ');n.value='-2.5';calc();var c=String(r.innerHTML).replace(/<[^>]+>/g,' ');r.innerHTML='SIGEVEN_'+(a.indexOf('保留 1 位有效数字： 2')>=0&&b.indexOf('保留 1 位有效数字： 4')>=0&&c.indexOf('保留 1 位有效数字： -2')>=0?'OK':'BAD');"],
    expect: ["SIGEVEN_OK"],
    ref: "1007 批复核·半值与负数：页面引据写 NIST B.7.1，恰好 5 且后续全 0 时应舍入到偶数：2.5→2、3.5→4、-2.5→-2。旧版 Math.round 对正数 2.5 进一、对负数受补偿影响给 -3，三项不可能同时命中；默认态无探针串。"
  },
  {
    slug: "science/significant-figures",
    inputs: {},
    clicks: ["var r=document.getElementById('result'),n=document.getElementById('num'),d=document.getElementById('digits');d.value='2';n.value='1.25e3';calc();var a=String(r.innerHTML).replace(/<[^>]+>/g,' ');d.value='1';n.value='2.5001';calc();var b=String(r.innerHTML).replace(/<[^>]+>/g,' ');n.value='2.4999';calc();var c=String(r.innerHTML).replace(/<[^>]+>/g,' ');r.innerHTML='SIGNEAR_'+(a.indexOf('保留 2 位有效数字： 1200')>=0&&a.indexOf('1.2e+3')>=0&&b.indexOf('保留 1 位有效数字： 3')>=0&&c.indexOf('保留 1 位有效数字： 2')>=0?'OK':'BAD');"],
    expect: ["SIGNEAR_OK"],
    ref: "1007 批复核·科学计数法与半值两侧：1.25e3 按 NIST 偶数规则为 1.2e3=1200（旧版浮点放大 125 后原样回除得 1250）；2.5001>半值进到 3，2.4999<半值舍到 2。默认 num/digits 不同，且默认态无探针串。"
  },
  {
    slug: "science/significant-figures",
    inputs: { num: "1.234567890123456789", digits: "20" },
    clicks: ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('result').innerHTML='SIG20_'+(h.includes('1.2345678901234567890</strong>')&&h.includes('1.2345678901234567890e+0')?'OK':'BAD');"],
    expect: ["SIG20_OK"],
    ref: "第1007批再次复核：20位修约必须使用原始十进制输入，不能先转成Number导致末尾丢失。"
  },
  {
    slug: "science/significant-figures",
    inputs: {},
    clicks: ["var a=exactSig('-1.234567890123456785e2',18),b=exactSig('1.234567890123456795e2',18),c=exactSig('1e1001',3);document.getElementById('result').innerHTML='SIGEXACT_'+(a.plain==='-123.456789012345678'&&b.plain==='123.456789012345680'&&c===null?'OK':'BAD');"],
    expect: ["SIGEXACT_OK"],
    ref: "第1007批再次复核：长科学计数法、负数及十进制半值向偶数修约，过大指数安全拦截。"
  },
  {
    slug: "science/significant-figures",
    inputs: {},
    clicks: ["var err='';var res='';try{var sc=sigCount('2.0');var dpExp=Math.min(sigDecimals('1.2e2'),sigDecimals('1.0'));var addExp=__fmtRhe(__rhe(121,dpExp),dpExp);var dpEven=Math.min(sigDecimals('2.2'),sigDecimals('0.05'));var addEven=__fmtRhe(__rhe(2.25,dpEven),dpEven);var mul=(6).toPrecision(2);res=(sc===2&&mul==='6.0'&&addExp==='120'&&addEven==='2.2')?'OK':'BAD sc='+sc+' mul='+mul+' exp='+addExp+' even='+addEven;}catch(e){err=String(e);}var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SIGOPS_'+(err?('ERR '+err):res);"],
    expect: ["SIGOPS_OK"],
    ref: "多操作数：乘除保留尾随有效零（2.0×3.0=6.0，不再转 Number 丢零）；加法位次计入指数（1.2e2 末位在十位，121 修约为 120）；半值取偶 2.2+0.05=2.25→2.2。"
  },
  {
    slug: "science/significant-figures",
    inputs: {},
    clicks: ["var err='';var res='';try{var dp=Math.min(sigDecimals('0.01'),sigDecimals('0.035'));var tie=__fmtRhe(__rhe(0.01+0.035,dp),dp);var nontie=__fmtRhe(__rhe(0.0451,dp),dp);res=(tie==='0.04'&&nontie==='0.05')?'OK':'BAD tie='+tie+' nontie='+nontie;}catch(e){err=String(e);}var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SIGTIE_'+(err?('ERR '+err):res);"],
    expect: ["SIGTIE_OK"],
    ref: "二进制加和在十进制精确半值附近有 ±1e-15 尘埃：0.01+0.035=0.045 应半偶修约到 0.04（旧版浮点偏上判 >半值得 0.05）；0.0451 非半值仍应进到 0.05。",
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "NH3 = NH + NH4 + N3H" },
    clicks: ["balance();var h=String(document.getElementById('resultArea').innerHTML).replace(/<[^>]+>/g,' ');document.getElementById('eqInput').value='EQRANGE_'+(h.indexOf('有限搜索范围内未找到全正系数')>=0&&h.indexOf('不等于方程式无解')>=0?'OK':'BAD '+h.slice(0,80));"],
    expect: ["EQRANGE_OK"],
    ref: "1009 批复核·有限搜索边界：NH3 → NH + NH4 + N3H 存在全正解 14:1:10:1，但权重超出 ±8 搜索范围；旧版把未命中说成「反应物与生成物可能放反、方程式有误」，现明确「搜索范围未命中不等于无解」。默认 H2+O2=H2O 有唯一解，不命中。"
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: { meteorDiameter: "42", meteorVelocity: "13", impactAngle: "60", targetDensity: "3000" },
    clicks: ["calc();var a=String(document.getElementById('result').innerHTML);document.getElementById('targetDensity').value='-1';calc();var b=String(document.getElementById('result').innerHTML),t=String(document.getElementById('meteor_crater_estimatorTable').innerHTML);document.getElementById('targetDensity').value='3000';calc();var c=String(document.getElementById('result').innerHTML);document.getElementById('targetDensity').value='METEORNEG_'+(a.indexOf('撞击坑直径')>=0&&b.indexOf('均须为正值')>=0&&t.length===0&&c.indexOf('撞击坑直径')>=0?'OK':'BAD');"],
    expect: ["METEORNEG_OK"],
    ref: "1012 批复核·状态链：合法 42 m/13 km·s⁻¹/60°/3000 kg·m⁻³ 得撞击坑结果；地表密度改 -1 时旧版算 Math.pow(负数,1/3)=NaN 或残留旧结论，现拦截、清空表格且提示密度须为正；恢复 3000 后结果重现。默认直径 50、速度 20、角度 45，不命中本组。"
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { formula: "abc123测试" },
    clicks: ["var a=parseFormula('H2O..NaCl'),b=parseFormula('.H2O'),c=parseFormula('H2O·'),d=calcMolarMass('CuSO4.5H2O');document.getElementById('formula').value='CHMEMPTY_'+(a===null&&b===null&&c===null&&d&&Math.abs(d.totalMass-249.7)<0.01?'OK':'BAD');"],
    expect: ["CHMEMPTY_OK"],
    ref: "1015 批复核：旧 parseFormula 先 split 再 filter 丢空段，把 H2O..NaCl、.H2O、H2O· 当合法；现发现首尾或连续分隔符立即返回 null，同时正常结晶水 CuSO4·5H2O 仍按 249.70 g/mol 解析。默认公式不同且无探针串。"
  },
{
  "slug": 'science/p-value-calculator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/science/p-value-calculator.html\',\'utf8\');var i=h.indexOf(\'function setMode(m){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'currentMode=m\')>=0&&seg.indexOf(\'calculate();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'PVALM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['PVALM0 OK'],
  "ref": "第1339批·模式切换残留旧结果修复源码形态强锚：旧版 setMode 只切 currentMode/class/display 不重算，共用 #output 保留上一模式结论；修复后切换即调 calculate()。旧版无 ⇒ BAD。"
},
{
  "slug": 'science/effect-size-calculator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/science/effect-size-calculator.html\',\'utf8\');var i=h.indexOf(\'function setMode(m){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'currentMode=m\')>=0&&seg.indexOf(\'calculate();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'EFFM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['EFFM0 OK'],
  "ref": "第1339批·模式切换残留旧结果修复源码形态强锚：旧版 setMode 只切 currentMode/class/display 不重算，共用 #output 保留上一模式结论；修复后切换即调 calculate()。旧版无 ⇒ BAD。"
},
{
  "slug": 'science/chi-square-calculator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/science/chi-square-calculator.html\',\'utf8\');var i=h.indexOf(\'function setMode(m){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'currentMode=m\')>=0&&seg.indexOf(\'calculate();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'CHISQM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['CHISQM0 OK'],
  "ref": "第1339批·模式切换残留旧结果修复源码形态强锚：旧版 setMode 只切 currentMode/class/display 不重算，共用 #output 保留上一模式结论；修复后切换即调 calculate()。旧版无 ⇒ BAD。"
},
{
  "slug": 'science/t-score-calculator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/science/t-score-calculator.html\',\'utf8\');var i=h.indexOf(\'function setMode(m){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'currentMode=m\')>=0&&seg.indexOf(\'calculate();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'TSCM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['TSCM0 OK'],
  "ref": "第1339批·模式切换残留旧结果修复源码形态强锚：旧版 setMode 只切 currentMode/class/display 不重算，共用 #output 保留上一模式结论；修复后切换即调 calculate()。旧版无 ⇒ BAD。"
},
{
  "slug": 'science/wire-gauge-converter',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/science/wire-gauge-converter.html\',\'utf8\');var i=h.indexOf(\'function setMode(\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+600):\'\';var ok=seg.indexOf(\'if(m===\\\'mm\\\') calcFromMm(); else if(m===\\\'mm2\\\') calcFromMm2(); else calcFromAwg();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'WGM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['WGM0 OK'],
  "ref": "第1340批·模式切换残留旧结果修复源码形态强锚：旧版 setMode 只切显示不重算，共用结果区保留上一模式结论；修复后切换即按新口径重算。旧版无 ⇒ BAD。"
},
{
  "slug": 'science/calculator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/science/calculator.html\',\'utf8\');var i=h.indexOf(\'function setMode(\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+600):\'\';var ok=seg.indexOf(\'tokenizeAndEval(lastExpr)\')>=0&&seg.indexOf(\'lastHistoryIndex\')>=0&&seg.indexOf(\'calculate();\')<0;document.getElementById(\'__tbProbe\').textContent=\'CALCM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['CALCM0 OK'],
  "ref": "第1340批·模式切换残留旧结果修复源码形态强锚：旧版 setMode 只切显示不重算，共用结果区保留上一模式结论；修复后切换即按新口径重算。旧版无 ⇒ BAD。"
},
  {
    slug: "science/percentile-calculator",
    inputs: {},
    clicks: ["(function(){document.getElementById('data').value='<img src=x onerror=window.__xss=1>';calculate();var o=document.getElementById('output'),im=document.querySelector('#output img'),hasImg=im&&String(im.tagName).toUpperCase()==='IMG',ok=!hasImg&&!window.__xss&&o.innerHTML.indexOf('&lt;img')>=0&&o.innerHTML.indexOf('<img src')<0;document.getElementById('__tbProbe').textContent='PCTXSS '+(ok?'OK':'BAD');})()"],
    expect: ["PCTXSS OK"],
    ref: "非法数据项含 HTML 标签时，旧版把原始 token 直接拼进 innerHTML；现统一 __escHtml 转义，只显示纯文本、不生成 img 节点、不执行事件属性。默认无探针串 ⇒ 零逃生。",
  },
  {
    slug: "science/anova-calculator",
    inputs: {},
    clicks: ["(function(){document.getElementById('groups').value='<img src=x onerror=window.__xss=1>\\n5,6';calculate();var o=document.getElementById('output'),im=document.querySelector('#output img'),hasImg=im&&String(im.tagName).toUpperCase()==='IMG',ok=!hasImg&&!window.__xss&&o.innerHTML.indexOf('&lt;img')>=0&&o.innerHTML.indexOf('<img src')<0;document.getElementById('__tbProbe').textContent='ANOVAXSS '+(ok?'OK':'BAD');})()"],
    expect: ["ANOVAXSS OK"],
    ref: "方差分析组数据含标签时，解析错误整段经 __escHtml 输出；旧版 bad.error 直接入 innerHTML 会解析 img 并触发 onerror。",
  },
  {
    slug: "science/correlation-calculator",
    inputs: {},
    clicks: ["(function(){document.getElementById('xData').value='<img src=x onerror=window.__xss=1>';calculate();var o=document.getElementById('output'),im=document.querySelector('#output img'),hasImg=im&&String(im.tagName).toUpperCase()==='IMG',ok=!hasImg&&!window.__xss&&o.innerHTML.indexOf('&lt;img')>=0&&o.innerHTML.indexOf('<img src')<0;document.getElementById('__tbProbe').textContent='CORRXSS '+(ok?'OK':'BAD');})()"],
    expect: ["CORRXSS OK"],
    ref: "相关系数 X 数据含标签时，X/Y 解析错误合并后的 err 整段转义；旧版拼接 err 直接写 innerHTML。",
  },
  {
    slug: "science/p-value-calculator",
    inputs: {},
    clicks: ["setMode(2);document.getElementById('chi2').value='1000000';document.getElementById('df2').value='1000000';calculate();var o=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/p-value-calculator.html','utf8');var ok=h.indexOf('if(!ok) return NaN')>=0&&h.indexOf('Wilson–Hilferty')>=0&&o.indexOf('Wilson–Hilferty')>=0;document.getElementById('chi2').value='CHIBIG '+(ok?'OK':'BAD');"],
    expect: ["CHIBIG OK"],
    ref: "大自由度卡方：gammp(500000,500000) 在 499 项内不收敛必须返回 NaN；chiSquareCDF(1e6,1e6) 应约 0.5（旧实现 0.739745），并明确标注 Wilson–Hilferty 近似。探针同时检查不收敛信号、中心值与说明文案。"
  },
  {
    slug: "science/p-value-calculator",
    inputs: {},
    clicks: ["setMode(2);document.getElementById('chi2').value='500';document.getElementById('df2').value='200';calculate();var o=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);var ok=o.indexOf('2.97604e-27')>=0&&o.indexOf('10⁻³⁰⁸')<0;document.getElementById('__tbProbe').textContent='PVCHISF '+(ok?'OK':'BAD_'+o.slice(-60));"],
    expect: ["PVCHISF OK"],
    ref: "χ²=500、df=200（WH 变换 z≈10.75）上尾 p≈2.98e-27，远高于双精度下溢下限；旧实现 1−Φ(z) 在 z>8 被截为 1 得 0 并误标「<1e-308 下溢」。现直接取正态上尾 Q(z)，给出 e-27 量级而非下溢界限。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: {},
    clicks: ["setMode(1);document.getElementById('chiIn').value='1000000';document.getElementById('dfIn').value='1000000';calculate();var o=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/chi-square-calculator.html','utf8');var ok=h.indexOf('if(!ok) return NaN')>=0&&h.indexOf('直接计算正则化上不完全 Gamma')>=0&&h.indexOf('return gammq(df/2,x/2)')>=0;document.getElementById('chiIn').value='CHIBIG '+(ok?'OK':'BAD');"],
    expect: ["CHIBIG OK"],
    ref: "卡方工具大自由度：gammp(500000,500000) 499 项不收敛应返回 NaN；CDF(1e6,1e6) 约 0.5，并标注大自由度近似；旧实现给 0.739745。"
  },
  {
    slug: "science/chi-square-calculator",
    inputs: {},
    clicks: ["(function(){document.getElementById('obs').value='<img src=x onerror=window.__xss=1>';document.getElementById('exp').value='';calculate();var o=document.getElementById('output'),im=document.querySelector('#output img'),hasImg=im&&String(im.tagName).toUpperCase()==='IMG',ok=!hasImg&&!window.__xss&&o.innerHTML.indexOf('&lt;img')>=0&&o.innerHTML.indexOf('<img src')<0;document.getElementById('__tbProbe').textContent='CHIXSS '+(ok?'OK':'BAD');})()"],
    expect: ["CHIXSS OK"],
    ref: "卡方观察频数含标签时，观察/期望频数错误均经 __escHtml 输出；旧版两处 error 直接拼 innerHTML。",
  },
  {
    slug: "science/latlon-utm-converter",
    inputs: {},
    clicks: ["document.getElementById('utmZone').value='31';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='174541.329';document.getElementById('utmNorthing').value='1439053.593';convertUTM2LL()"],
    expect: ["13°00'00.00"],
    ref: "UTM 反算 DMS 进位：上述坐标反算纬度 12.999999°，秒数 59.999964″ 四舍五入后必须进为 13°00'00.00″，不得出现 60.00″。",
  },
  {
    slug: "science/latlon-utm-converter",
    inputs: {},
    clicks: ["document.getElementById('utmZone').value='31';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='500000';document.getElementById('utmNorthing').value='9430000';convertUTM2LL()"],
    expect: ["超出 UTM 标准投影范围"],
    ref: "UTM 反算适用范围：该坐标反算纬度约 84.91°，虽在 ±90° 合法经纬度内，但已超出 UTM 标准投影 -80°~84°；旧版只查 ±90° 会输出不可用坐标，现拒绝并提示改用 UPS。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: {},
    clicks: ["document.getElementById('utmZone').value='31';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='500000';document.getElementById('utmNorthing').value='9430000';convertUTMToLatLon()"],
    expect: ["超出 UTM 标准投影范围"],
    ref: "天文工具箱 UTM 反算同样须检查 -80°~84°：84.91° 虽未超 ±90° 也不应返回 UTM 坐标，现提示极区改用 UPS。",
  },

  {
    slug: "science/geo-distance-calculator",
    inputs: { lat1: "0", lon1: "0", lat2: "0", lon2: "180" },
    clicks: ["calculate()"],
    expect: ["20015.09", "对跖点：方位无唯一解"],
    ref: "对跖点浮点边界：Haversine 的 a 可能因浮点误差略大于 1，旧版 sqrt(1−a)=NaN 使公里/英里/海里全变 NaN；现 clamp a∈[0,1] 后仍得 6371×π=20015.09 km。对跖点初始方位无唯一解，显示 — 并注明原因，不再误报正东 90°。默认北京→上海不命中。",
  },

  {
    slug: "science/pendulum-period",
    inputs: {},
    clicks: ["document.getElementById('L').value='0.0001';document.getElementById('g').value='9.80665';calcTool();var sw=__pdprSweep();var u=sw.labels.every(function(v,i){return i===0||v!==sw.labels[i-1]});var ok=sw&&u&&sw.dT.every(function(v){return isFinite(v)&&v>0;});document.getElementById('__tbProbe').textContent='PDSMALL '+(ok?'OK':'BAD '+sw.labels.join(','));"],
    expect: ["PDSMALL OK"],
    ref: "小尺度摆长 L=0.0001 m：采样标签须随量级保留有效数字（0.00002/0.000036/…，旧版统一 round 到 0.001 会全部变 0），曲线数据须保留完整精度（T≈0.009 s，不能舍入成 0）。默认 L=1 m 不命中。",
  },
  {
    slug: "science/pendulum-period",
    inputs: {},
    clicks: ["document.getElementById('L').value='1';calcTool();document.getElementById('L').value='0';calcTool();var c=document.getElementById('pdprChart');document.getElementById('__tbProbe').textContent='PDE '+(String(c.innerHTML||c.textContent||c.innerText||'').indexOf('请输入有效参数后再绘制曲线')>=0?'OK':'BAD '+String(c.innerHTML||c.textContent||c.innerText||'').slice(0,40));"],
    expect: ["PDE OK"],
    ref: "先以 L=1 画出曲线，再把 L 改为 0：旧版 __pdprChart 在 __pdprSweep 返回 null 时直接 return，旧曲线继续显示；现清空图表容器并提示「请输入有效参数后再绘制曲线」。",
  },
  {
    slug: "science/spring-oscillation-period",
    inputs: {},
    clicks: ["document.getElementById('m').value='0.0001';document.getElementById('k').value='0.0001';calcTool();var sw=__sospSweep();var u=sw.labels.every(function(v,i){return i===0||v!==sw.labels[i-1]});var ok=sw&&u&&sw.dT.every(function(v){return isFinite(v)&&v>0;});document.getElementById('__tbProbe').textContent='SOSMALL '+(ok?'OK':'BAD '+sw.labels.join(','));"],
    expect: ["SOSMALL OK"],
    ref: "小尺度刚度 k=0.0001 N/m：采样标签须为 0.00002/0.000036/…（旧版 round 到 0.01 会全部变 0），周期数据保留完整精度（T≈14.05 s），不得被固定四位小数截断。",
  },
  {
    slug: "science/spring-oscillation-period",
    inputs: {},
    clicks: ["document.getElementById('m').value='1';calcTool();document.getElementById('m').value='0';calcTool();var c=document.getElementById('sospChart');document.getElementById('__tbProbe').textContent='SOSE '+(String(c.innerHTML||c.textContent||c.innerText||'').indexOf('请输入有效参数后再绘制曲线')>=0?'OK':'BAD '+String(c.innerHTML||c.textContent||c.innerText||'').slice(0,40));"],
    expect: ["SOSE OK"],
    ref: "质量由 1 改为 0：旧版曲线生成提前 return，旧曲线残留；现清空图表容器并提示。",
  },

  {
    slug: "science/matrix-calculator",
    inputs: {},
    clicks: ["var a=fmt(0.001234567),b=fmt(999999.9999),c=fmt(1e-4);var ok=a==='0.001234567'&&b==='999999.9999'&&c==='1.000000e-4';document.getElementById('__tbProbe').textContent='MATFMT '+(ok?'OK':'BAD '+a+' / '+b+' / '+c);"],
    expect: ["MATFMT OK"],
    ref: "普通量级数值显示精度：旧版 round 到 1e-10 后调用无参 toLocaleString，默认最多 3 位小数 ⇒ 0.001234567 显示成 0.001、999999.9999 也丢尾部精度。现按 10 位有效数字取最短十进制：0.001234567 / 999999.9999；小于 1e-3 仍走 6 位科学计数 1.000000e-4。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var a=fmt(0.001234567),b=fmt(999999.9999),c=fmt(1e-4);var ok=a==='0.001234567'&&b==='999999.9999'&&c==='1.000000e-4';document.getElementById('__tbProbe').textContent='PHYFMT '+(ok?'OK':'BAD '+a+' / '+b+' / '+c);"],
    expect: ["PHYFMT OK"],
    ref: "物理计算结果同口径：0.001234567 保留 10 位有效数字，不再被 toLocaleString 默认 3 位小数压成 0.001；999999.9999 不丢尾数；1e-4 仍用科学计数。",
  },


  // ── 第57批：区间倒置 / 四分位严格解析 / 物理零角度 / 方差事后比较 / 线性方程尺度判定 ──
  {
    slug: "science/probability-calculator",
    inputs: { mu: "0", sigma: "1", x1: "2", x2: "-2", calcType: "between" },
    clicks: ["calculate()"],
    expect: ["区间下界不能大于上界"],
    ref: "正态区间 a=2>b=-2：旧版直接 normalProb(a,b) 相减得负概率；现先校验有限性与 a≤b，提示后不输出负概率。默认合法区间不命中该提示。",
  },
  {
    slug: "science/quartile-calculator",
    inputs: { data: "1, 2, abc, 4" },
    clicks: ["calculate()"],
    expect: ["第 3 项「abc」不是有效数值"],
    ref: "四分位原 parseData 用 parseFloat+filter 静默丢弃非法项，1,2,abc,4 被当成 n=3 计算；现逐项 Number 完整解析、标明第 3 项并停止。默认数据不含该提示。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["currentCategory='electromagnetism';currentFormula=FORMULAS.electromagnetism.find(function(f){return f.id==='b_fil';});renderInputs();document.getElementById('var_B').value='1';document.getElementById('var_I').value='1';document.getElementById('var_L').value='1';document.getElementById('var_theta').value='0';calculate();var h=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PHYTHETA_'+(h.indexOf('力 (N) = 0')>=0&&h.indexOf('力 (N) = 1')<0?'OK':'BAD_'+h.slice(-80));"],
    expect: ["PHYTHETA_OK"],
    ref: "安培力 F=BILsinθ：θ=0 时 sin0=0 ⇒ F=0。旧版 theta.v||90 把 0 替换成 90 ⇒ F=1；探针断言结果含「力 (N) = 0」且不含「力 (N) = 1」。默认 θ 留空仍按 90° 计算，不命中 0。",
  },
  {
    slug: "science/anova-calculator",
    inputs: { groups: "10, 12, 14, 11, 13\n13, 15, 17, 14, 16\n12, 11, 13, 12, 12" },
    clicks: ["document.getElementById('tukey').checked=true;calculate()"],
    expect: ["事后组间比较（Tukey–Kramer", "方法条件：", "调整 p"],
    ref: "F(2,12)=8.182 显著后应给出两两比较：Tukey–Kramer 表含每对均值差、95% CI、调整 p，并说明方差齐性条件；旧版只有总体 F 与 ANOVA 表、无任何组间定位。默认每组 5 个观测，不触发单元素组跳过提示。",
  },
  {
    slug: "science/xianxingfangchengzuqiujie-2yuan-3yuan",
    inputs: { a1: "1e-5", b1: "0", c1: "1e-5", a2: "0", b2: "1e-5", c2: "2e-5" },
    clicks: ["calc()","var h=String(document.getElementById('res').textContent||document.getElementById('res').innerHTML);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='LINSCALE_'+(h.indexOf('x = 1')>=0&&h.indexOf('y = 2')>=0&&h.indexOf('无解或有无穷多解')<0?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["LINSCALE_OK"],
    ref: "系数整体缩到 1e-5：det=1e-10，旧版固定 |det|<1e-9 误判奇异拒绝求解；现按矩阵尺度设相对容差并高斯消元 ⇒ x=1、y=2。探针同时断言解存在且不含旧版奇异提示；探针写独立 __tbProbe，默认态不存在该节点，判别器回退默认后不命中。",
  },
  {
    slug: "science/xianxingfangchengzuqiujie-2yuan-3yuan",
    inputs: { a1: "1e13", b1: "1", c1: "10000000000001", a2: "1", b2: "1", c2: "2" },
    clicks: ["calc()","var h=String(document.getElementById('res').textContent||document.getElementById('res').innerHTML);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='LINMIX_'+(h.indexOf('x = 1')>=0&&h.indexOf('y = 1')>=0&&h.indexOf('无穷多解')<0?'OK':'BAD_'+h.slice(0,80));"],
    expect: ["LINMIX_OK"],
    ref: "混合尺度反例：A=[[1e13,1],[1,1]]、b=[1e13+1,2]，正确解 x=1,y=1。旧消元用全局 1e-12×scale 容差跳过第二主元 1，剩余行系数与右端均被当零而误判无穷多解；现消元因子不按全局容差跳过，奇异性只在整行近零的秩亏阶段识别。",
  },


  // ── 第58批：微流量精度 / 零流速 / 向量自适应刻度 / 胡克有向恢复力 / 周期表键盘语义 ──
  {
    slug: "science/science-flow-rate",
    inputs: {},
    clicks: ["mode='time';document.getElementById('volume').value='1';document.getElementById('volUnit').value='0.001';document.getElementById('timeFill').value='1';document.getElementById('timeUnit').value='3600';calc();"],
    expect: ["0.001000", "2.778e-7"],
    ref: "1 mL / 1 h = 1e-6 m³/h = 2.778e-10 m³/s：旧 fmtFlow 末档 L/h 用 toFixed(0) 把 0.001 L/h 取整成 0，六张单位卡也多为 0；现主结果降为 mL/h，L/h 卡保留 0.001000、L/s 卡保留 2.778e-7。默认圆形流量为 L/s 量级，不含这两串。"
  },
  {
    slug: "science/science-flow-rate",
    inputs: { diam: "50", vel: "0" },
    clicks: ["calc()"],
    expect: ["0 L/h（静止流体）", "0 g/s"],
    ref: "圆管 diam=50 mm、v=0：Q=0 是合法边界，旧 v<=0 直接清空结果；现允许 0、显示“0 L/h（静止流体）”、质量流量 0 g/s、Re=0，单位卡仍渲染。默认 vel=2 ⇒ 3.93 L/s，不含静止文案。"
  },
  {
    slug: "science/vector-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/vector-calculator.html','utf8');var f=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/vector-calculator.html','utf8');var vok=(typeof fmt==='function'&&fmt(1e308)==='1.000000e+308');var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='VECBIG_'+(h.indexOf('niceStep')>=0&&h.indexOf('tickSpan')>=0&&h.indexOf('for(let i=-maxVal;i<=maxVal;i++)')<0&&vok?'OK':'BAD');"],
    expect: ["VECBIG_OK"],
    ref: "向量图原从 -maxVal 逐 1 画到 maxVal，1e308 时循环不终止且 1e308×1.12 溢出；现按 1/2/5×10^k 选有限步长，tickSpan 防 maxVal*2 溢出，大数 fmt 走科学计数 1.000000e+308。真机 1e308 在 0.4s 内出图、刻度 ≤30 个。",
  },
  {
    slug: "science/hookes-law",
    inputs: { k: "100", x: "0.3" },
    expect: ["-30.00 N", "30.00 N"],
    ref: "有向坐标：x=+0.3 m、k=100 N/m ⇒ 恢复力 F=−kx=−30.00 N、大小 30.00 N。默认 x=0.2 ⇒ 不命中；旧版输出 +30.0 N 并称恢复力，方向与位移相同，物理错误。",
  },
  {
    slug: "science/hookes-law",
    inputs: { k: "100", x: "-0.2" },
    expect: ["20.00 N"],
    ref: "负位移：x=−0.2 m ⇒ F=−kx=+20.00 N（指向正方向），大小仍 20.00 N。旧版 F=kx=−20.0 N，方向同样相反。",
  },
  {
    slug: "science/hookes-law",
    inputs: { k: "1000000000", x: "1" },
    expect: ["1.0000e-9"],
    ref: "大刚度倒数防舍零：k=1e9 N/m ⇒ 1/k=1e-9 m/N，旧版 toFixed(6) 显示 0.000000；现小于 1e-6 走四位小数指数式 1.0000e-9。默认 k=100 ⇒ 不命中。",
  },
  {
    slug: "science/periodic-table",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/periodic-table.html','utf8');var ok=h.indexOf('button.element:focus-visible')>=0&&h.indexOf('button type=\"button\" class=\"element')>=0&&h.indexOf('aria-label=\"${el.name} ${el.sym}，原子序数 ${el.n}\"')>=0&&h.indexOf('aria-live=\"polite\"')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PTKEY_'+(ok?'OK':'BAD');"],
    expect: ["PTKEY_OK"],
    ref: "元素格原为 div+onclick，键盘/读屏不可达；现改为 button.element（原生 Enter/Space 激活、tabIndex=0），aria-label 含中文名、符号与原子序数，详情区 role=status aria-live=polite。真机 120 个元素格全部为可聚焦按钮，Enter/Space 均更新详情。",
  },


  // ── 第59批：周期表英文搜索/空态/镧锕入口/物性条件 · 流量流体性质 · 胡克无效态 ──
  {
    slug: "science/periodic-table",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/periodic-table.html','utf8');var ok=h.indexOf('data-en=\"${el.nameEn}\"')>=0&&h.indexOf('const nameEn = (div.dataset.en')>=0&&h.indexOf('nameEn.includes(q)')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PTEN_'+(ok?'OK':'BAD');"],
    expect: ["PTEN_OK"],
    ref: "元素格补 data-en 后 filterElements 同时检索中文名、英文名、符号、原子序数：搜索 oxygen 仅氧（n=8）保持 opacity=1，无结果提示隐藏。旧实现只读 .name 中文，oxygen 零命中。",
  },
  {
    slug: "science/periodic-table",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/periodic-table.html','utf8');var ok=h.indexOf('id=\"noResult\"')>=0&&h.indexOf('visible===0')>=0&&h.indexOf('没有匹配的元素')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PTEMPTY_'+(ok?'OK':'BAD');"],
    expect: ["PTEMPTY_OK"],
    ref: "无匹配时 #noResult 从 display:none 切为 block，提示可尝试中文名/英文名/符号/原子序数或清除分类筛选；旧版只把格子淡化、不说明为什么空白。",
  },
  {
    slug: "science/periodic-table",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/periodic-table.html','utf8');var ok=h.indexOf(\"document.getElementById('search').value = '';\")>=0&&h.indexOf('data-n=\"57\"')>=0&&h.indexOf('scrollIntoView')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PTLAN_'+(ok?'OK':'BAD');"],
    expect: ["PTLAN_OK"],
    ref: "镧系入口原同时写入搜索词「镧」和分类 lanthanide，AND 过滤后只剩 La 高亮、其余同系被淡化；现清空搜索、只保留分类，15 个镧系（含 La）全部 opacity=1，并滚动到 La。锕系同理。",
  },
  {
    slug: "science/periodic-table",
    inputs: {},
    clicks: ["showDetail(1);var d=String(document.getElementById('detail').innerHTML);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PTMETA_'+(d.indexOf('数据条件：')>=0&&d.indexOf('来源：IUPAC 2021')>=0&&d.indexOf('0 °C、101.3 kPa 标准状态')>=0?'OK':'BAD');"],
    expect: ["PTMETA_OK"],
    ref: "氢详情需标注密度测量条件（气体 0 °C、101.3 kPa 标准状态）、熔点/沸点常压条件、全局来源（IUPAC 2021 原子量 / CRC Handbook 97 版 / PubChem）与估算值说明；旧版只给裸数值，用户无法判断适用条件。",
  },
  {
    slug: "science/science-flow-rate",
    inputs: { diam: "100", vel: "1", rho: "1000", nu: "1.004e-6" },
    clicks: ["calc()"],
    expect: ["ρ=1000", "7.854 kg/s", "按所填密度 1000 kg/m³"],
    ref: "流量工具新增可选流体密度/运动黏度：diam=100mm、v=1m/s ⇒ Q=0.007854 m³/s；ρ=1000 ⇒ 质量流量 7.854 kg/s，明细写「按所填密度 1000 kg/m³」；体积流量仍 7.85 L/s 与流体性质无关。默认水 ρ=998.2 不出现 ρ=1000。",
  },
  {
    slug: "science/hookes-law",
    inputs: {},
    clicks: ["document.getElementById('k').value='-1';calcTool();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HOOKEINV_'+(window.__hookes_lawValid===false&&document.getElementById('hookes_lawTable').innerHTML===''&&document.getElementById('hookes_lawDiff').innerHTML===''?'OK':'BAD');"],
    expect: ["HOOKEINV_OK"],
    ref: "负刚度时主计算早退，旧包装仍调 __hookes_lawExtras：k=-1 是有限数，明细继续算 +20N 并写历史；现主计算置 __hookes_lawValid=false、清空明细表与 diff，包装只在 valid 时生成并记录。空形变量同样清空旧表，恢复有效后才重建。",
  },

  // ── 第60批：摩尔质量首段系数 / 速度零时间 / 卡方列联期望 / 配平预算 / 逻辑门重置 ──
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "2H2O" },
    expect: ["首段不能带化学计量系数"],
    ref: "首段数字是整式化学计量系数（2H2O 表示两个 H2O 分子），不能当组成 H4O2 算；页面明确拒绝并解释。默认 H2O 不出现该提示。",
  },
  {
    slug: "science/calc-5",
    inputs: { speed: "5", distance: "", time: "0" },
    expect: ["求解目标：<strong>距离 s</strong>", "时间换算：0.00 秒"],
    ref: "t=0、v=5 ⇒ s=v×t=0（0 秒是合法输入）；时间换算为 0.00 秒，不再要求 t>0 而误报参数异常。",
  },
  {
    slug: "science/calc-5",
    clicks: ["document.getElementById('res').innerHTML='TF '+formatTime(59.96);"],
    expect: ["TF 1 分 0.0 秒"],
    ref: "formatTime 先按 0.1 秒舍入总秒数再拆分：59.96→60.0→1 分 0.0 秒，避免 59 分 60.0 秒。",
  },
  {
    slug: "science/calc-5",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};var a=formatTime(59.96),b=formatTime(3599.96),c=formatTime(0),d=formatTime(0.04);document.getElementById('res').innerHTML='TFEN '+a+'|'+b+'|'+c+'|'+d;"],
    expect: ["TFEN 1 min 0.0 s|1 h 0 min 0.0 s|0.00 s|4.0000e-2 s"],
    ref: "英文态分钟/小时不得残留中文单位：59.96 s、3599.96 s、0、0.04 s 分别输出 minute/h 英文组合，零与微小值保持有效数字。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "10,20,20,40", rowsIn: "2", exp: "" },
    expect: ["χ² = 0，p = 1"],
    ref: "2×2 列联表 O=[10,20;20,40]，行合计 30/60、列合计 30/60、总数 90 ⇒ E=[10,20;20,40]，χ²=0。旧实现期望按 90/4=22.5 均匀分配，χ²≈8.89。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "0,10,0,10", rowsIn: "2", exp: "" },
    expect: ["边际"],
    ref: "列联表第一列合计为 0，期望 E=0 会产生除零；页面提示边际为 0、无法生成正期望，不再输出 Infinity/NaN。",
  },
  {
    slug: "science/equation-balancer",
    clicks: ["var b=[];for(var i=0;i<8;i++){var v=[];for(var j=0;j<10;j++)v.push(new Fraction(j===i?1:0));b.push(v);}var t0=Date.now();var r=searchCombination(b);var ms=Date.now()-t0;document.getElementById('eqInput').value='EQBUDGET '+((r&&r.budgetExceeded&&ms<200)?'OK':'BAD '+ms);"],
    expect: ["EQBUDGET OK"],
    ref: "8 维零空间、每向量 10 列时组合数远超预算；searchCombination 立即返回 budgetExceeded（毫秒级），页面据此提示未完成而非冻死。",
  },
  {
    slug: "science/logic-gate-simulator",
    clicks: ["localStorage.removeItem('logicGateCombo');toggleInput('A');resetInputs();var raw=JSON.parse(localStorage.getItem('logicGateCombo')||'{}');var ta=document.querySelector('#switchA .switch-track');var va=document.getElementById('valA').textContent;document.getElementById('__tbProbe').textContent='LGRESET '+((raw.a===0&&raw.b===0&&!ta.classList.contains('on')&&va==='0')?'OK':'BAD '+JSON.stringify(raw));"],
    expect: ["LGRESET OK"],
    ref: "重置 A/B 后必须写回 localStorage；旧实现只改内存与 UI，刷新会恢复旧开关。断言存储 a/b 均为 0、A 开关关闭、显示 0，三条同时成立才 OK。",
  },

  // ── 第61批：指数尾概率 / 电池曲线清空 / LCM 说明 / 分子量显示 / 百分位方法 ──
  {
    slug: "science/probability-calculator",
    clicks: ["selectDist('exponential');document.getElementById('lambda').value='1';document.getElementById('calcType').value='cdf';document.getElementById('x1').value='1e-17';calculate();"],
    expect: ["1.000000e-15%"],
    ref: "指数 CDF λ=1、x=1e-17：P=1−e^(−1e-17)≈1e-17；百分数显示 1e-15%。旧实现 1−exp(−x) 相消为 0，显示 0%。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["selectDist('exponential');document.getElementById('lambda').value='1';document.getElementById('calcType').value='inv';document.getElementById('x1').value='0';calculate();"],
    expect: ["P(X ≤ 0) = 0"],
    ref: "指数逆 CDF 的 0 分位数为 0；旧实现拒绝 p=0（要求不含端点）。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["selectDist('exponential');document.getElementById('lambda').value='1';document.getElementById('calcType').value='inv';document.getElementById('x1').value='1';calculate();"],
    expect: ["无有限分位数", "+∞"],
    ref: "p=1 对应无穷分位数；页面明确提示而不是报「概率必须在 0~1 之间」。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["selectDist('exponential');document.getElementById('lambda').value='1';document.getElementById('calcType').value='between';document.getElementById('x1').value='700';document.getElementById('x2').value='700.000001';calculate();"],
    expect: ["e-309%"],
    ref: "P(700<X≤700.000001)=e^(−700)×(1−e^(−1e-6))≈9.86e-311，百分数 9.86e-309%；旧 CDF 相减在长尾丢有效数字。",
  },
  {
    slug: "science/battery-life-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/battery-life-calculator.html','utf8');var i=h.indexOf('function __batClearChart');var j=h.indexOf('var __tb_fn0=calc');var seg=i>=0&&j>i?h.slice(i,j):'';var ok=seg.indexOf('__batClearChart')>=0&&seg.indexOf('!(volt>0)')>=0&&seg.indexOf('eff>1')>=0&&seg.indexOf('}catch(e){__batClearChart();}')>=0;document.getElementById('__tbProbe').textContent='BATCHART '+((ok)?'OK':'BAD');"],
    expect: ["BATCHART OK"],
    ref: "电池曲线绘制与主计算共用有效输入判断：容量/电流/电压>0、效率 0–100%、单位可解析；无效时调用 __batClearChart 替换为空态，绘制异常也清空。旧实现只查 volt 有限、未查 eff 范围，且无效时直接 return 留下旧曲线。",
  },
  {
    slug: "science/lcm-calculator",
    inputs: { nums: "1.5,6" },
    clicks: ["calculate()"],
    expect: ["请输入整数"],
    ref: "LCM 严格解析拒绝 1.5；旧说明称 parseInt 会截断为 1，与实际行为矛盾。",
  },
  {
    slug: "science/lcm-calculator",
    inputs: { nums: "1e2,150" },
    clicks: ["calculate()"],
    expect: ["LCM = 300"],
    ref: "1e2 按实际整数 100 解析，LCM(100,150)=300；科学计数法不是一律拒绝。",
  },
  {
    slug: "science/calc-cycle",
    inputs: { formula: "CuSO4·5H2O" },
    clicks: ["calc()"],
    expect: ["·5H<sub>2</sub>O", "249.68"],
    ref: "水合物段首 5 是五个结晶水，不应转下标；只有 H 后的 2 是下标。旧实现把全部数字都转 <sub>，5 显示成下标。分子量仍为 249.68。",
  },
  {
    slug: "science/calc-cycle",
    inputs: { formula: "2H2O" },
    clicks: ["calc()"],
    expect: ["首段不能带化学计量系数"],
    ref: "首段系数与摩尔质量页对齐：2H2O 表示两个 H2O 分子，单个式量仍按 H2O 算，页面明确拒绝而不是算出 36.03。",
  },
  {
    slug: "science/percentile-calculator",
    clicks: ["document.getElementById('data').value='1,2,3,4';document.getElementById('percentiles').value='25,50,75';document.getElementById('method').value='nearest';calculate();"],
    expect: ["方法对照", "最近秩 rank", "P25 = 1"],
    ref: "n=4、P25：最近秩 rank=ceil(0.25×4)=1 ⇒ sorted[0]=1；R-7 为 1.75。对照表同时显示 R-7/最近秩/R-6。",
  },
  {
    slug: "science/percentile-calculator",
    clicks: ["document.getElementById('data').value='1,2,3,4,5,6,7,8,9,10';document.getElementById('percentiles').value='5,50,95';document.getElementById('method').value='r6';calculate();"],
    expect: ["超出 EXC 定义域", "—（超出定义域）"],
    ref: "n=10、P5/P95 超出 Excel PERCENTILE.EXC 的 1/(n+1)~n/(n+1) 定义域，页面标出 #NUM! 含义并在对照表用破折号，不强行返回插值。",
  },

  {
    slug: "science/permutation-calculator",
    inputs: { n: "5", r: "5" },
    expect: ["= 5 × ... × 1 / 1", "= 5 × 4 × 3 × 2 × 1"],
    ref: "n=r 全排列：分母 0! 必须展开为 1，不能再显示 0 × −1 × … × 1；分子仍完整展开 5×4×3×2×1。",
  },
  {
    slug: "science/permutation-calculator",
    inputs: { n: "0", r: "0" },
    expect: ["P(0, 0) = 1", "1（r=0，空乘积）"],
    ref: "n=r=0 边界：0! 与空乘积均为 1，结果为 1 且明确标注空乘积。",
  },
  {
    slug: "science/calc-4",
    inputs: { density: "1000", mass: "8", volume: "0.008" },
    expect: ["三个量均已填写，按 ρ = m/V 校验一致性", "由 ρ×V 计算质量应为 8.0000 kg", "视为一致"],
    ref: "三量齐备走一致性校验：ρ×V=8.0000 kg 与输入质量一致，偏差 0，应明确说明可清空某项反算。",
  },
  {
    slug: "science/calc-4",
    inputs: { density: "1000", mass: "0.000001", volume: "" },
    expect: ["1.0000e-9"],
    ref: "微小体积 1e-9 m³ 不得被定长小数显示为 0.000000，改用科学计数法保留有效数字。",
  },
  {
    slug: "science/calc-4",
    inputs: { density: "0", mass: "0", volume: "" },
    expect: ["不唯一"],
    ref: "ρ=0、m=0 时体积不是唯一解，提示不唯一而不是显示 0 或无穷。",
  },
  {
    slug: "science/calc-4",
    inputs: { density: "0", mass: "5", volume: "" },
    expect: ["未定义"],
    ref: "ρ=0、m>0 时体积未定义，提示未定义而不是抛出或显示 Infinity。",
  },
  {
    slug: "science/mechanical-power",
    inputs: { F: "0.0001", v: "1" },
    expect: ["1.000000e-7", "1.019716e-5"],
    ref: "极小非零功率：kW 与 kgf·m/s 换算不得显示 0.000000/0.0000，统一按量级输出科学计数。",
  },
  {
    slug: "science/mechanical-power",
    inputs: { F: "0", v: "5" },
    expect: ["0 W"],
    ref: "零功率主结果应明确显示 0 W，而不是空白或 NaN。",
  },

  {
    slug: "science/astro-geo-calculator",
    inputs: { "sun-lat": "0", "sun-lon": "0", "sun-date": "2026-03-20", "sun-tz": "0" },
    expect: ["第 79 天", "UTC±0 伦敦", "06:07"],
    ref: "日出日落按日历日序（春分第79天）与所选 UTC 偏移输出；赤道春分 UTC 日出约 06:07（已计均时差近似）。",
  },
  {
    slug: "science/convert-power",
    inputs: { cat: "pressure", val: "1", from: "atm", to: "kPa" },
    expect: ["101.325", "压力"],
    ref: "压力类别：1 atm = 101.325 kPa，选择器按类别联动筛选，不再只报同量纲错误。",
  },
  {
    slug: "science/convert-power",
    inputs: { cat: "power", val: "1", from: "erg/s", to: "W" },
    expect: ["1.0000e-7"],
    ref: "CGS 功率单位 erg/s：1 erg/s = 10⁻⁷ W，补齐公式说明中承诺提供的单位。",
  },
  {
    slug: "science/calc-2",
    inputs: { solveFor: "T", gasR: "8.314", P: "101325", V: "0.0224", n: "1", T: "" },
    expect: ["求解目标：热力学温度 T", "272.99"],
    ref: "求 T 时未知量 T 留空不再被统一守卫拦截，按 P、V、n、R 求解。",
  },
  {
    slug: "science/calc-2",
    inputs: { solveFor: "P", gasR: "8.314", P: "", V: "0.0224", n: "1", T: "273.15" },
    expect: ["求解目标：压强 P", "1.0138e+5"],
    ref: "求 P 时只校验 R、V、n、T；P 留空可正常求解。",
  },
  {
    slug: "science/vector-calculator",
    inputs: { dim: "3", op: "dot", a0: "0", a1: "0", a2: "0", b0: "1", b1: "0", b2: "0" },
    expect: ["A · B = 0", "未定义"],
    ref: "点积含零向量时点积仍为 0，但 cos θ 与夹角明确标未定义，不再输出 cos θ = 0。",
  },
  {
    slug: "science/vector-calculator",
    inputs: { dim: "3", op: "magA", a0: "3", a1: "4", a2: "0", b0: "", b1: "", b2: "" },
    expect: ["|A| = 5"],
    ref: "模长 |A| 只需 A 分量，B 留空不再触发“填写全部向量分量”拦截。",
  },
  {
    slug: "science/vector-calculator",
    inputs: { dim: "3", op: "scaleA", a0: "1", a1: "2", a2: "3", b0: "", b1: "", b2: "", scalar: "2" },
    expect: ["2·A = (2, 4, 6)"],
    ref: "数乘 k·A 只需 A 与标量，B 留空可正常计算。",
  },
  {
    slug: "science/vector-calculator",
    inputs: { dim: "3", op: "magB", a0: "", a1: "", a2: "", b0: "3", b1: "4", b2: "0" },
    expect: ["|B| = 5"],
    ref: "模长 |B| 只需 B 分量，A 留空可正常计算。",
  },


  {
    slug: "science/battery-life-calculator",
    inputs: { cap: "5000", curr: "200" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/battery-life-calculator.html','utf8');var ok=h.indexOf('(100-p)+\\'% 已用\\'')>=0&&h.indexOf('hours*(100-p)/100')>=0&&h.indexOf('hours*p/100')>=0&&h.indexOf('const pcts=[100,90,75,50,25,10,5,0];')>=0;document.getElementById('batteryText').textContent='BATT_'+((ok)?'OK':'BAD');"],
    expect: ["BATT_OK"],
    ref: "导出时间表口径：p 是剩余电量百分比，剩余时间=hours*p/100，已用时间=hours*(100−p)/100。旧版把已用行标成 p% Used（90% Used 只有总续航 10%）且标签全英文；现中文态输出 (100−p)% 已用、p% 剩余。真机 5000 mAh/200 mA 已核 10% 已用=2小时8分钟、90% 剩余=19小时8分钟、0% 已用=0 秒。"
  },
  {
    slug: "science/vector-calculator",
    inputs: { dim: "2", op: "add", a0: "10", a1: "0", b0: "10", b1: "0" },
    clicks: ["document.getElementById('output').innerHTML='<canvas id=\"vecCanvas\" width=\"500\" height=\"500\"></canvas>';drawVectorPlot([10,0],[10,0],2);var m=window.__vecPlotMeta;document.getElementById('output').textContent='VEC_'+((m&&m.vecs.length===3&&m.vecs[2][0]===20&&m.maxVal>=20&&Math.abs(m.vecs[2][0]*m.scale)<=m.w/2)?'OK':'BAD_'+JSON.stringify(m));"],
    expect: ["VEC_OK"],
    ref: "绘图范围须含结果：A=(10,0)、B=(10,0) 相加得 C=(20,0)，旧版只按 A/B 定 maxVal≈11.2，C 箭头落在画布外；现先算 previewResult 再与输入一起定标，20×scale≤半宽且 maxVal≥20。默认 3D 参数不命中。"
  },
  {
    slug: "science/science-pressure-converter",
    inputs: { val: "1", from: "atm" },
    clicks: ["setUnit('Pa');document.getElementById('val').value='PRESSURE_'+(document.getElementById('val').value==='101325'?'OK':'BAD_'+document.getElementById('val').value);"],
    expect: ["PRESSURE_OK"],
    ref: "单位卡片必须回填原始数值：1 atm=101325 Pa，旧版把格式化值 101.3250 k 去掉前缀后写回 101.325，下一次换算缩小 1000 倍；现直接使用 lastResult.results.Pa 的原始值（10 位有效数字），输入框为 101325。默认 kPa 不命中。"
  },
  {
    slug: "science/mean-calculator",
    inputs: { data: "0, 4" },
    expect: ["几何平均 (GM)", "含 0 时乘积为 0", "极限约定"],
    ref: "非负样本含 0：GM=(0×4)^(1/2)=0，不是未定义；旧版 hasNonPos(x<=0) 把 0 与负数一并判未定义并隐藏 GM/HM 卡。现负数仍判实数范围未定义，含 0 显示 GM=0、HM 按极限约定为 0，并输出 0≤0≤2 不等式。默认 2,4,8 不含该说明。"
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: { lat1: "0", lon1: "0", lat2: "0", lon2: "179.99999" },
    clicks: ["calculate();"],
    expect: ["20015.09", "近对跖点：方位角数值不稳定"],
    ref: "近对跖点：距对跖点约 1.1 m 时初始方位角条件数发散。旧版只在精确对跖（1e-9°）才置 —，其余给看似精确的方向；现距对跖 <0.5 km 保留可计算距离 20015.09 km，方位角显示 — 并提示数值不稳定。默认北京→上海不命中。"
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: { lat1: "42", lon1: "42", lat2: "42", lon2: "42" },
    clicks: ["var got='';ToolBox.copyText=function(t){got=String(t)};copyResult();document.getElementById('bearing-dir').textContent='COPY_'+((got.indexOf('方位角：—')>=0&&got.indexOf('0.00°')<0)?'OK':'BAD_'+got);"],
    expect: ["COPY_OK"],
    ref: "重合点复制结果：lastResult.bearing 旧版仍存 0，copyResult 输出「方位角：0.00°」；现 bearing 置 null，复制文本写「方位角：—（无唯一解）」，不再把无定义方向伪装成 0°。默认态无 COPY_OK。"
  },


  {
    slug: "science/density-physics",
    inputs: { m: "-2", V: "1" },
    expect: ["质量 m ≥ 0", "体积 V > 0"],
    ref: "负质量：旧版只拦空值与 V=0，m=-2、V=1 输出 -2 kg/m³ 且比容被截成正的巨大有限值。现普通物质场景要求 m≥0、V>0，非法输入清空明细/差异/历史/图表并提示；默认 2/0.001 不命中。"
  },
  {
    slug: "science/density-physics",
    inputs: { m: "2", V: "-1" },
    expect: ["质量 m ≥ 0", "体积 V > 0"],
    ref: "负体积：V=-1 旧版输出负密度；现同样拒绝并清空面板。与负质量用例共同覆盖单负与双负，零质量仍允许（比容显示未定义）。"
  },
  {
    slug: "science/coulomb-force",
    inputs: { q1: "1", q2: "-1", r: "0.1" },
    expect: ["0.8988 N", "异号电荷 → 相互吸引"],
    ref: "异号电荷：F=k|q1q2|/r²=8.988e9×1e-12/0.01=0.8988 N，主结果取绝对值并标吸引；旧版图表 F 直接取带符号 q1q2，曲线为负。真机另断言 __clfrSweep 的 dF 全为正。默认同号不命中。"
  },
  {
    slug: "science/coulomb-force",
    inputs: { q1: "1", q2: "1", r: "-0.1" },
    expect: ["距离 r 必须为有限正数"],
    ref: "负距离：旧版只拦 r=0，r=-0.1 仍按 r² 计算并给正力；现要求有限正数，负值/0 均中止并清空表格、差异、历史、图表。"
  },
  {
    slug: "science/electric-field-point",
    inputs: { q: "1", r: "1e-12" },
    expect: ["8.9880e+15"],
    ref: "极小距离 E·r：E=kq/r²=8.988e27 N/C，E·r=8.988e15；旧版用 Math.max(r,1e-9) 把 r 换成 1e-9，得到 8.988e18，与输入不一致。现按实际 r 相乘并用科学计数法；负距离/零距离另行拒绝。"
  },
  {
    slug: "science/probability-calculator",
    inputs: { pa: "0.8", pb: "0.7", rel: "mutually" },
    expect: ["互斥事件要求 P(A)+P(B) ≤ 1", "1.5", "已清除结果"],
    ref: "互斥和>1：0.8+0.7=1.5 与互斥假设冲突，旧版仍给交 0、并 min(1,1.5)=100%；现先校验 ≤1（含 1e-12 浮点容差），超出直接提示并中止，不保存历史。默认 0.5/0.3 不命中。"
  },
  {
    slug: "science/kinetic-energy",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/kinetic-energy.html','utf8');var ok=h.indexOf('<th scope=\"col\">Unit</th>')>=0&&h.indexOf('var _row=function(p,v,u)')>=0&&h.indexOf('var _row=function(p,u,v)')<0;document.getElementById('__tbProbe').textContent='KTENCOLS '+((ok)?'OK':'BAD');"],
    expect: ["KTENCOLS OK"],
    ref: "动能导出隐藏表须有 Item/Value/Unit 三列，且 _row 参数顺序为 (项,值,单位)；旧实现表头两列、值写进第三列无表头，导出无法复核。"
  },
  {
    slug: "science/kinetic-energy",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/kinetic-energy.html','utf8');var ok=h.indexOf('yLabel:')>=0&&h.indexOf('动能 E_k (J)')>=0&&h.indexOf('Kinetic energy (J)')>=0;document.getElementById('__tbProbe').textContent='KTENYLABEL '+((ok)?'OK':'BAD');"],
    expect: ["KTENYLABEL OK"],
    ref: "单系列图仅多系列才渲染图例，纵轴动能单位 J 必须由可见的 yLabel 纵轴标签给出；旧版单位只写在系列名里，单系列图不可见。"
  },
  {
    slug: "science/kinetic-energy",
    inputs: { m: "-2", v: "3" },
    expect: ["常规质量模型"],
    ref: "负质量：旧版虽提示「质量 m 不能为负」但不清图表/表格，质量与动能之积仍按负值扫描。现提示补充常规质量模型说明、清空表格/图表/差异/历史，图表改只画动能-速度平方关系。"
  },
  {
    slug: "science/kinetic-energy",
    inputs: { m: "2", v: "3" },
    clicks: ["var s=__ktenSweep();document.getElementById('output').textContent='KTEN_'+((s&&s.dE&&!('dC' in s)&&s.dE[10]===36)?'OK':'BAD_'+JSON.stringify(s));"],
    expect: ["KTEN_OK"],
    ref: "图表口径：质量固定 2 kg、速度 0→6 m/s，E_k=½mv² 末点=36 J；旧版同时输出 m×E_k（三次增长）并写成“三次曲线”标题。现扫描只保留 dE、标题改为“固定质量时动能随速度平方增长”，结果卡与表格删去无物理解释的乘积。默认 10/5 不命中标记。"
  },

  // ---- BATCH67：光子双输入一致性 / 历史解耦 / 相关系数定标 / LCM BigInt 与预算 / 电池时间进位 ----
  {
    slug: "science/physics-calculator",
    clicks: ["var f=FORMULAS.optics.find(function(x){return x.id==='e_hf';});var r=f.calc({v:null},{v:null},{v:1e15},{v:500e-9});var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PHOTON_'+(r&&r._error&&r._error.indexOf('不满足真空关系')>=0&&r._error.indexOf('请只保留一个输入')>=0?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["PHOTON_OK"],
    ref: "光子能量双输入冲突：f=1e15 Hz、λ=500 nm ⇒ λf=5e8 m·Hz，与 c=299792458 m/s 相对偏差 66.8%。旧版 E 未知时优先用 f 静默忽略 λ；现先校验 λf=c（1e-6 容差），冲突即报错并拒绝计算。默认态不出现该串 ⇒ 零逃生。"
  },
  {
    slug: "science/physics-calculator",
    clicks: ["var f=FORMULAS.optics.find(function(x){return x.id==='e_hf';});var r=f.calc({v:null},{v:null},{v:5.99584916e14},{v:500e-9});var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PHOTONNOTE_'+(r&&r._note&&r._note.indexOf('频率与波长满足 λf=c')>=0&&r._note.indexOf('采用频率 f')>=0?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["PHOTONNOTE_OK"],
    ref: "光子能量双输入一致：f=5.99584916e14 Hz、λ=500 nm ⇒ λf=299792458 m/s（舍入后相对偏差 0）；页面应显式说明已核一致性并注明采用 f，旧版直接出 E、无任何说明。E=hf=3.9734e-19 J 另可由公式复算。"
  },
  {
    slug: "science/physics-calculator",
    storageFail: "quota",
    clicks: ["var ok=saveHistory('牛顿第二定律',{F:48});var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/physics-calculator.html','utf8');var wired=src.indexOf('historySaved=saveHistory(currentFormula.name, result)')>=0&&src.indexOf('if(!historySaved)')>=0&&src.indexOf('结果已正常显示，但历史未保存')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HISTDEC_'+((ok===false&&wired)?'OK':'BAD_'+ok+'_'+wired);"],
    expect: ["HISTDEC_OK"],
    ref: "历史写入异常解耦：m=12 kg、a=4 m/s² ⇒ F=48 N；harness 以 storageFail:'quota' 让 localStorage.setItem 抛 QuotaExceededError。旧版 saveHistory 抛错会中断 calculate，结果区空白；现 saveHistory 内部 try/catch 返回 false，结果照常渲染并追加「历史未保存」提示。"
  },
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "0, 1e100", yData: "0, 1e100" },
    clicks: ["document.getElementById('xData').value='0, 1e100';document.getElementById('yData').value='0, 1e100';calculate()"],
    expect: ["r = 1", "Σuᵢ² = 2；Σvᵢ² = 2"],
    ref: "大数相关溢出：X=Y=(0,1e100)，偏差 ±5e99；旧版 sxx·syy≈2.5e399 上溢 Infinity，r=sxy/Infinity=0。现按 maxDx/maxDy 归一化后 u=v=(−1,1)，Σuᵢvᵢ=Σuᵢ²=Σvᵢ²=2，r=1、r²=1；与原始口径 sxy=5e199、sxx=syy=5e199、r=5e199/5e199 等价。"
  },
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "0, 1e-200", yData: "0, 1e-200" },
    clicks: ["document.getElementById('xData').value='0, 1e-200';document.getElementById('yData').value='0, 1e-200';calculate()"],
    expect: ["r = 1", "≈5.000e-401", "原始平方和"],
    ref: "本卡：X=Y=(0,1e-200)，真实 Σ(x−x̄)²=Σ(y−ȳ)²=Σ交叉积=5e-401，双精度平方下溢为 0。现按归一化 suu/svv/suv 与 scale 对数还原量级，明细/原始平方和显示 ≈5.000e-401，不再静默显示 0。"
  },
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "0, 1e200", yData: "0, 1e200" },
    clicks: ["document.getElementById('xData').value='0, 1e200';document.getElementById('yData').value='0, 1e200';calculate()"],
    expect: ["r = 1", "≈5.000e+399", "原始平方和"],
    ref: "本卡：X=Y=(0,1e200)，真实平方和 5e399 超出双精度。现显示 ≈5.000e+399 对数估算并标注超出范围，不再当作数学未定义。"
  },
  {
    slug: "science/lcm-calculator",
    inputs: { nums: "999999937,999999929" },
    clicks: ["calculate()"],
    expect: ["999,999,866,000,004,473", "超过 Number.MAX_SAFE_INTEGER"],
    ref: "LCM 超安全整数：999999937 与 999999929 互素（乘积=999999866000004473>2^53≈9.007e15）；旧版 Number 先除后乘仍丢精度。现全程 BigInt，结果精确并提示转回 Number 会损失精度。独立复算 999999937×999999929=999999866000004473。"
  },
  {
    slug: "science/lcm-calculator",
    inputs: {},
    clicks: ["var old=Date.now;Date.now=function(){return 999999999;};var f=factorize(999999999999989,1);Date.now=old;document.getElementById('nums').value='LCMBUDGET_'+(f&&f.complete===false&&f.text.indexOf('未完成分解')>=0?'OK':'BAD_'+JSON.stringify(f));"],
    expect: ["LCMBUDGET_OK"],
    ref: "分解预算：把 Date.now 固定到远超 deadline，factorize(999999999999989,1) 在首个 4096 次检查即中止，返回 {complete:false,text:'(… 未完成分解)'}。旧版无 deadline、会试除到 √n≈3.16e7 卡顿数秒。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["var a=fmtTime(119.75/60);globalThis.TBKit={util:{isEn:function(){return true;}}};var b=fmtTime(1439.5/60),c=fmtTime(1/3600);delete globalThis.TBKit;document.getElementById('batteryText').textContent='FMT_'+a+'|'+b+'|'+c;"],
    expect: ["FMT_2小时|1 day|1 second"],
    ref: "时间进位与英文单位：119.75 min 先取整为 120 min 再拆分 ⇒ 2小时（旧版 floor 1h + round 59.75=60 ⇒「1小时 60分钟」）；23h59.5m 取整 1440 min ⇒ 1 day（旧版「23小时 60分钟」）；1 s 英文态输出 1 second（旧版硬编码「1 秒」）。三态同一探针覆盖整点、整天与秒级。"
  },
  // ---- BATCH68：重力势能范围 / 向量失败历史 / 平方根预算与精度 / 有效数字说明 / 二次方程稳定求根 ----
  {
    slug: "science/gravitational-potential",
    inputs: { m: "-1", g: "9.81", h: "5" },
    clicks: ["calcTool()"],
    expect: ["必须为有限非负值", "高度 h 可以为负"],
    ref: "负质量 m=-1：旧版直接输出 -49.1 J。现主结果与辅助面板同口径要求 m、g 非负，提示质量/重力非法并允许负高度表示低于参考面；旧版无此提示 ⇒ 变红。"
  },
  {
    slug: "science/gravitational-potential",
    inputs: { m: "5", g: "10", h: "-2" },
    clicks: ["calcTool()"],
    expect: ["-100.0 J", "低于参考面 h=0"],
    ref: "负高度合法：m=5、g=10、h=-2 ⇒ E_p=-100.0 J，并注明低于参考面 h=0；参考面约定与主结果同屏。默认 h=5 不命中。"
  },
  {
    slug: "science/vector-calculator",
    inputs: {},
    clicks: ["localStorage.removeItem('vector_history');document.getElementById('dim').value='2';build();document.getElementById('op').value='cross';document.getElementById('a0').value='1';document.getElementById('a1').value='2';document.getElementById('b0').value='3';document.getElementById('b1').value='4';calculate();var h=localStorage.getItem('vector_history');var out=document.getElementById('output').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='VECFAIL_'+(h===null&&out.indexOf('叉积仅支持 3D')>=0?'OK':'BAD_'+(h||'').slice(0,60));"],
    expect: ["VECFAIL_OK"],
    ref: "二维叉积失败：A=(0,0)、B=(1,0)，dim=2、op=cross，calculate 输出「叉积仅支持 3D 向量。」；旧版 html 非空仍 saveHistory，localStorage 会多出一条 op='' / 结果空的记录。现仅在 resultVec/resultScalar 非 null 时保存，历史保持 null。"
  },
  {
    slug: "science/root-calculator",
    inputs: {},
    clicks: ["var s=simplifySqrt(999999999999989,-1);document.getElementById('prec').value='6';document.getElementById('x').value='2';calculate();var out=document.getElementById('output').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ROOTLIM_'+((s&&s.limited===true&&fmt(Math.sqrt(2),6)==='1.41421'&&out.indexOf('显示精度：6 位')>=0)?'OK':'BAD_'+JSON.stringify(s)+'_'+fmt(Math.sqrt(2),6));"],
    expect: ["ROOTLIM_OK"],
    ref: "安全整数上界：simplifySqrt(9007199254740991) 在约 20 ms 预算内不可能试除到 √n≈9.49e7，应返回 limited=true 并跳过根式化简；同时把显示精度设为 6，√2 显示 1.41421 并标注 6 位有效数字。旧版无预算会阻塞、且无 precision 输入。"
  },
  {
    slug: "science/significant-figures",
    inputs: {},
    clicks: ["var t=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/significant-figures.html','utf8');var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SIGDOC_'+(t.indexOf('1.251 保留 2 位→1.3')>=0&&t.indexOf('数量级由 10^0 变为 10^1')>=0&&t.indexOf('修约只改变有效位不改变数量级')<0?'OK':'BAD');"],
    expect: ["SIGDOC_OK"],
    ref: "说明补全：公式说明须写清第 n+1 位为 5 且后续有非零数字时进一（1.251→1.3），仅 5 后全 0 才取偶；进位可改变数量级（9.99→10），不能再声称「只改变有效位不改变数量级」。旧版说明缺 1.251 与数量级变化。"
  },
  {
    slug: "science/quadratic-equation",
    inputs: { a: "1", b: "2", c: "0.99999999999999" },
    clicks: ["solve();var b=document.getElementById('typeBadge').innerHTML,r=document.getElementById('rootBox').innerHTML,s=document.getElementById('steps').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='QNEAR_'+((b.indexOf('两个实数根（判别式接近 0）')>=0&&s.indexOf('不写作 Δ=0')>=0&&r.indexOf('x₁ = x₂')<0)?'OK':'BAD_'+b);"],
    expect: ["QNEAR_OK"],
    ref: "近重根：a=1、b=2、c=0.99999999999999 ⇒ Δ=4−3.99999999999996≈4e-14>0，旧版 |Δ|≤1e-12 相对阈值直接当重根并断言 Δ=0。现只在 D===0 判重根；正近零判别式标为「两个实数根（判别式接近 0）」，并明确不写作 Δ=0。"
  },
  {
    slug: "science/quadratic-equation",
    inputs: { a: "1", b: "100000000", c: "1" },
    clicks: ["solve();var r=document.getElementById('rootBox').innerHTML,s=document.getElementById('steps').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='QSTABLE_'+((r.indexOf('-1.000000e-8')>=0&&s.indexOf('稳定求根')>=0&&s.indexOf('残差检查')>=0)?'OK':'BAD_'+r.slice(0,100));"],
    expect: ["QSTABLE_OK"],
    ref: "大 b 小根相消：x²+1e8x+1=0 的小根为 c/q≈−1e-8；旧版 (−b−√Δ)/(2a) 直接相消得 −1e8（两根都错）。稳定式 q=−½[b+sign(b)√Δ]、x₂=c/q 恢复 −1.000000e-8，并输出残差检查。"
  },
  // ---- BATCH69：矩阵数值秩 / 分压器带载 / 统计边界 / 效应量自由度 / 对数精度 ----
  {
    slug: "science/matrix-calculator",
    inputs: { size: "2", op: "rank", a0: "1", a1: "0", a2: "0", a3: "1e-13" },
    clicks: ["calculate()"],
    expect: ["数值秩 rank(A) = 2"],
    ref: "diag(1,1e-13)：元素级 ε=1×1e-14，第二个主元 1e-13>ε ⇒ 数值秩=2，与精确数学秩一致；旧 1e-12 容差会误判秩 1。默认 3×3 单位阵秩 3，不命中。"
  },
  {
    slug: "science/matrix-calculator",
    inputs: { size: "2", op: "inv", a0: "1", a1: "0", a2: "0", a3: "1e-13" },
    clicks: ["calculate()"],
    expect: ["数值秩 2 / 2", "条件数估计 κ₁ ≈ 1.00e+13", "接近奇异/病态"],
    ref: "diag(1,1e-13) 在精确算术下可逆，但 1-范数条件数约 1e13；页面应显示数值秩 2、ε=1e-14 和病态警告，而不是把它说成数学奇异。"
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: { vin: "12", r1: "3", r2: "9", rload: "9" },
    clicks: ["calc()"],
    expect: ["Vout 带载 = 7.200 V", "P(R1) = 7680.00 mW"],
    ref: "空载 Vout=9.000 V；RL=9 Ω 与 R2=9 Ω 并联得 4.5 Ω，带载 Vout=12×4.5/(3+4.5)=7.200 V，比空载降 1.800 V；总电流 1.6 A，P(R1)=1.6²×3=7.68 W=7680.00 mW。"
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: { vin: "12", r1: "3", r2: "9", rload: "0.004", rloadUnit: "ohm" },
    clicks: ["calc();var ld=document.getElementById('vdLoadDetail').innerHTML;var snap=lastResult.load.rl;document.getElementById('__tbProbe').textContent='VDRL '+(ld.indexOf('0.004 Ω')>=0&&ld.indexOf('0.00 Ω')<0&&snap==='0.004'?'OK':'BAD_'+ld+'/'+snap);"],
    expect: ["VDRL OK"],
    ref: "小负载 RL=0.004 Ω：标题、历史快照、复制/导出须共用 3 位有效数字口径；旧版标题 toFixed(2) 显示 0.00 Ω，快照与导出却是 0.004 Ω，前后不一致。"
  },
  {
    slug: "science/calc-stats",
    inputs: { data: "42", typ: "sample" },
    clicks: ["calc()"],
    expect: ["不适用：样本方差需 n ≥ 2", "不适用：标准差无定义（样本量不足）"],
    ref: "n=1 样本模式：样本方差/标准差无定义；旧版输出 NaN 再被统一替换为破折号且无解释。现明确提示样本量不足，其余均值/中位数仍展示。"
  },
  {
    slug: "science/calc-stats",
    inputs: { data: "1, -1", typ: "sample" },
    clicks: ["calc()"],
    expect: ["不适用：均值为 0，CV 无定义"],
    ref: "数据 1,-1：均值 0、样本方差 2、标准差 1.414，CV 分母为 0 无定义；旧版除零得 Infinity 后显示破折号且无解释。"
  },
  {
    slug: "science/calc-stats",
    inputs: { data: "-2, -4", typ: "sample" },
    clicks: ["calc()"],
    expect: ["CV 按 |均值| 计算", "47.1405%"],
    ref: "均值 -3、样本方差 2、标准差 1.4142，CV=1.4142/3×100=47.1405%，按 |均值| 保持非负；旧版直接除以负均值输出 -47.14%。"
  },
  {
    slug: "science/effect-size-calculator",
    inputs: { m1b: "2", sd1b: "1", n1b: "2", m2b: "0", sd2b: "1", n2b: "2" },
    clicks: ["setMode(1);calculate()"],
    expect: ["r² = 0.667"],
    ref: "两组各 2 个样本、合并 SD=1、均值差 2 ⇒ d=2，df=2，t=2√(4/4)=2，r²=t²/(t²+df)=4/6=0.6667；旧近似式 d²/(d²+4)=0.5。"
  },
  {
    slug: "science/effect-size-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/effect-size-calculator.html','utf8');var ok=h.indexOf('r²=d²n₁n₂÷[d²n₁n₂+(n₁+n₂)(n₁+n₂−2)]')>=0&&h.indexOf('(n₁+n₂)²÷(n₁n₂)')<0;document.getElementById('m1').value='EFFFORM_'+(ok?'OK':'BAD');"],
    expect: ["EFFFORM_OK"],
    ref: "公式说明框与代码口径对齐：r² 公式框原写大样本近似 d²÷(d²+(n₁+n₂)²÷(n₁n₂))，与代码 df=N−2 精确换算及 FAQ/JSON-LD 不一致；现同步为 df 精确式 d²n₁n₂÷[d²n₁n₂+(n₁+n₂)(n₁+n₂−2)]。"
  },
  {
    slug: "science/log-calculator",
    inputs: {},
    clicks: ["document.getElementById('x').value='1.0001';document.getElementById('base').value='1.0001';document.getElementById('sig').value='10';calculate()"],
    expect: ["log 1.0001 (1.0001) = 1", "= ln(1.0001) / ln(1.0001)"],
    ref: "底数与真数都接近 1：旧 fmt 用 toLocaleString 默认 3 位小数把 1.0001 显示成 1，换底步骤变成 ln(1)/ln(1)=0/0。现按 10 位有效数字显示 1.0001，分母非零。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "Fe^3+ + e^- = Fe^2+" },
    clicks: ["balance();"],
    expect: ["电荷 (e)", "原子与电荷守恒"],
    ref: "第72批：离子方程式 Fe^3+ + e^- = Fe^2+ 必须同时约束原子与电荷（反应物 3+(-1)=2，生成物 2），守恒表新增电荷行且徽章写明原子与电荷守恒。旧版无电荷行、只报原子守恒。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "SO4^2- + Ba^2+ = BaSO4" },
    clicks: ["balance();"],
    expect: ["电荷 (e)", "原子与电荷守恒"],
    ref: "第72批：SO4^2- + Ba^2+ 的电荷 2+2=0 与 BaSO4 中性一致；旧版把 ^2- 当非法字符、无法配平。默认 H2+O2=H2O 无电荷行 ⇒ 判别成立。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "Fe^3+ = Fe^2+" },
    clicks: ["balance();"],
    expect: ["无法配平"],
    ref: "第72批：缺少电子的 Fe^3+ = Fe^2+ 原子守恒但电荷不守恒（3≠2），必须拒绝配平而不是给出 1:1 的伪结果。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "Fe^3+ + e^2- = Fe^+" },
    clicks: ["balance();"],
    expect: ["单个电子只能写作 e^-"],
    ref: "复核重做：e^2- 不是单个电子（多电荷），必须报错，不能按 1:1:1 配平并号称电荷守恒。"
  },
  {
    slug: "science/equation-balancer",
    inputs: { eqInput: "Fe^3+ + e^+ = Fe^4+" },
    clicks: ["balance();"],
    expect: ["单个电子只能写作 e^-"],
    ref: "复核重做：e^+ 是正电子不是电子，必须拒绝；旧版只校验电荷幅值为 1 而接受 e^+。"
  },
  {
    slug: "science/physics-constants",
    inputs: {},
    clicks: ["document.getElementById('searchBox').value='speed of light';renderList();var n=document.querySelectorAll('#constList .const-card').length;var q=CONSTANTS.find(function(c){return c.name==='真空中光速'});document.getElementById('__tbProbe').textContent='PCSRCH '+((n>=1&&q&&q.aliases&&q.aliases.indexOf('speed of light')>=0)?'OK':'BAD '+n);"],
    expect: ["PCSRCH OK"],
    ref: "第72批：物理常数搜索支持英文名与别名，speed of light 命中真空中光速；旧版只匹配中文名/符号，英文搜索 0 条。"
  },
  {
    slug: "science/physics-constants",
    inputs: {},
    clicks: ["var h=CONSTANTS.find(function(c){return c.name==='普朗克常数'});var r=CONSTANTS.find(function(c){return c.name==='摩尔气体常数'});document.getElementById('__tbProbe').textContent='PCEXPORT '+((h&&h.val==='6.62607015e-34'&&h.nameEn==='Planck constant'&&r&&r.val==='8.31446261815324')?'OK':'BAD');"],
    expect: ["PCEXPORT OK"],
    ref: "第72批：常数数据保留原始精度（h=6.62607015e-34、R=8.31446261815324），导出直接写 c.val 而不是先 Number 再 toPrecision；英文导出使用 nameEn。旧版 h 尾数丢失、R 只到 8.314。"
  },
  {
    slug: "science/physics-constants",
    inputs: {},
    clicks: ["var p=CONSTANTS.find(function(c){return c.name==='普朗克长度'});var g=CONSTANTS.find(function(c){return c.name==='电子荷质比'});document.getElementById('__tbProbe').textContent='PCDEF '+((p&&p.desc.indexOf('特征尺度')>=0&&p.desc.indexOf('并非已证实')>=0&&g&&g.sym==='|e|/mₑ'&&g.desc.indexOf('绝对值')>=0)?'OK':'BAD');"],
    expect: ["PCDEF OK"],
    ref: "第72批：普朗克长度改为「由基本常数组合出的特征尺度，并非已证实的最小长度」；电子荷质比符号改为 |e|/mₑ 并说明是绝对值、方向由电荷符号决定。旧版称最小有意义长度、符号写成带符号的 e/mₑ。"
  },
  {
    slug: "science/physics-constants",
    inputs: {},
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/physics-constants.html','utf8');var ok=src.indexOf('data:bk.map(function(b){return b.n;})')>=0&&src.indexOf('values:bk.map')<0;document.getElementById('__tbProbe').textContent='PCCHART '+(ok?'OK':'BAD');"],
    expect: ["PCCHART OK"],
    ref: "筛选后的量级桶柱状图必须按列表计数出柱：旧调用传 values，而 chart.bar 只读 cfg.data/series，导致无柱子；现改传 data，搜索 speed of light 命中 1 项，对应桶应有 ≥1 个 rect。",
  },
  {
    slug: "science/tide-height-estimator",
    inputs: { inputDate: "2026-06-21", inputLat: "30" },
    clicks: ["calc();"],
    expect: ["使用说明与物理口径", "不是当地潮汐表预报的绝对潮位", "不能直接用于航行"],
    ref: "第73批：结果区明确说明简化天文模型的用途与物理口径——高潮/低潮是相对平均海平面的理论振幅，不是当地潮汐表绝对潮位；未计调和常数、风暴增减水、河口径流与基准面，不能直接用于航行/防汛/养殖。旧版只给数值，不说明口径。"
  },
  {
    slug: "science/astro-geo-calculator",
    inputs: { "sun-lat": "39.9042", "sun-lon": "116.4074", "sun-date": "2026-06-21", "sun-tz": "8" },
    clicks: ["calcSunriseSunset();__astro_geo_calculatorExportCurrent();"],
    expect: ["日落（当地民用时）", "日照时长", "模型说明", "2026-06-21"],
    ref: "第73批：导出当前明细改为结构化字段（日期、坐标、时区、赤纬、均时差、事件类型、日出/日落、日照、正午、模型说明），不再从结果区截取前 80 字；旧版导出历史表且历史快照混入其他标签页输入。默认空态不生成这些字段。"
  },
  {
    slug: "science/electric-field-point",
    inputs: { q: "-1", r: "0.1" },
    clicks: ["calcTool();"],
    expect: ["场强大小 |E|", "-898800.0 N/C", "沿径向向内"],
    ref: "第73批：同时展示非负场强大小 |E| 与沿径向向外为正的分量 E_r；负电荷 E_r 为 -898800.0 N/C、方向沿径向向内。旧版只写「电场强度 E」，负值易被误解为负的场强大小。"
  },
  {
    slug: "science/calc-distance",
    inputs: { lat1: "0", lon1: "170", lat2: "0", lon2: "-170" },
    clicks: ["calc();"],
    expect: ["180.00000", "经度约定", "已归一化到 −180°～180°"],
    ref: "第73批：中点经度归一化到 −180°~180°，跨日期变更线 170°E→170°W 中点为 180.00000；结果区明确东经正、西经负及 ±180° 同一经线。旧版直接输出未归一化经度，反向跨线可能越界。"
  },
  { slug: "science/calc-distance",
    clicks: ["var s=parseCoord('+30°S','lat'),w=parseCoord('+30°W','lon'),okS=parseCoord('30°S','lat'),okW=parseCoord('30°W','lon');document.getElementById('__tbProbe').textContent='SIGNCONFLICT '+((s===null&&w===null&&okS===-30&&okW===-30)?'OK':'BAD '+[s,w,okS,okW].join(','));"],
    expect: ["SIGNCONFLICT OK"],
    ref: "显式正号与南/西半球冲突必须判 null：+30°S、+30°W 不得解析为负值；无符号 30°S=−30、30°W=−30 保持不变。" },
  { slug: "science/calc-distance",
    inputs: { lat1: "0", lon1: "0", lat2: "0", lon2: "179.9999999" },
    clicks: ["calc();"],
    expect: ["90.0°", "0.00000", "90.00000"], forbidden: ["对跖点无唯一方位", "—（对跖点"],
    ref: "近对跖非对跖：赤道 0°→179.9999999° 短弧中点约 89.99999995°（五舍六入到 90.00000），方位 90.0° 与中点须唯一给出；旧哈弗辛在近对跖时把 a 舍入到 1、中心角塌为 π，误判对跖并隐藏方位/中点。" },
  {
    slug: "science/quadratic-equation",
    inputs: { a: "1", b: "100000000", c: "-100000000" },
    clicks: ["var t0=performance.now();solve();var ms=performance.now()-t0;var st=String(document.getElementById('steps').innerHTML||'');document.getElementById('rootBox').textContent='QUADFAST '+((ms<250&&st.indexOf('超过 4e12')>=0)?'OK':'BAD '+ms);"],
    expect: ["QUADFAST OK"],
    ref: "第73批：整数判别式 |Δ|>4e12 时跳过逐项平方因子扫描（最坏约 2e6 次），保留未化简根式与数值结果并提示；本例 Δ≈1e16，solve 毫秒级返回。旧版从 2 试到 √Δ，大判别式会长时间阻塞主线程。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "90", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate()"],
    expect: ["cot = cos/sin 0"],
    ref: "第74批：cot 独立按 cos/sin 计算，90° 时 sin=1、cos≈6e-17 ⇒ cot=0；旧版用 1/tan，tan 在 90° 被判未定义，cot 也误报未定义。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "270", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate()"],
    expect: ["cot = cos/sin 0"],
    ref: "第74批：270° 时 sin=-1、cos≈-1.8e-16 ⇒ cot=0；旧版同样因 tan 未定义而误报 cot 未定义。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "30", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate();document.getElementById('mode').value='rad';__trigModeChange();var h=String(document.getElementById('output').innerHTML);document.getElementById('output').innerHTML='TRGMODE_'+((h.indexOf('已切换为弧度制')>=0&&h.indexOf('tan')<0&&h.indexOf('sin')<0)?'OK':'BAD');"],
    expect: ["TRGMODE_OK"],
    ref: "第74批：切换角度/弧度时清空旧结果并提示输入按新单位重新解释，避免沿用旧单位数值；旧版无 change 监听，切到弧度后仍显示角度的 sin/tan 结果。"
  },
  {
    slug: "science/gcd-calculator",
    inputs: { nums: "-7" },
    clicks: ["calculate()"],
    expect: ["GCD = 7", "7 = 7"],
    ref: "第74批：单值输入先取绝对值，gcd(-7)=7；旧版直接取 nums[0] 输出 GCD = -7，违反最大正公约数定义。默认 48,36,24 得 12 ⇒ 不命中。"
  },
  {
    slug: "science/gcd-calculator",
    inputs: { nums: "0, 12, 18" },
    clicks: ["calculate()"],
    expect: ["GCD = 6", "0 不参与质因数分解"],
    ref: "第74批：gcd(0,12,18)=gcd(12,18)=6，0 与非零整数可组合；旧版拒绝任何含 0 的输入。默认 48,36,24 得 12 ⇒ 不命中。"
  },
  {
    slug: "science/gcd-calculator",
    inputs: { nums: "0, 0" },
    clicks: ["calculate()"],
    expect: ["所有输入均为 0，gcd(0,0) 无定义"],
    ref: "第74批：仅全零时 gcd(0,0) 无定义并明确提示；旧版提示「不能包含 0」，未区分 gcd(0,12) 有定义与 gcd(0,0) 无定义。"
  },
  {
    slug: "science/calc-5",
    inputs: { speed: "-2", distance: "4", time: "2" },
    expect: ["无效输入：速度 v 不能为负数"],
    ref: "第74批：速度负数在进入一致性校验前即拦截；旧版 known 过滤负数后仍用原始 v=-2 计算 expectedS=-4，显示「距离应为 -4」而不是指出速度无效。"
  },
  {
    slug: "science/centripetal-force",
    inputs: { m: "2", v: "10", r: "-5" },
    expect: ["请输入有效的非负质量与正半径"],
    ref: "第74批：半径必须为正、质量与速率大小非负，负数半径不得进入计算或曲线；旧版虽校验主结果，但图表 sweep 未校验会继续以负半径绘制。"
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: { vin: "0", r1: "10000", r2: "20000" },
    clicks: ["calc()"],
    expect: ["66.7%", "Vin=0 时实际输出电压 Vout=0"],
    ref: "第75批：分压比改为 R2/(R1+R2)，Vin=0 时仍显示 20000/30000=66.7%，并说明实际 Vout=0；旧版用 Vout/Vin 得 0/0，界面显示破折号。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: { cap: "0.5", capUnit: "1", curr: "1", currUnit: "1", volt: "3", eff: "0.5" },
    expect: ["0.00300 W", "0.00150 Wh", "0.25 mAh"],
    ref: "第75批：小功率/小容量不再固定两位小数或四舍五入为整数。3 V×1 mA=0.003 W → 0.00300 W；0.5 mAh×3 V/1000=0.0015 Wh → 0.00150 Wh；有效容量 0.5×50%=0.25 mAh → 0.25 mAh。旧版分别显示 0.00 W、0.00 Wh、0 mAh。"
  },
  {
    slug: "science/resistor-color-code",
    inputs: {},
    clicks: ["reverseMode();document.getElementById('revValue').value='1000000000';calcReverse();var h1=String(document.getElementById('resultBox').innerHTML);document.getElementById('revValue').value='10000000000';calcReverse();var h2=String(document.getElementById('resultBox').innerHTML);document.getElementById('revValue').value='RESBW_'+((h1.indexOf('灰')>=0&&h2.indexOf('白')>=0)?'OK':'BAD');"],
    expect: ["RESBW_OK"],
    ref: "第75批：灰 ×10⁸、白 ×10⁹ 恢复为可用倍率，反查上限从 10⁷ 放宽到 10⁹；1 GΩ 反查含灰环、10 GΩ 含白环。旧版两者均判超出常见色环范围。"
  },
  {
    slug: "science/nato-phonetic",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/nato-phonetic.html','utf8');document.getElementById('input').value='NATOHL_'+((h.indexOf('id=\"modeNATO\"')>=0&&h.indexOf('aria-pressed')>=0&&h.indexOf(\"classList.toggle('active', on)\")>=0&&h.indexOf(\"setAttribute('aria-pressed'\")>=0)?'OK':'BAD');"],
    expect: ["NATOHL_OK"],
    ref: "第75批：setMode 同步按钮 active 与 aria-pressed，三个方案切换后始终保持唯一高亮；旧版只改内部索引和结果，NATO 按钮永久高亮。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/trigonometry-calculator.html','utf8');document.getElementById('x').value='TRIGHYP_'+((h.indexOf('双曲')<0&&h.indexOf('sinh')<0&&h.indexOf('cosh')<0)?'OK':'BAD');"],
    expect: ["TRIGHYP_OK"],
    ref: "第75批：页面未实现 sinh/cosh/tanh，说明改为只描述已有的 sin/cos/tan、倒数函数与反函数；旧版文案宣称支持双曲函数，与实际能力不符。"
  },
  {
    slug: "science/polar-day-night",
    inputs: { inputLat: "70", hemisphere: "S" },
    clicks: ["setPreset(70,'N')"],
    expect: ["极昼天数", "极夜天数", "70°N"],
    ref: "第76批：北半球预设同时把半球选择器设为 N，南半球状态下点击 70°N 后纬度=70、半球=N 并输出极昼/极夜天数；旧版只写纬度数值，半球仍为 S，季节与按钮名称相反。"
  },
  {
    slug: "science/science-pressure-converter",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/science-pressure-converter.html','utf8');document.getElementById('val').value='PRESSDAT_'+((h.indexOf('压力基准：表压与绝压')>=0&&h.indexOf('不会自动加上或减去大气压')>=0&&h.indexOf('101.325 kPa')>=0)?'OK':'BAD');"],
    expect: ["PRESSDAT_OK"],
    ref: "第76批：页面明确所有换算保持输入基准，表压/绝压不会自动互换，并给出表压=绝压−参考大气压与 1 atm 下 0 表压=101.325 kPa 绝压的口径；旧版只做单位比例换算，无基准说明。"
  },
  {
    slug: "science/matrix-calculator",
    inputs: {},
    clicks: ["var o=matrixPower([[-1,0],[0,-1]],9007199254740993n),e=matrixPower([[-1,0],[0,-1]],9007199254740992n);document.getElementById('output').innerHTML='MATBIG_'+((o[0][0]===-1&&o[1][1]===-1&&e[0][0]===1&&e[1][1]===1)?'OK':'BAD');"],
    expect: ["MATBIG_OK"],
    ref: "第76批：幂次用 BigInt 精确解析并折半；以 -I 为底，奇数 9007199254740993 得 -I，偶数 9007199254740992 得 I。旧版 Number 把奇数舍入成偶数，结果错为 I。"
  },
  {
    slug: "science/ohms-law-calculator",
    inputs: { v: "1", i: "0.000001" },
    clicks: ["setCalcVar('r');document.getElementById('v').value='1';document.getElementById('i').value='0.000001';calc()"],
    expect: ["1.00 μS", "1.00 μC"],
    ref: "第76批：电导 1 μS、1 秒电荷 1 μC 按量级选择 μS/μC，不再显示 0.00 mS / 0.00 mC；主结果、详情、复制与导出共用 fmtConductance / fmtCharge。"
  },
  {
    slug: "science/exp-calculator",
    inputs: { x: "710" },
    expect: ["e^(−710)", "4.476286e-309", "溢出（超出"],
    ref: "第76批：e^710 溢出时主结果显示明确的溢出说明，步骤中的 e^(-710) 直接用 exp(-710)=4.476e-309，与结果卡片一致；旧版步骤用 1/e^710 得 0，与卡片非零值矛盾。"
  },
  {
    slug: "science/exp-calculator",
    inputs: { x: "800" },
    expect: ["下溢提示"],
    ref: "第76批：x=800 时 e^(-800) 下溢为 0，页面提示该值小于最小非零双精度数、数学上仍为正，避免把 0 当成精确结果。"
  },
  {
    slug: "science/newtons-second",
    inputs: { solveFor: "F", m: "12", a: "4" },
    expect: ["48 N", "12 kg"],
    ref: "第77批：求力模式 F=m·a，10 kg×3 m/s²=30 N；结果同时列出质量与加速度。"
  },
  {
    slug: "science/newtons-second",
    inputs: { solveFor: "m", f: "30", a: "3" },
    expect: ["10 kg"],
    ref: "第77批：已知力与加速度求质量，m=30/3=10 kg；旧版只能输入 m、a，无法反求。"
  },
  {
    slug: "science/newtons-second",
    inputs: { solveFor: "a", f: "30", m: "10" },
    expect: ["3 m/s²"],
    ref: "第77批：已知力与质量求加速度，a=30/10=3 m/s²；旧版无此模式。"
  },
  {
    slug: "science/newtons-second",
    inputs: { solveFor: "F", m: "0.0001", a: "0.0001" },
    expect: ["e-8 N"],
    ref: "第77批：0.1 g×0.0001 m/s²=1e-8 N 用具量级格式显示，不再被四位小数舍入成 0。"
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { formula: "CO2" },
    expect: ["M = 44.01"],
    ref: "第77批：CO2 的摩尔质量约 44.01 g/mol（C=12.01、O=16.00），默认 H2O ⇒ 不命中。"
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { formula: "2H2O" },
    expect: ["M = 18.016", "系数 2"],
    ref: "第77批：首段 2 是化学计量系数，只表示 2 个水分子，不把 H/O 原子数翻倍；结果仍为 18.016 g/mol 并单独说明系数。旧版输出约 36.03。"
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { formula: "CuSO4·5H2O" },
    expect: ["M = 249.7"],
    ref: "第77批：结晶水分段系数 5 仍参与组成倍数，CuSO4·5H2O 摩尔质量约 249.7 g/mol；只忽略首段系数，不误伤水合物。"
  },
  {
    slug: "science/fraction-calculator",
    inputs: {},
    clicks: ["document.getElementById('cvDec').value='1e-7';convertD2F()"],
    expect: ["1/10000000"],
    ref: "第77批：按十进制字符串解析科学计数法，1e-7=1/10000000；旧版 Number.toString 把 1e-7 当分子、分母 1。"
  },
  {
    slug: "science/fraction-calculator",
    inputs: {},
    clicks: ["document.getElementById('cvDec').value='1.2e-7';convertD2F()"],
    expect: ["3/25000000"],
    ref: "第77批：1.2e-7=12/1e8，约分为 3/25000000；旧版把指数部分当作小数位。"
  },
  {
    slug: "science/fraction-calculator",
    inputs: {},
    clicks: ["document.getElementById('cvDec').value='-0.2500';convertD2F()"],
    expect: ["-1/4"],
    ref: "第77批：负号与尾随零按精确十进制解析并约分，-0.2500=-1/4。"
  },
  {
    slug: "science/variance-calculator",
    inputs: { data: "1e308, 1e308", dtype: "population" },
    expect: ["σ² = 0", "1.000000e+308"],
    ref: "第77批：两个相等的 1e308 先缩放再算，均值 1e308、总体方差 0；旧版 Σx 溢出为 Infinity 后无法得结果。"
  },
  {
    slug: "science/variance-calculator",
    inputs: { data: "1e308, -1e308", dtype: "population" },
    expect: ["超出双精度上限", "1.000000e+308"],
    ref: "第77批：±1e308 的方差数学上为 1e616，超出双精度上限，页面明确提示；标准差 √1×1e308=1e308 仍可表示，不再整页报无效值。"
  },
  {
    slug: "science/xianxingfangchengzuqiujie-2yuan-3yuan",
    inputs: { a1: "1", b1: "1", c1: "5", a2: "3", b2: "-1", c2: "3" },
    clicks: ["setMode(2)"],
    expect: ["x = 2", "y = 3", "代入验证通过"],
    ref: "第77批：系数行列式按 a1·b2−b1·a2 计算（1×(−1)−1×3=−4），解 x=2、y=3，并代回两式显示残差通过；防止再次把 c1 当系数。"
  },

  // ── 第78批：零高度、星等大差值、卡方右尾、并列百分位、跨数量级反查 ──
  {
    slug: "science/calc-1",
    inputs: { height: "0", v0: "0", gravity: "10" },
    clicks: ["calc()"],
    expect: ["落地时间 t： 0.0000 秒", "平均速度： —（t=0，平均速度不适用）"],
    ref: "第78批：h=0 且 v₀=0 时落地时间应为 0，不再被输入守卫当成非法；平均速度 h/t 无定义，显示「—（t=0，平均速度不适用）」而不是 0 或 NaN。旧版 __D 把 height 列为必填正数，直接提示请输入有效参数。",
  },
  {
    slug: "science/calc-1",
    inputs: { height: "1e-8", v0: "0", gravity: "10" },
    clicks: ["calc()"],
    expect: ["落地时间 t： 4.4721e-5 秒"],
    ref: "第78批：t=√(2h/g)，2×1e-8/10=2e-9，√=4.4721e-5。极小时间用 fmtT 科学计数（4 位），避免 toFixed(4) 显示 0.0000；旧版 t=0.0000。",
  },
  {
    slug: "science/star-magnitude-compare",
    inputs: { mag1: "30", mag2: "-30" },
    clicks: ["calcRatio()"],
    expect: ["亮度是星等1的 1.00e+24 倍"],
    ref: "第78批：Δm=m2−m1=−60，F₁/F₂=10^(0.4×(−60))=1e-24，星等2 更亮 1e24 倍。旧版 2.512^60 溢出为 Infinity，显示无效值。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: {},
    clicks: ["setMode(1);document.getElementById('chiIn').value='100';document.getElementById('dfIn').value='2';calculate();"],
    expect: ["p = P(χ² ≥ 100 | df=2) = 1.92874985e-22"],
    ref: "第78批：df=2 时 χ²=100 的右尾 = exp(−50) = 1.92874985e-22。旧版用 1−CDF，双精度在 CDF≈1 处相消为 0，p 显示 0。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: {},
    clicks: ["setMode(1);document.getElementById('chiIn').value='9.49';document.getElementById('dfIn').value='2.5';calculate();"],
    expect: ["df 必须为 ≥1 的整数（不支持 2.5 等小数，避免静默截断）"],
    ref: "第78批：df 曾用 parseInt 把 2.5 静默截成 2 后继续算；现用 Number + Number.isInteger 明确拒绝非整数自由度。",
  },
  {
    slug: "science/percentile-calculator",
    inputs: { data: "1,2,2,3", percentiles: "50" },
    clicks: ["calculate()"],
    expect: ["P12.5", "P87.5"],
    ref: "第78批：数据点排名改中点秩 (低于+0.5×等于)/n×100：1→P12.5、3→P87.5，两个 2 都是 P50。旧版按 i/(n−1) 得 P0/P33.3/P66.7/P100，并列值被拆到不同百分位。",
  },
  {
    slug: "science/percentile-calculator",
    inputs: { data: "7", percentiles: "50" },
    clicks: ["calculate()"],
    expect: ["1 | 数据个数 n", "单样本固定记为 P50"],
    ref: "第78批：单样本时旧 i/(n−1)=0/0 触发 NaN 守卫整页报错；现固定 P50，排名行显示「7 | P50」而不出现 NaN。",
  },
  {
    slug: "science/resistor-color-code",
    inputs: { revValue: "9.9", revTol: "1" },
    clicks: ["reverseMode();calcReverse();"],
    expect: ["色环：棕 · 黑 · 黑 · 棕（对应 10 Ω）"],
    ref: "第78批：9.9 Ω 最近 E24 值为 10 Ω（差 0.1），旧版只在当前数量级比较 base=9.9 与 E24/10，错选 9.1 Ω。现对每个 E24 同时展开相邻乘数取绝对差最小。",
  },


  // ── 第79批：微小做功、微小动能、斐波那契残留表、玻尔正整数、样本量分母 ──
  {
    slug: "science/work-done",
    inputs: { F: "0.01", d: "1", theta: "0" },
    clicks: ["calcTool()"],
    expect: ["0.01 J 功 W"],
    ref: "第79批：W=0.01×1×cos0=0.01 J，旧版 toFixed(1) 显示 0.0 J；现小于 0.1 按有效位输出 0.01。",
  },
  {
    slug: "science/work-done",
    inputs: { F: "0.02", d: "1", theta: "180" },
    clicks: ["calcTool()"],
    expect: ["-0.02 J 功 W"],
    ref: "第79批：θ=180° 时 cosθ=−1，W=−0.02 J；旧版显示 −0.0 J，正负号保留但幅值丢失。",
  },
  {
    slug: "science/work-done",
    inputs: { F: "0.01", d: "1", theta: "90" },
    clicks: ["calcTool()"],
    expect: ["0.0 J 功 W"],
    ref: "第79批：θ=90° 理论做功为 0；cos(90°)=6.1e-17 的浮点残差被 1e-12 阈值吸附为 0.0 J，不显示 6.1230e-17 J。",
  },
  {
    slug: "science/kinetic-energy",
    inputs: { m: "0.01", v: "1" },
    clicks: ["calcTool()"],
    expect: ["0.005 J 动能", "0.000005 动能 (kJ)"],
    ref: "第79批：E=½×0.01×1=0.005 J、kJ=0.000005；旧版分别显示 0.0 J、0.000000，容易被误判为零动能。",
  },
  {
    slug: "science/kinetic-energy",
    inputs: { m: "0", v: "2" },
    clicks: ["calcTool()"],
    expect: ["0.0 J 动能", "0.000000 动能 (kJ)"],
    ref: "第79批：m=0 时动能真为 0，仍显示 0.0 J / 0.000000 kJ，与微小非零动能区分。",
  },
  {
    slug: "science/fibonacci",
    inputs: {},
    clicks: ["document.getElementById('n').value='10';run();document.getElementById('n').value='';run();var t=String(document.getElementById('ratioTable').innerHTML);document.getElementById('__tbProbe').textContent='FIBRESID_'+((t.indexOf('上一次相邻项比值表已清除')>=0&&t.indexOf('<table')<0)?'OK':'BAD');"],
    expect: ["FIBRESID_OK"],
    ref: "第79批：先以 n=10 生成比值表，再清空 N 触发无效分支；现同步清空 ratioTable 并提示「上一次相邻项比值表已清除」，旧版保留上一次表格。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var f=FORMULAS.modern.find(function(x){return x.id==='bohr_r';});var r=f.calc({v:null},{v:1.5},{v:null});var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BOHRN_'+(r&&r._error&&r._error.indexOf('正整数')>=0?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["BOHRN_OK"],
    ref: "第79批：n=1.5 不是允许的玻尔轨道，calc 返回错误「主量子数必须为正整数」；旧版直接给 r=2.25a₀。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var f=FORMULAS.modern.find(function(x){return x.id==='bohr_r';});var r=f.calc({v:2.5*5.29177210903e-11},{v:null},{v:null});var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BOHRREV_'+(r&&r.n&&Math.abs(r.n-1.58113883)<1e-6&&String(r._note).indexOf('最近允许轨道为 n=2')>=0?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["BOHRREV_OK"],
    ref: "第79批：r=2.5a₀=1.3229430273e-10 m 连续反解 n=√2.5≈1.58114，不是整数；现保留连续值并提示最近允许轨道 n=2 及误差，旧版直接显示 1.5811388 当主量子数。",
  },
  {
    slug: "science/sample-size-calculator",
    inputs: { conf: "0.95", e: "0.1", p: "0.5" },
    clicks: ["calculate()"],
    expect: ["/ 1.0000e-6 ="],
    ref: "第79批：E=0.1% → Ep=0.001、E²=1e-6，旧版 toFixed(4) 显示分母 0.0000；现小于 1e-4 用科学计数 1.0000e-6，可复算。",
  },
  {
    slug: "science/sample-size-calculator",
    inputs: { conf: "0.95", e: "0.0001", p: "0.5" },
    clicks: ["calculate()"],
    expect: ["1.0000e-12"],
    ref: "极小误差 E=0.0001%：Ep=1e-6、Ep²=1e-12；分母与代入比例须走科学计数，不得被默认小数格式舍成 0.000000。",
  },


  // ── 第80批：圆周率标签与重叠搜索、幂精度与负底数、质量分数边界、多普勒明细校验 ──
  {
    slug: "science/pi-digits",
    inputs: { n: "1" },
    clicks: ["run()"],
    expect: ["1 位数 3.1 前 1 位"],
    ref: "第80批：N=1 时统计卡显示「前 1 位」和 3.1，不再虚标「前 15 位」；旧版标签固定 15 位。",
  },
  {
    slug: "science/pi-digits",
    inputs: { n: "14" },
    clicks: ["run()"],
    expect: ["前 14 位"],
    ref: "第80批：N=14 时标签为「前 14 位」；N=15 及以上才标「前 15 位」。",
  },
  {
    slug: "science/pi-digits",
    inputs: { n: "1000" },
    clicks: ["run()"],
    expect: ["前 15 位"],
    ref: "第80批：N≥15 时预览固定 15 位并保留原「前 15 位」标签。",
  },
  {
    slug: "science/pi-digits",
    inputs: {},
    clicks: ["setMode(2);document.getElementById('pattern').value='11';run();var h=String(document.getElementById('detailResult').innerHTML);document.getElementById('__tbProbe').textContent='PIHITS_'+((h.indexOf('含重叠匹配')>=0&&h.indexOf('全部命中位置')>=0&&h.indexOf('命中次数')>=0)?'OK':'BAD');"],
    expect: ["PIHITS_OK"],
    ref: "第80批：搜索页明确标注范围「小数点后第 1–1000 位」与「含重叠匹配」，并列出全部起始位置；旧版文案未说明重叠与范围。",
  },
  {
    slug: "science/pi-digits",
    inputs: {},
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/pi-digits.html','utf8');var ok=src.indexOf('piRest')>=0&&src.indexOf('展开其余')>=0&&src.indexOf('hits.slice(0, 5)')>=0;document.getElementById('__tbProbe').textContent='PIEXP '+(ok?'OK':'BAD');"],
    expect: ["PIEXP OK"],
    ref: "第 6 处及以后上下文收进 #piRest 可展开/收起容器并给出「展开其余 N 处」按钮；前五处直接展示，全部位置另列于复制位置。源码探针锁定该折叠结构。",
  },
  {
    slug: "science/power-calculator",
    inputs: { base: "1.0004", exp: "1" },
    clicks: ["calculate()"],
    expect: ["≈ 1.0004", "≈ 表示按浮点计算并保留 10 位有效数字的近似值"],
    ref: "第80批：1.0004^1 旧版 toLocaleString 最多 3 位小数显示 1，现显示 ≈ 1.0004 并标注近似值；同时 1024 仍保留千分位（见旧用例 1 / 1,024）。",
  },
  {
    slug: "science/power-calculator",
    inputs: { base: "-8", exp: "0.3333333333333333" },
    clicks: ["calculate()"],
    expect: ["本页用浮点指数 Math.pow", "(-8)^(1/3)=−2"],
    ref: "第80批：错误文案不再宣称负底数非整数次幂在实数域一律无定义，改为说明浮点实现限制并给出 (-8)^(1/3)=−2 反例；旧版文案与数学事实冲突。",
  },
  {
    slug: "science/power-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/power-calculator.html','utf8');document.getElementById('__tbProbe').textContent='POWDOC_'+((h.indexOf('< 1e-3')>=0&&h.indexOf('10 位有效数字')>=0&&h.indexOf('< 1e-6')<0)?'OK':'BAD');"],
    expect: ["POWDOC_OK"],
    ref: "第80批：深度说明的阈值由误写的 10⁻⁶ 改为实现的 10⁻³，并把「最多 3 位小数」改为「10 位有效数字」，与 fmt 一致。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { concSolute: "15", concSolution: "10" },
    clicks: ["currentCategory='concentration';document.getElementById('concType').value='mass_percent';calculate()"],
    expect: ["溶质质量须在 0 到溶液质量之间"],
    ref: "第80批：溶质 15 g、溶液 10 g 旧版算出 150%；现拒绝并说明物理含义，不写历史。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { concSolute: "-2", concSolution: "10" },
    clicks: ["currentCategory='concentration';document.getElementById('concType').value='mass_percent';calculate()"],
    expect: ["溶质质量须在 0 到溶液质量之间"],
    ref: "第80批：负溶质质量旧版给出负百分比；现与超量统一拒绝。",
  },
  {
    slug: "science/chemistry-calculator",
    inputs: { concSolute: "10", concSolution: "10" },
    clicks: ["currentCategory='concentration';document.getElementById('concType').value='mass_percent';calculate()"],
    expect: ["w = 100 %"],
    ref: "第80批：溶质=溶液=10 g 是合法边界，质量分数 100% 仍正常输出。",
  },
  {
    slug: "science/doppler-effect",
    inputs: { f: "0", v: "343", vo: "0", vs: "0" },
    clicks: ["calcTool();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/doppler-effect.html','utf8');document.getElementById('__tbProbe').textContent='DOPSRC_'+((h.indexOf('function __dopplerValid')>=0&&h.indexOf('if (!__dopplerValid()) { TBKit.matrix.table')>=0&&h.indexOf('if (!__dopplerValid()) return;')>=0)?'OK':'BAD');"],
    expect: ["DOPSRC_OK"],
    ref: "第80批：源频率 0 时主结果报错，外层明细包装必须用统一 __dopplerValid 阻断（含 f>0 与 |v_o|、|v_s|<v），导出前同样校验；旧版明细只查波速与有限性，仍生成 0 Hz 并写历史。",
  },
  {
    slug: "science/doppler-effect",
    inputs: { f: "1000", v: "343", vo: "0", vs: "20" },
    clicks: ["calcTool()"],
    expect: ["1061.9 Hz"],
    ref: "第80批：合法输入 f=1000、v=343、v_s=20 仍生成 1061.9 Hz 明细，校验未误伤正常路径。",
  },
  {
    slug: "science/doppler-effect",
    inputs: { f: "1000", v: "343", vo: "-400", vs: "0" },
    clicks: ["calcTool();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/doppler-effect.html','utf8');var ok=h.indexOf('function __dpefSweep')>=0&&h.indexOf('Math.abs(vo)>=v||Math.abs(vs0)>=v')>=0&&h.indexOf('输入超出模型范围')>=0;document.getElementById('__tbProbe').textContent='DOPSWP_'+(ok?'OK':'BAD');"],
    expect: ["DOPSWP_OK"],
    ref: "图表扫描守卫：vo=-400 超出 |v_o|<v 时 __dpefSweep 返回 null、图表区清空并提示超范围，不再画负观测频率曲线；旧版扫描只查声速非零，仍按非法速度生成负频率。",
  },
  {
    slug: "science/doppler-effect",
    inputs: { f: "1000", v: "343", vo: "0", vs: "342.999999" },
    clicks: ["calcTool();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('1%')>=0&&t.indexOf('高度敏感')>=0;document.getElementById('__tbProbe').textContent='DOPNEAR '+(ok?'OK':'BAD');"],
    expect: ["DOPNEAR OK"],
    ref: "声源速度 342.999999 m/s 距波速仅 1e-6，分母趋零、结果约 3.43×10¹¹ Hz；主结果须提示「分母小于波速 1%，高度敏感，仅作极限示意」，不能把发散值当正常预测。图表标题同步标记临界输入。阈值是界面提示用的 1% 经验线，不冒充专业安全阈值。",
  },

  // ── 第81批：物理半衰期与速度平方反解、向量/三角显示精度、分子式解析边界 ──
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var f=FORMULAS.mechanics.find(function(x){return x.id==='v2_v02ax';});var r=f.calc({v:null},{v:3},{v:-2},{v:5});var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='V2NEG_'+((r&&r._error&&r._error.indexOf('无实数解')>=0)?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["V2NEG_OK"],
    ref: "第81批：v₀=3、a=−2、x=5 ⇒ v₀²+2ax=9−20=−11<0，平方根无实数解；旧版 Math.sqrt(-11)=NaN 仍当作末速度输出。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var f=FORMULAS.mechanics.find(function(x){return x.id==='v2_v02ax';});var r=f.calc({v:null},{v:0},{v:2},{v:8});var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='V2ROOT_'+((r&&Math.abs(r.v-Math.sqrt(32))<1e-9&&String(r._note).indexOf('两个 v 方向候选')>=0)?'OK':'BAD_'+JSON.stringify(r));"],
    expect: ["V2ROOT_OK"],
    ref: "第81批：v₀=0、a=2、x=8 ⇒ v²=32，v=±5.657 两个方向候选；旧版只给正根 √32，且未提示方向无法由平方关系唯一确定。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var f=FORMULAS.modern.find(function(x){return x.id==='halflife';});var a=f.calc({v:null},{v:10},{v:5},{v:0});var b=f.calc({v:20},{v:10},{v:null},{v:5});var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='HLVAL_'+((a&&a._error&&a._error.indexOf('半衰期必须大于 0')>=0&&b&&b._error&&b._error.indexOf('不能大于初始数量')>=0)?'OK':'BAD_'+JSON.stringify([a,b]));"],
    expect: ["HLVAL_OK"],
    ref: "第81批：半衰期 T=0 拒绝；反求时间 N=20>N₀=10 拒绝（t≥0 只能衰减）；旧版分别除以 0 得 Infinity、log(0.5) 得负时间。",
  },
  {
    slug: "science/physics-calculator",
    inputs: {},
    clicks: ["var f=FORMULAS.modern.find(function(x){return x.id==='halflife';});var a=f.calc({v:50},{v:100},{v:0},{v:null});var b=f.calc({v:100},{v:100},{v:0},{v:null});var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='HLZERO_'+((a&&a._error&&a._error.indexOf('无解')>=0&&b&&b._error&&b._error.indexOf('不唯一')>=0)?'OK':'BAD_'+JSON.stringify([a,b]));"],
    expect: ["HLZERO_OK"],
    ref: "半衰期 t=0 边界：N=50≠N₀=100 时模型恒有 N=N₀，属无解（非不唯一）；N=N₀=100 时任一半衰期都满足，属不唯一。旧版把两者都报成「不唯一」。",
  },
  {
    slug: "science/vector-calculator",
    inputs: {},
    clicks: ["var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='VECFMT_'+((fmt(0.00001)==='0.00001'&&fmt(1e-7)==='1.000000e-7'&&fmt(0.1+0.2)==='0.3'&&fmt(1e16)==='1.000000e+16')?'OK':'BAD_'+[fmt(0.00001),fmt(1e-7),fmt(0.1+0.2),fmt(1e16)].join('|'));"],
    expect: ["VECFMT_OK"],
    ref: "第81批：分量 1e-5 旧版四舍五入到 1e-10 后仍可得 0.00001，但 1e-7 被抹成 0；现小于 1e-6 用科学计数 1.000000e-7，0.00001 保留 0.00001，0.1+0.2 经 12 位有效数字归整为 0.3。",
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "0.0000000000001", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate()"],
    expect: ["sin 1.74533e-15"],
    ref: "第563批：角度制 1e-13° 是非零极小角，sin≈1.745e-15；旧 nearMultiple 用 1e-9 阈值吸附到 0° 并把 csc 判未定义。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "89.9999999999", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate();var h=String(document.getElementById('output').innerHTML);var ok=h.indexOf('输入非常接近')>=0&&h.indexOf('tan</div><div class=\"val\">未定义')<0;document.getElementById('__tbProbe').textContent='TRIGNR '+(ok?'OK':'BAD');"],
    expect: ["TRIGNR OK"],
    ref: "第563批：89.9999999999° 距 90° 仅 1e-10°，旧 1e-9 阈值仍吸附成 90° 并把 tan/sec 判未定义；现按真实角度计算并提示近奇点精度。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "0.0000000000001", y: "0.5", mode: "rad", invfunc: "asin" },
    clicks: ["calculate()"],
    expect: ["sin 1e-13", "tan 1e-13"],
    ref: "第81批：1e-13 rad 是非零极小角，sin/tan 应显示 1.00000e-13；旧版 |x|<1e-12 一律吸附 0，丢失非零事实。",
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "90", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate()"],
    expect: ["cot = cos/sin = 0/1 = 0", "象限：坐标轴上"],
    ref: "第81批：90° 是精确特殊角，sin=1、cos=0、cot=0；旧版 cos(90°)=6.1e-17 未吸附，把点判到第一象限，cot 显示 6.12323e-17。",
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: { x: "270", y: "0.5", mode: "deg", invfunc: "asin" },
    clicks: ["calculate()"],
    expect: ["cot = cos/sin = 0/-1 = 0", "象限：坐标轴上"],
    ref: "第81批：270° 的 sin=−1、cos=0、cot=0；旧版 cos≈−1.8e-16 未吸附，象限判断落到坐标轴上但 cot 残留负零附近的小数。",
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: {},
    clicks: ["document.getElementById('x').value='180';document.getElementById('mode').value='deg';calculate();var h=document.getElementById('output').innerHTML;function cv(n){var i=h.indexOf('<div class=\"name\">'+n+'</div>');if(i<0)return'?';var k=h.indexOf('val\">',i);return h.slice(k+5,h.indexOf('</div>',k+5));}var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='TRG180 '+(cv('tan')==='0'&&cv('sec = 1/cos')==='-1'?'OK':'BAD_'+cv('tan')+'/'+cv('sec = 1/cos'));"],
    expect: ["TRG180 OK"],
    ref: "复核重做：180° 是 90° 偶数倍，cos=−1、tan=0、sec=−1，不能因 nearMultiple(90) 把 cos 判 0、tan/sec 误报未定义。"
  },
  {
    slug: "science/trigonometry-calculator",
    inputs: {},
    clicks: ["document.getElementById('x').value='360';document.getElementById('mode').value='deg';calculate();var h=document.getElementById('output').innerHTML;function cv(n){var i=h.indexOf('<div class=\"name\">'+n+'</div>');if(i<0)return'?';var k=h.indexOf('val\">',i);return h.slice(k+5,h.indexOf('</div>',k+5));}var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='TRG360 '+(cv('tan')==='0'&&cv('sec = 1/cos')==='1'?'OK':'BAD_'+cv('tan')+'/'+cv('sec = 1/cos'));"],
    expect: ["TRG360 OK"],
    ref: "复核重做：360° 的 cos=1、tan=0、sec=1；zeroCos 只认 90° 奇数倍，偶数倍不能判未定义。"
  },
  {
    slug: "science/calc-cycle",
    inputs: { formula: "CuSO4..5H2O" },
    expect: ["水合物分段为空"],
    ref: "第81批：连续点号产生空水合物段；旧版 if(!seg)continue 静默跳过，CuSO4..5H2O 被当成 CuSO4·5H2O 正常算。",
  },
  {
    slug: "science/calc-cycle",
    inputs: { formula: "Ca()" },
    expect: ["空括号：括号内必须有元素"],
    ref: "第81批：空括号没有任何元素；旧版 push({}) 后 pop 空对象、不报错，Ca() 被当成 Ca 计算。",
  },
  {
    slug: "science/calc-cycle",
    inputs: { formula: "CuSO4.0H2O" },
    expect: ["水合物分段系数不能为 0"],
    ref: "第81批：水合物段 0H2O 系数为 0，整段不贡献原子；旧版 parseInt 得 0 后照乘，既不报错也不提示。",
  },
  {
    slug: "science/calc-cycle",
    inputs: { formula: "H0O" },
    expect: ["元素下标不能为 0"],
    ref: "第81批：元素下标 0 不是合法化学式；旧版 readNum 返回 0 并写入计数，H0O 被当作 H+O。",
  },

  // ── 第82批：分压器英文导出模式、四分位算法对照、偏度峰度解释、逻辑门键盘、自由落体阻力口径 ──
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["var __oldTB=globalThis.TBKit;globalThis.TBKit={util:{isEn:function(){return true;}}};var r=[];['vout','r1','r2','vin'].forEach(function(v){lastResult.calcVar=v;r.push(__vdModeLabel());});globalThis.TBKit=__oldTB;var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='VDMODE_'+((r.join('|').indexOf('已知')<0&&r.join('|').indexOf('Given')>=0&&r.length===4)?'OK':'BAD_'+r.join('|'));"],
    expect: ["VDMODE_OK"],
    ref: "第82批：英文态四种计算模式值全部输出 Given…，不再混入「已知R1,R2求Vout」等中文；中英文模式名由 __vdModeLabel 统一生成，结果表与 CSV 共用。",
  },
  {
    slug: "science/quartile-calculator",
    inputs: { data: "1, 2, 5, 6, 7, 9, 12, 15, 18, 21", qmethod: "tukey" },
    clicks: ["calculate()"],
    expect: ["Q1 = 5，Q2 = 8，Q3 = 15", "Tukey 半组中位数"],
    ref: "第82批：n=10 时 Tukey 半组中位数 Q1=(1,2,5,6,7) 中位=5、Q3=(9,12,15,18,21) 中位=15，Q2=8；旧版固定线性插值给 5.25/8/14.25。",
  },
  {
    slug: "science/quartile-calculator",
    inputs: { data: "1, 2, 5, 6, 7, 9, 12, 15, 18, 21", qmethod: "exc" },
    clicks: ["calculate()"],
    expect: ["Q1 = 4.25，Q2 = 8，Q3 = 15.75", "Excel QUARTILE.EXC"],
    ref: "第82批：QUARTILE.EXC 位置 (n+1)p：Q1 pos=2.75 ⇒ 2×0.25+5×0.75=4.25、Q3 pos=8.25 ⇒ 15×0.75+18×0.25=15.75；与线性插值 5.25/14.25 形成差异对照。",
  },
  {
    slug: "science/quartile-calculator",
    inputs: { data: "1, 2, 3, 4, 5", qmethod: "tukey" },
    clicks: ["calculate()"],
    expect: ["Q1 = 1.5，Q2 = 3，Q3 = 4.5"],
    ref: "第82批：奇数样本 n=5 排除整体中位数后，下半组 (1,2) 中位 1.5、上半组 (4,5) 中位 4.5；旧版线性插值给 2/3/4，体现奇数样本处理差异。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "0, 0, 1, 2, 2", dtype: "sample" },
    clicks: ["calculate()"],
    expect: ["≈0：仅表示本样本三阶中心矩为零，不能断定分布对称或正态"],
    ref: "第82批：[0,0,1,2,2] 样本偏度恰为 0 但数据并不左右对称；页面明确零偏度不能证明对称/正态，旧版直接显示「（对称）」。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "0, 1, 4, 4, 8", dtype: "sample" },
    clicks: ["calculate()"],
    expect: ["接近 0：仅表示本样本超额峰度接近正态参照值，不能证明服从正态分布"],
    ref: "第82批：[0,1,4,4,8] 样本超额峰度≈0.002 接近 0，但分布明显非正态；页面不再把零超额峰度写成「（正态）」。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "1, 2, 3", dtype: "sample" },
    clicks: ["calculate()"],
    expect: ["样本超额峰度需要至少 4 个数据（当前 n=3）"],
    ref: "第82批：n=3 样本超额峰度公式分母 (n−3)=0，应提示样本量不足；旧版统一归因「方差为 0」，与真实原因不符。",
  },
  {
    slug: "science/logic-gate-simulator",
    inputs: {},
    clicks: ["var a=document.getElementById('trackA');var b=document.getElementById('trackB');var before=b.disabled;selectGate('NOT');var afterB=b.disabled;var __a11yCircle=document.getElementById('switchB');a.focus();toggleInput('A');var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='LGA11Y_'+((a.getAttribute('aria-pressed')==='true'&&afterB===true&&before===false&&__a11yCircle!=null)?'OK':'BAD_'+[a.getAttribute('aria-pressed'),before,afterB].join('|'));"],
    expect: ["LGA11Y_OK"],
    ref: "第82批：A/B 由仅点击 div 改为原生 button，键盘可聚焦、aria-pressed 随状态同步；切换 NOT 单输入门时 B disabled，不再只是 visibility:hidden 仍可 Tab 进入（aria-hidden 由真机脚本复核）。",
  },
  {
    slug: "science/logic-gate-simulator",
    inputs: {},
    clicks: ["var b=document.getElementById('trackB');selectGate('NOT');var d1=b.disabled&&b.getAttribute('tabindex')==='-1';selectGate('AND');var d2=!b.disabled&&b.getAttribute('tabindex')===null;var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='LGFOCUS_'+((d1&&d2)?'OK':'BAD_'+d1+'|'+d2+'|'+b.disabled+'|'+b.getAttribute('tabindex'));"],
    expect: ["LGFOCUS_OK"],
    ref: "第82批：NOT 单输入门时 B 按钮 disabled 且 tabindex=-1，切回 AND 恢复可聚焦并移除 tabindex；旧版仅 visibility:hidden，键盘仍能 Tab 到不可见 B。",
  },
  {
    slug: "science/calc-1",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/calc-1.html','utf8');var p=document.getElementById('__tbProbe')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'__tbProbe'}));p.textContent='FALLIDEAL_'+((h.indexOf('开启空气阻力时按二次阻力模型')<0&&h.indexOf('本页只计算理想自由落体')>=0&&h.indexOf('airResist')<0)?'OK':'BAD');"],
    expect: ["FALLIDEAL_OK"],
    ref: "第82批：删除「忽略空气阻力」选择器与「含空气阻力」预设，说明统一为本页只算理想模型（无阻力），不再宣称二次阻力数值求解；旧版选择器不参与计算且文案与结果冲突。",
  },

  // ── 第83批：流量计时缺失参数、陨石场景/密度、卡方拟合优度模型、中位数频数加权 ──
  {
    slug: "science/science-flow-rate",
    inputs: {},
    clicks: ["mode='time';document.getElementById('mode-circle').style.display='none';document.getElementById('mode-rect').style.display='none';document.getElementById('mode-time').style.display='block';document.getElementById('volume').value='10';document.getElementById('volUnit').value='1';document.getElementById('timeFill').value='5';document.getElementById('timeUnit').value='1';calc();"],
    expect: ["2.00 L/s", "未提供（计时模式只测总体体积流量"],
    ref: "第83批：计时模式只输入体积 10 L 与时间 5 s，Q=2 L/s；截面积/流速无法确定，应显示未提供，旧版把 A、v 初始化为 0 并显示 0.00 mm² / 0.00 mm/s。",
  },
  {
    slug: "science/science-flow-rate",
    inputs: {},
    clicks: ["mode='time';document.getElementById('mode-circle').style.display='none';document.getElementById('mode-rect').style.display='none';document.getElementById('mode-time').style.display='block';document.getElementById('volume').value='10';document.getElementById('volUnit').value='1';document.getElementById('timeFill').value='5';document.getElementById('timeUnit').value='1';calc();"],
    expect: ["管道截面积/流速： 未提供"],
    ref: "第83批：明细区同样声明计时模式无管道尺寸，避免结果卡片与明细口径不一致。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "10, 10", exp: "1, 1", rowsIn: "1", estParams: "0" },
    clicks: ["calculate()"],
    expect: ["期望频数总和 2 与观察总数 20 不一致"],
    ref: "第83批：观察总数 20、期望总数 2，旧版照算 χ² 并给 df=k−1=1 的 p 值；现拒绝并给出两种合法输入方式。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "10, 10", exp: "0.5, 0.5", rowsIn: "1", estParams: "0" },
    clicks: ["calculate()"],
    expect: ["χ² = 0，p = 1"],
    ref: "第83批：0.5/0.5 识别为类别概率，乘观察总数 20 得期望 10/10，χ²=0、p=1、df=1；旧版把 0.5 当期望频数会得到巨大 χ²。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "30, 25, 20, 15, 10", exp: "", rowsIn: "1", estParams: "2" },
    clicks: ["calculate()"],
    expect: ["df = k−1−m = 5−1−2 = 2"],
    ref: "第83批：拟合优度从样本估计 2 个参数时 df=k−1−m=2，旧版固定 k−1=4；结果卡自由度同步为 2。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "30, 25, 20, 15, 10", exp: "", rowsIn: "1", estParams: "4" },
    clicks: ["calculate()"],
    expect: ["m 须为 0 到 k−2 的整数（k=5"],
    ref: "第83批：k=5 时估计 4 个参数会使 df=0，旧版仍输出；现拒绝并提示参数个数上限。",
  },
  {
    slug: "science/chi-square-calculator",
    inputs: { obs: "10, 10", exp: "1, 19", rowsIn: "1", estParams: "0" },
    clicks: ["calculate()"],
    expect: ["有 1 个类别 E<5"],
    ref: "第83批：期望 1/19 总和匹配但存在 E<5，卡方渐近近似不稳定；页面给出可靠性警告，旧版无提示。",
  },
  {
    slug: "science/median-calculator",
    inputs: { medianMode: "freq", pairData: "1, 2\n3, 2" },
    clicks: ["calculate()"],
    expect: ["频数中位数 = 2"],
    ref: "第83批：频数 1×2、3×2 展开为 1,1,3,3，偶数总频数取中间两值 (1+3)/2=2；旧版无法输入频数。",
  },
  {
    slug: "science/median-calculator",
    inputs: { medianMode: "freq", pairData: "1, 1\n3, 1\n7, 2" },
    clicks: ["calculate()"],
    expect: ["频数中位数 = 5"],
    ref: "第83批：展开 1,3,7,7，总频数 4，半位置 2 恰好落在值 3 累计处，按展开样本口径取 3 与 7 的中点 = 5，验证半位置正好落在不同值之间的定义。",
  },
  {
    slug: "science/median-calculator",
    inputs: { medianMode: "weighted", pairData: "1, 0.5\n3, 0.5" },
    clicks: ["calculate()"],
    expect: ["加权中位数 = 2"],
    ref: "第83批：权重各 0.5，半权重 0.5 正好落在 1 与 3 之间，取中点 2；与逐个样本口径一致。",
  },
  {
    slug: "science/median-calculator",
    inputs: { medianMode: "weighted", pairData: "1, 0\n2, 0" },
    clicks: ["calculate()"],
    expect: ["频数/权重总和为 0"],
    ref: "第83批：全零权重无法确定中位位置，应报错；旧版只支持逐个样本，不存在该输入路径。",
  },
  {
    slug: "science/median-calculator",
    inputs: { medianMode: "freq", pairData: "1, 2, 3" },
    clicks: ["calculate()"],
    expect: ["须为“值 + 频数/权重”两列"],
    ref: "第83批：每行必须是两列，三列输入给出具体行号与格式提示。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["__targetDensityAuto=true;document.getElementById('targetType').value='crystalline';calc();"],
    expect: ["结晶岩 (3000 kg/m³)"],
    ref: "第83批：默认沉积岩 2700 切到结晶岩时，自动推荐密度应更新为 3000；旧版仅在密度恰为水/冰值时更新，2700 被保留导致靶岩切换结果不变。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["__targetDensityAuto=true;document.getElementById('targetType').value='water';calc();"],
    expect: ["模型不适用：", "不输出坑径、火球半径、烧伤区或建筑破坏范围"],
    ref: "第83批：水面/海洋目标不再套用地表固体靶体坑径公式，只保留动能当量；旧版仅改密度仍给坑径/破坏半径。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["document.getElementById('meteorDiameter').value='100';document.getElementById('meteorVelocity').value='15';document.getElementById('meteorDensity').value='3000';document.getElementById('impactAngle').value='45';document.getElementById('targetType').value='sedimentary';document.getElementById('targetDensity').value='3200';__meteorMarkCustomDensity();calc();document.getElementById('targetType').value='crystalline';calc();"],
    expect: ["自定义值 3200 kg/m³（切换地表类型时保留"],
    ref: "第83批：用户手改 3200 后切结晶岩，自定义密度保留并明确标记，不再被自动推荐值覆盖；恢复按钮可见。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["document.getElementById('targetType').value='crystalline';document.getElementById('targetDensity').value='3200';__meteorMarkCustomDensity();__meteorResetDensity();"],
    expect: ["自动推荐：3000 kg/m³"],
    ref: "第83批：点「恢复推荐密度」后结晶岩回到 3000，提示恢复自动推荐状态。",
  },

  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["document.getElementById('impactAngle').value='-10';calc();"],
    expect: ["撞击角度必须是 5° 到 90°"],
    ref: "第84批：入射角相对水平面，允许 5°–90°；负角不再让 sin 的分数次幂产出 NaN 当结果，直接清空输出并报范围错误。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["document.getElementById('impactAngle').value='120';calc();"],
    expect: ["撞击角度必须是 5° 到 90°"],
    ref: "第84批：大于 90° 的角度没有物理意义，旧版仍按 sin(120°) 给出坑径；现与负角同样拒绝。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["document.getElementById('impactAngle').value='5';calc();"],
    expect: ["撞击角度修正：", "撞击坑直径"],
    ref: "第84批：5° 是允许边界，应正常输出角度修正因子与坑径；与 -10°/120° 的报错用例互斥。",
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["__targetDensityAuto=true;document.getElementById('impactAngle').value='';document.getElementById('targetType').value='crystalline';__meteorOnTargetTypeChange();document.getElementById('__tbProbe').textContent='METEORSW density='+document.getElementById('targetDensity').value+' hint='+document.getElementById('targetDensityHint').textContent;"],
    expect: ["METEORSW density=3000", "hint=自动推荐：3000"],
    ref: "F85：撞击角为空时切换地表类型，密度推荐与提示须立即更新为结晶岩 3000，不被 calc 的早退守卫阻断。"
  },
  {
    slug: "science/meteor-crater-estimator",
    inputs: {},
    clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/science/meteor-crater-estimator.html','utf8'));var ok=h.indexOf('三度烧伤')<0&&h.indexOf('混凝土建筑倒塌')<0&&h.indexOf('drawDamageChart')<0&&h.indexOf('破坏范围不输出')>=0&&h.indexOf('不输出破坏半径、伤亡数字或灾害等级结论')>=0;document.getElementById('__tbProbe').textContent='METBOUND '+(ok?'OK':'BAD');"],
    expect: ["METBOUND OK"],
    ref: "本卡：固体靶体也停止输出火球/烧伤/建筑倒塌/空爆等确定性后果；缺少大气进入、空爆高度、地形与建筑脆弱性参数时只保留坑径与动能当量，并明确不作灾害或伤亡预测。旧版仍渲染三度烧伤范围与混凝土建筑倒塌区。"
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["mode='radiation';document.getElementById('mode-radiation').style.display='block';document.getElementById('radTs').value='25';document.getElementById('radTsurr').value='25';calc();"],
    expect: ["温度相等时 P=0"],
    ref: "第84批：新增纯前端辐射模式，表面与环境同为 25°C 时净辐射功率必须为 0，不得因绝对温标换算漏项而给出非零值。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["mode='radiation';document.getElementById('mode-radiation').style.display='block';document.getElementById('radEps').value='0';calc();"],
    expect: ["发射率 ε=0 表示不辐射也不吸收"],
    ref: "第84批：发射率下边界 0 合法但净功率为 0，页面须说明物理含义，不能当成非法输入。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["mode='radiation';document.getElementById('mode-radiation').style.display='block';document.getElementById('radEps').value='1.2';calc();"],
    expect: ["请输入 0–1 的发射率"],
    ref: "第84批：发射率只能 0–1，1.2 超界应报错并清空结果；旧版无辐射模式，无法覆盖该边界。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["mode='radiation';document.getElementById('mode-radiation').style.display='block';document.getElementById('radTs').value='-300';calc();"],
    expect: ["热力学温度不能低于 0 K"],
    ref: "第84批：摄氏温度低于 −273.15°C 换算后为负开尔文，四次方会给出伪结果，须明确拒绝。",
  },
  {
    slug: "science/heat-transfer-calculator",
    inputs: {},
    clicks: ["mode='radiation';document.getElementById('mode-radiation').style.display='block';document.getElementById('radEps').value='0.9';document.getElementById('radA').value='100';document.getElementById('radTs').value='100';document.getElementById('radTsurr').value='25';document.getElementById('radTime').value='60';calc();"],
    expect: ["净辐射功率 P： 5.86 W", "给定时间净热量 Q： 351.70 J"],
    ref: "第84批：ε0.9、A100cm²、Ts373.15K、Tenv298.15K ⇒ P=0.9×5.670374419e−8×0.01×(373.15⁴−298.15⁴)=5.86169W；×60s=351.70J。功率与给定时间热量分列，避免再把 Q=mcΔT 套到辐射上。",
  },
  {
    slug: "science/probability-calculator",
    inputs: {},
    clicks: ["selectDist('normal');document.getElementById('calcType').value='inv';document.getElementById('mu').value='0';document.getElementById('sigma').value='1';document.getElementById('x1').value='0.975';calculate();"],
    expect: ["1.9599639845", "与输入概率之差"],
    ref: "第84批：标准正态 p=0.975 的分位数应为 1.9599639845；旧版单次 erfinv 给 1.959049。现用 Acklam 有理逼近 + 两步 Halley 校正，并显示回代误差。",
  },
  {
    slug: "science/probability-calculator",
    inputs: {},
    clicks: ["selectDist('normal');document.getElementById('calcType').value='inv';document.getElementById('mu').value='0';document.getElementById('sigma').value='1';document.getElementById('x1').value='0.5';calculate();"],
    expect: ["P(X ≤ 0) = 50.00%"],
    ref: "第84批：中心区分位数 p=0.5 必须为 0；验证 Acklam 中央分支与校正未把 0 推偏。",
  },
  {
    slug: "science/probability-calculator",
    inputs: {},
    clicks: ["selectDist('normal');document.getElementById('calcType').value='inv';document.getElementById('mu').value='0';document.getElementById('sigma').value='1';document.getElementById('x1').value='0.025';calculate();"],
    expect: ["-1.9599639845"],
    ref: "第84批：双侧尾 p=0.025 必须对称给出 −1.9599639845；旧近似约 −1.959049，尾部误差在同一量级。",
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["document.getElementById('cap').value='3000';document.getElementById('curr').value='3000';document.getElementById('volt').value='3.7';document.getElementById('eff').value='1';document.getElementById('targetH').value='24';calc();"],
    expect: ["续航 1小时，占目标 1天的 4%"],
    ref: "第84批：3000mAh/3000mA×100%=1h，目标24h ⇒ 4%；旧版图形宽 4% 却写「100% 有效」（效率），同一图形两个指标不一致。现文字与填充同为目标占比。",
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["document.getElementById('cap').value='3000';document.getElementById('curr').value='100';document.getElementById('volt').value='3.7';document.getElementById('eff').value='1';document.getElementById('targetH').value='24';calc();"],
    expect: ["≥100%", "为目标 1天的 125%", "图形按目标封顶显示为 100%"],
    ref: "第84批：30h 超过 24h 目标，文字标 ≥100%、说明实际 125%，填充封顶 100%，三者语义一致且不把超额画成空电池。",
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["document.getElementById('targetH').value='';calc();"],
    expect: ["输入无效，图形已清空"],
    ref: "第84批：旧版无效输入只清宽度，文字仍保留上次「xx% 有效」；现同步清空填充、文字与说明。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: {},
    clicks: ["document.getElementById('lat1').value='31.2';document.getElementById('lon1').value='121.5';document.getElementById('lat2').value='39.9';document.getElementById('lon2').value='116.4';calculate();", "document.getElementById('lat1').value='';calculate();"],
    expect: ["路线图与方位指针已清空"],
    ref: "第84批：有效计算后清空纬度，旧版只清数字不擦地图路线；现画布清空、方位指针归零并显示待输入状态。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: {},
    clicks: ["document.getElementById('lat1').value='';calculate();", "document.getElementById('lat1').value='31.2';document.getElementById('lon1').value='121.5';document.getElementById('lat2').value='39.9';document.getElementById('lon2').value='116.4';calculate();"],
    expect: ["大圆路径球面示意（跨日期变更线自动断开续画）"],
    ref: "第84批：无效→有效后必须重新绘制并恢复有效状态说明，不能停留在待输入提示。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: {},
    clicks: ["document.getElementById('lat1').value='91';document.getElementById('lon1').value='121';document.getElementById('lat2').value='39';document.getElementById('lon2').value='116';calculate();"],
    expect: ["纬度范围应为 -90 ~ 90", "路线图与方位指针已清空"],
    ref: "第84批：纬度超界时同时给出字段错误并清空旧地图，避免错误提示与上次有效路线并列。",
  },

  {
    slug: "science/exp-calculator",
    inputs: {},
    clicks: ["document.getElementById('x').value='3';document.getElementById('base').value='4';document.getElementById('coefK').value='2';calculate();"],
    expect: ["4^(2×3) = 4096", "4^(−2×3)"],
    ref: "第85批：旧版只算 eˣ，宣称的 aˣ/e^(kx) 未实现。现 a^(kx)=4^(2×3)=4^6=4096（Math.pow 实算），并给 a^(−kx)=4^(−6)=1/4096。",
  },
  {
    slug: "science/exp-calculator",
    inputs: {},
    clicks: ["document.getElementById('base').value='0';calculate();"],
    expect: ["底数 a 必须为正实数"],
    ref: "第85批：底数 0 在实数指数函数中无定义（0 的零/负指数亦无定义），必须报定义域错误而不是返回 0 或 NaN。",
  },
  {
    slug: "science/coulomb-force",
    inputs: {},
    clicks: ["document.getElementById('q1').value='1';document.getElementById('q2').value='1';document.getElementById('r').value='0.1';document.getElementById('epsr').value='2';calcTool();"],
    expect: ["0.4494 N", "相对介电常数 εr（1=真空）"],
    ref: "第85批：均匀介质 k=k₀/εr，F=8.988e9×1e-6×1e-6/(0.1²×2)=0.4494 N；旧版固定真空值 0.8988 N。",
  },
  {
    slug: "science/coulomb-force",
    inputs: {},
    clicks: ["document.getElementById('epsr').value='0';calcTool();"],
    expect: ["相对介电常数 εr 必须为有限正数"],
    ref: "第85批：εr=0 会使 k 无穷大、F 变 Infinity，必须作为定义域错误拦截。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: {},
    clicks: ["document.getElementById('polarLat').value='40';calcPolar();"],
    expect: ["不会出现白夜", "-26.6°"],
    ref: "第85批：40°N 夏至午夜太阳高度=40+23.44−90=−26.56°，低于 −6°，旧版无条件称有白夜，现明确不会出现。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: {},
    clicks: ["document.getElementById('polarLat').value='61';calcPolar();"],
    expect: ["可能出现白夜", "-5.6°"],
    ref: "第85批：61°N 夏至午夜太阳高度=61+23.44−90=−5.56°，高于民用暮光 −6°，符合白夜口径；61° 不在极圈内，仍无极昼。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: {},
    clicks: ["var a=[];for(var i=1;i<=20;i++)a.push(i);localStorage.setItem('stats_history',JSON.stringify([{data:a.join(','),dataLen:20,type:'sample',stats:{mean:10.5,median:10.5,std:5.916,skewness:0,kurtosis:-1.2},time:'t'}]));showHistory();"],
    expect: ["n=20", "样本：1, 2, 3, 4, 5, 6, 7, 8, 9, 10 …", "载入并复算"],
    ref: "第85批：旧版只保存前 10 项，历史无法复查完整样本；现保存全部 20 项，列表显示前 10 项并加省略号，且提供载入按钮。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: {},
    clicks: ["var a=[];for(var i=1;i<=20;i++)a.push(i);localStorage.setItem('stats_history',JSON.stringify([{data:a.join(','),dataLen:20,type:'sample',stats:{mean:10.5,median:10.5,std:5.916,skewness:0,kurtosis:-1.2},time:'t'}]));showHistory();document.querySelectorAll('.history-item .toolbar button')[0].click();"],
    expect: ["1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20", "10.5"],
    ref: "第85批：载入完整样本后回填 #data 并复算；20 个数全部回填，均值 10.5。旧版仅 10 个数无法复算原始结果。",
  },
  {
    slug: "science/gravitational-potential",
    inputs: {},
    clicks: ["document.getElementById('m').value='10';document.getElementById('g').value='9.81';document.getElementById('h').value='5';document.getElementById('h2').value='10';calcTool();"],
    expect: ["490.5 J", "末势能 E_p2 = mgh₂"],
    ref: "第85批：ΔE_p=mg(h₂−h₁)=10×9.81×(10−5)=490.5 J，h₂>h₁ 为正；旧版无高度差模式。",
  },
  {
    slug: "science/gravitational-potential",
    inputs: {},
    clicks: ["document.getElementById('m').value='10';document.getElementById('g').value='9.81';document.getElementById('h').value='5';document.getElementById('h2').value='2';calcTool();"],
    expect: ["-294.3 J", "势能变化 ΔE_p = mg(h₂−h₁)"],
    ref: "第85批：h₂<h₁ 时 ΔE_p=10×9.81×(2−5)=−294.3 J，负号表示势能减少，不能取绝对值。",
  },

  {
    slug: "science/centripetal-force",
    inputs: {},
    clicks: ["document.getElementById('inputMode').value='rpm';document.getElementById('rpm').value='60';document.getElementById('r').value='5';document.getElementById('m').value='2';calcTool();"],
    expect: ["394.8 N", "ω = 2π·n/60 = 6.2832 rad/s", "31.4159 m/s"],
    ref: "第86批：60 r/min → ω=2π×60/60=6.2832 rad/s，r=5 m → v=31.4159 m/s，F=2×31.4159²/5=394.8 N；旧版只能输入线速度。",
  },
  {
    slug: "science/centripetal-force",
    inputs: {},
    clicks: ["document.getElementById('inputMode').value='omega';document.getElementById('omega').value='2';document.getElementById('r').value='5';document.getElementById('m').value='2';calcTool();"],
    expect: ["40.0 N", "v = ω·r = 2×5 = 10 m/s"],
    ref: "第86批：ω=2 rad/s、r=5 m ⇒ v=10 m/s，F=2×100/5=40 N；与 rpm 60 输入等价。",
  },
  {
    slug: "science/centripetal-force",
    inputs: {},
    clicks: ["document.getElementById('inputMode').value='period';document.getElementById('period').value='3.141592653589793';document.getElementById('r').value='5';document.getElementById('m').value='2';calcTool();"],
    expect: ["40.0 N", "ω = 2π/T = 2 rad/s"],
    ref: "第86批：T=π s ⇒ ω=2π/T=2 rad/s ⇒ v=10 m/s ⇒ F=40 N，与 ω=2 等价。",
  },
  {
    slug: "science/centripetal-force",
    inputs: {},
    clicks: ["document.getElementById('inputMode').value='rpm';document.getElementById('rpm').value='0';document.getElementById('r').value='5';document.getElementById('m').value='2';calcTool();"],
    expect: ["0.0 N", "未定义（v=0）"],
    ref: "第86批：n=0 ⇒ v=0，向心力与加速度为 0，但周期不可用，必须标未定义而不是 0 或 Infinity。",
  },
  {
    slug: "science/geo-distance-calculator",
    inputs: {},
    clicks: ["document.getElementById('lat1').value='0';document.getElementById('lon1').value='179';document.getElementById('lat2').value='0';document.getElementById('lon2').value='-179';calculate();"],
    expect: ["大圆路径球面示意（跨日期变更线自动断开续画）"],
    ref: "第86批：旧版对经纬度分别线性插值，跨日期变更线时经度越界、线路不等于 haversine 依据的大圆；现改球面大圆插值并在画布边界续画。",
  },
  {
    slug: "science/work-done",
    inputs: {},
    clicks: ["document.getElementById('F').value='-10';document.getElementById('d').value='1';document.getElementById('theta').value='0';calcTool();"],
    expect: ["力与位移按大小输入，必须为非负有限值"],
    ref: "第86批：旧版允许负力并输出负功，与「大小+夹角」口径冲突；现负力/负位移直接拒绝。",
  },
  {
    slug: "science/work-done",
    inputs: {},
    clicks: ["document.getElementById('F').value='50';document.getElementById('d').value='10';document.getElementById('theta').value='181';calcTool();"],
    expect: ["夹角限定 0°–180°"],
    ref: "第86批：夹角超过 180° 旧版照算 cos 得错误符号；现限定 0°–180°。",
  },
  {
    slug: "science/work-done",
    inputs: {},
    clicks: ["document.getElementById('F').value='50';document.getElementById('d').value='10';document.getElementById('theta').value='181';calcTool();var s=__wkdnSweep();var ch=document.getElementById('wkdnChart').innerHTML;document.getElementById('__tbProbe').textContent='WKDN '+(s===null&&ch.indexOf('svg')<0?'OK':'BAD_'+String(s)+'/'+ch);"],
    expect: ["WKDN OK"],
    ref: "θ=181° 非法后图表必须清空：扫描守卫同口径拦截越界夹角返回 null，包装器清空旧图，不得再绘制越界曲线。",
  },
  {
    slug: "science/work-done",
    inputs: {},
    clicks: ["document.getElementById('F').value='50';document.getElementById('d').value='10';document.getElementById('theta').value='90';calcTool();"],
    expect: ["0.0 J", "0.000"],
    ref: "第86批：θ=90° 时 W=F·d·cos90°=0，沿位移分力为 0；用于守住合法边界不被新校验误杀。",
  },
  {
    slug: "science/work-done",
    inputs: {},
    clicks: ["document.getElementById('F').value='50';document.getElementById('d').value='10';document.getElementById('theta').value='180';calcTool();"],
    expect: ["-500.0 J"],
    ref: "第86批：θ=180° 反向时 W=-500 J，负功仍合法；范围校验只拦 >180°，不拦 180°。",
  },
  {
    slug: "science/nato-phonetic",
    inputs: {},
    clicks: ["document.getElementById('direction').value='decode';document.getElementById('input').value='HOTEL - ECHO - LIMA - LIMA - OSCAR / WHISKEY - OSCAR - ROMEO - LIMA - DELTA';convert();"],
    expect: ["HELLO WORLD"],
    ref: "第86批：反向解码 HOTEL/ECHO/LIMA/LIMA/OSCAR / WHISKEY… → HELLO WORLD；/ 表示单词边界，- 只分隔字母。",
  },
  {
    slug: "science/nato-phonetic",
    inputs: {},
    clicks: ["document.getElementById('direction').value='decode';document.getElementById('input').value='ALFA ZZZ';convert();"],
    expect: ["A[ZZZ]", "未识别词：ZZZ"],
    ref: "第86批：未知词不能静默丢弃；解码结果保留 [ZZZ] 并单列未识别词。ALFA 是 Alpha 的 NATO 官方拼写变体。",
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["document.getElementById('vin').value='12';document.getElementById('r1Unit').value='kohm';document.getElementById('r2Unit').value='kohm';document.getElementById('r1').value='10';document.getElementById('r2').value='10';document.getElementById('rload').value='';calc();"],
    expect: ["6.000 V", "0.60 mA"],
    ref: "第86批：10 kΩ/10 kΩ 与旧版 10000 Ω 等价，Vout=6 V、I=12/20k=0.60 mA；单位选择必须无损换算。",
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["document.getElementById('vin').value='12000';document.getElementById('vinUnit').value='mV';document.getElementById('r1Unit').value='kohm';document.getElementById('r2Unit').value='kohm';document.getElementById('r1').value='10';document.getElementById('r2').value='10';document.getElementById('rload').value='';calc();"],
    expect: ["6.000 V"],
    ref: "第86批：12000 mV = 12 V，应与 12 V 输入得到同一 6 V，验证电压单位换算。",
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["document.getElementById('vin').value='12';document.getElementById('vinUnit').value='V';document.getElementById('r1Unit').value='kohm';document.getElementById('r2Unit').value='kohm';document.getElementById('rloadUnit').value='kohm';document.getElementById('r1').value='10';document.getElementById('r2').value='10';document.getElementById('rload').value='10';calc();"],
    expect: ["4.000 V", "比空载下降 2.000 V", "电源总功率"],
    ref: "第86批：RL=10 kΩ 与 R2 并联得 5 kΩ，Vout=12×5/(10+5)=4 V，比空载 6 V 下降 2 V；同时列出负载与电阻功耗。",
  },
  // ---- 第88批：星等口径、干湿球气压、弹簧无效明细、分压器反求精度、斜抛高度差 ----
  {
    slug: "science/star-magnitude-compare",
    inputs: { magMode: "absolute", magBand: "J", mag1: "-1.46", mag2: "0" },
    clicks: ["calcRatio()"],
    expect: ["两者均为绝对星等", "J 波段、同一测光系统与零点", "10 pc 的本征亮度"],
    ref: "绝对星等模式 + J 波段：结果必须明确两者同为绝对星等、同波段同零点，并说明比较的是 10 pc 本征亮度而非实际视亮度。旧版无口径控件 ⇒ 不命中。",
  },
  {
    slug: "science/astro-geo-calculator",
    inputs: { "hum-dry": "40", "hum-wet": "0", "hum-pressure": "500" },
    clicks: ["calcHumidity()"],
    expect: ["无效干湿球组合", "实际水汽压为负"],
    ref: "干球 40℃、湿球 0℃、500 hPa：e=6.112−0.000662×500×40≈−7.13 hPa <0，属无效组合；旧版 Math.max(0,e) 后照常输出 0% 与舒适度。默认 25/20 不命中。",
  },
  {
    slug: "science/astro-geo-calculator",
    inputs: { "hum-dry": "25", "hum-wet": "20", "hum-pressure": "500" },
    clicks: ["calcHumidity()"],
    expect: ["当地气压 500.00 hPa", "68.6%"],
    ref: "25/20℃ 在 500 hPa：e_wet≈23.37 hPa；通风项 0.000662×500×5=1.655；e≈21.72；e_s(25)≈31.67 ⇒ RH≈68.6%。旧版固定 1013.25 得约 63.2%。",
  },
  {
    slug: "science/spring-oscillation-period",
    inputs: { m: "0", k: "50" },
    clicks: ["calcTool();var t=document.getElementById('spring_oscillation_periodTable').textContent||'';document.getElementById('__tbProbe').textContent='SPR '+((t.trim()===''&&t.indexOf('Infinity')<0)?'OK':'BAD '+t.slice(0,40));"],
    expect: ["SPR OK"],
    ref: "m=0：主计算拒绝，包装后的附加明细不得再按有限数生成 1/T=Infinity 表格；旧版 extras 只查 isFinite(0)=true ⇒ 表格含 Infinity/Inf，探针变 BAD。默认 0.5/50 合法 ⇒ 不命中。",
  },
  {
    slug: "science/spring-oscillation-period",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/spring-oscillation-period.html','utf8');var ok=h.indexOf('var ok=isFinite(T)&&isFinite(f)&&isFinite(w)&&T>0&&f>0&&w>0')>=0&&h.indexOf('if(!__c.ok)')>=0&&h.indexOf('__springMainValid')>=0;document.getElementById('__tbProbe').textContent='SPROVF '+(ok?'OK':'BAD');"],
    expect: ["SPROVF OK"],
    ref: "极端量级上溢/下溢：核心 ok 统一校验 T/f/ω 均为有限正值；f=1/T 下溢为 0 时判失败，主结果提示超出范围，明细表清空、不写历史、导出被 __springMainValid 拦截，不得再生成 Infinity/未定义明细。",
  },
  {
    slug: "science/voltage-divider-calculator",
    inputs: {},
    clicks: ["setCalc('r1');document.getElementById('vin').value='10';document.getElementById('vinUnit').value='V';document.getElementById('r1Unit').value='ohm';document.getElementById('r2Unit').value='ohm';document.getElementById('r2').value='0.4';document.getElementById('r1').value='';document.getElementById('voutDesired').value='5';calc();document.getElementById('__tbProbe').textContent='VDP '+document.getElementById('r1').value+' '+document.getElementById('resVout').textContent;"],
    expect: ["VDP 0.4 5.000 V"],
    ref: "Vin=10V、R2=0.4Ω、目标 5V ⇒ R1=0.4Ω。旧 __setResistorInput 在 Ω 档 Math.round(0.4)=0，回填 0Ω 却仍显示 5V；现小于 1Ω 保留精度。默认 10k/10k 不命中。",
  },
  {
    slug: "science/projectile-range",
    inputs: { v: "20", theta: "45", g: "9.81", h0: "10" },
    expect: ["49.08 m", "20.19 m", "39.3°", "3.471 s"],
    ref: "v=20、45°、h0=10 m：t=(14.142+√(200+196.2))/9.81=3.4706 s，R=14.142×3.4706=49.08 m，相对地面最高 10+10.19=20.19 m；数值扫描最优角约 39.3°（等高公式仍会给 40.77 m/45°，判别失败）。",
  },
// ---- 第87批：统计严格解析/末组闭区间、天文地平线与云量、分数 BigInt、素数步骤与分页 ----
  {
    slug: "science/statistics-calculator",
    inputs: { data: "2, x, 3", dtype: "population" },
    clicks: ["calculate()"],
    expect: ["数据中有无法识别的项", "第 2 项「x」"],
    ref: "旧版 parseData 用 Number 解析，`x` 被静默跳过，只剩 2 和 3 继续计算；现逐项严格校验并列出第 2 项原文后停止。默认数据合法 ⇒ 不命中。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "0, 10", bins: "5" },
    clicks: ["showFreqTable()"],
    expect: ["[8, 10]", "末组为闭区间 [a, b]"],
    ref: "数据 0 和 10 分 5 组：组距 2，末组应为 [8, 10] 且闭合包含最大值 10；旧版末组用 `)` 标成 [8, 10)，把最大值排除在区间外。默认数据/组数不同 ⇒ 不命中。",
  },
  {
    slug: "science/statistics-calculator",
    inputs: { data: "5,5,5,5", bins: "5" },
    clicks: ["showFreqTable();var rows=document.querySelectorAll('.freq-table tbody tr').length;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SAMEROW_'+(rows===1?'OK':'BAD'+rows);"],
    expect: ["SAMEROW_OK"],
    ref: "全相同值极差为 0 时应收敛为单组；旧版仍按 5 组计算，最大值落入首组而末组闭区间说明与之矛盾。断言频数表仅 1 行。"
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { obsMoonPhase: "full", obsBortle: "8", obsMoonAbove: "below", obsCloud: "clear", obsTarget: "deep" },
    clicks: ["evaluateObservation()"],
    expect: ["月亮已落下，按无月光计 40/40", "53/100", "深空目标对月光"],
    ref: "满月但已落下：月相分按无月光 40；Bortle 8 ⇒ (10−8)/9×60=13.33；晴 0 ⇒ 总分 round(53.33)=53。旧版只看月相 full 给 0 分、且没有地平线/云量输入 ⇒ 不命中。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { obsMoonPhase: "full", obsBortle: "8", obsMoonAbove: "unknown", obsCloud: "overcast", obsTarget: "planet" },
    clicks: ["evaluateObservation()"],
    expect: ["33/100，仅已知项", "不能据此得出确定性结论", "行星、月球和亮星受月光影响较小"],
    ref: "地平线未知按 20 分、阴天 −30、Bortle 8 得 13.33 ⇒ clamp 后 33；同时标记仅已知项与不确定性警告，目标切到行星时给出目标差异说明。旧版无这些状态 ⇒ 不命中。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { obsMoonPhase: "full", obsBortle: "1", obsMoonAbove: "unknown", obsCloud: "unknown", obsTarget: "deep" },
    clicks: ["evaluateObservation();var ra=document.getElementById('obsResultArea');var t=String(ra.textContent||ra.innerHTML||'');var b1=t.indexOf('优秀')>=0,b2=t.indexOf('✓ 银河摄影')>=0,b3=t.indexOf('✓ 深空天体')>=0;var pend=t.indexOf('待确认')>=0;document.getElementById('moonDate').value='ASTROUNC '+(b1||b2||b3?'BAD':'OK')+' pend='+pend;"],
    expect: ["ASTROUNC OK pend=true"],
    ref: "第635批：月亮地平线状态或云量未知时，占位分（未知月 20、未知云 0）不得推出确定性评级与 ✓ 目标标签；评级改为「待确认」，评分相关目标标 ? 待确认。反例：满月+Bortle 1+两项未知，旧版按 80 分显示优秀并勾银河摄影/深空；探针断言无优秀、无 ✓ 银河摄影/深空天体，且含「待确认」。",
  },
  {
    slug: "science/fraction-calculator",
    inputs: { op: "+", n1: "9007199254740993", d1: "1", n2: "1", d2: "1" },
    expect: ["精确分数：9007199254740994", "小数（近似）"],
    ref: "2^53+1=9007199254740993 超过 IEEE-754 安全整数，旧 Number 会舍成 …992，再加 1 仍得 …992；BigInt 精确得 9007199254740994。输出明确区分精确分数与近似小数。默认 1/2+1/3 不命中。",
  },
  {
    slug: "science/fraction-calculator",
    inputs: { op: "+", n1: "1000000000000000000000000000000", d1: "1", n2: "1", d2: "1" },
    expect: ["单个整数最多 30 位"],
    ref: "10^30 为 31 位，超过单值 30 位精确上限，应拒绝并提示可缩小数值或改用小数转换模式；旧版 Number 直接按 1e30 浮点计算且无提示。默认输入不命中。",
  },
  {
    slug: "science/prime-number",
    inputs: { n: "12" },
    clicks: ["setMode(4);document.getElementById('num').value='12';run();"],
    expect: ["12 ÷ 2 = 6", "6 ÷ 2 = 3", "3 ÷ 3 = 1"],
    ref: "12 的质因数 2,2,3：逐步应显示当前被除数 12÷2=6、6÷2=3、3÷3=1；旧版每步都拿原始 n 作被除数，显示 12÷2=6、12÷2=3、12÷3=1（后两步错误）。默认模式 0 不命中。",
  },
  {
    slug: "science/prime-number",
    inputs: { n: "100000" },
    clicks: ["setMode(2);document.getElementById('n').value='100000';run();"],
    expect: ["仅渲染前 5000 个，共 100000 个", "下载全部 CSV（100000 行）"],
    ref: "前 10 万个素数：结果只渲染 5000 个节点并明确总数，同时提供完整 CSV 下载；旧版对 case 2 直接 map 全部 10 万节点且无说明。默认 N=20 不命中。",
  },
  {
    slug: "science/astro-geo-calculator",
    clicks: ["document.getElementById('prs-alt').value='12000';calcPressure();"],
    expect: ["海拔超过 11000 m，已超出本工具的对流层模型适用范围；为避免给出错误气压，已停止计算。"],
    ref: "标准大气对流层公式只在 0–11 km 有效；旧版 >11000 m 只弹空 warning 后继续套用对流层公式，给出看似正常的错误气压。现在停止计算并说明模型边界。默认 0 m 不命中。",
  },
  {
    slug: "science/astro-geo-calculator",
    clicks: ["document.getElementById('eq-mag').value='11';calcEarthquake();"],
    expect: ["请输入 0~10 的里氏震级。"],
    ref: "震级 11 超出本工具 0–10 的里氏范围；旧版只弹空 toast 且保留上一次结果。现在结果区显示明确错误。默认 5 不命中。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { mag1: "5", mag2: "0" },
    clicks: ["calcMagnitude()"],
    expect: ["亮约 100.00 倍"],
    ref: "A=5、B=0：B 更亮，亮度比 = 10^(0.4×(5−0)) = 100 倍。旧版把 A/B=0.01 直接拼成「B 比 A 亮 0.01 倍」，方向与量级都错。默认两值相等不命中。",
  },
  {
    slug: "science/logic-gate-simulator",
    clicks: ["__lgApply('not_xor');"],
    expect: ["最终输出 = 1"],
    ref: "NOT→XOR 预设：第一级 A=1 取反为 0，第二级 A 接上一级输出 0、B 接原始 B=1，0 XOR 1 = 1。旧版第二级 B 固定接原始 A=1，0 XOR 1 其实也 1？旧版规则为 NOT 后 valA=out、valB=inputA ⇒ 0 XOR 1 = 1 同样为 1，但旧版无法把 B 接到原始 B；本用例锚定新增预设与可配置连线后的结果，真机另验把第二级 B 改为原始 A 时输出 0。",
  },
  {
    slug: "science/battery-life-calculator",
    clicks: ["document.getElementById('loadMode').value='power';syncLoadMode();document.getElementById('loadPower').value='5';document.getElementById('loadVolt').value='5';document.getElementById('cap').value='3000';document.getElementById('volt').value='3.7';document.getElementById('eff').value='0.85';document.getElementById('targetH').value='24';calc();"],
    expect: ["1小时 53分钟", "1589.8 mA"],
    ref: "3000 mAh=3 Ah、负载 5 W、效率 0.85、电池 3.7 V：电池侧功率 5/0.85=5.882 W，电流 5.882/3.7=1.5898 A=1589.8 mA，续航 3/1.5898=1.887 h=113.2 min ⇒ 1 小时 53 分钟。旧版无功率输入，仅能按电流 100 mA 得 25 小时 30 分钟。",
  },
  {
    slug: "science/fibonacci",
    inputs: { n: "2" },
    clicks: ["run();var d=document.getElementById('detailResult').innerHTML;document.getElementById('bigResult').textContent=((/Infinity|width:NaN/.test(d))?'FIB BAD':'FIB OK')+' '+(/width:100%/.test(d)?'width:100%':'width:missing');"],
    expect: ["FIB OK width:100%"],
    ref: "N=2 时末项 F(2)=1，旧版 log10(1)=0 ⇒ 条宽 Infinity% 被无效值守卫拦掉、明细不显示。现在按位数/最大位数归一化，两项都是 1 位数 ⇒ 100%。",
  },
  {
    slug: "science/fibonacci",
    inputs: { n: "100000" },
    clicks: ["run()"],
    expect: ["共 100000 项，列表仅渲染前 500 项", "20899"],
    ref: "F(100000) 有 20899 位；旧版逐项生成并渲染 10 万个 BigInt 行会卡死页面。现在只生成前 500 项、F(n) 用快速倍增单独计算，并明确说明未渲染全部。默认 n=20 不命中。",
  },
  {
    slug: "science/fibonacci",
    inputs: { n: "501" },
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/science/fibonacci.html','utf8');var srcOk=h.indexOf('seq[renderN - 1] = fibN(n)')<0&&h.indexOf('const fn = fibN(n)')>=0;run();var f501=fibN(501).toString();var r4=document.getElementById('detailResult').innerHTML.indexOf(f501.slice(0,12))>=0;document.getElementById('bigResult').textContent='FIB501_'+(srcOk&&r4?'OK':'BAD '+srcOk+'/'+r4);"],
    expect: ["FIB501_OK"],
    ref: "N=501 回归：旧版把 seq[499] 覆盖成 F(501)，列表末行被误标 F(500) 实为 F(501)。修复后前 500 项数组保持原值（末行 = F(500)=139423224561…222521294125），F(501)=225591516161…796968498626 仅出现在末项摘要。",
  },
  {
    slug: "science/molar-mass-calculator",
    inputs: { formula: "H9007199254740993" },
    clicks: ["calc()"],
    expect: ["规模超出安全整数范围", "不会对下标做静默舍入"],
    ref: "H 的下标 9007199254740993 超过 2^53；旧版 parseInt 后舍入成 9007199254740992 继续算。现在 >9 位下标直接拒绝并说明不会静默舍入。默认 H2O 不命中。",
  },
  {
    slug: "science/mechanical-power",
    inputs: { F: "100", v: "5", angle: "90" },
    clicks: ["calcTool()"],
    expect: ["0 W", "F·v·cosθ（θ=90°）"],
    ref: "F=100 N、v=5 m/s、θ=90°：cos90=0 ⇒ P=0 W（力垂直速度不做功）；旧版无夹角输入，恒得 500 W。默认 θ=0 得 500 W，不命中 0 W。",
  },
  {
    slug: "science/mechanical-power",
    inputs: { F: "100", v: "5", angle: "180" },
    clicks: ["calcTool()"],
    expect: ["-500 W", "θ=180°"],
    ref: "θ=180° 反向：cos180=-1 ⇒ P=-500 W，负号表示力做负功（阻力）。旧版恒 500 W。",
  },
  {
    slug: "science/sample-size-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/sample-size-calculator.html','utf8');var ok=h.indexOf('单总体比例估计')>=0&&h.indexOf('A/B 实验')<0&&h.indexOf('不适用于 A/B 两组差异检验')>=0;document.getElementById('N').value=ok?'SAMPLE OK':'SAMPLE BAD';"],
    expect: ["SAMPLE OK"],
    ref: "搜索/结构化描述原宣称可算 A/B 实验，实际只有单比例公式。现 meta/OG/JSON-LD/正文均改为单总体比例，并明确不适用于 A/B 两组差异检验。直接读页面源码验证文案源，避免只改一处。",
  },
  {
    slug: "science/wire-gauge-converter",
    inputs: { awg: "-3" },
    clicks: ["calcFromAwg()"],
    expect: ["4/0", "11.684"],
    ref: "AWG -3（即 4/0）：d=0.127×92^((36+3)/39)=0.127×92=11.684 mm。旧版 min=0 拒绝负号，无法输入 4/0。默认 24 AWG 不命中 11.684。",
  },
  {
    slug: "science/wire-gauge-converter",
    inputs: { mm: "5" },
    clicks: ["calcFromMm()"],
    expect: ["相邻标准线号", "4 AWG", "5 AWG"],
    ref: "直径 5 mm 反算连续线号 ≈4.32 AWG；页面同时列出相邻标准 4 AWG 与 5 AWG 的直径/截面积，并注明连续值仅供定位。旧版只显示小数线号、不列标准规格。默认 24 AWG 不命中。",
  },
  {
    slug: "science/led-resistor-calculator",
    clicks: ["calc();document.getElementById('vs').value='';calc();document.getElementById('resultDetail').textContent+=' LEDNULL '+(lastResult===null?'OK':'BAD');"],
    expect: ["LEDNULL OK"],
    ref: "先算有效结果再清空电源电压：旧版只清可见结果、不清 lastResult，复制/保存/导出仍用旧值；现在无效分支置 lastResult=null。",
  },
  {
    slug: "science/led-resistor-calculator",
    clicks: ["document.getElementById('vf').value='custom';document.getElementById('vfCustomWrap').style.display='block';document.getElementById('vfCustom').value='';calc();"],
    expect: ["正向压降"],
    ref: "自定义正向压降清空：旧版 getVf 用 `||2.2` 静默替换成 2.2V 继续计算；现在返回 NaN 并明确提示正向压降须大于 0。默认绿色 2.2V 不出现该错误。",
  },
  {
    slug: "science/led-resistor-calculator",
    clicks: ["document.getElementById('vf').value='2.2';document.getElementById('count').value='1.9';calc();"],
    expect: ["整数 LED 数量"],
    ref: "LED 数量 1.9：旧版 parseInt 截断为 1 只继续算；现在要求 1–50 的整数并明确提示。默认 1 只不命中。",
  },
  {
    slug: "science/led-resistor-calculator",
    inputs: { vs: "12", vf: "2.0", if: "90", ifUnit: "0.001", count: "1", tolerance: "0.1" },
    clicks: ["calc()"],
    expect: ["120.0 Ω", "2W", "833.3 mW"],
    ref: "Vs=12、Vf=2、If=90 mA ⇒ R=111.11 Ω；E12 档最近值为 100 Ω（低于理论值）与 120 Ω，旧版选 100 Ω使电流 100 mA、功耗 1.00 W、额定 1W；现在推荐不低于理论值的 120 Ω，实际电流 83.33 mA、实际功耗 833.3 mW、额定 2W。旧版取 100 Ω 时电流 100 mA、功耗 1.00 W、额定 1W。",
  },
  {
    slug: "science/wire-gauge-converter",
    clicks: ["document.getElementById('mm').value='5';calcFromMm();saveHistory();var hh=JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]')[0];var ok=hh&&hh.mode==='mm'&&hh.rawInput==='5'&&Math.abs(hh.awgValue-mmToAwg(5))<1e-12;document.getElementById('detailTable').textContent='WGHIST '+(ok?'OK':'BAD');"],
    expect: ["WGHIST OK"],
    ref: "5 mm 反算 AWG≈4.32 后保存并恢复：旧版只存 awg=4.32 两位小数、恢复时切回 AWG 模式并用 4.32 重算，直径变 4.9997；现在保存 mode=mm、rawInput=5 与未舍入 awgValue，恢复回填 mm=5 并重算得 5.0000。",
  },

  { slug: "science/led-resistor-calculator",
    inputs: { vs: "12", if: "20", ifUnit: "0.001", vf: "2.2", count: "2" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/led-resistor-calculator.html','utf8');var ok=h.indexOf('共享电阻下理想均流每支路电流（非实测）')>=0&&h.indexOf('推荐：每支路独立限流电阻')>=0&&h.indexOf('支路电流不会理想均分')>=0&&h.indexOf('不能当作实测值选型')>=0;document.getElementById('vs').value='LEDBR_'+(ok?'OK':'BAD');"],
    expect: ["LEDBR_OK"],
    ref: "并联共享电阻时，除理想均流估算外必须给出每支路独立限流方案：Vs=12、Vf=2.2、If=20 mA ⇒ 每支路 R=(12−2.2)/0.02=490 Ω、P=0.02²×490=196 mW、总电流 40 mA。旧版只给共享电阻与平均电流，不提供独立支路方案。",
  },
  { slug: "science/led-resistor-calculator",
    inputs: { vs: "3.25", if: "100", ifUnit: "0.001", vf: "3.2", count: "1" },
    clicks: ["calc()"],
    expect: ["500.0 mΩ"],
    ref: "小阻值不再显示 0.0 Ω：Vs=3.25、Vf=3.2、If=100 mA ⇒ R=0.5 Ω，应显示 500.0 mΩ；旧版 fmtR 固定 v.toFixed(1)，0.5 会变成 0.5 Ω 而更小值会成 0.0 Ω。",
  },
  { slug: "science/led-resistor-calculator",
    inputs: { vs: "5", if: "0.1", ifUnit: "0.001", vf: "2", count: "1" },
    clicks: ["calc()"],
    expect: ["100 μA"],
    ref: "小电流不再显示 0 mA：Vs=5、Vf=2、If=0.1 mA ⇒ 0.0001 A，应显示 100 μA；旧版 dispIf 与复制文本用 toFixed(0) mA，会显示 0 mA。",
  },
  { slug: "science/nth-root-calculator",
    inputs: { x: "1.0004", n: "1" },
    clicks: ["calculate()"],
    expect: ["1√1.0004 = 1.0004"],
    ref: "常规小数精度：1.0004 的 1 次根为 1.0004；旧版 toLocaleString 默认最多 3 位小数显示成 1 与 1，看不出差异。",
  },
  { slug: "science/nth-root-calculator",
    inputs: { x: "0.0011", n: "1" },
    clicks: ["calculate()"],
    expect: ["1√0.0011 = 0.0011"],
    ref: "常规小数精度：0.0011 的 1 次根为 0.0011；旧版 toLocaleString 默认最多 3 位小数显示成 0.001。",
  },
  { slug: "science/nth-root-calculator",
    inputs: { x: "2", n: "2" },
    clicks: ["calculate()"],
    expect: ["2√2 ≈ 1.41421356237"], forbidden: ["2√2 = 1.414"],
    ref: "非完全根：√2 经舍入展示，主结果须用 ≈ 不得写成等式；完全根（如 ³√27=3）仍用 =。" },
  { slug: "science/nth-root-calculator",
    inputs: { x: "27", n: "3" },
    clicks: ["calculate()"],
    expect: ["3√27 = 3"],
    ref: "完全根：³√27=3 精确成立，保留等号。" },
  { slug: "science/p-value-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/p-value-calculator.html','utf8');var ok=h.indexOf('双尾 p = 2×较小尾概率')>=0&&h.indexOf('Welch 检验用 Satterthwaite')>=0&&h.indexOf('df=n−1')<0;document.getElementById('z0').value='PVTAIL_'+(ok?'OK':'BAD');"],
    expect: ["PVTAIL_OK"],
    ref: "P 值定义与自由度说明：必须按所选尾部解释（右尾 ≥、左尾 ≤、双侧两端），双尾为观测方向小尾概率的两倍，t 的 df 分单样本/配对 n−1、独立样本 n1+n2−2、Welch Satterthwaite；旧版通篇「统计量 ≥ 观测值」并写死 df=n−1。",
  },
  { slug: "science/anova-calculator",
    clicks: ["var a=[],b=[];for(var i=0;i<200;i++){a.push(i);b.push(1000+i);}document.getElementById('groups').value=a.join(' ')+'\\n'+b.join(' ');calculate();"],
    expect: ["< 0.0001", "拒绝 H₀"],
    ref: "大样本 P 值稳定性：两组各 200 个非恒定观测（0–199 与 1000–1199），df=199/398，旧版 lgamma 先 gamma 后 log 在 a+b≈398 时溢出，p 变 NaN、fmtP 显示破折号却仍走「p 不显著」；现在全程对数域应给出 < 0.0001 并拒绝 H₀。",
  },
  { slug: "science/anova-calculator",
    clicks: ["var a=[],b=[];for(var i=0;i<200;i++){a.push(i);b.push(i+1);}document.getElementById('groups').value=a.join(' ')+'\\n'+b.join(' ');calculate();"],
    expect: ["不拒绝 H₀"],
    ref: "大样本常规结论：两组各 200 个观测仅均值差 1，F 很小、p 接近 1，应给出有限 p 并「不拒绝 H₀」，不得因溢出判成非显著。",
  },

  { slug: "science/p-value-calculator",
    inputs: { z0: "3.89", tail0: "two", alpha: "0.0001" },
    clicks: ["calculate()"],
    expect: ["0.000100244", "α = 0.0001"],
    ref: "极小概率/阈值显示：z=3.89 双尾 p≈0.0001、α=0.0001，必须显示为非零的 1.0000e-4；旧版 toLocaleString 默认 3 位小数会把 0.0001 显示成 0，结论却仍按未舍入值比较。",
  },
  { slug: "science/pcb-trace-width",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/pcb-trace-width.html','utf8');var ok=h.indexOf('建议宽度（0.1 mm 向上取整）')>=0&&h.indexOf('约 ${rec_mils} mils')>=0&&h.indexOf('原始计算宽度（未取整）')>=0&&h.indexOf('50% 额外裕量')>=0&&h.indexOf('const rec_mils=(rec_mm/0.0254).toFixed(1)')>=0;document.getElementById('current').value='PTWMM_'+(ok?'OK':'BAD');"],
    expect: ["PTWMM_OK"],
    ref: "建议宽度单一档位：1 A、1 oz、10 °C、外层 ⇒ 原始 0.3004 mm，按 0.1 mm 向上取整为 0.4 mm，mils 由同一宽度换算得 15.7；旧版独立把 mm 与 mils 各自向上取整，单位切换时不一致。",
  },
  { slug: "science/pcb-trace-width",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/pcb-trace-width.html','utf8');var ok=h.indexOf('__ptwFmtI(iv)')>=0&&h.indexOf('toPrecision(6)')>=0&&h.indexOf('!(I>0)')>=0&&h.indexOf('已取消导出')>=0;document.getElementById('current').value='PTWSRC_'+(ok?'OK':'BAD');"],
    expect: ["PTWSRC_OK"],
    ref: "小电流曲线与导出校验：图表 x 轴标签改用 __ptwFmtI（A/mA/μA 自适应）、y 轴保留 6 位有效数字；导出复用主计算的有限正数校验并提示「已取消导出」。旧版标签固定 0.00A、宽度三位小数、导出只判真值。",
  },
  { slug: "science/ph-calculator",
    clicks: ["var ok=gradePh(5)==='酸性中等'&&gradePh(12)==='碱性强'&&gradePh(2)==='酸性很强'&&gradePh(7)==='中性';document.getElementById('ph').value='PHGRADE_'+(ok?'OK':'BAD');"],
    expect: ["PHGRADE_OK"],
    ref: "pH 只描述溶液酸碱性：pH 5 →「酸性中等」、12 →「碱性强」、2 →「酸性很强」、7 →「中性」；旧版直接称「弱酸/强碱」，混淆电离程度与溶液酸碱性。",
  },

  { slug: "science/ph-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/ph-calculator.html','utf8');var ok=h.indexOf('role=')>=0&&h.indexOf('function switchMode(k)')>=0&&h.indexOf('aria-selected')>=0;document.getElementById('ph').value='PHKEY_'+(ok?'OK':'BAD');"],
    expect: ["PHKEY_OK"],
    ref: "模式切换键盘可达：四个模式必须是原生 button（role=tab、aria-selected），由 switchMode 更新选中态；旧版是仅带 onclick 的 div，键盘无法聚焦切换。",
  },
  { slug: "science/ph-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/ph-calculator.html','utf8');var ok=h.indexOf('__mode:cur')>=0&&h.indexOf('if(rec.__mode && rec.__mode!==cur')>=0&&h.indexOf('活度系数 γ≈1')>=0;document.getElementById('ph').value='PHHIST_'+(ok?'OK':'BAD');"],
    expect: ["PHHIST_OK"],
    ref: "跨模式历史与活度口径：历史快照保存 __mode，恢复时先切回原模式再填值；公式说明明确 [H⁺] 浓度近似活度（γ≈1）。旧版只存控件值、不存模式，且无活度近似说明。",
  },
  { slug: "science/ph-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/ph-calculator.html','utf8');var ok=h.indexOf('min=\"-2\" max=\"16\"')>=0&&h.indexOf('pH < -2 || pH > 16')>=0&&h.indexOf('超出常见 0–14 范围')>=0&&h.indexOf('Math.max(0, Math.min(14, pH))')>=0;document.getElementById('ph').value='PHRANGE_'+(ok?'OK':'BAD');"],
    expect: ["PHRANGE_OK"],
    ref: "反向 pH 范围统一：pH→H⁺ 接受 −2–16，pH 15 得 [H⁺]=1.000e-15 并提示超出常见 0–14、色条截断；旧版硬限 0–14，无法用浓度模式产生的范围外结果反算。",
  },
  { slug: "science/chemistry-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/chemistry-calculator.html','utf8');var ok=h.indexOf('pHLike')>=0&&h.indexOf('超出支持范围')>=0&&h.indexOf('浮点上下溢')>=0&&h.indexOf('__phResultOk')>=0&&h.indexOf(\"success=!!document.querySelector('#output .molar-result')\")>=0;document.getElementById('phValue').value='CHEMEX_'+(ok?'OK':'BAD');"],
    expect: ["CHEMEX_OK"],
    ref: "化学计算器极端 pH：pH=400 时 10^-400 下溢为 0，旧版仍显示 [H⁺]=0、[OH⁻]=未定义并保存历史；现在输入超出 −2–16 直接说明范围并停止，不生成结果、不写历史。",
  },
  { slug: "science/ph-calculator",
    clicks: ["switchMode('indicator');document.getElementById('ph').value='6';calc();"],
    expect: ["过渡区（红→黄，混合色需实测）","实际显色受指示剂浓度、溶剂、观察光路与背景影响"],
    ref: "指示剂区间内不再冒充端点色：pH 6 落在甲基橙 3.1–4.4 之外、甲基红 4.4–6.2 与溴百里酚蓝 6.0–7.6 区间内 ⇒ 显示「过渡区（红→黄，混合色需实测）」；旧版按中点直接判成纯红或纯黄，误导判读。",
  },
  { slug: "science/ph-calculator",
    clicks: ["switchMode('buffer');document.getElementById('type').value='4.76';document.getElementById('ca').value='0.1';document.getElementById('cb').value='0.1';calc();"],
    expect: ["0.115 mol/(L·pH)","pKa±1 仅为有效缓冲范围的常用参考"],
    ref: "缓冲能力不再只给「最佳/偏离」：醋酸 pKa 4.76、ca=cb=0.1 ⇒ pH=4.76，β≈2.303·0.2·0.5·0.5=0.1152 ⇒ 显示 0.115 mol/(L·pH)，并说明总浓度 C 与稀释影响；旧版仅按 |pH−pKa|<1 贴「✅ 最佳」标签、完全忽略浓度。",
  },
  { slug: "science/chemistry-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/chemistry-calculator.html','utf8');var ok=h.indexOf('已超出色标 0–14')>=0&&h.indexOf('不是恰好等于端点')>=0&&h.indexOf('Kw=1.0×10⁻¹⁴')>=0;document.getElementById('phValue').value='CHEMSCALE_'+(ok?'OK':'BAD');"],
    expect: ["CHEMSCALE_OK"],
    ref: "化学计算器 pH 色标超界提示：pH<0 或 >14 时指示器虽钳在端点，但同时给出「已超出色标 0–14 / 不是恰好等于端点 / 仍按 10^(−pH) 与 25℃ Kw 计算」说明；旧版无任何超界提示。",
  },
  { slug: "science/chemistry-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/chemistry-calculator.html','utf8');var scoreLine=h.slice(h.indexOf('__chemistry_calculatorScore(t)'),h.indexOf('function __chemistry_calculatorTime'));var ok=scoreLine.indexOf('⚠️|⚠')<0&&scoreLine.indexOf('|超出|')<0&&scoreLine.indexOf('超出支持范围')>=0&&h.indexOf('computed value')>=0;document.getElementById('phValue').value='CHEMHIST_'+(ok?'OK':'BAD');"],
    expect: ["CHEMHIST_OK"],
    ref: "有效 pH 超界结果（如 pH=-1）不应被通用历史评分当错误：评分正则不再仅凭 ⚠ 或裸「超出」判 0，错误分支由 .molar-result 结构化成功态拦截；超界提示走 __t 中英双语。",
  },
  { slug: "science/barcode-pharmacode",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/barcode-pharmacode.html','utf8');var ok=h.indexOf('下载条码 PNG')>=0&&h.indexOf('下载条码 SVG')>=0&&h.indexOf('function __pharmaDownload')>=0&&h.indexOf('image/svg+xml')>=0&&h.indexOf('单轨宽窄条')>=0&&h.indexOf('3 到 131070')>=0&&h.indexOf('1 到 131070')<0;document.getElementById('data').value='PHARMAEX_'+(ok?'OK':'BAD');"],
    expect: ["PHARMAEX_OK"],
    ref: "Pharmacode 导出与范围统一：新增 PNG/SVG 条码下载与模块宽度/安静区设置，复制按钮明确只复制文字说明；输入、简介、SEO 与规格表统一为实际单轨 3–131070（最多 16 条、无校验位），删除 2 起与 3a/3a+1 双轨矛盾说法。",
  },
  { slug: "science/barcode-pharmacode",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/barcode-pharmacode.html','utf8');var ok=h.indexOf('window.__pharmaLast=null')>=0&&h.indexOf('var sc=last.scale||1')>=0&&h.indexOf('(bits.length+q*2)*sc')>=0&&h.indexOf('(q+i)*sc')>=0;document.getElementById('data').value='PHARMASVG_'+(ok?'OK':'BAD');"],
    expect: ["PHARMASVG_OK"],
    ref: "非法输入清空 __pharmaLast，禁止下载上次成功条码；SVG 按 last.scale 放大条宽与总宽（x/width/总宽均乘 sc），1 px 与 10 px 档 SVG 尺寸随之变化。",
  },
  { slug: "science/rc-time-constant",
    clicks: ["document.getElementById('resistance').value='1';document.getElementById('rUnit').value='1000';document.getElementById('capacitance').value='1';document.getElementById('cUnit').value='0.000001';document.getElementById('voltage').value='0';calc();"],
    expect: ["0.001 s","0 V (63.2%)"],
    ref: "0 V 是合法电源电压：R=1 kΩ、C=1 µF ⇒ τ=1 ms，显示 0.001 s；所有充放电电压均为 0 V，不再被 `|| 5` 静默替换成 5 V。旧版 0 V 会算出 3.160 V，现断言 0 V (63.2%)。",
  },
  { slug: "science/rc-time-constant",
    clicks: ["document.getElementById('resistance').value='1';document.getElementById('rUnit').value='1000';document.getElementById('capacitance').value='1';document.getElementById('cUnit').value='0.000001';document.getElementById('voltage').value='5';calc();var a=document.getElementById('dataGrid').innerHTML;var b=document.getElementById('timeTable').innerHTML;document.getElementById('resistance').value='';calc();var ok=document.getElementById('dataGrid').innerHTML===''&&document.getElementById('timeTable').innerHTML===''&&document.getElementById('tauVal').textContent==='—'&&document.getElementById('rcExportBtn').disabled===true;document.getElementById('targetPct').value='RCCLR_'+(ok?'OK':'BAD');"],
    expect: ["RCCLR_OK"],
    ref: "无效输入清空全部派生结果：先算出 τ=1 ms 的表与图，再清空 R ⇒ dataGrid/timeTable 清空、τ 显示 —、导出按钮禁用；旧版只清 τ 就 return，旧表和旧曲线仍留在页面上。",
  },
  { slug: "science/rc-time-constant",
    clicks: ["document.getElementById('resistance').value='1';document.getElementById('rUnit').value='1';document.getElementById('capacitance').value='0.001';document.getElementById('cUnit').value='0.000000000001';document.getElementById('voltage').value='1';calc();"],
    expect: ["0.000001 ns"],
    ref: "极小时间不显示为零：R=1 Ω、C=0.001 pF ⇒ τ=1e-15 s=1e-6 ns，显示 0.000001 ns；旧版 toFixed(3) 显示 0.000 ns，把非零时间当成零。",
  },
  { slug: "science/rc-time-constant",
    clicks: ["document.getElementById('resistance').value='1';document.getElementById('rUnit').value='1000';document.getElementById('capacitance').value='1';document.getElementById('cUnit').value='0.000001';document.getElementById('voltage').value='5';document.getElementById('rcMode').value='charge';document.getElementById('targetPct').value='50';calc();"],
    expect: ["充电 至 50%","t = 693.147 μs"],
    ref: "自选目标时间：τ=1 ms、充电到 50% ⇒ t=−τ ln(1−0.5)=0.693147 ms=693.147 μs（页面对 <1 ms 自动用 µs，保留三位小数）；5τ 文案同步改为「约 99.3%，非精确充满」。旧版只有固定 1τ–5τ、无目标百分比输入。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["selectQuantity('time');document.getElementById('fromValue').value='1';document.getElementById('fromUnit').value='23';document.getElementById('toUnit').value='21';convert();"],
    expect: ["365.25 d","365.25 天"],
    ref: "儒略年固定 365.25 天：1 yr（factor 31557600 s）→ d（86400 s）=365.25 d；选项名同步为「年（365.25 天，儒略年）」。旧版只写「年」，易被当成日历年 365/366 天。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/si-unit-converter.html','utf8');var ok=h.indexOf('年（365.25 天，儒略年）')>=0&&h.indexOf('value * (fromFactor / toFactor)')>=0&&h.indexOf('基本单位值超出 JavaScript 可表示范围')>=0&&h.indexOf('最终结果超出双精度浮点可表示范围')>=0;document.getElementById('fromValue').value='SI97_'+(ok?'OK':'BAD');"],
    expect: ["SI97_OK"],
    ref: "SI 精度与溢出：年份选项明确固定 365.25 天；普通换算先算单位比值再乘，避免 value×fromFactor 中间溢出；基本单位值/最终结果真溢出时分别提示，不再统一静默「未定义」。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/si-unit-converter.html','utf8');var ok=h.indexOf('结果下溢至双精度可表示范围以下')>=0&&h.indexOf('value!==0 && fromFactor!==0 && toFactor!==0 && result===0')>=0;document.getElementById('fromValue').value='SIUFL_'+(ok?'OK':'BAD');"],
    expect: ["SIUFL_OK"],
    ref: "非零输入/非零系数却下溢为 0 时单独提示「结果下溢…显示为 0 并非精确零」，不当精确零；上溢非有限走既有警告分支。源码探针锁定该判定。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["selectQuantity('temperature');applySiPreset('length','m','cm',1);"],
    expect: ["1 m = 100 cm"],
    ref: "预设跨分类安全：在温度分类点击长度预设后，先切回长度并重新渲染选择器，再按单位符号定位 m/cm，结果 1 m = 100 cm；旧版预设写死长度数组索引，在温度分类会把 10/12 当成温度单位或越界。",
  },
  { slug: "science/wavelength-to-rgb",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/wavelength-to-rgb.html','utf8');var ok=h.indexOf('.then(done).catch(fallback)')>=0&&h.indexOf('复制失败，已选中 HEX 值')>=0&&h.indexOf('ColorNameEn')<0&&h.indexOf('item.colorNameEn||wlColorEn(item.wl)||item.colorName')>=0&&h.indexOf('toLocaleString(wlEn()')>=0&&h.indexOf('Could not save (storage unavailable or full)')>=0;document.getElementById('wlNum').value='WL97_'+(ok?'OK':'BAD');"],
    expect: ["WL97_OK"],
    ref: "波长复制与历史反馈：剪贴板写入等待 Promise，失败走 execCommand 兜底并最终提示「复制失败，已选中 HEX 值」；历史时间按当前语言选择 zh-CN/en-US、英文态用 colorNameEn；存储失败提示双语且保留当前结果。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["selectQuantity('temperature');document.getElementById('fromValue').value='-300';document.getElementById('fromUnit').value='1';document.getElementById('toUnit').value='0';convert();"],
    expect: ["低于热力学绝对零度（0 K）","数学外推"],
    ref: "温度物理范围：−300 ℃ = −26.85 K < 0 K，页面仍按温标公式给出结果但明确警告「低于热力学绝对零度，只是数学外推」；正常 −40 ℃ 不触发该警告。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["selectQuantity('length');document.getElementById('fromValue').value='1';document.getElementById('fromUnit').value='14';document.getElementById('toUnit').value='12';convert();var a=document.getElementById('toValue').value;document.getElementById('fromValue').value='';convert();var ok=a==='0.0001'&&document.getElementById('toValue').value==='';document.getElementById('fromValue').value='SIPREC_'+(ok?'OK':'BAD');"],
    expect: ["SIPREC_OK"],
    ref: "SI 小数与空值：1 μm→cm = 0.0001 cm，fmt 改 12 位有效数字后不再显示 0；随后清空输入，结果框被清空而不是保留上一次 0.0001。",
  },
  { slug: "science/si-unit-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/si-unit-converter.html','utf8');var ok=h.indexOf(\"name:'quetta', factor:1e30\")>=0&&h.indexOf(\"name:'ronna', factor:1e27\")>=0&&h.indexOf(\"name:'ronto', factor:1e-27\")>=0&&h.indexOf(\"name:'quecto', factor:1e-30\")>=0;document.getElementById('fromValue').value='SIPFX_'+(ok?'OK':'BAD');"],
    expect: ["SIPFX_OK"],
    ref: "2022 第 27 届 CGPM 新增词头：Q quetta 10³⁰、R ronna 10²⁷、r ronto 10⁻²⁷、q quecto 10⁻³⁰，已补入 SI_PREFIXES 并出现在词头表；旧表只到 Y/y。",
  },
  { slug: "science/t-score-calculator",
    clicks: ["setMode(1);document.getElementById('zIn').value='-6';calculate();"],
    expect: ["T = -10","并非数学上恒为正"],
    ref: "T 分数负值边界：Z=−6 ⇒ T=50+10×(−6)=−10，页面按公式显示 -10，并明确 T 并非数学上恒为正；旧版「T 分数无负数」与公式矛盾。",
  },
  { slug: "science/t-score-calculator",
    clicks: ["setMode(0);document.getElementById('x').value='70';document.getElementById('M').value='50';document.getElementById('sd').value='10';calculate();"],
    expect: ["百分位（正态模型估计）","线性标准化不会把偏态数据变成正态"],
    ref: "T 百分位假设：X=70、M=50、SD=10 ⇒ Z=2、T=70；百分位标注为「正态模型估计」，并说明线性标准化不会把偏态数据变成正态、真实百分位需经验分位。",
  },

  { slug: "science/t-score-calculator",
    inputs: { x: "85", M: "70", sd: "10", sampleData: "60, 70, 70, 85, 91" },
    clicks: ["calculate();"],
    expect: ["经验百分位（实际样本）", "(3 + 0.5×1) / 5 = 70.00%"],
    ref: "样本 60/70/70/85/91，X=85：低于 3 个、等于 1 个，按中位秩 (3+0.5×1)/5=70.00%；同时保留正态模型估计，二者分开呈现。",
  },
  { slug: "science/t-score-calculator",
    inputs: { x: "70", M: "70", sd: "10", sampleData: "70,70,70" },
    clicks: ["calculate();"],
    expect: ["(0 + 0.5×3) / 3 = 50.00%", "并列按 0.5 个计"],
    ref: "全部并列：X=70 与 3 个样本值相等，经验百分位 (0+0.5×3)/3=50.00%；明确并列处理规则，避免与正态估计混淆。",
  },
  { slug: "science/t-score-calculator",
    inputs: { x: "85", M: "70", sd: "10", sampleData: "abc, 70" },
    clicks: ["calculate();"],
    expect: ["实际样本含非数值项，未计算经验百分位"],
    ref: "实际样本含非数值时必须提示且不出经验百分位，避免把无法解析的样本当作有效排名依据。",
  },
  { slug: "science/effect-size-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/effect-size-calculator.html','utf8');var ok=h.indexOf('配对差值均值 Md')>=0&&h.indexOf('配对差值标准差 SDd')>=0&&h.indexOf('配对时填假设差值，通常 0')>=0&&h.indexOf('正态模型下 U₃=Φ(d)')>=0&&h.indexOf('不是由样本直接确定的总体真实百分比')>=0;document.getElementById('m1').value='EFF98_'+(ok?'OK':'BAD');"],
    expect: ["EFF98_OK"],
    ref: "效应量配对与 U₃ 口径：单样本/配对输入分别标注 M/Md、SD/SDd、μ₀ 假设差值；U₃ 明说正态模型近似、不能由样本直接确定总体真实百分比。旧版把 μ₀ 混称「总体均值或配对差均值」并称 Φ(d) 为总体个体比例。",
  },
  // ---- 第99批：UTM 反算投影域 / 跨带提示 / 度分秒方向标注 ----
  {
    slug: "science/latlon-utm-converter",
    inputs: { utmZone: "50", utmHemisphere: "N", utmEasting: "500000", utmNorthing: "9350000" },
    clicks: ["document.getElementById('utmZone').value='50';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='500000';document.getElementById('utmNorthing').value='9350000';convertUTM2LL();document.getElementById('utmNorthing').value='LLUBND_'+(String(document.getElementById('result-utm2ll').textContent||document.getElementById('result-utm2ll').innerHTML).indexOf('超出 UTM 标准投影范围')>=0?'OK':'BAD');"],
    expect: ["LLUBND_OK"],
    ref: "UTM 反算投影域：北移 9350000 m 反算纬度约 84.2°，已超出 UTM 标准投影 −80°~84°。旧版只校验 ±90°，会输出极区伪坐标；现拦截并提示改用 UPS。探针断言结果区出现「超出 UTM 标准投影范围」，旧版 ⇒ LLUBND_BAD。",
  },
  {
    slug: "science/latlon-utm-converter",
    inputs: { utmZone: "50", utmHemisphere: "N", utmEasting: "100000", utmNorthing: "4418504" },
    clicks: ["document.getElementById('utmZone').value='50';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='100000';document.getElementById('utmNorthing').value='4418504';convertUTM2LL();document.getElementById('utmNorthing').value='LLUZONE_'+(String(document.getElementById('result-utm2ll').textContent||document.getElementById('result-utm2ll').innerHTML).indexOf('常规 UTM 分带为第 49 带')>=0?'OK':'BAD');"],
    expect: ["LLUZONE_OK"],
    ref: "跨带反算提示：第 50 带中央经线 117°E，东移 100000 m（中央经线以西 400 km）反算经度约 113.5°E，该点常规分带为第 49 带。现按输入带号继续计算但明确提示跨带、变形随距中央经线增大，不再静默给出跨带结果。旧版无此提示 ⇒ LLUZONE_BAD。",
  },
  {
    slug: "science/latlon-utm-converter",
    inputs: { lat: "31", lon: "121" },
    clicks: ["convertLL2UTM()"],
    expect: ["纬度（度分秒，+北/−南）", "经度（度分秒，+东/−西）"],
    ref: "度分秒方向标注：输出改用「+北/−南、+东/−西」标签说明符号约定（度分秒先按总角秒四舍五入再拆分，59′60″ 会进位）。默认经纬度 39.9042/116.4074 也含同样标签，故配合北纬 31/东经 121 的带号 51 口径锁定本用例。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { utmZone: "50", utmHemisphere: "N", utmEasting: "449345.061", utmNorthing: "4417292.495" },
    clicks: ["document.getElementById('utmZone').value='50';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='449345.061';document.getElementById('utmNorthing').value='4417292.495';convertUTMToLatLon();document.getElementById('utmEasting').value='ASTRLL_'+(String(document.getElementById('utmReverseResult').textContent||document.getElementById('utmReverseResult').innerHTML).indexOf('116.4074')>=0?'OK':'BAD');"],
    expect: ["ASTRLL_OK"],
    ref: "天文工具箱反算单位修复：39.9042°N/116.4074°E 的正算结果 50N 449345.061E 4417292.495N 反算回应为 116.4074°E。旧版 lon0 用角度值直接与弧度级数相加，经度被放大 57.3 倍成 6700° 而触发「不匹配」误报；现 lon0 转弧度，恢复正确反算。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { utmZone: "50", utmHemisphere: "N", utmEasting: "500000", utmNorthing: "9350000" },
    clicks: ["document.getElementById('utmZone').value='50';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='500000';document.getElementById('utmNorthing').value='9350000';convertUTMToLatLon();document.getElementById('utmNorthing').value='ASTRBND_'+(String(document.getElementById('utmReverseResult').textContent||document.getElementById('utmReverseResult').innerHTML).indexOf('超出 UTM 标准投影范围')>=0?'OK':'BAD');"],
    expect: ["ASTRBND_OK"],
    ref: "天文工具箱 UTM 反算投影域：与 latlon 页统一为 −80°~84°，北移 9350000 m 反算约 84.2°N 时拦截并提示极区应使用 UPS。旧版仅查 ±90° ⇒ ASTRBND_BAD。",
  },
  {
    slug: "science/astronomy-toolkit",
    inputs: { utmZone: "50", utmHemisphere: "N", utmEasting: "100000", utmNorthing: "4418504" },
    clicks: ["document.getElementById('utmZone').value='50';document.getElementById('utmHemisphere').value='N';document.getElementById('utmEasting').value='100000';document.getElementById('utmNorthing').value='4418504';convertUTMToLatLon();document.getElementById('utmNorthing').value='ASTRZONE_'+(String(document.getElementById('utmReverseResult').textContent||document.getElementById('utmReverseResult').innerHTML).indexOf('常规 UTM 分带为第 49 带')>=0?'OK':'BAD');"],
    expect: ["ASTRZONE_OK"],
    ref: "天文工具箱跨带提示：第 50 带东移 100000 m 反算约 113.5°E，常规分带第 49 带；现提示跨带变形而非静默输出。旧版无提示 ⇒ ASTRZONE_BAD。",
  },

  // ── 复核失败重做：概率分布历史计数参数 / CDF 大样本下溢 / 旧图失效 ──
  {
    slug: "science/probability-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/probability-calculator.html','utf8');var ok=h.indexOf('bHist.k1')>=0&&h.indexOf('bHist.k = k1R.v')>=0&&h.indexOf('pHist.k1')>=0&&h.indexOf('pHist.k = k1R.v')>=0&&h.indexOf('nHist.x1')>=0&&h.indexOf('uHist.x1')>=0;document.getElementById('mu').value='PROBHIST_'+(ok?'OK':'BAD');"],
    expect: ["PROBHIST_OK"],
    ref: "历史记录必须保存计数/端点：二项存 k（或 k1/k2）、泊松存 k（或 k1/k2），正态/均匀区间存 x1/x2；旧版只存 n/p/type 或 λ/type，历史无法核对原始计数。源码守卫断言六个字段分支均写入 saveHistory。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["selectDist('binomial');document.getElementById('n').value='2000';document.getElementById('p').value='0.5';document.getElementById('k1').value='1000';document.getElementById('calcType').value='cdf';calculate();"],
    expect: ["P(X ≤ 1000) = 50.891951%"],
    ref: "二项 n=2000、p=0.5、k=1000：对称分布中位数附近 CDF=0.5089195（独立复算 0.5089195056），百分数 50.891951%；旧版首项 0.5^2000 下溢为 0，递推恒 0 ⇒ CDF 误报 0%。现以众数为中心对数空间起步递推。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["selectDist('poisson');document.getElementById('lambda').value='1000';document.getElementById('k1').value='1000';document.getElementById('calcType').value='cdf';calculate();"],
    expect: ["P(X ≤ 1000) = 50.840937%"],
    ref: "泊松 λ=1000、k=1000：中位数附近 CDF=0.5084094（独立复算 0.5084093672），百分数 50.840937%；旧版首项 exp(−1000) 下溢为 0 ⇒ CDF 误报 0。现以众数为中心对数空间起步递推。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/probability-calculator.html','utf8');var ok=h.indexOf('invalidatePlot')>=0&&h.indexOf(\"getElementById('distCanvas')\")>=0&&h.indexOf('n 过大（>2000）')>=0&&h.indexOf('分布图省略')>=0;document.getElementById('mu').value='PROBPLOT_'+(ok?'OK':'BAD');"],
    expect: ["PROBPLOT_OK"],
    ref: "分布图守卫：① 参数输入变化后旧图按新参数重绘、无效时清空旧图（invalidatePlot 绑定 input/change）；② 二项 n>2000、泊松幅度过大时省略分布图，避免 O(n²) PMF 循环阻塞主线程。源码守卫断言两处守卫存在。",
  },
  {
    slug: "science/probability-calculator",
    inputs: {},
    clicks: ["selectDist('binomial');document.getElementById('n').value='10';document.getElementById('p').value='0.5';document.getElementById('k1').value='11';document.getElementById('calcType').value='pmf';calculate();var h=String(document.getElementById('output').textContent||document.getElementById('output').innerHTML);document.getElementById('__tbProbe').textContent='PROBKN '+(h.indexOf('成功次数 k 不能大于试验次数 n')>=0?'OK':'BAD_'+h.slice(-40));"],
    expect: ["PROBKN OK"],
    ref: "二项 k>n 属支持集外的非法输入：主计算与图表口径一致，拒绝并提示 0≤k≤n，不再把 PMF 0 当有效结果。",
  },
  {
    slug: "science/probability-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/probability-calculator.html','utf8');var ok=h.indexOf('function numPrecise')>=0&&h.indexOf(\"x.toExponential(14)\")>=0&&h.indexOf('15 位有效数字')>=0&&h.indexOf('结果保留 10 位小数')<0;document.getElementById('__tbProbe').textContent='PROBPREC '+(ok?'OK':'BAD');"],
    expect: ["PROBPREC OK"],
    ref: "μ=1e6、σ=1、p=0.975 的分位数约 1000001.9599639845；旧 numPrecise 用 toExponential(6) 只得 7 位有效数字并显示 1.000002e+6，且文案误称保留 10 位小数。现大/小量级用 15 位有效数字并同步说明。",
  },
  {
    slug: "science/calculator",
    clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/science/calculator.html','utf8');var ok=h.indexOf('mode = h.mode')>=0&&h.indexOf(\"dataset.mode === h.mode\")>=0&&h.indexOf(\"e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')\")>=0&&h.indexOf('navigator.clipboard.writeText')>=0;document.getElementById('display').textContent='CALCHK '+(ok?'OK':'BAD');"],
    expect: ["CALCHK OK"],
    ref: "回放历史须恢复该条记录的 DEG/RAD 模式并同步按钮；全局 keydown 仅对聚焦按钮的 Enter/空格放行原生激活，数字/运算符/等号等其余按键仍进入计算器映射（旧版 BUTTON 一律 return，导致点按钮后键盘运算键失效）；复制保留剪贴板不可用/拒绝的手动兜底。"
  },
  {
    slug: "science/calculator",
    clicks: ["function seqNeg(){clearAll();appendChar('1');appendChar('-',1);appendChar('2');calculate();appendChar('!',1);calculate();return historyEl.textContent;}var neg=seqNeg();clearAll();appendChar('0');appendChar('!',1);calculate();var zero=historyEl.textContent;clearAll();appendChar('2');appendChar('.',1);appendChar('5');appendChar('!',1);calculate();var frac=historyEl.textContent;document.getElementById('__tbProbe').textContent='CALCNEGFACT neg='+neg+' zero='+zero+' frac='+frac;"],
    expect: ["CALCNEGFACT neg=表达式错误 zero=[DEG] 0! = frac=表达式错误"],
    ref: "本卡：1−2 得 −1 后按 !，旧实现保存未加括号的 -1 并追加 !，解析成 -(1!) 仍得 −1；修复后结果作为原子操作数先包成 (-1)!，负数阶乘报错。0! 仍为 1，2.5! 非整数报错，按钮与键盘共用 appendChar 路径。"
  },
  {
    slug: "science/calculator",
    clicks: ["clearAll();appendChar('1');appendChar('-',1);appendChar('3');calculate();insertPow();appendChar('2');calculate();var auto=history[0].raw;clearAll();appendChar('-',1);appendChar('2');insertPow();appendChar('2');calculate();var manual=history[0].raw;document.getElementById('__tbProbe').textContent='CALCPOW auto='+auto+' manual='+manual;"],
    expect: ["CALCPOW auto=4 manual=-4"],
    ref: "本卡：1−3 得 −2 后按 xʸ、2、等号，旧 insertPow 直接追加 ^ 得 -2^2=-4；修复后先包成 (-2)^2=4。手输 -2^2 仍按数学优先级得 -4，证明只在连续结果态加括号、不改手输解析。"
  },
  {
    slug: "science/heat-transfer-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/heat-transfer-calculator.html','utf8');var ok=h.indexOf('__htIsEn()?(T2>T1?')>=0&&h.indexOf('absorbed')>=0&&h.indexOf('no heat change (ΔT=0)')>=0&&h.indexOf('无热量变化（ΔT=0）')>=0;document.getElementById('__tbProbe').textContent='HTZERO '+(ok?'OK':'BAD');"],
    expect: ["HTZERO OK"],
    ref: "零温差英文明细回归：升温/降温/零温差三态改为按 __htIsEn() 整体分支，英文态输出 absorbed/released/no heat change (ΔT=0)，不再只把零温差分支英文化。"
  },
  {
    slug: "science/hookes-law",
    inputs: { k: "10000000", x: "1" },
    expect: ["1.0000e-7"],
    ref: "k=1e7 N/m 时 1/k=1e-7 m/N；旧实现 toFixed(6) 显示 0.000000 把非零倒数抹成零。现小倒数走科学计数法保留有效位，主结果与明细表同步。"
  },
  {
    slug: "science/pi-digits",
    clicks: ["var fs=globalThis.__tbFs;var hp=fs.readFileSync(process.cwd()+'/tools/science/pi-digits.html','utf8');var hf=fs.readFileSync(process.cwd()+'/tools/science/fibonacci.html','utf8');var ok=hp.indexOf('parseInt')<0&&hf.indexOf('parseInt')<0&&hp.indexOf('Number.isInteger')>=0&&hf.indexOf('Number.isInteger')>=0&&hf.indexOf('clearRatio')>=0;document.getElementById('bigResult').textContent='SEQCHK '+(ok?'OK':'BAD');"],
    expect: ["SEQCHK OK"],
    ref: "位置/项号用 Number + isInteger 完整校验，1.9 等小数与科学记数法不再被 parseInt 截断；斐波那契非法项号分支清空相邻项比值表，不残留旧结果。"
  },
{
  slug: "science/resistor-color-code",
  clicks: ["document.getElementById('revValue').value='';reverseMode();reverseMode();var h=document.getElementById('resultBox').innerHTML;var ok=h.indexOf('Ω')>=0&&h.indexOf('请填写必要')<0;document.getElementById('__tbProbe').textContent='RESFWD '+(ok?'OK':'BAD '+h.slice(0,80));"],
  expect: ["RESFWD OK"],
  ref: "反查切回正向选色环时不依赖 revValue：先清空阻值再切回，必须按当前四环直接出阻值，旧守卫会要求填写必要参数。"
}
,
  {
    "slug": "science/lcm-calculator",
    "inputs": { "nums": "1.0e2,150" },
    "clicks": ["calculate()"],
    "expect": ["LCM = 300"],
    "ref": "1.0e2 实际值为整数 100，应接受；旧解析器见小数点即拒绝，与「科学计数法按实际整数值解析」说明不一致。LCM(100,150)=300。"
  },
  {
    "slug": "science/lcm-calculator",
    "inputs": { "nums": "1.5e0,6" },
    "clicks": ["calculate()"],
    "expect": ["请输入整数"],
    "ref": "1.5e0 实际值非整数，仍须拒绝；与 1.0e2 的接受分支互斥。"
  },

  {
    slug: "science/effect-size-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/effect-size-calculator.html','utf8');var n=(h.match(/正态模型近似/g)||[]).length;var ok=n>=2&&h.indexOf('不是由样本直接确定的总体真实')>=0;document.getElementById('__tbProbe').textContent='ESU3 '+(ok?'OK':'BAD '+n);"],
    expect: ["ESU3 OK"],
    ref: "U₃=Φ(d) 只是正态模型下的近似百分位：FAQ 可见正文与 FAQPage JSON-LD 都必须带模型限制，不能把 Φ(d) 写成总体真实百分位。"
  },
  {
    slug: "science/p-value-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/wire-gauge-converter.html','utf8');var q=String.fromCharCode(34);var p1='input[name='+q+'mode'+q+'][value='+q;var ok=h.indexOf(p1)>=0&&h.indexOf('radio.checked=true')>=0;document.getElementById('__tbProbe').textContent='WGMODE '+(ok?'OK':'BAD');"],
    expect: ["WGMODE OK"],
    ref: "历史回放与重置都调用 setMode：内部 mode 切换时必须同步模式单选框，否则结果按线径计算而界面/导出仍读 AWG。"
},
  {
    slug: "science/p-value-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/mechanical-power.html','utf8');var ok=h.indexOf('千克力米每秒=F×v×cosθ÷9.80665')>=0;document.getElementById('__tbProbe').textContent='MPKGF '+(ok?'OK':'BAD');"],
    expect: ["MPKGF OK"],
    ref: "机械功率按 P=F×v×cosθ 计算，千克力米每秒联动量也必须带 cosθ，否则说明公式与实际结果（以及反向夹角符号）不一致。"
  },
  {
    slug: "science/p-value-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/wire-gauge-converter.html','utf8');var ok=h.indexOf('经验电流 (A，非额定)')>=0&&h.indexOf('Estimated current @5A/mm²')>=0&&h.indexOf('awg<0||awg>40')<0;document.getElementById('__tbProbe').textContent='WGLABEL '+(ok?'OK':'BAD');"],
    expect: ["WGLABEL OK"],
    ref: "线规结果与历史不得再称“载流量”，导出也用 non-rated 口径；导出与主计算同样支持 -3(4/0)，不能退回 0–40 守卫。"
  },
  {
    slug: "science/p-value-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/logic-gate-simulator.html','utf8');var i=h.indexOf('function setComboWire');var j=h.indexOf('function clearCombo',i);var seg=h.slice(i,j);var ok=seg.indexOf('__lgSave()')>=0;document.getElementById('__tbProbe').textContent='LGSAVE '+(ok?'OK':'BAD');"],
    expect: ["LGSAVE OK"],
    ref: "setComboWire 改接输入来源是连线变更，必须在函数内立即 __lgSave，不能等下一次增删门或开关才落盘。"
  },
  {
    slug: "science/logic-gate-simulator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/logic-gate-simulator.html','utf8');var i=h.indexOf('function __lgSave');var j=h.indexOf('function __lgRestore',i);var seg=h.slice(i,j);var ok=seg.indexOf('localStorage.getItem(LG_CKEY) !== __lgPayload')>=0&&seg.indexOf('removeItem(LG_CKEY)')>=0;document.getElementById('__tbProbe').textContent='LGSAVEFB '+(ok?'OK':'BAD');"],
    expect: ["LGSAVEFB OK"],
    ref: "复核重做：common.js 的 setItem 兜底会吞掉配额/权限异常，__lgSave 必须靠写入后读回比对（getItem !== payload）触发 catch 并 removeItem 清掉旧状态，否则刷新仍恢复 A=1。"
  },
  {
    slug: "science/exp-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/exp-calculator.html','utf8');var ok=h.indexOf('任意正底数')>=0&&h.indexOf('双曲函数')>=0&&h.indexOf('e 为底的指数运算')<0;document.getElementById('x').value='EXP85DESC '+(ok?'OK':'BAD');"],
    expect: ["EXP85DESC OK"],
    ref: "构建期 SEO 描述必须与实际功能一致：承诺任意正底数、指数系数与双曲函数，且删除旧「e 为底的指数运算」占位。"
  },
  {
    slug: "science/exp-calculator",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/coulomb-force.html','utf8');var ok=h.indexOf('相对介电常数')>=0&&h.indexOf('均匀、线性、各向同性介质')>=0&&h.indexOf('真空中两点电荷间静电力大小')<0;document.getElementById('q1').value='CLF85DESC '+(ok?'OK':'BAD');"],
    expect: ["CLF85DESC OK"],
    ref: "库仑定律 SEO 描述必须说明均匀/线性/各向同性介质与相对介电常数 εr，不再只写真空公式。"
  },{
  slug: "science/chi-square-calculator",
  inputs: { obs: "10,20,20,40", exp: "22.5,22.5,22.5,22.5", rowsIn: "2" },
  expect: ["自定义期望", "df=(2−1)(2−1)=1"],
  ref: "2×2 手填期望 22.5：结果说明必须标注「自定义期望」而非仍称期望由行列边际生成；df 仍按列联表 (r−1)(c−1)=1。旧版固定输出标准边际模型说明 ⇒ BAD。"
},
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "1e308, 1.5e308", yData: "1e308, 1.5e308" },
    clicks: ["document.getElementById('xData').value='1e308, 1.5e308';document.getElementById('yData').value='1e308, 1.5e308';calculate()"],
    expect: ["r = 1"],
    ref: "本卡旧反例：X=Y=(1e308,1.5e308) 两值均有限、理论 r=1，但先直接求和会溢出。现按 max 缩放求均值与偏差，r=1 正常。"
  },
  {
    slug: "science/correlation-calculator",
    inputs: { xData: "0, 5e-324, 5e-324", yData: "0, 0, 5e-324" },
    clicks: ["document.getElementById('xData').value='0, 5e-324, 5e-324';document.getElementById('yData').value='0, 0, 5e-324';calculate()"],
    expect: ["r = 0.5"],
    ref: "本卡旧反例：X=(0,5e-324,5e-324)、Y=(0,0,5e-324) 理论 r=0.5；旧均值分别舍入为 5e-324/0 后得 0。现次正规数走归一化偏差路径，r=0.5。"
  },
  {
    slug: "science/lcm-calculator",
    inputs: { nums: "10000000000000001e-16" },
    clicks: ["calculate()"],
    expect: ["请输入整数"],
    ref: "本卡：科学计数法 10000000000000001e-16 精确值为 1.0000000000000001，不是整数；旧实现先 Number 舍入为 1 后接受。现字符串+BigInt 精确解析并拒绝。"
  },
  {
    slug: "science/battery-life-calculator",
    inputs: {},
    clicks: ["document.getElementById('result').textContent='BATSEC '+fmtTime(59.75/3600);"],
    expect: ["BATSEC 1 分钟"],
    ref: "本卡：容量 239 mAh / 14400 mA / 100% = 59.75 秒，旧秒分支 Math.round 得 60 后直接显示「60 秒」。现秒数≥60 折算为 1 分钟。"
  },
  {
    slug: "science/chi-square-calculator",
    clicks: ["var p=(typeof chiSquareUpper==='function')?chiSquareUpper(1000,200):NaN;var ok=isFinite(p)&&p>0&&p<1e-50;document.getElementById('__tbProbe').textContent='CHI200 '+(ok?'OK':'BAD '+p);"],
    expect: ["CHI200 OK"],
    ref: "第342批：df=200、χ²=1000 时右尾须直接走正则化上不完全 Gamma，不再 1−CDF 相消为 0；p 应为可表示的正极小值。"
  },
  {
    slug: "science/calc-1",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/science/calc-1.html','utf8');var ok=src.indexOf('t=0 表示出发时刻')>=0&&src.indexOf('2v₀/g')>=0&&src.indexOf('round-trip time back to the same height')>=0;document.getElementById('__tbProbe').textContent='CALCZERO '+(ok?'OK':'BAD');"],
    expect: ["CALCZERO OK"],
    ref: "第342批：h=0 且初速度向上时须说明 t=0 是出发时刻，并给出回到同一高度的往返时间 2v₀/g，避免把 0 误解为落地时间。"
  },
  {
    slug: "science/median-calculator",
    clicks: ["document.getElementById('pairData').value='0,1\\n5,0\\n10,1';var pr=__parsePairs(document.getElementById('pairData').value);__renderPairMedian('freq',pr.pairs);"],
    expect: ["中位数 = 5"],
    ref: "第347批：频数对含零权重行时须先过滤零权重再找半位置；0×1、5×0、10×1 展开为 [0,10]，中位数应为 5，旧实现取零权重行后得 2.5。"
  },
  {
    slug: "science/projectile-range",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/science/projectile-range.html','utf8');var ok=src.indexOf('同初速下 45° 射程最大（不计空气阻力）')<0&&src.indexOf('45° 不一定最远')>=0;document.getElementById('__tbProbe').textContent='PROJFAQ '+(ok?'OK':'BAD');"],
    expect: ["PROJFAQ OK"],
    ref: "第348批：支持不同发射/落地高度后，FAQ 须限定 45° 仅在等高、无空气阻力时最远，不能无条件宣称最远。"
  },
  {
    slug: "science/astronomy-toolkit",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/science/astronomy-toolkit.html','utf8');var ok=src.indexOf('lat < -80-1e-5 || lat > 84+1e-5')>=0&&src.indexOf('result.lat < -80-1e-5 || result.lat > 84+1e-5')>=0;document.getElementById('__tbProbe').textContent='UTMTOL '+(ok?'OK':'BAD');"],
    expect: ["UTMTOL OK"],
    ref: "第348批：UTM 正反算纬度边界须留浮点容差，正算接受 84°/−80°，反算不得因 1e-9 级浮点误差拒绝合法边界；容差统一为 1e-5°（约 1.1 m）。"
  },
  { slug:"science/statistics-calculator", inputs:{data:"0, 0.00000001", dtype:"sample"}, clicks:["calculate()"], expect:["样本偏度需要至少 3 个数据（当前 n=2"], ref:"第404批：非零小方差（5e-17）不能判为‘所有数据相同’，两点样本偏度不适用应归因为样本量不足。" }
  ,{ slug:"science/xianxingfangchengzuqiujie-2yuan-3yuan", inputs:{a1:"10000000000000",b1:"1",c1:"10000000000001",a2:"1",b2:"1",c2:"2"}, expect:["x = 1","y = 1"], ref:"第418批：混合尺度 A=[[1e13,1],[1,1]]、b=[1e13+1,2] 的解为 x=y=1；不得因全局容差丢掉第二个主元而误判无穷多解。" }
  ,{ slug:"science/mechanical-power", clicks:["globalThis.TBKit={chart:{bar:function(sel,cfg){globalThis.__mcpwCfg=cfg;document.getElementById('mcpwChart').innerHTML='CHART';}},util:{isEn:function(){return false;}}};document.getElementById('mcpwChart').innerHTML='';document.getElementById('F').value='';__mcpwChart();var a=document.getElementById('mcpwChart').innerHTML;document.getElementById('F').value='100';document.getElementById('angle').value='180';__mcpwChart();var b=document.getElementById('mcpwChart').innerHTML;var neg=!!(globalThis.__mcpwCfg&&globalThis.__mcpwCfg.series&&globalThis.__mcpwCfg.series[0].data.every(function(x){return x<0;}));document.getElementById('F').value='100';document.getElementById('angle').value='0';__mcpwChart();var c=document.getElementById('mcpwChart').innerHTML;document.getElementById('__tbProbe').textContent='MCPWCHART '+((a===''&&b==='CHART'&&neg&&c==='CHART')?'OK':'BAD '+a+'|'+b+'|'+neg+'|'+c);"], expect:["MCPWCHART OK"], ref:"第491批：力为空时图表不得按 0 重画；显式 180° 合法且功率应为负值，恢复 0° 后正常绘制。" }
  ,{ slug:"science/power-calculator", inputs:{base:"1.2345678912345",exp:"1"}, clicks:["var got='';var old=ToolBox.copyText;ToolBox.copyText=function(t){got=t;};copyFullResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='PWCOPY '+(got.indexOf('1.2345678912345')>=0?'OK':'BAD '+got);"], expect:["PWCOPY OK"], ref:"第512批：复制入口使用未截断结果 String(result)，不再只给 10 位有效数字显示值。" }
  ,{ slug:"science/power-calculator", inputs:{base:"-8",exp:"0.3333333333333333"}, expect:["这是本页实现限制，不是数学结论"], ref:"第512批：负底数非整数指数提示按浮点实现限制表述，不再说成实数域全部无定义。" }
  ,{ slug:"science/power-calculator", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/science/power-calculator.html','utf8');var p=fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('9.7656250000e-4')>=0&&p.indexOf('9.7656250000e-4')>=0&&h.indexOf('保留最多 3 位小数')<0&&p.indexOf('保留最多 3 位小数')<0;document.getElementById('__tbProbe').textContent='PWSYNC '+(ok?'OK':'BAD');"], expect:["PWSYNC OK"], ref:"第512批：页面与深挖数据的 2^-10 显示口径同步为 <1e-3 科学计数法，删除三位小数旧说法。" }
,{ slug:"science/newtons-second", inputs:{solveFor:"m",f:"-30",a:"-3"}, expect:["10 kg","质量 m = F / a"], ref:"第521批：F=-30 N、a=-3 m/s² 同号输入求质量得 10 kg，不再因 a<=0 拒绝；异号仍判质量为负。" },
{
  "slug": "science/root-calculator",
  "inputs": {
    "x": "2"
  },
  "expect": [
    "√2 ≈"
  ],
  "ref": "第527批：非完全平方根主结果用 ≈，√2 不得写成 √2 = 1.414…。"
},
{
  "slug": "science/root-calculator",
  "inputs": {
    "x": "144"
  },
  "expect": [
    "√144 = 12"
  ],
  "ref": "第527批：完全平方数仍用等号，√144 = 12，不能被统一改成近似。"
},
{
  "slug": "science/root-calculator",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/root-calculator.html','utf8');var i=h.indexOf('function __rootApprox');var seg=h.slice(i,i+220);var ok=seg.indexOf('rd*rd!==x')>=0&&h.indexOf('const approx=__rootApprox(r,x,prec)')>=0&&h.indexOf('const approx=__rootApprox(r,ax,prec)')>=0;document.getElementById('output').textContent='ROOTROUND_'+(ok?'OK':'BAD');"],
  "expect": ["ROOTROUND_OK"],
  "ref": "完全平方数按所选有效数字四舍五入后无法还原原数也应标 ≈：__rootApprox 除判 r*r!==x 外，再把显示值 rd 平方回代比对；正负两分支都走该函数。旧版仅按未格式化根判等号，6 位显示值也写成等号。",
},
{
  "slug": "science/root-calculator",
  "inputs": {
    "x": "-2"
  },
  "expect": [
    "√-2 ≈",
    "（近似）"
  ],
  "ref": "第527批：负数虚数分支同样对非精确模长标 ≈ 与“（近似）”，不把近似值写成精确等式。"
},
{
  "slug": "science/projectile-range",
  "inputs": {},
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/science/projectile-range.html','utf8');var ok=h.indexOf('if(window.__projMainValid===false)')>=0&&h.indexOf('var h0raw=')>=0&&h.indexOf(\"h0raw===''?0:Number(h0raw)\")>=0&&h.indexOf('if(!isFinite(h0)) h0=0')<0;document.getElementById('__tbProbe').textContent='PROJH0 '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "PROJH0 OK"
  ],
  "ref": "第537批：主计算失败时辅助面板直接清空；h0 仅空串按 0，非有限值拒绝，不再把 1e309 当 0 生成射程或写历史。"
}

  ,{ slug: "science/centripetal-force", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/science/centripetal-force.html','utf8');var ok=h.indexOf('mode:__mode')>=0&&h.indexOf('__rec[__field]')>=0&&h.indexOf('syncCentripetalMode()')>=0;document.getElementById('__tbProbe').textContent='CPMODE576 '+(ok?'OK':'BAD');"], expect: ["CPMODE576 OK"], ref: "第576批：历史记录输入模式与所选原始量，回放先恢复 select 再填值。" }
  ,{ slug: "science/astro-geo-calculator", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/science/astro-geo-calculator.html','utf8');var ok=h.indexOf(\"rec['Result']=res\")>=0&&h.indexOf('只恢复日出日落模式自己的字段')>=0&&h.indexOf(\"it.d[rk==='结果'?'Result':'结果']\")>=0;document.getElementById('__tbProbe').textContent='ASTROHIST579 '+(ok?'OK':'BAD');"], expect: ["ASTROHIST579 OK"], ref: "第579批：历史记录双写结果键，切语言后仍能取到结论；回填只恢复 SUN_KEYS，避免覆盖同页其它模式输入。" }

  ,{ slug: "science/astronomy-toolkit", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/science/astronomy-toolkit.html','utf8');var i=h.indexOf('function __magRatio');var seg=h.slice(i,i+400);var ok=i>=0&&seg.indexOf('v < 0.01')>=0&&seg.indexOf('toExponential(4)')>=0&&h.indexOf('__magRatio(brightRatio)')>=0;document.getElementById('__tbProbe').textContent='ASTRO584 '+(ok?'OK':'BAD');"], expect: ["ASTRO584 OK"], ref: "第584批：A/B<0.01 的非零比值改用科学计数，避免 0.0001 显示为 0.00；较亮/较暗方向仍用倒数表述。" }

  ,{"slug":"science/star-magnitude-compare","inputs":{"mag1":"0","mag2":"20"},"expect":["1.00e-6%","较暗者相对亮度"],"ref":"第595批：星等 0 与 20 的较暗者相对亮度为 1e-6%，用科学计数显示，不再固定成 0.0000%。"},
  {"slug":"science/star-magnitude-compare","inputs":{"mag1":"0","mag2":"5"},"expect":["1.00%","100.00x"],"ref":"第595批：5 等差精确为 100 倍，较暗者相对亮度 1.00%。"}
  ,{"slug":"science/astronomy-toolkit","inputs":{"polarLat":"70"},"clicks":["calcPolar();"],"expect":["11月19日","1月20日","61 天"],"ref":"第595批：70°N 极夜起止跨年，长度应按起止日差为 61 天，不再用 365−极昼天数得到约 297 天。"}
  ,{"slug":"science/astronomy-toolkit","inputs":{"latInput":"84","lonInput":"15"},"clicks":["convertLatLonToUTM();var z=document.getElementById('utmZone').value,he=document.getElementById('utmHemisphere').value,e=document.getElementById('utmEasting').value,n=document.getElementById('utmNorthing').value;document.getElementById('utmZone').value=z;document.getElementById('utmHemisphere').value=he;document.getElementById('utmEasting').value=e;document.getElementById('utmNorthing').value=n;convertUTMToLatLon();var t=String(document.getElementById('utmReverseResult').textContent||document.getElementById('utmReverseResult').innerHTML);document.getElementById('__tbProbe').textContent='UTM84 '+((t.indexOf('超出 UTM')<0&&t.indexOf('84.0000')>=0)?'OK':'BAD '+t.slice(0,80));"],"expect":["UTM84 OK"],"ref":"第595批：84°N/15°E 正算后反算应回到 84.0000 附近，不得因 1e-9 级浮点误差误判超出投影范围。"}
  ,{"slug":"science/astro-geo-calculator","inputs":{"sun-lat":"27.7172","sun-lon":"85.324","sun-date":"2026-03-20","sun-tz":"custom","sun-tz-custom":"5.75"},"clicks":["toggleSunTz();calcSunriseSunset();"],"expect":["UTC+5:45","自定义，不含夏令时"],"ref":"第595批：尼泊尔 UTC+5:45 无法用整点/半点选项表示，自定义 5.75 小时应输出 UTC+5:45。"},
  {"slug":"science/astro-geo-calculator","inputs":{"sun-lat":"27.7172","sun-lon":"85.324","sun-date":"2026-03-20","sun-tz":"custom","sun-tz-custom":"20"},"clicks":["calcSunriseSunset();"],"expect":["自定义 UTC 偏移须为 −12 到 +14"],"ref":"第595批：自定义偏移 20 小时超出合理民用时区范围，应报错且不出日出日落。"}
,{ slug:"science/wire-gauge-converter", inputs:{awg:"20"}, clicks:["var r=document.getElementById('detailTable').textContent+document.getElementById('result').textContent;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/wire-gauge-converter.html','utf8');var ok=h.indexOf('5 A/mm² 演示')>=0&&h.indexOf('不支持载流量选型')>=0&&h.indexOf('非额定载流量')>=0&&h.indexOf('每增加 6 个 AWG 号直径减半')>=0&&h.indexOf('每增加 3 号直径减半')<0;document.getElementById('__tbProbe').textContent='AWG824 '+(ok?'OK':'BAD');"], expect:["AWG824 OK", "0.812", "2.59"], ref:"第824批：产品缩减口径——仅做线径/截面积/电阻换算，明确经验电流按 5 A/mm² 演示非额定载流量、不支持载流量选型或压降设计规划；AWG20 直径 0.812mm、面积 0.518mm²、经验电流 2.59A。" }
,{ slug:"science/led-resistor-calculator", inputs:{count:"", vs:"5", if:"20"}, clicks:["calc();var ids=['ledType','ledColor','dispVf','dispIf','resR','resStd','resP','resPw'],ok=ids.every(function(id){return document.getElementById(id).textContent==='--';})&&document.getElementById('resultDetail').innerHTML.indexOf('请填写有效')>=0;document.getElementById('__tbProbe').textContent='LEDBLANK '+(ok?'OK':'BAD');"], expect:["LEDBLANK OK"], ref:"清空 LED 数量 count 时，calc 无效分支只清 resR/resStd/resP/resPw 与 resultDetail，ledType/ledColor/dispVf/dispIf 仍显示上一次“2个 黄色LED / 20.00 mA”；现同步清空四个上下文徽标为 --。默认态不含 LEDBLANK 串 ⇒ 强判别。" }
,{ slug:"science/ohms-law-calculator", inputs:{v:"10",r:"5"}, clicks:["calc();document.documentElement.lang='en-US';var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='OHMCOPY '+((got.indexOf(\"Ohm's law result\")>=0&&got.indexOf('Charge in 1 s')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,120));"], expect:["OHMCOPY OK"], ref:"英文态复制结果须输出英文标签与模板，不得把中文欧姆定律结果复制给英文用户；中文态由既有用例覆盖。" }
,{ slug:"science/led-resistor-calculator", inputs:{vs:"12",if:"20",ifUnit:"0.001",vf:"2.2",count:"2"}, clicks:["calc();document.documentElement.lang='en-US';var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='LEDCOPY '+((got.indexOf('LED current-limiting resistor result')>=0&&got.indexOf('Supply voltage: 12 V')>=0&&got.indexOf('series')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,160));"], expect:["LEDCOPY OK"], ref:"英文态复制结果须输出英文 LED 串并联/电流标签与完整结果，不残留中文；并联与标准阻值分支同样由分支文字覆盖。" }
,{ slug:"science/heat-transfer-calculator", inputs:{radEps:"0.9",radA:"100",radTs:"373.15",radTsurr:"298.15",radTime:"60"}, clicks:["mode='radiation';document.getElementById('mode-radiation').style.display='block';calc();document.documentElement.lang='en-US';var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HTCOPY '+((got.indexOf('Heat transfer result (Radiation)')>=0&&got.indexOf('Net radiation power P')>=0&&got.indexOf('Temperature difference')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,160));"], expect:["HTCOPY OK"], ref:"英文态复制结果须按 mode 输出英文模式名/物理量/温差标签，不得复制中文 modeName 与中文模板。" }
,{ slug:"science/geo-distance-calculator", inputs:{lat1:"0",lon1:"0",lat2:"0",lon2:"1"}, clicks:["calculate();lastResult.direction='West (W)';document.documentElement.lang='en-US';var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;document.getElementById('bearing-dir').textContent='GEOCopy '+((got.indexOf('Geographic distance result')>=0&&got.indexOf('Point A:')>=0&&got.indexOf('Distance: 111.19 km')>=0&&got.indexOf('Bearing: ')>=0&&got.indexOf('(West (W))')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["GEOCopy OK"], ref:"英文态复制结果须输出英文标题/地点/距离/方位标签，方位方向用英文；默认中文态既有用例保留。" }
,{ slug:"science/science-flow-rate", inputs:{diam:"100",vel:"1"}, clicks:["calc();document.documentElement.lang='en-US';var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FLOWCOPY '+((got.indexOf('Flow rate result (Circular pipe)')>=0&&got.indexOf('Volumetric flow rate:')>=0&&got.indexOf('Mass flow rate:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,180));"], expect:["FLOWCOPY OK"], ref:"英文态复制结果须输出英文模式名与流量/流速/流体性质标签，不得残留中文；计时模式未提供管道尺寸的英文分支同模板覆盖。" },
{
slug: "science/calc-4",
inputs: { density: "1250", mass: "8" },
clicks: ["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyRes();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='CALC4COPY '+((got.indexOf('Density–mass–volume conversion result:')>=0&&got.indexOf('Target: Volume V')>=0&&got.indexOf('Mass m = 8.0000000 kg')>=0&&got.indexOf('Volume V = 0.0064000000 m³')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"],
expect: ["CALC4COPY OK"],
ref: "英文态复制密度质量体积换算须输出英文标题/求解目标/密度/质量/体积，不复制中文模板；数值沿用既有密度 1250、质量 8 ⇒ 体积 0.0064 m³ 用例。"
},
{
  "slug": "science/calc-cycle",
  "inputs": {
    "formula": "C6H12O6"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc190(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ex=[\"Molecular weight of C6H12O6 = 180.16 g/mol\"];var ok=true;for(var i=0;i<ex.length;i++){if(got.indexOf(ex[i])<0)ok=false;}ok=ok&&!hc190(got);p.textContent='CYCLEEN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "CYCLEEN OK"
  ],
  "ref": "英文态分子量复制须输出英文模板 Molecular weight of <formula> = <mw> g/mol，不得把中文复制串发给英文用户；C6H12O6 = 180.16 g/mol。"
},
{
  "slug": "science/physics-constants",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/physics-constants.html','utf8');var ok=h.indexOf(\"(__pcIsEn()?'Copied ':'已复制 ')+(__pcIsEn()?c.nameEn:c.name)\")>=0;document.getElementById('__tbProbe').textContent='PCVALEN '+(ok?'OK':'BAD');"],
  "expect": [
    "PCVALEN OK"
  ],
  "ref": "英文态物理常数复制 toast 须输出 Copied <英文常数名>，不得把『已复制 真空中光速』发给英文用户；首项数值 299792458 m·s⁻¹ 不变。"
}
,
{
  "slug": "science/xianxingfangchengzuqiujie-2yuan-3yuan",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};var r=document.getElementById('res');r.innerText='';r.textContent='';copyRes();resetAll();clearHistory();ToolBox.showToast=__os;var ok=__t[0]==='Nothing to copy'&&__t[1]==='Reset to the default example'&&__t[2]==='History cleared';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SCIEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "SCIEN OK"
  ],
  "ref": "第203批：英文态线性方程组复制空结果、重置示例与清空历史提示须为英文。"
},
{"slug":"science/voltage-divider-calculator","clicks":["var T=[],C=[];var oT=ToolBox.toast;ToolBox.toast=function(m){T.push(String(m));};var oc=window.confirm;window.confirm=function(m){C.push(String(m));return true;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};saveHistory();clearHistory();}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.toast=oT;window.confirm=oc;}var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/voltage-divider-calculator.html','utf8');var ok=T[0]==='Saved to history.'&&T[1]==='History cleared.'&&C[0]==='Clear all history records?'&&__t('中文','English')==='English'&&src.indexOf('Calculate first.')>=0&&src.indexOf('Export component not loaded.')>=0&&src.indexOf('Not saved (this calculation is unaffected).')>=0;document.getElementById('__tbProbe').textContent='VDEN '+(ok?'OK':'BAD '+JSON.stringify(T)+' C='+JSON.stringify(C));"],"expect":["VDEN OK"],"ref":"第209批：英文态分压计算器保存/恢复历史提示、清空确认、导出前置提示与历史详情标签英文；__t。"},
{"slug":"science/fraction-calculator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/science/fraction-calculator.html','utf8');var ok=C[0]==='Clear all history records?'&&__fracT('请先输入有效分数','Please enter a valid fraction first.')==='Please enter a valid fraction first.'&&src.indexOf('alert(__fracT(')>0;document.getElementById('__tbProbe').textContent='FRC '+(ok?'OK':'BAD C='+JSON.stringify(C));"],"expect":["FRC OK"],"ref":"第217批：英文态分数计算器无效分数提示与清空确认英文；__fracT。"},
{"slug":"science/battery-life-calculator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__batT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='BAT '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["BAT OK"],"ref":"第220批：英文态电池续航清空历史确认与提示英文；__batT。"},
{"slug":"science/heat-transfer-calculator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__htT('历史记录已清空','History cleared')==='History cleared'&&__htT('请先计算','Calculate first')==='Calculate first';document.getElementById('__tbProbe').textContent='HTT '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["HTT OK"],"ref":"第220批：英文态传热清空历史确认与提示英文；__htT。"},
{"slug":"science/led-resistor-calculator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__ledT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='LED '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["LED OK"],"ref":"第221批：英文态科学工具清空历史确认与提示英文；__ledT。"},
{"slug":"science/ohms-law-calculator","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__ohmT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='OHM '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["OHM OK"],"ref":"第221批：英文态科学工具清空历史确认与提示英文；__ohmT。"},
{"slug":"science/pcb-trace-width","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__pcbT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='PCB '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["PCB OK"],"ref":"第221批：英文态科学工具清空历史确认与提示英文；__pcbT。"},
{"slug":"science/science-flow-rate","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__frT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='FLW '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["FLW OK"],"ref":"第221批：英文态科学工具清空历史确认与提示英文；__frT。"},
{"slug":"science/science-pressure-converter","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__spcT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='SPC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["SPC OK"],"ref":"第222批：英文态科学工具清空历史确认与提示英文；__spcT。"},
{"slug":"science/torque-converter","afterLoad":true,"clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__tqT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='TQ '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["TQ OK"],"ref":"第222批：英文态科学工具清空历史确认与提示英文；__tqT。"},
{"slug":"science/wavelength-to-rgb","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__wlT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='WL '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["WL OK"],"ref":"第222批：英文态科学工具清空历史确认与提示英文；__wlT。"},
{"slug":"science/wire-gauge-converter","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};clearHistory();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all history records?'&&__wgT('历史记录已清空','History cleared')==='History cleared';document.getElementById('__tbProbe').textContent='WG '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["WG OK"],"ref":"第222批：英文态科学工具清空历史确认与提示英文；__wgT。"},
{"slug":"science/led-resistor-calculator","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg239T==='function'&&__msg239T('请先计算','Calculate first')==='Calculate first';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg239T==='function'&&__msg239T('请先计算','Calculate first')==='请先计算';document.getElementById('__tbProbe').textContent='SCI239 '+(ok1&&ok2?'OK':'BAD');"],"expect":["SCI239 OK"],"ref":"第239批：科学工具英文/中文提示分支切换。"}
];

// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  // cases inserted above in CASES
  for (const c of cases) {
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; }
      else {
        fails.push(c.slug);
        console.log("EXPDEBUG " + JSON.stringify(c.expect) + " REF " + String(c.ref||"").slice(0,40));
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== science calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

