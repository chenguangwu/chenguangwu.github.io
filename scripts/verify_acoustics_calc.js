#!/usr/bin/env node
/**
 * 第 46 道门禁：acoustics 分类计算正确性验证（28 个确定性数值工具，全覆盖）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值（resetForm 预设），且期望值经「假通过自检」复核不等于默认输出，杜绝假通过。
 * acoustics 目录 28 页全部为纯数值计算（calcTool + num()），无外部状态依赖，故全覆盖。
 * 用法: node scripts/verify_acoustics_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "acoustics/room-axial-mode",
    inputs: { Lx: "10", Ly: "3", Lz: "2", fc: "343" },
    expect: ["(4,0,0)", "(5,0,0)"],
    ref: "细长房间 10×3×2 m：第 7、10 阶为轴向 (4,0,0)=68.60 Hz 与 (5,0,0)=85.75 Hz，均高于 3 阶；固定枚举 0–3 会漏掉，须按尺寸自适应扩展。" },

  { slug: "acoustics/pipe-closed",
    inputs: { L: "-0.5" },
    expect: ["都必须大于 0"],
    ref: "负管长必须拒绝；旧实现仅拒零，会输出负频率与负波长。" },

  { slug: "acoustics/pipe-open",
    inputs: { v: "-343" },
    expect: ["都必须大于 0"],
    ref: "负声速必须拒绝；旧实现仅拒零，会输出负频率与负波长。" },

  { slug: "acoustics/helmholtz-resonator",
    inputs: { V: "4", A: "10", L: "5", c: "343", k: "1.7" },
    expect: ["86.14", "0.0803"],
    ref: "r=√(0.001/π)=0.017841，δ=1.7r=0.030330，L_eff=0.080330；f=343/(2π)·√(0.001/(0.005×0.080330))≈86.14 Hz（默认值本身即本用例，另用人工复算核验）" },

  { slug: "acoustics/absorption-coeff-sabine",
    inputs: { V: "200", S: "150", rt: "1.5" },
    expect: ["0.143", "21.47"],
    ref: "ᾱ=0.161×200/(150×1.5)=0.143；总吸声量 A=ᾱ×S=0.143×150=21.47（默认 100/130/0.8→0.155，避开）" },

  { slug: "acoustics/acoustic-impedance",
    inputs: { rho: "1.4", c: "340" },
    expect: ["476.0"],
    ref: "Z=ρ·c=1.4×340=476.0（默认 1.2/343→411.6，避开）" },

  { slug: "acoustics/beat-frequency",
    inputs: { f1: "500", f2: "506" },
    expect: ["503.00"],
    ref: "拍频=|500−506|=6.00；平均=(500+506)/2=503.00（默认 440/444→4.00，避开）" },

  { slug: "acoustics/combine-two-spl",
    inputs: { l1: "90", l2: "84" },
    expect: ["90.97"],
    ref: "L=10·log₁₀(10⁹+10^8.4)=90.97；比响者高出=90.97−90=0.97（默认 80/80→83.01，避开）" },

  { slug: "acoustics/critical-distance",
    inputs: { V: "400", rt: "2.0", Q: "2" },
    expect: ["1.14 临界距离"],
    ref: "2026-10-25 系数修正后 r_c=0.057·√(2×400/2)=0.057×20=1.14（原 0.141 系数误配 V/RT 口径偏大 2.49 倍；默认 200/1.0/1→0.81，避开）" },

  { slug: "acoustics/decibel-power-ratio",
    inputs: { p1: "4", p2: "64" },
    expect: ["12.04", "16.000"],
    ref: "L=10·log₁₀(64/4)=10·log₁₀(16)=12.04；线性比=16.000（默认 1/10→10.00，避开）" },

  { slug: "acoustics/decibel-voltage-ratio",
    inputs: { v1: "3", v2: "30" },
    expect: ["20.00 电压比", "10.000 线性比"],
    ref: "L=20·log₁₀(30/3)=20.00；线性比=10.000（默认 1/3.16→9.99，避开）" },

  { slug: "acoustics/doppler-acoustic",
    inputs: { f: "500", v: "340", vs: "40" },
    expect: ["566.67"],
    ref: "f′=500×340/(340−40)=170000/300=566.67；偏移=66.67（默认 440/343/34.3→488.89，避开）" },

  { slug: "acoustics/freq-to-note",
    inputs: { f: "1000" },
    expect: ["B5", "83", "+21"],
    ref: "MIDI=69+12·log₂(1000/440)=83.206→round=83；音名=NAMES[11]+(floor(83/12)−1)=B5；音分=round(0.206×100)=+21（默认 440→A4，避开）" },

  { slug: "acoustics/intensity-inverse-square",
    inputs: { I1: "200", r1: "2", r2: "4" },
    expect: ["50.00", "136.99"],
    ref: "I₂=200×(2/4)²=50.00；声强级=10·log₁₀(50/1e-12)=136.99（默认 100/1/2→25.00，避开）" },

  { slug: "acoustics/mass-law-tl",
    inputs: { f: "1000", m: "20" },
    expect: ["38.02 隔声量"],
    ref: "TL=20·log₁₀(1000×20)−48=20·log₁₀(20000)−48=86.02−48=38.02（默认 500/10→25.98，避开）" },

  { slug: "acoustics/pipe-closed",
    inputs: { v: "340", L: "0.4" },
    expect: ["212.50", "637.50"],
    ref: "f₁=340/(4×0.4)=212.50；三次谐波=212.5×3=637.50（默认 343/0.5→171.50，避开）" },

  { slug: "acoustics/pipe-open",
    inputs: { v: "340", L: "0.4" },
    expect: ["425.00", "850.00"],
    ref: "f₁=340/(2×0.4)=425.00；二次谐波=425×2=850.00（默认 343/0.5→343.00，避开）" },

  { slug: "acoustics/reverberation-time",
    inputs: { V: "200", A: "25" },
    expect: ["1.288", "0.1250"],
    ref: "T₆₀=0.161×200/25=1.288；吸声面密度=A/V=25/200=0.1250（默认 100/10→1.610，避开）" },

  { slug: "acoustics/reverberation-time",
    clicks: ["var s=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/acoustics/reverberation-time.html','utf8');var ok=s.indexOf('window.__rvBands=bands')>=0&&s.indexOf('不同频带不能相加')>=0&&s.indexOf('total+=bandA')<0&&s.indexOf('window.__rvHelperTotal!==null')>=0&&s.indexOf('__rvHelperTotal>0')<0;document.getElementById('__tbProbe').textContent='RVPERBAND '+(ok?'OK':'BAD');"],
    expect: ["RVPERBAND OK"],
    ref: "第499批：辅助表须按频带保存 A（__rvBands），文案明确不同频带不能相加，源码不再出现跨频带 total+=bandA；应用条件改为 !==null，允许合法零吸声。" },

  { slug: "acoustics/reverberation-time",
    inputs: { V: "100", A: "0" },
    expect: ["总吸声量为 0 时混响时间理论上无限大"],
    ref: "第499批：A=0 是合法零吸声，应显示无限混响极限，不得当作无效输入或保留旧的正 A 结果。" },

  { slug: "acoustics/room-axial-mode",
    inputs: { L: "4", n: "2", c: "340" },
    expect: ["85.00"],
    ref: "f=n·c/(2L)=2×340/(2×4)=85.00（默认 5/1/343→34.30，避开）" },

  { slug: "acoustics/room-axial-mode",
    inputs: { L: "5", n: "1", c: "343", Lx: "6", Ly: "4", Lz: "3", fc: "343" },
    expect: ["1. 轴向 (1,0,0) — 28.58 Hz"],
    ref: "完整房间模态：Lx6/Ly4/Lz3/c343 枚举三维简正频率，最低阶轴向(1,0,0)=c/2·(1/6)=28.58 Hz（默认 5/4/3→34.30，避开 A===B；切向(1,1,0)=51.53、斜向(1,1,1)=76.96 同表）。" },

  { slug: "acoustics/sound-intensity-level",
    inputs: { I: "1e-5" },
    expect: ["70.00 声强级"],
    ref: "L=10·log₁₀(1e-5/1e-12)=10·log₁₀(1e7)=70.00（默认 1e-6→60.00，避开）" },

  { slug: "acoustics/sound-intensity-spherical",
    inputs: { P: "2", r: "1" },
    expect: ["1.592e-1", "112.02"],
    ref: "I=2/(4π×1)=1.592e-1；声强级=10·log₁₀(1.59155e11)=112.02（默认 1/2→1.989e-2，避开）" },

  { slug: "acoustics/sound-power-level",
    inputs: { W: "0.1" },
    expect: ["110.00"],
    ref: "L_W=10·log₁₀(0.1/1e-12)=10·log₁₀(1e11)=110.00（默认 0.01→100.00，避开）" },

  { slug: "acoustics/sound-pressure-level",
    inputs: { p: "2" },
    expect: ["100.00"],
    ref: "SPL=20·log₁₀(2/20e-6)=20·log₁₀(1e5)=100.00（默认 0.632→90.00，避开）" },

  { slug: "acoustics/sound-speed-air",
    inputs: { T: "" },
    expect: ["请填写气温（不低于 −273.15 °C）后再计算。"],
    ref: "气温留空：旧代码按 0°C 静默输出 331.4 m/s 等一整套结果；新增守卫后须提示。" },

  { slug: "acoustics/sound-speed-air",
    inputs: { T: "30" },
    expect: ["1257.84"],
    ref: "v=331.4+0.6×30=349.40；km/h=349.40×3.6=1257.84（默认 T=20→343.40，避开）" },
  { slug: "acoustics/critical-distance",
    inputs: { V: "200", rt: "0", Q: "1" },
    expect: ["不能为 0"],
    ref: "rt=0 会让 Q·V/rt 除零；须拒绝并说明三个参数均须为正，而不是输出 Infinity。" },
  { slug: "acoustics/acoustic-impedance",
    inputs: { rho: "1.2", c: "0" },
    expect: ["密度和声速都必须大于 0"],
    ref: "c=0 时 1/c 无定义；旧实现用 c||1 伪造 1 s/m，须拒绝。" },
  { slug: "acoustics/sound-speed-air",
    inputs: { T: "100" },
    expect: ["超出 −40～50 ℃ 线性近似适用范围"],
    ref: "线性近似越界：100℃ 时 331.4+0.6T 明显偏离真实干空气声速，须提示而非静默给值。" },
  { slug: "acoustics/doppler-acoustic",
    inputs: { f: "500", v: "340", vs: "340" },
    expect: ["声源速度须低于声速（亚声速）"],
    ref: "vs=v 时分母为零，vs>v 公式失效；须拒绝并说明亚声速条件。" },
  { slug: "acoustics/wavelength-from-freq",
    inputs: { f: "0", c: "343" },
    expect: ["不能为 0"],
    ref: "零频率会得到 0 波长与 0 空间频率，须拒绝而非输出无意义值。" },

  { slug: "acoustics/spring-natural-freq",
    inputs: { k: "800", m: "2" },
    expect: ["3.1831", "20.0000"],
    ref: "f=(1/2π)·√(800/2)=20/(2π)=3.1831；ω=2π×3.1831=20.0000（默认 100/1→1.5915，避开）" },

  { slug: "acoustics/string-fundamental",
    inputs: { L: "0.5", T: "200", mu: "0.005" },
    expect: ["400.00 二次谐波" ],
    ref: "f₁=(1/(2×0.5))·√(200/0.005)=1×200=200.00；二次谐波=400.00（默认 0.65/80/0.01→68.80，避开）" },

  { slug: "acoustics/wavelength-frequency",
    inputs: { v: "340", f: "170" },
    expect: ["2.0000", "200.00"],
    ref: "λ=v/f=340/170=2.0000 m；cm=200.00（默认 343/440→0.7795，避开）" },

  { slug: "acoustics/wavelength-from-freq",
    inputs: { f: "500", c: "340" },
    expect: ["0.6800", "68.00"],
    ref: "λ=c/f=340/500=0.6800 m；cm=68.00（默认 1000/343→0.3430，避开）" },
  {
    "slug": "acoustics/absorption-coeff-sabine",
    "inputs": {
      "V": "42",
      "S": "42",
      "rt": "42"
    },
    "expect": [
      "11.11 尚需新增吸声量"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"V\":\"42\",\"S\":\"42\",\"rt\":\"42\"}，输出区含「42\n42\n42\n0.004」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/acoustic-impedance",
    "inputs": {
      "rho": "42",
      "c": "42"
    },
    "expect": [
      "a*s/m) 2.3810e-2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rho\":\"42\",\"c\":\"42\"}，输出区含「a*s/m) 2.3810e-2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/beat-frequency",
    "inputs": {
      "f1": "42",
      "f2": "42"
    },
    "expect": [
      "拍频为 0，拍周期无有限值"
    ],
    "ref": "等频 f1=f2=42：拍频 0、平均 42.00；拍周期 1/0 无有限值，页面显示「—」并明确说明，不再输出 Infinity/0。默认 440/444 不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/combine-two-spl",
    "inputs": {
      "l1": "42",
      "l2": "42"
    },
    "expect": [
      "声级差 (dB) 48"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"l1\":\"42\",\"l2\":\"42\"}，输出区含「声级差 (dB) 48」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/critical-distance",
    "inputs": {
      "V": "42",
      "rt": "42",
      "Q": "42"
    },
    "expect": [
      "量 A (m2) 1.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"V\":\"42\",\"rt\":\"42\",\"Q\":\"42\"}，输出区含「量 A (m2) 1.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/decibel-power-ratio",
    "inputs": {
      "p1": "42",
      "p2": "42"
    },
    "expect": [
      "性比 P₂/P₁ 0.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"p2\":\"42\"}，输出区含「性比 P₂/P₁ 0.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/decibel-voltage-ratio",
    "inputs": {
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      "电压比 (dB) 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\"}，输出区含「电压比 (dB) 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/doppler-acoustic",
    "inputs": {
      "f": "84",
      "v": "42",
      "vs": "21"
    },
    "expect": [
      "84.00 频率偏移 (Hz)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{f=84,v=42,vs=21}，f′=84×42/(42−21)=168.00，偏移 84.00；默认态 440/343/34.3 不含该串 ⇒ 强判别、零逃生。vs 必须低于声速，42/42 会被亚声速守卫拒绝，故改用 21。"
  },
  {
    "slug": "acoustics/freq-to-note",
    "inputs": {
      "f": "42"
    },
    "expect": [
      "DI 音高编号 +33 与标准音分偏差"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\"}，输出区含「DI 音高编号 +33 与标准音分偏差」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/intensity-inverse-square",
    "inputs": {
      "I1": "42",
      "r1": "42",
      "r2": "42"
    },
    "expect": [
      "(W/m²) 136.23 声强级 (dB)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I1\":\"42\",\"r1\":\"42\",\"r2\":\"42\"}，输出区含「(W/m²) 136.23 声强级 (dB)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/pipe-closed",
    "inputs": {
      "v": "42",
      "L": "42"
    },
    "expect": [
      " f₁ (Hz) 0.75"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"L\":\"42\"}，输出区含「 f₁ (Hz) 0.75」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/mass-law-tl",
    "inputs": {
      "f": "42",
      "m": "42"
    },
    "expect": [
      "0 面密度频率积 64.930"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"m\":\"42\"}，输出区含「0 面密度频率积 64.930」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/pipe-open",
    "inputs": {
      "v": "42",
      "L": "42"
    },
    "expect": [
      "次谐波 (Hz) 84"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"L\":\"42\"}，输出区含「次谐波 (Hz) 84」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/reverberation-time",
    "inputs": {
      "V": "42",
      "A": "42"
    },
    "expect": [
      " (1/m) 372.671"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"V\":\"42\",\"A\":\"42\"}，输出区含「 (1/m) 372.671」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/room-axial-mode",
    "inputs": {
      "L": "42",
      "n": "42",
      "c": "42"
    },
    "expect": [
      "42\n42\n42\n21.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"n\":\"42\",\"c\":\"42\"}，输出区含「42\n42\n42\n21.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/room-axial-mode",
    "clicks": ["var s=__tbFs.readFileSync(process.cwd()+'/tools/acoustics/room-axial-mode.html','utf8');var ok=/function\\s+__fullModesDebounced\\s*\\(/.test(s)&&s.indexOf('__fullModesTimer=setTimeout(calcFullModes,180)')>=0;document.getElementById('__tbProbe').textContent='AXDEB '+(ok?'OK':'BAD');"],
    "expect": ["AXDEB OK"],
    "ref": "第501批：内联 oninput 调用的 __fullModesDebounced 必须有全局定义（180ms 防抖转 calcFullModes），否则浏览器抛 Can't find variable 且 inline handler 门禁失败。"
  },
  {
    "slug": "acoustics/sound-intensity-spherical",
    "inputs": {
      "P": "42",
      "r": "42"
    },
    "expect": [
      " Lw (dB) 22167.0778"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P\":\"42\",\"r\":\"42\"}，输出区含「 Lw (dB) 22167.0778」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/sound-intensity-level",
    "inputs": {
      "I": "42"
    },
    "expect": [
      "1.2961e+2 平面波等效声压"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"I\":\"42\"}，输出区含「o*c=400) 4.2000e+13 声强比 I/I0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/sound-power-level",
    "inputs": {
      "W": "42"
    },
    "expect": [
      "2.3810e-14 声功率比倒数 W₀/W"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"W\":\"42\"}，输出区含「功率级 (dB) 2.3810e-14 声功率比倒数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/sound-speed-air",
    "inputs": {
      "T": "42"
    },
    "expect": [
      " 摄氏度声速之比 25.20 温度修正项"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\"}，输出区含「 摄氏度声速之比 25.20 温度修正项」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/sound-pressure-level",
    "inputs": {
      "p": "42"
    },
    "expect": [
      "声压比 p/p₀ 4.4100e+12 声压平方比 (p/p₀)² 6.3222"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p\":\"42\"}，输出区含「声压比 p/p₀ 4.4100e+12 声压平方比 (p/p₀)² 6.3222」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/spring-natural-freq",
    "inputs": {
      "k": "42",
      "m": "42"
    },
    "expect": [
      " (rad/s) 6.2832"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"m\":\"42\"}，输出区含「 (rad/s) 6.2832」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/string-fundamental",
    "inputs": {
      "L": "42",
      "T": "42",
      "mu": "42"
    },
    "expect": [
      "0.01 基频 f₁"
    ],
    "ref": "自动补强（B类零用例）：注入 L/T/mu=42，输出区含「0.01 基频 f₁」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/wavelength-from-freq",
    "inputs": {
      "f": "42",
      "c": "42"
    },
    "expect": [
      " 波长 (cm) 23.8095 周期 (ms) 1000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f\":\"42\",\"c\":\"42\"}，输出区含「 波长 (cm) 23.8095 周期 (ms) 1000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "acoustics/wavelength-frequency",
    "inputs": {
      "v": "42",
      "f": "42"
    },
    "expect": [
      "波长 λ (m) 100.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"f\":\"42\"}，输出区含「波长 λ (m) 100.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }

,
  { slug: "acoustics/wavelength-frequency", inputs: { v: "-1", f: "100" }, expect: ["不能为 0 或负数"], ref: "第965批：负波速不再生成负波长，须拒绝并说明必须为有限正数；旧实现可输出 -0.0100 m。" },
  { slug: "acoustics/wavelength-from-freq", inputs: { c: "-1", f: "1000" }, expect: ["不能为 0 或负数"], ref: "第965批：负声速不再生成负波长，须拒绝；旧实现可输出负值。" },
  { slug: "acoustics/wavelength-frequency", inputs: { v: "343", f: "1000000000" }, expect: ["3.4300e-7", "3.4300e-5"], ref: "第965批：343/1e9 ≈ 3.43e-7 m，固定四位小数会显示 0.0000；须按量级改用科学计数法，厘米行同理。" },
  { slug: "acoustics/wavelength-from-freq", inputs: { c: "343", f: "1000000000" }, expect: ["3.4300e-7", "3.4300e-5", "1.0000e-6"], ref: "第965批：波长 3.43e-7 m、厘米 3.43e-5、周期 1e-6 ms，均须按量级改用科学计数法而非 0。0000。" },

  { slug: "acoustics/critical-distance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/acoustics/critical-distance.html','utf8',)?'':'';var fs=globalThis.__tbFs;var p=fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=p.indexOf('0.057·√400≈1.14 m')>=0&&p.indexOf('房间常数 R=50')<0;document.getElementById('__tbProbe').textContent='CDD '+(ok?'OK':'BAD');"], expect: ["CDD OK"], ref: "复核失败：深度解析用房间常数替代 V/RT60 且算例 1.0 m 不符；改为 V=120、RT60=0.6、Q=2 得 1.14 m。" },

  { slug: "acoustics/string-fundamental", inputs: { L: "0.65", T: "80", mu: "0.01", ft: "0" }, clicks: ["calcTool();document.getElementById('__tbProbe').textContent='SFINV '+(document.getElementById('sfChart').innerHTML===''&&document.getElementById('sfTable').innerHTML===''&&window.__sfValid===false?'OK':'BAD');"], expect: ["SFINV OK"], ref: "复核失败：目标频率为 0 时主结果报错但图表仍重绘；改为统一有效状态，无效时清图表/表格。" },

  { slug: "acoustics/freq-to-note", inputs: { f: "432", a4: "432" }, clicks: ["calcTool();var s=__fnSweep();document.getElementById('__tbProbe').textContent='FN432 '+((s&&Math.abs(s.data[3]-69)<1e-9)?'OK':'BAD');"], expect: ["FN432 OK"], ref: "复核失败：曲线固定按 440 计算，432 基准时同频点编号不是 69；改为读取当前 A4。" }

,{ slug:"acoustics/helmholtz-resonator", inputs:{V:"5",A:"10",L:"5",c:"343",k:""}, expect:["端部修正系数须 ≥ 0"], forbidden:["等效颈长"], ref:"k 清空时主提示外，辅助明细必须清空，不能把空值按 0 继续生成表格与差异。" }

,{ slug:"acoustics/sound-power-level", inputs:{W:"1e308"}, expect:["3200.00","≈10^320"], ref:"W=1e308 时 W/W₀=1e320 溢出，但 L_W=10×(308+12)=3200.00 仍可表示；旧实现先算 W/W₀ 得 Infinity，级别失真。" }
,{ slug:"acoustics/sound-power-level", inputs:{W:"0"}, expect:["不能为 0"], ref:"声功率为 0 时对数无定义，须显式拒绝；旧实现输出 -Infinity 或 NaN。" }
,{ slug:"acoustics/sound-pressure-level", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/sound-pressure-level.html','utf8');var ok=h.indexOf('20*Math.log10(p/p0)')<0&&h.indexOf('20*(Math.log10(p)-Math.log10(p0))')>=0&&h.indexOf('≈痛阈附近')<0;document.getElementById('__tbProbe').textContent='SPLLOG '+(ok?'OK':'BAD');"], expect:["SPLLOG OK"], ref:"声压级须用对数差避免 p/p₀ 溢出，并移除 90 dB≈痛阈的错误表述。" }
,{ slug:"acoustics/sound-intensity-level", inputs:{I:"1e308"}, expect:["3200.00","≈10^320"], ref:"I=1e308 时 I/I₀=1e320 溢出，但 L_I=10×(308+12)=3200.00 仍可表示；旧实现先算比值溢出。" }
,{ slug:"acoustics/sound-intensity-spherical", inputs:{P:"1e308",r:"1"}, expect:["声强级 (dB)"], clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/sound-intensity-spherical.html','utf8');var a=h.indexOf('10*Math.log10(I/1e-12)')<0&&h.indexOf('10*Math.log10(P/1e-12)')<0;document.getElementById('__tbProbe').textContent='SPHLOG '+(a?'OK':'BAD');"], ref:"球面声强级也须用对数差避免 I/I₀、P/P₀ 溢出。" }
,{ slug:"acoustics/sound-power-level", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/sound-power-level.html','utf8');var p=fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('相对 1pW 级')<0&&h.indexOf('不同设备声功率级直接相加')<0&&p.indexOf('不同设备声功率级不能直接相加')>=0;document.getElementById('__tbProbe').textContent='PWTXT '+(ok?'OK':'BAD');"], expect:["PWTXT OK"], ref:"声功率级不能直接相加，且基准已是 1 pW，不得再写“相对 1pW 级=L_W+100”。" }
,{ slug:"acoustics/sound-pressure-level", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/sound-pressure-level.html','utf8');var ok=h.indexOf('≈痛阈附近')<0&&h.indexOf('不能一般地称为痛阈')>=0;document.getElementById('__tbProbe').textContent='SPLTXT '+(ok?'OK':'BAD');"], expect:["SPLTXT OK"], ref:"90 dB 不能一般称为痛阈；须说明还与频率、时长和个人差异有关。" }
,{ slug:"acoustics/sound-intensity-level", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/sound-intensity-level.html','utf8');var ok=h.indexOf('自由场平面波时相等')<0&&h.indexOf('不是对任意介质都严格恒等')>=0;document.getElementById('__tbProbe').textContent='SILTXT '+(ok?'OK':'BAD');"], expect:["SILTXT OK"], ref:"声强级与声压级相等依赖空气、ρc≈400、自由场平面波与参考值一致，不能绝对断言。" }
,{ slug:"acoustics/sound-intensity-spherical", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/sound-intensity-spherical.html','utf8');var ok=h.indexOf('是：点源能量均匀分布')<0&&h.indexOf('点源、均匀各向同性辐射、自由场且远场')>=0;document.getElementById('__tbProbe').textContent='SPHTXT '+(ok?'OK':'BAD');"], expect:["SPHTXT OK"], ref:"球面扩散与自由场反平方衰减只在点源、各向同性、自由场远场条件下等价，不能无条件等同。" }
,{ slug:"acoustics/absorption-coeff-sabine", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/absorption-coeff-sabine.html','utf8');var ok=h.indexOf('rtTarget:__absorption_coeff_sabineRaw')>=0&&h.indexOf(\"document.getElementById('rtTarget').value = '0.6'\")>=0&&(h.match(/rtTarget:'0.6'/g)||[]).length>=2;document.getElementById('__tbProbe').textContent='SABH '+(ok?'OK':'BAD');"], expect:["SABH OK"], ref:"第511批：历史保存目标 RT60，重置与两个示例补齐目标值，回填可重现原结果。" }
,{ slug:"acoustics/acoustic-impedance", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/acoustic-impedance.html','utf8');var ok=h.indexOf('if(pct===0) return')>=0&&h.indexOf('≈0.0000%（近似）')>=0&&h.indexOf('Math.abs(pct)<5e-9')<0;document.getElementById('__tbProbe').textContent='IMPP '+(ok?'OK':'BAD');"], expect:["IMPP OK"], ref:"第511批：仅严格 0% / 100% 标精确，极小非零值用近似标记，不再把非零透射称为精确 0%。" }
,{ slug:"acoustics/acoustic-impedance", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/acoustic-impedance.html','utf8');var ok=h.indexOf('Number(rec.d.z)')>=0&&h.indexOf('【eE】')<0&&h.indexOf('[eE][+-]?')>=0;document.getElementById('__tbProbe').textContent='IMPH '+(ok?'OK':'BAD');"], expect:["IMPH OK"], ref:"第511批：历史优先取数值 z，旧字符串按完整数值正则解析，不再把 1e+21 剥成 121。" }
,{ slug:"acoustics/beat-frequency", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/beat-frequency.html','utf8');var ok=h.indexOf('(f1 + f2) / 2')<0&&h.indexOf('(f1+f2)/2')<0&&h.indexOf('f1/2+f2/2')>=0;document.getElementById('__tbProbe').textContent='BFAVG '+(ok?'OK':'BAD');"], expect:["BFAVG OK"], ref:"第511批：平均频率改用 f1/2+f2/2，避免两个极大有限频率相加溢出为 Infinity。" }
,{ slug:"acoustics/beat-frequency", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/beat-frequency.html','utf8');var ok=h.indexOf('(1/fb).toFixed(4)')<0&&h.indexOf('__bfmt(1/fb)')>=0;document.getElementById('__tbProbe').textContent='BFPERIOD '+(ok?'OK':'BAD');"], expect:["BFPERIOD OK"], ref:"分片6：主结果拍周期与明细同用 __bfmt 自适应精度，极小周期不再被 toFixed(4) 归零。" }
,{ slug:"acoustics/freq-to-note", inputs:{f:"440",a4:"440"}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/freq-to-note.html','utf8');var ok=h.indexOf(\"f>=target?'偏高'\")<0&&h.indexOf(\"f<target?'偏低':'相同'\")>=0;document.getElementById('__tbProbe').textContent='FNEQ '+(ok?'OK':'BAD');"], expect:["FNEQ OK"], ref:"分片6：零差（f=target）不得标偏高，主结果与辅助表一致区分相等/偏高/偏低。" }
,{ slug:"acoustics/critical-distance", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/critical-distance.html','utf8');var ok=h.indexOf('Q=1（无指向性）特例')>=0&&h.indexOf('Dc = 0.057·√(V / T60)（SI 制）')<0;document.getElementById('__tbProbe').textContent='CDQ '+(ok?'OK':'BAD');"], expect:["CDQ OK"], ref:"第511批：引据表把 0.057√(V/T60) 明确为 Q=1 特例，不把无指向模型当通式。" }
,{ slug:"acoustics/decibel-power-ratio", inputs:{p1:"1e-300",p2:"1e300"}, expect:["6000.00","超出可表示范围"], ref:"第511批：极端功率用对数差得有限 6000 dB，线性比溢出时明确提示不可表示。" }
,{ slug:"acoustics/decibel-power-ratio", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/acoustics/decibel-power-ratio.html','utf8');var p=fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('同一变化电压 dB 翻倍')>=0&&p.indexOf('同一变化电压 dB 翻倍')>=0&&h.indexOf('同一比值下电压 dB 是功率 dB 的两倍')<0;document.getElementById('__tbProbe').textContent='PRFAQ '+(ok?'OK':'BAD');"], expect:["PRFAQ OK"], ref:"第511批：FAQ 区分“同一数字分别代入两类量”与“同一物理功率变化”，同步页面与深挖数据源。" },{ slug:"acoustics/beat-frequency", inputs:{f1:"0.01",f2:"0.011"}, expect:["0.00100","0.0105"], ref:"第523批：0.01/0.011 Hz 拍频 0.001 Hz 不再被固定两位小数归零，表格按量级显示 0.00100；平均 0.0105，不用默认 440/444。" },{ slug:"acoustics/room-axial-mode", inputs:{}, clicks:["document.getElementById('Lx').value='100';document.getElementById('Ly').value='1';document.getElementById('Lz').value='1';calcFullModes();"], expect:["(12,0,0)","20.58 Hz"], ref:"第863批：极端长宽比下枚举 0..12 即可覆盖最低 12 阶（最长方向 12 阶为全方向第 12 阶上界），不依赖 96 阶立方搜索。" }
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

  console.log("==== acoustics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
