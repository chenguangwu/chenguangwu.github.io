#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "signal/bandwidth-q", inputs: { f0: "2000", Q: "50" }, expect: ["40.000 带宽"], ref: "Δf=f0/Q=2000/50=40" },
  { slug: "signal/bit-rate-nyquist", clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/signal/bit-rate-nyquist.html','utf8'));var tr=h.indexOf('Nyquist bit rate')>=0?h.slice(h.indexOf('Nyquist bit rate'),h.indexOf('</tr>',h.indexOf('Nyquist bit rate'))):'';var ok=tr.indexOf('噪声信道')<0&&tr.indexOf('R_b = 2B log2 M')>=0&&h.indexOf('非香农容量')>=0;document.getElementById('result').innerHTML='<div>BITFORM '+((ok)?'OK':'BAD')+'</div>';"], expect: ["BITFORM OK"], ref: "引据表的奈奎斯特码率公式不得标成噪声信道或香农容量：必须写 R_b=2B log2 M 并注明无噪声、无 ISI、非香农容量。" },
  { slug: "signal/bit-rate-nyquist", inputs: { B: "4000", M: "32" }, expect: ["8000 码元速率", "40000 最大比特率", "10.00 每赫兹码率", "5.0000 每符号比特数"], ref: "R_s=2B=8000 baud；R_b=2B·log₂(M)=2×4000×5=40000 bps；每赫兹码率=2log₂M=10 bps/Hz；每符号比特数=log₂32=5" },
  { slug: "signal/carrier-freq", inputs: { fu: "1300", fl: "800" }, expect: ["1050.000 载波频率"], ref: "f_c=(fu+fl)/2=(1300+800)/2=1050（原 1200/800 中点与默认 1010/990 相同 → 逃生项）" },
  { slug: "signal/cascade-gain-db", inputs: { g1: "12", g2: "18", g3: "6" }, expect: ["36.000 总增益"], ref: "12+18+6=36dB" },
  { slug: "signal/damping-ratio", inputs: { c: "4", k: "100", m: "1" }, expect: ["0.2000 阻尼比"], ref: "ζ=c/(2√(km))=4/(2√100)=0.2" },
  { slug: "signal/db-power-ratio", inputs: { p1: "250", p2: "5" }, expect: ["16.990 分贝值"], ref: "去默认化：L=10·log₁₀(p1/p2)=10·log₁₀(50)=16.990 dB；功率比 50=5.0000e+1、幅值比 √50=7.0711、奈培值 1.9560 Np。默认 100/1 得 20.000 dB" },
  { slug: "signal/db-voltage-ratio", inputs: { v1: "25", v2: "0.5" }, expect: ["33.979 分贝值"], ref: "去默认化：L=20·log₁₀(v1/v2)=20·log₁₀(50)=33.979 dB；电压比 50.0000、反推电压比 50.0000、反推功率比 2500.0000。默认 10/1 得 20.000 dB" },
  { slug: "signal/duty-cycle", inputs: { ton: "3", T: "10" }, expect: ["30.00 占空比"], ref: "D=ton/T×100=3/10×100=30%" },
  { slug: "signal/energy-discrete", inputs: { s: "2 3 -2 1" }, expect: ["18.000 信号能量"], ref: "去默认化：E=Σx²=4+9+4+1=18.000；N=4、平均功率 E/N=4.5000、RMS=√4.5=2.1213。默认 1 2 3 -1 得 15.000" },
  { slug: "signal/fft-resolution", inputs: { fs: "8000", N: "1024" }, expect: ["7.8125 FFT 栅格间隔"], ref: "Δf=fs/N=8000/1024=7.8125（栅格间隔，非真实分辨力）" },
  { slug: "signal/first-order-rise",
    inputs: { tau: "" },
    expect: ["请填写时间常数 τ（须大于 0）后再计算。"],
    ref: "时间常数留空：旧代码按 0 输出上升时间 0；新增守卫后须提示。" },

  { slug: "signal/first-order-rise", inputs: { tau: "0.01" }, expect: ["2.200e-2 上升时间"], ref: "t_r=2.2τ=2.2×0.01=0.022" },
  { slug: "signal/fourier-base", inputs: { T: "0.025" }, expect: ["40.00 基频"], ref: "去默认化：f₀=1/T=1/0.025=40.00 Hz；ω=2πf₀=251.327 rad/s、半周期 0.0125 s。默认 T=0.02 得 50.00 Hz" },
  { slug: "signal/gain-db", inputs: { vout: "20", vin: "0.5" }, expect: ["32.04 增益"], ref: "去默认化：G=20·log₁₀(Vout/Vin)=20·log₁₀(40)=32.04 dB；电压比 40.000、功率比 1600.0000。默认 10/1 得 20.00 dB" },
  { slug: "signal/group-delay", inputs: { dp: "-90", dw: "2000" }, expect: ["0.000785 群时延"], ref: "τ_g=-(dp·π/180)/dw=-(-90·π/180)/2000=0.000785s（原 dw=1000 与默认 dp=+90 仅差符号，0.001571 会被 -0.001571 命中 → 逃生项）" },
  { slug: "signal/natural-frequency-2nd", inputs: { k: "50", m: "2" }, expect: ["5.0000 固有角频率"], ref: "去默认化：ωₙ=√(k/m)=√(50/2)=5.0000 rad/s；fₙ=ωₙ/2π=0.7958 Hz、Tₙ=1.2566 s、47.7 cpm。默认 k=100/m=1 得 10.0000" },
  { slug: "signal/nyquist-rate", inputs: { fmax: "3000" }, expect: ["6,000 理论临界采样率"], ref: "f_s≥2·fmax=2×3000=6000" },
  { slug: "signal/peak-time-2nd", inputs: { wn: "50", zeta: "0.4" }, expect: ["0.0686 峰值时间"], ref: "t_p=π/(ωₙ√(1-ζ²))=π/(50·√0.84)≈0.0686" },
  { slug: "signal/pwm-average", inputs: { D: "35", Vcc: "12" }, expect: ["4.200 平均电压"], ref: "去默认化：V_avg=(D/100)·Vcc=0.35×12=4.200 V；V_rms=Vcc·√0.35=7.0993 V、关断期电压差 7.800 V。默认 50/5 得 2.500 V" },
  { slug: "signal/q-factor", inputs: { f0: "10000", bw: "100" }, expect: ["100.000 品质因数"], ref: "Q=f0/bw=10000/100=100" },
  { slug: "signal/rc-cutoff", inputs: { R: "2200", C: "1e-7" }, expect: ["723.43 截止频率"], ref: "去默认化：f_c=1/(2πRC)=1/(2π×2200×1e-7)=723.43 Hz；τ=RC=2.2e-4 s、t_r=2.2τ=4.84e-4 s。默认 1000/1e-6 得 159.15 Hz" },
  { slug: "signal/signal-power", inputs: { v: "12", R: "75" }, expect: ["1.9200 功率"], ref: "去默认化：P=V²/R=144/75=1.9200 W；I=12/75=0.1600 A、1920.0000 mW。默认 5/50 得 0.5000 W" },
  { slug: "signal/sine-rms", inputs: { Vpk: "20" }, expect: ["14.1421 有效值"], ref: "去默认化：V_rms=V_pk/√2=20/√2=14.1421 V；V_pp=40.0000、半周期平均 12.7324 V。默认 Vpk=10 得 7.0711" },
  { slug: "signal/snr-db", inputs: { ps: "50", pn: "2" }, expect: ["13.979 信噪比 SNR (dB)"], ref: "SNR=10·log₁₀(Ps/Pn)=10·log₁₀(25)=13.979dB（原 100/1 与默认 10/0.1 比值相同 → 逃生项）" },
  { slug: "signal/steady-state-error", inputs: { Kp: "19" }, expect: ["0.0500 稳态误差"], ref: "去默认化：e_ss=1/(1+Kp)=1/20=0.0500（5.00%）；稳态误差倒数 20.0000。默认 Kp=9 得 0.1000" },

  // ── 零用例加固（2026-10-06）──────────────────────────
  { slug: "signal/mod-index-fm", inputs: { df: "90", fm: "25" }, expect: ["调频指数 β 360.00", "调频指数百分数 0.2778", "调频指数倒数 0.7826"], ref: "注入非默认(默认 Δf=75/ fm=15)：β = 90/25 = 3.600（×100 = 360.00%）；卡森带宽系数 = Δf/fm = 90/25 = 3.6（页面口径『β 除以 (1+β)』列 0.7826 为 β/(1+β)=3.6/4.6）；调频指数百分数 = fm/Δf = 25/90 = 0.2778；倒数 = Δf/fm = 0.7826。默认态 500.00/0.2000/0.8333，三条均不命中。" },
  
  { slug: "signal/pll-lock-range", inputs: { Kv: "2e6", Vmax: "8" }, expect: ["16,000,000 V_max 对应频率 (Hz)", "16,000,000 全跨度 (Hz)", "11,000,000 中心向上偏移 (Hz)"], ref: "注入非默认(默认 Kv=1e6/Vmax=5)：页面公式 df = Kv × Vmax = 2e6 × 8 = 16,000,000 Hz（16.000 MHz）；角频率 = 2π×df = 1.00531e+8 rad/s → toExponential(4) 得 1.0053e+8；半锁定范围 = df/2 = 8,000,000 Hz。⚠ dataGrid 把标签与数值放在相邻 div，blob 中被标签节点隔断⇒ 不能拼成『锁定范围 Δf (Hz) 16,000,000』整串，改用三个分离数值锚。默认态 5,000,000 / 3.1416e+7 / 2,500,000，三条均不命中。" },
  {
    "slug": "signal/bandwidth-q",
    "inputs": {
      "f0": "42",
      "Q": "42"
    },
    "expect": [
      "品质因数倒数 0.023810 相对带宽"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f0\":\"42\",\"Q\":\"42\"}，输出区含「品质因数倒数 0.023810 相对带宽」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/bit-rate-nyquist",
    "inputs": {
      "B": "42",
      "M": "42"
    },
    "expect": [
      "每符号比特数 0.092725 带宽与比特率比"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"B\":\"42\",\"M\":\"42\"}，输出区含「每符号比特数 0.092725 带宽与比特率比」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/carrier-freq",
    "inputs": {
      "fu": "42",
      "fl": "42"
    },
    "expect": [
      " 上边频与载波比 42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fu\":\"42\",\"fl\":\"42\"}，输出区含「 上边频与载波比 42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/cascade-gain-db",
    "inputs": {
      "g1": "42",
      "g2": "42",
      "g3": "42"
    },
    "expect": ["总增益 (dB) 3981071705"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"g1\":\"42\",\"g2\":\"42\",\"g3\":\"42\"}，输出区含「总增益 (dB) 3981071705534.969 线性总增益」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/damping-ratio",
    "inputs": {
      "c": "42",
      "k": "42",
      "m": "42"
    },
    "expect": [
      "42\n42\n42\n0.5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"k\":\"42\",\"m\":\"42\"}，输出区含「42\n42\n42\n0.5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/db-voltage-ratio",
    "inputs": {
      "v1": "42",
      "v2": "42"
    },
    "expect": [
      " 1.0000e+0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v1\":\"42\",\"v2\":\"42\"}，输出区含「 1.0000e+0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/db-power-ratio",
    "inputs": {
      "p1": "42",
      "p2": "42"
    },
    "expect": [
      " 幅值比（线性） 0.0000 奈培值 (Np)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"p2\":\"42\"}，输出区含「 幅值比（线性） 0.0000 奈培值 (Np)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/duty-cycle",
    "inputs": {
      "ton": "42",
      "T": "42"
    },
    "expect": [
      "000 关断时间 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ton\":\"42\",\"T\":\"42\"}，输出区含「000 关断时间 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/energy-discrete",
    "inputs": {
      "s": "42"
    },
    "expect": [
      "0 信号能量 E 1 采样点数 N 1764.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\"}，输出区含「0 信号能量 E 1 采样点数 N 1764.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/fft-resolution",
    "inputs": {
      "fs": "42",
      "N": "42"
    },
    "expect": [
      "1.0000 FFT 栅格间隔"
    ],
    "ref": "注入 fs=42,N=42：df=42/42=1.0000 Hz；默认态 df≈0.9766，可判别。"
  },
  {
    "slug": "signal/first-order-rise",
    "inputs": {
      "tau": "42"
    },
    "expect": [
      " t_r (s) 9.240e+4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tau\":\"42\"}，输出区含「 t_r (s) 9.240e+4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/fourier-base",
    "inputs": {
      "T": "42"
    },
    "expect": [
      " (rad/s) 6.684508"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"T\":\"42\"}，输出区含「 (rad/s) 6.684508」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  
  {
    "slug": "signal/group-delay",
    "inputs": {
      "dp": "42",
      "dw": "42"
    },
    "expect": [
      "位差 (rad) 4.2000e+1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dp\":\"42\",\"dw\":\"42\"}，输出区含「位差 (rad) 4.2000e+1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/mod-index-fm",
    "inputs": {
      "df": "42",
      "fm": "42"
    },
    "expect": [
      "调频指数倒数 0.5000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"df\":\"42\",\"fm\":\"42\"}，输出区含「调频指数倒数 0.5000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/natural-frequency-2nd",
    "inputs": {
      "k": "42",
      "m": "42"
    },
    "expect": [
      " (rad/s) 0.1592"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"m\":\"42\"}，输出区含「 (rad/s) 0.1592」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/peak-time-2nd",
    "inputs": {
      "wn": "42",
      "zeta": "42"
    },
    "clicks": ["calcTool()"],
    "expect": [
      "ζ≥1（临界/过阻尼）"
    ],
    "ref": "ζ=42≥1：临界/过阻尼无超调、无首峰，结果标为不适用，不再出占位 — 兜底行。"
  },
  {
    "slug": "signal/nyquist-rate",
    "inputs": {
      "fmax": "42"
    },
    "expect": [
      "采样间隔 (s) 5040 每分钟采样数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fmax\":\"42\"}，输出区含「采样间隔 (s) 5040 每分钟采样数」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/pwm-average",
    "inputs": {
      "D": "42",
      "Vcc": "42"
    },
    "expect": [
      "效占空比 (%) 27.2191"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"D\":\"42\",\"Vcc\":\"42\"}，输出区含「效占空比 (%) 27.2191」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/pll-lock-range",
    "inputs": {
      "Kv": "42",
      "Vmax": "42"
    },
    "expect": [
      "1,764 V_max 对应频率 (Hz)","1,659 全跨度 (Hz)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Kv\":\"42\",\"Vmax\":\"42\"}，输出区含「Δf (MHz) 1.1084e+4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/q-factor",
    "inputs": {
      "f0": "42",
      "bw": "42"
    },
    "expect": [
      "000 相对带宽 0.3183 Q 除以 π"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"f0\":\"42\",\"bw\":\"42\"}，输出区含「000 相对带宽 0.3183 Q 除以 π」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/rc-cutoff",
    "inputs": {
      "R": "42",
      "C": "42"
    },
    "expect": [
      "= RC (s) 3.8808e+"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"R\":\"42\",\"C\":\"42\"}，输出区含「= RC (s) 3.8808e+」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/sine-rms",
    "inputs": {
      "Vpk": "42"
    },
    "expect": [
      "V_pp (V) 26.7380"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Vpk\":\"42\"}，输出区含「V_pp (V) 26.7380」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/signal-power",
    "inputs": {
      "v": "42",
      "R": "42"
    },
    "expect": [
      "电流 I (A) 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v\":\"42\",\"R\":\"42\"}，输出区含「电流 I (A) 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/snr-db",
    "inputs": {
      "ps": "42",
      "pn": "42"
    },
    "expect": [
      "0.000 信噪比 SNR (dB)","0.0000 SNR (Np"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ps\":\"42\",\"pn\":\"42\"}，输出区含「 幅值比（线性） 0.0000 SNR (Np)」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "signal/steady-state-error",
    "inputs": {
      "Kp": "42"
    },
    "expect": [
      "态误差 e_ss 2.33 误差 (%) 43"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"Kp\":\"42\"}，输出区含「态误差 e_ss 2.33 误差 (%) 43」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },

  // ---- 2026-11-05：mod-index-fm / mod-index-am 算例对齐（数值均页面实跑）----
  {
    "slug": "signal/mod-index-fm",
    "inputs": { "df": "90", "fm": "15" },
    "clicks": ["calcTool()"],
    "expect": ["6.000 调频指数 β"],
    "ref": "β=Δf/fm=90/15=6；区别于默认 75/15。"
  },
  {
    "slug": "signal/mod-index-fm",
    "inputs": { "df": "200", "fm": "10" },
    "clicks": ["calcTool()"],
    "expect": ["20.000 调频指数 β", "2000.00 调频指数百分数"],
    "ref": "β=200/10=20.000，百分数 2000.00%；与 90/15 用例（6.000）互为判别，防止只回显输入。"
  },
  {
    "slug": "signal/mod-index-am",
    "inputs": { "am": "3", "ac": "5" },
    "clicks": ["calcTool()"],
    "expect": ["0.600 调制指数 m"],
    "ref": "m=Am/Ac=3/5=0.600；区别于默认 2/5。"
  },
  {
    "slug": "signal/mod-index-am",
    "inputs": { "am": "6", "ac": "5" },
    "clicks": ["calcTool()"],
    "expect": ["1.200 调制指数 m", "120.00 调制指数百分数"],
    "ref": "过调制：m=6/5=1.200，百分数 120.00%；与 0.400 用例互为判别。"
  },

  { slug: "signal/db-power-ratio", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/signal/db-power-ratio.html','utf8');var ok=h.indexOf('10 lg(P₁/P₂)')>=0&&h.indexOf('10 lg(P₂/P₁)')<0;document.getElementById('__tbProbe').textContent='DBP '+(ok?'OK':'BAD');"], expect: ["DBP OK"], ref: "复核失败：公式表写 P₂/P₁ 与计算 P₁/P₂ 符号相反；统一为 P₁/P₂。" },

  { slug: "signal/mod-index-fm", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/signal/mod-index-fm.html','utf8');var ok=h.indexOf('页面校验会直接拒绝负频偏')>=0&&h.indexOf('β=−5.000')<0;document.getElementById('__tbProbe').textContent='FM '+(ok?'OK':'BAD');"], expect: ["FM OK"], ref: "复核失败：误用说明仍称负频偏会直算 −5；改为明确拒绝且不输出。" },

  // ---- 2026-12-02 signal 第1批：零值/负值守卫、负无穷增益、微小噪声边界 ----
  { slug: "signal/mod-index-am", inputs: { am: "0", ac: "5" }, clicks: ["calcTool()"], expect: ["0.000 调制指数 m", "不适用", "0.00%"], ref: "m=0 边界：m=0/5=0.000，倒数 1/m 不适用（不得替换成巨大有限数），边带占比 0²/(2+0)=0.00%。" },
  { slug: "signal/snr-db", inputs: { ps: "100", pn: "1e-9" }, clicks: ["calcTool()"], expect: ["110.000 信噪比 SNR (dB)", "12.6642 SNR (Np", "316227.7660 幅值比"], ref: "微小正噪声：功率比 1e11，SNR=10·log10(1e11)=110.000 dB；幅值比 √1e11=316227.7660；Np=0.5·ln(1e11)=12.6642（按同阻抗幅度比定义）。" },
  { slug: "signal/snr-db", inputs: { ps: "10", pn: "0" }, clicks: ["calcTool()"], expect: ["噪声功率 Pn", "不能为 0"], ref: "零噪声边界：Pn=0 作分母被守卫拦截，不输出有限伪值（等价于无穷大 SNR，不在本页展开有限结果）。" },
  { slug: "signal/snr-db", inputs: { ps: "-5", pn: "1" }, clicks: ["calcTool()"], expect: ["不能为负值"], ref: "负信号功率守卫：功率须为正，负值被拒绝。" },
  { slug: "signal/nyquist-rate", inputs: { fmax: "0" }, clicks: ["calcTool()"], expect: ["最高频率必须为大于 0 的有限值"], ref: "零频率守卫：fmax=0 不产生无穷采样间隔占位，明确提示须为大于 0 的有限值。" },
  { slug: "signal/nyquist-rate", inputs: { fmax: "-100" }, clicks: ["calcTool()"], expect: ["最高频率必须为大于 0 的有限值"], ref: "负频率守卫：fmax 为负时拒绝，不产生负采样率/负采样间隔。" },
  { slug: "signal/gain-db", inputs: { vout: "0", vin: "1" }, clicks: ["calcTool()"], expect: ["−∞", "0.0000 功率比（等阻抗假设）"], ref: "零输出：V_out=0 时 G=20·log10(0)=−∞（输出被完全抑制），电压比/功率比按等阻抗假设为 0；不再把输出幅度误判为分母拦截。" },
  { slug: "signal/gain-db", inputs: { vout: "-2", vin: "1" }, clicks: ["calcTool()"], expect: ["输入幅度必须大于 0，输出幅度应为非负值"], ref: "负输出守卫：幅度量不使用负值，负 V_out 被拒绝；vin>0、vout≥0。" },
  { slug: "signal/gain-db", inputs: { vout: "1e200", vin: "1e-200" }, clicks: ["calcTool()"], expect: ["8000.00 增益", ">1e308 原始电压比"], ref: "极端正向有限输入：20×(log10(1e200)−log10(1e-200))=20×400=8000 dB；直接相除会溢出，旧实现把正溢出误标为 −∞。电压比超出可表示范围时明确标记 >1e308。" },
  { slug: "signal/gain-db", inputs: { vout: "1e-200", vin: "1e200" }, clicks: ["calcTool()"], expect: ["-8000.00 增益"], ref: "极端反向有限输入：20×(−200−200)=−8000 dB；直接相除下溢为 0，旧实现同样误标 −∞。正负两个极端方向覆盖稳定对数差实现。" },
  { slug: "signal/sine-rms", inputs: { Vpk: "0" }, clicks: ["calcTool()"], expect: ["0.0000 有效值", "未定义（0/0）", "0.0000 峰峰值"], ref: "零幅度合法：V_rms=0、V_pp=0、半波平均=0；平方比 0/0 标为未定义（不再当分母拦截）。" },
  { slug: "signal/sine-rms", inputs: { Vpk: "-5" }, clicks: ["calcTool()"], expect: ["峰值幅度应为非负值"], ref: "负峰值守卫：幅度非负，负峰应取绝对值输入；不得输出负有效值/负峰峰值。" },
  { slug: "signal/sine-rms", inputs: { Vpk: "1e-200" }, clicks: ["calcTool()"], expect: ["7.071e-201", "0.5000"], forbidden: ["0.0000 有效值"], ref: "极小峰值：RMS 与均值按有效数字科学计数显示，不得固定四位小数归 0；正弦模型 Vrms²/Vpk²≡0.5，不做会下溢的平方比。" },
  { slug: "signal/sine-rms", inputs: { Vpk: "1e200" }, clicks: ["calcTool()"], expect: ["7.071e+199", "0.5000", "2.000e+200"], ref: "极大峰值：平方中间量上溢已规避；平方比用模型常数 0.5，峰峰值科学计数显示，不再出现占位 —。" },

  // ---- 2026-12-02 signal 第1批：模型约束/术语/参数范围守卫 ----
  // peak-time-2nd：ζ=0 无阻尼、ζ<0 与负 ωn 拒绝、ζ≥1 不适用
  { slug: "signal/peak-time-2nd", inputs: { wn: "10", zeta: "0" }, clicks: ["calcTool()"], expect: ["0.3142 峰值时间", "无阻尼（等幅振荡，超调不衰减）"], ref: "无阻尼：tp=π/ωn=π/10=0.3142 s，超调 100% 不衰减；不得套用欠阻尼指数超调公式。" },
  { slug: "signal/peak-time-2nd", inputs: { wn: "10", zeta: "-0.2" }, clicks: ["calcTool()"], expect: ["不能为负值"], ref: "负阻尼拒绝：响应发散，不存在收敛峰值，本公式不适用。" },
  { slug: "signal/peak-time-2nd", inputs: { wn: "-5", zeta: "0.3" }, clicks: ["calcTool()"], expect: ["不能为负值"], ref: "负固有角频率拒绝：ωn 必须为大于 0 的有限值，不允许产生负时间。" },
  // steady-state-error：Kp≤-1 / 负增益拒绝，去除分母钳制
  { slug: "signal/steady-state-error", inputs: { Kp: "-1" }, clicks: ["calcTool()"], expect: ["不能为负值"], ref: "Kp=-1 分母 1+Kp=0，除零拒绝；Kp<0 一般使闭环不稳定，不出稳态误差结论。" },
  { slug: "signal/steady-state-error", inputs: { Kp: "-5" }, clicks: ["calcTool()"], expect: ["不能为负值"], ref: "Kp=-5：1+Kp<0 给出负误差，拒绝；不再用 1e-12 钳制倒数伪装有限值。" },
  // pll-lock-range：电压上下限顺序非法拒绝
  { slug: "signal/pll-lock-range", inputs: { Kv: "1e6", Vmin: "2", Vcenter: "1", Vmax: "5" }, clicks: ["calcTool()"], expect: ["0≤V_min≤V_center≤V_max"], ref: "Vmin>Vcenter 顺序非法：拒绝并提示合法区间，不产生非对称负跨度。" },
  // bit-rate-nyquist：带宽/电平数边界、码元 vs 比特
  { slug: "signal/bit-rate-nyquist", inputs: { B: "-100", M: "4" }, clicks: ["calcTool()"], expect: ["带宽 B 必须为大于 0"], ref: "负带宽拒绝：带宽须为有限正数。" },
  { slug: "signal/bit-rate-nyquist", inputs: { B: "3000", M: "1" }, clicks: ["calcTool()"], expect: ["电平数 M 必须为不小于 2 的整数"], ref: "M=1 不合法：log2(1)=0 无信息携带，拒绝。" },
  { slug: "signal/bit-rate-nyquist", inputs: { B: "3000", M: "3.5" }, clicks: ["calcTool()"], expect: ["电平数 M 必须为不小于 2 的整数"], ref: "非整数电平拒绝：等电平调制 M 须为整数；非 2 的幂 log2M 仅为理论值。" },
  { slug: "signal/bit-rate-nyquist", inputs: { B: "3000", M: "2" }, clicks: ["calcTool()"], expect: ["6000 码元速率", "6000 最大比特率"], ref: "二进制：R_s=2B=6000 baud，R_b=6000×1=6000 bps；码元速率与比特率分列。" },
  // natural-frequency-2nd：负/零刚度质量拒绝
  { slug: "signal/natural-frequency-2nd", inputs: { k: "-100", m: "-1" }, clicks: ["calcTool()"], expect: ["必须为大于 0"], ref: "双负不得开出正频率：k、m 须为有限正数，负刚度/负质量无物理意义。" },
  { slug: "signal/natural-frequency-2nd", inputs: { k: "0", m: "1" }, clicks: ["calcTool()"], expect: ["不能为 0"], ref: "k=0 拒绝：不再除零出占位；刚度、质量均须大于 0。" },
  // damping-ratio：负阻尼/零刚度拒绝，c=0 无阻尼合法
  { slug: "signal/damping-ratio", inputs: { c: "-1", k: "100", m: "1" }, clicks: ["calcTool()"], expect: ["阻尼系数 c 不能为负"], ref: "负阻尼拒绝：系统不稳定、响应发散；c=0 为无阻尼合法。" },
  { slug: "signal/damping-ratio", inputs: { c: "2", k: "0", m: "1" }, clicks: ["calcTool()"], expect: ["不能为 0"], ref: "k=0 拒绝：临界阻尼系数 2√(km)=0，ζ 落入 NaN 不得误判临界阻尼。" },
  { slug: "signal/damping-ratio", inputs: { c: "0", k: "1e-200", m: "1e-200" }, clicks: ["calcTool()"], expect: ["乘积超出可表示范围", "无有效输入"], ref: "k×m 下溢为 0 时不得把 0/0=NaN 当作过阻尼；必须提示超出可表示范围并清空补充表。" },
  { slug: "signal/damping-ratio", inputs: { c: "1e308", k: "1", m: "1e-308" }, clicks: ["calcTool()"], expect: ["阻尼比超出可表示范围", "无有效输入"], ref: "极小 k×m 使 ζ 上溢为 Infinity 时必须拒绝，不得把无穷阻尼当作有效过阻尼。" },
  { slug: "signal/natural-frequency-2nd", inputs: { k: "1e308", m: "1e-308" }, clicks: ["calcTool()"], expect: ["比值超出可表示范围", "无有效输入"], ref: "k÷m 上溢为 Infinity 时固有频率无有限值，补充表不得输出 Infinity 或记录历史。" },
  { slug: "signal/natural-frequency-2nd", inputs: { k: "1e-308", m: "1e308" }, clicks: ["calcTool()"], expect: ["比值超出可表示范围", "无有效输入"], ref: "k÷m 下溢为 0 时 ωn=0、周期无定义，必须拒绝而非输出 0 频率。" },
  { slug: "signal/damping-ratio", inputs: { c: "0", k: "100", m: "1" }, clicks: ["calcTool()"], expect: ["0.0000 阻尼比", "无阻尼（等幅振荡）"], ref: "c=0 合法：ζ=0 无阻尼等幅振荡，状态不得落入临界/欠阻尼。" },
  // fft-resolution：负采样率/非整数点数拒绝
  { slug: "signal/fft-resolution", inputs: { fs: "-1", N: "1024" }, clicks: ["calcTool()"], expect: ["采样率 f_s 必须为大于 0"], ref: "负采样率拒绝。" },
  { slug: "signal/fft-resolution", inputs: { fs: "1000", N: "3.5" }, clicks: ["calcTool()"], expect: ["必须为正整数"], ref: "FFT 长度须为正整数；补零长度与实际采样点数分别校验。" },
  { slug: "signal/pwm-average", inputs: { D: "120", Vcc: "5" }, expect: ["占空比须在 0–100% 之间"], ref: "占空比超过 100% 必须拒绝，不能给出高于供电电压的理想平均值。" },
  { slug: "signal/pwm-average", inputs: { D: "50", Vcc: "0" }, expect: ["0.000 平均电压", "不适用（供电为 0）", "滤波前理想 PWM"], ref: "供电 0 V 是合法边界，平均电压与有效值均为 0；等效占空比不得用 0 作分母。" },
  { slug: "signal/fourier-base", inputs: { T: "-1" }, expect: ["周期 T 须为有限正数", "无有效输入"], ref: "负周期无物理意义，必须拒绝，不能输出负频率。" },
  { slug: "signal/fourier-base", inputs: { T: "1e-320" }, expect: ["基频超出可表示范围", "无有效输入"], ref: "极小正周期 1/T 上溢为 Infinity 时必须明确提示，补充表不得输出 Infinity 或记录历史。" },
  { slug: "signal/fourier-base", inputs: { T: "1000" }, expect: ["0.0010 基频", "倒角频率 1/ω", "1.591549e+2"], ref: "长周期 1000 s：f0=0.001 Hz，1/ω=T/(2π)=159.154943 s；不得用 1e-9 钳制分母。" },
  { slug: "signal/rc-cutoff", inputs: { R: "-1000", C: "1e-6" }, expect: ["电阻 R 与电容 C 须为有限正数", "无有效输入"], ref: "负电阻不能参与 RC 公式，两个负值也不得产生貌似有效的正截止频率。" },
  { slug: "signal/rc-cutoff", inputs: { R: "1e308", C: "1e308" }, expect: ["乘积超出可表示范围", "无有效输入"], ref: "R×C 上溢为 Infinity、截止频率塌为 0 时必须拒绝，不得给出貌似有效的 0 Hz 与历史记录。" },
  { slug: "signal/rc-cutoff", inputs: { R: "1000", C: "0" }, expect: ["电阻 R 与电容 C 须为有限正数", "无有效输入"], ref: "电容为 0 时截止频率无定义，必须拒绝而非输出无穷占位。" },
  { slug: "signal/rc-cutoff", inputs: { R: "-1", C: "-1" }, expect: ["电阻 R 与电容 C 须为有限正数", "无有效输入"], forbidden: ["0.1591549"], ref: "双负守卫：R=C=−1 乘积虽为正，但电阻/电容须分别为正；附表不得给出貌似有效的正截止频率，也不写历史。" },
{ slug:"signal/pwm-average", inputs:{D:"110",Vcc:"5"}, clicks:["calcTool();var name='';globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n){name=n;},exportTable:function(){name='HISTORY';}}};__pwm_averageExport();var ok=(__pwmLast===null&&name==='');document.getElementById('__tbProbe').textContent='PWM110 '+((ok)?'OK':'BAD '+name);"], expect:["PWM110 OK"], ref:"占空比 110% 越界时包装器不得再用旧值生成补充表或历史，也不得导出历史表。" },
{ slug:"signal/pwm-average", inputs:{D:"50",Vcc:"0"}, clicks:["calcTool();var h=__tbFs.readFileSync(process.cwd()+'/tools/signal/pwm-average.html','utf8');var ok=(__pwmLast&&__pwmLast.Vcc===0&&__pwmLast.Vavg===0&&h.indexOf('不适用（供电为 0）')>=0&&h.indexOf('Vavg / Vcc * 100')>=0);document.getElementById('__tbProbe').textContent='PWMZERO '+((ok)?'OK':'BAD');"], expect:["PWMZERO OK"], ref:"供电 0 V 合法：平均值/有效值为 0，等效占空比显示不适用，不得出现 NaN/Infinity。" },
{ slug:"signal/snr-db", inputs:{ps:"1e300",pn:"1e-300"}, clicks:["calcTool()"], expect:["6000.000 信噪比 SNR (dB)","10^600.0（线性值超出双精度上限）","1.000e+300 幅值比","690.7755 SNR (Np"], ref:"极端比值溢出：用对数差计算，SNR 6000 dB、Np 690.7755，功率比标为 10^600 超出浮点范围，幅值比 1e300，不再输出 Infinity/—。" },
{ slug:"signal/fft-resolution", inputs:{fs:"1000",N:"1024",Ns:"1024"}, clicks:["calcTool();var h=__tbFs.readFileSync(process.cwd()+'/tools/signal/fft-resolution.html','utf8');var ok=h.indexOf('判断可分辨的最小频率间隔')<0&&h.indexOf('分辨率是谱线间隔')<0&&h.indexOf('不等于真实可分辨的最小频差')>=0;document.getElementById('__tbProbe').textContent='FFTDOC '+((ok)?'OK':'BAD');"], expect:["FFTDOC OK"], ref:"文案须统一为栅格间隔：删除“可分辨最小频率间隔/分辨率是谱线间隔”，FAQ 明说 Δf 不等于真实可分辨最小频差。" },
{ slug:"signal/fft-resolution", inputs:{fs:"1000",N:"256",Ns:"1024"}, clicks:["calcTool()"], expect:["单次 FFT 仅截取前 256 个样本","0.2560"], forbidden:["1.0240","1.024"], ref:"N_s>N_fft 守卫：1024 点样本不能一次性进 256 点 FFT；单次窗口截取 256 点，有效时长 0.256 s，不得把 1.024 s 当单次变换观测时长；超配时不写历史、不导出。" },
{ slug:"signal/nyquist-rate", inputs:{fmax:"20000"}, clicks:["calcTool();var h=__tbFs.readFileSync(process.cwd()+'/tools/signal/nyquist-rate.html','utf8');var ok=h.indexOf('f_s ≥ 2·f_max')<0&&h.indexOf('无混叠所需的最低采样率')<0&&h.indexOf('理论临界采样率 f_s=2·f_max')>=0&&h.indexOf('留抗混叠余量')>=0;document.getElementById('__tbProbe').textContent='NYQDOC '+((ok)?'OK':'BAD');"], expect:["NYQDOC OK"], ref:"简介与描述不得再把 f_s≥2fmax 写成无混叠充分条件；应标出理论临界、严格带限与抗混叠余量。" },
{ slug:"signal/nyquist-rate", inputs:{fmax:"-1"}, clicks:["calcTool()"], expect:["最高频率必须为大于 0 的有限值"], ref:"负频率拒绝，不产生负采样率/负采样间隔。" },
{ slug:"signal/pll-lock-range", inputs:{Kv:"2e6",Vmin:"0",Vcenter:"2.5",Vmax:"8"}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/signal/pll-lock-range.html','utf8');var ok=h.indexOf('可跟踪的频率跨度')<0&&h.indexOf('对比不同 Kv 的锁定能力')<0&&h.indexOf('Kv 大可锁范围宽')<0&&h.indexOf('不等于 PLL 锁定或捕获范围')>=0&&h.indexOf('分频比、噪声与动态入锁条件')>=0;document.getElementById('__tbProbe').textContent='PLLDOC '+((ok)?'OK':'BAD');"], expect:["PLLDOC OK"], ref:"深度解析不得把理想调谐跨度称为锁定能力；Kv 结论须限定鉴相器、环路滤波、分频、噪声与动态入锁条件。" }
,{ slug:"signal/pll-lock-range", inputs:{Kv:"1e6",Vmin:"1",Vcenter:"2",Vmax:"4"}, clicks:["calcTool()"], expect:["3,000,000 全跨度 (Hz)","2,000,000 中心向上偏移 (Hz)","1,000,000 中心向下偏移 (Hz)"], ref:"非对称电压区间 Vmin=1/Vcenter=2/Vmax=4：调谐区间 1–4 MHz，全跨度 3 MHz，向上 2 MHz、向下 1 MHz；不再假设 Vmin=0。" }
  ,{ slug:"signal/nyquist-rate", inputs:{fmax:"1e307"}, expect:["已超出可表示范围","降低频率"], ref:"第519批：fmax=1e307 时 2×f 有限但 ×60 溢出，必须拦截并提示范围，不输出 ∞ 或 0 采样间隔。" }

  ,{ slug:"signal/snr-db", inputs:{ps:"1e-300",pn:"1e300"}, clicks:["calcTool()"], expect:["-6000.000 信噪比 SNR (dB)","10^-600.0（线性值小于双精度下限）","10^-300.0（线性值小于双精度下限）"], ref:"第595批：反向极端 Ps/Pn 线性下溢为 0 时，用对数域给出 10^-600 / 10^-300，不再显示 0.000。" }
];

async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  { slug: "signal/mod-index-am",
    inputs: { am:"1e200", ac:"1" },
    clicks: ["calcTool();var t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='AMMOD '+((t.indexOf('100.00%')>=0&&t.indexOf('—%')<0&&t.indexOf('NaN')<0)?'OK':'BAD '+t.slice(0,120));"],
    expect: ["AMMOD OK"],
    ref: "复核失败：m=1e200 时 m*m 溢出，边带占比变 —%。现 m 超过 1e150 改用 1/(1+2/(m²)) 稳定式，大幅过调仍显示 100.00%。" },
  { slug: "signal/nyquist-rate", inputs: { fmax: "1e308" }, clicks: ["calcTool()"], expect: ["最高频率过大"], ref: "第353批：2×fmax 溢出为 Infinity 时明确报错，不输出 ∞ 采样率与 0 采样间隔。" },
  { slug: "signal/fft-resolution", inputs: { fs: "1000", N: "256", Ns: "1024" }, clicks: ["calcTool()"], expect: ["0.2560 观测时长", "256 参与单次 FFT"], ref: "第353批：N_s>N_fft 时单次截取只用前 N_fft 点，观测时长按 min(N_s,N_fft)/fs=0.256 s，不把全部 N_s 当作 FFT 观测窗口。" }
,{ slug:"signal/group-delay", inputs:{dp:"-90",dw:"0"}, clicks:["calcTool();var t=document.getElementById('group_delayTable');var d=document.getElementById('group_delayDiff');var ok=(t.innerHTML===''&&d.innerHTML===''&&window.__gdInvalid===true);document.getElementById('__tbProbe').textContent='GDCLR '+(ok?'OK':'BAD');"], expect:["GDCLR OK"], ref:"第393批：Δω=0 时主结果与辅助表须同时清空并禁用导出；旧 __tbInputGuard 只清表，不清比较区，导出仍可沿用旧表。" }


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

  console.log("==== signal calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();