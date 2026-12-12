#!/usr/bin/env node
/**
 * sports 分类关键计算逻辑独立验证（§4.1.1 收口批次 C）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 用例以运动科学 / 体能计算的确定公式为主，期望值一律由标准公式独立复算得出。
 *
 * 用法：
 *   node scripts/verify_sports_calc.js
 *   node scripts/verify_sports_calc.js tester-1 estimate-tester
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "sports/stats-11", inputs: { data: "张三,88,2\n李四,90" }, expect: ["格式不明确、未纳入统计；示例：张三,88,2"], ref: "数字附注与成绩歧义不得纳入统计。" },
  { slug: "sports/stats-11", inputs: { data: "张三,,2\n李四,90" }, expect: ["格式不明确、未纳入统计；示例：张三,,2"], ref: "空成绩列不得被后续数字补位。" },
  { slug: "sports/stats-11", inputs: { pass: "" }, expect: ["请输入达标线"], ref: "p4j：达标线留空不得被解析函数兜底为 0（否则全员达标、及格率 100%）；明确填 0 才表示全员达标。" },
  { slug: "sports/stats-11", inputs: { data: "甲,90\n乙,90\n丙,80", full: "100", pass: "60" }, expect: ["第1名", "第3名"], ref: "p4j：竞赛并列排名，甲乙同为 90 并列第 1、丙 80 为第 3（1,1,3），不再按数组位置给 1、2、3。" },
  { slug: "sports/stats-11", inputs: { data: "甲,90\n乙,90\n丙,80", full: "100", pass: "60" }, expect: ["排名口径", "竞赛排名（同分同名次、后续跳号"], ref: "成绩统计并列口径：页面须明示采用竞赛排名（1,1,3），不再保留「按次优成绩或抽签」的旧说明。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { rw: "20" }, expect: ["本方全场得分不能少于发球得分"], ref: "全场得分包含发球得分。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { rt: "90", rw: "" }, expect: ["全场总得分不能少于总发球分"], ref: "全场总分包含发球总分。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { rt: "110", rw: "80" }, expect: ["接发球得分不能超过接发球总分"], ref: "接发球得分不能超过剩余分数。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { rt: "-5" }, expect: ["全场总得分需 ≥0"], ref: "全场总分负值须入错误列表并中止，不再视作缺失继续计算。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { ace: "1.5" }, expect: ["ACE 数须为整数"], ref: "ACE 计数项不接受小数。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { total: "10", bpFace: "100", bpSave: "100" }, expect: ["面对破发点数不能超过总发球分"], ref: "p4j：破发点面对数本身也是发球分，不可能超过总发球分；10 个发球分面对 100 个破发点须跨字段拦截并中止，不再计入挽救率。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { total: "100", ace: "8", df: "0", firstIn: "60", p1w: "30", p2w: "20", rt: "140", rw: "50", bpFace: "0", bpSave: "0" },
    expect: ["本场无破发点样本，未评价关键分表现"],
    ref: "破发点面对数为 0 属无关键分样本：综合指数已剔除该项，但建议文案不得再称「关键分能力强/抗压」；现无样本时明确标注未评价关键分。" },
  { slug: "sports/convert-time", inputs: { s: "600", b: "", r: "1200" }, expect: ["请填写游泳、骑车、跑步及换项 T1/T2 秒数"], ref: "缺失分段留空不按 0 计，须提示缺项并清空结果（T1/T2 同样不得静默归零）。" },
  { slug: "sports/convert-time", inputs: { s: "600", b: "1800", r: "1200", t1: "", t2: "60" }, expect: ["请填写游泳、骑车、跑步及换项 T1/T2 秒数"], ref: "F84：T1 留空不得按 0 计入总时长与占比，须提示缺项；显式填 0 仍合法。" },
  { slug: "sports/sports-calculator", inputs: { "conv-pace": "0" }, expect: ["请输入大于 0 的配速"], ref: "F84：配速为 0 属无效输入，清空对侧并给出有效范围提示，不保留旧换算结果。" },

  { slug: "sports/estimate-35", inputs: { intake: "-1" }, expect: ["补液量和排尿量不能为负数"], ref: "负补液量不得生成建议。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { tpm: "-1" }, expect: ["统计数据不能为负数"], ref: "负三分命中数不得生成命中率。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { fgm: "1.5" }, expect: ["单场次数须为非负整数"], ref: "半次投篮命中不得生成命中率；次数字段只接受非负整数。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { ast: "2.5" }, expect: ["单场次数须为非负整数"], ref: "助攻等可选计数字段同样不接受小数。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { ast: "-3" }, expect: ["单场次数须为非负整数"], ref: "负助攻同样拦截，不得参与比赛评分。" },
{ slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { ast: "" }, clicks: ["calc();"], expect: ["请补填 助攻 AST", "缺测不等于 0", "Game Score"], ref: "第423批：助攻留空时暂停 Game Score 并提示缺失项，不得按 0 计算；填 0 仍有效。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { opptrb: "-2" }, expect: ["单场次数须为非负整数"], ref: "负对手篮板同样拦截，不得产生不合理篮板率。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { oreb: "50", dreb: "0", tmtrb: "1", opptrb: "1" }, expect: ["个人总篮板不能超过球队总篮板"], ref: "p4j：个人篮板 50 > 球队总篮板 1 属矛盾数据，原仍算出 2500% 篮板占比；现跨字段拦截并清空篮板面板与明细。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { fgm: "4", fga: "10", tpm: "0", tpa: "0", ftm: "0", fta: "0" },
    expect: ["-6.5 个百分点"], ref: "命中率 0.400 低于基准 0.465，差值须保留负号（-6.5 个百分点、-14.0%），不得取绝对值显示 0.065。默认 8/18=0.444 不命中 -0.065。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { fgm: "" },
    expect: ["请先填写核心统计：投篮命中"], ref: "投篮命中留空判未填写，不按 0 计入命中率/得分/GameScore；旧版空值解析为 0 后仍出 0 命中率与评分。其余核心字段为页面默认值 ⇒ 仅投篮命中缺失。" },
  { slug: "sports/yangmaiboxiaolv", inputs: { vo2: "2800", hr: "160", weight: "0" },
    expect: ["体重须留空或填写大于 0 的有限正值"], ref: "体重填 0 属无效输入，须提示并阻止输出，不得静默省略相对氧脉搏。默认 65 合法不命中。" },
  { slug: "sports/yangmaiboxiaolv", inputs: { vo2: "2800", hr: "160", weight: "" },
    expect: ["17.50"], ref: "体重留空为合法选填：不标错、仍计算氧脉搏，仅省略相对氧脉搏。默认 65 时相对值 0.269；留空态不显示相对值串。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "m", bw: "1", snatch: "100", cj: "130" },
    expect: ["体重须在 30–250 kg 之间"], ref: "体重 1 kg 低于标示范围 30–250，须拦截并停止计算，不得外推 Sinclair 系数。默认 73 合法不命中。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "m", bw: "300", snatch: "100", cj: "130" },
    expect: ["体重须在 30–250 kg 之间"], ref: "体重 300 kg 超出上限 250，须拦截，防止公式外推误差。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "m", bw: "73", snatch: "140", cj: "170", targetBw: "300" },
    expect: ["跨体重预测已关闭"], ref: "目标体重 300 越界，跨体重等效项须关闭并说明，主结果仍可计算。默认 targetBw=81 合法不命中关闭提示。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "f", bw: "59", age: "24", snatch: "95", cj: "118", targetBw: "" },
    expect: ["153.655", "1.3658"], ref: "P5：2017–2020 IWF 官方女子系数 A=0.783497476、b=153.655。独立复算 W=59：x=log10(153.655/59)=0.41569，coef=10^(0.783497476×0.17280)=1.3658；旧误值 0.783494761/153.601 ⇒ coef 1.3655、b 153.601，两锚均可判别。默认男子 73kg ⇒ 不含 153.655/1.3658。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "m", bw: "73", age: "200", snatch: "140", cj: "170" },
    expect: ["年龄须留空或填写 5–100 的整数"], ref: "P5：年龄 200 超出标示 5–100 范围，旧逻辑静默按老将（af 封顶 1.5）出修正分；现须拦截并提示，不输出依赖错误年龄的结论。默认 25 岁合法不命中。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "m", bw: "73", age: "-5", snatch: "140", cj: "170" },
    expect: ["年龄须留空或填写 5–100 的整数"], ref: "P5：负年龄旧逻辑按非老将放行；现属非法输入须拦截提示。默认 25 岁合法不命中。" },
  { slug: "sports/juzhongzongchengji-sinclair-xishu", inputs: { gender: "m", bw: "73", age: "", snatch: "140", cj: "170", targetBw: "100" },
    clicks: ["resetAll();var v=String(document.getElementById('targetBw').value);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='RST '+(v==='81'?'OK':'BAD:'+v);"],
    expect: ["RST OK"], ref: "P5：重置须同时恢复目标体重默认 81 kg；旧 resetAll 遗漏 targetBw，改为 100 kg 后重置仍按 100 计算。探针断言重置后 targetBw=81。" },
  { slug: "sports/baofali-zongtiao-lidingtiaoyuan",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/baofali-zongtiao-lidingtiaoyuan.html','utf8');var ok=h.indexOf('½mv₀²/t')>=0&&h.indexOf('未计入蹬伸阶段质心抬升')>=0&&h.indexOf('简化功率')>=0&&h.indexOf('并非完整蹬伸平均功率')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BAOW '+(ok?'OK':'BAD');"],
    expect: ["BAOW OK"], ref: "纵跳页 P=m·g·h/t=½mv₀²/t 须标注为起跳动能÷蹬伸时间的简化指标，未计入蹬伸阶段质心抬升的功，并非完整蹬伸平均功率。源码守卫断言。" },
  { slug: "sports/jianzhong-tuoshui-buye-kongzhi", inputs: { v0: "0.00000001", v1: "1" }, expect: ["补液量小于 0.001 mL"], ref: "正数小于显示精度时不可误称体重差为零。" },
  // ── 2026-11-09 复核失败第四批重做（逐条从根上修，同批同步用例）──────────
  { slug: "sports/estimate-35", inputs: { pre: "70", post: "70", dur: "60", intake: "500", urine: "0" },
    expect: ["体重未变", "0.00 kg（体重未变）"],
    ref: "第四批 SF-N62：运动前后均 70 kg、饮水 500 mL ⇒ netLoss=0、修正出汗量 500 mL>0。旧逻辑 zone 判「净增重」、明细写「−0.00 kg（净减轻）」自相矛盾。现三分支区分减轻/未变/增重。默认 70/69.2/60/500/0 为「良好」，不含该串 ⇒ 强判别。" },
  { slug: "sports/estimate-35", inputs: { pre: "70", post: "69", dur: "60", intake: "0", urine: "2000" },
    expect: ["实际体重已下降", "修正出汗量为 -1000 ml"],
    ref: "第四批 SF-N62：运动后 69 < 运动前 70，体重确实下降；但排尿 2000 mL 使修正出汗量=1−2=−1 kg≤0，旧提示却称「运动后体重不低于运动前」。现按 post/pre 关系给出准确描述并列出修正量。默认态不含 ⇒ 强判别。" },
  { slug: "sports/estimate-35", inputs: { pre: "72", post: "70.5", dur: "120", intake: "1000", urine: "200" },
    expect: ["估算出汗量占体重比", "不等于净脱水率"],
    ref: "P5 卡片8：原「真实脱水(出汗)率」= 估算汗量÷前体重，把总汗量当成净脱水；现正名为「估算出汗量占体重比」并注明不等于净脱水率。独立复算出汗量=1.5+1−0.2=2.3 kg，占比 3.19%；净脱水率=1.5/72=2.08%，两者分列。" },
  { slug: "sports/estimate-35", inputs: { pre: "70", post: "70", dur: "60", intake: "0", urine: "0" },
    expect: ["修正出汗量约 0 ml", "不能据此判定完全未出汗"],
    ref: "P5 卡片10：前后均 70 kg、补液排尿均 0 ⇒ 模型出汗量恰为 0。旧逻辑 ≤0 一律判「数据不自洽」；现零值走中性提示：可能低于称重法精度，不判定完全未出汗，也不主动给补液建议。负值仍走不自洽分支（见 -1000 ml 用例）。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { total: "100", ace: "8", df: "0", firstIn: "60", p1w: "0", p2w: "8", rt: "140", rw: "8", bpFace: "6", bpSave: "4" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='ACE2 '+(h.indexOf('0.0%</div><div class=\"label\">一发得分率')>=0&&h.indexOf('20.0%</div><div class=\"label\">二发得分率')>=0?'OK':'BAD');"],
    expect: ["ACE2 OK"],
    ref: "第四批 SF-N120：8 个 ACE 全部来自二发（p1w=0、p2w=8）是可能情况。旧校验「一发得分应不少于 ACE」误拦；现按总得分约束 p1w+p2w≥ACE，正常出结果：一发得分率 0.0%、二发得分率 8/40=20.0%。默认 65%/45/18 ⇒ 69.2%/51.4%，不含两锚 ⇒ 强判别。" },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { total: "100", ace: "8", df: "0", firstIn: "60", p1w: "0", p2w: "0", rt: "140", rw: "63", bpFace: "6", bpSave: "4" },
    expect: ["总 ACE 数不能超过一发得分与二发得分之和"],
    ref: "第四批 SF-N120 负向边界：ACE 8 但一发/二发得分合计 0，数据不自洽，须拦截。默认态 ACE 8、总得分 63 合法 ⇒ 不含该错误串 ⇒ 强判别。" },
  { slug: "sports/jianzhong-tuoshui-buye-kongzhi", inputs: { v0: "3", v1: "1.3" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;document.getElementById('__tbProbe').textContent='DOSES '+(h.indexOf('末次 150 mL（共 16 次）')>=0&&h.indexOf('225–300 分钟')>=0?'OK':'BAD');"],
    expect: ["DOSES OK"],
    ref: "第四批 SF-N34：3×1.3×1000 浮点尾数使末次剂量显示 150.00000000000045 mL，现按 0.001 mL 归一；16 次按 15–20 分钟间隔至少需 225–300 分钟，页面明确列出该排程自洽性提示并声明须专业确认，不再与「2 小时内补齐」并置。默认 2/1.5 ⇒ 12 次、165–220 分钟 ⇒ 两锚均不命中 ⇒ 强判别。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { fgm: "10", fga: "10", tpm: "0", tpa: "10", ftm: "0", fta: "0" },
    expect: ["两分命中（总命中−三分命中）"],
    ref: "第四批 SF-N35：三分出手已占全部 10 次出手，却仍有 10 个两分命中，旧守卫放行并输出 FG%=TS%=1.000「顶级高效」。现补 fgm−tpm > fga−tpa 拦截并明确文案。默认 8/18/2/6 合法 ⇒ 不含错误串 ⇒ 强判别。" },
  { slug: "sports/stats-11", inputs: { data: "张 三,88,2次测试\n李四,90" },
    expect: ["平均分： 89.00"],
    ref: "第四批 SF-N75：末尾附注「2次测试」被 parseFloat 当作成绩 2、姓名拼成「张 三 88」。现只认完整数字字段取 88 ⇒ 平均 (88+90)/2=89.00（旧实现 (2+90)/2=46.00）。默认 张三,88 ⇒ 88.00，不含 89.00 ⇒ 强判别。" },
  { slug: "sports/stats-11", inputs: { data: "007,缺考\n张三,88" },
    expect: ["格式不明确、未纳入统计；示例：007,缺考"],
    ref: "第四批 SF-N75：数字姓名 007 被旧实现 parseFloat 当成绩 7 且姓名为空，静默纳入统计。现成绩字段须位于第 2 列及之后，该行判歧义并提示人工核对、不纳入统计。默认态无 badRows ⇒ 强判别。" },
  // ── 力量 / 1RM ──────────────────────────────────────────────
  {
    slug: "sports/tester-1",
    inputs: { bw: "70", reps: "10", move: "pullup", added: "0" }, // pullup → load = 体重 + 附加负重(0) = 70
    expect: ["93.3", "1.33"],
    ref: "Epley = 70×(1+10/30)=93.3 kg；相对力量 = 93.3/70 = 1.33（页面 toFixed(1)/toFixed(2)）",
  },
  { slug: "sports/tester-1", inputs: { bw: "70", reps: "1", move: "pullup", added: "0" },
    expect: ["实测 1RM（kg）", "70.0", "单次力竭：实测负荷即 1RM"],
    ref: "力竭 1 次时本次负荷就是实测 1RM：Epley/Brzycki 不再上调（旧口径两式均值 ≈71.2 kg 高估）；卡片标注「实测 1RM」，相对力量 = 70/70 = 1.00。" },

  // ── 最大摄氧量 ──────────────────────────────────────────────
  {
    slug: "sports/estimate-tester",
    inputs: { method: "0", distance: "3000" }, // method 0 = Cooper 12 分钟跑
    expect: ["55.8", "优秀 体能等级"],
    ref: "去默认化：Cooper VO2max = (3000−504.9)/44.73 = 55.75 → 55.8 ml/kg/min，等级跨到「优秀」。默认 2400 → 42.4（一般）。注意「优秀」二字在页面静态参考标准表里已出现，单独用会被默认态命中，必须与「体能等级」绑成连续串",
  },
  { slug: "sports/estimate-tester", inputs: { method: "0", distance: "3000", age: "250", weight: "-10" }, expect: ["年龄须为 5–100 岁之间的整数"], ref: "p4j：年龄 250 越界、体重 -10 负值；原代码 ||25/||70 兜底会产生负最大心率与负摄氧量，现年龄守卫先拦截并中止。" },

  // ── 心率储备（Karvonen）────────────────────────────────────
  {
    slug: "sports/calc-heart-rate-1",
    inputs: { age: "45", restHr: "60", formula: "fox" }, // fox: 220−age
    expect: ["175 最大心率", "115 储备心率", "118–175"],
    ref: "去默认化：最大心率 = 220−45 = 175 bpm；储备心率 HRR = 175−60 = 115；Karvonen 区间 = 60+115×[0.5,1] = 118–175 bpm。默认 age 30 → 190 / 130 / 125–190。注意页面另有 maxHr 输入框（默认 190）在 fox 公式下不参与计算，其回显值不可作 expect",
  },
  // ── SF-N21/N22 心率区间：静息≥最大 / 缺最大心率 拦截（C 批修复）──
  { slug: "sports/calc-heart-rate-1", inputs: { age: "120", restHr: "120", formula: "fox" },
    expect: ["静息心率必须低于最大心率（100 bpm）"],
    ref: "SF-N21：Fox 220−120=100=最大心率，静息 120≥100 → HRR=−20、区间上下界倒挂（热身 110–108）。现 rest>=mx 拦截提示并 return。默认 age30/60 正常出区间 ⇒ 该串仅越界态出现、零逃生。" },
  { slug: "sports/calc-heart-rate-1", inputs: { age: "30", restHr: "60", formula: "manual", maxHr: "" },
    expect: ["请选择或输入有效的最大心率"],
    ref: "SF-N22：手动模式清空 maxHr → hrMax 返回 0，原分支仅清 summary、旧区间残留。现同步清空 zones 并提示。默认田中/60 正常出区间 ⇒ 该串仅缺参态出现、零逃生。" },

  // ── 氧脉搏 ──────────────────────────────────────────────────
  {
    slug: "sports/yangmaiboxiaolv",
    inputs: { vo2: "2800", hr: "160" }, // phase 默认 '' → a-vO2diff 0.05
    expect: ["17.50", "0.269", "2.80"],
    ref: "去默认化：氧脉搏 O₂pulse = 2800/160 = 17.50 ml/beat；相对氧脉搏 = 17.5/65 = 0.269 ml/beat/kg；VO₂ = 2.80 L/min。默认 3200/180 → 17.78 / 0.274 / 3.20",
  },
  // ── SF-N124 峰值男女阈值对齐（V 批修复）──
  { slug: "sports/yangmaiboxiaolv", inputs: { vo2: "2880", hr: "160", phase: "peak", gender: "male", weight: "65" }, // O2pulse=18.00，峰值男
    expect: ["18.00"],
    ref: "SF-N124：峰值男优秀阈值 20→16、女 16→13（对齐说明「男16~20/女13~16 为优秀」）。O2pulse=2880/160=18.00，峰值男→优秀（旧实现 18<20 判良好）。注：默认峰值 17.78 亦为优秀，判别器 A/B 均现「氧脉搏评级：优秀」属盲区，阈值改动以源码 220-231 行直接断言 + 本例数值锁定；expect 仅取 18.00（不在默认 17.78 中），不塞逃生 expect。" },
  // ── SF-N125 安静/亚极量阈值分离（V 批修复）──
  { slug: "sports/yangmaiboxiaolv", inputs: { vo2: "168", hr: "48", phase: "rest", gender: "male", weight: "65" }, // O2pulse=3.50，安静状态
    expect: ["3.50", "氧脉搏分档：中等(演示)"],
    ref: "SF-N125 + 本批去临床化：安静状态阈值独立为 4/3/2.5；O2pulse=168/48=3.50，安静状态→中等(演示)。本批起分档标签改为「氧脉搏分档：X(演示)」并标注教学对照、非临床标准；默认峰值 17.78→优秀(演示)，故「中等(演示)」零逃生（A 有且 B 无）。" },

  // ── 骑行齿比 ────────────────────────────────────────────────
  {
    slug: "sports/calculator-calc-9",
    inputs: { chainring: "52", cog: "13", circ: "2.105", cadence: "90", targetSpeed: "30" },
    expect: ["4.00 齿比", "8.42", "45.5", "105.5"],
    ref: "去默认化：齿比 = 52/13 = 4.00；每圈距离 = 2.105×4 = 8.42 m；90rpm 速度 = 8.42×90×60/1000 = 45.5 km/h；齿轮英寸 = 8.42/0.0254/π ≈ 105.5。默认 50/11 → 4.55 / 9.57 / 51.7 / 119.9",
  },
  { slug: "sports/calculator-calc-9", inputs: { chainring: "52", cog: "13", circ: "2.105", cadence: "-90" },
    expect: ["踏频须为非负值"], ref: "负踏频不得输出负速度。" },
  { slug: "sports/calculator-calc-9", inputs: { chainring: "52", cog: "13", circ: "2.105", targetSpeed: "-5" },
    expect: ["目标速度须大于 0"], ref: "负目标速度须报错，不再仅显示横线当作缺失。" },
  { slug: "sports/calculator-calc-9", inputs: { chainring: "52.5", cog: "13", circ: "2.105" },
    expect: ["正整数齿数"], ref: "牙盘/飞轮齿数不接受小数。" },

  // ── 坡度百分比 ──────────────────────────────────────────────
  {
    slug: "sports/calc-angle-slope",
    inputs: { v1: "20", v2: "100" }, // 垂直落差 20 m / 水平距离 100 m
    expect: ["1 : 5.00", "20.00%", "11.31°"],
    ref: "去默认化：比值 = 1 : 100÷20 = 1 : 5.00；百分比坡度 = 20÷100×100 = 20.00%；"
       + "坡度角 = atan(0.2)×180/π = 11.3099° → 11.31°。默认 10/100 → 1 : 10.00 / 10.00% / 5.71°，三条均不命中",
  },

  // ── 游泳 SWOLF ──────────────────────────────────────────────
  {
    slug: "sports/swimming-stroke-efficiency",
    inputs: { "pool-length": "25", "stroke-count": "16", "swim-time": "42", "stroke-type": "freestyle" }, // 页面真实 id 带连字符
    expect: ["58.0", "1.56", "22.9", "35.71"],
    ref: "去默认化：**标准 SWOLF = 划次 + 时间 = 16 + 42 = 58.0**（BATCH54 已修掉原式「划次 + 时间/5」的量纲错）；DPS = 25/16 = 1.56 m；SR = 16/42×60 = 22.9 次/分；速度 = 25/42×60 = 35.71 m/min。默认 20/30 → 50.0 / 1.25 / 40.0 / 50.00",
  },
  // ── SF-N29 50m 池按每 25m 折算（÷2）评级（C 批修复）──
  { slug: "sports/swimming-stroke-efficiency", inputs: { "pool-length": "50", "stroke-count": "20", "swim-time": "30", "stroke-type": "freestyle" },
    expect: ["效率指数 - 精英水平"],
    ref: "SF-N29：50m 池 SWOLF=20+30=50，原固定 −12 → 38（优秀），按每 25m 折算 50/2=25 → 精英水平。默认 25m 20/30 → 效率指数 - 良好 ⇒ 该串仅 50m 折算态出现、零逃生。效率条位置（style.left）由 scripts/_verify_sports_batch_c.mjs 运行期断言（blob 不采集样式）。" },

  // ── SF-N68/N74/N75 弓步位移上限、成绩与达标线校验、含空格姓名（I 批修复）──
  { slug: "sports/speed-6", inputs: { lunge: "0.3", foot: "3", time: "0.5" },
    expect: ["前脚位移不得超过弓步距离"],
    ref: "SF-N68：弓步 0.3 m、前脚位移 3 m ⇒ 原实现给出「前脚速度 6.00 m/s（> 峰值 1.20）」「占比 1000%」「身体伸展 −2.70 m」。现 `readInputs` 增加 `f<=l` 校验并标红 `#foot`。默认 1.5/0.9 合法 ⇒ 零逃生。" },
  { slug: "sports/stats-11", inputs: { data: "张三,150" },
    expect: ["以下成绩超出 0–100 范围"],
    ref: "SF-N74（成绩越界）：满分 100 却录入 150，原实现输出「得分率 150.00%」且判「优秀」。现逐行校验 `0<=sc<=full`，越界停算并列出前 5 条。默认 张三,88 合法 ⇒ 零逃生。" },
  { slug: "sports/stats-11", inputs: { pass: "150" },
    expect: ["达标线须在 0–100 之间"],
    ref: "SF-N74（达标线越界）：达标线 150 > 满分 100，原实现判全部「未达标」、及格率 0.00%。现校验 `0<=pass<=full` 并停算。默认 pass=60 ⇒ 零逃生。" },
  { slug: "sports/stats-11", inputs: { data: "张 三,88\n李四,90\n王五,70" },
    expect: ["张 三 88"],
    ref: "SF-N75：姓名含空格时原按空格切分导致成绩落到第 3 列、parseFloat 为 NaN ⇒ 整行静默丢弃。现取「最后一个可转数字字段」作成绩、其余拼回姓名。注入「张 三,88」⇒ 明细表出现「张 三 88」；默认「张三,88」（无空格）不含该串 ⇒ 零逃生。" },
  { slug: "sports/stats-11", inputs: { data: "张 三,88,备注" },
    expect: ["张 三 88"],
    ref: "SF-N75 复核重做：末尾附注「备注」为非数字字段，旧实现只取最后一列 ⇒ parseFloat('备注')=NaN ⇒ 整行判「无法解析」丢弃 88。现从末尾向前找「最后一个可转数字字段」(88) 作成绩、其余拼回姓名 ⇒ 明细出现「张 三 88」。默认「张三,88」不含该串 ⇒ 零逃生。" },

  // ── SF-N58/N59/N63/N64 心率储备校验、tan 奇点、无氧阈缺项、Epley 次数上限（H 批修复）──
  { slug: "sports/sports-calculator", inputs: { "hrr-age": "80", "hrr-rest": "170" },
    expect: ["静息心率须 ≥30 且低于最大心率"],
    ref: "SF-N58：原校验写成 `restHR >= age+100`，只在年龄 60 时等价于「静息<最大」；80 岁/静息 170 因 170<180 被判合法 ⇒ maxHR 140、HRR −30、靶心率 155–152 bpm（下限高于上限且超最大心率）。现直接比 `220−age`，命中「静息心率须 ≥30 且低于最大心率」。默认 42 岁/42 静息正常出区间 ⇒ 零逃生。" },
  { slug: "sports/sports-calculator", inputs: { "slope-deg": "90" },
    expect: ["角度须在 0–63.4° 之间"],
    ref: "SF-N59：tan(90°) 奇点，原式输出 1.63e18% 并标「黑道（专家）」；input max 也由 90 收紧为 89。注入 90（绕过 max 属性）命中提示并清空百分比框。默认未填角度 ⇒ 零逃生。" },
  { slug: "sports/sports-calculator", inputs: { "slope-pct": "-50" },
    expect: ["坡度百分比需在 0–200% 之间"],
    ref: "p4j：原百分比方向接受负值，-50% 转成约 -26.6° 却被 pct<25 标为绿道初级；现负百分比与角度方向守卫一致，越界即提示、清空角度框且不评级。默认未填 ⇒ 零逃生。" },
  { slug: "sports/detector-14", inputs: { hr3: "" },
    expect: ["请填写全部 5 级强度下的心率"],
    ref: "SF-N63（缺项分支）：原 `+value||0` 把空框变 0 参与增量计算，拐点会定位到错误级别。现 5 级必须全为有效正数。注入空 hr3 命中提示；默认 5 项齐全且**等增量**（100/120/140/160/180）走「无法判定」分支（该分支文案与默认态同形，不宜作 expect，避免逃生，已由移交文件记录实测 blob）。" },
  { slug: "sports/convert-47", inputs: { w: "100", r: "100" },
    expect: ["次数超出 Epley 公式适用范围"],
    ref: "SF-N64：Epley 仅适用 1–10 次，原式对任意次数直接算（100kg×100 次给出 433.3 kg、强度 23.1%）。现 r>10 停算提示，Brzycki 对照同步收紧到 ≤12 次。默认 8 次正常出换算链 ⇒ 零逃生。" },

  // ── SF-N56/N57/N60/N61/N62/N66 量纲、适用范围与录入校验（G 批修复）──
  { slug: "sports/sports-calculator", inputs: { "cyc-chainring": "50", "cyc-cassette": "11", "cyc-wheel": "2096", "cyc-cadence": "91" },
    expect: ["119.4\" 齿轮英寸（轮周长换算直径）"],
    ref: "SF-N56：齿轮英寸 = 齿比 × 车轮直径(inch) = (50/11) × (2096÷π÷25.4) = 4.545 × 26.27 = 119.4\"；原式 wheel/25.4 把「周长」当「直径」⇒ 375.1\"，固定放大 π 倍。默认 48/16 组合不含 119.4 ⇒ 零逃生。" },
  { slug: "sports/sports-calculator", inputs: { "orm-weight": "80", "orm-reps": "36" },
    expect: ["⚠ 次数超出公式适用范围（1RM 估算建议 1–10 次，最多 12 次）"],
    ref: "SF-N57：原 Brzycki 放行到 36 次（分母 37−36=1）⇒ 80kg×36 次给出 2880 kg；37 次时两条公式皆 null，百分比表按 null 相乘全部 0.0 kg 且无报错。现次数 >12 直接停算提示、不生成负荷表。默认 8 次正常出表 ⇒ 零逃生。" },
  { slug: "sports/sports-calculator", inputs: { "cyc-chainring": "50.9", "cyc-cassette": "11", "cyc-wheel": "2096", "cyc-cadence": "90" },
    expect: ["牙盘/飞轮齿数须为正整数"],
    ref: "本卡：齿数语义为整数，50.9 齿不得被 parseInt 截断成 50 后静默计算；拦截并提示齿数须为正整数。默认 50/11 整数不命中。" },
  { slug: "sports/sports-calculator", inputs: { "orm-weight": "80", "orm-reps": "2.9" },
    expect: ["重复次数须为正整数"],
    ref: "本卡：重复次数语义为整数，2.9 次不得被 parseInt 截断成 2；拦截提示次数须为正整数。默认 8 次整数不命中。" },
  { slug: "sports/calc-62", inputs: { ip: "7.9" },
    expect: ["⚠ 投球局数格式无效（当前「7.9」）"],
    ref: "SF-N60：局数小数位只能是 .0/.1/.2（出局数 0/1/2）。原 parseIP 只取小数首位 ⇒ 7.9 被折算成 10 局、ERA 由 88.04 错为 67.50。现格式校验失败即标红停算投手指标。默认 IP=180.0 合法 ⇒ 零逃生。" },
  { slug: "sports/calc-62", inputs: { b2: "200" },
    expect: ["⚠ 二垒打+三垒打+本垒打合计 227 已超过安打数 150"],
    ref: "SF-N61：二垒打 200 + 三垒打 5 + 本垒打 22 = 227 > 安打 150。原实现把单打截为 0 后仍按长打计 TB/SLG，出现 TB 615 > 安打 150 的矛盾数据。现校验 `b2+b3+hr<=h`，违反即停算提示。默认 35+5+22=62 ≤150 ⇒ 零逃生。" },
  { slug: "sports/estimate-35", inputs: { pre: "70", post: "75" },
    expect: ["⚠ 运动后体重（75 kg）不低于运动前（70 kg）"],
    ref: "SF-N62：运动后 75 > 运动前 70 ⇒ 扣除补液 500ml、排尿 0 后出汗量 −4500 ml。原实现输出负出汗率 −4.50 L/h、「建议补液 −4500 ml」，且负脱水率恒落「良好/注意」档。现 ≤0 直接停算提示。默认 70/69.2 正常 ⇒ 零逃生。" },
  { slug: "sports/estimate-35", inputs: { pre: "70", post: "72", dur: "60", intake: "3000", urine: "0" },
    expect: ["净增重"],
    ref: "SF-N62 复核重做：运动前 70 / 运动后 72 / 饮水 3000ml / 排尿 0 / 60min ⇒ 出汗量 = 70−72+3−0 = +1kg（>0 绕过旧 ≤0 守卫），但净体重差 −2kg ⇒ 净脱水率 −2.86%。原逻辑 dehyPct(−2.86)<3 误判「注意/轻微脱水」并给每小时补液建议；现 netLoss≤0 改判「净增重」、去除误导补水建议。默认 70/69.2/60/500/0 正常出表 ⇒ 零逃生。" },
  { slug: "sports/analysis-19", inputs: { data: "1,Attack,Success\n2,Attack,Win\n3,Defense,Failure\n4,Defense,Lost" },
    expect: ["进攻： 2 次，成功 2", "防守： 2 次，成功 0"],
    ref: "本卡：英文枚举 Attack/Defense、Success/Win/Failure/Lost 须可解析；进攻 2 次全成功、防守 2 次全失败。复核失败补：英文示例用 Fail，失败枚举原只有 failure，现 fail/failed 纳入并同步支持范围说明。" },
  { slug: "sports/analysis-19", inputs: { data: "1,进攻,未成功\n2,进攻,成功\n3,进攻,成功\n4,防守,未成功\n5,防守,成功" },
    expect: ["进攻： 3 次，成功 2 ，成功率 66.67%"],
    ref: "SF-N66：五回合中两处「未成功」不得计成功。原式 `indexOf(\"成\")>=0` 会把未成功判成功（进攻/防守成功率均虚高到 100%）。现先判否定词（失败/失/未/不/否/错/×）再判成功 ⇒ 进攻 3 次仅 2 次成功 = 66.67%、防守 2 次仅 1 次 = 50.00%；表头行另由「回合号须为数字」跳过。默认示例数据（成功/失败/成功）进攻恰为 2 次 1 成功 50.00%，与 3 行版重合，故改用 5 行 66.67% 锚点 ⇒ 零逃生。" },
  { slug: "sports/analysis-19", inputs: { data: "1,防守,成功\n2,防守,失败" },
    expect: ["进攻： 0 次，成功 0 ，成功率 无样本", "样本不足，暂不综合评价"],
    ref: "仅有防守样本时，进攻维度显示「无样本」，不得按 0% 记为进攻失败，也不给「进攻效率待提升」结论。" },

  // ── SF-N49/N54 相对提升基准、径向标准差口径（F 批修复）──
  { slug: "sports/rouren-qianqu-cequ-jinbu", inputs: { v0: "-5", v1: "3" },
    expect: ["160.00% 相对提升", "显著改善 进步评级"],
    ref: "SF-N49：前测 −5（够不到脚尖的常见负值）→ 后测 3，进步 8.00 cm。原式 `A>0?(B-A)/A*100:0` 在前测 ≤0 时恒给 0.00%，把 8 cm 的大进步抹平；现以 |前测| 为基准：(3−(−5))÷5×100 = 160.00%。同时补「进步评级」（原页承诺「换算进步幅度与评级」但无评级）：进步 8 cm ≥5 ⇒ 显著改善。默认 5/9 ⇒ 80.00% / 有改善，两串均不命中 ⇒ 零逃生。" },
  { slug: "sports/shejiansanbubanjing", inputs: { data: "1,0\n3,0\n5,0" },
    expect: ["0.94 径向标准差 σ"],
    ref: "SF-N54：三点 (1,0)(3,0)(5,0) ⇒ 质心 (3,0)，d=[2,0,2]、平均半径 1.333。原式 σ=√(Σd²/n)=√(8/3)=1.63（把到质心的均方根半径当作径向标准差）；真径向标准差 √(Σ(d−1.333)²/n)=0.94。默认坐标集不同，不含 0.94 ⇒ 零逃生。" },

  // ── SF-N37/N38 睡袋推荐余量与首屏高亮（E 批修复）──
  { slug: "sports/sleeping-bag-rating", inputs: { "temp-slider": "-40", "temp-input": "-40", "sleeper-type": "normal" },
    expect: ["无满足目标温标的系列", "最暖参考款（不满足）", "参考型号详情（不满足目标温标）"],
    ref: "本卡：环境 −40℃、普通型目标 −43℃，无型号下限 ≤ −43℃ ⇒ 不得再标「推荐睡袋/推荐详情」，只给最暖参考款与差距；旧版回退款仍标推荐睡袋并给保温余量。" },
  { slug: "sports/sleeping-bag-rating", inputs: { "temp-slider": "-2", "temp-input": "-2", "sleeper-type": "normal" },
    expect: ["-5°C 目标下限温度 (含3°C余量)", "+3°C 保温余量（环境 − 下限温度）"],
    ref: "SF-N37：普通型原取 targetTemp=temp（零余量），与页内「下限温度低于环境 3-5°C」自相矛盾（5°C 环境推荐下限 5°C 的 +10°C 夏季）。现预留 3°C：环境 −2 ⇒ 目标 −5，推荐 0°C 三季加强（下限 −5 ≤ −5），余量 = −2−(−5) = +3°C。默认 5°C ⇒ 目标 2、推荐 +5°C 三季、余量 +5，两串均不命中 ⇒ 零逃生。首屏参考表高亮一致性（style 内联样式）blob 采不到，由 scripts/_verify_sports_batch_e.mjs 运行期断言。" },

  // ── SF-N31/N34/N35 硬校验拦截（D 批修复）──
  { slug: "sports/xuerusuanyuzhiceding", inputs: { data: "120,3.2\n150,3.6\n170,4.5" },
    expect: ["⚠ 检测到 OBLA 心率（159 bpm）不高于 LT 心率（163 bpm）"],
    ref: "SF-N31：基线乳酸 3.2 偏高 ⇒ ltTarget=基线+1.0=4.2，LT 交点 150+(4.2−3.6)/(4.5−3.6)×20=163.3→163；OBLA(4.0) 交点 150+(4.0−3.6)/0.9×20=158.9→159 ⇒ 159≤163 区间上下界倒挂（Z2 上限 163 > Z3 上限 159）。现停算提示并 return。默认数据 120/1.2…178/6.5 基线 1.2 ⇒ LT 150、OBLA 170 正常，不含该串，零逃生。" },
  { slug: "sports/xuerusuanyuzhiceding", inputs: { data: "120,4.5\n140,5.2\n160,6.0" },
    expect: ["测点血乳酸均已高于 4.0mmol/L，缺少阈值以下基线测点", "测点均已高于阈值，缺少阈值以下基线，无候选交点", "不建议据此再补更高强度点"],
    ref: "全部测点乳酸均 >4.0，无 4.0 以下基线点可插值；旧版统称「数据未达 4mmol/L」方向相反。现区分全高于/全低于/未跨越三种情形，全高于提示缺低强度测点。" },
  { slug: "sports/jianzhong-tuoshui-buye-kongzhi", inputs: { v0: "2", v1: "0" },
    expect: ["⚠ 补液系数需在合理范围（>0 且 ≤3"],
    ref: "SF-N34：补液系数填 0 ⇒ 原式补液量 = 体重差×0 = 0.00 L、分次 0 mL，即「减重 2 kg 却建议补 0 水」，误导性输出。现 B≤0 或 B>3（>3 会给出 6L 级荒唐量）拦截提示并 return。默认 v0=2/v1=1.5 ⇒ 3.00 L 正常出结果，不含该串，零逃生。" },
  { slug: "sports/lanqiumingzhonglv-lanbanxiaolv", inputs: { fgm: "2", tpm: "5" },
    expect: ["⚠ 命中数不能大于对应出手数"],
    ref: "SF-N35：三分命中 5 > 投篮命中 2 ⇒ 原页照算 3P%=5/6=.833、FG%=2/18=.111，出现「三分命中率高于总命中率」的物理不可能数据且仍给评级。现守卫补齐为 fgm>fga||tpm>tpa||ftm>fta||tpm>fgm||tpa>fga||ftm>fta，任一成立即拦截提示并清空后续面板。默认 fgm8/tpm2 合法，不含该串，零逃生。" },

  // ── 出汗率 ──────────────────────────────────────────────────
  {
    slug: "sports/estimate-35",
    inputs: { pre: "75", post: "73.5", dur: "90", intake: "750", urine: "200" },
    expect: ["2050", "1.37", "2.00%", "23 ml/min"],
    ref: "去默认化：体重差 −1.50 kg，实际出汗量 = 1500 + 750(补液) − 200(排尿) = 2050 ml；出汗率 = 2.05 kg / 1.5 h = 1.37 L/h（23 ml/min）；净脱水率 = 1.5/75 = 2.00%。默认 70/69.2/60/500/0 → 1300 ml、1.30 L/h（22 ml/min）、1.14%",
  },
  {
    "slug": "sports/stats-11",
    "inputs": {
      "data": "陈一,92\n陈二,78\n陈三,55\n陈四,84\n陈五,66",
      "full": "100",
      "pass": "60"
    },
    "expect": [
      "平均分： 75.00",
      "及格率： 80.00%",
      "最高分： 92"
    ],
    "ref": "总分=92+78+55+84+66=375，平均=375/5=75.00；中位数=78.00；≥60 者4人 → 及格率80.00%；最高92（陈一）、最低55（陈三）；等级分布优秀1/良好1/及格2/不及格1（独立复算；默认 张三88、李四72、王五95、赵六61 → 平均79.00、及格率100.00%，注入失败即不命中）"
  },

{
  "slug": "sports/analysis-19",
  "inputs": {
    "data": "1,进攻,成功\n2,防守,成功\n3,防守,失败\n4,进攻,成功\n5,进攻,失败\n6,防守,成功\n7,进攻,成功\n8,防守,成功"
  },
  "expect": [
    "进攻成功率： 75.00%",
    "攻防转换： 5 次",
    "综合成功： 6/8"
  ],
  "ref": "进攻4成功3=75.00%、防守4成功3=75.00%；类型切换 5 次；综合 6/8=75.00%（默认 3 回合 50.00%/100.00%/66.67% 避开）"
},
{
  "slug": "sports/analysis-19",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/analysis-19.html','utf8');var ok=h.indexOf('attack|atk|offense')>=0&&h.indexOf('success|win|yes')>=0&&h.indexOf('failure|fail|failed')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='A19ENUM '+(ok?'OK':'BAD');"],
  "expect": ["A19ENUM OK"],
  "ref": "解析器兼容 Attack/Defense 与 Success/Failure 等英文枚举及大小写空白变体，中文兼容保留。源码守卫断言；中英混合输入真机复核。"
},
{
  "slug": "sports/pingpangqiu-xiangchi-faqiu-defen",
  "inputs": {
    "v0": "12",
    "v1": "7"
  },
  "expect": [
    "相持 12 得 / 7 失，发球 5 得 / 4 失",
    "60.7% 总得分率"
  ],
  "ref": "页面口径为 v0=相持得分、v1=相持失分（v2/v3 发球得分/失分，v4/v5 关键分得分/总数）：注入 v0=12、v1=7 后，明细回显「相持 12 得 / 7 失，发球 5 得 / 4 失」，总得分率=(12+5)/(12+7+5+4)=17/28=60.7%；默认 8/7 组合得 54.2%，不重合。"
},

{
  "slug": "sports/rouren-qianqu-cequ-jinbu",
  "inputs": {
    "v0": "3",
    "v1": "12"
  },
  "expect": [
    "9.00",
    "300.00%",
    "7.50"
  ],
  "ref": "柔韧进步=后-前=12-3=9.00；相对提升=9/3×100=300.00%；平均=7.50（默认 5/9 得 4.00/80.00%/7.00，注入失败即不命中）"
},
{
  "slug": "sports/jianzhong-tuoshui-buye-kongzhi",
  "inputs": {
    "v0": "3",
    "v1": "1.3"
  },
  "expect": [
    "3.90 L",
    "末次 150 mL（共 16 次）",
    "3900 mL"
  ],
  "ref": "补液量=体重差×系数=3×1.3=3.90 L；SF-N34 起分次卡改为按单次 250 mL 折算次数：ceil(3900/250)=16 次，末次剂量=总量−15×250=150 mL，保证各次之和=总量（原固定「250 mL×16 次」=4000 mL 与总量矛盾）；总毫升=3900（默认 2/1.5 得 3.00 L、12 次，注入失败即不命中）"
},
  {
    "slug": "sports/jianzhong-tuoshui-buye-kongzhi",
    "inputs": { "v0": "-1", "v1": "1.5" },
    "expect": ["⚠ 减重体重差须为正数"],
    "ref": "SF-N34 复核重做：负体重差 −1 旧实现算出负补液量（−1×1.5×1000=−1500 mL）仍输出。现 A≤0 直接拦截提示「减重体重差须为正数」。默认 v0=2 ⇒ 正常出结果，不含该串，零逃生。"
  },
  {
    "slug": "sports/jianzhong-tuoshui-buye-kongzhi",
    "inputs": { "v0": "0", "v1": "1.5" },
    "expect": ["无需额外补液安排"],
    "ref": "SF-N34 复核重做：体重差为 0 时旧实现仍输出「0.00 L」+「250 mL × 1 次」饮水安排。现总量≤0 提示「无需额外补液安排」且不生成分次表。默认 v0=2 ⇒ 正常出结果，不含该串，零逃生。"
  },
{
  "slug": "sports/baofali-zongtiao-lidingtiaoyuan",
  "inputs": {
    "v0": "4",
    "v1": "9.8",
    "v2": "80",
    "v3": "0.3"
  },
  "expect": [
    "0.816 m",
    "2133.3 W",
    "26.7 W/kg"
  ],
  "ref": "纵跳高度 h=v0²/(2g)=16/19.6=0.816 m；蹬伸功率 P=m·g·h/t=80×9.8×0.816/0.3≈2133.3 W；相对功率=2133.3/80≈26.7 W/kg（默认 3/9.8/70/0.25 得 0.459 m/1260.0 W/18.0 W/kg，注入失败即不命中）"
},
{
  "slug": "sports/lingmin-zhefanpao-chengji",
  "inputs": {
    "v0": "25",
    "v1": "12"
  },
  "expect": [
    "2.08 m/s",
    "7.50",
    "4.80 s/10m"
  ],
  "ref": "平均速度=距离/用时=25/12=2.08 m/s；km/h=7.50；配速=12/25×10=4.80 s/10m（默认 10/15 得 0.67 m/s/2.40/15.00 s/10m，注入失败即不命中）"
},
  {
    "slug": "sports/jixianwei-kuai-man-leixingtuice",
    "inputs": { "v0": "200", "v1": "6" },
    "expect": ["33.33", "均衡型"],
    "ref": "力耐比=200/6=33.33；倾向=均衡型（默认240/5=48.00→快肌主导；swapValues 240/5→5/240 输出慢肌/有氧耐力训练，注入失败均不命中 33.33/均衡型）"
  },
  {
    "slug": "sports/dianjiezhi-diushi-buchong",
    "inputs": { "v0": "2.0", "v1": "50" },
    "expect": ["2300 mg", "5.85 g", "2.00 L", "出汗量（本次输入）"],
    "ref": "第7批：钠丢失=2.0×50×23=2300mg；食盐=2300/393=5.85g；出汗量 2.00 L 仅作本次输入回显，不再按 1.5 倍折算补液量、也不再标「补液参考上限」。默认 1.5/40 ⇒ 1380mg/3.51g/1.50L，注入失败即不命中。"
  },
  {
    "slug": "sports/hongxibao-xieyang-shiyingxing",
    "inputs": { "v0": "1200", "v1": "4" },
    "expect": ["7.2", "3.8 g/L", "中等"],
    "ref": "携氧指数=1.2×4×1.5=7.2；Hb=1.2×4×0.8=3.8g/L；7.2≥5中等（默认2500/4→15.0/8.0/显著，注入失败即不命中）"
  },
  {
    "slug": "sports/pingheng-biyandanjiao-shichang",
    "inputs": { "v0": "5", "v1": "60" },
    "expect": ["4.0", "1.25", "平衡良好"],
    "ref": "常模=(70-60)×0.4=4.0；比=5/4.0=1.25<1.5→平衡良好（默认30/40→12.0/2.50/平衡优秀；swap 30/40→40/30→16.0/2.50/平衡优秀；注入失败均不命中 4.0/1.25/平衡良好）"
  },
  {
    "slug": "sports/rehab-motion",
    "inputs": { "v0": "60", "v1": "15", "v2": "3", "v3": "3", "v4": "0" },
    "expect": ["2700 kg·次", "8100 kg·次", "2970 kg·次"],
    "ref": "单次负荷=体重×次数×组数=60×15×3=2700 kg·次；周负荷=2700×3=8100 kg·次；下周参考=2700×1.1=2970 kg·次（默认 70/12/3/3/0 得 2520/7560/2772，注入失败即不命中）"
  },
  // ── 最大累积氧亏 MAOD（BATCH54：时长输入单位为「秒」，原代码直接当代分钟用 → 虚高 60 倍）──
  {
    slug: "sports/tester-8",
    inputs: { vo2max: "60", weight: "80", duration: "180", avgVo2: "40", restVo2: "3.5" },
    expect: [ "4.8 累积氧亏" ], // 「良好」是页内静态参考表的固有文案，不能作 expect（逃生项）
    ref: "时长 180 秒 = 3 分钟；需氧=60×80×3÷1000=14.40 L；摄氧=40×80×3÷1000=9.60 L；"
       + "氧亏=4.80 L；MAOD=4.80÷80×1000=60.0 ml/kg（≥55 判良好）。"
       + "修复前因未换算分钟，同样输入会算出 864 L 与 3600 ml/kg",
  },

  // ── SWOLF 效率指数（BATCH54：原式写成 划次+秒/5 → 20+6=26 误判精英）──
  {
    slug: "sports/swimming-stroke-efficiency",
    inputs: { "pool-length": "50", "stroke-count": "36", "swim-time": "40", "stroke-type": "freestyle" },
    expect: ["76.0"],
    ref: "SWOLF 标准定义 = 划次 + 用时(秒) = 36+40 = 76.0（显示原始值）；评级按每 25m 折算 76/2=38 → 优秀（SF-N29 起由原固定 −12 改为 ÷2）；"
       + "修复前的 /5 会算出 36+8=44.0，并把本例误判为精英",
  },
  {
    slug: "sports/swimming-stroke-efficiency",
    inputs: { "stroke-count": "20.9", "swim-time": "30", "stroke-type": "freestyle" },
    expect: ["划水次数须为 1–100 的正整数"],
    ref: "P5 卡片27：划次 20.9 旧被 parseInt 静默截成 20，SWOLF 按 20 算；现整串正整数校验拦截，不截断。默认 20 整数态不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/swimming-stroke-efficiency",
    inputs: { "stroke-count": "101", "swim-time": "30", "stroke-type": "freestyle" },
    expect: ["划水次数须为 1–100 的正整数"],
    ref: "P5 卡片26：划次 101 超出页面标示上限 100，旧只查 >0 仍出 SWOLF 与评级；现越界拦截。合法 1–100 整数不出现该提示。"
  },
  {
    slug: "sports/swimming-stroke-efficiency",
    inputs: { "stroke-count": "20", "swim-time": "601", "stroke-type": "freestyle" },
    expect: ["游泳时间须为 1–600 秒"],
    ref: "P5 卡片26：时间 601s 超出标示上限 600，旧只查 >0 仍出结果；现越界拦截。默认 30s 不命中 ⇒ 零逃生。"
  },

  // ── 举重 Sinclair 体重级别（BATCH54：边界原用 < ，73.00 kg 被抬到 81kg 级；
  //    SF-N92：巴黎周期男子级别缺 89kg / 102kg 两级，88 kg 原被误判 96kg 级）──
  {
    slug: "sports/juzhongzongchengji-sinclair-xishu",
    inputs: { gender: "m", bw: "88", snatch: "100", cj: "130" },
    expect: ["1.168", "268.7", "89kg"],
    ref: "Sinclair 系数=10^(0.7519·(log10(88/175.508))²)=10^(0.7519×0.089940)=1.1684→1.168；"
       + "总成绩 230×1.1684=268.73→268.7 kg；巴黎周期男子级别为 55/61/67/73/81/89/96/102/109/+109，88 kg 属 89kg 级（修复前级别表缺 89/102 两级 ⇒ 误判 96kg 级）。默认 73 kg ⇒ 73kg 级，该串不命中。",
  },
  {
    slug: "sports/juzhongzongchengji-sinclair-xishu",
    inputs: { gender: "m", bw: "101", snatch: "120", cj: "150" },
    expect: ["102kg"],
    ref: "SF-N92 补位验证：巴黎周期男子 102kg 级区间为 (96, 102]，101 kg 应判 102kg 级（修复前该级缺失 ⇒ 判 109kg 级）。默认 73 kg、以及 88 kg 用例均不含该串 ⇒ 强判别。",
  },
  {
    slug: "sports/juzhongzongchengji-sinclair-xishu",
    inputs: { gender: "m", bw: "73", snatch: "140", cj: "170", targetBw: "95" },
    expect: ["等效总成绩 ≈ 352.4 kg"],
    ref: "SF-N95：总成绩 310 kg、coef(73)=1.2857 ⇒ Sinclair 总成绩 398.57；目标体重 95 kg 的 coef=1.1309 ⇒ 等效 398.57÷1.1309=352.4 kg。默认 targetBw=81 ⇒ 327.9 kg，该串不命中 ⇒ 判别靶点落在「目标体重」输入上。",
  },
  {
    slug: "sports/juzhongzongchengji-sinclair-xishu",
    inputs: { gender: "f", bw: "60", snatch: "80", cj: "100", targetBw: "" },
    expect: ["跨体重预测已关闭"],
    ref: "SF-N95：目标体重留空 ⇒ 走关闭分支并说明原因，不输出等效值；默认 targetBw=81 有值 ⇒ 走计算分支，该串不命中。",
  },
  {
    slug: "sports/juzhongzongchengji-sinclair-xishu",
    inputs: { gender: "m", bw: "88", age: "40", snatch: "140", cj: "170", targetBw: "88" },
    expect: ["等效总成绩 ≈ 310.0 kg"],
    ref: "SF-N95 复核重做：40 岁老将、体重 88、抓 140/挺 170（总成绩 310）、目标体重同 88。旧实现以「老将修正总成绩」为基数只除目标端 Sinclair 系数，遗漏目标端年龄系数，得 320.1 kg；现跨体重等效以非老将 Sinclair 总成绩为基数（保持同等相对实力、同年龄比较），逆运算在目标=原体重时精确还原 310.0 kg。默认 targetBw=81（≠88）不含该串 ⇒ 零逃生。",
  },


  // ── 1RM 推算（Epley / Brzycki）──────────────────────────────
  {
    slug: "sports/convert-47",
    inputs: { w: "120", r: "3" },
    expect: ["132.0", "90.9", "291.0", "118.8"],
    ref: "Epley=120×(1+3/30)=132.00 kg；强度=120/132=90.9%；折合 132×2.2046=291.0 lb；90% 1RM=118.8 kg",
  },

  // ── 加速过程动力学 ──────────────────────────────────────────
  {
    slug: "sports/speed-5",
    inputs: { v0: "5", v1: "15", t: "2", m: "80" },
    expect: ["5.00", "400.0", "20.00", "8000.0"],
    ref: "a=(15−5)/2=5.00 m/s²；F=80×5=400.0 N；s=(5+15)/2×2=20.00 m；"
       + "ΔKE=0.5×80×(225−25)=8000.0 J；平均功率=8000/2=4000.0 W",
  },

  // ── 赛事满意度（问卷样本为 0 时不得输出 NaN）─────────────────
  {
    slug: "sports/assessor-csat",
    inputs: { total: "0", attend: "0" },
    expect: ["⚠ 总参与/观赛人数需 ≥1"],
    ref: "SF-N84：总人数填 0。原实现 `+value||1` 兜底成 1，到场 4200 时到场率 420000%、判「达标」。现总人数 <1 直接停算提示。默认 5000 不命中 ⇒ 零逃生。",
  },
  {
    slug: "sports/assessor-csat",
    inputs: { total: "5000", attend: "6000" },
    expect: ["⚠ 实际到场 6000 人不能大于总参与人数 5000 人"],
    ref: "SF-N84（到场>总人数）：到场 6000 超总人数 5000，原实现得 120% 到场率。现校验 attend<=total 并回显两侧值。默认 5000/4200 不命中 ⇒ 零逃生。",
  },
  {
    slug: "sports/assessor-csat",
    inputs: { satisfied: "0", neutral: "0", dissatisfied: "0",
              promoters: "0", passives: "0", detractors: "0" },
    expect: ["无有效问卷", "无有效样本", "缺测指标：CSAT 问卷、NPS 样本"],
    ref: "CSAT=满意/(满意+一般+不满意) 与 NPS 分母均为 0 ⇒ 修复前输出 NaN% / NaN；应给出无有效样本提示。缺测时综合建议不得再据零值判「满意度不足/推荐值偏低」，须标注缺测指标、不生成负面或总体结论。默认 3800/300/100 与 3200/800/200 均非零 ⇒ 三条均不命中。",
  },

  // ── Cooper 12 分钟跑（每分钟摄氧量原为 vo2max/3.5 且单位标 ml）──
  {
    slug: "sports/estimate-tester",
    inputs: { method: "0", distance: "3000", weight: "70" },
    expect: ["55.8", "3.90"],
    ref: "Cooper：VO2max=(3000−504.9)/44.73=55.782→55.8 ml/kg/min；"
       + "绝对每分钟摄氧量=55.782×70÷1000=3.90 L/min（修复前显示 16 ml，那是 VO2max÷3.5 的 MET 倍数）",
  },

  // ── 动作技术稳定性（变异系数） ──────────────────────────────
  {
    slug: "sports/rater-motion",
    inputs: { n: "5", r1: "10", r2: "12", r3: "11", r4: "9", r5: "14", unit: "0" },
    expect: ["15.36%", "11.200", "1.720"],
    ref: "去默认化：注入 10/12/11/9/14 ⇒ sum=56、avg=11.2；偏差平方和 = 1.44+0.64+0.04+4.84+7.84 = 14.80；"
       + "总体方差 = 14.80/5 = 2.96 ⇒ SD = 1.720465 ⇒ 页面 toFixed(3) 为 1.720；CV = 1.720465/11.2×100 = 15.3602% ⇒ 15.36%，"
       + "CV>10 ⇒ 等级「不稳定」。默认态为 10.5/10.3/10.7/10.2/10.6 ⇒ CV=1.77%、avg=10.460、SD=0.185，三条锚全部失配。"
       + "（n>8 会被页面夹到 8，本例 n=5 未触发该分支。）",
  },

  // ── 无氧阈心率检测 ──────────────────────────────────────────
  {
    slug: "sports/detector-14",
    inputs: { hr1: "110", hr2: "135", hr3: "150", hr4: "165", hr5: "180", age: "28", rhr: "55" },
    expect: ["57% 最大心率百分比", "40% 储备心率百分比", "192 百分比分母(bpm)"],
    ref: "第826批：5 级心率须严格递增（原用例 150→138→125 会被新增校验拦下）。age=28 ⇒ 估算最大心率 192，实测最高 180 ⇒ 统一分母 192。"
       + "相邻差 = [25, 15, 15, 15]，首个最大差 25 出现在 i=0 ⇒ 疑似拐点起始心率 110。"
       + "%最大心率 = round(110/192×100)=57；Karvonen% = round((110−55)/(192−55)×100)=40。默认态 maxHr=190、atHr=100、53%、31%，三条锚全部失配。",
  },

  // ── 排球技术环节加权评分 ────────────────────────────────────
  {
    slug: "sports/rater-34",
    inputs: { receive: "25", receiveOk: "20", spike: "20", spikeOk: "14", serve: "16", serveOk: "10", block: "10", blockOk: "6" },
    expect: ["综合评分70分", "80% 一传到位率", "24.0"],
    ref: "去默认化：一传 20/25 = 80%、扣球 14/20 = 70%、发球 round(10/16×100)=63%、拦网 6/10 = 60%；"
       + "加权 = 80×0.3 + 70×0.3 + 63×0.2 + 60×0.2 = 24+21+12.6+12 = 69.6 ⇒ Math.round = 70 ⇒ 等级「良好」。"
       + "一传加权分 = 80×0.3 = 24.0。默认态为 14/20、9/15、3/10、2/5 ⇒ 70/60/30/40 ⇒ 综合 53（一般）。"
       + "注意：expect 不得写「综合评分/100 70」——「综合评分/100」是页面参数说明区的静态文案，"
       + "与其拼数字会与默认态渲染结果产生歧义（已实测该锚在默认态命中 ⇒ 逃生项）。",
  },
  {
    slug: "sports/rater-34",
    inputs: { receive: "20", receiveOk: "20", spike: "15", spikeOk: "9", serve: "10", serveOk: "1", block: "12", blockOk: "2" },
    expect: ["发球直接得分率不足，需加强发球攻击性"],
    ref: "第7批：发球直接得分 1/10 = 10% < 20% ⇒ 触发偏弱建议，文案按直接得分口径表述。默认态 3/10 = 30% 不触发 ⇒ 零逃生。"
  },
  {
    slug: "sports/rater-34",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/rater-34.html','utf8');var bad=src.indexOf('发球得分/有效次数')>=0;var ok=!bad&&src.indexOf('发球直接得分次数')>=0&&src.indexOf('ace')>=0;document.getElementById('res').innerHTML+='<div>R34G '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["R34G OK"],
    ref: "第7批：旧标签「发球得分/有效次数」混用直接得分与有效发球两种口径。现源码统一为发球直接得分次数（ace、对手无法接起的失分），有效发球另作统计不混入本项；旧混口径标签不得残留。"
  },

  // ── 马术评分（四维均分 − 罚分×0.5） ──────────────────────────
  {
    slug: "sports/rater-36",
    inputs: { type: "0", g1: "9", g2: "8", g3: "7", g4: "9", penalty: "4" },
    expect: ["6.3 最终得分/10", "8.3 原始得分", "合格 评级"],
    ref: "去默认化：rawScore = (9+8+7+9)/4 = 8.25 ⇒ toFixed(1) 为 8.3；finalScore = 8.25 − 4×0.5 = 6.25 ⇒ toFixed(1) 为 6.3；"
       + "6.3 ≥ 6 ⇒ 等级「合格」。默认态下四个评分维为 <select>，无 selected 选项时页面读到空串 ⇒ +'' = 0，"
       + "penalty=0 ⇒ 原始 0.0、最终 0.0、等级「不合格」，三条锚全部失配。",
  },
  { slug: "sports/rater-36", inputs: { type: "1", g1: "10", g2: "10", g3: "10", g4: "10", penalty: "-10" }, expect: ["罚分须为 0–100 的整数"], ref: "p4j：负罚分原被 `||0` 兜底后反向加分，四维全 10 得 15/10 仍评优秀；现负/空/小数罚分一律拦截并清空评级与复制结果。" },

  // ── 控球率与传球成功率对比 ──────────────────────────────────
  {
    slug: "sports/stats-8",
    inputs: { matchMin: "80", possMin: "35", passTotal: "500", passOk: "440", oppTotal: "400", oppOk: "320" },
    expect: ["本方控球率： 43.75%", "本方传球成功率： 88.00%", "传球成功率差值： +8.00"],
    ref: "去默认化：本方控球率 = 35/80×100 = 43.75%；对手 = 100−43.75 = 56.25%；本方传球率 = 440/500×100 = 88.00%；"
       + "对手 = 320/400×100 = 80.00%；差值 = 88.00−80.00 = +8.00（本方占优）；每分钟传球 = 500/80 = 6.25；"
       + "全场合计 = (440+320)/(500+400) = 760/900 = 84.44%。默认态 90/52/480,408/320,240 ⇒ 57.78% / 85.00% / 75.00% / +10.00 / 5.33 / 81.00，三条锚全部失配。",
  },

  // ── 网球发球效率指数 ────────────────────────────────────────
  {
    slug: "sports/wangqiudefenlvfenxi",
    inputs: { total: "120", ace: "14", df: "6", firstIn: "72", p1w: "58", p2w: "20", rt: "160", rw: "78", bpFace: "10", bpSave: "8" },
    expect: ["73.0 发球效率指数", "11.7% ACE 率", "80% 破发点挽救率", "69.4% 一发得分率"],
    ref: "去默认化：ACE 率 = 14/120×100 = 11.6667 ⇒ 11.7%；双误率 = 6/120×100 = 5.0%；破发点挽救率 = 8/10×100 = 80%；"
       + "aceNorm = min(11.6667/12×100, 100) = 97.2222；dfNorm = max(0, 100 − 5.0/8×100) = 37.5；"
       + "效率 = 0.40×72 + 0.30×80 + 0.15×97.2222 + 0.15×37.5 = 28.8+24+14.58333+5.625 = 73.00833 ⇒ 73.0（≥60 ⇒ 良好）。"
       + "默认态 100/8/4/65/6/4 ⇒ ACE 8.0%、双误 4.0%、挽救 67、效率 63.5，三条锚全部失配。"
       + "「发球表现：良好」不可作锚——默认态 63.5 同样落在 ≥60 区间，等级文案与输入无关。",
  },
  {
    slug: "sports/wangqiudefenlvfenxi",
    inputs: {},
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/sports/wangqiudefenlvfenxi.html','utf8');var ok=src.indexOf('p1w:iv.p1w')>=0&&src.indexOf('p2w:iv.p2w')>=0&&src.indexOf('rt:iv.rt')>=0&&src.indexOf('h.p1w==null')>=0&&src.indexOf(\"getElementById('p1w')\")>=0&&src.indexOf(\"getElementById('rt')\")>=0;document.getElementById('__tbProbe').textContent='TNHIST '+(ok?'OK':'BAD');"],
    expect: ["TNHIST OK"],
    ref: "本卡：历史须保存并恢复一发得分/二发得分/全场总得分/本方得分四字段；旧记录缺字段时不覆盖当前输入。"
  },
  {
    slug: "sports/wangqiudefenlvfenxi",
    inputs: { total: "100", ace: "8", df: "4", firstIn: "65", p1w: "45", p2w: "18", rt: "140", rw: "63", bpFace: "0", bpSave: "0" },
    expect: [
      "— 破发点挽救率",
      "已从综合指数中剔除"
    ],
    ref: "SF-N121 专项：破发点面对 0（bf=0）时原逻辑记 100% 白送 30 分；修复后 bpSaveRate=null 显示「—」并从综合指数剔除、其余权重归一（效率=(0.40×65+0.15×66.7+0.15×50)/0.70=62.1，默认态 bf=6 含挽救率不出现「—」与「剔除」文案）。两条均依赖 bf=0 注入、默认态不含 ⇒ 强判别、零逃生。"
  },
  { slug: "sports/wangqiudefenlvfenxi", inputs: { total: "100", ace: "8", df: "4", firstIn: "60", p1w: "0", p2w: "40", rt: "140", rw: "-1", bpFace: "6", bpSave: "4" },
    expect: ["二发得分不能超过二发球数减去双误数"],
    ref: "SF-N120 第四批重做后同步：ACE 不再全部强行计入一发得分，旧 expect「一发得分应不少于 ACE 数」已失效。本例仍应拦截其余两处越界：① 二发得分 40 > 二发球数(40)−双误(4)=36；② 本方得分 −1。取依赖注入的错误串作锚，默认 100/8/4/65/45/18/140/63 不含 ⇒ 强判别。" },
  {
    slug: "sports/convert-time",
    inputs: { s: "600", b: "1800", r: "1200" },
    expect: ["合计 3600 秒", "三项平均 1200.00 秒/项"],
    ref: '去默认化：total=s+b+r=600+1800+1200=3600，三项平均 3600/3=1200.00，极差 1800-600=1200。默认态 1200/3600/2400=>7200，锚「合计 3600 秒」「三项平均 1200.00 秒/项」全失配，注入态命中即非恒输出（双态实证）。'
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "900", b: "2700", r: "1500" },
    expect: ["合计 5100 秒", "三项平均 1700.00 秒/项"],
    ref: '去默认化：total=900+2700+1500=5100，三项平均 5100/3=1700.00，极差 2700-900=1800。默认态 7200 不命中，锚依赖注入值。'
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "300", b: "900", r: "600" },
    expect: ["合计 1800 秒", "三项平均 600.00 秒/项"],
    ref: '去默认化：total=300+900+600=1800，三项平均 1800/3=600.00，极差 900-300=600。默认态 7200 不命中。'
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "1500", b: "4500", r: "3000" },
    expect: ["合计 9000 秒", "三项平均 3000.00 秒/项"],
    ref: '去默认化：total=1500+4500+3000=9000，三项平均 9000/3=3000.00，极差 4500-1500=3000。默认态 7200 不命中。'
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "45", b: "100", r: "30" },
    expect: ["合计 175 秒", "三项平均 58.33 秒/项"],
    ref: '去默认化：total=45+100+30=175，三项平均 175/3=58.3333=>58.33，极差 100-30=70。含小值验证边界，默认态 7200 不命中。'
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "0.4", b: "0.4", r: "0.4", t1: "0.4", t2: "0.4" },
    expect: ["共 0 秒", "无法计算各段及换项占比"],
    ref: "本卡：五段各 0.4 秒先四舍五入为整秒 0，合计 0 秒；总时长为 0 时不再输出 0.0% 分段占比，改为提示无法计算占比。"
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "1234", b: "5678", r: "9012" },
    expect: ["合计 15924 秒", "三项平均 5308.00 秒/项"],
    ref: '去默认化：total=1234+5678+9012=15924，三项平均 15924/3=5308.00，极差 9012-1234=7778。非整比输入验证，默认态 7200 不命中。'
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "1200", b: "3600", r: "2400", t1: "90", t2: "60" },
    expect: ["换项合计 T1+T2 = 2分30秒（占全程 2.0%"],
    ref: "SF-N89 复核重做：换项合计 90+60=150 秒 ⇒ fmt(150)='2分30秒'；旧实现额外拼接 ' 秒' 致出现「2分30秒 秒」双单位。现换项行直接接 fmt 输出、不再重复 '秒' ⇒ '换项合计 T1+T2 = 2分30秒（占全程 2.0%…'。默认 t1=t2=0 ⇒ 0分0秒，不含 '2分30秒' ⇒ 零逃生。",
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V0" },
    expect: ["难度等级指数: 8 / 31", "YDS 5.10a"],
    ref: '注入 V0：匹配 GRADE_TABLE 中 vgrade=V0 行（level 8）；难度说明落入门档（≤7 为初学者，8 属进阶），对应 YDS=5.10a、法式=5a、英式=5a、UIAA=V+。默认态为 V8（level 23、专家档、YDS 5.13d、UIAA IX），两条锚均不命中。'
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V1" },
    expect: ["5.10c / 5.10d"],
    ref: "本卡：V1 同时映射 5.10c（level 10）与 5.10d（level 11）两行，旧版只取首行遗漏 5.10d；现收集全部对应并以范围展示。"
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V2" },
    expect: ["难度等级指数: 12 / 31", "YDS 5.11a"],
    ref: '注入 V2：匹配 vgrade=V2 行（level 12，进阶档）；对应 YDS=5.11a、法式=6a、英式=6a、UIAA=VII-。默认态 V8（level 23）不命中。'
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V5" },
    expect: ["难度等级指数: 18 / 31", "YDS 5.12c"],
    ref: '注入 V5：匹配 vgrade=V5 行（level 18，高级档，≤20）；对应 YDS=5.12c、法式=7a、英式=7a、UIAA=VIII。默认态 V8（level 23）不命中。'
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V9" },
    expect: ["难度等级指数: 24 / 31", "YDS 5.14a"],
    ref: '注入 V9：匹配 vgrade=V9 行（level 24，专家档，≤26）；对应 YDS=5.14a、法式=8a、英式=8a、UIAA=IX+。默认态 V8（level 23）不命中。'
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V12" },
    expect: ["难度等级指数: 27 / 31", "YDS 5.14d"],
    ref: '注入 V12：匹配 vgrade=V12 行（level 27，>26 落精英/世界级档）；对应 YDS=5.14d、法式=8b+、英式=8b、UIAA=X。默认态 V8（level 23）不命中。'
  },
  {
    slug: "sports/climbing-grade-converter",
    inputs: { "grade-input": "V15" },
    expect: ["难度等级指数: 30 / 31", "YDS 5.15c"],
    ref: '注入 V15：匹配 vgrade=V15 行（level 30，精英/世界级档）；对应 YDS=5.15c、法式=9a、英式=9a、UIAA=XI。默认态 V8（level 23）不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "200", height: "180" },
    expect: ["柔韧指数 = 111.11"],
    ref: '去默认化：柔韧指数 = kick/height×100 = 200/180×100 = 111.11。默认态 kick=120/height=170 ⇒ 70.59，不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "90", height: "160" },
    expect: ["柔韧指数 = 56.25"],
    ref: '去默认化：柔韧指数 = 90/160×100 = 56.25。默认态 70.59 不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "150", height: "170" },
    expect: ["柔韧指数 = 88.24"],
    ref: '去默认化：柔韧指数 = 150/170×100 = 88.24。默认态 70.59 不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "130", height: "200" },
    expect: ["柔韧指数 = 65.00"],
    ref: '去默认化：柔韧指数 = 130/200×100 = 65.00。默认态 70.59 不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "210", height: "190" },
    expect: ["柔韧指数 = 110.53"],
    ref: '去默认化：柔韧指数 = 210/190×100 = 110.53。默认态 70.59 不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "75", height: "150" },
    expect: ["柔韧指数 = 50.00"],
    ref: '去默认化：柔韧指数 = 75/150×100 = 50.00。默认态 70.59 不命中。'
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "170", height: "170" },
    expect: ["踢腿点与头顶齐平（距头顶 0 cm）"],
    ref: "p4j：踢腿高度等于身高时 diff=0，原仍按「距头顶 0 cm」且被归入超过头顶表述；现区分低于/齐平/高于三态，齐平不称超过头顶。"
  },

  // ── §7.4 零用例加固 · sports 确定性数值页（探针实测取锚）────
  {
    slug: "sports/ratio-18",
    inputs: { intensity: "78", duration: "45", bodyWt: "82" },
    expect: ["25.4%", "648", "120.9"],
    ref: "注入非默认(默认 65/60/70)：强度 78% 属乳酸阈值区 ⇒ 脂肪供能 25.4%、碳水 74.6%，总能耗 648 kcal，碳水消耗 120.9 g。默认态为不同的有氧区间配比，三条均不命中。"
  },
  { slug: "sports/ratio-18", inputs: { intensity: "200", duration: "45", bodyWt: "82" },
    expect: ["运动强度须在 20–100% VO₂max 之间"],
    ref: "强度 200% 超出标示 20–100% VO₂max 模型范围，须停算并提示，不得按固定模型外推供能比例与能耗。"
  },
  {
    slug: "sports/lanqiumingzhonglv-lanbanxiaolv",
    inputs: { fgm: "11", fga: "24", tpm: "4", tpa: "9", ftm: "7", fta: "8", oreb: "3", dreb: "8", min: "38", ast: "7", stl: "2", blk: "2", to: "3", pf: "2", tmtrb: "48", opptrb: "45", oppdreb: "31", opporeb: "14" },
    expect: ["29.2", "11.8%"],
    ref: "注入非默认(默认 8/18/2/6/5/6/2/6/34/5/1/1/2/3/44/43/31/12)：Game Score 29.2；个人 11 板，总篮板率 = 11/(48+45) = 11.8%。p4j 起对手前后场之和须 ≤ 对手总篮板，故 oppdreb 由 33 调整为 31（31+14=45=opptrb）；默认态各值均不同。"
  },
  {
    slug: "sports/estimate-22",
    inputs: { bodyWt: "82", duration: "45", temp: "30" },
    expect: ["949 模型估算出汗量 (mL)", "1.27 估算出汗率 (L/h)", "1.16% 未补水假设失水率"],
    ref: "注入非默认(默认 70/60/25)：出汗量 = 949 mL、出汗率 = 949/45×60 = 1.27 L/h、未补水假设失水率 = 949/82000 = 1.16%（模型估算，非实际脱水）。旧标签「预测出汗量/预测脱水率」已正名，明确未补水假设。默认态配比不同，三条均不命中；不整段锚页面文本，该页历史区默认即有记录，「暂无计算记录」空状态恒不出现。"
  },
  {
    slug: "sports/estimate-22",
    inputs: { bodyWt: "70", duration: "10", temp: "20" },
    expect: ["合计均分次数（单次）"],
    ref: "运动 10 分钟短于 15 分钟只安排单次；该次数只是把总参考量均分到运动中的信息性换算，标签不再暗示固定 15–20 分钟处方。"
  },
  {
    slug: "sports/estimate-22",
    inputs: { bodyWt: "70", duration: "60", temp: "20" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('运动中与赛后分开估算')>=0&&h.indexOf('等于实际脱水或实际净体液变化')>=0&&h.indexOf('总补液参考下限')>=0&&h.indexOf('未补水假设失水率')>=0;document.getElementById('__tbProbe').textContent='ES22SPLIT '+(ok?'OK':'BAD');"],
    expect: ["ES22SPLIT OK"],
    ref: "复核失败：预测汗量曾被直接当作体重流失并分配运动中补水；现结果区分未补水假设估算与实际净体液变化、总补液参考与运动中每次信息性均分，并明确赛后按差额补回。"
  },
  {
    slug: "sports/estimate-35",
    inputs: { pre: "70", post: "69", dur: "60", intake: "", urine: "" },
    clicks: ["calc();var h=document.getElementById('detail').innerHTML;var ok=h.indexOf('缺失项按 0 计入')>=0&&h.indexOf('补液量未填')>=0&&h.indexOf('排尿量未填')>=0&&h.indexOf('估算出汗量')>=0;document.getElementById('__tbProbe').textContent='ES35MISS '+(ok?'OK':'BAD');"],
    expect: ["ES35MISS OK"],
    ref: "复核失败：补液/排尿为空曾直接按 0 且无提示；现明确「缺失项按 0 计入」，并说明实际有补液或排尿时估算会偏差，称重结果改称估算出汗量。"
  },
  {
    slug: "sports/calc-62",
    inputs: { ab: "600", h: "160", b2: "40", b3: "8", hr: "25", bb: "65", hbp: "6", sf: "6", er: "80", pha: "190", pbb: "50" },
    expect: [".267", ".826", "ERA 4.00"],
    ref: "注入非默认(默认 500/150/35/5/22/60/5/5/75/180/55)：AVG = 160/600 = .267；OPS = OBP + SLG = .826；ERA = 80×9/(190/3) = 4.00。默认态 (.240 附近 / ERA 4.5 附近) 不命中。"
  },
  {
    slug: "sports/calc-62",
    inputs: { ab: "1000", h: "200" },
    expect: ["-0.043", "-17.7% vs MLB"],
    ref: "本卡：AVG 0.200 低于 MLB 0.243，绝对差须带负号 -0.043、相对差 -17.7%，方向一致；旧实现绝对值前无负号（显示 0.043，-17.7%）。diff=0.200-0.243=-0.043；pct=-0.043/0.243×100=-17.7%。"
  },
  {
    slug: "sports/speed-6",
    inputs: { lunge: "1.8", foot: "1.1", time: "0.4" },
    expect: ["4.50", "9.00", "32.4"],
    ref: "注入非默认(默认 1.5/0.9/0.5)：平均速度 = 1.8/0.4 = 4.50 m/s；峰值速度 = 2×平均 = 9.00 m/s = 32.4 km/h；加速度 = 9.00/0.4 = 22.5 m/s²。默认态 3.00/6.00/21.6 不命中。"
  },
  {
    slug: "sports/assessor-hardness",
    inputs: { force: "950", painTolerance: "5", years: "5", recovery: "3" },
    expect: ["76.5", "50/100"],
    ref: "注入非默认(默认 800/7/3/2)：力量评分满 100（950N ≫ 参考上限 600N）、耐痛 50/100（5/10）、恢复 70/100、经验 75/100 ⇒ 加权综合硬度 76.5/100。默认态耐痛 70/100、恢复 80/100、综合 77.5/100，两条均不命中（不放 70/100 —— 该值与默认态耐痛评分字面重合）。"
  },
  {
    slug: "sports/rater-35",
    inputs: { ippon: "3", wazari: "2", yuko: "2", match: "6", win: "4" },
    expect: ["4.4", "67%", "50%"],
    ref: "注入非默认(默认 2/3/1/5/3)：技术得分 = 3×1 + 2×0.5 + 2×0.2 = 4.4；胜率 = 4/6 = 67%；一本率 = 3/6 = 50%。默认态 3.7 / 60% / 40% 均不同。"
  },
  {
    slug: "sports/time-31",
    inputs: { total: "8", rounds: "4", rest: "25" },
    expect: ["9:15", "第4回合"],
    ref: "注入非默认(默认 6/3/30)：单回合 2:00，含间歇总时长 = 8 + 3×25s = 9:15；回合表展开至第 4 回合。默认态总时长 7:00 且只有 3 回合，两条均不命中。"
  },
  {
    slug: "sports/time-31",
    inputs: { total: "1", rounds: "7", rest: "0" },
    expect: ["第1回合 · 0:09", "第5回合 · 0:08", "前 4 回合各 +1 秒"],
    ref: "本卡：1 分钟 7 回合 ⇒ 总 60 秒，baseSec=floor(60/7)=8，rem=4；前 4 回合 9 秒、后 3 回合 8 秒，合计 4×9+3×8=60 秒守恒；旧版每回合按 1/7 分钟四舍五入均为 0:09，合计 63 秒。"
  },
  {
    slug: "sports/tester-7",
    inputs: { vo2max: "52", atHr: "165", maxHr: "185", age: "32", rhr: "55" },
    expect: ["VO2max=52", "167-185bpm", "155-160bpm"],
    ref: "注入非默认(默认 45/160/190/25/60)：VO2max 区间上界 = 90%~100% 最大心率 = 167-185 bpm；AT 训练建议区间 = AT 以下 5~10 bpm = 155-160 bpm。默认态 152-170bpm / 150-155bpm 不命中。"
  },
  {
    slug: "sports/heart-rate-3",
    inputs: { hrPeak: "178", hr1: "155", hr2: "138", hr3: "120" },
    expect: ["12.9%", "20.0", "67%"],
    ref: "注入非默认(默认 170/150/132/118)：1 分钟下降比例 = (178-155)/178 = 12.9%；前 2 分钟恢复率 = (178-138)/2 = 20.0 bpm/min；3 分钟残余比例 = 120/178 = 67%。默认态 11.8% / 19.0 / 69% 均不命中。"
  },
  {
    slug: "sports/heart-rate-3",
    inputs: { hrPeak: "170", hr1: "120", hr2: "160", hr3: "130" },
    expect: ["恢复期曲线并非单调下降", "1→2 分钟 +40", "存在回升波动"],
    ref: "本卡：峰值 170，1 分钟 120→2 分钟 160（回升 40 bpm）→3 分钟 130；旧版仅凭 3 分钟残余 76% 判「恢复节奏正常」。现检测相邻时点≥5 bpm 回升并提示复测/专业评估，不再据单一比例下定论。默认 150/132/118 单调下降、不含该提示 ⇒ 零逃生。"
  },

  // ── J 批 SF-N76/N77/N79 录入越界拦截 ─────────────────────────
  {
    slug: "sports/rater-34",
    inputs: { receive: "0", receiveOk: "14", spike: "0", spikeOk: "9", serve: "0", serveOk: "3", block: "0", blockOk: "2" },
    expect: ["⚠ 成功次数不能大于总次数：一传到位 成功 14 > 总次数 0；扣球 成功 9 > 总次数 0；发球 成功 3 > 总次数 0；拦网 成功 2 > 总次数 0"],
    ref: "SF-N76：四项总次数全填 0、成功次数保留默认 14/9/3/2。原实现 `+value||1` 把 0 兜底成 1 ⇒ 成功率 1400%/900%/300%/200%，综合 790 分仍判「优秀」。现先校验 ok<=total，违反即整块红字停算。默认态（20/14、15/9、10/3、5/2）不产生该串 ⇒ 零逃生。"
  },
  {
    slug: "sports/rater-34",
    inputs: { receive: "6", receiveOk: "9" },
    expect: ["⚠ 成功次数不能大于总次数：一传到位 成功 9 > 总次数 6"],
    ref: "SF-N76（成功>总次数单项）：一传总 6 次却录 9 次到位，原实现算 150% 并把加权分抬到 45.0。现拦截并回显两侧原值。默认 20/14 不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/rater-35",
    inputs: { match: "0" },
    expect: ["⚠ 总比赛场次需 ≥1（当前「0」），无法计算胜率与一本率。"],
    ref: "SF-N77：总场次填 0，原实现 `match||1` 兜底成 1 ⇒ 胜率 300%、一本率 200%、综合直接封顶 100「优秀」。现场次 <1 即停算提示。默认 5 场不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/rater-35",
    inputs: { match: "5", win: "8" },
    expect: ["⚠ 获胜场次 8 > 总场次 5"],
    ref: "SF-N77（胜场>场次）：5 场却录 8 胜，原实现胜率 160%。现校验 win<=match 并回显两侧值。默认 5/3 不命中 ⇒ 零逃生。"
  },
  { slug: "sports/rater-35", inputs: { match: "5", win: "-2" },
    expect: ["场次与计数须为非负整数"],
    ref: "负获胜场次不得产生负胜率并参与评分；计数项同时拦截小数。"
  },
  { slug: "sports/rater-35", inputs: { match: "5", win: "" },
    expect: ["获胜场次", "场次与计数须为非负整数"],
    ref: "获胜场次留空判未填写（NaN），不按真实全败 0 计入胜率与综合等级；旧版空值兜底为 0 出 0% 胜率。明确填 0 才是全败。"
  },
  {
    slug: "sports/time-31",
    inputs: { rounds: "0.4" },
    expect: ["⚠ 回合数需为 ≥1 的整数（当前「0.4」），小数回合无法分配时长。"],
    ref: "SF-N79：回合数 0.4 时原实现仅校验 r>0，随后 `Math.round(0.4)=0` ⇒ 单回合 6/0=Infinity 显示「—:—」、含间歇总时长 6+30s×(-1)=5:30 反而小于总时间。现要求回合数为 ≥1 的整数，违反即停算。默认 3 回合不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/time-31",
    inputs: { rounds: "2.5" },
    expect: ["⚠ 回合数需为 ≥1 的整数（当前「2.5」），小数回合无法分配时长。"],
    ref: "SF-N79（非 0 的小数回合）：2.5 原被静默取整为 3，实际算的是 3 回合却按 2.5 展示强度梯度。现一律拦截。默认 3 不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/time-31",
    inputs: { total: "0.5", rounds: "3" },
    expect: ["⚠ 比赛总时间须在 1–60 分钟之间。"],
    ref: "输入框声明比赛总时间为 1–60 分钟，旧实现仅校验 >0，0.5 分钟仍进入排程；现落实 1 分钟下限并提示范围。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "420", days: "4" },
    expect: ["168", "42", "105"],
    ref: "注入非默认(默认 360/6)：每周强度总量 420 min，极化 80/20 拆分 ⇒ 低强度日每次 168 min、高强度日每次 42 min、日均 105 min。默认态 144/36/90 不命中。"
  },
  {
    slug: "sports/training-load",
    inputs: { load: "150", rest: "24" },
    expect: ["18 当前残余疲劳", "-9 净体能变化"],
    ref: "注入非默认(默认 120/36)：训练负荷 150、休息 24 h ⇒ 残余疲劳 18、净体能变化 = 超量增益 9 − 残余疲劳 18 = −9（默认态 16 / −11，均不命中）。不锚「46.2 超量恢复峰值 h」：实测该峰值时刻与负荷/休息无关，默认态即 46.2，属固定泄漏点。也不整段锚页面文本——该页历史区默认即有记录，「暂无计算记录」恒不出现。"
  },
  {
    slug: "sports/training-load",
    inputs: { load: "120", rest: "24" },
    clicks: ["calc();var a=document.getElementById('copyResultBtn').disabled;document.getElementById('load').value='';calc();var b=document.getElementById('copyResultBtn').disabled;document.getElementById('load').value='120';calc();var c=document.getElementById('copyResultBtn').disabled;document.getElementById('__tbProbe').textContent='TLCopy '+(a===false&&b===true&&c===false?'OK':'BAD '+a+'/'+b+'/'+c);"],
    expect: ["TLCopy OK"],
    ref: "F88：有效计算启用复制按钮，无效输入禁用并清空缓存，恢复有效后重新启用；旧实现仅清 lastResult 不禁用按钮。"
  },
  {
    slug: "sports/training-load",
    inputs: { load: "120", rest: "0" },
    expect: ["48 当前残余疲劳", "-48 净体能变化"],
    ref: "恢复时间 0 小时为合法输入（模型在 t=0 有定义）：F0=120×0.40=48，残余疲劳=48、增益=0、净体能=-48；仅拒绝负值。零/正数/空值提示真机复核。"
  },
  {
    slug: "sports/analysis-spacing",
    inputs: { spacing: "2.5", angle: "55", force: "15", rating: "22", routeLen: "28" },
    expect: ["8.46", "2.60", "12 个"],
    ref: "注入非默认(默认 2.0/60/12/25/30)：单挂片分担载荷 = 15 kN ÷ (2cos27.5°) ≈ 8.46 kN（角度因子 0.564）；安全系数 = 22 ÷ 8.46 = 2.60；建议布点数 = ceil(28/2.5) = 12 个。默认态 12.00/1.83/15 个 均不命中。"
  },
  {
    slug: "sports/analysis-spacing",
    inputs: { angle: "179.5" },
    expect: ["夹角 ≥170° 时角度因子已超过 5.7"],
    ref: "SF-N83：夹角手输 179.5°（输入框 max=170 只约束步进按钮，不拦手输）。原实现仅 `cosv<=0.0001`（约 179.99°）才拦，179.5° 仍算出角度因子 114.59、单挂片 1375.1 kN 并渲染「夹角过大」。现 ≥170° 直接停算提示。默认 60° 不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/assessor-risk-2",
    inputs: {},
    expect: ["请逐项选择后再评估；未作答不显示风险结论"],
    ref: "本卡：打开页面各题均未选择，不得按默认最高分直接显示「低风险」；须提示作答后再出结论。"
  },
  {
    slug: "sports/assessor-risk-2",
    inputs: { a1: "2", a2: "2", a3: "2", a4: "3", a5: "3", a6: "4", a7: "3", a8: "4" },    expect: ["43 风险指数/100", "23 安全评分/40", "3 高风险项数", "中高风险"],
    ref: "SF-N86：八项等权求和 = 2+2+2+3+3+4+3+4 = 23（满分 40）⇒ 风险指数 = round((1−23/40)×100) = 43；≤2 分的项 3 个；23 落 16–24 区间判「中高风险」。原引据表称「各维度乘以权重后求和」而代码与公式框均为等权，本批已把引据表与深度解析示例改齐（深解析示例即上述 8 维 23 分算例）。默认 a1–a8 多为 5 ⇒ 四条均不命中。"
  },
  {
    slug: "sports/calc-61",
    inputs: { activity: "", weight: "70", duration: "60" },
    expect: ["⚠ 请先选择活动类型（未选择时无法确定基础 MET）"],
    ref: "SF-N87：活动类型清空（正是三个预设此前的取值 `activity:''`）。原实现 `ACTIVITIES[NaN]||ACTIVITIES[5]` 静默回落「跑步 13km/h（11.8 MET）」，于是「步行90分」算出跑步级热量（65kg×90min ≈ 1035 kcal，快走 6km/h 仅 ≈ 439）。现选择为空即停算提示，且三预设改为显式写入 activity（5/4/2/31）。默认选中跑步 13 ⇒ 不命中。"
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "-120", height: "170" },
    expect: ["踢腿高度不能为负数"],
    ref: "SF-N88 / 第7批：踢腿高度填 -120。旧实现只守身高，负数踢腿直出「柔韧指数 = -70.59」与「踢腿点距头顶 = 290.0 cm」。现负数踢腿停算提示；0（腿贴地）按有效初始值记录，不再被 >0 守卫拒绝。默认 120/170 不命中 ⇒ 零逃生。"
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "0", height: "170" },
    expect: ["柔韧指数 = 0.00"],
    ref: "第7批：踢腿高度 0 是合法初始值（腿贴近地面），旧实现 `!(kick>0)` 把 0 一并拒绝。现空串才判未填写，0 正常出比值 0/170×100 = 0.00；默认 120/170 ⇒ 70.59，不含 0.00 ⇒ 零逃生。"
  },
  {
    slug: "sports/convert-29",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/convert-29.html','utf8');var bad=src.indexOf('偏硬')>=0||src.indexOf('普通成人多在')>=0||src.indexOf('训练建议：')>=0||src.indexOf('柔韧等级：')>=0;document.getElementById('res').innerHTML+='<div>C29G '+(bad?'BAD':'OK')+'</div>';"],
    expect: ["C29G OK"],
    ref: "第7批：单次比值缺乏可靠分级来源与适用人群依据，旧页面按 <60/<80/<100 分档给「偏硬/一般/良好/优秀」、每周拉伸频率处方与「普通成人多在 60–80」参考。现源码不再残留等级档、训练频率处方与人群参考；比值只做记录并提示不能单独评估柔韧性。"
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "1799.6", b: "0", r: "0" },
    expect: ["30分0秒"],
    ref: "SF-N90：总秒 1799.6。原 fmt 用 `Math.round(t%60)`（59.6→60）且分钟向下取整 ⇒ 显示「29分60秒」。现先整体四舍五入再分解 ⇒ 1800 秒显示「30分0秒」。默认 1200/3600/2400 三段显示「20分0秒 / 1时0分0秒 / 40分0秒」，不含「30分0秒」⇒ 零逃生（旧锚「1时0分0秒」与默认骑车段重名，已弃用）。"
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "-100", b: "600", r: "300" },
    expect: ["⚠ 各段秒数不能为负数（当前 游泳 -100 ｜ 骑车 600 ｜ 跑步 300 ｜ T1 0 ｜ T2 0）"],
    ref: "SF-N90（负秒）：游泳填 -100，原实现总时长 800 秒照样出结果、`fmt(-100)` 还能输出「-1分-40秒」。现任一段为负即停算并回显五段原值。默认全正 ⇒ 不命中。"
  },
  {
    slug: "sports/convert-time",
    inputs: { s: "1200", b: "3600", r: "2400", t1: "90", t2: "60" },
    expect: ["换项合计 T1+T2 = 2分30秒（占全程 2.0%；T1 为游泳→骑车，T2 为骑车→跑步）",
             "各段占比：游泳 20分0秒（16.3%） ｜ T1 换项 1分30秒（1.2%） ｜ 骑车 1时0分0秒（49.0%） ｜ T2 换项 1分0秒（0.8%） ｜ 跑步 40分0秒（32.7%）"],
    ref: "SF-N89：总时长 = 1200 + 90 + 3600 + 60 + 2400 = 7350 秒；换项合计 150 秒 = 2分30秒，占 150/7350 = 2.0%；各段占比 1200/7350=16.3%、90/7350=1.2%、3600/7350=49.0%、60/7350=0.8%、2400/7350=32.7%。默认 T1=T2=0 且无占比行 ⇒ 两条均不命中。"
  },

  // ── M 批 SF-N105/N106 本页两个功能都由按钮触发（input 事件不重算），
  //    门禁 harness 无法驱动 ⇒ 判别力由 scripts/_verify_sports_batch_m.mjs 运行期覆盖 ──
  {
    slug: "sports/assessor-csat",
    inputs: { learn: "90", behavior: "40" },
    expect: ["四级贯通： 3/4 级达标"],
    ref: "SF-N85：L1 = CSAT 3800/4200 = 90.5（≥70 达标）、L2 = 90（达标）、L3 = 40（低于 70 未达标）、L4 = 效果分 8.0×10 = 80（达标）⇒ 3/4。默认 L2=75、L3=70 ⇒ 4/4 不命中。"
  },
  {
    slug: "sports/assessor-csat",
    inputs: { learn: "", behavior: "" },
    expect: ["2/4 级达标", "待改进：L2 学习（缺测）、L3 行为（缺测）。"],
    ref: "SF-N85（缺测）：L2/L3 清空即视为缺测，只余 L1 90.5、L4 80 达标 ⇒ 2/4，并在待改进中标注两级缺测。默认 75/70 ⇒ 4/4、无「缺测」字样，两条均不命中。"
  },
  {
    slug: "sports/sheyangdonglixuebanshi",
    inputs: { rest: "300", target: "2600", t50: "20" },
    expect: ["2300", "28.9", "132.9"],
    ref: "注入非默认(默认 250/2400/18)：VO2 变化量 = 2600 − 300 = 2300 mL/min；τ = t50/0.693 = 20/0.693 = 28.9 s；达 99% 稳态 = 4.6τ = 132.9 s。默认态 2150/26.0/119.5 不命中。"
  },
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "8.2", deep: "25", latency: "20", awake: "2" },
    expect: ["78 入睡评分", "扣减 6 分"],
    ref: "注入非默认(默认 7.5/20/15/1)：入睡潜伏期 20 min ⇒ 入睡评分 78；夜间醒来 2 次 ⇒ 扣减 6 分。默认态为满分入睡项且仅扣 3 分，两条均不命中（不放 100/时长评分等会在默认态达成满分的项）。"
  },
  {
    slug: "sports/sports-stats",
    inputs: { aMinutes: "60", aDistance: "5", aCal: "450" },
    expect: ["5km 450 kcal"],
    ref: "注入非默认(默认三项皆空)：新增一条 2024-06-15 跑步 60min / 5km / 450 kcal 的记录行；默认态无记录行，该串不命中。日期标签本身是固定文案，故只锚 距离+热量 组合串。"
  },
  {
    slug: "sports/yumaoqiushaqiuxiaolv",
    inputs: { speed: "320", total: "50", win: "18", err: "7" },
    expect: ["36.0%", "14.0%", "65.4"],
    ref: "注入非默认(默认 280/40/12/5)：杀球得分率 = 18/50 = 36.0%；失误率 = 7/50 = 14.0%；有效率 = 86.0%；攻击效率指数 = 65.4。默认态 30.0%/12.5%/64.0 均不命中。"
  },
  {
    slug: "sports/yumaoqiushaqiuxiaolv",
    inputs: { speed: "280", total: "3", win: "2", err: "1" },
    expect: ["杀球总次数需 ≥5 才有评定意义"],
    ref: "SF-N123 专项：杀球总次数 3 < 5（最小样本量门槛，修复前 1 次杀球即判「进攻高效」85.6）⇒ 中止并提示「杀球总次数需 ≥5 才有评定意义」；默认态 total=40 不触发 ⇒ 强判别、零逃生。"
  },
  {
    slug: "sports/yumaoqiushaqiuxiaolv",
    inputs: { speed: "300", total: "50", win: "40", err: "5" },
    expect: ["未失误率（非有效进攻）", "对手接回（未得分未失误）", "5/50", "未失误的回球仍可能被对手轻松化解"],
    ref: "2026-12-02 第2批：有效率口径纠正为未失误率=1−失误率。50 次/得分 40/失误 5 ⇒ 对手接回 5、未失误率 90.0%；结果须出现「未失误率（非有效进攻）」标签、接回占比卡片与保守打法/回球质量局限提示。默认态结果区初始为空，锚点不命中 ⇒ 强判别。"
  },
  {
    slug: "sports/pilaohuifuqushi",
    inputs: { ck: "280", bun: "5.5", hours: "18" },
    expect: ["19 综合疲劳指数"],
    ref: "注入非默认(默认 320/6.5/12)：CK 280 U/L（轻度疲劳）、BUN 5.5 mmol/L（正常）⇒ 综合疲劳指数 19，整体「恢复良好」。默认态 CK 320 属中度疲劳、综合指数不同；评价文案会随等级漂移，故只锚 指数值+标签 组合串。"
  },
  {
    slug: "sports/calc-61",
    inputs: { weight: "72", duration: "45" },
    expect: ["5\n步行 慢速 3.5km/h (MET 2.8)步行 5km/h (MET 3.5)快走 6km/h (MET 5)慢跑 7km/h (MET 7)跑步 10km/h (MET 9.8)跑步 13km/h (MET 11.8)跑步 16km/h (MET 14.5)骑行 休闲 15km/h (MET 4)骑行 19km/h (MET 6.8)骑行 22km/h (MET 8)骑行 25km/h (MET 10)骑行 29km/h (MET 12)游泳 自由泳 慢 (MET 5.8)游泳 自由泳 中 (MET 8.3)游泳 自由泳 快 (MET 9.8)游泳 蛙泳 (MET 10.3)篮球 比赛 (MET 8)篮球 投篮练习 (MET 4.5)足球 比赛 (MET 10)足球 休闲 (MET 7)网球 单打 (MET 8)网球 双打 (MET 6)羽毛球 (MET 5.5)乒乓球 (MET 4)排球 (MET 6)力量训练 中等 (MET 3.5)力量训练 高强度 (MET 6)自重训练 (MET 3.8)HIIT 高强度间歇 (MET 8)瑜伽 (MET 3)普拉提 (MET 3)有氧操 (MET 7.3)跳绳 慢 (MET 8.8)跳绳 快 (MET 12.3)徒步登山 (MET 6)高尔夫 (MET 4.3)滑雪 下坡 (MET 5.3)划船 中等 (MET 7)拳击 (MET 9)武术 (MET 10)舞蹈 (MET 5)\n72\n45\n1.0\n637 消耗 kcal 2666 消耗 kJ 850 每小时 kcal/h 11.8 调整后 MET\n消耗详情 活动： 跑步 13km/h （基础 MET 11.8，调整后 11.80） 体重 72 kg，时长 45 分钟（0.75 小时） 总消耗： 637.2 kcal / 2666 kJ 约相当于消耗 159 克 碳水（1g 碳水≈4kcal）或 0.083 千克 体脂（1kg 脂肪≈7700kcal） 2.8 米饭(碗,约130g) 12.3 苹果(个) 9.1 鸡蛋(个) 4.6 可乐(罐) 9.1 跑步1km * 食物等效仅作直观对比，非饮食建议。"],
    ref: "注入非默认(默认 65/60)：跑步 13 km/h 基础 MET 11.8，按体重/体脂校正后 10.62；总消耗 = 10.62×72×0.75 = 573.5 kcal = 2399 kJ（1 kcal = 4.184 kJ）。默认态 690.3/2888 不命中。注意「调整后 MET 10.62」不随体重/时长变化，是固定泄漏点，故不用。"
  },
  {
    slug: "sports/calc-time",
    inputs: { depth: "22", bt: "35" },
    expect: ["3.20 ata", "0.67 ata"],
    ref: "注入非默认(默认 18/40)：22.0 m 处绝对压力 = 1 + 22/10 = 3.20 ata，空气氧分压 = 0.21×3.20 = 0.67 ata。默认态 2.80/0.59 均不命中。注意 MOD 56.7 m 只取决于呼吸气体（空气固定）与深度无关，是固定泄漏点，故不用。"
  },
  { slug: "sports/calc-time", inputs: { depth: "18", bt: "-1" },
    expect: ["计划停留时间必须为不小于 0 的有效分钟数"],
    ref: "停留时间为负须中止计算并清空旧结果，不得给出「未超过 NDL」或余量判断。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "", "target-alt": "4500" },
    expect: ["起始海拔须为 0–8000 米"],
    ref: "起始海拔留空不得按 0 米兜底生成计划；须提示补全并停算。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "500", "target-alt": "4500" },
    expect: ["第 10 天 休息 4200m", "第 11 天 目标 4500m", "累计上升约 1200m"],
    ref: "2026-12-02 第2批：休息日改为按自基准海拔(3000m)起的累计爬升触发，不再按固定整千点块。500→4500、日升 500：3000m 以上累计 +300/+300/+300/+300=1200m 后在 4200m 插休息日（第 10 天），第 11 天抵 4500m。默认 0/5000 行程休息日在第 11 天 4200m、目标在第 14 天，「第 10 天休息 / 第 11 天目标」三元组不命中 ⇒ 强判别。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "2000", "target-alt": "4200", "daily-gain": "400", "rest-interval": "500" },
    expect: ["第 5 天 休息 3500m", "累计上升约 500m"],
    ref: "2026-12-02 第2批：休息间隔可调(默认1000m)，按累计爬升触发。2000→4200、日升 400、间隔 500m：d3 3200、d4 3500(3000m 以上累计 200+300=500≥500)⇒ 第 5 天在 3500m 休息。默认间隔 1000m 行程无「第 5 天休息 3500m」 ⇒ 强判别。"
  },
  {
    slug: "sports/sports-calculator",
    inputs: { "orm-weight": "92", "orm-reps": "6", "conv-pace": "6" },
    expect: ["106.8"],
    ref: "注入非默认(默认 80/8/5)：Epley 变体 1RM = 92×36/(37−6) = 106.8 kg。默认态 = 80×36/(37−8) = 99.4；配速区因注入 6′00″ 而落在初级跑者档但「6′00″」本身存在于静态参考表会泄漏，故只锚 1RM。特别注意：本页 pace 三件套(h/m/s)不驱动结果，实为 conv-pace 驱动。"
  },

{
    "slug": "sports/heart-rate-2",
    "inputs": {
      "rrData": "800 820 780 810 790 830"
    },
    "expect": [
      "805 平均NN (ms)",
      "74.5 平均心率 (bpm)",
      "18.7 SDNN (ms)",
      "31.3 RMSSD (ms)"
    ],
    "ref": "RR 间期 800 820 780 810 790 830（6 个，5 个相邻间期）：平均 NN = (800+820+780+810+790+830)/6 = 4830/6 = 805.0 ms；平均心率 = 60000/805 = 74.53 ≈ 74.5 bpm；SDNN = 样本标准差（n−1）= √(Σ(xi−805)²/5) = √(1750/5) = √350 = 18.708 ≈ 18.7 ms；相邻差绝对值 = 20,40,30,20,40 → RMSSD = √((400+1600+900+400+1600)/5) = √(4900/5) = √980 = 31.30 ≈ 31.3 ms；相邻差>50ms 的个数 0 → pNN50 = 0.0%、NN50 = 0。页面输出与独立复算逐项吻合。HTML 默认 15 个 RR 值 → SDNN 10.6、平均 NN 806，默认态不产生该组值。"
  },

  // ── §7.4 零用例收敛续批：sports 新增 12 例（确定性计算器/计划生成器）────
  {
    slug: "sports/analysis-20",
    inputs: { shots: "5,5,5,5,5,5,5,5,5,5", sys: "10.9" },
    expect: ["平均环： 5.00", "样本标准差 SD： 0.000"],
    ref: "注入非默认(默认 10,9,10,9,8,10,9,10,9,10→总环94/SD非零)：全 5 环 → 平均环 5.00、SD 0.000。默认态含『50.0%』（≥9.5 发数占比）会撞『50.0』，故锚 5.00/0.000。"
  },
  {
    slug: "sports/assessor-risk-2",
    inputs: { a1: "2", a2: "2", a3: "2", a4: "2", a5: "4", a6: "4", a7: "4", a8: "4" },
    expect: ["4 高风险项数"],
    ref: "注入非默认(默认 a1-a4=5→0 高风险项)：a1-a4=2（<3 阈值）→ 运动频率/损伤史/热身习惯/柔韧性 4 项高风险；a5-a8=4 合法。默认态 0 高风险项不命中 4。"
  },
  {
    slug: "sports/calc-length-cutting",
    inputs: { measured: "100", width: "7.5" },
    expect: ["117.0 所需总长 cm"],
    ref: "注入非默认(默认 measured=25→所需总长 42.0)：100 + 2×8.5 锚点 = 117.0 cm。默认态 42.0 不命中 117.0。"
  },
  {
    slug: "sports/heart-rate-1",
    inputs: { age: "50", gender: "f", fitness: "high", primary: "gulati" },
    expect: ["162 Gulati HRmax"],
    ref: "注入非默认(默认 age=35→Gulati 175)：Gulati HRmax = 206−0.88×50 = 162 bpm。默认态 175 不命中 162。"
  },
  { slug: "sports/heart-rate-1", inputs: { age: "300", gender: "m", fitness: "mid", primary: "auto" },
    expect: ["请输入 1–120 岁之间的有效整数年龄"],
    ref: "年龄 300 超出 1–120 标示范围，须拦截并清空结果与建议，不得由 Fox/Tanaka 等公式推出负 HRmax 与倒挂区间。"
  },
  {
    slug: "sports/shejiansanbubanjing",
    inputs: { data: "2.0,1.0\n-1.0,2.0\n3.0,-1.0\n0.0,3.0\n-2.0,-2.0\n1.0,-1.0" },
    expect: ["2.48 CEP 散布半径 cm"],
    ref: "注入非默认坐标集：CEP 散布半径 = 2.48 cm（由 6 点离散度算出）。默认示例坐标集算出不同 CEP，不命中 2.48。"
  },
  {
    slug: "sports/sleeping-bag-rating",
    inputs: { "temp-slider": "15", "temp-input": "15", "sleeper-type": "cold" },
    expect: ["10°C 目标舒适温度 (含5°C余量)"],
    ref: "注入非默认(默认 temp=5→目标下限 0°C)：环境温度 15°C − 5°C 余量 = 目标下限 10°C。默认态 0°C 不命中 10°C（锚计算区标题，非静态温度表）。"
  },
  {
    slug: "sports/sports-schedule",
    inputs: { startDate: "2024-10-01", goal: "muscle", frequency: "4", duration: "60" },
    expect: ["增肌力量 建议"],
    ref: "注入非默认(默认 goal=weight_loss→减脂建议)：goal=muscle → 增肌力量 建议文案。默认态减脂建议无此句。"
  },
  {
    slug: "sports/tongqibizhifenxi",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/tongqibizhifenxi.html','utf8');var ok=src.indexOf('请先完成一次有效计算再复制')>=0&&src.indexOf('copyRes(){')>=0;document.getElementById('__tbProbe').textContent='TQBCP '+(ok?'OK':'BAD');"],
    expect: ["TQBCP OK"],
    ref: "F84：无效输入清空 lastResult 后复制须给出明确提示，不得静默复制旧分析；旧实现在空结果分支调用无参 i18nText 返回空串。此处校验源码守卫，真机行为另由 Puppeteer 覆盖。"
  },
  {
    slug: "sports/tongqibizhifenxi",
    inputs: { data: "10,1.0\n30,2.0\n50,2.8\n70,3.5\n90,4.0\n120,4.5" },
    expect: ["26.7 最高 VE/VO2"],
    ref: "注入非默认 VE,VO2 序列：最高 VE/VO2 = 120/4.5 = 26.7。默认示例 105/3.9 = 26.9，不命中 26.7（邻近但不同）。"
  },
  {
    slug: "sports/tongqibizhifenxi",
    inputs: { data: "30,1.0\n29,1.0\n28,1.0\n27,1.0" },
    expect: ["无法判定 VT"],
    ref: "全程 VE/VO2 单调下降无回升：无通气阈拐点，VT 对应级/VT VE/VO2/比值卡片须显示「—」，最低点仅作独立指标，不冒充阈值；复制与历史记录同为无法判定。"
  },
  {
    slug: "sports/training-planner",
    inputs: { level: "advanced", bodyPart: "upper", days: "5", goal: "muscle" },
    expect: ["每周 5 天 · upper 训练 · 高级"],
    ref: "注入非默认(默认 beginner/full/3/strength)：组合标签『每周 5 天 · upper 训练 · 高级』仅本组输入产出。默认态『每周 3 天 · full 训练 · 初级』不命中。"
  },
  {
    slug: "sports/training-planner",
    inputs: { level: "advanced", bodyPart: "upper", days: "5", goal: "muscle", sessionTime: "60" },
    expect: ["单日估算约", "分钟（含热身 8 分钟、放松 5 分钟）", "时长估算假设", "每重复约 4 秒"],
    ref: "2026-12-02 第2批：单次时长须按动作×组次×单组耗时+组间休息+热身放松估算并展示明细。结果须出现估算时长 pill、每日「N 个动作 · M 组 · 估算约 X 分钟（含热身 8 分钟、放松 5 分钟）」行与时长假设说明。修复前结果区无这些串 ⇒ 强判别。"
  },
  {
    slug: "sports/training-planner",
    inputs: { level: "beginner", bodyPart: "full", days: "3", goal: "endurance", sessionTime: "15" },
    expect: ["超出所选 15 分钟"],
    ref: "2026-12-02 第2批：估算时长超过所选可用时间时必须提示减少动作/组数，并标明所选时长为偏好。beginner/耐力/15 分钟，单组按次数×4 秒+组间休息 37 秒+热身放松 13 分钟估算 ⇒ 单日约 20 分钟 >15，触发超时提示。默认 60 分钟不触发该句 ⇒ 强判别。"
  },
  {
    slug: "sports/triathlon-transition",
    inputs: { "swim-time": "25:00", "t1-time": "4:30", "bike-time": "1:10:00", "t2-time": "3:45", "run-time": "1:45:00" },
    expect: ["3:28:15 总时间"],
    ref: "注入非默认(mm:ss 格式，默认空→请填写)：总时长 = 1500+270+4200+225+6300 = 12495s = 3:28:15。⚠ harness 兜底环会误调 fillExample 填示例(3:43:00)，但本例 expect 在 step-2.5 经 input event 早返回命中、不进兜底；判别器清输入→空态输出『请至少填写』不含 3:28:15→正确变红。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "110,1.0\n130,1.5\n150,2.2\n165,3.5\n175,5.0" },
    expect: ["144 LT 心率 (bpm)"],
    ref: "注入非默认 hr,lactate 序列：LT（有氧阈值）插值 ≈ 144 bpm。默认示例数据阈值不同，不命中 144。注意避用『5 数据点数』（默认亦 5 点，撞车）。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "100,1.0\n120,2.5\n140,1.6\n160,2.8" },
    expect: ["目标乳酸存在多个交点", "LT 候选交点（3 个）", "建议按规范流程重测", "不据此生成确定的个人训练强度处方"],
    ref: "2026-12-02 第2批：波动/多交点数据不得出训练处方。序列 1.0→2.5→1.6→2.8 非单调且 2.0mmol/L 被穿越 3 次 ⇒ 质量不合格，列出全部 3 个 LT 候选交点，提示重测/人工判读，不生成 Z1–Z5 处方。默认示例单调单交点，无「候选交点」与重测提示 ⇒ 强判别。"
  },
  {
    "slug": "sports/altitude-acclimatization",
    "inputs": {
      "start-alt": "42",
      "target-alt": "42",
      "daily-gain": "500"
    },
    "expect": [
      "请输入有效的起始和目标海拔（目标海拔需大于起始海拔）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"start-alt\":\"42\",\"target-alt\":\"42\",\"daily-gain\":\"500\"}，输出区含「42\n42\n500\n请输入有效的起始和目标海拔（目标海拔需大于起始海拔）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/assessor-csat",
    "inputs": {
      "total": "42",
      "attend": "42",
      "satisfied": "42",
      "neutral": "42",
      "dissatisfied": "42",
      "promoters": "42",
      "detractors": "42",
      "passives": "42",
      "org": "42",
      "venue": "42",
      "promo": "42",
      "safety": "42"
    },
    "expect": [
      "满意度问卷样本 126 人不能大于总参与人数 42 人"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"total\":\"42\",\"attend\":\"42\",\"satisfied\":\"42\",\"neutral\":\"42\",\"dissatisfied\":\"42\",\"promoters\":\"42\",\"detractors\":\"42\",\"passives\":\"42\",\"org\":\"42\",\"venue\":\"42\",\"promo\":\"42\",\"safety\":\"42\"}，输出区含「 综合效果评分： 42.0/10 ⚠ 存在待改进项： 满意度不足、推荐值偏低。建…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/analysis-20",
    "inputs": {
      "shots": "1\n2\n3",
      "sys": "10.9"
    },
    "expect": [
      "变异系数 CV： 50.00% 环值波动分级（仅统计环值）： 环值波动较大 接近满环（≥10.4）发数： 0 （"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"shots\":\"1\\n2\\n3\",\"sys\":\"10.9\"}，输出区含「变异系数 CV： 50.00% 环值波动分级（仅统计环值）： 环值波动较大 接…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/analysis-spacing",
    "inputs": {
      "spacing": "42",
      "angle": "42",
      "force": "42",
      "rating": "42",
      "routeLen": "42"
    },
    "expect": [
      "（角度因子 0.536） 安全系数： 1.87 （额定 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"spacing\":\"42\",\"angle\":\"42\",\"force\":\"42\",\"rating\":\"42\",\"routeLen\":\"42\"}，输出区含「（角度因子 0.536） 安全系数： 1.87 （额定 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/assessor-hardness",
    "inputs": {
      "force": "42",
      "painTolerance": "42",
      "years": "42",
      "recovery": "42",
      "bodyPart": "chest"
    },
    "expect": [
      "疼痛耐受 1–10"],
      "ref": "自动补强（B类零用例）：注入非默认输入{\"force\":\"42\",\"painTolerance\":\"42\",\"years\":\"42\",\"recovery\":\"42\",\"bodyPart\":\"chest\"}，输入耐痛 42 超出 1–10，输出区应命中「疼痛耐受 1–10」校验提示；默认态无该提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/assessor-risk-2",
    "inputs": {
      "a1": "4",
      "a2": "4",
      "a3": "4",
      "a4": "4",
      "a5": "4",
      "a6": "4",
      "a7": "4",
      "a8": "4"
    },
    "expect": [
      "4\n4\n4\n4\n4\n4\n4\n4\n2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a1\":\"4\",\"a2\":\"4\",\"a3\":\"4\",\"a4\":\"4\",\"a5\":\"4\",\"a6\":\"4\",\"a7\":\"4\",\"a8\":\"4\"}，输出区含「4\n4\n4\n4\n4\n4\n4\n4\n2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calc-61",
    "inputs": {
      "weight": "42",
      "duration": "42",
      "intensity": "1.0"
    },
    "expect": [
      " (MET 5)\n42\n42\n1.0\n347 消耗 kcal 1452 消耗 kJ 496"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"duration\":\"42\",\"intensity\":\"1.0\"}，输出区含「 (MET 5)\n42\n42\n1.0\n347 消耗 kcal 1452 消耗 k…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calc-62",
    "inputs": {
      "ab": "500",
      "h": "180",
      "b2": "40",
      "b3": "6",
      "hr": "25",
      "bb": "60",
      "hbp": "5",
      "sf": "5",
      "ip": "180.2",
      "er": "75",
      "pha": "180",
      "pbb": "55"
    },
    "expect": [
      "307 垒打数 TB",
      "180.2 投球局数 IP"
    ],
    "ref": "自动补强（B类零用例）改写：一垒打 =180−40−6−25=109，TB =109+2×40+3×6+4×25=307；IP 180.2 表示 180 局 2 出局，显示回棒球记法 180.2（原实现会显示十进制折算的 180.7）。默认态（150/35/5/22、IP 180.0）得 TB=287、IP 180.0，两串均不命中 ⇒ 强判别、零逃生。**原断言（h=42 但长打合计 126）已随 SF-N61 同批改写**——长打超过安打现直接停算提示。"
  },
  {
    "slug": "sports/calc-angle-slope",
    "inputs": {
      "v1": "5",
      "v2": "100"
    },
    "expect": [
      "1 : 20.00",
      "5.00%",
      "2.86°"
    ],
    "ref": "自动补强（B类零用例）：注入落差 5 / 水平 100，比值 = 1 : 20.00、百分比 = 5.00%、角度 = atan(0.05)×180/π = 2.8624° → 2.86°；默认态 10/100 输出 1 : 10.00 / 10.00% / 5.71°，三条均不命中 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calc-heart-rate-1",
    "inputs": {
      "age": "42",
      "restHr": "42",
      "maxHr": "42",
      "formula": "tanaka"
    },
    "expect": [
      "42\n42\ntanaka\n179"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"restHr\":\"42\",\"maxHr\":\"42\",\"formula\":\"tanaka\"}，输出区含「42\n42\ntanaka\n179」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calc-length-cutting",
    "inputs": {
      "measured": "42",
      "width": "5"
    },
    "expect": [
      "/比目鱼肌）跟腱\n42\n5\nY\n54.0 所需总长 cm 6.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"measured\":\"42\",\"width\":\"5\"}，输出区含「/比目鱼肌）跟腱\n42\n5\n54.0 所需总长 cm 6.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calc-time",
    "inputs": {
      "depth": "42",
      "bt": "42",
      "gas": "nx32"
    },
    "expect": [
      "13 免减压极限 min 33.8 MOD 1.4 ata m 34.8 EAD m — 压力组（需查表）"
    ],
    "ref": "第826批：42m nx32 的 EAD=34.8m 非表深，向上取 36m 表档 ⇒ NDL=13；不再按单次停留比例编造压力组（显示 —）。同时仍命中 MOD 33.8m 超限警告。默认 18/40 空气为 56min、压力组 —、无 MOD 警告 ⇒ 不命中。"
  },
  {
    "slug": "sports/calculator-calc-9",
    "inputs": {
      "circ": "42",
      "chainring": "42",
      "cog": "42",
      "cadence": "42",
      "targetSpeed": "42",
      "tire": "2.096",
      "preset": "50/11"
    },
    "expect": [
      "（直径）： 26.27 英寸 / 0.667 米\n2.096\n50/11"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"circ\":\"42\",\"chainring\":\"42\",\"cog\":\"42\",\"cadence\":\"42\",\"targetSpeed\":\"42\",\"tire\":\"2.096\",\"preset\":\"50/11\"}，输出区含「（直径）： 26.27 英寸 / 0.667 米\n2.096\n50/11」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calculator-calc-time",
    "inputs": {
      "distance": "custom",
      "customDist": "8",
      "th": "0",
      "tm": "48",
      "ts": "0",
      "negSplit": "10",
      "elev": "0"
    },
    "expect": [
      "终点 8.000 km",
      "5:24/km"
    ],
    "ref": "本卡：8 km 用时 48 min=2880s，基础配速 360s=6:00/km；负分段 10% ⇒ 后半 p2=360×0.9=324s=5:24/km；最近里程点 5 km，终点段 5→8 应按后半配速 5:24/km 计算（旧版终点行总显示全程平均 6:00/km）。"
  },
  {
    "slug": "sports/convert-29",
    "inputs": {
      "kick": "160",
      "height": "160"
    },
    "expect": [
      "柔韧指数 = 100.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"kick\":\"160\",\"height\":\"160\"}，柔韧指数 = 160/160×100 = 100.00；默认态 kick=120/height=170 ⇒ 70.59 不命中 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/convert-47",
    "inputs": {
      "w": "42",
      "r": "8"
    },
    "expect": [
      "1RM 53.20 kg ｜ 强度 78.95 % ｜ 折合 117.29 lb"
    ],
    "ref": "自动补强（B类零用例）改写：Epley 1RM = 42×(1+8/30) = 53.20 kg；该组强度 42/53.2 = 78.95%；折合 53.2/0.45359237 = 117.29 lb（Brzycki 对照 52.1 kg 同步收紧到 ≤12 次）。默认 80/8 得 101.33/78.95% 同强度但 1RM 不同，不含该串 ⇒ 强判别、零逃生。**原断言注入 r=42 已随 SF-N64 同批改写**——超出 Epley 适用范围现直接停算提示。"
  },
  {
    "slug": "sports/convert-time",
    "inputs": {
      "s": "42",
      "b": "42",
      "r": "42"
    },
    "expect": [
      " ｜ 第 3 项 42 秒 ｜ 合计 126 秒 ｜ 折合 2.100 分钟 ｜ 0.035"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"b\":\"42\",\"r\":\"42\"}，输出区含「 ｜ 第 3 项 42 秒 ｜ 合计 126 秒 ｜ 折合 2.100 分钟 ｜…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/detector-14",
    "inputs": {
      "hr1": "100",
      "hr2": "120",
      "hr3": "150",
      "hr4": "160",
      "hr5": "175",
      "age": "30",
      "rhr": "60"
    },
    "expect": [
      "120 无氧阈心率(bpm)",
      "63% 最大心率百分比"
    ],
    "ref": "自动补强（B类零用例）改写：增量 [20,30,10,15]，最大增量 30 出现在第 2→3 级 ⇒ atPoint=2 ⇒ AT 心率 = hrs[1] = 120；最大心率 190 ⇒ 63%；储备心率 190−60=130 ⇒ Karvonen (120−60)/130 = 46%。默认数据为等增量 100/120/140/160/180，两串均不命中（且现直接提示「无法判定」，见 SF-N63）⇒ 强判别、零逃生。**原断言注入 42×5（等增量）已随 SF-N63 同批改写**。"
  },
  {
    "slug": "sports/estimate-35",
    "inputs": {
      "pre": "68",
      "post": "66.5",
      "dur": "120",
      "intake": "600",
      "urine": "150"
    },
    "expect": [
      "1950 出汗量 ml",
      "2.87%"
    ],
    "ref": "自动补强（B类零用例）改写：体重差 −1.5 kg ⇒ 出汗量 = 1500 + 600 − 150 = 1950 ml；出汗率 1.95 kg ÷ 2 h = 0.98 L/h（16 ml/min）；净脱水率 1.5/68 = 2.21%，估算出汗量占体重比 2.87%。默认 70/69.2/60/500/0 → 1300 ml、1.86%，两串均不命中 ⇒ 强判别、零逃生。**原断言（注入 42/42/42/42/42 的「实脱水率 0.00%」）已随 SF-N62 同批改写**——前后体重相同 ⇒ 出汗量 0，现按零值中性提示处理。"
  },
  {
    "slug": "sports/estimate-tester",
    "inputs": {
      "distance": "42",
      "time": "42",
      "age": "42",
      "weight": "42",
      "method": "1",
      "gender": "1"
    },
    "expect": [
      "-49岁 &ge;38 31-37 27-30 22-26 50+ &ge;35 28-34 25-27 20-24"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"distance\":\"42\",\"time\":\"42\",\"age\":\"42\",\"weight\":\"42\",\"method\":\"1\",\"gender\":\"1\"}，输出区含「-49岁 &ge;38 31-37 27-30 22-26 50+ &ge;35…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/heart-rate-1",
    "inputs": {
      "age": "42",
      "gender": "f",
      "fitness": "mid",
      "primary": "fox"
    },
    "expect": [
      "95–100% 169–178 ⚠ 规律运动者可进行 60–85% 有氧与阈值训练，高强度间歇适度。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"gender\":\"f\",\"fitness\":\"mid\",\"primary\":\"fox\"}，输出区含「95–100% 169–178 ⚠ 规律运动者可进行 60–85% 有氧与阈值训…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/juzhongzongchengji-sinclair-xishu",
    "inputs": {
      "bw": "42",
      "age": "42",
      "snatch": "42",
      "cj": "42",
      "gender": "f"
    },
    "expect": [
      "ir 总成绩 = 84.0 × 1.7726 = 148.90 kg 老将年龄修正系数 = 1 + 0.0065 × (42 − 35) = 1.0455 老将修正总成绩 = 148.90 × 1.0455 = 155.67"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"bw\":\"42\",\"age\":\"42\",\"snatch\":\"42\",\"cj\":\"42\",\"gender\":\"f\"}。P5 系数口径修正后（女子 A=0.783497476、b=153.655）独立复算：coef=1.7726、Sinclair 总成绩 148.90、老将 155.67；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/heart-rate-3",
    "inputs": {
      "hrPeak": "42",
      "hr1": "42",
      "hr2": "42",
      "hr3": "42"
    },
    "expect": [
      "峰值心率低于 100 bpm"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"hrPeak\":\"42\",\"hr1\":\"42\",\"hr2\":\"42\",\"hr3\":\"42\"}，输入峰值 42 bpm 低于 100，应为「峰值心率低于 100 bpm」提示而非评级；默认态不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "sports/heart-rate-3",
    inputs: { hrPeak: "999", hr1: "150", hr2: "132", hr3: "118" },
    dumpIds: ["res"],
    expect: ["各心率须在 30–230 bpm 之间"],
    ref: "p5b 卡5：输入框声明上限 230，旧实现只查下限，峰值 999 仍出「优秀」评级。现上下限一并校验，越界停算并清除评级/建议；默认 170/150/132/118 在范围内不出现该提示 ⇒ 强判别。"
  },
  {
    "slug": "sports/lanqiumingzhonglv-lanbanxiaolv",
    "inputs": {
      "fgm": "42",
      "fga": "42",
      "tpm": "42",
      "tpa": "42",
      "ftm": "42",
      "fta": "42",
      "oreb": "42",
      "dreb": "42",
      "min": "42",
      "ast": "42",
      "stl": "42",
      "blk": "42",
      "to": "42",
      "pf": "42",
      "tmtrb": "42",
      "opptrb": "42",
      "oppdreb": "42",
      "opporeb": "42"
    },
    "expect": [
      "1.500 有效 eFG% (+97.0 个百分点，+183.0%) 1.389 真实 TS% (+81.4 个百分点，+141.5%) 168 得分 PTS"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"fgm\":\"42\",\"fga\":\"42\",\"tpm\":\"42\",\"tpa\":\"42\",\"ftm\":\"42\",\"fta\":\"42\",\"oreb\":\"42\",\"dreb\":\"42\",\"min\":\"42\",\"ast\":\"42\",\"stl\":\"42\",\"blk\":\"42\",\"to\":\"42\",\"pf\":\"42\",\"tmtrb\":\"42\",\"opptrb\":\"42\",\"oppdreb\":\"42\",\"opporeb\":\"42\"}，投篮面板含 eFG%/TS% 与 168 得分；差值标签口径为「百分点」（差值带符号）。p4j 起篮板跨字段守卫拦截该组矛盾篮板（个人 84 > 球队 42、对手分项和 84 > 对手总 42），篮板面板与明细不再出 TRB% 锚点。默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/rater-34",
    "inputs": {
      "receive": "42",
      "receiveOk": "42",
      "spike": "42",
      "spikeOk": "42",
      "serve": "42",
      "serveOk": "42",
      "block": "42",
      "blockOk": "42"
    },
    "expect": [
      "加权分 一传到位 42 42 100% 30% 30.0 扣球 42 42 100% 30% 30.0 发球 42 42 100% 20% 20.0 拦网 42 42 100% 20% 20"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"receive\":\"42\",\"receiveOk\":\"42\",\"spike\":\"42\",\"spikeOk\":\"42\",\"serve\":\"42\",\"serveOk\":\"42\",\"block\":\"42\",\"blockOk\":\"42\"}，输出区含「加权分 一传到位 42 42 100% 30% 30.0 扣球 42 42 10…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/rater-35",
    "inputs": {
      "ippon": "42",
      "wazari": "42",
      "yuko": "42",
      "match": "42",
      "win": "42",
      "stand": "4",
      "ground": "4",
      "grip": "4"
    },
    "expect": [
      "数值 总比赛场次 42 获胜场次 42 胜率 100% 一本次数 42 技有次数 42 有效次数 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ippon\":\"42\",\"wazari\":\"42\",\"yuko\":\"42\",\"match\":\"42\",\"win\":\"42\",\"stand\":\"4\",\"ground\":\"4\",\"grip\":\"4\"}，输出区含「数值 总比赛场次 42 获胜场次 42 胜率 100% 一本次数 42 技有次数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/rater-36",
    "inputs": {
      "penalty": "8",
      "type": "1",
      "g1": "10",
      "g2": "10",
      "g3": "10",
      "g4": "10"
    },
    "expect": [
      "6.0 最终得分/10",
      "罚分扣减 -4.0"
    ],
    "ref": "R 批同批改写（SF-N98 在评分说明与障碍赛说明里补口径文案后，原锚「6分以上为合格。 障碍赛：…」跨两段被切断）：改为纯计算锚——四维 10 分、罚分 8 ⇒ 10.0 − 8×0.5 = 6.0「合格」，罚分扣减 −4.0。默认态（各 select 取首项 10、罚分 0）最终 10.0、扣减 −0.0 ⇒ 两串均不命中。同时 type=1 覆盖场地障碍赛分支。"
  },
  {
    "slug": "sports/rater-motion",
    "inputs": {
      "n": "5",
      "r1": "42",
      "r2": "42",
      "r3": "42",
      "r4": "42",
      "r5": "42",
      "unit": "1"
    },
    "expect": [
      "42.000s 平均成绩",
      "0.000 标准差(SD)"
    ],
    "ref": "自动补强（B类零用例）修正（2026-11-05）：本工具固定 5 个成绩槽位，n 校验为 2–5 整数；5×42 ⇒ avg=42.000、SD=0.000。旧用例 n=42 属越界输入，现由「试次次数须为 2–5 的整数」守卫拦截，不再进入计算。"
  },
  {
    "slug": "sports/shejiansanbubanjing",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n第 1 行「1」不是恰好两列完整数值（格式 x,y；不接受字母后缀或第三列）\n暂无计算记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「1 2 3\n第 1 行「1」不是恰好两列完整数值（格式 x,y；不接受字母后缀或第三列）\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/sleeping-bag-rating",
    "inputs": {
      "temp-slider": "42",
      "temp-input": "42",
      "sleeper-type": "normal"
    },
    "expect": [
      "环境温度须在 −40–20℃ 之间"
    ],
    "ref": "p4j：原用例注入 temp=42 并锚「夹取到上限 20」的计算结果，那正是缺陷本身（越界被静默截断并回写滑块后按边界推荐）。现数字框越界即停算并提示、不清旧推荐被覆盖；默认 temp=5 不含该串 ⇒ 强判别。"
  },
  {
    "slug": "sports/simulator-18",
    "inputs": {
      "trials": "42",
      "prob": "42"
    },
    "expect": [
      "42\n42\n模拟次数： 42 成功： 22 失败： 20 实际频率： 52.38% 理论概率：42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"trials\":\"42\",\"prob\":\"42\"}，输出区含「42\n42\n模拟次数： 42 成功： 22 失败： 20 实际频率： 52.38…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。注：第4批起参数编辑不再 oninput 自动重抽，RNG 抽取次数变化，成功数由旧 19 更新为 22（固定种子可重现）。"
  },
  {
    "slug": "sports/sheyangdonglixuebanshi",
    "inputs": {
      "rest": "42",
      "target": "42",
      "t50": "42"
    },
    "expect": [
      "42\n42\n42\n输入超出标示范围"
    ],
    "ref": "自动补强（B类零用例）：注入 rest=42/target=42/t50=42，rest 低于 50、target 低于 100 且不大于安静值，触发统一范围校验 ⇒ 输出「输入超出标示范围」提示；默认态不在范围外 ⇒ 不命中。第6批起三字段按标示范围校验，旧「目标VO2须大于安静VO2」通用文案仅在范围合规但关系不成立时出现。"
  },
  {
    "slug": "sports/shuimianhuifuzhiliang",
    "inputs": {
      "dur": "42",
      "deep": "42",
      "latency": "42",
      "awake": "42"
    },
    "expect": [
      "请填写有效的睡眠数据"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dur\":\"42\",\"deep\":\"42\",\"latency\":\"42\",\"awake\":\"42\"}，输出区含「分 睡眠恢复指数：45 · 恢复不足 ⚠️ 夜间醒来 42 次，扣减 15」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/speed-5",
    "inputs": {
      "v0": "42",
      "v1": "42",
      "t": "42",
      "m": "42"
    },
    "expect": [
      "42\n42\n42\n42\n0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"v0\":\"42\",\"v1\":\"42\",\"t\":\"42\",\"m\":\"42\"}，输出区含「42\n42\n42\n42\n0.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/sports-calculator",
    "inputs": {
      "pace-h": "42",
      "pace-m": "42",
      "pace-s": "42",
      "hrr-age": "42",
      "hrr-rest": "42",
      "cyc-chainring": "42",
      "cyc-cassette": "42",
      "cyc-wheel": "42",
      "cyc-cadence": "42",
      "orm-weight": "42",
      "orm-reps": "8",
      "slope-pct": "42",
      "slope-deg": "42",
      "conv-pace": "42",
      "conv-speed": "42",
      "pace-dist": "10"
    },
    "expect": [
      "53.2 kg 1RM (Epley) 52.1 kg 1RM (Brzycki) 52.7 kg 两种平均"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{pace-h/m/s=42、hrr-age/rest=42、cyc 四项=42、orm 42kg×8 次、slope 42、conv 42、pace-dist 10}，输出区含「53.2 kg 1RM (Epley) 52.1 kg 1RM (Brzycki) 52.7 kg 两种平均」（Epley 42×(1+8/30)=53.2、Brzycki 42×36/29=52.1、均值 52.7）；默认态（80kg×8 次 ⇒ 101.3/99.4/100.4）不含该串 ⇒ 强判别、零逃生。**原断言 `orm-reps=42` 的「50% 0.0 kg」已随 SF-N57 同批改写**——42 次超出公式适用范围，现直接停算提示、不生成负荷表。"
  },
  {
    "slug": "sports/sports-stats",
    "inputs": {
      "aMinutes": "42",
      "aDistance": "42",
      "aCal": "42",
      "aDate": "abc123测试",
      "aSport": "骑行"
    },
    "expect": [
      "1.00 分/km"
    ],
    "ref": "Q 批同批改写（SF-N110 新增心率输入与配速/心率趋势段后原锚失效）：原锚是「输入回显 + 记录行」的连续串，输入回显本身零判别力，新增 aHr 输入后序列即断裂。改为纯计算锚：42 min ÷ 42 km = 1.00 min/km（配速趋势里的平均值与滚动均值两处出现）；默认空数据态只显示「— 分/km」⇒ 不命中。"
  },
  // ── Q 批：配速 / 心率趋势与滚动均值（承诺未实现 → 补实现）────────────────
  {
    slug: "sports/sports-stats",
    inputs: { aMinutes: "60", aDistance: "10", aCal: "500", aHr: "150" },
    expect: ["6.00 分/km", "平均心率 150 bpm"],
    ref: "SF-N110：60 min ÷ 10 km = 6.00 min/km（配速趋势的平均值与滚动均值两处）；平均心率 150 bpm。默认空数据态显示「— 分/km」与「平均心率 — bpm」⇒ 两串均不命中。",
  },
  {
    slug: "sports/sports-stats",
    inputs: { aMinutes: "48", aDistance: "8", aCal: "420", aHr: "158", maWindow: "14" },
    expect: ["近 14 条滚动均值"],
    ref: "SF-N110 窗口切换：maWindow=14 ⇒ 配速与心率的滚动均值说明都改为「近 14 条」；默认窗口 7 ⇒ 只出现「近 7 条滚动均值」，该串不命中。",
  },
  {
    "slug": "sports/sports-schedule",
    "inputs": {
      "startDate": "",
      "goal": "muscle",
      "frequency": "4",
      "duration": "45"
    },
    "expect": [
      "请选择起始日期后再生成计划"
    ],
    "ref": "本卡：清空起始日期后不得静默使用当天日期生成；须提示选择日期并停止生成。页面初始化会显式填入今天，仅用户清空后触发守卫。"
  },
  {
    "slug": "sports/sports-reference",
    "inputs": {
      "windSpeed": "42",
      "diveDepth": "42",
      "vo2Value": "42",
      "climbSystem": "yds",
      "sleepSeason": "3season",
      "yogaDiff": "1",
      "yogaCount": "6",
      "vo2Method": "1.5mile"
    },
    "expect": [
      "体式 ⏱️ 30-60秒 3 坐立前屈 Paschimottanasana (Seated Forward Bend) 初级 📁 前屈体式 ⏱️ 45-60秒 4 猫牛式 Cat-Cow (Marjaryasana-Bitilasana)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"windSpeed\":\"42\",\"diveDepth\":\"42\",\"vo2Value\":\"42\",\"climbSystem\":\"yds\",\"sleepSeason\":\"3season\",\"yogaDiff\":\"1\",\"yogaCount\":\"6\",\"vo2Method\":\"1.5mile\"}，输出区含「体式 ⏱️ 30-60秒 3 坐立前屈 Paschimottanasana (S…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/swimming-stroke-efficiency",
    "inputs": {
      "stroke-count": "42",
      "swim-time": "42",
      "body-weight": "42",
      "pool-length": "50",
      "stroke-type": "backstroke"
    },
    "expect": [
      "式： DPS = 50 / 42 = 1.19 m SR = (42 / 42) x 60 = 6"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"stroke-count\":\"42\",\"swim-time\":\"42\",\"body-weight\":\"42\",\"pool-length\":\"50\",\"stroke-type\":\"backstroke\"}，输出区含「式： DPS = 50 / 42 = 1.19 m SR = (42 / 42)…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/stats-8",
    "inputs": {
      "matchMin": "42",
      "possMin": "42",
      "passTotal": "42",
      "passOk": "42",
      "oppTotal": "42",
      "oppOk": "42"
    },
    "expect": [
      "本方控球率： 100.00%",
      "本方每分钟传球： 1.00"
    ],
    "ref": "Q 批同批改写（SF-N112 新增射门/xG 输入后失效）：原锚是「6 个输入回显 + 控球率行」，输入回显本身零判别力，且新增 4 个输入后回显序列变成 10 项直接不匹配。改为纯计算锚：42/42 分钟 ⇒ 控球率 100.00%，42 次传球 ÷ 42 分钟 ⇒ 每分钟 1.00 次；默认 52/90 与 480/90 ⇒ 57.78% / 5.33，两串均不命中 ⇒ 强判别。"
  },
  {
    "slug": "sports/strength-5",
    "inputs": {
      "total": "42",
      "days": "8"
    },
    "expect": [
      "周训练天数需在 2–7 天之间"
    ],
    "ref": "SF-N113 同批改写：原用例注入 days=42 并锚「 Z1-Z2 · 1 分钟 第十一日」——那正是缺陷本身（「每周」计划排出第 11~14 天，max=14 且只校验 d>=2）。修复后 max=7、校验 2<=d<=7，注入 8 即停算提示。默认 360/6 有效，该串不命中 ⇒ 强判别。"
  },
  {
    "slug": "sports/strength-5",
    "inputs": {
      "total": "420",
      "days": "7"
    },
    "expect": [
      "周日 · 低强度 Z1-Z2 · 84 分钟"
    ],
    "ref": "SF-N113 边界包含性：7 天为上限且合法，总 420 min 极化拆分 ⇒ 每天 84 min 低强度，第 7 行排到「周日」（原实现 max=14，第七天之后还能排第八天）。默认 6 天只到周六，该串不命中。"
  },
  {
    "slug": "sports/tester-1",
    "inputs": {
      "bw": "42",
      "added": "42",
      "reps": "42",
      "move": "pullup",
      "posture": "0.70"
    },
    "expect": [
      "力竭次数需在 1–30 次之间"
    ],
    "ref": "SF-N114 修复后改写：原用例注入 reps=42 并锚「-4.80 倍体重」，那正是缺陷本身（Brzycki 36/(37−42) 得负值、均值被拉成负数）。现 reps>30 直接停算并提示「力竭次数需在 1–30 次之间」；默认 reps=10 不含该串 ⇒ 强判别。"
  },
  {
    "slug": "sports/tester-1",
    "inputs": { bw: "80", move: "pushup", posture: "0.41", added: "5", reps: "15" },
    "expect": [
      "自重负荷比例 41% × 体重 80 kg + 附加负重 5 kg = 37.8 kg",
      "59.3"
    ],
    "ref": "SF-N115 + SF-N116：上斜（手撑高台）从与脚垫高合并的 0.70 拆出为 0.41；俯卧撑分支改为「体重 × 姿势系数 + 附加负重」（原只读 added 于引体分支，负重预设的 5 kg 被吞）。算：80×0.41+5=37.8；Epley 37.8×1.5=56.7、Brzycki 37.8×36/22=61.85 ⇒ 均值 59.3。默认态（70/标准 0.64/0）不含该串。"
  },
  {
    "slug": "sports/tester-1",
    "inputs": { bw: "80", move: "pushup", posture: "0.70", added: "0", reps: "20" },
    "expect": [
      "不参与（次数 >15，公式发散）",
      "1.17"
    ],
    "ref": "SF-N114：r>15 时 Brzycki 的 36/(37−r) 发散（r=36 时 1612.8 kg、r=37 时无穷大、r=38 时负值），故只在 r≤15 时分参与均值。算：负荷 80×0.70=56，Epley 56×(1+20/30)=93.33 ⇒ 相对力量 1.17（默认 70/10 为 1.33，不撞）。「93.3」不可作锚——默认态同值，会被判逃生项。"
  },
  {
    "slug": "sports/tester-8",
    "inputs": {
      "vo2max": "42",
      "weight": "42",
      "duration": "300",
      "avgVo2": "30",
      "restVo2": "3.5",
      "exercise": "1"
    },
    "expect": [
      "您的MAOD为60.0ml/kg，属于良好水平。"
    ],
    "ref": "SF-N118 修复后改写（原「B类零用例」注入全 42，其中 restVo2=42 越界、旧实现只 `||3.5` 兜底不校验，故能出结果——那正是缺陷）。新增校验后改注入合法值：durMin=5，需氧 42×42×5/1000=8.82 L、摄氧 30×42×5/1000=6.30 L ⇒ 氧亏 2.52 L、单位体重 60.0 ml/kg「良好」。默认 50/70/90/45/3.5 ⇒ 5.0「较弱」，不撞该串。"
  },
  {
    "slug": "sports/tester-8",
    "inputs": { vo2max: "50", weight: "70", duration: "90", avgVo2: "60", restVo2: "3.5", exercise: "0" },
    "expect": [
      "不能高于 VO2max（50）"
    ],
    "ref": "SF-N118：avgVo2 60 > VO2max 50 时原实现算出 −50.0 ml/kg 并照常判级（把物理上不可能的负氧亏当结果）。现停算并提示「运动中平均摄氧量（60）不能高于 VO2max（50）：否则需氧量小于摄氧量、累积氧亏为负值，无物理意义」。默认 avgVo2 45 < 50 ⇒ 不含该串。"
  },
  {
    "slug": "sports/tester-8",
    "inputs": { vo2max: "50", weight: "70", duration: "3600", avgVo2: "45", restVo2: "3.5", exercise: "0" },
    "expect": [
      "全力运动持续时间需在 10–600 秒之间"
    ],
    "ref": "SF-N117：原实现完全不校验时长上限（输入 max=600 形同虚设），三个预设写死 5400/2700/3600 秒，按公式算出 900/450/1020 ml/kg（优秀阈值的 6–15 倍）仍判「优秀」——MAOD 是 2–10 分钟超极量指标，稳态长时运动不适用。现越界即停算；预设同批改为 180/240/300 秒。默认 90 秒不撞。"
  },
  {
    "slug": "sports/tester-7",
    "inputs": {
      "vo2max": "42",
      "atHr": "42",
      "maxHr": "42",
      "age": "42",
      "rhr": "42",
      "gender": "1"
    },
    "expect": [
      "最大心率必须大于静息心率"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"vo2max\":\"42\",\"atHr\":\"42\",\"maxHr\":\"42\",\"age\":\"42\",\"rhr\":\"42\",\"gender\":\"1\"}，输出区含「/kg/min) 42 无氧阈心率 100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/time-31",
    "inputs": {
      "total": "42",
      "rounds": "42",
      "rest": "42"
    },
    "expect": [
      "回合数须为 1–10 的整数"
    ],
    "ref": "P5 卡片19：回合数 42 超出页面声明的 1–10 可排程范围，旧实现只校验正整数即逐回合渲染；现上限守卫拦截，不进入时长/间歇计算。默认 3 回合不命中 ⇒ 强判别。"
  },
  {
    slug: "sports/time-31",
    inputs: { total: "6", rounds: "1", rest: "30" },
    expect: ["不存在回合间递增"],
    ref: "P5 卡片18：单回合时排程仅一个 100% 示例节奏档，说明文案不得再称「从首回合 95% 逐回合提升至末回合 105%」。独立复算单回合时长 6:00、无回合间梯度；默认 3 回合不命中该串 ⇒ 强判别。"
  },
  {
    slug: "sports/time-31",
    inputs: { total: "6", rounds: "1000000", rest: "30" },
    expect: ["回合数须为 1–10 的整数"],
    ref: "P5 卡片19：超大回合数（百万级）旧实现会逐回合同步渲染造成卡顿；现 n>10 直接拦截提示，不生成排程行。合法 1–10 整数不出现该提示。"
  },
  {
    "slug": "sports/training-planner",
    "inputs": {
      "level": "intermediate",
      "bodyPart": "upper",
      "days": "4",
      "goal": "muscle"
    },
    "expect": [
      "每周 4 天 · upper 训练 · 中级", "🎯 增肌", "哑铃飞鸟 3×12", "引体向上 4×8-10", "杠铃划船 4×8-10"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"level\":\"intermediate\",\"bodyPart\":\"upper\",\"days\":\"4\",\"goal\":\"muscle\"}，输出区含「每周 4 天 · upper 训练 · 中级 / 🎯 增肌 / 哑铃飞鸟 3×12 / 引体向上 4×8-10 / 杠铃划船 4×8-10」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。快照锚点已按当前静态动作表刷新。"
  },
  {
    "slug": "sports/tongqibizhifenxi",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n第 1 行「1」不是恰好两列完整数值（格式 VE,VO2；不接受字母后缀或第三列）\n暂无分析记录"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"data\":\"1\\n2\\n3\"}，输出区含「1 2 3\n请输入至少 4 组有效的 VE,VO2 数据（按强度递增）\n暂无分析…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/wangqiudefenlvfenxi",
    "inputs": {
      "total": "150",
      "ace": "20",
      "df": "3",
      "firstIn": "58",
      "p1w": "60",
      "p2w": "25",
      "rt": "180",
      "rw": "85",
      "bpFace": "12",
      "bpSave": "9"
    },
    "expect": [
      "13.3% ACE 率",
      "39.7% 二发得分率"
    ],
    "ref": "自动补强（B类零用例，SF-N119/N120 后重写）：注入非默认输入{\"total\":\"150\",\"ace\":\"20\",\"df\":\"3\",\"firstIn\":\"58\",\"p1w\":\"60\",\"p2w\":\"25\",\"rt\":\"180\",\"rw\":\"85\",\"bpFace\":\"12\",\"bpSave\":\"9\"}，输出含「13.3% ACE 率」（ACE 20/总150 ⇒ 13.3%，默认态 8.0% 不命中）与「39.7% 二发得分率」（二发得分 25/二发球 63 ⇒ 39.7%，默认态 51.4% 不命中）；两条均依赖注入且不在默认态出现 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/xuerusuanyuzhiceding",
    "inputs": {
      "data": "1\n2\n3"
    },
    "expect": [
      "第 1、2、3 行格式无效"
    ],
    "ref": "严格解析：单行非两列数值判为格式无效并指明行号，不再静默跳过；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  // ── SF-N126 时长填充（W 批修复）──
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "intermediate", duration: "60", focus: "all" },
    expect: ["60 min"],
    ref: "SF-N126：原主体循环在 12 式池耗尽即停、保持时长不缩放，60 分钟只排 ~18 分钟。现主体按 targetSec 缩放填充，60 分钟 ⇒ 摘要「60 min」（默认 30 分钟 ⇒ 30 min，零逃生；旧实现 60 分钟仅 ~18 min 故该串不命中）。"
  },
  // ── SF-N127 混合难度徽章（W 批修复）──
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "mixed", duration: "30", focus: "all" },
    expect: ["混合"],
    ref: "SF-N127：原 LEVEL_NAMES 无 mixed 键，混合难度徽章渲染「undefined」。现已补 mixed→混合，摘要难度显示「混合」（默认 intermediate ⇒ 中级，零逃生）。"
  },
  // ── SF-N128 池不足不跨级混入高级（W 批修复）──
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "beginner", duration: "15", focus: "relax" },
    expect: ["放松修复"],
    ref: "SF-N128：原池<5 时 POSES.slice() 跨级混入高级体式仍标「初级」。现已改为同难度扩展（不跨级），beginner+relax 仅含初级体式、重点标「放松修复」（默认 all ⇒ 综合练习，零逃生）。「序列不含高级/中级体式」由 _verify_sports_batch_w.mjs 运行期断言（HEAD 回退会混入头倒立/蝎子式/手倒立等）。"
  },
  {
    "slug": "sports/yumaoqiushaqiuxiaolv",
    "inputs": {
      "speed": "42",
      "total": "42",
      "win": "42",
      "err": "42"
    },
    "expect": [
      "得分与失误均不能超过总次数且得分+失误≤总次数"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"speed\":\"42\",\"total\":\"42\",\"win\":\"42\",\"err\":\"42\"}，速度低于 50 km/h 且得分+失误 84>总次数 42，输出区为无效输入提示；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "sports/calc-angle-slope",
    "inputs": {
      "v1": "",
      "v2": ""
    },
    "expect": [
      "请填写垂直落差与水平距离后再计算"
    ],
    "ref": "空态守卫：两项留空 ⇒ 提示「请填写垂直落差与水平距离后再计算」，且不输出任何数值。"
       + "默认 v1=10/v2=100 输出 1 : 10.00 / 10.00% / 5.71°，不含该提示 ⇒ 注入失败不命中。"
  },
  {
    "slug": "sports/calc-angle-slope",
    "inputs": {
      "v1": "10",
      "v2": "0"
    },
    "expect": [
      "水平距离需大于 0，垂直落差不能为负"
    ],
    "ref": "零水平距离守卫：run=0 时坡度无定义，改为提示「水平距离需大于 0，垂直落差不能为负」，"
       + "不输出 Infinity / 90°。默认 v2=100 正常输出 1 : 10.00 / 10.00% / 5.71°，不含该提示 ⇒ 可判别。"
  },
  {
    "slug": "sports/convert-29",
    "inputs": {
      "kick": "",
      "height": ""
    },
    "expect": [
      "请填写踢腿高度、身高后再计算"
    ],
    "ref": "空态守卫：两项留空 ⇒ 提示，不再输出「柔韧指数 = NaN / 踢腿点距头顶 = 0.0 cm」。"
       + "默认 kick=120/height=170 输出「柔韧指数 = 70.59」，不含该提示 ⇒ 可判别。"
  },
  {
    "slug": "sports/convert-29",
    "inputs": {
      "kick": "120",
      "height": "0"
    },
    "expect": [
      "身高必须大于 0 后再计算"
    ],
    "ref": "身高为 0 时柔韧指数无意义（旧实现 kick/0×100 = Infinity）：显式提示并拒绝计算。"
       + "默认身高 170 输出「柔韧指数 = 70.59」，不含该提示 ⇒ 可判别。"
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "5", r1: "", r2: "", r3: "", r4: "", r5: "", unit: "0" },
    clicks: ["['r1','r2','r3','r4','r5'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';});calc()"],
    expect: ["请至少填写 2 次有效成绩（0 也计为有效成绩）"],
    ref: "空态守卫（2026-11-05）：清空 5 次成绩后旧实现把空串 `+''=0` 当有效成绩，算出 avg=0 / SD=0 / CV=0% 并给出「极稳定 + 动作稳定性良好」结论；现跳过空串、按有效次数不足提示。⚠ 成绩 0（试举失败）仍计为有效成绩。注入 10/12/11/9/14 用例断 15.36% ⇒ 两态互斥。",
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "3", r1: "10", r2: "11", r3: "10.5", unit: "0" },
    expect: ["3.89%", "较稳定"],
    ref: "P5 卡片14：有效 CV 须赋给展示变量。独立复算 mean=10.5，方差=(0.25+0.25+0)/3=0.1667，SD=0.4082，CV=3.89%（≤5 ⇒ 较稳定）。旧实现有效分支未给 cvText 赋值，卡片/表格/复制报告显示 undefined；现统一按百分比 toFixed(2) 输出。",
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "5", r1: "", r2: "", r3: "", r4: "", r5: "", unit: "0" },
    clicks: ["['r1','r2','r3','r4','r5'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';});calc();var snap=document.getElementById('res').dataset.copyValue;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='COPY '+(snap===undefined?'OK':'BAD');"],
    expect: ["COPY OK"],
    ref: "P5 卡片15：有效计算后清空成绩、有效样本不足两项时，复制缓存须清除；旧实现 copyValue 残留，仍可复制上一次评分。探针断言空态后 dataset.copyValue 不存在。",
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "3", r1: "", r2: "10", r3: "20", unit: "0" },
    expect: ["缺测", "15.000", "33.33%"],
    ref: "P5 卡片16：缺测试次保留原始编号并标注缺测，不被重新编号。独立复算有效成绩 10/20 ⇒ avg=15.000，偏差平方和=25+25=50，方差=25，SD=5.000，CV=5/15×100=33.33%。明细第 1 次显示「—（缺测）」，第 2 次 10、第 3 次 20，不得把 10 标成第 1 次。默认态 10.5/10.3/10.7/10.2/10.6 ⇒ CV 1.77%，三锚均不命中。",
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "20", r1: "10", r2: "11", r3: "10.5", r4: "", r5: "", unit: "0" },
    expect: ["试次次数须为 2–5 的整数"],
    ref: "P5 卡片17：输入框原标注 2–20 但仅 5 个槽位、旧代码 n>8 夹到 8 且找不到 r6 即停止。现 n 越界（20）须拦截并提示，不产出旧结果。合法 2–5 整数不出现该提示。",
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "8", r1: "10", r2: "11", r3: "10.5", unit: "0" },
    expect: ["试次次数须为 2–5 的整数"],
    ref: "P5 卡片17 上边界：n=8 超出实际支持的 5 槽位，同样拦截；旧实现曾按前 8 次循环、缺槽即止。",
  },

  // ── N 批：年龄常模失效 / 时间兜底 / 减速峰值功率 ──────────────────
  {
    slug: "sports/pingheng-biyandanjiao-shichang",
    inputs: { v0: "8", v1: "75" },
    expect: ["不适用（年龄 ≥70）", "跌倒风险偏高（<10 s）"],
    ref: "SF-N91：年龄 75 ⇒ 常模 (70−75)×0.4 = −2.0 ≤ 0，比值无意义；修复前比值为负、评级判据 A≥常模×1.5（8≥−3）恒成立 ⇒ 永远「平衡优秀」。现改绝对时长分档：8 s <10 s ⇒ 跌倒风险偏高。默认 30/40 ⇒ 12.0 / 2.50 / 平衡优秀，两串均不命中。",
  },
  {
    slug: "sports/pingheng-biyandanjiao-shichang",
    inputs: { v0: "35", v1: "75" },
    expect: ["绝对时长良好（≥30 s）"],
    ref: "SF-N91 反向档：年龄 75、时长 35 s ⇒ ≥30 s 判「绝对时长良好」；默认态（30 s/40 岁 ⇒ 平衡优秀）与跌倒风险档均不含该串 ⇒ 强判别。",
  },
  {
    slug: "sports/pingheng-biyandanjiao-shichang",
    inputs: { v0: "-1", v1: "50" },
    dumpIds: ["res"],
    expect: ["站立时长不能为负数"],
    ref: "站立时长 -1 s 为负数，须拦截；0 s 是合法输入（立即失衡），不得按未填写或负数处理。"
  },
  {
    slug: "sports/estimate-tester",
    inputs: { method: "1", time: "0" },
    expect: ["1.5 英里跑时间需大于 0 秒"],
    ref: "SF-N93：时间填 0 时修复前 `+value||1` 兜底成 1 秒 ⇒ VO2max = 483÷(1/60)+3.5 ≈ 28983.5 ml/kg/min 并照常给出等级；现停算提示。默认 method 0 走 Cooper 分支，该串不出现。",
  },
  {
    slug: "sports/estimate-tester",
    inputs: { method: "0", distance: "400" },
    expect: ["12 分钟跑距离需大于 504.9 米"],
    ref: "SF-N93 姊妹缺陷：距离 400 m ⇒ Cooper 分子 400−504.9 < 0，修复前被 `if(vo2max<0)vo2max=0` 硬钳成 0.0 并输出「体能等级 很差」；现停算。默认 2400 m 不触发。",
  },
  {
    slug: "sports/speed-5",
    inputs: { v0: "15", v1: "5", t: "2", m: "80" },
    expect: ["-6000.0", "减速（制动）段合力与速度反向"],
    ref: "SF-N104：v0=15→v1=5 为减速，a=−5.00 m/s²、F=−400.0 N；修复前峰值功率取 F×末速 = −400×5 = −2000.0（比初速处 −6000.0 还小，峰值判反）。现取高速端 = −400×15 = −6000.0，并补减速说明。默认 0/8/3/70 为加速段、无负值 ⇒ 两串均不命中。",
  },
  {
    slug: "sports/speed-5",
    inputs: { v0: "6", v1: "6", t: "2", m: "70" },
    dumpIds: ["res"],
    expect: ["匀速过程", "合力为零"],
    ref: "v0=v1=6 ⇒ a=0（|a|≤1e-9）须判匀速过程、合力为零；旧逻辑 a>=0 一律标「加速过程」，零加速度被误判为加速。"
  },

  // ── O 批：0 睡眠保底分 / 负值控球率 / 零分母比较 ──────────────────
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "0", deep: "20", latency: "15", awake: "0" },
    expect: ["睡眠时长需大于 0 h"],
    ref: "SF-N102：0 h 睡眠被四档保底分托到 0.45×35 + 0.35×100 + 0.20×100 = 70.75 → 判「恢复良好」，原审计组合（0 h/0%/0 min）得 55「恢复一般」。无睡眠即无评估对象，现停算。默认 7.5 h 不触发该串。",
  },
  {
    slug: "sports/stats-8",
    inputs: { matchMin: "90", possMin: "-10", passTotal: "400", passOk: "300", oppTotal: "300", oppOk: "240" },
    expect: ["比赛数据不能为负数"],
    ref: "SF-N111：控球时间填 −10 时原实现只校验 pm>mm（−10>90 不成立）⇒ 本方控球率 −11.11%、对手 111.11%。现负值直接停算。默认 90/52 不触发。",
  },
  {
    slug: "sports/stats-8",
    inputs: { matchMin: "90", possMin: "52", passTotal: "480", passOk: "408", oppTotal: "0", oppOk: "0" },
    expect: ["对手传球总数为 0，无法比较"],
    ref: "SF-N111 姊妹缺陷：对手传球总数 0 时对手成功率记 0，差值恒为正 ⇒ 永远判「本方占优」。现判为不可比较并显示「—」。默认 320/240 正常比较 ⇒ 不命中。",
  },

  // ── Q 批：射门 / 射正 / 进球 / xG（承诺未实现 → 补实现）────────────────
  {
    slug: "sports/stats-8",
    inputs: { matchMin: "90", possMin: "54", passTotal: "500", passOk: "420", oppTotal: "300", oppOk: "240",
      shots: "20", shotsOn: "9", goals: "4", xg: "2.5" },
    expect: ["本方射正率： 45.00%", "射门转化率（进球 ÷ 射门）： 20.00%", "射正转化率（进球 ÷ 射正）： 44.44%", "进球 − xG： +1.50"],
    ref: "SF-N112：射正率 = 9/20 = 45.00%；射门转化率 = 4/20 = 20.00%；射正转化率 = 4/9 = 44.44%；进球 − xG = 4 − 2.5 = +1.50（优于期望）。默认 12/5/2/1.85 ⇒ 41.67% / 16.67% / 40.00% / +0.15，四条锚在默认态全不命中。",
  },
  {
    slug: "sports/stats-8",
    inputs: { matchMin: "90", possMin: "54", passTotal: "500", passOk: "420", oppTotal: "300", oppOk: "240",
      shots: "15", shotsOn: "6", goals: "1", xg: "" },
    expect: ["未填写 xG，不做期望进球比较"],
    ref: "SF-N112：xG 留空时不做期望进球比较（默认 1.85 有值 ⇒ 走比较分支，不含该串）。",
  },
  {
    slug: "sports/stats-8",
    inputs: { matchMin: "90", possMin: "54", passTotal: "500", passOk: "420", oppTotal: "300", oppOk: "240",
      shots: "10", shotsOn: "4", goals: "5", xg: "1.2" },
    expect: ["进球数不能多于射正次数（进球必为射正）"],
    ref: "SF-N112 校验：进球 5 > 射正 4 不可能成立（进球必为射正），停算提示；默认 2 ≤ 5 不触发。",
  },
{ slug:"sports/assessor-hardness", inputs:{"force":"","painTolerance":"","years":"","recovery":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"sports/tester-8", inputs:{"vo2max":"","weight":"","duration":"","avgVo2":"","restVo2":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
  // ── 第823批：高海拔跨阈值当日分段 ──
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "2900", "target-alt": "4000", "daily-gain": "1000" },
    dumpIds: ["result"],
    expect: ["第 1 天 行进 3300m +400m"],
    ref: "起点 2900m、日增 1000m：当天先 100m 到 3000m，再按 3000–5500 区间加 300m，实际 +400 到 3300m；旧实现整日按低区间限制直接 +1000 到 3900m。默认 0/5000/500 第 1 天 +500 到 500m 不命中。"
  },
  // ── 第823批：铁三缺项与分秒范围 ──
  {
    slug: "sports/triathlon-transition",
    inputs: { "swim-time": "25:00", "t1-time": "", "bike-time": "1:10:00", "t2-time": "3:45", "run-time": "1:45:00" },
    dumpIds: ["result"],
    expect: ["请填写全部五个分段；未参加或未计时请明确填 0:00 / 0:00:00"],
    ref: "T1 留空 ⇒ 旧 parseTime 返回 0 仍给出完整总成绩；现区分未填与合法 0，要求五段齐全。默认空全部本就提示，但注入前四项后仍缺 T1，只有新守卫会输出该句。"
  },
  {
    slug: "sports/triathlon-transition",
    inputs: { "swim-time": "25:00", "t1-time": "4:30", "bike-time": "1:90:00", "t2-time": "3:45", "run-time": "1:45:00" },
    dumpIds: ["result"],
    expect: ["分、秒须小于 60（如 1:90:00 非法）"],
    ref: "骑车 1:90:00 ⇒ 旧实现接受 90 分钟并折算 2:30:00；现校验每段分/秒 <60 并停算。默认空态提示缺段，不出现该格式句。"
  },
  // ── 第823批：攀岩布点撤销安全结论 ──
  {
    slug: "sports/analysis-spacing",
    inputs: { spacing: "2.5", angle: "55", force: "15", rating: "22", routeLen: "28" },
    dumpIds: ["res"],
    expect: ["理想静力模型演示，不是现场布点安全结论", "不能据此判定现场安全"],
    ref: "模型比值 2.60 旧实现给「安全裕度充足」；现所有区间均改为模型演示 + 现场评估提示，不得出现安全充足结论。默认 2.0/60/12/25/30 同样标注。"
  },
  // ── 第823批：射击环值波动不等于弹着集中 ──
  {
    slug: "sports/analysis-20",
    inputs: { shots: "10,10,10,10", sys: "10.9" },
    dumpIds: ["res"],
    expect: ["环值波动小", "不能证明弹着集中"],
    ref: "四发同为 10 环 ⇒ SD=0；旧实现判「优秀（动作一致性高）」并称 SD 越小弹着越集中。现只称环值波动小，并明确无方向信息、SD=0 不能证明集中。"
  },
  // ── 第823批：双列解析拒绝字母后缀/第三列 ──
  {
    slug: "sports/shejiansanbubanjing",
    inputs: { data: "10abc,20\n1,2\n3,4" },
    dumpIds: ["res"],
    expect: ["第 1 行「10abc,20」不是恰好两列完整数值"],
    ref: "旧 parseFloat 把 10abc 当 10，仍继续算质心；现逐行严格校验恰好两列、完整数值并标出错误行。正常数据 1,0/3,0/5,0 不出现该句。"
  },
  {
    slug: "sports/tongqibizhifenxi",
    inputs: { data: "12,1.2\n24,1.8,9\n38,2.4\n55,3.0" },
    dumpIds: ["res"],
    expect: ["第 2 行「24,1.8,9」不是恰好两列完整数值"],
    ref: "旧实现只取前两列、忽略第三列 9；现要求每行恰好两列并停算。默认六行正常数据不命中。"
  },
  // ── 第823批：概率模拟非法次数/概率 ──
  {
    slug: "sports/simulator-18",
    inputs: { trials: "0", prob: "50" },
    dumpIds: ["res"],
    expect: ["模拟次数须为 1–10000 的整数"],
    ref: "次数 0 ⇒ 旧实现 Math.min(0||100,10000)=100 静默替换；现要求 1–10000 整数。默认 100 不出现。"
  },
  {
    slug: "sports/simulator-18",
    inputs: { trials: "2.5", prob: "150" },
    dumpIds: ["res"],
    expect: ["模拟次数须为 1–10000 的整数"],
    ref: "小数次数会让循环次数与分母不一致；概率 150% 必须拦截。默认 100/50 不出现。"
  },
  // ── 第823批：跆拳道次数与成功率 ──
  
  
  {
    slug: "sports/taiquandao-hengti-xiapi-defen",
    inputs: { v0: "6", v1: "4", aTry: "10", aHit: "11", bTry: "8", bHit: "4" },
    dumpIds: ["res"],
    expect: ["有效次数不能超过尝试次数"],
    ref: "有效 11 > 尝试 10 不可能成立，必须停算；默认 6/10 合法，不出现该句。"
  },
  {
    slug: "sports/taiquandao-hengti-xiapi-defen",
    inputs: { v0: "-1", v1: "4" },
    dumpIds: ["res"],
    expect: ["两个得分须为非负有效数值"],
    ref: "横踢得分 -1 为负数，须拦截并提示非负；旧任务称得分未阻止负值，现源码 A<0||B<0 已守卫，回归锁定。"
  },
  {
    slug: "sports/taiquandao-hengti-xiapi-defen",
    inputs: { v0: "0", v1: "0" },
    dumpIds: ["res"],
    expect: ["总分", "0.0"],
    ref: "明确填 0 得分是合法输入（立即得 0 分），不得按未填写处理；总分 0.0、平均分 0.0、分差 0.0。"
  },
  {
    slug: "sports/taiquandao-hengti-xiapi-defen",
    inputs: { v0: "6", v1: "4", aTry: "20", aHit: "12", bTry: "10", bHit: "5" },
    clicks: ["swapValues()"],
    dumpIds: ["res"],
    expect: ["50.0%", "60.0%"],
    ref: "互换应交换两组完整技术记录：横踢 20/12=60%、下劈 10/5=50%，互换后横踢变为 10/5=50.0%、下劈变为 20/12=60.0%；旧版只交换得分、次数留在原侧，成功率与动作错位。"
  },
  // ── 第823批：HRV 非法间期不跨点拼接 ──
  {
    slug: "sports/heart-rate-2",
    inputs: { rrData: "800,错误,900" },
    dumpIds: ["res"],
    expect: ["第 2 个间期「错误」无效"],
    ref: "旧实现过滤无效值后用 800/900 当相邻点算 RMSSD；现逐项校验并在错误处停止。合法序列 800 820 780 810 790 830 不出现。"
  },
  {
    slug: "sports/heart-rate-2",
    inputs: { rrData: "800,,900,850" },
    dumpIds: ["res"],
    expect: ["已跳过 1 个空段/缺失间期", "第 2 段", "邻接关系"],
    ref: "2026-12-02 第2批：连续逗号不再静默折叠。800,,900,850 第 2 段为空 ⇒ 宽松模式跳过 1 个缺失间期并报位置与邻接关系可能改变；默认连续合法序列无空段提示 ⇒ 强判别。"
  },
  {
    slug: "sports/heart-rate-2",
    inputs: { rrData: "800,,900" },
    clicks: ["document.getElementById('strictMode').checked=true;calc();"],
    dumpIds: ["res"],
    expect: ["检测到 1 个空段/缺失间期", "严格模式下存在缺失即不出"],
    ref: "2026-12-02 第2批：严格模式勾选后，存在缺失间期即不给 RMSSD/SDNN 结论。未勾选(宽松)时继续出指标并跳过空段，不含严格模式停算句 ⇒ 强判别。"
  },
  {
    slug: "sports/heart-rate-2",
    inputs: { rrData: "800 900" },
    dumpIds: ["res"],
    expect: ["样本不足", "不足以给出恢复结论"],
    ref: "p5b 卡2：仅 2 个 R-R 间期旧实现仍按 RMSSD 评「优秀」并给训练建议。现 n<5 只展示数学计算并标「样本不足」，不出恢复结论与强度建议；默认 15 个间期不含该提示 ⇒ 强判别。"
  },
  // ── 第823批：折返跑距离必须为正 ──
  {
    slug: "sports/lingmin-zhefanpao-chengji",
    inputs: { v0: "-5", v1: "12" },
    dumpIds: ["res"],
    expect: ["折返跑距离须为大于 0"],
    ref: "距离 -5 时旧实现显示负速度/负配速；现要求距离与用时均为有限正数。默认 10/15 不出现。"
  },

    // ── 第825批：心率关系、负汗量、攻防枚举、关键分可选、跳远范围、睡眠整数、风速/压力口径 ──
  {
    slug: "sports/tester-7",
    inputs: { vo2max: "50", atHr: "200", maxHr: "190", age: "30", rhr: "60" },
    dumpIds: ["res"],
    expect: ["无氧阈心率 200 bpm 不能高于最大心率 190 bpm"],
    ref: "旧实现仍按 atHr/maxHr 输出区间；现 atHr>maxHr 停算。默认 170/190 不出现。"
  },
  {
    slug: "sports/dianjiezhi-diushi-buchong",
    inputs: { v0: "-1", v1: "40" },
    dumpIds: ["res"],
    expect: ["出汗量不能为负数"],
    ref: "旧实现 -1×40×23 得负钠损失；现非负校验。默认 1.5/40 不出现。"
  },
  {
    slug: "sports/analysis-19",
    inputs: { data: "1,发球,成功\n2,进攻,待定\n3,进攻,成功\n4,防守,失败" },
    dumpIds: ["res"],
    expect: ["有效回合： 2", "跳过行： 2"],
    ref: "旧实现把发球记防守成功、待定记进攻失败；现未知类型/结果跳过并计数。默认示例全为合法枚举行，不出现跳过 2。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "5", v3: "4", v4: "", v5: "" },
    dumpIds: ["res"],
    expect: ["未提供", "总得分率"],
    ref: "关键分两项留空是合法可选态；旧 parseFloat('')=NaN 触发整页无效。现显示未提供且继续算其他得分率。默认 2/5 不出现未提供。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "5", v3: "4", v4: "10", v5: "5" },
    dumpIds: ["res"],
    expect: ["不能大于关键分总数 5", "数据无效"],
    ref: "关键分得分 10 > 总数 5 不可能成立；旧 rate(10,5)=200%。现不计算关键分并提示。默认 2/5 不出现。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "5", v3: "4", v4: "", v5: "", v6: "14", v7: "11" },
    dumpIds: ["res"],
    expect: ["与全场记录 14 得 / 11 失不一致", "有无重复计入或遗漏"],
    ref: "第7批：默认相持 8/7、发球 5/4 ⇒ 合计 13 得 / 11 失；全场核对填 14 得 / 11 失，得分差 1 提示两环节可能未按互斥回合归类或有重复/遗漏。默认态 v6/v7 留空 ⇒ 不出现核对提示串，零逃生。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "5", v3: "4", v4: "", v5: "", v6: "13", v7: "11" },
    dumpIds: ["res"],
    expect: ["全场核对一致：两环节合计与全场记录相符"],
    ref: "第7批：全场 13 得 / 11 失与两环节合计 13/11 相符 ⇒ 核对一致。默认态不填全场 ⇒ 不含该串，零逃生。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "5", v3: "4", v4: "", v5: "", v6: "13" },
    dumpIds: ["res"],
    expect: ["全场核对仅填写一项"],
    ref: "第7批：全场核对只填得分未填失分 ⇒ 提示补全，不做核对。默认态 v7 留空且 v6 亦空 ⇒ 不命中，零逃生。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "5", v3: "4" },
    clicks: ["localStorage.removeItem(historyKey());liveCalc();var n1=JSON.parse(localStorage.getItem(historyKey())||'[]').length;calc();var n2=JSON.parse(localStorage.getItem(historyKey())||'[]').length;calc();var n3=JSON.parse(localStorage.getItem(historyKey())||'[]').length;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HIST '+(n1===0&&n2===1&&n3===1?'OK':'BAD '+n1+'/'+n2+'/'+n3);"],
    expect: ["HIST OK"],
    ref: "P5 卡片4：实时输入走 liveCalc→calc(false)，只刷新结果不写历史；显式 calc() 才写入；相同快照去重。探针断言 n1=0（实时未写）、n2=1（首次计算写入）、n3=1（重复快照不二次写入）。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "1.5", v1: "7", v2: "5", v3: "4" },
    dumpIds: ["res"],
    expect: ["相持与发球的得分/失分须为 0–200 的非负整数"],
    ref: "P5 卡片6：相持得分 1.5 属小数回合，须拦截、不参与得分率计算；旧实现只查 0–200 范围放行。默认 8 为整数 ⇒ 不命中。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "-1", v2: "5", v3: "4" },
    dumpIds: ["res"],
    expect: ["相持与发球的得分/失分须为 0–200 的非负整数"],
    ref: "P5 卡片6：失分 -1 为负数，须拦截；不得出现负回合得分率。默认 7 合法 ⇒ 不命中。"
  },
  {
    slug: "sports/pingpangqiu-xiangchi-faqiu-defen",
    inputs: { v0: "8", v1: "7", v2: "201", v3: "4" },
    dumpIds: ["res"],
    expect: ["相持与发球的得分/失分须为 0–200 的非负整数"],
    ref: "P5 卡片6：发球得分 201 超出 0–200 上限，须拦截。默认 5 合法 ⇒ 不命中。"
  },
  {
    slug: "sports/jixianwei-kuai-man-leixingtuice",
    inputs: { v0: "-10", v1: "5" },
    dumpIds: ["res"],
    expect: ["立定跳远成绩需为大于 0 且不超过 500 cm"],
    ref: "旧实现 -10/5=-2 仍输出慢肌主导；现负跳远停算。默认 240/5 不出现。"
  },
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "7.5", deep: "20", latency: "15", awake: "2.5" },
    dumpIds: ["res"],
    expect: ["夜醒次数为非负整数"],
    ref: "旧实现 2.5 次×3 得 7.5 分扣减；现要求整数。默认 1 次不出现。"
  },
  { slug: "sports/sports-reference", inputs: { vo2Method: "cooper", vo2Value: "100" }, clicks: ["calcVo2()"], dumpIds: ["vo2Result"], expect: ["无法给出正的 VO2max 估算"], ref: "p4j：Cooper 100m 公式结果为负，旧钳为 0 仍评「差」；现非正结果停算不分级。" },
  { slug: "sports/sports-reference", inputs: { vo2Method: "1.5mile", vo2Value: "0.1" }, clicks: ["calcVo2()"], dumpIds: ["vo2Result"], expect: ["超出可信范围"], ref: "p4j：1.5 英里用时 0.1 分钟推算 4833.5 ml/kg/min，旧照常评级；现 >90 可信上限拦截不予评级。" },
  {
    slug: "sports/sports-reference",
    inputs: { windSpeed: "19" },
    dumpIds: ["windResult"],
    expect: ["5.28", "输入风速 m/s"],
    ref: "19 km/h ÷ 3.6 = 5.28 m/s；旧显示蒲福 3 级代表值 3 m/s。默认 20 km/h 不出现 5.28。"
  },
  {
    slug: "sports/sports-reference",
    inputs: { windSpeed: "50" },
    dumpIds: ["windResult"],
    expect: ["四季帐（加固）", "不构成抗风安全保证"],
    ref: "P5 卡片23：50 km/h 对应蒲福 7 级，参考品类取自风级表「四季帐（加固）」；旧固定上限表把三季帐 ≤50 也判为可推荐，与速查表矛盾。独立核对：50≥50 落 7 级档；输出须含免责说明，不把品类固定风速当安全保证。默认 20 km/h 不命中该品类串。"
  },
  {
    slug: "sports/sports-reference",
    inputs: { diveDepth: "0" },
    dumpIds: ["diveResult"],
    expect: ["1.00atm", "保守查表深度", "10m"],
    ref: "输入 0 m 绝对压力应为 1.00 atm；旧按 10 m 表项显示 2.0 atm。默认 30 m 不出现 1.00atm。"
  },

// ── 第824批：秒进位、零值、整数与矛盾数据 ──
  {
    slug: "sports/time-31",
    inputs: { total: "8.985", rounds: "3", rest: "0" },
    dumpIds: ["res"],
    expect: ["3:00"],
    ref: "8.985/3=2.995 分钟 ⇒ 旧实现 floor 2 + round(0.995×60)=60 显示 2:60；先取整总秒 180 ⇒ 3:00。默认 6/3=2:00 不含 3:00。"
  },
  {
    slug: "sports/lanqiumingzhonglv-lanbanxiaolv",
    inputs: { opporeb: "0" },
    dumpIds: ["rebounds"],
    expect: ["100.0%"],
    ref: "对手前场篮板填 0 是合法数据；旧 opt()||12 会换成 12，算出约 41%。现只有留空才用默认，0 原样参与 ⇒ 后场篮板率 100.0%。默认态约 41%，不含 100.0%。"
  },
  {
    slug: "sports/convert-47",
    inputs: { w: "100", r: "2.5" },
    dumpIds: ["res"],
    expect: ["重复次数需为整数"],
    ref: "旧实现直接套 2.5 次算 108.3 kg；现小数次数直接停算。默认 5 次不出现该句。"
  },
  {
    slug: "sports/convert-47",
    inputs: { w: "100", r: "1" },
    dumpIds: ["res"],
    expect: ["实测 1 次即 1RM 本身", "100.0 kg"],
    ref: "1 次本身就是实测 1RM；旧 Epley 得 103.3 kg 高于输入重量。现按实测输出 100.0 kg。默认 5 次不出现。"
  },
  {
    slug: "sports/sports-calculator",
    inputs: { "pace-h": "0", "pace-m": "29", "pace-s": "58", "pace-dist": "5" },
    dumpIds: ["pace-result"],
    expect: ["6'00\""],
    ref: "1798 秒 /5 km = 359.6 秒/km；旧先取分钟再四舍五入余秒显示 5'60\"，现先取整总秒 ⇒ 360 秒 = 6'00\"。默认 4 小时/42.195 不含 6'00\"。"
  },
  { slug: "sports/sports-calculator", inputs: { "pace-h": "1", "pace-m": "-10", "pace-s": "0", "pace-dist": "5" },
    expect: ["请输入有效的完赛时间和距离"], ref: "负时间分量拦截，不再按 50 分钟参与配速与完赛预测。" },
  { slug: "sports/shuimianhuifuzhiliang", inputs: { "dur": "7.5", "deep": "20", "latency": "15", "awake": "1" },
    clicks: ["calc();document.getElementById('dur').value='0';calc();document.getElementById('__tbProbe').textContent='SLEEPZ '+(lastResult===''?'OK':'BAD');"],
    expect: ["睡眠时长需大于 0 h", "SLEEPZ OK"], ref: "有效评估后把睡眠时长改为 0，旧实现只报错不清 lastResult，复制仍可得到旧评分；现零时长分支清空缓存。" },
  { slug: "sports/sports-calculator", inputs: { "pace-h": "1", "pace-m": "1.5", "pace-s": "0", "pace-dist": "5" },
    expect: ["时、分、秒须为非负整数", "不接受 1.5"], ref: "分钟填 1.5 时旧 parseInt 会截成 1 分钟继续算配速；现先判原始字符串为纯整数，非整即拦截并说明。" },
  {
    slug: "sports/calc-62",
    inputs: { ab: "10", h: "20" },
    dumpIds: ["batting"],
    expect: ["安打 20 不能大于打数 10"],
    ref: "安打属于打数，20>10 不可能成立；旧实现直接算 AVG 2.000。默认 150/500 不出现。"
  },
  {
    slug: "sports/calc-62",
    inputs: { ab: "10.5" },
    dumpIds: ["batting"],
    expect: ["计数字段须为非负整数"],
    ref: "旧 parseInt 把 10.5 截成 10 静默计入；现拒绝小数并回显字段。默认整数不出现。"
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "2", r1: "0", r2: "0", unit: "0" },
    dumpIds: ["res"],
    expect: ["不可计算（均值为 0）", "无定义"],
    ref: "0 是合法成绩；两次均 0 时均值 0、SD=0，CV 分母为 0 无定义、不评级。负值已改为非法输入单独拦截。"
  },
  {
    slug: "sports/rater-motion",
    inputs: { n: "2", r1: "-1", r2: "1", unit: "0" },
    clicks: ["calc();var ok=document.getElementById('res').innerHTML.indexOf('第 1 次成绩须为 0–999 的有限数')>=0&&document.getElementById('res').innerHTML.indexOf('变异系数')<0;document.getElementById('__tbProbe').textContent='RATENEG '+(ok?'OK':'BAD');"],
    expect: ["RATENEG OK"],
    ref: "复核失败：成绩框声明 0–999 但 calc 仅判 isNaN，负值仍参与统计；现逐次校验有限性与 0–999 范围，非法时指出试次并清除结果/复制快照。"
  },
  // ── 第826批：无氧阈依据 / 瑜伽放宽 / 血乳酸最高值 / 潜水NDL / 训练总量守恒 / 负时区日期 ──
  {
    slug: "sports/detector-14",
    inputs: { hr1: "100", hr2: "120", hr3: "110", hr4: "140", hr5: "160", age: "30", rhr: "60" },
    expect: ["各级心率必须随强度严格递增"],
    ref: "第826批：100/120/110/140/160 中 120→110 回落，旧实现仍按最大增量定位「AT」；现要求严格递增并停算。默认 100/120/140/160/180 等增量走「无法判定」，不含该串 ⇒ 强判别。"
  },
  {
    slug: "sports/detector-14",
    inputs: { age: "" },
    expect: ["空值不再按 30 岁兜底"],
    ref: "第826批：年龄空值原按 30 兜底并输出最大心率百分比；现要求 5–100 岁显式填写。默认 30 有值 ⇒ 不含该提示。"
  },
  {
    slug: "sports/detector-14",
    inputs: { hr1: "100", hr2: "120", hr3: "145", hr4: "150", hr5: "180", age: "60", rhr: "60" },
    expect: ["83% 最大心率百分比", "180 百分比分母(bpm)"],
    ref: "第826批：age=60 ⇒ 220−60=160，实测最高 180 超估算值，统一分母取 180。增量 [20,25,5,30] 最大在 150→180 ⇒ 起始 150；round(150/180×100)=83。旧实现卡片分母 180、表格分母 160，且卡片显示 160 最大心率 ⇒ 两锚不成立。"
  },
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "advanced", focus: "relax" },
    expect: ["没有符合"],
    ref: "第826批：高阶体式无 relax 重点，旧实现自动放宽并照常生成；现未勾选放宽时明确提示无匹配、不生成。默认 beginner/all 有匹配 ⇒ 不命中。"
  },
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "beginner", focus: "balance" },
    expect: ["仅匹配 2 个体式（不足 5 个）。本次未自动放宽"],
    ref: "第826批：beginner 中 balance 仅山式/树式 2 个；旧实现静默改成全部 beginner 体式但摘要仍写「平衡专注」。现保留原筛选并提示不足 5、需用户勾选放宽。默认 all 匹配 ≥5 ⇒ 不命中。"
  },
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "advanced", focus: "relax" },
    clicks: ["document.getElementById('allowRelax').checked=true;generate();"],
    expect: ["已按你的勾选放宽"],
    ref: "第826批：勾选放宽后允许同难度内改用全部重点，摘要「实际练习重点」变为综合并明示放宽依据与匹配数。未勾选时走无匹配提示，不含该串。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "100,1\n120,3\n140,2" },
    expect: ["当前数据最高血乳酸 3.0mmol/L", "并非单调上升"],
    ref: "第826批：按心率排序后末点 140/2 不是最高乳酸（120/3 才是）。旧实现取末点称最高 2.0；现遍历全部点取 3.0，并对乳酸随强度下降给出非单调警告。默认数据单调 ⇒ 两锚不命中。"
  },
  {
    slug: "sports/calc-time",
    inputs: { depth: "12", bt: "40", gas: "air" },
    expect: ["147 免减压极限 min"],
    ref: "第826批：12m 空气按 12m 表档 NDL=147，不再线性插值。默认 18m 为 56 ⇒ 不命中，非默认注入可被弱用例门禁识别为强判别。"
  },
  {
    slug: "sports/calc-time",
    inputs: { depth: "43", bt: "30", gas: "air" },
    expect: ["深度超出表范围，不外推"],
    ref: "第826批：43m 超过 PADI 表 42m 上限，旧实现按 0.7 指数外推给出 6min；现不给 NDL、不提供压力组，明示超出表范围。默认 18m 在表内 ⇒ 不命中。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "101", days: "3" },
    expect: ["周一 · 低强度 Z1-Z2 · 41 分钟", "周二 · 高强度 Z4-Z5 · 20 分钟", "周三 · 低强度 Z1-Z2 · 40 分钟", "逐日分钟按总量精确分配（合计 101 分钟"],
    ref: "第826批：101min/3天 ⇒ 高强度 round(20.2)=20，低强度 81 拆 41+40，逐日合计 101；旧实现 high=20.2/low=80.8 各自 round 后合计 102。默认 360/6 不含 41/40 组合 ⇒ 强判别。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "100", days: "6" },
    expect: ["周一 · 低强度 Z1-Z2 · 27 分钟", "周五 · 低强度 Z1-Z2 · 26 分钟", "周六 · 高强度 Z4-Z5 · 6 分钟"],
    ref: "第826批（任务原例）：100min/6天 ⇒ 高强度 20 拆 7+7+6，低强度 80 拆 27+27+26，合计 100；旧实现每天各自 round 得 102。默认 360/6 不含 27/26 与高强度 6 的组合 ⇒ 强判别。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "100", days: "2.0000000001" },
    expect: ["请填写有效的整数分钟"],
    ref: "F86：接近整数的小数不得被 1e-9 容差当作整数后取整生成计划；历史与计划须一致。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "100", days: "3.5" },
    expect: ["请填写有效的整数分钟"],
    ref: "第826批：天数 3.5 旧实现 Math.round 成 4 并生成计划；现要求总时间与天数为整数，非整数直接停算。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "1", days: "7" },
    expect: ["周训练总时间不足以分配到所选天数"],
    ref: "本卡：1 分钟分 7 天、高强度总量 0，旧版仍排出多个高强度/低强度 0 分钟日并称 80/20 极化；现校验每个训练日与高强度日至少 1 分钟，不足即停算提示。"
  },
  {
    slug: "sports/strength-5",
    inputs: { total: "3", days: "2" },
    expect: ["实际高强度 33%（目标 20%，受整数分钟取整影响偏离）", "不把短时计划称为 80/20 极化"],
    ref: "第501批：3 分钟/2 天 ⇒ 高强度 1、低强度 2，实际 33%；不得仍固定标 80/20，应按实际占比标注并说明取整偏离。"
  },
  {
    slug: "sports/sports-calculator",
    inputs: { "cyc-chainring": "50", "cyc-cassette": "11", "cyc-wheel": "0", "cyc-cadence": "90" },
    expect: ["牙盘/飞轮齿数须为正整数，轮周长与踏频须为有效正数"],
    ref: "第826批：轮周长填 0 时旧实现 `||2096` 回退默认值并给出速度/齿比；现 0 不再兜底，走无效输入分支。默认 2096 ⇒ 正常出结果、不含错误串。"
  },
  {
    slug: "sports/sports-schedule",
    inputs: { startDate: "2026-01-01", goal: "weight_loss" },
    expect: ["1/1"],
    ref: "本卡：按所选日期连续生成七天，不再回退到所在周周一；2026-01-01 为周四，首列日期应为 1/1（旧版回退周一显示 12/29）。"
  },

  // ── 2026-12-01 sports 第1批：样本覆盖 / 零均值 CV / 时间格式 / 整数校验 / 无障碍名称 ──
  {
    slug: "sports/rater-34",
    inputs: { receive: "0", receiveOk: "0", spike: "0", spikeOk: "0", serve: "1", serveOk: "1", block: "0", blockOk: "0" },
    expect: ["样本覆盖 1/4 项（未记录：一传到位、扣球、拦网）", "样本不全，不计综合评分"],
    ref: "2026-12-01 第1批：仅发球 1 次成功 1 次、其余三项总次数为 0。旧实现按有效项权重归一仍出综合评分与「优秀」技术水平；现样本不全时只展示已记录项目统计，不出综合评分、技术水平与改进建议。默认态四项均有样本 ⇒ 不含该覆盖提示串，零逃生。"
  },
  {
    slug: "sports/analysis-20",
    inputs: { shots: "0,0", sys: "10" },
    expect: ["平均环： 0.00", "样本标准差 SD： 0.000", "未定义（平均环为 0，CV 分母为 0）"],
    ref: "2026-12-01 第1批：两发均 0 环，均值为 0，CV=SD/均值 分母为 0。旧实现 cv 兜底输出 0.00%，把未定义值误当可比较稳定性指标；现显示「未定义（平均环为 0，CV 分母为 0）」，均值与 SD 仍正常给出。默认 10,9,… 均值非零 ⇒ 不含未定义串，零逃生。"
  },
  {
    slug: "sports/analysis-20",
    inputs: { shots: "10,9,错误,12", sys: "10" },
    expect: ["不是完整数值", "超出 0~10 范围"],
    ref: "P5 卡片20：混合非法与越界输入须整块拦截，不进入总环/均值/分级。独立核对：第 3 项「错误」非数值；第 4 项 12 > 满分 10。旧实现 parseFloat 静默丢弃错误项、把 12 纳入统计。默认 10,9,… 合法 ⇒ 不含错误串，零逃生。"
  },
  {
    slug: "sports/analysis-20",
    inputs: { shots: "9abc,10", sys: "10" },
    expect: ["第 1 项「9abc」不是完整数值"],
    ref: "P5 卡片20：数字后缀（9abc）旧被 parseFloat 截成 9 计入；现严格整串数值校验，含后缀即报第 1 项格式问题并停算。默认态不命中 ⇒ 强判别。"
  },
  {
    slug: "sports/triathlon-transition",
    inputs: { "swim-time": "30" },
    expect: ["不接受单个数字或小数"],
    ref: "2026-12-01 第1批：游泳框标签为「分:秒」，旧解析器把单数字 30 按 30 秒处理，与格式提示歧义。现 ms 段严格要求 m:ss、hms 段严格要求 h:mm:ss，单数字判格式错误并停算。默认示例均为合规分秒 ⇒ 不含该错误串，零逃生。"
  },
  {
    slug: "sports/triathlon-transition",
    inputs: { "swim-time": "1.5:30" },
    expect: ["不接受单个数字或小数"],
    ref: "2026-12-01 第1批：1.5:30 旧解析按 1.5×60+30=120 秒折成 2:00，小数分钟含义不清。现正则只接受整数分:秒，带小数判格式错误。默认态不产生该串，零逃生。"
  },
  {
    slug: "sports/rehab-motion",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/rehab-motion.html','utf8');var ok=h.indexOf('已清空缺失项且未进行计算')>=0&&h.indexOf('缺少必要参数')>=0&&h.indexOf('if(missing.length){__rehabIncomplete(missing);return;}')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HIST '+(ok?'OK':'BAD');"],
    expect: ["HIST OK"],
    ref: "第501批：历史保存覆盖全部影响结果的输入；旧格式或缺参记录恢复时清空缺失项、停止计算并提示补齐，不再先按混合参数出结果；完整记录仍走 calc(false) 不重复写历史。"
  },
  {
    slug: "sports/rouren-qianqu-cequ-jinbu",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/rouren-qianqu-cequ-jinbu.html','utf8');var ok=h.indexOf('aria-label=\"前测前屈 (cm)\"')>=0&&h.indexOf('aria-label=\"后测前屈 (cm)\"')>=0&&h.indexOf('aria-label=\"侧屈\"')<0&&h.indexOf('aria-label=\"前屈\"')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='ARIA '+(ok?'OK':'BAD');"],
    expect: ["ARIA OK"],
    ref: "2026-12-01 第1批：后测输入 aria-label 旧写「侧屈」、前测写「前屈」，覆盖可见标签导致读屏把两次前屈误认成不同动作。现无障碍名称与可见标签一致：前测前屈 (cm) / 后测前屈 (cm)。harness 桩不建模 aria-label 属性（getAttribute 恒 null），故用源码探针断言两处新名称在位、旧「侧屈/前屈」名称已移除；运行期读屏效果由真机探针覆盖。"
  },

  // ── 2026-12-01 sports 第2批：范围一致性 / 探索性参考 / 去竞技身份评级 / 全零守卫 ──
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "15", deep: "20", latency: "15", awake: "1" },
    expect: ["时长 0–14 h"],
    ref: "2026-12-01 第2批：输入框标示时长 0–14 h，旧校验放到 24。15 h 越界 ⇒ 无效输入并提示时长范围；修复前 15 h 可照常出指数。默认 7.5 h 不命中该串，零逃生。"
  },
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "7.5", deep: "80", latency: "15", awake: "1" },
    expect: ["深睡比例 0–60%"],
    ref: "2026-12-01 第2批：深睡比例标示 0–60%，旧校验放到 100。80% 越界 ⇒ 提示深睡比例范围；修复前 80% 仍参与评分。默认 20% 不命中，零逃生。"
  },
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "7.5", deep: "20", latency: "200", awake: "1" },
    expect: ["入睡潜伏期 0–120 min"],
    ref: "2026-12-01 第2批：潜伏期标示 0–120 min，旧校验放到 300。200 min 越界 ⇒ 提示潜伏期范围；修复前 200 min 照常出分。默认 15 min 不命中，零逃生。"
  },
  {
    slug: "sports/shuimianhuifuzhiliang",
    inputs: { dur: "8.5", deep: "26", latency: "8", awake: "0" },
    expect: ["单晚分数不构成高强度训练或比赛许可"],
    ref: "2026-12-01 第2批：旧 ≥85 分断言「身体状态佳，可进行高强度训练或比赛」，单晚得分被当成训练/比赛许可。现该档建议明确为探索性参考：指数处于较好参考区间，是否上强度需结合个人基线、身体症状与近期负荷。8.5h/26%/8min/0 醒 ⇒ 指数约 95 落入 ≥85 档；默认 7.5/20/15/1 不命中新提示串。"
  },
  {
    slug: "sports/shejiansanbubanjing",
    inputs: { data: "1,0\n3,0\n5,0" },
    expect: ["散布评级：精度优秀"],
    ref: "三点 CEP=2.0 cm 落在 [1,3) 档 ⇒ 精度优秀；评级标签与参考区间标尺、公式判据统一为 极高/优秀/良好/一般/待提升 五档（阈值 1/3/6/12 cm），未输入射距靶面不下竞技水平结论。默认坐标集不命中该评级串。"
  },
  {
    slug: "sports/shejiansanbubanjing",
    inputs: { data: "-20,0\n0,0\n20,0" },
    dumpIds: ["res"],
    expect: ["精度待提升"],
    ref: "三点质心 (0,0)，d=[20,0,20]、中位数 20 cm ≥12 ⇒ 精度待提升；参考标尺末档 12cm 以上同步标「精度待提升」，旧标尺把 ≥6 全标「精度一般」的失配已修。"
  },
  {
    slug: "sports/shejiansanbubanjing",
    clicks: ["var lines=[];for(var i=0;i<201;i++){lines.push(i+',0');}document.getElementById('data').value=lines.join('\\n');calc();var t=document.getElementById('res').innerHTML;document.getElementById('res').innerHTML+='<div>CAP '+(t.indexOf('超过单次计算上限 200 支')>=0?'OK':'BAD')+'</div>';"],
    expect: ["CAP OK"],
    ref: "P5 卡片21：坐标超过 200 支合理规模上限即拦截，避免 O(n²) 逐对比较与大数组 apply 长时间占用主线程；200 支以内正常计算。"
  },
  {
    slug: "sports/shejiansanbubanjing",
    clicks: ["calc();document.getElementById('data').value='1,2';calc();document.getElementById('res').innerHTML+='<div>STALE '+(lastResult===''?'OK':'BAD')+'</div>';"],
    expect: ["STALE OK"],
    ref: "P5 卡片22：先成功计算后改录无效坐标（不足 3 支），旧结果与复制缓存须一并清除；复制不得回退到上一次有效指标。合法输入恢复后 lastResult 重新生成。"
  },
  {
    slug: "sports/yumaoqiushaqiuxiaolv",
    inputs: { speed: "600", total: "40", win: "12", err: "5" },
    expect: ["平均杀球速度 50–500 km/h"],
    ref: "2026-12-01 第2批：速度框标示 50–500 km/h，旧校验只要求 >0，600 仍出评级。现越界 ⇒ 无效输入并提示速度范围；默认 280 不命中，零逃生。"
  },
  {
    slug: "sports/yumaoqiushaqiuxiaolv",
    inputs: { speed: "320", total: "50", win: "18", err: "7" },
    expect: ["速度分档：中高速档"],
    ref: "2026-12-01 第2批：旧速度阈值直接给「顶尖职业/职业级/业余高手」等职业身份标签，无参考来源与测量口径说明。现改为中性速度分档（320 km/h ⇒ 中高速档），不代表职业/业余身份；旧身份标签串移除。默认 280 为中速档，不命中本串。"
  },
  {
    slug: "sports/triathlon-transition",
    inputs: { "swim-time": "0:00", "t1-time": "0:00", "bike-time": "0:00:00", "t2-time": "0:00", "run-time": "0:00:00" },
    expect: ["总时长为 0"],
    ref: "2026-12-01 第2批：五个分段全填 0 时旧实现仍渲染饼图、隐藏零时段行且合计行固定 100%，总时长为零时占比无定义。现总时长 0 停算，提示无可分析成绩、不出占比与图表；合规默认值（26:00 等）不命中该提示。"
  },

  // ── 2026-12-01 第3批 ──────────────────────────────────────
  {
    slug: "sports/yangmaiboxiaolv",
    inputs: { vo2: "2880", hr: "160", weight: "" },
    clicks: ["var w=document.getElementById('weight');w.value='';document.getElementById('vo2').value='2880';document.getElementById('hr').value='160';calc();w.value='72';restoreHistory(0);var cleared=w.value==='';var noRel=document.getElementById('res').innerHTML.indexOf('相对氧脉搏')<0;document.getElementById('res').innerHTML+='<div>YMAIW '+(cleared&&noRel?'OK':'BAD w='+w.value+' rel='+noRel)+'</div>';"],
    expect: ["YMAIW OK"],
    ref: "2026-12-01 第3批：空体重记录保存后再填体重并恢复，旧实现跳过清空、沿用当前体重 72，重算多出原记录没有的相对氧脉搏，不能还原当时输入与结果。现空体重显式存 null、恢复时显式清空；旧记录 null/'-' 同样清空。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "3000", "target-alt": "3001", "daily-gain": "1e-20" },
    expect: ["每日上升幅度至少 10 m"],
    ref: "2026-12-01 第3批：旧校验只要求增量 >0，1e-20 时 3000 加该值浮点仍为 3000，循环条件恒成立可能卡死页面；即使能推进也会生成极多天数。现增量 <10 m 直接拦截，循环另设 365 天上限与严格前进检查，无法推进即停算不出部分计划。默认 0/5000/500 不命中。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "3000", "target-alt": "3010", "daily-gain": "10" },
    expect: ["3010m"],
    ref: "2026-12-01 第3批：下限 10 m 为有效增量，3000→3010 单日抵达目标，正常出计划；默认 0/5000 不命中 3010。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "1.5", "target-alt": "3000", "daily-gain": "100" },
    expect: ["起始海拔须为 0–8000 米、目标海拔须为 0–8848 米的整数"],
    ref: "起始 1.5 用 parseInt 会被截成 1 并通过整数校验，生成错误计划；现用 Number 解析后再判整数，1.5 必须拒绝。"
  },
  {
    slug: "sports/altitude-acclimatization",
    inputs: { "start-alt": "1000", "target-alt": "3000", "daily-gain": "300" },
    expect: ["1000m 2500m 3000m"],
    ref: "第498批：1000→3000 m 只应显示区间内及端点刻度，文本顺序须为「1000m 2500m 3000m」；旧实现固定插入 3500m/5500m，顺序会变为 1000m 2500m 3500m 5500m 3000m，故该锚点可判别。"
  },
  {
    slug: "sports/time-31",
    inputs: { total: "6", rounds: "3", rest: "30" },
    clicks: ["calc();var h=document.getElementById('res').innerHTML;var ok=h.indexOf('示例节奏档')>=0&&h.indexOf('建议强度')<0&&h.indexOf('不构成经专业验证的强度处方')>=0;document.getElementById('res').innerHTML+='<div>T31 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["T31 OK"],
    ref: "2026-12-01 第3批：旧页面未采集能力/状态就给 95%→105%「建议强度」，百分比基准与测量方法无依据，105% 是否可实现取决于基准。现改为可参考的示例节奏档，明示基准为本人回合配速、非经专业验证的强度处方、105% 不代表生理上限，可忽略强度只看时长；旧「建议强度」标签移除。"
  },
  {
    slug: "sports/convert-29",
    inputs: { kick: "120", height: "170" },
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/convert-29.html','utf8');var bad=src.indexOf('按固定系数换算')>=0||src.indexOf('0.3937')>=0||src.indexOf('2.54')>=0;document.getElementById('res').innerHTML+='<div>C29 '+(bad?'BAD':'OK')+'</div>';"],
    expect: ["C29 OK"],
    ref: "2026-12-01 第3批：表单只有踢腿高度与身高、计算二者比值，无系数或单位换算入口；旧 meta/FAQ/算例却承诺按固定系数换算厘米与英寸。现搜索摘要、正文、FAQ、结构化数据与深潜数据源全部改为比值口径，源码不再残留系数 0.3937/2.54 与「按固定系数换算」承诺。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "120,0.5\n140,0.8\n160,1.1" },
    expect: ["训练区间暂不完整", "LT（有氧阈值）、OBLA（4mmol/L）未确定"],
    ref: "2026-12-01 第3批：两点阈值均未跨越时旧页面仍输出「心率 ≤ — bpm」「— ~ — bpm」「高于 — bpm」占位区间，看似完整结果。现两阈值均缺失时只提示区间不完整与缺失条件，不渲染占位心率区间；默认示例数据两阈值均确定，不命中本串。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "120,0.5\n140,1.6\n160,2.2" },
    expect: ["训练区间暂不完整", "Z1 上限与 Z4-Z5 下界均依赖两个阈值"],
    ref: "2026-12-01 第3批：仅 LT 可插值、OBLA 未达 4mmol/L 时，旧实现仍用占位 — 拼 Z2/Z3/Z4-Z5 区间。现缺失任一阈值即只提示区间不完整，Z1 上限与 Z4-Z5 下界均依赖两阈值，不给出具体心率。"
  },

  // ── 2026-12-01 第4批 ──────────────────────────────────────────
  {
    slug: "sports/tongqibizhifenxi",
    inputs: { data: "30,1\n20,1\n40,1\n22,1" },
    clicks: ["var h=document.getElementById('res').innerHTML;var ok=h.indexOf('最高 VE/VO2（全程）')>=0&&h.indexOf('末级 VE/VO2')>=0&&h.indexOf('40.0')>=0&&h.indexOf('22.0')>=0&&h.indexOf('100.0%')>=0;document.getElementById('res').innerHTML+='<div>TQ '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["TQ OK"],
    ref: "2026-12-01 第4批：比率 30/20/40/22，旧实现把末级 22 当最高值、回升按 10% 算，漏掉中间峰值 40。现区分全程最高(40.0)、末级(22.0)与最低点后峰值，回升幅度=(40−20)/20=100.0%，并标注口径；回升幅度为描述性指标，不单独构成阈值可靠性结论。"
  },
  {
    slug: "sports/simulator-18",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/simulator-18.html','utf8');var bad=src.indexOf('oninput=\"calc()\"')>=0||src.indexOf('function markStale')<0||src.indexOf('oninput=\"markStale()\"')<0;document.getElementById('res').innerHTML+='<div>SIM '+(bad?'BAD':'OK')+'</div>';"],
    expect: ["SIM OK"],
    ref: "2026-12-01 第4批：旧实现每次输入 oninput 即重抽随机模拟，逐位编辑多次覆盖前一结果且无法复查。现参数编辑与「模拟」按钮分离：输入框 oninput 只调 markStale() 把旧结果标为待重跑，点击模拟按钮才重新抽样并清除 stale 提示；源码守卫断言（桩内不触发 oninput 事件，真机闭环由探针覆盖）。"
  },
  {
    slug: "sports/yoga-pose-generator",
    inputs: { difficulty: "beginner", duration: "15", focus: "all" },
    clicks: ["generate();var ok=Array.isArray(__yogaLastSeq)&&__yogaLastSeq.length>0&&!!__yogaLastSeq[0].phase&&('actualHold' in __yogaLastSeq[0])&&!!__yogaLastSeq[0].name;document.getElementById('result').innerHTML+='<div>YOGA '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["YOGA OK"],
    ref: "2026-12-01 第4批：旧「导出明细 CSV」读历史表/快照摘要，当前生成序列未入历史时导不出体式明细。现导出直接取自当前有效序列 __yogaLastSeq，逐项编号、阶段、体式、英文名、保持秒数与要点；__yogaLastSeq 在生成成功后落库、空池分支清空。"
  },
  {
    slug: "sports/yoga-pose-generator",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/yoga-pose-generator.html','utf8');var ok=src.indexOf(\"rec['__yogaSeq']\")>=0&&src.indexOf('renderSequence(saved.sequence')>=0&&src.indexOf('__yogaLastMeta')>=0;document.getElementById('result').innerHTML+='<div>Y3G '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["Y3G OK"],
    ref: "第7批：历史记录必须保存完整体式序列（标识/顺序/保持时间/筛选条件），恢复时按原序列渲染；旧记录无序列快照时才回退按条件重新生成。源码须含 __yogaSeq 快照写入、saved.sequence 还原渲染与 __yogaLastMeta 元数据三处。"
  },
  {
    slug: "sports/training-planner",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/training-planner.html','utf8');var bad=src.indexOf('渐进安排')>=0||src.indexOf('progressive loading')>=0;document.getElementById('result')?document.getElementById('result').innerHTML+='<div>TP '+(bad?'BAD':'OK')+'</div>':null;"],
    expect: ["TP OK"],
    ref: "2026-12-01 第4批：生成器只从固定动作与分化模板排单周计划，不做多周周期化与减量周，旧搜索摘要/社交/LD 却承诺「渐进安排/progressive loading」。现各语言搜索、分享与结构化文案改为单周动作与组次口径，源码不再残留渐进承诺；sports-body.json intro 同步去除 progressive loading。"
  },
  {
    slug: "sports/calc-length-cutting",
    inputs: { measured: "1" },
    expect: ["测量长度须为 3–120 cm"],
    ref: "2026-12-01 第4批：标示范围 3–120 cm，旧校验只查 >0，1 cm 仍生成贴布长度/锚点/指引。现空值、非有限或越界即停止生成裁剪与贴扎建议并告知允许范围；默认 25 cm 合法不命中本提示。"
  },
  {
    slug: "sports/calc-length-cutting",
    inputs: { measured: "1000" },
    expect: ["测量长度须为 3–120 cm"],
    ref: "2026-12-01 第4批：1000 cm 超出 120 cm 上限，旧实现照常出贴布方案。现越界拦截并提示 3–120 cm 范围。"
  },

  // ── 2026-12-01 第5批：电解质口径 / 计划导出 / 周计划双语 / 睡眠疲劳历史分离 ──
  {
    slug: "sports/dianjiezhi-diushi-buchong",
    inputs: { v0: "2.0", v1: "60" },
    expect: ["2760 mg", "7.02 g", "钠丢失量"],
    ref: "第5批：仅按出汗量与汗钠浓度估算钠损失与食盐当量。钠丢失 = 2.0 L × 60 mmol/L × 23 = 2760 mg；折算食盐 = 2760 ÷ 393 = 7.02 g。默认 1.5/40 ⇒ 1380 mg / 3.51 g，两条均不命中。"
  },
  {
    slug: "sports/dianjiezhi-diushi-buchong",
    clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/dianjiezhi-diushi-buchong.html','utf8');var bad=src.indexOf('补液参考上限')>=0||src.indexOf('不宜超过出汗量')>=0||src.indexOf('补水上限')>=0||src.indexOf('出汗量×1.5')>=0||src.indexOf('出汗量 × 1.5')>=0;document.getElementById('res').innerHTML+='<div>D4G '+(bad?'BAD':'OK')+'</div>';"],
    expect: ["D4G OK"],
    ref: "第7批：旧页面公式按「补液≈出汗量×1.5」给固定补液处方，结果卡又把出汗量标为「补液参考上限」、参考表称「补液不宜超过出汗量」，三处互相矛盾。现源码不再残留 1.5 倍补液折算、参考上限/上限行与「不宜超过出汗量」表述；出汗量仅作输入回显，不给出固定补液处方。"
  },
  {
    slug: "sports/training-planner",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/training-planner.html','utf8');var bad=h.indexOf('exportTable')>=0||h.indexOf('__tbPlannerPlan')<0||h.indexOf('p.dayPlans.forEach')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='TPX '+(bad?'BAD':'OK');"],
    expect: ["TPX OK"],
    ref: "第5批：导出必须从当前有效计划 __tbPlannerPlan.dayPlans 按日期/训练重点/动作/组次逐行生成，并附目标与适用条件；旧实现用 exportTable 导出历史摘要表（被截断、可能是此前历史）。源码守卫断言，真机导出由探针覆盖。"
  },
  {
    slug: "sports/sports-schedule",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-schedule.html','utf8');var bad=h.indexOf('templatesEn')<0||h.indexOf('dayNamesEn')<0||h.indexOf('toolbox:langchange')<0||h.indexOf('避免连日大强度')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SCHX '+(bad?'BAD':'OK');"],
    expect: ["SCHX OK"],
    ref: "第5批：动态课表需结构化中英文案（templatesEn/dayNamesEn），切语言后监听 toolbox:langchange 重渲染；旧文案承诺「避免连日大强度导致恢复不足」等未经验证的恢复保证，现收回为可调整通用示例。源码守卫断言。"
  },
  {
    slug: "sports/shuimianhuifuzhiliang",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/shuimianhuifuzhiliang.html','utf8');var bad=h.indexOf('oninput=\"calc()\"')>=0||h.indexOf('function liveCalc')<0||h.indexOf('function deleteHistory')<0||h.indexOf('__compute(false)')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SLEEPX '+(bad?'BAD':'OK');"],
    expect: ["SLEEPX OK"],
    ref: "第5批：实时预览 liveCalc 不写历史，评估按钮 calc 才保存；恢复旧记录走 __compute(false) 不重复入库；每条记录可单独 deleteHistory。旧实现 oninput=calc 即写最近 5 条、逐字修改挤掉有效记录、无单条删除。源码守卫断言。"
  },
  {
    slug: "sports/pilaohuifuqushi",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/pilaohuifuqushi.html','utf8');var bad=h.indexOf('oninput=\"calc()\"')>=0||h.indexOf('onchange=\"calc()\"')>=0||h.indexOf('function liveCalc')<0||h.indexOf('function deleteHistory')<0||h.indexOf('__compute(false)')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FATX '+(bad?'BAD':'OK');"],
    expect: ["FATX OK"],
    ref: "第5批：同睡眠页——实时预览与历史保存分离，恢复不重复入库，支持单条删除。旧实现输入/性别切换即写历史、无单删。源码守卫断言。"
  },
  {
    slug: "sports/swimming-stroke-efficiency",
    inputs: { "stroke-count": "20", "swim-time": "1", "body-weight": "50", "stroke-type": "freestyle" },
    expect: ["<0.1", "固定 MET 粗略估算"],
    ref: "第6批：单趟 1s、体重 50kg、自由泳 MET 8.0 ⇒ 单趟热量 = 8.0×50×(1/3600) ≈ 0.011 kcal，四舍五入到 1 位会显 0.0（易被误读为未消耗/精确测量）；现微小非零值显 <0.1，并在结果处标注固定 MET 为粗略假设、非个人实测。默认体重为空不出热量块，两串均不命中。（P5 卡片26：时间合法下限 1s，旧 0.1s 越界用例已改为 1s 重算。）"
  },
  {
    slug: "sports/sheyangdonglixuebanshi",
    inputs: { rest: "250", target: "2400", t50: "0.1" },
    expect: ["输入超出标示范围"],
    ref: "第6批：半时 t50 标示范围 1–300 s，0.1 s 越界；旧实现只校验正数/目标>安静，仍算 τ 并给「响应快速」。现三字段统一有限数 + 标示范围校验，范围外停止生成评级并提示范围。默认 t50=18 在范围内 ⇒ 不命中该提示。"
  },
  {
    slug: "sports/sheyangdonglixuebanshi",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sheyangdonglixuebanshi.html','utf8');var bad=h.indexOf('oninput=\"calc()\"')>=0||h.indexOf('function liveCalc')<0||h.indexOf('__compute(false)')<0||h.indexOf('__sheyangdonglixuebanshi_skip=true')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='O2X '+(bad?'BAD':'OK');"],
    expect: ["O2X OK"],
    ref: "第6批：实时输入走 liveCalc 只预览不写历史；恢复旧记录置 skip 标志后 __compute(false) 不新建记录；与最近一条相同的输入去重。旧实现 oninput=calc 逐字修改即写最近 5 条、恢复再次入库挤掉有效记录。源码守卫断言，真机闭环由探针覆盖。"
  },
  {
    slug: "sports/sports-stats",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-stats.html','utf8');var bad=h.indexOf(')).slice(0, 10)')>=0||h.indexOf('function deleteRecord')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='STDL '+(bad?'BAD':'OK');"],
    expect: ["STDL OK"],
    ref: "第6批：旧实现记录列表只 slice(0,10) 渲染，十条以外的错误记录无法找到并单删，只能逐条删新记录或清空全部；现渲染全部记录并保留单条 deleteRecord，删除后汇总/分布/趋势/导出同步基于完整 records。源码守卫断言。"
  },
  {
    slug: "sports/sports-stats",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-stats.html','utf8');var bad=h.indexOf('hHr')<0||h.indexOf('r.hr==null')<0||h.indexOf(\"+hrEl.value : null\")<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='STHR '+(bad?'BAD':'OK');"],
    expect: ["STHR OK"],
    ref: "第6批：导出 CSV 明细表补平均心率列与 bpm 单位；未填心率存 null、导出行留空，与真实 0 区分；表头按中英文切换。旧实现导出只有日期/类型/时长/距离/热量，已录入心率未进备份。源码守卫断言。"
  },

  // ── 本批（2026-12-02 sports 第1批）─────────────────────────────
  // 氧脉搏：固定氧差假设可见 + 分档标注演示、非临床
  { slug: "sports/yangmaiboxiaolv", inputs: { vo2: "168", hr: "48", phase: "rest", gender: "male", weight: "65" },
    expect: ["假设 a-vO2diff 5 vol%", "教学演示对照"],
    ref: "本批：安静状态固定取 a-vO2diff=0.05（5 vol%）反推 SV，SV 卡片须展示该假设值；结果区须出现「教学演示对照、非临床诊断」免责说明。默认峰值态假设为 15 vol%，不含 5 vol% ⇒ 零逃生。" },
  // 运动统计：示例记录隔离汇总、带标识、可清除
  { slug: "sports/sports-stats",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-stats.html','utf8');var ok=h.indexOf('sample: false')>=0&&h.indexOf('r.sample = true')>=0&&h.indexOf('const real = records.filter')>=0&&h.indexOf('clearSamples')>=0&&h.indexOf('[示例]')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SAMP '+(ok?'OK':'BAD');"],
    expect: ["SAMP OK"],
    ref: "本批：预设示例 sample=true，汇总/分布/趋势只统计 real（!r.sample），列表与导出带「示例」标识，按签名去重并提供 clearSamples 清除入口、保留真实记录。源码守卫断言；真机隔离由 Puppeteer 覆盖。" },
  { slug: "sports/sports-stats",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-stats.html','utf8');var wrap=h.indexOf('render = function(){ __ssF0(); __ssExtras(); };');var init=wrap>=0?h.indexOf('render();',wrap):-1;var bad=wrap<0||init<0||init<wrap;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SSINIT '+(bad?'BAD':'OK');"],
    expect: ["SSINIT OK"],
    ref: "本批：首屏 render() 必须在包装层（__ssF0+__ssExtras）定义之后再调用，否则已有本地记录时明细表首屏为空、导出读空表；旧实现包装前先调了一次原始 render。源码顺序守卫断言。" },
  // 射箭散布：同圆周示例 σ≈0 但不聚集，补偏靶距离与双向散布
  { slug: "sports/shejiansanbubanjing", inputs: { data: "2,0\n1,1.732\n-1,1.732\n-2,0\n-1,-1.732\n1,-1.732" },
    expect: ["0.00", "弹着点偏离靶心"],
    ref: "本批：6 箭均匀落在半径 2 cm 圆周上，质心(0,0)、各箭 d=2 ⇒ 径向标准差 σ=0.00、偏靶距离 0.00；页面须同时给出偏靶距离与横/竖向散布，避免把 σ≈0 误读为聚集。默认坐标集质心非原点、σ≠0 ⇒ 0.00 零逃生。" },
  // 瑜伽序列：热身/放松为固定段，不参与难度/重点筛选
  { slug: "sports/yoga-pose-generator", inputs: { difficulty: "beginner", focus: "strength" },
    clicks: ["var r=document.getElementById('result').innerHTML;var warm=['猫牛式','山式'].every(function(n){return r.indexOf(n)>=0;});var cool=['婴儿式','摊尸式'].every(function(n){return r.indexOf(n)>=0;});var note=r.indexOf('不参与上方难度/重点筛选')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='YOGEX '+(warm&&cool&&note?'OK':'BAD');"],
    expect: ["YOGEX OK"],
    ref: "本批：重点选「力量强化」、难度初级时，主体按条件抽取，但热身固定猫牛式/山式、放松固定婴儿式/摊尸式仍出现；结果区须说明热身/放松为固定编排、不参与筛选。" },
  // 游泳效率：划次口径（单臂/周期）与蹬壁滑行说明
  { slug: "sports/swimming-stroke-efficiency",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/swimming-stroke-efficiency.html','utf8');var ok=h.indexOf('单臂')>=0&&h.indexOf('完整周期')>=0&&h.indexOf('蹬壁')>=0&&h.indexOf('含滑行')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SWIM '+(ok?'OK':'BAD');"],
    expect: ["SWIM OK"],
    ref: "本批：页面须说明自由泳按单臂、蛙/蝶按完整周期计数，蹬壁滑行不计划水但计入趟距，DPS 为含滑行的平均总行进距离；源码守卫断言。" },

  // ── 2026-12-02 sports 第3批：英里换算 / 零点依赖 / MET 热量 / 滞空假设 / 缺失≠0 ──
  // 1.5 英里 = 1.5×1609.344 = 2414.016 m（旧版误按 2400 m 算配速）
  { slug: "sports/estimate-tester", inputs: { method: "1", time: "600" },
    expect: ["2414米", "249秒/km"],
    ref: "第3批：1.5 英里按 1609.344 m/英里 ⇒ 2414.016 m；600 s 配速 = 600/2414.016×1000 ≈ 249 秒/km。旧版按 2400 m ⇒ 250 秒/km，锚点 249 零逃生。" },
  // 柔韧近零基线：|前测|<1 cm 百分比不稳定，显示「—」，以厘米变化量为准
  { slug: "sports/rouren-qianqu-cequ-jinbu", inputs: { v0: "0.1", v1: "1.1" },
    expect: ["1.00", "0.60", "百分比不稳定"],
    ref: "第3批：前测 0.1 cm（|A|<1 cm 阈值）→ 后测 1.1 cm，进步 1.00 cm、平均前屈 0.60 cm；百分比分母过小（旧版 1000.00%），现显示「—」并提示百分比不稳定。默认 5/9 ⇒ 300.00%，不含「百分比不稳定」⇒ 零逃生。" },
  // 周计划热量：MET × 体重 × 时长，典型值 ±20%，不再用模板固定 kcal ÷45 缩放
  { slug: "sports/sports-schedule", inputs: { goal: "muscle", frequency: "4", duration: "45", weight: "70" },
    expect: ["1261", "热量按 MET × 体重 × 时长估算"],
    ref: "第3批：增肌 4 天 × 45 min、70 kg，前 4 个训练日 MET=6/6/7/5 ⇒ 315+315+368+263=1261 kcal；结果区须出现 MET × 体重 × 时长估算说明，不再宣称固定 ±20% 误差范围。默认减脂模板不含 1261 ⇒ 零逃生。" },
  // 周计划：日期对应真实星期、HIIT 为拉伸留时、无效体重停止估算
  { slug: "sports/sports-schedule", inputs: { startDate: "2026-12-11", goal: "weight_loss", frequency: "5", duration: "30", weight: "70" },
    expect: ["周五", "20min + 拉伸 10min"],
    ref: "2026-12-11 为周五：首列须显示周五（旧版固定从周一开始）；减脂 HIIT 30 分钟须拆成 20min 间歇 + 10min 拉伸，不得把 30min 全算作间歇。" },
  { slug: "sports/sports-schedule", inputs: { startDate: "2026-12-31", goal: "muscle", frequency: "3", duration: "60", weight: "70" },
    expect: ["周四", "1/1"],
    ref: "2026-12-31 为周四、跨年到 1/1：首列星期与日期均须按实际日期生成。" },
  { slug: "sports/sports-schedule", inputs: { startDate: "2026-12-11", goal: "muscle", frequency: "4", duration: "45", weight: "0" },
    expect: ["30–200 kg"],
    ref: "体重 0 属无效：须提示 30–200 kg 并停止生成，不得静默按 70 kg 估算热量。" },
  // 纵跳滞空：理想抛体、起跳=落地质心等高假设，t=2√(2h/g)
  { slug: "sports/baofali-zongtiao-lidingtiaoyuan",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/baofali-zongtiao-lidingtiaoyuan.html','utf8');var ok=h.indexOf('理想抛体')>=0&&h.indexOf('落地质心等高')>=0&&h.indexOf('2√(2h/g)')>=0&&h.indexOf('估算')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BAO '+(ok?'OK':'BAD');"],
    expect: ["BAO OK"],
    ref: "第3批：滞空 t=2v0/g=2√(2h/g) 须注明理想抛体、起跳与落地质心等高、忽略空气阻力，落地屈膝/高度不同会偏离，结果为估算值；源码守卫断言。" },
  // 排球：只填总次数、成功次数留空 ⇒ 录入不完整提示，不得按 0 成功计入
  { slug: "sports/rater-34", inputs: { receive: "2.5", receiveOk: "1.5" },
    expect: ["各项次数须为非负整数"], ref: "一传总次数/到位次数填小数 ⇒ 拦截，不参与成功率与综合评分。" },
  { slug: "sports/rater-34", inputs: { receive: "10", receiveOk: "" },
    expect: ["总次数与成功次数须同时填写", "成功次数未填写"],
    ref: "第3批：一传总次数 10、成功次数留空 ⇒ 提示两项须同时填写，结果区清空；旧实现 +el.value||0 会按 0/10 出成功率与评分。默认 3/10 已填 ⇒ 不含该提示 ⇒ 零逃生。" },
  // 排球：明确填 0 成功 ≠ 未记录；未记录项显示「—」不计分母
  { slug: "sports/rater-34", inputs: { receive: "10", receiveOk: "0" },
    expect: ["样本覆盖 1/4 项", "未记录：扣球、发球、拦网", "0%"],
    ref: "第3批：一传 10 次 0 成功为明确零样本 ⇒ 成功率 0% 计入；扣球/发球/拦网留空记缺失、显示「—」、不计分母，汇总「未记录：扣球、发球、拦网」。默认 3/10 四项已填 ⇒ 全样本，不含「未记录」⇒ 零逃生。" },

  // ── 2026-12-08 sports 收口：跑步配速校验 ──
  { slug: "sports/calculator-calc-time",
    clicks: ["document.getElementById('distance').value='custom';document.getElementById('customDist').value='0.01';calc();"],
    expect: ["请输入有效距离"],
    ref: "① 自定义距离低于界面最小值 0.1 km 须拦截，旧实现只查 >0 会把 0.01 当合法距离参与配速计算。" },
  { slug: "sports/calculator-calc-time",
    clicks: ["document.getElementById('elev').value='-5';calc();"],
    expect: ["累计爬升须为不小于 0 的有限数值"],
    ref: "① 累计爬升旧用 parseFloat(...)||0 静默兜底，负值仍参与海拔修正；现负数/非有限值拦截并清空汇总与分段。" },
  { slug: "sports/calculator-calc-time",
    clicks: ["document.getElementById('negSplit').value='21';calc();"],
    expect: ["负分段须在 0–20 之间"],
    ref: "① 负分段超出标示 0–20 上限须拦截，旧 ||0 兜底允许 21 参与前后半配速拆分。" },
  { slug: "sports/calculator-calc-time",
    clicks: ["document.getElementById('tm').value='1.9';calc();"],
    expect: ["请输入有效的完赛时间"],
    ref: "① 分量输入小数不得被 parseInt 截断取整参与计算；时/分/秒须为非负整数，分秒 0–59。" },
  { slug: "sports/calculator-calc-time",
    clicks: ["document.getElementById('tm').value='60';calc();"],
    expect: ["请输入有效的完赛时间"],
    ref: "① 分钟 60 越界（0–59）须拦截，不得进位丢失秒分量后照常出配速。" },

  // ── 铁人三项：导出当前快照 / 全零占比 ──
  { slug: "sports/convert-time",
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};__convert_timeExport();document.getElementById('__tbProbe').textContent='CTEXP '+__rows.map(function(r){return r.join('|');}).join(' ; ');"],
    expect: ["CTEXP", "游泳|1200", "骑车|3600", "跑步|2400", "总时长|7200"],
    ref: "② 明细 CSV 须由当前有效计算快照生成（默认 1200/3600/2400、合计 7200），不得读取限长历史表；旧实现 exportTable 导出最近 10 条历史。" },
  { slug: "sports/convert-time",
    clicks: ["document.getElementById('s').value='-100';document.getElementById('b').value='600';document.getElementById('r').value='300';calc();var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};__convert_timeExport();document.getElementById('__tbProbe').textContent='CTBLK valid='+__ctValid+' rows='+__rows.length;"],
    expect: ["CTBLK valid=false rows=0"],
    ref: "② 错误/无效输入不生成快照、阻止导出；旧实现导出历史表可能带出上一次有效结果。" },
  { slug: "sports/convert-time",
    clicks: ["document.getElementById('s').value='0';document.getElementById('b').value='0';document.getElementById('r').value='0';document.getElementById('t1').value='30';document.getElementById('t2').value='30';calc();document.getElementById('__tbProbe').textContent='CTZERO '+document.getElementById('res').textContent;"],
    expect: ["CTZERO", "T1 换项 0分30秒（50.0%）", "T2 换项 0分30秒（50.0%）"],
    ref: "⑤ 仅换项非零、总时长 60 秒时占比按真实分母计算（各 50.0%）；三项为 0 不影响换项占比合法性。" },

  // ── 心率储备：错误不记通过 / 导出当前区间 ──
  { slug: "sports/calc-heart-rate-1",
    clicks: ["document.getElementById('age').value='120';document.getElementById('restHr').value='120';document.getElementById('formula').value='fox';var __rec=null;globalThis.TBKit={util:{isEn:function(){return false;}},history:{list:function(){return[];},last:function(){return null;},record:function(r){__rec=r;},mount:function(){}}};calc();document.getElementById('__tbProbe').textContent='CHR1BLK valid='+__chr1Valid+' rec='+(__rec?'Y':'N');"],
    expect: ["CHR1BLK valid=false rec=N"],
    ref: "③ 静息≥最大心率的错误态不得写入历史、不得被自然语言猜成「通过」；仅有效结果记录。旧实现包装 calc 后仍走历史逻辑，错误提示不匹配错误词被记为通过。" },
  { slug: "sports/calc-heart-rate-1",
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};__calc_heart_rate_1Export();document.getElementById('__tbProbe').textContent='CHR1EXP mx='+__chr1Snap.maxHr+' hrr='+__chr1Snap.hrr+' zones='+__chr1Snap.zones.length;"],
    expect: ["CHR1EXP mx=187 hrr=127 zones=5"],
    ref: "③ 导出取当前五区间快照：默认 age30/静息60/Tanaka，HRmax=208−0.7×30=187，HRR=127，五段区间；旧实现导出最近 10 条历史表。" },

  // ── 攀岩等级：导出当前结果 / 历史保存体系 ──
  { slug: "sports/climbing-grade-converter",
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};__climbing_grade_converterExport();document.getElementById('__tbProbe').textContent='CGEXP sys='+__cgSnap.sys+' grade='+__cgSnap.grade+' eq='+__cgSnap.results.length;"],
    expect: ["CGEXP", "sys=vgrade", "eq=4"],
    ref: "④ 导出由本次转换快照生成：来源体系/输入等级/其余四体系对应值；旧实现导出限长历史表，体系变量不在快照中、结果被截断为 2000 字文本。" },
  { slug: "sports/climbing-grade-converter",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/climbing-grade-converter.html','utf8');var a=h.indexOf('rec.__tbSys')>=0,b=h.indexOf('selectSys(sys)')>=0,d=h.indexOf('SYSTEM_NAMES[sys]')>=0;document.getElementById('__tbProbe').textContent='CGSYS a='+a+' b='+b+' d='+d;"],
    expect: ["CGSYS a=true b=true d=true"],
    ref: "⑦ 历史记录须显式保存体系键 __tbSys；回放先校验体系键、selectSys(sys) 重建选项再选等级转换，禁止无参调用 selectSys()（旧实现 currentSys=undefined 后读 SYSTEM_NAMES[undefined].label 抛异常被吞、回放中断）。" },

  // ── 训练计划：条件变更旧计划/导出失效 ──
  { slug: "sports/training-planner",
    clicks: ["generate();document.getElementById('days').value='3';__plannerInvalidate();var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};__training_plannerExport();document.getElementById('__tbProbe').textContent='TPSTALE plan='+(__tbPlannerPlan?'Y':'N')+' rows='+__rows.length;"],
    expect: ["TPSTALE plan=N rows=0"],
    ref: "⑥ 任一条件（水平/部位/天数/目标/单次时长）变更须令旧计划快照失效并禁用导出；旧实现选 3 天仍从 4 天快照导出。导出前再校验当前参数与快照一致。" },

  // ── 最大心率：导出当前快照 / 错误不记历史 ──
  { slug: "sports/heart-rate-1",
    clicks: ["document.getElementById('age').value='300';document.getElementById('gender').value='m';document.getElementById('fitness').value='mid';document.getElementById('primary').value='auto';var __rec=null;globalThis.TBKit={util:{isEn:function(){return false;}},history:{list:function(){return[];},last:function(){return null;},record:function(r){__rec=r;},mount:function(){}}};calc();document.getElementById('__tbProbe').textContent='HR1BLK valid='+__hr1Valid+' rec='+(__rec?'Y':'N');"],
    expect: ["HR1BLK valid=false rec=N"],
    ref: "⑧ 非法年龄不生成快照、不写历史；旧实现包装 calc 后仍记录历史错误态。" },
  { slug: "sports/heart-rate-1",
    clicks: ["var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,rows){__rows=rows;}},history:{list:function(){return[];},record:function(){},mount:function(){},last:function(){return null;}}};__heart_rate_1Export();document.getElementById('__tbProbe').textContent='HR1EXP primary='+__hr1Snap.primary+' val='+__hr1Snap.primaryVal+' avg='+__hr1Snap.avg+' zones='+__hr1Snap.zones.length;"],
    expect: ["HR1EXP primary=tanaka val=184 avg=184 zones=5"],
    ref: "⑧ 导出取当前计算快照：默认男/规律/自动 → Tanaka，HRmax=208−0.7×35=183.5→184，六式均值 184，五区间；旧实现导出最近历史表，快速改年龄后导出仍可能是上一条记录。" },


  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "\n120abc,2\n140,4\n160,5" },
    expect: ["第 2 行格式无效"],
    ref: "第345批：首行为空时错误行号须保留原始行号，120abc 报第 2 行而不是第 1 行。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "100,,1\n120,2\n140,4" },
    expect: ["第 1 行格式无效"],
    ref: "第345批：连续逗号产生的空列不得被 filter 吞掉当成两列有效数据，须报第 1 行格式无效。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    inputs: { data: "100,3\n100,4\n120,5" },
    expect: ["存在同心率"],
    ref: "第345批：同心率不同乳酸时不得被阈值顺序提示提前返回，须进入数据质量提示并列出候选交点，不生成确定处方。"
  },
  {
    slug: "sports/xuerusuanyuzhiceding",
    clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/sports/xuerusuanyuzhiceding.html','utf8');var ok=src.indexOf('h.raw==null')>=0&&src.indexOf('缺少原始测点，无法恢复输入或重算')>=0;document.getElementById('__tbProbe').textContent='XRUHIST '+(ok?'OK':'BAD');"],
    expect: ["XRUHIST OK"],
    ref: "第345批：旧摘要记录缺少 raw 时只显示不可恢复说明，不得沿用当前输入重算。"
  }
,
  { slug: "sports/training-load", inputs: { load:"150", rest:"24", adapt:"1" }, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/training-load.html','utf8'));var ok=s.indexOf('最佳时机')<0&&s.indexOf('不构成个体训练处方')>=0&&s.indexOf('not an individual training prescription')>=0&&s.indexOf('Model-estimated next window')>=0;document.getElementById('__tbProbe').textContent='TLOADBOUND '+(ok?'OK':'BAD');"], expect:["TLOADBOUND OK"], ref:"本卡：结果、复制、介绍与中英文元信息不再把模型峰值称作个人最佳训练时机；统一标注简化模型与非个体处方边界。" },
  { slug: "sports/training-planner", inputs: { level:"advanced", bodyPart:"full", days:"5", goal:"muscle", sessionTime:"90" }, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/training-planner.html','utf8'));var ok=s.indexOf('单次可用时间偏好(分钟)')>=0&&s.indexOf('单日估算耗时(分钟')>=0&&s.indexOf('Estimated session time')>=0;document.getElementById('__tbProbe').textContent='TPLANEXPORT '+(ok?'OK':'BAD');"], expect:["TPLANEXPORT OK"], ref:"第367批：导出把 sessionTime 标为可用时间偏好，并单列按动作/组次估算的单日耗时，避免把偏好误读为计划耗时。" }
  ,{ slug:"sports/ratio-18", clicks:["document.getElementById('intensity').value='200';calc(true);document.getElementById('__tbProbe').textContent='R18INV '+((window.__ratio_18Valid===false)?'OK':'BAD');"], expect:["R18INV OK"], ref:"第397批：强度 200% 超出模型范围必须停算并置无效状态。" }
  ,{ slug:"sports/ratio-18", clicks:["document.getElementById('intensity').value='65';calc(true);document.getElementById('__tbProbe').textContent='R18OK '+((window.__ratio_18Valid===true)?'OK':'BAD');"], expect:["R18OK OK"], ref:"第397批：恢复有效强度后计算状态回到有效。" }
  ,{ slug:"sports/wangqiudefenlvfenxi", inputs:{rt:"0"}, expect:["全场总得分须 ≥1"], ref:"第403批：全场总得分声明最少 1，填 0 必须报错中止，不能当作未填写继续算发球统计。" }
  ,{ slug:"sports/sports-calculator", inputs:{"slope-deg":"70"}, expect:["角度须在 0–63.4° 之间"], ref:"第404批：角度方向上限须与百分比 0–200% 统一，70°≈274.7% 不再被接受。" }
  ,{ slug:"sports/sports-calculator", inputs:{"slope-deg":"60"}, expect:["173.2%"], ref:"第404批：60°≈173.2% 仍在 0–200% 内，应正常输出。" }
,{"slug": "sports/rater-34", "inputs": {"receive": "1", "receiveOk": "1", "spike": "1", "spikeOk": "1", "serve": "1", "serveOk": "1", "block": "1", "blockOk": "1"}, "expect": ["样本量不足", "不计综合评分"], "ref": "第540批：四项各 1 次全部成功时不再直接判 100 分「优秀」，样本低于每项 10 次/合计 40 次只展示统计。"},
{"slug": "sports/rater-34", "inputs": {"receive": "25", "receiveOk": "20", "spike": "20", "spikeOk": "14", "serve": "16", "serveOk": "10", "block": "10", "blockOk": "6"}, "clicks": ["var cv=document.getElementById('res').dataset.copyValue;var ok=cv.indexOf('一传到位：25 次 / 成功 20 / 80%')>=0&&cv.indexOf('扣球：20 次 / 成功 14 / 70%')>=0&&cv.indexOf('发球：16 次 / 成功 10 / 63%')>=0&&cv.indexOf('拦网：10 次 / 成功 6 / 60%')>=0;document.getElementById('__tbProbe').textContent='R34COPY '+(ok?'OK':'BAD '+cv.replace(/\\n/g,'|'));"], "expect": ["R34COPY OK"], "ref": "第540批：复制快照包含四项各自的次数、成功数与成功率，不再只复制一传/扣球两项。"},{"slug": "sports/climbing-grade-converter", "inputs": {}, "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/sports/climbing-grade-converter.html','utf8');var ok=h.indexOf('V7≈5.14a')<0&&h.indexOf('V10≈5.14d')<0&&h.indexOf('V5 ≈ YDS 5.11d')<0&&h.indexOf('V5 ≈ YDS 5.12c / 5.12d')>=0&&h.indexOf('V7≈5.13b / 5.13c')>=0;document.getElementById('__tbProbe').textContent='CLIMBFORM '+(ok?'OK':'BAD');"], "expect": ["CLIMBFORM OK"], "ref": "第541批：公式与深度示例改为与映射表一致（V7 5.13b/5.13c、V10 5.14b、V5 5.12c/5.12d），删除 V7≈5.14a、V10≈5.14d、V5≈5.11d 等冲突描述。"}];

// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = []; const __legacyCases = [
  {
    slug: "sports/sports-stats",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-stats.html','utf8');var ok=h.indexOf('valueAsDate = new Date()')<0&&h.indexOf('getFullYear()')>=0&&h.indexOf('getMonth()+1')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='STDATE '+(ok?'OK':'BAD');"],
    expect: ["STDATE OK"],
    ref: "复核失败：运动记录默认日期用 valueAsDate=Date() 取 UTC，北京时间凌晨会填前一天。现改为本地年月日字符串赋 value，保留手选日期。源码守卫断言。"
  },

  { slug: "sports/taiquandao-hengti-xiapi-defen",
    clicks: ["var k='tb_history_'+location.pathname;localStorage.setItem(k,'[]');var n0=JSON.parse(localStorage.getItem(k)).length;resetAll();var n1=JSON.parse(localStorage.getItem(k)).length;var b=document.querySelector('button[onclick=\"swapValues()\"]');var ok=n0===0&&n1===0&&b&&b.title.indexOf('得分、尝试及有效次数')>=0;document.getElementById('__tbProbe').textContent='TKDH '+(ok?'OK':'BAD n1='+n1);"],
    expect: ["TKDH OK"],
    ref: "复核失败：resetAll 调用 calc() 默认保存，重置会新增默认记录。现改 calc(false)，且互换按钮文案明确同时交换得分、尝试及有效次数。" },
  { slug: "sports/shejiansanbubanjing", inputs: { data: "1,0\n3,0\n5,0" },
    clicks: ["var __ref=0;globalThis.TBKit={chart:{refBar:function(id,o){__ref++;document.getElementById('resRefBar').innerHTML='BAR';}},util:{isEn:function(){return false;}}};calc();var bar=document.getElementById('resRefBar');var ok=__ref===1&&bar.innerHTML==='BAR';__arcClearRef();ok=ok&&bar.innerHTML===''&&lastResult==='';calc();ok=ok&&__ref===2&&bar.innerHTML==='BAR';document.getElementById('data').value='1,0';calc();ok=ok&&bar.innerHTML===''&&lastResult==='';document.getElementById('__tbProbe').textContent='ARCSTALE '+(ok?'OK':'BAD ref='+__ref+' bar='+bar.innerHTML);"],
    expect: ["ARCSTALE OK"],
    ref: "射箭标尺过期：有效计算后 input 变更为无效坐标并重算，旧参考区间标尺须清空、lastResult 同步清空；补算前再清一次。旧版仅清结果文字与复制缓存，resRefBar 仍保留旧评级标尺 ⇒ 本用例必红。" },
{
  slug: "sports/training-planner",
  inputs: {},
  clicks: ["document.getElementById('level').value='advanced';document.getElementById('bodyPart').value='full';document.getElementById('days').value='4';document.getElementById('sessionTime').value='60';generate();var cap=null;globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(n,rows){cap=rows;}}};__training_plannerExport();var flat=JSON.stringify(cap||[]);var cjk=/[\u4e00-\u9fa5]/.test(flat);var ok=!!cap&&flat.indexOf('Barbell bench press')>=0&&flat.indexOf('Chest + triceps')>=0&&flat.indexOf('Full body')>=0&&flat.indexOf('/ leg')>=0&&!cjk;document.getElementById('__tbProbe').textContent='TRENCSV '+(ok?'OK':'BAD cjk='+cjk+' len='+(cap?cap.length:0));"],
  expect: ["TRENCSV OK"],
  ref: "英文态训练计划 CSV：部位 full→Full body、重点「胸 + 三头」→Chest + triceps、动作「杠铃卧推」→Barbell bench press、高级箭步蹲 4×12/腿→4×12 / leg；整表不得残留 CJK。旧版部位/重点/动作/组次直接取中文原值 ⇒ BAD。"
}
,
,{ slug:"sports/tester-7", inputs:{vo2max:"50",atHr:"150",maxHr:"190",age:"30",rhr:"60"}, clicks:["calc();document.getElementById('age').value='';calc();copyResult();var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/tester-7.html','utf8'));document.getElementById('__tbProbe').textContent='TCOPY '+((document.getElementById('res').dataset.copyValue===''&&s.indexOf(\"copyValue||e.textContent\")<0)?'OK':'BAD');"], expect:["TCOPY OK"], ref:"第392批：无效输入后复制缓存为空时不得回退复制错误提示或旧结果，应提示没有有效结果；旧 copyResult 用 copyValue||textContent。" }
,{ slug:"sports/altitude-acclimatization", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/sports/altitude-acclimatization.html','utf8');var ok=s.indexOf('elevSinceRest = 0;')>=0&&s.indexOf('elevSinceRest -= restInterval')<0&&s.indexOf('距上次休息')>=0;document.getElementById('__tbProbe').textContent='ALTRESET '+(ok?'OK':'BAD');"], expect:["ALTRESET OK"], ref:"第492批：休息日后累计值清零重新计数，不再保留超额（旧实现 -= restInterval 导致下一次报 400m 而实际只升 300m）；说明同步为距上次休息。" }
];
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

  console.log("==== sports calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
