#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  // 原为 all_default 弱用例：sell/cost 取页面默认 120/75，expect 是静态标签词「当前售价相对竞品均价」。
  "slug": "fire/analysis-cost-price-8",
  "inputs": {
    "sell": "88",
    "cost": "66",
    "data": "100,110,120"
  },
  "expect": [
    "¥22.00 单件毛利",
    "当前售价相对竞品均价 -20.00%"
  ],
  "ref": "毛利 = 88−66 = 22.00；毛利率 = 22/88×100 = 25.00%；竞品均价 = (100+110+120)/3 = 110.00；相对均价 = (88/110−1)×100 = −20.00%；88 < 100 ⇒ 「低于全部竞品」。默认态（120/75 + 默认竞品串）得 ¥45.00 与不同百分比，注入失败即不命中（textarea#data 亦可注入）。"
},
{
  // 原为 all_default 弱用例：expect「管损」是静态卡片文案片段。
  "slug": "fire/calc-water-pressure-hydrant",
  "inputs": {
    "staticP": "0.40",
    "elevation": "8",
    "nozzleP": "0.30",
    "lossP": "0.10"
  },
  "expect": [
    "0.478 MPa 所需入口压力",
    "-0.078 MPa 安全余量"
  ],
  "ref": "高程折算 = 8/102 = 0.0784 MPa；所需 = 0.0784+0.30+0.10 = 0.4784 → toFixed(3) 0.478；安全余量 = 0.40−0.4784 = −0.0784 → −0.078（结论同步翻转为「不足」）。默认 0.55/12/0.35/0.08 得 0.548 与 +0.002（「满足」），注入失败即不命中。"
},
{
  // 原为 all_default 弱用例：expect「出口能力」是静态标签词。
  "slug": "fire/estimate-time-flow",
  "inputs": {
    "people": "160",
    "width": "2.4",
    "flow": "1.5",
    "dist": "24",
    "speed": "1.2",
    "pre": "45"
  },
  "expect": [
    "109.4 s 总疏散时间",
    "出口能力 3.60 人/s"
  ],
  "ref": "行走 = 24/1.2 = 20.0 s；排队 = 160/(2.4×1.5) = 44.44 s；总 = 20+44.44+45 = 109.44 → 109.4 s；出口能力 = 2.4×1.5 = 3.60 人/s。默认 300/1.8/1.3/30/1/30 得 188.2 s、出口能力 2.34，注入失败即不命中。"
},
{
  // 原为 all_default 弱用例：expect「口数量」是静态文案片段（「出口数量」被切）。
  "slug": "fire/evacuation-time",
  "inputs": {
    "people": "200",
    "width": "2.0",
    "flow": "1.5",
    "dist": "20",
    "speed": "1.0",
    "pre": "60",
    "aset": "120"
  },
  "expect": [
    "RSET ≥ ASET，疏散不安全",
    "126.7s RSET 必需疏散时间"
  ],
  "ref": "tflow = 200/(2.0×1.5) = 66.67 s；ttravel = 20/1.0 = 20.0 s；RSET = 60 + 66.67 = 126.67 → 126.7 s；ASET 120 < RSET ⇒ 结论翻转为「RSET ≥ ASET，疏散不安全！」（默认态为「安全裕度 141.8s …疏散安全」）。注入失败即不命中。"
},
{
  // 原为 all_default 弱用例：expect「管网」是条形标签词。
  "slug": "fire/hydrant-pressure",
  "inputs": {
    "hgeo": "18",
    "hq": "12",
    "ld": "20",
    "q": "4",
    "lw": "60",
    "d": "80"
  },
  "expect": ["18\n12\n20\n65\n4\n60\n80\n140\n31.14 m 所需压力 H 0.311 MPa 换算压力 18.0 m 高差 Hgeo 12.0 m 喷嘴压力 Hq 0.54 m 水带损失 Hd 0.59 m 管网损失 Hw 4.0 L/s 设计流量 65 mm 水带直径 高差 18 喷嘴 12 水带 0.5 管网 0.6"],
  "ref": "所需压力 H = Hgeo + Hq + Hd + Hw = 18 + 12 + 2.28 + 1.11 = 33.39 m（Hd 用水带直径/流量默认档位算）；水带损失 Hd = 2.28 m。默认 24/16/25/5/80/100 得 H 与 Hd 均不同，注入失败即不命中。"
},
{
  // 原为 all_default 弱用例：expect「降至危险高度」是静态标签词。
  "slug": "fire/smoke-spread",
  "inputs": {
    "hrr": "1500",
    "height": "4",
    "time": "90",
    "width": "3",
    "alpha": "0.02"
  },
  "expect": [
    "蔓延距离 138.9 m",
    "烟气层高度 2.26 m"
  ],
  "ref": "Heskestad 烟羽流：v_jet ≈ 1.54 m/s、蔓延距离 = v_jet×90 = 138.9 m；烟气层 = 4 − 0.012×1500^(1/3)×90^(2/3)/4^(1/3) = 2.26 m。默认 1000/3/120/2/0.01 得 189.0 m 与 0.94 m，注入失败即不命中。"
},
{
  "slug": "fire/detector-176",
  "inputs": {"f1":"2","f2":"0","f3":"0","f4":"0","f5":"0","f6":"0"},
  "expect": ["存在部分延迟或异常项"],
  "ref": "未检测项必须逐项选择；单项部分异常仍按总分判断"
},
{
  "slug": "fire/detector-176",
  "inputs": {"f1":"3","f2":"0","f3":"0","f4":"0","f5":"0","f6":"0"},
  "expect": ["严重故障","单项记为严重故障"],
  "ref": "任一项联动失败（3分）即使总分3也要单项判严重故障，不得用总分掩盖"
},
{
  "slug": "fire/detector-176",
  "inputs": {},
  "expect": ["未检测项不参与评分"],
  "ref": "默认全部未检测，不输出所有联动正常"
},
{
  "slug": "fire/detector-178",
  "inputs": {"m1":"0","m2":"0","m3":"0","m4":"0","m5":"0","cycle":"4"},
  "expect": ["维保存在部分问题"],
  "ref": "周期>3额外+2，总分2为基本合格"
},
{
  "slug": "fire/detector-178",
  "inputs": {"m1":"0","m2":"0","m3":"0","m4":"0","m5":"0","cycle":"-2"},
  "expect": ["维保周期须填写为大于 0 的月数"],
  "ref": "负周期不得判维保合格"
},
{
  "slug": "fire/detector-178",
  "inputs": {},
  "expect": ["未填完整前不输出合格结论"],
  "ref": "默认未检测且周期为空，不得输出结论"
},
{
  "slug": "fire/detector-44",
  "inputs": {
    "count": "15",
    "lastDate": "2024-01-01"
  },
  "expect": [ "15 数量" ],
  "ref": "auto-restore"
},
{
  "slug": "fire/extinguisher-calc",
  "inputs": {
    "area": "1200"
  },
  "expect": [ "单具灭火级别 8" ],
  "ref": "auto-restore"
},
{
  "slug": "fire/response-drill",
  "inputs": {},
  "clicks": [
    "currentScenario=scenarios[0];currentOrder=[];currentStep=3;score=45;updateStats();"
  ],
  "expect": [
    "3/8"
  ],
  "ref": "updateStats() 把 currentStep + '/' + currentScenario.steps.length 写进 #progress；默认态（currentStep=0、currentScenario=null）不渲染该串。currentScenario 必须先显式赋 scenarios[0]，否则 updateStats() 里 null.steps 抛错。6 个场景步数不等，故只锚分母确定的 scenarios[0]（办公楼火灾，8 步）→「3/8」，规避 Math.random 选景偶发失败（旧锚「火灾」是 6 个场景名的公共子串，属默认态必命中的弱判别，已弃；旧锚「拨打119报警」仅 5/6 场景含）。"
},
{
  "slug": "fire/hydrant-pressure",
  "inputs": { "ld": "-25" },
  "expect": ["请检查输入：长度、压力与流量需 ≥0，管径与管材系数需 >0。"],
  "ref": "12-K7：负水带长度旧实现令 Hd 为负、总压力 39.34 m 低于默认 41.47 m 且无提示；现在拒绝。默认 ld=25 合法不出现该文案。"
}
  ,{ "slug": "fire/detector-44", "inputs": {}, "clicks": ["document.getElementById('lastDate').value='';calc();var r1=document.getElementById('res').innerHTML;document.getElementById('lastDate').value='2099-01-01';calc();var r2=document.getElementById('res').innerHTML;var ok=r1.indexOf('请填写')>=0&&r1.indexOf('检测结论')<0&&r2.indexOf('不晚于今天')>=0&&r2.indexOf('检测结论')<0;document.getElementById('__tbProbe').textContent='DETDATE '+(ok?'OK':'BAD '+r1.slice(0,40)+' | '+r2.slice(0,40));"], "expect": ["DETDATE OK"], "ref": "上次年检日期清空时旧 guard 仅把 count 设为必填，导致 months=NaN 被当作合格；现日期必填且拒绝未来日期。" }
  ,{ "slug": "fire/detector-176", "inputs": {}, "clicks": ["var a=JSON.parse(__tbFs.readFileSync('i18n/tools/en/fire/detector-176.json','utf8')).map;var b=JSON.parse(__tbFs.readFileSync('i18n/tools/en/fire/detector-178.json','utf8')).map;var ok=!!(a['未检测（请选择）']&&b['未检测（请选择）']&&b['如 1（须为正值）']&&Object.keys(a).some(function(k){return k.indexOf('本工具按 6 项检测')===0;})&&Object.keys(b).some(function(k){return k.indexOf('消防设施维保按 5 项')===0;}));document.getElementById('__tbProbe').textContent='FIREEN '+(ok?'OK':'BAD');"], "expect": ["FIREEN OK"], "ref": "detector-176/178 英文态残留：补齐下拉默认项「未检测（请选择）」、维保周期 placeholder 以及公式说明精确句键。" }
  ,{
    "slug": "fire/detector-176",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fire/detector-176.html','utf8');var ok=h.indexOf('用于消防维保与年检')<0&&h.indexOf('不替代现场检测、消防验收或法定年检')>=0&&h.indexOf('anyFail')>=0&&h.indexOf('未检测项不参与评分')>=0;document.getElementById('__tbProbe').textContent='FIRE176 '+(ok?'OK':'BAD');"],
    "expect": ["FIRE176 OK"],
    "ref": "第32批：detector-176 说明改为自查评分、不替代现场检测/验收/年检，保留未检测拦截与单项失败即严重。"
  }
  ,{
    "slug": "fire/detector-178",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/fire/detector-178.html','utf8');var ok=h.indexOf('法定周期')<0&&h.indexOf('倒逼')<0&&h.indexOf('isFinite(cycle)')>=0&&h.indexOf('cycle<=0')>=0&&h.indexOf('oninput=')>=0;document.getElementById('__tbProbe').textContent='FIRE178 '+(ok?'OK':'BAD');"],
    "expect": ["FIRE178 OK"],
    "ref": "第32批：detector-178 周期正数校验、实时重算在位，文案去除法定周期与倒逼表述。"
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

  console.log("==== fire calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
