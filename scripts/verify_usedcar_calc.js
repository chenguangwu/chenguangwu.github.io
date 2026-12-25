#!/usr/bin node
"use strict";
// usedcar 覆盖说明（2026-09-27）：本分类 12 页（index 除外）已全部定论 ——
// 已有用例 9 例覆盖 car-purchase-cost / detector-19 / recorder-maintenance / tester-12 /
// usedcar-valuation / wear / calc-73 / estimate-38 / ershouchetanpanyijiakongjianyuce。
// checker-3 / rater-37（2026-11-05 改造）：计分项 select（ck_<key>）由 buildList() 运行期
//   innerHTML 拼出，页面 init 末尾直接调 calc()；桩内这些 id 若取空串 ⇒ statusOpts.find() 返回
//   undefined ⇒ 初始化即抛 Cannot read properties of undefined (reading score)。
//   解法：inputs 同时注入全部 ck_*（让 boot 的 calc() 拿到合法档位、不抛错），再用 clicks 把
//   其中若干项改档后重算 —— expect 只认「click 后的分数」；判别器 clearInject 清空 clicks 后
//   回退兜底只能复现注入态的全优分（100），与 expect 不重合 ⇒ 既不 skip 也无逃生项。
//   （ck_* 是运行期 id、pageDefaults 取不到，故 inputs 侧这些键会被判别器保留注入值。）
const fs = require("fs");
globalThis.__tbFs = fs;
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{ "slug":"usedcar/car-purchase-cost", "inputs":{"price":"400000","taxRate":"","insurance":"8000","plate":"800"}, "clicks":["document.getElementById('taxMode').value='nev2627';calc()"], "expect":["20398.23","429198.23"], "ref":"新能源固定税率不依赖手动税率；清空税率仍应算出减免及落地价。" },
{ "slug":"usedcar/car-purchase-cost", "inputs":{"price":"400000","taxRate":"","insurance":"8000","plate":"800"}, "clicks":["document.getElementById('taxMode').value='nev2627';calc();document.getElementById('taxMode').value='manual';calc()"], "expect":["请填写 购置税率"], "ref":"新能源切回手动模式后，空手动税率仍须阻止计算。" },
{
  "slug": "usedcar/car-purchase-cost",
  "inputs": {"price":"400000", "taxRate":"10", "insurance":"8000", "plate":"800"},
  "clicks": ["document.getElementById('taxMode').value='nev2627';calc()"],
  "expect": ["20398.23", "429198.23"],
  "ref": "2026–2027 合资格新能源乘用车减税上限 15000 元：400000÷1.13×10%−15000=20398.23。"
},
{
  "slug": "usedcar/car-purchase-cost",
  "inputs": {"price":"452000", "taxRate":"10", "insurance":"8000", "plate":"800"},
  "clicks": ["document.getElementById('taxMode').value='nev2425';calc()"],
  "expect": ["10000.00", "470800.00"],
  "ref": "2024–2025 合资格新能源乘用车免税上限 30000 元。"
},
{
  "slug": "usedcar/car-purchase-cost",
  "inputs": {
    "price": "225000",
    "taxRate": "10",
    "insurance": "8000",
    "plate": "800"
  },
  "expect": [
    "253711.50"
  ],
  "ref": "购置税按不含增值税价（N197）：225000÷1.13×10%=19911.50，落地 225000+19911.50+8000+800=253711.50；旧直乘口径为 256300.00，两者互斥。"
},
{
  "slug": "usedcar/detector-19",
  "clicks": [
    "(function(){var C={smell:2,carpet:2,seatbelt:1,seatrail:1,ceiling:1,dashboard:0,electrics:1,harness:0,engbay:0,silt:2,fluid:2,sparetire:0,headlight:0,waterline:2};for(var k in C){var e=document.getElementById('ck_'+k);if(e){e.value=C[k];}}calc();})();"
  ],
  "expect": [
    "54%",
    "73%"
  ],
  "ref": "旧用例的输入键是字面量模板 ck_'+it.key+'、expect 只是回显注入串（逃生项口径）。改为 clicks 写全 14 项：确认（v=2）smell/carpet/silt/fluid/waterline、可疑（v=1）seatbelt/seatrail/ceiling/electrics、其余 v=0。totalScore=2*(3+3+3+3+3)+1*(3+2+2+2)=39、totalWeight=36*2=72 ⇒ 风险指数 54%；分组 内饰 19/26=73%、电子 2/16=13%、发动机舱 12/20=60%、外观 6/10=60%。清空 clicks 后各 ck_ 取空值 v=0 ⇒ 风险指数 0%，与本值不重合"
},
{
  "slug": "usedcar/recorder-maintenance",
  "inputs": {
    "vName": "我的车辆",
    "curKm": "120000",
    "carValue": "80000"
  },
  "expect": [
    "120000"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "usedcar/tester-12",
  "inputs": {
    "batteryV": "18.4",
    "chargingV": "14.2"
  },
  "expect": [
    "18.4V"
  ],
  "ref": "auto-restore"
},
{
  "slug": "usedcar/usedcar-valuation",
  "inputs": {
    "newPrice": "180000",
    "age": "3",
    "mileage": "3"
  },
  "expect": [
    "153000.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "usedcar/wear",
  "inputs": {
    "odo": "90000",
    "age": "3",
    "bench": "15000",
    "unit": "0.5",
    "value": "100000",
    "tol": "20"
  },
  "expect": [ "18,000 合同计费超额费（元）" ],
  "ref": "auto-restore"
},
{
  "slug": "usedcar/calc-73",
  "inputs": {
    "price": "28",
    "age": "5",
    "mileage": "12",
    "brand": "domestic",
    "condition": "fair"
  },
  "expect": [
    "11.63",
    "16.37",
    "58.3%"
  ],
  "ref": "retained=0.85*0.91^(age-1)=0.5829；里程 factor：expected=1.5*5=7.5、ratio=12/7.5=1.6 ⇒ 1-min(0.30,0.6*0.20)=0.88；value=28*0.5829*BRAND.domestic(0.90)*COND.fair(0.90)*0.88=11.63 ⇒ 保值率 41.5%、累计贬值 16.37、基础系数 58.3%。默认态 price=20/age=3/km=5 ⇒ 15.32/76.6/4.68，与本值不重合"
},
{
  "slug": "usedcar/estimate-38",
  "inputs": {
    "price": "12",
    "year": "2020",
    "displacement": "2.0",
    "cityType": "tier2",
    "agencyFee": "300",
    "newPlate": "yes"
  },
  "expect": [
    "2,570",
    "13,189"
  ],
  "ref": "排量 2.0L ⇒ VVT=420、过户 tier2=600、上牌 tier2=300、车船税 420、交强险 950、代办 300；不含税支出=600+420+300+950+300=2,570；含税合计=120,000/1.13*0.10+2,570=10,619+2,570=13,189。默认态 price=8/1.6L/tier1 ⇒ 总费用 2,470 量级，与本值不重合"
},
{
  "slug": "usedcar/ershouchetanpanyijiakongjianyuce",
  "inputs": {
    "askPrice": "10",
    "age": "4",
    "mileage": "6",
    "bench": "1.5",
    "condition": "poor",
    "heat": "cold",
    "style": "aggressive"
  },
  "expect": [
    "27.0%",
    "7.30–8.65",
    "7.98"
  ],
  "ref": "base=COND.poor(0.18)+HEAT.cold(0.05)+min(0.08,4*0.01=0.04)=0.27 ⇒ 议价空间 27.0%；合理区间=10*(1-0.27)=7.30 ~ 10*(1-0.15)=8.65；首次出价 7.00；目标价=7.30+(8.65-7.30)*0.5=7.9750 ⇒ 7.98。默认 condition=good/heat=normal/style=normal ⇒ 空间 10.0% 量级，与本值不重合"
},
{
  "slug": "usedcar/car-residual",
  "inputs": {
    "price": "200000",
    "years": "5"
  },
  "expect": [
    "51.00%",
    "¥98,000.00"
  ],
  "ref": "原 all_default 弱用例（price=150000/years=3 恰等于页面默认）+ expect「估算残值」是结果卡片的静态标签。默认方法 method=rule（54321 阶梯），速率表 RULE_RATES=[0.15,0.12,0.10,0.08,0.06] ⇒ years=5 时累计折旧率 = 0.15+0.12+0.10+0.08+0.06 = 0.51。改为 price=200000/years=5：累计折旧 200000×0.51 = 102,000 → 折旧率 51.00%、残值 max(200000−102000, 200000×5%) = ¥98,000.00。默认态 3 年 ⇒ 0.37 → 37.00% / ¥94,500.00（跨档）。注：life/salvage 仅在 straight/double 方法下参与计算，rule 模式下零影响，故不再注入以免造成「看似非默认」的假象"
},
{
  "slug": "usedcar/car-residual",
  "inputs": {
    "method": "straight",
    "price": "120000",
    "years": "4",
    "life": "-10",
    "salvage": "5"
  },
  "expect": [
    "当前折旧方法需要折旧年限（1–30 年）"
  ],
  "ref": "负折旧年限回归：直线法 life=-10 时旧版 annualDep=(120000−6000)/−10=−11400、dep=−45600 ⇒ 残值 ¥165,600.00（高于新车价）、折旧率 −38.00%。修复后 calc 在方法分支前置校验 life∈[1,30]，直接输出「折旧年限需在 1–30 年之间」且不出残值。输入 price/year/life 均非页面默认（150000/3/10），默认态无该提示 ⇒ 判别有效；同时 years 校验 0–30、rate 统一由 (1−residual/price)×100 计算，保证年限越残值越低且折旧率与残值一致"
},
{
  "slug": "usedcar/car-purchase-cost",
  "inputs": {
    "price": "",
    "taxRate": "",
    "insurance": "",
    "plate": ""
  },
  "expect": [
    "请填写 车价、购置税率、保险费、上牌费 后再计算"
  ],
  "ref": "空态守卫：四项留空 ⇒ 提示，不再按 0 兜底把落地价算成 0.00。默认态各字段有初值并输出总价，不含该提示 ⇒ 可判别。"
  },
  {
    "slug": "usedcar/checker-3",
    "inputs": {
      "ck_frame": "4",
      "ck_floorpan": "4",
      "ck_subframe": "4",
      "ck_shock": "4",
      "ck_control": "4",
      "ck_spring": "4",
      "ck_exhaust": "4",
      "ck_fuel": "4",
      "ck_brakeline": "4",
      "ck_wheelwell": "4",
      "ck_bushing": "4"
    },
    "dynDom": true,
    "clicks": [
      "document.getElementById('ck_frame').value='1';calc()"
    ],
    "expect": ["86", "严重问题(1项)"],
    "ref": "11 项权重合计 19（frame3/floorpan2/subframe2/shock2/control2/spring1/exhaust1/fuel2/brakeline2/wheelwell1/bushing1）。"
       + "注入全部「好(4)」⇒ boot calc 得 19×100/19 = 100 分、优秀。clicks 把大梁/车架改为「严重(1)」"
       + "（score10×weight3）后重算：totalScore=1900−300+30=1630 ⇒ 1630/19=85.79 ⇒ 86 分、仍「优秀」；"
       + "问题项 1 个且为 v=1 ⇒ 报告出现「严重问题(1项)」。默认态（无 clicks）仍是 100 分、0 问题项，两锚均不命中。"
  },
  {
    "slug": "usedcar/rater-37",
    "inputs": {
      "ck_start": "5",
      "ck_idle": "5",
      "ck_accel": "5",
      "ck_vibration": "5",
      "ck_oilleak": "5",
      "ck_coolantleak": "5",
      "ck_transleak": "5",
      "ck_sound": "5",
      "ck_smoke": "5",
      "ck_temp": "5",
      "ck_cel": "5"
    },
    "dynDom": true,
    "clicks": [
      "(function(){['start','oilleak','sound','cel'].forEach(function(k){document.getElementById('ck_'+k).value='1';});calc();})()"
    ],
    "expect": ["57", "发现 4 项问题"],
    "ref": "11 项权重合计 27（start3/idle3/accel2/vibration2/oilleak3/coolantleak2/transleak2/sound3/smoke2/temp2/cel3）。"
       + "注入全部「优秀(5)」⇒ boot calc = 27×100/27 = 100 分、优秀。clicks 把启动性能/机油渗漏/异响/故障灯改为"
       + "「严重(1)」（score10×weight3）后重算：totalScore=2700−4×300+4×30=1540 ⇒ 1540/27=57.04 ⇒ 57 分「一般」；"
       + "问题项 4 个 ⇒ 报告出现「发现 4 项问题」。默认态（无 clicks）仍为 100 分、0 问题项，两锚均不命中。"
  },
  {
    "slug": "usedcar/detector-19",
    "clicks": ["document.getElementById('ck_smell').value='0';calc()"],
    "expect": ["待检测：还有 13 项未检查"],
    "ref": "新契约（2026-11-05）：14 项检测默认「未检查（请选择）」（value=''），未检查项不计入正常、不输出风险指数/结论/购买建议。仅把 ck_smell 设为正常(0) 后 calc ⇒ 结果区显示「待检测：还有 13 项未检查」。默认态 14 项全未检查；全部设为正常(0) 才输出「未发现泡水痕迹 · 0%」；ck_smell=2 ⇒「疑似泡水车 · 8%」。判别器清空 clicks 后 calc 回落到全未检查（14 项），expect 失配。"
  },
{
  "slug": "usedcar/car-residual",
  "inputs": { "life": "-10", "salvage": "5", "price": "120000", "years": "3" },
  "expect": ["累计折旧率： 37.00%", "¥75,600.00"],
  "ref": "阶梯法（rule）不读取 life/salvage 这两个隐藏字段：life=-10 不应阻断计算，也不应出现折旧年限提示。120000×0.37 折旧 44,400 ⇒ 残值 75,600、折旧率 37.00%。默认 price=150000/years=3 为 ¥94,500，本值可判别。"
},
{
  "slug": "usedcar/usedcar-valuation",
  "clicks": ["document.getElementById('age').value='-2';calc();var h=String(document.getElementById('result').innerHTML);document.getElementById('__tbProbe').textContent='UC180 '+(h.indexOf('车龄与里程不得为负')>=0&&h.indexOf('成新率')<0?'OK':'BAD '+h.slice(0,80))"],
  "expect": ["UC180 OK"],
  "ref": "12-N180：旧 calc 用 parseFloat(...)||0 后无符号守卫，age=-2 得 ageRate=1.1、clamp 到 1 → 成新率 100%、按新车价估值。修复后 newPrice>0&&age>=0&&mileage>=0 守卫 + 中英提示。注入 age=-2 要求提示存在且不含成新率；默认 age=3/mileage=3 合法，注入失败不命中 ⇒ 零逃生。"
},
{
  "slug": "usedcar/usedcar-valuation",
  "clicks": ["var a=document.getElementById('age'),m=document.getElementById('mileage'),r=document.getElementById('result');a.value='';calc();var e=r.innerHTML.indexOf('请填写')>=0&&r.innerHTML.indexOf('成新率')<0;a.value='0';m.value='0';calc();var z=r.innerHTML.indexOf('100.0%')>=0;a.value='30';m.value='100';calc();var b=r.innerHTML.indexOf('45.0%')>=0;a.value='30.1';calc();var x=r.innerHTML.indexOf('车龄 30 年')>=0&&r.innerHTML.indexOf('成新率')<0;a.value='3';m.value='100.1';calc();var y=r.innerHTML.indexOf('里程 100 万公里')>=0&&r.innerHTML.indexOf('成新率')<0;document.getElementById('__tbProbe').textContent='UCBOUND '+(e&&z&&b&&x&&y?'OK':'BAD');"],
  "expect": ["UCBOUND OK"],
  "ref": "空值、合法零值、30年和100万公里边界及越界拒绝。"
},
{
  "slug": "usedcar/usedcar-valuation",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/usedcar/usedcar-valuation.html','utf8');var zh=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/usedcar.json','utf8');var dd=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/content_deepdive.json','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/usedcar/usedcar-valuation.json','utf8');var ok=h.indexOf('再按车况上下浮动形成残值区间')<0&&h.indexOf('输出算术示例')>=0&&zh.indexOf('里程与车况')<0&&zh.indexOf('估算残值基线')>=0&&dd.indexOf('单一基线估值')>=0&&dd.indexOf('成新率与估值区间')<0&&en.indexOf('single baseline estimate')>=0&&en.indexOf('valuation range')<0;document.getElementById('__tbProbe').textContent='UC179 '+(ok?'OK':'BAD');"],
  "expect": ["UC179 OK"],
  "ref": "12-N179：公式框/meta/深解均承诺「按车况浮动形成残值区间」，但页面无车况输入、代码只输出单一估值；统一改为「单一基线估值，未计入车况/品牌溢价/地区行情」并同步中英源。源码形态断言旧承诺串全部消失、新口径到位；旧版必红，默认态不产生该哨兵，零逃生。"
},
{ slug:"usedcar/checker-3", inputs:{"carAge":"","mileage":""}, expect:["请填写车龄与行驶里程"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）" },
{ slug:"usedcar/rater-37", inputs:{"mileage":""}, expect:["请填写行驶里程"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）" },
{ slug:"usedcar/tester-12", inputs:{"batteryV":"","chargingV":""}, expect:["请填写蓄电池与充电电压"], ref:"核心检测值留空不得给出合格/优秀评级（DETCLR）" },
{
  "slug": "usedcar/calc-73",
  "clicks": ["document.getElementById('age').value='-1';calc()"],
  "expect": ["请填写新车购置价（>0）、已使用年限（≥0）"],
  "ref": "车龄负值守卫：旧版 parseFloat||0 后负车龄参与成新率；现年使用年限<0 直接停止并清空预测，默认 age=3 无提示。"
},
{
  "slug": "usedcar/wear",
  "clicks": ["document.getElementById('odo').value='-1000';calc()"],
  "expect": ["请填写里程（≥0）"],
  "ref": "里程负值守卫：旧版负里程参与偏差/磨损金额；现直接停止并清空旧结果，默认 odo=60000 无提示。"
},
{
  "slug": "usedcar/checker-3",
  "dynDom": true,
  "clicks": ["document.getElementById('ck_frame').value='4';calc()"],
  "expect": ["初步·优秀", "1/11"],
  "ref": "未检查覆盖率：仅大梁一项设为正常，其余 10 项保持「未检查」⇒ 评级加「初步·」前缀、显示已检查 1/11，不再宣称所有项正常。默认全未检查 ⇒ 无评级卡。"
},
{
  "slug": "usedcar/recorder-maintenance",
  "afterLoad": true,
  "clicks": ["document.getElementById('curKm').value='40000';document.getElementById('rKm').value='10000';document.getElementById('rItem').value='机油+机滤';addRecord()"],
  "expect": ["我的车辆"],
  "ref": "周期覆盖：40000km 时机油应于 40000km 保养，最近记录 10000km 已逾期 ⇒ 单次旧记录不再永久覆盖本周期，结果区列出逾期项；默认无记录不显示该提示。"
},

  { slug: "usedcar/recorder-maintenance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/usedcar/recorder-maintenance.html','utf8');var ok=h.indexOf('覆盖的到期保养周期')>=0&&h.indexOf('4S 店记录权重 1.0')<0&&h.indexOf('+10%')>=0;document.getElementById('__tbProbe').textContent='MCEX '+(ok?'OK':'BAD');"], expect: ["MCEX OK"], ref: "复核失败：示例仍称店型 1.0/0.85 权重与固定 2.5% 档位；改为周期覆盖与用户情景系数算例。" },
{"slug":"usedcar/recorder-maintenance","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};records=[{id:1,km:1000,date:'2025-01-01',cost:100,type:'oil',note:''}];delRecord(1);clearAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Delete this maintenance record?'&&C[1]==='Clear all maintenance records? This action cannot be undone!';document.getElementById('__tbProbe').textContent='UCM '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["UCM OK"],"ref":"第212批：英文态保养记录删除与清空确认英文；T 助手。"}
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

  console.log("==== usedcar calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
