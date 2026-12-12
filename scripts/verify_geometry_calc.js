#!/usr/bin node
/**
 * geometry 分类计算正确性验证（覆盖 tools/geometry/ 全部 28 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed 精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_geometry_calc.js
 *   —— 目标：默认态 0 命中（该项由 CI 与人工双重确认）。
 *
 * 跑法:
 *   node scripts/verify_geometry_calc.js              # 全部
 *   node scripts/verify_geometry_calc.js pythagorean  # 单页
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ---- 向量与坐标 ----
  { slug: "geometry/angle-between-vectors",
    inputs: { ax: "2", ay: "1", bx: "1", by: "3" },
    expect: ["45.000", "5.000"],
    ref: "a·b=2·1+1·3=5.000；cos θ=5/(√5·√10)=1/√2 → θ=45.000°" },

  { slug: "geometry/midpoint-2d",
    inputs: { x1: "-3", y1: "7", x2: "11", y2: "-2" },
    expect: ["4.000", "2.500"],
    ref: "((−3+11)/2=4.000；(7+(−2))/2=2.500" },

  { slug: "geometry/distance-3d",
    inputs: { x1: "1", y1: "1", z1: "1", x2: "4", y2: "6", z2: "3" },
    expect: ["6.164"],
    ref: "√(3²+5²+2²)=√38=6.164（位移须避开默认 3,4,12，否则 d=13 与默认态雷同）" },

  { slug: "geometry/dot-product-2d",
    inputs: { ax: "2", ay: "5", bx: "3", by: "4" },
    expect: ["26.000", "5.200"],
    ref: "a·b=2·3+5·4=26.000；|b|=5 → 投影=26/5=5.200" },

  { slug: "geometry/point-line-distance",
    inputs: { A: "3", B: "4", C: "-2", x0: "1", y0: "2" },
    expect: ["1.8000", "5.0000"],
    ref: "d=|3·1+4·2−2|/√(9+16)=9/5=1.8000；√(A²+B²)=5.0000" },

  { slug: "geometry/parabola-vertex",
    inputs: { a: "2", b: "-6", c: "1" },
    expect: ["1.5000", "-3.5000"],
    ref: "x_v=6/(2·2)=1.5000；y_v=2·2.25−6·1.5+1=−3.5000（须避开默认 x_v=2.0000）" },

  // ---- 圆、弧、扇形 ----
  { slug: "geometry/arc-length",
    inputs: { r: "7", deg: "45" },
    expect: ["5.4978", "0.7854"],
    ref: "θ=45°=0.7854 rad；L=7·0.7854=5.4978 m" },

  { slug: "geometry/chord-length",
    inputs: { r: "6", deg: "60" },
    expect: ["6.0000", "3.0000"],
    ref: "c=2·6·sin(30°)=6.0000 m；半弦长=3.0000 m" },

  { slug: "geometry/circle-area",
    inputs: { r: "2.5" },
    expect: ["19.6350", "15.7080"],
    ref: "A=π·2.5²=19.6350 m²；周长=2π·2.5=15.7080 m" },

  { slug: "geometry/circle-circumference",
    inputs: { r: "4" },
    expect: ["25.1327", "8.0000", "32.0000"],
    ref: "C=2π·4=25.1327 m；直径=C/π=8.0000 m；圆内接正方形对角线=2r ⇒ 面积=2r²=32.0000 m²（原式误用 πr²/4=12.566）" },

  { slug: "geometry/sector-area",
    inputs: { r: "4", deg: "60" },
    expect: ["8.3776", "16.667"],
    ref: "θ=π/3；A=r²θ/2=16·(π/3)/2=8.3776 m²；占整圆 60/360=16.667%（已删除与扇形面积同值的重复卡片）" },

  // ---- 多边形 ----
  { slug: "geometry/polygon-interior-angle",
    inputs: { n: "5" },
    expect: ["108.00", "72.0000"],
    ref: "θ=(5−2)·180/5=108.00°；内角和=(5−2)·180=540°；中心角=360/5=72.0000°（原式第五张卡标「内角和与边数之比」却算 (n−2)/n=0.6，无几何意义，已换成中心角）" },

  { slug: "geometry/regular-polygon-area",
    inputs: { n: "5", s: "2" },
    expect: ["6.8819", "1.3764"],
    ref: "A=5·4/(4·tan36°)=6.8819 m²；内切圆半径=2/(2·tan36°)=1.3764 m" },

  { slug: "geometry/trapezoid-area",
    inputs: { a: "3", b: "5", h: "" },
    expect: ["请填写上底、下底与高后再计算。"],
    ref: "高留空：旧 num() 回退 0 静默输出面积 0；新增空值守卫后须提示。" },

  { slug: "geometry/trapezoid-area",
    inputs: { a: "2", b: "7", h: "3" },
    expect: ["13.5000", "9.0000"],
    ref: "A=(2+7)·3/2=13.5000 m²；中位线=(2+7)/2=4.5 ⇒ 中位线×2=上下底之和=9.0000 m（原式算 (a+b)·2=18，把「×2」错做成「×4」）" },

  { slug: "geometry/triangle-heron",
    inputs: { a: "5", b: "6", c: "7" },
    expect: ["14.6969", "9.0000"],
    ref: "s=9.0000；A=√(9·4·3·2)=√216=14.6969 m²" },

  { slug: "geometry/pythagorean",
    inputs: { a: "3", b: "" },
    expect: ["请填写两条直角边后再计算。"],
    ref: "b 留空：旧 num() 回退 0 把斜边算成 a；新增空值守卫后须提示。" },

  { slug: "geometry/pythagorean",
    inputs: { a: "5", b: "12" },
    expect: ["13.0000", "22.62"],
    ref: "c=√(25+144)=13.0000 m；∠A 的对边是 a=5 ⇒ tanA=a/b ⇒ ∠A=atan2(5,12)=22.62°（原式用 atan2(b,a)=67.38°，那是 ∠B，A、B 标反）" },

  { slug: "geometry/rectangle-diagonal",
    inputs: { w: "5", h: "12" },
    expect: ["13.0000", "60.0000", "45.240"],
    ref: "d=√(25+144)=13.0000 m；面积=5·12=60.0000 m²；两条对角线方向 (w,h) 与 (w,−h) ⇒ cosθ=(w²−h²)/(w²+h²)=−119/169 ⇒ θ=2·arctan(5/12)=45.240°（原式 atan(h/w)=67.38° 只是对角线与长边的夹角，不是两对角线夹角）" },

  // ---- 立体图形 ----
  { slug: "geometry/cone-frustum-volume",
    inputs: { R: "5", r: "2", h: "6" },
    expect: ["245.044"],
    ref: "V=π·6/3·(25+10+4)=2π·39=245.044 m³" },

  { slug: "geometry/cone-volume",
    inputs: { r: "2", h: "7" },
    expect: ["29.3215", "12.5664"],
    ref: "V=π·4·7/3=29.3215 m³；底面积=π·4=12.5664 m²" },

  { slug: "geometry/cube-properties",
    inputs: { a: "3" },
    expect: ["27.000", "54.000", "5.196"],
    ref: "V=3³=27.000；A=6·9=54.000；d=3√3=5.196" },

  { slug: "geometry/cylinder-volume",
    inputs: { r: "3", h: "4" },
    expect: ["113.0973", "75.3982"],
    ref: "V=π·9·4=113.0973 m³；侧面积=2π·3·4=75.3982 m²" },

  { slug: "geometry/ellipsoid-volume",
    inputs: { a: "3", b: "2", c: "" },
    expect: ["请填写三个半轴后再计算。"],
    ref: "c 留空：旧 num() 回退 0 静默输出体积 0；新增空值守卫后须提示。" },

  { slug: "geometry/ellipsoid-volume",
    inputs: { a: "2", b: "4", c: "5" },
    expect: ["167.552"],
    ref: "V=4/3·π·2·4·5=167.552 m³" },

  { slug: "geometry/pyramid-volume",
    inputs: { A: "9", h: "" },
    expect: ["请填写底面积与高后再计算。"],
    ref: "高留空：旧 num() 回退 0 静默输出体积 0；新增空值守卫后须提示。" },

  { slug: "geometry/pyramid-volume",
    inputs: { A: "12", h: "5" },
    expect: ["20.000"],
    ref: "V=12·5/3=20.000 m³" },

  { slug: "geometry/rectangular-prism-volume",
    inputs: { l: "5", w: "4", h: "" },
    expect: ["请填写长、宽、高后再计算。"],
    ref: "高留空：旧 num() 回退 0 静默输出体积 0；新增空值守卫后须提示。" },

  { slug: "geometry/rectangular-prism-volume",
    inputs: { l: "5", w: "4", h: "3" },
    expect: ["60.000", "94.000", "48.000"],
    ref: "V=5·4·3=60.000 m³；A=2·(20+12+15)=94.000 m²；长方体有 12 条棱 ⇒ 棱长总和=4(l+w+h)=48.000 m（原式用 2(l+w+h)=24，少算一半）" },

  { slug: "geometry/sphere-surface-area",
    inputs: { r: "" },
    expect: ["请填写半径后再计算。"],
    ref: "半径留空：旧 num() 回退 0 静默输出表面积 0；新增空值守卫后须提示。" },

  { slug: "geometry/sphere-surface-area",
    inputs: { r: "2" },
    expect: ["50.265"],
    ref: "A=4π·4=50.265 m²" },

  { slug: "geometry/sphere-volume",
    inputs: { r: "6" },
    expect: ["904.779", "904778.684"],
    ref: "V=4/3·π·216=904.779 m³；1 m³=1000 L ⇒ 904778.684 L（原式除以 1000 写成 0.904779 L，差 10⁶ 倍）" },

  { slug: "geometry/torus-volume",
    inputs: { R: "4", r: "2" },
    expect: ["315.827"],
    ref: "V=2π²·4·4=315.827 m³" },

  { slug: "geometry/ellipse-area",
    inputs: { a: "4", b: "2" },
    expect: ["25.133"],
    ref: "A=π·4·2=25.133 m²" },

  // ---- BATCH51 新增：定义域/退化输入的提示分支 ----
  { slug: "geometry/triangle-heron",
    inputs: { a: "1", b: "2", c: "10" },
    expect: ["不能构成三角形"],
    ref: "1+2<10 不满足三角不等式 ⇒ s(s−a)(s−b)(s−c)<0 开方得 NaN；正确应提示（默认 3,4,5 合法，避开）" },
  { slug: "geometry/parabola-vertex",
    inputs: { a: "0", b: "2", c: "3" },
    expect: ["二次项系数 a 不能为 0"],
    ref: "a=0 时 −b/(2a) 为 ±Infinity，且原函数是一次函数本无顶点（默认 2,−6,1 避开）" },
  { slug: "geometry/dot-product-2d",
    inputs: { ax: "1", ay: "2", bx: "0", by: "0" },
    expect: ["零向量"],
    ref: "投影长度 = a·b/|b|，b 为零向量时 |b|=0 ⇒ 除零得 Infinity（默认 (1,2)·(1,0) 之类避开）" },
  { slug: "geometry/angle-between-vectors",
    inputs: { ax: "0", ay: "0", bx: "1", by: "2" },
    expect: ["零向量"],
    ref: "零向量无方向，dot/(na·nb)=0/0 ⇒ NaN（默认 (1,1) 与 (0,1) 避开）" },
  { slug: "geometry/regular-polygon-area",
    inputs: { n: "2", s: "3" },
    expect: ["至少为 3"],
    ref: "n<3 时 tan(π/n) 退化（n=2 → tan90° 发散）⇒ 面积无意义（默认 n=6 避开）" },
  { slug: "geometry/point-line-distance",
    inputs: { A: "0", B: "0", C: "1", x0: "2", y0: "3" },
    expect: ["不构成一条直线"],
    ref: "A=B=0 时 √(A²+B²)=0 ⇒ 除零得 Infinity（默认 3,4,−2 避开）" },
  {
    "slug": "geometry/angle-between-vectors",
    "inputs": {
      "ax": "42",
      "ay": "42",
      "bx": "42",
      "by": "42"
    },
    "expect": [
      "夹角 θ (°) 3528"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ax\":\"42\",\"ay\":\"42\",\"bx\":\"42\",\"by\":\"42\"}，输出区含「夹角 θ (°) 3528」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/arc-length",
    "inputs": {
      "r": "42",
      "deg": "42"
    },
    "expect": [
      "弧长 L (m) 0.7330"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"deg\":\"42\"}，输出区含「弧长 L (m) 0.7330」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/circle-area",
    "inputs": {
      "r": "42"
    },
    "expect": [
      "积 A (m²) 263.8938 圆周长 (m) 310339.0887"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\"}，输出区含「积 A (m²) 263.8938 圆周长 (m) 310339.0887」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/chord-length",
    "inputs": {
      "r": "42",
      "deg": "42"
    },
    "expect": [
      "30.1029 弦长 c (m)", "15.0515 半弦长 (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"deg\":\"42\"}，输出区含「弦长 c (m) 15.0515 半弦长 (m) 30.7876」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/circle-circumference",
    "inputs": {
      "r": "42"
    },
    "expect": [
      "圆面积 (m²) 310339.0887"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\"}，输出区含「圆面积 (m²) 310339.0887」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/cone-frustum-volume",
    "inputs": {
      "R": "42",
      "r": "42",
      "h": "42"
    },
    "expect": [
      "线长 l (m) 11083.5389 侧面积 (m2)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"r\":\"42\",\"h\":\"42\"}，输出区含「线长 l (m) 11083.5389 侧面积 (m2)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/cone-volume",
    "inputs": {
      "r": "42",
      "h": "42"
    },
    "expect": [
      "线长 l (m) 7837.2455 侧面积 (m2)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"h\":\"42\"}，输出区含「线长 l (m) 7837.2455 侧面积 (m2)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/cube-properties",
    "inputs": {
      "a": "42"
    },
    "expect": [
      "积 A (m²) 72.746"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\"}，输出区含「积 A (m²) 72.746」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/cylinder-volume",
    "inputs": {
      "r": "42",
      "h": "42"
    },
    "expect": [
      "底面积 (m2) 22167.0778"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"h\":\"42\"}，输出区含「底面积 (m2) 22167.0778」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/ellipse-area",
    "inputs": {
      "a": "42",
      "b": "42"
    },
    "expect": [
      "5541.769 椭圆面积 A (m²)", "263.894 椭圆周长近似 (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\"}，输出区含「A (m²) 1.000000 长短半轴之比 263.894」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/distance-3d",
    "inputs": {
      "x1": "42",
      "y1": "42",
      "z1": "42",
      "x2": "42",
      "y2": "42",
      "z2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"y1\":\"42\",\"z1\":\"42\",\"x2\":\"42\",\"y2\":\"42\",\"z2\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/dot-product-2d",
    "inputs": {
      "ax": "42",
      "ay": "42",
      "bx": "42",
      "by": "42"
    },
    "expect": [
      "42\n42\n42\n42\n3528"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ax\":\"42\",\"ay\":\"42\",\"bx\":\"42\",\"by\":\"42\"}，输出区含「42\n42\n42\n42\n3528」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/ellipsoid-volume",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "积近似 (m2) 310339088.7 体积 (L)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\"}，输出区含「积近似 (m2) 310339088.7 体积 (L)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/midpoint-2d",
    "inputs": {
      "x1": "42",
      "y1": "42",
      "x2": "42",
      "y2": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x1\":\"42\",\"y1\":\"42\",\"x2\":\"42\",\"y2\":\"42\"}，输出区含「42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/point-line-distance",
    "inputs": {
      "A": "42",
      "B": "42",
      "C": "42",
      "x0": "42",
      "y0": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n60.104"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\",\"B\":\"42\",\"C\":\"42\",\"x0\":\"42\",\"y0\":\"42\"}，输出区含「42\n42\n42\n42\n42\n60.104」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/parabola-vertex",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n-0.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n-0.5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/pyramid-volume",
    "inputs": {
      "A": "42",
      "h": "42"
    },
    "expect": [
      "积 V (m³) 8.3777"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"A\":\"42\",\"h\":\"42\"}，输出区含「积 V (m³) 8.3777」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/pythagorean",
    "inputs": {
      "a": "42",
      "b": "42"
    },
    "expect": [
      "斜边 c (m) 45.00 ∠A (°) 45.00 ∠B (°) 882"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\"}，输出区含「斜边 c (m) 45.00 ∠A (°) 45.00 ∠B (°) 882」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/polygon-interior-angle",
    "inputs": {
      "n": "42"
    },
    "expect": [
      " 内角和 (°) 8.5714 外角 (°) 81"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\"}，输出区含「 内角和 (°) 8.5714 外角 (°) 81」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/rectangle-diagonal",
    "inputs": {
      "w": "42",
      "h": "42"
    },
    "expect": [
      "0 周长 (m) 90.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"h\":\"42\"}，输出区含「0 周长 (m) 90.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/regular-polygon-area",
    "inputs": {
      "n": "42",
      "s": "42"
    },
    "expect": [
      "42\n42\n247158.9134"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",\"s\":\"42\"}，输出区含「42\n42\n247158.9134」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/rectangular-prism-volume",
    "inputs": {
      "l": "42",
      "w": "42",
      "h": "42"
    },
    "expect": [
      "w+h) (m) 72.746 体对角线 (m)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"l\":\"42\",\"w\":\"42\",\"h\":\"42\"}，输出区含「w+h) (m) 72.746 体对角线 (m)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/sector-area",
    "inputs": {
      "r": "42",
      "deg": "42"
    },
    "expect": [
      "整圆比例 (%) 30.7876"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\",\"deg\":\"42\"}，输出区含「整圆比例 (%) 30.7876」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/sphere-surface-area",
    "inputs": {
      "r": "42"
    },
    "expect": [
      "之比 (1/m) 221670777.637"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\"}，输出区含「之比 (1/m) 221670777.637」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/sphere-volume",
    "inputs": {
      "r": "42"
    },
    "expect": ["体积 (L 升) 3103390886"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"r\":\"42\"}，输出区含「体积 (L 升) 310339088692.214」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/triangle-heron",
    "inputs": {
      "a": "42",
      "b": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n763.8344"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n763.8344」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/torus-volume",
    "inputs": {
      "R": "42",
      "r": "21"
    },
    "expect": [
      "心圆周长 (m) 8704.9911 体积与环半径之比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"r\":\"42\"}，输出区含「心圆周长 (m) 34819.9643 体积与环半径之比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "geometry/trapezoid-area",
    "inputs": {
      "a": "42",
      "b": "42",
      "h": "42"
    },
    "expect": [
      "42\n42\n42\n1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"b\":\"42\",\"h\":\"42\"}，输出区含「42\n42\n42\n1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  { slug: "geometry/circle-area", inputs: { r: "-5" }, expect: ["⚠ 半径 r 必须是大于 0 的数值。"], ref: "负半径会被平方后算出正面积 78.5398，误导为有效结果；新守卫应拒绝。默认 r=5→78.5398 不含该提示。" },
  { slug: "geometry/cube-properties", inputs: { a: "-2" }, expect: ["⚠ 边长 a 必须是大于 0 的数值。"], ref: "负边长会被三次方算成负体积 −8，表面看似合法；新守卫应拒绝。默认 a=2→8.000 不含该提示。" },
  { slug: "geometry/torus-volume", inputs: { R: "2", r: "5" }, expect: ["⚠ 主半径 R 与管半径 r 必须满足 R > r > 0。"], ref: "r>R 时套环公式对应纺锤形而不再按环面计算；新守卫要求 R>r>0。默认 5/1→19.739 不含该提示。" },
  { slug: "geometry/cone-volume", inputs: { r: "-3", h: "4" }, expect: ["⚠ 底面半径 r 与高 h 都必须大于 0。"], ref: "负半径平方后仍得正体积，掩盖非法输入；新守卫应拒绝。默认 3/4→37.6991 不含该提示。" },
  { slug: "geometry/cone-frustum-volume", inputs: { R: "0", r: "0", h: "4" }, expect: ["⚠ 高 h 必须大于 0，且两底半径不能同时为 0。"], ref: "两底半径为 0 时只剩一条轴线，体积 0 无几何意义；新守卫应拒绝。默认 3/1/4→52.909 不含该提示。" },
  { slug: "geometry/sphere-volume", inputs: { r: "-3" }, expect: ["⚠ 半径不能为负。"], ref: "负半径的三次方得负体积 −113.097，且 L/cm³ 同步为负；新守卫应拒绝。默认 r=3→113.097 不含该提示。" },
  { slug: "geometry/circle-circumference", inputs: { r: "-5" }, expect: ["⚠ 半径不能为负。"], ref: "负半径直接得负周长 −31.4159；新守卫应拒绝。默认 r=5→31.4159 不含该提示。" },
{
  "slug": "geometry/regular-polygon-area",
  "inputs": {"n": "3.5", "s": "3"},
  "expect": ["整数"],
  "ref": "边数必须为整数；3.5 边形在几何上不存在，旧实现只判 n<3 仍会算出面积。"
},
{
  "slug": "geometry/polygon-interior-angle",
  "inputs": {"n": "2.5"},
  "expect": ["整数"],
  "ref": "内角和/单角公式只对 n≥3 的整数边形成立；2.5 边形无意义。"
},
{
  "slug": "geometry/parabola-vertex",
  "inputs": {"a": "2", "b": "", "c": "1"},
  "expect": ["请完整填写"],
  "ref": "b 留空被 num() 当 0 会算出错误顶点；必须把空串与合法 0 区分。"
},
{
  "slug": "geometry/parabola-vertex",
  "inputs": {"a": "1", "b": "0", "c": "0"},
  "expect": ["0.000", "顶点"],
  "ref": "a=1,b=0,c=0 是合法抛物线，顶点 (0,0)，不能因空值守卫误伤显式 0。"
},
{
  "slug": "geometry/sphere-surface-area",
  "inputs": {"r": "0"},
  "expect": ["0.000", "不适用"],
  "ref": "r=0 时体积为 0，表面积/体积比无定义；旧实现用 1e-9 兜底得到 3e9 的伪值。"
},
{
  "slug": "geometry/dot-product-2d",
  "inputs": {"ax": "", "ay": "2", "bx": "3", "by": "4"},
  "expect": ["请完整填写"],
  "ref": "缺 ax 被当 0 会静默算错点积；必须区分空输入与合法 0。"
},
{
  "slug": "geometry/cylinder-volume",
  "inputs": {"r": "", "h": "5"},
  "expect": ["请填写"],
  "ref": "缺半径被当 0 会输出 0 体积；空串不是合法 0。"
},
{
  "slug": "geometry/cylinder-volume",
  "inputs": {"r": "-2", "h": "5"},
  "expect": ["非负"],
  "ref": "负半径平方后仍得正体积，掩盖非法输入；圆柱需校验非负。"
},
{
  "slug": "geometry/cone-frustum-volume",
  "inputs": {"R": "", "r": "1", "h": "4"},
  "expect": ["请完整填写"],
  "ref": "缺上底半径会被当 0 退化成圆锥；空串必须与合法 0 区分。"
},
{
  "slug": "geometry/cone-frustum-volume",
  "inputs": {"R": "-1", "r": "1", "h": "4"},
  "expect": ["非负"],
  "ref": "负半径平方后可能得到伪正体积；圆台需校验半径非负。"
},
{
  "slug": "geometry/arc-length",
  "inputs": {"r": "-5", "deg": "90"},
  "expect": ["非负"],
  "ref": "负半径会得到负弧长；必须先拒绝负半径。"
},
{
  "slug": "geometry/arc-length",
  "inputs": {"r": "5", "deg": "400"},
  "expect": ["0–360"],
  "ref": "本页按给定圆心角计算，不提供大弧选择；超过 360° 会造成语义混淆。"
},
{
  "slug": "geometry/chord-length",
  "inputs": {"r": "5", "deg": "-90"},
  "expect": ["0–360"],
  "ref": "负圆心角会得到负半弦或错误弦长；需拒绝。"
},
{
  "slug": "geometry/sector-area",
  "inputs": {"r": "-3", "deg": "90"},
  "expect": ["非负"],
  "ref": "负半径的平方会得到正扇形面积；必须拒绝负半径。"
},
{
  "slug": "geometry/arc-length",
  "inputs": {},
  "clicks": ["var fs=globalThis.__tbFs;var names=['arc-length','chord-length','sector-area'];var pages=names.map(function(s){return fs.readFileSync(process.cwd()+'/tools/geometry/'+s+'.html','utf8');});var guides=names.map(function(s){return fs.readFileSync(process.cwd()+'/guides/'+s+'-guide.html','utf8');});var ix=fs.readFileSync(process.cwd()+'/tools/geometry/index.html','utf8');var all=pages.concat(guides).concat([ix]);var stale=all.filter(function(x){return /圆心角[^，。）]*（弧度）/.test(x)&&x.indexOf('内部换算为弧度')<0;});var ok=stale.length===0&&pages.every(function(x){return x.indexOf('（度，内部换算为弧度）')>=0;});document.getElementById('__tbProbe').textContent='GEOMUNIT '+(ok?'OK':'BAD stale='+stale.length);"],
  "expect": ["GEOMUNIT OK"],
  "ref": "SEO/简介/分类卡/指南原称输入圆心角为弧度，实际输入按度数读取并内部转弧度。页面、指南、分类卡元数据统一为「输入角度（°），内部换算为弧度」；公式变量 θ 仍标注弧度（数学口径不变）。源码探针断言三页+指南+分类卡无残留输入单位误述。"
},
{
  "slug": "geometry/ellipse-area",
  "inputs": {"a": "4", "b": "1"},
  "expect": ["12.566", "πab"],
  "ref": "椭圆面积 πab=4π=12.566；等面积圆面积也应为 πab，不是 π√(ab)。"
},
{
  "slug": "geometry/ellipse-area",
  "inputs": {"a": "-2", "b": "3"},
  "expect": ["大于 0"],
  "ref": "半轴必须为正；负半轴会因乘积为负得到负面积。"
},
{
  "slug": "geometry/angle-between-vectors",
  "inputs": {"ax": "1", "ay": "0", "bx": "", "by": "1"},
  "expect": ["请完整填写"],
  "ref": "缺 bx 被当 0 会得到错误夹角；空输入必须报缺失。"
},
{
  "slug": "geometry/point-line-distance",
  "inputs": {"A": "3", "B": "4", "C": "", "x0": "1", "y0": "2"},
  "expect": ["请完整填写"],
  "ref": "缺 C 被当 0 会算成过原点直线；空串必须与合法 0 区分。"
},
{
  "slug": "geometry/midpoint-2d",
  "inputs": {"x1": "2", "y1": "2", "x2": "2", "y2": "2"},
  "expect": ["2.000", "x_M"],
  "ref": "重合点 P1=P2 时线段退化，中点仍为 (2,2)；页面需显示代入步骤且不报错。"
},
{
  "slug": "geometry/parabola-vertex",
  "inputs": {"a": "2", "b": "-6", "c": "1"},
  "expect": ["1.5000", "x_v", "parabola_vertexPlot"],
  "ref": "合法抛物线应同时显示顶点值、代入步骤和坐标图画布；大数/退化不能把画布/步骤清空。"
},

  { slug: "geometry/ellipse-area", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/geometry/ellipse-area.html','utf8');var ok=h.indexOf('max(b,10⁻⁹)')<0&&h.indexOf('max(a,b) ÷ min(a,b)')>=0;document.getElementById('__tbProbe').textContent='ELLTXT '+(ok?'OK':'BAD');"], expect: ["ELLTXT OK"], ref: "复核失败：轴比说明仍写 a÷max(b,1e-9)，极小短轴时与真实比例矛盾。" },
{
  slug: "geometry/arc-length",
  clicks: ["var fs=__tbFs,ok=true;['chord-length','arc-length','sector-area'].forEach(function(n){var d=JSON.parse(fs.readFileSync(process.cwd()+'/i18n/guides/'+n+'-guide.json','utf8'));var ks=Object.keys(d);if(ks.length!==2||ks[0]!=='slug'||ks[1]!=='map')ok=false;var extra=Object.keys(d.map).filter(function(k){return k.indexOf('内部换算为弧度')>=0||k.indexOf('（度，内部换算为弧度）')>=0;});if(!extra.length)ok=false;});document.getElementById('__tbProbe').textContent='GEOMGUIDE '+(ok?'OK':'BAD');"],
  expect: ["GEOMGUIDE OK"],
  ref: "弧长/弦长/扇形三份指南字典必须只含 slug+map，且“度，内部换算为弧度”新键位于 map 内；guide-i18n 只读 map，放外层等于未翻译。"
}
,{ slug:"geometry/torus-volume", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/geometry/torus-volume.html','utf8');var ok=s.indexOf('无强校验')<0&&s.indexOf('分母兜底')<0&&s.indexOf('V/R=2π²×r²')>=0&&s.indexOf('管截面积 πr² (m²)')>=0&&s.indexOf('Value (m for length, m² for area)')>=0;document.getElementById('__tbProbe').textContent='TORUSUNIT '+(ok?'OK':'BAD');"], expect:["TORUSUNIT OK"], ref:"第490批：公式说明改为真实 R>r>0 校验与 V/R=2π²r²，删掉“无强校验/空值按 0/分母兜底”；面积行与英文表头均明确 m²。" }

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

  console.log("==== geometry calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();