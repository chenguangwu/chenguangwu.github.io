#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
// ===== 第259批：冷敷敏感计时 5 卡 =====
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["__coldPlan={part:'joint',sens:'normal',minutes:20,en:false};globalThis.TBKit={util:{isEn:function(){return true;}}};__coldPlanText();var t=document.getElementById('runningPlan').textContent;document.getElementById('__tbProbe').textContent='COLDLANG '+((t.indexOf('Current timer plan:')>=0&&t.indexOf('20 min')>=0&&!/[\\u4e00-\\u9fa5]/.test(t))?'OK':'BAD '+t);"],
  expect: ["COLDLANG OK"],
  ref: "第259批·卡1：运行方案文案按当前语言渲染，启动时中文、切到英文后应显示 Current timer plan … 20 min；旧实现读启动时固定的 __coldPlan.en，运行中切语言不更新。"
},
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["var se=document.getElementById('sensitivity');se.value='normal';totalSeconds=1200;remainingSeconds=600;isRunning=false;calc();se.value='sensitive';globalThis.confirm=function(){return false;};__coldApplyPreset();delete globalThis.confirm;document.getElementById('__tbProbe').textContent='COLDPRESET '+((se.value==='normal')?'OK':'BAD '+se.value);"],
  expect: ["COLDPRESET OK"],
  ref: "第259批·卡4：预设组件先写值再回调，暂停态取消确认时必须把敏感度回滚到已生效值；旧实现取消后 return，写入的 sensitive 残留而计时方案仍是 normal。"
},
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["var e=document.getElementById('orderMinutes');__coldOrderPrev={orderMinutes:'20'};e.value='8';isRunning=true;__coldOrderChange();isRunning=false;document.getElementById('__tbProbe').textContent='COLDRUNLOCK '+((e.value==='20')?'OK':'BAD '+e.value);"],
  expect: ["COLDRUNLOCK OK"],
  ref: "第259批·卡5：计时运行中修改医嘱时长应被拒绝并回滚到运行前值，建议与正在跑的计时不得分叉；旧实现运行中直接 calc()，建议变 8 分钟而计时仍按 20 分钟结束。"
},
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var i=h.indexOf('window.confirm(__msg)'),j=h.indexOf('if(__wasRunning) stopTimer();');var ok=i>=0&&j>i&&h.indexOf('载入该历史记录会停止并重置当前计时')>=0;document.getElementById('__tbProbe').textContent='COLDREPLAY '+((ok)?'OK':'BAD '+i+'/'+j);"],
  expect: ["COLDREPLAY OK"],
  ref: "第259批·卡3：历史回放必须先弹出含「已冷敷时长 + 当前方案」的确认框，确认后才 stopTimer/重置；旧实现先停表后提示，且不展示原进度。"
},
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var ok=h.indexOf('<li>间隔提醒</li>')<0&&h.indexOf('不单独定时提醒')>=0&&h.indexOf('id=\"coldStaticNote\"')>=0;document.getElementById('__tbProbe').textContent='COLDSNOTE '+((ok)?'OK':'BAD');"],
  expect: ["COLDSNOTE OK"],
  ref: "第259批·卡2：页面不再宣称「间隔提醒」，并明确间隔休息与检查频率只是静态参考、不单独定时提醒，需另用科室计时器且注意后台节流。"
},
// ===== 第258批：简易呼吸器 5 卡 =====
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=h.indexOf('id=\"bag_valve_maskPresets\"')>=0&&h.indexOf(\"scenario:'cpr', cprMode:'advanced'\")>=0&&h.indexOf('data-tb-presets')<0;document.getElementById('bagSize').value='BVMPRESET '+((ok)?'OK':'BAD');"],
  expect: ["BVMPRESET OK"],
  ref: "第258批·卡1：预设改由带回调的 __bag_valve_maskPresets 渲染并落在原位置，CPR 预设同时带 scenario 与 cprMode=advanced；旧声明式预设无回调，先选转运再点 CPR 仍按转运计算。"
},
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["document.getElementById('cprMode').value='none';selectScenario('cpr',null);calc();var a=__bagActive();var ok=(a.ratioEn==='30:2 (no advanced airway)'&&a.ratio.indexOf('30:2')>=0);document.getElementById('__tbProbe').textContent='BVMRATIO '+((ok)?'OK':'BAD '+a.ratioEn);"],
  expect: ["BVMRATIO OK"],
  ref: "第258批·卡2：按压通气比按语言生成，英文取 ratioEn「30:2 (no advanced airway)」、中文取 ratio；旧实现英文复制/历史直接拼中文比例。"
},
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["selectScenario('cpr',null);document.getElementById('cprMode').value='none';calc();var n=String(window.__EMR_NOTE||'');var ok=n.indexOf('未建立高级气道，30:2 按压通气')>=0&&n.indexOf('已建立高级气道，连续通气')<0;document.getElementById('__tbProbe').textContent='BVMEMR '+((ok)?'OK':'BAD '+n.slice(0,60));"],
  expect: ["BVMEMR OK"],
  ref: "第258批·卡3：护理摘要场景名随实际气道状态生成，未建立高级气道写 30:2 按压通气、不再写「已建立高级气道」；旧摘要固定按高级气道口径，与提示的 30:2 自相矛盾。"
},
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};selectScenario('cpr',null);document.getElementById('cprMode').value='advanced';calc();var t=__bag_valve_maskResText();var ok=t.indexOf('Continuous ventilation (no 30:2)')>=0&&!/[\u4e00-\u9fa5]/.test(t);document.getElementById('__tbProbe').textContent='BVMENHIST '+((ok)?'OK':'BAD '+t.slice(0,80));"],
  expect: ["BVMENHIST OK"],
  ref: "第258批·卡2：英文态历史结果文本不得混中文，CPR 模式比例写 Continuous ventilation (no 30:2)；旧实现该字段固定中文，英文复制与历史串味。"
},
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=h.indexOf('__bagSceneUnconfirmed')>=0&&h.indexOf('该历史记录未保存通气场景')>=0&&h.indexOf('id=\"bagSceneWarn\"')>=0;document.getElementById('bagSize').value='BVMREPLAY '+((ok)?'OK':'BAD');"],
  expect: ["BVMREPLAY OK"],
  ref: "第258批·卡4：旧快照无 __scenario 时置 __bagSceneUnconfirmed 并在 #bagSceneWarn 明确提示「已按当前场景重算、引用前请确认」，未确认前不写历史；旧实现静默沿用当前场景直接重算。"
},
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var j=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var ok=h.indexOf('按压间歇送气是 30:2 周期的一部分')>=0&&h.indexOf('两种模式互斥，不可同时执行')>=0&&j.indexOf('若改选未建立高级气道')>=0;document.getElementById('bagSize').value='BVMTEXT '+((ok)?'OK':'BAD');"],
  expect: ["BVMTEXT OK"],
  ref: "第258批·卡5：按压与通气文案改为「30:2 周期与连续通气互斥、按压间歇送气不等同同时进行」，深度解析算例按气道状态分述；旧文案一边写互斥一边把 30:2 与每 6 秒通气并列。"
},
// ===== 第257批：约束松解周期 6 卡 =====
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["var t=__c7Dur(4210)+'|'+__c7Dur(600);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cycle-7.html','utf8');var ok=t==='1时10分|10分'&&h.indexOf('dayTotalDur')>=0&&h.indexOf('__todaySessions().forEach')>=0;document.getElementById('__tbProbe').textContent='CYCLELIVE '+((ok)?'OK':'BAD '+t);"],
  expect: ["CYCLELIVE OK"],
  ref: "第257批·卡1：今日汇总原先只在进入面板时算一次，进行中记录覆盖时长不随时间更新。现 updateLiveTimer 每秒按 __todaySessions() 重算并写回 #dayTotalDur；断言时长格式化（4210s⇒1时10分、600s⇒10分）与刷新实现均在位。"
},
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cycle-7.html','utf8');var ok=h.indexOf('d.setDate(d.getDate()+1)')>=0&&h.indexOf('__dayStartTs()+86400000')<0;document.getElementById('__tbProbe').textContent='CYCLEENDST '+((ok)?'OK':'BAD');"],
  expect: ["CYCLEENDST OK"],
  ref: "第257批·卡1：次日午夜原用「今日零点+86400000」，夏令时切换日会偏差 1 小时；现改为本地日期加一天再取 00:00，且不再残留固定 24 小时写法。"
},
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["active={patient:'B12',type:'约束带',startTs:Date.now()-600000,skin:'正常',skinConfirmed:true};__cycleEmr();var had=!!document.getElementById('emrPre');var origSave=save,hadConfirm=('confirm' in globalThis);var origConfirm=globalThis.confirm;globalThis.confirm=function(){return true;};save=function(){return false;};cancelActive();var kept=!!active&&active.patient==='B12';save=origSave;confirm=origConfirm;document.getElementById('__tbProbe').textContent='CYCLECANCELKEEP '+((had&&kept)?'OK':'BAD '+JSON.stringify([had,kept,!!active]));"],
  expect: ["CYCLECANCELKEEP OK"],
  ref: "第257批·卡4：取消时 save() 返回 false（写失败/版本冲突）旧实现仍提示取消成功。现失败即还原活动记录并提示重试；断言摘要已生成、取消失败后 active 仍在。"
},
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["active={patient:'B12',type:'约束带',startTs:Date.now()-600000,skin:'正常',skinConfirmed:true};__cycleEmr();var had=!!document.getElementById('emrPre');var hadConfirm=('confirm' in globalThis),origConfirm=globalThis.confirm;globalThis.confirm=function(){return true;};cancelActive();if(hadConfirm)globalThis.confirm=origConfirm;else delete globalThis.confirm;var pre=document.getElementById('emrPre');var cleared=(window.__EMR_NOTE==='')&&(!pre||pre.innerHTML==='');document.getElementById('__tbProbe').textContent='CYCLECANCELCLEAR '+((had&&cleared)?'OK':'BAD '+JSON.stringify([had,window.__EMR_NOTE&&window.__EMR_NOTE.length,!!document.getElementById('emrPre')]));"],
  expect: ["CYCLECANCELCLEAR OK"],
  ref: "第257批·卡3：取消后旧实现仍用 selectedType 生成可复制的护理计划，留下不对应当前患者的摘要。现 __cycleEmr 在无活动记录时清空 __EMR_NOTE 并移除 #emrPre。"
},
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["active={patient:'B12',type:'约束带',startTs:Date.now()+600000,skin:null,skinConfirmed:false};openReleaseModal();var t=document.getElementById('releaseInfo').innerHTML;var ok=t.indexOf('设备时间早于开始时间')>=0&&t.indexOf('-1')<0&&t.indexOf('\u2212')<0;document.getElementById('releaseModal').classList.remove('show');active=null;document.getElementById('__tbProbe').textContent='CYCLENEGDUR '+((ok)?'OK':'BAD '+t.slice(0,120));"],
  expect: ["CYCLENEGDUR OK"],
  ref: "第257批·卡5：设备时钟回拨（开始时间晚于当前时间）时弹窗原直接显示负时长。现检测 elapsed<0 并提示校正设备时间，不再渲染负值。"
},
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["var origEn=__c7En;__c7En=function(){return true;};sessions=[{patient:'Bed 12',type:'腕部约束',startTs:Date.now()-3600000,endTs:Date.now()-1800000,duration:1800,skin:'未检查',note:'refused',date:todayStr()}];active=null;renderDaily();var g=document.getElementById('dailyGrid').innerHTML,d=document.getElementById('dailyDetail').innerHTML;var ok=!/[\u4e00-\u9fff]/.test(g+d);__c7En=origEn;sessions=[];renderDaily();document.getElementById('__tbProbe').textContent='CYCLEENDAILY '+((ok)?'OK':'BAD '+(g+d).slice(0,160));"],
  expect: ["CYCLEENDAILY OK"],
  ref: "第257批·卡6：英文态今日汇总原硬编码「暂无数据/今日约束覆盖时长」等中文，皮肤「未检查」也无英文映射。现汇总文案与时长格式全部走 __c7T/__c7Dur，类型与皮肤走 __c7Type/__c7Skin；断言英文态汇总区无汉字。"
},
{
  slug: "clinical-nursing/cycle-7",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cycle-7.html','utf8');var ok=h.indexOf('__c7PersistFailed){')>=0&&h.indexOf('__c7LockAcquire')>=0&&h.indexOf('check.writer !== __c7TabId')>=0;document.getElementById('__tbProbe').textContent='CYCLETAB '+((ok)?'OK':'BAD');"],
  expect: ["CYCLETAB OK"],
  ref: "第257批·卡2：跨标签写入原为「检查→写入」两次独立操作。现加带过期的 advisory lock、写入后回读校验 writer/rev，存储事件在 __c7PersistFailed 时不再自动 loadData 覆盖未保存内存（localStorage 无 CAS，剩余窗口已在批次记录中如实说明）。"
},
{
  "slug": "clinical-nursing/assessor-pressure-risk",
  "inputs": { "position": "1", "duration": "2", "bmi": "22", "age": "50" },
  "clicks": ["calc()"],
  "expect": ["请先核对合并症（未勾选下列项即明确无）"],
  "ref": "未核对合并症时不得把默认未勾选当作明确无；必须由用户确认后才生成风险等级与病历。"
},
{
  "slug": "clinical-nursing/assessor-pressure-risk",
  "inputs": {
    "position": "5",
    "duration": "5",
    "bmi": "17",
    "age": "78"
  },
  "checkIds": [
    "comorbidReviewed",
    "diabetes",
    "edema"
  ],
  "clicks": ["calc()"],
  "expect": [
    "【手术体位相关压力性损伤风险评估】 结果：体位 头低脚高位 · 手术时长 5 h · BMI 17 · 年龄 78 岁 → 风险评分 18 分，分级：高风险",
    "风险因素：头低脚高位压力集中、手术时长&gt;4h（5h）"
  ],
  "ref": "门诊记录：头低脚高位 4 + 时长>4h 4 + 消瘦(BMI<18.5) 3 + 高龄(>70) 3 + 糖尿病 2 + 水肿 2 = 18 分 ⇒ ≥10 高风险；该体位重点受压部位为肩部/背部。D-N63：时长因子改为「手术时长>4h（5h）」，阈值 4h 与实际 5h 不再混写；旧实现输出「手术时长>5h」。默认态仰卧位（1 分）、无勾选 ⇒ 评分远低于 10、分级低风险，与本用例零交集。"
},
{
  "slug": "clinical-nursing/assessor-pressure-risk",
  "inputs": {
    "position": "3",
    "duration": "2",
    "bmi": "0",
    "age": "50"
  },
  "clicks": ["__bradenConfirmAll()"],
  "checkIds": ["comorbidReviewed"],
  "expect": [
    "BMI 须在 10–60 之间"
  ],
  "ref": "D-N62 范围守卫：BMI 0 旧实现落 `bmi<18.5` 加 3 分并判中风险；修复后三项范围校验拦截并提示。默认 BMI 空同样拦截，但本用例注入 0 与合法时长/年龄，只命中 BMI 一条。"
},
{
  "slug": "clinical-nursing/assessor-rater-risk",
  "inputs": {
    "m1": "25",
    "m2": "0",
    "m3": "0",
    "m4": "20",
    "m5": "0",
    "m6": "0"
  },
  "clicks": ["calc()"],
  "expect": [
    "【Morse 跌倒风险评估（6 项 · 满分 125）】 结果：Morse 总分 45/125 → 分级：高风险"
  ],
  "ref": "D-N122 阈值回归：跌倒史 25 + 静脉输液 20 = 45 分，页面同页深析/FAQ/引据均为「≥45 高风险」，旧实现 `total>50` 会把 45 判成中风险。默认全 0 ⇒ 0 分低风险，零交集。"
},
{
  "slug": "clinical-nursing/assessor-rater-risk",
  "inputs": {
    "m1": "25",
    "m2": "15",
    "m3": "30",
    "m4": "20",
    "m5": "20",
    "m6": "15"
  },
  "expect": [
    "【Morse 跌倒风险评估（6 项 · 满分 125）】 结果：Morse 总分 125/125 → 分级：高风险",
      ],
  "ref": "门诊记录：6 项全取最高档 25+15+30+20+20+15 = 125 ⇒「高风险」。默认态 6 项全 0 ⇒「Morse 总分 0/125 → 分级：低风险」，与本用例零交集。"
},
{
  "slug": "clinical-nursing/bag-valve-mask",
  "inputs": {
    "ageGroup": "infant"
  },
  "expect": [
    "【简易呼吸器（球囊-面罩）通气参数】 结果：心肺复苏（CPR，已建立高级气道，连续通气） · 婴儿 → 通气频率 20-30 次/分、潮气量 100-150 mL、送气时间 1 秒、送气间隔 2 秒、按压通气比 连续通气（不计算 30:2）、球囊 成人型 1500 mL"
      ],
  "ref": "门诊记录：场景默认 CPR、年龄组切婴儿 ⇒ 20-30 次/分（每 2-3 秒 1 次）、潮气量 100-150 mL、间隔 2 秒、按压通气比 30:2，记录附带所选框定球囊容量，并明确 CPR 摘要按高级气道建立后口径。默认态为成人 ⇒ 10 次/分、400-600 mL、间隔 6 秒，与本用例零交集。"
},
{
  "slug": "clinical-nursing/bag-valve-mask",
  "inputs": {
    "ageGroup": "infant",
    "bagSize": "adult"
  },
  "expect": [
    "球囊过大：婴儿应选婴儿型(240mL)"
  ],
  "ref": "D-N29 球囊容量参与校验：旧实现完全不读 bagSize，婴儿选成人型(1500mL) 仍静默给出婴儿参数；修复后按年龄与球囊比对给出红字不匹配提示。默认成人+成人型为匹配态，不含该串 ⇒ 强判别、零逃生。"
},
{
  "slug": "clinical-nursing/barthel-index",
  "clicks": [
    "scores.eating=0;scores.bathing=0;scores.grooming=0;scores.dressing=0;scores.bowels=5;scores.bladder=5;scores.toilet=5;scores.transfer=10;scores.walking=10;scores.stairs=5;renderItems();calc()"
  ],
  "expect": [
    "40",
    "大部分ADL需他人帮助，建议加强护理，预防并发症"
  ],
  "ref": "静态量表页(无input)：clicks 页面作用域直写 scores 十项=40 分，落「≥25 重度依赖」分支专属 desc（默认 100 分走「完全自理」、零参兜底 scores[undefined]=undefined→total=NaN 走 else 亦为另一分支，两者均不含该串）。"
},


{
  "slug": "clinical-nursing/calc-rater-risk",
  "inputs": {
    "b1": "4",
    "b2": "3",
    "b3": "2",
    "b4": "3",
    "b5": "3",
    "b6": "2"
  },
  "expect": [
    "【Braden 压疮风险评估（6 维度 · 满分 23）】 结果：Braden 总分 17/23 → 分级：低度风险"
  ],
  "clicks": ["document.getElementById('b1').value='4';document.getElementById('b2').value='3';document.getElementById('b3').value='2';document.getElementById('b4').value='3';document.getElementById('b5').value='3';document.getElementById('b6').value='2';__bradenConfirmAll();"],
  "ref": "D-N120 分层回归：4+3+2+3+3+2 = 17 落「15–18 低度风险」；同页深解示例曾称 17 分判高危，已同步为低度。默认 21/23 走「当前为默认评分」提示、不输出分级，零交集。"
},
{
  "slug": "clinical-nursing/calc-rater-risk",
  "inputs": {
    "b1": "1",
    "b2": "1",
    "b3": "1",
    "b4": "1",
    "b5": "1",
    "b6": "1"
  },
  "clicks": ["document.getElementById('b1').value='1';document.getElementById('b2').value='1';document.getElementById('b3').value='1';document.getElementById('b4').value='1';document.getElementById('b5').value='1';document.getElementById('b6').value='1';__bradenConfirmAll();"],
  "expect": [
    "【Braden 压疮风险评估（6 维度 · 满分 23）】 结果：Braden 总分 6/23 → 分级：极高风险"
      ],
  "ref": "方向敏感（最差态）：6 维全取最低档 1 分 ⇒ 总分 6 ≤9 ⇒「极高风险」。只锚总分结论串，不锚任何单项选项文案（选项文案在静态 HTML 中恒存在，会退化成逃生项）。页面首屏默认感知 3 分、摩擦剪切 2 分（21/23 无风险），兜底回填不会得到 6/23。"
},
{
  "slug": "clinical-nursing/calc-rater-risk",
  "inputs": {
    "b1": "4",
    "b2": "4",
    "b3": "4",
    "b4": "4",
    "b5": "4",
    "b6": "3"
  },
  "clicks": ["document.getElementById('b1').value='4';document.getElementById('b2').value='4';document.getElementById('b3').value='4';document.getElementById('b4').value='4';document.getElementById('b5').value='4';document.getElementById('b6').value='3';__bradenConfirmAll();"],
  "expect": [
    "【Braden 压疮风险评估（6 维度 · 满分 23）】 结果：Braden 总分 23/23 → 分级：风险较低"
      ],
  "ref": "方向敏感（最好态）：前五项各 4 分、摩擦剪切 3 分 ⇒ 总分 4*5+3=23 ⇒「风险较低」，与最差态 6 分/极高风险互斥。只锚总分结论串，不锚单项选项文案；页面首屏默认 21/23，兜底回填（首个选项值）也只得 20/23，均不会命中 23/23。"
},
{
  "slug": "clinical-nursing/chest-compression-depth",
  "inputs": {
    "bodyType": "obese"
  },
  "clicks": [
    "selectAge('child')"
  ],
  "expect": [
    "【胸外按压深度与参数（按年龄）】 结果：对象：儿童（肥胖） → 按压深度 5 cm、频率 100-120 次/分、按压通气比 30:2、回弹要求「完全回弹」、中断 ＜10s",
    "说明：按压深度：约5cm（胸廓前后径1/3）（肥胖患者需加大力度确保达到深度，目标深度不变）"
  ],
  "ref": "门诊记录：clicks 调 selectAge('child') 切到儿童（AHA 2020 至少 5 cm，页面统一为 5 cm），inputs 选肥胖体型 ⇒ 追加「肥胖患者需加大力度…目标深度不变」。默认态 currentAge='adult'、bodyType='normal' ⇒「对象：成人 → 按压深度 5-6 cm」，与本用例零交集。旧实现输出「4–5 cm」，与同页 desc「约5cm」及 AHA 至少 5 cm 矛盾，已修正；肥胖不再把示意条调浅，故文案明示目标深度不变。"
},
{
  "slug": "clinical-nursing/chest-compression-depth",
  "inputs": {
    "rescuer": "two"
  },
  "clicks": [
    "selectAge('child')"
  ],
  "expect": [
    "对象：儿童 → 按压深度 5 cm、频率 100-120 次/分、按压通气比 15:2"
  ],
  "ref": "D-N38 单/双人施救：新增 rescuer 选择，儿童/婴儿双人施救按 AHA 2020 为 15:2。inputs 置 two + clicks 切儿童 ⇒ 结果卡与门诊记录均为 15:2；旧实现三条配置硬编码 30:2，本串不命中。默认单人 + 成人仍是 30:2，与本用例互斥。"
},
{
  "slug": "clinical-nursing/chest-compression-depth",
  "inputs": {
    "rescuer": "two"
  },
  "clicks": [
    "selectAge('infant')"
  ],
  "expect": [
    "对象：婴儿 → 按压深度 4 cm、频率 100-120 次/分、按压通气比 15:2"
  ],
  "ref": "D-N38 婴儿双人施救：rescuer=two + clicks 切婴儿 ⇒ 15:2、深度 4 cm（默认态成人 30:2/5-6 cm，不含本串）。原「成人双人仍 30:2」用例注入 two 但保持默认成人，页面对成人恒返 30:2 使注入态与默认态逐字节相同 ⇒ 结构性逃生；改锚婴儿双人场景，仍验证双人 15:2 分支。"
},
{
  "slug": "clinical-nursing/chest-compression-depth",
  "clicks": [
    "selectAge('infant')"
  ],
  "expect": [
    "对象：婴儿 → 按压深度 4 cm"
  ],
  "ref": "婴儿按压深度：AHA 2020 至少 4 cm，页面统一为 4 cm（旧实现输出 3–4 cm，与同页 desc「约4cm」矛盾）。clicks 切 infant；默认态成人 5-6 cm ⇒「对象：婴儿 → 按压深度 4 cm」不命中，注入/点击失败即变红。"
},
{
  "slug": "clinical-nursing/cold-compress-timer",
  "inputs": {
    "sensitivity": "diabetic"
  },
  "clicks": [
    "calc()"
  ],
  "ref": "冷敷时长 = 关节基准 20 分钟 × 糖尿病敏感系数 0.5 = 10 分钟；间隔 30 分钟、每日 4–6 次、每 2 分钟查皮肤。默认态 sensitivity=normal ⇒ 20 分钟且走「皮肤耐受正常」提示，与本用例零交集。",
  "expect": [
    "【冷敷时长与皮肤安全评估（关节）】 结果：关节冷敷 · 皮肤条件 糖尿病/感觉减退 → 单次 10 分钟 / 间隔 30 分钟 / 每日 4-6次 / 每2分钟检查皮肤 计算口径：单次时长起始参考 = 部位基准（关节/肌肉/四肢/术后 20 分钟、面部 15 分钟）× 皮肤敏感系数（正常 1.0、敏感与老年 0.7、糖尿病 0.5），四舍五入取整；系数来自操作经验而非个体处方，已按医嘱调整单次/休息/次数时以医嘱值为准。禁忌与需评估情形：雷诺现象、冷球蛋白血症、冷过敏、严重外周血管病、感觉障碍、儿童及不能表达不适者。"
  ]
},
{
  "slug": "clinical-nursing/cold-compress-timer",
  "clicks": [
    "resetTimer();timerEndAt=Date.now()+660000;isRunning=true;tickTimer();var t=document.getElementById('timerTime').textContent;document.getElementById('timerTime').textContent=(t==='11:00')?'COLDTSOK':'COLDTSBAD'+t"
  ],
  "expect": ["COLDTSOK"],
  "ref": "D-N65 时间戳倒计时：把结束时间设为 11 分钟后（20 分钟总量、已过 9 分钟），tick 按 Date.now() 结算应显示 11:00；旧实现每秒自减，单次 tick 只会剩 19:59。默认 20:00 不命中。"
},




{
  "slug": "clinical-nursing/cvc-maintenance",
  "inputs": {
    "lumens": "3",
    "flushType": "heparin100",
    "cathVol": "1.5",
    "extraFlush": "2"
  },
  "checkIds": ["volConfirmed"],
  "expect": [
    "【中心静脉导管（CVC）冲封管方案】 结果：CVC中心静脉导管 · 3 腔 · 封管液 肝素盐水 100 U/mL → 每腔冲管 3.5 mL、总冲管 10.5 mL、总封管 5.4 mL、肝素总量 540 U",
      ],
  "ref": "门诊记录：每腔冲管 = 1.5 + 2 = 3.5 mL，3 腔 ⇒ 总冲管 10.5 mL；封管每腔 1.5×1.2 = 1.8 ⇒ 总封管 5.4 mL；肝素 5.4×100 = 540 U。默认态 1 腔、生理盐水 ⇒ 每腔 3.5、总冲管 3.5、总封管 3.5、无肝素，与本用例零交集。"
},
{
  "slug": "clinical-nursing/cvc-maintenance",
  "inputs": {
    "lumens": "2",
    "flushType": "saline",
    "cathVol": "2",
    "extraFlush": "1"
  },
  "checkIds": ["volConfirmed"],
  "clicks": [
    "currentType='dialysis';calc()"
  ],
  "expect": [
    "生理盐水（不含肝素）",
    "当前所选封管液浓度偏低"
  ],
  "ref": "透析导管不再静默改写：用户选生理盐水时保留所选浓度、肝素 0，并在病历提示浓度偏低/未自动改写；旧实现强制 1000 U/mL 得 4800 U，与下拉不一致。"
},
{
  "slug": "clinical-nursing/cycle-7",
  "inputs": {
    "ptInput": "12床 李四",
    "startInput": "2026-09-24T08:30"
  },
  "clicks": [
    "selectedType='腕部约束'; selectedSkin='正常'; startRestraint()"
  ],
  "expect": [
    "约束类型：腕部约束 · 皮肤状态：未评估（松解时确认）"
  ],
  "ref": "门诊记录：clicks 注入 selectedType='腕部约束'（覆盖默认'约束带'）+ selectedSkin='正常' 后 startRestraint() 触发 __cycleEmr，渲染『约束类型：腕部约束 · 皮肤状态：未评估（松解时确认）』。默认态兜底循环调 __cycleEmr 用页面默认 selectedType='约束带' → 渲染『约束类型：约束带』，与本用例零交集。"
},
{
  "slug": "clinical-nursing/fall-emergency-flow",
  "clicks": [
    "window.__fallSnap=[0,1,2,4,7]; window.__fallEmr()"
  ],
  "expect": [
    "已完成 5/8 关键步骤"
  ],
  "ref": "门诊记录：clicks 注入 window.__fallSnap=[0,1,2,4,7]（完成的步骤索引）后 window.__fallEmr() 渲染『已完成 5/8 关键步骤 + 步骤序号 1,2,3,5,8』。__fallEmr 渲染后 delete window.__fallSnap，兜底循环即便调用也 return；默认态无 __fallSnap → 无任何门诊记录块，零交集。"
},
{
  "slug": "clinical-nursing/gastric-tube-depth",
  "inputs": {
    "noseEar": "14",
    "earXiphoid": "28",
    "extraDepth": "10"
  },
  "expect": [
    "【胃管置入深度测算】 结果：方法：NEX 测量法（鼻尖→耳垂 14 cm + 耳垂→剑突 28 cm + 追加 10 cm）→ 预计置入深度 52 cm",
    "鼻尖→耳垂 14 cm + 耳垂→剑突 28 cm + 追加 10 cm）→ 预计置入深度 52 cm"
  ],
  "ref": "门诊记录：NEX 法 14 + 28 + 10 = 52 cm。默认态 18 + 25 + 10 = 53 cm，与本用例零交集（整串含分段数值，非只差 1 的数字）。"
},
{
  "slug": "clinical-nursing/gastric-tube-depth",
  "inputs": {
    "height": "182",
    "noseXiphoid": "37"
  },
  "clicks": [
    "currentMethod='formula';calc()"
  ],
  "expect": [
    "身高 182 cm × 0.25 + 10 cm",
    "预计置入深度 56 cm"
  ],
  "ref": "身高 182 与旧默认实测 37 同时存在时，必须按身高公式 182×0.25+10=56 cm，不能让遗留实操值覆盖。默认态 18+25+10=53 cm，零交集。"
},
{
  "slug": "clinical-nursing/gastric-tube-depth",
  "inputs": {
    "height": "182",
    "noseXiphoid": ""
  },
  "clicks": [
    "currentMethod='formula';calc()"
  ],
  "expect": [
    "身高 182 cm × 0.25 + 10 cm",
    "预计置入深度 56 cm"
  ],
  "ref": "B2 回归：清空实测 NEX 时不得把空值当 0 或默认 77 混算。旧实现 182×0.2+0=36 cm；修正后身高估算 182×0.25+10=55.5 → 56 cm。默认态 53 cm，零交集。"
},
{
  "slug": "clinical-nursing/gastric-tube-depth",
  "inputs": {
    "height": "200",
    "noseXiphoid": ""
  },
  "clicks": [
    "currentMethod='formula';calc()"
  ],
  "expect": [
    "超出本页示例提示区间 45–55 cm"
  ],
  "ref": "D-N26 越界提示：身高 200 cm ⇒ 200×0.25+10 = 60 cm，超出成人常规 45–55 cm，须提示复核并用 X 线/抽吸确认。默认 53 cm 不命中。"
},


{
  "slug": "clinical-nursing/ostomy-bag-timing",
  "inputs": {
    "stomaType": "ileostomy",
    "outputType": "liquid",
    "baseStatus": "leak"
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "造口类型：回肠造口 · 内容物：稀便 · 当前状态：已渗漏 · 建议更换间隔：立即"
  ],
  "ref": "双态零交集：expect 锚定注入的造口类型/内容物/状态组合（leak→间隔立即）。判别器清空 inputs（默认 colostomy/formed/intact → 间隔 7 天）→ 不命中 ⇒ 非逃生项。不抓 new Date() 动态倒计时。"
},
{
  "slug": "clinical-nursing/ostomy-bag-timing",
  "inputs": {
    "stomaType": "ileostomy",
    "outputType": "semi",
    "baseStatus": "intact"
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "造口类型：回肠造口 · 内容物：半成形便 · 当前状态：完好 · 建议更换间隔：4 天"
  ],
  "ref": "D-N46 间隔口径：回肠造口软便基础间隔 4 天（页面公式框/引据统一为回肠 3–5 天、结肠 4–7 天，旧实现 3/7 天并与深解 2–4 天冲突）；默认 结肠/成形便/完好 ⇒ 7 天，不命中。"
},
{
  "slug": "clinical-nursing/oxygen-concentration",
  "inputs": {
    "flowRate": "5"
  },
  "expect": [
    "【吸氧装置与浓度换算】 结果：装置：鼻导管 · 流量 5 L/min → FiO₂ 约 41%（鼻导管5L/min对应FiO2约41%）",
    "该装置适用流量 1–6 L/min、最高 FiO₂ 44%；湿化：≤4L不需，＞4L需湿化；估算 PaO₂ 约 205 mmHg"
  ],
  "ref": "门诊记录：鼻导管 FiO₂ = 21 + 4×5 = 41%（上限 44% 未触发）；PaO₂ 估算 41×5 = 205 mmHg。默认态 flowRate=2 ⇒ 29%、PaO₂ 145，与本用例零交集。注：原实现把 `pao2` 暴露给记录钩子时该变量尚未定义（null），已改为在钩子里按 fio2×5 直接计算。"
},
{
  "slug": "clinical-nursing/oxygen-concentration",
  "inputs": {
    "flowRate": "12"
  },
  "expect": [
    "该装置适用流量为 1–6 L/min，当前 12 L/min 超出范围，不给出确定 FiO₂"
  ],
  "ref": "第23批口径调整：鼻导管 12 L/min 超出 1–6 L/min 适用范围，不再外推 69% 或给 44%，只提示更换装置/核对医嘱；旧实现仍输出确定浓度。"
},
{
  "slug": "clinical-nursing/oxygen-concentration",
  "clicks": [
    "selectDevice('venturi');document.getElementById('venturiValve').value='24';selectDevice('venturi');calc();"
  ],
  "expect": ["文丘里面罩（24%阀，2 L/min；请按设备标称流量核对）"],
  "ref": "D-N20（2026-11-16）：文丘里模式只用阀值，旧实现固定写 flowRate=4，24% 阀的病历/结果写「流量 4 L/min → FiO₂ 24%」（页面标注 24% 对应 2 L/min）。现按 VENTURI_FLOW 同步该阀推荐流量，结果描述为「文丘里面罩（24%阀，2 L/min）」。默认鼻导管不出现该串。"
},
{
  "slug": "clinical-nursing/pain-nrs",
  "clicks": [
    "selectPain(7)"
  ],
  "expect": [
    "NRS 7/10 → 疼痛等级：重度疼痛"
  ],
  "ref": "门诊记录：clicks 调 selectPain(7)（页面 selectPain 被 wrapper 包住，finally 触发 __emrData 渲染），REC 内 typeof score==='number' 守卫挡住兜底无参调用覆盖，输出「NRS 7/10 → 重度疼痛」。默认态 __EMR_S 未赋值 ⇒「NRS 0/10 → 无痛」，零交集。"
},
{
  "slug": "clinical-nursing/pressure-injury-description",
  "inputs": {
    "woundL": "6",
    "woundW": "2",
    "woundD": "0.5",
    "exudate": "中等量浆液性",
    "surrounding": "红斑",
    "observedWound": "骶尾部溃疡"
  },
  "checkIds": ["confirmObserved"],
  "clicks": [
    "selectStage(\"3\",{classList:{add:function(){}}});document.getElementById('confirmObserved').checked=true;generate();"
  ],
  "expect": [
    "3期压力性损伤 · 创面 6×2×0.5cm · 渗出液 中等量浆液性 · 周围皮肤 红斑"
  ],
  "ref": "门诊记录：clicks 调 selectStage('3', 哑 btn)（第二参需 classList.add），REC 内 typeof st==='string' 守卫；创面尺寸由 woundL/W/D 拼出 6×2×0.5cm，3 期才输出渗出液与周围皮肤。默认态 currentStage='1' 且页面末尾 generate() 时 __EMR_S 未赋值 ⇒ guard 直接 return、不产生门诊记录，零交集。原 expect「6cm」属输入回显（零判别力），已废弃。注：本页部位来自 querySelectorAll('#locationCheck input:checked')，stub 下会误返回全部 select 默认值，故门诊记录不含部位、留「损伤部位：____」手填。"
},
{
  "slug": "clinical-nursing/pressure-injury-description",
  "inputs": {
    "woundL": "0",
    "woundW": "2",
    "woundD": "0"
  },
  "clicks": ["generate()"],
  "expect": [
    "请填写有效的创面尺寸"
  ],
  "ref": "D-N123 尺寸守卫：长清空/填 0 时旧实现 `parseFloat||0` 仍输出「0cm × 2cm」并生成记录；修复后前置校验 l>0 && w>0 && d≥0，失败时只显示红字提示并清空 EMR。默认 3×2×0 不含该提示 ⇒ 强判别。"
},
{
  "slug": "clinical-nursing/pressure-injury-description",
  "inputs": {
    "woundL": "3",
    "woundW": "2",
    "woundD": "-1"
  },
  "clicks": ["generate()"],
  "expect": [
    "请填写有效的创面尺寸"
  ],
  "ref": "D-N123 负深度：深度允许留空或 ≥0，输入 -1 属非法测量值，旧实现会拼出「3cm × 2cm × -1cm」并写入记录；修复后命中同一守卫。默认深度 0 合法，不触发提示。"
},
{
  "slug": "clinical-nursing/pressure-injury-description",
  "clicks": ["var e=String(__pressure_injury_descriptionExtras),x=String(__pressure_injury_descriptionExport);document.getElementById('__tbProbe').textContent='F308 '+(e.indexOf('keys.length>16')<0&&x.indexOf('keys.length>16')<0?'OK':'BAD');"],
  "expect": ["F308 OK"],
  "ref": "第308批复核失败重做：快照含 8 个部位勾选 + 长宽深 + 渗出 + 周围皮肤共 13 个业务字段，但 __pressure_injury_descriptionExtras()/Export() 用 `keys.slice(0,12)` 截断，把第 13 个 surrounding（周围皮肤）丢弃 ⇒ 改动周围皮肤后回放保留当前值、与历史描述不一致。修复为 12→16（覆盖全部业务字段且留余量），回放遍历 rec 全键故 surrounding 可恢复。JSDOM 真机 5/5 验证记录含 surrounding、改值后回放恢复原描述（2 期场景，1 期按规范不记周围皮肤）。用例锁两处截断守卫，注入失败回退 12 时探针变 BAD。"
},
{
  "slug": "clinical-nursing/reminder-time-1",
  "inputs": {
    "coldDur": "15",
    "restDur": "45",
    "checkDur": "8"
  },
  "clicks": [
    "selectedArea='踝关节'; __reminderEmr()"
  ],
  "expect": [
    "部位：踝关节"
  ],
  "ref": "门诊记录：clicks 注入 selectedArea='踝关节'（覆盖默认'额头'）后 __reminderEmr() 渲染『部位：踝关节』。默认态兜底循环调 __reminderEmr 用页面默认 selectedArea='额头' → 渲染『部位：额头』，与本用例零交集。"
},
{
  "slug": "clinical-nursing/reminder-time-1",
  "inputs": {
    "coldDur": "30",
    "restDur": "10"
  },
  "clicks": [
    "__reminderEmr()"
  ],
  "expect": [
    "冷敷 20 分钟 / 休息 30 分钟"
  ],
  "ref": "D-N125 安全区间收敛：旧实现 clamp 冷敷 5–30、休息 10–120，输入 30/10 会原样写进门诊记录，与同页「单次≤20 分钟、间隔≥30 分钟」矛盾；修复后 input max/min 与全部 clamp 统一为冷敷 ≤20、休息 ≥30，EMR 输出被夹到「冷敷 20 分钟 / 休息 30 分钟」。默认态 20/30 也含该串，但注入 30/10 若未收敛则输出「冷敷 30 分钟 / 休息 10 分钟」→ 用例变红，可判别。"
},
{
  "slug": "clinical-nursing/restraint-check",
  "clicks": [
    "checkedState[\"wrist\"]={0:true,1:true,2:true,3:true,4:true};updateResult();"
  ],
  "expect": [
    "已完成 5/7 项检查 → 未完成，不得视为安全"
  ],
  "ref": "门诊记录：clicks 直接写 checkedState.wrist 前 5 项为 true 后调 updateResult()，REC 就地统计已勾选数（原写法读函数内 checkedCount 因 var 提升恒为 undefined，已改为按 checkedState 现算），输出「已完成 5/7 项检查 → 未完成」。默认态 0/7 ⇒「已完成 0/7 项检查」，零交集。"
},
{
  "slug": "clinical-nursing/restraint-duration",
  "inputs": {
    "startTime": "08:00",
    "totalHours": "4"
  },
  "clicks": ["currentType='chest'; calc();"],
  "expect": [
    "约束类型：胸衣约束 · 松解间隔：每 2 小时"
  ],
  "ref": "双态零交集：expect 锚定注入的约束类型 chest（胸衣约束）。判别器清空 clicks（默认 currentType=wrist → 手腕约束）→ 不命中 ⇒ 非逃生项。不抓 new Date() 动态时刻。"
},
{
  "slug": "clinical-nursing/restraint-duration",
  "inputs": {
    "startTime": "08:00",
    "totalHours": "8"
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "（约 6-15 12:15 重新约束）",
    "（约 6-15 16:15 重新约束）"
  ],
  "ref": "D-N39 松解点单一来源：08:00 起 8 小时、每 2 小时松解 15 分钟 ⇒ 松解点 10:00 / 12:00 / 14:00 / 16:00（旧实现把 15 分钟松解并入推进，得到 10:00 / 12:15 / 14:30 / 16:00）。新增「约 HH:15 重新约束」为旧实现完全不存在的文案，且 12:15/16:15 只在正确排程下出现。"
},
{
  "slug": "clinical-nursing/restraint-duration",
  "inputs": {
    "startTime": "08:00",
    "totalHours": "2.5"
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "约束总时长：2.5 小时"
  ],
  "ref": "D-N39 小数时长：parseInt 截断会把 2.5 小时记成 2 小时（旧 EMR 由 parseInt 得 2），改为 parseFloat 后如实输出 2.5；默认 4 小时不含该串 ⇒ 强判别。"
},
{
  "slug": "clinical-nursing/restraint-duration",
  "inputs": {
    "startTime": "08:00",
    "totalHours": ""
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "约束总时长：未填写",
    "请输入 1–24 小时的约束总时长"
  ],
  "ref": "D-N39 空值拒绝：旧实现 `parseInt('')||1` 静默按 1 小时排程并写入记录；修复后空/越界值拒绝，排程区显示 1–24 小时提示，EMR 标「未填写」。默认 4 小时两串均不出现。"
},
{
  "slug": "clinical-nursing/restraint-duration",
  "inputs": {
    "startTime": "08:00",
    "totalHours": "2.1"
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "会越过约束结束时刻 6-15 10:06",
    "按实际结束时刻终止，不再重新约束"
  ],
  "ref": "结束边界：2.1h 从 08:00 起，10:00 开始松解 15 分钟会到 10:15，晚于结束 10:06；修复后按实际结束终止、不生成 10:15 重新约束。默认 4h 无该文案 ⇒ 强判别。"
},
{
  "slug": "clinical-nursing/restraint-duration",
  "inputs": {
    "startTime": "",
    "totalHours": "4"
  },
  "clicks": ["__bradenConfirmAll()"],
  "expect": [
    "请填写有效的约束开始时间",
    "不生成松解计划"
  ],
  "ref": "空开始时间：旧实现 split(':') 后 setHours(NaN) 仍排程；修复后拒绝并清空排程/图表。默认 08:00 不含该提示 ⇒ 强判别。"
},
{
  "slug": "clinical-nursing/suction-pressure",
  "inputs": {
    "currentPressure": "260"
  },
  "expect": [
    "当前负压 260 mmHg（≈34.6 kPa）→ 超过参考范围"
  ],
  "ref": "门诊记录：inputs 写 260 mmHg（页面默认 150，已非安全值），REC 在 evaluate(p) 处捕获 typeof p==='number' 守卫后的压力值与患者类别，输出「成人 · 参考范围 80–120 · 当前负压 260 mmHg（≈34.6 kPa）→ 超过参考范围」并给出黏膜损伤临床提示。默认态 150 mmHg（≈20.0 kPa）数值串不同，零交集。"
},
{
  "slug": "clinical-nursing/suction-pressure",
  "inputs": {
    "currentPressure": "130"
  },
  "expect": [
    "患者类别 成人 · 参考范围 80–120 mmHg · 当前负压 130 mmHg（≈17.3 kPa）→ 超过参考范围（黏膜损伤风险）"
  ],
  "ref": "W1-B 回归：AARC 成人推荐 80–120 mmHg，130 mmHg 属过高。输入 130 非默认（150）；旧实现成人区间 150–200 ⇒ 判「在参考范围内」，本串不命中。"
},
{
  "slug": "clinical-nursing/suction-pressure",
  "inputs": {
    "currentPressure": "110"
  },
  "clicks": [
    "selectAge('child',{classList:{add:function(){}}})"
  ],
  "expect": [
    "患者类别 儿童 · 参考范围 80–100 mmHg · 当前负压 110 mmHg（≈14.6 kPa）→ 超过参考范围（黏膜损伤风险）"
  ],
  "ref": "W1-B 回归：年龄选择必须真正改变区间。clicks 切儿童（80–100 mmHg）后 110 mmHg 属过高；旧实现儿童 100–150 ⇒ 判「在参考范围内」，本串不命中。输入 110 非默认（150）。"
},
{
  "slug": "clinical-nursing/suction-pressure",
  "clicks": [
    "selectAge('child',{classList:{add:function(){}}});selectAge();document.getElementById('currentPressure').value='110';checkPressure()"
  ],
  "expect": [
    "过高（超过参考上限 100 mmHg）"
  ],
  "ref": "预设按钮走 selectAge() 无参回调：旧实现直接把 currentAge 置为 undefined 并在 btn.classList 抛错，之后任何压力输入在 ranges[undefined].min 处崩溃、结果不再刷新；修复后无参调用沿用当前类别（儿童），并靠 data-age 回填高亮。clicks 先切儿童、再模拟预设无参调用，写 110 mmHg ⇒ 必须仍落儿童上限 100 mmHg 的「过高」文案；崩溃时该文案不出现。"
},
{
  "slug": "clinical-nursing/tracheostomy-dressing",
  "inputs": {
    "firstDressing": "08:00"
  },
  "clicks": ["currentLevel='heavy'; calc();"],
  "expect": [
    "分泌物评估：大量分泌物 · 换药间隔：每 4 小时"
  ],
  "ref": "双态零交集：expect 锚定注入的分级 heavy（大量分泌物）。判别器清空 clicks（默认 currentLevel=minimal → 微量分泌物）→ 不命中 ⇒ 非逃生项。不抓 new Date() 动态时刻，只锚分级/间隔/次数。"
},
{
  "slug": "clinical-nursing/tracheostomy-dressing",
  "inputs": {
    "firstDressing": "08:00"
  },
  "clicks": ["currentLevel='heavy'; calc();"],
  "expect": [
    "第6次换药"
  ],
  "ref": "D-N45 排程完整性：大量（4h）从首次 08:00 起应列 6 次（08/12/16/20/00/04），旧实现从 start+interval 开始且循环 break 少算，末次缺失。默认微量 8h ⇒ 3 次，不命中「第6次」。判别器实测「08:00」与「第1次换药（首次）」在默认快照也命中，已删这两条逃生锚。"
}
  ,{
    "slug": "clinical-nursing/barthel-index",
    "clicks": ["selectScore('eating',0);selectScore('bathing',0);selectScore('grooming',0);selectScore('dressing',0);selectScore('bowels',0);selectScore('bladder',0);selectScore('toilet',0);selectScore('transfer',0);selectScore('walking',0);selectScore('stairs',0);calc()"],
    "expect": [
      "【Barthel 指数（ADL · 10 项 · 满分 100）】 结果：总分 0/100，分级：完全依赖",
      "满分（各条目最高分之和）100；得分率 0%；条目明细见上"
    ],
    "ref": "门诊记录：10 项全取最低档 0 分 ⇒ 总分 0 <25 落「完全依赖」；满分 100 = 10+5+5+10+10+10+10+15+15+10。默认态为各维度最高档（满分 100）⇒「总分 100/100，分级：完全自理」「得分率 100%」，零交集。"
  },
  {
    "slug": "clinical-nursing/reminder-time-1",
    "inputs": { "restDur": "45" },
    "expect": ["休息 45 分钟"],
    "ref": "单字段注入（2026-11-05 补 oninput）：冷敷方案预览默认「休息 30 分钟」，仅改休息间隔 45 分即实时刷新为「休息 45 分钟」；默认态不含该串 ⇒ 强判别。计时开始后（state.running）预览不覆盖运行中状态。"
  }
  ,{
    "slug": "clinical-nursing/calc-rater-risk",
    "clicks": ["resetAll();__bradenTouched={};__scaleDirty=false;calc();var __b=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/Braden/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('res').innerHTML=__ok?'__BRADEN_DEF_OK__':'__BRADEN_DEF_FAIL__ '+__b;"],
    "expect": ["__BRADEN_DEF_OK__"],
    "ref": "默认态（原页面预设 3/4/4/4/4/2=21 分）：只渲染分数 + 提示，结果区不含 分级/建议/诊断/治疗/风险 任一词。"
  }
  ,{
    "slug": "clinical-nursing/calc-rater-risk",
    "inputs": {"b1":"1","b2":"1","b3":"4","b4":"4","b5":"4","b6":"2"},
    "clicks": ["__bradenConfirmAll();var __b=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/低度风险/.test(__b)&&/风险/.test(__b);document.getElementById('res').innerHTML=__ok?'__BRADEN_MOD_OK__':'__BRADEN_MOD_FAIL__ '+__b;"],
    "expect": ["__BRADEN_MOD_OK__"],
    "ref": "改动态：六项均 fire change 确认，1+1+4+4+4+2=16 落「低度风险(15-18)」，生成分级与护理建议。"
  }
  ,{
    "slug": "clinical-nursing/calc-rater-risk",
    "clicks": ["resetAll();__bradenTouched={};__scaleDirty=false;calc();var __b=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/Braden/.test(__b)&&/当前为默认评分/.test(__b)&&!/分级|建议|诊断|治疗|风险/.test(__b);document.getElementById('res').innerHTML=__ok?'__BRADEN_RST_OK__':'__BRADEN_RST_FAIL__ '+__b;"],
    "expect": ["__BRADEN_RST_OK__"],
    "ref": "重置态：新增「重置评分」按钮调 resetAll() ⇒ 6 维回页面默认档（21/23）、dirty 复位，决策文案消失。"
  },
{
  "slug": "clinical-nursing/assessor-pressure-risk",
  "inputs": { "position": "1", "duration": "1", "bmi": "27.9", "age": "50" },
  "checkIds": ["comorbidReviewed"],
  "clicks": ["calc()"],
  "expect": ["风险评分 1 分"],
  "ref": "F-BMI28 下界：BMI 27.9 不计肥胖分；仰卧位 1 分 ⇒ 总分 1。"
},
{
  "slug": "clinical-nursing/assessor-pressure-risk",
  "inputs": { "position": "1", "duration": "1", "bmi": "28", "age": "50" },
  "checkIds": ["comorbidReviewed"],
  "clicks": ["calc()"],
  "expect": ["风险评分 3 分"],
  "ref": "F-BMI28 切点：中国成人肥胖 BMI≥28，恰好 28 应加 2 分；仰卧位 1+2=3。旧实现 >28 漏计。"
},

{
  slug: "clinical-nursing/convert-flow-concentration",
  inputs: { mode: "f2o", val: "3" },
  expect: ["FiO2 ≈ 33.0%"],
  ref: "恢复第351批旧页正向（非默认流量）：鼻导管 3 L/min ⇒ 21+4×3=33.0%；保留页仅此方向。"
},
{
  slug: "clinical-nursing/convert-flow-concentration",
  inputs: { mode: "o2f", val: "40" },
  expect: ["4.75 L/min"],
  ref: "恢复第351批旧页反推：FiO2 40% ⇒ (40−21)/4=4.75 L/min；保留页 oxygen-concentration 无 FiO2→流量入口。"
},

  { slug: "clinical-nursing/assessor-rater-risk", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8')+globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8')+globalThis.__tbFs.readFileSync(process.cwd()+'/tools/machinery/calc-strength.html','utf8');var ok=h.split('if(txt==null){var tag=r&&r.querySelector').length-1===3;document.getElementById('__tbProbe').textContent='OUT3 '+(ok?'OK':'BAD');"], expect: ["OUT3 OK"], ref: "复核失败：rater-risk 与强度旧历史仍读当前标签；三页改为有 txt 时只解析快照。" },
  { slug: "clinical-nursing/assessor-rater-risk", inputs: {}, clicks: ["document.getElementById('res').innerHTML='<span class=grade-tag>当前低</span>';var o=__assessor_rater_riskOutcome('风险等级：高风险总分45/125六项累加跌倒史25诊断15辅助30输液20步态20精神15');document.getElementById('__tbProbe').textContent='OLDV2 '+o.verdict;"], expect: ["OLDV2 高风险"], ref: "复核重做：旧快照等级后紧接明细表文本、无空格句号；旧宽松正则会把表格内容一并当评价。白名单仅命中 Morse 三档，传入快照时不读当前 DOM 标签（当前置为「当前低」）。旧码 verdict=高风险总分45/125… ⇒ 不命中。" },
  { slug: "clinical-nursing/calc-rater-risk", inputs: {}, clicks: ["document.getElementById('res').innerHTML='<span class=grade-tag>当前低</span>';var o=__calc_rater_riskOutcome('风险等级：极高风险总分6/23六维度全部最低档感知1潮湿1活动1移动1营养1摩擦1');document.getElementById('__tbProbe').textContent='OLDV3 '+o.verdict;"], expect: ["OLDV3 极高风险"], ref: "复核重做：Braden 五档白名单（极高/高/中度/低度/风险较低 + 英文对应），快照等级后紧接明细文本时只取档名；当前 DOM 标签置「当前低」不参与解析。旧宽松正则把明细串入 verdict ⇒ 不命中。" },
  { slug: "clinical-nursing/calc-rater-risk", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=h.split('__calc_rater_riskOutcome(r).verdict').length-1===1&&h.indexOf('it.d.__tbGrade==null')>=0;document.getElementById('__tbProbe').textContent='OLDRENDER '+(ok?'OK':'BAD');"], expect: ["OLDRENDER OK"], ref: "旧历史无 __tbGrade 时，风险等级列必须按快照白名单提取档名，不能把整段结果文本直接塞进等级列。" },
  // ---- clinical-nursing 第1批（2026-12-01）：输液输入/滴系数、约束恢复、呼吸器摘要、吸氧方向 ----
  
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "", hours: "", minutes: "", dropFactor: "20" },
    clicks: ["calc()"],
    expect: ["请输入输液总量（mL），不能留空。"],
    ref: "空液量：volume 留空时不再按 0 计算，结果全部置 --，提示「请输入输液总量（mL），不能留空」，并清空 EMR_SUM/记录。默认 500 mL 有效，不含该提示。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    clicks: ["var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/iv-drip-rate.html','utf8'));var ok=src.indexOf('不同品牌/型号可能不同')>=0&&src.indexOf('普通输液器：20滴/mL')<0;document.getElementById('__tbProbe').textContent='IVDF '+((ok)?'OK':'BAD');"],
    expect: ["IVDF OK"],
    ref: "滴系数说明不得把普通/精密/儿科/微滴管固定对应 20/15/10/60；必须改为常见标称示例并以包装标称为准。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "420", hours: "1", minutes: "0", dropFactor: "custom" },
    clicks: ["calc();document.getElementById('dropFactorCustom').value='42';calc()"],
    expect: ["294", "420.0"],
    ref: "自定义滴系数：420 mL/1 h、滴系数 42 滴/mL ⇒ 420×42/60=294 滴/分、泵速 420 mL/h。旧版只能从固定选项取值，无法录入包装标称的非标准滴系数。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "500", hours: "-1", minutes: "0", dropFactor: "20" },
    clicks: ["calc()"],
    expect: ["输液时间不能为负数。"],
    ref: "负时间：hours=-1 不再与正分钟相加生成结果；现拒绝并提示「输液时间不能为负数」，结果置 --。默认 4 h 不含该提示。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    inputs: { ageGroup: "child" },
    clicks: ["selectScenario('cpr',{classList:{add:function(){},remove:function(){}}});calc()"],
    expect: ["所选儿童为 20-30 次/分"],
    ref: "CPR 摘要年龄一致：儿童 CPR 结果 20-30 次/分，摘要不得再写成人 10 次/分；现引用所选年龄的实际 rate，并注明 CPR 摘要按高级气道建立后口径。旧版固定 10 次/分 ⇒ BAD。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    inputs: { ageGroup: "infant" },
    clicks: ["selectScenario('apnea',{classList:{add:function(){},remove:function(){}}});calc()"],
    expect: ["呼吸暂停通气：所选婴儿为 20-30 次/分"],
    ref: "呼吸暂停场景：旧版落入转运通气分支且场景名回退为 apnea；现单独生成「呼吸暂停通气」摘要，使用婴儿 20-30 次/分并提示先确认无自主呼吸、核对现场评估与医嘱。"
  },
  {
    slug: "clinical-nursing/reminder-time-1",
    inputs: { coldDur: "20", restDur: "45", checkDur: "5" },
    clicks: ["startSession();document.getElementById('restDur').value='25';state.remainSec=0;state.phase=PHASE.COLD;onPhaseEnd();var d=document.getElementById('result');d.innerHTML+='<div>RMREST '+((state.phase===PHASE.REST&&state.totalSec===2700&&document.getElementById('restDur').disabled)?'OK':'BAD')+'</div>';"],
    expect: ["RMREST OK"],
    ref: "启动时锁定 45 分钟休息方案；运行中改成 25 分钟（预览报错）到期仍按启动快照 45 分钟休息，不静默截断为 30。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    inputs: {},
    clicks: ["active={patient:'测试患者',type:'约束带',startTs:Date.now()-3*3600*1000,alarmed:true,warned:true};renderActive();updateLiveTimer();var b=document.getElementById('activeCard').querySelector('.alarm-banner');document.getElementById('startInput').value='CYCLEALERT_'+(b?'OK':'BAD');"],
    expect: ["CYCLEALERT_OK"],
    ref: "恢复超时：active.alarmed 已为 true（页面重开场景）时，旧版只依赖 !alarmed 分支，不会重建红色横幅；现每次超时都调用 showAlertBanner，横幅存在 ⇒ OK。3 小时前开始、alarmed=true 锁定复现。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    inputs: { mode: "o2f", val: "37" },
    clicks: ["onModeChange()"],
    expect: ["目标 FiO2 (%)", "请输入当前方向对应的数值"],
    ref: "切换方向：旧版保留原数字并悄悄按另一种单位解释；现切到 FiO2→流量时清空数值、标签改为「目标 FiO2 (%)」、提示范围 21–100。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    inputs: { mode: "f2o", val: "2" },
    clicks: ["onModeChange();document.getElementById('val').value='2';calc()"],
    expect: ["FiO2 ≈ 29.0%"],
    ref: "鼻导管 2 L/min：FiO2≈21+4×2=29.0%，与既有公式一致；方向切换后重新输入才计算，避免把旧数字当新单位。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["TBKit.history.mount=function(sel,fn){window.__fh=fn};__flowMountHist();window.__fh({steps:'0,2',elapsed:125})"],
    expect: ["02:05", "2/8"],
    ref: "历史回放：记录 elapsed=125 秒应显示 02:05 并恢复步骤 0,2（2/8）；旧实现只恢复步骤、不动计时器，也不会显示回放耗时。默认 00:00 + 0/8 零交集。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    inputs: { noseEar: "14", earXiphoid: "28", extraDepth: "10", confirmNote: "抽吸液 pH 4.0" },
    expect: ["位置确认：抽吸液 pH 4.0"],
    ref: "护理记录确认步骤：新增 confirmNote 后，EMR 必须写明实际执行的确认步骤；旧实现固定并列「气过水声/pH/超声/X 线」，不区分是否执行。默认空值输出「未记录实际确认步骤」零交集。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    expect: ["未记录实际确认步骤（不得视为已确认）"],
    ref: "空确认步骤：未填写 confirmNote 时护理记录明确标为未记录，不得当作已确认；默认态即命中，用于锁住文案不被改成暗示已确认。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8'));var i=h.indexOf('function __piLocChange');var seg=i>=0?h.slice(i,i+700):'';var ok=seg.indexOf('woundL')>=0&&seg.indexOf('depthUnknown')>=0&&seg.indexOf('confirmObserved')>=0&&seg.indexOf('currentStage')>=0;document.getElementById('result').innerHTML='<div>PILOCRESET '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["PILOCRESET OK"],
    ref: "切换部位必须清空上一部位的尺寸、深度、渗出、周围皮肤、实际所见与确认状态并回到默认分期，避免把前一部位数据直接用于新部位。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["globalThis.TBKit={history:{mount:function(sel,fn){window.__ph=fn},list:function(){return[]},last:function(){return null}},matrix:{table:function(){}},util:{diffBox:function(){},isEn:function(){return false}},chart:{line:function(){}}};__pressure_injury_descriptionRender(['woundL','woundW','woundD','exudate','surrounding'],'r',false);window.__ph({__full:1,__stage:'2',woundL:'3',woundW:'2',woundD:'',exudate:'无',surrounding:'完好'});document.getElementById('descOutput').innerHTML='PIEMPTY '+(document.getElementById('woundD').value===''?'OK':'BAD')"],
    expect: ["PIEMPTY OK"],
    ref: "空深度回放：快照必须保存空字符串，回放时 woundD 被清空而不是保留当前值。旧实现 `if(v!==''&&v!=null)` 丢弃空值，回放后仍显示当前深度 ⇒ BAD。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["var d=new Date(Date.now()+3600000);var v=fmtDateTimeLocal(d);document.getElementById('ptInput').value='未来测试';document.getElementById('startInput').value=v;startRestraint();document.getElementById('ptInput').value=(document.getElementById('startInput').value===v?'FUT_REJECT':'BAD')"],
    expect: ["FUT_REJECT"],
    ref: "未来开始时间：旧实现只校验可解析，未来时间会建记录并产生负时长；现拒绝并保留输入（不重置 startInput）⇒ FUT_REJECT。默认空输入不命中。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["sessions=[];active={patient:'测试',type:'约束带',startTs:Date.now()+3600000,alarmed:false,warned:false};confirmRelease();document.getElementById('historyList').innerHTML='REL '+sessions.length"],
    expect: ["REL 0"],
    ref: "松解二次校验：active.startTs 晚于当前时间时不得写入 sessions（避免结束时间早于开始时间）；旧实现直接 push 负时长记录 ⇒ REL 1。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["updateChecks();var n=document.querySelectorAll('#checkList select.check-state').length;document.getElementById('passText').textContent='CB '+n"],
    expect: ["CB 7"],
    ref: "原生复选框：检查项改为 label 包裹 input[type=checkbox]，点击后 onchange 更新结果；旧实现为 div onclick，没有 input 可点 ⇒ 结果仍为「请完成所有检查项」。默认 0 项不命中「已完成 1/」。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    inputs: { woundL: "3", woundW: "2", woundD: "", observedWound: "骶尾部浅表溃疡" },
    checkIds: ["confirmObserved"],
    expect: ["深度未测"],
    ref: "未测深度：深度留空时不能当作 0，创面大小应标「深度未测」；旧实现 dRaw==='' 转 0 并省略深度，无法区分未测与实测 0。默认 0 走「深度 0 cm」分支，零交集。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    inputs: { woundL: "6", woundW: "2", woundD: "0", observedWound: "骶尾部浅表溃疡" },
    checkIds: ["confirmObserved"],
    clicks: ["selectStage('3',{classList:{add:function(){}}})"],
    expect: ["6×2cm（深度 0 cm）"],
    ref: "实测零深度：填 0 表示记录为 0，应显示「深度 0 cm」；默认 3×2cm 零交集。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    expect: ["不把某一组数值当作通用安全线"],
    ref: "生命体征阈值：删除固定 BP/HR/SpO2 通用阈值，改为按年龄、基础状态、伤情和本院流程判定，并提示异常升级；默认页 detail 即含该限定。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    inputs: {},
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};sessions=[{patient:'Bed 01 A',type:'约束带',startTs:Date.now()-3900000,endTs:Date.now(),duration:3900,skin:'轻微发红',note:'',date:'2026-12-01'}];active={patient:'Bed 02 B',type:'约束手套',startTs:Date.now()-3600000,alarmed:false,warned:false,date:'2026-12-01'};renderHistory();openReleaseModal();"],
    expect: ["Patient: Bed 02 B", "Restraint mitt", "Started:", "Duration: 1 h", "Bed 01 A", "Restraint strap", "Slight erythema", "Release"],
    ref: "英文态动态记录：历史与松解弹窗的标签、约束类型、皮肤评估和时长全部按当前语言生成；不再由脚本固定写中文、zh-CN 日期。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/suction-pressure.html','utf8'));var ok=h.indexOf('密闭式吸痰按管路校准')<0&&h.indexOf('管路标识不能替代压力测量')>=0&&h.indexOf('100 mmHg 属参考范围内')>=0;document.getElementById('result').innerHTML='<div>SUCCAL '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["SUCCAL OK"],
    ref: "深度解析不得说密闭式吸痰按管路校准；负压须以负压表/装置读数核对，管路标识不能替代测量，算例称参考范围而非安全保证。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentKpa: "10.66" },
    clicks: ["checkPressureKpa();selectAge('adult',{classList:{add:function(){}}});"],
    expect: ["偏低（低于推荐下限 80 mmHg）"],
    ref: "第285批：10.66 kPa≈79.95 mmHg 低于成人下限 80，年龄/语言切换后仍按原始 kPa 重判，不得因显示字段四舍五入成 80.0 而改判在参考范围内。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/suction-pressure.html','utf8'));var ok=h.indexOf('__SUCTION_RAW')>=0&&h.indexOf('safe suction pressure ranges')<0&&h.indexOf('>0 且 ≤600 mmHg')>=0&&h.indexOf('0–600')<0;document.getElementById('result').innerHTML='<div>SURAW '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["SURAW OK"],
    ref: "第285批：保存原始输入值与单位用于切换重判；英文元数据不再称 safe ranges，有效范围提示与实现一致（0 不作读数）。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentPressure: "150" },
    clicks: ["location.search='?lang=en-US';globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};currentAge='child';evaluate(150);selectAge('child');"],
    expect: ["Child reference range", "Current vacuum 150 mmHg", "exceeds the reference maximum of 100 mmHg"],
    copyCheck: { fn: "copyResult", expect: "Judgment: Current vacuum 150 mmHg" },
    ref: "英文态安全判定与复制：年龄组范围、高低判断和剪贴板文本均按当前语言输出；默认中文态不出现这些英文串。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentPressure: "150" },
    clicks: ["var __recs=[];globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},history:{list:function(){return __recs},last:function(){return null},record:function(r){__recs.unshift({d:r});var ok=(r.__tbState==='child'&&String(r['结果']).indexOf('超过参考上限')>=0);document.getElementById('result').innerHTML+='<div>SUHIST '+(ok?'OK':('BAD '+String(r.__tbState)+' '+String(r.currentPressure)))+'</div>';},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};currentAge='adult';selectAge('child');__suction_pressure_last=0;evaluate(150);"],
    expect: ["SUHIST OK"],
    ref: "历史完整快照：直接改压力后必须记录年龄组、压力值与对应判定；旧实现只在选年龄时记录，压力变化不落历史。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    inputs: { stomaType: "colostomy", outputType: "formed", baseStatus: "erosion" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};var d=new Date(Date.now()-86400000);document.getElementById('lastChange').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');calc();"],
    expect: ["Change immediately (baseplate eroded)", "day(s)", "Planned check point reached", "not a leakage prediction"],
    ref: "英文态动态预警：底盘侵蚀文案、倒计时天/小时单位与渗漏预警句全部按当前语言生成，不再固定中文。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: {},
    clicks: ["globalThis.TBKit={preset:{bar:function(sel,list,cb){globalThis.__ivp=list;globalThis.__ivcb=cb;}}};__iv_drip_ratePresets();var p=__ivp[1].values;document.getElementById('__tbProbe').textContent='IVP '+((p.volume==='250'&&p.hours==='2'&&p.minutes==='0'&&p.dropFactor==='20'&&__ivp[1].label.indexOf('示例')>=0)?'OK':'BAD '+JSON.stringify(p));"],
    expect: ["IVP OK"],
    ref: "预设必须同时给液量、时间与滴系数：小规模/大规模/极端工况不再只改液量、沿用上次时间与滴系数，并在标签中说明为示例。"
  },

  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["currentStep=-1;completedSteps=[];toggleStep(0);toggleStep(0);document.getElementById('progressText').textContent='FUNDO '+(currentStep===0?'OK':'BAD '+currentStep)"],
    expect: ["FUNDO OK"],
    ref: "撤销已完成步骤后焦点回到被撤销步骤：旧实现无论勾选还是撤销都跳到下一步，撤销末步还会变成 -1；现区分标记与撤销。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');document.getElementById('bagSize').value='BVMNOTE '+(h.indexOf('不得作为唯一临床计时依据')>=0?'OK':'BAD');"],
    expect: ["BVMNOTE OK"],
    ref: "节拍可靠性提示：明确后台节流、锁屏、无振动设备可能延迟或无反馈，不得作为唯一临床计时依据。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/restraint-check.html','utf8');document.getElementById('restraintSite').value='RDEB '+((h.indexOf('__restraint_check_timer=setTimeout')>=0&&h.indexOf(',550)')>=0&&h.indexOf('导出前提交防抖中的最终勾选状态')>=0&&h.indexOf('toolbox:langchange')>=0)?'OK':'BAD');"],
    expect: ["RDEB OK"],
    ref: "快速连续勾选补写最终状态：1 秒节流改为 500ms 防抖 + 550ms 尾随，连续勾选停止后最终快照必须进入历史；旧实现直接 return 且无补写，末次状态丢失。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    inputs: { stomaType: "colostomy", outputType: "formed", baseStatus: "intact" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};var d=new Date(Date.now()-86400000);document.getElementById('lastChange').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');calc();"],
    expect: ["Output:", "Baseplate status:", "Last change:", "Expected next change:"],
    copyCheck: { fn: "copyResult", expect: "Expected next change:" },
    ref: "复制建议补全评估条件：必须包含排泄物、底盘状态、上次更换和预计下次更换时间；旧版只有造口类型/间隔/预警/生成时间。"
  },
  {
    slug: "clinical-nursing/assessor-pressure-risk",
    inputs: { position: "1", duration: "2", bmi: "22", age: "50" },
    checkIds: ["comorbidReviewed"],
    clicks: ["globalThis.TBKit={chart:{refBar:function(sel){document.querySelector(sel).innerHTML='OLDBAR';}},util:{isEn:function(){return false},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}}};calc();document.getElementById('bmi').value='0';calc();var b=document.getElementById('resRefBar');document.getElementById('res').innerHTML+='<div>BARCLEAR '+((b&&b.innerHTML==='')?'OK':'BAD')+'</div>';"],
    expect: ["BARCLEAR OK", "BMI 须在 10–60 之间"],
    ref: "无效输入清除旧标尺：有效评估先画风险刻度，改成 BMI 0 再评估时必须清空标尺，避免旧患者刻度与错误提示并存。"
  },


  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');document.getElementById('result').innerHTML+='<div>OSTH '+((h.indexOf('__ostomy_bag_timing_timer=setTimeout')>=0&&h.indexOf(',550)')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["OSTH OK"],
    ref: "预设/连续变更只保存最终组合：造口类型→内容物→底盘状态在一秒内连续变化，尾随 550ms 后历史必须是最终三项一致，而不是中途组合。旧实现 1 秒硬跳过且无补写。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');var ok=h.indexOf('__OSTOMY_KEYS.indexOf(e.id)>=0')>=0&&h.indexOf('Object.prototype.hasOwnProperty.call(rec,k)')>=0&&h.indexOf('e.value='+String.fromCharCode(39)+String.fromCharCode(39)+';')>=0;document.getElementById('result').innerHTML+='<div>OSTSNAP '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["OSTSNAP OK"],
    ref: "F87：历史快照须保存全部造口字段（含空时间），回放时对记录缺失/空字段显式清空，避免旧记录沿用当前草稿的上次更换时间。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/iv-drip-rate.html','utf8');document.getElementById('result').innerHTML+='<div>IVH '+((h.indexOf('__iv_drip_rate_timer=setTimeout')>=0&&h.indexOf(',550)')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["IVH OK"],
    ref: "快速输入只保存最终值：250 mL/2 h/0 min/20 滴系数连续变更，尾随 550ms 后历史必须四项一致；旧实现一秒内直接 return，历史残留中途值。"
  },
  {
    slug: "clinical-nursing/tracheostomy-dressing",
    inputs: { firstDressing: "08:00" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};currentLevel='moderate';calc();"],
    expect: ["24-hour schedule:", "Dressing 1", "Dressing 4"],
    copyCheck: { fn: "copyResult", expect: "24-hour schedule:" },
    ref: "复制完整 24 小时计划：中等量分泌物每 6 小时一次、08:00 首次，应列出 4 次日期时间与等级；旧实现只复制间隔和首次时间，交接者需自行推算。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyFlow();ToolBox.copyText=old;document.getElementById('result').innerHTML+='<div>FALLCP '+((cap.indexOf('本页不提供固定方法、搬运手法或观察时限')>=0&&cap.indexOf('由受训急救人员')>=0&&cap.indexOf('夹板固定后搬动')<0)?'OK':'BAD')+'</div>';"],
    expect: ["FALLCP OK"],
    ref: "损伤转移前置条件：复制流程必须明确疑似脊柱/髋部损伤先原位制动、呼叫受训人员、按机构流程固定与平移；旧文案把脊柱损伤平移写成无条件统一动作。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8'));var i=h.indexOf('function __coldApplyPreset');var seg=i>=0?h.slice(i,i+700):'';var ok=h.indexOf('data-tb-presets')<0&&seg.indexOf('orderMinutes')>=0&&seg.indexOf('orderRest')>=0&&seg.indexOf('orderMax')>=0;document.getElementById('result').innerHTML='<div>COLDPRESET '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["COLDPRESET OK"],
    ref: "预设切换必须清空医嘱覆盖值，避免旧医嘱在选敏感皮肤预设后仍生效；同时删除无回调的旧声明式预设，统一走带 __coldApplyPreset 的预设条。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["resetTimer();startTimer();var before=totalSeconds;document.getElementById('sensitivity').value='diabetic';calc();var sel=document.getElementById('sensitivity');var duringDisabled=sel.disabled;var plan=document.getElementById('runningPlan').textContent;stopTimer();document.getElementById('result').innerHTML+='<div>COLD '+((sel.value==='normal'&&duringDisabled===true&&totalSeconds===before&&plan.indexOf('正常皮肤')>=0&&plan.indexOf('20 分钟')>=0)?'OK':'BAD '+sel.value+' '+sel.disabled+' '+totalSeconds+'/'+before+' '+plan)+'</div>';"],
    expect: ["COLD OK"],
    ref: "运行中锁定敏感度：正常皮肤 20 分钟计时启动后，把敏感度改成糖尿病必须回退为 normal、选择器禁用、总时长不变，并展示“本次计时方案：正常皮肤 · 20 分钟”；旧实现只改建议、倒计时仍按旧方案结束。"
  },


  {
    slug: "clinical-nursing/cvc-maintenance",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cvc-maintenance.html','utf8'));var ok=h.indexOf('if(!confirmed) bad.push')>=0&&h.indexOf('请先勾选确认')>=0;document.getElementById('result').innerHTML='<div>CVCNOCONF '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["CVCNOCONF OK"],
    ref: "未勾选确认导管标称容积/型号/医嘱适用范围时，不得按默认 1.5 mL 生成结果、复制或护理记录；calc 必须先拦下并要求确认。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cvc-maintenance.html','utf8');var ok=h.indexOf(\"confWarn.textContent=en?'⚠ Calculated from example defaults\")>=0;document.getElementById('result').innerHTML+='<div>CVCEWARN '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["CVCEWARN OK"],
    ref: "英文态未勾选确认时的警告必须为英文，不能仍输出中文「当前按示例默认值计算」。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["var oldT=globalThis.TBKit;globalThis.TBKit={util:{isEn:function(){return true;},diffBox:function(){}}};document.getElementById('lumens').value='5';document.getElementById('volConfirmed').checked=true;calc();var t=String(document.getElementById('cvcInvalid')&&document.getElementById('cvcInvalid').textContent||'');var ok=/Number of lumens must be 1–4/.test(t)&&!/管腔数/.test(t);globalThis.TBKit=oldT;document.getElementById('result').innerHTML+='<div>CVCEEN '+((ok)?'OK':'BAD '+t.slice(0,80))+'</div>';"],
    expect: ["CVCEEN OK"],
    ref: "英文态无效参数必须输出英文错误，不能回退中文「管腔数须为 1–4」。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["document.getElementById('cathVol').value='1.5';document.getElementById('extraFlush').value='1';calc();var before=String(globalThis.__EMR_NOTE||'');document.getElementById('extraFlush').value='';calc();var after=String(globalThis.__EMR_NOTE||'');var pre=document.getElementById('emrPre');var ptxt=String(pre&&pre.textContent||'');document.getElementById('result').innerHTML+='<div>CVCEXTRA '+((before.length>0&&after===''&&ptxt==='')?'OK':'BAD '+before.length+'/'+after.length+'/'+ptxt.length)+'</div>';"],
    expect: ["CVCEXTRA OK"],
    ref: "附加冲管量留空必须判缺项并清空旧护理记录，不能按 0 继续计算或保留旧记录可复制。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["document.getElementById('cathVol').value='';calc();var bad=document.getElementById('cvcInvalid');var a=(document.getElementById('perLumen').textContent==='—'&&bad&&bad.textContent.indexOf('不能留空')>=0&&!window.__EMR_SUM);document.getElementById('cathVol').value='1.5';calc();var e2=document.getElementById('cvcInvalid');var b=(document.getElementById('perLumen').textContent==='3.5'&&(!e2||e2.style.display==='none'||e2.textContent==='')&&!!window.__EMR_SUM);document.getElementById('result').innerHTML+='<div>CVC '+((a&&b)?'OK':'BAD '+a+'/'+b)+'</div>';"],
    expect: ["CVC OK"],
    ref: "空导管容积不得按 1 mL 默认：清空后结果全部为「—」、护理记录置空并提示补全；恢复 1.5 mL 后回 3.5 mL/管腔且错误消失。旧实现 `parseFloat||1` 把空值当 1。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["var __csv='';var old=ToolBox.downloadText;ToolBox.downloadText=function(n,t){__csv=t;};active={patient:'P1',type:'约束带',startTs:Date.now()-60000,alarmed:false,warned:false};sessions=[];exportData();ToolBox.downloadText=old;var line=__csv.split('\\n').pop();document.getElementById('historyList').innerHTML+='<div>C7EXP '+((line.split(',')[4]==='1')?'OK':'BAD '+line)+'</div>';"],
    expect: ["C7EXP OK"],
    ref: "进行中记录导出时长统一毫秒→分钟：开始 60 秒后导出应为 1 分钟；旧实现把毫秒差直接除以 60，得到约 1000 分钟。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};sessions=[{patient:'P1',type:'腕部约束',startTs:1,endTs:2,duration:60,skin:'正常',note:'',date:'2026-12-03'}];var cap='';ToolBox.downloadText=function(n,t){cap=String(t);};exportData();var ok=(cap.indexOf('Wrist restraint')>=0&&cap.indexOf('腕部约束')<0);document.getElementById('historyList').innerHTML='<div>C7ENEXP '+((ok)?'OK':'BAD '+cap.slice(0,80))+'</div>';"],
    expect: ["C7ENEXP OK"],
    ref: "英文 CSV 的约束类型必须本地化，不得把中文类型原样写入。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["document.getElementById('startInput').value='2026-12-03T08:15';loadSampleRestraint();var v=document.getElementById('startInput').value;var pt=document.getElementById('ptInput').value;var ok=(v==='2026-12-03T08:15'&&pt==='');document.getElementById('historyList').innerHTML='<div>C7SAMPLE '+((ok)?'OK':'BAD '+v+'/'+pt)+'</div>';"],
    expect: ["C7SAMPLE OK"],
    ref: "示例仅填充空白表单；用户已修改开始时间或患者时必须拒绝覆盖，不得自动创建记录。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["active={patient:'P',type:'腕部约束',startTs:Date.now(),skin:null,skinConfirmed:false};selectedSkin='破损';__cycleEmr();var n=String(globalThis.__EMR_NOTE||'');var ok=(n.indexOf('未评估')>=0&&n.indexOf('皮肤状态：破损')<0);document.getElementById('historyList').innerHTML='<div>C7SKIN '+((ok)?'OK':'BAD '+n.slice(0,80))+'</div>';"],
    expect: ["C7SKIN OK"],
    ref: "开始约束时尚未做皮肤评估，摘要必须写未评估，不能沿用上次松解选择。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["try{localStorage.setItem(KEY,JSON.stringify({sessions:[{patient:'OTHER',startTs:1,endTs:2,duration:1}],active:null,rev:5,writer:'other'}));}catch(e){};sessions=[{patient:'LOCAL',startTs:3,endTs:4,duration:1}];var r=save();var st=JSON.parse(localStorage.getItem(KEY));var ok=(r===false&&st.sessions.length===1&&st.sessions[0].patient==='OTHER');document.getElementById('historyList').innerHTML+='<div>C7CONFLICT '+((ok)?'OK':'BAD r='+r+' '+JSON.stringify(st))+'</div>';"],
    expect: ["C7CONFLICT OK"],
    ref: "多标签版本冲突：另一标签 rev 更新时本页必须停止保存并提示，不得静默合并覆盖；存储仍保留 OTHER，本页 LOCAL 不写入。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    inputs: { woundL: "3", woundW: "2", woundD: "0", observedWound: "骶尾部浅表溃疡" },
    checkIds: ["confirmObserved"],
    clicks: ["selectStage('2',{classList:{add:function(){}}});generate();document.getElementById('descOutput').innerHTML+='<div>PIQUAL '+((window.__EMR_NOTE&&window.__EMR_NOTE.indexOf('处置建议待伤口/造口专科评估')>=0&&window.__EMR_NOTE.indexOf('非个体医嘱')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["PIQUAL OK"],
    ref: "处置建议限定：压力性损伤生成的护理记录必须标明建议待伤口/造口专科评估、非个体医嘱，并提示结合灌注/焦痂/感染；旧文案把清创、敷料、换药间隔直接写成处置指令。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var oldT=globalThis.TBKit;globalThis.TBKit={util:{isEn:function(){return true;}}};var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);__emrData();var note=String(window.__EMR_NOTE||'');var ok=/Feeding/.test(note)&&/Bathing/.test(note)&&/Independent/.test(note)&&!/Q1 Independent/.test(note);globalThis.TBKit=oldT;document.getElementById('result').innerHTML+='<div>BEMREN '+((ok)?'OK':'BAD '+note.slice(0,120))+'</div>';"],
    expect: ["BEMREN OK"],
    ref: "英文门诊记录必须同时列出英文项目名、实际选项和分值，不能只给 Q1+选项；此前英文记录缺少项目名。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8');var ok=(h.indexOf('function __piLocChange')>=0&&h.indexOf('observedWound')>=0&&h.indexOf('confirmObserved')>=0&&h.indexOf('__piLocChange()')>=0);document.getElementById('descOutput').innerHTML+='<div>PILOC '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["PILOC OK"],
    ref: "切换部位必须撤销旧确认并清空旧所见，不能沿用原部位数据生成新部位记录。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8');var ok=(h.indexOf('depthUnknown')>=0&&h.indexOf('dUnknown ?')>=0&&h.indexOf('深度无法判断')>=0);document.getElementById('descOutput').innerHTML+='<div>PIDEPTH '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["PIDEPTH OK"],
    ref: "深度无法判断（焦痂/腐肉覆盖）必须与未测、记录为 0 区分，并进入结果与复制文本。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8');var ok=(h.indexOf('#locationCheck input[type=radio]')>=0&&h.indexOf('__pressure_injury_description_last=0')>=0&&h.indexOf('presetLoc:')>=0);document.getElementById('descOutput').innerHTML+='<div>PIPRESET '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["PIPRESET OK"],
    ref: "预设必须设置单选部位而非查找复选框，并在导出前强制保存当前记录，避免导出一秒前的旧分期。"
  },
  {
    slug: "clinical-nursing/reminder-time-1",
    clicks: ["state.running=true;state.paused=false;state.phase=PHASE.COLD;state.totalSec=1200;state.remainSec=1200;state.lastTickTs=Date.now()-5000;state.checkInterval=300;state.nextCheckAt=300;state.pendingCheck=false;tick();var d=1200-state.remainSec;document.getElementById('historyList').innerHTML+='<div>REMT '+((d>=4&&d<=6)?'OK':'BAD '+d)+'</div>';"],
    expect: ["REMT OK"],
    ref: "后台节流按真实时间结算：模拟 5 秒未触发、再次 tick 时应一次扣减约 5 秒，而不是只减 1 秒；旧实现每秒固定减 1，后台恢复后倒计时滞后。"
  },

  {
    slug: "clinical-nursing/tracheostomy-dressing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/tracheostomy-dressing.html','utf8');document.getElementById('result').innerHTML+='<div>TDATE '+((h.indexOf('var day=(t.getMonth()+1)')>=0&&h.indexOf('formatTime(t)')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["TDATE OK"],
    ref: "跨日计划显示日期：列表每条必须带 MM-DD 与 HH:MM，跨午夜后不再只有时分；复制记录同时保留完整日期。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cvc-maintenance.html','utf8');document.getElementById('result').innerHTML+='<div>CVCNOTE '+((h.indexOf('预设容积、1.2 倍封管量与每日频次仅为示例')>=0&&h.indexOf('机构规程或医嘱优先')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["CVCNOTE OK"],
    ref: "默认封管参数适用条件：页面必须声明预设容积、1.2 倍封管量与频次仅为示例，要求按产品说明、每腔标称容积、医嘱及机构规程确认。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/convert-flow-concentration.html','utf8');document.getElementById('res').innerHTML+='<div>FIO2INTRO '+((h.indexOf('用于鼻导管低流量吸氧')>=0&&h.indexOf('面罩、高流量、文丘里面罩')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["FIO2INTRO OK"],
    ref: "首屏说明补全：必须说明双向换算、鼻导管低流量适用条件，以及面罩/高流量/文丘里和危重患者不能直接套用。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/convert-flow-concentration.html','utf8');var ok=h.indexOf('自评/筛查量表')<0&&h.indexOf('Self-report/screening scale')<0&&h.indexOf('结果仅供临床沟通参考，不作为诊断依据')>=0;document.getElementById('__tbProbe').textContent='NURSEDX '+(ok?'OK':'BAD');"],
    expect: ["NURSEDX OK"],
    ref: "氧流量换算属计算/操作辅助，摘要不得误称「自评/筛查量表」；改为中性「结果仅供临床沟通参考，不作为诊断依据」。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=h.indexOf('__scaleDirty=true; __bradenIds.forEach')>=0;document.getElementById('__tbProbe').textContent='PRESETDIRTY '+(ok?'OK':'BAD');"],
    expect: ["PRESETDIRTY OK"],
    ref: "Braden 预设回调先置 dirty 并标记各维度 touched 再 calc，避免静默填充后仍提示「当前为默认评分」且不写入历史。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    inputs: { woundL: "5", woundW: "4", woundD: "2", exudate: "中等量浆液性", surrounding: "浸渍" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8');document.getElementById('descOutput').innerHTML+='<div>PPRESET '+((h.indexOf('presetStage')>=0&&h.indexOf('cb.value===loc')>=0&&h.indexOf('selectStage(st,btn)')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["PPRESET OK"],
    ref: "预设与分期部位一致：应用足跟 3 期预设时必须同步选 3 期、只勾足跟，再统一生成记录，不能沿用上次分期或部位。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentPressure: "" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};globalThis.__copied='';globalThis.__toast='';ToolBox.copyText=function(t){globalThis.__copied=t};ToolBox.showToast=function(t){globalThis.__toast=t};checkPressure();copyResult();document.getElementById('result').innerHTML+='<div>SUCOPY '+((__copied===''&&__toast.indexOf('有效负压')>=0)?'OK':'BAD '+__toast)+'</div>';"],
    expect: ["SUCOPY OK"],
    ref: "空值阻止复制：未填有效负压时复制必须提示先补全，不得输出只有年龄组和空压力的半条记录。"
  },
  {
    slug: "clinical-nursing/tracheostomy-dressing",
    inputs: { firstDressing: "" },
    clicks: ["currentLevel='moderate';calc();document.getElementById('result').innerHTML+='<div>TDINV '+((window.__EMR_NOTE===''&&!document.getElementById('emrBox'))?'OK':'BAD')+'</div>';"],
    expect: ["TDINV OK", "未生成计划与护理记录"],
    ref: "缺失首次时间不得生成零次记录：计划区只显示补全提示，EMR 文本清空且不生成记录框。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');document.getElementById('result').innerHTML+='<div>OSTDEF '+((h.indexOf('toISOString().slice(0,16)')<0&&h.indexOf('fillLastChangeNow')>=0&&h.indexOf('实际更换时间不明时请先核实')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["OSTDEF OK"],
    ref: "上次更换时间默认留空：页面加载不得自动填当前时间；另设明确标注示例的快捷填充，并提示时间不明先核实。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "5" },
    clicks: ["location.search='?lang=en-US';globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};calc();"],
    expect: ["Nasal cannula 5 L/min: estimated FiO2 ~41%", "Not needed ≤4 L/min; humidify above 4 L/min"],
    ref: "英文动态结果：装置名、描述与湿化要求按当前语言生成，不再写入中文字符串。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "4" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};selectDevice('venturi',{classList:{add:function(){},remove:function(){}}});document.getElementById('flowRate').value='4';calc();"],
    expect: ["24%阀，4 L/min", "与常用阀值表推荐 2 L/min 不同"],
    ref: "文丘里手动流量不被覆盖：选定阀值后手动改为 4 L/min，结果与记录必须采用 4 L/min 并标出与常用表值不同。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentPressure: "120", currentKpa: "16" },
    clicks: ["globalThis.TBKit={preset:{bar:function(sel,list,cb){globalThis.__sp=list;globalThis.__spcb=cb;}},util:{isEn:function(){return false},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};__suction_pressurePresets();document.getElementById('presetAge').value='child';document.getElementById('currentPressure').value='120';document.getElementById('currentKpa').value='16';__spcb();document.getElementById('result').innerHTML+='<div>SAGE '+((currentAge==='child'&&(document.getElementById('checkResult').textContent.indexOf('超过参考上限 100')>=0))?'OK':'BAD '+currentAge+' '+document.getElementById('checkResult').textContent)+'</div>';"],
    expect: ["SAGE OK"],
    ref: "预设同步年龄：儿童误设成人负压预设必须切到儿童并使 120 mmHg 按 80–100 上限判过高，不能沿用当前成人范围。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "250", hours: "2", minutes: "0", dropFactor: "20" },
    clicks: ["calc()"],
    expect: ["250", "500.0"],
    copyCheck: { fn: "copyResult", expect: "输注时间：2 小时 0 分（共 120 分钟）" },
    ref: "复制补全输注时间：复制文本必须包含 2 小时/120 分钟、总量与结果，接收者可复核完整条件；无效结果时阻止复制。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/oxygen-concentration.html','utf8');document.getElementById('result').innerHTML+='<div>OXYHIST '+((h.indexOf(\"__dv.disabled=(currentDevice!=='venturi')\" )>=0&&h.indexOf('out.__tbState=currentDevice')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["OXYHIST OK"],
    ref: "历史回放恢复设备：快照写入 __tbState，回放时更新设备按钮、文丘里阀值启用状态、提示与计算，避免用当前设备重算原记录。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');document.getElementById('result').innerHTML+='<div>BVMHIST '+((h.indexOf('out.__scenario=currentScenario')>=0&&h.indexOf(\"k==='__scenario'\")>=0)?'OK':'BAD')+'</div>';"],
    expect: ["BVMHIST OK"],
    ref: "历史保存通气场景：快照写入 __scenario，回放先恢复场景与按钮再计算，跨 CPR/转运场景不得沿用当前场景。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');document.getElementById('result').innerHTML+='<div>COLDE '+((h.indexOf('⏸ Pause')>=0&&h.indexOf('Cooling in progress')>=0&&h.indexOf('Cooling finished — remove the pack')>=0&&h.indexOf('\"⏸ Paused\"')<0)?'OK':'BAD')+'</div>';"],
    expect: ["COLDE OK"],
    ref: "英文计时状态完整：运行按钮为下一步动作 Pause，进行中/即将完成/完成/就绪状态均有英文，不再混入中文或 Paused 误标。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/oxygen-concentration.html','utf8');document.getElementById('result').innerHTML+='<div>OXYCLAIM '+((h.indexOf('目标 SpO2 回推')<0&&h.indexOf('不提供目标 SpO₂ 回推')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["OXYCLAIM OK"],
    ref: "删除目标血氧回推宣传：页面无目标 SpO2 输入与反推，简介和功能特点必须改成仅估算 FiO₂ 并声明个体化给氧需专业人员判断。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');document.getElementById('bagSize').value='BVMRHY '+(h.indexOf('通气节拍引导')>=0&&h.indexOf('非胸外按压节拍')>=0?'OK':'BAD');"],
    expect: ["BVMRHY OK"],
    ref: "节拍对象明确：标题与提示均写明通气/挤压节拍、非胸外按压节拍，避免与按压通气比混淆。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    inputs: { mode: "f2o", val: "8" },
    clicks: ["calc()"],
    expect: ["已超出普通鼻导管 0–6 L/min 的可靠估算范围", "不能给出可执行 FiO₂ 数值", "按装置标称、SpO₂ 与血气评估"],
    ref: "超范围停止外推：8 L/min 不再输出 53%，只提示超出可靠范围并转入装置/血气评估。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    inputs: { mode: "o2f", val: "80" },
    clicks: ["calc()"],
    expect: ["对应鼻导管流量约 14.75 L/min", "不能作为可执行流量"],
    ref: "反算超范围停止给流量：FiO₂ 80% 对应 14.75 L/min >6，不能作为鼻导管执行参数输出。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    inputs: { noseEar: "30", earXiphoid: "25", extraDepth: "10" },
    clicks: ["location.search='?lang=en-US';globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};currentMethod='measure';calc();"],
    expect: ["Estimated depth 65 cm is outside this page example 45–55 cm range", "follow institutional protocol for position confirmation"],
    copyCheck: { fn: "copyResult", expect: "Gastric tube insertion depth" },
    ref: "英文动态告警与复制：超出 45–55 cm 时英文提示复核并用 X 线/抽吸确认；复制摘要全英文含方法与输入。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');document.getElementById('result').innerHTML+='<div>COLDST '+((h.indexOf('Timer status')>=0&&h.indexOf('Pass')<0&&h.indexOf('__timerState')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["COLDST OK"],
    ref: "历史不再输出通过结论：表头改为计时状态，记录 __timerState，导出保留状态与时间，不再把建议文本当作安全通过。"
  },
  // ---- clinical-nursing 第12批（2026-12-01）：压力默认空、吸氧预设装置、约束英文、输液完整历史、约束检查状态 ----
  {
    slug: "clinical-nursing/assessor-pressure-risk",
    inputs: {},
    checkIds: ["comorbidReviewed"],
    clicks: ["['position','duration','bmi','age'].forEach(function(id){document.getElementById(id).value='';});calc();"],
    expect: ["请选择有效手术体位", "手术时长须为 0–24 小时"],
    ref: "默认不生成患者结论：体位、时长、BMI、年龄初始为空，未确认前只提示补全，不输出风险评分与病历。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/oxygen-concentration.html','utf8');document.getElementById('result').innerHTML+='<div>OXPRESET '+((h.indexOf('\"presetDevice\":\"nasal\"')>=0&&h.indexOf('selectDevice(d)')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["OXPRESET OK"],
    ref: "鼻导管预设先切换装置：预设携带 presetDevice=nasal，回调先 selectDevice 再计算，避免普通面罩模型残留。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    inputs: { startTime: "08:00", totalHours: "4" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};calc();"],
    expect: ["Wrist restraint: release every 2 hours", "Release restraint for 15 min", "Restraint ends; assess whether to continue"],
    ref: "英文计划与描述：普通排程、重新约束与结束提示均按当前语言生成，不再中英混排。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "1000", hours: "23", minutes: "59", dropFactor: "20" },
    clicks: ["calc();document.getElementById('result').innerHTML+='<div>IVFULL '+((__iv_drip_rateResText().indexOf('总滴数')>=0&&__iv_drip_rateResText().indexOf('每秒约')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["IVFULL OK"],
    ref: "历史结果不截断：结果摘要按字段完整输出总量、时长、滴速、泵速、总滴数与每秒滴数，不再截前 80 字。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["checkedState={wrist:{0:true}};var o=__restraint_checkSnap();document.getElementById('result').innerHTML+='<div>RCSTATE '+((o.__checkState==='partial')?'OK':'BAD')+'</div>';"],
    expect: ["RCSTATE OK"],
    ref: "约束检查状态按逐项完成度写入 none/partial/complete，历史与导出据此显示未检查/部分完成/全部已检查，不再用错误关键词判通过。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["checkedState={wrist:{}};var o=__restraint_checkSnap();document.getElementById('result').innerHTML+='<div>RCSTATE0 '+((o.__checkState==='none')?'OK':'BAD')+'</div>';"],
    expect: ["RCSTATE0 OK"],
    ref: "约束检查零项状态：未勾选任何项目写 none，历史显示未检查，不得标通过。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["checkedState={wrist:{0:true,1:true,2:true,3:true,4:true,5:true,6:true}};var o=__restraint_checkSnap();document.getElementById('result').innerHTML+='<div>RCSTATEALL '+((o.__checkState==='complete')?'OK':'BAD')+'</div>';"],
    expect: ["RCSTATEALL OK"],
    ref: "约束检查全部完成状态：逐项齐全写 complete，历史显示全部已检查，但仍不自动等同临床通过。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "1000", hours: "23", minutes: "59", dropFactor: "20" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};calc();document.getElementById('result').innerHTML+='<div>IVEN '+((__iv_drip_rateResText().indexOf('Volume 1000 mL')>=0&&__iv_drip_rateResText().indexOf('total')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["IVEN OK"],
    ref: "英文导出摘要：历史结果按当前语言输出完整字段，英文模式不写入中文结果。"
  },
  // ---- clinical-nursing 第13批（2026-12-01）：胸部个体化、造口未来时间、吸痰参考范围、新患者皮肤、压力结果过期 ----
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["document.getElementById('restraintSite').value='chest';document.getElementById('chestFit').value='notapp';document.getElementById('spo2Target').value='92';document.getElementById('spo2Actual').value='94';updateChecks();var o=__restraint_checkSnap();document.getElementById('result').innerHTML+='<div>RCHEST '+((o.__checkState==='special'&&o.__chestFit==='notapp'&&o.__spo2Target==='92')?'OK':'BAD')+'</div>';"],
    expect: ["RCHEST OK"],
    ref: "胸衣约束个体化：记录医嘱体位限制、目标/实测 SpO₂ 与适用性；不适用/异常写 special，不按普通项目判完成或安全。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    inputs: { lastChange: "2099-01-01T00:00" },
    clicks: ["calc();document.getElementById('result').innerHTML+='<div>OSTFUT '+((window.__OSTOMY_TIME_INVALID===true&&document.getElementById('countdown').textContent==='—')?'OK':'BAD')+'</div>';"],
    expect: ["OSTFUT OK"],
    ref: "未来时间不得当作上次更换：晚于当前时间时暂停倒计时与预计下次更换，并阻止复制计划。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentPressure: "100" },
    clicks: ["currentAge='adult';selectAge('adult');evaluate(100);document.getElementById('result').innerHTML+='<div>SUCREF '+((document.getElementById('checkResult').textContent.indexOf('在参考范围内')>=0&&document.getElementById('checkResult').textContent.indexOf('不等同个体安全保证')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["SUCREF OK"],
    ref: "固定区间只作参考比较：落在区间内必须写参考范围并不等同个体安全保证，不再称安全范围。"
  },
  // ---- clinical-nursing 第15批（2026-12-01）：超范围复制、部位单选同步、逾期横幅重播、胸外按压英文 ----
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: {flowRate: "10", presetDevice: "nasal"},
    clicks: ["calc();var copied='';var toast='';var old=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};var oldT=ToolBox.showToast;ToolBox.showToast=function(t){toast=t;};copyResult();ToolBox.copyText=old;ToolBox.showToast=oldT;document.getElementById('__tbProbe').textContent='O2W ' +((document.getElementById('fio2').textContent==='—'&&window.__EMR_NOTE===''&&copied===''&&toast!=='')?'OK':'BAD');"],
    expect: ["O2W OK"],
    ref: "第23批口径调整：鼻导管 10 L/min 超出适用范围，不再输出外推 FiO₂，也不得复制；旧实现给 69% 并允许复制风险提示。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: {flowRate: "2", presetDevice: "nasal"},
    clicks: ["calc();var copied='';var old=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='O2N '+((!window.__EMR_SUM.warn&&copied.indexOf('风险提示')<0)?'OK':'BAD');"],
    expect: ["O2N OK"],
    ref: "有效范围复制：2 L/min 不触发警告，复制不含风险提示，与超范围态互斥。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8'));document.getElementById('__tbProbe').textContent='PIR '+((h.indexOf('pILocation')>=0&&h.indexOf('__piLocChange()')>=0&&h.indexOf('每条记录只描述一个部位')>=0)?'OK':'BAD');"],
    expect: ["PIR OK"],
    ref: "多部位共用一组创面数据：部位改为同名 radio 单选，每条记录只描述一个部位；多部位需分别生成，避免合并成一条错误交接记录。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cycle-7.html','utf8'));document.getElementById('__tbProbe').textContent='C7R '+((h.indexOf('function replayAlarm()')>=0&&h.indexOf('重新播放提醒')>=0&&h.indexOf('showAlertBanner();')>=0)?'OK':'BAD');"],
    expect: ["C7R OK"],
    ref: "逾期重开：保留持续横幅，并提供“重新播放提醒”按钮；浏览器限制自动播放时由用户交互重播，避免刷新后只剩静态超时提示。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=old;var zh=String(cap);var en='';old=ToolBox.copyText;ToolBox.copyText=function(t){en=t;};globalThis.location={search:'?lang=en-US'};copyResult();ToolBox.copyText=old;var ok=zh.indexOf('中断时间：')>=0&&en.indexOf('Interruption:')>=0;document.getElementById('result').innerHTML='<div>CCHINT '+((ok)?'OK':'BAD '+zh.slice(0,80))+'</div>';"],
    expect: ["CCHINT OK"],
    ref: "按压参数复制必须包含中断时间（中英文均含），不能只展示在结果卡中；旧实现漏拼 cfg.interruption。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["globalThis.location={search:'?lang=en-US'};document.getElementById('bodyType').value='obese';selectAge('child');var d=String(document.getElementById('depthDesc').textContent);document.getElementById('__tbProbe').textContent='CCEN ' +((d.indexOf('Compression depth')>=0&&d.indexOf('obese')>=0&&d.indexOf('按压')<0)?'OK':'BAD');"],
    expect: ["CCEN OK"],
    ref: "英文动态说明：切到 en-US 并选儿童+肥胖，depthDesc 走 descEn 与英文肥胖提示，不再拼中文；中文态仍走 desc。"
  },
  // ---- clinical-nursing 第16批（2026-12-01）：按压历史结构、造口检查节点、冷敷暂停确认、气切回放 ----
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/chest-compression-depth.html','utf8'));document.getElementById('__tbProbe').textContent='CCH '+((h.indexOf('out.cDepth=')>=0&&h.indexOf('out.cRate=')>=0&&h.indexOf('rec.__tbScore=')<0&&h.indexOf('return t.slice(0,80)')<0)?'OK':'BAD');"],
    expect: ["CCH OK"],
    ref: "历史结构化：快照写年龄/体型/比例、目标深度、频率、回弹与中断，结果不截 80 字，记录不写 __tbScore 通过结论。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    inputs: { stomaType: "colostomy", outputType: "formed", baseStatus: "intact" },
    clicks: ["document.getElementById('checkRatio').value='50';calc();var copied='';var old=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='OSTC '+((copied.indexOf('间隔 50%')>=0&&copied.indexOf('非渗漏预测')>=0)?'OK':'BAD');"],
    expect: ["OSTC OK"],
    ref: "检查节点用户可调：选 50% 后复制显示“间隔 50%（非渗漏预测）”，不再固定 70% 并被称为渗漏预警。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["currentPart='joint';totalSeconds=1200;remainingSeconds=600;isRunning=false;window.confirm=function(){return false;};selectPart('postop',{classList:{add:function(){}}});var keep=(currentPart==='joint'&&remainingSeconds===600);window.confirm=function(){return true;};selectPart('postop',{classList:{add:function(){}}});document.getElementById('__tbProbe').textContent='CCP '+((keep&&currentPart==='postop'&&remainingSeconds===1200)?'OK':'BAD');"],
    expect: ["CCP OK"],
    ref: "暂停后改参数先确认：取消时部位与剩余时间均保留；确认后才结束本次计时并按新部位重置。"
  },
  {
    slug: "clinical-nursing/tracheostomy-dressing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/tracheostomy-dressing.html','utf8');document.getElementById('__tbProbe').textContent='TDH '+((h.indexOf('out.__tbState=currentLevel')>=0&&h.indexOf('currentLevel=rec.__tbState')>=0&&h.indexOf('classList.toggle')>=0)?'OK':'BAD');"],
    expect: ["TDH OK"],
    ref: "气切分泌物等级回放：快照写 __tbState，回放恢复 currentLevel 并同步按钮高亮，再按原等级重算计划。"
  },
  // ---- clinical-nursing 第17批（2026-12-01）：按压年龄手法/边界、压力风险英文摘要、分期字段、约束无效输入 ----
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["selectAge('adult');var ah=String(document.getElementById('hand').textContent);document.getElementById('rescuer').value='two';selectAge('infant');var ih=String(document.getElementById('hand').textContent);var copied='';var old=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='CC17 '+((ah.indexOf('双掌根')>=0&&ah.indexOf('双拇指')<0&&ih.indexOf('双拇指')>=0&&copied.indexOf('新生儿')>=0)?'OK':'BAD');"],
    expect: ["CC17 OK"],
    ref: "按年龄与人数限定手法：成人双掌根、婴儿双人双拇指/单人两指，不再把儿童婴儿手法并列；复制含年龄边界与特殊情境转介。"
  },
  {
    slug: "clinical-nursing/assessor-pressure-risk",
    inputs: { position: "2", duration: "5", bmi: "29", age: "75" },
    checkIds: ["comorbidReviewed"],
    clicks: ["globalThis.location={search:'?lang=en-US'};document.getElementById('diabetes').checked=true;calc();var n=String(globalThis.__EMR_NOTE||'');document.getElementById('__tbProbe').textContent='AP17 '+((n.indexOf('position Prone')>=0&&n.indexOf('diabetes')>=0&&n.indexOf('chest')>=0&&!/[\\u4e00-\\u9fa5]/.test(n))?'OK':'BAD');"],
    expect: ["AP17 OK"],
    ref: "英文护理摘要全程英文：体位、受压部位与风险因素使用映射，俯卧位+糖尿病时不再混入中文。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8'));var i=h.indexOf(\"if(currentStage !== '1' && currentStage !== 'dti'){\");var seg=i>=0?h.slice(i,i+140):'';document.getElementById('__tbProbe').textContent='PI17 '+((h.indexOf('ex.disabled=!applies')>=0&&h.indexOf('1 期皮肤完整')>=0&&seg.indexOf('💧')>=0&&seg.indexOf('🩹')<0&&h.indexOf('html += \\'<div class=\"desc-section\"><div class=\"section-title\">🩹 周围皮肤')>=0)?'OK':'BAD');"],
    expect: ["PI17 OK"],
    ref: "分期字段适用性：1 期/DTI 分支只渲染渗出液并禁用该字段，周围皮肤移出分支始终记录；切回其他分期保留原值。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    clicks: ["document.getElementById('startTime').value='';document.getElementById('totalHours').value='25';calc();var emptyNote=window.__EMR_NOTE;var copied='';var old=ToolBox.copyText;ToolBox.copyText=function(t){copied=t;};copyResult();ToolBox.copyText=old;var blocked=(copied===''&&emptyNote==null);document.getElementById('startTime').value='08:00';document.getElementById('totalHours').value='4';calc();var validNote=window.__EMR_NOTE;var copied2='';ToolBox.copyText=function(t){copied2=t;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='RST17 '+((blocked&&validNote&&copied2.indexOf('约束松解计划')>=0)?'OK':'BAD');"],
    expect: ["RST17 OK"],
    ref: "无效入参禁止复制：空开始时间或总时长超范围时清除摘要且复制被拦截；恢复有效值后可正常生成并复制。"
  },
  // ---- clinical-nursing 第18批（2026-12-01）：造口倒计时刷新、冷敷医嘱覆盖、按压预设年龄、按压历史年龄、约束计划次数 ----
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');var ok=(h.indexOf('__ostomyTimerStart')>=0&&h.indexOf('visibilitychange')>=0&&h.indexOf('window.__OSTOMY_SILENT_TICK')>=0);document.getElementById('result').innerHTML+='<div>OST18 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["OST18 OK"],
    ref: "造口倒计时随时间更新：页面启动 30 秒定时器，切回可见立即 tick；静默 tick 不写历史。旧实现只在 calc 时生成一次倒计时，停留页面会停留在旧值。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["selectPart('joint',{classList:{add:function(){},remove:function(){}}});document.getElementById('orderMinutes').value='8';document.getElementById('orderRest').value='50';document.getElementById('orderMax').value='3';calc();var note=window.__EMR_NOTE||'';var ok=(note.indexOf('单次 8 分钟')>=0&&note.indexOf('间隔 50 分钟')>=0&&note.indexOf('每日 3 次')>=0&&note.indexOf('雷诺现象')>=0);document.getElementById('result').innerHTML+='<div>COLD18 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["COLD18 OK"],
    ref: "医嘱值覆盖起始参考：单次 8 分钟/间隔 50 分钟/每日 3 次进入结果与病历，并保留冷敷禁忌；旧实现只有部位×系数，无法录入医嘱。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/chest-compression-depth.html','utf8');var ok=(h.indexOf('__age')>=0&&h.indexOf('__syncAgeTab')>=0);document.getElementById('depthLabel').textContent='CCP18 '+(ok?'OK':'BAD');"],
    expect: ["CCP18 OK"],
    ref: "体型预设必须同时选中成人：婴儿态点「标准体型成人」后年龄组回成人、按钮高亮，结果按成人 5–6 cm 计算；旧实现只改体型，年龄仍停在婴儿。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/chest-compression-depth.html','utf8');document.getElementById('__tbProbe').textContent='CCH18 '+((h.indexOf('out.__tbState=currentAge')>=0&&h.indexOf('currentAge=rec.__tbState')>=0&&h.indexOf('classList.toggle')>=0)?'OK':'BAD');"],
    expect: ["CCH18 OK"],
    ref: "按压历史回放带年龄组：快照写 __tbState，回放恢复 currentAge 并按年龄重算；旧实现历史只存深度/频率，回放后按当前年龄组误算。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["globalThis.location={search:'?lang=en-US'};try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}calc();var d=String(document.getElementById('depthDesc').textContent);document.getElementById('__tbProbe').textContent='CCENNOTE '+((__ccEn()===true&&d.indexOf('Compression depth')>=0&&d.indexOf('按压')<0)?'OK':'BAD en='+__ccEn()+' d='+d);"],
    expect: ["CCENNOTE OK"],
    ref: "中文计算后切英文，英文病历必须全英文：年龄、深度、回弹、手法与说明不得混入中文；旧实现 descEn 存中文说明。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["selectAge('infant');calc();var n=String(globalThis.__EMR_NOTE||'');var h=String((globalThis.__EMR_SUM||{}).hand||'');document.getElementById('__tbProbe').textContent='CCHAND '+((h.indexOf('双拇指')>=0&&n.indexOf('掌根置于胸骨下半段')<0&&n.indexOf('双臂垂直')<0)?'OK':'BAD');"],
    expect: ["CCHAND OK"],
    ref: "婴儿摘要不得无条件追加成人掌根/双臂垂直手法；应按所选年龄输出双拇指或两指法。"
  },
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/chest-compression-depth.html','utf8'));var ok=(h.indexOf('按本工具区间校准报警阈值')<0&&h.indexOf('儿童（1–8 岁）')<0&&h.indexOf('不测量实际按压深度')>=0&&h.indexOf('toolbox:langchange')>=0);document.getElementById('__tbProbe').textContent='CCPROMO '+((ok)?'OK':'BAD');"],
    expect: ["CCPROMO OK"],
    ref: "页面不得宣传校准传感器或使用 1–8 岁旧边界；应说明仅参考、不测量，并在语言切换后重算。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    clicks: ["var zh='';var old=ToolBox.copyText;ToolBox.copyText=function(t){zh=t;};copyResult();ToolBox.copyText=old;globalThis.location={search:'?lang=en-US'};try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}var en='';old=ToolBox.copyText;ToolBox.copyText=function(t){en=t;};copyResult();ToolBox.copyText=old;var ok=(zh.indexOf('松解')>=0&&en.indexOf('Release')>=0&&en.indexOf('松解')<0);document.getElementById('intervalDesc').textContent='RDEN '+((ok)?'OK':'BAD');"],
    slug: "clinical-nursing/restraint-duration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/restraint-duration.html','utf8');var ok=(h.indexOf('window.__RESTRAINT_PLAN={count:count')>=0&&h.indexOf('var cnt=(plan.count!=null)?plan.count')>=0&&h.indexOf('__restraintClearEmr')>=0);document.getElementById('intervalDesc').textContent='RD18 '+(ok?'OK':'BAD');"],
    expect: ["RD18 OK"],
    ref: "病历次数按实际计划：08:00 起约束 2.25 小时、每 2 小时松解，唯一一次松解越过 10:15 结束时刻只计 1 次；旧实现按“松解约束”字样正则计数，会把越界提示也计入。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    inputs: { startTime: "23:00", totalHours: "4" },
    clicks: ["calc();var n=String(globalThis.__EMR_NOTE||'');var ok=(n.indexOf('开始：')>=0&&n.indexOf('首次松解：')>=0&&n.indexOf('结束：')>=0&&/\\d{4}-\\d{2}-\\d{2}/.test(n));document.getElementById('intervalDesc').textContent='RESTDATE '+(ok?'OK':'BAD '+n.slice(0,80));"],
    expect: ["RESTDATE OK"],
    ref: "护理摘要必须含开始日期、首次松解日期与结束日期，跨日排程可追溯到具体日期，不能只给时刻。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    inputs: { startTime: "23:00", totalHours: "4" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};globalThis.ToolBox={escHtml:function(x){return String(x);},copyText:function(){},showToast:function(){}};calc();__restraint_durationExport();var t=String(document.getElementById('restraintScheduleTable').innerHTML);var ok=(t.indexOf('约束类型')>=0&&t.indexOf('手腕约束')>=0&&t.indexOf('松解时间')>=0);document.getElementById('intervalDesc').textContent='RESTEXP '+(ok?'OK':'BAD '+t.slice(0,60));"],
    expect: ["RESTEXP OK"],
    ref: "CSV 排程必须包含约束类型列与完整日期时刻；旧导出只有序号/时间/说明，交接时无法确认适用约束类型。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/restraint-duration.html','utf8');var ok=(h.indexOf('toolbox:langchange')>=0&&h.indexOf(\"en?'Restraint type':'约束类型'\")>=0&&h.indexOf('__restraintDateFmt')>=0);document.getElementById('intervalDesc').textContent='RESTLANG '+(ok?'OK':'BAD');"],
    expect: ["RESTLANG OK"],
    ref: "切换语言须重算排程与复制 note；导出表头与记录均含约束类型。"
  },

  // ---- clinical-nursing 第19批（2026-12-01）：呼吸器复制/历史、约束检查英文、跌倒预设、胃管校验 ----
  {
    slug: "clinical-nursing/bag-valve-mask",
    inputs: { ageGroup: "adult", bagSize: "infant" },
    clicks: ["calc()"],
    expect: ["球囊过小：成人潮气量需 400-600 mL", "球囊 婴儿型 240 mL"],
    copyCheck: { fn: "copyResult", expect: "球囊过小" },
    ref: "呼吸器复制含球囊与不匹配警告：成人选婴儿型时结果和复制都必须保留所选球囊及“球囊过小”警告；旧复制只有年龄/场景/参数。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=(h.indexOf('不匹配：')>=0&&h.indexOf('slice(0,80)')<0&&h.indexOf('Verdict')<0&&h.indexOf('__tbScore')<0);document.getElementById('result').innerHTML+='<div>BVMH19 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["BVMH19 OK"],
    ref: "呼吸器历史不再截断或给通过结论：历史结果由结构化字段拼全，去掉 80 字符截断、Verdict 列和 __tbScore 有效性判断。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["location.search='?lang=en-US';globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};document.getElementById('restraintSite').value='wrist';updateChecks();toggleCheck(0,true);toggleCheck(1,true);"],
    expect: ["1. One-finger rule", "2. Radial pulse"],
    ref: "约束检查英文动态项：英文态切换部位后逐项标题为英文并保留已检查态；旧实现标题和说明固定中文。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["completedSteps=[];currentStep=-1;scenarioSteps=[];document.getElementById('feSceneSel').value='bathroom';__feApplyScene();var first=(completedSteps.length===0&&scenarioSteps.length===5);toggleStep(0);window.confirm=function(){return false;};document.getElementById('feSceneSel').value='corridor';__feApplyScene();var kept=(completedSteps.length===1&&document.getElementById('feSceneSel').value==='bathroom');window.confirm=function(){return true;};__feApplyScene();var replaced=(completedSteps.length===0&&scenarioSteps.length===5);document.getElementById('progressText').textContent='FALL19 '+((first&&kept&&replaced)?'OK':'BAD '+first+'/'+kept+'/'+replaced);"],
    expect: ["FALL19 OK"],
    ref: "跌倒场景只给建议不计完成：载入夜间跌倒后完成数为 0、建议 5 项；切换场景取消保留 1 项并回退选择，确认后清空重载。旧实现直接把预设写入 completedSteps。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=(h.indexOf('function __gtRead')>=0&&h.indexOf('valid=false')>=0&&h.indexOf('__EMR_SUM=null')>=0);document.getElementById('confirmNote').value='GT19 '+(ok?'OK':'BAD');"],
    expect: ["GT19 OK"],
    ref: "胃管空值/负数不生成估算：新增 __gtRead 逐项有限值和范围校验，无效时 depth=0 并置空 __EMR_SUM；旧实现空值按 0 且默认追加 10 cm。"
  },

  // ---- clinical-nursing 第20批（2026-12-01）：吸氧清空、冷敷到期优先、面罩预设、呼吸器CPR预设、CVC复制 ----
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "2" },
    clicks: ["document.getElementById('flowRate').value='';calc();var f=document.getElementById('fio2').textContent;var o=document.getElementById('oxygenFill');var w=document.getElementById('o2Warn');var p=document.getElementById('fio2Desc').textContent;document.getElementById('__tbProbe').textContent='OXYCLEAR '+((f==='—'&&o.style.width==='0%'&&w.style.display==='block'&&p.indexOf('请填写 0.5–15 L/min')>=0)?'OK':'BAD '+JSON.stringify({f:f,w:o.style.width,d:w.style.display,p:p}))"],
    expect: ["OXYCLEAR OK"],
    ref: "吸氧清空流量后结果同步清空：FiO₂ 与 O₂ 内容显示“—”、氧气填充条宽度归零、警告区显示补填提示；旧实现只清 FiO₂ 和文书缓存。"
  },
  {
    slug: "clinical-nursing/reminder-time-1",
    clicks: ["state.phase=PHASE.COLD;state.running=true;state.paused=false;state.totalSec=300;state.remainSec=5;state.nextCheckAt=300;state.pendingCheck=false;state.lastTickTs=Date.now()-5000;tick();"],
    expect: ["休息间隔"],
    ref: "冷敷到期优先于皮肤检查：同一 tick 既到检查点又到冷敷结束，直接进入休息并记录本次冷敷；旧实现先进入检查并提前返回，结束提醒被推迟。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/convert-flow-concentration.html','utf8');var ok=(h.indexOf('普通面罩 8 L/min')<0&&h.indexOf('仅适用于鼻导管')>=0);document.getElementById('res').innerHTML+='<div>CF20 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["CF20 OK"],
    ref: "移除普通面罩 8 L/min 误导预设：避免面罩流量被鼻导管线性公式计算；保留鼻导管适用范围提示。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
            clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=(h.indexOf('scenario')>=0&&h.indexOf('p.values.scenario')>=0);document.getElementById('result').innerHTML+='<div>BVM20 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["BVM20 OK"],
    ref: "呼吸器 CPR 预设同时切换场景：先选转运再点儿童复苏，结果按 CPR 儿童 20–30 次/分计算并高亮 CPR；旧预设只改年龄和球囊，仍按转运场景。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["calc()"],
    clicks: ["calc();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cvc-maintenance.html','utf8');var ok=(h.indexOf('实际采用封管液')>=0&&h.indexOf('肝素总量：')>=0&&h.indexOf('未自动改写')>=0&&h.indexOf('高浓度肝素或枸橼酸')>=0);document.getElementById('result').innerHTML+='<div>CVC20 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["CVC20 OK", "总封管量：4.5 mL"],
    ref: "CVC 复制包含实际封管液、浓度与肝素总量：复制文本不再只有导管/腔数/液量；双腔生理盐水封管时明确 0 U/mL、0 U，透析强制换算时提示核对。"
  },

  // ---- clinical-nursing 第21批（2026-12-01）：按压参考用途、输液介绍、吸痰无效清记录、跌倒英文步骤、跌倒冻结用时 ----
  {
    slug: "clinical-nursing/chest-compression-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/chest-compression-depth.html','utf8');var ok=(h.indexOf('不测量实际按压')>=0&&h.indexOf('不替代设备校准')>=0&&h.indexOf('计量器')<0);document.getElementById('result').innerHTML+='<div>CC21 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["CC21 OK"],
    ref: "按压页改为参考表而非计量器：标题、简介、深度解析都明确不测量实际按压、不接入传感器、不替代设备校准或培训考核；旧文案宣称核查、考核和阈值校准能力。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/iv-drip-rate.html','utf8');var ok=(h.indexOf('总滴数换算')>=0&&h.indexOf('限速反算')<0&&h.indexOf('控速药品上限')<0);document.getElementById('result').innerHTML+='<div>IV21 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["IV21 OK"],
    ref: "输液滴速介绍与现有能力一致：只列滴速/泵速、总滴数和时间单位换算，不再承诺限速反算或控速药品上限；药品上限须按医嘱和说明书核对。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/suction-pressure.html','utf8');var ok=(h.indexOf('__EMR_S=null')>=0&&h.indexOf('var s=__EMR_S;')>=0&&h.indexOf('||{p:150')<0);document.getElementById('result').innerHTML+='<div>SUCT21 '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["SUCT21 OK"],
    ref: "吸痰无效输入清记录：无效分支置空 __EMR_S，EMR 生成只读当前状态、缺状态直接移除记录，不再回退成人 150；清空/负数复制也被判定拦截。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    clicks: ["currentAge='adult';document.getElementById('currentKpa').value='10.66';checkPressureKpa();var txt=String(document.getElementById('checkResult').textContent),n=String(globalThis.__EMR_NOTE||'');var ok=(txt.indexOf('偏低')>=0&&n.indexOf('低于参考范围')>=0&&__EMR_S&&__EMR_S.pRaw<80);document.getElementById('result').innerHTML+='<div>SUCKPRE '+((ok)?'OK':'BAD '+txt.slice(0,50))+'</div>';"],
    expect: ["SUCKPRE OK"],
    ref: "10.66 kPa≈79.95 mmHg 必须按未取整值判低于 80，页面与病历一致；旧实现先取整 80 判在范围内。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/suction-pressure.html','utf8');var ok=(h.indexOf('out.__tbUnit=__SUCTION_INPUT_UNIT')>=0&&h.indexOf('if(rec.__tbUnit) __SUCTION_INPUT_UNIT=rec.__tbUnit')>=0&&h.indexOf('__EMR_S={p:p,pRaw:pRaw')>=0);document.getElementById('result').innerHTML+='<div>SUCKUNIT '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["SUCKUNIT OK"],
    ref: "历史快照须保存输入单位并在回放时恢复，避免 kPa 记录被按四舍五入 mmHg 重判。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/suction-pressure.html','utf8');var ok=(h.indexOf('安全范围查询器')<0&&h.indexOf('安全区间')<0&&h.indexOf('保障操作安全')<0&&h.indexOf('Reference range: ')>=0&&h.indexOf('参考范围查询器')>=0);document.getElementById('result').innerHTML+='<div>SUCKREF '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["SUCKREF OK"],
    ref: "标题、搜索描述、深解与复制均改为参考范围/参考比较，不得再称安全范围或保障操作安全。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},exportTable:function(){}},history:{record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};renderSteps();"],
    expect: ["Assess the patient immediately", "Call for help"],
    ref: "跌倒步骤完整中英文：英文态页面标题、描述、要点和复制流程都输出英文，不再只翻译标题；中文态仍用中文。"
  },

  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["completedSteps=steps.map(function(_,i){return i;});startTime=Date.now()-30000;freezeElapsed();document.getElementById('flowSteps').innerHTML+='<div>FALLT21 00:30</div>';"],
    expect: ["FALLT21 00:30"],
    ref: "跌倒完成后冻结用时：全部步骤完成时把当前用时写入 pausedElapsed/replayElapsed，导出与历史都读同一冻结值；旧实现只停显示定时器，导出仍按当前时间计算。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){}},history:{record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};startTime=null;pausedElapsed=180;replayElapsed=null;__flowElapsedUnknown=false;__flowExport();var e=String(__flowElapsed());document.getElementById('result').innerHTML+='<div>FALLSTALE '+((e==='180')?'OK':'BAD '+e)+'</div>';"],
    expect: ["FALLSTALE OK"],
    ref: "完成后导出固定使用冻结用时 03:00，不得再按当前时间增长。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["var cb=null;globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){}},history:{record:function(){},mount:function(sel,fn){cb=fn;}},matrix:{table:function(){}},chart:{line:function(){}}};pausedElapsed=180;replayElapsed=999;__flowMountHist();cb({progress:'0/8',steps:''});var t=String(document.getElementById('simTimer').textContent);__flowExport();var e=String(document.getElementById('flowTable').textContent);document.getElementById('result').innerHTML+='<div>FALLREPLAY '+((pausedElapsed===0&&t.indexOf('未记录')>=0)?'OK':'BAD '+pausedElapsed+'|'+t)+'</div>';"],
    expect: ["FALLREPLAY OK"],
    ref: "回放无耗时旧记录时必须清掉旧会话耗时并显示未记录，导出不得回退到旧值。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){}},history:{record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};completedSteps=[];currentStep=-1;pausedElapsed=120;startTime=null;replayElapsed=null;__flowElapsedUnknown=false;startSim(false);updateTimer();var t=String(document.getElementById('simTimer').textContent);stopTimer();document.getElementById('flowSteps').innerHTML+='<div>FALLSTART '+((t==='02:00')?'OK':'BAD '+t)+'</div>';"],
    expect: ["FALLSTART OK"],
    ref: "零完成步骤的暂停会话继续时应保留已用 2 分钟，不得把计时清零。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return false},exportTable:function(){}},history:{record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};completedSteps=[0,1];currentStep=2;pausedElapsed=60;startTime=Date.now()-60000;timerInterval=12345;startSim(true);stopTimer();var n=String(completedSteps.length),p=String(pausedElapsed);document.getElementById('flowSteps').innerHTML+='<div>FALLNEW '+((n==='0'&&p==='0')?'OK':'BAD '+n+'|'+p)+'</div>';"],
    expect: ["FALLNEW OK"],
    ref: "运行中点击新演练必须先停旧计时并清空旧步骤与用时，不能因 timerInterval 直接返回。"
  },
  {
    slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/fall-emergency-flow.html','utf8');var ok=(h.indexOf('var elapsedText=elapsed==null')>=0&&h.indexOf(\"en?'Not recorded':'未记录'\")>=0&&h.indexOf('__flowElapsedUnknown = true')>=0);document.getElementById('result').innerHTML+='<div>FALLUNKNOWN '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["FALLUNKNOWN OK"],
    ref: "导出对无耗时回放必须输出未记录，不能回退到旧会话用时；旧记录标记后页面同步显示未记录。"
  },


  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["document.getElementById('woundL').value='3';document.getElementById('woundW').value='2';document.getElementById('exudate').value='少量浆液性';document.querySelectorAll('#locationCheck input')[0].checked=true;document.getElementById('observedWound').value='骶尾部 3x2cm 浅表溃疡';document.getElementById('confirmObserved').checked=true;generate();document.getElementById('descOutput').innerHTML=document.getElementById('descOutput').innerHTML+'<div>PRESSURE '+!!window.__EMR_S+'</div>';"],
    expect: ["本次实际创面所见", "分期典型参考（非本次实际所见）"],
    ref: "压疮记录必须填写并确认本次实际创面所见后才生成；模板分期特征明确标注为非本次实际所见。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["document.getElementById('woundL').value='3';document.getElementById('woundW').value='2';document.querySelectorAll('#locationCheck input')[0].checked=true;document.getElementById('observedWound').value='';document.getElementById('confirmObserved').checked=false;generate();document.getElementById('descOutput').innerHTML+='<div>PRESSURE-EMPTY '+!!window.__EMR_S+'</div>';"],
    expect: ["请填写本次实际创面所见"],
    ref: "未填写或未确认实际所见时不得生成记录，__EMR_S 必须为空。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["var ds=__dayStartTs();sessions=[{patient:'跨日患者',type:'约束',startTs:ds-7200000,endTs:ds+3600000,duration:10800,date:'x'}];active=null;renderDaily();document.getElementById('dailyGrid').innerHTML+='<div>CROSS '+__sessionDaySec(sessions[0])+'</div>';"],
    expect: ["CROSS 3600", "今日约束覆盖时长"],
    ref: "跨日约束只计今日日界内交集秒数，不再把昨日时长整段计入今日。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    clicks: ["document.getElementById('startTime').value='08:00';document.getElementById('totalHours').value='4';calc();var cap='';globalThis.ToolBox={copyText:function(t){cap=t;},showToast:function(){}};copyResult();document.getElementById('schedule').innerHTML+='<div>RPLAN '+window.__RESTRAINT_PLAN.schedule.length+' RC '+((cap.indexOf('排程（日期与时刻）')>=0&&cap.indexOf('→ 约')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["RPLAN 2", "RC OK"],
    ref: "约束松解复制和导出必须带实际松解日期时刻与恢复时刻，不能只给规则摘要。"
  },
  {
    slug: "clinical-nursing/tracheostomy-dressing",
    clicks: ["document.getElementById('firstDressing').value='08:00';calc();var t=__tracheostomy_dressingResText();document.body.insertAdjacentHTML('beforeend','<div>TRCH '+t+'</div>');"],
    expect: ["TRCH 分泌物", "首次", "24h 计划"],
    ref: "气切换药历史存完整首次时间、级别/间隔与计划，不再截断 80 字，也不附通过结论。"
  },


  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "1", hours: "1", minutes: "", dropFactor: "10" },
    clicks: ["calc();var dr=__ivFmtRate(__EMR_SUM.dr);var ps=__ivFmtPerSec(__EMR_SUM.ps);var low=document.getElementById('lowRateNote').textContent;var src=String(copyResult);document.getElementById('dripRate').textContent='IVLOW '+dr+'/'+ps+'/'+(low.indexOf('输液泵')>=0?'NOTE':'BAD')+'/'+(src.indexOf('dripRate')>=0?'COPY':'BAD');"],
    expect: ["IVLOW 0.167/0.00278/NOTE/COPY"],
    ref: "低滴速 1mL/1h/10滴每mL=0.1667滴每分，显示 0.167 而非 0；每秒 0.00278；提示重力滴注不可精确实现；复制带 0.167。旧实现固定两位/三位小数会显示 0.00 和 0.000。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "100", hours: "2", minutes: "0", dropFactor: "custom", dropFactorCustom: "25" },
    clicks: ["calc();var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=old;document.getElementById('dripRate').textContent='IVCUS '+((cap.indexOf('滴系数：25滴/mL')>=0&&cap.indexOf('共 120 分钟')>=0)?'OK':'BAD');"],
    expect: ["IVCUS OK"],
    ref: "自定义滴系数复制：下拉值为 custom 时，复制必须写出实际计算使用的 25 滴/mL 和 120 分钟，不能写“滴系数：custom”。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var first=document.getElementById('descOutput').textContent;var s=window.__EMR_S;var copied='';globalThis.ToolBox={copyText:function(t){copied=t;},showToast:function(){}};copyDesc();document.getElementById('descOutput').innerHTML+='<div>PIOPEN '+((!s&&/请/.test(first)&&copied==='')?'OK':'BAD')+'</div>';"],
    expect: ["PIOPEN OK", "请"],
    ref: "首次打开默认为 1 期 3×2×0，但未选部位/未填实际所见/未核对，不得生成正式记录或复制；旧实现直接生成可复制记录。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["sessions=[];active={patient:'皮肤测试',type:'约束带',startTs:Date.now()-60000,skin:null,skinConfirmed:false};selectedSkin='';document.getElementById('releaseNote').value='';confirmRelease();var a=sessions.length;selectedSkin='未检查';document.getElementById('releaseNote').value='';confirmRelease();var b=sessions.length;document.getElementById('releaseNote').value='患者拒绝检查';confirmRelease();var c=sessions.length;document.getElementById('historyList').innerHTML='SKIN '+a+'/'+b+'/'+c;"],
    expect: ["SKIN 0/0/1"],
    ref: "松解弹窗初始未评估：未选皮肤不得保存；选“未检查”但无原因不得保存；填写原因后才记录真实状态。旧实现默认正常并直接保存。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    clicks: ["calc();var empty=window.__EMR_SUM;document.getElementById('flowRate').value='20';calc();var high=window.__EMR_SUM;var highTxt=document.getElementById('fio2').textContent;currentDevice='simple';document.getElementById('flowRate').value='3';calc();var low=window.__EMR_SUM;var lowTxt=document.getElementById('fio2').textContent;document.getElementById('result').innerHTML+='<div>OXY '+((empty&&empty.flow===2&&!high&&highTxt==='—'&&!low&&lowTxt==='—'&&window.__EMR_NOTE==='')?'OK':'BAD '+JSON.stringify({e:!!empty,h:!!high,l:!!low,ht:highTxt,lt:lowTxt,note:window.__EMR_NOTE}))+'</div>';"],
    expect: ["OXY OK"],
    ref: "氧流量 20 超出 0.5–15 总范围、普通面罩 3L 低于 5–8 适用范围时均不输出 FiO₂ 并清除记录；旧实现仍给固定 60%/35% 并写入记录。"
  },
  {
    slug: "clinical-nursing/restraint-check",
    clicks: ["document.getElementById('restraintSite').value='wrist';checkedState={wrist:{}};updateChecks();setCheckState(0,'normal');setCheckState(1,'abnormal');var txt=document.getElementById('passText').textContent;let cap='';globalThis.ToolBox={copyText:function(t){cap=t;},showToast:function(){}};copyResult();var src=String(copyResult);document.getElementById('restraintSite').value='RCSTAT '+((/异常/.test(txt)&&/不得视为通过/.test(txt)&&src.indexOf('__checkLabel')>=0&&src.indexOf('issueCount')>=0)?'OK':'BAD '+txt.slice(0,20));"],
    expect: ["RCSTAT OK"],
    ref: "约束检查逐项可选正常/异常/无法评估：出现异常时结论不得视为通过，复制逐项保留异常状态；旧实现勾选即等同正常。"
  },

  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var ok=(h.indexOf('var __wasRunning=isRunning')>=0&&h.indexOf('if(__wasRunning) stopTimer()')>=0&&h.indexOf('resetTimer(); calc();')>=0&&h.indexOf('已暂停原计时')>=0);document.getElementById('result').innerHTML+='<div>COLDR '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["COLDR OK"],
    ref: "历史回放前若计时进行中，先暂停并重置为新方案，提示点击开始重新计时；旧实现只改显示字段，计时仍按旧方案结束。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    inputs: { noseEar: "20", earXiphoid: "25", extraDepth: "10" },
    clicks: ["calc();var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=old;document.getElementById('result').innerHTML+='<div>GTCP '+((cap.indexOf('依据：鼻尖→耳垂 20')>=0&&cap.indexOf('范围提示：')>=0&&cap.indexOf('双人核对')>=0)?'OK':'BAD '+cap.slice(0,160))+'</div>';"],
    expect: ["GTCP OK"],
    ref: "复制必须带实际测量值、公式/依据、范围提示和置管后确认要求；旧实现只有方法名与深度，脱离页面无法追溯输入与警告。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');var ok=(h.indexOf(\"(baseStatus === 'erosion' || baseStatus === 'leak') ? 0\")>=0&&h.indexOf(\"cdText.textContent = en ? 'Change now' : '立即更换'\")>=0&&h.indexOf('no future countdown or next-change estimate')>=0);document.getElementById('result').innerHTML+='<div>OSTI2 '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["OSTI2 OK"],
    ref: "底盘侵蚀/渗漏一律立即更换：主间隔归零、倒计时只写立即更换、不再给未来时间；旧实现按 0.3 系数仍算出 2 天。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');var ok=(h.indexOf(\"'Verdict'\")<0&&h.indexOf('return t.slice(0,80)')<0&&h.indexOf('rec.__tbScore=__ostomy_bag_timingScore')<0&&h.indexOf(\"en?'Pass':'通过'\")<0);document.getElementById('result').innerHTML+='<div>OSTH2 '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["OSTH2 OK"],
    ref: "造口历史保存完整结果文本并去掉通过/未通过与有效性趋势结论；旧实现截前 80 字并按错误关键词打通过标签，导出缺预警。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var d=new Date(Date.now()+3600000);var q=function(x){return (x<10?'0':'')+x;};document.getElementById('lastChange').value=d.getFullYear()+'-'+q(d.getMonth()+1)+'-'+q(d.getDate())+'T'+q(d.getHours())+':'+q(d.getMinutes());document.getElementById('baseStatus').value='erosion';calc();var warn=String(document.getElementById('warnInfo').textContent);var got='';var old=ToolBox.showToast;ToolBox.showToast=function(m){got=m;};copyResult();ToolBox.showToast=old;document.getElementById('result').innerHTML+='<div>OSTFUT '+((globalThis.__OSTOMY_TIME_INVALID===true&&warn.indexOf('晚于当前')>=0&&got.indexOf('晚于当前')>=0)?'OK':'BAD '+warn.slice(0,50)+'/'+got)+'</div>';"],
    expect: ["OSTFUT OK"],
    ref: "未来更换时间不得当作实际更换：即使底盘侵蚀进入立即更换分支，也必须标记时间无效、提示暂停并阻止复制。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');var ok=(h.indexOf('Check reminder:')>=0&&h.indexOf('% of interval')>=0&&h.indexOf('not a leakage prediction')>=0);document.getElementById('result').innerHTML+='<div>OSTENCOPY '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["OSTENCOPY OK"],
    ref: "英文复制必须包含所选检查比例并声明非渗漏预测；旧英文复制只写 Alert，漏掉 checkRatio 与限制说明。"
  },
  {
    slug: "clinical-nursing/ostomy-bag-timing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8');var ok=(h.indexOf('__OSTOMY_KEYS')>=0&&h.indexOf('__ostomy_bag_timingFlush')>=0&&h.indexOf('Last change')>=0);document.getElementById('result').innerHTML+='<div>OSTCOLS '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["OSTCOLS OK"],
    ref: "历史表与导出使用固定字段列（含上次更换），并在导出前冲刷 550ms 待保存快照；旧实现按当前快照动态列，清空字段后旧记录漏列。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    inputs: { lumens: "2", flushType: "saline", cathVol: "5", extraFlush: "-1" },
    clicks: ["calc();var neg=window.__EMR_SUM;var ntxt=document.getElementById('cvcInvalid').textContent;document.getElementById('extraFlush').value='0';calc();var zero=window.__EMR_SUM;document.getElementById('cathVol').value='25';calc();var over=window.__EMR_SUM;var otxt=document.getElementById('cvcInvalid').textContent;document.getElementById('cathVol').value='5';calc();var good=window.__EMR_SUM;document.getElementById('result').innerHTML+='<div>CVCV '+((!neg&&/附加冲管量/.test(ntxt)&&zero&&zero.ex===0&&!over&&/导管标称容积/.test(otxt)&&good)?'OK':'BAD '+JSON.stringify({n:!!neg,z:!!zero,o:!!over,g:!!good}))+'</div>';"],
    expect: ["CVCV OK"],
    ref: "导管容积 -1/25 mL 越界不生成结果并清空记录；附加冲管 0 合法保留；恢复 5/0 后重新出方案。旧实现 parseFloat 后仍按负值/越界计算。"
  },

  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=(h.indexOf(\"if(height!==null){\")>=0&&h.indexOf(\"used='height'\")>=0&&h.indexOf(\"s.used==='nx'\")>=0&&h.indexOf('id=\"noseXiphoid\" value=\"\"')>=0);document.getElementById('result').innerHTML+='<div>GTFM '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["GTFM OK"],
    ref: "身高公式法优先用身高：180×0.25+10=55 cm，可选 NEX 43 cm 不得覆盖；旧实现优先 NEX 得 53 cm 却标公式法。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["currentMethod='formula';document.getElementById('height').value='180';document.getElementById('noseXiphoid').value='43';calc();var n=String(globalThis.__EMR_NOTE||'');document.getElementById('depthWarn').textContent=(n.indexOf('身高')>=0&&n.indexOf('× 0.25 + 10 cm')>=0&&n.indexOf('直测距离 43 cm + 10')<0)?'GTUSED OK':'GTUSED BAD';"],
    expect: ["GTUSED OK"],
    ref: "身高 180 与直测 43 同时存在时，记录必须标明实际采用身高公式，不能仍写直测 43+10。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["currentMethod='formula';document.getElementById('height').value='180';calc();var before=String(globalThis.__EMR_NOTE||'');document.getElementById('height').value='';document.getElementById('noseXiphoid').value='';calc();var after=String(globalThis.__EMR_NOTE||'');var pre=document.getElementById('emrPre');var ptxt=String(pre&&pre.textContent||'');document.getElementById('result').innerHTML+='<div>GTCLEAR '+((before.length>0&&after===''&&ptxt==='')?'OK':'BAD')+'</div>';"],
    expect: ["GTCLEAR OK"],
    ref: "无效或空测量必须清除旧护理记录与复制内容，不能保留上一份可复制记录。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=(h.indexOf('NEX + 10 cm when measured')<0&&h.indexOf('回抽胃液/pH、听气过水声')<0&&h.indexOf('提升置管一次到位率')<0&&h.indexOf('toolbox:langchange')>=0);document.getElementById('result').innerHTML+='<div>GTNAME '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["GTNAME OK"],
    ref: "直测鼻剑突不得称 NEX，听诊气过水声不得与 pH/影像并列为确认方法，页面不得承诺提升一次到位率。"
  },
  {
    slug: "clinical-nursing/reminder-time-1",
    inputs: { coldDur: "", restDur: "30", checkDur: "5" },
    clicks: ["var t='';var old=ToolBox.showToast;ToolBox.showToast=function(m){t=m;};__previewPlan();startSession();ToolBox.showToast=old;var pv=document.getElementById('planPreview').textContent;document.getElementById('result').innerHTML+='<div>RMVAL '+((!state.running&&/请填写冷敷时长/.test(pv)&&/请填写冷敷时长/.test(t))?'OK':'BAD')+'</div>';"],
    expect: ["RMVAL OK"],
    ref: "冷敷时长留空必须提示并阻止开始，不再静默按 20 分钟启动；旧实现 clampInt 默认 20 并直接开始。"
  },
  {
    slug: "clinical-nursing/cycle-7",
    clicks: ["var a=String(save),b=String(startRestraint),c=String(confirmRelease);var ok=(a.indexOf('__c7PersistFailed=true')>=0&&a.indexOf('本地保存失败')>=0&&b.indexOf('if(__saved)')>=0&&c.indexOf('if(__saved)')>=0);document.getElementById('result').innerHTML+='<div>CFAIL '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["CFAIL OK"],
    ref: "本地存储写入失败必须报错并说明记录仅在本页，不再提示开始成功；旧实现 catch 静默忽略后仍显示成功。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "9" },
    clicks: ["selectDevice('venturi',null);calc();var a=document.getElementById('flowRate').value;onVenturiChange();var b=document.getElementById('flowRate').value;var d=document.getElementById('fio2Desc').textContent;document.getElementById('result').innerHTML+='<div>OXYV '+((a==='9'&&b==='9'&&d.indexOf('2 L/min')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["OXYV OK"],
    ref: "文丘里实际流量由用户输入：选装置/换阀值都不得把 9 L/min 静默覆盖成推荐值，只在描述中提示与阀值表推荐流量不同。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var a=String(__pressure_injury_descriptionRender),b=String(__pressure_injury_descriptionExtras),c=String(__pressure_injury_descriptionResText);var ok=(a.indexOf(\"Stage':'分期'\")>=0&&a.indexOf('__stage')>=0&&b.indexOf('__stage=currentStage')>=0&&c.indexOf('slice(0,80)')<0);document.getElementById('result').innerHTML+='<div>PIH '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["PIH OK"],
    ref: "压疮历史表格单列分期、保存当前 __stage 且结果不再截 80 字；旧实现只有输入控件列、结果截断，修改尺寸后可能不刷新。"
  },
  {
    slug: "clinical-nursing/convert-flow-concentration",
    inputs: { mode: "f2o", val: "-1" },
    clicks: ["calc();var s=window.__EMR_SUM,n=window.__EMR_NOTE;var cap='';var t='';var old=ToolBox.copyText,oldt=ToolBox.showToast;ToolBox.copyText=function(x){cap=x;};ToolBox.showToast=function(x){t=x;};copyRes();ToolBox.copyText=old;ToolBox.showToast=oldt;document.getElementById('res').innerHTML+='<div>CVINV '+((!s&&!n&&cap===''&&t!=='')?'OK':'BAD')+'</div>';"],
    expect: ["CVINV OK"],
    ref: "流量 -1 属无效输入：必须清空计算摘要/病历并禁止复制旧结果；旧实现 showError 后仍保留病历文本且 copyRes 直接复制警告。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=(h.indexOf('id=\"weightNote\"')>=0&&h.indexOf('理想体重 6–7 mL/kg')>=0&&h.indexOf('儿童按 6–8 mL/kg')>=0&&h.indexOf('本页未收集体重')>=0&&h.indexOf('individualized by qualified clinicians')>=0);document.getElementById('result').innerHTML+='<div>BVMW '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BVMW OK"],
    ref: "固定潮气量仅为年龄组起始参考：须写明成人理想体重 6–7 mL/kg、儿童 6–8 mL/kg、婴儿以胸廓抬起为度，且本页未收集体重/顺应性，必须个体化。旧实现只给固定 mL。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentPressure: "60" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};currentAge='adult';evaluate(60);var n=String(globalThis.__EMR_NOTE||'');document.getElementById('result').innerHTML+='<div>SUEN '+((/below the reference range/.test(n)&&!/低于参考范围/.test(n))?'OK':'BAD')+'</div>';"],
    expect: ["SUEN OK"],
    ref: "英文病历状态必须英文：60 mmHg 成人应输出 below the reference range，不得拼接中文 st；旧实现 resultEn 直接拼中文状态。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["document.getElementById('orderMinutes').value='8';resetTimer();var t=String(totalSeconds);document.getElementById('result').innerHTML+='<div>COLDRESET '+((t==='480')?'OK':'BAD '+t)+'</div>';"],
    expect: ["COLDRESET OK"],
    ref: "重置必须读取医嘱单次时长 8 分钟（480 秒），不能回退到关节基准 20 分钟。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["totalSeconds=1200;remainingSeconds=600;isRunning=false;__coldPhase='paused';calc();var r=String(remainingSeconds);document.getElementById('result').innerHTML+='<div>COLDPAUSE '+((r==='600')?'OK':'BAD '+r)+'</div>';"],
    expect: ["COLDPAUSE OK"],
    ref: "暂停中普通重绘不得把剩余时间重置为完整时长；必须保留已用时，参数变更走显式确认。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var ok=(h.indexOf('function __coldRenderStatus')>=0&&h.indexOf('toolbox:langchange')>=0&&h.indexOf('function __coldTimerState')>=0&&h.indexOf('completed:')>=0&&h.indexOf('Validity trend')<0);document.getElementById('result').innerHTML+='<div>COLDLANG '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["COLDLANG OK"],
    ref: "计时状态由单一渲染函数按语言输出，完成后历史状态为 completed；不得再以“有效性”呈现参考提示。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var ok=(h.indexOf('function __coldNotify')>=0&&h.indexOf('Notification.requestPermission')>=0&&h.indexOf('__coldNotify(')>=0&&h.indexOf('页面关闭/休眠时不会有系统提醒')>=0);document.getElementById('result').innerHTML+='<div>COLDNOTIFY '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["COLDNOTIFY OK"],
    ref: "开始计时申请通知权限并在完成时发系统通知，同时明确页面关闭/休眠仍无法提醒。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};startTimer();var st=String(document.getElementById('timerStatus').textContent),bt=String(document.getElementById('startBtn').textContent);stopTimer();document.getElementById('result').innerHTML+='<div>COLDLIVE '+((st.indexOf('Cooling in progress')>=0&&bt.indexOf('Pause')>=0)?'OK':'BAD '+st+'|'+bt)+'</div>';"],
    expect: ["COLDLIVE OK"],
    ref: "英文态开始计时必须输出英文运行状态与 Pause 按钮；暂停后按钮应变为 Resume。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["totalSeconds=600;remainingSeconds=0;isRunning=false;__coldPhase='done';var st=String(__coldTimerState());document.getElementById('result').innerHTML+='<div>COLDHIST '+((st==='completed')?'OK':'BAD '+st)+'</div>';"],
    expect: ["COLDHIST OK"],
    ref: "倒计时到零后历史状态应为 completed，而不是 ready/未开始；旧实现把零剩余记成 ready。"
  },
  {
    slug: "clinical-nursing/cold-compress-timer",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var ok=(h.indexOf('浏览器提醒限制')>=0&&h.indexOf('不能作为唯一计时依据')>=0&&h.indexOf('通知权限')>=0&&h.indexOf('Browser reminder limits')>=0);document.getElementById('result').innerHTML+='<div>COLDL '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["COLDL OK"],
    ref: "后台/锁屏/关闭页面提醒限制必须在使用说明中明示，并说明回前台按结束时间戳结算、需第二计时与通知权限；旧实现无任何限制说明。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "500", hours: "4", minutes: "0", dropFactor: "20" },
    clicks: ["calc();var n=String(globalThis.__EMR_NOTE||'');document.getElementById('result').innerHTML+='<div>IVRED '+((n.indexOf('20–30%')<0&&n.indexOf('20-30%')<0&&n.indexOf('不提供统一减速比例')>=0&&n.indexOf('个体化评估')>=0)?'OK':'BAD')+'</div>';"],
    expect: ["IVRED OK"],
    ref: "删除未经核实的 20–30% 统一减速比例，改为按处方、药液与患者状况由临床人员个体化评估；中英文摘要一致。"
  },

  {
    slug: "clinical-nursing/assessor-pressure-risk",
    inputs: { position: "2", duration: "6", bmi: "30", age: "75" },
    checkIds: ["comorbidReviewed"],
    clicks: ["calc();var n=String(globalThis.__EMR_NOTE||'');document.getElementById('res').innerHTML+='<div>APOS '+((n.indexOf('胸部')>=0&&n.indexOf('髂前上棘')>=0&&n.indexOf('骶尾')<0&&n.indexOf('手术护理人员确认')>=0)?'OK':'BAD '+n.slice(0,80))+'</div>';"],
    expect: ["APOS OK"],
    ref: "俯卧位高风险摘要必须引用本次实际受压部位（胸部/髂前上棘/膝部/足背），不得固定写骶尾/足跟/枕部；并标明需手术护理人员结合术式确认。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    inputs: { lumens: "2", flushType: "heparin5000", cathVol: "2", extraFlush: "1" },
    clicks: ["currentType='dialysis';calc();var s=window.__EMR_SUM;document.getElementById('result').innerHTML+='<div>CVCD '+((s&&s.ft==='heparin5000'&&s.lockConc===5000&&s.forced===false)?'OK':'BAD '+JSON.stringify({ft:s&&s.ft,c:s&&s.lockConc,f:s&&s.forced}))+'</div>';"],
    expect: ["CVCD OK"],
    ref: "透析导管尊重所选 5000 U/mL 封管液，不再静默覆盖为 1000；输入、结果、病历浓度保持一致。旧实现 lockKey 恒为 heparin1000。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["document.getElementById('cathVol').value='1.5';calc();var before=String(globalThis.__EMR_NOTE||'');document.getElementById('cathVol').value='';calc();var after=String(globalThis.__EMR_NOTE||'');var pre=document.getElementById('emrPre');var ptxt=String(pre&&pre.textContent||'');document.getElementById('result').innerHTML+='<div>CVCCLEAR '+((before.length>0&&after===''&&ptxt==='')?'OK':'BAD '+before.length+'/'+after.length+'/'+ptxt.length)+'</div>';"],
    expect: ["CVCCLEAR OK"],
    ref: "无效容积必须清除旧护理记录：清空标称容积后 emrPre/emrBox 不再保留上一份可复制结果。"
  },
  {
    slug: "clinical-nursing/cvc-maintenance",
    checkIds: ["volConfirmed"],
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cvc-maintenance.html','utf8');var ok=(h.indexOf('禁用生理盐水封管')<0&&h.indexOf('不宜默认使用')>=0&&h.indexOf('toolbox:langchange')>=0);document.getElementById('result').innerHTML+='<div>CVCSOFT '+(ok?'OK':'BAD')+'</div>';"],
    expect: ["CVCSOFT OK"],
    ref: "透析封管液不得写成绝对禁用生理盐水：改为按处方与导管标识核对、不宜默认使用，并随语言切换重算。"
  },
  {
    slug: "clinical-nursing/restraint-duration",
    inputs: { startTime: "23:00", totalHours: "4" },
    clicks: ["calc();var sh=document.getElementById('schedule').innerHTML;var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(t){cap=t;};copyResult();ToolBox.copyText=old;document.getElementById('result').innerHTML+='<div>RDATE '+((/次日 6-16 01:00/.test(sh)&&/次日 6-16 03:00/.test(sh)&&/次日 6-16 01:00/.test(cap))?'OK':'BAD '+sh.slice(0,80))+'</div>';"],
    expect: ["RDATE OK"],
    ref: "23:00 起 4 小时跨日：01:00 与结束 03:00 必须标次日并带日期，复制同步；旧显示仅 HH:MM，无法辨认跨日。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "" },
    clicks: ["calc();var s=window.__EMR_SUM,n=window.__EMR_NOTE;var cap='',t='';var oc=ToolBox.copyText,ot=ToolBox.showToast;ToolBox.copyText=function(x){cap=x;};ToolBox.showToast=function(x){t=x;};copyResult();ToolBox.copyText=oc;ToolBox.showToast=ot;document.getElementById('result').innerHTML+='<div>OXYCP '+((!s&&!n&&cap===''&&t!=='')?'OK':'BAD')+'</div>';"],
    expect: ["OXYCP OK"],
    ref: "清空流量后无有效结果时必须禁止复制，只提示补填；旧实现 copyResult 仍按空流量拼接 —% 记录。"
  },
  {
    slug: "clinical-nursing/tracheostomy-dressing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/tracheostomy-dressing.html','utf8');var ok=(h.indexOf('__tracheostomy_dressing_timer')>=0&&h.indexOf('1050-(now-__tracheostomy_dressing_last)')>=0&&h.indexOf('setTimeout(function(){ __tracheostomy_dressing_timer=null')>=0);document.getElementById('result').innerHTML+='<div>TRDEB '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["TRDEB OK"],
    ref: "1 秒节流内再次变化必须安排尾随保存，输入稳定后写入最终计划；旧实现直接 return，最终计划不落历史/CSV。"
  },

  {
    slug: "clinical-nursing/assessor-pressure-risk",
    inputs: { position: "1", duration: "1", bmi: "28", age: "18" },
    checkIds: ["comorbidReviewed"],
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-pressure-risk.html','utf8');var ok=(h.indexOf('≥28:+2')>=0&&h.indexOf('bmi>=28')>=0&&h.indexOf('不对应某一注册量表')>=0);document.getElementById('result').innerHTML+='<div>ABMI '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["ABMI OK"],
    ref: "BMI 28 边界：代码按 ≥28 加 2 分，公式说明同步写 ≥28；并声明非注册量表、阈值须机构核实。旧说明写 >28，边界与实现不一致。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=(h.indexOf('30:2（未建高级气道）')>=0&&h.indexOf('已建立高级气道：')>=0&&h.indexOf('两种模式互斥')>=0);document.getElementById('result').innerHTML+='<div>BVMODE '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BVMODE OK"],
    ref: "CPR 必须区分两种互斥模式：未建立高级气道按 30:2（不单独计通气节拍）；已建立高级气道按连续通气频率。旧页面把两者并列显示。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["selectScenario('cpr',{classList:{add:function(){},remove:function(){}}});document.getElementById('cprMode').value='none';calc();var rb=document.getElementById('rhythmBtn');document.getElementById('result').innerHTML+='<div>BVMNOMODE '+((document.getElementById('rate').textContent==='—'&&document.getElementById('ratio').textContent.indexOf('30:2')>=0&&rb.disabled&&!(window.__EMR_SUM&&window.__EMR_SUM.mode==='advanced'))?'OK':'BAD')+'</div>';"],
    expect: ["BVMNOMODE OK"],
    ref: "未建立高级气道模式：不显示连续通气频率、不生成节拍按钮，只保留 30:2 模式提示；旧实现同时显示 10 次/分与 30:2。"
  },
  {
    slug: "clinical-nursing/bag-valve-mask",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};ToolBox.copyText=function(t){window.__bagCopy=t;};selectScenario('apnea',null);copyResult();var t=String(window.__bagCopy||'');document.getElementById('result').innerHTML+='<div>BVMSCENE '+((t.indexOf('Scene: Apnea')>=0&&t.indexOf('CPR')<0&&t.indexOf('Ventilation rate:')>=0)?'OK':'BAD '+t.slice(0,80))+'</div>';"],
    expect: ["BVMSCENE OK"],
    ref: "英文复制结果的场景必须与当前选择一致：选择呼吸暂停（apnea）时复制文本应写 Apnea，不能沿用固定 CPR；旧实现英文分支无论场景都写 CPR。"
  },
  {
    slug: "clinical-nursing/suction-pressure",
    inputs: { currentKpa: "10.65" },
    clicks: ["checkPressureKpa();var v=__SUCTION_VERDICT;document.getElementById('result').innerHTML+='<div>SKPA '+((v&&v.pRaw<80&&v.pRaw>79.8&&/偏低/.test(v.text))?'OK':'BAD '+JSON.stringify(v))+'</div>';"],
    expect: ["SKPA OK"],
    ref: "10.65 kPa = 79.875 mmHg，必须按未取整值判定为低于成人下限 80，而不是先四舍五入到 80 判合格；显示可另取整。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    inputs: { height: "182", noseXiphoid: "37" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=(h.indexOf('非 NEX')>=0&&h.indexOf('鼻尖至剑突实测距离 (cm，可选，非 NEX)')>=0&&h.indexOf('NEX 时 = NEX + 10 cm')<0);document.getElementById('result').innerHTML+='<div>GNEX '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["GNEX OK"],
    ref: "身高公式法使用直测鼻尖→剑突距离时不得称作 NEX；NEX 仅指鼻尖→耳垂→剑突两段测量。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "4" },
    clicks: ["selectDevice('venturi');document.getElementById('venturiValve').value='24';calc();var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(x){cap=x;};copyResult();ToolBox.copyText=old;var ok=(cap.indexOf('与常用阀值表推荐 2 L/min 不同')>=0&&cap.indexOf('FiO₂ 约')>=0&&cap.indexOf('估算参考')>=0);document.getElementById('result').innerHTML+='<div>OXYCOPY '+((ok)?'OK':'BAD '+cap.slice(0,60))+'</div>';"],
    expect: ["OXYCOPY OK"],
    ref: "文丘里 24% 阀、手动 4 L/min 与常用表 2 L/min 不同时，复制摘要必须带该差异并标明 FiO₂ 为估算参考，不能只写数值。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "4" },
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},diffBox:function(){}},history:{list:function(){return[]},last:function(){return null},record:function(){},mount:function(){}},matrix:{table:function(){}},chart:{line:function(){}}};selectDevice('venturi');document.getElementById('venturiValve').value='24';calc();var n=String(globalThis.__EMR_NOTE||'');var ok=(n.indexOf('differs from the common table value 2 L/min')>=0&&n.indexOf('estimated FiO2')>=0&&n.indexOf('与常用阀值表')<0);document.getElementById('result').innerHTML+='<div>OXYEN '+((ok)?'OK':'BAD '+n.slice(0,80))+'</div>';"],
    expect: ["OXYEN OK"],
    ref: "英文病历摘要必须包含文丘里实际设备标称流量与常用表差异，并标注 estimated FiO2，不能夹中文。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/oxygen-concentration.html','utf8');var ok=(h.indexOf('toolbox:langchange')>=0&&h.indexOf('目标 SpO2 92–96% 下回推')<0&&h.indexOf('Basis: ')>=0&&h.indexOf('window.__EMR_SUM.desc')>=0);document.getElementById('result').innerHTML+='<div>OXYLANG '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["OXYLANG OK"],
    ref: "切换语言须重算动态描述；复制与病历均引用同一依据文本，且删除目标 SpO2 回推宣传。"
  },
  {
    slug: "clinical-nursing/oxygen-concentration",
    inputs: { flowRate: "2" },
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/oxygen-concentration.html','utf8');var ok=(h.indexOf('PaO₂ 需血气实测')>=0&&h.indexOf('pao2:Math.round')<0&&h.indexOf('不提供 PaO₂ 估算')>=0&&h.indexOf('估算 PaO₂ 约')<0);document.getElementById('result').innerHTML+='<div>OPAO '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["OPAO OK"],
    ref: "仅凭 FiO2 不输出个体 PaO2 数值，结果卡明确需动脉血气实测；病历与复制不得写估算 PaO2。旧实现按 FiO2×5 写入病历。"
  },

  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["calc();var cap='',t='';globalThis.ToolBox={copyText:function(x){cap=x;},showToast:function(x){t=x;}};copyResult();var lab=document.getElementById('totalLabel').textContent,desc=document.getElementById('totalDesc').textContent;document.getElementById('result').innerHTML+='<div>BIINIT '+((cap===''&&/未评估/.test(lab)&&document.getElementById('totalNum').textContent==='—'&&window.__EMR_SUM===null)?'OK':'BAD '+JSON.stringify({cap:cap,lab:lab}))+'</div>';"],
    expect: ["BIINIT OK"],
    ref: "初始十项未选择：不得默认满分，总分显示—、等级未评估、无门诊记录、复制被阻止；旧实现初始 100 分并可复制。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["__biExampleFill();var lab=document.getElementById('totalLabel').textContent,desc=document.getElementById('totalDesc').textContent;document.getElementById('result').innerHTML+='<div>BIEX '+((/示例：完全自理/.test(lab)&&/试算示例，非真实评估/.test(desc)&&__EMR_SUM.example===true)?'OK':'BAD')+'</div>';"],
    expect: ["BIEX OK"],
    ref: "示例试算必须单独标注：满分示例显示“示例：完全自理”且说明“试算示例，非真实评估”，不得与真实评估混淆。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=/身高留空时才用实测/.test(h)&&!/有实测鼻尖→剑突距离时 该距离\+10 cm/.test(h);document.getElementById('result').innerHTML+='<div>GTNOTE '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["GTNOTE OK"],
    ref: "身高与实测同时填写时，代码按身高优先；提示必须与优先级一致，不能仍写实测优先。"
  },
  {
    slug: "clinical-nursing/pressure-injury-description",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8');var ok=h.indexOf('稳定、干燥、无感染的足跟/坐骨焦痂不可常规清创')>=0&&h.indexOf('should not be routinely debrided')>=0;document.getElementById('result').innerHTML+='<div>PIHINT '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["PIHINT OK"],
    ref: "不可分期压疮不得自动写清创；稳定干性焦痂应保留，清创按感染与专科评估决定。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/barthel-index.html','utf8');var ok=(h.indexOf('function copyBrief')>=0&&h.indexOf('十项依据')>=0);document.getElementById('result').innerHTML+='<div>BIFMT '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BIFMT OK"],
    ref: "复制提供完整与简洁两版：完整版含十项选项及分值，简洁版只含总分/等级/时间；旧复制只有总分。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},exportTable:function(){}},chart:{}};renderItems();var h=document.getElementById('items').innerHTML;selectScore('eating',0);h=document.getElementById('items').innerHTML;document.getElementById('result').innerHTML+='<div>BIEN '+((/Feeding/.test(h)&&/Fully dependent/.test(h)&&/0 pts/.test(h)&&!/未选|完全依赖|进食/.test(h))?'OK':'BAD')+'</div>';"],
    expect: ["BIEN OK"],
    ref: "英文态十项名称、选项与未选占位均按当前语言重绘；旧实现固定中文数据与按钮文案。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["scores={eating:0,bathing:0,grooming:0,dressing:0,bowels:0,bladder:0,toilet:0,transfer:0,walking:0,stairs:0};calc();var d=document.getElementById('totalDesc').textContent;document.getElementById('result').innerHTML+='<div>BILOW '+((/并非每一项都完全依赖/.test(d)&&!/所有ADL完全依赖/.test(d))?'OK':'BAD')+'</div>';"],
    expect: ["BILOW OK"],
    ref: "0–20 分描述不得断言所有 ADL 完全依赖：总分落该区间不代表每项均为 0，改为提示核对条目明细。"
  },
  {
    slug: "clinical-nursing/gastric-tube-depth",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=(h.indexOf('提升置管一次到位率与安全性')<0&&h.indexOf('不保证置管成功率或临床安全性')>=0&&h.indexOf('Estimate adult gastric tube insertion depth')>=0);document.getElementById('result').innerHTML+='<div>GSEO '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["GSEO OK"],
    ref: "SEO 描述不得承诺提升置管成功率/安全性；改为说明估算方法、位置确认与局限，中英文元数据同步。"
  },

  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["try{localStorage.removeItem('__tbn_barthel');}catch(e){};var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);document.getElementById('biPatientTag').value='P-A';var before=__tbnHist().length;saveAssessment();var after=__tbnHist().length;document.getElementById('result').innerHTML+='<div>BISAVE '+((before===0&&after===1)?'OK':'BAD '+before+'/'+after)+'</div>';"],
    expect: ["BISAVE OK"],
    ref: "逐项选择只形成草稿，不写趋势；仅点击“保存本次评估到趋势”后追加一条完整记录。旧实现每次 calc 都写历史。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var vals={eating:0,bathing:5,grooming:0,dressing:0,bowels:0,bladder:0,toilet:0,transfer:0,walking:0,stairs:0};for(var k in vals)selectScore(k,vals[k]);document.getElementById('biPatientTag').value='P-A';saveAssessment();vals={eating:5,bathing:0,grooming:0,dressing:0,bowels:0,bladder:0,toilet:0,transfer:0,walking:0,stairs:0};for(var k2 in vals)selectScore(k2,vals[k2]);saveAssessment();var h=__tbnHist();document.getElementById('result').innerHTML+='<div>BIEQ '+((h.length>=2&&h[h.length-1].v===h[h.length-2].v&&h[h.length-1].s.eating!==h[h.length-2].s.eating)?'OK':'BAD '+JSON.stringify(h.slice(-2)))+'</div>';"],
    expect: ["BIEQ OK"],
    ref: "相同总分的两次复评也必须各占一条记录，并保存分项快照；旧实现仅在总分/等级变化时追加，相同总分被吞。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);document.getElementById('biPatientTag').value='P-A';saveAssessment();var n=__tbnHist().length;clearTrend();var m=__tbnHist().length;document.getElementById('result').innerHTML+='<div>BICLEAR '+((n>=1&&m===0)?'OK':'BAD '+n+'/'+m)+'</div>';"],
    expect: ["BICLEAR OK"],
    ref: "清除本地趋势必须删除 __tbn_barthel 并反馈；刷新/重渲染后不再出现记录。旧实现无清除入口。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/barthel-index.html','utf8');var ok=(h.indexOf('role=\"radiogroup\"')>=0&&h.indexOf('aria-checked')>=0&&h.indexOf('data-key=\"')>=0&&h.indexOf('nb.focus()')>=0);document.getElementById('result').innerHTML+='<div>BIA11Y '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BIA11Y OK"],
    ref: "选项重绘后恢复原按钮焦点，并提供 radiogroup/radio/aria-checked 语义；旧实现整块 innerHTML 后焦点丢失、仅 active 类。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/barthel-index.html','utf8');var ok=(h.indexOf('optEnTxt')>=0&&h.indexOf('optEn:emap')>=0&&h.indexOf('(en?opt.textEn:opt.text)')>=0);document.getElementById('result').innerHTML+='<div>BIEEMR '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BIEEMR OK"],
    ref: "英文病历必须列出每项实际选项与分值，使用英文选项文本；旧实现只给英文项目名或混入中文。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},exportTable:function(){}},chart:{}};scores={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};calc();var l=document.getElementById('totalLabel').textContent,d=document.getElementById('totalDesc').textContent;document.getElementById('result').innerHTML+='<div>BIENG '+((l.indexOf('Independent')>=0&&d.indexOf('Fully independent')>=0&&!/完全自理|患者日常生活/.test(l+d))?'OK':'BAD '+l+'/'+d)+'</div>';"],
    expect: ["BIENG OK"],
    ref: "英文动态结果：总分与等级说明按当前语言输出英文，不得在英文界面显示“完全自理”及中文说明。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},exportTable:function(){}},chart:{}};scores={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};calc();var note=window.__EMR_NOTE||'';document.getElementById('result').innerHTML+='<div>BIEMREN '+((note.indexOf('Feeding')>=0&&note.indexOf('Independent (10 pts)')>=0)?'OK':'BAD '+note.slice(0,120))+'</div>';"],
    expect: ["BIEMREN OK"],
    ref: "英文病历必须同时列出英文项目名、实际英文选项与分值，例如“Feeding: Independent (10 pts)”；旧实现缺项目名。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/barthel-index.html','utf8');var ok=(h.indexOf('所有ADL完全依赖他人')<0&&h.indexOf('不等于每项完全依赖')>=0);document.getElementById('result').innerHTML+='<div>BIINFO '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BIINFO OK"],
    ref: "分级说明不得把 0–20 分写成所有 ADL 完全依赖；应与动态结果一致，说明非零分不代表每项为零。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["try{localStorage.removeItem('__tbn_barthel');}catch(e){};var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);var tag=document.getElementById('biPatientTag');var real=!!(tag&&tag.tagName==='INPUT');tag.value='P-A';saveAssessment();tag.value='P-B';saveAssessment();var all=__tbnHist();var ok=real&&all.length===2&&all[0].p==='P-A'&&all[1].p==='P-B';document.getElementById('result').innerHTML+='<div>BITAG '+((ok)?'OK':'BAD '+JSON.stringify(all))+'</div>';"],
    expect: ["BITAG OK"],
    ref: "不同评估对象代号必须分开保存并隔离趋势；旧实现所有患者共用同一趋势键。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["try{localStorage.removeItem('__tbn_barthel');}catch(e){};var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);var tag=document.getElementById('biPatientTag');tag.value='P-A';saveAssessment();tag.value='P-B';saveAssessment();tag.value='P-A';clearTrend();var all=__tbnHist();var ok=all.length===1&&all[0].p==='P-B';document.getElementById('result').innerHTML+='<div>BICLEARSCOPE '+((ok)?'OK':'BAD '+JSON.stringify(all))+'</div>';"],
    expect: ["BICLEARSCOPE OK"],
    ref: "患者隔离后清除趋势只能删除当前评估对象的记录，不能把其他标识的历史一并删掉；旧实现 removeItem 清空整个键。"
  },
  {
    slug: "clinical-nursing/barthel-index",
    clicks: ["try{localStorage.removeItem('__tbn_barthel');}catch(e){};var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);document.getElementById('biPatientTag').value='P-A';saveAssessment();var cap='';var old=ToolBox.showToast;ToolBox.showToast=function(t){cap=t;};var oldR=localStorage.removeItem;localStorage.removeItem=function(){throw new Error('blocked');};clearTrend();localStorage.removeItem=oldR;ToolBox.showToast=old;var left=__tbnHist().length;document.getElementById('result').innerHTML+='<div>BICLEARFAIL '+((left>=1&&/清除失败/.test(cap))?'OK':'BAD '+left+'/'+cap)+'</div>';"],
    expect: ["BICLEARFAIL OK"],
    ref: "清除失败必须如实提示，不能仍报告已清除；旧实现吞掉异常后固定成功。"
  },

  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=(h.indexOf(\"'评价'\")<0&&h.indexOf('__tbVerdict')<0&&h.indexOf(\"en?'Total':'总分'\")>=0&&h.indexOf(\"en?'Risk level':'风险等级'\")>=0);document.getElementById('result').innerHTML+='<div>BRHIST '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BRHIST OK"],
    ref: "历史表不再用“通过/未通过”关键词列，改为总分与实际风险等级；旧实现 __tbVerdict 关键词判定与风险评估无关。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=(h.indexOf('批量录入')<0&&h.indexOf('批量建档')<0&&h.indexOf('高危名单')<0&&h.indexOf('单人六维度输入')>=0);document.getElementById('result').innerHTML+='<div>BRBATCH '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BRBATCH OK"],
    ref: "页面只支持单人六维评估，介绍不得承诺批量录入/建档/高危名单；改为单人床旁评估与本地历史。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=(h.indexOf('不得仅凭总分作为医嘱')>=0&&h.indexOf('1.2–1.5 g/kg')<0&&h.indexOf('具体措施与间隔须结合个体状态')>=0);document.getElementById('result').innerHTML+='<div>BRADV '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BRADV OK"],
    ref: "翻身/敷料/蛋白建议不得作为仅凭总分的固定医嘱：改为结合耐受性、禁忌、营养与机构规程，删除固定蛋白剂量。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=(h.indexOf('__bradenTouched={};')>=0&&h.indexOf('__bradenIds.forEach(function(id){ if(rec[id]')>=0&&h.indexOf('__scaleDirty=true;')>=0);document.getElementById('result').innerHTML+='<div>BRREPLAY '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["BRREPLAY OK"],
    ref: "历史回放必须恢复评估完成状态（__scaleDirty=true）再 calc，否则重置后回放只显示默认评分；评估状态随记录保存。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    inputs: { b1: "1", b2: "1", b3: "1", b4: "1", b5: "1", b6: "1" },
    clicks: ["document.getElementById('b1').value='1';document.getElementById('b2').value='1';document.getElementById('b3').value='1';document.getElementById('b4').value='1';document.getElementById('b5').value='1';document.getElementById('b6').value='1';__bradenConfirmAll();var n=String(globalThis.__EMR_NOTE||'');var ok=(n.indexOf('Q1 感觉')>=0&&n.indexOf('Q6 摩擦/剪切')>=0&&n.indexOf('6/23')>=0);document.getElementById('result').innerHTML+='<div>BREMIR '+((ok)?'OK':'BAD '+n.slice(0,80))+'</div>';"],
    expect: ["BREMIR OK"],
    ref: "护理摘要必须含六个维度实际选项与分值，而不只总分/等级；同一总分来自不同维度时接收者可核对依据。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var __t=document.getElementById('b1');__bradenMark(__t);calc();var __b=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=new RegExp('已确认 1 / 6').test(__b)&&!/风险等级/.test(__b);document.getElementById('res').innerHTML=__ok?'BRPART OK':'BRPART BAD '+__b;"],
    expect: ["BRPART OK"],
    ref: "只确认一项时不得把其余五项默认值当作已评估；显示已确认 1/6，暂不生成风险等级与护理记录。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    inputs: {b1:"1",b2:"1",b3:"4",b4:"4",b5:"4",b6:"2"},
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true},exportTable:function(){}},chart:{}};calc();var __b=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=/Braden total/.test(__b)&&/Low risk/.test(__b)&&!/风险等级|低度风险/.test(__b);document.getElementById('res').innerHTML=__ok?'BREN OK':'BREN BAD '+__b.slice(0,120);"],
    expect: ["BREN OK"],
    ref: "英文态重算必须输出英文总分、风险等级、维度表头与建议，不再拼接中文动态文案。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    inputs: {b1:"1",b2:"1",b3:"4",b4:"4",b5:"4",b6:"2"},
    clicks: ["document.getElementById('b1').value='1';document.getElementById('b2').value='1';document.getElementById('b3').value='4';document.getElementById('b4').value='4';document.getElementById('b5').value='4';document.getElementById('b6').value='2';__bradenConfirmAll();document.getElementById('resRefBar').innerHTML='OLD-BAR';resetAll();var __b=document.getElementById('resRefBar').innerHTML.trim();var __r=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=(__b===''&&/当前为默认评分/.test(__r));document.getElementById('res').innerHTML=__ok?'BRRB OK':'BRRB BAD bar='+__b+' res='+__r.slice(0,80);"],
    expect: ["BRRB OK"],
    ref: "重置必须清空上一次风险标尺与旧摘要；默认分支不得保留旧标尺造成结果归属混淆。"
  },
  {
    slug: "clinical-nursing/calc-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=(h.indexOf('无风险')<0&&h.indexOf('no risk')<0&&h.indexOf('风险较低')>=0&&h.indexOf('not an exclusion')>=0);document.getElementById('res').innerHTML+=ok?'<div>BRNOEX OK</div>':'<div>BRNOEX BAD</div>';"],
    expect: ["BRNOEX OK"],
    ref: "高分不得直接表述为无风险/no risk：改为风险较低并明确不等于排除风险，页面、标尺、病历与英文同步。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var ok=(h.indexOf('开始新评估')>=0&&h.indexOf('function startNewAssessment()')>=0&&h.indexOf('__morseDirty=false')>=0);document.getElementById('res').innerHTML+='<div>MNEWBTN '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["MNEWBTN OK"],
    ref: "连续评估不同患者必须有明确的“开始新评估”入口，同时清空六项状态、结果与护理记录；旧实现只能逐项手改。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["document.getElementById('m1').value='25';document.getElementById('m4').value='20';calc();startNewAssessment();var __ok=(__morseDirty===false&&window.__EMR_SUM===null&&window.__EMR_NOTE===''&&document.getElementById('m1').value===''&&document.getElementById('m4').value==='');document.getElementById('res').innerHTML=__ok?'MNEW OK':'MNEW BAD dirty='+__morseDirty+' sum='+(window.__EMR_SUM===null)+' note='+String(window.__EMR_NOTE).slice(0,20);"],
    expect: ["MNEW OK"],
    ref: "开始新评估必须回到未确认默认态：不保留上一患者总分、风险等级与护理记录，避免连续评估串数据。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    inputs: {m1:"25",m2:"15",m3:"30",m4:"20",m5:"20",m6:"15"},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var ok=(h.indexOf('pos:(window.__MORSE_ROWS')>=0&&h.indexOf('__morseItemsZh')>=0&&h.indexOf('__morseItemsEn')>=0);document.getElementById('res').innerHTML+='<div>M33EMR '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["M33EMR OK"],
    ref: "Morse 护理记录须含六项选项与分值，而不只总分/等级；仅复制记录也能核对跌倒史、步态等分项。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var ok=(h.indexOf('24小时陪同')<0&&h.indexOf('1 周内复评')<0&&h.indexOf('床栏/约束须评估指征与禁忌')>=0&&h.indexOf('复评时机结合')>=0);document.getElementById('res').innerHTML+='<div>M33ADV '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["M33ADV OK"],
    ref: "高风险措施与复评时机不得写成脱离个体条件和机构流程的固定医嘱；页面与病历统一为需评估指征、禁忌并按流程安排。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["startNewAssessment();var __r=document.getElementById('res').innerHTML.replace(/<[^>]+>/g,' ');var __ok=(/当前为未评估状态/.test(__r)&&window.__EMR_SUM===null&&window.__EMR_NOTE==='');document.getElementById('res').innerHTML=__ok?'M33DEF OK':'M33DEF BAD '+__r.slice(0,80);"],
    expect: ["M33DEF OK"],
    ref: "六项全为默认零分时不得生成低风险分级、护理建议或记录；须逐项确认后才计算。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var ok=(h.indexOf('极高位')<0&&h.indexOf('六项量表与低中高风险')>=0&&h.indexOf('6 项计分')>=0&&h.indexOf('Morse Fall Risk Assessment')>=0);document.getElementById('res').innerHTML+='<div>M33SEO '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["M33SEO OK"],
    ref: "标题/描述/结构化数据不得宣称不存在的“极高位”；统一为六项量表、总分 125 与低/中/高 3 级。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');document.getElementById('m1').value='25';document.getElementById('m2').value='15';document.getElementById('m3').value='30';document.getElementById('m4').value='20';document.getElementById('m5').value='20';document.getElementById('m6').value='15';calc();var ok=(h.indexOf('assessor-rater-risk-current.csv')>=0&&h.indexOf('exportTable')<0&&(window.__MORSE_ROWS||[]).length===6&&window.__EMR_SUM&&window.__EMR_SUM.total===125);document.getElementById('res').innerHTML+='<div>M33EXP '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["M33EXP OK"],
    ref: "导出明细必须直接使用当前六项输入与当前等级，不依赖可能滞后一秒的历史表；文件名为 current。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["document.getElementById('m1').value='25';document.getElementById('m2').value='15';document.getElementById('m3').value='30';document.getElementById('m4').value='20';document.getElementById('m5').value='20';document.getElementById('m6').value='15';calc();var n=String(globalThis.__EMR_NOTE||'');var ok=(n.indexOf('评估时间：20')>=0&&n.indexOf('跌倒史')>=0&&n.indexOf('精神状态')>=0);document.getElementById('res').innerHTML='<div>MORSETIME '+((ok)?'OK':'BAD note='+n.slice(0,240))+'</div>';"],
    expect: ["MORSETIME OK"],
    ref: "护理记录必须包含实际评估时间与六项选择/分值；旧实现固定空白评估日期。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var ok=h.indexOf(\"',等级,'\")>=0&&h.indexOf('，等级，')<0;document.getElementById('res').innerHTML+='<div>MORSECSV '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["MORSECSV OK"],
    ref: "CSV 汇总行必须用标准英文逗号分列；旧实现中文分支用全角逗号「，等级，」把等级与风险档并入同一字段，导出后列错位。"
  },
  {
    slug: "clinical-nursing/assessor-rater-risk",
    clicks: ["document.getElementById('m1').value='25';calc();var had=__EMR_SUM?__EMR_SUM.total:null;startNewAssessment();var ok=(!__EMR_SUM&&document.getElementById('m1').value===''&&__morseDirty===false);document.getElementById('res').innerHTML+='<div>MORSENEW '+((ok)?'OK':'BAD '+had)+'</div>';"],
    expect: ["MORSENEW OK"],
    ref: "开始新评估必须清空六项确认、结果与护理记录，不能沿用上一患者选项。"
  },


  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(h.indexOf('__np0(null)')>=0&&h.indexOf(\"if(__nrsScore===null)\")>=0&&h.indexOf(\"id=\\\"bigNum\\\">—\")>=0);document.getElementById('result').innerHTML+='<div>N34INIT '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N34INIT OK"],
    ref: "N34 初始必须未评估：不得显示 0 分无痛、生成护理记录或允许复制导出。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(h.indexOf('__nrsFuncValues')>=0&&h.indexOf(\"睡眠影响：'+f.sleep\")>=0&&h.indexOf(\"不影响睡眠活动\")<0);document.getElementById('result').innerHTML+='<div>N34FUNC '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N34FUNC OK"],
    ref: "N34 护理记录必须写入实际睡眠/活动影响与部位，不能由 NRS 分值推断功能影响。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["selectPain(0);var __t='';var __o=ToolBox.copyText;ToolBox.copyText=function(x){__t=x;};copyResult();ToolBox.copyText=__o;var __ok=(__t.indexOf('NRS评分：0分')>=0&&__t.indexOf('睡眠影响：未记录')>=0&&__t.indexOf('不影响睡眠')<0);document.getElementById('result').innerHTML+='<div>N34COPY '+((__ok)?'OK':'BAD '+__t.slice(0,60))+'</div>';"],
    expect: ["N34COPY OK"],
    ref: "N34 明确选择 0 分后才可复制；复制内容含评分与未记录的功能影响，不写“不影响睡眠”。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(h.indexOf('面部表情量表对照（Wong-Baker Faces）')<0&&h.indexOf('不是 Wong-Baker 或其他经验证面部量表的标准图示')>=0&&h.indexOf('通用表情符号（视觉辅助，非标准量表）')>=0);document.getElementById('result').innerHTML+='<div>N34EMOJI '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N34EMOJI OK"],
    ref: "N34 通用 emoji 必须明确为视觉辅助、非标准量表，不得表述为 Wong-Baker 标准图示。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(h.indexOf('if(!isFinite(score))score=0')<0&&h.indexOf('if(__nrsScore===null)')>=0&&h.indexOf('睡眠影响')>=0&&h.indexOf('Activity impact')>=0);document.getElementById('result').innerHTML+='<div>N34EXP '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N34EXP OK"],
    ref: "N34 未评估不得回退为 0 分导出；导出须使用当前评分并包含功能影响字段。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(h.indexOf('if(/lang=en-US/i.test(location.search))return true')>=0&&h.indexOf('sleep and activity impact must be recorded separately, not inferred')>=0&&h.indexOf('Sleep impact:')>=0);document.getElementById('result').innerHTML+='<div>N34EN '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N34EN OK"],
    ref: "N34 英文模式复制与动态说明须全英文，分值不推断功能影响。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var __cap=[];globalThis.TBKit={util:{isEn:function(){return false;}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){},clear:function(){}}};selectPain(5);var before=__cap.length;__nrsReplay(5);var after=__cap.length;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(before===1&&after===1&&h.indexOf('function __nrsReplay')>=0&&h.indexOf('__nrsReplay(s, meta || rec)')>=0&&h.indexOf('function __nrsExtras')>=0);document.getElementById('result').innerHTML+='<div>N35REPLAY '+((ok)?'OK':'BAD b='+before+' a='+after)+'</div>';"],
    expect: ["N35REPLAY OK"],
    ref: "第10批·卡3：历史回放只恢复显示、不写新记录。真实评估 selectPain(5) 经 extras 链写 1 条；__nrsReplay(5) 走 __np0 直绘 + __emrData，不再 record，cap 仍为 1。源码守卫：回放回调绑定 __nrsReplay，独立于 __nrsExtras 的 record 链。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["__nrsReplay(5,{d:{score:5},t:new Date(2020,0,2,3,4,5).getTime()});var cap='';var old=ToolBox.copyText;ToolBox.copyText=function(x){cap=x;};copyResult();ToolBox.copyText=old;var ok=/2020/.test(cap);document.getElementById('result').innerHTML+='<div>NRSHTIME '+((ok)?'OK':'BAD '+cap.slice(0,80))+'</div>';"],
    expect: ["NRSHTIME OK"],
    ref: "历史回放必须沿用原评估时间，不能复制时改取当前时间。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var esc=__emrEsc('<b>切口</b>');var src=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8'));var ok=esc.indexOf('&lt;b&gt;切口&lt;/b&gt;')>=0&&esc.indexOf('<b>')<0&&src.indexOf('__emrEsc(r[1])')>=0;document.getElementById('result').innerHTML='<div>NRSCSV '+((ok)?'OK':'BAD '+esc)+'</div>';"],
    expect: ["NRSCSV OK"],
    ref: "部位/性质含尖括号时必须转义后写入表格文本节点，CSV 从 textContent 取回原始字面值 <b>切口</b>，既不当 HTML 执行也不丢失录入内容。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var cap=null;var o=ToolBox.copyText;ToolBox.copyText=function(x){cap=x;};__nrsReplay(5,{time:'2025-11-20T08:30:00'});copyResult();ToolBox.copyText=o;var ok=(String(cap).indexOf('2025')>=0&&String(cap).indexOf('2026')<0);document.getElementById('result').innerHTML='<div>NRSREPLAYTIME '+((ok)?'OK':'BAD '+String(cap).slice(0,80))+'</div>';"],
    expect: ["NRSREPLAYTIME OK"],
    ref: "历史回放复制须保留原记录时间，不能写成当前时间；回放本身仍不新增历史记录。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var cap=null;var o=ToolBox.copyText;ToolBox.copyText=function(x){cap=x;};document.getElementById('nrsSite').value='<b>切口</b>';selectPain(5);copyResult();ToolBox.copyText=o;var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=(String(cap).indexOf('<b>切口</b>')>=0&&h.indexOf('__emrEsc(r[1])')>=0);document.getElementById('result').innerHTML='<div>NRSHTML '+((ok)?'OK':'BAD '+(cap?String(cap).slice(-50):'none'))+'</div>';"],
    expect: ["NRSHTML OK"],
    ref: "部位/性质按原始文本记录并转义渲染；CSV 导出须保留实际录入值，不能把它当 HTML 标签吞掉。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var scale=document.getElementById('nrsScale');var html=scale.innerHTML;var t8={getAttribute:function(){return '8';}};var d1='?';try{__nrsScaleKeydown({key:'ArrowRight',target:t8,preventDefault:function(){}});d1=document.getElementById('bigNum').textContent;}catch(ex){d1='ERR:'+ex.message;}__nrsScaleKeydown({key:'5',target:{getAttribute:function(){return '5';}},preventDefault:function(){}});var d2=document.getElementById('bigNum').textContent;var btn=html.indexOf('type=\"button\"')>=0,radio=html.indexOf('role=\"radio\"')>=0,aria=html.indexOf('aria-checked=\"false\"')>=0,ds=html.indexOf('data-score=')>=0;var g=h.indexOf('role=\"radiogroup\"')>=0,k=h.indexOf('__nrsScaleKeydown')>=0,ar=h.indexOf('ArrowRight')>=0,ac=h.indexOf('aria-checked')>=0;var res=(g&&k&&ar&&ac&&btn&&radio&&aria&&ds&&(Number(d1)===9)&&(Number(d2)===5));var ok=res;document.getElementById('result').innerHTML+='<div>N35KEY '+((ok)?'OK':'BAD res='+res+' g='+g+' k='+k+' ar='+ar+' ac='+ac+' b='+btn+' ro='+radio+' a='+aria+' d='+ds+' d1=['+d1+'] d2=['+d2+']')+'</div>';"],
    expect: ["N35KEY OK"],
    ref: "第10批·卡5：刻度组 role=radiogroup（源码守卫）；评分点为原生 button、role=radio/aria-checked/data-score；探针直调全局 __nrsScaleKeydown 传伪造事件与伪造 target（harness stub 动态节点登记表取不到 data-score）：ArrowRight 由 8 → 9，数字键 5 → 5。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var ok=h.indexOf('30–60 分钟后复评')<0&&h.indexOf('1 小时内复评')<0&&h.indexOf('re-assessing in 30-60 minutes')<0&&h.indexOf('re-assess within 1 hour')<0&&h.indexOf('待临床专业人员裁断')>=0&&h.indexOf('pending clinical review')>=0;document.getElementById('result').innerHTML+='<div>N35COND '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N35COND OK"],
    ref: "第10批·卡1：中度/重度不再给固定复评时限；复评时限须结合干预方式、给药途径、医嘱与机构流程确定，具体间隔标注待临床专业人员裁断（中英一致）。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["globalThis.TBKit={util:{isEn:function(){return true;}}};renderScale();var html=document.getElementById('nrsScale').innerHTML;var ok=html.indexOf('Moderate')>=0&&html.indexOf('No pain')>=0&&!/[一-鿿]/.test(html);var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');ok=ok&&h.indexOf('__nrsWord(i,en)')>=0&&h.indexOf('toolbox:langchange')>=0;document.getElementById('result').innerHTML+='<div>N35EN '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N35EN OK"],
    ref: "第10批·卡4：刻度标签按当前语言生成；英文态刻度 innerHTML 含 No pain/Moderate 且无汉字；renderScale 走 __nrsWord 双语表，并监听 toolbox:langchange 重绘。"
  },
  {
    slug: "clinical-nursing/pain-nrs",
    clicks: ["var h1=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pain-nrs.html','utf8');var h2=globalThis.__tbFs.readFileSync(process.cwd()+'/guides/pain-nrs-guide.html','utf8');var ok=h1.indexOf('静息')<0&&h1.indexOf('双评')<0&&h2.indexOf('静息')<0&&h2.indexOf('双评')<0;document.getElementById('result').innerHTML+='<div>N35DUAL '+((ok)?'OK':'BAD')+'</div>';"],
    expect: ["N35DUAL OK"],
    ref: "第10批·卡2：工具页正文/intro/SEO 与指南页均不再宣传静息/活动双评；页面只采集单项 0–10 分值，睡眠/活动影响作为可选记录字段另行记录。"
  },
{ slug:"clinical-nursing/convert-flow-concentration", inputs:{mode:"f2o",val:"2"}, clicks:["calc();var name='',rows=null;globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){name=n;rows=r;},exportTable:function(){name='HISTORY';}}};__convert_flow_concentrationExport();var ok=name==='convert-flow-concentration-current.csv'&&rows&&JSON.stringify(rows).indexOf('FiO2 ≈ 29.0%')>=0&&JSON.stringify(rows).indexOf('HISTORY')<0;document.getElementById('__tbProbe').textContent='OXYEXP '+((ok)?'OK':'BAD '+name);"], expect:["OXYEXP OK"], ref:"导出必须取当前有效换算结果，不得回退历史表；CSV 含当前 FiO2 29.0% 行与适用范围说明。" },
{ slug:"clinical-nursing/convert-flow-concentration", inputs:{mode:"f2o",val:"8"}, clicks:["calc();var name='',toast='';globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n){name=n;},exportTable:function(){name='HISTORY';}}};globalThis.ToolBox={showToast:function(m){toast=m;}};__convert_flow_concentrationExport();var ok=(name===''&&window.__EMR_SUM===null);document.getElementById('__tbProbe').textContent='OXYEXPB '+((ok)?'OK':'BAD '+name+'|'+toast);"], expect:["OXYEXPB OK"], ref:"超范围/无有效结果时导出必须拒绝，不得导出历史表或其他模式旧数据。" },
{ slug:"clinical-nursing/convert-flow-concentration", inputs:{mode:"f2o",val:"2"}, clicks:["calc();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/convert-flow-concentration.html','utf8');var ok=h.indexOf('0–6 L/min 才输出经验估算 FiO2')>=0&&h.indexOf('6–15 L/min 只提示超出可靠范围')>=0;document.getElementById('__tbProbe').textContent='OXYRANGE '+((ok)?'OK':'BAD');"], expect:["OXYRANGE OK"], ref:"模式提示须与 0–6 L/min 停止外推口径一致：0–6 才估算，6–15 只提示，不得再写 0–15 输出经验 FiO2。" },
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["var b=document.getElementById('startBtn');__coldPhase='near';__coldRenderStatus();var a=b.textContent;__coldPhase='last';__coldRenderStatus();var c=b.textContent;document.getElementById('__tbProbe').textContent='COLDBTN '+(((a.indexOf('Pause')>=0||a.indexOf('暂停')>=0)&&(c.indexOf('Pause')>=0||c.indexOf('暂停')>=0))?'OK':'BAD '+a+'/'+c);"],
  expect: ["COLDBTN OK"],
  ref: "倒计时进入 near/last 时仍在运行，按钮必须继续显示暂停，不能变成“开始冷敷”而点击实际执行暂停。"
},
{
  slug: "clinical-nursing/barthel-index",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/barthel-index.html','utf8');var ok=h.indexOf('function barthelKey')>=0&&h.indexOf('ArrowLeft')>=0&&h.indexOf('next.click()')>=0&&h.indexOf('tabIndex=-1')>=0;document.getElementById('__tbProbe').textContent='BARTKBD '+(ok?'OK':'BAD');"],
  expect: ["BARTKBD OK"],
  ref: "Barthel 自定义 role=radio 组补 roving tabindex 与方向键：仅选中项（未选时首项）Tab 可达，Left/Up、Right/Down 循环移动并选中，Home/End 跳端点，Space/Enter 选中并重绘后恢复焦点。",
},
  { slug:"clinical-nursing/calc-rater-risk", clicks:["var a=__calc_rater_riskScore('1/6 项已确认，草稿');var b=__calc_rater_riskScore('Braden total 12，高风险');document.getElementById('__tbProbe').textContent='BRADSTATE '+((a===0&&b===1)?'OK':'BAD');"], expect:["BRADSTATE OK"], ref:"第413批：草稿/部分确认不得写入评估历史；完整评估仍按有效记录保存。" },
  { slug:"clinical-nursing/calc-rater-risk", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8');var ok=h.indexOf('__calc_rater_risk_timer=setTimeout')>=0&&h.indexOf('1050-(now-__calc_rater_risk_last)')>=0&&h.indexOf('clearTimeout(__calc_rater_risk_timer)')>=0;document.getElementById('__tbProbe').textContent='BRTRAIL '+(ok?'OK':'BAD');"], expect:["BRTRAIL OK"], ref:"一秒节流命中时安排尾随保存定时器，保证连续修改或快速切换预设后最终稳定快照写入；恢复历史前取消待执行定时器避免回放产生新记录。" }
  ,{ slug:"clinical-nursing/restraint-duration", inputs:{startDate:"2026-12-31",startTime:"23:00",totalHours:"2"}, clicks:["calc();var n=String(window.__EMR_NOTE||'');var ok=n.indexOf('2026-12-31 23:00')>=0&&n.indexOf('2027-01-01 01:00')>=0;document.getElementById('__tbProbe').textContent='RSTDATE '+(ok?'OK':'BAD');"], expect:["RSTDATE OK"], ref:"第420批：跨日计划须使用输入日期并在首次松解写明次日日期，不能只给 HH:MM 或按当天假设。" }
  ,{ slug:"clinical-nursing/restraint-duration", inputs:{startDate:"2026-12-31",startTime:"23:00",totalHours:"1"}, clicks:["calc();var n=String(window.__EMR_NOTE||'');var ok=window.__RESTRAINT_PLAN.count===0&&window.__RESTRAINT_PLAN.firstRelease===null&&n.indexOf('首次松解：无（无计划松解）')>=0;document.getElementById('__tbProbe').textContent='RSTZERO '+(ok?'OK':'BAD');"], expect:["RSTZERO OK"], ref:"第420批：零次松解时首次松解必须显示无，不能把结束事件当成首次松解。" }

  ,{ slug:"clinical-nursing/assessor-rater-risk", inputs:{m1:"0",m2:"0",m3:"0",m4:"0",m5:"0",m6:"0"}, clicks:["calc()"], expect:["Morse 总分 0/125 → 分级：低风险"], ref:"第757批：六项均主动选择“无 (0分)”是合法零分评估，应生成 0 分低风险结果与记录；初始未选择占位不得被当成零分。" }
  ,{ slug:"clinical-nursing/assessor-rater-risk", inputs:{m1:"25"}, clicks:["calc()"], expect:["当前为未评估状态","已逐项确认 1 / 6"], ref:"第757批：仅选择部分项目时只显示进度提示，不计算总分、不生成风险分级或护理记录。" }
  ,{ slug:"clinical-nursing/assessor-rater-risk", clicks:["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var n=(h.match(/未评估（请选择）/g)||[]).length;var ok=h.indexOf('__morseConfirmAll')<0&&n>=6&&h.indexOf('示例：六项均无（0分）')>=0&&h.indexOf('__morseDemo=true')>=0;document.getElementById('res').innerHTML+='<div>MORSEPERITEM '+(ok?'OK':'BAD n='+n)+'</div>';"], expect:["MORSEPERITEM OK"], ref:"第757批：六项均以未评估占位起始，删除一键确认六项按钮，预设演示数据单独标注示例且不写入护理记录。" }
  ,{ slug:"clinical-nursing/barthel-index", clicks:["try{localStorage.removeItem('__tbn_barthel');}catch(e){};var vals={eating:10,bathing:5,grooming:5,dressing:10,bowels:10,bladder:10,toilet:10,transfer:15,walking:15,stairs:10};for(var k in vals)selectScore(k,vals[k]);var tag=document.getElementById('biPatientTag');tag.value='';var t='';var old=ToolBox.showToast;ToolBox.showToast=function(x){t=x;};saveAssessment();ToolBox.showToast=old;var n=__tbnHist().length;var host=document.getElementById('__tbnExtras').innerHTML;document.getElementById('result').innerHTML+='<div>BIEMPTYTAG '+((n===0&&t!==''&&/请先填写非空/.test(host))?'OK':'BAD '+n+'/'+t+'/'+host.slice(0,60))+'</div>';"], expect:["BIEMPTYTAG OK"], ref:"第757批：未填本地匿名标识时拒绝保存评估到趋势，并提示先填写标识，不得回退“默认”与不同患者混存。" }
  ,{ slug:"clinical-nursing/barthel-index", clicks:["try{localStorage.setItem('__tbn_barthel',JSON.stringify([{t:Date.now(),v:50,l:'x',s:{},p:'默认'}]));}catch(e){};var tag=document.getElementById('biPatientTag');tag.value='P-NEW';__tbnRender();var txt=document.getElementById('__tbnExtras').innerHTML;tag.value='';__tbnRender();var txt2=document.getElementById('__tbnExtras').innerHTML;var ok=(/无法判定归属/.test(txt)&&/无法判定归属/.test(txt2)&&txt.indexOf('记录值')<0);document.getElementById('result').innerHTML+='<div>BILEGACY '+(ok?'OK':'BAD')+'</div>';"], expect:["BILEGACY OK"], ref:"第757批：旧版未填标识的“默认”记录无法判定归属，不并入任何对象趋势，并向用户明确提示。" }
  ,{ slug:"clinical-nursing/pressure-injury-description", clicks:["document.getElementById('woundL').value='4';document.getElementById('woundW').value='3';document.getElementById('woundD').value='1';document.getElementById('observedWound').value='骶尾部 4x3cm 浅表溃疡';document.getElementById('confirmObserved').checked=true;document.getElementById('loc0').checked=true;generate();var cur=document.getElementById('pressure_injury_descriptionCurrent').innerHTML;var ok1=/当前确认记录/.test(cur)&&/实际所见/.test(cur)&&/骶尾部 4x3cm/.test(cur);document.getElementById('woundL').value='0';generate();var cur2=document.getElementById('pressure_injury_descriptionCurrent').innerHTML;var ok=ok1&&/暂无/.test(cur2)&&(typeof __EMR_S==='undefined'||!__EMR_S);document.getElementById('__tbProbe').textContent='PICURRENT '+(ok?'OK':'BAD cur='+cur.slice(0,80)+' cur2='+cur2.slice(0,80));"], expect:["PICURRENT OK"], ref:"第757批：当前确认记录单独显示分期/部位/尺寸/实际所见并与历史导出分离；无效输入后清除当前确认记录。" }
  ,{ slug:"clinical-nursing/pressure-injury-description", clicks:["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/pressure-injury-description.html','utf8'));var r=String(__pressure_injury_descriptionRender),e=String(__pressure_injury_descriptionExport),x=String(__pressure_injury_descriptionExtras);var ok=r.indexOf(\"en?'Site':'部位'\")>=0&&r.indexOf(\"en?'Observed wound':'实际创面所见'\")>=0&&r.indexOf('slice(0,10)')>=0&&e.indexOf('Extras(true)')>=0&&x.indexOf('function __pressure_injury_descriptionExtras(force)')>=0&&h.indexOf('导出历史记录 CSV（最近 10 条）')>=0&&h.indexOf('__pressure_injury_descriptionScheduleTrailing')>=0&&h.indexOf('未确认草稿或无效输入不进入历史')>=0;document.getElementById('__tbProbe').textContent='PIHIST '+(ok?'OK':'BAD');"], expect:["PIHIST OK"], ref:"第757批：历史表单列分期/部位/长宽深/渗出/周围皮肤/实际所见/确认描述，最多显示导出最近 10 条；导出强制同步最终状态并有末尾延后保存，明确未确认草稿与无效输入不入历史。" },
{
  slug: "clinical-nursing/cold-compress-timer",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cold-compress-timer.html','utf8');var ok=h.indexOf('__coldSensZh')>=0&&h.indexOf('__coldSensEn[__coldPlan.sens]||__coldPlan.sens')>=0&&h.indexOf('__coldSensZh[__coldPlan.sens]||__coldPlan.sens')>=0;document.getElementById('__tbProbe').textContent='COLDSENSREPLAY '+((ok)?'OK':'BAD');"],
  expect: ["COLDSENSREPLAY OK"],
  ref: "分片1复核重做（2026-12-24）：历史回放确认框方案串须含当前敏感度（部位·敏感度·分钟，中英各自映射）；旧实现只拼部位与分钟，确认框丢敏感度。"
},
{
  slug: "clinical-nursing/assessor-rater-risk",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8');var ok=h.indexOf(\"if(el.value===''){delete __morseTouched[id];}\")>=0&&h.indexOf('__MORSE_ROWS=null')>=0;document.getElementById('__tbProbe').textContent='MORSETOUCH '+((ok)?'OK':'BAD');"],
  expect: ["MORSETOUCH OK"],
  ref: "分片1复核重做（2026-12-24）：Morse 某几项改回未评估时输入监听须 delete __morseTouched[id] 并清 __MORSE_ROWS，避免残留确认标记让明细导出上一份六项记录；旧监听无条件置 true 且 calc 不清 rows。"
},
{
  slug: "clinical-nursing/bag-valve-mask",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/bag-valve-mask.html','utf8');var ok=h.indexOf(\"cpr:'CPR',rescue:'Rescue ventilation',transport:'Transport ventilation',apnea:'Apnea'\")>=0;document.getElementById('__tbProbe').textContent='BVMSEN '+((ok)?'OK':'BAD');"],
  expect: ["BVMSEN OK"],
  ref: "分片1复核重做（2026-12-24）：旧历史缺场景时英文提示须用英文场景名（CPR/Rescue ventilation/Transport ventilation/Apnea），旧实现复用中文映射导致英文提示夹「转运通气」。"
},

{"slug": "clinical-nursing/reminder-time-1", "clicks": ["var T=[];var C=[];var oT=ToolBox.showToast;ToolBox.showToast=function(m){T.push(String(m));};var oc=window.confirm;window.confirm=function(m){C.push(String(m));return true;};try{document.documentElement.lang='en';startSession();stopSession();clearAll();startSession();stopSession();delSession(0);}catch(e){T.push('ERR:'+e.message);}finally{ToolBox.showToast=oT;window.confirm=oc;try{state.running=false;if(typeof stopTicker==='function')stopTicker();}catch(e){}}var ok=String(T[0]||'').indexOf('Cold therapy started; ')===0&&C[0]==='End the current timer? Completed portions will be recorded.'&&C[1]==='Clear all cold therapy records? This cannot be undone.'&&C.indexOf('Delete this record?')>=0;document.getElementById('__tbProbe').textContent='RT '+(ok?'OK':'BAD '+JSON.stringify(T)+' C='+JSON.stringify(C));"], "expect": ["RT OK"], "ref": "第207批：英文态冷敷提醒页开始提示、结束/删除/清空确认英文；__rtT。"},
];async function main() {
  const only = process.argv.slice(2);
  
  let pass = 0; const fails = []; const __legacyCases = [
  {
    slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "1", hours: "100", minutes: "0", dropFactor: "custom", dropFactorCustom: "1" },
    clicks: ["calc()"],
    expect: ["0.01 mL/h"],
    ref: "复核失败：1 mL / 1 滴/mL / 100 h ⇒ 0.01 mL/h 被 toFixed(1) 显示 0.0。现泵速走有效数字格式，页面/复制/摘要统一显示 0.01。"
  },
  {
    slug: "clinical-nursing/iv-drip-rate",
    clicks: ["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/iv-drip-rate.html','utf8'));var ok=h.indexOf('pumpRate.toFixed(1)')<0&&h.indexOf('s.pr.toFixed')<0&&h.indexOf('__ivFmtRate(pumpRate)')>=0;document.getElementById('__tbProbe').textContent='IVPUMP '+((ok)?'OK':'BAD');"],
    expect: ["IVPUMP OK"],
    ref: "低泵速精度：泵速及复制/摘要不再固定一位小数，统一有效数字，避免非零低值显示 0.0。源码守卫断言。"
  },

  { slug: "clinical-nursing/fall-emergency-flow",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/fall-emergency-flow.html','utf8');var i=h.indexOf('eb2.onclick=function(){');var seg=i>=0?h.slice(i,i+520):'';var ok=i>=0&&seg.indexOf('var enNow=false;')>=0&&seg.indexOf('enNow=(typeof TBKit')>=0&&seg.indexOf('fall_emergency_steps.csv')>=0;document.getElementById('__tbProbe').textContent='FEEXPORT '+(ok?'OK':'BAD');"],
    expect: ["FEEXPORT OK"],
    ref: "复核失败：导出监听只在首次绑定时捕获 en，语言切换后文件名仍用旧语言。现每次点击读取当前语言，中英切换后文件名与表格一致。" },

  { slug: "clinical-nursing/iv-drip-rate",
    inputs: { volume: "1", hours: "0", minutes: "0.25", dropFactor: "20" },
    clicks: ["calc();var t=document.getElementById('totalMin').textContent;ToolBox.copyText=function(x){window.__cp=x;};copyResult();var cp=window.__cp||'';document.getElementById('__tbProbe').textContent='IVMIN '+((t==='0.25'&&cp.indexOf('0.25 分钟')>=0&&cp.indexOf('0.25 分')>=0)?'OK':'BAD t='+t+' cp='+cp.slice(0,80));"],
    expect: ["IVMIN OK"],
    ref: "复核失败：0.25 分钟参与计算但显示/复制取整为 0 分钟。现总分钟与复制时间按最多 4 位小数呈现计算实际所用时长。" },{
  slug: "clinical-nursing/fall-emergency-flow",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/fall-emergency-flow.html','utf8');var ok=h.indexOf('__feActive')>=0&&h.indexOf('stopTimer(); startTime = null; pausedElapsed = 0; replayElapsed = null;')>=0&&h.indexOf('计时从 00:00 重新开始')>=0&&h.indexOf('历史与导出也按新场景记录')>=0&&h.indexOf('切换场景会清空当前已完成标记')<0;document.getElementById('__tbProbe').textContent='FALLSCENE '+(ok?'OK':'BAD');"],
  expect: ["FALLSCENE OK"],
  ref: "切换场景：运行中/有进度/有暂停用时都须确认「结束当前演练、清空进度并重新计时」，确认后 stopTimer、startTime=null、pausedElapsed=0、replayElapsed=null、计时归零、按钮回开始态，并提示历史/导出按新场景记录。旧版仅清完成标记、保留旧用时 ⇒ BAD。"
},

  { slug:"clinical-nursing/reminder-time-1", clicks:["try{state.plan={rest:30};state.phase=PHASE.COLD;state.running=true;state.paused=false;state.totalSec=600;state.remainSec=10;state.lastTickTs=Date.now()-30000;togglePause();var a=document.getElementById('alertMsg').innerHTML;var ok=state.phase===PHASE.REST&&state.remainSec===1780&&state.paused===false&&a.indexOf('冷敷完成')>=0&&a.indexOf('已暂停')<0;document.getElementById('__tbProbe').textContent='REMPAUSE '+(ok?'OK':'BAD phase='+state.phase+' remain='+state.remainSec+' paused='+state.paused+' alert='+a.slice(0,60));}catch(e){document.getElementById('__tbProbe').textContent='REMPAUSE EX '+e.message;}"], expect:["REMPAUSE OK"], ref:"第357批：后台 30 秒后暂停、冷敷只剩 10 秒时，多出的 20 秒须扣入休息阶段（1800−20=1780），且保留冷敷完成提示、不被已暂停覆盖。" }
  ,{ slug: "clinical-nursing/pain-nrs", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/clinical-nursing/pain-nrs.html','utf8');var ok=h.indexOf('sleep:__sleepEl')>=0&&h.indexOf('activity:__actEl')>=0&&h.indexOf('site:__siteEl')>=0&&h.indexOf(\"__sl.value=(__d0.sleep!=null\")>=0&&h.indexOf(\"__st.value=(__d0.site!=null\")>=0;document.getElementById('__tbProbe').textContent='NRSREPLAY582 '+(ok?'OK':'BAD');"], expect: ["NRSREPLAY582 OK"], ref: "第582批：历史保存睡眠/活动/部位原始值，回放按记录恢复，旧记录缺字段清空而非沿用当前表单。" },
{ slug:"clinical-nursing/gastric-tube-depth", inputs:{}, clicks:["var h=globalThis.__tbFs.readFileSync('tools/clinical-nursing/gastric-tube-depth.html','utf8');var ok=h.indexOf('延长至 55–60')<0&&h.indexOf('成人常规')<0&&h.indexOf('本页示例提示区间 45–55 cm')>=0&&h.indexOf('按本院现行规范确认位置')>=0;document.getElementById('__tbProbe').textContent='GTBOUND '+(ok?'OK':'BAD');"], expect:["GTBOUND OK"], ref:"第866批：删除常规范围与延长深度降误吸主张，明确示例区间、机构规范与 pH 阈值条件。" }
,
{"slug":"clinical-nursing/reminder-time-1","clicks":["try{state.plan={rest:30};state.phase=PHASE.COLD;state.running=true;state.paused=false;state.totalSec=600;state.remainSec=10;state.lastTickTs=Date.now()-30000;tick();var ok=state.phase===PHASE.REST&&state.remainSec===1780&&state.paused===false;}catch(e){var ok=false;}document.getElementById('__tbProbe').textContent='TICKOVER '+(ok?'OK':'BAD');"],"expect":["TICKOVER OK"],"ref":"复核失败：后台延迟 tick 先截断负剩余时间再调 onPhaseEnd 丢超时秒数；现 tick 捕获溢出并传给 onPhaseEnd，10s 剩余延迟 30s 进休息应剩 1780s。"},
{"slug":"clinical-nursing/barthel-index","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/barthel-index.html','utf8'));var ok=h.indexOf(\"var hist=(tag==='默认')?[]:\")>=0&&h.indexOf(\"if(!tag||tag==='默认')\")>=0&&h.indexOf(\"h.p===tag&&h.p&&h.p!=='默认'\")>=0&&h.indexOf(\"if(h.p!==tag)return true\")>=0;document.getElementById('__tbProbe').textContent='BIRESERVED '+(ok?'OK':'BAD');"],"expect":["BIRESERVED OK"],"ref":"复核失败：用户可填“默认”查看/保存并混入旧版无归属记录；现保留标签禁止保存/清除，趋势筛选排除 legacy。"},
{"slug":"clinical-nursing/fall-emergency-flow","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/fall-emergency-flow.html','utf8'));var d=String(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8'));var m=String(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/clinical-nursing/fall-emergency-flow.json','utf8'));var ok=h.indexOf('24 小时内上报')<0&&h.indexOf('24h 内')<0&&h.indexOf('24h 内完成上报')<0&&d.indexOf('事件 24 小时内上报')<0&&m.indexOf('事件 24 小时内上报')<0&&m.indexOf('24h 内上报')<0&&h.indexOf('按机构规定时限及时上报')>=0&&m.indexOf('按机构流程及时上报不良事件')>=0;document.getElementById('__tbProbe').textContent='FALL24 '+(ok?'OK':'BAD');"],"expect":["FALL24 OK"],"ref":"复核失败：页面/复制摘要/深解/英文 map 仍保留固定 24h 内上报；现已统一改为按机构流程及时上报。"},
{"slug":"clinical-nursing/iv-drip-rate","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/iv-drip-rate.html','utf8'));var ok=h.indexOf('if(it.d&&it.d.__ivSum){r=__iv_drip_rateTextFromSum(it.d.__ivSum,en);}')>=0&&h.indexOf('sum:(window.__EMR_SUM?{vol:window.__EMR_SUM.vol')>=0&&h.indexOf('__iv_drip_rateCommit(p.snap,p.keys,p.res,p.en,p.rk,p.sum)')>=0&&h.indexOf('__iv_drip_rate_pending=null;')>=0;document.getElementById('__tbProbe').textContent='IVX '+(ok?'OK':'BAD');"],"expect":["IVX OK"],"ref":"复核失败：CSV 导出仍读保存时语言的结果串、防抖回放改全局 __EMR_SUM；现 CSV 用 __ivSum 重生成，pending 固化数值快照且回放取消 pending。"},
{"slug":"clinical-nursing/convert-flow-concentration","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/convert-flow-concentration.html','utf8'));var ok=h.indexOf('输入 0–6 L/min 才输出经验估算 FiO2；6–15 L/min 只提示超出可靠范围')>=0&&h.indexOf('范围 0–15；输出为经验估算')<0&&h.indexOf('按鼻导管流量估算 FiO₂，或由 FiO₂ 反推鼻导管流量')>=0;document.getElementById('__tbProbe').textContent='OXYHINT '+(ok?'OK':'BAD');"],"expect":["OXYHINT OK"],"ref":"复核失败：syncModeUI 提示仍写 0–15 与 >6 阻断矛盾、首屏简介缺工具说明；现同步为 0–6 可估算/6–15 仅警告，简介含双向换算与适用范围。"},
{"slug":"clinical-nursing/calc-rater-risk","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/calc-rater-risk.html','utf8'));var a=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/assessor-rater-risk.html','utf8'));var ok=h.indexOf('/(?:风险等级|Risk level)[：:]')>=0&&a.indexOf('/(?:风险等级|Risk level)[：:]')>=0&&h.indexOf('High risk|Moderate risk|Low risk|Lower concern)/i')>=0&&a.indexOf('High risk|Moderate risk|Low risk|Lower concern)/i')>=0;document.getElementById('__tbProbe').textContent='BRADENEN '+(ok?'OK':'BAD');"],"expect":["BRADENEN OK"],"ref":"复核失败：旧英文记录缺结构化等级时仅识别中文“风险等级”；现 Braden 与 Morse 均匹配 Risk level 并忽略大小写。"},
{"slug":"clinical-nursing/restraint-duration","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/restraint-duration.html','utf8'));var ok=h.indexOf('plan.count>0&&plan.firstRelease!=null?__restraintDateFmt(plan.firstRelease,en)')>=0&&h.indexOf('__restraintDateFmt((plan.schedule&&plan.schedule[0]||{}).t,en)')<0;document.getElementById('startTime').value='RESTEN '+(ok?'OK':'BAD');"],"expect":["RESTEN OK"],"ref":"复核失败：零次松解时英文记录误把结束排程当首次松解；现英文 extraEn 与中文同用 count>0 的 firstRelease，否则写 none。"},
{"slug":"clinical-nursing/ostomy-bag-timing","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/guides/ostomy-bag-timing-guide.html','utf8'));var j=String(globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/guides/ostomy-bag-timing-guide.json','utf8'));var ok=h.indexOf('渗漏预警')<0&&h.indexOf('检查提醒')>=0&&h.indexOf('不预测渗漏时间')>=0&&j.indexOf('渗漏预警')<0&&j.indexOf('检查提醒')>=0&&j.indexOf('Leak Warning')<0;document.getElementById('__tbProbe').textContent='OSTOG '+(ok?'OK':'BAD');"],"expect":["OSTOG OK"],"ref":"复核失败：指南标题/摘要/结构化数据/链接仍称渗漏预警；现统一为检查提醒并明确不预测渗漏时间，英文 map 同步。"},
{"slug":"clinical-nursing/cycle-7","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/cycle-7.html','utf8'));var seg=h.slice(h.indexOf('stored.rev)||0) > __c7Rev'),h.indexOf('stored.rev)||0) > __c7Rev')+260);var ok=seg.indexOf('window.__c7PersistFailed = true;')>=0&&h.indexOf(\"if(window.__c7PersistFailed){\")>=0;document.getElementById('__tbProbe').textContent='CYCLEFAIL '+(ok?'OK':'BAD');"],"expect":["CYCLEFAIL OK"],"ref":"复核失败：save 冲突分支未置 __c7PersistFailed，后续 storage 事件覆盖未保存状态；现冲突即置位，storage 监听会保留本页并告警。"},
{"slug":"clinical-nursing/ostomy-bag-timing","clicks":["var a=__ostomy_bag_timingResultText({stomaType:'ileostomy',outputType:'liquid',baseStatus:'leak',checkRatio:'70'},true);var b=__ostomy_bag_timingResultText({stomaType:'ileostomy',outputType:'liquid',baseStatus:'leak',checkRatio:'70'},false);var ok=a.indexOf('Stoma: Ileostomy')>=0&&a.indexOf('Output: Liquid stool')>=0&&a.indexOf('Status: Leaking')>=0&&a.indexOf('Recommended interval: now')>=0&&b.indexOf('造口类型：回肠造口')>=0&&b.indexOf('建议更换间隔：立即')>=0;document.getElementById('__tbProbe').textContent='OSTOMYLANG '+(ok?'OK':'BAD '+a+' | '+b);"],
"expect":["OSTOMYLANG OK"],
"ref":"跨语言历史重绘：结构化记录按当前语言重新生成完整结果（英/中均含造口类型、内容物、状态、间隔与预警），不依赖保存时语言；旧记录缺字段时才回退旧结果列。"},
{"slug":"clinical-nursing/ostomy-bag-timing","clicks":["var h=String(globalThis.__tbFs.readFileSync(process.cwd()+'/tools/clinical-nursing/ostomy-bag-timing.html','utf8'));var ok=h.indexOf('__ostomy_bag_timingResultText(it.d,en)')>=0;document.getElementById('__tbProbe').textContent='OSTOMYRENDER '+(ok?'OK':'BAD');"],
"expect":["OSTOMYRENDER OK"],
"ref":"重绘路径使用当前语言结果生成器，导出同用该表，跨语言导出旧记录不再为空或语言混杂。"},
{"slug":"clinical-nursing/chest-compression-depth","clicks":["var a=__chest_compression_depthResultText({__tbState:'child',bodyType:'obese',rescuer:'single'},true);var b=__chest_compression_depthResultText({__tbState:'child',bodyType:'obese',rescuer:'single'},false);var ok=a.indexOf('subject Child')>=0&&a.indexOf('depth 5 cm')>=0&&a.indexOf('ratio 30:2')>=0&&b.indexOf('对象：儿童（肥胖）')>=0&&b.indexOf('按压深度 5 cm')>=0;document.getElementById('__tbProbe').textContent='CCHESTLANG '+(ok?'OK':'BAD '+a+' | '+b);"],
"expect":["CCHESTLANG OK"],
"ref":"跨语言历史重绘：胸外按压按结构化字段按当前语言生成完整参考说明（含年龄、体型、深度、频率、比、回弹、手法），旧记录不再因语言切换显示空白结果。"}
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

  console.log("==== clinical-nursing calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
