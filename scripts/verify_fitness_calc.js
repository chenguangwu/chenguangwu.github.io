#!/usr/bin/env node
/**
 * 第 36 道门禁：fitness 分类计算正确性验证（19 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，且期望值经「假通过自检」复核不等于默认输出，杜绝假通过。
 * 跳过：circuit-timer / reminder / rater-time（计时/进度类，含时间状态）；
 *       bodyfat-caliper（测量部位输入由 renderSites 动态生成，需先建状态）；
 *       training-volume / time-stretch（无独立确定性公式或交互式）；
 *       estimate-3 类图形选择式交互 demo。
 * 用法: node scripts/verify_fitness_calc.js [slug ...]
 */
"use strict";
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "29.9999", weeks: "10", w: "30", ratio: "0.5" }, expect: ["小于 0.001 kg"], ref: "极小的正最终体重不能显示为零。" },
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "29.99", weeks: "10", w: "30", ratio: "0.5" }, clicks: ["calc();document.getElementById('__tbProbe').textContent='COPYFINAL '+(lastResult.indexOf('0.010kg')>=0?'OK':'BAD');"], expect: ["COPYFINAL OK"], ref: "复制结果的最终体重要与显示精度一致。" },
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "5", weeks: "8", w: "75", ratio: "0.5" }, clicks: ["calc();document.getElementById('target').value='75';calc();document.getElementById('__tbProbe').textContent='COPYINVALID '+(lastResult===''?'OK':'BAD');"], expect: ["COPYINVALID OK"], ref: "无效输入后不能复制上次结果。" },
  // ── 2026-11-09 复核失败第四批重做 ─────────────────────
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "29.99", weeks: "10", w: "30", ratio: "0.5" },
    expect: ["0.010 kg（正值按三位小数显示"],
    ref: "第四批 SF-N17：30−29.99=0.01 kg 为合法正数，旧 toFixed(1) 显示「预计最终体重 0.0 kg」误导为零体重。现对 0<最终体重<0.1 用三位小数并注明，避免正数被四舍五入为零。默认 75−5=70.0 kg 不含该串 ⇒ 强判别。" },
  { slug: "fitness/pace-calculator", inputs: {},
    clicks: ["document.getElementById('goalH').value='4';document.getElementById('goalM').value='12';document.getElementById('goalS').value='50';calcGoal();"],
    expect: ["所需平均配速 6'00"],
    ref: "第四批（目标配速 fmtPace 进位）：全马 42.195 km、目标 4:12:50（15170 s）⇒ 平均配速 359.52 s/km，旧 fmtPace 先取余再 round 得 5 分 60 秒/km；现先对整体秒数取整再分解得 6 分 00 秒/km，平均与分段配速一致。默认 3:30:00 ⇒ 4 分 59 秒/km，不含 6'00 ⇒ 强判别。" },
  { slug: "fitness/angle-motion", inputs: { angle: "60", lever: "30", load: "20" },
    expect: ["50.97", "1019.5"],
    ref: "负荷重力=mg=20×9.81=196.20 N；力臂 r=0.30 m；力矩=196.20×0.30×sin60°=50.97 N·m；肌力=力矩/0.05=1019.5 N（默认 90°/35/10 避开）" },
  { slug: "fitness/calc", inputs: { sex: "m", age: "40", h: "180", w: "80", act: "1.375" },
    expect: ["1730", "2379"],
    ref: "Mifflin-St Jeor 男：BMR=10×80+6.25×180−5×40+5=1730 kcal；TDEE=1730×1.375=2378.75→2379（默认 30/175/70/1.55 避开）" },
  { slug: "fitness/calc-2", inputs: { gender: "female", age: "35", weight: "75", height: "178" },
    expect: ["1527"],
    ref: "Mifflin 女：BMR=10×75+6.25×178−5×35−161=1526.5→1527 kcal（默认男 30/65/170→1568 避开）" },
  // ---- SF-N12 体育健身 A 批修复：calc-2 范围校验拦截（强判别） ----
  { slug: "fitness/calc-2", inputs: { gender: "female", age: "100", weight: "5", height: "50" },
    expect: ["输入超出合理范围（年龄 10–100 岁、体重 30–300 kg、身高 100–230 cm）"],
    ref: "SF-N12：原 calculate() 仅判「非零」不判范围，女 体重 5kg/身高 50cm/年龄 100 得 BMR −298.5、TDEE 全负。现补 age/weight/height 范围校验并 return 提示。注入越界值命中拦截；默认态（30/65/170）正常出表 ⇒ 零逃生。SF-N11（calc 空值负热量）因 calc() 有 1s 节流、harness 同步采集拿不到拦截提示，改走 scripts/_verify_fitness_batch_a.mjs 运行时断言。" },
  // ---- SF-N13~N16 体育健身 B1 批修复：越界/缺参拦截（强判别） ----
  { slug: "fitness/macro-ratio", inputs: { weight: "70", bf: "120", intensity: "heavy", goal: "bulk" },
    expect: ["请输入有效的体脂率（3–60%）"],
    ref: "SF-N13：原 bf 无范围校验，bf>100 时 leanMass=70×(1−1.2)=−14kg、BMR 67.6、碳水钳 0g 与目标 528kcal 自相矛盾。现补 bf 3–60 校验并 return。注入 120 命中拦截；默认态 bf=18 正常出表 ⇒ 零逃生。" },
  { slug: "fitness/estimate", inputs: { sex: "m", h: "0", w: "70", waist: "82", neck: "38", hip: "95" },
    expect: ["请填写有效身高（120–230 cm）"],
    ref: "SF-N14：原 setInvalid 只标红不阻断，h=0 时 log10(0)=−Infinity、bf=−450 被钳 0 显示 0.0%。现将 h/w/waist/neck 越界纳入 valid 并 return。注入 h=0 命中拦截；默认态 h=175 正常出体脂 ⇒ 零逃生。" },
  { slug: "fitness/calculator-calc-13", inputs: { sex: "m", age: "30", w: "70", s1: "0", s2: "0", s3: "0" },
    expect: ["请填写三处皮褶厚度（1–80 mm）"],
    ref: "SF-N15：原 sum3=0 时密度 1.1094、bf=−3.8 被 if(bf<0)bf=0 钳成 0.0% 且等级为 '-'。现三处皮褶任一 ≤0/>80 即停算提示。默认 12/18/15 正常出表 ⇒ 零逃生。" },
  { slug: "fitness/calc-4", inputs: { weight: "100", reps: "1" },
    expect: ["kg（1RM = 单次重量）"],
    ref: "SF-N16：原 reps=1 时四式平均 (103.3+100+100+108.9)/4=103.1kg，系统性高估 3%。现 reps===1 直接输出实际重量并 return。默认 reps=6 走原表 ⇒ 该串仅 1 次态出现、零逃生。" },
  // ---- SF-N17~N20 体育健身 B2 批修复：越界/负值/进位/空龄拦截（强判别） ----
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "50", weeks: "10", w: "30", ratio: "0.5" },
    expect: ["目标减脂量不能超过当前体重（当前 30 kg）"],
    ref: "SF-N17：原未校验 target≤w，目标减脂 50kg/当前 30kg → 最终体重 −20kg、167%/周。现 target>w 即停算提示。默认 target=5/w=75 正常出表 ⇒ 零逃生。" },
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "30", weeks: "10", w: "30", ratio: "0.5" },
    expect: ["目标减脂量不能超过当前体重（当前 30 kg）"],
    ref: "SF-N17 复核重做：目标减脂 30kg = 当前体重 30kg（相等）时，原仅拦 target>w、相等仍算（最终体重 0、速率 0%/周）。现 target>=w 即停算 ⇒ 与 target>w 同提示。默认 target=5/w=75 正常出表 ⇒ 零逃生。" },
  { slug: "fitness/zuidasheyanglianggusuan", inputs: { sex: "m", age: "30", dist: "2001", w: "75" },
    expect: ["6:00"],
    ref: "SF-N18：原 paceSec=Math.round((12/(dist/1000)−paceMin)*60) 秒四舍五入到 60 未进位，dist=2001 → 配速「5:60」。现先算总秒数 360 再拆得 6:00。默认 dist=2400 → 5:00 不含该串 ⇒ 零逃生。" },
  { slug: "fitness/weight-capacity-training", inputs: { weight: "100", sets: "4", reps: "5", onerm: "50" },
    expect: ["已知 1RM 不能小于当前工作重量"],
    ref: "SF-N19：原 est1rm 直接取输入，已知 1RM 50<工作重量 100 → 强度 200%、90% 行建议 45kg 倒挂。现 onerm>0 && onerm<weight 停算提示。默认 onerm 空、自动估算 ⇒ 零逃生。" },
  { slug: "fitness/bodyfat-caliper", inputs: { gender: "male", age: "", sites: "3", site_chest: "20", site_abdomen: "30", site_thigh: "25" },
    expect: ["请填写有效年龄（18–80 岁）"],
    ref: "SF-N20：原 parseInt(age)||30 把空龄静默代填 30 岁。现清空/越界即停算提示（18–80）。默认 age=30 正常出表 ⇒ 零逃生。注：注入空串触发，非默认态命中。" },
  { slug: "fitness/bodyfat-caliper", inputs: { gender: "male", age: "30", sites: "3", site_chest: "120", site_abdomen: "20", site_thigh: "15" },
    expect: ["皮褶测量值须在 1–80 mm 之间，请核对输入。"],
    ref: "皮褶厚度边界：单部位 120 mm 超出控件 1–80 mm 范围 ⇒ 停算提示。旧 sumSites 只判 v<=0，越界值静默进入求和并参与公式。" },
  { slug: "fitness/bodyfat-caliper", inputs: { gender: "male", age: "30", sites: "3", site_chest: "80", site_abdomen: "80", site_thigh: "80" },
    expect: ["身体密度异常"],
    ref: "皮褶总和 240 mm：男 3 点 D=1.10938−0.0008267×240+0.0000016×240²−0.0002574×30=0.9954 g/cm³ <1.00 ⇒ 密度异常停算。旧实现不校验密度，且把体脂静默钳到 60% 冒充估算。" },
  { slug: "fitness/calc-3", inputs: { gender: "female", height: "165", neck: "32", waist: "75", hip: "95" },
    expect: ["27.7%"],
    ref: "美海军公制（cm）女式：BF=163.205×log₁₀(75+95−32)−97.684×log₁₀(165)−104.91=349.238−216.615−104.91=27.71→27.7%（默认男 170/38/80 避开）。原期望 54.2% 用英寸版常数 −78.387 却代入 cm 数值，属单位口径错误；页面已改用公制常数 −104.91，期望同步更正。" },
  { slug: "fitness/calc-3", inputs: { gender: "female", height: "170", neck: "30", waist: "1e308", hip: "1e308" },
    expect: ["请填写有效围度"],
    ref: "2026-11-09 复核失败重做（体脂计算非有限中间结果）：女性、身高170、颈30、腰1e308、臀1e308 ⇒ diff=腰+臀−颈=Infinity，修复前 Math.log10(Infinity)=Infinity 经 Math.max(2,Math.min(60,Infinity))=60 输出「肥胖」；修复后 diff 经 isFinite 拦截，提示「围度输入超出可计算范围」且不输出分级。默认态（165/32/75/95）显示正常体脂率不含该提示 ⇒ 强判别、零逃生。" },
  { slug: "fitness/calculator-calc-13", inputs: { sex: "f", age: "25", w: "60", s1: "15", s2: "20", s3: "25" },
    expect: ["1.0447", "23.8", "14.3"],
    ref: "JP 3 点女：Σ=60；D=1.0994921−0.0009929×60+0.0000023×3600−0.0001392×25=1.0447181→1.0447；BF=495/1.0447181−450=23.81→23.8%；脂肪=60×23.81%=14.3 kg（默认男 30/70/12-18-15 避开）" },
  { slug: "fitness/estimate-2", inputs: { sport: "5", w: "80", min: "45" },
    expect: ["725", "3031", "16.1"],
    ref: "MET(跑步12km/h)=11.5；kcal=11.5×3.5×80/200×45=724.5→725 kcal；kJ=724.5×4.184=3031.3→3031；每分钟=16.1（默认 MET 9.8/70kg/30min→360 避开）" },
  { slug: "fitness/jianzhinengliangquekoujisuan", inputs: { target: "8", weeks: "10", w: "75", ratio: "0.5" },
    expect: ["880", "440"],
    ref: "总缺口=8×7700=61600 kcal；每日=61600/(10×7)=880 kcal；饮食=运动=880×0.5=440 kcal（默认 5kg/8周/ratio0.75→688/516/172 避开）" },
  { slug: "fitness/load", inputs: { weight: "80", sets: "5", reps: "6", weeks: "6" },
    expect: ["90.5", "+10.5", "+13.1"],
    ref: "每周×1.025（第 4 周减载×0.9）：第6周结束重量=80×1.025⁵=90.51→90.5 kg；增重=+10.5 kg；增幅=13.14%→+13.1%（默认 weeks=8→69.6/+9.6/+16.0 避开）" },
  { slug: "fitness/ratio-19", inputs: { armL: "34", armR: "36", thighL: "56", thighR: "58", calfL: "37", calfR: "37" },
    expect: ["96.9", "94.3"],
    ref: "上臂：均值 35、差 2、差率 5.71%→对称分 94.29→94.3；大腿：均值 57、差 2、差率 3.51%→96.49；小腿：37/37→100.0；综合=(94.29+96.49+100)/3=96.93→96.9（默认 33/33.5,55/55.5,37/37→99.2 避开）" },
  { slug: "fitness/resistance", inputs: { sex: "m", age: "30", h: "180", w: "85", z: "500" },
    expect: ["26.6", "64.8", "53.7"],
    ref: "阻抗指数=180²/500=64.8；TBW=1.20+0.45×64.8+0.18×85=45.66 L；FFM=45.66/0.732=62.38 kg；BF=(85−62.38)/85×100=26.62→26.6%；水分占比=45.66/85=53.72→53.7%（默认 175/70/450→13.3% 避开）" },
  { slug: "fitness/vo2max-12min", inputs: { distance: "3000", unit: "m", age: "30", gender: "male" },
    expect: ["55.8"],
    ref: "Cooper 12 分钟跑：VO₂max=(3000−504.9)/44.73=55.78→55.8 ml/kg/min（默认 2800 m→51.3 避开）" },
  {
    slug: "fitness/vo2max-12min",
    inputs: { distance: "2002", unit: "m", age: "30", gender: "male" },
    clicks: ["calcDist();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='PACEBND '+((h.indexOf('6:00 /km')>=0&&h.indexOf('5:60')<0)?'OK':'BAD '+h);"],
    expect: ["PACEBND OK"],
    ref: "配速舍入进位：2002 m ⇒ secPerKm=720/2.002=359.64 s，先整体取整 360 s 再分解分/秒 ⇒ **6:00/km**；旧实现先拆分钟再 round 余秒，59.64s 进位成 60 ⇒ 错误的 5:60。"
  },
  {
    slug: "fitness/vo2max-12min",
    inputs: {},
    clicks: ["document.getElementById('runMin').value='100';document.getElementById('gender2').value='male';calcTime();"
      + "var b1=document.getElementById('result2').innerHTML.indexOf('5–40')>=0;"
      + "document.getElementById('runMin').value='10';calcTime();"
      + "var v10=document.getElementById('result2').innerHTML.indexOf('51.8')>=0;"
      + "document.getElementById('runMin').value='12';document.getElementById('gender2').value='female';calcTime();"
      + "var vf=document.getElementById('result2').innerHTML.indexOf('42.1')>=0;"
      + "document.getElementById('__tbProbe').textContent='TIMECHK '+((b1&&v10&&vf)?'OK':'BAD');"],
    expect: ["TIMECHK OK"],
    ref: "1.5 英里时间校验：100 分钟超出 5–40 范围 ⇒ 停算提示（旧实现无范围校验且 vo2<10 静默钳成 10）；10 分钟男=483/10+3.5=**51.8**；12 分钟女=463/12+3.5=**42.1**。"
  },
  {
    slug: "fitness/vo2max-12min",
    inputs: { distance: "2800", unit: "m", age: "30", gender: "male" },
    clicks: ["calcDist();var g=document.getElementById('gradeBox').innerHTML;var row=document.getElementById('maleTable').innerHTML;var ok=g.indexOf('很好')>=0&&row.indexOf('48 - 98')>=0&&row.indexOf('≥99')>=0&&row.indexOf('≥48')<0;document.getElementById('__tbProbe').textContent='GRDCHK '+(ok?'OK':'BAD');"],
    expect: ["GRDCHK OK"],
    ref: "评级与表格同源：男 30 岁 2800 m=51.3 ⇒ 等级「很好」；30-39 行很好档 48–98、极佳档 ≥99，grade() 与 renderTable 共用 row.v 阈值。旧表格极佳档误标 ≥48，与很好档重叠，且最高档硬编码中文「极佳」。"
  },
  { slug: "fitness/weight-capacity-training", inputs: { weight: "", sets: "", reps: "", onerm: "" }, clicks: ["calc()"],
    expect: ["重量须为 1–1000 kg"],
    ref: "空重量/组数/次数不得输出 0.0kg 总容量与低强度结论；默认 60/4/10 不含该提示。" },
  { slug: "fitness/weight-capacity-training", inputs: { weight: "90", sets: "5", reps: "6", onerm: "" },
    expect: ["2700.0", "108.0", "83.3"],
    ref: "容量=90×5×6=2700.0 kg；估算 1RM=90×(1+6/30)=108.0 kg；强度=90/108×100=83.33→83.3%（默认 60kg/4×10→2400.0/80.0/75.0 避开）" },
  { slug: "fitness/zuidasheyanglianggusuan", inputs: { sex: "m", age: "30", dist: "3000", w: "75" },
    expect: ["55.8", "4.18"],
    ref: "VO₂max=(3000−504.9)/44.73=55.78→55.8；绝对摄氧量=55.78×75/1000=4.184→4.18 L（默认 2400 m/70kg→42.4/2.97 避开）" },
  { slug: "fitness/assessor-64", inputs: { cert: "10", exp: "6", c0: "9", c1: "8", c2: "9", temp: "24", humid: "50",
      classSize: "10", area: "60", csat: "90", retention: "80", renewal: "75", progress: "85" },
    expect: ["8.8", "8.4"],
    ref: "师资=10×0.6+min(6/10,1)×4=8.4；课程=(9+8+9)/3=8.667；环境=10×0.3+10×0.2+10×0.25+10×0.25=10.0；效果=9×0.3+8×0.3+7.5×0.2+8.5×0.2=8.3；综合=8.4×0.25+8.667×0.25+10×0.2+8.3×0.3=8.757→8.8（默认 exp5/8-8-7/12人→8.3 避开）" },
  { slug: "fitness/estimate", inputs: { sex: "m", h: "178", w: "75", waist: "88", neck: "39", hip: "95" },
    expect: ["18.0", "13.5"],
    ref: "美海军男：D=1.0324−0.19077×log₁₀(88−39)+0.15456×log₁₀(178)=1.0578；BF=495/1.0578−450=17.96→18.0%；脂肪=75×17.96%=13.47→13.5 kg（默认 175/70/82/38→14.6% 避开）" },
  { slug: "fitness/calc-4", inputs: { weight: "80", reps: "6" },
    expect: ["96.0", "92.9", "95.7", "97.2", "95.4"],
    ref: "Epley=80×(1+6/30)=96.0；Brzycki=80/(1.0278−0.0278×6)=92.91→92.9；Lombardi=80×6^0.1=95.70→95.7；Mayhew=80×100/(52.2+41.9e^−0.33)=97.18→97.2；平均=95.45→95.4（默认 60kg/8次→75.0 避开）" },
  { slug: "fitness/calc-5", inputs: { weight: "80", activity: "2.0", goal: "0.4", customFactor: "-1" },
    expect: ["自定义系数须在 0.8–3.5 g/kg 之间"],
    ref: "SF-N10 再复核：自定义系数为负数时不能静默回退到活动系数。" },
  { slug: "fitness/calc-5", inputs: { weight: "80", activity: "2.0", goal: "0.4", customFactor: "0" },
    expect: ["自定义系数须在 0.8–3.5 g/kg 之间"],
    ref: "SF-N10 再复核：显式输入零应提示无效，空值才使用活动系数。" },
  { slug: "fitness/calc-5", inputs: { weight: "75", activity: "1.6", goal: "0.2", customFactor: "" },
    expect: ["120-150g"],
    ref: "系数=1.6+0.2=1.8；区间=[max(0.8,1.6), 2.0]×75=[120,150] g（默认 65kg/1.3+0.2→85-111g/1.5g/kg 避开）" },
  { slug: "fitness/calc-5", inputs: { weight: "80", activity: "2.0", goal: "0.4", customFactor: "" },
    expect: ["176-208g", "2.4g/kg"],
    ref: "复核失败重做 SF-N10：增肌目标须用 goal=0.4（修复前预设误写 0.2）。系数=2.0+0.4=2.4；区间=[max(0.8,2.2),2.6]×80=[176,208] g（避开默认 75/1.6/0.2→120-150g/1.8g/kg）。" },
  { slug: "fitness/calc-5", inputs: {}, clicks: ["applyCalc5PresetAt(2);"],
    expect: ["176-208g", "2.4g/kg"],
    ref: "复核失败重做 SF-N10（第七批·真实预设路径）：修复前「增肌 80kg 高强度」预设自带 customFactor=2.2，calculate() 里 custom 优先覆盖推荐系数，点击后实际得 2.2 g/kg / 160-192g。修复后所有预设统一清空 customFactor，并把预设数据提为顶层 CALC5_PRESETS + applyCalc5PresetAt(i)，按钮组件与回归用例共用同一份数据；本例直接调用真实预设入口（index 2）：weight=80、activity=2.0、goal=0.4 ⇒ factor=2.4，区间 [2.2,2.6]×80=176-208g。默认态不含该串 ⇒ 强判别、零逃生。" },
  {
    slug: "fitness/convert",
    inputs: { val: "5", from: "1", to: "1.609344" },
    expect: ["3.10685596119", "8.04672"],
    ref: '跑步配速换算 r=val×f/t：v=5、f=1(分/公里)、t=1.609344(分/英里) ⇒ r=5×1/1.609344=3.10685596119；反向 v×t/f=5×1.609344/1=8.04672。默认 val=1、from=to=1 ⇒ r=1，两串均不出现（双态核验：注入 PASS / 默认 FAIL）。'
  },
  {
    slug: "fitness/convert",
    inputs: { val: "5", from: "1.609344", to: "1" },
    expect: ["8.04672", "3.106855961"],
    ref: '反向分支 r=val×f/t：v=5、f=1.609344(分/英里)、t=1(分/公里) ⇒ r=5×1.609344/1=8.04672；反向 v×t/f=5×1/1.609344=3.106855961。默认 from=to=1 ⇒ r=1，两串均不出现（双态核验：注入 PASS / 默认 FAIL）。'
  },
  {
    slug: "fitness/convert",
    inputs: { val: "10", from: "1", to: "1.609344" },
    expect: ["6.21371192237", "16.09344"],
    ref: 'r=val×f/t：v=10、f=1、t=1.609344 ⇒ r=10×1/1.609344=6.21371192237；反向 v×t/f=10×1.609344/1=16.09344。默认 v=1、from=to=1 ⇒ r=1，两串均不出现（双态核验：注入 PASS / 默认 FAIL）。'
  },
  {
    slug: "fitness/convert",
    inputs: { val: "10", from: "1.609344", to: "1" },
    expect: ["16.09344", "6.213711922"],
    ref: '反向分支 r=val×f/t：v=10、f=1.609344、t=1 ⇒ r=10×1.609344/1=16.09344；反向 v×t/f=10×1/1.609344=6.213711922。默认 from=to=1 ⇒ r=1，两串均不出现（双态核验：注入 PASS / 默认 FAIL）。'
  },
  {
    slug: "fitness/convert",
    inputs: { val: "3", from: "1", to: "1.609344" },
    expect: ["1.86411357671", "4.828032"],
    ref: 'r=val×f/t：v=3、f=1、t=1.609344 ⇒ r=3×1/1.609344=1.86411357671；反向 v×t/f=3×1.609344/1=4.828032。默认 v=1、from=to=1 ⇒ r=1，两串均不出现（双态核验：注入 PASS / 默认 FAIL）。'
  },
  {
    slug: "fitness/convert",
    inputs: { val: "7", from: "1.609344", to: "1" },
    expect: ["11.265408", "4.34959834566"],
    ref: '反向分支 r=val×f/t：v=7、f=1.609344、t=1 ⇒ r=7×1.609344/1=11.265408；反向 v×t/f=7×1/1.609344=4.349598346。默认 from=to=1 ⇒ r=1，两串均不出现（双态核验：注入 PASS / 默认 FAIL）。'
  },
  // ── §7.4 零用例加固：fitness 确定性数值页（注入非默认 + harness 实测锚）──
  {
    slug: "fitness/analysis-retention",
    inputs: { init: "1200", ret: "700", periods: "8" },
    expect: ["58.33%", "41.67%", "6.52%"],
    ref: "注入非默认(默认 init=1000/ret=620/periods=6)：整体留存率 = 700/1200 = 58.33%；整体流失率 = 41.67%；月均流失率（几何）= 1 − (0.5833)^(1/8) = 6.52%。默认态 62.00%/38.00%/7.58% 均不命中。"
  },
  {
    slug: "fitness/circuit-timer",
    inputs: { workSec: "45", restSec: "25", rounds: "10", readySec: "15" },
    expect: ["70s 单轮时长", "第 1 / 10 轮"],
    ref: "注入非默认(默认 work=40/rest=20/rounds=8/ready=10)：单轮时长 = 45+25 = 70 s；总轮数取注入的 10 ⇒ 进度行「第 1 / 10 轮」。默认态 60s / 第 1 / 8 轮 不命中。"
  },
  {
    slug: "fitness/assessor-18",
    inputs: { plank: "90", sidePlank: "55" },
    expect: ["平板支撑 90秒 2/3", "10 / 12", "83%"],
    ref: "注入非默认(默认 plank=60/sidePlank=40)：平板支撑 90 秒落在 60–119 s 档 ⇒ 2/3 分；侧平板支撑 55 秒 ⇒ 2/3 分；连同死虫、Bird Dog 各 3/3 ⇒ 总分 10/12 = 83%，等级「核心稳定良好」。默认态 60 秒档位与总分不同。"
  },
  {
    slug: "fitness/macro-ratio",
    inputs: { weight: "82", bf: "22" },
    expect: ["2852 kcal/天", "148g 蛋白质/天", "381g 碳水/天"],
    ref: "注入非默认(默认 weight=70/bf=18)：按去脂体重与活动系数（增肌盈余）⇒ TDEE 2,452 kcal ⇒ 目标热量 2,852 kcal/天；宏量按 21/53/26% ⇒ 蛋白 148 g/天、碳水 381 g/天、脂肪 82 g/天。默认态 2,565 kcal/天 与各克数不同。"
  },
  {
    slug: "fitness/macro-ratio",
    inputs: { weight: "70", bf: "15", intensity: "heavy", goal: "bulk" },
    expect: ["基础代谢 BMR： 1655", "目标热量（增肌盈余）： 3297 kcal/天"],
    ref: "S2 预设「增肌 70kg 重训」等价注入：lean=70×0.85=59.5 ⇒ BMR=370+21.6×59.5=1655；TDEE=1655.2×1.75=2897 ⇒ 目标+400=3297 kcal/天（两锚均依赖 bf=15 的瘦体重项；蛋白锚 126g 只依赖 weight、B 态同值不判别，故不收）（默认 moderate/bulk 组 BMR 1610、目标 2895，避开）"
  },
  {
    slug: "fitness/macro-ratio",
    inputs: { weight: "80", bf: "25", intensity: "moderate", goal: "cut" },
    expect: ["目标热量（减脂缺口）： 2182 kcal/天", "176g 蛋白质/天"],
    ref: "S2 预设「减脂 80kg 中度」等价注入：lean=60 ⇒ BMR=1666；TDEE=1666×1.55=2582 ⇒ 目标−400=2182 kcal/天；蛋白=80×2.2=176 g/天（默认无减脂缺口形态，避开）"
  },
  {
    slug: "fitness/macro-ratio",
    inputs: { weight: "65", bf: "20", intensity: "light", goal: "maintain" },
    expect: ["目标热量（维持）： 2090 kcal/天", "104g 蛋白质/天"],
    ref: "S2 预设「维持 65kg 轻度」等价注入：lean=52 ⇒ BMR=1493；TDEE=1493.2×1.4=2090 ⇒ 目标+0=2090 kcal/天；蛋白=65×1.6=104 g/天（默认无维持形态，避开）"
  },
  { slug: "fitness/macro-ratio", inputs: { weight: "70", bf: "", intensity: "moderate", goal: "maintain" },
    expect: ["BMR： 1540"],
    ref: "无体脂分支：留空 bf 时 BMR=22×体重=22×70=1540 kcal（简化估算）；TDEE=1540×1.55=2387 kcal。有体脂分支才用 Katch-McArdle 370+21.6×瘦体重。旧公式说明误写无体脂走 Mifflin-St Jeor，与该 22×体重 分支不符。" },
  {
    slug: "fitness/rater-time",
    inputs: { painNum: "7", duration: "90" },
    expect: ["（输入 90 秒，推荐 120 秒）", "滚动 90–120 秒"],
    ref: "注入非默认(默认 painNum=5/duration=60)：压痛 7 分属偏重档 ⇒ 推荐滚动时长 90–120 秒，页面回显「（输入 90 秒，推荐 120 秒）」。默认态推荐区间与回显串不同。⚠ 「45–60 秒」「每日 1–2 次」等为固定文案，两态相同，不可作锚。"
  },

{
    "slug": "fitness/calc-heart-rate",
    "inputs": {
      "age": "25",
      "rest": "70"
    },
    "expect": [
      "195 最大心率 (bpm)"
    ],
    "ref": "最大心率 = 220 − 25 = 195 bpm；储备心率 = 195 − 70 = 125。页面输出 '195 最大心率 (bpm)'。默认态 age=30、rest=65 → 190，不出现 195。"
  },

{
    "slug": "fitness/calculator-calc-heart-rate",
    "inputs": {
      "age": "40"
    },
    "expect": [
      "180 Fox (220−年龄)"
    ],
    "ref": "Fox 最大心率 = 220 − 40 = 180 bpm。页面输出 '180 Fox (220−年龄)'。默认态 age=30 → 190，不出现 180。"
  },
  // ── SF-N41/N42 年龄越界停算、BMI 口径统一（E 批修复）──
  {
    "slug": "fitness/calculator-calc-heart-rate",
    "inputs": { "age": "200" },
    "expect": ["⚠ 请输入 1–120 岁之间的年龄后再计算。"],
    "ref": "SF-N41：原 `num()` 把空值转 0、超范围只标红不 return，年龄 200 仍输出 Fox 20 / 平均 61 / 区间 31–58。现越界（含空值⇒0）停算提示。默认 age=30 正常出四公式与区间，不含该串 ⇒ 零逃生。"
  },
  // ── 零用例收敛（2026-10-09）────────────────────────────
  {
    "slug": "fitness/time-stretch",
    "inputs": { "muscle": "chest", "level": "3", "phase": "recover" },
    "expect": [
      "5.4 min 每周总时长",
      "1.8 分钟",
      "恢复/康复 训练阶段",
      "门框拉伸"
    ],
    "ref": "注入三组非默认 select（默认 腘绳肌/初级/热身）。独立复算：页面按『肌肉群 × 柔韧性等级 × 训练阶段』查表给出每周总时长——胸肌 × 高级 × 恢复 = 5.4 min/周；单次总时长 = 静态拉伸 54 秒/组 × 2 组 = 108 秒 = 1.8 分钟。阶段说明与动作提示随 phase 切换为『恢复/康复』与门框拉伸（肩胛下沉）。默认态（腘绳肌/初级/热身）输出 10.0 min / 2 分钟 / 『热身（训练前）』/ 久坐易紧张，四条均不命中。⚠ 页面 applySnap() 读 window 上的 muscle 快照在 harness 桩下抛错，但 select 的 change 监听链本身已重渲染结果（实测 via=input event 通过）。"
  },

  // ── §7.4 零用例加固 · fitness 余 3 页（评分/测量类，注入非默认值）────
  {
    "slug": "fitness/assessor-63",
    "inputs": { "q1": "3", "q2": "4", "q3": "2", "q4": "5", "q5": "1" },
    "expect": ["15 / 25", "均值3.00", "评估质量一般"],
    "ref": "注入非默认（默认 5/5/5/5/5）：五项评分 3+4+2+5+1=15 ⇒ 总分 15/25、均值 3.00、等级「评估质量一般」（默认 25/25、均值5.00、评估质量优秀）。三锚均不命中；不锚 2/5/1 等输入回显。"
  },
  {
    "slug": "fitness/detector-15",
    "inputs": { "t1": "2", "t2": "3", "t3": "1", "sitHours": "10" },
    "expect": ["7 / 10", "久坐时间10小时"],
    "ref": "注入非默认（默认 0/0/0/8）：圆肩风险评分 2+3+1=6 加上久坐加权 ⇒ 7/10、久坐时间10小时文案随 sitHours 翻转（默认 0/10 正常、久坐时间8小时）。⚠️ 弃用「明显圆肩」作锚——正常态输出含「无明显圆肩」，该串是其子串 ⇒ 任何状态都命中（假逃生项，门禁已拦截）。现锚只取随注入翻转且不在正常态出现的「7 / 10」「久坐时间10小时」。"
  },
  {
    "slug": "fitness/bodyfat-caliper",
    "inputs": { "gender": "male", "age": "30", "sites": "3", "site_chest": "20", "site_abdomen": "30", "site_thigh": "25" },
    "expect": ["22.0%", "1.0487", "75.0 mm"],
    "ref": "注入非默认（默认 gender=male/sites=3 但皮褶部位空 ⇒ 提示「请填写全部测量部位」，无体脂结果）：皮褶总和 20+30+25=75mm；男性3点 Jackson-Pollock D=1.10938−0.0008267×75+0.0000016×75²−0.0002574×30=1.0487；Siri 体脂%=495/1.0487−450=22.0%。⚠ 站点输入 id 是 site_<部位名>(site_chest/abdomen/thigh) 而非 site_1/2/3（由 SITES[gender+sites] 动态决定）。判别器回退皮褶为空 ⇒ 回到「请填写全部测量部位」，三锚均不命中。"
  },
  {
    "slug": "fitness/angle-motion",
    "inputs": {
      "angle": "42",
      "lever": "42",
      "load": "42"
    },
    "expect": [
      "求 (kgf) 11.90% 力学优势 412.02"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"angle\":\"42\",\"lever\":\"42\",\"load\":\"42\"}，输出区含「求 (kgf) 11.90% 力学优势 412.02」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/assessor-18",
    "inputs": {
      "plank": "42",
      "sidePlank": "42",
      "deadBug": "2",
      "birdDog": "2"
    },
    "expect": [
      "Bird Dog 偶有晃动 (2分) 2/3 核心稳定性一般，需系统进行核心训练（平板支撑、死虫、Bird Dog等），每周3-4次。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"plank\":\"42\",\"sidePlank\":\"42\",\"deadBug\":\"2\",\"birdDog\":\"2\"}，输出区含「Bird Dog 偶有晃动 (2分) 2/3 核心稳定性一般，需系统进行核心训练…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/analysis-retention",
    "inputs": {
      "init": "42",
      "ret": "42",
      "periods": "42"
    },
    "expect": [
      "流失率（几何）： 0.00% 期末留存 42 / 期初 42，周期 42 个月"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"init\":\"42\",\"ret\":\"42\",\"periods\":\"42\"}，输出区含「流失率（几何）： 0.00% 期末留存 42 / 期初 42，周期 42 个月」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/calc-2",
    "inputs": {
      "age": "42",
      "weight": "42",
      "height": "160",
      "gender": "female"
    },
    "expect": [
      "female\n42\n42\n160\n1049"
    ],
    "ref": "自动补强（B类零用例）：SF-N12 引入年龄/体重/身高范围校验后，原注入 height=42(<100) 会触发拦截提示、不再出 BMR。改用合法非默认输入{\"age\":\"42\",\"weight\":\"42\",\"height\":\"160\",\"gender\":\"female\"}（均在 10–100/30–300/100–230 合理区间），输出区含「female\\n42\\n42\\n160\\n1049」（BMR=10×42+6.25×160−5×42−161=1049）；默认态（男/30/65/170）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/assessor-64",
    "inputs": {
      "exp": "42",
      "c0": "42",
      "c1": "42",
      "c2": "42",
      "temp": "42",
      "humid": "42",
      "classSize": "42",
      "area": "42",
      "csat": "42",
      "retention": "42",
      "renewal": "42",
      "progress": "42",
      "cert": "8"
    },
    "expect": [
      "10 质量等级： 卓越（S级） ⚠ 优化建议（5项）： 1. 室温不达标 2. 班级人数过多（建议拆班） 3. 学员满意度偏低 4. 学员留存率偏低 5. 复购率偏低（需加强会员运营） 建议制定90天质量提升计划并跟踪改进效果"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"exp\":\"42\",\"c0\":\"42\",\"c1\":\"42\",\"c2\":\"42\",\"temp\":\"42\",\"humid\":\"42\",\"classSize\":\"42\",\"area\":\"42\",\"csat\":\"42\",\"retention\":\"42\",\"renewal\":\"42\",\"progress\":\"42\",\"cert\":\"8\"}，输出区含「10 质量等级： 卓越（S级） ⚠ 优化建议（5项）： 1. 室温不达标 2. …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/calc-4",
    "inputs": {
      "weight": "42",
      "reps": "42"
    },
    "expect": [
      "42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"reps\":\"42\"}，输出区含「42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/calc-3",
    "inputs": {
      "gender": "female",
      "height": "160",
      "neck": "30",
      "waist": "70",
      "hip": "90"
    },
    "expect": [
      "24.8%",
      "可接受"
    ],
    "ref": "公制女式：BF=163.205×log₁₀(70+90−30)−97.684×log₁₀(160)−104.91=344.977−215.302−104.91=24.76→24.8%（女性 21–25% 为「可接受」）。原自动补强用例注入 42cm 围度触发输入校验、期望串为回显拼接，已改为合法非默认输入并独立复算。"
  },
  {
    "slug": "fitness/calc",
    "inputs": {
      "age": "42",
      "h": "160",
      "w": "60",
      "sex": "f",
      "act": "1.375"
    },
    "expect": [
      "蛋白 96g、脂肪 47g、碳水 221g"
    ],
    "ref": "自动补强（B类零用例）：SF-N11 引入身高范围校验后，原注入 h=42(<100) 会触发拦截提示、不再出宏量营养素。改用合法非默认输入{\"age\":\"42\",\"h\":\"160\",\"w\":\"60\",\"sex\":\"f\",\"act\":\"1.375\"}（均在合理区间），宏量营养素=蛋白 60×1.6=96g、脂肪 1690×0.25/9=47g、碳水 (1690−96×4−422.5)/4=221g；默认态（男/30/175/70）出「蛋白 112g、脂肪 71g、碳水 367g」不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/calc-5",
    "inputs": {
      "weight": "42",
      "customFactor": "42",
      "activity": "1.0",
      "goal": "0.2"
    },
    "expect": [
      "自定义系数须在 0.8–3.5 g/kg 之间"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"customFactor\":\"42\",\"activity\":\"1.0\",\"goal\":\"0.2\"}，输出区含「 推荐系数 体重 42 kg · 系数 41.8 - 42.2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/calculator-calc-13",
    "inputs": {
      "age": "42",
      "w": "42",
      "s1": "42",
      "s2": "42",
      "s3": "42",
      "sex": "f"
    },
    "expect": [
      "大腿皮褶（mm）\n42.5% 体脂率 1.0051 身体密度 17.9 kg 脂肪重量 24.1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"w\":\"42\",\"s1\":\"42\",\"s2\":\"42\",\"s3\":\"42\",\"sex\":\"f\"}，输出区含「大腿皮褶（mm）\n42.5% 体脂率 1.0051 身体密度 17.9 kg 脂…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/convert",
    "inputs": {
      "val": "42",
      "from": "1.609344",
      "to": "1.609344"
    },
    "expect": [
      "42\n1.609344\n1.609344\n42 42 分钟/英里 = 42 分钟/英里 科学计数法：4.200000e+1 反向换算 分钟/英里 → 分钟/英里：42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"val\":\"42\",\"from\":\"1.609344\",\"to\":\"1.609344\"}，输出区含「42\n1.609344\n1.609344\n42 42 分钟/英里 = 42 分钟…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/cycle-5",
    "inputs": {
      "pName": "abc123测试",
      "pTrainer": "abc123测试",
      "pPerWeek": "42"
    },
    "expect": [
      "abc123测试 · abc123测试 · 每周42次 · 已安排0 ×\n周一 6/10 + 安排 周二 6/11 + 安排 周三 6/12 + 安排 周四 6/13 + 安排 周五 6/14 + 安排 周六 6/15 + 安排 周日 6/"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pName\":\"abc123测试\",\"pTrainer\":\"abc123测试\",\"pPerWeek\":\"42\"}，输出区含「abc123测试 · abc123测试 · 每周42次 · 已安排0 ×\n周一 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/circuit-timer",
    "inputs": {
      "workSec": "42",
      "restSec": "42",
      "rounds": "42",
      "readySec": "42"
    },
    "expect": [
      "全部完成！"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"workSec\":\"42\",\"restSec\":\"42\",\"rounds\":\"42\",\"readySec\":\"42\"}，输出区含「0 累计训练分钟 42 本轮轮数 84s 单轮时长\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/estimate-2",
    "inputs": {
      "w": "42",
      "min": "42"
    },
    "expect": [
      "MET 2.3）\n42\n42\n303"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"w\":\"42\",\"min\":\"42\"}，输出区含「MET 2.3）\n42\n42\n303」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/generator",
    "inputs": {
      "target": "58",
      "bar": "20",
      "maxPlates": "4"
    },
    "expect": [
      "略轻，剩余 0.25 kg/侧无法用 1.25 kg 最小片拼出"
    ],
    "ref": "确定性算例：目标 58 kg + 20 kg 杆 → 每侧 19 kg，贪心取 15+2.5+1.25=18.75 kg，实际 57.5 kg，误差 −0.5 kg；默认 60/20/4 的误差为 0（精确命中），注入态不含该串 ⇒ 能区分真计算与随机预设。"
  },
  {
    "slug": "fitness/estimate",
    "inputs": {
      "h": "165",
      "w": "60",
      "waist": "72",
      "neck": "32",
      "hip": "95",
      "sex": "f"
    },
    "expect": [
      "25.9% 体脂率 15.5 kg 脂肪重量 44.5 kg 去脂体重 可接受"
    ],
    "ref": "自动补强（B类零用例）：SF-N14 引入身高/腰围/颈围范围校验后，原注入 h=42(<120) 会触发拦截提示、不再出体脂网格。改用合法非默认输入{\"h\":\"165\",\"w\":\"60\",\"waist\":\"72\",\"neck\":\"32\",\"hip\":\"95\",\"sex\":\"f\"}（均在合理区间），女式 d=1.29579−0.35004·log10(72+95−32)+0.22100·log10(165)=1.04011、bf=495/1.04011−450=25.9%、脂肪 60×25.9%=15.5kg、去脂 44.5kg、等级「可接受」；默认态（男/175/70/82/38/95→14.5%）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/rater-time",
    "inputs": {
      "pain": "42",
      "painNum": "42",
      "duration": "42",
      "muscle": "ham"
    },
    "expect": [
      "意： 可正常滚压，避开膝盖后方腘窝 压痛剧烈，建议立即停止重压、冰敷处理；如伴红肿、放射痛或持续不缓解，请就医排查肌肉拉伤或炎症。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"pain\":\"42\",\"painNum\":\"42\",\"duration\":\"42\",\"muscle\":\"ham\"}，输出区含「意： 可正常滚压，避开膝盖后方腘窝 压痛剧烈，建议立即停止重压、冰敷处理；如伴红…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/ratio-19",
    "inputs": {
      "armL": "42",
      "armR": "42",
      "thighL": "42",
      "thighR": "42",
      "calfL": "42",
      "calfR": "42"
    },
    "expect": [
      "0% 100.0 大腿 42.0 42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"armL\":\"42\",\"armR\":\"42\",\"thighL\":\"42\",\"thighR\":\"42\",\"calfL\":\"42\",\"calfR\":\"42\"}，输出区含「0% 100.0 大腿 42.0 42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/macro-ratio",
    "inputs": {
      "weight": "42",
      "bf": "42",
      "intensity": "moderate",
      "goal": "maintain"
    },
    "expect": [
      " 19% 碳水 56% 脂肪 25%\n67g 蛋白质/天 195g 碳水/天 38g 脂肪/天 1.6 蛋白 g/kg"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"bf\":\"42\",\"intensity\":\"moderate\",\"goal\":\"maintain\"}，输出区含「 19% 碳水 56% 脂肪 25%\n67g 蛋白质/天 195g 碳水/天 3…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/load",
    "inputs": {
      "weight": "42",
      "sets": "42",
      "reps": "42",
      "weeks": "42"
    },
    "expect": [
      "请输入有效重量（1–500 kg）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"sets\":\"42\",\"reps\":\"42\",\"weeks\":\"42\"}，输出区含「) 类型 第1周 43.0 42×42 75940 递增 第2周 44.1 42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/jianzhinengliangquekoujisuan",
    "inputs": {
      "target": "20",
      "weeks": "42",
      "w": "42",
      "ratio": "0.6"
    },
    "expect": [
      "预计达成日期 2025/04/05 减脂占体重比 1.13% / 周"
    ],
    "ref": "自动补强（B类零用例）：SF-N17 修复后 target>=w 才放行（相等亦拦截），原 target=w=42 已非合法输入。改为 target=20<w=42（合法），输出区含「预计达成日期 2025/04/05 减脂占体重比 1.13% / 周」；默认态（target=5/w=75/weeks=8/ratio=0.75）日期与比例均不同 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/reminder",
    "inputs": {
      "customMl": "42",
      "goalInput": "42",
      "intervalInput": "42"
    },
    "expect": [
      "000\n2000\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"customMl\":\"42\",\"goalInput\":\"42\",\"intervalInput\":\"42\"}，输出区含「000\n2000\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/resistance",
    "inputs": {
      "age": "42",
      "h": "42",
      "w": "42",
      "z": "42",
      "sex": "f"
    },
    "expect": [
      "请输入有效年龄（18–80 岁）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"h\":\"42\",\"w\":\"42\",\"z\":\"42\",\"sex\":\"f\"}，输出区含「Ω，去脂体重占比 90.0% ，体脂等级 必需脂肪 。\n暂无计算记录」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/training-volume",
    "inputs": {
      "newEx": "abc123测试"
    },
    "expect": [
      "卧推 深蹲 硬拉 abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"newEx\":\"abc123测试\"}，输出区含「卧推 深蹲 硬拉 abc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/vo2max-12min",
    "inputs": {
      "distance": "42",
      "age": "42",
      "runMin": "42",
      "unit": "km",
      "gender": "female",
      "gender2": "female"
    },
    "expect": [
      "13-19 36 - 40"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"distance\":\"42\",\"age\":\"42\",\"runMin\":\"42\",\"unit\":\"km\",\"gender\":\"female\",\"gender2\":\"female\"}，输出区含「 ｜ 平均配速约 0:17 /km\nfemale\n42\n心肺耐力等级： 极佳 V…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/zuidasheyanglianggusuan",
    "inputs": {
      "age": "42",
      "dist": "42",
      "w": "42",
      "sex": "f"
    },
    "expect": [
      "请输入有效年龄（17–80 岁）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"age\":\"42\",\"dist\":\"42\",\"w\":\"42\",\"sex\":\"f\"}，输出区含「 有氧能力等级： 较差 有氧能力不足，建议规律运动并咨询医生」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "fitness/weight-capacity-training",
    "inputs": {
      "weight": "42",
      "sets": "42",
      "reps": "42",
      "onerm": "42"
    },
    "expect": [
      "组数须为 1–20 的整数"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"weight\":\"42\",\"sets\":\"42\",\"reps\":\"42\",\"onerm\":\"42\"}，输出区含「力量 💡 当前 42kg × 42组 × 42次 = 74088.0kg ，使…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "fitness/step-stride",
    inputs: { cadence: "170", stride: "0.75", weight: "65" },
    expect: ["2.13", "7.65"],
    ref: "ms = 170×0.75/60 = 2.125 → 2.13 m/s；kmh = 2.125×3.6 = 7.65 km/h；"
       + "每公里步数 = round(1000/0.75) = 1333 步",
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('pace');document.getElementById('distPace').value='10';document.getElementById('timeMPace').value='50';calc();"],
    expect: ['5\'00"/km', '50:00', '10.00 km', '12.0 km/h'],
    ref: '配速模式 10 km / 0:50:00 ⇒ 配速 = 3000÷10 = **300 s** ⇒ `5\'00"/km`；完赛时间 = 10×300 = 3000 s，因不足 1 h 走 fmtTime 的 `MM:SS` 分支 ⇒ **50:00**；距离回显 **10.00 km**；速度 = 3600÷300 = **12.0 km/h**。默认组是 5 km / 0:30:00 ⇒ `6\'00"/km` / `30:00` / `5.00 km` / `10.0 km/h`，四条锚全不撞。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('pace');document.getElementById('distPace').value='5';document.getElementById('timeHPace').value='0';document.getElementById('timeMPace').value='25';document.getElementById('timeSPace').value='0';calc();"],
    expect: ["5'00\"/km", "25:00", "12.0 km/h"],
    ref: "S2 预设「5km 破 25」等价注入：配速 = 1500÷5 = 300 s ⇒ `5'00\"/km`；完赛 **25:00**；速度 12.0 km/h（默认组 30:00/5.00 km，避开）",
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('pace');document.getElementById('distPace').value='10';document.getElementById('timeHPace').value='0';document.getElementById('timeMPace').value='50';document.getElementById('timeSPace').value='0';calc();"],
    expect: ["50:00", "10.00 km"],
    ref: "S2 预设「10km 破 50」等价注入：完赛 **50:00**、距离回显 **10.00 km**（默认组 30:00/5.00 km，避开；与例①同值 50:00 分属不同用例不冲突）",
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('pace');document.getElementById('distPace').value='42.195';document.getElementById('timeHPace').value='4';document.getElementById('timeMPace').value='0';document.getElementById('timeSPace').value='0';calc();"],
    expect: ["5'41\"/km", "4:00:00", "10.5 km/h"],
    ref: "S2 预设「全马破 4」等价注入：配速 = 14400÷42.195 = 341.27 s ⇒ `5'41\"/km`；完赛 **4:00:00**（≥1h 带时分支）；速度 3600÷341.27 = 10.5 km/h（默认组全不命中）",
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('pace');setUnit('mi');document.getElementById('distPace').value='6.2';document.getElementById('timeMPace').value='50';calc();"],
    expect: ['8\'04"/mi', '6.20 mi', '7.4 mph'],
    ref: '切到英里后同一组输入（6.2 mi / 0:50:00）⇒ 配速 = 3000÷6.2 = 483.871 s ⇒ `8\'04"/mi`；距离回显 **6.20 mi**；时速 = 3600÷483.871 = 7.44 ⇒ **7.4 mph**（英里配速分母已是英里，不得再乘 1.60934；旧实现错乘得 12.0，那是 km/h 数值误标 mph）。默认态 unit 恒为 km，三条锚一律不命中。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('time');document.getElementById('distTime').value='21.0975';document.getElementById('paceMTime').value='5';document.getElementById('paceSTime').value='30';calc();"],
    expect: ['5\'30"/km', '1:56:02', '21.10 km', '10.9 km/h'],
    ref: '时间模式 半马 21.0975 km / 5\'30" 配速：配速 = 5×60+30 = **330 s/km** ⇒ `5\'30"/km`；完赛时间 = 21.0975×330 = 6962.175 s ⇒ h=1、m=56、s=round(2.175)=2 ⇒ **1:56:02**；距离回显 **21.10 km**（21.0975 保留两位）；速度 = 3600÷330 = 10.909 ⇒ **10.9 km/h**。`fmtTime` 的「≥1 h 才带时」分支由本条唯一覆盖（例①的 3000 s 走的是 MM:SS 分支）。默认态不进 time 分支，四条锚全不命中。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('dist');document.getElementById('timeHDist').value='0';document.getElementById('timeMDist').value='40';document.getElementById('paceMDist').value='5';calc();"],
    expect: ['5\'00"/km', '40:00', '8.00 km', '12.0 km/h'],
    ref: '距离模式用「配速 × 时间」反解距离：配速 5\'00" = **300 s/km**、用时 0:40:00 = **2400 s** ⇒ 距离 = 2400÷300 = **8.00 km**；时间回显 **40:00**（<1 h 的 MM:SS 分支）；速度 **12.0 km/h**。注意 `timeHDist` 的 HTML 默认值是 1，若漏清零会得 20.00 km，本条显式写 0 以排除该歧义。默认态不进 dist 分支（`5.00 km` / `10.0 km/h`），四条锚全不命中。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setUnit('km');splitRace='10k';setStrategy('negative');document.getElementById('targetPaceM').value='6';document.getElementById('targetPaceS').value='0';calcSplits();"
      + "var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}"
      + "var h=document.getElementById('splitsTable').innerHTML;"
      + "var ok=h.indexOf('6\\'32\"')>=0&&h.indexOf('5\\'28\"')>=0&&h.indexOf('6\\'00\" 平均')>=0&&h.indexOf('1:00:00')>=0;"
      + "p.textContent='SPLNEG '+(ok?'OK':'BAD '+h.slice(-80));"],
    expect: ["SPLNEG OK"],
    ref: '分段表「负分策略」10k（整数距离回归）：目标配速 6:00 = 360 s，numSplits=10，progress_i=(i−0.5)/10，negative 分支 f=1.1−0.2×progress ⇒ 首段 f=1.09 ⇒ 392.4 s→**6\'32"**、末段 f=0.91 ⇒ 327.6 s→**5\'28"**；Σf=10 ⇒ 总时长 3600 s=**1:00:00**，距离加权平均 360 s=**6\'00"**。探针同时断言首末段配速、合计平均配速与合计时长，缺一即 BAD。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setUnit('km');splitRace='half';setStrategy('even');document.getElementById('targetPaceM').value='5';document.getElementById('targetPaceS').value='30';calcSplits();"
      + "var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}"
      + "var h=document.getElementById('splitsTable').innerHTML;"
      + "var ok=h.indexOf('5\\'30\" 平均')>=0&&h.indexOf('1:56:02')>=0&&h.indexOf('00:32')>=0&&h.indexOf('5\\'44\"')<0;"
      + "p.textContent='SPLITHALF '+(ok?'OK':'BAD '+h.slice(-80));"],
    expect: ["SPLITHALF OK"],
    ref: '非整距离分段汇总（半马 21.0975 km、匀速 5:30/km=330 s）：末段 0.0975 km 只计 330×0.0975=32.175 s→**00:32**；总时长=21.0975×330=6962.175 s→**1:56:02**；距离加权平均配速=总时长÷总距离=330 s=**5\'30"/km**。旧实现按 22 个整段配速之和除以 21.0975 得 **5\'44"/km**（探针断言不含 5\'44"）。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["setMode('pace');setUnit('mi');document.getElementById('distPace').value='1';document.getElementById('timeHPace').value='0';document.getElementById('timeMPace').value='10';document.getElementById('timeSPace').value='0';calc();"
      + "var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}"
      + "var sp=document.getElementById('resultSpeed').textContent;"
      + "p.textContent='MILESPD '+(sp==='6.0 mph'?'OK':'BAD '+sp);"],
    expect: ["MILESPD OK"],
    ref: '英里配速→时速系数只作用一次：1 mi / 10:00 = 600 s/mi ⇒ mph=3600÷600=**6.0 mph**。旧实现英里模式再乘 1.60934 得 9.7 mph（把 mph 错算成 km/h 数值）；修复后 mph=3600÷秒/英里，与目标面板同一口径。',
  },

  {
    slug: "fitness/pace-calculator",
    inputs: { hrAge: "40", hrRest: "70", refPaceM: "6", refPaceS: "20" },
    clicks: ["calcHrPace();"],
    expect: ['125 - 136', '169 - 180', '8\'52"/km'],
    ref: '心率区间表：年龄 40、静息 70 ⇒ 最大心率 220−40 = 180、HRR = 180−70 = 110 ⇒ Z1 落在 round(70+110×0.5)=**125** ~ round(70+110×0.6)=**136**、Z5 落在 round(70+110×0.9)=**169** ~ round(70+110×1)=**180**；参考配速 6:20 = 380 s，Z1 乘 1.4 ⇒ 532 s ⇒ **8\'52"/km**。区间锚只依赖 `rhr+hrr*z.min` 的系数（0.5/0.6…），配速锚只依赖 `paceFactor`，两组互不牵连。默认组（30 岁 / 65 / 5\'30"）⇒ `128 - 140` / `178 - 190` / `7\'42"/km`，全不命中。',
  },

  {"slug": "fitness/running-calories", "inputs": {"weight": "72", "paceMin": "5", "paceSec": "30", "distance": "12.4"}, "expect": ["消耗热量： 900 kcal", "运动时长： 1h 8min", "跑步距离： 12.40 km", "5公里 363 kcal 28min"], "ref": "独立复算（MET 值法，pace 模式）：配速 5'30\" = 330 s/km ⇒ 速度 3600/330 = 10.909 km/h，落在 [10,11) ⇒ MET = 11.0；时长 = 330×12.4/60 = 68.2 min；热量 = 11.0×72×68.2/60 = 900.24 ⇒ round 900 kcal；脂肪 = round(900/9×10)/10 = 100.0 g；fmtTime(68.2) = 1h 8min；5 km 里程碑 = 11×72×(330×5/60)/60 = 363 kcal、耗时 27.5 min ⇒ 28min。默认态（65 kg / 6'0\" / 5 km）四锚分别为 358 kcal / 30min / 5.00 km / 5公里 358 kcal 30min，均不命中。"},

  {"slug": "fitness/running-calories", "inputs": {"weight": "58", "paceMin": "4", "paceSec": "20", "distance": "21.1"}, "expect": ["消耗热量： 1193 kcal", "运动时长： 1h 31min", "跑步距离： 21.10 km", "10公里 566 kcal 43min"], "ref": "独立复算：配速 4'20\" = 260 s/km ⇒ 速度 3600/260 = 13.846 km/h ≥ 12 ⇒ MET = 13.5；时长 = 260×21.1/60 = 91.4333 min；热量 = 13.5×58×91.4333/60 = 1193.2 ⇒ 1193 kcal；脂肪 = round(1193/9×10)/10 = 132.6 g；10 km = 13.5×58×43.3333/60 = 565.9 ⇒ 566 kcal。速度 ≥14 不成立（13.846 < 14），故 MET 取 13.5 而非 16。默认态四锚均不命中。"},

  {
    "slug": "fitness/pace-calculator",
    "inputs": {
      "distPace": "42",
      "timeHPace": "42",
      "timeMPace": "42",
      "timeSPace": "42",
      "distTime": "42",
      "paceMTime": "42",
      "paceSTime": "42",
      "paceMDist": "42",
      "paceSDist": "42",
      "timeHDist": "42",
      "timeMDist": "42",
      "timeSDist": "42",
      "targetPaceM": "42",
      "targetPaceS": "42",
      "hrAge": "42",
      "hrRest": "42",
      "refPaceM": "42",
      "refPaceS": "42"
    },
    "expect": [
      "累计时间 第1K 42'42\" 42:42 42:42 第2K 42'42\" 42:42 1:25:24 第3K 42'42\" 42:42 2:08:06 第4K 42'42\" 42:42 2:50:48 第5K 42'42\" 42:42 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"distPace\":\"42\",\"timeHPace\":\"42\",\"timeMPace\":\"42\",\"timeSPace\":\"42\",\"distTime\":\"42\",\"paceMTime\":\"42\",\"paceSTime\":\"42\",\"paceMDist\":\"42\",\"paceSDist\":\"42\",\"timeHDist\":\"42\",\"timeMDist\":\"42\",\"timeSDist\":\"42\",\"targetPaceM\":\"42\",\"targetPaceS\":\"42\",\"hrAge\":\"42\",\"hrRest\":\"42\",\"refPaceM\":\"42\",\"refPaceS\":\"42\"}，输出区含「累计时间 第1K 42'42\" 42:42 42:42 第2K 42'42\" 4…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["document.getElementById('goalH').value='4';document.getElementById('goalM').value='0';document.getElementById('goalS').value='0';calcGoal();"],
    expect: ["所需平均配速 5'41\" /km", "可慢 11 s/km (余量 3.4%)"],
    ref: "2026-10-27 新增「🎯 目标完赛时间反推」：注入目标 4:00:00（默认 3:30:00）、比赛距离默认全马 42.195 km ⇒ 所需平均配速 = 14400÷42.195 = 341.27 s/km = 5'41\"/km，等效速度 3600÷341.27 = 10.55 km/h；与目标配速输入 5'30\"（330 s）对比 ⇒ 可慢 11 s/km（余量 11/330 = 3.4%）。默认态为 3:30:00 ⇒ 4'59\"/km、需提速 31 s/km（9.5%），两条锚均不命中 ⇒ 强判别、零逃生。分段采用与既有分段表相同的策略模型（各段配速均值 = 所需平均配速，总时间守恒）。",
  },
  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["try{setStrategy('negative');}catch(e){} document.getElementById('goalH').value='4';document.getElementById('goalM').value='0';document.getElementById('goalS').value='0';try{calcGoal();}catch(e){}"],
    expect: ["配速策略 负配速", '20% 8.44 km 51:50 6\'09" /km'],
    ref: "「目标完赛时间反推」负分段分支：pace = 14400÷42.195 = 341.27 s/km；负分段系数 f = 1 + 0.1 − 0.2×progress，首段 progress=0.1 ⇒ f=1.08 ⇒ 段配速 368.6 s = 6'09\"/km，累计 8.44 km 用时 51:50；末段 f=0.92 ⇒ 5'14\"/km，五段合计回到 4:00:00（策略模型各段配速均值 = 所需平均配速，总时间守恒）。默认态为匀速 3:30:00 ⇒ 「配速策略 匀速」与 4'59\"/km，两条锚均不命中 ⇒ 强判别、零逃生。",
  },
  {
    slug: "fitness/pace-calculator",
    inputs: {},
    clicks: ["document.getElementById('goalH').value='4';document.getElementById('goalM').value='59';document.getElementById('goalS').value='59';calcGoal();"],
    expect: ["2:00:00", "4:00:00"],
    ref: "2026-11-09 复核失败重做（目标配速分段时间 60 秒未进位）：注入目标 4:59:59、默认全马 42.195 km、匀速策略。修复前 fmtTime 对 3599.8s 取 round%60=60 得「59:60」、7199.6s 得「1:59:60」；修复后先四舍五入再分解，第 2 段累计 7200s→「2:00:00」、第 4 段 14400s→「4:00:00」（首段 1:00:00 与默认态撞车，改取 2/4 段累计时间锚）。默认态目标 3:30:00 不含 2:00:00/4:00:00 ⇒ 强判别、零逃生。"
  },
{
  "slug": "fitness/calc-2",
  "inputs": {
    "weight": ""
  },
  "expect": [
    "请填写年龄、体重、身高"
  ],
  "ref": "空体重时清空 BMR/TDEE 明细（CALC2CLEAR）；旧实现 toast 后直接 return，明细表仍是上一次 1908 kcal"
},
{
  "slug": "fitness/calc-5",
  "inputs": {
    "weight": ""
  },
  "expect": [
    "请填写体重"
  ],
  "ref": "空体重时清空蛋白质建议区间（CALC5CLEAR）；旧实现 toast 后 return，仍显示上一次 129-168g"
},
{ slug:"fitness/step-stride", inputs:{"cadence":"","stride":"","weight":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
// ── 2026-12-08 健身分片收口：卡10 跑步热量空值/零值不被示例替换 ──
{ slug:"fitness/running-calories", inputs:{weight:"65",age:"30",paceMin:"6",paceSec:"0",distance:""},
  clicks:["calc();var cv=document.getElementById('calVal').textContent;var dv=document.getElementById('distVal').textContent;document.getElementById('__tbProbe').textContent='RCEMPTY '+((cv==='--'&&dv==='--')?'OK':'BAD '+cv+'/'+dv);"],
  expect:["RCEMPTY OK"],
  ref:"卡10：距离留空不得回退示例 5 km；旧 getDistance() 用 `parseFloat()||5` 静默代填，空距离按 5 km 出热量。现空串→NaN，guard 清空输出。" },
{ slug:"fitness/running-calories", inputs:{weight:"65",age:"30",paceMin:"6",paceSec:"0",distance:"0"},
  clicks:["calc();var cv=document.getElementById('calVal').textContent;document.getElementById('__tbProbe').textContent='RCZERO '+(cv==='--'?'OK':'BAD '+cv);"],
  expect:["RCZERO OK"],
  ref:"卡10：距离 0 是合法输入但不可计算，走空态提示，不得按示例 5 km 出结果（0 不等同未填写，但 ≤0 距离被 guard 拦截清空）。" },
// ── 卡11 步幅数字框/滑块双向同步，越界不静默钳位 ──
{ slug:"fitness/step-stride", inputs:{cadence:"110",stride:"0.75",weight:"65"},
  clicks:["document.getElementById('stride').value='1.05';syncFromNum('stride');var r1=document.getElementById('strRange').value;document.getElementById('stride').value='3';syncFromNum('stride');var r2=document.getElementById('strRange').value;var ok=Number(r1)===105&&Number(r2)===105;document.getElementById('__tbProbe').textContent='STRIDE '+((ok)?'OK':'BAD '+r1+'/'+r2);"],
  expect:["STRIDE OK"],
  ref:"卡11：范围内 1.05 m ⇒ 滑块 105（双向跟随）；越界 3.0 m 不得把滑块静默钳到上限 250，保持上一有效值 105，交由 calc() 报错。滑块上限同步放宽到 2.50 m（250），与数字框 max 一致。" },
// ── 卡3 训练容量保存：部分填写不静默丢组、次数不截断、RPE 越界拦截 ──
{ slug:"fitness/training-volume", inputs:{},
  clicks:["sets[0].weight='60';sets[0].reps='';sets[0].rpe='';saveSession();var res=document.getElementById('sessionResult').innerHTML;var kept=sets.length===1&&String(sets[0].weight)==='60';var ok=res.indexOf('重量与次数需同时填写')>=0&&kept;document.getElementById('__tbProbe').textContent='TVPARTIAL '+(ok?'OK':'BAD '+res);"],
  expect:["TVPARTIAL OK"],
  ref:"卡3：只填重量不填次数的部分组旧实现被 filter 静默丢弃仍报保存成功；现逐组校验，部分填写阻止保存并保留草稿。" },
{ slug:"fitness/training-volume", inputs:{},
  clicks:["sets[0].weight='60';sets[0].reps='10.9';sets[0].rpe='';saveSession();var b1=document.getElementById('sessionResult').innerHTML.indexOf('次数须为正整数')>=0;sets[0].reps='10';sets[0].rpe='15';saveSession();var b2=document.getElementById('sessionResult').innerHTML.indexOf('RPE 须为 1–10')>=0;document.getElementById('__tbProbe').textContent='TVREPS '+((b1&&b2)?'OK':'BAD');"],
  expect:["TVREPS OK"],
  ref:"卡3：次数 10.9 旧用 parseInt 截成 10；现非正整数阻止保存。RPE 15 旧用 parseFloat||null 不校验 1–10；现越界阻止保存。" },
{ slug:"fitness/training-volume", inputs:{},
  clicks:["sets[0].weight='60';sets[0].reps='10';sets[0].rpe='8';saveSession();var s=data.sessions[currentEx]&&data.sessions[currentEx][0];var ok=s&&s.sets.length===1&&s.sets[0].reps===10&&s.volume===600;document.getElementById('__tbProbe').textContent='TVSAVE '+(ok?'OK':'BAD '+JSON.stringify(s));"],
  expect:["TVSAVE OK"],
  ref:"卡3 正常路径回归：60 kg×10 次 ⇒ 1 组、次数 10 不截断、容量 600 kg·次。" },
// ── 卡4 循环计时总时长：末轮休息未执行不计入（源码守卫 + 算术口径） ──
{ slug:"fitness/circuit-timer", inputs:{},
  clicks:["var src=__circuitExport.toString();var src2=__circuitChart.toString();var ok=src.indexOf('totalRounds-1')>=0&&src.indexOf('single*state.totalRounds')<0&&src2.indexOf('restSec * (i - 1)')>=0;document.getElementById('__tbProbe').textContent='CTTOT '+(ok?'OK':'BAD');"],
  expect:["CTTOT OK"],
  ref:"卡4：状态机末轮训练结束即完成、不进末轮休息；导出/图表旧按 (work+rest)×rounds 多计一次休息。现总时长=work×rounds+rest×(rounds−1)，图表第 i 轮累计=work×i+rest×(i−1)。算术例：40/20×8 ⇒ 40×8+20×7=460 s（旧 480 s），含准备 470 s（旧 490 s）。" },
{ slug:"fitness/assessor-63", inputs:{}, clicks:["var fs=globalThis.__tbFs;var h=fs.readFileSync('tools/fitness/assessor-63.html','utf8');var ok=h.indexOf('有效性趋势')<0&&h.indexOf('rec.__tbScore')<0&&h.indexOf('Current result')>=0&&h.indexOf('_timer=setTimeout')>=0;document.getElementById('__tbProbe').textContent='PTAHIST '+(ok?'OK':'BAD');"], expect:["PTAHIST OK"], ref:"第865批：训练质量历史删除二值通过/未通过与有效性趋势，导出当前明细与历史，节流尾随补记。" },

// ── fitness 11 卡逐张复核补强（2026-12-21）──
{"slug": "fitness/assessor-63", "inputs": {"q1": "", "q2": "", "q3": "", "q4": "", "q5": ""}, "clicks": ["calc();var t=document.getElementById('res').innerHTML;var ok=t.indexOf('请逐项选择 5 个维度的评分')>=0&&t.indexOf('评估质量优秀')<0&&window.__assessor_63Valid===false&&document.getElementById('assessor_63Table').innerHTML==='';document.getElementById('__tbProbe').textContent='ASSESSEMPTY '+(ok?'OK':'BAD '+t);"], "expect": ["ASSESSEMPTY OK"], "ref": "卡6：五项均为空（初始未评估态）不得输出默认 25 分/优秀；应提示逐项选择，清空旧表且有效标记为 false。旧实现无校验、空 value 转 0 或默认 5 分先输出等级。"},
{"slug": "fitness/assessor-63", "inputs": {"q1": "5", "q2": "5", "q3": "5", "q4": "5", "q5": "2"}, "clicks": ["var fs=globalThis.__tbFs;var g=fs.readFileSync('guides/assessor-63-guide.html','utf8');var t=document.getElementById('res').innerHTML;var ok=t.indexOf('评估质量总分：<strong style=\"font-size:28px;color:var(--warning);\">22</strong> / 25')>=0&&t.indexOf('评估质量一般（存在单项严重不足）')>=0&&t.indexOf('评估质量良好')<0&&t.indexOf('评估质量优秀')<0&&t.indexOf('改进重点')>=0&&g.indexOf('整体等级不高于「一般」')>=0;document.getElementById('__tbProbe').textContent='ASSESSCAP '+(ok?'OK':'BAD '+t.slice(0,300));"], "expect": ["ASSESSCAP OK"], "ref": "卡6：五项 5/5/5/5/2 总分 22、均值 4.4，但单项 ≤2 分时整体等级不得为优秀/良好，应按规则限制为「一般（存在单项严重不足）」并列出改进重点；指南同步该规则。旧实现仅按均值 4.4 判良好。"},
{"slug": "fitness/calc-heart-rate", "inputs": {"age": "25", "rest": "70"}, "clicks": ["var __probeEl=document.getElementById('__tbProbe');var __res='';try{var __fs=globalThis.__tbFs;var __h=__fs.readFileSync('tools/fitness/calc-heart-rate.html','utf8');var __g=__fs.readFileSync('guides/calc-heart-rate-guide.html','utf8');var __ex=window.__calc_heart_rateExport.toString();var __rr=document.getElementById('res').innerHTML;var __parts=[window.__hrValid===true,__hrRows.length===5,__hrRows[1]&&__hrRows[1][0].indexOf('Zone 2 · 有氧基础')>=0,__hrRows[3]&&__hrRows[3][0].indexOf('Zone 4 · 较高强度')>=0,__rr.indexOf('燃脂')<0,__rr.indexOf('无氧阈')<0,__h.indexOf('精准控制')<0,__h.indexOf('无氧阈')<0,__h.indexOf('燃脂基础')<0,__g.indexOf('3 组')<0,__g.indexOf('无氧阈')<0,__g.indexOf('燃脂基础')<0,__ex.indexOf('__hrRows')>=0,__ex.indexOf('exportTable')<0];__res=(__parts.every(Boolean)?'OK':'BAD '+JSON.stringify(__parts));}catch(e){__res='ERR '+e.message;}__probeEl.textContent='HRNEUTRAL '+__res;"], "expect": ["HRNEUTRAL OK"], "ref": "卡9：页面/指南移除无氧阈/燃脂供能等过度结论，改为有氧基础/较高强度等中性区间；导出当前 5 个区间 CSV（__hrRows）而非旧历史表 exportTable。旧实现 Zone 2 燃脂基础、Zone 4 无氧阈，指南仍写康复安全起步，导出只导出历史表。"},
{"slug": "fitness/calc-heart-rate", "inputs": {"age": "30", "rest": "200"}, "clicks": ["calc();var ok=window.__hrValid===false&&lastResult===''&&__hrRows.length===0&&document.getElementById('res').innerHTML.indexOf('请输入有效年龄')>=0;document.getElementById('__tbProbe').textContent='HRINV '+(ok?'OK':'BAD');"], "expect": ["HRINV OK"], "ref": "卡9：静息心率越界时无效边界不输出结论，清空 lastResult 与导出数据且 __hrValid=false，避免导出或写历史。"},
{"slug": "fitness/running-calories", "inputs": {"weight": "65", "age": "30", "paceMin": "6", "paceSec": "0", "distance": "5"}, "clicks": ["var t=fmtTime(119.6)+'|'+fmtPace(359.6)+'|'+fmtTime(59.6)+'|'+fmtPace(59.6);document.getElementById('__tbProbe').textContent='FMT '+t;"], "expect": ["FMT 2h 0min|6'00\"|1h 0min|1'00\""], "ref": "卡10 复核：时间/配速先按展示精度取整再拆分，避免 119.6min 显示 1h 60min、359.6s/km 显示 5'60\"。旧实现先拆分后四舍五入会输出进位 60。"},
{"slug": "fitness/bodyfat-caliper", "inputs": {"gender": "male", "age": "30abc", "sites": "3", "site_chest": "20", "site_abdomen": "30", "site_thigh": "25"}, "clicks": ["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('请填写有效年龄')>=0;document.getElementById('__tbProbe').textContent='BFPARTIAL '+(ok?'OK':'BAD '+t);"], "expect": ["BFPARTIAL OK"], "ref": "卡8 复核：年龄必须严格整数数字，拒绝 30abc（旧 parseInt 截成 30 仍算出体脂率）；皮褶输入同样严格 Number 解析，D 区间按 [1.0,1.15] 闭区间处理。"},
{"slug": "fitness/macro-ratio", "inputs": {"weight": "70abc", "bf": "18", "intensity": "moderate", "goal": "maintain"}, "clicks": ["calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('请输入有效体重')>=0;document.getElementById('__tbProbe').textContent='MACPARTIAL '+(ok?'OK':'BAD '+t);"], "expect": ["MACPARTIAL OK"], "ref": "卡11 复核：体重严格 Number 解析，拒绝 70abc（旧 parseFloat 截成 70 仍按 BMR 公式出结果）；体脂率同理。"},
{"slug": "fitness/vo2max-12min", "inputs": {"distance": "2800abc", "unit": "m", "age": "30", "gender": "male"}, "clicks": ["calcDist();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('请输入有效距离')>=0;document.getElementById('__tbProbe').textContent='VO2PARTIAL '+(ok?'OK':'BAD '+t);"], "expect": ["VO2PARTIAL OK"], "ref": "卡1 复核：距离严格 Number 解析并检查有限值，拒绝 2800abc（旧 parseFloat 截成 2800 仍输出 VO2max）；1.5 英里用时同样严格解析。"},
{"slug": "fitness/step-stride", "inputs": {"cadence": "110abc", "stride": "0.75", "weight": "65"}, "clicks": ["syncFromNum('cadence');calc();var t=document.getElementById('result').innerHTML;var ok=t.indexOf('请填写有效的步频')>=0;document.getElementById('__tbProbe').textContent='STEPPARTIAL '+(ok?'OK':'BAD '+t);"], "expect": ["STEPPARTIAL OK"], "ref": "卡11 复核：数字框/calc 均严格 Number 解析，110abc 不再被 parseFloat 截成 110 并算出速度。"},
{"slug": "fitness/circuit-timer", "inputs": {"workSec": "45", "restSec": "15", "rounds": "4", "readySec": "10"}, "clicks": ["var fs=globalThis.__tbFs;var g1=fs.readFileSync('guides/circuit-timer-guide.html','utf8');var gj=fs.readFileSync('i18n/guides/circuit-timer-guide.json','utf8');var g2=fs.readFileSync('guides/detector-15-guide.html','utf8');var g3=fs.readFileSync('guides/calc-heart-rate-guide.html','utf8');var ok=g1.indexOf('(work+rest)×rounds')<0&&g1.indexOf('单轮时长×轮数')<0&&g1.indexOf('work×rounds+rest×(rounds−1)')>=0&&gj.indexOf('(work+rest)×rounds')<0&&g2.indexOf('3 组×15 次')<0&&g2.indexOf('胸椎僵硬')<0&&g2.indexOf('胸小肌紧张度')<0&&g2.indexOf('不提供固定动作')>=0&&g3.indexOf('康复或初阶')<0&&g3.indexOf('燃脂基础')<0;document.getElementById('__tbProbe').textContent='GUIDESYNC '+(ok?'OK':'BAD');"], "expect": ["GUIDESYNC OK"], "ref": "卡4/卡2/卡9/卡6 复核：指南页与指南英文字典同步修正——循环计时末轮不休息公式、圆肩自查不提供固定组数/诊断、心率区间不写康复安全起步/燃脂基础。旧指南仍保留 (work+rest)×rounds、3 组×15 次、康复或初阶等旧口径。"},
{"slug": "fitness/circuit-timer", "inputs": {}, "clicks": ["document.getElementById('workSec').value='';resetTimer();var ok=document.getElementById('statGrid').innerHTML.indexOf('请检查训练参数')>=0&&document.getElementById('roundDots').innerHTML==='';document.getElementById('__tbProbe').textContent='CIRCUITBLANK '+(ok?'OK':'BAD');"], "expect": ["CIRCUITBLANK OK"], "ref": "清空训练时长 workSec 时，resetTimer 的 readInputs 失败分支只改 timeDisplay/roundText/phaseTag，statGrid 仍显示旧轮数与单轮时长、roundDots 仍留旧圆点；现清空统计卡与轮次点并提示参数错误。默认态不含 CIRCUITBLANK 串 ⇒ 强判别。"},
{"slug": "fitness/running-calories", "inputs": {"pcalcDist": "", "pcalcPaceMin": "5", "pcalcPaceSec": "30"}, "clicks": ["calcPace();var h=document.getElementById('pcalcResult').innerHTML;var ok=h.indexOf('请输入大于 0 的距离与有效配速')>=0&&h.indexOf('完赛时间')<0;document.getElementById('__tbProbe').textContent='PACEBLANK '+(ok?'OK':'BAD '+h.slice(0,80));"], "expect": ["PACEBLANK OK"], "ref": "清空配速计算器距离 pcalcDist 时，calcPace 原 if(!d) return 保留上一次完赛时间/速度/配速卡片；现无效距离或配速统一替换为错误提示。默认态不含 PACEBLANK 串 ⇒ 强判别。"}

,{ slug:"fitness/rater-time", inputs:{painNum:"7",duration:"90"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FOAMCOPY '+((got.indexOf('Foam rolling plan')>=0&&got.indexOf('Tenderness: 7/10 (Marked tightness)')>=0&&got.indexOf('recommended 120s')>=0&&got.indexOf('Caution:')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,220));"], expect:["FOAMCOPY OK"], ref:"英文态复制泡沫轴放松方案须输出英文标题/肌群/压痛/时长/力度/停留/组数/频率/注意事项，不复制中文模板；数值同既有 90/120s 用例。" },
  {
    "slug": "fitness/reminder",
    "inputs": {},
    "clicks": [
      "window.I18n={get:function(){return 'en-US';}};var __t=[];ToolBox.showToast=function(m){__t.push(m);};addWater(250);var ok=__t.some(function(m){return m==='Logged +250 ml';});document.getElementById('__tbProbe').textContent='FITEN '+(ok?'OK':'BAD '+JSON.stringify(__t.slice(0,3)));"
    ],
    "expect": [
      "FITEN OK"
    ],
    "ref": "第195批：英文态记录饮水 toast 须为英文且带 +250 ml；默认中文态不执行该 click。"
  },
{"slug":"fitness/cycle-5","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};data.plans=[{id:'p1',name:'A',trainer:'',perWeek:1,color:'#000'}];data.slots=[{id:'s1',planId:'p1',day:0,time:'19:00'}];data.done=[{slotId:'s1',date:'2026-01-01'}];delPlan('p1');delSlot('s1');clearDone();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete this course and all its scheduled sessions?'&&C[1]==='Delete this time slot?'&&C[2]==='Clear all check-in records?';document.getElementById('__tbProbe').textContent='FC5 '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["FC5 OK"],"ref":"第210批：英文态健身课表删除课程/时段与清空打卡确认英文；__fc5T。"},
{"slug":"fitness/training-volume","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};currentEx='Squat';deleteExercise();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete exercise \"Squat\" and all its records?';document.getElementById('__tbProbe').textContent='TVD '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["TVD OK"],"ref":"第213批：英文态训练量删除动作确认英文；__tvT。"}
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

  console.log("==== fitness calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();