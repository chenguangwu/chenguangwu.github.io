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
  { slug: "sports/tester-1", clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/tester-1.html','utf8'));var cp=h.slice(h.indexOf('function copyResult'));var ok=h.indexOf('parseInt')<0&&cp.indexOf('Number.isInteger(reps)')>=0&&cp.indexOf('_add<0')>=0&&cp.indexOf('!(bw>0)')>=0;document.getElementById('__tbProbe').textContent='T1COPYGUARD '+(ok?'OK':'BAD');"], expect:["T1COPYGUARD OK"], ref:"复制路径与主计算一致：次数非整数/越界、附加负重为负、体重非正均被拦截，不使用 parseInt 静默取整。" },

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
  { slug: "sports/swimming-stroke-efficiency",
    inputs: { "pool-length": "25", "stroke-count": "20", "swim-time": "30", "stroke-type": "freestyle", "body-weight": "70", "total-dist": "1500", "total-time": "40" },
    expect: ["392.0", "60.0 趟", "37.5"],
    ref: "累计训练口径：1500 m / 25 m = 60 趟；整次热量 = MET 8.0 × 3.5 × 70 kg ÷ 200 × 40 min = 392.0 kcal；平均速度 = 1500/40 = 37.5 m/min。默认累计留空 ⇒ 三串均不出现，零逃生。" },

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
  { slug: "sports/shejiansanbubanjing",
    clicks: ["calc();var had=lastResult!=='';var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/shejiansanbubanjing.html','utf8');var wired=src.indexOf(\"addEventListener('input',__arcDataChanged)\")>=0;var el=document.getElementById('data');el.value='2,2\\n4,4\\n6,6';__arcDataChanged();var ok=had&&wired&&lastResult==='';document.getElementById('__tbProbe').textContent='ARCEDIT '+(ok?'OK':'BAD had='+had+' wired='+wired);"],
    expect: ["ARCEDIT OK"],
    ref: "第566批：成功计算后只编辑坐标、不点计算，旧 lastResult 仍可被复制，与当前输入不一致；现 data 输入框绑定 input→__arcDataChanged 立即作废复制缓存，copyRes 走「请先计算」提示。旧实现无 input 监听 ⇒ wired=false 本用例红。"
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
    clicks: ["var sp=document.getElementById('showPace');sp.checked=false;calc();var h=document.getElementById('res').innerHTML;var off=h.indexOf('示例节奏档默认关闭')>=0&&h.indexOf('建议强度')<0;sp.checked=true;calc();var h2=document.getElementById('res').innerHTML;var on=h2.indexOf('示例节奏档')>=0&&h2.indexOf('不构成经专业验证的强度处方')>=0;document.getElementById('res').innerHTML+='<div>T31 '+((off&&on)?'OK':'BAD')+'</div>';"],
    expect: ["T31 OK"],
    ref: "第798批：95%→105% 无生理负荷依据，示例节奏档默认关闭仅显示时长分配，用户勾选后才显示，并明示基准为本人回合配速、非强度处方、105% 非生理上限；关闭/开启两态均验证。"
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
    expect: ["<0.1", "固定 MET 估算"],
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
  { slug: "sports/training-load", inputs: { load:"150", rest:"24", adapt:"1" }, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/training-load.html','utf8'));var ok=s.indexOf('最佳时机')<0&&s.indexOf('不构成个体训练处方')>=0&&s.indexOf('not an individual training prescription')>=0&&s.indexOf('Model-estimated next window')>=0;document.getElementById('__tbProbe').textContent='TLOADBOUND '+(ok?'OK':'BAD');"], expect:["TLOADBOUND OK"], ref:"本卡：结果、复制、介绍与中英文元信息不再把模型峰值称作个人最佳训练时机；统一标注简化模型与非个体处方边界。" },
  { slug: "sports/training-planner", inputs: { level:"advanced", bodyPart:"full", days:"5", goal:"muscle", sessionTime:"90" }, clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/training-planner.html','utf8'));var ok=s.indexOf('单次可用时间偏好(分钟)')>=0&&s.indexOf('单日估算耗时(分钟')>=0&&s.indexOf('Estimated session time')>=0;document.getElementById('__tbProbe').textContent='TPLANEXPORT '+(ok?'OK':'BAD');"], expect:["TPLANEXPORT OK"], ref:"第367批：导出把 sessionTime 标为可用时间偏好，并单列按动作/组次估算的单日耗时，避免把偏好误读为计划耗时。" },
  { slug: "sports/pingpangqiu-xiangchi-faqiu-defen", clicks: ["var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/pingpangqiu-xiangchi-faqiu-defen.html','utf8'));var ok=s.indexOf('本方发球且第 4 板')>=0&&s.indexOf('第 5 板及以后')>=0&&s.indexOf('发球项限本方发球')>=0;document.getElementById('__tbProbe').textContent='PPXQ '+(ok?'OK':'BAD');"], expect:["PPXQ OK"], ref:"三段统计法边界：发球项限本方发球且第 4 板内结束、相持项限第 5 板及以后；深度示例与说明同步该边界。" },
  { slug:"sports/ratio-18", clicks:["document.getElementById('intensity').value='200';calc(true);document.getElementById('__tbProbe').textContent='R18INV '+((window.__ratio_18Valid===false)?'OK':'BAD');"], expect:["R18INV OK"], ref:"第397批：强度 200% 超出模型范围必须停算并置无效状态。" }
  ,{ slug:"sports/ratio-18", clicks:["document.getElementById('intensity').value='65';calc(true);document.getElementById('__tbProbe').textContent='R18OK '+((window.__ratio_18Valid===true)?'OK':'BAD');"], expect:["R18OK OK"], ref:"第397批：恢复有效强度后计算状态回到有效。" }
  ,{ slug:"sports/wangqiudefenlvfenxi", inputs:{rt:"0"}, expect:["全场总得分须 ≥1"], ref:"第403批：全场总得分声明最少 1，填 0 必须报错中止，不能当作未填写继续算发球统计。" }
  ,{ slug:"sports/sports-calculator", inputs:{"slope-deg":"70"}, expect:["角度须在 0–63.4° 之间"], ref:"第404批：角度方向上限须与百分比 0–200% 统一，70°≈274.7% 不再被接受。" }
  ,{ slug:"sports/sports-calculator", inputs:{"slope-deg":"60"}, expect:["173.2%"], ref:"第404批：60°≈173.2% 仍在 0–200% 内，应正常输出。" }
,{"slug": "sports/rater-34", "inputs": {"receive": "1", "receiveOk": "1", "spike": "1", "spikeOk": "1", "serve": "1", "serveOk": "1", "block": "1", "blockOk": "1"}, "expect": ["样本量不足", "不计综合评分"], "ref": "第540批：四项各 1 次全部成功时不再直接判 100 分「优秀」，样本低于每项 10 次/合计 40 次只展示统计。"},
{"slug": "sports/rater-34", "inputs": {"receive": "25", "receiveOk": "20", "spike": "20", "spikeOk": "14", "serve": "16", "serveOk": "10", "block": "10", "blockOk": "6"}, "clicks": ["var cv=document.getElementById('res').dataset.copyValue;var ok=cv.indexOf('一传到位：25 次 / 成功 20 / 80%')>=0&&cv.indexOf('扣球：20 次 / 成功 14 / 70%')>=0&&cv.indexOf('发球：16 次 / 成功 10 / 63%')>=0&&cv.indexOf('拦网：10 次 / 成功 6 / 60%')>=0;document.getElementById('__tbProbe').textContent='R34COPY '+(ok?'OK':'BAD '+cv.replace(/\\n/g,'|'));"], "expect": ["R34COPY OK"], "ref": "第540批：复制快照包含四项各自的次数、成功数与成功率，不再只复制一传/扣球两项。"},{"slug": "sports/climbing-grade-converter", "inputs": {}, "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/sports/climbing-grade-converter.html','utf8');var ok=h.indexOf('V7≈5.14a')<0&&h.indexOf('V10≈5.14d')<0&&h.indexOf('V5 ≈ YDS 5.11d')<0&&h.indexOf('V5 ≈ YDS 5.12c / 5.12d')>=0&&h.indexOf('V7≈5.13b / 5.13c')>=0;document.getElementById('__tbProbe').textContent='CLIMBFORM '+(ok?'OK':'BAD');"], "expect": ["CLIMBFORM OK"], "ref": "第541批：公式与深度示例改为与映射表一致（V7 5.13b/5.13c、V10 5.14b、V5 5.12c/5.12d），删除 V7≈5.14a、V10≈5.14d、V5≈5.11d 等冲突描述。"},{ slug: "sports/sleeping-bag-rating", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/sports/sleeping-bag-rating.html','utf8');var ok=h.indexOf('function __sleepMarkInvalid')>=0&&h.indexOf('function __sleepMarkValid')>=0&&h.indexOf('step=\"0.1\"')>=0&&h.indexOf('滑块未同步')>=0;document.getElementById('__tbProbe').textContent='SLEEPSYNC582 '+(ok?'OK':'BAD');"], expect: ["SLEEPSYNC582 OK"], ref: "第582批：空值/非法/越界时温度展示置 —、滑块标 aria-invalid，不保留旧有效温度；滑块改 0.1 步长与数字框小数一致。"},
{ slug: "sports/yoga-pose-generator", inputs: {"difficulty":"beginner","duration":"20","focus":"flexibility"}, clicks: ["var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/yoga-pose-generator.html','utf8');var ok=src.indexOf('Total hold (s)')>=0&&src.indexOf('保持口径')>=0&&src.indexOf('split it between left and right')>=0;document.getElementById('__tbProbe').textContent='YOGA588 '+(ok?'OK':'BAD');"], expect: ["YOGA588 OK"], ref: "第588批：瑜伽导出表头与阶段按当前语言输出，新增总保持时长与单侧左右分配说明，不再固定中文。"},
{ slug: "sports/heart-rate-3", inputs: {"hrPeak":"170","hr1":"35","hr2":"35","hr3":"35"}, expect: ["运动停止心率 100–230"], ref: "第590批：恢复心率 35 低于页面声明下限 40，不得继续给出优秀评级。" },
{ slug: "sports/heart-rate-3", inputs: {"hrPeak":"170","hr1":"120","hr2":"110","hr3":"100"}, expect: ["不能单独判定恢复能力正常"], ref: "第592批：无回升但仅凭三分钟残余比例也不得断言恢复节奏正常，改为描述本次比例并提示需专业评估。" }
  ,{"slug":"sports/heart-rate-2","inputs":{"rrData":"800 900"},"expect":["SDSD (ms)","—","按样本标准差（分母 n−1）为未定义"],"ref":"第595批：2 个间期只有 1 个相邻差值，SDSD 按 n−1 应为未定义，不再显示 0。"},
  {"slug":"sports/heart-rate-2","inputs":{"rrData":"800 900 850"},"expect":["SDSD (ms)","106.1"],"ref":"第595批：差值 100、−50，均值 25，样本方差 (75²+75²)/1=11250，SDSD=106.1。"},
  {"slug":"sports/heart-rate-2","inputs":{"rrData":"800 900 800 900 800 900 800 900 800 900 800 850"},"expect":["仅描述统计（不评级）","不提供自主神经恢复评级","请勿据此判断训练恢复"],"ref":"第799批：不再按固定 RMSSD 阈值(≥60/40/20)输出优秀/良好/一般及高强度训练建议；10 个间期也只展示数学统计量与局限，不生成恢复结论。"},
  { slug: "sports/heart-rate-2", clicks: ["var h=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/heart-rate-2.html','utf8'));var bad=['恢复等级评定','宜降负荷','恢复越好','过度训练风险评估','自主神经功能自查','恢复状态，帮助运动员'];var ok=bad.every(function(p){return h.indexOf(p)<0;});document.getElementById('__tbProbe').textContent='HRVNOCLAIM '+(ok?'OK':'BAD');"], expect:["HRVNOCLAIM OK"], ref:"FAQ/深度/简介残留的恢复评级、降负荷建议与风险评估口径已清除，与主结果「仅描述统计、不评级」一致。" },
  {"slug":"sports/calc-heart-rate-1","inputs":{"age":"30.5","restHr":"60","formula":"fox"},"expect":["整数年龄（1–120 岁）"],"ref":"第595批：年龄声明 step=1，30.5 岁应报整数校验，不再继续出区间。"},
  {"slug":"sports/calc-heart-rate-1","inputs":{"age":"30","restHr":"60","formula":"manual","maxHr":"500"},"expect":["有效的最大心率（100–240 bpm）"],"ref":"第595批：手动最大心率 500 超出 100–240，应报错并清空区间。"},
{
"slug":"sports/tester-1",
"inputs":{"bw":"70","reps":"10","move":"pullup","added":"0"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SPT1COPY '+((got.indexOf('Pull-up: estimated 1RM')>=0&&got.indexOf('Body weight: 70kg  Reps: 10')>=0&&got.indexOf('Estimated 1RM: 93.3kg')>=0&&got.indexOf('Relative strength: 1.33 × body weight')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"],
"expect":["SPT1COPY OK"],
"ref":"英文态复制引体向上 1RM 须输出英文动作/实测或推算标签/体重次数/单次负荷/1RM/相对力量，不复制中文模板；数值沿用既有 70kg×10 次 Epley 93.3 / 1.33 用例。"
},
  {
    slug: "sports/detector-14",
    inputs: { hr1: "110", hr2: "130", hr3: "160", hr4: "175", hr5: "185", age: "30", rhr: "60" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Anaerobic threshold test','Anaerobic threshold heart rate: 130 bpm','% of max heart rate: 68%','% of heart rate reserve: 54%'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='SPD14EN '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["SPD14EN OK"],
    ref: "英文态无氧阈检测复制须输出英文标题与标签；110/130/160/175/185 中最大跃升位于第 2 级，AT=130，age=30 与 rhr=60 下最大心率分母 190 ⇒ 68%、54%。"
  },
  {
    slug: "sports/estimate-tester",
    inputs: { method: "0", distance: "3000", age: "30", weight: "70" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['VO2max estimate','VO2max: 55.8 ml/kg/min','Fitness level: Excellent','Test method: Cooper 12-minute run'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='SPESTEN '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["SPESTEN OK"],
    ref: "英文态 VO2max 估算复制须输出英文标题、体能等级与方法名；Cooper 12 分钟跑 3000 m 得 55.8，30 岁男性为 Excellent。"
  },
  {
    slug: "sports/tester-7",
    inputs: { vo2max: "50", atHr: "150", maxHr: "190", age: "30", rhr: "60" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Endurance test','VO2max: 50 ml/kg/min (Good)','Anaerobic threshold heart rate: 150 bpm (79% of max HR)'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='SPT7EN '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["SPT7EN OK"],
    ref: "英文态耐力测试复制须输出英文等级与无氧阈心率说明；VO2max=50 男性为良好，150/190 四舍五入为 79%。"
  },
  {
    slug: "sports/tester-8",
    inputs: { vo2max: "60", weight: "70", duration: "120", avgVo2: "45", restVo2: "5" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Maximal accumulated oxygen deficit test','MAOD: 30.0 ml/kg (Weak)','Accumulated oxygen deficit: 2.10 L'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='SPT8EN '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["SPT8EN OK"],
    ref: "英文态最大累积氧亏复制须输出英文标题、等级与数值；60/45 ml/kg/min、70 kg、120 s ⇒ 需氧 8.40 L、摄氧 6.30 L、MAOD 2.10 L、30.0 ml/kg（Weak）。"
  },
  {
    slug: "sports/rater-35",
    inputs: { ippon: "6", wazari: "4", yuko: "3", match: "10", win: "7", stand: "4", ground: "3", grip: "4" },
    clicks: ["function hasCjk(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;};document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);};copyResult();ToolBox.copyText=oc;var NL=String.fromCharCode(10);var ex=['Judo technical assessment','Overall score: 61/100 (Good)','Win rate: 70%','Ippon rate: 60%'].join(NL);var ok=got===ex&&!hasCjk(got);document.getElementById('__tbProbe').textContent='SPR35EN '+(ok?'OK':'BAD '+JSON.stringify({got:got,ex:ex}));"],
    expect: ["SPR35EN OK"],
    ref: "英文态柔道技术评分复制须输出英文标题/评级/胜率/一本率；技术均值 36.67×0.4+每场技术 86×0.3+胜率 70×0.3=61.47 ⇒ 61（Good），胜率 70%、一本率 60%。"
  },
{
  "slug": "sports/assessor-risk-2",
  "inputs": {
    "a1": "5",
    "a2": "4",
    "a3": "4",
    "a4": "3",
    "a5": "4",
    "a6": "4",
    "a7": "3",
    "a8": "3"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc189(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ex=[\"Sports injury risk assessment\", \"Risk index: 25/100 (Low-moderate risk)\", \"Safety score: 30/40\"];var ok=true;for(var i=0;i<ex.length;i++){if(got.indexOf(ex[i])<0)ok=false;}ok=ok&&!hc189(got);p.textContent='SPRISK2EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "SPRISK2EN OK"
  ],
  "ref": "英文态运动损伤风险评估复制须输出英文标题、风险指数/安全评分与风险等级英文映射，不得把中文串发给英文用户；8 项合计 30 ⇒ 风险指数 25、中低风险。"
},
{
  "slug": "sports/rater-36",
  "inputs": {
    "type": "1",
    "g1": "8",
    "g2": "8",
    "g3": "8",
    "g4": "8",
    "penalty": "2"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc189(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ex=[\"Equestrian score (Show jumping)\", \"Final score: 7.0/10 (Good)\"];var ok=true;for(var i=0;i<ex.length;i++){if(got.indexOf(ex[i])<0)ok=false;}ok=ok&&!hc189(got);p.textContent='SPR36EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "SPR36EN OK"
  ],
  "ref": "英文态马术评分复制须输出英文项目名称与评级映射，不得把中文串发给英文用户；四项均 8 分、罚分 2 ⇒ 8.0-1.0=7.0 良好。"
},
{
  "slug": "sports/rater-motion",
  "inputs": {
    "n": "4",
    "r1": "9.8",
    "r2": "10.0",
    "r3": "10.2",
    "r4": "10.0",
    "r5": "",
    "unit": "2"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc189(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var ex=[\"Movement stability score\", \"CV: 1.41% (Extremely stable)\", \"Average result: 10.000 points\", \"Standard deviation: 0.141\"];var ok=true;for(var i=0;i<ex.length;i++){if(got.indexOf(ex[i])<0)ok=false;}ok=ok&&!hc189(got);p.textContent='SPMOTEN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "SPMOTEN OK"
  ],
  "ref": "英文态动作稳定性评分复制须输出英文指标/单位（points）与稳定性等级，不得把中文串发给英文用户；4 次成绩均值 10、SD 0.141、CV 1.41% 极稳定。"
},
{
  "slug": "sports/rater-34",
  "inputs": {
    "receive": "25",
    "receiveOk": "20",
    "spike": "20",
    "spikeOk": "14",
    "serve": "16",
    "serveOk": "10",
    "block": "10",
    "blockOk": "6"
  },
  "clicks": [
    "document.documentElement.lang='en-US';calc();function hc190(s){for(var i=0;i<s.length;i++){var n=s.charCodeAt(i);if(n>=19968&&n<=40959)return true;}return false;} var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var cv=String(document.getElementById('res').dataset.copyValue||'');var ok=cv.indexOf('Volleyball skill assessment')===0&&cv.indexOf('Overall score: 70/100 (Good, illustrative weights and thresholds)')>=0&&cv.indexOf('Pass reception: 25 attempts / 20 successful / 80%')>=0&&cv.indexOf('Spike: 20 attempts / 14 successful / 70%')>=0&&cv.indexOf('Block: 10 attempts / 6 successful / 60%')>=0&&cv.indexOf('not an official volleyball association or professional rating standard')>=0&&!hc190(cv);p.textContent='SPR34EN '+(ok?'OK':'BAD '+cv.replace(/\\n/g,'|'));"
  ],
  "expect": [
    "SPR34EN OK"
  ],
  "ref": "英文态排球技术评分复制须输出英文标题/项目名/综合评分说明与免责下标，不得把中文串发给英文用户；25/20、20/14、16/10、10/6 加权综合 70 良好。"
},
  {
    "slug": "sports/sports-stats",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};document.getElementById('aMinutes').value='0';addRecord();var ok=__t[0]==='Enter a valid workout duration (a finite value greater than 0)';document.getElementById('__tbProbe').textContent='SSEN '+(ok?'OK':'BAD '+__t[0]);"
    ],
    "expect": [
      "SSEN OK"
    ],
    "ref": "第195批：英文态运动记录无效时长校验 toast 须为英文，且不写入记录；默认中文态不执行该 click。"
  }

,
{"slug": "sports/rehab-motion", "clicks": ["var T=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var og=localStorage.getItem;var hk=historyKey();var oh=og.call(localStorage,hk);try{document.documentElement.lang='en';localStorage.setItem(hk,JSON.stringify([{time:'2026-01-01',values:{v0:70}}]));restoreHistory(0);var h=String(document.getElementById('res').innerHTML);localStorage.getItem=function(){throw new Error('bad');};restoreHistory(0);window.__rhHtml=h;}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;localStorage.getItem=og;if(oh===null)localStorage.removeItem(hk);else localStorage.setItem(hk,oh);}var w=['Incomplete record parameters: reps per set, sets, days per week, pain score were not saved; missing items were cleared and calculation stopped. Fill them in and recalculate.','Failed to read history'];var ok=JSON.stringify(T)===JSON.stringify(w)&&String(window.__rhHtml).indexOf('This history record is missing:')>=0;document.getElementById('__tbProbe').textContent='RM '+(ok?'OK':'BAD '+JSON.stringify(T));"], "expect": ["RM OK"], "ref": "第206批：英文态康复动作页历史读取失败与缺项提示、缺项说明英文；__rmT 与 labelMapEn。"},
{"slug":"sports/sports-stats","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};records=[{id:1,type:'run',duration:30}];clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Clear all exercise records?';document.getElementById('__tbProbe').textContent='SPR '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["SPR OK"],"ref":"第223批：英文态运动记录清空确认英文；__ssT。"}
];

// ---------------------------------------------------------------- main
async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  {
    slug: "sports/sports-stats",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/sports-stats.html','utf8');var ok=h.indexOf('valueAsDate = new Date()')<0&&h.indexOf('getFullYear()')>=0&&h.indexOf('getMonth()+1')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='STDATE '+(ok?'OK':'BAD');"],
    expect: ["STDATE OK"],
    ref: "复核失败：运动记录默认日期用 valueAsDate=Date() 取 UTC，北京时间凌晨会填前一天。现改为本地年月日字符串赋 value，保留手选日期。源码守卫断言。"
  },

  { slug: "sports/taiquandao-hengti-xiapi-defen",
    clicks: ["var k='tb_history_'+location.pathname;localStorage.setItem(k,'[]');var n0=JSON.parse(localStorage.getItem(k)).length;resetAll();var n1=JSON.parse(localStorage.getItem(k)).length;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/sports/taiquandao-hengti-xiapi-defen.html','utf8');var ok=n0===0&&n1===0&&h.indexOf('swapValues')<0&&h.indexOf('aria-label=\"横踢\"')<0&&h.indexOf('aria-label=\"下劈\"')<0&&h.indexOf('if(persist!==false) __taiquandao')>=0;document.getElementById('__tbProbe').textContent='TKDH '+(ok?'OK':'BAD n1='+n1);"],
    expect: ["TKDH OK"],
    ref: "resetAll 不新增历史；横踢/下劈为不同技术环节，已移除跨量互换按钮与覆盖可见标签的通用 aria-label。" },
  { slug: "sports/shejiansanbubanjing", inputs: { data: "1,0\n3,0\n5,0" },
    clicks: ["calc();var ok=lastResult!=='';document.getElementById('data').value='1,0';calc();ok=ok&&lastResult===''&&document.getElementById('resRefBar').innerHTML==='';calc();ok=ok&&lastResult===''&&document.getElementById('resRefBar').innerHTML==='';document.getElementById('__tbProbe').textContent='ARCSTALE '+(ok?'OK':'BAD');"],
    expect: ["ARCSTALE OK"],
    ref: "射箭标尺过期：有效计算后 input 变更为无效坐标并重算，旧参考区间标尺须清空、lastResult 同步清空；补算前再清一次。旧版仅清结果文字与复制缓存，resRefBar 仍保留旧评级标尺 ⇒ 本用例必红。" },
{
  slug: "sports/training-planner",
  inputs: {},
  clicks: ["document.getElementById('level').value='advanced';document.getElementById('bodyPart').value='full';document.getElementById('days').value='4';document.getElementById('sessionTime').value='60';generate();__tbPlannerPlan.dayPlans[0].exList.push({name:'箭步蹲',nameEn:'Lunge',spec:'4×12/腿',estMin:5});var cap=null;globalThis.TBKit={util:{isEn:function(){return true;},exportCsv:function(n,rows){cap=rows;}}};__training_plannerExport();var flat=JSON.stringify(cap||[]);var cjk=/[\u4e00-\u9fa5]/.test(flat);var ok=!!cap&&flat.indexOf('Barbell bench press')>=0&&flat.indexOf('Chest + triceps')>=0&&flat.indexOf('Full body')>=0&&flat.indexOf('/ leg')>=0&&!cjk;document.getElementById('__tbProbe').textContent='TRENCSV '+(ok?'OK':'BAD cjk='+cjk+' len='+(cap?cap.length:0));"],
  expect: ["TRENCSV OK"],
  ref: "英文态训练计划 CSV：部位 full→Full body、重点「胸 + 三头」→Chest + triceps、动作「杠铃卧推」→Barbell bench press、高级箭步蹲 4×12/腿→4×12 / leg；整表不得残留 CJK。旧版部位/重点/动作/组次直接取中文原值 ⇒ BAD。"
}
,{ slug:"sports/tester-7", inputs:{vo2max:"50",atHr:"150",maxHr:"190",age:"30",rhr:"60"}, clicks:["calc();document.getElementById('age').value='';calc();copyResult();var s=String(__tbFs.readFileSync(process.cwd()+'/tools/sports/tester-7.html','utf8'));document.getElementById('__tbProbe').textContent='TCOPY '+((document.getElementById('res').dataset.copyValue===''&&s.indexOf(\"copyValue||e.textContent\")<0)?'OK':'BAD');"], expect:["TCOPY OK"], ref:"第392批：无效输入后复制缓存为空时不得回退复制错误提示或旧结果，应提示没有有效结果；旧 copyResult 用 copyValue||textContent。" }
,{ slug:"sports/altitude-acclimatization", clicks:["var s=__tbFs.readFileSync(process.cwd()+'/tools/sports/altitude-acclimatization.html','utf8');var ok=s.indexOf('elevSinceRest = 0;')>=0&&s.indexOf('elevSinceRest -= restInterval')<0&&s.indexOf('距上次休息')>=0;document.getElementById('__tbProbe').textContent='ALTRESET '+(ok?'OK':'BAD');"], expect:["ALTRESET OK"], ref:"第492批：休息日后累计值清零重新计数，不再保留超额（旧实现 -= restInterval 导致下一次报 400m 而实际只升 300m）；说明同步为距上次休息。" }
  ,{ slug: "sports/yoga-pose-generator", inputs: { difficulty: "beginner", focus: "strength" },
    clicks: ["var r=document.getElementById('result').innerHTML;var warm=['猫牛式','山式'].every(function(n){return r.indexOf(n)>=0;});var cool=['婴儿式','摊尸式'].every(function(n){return r.indexOf(n)>=0;});var note=r.indexOf('不参与难度/重点筛选')>=0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='YOGEX '+(warm&&cool&&note?'OK':'BAD');"],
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
  },
{
  "slug": "sports/speed-5",
  "inputs": {
    "v0": "5",
    "v1": "5",
    "t": "3",
    "m": "70"
  },
  "expect": [
    "匀速过程",
    "加速度为零，速度保持不变（匀速），合力为零。"
  ],
  "ref": "复核失败：v0=v1 时加速度为 0，必须标为匀速过程且提示合力为零；旧实现对 a>=0 一律加速，修复后精确 a===0 才判匀速。"
},
{
  "slug": "sports/speed-5",
  "inputs": {
    "v0": "5",
    "v1": "5.000000001",
    "t": "2",
    "m": "70"
  },
  "clicks": [
    "var h=String(document.getElementById('res').innerHTML);var ok=h.indexOf('加速过程')>=0&&h.indexOf('5.000e-10')>=0&&h.indexOf('3.500e-8')>=0&&h.indexOf('加速度为零')<0&&h.indexOf('匀速过程')<0;document.getElementById('__tbProbe').textContent='SP5TOL '+(ok?'OK':'BAD '+h.slice(0,160));"
  ],
  "expect": [
    "SP5TOL OK"
  ],
  "ref": "复核失败：非零极小加速度 5e-10 不得因 1e-9 容差被标成匀速/零加速度与零合力；现判据改精确符号，微小值用科学计数显示并通过探针断言不是零加速度。"
}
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

  console.log("==== sports calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
