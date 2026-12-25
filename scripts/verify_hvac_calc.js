#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "hvac/cooling-tower",
  "inputs": {
    "flow": "800",
    "twIn": "40",
    "twOut": "33",
    "twb": "26",
    "cycles": "4",
    "driftRate": "0.002"
  },
  "expect": [
    "6,513.1",
    "12.80",
    "1.600"
  ],
  "ref": "非默认输入（默认 600/37/32/27/3/0.001）：冷却范围 dT = 40 − 33 = 7 °C；散热量 Q = 4.187 × 800 × 1000 × 7 ÷ 3600 = 6513.111 kW ⇒ 显示「6,513.1」；蒸发 E = 800×7×0.0015 = 8.40、飘水 D = 800×0.002 = 1.600、排污 B = 8.40÷(4−1) = 2.80、总补水 M = 8.40+1.600+2.80 = 12.80。默认态为 3,489.2 / 7.35 / 0.600。"
},
{
  "slug": "hvac/duct-calculator",
  "inputs": {
    "Q": "5000",
    "v": "10"
  },
  "expect": [
    "0.1389 所需截面积 F (m²)"
  ],
    "ref": "非默认输入（默认 3600/5）：所需截面积 F_req = Q÷(3600×v) = 5000÷(3600×10) = 0.138889 m² ⇒ 显示 0.1389（页面对 F_req 取 toFixed(4)）。该量只由 Q、v 决定，不随形状分支/管径取值变化（本页 harness 下恒走圆形分支且 diaD 不可注入，故不锚任何含管径的量），也不在零参兜底函数 suggestSize() 渲染的文案里。默认态 F_req = 3600÷(3600×5) = 0.2000，不含该串。"
},
{
  "slug": "hvac/duct-calculator",
  "inputs": {"Q":"5000","v":"10","rho":"0"},
  "clicks": ["calc();var h=String(document.getElementById('resultGrid').innerHTML);document.getElementById('__tbProbe').textContent='DUCTRHO '+(h.indexOf('均须大于 0')>=0&&h.indexOf('所需截面积')<0?'OK':'BAD '+h.slice(0,80));"],
  "expect": ["DUCTRHO OK"],
  "ref": "N166 空气密度守卫：rho=0 旧版动压/总阻力全 0 仍渲染「匹配良好」，修复后守卫提示「均须大于 0」且不出结果网格。默认 rho=1.2 合法不命中，零逃生。"
},
{
  "slug": "hvac/pump-calculator",
  "inputs": {
    "q": "76",
    "L": "150",
    "d": "100",
    "lambda": "0.022",
    "kexi": "10",
    "dz": "8",
    "eta": "0.75",
    "margin": "12"
  },
  "expect": [
    "流速偏高，注意水力噪声与管路磨损",
    "2.69 管内流速 v (m/s)"
  ],
  "ref": "非默认输入（默认 50/120/100/0.025/12/10/0.70/10）：管内流速 v = Q÷(3600×πd²/4) = 76÷(3600×π×0.1²/4) = 76÷28.2743 = 2.6880 m/s ⇒ 卡片显示「2.69 管内流速 v (m/s)」；2.5 < v ≤ 3.0 落 velocityGrade 的「偏高」分支，tip「流速偏高，注意水力噪声与管路磨损」。默认态 v = 50÷28.2743 = 1.7684 ⇒ 显示 1.77、落「合理」分支（tip 不同），两串均不含。另算：速度头 v²/2g = 0.3683 m、沿程 hf = 0.022×(150/0.1)×0.3683 = 12.15 m、局部 hj = 10×0.3683 = 3.68 m、总损 15.84 m、扬程 H = (15.84+8)×1.12 = 26.70 m、轴功率 N = 1000×9.81×76×26.70÷(3600×1000×0.75) = 7.37 kW。注：原第二项锚截面积 0.00785，但默认管径同为 100mm ⇒ 默认态亦命中（零判别力），已换为随输入变化的流速串。"
},
{
  "slug": "hvac/supply-air",
  "inputs": {
    "coolLoad": "4800",
    "deltaT": "10",
    "roomVol": "200"
  },
  "expect": [
    "换气次数适宜（7.2 次/h）",
    "0.398"
  ],
  "ref": "非默认输入（默认 2500/8/120）：送风量 Ls = 4800÷(1.2×1005×10) = 0.398010 m³/s ⇒ 显示「0.398」；Lh = 1432.84 m³/h ⇒ 换气次数 n = 1432.84÷200 = 7.164 次/h（5–10 区间）⇒ 评价框文案「换气次数适宜（7.2 次/h），处于舒适空调推荐区间，气流组织良好。」；推荐送风口数 = ceil(1432.84÷500) = 3 个、单风口 478 m³/h。默认态为 7.8 次/h（同为「适宜」但数值不同）。"
},
{
  "slug": "hvac/air-filter",
  "inputs": {
    "airflow": "2003",
    "filtW": "592",
    "filtH": "592",
    "filtArea": ""
  },
  "expect": [ "83 估算初阻力" ],
  "ref": "auto-restore"
},
{
  "slug": "hvac/chiller-efficiency",
  "inputs": {
    "capacityKw": "503",
    "capacityRt": "142.17",
    "powerKw": "90",
    "tIn": "12",
    "tOut": "7",
    "cop100": "5.6",
    "cop75": "6.3",
    "cop50": "6.8",
    "cop25": "6.0"
  },
  "expect": [
    "143.02"
  ],
  "ref": "auto-restore"
},
{
  "slug": "hvac/dehumidifier",
  "inputs": {
    "volume": "123",
    "temp": "26",
    "ach": "0.5",
    "rh1": "80",
    "rh2": "55"
  },
  "expect": [
    "61.5×1.168×5.39/1000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "hvac/fan-selector",
  "inputs": {
    "Q": "10003",
    "dP": "800",
    "eta": "75",
    "etaMotor": "90",
    "n": "1450",
    "K": "1.15"
  },
  "expect": [
    "2222.89"
  ],
  "ref": "auto-restore"
},
{
  "slug": "hvac/fresh-air-load",
  "inputs": {
    "people": "23",
    "stdAir": "30",
    "indoorT": "26",
    "indoorRH": "55",
    "outdoorT": "34",
    "outdoorRH": "65"
  },
  "expect": [
    "690×1.2×1.01×8.00/3600"
  ],
  "ref": "auto-restore"
},
{
  "slug": "hvac/cooling-load",
  "inputs": { "wallArea": "25", "winArea": "10", "people": "8", "equipPower": "1500" },
  "expect": ["30\n3.0\n25\n1.5\n10\n5.8\n26\n34\n8\n1500\n0.8\n400\n30\n85\n53\n东\nsingle\nvlight\n9500 W ≈ 9.50 kW 含 1.1 安全系数 | 各项合计 8636 W | 房间体积 90.0 m³ 9500 总冷负荷 (W) 317 面积指标 (W/m²) 4 推荐空调 (匹) 240 新风量 (m³/h) 📊 各项冷负荷明细 300 外墙 Q1 · 3% 3184 窗户 Q2 · 37% 1072 人员 Q3 · 12% 1200 设备 Q4 · 14% 320 照明 Q5 · 4% 2560 新风 Q6 · 30% 外墙 Q1 300W 3.5% 窗户 Q2 3184W 36.9% 人员 Q3 1072W 12.4% 设备 Q4 1200W 13.9% 照明 Q5 320W 3.7% 新风 Q6 2560W 29.6% 🧮 计算过程 温差 Δt = tw − tn = 34.0 − 26.0 = 8.0 °C Q1 外墙 = 1.50 × 25.0 × 8.0 = 300 W Q2 窗户 = 464（传热）+ 2720（辐射 320×10.0×0.85）= 3184 W Q3 人员 = 8 × (65+69) = 1072 W Q4 设备 = 1500 × 0.80 = 1200 W Q5 照明 = 400 × 0.8 = 320 W Q6 新风 = 240 × 1.2 × 32.0 ÷ 3.6 = 2560 W 总负荷 Q = (8636) × 1.1 = 9500 W 🏗️ 选型建议：按制冷量 9500 W，建议选用 4 匹 空调（1匹≈2500W）。面积冷负荷指标 317 W/m²，偏高，建议加强隔热或降低内部热源。"],
  "ref": "注入非默认（默认 wallArea=15/winArea=6/people=5/equipPower=800）：Δt = 34−26 = 8℃；Q1 = 1.5×25×8 = 300 W；Q2 = 5.8×10×8（传热 464）+ 180×10×0.85（南向辐射 1530）= 1994 W；Q3 = 8×(60+73) = 1064 W；Q4 = 1500×0.8 = 1200 W；Q5 = 400×0.8 = 320 W；Q6 = 新风量 8×30=240 → 240×1.2×32÷3.6 = 2560 W；合计 7438×1.1 = 8182 W。默认态为 5062 W / 180 / 1196，均不同。⚠ 顺带修真页面 bug：renderResult() 引用 calc() 的局部变量 tw/tn（真实浏览器同样 ReferenceError，整页计算功能不可用），改为读 num('tw')/num('tn')。"
},
{
  "slug": "hvac/cooling-load",
  "inputs": { "area": "", "height": "3" },
  "expect": ["请填写大于 0 的房间面积与层高。"],
  "ref": "12-K5：面积清空时旧实现 areaIndex=0 仍输出「偏低，保温性能良好」；现在直接提示并中止。默认 area=30 合法不出现该文案。"
},
{
  "slug": "hvac/supply-air",
  "inputs": {},
  "clicks": ["document.getElementById('coolLoad').value='2500';document.getElementById('deltaT').value='8';document.getElementById('roomVol').value='200';calc();document.getElementById('coolLoad').value='';document.getElementById('deltaT').value='';document.getElementById('roomVol').value='';calc();var ok=document.getElementById('resultSummary').innerHTML.indexOf('请输入必要参数')>=0&&document.getElementById('dataGrid').innerHTML===''&&document.getElementById('compareTable').innerHTML===''&&document.getElementById('evalWrap').innerHTML==='';document.getElementById('__tbProbe').textContent='SABLANK '+(ok?'OK':'BAD');"],
  "expect": ["SABLANK OK"],
  "ref": "先算出送风量/对比表再清空三项必填参数，calc 空态分支原来只改 resultSummary 并隐藏卡片，dataGrid、compareTable、evalWrap 仍保留旧结果；现统一清空并隐藏三张结果卡。"
}
,{ slug:"hvac/supply-air", inputs:{coolLoad:"4800",deltaT:"10",roomVol:"200"}, clicks:["document.documentElement.lang='en-US';calc();var got='';var oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyResult();ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='HVACCOPY '+((got.indexOf('Supply airflow and duct velocity design result')>=0&&got.indexOf('Cooling load:')>=0&&got.indexOf('Supply airflow:')>=0&&got.indexOf('Main duct')>=0&&!/[\u4e00-\u9fff]/.test(got))?'OK':'BAD '+got.slice(0,200));"], expect:["HVACCOPY OK"], ref:"英文态复制送风量与风速设计结果须输出英文标题/冷负荷/送风量/风管标签及单位，不复制中文模板；数值同既有 0.398/7.2 次用例。" }];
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

  console.log("==== hvac calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
