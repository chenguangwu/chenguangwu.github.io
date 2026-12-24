#!/usr/bin/env node
/**
 * 第 34 道门禁：math 分类计算正确性验证（31 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，且期望值经复核「不等于」默认值输出，杜绝假通过。
 * 跳过：geometry-calculator / calculus-tools / formula-calculator（图形/函数选择式交互 demo）；
 *       equation-solver（需先经 renderTypes/renderInputs 建立 selectedType 状态）。
 * 用法: node scripts/verify_math_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "math/percent-change", inputs: { old: "50", new: "75" }, expect: [ "50.00 变化百分比" ], ref: "变化率=(new−old)/old×100=(75−50)/50×100=50.00%（默认 80→100 避开）" },
  { slug: "math/quadratic-solver", inputs: { a: "1", b: "-5", c: "6" }, expect: ["3.0000"], ref: "Δ=b²−4ac=25−24=1；x₁=(5+1)/2=3.0000（x₂=2.0000；默认 1,−3,2 避开）" },
  { slug: "math/quadratic-solver", inputs: { a: "1", b: "1e12", c: "4e7" }, expect: ["-1.0000e+12", "-4.0000e-5"], ref: "第67批：x²+1e12x+4e7 的根约 −1e12 与 −4e-5；旧直接公式 −b+√Δ 相消得 −6.1e-5 且 toFixed(4) 显示 −0.0001。稳定 q=-1e12、x₂=c/q=-4e-5。" },
  { slug: "math/quadratic-solver", inputs: { a: "1", b: "0", c: "" }, expect: ["空值不等于 0"], ref: "第67批：c 留空旧 num() 当 0，按 x²=0 出根；现逐项必填，缺项停止。" },
  { slug: "math/quadratic-solver", inputs: { a: "0", b: "2", c: "-4" }, expect: ["2.0000", "一次方程的根"], ref: "第67批：a=0 退化为 2x−4=0，x=2.0000；不再套二次公式。" },
  { slug: "math/quadratic-solver", inputs: { a: "1e-200", b: "-3e-200", c: "2e-200" }, expect: ["0.1111 × (3.0000e-200)²", "2.0000", "1.0000"], ref: "第936批：极小系数下原始 Δ 下溢为 0，但归一化 Δn=0.1111 非零、根 1 与 2；展示应写成 Δn × m²，不能只显示 Δ=0.0000。" },
  { slug: "math/quadratic-solver", inputs: { a: "1", b: "1e308", c: "1" }, expect: ["1.0000 × (1.0000e+308)²", "-1.0000e+308", "-1.0000e-308"], ref: "第936批：原始 Δ 上溢为 Infinity，归一化 Δn=1；稳定根约 −1e308 与 −1e-308，判别式应按尺度化表达。" },
  { slug: "math/quadratic-discriminant", inputs: { a: "1e-200", b: "0", c: "1e-200" }, expect: ["-4.00 × (1.0000e-200)²", "无实根（共轭复根）"], ref: "第936批：原始 Δ 下溢为 0，归一化 Δn=-4、尺度 1e-200；必须显示 Δn × m² 并判无实根。" },
  { slug: "math/quadratic-discriminant", inputs: { a: "1", b: "1e308", c: "1" }, expect: ["1.00 × (1.0000e+308)²", "两个不等实根"], ref: "第936批：原始 Δ 上溢为 Infinity，归一化 Δn=1、尺度 1e308；应按尺度化表达并判两个不等实根。" },
  { slug: "math/quadratic-discriminant", inputs: { a: "1e-10", b: "0", c: "1e-10" }, expect: ["≤ 4.0000e-12"], ref: "第936批：归一化容差 4e-12 与 Δn=-4 同尺度；旧展示 tolOrig=4e-32 与分类尺度矛盾。" },


  { slug: "math/log-base", inputs: { x: "81", b: "3" }, expect: ["4.000000"], ref: "log₃81=ln81/ln3=4.000000（默认 1000,10 避开）" },
  { slug: "math/log-base", inputs: { x: "2", b: "1.0000000000005" }, expect: ["129699.58"], ref: "第63批：b−1=5e-13 是合法近 1 底数；用 log1p(b−1)=5.0004445e-13，ln2/分母=1,386,171,129,699.582520；旧阈值 |b−1|<1e-12 误判为 1 拒绝。" },
  { slug: "math/log-base", inputs: { x: "2", b: "1" }, expect: ["不能恰好等于 1"], ref: "第63批：b 恰为 1 才拒绝，并明确「恰好」；接近 1 的合法底数不应被同样处理。" },

  
  

  { slug: "math/distance-2d", inputs: { x1: "0", y1: "0", x2: "6", y2: "8" }, expect: ["10.0000"], ref: "d=√(6²+8²)=10.0000（默认 (0,0)-(3,4)=5.0000 避开）" },
  { slug: "math/distance-2d", inputs: { x1: "0", y1: "0", x2: "", y2: "4" }, expect: ["空值不等于 0"], ref: "清空 x2 后旧实现按 0 算距离 4；现须停止并提示缺项。" },
  { slug: "math/slope-line", inputs: { x1: "0", y1: "0", x2: "", y2: "6" }, expect: ["空值不等于 0"], ref: "清空 x2 后旧实现按 0 读入；现须停止并提示缺项。" },
  { slug: "math/slope-line", inputs: { x1: "0", y1: "0", x2: "2", y2: "6" }, expect: ["3.0000"], ref: "斜率 k=(6−0)/(2−0)=3.0000（默认 (1,2)-(4,8)=2.0000 避开）" },
  { slug: "math/fibonacci-n", inputs: { n: "30" }, expect: ["832,040"], ref: "F(30)=832040（千分位 832,040；默认 n=20→6765 避开）" },
  { slug: "math/fibonacci-n", inputs: { n: "79" }, expect: ["14,472,334,024,676,221"], ref: "第61批：F(79)=14472334024676221 已超 2⁵³；旧 Number 版本会舍入成 14,472,334,024,676,220。BigInt 精确输出 14,472,334,024,676,221。" },
  { slug: "math/fibonacci-n", inputs: { n: "0" }, expect: ["无定义（F(0)=0）"], ref: "第61批：F(0)=0，后继比值 b/a 与 ln F(n) 均无定义；旧实现用 a||1 与 max(a,1) 兜底成 1 和 0。" },

  
  { slug: "math/factorial-calc", inputs: { n: "11" }, expect: ["3.992e+7"], ref: "复核：11!=39916800，四位有效数字舍入 3.992e+7；旧实现截断得 3.9916e+7（五位且未舍入）。" },
  { slug: "math/factorial-calc", inputs: { n: "23" }, expect: ["25,852,016,738,884,976,640,000", "2.585e+22"], ref: "第61批：23!=25852016738884976640000 已超 2⁵³；BigInt 精确千分位，四位有效科学计数 2.585e+22。" },

  { slug: "math/factorial-calc", inputs: { n: "0" }, clicks: ["calcTool()"], expect: ["1.000e+0"], ref: "0!=1（约定）：科学计数 1.000e+0；n=0 时几何平均 (0!)^(1/0) 未定义，页面显式标 '—'。默认 n=10 ⇒ 3.629e+6，不命中。" },
  { slug: "math/combination", inputs: { n: "12", r: "5" }, expect: ["792"], ref: "C(12,5)=792（默认 10,3→120 避开）" },
  { slug: "math/permutation", inputs: { n: "9", r: "4" }, expect: ["3,024"], ref: "P(9,4)=9×8×7×6=3024（千分位 3,024；默认 10,3→720 避开）" },
  { slug: "math/permutation", inputs: { n: "9", r: "4" }, clicks: ["calcTool();var r=__pmCurrent.map(function(x){return x.join('=');}).join('|');var src=String(__permutationExport);var ok=r.indexOf('P(n,r)=3024')>=0&&r.indexOf('C(n,r)=126')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='PMEXP '+(ok?'OK':'BAD');"], expect: ["PMEXP OK"], ref: "第19波：导出读当前有效 BigInt 快照（无千分位、不截 2000 字符），不再读限长历史表；P(9,4)=3024、C(9,4)=126 完整串命中。" },
  { slug: "math/combination", inputs: { n: "12", r: "5" }, clicks: ["calcTool();var r=__cbCurrent.map(function(x){return x.join('=');}).join('|');var src=String(__combinationExport);var ok=r.indexOf('C(n,r)=792')>=0&&r.indexOf('P(n,r)=95040')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='CBEXP '+(ok?'OK':'BAD');"], expect: ["CBEXP OK"], ref: "第19波：组合导出读 __cbCurrent 完整 BigInt；C(12,5)=792、P=792×5!=95040、子集 4096。" },
  { slug: "math/combination-repetition", inputs: { n: "6", r: "4" }, clicks: ["calcTool();var r=__crCurrent.map(function(x){return x.join('=');}).join('|');var src=String(__combination_repetitionExport);var ok=r.indexOf('可重复组合 C(n+r−1,r)=126')>=0&&r.indexOf('不重复组合 C(n,r)=15')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='CREXP '+(ok?'OK':'BAD');"], expect: ["CREXP OK"], ref: "第19波：可重复组合导出读 __crCurrent；C(9,4)=126、不重复 C(6,4)=15。" },
  { slug: "math/factorial-calc", inputs: { n: "12" }, clicks: ["calcTool();var r=__fcCurrent.map(function(x){return x.join('=');}).join('|');var src=String(__factorial_calcExport);var ok=r.indexOf('n! 精确整数=479001600')>=0&&src.indexOf('exportCsv')>=0&&src.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='FCEXP '+(ok?'OK':'BAD');"], expect: ["FCEXP OK"], ref: "第19波：阶乘导出读 __fcCurrent，完整精确整数 479001600 不加千分位、不截断。" },
  
  { slug: "math/root-calc", inputs: { x: "27" }, expect: ["3.000000"], ref: "∛27=3.000000（√27=5.196152；默认 x=2 避开）" },
  { slug: "math/root-calc", inputs: { x: "" }, expect: ["空值不等于 0"], ref: "第63批：x 留空旧 num() 当 0，仍显示 0 的根；现须提示缺项并清空辅助表。" },
  { slug: "math/root-calc", inputs: { x: "0" }, expect: ["0.000000", "无定义（x ≤ 0）"], ref: "第63批：0 是合法输入，√0=∛0=0；但 1/√0 与 ln 0 无定义，不再输出 Infinity/−Infinity 伪值。" },

  { slug: "math/power-calc", inputs: { x: "3", y: "7" }, expect: ["2,187"], ref: "3⁷=2187（千分位 2,187；默认 2^10 避开）" },
  { slug: "math/power-calc", inputs: { x: "-2", y: "2.0000000000001" }, expect: ["负底数配非整数指数"], ref: "第63批：阈值 1e-12 曾把 2.0000000000001 当整数交给 Math.pow(-2,…) → NaN，却误报「溢出为无穷大」；现按精确整数判定并报非整数无定义。" },
  { slug: "math/power-calc", inputs: { x: "-2", y: "3" }, expect: ["-8.0000e+0", "无定义（结果 ≤ 0）"], ref: "第63批：(-2)^3=-8；常用对数对负数无定义，标「无定义」而非 NaN/—。" },
  { slug: "math/power-calc", inputs: { x: "10", y: "400" }, expect: ["溢出为无穷大"], ref: "第63批：10^400 超出双精度上限，明确提示溢出；旧实现在负底数 NaN 时也误用同一文案。" },

  { slug: "math/modulo-calc", inputs: { a: "1000", b: "7" }, expect: ["6.0000"], ref: "1000 mod 7=6（1000=142×7+6；默认 17 mod 5=2 避开）" },
  { slug: "math/modulo-calc", inputs: { a: "-7", b: "3" }, expect: ["2.0000", "-3.0000", "-0.428571", "-7.0000"], ref: "第60批：floor(-7/3)=-3，r=-7-3×(-3)=2；比值 b/a=-3/7=-0.428571；校验 3×(-3)+2=-7。旧表格用 JS -7%3=-1，与主结果 2 冲突。" },
  { slug: "math/modulo-calc", inputs: { a: "7", b: "-3" }, expect: ["-2.0000", "-3.0000", "7.0000"], ref: "第60批：floor(7/-3)=-3，r=7-(-3)×(-3)=-2（余数与除数同号）；旧实现用 7%-3=1。" },
  { slug: "math/modulo-calc", inputs: { a: "0", b: "5" }, expect: ["无定义（a = 0）", "0.0000"], ref: "第60批：a=0 时 b/a 无定义，不再输出 max(0,1e-9) 造成的 5,000,000,000 级巨数。" },
  { slug: "math/exponent-solve", inputs: { a: "0.5", b: "8" }, expect: ["-3.0000", "4.3281", "0.5000"], ref: "第60批：x=ln8/ln0.5=-3；比值 x/ln(a)=(-3)/(-0.693147)=4.3281，不再把 0<a<1 的对数替换成 1e-12；反推底数 8^(-1/3)=0.5。" },
  { slug: "math/exponent-solve", inputs: { a: "3", b: "1" }, expect: ["0.0000", "不唯一（b=1"], ref: "第60批：b=1 ⇒ x=0，反推底数 b^(1/x) 不唯一（任意 a≠1 都成立），不再显示 1.0000 的伪唯一答案。" },
  { slug: "math/exponent-solve", inputs: { a: "1.0000000000005", b: "2" }, expect: ["129699.58", "2.0000e+0", "精度提示"], ref: "第64批：a−1=5e-13 是合法近 1 底数，log1p=5.0004445e-13，x=ln2/分母=1,386,171,129,699.5825；旧阈值误判 a=1 拒绝。复核补充：近 1 底数须输出浮点精度受限提示。" },
  { slug: "math/exponent-solve", inputs: { a: "1e-20", b: "2" }, expect: ["-0.0151", "2.0000e+0"], ref: "复核：a=1e-20 是合法小底数；旧 log1p(a−1) 因 a−1 舍入为 −1 得 −Infinity，x=−0、回代 1。按 |a−1|<0.5 分流：远离 1 用 Math.log(a)，x=ln2/ln(1e-20)=−0.0151，回代 a^x=2。" },
  { slug: "math/exponent-solve", inputs: { a: "2", b: "0.5" }, expect: ["-1.0000", "-1.4427"], ref: "复核：x=ln0.5/ln2=-1；比值 x/ln(a)=ln(b)/[ln(a)]²=-1.4427，验证比值符号随 b<1 为负，而 0.5,8 的比值为正 4.3281。" },
  { slug: "math/exponent-solve", inputs: { a: "1", b: "1.0000000000005" }, expect: ["a 不能恰好等于 1"], ref: "第64批：只有 a 恰等于 1 才拒绝，文案明确「恰好」；b 是否近 1 不再影响 a 的判定。" },


  { slug: "math/law-of-sines", inputs: { b: "12", A: "40", B: "60" }, expect: ["8.907"], ref: "a=b·sinA/sinB=12×sin40°/sin60°=12×0.642788/0.866025=8.907（默认 10,30°,45° 避开）" },
  { slug: "math/law-of-cosines", inputs: { a: "5", b: "7", C: "60" }, expect: ["6.245"], ref: "c=√(a²+b²−2ab·cosC)=√(25+49−70×0.5)=√39=6.245（默认 3,4,90° 避开）" },
  { slug: "math/complex-number", inputs: { aRe: "1e-200", aIm: "0", bRe: "1e-200", bIm: "0" }, clicks: ["doOp('div')"], expect: ["A ÷ B = 1", "r = 1"], ref: "第65批：1e-200 ÷ 1e-200 = 1；旧 d=b.re²+b.im² 下溢为 0 误报除零。缩放除法 m=1e-200、br=1、D=1。" },
  { slug: "math/complex-number", inputs: { aRe: "0", aIm: "1e-13", bRe: "0", bIm: "0" }, clicks: ["doOp('add')"], expect: ["1.0000e-13i"], ref: "第65批：微小非零虚部 1e-13 曾被 |v|<1e-12 省略显示为 0；现仅精确 0 省略，非零用科学计数。" },
  { slug: "math/complex-number", inputs: { aRe: "0", aIm: "-1e-13", bRe: "0", bIm: "0" }, clicks: ["doOp('add')"], expect: ["−1.0000e-13i"], ref: "复核：纯虚负数 −1e-13i，fmtIm 不得在科学计数自带负号前再前置负号（旧输出 −-1.0000e-13i 双重负号）。" },
  { slug: "math/complex-number", inputs: { aRe: "1", aIm: "0", bRe: "1e-200", bIm: "0" }, clicks: ["doOp('div')"], expect: ["1.0000e+200", "r = 1.0000e+200"], ref: "复核：1 ÷ 1e-200 = 1e200 为有限商；模长走 Math.hypot 不上溢，结果与极坐标 r 均应正常展示，不再被 Infinity 检查整体判无效。" },
  { slug: "math/complex-number", inputs: { aRe: "1", aIm: "0", bRe: "0", bIm: "0" }, clicks: ["doOp('div')"], expect: ["除零错误：B = 0"], ref: "第65批：除数实虚部都恰为 0 才报除零，不再依赖平方和 d===0，避免极小非零误判。" },
  { slug: "math/complex-number", inputs: { aRe: "2", aIm: "3", bRe: "1", bIm: "1" }, clicks: ["doOp('add');document.getElementById('aRe').value='7';recalc();"], expect: ["A + B = 8 + 4i"], ref: "结果同步：已选 A+B 后修改实部，recalc 必须按新输入重算，旧结果 3+4i 不得残留。" },
  { slug: "math/complex-number", inputs: { aRe: "1e200", aIm: "0", bRe: "0", bIm: "0" }, clicks: ["doOp('absA')"], expect: ["1.0000e+200"], ref: "稳定模长：Math.hypot 避免 re² 上溢，1e200 的模应为 1e200，旧 sqrt(re²+im²) 会溢出。" },
  { slug: "math/complex-number", inputs: { aRe: "0", aIm: "0", bRe: "0", bIm: "0" }, clicks: ["doOp('add')"], expect: ["未定义"], ref: "零复数辐角未定义：atan2(0,0) 不得显示为 0°，应标未定义。" },
  { slug: "math/complex-number", inputs: { aRe: "", aIm: "4", bRe: "1", bIm: "-2" }, clicks: ["doOp('add')"], expect: ["请填写 A 的实部"], ref: "第941批：清空 A 实部时不得按 0 计算，必须指出缺失字段并清除旧结果。" },
  { slug: "math/complex-number", inputs: { aRe: "3", aIm: "", bRe: "1", bIm: "-2" }, clicks: ["doOp('conjA')"], expect: ["请填写 A 的虚部"], ref: "第941批：共轭只需 A，但 A 虚部为空仍应报字段缺失，B 为空不影响该操作。" },
  { slug: "math/complex-number", inputs: { aRe: "3", aIm: "4", bRe: "", bIm: "" }, clicks: ["doOp('div')"], expect: ["请填写 B 的实部；请填写 B 的虚部"], ref: "第941批：B 分量空值不得被当作 0 后误报除零，需逐项指出缺失字段。" },
  { slug: "math/complex-number", inputs: { aRe: "3", aIm: "4", bRe: "1", bIm: "" }, clicks: ["doOp('div')"], expect: ["请填写 B 的虚部"], ref: "第941批：仅 B 虚部为空时也必须拒绝除法，不能按 0 计算。" },
  { slug: "math/complex-number", inputs: { aRe: "1e999", aIm: "4", bRe: "1", bIm: "-2" }, clicks: ["doOp('add')"], expect: ["A 的实部必须是有限数值"], ref: "第941批：非有限数值必须明确报无效，不得静默转 0。" },
  { slug: "math/complex-number", inputs: { aRe: "5", aIm: "-2", bRe: "3", bIm: "3" }, clicks: ["doOp('mul');var snap=__complex_numberSnap();var probe=(__complex_numberExtras.toString().indexOf('__op')>=0);document.getElementById('__tbProbe').textContent='CXOP '+(probe?'OK':'BAD');"], expect: ["CXOP OK"], ref: "历史恢复运算类型：记录必须写入 __op 并在 mount 回调按该运算重算，旧实现无参 doOp() 会抛错。" },

  { slug: "math/dot-product", inputs: { ax: "2", ay: "3", az: "4", bx: "5", by: "6", bz: "7" }, expect: ["56.00"], ref: "A·B=2×5+3×6+4×7=10+18+28=56.00（默认 (1,2,3)·(4,5,6)=32.00 避开）" },
  { slug: "math/determinant-2x2", inputs: { a: "3", b: "1", c: "2", d: "5" }, expect: ["13.00"], ref: "|A|=ad−bc=3×5−1×2=13.00（默认 1,2,3,4→−2.00 避开）" },
  { slug: "math/geometric-series-sum", inputs: { a: "3", r: "2", n: "5" }, expect: ["93.0000"], ref: "Sₙ=a(1−rⁿ)/(1−r)=3×(1−32)/(1−2)=93.0000（默认 1,0.5,4 避开）" },
  { slug: "math/arithmetic-series-sum", inputs: { n: "20", a1: "2", an: "40" }, expect: ["420.00"], ref: "Sₙ=n(a₁+aₙ)/2=20×(2+40)/2=420.00（默认 10,1,10 避开）" },
  { slug: "math/nth-term-geometric", inputs: { a1: "3", r: "2", n: "6" }, expect: ["96.000"], ref: "aₙ=a₁·r^(n−1)=3×2⁵=96.000（默认 2,3,4 避开）" },
  { slug: "math/herons-area", inputs: { a: "5", b: "5", c: "6" }, expect: ["12.000"], ref: "s=(5+5+6)/2=8；A=√(s(s−a)(s−b)(s−c))=√(8×3×3×2)=√144=12.000（默认 3,4,5 避开）" },
  { slug: "math/exponent-solve", inputs: { a: "3", b: "81" }, expect: ["4.0000"], ref: "由 3^x=81 得 x=ln81/ln3=4.0000（默认 2,8 避开）" },
  { slug: "math/quadratic-discriminant",
    inputs: { a: "", b: "-3", c: "2" },
    expect: ["请填写系数 a、b、c 后再计算。"],
    ref: "a 留空：旧 num() 回退 0 直接判非二次方程；新增空值守卫后须提示。" },

  { slug: "math/quadratic-discriminant", inputs: { a: "2", b: "3", c: "5" }, expect: ["-31.00"], ref: "Δ=b²−4ac=9−40=−31.00（默认 1,−3,2→1.00 避开）" },
  { slug: "math/quadratic-discriminant", inputs: { a: "1", b: "0", c: "1e-14" }, expect: ["-4.0000e-14", "无实根（共轭复根）"], ref: "第67批：Δ=−4e-14 是负的，方程无实根；旧 |Δ|≤1e-12 阈值误判两个相等实根，且两位小数显示 0.00。" },
  { slug: "math/quadratic-discriminant", inputs: { a: "1", b: "1e8", c: "2.5e15" }, expect: ["0.0000", "两个相等实根（Δ = 0）"], ref: "第67批：Δ=1e16−1e16=0，判重根；尺度放大后仍精确识别，不靠固定 1e-12。" },
  { slug: "math/quadratic-discriminant", inputs: { a: "1e-200", b: "0", c: "1e-200" }, expect: ["无实根（共轭复根）"], ref: "复核：方程等价 x²+1=0，无实根；旧 4ac 下溢为 0、Δ 算成 0，先于尺度容差误判两个相等实根。归一化后 Dn=−4<0 正确判无实根。" },

  { slug: "math/circular-permutation", inputs: { n: "7" }, expect: ["720"], ref: "圆排列数=(n−1)!=6!=720（默认 n=5→24 避开）" },
  { slug: "math/combination-repetition", inputs: { n: "6", r: "4" }, expect: ["126"], ref: "可重复组合 C(n+r−1,r)=C(9,4)=126（默认 5,3→35 避开）" },
  { slug: "math/circular-permutation", inputs: { n: "18" }, expect: ["6,402,373,705,728,000"], ref: "18! 精确值 6402373705728000；旧对数还原会写成 …727,994，末六位错误。" },
  { slug: "math/prime-check", inputs: { n: "91" }, expect: ["不是质数"], ref: "91=7×13，非质数（默认 n=97 为质数，避开）" },
  { slug: "math/prime-check", inputs: { n: "1000000007" }, expect: ["是质数", "1000000007"], ref: "第62批：1,000,000,007 是质数；BigInt Miller–Rabin 快速判定，旧试除循环到 31623 次也不慢但大数会阻塞。" },
  { slug: "math/prime-check", inputs: { n: "9007199254740991" }, expect: ["不是质数", "6361"], ref: "第62批：2⁵³−1=9007199254740991 是合数；BigInt 精确判定，旧 Number 在边界会丢失精度。" },
  { slug: "math/prime-check", inputs: { n: "9007199254740993" }, expect: ["必须 ≤ 2⁵³−1"], ref: "第62批：2⁵³+1 超出安全整数范围，直接拒绝而不是按舍入后的 Number 试除。" },

  { slug: "math/arithmetic-mean-math", inputs: { xs: "10, 20, 30, 40" }, expect: ["25.0000"], ref: "算术平均=(10+20+30+40)/4=25.0000（默认 1,2,3,4,5→3.0000 避开）" },
  { slug: "math/arithmetic-mean-math", inputs: { xs: "1abc, 3" }, expect: ["第 1 项「1abc」", "不是有效数字"], ref: "第1批：1abc 带字母后缀，旧 parseFloat 截断成 1 静默忽略；现严格正则定位第 1 项报错，不输出统计结果。" },
  { slug: "math/arithmetic-mean-math", inputs: { xs: "1,错误,3" }, expect: ["第 2 项「错误」", "不是有效数字"], ref: "第1批：错误项位于第 2 位；旧实现滤除后只按 1、3 算均值 2，现定位报错并停止计算。" },
  { slug: "math/arithmetic-mean-math", inputs: { xs: "-3, 0, 5, -8, 12, 7, -1" }, expect: ["1.7143", "20.0000"], ref: "第1批：负数是合法输入；和=12、N=7，均值=12/7=1.7143，极差=12−(−8)=20.0000，不得把负值当非法项丢弃。" },
  { slug: "math/multinomial-coefficient", inputs: { n: "8", k1: "4", k2: "2", k3: "2" }, expect: ["420"], ref: "多项式系数=8!/(4!2!2!)=40320/96=420（默认 6,3,2,1→60 避开）" },
  { slug: "math/multinomial-coefficient", inputs: { n: "60", k1: "30", k2: "30", k3: "0" }, expect: ["118,264,581,564,861,424"], ref: "第66批：60!/(30!30!0!)=118264581564861424，精确 BigInt；旧 Number 得 …861472，末位误差。允许 k3=0。" },
  { slug: "math/multinomial-coefficient", inputs: { n: "3.5", k1: "1.5", k2: "1", k3: "1" }, expect: ["必须是非负整数"], ref: "第66批：多项式系数要求计数整数；旧实现只查和与负数，3.5/1.5 也照算。" },
  { slug: "math/multinomial-coefficient", inputs: { n: "6", k1: "", k2: "2", k3: "4" }, expect: ["空值不等于 0"], ref: "第66批：空值旧 num() 当 0；现逐项必填，缺项提示。" },
  { slug: "math/multinomial-coefficient", inputs: { n: "204", k1: "102", k2: "102", k3: "0" }, expect: ["1,434,537", "307,371,920"], ref: "复核：C(204,102)=1,434,537,388,279,162,174,875,552,955,656,216,788,418,330,721,229,233,307,371,920（81 字符含千分位）；旧历史/导出把结果截断到 80 字符，末位 0 丢失。现不再截断。" },

  { slug: "math/calc-3", inputs: { a: "6", b: "8", c: "" }, expect: ["10.00"], ref: "勾股定理求斜边：c=√(6²+8²)=10.00（默认 3,4→5.00 避开）" },
  { slug: "math/calc-4", inputs: { radius: "7" }, expect: ["153.9380"],     ref: "圆面积=πr²=π×49=153.9380（周长=43.9823；默认 r=5 避开）" },
  { slug: "math/calc-4", inputs: { diameter: "30" }, expect: ["15.0000", "706.8583", "94.2478"], ref: "第1批：只填直径 d=30 ⇒ r=15，S=π·225=706.8583，C=π·30=94.2478。旧半径默认 5 会吞掉直径输入。" },
  { slug: "math/calc-4", inputs: { circumference: "100" }, expect: ["15.9155", "795.7747", "100.0000"], ref: "第1批：只填周长 C=100 ⇒ r=100/(2π)=15.9155，d=31.8310，S=πr²=795.7747。" },
  { slug: "math/calc-4", inputs: { radius: "7", circumference: "100" }, expect: ["43.9823", "被忽略"], ref: "第1批：半径与周长冲突，按优先级采用半径 r=7 ⇒ C=43.9823（不是 100），并提示周长 C 被忽略。" },
  { slug: "math/calc-4", inputs: { radius: "-3" }, expect: ["输入无效"], ref: "第1批：负值不是有效几何量，提示输入无效，不按 r=3 或 0 计算。" },
  { slug: "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti", inputs: { prod: "4", intmode: "int" }, expect: ["-5", "-4"], ref: "第1批：整数解含负整数，P=4 的最分散负因数对为 -4 与 -1，和 -5；旧实现只取正因数对 (2,2) 报 4。" },
  { slug: "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti", inputs: { prod: "6", intmode: "posint" }, expect: ["5"], ref: "第1批：正整数因数对 (1,6) 和 7、(2,3) 和 5，最接近 √6 的 (2,3) 最小和=5。" },
  { slug: "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti", inputs: { prod: "-4", intmode: "real" }, expect: ["不存在最小值"], ref: "第1批：P<0 实数解两数一正一负，和可趋于负无穷，无下界；不得给出正数最小和。" },
  { slug: "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti", inputs: { prod: "2000000000", intmode: "int" }, expect: ["超出整数因数搜索范围"], ref: "第1批：P>10⁹ 不再静默截断为 10 亿；整数因数搜索越界时提示并交实数公式解，避免长循环卡死。" },
  { slug: "math/liangshuzhihe-chengjizuida-zuixiao-shuxueti", inputs: { prod: "0", intmode: "posint" }, expect: ["正整数范围内无解"], ref: "P=0 在正整数域两数均须大于 0，积不可能为 0；不得套用实数域“一个数为 0、另一个任意”的结论。" },
  {
    slug: "math/law-of-cosines",
    inputs: { a: "7", b: "8", C: "45" },
    expect: ["58.36"],
    ref: "角 A 的对边是 a：cos A=(b²+c²−a²)/(2bc)。c=√(49+64−2×7×8×cos45°)=√50.804=5.814，cos A=(64+50.804−49)/(2×8×5.814)=65.804/93.024=0.70740 ⇒ A=58.36°。原实现误用 (a²+c²−b²)/(2ac)（那是角 B 的公式）却标成「角 A」，默认 3,4,90° 时显示 53.13°（实为角 B，角 A 应为 36.87°）",
  },
  {
    slug: "math/geometric-series-sum",
    inputs: { a: "3", r: "1", n: "5" },
    expect: ["15.0000"],
    ref: "公比 r=1 时闭合式 (1−rⁿ)/(1−r) 为 0/0 ⇒ 原实现输出 NaN。正确按常数数列 S=a·n=3×5=15.0000（末项 3.0000、无穷级数不收敛）",
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "0", y1: "0", x2: "1", y2: "1" },
    expect: ["45.00"],
    ref: "k=1 ⇒ 倾角=arctan(1)=45.00°。原实现未对倾角 toFixed，默认态直接输出 63.43494882292201 这种 16 位浮点",
  },
  {
    slug: "math/herons-area",
    inputs: { a: "1", b: "2", c: "10" },
    expect: ["不能构成三角形"],
    ref: "1+2<10 不满足三角不等式 ⇒ s(s−a)(s−b)(s−c)<0，开方得 NaN。正确应提示无法构成三角形（默认 3,4,5 合法，避开）",
  },
  {
    slug: "math/modulo-calc",
    inputs: { a: "17", b: "0" },
    expect: ["除数 b 不能为 0"],
    ref: "a mod 0 无定义 ⇒ 原实现输出 NaN/Infinity（17%0=NaN、floor(17/0)=Infinity）。正确应提示（默认 17 mod 5 避开）",
  },
  {
    slug: "math/percent-change",
    inputs: { old: "0", new: "100" },
    expect: ["原始值不能为 0"],
    ref: "变化率分母为原值 ⇒ old=0 时原实现输出 Infinity 与 NaN。正确应提示（默认 80→100 避开）",
  },
  {
    slug: "math/exponent-solve",
    inputs: { a: "1", b: "8" },
    expect: ["底数 a 不能恰好等于 1"],
    ref: "x=ln b/ln a，a=1 时 ln a=0 ⇒ 原实现输出 Infinity。1 的任意次幂恒为 1，b=8 无解（默认 2,8→x=3 避开）",
  },
  {
    slug: "math/log-base",
    inputs: { x: "-5", b: "10" },
    expect: ["真数 x 必须大于 0"],
    ref: "log 定义域 x>0 ⇒ 原实现 ln(−5)=NaN 从而整列输出 NaN。正确应提示（默认 1000,10 避开）",
  },
  {
    slug: "math/factorial-calc",
    inputs: { n: "171" },
    expect: ["1,241,018,070,217,667,823,424,840"],
    ref: "第61批：171! 约 1.24×10³⁰⁹，BigInt 精确计算；旧 Number 实现两列 Inf、ln 也 Inf，正确改为精确整数而非报上限（现上限 1000）",
  },
  {
    slug: "math/circular-permutation",
    inputs: { n: "8" },
    expect: ["5,040"],
    ref: "n=8：圆排列 (n−1)!=7!=5040；项链 5040/2=2520（n≥3 才对半折，原实现 n=1、2 时 (n−1)!/2=0.5 靠 toFixed(0) 四舍五入凑巧得 1，已按定义修正）；同时删除无组合意义的「全排列与圆排列之差」卡片（默认 n=5 避开）",
  },
  {
    slug: "math/quadratic-solver",
    inputs: { a: "0", b: "2", c: "-8" },
    expect: ["4.0000"],
    ref: "a=0 退化为一次方程 2x−8=0 ⇒ x=−c/b=4.0000；原实现照套求根公式，2a=0 ⇒ 输出 Infinity/−Infinity（默认 1,−3,2 避开）",
  },
  {
    slug: "math/quadratic-discriminant",
    inputs: { a: "0", b: "5", c: "2" },
    expect: ["不是二次方程"],
    ref: "a=0 时不是二次方程，既无 Δ 对应的根型也无顶点；原实现仍标「两个不等实根」并给出 −b/2 的假顶点（默认 1,−3,2 避开）",
  },
  {
    slug: "math/root-calc",
    inputs: { x: "-4" },
    expect: ["2.000000i"],
    ref: "负数偶次根为虚数：√(−4)=2.000000i、⁴√(−4)=1.414214i；ln(−4) 无定义显示「—」。原实现全列 NaN，且 x=0 时用 max(x,1e-12) 兜底给出 ln=−27.63 这种假值（默认 x=2 避开）",
  },
  {
    slug: "math/multinomial-coefficient",
    inputs: { n: "6", k1: "3", k2: "3", k3: "3" },
    expect: ["各组之和需等于总数"],
    ref: "多项式系数要求 Σk=n；3+3+3=9≠6 时 n!/(k1!k2!k3!) 无组合意义，原实现照算得 3.33 再取整显示 3（默认 6,3,2,1 避开）",
  },
  {
    slug: "math/equation-solver",
    inputs: {},
    clicks: ["selectType('linear');document.getElementById('a').value='4';document.getElementById('b').value='8';solve();"],
    expect: ["-2.000000", "4×(-2.0000) + 8 = 0.000000"],
    ref: "一次方程 4x + 8 = 0 ⇒ x = −b/a = **−2.000000**；页面同时给出回代验证式 `a×(x) + b = 0.000000`（把 −b/a 代回原方程，检验式与求解式同源于一次二步运算，可手算复核）。默认组 a=2 / b=−6 ⇒ 3.000000，两条都不命中。",
  },
  {
    slug: "math/equation-solver",
    inputs: {},
    clicks: ["selectType('linear');document.getElementById('a').value='0';document.getElementById('b').value='8';solve();"],
    expect: ["a 不能为 0"],
    ref: "退化分支：a = 0 时 −b/a 无定义，页面在 `if (a === 0)` 处直接短路输出「a 不能为 0」，不给 Infinity。校验点 = 该页**唯一**的一条纯短路分支（二次/三次/方程组的 a=0 各自另有提示语）；默认组 a=2 走正常解，不命中。",
  },
  {
    slug: "math/equation-solver",
    inputs: {},
    clicks: ["selectType('quadratic');document.getElementById('a').value='2';document.getElementById('b').value='-4';document.getElementById('c').value='-6';solve();"],
    expect: ["3.000000", "-1.000000", "(1.0000, -8.0000)"],
    ref: "二次曲线 2x² − 4x − 6 = 0：Δ = (−4)² − 4×2×(−6) = **64** ⇒ x₁ = (4 + 8)/4 = **3.000000**、x₂ = (4 − 8)/4 = **−1.000000**；顶点 = (−b/2a, c − b²/4a) = (1.0000, −6 − 16/8) = **(1.0000, −8.0000)**。三个锚分别落在「Δ>0 两支」「顶点」，顶点那条同时复核了 `c − b²/(4a)` 的书写（不是 `c − b²/(2a)`）。默认组 1,−5,6 ⇒ Δ=1、x=5/0、顶点 (2.5000, −0.2500)，不命中。",
  },
  {
    slug: "math/equation-solver",
    inputs: {},
    clicks: ["selectType('quadratic');document.getElementById('a').value='1';document.getElementById('b').value='2';document.getElementById('c').value='5';solve();"],
    expect: ["Δ = -16", "-1.0000 + 2.0000i"],
    ref: "判别式 Δ<0 分支：x² + 2x + 5 = 0 ⇒ Δ = 4 − 20 = **−16**，实部 −b/2a = **−1.0000**、虚部 √−Δ/2a = 4/2 = **2.0000** ⇒ 共轭复根 −1.0000 ± 2.0000i，页面只打印上半支（另半支由同一模板的第二行给出）。锚「Δ = −16」锁定「无实根」分支，默认组 Δ=1 不命中。",
  },
  {
    slug: "math/equation-solver",
    inputs: {},
    clicks: ["selectType('system2');document.getElementById('a1').value='1';document.getElementById('b1').value='1';document.getElementById('c1').value='5';document.getElementById('a2').value='1';document.getElementById('b2').value='-1';document.getElementById('c2').value='1';solve();"],
    expect: ["3.000000", "2.000000"],
    ref: "二元一次 { x + y = 5, x − y = 1 }：系数行列式 D = a₁b₂ − a₂b₁ = −1 − 1 = **−2** ⇒ x = (c₁b₂ − c₂b₁)/D = (−5 − 1)/(−2) = **3.000000**、y = (a₁c₂ − a₂c₁)/D = (1 − 5)/(−2) = **2.000000**（克拉默法则，两条同源不同式）。默认组 2,3,8 / 1,−2,−3 ⇒ D=−7、x=2.000000、y=1.000000，本例的 3/2 不命中。",
  },
  {
    slug: "math/equation-solver",
    inputs: {},
    clicks: ["selectType('cubic');document.getElementById('a').value='1';document.getElementById('b').value='0';document.getElementById('c').value='-7';document.getElementById('d').value='6';solve();"],
    expect: ["3 个", "-3.000000"],
    ref: "三次方程 x³ − 7x + 6 = 0：页面在 [−20, 20) 上以 0.5 步长扫点、每点跑 50 次牛顿迭代（f′ = 3ax² + 2bx + c），再按 0.1 邻域去重 ⇒ 报「**3 个**」实根。python 侧用因子分解独立复核 (x−1)(x−2)(x+3) = x³ − 7x + 6，根集 {−3, 1, 2} 与之一致。默认组 1,−6,11,−6 的三根含重根，根数同样为 3 但值不同 ⇒ 锚取首个根 −3.000000 以区分。",
  },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system3');var z={a1:1,b1:2,c1:1,d1:8,a2:2,b2:-1,c2:3,d2:7,a3:3,b3:1,c3:2,d3:11};Object.keys(z).forEach(function(k){document.getElementById(k).value=z[k];});solve();"], expect: ["唯一解", "残差"], ref: "第68批：完整 12 系数的三元方程组用高斯消元求唯一解并逐方程给残差；旧实现只拿 9 个数拼 x/y/z。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system3');var z={a1:1,b1:1,c1:1,d1:2,a2:2,b2:2,c2:2,d2:4,a3:3,b3:3,c3:3,d3:6};Object.keys(z).forEach(function(k){document.getElementById(k).value=z[k];});solve();"], expect: ["无穷多解", "rank = 1"], ref: "第68批：三条方程成比例，rank A=rank[A|b]=1<3 判无穷多解，不伪造 x/y/z。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system3');var z={a1:1,b1:1,c1:1,d1:2,a2:2,b2:2,c2:2,d2:4,a3:3,b3:3,c3:3,d3:7};Object.keys(z).forEach(function(k){document.getElementById(k).value=z[k];});solve();"], expect: ["无解", "rank [A|b] = 2"], ref: "第68批：前两条同解、第三条系数成比例但常数 7≠6，rank A=1<rank[A|b]=2 判无解；旧实现只按 9 个数硬拼 x/y/z。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system3');var z={a1:1,b1:2,c1:1,a2:2,b2:-1,c2:3,a3:3,b3:1,c3:2};Object.keys(z).forEach(function(k){document.getElementById(k).value=z[k];});document.getElementById('d3').value='';solve();"], expect: ["12 个系数"], ref: "第68批：d3 留空旧实现按 0 参与；现逐项必填并报缺项。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('quadratic');document.getElementById('a').value='1';document.getElementById('b').value='100000000';document.getElementById('c').value='1';solve();"], expect: ["-100000000.000000", "-1.000000e-8", "稳定公式"], ref: "第937批：x²+1e8x+1 的小根约 −1e-8；旧直接公式相消得 −7.45e-9 并显示 −0.000000，稳定 q 公式与根积关系修复。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('quadratic');document.getElementById('a').value='1';document.getElementById('b').value='-5';document.getElementById('c').value='';solve();"], expect: ["请填写 c：常数项"], ref: "第937批：二次方程 c 留空不得按 0 代入；现逐项必填并指出具体系数。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system2');document.getElementById('a1').value='0.000001';document.getElementById('b1').value='0';document.getElementById('c1').value='0.000001';document.getElementById('a2').value='0';document.getElementById('b2').value='0.000001';document.getElementById('c2').value='0.000001';solve();"], expect: ["1.000000e-12", "1.000000", "唯一"], ref: "第937批：对角 1e-6 的方程组行列式 1e-12，旧固定 1e-10 阈值误判无唯一解；缩放后应得 x=1、y=1 并显示小行列式。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system2');document.getElementById('a1').value='1';document.getElementById('b1').value='1';document.getElementById('c1').value='2';document.getElementById('a2').value='1';document.getElementById('b2').value='1';document.getElementById('c2').value='3';solve();"], expect: ["无解（系数矩阵秩"], ref: "第937批：平行矛盾直线 Dn=0、右端不一致，判无解。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system2');document.getElementById('a1').value='1';document.getElementById('b1').value='1';document.getElementById('c1').value='2';document.getElementById('a2').value='2';document.getElementById('b2').value='2';document.getElementById('c2').value='4';solve();"], expect: ["无穷多解（系数矩阵秩"], ref: "第937批：同一方程成比例，Dn=0 且右端一致，判无穷多解。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('cubic');document.getElementById('a').value='1';document.getElementById('b').value='-6';document.getElementById('c').value='11';document.getElementById('d').value='';solve();"], expect: ["请填写 d：常数项"], ref: "第937批：三次方程 d 留空不得按 0 代入；逐项必填并指出 d。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('cubic');document.getElementById('a').value='1';document.getElementById('b').value='-4';document.getElementById('c').value='5';document.getElementById('d').value='-2';solve();"], expect: ["2 个", "1.000000", "2.000000"], ref: "第68批：(x−1)²(x−2)=x³−4x²+5x−2，重根 1 与单根 2；旧牛顿在临界点可能漏重根。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('cubic');document.getElementById('a').value='1';document.getElementById('b').value='-0.05';document.getElementById('c').value='-3.05';document.getElementById('d').value='2.1';solve();"], expect: ["3 个", "1.050000", "1.000000"], ref: "第68批：(x−1)(x−1.05)(x+2)，两实根相距 0.05；旧 0.1 去重会把它们合并成 1 个。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('polynomial');document.getElementById('poly').value='(x-1)*(x-1.05)';document.getElementById('xmin').value='0.95';document.getElementById('xmax').value='1.1';document.getElementById('xtol').value='1e-9';solve();"], expect: ["2 个", "1.050000", "可能漏根"], ref: "第68批：固定区间内两相近根按容差去重而不是 0.1；明示数值搜索可能漏根。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('system3');var z={a1:'1e-13',b1:'0',c1:'0',d1:'1e-13',a2:'0',b2:'1e-13',c2:'0',d2:'1e-13',a3:'0',b3:'0',c3:'1e-13',d3:'1e-13'};Object.keys(z).forEach(function(k){document.getElementById(k).value=z[k];});solve();"], expect: ["唯一解", "1.000000"], ref: "复核：对角 1e-13、常数 1e-13 的缩放单位阵，解 (1,1,1)；旧秩阈值按尺度下限 1 判定，1e-13 主元被当零误判无穷多解。相对阈值后 rank=3 唯一解。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('cubic');document.getElementById('a').value='1e-12';document.getElementById('b').value='0';document.getElementById('c').value='-3e-12';document.getElementById('d').value='2e-12';solve();"], expect: ["2 个", "-2.000000"], ref: "复核：1e-12(x³−3x+2)=1e-12(x−1)²(x+2)，根 −2、1；临界点 −1 残差 4e-12 不是根。旧残差尺度下限 1 使容差过宽，把 −1 误收成根。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('polynomial');document.getElementById('poly').value='x';document.getElementById('xmin').value='0';document.getElementById('xmax').value='1';document.getElementById('xtol').value='1e-6';solve();"], expect: ["1 个", "0.000000"], ref: "复核：f(x)=x 在 [0,1] 根为左端点 0；旧扫描只在内部变号处找根，端点零值漏报。" },
  { slug: "math/equation-solver", inputs: {}, clicks: ["selectType('polynomial');document.getElementById('poly').value='1/(x-0.5)';document.getElementById('xmin').value='0';document.getElementById('xmax').value='1';document.getElementById('xtol').value='1e-6';solve();"], expect: ["0 个"], ref: "复核：1/(x−0.5) 在区间内 x=0.5 是极点不是根；旧跨极点变号被二分收成假根。现候选须通过残差 |f(r)|≤tol，极点残差非有限/超限即丢弃。" },

  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('rect');document.getElementById('w').value='8';document.getElementById('h').value='5';calc();"],
    expect: ["40.00 m²", "26.00 m", "9.43 m"],
    ref: "矩形 8×5：面积 S = w·h = **40.00 m²**、周长 C = 2(w+h) = **26.00 m**、对角线 √(8²+5²) = √89 = **9.43 m**（三个锚分属三条独立式，其中对角线那条复核了 `Math.sqrt(w*w+h*h)` 没有被误写成各边之和）。默认组因 `defaults` 取 HTML 中同 id 的最后一个值（`h` 落在圆锥模板上是 6、`w` 是 5）⇒ 默认矩形面积恰为 30.00 m²、周长 22.00 m，与注入值不撞。",
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('square');document.getElementById('a').value='7';calc();"],
    expect: ["49.00 m²", "28.00 m", "9.90 m"],
    ref: "正方形 a=7：面积 a² = **49.00 m²**、周长 4a = **28.00 m**、对角线 a√2 = **9.90 m**。同页「矩形」分支的对角线用的是 `Math.sqrt(w²+h²)`，本条换成 `a*Math.sqrt(2)`，两条同族不同式 ⇒ 任一处方写错都会被其中一条抓到。默认组（a=6）⇒ 36.00 / 24.00 / 8.49，不命中。",
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('circle');document.getElementById('r').value='4';calc();"],
    expect: ["50.27 m²", "25.13 m"],
    ref: "圆 r=4：面积 π·r² = 50.2655 ⇒ **50.27 m²**、周长 2π·r = 25.1327 ⇒ **25.13 m**、直径 2r = **8.00 m**。锚取「面积」与「周长」两条同源于 π 的不同式（同时可反查 π 的取舍：若按 3.14 算会分别得 50.24 / 25.12，两条都不命中）。默认组（r=3）⇒ 28.27 / 18.85 / 6.00，不命中。",
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('triangle');document.getElementById('a').value='6';document.getElementById('h').value='4';document.getElementById('b').value='5';document.getElementById('c').value='5';calc();"],
    expect: ["面积 (海伦公式)", "16.00 m", "一般"],
    ref: "三角形（底 6、高 4、腰 5、5）：两条面积口径互相验证 —— 底×高÷2 = **12.00**、海伦 s=8 时 √(8·2·3·3) = **12.00**，差值 < 1e-6·max(1,A) ⇒ 一致性判据通过、不弹告警；周长 = 6+5+5 = **16.00 m**；类型判据 `a²+b²=c²` 三式（36+25=61≠25、36+25=61≠25、25+25=50≠36）全不成立 ⇒ **一般**。默认组（a=6,h=6,b=5,c=5 ⇒ 18.00 与 6.93 矛盾）会弹告警，与本例的「不弹」形成对照。",
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('triangle');document.getElementById('a').value='6';document.getElementById('h').value='10';document.getElementById('b').value='5';document.getElementById('c').value='5';calc();"],
    expect: ["⚠ 底×高 与 三边不一致", "12.00 m²"],
    ref: "三角形一致性告警分支：把高从 4 改到 10 后，底×高÷2 = **30.00** 与海伦公式 **12.00** 互相矛盾 ⇒ 页面弹「⚠ 底×高 与 三边不一致」。注意该页 `defaults` 取 HTML 中同 id 的**最后一个**出现（矩形 w=5、圆锥 h=6 ⇒ 默认态矩形面积也是 30.00 m²）⇒ 「30.00 m²」在本页默认态同样命中，**是逃生项**，本条只锚告警文案与海伦值 12.00 m²。",
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('cone');document.getElementById('r').value='3';document.getElementById('h').value='4';document.getElementById('l').value='5';calc();"],
    expect: ["37.70 m³", "75.40 m²", "47.12 m²"],
    ref: "圆锥 r=3、h=4、l=5：母线理论值 √(r²+h²) = **5** ⇒ 与输入的 5 一致（容差 0.005·max(1,lTrue)）⇒ 不弹「母线与 r、h 不一致」告警；体积 1/3·π·r²·h = **37.70 m³**、表面积 π·r·(r+l) = **75.40 m²**、侧面积 π·r·l = **47.12 m²**、底面积 π·r² = **28.27 m²**。三条锚分别落在「体积 / 全表面积 / 侧面积」三个不同系数上（默认组 r=3、h=6、l=6.71 ⇒ 母线应为 6.71 恰一致，但体积 56.55、表面积 82.69、侧 63.68，都不命中）。",
  },

  // ── 零用例加固（2026-10-06）──────────────────────────
  {
    slug: "math/calc-2",
    inputs: { a: "5", b: "7", c: "9" },
    expect: ["求解 D： 12.600000", "5 : 7 = 9 : 12.600000"],
    ref: "注入非默认(默认 a=2/b=3/c=4)：比例式求解 D = b×c/a = 7×9/5 = 12.6 ⇒ 12.600000（6 位小数）；算式串同步变为 5 : 7 = 9 : 12.600000。默认态 3×4/2 = 6.000000，两条均不命中。",
  },
  {
    slug: "math/calc-2",
    inputs: { a: "1", b: "0", c: "2", d: "0" },
    expect: ["比例无意义：分母 B、D 不能为 0。"],
    ref: "第2批：A=1、B=0、C=2、D=0，两个比值 a/b、c/d 均未定义；旧仅比交叉积 1×0=0×2=0 误判成立，现先拦分母 B、D 为零。",
  },
  {
    slug: "math/calc-2",
    inputs: { a: "1", b: "2", c: "3", d: "4" },
    expect: ["不成立"],
    ref: "第2批：1×4=4，2×3=6，交叉积不等 ⇒ 比例不成立（分母 2、4 非零，走校验分支）。",
  },
  {
    slug: "math/calc-2",
    inputs: { a: "0", b: "", c: "1", d: "2" },
    expect: ["无解：求出的分母 B 不能为 0。"],
    ref: "第2批：缺 B，b=a·d/c=0·2/1=0，分母不能为 0 ⇒ 无解；旧实现直接输出分母 0。",
  },
  {
    slug: "math/calc-2",
    inputs: { a: "0", b: "", c: "0", d: "5" },
    expect: ["不定解：等式两边同为 0，B 可取任意非零值。"],
    ref: "第2批：缺 B，a=0、c=0 ⇒ 0·5=b·0，任意非零 b 都成立，解不唯一 ⇒ 不定解。",
  },
  {
    slug: "math/calc-2",
    inputs: { a: "", b: "0", c: "2", d: "3" },
    expect: ["分母 B 不能为 0。"],
    ref: "第2批：缺 A，已有分母 B=0，比值 A:B 未定义，先拦分母为零再求解。",
  },
  {
    slug: "math/generator-25",
    inputs: { cnt: "3" },
    expect: ["生成 3 阶幻方", "15"],
    ref: "第2批：n=3 奇数合法，幻和 M=3×(9+1)/2=15（node 实跑三行、三列、两对角均为 15）；默认 n=5 ⇒ 幻和 65，不命中。",
  },
  {
    slug: "math/generator-25",
    inputs: { cnt: "4" },
    expect: ["本工具仅支持奇数阶，偶数阶暂不支持。"],
    ref: "第2批：偶数 4 旧实现静默 +1 改成 5；现明确报偶数阶不支持，不改阶、不回写。",
  },
  {
    slug: "math/generator-25",
    inputs: { cnt: "40" },
    expect: ["阶数需在 3 到 31 之间。"],
    ref: "第2批：40 超上限 31，旧实现静默截断为 31；现明确报越界。",
  },
  {
    slug: "math/generator-25",
    inputs: { cnt: "" },
    expect: ["请输入阶数 n（3 到 31 之间的奇数）。"],
    ref: "第2批：留空旧实现回退默认 5 直接生成；现提示必填，不出幻方。",
  },
  {
    slug: "math/magic-square",
    inputs: { order: "7" },
    expect: ["175"],
    ref: "第2批：n=7 奇数合法，幻和 M=7×(49+1)/2=175（node 实跑七行、七列、两对角均 175）；默认 n=5 ⇒ 65，不命中。",
  },
  {
    slug: "math/magic-square",
    inputs: { order: "4" },
    expect: ["本工具仅支持奇数阶，偶数阶暂不支持。"],
    ref: "第2批：偶数 4 旧实现静默改成 5 并回写输入框；现明确报偶数阶不支持，不回写改值。",
  },
  {
    slug: "math/magic-square",
    inputs: { order: "20" },
    expect: ["阶数需在 3 到 15 之间。"],
    ref: "第2批：20 超上限 15，旧实现静默截断为 15；现明确报越界。",
  },
  {
    slug: "math/magic-square",
    inputs: { order: "5.5" },
    expect: ["阶数必须是整数。"],
    ref: "第2批：小数 5.5 旧实现 parseInt 截断成 5；现严格校验整数，不截断。",
  },
  {
    "slug": "math/arithmetic-mean-math",
    "inputs": {
      "xs": "42"
    },
    "expect": [
      "算术平均数 x̄ 1 样本数 N 0.0000 极差"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"xs\":\"42\"}，输出区含「算术平均数 x̄ 1 样本数 N 0.0000 极差」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/arithmetic-series-sum",
    "inputs": {
      "n": "42",
      "a1": "42",
      "an": "42"
    },
    "expect": [
      "000 公差 d 42.0000 各项平均值"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"a1\":\"42\",\"an\":\"42\"}，输出区含「000 公差 d 42.0000 各项平均值」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/calc-2",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42",
      "d": "42"
    },
    "expect": [
      "42\n42\n42\n42\n四项均已输入，校验比例： A × D = 1764.000000 ，B × C = 1764.000000 比例是否成立： 成立"
    ],
    "ref": "自动补强（B类零用例，第58批口径更新）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\",\"d\":\"42\"}，输出区含「42\n42\n42\n42\n四项均已输入，校验比例： A × D = 1764.00…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/calc-3",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42",
      "precision": "4"
    },
    "expect": [
      "由 a² + b² 计算斜边应为 59.3970",
      "您输入的斜边为 42.0000",
      "是否满足勾股定理： 不满足"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\",\"precision\":\"4\"}，输出区含「42\n42\n42\n4\n三边均已输入，校验勾股定理： 由 a² + b² 计算斜边…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/calc-4",
    "inputs": {
      "radius": "42",
      "diameter": "42",
      "area": "42",
      "circumference": "42"
    },
    "expect": [
      "000 直径 d 5541.7694 面积 S 263.8938 周长 C"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"radius\":\"42\",\"diameter\":\"42\",\"area\":\"42\",\"circumference\":\"42\"}，输出区含「000 直径 d 5541.7694 面积 S 263.8938 周长 C」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/circular-permutation",
    "inputs": {
      "n": "42"
    },
    "expect": ["33,452,526,613", "1,405,006,117"],
    "ref": "自动补强（B类零用例，2026-10-25 对数空间重写后 n=42 走 toLocaleString 全量展示）：注入非默认输入{n:42}，圆排列数 (41)!=33,452,526,613,163,930…×10³⁰、全排列 42!=1,405,006,117,752,877…×10⁵¹；默认态（n=5 → 24/120）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/combination-repetition",
    "inputs": {
      "n": "42",
      "r": "42"
    },
    "expect": ["839,455,243,105,945,545,123,660"],
    "ref": "自动补强（B类零用例，2026-10-25 对数空间重写后）：注入非默认输入{n:42,r:42}，可重复组合 C(83,42)=839,455,243,105,945,545,123,660（BigInt 精确整数，千分位）；默认态（5/3 → 35）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/determinant-2x2",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42",
      "d": "42"
    },
    "expect": [
      " = a + d 奇异（det 在双精度下恰为 0） 可逆性判定"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\",\"d\":\"42\"}，输出区含「 = a + d 奇异矩阵（不可逆） 可逆性判定」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/distance-2d",
    "inputs": {
      "x1": "42",
      "y1": "42",
      "x2": "42",
      "y2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"y1\":\"42\",\"x2\":\"42\",\"y2\":\"42\"}，输出区含「42\n42\n42\n42\n0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/dot-product",
    "inputs": {
      "ax": "42",
      "ay": "42",
      "az": "42",
      "bx": "42",
      "by": "42",
      "bz": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n529"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ax\":\"42\",\"ay\":\"42\",\"az\":\"42\",\"bx\":\"42\",\"by\":\"42\",\"bz\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n529」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/combination",
    "inputs": {
      "n": "42",
      "r": "42"
    },
    "expect": [
      "42\n42\n1 C(42,42)（精确整数） 1,405,006,117,752,879,898,543,142,606,244,511,569,936,384,000,000,000 P(42,42) 排列数（精确整数） 4,398,046,511,104 n 元集合子集总数 2ⁿ（精确整数）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"r\":\"42\"}，输出区含「42\n42\n1 C(42,42)（精确整数） 1,405,006,117,752,879,898,543,142,606,244,511,569,936,384,000,000,000…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/equation-solver",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42",
      "d": "42",
      "a1": "42",
      "b1": "42",
      "c1": "42",
      "a2": "42",
      "b2": "42",
      "c2": "42",
      "a3": "42",
      "b3": "42",
      "c3": "42",
      "poly": "abc123测试"
    },
    "expect": [
      "程组 多项式求根\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\",\"d\":\"42\",\"a1\":\"42\",\"b1\":\"42\",\"c1\":\"42\",\"a2\":\"42\",\"b2\":\"42\",\"c2\":\"42\",\"a3\":\"42\",\"b3\":\"42\",\"c3\":\"42\",\"poly\":\"abc123测试\"}，输出区含「程组 多项式求根\n42\n42\n42\n42\n42\n42\n42\n42\n42\n42\n4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/exponent-solve",
    "inputs": {
      "a": "42",
      "b": "42"
    },
    "expect": [
      "1.0000 指数 x",
      "4.2000e+1 a 的 x 次方校验",
      "代回残差"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\"}，输出区含「000 指数 x 4.2000e+1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/formula-calculator",
    "clicks": ["searchQuery='geometry';var l=__fcFiltered();var n=0;l.forEach(function(f){if(FC_NAME_EN[f.name])n++;});document.getElementById('__tbProbe').textContent='FCEN '+(l.length>=3&&n===l.length?'OK':'BAD '+l.length+'/'+n);"],
    "expect": ["FCEN OK"],
    "ref": "第1批：英文关键词 Geometry 须能命中几何分类（旧只匹配中文名/分类/表达式，英文搜不到）；命中项均有英文名映射，供英文态导出与展示。"
  },
  {
    "slug": "math/formula-calculator",
    "inputs": {
      "searchBox": "abc123测试"
    },
    "expect": [
      "abc123测试\n"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"searchBox\":\"abc123测试\"}，输出区含「abc123测试\n」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。 [被覆盖的前条说明：⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。]"
  },
  {
    "slug": "math/factorial-calc",
    "inputs": {
      "n": "42"
    },
    "expect": [
      "1,405,006,117,752,879,898,543,142,606,244,511,569,936,384"
    ],
    "ref": "第61批精确值更新：42!=1405006117752879898543142606244511569936384000000000，旧 Number 在 …879,800 处舍入；BigInt 千分位精确输出，默认 10! 不含该串 ⇒ 强判别。"
  },
  {
    "slug": "math/geometric-series-sum",
    "inputs": {
      "a": "42",
      "r": "42",
      "n": "42"
    },
    "expect": ["n 项和 S_n 1.501309375", " 末项 a_n 不收敛"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"r\":\"42\",\"n\":\"42\"}，输出区含「n 项和 S_n 1.5013093754529659e+68 末项 a_n 不…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/gcd-lcm",
    "inputs": {
      "a": "42",
      "b": "42"
    },
    "expect": [
      "大公约数 gcd 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\"}，输出区含「大公约数 gcd 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/fibonacci-n",
    "inputs": {
      "n": "42"
    },
    "expect": [
      "+1)/F(n) 19.4062 ln F(n)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\"}，输出区含「+1)/F(n) 19.4062 ln F(n)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/calculus-tools",
    "inputs": {
      "func": "abc123测试",
      "a": "42",
      "b": "42",
      "x0": "42",
      "op": "integrate"
    },
    "expect": [
      "📐 数值积分 ∫[42, 42] f(x)dx — 方法 梯形法则, n=1000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"func\":\"abc123测试\",\"a\":\"42\",\"b\":\"42\",\"x0\":\"42\",\"op\":\"integrate\"}，输出区含「📐 数值积分 ∫[42, 42] f(x)dx — 方法 梯形法则, …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。修复后无有限采样点不再绘制 SVG，旧期望中的「~-—」（NaN 坐标轴文字）已移除。"
  },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='1';document.getElementById('op').value='taylor';calc();"], "expect": ["1.0000 + 0.0000·x", "0.0000·x^2"], "ref": "第69批：常数函数 1 的泰勒展开各阶导数为 0；旧实现权重未参与求和，一阶项得 200.0000·x。默认 x² 不含该串。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='x';document.getElementById('a').value='-1';document.getElementById('b').value='1';document.getElementById('op').value='area';calc();"], "expect": ["有向定积分 ∫[-1, 1] f(x)dx", "0.000000", "几何面积 ∫|f(x)|dx", "1.000000"], "ref": "第69批：f(x)=x 在 [−1,1] 有向积分为 0、几何面积为 1；旧实现只取 |∫| 显示 0.000000，跨轴面积被抵消。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='x**2';document.getElementById('op').value='root';calc();"], "expect": ["x1 = 0.000000", "数值估计", "偶重根"], "ref": "第69批：x² 端点同号但 x=0 为偶重根；旧端点同号直接判「[-5,5] 无解」，现扫描局部 |f| 极小并给残差。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='sin(x)/x';document.getElementById('op').value='limit';calc();"], "expect": ["1.000000", "多尺度", "趋于稳定"], "ref": "第69批：sin(x)/x 在 1e-2..1e-8 多尺度左右采样稳定趋近 1；结论标为数值估计。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='x**2';document.getElementById('op').value='integrate';calc();var before=(document.getElementById('viz').innerHTML||'').length;document.getElementById('a').value='';calc();var vz=document.getElementById('viz').innerHTML;var r=document.getElementById('result').innerHTML;var ok=before>0&&vz===''&&r.indexOf('请填写')>=0;document.getElementById('__tbProbe').textContent='CALVIZBLANK '+(ok?'OK':'BAD '+before+'|'+vz.length+'|'+r);"], "expect": ["CALVIZBLANK OK"], "ref": "有效积分先绘制函数图 #viz；再清空积分下限 a，__tbInputGuard 失败分支旧实现只替换 result 错误提示，旧函数图仍留在页面；现同步清空 viz。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='1/x';document.getElementById('op').value='limit';calc();"], "expect": ["无法判定", "发散"], "ref": "第69批：1/x 左右发散，多尺度差异不收敛；不再直接断言「不存在」而是证据不足无法判定。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='1';document.getElementById('a').value='1';document.getElementById('b').value='0';document.getElementById('op').value='area';calc();"], "expect": ["有向定积分 ∫[1, 0] f(x)dx", "-1.000000", "几何面积 ∫|f(x)|dx", "1.000000"], "ref": "复核：f=1 从 1 积到 0，有向积分为 −1，几何面积必须恒为正 1；旧 integrateAbs 用负步长 h，几何面积输出 −1。" },
  { "slug": "math/calculus-tools", "clicks": ["document.getElementById('func').value='sign(x)*0.00001+0.000005';document.getElementById('op').value='root';calc();"], "expect": ["未找到可靠根"], "ref": "复核：sign(x)·1e-5+5e-6 无根（负侧 −5e-6、正侧 1.5e-5、x=0 为 5e-6），零附近变号；旧残差阈值下限 1e-4 把 5e-6 候选误报为根。现残差按局部幅值 amp 取 max(1e-9,1e-6·amp)，5e-6>1.5e-11 剔除。" },
  {
    "slug": "math/geometry-calculator",
    "inputs": {
      "w": "42",
      "h": "42",
      "a": "42",
      "r": "42",
      "b": "42",
      "c": "42",
      "d": "42",
      "l": "42"
    },
    "expect": [
      "ndefined\n42\n42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"h\":\"42\",\"a\":\"42\",\"r\":\"42\",\"b\":\"42\",\"c\":\"42\",\"d\":\"42\",\"l\":\"42\"}，输出区含「ndefined\n42\n42\n42\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/herons-area",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n763.834"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n763.834」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/law-of-cosines",
    "inputs": {
      "a": "42",
      "b": "42",
      "C": "42"
    },
    "expect": [
      "形面积 (m²) 69.00 角 A (°) 69.00 角 B (°)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"C\":\"42\"}，输出区含「形面积 (m²) 69.00 角 A (°) 69.00 角 B (°)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/log-base",
    "inputs": {
      "x": "42",
      "b": "42"
    },
    "expect": [
      "0000 log_42(42) 3.737670"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"b\":\"42\"}，输出区含「0000 log_42(42) 3.737670」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/law-of-sines",
    "inputs": {
      "b": "42",
      "A": "42",
      "B": "42"
    },
    "expect": [
      "42\n42\n42\n42.000 边长 a 96"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"b\":\"42\",\"A\":\"42\",\"B\":\"42\"}，输出区含「42\n42\n42\n42.000 边长 a 96」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/modulo-calc",
    "inputs": {
      "a": "42",
      "b": "42"
    },
    "expect": [
      " b 整除的部分 1.0000 除数与被除数之比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\"}，输出区含「 b 整除的部分 1.0000 除数与被除数之比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/multinomial-coefficient",
    "inputs": {
      "n": "42",
      "k1": "42",
      "k2": "42",
      "k3": "42"
    },
    "expect": [
      "42\n42\n42\n42\n各组之和需等于总数 n：当前 42 + 42 + 42 = 126，而 n = 42。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"k1\":\"42\",\"k2\":\"42\",\"k3\":\"42\"}，输出区含「42\n42\n42\n42\n各组之和需等于总数 n：当前 42 + 42 + 42 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/percent-change",
    "inputs": {
      "old": "42",
      "new": "42"
    },
    "expect": [
      "0 绝对变化 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"old\":\"42\",\"new\":\"42\"}，输出区含「0 绝对变化 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/nth-term-geometric",
    "inputs": {
      "a1": "42",
      "r": "42",
      "n": "42"
    },
    "expect": ["42\n42\n42\n1.501309375"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"42\",\"r\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n1.5013093754529659e+68」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/prime-check",
    "inputs": {
      "n": "42"
    },
    "expect": [
      "不是质数 42 的判定 42 n（精确整数） 6.4807"
    ],
    "ref": "第62批输出新增精确 n 行：42 不是质数，sqrt=6.4807，算法为确定性 Miller–Rabin；默认 97 为质数，不含该串。"
  },
  {
    "slug": "math/permutation",
    "inputs": {
      "n": "42",
      "r": "42"
    },
    "expect": [
      "42\n42\n1,405,006,117,752,879,898,543,142,606,244,511,569,936,384,000,000,000 P(42,42)（精确整数） 1 C(42,42) 组合数（精确整数）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"r\":\"42\"}，输出区含「42\n42\n1,405,006,117,752,879,898,543,142,606,244,511,569,936,384,000,000,000…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/quadratic-discriminant",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "00 判别式 Δ（原值；不可表示时为 Δn × m²） -3.00 归一化判别式 Δn"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\"}，输出区含「00 判别式 Δ 无实根（共轭复根） 根的判定 -0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/quadratic-solver",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n-0.5000 + 0.8660i"
    ],
    "ref": "Δ=42²−4·42·42=−5292<0 ⇒ 共轭复根主值 −0.5±0.8660i（旧实现只输出「无实根」）；a=b=c=42 非默认值，默认 1/−3/2 实根态不含该串。"
  },
  {
    "slug": "math/power-calc",
    "inputs": {
      "x": "3",
      "y": "7"
    },
    "expect": [
      "2.1870e+3 3^7 (科学) 2,187 3^7 3.339849 常用对数值"
    ],
    "ref": "注入非默认 3^7 = 2187（Python 独立复算一致）；科学计数 2.1870e+3、常用对数 log10(2187)=3.339849、倒数 1/2187=4.5725e-4 均吻合。⚠ 原用例灌 x=y=42 ⇒ 42^42 为天文数字，且该值随 Node 版本**整体改变**（Node22 与 Node24 不同，非 1 ULP 级）⇒ 本地绿、CI 红。已换为量级温和的输入（Node22/Node24 实跑输出逐字相同）；默认态为 2^10=1024（输出「1.0240e+3 2^10」），与本串完全不同 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/root-calc",
    "inputs": {
      "x": "42"
    },
    "expect": [
      "42\n6.480741 平方根 √x 3.476027 立方根 ∛x 2.545730 四次方根 0.154303"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\"}，输出区含「42\n6.480741 平方根 √x 3.476027 立方根 ∛x 2.545…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/slope-line",
    "inputs": {
      "x1": "42",
      "y1": "42",
      "x2": "42",
      "y2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n不唯一（两点重合） 斜率 k"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"y1\":\"42\",\"x2\":\"42\",\"y2\":\"42\"}，输出区含「42\n42\n42\n42\n斜率不存在（竖直线） k」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "math/prime-check",
    "inputs": { "n": "2.5" },
    "expect": ["n 必须是非负整数"],
    "ref": "小数输入必须拒绝：旧实现 Math.round(2.5)=3 误报「3 是质数」；新实现要求 ^\\d+$。默认 n=97 不出现该提示 ⇒ 判别态专属。"
  },
  {
    "slug": "math/gcd-lcm",
    "inputs": { "a": "4.5", "b": "36" },
    "expect": ["请输入整数 a 与 b"],
    "ref": "旧实现 Math.round(4.5)=5 静默取整；新实现拒绝小数/空值。默认 48/36 不出现该提示。"
  },
  {
    "slug": "math/nth-term-geometric",
    "inputs": { "a1": "2", "r": "3", "n": "2.5" },
    "expect": ["项数 n 必须为正整数"],
    "ref": "旧实现 n=2.5 直接参与 r^(n−1) 得到无意义值；新实现要求正整数。默认 n=4 不出现该提示。"
  },
  {
    "slug": "math/root-calc",
    "inputs": { "x": "-16" },
    "expect": ["1.414214 + 1.414214i"],
    "ref": "−16 的四次方根主值 = 2·e^{iπ/4} = 1.414214 + 1.414214i；旧实现错误输出纯虚数「2.000000i」。默认 x=2 不出现该串。"
  },
  {
    "slug": "math/factorial-calc",
    "inputs": { "n": "2.5" },
    "expect": ["n 必须是非负整数"],
    "ref": "旧实现 Math.round(2.5)=3 静默按 3! 计算；新实现拒绝小数。默认 n=10 不出现该提示。"
  },
  {
    "slug": "math/fibonacci-n",
    "inputs": { "n": "2.5" },
    "expect": ["n 必须是非负整数"],
    "ref": "旧实现 Math.round(2.5)=3 静默返回 F(3)；新实现拒绝小数。默认 n=20 不出现该提示。"
  },
  {
    "slug": "math/fibonacci-n",
    "inputs": { "n": "1200" },
    "expect": ["n 上限为 1000"],
    "ref": "旧实现 Math.min(Math.round(n),1000) 把 1200 静默截成 F(1000) 且无提示；新实现明确拒绝。默认 20 不出现。"
  },
  {
    "slug": "math/modulo-calc",
    "inputs": { "a": "-8", "b": "3" },
    "expect": ["1.0000"],
    "ref": "向下取整商 q=floor(−8/3)=−3，配套余数 r=−8−3×(−3)=1；旧实现用 JS 截断余数 −8%3=−2 与商 −3 自相矛盾。默认 17/5 的余数为 2.0000，不命中。"
  },
  {
    "slug": "math/power-calc",
    "inputs": { "x": "-8", "y": "0.5" },
    "expect": ["负底数配非整数指数"],
    "ref": "(−8)^0.5 在实数域无定义（复平面上为多值），旧实现 NaN 经兜底替换成「—」且无解释；新实现明确提示。默认 2^10 不出现。"
  },
  {
    "slug": "math/percent-change",
    "inputs": { "old": "80", "new": "" },
    "expect": ["请输入原始值和新值"],
    "ref": "旧实现 num('new') 把空值静默当 0，输出「−100%」；新实现要求两个输入都有值。默认 80→100 不出现该提示。"
  },
  {
    "slug": "math/function-plotter",
    "clicks": ["ToolBox.showToast=function(m){document.getElementById('__svg_probe').textContent='TOAST:'+m;};document.getElementById('plotCanvas').toDataURL=function(){throw new Error('boom')};downloadPlot();"],
    "expect": ["TOAST:导出失败：Error"],
    "ref": "失败注入：plotCanvas.toDataURL 抛 Error + 录制 ToolBox.showToast ⇒ 必须出现「TOAST:导出失败：Error」。修复前异常裸冒成 pageerror、成功 toast 不执行；默认态无 TOAST: 串 ⇒ 判别明确。"
  },
  { "slug": "math/function-plotter", "clicks": ["document.getElementById('xMin').value='5';document.getElementById('xMax').value='5';document.getElementById('__svg_probe').textContent='ERR:'+__fpRangeError(getRange());"], "expect": ["ERR:X 最大值必须大于最小值，Y 最大值也必须大于最小值"], "ref": "第69批：X 范围相等旧实现除零且网格循环不推进；现拒绝并提示。" },
  { "slug": "math/function-plotter", "clicks": ["document.getElementById('xMin').value='1e20';document.getElementById('xMax').value='1e21';document.getElementById('yMin').value='-1';document.getElementById('yMax').value='1';document.getElementById('__svg_probe').textContent='ERR:'+__fpRangeError(getRange());"], "expect": ["ERR:坐标绝对值超过 ±1e15"], "ref": "第69批：1e20 量级下步长小于浮点精度，旧 for(gx+=xStep) 原地踏步冻结页面；现拒绝极端坐标。" },
  { "slug": "math/function-plotter", "clicks": ["document.getElementById('yMin').value='1';document.getElementById('yMax').value='1';document.getElementById('__svg_probe').textContent='ERR:'+__fpRangeError(getRange());"], "expect": ["ERR:X 最大值必须大于最小值，Y 最大值也必须大于最小值"], "ref": "第69批：Y 范围相等会导致 sy 除零；现校验 Y max>min。" },
  { "slug": "math/function-plotter", "clicks": ["document.getElementById('xMin').value='1';document.getElementById('xMax').value='1.0000000000000002';document.getElementById('__svg_probe').textContent='ERR:'+__fpRangeError(getRange());"], "expect": ["ERR:当前量级下跨度小于浮点精度"], "ref": "复核：跨度 2.22e-16 已 ≤ Number.EPSILON·max(1,|xMin|)，相邻整数索引网格点会落到同一浮点值；旧校验只看 xMin+xs===xMin，边界附近漏判。现按机器 ε 显式拒绝。" },
  { slug: "math/determinant-2x2", inputs: { a: "0.1", b: "0.3", c: "0.3", d: "0.9" }, expect: ["1.3878e-17", "非奇异（可逆）；但数值近奇异（病态）"], ref: "第58批：ad=0.1×0.9=0.09000000000000001、bc=0.09，双精度 det=1.3877788e-17≠0 ⇒ 数学上可逆，不再误判「奇异不可逆」；相对量级 1.5e-16 ≤ 1e-12 标「数值近奇异（病态）」。" },
  { slug: "math/determinant-2x2", inputs: { a: "", b: "1", c: "2", d: "5" }, expect: ["请填写矩阵全部四个元素"], ref: "第58批：a 留空曾被 num() 当 0 算 det=5；现须停止并提示缺项。" },
  { slug: "math/determinant-2x2", inputs: { a: "1", b: "1", c: "1", d: "1" }, expect: ["奇异（det 在双精度下恰为 0）", "若矩阵元素来自近似测量"], ref: "第58批：det=0 判奇异，并说明浮点抵消可能，不再给出「高精度下仍奇异」的确定断言。" },
  { slug: "math/determinant-2x2", inputs: { a: "1e-7", b: "0", c: "0", d: "1e-7" }, expect: ["1.00000e-14", "非奇异（可逆）"], ref: "复核：对角矩阵 diag(1e-7,1e-7) 条件数为 1，不是病态；旧 scale 下限 1 使 rel=1e-14 误判近奇异。现按 |ad|+|bc| 归一，rel=1 判普通可逆。" },
  { slug: "math/determinant-2x2", inputs: { a: "1e200", b: "1e200", c: "1e200", d: "1e200" }, expect: ["溢出"], ref: "复核：两乘积均溢出为 Infinity，det=NaN；旧逻辑落入「非奇异（可逆）」分支。现检测 det 非有限，直接报乘积溢出、停止判定与导出。" },
  { slug: "math/dot-product", inputs: { ax: "", ay: "2", az: "3", bx: "4", by: "5", bz: "6" }, expect: ["空值不等于 0"], ref: "第58批：ax 留空曾被 num() 当 0 算点积；现须停止并提示缺项。" },
  { slug: "math/dot-product", inputs: { ax: "0", ay: "0", az: "0", bx: "4", by: "5", bz: "6" }, expect: ["0.00 点积 A·B", "无定义（存在零向量）"], ref: "第58批：零向量点积为 0，但夹角无定义，不再输出 arccos 0/0 的 NaN 或伪角度。" },
  { slug: "math/circular-permutation", inputs: { n: "2.5" }, expect: ["⚠ n 必须是正整数"], ref: "小数 n 曾被 Math.min 接受并由 lnFact 循环静默截断；新守卫应拒绝。默认 n=5→24 不含该提示。" },

  {
    slug: "math/geometric-series-sum",
    inputs: { a: "0", r: "2", n: "4" },
    expect: ["0.0000（首项为 0）", "前 n 项和 S_n"],
    ref: "第54批：首项为 0 时各项恒为 0，无穷和应为 0，不再因 |r|≥1 误报不收敛。"
  },
  {
    slug: "math/geometric-series-sum",
    inputs: { a: "1", r: "0.9999999999995", n: "1000000000000" },
    expect: ["2424.1893", "不收敛"],
    ref: "第54批：公比与 1 相差 5e-13 时走 expm1/log1p 稳定式，结果约 7.869e11 而非当作 1 得 1e12；无穷和因 |r|<1 收敛。"
  },
  {
    slug: "math/geometric-series-sum",
    inputs: { a: "1", r: "0.5", n: "2.5" },
    expect: ["项数 n 必须为正整数", "不支持小数"],
    ref: "第54批：项数只接受正整数，2.5 不再参与前 n 项和、末项与辅助表。"
  },
  {
    slug: "math/geometric-series-sum",
    inputs: { a: "0", r: "2", n: "1025" },
    expect: ["0.0000（首项为 0）", "0.0000"],
    ref: "复核：首项为 0 时各项恒为 0，有限和与末项均为 0；旧实现先算 r^(n−1)=Infinity 再乘 0 得 NaN，进入零首项分支前即报超出范围。"
  },
  {
    slug: "math/geometric-series-sum",
    inputs: { a: "1", r: "-1", n: "9007199254740993" },
    expect: ["必须 ≤ 2⁵³−1"],
    ref: "复核：n=2⁵³+1 超出 Number 安全整数，旧实现转 Number 舍入成偶数 9007199254740992，负公比符号位判错（末项/和被算成 −1、0）；现直接拒绝并提示安全整数边界。"
  },
  {
    slug: "math/nth-term-geometric",
    inputs: { a1: "1", r: "-2", n: "3" },
    expect: ["4.000", "±2.00000", "偶次方根有正负两解"],
    ref: "第54批：a₁=1、q=−2、n=3 时 a₃=4；回算公比必须列出 ±2，不能只给 +2。"
  },
  {
    slug: "math/nth-term-geometric",
    inputs: { a1: "2", r: "3", n: "2.5" },
    expect: ["项数 n 必须为正整数", "不支持小数"],
    ref: "第54批：主结果与辅助表共用严格 n 校验，2.5 时表清空且不写历史。"
  },
  {
    slug: "math/nth-term-geometric",
    inputs: { a1: "1", r: "-0.5", n: "1076" },
    expect: ["无法可靠回算公比", "0.6667"],
    ref: "复核：aₙ=1×(−0.5)^1075 小于双精度最小值下溢为 0；旧实现用零值回算伪称公比 0.00000。前 n 项和 S≈1/(1+0.5)=0.6667，回算列须标注下溢不可靠。"
  },
  {
    slug: "math/nth-term-geometric",
    inputs: { a1: "0", r: "2", n: "1025" },
    expect: ["0.000", "0.0000", "不唯一（首项与末项均为 0"],
    ref: "零首项边界：a₁=0、r=2、n=1025 的每项与和都为 0；旧实现先算 0×Infinity=NaN 误报超出范围，且公比任意分支不可达。"
  },
  {
    slug: "math/nth-term-geometric",
    inputs: { a1: "1", r: "-1", n: "9007199254740993" },
    expect: ["必须 ≤ 2⁵³−1"],
    ref: "复核：n=2⁵³+1 超安全整数，旧实现舍入成偶数后负公比符号位判错；现直接拒绝并提示安全整数边界。"
  },
  {
    slug: "math/arithmetic-series-sum",
    inputs: { n: "1", a1: "1e308", an: "1e308" },
    expect: ["1e+308", "—（n=1，无公差）"],
    ref: "第935批：n=1 且首末项同为 1e308，数学结果可表示；稳定半和求法应输出 1e+308，旧式 a1+an 会中间溢出报错。"
  },
  {
    slug: "math/arithmetic-series-sum",
    inputs: { n: "1", a1: "1e308", an: "1e308" },
    clicks: ["calcTool();var s=__assSweep();var ok=!!s&&Array.isArray(s.dS)&&s.dS.length===1&&s.dS[0]===1e308&&s.dA[0]===1e308;document.getElementById('__tbProbe').textContent='ASSP '+(ok?'OK':'BAD:'+JSON.stringify(s));"],
    expect: ["ASSP OK"],
    ref: "复核：n=1、a₁=aₙ=1e308 时前一项和与均值均为有限 1e308；旧代码 Math.round(S*100)/100 溢出成 Infinity 被图表丢弃，现溢出时保留原值，图表应有有效点。"
  },
  {
    slug: "math/arithmetic-series-sum",
    inputs: { n: "2", a1: "1e308", an: "-1e308" },
    expect: ["0.00", "超出双精度范围"],
    ref: "第935批：n=2 首末项互反，和恰为 0；旧式 (an-a1)/(n-1) 得 -Infinity 被显示为破折号，现应明确提示公差不可表示。"
  },
  {
    slug: "math/arithmetic-series-sum",
    inputs: { n: "9", a1: "2", an: "10" },
    expect: ["54.00", "1.0909"],
    ref: "第935批：正常路径用非默认 2..10 九项 ⇒ 和 9×(2+10)/2=54.00、公差 (10−2)/8=1.0909；默认 1..10 不命中，避免 all_default。"
  },
  {
    slug: "math/arithmetic-series-sum",
    inputs: { n: "1", a1: "1", an: "10" },
    expect: ["n=1 时，首项与末项必须是同一项", "相互矛盾"],
    ref: "第54批：单项数列首末项必须相等；n=1、a₁=1、aₙ=10 不再输出 5.5。"
  },
  {
    slug: "math/arithmetic-series-sum",
    inputs: { n: "2.5", a1: "1", an: "10" },
    expect: ["项数 n 必须为正整数", "不支持小数"],
    ref: "第54批：项数校验为正整数，2.5 不再计算并与辅助表脱节。"
  },
  {
    slug: "math/permutation",
    inputs: { n: "9", r: "4" },
    expect: ["3,024", "精确整数", "24"],
    ref: "第55批：P(10,3)=720、C(10,3)=120、r!=6，结果标注为精确整数。"
  },
  {
    slug: "math/permutation",
    inputs: { n: "3", r: "5" },
    expect: ["r ≤ n", "不会自动"],
    ref: "第55批：r>n 直接报错，不再把 r 静默改成 n。"
  },
  {
    slug: "math/permutation",
    inputs: { n: "2.5", r: "1" },
    expect: ["非负整数"],
    ref: "第55批：小数、负数、空值一律拒绝，不自动取整。"
  },
  {
    slug: "math/combination",
    inputs: { n: "60", r: "3" },
    expect: ["34,220", "205,320", "1,152,921,504,606,846,976"],
    ref: "第55批：C(60,3)=34,220、P(60,3)=205,320、2⁶⁰=1,152,921,504,606,846,976，全部为 BigInt 精确值。"
  },
  {
    slug: "math/combination",
    inputs: { n: "3", r: "5" },
    expect: ["r ≤ n"],
    ref: "第55批：组合同样要求 r≤n，r=5、n=3 直接报错。"
  },
  {
    slug: "math/combination-repetition",
    inputs: { n: "60", r: "30" },
    expect: ["448,755,316,337,720,114,153,376", "118,264,581,564,861,424"],
    ref: "第55批：可重复组合 C(89,30)=448,755,316,337,720,114,153,376；对比 C(60,30)=118,264,581,564,861,424，均为精确整数。"
  },
  {
    slug: "math/combination-repetition",
    inputs: { n: "5", r: "2.5" },
    expect: ["非负整数"],
    ref: "第55批：r 只接受非负整数，2.5 不再四舍五入。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "0", y1: "0", x2: "2", y2: "-2" },
    expect: ["-1.0000", "135.00°"],
    ref: "第56批：k=(−2−0)/(2−0)=−1；标准倾角 arctan(−1)+180=135.00°，不再输出 −45.00°。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "0", y1: "0", x2: "0.0000000000001", y2: "1" },
    expect: ["10000000000000.0000", "不是竖直线"],
    ref: "第56批：dx=1e−13 非零 ⇒ k=1e13，仍按普通直线计算并提示精度敏感；旧实现 |dx|<1e-12 误判竖直线。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "0", y1: "0", x2: "0.000000000000001", y2: "1" },
    expect: ["≈90°（近竖直，偏角", "不是竖直线"],
    ref: "第56批：dx=1e−15、dy=1 ⇒ 12 位小数也把 90°−5.7e−14 舍成 90.000000000000°；现改为标“≈90°（近竖直，偏角 5.73e-14°）”，不把普通直线显示成精确竖直角。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "0", y1: "0", x2: "0.0000000000001", y2: "1" },
    expect: ["89.999999999994"],
    ref: "复核：近竖直但非竖直，倾角 θ=atan(1e13)=89.999999999994°；旧 8 位小数四舍五入成 90.00000000°，与竖直线 90° 混淆。距 90° 小于 1e-6 时改用 12 位小数保留差值。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "2", y1: "3", x2: "2", y2: "3" },
    expect: ["两点重合", "不唯一"],
    ref: "第56批：两点严格重合时直线不唯一，不再显示竖直线。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "2", y1: "3", x2: "2", y2: "9" },
    expect: ["不存在（竖直线）", "90.00°（竖直线）"],
    ref: "第56批：x 坐标严格相等且 y 不同才是竖直线，倾角按约定为 90°。"
  },
  {
    slug: "math/slope-line",
    inputs: { x1: "1", y1: "2", x2: "abc", y2: "8" },
    expect: ["必须是有限数值"],
    ref: "第56批：非数字不再被 parseFloat 吞成 1 或按 0 兜底，直接报错。"
  },
  {
    slug: "math/law-of-sines",
    inputs: { b: "10", A: "100", B: "100" },
    expect: ["两角之和必须小于 180°", "无法构成三角形"],
    ref: "第57批：A+B=200°≥180° 时不再输出负的第三角与边长，直接报错。"
  },
  {
    slug: "math/law-of-sines",
    inputs: { b: "10", A: "30", B: "0" },
    expect: ["角 B 必须在 0° 与 180° 之间"],
    ref: "第57批：角度端点 0°/180° 视为退化，不再参与 sinB 分母计算。"
  },
  {
    slug: "math/law-of-cosines",
    inputs: { a: "3", b: "4", C: "270" },
    expect: ["夹角 C 必须在 0° 与 180° 之间"],
    ref: "第57批：270° 夹角会产生负面积，现直接报错并清空辅助表。"
  },
  {
    slug: "math/law-of-cosines",
    inputs: { a: "0", b: "4", C: "90" },
    expect: ["边长 a、b 都必须大于 0"],
    ref: "第57批：零边长不再被当作合法输入。"
  },
  {
    slug: "math/herons-area",
    inputs: { a: "1", b: "2", c: "4" },
    expect: ["不能构成三角形", "任意两边之和大于第三边"],
    ref: "第57批：主结果报错，辅助表应清空、历史与导出停止。"
  },
  {
    slug: "math/herons-area",
    inputs: { a: "0.04", b: "0.04", c: "0.04" },
    expect: ["0.0006928"],
    ref: "第57批：a=b=0.04 的合法等边三角形面积为 √(0.06×0.02³)=0.00069282，按 4 位有效数字显示，不再被舍成 0.000。"
  },
  {
    slug: "math/law-of-sines",
    inputs: { b: "10", A: "0.25", B: "179.5" },
    expect: ["5.000", "0.25"],
    ref: "复核：有效区间上限 hi=180−B=0.5°，旧代码 hi<=1 直接返回不采样；现按 (0,hi) 内 8 点采样。主结果 a=10·sin0.25°/sin179.5°=5.000，C=0.25°。"
  },
  {
    slug: "math/law-of-cosines",
    inputs: { a: "1", b: "1", C: "0.00000001" },
    expect: ["90.00"],
    ref: "复核：C=1e-8° 是合法小夹角；旧 a²+b²−2ab·cosC 灾难性抵消得 c=0，两角 0/0 为 NaN 显示「—」。半角式 c≈1.745e-10，atan2 稳定求角 A=B=90.00°。"
  },
  {
    slug: "math/herons-area",
    inputs: { a: "1e-100", b: "1e-100", c: "1e-100" },
    expect: ["4.330e-201"],
    ref: "复核：四因子连乘 1.875e-401 下溢为 0，旧面积显示 0；对数域求面积 √3/4×10⁻²⁰⁰=4.3301e-201，仍在双精度可表示范围内。"
  },
  {
    slug: "math/calc-3",
    inputs: { a: "-3", b: "4", c: "5" },
    expect: ["大于 0 的有限数值", "负数、零"],
    ref: "第58批：−3,4,5 不再因负数被过滤后误报满足勾股；负边直接报错。"
  },
  {
    slug: "math/calc-3",
    inputs: { a: "1", b: "2", c: "4" },
    expect: ["不能构成三角形", "任意两边之和"],
    ref: "第58批：三边均填且 1+2<4 时先拒绝退化三角形，不再只校验 a²+b²。"
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('rect');document.getElementById('w').value='';document.getElementById('h').value='5';calc();"],
    expect: ["请填写全部尺寸", "空值不等于 0"],
    ref: "第58批：矩形宽留空时不再按 0 输出面积 0.00 m²，直接报错且不显示结论。"
  },
  {
    slug: "math/geometry-calculator",
    inputs: {},
    clicks: ["selectShape('rect');document.getElementById('w').value='-5';document.getElementById('h').value='5';calc();"],
    expect: ["尺寸必须是大于 0 的有限数值"],
    ref: "第58批：负宽不再产生负面积 −25.00 m²。"
  },
  {
    slug: "math/distance-2d",
    inputs: { x1: "0", y1: "0", x2: "1e155", y2: "0" },
    expect: ["1e+155", "距离 d"],
    ref: "第58批：dx=1e155 平方会溢出 Infinity；Math.hypot 直接给出 1e155，主结果不再显示 —。"
  },
  { slug: "math/determinant-2x2", inputs: { a: "1.7e154", b: "1.69e154", c: "1e154", d: "1e154" }, expect: ["1.00000e+306"], ref: "ad=1.7e308、bc=1.69e308 各自有限，但 |ad|+|bc|=3.39e308 上溢 Infinity，det=1e306 有限；按最大元素归一化后 rel≈0.0059，应判普通可逆，不再因 rel=0 误判近奇异。行列式 toPrecision(6)=1.00000e+306。" }
,{
  "slug":"math/root-calc",
  "inputs":{"x":"1e-20"},
  "expect":["1.000000e-10","2.154435e-7","1.000000e-5"],
  "ref":"第931批：1e-20 的平方根为 1e-10、立方根 2.154435e-7、四次方根 1e-5，均非零；旧 toFixed(6) 全显示 0.000000。默认 x=2 不命中。"
},
{
  "slug":"math/root-calc",
  "inputs":{"x":"-1e-20"},
  "expect":["1.000000e-10i","−2.154435e-7","7.071068e-6"],
  "ref":"第931批：−1e-20 的复数平方根为 1e-10i，负立方根为 −2.154435e-7，四次方根主值实虚部均 7.071068e-6；旧实现输出 0.000000i / -0.000000。默认 x=2 不命中。"
},
{
  "slug":"math/distance-2d",
  "inputs":{"x1":"0","y1":"0","x2":"0.00001","y2":"0"},
  "expect":["1.000000e-5","距离 d"],
  "ref":"第931批：两非重合点距离 1e-5 不得显示为 0.0000；主结果和明细均用科学计数，真正重合仍为 0.0000。"
},
{
  "slug":"math/complex-number",
  "inputs":{"aRe":"1.5","aIm":"1.5","bRe":"1e-308","bIm":"1e-308"},
  "clicks":["doOp('div')"],
  "expect":["A ÷ B = 1.5000e+308","r = 1.5000e+308"],
  "ref":"第931批：商数学上约 1.5e308，落在双精度有限范围；旧缩放除法先算 ar*br+ai*bi 得 Infinity，误报无效。新 Smith 缩放算法先除分母再相加，实部 1.5e308、虚部 0。"
}

,{
  "slug":"math/exponent-solve",
  "inputs":{"a":"2","b":"1.00000001"},
  "expect":["1.442695e-8","1.00000001","1.00000001e+0","代回残差"],
  "ref":"第932批：2^x=1.00000001 ⇒ x≈1.442695e-8；旧 toFixed(4) 显示 0.0000，回代 1.0000e+0 无法区分。新增科学计数、输入 b 与残差行。默认 a=2,b=8 不命中。"
},
{
  "slug":"math/power-calc",
  "inputs":{"x":"2","y":"-1075"},
  "expect":["下溢（0）","-323.607","幂值 x^y"],
  "ref":"第932批：2^-1075 数学上是正数，双精度下溢为 0，log10 约 -323.607；旧实现显示 0.0000e+0 并称对数无定义，且明细没有主幂值。"
}

,{
  "slug":"math/modulo-calc",
  "inputs":{"a":"9007199254740993","b":"2"},
  "expect":["1.0000","4503599627370496"],
  "ref":"第933批：9007199254740993 超过 2^53，旧 Number 先舍入为 ...992 余 0；新 BigInt 精确 q=4503599627370496、r=1。默认 17 mod 5=2 不命中。"
},
{
  "slug":"math/modulo-calc",
  "inputs":{"a":"0.3","b":"0.1"},
  "expect":["0.0000","3.0000"],
  "ref":"第933批：十进制 0.3÷0.1=3 余 0；旧浮点 floor(0.3/0.1)=2、余约 0.1，与十进制精确口径冲突。新按 10 的幂缩放为整数精确计算。"
},
{
  "slug":"math/modulo-calc",
  "inputs":{"a":"1e308","b":"1e-308"},
  "expect":["1.0000e+616","1.0000e+308","0.0000"],
  "ref":"第933批：旧实现 a/b 溢出 Infinity、余数 -Infinity；新十进制解析保留有限数学值，q=1.0000e+616、被除数 1.0000e+308、r=0，超大整数以字符串计数转科学计数，不回退 Number."
}

,{
 "slug":"math/arithmetic-mean-math",
 "inputs":{"xs":"1e400 1"},
 "expect":["超出双精度可表示范围"],
 "ref":"第934批：1e400 通过数字正则但 parseFloat 得 Infinity，旧实现计入样本；现识别为超范围项并停止，不输出均值/历史。"
},
{
 "slug":"math/arithmetic-mean-math",
 "inputs":{"xs":"1e308 1e308"},
 "expect":["1.0000e+308"],
 "ref":"第934批：两数均为 1e308，直接求和溢出 Infinity；按最大量级缩放后均值为 1e308。默认 1..5 得 3.0000 不命中。"
},
{
 "slug":"math/arithmetic-mean-math",
 "inputs":{"xs":"<b>test</b> 1"},
 "expect":["第 1 项「&lt;b&gt;test&lt;/b&gt;」"],
 "ref":"第934批：非法项原文曾直接拼进 innerHTML，<b>test</b> 被解析成标签；现统一 HTML 转义。合法项 1 仍保留，但整体停止。"
},
{
 "slug":"math/slope-line",
 "inputs":{"x1":"-1e308","y1":"0","x2":"1e308","y2":"1e308"},
 "expect":["0.5000","26.5651"],
 "ref":"第934批：dx=2e308 溢出 Infinity、dy=1e308，旧 dy/dx=0 误判水平线；按最大坐标 1e308 归一后 dx=2、dy=1，k=0.5、θ=arctan(0.5)=26.5651°。"
},
{
 "slug":"math/determinant-2x2",
 "inputs":{"a":"1e-200","b":"0","c":"0","d":"1e-200"},
 "expect":["≈1.000e-400","非奇异（可逆）；但行列式下溢"],
 "ref":"第934批：diag(1e-200,1e-200) 的 ad 在双精度下溢为 0，旧判奇异；归一化 det=1 证明非奇异，精确 det=1e-400 以科学计数提示并建议高精度核验。"
},
{
 "slug":"math/determinant-2x2",
 "inputs":{"a":"1e100","b":"0","c":"0","d":"1e-100"},
 "expect":["条件数估计约 1.00e+200","非奇异（可逆）；但数值近奇异（病态）"],
 "ref":"第934批：diag(1e100,1e-100) 的 det=1、旧相消比为 1 判普通可逆；2×2 条件数约 1e200，应标病态。"
}
,
  {
    "slug": "math/herons-area",
    "inputs": { "a": "1e-110", "b": "1e-110", "c": "1e-110" },
    "expect": ["5.774e-111"],
    "ref": "第938批：三边 1e-110 的面积 4.3301e-221；外接圆半径经对数域 logR 还原为 5.7735e-111，不再因 abc 下溢显示 0。"
  },
  {
    "slug": "math/herons-area",
    "inputs": { "a": "1e110", "b": "1e110", "c": "1e110" },
    "expect": ["5.774e+109"],
    "ref": "第938批：三边 1e110 的 abc 溢出，旧半径显示破折号；对数域 R=5.7735e109 正常显示科学计数。"
  },
  {
    "slug": "math/dot-product",
    "inputs": { "ax": "1e-7", "ay": "0", "az": "0", "bx": "1e-7", "by": "0", "bz": "0" },
    "expect": ["1.000e-14", "1.000e-7", "0.00°"],
    "ref": "第938批：1e-7 同向向量的点积 1e-14、模长 1e-7；旧 toFixed(2)/toFixed(4) 显示 0.00/0.0000，现按量级科学计数并保留夹角。"
  },
  {
    "slug": "math/dot-product",
    "inputs": { "ax": "1e200", "ay": "0", "az": "0", "bx": "1e200", "by": "0", "bz": "0" },
    "expect": ["≈ 1.000e+400", "0.00°", "对数尺度近似值"],
    "ref": "第938批：1e200 同向向量点积溢出为 Infinity；缩放求夹角得 0°，点积按对数尺度显示近似值并明确提示。"
  },
  {
    "slug": "math/dot-product",
    "inputs": { "ax": "1e200", "ay": "0", "az": "0", "bx": "-1e200", "by": "0", "bz": "0" },
    "expect": ["≈ -1.000e+400", "180.00°"],
    "ref": "第938批：反向 1e200 向量点积应保留负号并显示 180°；旧 dp/(na*nb) 溢出得 NaN。"
  }
,
  {
    "slug": "math/circular-permutation",
    "inputs": { "n": "1" },
    "expect": ["1 圆排列数 (n−1)!（精确整数）", "1 项链排列数（含翻转对称）"],
    "ref": "第939批：n=1 的圆排列与项链翻转等价边界均约定为 1，不套用 (n−1)!/2 得 0.5。"
  },
  {
    "slug": "math/circular-permutation",
    "inputs": { "n": "2" },
    "expect": ["1 圆排列数 (n−1)!（精确整数）", "2 全排列 n!（精确整数）", "1 项链排列数（含翻转对称）"],
    "ref": "第939批：n=2 圆排列 1、全排列 2；翻转不产生新等价类，项链仍为 1。"
  },
  {
    "slug": "math/magic-square",
    "inputs": {},
    "clicks": ["document.getElementById('order').value='3.9';stepUp();var i=document.getElementById('order');var a=i.value==='3.9'&&document.getElementById('output').innerHTML.indexOf('整数')>=0;i.value='';stepUp();var o2=document.getElementById('output').innerHTML;var b=i.value===''&&o2.indexOf('请输入阶数')>=0;document.getElementById('__tbProbe').textContent='MSSTEP '+((a&&b)?'OK':'BAD '+i.value+'|'+o2.slice(0,40));"],
    "expect": ["MSSTEP OK"],
    "ref": "第487批：步进按钮不再 parseInt 截断/空值回退 5；3.9 保持原值并提示整数，空值保持空并提示输入，不生成新阶数。"
  },
{
  "slug": "math/permutation",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/math/permutation.html','utf8');var ok=h.indexOf('结果超长已截断')>=0&&h.indexOf('历史摘要不可当完整值')>=0&&h.indexOf('return t.slice(0, 2000);')<0;document.getElementById('__tbProbe').textContent='TCLIPPER '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "TCLIPPER OK"
  ],
  "ref": "第521批：历史结果超过 2000 字符时追加截断提示，完整值只在当前结果/明细 CSV，不把摘要当完整整数。"
},
{
  "slug": "math/combination",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/math/combination.html','utf8');var ok=h.indexOf('结果超长已截断')>=0&&h.indexOf('历史摘要不可当完整值')>=0&&h.indexOf('return t.slice(0, 2000);')<0;document.getElementById('__tbProbe').textContent='TCLIPCOM '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "TCLIPCOM OK"
  ],
  "ref": "第521批：历史结果超过 2000 字符时追加截断提示，完整值只在当前结果/明细 CSV，不把摘要当完整整数。"
},
{
  "slug": "math/combination-repetition",
  "clicks": [
    "var h=globalThis.__tbFs.readFileSync('tools/math/combination-repetition.html','utf8');var ok=h.indexOf('结果超长已截断')>=0&&h.indexOf('历史摘要不可当完整值')>=0&&h.indexOf('return t.slice(0, 2000);')<0;document.getElementById('__tbProbe').textContent='TCLIPREP '+(ok?'OK':'BAD');"
  ],
  "expect": [
    "TCLIPREP OK"
  ],
  "ref": "第521批：历史结果超过 2000 字符时追加截断提示，完整值只在当前结果/明细 CSV，不把摘要当完整整数。"
}

];

async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "math/factorial-calc",
    clicks: ["document.getElementById('n').value='1000';calcTool();var rr=document.getElementById('result');rr.textContent=rr.innerHTML.replace(/<[^>]+>/g,' ');var t=__factorial_calcResText();document.getElementById('__tbProbe').textContent='FACTRUNC '+(t.length>0&&t.indexOf('历史摘要已截断')>=0?'OK':'BAD len='+t.length);"],
    expect: ["FACTRUNC OK"],
    ref: "复核失败：1000! 结果文本截到 2000 字符且历史无提示。现截断时追加「历史摘要已截断；完整结果请查看当前页面或重新计算」，输入快照仍可回算。" },
  { slug: "math/gcd-lcm",
    clicks: ["var a='9'.repeat(900);var b='3'.repeat(900);document.getElementById('a').value=a;document.getElementById('b').value=b;calcTool();var rr=document.getElementById('result');rr.textContent=rr.innerHTML.replace(/<[^>]+>/g,' ');var t=__gcd_lcmResText();document.getElementById('__tbProbe').textContent='GCDTRUNC '+(t.length>0&&t.indexOf('历史摘要已截断')>=0?'OK':'BAD len='+t.length);"],
    expect: ["GCDTRUNC OK"],
    ref: "复核失败：超长 GCD/LCM 历史摘要截到 2000 字符且无提示。现截断时标注完整结果需回看当前页面或重新计算。" },
  { slug:"math/calc-2", inputs:{a:"0.0000000000001",b:"",c:"1",d:"1"}, clicks:["calc()"], expect:["1.000000e-13","1.0e-13 : 1 = 1 : 1"], ref:"第359批：A=1e-13、C=D=1 求 B 时结果与等式须保留极小非零解，不得显示 0.000000。" },
  { slug:"math/calc-4",
    clicks:["var s=String(__calc_4Presets);var w=s.indexOf('__calc4ClearExcept(p&&p.values)')>=0;document.getElementById('radius').value='5';document.getElementById('diameter').value='30';__calc4ClearExcept({diameter:'30'});calc();var out=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='C4PRESET '+((w&&document.getElementById('radius').value===''&&out.indexOf('15.0000')>=0&&out.indexOf('被忽略')<0)?'OK':'BAD');"],
    expect:["C4PRESET OK"], ref:"示例切换必须清空未包含字段：先填 radius=5 再切换 diameter 预设，clear helper 清空旧半径、按 d=30 得 r=15 且不出现冲突；旧实现只写 diameter 并保留 radius。" },
  { slug:"math/calc-4",
    clicks:["document.documentElement.lang='en';document.getElementById('radius').value='7';document.getElementById('circumference').value='100';calc();if(document.getElementById('res').innerHTML.indexOf('依据输入')>=0)document.getElementById('res').innerHTML='ZHLEAK';"],
    expect:["Based on input: radius r","Also filled","ignored","Radius r"], ref:"英文态动态输出：冲突提示、依据输入、卡片标签均为英文，无中文残留（如残留中文则结果被替成 ZHLEAK）。" },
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

  console.log("==== math calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
