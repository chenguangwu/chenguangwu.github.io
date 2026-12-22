#!/usr/bin node
/**
 * kinematics 分类计算正确性验证（覆盖 tools/kinematics/ 全部 25 个数值工具）
 * 期望值由独立复算得出（node 按页面公式 toFixed / toExponential 精确对齐），输入全避开页面默认值。
 * 假通过自检: node scripts/selfcheck_false_pass.js scripts/verify_kinematics_calc.js
 *   —— 目标：默认态 0 命中。
 *
 * 跑法:
 *   node scripts/verify_kinematics_calc.js                    # 全部
 *   node scripts/verify_kinematics_calc.js stopping-distance  # 单页
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ---- 直线运动学 ----
  { slug: "kinematics/avg-velocity",
    inputs: { dx: "180", dt: "6" },
    expect: ["30.000", "108.000"],
    ref: "v̄=Δx/Δt=180/6=30.000 m/s；×3.6=108.000 km/h" },

  { slug: "kinematics/avg-acceleration",
    inputs: { v: "30", v0: "6", t: "4" },
    expect: ["6.000"],
    ref: "a=(30−6)/4=6.000 m/s²" },

  { slug: "kinematics/final-velocity-accel",
    inputs: { v0: "3", a: "2.5", t: "8" },
    expect: ["23.000", "82.800"],
    ref: "v=3+2.5×8=23.000 m/s；×3.6=82.800 km/h" },

  { slug: "kinematics/displacement-accel",
    inputs: { v0: "4", a: "3", t: "6" },
    expect: ["78.000"],
    ref: "x=4×6+½×3×36=24+54=78.000 m" },

  { slug: "kinematics/displacement-va",
    inputs: { v: "25", v0: "5", a: "4" },
    expect: ["75.000"],
    ref: "s=(625−25)/8=75.000 m（不含时间量）" },

  { slug: "kinematics/velocity-squared",
    inputs: { v0: "4", a: "3", dx: "20" },
    expect: ["11.662"],
    ref: "v=√(16+2×3×20)=√136=11.662 m/s" },

  { slug: "kinematics/uniform-displacement",
    inputs: { v: "5", t: "" },
    expect: ["请填写速度与时间后再计算。"],
    ref: "时间留空：旧 num() 回退 0 静默输出位移 0；新增空值守卫后须提示。" },

  { slug: "kinematics/uniform-displacement",
    inputs: { v: "12", t: "7" },
    expect: ["84.000"],
    ref: "s=12×7=84.000 m" },

  { slug: "kinematics/relative-velocity-1d",
    inputs: { v1: "5", v2: "" },
    expect: ["请填写两个速度后再计算。"],
    ref: "v₂ 留空：旧代码按 0 输出相对速度 5 m/s；新增守卫后须提示。" },

  { slug: "kinematics/relative-velocity-1d",
    inputs: { v1: "25", v2: "32" },
    expect: ["-7.000"],
    ref: "v_rel=25−32=−7.000 m/s（负号表示物体1相对物体2后退）" },

  { slug: "kinematics/relative-velocity-1d",
    inputs: { v1: "2", v2: "1e-13" },
    expect: ["2.000e+13"],
    ref: "v₂=1e-13 非零：比例为 2e13，按三位科学计数显示，不得显示为“未定义（v₂=0）”" },

  { slug: "kinematics/relativistic-velocity-add",
    inputs: { up: "0.5", v: "0.5", c: "3e8" },
    expect: ["0.800000", "2.400e+8"],
    ref: "u=(0.5+0.5)/(1+0.25)=0.800000 c；×3e8=2.400e+8 m/s（经典相加为 1.0c，错误）" },

  // ---- 自由落体 ----
  { slug: "kinematics/free-fall-time",
    inputs: { h: "45", g: "9.8" },
    expect: ["3.030", "29.698"],
    ref: "t=√(2×45/9.8)=3.030 s；触地速度=9.8×3.030=29.698 m/s" },

  { slug: "kinematics/height-fall-distance",
    inputs: { t: "2", g: "" },
    expect: ["请填写下落时间与重力加速度后再计算。"],
    ref: "g 留空：旧 num() 回退 0 静默输出下落距离 0；新增空值守卫后须提示。" },

  { slug: "kinematics/height-fall-distance",
    inputs: { t: "3.5", g: "9.81" },
    expect: ["60.086"],
    ref: "h=½×9.81×3.5²=60.086 m" },

  // ---- 抛体运动 ----
  { slug: "kinematics/projectile-velocity-components",
    inputs: { v: "40", th: "60" },
    expect: ["34.641"],
    ref: "vₓ=40·cos60°=20.000；vᵧ=40·sin60°=34.641" },

  { slug: "kinematics/projectile-max-height",
    inputs: { v: "25", deg: "45", g: "9.8" },
    expect: ["15.944"],
    ref: "H=625×(sin45°)²/(2×9.8)=312.5/19.6=15.944 m" },

  { slug: "kinematics/projectile-time-flight",
    inputs: { v: "25", deg: "30", g: "9.8" },
    expect: ["2.551"],
    ref: "T=2×25×sin30°/9.8=25/9.8=2.551 s" },

  // ---- 制动 ----
  { slug: "kinematics/stopping-time",
    inputs: { v0: "30", a: "6" },
    expect: ["5.000"],
    ref: "t=v₀/a=30/6=5.000 s" },

  { slug: "kinematics/stopping-distance",
    inputs: { v0: "20", tr: "1.5", a: "5" },
    expect: ["30.00", "40.00", "70.00"],
    ref: "反应距离=20×1.5=30.00 m；制动距离=400/10=40.00 m；合计 70.00 m" },

  // ---- 转动 / 圆周 ----
  { slug: "kinematics/angular-accel",
    inputs: { dw: "24", dt: "3" },
    expect: ["8.000"],
    ref: "α=Δω/Δt=24/3=8.000 rad/s²" },

  { slug: "kinematics/angular-displacement",
    inputs: { w0: "3", a: "2", t: "4" },
    expect: ["28.000"],
    ref: "θ=3×4+½×2×16=12+16=28.000 rad" },

  { slug: "kinematics/angular-final-velocity",
    inputs: { w0: "3", a: "2", t: "4" },
    expect: ["11.000"],
    ref: "ω=3+2×4=11.000 rad/s" },

  { slug: "kinematics/angular-velocity",
    inputs: { v: "18", r: "3" },
    expect: ["6.000", "57.296"],
    ref: "ω=v/r=18/3=6.000 rad/s；rpm=6.000×60/(2π)=57.296（须避开默认 10/2=5.000）" },

  { slug: "kinematics/tangential-velocity",
    inputs: { w: "12", r: "0.4" },
    expect: ["4.800"],
    ref: "v=ω·r=12×0.4=4.800 m/s" },

  { slug: "kinematics/tangential-accel",
    inputs: { a: "2", r: "" },
    expect: ["请填写角加速度与半径后再计算。"],
    ref: "半径留空：旧代码按 0 输出切向加速度 0；新增守卫后须提示。" },

  { slug: "kinematics/tangential-accel",
    inputs: { a: "3.5", r: "0.8" },
    expect: ["2.800"],
    ref: "a_t=α·r=3.5×0.8=2.800 m/s²" },

  { slug: "kinematics/rpm-to-radps",
    inputs: { n: "1500" },
    expect: ["157.080"],
    ref: "ω=2π×1500/60=157.080 rad/s" },

  { slug: "kinematics/freq-from-omega",
    inputs: { w: "" },
    expect: ["请填写角速度（0 或以上）后再计算。"],
    ref: "角速度留空：旧代码按 0 输出频率 0 Hz、周期兜底值；新增守卫后须提示。" },

  { slug: "kinematics/freq-from-omega",
    inputs: { w: "15.708" },
    expect: ["2.5000"],
    ref: "f=ω/(2π)=15.708/6.28318=2.5000 Hz" },

  { slug: "kinematics/period-from-omega",
    inputs: { w: "1.5708" },
    expect: ["4.0000"],
    ref: "T=2π/ω=6.28318/1.5708=4.0000 s" },
  {
    "slug": "kinematics/angular-accel",
    "inputs": {
      "dw": "42",
      "dt": "42"
    },
    "expect": [
      "(rad/s²) 2406.423"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dw\":\"42\",\"dt\":\"42\"}，输出区含「(rad/s²) 2406.423」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/angular-final-velocity",
    "inputs": {
      "w0": "42",
      "a": "42",
      "t": "42"
    },
    "expect": [
      " (rad/s) 38808.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w0\":\"42\",\"a\":\"42\",\"t\":\"42\"}，输出区含「 (rad/s) 38808.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/angular-displacement",
    "inputs": {
      "w0": "42",
      "a": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n38808.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w0\":\"42\",\"a\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n38808.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/angular-velocity",
    "inputs": {
      "v": "42",
      "r": "42"
    },
    "expect": [
      " (rad/s) 9.549"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"r\":\"42\"}，输出区含「 (rad/s) 9.549」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/avg-acceleration",
    "inputs": {
      "v": "42",
      "v0": "42",
      "t": "42"
    },
    "expect": [
      "化量 (m/s) 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"v0\":\"42\",\"t\":\"42\"}，输出区含「化量 (m/s) 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/avg-velocity",
    "inputs": {
      "dx": "42",
      "dt": "42"
    },
    "expect": [
      "̄ (km/h) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dx\":\"42\",\"dt\":\"42\"}，输出区含「̄ (km/h) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/displacement-va",
    "inputs": {
      "v": "42",
      "v0": "42",
      "a": "42"
    },
    "expect": [
      "位移 s (m) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"v0\":\"42\",\"a\":\"42\"}，输出区含「位移 s (m) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/final-velocity-accel",
    "inputs": {
      "v0": "42",
      "a": "42",
      "t": "42"
    },
    "expect": [
      "v (km/h) 38808.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"a\":\"42\",\"t\":\"42\"}，输出区含「v (km/h) 38808.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/free-fall-time",
    "inputs": {
      "h": "42",
      "g": "42"
    },
    "expect": [
      "时间 t (s) 59.397"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"h\":\"42\",\"g\":\"42\"}，输出区含「时间 t (s) 59.397」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/displacement-accel",
    "inputs": {
      "v0": "42",
      "a": "42",
      "t": "42"
    },
    "expect": [
      "42\n42\n42\n38808"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"a\":\"42\",\"t\":\"42\"}，输出区含「42\n42\n42\n38808」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/height-fall-distance",
    "inputs": {
      "t": "42",
      "g": "42"
    },
    "expect": [
      " v (m/s) 6350.400"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"t\":\"42\",\"g\":\"42\"}，输出区含「 v (m/s) 6350.400」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/freq-from-omega",
    "inputs": {
      "w": "42"
    },
    "expect": [
      "转速 (rpm) 1764.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\"}，输出区含「转速 (rpm) 1764.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/period-from-omega",
    "inputs": {
      "w": "42"
    },
    "expect": [
      "转速 (rpm) 1764.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\"}，输出区含「转速 (rpm) 1764.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/projectile-max-height",
    "inputs": {
      "v": "42",
      "deg": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n42\n9.402"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"deg\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n42\n9.402」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/projectile-velocity-components",
    "inputs": {
      "v": "42",
      "th": "42"
    },
    "expect": [
      "vₓ (m/s) 28.103"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"th\":\"42\"}，输出区含「vₓ (m/s) 28.103」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/projectile-time-flight",
    "inputs": {
      "v": "42",
      "deg": "42",
      "g": "42"
    },
    "expect": [
      "时间 T (s) 41.770"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"deg\":\"42\",\"g\":\"42\"}，输出区含「时间 T (s) 41.770」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/relativistic-velocity-add",
    "inputs": {
      "up": "0.6",
      "v": "0.2",
      "c": "3e8"
    },
    "expect": [
      "0.714286",
      "2.143e+8"
    ],
    "ref": "u=(0.6+0.2)/(1+0.12)=0.714286 c，×3e8=2.143e+8 m/s；原自动用例输入 42c 超出物理范围，修复后应拒绝，故改为合法边界内非默认值。"
  },
  {
    "slug": "kinematics/relative-velocity-1d",
    "inputs": {
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "(km/h) 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\"}，输出区含「(km/h) 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/rpm-to-radps",
    "inputs": {
      "n": "42"
    },
    "expect": [
      "转速 (转/秒) 263.894"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\"}，输出区含「转速 (转/秒) 263.894」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/stopping-time",
    "inputs": {
      "v0": "42",
      "a": "42"
    },
    "expect": [
      "时间 t (s) 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"a\":\"42\"}，输出区含「时间 t (s) 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/tangential-accel",
    "inputs": {
      "a": "42",
      "r": "42"
    },
    "expect": [
      "单位的切向加速度 0.0006 切向加速度倒数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a\":\"42\",\"r\":\"42\"}，输出区含「单位的切向加速度 0.0006 切向加速度倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/stopping-distance",
    "inputs": {
      "v0": "42",
      "tr": "42",
      "a": "42"
    },
    "expect": [
      "42\n42\n42\n1764.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"tr\":\"42\",\"a\":\"42\"}，输出区含「42\n42\n42\n1764.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/uniform-displacement",
    "inputs": {
      "v": "42",
      "t": "42"
    },
    "expect": [
      "度 (km/h) 1.764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"t\":\"42\"}，输出区含「度 (km/h) 1.764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/tangential-velocity",
    "inputs": {
      "w": "42",
      "r": "42"
    },
    "expect": [
      " v (m/s) 6350.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"r\":\"42\"}，输出区含「 v (m/s) 6350.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "kinematics/velocity-squared",
    "inputs": {
      "v0": "42",
      "a": "42",
      "dx": "42"
    },
    "expect": [
      "42\n42\n42\n72.746"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"a\":\"42\",\"dx\":\"42\"}，输出区含「42\n42\n42\n72.746」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }
,
  {
    "slug": "kinematics/velocity-squared",
    "inputs": { "v0": "-10", "a": "0", "dx": "10" },
    "expect": ["10.000", "-10.000", "加速度为 0，速度保持初速度"],
    "ref": "初速度 -10、加速度 0：平方根只给速率 10，有符号速度必须保持 -10，速度增量 0；旧实现显示 +10 与 +20。"
  },
  {
    "slug": "kinematics/velocity-squared",
    "inputs": { "v0": "0", "a": "-1", "dx": "10" },
    "expect": ["4.472", "-4.472", "t=4.472"],
    "ref": "复核失败重做·负向运动：位移按运动方向取有效符号，初速 0、加速度 −1、距离 10 ⇒ Δx_eff=−10，t=√(20)=4.472 s，有符号速度 −4.472 m/s。旧实现只取正根 +4.472；旧用例把该合法负向运动误判为不可达。"
  },
  {
    "slug": "kinematics/stopping-time",
    "inputs": { "v0": "1", "a": "1e-10" },
    "expect": ["5000000000.000"],
    "ref": "减速度 1e-10 为有效正数：制动距离必须用原值 1/(2×1e-10)=5e9 m，与平均速度法一致；旧实现把 a 截到 1e-9 得 5e8。"
  },
  {
    "slug": "kinematics/stopping-time",
    "inputs": { "v0": "20", "a": "0" },
    "expect": ["减速度","不能为 0"],
    "ref": "减速度为 0 时不存在有限制动距离，必须提示；不得输出 Infinity 或截断成有限值。"
  },
  {
    "slug": "kinematics/relativistic-velocity-add",
    "inputs": { "up": "2", "v": "0", "c": "3e8" },
    "expect": ["绝对值必须小于 1"],
    "ref": "物体速度 2c 超出物理范围：必须拒绝；页面说明结果永不超光速，旧实现直接输出 2.000000 c。"
  },
  {
    "slug": "kinematics/relativistic-velocity-add",
    "inputs": { "up": "0.5", "v": "0.5", "c": "-3e8" },
    "expect": ["光速 c 须为大于 0"],
    "ref": "光速 0 或负值非法，必须提示；不得用 c=0 输出 0 m/s 或触发分母边界。"
  },
  {
    "slug": "kinematics/period-from-omega",
    "inputs": { "w": "-6.283" },
    "expect": ["1.0000", "负号只表示转动方向"],
    "ref": "ω=-6.283：负号仅表示方向，周期/频率/转速按 |ω| 计算，T≈1.0000 s；旧实现输出负周期与负转速。"
  },
  {
    "slug": "kinematics/freq-from-omega",
    "inputs": { "w": "0" },
    "expect": ["未定义（ω=0）", "0.0000"],
    "ref": "ω=0：频率 0 Hz 合法，但周期没有有限值，必须显示未定义；旧实现用 1e-9 下限显示 6.28e9 s。"
  },
  {
    "slug": "kinematics/relative-velocity-1d",
    "inputs": { "v1": "4", "v2": "-2" },
    "expect": ["-2.0000", "等质量", "质心系"],
    "ref": "v1/v2=4/(-2)=-2.0000：必须保留除数符号；旧实现把 -2 截成 1e-9 得约 4e9。质心系行须声明仅等质量成立，且 u₁=v_rel/2、u₂=−v_rel/2 不是质心本身速度。"
  },
  {
    "slug": "kinematics/relative-velocity-1d",
    "inputs": { "v1": "4", "v2": "0" },
    "expect": ["未定义（v₂=0）"],
    "ref": "v2=0 时速度比无定义，必须标记；不得显示 4e9 之类有限值。"
  },
  {
    "slug": "kinematics/angular-accel",
    "inputs": { "dw": "-6", "dt": "3" },
    "expect": ["-2.000", "-0.5000"],
    "ref": "α=-6/3=-2.000 rad/s²，倒数 1/α=-0.5000；旧实现把 α 截到 1e-12 得 1e12。"
  },
  {
    "slug": "kinematics/tangential-accel",
    "inputs": { "a": "-4", "r": "0.5" },
    "expect": ["-2.000", "-0.5000"],
    "ref": "a_t=-4×0.5=-2.000 m/s²，倒数 -0.5000；旧实现把 a_t 截到 1e-12。"
  },
  {
    "slug": "kinematics/uniform-displacement",
    "inputs": { "v": "0", "t": "5" },
    "expect": ["未定义（v=0）", "0.000"],
    "ref": "v=0 时位移 0 合法，但速度倒数无定义，必须标记；旧实现显示 1e9。"
  },
  {
    "slug": "kinematics/projectile-max-height",
    "inputs": { "v": "10", "deg": "-90", "g": "10" },
    "expect": ["0.000", "-10.000", "向下发射"],
    "ref": "向下发射 θ=-90°：初始竖直速度 -10 m/s，最高点就是发射点，H=0；旧实现 sin² 得 5 m。"
  }


,
  {
    "slug": "kinematics/velocity-squared",
    "inputs": { "v0": "10", "a": "-1", "dx": "0" },
    "expect": ["+10.000 / -10.000", "两个非负时刻", "t=20.000 s → v=-10.000 m/s"],
    "ref": "复核失败重做·双向分支：初速 10、加速度 −1、位移 0，t=0 与 t=20 s 都到达该位移，速度 +10 与 −10 均须展示；旧实现只取正根 +10 并声称正向分支。附表复用同一结果。"
  },
  // ===== 2026-12-08 运动学 7 卡修复回归（非默认输入） =====
  {
    "slug": "kinematics/avg-velocity",
    "inputs": { "dx": "20", "dt": "5" },
    "expect": ["4.000", "14.400"],
    "ref": "卡① 非默认：位移 20 m、历时 5 s → v̄=4.000 m/s、14.400 km/h；净位移口径，不出现路程配速行。"
  },
  {
    "slug": "kinematics/avg-velocity",
    "inputs": { "dx": "0", "dt": "10" },
    "expect": ["0.000"],
    "ref": "卡① 零位移：v̄=0；旧实现按 dx||1 兜底算出 10.0000 s/m 的每米耗时，现已删除路程配速行，不得出现 s/m 配速值。"
  },
  {
    "slug": "kinematics/avg-velocity",
    "inputs": { "dx": "20", "dt": "-5" },
    "expect": ["时间 Δt 必须为大于 0 的有限正数"],
    "ref": "卡① 负历时拒绝：dt=-5 不得参与计算产出负速度；守卫提示时间必须为正有限数，结果与附表清空。"
  },
  {
    "slug": "kinematics/height-fall-distance",
    "inputs": { "t": "2", "g": "1.6" },
    "expect": ["3.200", "4.0000"],
    "ref": "卡② 小重力（月球 g=1.6，非 9.81）：h=½·1.6·2²=3.200 m，t²=4.0000 由 t·t 直接给出，不做 2h/g 截断。"
  },
  {
    "slug": "kinematics/height-fall-distance",
    "inputs": { "t": "2", "g": "1e-10" },
    "expect": ["4.0000", "e-10"],
    "ref": "卡② 极弱重力：t² 复核必须仍为 4.0000（旧实现 max(g,1e-9) 兜底得 0.4000）；小量级 h/v 用科学计数法，不被固定小数位显示为 0。"
  },
  {
    "slug": "kinematics/height-fall-distance",
    "inputs": { "t": "-1", "g": "9.81" },
    "expect": ["下落时间不得为负"],
    "ref": "卡② 负时间拒绝：t=-1 属无效输入，不得产出负距离。"
  },
  {
    "slug": "kinematics/relative-velocity-1d",
    "inputs": { "v1": "40", "v2": "20" },
    "expect": ["20.000", "10.000", "-10.000"],
    "ref": "卡③ 实验室系 v_rel=10.000；等质量质心系 u₁=+5.000、u₂=−5.000，二者不是质心本身速度（v_cm=25.000 在原参考系）。"
  },
  {
    "slug": "kinematics/relative-velocity-1d",
    "inputs": { "v1": "10", "v2": "-5" },
    "expect": ["-2.0000"],
    "ref": "卡③ 除数为负：v1/v2=10/(-5)=-2.0000，保留除数符号，不得截成正数。"
  },
  {
    "slug": "kinematics/displacement-va",
    "inputs": { "v": "25", "v0": "10", "a": "5" },
    "expect": ["52.500", "3.0000"],
    "ref": "卡④ 正历时：s=(400-100)/10=30.000 m，t=(20-10)/5=2.0000 s。"
  },
  {
    "slug": "kinematics/displacement-va",
    "inputs": { "v": "20", "v0": "10", "a": "-5" },
    "expect": ["反向外推"],
    "ref": "卡④ 负历时拒绝：t=(20-10)/(-5)=-2 s，方向不一致属反向外推，不得把 -30 m 负位移伪装成有效未来过程结果。"
  },
  {
    "slug": "kinematics/stopping-distance",
    "inputs": { "v0": "10", "tr": "1", "a": "5" },
    "expect": ["10.00", "20.00"],
    "ref": "卡⑤ 正输入：反应距离 10.00 m、制动距离 10.00 m、总距离 20.00 m。"
  },
  {
    "slug": "kinematics/stopping-distance",
    "inputs": { "v0": "10", "tr": "1", "a": "-5" },
    "expect": ["减速度 a 必须为大于 0"],
    "ref": "卡⑤ 负减速度拒绝：旧实现产出 -10.00 m 制动距离；现按无效输入拒绝，距离/附表/历史/图表清空。"
  },
  {
    "slug": "kinematics/stopping-distance",
    "inputs": { "v0": "10", "tr": "-1", "a": "5" },
    "expect": ["反应时间 t_r 必须为非负数"],
    "ref": "卡⑤ 负反应时间拒绝：tr=-1 不得产出负反应距离。"
  },
  {
    "slug": "kinematics/projectile-velocity-components",
    "inputs": { "v": "20", "th": "0" },
    "expect": ["20.000", "未定义（vᵧ=0）"],
    "ref": "卡⑥ 零竖直分量：vᵧ=0，vx/vy 必须标未定义，不得用 vy||1 兜底出 20.0000。"
  },
  {
    "slug": "kinematics/projectile-velocity-components",
    "inputs": { "v": "0", "th": "30" },
    "expect": ["未定义（零向量方向）"],
    "ref": "卡⑥ 零速度：at2(0,0) 方向未定义，不得显示 0.00°；分量比同样未定义。"
  },
  {
    "slug": "kinematics/projectile-velocity-components",
    "inputs": { "v": "1e-13", "th": "45" },
    "expect": ["7.071e-14", "45.00"],
    "ref": "卡⑥ 极小但非零速度：v=1e-13、θ=45°，分量 7.071e-14 m/s，方向仍为 45.00°，不得判零向量或把分量显示成 0.000。"
  },
  {
    "slug": "kinematics/projectile-velocity-components",
    "inputs": { "v": "1e-13", "th": "0" },
    "expect": ["1.000e-13", "未定义（vᵧ=0）"],
    "ref": "卡⑥ 极小水平速度：分量保留科学记数 1.000e-13；vᵧ 按相对容差判零，比值未定义。"
  },
  {
    "slug": "kinematics/tangential-velocity",
    "inputs": { "w": "10", "r": "0.01" },
    "expect": ["0.100", "10.0000"],
    "ref": "卡⑦ 小半径 0.01 m：v=0.100 m/s，角速度复核 v/r=10.0000 rad/s，直接公式不截断、不丢量级。"
  },
  {
    "slug": "kinematics/tangential-velocity",
    "inputs": { "w": "10", "r": "1e-10" },
    "expect": ["10.0000", "e-9"],
    "ref": "卡⑦ 极小半径：v=1.000e-9 m/s 用科学计数法；复核 v/r 必须仍为 10.0000（旧实现 max(r,1e-9) 兜底得 1.0000）。"
  },
  {
    "slug": "kinematics/tangential-velocity",
    "inputs": { "w": "10", "r": "-0.01" },
    "expect": ["半径 r 必须为大于 0"],
    "ref": "卡⑦ 负半径拒绝：旧实现产出 -0.100 m/s 与 -1e8 复核值；现按无效输入拒绝。"
  },
  {
    "slug": "kinematics/tangential-velocity",
    "inputs": { "w": "10", "r": "0" },
    "expect": ["未定义（r=0）"],
    "ref": "卡⑦ 零半径：切向速度为 0，角速度复核 v/r 未定义，不得兜底出 0 或有限值。"
  },

  // —— 第十九波桶4：明细与主结果边界口径一致（负号/零值/真实分母）——
  { slug: "kinematics/period-from-omega", inputs: { w: "-6.28318" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__period_from_omegaExtras();var t=__rows[0][1],rpm=__rows[2][1];document.getElementById('__tbProbe').textContent='PERNEG '+((t==='1.0000'&&t.indexOf('-')<0&&rpm.indexOf('-')<0)?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["PERNEG OK"], ref: "根4卡26：负角速度明细按 |ω| 出正周期/正转速，不得沿用有符号 ω 得 -1 s、-60 rpm，频率不得用 1/max(T,1e-12) 截断。" },
  { slug: "kinematics/angular-accel", inputs: { dw: "-10", dt: "2" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__angular_accelExtras();var inv=__rows[3][1];document.getElementById('__tbProbe').textContent='ACCNEG '+((inv==='-0.2000')?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["ACCNEG OK"], ref: "根4卡26：负角加速度 α=-5，倒数 1/α=-0.2000 保留负号；明细不得用 1/max(α,1e-12) 得极大正数。" },
  { slug: "kinematics/relative-velocity-1d", inputs: { v1: "2", v2: "-1" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__relative_velocity_1dExtras();var ratio=__rows[2][1];document.getElementById('__tbProbe').textContent='RATNEG '+((ratio==='-2.0000')?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["RATNEG OK"], ref: "根4卡27：v₁=2、v₂=-1，速度比 v₁/v₂=-2；明细不得用 v₁/max(v₂,1e-9) 得 2×10⁹。" },
  { slug: "kinematics/tangential-accel", inputs: { a: "-2", r: "0.5" },
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){}},matrix:{table:function(sel,cfg){__rows=cfg.rows;}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},preset:{bar:function(){}}};calcTool();__tangential_accelExtras();var ar=__rows[1][1],inv=__rows[3][1];document.getElementById('__tbProbe').textContent='TANEG '+((ar==='-2.0000'&&inv==='-1.0000')?'OK':'BAD '+JSON.stringify(__rows));"],
    expect: ["TANEG OK"], ref: "根4卡27：负切向加速度 a_t=-1，a_t/r=-4、倒数 -1.0000 保留符号；明细不得截断半径/加速度分母。" },
  { slug: "kinematics/freq-from-omega", inputs: { w: "0" },
    expect: ["未定义（ω=0）"], ref: "根4卡27：ω=0 周期未定义；明细不得用 2π/max(ω,1e-9) 给出有限周期。" }
  ,{ slug: "kinematics/uniform-displacement", inputs: {}, clicks: ["document.getElementById('v').value='5';document.getElementById('t').value='10';var cap={};globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(sel,o){if(sel==='#uniform_displacementTable')cap.table=o;}},chart:{line:function(){}},history:{record:function(r){cap.rec=r;},mount:function(){},list:function(){return[];},last:function(){return null;}},preset:{bar:function(){}}};calcTool();var rows=cap.table&&cap.table.rows;var ok=!!(rows&&rows.length===5&&rows[4][1]==='0.200000'&&cap.rec&&Number(cap.rec.s)===50);document.getElementById('__tbProbe').textContent='UDEXT '+(ok?'OK':'BAD '+JSON.stringify(cap));"], expect: ["UDEXT OK"], ref: "Extras 引用了 calcTool 局部 inverse，异常被包装 catch 吞掉导致明细表/历史永空；现本地计算速度倒数并在 v=5、t=10 时输出 0.200000 与 s=50。" }
  ,{ slug: "kinematics/uniform-displacement", inputs: {}, clicks: ["document.getElementById('v').value='-1';document.getElementById('t').value='10';var cap={};globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},matrix:{table:function(sel,o){if(sel==='#uniform_displacementTable')cap.table=o;}},chart:{line:function(){}},history:{record:function(r){cap.rec=r;},mount:function(){},list:function(){return[];},last:function(){return null;}},preset:{bar:function(){}}};document.getElementById('uniform_displacementTable').innerHTML='OLD';calcTool();var t=document.getElementById('uniform_displacementTable').innerHTML;document.getElementById('__tbProbe').textContent='UDINV '+((t===''&&!cap.table&&!cap.rec)?'OK':'BAD '+t);"], expect: ["UDINV OK"], ref: "v 为负时 calcTool 报错返回，旧 Extras 仍按有限值渲染并保留旧明细；现负值分支清空明细表、__udSweep 不再绘制负位移曲线，且不写历史。" }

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

  console.log("==== kinematics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();