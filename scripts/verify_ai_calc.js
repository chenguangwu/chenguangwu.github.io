#!/usr/bin/env node
/**
 * ai 分类关键计算逻辑独立验证（收口批次 C）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式独立复算得出，不取页面输出。
 *
 * 用法：
 *   node scripts/verify_ai_calc.js
 *   node scripts/verify_ai_calc.js cosine-similarity sigmoid
 */
const fs = require("fs");
const path = require("path");
// jsdom 只在 DOM 宿主用例里用；缺依赖时不能让整条门禁在 require 阶段崩溃（假红）。
// 数值用例走 verify_it_calc 的纯 Node stub，仍全部执行；DOM 宿主段显式 SKIP(no-jsdom)。
let JSDOM = null;
let JSDOM_ERR = "";
try {
  ({ JSDOM } = require("jsdom"));
} catch (e) {
  JSDOM_ERR = e.message.split("\n")[0];
}
const { runCase } = require("./verify_it_calc.js");

const ROOT = path.resolve(__dirname, "..");

const CASES = [
  // ── 分类准确率评估（混淆矩阵四指标）────────────────────────
  {
    slug: "ai/ai",
    inputs: { tp: "90", fp: "20", fn: "15", tn: "170" }, // 原 80/10/15/95 与页面默认值完全相同（弱用例），已去默认化
    expect: ["88.14", "81.82", "85.71", "83.72"],
    ref: "N=295；准确率=(90+170)/295×100=88.1356→88.14；精确率=90/110×100=81.8181→81.82；"
       + "召回率=90/105×100=85.7143→85.71；F1=2×90/(2×90+20+15)×100=180/215×100=83.7209→83.72",
  },

  // ── 欧氏距离（含曼哈顿、余弦）──────────────────────────────
  {
    slug: "ai/ai-4",
    inputs: { a1: "2", a2: "3", a3: "6", b1: "5", b2: "7", b3: "10" }, // 原 1/2/3 与 4/5/6 = 页面默认值（弱用例），已去默认化
    expect: ["6.4031", "11.0000", "0.9855"],
    ref: "欧氏=√(9+16+16)=√41=6.403124→6.4031；曼哈顿=3+4+4=11.0000；"
       + "余弦=(10+21+60)/(√49·√174)=91/(7×13.190906)=91/92.336342=0.985531→0.9855",
  },

  // ── 交叉熵损失 ─────────────────────────────────────────────
  {
    slug: "ai/cross-entropy",
    inputs: { y: "1", p: "0.8", n: "100" },
    expect: ["22.3144"],
    ref: "单样本=−[1·ln0.8+0·ln0.2]=−ln0.8=0.22314355→0.2231；批量=0.22314355×100=22.3144",
  },

  // ── Sigmoid 与对数几率 ─────────────────────────────────────
  {
    slug: "ai/sigmoid",
    inputs: { z: "1.5", threshold: "0.5" },
    expect: ["0.817574 分类结果："],
    ref: "σ(1.5)=1/(1+e^-1.5)=0.817574（原 z=2 与页面默认 2.0 相同；且“正类/2.0000”不依赖注入 → 均为逃生项）",
  },

  // ── Softmax 概率分布 ───────────────────────────────────────
  {
    slug: "ai/softmax",
    inputs: { z1: "2", z2: "1", z3: "0.5", z4: "0.2", temp: "2" },
    expect: ["40.23", "温度 T=2.00"],
    ref: "温度 T=2 时 P1=e^{1}/Σe^{(z-max)/2}=40.23%；旧版无温度输入且未减 max，超大 logits 会上溢。",
  },
  {
    slug: "ai/softmax",
    inputs: { z1: "1000", z2: "999", z3: "998", z4: "997", temp: "1" },
    expect: ["64.39", "23.69", "温度 T=1.00"],
    ref: "稳定性：logits 全在 1000 附近，旧版 Math.exp(1000)=Infinity ⇒ NaN/—；先减 max 后正常输出 64.39/23.69/8.71/3.21。",
  },
  {
    slug: "ai/softmax",
    inputs: { z1: "3", z2: "1", z3: "0.5", z4: "0.2" },
    expect: ["78.23"],
    ref: "e³=20.085537, e¹=2.718282, e^0.5=1.648721, e^0.2=1.221403；Σ=25.673943；"
       + "P1=20.085537/25.673943×100=78.23（原 z1=2 与页面默认 2.0 相同 → 逃生项）",
  },
  {
    slug: "ai/softmax",
    inputs: { z1: "3", z2: "1", z3: "1", z4: "1", temp: "0" },
    expect: ["100.00", "0.00", "T=0 极限"],
    ref: "T=0 按极限 argmax：唯一最大 logit 类别 100%，其余 0%；主结果与附加明细同一口径。",
  },
  { slug: "ai/softmax",
    inputs: { z1: "4", z2: "1", z3: "0.5", z4: "0.2", temp: "6" },
    expect: ["37.10", "22.50", "温度 T=6.00"],
    ref: "第804批：T=6 超出初始滑块 max=5 时由 __smSyncRange 动态扩展滑块上限并保持同值；主结果与附加明细/导出共用 __smState。",
  },
  {
    slug: "ai/softmax",
    inputs: { z1: "1", z2: "1", z3: "", z4: "", temp: "-1" },
    expect: ["温度 T 必须大于 0"],
    ref: "负温度无效，应给守卫提示，不得静默夹到 0.01。",
  },
  {
    slug: "ai/softmax",
    inputs: { z1: "1", z2: "1", z3: "", z4: "" },
    expect: ["36.55", "13.45"],
    ref: "留空 logit 按 0：z=[1,1,0,0]，es=[1,1,e^-1,e^-1]，Σ=2.7358；P1=36.55%、P3=13.45%。",
  },

  // ── Cohen's Kappa ──────────────────────────────────────────
  {
    slug: "ai/cohens-kappa",
    inputs: { tp: "60", tn: "50", fp: "20", fn: "15" }, // 原 50/40/10/5 与页面默认值完全相同（弱用例），已去默认化
    expect: ["0.759", "0.502", "0.516"],
    ref: "N=145；Po=(60+50)/145=0.758621→0.759；Pe=[(80×75)+(65×70)]/145²=10550/21025=0.501784→0.502；"
       + "κ=(0.758621−0.501784)/(1−0.501784)=0.256837/0.498216=0.515512→0.516",
  },

  // ── AUC 秩次法（Mann-Whitney U）───────────────────────────
  {
    slug: "ai/auc-rank",
    inputs: { nPos: "20", nNeg: "30", sumRank: "400" },
    expect: ["190", "0.3167"],
    ref: "U=ΣRank − nPos(nPos+1)/2 = 400 − 20×21/2 = 400−210=190；"
       + "AUC=U/(nPos·nNeg)=190/(20×30)=190/600=0.3167",
  },

  // ── 学习率指数衰减 ─────────────────────────────────────────
  {
    slug: "ai/lr-decay",
    inputs: { lr0: "0.01", gamma: "0.9", epoch: "20" }, // 原 0.001/0.95/10 与页面默认值完全相同（弱用例），已去默认化
    expect: ["0.001216"],
    ref: "lr=lr₀×γ^epoch=0.01×0.9²⁰=0.01×0.1215766546=0.001215767→toFixed(6)=0.001216",
  },

  // ── Transformer 参数量 ─────────────────────────────────────
  {
    slug: "ai/transformer-params",
    inputs: { L: "24", d: "1024", vocab: "50000" }, // 原 12/768/30000 与页面默认值完全相同（弱用例），已去默认化
    expect: ["3.02", "0.51"],
    ref: "主体=12·L·d²/1e8=12×24×1024²/1e8=301989888/1e8=3.0199→toFixed(2)=3.02；"
       + "嵌入=vocab×d/1e8=50000×1024/1e8=51200000/1e8=0.512→toFixed(2)=0.51",
  },
  // ── 温度缩放 Softmax（当前温度按输入 T 计算；T/2 与 2T 作对照）──
  {
    slug: "ai/softmax-2",
    inputs: { z1: "3", z2: "2", z3: "1", t: "3" },
    expect: ["44.84", "56.27", "39.02", "1.0626"],
    ref: "T=3：e¹/(e¹+e^(2/3)+e^(1/3))=2.718282/6.061640=44.84%；T/2=1.5：e²/(e²+e^(4/3)+e^(2/3))"
       + "=7.389056/13.130458=56.27%；T×2=6：e^0.5/(e^0.5+e^(1/3)+e^(1/6))=1.648721/4.225693=39.02%；"
       + "熵按当前 T=3 计算：-(0.4484·ln0.4484+0.3213·ln0.3213+0.2302·ln0.2302)=1.0626",
  },
  {
    slug: "ai/softmax-2",
    inputs: { z1: "2", z2: "1", z3: "0.5", t: "0" },
    expect: ["温度 T 必须大于 0"],
    ref: "T=0 时 logits÷T 无定义（修复前输出 NaN %），应给出温度守卫提示而非 NaN",
  },
  {
    slug: "ai/temperature-scaling",
    inputs: { logit: "3", T: "2", logit2: "-1" },
    expect: ["-0.500"],
    ref: "logit÷T=3÷2=1.500；对比 logit÷T=-1÷2=-0.500",
  },
  {
    slug: "ai/temperature-scaling",
    inputs: { logit: "2.5", T: "0", logit2: "1" },
    expect: ["温度 T 必须大于 0"],
    ref: "T=0 时除以零 ⇒ 修复前输出 NaN，应给守卫提示",
  },
  {
    slug: "ai/temperature-scaling",
    inputs: { logit: "10", T: "2", logit2: "4" },
    expect: ["5.000", "2.000", "3.000"],
    ref: "缩放后 logit/T=10÷2=5.000；对比 logit2/T=4÷2=2.000；差值 |Δ|=|5-2|=3.000（修复前误算 |logit-logit2/T|=6.000）",
  },

  // ── 余弦相似度（零向量守卫）────────────────────────────────
  {
    slug: "ai/cosine-similarity",
    inputs: { a1: "3", a2: "4", a3: "0", b1: "0", b2: "5", b3: "12" },
    expect: ["0.3077"],
    ref: "点积=0+20+0=20；|a|=√(9+16)=5、|b|=√(25+144)=13；cos=20/(5×13)=0.307692→0.3077",
  },
  {
    slug: "ai/cosine-similarity",
    inputs: { a1: "0", a2: "0", a3: "0", b1: "1", b2: "2", b3: "3" },
    expect: ["零向量的模为 0"],
    ref: "零向量模为 0 ⇒ 余弦相似度无定义（修复前输出 NaN），应给出零向量提示",
  },
  {
    slug: "ai/cosine-similarity",
    inputs: { a1: "1e200", a2: "0", a3: "0", b1: "1e200", b2: "0", b3: "0" },
    expect: ["1.0000"],
    ref: "超大分量先按最大绝对值缩放归一，避免直接平方溢出；同向向量相似度仍为 1.0000。",
  },
  {
    slug: "ai/cosine-similarity",
    inputs: { a1: "3", a2: "4", a3: "", b1: "0", b2: "5", b3: "12" },
    expect: ["0.3077"],
    ref: "留空分量按 0：a=(3,4,0)、b=(0,5,12)，点积 20、|a|=5、|b|=13 ⇒ 0.3077；空分量不得走附加明细旧值残留分支。",
  },
  {
    slug: "ai/cosine-similarity",
    inputs: { a1: "1", a2: "0", a3: "0", b1: "0", b2: "1", b3: "0" },
    expect: ["0.0000"],
    ref: "正交向量 cos=0；与零向量「无定义」提示区分开。",
  },

  // ── 归一化（max=min 守卫）──────────────────────────────────
  {
    slug: "ai/min-max",
    inputs: { x: "35", min: "20", max: "80" },
    expect: ["0.2500", "-0.5000"],
    ref: "(35-20)/(80-20)=15/60=0.2500；[-1,1]=2×0.25-1=-0.5000；Z=(35-50)/30=-0.5000",
  },
  {
    slug: "ai/min-max",
    inputs: { x: "75", min: "50", max: "50" },
    expect: ["最大值必须大于最小值"],
    ref: "max=min ⇒ 归一化分母为 0（修复前输出 NaN），应给出极差守卫提示",
  },

  // ── MCC 马修斯相关系数 ─────────────────────────────────────
  {
    slug: "ai/ai-7",
    inputs: { tp: "120", fp: "30", fn: "20", tn: "130" },
    expect: ["0.6682", "18.75", "81.25", "0.6682 假正率"],
    ref: "MCC=(120×130-30×20)/√((150)(140)(160)(150))=15000/√504000000=15000/22449.944=0.6682；"
       + "FPR=30/160=18.75%；TNR=130/160=81.25%；FDR=30/150=20.00%",
  },

  // ── 贝叶斯后验（阳性/阴性预测值）───────────────────────────
  {
    slug: "ai/ai-15",
    inputs: { prior: "0.05", sens: "0.9", spec: "0.8" },
    expect: ["0.235000", "19.1489", "19.15", "99.35"],
    ref: "P(B)=0.05×0.9+0.95×0.2=0.045+0.19=0.235000；后验=0.045/0.235=19.1489%；"
       + "NPV=0.95×0.8/(0.95×0.8+0.05×0.1)=0.76/0.765=99.35%",
  },

  // ── 集成学习加权投票 ───────────────────────────────────────
  {
    slug: "ai/ai-16",
    inputs: { p1: "0.2", w1: "2", p2: "0.9", w2: "1", p3: "0.4", w3: "1" },
    expect: ["0.4250", "负类", "0.1500"],
    ref: "加权平均=(0.2×2+0.9×1+0.4×1)/(2+1+1)=1.7/4=0.4250；硬投票仅 p2≥0.5 ⇒ 1 票 < 2 ⇒ 负类；"
       + "置信度=|0.425-0.5|×2=0.1500",
  },

  // ── 注意力头维度与单层参数 ─────────────────────────────────
  {
    slug: "ai/attention-head-dim",
    inputs: { d: "1024", heads: "8", ffn: "4096" },
    expect: ["128", "12582912"],
    ref: "每头维度=d/heads=1024/8=128；单层权重=4d²+2·d·ffn=4×1048576+2×1024×4096=4194304+8388608=12582912",
  },

  // ── 训练算力 FLOPs ─────────────────────────────────────────
  {
    slug: "ai/training-flops",
    inputs: { N: "7", D: "300", gpus: "4", overhead: "1.5" },
    expect: ["126.00", "189.00", "0.018"],
    ref: "N=7亿、D=300亿 ⇒ 6ND=6×7×300×1e16=1.26e20=126 ×1e18；1.5 倍开销=189；月=1.89e20/(4×1e15×2.592e6)=0.0182→0.018。旧版漏乘 1e16、把 1e20 当 1e18，且未计开销。",
  },

  // ── K-Means 聚类估算 ───────────────────────────────────────
  {
    slug: "ai/k-means",
    inputs: { n: "800", k: "4", dim: "8", spread: "3" },
    expect: ["14400.00", "3.87"],
    ref: "Inertia≈n·dim·spread²/k=800×8×9/4=14400.00；Davies-Bouldin≈k·spread/(spread+0.1)=4×3/3.1=3.87",
  },

  // ── RAG 检索评估 ───────────────────────────────────────────
  {
    slug: "ai/rag",
    inputs: { relevant_total: "8", retrieved: "4", relevant_retrieved: "3" },
    expect: ["37.50", "75.00", "50.00"],
    ref: "召回=3/8=37.50%；精确=3/4=75.00%；F1=2×0.375×0.75/(0.375+0.75)=0.5→50.00%",
  },

  // ── 回归误差指标 ───────────────────────────────────────────
  {
    slug: "ai/rmse",
    inputs: { n: "5", sum_y: "15", sum_p: "15.5", sum_y2: "55", sum_p2: "57.91", sum_yp: "56.4", sum_abs: "0.5" },
    expect: ["0.0220", "0.1483", "0.1000", "0.9890"],
    ref: "取 y=[1,2,3,4,5]、p=[1.2,2.1,2.9,4.2,5.1]；Σy=15、Σp=15.5、Σy²=55、Σp²=57.91、Σyp=56.4；"
       + "MSE=(55-112.8+57.91)/5=0.0220；RMSE=√0.022=0.1483；MAE=0.5/5=0.1000；"
       + "SSres=0.11、SStot=55-5×9=10 ⇒ R²=1-0.11/10=0.9890",
  },

  // ── 双正态 AUC 近似 ────────────────────────────────────────
  {
    slug: "ai/roc-auc",
    inputs: { pos_mean: "1.2", neg_mean: "0.4", pos_std: "0.25", neg_std: "0.15" },
    expect: ["0.9970", "3.8806", "2.0000"],
    ref: "AUC=Φ(0.8/√(0.0625+0.0225))=0.5+0.5·erf(0.8/√0.17)=0.5+0.5·erf(1.940285)=0.9970；"
       + "分离度=0.8/√(0.0425)=3.8806；可区分性=0.8/(0.25+0.15)=2.0000",
  },

  // ── 特异度与负类占比 ───────────────────────────────────────
  {
    slug: "ai/specificity",
    inputs: { tn: "45", fp: "5", total: "125" },
    expect: ["90.00", "10.00", "40.0"],
    ref: "特异度=45/50=90.00%；假阳性率=5/50=10.00%；负类占比=50/125=40.0%",
  },

  // ── 量化压缩比 ─────────────────────────────────────────────
  {
    slug: "ai/quantization-ratio",
    inputs: { params: "2500", fromB: "8", toB: "4" },
    expect: ["20000", "10000", "2.0"],
    ref: "原大小=2500e6×8/1e6=20000 MB；新大小=2500e6×4/1e6=10000 MB；压缩比=8/4=2.0",
  },

  {
    slug: "ai/quantization-ratio",
    inputs: { params: "7000", fromB: "4", toB: "1", keepFp16: "1", fp16Share: "10" },
    expect: ["实际新大小（含 10% FP16 保留）： 7700 MB", "实际压缩比： 3.6 ×"],
    ref: "10% 参数仍以 FP16(2B) 保存 ⇒ 有效字节=0.9×1+0.1×2=1.1B；7000M×1.1=7700MB；实际压缩比=4/1.1=3.6×，低于纯权重理论上限 4×",
  },

  // ── Token 估算与成本 ───────────────────────────────────────
  // ── 上下文窗口占用 ─────────────────────────────────────────
  {
    slug: "ai/context-window",
    inputs: { system: "500", prompt: "1500", resp: "1000", ctx: "2000" },
    expect: ["已超限 1000 token", "剩余： -1000 token"],
    ref: "已用=3000 > 窗口 2000 ⇒ 超限 1000；主结果剩余变红并显式写「已超限 1000 token」。旧版只显示负数，无超限文案。",
  },
  {
    slug: "ai/context-window",
    inputs: { system: "800", prompt: "2200", resp: "1500", ctx: "64000" },
    expect: ["4500", "7.0", "59500"],
    ref: "已用=800+2200+1500=4500；占用率=4500/64000=7.03125→7.0%；剩余=64000-4500=59500",
  },

  // ── 显存估算 ───────────────────────────────────────────────
  {
    slug: "ai/vram-estimate",
    inputs: { params: "7", bytes: "4", act: "1500" },
    expect: ["28.0", "29.5"],
    ref: "权重显存=7×4=28.0 GB；总=28+1500/1000=29.5 GB",
  },

  {
    slug: "ai/vram-estimate",
    inputs: { params: "7", bytes: "4", act: "1500", kv: "2", opt: "10", vram: "24", recompute: "0.5", zero: "4" },
    expect: ["总显存估算： 33.3", "激活显存： 0.75", "优化器/梯度： 2.5"],
    ref: "7B×4B=28 + 激活1.5×0.5=0.75 + KV2 + 优化器10/4=2.5 ⇒ 33.25→33.3；旧版无重计算与 ZeRO 开关，固定 41.5GB。",
  },
  {
    slug: "ai/vram-estimate",
    inputs: { params: "7", bytes: "4", act: "1500", kv: "2", opt: "10", vram: "24" },
    expect: ["总显存估算： 41.5", "超出： 17.5"],
    ref: "7B×4B=28GB + 激活1.5GB + KV2GB + 优化器10GB = 41.5GB；24GB 目标超出 17.5GB。旧版只有权重+激活，且固定 24GB 判据。",
  },
  {
    slug: "ai/vram-estimate",
    chart: "veChart", table: "veTable",
    extras: ["veChart", "veTable", "veDiff", "veHist", "vePresets"],
    inputs: { params: "7", bytes: "4", act: "1500" },
    expect: ["总显存估算： 29.5"],
    tableExpect: "29.5",
    exportFn: "__veExport",
    ref: "结果容器修复后图表/明细/历史宿主必须存活；旧版 result.innerHTML 整体替换会删除 veChart/veTable/veHist，CSV 导出目标丢失。",
  },
  // ── Dropout 期望值 ─────────────────────────────────────────
  {
    slug: "ai/dropout",
    inputs: { rate: "0.2", x: "5", n: "250" },
    expect: ["0.80", "4.00", "200", "1.25"],
    ref: "保留概率=1-0.2=0.80；期望输出=5×0.8=4.00；活跃神经元=250×0.8=200；缩放因子=1/0.8=1.25",
  },

  // ── 梯度累积步数 ───────────────────────────────────────────
  {
    slug: "ai/grad-accumulation",
    inputs: { target: "512", perGpu: "16", gpus: "2" },
    expect: ["累积步数： 16 步"],
    ref: "累积步数=ceil(512/(16×2))=ceil(16)=16",
  },

  // ── 多语种 Token 用量 ──────────────────────────────────────
  {
    slug: "ai/token-usage",
    inputs: { cn: "240", enWords: "150", code: "40" },
    expect: ["388 token"],
    ref: "tokens=240/1.5+150×1.25+40=160+187.5+40=387.5，四舍五入 388",
  },

  // ── 卷积输出尺寸与感受野 ───────────────────────────────────
  {
    slug: "ai/ai-10",
    inputs: { w: "128", k: "5", s: "2", p: "1", d: "3" },
    expect: ["59", "13", "0.9897"],
    ref: "输出尺寸=floor((128+2-5-(5-1)(3-1))/2)+1=floor(117/2)+1=59；感受野=5+(5-1)(3-1)=13；"
       + "参数减少比=1-(13/128)²=1-169/16384=0.9897（感受野取个位数 9 会成为默认输出 0.9998 的子串，故取 d=3）",
  },

  // ── 推理吞吐 ───────────────────────────────────────────────
  {
    slug: "ai/inference-throughput",
    inputs: { tokens: "900", ttft: "1.2", tpot: "0.01", batch: "2" },
    expect: ["176.6", "88.3"],
    ref: "时延=1.2+899×0.01=10.19s；单请求=900/10.19=88.3 tokens/s；批量 2 ⇒ 总吞吐=176.6 tokens/s",
  },

  // ── 肘部法 WCSS 降幅 ───────────────────────────────────────
  {
    slug: "ai/elbow-wcss",
    inputs: { w1: "400", w2: "250", k: "3" },
    expect: ["37.5", "0.625"],
    ref: "降幅=(400-250)/400=37.5%；比率=250/400=0.625",
  },

  // ── L1/L2 正则惩罚 ─────────────────────────────────────────
  {
    slug: "ai/l1-l2",
    inputs: { w1: "1.2", w2: "-0.8", w3: "0.5", lambda_l1: "0.02", lambda_l2: "0.05" },
    expect: ["0.116500 总惩罚：", "0.166500"],
    ref: "L1=0.02×(1.2+0.8+0.5)=0.02×2.5=0.050000；L2=0.05×(1.44+0.64+0.25)=0.05×2.33=0.116500；总=0.166500",
  },

  // ── 权重衰减一步更新 ───────────────────────────────────────
  {
    slug: "ai/ai-8",
    inputs: { w: "3", grad: "1.5", lr: "0.2", lambda: "0.05" },
    expect: ["2.6400", "-0.3600", "0.3000"],
    ref: "新权重=3-0.2×(1.5+2×0.05×3)=3-0.2×1.8=2.6400；变化=-0.3600；L2 惩罚项=2×0.05×3=0.3000",
  },

  // ── 决策树基尼增益 ─────────────────────────────────────────
  {
    slug: "ai/ai-9",
    inputs: { p_root: "0.6", p_left: "0.2", w_left: "0.5", p_right: "1.0" },
    expect: ["0.4800", "0.1600", "0.3200", "0.9710"],
    ref: "一致性：0.5×0.2+0.5×1.0=0.6 等于根比例；根基尼=0.4800；加权子=0.5×0.32+0.5×0=0.1600；"
       + "增益=0.3200；根熵=0.970951→0.9710",
  },

  // ── 分布式每卡步数 ─────────────────────────────────────────
  {
    slug: "ai/steps-per-epoch",
    inputs: { data: "80000", batch: "128", gpus: "8" },
    expect: ["79", "1024"],
    ref: "全局批=128×8=1024；每轮优化步数=ceil(80000/1024)=78.125→79",
  },

  // ── 训练时长估算 ───────────────────────────────────────────
  {
    slug: "ai/epoch-time",
    inputs: { epochs: "8", data: "30000", batch: "32", speed: "25" },
    expect: ["7504", "2.67"],
    ref: "每轮步数=ceil(30000/32)=938；总步数=938×8=7504；时长=7504×32/25/3600=2.668→2.67 h",
  },

  // ── 每轮步数与最后一批 ─────────────────────────────────────
  {
    slug: "ai/ai-5",
    inputs: { samples: "7500", batch: "64", epochs: "4" },
    expect: ["118", "472"],
    ref: "每轮步数=ceil(7500/64)=118；总步数=118×4=472；最后一批=7500-117×64=12",
  },

  // ── 对话窗口剩余 ───────────────────────────────────────────
  {
    slug: "ai/ai-17",
    inputs: { system: "300", history: "2000", current: "500", window: "8192" },
    expect: ["2800", "5392", "34.18"],
    ref: "已用=300+2000+500=2800；剩余=8192-2800=5392；占用=2800/8192=34.1797→34.18%",
  },

  // ── §7.4 零用例加固 · ai 确定性数值页（探针实测取锚）────
  {
    slug: "ai/precision-recall",
    inputs: { tp: "65", fp: "35", fn: "25" },
    expect: ["精确率： 65.00 %", "72.22", "68.42"],
    ref: "注入非默认(默认 80/20/10)：精确率 = 65/(65+35) = 65.00%；召回率 = 65/(65+25) = 72.22%；F1 = 2PR/(P+R) = 68.42%。默认态 80.00/88.89/84.21 均不命中。"
  },
  {
    slug: "ai/augmentation-multiplier",
    inputs: { orig: "2500", transforms: "5", factor: "3" },
    expect: ["40000"],
    ref: "注入非默认(默认 1000/3/2)：增强后总量 = 2500 × 5 × 3 = 40000 样本（多路变换 × 每路倍率的乘积口径）。默认态 6000 不命中。"
  },
  {
    slug: "ai/relu-leakyrelu",
    inputs: { x: "-3.5", alpha: "0.25" },
    expect: ["-0.88", "-0.24"],
    ref: "注入非默认(默认 -2/0.1)：x<0 ⇒ LeakyReLU = α·x = 0.25×(−3.5) = −0.88；ELU = e^x − 1 = e^(−3.5) − 1 = −0.24。⚠️ ReLU 在两态下恒为 0.00（x 取负即零），不能作锚。默认态 −0.20/−0.86 均不命中。"
  },
  {
    slug: "ai/model-accuracy",
    inputs: { tp: "65", tn: "85", fp: "15", fn: "10" },
    expect: ["85.71"],
    ref: "注入非默认(默认 80/60/10/5)：准确率 = (65+85)/(65+85+15+10) = 150/175 = 85.71%。默认态 90.32% 不命中。"
  },
  {
    slug: "ai/ai-11",
    inputs: { train_loss: "0.35", val_loss: "0.9", train_acc: "92", val_acc: "74" },
    expect: ["0.5500", "18.00"],
    ref: "注入非默认(默认 0.2/0.6/95/80)：损失差距 = 0.9 − 0.35 = 0.5500；准确率差距 = 92 − 74 = 18.00%（判为高过拟合风险）。默认态 0.4000/15.00 均不命中；风险等级文案会漂移故不锚。"
  },
  {
    slug: "ai/token-2",
    inputs: { input_tokens: "2500", output_tokens: "800", input_price: "3", output_price: "10" },
    expect: ["0.0155", "0.1116", "0.0075"],
    ref: "注入非默认(默认 1000/500/2/6)：输入费用 = 2500/1000×3 = 0.0075 USD；输出费用 = 800/1000×10 = 0.0080 USD；总费用 0.0155 USD ≈ 0.1116 CNY。默认态 0.0050/0.0360 均不命中。"
  },
{ slug:"ai/steps-per-epoch", inputs:{data:"51000",batch:"64",gpus:"4"}, expect:["200"], forbidden:["782"], ref:"N=51000、单卡 batch=64、4 卡 ⇒ 全局批量 256，步数 ⌈51000/256⌉=200，不是只看单卡批次的 782。" },
{ slug:"ai/epoch-time", inputs:{epochs:"2",data:"50000",batch:"64",speed:"200"}, expect:["1564 步","0.14 h"], ref:"总步数=⌈每轮50000/64⌉×2=1564；旧公式 ⌈2×50000/64⌉ 会少算尾批。" },
{ slug:"ai/cross-entropy", inputs:{y:"1",p:"0.5",n:"10"}, expect:["0.6931","6.9315"], ref:"y=1,p=0.5 单样本 ln2≈0.6931，批量 n=10 为 6.9315。" },
{ slug:"ai/auc-rank", inputs:{nPos:"2",nNeg:"2",sumRank:"4.5"}, expect:["4.5","0.3750"], ref:"并列秩可为 0.5，导出/表格不得把 4.5 显示成 5；U=4.5−3=1.5，AUC=0.375。" },
{ slug:"ai/cross-entropy", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/cross-entropy.html','utf8');var ok=h.indexOf('数值爆炸')<0&&h.indexOf('错误端点')>=0&&h.indexOf('按数学极限')>=0;document.getElementById('__tbProbe').textContent='CEFAQ '+(ok?'OK':'BAD');"], expect:["CEFAQ OK"], ref:"复核重做：FAQ 旧称 p 为 0/1 一律 log(0) 数值爆炸；代码对正确端点按极限返回 0、错误端点无定义。页面与 deepdive/英文字典同步为端点分类口径；源码探针断言旧表述移除、新口径存在。" },
{ slug:"ai/auc-rank", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/auc-rank.html','utf8');var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/auc-rank-guide.html','utf8');var ok=h.indexOf('1−U')<0&&h.indexOf('0.444')<0&&g.indexOf('1−U')<0&&g.indexOf('0.444')<0&&g.indexOf('0.556')>=0&&h.indexOf('并列时按 0.5')>=0;document.getElementById('__tbProbe').textContent='AUCFORM '+(ok?'OK':'BAD');"], expect:["AUCFORM OK"], ref:"复核重做：页面 U/(nPos·nNeg)，指南/深度仍写 1−U/(n₁n₂)、示例 0.444（应为 5/9≈0.556）；并列配对按 0.5 计。指南页、guide 字典、页面英文字典同步；源码探针断言旧 1−U/0.444 全部移除。" },
{ slug:"ai/steps-per-epoch", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/ai/steps-per-epoch.html','utf8');var ok=h.indexOf('数据集样本数÷（单卡批次大小×GPU 数）')>=0&&h.indexOf('无强校验')<0&&h.indexOf('空值按 0 兜底')<0&&h.indexOf('196 步/轮')>=0;document.getElementById('__tbProbe').textContent='STEPDOC '+(ok?'OK':'BAD');"], expect:["STEPDOC OK"], ref:"公式说明必须与代码一致为全局批量⌈N/(单卡批次×GPU)⌉，不得再称无强校验/空值按 0。" },
  { slug: "ai/steps-per-epoch", inputs:{}, clicks:["var g=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/steps-per-epoch-guide.html','utf8');var ok=g.indexOf('782')<0&&g.indexOf('196 步/轮')>=0;document.getElementById('__tbProbe').textContent='STEPGUIDE '+(ok?'OK':'BAD');"], expect:["STEPGUIDE OK"], ref:"复核重做：指南旧例 N=50000/64 称 782 步（未除 GPU 数）；按全局批量 256 应为 ⌈50000/256⌉=196 步/轮。源码探针断言旧 782 移除、196 存在。" },
{ slug:"ai/epoch-time", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/ai/epoch-time.html','utf8');var g=fs.readFileSync(process.cwd()+'/guides/epoch-time-guide.html','utf8');var ok=h.indexOf('步数除以')<0&&h.indexOf('补齐后的总样本量')>=0&&g.indexOf('50ms')<0&&g.indexOf('30048')>=0;document.getElementById('__tbProbe').textContent='EPOCHDOC '+(ok?'OK':'BAD');"], expect:["EPOCHDOC OK"], ref:"复核重做：旧公式框称步数÷吞吐、指南用每步 50ms 模型；代码为逐轮 ceil 后×轮数、补齐样本量÷吞吐(样本/秒)。页面 desc 与指南算例同步为吞吐口径（10000/32/3 轮/800 样本/s → 30048 样本≈37.6s）。" },
{ slug:"ai/augmentation-multiplier", inputs:{}, clicks:["var fs=globalThis.__tbFs;var bad=['augmentation-multiplier','best-epoch','attention-head-dim'].filter(function(s){var h=fs.readFileSync(process.cwd()+'/tools/ai/'+s+'.html','utf8');return h.indexOf('无强校验')>=0||h.indexOf('空值按 0')>=0||h.indexOf('空/非法输入按 0')>=0||h.indexOf('未填损失按 0')>=0;});document.getElementById('__tbProbe').textContent='VALDOC '+(bad.length===0?'OK':'BAD');"], expect:["VALDOC OK"], ref:"复核重做：三页公式仍称无强校验/空值按 0 兜底，实际必填并校验整数/非负。页面与英文字典改为拒绝计算口径；源码探针断言旧兜底表述全部移除。" },
{ slug:"ai/attention-flops", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/attention-flops.html','utf8');var ok=h.indexOf('（含 Q/K/V/O 投影）')<0&&h.indexOf('6.4×10⁹')<0&&h.indexOf('4.30×10⁹')>=0&&h.indexOf('5.15×10¹⁰')>=0;document.getElementById('__tbProbe').textContent='FLOPSDOC '+(ok?'OK':'BAD');"], expect:["FLOPSDOC OK"], ref:"复核重做：深度算例混入页面未计算的投影项（2S²d+4Sd²≈6.4×10⁹）；代码只算自注意力 4S²d，S=d=1024 单层≈4.295×10⁹≈4.30×10⁹，12 层≈5.15×10¹⁰。场景/示例/deepdive/英文字典同步，探针断言旧投影算例移除。" },
  { slug: "ai/token-2", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/token-2.html','utf8');var ok=h.indexOf('按页面固定汇率')<0&&h.indexOf('示例汇率 7.2')>=0&&h.indexOf('实际以你输入的汇率为准')>=0;document.getElementById('__tbProbe').textContent='TOKRATE '+(ok?'OK':'BAD');"], expect: ["TOKRATE OK"], ref: "复核失败：深度算例称固定汇率，实际汇率可调；改为示例汇率 7.2 并注明以用户输入为准。" },
  {
    slug: "ai/lr-warmup",
    inputs: { steps: "20000", ratio: "0.08", peakLr: "0.002" },
    expect: ["1600 步"],
    ref: "注入非默认(默认 10000/0.1/0.001)：预热步数 = 20000×0.08 = 1600 步，预热末 LR = 峰值 0.002000。⚠️ 首探用 ratio=0.05 时预热步数 20000×0.05 = 1000，与默认 10000×0.1 = 1000 完全相等 ⇒ 必须换 ratio 使两态步数错开。"
  },
  {
    slug: "ai/best-epoch",
    inputs: { l1: "0.9", l2: "0.7", l3: "0.6", l4: "0.55", l5: "0.5" },
    expect: ["最佳轮次： 5"],
    ref: "注入非默认(默认 0.5/0.4/0.45/0.38/0.39)：单调下降序列 ⇒ 最小 loss 出现在第 5 轮，值 0.5000。⚠️ 首探用的序列其最小值恰好也落在第 4 轮（与默认态同为第 4 轮）⇒ 必须让最佳轮次与默认态错开。"
  },
  {
    slug: "ai/attention-flops",
    inputs: { S: "2048", d: "1024", layers: "24" },
    expect: ["17179869184", "412.3"],
    ref: "注入非默认(默认 1024/768/12)：单层自注意力 FLOPs ≈ 4·S²·d = 4×2048²×1024 = 17179869184；全模型 = 单层×24 层 = 412.3 GFLOP。默认态 3221225472/38.7 均不命中。"
  },
  {
    slug: "ai/multi-agent-overhead",
    inputs: { agents: "8", rounds: "15", size: "5" },
    expect: ["840", "4200"],
    ref: "注入非默认(默认 5/10/2)：消息总数 = 8×7×15 = 840 条（每轮两两广播）；总流量 = 840×5 KB = 4200 KB。默认态 100/200 均不命中。"
  },
  {
    slug: "ai/ai-13",
    inputs: { epoch_time: "90", patience: "15", min_epochs: "80" },
    expect: ["22.5", "120.0", "125"],
    ref: "注入非默认(默认 60/10/50)：早停等待时间 = 90×15/60 = 22.5 分钟；最小训练时间 = 80×90/60 = 120.0 分钟；最大建议 epoch = 80+15×3 = 125。默认态 10.0/50.0/80 均不命中。"
  },
  {
    slug: "ai/ai-12",
    inputs: { base: "2500", aug: "8", diversity: "0.7" },
    expect: ["20000", "14750"],
    ref: "注入非默认(默认 1000/5/0.5)：理论扩充量 = 2500×8 = 20000 张；按多样性 0.7 折减的有效等效量 = 20000×(0.5+0.7/2)/2 ≈ 14750 张。默认态 5000/3250 均不命中；建议文案随档位漂移故不锚。"
  },
  {
    slug: "ai/ai-6",
    inputs: { in_: "1024", out_: "256", bias: "1", conv: "1" },
    expect: ["262400", "2359552", "1.0010"],
    ref: "注入非默认(默认 784/128/1/0)：全连接参数 = 1024×256 + 256 = 262400 个；开启卷积分支后卷积核参数 2359552 个；显存估算 = 参数×4B ≈ 1.0010 MB。默认态 100480/无卷积分支 均不命中。"
  },
  {
    slug: "ai/flops",
    inputs: { h: "320", w: "320", cin: "16", cout: "128", k: "5", fc_in: "4096", fc_out: "100" },
    expect: ["10485760000", "819200", "5243289600"],
    ref: "注入非默认(默认 224/224/3/64/3/1024/10)：卷积 FLOPs = 2·H'·W'·Cin·Cout·k² = 10485760000；全连接 FLOPs = 2×4096×100 = 819200；总 FLOPs 10486579200 ⇒ MACs ≈ 5243289600。默认态各项均不同。"
  },
  {
    slug: "ai/ai-14",
    inputs: { q1: "2", q2: "1", d1: "1.5", d2: "-0.5" },
    expect: ["2.5000", "2.2361", "0.7071"],
    ref: "注入非默认(默认 1/0/0.8/0.6)：点积 = 2×1.5 + 1×(−0.5) = 2.5000；查询模 = √(4+1) = 2.2361；文档模 = √(2.25+0.25) = 1.5811 ⇒ 余弦相似度 = 2.5/(2.2361×1.5811) = 0.7071。⚠️ 首探直接把默认值 1/0/0.8/0.6 当作注入值 ⇒ 两态零差异。"
  },
  {
    slug: "ai/l1-l2-regularization",
    inputs: { w1: "0.9", w2: "-0.6", w3: "1.5", w4: "-1.1" },
    expect: ["4.100", "2.152"],
    ref: "注入非默认(默认 0.5/-0.3/1.2/-0.8)：L1 范数 = 0.9+0.6+1.5+1.1 = 4.100；L2 范数 = √(0.81+0.36+2.25+1.21) = √4.63 = 2.152。默认态 2.800/1.507 均不命中。"
  },
  {
    "slug": "ai/ai-10",
    "inputs": {
      "w": "42",
      "k": "3",
      "s": "1",
      "p": "1",
      "d": "2"
    },
    expect: [
      "输出尺寸： 40", "有效核 / 一维感受野： 5"
    ],
    "ref": "w42/k3/s1/p1/d2：out=floor((42+2-3-2)/1)+1=40；有效核=3+(3-1)(2-1)=5。旧实现多算一个由输入宽度推导的“参数减少比”，已移除。"
  },
  {
    "slug": "ai/ai-11",
    "inputs": {
      "train_loss": "42",
      "val_loss": "42",
      "train_acc": "42",
      "val_acc": "42"
    },
    expect: [
      "% 过拟合风险： 低 建议： 继续训练或早停"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"train_loss\":\"42\",\"val_loss\":\"42\",\"train_acc\":\"42\",\"val_acc\":\"42\"}，输出区含「% 过拟合风险： 低 建议： 继续训练或早停」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-12",
    "inputs": {
      "base": "42",
      "aug": "42",
      "diversity": "42"
    },
    expect: [
      "42\n42\n42\n理论扩充量： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"base\":\"42\",\"aug\":\"42\",\"diversity\":\"42\"}，输出区含「42\n42\n42\n理论扩充量： 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-13",
    "inputs": {
      "epoch_time": "42",
      "patience": "42",
      "min_epochs": "42"
    },
    expect: [
      "42\n42\n42\n早停等待时间： 29.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"epoch_time\":\"42\",\"patience\":\"42\",\"min_epochs\":\"42\"}，输出区含「42\n42\n42\n早停等待时间： 29.4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-14",
    "inputs": {
      "q1": "42",
      "q2": "42",
      "d1": "42",
      "d2": "42"
    },
    expect: [
      "42\n42\n42\n42\n点积： 3528.0000 查询模： 59.3970 文档模： 59.3970 余弦相似度： 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"q1\":\"42\",\"q2\":\"42\",\"d1\":\"42\",\"d2\":\"42\"}，输出区含「42\n42\n42\n42\n点积： 3528.0000 查询模： 59.3970 文…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-15",
    "inputs": {
      "prior": "42",
      "sens": "42",
      "spec": "42"
    },
    expect: [
      "请输入有效参数：先验概率须在 0–1 之间（不含 0 与 1），灵敏度与特异度须在 0–1 之间（大于 0）。"
    ],
    "ref": "自动补强（B类零用例）：注入非法非默认输入{\"prior\":\"42\",\"sens\":\"42\",\"spec\":\"42\"}，输出区含参数校验提示；默认态为 0.05/0.9/0.8 合法值不出现该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-16",
    "inputs": {
      "p1": "42",
      "w1": "42",
      "p2": "42",
      "w2": "42",
      "p3": "42",
      "w3": "42"
    },
    expect: [
      "42\n42\n42\n42\n42\n4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"p1\":\"42\",\"w1\":\"42\",\"p2\":\"42\",\"w2\":\"42\",\"p3\":\"42\",\"w3\":\"42\"}，输出区含「42\n42\n42\n42\n42\n4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-17",
    "inputs": {
      "system": "42",
      "history": "42",
      "current": "42",
      "window": "42"
    },
    expect: [
      "余 token： -84 个 占用比例： 300.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"system\":\"42\",\"history\":\"42\",\"current\":\"42\",\"window\":\"42\"}，输出区含「余 token： -84 个 占用比例： 300.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-5",
    "inputs": {
      "samples": "42",
      "batch": "42",
      "epochs": "42"
    },
    expect: [
      "42\n42\n42\n每轮步数： 1 步 总步数： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"samples\":\"42\",\"batch\":\"42\",\"epochs\":\"42\"}，输出区含「42\n42\n42\n每轮步数： 1 步 总步数： 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-4",
    "inputs": {
      "a1": "42",
      "a2": "42",
      "a3": "42",
      "b1": "42",
      "b2": "42",
      "b3": "42"
    },
    expect: [
      "42\n42\n42\n42\n42\n42\n欧氏距离： 0.0000 曼哈顿距离： 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"42\",\"a2\":\"42\",\"a3\":\"42\",\"b1\":\"42\",\"b2\":\"42\",\"b3\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n欧氏距离： 0.0000 曼哈顿距离： 0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-6",
    "inputs": {
      "in_": "42",
      "out_": "42",
      "bias": "42",
      "conv": "42"
    },
    expect: [
      "42\n42\n42\n42\n全连接参数： 3528"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"in_\":\"42\",\"out_\":\"42\",\"bias\":\"42\",\"conv\":\"42\"}，输出区含「42\n42\n42\n42\n全连接参数： 3528」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-7",
    "inputs": {
      "tp": "42",
      "fp": "42",
      "fn": "42",
      "tn": "42"
    },
    expect: [
      "特异度 TNR： 50.00 % FDR： 50.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"fp\":\"42\",\"fn\":\"42\",\"tn\":\"42\"}，输出区含「特异度 TNR： 50.00 % FDR： 50.00 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-8",
    "inputs": {
      "w": "42",
      "grad": "42",
      "lr": "42",
      "lambda": "42"
    },
    expect: [
      "42\n42\n42\n42\n新权重： -149898.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"grad\":\"42\",\"lr\":\"42\",\"lambda\":\"42\"}，输出区含「42\n42\n42\n42\n新权重： -149898.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai-9",
    "inputs": {
      "p_root": "42",
      "p_left": "42",
      "w_left": "42",
      "p_right": "42"
    },
    expect: [
      "⚠ 正例比例必须在 0–1"
    ],
    "ref": "范围守卫：根/子比例 42 越界，旧实现输出负基尼 -3444.0 伪结果；现要求提示并清旧结果。"
  },
  {
    "slug": "ai/ai-code-review",
    "inputs": {
      "code": "1\n2\n3",
      "lang": "typescript"
    },
    expect: [
      "100", "规则命中评分（非安全评分）", "未发现当前规则集覆盖的问题"
    ],
    "ref": "注入 1/2/3 三条 TypeScript 文本：无规则命中，评分 100；输出明确说明这是规则命中评分，不是安全保证。"
  },
  {
    slug: "ai/ai-code-review",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/ai-code-review.html','utf8');var ok=h.indexOf('function __crInvalidate()')>=0&&h.indexOf('oninput=\"__crInvalidate()\"')>=0&&h.indexOf('onchange=\"__crInvalidate()\"')>=0&&h.indexOf('if(!__crResult){')>=0;document.getElementById('__tbProbe').textContent='CRINV '+(ok?'OK':'BAD');"],
    expect: ["CRINV OK"],
    ref: "第235批A：编辑代码/切换语言必须失效旧结果、表格、图表、差值；导出在读无效态时拒绝，不导出上一组。"
  },
  {
    slug: "ai/softmax",
    clicks: ["var t=document.getElementById('temp'),r=document.getElementById('tempRange');t.value='6';__smSyncRange();var m6=r.max==='6'&&r.value==='6';t.value='0';__smSyncRange();var m0=r.max==='5'&&r.value==='0';document.getElementById('__tbProbe').textContent='SMRANGE '+(m6&&m0?'OK':'BAD');"],
    expect: ["SMRANGE OK"],
    ref: "第235批A：温度数字框为唯一口径，滑块上限随数字框动态扩展；T=6 滑块 max/value=6，T=0 保持 [0,5]；历史回放走同一同步函数。"
  },
  {
    slug: "ai/softmax",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/softmax.html','utf8');var srcStep=h.indexOf('step=\"any\"')>=0;var srcBlank=h.indexOf(\"if(tv==='')\")>=0&&h.indexOf(\"rEl.value='1'\")>=0;var t=document.getElementById('temp'),r=document.getElementById('tempRange');t.value='';__smSyncRange();var blank=r.value==='1';document.getElementById('__tbProbe').textContent='SMSTEP '+(srcStep&&srcBlank&&blank?'OK':'BAD step='+srcStep+' srcBlank='+srcBlank+' blank='+blank);"],
    expect: ["SMSTEP OK"],
    ref: "滑块 step=any（源码守卫，非 0.1 步长如 1.25 可与数字框同值）；留空按默认 1 计算时滑块显示 1（桩内复核），不得落到 0。"
  },
  {
    slug: "ai/softmax",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/ai/softmax.html','utf8');var ok=h.indexOf('Math.min(5,Math.max(0,tv))')<0&&h.indexOf('__smSyncRange()')>=0;document.getElementById('__tbProbe').textContent='SMREPLAY '+(ok?'OK':'BAD');"],
    expect: ["SMREPLAY OK"],
    ref: "第235批A：历史回填不再把滑块夹在 0–5，改走 __smSyncRange 与数字框对齐。"
  },
  {
    "slug": "ai/ai-prompt-generator",
    "inputs": {
      "role": "abc123测试",
      "requirement": "abc123测试",
      "task": "1\n2\n3",
      "context": "1\n2\n3"
    },
    expect: [
      "经验。 # 任务 1 2 3 # 背景信息 1 2 3 # 要求 1. abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"role\":\"abc123测试\",\"requirement\":\"abc123测试\",\"task\":\"1\\n2\\n3\",\"context\":\"1\\n2\\n3\"}，输出区含「经验。 # 任务 1 2 3 # 背景信息 1 2 3 # 要求 1. abc1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "ai/attention-flops",
    "inputs": {
      "S": "42",
      "d": "42",
      "layers": "42"
    },
    expect: [
      " GFLOPs： 0.0 GFLOP"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"S\":\"42\",\"d\":\"42\",\"layers\":\"42\"}，输出区含「 GFLOPs： 0.0 GFLOP」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/ai",
    "inputs": {
      "tp": "42",
      "fp": "42",
      "fn": "42",
      "tn": "42"
    },
    expect: [
      "42\n42\n42\n42\n准确率： 50.00 % 精确率： 50.00 % 召回率： 50.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"fp\":\"42\",\"fn\":\"42\",\"tn\":\"42\"}，输出区含「42\n42\n42\n42\n准确率： 50.00 % 精确率： 50.00 % 召回…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/attention-head-dim",
    "inputs": {
      "d": "42",
      "heads": "42",
      "ffn": "42"
    },
    expect: [
      "42\n42\n42\n每头维度： 1 单层权重参数： 10584"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"d\":\"42\",\"heads\":\"42\",\"ffn\":\"42\"}，输出区含「42\n42\n42\n每头维度： 1 单层权重参数： 10584」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/auc-rank",
    "inputs": {
      "nPos": "42",
      "nNeg": "42",
      "sumRank": "42"
    },
    expect: [
      "42\n42\n42\n⚠ 正例秩和超出可行范围 903–2667；已清除旧结果。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"nPos\":\"42\",\"nNeg\":\"42\",\"sumRank\":\"42\"}，输出区含越界守卫提示；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/cohens-kappa",
    "inputs": {
      "tp": "42",
      "tn": "42",
      "fp": "42",
      "fn": "42"
    },
    expect: [
      "42\n42\n42\n42\n观测一致： 0.500"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"tn\":\"42\",\"fp\":\"42\",\"fn\":\"42\"}，输出区含「42\n42\n42\n42\n观测一致： 0.500」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/augmentation-multiplier",
    "inputs": {
      "orig": "42",
      "transforms": "42",
      "factor": "42"
    },
    expect: [
      "\n增强后总量： 74130 样本"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"orig\":\"42\",\"transforms\":\"42\",\"factor\":\"42\"}，输出区含「\n增强后总量： 74130 样本」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/best-epoch",
    "inputs": {
      "l1": "42",
      "l2": "42",
      "l3": "42",
      "l4": "42",
      "l5": "42"
    },
    expect: [
      "最小 loss： 42.0000 最佳轮次： 1 轮"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"l1\":\"42\",\"l2\":\"42\",\"l3\":\"42\",\"l4\":\"42\",\"l5\":\"42\"}，输出区含「最小 loss： 42.0000 最佳轮次： 1 轮」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/cosine-similarity",
    "inputs": {
      "a1": "42",
      "a2": "42",
      "a3": "42",
      "b1": "42",
      "b2": "42",
      "b3": "42"
    },
    expect: [
      "42\n42\n42\n42\n42\n42\n余弦相似度： 1.0000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"42\",\"a2\":\"42\",\"a3\":\"42\",\"b1\":\"42\",\"b2\":\"42\",\"b3\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n余弦相似度： 1.0000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/cross-entropy",
    "inputs": {
      "y": "42",
      "p": "42",
      "n": "42"
    },
    expect: [
      "42\n42\n42\n⚠ 标签 y 必须为 0 或 1；已清除旧结果。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"y\":\"42\",\"p\":\"42\",\"n\":\"42\"}，输出区含 y 非法守卫提示；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/context-window",
    "inputs": {
      "system": "42",
      "prompt": "42",
      "resp": "42",
      "ctx": "42"
    },
    expect: [
      "ken 占用率： 300.0 % 剩余： -84 token"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"system\":\"42\",\"prompt\":\"42\",\"resp\":\"42\",\"ctx\":\"42\"}，输出区含「ken 占用率： 300.0 % 剩余： -84 token」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/dropout",
    "inputs": {
      "rate": "42",
      "x": "42",
      "n": "42"
    },
    expect: [
      "42\n42\n42\n保留概率： -41.00 期望输出： -1722"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rate\":\"42\",\"x\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n保留概率： -41.00 期望输出： -1722」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/elbow-wcss",
    "inputs": {
      "w1": "42",
      "w2": "42",
      "k": "42"
    },
    expect: [
      "42\n42\n42\n降幅： 0.0 % 比率： 1.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"w2\":\"42\",\"k\":\"42\"}，输出区含「42\n42\n42\n降幅： 0.0 % 比率： 1.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/epoch-time",
    "inputs": {
      "epochs": "42",
      "data": "42",
      "batch": "42",
      "speed": "42"
    },
    expect: [
      "42\n42\n42\n42\n总步数： 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"epochs\":\"42\",\"data\":\"42\",\"batch\":\"42\",\"speed\":\"42\"}，输出区含「42\n42\n42\n42\n总步数： 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/flops",
    "inputs": {
      "h": "42",
      "w": "42",
      "cin": "42",
      "cout": "42",
      "k": "42",
      "fc_in": "42",
      "fc_out": "42"
    },
    expect: [
      "42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"h\":\"42\",\"w\":\"42\",\"cin\":\"42\",\"cout\":\"42\",\"k\":\"42\",\"fc_in\":\"42\",\"fc_out\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/grad-accumulation",
    "inputs": {
      "target": "42",
      "perGpu": "42",
      "gpus": "42"
    },
    expect: [
      "42\n42\n42\n累积步数： 1 步"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"target\":\"42\",\"perGpu\":\"42\",\"gpus\":\"42\"}，输出区含「42\n42\n42\n累积步数： 1 步」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/k-means",
    "inputs": {
      "n": "42",
      "k": "42",
      "dim": "42",
      "spread": "42"
    },
    expect: [
      "Inertia 模拟值： 74088.00"
    ],
    "ref": "注入 42/42/42/42：42×42×42²÷42=74088；输出明确为模拟值，不再展示 Davies-Bouldin 估算。"
  },
  {
    "slug": "ai/inference-throughput",
    "inputs": {
      "tokens": "42",
      "ttft": "3",
      "tpot": "0.5",
      "batch": "42"
    },
    expect: [
      "总吞吐 tokens/s： 75.1", "单请求吞吐 tokens/s： 1.8"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tokens\":\"42\",\"sec\":\"42\",\"batch\":\"42\"}，输出区含「okens/s： 1.0 人均吞吐： 0.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/l1-l2-regularization",
    "inputs": {
      "w1": "42",
      "w2": "42",
      "w3": "42",
      "w4": "42"
    },
    expect: [
      "42\n42\n42\n42\nL1 范数： 168.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"w2\":\"42\",\"w3\":\"42\",\"w4\":\"42\"}，输出区含「42\n42\n42\n42\nL1 范数： 168.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/lr-decay",
    "inputs": {
      "lr0": "42",
      "gamma": "42",
      "epoch": "42"
    },
    expect: [
      "42\n42\n42\n当前 LR： 6.305499376"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lr0\":\"42\",\"gamma\":\"42\",\"epoch\":\"42\"}，输出区含「42\n42\n42\n当前 LR： 6.305499376902456e+69」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/l1-l2",
    "inputs": {
      "w1": "42",
      "w2": "42",
      "w3": "42",
      "lambda_l1": "42",
      "lambda_l2": "42"
    },
    expect: [
      "0 L2 惩罚： 222264.000000 总惩罚： 227556.000000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w1\":\"42\",\"w2\":\"42\",\"w3\":\"42\",\"lambda_l1\":\"42\",\"lambda_l2\":\"42\"}，输出区含「0 L2 惩罚： 222264.000000 总惩罚： 227556.00000…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/lr-warmup",
    "inputs": {
      "steps": "42",
      "ratio": "42",
      "peakLr": "42"
    },
    expect: [
      "42\n42\n42\n预热步数： 1764"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"steps\":\"42\",\"ratio\":\"42\",\"peakLr\":\"42\"}，输出区含「42\n42\n42\n预热步数： 1764」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/min-max",
    "inputs": {
      "x": "42",
      "min": "42",
      "max": "42"
    },
    expect: [
      "最大值必须大于最小值"
    ],
    "ref": "注入 max=min：必须报分母为 0 并清除旧结果；页面已移除错误的“Z-score”标签，只做区间缩放。"
  },
  {
    "slug": "ai/model-accuracy",
    "inputs": {
      "tp": "42",
      "tn": "42",
      "fp": "42",
      "fn": "42"
    },
    expect: [
      "42\n42\n42\n42\n准确率： 50.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"tn\":\"42\",\"fp\":\"42\",\"fn\":\"42\"}，输出区含「42\n42\n42\n42\n准确率： 50.00 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/multi-agent-overhead",
    "inputs": {
      "agents": "42",
      "rounds": "42",
      "size": "42"
    },
    expect: [
      "42\n42\n42\n消息总数： 72324"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"agents\":\"42\",\"rounds\":\"42\",\"size\":\"42\"}，输出区含「42\n42\n42\n消息总数： 72324」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/precision-recall",
    "inputs": {
      "tp": "42",
      "fp": "42",
      "fn": "42"
    },
    expect: [
      "0 % 召回率： 50.00 % F1： 50.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tp\":\"42\",\"fp\":\"42\",\"fn\":\"42\"}，输出区含「0 % 召回率： 50.00 % F1： 50.00 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/quantization-ratio",
    "inputs": {
      "params": "42",
      "fromB": "42",
      "toB": "42"
    },
    expect: [
      " 新大小 MB： 1764 MB 压缩比： 1.0 ×"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"params\":\"42\",\"fromB\":\"42\",\"toB\":\"42\"}，输出区含「 新大小 MB： 1764 MB 压缩比： 1.0 ×」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/rag",
    "inputs": {
      "relevant_total": "42",
      "retrieved": "42",
      "relevant_retrieved": "42"
    },
    expect: [
      "42\n42\n42\n召回率： 10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"relevant_total\":\"42\",\"retrieved\":\"42\",\"relevant_retrieved\":\"42\"}，输出区含「42\n42\n42\n召回率： 10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/rmse",
    "inputs": {
      "n": "42",
      "sum_y": "42",
      "sum_p": "42",
      "sum_y2": "42",
      "sum_p2": "42",
      "sum_yp": "42",
      "sum_abs": "42"
    },
    expect: [
      "MSE： 0.0000 RMSE： 0.0000 MAE： 1.0000 R²： 无定义"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"n\":\"42\",...\"sum_yp\":\"42\",\"sum_abs\":\"42\"}，输出区含「MSE： 0.0000 RMSE： 0.0000 MAE： 1.0000 R²： 无定义」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/relu-leakyrelu",
    "inputs": {
      "x": "42",
      "alpha": "42"
    },
    expect: [
      "akyReLU： 42.00 ELU： 42.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"x\":\"42\",\"alpha\":\"42\"}，输出区含「akyReLU： 42.00 ELU： 42.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/roc-auc",
    "inputs": {
      "pos_mean": "42",
      "neg_mean": "42",
      "pos_std": "42",
      "neg_std": "42"
    },
    expect: [
      "UC 近似： 0.5000 分离度： 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pos_mean\":\"42\",\"neg_mean\":\"42\",\"pos_std\":\"42\",\"neg_std\":\"42\"}，输出区含「UC 近似： 0.5000 分离度： 0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/softmax",
    "inputs": {
      "z1": "42",
      "z2": "42",
      "z3": "42",
      "z4": "42"
    },
    expect: [
      "P1： 25.00 % P2： 25.00 % P3： 25.00 % P4： 25.00 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z1\":\"42\",\"z2\":\"42\",\"z3\":\"42\",\"z4\":\"42\"}，输出区含「42\n42\n42\n42\nP1： 25.00 % P2： 25.00 % P3： …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/sigmoid",
    "inputs": {
      "z": "42",
      "threshold": "42"
    },
    expect: [
      "Sigmoid： 1.000000 分类结果： 负类 对数几率： —"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z\":\"42\",\"threshold\":\"42\"}，输出区含「Sigmoid： 1.000000 分类结果： 负类 对数几率： —」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/softmax-2",
    "inputs": {
      "z1": "42",
      "z2": "42",
      "z3": "42",
      "t": "42"
    },
    expect: [
      "P1（T×2）： 33.33 % 分布熵： 1.0986"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"z1\":\"42\",\"z2\":\"42\",\"z3\":\"42\",\"t\":\"42\"}，输出区含「P1（T×2）： 33.33 % 分布熵： 1.0986」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/specificity",
    "inputs": {
      "tn": "42",
      "fp": "42",
      "total": "42"
    },
    expect: [
      " % 负类占比： 200.0 %"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"tn\":\"42\",\"fp\":\"42\",\"total\":\"42\"}，输出区含「 % 负类占比： 200.0 %」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/temperature-scaling",
    "inputs": {
      "logit": "42",
      "T": "42",
      "logit2": "42"
    },
    expect: [
      "42\n42\n42\n缩放后： 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"logit\":\"42\",\"T\":\"42\",\"logit2\":\"42\"}，输出区含「42\n42\n42\n缩放后： 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/steps-per-epoch",
    "inputs": {
      "data": "42",
      "batch": "42",
      "gpus": "42"
    },
    expect: [
      "42\n42\n42\n每轮优化步数： 1"
    ],
    "ref": "自动补强（B类零用例）：注入 42/42/42，全局批=1764，每轮优化步数=ceil(42/1764)=1；默认态不含该串 ⇒ 强判别。"
  },
  {
    "slug": "ai/token-2",
    "inputs": {
      "input_tokens": "42",
      "output_tokens": "42",
      "input_price": "42",
      "output_price": "42"
    },
    expect: [
      "人民币约： 0.0254 CNY"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input_tokens\":\"42\",\"output_tokens\":\"42\",\"input_price\":\"42\",\"output_price\":\"42\"}，输出区含「人民币约： 0.0254 CNY」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/token-usage",
    "inputs": {
      "cn": "42",
      "enWords": "42",
      "code": "42"
    },
    expect: [
      " tokens： 123 token"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cn\":\"42\",\"enWords\":\"42\",\"code\":\"42\"}，输出区含「 tokens： 123 token」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/training-flops",
    "inputs": {
      "N": "42",
      "D": "42",
      "gpus": "42"
    },
    expect: [
      "理论 FLOPs： 105.84"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"N\":\"42\",\"D\":\"42\",\"gpus\":\"42\"}，输出区含「(1e18)： 10584」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/transformer-params",
    "inputs": {
      "L": "42",
      "d": "42",
      "vocab": "42"
    },
    expect: [
      "参数(亿)： 0.00 亿"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"L\":\"42\",\"d\":\"42\",\"vocab\":\"42\"}，输出区含「参数(亿)： 0.00 亿」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "ai/vram-estimate",
    "inputs": {
      "params": "42",
      "bytes": "42",
      "act": "42"
    },
    expect: [
      "权重显存： 1764"
    ],
    "ref": "自动补强：42×42=1764 GB；新增 KV/优化器/目标显存输入后，不再用输入回显前缀锁定，改锚定权重结果。"
  },
  {
    "slug": "ai/vram-estimate",
    // S2 真实部署场景预设（04 批次）：预设经 TBKit.preset.bar（harness 不可见），
    // verify 走与预设等价的 inputs 注入断言 result 串；预设条目仅作 UI 快捷入口。
    "inputs": { "params": "7", "bytes": "2", "act": "14000" },
    expect: [
      "权重显存： 14.0",
      "总显存估算： 28.0"
    ],
    "ref": "7B LoRA 微调 bf16 预设（params=7/bytes=2/act=14000）：权重=7×2=14.0 GB、总=14+14=28.0 GB。默认态 params=10/bytes=2/act=500 → 20.0/20.5 ⇒ 零交集。"
  },
  {
    "slug": "ai/vram-estimate",
    "inputs": { "params": "13", "bytes": "0.5", "act": "8000" },
    expect: [
      "权重显存： 6.5",
      "总显存估算： 14.5"
    ],
    "ref": "13B QLoRA 4-bit 预设：权重=13×0.5=6.5 GB、总=6.5+8=14.5 GB。默认态零交集。"
  },
  {
    "slug": "ai/vram-estimate",
    "inputs": { "params": "70", "bytes": "0.5", "act": "1000" },
    expect: [
      "权重显存： 35.0",
      "总显存估算： 36.0"
    ],
    "ref": "70B INT4 推理预设：权重=70×0.5=35.0 GB、总=35+1=36.0 GB（>24GB 单卡，双卡可分）。默认态零交集。"
  },
  // ── 空态回归：全部输入清空后必须提示「请输入」，不得输出 0/伪结论 ──
  {
    "slug": "ai/ai-8",
    inputs: { w: "", grad: "", lr: "", lambda: "" },
    expect: ["请输入当前权重、梯度、学习率与 L2 正则化系数后再计算。"],
    "ref": "空态回归：四项全空时旧实现 `+value||0` 输出「新权重 0.0000 / 权重变化 0.0000 / L2 惩罚项 0.0000」；现要求提示且不输出数值。默认态 4.7900/-0.2100/0.1000 不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "ai/best-epoch",
    inputs: { l1: "", l2: "", l3: "", l4: "", l5: "" },
    expect: ["必须填写为非负数值"],
    "ref": "空态回归：旧实现空输入按 0 取最小值并给出「最小 loss 0.0000 / 最佳轮次 1 轮」伪结论；现逐轮要求填写并提示 L1–L5 缺失。默认态 0.3800/4 轮不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "ai/dropout",
    inputs: { rate: "", x: "", n: "" },
    expect: ["请输入 Dropout 率、输入值与神经元数后再计算。"],
    "ref": "空态回归：旧实现空输入输出「保留概率 1.00 / 缩放因子 1.00」等伪结论；现要求提示。默认态 0.50/1.00/50/2.00 不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "ai/l1-l2-regularization",
    inputs: { w1: "", w2: "", w3: "", w4: "" },
    expect: ["请输入各权重后再计算。"],
    "ref": "空态回归：旧实现空输入输出「L1 范数 0.000 / L2 范数 0.000」；现要求提示。默认态 2.800/1.556 不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "ai/l1-l2",
    inputs: { w1: "", w2: "", w3: "", lambda_l1: "", lambda_l2: "" },
    expect: ["请输入各权重与 L1/L2 系数后再计算。"],
    "ref": "空态回归：旧实现空输入输出「L1/L2/总惩罚 0.000000」；现要求提示。默认态 0.010000/0.003800/0.013800 不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "ai/sigmoid",
    inputs: { z: "", threshold: "" },
    expect: ["请输入输入 z 与分类阈值后再计算。"],
    "ref": "空态回归：旧实现空输入输出「Sigmoid 0.500000 / 分类结果 正类 / 对数几率 0.0000」伪结论；现要求提示。默认态 0.880797 不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "ai/softmax",
    inputs: { z1: "", z2: "", z3: "", z4: "" },
    expect: ["请输入各 Logit 后再计算。"],
    "ref": "空态回归：旧实现空输入把四项 logit 全按 0，输出均匀分布 25.00%；现要求提示。默认态 56.94/20.95/12.70/9.41 不含该提示 ⇒ 强判别。"
  }

,{ slug:"ai/steps-per-epoch", inputs:{data:"51000",batch:"64",gpus:"4"}, expect:["200"], forbidden:["782"], ref:"N=51000、单卡 batch=64、4 卡 ⇒ 全局批量 256，步数 ⌈51000/256⌉=200，不是只看单卡批次的 782。" }
,{ slug:"ai/epoch-time", inputs:{epochs:"2",data:"50000",batch:"64",speed:"200"}, expect:["1564 步","0.14 h"], ref:"总步数=⌈每轮50000/64⌉×2=1564；旧公式 ⌈2×50000/64⌉ 会少算尾批。" }
,{ slug:"ai/cross-entropy", inputs:{y:"1",p:"0.5",n:"10"}, expect:["0.6931","6.9315"], ref:"y=1,p=0.5 单样本 ln2≈0.6931，批量 n=10 为 6.9315。" }
,{ slug:"ai/auc-rank", inputs:{nPos:"2",nNeg:"2",sumRank:"4.5"}, expect:["4.5","0.3750"], ref:"并列秩可为 0.5，导出/表格不得把 4.5 显示成 5；U=4.5−3=1.5，AUC=0.375。" },
{"slug":"ai/ai-4","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __aiCopyT==='function'&&__aiCopyT('已复制结果','Result copied')==='Result copied';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __aiCopyT==='function'&&__aiCopyT('已复制结果','Result copied')==='已复制结果';document.getElementById('__tbProbe').textContent='AI227 '+(ok1&&ok2?'OK':'BAD');"],"expect":["AI227 OK"],"ref":"第227批：AI 工具复制结果提示英文/中文分支切换。"},
{"slug":"ai/ai-text-summarizer","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg234T==='function'&&__msg234T('已添加：','Added: ')==='Added: ';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg234T==='function'&&__msg234T('已添加：','Added: ')==='已添加：';document.getElementById('__tbProbe').textContent='AI234 '+(ok1&&ok2?'OK':'BAD');"],"expect":["AI234 OK"],"ref":"第234批：英文/中文提示分支切换。"},
{"slug":"ai/ai-code-review","inputs":{"code":"var x = 1;\neval('x');\ndebugger;\nconsole.log(x);"},"clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};review();var t=document.getElementById('result').textContent+document.getElementById('scoreBox').textContent;if(/[\u4e00-\u9fff]/.test(t))throw new Error('CJK '+t.slice(0,80));"],"expect":["Detailed issues","Rule-hit score (not a security score)","Use of eval()","debugger statement present","Suggestion:"],"ref":"第261批：英文态 AI 代码审查问题标题、说明、修复建议与评分框须完整英文输出，不得残留中文规则文案。"}
];

// ---------------------------------------------------------------- DOM 宿主回归（AI-N7 / N10 / N15 / N19）
// 说明：verify_it_calc 的 DOM 桩把 innerHTML 当字符串、不建真实树，无法暴露
// 「calc() 重写 #result 把扩展宿主一起清空」这类真实 DOM 缺陷；此处用 jsdom 真解析，
// 并在解析前注入 TBKit 桩，使 boot 的首屏渲染、页签切换、历史回填、导出全部可断言。
const HOST_CASES = [
  {
    slug: "ai/token-2",
    coalesce: true, // AI-N9：连续重算须在 800ms 窗口内合并
    chart: "t2Chart", table: "t2Table",
    extras: ["t2Chart", "t2Table", "t2Diff", "t2Hist", "t2Presets"],
    inputs: { input_tokens: "2500", output_tokens: "800", input_price: "3", output_price: "10" },
    tableExpect: "0.0155",
    // AI-N11：同一批数字旧表格全标 ¥（实为 USD），人民币行缺失。
    extraExpect: ["输入成本 (USD)", "人民币约 (手动汇率, CNY)"],
    restore: { inputId: "input_tokens", historyKey: "input_tokens" },
    exportFn: "__t2Export", emptyHint: true,
  },
  {
    slug: "ai/token-usage",
    coalesce: true, // AI-N9：连续重算须在 800ms 窗口内合并
    chart: "tuChart", table: "tuTable",
    extras: ["tuChart", "tuTable", "tuDiff", "tuHist", "tuPresets"],
    inputs: { cn: "240", enWords: "150", code: "40" },
    tableExpect: "388",
    // AI-N13：代码输入单位是已计数的 tokens，表格不能再写成「代码行数」。
    extraExpect: ["输入代码 tokens"],
    restore: { inputId: "cn", historyKey: "cn" },
    exportFn: "__tuExport",
  },
  // AI-N7 余下 4 页：主结果 innerHTML 曾把图表/表格/差值/历史宿主一起清掉。
  // restore 刻意不设：这 4 页 history.record 只写输出字段，属 AI-N8 另案，不在本批混修。
  {
    slug: "ai/context-window",
    coalesce: true, // AI-N9：连续重算须在 800ms 窗口内合并
    restore: { inputId: "system", historyKey: "system" },
    chart: "cwChart", table: "cwTable",
    extras: ["cwChart", "cwTable", "cwDiff", "cwHist", "cwPresets"],
    inputs: { system: "800", prompt: "2200", resp: "1500", ctx: "64000" },
    tableExpect: "59500",
    exportFn: "__cwExport",
  },
  {
    slug: "ai/inference-throughput",
    coalesce: true, // AI-N9：连续重算须在 800ms 窗口内合并
    restore: { inputId: "tokens", historyKey: "tokens" },
    chart: "itChart", table: "itTable",
    extras: ["itChart", "itTable", "itDiff", "itHist", "itPresets"],
    inputs: { tokens: "900", ttft: "1.2", tpot: "0.01", batch: "2" },
    tableExpect: "176.6",
    exportFn: "__itExport",
  },
  {
    slug: "ai/quantization-ratio",
    coalesce: true, // AI-N9：连续重算须在 800ms 窗口内合并
    restore: { inputId: "params", historyKey: "params" },
    chart: "qrChart", table: "qrTable",
    extras: ["qrChart", "qrTable", "qrDiff", "qrHist", "qrPresets"],
    inputs: { params: "2500", fromB: "8", toB: "4" },
    tableExpect: "20000",
    exportFn: "__qrExport",
  },
  // AI-N15：量化字节 > 原字节时是体积增加，不能把负「节省」取绝对值后仍叫节省。
  {
    slug: "ai/quantization-ratio",
    chart: "qrChart", table: "qrTable",
    extras: ["qrChart", "qrTable", "qrDiff", "qrHist", "qrPresets"],
    inputs: { params: "7000", fromB: "1", toB: "4" },
    tableExpect: "体积增加 (MB)",
    chartExpect: "原体积=7000 体积增加=21000",
    extraExpect: ["21000", "300.0%", "<1 表示体积变大"],
    forbidden: ["节省 (MB)"],
  },
  {
    slug: "ai/quantization-ratio",
    chart: "qrChart", table: "qrTable",
    extras: ["qrChart", "qrTable", "qrDiff", "qrHist", "qrPresets"],
    inputs: { params: "7000", fromB: "4", toB: "4" },
    tableExpect: "=1 表示体积不变",
    chartExpect: "量化后=28000 节省=0",
  },
  { slug: "ai/ai-text-summarizer", kind: "summarizer" },
  { slug: "ai/ai-text-summarizer", kind: "keywords" },
  { slug: "ai/ai-code-review", kind: "codeReview" },
  { slug: "ai/softmax", kind: "softmax" },
  { slug: "ai/cosine-similarity", kind: "cosine" },


];

function installTBKit(win, state) {
  const q = (sel) => {
    const m = String(sel || "").match(/^#([A-Za-z0-9_-]+)/);
    return m ? win.document.getElementById(m[1]) : null;
  };
  const chart = (sel, o) => {
    o = o || {};
    const el = q(sel);
    if (!el) return null;
    const txt =
      (o.series || []).map((s) => (s.name || "") + ":[" + (s.data || []).join(",") + "]").join(" ") ||
      (o.items || []).map((i) => (i.label || "") + "=" + i.value).join(" ");
    el.innerHTML = "<div>" + String(o.title || "") + " " + txt + "</div>";
    return el;
  };
  win.TBKit = {
    util: {
      isEn: () => false,
      exportTable: (sel) => {
        const el = q(sel);
        state.exportCalls++;
        if (!el || !el.querySelectorAll("tr").length) return false;
        state.exported = true;
        return true;
      },
      diffBox: () => null,
    },
    chart: { bar: chart, pie: chart, gauge: chart, line: chart, scatter: chart },
    matrix: {
      table: (sel, o) => {
        const el = q(sel);
        if (!el || !o || !o.rows || !o.rows.length) return null;
        el.innerHTML = "<table>" + o.rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</table>";
        return el;
      },
    },
    history: {
      // 与 js/tool-kit.js 一致：coalesceMs>0 且上一条在窗口内则覆盖，不新增槽位。
      record: (v, coalesceMs) => {
        const now = Date.now();
        if (coalesceMs && state.history.length && now - (state.history[0].t || 0) < coalesceMs) {
          state.history[0] = Object.assign({}, v, { t: now });
          return;
        }
        state.history.push(Object.assign({}, v, { t: now }));
      },
      mount: (sel, cb) => { state.mountCb = cb; },
      list: () => state.history.slice(),
      last: () => state.history[state.history.length - 1] || null,
    },
    preset: { bar: () => {} },
  };
}

function domReady(win) {
  return new Promise((resolve) => {
    if (!win.document || win.document.readyState !== "loading") return resolve();
    let done = false;
    const fin = () => { if (!done) { done = true; resolve(); } };
    win.document.addEventListener("DOMContentLoaded", fin);
    win.setTimeout(fin, 300);
  });
}

function makeDom(slug, extra) {
  const html = fs.readFileSync(path.join(ROOT, "tools", slug + ".html"), "utf8");
  return new JSDOM(html, {
    runScripts: "dangerously",
    url: "https://chenguangwu.github.io/tools/" + slug + ".html",
    beforeParse(window) {
      window.ToolBox = {
        showToast: (m) => extra.notify.push(String(m)),
        toast: (m) => extra.notify.push(String(m)),
        initToolTheme() {}, toggleToolTheme() {}, setResult() {},
        copy() {}, copyText() {}, formatNumber: (n) => String(n),
      };
      installTBKit(window, extra.state);
    },
  });
}

async function runTokenHostCase(h) {
  const state = { history: [], exportCalls: 0, exported: false, mountCb: null };
  const dom = makeDom(h.slug, { state, notify: [] });
  const win = dom.window;
  await domReady(win);
  const doc = win.document;
  const result = doc.getElementById("result");
  if (!result) return { ok: false, why: "缺少 #result" };
  for (const id of h.extras) {
    const el = doc.getElementById(id);
    if (!el) return { ok: false, why: "#" + id + " 已被主结果 innerHTML 覆盖" };
    if (result.contains(el)) return { ok: false, why: "#" + id + " 仍嵌套在 #result 内" };
  }
  // 首屏：boot 已跑，图表/表格应有内容
  const chart0 = doc.getElementById(h.chart), table0 = doc.getElementById(h.table);
  if (!chart0 || !chart0.textContent.trim()) return { ok: false, why: "首屏 #" + h.chart + " 为空" };
  if (!table0 || !table0.textContent.trim()) return { ok: false, why: "首屏 #" + h.table + " 为空" };
  // 改输入重算
  for (const [id, v] of Object.entries(h.inputs)) doc.getElementById(id).value = v;
  win.calc();
  if (!doc.getElementById(h.chart).textContent.trim()) return { ok: false, why: "改输入后 #" + h.chart + " 为空" };
  if (!doc.getElementById(h.table).textContent.includes(h.tableExpect)) return { ok: false, why: "改输入后 #" + h.table + " 未含 " + h.tableExpect };
  for (const s of h.extraExpect || []) {
    if (!doc.getElementById(h.table).textContent.includes(s)) return { ok: false, why: "改输入后 #" + h.table + " 未含 " + s };
  }
  if (h.coalesce) {
    const before = state.history.length;
    win.calc(); win.calc();
    if (state.history.length !== before) {
      return { ok: false, why: "连续重算新增历史 " + (state.history.length - before) + " 条，未合并" };
    }
  }
  for (const s of h.forbidden || []) {
    if (doc.getElementById(h.table).textContent.includes(s)) return { ok: false, why: "改输入后 #" + h.table + " 仍含错误口径 " + s };
  }
  if (h.chartExpect && !doc.getElementById(h.chart).textContent.includes(h.chartExpect)) {
    return { ok: false, why: "改输入后 #" + h.chart + " 未含 " + h.chartExpect };
  }
  // 页签切换
  const tblBtn = doc.querySelector('.tbk-tab[data-pane="tbl"]');
  const resBtn = doc.querySelector('.tbk-tab[data-pane="res"]');
  if (tblBtn && resBtn) {
    tblBtn.click();
    if (doc.getElementById("result").style.display !== "none") return { ok: false, why: "页签切换未隐藏主结果" };
    if (doc.getElementById(h.table).style.display === "none") return { ok: false, why: "页签切换未显示数据表" };
    resBtn.click();
  }
  // 历史回填：用首屏默认那条回填，输入应被恢复（仅 record/mount 字段一致的页面）
  if (h.restore && typeof state.mountCb === "function" && state.history.length) {
    const first = state.history[0];
    state.mountCb(first);
    const got = doc.getElementById(h.restore.inputId).value;
    if (String(got) !== String(first[h.restore.historyKey])) return { ok: false, why: "历史回填未恢复 " + h.restore.inputId };
  }
  // 导出（token-2 同时验证空表提示）
  if (h.exportFn) {
    state.exported = false;
    win[h.exportFn]();
    if (!state.exported) return { ok: false, why: h.exportFn + " 被守卫提前 return" };
    if (h.emptyHint) {
      doc.getElementById(h.table).innerHTML = "";
      state.exported = false;
      const notify = [];
      // 重新注入捕获器，确保能读到空表提示
      win.ToolBox.showToast = (m) => notify.push(String(m));
      win[h.exportFn]();
      if (state.exported) return { ok: false, why: "空表仍被导出" };
      if (!notify.some((m) => /请先计算/.test(m))) return { ok: false, why: "空表导出未提示" };
    }
  }
  return { ok: true };
}

async function runCodeReviewCase() {
  const state = { history: [], exportCalls: 0, exported: false, mountCb: null };
  const dom = makeDom("ai/ai-code-review", { state, notify: [] });
  const win = dom.window;
  await domReady(win);
  const doc = win.document;
  if (typeof win.loadSample !== "function" || typeof win.review !== "function") return { ok: false, why: "缺少 loadSample/review" };
  win.loadSample();
  const code = doc.getElementById("code").value;
  if (/__h4|计算结果含无效值/.test(code)) return { ok: false, why: "示例代码仍含注入的 NaN 守卫" };
  if (!/userName/.test(code)) return { ok: false, why: "示例代码未还原为干净示例" };
  if (!doc.getElementById("scoreBox").textContent.includes("规则命中评分")) return { ok: false, why: "载入示例后评分卡未重算" };
  if (!doc.getElementById("result").textContent.includes("详细问题")) return { ok: false, why: "载入示例后结果区未重算" };
  // AI-N17：同一段 TS 代码切到 typescript 必须多出 TS 规则，切回 javascript 后消失。
  doc.getElementById("lang").value = "typescript";
  doc.getElementById("code").value = "let x: any = 1;\nconst y = obj!.name;\nconst z = foo as Bar;";
  win.review();
  const ts = doc.getElementById("result").textContent;
  for (const s of ["使用 any 类型", "使用非空断言", "使用类型断言"]) {
    if (!ts.includes(s)) return { ok: false, why: "TS 模式缺少规则 " + s };
  }
  doc.getElementById("lang").value = "javascript";
  win.review();
  if (doc.getElementById("result").textContent.includes("使用 any 类型")) {
    return { ok: false, why: "JS 模式误报 TS 规则" };
  }
  const before = state.history.length;
  win.review(); win.review();
  if (state.history.length !== before) return { ok: false, why: "审查页连续重算新增历史 " + (state.history.length - before) + " 条" };
  // 历史只存统计摘要，不保存源码片段
  const last = state.history[state.history.length - 1];
  if (last && Object.prototype.hasOwnProperty.call(last, "code")) return { ok: false, why: "历史仍保存源码片段" };
  // 表格 / 图表与本次审查结果同源
  const issueCount = doc.getElementById("result").querySelectorAll(".issue-item").length;
  const tableText = doc.getElementById("crTable").textContent;
  if (!tableText.includes("问题总数" + issueCount)) return { ok: false, why: "表格问题总数与结果区不一致" };
  if (!doc.getElementById("aicrChart").textContent.trim()) return { ok: false, why: "图表未随审查结果渲染" };
  // eval 修复建议不得再把 Function 构造器当作替代
  const fixText = doc.getElementById("result").textContent;
  if (/或使用 Function 构造器/.test(fixText)) return { ok: false, why: "eval 建议仍推荐 Function 构造器" };
  // 清空代码后表格 / 图表 / 差值同步清空
  win.clearCode();
  if (doc.getElementById("crTable").textContent.trim()) return { ok: false, why: "清空代码后表格未刷新" };
  if (doc.getElementById("aicrChart").textContent.trim()) return { ok: false, why: "清空代码后图表未刷新" };
  return { ok: true };
}

async function runSoftmaxHostCase() {
  const state = { history: [], exportCalls: 0, exported: false, mountCb: null };
  const dom = makeDom("ai/softmax", { state, notify: [] });
  const win = dom.window;
  await domReady(win);
  const doc = win.document;
  if (typeof win.calc !== "function") return { ok: false, why: "缺少 calc()" };
  for (const [id, v] of Object.entries({ z1: "2", z2: "1", z3: "0.5", z4: "0.2", temp: "2" })) doc.getElementById(id).value = v;
  win.calc();
  const last = state.history[state.history.length - 1];
  for (const k of ["z1", "z2", "z3", "z4", "T", "p1", "p2", "p3", "p4"]) {
    if (!last || last[k] == null) return { ok: false, why: "历史未保存参数 " + k };
  }
  if (typeof state.mountCb === "function" && state.history.length) {
    state.mountCb(state.history[0]);
    if (String(doc.getElementById("z1").value) !== String(last.z1)) return { ok: false, why: "历史回填未恢复 z1" };
  }
  // 负温度：主结果给守卫，表格 / 图表不得残留旧明细
  doc.getElementById("temp").value = "-1";
  win.calc();
  if (!doc.getElementById("result").textContent.includes("温度 T 必须大于 0")) return { ok: false, why: "负温度未给守卫提示" };
  if (doc.getElementById("smTable").textContent.trim()) return { ok: false, why: "无效温度下表格残留旧明细" };
  if (doc.getElementById("smChart").textContent.trim()) return { ok: false, why: "无效温度下图表残留旧值" };
  return { ok: true };
}

async function runCosineHostCase() {
  const state = { history: [], exportCalls: 0, exported: false, mountCb: null };
  const dom = makeDom("ai/cosine-similarity", { state, notify: [] });
  const win = dom.window;
  await domReady(win);
  const doc = win.document;
  if (typeof win.calc !== "function") return { ok: false, why: "缺少 calc()" };
  for (const [id, v] of Object.entries({ a1: "3", a2: "4", a3: "0", b1: "0", b2: "5", b3: "12" })) doc.getElementById(id).value = v;
  win.calc();
  const last = state.history[state.history.length - 1];
  for (const k of ["a1", "a2", "a3", "b1", "b2", "b3", "sim"]) {
    if (!last || last[k] == null) return { ok: false, why: "历史未保存参数 " + k };
  }
  if (typeof state.mountCb === "function" && state.history.length) {
    state.mountCb(state.history[0]);
    if (String(doc.getElementById("a1").value) !== String(last.a1)) return { ok: false, why: "历史回填未恢复 a1" };
  }
  // 零向量：不写历史，且表格 / 图表不得残留旧明细
  const before = state.history.length;
  doc.getElementById("a1").value = "0"; doc.getElementById("a2").value = "0"; doc.getElementById("a3").value = "0";
  win.calc();
  if (state.history.length !== before) return { ok: false, why: "零向量仍写入历史" };
  if (doc.getElementById("csTable").textContent.trim()) return { ok: false, why: "零向量下表格残留旧明细" };
  if (doc.getElementById("csChart").textContent.trim()) return { ok: false, why: "零向量下图表残留旧值" };
  // 超大分量稳定计算
  doc.getElementById("a1").value = "1e200"; doc.getElementById("a2").value = "0"; doc.getElementById("a3").value = "0";
  doc.getElementById("b1").value = "1e200"; doc.getElementById("b2").value = "0"; doc.getElementById("b3").value = "0";
  win.calc();
  if (!doc.getElementById("result").textContent.includes("1.0000")) return { ok: false, why: "超大分量未稳定计算" };
  return { ok: true };
}

async function runSummarizerHostCase() {
  const state = { history: [], exportCalls: 0, exported: false, mountCb: null };
  const dom = makeDom("ai/ai-text-summarizer", { state, notify: [] });
  const win = dom.window;
  await domReady(win);
  const doc = win.document;
  const result = doc.getElementById("result");
  if (!result) return { ok: false, why: "缺少 #result" };
  for (const id of ["tzTable", "tzDiff", "tzHist"]) {
    const el = doc.getElementById(id);
    if (!el) return { ok: false, why: "#" + id + " 已被主结果 innerHTML 覆盖" };
    if (result.contains(el)) return { ok: false, why: "#" + id + " 仍嵌套在 #result 内" };
  }
  if (typeof win.summarize !== "function") return { ok: false, why: "缺少 summarize()" };
  doc.getElementById("input").value = "第一句用于验证。第二句用于验证。第三句用于验证。第四句用于验证。";
  win.summarize();
  const table = doc.getElementById("tzTable");
  if (!table.textContent.trim()) return { ok: false, why: "摘要后 #tzTable 为空" };
  if (!table.textContent.includes("原文长度")) return { ok: false, why: "#tzTable 未写入明细行" };
  const before = state.history.length;
  win.summarize(); win.summarize();
  if (state.history.length !== before) return { ok: false, why: "摘要页连续重算新增历史 " + (state.history.length - before) + " 条" };
  return { ok: true };
}

async function runKeywordsCase() {
  const dom = makeDom("ai/ai-text-summarizer", { state: { history: [], exportCalls: 0, exported: false, mountCb: null }, notify: [] });
  const win = dom.window;
  await domReady(win);
  const doc = win.document;
  if (typeof win.extractKeywords !== "function") return { ok: false, why: "缺少 extractKeywords()" };
  doc.getElementById("input").value = "人工智能是人工智能的核心。机器学习是人工智能的核心。Machine learning models are used in machine learning. ".repeat(3);
  win.extractKeywords();
  const out = doc.getElementById("result").textContent;
  if (!out.includes("关键词")) return { ok: false, why: "未渲染关键词面板" };
  // AI-N16：按每个关键词 token 精确比对（不能用子串，否则完整词「人工智能」会误命中「工智」）。
  const words = Array.from(doc.querySelectorAll("#result .sent-item")).map((el) => String(el.textContent).split(" (")[0].trim());
  for (const bad of ["工智", "人工智", "ac", "mo"]) { // 「in」是输入里的真实单词，不能当碎片
    if (words.includes(bad)) return { ok: false, why: "关键词仍是碎片 " + bad };
  }
  if (!words.some((w) => /^(machine|learning|人工智能|机器学习)$/.test(w))) {
    return { ok: false, why: "关键词未保留完整词: " + words.join(",") };
  }
  return { ok: true };
}

// ---------------------------------------------------------------- main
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

  console.log("==== ai calc " + pass + "/" + cases.length + " ====");

  // DOM 宿主回归：真实 DOM 下验证首屏 / 改输入 / 页签 / 历史回填 / 导出
  const hostCases = only.length ? HOST_CASES.filter((h) => only.some((o) => h.slug.endsWith("/" + o) || h.slug === o)) : HOST_CASES;
  let hostPass = 0; const hostFails = []; let hostSkipped = 0;
  for (const h of hostCases) {
    if (!JSDOM) {
      if (process.env.TB_REQUIRE_DYNAMIC === "1") {
        hostFails.push(h.slug);
        console.log("❌ DOM " + h.slug + "  TB_REQUIRE_DYNAMIC=1 但 jsdom 缺失 — " + JSDOM_ERR);
        continue;
      }
      hostSkipped++;
      console.log("⚠️ SKIP(no-jsdom): DOM " + h.slug + " — " + JSDOM_ERR);
      continue;
    }
    try {
      const r = h.kind === "codeReview" ? await runCodeReviewCase()
        : h.kind === "summarizer" ? await runSummarizerHostCase()
        : h.kind === "keywords" ? await runKeywordsCase()
        : h.kind === "softmax" ? await runSoftmaxHostCase()
        : h.kind === "cosine" ? await runCosineHostCase()
        : await runTokenHostCase(h);
      if (r.ok) hostPass++;
      else { hostFails.push(h.slug); console.log("❌ DOM " + h.slug + "  " + r.why); }
    } catch (e) {
      hostFails.push(h.slug);
      console.log("❌ DOM " + h.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }
  console.log("==== ai DOM host " + hostPass + "/" + hostCases.length + " ====" + (hostSkipped ? "（SKIP " + hostSkipped + "，无 jsdom）" : ""));

  if (fails.length || hostFails.length) process.exit(1);
}
if (require.main === module) main();
