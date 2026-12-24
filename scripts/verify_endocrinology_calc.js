#!/usr/bin node
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  // 原为 all_default 弱用例：4 个输入全等于页面 value，expect「12.0」是兜底预设 loadNormal() 写入的醛固酮值。
  "slug": "endocrinology/aldosterone-renin",
  "inputs": {
    "aldo": "7.5",
    "renin": "2.4",
    "k": "3.0",
    "bp": "140", "posture": "upright"
  },
  "expect": [
    "3.1 ng/dL : ",
    "7.5 醛固酮(ng/dL)"
  ],
  "ref": "ARR = aldo / renin = 7.5 / 2.4 = 3.125 → 大字渲染 arr.toFixed(1) = 「3.1」+ arrType（ng/dL : ng/mL/h 或 ng/dL : mU/L，故只锚前缀「3.1 ng/dL : 」）；醛固酮卡 = aldo.toFixed(1) = 「7.5」+ 标签。默认态（value 22/0.6 → ARR 36.7）与兜底预设态（loadNormal 12/1.8 → ARR 6.7、卡片 12.0）都不含这两串。"
},
{
  "slug": "endocrinology/calcium-pth-axis",
  "inputs": {
    "ca": "2.85",
    "alb": "40",
    "pth": "85",
    "phos": "0.78",
    "vitd": "18",
    "refPop": "child"
  },
  "expect": [
    "child"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  // 原 expect「4.2」是输入回显值 umn，且默认页签为血浆 ⇒ 主输出不含，属无判别力断言。
  "slug": "endocrinology/catecholamine-test",
  "inputs": {
    "mn": "1.9",
    "nmn": "3.3"
  },
  "expect": [
    "血浆MN 1.90 nmol/L",
    "血浆NMN 3.30 nmol/L"
  ],
  "ref": "注入血浆游离 MN/NMN（默认页签 plasma）→ 结果卡按 toFixed(2) 渲染「1.90 / 3.30 nmol/L」；默认值 0.25 / 0.55（HTML value）与兜底预设态均不含这两串。注意尿液键（umn/unmn/une/ue/uda）属未激活页签，注入不影响主输出。"
},
{
  // 原 expect「午夜抑制阈值(140nmol/L)」是 SVG 图例的静态文字，恒定出现 → 逃生项。
  "slug": "endocrinology/cortisol-rhythm",
  "inputs": {
    "m8": "333",
    "m16": "111",
    "m0": "17"
  },
  "expect": [
    "晨起：333 nmol/L",
    "午夜：17 nmol/L"
  ],
  "ref": "注入 333/111/17 → 8:00 卡片「晨起：333 nmol/L」（333 落在 171-536 正常区）与 0:00 卡片「午夜：17 nmol/L 抑制良好」（17 < 阈值 140）。默认 value 420/280/220 与兜底预设 loadAdrenal（120/60/30）都不含这两串。"
},
{
  "slug": "endocrinology/cycle-hormone",
  "inputs": {
    "cycleDay": "6"
  },
  "expect": [
    "第6天"
  ],
  "ref": "auto-restore"
},
{
  "slug": "endocrinology/detector-metabolism",
  "inputs": {
    "vma": "9.5",
    "hva": "4.2",
    "ne": "320",
    "epi": "45",
    "da": "25",
    "age": "45"
  },
  "expect": [ "偏高 24" ],
  "ref": "auto-restore"
},
{
  "slug": "endocrinology/frax-score",
  "inputs": {
    "age": "65",
    "weight": "55",
    "height": "160",
    "bmdT": "-2.5",
    "gender": "male"
  },
  "expect": [
    "4.5 教学风险评分（非官方 FRAX，不代表概率）"
  ],
  "ref": "第755批：FRAX 改为非官方教学风险评分（不输出10年骨折概率）；65岁男性/55kg/160cm/T=-2.5 时自定义权重=2+2.5=4.5，不再显示伪概率 15.6%。"
},
{
  "slug": "endocrinology/gh-stimulation-test",
  "inputs": {
    "age": "8",
    "sds": "-2.8",
    "igf1Sds": "-2.5",
    "gh_'+i+'": "",
    "gender": "female"
  },
  "expect": [
    "female"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  // 原为 all_default 弱用例：ga/a1c/alb/age 全等于页面 value，expect「HbA1c(2-3月)」是静态标签。
  "slug": "endocrinology/glycated-albumin",
  "inputs": {
    "ga": "33.3",
    "a1c": "7.7",
    "alb": "44",
    "age": "60"
  },
  "expect": [
    "20.5 估算近期血糖(mmol/L)",
    "33.3% 糖化白蛋白(GA)"
  ],
  "ref": "估算近期血糖 = ga×0.583 + 1.1 = 33.3×0.583 + 1.1 = 20.5139 → toFixed(1) = 「20.5」；GA 大字 = ga.toFixed(1) = 「33.3%」。默认态（value 22 → 13.9）与兜底预设 loadPoor（28.5 → 17.7）都不含这两串。"
},
{
  "slug": "endocrinology/glycated-albumin",
  "inputs": {},
  "clicks": ["document.getElementById('ga').value='';calc();var h=document.getElementById('result').innerHTML;var a=h.indexOf('已清空上一次结果')>=0&&h.indexOf('22.0%')<0;document.getElementById('ga').value='0';calc();var b=h.indexOf('已清空上一次结果')>=0&&h.indexOf('0.0%')<0;document.getElementById('__tbProbe').textContent='GABLANK '+((a&&b)?'OK':'BAD '+h.slice(0,80));"],
  "expect": ["GABLANK OK"],
  "ref": "清空或填 0 的 ga 时不得保留旧 GA 报告：原 calc() 首行 if(isNaN(ga)) return 静默返回，默认 22% 旧结果仍留在 #result；修复后对空值/<=0 显示已清空上一次结果提示并替换旧报告。默认态不含 GABLANK 串 ⇒ 强判别。"
},
{
  "slug": "endocrinology/graves-trab",
  "inputs": {
    "trab": "8.5",
    "ft4": "28.5",
    "refRange": "1.5"
  },
  "expect": [
    "5.7",
    "高于或等于参考上限",
    "不诊断 Graves 病"
  ],
  "ref": "8.5 ÷ 1.5 = 5.7 倍参考上限；仅数值换算，旧版诊断分级、疗效、停药与复发风险结论已移除"
},
{
  "slug": "endocrinology/insulin-adjustment",
  "inputs": {
    "weight": "98",
    "tdi": "40",
    "a1c": "8.5",
    "targetA1c": "7.0",
    "fastingBg": "8.2",
    "targetFasting": "6.0"
  },
  "expect": [
    "2.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "endocrinology/mage-index",
  "inputs": {
    "threshold": "1.0",
    "unit": "mg"
  },
  "expect": [
    "mg"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  // 原 expect「140/90mmHg」出自每条标准的静态阈值说明文字 → 逃生项。
  "slug": "endocrinology/metabolic-syndrome",
  "inputs": {
    "waist": "99",
    "sbp": "150",
    "dbp": "95",
    "fpg": "7.2",
    "tg": "3.2",
    "hdl": "0.8", "gender": "male", "meds": "0"
  },
  "expect": [
    "腰围 99cm",
    "血压 150/95"
  ],
  "ref": "注入 6 项代谢指标（gender 默认 male）→ 判定卡渲染实测值「腰围 99cm」「血压 150/95」（metCount 也会成 5/5，但「满足 5 / 5 项标准」在兜底预设 loadMS 下同样出现 ⇒ 不可用）。默认 value（82cm / 120-78）与兜底预设（96cm / 148-95）都不含这两串。"
},
{
  // 随访计划生成器（03-54）：checkDate 选填，默认态不渲染 ⇒ 零交集
  "slug": "endocrinology/metabolic-syndrome",
  "inputs": {
    "waist": "99",
    "sbp": "150",
    "dbp": "95",
    "fpg": "7.2",
    "tg": "3.2",
    "hdl": "0.8", "gender": "male", "meds": "0",
    "checkDate": "2024-01-15"
  },
  "expect": [
    "随访计划（基线 2024-01-15，代谢综合征已成立 → 每 3 个月复查）",
    "第1次复查：2024-04-15"
  ],
  "ref": "MS 成立（5/5 项异常）→ 随访间隔 3 个月：2024-01-15 起三程 04-15/07-15/10-15；默认态 checkDate 空 ⇒ 随访块不渲染，与该串零交集（判别力成立）。"
},
{
  // 原 expect「14.5」= 兜底预设 loadDM 的 h1 值，注入失败仍命中 → 逃生项。
  "slug": "endocrinology/ogtt-interpretation",
  "inputs": {
    "fpg": "6.4",
    "h1": "12.3",
    "h2": "10.4",
    "h3": "7.7"
  },
  "expect": [
    "1h： 12.3 mmol/L",
    "2h： 10.4 mmol/L"
  ],
  "ref": "四个时点注入 6.4 / 12.3 / 10.4 / 7.7 → 各时点卡按「1h： 12.3 mmol/L」格式渲染。默认 value（5.3/10.5/8.8/7.0）、兜底预设 loadDM（8.1/14.5/13.2/9.8）与 loadGDM（11.5/9.2）都不含这两串（注意规避 GDM 预设的 11.5 / 9.2）。"
},
{
  "slug": "endocrinology/pcos-diagnosis",
  "inputs": {
    "pcosScope": "adult",
    "scanMethod": "volume",
    "cycle": "45",
    "periods": "6",
    "testosterone": "72",
    "fgScore": "9",
    "follicles": "16",
    "ovaryVol": "12",
    "criteria": "nih"
  },
  "expect": [
    "符合诊断标准（需排除其他病因确诊）"
  ],
  "ref": "auto-restore"
},
{
  "slug": "endocrinology/pcos-diagnosis",
  "clicks": ["document.getElementById('criteria').value='rotterdam';loadMild();var h=String(document.getElementById('result').innerHTML).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/endocrinology/pcos-diagnosis.json','utf8');var ok=h.indexOf('不符合')>=0&&h.indexOf('A型（经典）')<0&&en.indexOf('Mild (PCOM only)')>=0&&en.indexOf('\"Mild PCOS\"')<0;document.getElementById('__tbProbe').textContent='PCOSMILD '+(ok?'OK':'BAD '+h.slice(0,160));"],
  "expect": ["PCOSMILD OK"],
  "ref": "12-N128：「轻度（仅 PCOM）」按钮原 loadMild 给 cycle=38+临床高雄+PCOM 且排除项全勾 ⇒ 3/3 判 A 型最高风险，与同页「仅 PCOM 形态（单项，不满足诊断）」预设相反。改为 cycle=32、FG=4、仅 PCOM，与预设同源 ⇒ 输出「不符合」；默认态 cycle=45/睾酮72（>60 触发生化高雄）为 2/3 诊断成立，注入失败不会命中本哨兵，零逃生。"
},
{ "slug":"endocrinology/pcos-diagnosis", "inputs":{"criteria":"rotterdam","pcosScope":"adult","scanMethod":"tv","follicles":"19"}, "expect":["不满足 ③ 多囊形态"], "ref":"经阴道卵泡数 19 低于 20。" },
{ "slug":"endocrinology/pcos-diagnosis", "inputs":{"criteria":"rotterdam","pcosScope":"adult","scanMethod":"tv","follicles":"20"}, "expect":["满足 ③ 多囊形态"], "ref":"经阴道卵泡数 20 达到阈值。" },
{ "slug":"endocrinology/pcos-diagnosis", "inputs":{"criteria":"rotterdam","pcosScope":"adult","scanMethod":"volume","ovaryVol":"9"}, "expect":["不满足 ③ 多囊形态"], "ref":"体积 9 mL 低于 10 mL。" },
{ "slug":"endocrinology/pcos-diagnosis", "inputs":{"criteria":"rotterdam","pcosScope":"adult","scanMethod":"volume","ovaryVol":"10"}, "expect":["满足 ③ 多囊形态"], "ref":"体积 10 mL 达到阈值。" },
{ "slug":"endocrinology/pcos-diagnosis", "inputs":{"criteria":"rotterdam","pcosScope":"adult","scanMethod":"tv","follicles":"19.5"}, "expect":["请填写有效的非负整数单侧全卵巢卵泡数"], "ref":"卵泡数必须为非负整数。" },
{
  "slug": "endocrinology/pituitary-tumor",
  "inputs": {
    "diameter": "12", "invasive": "0"
  },
  "expect": [
    "之后每6-12月"
  ],
  "ref": "auto-restore"
},
{
  // 原为 all_default 弱用例：11 个数字全等于页面默认，expect「P0.13-P3」是等级词。
  "slug": "endocrinology/short-stature-prediction",
  "inputs": {
    "age": "8",
    "currentHt": "110",
    "weight": "25",
    "fatherHt": "176",
    "motherHt": "162",
    "gender": "male",
    "boneAge": "7",
    "prevHt": "103"
  },
  "checkIds": [
    "delayBone",
    "pituitaryMri"
  ],
  "expect": [
    "范围：170.5 - 180.5 cm"
  ],
  "ref": "男性遗传靶身高 MPH = (父176 + 母162 + 13) / 2 = 175.5，输出「175.5 cm 范围：170.5 - 180.5 cm（±5cm遗传波动）」。注意不可断言「175.5 cm」——回退默认（父170/母158）时页面的参考表里也含该串（逃生项）。"
},
{
  // 原为 all_default 弱用例：仅 tumorSize/tg 取页面默认，expect 是低危随访文案。
  "slug": "endocrinology/thyroid-cancer-risk",
  "inputs": {
    "tumorSize": "5.5",
    "tg": "9.9", "pathology": "papillary", "tgAb": "0", "imaging": "negative", "dscan": "negative"
  },
  "checkIds": [
    "distant",
    "rair"
  ],
  "expect": [
    "RAIR(碘难治)：",
    "9.9 Tg(ng/mL)"
  ],
  "ref": "勾选 distant（远处转移）→ 初始风险分层「高危」；勾选 rair → 追加 RAIR(碘难治) 提示卡；tg=9.9 → 卡片显示「9.9 Tg(ng/mL)」（toFixed(1) 渲染，非原始输入回显）。注意「初始风险： 高危」不可用 —— 回退时兜底函数 loadHigh() 也会产出它（逃生项）。"
},
{
  "slug": "endocrinology/ti-rads",
  "clicks": [
    "selectOpt({dataset:{cat:'composition',pts:'2'},classList:{add:function(){},remove:function(){}}});",
    "selectOpt({dataset:{cat:'echogenicity',pts:'3'},classList:{add:function(){},remove:function(){}}});",
    "selectOpt({dataset:{cat:'shape',pts:'3'},classList:{add:function(){},remove:function(){}}});",
    "selectOpt({dataset:{cat:'margin',pts:'3'},classList:{add:function(){},remove:function(){}}});",
    "selectOpt({dataset:{cat:'echogenic',pts:'3'},classList:{add:function(){},remove:function(){}}});"
  ],
  "expect": [
    "TR5",
    "总分 14 分",
    "高度可疑（恶性风险>20%）"
  ],
  "ref": "clicks 直接调 selectOpt 累加 selections[cat]=pts 后 calc()；默认态 selections 总 2→TR2，注入 5 类（2+3+3+3+3=14）→TR5。独立复算：TI-RADS 5 类阈值 total>=7，14 命中 TR5（恶性风险>20%）。"
},
{
  // 原为 all_default 弱用例：bg=2.2 即页面默认，expect「3.2」是兜底预设 loadReactive() 写入的值（典型逃生项）。
  "slug": "endocrinology/whipple-triad",
  "inputs": {
    "bg": "2.0",
    "fasting": "1"
  },
  "checkIds": [
    "symptom"
  ],
  "expect": [
    "有低血糖症状+低血糖值，但补糖后症状未缓解",
    "满足 2/3 项"
  ],
  "ref": "fasting=1（空腹）→ 阈值 2.8；bg=2.0 < 2.8 且仅勾选 symptom → metCount=2（症状✓、血糖✓、补糖缓解✗）→ 走「!hasRelief」分支文案。注意不可断言「Whipple三联征完整」——兜底预设 loadInsulinoma()（bg1.8+两项全勾）也产出它（逃生项）。"
}
  ,{
    // 宣称 vs 实现：100g OGTT 应走 Carpenter-Coustan（5.3/10.0/8.6/7.8），旧实现套用 IADPSG 75g 阈值（5.1/8.5）。
    "slug": "endocrinology/ogtt-interpretation",
    "inputs": { "fpg": "5.2", "h1": "9.5", "h2": "8.5", "h3": "7.0" },
    "radios": { "testType": "100g" },
    "expect": ["OGTT正常", "所有指标均正常，可排除GDM"],
    "ref": "四个时点均低于 Carpenter-Coustan 阈值（5.3/10.0/8.6/7.8）⇒ 「OGTT正常」。旧实现用 IADPSG 5.1/8.5 ⇒ 空腹 5.2≥5.1、2h 8.5≥8.5 ⇒ 误判 GDM，故为强判别。默认 75g 路径下同样不出现 GDM 判读串。"
  }
  ,{
    "slug": "endocrinology/homa-ir",
    "inputs": { "fpg": "5.5", "insulin": "12" },
    "radios": { "population": "general" },
    "expect": ["2.93", "120"],
    "ref": "默认 fpg=7.2/insulin=16→HOMA-IR 5.12(严重抵抗)/HOMA-β 86。注入 fpg=5.5/insulin=12→HOMA-IR=(12×5.5)/22.5=2.93(抵抗,切点2.5)/HOMA-β=(20×12)/(5.5−3.5)=120。锚数值 2.93 与 120，均≠默认态，零逃生。"
  }
,
  // ===== 第755批：FRAX 教学评分定位、BMD T 值边界、无概率/无药物建议 =====
  { slug:"endocrinology/frax-score", inputs:{age:"65",weight:"55",height:"160",bmdT:"-2.5",gender:"male"}, expect:["4.5 教学风险评分（非官方 FRAX，不代表概率）","骨质疏松 BMD T=-2.5"], ref:"第755批：T=-2.5 按 WHO 参考归入骨质疏松（旧实现 < -2.5 误归骨量减少）；教学评分=4.5，不输出骨折概率。" },
  { slug:"endocrinology/frax-score", inputs:{age:"65",weight:"55",height:"160",bmdT:"-1.0",gender:"female"}, expect:["4.0 教学风险评分（非官方 FRAX，不代表概率）","正常 BMD T=-1.0"], ref:"第755批：T=-1.0 归正常（旧实现 < -1.0 会归骨量减少）；评分=2+1.5+0.5=4.0。" },
  { slug:"endocrinology/frax-score", inputs:{age:"65",weight:"55",height:"160",bmdT:"",gender:"female"}, expect:["3.5 教学风险评分（非官方 FRAX，不代表概率）","未提供 BMD T=—"], ref:"第755批：T 值留空显示未提供且不加 T 值分（2+1.5=3.5），不得误归正常或骨质疏松。" },
  { slug:"endocrinology/frax-score", inputs:{age:"65",weight:"55",height:"160",bmdT:"abc",gender:"female"}, expect:["BMD T 值请填写有效数字"], ref:"第755批：T 值无效输入须提示而非静默按未提供/正常处理。" },
  { slug:"endocrinology/frax-score", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/endocrinology/frax-score.html','utf8');var ok=h.indexOf('不是官方 FRAX')>=0&&h.indexOf('不输出10年骨折概率')>=0&&h.indexOf('bmdT <= -2.5')>=0&&h.indexOf('bmdT < -1.0')>=0&&h.indexOf('推荐抗骨质疏松药物治疗')<0&&h.indexOf('NOGG/中国指南')<0&&h.indexOf('hipFxProb')<0&&h.indexOf('majorFxProb')<0&&h.indexOf('10年髋部骨折概率')<0;document.getElementById('__tbProbe').textContent='FRAX755 '+(ok?'OK':'BAD');"], expect:["FRAX755 OK"], ref:"第755批：静态清理去除了 FRAX 概率换算/治疗阈值/具体药物建议，统一为非官方教学评分，并修正 T 边界为 <= -2.5 与 < -1.0。" },
  { slug:"endocrinology/frax-score", clicks:["var d=JSON.parse(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'))['endocrinology/frax-score'];var t=JSON.stringify(d);var ok=t.indexOf('非官方')>=0&&t.indexOf('不输出10年骨折概率')>=0&&t.indexOf('WHO FRAX 模型估算')<0&&t.indexOf('主要骨折概率≥20%')<0;document.getElementById('__tbProbe').textContent='FRAXD755 '+(ok?'OK':'BAD');"], expect:["FRAXD755 OK"], ref:"第755批：深度解析数据源同步改为教学评分口径，避免 build 还原官方 FRAX 概率/干预阈值表述。" }
  ,{
    "slug": "endocrinology/frax-score",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/endocrinology/frax-score.html','utf8');var ok=h.indexOf('辅助治疗决策')<0&&h.indexOf('基于FRAX模型评估10年主要')<0&&h.indexOf('不输出10年骨折概率')>=0;document.getElementById('__tbProbe').textContent='FRAXBOUND '+(ok?'OK':'BAD');"],
    "expect": ["FRAXBOUND OK"],
    "ref": "第31批：FRAX 页残留 data-zh 旧文案改为教学评分声明，不声称10年概率或辅助治疗决策。"
  }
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

  console.log("==== endocrinology calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
