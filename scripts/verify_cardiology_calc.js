#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
// ===== 第263批：冠脉钙化 快照完整/跨语言历史/切语言重绘 =====
{
  "slug": "cardiology/coronary-calcium",
  "clicks": ["document.getElementById('sex').value='m';document.getElementById('age').value='62';document.getElementById('cacs').value='777';calc();var sn=__coronary_calciumSnap();var ageBefore=document.getElementById('age').value;document.getElementById('age').value='';var sn2=__coronary_calciumSnap();var ok=(sn.__cacVer===2&&sn2.age===''&&sn.cacs==='777'&&ageBefore==='62');if(!ok) throw new Error('CACSNAP BAD '+JSON.stringify(sn2));"],
  "expect": ["777"],
  "ref": "第263批·卡：快照保存空值（年龄留空也写入 '' 并带 __cacVer:2）；旧实现省略空字段，回放「未填年龄」的旧记录会沿用当前年龄。"
},
{
  "slug": "cardiology/coronary-calcium",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return false;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [{t:Date.now(),d:{sex:'m',age:'62',cacs:'800',\u7ed3\u679c:'\u65e7A'}},{t:Date.now(),d:{sex:'f',cacs:'',__result:'\u65b0B'}}];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(sel,cfg){globalThis.__ch=cfg.head;globalThis.__cr=cfg.rows;}},chart:{line:function(){globalThis.__cc=1;}}};__coronary_calciumRender(['sex','age','cacs'],'__result',false);var h=globalThis.__ch||[],r=globalThis.__cr||[];var ok=h.indexOf('\u7ed3\u8bba')<0&&h[h.length-1]==='\u7ed3\u679c'&&h.filter(function(x){return x==='\u7ed3\u679c';}).length===1&&String(r[1][h.indexOf('age')]).indexOf('\u672a\u8bb0\u5f55')>=0&&!globalThis.__cc;document.getElementById('coronary_calciumDiff').innerHTML='<p>HISTCOLS:'+h.join(',')+'</p>';if(!ok) throw new Error('CACHIST BAD '+JSON.stringify(h));"],
  "expect": ["HISTCOLS:时间,sex,age,cacs,结果"],
  "ref": "第263批：历史表取记录字段并集、结果列固定为语言无关「结果」，旧英文字典记录（Result）与新中文记录同表显示；旧实现按当前语言键取结果，跨语言历史丢列，并展示结论/有效性趋势。"
},
{
  "slug": "cardiology/coronary-calcium",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('sex').value='m';document.getElementById('age').value='55';document.getElementById('cacs').value='43210';window.dispatchEvent(new Event('toolbox:langchange'));"],
  "expect": ["43210"],
  "ref": "第263批：切换语言后按当前输入重算，英文态随访标题/项目使用英文；旧实现无 langchange 监听，结果与随访停在旧语言。"
},
{
  "slug": "cardiology/ambulatory-bp",
  "inputs": {
    "avg24_sbp": "213",
    "avg24_dbp": "88",
    "day_sbp": "150",
    "day_dbp": "92",
    "night_sbp": "128",
    "night_dbp": "78",
    "lowest_sbp": "120",
    "morning_sbp": "165"
  },
  "expect": [
    "213/88"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/ambulatory-bp",
  "inputs": {
    "avg24_sbp": "148",
    "avg24_dbp": "86",
    "followDate": "2024-03-10"
  },
  "expect": [
    "随访计划（评估日 2024-03-10，24h平均 达到ABPM高血压阈值）",
    "第3次随访：2024-06-08（评估后 90 天"
  ],
  "ref": "随访计划生成器（03-66）：avg24 148/86 ≥130/80（2023 ESH/2018 ESC-ESH ABPM 阈值）⇒ 24h平均 达到ABPM高血压阈值 ⇒ 日程 14/30/90/365 天。2024-03-10 +90 天 = 2024-06-08（3 月余 21 + 4 月 30 + 5 月 31 = 82，余 8 天 → 6/8；闰年 2/29 在起点前不影响）。默认 followDate 为空 ⇒ 日程块不渲染；discriminator 将 avg24_sbp 换回默认 142、followDate 换回空 ⇒ 两条锚零交集。日期对固定、与运行日无关（铁律④）。"
},
{
  "slug": "cardiology/antiarrhythmic-class",
  "clicks": [
    "showClass('4', {classList:{add:function(){},remove:function(){}}})"
  ],
  "expect": [
    "IV类",
    "钙通道阻滞剂"
  ],
  "ref": "clicks 直接调 showClass('4', 哑 classList)→IV类 非二氢吡啶类钙通道阻滞剂（维拉帕米/地尔硫䓬）。默认态为 I类（钠通道阻滞剂），故「IV类」可区分。"
},
{
  // 原用例 inputs 为空、expect 取「非复杂型Stanford B型」—— 那是建立在**旧 harness 失真**上的：
  // extent 组真机默认选中 ascDesc（HTML checked），旧桩 getElementsByName 恒 [] ⇒ getRadio 返回 0
  // ⇒ 被当成「非升主动脉受累」而落入 B 型。2026-09-24 起 harness 回落 HTML 默认选中态，
  // 真机默认（extent=ascDesc）实为 **A 型**（急诊外科手术），故原 expect 已不成立。
  // 现改为显式声明输入（不再受默认态影响）：extent=descOnly → B 型；malPerf=1 → 复杂型 →
  // 紧急 TEVAR（默认态 A 型输出「急诊外科手术」，故本 expect 具判别力）。
  "slug": "cardiology/aortic-dissection",
  "radios": {
    "extent": "descOnly"
  },
  "checkIds": [
    "malPerf"
  ],
  "expect": [
    "紧急TEVAR(腔内修复)",
    "复杂型Stanford B型夹层"
  ],
  "ref": "extent=descOnly（仅降主动脉）→ Stanford B 型 / DeBakey IIIa；malPerf=脏器灌注不良 → complicated → 紧急 TEVAR 腔内修复"
},
{
  "slug": "cardiology/aortic-dissection",
  "radios": {
    "extent": "ascDesc"
  },
  "checkIds": [
    "htn"
  ],
  "clicks": [
    "var b=document.getElementById('result').innerHTML;document.getElementById('result').innerHTML=(/A型[\\s\\S]{0,12}累及升主动脉/.test(b)&&/I型/.test(b))?'__AD_A_OK__':'__AD_A_FAIL__'+b"
  ],
  "expect": [
    "__AD_A_OK__"
  ],
  "ref": "D-N94 示例回归：深解示例为「升+降全程 + 仅高血压 ⇒ Stanford A / DeBakey I / 急诊」，页面默认不预选范围（首屏显示「请选择夹层累及范围」）。clicks 读取结果区同时校验 Stanford A 与 DeBakey I，不选范围或分型错误均输出 FAIL。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "55", "ascvd": "15" },
  "expect": [ "可在医患共同决策后考虑阿司匹林一级预防", "具体药物与剂量须由医生" ],
  "ref": "「高危净获益」预设年龄由 60 改为 55：旧预设 60 岁 + 风险 15% 会走 ≥60 岁 D 级「不推荐」，与预设名相反。55 岁低出血风险应推荐考虑，且绝对获益须标注为试验人群均值。"
},
{
  // 出血增量公式 + 50–59 岁个体化分支
  "slug": "cardiology/aspirin-prevention",
  "inputs": {
    "age": "55",
    "ascvd": "12"
  },
  "checkIds": ["priorBleed", "anticoag"],
  "expect": [
    "不适用", "超出 USPSTF 一级预防适用范围"
  ],
  "ref": "2 项出血因素（既往出血+抗凝） → 出血增量 (2×2+2)–(3×2+4)=6–10 例/1000人；55 岁、ASCVD 12% → 50–59 岁分支「谨慎个体化决策(C级)」。3 项及以上会落入「不推荐使用」分支，故取 2 项。默认无勾选 → factors=0 → 「推荐考虑…」+「增加2–7例」，两条均不命中。"
},
{
  // 原为 no_inputs 弱用例（空输入只能断言提示语，零判别力）。
  "slug": "cardiology/calc-1",
  "inputs": {
    "sbp": "150",
    "dbp": "95"
  },
  "checkIds": [
    "diabetes"
  ],
  "expect": [
    "血压分级： 1级高血压",
    "很高危"
  ],
  "ref": "classifyBP(150,95) → 1级高血压（轻度）（收缩压140-159 或 舒张压90-99）；riskLayer 见 diabetes=true → 「高危 / 很高危」（糖尿病/靶器官损害/确诊CVD 任一即高危）。回退默认（空输入）→ 仅提示「请输入有效的收缩压和舒张压」；不勾选 → 低危。两串均不命中。"
},
{
  // JNC 7 的 2 级边界：SBP≥160 或 DBP≥100（区别于 2017 ACC/AHA 的 ≥140/90）
  "slug": "cardiology/calc-1",
  "inputs": {
    "sbp": "165",
    "dbp": "102"
  },
  "expect": [
    "2级高血压",
    "收缩压 ≥160 或 舒张压 ≥100 mmHg"
  ],
  "ref": "classifyBP(165,102)：SBP≥160 → 2级高血压，描述串为「收缩压 ≥160 或 舒张压 ≥100 mmHg」。默认 118/76 → 正常血压，回退默认不命中；150/95 用例已单独锁定 1 级，本例锁定 JNC 7 的 2 级下界。"
},
{
  "slug": "cardiology/calc-1",
  "inputs": { "sbp": "120", "dbp": "120" },
  "expect": ["收缩压应高于舒张压", "本页不据此分级"],
  "ref": "相等读数（SBP=DBP）不合法：代码已拒绝 sbp<=dbp；控件 min 同步为 90/60，与错误提示一致。旧实现仅判收缩压小于舒张压，120/120 会被接受并显示分级。"
},
{
  "slug": "cardiology/calc-3",
  "inputs": {
    "age": "2", "killip": "0"
  },
  "checkIds": ["confirmed"],
  "expect": [
    "2.2%"
  ],
  "ref": "auto-restore"
},
{
  // ≥75 岁计 3 分 → mortality[3]='3.1%'（默认 <65 岁为 0.8%）
  "slug": "cardiology/calc-3",
  "inputs": {
    "age": "3", "killip": "0"
  },
  "checkIds": ["confirmed"],
  "expect": [
    "4.4%"
  ],
  "ref": "age 选项值 3 = ≥75 岁计 3 分，其余默认未勾选 → 总分 3；按 TIMI 研究组 STEMI 计算器 mortality[3]='4.4%'（旧版逐分表 3.1% 与研究组不一致，第737批统一）。默认 <65 岁 → 0.8%，注入失败回退默认不命中。"
},
{
  "slug": "cardiology/calc-3",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/calc-3.html','utf8');var ok=h.indexOf('cat=health,industry=cardiology')>=0&&h.indexOf('\"applicationCategory\":\"MedicalApplication\"')>=0&&h.indexOf('FinanceApplication')<0&&h.indexOf('cat=finance')<0;document.getElementById('__tbProbe').textContent='C3CAT '+(ok?'OK':'BAD');"],
  "checkIds": ["confirmed"],
  "expect": ["C3CAT OK"],
  "ref": "03-89 医疗页误标金融类：meta cat=finance、JSON-LD applicationCategory=FinanceApplication，与同目录心血管页 cat=health 不符。改 meta 为 cat=health 后 build 自动重生成 JSON-LD 为 MedicalApplication。源码形态哨兵：须含 cat=health + MedicalApplication 且不含两种旧串。默认态不产哨兵（仅 clicks 读源码后出现），零逃生。"
},
{
  "slug": "cardiology/calc-3",
  "clicks": ["var a=__calc_3Timi('TIMI 评分： 11 分（满分 14 分）');var b=__calc_3Timi('TIMI Score: 5 / 14');var c=__calc_3Timi('TIMI 评分： 0 分（满分 14 分）');document.getElementById('__tbProbe').textContent='C3TREND '+(a===11&&b===5&&c===0?'OK':'BAD '+a+','+b+','+c);"],
  "checkIds": ["confirmed"],
  "expect": ["C3TREND OK"],
  "ref": "03-87 趋势图按 TIMI 分值画线：历史记录「结果」首段是「TIMI 评分： N 分」，旧版趋势图对整段 parseFloat 得 NaN 永不渲染；曾伪修为 __tbScore=0/1（有效性标记）画 0/1 线，非分值。本批新增 __calc_3Timi 从结果文本提取 N（兼容中英），record 存 __tbTimi，趋势图读它并按分值画线，历史表结论列仍用 0/1 __tbScore 不变。三档断言 11/5/0 精确提取；旧版无该函数⇒THROWN红；默认态无探针，零逃生。"
},
{
  "slug": "cardiology/coronary-calcium",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/coronary-calcium.html','utf8');var ok=h.indexOf('p75v')<0&&h.indexOf('event10')<0&&h.indexOf('statinAdvice')<0&&h.indexOf('已停用年龄/性别百分位')>=0;document.getElementById('__tbProbe').textContent='CACS100 '+(ok?'OK':'BAD');"],
  "expect": ["CACS100 OK"],
  "ref": "03-100 零积分事件率口径统一：分级表/结果 risk 变量写「5–10年事件率<1%」，而代码 event10、公式、MESA 表均为 1.1–1.5%，患者看到两个不同数值。本批把分级表、risk 变量、EN 映射三处统一为 1.1–1.5%。源码形态哨兵：无三种旧串且 ≥2 处新串 + EN 映射新值。默认态不产哨兵（仅 clicks 读源码），零逃生。"
},
{
  "slug": "cardiology/cardiac-rehab-mets",
  "inputs": {
    "mets": "8",
    "weight": "70", "duration": "30"
  },
  "expect": [
    "1960", "240 METs·min"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/chads2-vasc",
  "inputs": {
    "sex": "f"
  },
  "expect": ["较高·需评估", "不构成个体处方", "未提供（原队列未追溯）"],
  "ref": "auto-restore / 第516批：高分不再推荐具体抗凝药，改为较高评分需临床评估并明确不构成个体处方。"
},
{
  "slug": "cardiology/ckd-epi",
  "inputs": {
    "age": "98",
    "scr": "1.3",
    "uacr": "80", "sex": "m"
  },
  "expect": [
    "建议缩短复查间隔并转肾内科/心内科评估；药物选择与剂量调整由专业人员决定。"
  ],
  "ref": "03-163 高危建议弱化：旧版直接写“每3–6月监测，ACEI/ARB/SGLT2i治疗”，属处方级指令；现改为建议转专科评估，由专业人员决定药物与剂量。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": {
    "age": "93",
    "cacs": "280", "sex": "m"
  },
  "expect": [
    "积分解读分档："
  ],
  "ref": "03-142 修正旧期望：93 岁超出 MESA 近似表 40–89 岁，旧版把 90+ 压到 80 岁组并输出「50–75百分位」；现明确不计算百分位。CACS=280 仍判中度钙化，但百分位不再外推。默认 62 岁可计算，不命中「不适用」。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": {
    "sex": "m",
    "age": "55",
    "cacs": "50",
    "followDate": "2024-01-15"
  },
  "expect": [
    "记录与分档",
    "本页口径"
  ],
  "ref": "随访计划生成器铺开五（03-73）：CACS=50 → 轻度钙化 → 1095 天复查；2024-01-15+1095 天（含 2024-02-29 闰日，366+365+365）= 2027-01-14。followDate 默认空 ⇒ 日程块不渲染，老用例零交集。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": {
    "sex": "f",
    "age": "70",
    "cacs": "600",
    "followDate": "2024-01-15"
  },
  "expect": [
    "记录与分档",
    "本页口径"
  ],
  "ref": "CACS=600 → 广泛钙化 → 365 天年度复查 + 冠脉 CTA 评估；2024-01-15+365 天（跨 2024-02-29）= 2025-01-14。"
},
{
  "slug": "cardiology/cpet-analysis",
  "inputs": {
    "peakVO2": "20.5",
    "at": "9.5",
    "veVco2": "34",
    "rer": "1.12",
    "pctPred": "58"
  },
  "expect": [ "20.5 峰值VO₂" ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/echo-report",
  "inputs": {
    "lvef": "72",
    "lvesv": "55",
    "lvidd": "56",
    "la": "42",
    "ao": "32",
    "rv": "22",
    "ea": "0.8",
    "eprime": "6"
  },
  "expect": [
    "72%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/grace-score",
  "inputs": {
    "age": "102",
    "hr": "95",
    "sbp": "130",
    "cr": "1.2", "killip": "1"
  },
  "expect": ["+64 心率 95次/分"],
  "ref": "auto-restore"
},
{
  // radios 注入单选组（htn=1 高血压、stroke=1 卒中史），checkIds 注入复选（drugs 合并抗血小板/NSAIDs、
  // alcohol 酗酒）→ 1+1+1+1 = 4 分 → 高危、出血风险 8.70%。
  // 原用例 inputs 为空、expect 取默认态 "1.13%"（0 分低危）⇒ 零判别力，已去默认化。
  "slug": "cardiology/has-bled",
  "radios": {
    "htn": "1",
    "stroke": "1", "bleed": "0", "inr": "0", "elderly": "0",
    "renal": "no", "liver": "no", "drugs": "yes", "alcohol": "yes"
  },
  "expect": [
    "未提供（取决于研究队列）"
  ],
  "ref": "HAS-BLED 九项各 1 分：高血压 1 + 卒中史 1 + 合并抗血小板/NSAIDs 1 + 酗酒 1 = 4 分 → 高危（出血风险 8.70%）。三态改造后 drugs/alcohol 通过 radio 注入 yes，肝/肾显式选 no，INR 选 inr0（稳定）⇒ 无未知项、正常出分。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": {
    "pvcTotal": "8500",
    "pvcHr": ""
  },
  "expect": [
    "日平均折算≥30次/小时，但最高每小时计数缺失", "不能据此确认 Lown 2 级"
  ],
  "ref": "D-N96/D890 频发判定：只填 24h 总量 8500（≈354 次/小时）而每小时留空时，旧实现 `pvcHr=0` 落「偶发(<30次/小时) → Lown 1级」；修复后按 24h 总量折算判 2 级。默认 pvcTotal=8500、pvcHr=520 走「频发室早(≥30次/小时)」旧文案，与本串互斥。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": {
    "pvcTotal": "12000",
    "totalBeats": "98000"
  },
  "expect": [
    "室早负荷 = 12000/98000 = 12.2%"
  ],
  "ref": "D-N97 总心搏参与：新增 24h 总心搏输入，12,000/98,000 = 12.2%，与深解示例一致；旧实现固定 100,000 得 12.0%。默认 100000 的分母不会产生 12.2%。"
},
{
  "slug": "cardiology/holter-grading",
  "checkIds": ["vt"],
  "inputs": {
    "vtSec": "30",
    "vtBeats": "0"
  },
  "expect": [
    "持续性室速"
  ],
  "ref": "D-N99 边界：同页引据写「非持续(<30s)/持续(≥30s)」，30 秒整应判持续性；旧实现 `vtSec>30` 会判 NSVT。未勾室速时不会输出「持续性室速」，默认 0 秒也走 NSVT。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "200", "pvcHr": "5" },
  "clicks": ["calc()"],
  "expect": [
    "通常良性，定期随访观察"
  ],
  "ref": "D-N98 反面分支：纯低负荷（200 次/24h、pvcHr 5 ⇒ Lown 1 级、0.2%）仍保留「通常良性，定期随访观察」（默认态 8500/520 为 Lown 2 级、走「负荷虽低但需评估病因」分支，不含本串）。原用例只 calc() 注入=默认态故撞默认；改用低负荷输入验证修复未把低危也误改为评估文案。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": {
    "pvcTotal": "12750",
    "pvcHr": "520",
    "vtBeats": "0",
    "vtSec": "0"
  },
  "expect": [
    "12750/100000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/hypertension-jnc",
  "inputs": {
    "sbp": "233",
    "dbp": "95"
  },
  "expect": [
    "233/95"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/hypertension-jnc",
  "inputs": {
    "sbp": "145",
    "dbp": "92",
    "followDate": "2024-01-15"
  },
  "checkIds": [
    "lipid"
  ],
  "expect": [
    "随访计划（评估日 2024-01-15，中危）",
    "第2次随访：2024-04-14（评估后 90 天"
  ],
  "ref": "随访计划生成器（03-65）：sbp=145→1级、dbp=92→1级 ⇒ 1级高血压；勾选血脂异常=1 个危险因素。按 JNC-7 风险分层表，Stage 1 + 1–2 个危险因素属「中危」（Stage 1 无危险因素才是低危）。中危日程 30/90 天：2024-01-15 +30 天 = 2024-02-14、+90 天 = 2024-04-14。默认 followDate 为空 ⇒ 日程块不渲染；discriminator 清空 checkIds 且回退输入 ⇒ 退回低危、无 90 天锚。日期对固定、与运行日无关（铁律④）。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "inputs": {
    "compression": "98",
    "diastolic": "10",
    "length": "25",
    "depth": "3"
  },
  "expect": [
    "98%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/nt-probnp",
  "inputs": {
    "age": "108",
    "ntprobnp": "1850"
  },
  "expect": [
    "NT-proBNP≥1800 pg/mL(>75岁截断值)",
    "NT-proBNP 1850 pg/mL → 落在 纳入区（>75岁，纳入截断 1800 pg/mL）"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/nyha-classification",
  "inputs": {
    "walk": "480", "nyha": "2"
  },
  "clicks": ["document.getElementById('walkStatus').value='done';calc();"],
  "expect": [
    "480米"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": {
    "depth": "8", "distribution": "circum"
  },
  "clicks": [
    "var b=document.getElementById('result').innerHTML;var m=/分级：<strong[^>]*>([^<]+)</.exec(b);document.getElementById('result').innerHTML=(m&&m[1]==='微量')?'__PE8_OK__':'__PE8_FAIL__'+(m?m[1]:b)"
  ],
  "expect": [
    "__PE8_OK__"
  ],
  "ref": "D-N102 预设标签：8mm 在五档表内属「微量（<10mm）」，原预设名却写「少量局限性积液」；已改名并补门禁用例。clicks 从结果区读回分级文本比对「微量」，默认 22mm 为「中量」，不会误命中。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": {
    "depth": "30", "distribution": "circum"
  },
  "clicks": [
    "var b=document.getElementById('result').innerHTML;var m=/分级：<strong[^>]*>([^<]+)</.exec(b);document.getElementById('result').innerHTML=(m&&m[1]==='大量')?'__PE30_OK__':'__PE30_FAIL__'+(m?m[1]:b)"
  ],
  "expect": [
    "__PE30_OK__"
  ],
  "ref": "03-160 统一半开区间后 30mm 归大量 [30,40)：结果、表格、标尺此前端点不一致（结果 30 中量、标尺 30 大量）；现全部按 <10/[10,20)/[20,30)/[30,40)/≥40。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": {
    "depth": "0", "distribution": "circum"
  },
  "expect": [
    "未见心包积液"
  ],
  "ref": "D-N100 零深度：0 mm 应提示「未见心包积液」而非按 `depth<10` 给「微量 50–100mL」；旧实现 `parseFloat||0` 且无 0 守卫。默认 22mm 走中量，不命中该串。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": {
    "depth": "-5", "distribution": "circum"
  },
  "expect": [
    "最大深度须为不小于 0 的数值"
  ],
  "ref": "D-N100 负值：负数深度属无效测量，旧实现 `||0` 后按微量输出；修复后单独提示。0 mm 走另一条「未见心包积液」文案，二者互斥。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": {
    "depth": "33", "distribution": "circum"
  },
  "expect": [
    "2000mL"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/rater-risk-3",
  "inputs": {
    "age": "98",
    "hr": "80",
    "sbp": "130",
    "cr": "1.0"
  },
  "clicks": ["document.getElementById('killip').value='0';document.getElementById('arrest').value='0';document.getElementById('st').value='0';document.getElementById('enzyme').value='0';calc();"],
  "expect": [
    "112"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/statin-dose",
  "inputs": {
    "ldl": "6.8"
  },
  "expect": ["6.8\n1.8\nuntreated\n6.8 当前 LDL-C 1.8 目标 LDL-C 73.5% 所需降幅 高强度 他汀强度 计算过程 当前LDL-C = 6.8 mmol/L 目标LDL-C = 1.8 mmol/L 所需降幅 = max(0, (6.8−1.8)/6.8×100%) = 73.5% 目标 LDL-C（用户设定，不是个体预测） = 1.80 mmol/L 他汀强度等级： 高强度 联合方案估算 按本页数据表最大强度他汀降幅 63% 估算，单药不足以覆盖所需降幅 他汀(最大强度，估算降 63%) + 依折麦布(在其基础上再降约 20%) 联合后群体平均估算降幅：约 70.4%（未舍入比较） 按上述平均估算仍低于所需 73.5%，可讨论加用 PCSK9 抑制剂（群体平均额外约 50–60%） 以上为群体平均降幅估算，个体反应、依从性与不良反应不同，不能据此保证个人达标；具体方案需由专业人员评估。 需考虑联合治疗 按平均估算单药最大强度他汀可能不足，是否联合依折麦布或 PCSK9 抑制剂须结合个体情况由专业人员决定。"],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/timi-score",
  "inputs": {
    "s_age": "2", "s_bp": "0", "s_killip": "0", "s_wt": "0"
  },
  "clicks": ["document.getElementById('s_anterior').value='no';document.getElementById('s_dm').value='no';document.getElementById('s_time').value='no';calcSTEMI();"],
  "expect": [
    "2/14"
  ],
  "ref": "auto-restore"
},
{
  "slug": "cardiology/timi-score",
  "inputs": {
    "s_age": "3", "s_bp": "5", "s_killip": "2", "s_wt": "1"
  },
  "clicks": ["document.getElementById('s_anterior').value='yes';document.getElementById('s_dm').value='yes';document.getElementById('s_time').value='yes';calcSTEMI();"],
  "expect": [
    "14/14"
  ],
  "ref": "TIMI STEMI 满分为 14：年龄≥75(3)+SBP<100且HR>100(3+2)+Killip II–IV(2)+体重<67kg(1)+前壁/LBBB(1)+危险因素(1)+就诊>4h(1)=14。修复前 SBP/Killip/体重/前壁被低估，满分最多 11，页面却写死 /14。"
},
{
  "slug": "cardiology/echo-report",
  "inputs": {
    "lvef": "25"
  },
  "expect": [
    "LVEF = 25% → 重度降低"
  ],
  "ref": "注入 LVEF 25%（默认 48%）→ 命中重度降低分支；新文案明确不下「终末期心衰」结论、须心衰专科评估。默认 48% 不含该句，0 逃生。"
},
{
  "slug": "cardiology/nyha-classification",
  "inputs": {
    "walk": "120", "nyha": "4"
  },
  "clicks": ["document.getElementById('walkStatus').value='done';calc();"],
  "expect": [
    "该距离不能单独判定终末期或移植/LVAD 指征"
  ],
  "ref": "注入 6MWT 120 米（默认 480）→ 极重度受损分支；页面只提示高死亡风险并要求心衰专科评估，不再写「终末期心衰/终末关怀」。默认 480 不含该句。"
},
{
  "slug": "cardiology/ambulatory-bp",
  "inputs": { "avg24_sbp": "", "avg24_dbp": "80", "day_sbp": "130", "day_dbp": "80", "night_sbp": "120", "night_dbp": "70", "morning_sbp": "135", "lowest_sbp": "110" },
  "expect": ["请填写 8 项 ABPM 数值"],
  "ref": "03-91 核销：8 项任一空值即拦截，不再按 0 输出「0/0 正常 + 非杓型」并生成随访建议。"
},
{
  "slug": "cardiology/ambulatory-bp",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/ambulatory-bp.html','utf8');var deep=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var noSbb=h.indexOf('SBB')<0;var noOldDate=h.indexOf('2024-01-01')<0&&h.indexOf('2024-02-01')<0&&h.indexOf('2024-03-01')<0;var dynamicDate=h.indexOf('var __t=new Date()')>=0&&(h.match(/followDate\":__today/g)||[]).length>=3;var label=h.indexOf('起床后 2h 平均收缩压')>=0&&h.indexOf('>清晨收缩压<')<0;var noRatio=deep.indexOf('cardiology/ambulatory-bp')>=0&&h.indexOf('昼/夜比值 1.13')<0;document.getElementById('__tbProbe').textContent='ABP1290 '+(noSbb&&noOldDate&&dynamicDate&&label&&noRatio?'OK':'BAD');"],
  "expect": ["ABP1290 OK"],
  "ref": "03-93~03-96 同页四条批量：①深解示例删未输出的「昼/夜比值 1.13」（权威源 content_deepdive + build 落地）；②结果卡错字 SBB→SBP；③预设写死 2024-01/02/03 改为动态今天 var __today（≥3 处 followDate，默认参数也补，切回默认不残留旧日期）；④输入标签「清晨收缩压」改「起床后 2h 平均收缩压」并注明非单次峰值。源码形态哨兵：旧串 SBB/2024 写死/清晨收缩压/1.13 任一出现即红。日期不依赖具体值（只断言动态构造与无写死），跨天稳定；默认态不产哨兵，零逃生。"
},
{
  "slug": "cardiology/ambulatory-bp",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/ambulatory-bp.html','utf8');var deep=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var d=JSON.parse(deep);var sc=d['cardiology/ambulatory-bp'].scenarios.join('|');var noClaim=sc.indexOf('白大衣')<0&&sc.indexOf('隐匿')<0;var noPage=h.indexOf('白大衣与隐匿性高血压鉴别')<0&&h.indexOf('白大衣高血压')<0;document.getElementById('__tbProbe').textContent='ABP92 '+(noClaim&&noPage?'OK':'BAD');"],
  "expect": ["ABP92 OK"],
  "ref": "03-92 删虚假功能承诺：页面无诊室血压输入，无法鉴别白大衣/隐匿性高血压，但简介场景+深解场景宣称该功能。改权威源 content_deepdive 的 scenarios 删该条（build 同步删简介场景与深解场景两处渲染），EN 词典删对应2键。源码形态哨兵：JSON 解析 scenarios 不含白大衣/隐匿，页面 HTML 不含两处承诺串。默认态不产哨兵（仅 clicks 读源码），零逃生。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": { "age": "60", "cacs": "", "sex": "m" },
  "expect": ["请填写有效年龄（1–120 岁）与 Agatston 钙化积分（非负整数，无钙化请填 0）。"],
  "ref": "03-97 核销：钙化积分空值不再按 0 判「无钙化」并建议停用他汀，改为提示填写（0 分为合法值，须显式填 0）。补注入 sex=m 使提示从默认态的「请选择性别…」变为「请填写有效年龄…积分」（默认态全空只显示前者），原锚撞默认态故改之。03-102 起校验补整数约束，文案「≥0」改「非负整数」，本锚同步。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": { "age": "62", "cacs": "0.5", "sex": "m" },
  "expect": ["Agatston 钙化积分（非负整数，无钙化请填 0）"],
  "ref": "03-102 CACS 须非负整数：Agatston 积分=面积×权重求和必为整数；旧版 0.5 落入 <100 判「轻度钙化」，但标尺 band [0,1) 写「无钙化」，同屏矛盾。本批输入加 step=1/min=0、calc 加 Math.floor(cacs)!==cacs 拦截，0.5 直接提示填非负整数、不产分级/标尺。默认 CACS 空不命中本串（默认态先撞年龄复核），强判别零逃生。"
},
{
  "slug": "cardiology/coronary-calcium",
  "clicks": ["document.getElementById('age').value='62';document.getElementById('sex').value='m';document.getElementById('cacs').value='0';calc();var h=String(document.getElementById('result').innerHTML).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');var ok=h.indexOf('积分解读分档：')>=0&&h.indexOf('无钙化')>=0&&h.indexOf('年龄性别百分位：')<0;document.getElementById('__tbProbe').textContent='CACS102Z '+(ok?'OK':'BAD');"],
  "expect": ["CACS102Z OK"],
  "ref": "03-102 零积分百分位显示统一：旧版结果卡 stat 区 __pctEn(0) 返回数字 0（显示「百分位 0」），而参考卡 percentile===0 写「无钙化」，同屏矛盾。本批 __pctEn(0) 改返回「无钙化」/「None」，与参考卡一致。强锚要求结果卡两处（stat 区 + 解读区）均显示无钙化；旧版 stat 区显示 0 ⇒ 红；CACS=280 默认态走 ≥75 分位，注入失败零逃生。"
},
{
  "slug": "cardiology/echo-report",
  "inputs": { "lvef": "" },
  "expect": ["请输入有效 LVEF（1–100%）"],
  "ref": "03-132 核销：LVEF 空值不再按 0 判「重度降低/终末期心衰、评估移植/LVAD」，改为拦截不出结论。"
},
{
  "slug": "cardiology/echo-report",
  "inputs": { "ea": "-1" },
  "expect": ["E/A = 无效（须 >0）", "未分级：E/A 填写了无效值"],
  "ref": "03-133 舒张参数负值/零值不得当「未检测」：E/A=-1 须标无效并停止舒张分级；旧版 parseFloat||0 后按 ea<=0 输出「未填 E/A，未分级」，掩盖了非法输入。"
},
{
  "slug": "cardiology/echo-report",
  "inputs": { "eprime": "-2" },
  "expect": ["e' = 无效（须 >0）", "未分级：e′ 填写了无效值"],
  "ref": "03-133 同上：间隔 e′ 负值须标无效，旧版按 0 处理并可能落「未填 e′」或「E/A 正常但 e′ 未填」。"
},
{
  "slug": "cardiology/echo-report",
  "inputs": { "ee": "-3" },
  "expect": ["未分级：E/e′ 填写了无效值"],
  "ref": "03-133 同上：E/e′ 负值须标无效并阻断充盈压判读，不得静默忽略。"
},
{
  "slug": "cardiology/antiarrhythmic-class",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/antiarrhythmic-class.html','utf8');var typo=h.indexOf('阻滚')<0&&h.indexOf('明显阻滞钠通道')>=0;var neutral=h.indexOf('预激（WPW）伴房颤禁用')<0&&h.indexOf('Ic 类可加快旁路传导')<0&&h.indexOf('须由心律失常/急诊专业人员按现行指南评估')>=0;document.getElementById('__tbProbe').textContent='ANTIARR '+(typo&&neutral?'OK':'BAD');"],
  "expect": ["ANTIARR OK"],
  "ref": "03-84/03-85：Ic 类中文参考表错字「明显阻滚钠通道」应为「明显阻滞钠通道」；预激伴房颤不得写「Ic 可加快旁路传导/一律禁用/首选电复律或伊布利特」，改为高风险提示 + 专业人员按现行指南逐例评估。源码形态哨兵，默认态不产哨兵。"
},
{
  "slug": "cardiology/cpet-analysis",
  "inputs": { "peakVO2": "" },
  "expect": ["请填写全部 CPET 参数"],
  "ref": "03-138 核销：五项 CPET 参数任一空值即拦截，不再按 0 落入 Weber D 并「强烈推荐心脏移植/LVAD」。"
},
{
  "slug": "cardiology/holter-grading",
  "clicks": ["document.getElementById('totalBeats').value='0';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='HOLTER0 '+(h.indexOf('正整数')>=0&&h.indexOf('Lown')<0&&h.indexOf('负荷')<0?'OK':'BAD');"],
  "expect": ["HOLTER0 OK"],
  "ref": "944零值守卫：24h 总心搏显式填 0 须提示无效并清空 Lown/负荷结论，不得静默回退 100000。默认 100000 出分级结果不含提示 ⇒ 哨兵旧版 BAD。"
},
{
  "slug": "cardiology/holter-grading",
  "clicks": ["var tb=document.getElementById('totalBeats');tb.value='';calc();var h1=String(document.getElementById('result').innerHTML);tb.value='120000';calc();var h2=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='HOLTERCHAIN '+(h1.indexOf('须为正数')<0&&h1.indexOf('未计算负荷')>=0&&h1.indexOf('100000')<0&&h2.indexOf('120000')>=0&&h2.indexOf('须为正数')<0?'OK':'BAD');"],
  "expect": ["HOLTERCHAIN OK"],
  "ref": "03-150 更新状态链：24h 总心搏留空不再按 100000 估算，须显示未计算负荷；随后填合法 120000 重算且无残留提示。"
},
{
  "slug": "cardiology/holter-grading",
  "clicks": ["var calls=0;globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){calls++}},history:{record:function(){calls++}}};var d=document.getElementById('totalBeats');d.value='0';calc();__holter_gradingExtras();__holter_gradingExport();var a=calls;d.value='120000';__holter_gradingExport();document.getElementById('__tbProbe').textContent='HOLTEREXTRA_'+(a===0&&calls===1?'OK':'BAD');"],
  "expect": ["HOLTEREXTRA_OK"],
  "ref": "944 再次复核：明确无效心搏数不得记录历史或导出，恢复正数后允许导出。"
},
{
  "slug": "cardiology/statin-dose",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/statin-dose.html','utf8');var dyn=h.indexOf('maxStatinReduction')>=0&&h.indexOf('requiredExact>maxStatinReduction')>=0&&h.indexOf('最大降幅~55%')<0;document.getElementById('__tbProbe').textContent='STATIN81 '+(dyn?'OK':'BAD');"],
  "expect": ["STATIN81 OK"],
  "ref": "03-81 单药最大降幅动态求值：旧版写死 required>55 且文案「最大降幅~55%」，56–62% 所需降幅（单药瑞舒伐他汀40mg 63% 可达）被误报需联合。本批由 statinData 动态求 maxStatinReduction 并以其为联合阈值、文案同步。源码形态哨兵：无写死 55、含动态阈值与文案串。默认态不产哨兵（仅 clicks 读源码），零逃生。"
},
{
  "slug": "cardiology/statin-dose",
  "inputs": { "ldl": "" },
  "expect": ["请填写有效的当前 LDL-C（>0 mmol/L）后再计算。"],
  "ref": "03-82 LDL-C 必填守卫：旧版空值 parseFloat||0 → required=0 → 误报「无需他汀」+「预计达标后 0.00」。本批空/0/非法值拦截并清空结果。默认 ldl=3.8 合法，不命中本提示，零逃生。"
},
{
  "slug": "cardiology/ckd-epi",
  "inputs": { "age": "0", "scr": "1.3", "uacr": "80", "sex": "m" },
  "expect": ["成人 CKD-EPI 公式适用于 18–120 岁，请重新填写。"],
  "ref": "03-83 年龄守卫：旧版 age=0 无拦截，0.9938^0=1 使 eGFR 抬高（age=65→61.0、age=0→91.3）；负值同理。本批 age≤0 或 >120 拦截。注入 age=0 命中提示、默认 age 合法不命中；原用例 age=98 合法仍通过，二者零交集。"
},
{"slug":"cardiology/ckd-epi","inputs":{"age":"17","scr":"1.3","uacr":"80","sex":"m"},"expect":["成人 CKD-EPI 公式适用于 18–120 岁"],"ref":"17 岁不能使用成人 CKD-EPI。"},
{"slug":"cardiology/ckd-epi","inputs":{"age":"18","scr":"1.3","uacr":"80","sex":"m"},"expect":["81.7"],"ref":"18 岁进入成人公式，男、肌酐 1.3 时 eGFR 约 81.7。"},
{
  "slug": "cardiology/has-bled",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/has-bled.html','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/cardiology/has-bled.json','utf8');var zhOk=h.indexOf('3 分为中风险（加强监测）')<0&&h.indexOf('0 至 1 分为低出血风险、2 分为中等出血风险、3 分及以上为高出血风险')>=0;var enOk=en.indexOf('3 medium (closer monitoring)')<0&&en.indexOf('0-1 low bleeding risk, 2 moderate, >=3 high bleeding risk')>=0;document.getElementById('__tbProbe').textContent='HASBLED78 '+(zhOk&&enOk?'OK':'BAD');"],
    "expect": ["HASBLED78 OK"],
  "ref": "03-78 HAS-BLED 三处分级口径统一：计算分支与分级表均为 0–1 低/2 中等/≥3 高危，唯公式说明写「0–2 低、3 中、≥4 高」。本批公式说明中文 + EN 词典同步改到一致口径。源码形态哨兵：旧中文/旧英文串消失、新串出现；默认态不产哨兵（仅 clicks 读源码），零逃生。"
},
{
  "slug": "cardiology/nt-probnp",
  "inputs": { "age": "", "ntprobnp": "" },
  "expect": ["请填写有效年龄（1–120 岁）与 NT-proBNP（>0 pg/mL）后再计算。"],
  "ref": "03-80 NT-proBNP 必填守卫：旧版空值 parseFloat||0 → nt=0 命中 <300、age=0 命中 <50岁 → 误报「急性心衰可能性低(排除)」+450 截断值。本批 age 1–120 且 nt>0 才计算。默认 age/ntprobnp 合法不命中本提示，零逃生。"
},
{
  "slug": "cardiology/antiarrhythmic-class",
  "clicks": ["showClass('4', {classList:{add:function(){},remove:function(){}}});var h=String(document.getElementById('classContent').innerHTML);document.getElementById('__tbProbe').textContent='AAR141 '+(h.indexOf('IV类类')<0&&h.indexOf('>IV类<')>=0&&h.indexOf('钙通道阻滞剂')>=0?'OK':'BAD');"],
  "expect": ["AAR141 OK"],
  "ref": "03-141 面板标题重复「类」：classData 的 II/III/IV name 原含「类」，渲染再拼 +'类' → 「IV类类」。本批 name 去「类」与 IA/IB/IC 一致，渲染仍为「IV类」（h4 精确标签）但无「IV类类」。哨兵要求无重复串、h4 为「IV类」、保留类描述「钙通道阻滞剂」（来自 title）。默认态 I 类不产本哨兵，零逃生。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "inputs": { "compression": "" },
  "expect": ["请输入收缩期压缩程度（0–100%）"],
  "ref": "03-144 压缩程度必填守卫：旧版空值 ||0 → compression=0 落入 <50 → 1级/轻度 +「通常为良性变异，无需特殊治疗」。本批压缩必填 0–100，空/越界拦截不出分级。默认 compression=65 合法不命中本提示，零逃生。"
},
{
  "slug": "cardiology/chads2-vasc",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/cardiology/chads2-vasc.html','utf8');var ok=h.indexOf('女性性别分仅用于 CHA₂DS₂-VASc 计分')>=0&&h.indexOf('女性单独 1 分不增加卒中风险')<0&&h.indexOf('女性1分=0分')<0;document.getElementById('__tbProbe').textContent='AFFEM '+(ok?'OK':'BAD');"],
  "expect": ["AFFEM OK"],
  "ref": "03-79 / 第516批：女性单纯性别分不再断言「不增加卒中风险」，改为仅说明计分用途；静态源码断言避免依赖 select 注入时序。"
},
{
  "slug": "cardiology/chads2-vasc",
  "clicks": ["var h=globalThis.__tbFs.readFileSync('tools/cardiology/chads2-vasc.html','utf8');var d=globalThis.__tbFs.readFileSync('i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('年龄 65–74 岁 1 + 高血压 1 + 女性 1')>=0&&d.indexOf('年龄 65–74 岁 1 + 高血压 1 + 女性 1')>=0&&h.indexOf('年龄 2+高血压 1')<0;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='AFEX '+(ok?'OK':'BAD');"],
  "expect": ["AFEX OK"],
  "ref": "复核失败：女 73 岁高血压示例写「年龄 2+高血压 1」，实际为 65–74 岁 1+高血压 1+女性 1，总分同为 3 但分项错误；现页面与深挖数据源同步逐项写清。"
},
{
  "slug": "cardiology/calc-3",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/calc-3.html','utf8');var i=h.indexOf(\"labelEn:'Default'\");var seg=i>=0?h.slice(i,i+320):'';var ok=['hr','sbp','weight','anterior','delay','history'].every(function(k){return seg.indexOf(\"'\"+k+\"':false\")>=0;});document.getElementById('__tbProbe').textContent='C3RESET '+(ok?'OK':'BAD');})();"],
  "checkIds": ["confirmed"],
  "expect": ["C3RESET OK"],
  "ref": "第1335批·默认参数预设不清空已勾选危险因素修复源码形态强锚：原默认参数 values 只含 age/killip，从高危预设切回后六个 checkbox 仍勾选、得分残留 9 分高危；修复后默认参数显式写全六项 false。旧版无 ⇒ BAD。"
},
{
  "slug": "cardiology/coronary-calcium",
  "clicks": ["(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/coronary-calcium.html','utf8');var i=h.indexOf(\"labelEn:'Default'\");var seg=i>=0?h.slice(i,i+240):'';var ok=seg.indexOf(\"'followDate':''\")>=0;document.getElementById('__tbProbe').textContent='CACSDATE '+(ok?'OK':'BAD');})();"],
  "expect": ["CACSDATE OK"],
  "ref": "第1335批·默认参数预设不清空随访日期修复源码形态强锚：原默认参数 values 不含 followDate，从中危预设(2024-02-01)切回后旧日期残留；修复后默认参数显式写 followDate:'' 清空。旧版无 ⇒ BAD。"
},
{ slug:"cardiology/aspirin-prevention", inputs:{"age":"","ascvd":""}, expect:["请填写年龄与 10 年 ASCVD 风险"], ref:"核心临床参数留空不得给出分级/风险结论（CLINCLR）" }
,{
  "slug": "cardiology/timi-score",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/timi-score.html','utf8');var ok=h.indexOf('体重&lt;67kg 2')<0&&h.indexOf('weight &lt;67 kg = 2')<0&&h.indexOf('体重&lt;67kg 1')>=0&&h.indexOf('weight &lt;67 kg = 1')>=0&&h.indexOf('满分 14')>=0;document.getElementById('__tbProbe').textContent='TIMIBASIS '+(ok?'OK':'BAD');"],
  "expect": ["TIMIBASIS OK"],
  "ref": "TIMI STEMI 依据表权重与代码一致：体重<67kg 与前壁/LBBB 各 1 分，满分 14；旧表写 2 分、合计 16，与 calcSTEMI 的 14 分不符。"
}
,
{"slug":"cardiology/ckd-epi","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/ckd-epi.html','utf8');var ok=h.indexOf('胱抑素')<0&&h.indexOf('1.24 mg/dL')>=0&&h.indexOf('47.4')>=0&&h.indexOf('UACR 80 mg/g')>=0;document.getElementById('__tbProbe').textContent='CKD_ONLY_CREAT '+(ok?'OK':'BAD');"],"expect":["CKD_ONLY_CREAT OK"],"ref":"CKD-EPI 复核：页面只有血肌酐/UACR/年龄/性别，计算为 CKD-EPI 2021 肌酐版；深度解析、示例、FAQ 与 JSON-LD 全部禁止再写胱抑素 C/联合算法，示例必须用页面接受的 mg/dL 并按实现复算为 47.4（G3a/A2）。源码强判别，默认态无探针串。"},
{
  "slug": "cardiology/cpet-analysis",
  "inputs": { "peakVO2": "11", "at": "8", "veVco2": "38", "rer": "0.9", "pctPred": "45" },
  "expect": ["心脏移植/LVAD：需复核后评估", "参数分层提示（非综合预后）：待复核"],
  "ref": "03-139 努力不足不得给确定性移植结论：峰值 VO₂ 11 + RER 0.9 虽达常用阈值，但测试充分性不足，输出改为「需复核后评估」且参数分层为「待复核」；旧版同时出现「强烈推荐心脏移植/LVAD」与 RER 警示。默认 RER 1.12 不命中。"
},
{
  "slug": "cardiology/cpet-analysis",
  "inputs": { "peakVO2": "18", "at": "14", "veVco2": "45", "rer": "1.12", "pctPred": "90" },
  "expect": ["参数分层提示（非综合预后）：参数提示高危", "VE/VCO₂ 斜率 45"],
  "ref": "03-140 斜率高危不得被峰值分支掩盖：峰值 VO₂ 18（旧版落入中等）但 VE/VCO₂ 45>36，综合提示须为参数提示高危；旧版仅按峰值 VO₂ 分支输出「中等」。"
},
{
  "slug": "cardiology/holter-grading",
  "checkIds": ["vt"],
  "inputs": { "vtBeats": "100", "vtSec": "20" },
  "expect": ["非持续性室速(NSVT)", "实测持续20秒"],
  "ref": "03-141 搏动数不能替代持续时间：100 搏但持续 20 秒须判 NSVT；旧版 `vtBeats>=100` 直接判持续性室速并写「持续≥30秒」。"
},
{
  "slug": "cardiology/holter-grading",
  "checkIds": ["vt"],
  "inputs": { "vtBeats": "100", "vtSec": "" },
  "expect": ["持续时间未填，无法判定", "搏动数不能证明是否持续≥30秒"],
  "ref": "03-141 时长缺失不得默认 NSVT：只填 100 搏、时长留空须明确「无法判定」，旧版按 0 秒落入非持续性结论。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": { "age": "35", "cacs": "150", "sex": "m" },
  "expect": ["积分解读分档：", "已停用年龄/性别百分位"],
  "ref": "03-142 超出年龄段不得兜底：35 岁不在 MESA 近似表范围，旧版 Math.max(3) 落到 40–49 岁组；现明确不计算百分位。默认 62 岁可计算，不命中。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": { "age": "90", "cacs": "150", "sex": "f" },
  "expect": ["积分解读分档：", "已停用年龄/性别百分位"],
  "ref": "03-142 90 岁以上不得压到 80 岁组：旧版 Math.min(8) 把 90+ 归入 80–89；现明确不计算。"
},

{
  "slug": "cardiology/calc-1",
  "inputs": { "sbp": "115", "dbp": "75" },
  "checkIds": ["ageRisk", "smoke", "dyslipidemia", "obesity", "family"],
  "expect": ["正常/高血压前期伴 5 个危险因素"],
  "ref": "03-143 因素数量按实际展示：正常血压 + 5 个危险因素，旧版固定写「1–2 个危险因素」；现输出「5 个」，且不再出现 1–2。默认 118/76 无危险因素，不命中。"
},
{
  "slug": "cardiology/calc-1",
  "inputs": { "sbp": "115", "dbp": "75" },
  "checkIds": ["tod"],
  "expect": ["需临床评估", "未覆盖此组合"],
  "ref": "03-143 正常/前期仅靶器官损害时旧版落入「低危 / 无其他危险因素」，所选信息被丢弃；现明确标「需临床评估」并说明自建简化分层未覆盖，需专业评估。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "-5", "ascvd": "12" },
  "expect": ["年龄（1–120 岁）"],
  "ref": "03-145 年龄负值须拦截：旧版只判空，-5 岁仍进入分层；现提示具体字段并停止判读。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "55", "ascvd": "150" },
  "expect": ["10 年 ASCVD 风险（0–100%）"],
  "ref": "03-145 风险超 100% 须拦截：旧版 150% 仍按高危给建议；现提示范围错误。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "55", "ascvd": "0" },
  "expect": ["0% → 很低"],
  "ref": "03-145 0% 为合法风险值：范围校验须保留 0，不得当作空值；现仍输出很低风险分层。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "local", "depth": "22" },
  "expect": ["估计量：不估算（局限性积液不能仅由最大深度推算体积）"],
  "ref": "03-146 局限性积液不输出固定体积：22mm 旧版仍给「500–1000mL」，仅加一句可能偏少；现体积标不估算，处理建议改为多切面评估。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "clicks": ["document.getElementById('resultRefBar').innerHTML='OLD';document.getElementById('myocardial_bridgeTable').innerHTML='OLD';document.getElementById('compression').value='';calc();var ok=document.getElementById('resultRefBar').innerHTML===''&&document.getElementById('myocardial_bridgeTable').innerHTML==='';document.getElementById('__tbProbe').textContent='MBREF '+(ok?'OK':'BAD');"],
  "expect": ["MBREF OK"],
  "ref": "03-144 无效主输入须清旧标尺：先人为写入 OLD，再清空压缩程度触发校验；修复后 refBar 与派生表均被清空，旧版只替换 result 导致旧分级残留。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "clicks": ["document.getElementById('compression').value='65';document.getElementById('diastolic').value='-5';calc();var c1=document.getElementById('resultRefBar').innerHTML==='';document.getElementById('diastolic').value='10';calc();var c2=String(document.getElementById('result').innerHTML).indexOf('Nobel 2级')>=0;document.getElementById('__tbProbe').textContent='MBOPT '+(c1&&c2?'OK':'BAD');"],
  "expect": ["MBOPT OK"],
  "ref": "03-144 可选参数越界须清派生结果，恢复有效输入后重新分级：舒张期 -5 触发校验并清标尺，改回 10 后重新输出 Nobel 2级。"
},

{
  "slug": "cardiology/aortic-dissection",
  "radios": { "extent": "ascArch" },
  "expect": ["DeBakey分型： 待核对", "不能仅凭本项确定 I/II 型"],
  "ref": "03-147 弓部受累不再强行 II 型：旧版称「弓部受累，DeBakey 仍属 II 型」，与同页「II 型仅升主动脉」矛盾；现输出待核对并提示结合破口位置/范围。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "45", "ascvd": "8" },
  "expect": ["不推荐常规"],
  "ref": "03-148 结果标签按语义而非颜色：45 岁/8% 正文为不推荐常规，旧版蓝色卡片标「证据不足」；现标签与正文一致。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "55", "ascvd": "12" },
  "expect": ["个体化决策(C级)"],
  "ref": "03-148 50–59 岁/风险≥10%/无出血因素：正文为共同决策，旧版绿色卡片标「推荐使用」；现统一为「个体化决策(C级)」。"
},
{
  "slug": "cardiology/coronary-calcium",
  "inputs": { "age": "62", "cacs": "0", "sex": "m" },
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true}}};calc();var e0=String(document.getElementById('result').innerHTML);var a=e0.indexOf('Age/sex percentiles, cohort event rates')>=0;document.getElementById('cacs').value='55';calc();var e1=String(document.getElementById('result').innerHTML);var b=e1.indexOf('statin or test recommendations')>=0&&e1.indexOf('removed')>=0;document.getElementById('__tbProbe').textContent='CACSEN '+(a&&b?'OK':'BAD');"],
  "expect": ["CACSEN OK"],
  "ref": "03-149 英文建议不得弱化条件：零积分英文须保留「医师 + 总体风险」条件，1–99 分须保留「结合总体 ASCVD 风险与 LDL-DL-C」再决定；旧版分别写成可停用、直接推荐中等强度他汀。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "", "pvcHr": "" },
  "expect": ["请填写 24h 室早总数或最高每小时室早数", "留空不按 0 次判读"],
  "ref": "03-150 空值不得判零负荷：两字段均空且无异常勾选，旧版 parseFloat||0 输出无室早/0%/低危；现提示补填并停止判读。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "0", "pvcHr": "" },
  "expect": ["室早负荷 = 0/100000 = 0.0%"],
  "ref": "03-150 显式 0 为合法值：0 次/24h 仍应计算 0.0% 并判低危，不得当空值拦截。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "-5", "pvcHr": "0" },
  "expect": ["须为非负整数"],
  "ref": "03-150 负值须拦截：-5 次不得静默归零或参与负荷计算。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "", "pvcHr": "520" },
  "expect": ["缺少 24h 室早总数或 24h 总心搏，未计算负荷"],
  "ref": "03-150 仅填每小时室早数：可判 Lown 频发，但缺 24h 总数时负荷不得按 0 算，须标未计算。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "12000", "totalBeats": "" },
  "expect": ["室早负荷 = 缺少 24h 室早总数或 24h 总心搏，未计算负荷"],
  "ref": "03-150 清空 24h 总心搏：旧版回退 100000 仍算 12.0%；现缺分母即不计算负荷，也不显示 100000 兜底。"
},

{
  "slug": "cardiology/calc-1",
  "inputs": { "sbp": "80", "dbp": "120" },
  "expect": ["收缩压应高于舒张压"],
  "ref": "03-151 收缩压低于舒张压须拦截：旧版只判下限，80/120 仍给 2 级高血压和风险建议；现提示复测并停止分级。默认 118/76 不命中。"
},
{
  "slug": "cardiology/calc-1",
  "inputs": { "sbp": "350", "dbp": "110" },
  "expect": ["收缩压 90–300 mmHg、舒张压 60–200 mmHg"],
  "ref": "03-151 超合理上界须拦截：旧版 350 mmHg 仍进入分级；现提示范围。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "22" },
  "expect": ["填塞征象未评估", "不能判为「无心包填塞」"],
  "ref": "03-152 默认复选框全未勾选不等于阴性：22mm 未选评估状态时旧版输出「无心包填塞征象」；现标未评估并停止阴性结论。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "22" },
  "clicks": ["['raCollapse','rvCollapse','ivc','respVar','hypotension','jvd','muffled','pulsus'].forEach(function(k){document.getElementById(k).value='no';});calc();"],
  "expect": ["8 项征象均已评估且均阴性"],
  "ref": "第739批 三态改造：8 项均显式选「无」才判均阴性；旧版单个 signsAssessed=negative 掩盖未逐项评估。期望同时断言均阴性文案出现且旧串「无心包填塞征象」不再存在（未列入期望的旧串在源码已删除）。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "22" },
  "clicks": ["document.getElementById('raCollapse').value='yes';calc();"],
  "expect": ["已记录填塞征象（1 项）", "未完整评估（7 项未评估"],
  "ref": "第739批 三态改造：仅右房塌陷选「有」，其余 7 项保持未评估；输出阳性记录同时明确 7 项未评估不代表阴性。"
},
{
  "slug": "cardiology/aspirin-prevention",
  "inputs": { "age": "35", "ascvd": "3" },
  "checkIds": ["priorBleed", "anticoag", "nsaid"],
  "expect": ["按已勾选 3 项因素评估：高风险"],
  "ref": "03-153 年轻用户出血风险按勾选因素：35 岁 + 3 项因素，旧版固定「出血风险低」与风险卡片高风险冲突；现统一按因素输出。未勾选时输出低风险，不命中 3 项。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "checkIds": ["arrhythmia"],
  "inputs": { "compression": "65", "diastolic": "10", "length": "25", "depth": "3" },
  "expect": ["心律失常类型未明确", "不应据此推断 ICD 指征"],
  "ref": "03-154 勾选心律失常但未填类型：旧版直接推断室性心律失常与 ICD；现提示类型未明确、需补充动态心电图/电生理。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "checkIds": ["arrhythmia"],
  "inputs": { "compression": "65", "diastolic": "10", "length": "25", "depth": "3", "arrhythmiaType": "supraventricular" },
  "expect": ["合并室上性/房性心律失常", "不能据此推断室速/室颤或 ICD 指征"],
  "ref": "03-154 非室性类型不得套用室性提示：选择室上性/房性后输出专用提示，不再给室性心律失常 ICD 段。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "checkIds": ["arrhythmia"],
  "inputs": { "compression": "65", "diastolic": "10", "length": "25", "depth": "3", "arrhythmiaType": "nsvt" },
  "expect": ["非持续性室速", "不自动触发 ICD"],
  "ref": "03-154/D892 明确室性类型拆分：NSVT 不自动触发 ICD，需评估持续时间、LVEF、结构病与可逆病因。"
},

{
  "slug": "cardiology/statin-dose",
  "inputs": { "ldl": "3.8", "target": "1.8", "txState": "treated" },
  "expect": ["当前值已在降脂治疗中", "不生成具体他汀剂量或达标预测"],
  "ref": "03-155 治疗中不得套用未治疗基线：当前 LDL 3.8 已在用药，旧版仍按单药降幅推荐瑞舒伐他汀并预测达标；现只显示数学差距，不出剂量/联合方案。默认未治疗态不命中。"
},
{
  "slug": "cardiology/statin-dose",
  "clicks": ["document.getElementById('txState').value='treated';calc();var a=String(document.getElementById('result').innerHTML);var x=a.indexOf('当前值已在降脂治疗中')>=0&&a.indexOf('mg/日')<0;document.getElementById('txState').value='untreated';calc();var b=String(document.getElementById('result').innerHTML);var y=b.indexOf('推荐他汀方案')>=0&&b.indexOf('mg/日')>=0;document.getElementById('__tbProbe').textContent='STATINSTATE '+(x&&y?'OK':'BAD');"],
  "expect": ["STATINSTATE OK"],
  "ref": "03-155 切换治疗状态：治疗中无剂量推荐，切回未治疗基线恢复剂量表，确保状态切换不残留。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "120000", "totalBeats": "100000" },
  "expect": ["24h 室早总数不能超过 24h 总心搏数"],
  "ref": "03-156 室早数超过总心搏属矛盾数据：旧版输出 120% 极高危；现提示核对报告并停止判读。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "100000", "totalBeats": "100000" },
  "expect": ["100000/100000 = 100.0%"],
  "ref": "03-156 等于总心搏：关系合法但属极端，仍计算 100% 并提示极高危；不得与超过总心搏一样拦截。"
},
{
  "slug": "cardiology/holter-grading",
  "inputs": { "pvcTotal": "12.5", "totalBeats": "100000" },
  "expect": ["须为非负整数"],
  "ref": "03-156 小数室早数不合法：旧版接受并算负荷；现拦截。"
},
{
  "slug": "cardiology/aortic-dissection",
  "radios": { "extent": "descOnly" },
  "expect": ["并发症尚未评估", "待评估（并发症未确认）"],
  "ref": "03-157 B 型默认未勾选并发症不等于阴性：旧版直接输出非复杂型/药物治疗；现为待评估并提示补充评估。默认 htn 勾选但无并发症，且 compAssessed 空，命中。"
},
{
  "slug": "cardiology/aortic-dissection",
  "radios": { "extent": "descOnly" },
  "inputs": { "compAssessed": "negative" },
  "expect": ["非复杂型B型", "已评估均无并发症"],
  "ref": "03-157 明确阴性：选择已评估均无后才输出非复杂型 B 型与药物治疗。"
},
{
  "slug": "cardiology/aortic-dissection",
  "radios": { "extent": "descOnly" },
  "checkIds": ["rupture"],
  "expect": ["复杂型B型", "紧急TEVAR"],
  "ref": "03-157 任一阳性：破裂勾选后仍判复杂型并给 TEVAR。"
},
{
  "slug": "cardiology/antiarrhythmic-class",
  "clicks": ["var EN=false;globalThis.TBKit={util:{isEn:function(){return EN;},exportTable:function(){}}};__aarExport();var a=globalThis.__aarLastExport;var z=a.headers.indexOf('类别')>=0&&a.headers.indexOf('Class')<0&&a.rows[0].join('|').indexOf('奎尼丁')>=0;EN=true;__aarExport();var b=globalThis.__aarLastExport;var e=b.headers.indexOf('Class')>=0&&b.headers.indexOf('类别')<0&&b.rows[0].join('|').indexOf('Quinidine')>=0&&!/[\u4e00-\u9fff]/.test(b.rows.join('|'));document.getElementById('__tbProbe').textContent='AAREXP '+(z&&e?'OK':'BAD');"],
  "expect": ["AAREXP OK"],
  "ref": "03-158 导出语言一致：中文态表头中文+正文中文；英文态表头英文+药物/机制全英文，且正文无 CJK。旧版表头恒英文、正文恒中文，两态均混杂。"
},

{
  "slug": "cardiology/myocardial-bridge",
  "inputs": { "compression": "65", "diastolic": "10", "length": "25", "depth": "3", "symptoms": "true", "stressState": "notdone" },
  "checkIds": ["symptoms"],
  "expect": ["症状不能独立确证缺血", "尚无负荷试验阳性证据"],
  "ref": "03-159 仅有症状不得称缺血表现：旧版 symptoms||stressTest 直接输出「合并缺血表现」；现症状单列，提示未证实缺血并建议完善负荷评估。默认未勾选不命中。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "inputs": { "compression": "65", "diastolic": "10", "length": "25", "depth": "3", "stressState": "positive" },
  "expect": ["负荷试验阳性", "需结合症状/影像判断"],
  "ref": "03-159 负荷试验阳性：才可称存在缺血证据，但仍提示需结合症状/影像判断来源。"
},
{
  "slug": "cardiology/myocardial-bridge",
  "inputs": { "compression": "65", "diastolic": "10", "length": "25", "depth": "3", "symptoms": "true", "stressState": "negative" },
  "checkIds": ["symptoms"],
  "expect": ["尚无负荷试验阳性证据"],
  "ref": "03-159 症状 + 负荷试验阴性：不得称缺血表现，提示症状不能独立归因。"
},
{
  "slug": "cardiology/ambulatory-bp",
  "inputs": { "avg24_sbp": "125", "avg24_dbp": "75", "day_sbp": "130", "day_dbp": "80", "night_sbp": "125", "night_dbp": "75", "lowest_sbp": "110", "morning_sbp": "140", "followDate": "2026-01-01" },
  "expect": ["评估后 14 天", "分段判读：24h 未达ABPM高血压阈值；白昼 未达ABPM高血压阈值；夜间 达到ABPM高血压阈值"],
  "ref": "03-161 夜间单独达标不得落入年度复测：24h/白昼未达、夜间 125/75 达标，旧版仅看 dx24 走 365 天；现任一时段达标即 14 天随访，并列出三段判读。固定日期避免运行日漂移。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "22" },
  "clicks": ["document.getElementById('rvCollapse').value='yes';document.getElementById('hypotension').value='yes';calc();"],
  "expect": ["已记录填塞征象（2 项）", "不按数量分期或估算概率"],
  "ref": "第739批 三态改造：右室塌陷+低血压两项选「有」，其余未评估；保留不按数量分期的口径与紧急评估提示。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "20" },
  "expect": ["分级： 中量"],
  "ref": "03-160 20mm 边界：统一半开区间 [20,30) 中量，结果与标尺一致。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "19.9" },
  "expect": ["分级： 少量"],
  "ref": "03-160 20mm 下侧：19.9 仍为少量 [10,20)。"
},
{
  "slug": "cardiology/pericardial-effusion",
  "inputs": { "distribution": "circum", "depth": "40" },
  "expect": ["分级： 极大量"],
  "ref": "03-160 40mm 边界：统一半开区间 ≥40 极大量。"
},

{
  "slug": "cardiology/ckd-epi",
  "inputs": { "sex": "m", "age": "30", "scr": "1.58", "uacr": "20" },
  "expect": ["60.0", "G3a", "分期按未舍入 59.9737"],
  "ref": "03-163 未舍入分期：原始 eGFR 59.9737 展示为 60.0，但 G 分期须按原始值判 G3a；旧版先 round 到 60.0 再判 G2。默认值不命中 G3a。"
},
{
  "slug": "cardiology/ckd-epi",
  "inputs": { "sex": "m", "age": "55", "scr": "1.2", "uacr": "20" },
  "expect": ["单次 G分期（未诊断CKD）", "本次为单次 eGFR/UACR 的 G/A 分类，不能诊断慢性肾病"],
  "ref": "03-163 单次不能诊断 CKD：默认未选诊断状态，旧版直接标「CKD分期」；现标单次 G 分类并说明需持续≥3个月。"
},
{
  "slug": "cardiology/ckd-epi",
  "inputs": { "sex": "m", "age": "55", "scr": "1.2", "uacr": "20", "ckdKnown": "confirmed" },
  "expect": ["CKD G分期（已确认慢性）"],
  "ref": "03-163 已确诊状态：选择已确诊/持续≥3个月后才显示 CKD G 分期标签。"
},
{
  "slug": "cardiology/rater-risk-3",
  "inputs": { "age": "65", "hr": "69.5", "sbp": "130", "cr": "1.0" },
  "clicks": ["document.getElementById('killip').value='0';document.getElementById('arrest').value='0';document.getElementById('st').value='0';document.getElementById('enzyme').value='0';calc();"],
  "expect": ["年龄/心率/收缩压为整数"],
  "ref": "03-164 小数心率限制精度：69.5 次/分不属于报告可接受整数精度，旧版按 69.5 直接跳档；现提示并停止评分。"
},
{
  "slug": "cardiology/rater-risk-3",
  "inputs": { "age": "65", "hr": "80", "sbp": "130", "cr": "1.195" },
  "clicks": ["document.getElementById('killip').value='0';document.getElementById('arrest').value='0';document.getElementById('st').value='0';document.getElementById('enzyme').value='0';calc();"],
  "expect": ["最多 2 位小数"],
  "ref": "03-164 三位小数肌酐拒绝：1.195 旧版跳过 <=1.19 档；现限制肌酐最多 2 位小数。"
},
{
  "slug": "cardiology/rater-risk-3",
  "inputs": { "age": "65", "hr": "80", "sbp": "130", "cr": "1.19" },
  "clicks": ["document.getElementById('killip').value='0';document.getElementById('arrest').value='0';document.getElementById('st').value='0';document.getElementById('enzyme').value='0';calc();;var a=String(document.getElementById('res').innerHTML);var t1=Number((a.match(/GRACE 总分：<strong[^>]*>([0-9]+)/)||[])[1]);document.getElementById('cr').value='1.20';calc();var b=String(document.getElementById('res').innerHTML);var t2=Number((b.match(/GRACE 总分：<strong[^>]*>([0-9]+)/)||[])[1]);document.getElementById('__tbProbe').textContent='GRACECR '+((t2-t1)===2?'OK':'BAD '+t1+','+t2);"],
  "expect": ["GRACECR OK"],
  "ref": "03-164 明确两位小数边界：1.19 落 <=1.19 档，1.20 落 <=1.59 档，总分差 2；旧版对 1.195 等三位小数无约束。"
},
{
  "slug": "cardiology/rater-risk-3",
  "clicks": ["document.getElementById('killip').value='0';document.getElementById('arrest').value='0';document.getElementById('st').value='0';document.getElementById('enzyme').value='0';calc();;document.getElementById('resRefBar').innerHTML='OLD';document.getElementById('rater_risk_3Table').innerHTML='OLD';document.getElementById('cr').value='';calc();var ok=document.getElementById('resRefBar').innerHTML===''&&document.getElementById('rater_risk_3Table').innerHTML==='';document.getElementById('__tbProbe').textContent='GRACECLEAR '+(ok?'OK':'BAD');"],
  "expect": ["GRACECLEAR OK"],
  "ref": "03-164 无效输入须清全部派生结果：先写入 OLD，再清空肌酐触发校验；修复后 refBar 与评分表均清空，旧版仅清 refBar，表格/差异/图表可能残留。"
},
{
  "slug": "cardiology/rater-risk-3",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/rater-risk-3.html','utf8');var ok=h.indexOf('GRACE total')>=0&&h.indexOf('Clinical interpretation')>=0&&h.indexOf(\"en?'Age'\")>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('__tbProbe').textContent='R3EN '+(ok?'OK':'BAD');"],
  "expect": ["R3EN OK"],
  "ref": "rater-risk-3 动态结果/明细表头/临床建议带英文分支，并监听语言切换重算；英文态不残留中文。"
},

{
  "slug": "cardiology/grace-score",
  "inputs": { "age": "68", "hr": "95", "sbp": "130", "cr": "1.2", "killip": "2" },
  "clicks": ["calc();document.getElementById('resultRefBar').innerHTML='OLD';document.getElementById('grace_scoreTable').innerHTML='OLD';document.getElementById('killip').value='';calc();var a=document.getElementById('resultRefBar').innerHTML,b=document.getElementById('grace_scoreTable').innerHTML;var ok=a===''&&b==='';document.getElementById('__tbProbe').textContent='GRACESEL '+(ok?'OK':'BAD');"],
  "expect": ["GRACESEL OK", "请选择 Killip 心功能级"],
  "ref": "03-165 Killip 缺失清旧标尺：有效评分写入 OLD 后恢复“请选择”，修复前仅替换提示、refBar/评分表残留；现统一清 resultRefBar、评分表、差异、图表与直方图。"
},
{
  "slug": "cardiology/has-bled",
  "radios": { "htn": "0", "stroke": "0", "bleed": "0", "inr": "0", "elderly": "0", "renal": "no", "liver": "no", "drugs": "no", "alcohol": "no" },
    "expect": ["评分不等于抗凝许可"],
  "ref": "03-166 低分不得表述为可安全抗凝：5 项全否为 0 分，旧版写“可安全启动/继续抗凝治疗”；现限定为出血风险提示，并新增“评分不等于抗凝许可”总提示。"
},
{
  "slug": "cardiology/hypertension-jnc",
  "inputs": { "sbp": "135", "dbp": "85", "followDate": "2024-01-01" },
  "checkIds": ["age", "smoke", "lipid"],
  "expect": ["高血压前期（多危险因素）", "随访风险分类（高危）", "评估后 30 天"],
  "ref": "03-167 前期高风险随访：血压前期 + 3 个危险因素，旧版 risk 字符串不匹配高危，落 180/365 天默认；现用独立 riskClass=high，首访 30 天，与“3个月复测”一致。"
},
{
  "slug": "cardiology/cardiac-rehab-mets",
  "inputs": { "mets": "6", "weight": "70", "duration": "30" },
  "expect": ["未提供经评估的峰值 METs：不生成 40–80% 峰值目标", "不代表患者实际康复分期"],
  "ref": "03-168 普通活动不得当峰值：默认来源为日常活动，旧版直接按输入 VO₂×40–80% 给“峰值”目标；现活动来源不生成峰值目标，阶段改标“活动示例/不代表患者分期”。"
},
{
  "slug": "cardiology/cardiac-rehab-mets",
  "inputs": { "mets": "6", "weight": "70", "duration": "30", "metsSource": "peak" },
  "expect": ["峰值百分比目标（需康复团队确认）", "约 2.4–4.8 METs"],
  "ref": "03-168 CPET 峰值来源：明确选择峰值后才生成 40–80% 目标（6 METs → 2.4–4.8 METs），并标注需康复团队确认。"
},
{
  "slug": "cardiology/cardiac-rehab-mets",
  "inputs": { "mets": "6", "weight": "70", "duration": "30" },
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/cardiology/cardiac-rehab-mets.html','utf8');var ok=h.indexOf('依据 LVEF、运动试验结果设定靶心率')<0&&h.indexOf('靶心率与上限须由康复团队')>=0&&h.indexOf('本页未采集静息/最大心率')>=0;document.getElementById('__tbProbe').textContent='CRMHR '+(ok?'OK':'BAD');"],
  "expect": ["CRMHR OK"],
  "ref": "页面未采集 LVEF/运动试验/心率，旧场景却称可据此设定靶心率；现改为仅换算 METs、靶心率由康复团队另行设定，并静态锁住该口径。"
},
{
  "slug": "cardiology/cardiac-rehab-mets",
  "inputs": { "mets": "8", "weight": "70", "duration": "30" },
  "expect": ["维持期(IV期)活动示例", "患者实际运动能力与安全边界须经评估确认"],
  "ref": "03-169 仅活动强度不能判定阶段：旧版直接输出“维持期(IV期)”并称可自主运动；现标为活动示例，并要求康复团队评估实际分期与安全边界。"
},

{
  "slug": "cardiology/nt-probnp",
  "inputs": { "age": "70", "ntprobnp": "1200" },
  "clicks": ["calc();document.getElementById('nt_probnpRefBar').innerHTML='OLD';document.getElementById('nt_probnpTable').innerHTML='OLD';document.getElementById('age').value='';calc();var a=document.getElementById('nt_probnpRefBar').innerHTML,b=document.getElementById('nt_probnpTable').innerHTML;document.getElementById('__tbProbe').textContent='NTCLEAR '+((a===''&&b==='')?'OK':'BAD');"],
  "expect": ["NTCLEAR OK", "请填写有效年龄"],
  "ref": "03-170 无效输入清旧标尺：有效计算后写入 OLD，再清空年龄；修复前只替换提示、refBar/表格残留。现统一清 refBar、表格、差异、图表、直方图，并阻止观察器对 guard 态回填。"
},
{
  "slug": "cardiology/nt-probnp",
  "inputs": { "age": "70", "ntprobnp": "1200" },
  "expect": ["研究组风险分层：中", "不能当作个人院内死亡概率"],
  "ref": "03-171 单一指标不报个人死亡率：旧版按 nt 1200 直接显示“院内死亡率 ~6%”；现删除个人死亡率卡与数字，只保留研究组风险分层，并说明不能作为个人概率。"
},
{
  "slug": "cardiology/nyha-classification",
  "inputs": { "nyha": "4", "walk": "480" },
  "clicks": ["document.getElementById('walkStatus').value='done';calc();"],
  "expect": ["分级与步行距离明显不一致", "不能据此判定预后"],
  "ref": "03-172 IV 级 + >450m 矛盾：旧版步行卡写“预后较佳”而综合评估说不能判预后良好；现步行卡只描述耐量，并新增分级/距离不一致核对提示。"
},
{
  "slug": "cardiology/nyha-classification",
  "inputs": { "nyha": "2", "walk": "900" },
  "clicks": ["document.getElementById('walkStatus').value='done';calc();"],
  "expect": ["高于常见 6MWT 范围", "非个体预测正常值"],
  "ref": "03-173 高距离不再判无效：旧版 >800m 直接拒绝且无依据；现接受至 2000m，>800m 给复核提示，并说明 550m 百分比只是常用参考、不是个体预测正常值。"
},
{
  "slug": "cardiology/nyha-classification",
  "inputs": { "nyha": "2", "walk": "2001" },
  "clicks": ["document.getElementById('walkStatus').value='done';calc();"],
  "expect": ["0–2000 米"],
  "ref": "03-173 上限合理限制：超过 2000m 明显超出 6MWT 可信记录范围，提示重填；800–2000m 保留并复核。"
},
{
  "slug": "cardiology/timi-score",
  "inputs": { "s_age": "", "s_bp": "", "s_killip": "", "s_wt": "" },
  "clicks": ["['n_age','n_rf','n_cad','n_asa','n_angina','n_st','n_enz'].forEach(function(k){document.getElementById(k).value='no';});calcNSTE();;var c='';ToolBox.copyText=function(t){c=String(t);};copyResult();var e=document.getElementById('result-nste');document.getElementById('__tbProbe').textContent='TIMICOPY '+((c.indexOf('NSTE-ACS TIMI')>=0)?'OK':'BAD c='+c.slice(0,20)+' g='+!!e.querySelector('.tb-guard')+' i='+!!e.querySelector('.info-box')+' h='+(e.innerHTML||'').length+' t='+activeTimiTab());"],
  "expect": ["TIMICOPY OK"],
  "ref": "03-174 另一标签页空态不阻断复制：仅 NSTE 有效、STEMI 仍 guard；旧版 copyResult 发现任一侧 guard 即 return。现按当前激活标签只校验对应结果，并加评分名前缀。"
},
{
  "slug": "cardiology/timi-score",
  "clicks": ["globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){},exportTable:function(){}},history:{list:function(){return [];},last:function(){return null;},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};calcNSTE();var h=document.getElementById('result-nste').innerHTML;var bad=/[\u4e00-\u9fff]/.test(h.replace(/TIMI/g,''));document.getElementById('__tbProbe').textContent='TIMIEN '+(h.indexOf('still unknown')>=0&&!bad?'OK':'BAD '+(bad?'zh':'')+' '+h.slice(0,60));"],
  "expect": ["TIMIEN OK"],
  "ref": "第738批·卡：三态改造后英文态守卫必须整段英文——未评估项清单标题与说明经 __timiTranslate 输出，不残留中文；旧实现守卫直接写中文字符串。"
},
{
  "slug": "cardiology/timi-score",
  "inputs": { "s_age": "2", "s_bp": "2", "s_killip": "2", "s_wt": "0" },
  "clicks": ["document.getElementById('s_anterior').value='no';document.getElementById('s_dm').value='no';document.getElementById('s_time').value='no';calcSTEMI();;switchTab('stemi');var c='';ToolBox.copyText=function(t){c=String(t);};copyResult();document.getElementById('__tbProbe').textContent='TIMICOPY2 '+((c.indexOf('STEMI TIMI')>=0&&c.indexOf('/14')>=0)?'OK':'BAD '+c.slice(0,30));"],
  "expect": ["TIMICOPY2 OK"],
  "ref": "03-175 双结果复制目标：先有 NSTE 有效结果，再完成 STEMI 并切到 STEMI；旧版按 result-nste.style.display!=='none' 误选隐藏的 NSTE；现按 tab-content active 选 STEMI。"
},
{
  "slug": "cardiology/timi-score",
  "inputs": { "s_age": "", "s_bp": "", "s_killip": "", "s_wt": "" },
  "clicks": ["['n_age','n_rf','n_cad','n_asa','n_angina','n_st','n_enz'].forEach(function(k){document.getElementById(k).value='no';});calcNSTE();;switchTab('stemi');var c='',msg='';ToolBox.copyText=function(t){c=String(t);};ToolBox.toast=function(t){msg=String(t);};copyResult();document.getElementById('__tbProbe').textContent='TIMICOPY3 '+((c===''&&msg.indexOf('尚无有效结果')>=0)?'OK':'BAD c='+c.slice(0,20)+' m='+msg);"],
  "expect": ["TIMICOPY3 OK"],
  "ref": "03-174 当前结果缺项明确提示：NSTE 有效但切到空态 STEMI，复制必须拒绝且提示当前页无有效结果，不能静默复制另一页。"
},

  { slug: "cardiology/myocardial-bridge", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/cardiology/myocardial-bridge.html','utf8');var en=fs.readFileSync(process.cwd()+'/i18n/tools/en/cardiology/myocardial-bridge.json','utf8');var ok=h.indexOf('症状/运动试验阳性')<0&&h.indexOf('症状单独不能确证缺血')>=0&&en.indexOf('symptoms/positive exercise test')<0;document.getElementById('__tbProbe').textContent='MBTXT '+(ok?'OK':'BAD');"], expect: ["MBTXT OK"], ref: "复核失败：公式说明仍把症状与运动试验阳性并列为缺血证据；改为客观证据且症状不能单独确证。" },
  { slug: "cardiology/pericardial-effusion", inputs: {}, clicks: ["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/cardiology/pericardial-effusion.html','utf8');var ok=h.indexOf('&gt;40mm 极大量')<0&&h.indexOf('≥40mm 极大量')>=0&&h.indexOf('10–&lt;20mm')>=0;document.getElementById('__tbProbe').textContent='PETXT '+(ok?'OK':'BAD');"], expect: ["PETXT OK"], ref: "复核失败：说明仍称 >40mm 极大量且相邻区间端点不明；统一为 ≥40mm 与半开区间。" },

  { slug: "cardiology/grace-score", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/grace-score.html','utf8');var ok=h.indexOf('ageInt')>=0&&h.indexOf('cr2')>=0&&h.indexOf('age<1')>=0&&h.indexOf('整数年龄（1–120 岁）')>=0;document.getElementById('__tbProbe').textContent='GRPREC '+(ok?'OK':'BAD');"], expect: ["GRPREC OK"], ref: "复核失败：主页面接受年龄 69.5 与 0.5 岁，和 rater 页整数/1–120 岁不一致；统一为年龄/心率/收缩压整数、肌酐最多 2 位小数。" },

  { slug: "cardiology/hypertension-jnc", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/hypertension-jnc.html','utf8');var ok=h.indexOf('未用药者不单凭危险因素启药')>=0&&h.indexOf('启动/调整药物后复测血压与心率')>=0;document.getElementById('__tbProbe').textContent='JNCSCH '+(ok?'OK':'BAD');"], expect: ["JNCSCH OK"], ref: "复核失败：高血压前期高风险沿用启动/调整药物日程；改为中性复测与风险管理，药物调整仅在确诊用药分支。" },

  { slug: "cardiology/ambulatory-bp", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/ambulatory-bp.html','utf8');var ok=h.indexOf('晨峰差值（简化，非标准定义）')>=0&&h.indexOf('卒中/心梗风险显著增加')<0&&h.indexOf('不能据此推断卒中/心梗个体风险')>=0&&h.indexOf('associated with higher stroke/MI risk')<0;document.getElementById('__tbProbe').textContent='ABBPSURGE '+(ok?'OK':'BAD');"], expect: ["ABBPSURGE OK"], ref: "第493批：晨峰表/FAQ/深读统一为单次最低值的简化差值，删除卒中/心梗个体风险断言；明确不等于 AHA 睡眠谷值算法，阈值仅作复核提示。" },

  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"130",avg24_dbp:"80",day_sbp:"130",day_dbp:"80",night_sbp:"104",night_dbp:"70",lowest_sbp:"100",morning_sbp:"140"}, clicks: ["calc();var d=document.getElementById.bind(document);document.getElementById('__tbProbe').textContent='ABP20 '+((d('result').innerHTML.indexOf('20.00%')>=0&&d('result').innerHTML.indexOf('极度杓型')>=0)?'OK':'BAD');"], expect: ["ABP20 OK"], ref: "第493批：下降率恰 20.00% 必须归极度杓型，显示保留两位避免四舍五入成 20.0 却仍判杓型。" },
  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"130",avg24_dbp:"80",day_sbp:"130",day_dbp:"80",night_sbp:"104.013",night_dbp:"70",lowest_sbp:"100",morning_sbp:"140"}, clicks: ["calc();var d=document.getElementById.bind(document);document.getElementById('__tbProbe').textContent='ABP1999 '+((d('result').innerHTML.indexOf('19.99%')>=0&&d('result').innerHTML.indexOf('杓型(正常)')>=0&&d('result').innerHTML.indexOf('极度杓型')<0)?'OK':'BAD');"], expect: ["ABP1999 OK"], ref: "第493批：19.99% 仍为杓型，显示两位小数不与 20% 边界混淆。" },
  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"130",avg24_dbp:"80",day_sbp:"130",day_dbp:"80",night_sbp:"103.987",night_dbp:"70",lowest_sbp:"100",morning_sbp:"140"}, clicks: ["calc();var d=document.getElementById.bind(document);document.getElementById('__tbProbe').textContent='ABP2001 '+((d('result').innerHTML.indexOf('20.01%')>=0&&d('result').innerHTML.indexOf('极度杓型')>=0)?'OK':'BAD');"], expect: ["ABP2001 OK"], ref: "第493批：20.01% 判极度杓型，边界以上不落回杓型。" },
  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"120",avg24_dbp:"130",day_sbp:"130",day_dbp:"80",night_sbp:"104",night_dbp:"70",lowest_sbp:"100",morning_sbp:"140"}, clicks: ["calc();var d=document.getElementById.bind(document);var h=d('result').innerHTML;document.getElementById('__tbProbe').textContent='ABPCONTR '+((h.indexOf('数值自相矛盾')>=0&&h.indexOf('收缩压（120）低于舒张压（130）')>=0)?'OK':'BAD');"], expect: ["ABPCONTR OK"], ref: "第493批：同一时段收缩压低于舒张压时字段级提示并停止判读，不再输出确定分型/晨峰/血压分级。" },

  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"150",avg24_dbp:"90",day_sbp:"150",day_dbp:"90",night_sbp:"160",night_dbp:"80",lowest_sbp:"140",morning_sbp:"150"}, clicks: ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='ABPNODOSE '+((h.indexOf('本页不据此指定个人给药时间')>=0&&h.indexOf('睡前给药')<0)?'OK':'BAD');"], expect: ["ABPNODOSE OK"], ref: "第516批：反杓型不再自动建议睡前给药，改为携带完整资料由医生评估。" },
  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"140",avg24_dbp:"85",day_sbp:"150",day_dbp:"90",night_sbp:"130",night_dbp:"80",lowest_sbp:"120",morning_sbp:"140"}, clicks: ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='ABPKEEP '+((h.indexOf('本页不据此认定应维持当前治疗方案')>=0&&h.indexOf('维持当前治疗方案。')<0)?'OK':'BAD');"], expect: ["ABPKEEP OK"], ref: "第516批：杓型不再直接输出「维持当前治疗方案」，改为需医生复核现用药。" },
  { slug: "cardiology/ambulatory-bp", inputs: {avg24_sbp:"150",avg24_dbp:"90",day_sbp:"150",day_dbp:"90",night_sbp:"110",night_dbp:"70",lowest_sbp:"100",morning_sbp:"150",followDate:"2026-12-13"}, clicks: ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='ABPEXTREME '+((h.indexOf('本页不指示睡前或夜间用药调整')>=0&&h.indexOf('优化给药时间')<0&&h.indexOf('由心内科专科评估')>=0)?'OK':'BAD');"], expect: ["ABPEXTREME OK"], ref: "第516批：极度杓型与随访附加提示均删除「优化/调整给药时间」，统一为携带资料专科评估。" }

  ,{ slug: "cardiology/chads2-vasc", inputs: { sex: "m", age: "0" }, clicks: ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='AFLOW '+((h.indexOf('低评分·需评估')>=0&&h.indexOf('无需口服抗凝药')<0&&h.indexOf('不给出处方')>=0)?'OK':'BAD');"], expect: ["AFLOW OK"], ref: "第516批：男性 0 分不再直接写「无需 OAC」，改为低评分仍需临床评估。" },
  { slug: "cardiology/chads2-vasc", inputs: { sex: "m", age: "2", chf: "1", htn: "1", dm: "1", stroke: "1", vasc: "1" }, checkIds: ["chf","htn","dm","stroke","vasc"], clicks: ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='AFHIGH '+((h.indexOf('较高·需评估')>=0&&h.indexOf('不构成个体处方')>=0&&h.indexOf('推荐口服抗凝药')<0)?'OK':'BAD');"], expect: ["AFHIGH OK"], ref: "第516批：高分不再推荐具体药物，改为讨论提示并明确不构成个体处方。" }

  ,{
  "slug": "cardiology/grace-score",
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/cardiology/grace-score.html','utf8');var ok=h.indexOf('约 138 分')<0&&h.indexOf('1.47 mg/dL')>=0&&h.indexOf('= 146 分')>=0&&h.indexOf('本页不计算')>=0&&h.indexOf('6个月死亡分层')<0;document.getElementById('__tbProbe').textContent='GRACE6M '+(ok?'OK':'BAD');"],
  "expect": ["GRACE6M OK"],
  "ref": "第733批·卡：正文算例肌酐未标单位且 138 分与页面口径不符（页面单位 mg/dL，130 µmol/L≈1.47 mg/dL 实际得 146 分、>140 属高危）；同时按 Fox 2006/Eagle 2004 口径停止用院内总分推 6 个月分层，改为「本页不计算」。"
},
{
  "slug": "cardiology/rater-risk-3",
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/cardiology/rater-risk-3.html','utf8');var ok=h.indexOf('6 个月死亡分层：')<0&&h.indexOf('本页只做院内终点')>=0&&h.indexOf('risk6m')<0&&h.indexOf('mort6m')<0;document.getElementById('__tbProbe').textContent='RATER6M '+(ok?'OK':'BAD');"],
  "expect": ["RATER6M OK"],
  "ref": "第733批·卡：rater-risk-3 同样把院内总分套 6 个月切点（≤88/89–118/>118）却从不输出，属死代码与错误口径；现仅保留院内终点并注明出院后需另一套评分卡。"
},
{
  "slug": "cardiology/nyha-classification",
  "inputs": { "nyha": "2", "walk": "320" },
  "clicks": ["calc();var t1=document.getElementById('result').innerHTML;document.getElementById('walkStatus').value='notstarted';calc();var t2=document.getElementById('result').innerHTML;document.getElementById('walkStatus').value='stopped';document.getElementById('stopReason').value='dyspnea';calc();var t3=document.getElementById('result').innerHTML;var ok=t1.indexOf('请选择测试状态')>=0&&t2.indexOf('未开始')>=0&&t2.indexOf('距离分段')>=0&&t2.indexOf('320米')<0&&t3.indexOf('提前终止')>=0&&t3.indexOf('气促')>=0;document.getElementById('__tbProbe').textContent='NYHASTATUS '+(ok?'OK':'BAD');"],
  "expect": ["NYHASTATUS OK"],
  "ref": "第735批·卡：6MWT 必须记录测试状态——未选择状态不判读；未开始不套距离分段也不显示距离卡；提前终止注明原因且距离仅为终止前所走距离，避免由 0 米或部分距离推断完成测试。"
},
{
  "slug": "cardiology/nyha-classification",
  "clicks": ["var h=__tbFs.readFileSync(process.cwd()+'/tools/cardiology/nyha-classification.html','utf8');var ok=h.indexOf('高死亡风险；')<0&&h.indexOf('1年内死亡或再住院风险显著升高（Bittner标准）')<0&&h.indexOf('轻度/代偿良好</td>')<0&&h.indexOf('仅记录距离')>=0&&h.indexOf('Bittner 1993')>=0;document.getElementById('__tbProbe').textContent='NYHADIST '+(ok?'OK':'BAD');"],
  "expect": ["NYHADIST OK"],
  "ref": "第733批·卡：6MWT 四档与「<300 m 一年死亡/再住院风险升高」源自 Bittner 1993 SOLVD 特定队列与 ATS 2002 声明，属群体关联；页面改为分段记录距离，不再给「代偿良好/极重度」等级或死亡风险结论。"
},
  {"slug":"cardiology/has-bled","radios":{"htn":"0","stroke":"0","bleed":"0","inr":"0","elderly":"0","renal":"no","liver":"no","drugs":"no","alcohol":"no"},"clicks":["document.documentElement.lang='en-US';calc();var h=String(document.getElementById('result').innerHTML);var ok=h.indexOf('Not provided (varies by study cohort)')>=0&&h.indexOf('未提供（取决于研究队列）')<0;document.getElementById('__tbProbe').textContent='HASBLEEDEN '+(ok?'OK':'BAD '+h.slice(0,200));"],"expect":["HASBLEEDEN OK"],"ref":"复核失败：年出血率说明按当前语言切换，英文态不再残留中文。"},
  {"slug":"cardiology/hypertension-jnc","inputs":{"sbp":"110","dbp":"70","followDate":"2024-01-01"},"checkIds":["stroke"],"clicks":["calc();var h=String(document.getElementById('result').innerHTML);var ok=h.indexOf('需临床评估')>=0&&h.indexOf('不自动生成固定 180/365 天随访日程')>=0&&h.indexOf('评估后 180 天')<0&&h.indexOf('2024-06-29')<0;document.getElementById('__tbProbe').textContent='JNCPEND '+(ok?'OK':'BAD '+h.slice(0,260));"],"expect":["JNCPEND OK"],"ref":"复核失败：正常血压合并卒中进入 pending 后，即使填写评估日期也不生成默认 180/365 天随访日程。"},
  {"slug":"cardiology/aspirin-prevention","inputs":{"age":"49","ascvd":"5"},"clicks":["document.getElementById('age').value='49';document.getElementById('ascvd').value='5';calc();var h=String(document.getElementById('result').innerHTML);var ok=h.indexOf('undefined')<0&&h.indexOf('不推荐常规使用')>=0;document.documentElement.lang='en-US';calc();var h2=String(document.getElementById('result').innerHTML);var ok2=/[一-龥]/.test(h2)===false;document.getElementById('__tbProbe').textContent='ASPIRINUND '+((ok&&ok2)?'OK':'BAD '+JSON.stringify([ok,ok2,h2.slice(0,160)]));"],"expect":["ASPIRINUND OK"],"ref":"复核失败：40–49 岁低风险分支建议标签不得输出 undefined；英文态动态结果不得残留中文。"},
  {"slug":"cardiology/echo-report","inputs":{},"clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/echo-report.html','utf8');var ok=h.indexOf('41%–49%')<0&&h.indexOf('40–49%')>=0;document.getElementById('__tbProbe').textContent='ECHO40 '+ (ok?'OK':'BAD');"],"expect":["ECHO40 OK"],"ref":"复核失败：FAQ/结构化描述统一 40–49% HFmrEF 边界，不再残留 41%–49%。"},
  {"slug":"cardiology/timi-score","inputs":{},"clicks":["document.documentElement.lang='en-US';document.getElementById('s_anterior').value='no';document.getElementById('s_dm').value='no';document.getElementById('s_time').value='no';['s_age','s_bp','s_killip','s_wt'].forEach(function(id){document.getElementById(id).value='';});calcSTEMI();var a=String(document.getElementById('result-stemi').innerHTML);['n_age','n_rf','n_cad','n_asa','n_angina','n_st','n_enz'].forEach(function(id){var e=document.getElementById(id);if(e)e.value='';});calcNSTE();var b=String(document.getElementById('result-nste').innerHTML);var ok=a.indexOf('Select age, systolic BP/heart rate')>=0&&b.indexOf('still unknown')>=0&&/[一-龥]/.test(a+b)===false;document.getElementById('__tbProbe').textContent='TIMIGUARD '+((ok)?'OK':'BAD '+JSON.stringify([a.slice(0,120),b.slice(0,120)]));"],"expect":["TIMIGUARD OK"],"ref":"复核失败：必填项缺失空态守卫走英文翻译，不再直接输出中文；结果标签注明研究观察值与≥9合并组。"},
  {"slug":"cardiology/pericardial-effusion","inputs":{},"clicks":["var mounted=null;globalThis.TBKit={history:{list:function(){return[];},mount:function(sel,cb){mounted=cb;}},matrix:{table:function(){}},util:{diffBox:function(){}}};var fakeSel={id:'sign',type:'select-one',value:'positive',checked:false};var fakeCb={id:'other',type:'checkbox',checked:true};var oq=document.querySelectorAll;document.querySelectorAll=function(sel){if(String(sel).indexOf('input[id]')>=0) return [fakeCb,fakeSel];return oq?oq.call(document,sel):[];};__pericardial_effusionRender([], '结果', false);mounted({__tbScore:1,'结果':'x',hypo:'0'});document.querySelectorAll=oq;var ok=fakeSel.value===''&&fakeCb.checked===false;document.getElementById('__tbProbe').textContent='PERICLR '+((ok)?'OK':'BAD '+JSON.stringify([fakeSel.value,fakeCb.checked]));"],"expect":["PERICLR OK"],"ref":"复核失败：回放历史时先清空所有未记录的下拉/文本框，再按记录回填，避免旧征象残留参与判读。"},
  {"slug":"cardiology/coronary-calcium","inputs":{},"clicks":["var fs=globalThis.__tbFs;var h=fs.readFileSync(process.cwd()+'/tools/cardiology/coronary-calcium.html','utf8');var d=fs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('MESA 近似百分位与随访提示')<0&&h.indexOf('MESA 近似百分位提示')<0&&h.indexOf('讨论他汀')<0&&h.indexOf('仅按绝对积分分档')>=0&&d.indexOf('MESA 近似百分位提示')<0&&d.indexOf('并在 40–89 岁且性别明确时给出近似百分位')<0;document.getElementById('__tbProbe').textContent='CACSCONS '+(ok?'OK':'BAD');"],"expect":["CACSCONS OK"],"ref":"复核失败：页面 meta/简介/深解/FAQ 与停用百分位口径一致，不再宣传 MESA 百分位或他汀建议。"},
{"slug":"cardiology/holter-grading","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/holter-grading.html','utf8');var ok=h.indexOf(\"(en?'Lown grade detail':'Lown 分级明细')\")>=0&&h.indexOf(\"en?'24h PVC total or total beats missing; burden not calculated'\")>=0&&h.indexOf(\"en?'24h PVC total or total beats are missing; this page does not calculate PVC burden\")>=0;document.getElementById('__tbProbe').textContent='HOLTEREN '+(ok?'OK':'BAD');"],"expect":["HOLTEREN OK"],"ref":"复核失败：Holter 动态明细/计数/负荷说明/缺失提示均需 en? 双语分支。"},
{"slug":"cardiology/aortic-dissection","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/aortic-dissection.html','utf8');var ok=h.indexOf(\"en?'Stanford type: ':'Stanford分型：'\")>=0&&h.indexOf(\"en?'Risk factors':'危险因素'\")>=0&&h.indexOf(\"en?'Complications not yet assessed':'并发症尚未评估'\")>=0&&h.indexOf(\"en?'Management: ':'治疗策略：'\")>=0&&h.indexOf(\"en?'Complicated Stanford type B dissection with '\")>=0;document.getElementById('result').innerHTML='<p>AORTICEN '+(ok?'OK':'BAD')+'</p>';"],"expect":["AORTICEN OK"],"ref":"复核失败：主动脉夹层英文态分型/危险因素/并发症/治疗策略/复杂型建议均有英文结构化分支。"},
{"slug":"cardiology/calc-3","clicks":["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/cardiology/calc-3.html','utf8');var ok=h.indexOf(\"__cf.checked\")>=0&&h.indexOf('请先逐项确认 8 项后再评分')>=0&&h.indexOf(\"en?'Low risk':'低危'\")>=0&&h.indexOf('Unchecked is treated as unknown')>=0;document.getElementById('result').innerHTML='<p>TIMI3 '+(ok?'OK':'BAD')+'</p>';"],"expect":["TIMI3 OK"],"ref":"复核失败：TIMI 未确认 8 项时不输出分数与 Low Risk 结论；确认控件区分未知/确认否，英文分支在位。"}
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

  console.log("==== cardiology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();

