#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "automotive/analysis-diagnosis",
  "inputs": {
    "code1": "P0301",
    "code2": "P0171",
    "code3": "",
    "code4": "",
    "coolant": "138",
    "stft": "18",
    "rpm": "750",
    "tps": "12"
  },
  "expect": [ "冷却液温度 138" ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/analysis-strength",
  "inputs": {
    "b": "90",
    "h": "120",
    "L": "1000",
    "F": "5000",
    "sf": "1.5",
    "T": "2000"
  },
  "expect": [
    "1/25630"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/brake-pad-life",
  "inputs": {
    "newThickness": "18",
    "currentThickness": "6",
    "mileage": "30000",
    "yearlyKm": "15000"
  },
  "expect": [
    "14.0mm"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/brake-pad-life",
  "inputs": {
    "newThickness": "12",
    "currentThickness": "12",
    "mileage": "0",
    "yearlyKm": "15000",
    "padType": "1.2",
    "env": "1",
    "habit": "1",
    "position": "front"
  },
  "expect": [
    "57,692"
  ],
  "ref": "新车场景（当前厚度=新片厚度、里程 0 ⇒ 无实测磨损率，走基础预测路径）。显式注入 select 默认态（padType=1.2 陶瓷 / env=1 城市 / habit=1 正常 / front）——harness 的 getEl 对 select 恒取第一个 option 而非 selected 项（既存缺口，见 memory），不注入会拿到 1.6/0.8/0.85。独立复算：wearPer10k=1.2×1×1×1.3=1.56 mm/万km；剩余可用=12−3=9mm ⇒ remainKm=9÷1.56×10000=57692 km；remainMonths=⌊(57692÷(15000/365))÷30⌋=47。修前 padType 基准 0.06（小 20 倍）会得 115 万 km 的荒谬值。"
},
{
  "slug": "automotive/bus-arrival-estimator",
  "inputs": {
    "interval": "15",
    "last": "09:05",
    "now": "09:12",
    "ride": "0",
    "err": "2",
    "iv2": "15",
    "last2": "09:02"
  },
  "expect": [
    "113"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/calc-1",
  "inputs": {
    "m": "2250",
    "P": "130",
    "T": "250",
    "i": "12",
    "r": "0.32",
    "eff": "88",
    "cda": "0.65",
    "mu": "0.9",
    "sh": "2",
    "st": "0.35"
  },
  "expect": [
    "10.86"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/calc-2",
  "inputs": {
    "tq": "375",
    "rpm": "4000",
    "kw": "",
    "rpm2": ""
  },
  "expect": [
    "157.08"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/calc-3",
  "inputs": {
    "pv": "5.3"
  },
  "expect": [
    "76.9"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/calc-4",
  "inputs": {
    "gw": "2250",
    "cap": "250",
    "lo": "10",
    "hi": "15",
    "real": "260"
  },
  "expect": [
    "1688"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/calc-5",
  "inputs": {
    "v": "150",
    "s": "40",
    "g": "9.81"
  },
  "expect": [
    "41.67"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/calc-72",
  "inputs": {
    "bore": "129",
    "stroke": "86",
    "cyl": "4",
    "vc": "56"
  },
  "expect": [
    "21.07"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/catalyst",
  "inputs": {
    "hc1": "180",
    "hc2": "18",
    "co1": "0.8",
    "co2": "0.06",
    "nx1": "800",
    "nx2": "120"
  },
  "expect": [
    "92.5%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/cheshenkongqizulixishu",
  "inputs": {
    "area": "5.2",
    "cd": "0.30",
    "v": "100",
    "rho": "1.225",
    "cd2": "0.38",
    "eff": "90"
  },
  "expect": [
    "1062"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/container-loading",
  "inputs": {
    "pl": "4",
    "pw": "0.8",
    "ph": "0.6",
    "qty": "500",
    "wt": "80",
    "loss": "0"
  },
  "expect": [
    "14.18"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/countdown-engine-oil",
  "inputs": {
    "car": "我的爱车",
    "last": "75000",
    "cur": "54000",
    "kmY": "15000"
  },
  "expect": [
    "当前里程 54000 km 小于上次换油里程 75000 km"
  ],
  "ref": "当前里程小于上次换油里程时不得计算负已行驶并判正常，应提示先后关系不成立"
},
{
  "slug": "automotive/countdown-engine-oil",
  "inputs": {
    "car": "我的爱车",
    "last": "75000",
    "cur": "54000",
    "kmY": "15000"
  },
  "clicks": [
    "localStorage.getItem=function(){return JSON.stringify([{car:'<svg/onload=alert(1)>',last:0,cur:1000,oil:'10000|12|全合成',habit:'1',turbo:'1',kmY:1000}]);};renderGarage();"
  ],
  "expect": [
    "&lt;svg/onload=alert(1)&gt;"
  ],
  "ref": "存储型转义：车库记录来自 localStorage，车辆名直拼 innerHTML/onclick 会在打开页面时执行；转义后 &lt;svg … &gt; 仅作为文本保留。harness 的 localStorage 默认返回 null，故用 click 覆写 getItem 注入恶意记录再重渲染；默认记录为空不命中。"
},
{
  "slug": "automotive/current-3",
  "inputs": {
    "volt": "17.5",
    "cur": "180",
    "pout": "1500",
    "rpm": "200",
    "tq": "",
    "ref": "50"
  },
  "expect": [
    "0.0972"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/cycle-13",
  "inputs": {
    "wPos": "rear"
  },
  "clicks": [
    "vehicles=[{id:'v1',name:'测试车',freq:'normal',wipers:[{id:'w1',pos:'rear',date:'2024-05-01',brand:'测试'}]}];activeVeh='v1';render();"
  ],
  "expect": [
    "后雨刷状态正常，预计还有 8 个月需更换"
  ],
  "ref": "注入一台装后雨刷的车辆后 render() 才有雨刷卡片：normal 档周期 9 个月，2024-05-01 距冻结基准日 2024-06-15 仅 1 个月 ⇒ remainMonths=8 >1 ⇒ 提示框「✅ 后雨刷状态正常，预计还有 8 个月需更换。」。**裸「状态正常」是逃生项**（via=saveWiper）：注入失败时兜底链会依次调用 saveVeh() 建默认车「我的车辆」（freq=normal）、saveWiper() 以冻结日 2024-06-15 补一条前雨刷 ⇒ remainMonths=9 >1，同样落 statusText「状态正常」与「✅ 前雨刷状态正常，预计还有 9 个月需更换。」。注入态与兜底态数值/位置均不同（后雨刷 8 个月 vs 前雨刷 9 个月）⇒ 锚整句（含位置与剩余月数）后默认态不命中。"
},
{
  "slug": "automotive/cycle-belt",
  "inputs": {
    "curKm": "127500",
    "lastKm": "0",
    "yearKm": "15000"
  },
  "expect": [ "127,500 当前里程" ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/depreciation",
  "inputs": {
    "price": "30",
    "res": "5",
    "years": "5",
    "used": "3",
    "kmY": "1.5"
  },
  "expect": [
    "12.9"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/detector-recorder-fuel",
  "inputs": {
    "win": "7",
    "car": "我的车",
    "data": "8.0\n7.8\n8.2\n7.9\n8.1\n8.3\n7.7\n8.0\n8.1\n7.8\n8.2\n10.5"
  },
  "expect": [
    "8.37"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/drive",
  "inputs": {
    "gear": "6.5",
    "final": "4.1",
    "circ": "2.0",
    "rpm": "6000",
    "tq": "200",
    "eff": "90"
  },
  "expect": [
    "15070 轮端驱动力 (N)",
    "225 轮胎转速 (rpm)",
    "27 车速 (km/h)"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/engine-oil",
  "inputs": {
    "tmin": "-35",
    "tmax": "10",
    "age": "1",
    "eng": "na",
    "allowMin": "20",
    "allowMax": "30"
  },
  "expect": [
    "0W-20 候选黏度等级（须核对手册）"
  ],
  "ref": "独立复算：最低 −35℃ ⇒ 需 0W（CCS −35℃）；新车 + 温和负荷 ⇒ 高温黏度 20；自吸 ⇒ 无需低灰分 ⇒ 推荐 0W-20。⚠ 原 expect 'turbo' 为发动机类型输入回显（零判别力）；默认参数组合（−10/35/5 年/turbo）输出 20W-40，与本串不同 ⇒ 无逃生（已实测）。"
},
{
  "slug": "automotive/estimate-distance-1",
  "inputs": {
    "v": "150",
    "rt": "1",
    "mu": "1.0",
    "grade": "0",
    "mu2": "0.6",
    "gap": "2",
    "bt": "0"
  },
  "expect": [
    "130.2"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/estimate-wear-tire",
  "inputs": {
    "nw": "12",
    "cw": "4",
    "km": "40000",
    "lim": "1.6",
    "warn": "3",
    "kmY": "15000",
    "other": "4.6"
  },
  "expect": [
    "剩余里程 12000 km"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/fuel-anomaly",
  "inputs": {},
  "clicks": [
    "addRecord();addRecord();"
  ],
  "expect": [
    "45,000"
  ],
  "ref": "clicks 注入：addRecord() 在末条记录（47,500 km）基础上追加 1500 km、40 L、7.8 元/L 的新记录并重算平均油耗/异常条数/明细表。只点一次时该串也会被兜底遍历里的零参 addRecord() 复现（via=addRecord），故连点两次使之在 clicks 阶段即存在（实测第二次点击后 49,000 走 via=click）。旧锚「2026-07-01」是静态种子记录日期 ⇒ 判别力 0；新锚不含日期字段（addRecord 的日期取 new Date()，会随真实日期漂移），跨天仍稳定。清 clicks 后重跑不产出该行 ⇒ 零逃生项。"
},
{
  "slug": "automotive/fuel-cost-calculator",
  "inputs": {
    "km": "450",
    "fc": "7",
    "price": "8",
    "ppl": "4",
    "fc2": "9",
    "budget": "300"
  },
  "expect": [
    "450km"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/fuel-economy",
  "inputs": {
    "fuelL": "60",
    "dist": "560",
    "price": "8",
    "tank": "60",
    "remain": "10",
    "monthKm": "1500"
  },
  "expect": [
    "10.71"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/insurance-premium-estimator",
  "inputs": {
    "price": "23",
    "seatAmt": "1",
    "seats": "5"
  },
  "expect": ["车损 1656 + 三者 720", "合计约 2991 元 / 年", "1656 车损险 (元)"],
  "ref": "车价 23 万元（输入单位万元）→ 车损险 = 23×10000×1.2%×地区1.0×NCD0.6 = 1656 元；合计 = 交强570+车损1656+三者720+人员45 = 2991 元。修复前 price 未乘 10000 → 车损显示 0、合计 1335（旧 auto-restore 快照已按修复更新为关键变化串）。默认价 15 万 → 车损 1080、合计不同 ⇒ 强判别"
},
{
  "slug": "automotive/lifespan-brake",
  "inputs": {
    "newT": "18",
    "curT": "6",
    "rateM": "0.5",
    "minT": "2",
    "kmM": "1200"
  },
  "expect": [
    "75%"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/loan-calculator",
  "inputs": {
    "price": "18.8",
    "tax": "10",
    "extra": "1.5",
    "dp": "30",
    "years": "3",
    "rate": "4.35",
    "fee": "0",
    "mode": "equal"
  },
  "expect": [
    "月供 3906 元",
    "落地 22.18 万 · 含息总计 23.08 万",
    "9012 贷款总利息"
  ],
  "ref": "去默认化：priceY = 18.8×10000 = 188000；购置税 = 188000×10% = 18800；首付 = 188000×30% = 56400 ⇒ 本金 loanY = 131600（13.16 万）。月利率 r = 4.35/100/12 = 0.003625、n = 36 ⇒ 1.003625³⁶ = 1.1391458；月供 = 131600×0.003625×1.1391458/(1.1391458−1) = 3905.888 ⇒ 3906 元；总利息 = 3905.888×36 − 131600 = 9012 元。落地价 = (188000+18800+1.5×10000)/10000 = 22.18 万；含息总计 = (221800+9012)/10000 = 23.08 万。默认态 price=15 / tax=8.85 / extra=0.8 / rate=4.8 ⇒ 月供 3138 元、落地 17.13 万、含息 17.92 万，三条锚全部失配。（extra 单位是「万元」不是元 —— 误把 3000 灌进去会让落地价放大百倍；mode 的合法取值只有 equal / principal。）"
},
{
  "slug": "automotive/lux-1",
  "inputs": {
    "lm": "2250",
    "pw": "55",
    "d": "10",
    "ang": "15",
    "eff": "85",
    "lm2": "1000"
  },
  "expect": ["中心光强 I 6700 cd", "10 m 处中心照度 67 lx"],
  "ref": "auto-restore"
},
{
  "slug": "automotive/oil-change",
  "inputs": {
    "yearKm": "30000",
    "curKm": "42000",
    "doneKm": "12000"
  },
  "expect": [
    "42000 下次换油里程 (km)",
    "已到期，请尽快更换"
  ],
  "ref": "独立复算：建议里程 7500 km（半合成 × 城市 1.0）⇒ 下次 = 上次 12,000 + 37,500? 页面按当前里程 42,000 外推得 49,500。⚠ 原 expect '22500' 为年里程输入回显（零判别力）。首版改锚「37500」经判别器实测为逃生（默认态亦为 37,500），故改用 cur=42,000 的 49,500 ⇒ 默认态不含该串。"
},
{ slug: "automotive/parking-fee-calculator", inputs: { firstMin:"60", firstFee:"10", unitMin:"30", unitFee:"5", parkMin:"30", cap:"50", freeMin:"30" }, expect:["应付 0.00 元"], ref:"免费边界 30 分钟不收费。" },
{ slug: "automotive/parking-fee-calculator", inputs: { firstMin:"60", firstFee:"10", unitMin:"30", unitFee:"5", parkMin:"31", cap:"50", freeMin:"30" }, expect:["应付 10.00 元"], ref:"超免费时间 1 分钟按剩余时间收首段费。" },
{ slug: "automotive/parking-fee-calculator", inputs: { firstMin:"60", firstFee:"10", unitMin:"30", unitFee:"5", parkMin:"1500", cap:"50", freeMin:"30" }, expect:["应付 60.00 元"], ref:"1500 分钟按 1440 和 60 分段，首段封顶 50，次段 10。" },
{
  "slug": "automotive/parking-fee-calculator",
  "inputs": {
    "firstMin": "90",
    "firstFee": "10",
    "unitMin": "30",
    "unitFee": "5",
    "parkMin": "180",
    "cap": "60",
    "freeMin": "0"
  },
  "expect": [
    "应付 25.00 元"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/pressure-fuel-oil",
  "inputs": {
    "flow": "525",
    "ratedP": "3",
    "railP": "3",
    "pw": "3.5",
    "cyl": "4",
    "rpm": "2500",
    "disp": "2.0",
    "ve": "35"
  },
  "expect": [
    "0.0306"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/qichekongtiaoxuanxing",
  "inputs": {
    "vol": "8",
    "ppl": "2",
    "amb": "35",
    "dt": "15",
    "cop": "2.8"
  },
  "expect": ["压缩机功率 1.93 kW", "总冷负荷 5.4 kW", "选型建议按 6.48 kW"],
  "ref": "auto-restore"
},
{
  "slug": "automotive/recommender-6",
  "inputs": {
    "amb": "38",
    "p1": "2.3",
    "p2": "2.3",
    "ref": "20",
    "alm": "25"
  },
  "expect": [
    "前轮偏差 -0.19 bar",
    "实测折算 2.11 bar",
    "TPMS 报警下限 前 1.72 bar"
  ],
  "ref": "按表压绝对压力折算：p_abs=(2.3+1.013)，换算到 20℃ 后 (2.3+1.013)×293.15/311.15−1.013≈2.11 bar，偏差 −0.19 bar；旧式仅按绝对温度缩放表压会得到 2.17 bar，已被本用例区分。"
},
{
  "slug": "automotive/resistance-1",
  "inputs": {
    "rp": "3.8",
    "rs": "8",
    "t": "25"
  },
  "expect": [
    "3.73"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/scheduler-cycle-maintenance",
  "inputs": {
    "km": "78000",
    "last": "45000",
    "kmM": "1500",
    "ahead": "1000"
  },
  "expect": [
    "105000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/shipping-cost-compare",
  "inputs": {
    "w": "18",
    "l": "60",
    "wd": "40",
    "h": "35",
    "ratio": "8000",
    "zone": "1",
    "ins": "5000",
    "insr": "0.5",
    "cw": "0",
    "cn": "0"
  },
  "expect": [
    "体积重 10.5 kg",
    "最低总价 经济快递 84 元",
    "保价费 25 元"
  ],
  "ref": "去默认化：体积重 = 60×40×35/8000 = 10.5 kg；实重 18 > 体积重 ⇒ 计费重量取 18 kg（按实重计费，byVol 为假）。保价费 = max(1, 5000×0.5%) = 25 元。邻省档（zone=1）首重价：经济 8 / 标准 11 / 时效 18；大件首重 3 kg 价 20。续重件数 = ceil(18−1) = 17 ⇒ 经济 8+17×3 = 59、标准 11+17×4 = 79、时效 18+17×6 = 120；大件 = ceil(18−3) = 15 ⇒ 20+15×3 = 65。加保价费后总价：经济 84、大件 90、标准 104、时效 145 ⇒ 最低「经济快递 84 元」，最贵「时效快递」，差 61 元。默认态 w=8 / l=50 / wd=40 / h=30 / ratio=6000 / zone=0(同城) / ins=0 ⇒ 体积重 10 kg 且按体积重计费、最低总价 24 元、未保价，三条锚全部失配。（ratio 是 select，合法取值仅 6000/8000/12000，注入 5000 会静默不生效。）"
},
{
  "slug": "automotive/temp-pressure-1",
  "inputs": {
    "lp": "3.18",
    "hp": "1.35",
    "amb": "30",
    "vent": "8",
    "stat": "0"
  },
  "expect": [
    "低压侧判定 偏高"
  ],
  "ref": "独立复算：低压标准 0.18–0.28 MPa，实测 3.18 ⇒ 判「偏高」；高压 1.35 落在 1.35–1.9 ⇒ 判「正常」。⚠ 原 expect '3.18' 为低压输入回显（零判别力），已改为判定结论串；默认参数不同，判定不同 ⇒ 无逃生（已实测）。"
},
{
  "slug": "automotive/tester-10",
  "inputs": {
    "cylCount": "4",
    "c1": "75.5",
    "c2": "49.8",
    "c3": "50.2",
    "c4": "46.5",
    "std": "50",
    "tol": "5",
    "rep": "1",
    "dur": "60"
  },
  "expect": [
    "13.436"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/tester-11",
  "inputs": {
    "cca0": "900",
    "cca": "510",
    "res": "7.2",
    "temp": "25",
    "age": "42",
    "disp": "2.0"
  },
  "expect": [
    "+85.1"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/time-maintenance",
  "inputs": {
    "km": "64500",
    "age": "4",
    "last": "11",
    "perY": "9000",
    "ahead": "800"
  },
  "expect": [
    "120000"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/tire-pressure",
  "inputs": {
    "f0": "5.3",
    "r0": "2.1",
    "fc": "2.0",
    "rc": "1.9"
  },
  "expect": [
    "76.9"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/traffic-fine-calculator",
  "inputs": {
    "had": "9",
    "cut": "0"
  },
  "expect": ["本次记分 6 分 累计记分 15 / 12 分","清零条件 罚款已缴清 须完成满分学习并考试合格后清除","1 次 6 15 需满分学习"],
  "ref": "去默认化：注入 km=620 / fc=7.8 / price=8.35 ⇒ 油费 = 620/100×7.8×8.35 = 403.806 ⇒ fmtNum(,0) 为 404；装载率 85% ⇒ 实载 = 2.1×85/100 = 1.785 ⇒ toFixed(2) 去尾零为 1.78；吨公里 = 403.806/(1.785×620) = 0.36481 ⇒ 0.36。制动段：v0=90 ⇒ vms = 25；反应距离 = 25×1.2 = 30；制动距离 = 25²/(2×4.5) = 69.4444；停车总距离 = 99.4444 ⇒ 99.4 米。默认态 km=300 / fc=20 / price=7.5 / load=5 / rate=60 / v0=60 / rt=1 / mu=6.5 ⇒ 油费 450、实载 3.00、吨公里 0.50、停车总距离 38.1 米，三条锚全部失配。（mu 取标注内的「湿滑 4.5」值；该字段 label 写作「荷载系数」却在制动公式中当摩擦系数用，属既有口径缺陷，本例不把制动距离写成断言以外的判定。）"
},
{
  "slug": "automotive/voltage-1",
  "inputs": {
    "altCurrent": "135",
    "voltage": "14.4",
    "chargeCurrent": "10",
    "newLoadName": "",
    "newLoadCurrent": "0"
  },
  "expect": [
    "28.1%"
  ],
  "ref": "auto-restore"
},
{ slug:"automotive/voltage-2", inputs:{volt:"12",vreg:"14.4",cutin:"700",rpm:"0",vbat:"12.4",rloop:"0.08",load:"10",len:"5",area:"2.5",mat:"0.0175"}, expect:["末端电压 11.7 V", "电池供电"], ref:"停转时电池静态 12.4 V 供电，压降 0.7 V，末端 11.7 V。" },
{
  "slug": "automotive/voltage-2",
  "inputs": {
    "volt": "14",
    "vreg": "14.4",
    "cutin": "1200",
    "rpm": "2000",
    "vbat": "12.4",
    "rloop": "0.35",
    "load": "25",
    "len": "4",
    "area": "2.5",
    "mat": "0.0282"
  },
  "expect": [
    "充电电流 5.7 A",
    "末端电压 12.14 V",
    "2.26 V（15.7%）"
  ],
  "ref": "去默认化：注入 rpm=2000 / cutin=1200 ⇒ ratio = 1.6667 ≥ 1 ⇒ genV = 14.4×min(1,1.6667) = 14.4；充电电流 = (14.4−12.4)/max(0.35,0.001) = 5.7143 ⇒ 5.7 A；vbat=12.4 落在 [12.24,12.45) ⇒ SOC 文案「约 50%」。线路：Rs = 0.0282×4/2.5 = 0.04512，Rd = 2Rs = 0.09024 ⇒ 压降 = 25×0.09024 = 2.256 ⇒ 2.26 V；压降率 = 2.256/14×100 = 16.1138 ⇒ 16.1%；末端电压 = 14−2.256 = 11.744 ⇒ 11.74 V，>8% ⇒ 判定「过高（>8%）」。默认态 volt=12 / mat=0.0175 / len=5 / load=10 / rloop=0.08 / cutin=700 / rpm=2500 ⇒ 末端电压 11.30 V、压降 0.70 V（5.8%）、充电电流 25.0 A，三条锚全部失配。（「发电机输出电压 14.4 V」不可作锚 —— 默认态 ratio≥1 时 genV 同为 14.4。）"
},
{
  "slug": "automotive/wear-brake",
  "inputs": {
    "nw": "38",
    "cu": "23.5",
    "min": "22",
    "run": "0.03",
    "km": "6",
    "pad": "8"
  },
  "expect": [
    "14.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "automotive/wear-tire",
  "inputs": {
    "lf": "4.0",
    "rf": "3.9",
    "lr": "5.4",
    "rr": "5.2",
    "newD": "8",
    "km": "26000",
    "minD": "1.6",
    "interval": "10000",
    "drive": "awd",
    "single": "yes"
  },
  "expect": [
    "后→前磨损差异 1.35 mm",
    "四轮最大差异 1.5 mm",
    "右前（14585 km）"
  ],
  "ref": "去默认化：newD=8 ⇒ 四轮磨损 = [8−4.0, 8−3.9, 8−5.4, 8−5.2] = [4.0, 4.1, 2.6, 2.8]。前轴均 = (4.0+4.1)/2 = 4.05、后轴均 = (2.6+2.8)/2 = 2.7 ⇒ 后→前差 = 1.35 mm；四轮极差 = 4.1−2.6 = 1.5 mm；同轴左右差 前 0.10 / 后 0.20。轴差 1.35 < 1.5 但极差 1.5 ≥ 1.5 ⇒ 换位条件 needRot 为真。已行驶 26000 km ⇒ kmW = 2.6 万；各轮剩余里程 = (当前深度−1.6) ÷ (磨损量/2.6) × 10000 ⇒ 左前 15600、右前 14585.37、左后 38000、右后 33428.57 ⇒ 最小为右前 ⇒ 14585 km。默认态 lf=5.2 / rf=5.0 / lr=6.8 / rr=6.6 / km=20000 ⇒ 后→前差 1.60 mm、极差 1.80 mm、最先到限 22667 km，三条锚全部失配。（single=yes 使换位方案文案变为「单向花纹：…」；drive / single 均为 select，合法取值 awd|ff|fr 与 yes|no。）"
},
{
  "slug": "automotive/xuanguatanhuangzunitexing",
  "inputs": {
    "k": "42",
    "c": "2000",
    "m": "400",
    "mu": "45",
    "kt": "220",
    "load": "380",
    "stroke": "200"
  },
  "expect": [
    "1.631"
  ],
  "ref": "auto-restore"
},

  // ---- BATCH265：automotive 分类「油耗 / 油费 / 胎压psi / 轮胎磨损率 / 电池SOH」第二组参数族（5 例） ----
  {
    "slug": "automotive/fuel-economy",
    "inputs": { "fuelL": "45", "dist": "700", "price": "7.5", "tank": "55", "remain": "5", "monthKm": "2000" },
    "expect": [ "6.43 L/100km", "337.5 元" ],
    "ref": "第二组参数（第一组为 60L/560km/8元）。百公里油耗 = 45 L ÷ 700 km × 100 = **6.43**，本次油费 = 6.4286 × 700 × 7.5 ÷ 100 = **337.5 元** —— 两条同源不同式（一个是每百公里油耗、一个是整段油价总价），可独立复核。默认组（40 L / 560 km / 8 元）算得 7.14 L/100km 与 320 元，均不命中。",
  },
  {
    "slug": "automotive/fuel-cost-calculator",
    "inputs": { "km": "500", "fc": "8.5", "price": "7.8", "ppl": "5", "fc2": "10", "budget": "400" },
    "expect": [ "331.5 元", "人均 66.3 元" ],
    "ref": "第二组参数（第一组为 450km/7L/8元）。油费 = 500 ÷ 100 × 8.5 L × 7.8 元 = **331.5 元**；人均 = 331.5 ÷ 5 = **66.3 元**。默认组的 168 元与 42 元都不命中。刻意让 fc（本组油耗）与 ppl（乘车人数）取不同值，使人均值不与总油价同值。",
  },
  {
    "slug": "automotive/tire-pressure",
    "inputs": { "f0": "2.5", "r0": "2.2", "fc": "2.2", "rc": "2.0" },
    "expect": [ "折合 前 36.3", "后 31.9 psi" ],
    "ref": "第二组参数（第一组 f0=5.3）。bar → psi 换算系数 14.5038：前轮 2.5 × 14.5038 = **36.3** psi，后轮 2.2 × 14.5038 = **31.9** psi，同系数不同被换算量 ⇒ 互为交叉校验。默认组 2.3/2.1 bar ⇒ 33.4 / 30.5 psi，不命中。锚不碰「前 2.5 / 后 2.2 bar」（那是输入回显）。",
  },
  {
    "slug": "automotive/estimate-wear-tire",
    "inputs": { "nw": "9", "cw": "5", "km": "60000" },
    "expect": [ "0.067 mm/千km" ],
    "ref": "第二组参数（第一组 nw=12/cw=4/km=40000）。磨损率 = (新胎花纹 9 − 当前 5) ÷ 60 千km = **0.067 mm/千km**，一步除法可手算；默认组的 0.1 mm/千km 不命中。同页的「剩余可用深度 / 剩余里程」由 other 与 kmY 复合得出、来源无法独立复算 ⇒ 不锚。",
  },
  {
    "slug": "automotive/tester-11",
    "inputs": { "cca0": "650", "cca": "520", "res": "8.5", "temp": "20", "age": "48" },
    "expect": [ "SOH 80 %" ],
    "ref": "第二组参数（第一组 cca0=900/cca=510）。SOH = 实测 CCA 520 ÷ 新电池 CCA 650 = **80%**，一次除法即可复核。第一组用例锚的是差值行 +85.1，本条锚的是比值本身，两者互不削弱。",
  },

{
    "slug": "automotive/parking-fee-calculator",
    "inputs": {
      "firstMin": "15",
      "firstFee": "10",
      "unitMin": "15",
      "unitFee": "5",
      "parkMin": "120",
      "cap": "50",
      "freeMin": "0"
    },
    "expect": [
      "应付 45.00 元"
    ],
    "ref": "计费时长 120 − 免费 0 = 120 分钟；首段 15 分钟收 10 元，剩余 105 分钟 ÷ 15 = 7 单位 × 5 元 = 35 元；合计 45 元（未触封顶 50）。页面输出 '应付 45 元'。默认态参数组合不产生 45 元。"
  },
  {
    "slug": "automotive/fuel-cost-calculator",
    "inputs": {
      "km": "100",
      "fc": "8",
      "price": "7.5",
      "ppl": "0",
      "fc2": "0",
      "budget": "0"
    },
    "expect": [
      "60 单程油费 (元)"
    ],
    "ref": "油费 = 100 ÷ 100 × 8 × 7.5 = ¥60.00。页面输出 '60 单程油费 (元)'。默认态其他输入不产生 60。"
  },
  {
    "slug": "automotive/speed-tire",
    "inputs": { "w": "245", "ar": "45", "rim": "19", "vmax": "280" },
    "expect": ["轮胎直径 703.1 mm", "+5.21 %", "Y（300 km/h）"],
    "ref": "注入非默认（默认 225/55/17、vmax=230）：直径 = 轮辋×25.4 + 2×断面宽×扁平比÷100 = 19×25.4 + 2×245×0.45 = 482.6 + 220.5 = 703.1 mm；周长 = π×703.1 = 2208.9 mm；每公里转数 = 1e6÷2208.9 = 452.7；与原厂 215/55R17（668.3 mm）比 ⇒ 偏差 (703.1−668.3)÷668.3 = +5.21%，超 ±3% 容差 ⇒ 判「超限」，速度表 100 → 实际 105.2；vmax=280 ⇒ 推荐速度等级 Y（300 km/h）。默认态为 679.3 mm / +1.65% / V（240 km/h）/ 可接受，三串均不出现。"
  },
  {
    "slug": "automotive/auto-beauty-calc-1",
    "inputs": {
      "lastDate": "abc123测试",
      "months": "42",
      "project": "seal"
    },
    "expect": ["上次护理日期格式无效"],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"lastDate\":\"abc123测试\",\"months\":\"42\",\"project\":\"seal\"}，输出区含「abc123测试\n12\nseal\n⚠ 计算结果含无效值，请检查输入是否为有效正数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "automotive/driver-license-validator",
    inputs: { input: "DL123456789012" },
    expect: ["不匹配任何已知驾照格式"],
    ref: "喂入一个拼凑串 ⇒ 该页如实报「不匹配任何已知驾照格式（支持美国多州/加拿大/英国/德国/澳大利亚/中国）」。默认态为空输入 ⇒ 不命中。",
  },

  {
    "slug": "automotive/driver-license-validator",
    "inputs": {
      "input": "abc123测试"
    },
    "expect": [
      "abc123测试\n输入： ABC123测试 长度： 8 字符 ❌ 不匹配任何已知驾照格式 支持美国多州/加拿大/英国/德国/澳大利亚/中国"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"abc123测试\"}，输出区含「abc123测试\n输入： ABC123测试 长度： 8 字符 ❌ 不匹配任何已知…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },

  {
    slug: "automotive/fuel-converter",
    inputs: { inputVal: "8" },
    expect: ["mpg(美)： 29.401823"],
    ref: 'v=8 from=L100 → mpgUS=235.214583/8'
  },

  {
    slug: "automotive/fuel-converter",
    inputs: { inputVal: "8" },
    expect: ["mpg(英)： 35.310117"],
    ref: 'v=8 from=L100 → mpgUK=282.480936/8'
  },

  {
    slug: "automotive/fuel-converter",
    inputs: { inputVal: "8" },
    expect: ["km/L： 12.5"],
    ref: 'v=8 from=L100 → kmL=100/8'
  },

  {
    slug: "automotive/fuel-converter",
    inputs: { inputVal: "15" },
    expect: ["mpg(美)： 15.680972"],
    ref: 'v=15 from=L100 → mpgUS=235.214583/15'
  },

  {
    slug: "automotive/fuel-converter",
    inputs: { inputVal: "15" },
    expect: ["mpg(英)： 18.832062"],
    ref: 'v=15 from=L100 → mpgUK=282.480936/15'
  },

  {
    slug: "automotive/fuel-converter",
    inputs: { inputVal: "15" },
    expect: ["km/L： 6.6666667"],
    ref: 'v=15 from=L100 → kmL=100/15'
  },

  {
    "slug": "automotive/fuel-converter",
    "inputs": {
      "inputVal": "42",
      "fromUnit": "mpgUS"
    },
    "expect": [
      "42\nmpgUS\n基准： 42 mpg(美) = 5.6003472 L/100km L/100km： 5.6003472 mpg(英)： 50.439897 km/L： 17.856036"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"inputVal\":\"42\",\"fromUnit\":\"mpgUS\"}，输出区含「42\nmpgUS\n基准： 42 mpg(美) = 5.6003472 L/100…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    // 2026-11-05：addMonths 由裸 setMonth 改为「目标月首日 + 日夹取」，锚月末结果。
    "slug": "automotive/auto-beauty-calc-1",
    "inputs": { "lastDate": "2023-01-31", "months": "1" },
    "expect": ["2023-02-28"],
    "ref": "月末夹取：2026-01-31 +1 月，旧 setMonth 溢出到 2026-03-03；现夹到目标月末 = 2026-02-28。默认基准日不同 ⇒ 不命中。"
  },
  {
    "slug": "automotive/auto-beauty-calc-1",
    "inputs": { "lastDate": "2024-01-31", "months": "1" },
    "expect": ["2024-02-29"],
    "ref": "闰年月末夹取：2024-01-31 +1 月 → 2024-02-29（旧 setMonth 得 2024-03-02）；与平年用例互证按目标月天数夹取。"
  },
  {
    "slug": "automotive/auto-beauty-calc-1",
    "inputs": { "lastDate": "2023-11-30", "months": "3" },
    "expect": ["2024-02-29"],
    "ref": "跨年 + 月末：2026-11-30 +3 月 = 2027-02-28（旧 setMonth 得 2027-03-02）。"
  },

  // ---- 第1060批：公交到站「按到站时刻找班」+「跨零点归一」判别 ----
  {
    "slug": "automotive/bus-arrival-estimator",
    "inputs": { "interval": "10", "last": "09:00", "now": "09:05", "ride": "20", "err": "2", "iv2": "15", "last2": "09:00" },
    "expect": ["下一班到达 09:20"],
    "ref": "到站口径（ride>0）：上一班 09:00 离站、行驶 20 分钟 ⇒ 09:20 到站；当前 09:05，这班尚未到站，即为下一班到站。旧实现按发车时刻找班（last+iv=09:10 发车再 +ride ⇒ 09:30），得「下一班到达 09:30」⇒ 本锚不命中；修复后 nextArrival 从 last 起按到站时刻比较 ⇒ 09:20。锚串带「下一班到达」标签，仅结果区出现、不在输入回显或时刻表单元格中。"
  },
  {
    "slug": "automotive/bus-arrival-estimator",
    "inputs": { "interval": "15", "last": "23:50", "now": "00:10", "ride": "5", "err": "2", "iv2": "20", "last2": "23:45" },
    "expect": ["下一班到达 00:25", "已等待 20 分钟"],
    "ref": "跨零点归一：上一班 23:50(1430 分) 离站、当前 00:10(10 分) ⇒ normNow 把 now 归一到 1450 分（次日）；nextArrival 从 1430 起按到站时刻比较（1435/1450 均已过）⇒ 下一班 1465 分 = 00:25 到站，已等待 = 1450−1430 = 20 分钟。旧实现 now=10 分，wait=10−1430=−1420 ⇒ 「已等待 -1420 分钟」，且 arr=1445=00:10 ⇒ 两锚均不命中。「下一班到达 00:25」只在结果区（时刻表单元格仅显示 00:25 无该标签），两锚互不削弱、均依赖输入。"
  },
  {
    "slug": "automotive/time-maintenance",
    "inputs": { "km": "64500", "age": "4", "last": "12", "perY": "9000", "ahead": "800" },
    "clicks": ["var b=document.getElementById('bulkApply');if(b)b.checked=true;calc();var ad=document.getElementById('adviceBox');var s=ad?String(ad.innerHTML):'';document.getElementById('result').innerHTML='TIME_OVER '+(s.indexOf('已超期')>=0?'YES':'NO');"],
    "expect": ["TIME_OVER YES"],
    "ref": "第1060批 N245 整周期到期：上次保养距今 12 月、全合成机油周期 12 月（harness select 取首项矿物油 6 月，同样达到周期）⇒ 应判到期/已超期。旧实现 leftMon=(used===0&&last>0)?ivMon:(ivMon-used) 对 last=周期取余得 0 又回填 ivMon，判「未到期」，adviceBox 无「已超期」提示 ⇒ NO；新实现 leftMon=max(0,ivMon-last)=0 ⇒ over 非空、adviceBox 出现「⛔ 已超期」⇒ YES。哨兵依赖 last 输入，默认 last=11 时 oil 周期 6 取余为 5、leftMon=1 ⇒ 仍无超期 ⇒ NO，强判别零逃生。"
  },

  // ---- 第1061批：油耗页「满油续航」与「月度碳排放」兑现 ----
  {
    "slug": "automotive/fuel-economy",
    "inputs": { "fuelL": "50", "dist": "400", "price": "7", "tank": "60", "remain": "10", "monthKm": "1200" },
    "expect": ["480 满油续航 (km)", "346.5 月度碳排放 (kg CO₂)"],
    "ref": "第1061批 N236/N237：油箱容量与碳排放承诺兑现。L100=50÷400×100=12.5；满油续航=油箱 60÷12.5×100=480 km（旧实现 tank 死输入、distGrid 无此卡 ⇒ 锚不命中）；月度碳排放=月里程 1200÷100×12.5×2.31=346.5 kg（旧实现 CO2_PER_L 仅在公式文字、无数值卡 ⇒ 锚不命中）。两锚均为新增结果卡「值+标签」相邻串（blob 折叠空白后 480 与「满油续航」相邻），依赖 tank/monthKm 输入，默认组 40L/560km/tank50/month1500 不产生 480 与 346.5，强判别。"
  },

  // ---- 第1062批：24V 串联系统 SOC 按单块折算 ----
  {
    "slug": "automotive/voltage-2",
    "inputs": { "volt": "24", "vreg": "28.8", "cutin": "800", "rpm": "1800", "vbat": "24.2", "rloop": "0.12", "load": "30", "len": "8", "area": "4", "mat": "0.0175" },
    "expect": ["约 25%（按 2×12V 单块折算 12.1 V）"],
    "ref": "第1062批 N244：24V 卡车系统整组静态电压 24.2 V，按 2×12V 串联折算单块 12.1 V，落在 [12.06,12.24) ⇒ 约 25%，结果卡标注折算口径（fmtLocal 去尾零故为 12.1）。旧实现把整组 24.2 V 直接套 12V 阈值（≥12.66）判「100%（满电）」且无折算注 ⇒ 锚不命中；新实现 blocks=round(24/12)=2、vCell=24.2/2=12.1 ⇒ 命中。默认 12V 系统 blocks=1、不走折算，锚依赖 volt=24/vbat=24.2 输入，强判别。"
  }
,
{
  "slug": "automotive/speed-tire",
  "inputs": {
    "vmax": ""
  },
  "expect": [
    "—（未填写最高车速）"
  ],
  "ref": "vmax 缺失时不得落到 stClass(NaN) 的最高档 Y(超) 300 km/h（SPEEDVMAX），应显示未填写"
},
{
  "slug": "automotive/calc-1",
  "inputs": {
    "m": "",
    "P": ""
  },
  "expect": [
    "请填写大于 0 的整备质量"
  ],
  "ref": "核心参数缺失时不得给「0 m/s² / 判定 估算完成」（ACC1CLR）"
},
{ slug:"automotive/catalyst", inputs:{hc1:"",hc2:"",co1:"",co2:"",nx1:"",nx2:""}, expect:["请填写进/出口 HC、CO、NOx 浓度"], ref:"进出口浓度全空时不得给「效率 0% · 疑似失效」（CATCLR）" },
{ slug:"automotive/countdown-engine-oil", inputs:{last:"",cur:"",kmY:"12000",oil:"10000|12|全合成机油",habit:"1",turbo:"1"}, expect:["请填写有效的上次换油里程"], ref:"里程缺失时不得给「剩余 0 km · 状态正常」（ENGOILCLR）" },
{ slug:"automotive/estimate-wear-tire", inputs:{nw:"8",cw:"",km:"",lim:"1.6",warn:"3",kmY:"15000",other:"0",cnt:"4"}, expect:["请修正：当前花纹深度（≥0）","数据矛盾或阈值缺失时不输出预测"], ref:"花深/里程缺失时不得判「状态良好」（TIRECLR）" },
{ slug:"automotive/analysis-strength", inputs:{b:"",h:"",L:"",F:"",mat:"235|2.06e5|8e4",sf:"1.5",T:"20",beam:"simple"}, expect:["请填写截面宽、高、跨度与载荷"], ref:"几何/载荷缺失时不得给「安全系数 ∞ / 屈服风险」（STRCLR）" },
{ slug:"automotive/lux-1", inputs:{lm:"",pw:"",d:"",ang:"",eff:"30",lm2:"",type:"50|近光",dist:"1"}, expect:["请填写光通量、功率、照射距离与光束角"], ref:"光通量/光束角缺失时不得判「明显不足」（LUXCLR）" },
{ slug:"automotive/recommender-6", inputs:{veh:"2.3|2.3",load:"0|0",season:"0",amb:"",p1:"",p2:"",ref:"25",alm:"0"}, expect:["请填写环境温度与前后轮实测胎压"], ref:"实测胎压缺失时不得给「推荐 2.3 bar」结论（REC6CLR）" },
{ slug:"automotive/cycle-belt", inputs:{modelSel:"vw_ea888",curKm:"",lastKm:"",yearKm:"15000"}, expect:["请填写当前里程与上次更换里程"], ref:"里程缺失时不得输出建议间隔结论（BELTCLR）" },
{ slug:"automotive/cycle-belt", inputs:{modelSel:"vw_ea211",curKm:"85000",lastKm:"0",yearKm:"15000",lastDate:"2024-01-01",yearLimit:"1.5"}, expect:["2025-07-01","年限已到期"], ref:"1.5 年按 18 个月加算，到期日应为 2025-07-01，不能截断为 2025-01-01。" },
{ slug:"automotive/cycle-belt", inputs:{modelSel:"vw_ea211",curKm:"85000",lastKm:"0",yearKm:"15000",lastDate:"2030-01-01",yearLimit:"6"}, expect:["上次更换日期不能晚于今天"], ref:"未来更换日期属记录错误，须拒绝并提示核对。" },
{ slug:"automotive/parking-fee-calculator", inputs:{firstMin:"60",firstFee:"10",unitMin:"30",unitFee:"5",parkMin:"100",cap:"0",freeMin:"30",freeMode:"deduct"}, expect:["应付 15.00 元"], ref:"第1063批 N239：免费 30 分钟按抵扣口径，计费 70 分钟 → 10 + ⌈10/30⌉×5 = 15；默认 freeMin=0/parkMin=180 为 30 元，锚不命中。" },
{ slug:"automotive/parking-fee-calculator", inputs:{firstMin:"60",firstFee:"10",unitMin:"30",unitFee:"5",parkMin:"100",cap:"0",freeMin:"30",freeMode:"full"}, expect:["应付 20.00 元"], ref:"第1063批 N239：超时全额口径下 100 分钟从入场起算 → 10 + ⌈40/30⌉×5 = 20；抵扣口径为 15，默认态为 30，锚唯一。" },
{ slug:"automotive/parking-fee-calculator", inputs:{firstMin:"60",firstFee:"10",unitMin:"30",unitFee:"5",parkMin:"4320",cap:"0",freeMin:"0",freeMode:"deduct"}, expect:["应付 720.00 元"], ref:"第1063批 N238：连续停 4320 分钟（3×24h）按 3 段各 240 元累加 = 720；旧实现若把单日费再乘以天数或按 0 天截断会偏离，默认 180 分钟为 30 元，锚不命中。" },
{ slug:"automotive/voltage-2", inputs:{volt:"12",vreg:"15.5",cutin:"700",rpm:"2500",vbat:"12.4",rloop:"0.08",load:"10",len:"5",area:"2.5",mat:"0.0175"}, expect:["末端电压 14.8 V"], ref:"第1063批 N243：供电端取 max(发电 15.5, 电池 12.4)=15.5，压降 0.70 ⇒ 末端 14.8；若仍用标称 12 V 会得 11.3，默认 vreg=14.4 得 13.7，锚唯一。" },
{
  slug: "automotive/tire-wear",
  inputs: { newDepth: "8", mileage: "42000", tier: "0.15", alignment: "1", road: "1", driving: "1" },
  expect: ["7.4", "384,667"],
  ref: "恢复第356–358批旧页（非默认输入）：8 mm 新胎、4.2 万 km、经济型胎 ⇒ 磨损 0.15 mm/万 km，当前 7.4 mm，剩余可行驶 384,667 km；estimate-wear-tire 需当前花纹深度，无此估算模型。"
},
{
  slug: "automotive/oil-change-countdown",
  inputs: { ldate: "2026-01-15", last: "80000", cur: "87000", today: "2026-11-24", iv: "10000", ivm: "12", k: "1.0", warn: "500" },
  expect: ["3000 km", "52 天"],
  ref: "恢复第356–358批旧页自定义周期：上次 80000 km、当前 87000、周期 10000 ⇒ 剩 3000 km；2026-01-15 起 12 个月到期 2027-01-15，距 2026-11-24 共 52 天。countdown-engine-oil 由机油类型推断，无这些自定义字段。"
},
{
  slug: "automotive/maintenance-schedule",
  inputs: { km: "45000", kmM: "1200", sdate: "2026-01-01", mon: "8", veh: "1.0", cond: "1.0", oil: "10000|12", ahead: "1000" },
  expect: ["火花塞", "4 项"],
  ref: "恢复第356–358批旧页燃油分支：4.5 万 km、月均 1200 km、8 个月 ⇒ 最近到期火花塞，待办 4 项；纯电开关未勾选。"
},
{
  slug: "automotive/maintenance-schedule",
  checkIds: ["evMode"],
  inputs: { km: "45000", kmM: "1200", sdate: "2026-01-01", mon: "8", veh: "0.9", evMode: "1", cond: "1.0", oil: "10000|12", ahead: "1000" },
  expect: ["空气滤芯", "2 项"],
  ref: "纯电分支：evMode 勾选后跳过发动机项目，待办降至 2 项且最近到期为空气滤芯；scheduler-cycle-maintenance 缺该分支。checkIds 还原真机勾选态。"
},

  // 第883批
  {
  slug: "automotive/cheshenkongqizulixishu",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/automotive/cheshenkongqizulixishu.html','utf8');var m=src.match(/meta name=\"description\" content=\"([^\"]*)\"/);document.getElementById('__tbProbe').textContent='AEROMETA '+((m&&m[1].split('输入').length-1===1&&m[1].indexOf('高速续航与极速评估时')<0)?'OK':'BAD');"],
  expect: ["AEROMETA OK"],
  ref: "第883批：meta 简介把「输入迎风面积/Cd/车速」写了两遍；现只保留一次输入输出描述，深挖首场景改为造型/改装对比，避免摘要重复。"
},
  {
  slug: "automotive/drive",
  clicks: ["var src=__tbFs.readFileSync(process.cwd()+'/tools/automotive/drive.html','utf8');var m=src.match(/meta name=\"description\" content=\"([^\"]*)\"/);document.getElementById('result').innerHTML='DRIVEMETA '+((m&&m[1].split('输入单档').length-1===1&&m[1].indexOf('输入各档')<0)?'OK':'BAD');"],
  expect: ["DRIVEMETA OK"],
  ref: "第883批：变速器齿比 meta 先写输入输出，又追加一遍「输入各档…算各档车速」；现深挖首场景改为选型对比，摘要只保留一次输入描述。"
},
{ slug:"automotive/maintenance-schedule", inputs:{km:"45000",kmM:"1200",sdate:"2026-01-01",mon:"8",veh:"1.0",cond:"1.0",oil:"10000|12",ahead:"1000",lastSvc:"30000"}, expect:["已超 5,000 km","已逾期"], ref:"有记录口径下上次 30000、周期 10000，跨过 40000 后保留最早未完成点，不得滚到 50000；当前 45000 应显示已超 5000 km。" },
{ slug:"automotive/maintenance-schedule", inputs:{km:"45000",kmM:"1200",sdate:"2026-01-01",mon:"8",veh:"1.0",cond:"1.0",oil:"10000|12",ahead:"1000",lastSvc:""}, expect:["里程最近项目（推算）","推算到期（无记录）"], ref:"无上次保养记录时必须标注推算，不能把当前里程向上取整后的到期直接称正常。" },
{ slug:"automotive/maintenance-schedule", inputs:{km:"45000",kmM:"1200",sdate:"2027-01-01",mon:"8",veh:"1.0",cond:"1.0",oil:"10000|12",ahead:"1000",lastSvc:""}, expect:["时间维度已暂停","日期无效"], ref:"上次保养日期晚于今天时时间维度暂停并提示，不得截断为 0 月后照常判到期。" },
{ slug:"automotive/maintenance-schedule", checkIds:["evMode"], inputs:{km:"45000",kmM:"1200",sdate:"2026-01-01",mon:"8",veh:"0.9",cond:"1.0",oil:"10000|12",ahead:"1000",lastSvc:"",evMode:"1"}, expect:["不适用机油与汽油滤芯","空气滤芯"], ref:"纯电模式必须同时排除机油与汽油滤芯，机油卡改为纯电不适用说明。" },
{ slug:"automotive/parking-fee-calculator", inputs:{firstMin:"60",firstFee:"10",unitMin:"30",unitFee:"5",parkMin:"4320",cap:"0",freeMin:"0",freeMode:"deduct"}, expect:["应付 720.00 元","不封顶，分段费用直接累加"], ref:"不封顶（cap=0）时公式不得写 min(费用, 0)，三段各 240 元累加 720；多段明细与总额一致。" },
{ slug:"automotive/parking-fee-calculator", inputs:{firstMin:"60",firstFee:"10",unitMin:"30",unitFee:"5",parkMin:"1500",cap:"50",freeMin:"1500",freeMode:"full"}, expect:["整次停放仍在免费期内","未超出免费时长"], ref:"超时全额口径下 1500 分钟整次仍在 1500 分钟免费期内，第二段也不得收费。" },
{ slug:"automotive/parking-fee-calculator", inputs:{firstMin:"60",firstFee:"10",unitMin:"30",unitFee:"0.15",parkMin:"61",cap:"0",freeMin:"0",freeMode:"deduct"}, expect:["应付 10.15 元"], ref:"金额按分保留两位小数，10 + 1×0.15 = 10.15，不得显示 10.2 或 10。" },
{ slug:"automotive/oil-change", inputs:{yearKm:"15000",curKm:"30000",doneKm:"0",oType:"semi",cond:"city",turbo:"no"}, expect:["37500 下次换油里程 (km)","剩余 7500 km"], ref:"刚换油时已行驶为 0，下次表显 = 当前 + 建议周期 7500 = 37500；不得把 0 当上次累计里程。" },
{ slug:"automotive/wear-tire", inputs:{lf:"1.6",rf:"6",lr:"6",rr:"6",newD:"8",km:"0",minD:"1.6",interval:"10000",drive:"ff",single:"no"}, expect:["先更换到限轮胎","左前（已达极限）","无法计算可靠的剩余里程"], ref:"零里程且左前已达极限：到限警告独立于磨损率预测，必须点名左前并优先更换，不能因剩余里程 Infinity 而选第一个轮胎。" },
{ slug:"automotive/wear-tire", inputs:{lf:"8",rf:"8",lr:"8",rr:"8",newD:"8",km:"0",minD:"1.6",interval:"10000",drive:"ff",single:"no"}, expect:["无法预测","数据不足，暂不给出换位方案"], ref:"零里程、零磨损时无法预测最先到限轮胎，也不得给出暂不需要换位或良好状态结论。" },
{ slug:"automotive/tester-10", inputs:{cylCount:"4",c1:"100",c2:"100",c3:"100",c4:"100",std:"100",tol:"5",rep:"3",dur:"60"}, expect:["计划按 3 次重复测试","未计算重复均值","当前为单次读数"], ref:"页面只录入单次读数时，次数仅为计划口径，不得声称已按 3 次重复测试并取均值。" },
{ slug:"automotive/estimate-distance-1", inputs:{v:"-10",rt:"1",mu:"1.0",grade:"0",mu2:"0.6",gap:"2",bt:"0"}, expect:["请填写有效参数：车速（≥0）"], ref:"负车速必须阻断并清除跟车结论；HTML min 不阻止直接调用 calc。" },
{ slug:"automotive/estimate-distance-1", inputs:{v:"0",rt:"1",mu:"1.0",grade:"0",mu2:"0.6",gap:"2",bt:"0"}, expect:["总停车距离 0 m"], ref:"零车速是合法输入，应正常输出 0 距离而不是报错。" },
{ slug:"automotive/cheshenkongqizulixishu", inputs:{area:"2.2",cd:"0.30",v:"100",rho:"1.225",cd2:"0.38",eff:"0",body:"sedan",unit:"kmh"}, expect:["已隐藏所需输出功率","传动效率须在 0–100%"], ref:"效率为 0 时不得把风阻功率当输出功率；依赖效率的结果隐藏并提示。" },
{ slug:"automotive/lifespan-brake", inputs:{newT:"12",curT:"6",rateM:"0.5",minT:"2",cond:"1.3",kmM:"1200"}, expect:["仅记录，未参与计算","未额外乘工况系数"], ref:"实测月均磨损已反映工况，切换严苛工况只记录系数，不得声称已修正或重复乘系数。" },
{ slug:"automotive/fuel-economy", inputs:{fuelL:"40",dist:"560",price:"8",tank:"50",remain:"10",monthKm:"1500",fuelType:"2.68",co2Factor:"2.31"}, expect:["287.1","月度燃烧碳排放"], ref:"柴油系数 2.68：1500/100×7.142857×2.68=287.1；切换燃料只改变碳排放。" },
{ slug:"automotive/fuel-economy", inputs:{fuelL:"40",dist:"560",price:"8",tank:"50",remain:"10",monthKm:"1500",fuelType:"custom",co2Factor:"0"}, expect:["自定义燃烧排放系数无效","已隐藏月度碳排放"], ref:"自定义系数为 0 时不得套默认 2.31 继续给碳排放，结果标—并提示来源。" },
{ slug:"automotive/time-maintenance", inputs:{km:"43000",age:"4",last:"11",perY:"9000",pow:"bev",park:"1.0",oil:"10000|12",ahead:"800"}, clicks:["var t=document.getElementById('formulaBox').textContent+document.getElementById('result').textContent+document.getElementById('distGrid').textContent;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BEV '+((t.indexOf('机油 + 机滤')<0&&t.indexOf('汽油滤清器')<0&&t.indexOf('火花塞')<0)?'OK':'BAD');"], expect:["BEV OK","纯电保养重点"], ref:"纯电动力类型必须移除机油机滤、汽油滤清器与火花塞等项目，并把机油卡换成纯电保养重点。" },
{ slug:"automotive/speed-tire", inputs:{w:"225",ar:"55",rim:"17",vmax:"230",w0:"0",ar0:"55",rim0:"17",tol:"3"}, expect:["原厂尺寸无效","已隐藏直径偏差与速度表偏差结论"], ref:"原厂外径为 0 时不得把偏差设为 0 并判可接受，必须提示并隐藏依赖原厂外径的结论。" },
{ slug:"automotive/analysis-diagnosis", inputs:{code1:"C1234",code2:"",code3:"",code4:"",coolant:"92",stft:"5",rpm:"750",tps:"12"}, expect:["未收录的底盘码","不以系统前缀推断轮速传感器"], ref:"未收录底盘码不得统一建议检查轮速传感器，应提示查阅车型维修资料。" },
{ slug:"automotive/analysis-diagnosis", inputs:{code1:"C0035",code2:"",code3:"",code4:"",coolant:"92",stft:"5",rpm:"750",tps:"12"}, expect:["已收录轮速码（C0035/C0040）"], ref:"已收录的轮速码才可给轮速传感器线束与齿圈的针对性建议。" },
{ slug:"automotive/fuel-anomaly", inputs:{}, clicks:["var p=document.getElementById('faExportBtn');var before=document.getElementById('result').innerHTML;updateRec(1,'mileage','41000');var recalced=document.getElementById('result').innerHTML;updateRec(1,'liters','');var stale=document.getElementById('result').innerHTML;var disabled=document.getElementById('faExportBtn').disabled;updateRec(1,'liters','38');var restored=document.getElementById('result').innerHTML;var ok=recalced!==before&&!__faStale&&stale.indexOf('分析结果已过期')>=0&&disabled===true&&restored.indexOf('分析结果已过期')<0&&document.getElementById('faExportBtn').disabled===false;p.textContent='FA '+(ok?'OK':'BAD rc='+(recalced!==before)+' stale='+(stale.indexOf('分析结果已过期')>=0)+' dis='+disabled+' rest='+(restored.indexOf('分析结果已过期')<0));"], expect:["FA OK"], ref:"编辑有效记录后必须自动重算；清空加油量后标分析过期并禁用导出；补齐后恢复重算与导出。" },
{ slug:"automotive/ev-charging-cost", inputs:{battery:"60",socStart:"20",socEnd:"80",eff:"90",rate:"0.6",charger:"7",powerSide:"battery",consumption:"15",fuelPrice:"8",fuelUse:"8",annualKm:"20000"}, expect:["5.14 h","电池侧功率"], ref:"选择电池侧平均功率时，充电时间须用进入电池的 36 kWh ÷ 7 kW=5.14 h，不得用已除效率的电网电量重复计损。" },
{ slug:"automotive/bus-arrival-estimator", inputs:{interval:"10",last:"09:05",now:"09:12",ride:"0",err:"2",iv2:"15",last2:"09:00"}, clicks:["document.getElementById('iv2').value='0';calc();"], expect:["对比线路发车间隔"], ref:"对比线路发车间隔为 0 时无法形成发车周期，必须提示该项是分母不能为 0，并清空对比到达与建议。" },
{ slug:"automotive/tire-pressure", inputs:{f0:"2.3",r0:"2.1",load:"none",season:"normal",fc:"2.3",rc:"2.1"}, expect:["按标贴冷态值，未叠加经验修正","这不代表未输入的其他车轮正常"], ref:"经验修正默认关闭，未勾选时目标直接采用标贴值；仅两轮接近目标不得推断其他车轮正常。" },
{ slug:"automotive/calc-3", inputs:{pv:"0",unit:"bar",target:"all",temp:"cold"}, expect:["0.00 bar","严重失压"], ref:"0 bar 是合法换算输入，应正常显示 0.00 bar 并追加严重失压警告，不能当空值拒绝。" },
{ slug:"automotive/time-maintenance", inputs:{km:"43000",age:"5",last:"11",perY:"9000",ahead:"800"}, expect:["时间记录待确认 10 项"], ref:"未勾选批量应用且逐项上次月数全空时，10 个时间相关项目必须标待确认，不得用最近一次常规保养代替。" },
{ slug:"automotive/time-maintenance", inputs:{km:"43000",age:"5",last:"11",perY:"9000",ahead:"800"}, clicks:["var e=document.getElementById('itemLast5');if(e){e.value='30';e.dispatchEvent(new Event('input',{bubbles:true}));}calc();"], expect:["已超期（时间）","刹车油"], ref:"逐项目上次更换月数应独立生效：刹车油填 30 个月、周期 24 个月，必须判已超期（时间）。" },
{ slug:"automotive/qichekongtiaoxuanxing", inputs:{vol:"",ppl:"2",amb:"35",dt:"15",cop:"2.6",sun:"0.5",ins:"1.0",ref:"120"}, expect:["请填写有效参数：车室容积（≥0）","不给冷负荷与选型建议"], ref:"车室容积缺失时不得按 0 继续算出偏小的冷负荷与压缩机选型，必须列出缺失项并清空结论。" },
{ slug:"automotive/depreciation", inputs:{}, clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/automotive/depreciation.html','utf8');var m=src.match(/meta name=\"description\" content=\"([^\"]*)\"/);document.getElementById('result').innerHTML='DEP '+((m&&m[1].indexOf('四种')<0&&m[1].indexOf('分段等方法')<0&&m[1].indexOf('三种方法')>=0&&src.indexOf('三种折旧方法对比')>=0&&src.indexOf('无“分段折旧”功能')>=0)?'OK':'BAD');"], expect:["DEP OK"], ref:"页面只实现直线、双倍余额递减、年数总和三种方法，描述与标题不得暗示存在分段折旧功能。" },
{ slug:"automotive/cheshenkongqizulixishu", inputs:{cd:"0.30",area:"2.2",v:"100",rho:"1.225",cd2:"0.30",area2:"3.0",eff:"90",unit:"kmh",body:"sedan"}, expect:["对比 Cd=0.3 / A=3 m²","独立迎风面积 3"], ref:"对比车型可填独立迎风面积，同 Cd 但面积 3.0 m² 时必须按 CdA 算出更高风阻功率，不能默认两车面积相同。" },
{ slug:"automotive/tester-10", inputs:{cylCount:"4",c1:"50",c2:"50",c3:"",c4:"50",std:"50",tol:"5",rep:"1",dur:"60"}, expect:["3 缸喷油量未填"], ref:"单缸喷油量缺失时必须指出具体缸号并停止均衡判定，不能因 NaN 继续给出均衡良好。" },
{ slug:"automotive/tester-10", inputs:{cylCount:"4",c1:"0",c2:"0",c3:"0",c4:"0",std:"50",tol:"5",rep:"1",dur:"60"}, expect:["四缸读数均为 0","无法判断均衡","不能据此判断均衡","无读数"], ref:"四缸全为 0 属无效读数，不得按偏差 0 判均衡良好。" },
{ slug:"automotive/calc-4", inputs:{gw:"1500",cap:"200",real:"210",lo:"10",hi:"15",pos:"center"}, expect:["球头载荷需降低","10 kg","超出有效上限 200 kg"], ref:"推荐上限 225 kg 但牵引车额定 200 kg 时，有效上限须取 200 kg，实测 210 kg 应判超限并至少降低 15 kg，不得因未超推荐上限说无需调整。" },
{ slug:"automotive/resistance-1", inputs:{rp:"0.8",rs:"8",t:"20"}, expect:["数据不足","不能由电阻推算"], ref:"静态电阻受导线长度与材料影响，不能唯一推算匝数比或次级电压，页面不得再给出 100:1、35 kV 之类确定性结论。" },

{ slug:"automotive/time-maintenance", inputs:{km:"43000",age:"5",last:"11",perY:"9000",ahead:"800"}, expect:["里程按周期推算 10 项","里程按周期推算","≈50000"], ref:"未填逐项上次里程时，下次里程只能按周期整倍数推算，表格用 ≈ 标出，不得把推算值当作实际逾期。" },
{ slug:"automotive/time-maintenance", inputs:{km:"43000",age:"5",last:"11",perY:"9000",ahead:"800"}, clicks:["var e=document.getElementById('itemLastKm0');if(e){e.value='33000';}var t=document.getElementById('itemLast0');if(t){t.value='2';}calc();"], expect:["已超期（里程）","机油 + 机滤"], ref:"机油上次 33000 km、周期 10000 km，当前 43000 km 时下次正好 43000 km，应判已超期（里程），不得跳过一个周期到 53000。" },
{ slug:"automotive/bus-arrival-estimator", inputs:{interval:"10",last:"00:30",now:"00:39",ride:"0",err:"2",iv2:"15",last2:"09:00"}, expect:["00:40"], ref:"00:xx 是合法时刻，不应被当成 0 分母或空值；00:39 的下一班应为 00:40。" },
{ slug:"automotive/bus-arrival-estimator", inputs:{interval:"10",last:"25:00",now:"09:12",ride:"0",err:"2",iv2:"15",last2:"09:00"}, expect:["HH:MM"], ref:"25:00 不是合法时刻，应按 HH:MM 提示并清空结果。" },
{ slug:"automotive/calc-72", inputs:{bore:"86",stroke:"86",cyl:"4.5",vc:"56"}, expect:["正整数缸数"], ref:"4.5 缸属于非法输入，必须拒绝并提示正整数缸数，不能静默四舍五入为 5 缸。" },
{ slug:"automotive/calc-72", inputs:{bore:"86",stroke:"86",cyl:"4",vc:""}, expect:["只算排量","未填每缸上止点总余隙容积"], ref:"燃烧室容积为选填；留空时只算排量，不输出压缩比结论。" },
{ slug:"automotive/depreciation", inputs:{price:"20",res:"120",years:"5",used:"3",method:"straight",kmY:"1.5"}, expect:["残值率须在 0–100%"], ref:"残值率 120% 会算出负折旧，必须拒绝并提示 0–100% 区间。" },
{ slug:"automotive/depreciation", inputs:{price:"20",res:"5",years:"5",used:"",method:"straight",kmY:"1.5"}, expect:["已使用年限须为 ≥0 的整数年"], ref:"已使用年限空值不得按 0 静默计算，应提示并清空结果。" },
{ slug:"automotive/resistance-1", inputs:{rp:"0.8",rs:"",t:"25",type:"coil",open:"yes",sh:"no"}, expect:["开路（∞）","已选择次级开路"], ref:"选择次级开路后无需次级阻值，应直接显示开路并跳过有限电阻折算。" },
{ slug:"automotive/temp-pressure-1", inputs:{lp:" ",hp:"1.35",amb:"30",vent:"8",comp:"on",ref:"r134a",cond:"normal",stat:"0"}, expect:["未测量：低压侧压力","不计算压力比"], ref:"低压侧缺失时必须显示未测量并停止压力比与故障结论，不能按 0 继续判偏高。" },
{ slug:"automotive/temp-pressure-1", inputs:{lp:"0.18",hp:"1.35",amb:"30",vent:"8",comp:"off",ref:"r134a",cond:"normal",stat:"0.45"}, expect:["只显示停机静态压力","运行压力不适用"], ref:"压缩机未吸合时只展示停机静态压力，不用运行压力区间判定故障。" },
{ slug:"automotive/estimate-wear-tire", inputs:{nw:"4",cw:"4",km:"30000",lim:"1.6",warn:"3",kmY:"15000",other:"4.6",cnt:"2"}, expect:["新胎与当前花深差值为 0","未来里程预测已隐藏"], ref:"新胎与当前花深相同、磨损率为 0 时不得生成未来正常预测，应说明无法估算并隐藏预测表。" },
{ slug:"automotive/analysis-diagnosis", inputs:{code1:"P0335",code2:"",code3:"",code4:"",coolant:"92",stft:"5",rpm:"750",tps:"12"}, expect:["曲轴/凸轮轴位置传感器码"], ref:"P0335 是曲轴位置传感器码，不属于失火码；应给出同步信号检查方向。" },
{ slug:"automotive/analysis-diagnosis", inputs:{code1:"P030Z",code2:"",code3:"",code4:"",coolant:"92",stft:"5",rpm:"750",tps:"12"}, expect:["无效故障码","仅接受 5 位标准 OBD-II 格式"], ref:"P030Z 不符合 5 位十六进制格式，必须提示无效输入，不能静默忽略。" },
{ slug:"automotive/tester-10", inputs:{cylCount:"6",c1:"50",c2:"50.1",c3:"49.9",c4:"50",c5:"50",c6:"49.9",std:"50",tol:"5",rep:"1",dur:"60"}, expect:["6 缸喷油量均衡"], ref:"选择 6 缸后应纳入 6 个样本并输出 6 缸结论，不得固定按 4 缸计算。" },
{ slug:"automotive/tester-10", inputs:{cylCount:"3",c1:"50",c2:"50.1",c3:"49.9",c4:"",std:"50",tol:"5",rep:"1",dur:"60"}, expect:["3 缸喷油量均衡"], ref:"选择 3 缸后应忽略第 4 缸空值并只按 3 缸计算。" },
{ slug:"automotive/fuel-anomaly", inputs:{}, clicks:["records=records.slice(0,2);renderRecords();calc();"], expect:["仅 1 期有效油耗区间","无法可靠判断油耗稳定性","样本不足，暂不评价"], ref:"仅有 2 期有效样本时必须提示样本不足，只展示计算值，不启用异常检测或断言稳定。" },
{ slug:"automotive/detector-recorder-fuel", inputs:{data:"10\n9\n8",win:"4",k:"2",car:"测试",sd:"sample"}, expect:["趋势无法判断","近 3 条"], ref:"趋势窗口要求 4 条但只有 3 条时，必须说明窗口不足并用实际 3 条，不得声称按 4 条比较。" },
{ slug:"automotive/loan-calculator", inputs:{price:"15",tax:"8.85",extra:"0.8",dp:"120",years:"3",rate:"4.8",fee:"0",mode:"equal"}, expect:["首付比例须在 0–100%"], ref:"首付 120% 会生成负贷款，必须拒绝并提示 0–100%。" },


// 第八批：轮胎磨损极限、换位规格/上次里程、制动有效减速度与碰撞末速
{ slug:"automotive/tire-wear", inputs:{newDepth:"8",mileage:"600000",tier:"0.15",alignment:"1",road:"1",driving:"1"}, expect:["理论累计磨损","113%","可用剩余里程按 0 计"], ref:"600000km、0.15mm/万km 累计磨损 9mm 已超过新胎 8mm：展示比例封顶 100%，理论累计磨损 113%，剩余厚度与剩余里程按 0 计，不得出现负剩余里程。" },
{ slug:"automotive/wear-tire", inputs:{lf:"5.2",rf:"5.0",lr:"6.8",rr:"6.6",newD:"8",km:"20000",minD:"1.6",interval:"10000",drive:"ff",single:"no"}, expect:["规格未核对","暂不给出跨轴换位方案"], ref:"前后轮胎/轮毂规格默认未核对时，不得直接套用跨轴换位方案或断言暂不需要换位。" },
{ slug:"automotive/wear-tire", inputs:{lf:"5.2",rf:"5.2",lr:"5.2",rr:"5.2",newD:"8",km:"20000",minD:"1.6",interval:"10000",drive:"ff",single:"no",spec:"same"}, expect:["上次换位未知","上次换位里程未记录"], ref:"四轮磨损均匀、规格相同但上次换位里程留空时，只能判断磨损差异，不得给出“暂不需要换位”的结论。" },
{ slug:"automotive/estimate-distance-1", inputs:{v:"50",rt:"1",mu:"0",grade:"-5",mu2:"0.6",gap:"2",bt:"0"}, expect:["有效减速度非正","模型不适用"], ref:"μ=0、-5% 坡度使有效减速度为负，必须阻断并说明模型不适用，不得输出有限制动距离。" },
{ slug:"automotive/calc-5", inputs:{v:"100",v2:"50",s:"40",g:"9.81",road:"0.6"}, expect:["V1 100 → V2 50","7.23"], ref:"碰撞末速 50km/h 时减速度按 (V1²−V2²)/(2s) 计算，结果约 7.23m/s²，不得把碰撞车速当作制动初速。" },
{ slug:"automotive/calc-5", inputs:{v:"100",v2:"100",s:"40",g:"9.81",road:"0.6"}, expect:["0≤V2<V1"], ref:"末速须小于初速；V2=V1 表示没有速度差，不能计算制动减速度。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"12",chargeCurrent:"10",newLoadCurrent:"0"}, expect:["0.34","用电功率 (kW)"], ref:"电压改为 12V 后总用电功率应刷新为 28A×12=336W=0.34kW；若沿用 14.4V 会显示 0.40kW。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"",chargeCurrent:"10",newLoadCurrent:"0"}, expect:["暂不显示瓦数"], ref:"电压留空时不得回退 14.4V 继续显示旧功率，应停止总功率与负载结论。" },
{ slug:"automotive/calc-4", inputs:{gw:"1500",cap:"250",real:"",lo:"10",hi:"15",pos:"center"}, expect:["实测球头载荷（≥0）","缺少实测载荷时不能证明配载安全"], ref:"缺少实测球头载荷时必须阻断并说明不能证明配载安全，不能按 0 判偏低。" },
{ slug:"automotive/calc-4", inputs:{gw:"1500",cap:"",real:"200",lo:"10",hi:"15",pos:"center"}, expect:["承载能力未核对","无法核对承载能力"], ref:"牵引车额定上限留空时仍可给比例区间，但必须明确无法核对承载能力，不能判正常。" },
{ slug:"automotive/current-3", inputs:{volt:"11.5",cur:"181",pout:"1500",rpm:"200",tq:"",ref:"50"}, expect:["71.63","Pout 单位 W、n 单位 rpm"], ref:"Pout=1500W、n=200rpm 时扭矩 T=9.55×1500÷200=71.63N·m；原式 9550×Pout 未除以 1000 会放大千倍。" },
{ slug:"automotive/current-3", inputs:{volt:"11.5",cur:"180",pout:"1500",rpm:"0",tq:"",ref:"50"}, expect:["曲轴转速为 0 时输出机械功率应为 0"], ref:"稳态零转速下输出功率不能为正，须拒绝而非按正功率算出效率。" },
{ slug:"automotive/current-3", inputs:{volt:"11.5",cur:"180",pout:"0",rpm:"0",tq:"80",ref:"50"}, expect:["实测堵转扭矩存在，但输出机械功率为 0","0.0%"], ref:"零转速零输出但实测堵转扭矩时，效率为 0 且不得声称扭矩不存在。" },
{ slug:"automotive/current-3", inputs:{volt:"11.5",cur:"180",pout:"1500",rpm:"200",tq:"0",ref:"50"}, expect:["不是同一工况或存在测量误差","反推值 71.63 N·m"], ref:"显式填写 0 扭矩不能被当作未填，须与功率/转速反推值比对。" },
{ slug:"automotive/cheshenkongqizulixishu", inputs:{area:"2.2",cd:"0.30",v:"100",rho:"1.225",cd2:"0.38",eff:"90",body:"sedan",unit:"kmh"}, clicks:["var u=document.getElementById('unit');u.value='mph';onUnitChange();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='UNIT '+document.getElementById('v').value+'|'+document.getElementById('vLabel').textContent+'|'+document.getElementById('result').textContent;"], expect:["UNIT 62.14|车速 (mph)","27.78"], ref:"100km/h 切到 mph 应等效换算为 62.14mph，标签同步更新，且 100km/h 与 62.14mph 的 m/s 结果一致。" },
{ slug:"automotive/fuel-anomaly", inputs:{}, clicks:["records=[{date:'2026-01-01',mileage:0,liters:50,price:8},{date:'2026-02-01',mileage:100,liters:10,price:8},{date:'2026-03-01',mileage:1000,liters:100,price:8}];renderRecords();calc();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FUEL '+document.getElementById('result').textContent;"], expect:["FUEL 11.0","平均油耗（总油量÷总里程）"], ref:"区间油耗 10 与 11.11 L/100km 的算术均值 10.56 不是总体油耗；总油量 110L÷总里程 1000km×100=11.0，必须按里程加权。" },
{ slug:"automotive/lifespan-brake", inputs:{newT:"12",curT:"2",rateM:"0.5",minT:"2",cond:"1.0",kmM:"1200"}, expect:["剩余寿命约 0 个月","恰好达到"], ref:"当前厚度恰好等于极限时剩余寿命为 0，不得低于极限才处理，也不得显示负值。" },
{ slug:"automotive/lifespan-brake", inputs:{newT:"12",curT:"1.5",rateM:"0.5",minT:"2",cond:"1.0",kmM:"1200"}, expect:["已到更换极限，剩余寿命按 0 计","已低于极限 0.5 mm"], ref:"已低于极限 0.5mm 时剩余寿命/剩余里程归 0，超限幅度单独标注（0.5mm），不得显示负剩余时间。" },
{ slug:"automotive/shachepiangenghuanzhouqi", inputs:{v0:"12",v1:"0",v2:"0.8",v3:"3"}, expect:["当前厚度 0.0 mm 已到或低于安全极限","剩余里程按 0 计"], ref:"当前厚度 0 是合法测量值并应立即更换，不得被 !curT 当空值拒绝；剩余厚度与里程按 0 计。" },
{ slug:"automotive/shachepiangenghuanzhouqi", inputs:{v0:"12",v1:"8",v2:"-0.8",v3:"3"}, expect:["磨损速率（>0，负数或零不能预测）"], ref:"负磨损率不能参与剩余里程预测，必须阻断并清空旧复制结果。" },

// 第九批：发电机历史快照、充电线路部分校验、燃油对比可选、座位分档、集装箱范围
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"14.4",chargeCurrent:"10",newLoadCurrent:"0"}, clicks:["localStorage.setItem(historyKey(),JSON.stringify([{altCurrent:90,voltage:14.4,chargeCurrent:10,loadCurrent:38,loadRate:'53',status:'历史',time:'12:00',loads:[{name:'测试A',current:10},{name:'测试B',current:5}]}]));restoreHistory(0);"], expect:["测试A","15.0"], ref:"历史记录须保存用电器名称/电流快照；恢复后列表与计算结果须按快照重算（10+5=15A），不能沿用当前列表。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"14.4",chargeCurrent:"10",newLoadCurrent:"0"}, clicks:["localStorage.setItem(historyKey(),JSON.stringify([{altCurrent:90,voltage:14.4,chargeCurrent:10,loadCurrent:38,loadRate:'53',status:'旧记录',time:'12:00'}]));restoreHistory(0);"], expect:["旧版本","未保存用电器明细"], ref:"旧记录缺少用电器明细时须明确无法完整恢复，不能表面恢复成功却按当前列表算出不同负载。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"14.4",chargeCurrent:"10",newLoadCurrent:"0"}, clicks:["calc();document.getElementById('altCurrent').value='';calc();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='LAST['+lastResult+']';"], expect:["LAST[]"], ref:"成功计算后清空发电机额定电流，旧复制数据必须失效；点击复制不能复制上一次有效结果。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"14.4",chargeCurrent:"",newLoadCurrent:"0"}, expect:["电池充电电流缺失或为负值"], ref:"充电电流留空不能按 0A 计算，须提示缺失并隐藏负载结论。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"14.4",chargeCurrent:"-5",newLoadCurrent:"0"}, expect:["电池充电电流缺失或为负值"], ref:"负充电电流会虚增余量，必须阻断。" },
{ slug:"automotive/voltage-1", inputs:{altCurrent:"90",voltage:"14.4",chargeCurrent:"0",newLoadCurrent:"0"}, expect:["38.0","0.0"], ref:"充电电流合法零值应正常计算，含充电总电流等于用电总电流。" },
{ slug:"automotive/voltage-2", inputs:{volt:"12",vreg:"14.4",cutin:"700",rpm:"2500",vbat:"",rloop:"0.08",load:"10",len:"5",area:"2.5",mat:"0.0175"}, clicks:["var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SOCS:'+document.getElementById('result').textContent.includes('亏电');"], expect:["未提供","SOCS:false","不能按 0 V 落入亏电结论"], ref:"电池电压留空时不得落入亏电/放电默认分支，荷电状态应显示未提供并停止充放电结论。" },
{ slug:"automotive/voltage-2", inputs:{volt:"12",vreg:"14.4",cutin:"700",rpm:"2500",vbat:"12.4",rloop:"0.08",load:"10",len:"5",area:"0",mat:"0.0175"}, expect:["线路压降未计算","未计算"], ref:"线径 0 不得用固定下限继续计算压降；须提示并隐藏末端电压/线路压降结论，充电电流仍可计算。" },
{ slug:"automotive/voltage-2", inputs:{volt:"12",vreg:"14.4",cutin:"700",rpm:"2500",vbat:"12.4",rloop:"0",load:"10",len:"5",area:"2.5",mat:"0.0175"}, expect:["充电回路电阻无效","无法判断"], ref:"回路电阻 0 不得按 0.001Ω 放大成 1800A；须阻断充电电流与充放电状态。" },
{ slug:"automotive/voltage-2", inputs:{volt:"24",vreg:"28.8",cutin:"800",rpm:"1800",vbat:"24.2",rloop:"0.12",load:"30",len:"8",area:"4",mat:"0.0175"}, clicks:["var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='OVER15:'+document.getElementById('adviceBox').textContent.includes('15.2');"], expect:["28.8 V","OVER15:false"], ref:"24V 卡车系统 28.8V 不得套用 15.2V 过充阈值；按 24V 系统上限判定。" },
{ slug:"automotive/voltage-2", inputs:{volt:"48",vreg:"58.4",cutin:"800",rpm:"1800",vbat:"50",rloop:"0.12",load:"30",len:"8",area:"4",mat:"0.0175"}, expect:["未套用固定过充阈值"], ref:"48V 轻混不能简单按四块铅酸套阈值；无法确定结构时只提示按厂家规格核对。" },
{ slug:"automotive/ev-charging-cost", inputs:{battery:"60",socStart:"20",socEnd:"80",eff:"90",rate:"0.6",charger:"7",consumption:"15",fuelPrice:"",fuelUse:"8",annualKm:"16000"}, clicks:["var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='FUELROW:'+document.getElementById('result').textContent.includes('燃油车百公里油费');"], expect:["本次电费","FUELROW:false","燃油对比为可选项"], ref:"燃油参数为空时仍须输出电费/充电时间/续航，仅隐藏燃油对比并提示可选。" },
{ slug:"automotive/ev-charging-cost", inputs:{battery:"60",socStart:"20",socEnd:"80",eff:"90",rate:"0.6",charger:"7",consumption:"15",fuelPrice:"8",fuelUse:"8",annualKm:"16000"}, expect:["燃油车百公里油费","每百公里节省"], ref:"填写完整燃油参数时应展示油费与节省对比。" },
{ slug:"automotive/ev-charging-cost", inputs:{battery:"60",socStart:"20",socEnd:"80",eff:"90",rate:"0.6",charger:"7",consumption:"15",fuelPrice:"-1",fuelUse:"8",annualKm:""}, expect:["已隐藏燃油对比"], ref:"燃油参数负值须提示并隐藏对比，不能生成负油费。" },
{ slug:"automotive/insurance-premium-estimator", inputs:{price:"15",seatAmt:"1",seats:"7",useType:"p6",third:"200",damage:"yes",area:"1.0",ncd:"0.6"}, expect:["与「家用 6 座以下」不一致"], ref:"7 座与家用6座以下分档冲突时须暂停合计并提示改选，不能按950元交强险同时按7座人员险。" },
{ slug:"automotive/insurance-premium-estimator", inputs:{price:"15",seatAmt:"1",seats:"4.5",useType:"p6",third:"200",damage:"yes",area:"1.0",ncd:"0.6"}, expect:["座位数（正整数"], ref:"4.5 座不能四舍五入成5座，须提示正整数。" },
{ slug:"automotive/insurance-premium-estimator", inputs:{price:"15",seatAmt:"",seats:"5",useType:"p6",third:"200",damage:"yes",area:"1.0",ncd:"0.6"}, expect:["留空视为缺少数据"], ref:"人员保额留空是缺少数据，不能静默按0计算。" },
{ slug:"automotive/insurance-premium-estimator", inputs:{price:"15",seatAmt:"0",seats:"5",useType:"p6",third:"200",damage:"yes",area:"1.0",ncd:"0.6"}, expect:["未投保"], ref:"保额合法0表示未投保，应明确标注，不得当作缺失阻断。" },
{ slug:"automotive/container-loading", inputs:{pl:"1.0",pw:"0.8",ph:"0.6",qty:"500",wt:"80",loss:"",ct:"67.7|26000|40 尺高柜 40HQ",mode:"vol"}, expect:["亏舱预留（0–50%，不能空值或超限）"], ref:"亏舱率留空不能回退体积法0箱仍给重量法结论；须阻断所有箱数。" },
{ slug:"automotive/container-loading", inputs:{pl:"1.0",pw:"0.8",ph:"0.6",qty:"500",wt:"80",loss:"60",ct:"67.7|26000|40 尺高柜 40HQ",mode:"vol"}, expect:["亏舱预留（0–50%，不能空值或超限）"], ref:"亏舱率60%不得静默按50%计算，须提示超限并停止结果。" },
{ slug:"automotive/container-loading", inputs:{pl:"1.0",pw:"0.8",ph:"0.6",qty:"4.5",wt:"80",loss:"0",ct:"67.7|26000|40 尺高柜 40HQ",mode:"vol"}, expect:["货物件数（正整数）"], ref:"件数4.5不能按ceil/隐式取整生成箱数，须提示正整数。" },
{ slug:"automotive/container-loading", inputs:{pl:"",pw:"0.8",ph:"0.6",qty:"500",wt:"80",loss:"0",ct:"67.7|26000|40 尺高柜 40HQ",mode:"vol"}, expect:["单件长（>0）"], ref:"尺寸清空须逐项提示，数据不足时隐藏箱数与建议。" },
// 第十批：轮胎实测/阈值口径、胎压高低分向、机油时间上限、功率零值边界
{ slug:"automotive/tire-wear", inputs:{newDepth:"8",mileage:"100000",tier:"0.15",alignment:"1",road:"1",driving:"1",measuredDepth:"5"}, expect:["实测当前花纹深度(mm)","实测高于建议更换线","模型磨损趋势（按参数推算，非实测）"], ref:"填写实测当前花深时以实测为准，模型累计磨损只作趋势参考，不得再把模型预测值称为当前实际状态。" },
{ slug:"automotive/tire-wear", inputs:{newDepth:"",mileage:"100000",tier:"0.15",alignment:"1",road:"1",driving:"1"}, expect:["新胎花纹深度（>0，不能留空）","不输出安全结论"], ref:"新胎深度单项清空时必须阻断并清除旧预测，不能回退默认值继续生成结论。" },
{ slug:"automotive/tire-wear", inputs:{newDepth:"8",mileage:"100000",tier:"0.15",alignment:"1",road:"1",driving:"1",measuredDepth:"5",lastDepth:"7",intervalKm:"20000"}, expect:["按实测磨损率估算剩余(km)","实测反推每万km磨损(mm)","34,000"], ref:"两次实测 7→5mm、间隔20000km 反推 1mm/万km，剩余 (5−1.6)÷1×10000=34000km，不再用模型率。" },
{ slug:"automotive/estimate-wear-tire", inputs:{nw:"8",cw:"5",km:"30000",lim:"1.6",warn:"3",kmY:"15000",other:"",cnt:"2"}, expect:["对侧未填写，无法比较","高于所设更换下限"], ref:"对侧花深留空时不得判左右一致正常，应明确无法比较；且下限为用户设定，不作法规合规判定。" },
{ slug:"automotive/estimate-wear-tire", inputs:{nw:"8",cw:"1.4",km:"30000",lim:"1.6",warn:"3",kmY:"15000",other:"1.5",cnt:"2"}, expect:["已达所设更换下限，必须更换","下限为用户设定"], ref:"当前花深低于用户设定下限时必须优先判必须更换，不能因磨损率异常而只给无法估算；并注明该下限非法规判定。" },
{ slug:"automotive/estimate-wear-tire", inputs:{nw:"8",cw:"9",km:"30000",lim:"1.6",warn:"3",kmY:"15000",other:"",cnt:"2"}, expect:["当前花纹深度不能超过新胎深度"], ref:"当前花深大于新胎属于矛盾输入，必须阻断，不能判高于下限正常。" },
{ slug:"automotive/tire-pressure", inputs:{f0:"2.3",r0:"2.1",load:"none",season:"normal",fc:"2.6",rc:"2.1",useAdj:""}, expect:["前轮偏高 0.30 bar","放气后复测","不要按“低压漏气”处理"], ref:"实测高于目标时差额为负，应提示放气复测，不得误判为低压漏气并建议排查慢漏气。" },
{ slug:"automotive/tire-pressure", inputs:{f0:"2.3",r0:"2.1",load:"none",season:"normal",fc:"-1",rc:"2.1",useAdj:""}, expect:["实测前胎压（≥0）","不给出补放气建议"], ref:"负胎压不是有效测量，必须阻断并清空目标与补放气建议；0 值保留但明确异常。" },
{ slug:"automotive/oil-change", inputs:{yearKm:"1000",curKm:"20000",doneKm:"0",oType:"semi",cond:"city",turbo:"no"}, expect:["年均换油次数 (次，里程/时间先到)","由时间上限决定","2"], ref:"年行驶 1000km、半合成时间上限 8 个月时，年均次数由 12÷8=1.5 向上取整为 2，不能只按 1000/7500 得 1 次。" },
{ slug:"automotive/countdown-engine-oil", inputs:{car:"时间超期",last:"50000",cur:"54000",kmY:"15000",oil:"10000|12|全合成",habit:"1",turbo:"1",odate:"2020-01-01"}, expect:["时间已超期，须立即更换","时间已超出上限"], ref:"时间已超期而里程仍有剩余时，状态必须写时间超期，建议按时间超期量说明，不能套用剩余里程绝对值称里程超期。" },
{ slug:"automotive/countdown-engine-oil", inputs:{car:"零里程",last:"50000",cur:"50000",kmY:"0",oil:"10000|12|全合成",habit:"1",turbo:"1",odate:"2026-01-01"}, expect:["年均里程为 0，按上次换油日期与时间上限计算","预计可用时长"], ref:"年均里程为 0 时不能把预计可用时长留空，应按上次换油日期与时间上限计算并标注来源。" },
{ slug:"automotive/calc-2", inputs:{tq:"",rpm:"",kw:"0",rpm2:"4000"}, expect:["0 kW","采用输入功率 0.00 kW","0 N·m"], ref:"功率 0 是合法边界值，不能被当作未填而回退扭矩转速；反推扭矩为 0。" },
{ slug:"automotive/calc-2", inputs:{tq:"",rpm:"",kw:"-1",rpm2:"4000"}, expect:["功率须为 ≥0 的数值"], ref:"负功率必须拒绝，不能静默回退到扭矩转速路径。" },
{ slug:"automotive/calc-2", inputs:{tq:"",rpm:"",kw:"100",rpm2:"0"}, expect:["反推转速须为正数"], ref:"反推转速为 0 时必须拒绝，不能改用另一处转速继续计算。" },

// 第十一批：停放系数一致性、未来日期、月末到期、运单/入柜前提、跨午夜、满箱口径
{ slug:"automotive/time-maintenance", inputs:{km:"43000",age:"5",last:"11",perY:"9000",ahead:"800",park:"0.8"}, expect:["调整后机油时间上限 9.6 个月","9.6 个月"], ref:"停放系数 0.8 时，机油时间上限卡片与到期提示都必须用 12×0.8=9.6 个月；已过 11 个月应提示超期，不能卡片仍写 12 个月而提示又按 9.6 判。" },
{ slug:"automotive/auto-beauty-calc-1", inputs:{lastDate:"2024-07-01",months:"3",project:"seal"}, expect:["上次护理日期不能晚于今天"], ref:"上次护理日期晚于今天属于预约计划，不是已完成记录，必须阻断并清空下次护理结论。" },
{ slug:"automotive/cycle-13", inputs:{}, clicks:["vehicles=[{id:'v1',name:'测试车',freq:'normal',wipers:[{id:'w1',pos:'front',date:'2024-01-31',brand:'测试'}]}];activeVeh='v1';render();"], expect:["剩余 138 天"], ref:"1 月 31 日 + 9 个月应按完整到期日 10 月 31 日（月末夹取）而不是 10 月 1 日；冻结基准 6 月 15 日到 10 月 31 日应剩 138 天，不能提前判到期。" },
{ slug:"automotive/shipping-cost-compare", inputs:{w:"8",l:"50",wd:"",h:"30",ratio:"6000",zone:"0",ins:"0",insr:"0.5"}, expect:["宽（>0）","不给出最低总价"], ref:"缺少任一尺寸时必须逐项提示并清空排名，不能把缺失尺寸当 0 后仍给出最低总价。" },
{ slug:"automotive/container-loading", inputs:{pl:"13",pw:"1",ph:"1",qty:"10",wt:"80",ct:"67.7|26000|40 尺高柜 40HQ"}, expect:["无法装入","不输出箱数"], ref:"单件 13m 超过 40HQ 内长，旋转后也无法装入，必须阻断；不能只按总体积估箱数。" },
{ slug:"automotive/bus-arrival-estimator", inputs:{interval:"10",last:"23:55",now:"00:05",ride:"0",err:"2",iv2:"20",last2:"00:00"}, expect:["本线路"], reject:["对比线路预计"], ref:"跨午夜时本线路剩 10 分钟、对比线路剩 15 分钟；必须统一比较剩余分钟，不能拿次日 00:15 的绝对分钟 1455 与 00:20 的 20 直接比而误判对比线路更早。" },
{ slug:"automotive/fuel-anomaly", inputs:{}, clicks:["records=[{date:'2024-01-01',mileage:10000,liters:40,price:8,full:true},{date:'2024-01-10',mileage:10300,liters:20,price:8,full:false},{date:'2024-01-20',mileage:10600,liters:25,price:8,full:true}];renderRecords();calc();"], expect:["45L（含 1 次未加满）","7.5"], ref:"中间未加满记录必须把 20L 累计到下一次加满：区间油量 20+25=45L、里程 600km、油耗 7.5L/100km；若按每次单加 25L/300km 会得 8.3。" },
{ slug:"automotive/estimate-distance-1", inputs:{v:"100",rt:"1",mu:"1",grade:"0",mu2:"0.6",gap:"1",bt:"0"}, expect:["只说明对固定障碍物的余量不足","不能单独证明会追尾运动前车"], reject:["无法避免追尾"], ref:"时距小于对静止障碍物停车距离时，只能提示固定障碍物余量不足，不能断言必然追尾运动前车。" },
{ slug:"automotive/fuel-economy", inputs:{fuelL:"40",dist:"560",price:"8",tank:"50",remain:"10",monthKm:"1500",fillMode:"partial"}, expect:["满箱法只适用于"], ref:"未加满记录不能直接套满箱法，必须提示累计到下一次加满，避免油耗偏低。" },
{ slug:"automotive/analysis-strength", inputs:{b:"60",h:"120",L:"1000",F:"5000",sf:"1.5",T:"0",mat:"235|206000|79000",beam:"uni"}, expect:["均布总载荷（等效 q=F/L）","F·L / 8"], ref:"均布模式下输入 F 应明确为整段总载荷（q=F/L），弯矩用 F·L/8；不能继续把输入名写成集中载荷。" },
{ slug:"automotive/depreciation", inputs:{price:"20",res:"5",years:"5",used:"3",method:"straight",kmY:"0"}, expect:["年里程为 0 无法计算"], ref:"年行驶里程为 0 时每万公里折旧无定义，应显示 — 并说明原因，不能给出 0 万元/km 的确定值。" },

// 第十二批：安全系数、低载调整、高温功耗、起动机口径、记录校验、悬挂参数、排量单位
{ slug:"automotive/analysis-strength", inputs:{b:"60",h:"120",L:"1000",F:"5000",sf:"0",T:"0",mat:"235|206000|79000",beam:"uni"}, expect:["安全系数须为大于 0 的有限数值","不计算许用应力"], ref:"安全系数 0 不得被 Math.max(sf,0.1) 静默替换后继续判强度，必须阻断并清空许用应力与合格结论。" },
{ slug:"automotive/calc-4", inputs:{gw:"1500",cap:"250",real:"100",lo:"10",hi:"15",pos:"center"}, expect:["球头载荷需提高","50 kg","补足 50 kg 下限差额"], ref:"实测 100 kg 低于建议下限 150 kg 时，调整卡必须给 50 kg 提高量与前移方向，不能因差额为负显示「无需调整」。" },
{ slug:"automotive/qichekongtiaoxuanxing", inputs:{vol:"5",ppl:"2",amb:"40",dt:"15",cop:"2.8",sun:"0.5",ins:"1.0",ref:"120"}, expect:["上升约 8.1%","额定/修正 − 1"], ref:"40℃ 时修正 COP=2.8×0.925=2.59，功耗增幅按 2.8/2.59−1=8.1%；不能用 1−修正/额定 得 7.5%。" },
{ slug:"automotive/current-3", inputs:{volt:"11.5",cur:"180",pout:"1500",rpm:"200",tq:"",ref:"0"}, expect:["健康效率参考下限须为 1–100","不判定效率是否偏低"], ref:"参考下限为 0 或缺失时不得落入「低于典型区间」分支，须提示范围并停止健康判定。" },
{ slug:"automotive/current-3", inputs:{volt:"11.5",cur:"180",pout:"1500",rpm:"200",tq:"100",ref:"50"}, expect:["不是同一工况或存在测量误差","反推值 71.63 N·m"], ref:"实测扭矩 100 N·m 与 9.55×1500/200=71.63 N·m 相差 39.6%，须提示扭矩与功率不一致，不能只显示效率不校验。" },
{ slug:"automotive/fuel-anomaly", inputs:{}, clicks:["records=[{date:'2024-01-01',mileage:10000,liters:40,price:8,full:true},{date:'2024-01-10',mileage:10300,liters:20,price:-8,full:true}];renderRecords();calc();"], expect:["第 2 条记录不完整或含非法值","已停止统计"], ref:"油价为负时不得把 -8 元/L 计入总油费与平均油价，必须定位第 2 条并停止统计。" },
{ slug:"automotive/xuanguatanhuangzunitexing", inputs:{k:"0",c:"2000",m:"400",mu:"45",kt:"220",load:"380",stroke:"200",tune:"0"}, expect:["弹簧刚度 k（>0）","不判“阻尼严重失配”"], ref:"弹簧刚度缺失/为 0 时不得计算固有频率并回退 ζ=0 判严重失配，必须阻断；合法 c=0 仍应正常计算。" },
{ slug:"automotive/calc-72", inputs:{bore:"86",stroke:"86",cyl:"4",vc:"56"}, expect:["单缸容积 V(cm³)","燃油标号须查车辆手册"], ref:"排量公式须标明 cm³ 与 mm 换算；压缩比只作几何比值，不得输出「92 号即可满足」等具体标号结论。" },

{ slug:"automotive/lifespan-brake", inputs:{newT:"12",curT:"6",rateM:"0.5",minT:"-1",kmM:"1200"}, expect:["极限厚度不能为负","不生成寿命与里程结论"], ref:"更换极限厚度为负时必须阻断，不得把负极限当有效下限继续算剩余寿命。" },
{ slug:"automotive/lifespan-brake", inputs:{newT:"12",curT:"6",rateM:"0.5",minT:"2",kmM:""}, expect:["未填月均里程","剩余寿命"], ref:"月均里程留空时仍可算剩余月数，但里程卡必须显示未填，不能写成 0 km。" },
{ slug:"automotive/calc-5", inputs:{v:"100",s:"",road:"0.6",g:"9.81"}, expect:["理论最短距离（假设）","不推断驾驶员是否全力制动"], ref:"无有效制动痕迹时只能给理论假设值，不得推断驾驶员全力制动或给出实测利用率。" },
{ slug:"automotive/temp-pressure-1", inputs:{lp:"0.18",hp:"1.35",amb:"30",vent:"8",comp:"on",ref:"r1234yf",cond:"normal",stat:"0"}, expect:["不支持该制冷剂定量判定","仅按 R134a 标定"], ref:"选择 R1234yf 时保留读数但不得套 R134a 区间判偏高/偏低或泄漏/过量。" },
{ slug:"automotive/calc-1", inputs:{m:"1500",P:"130",T:"250",i:"12",r:"0.32",eff:"88",cda:"0.65",mu:"0.9",sh:"-1",st:"0.35",drv:"0.55"}, expect:["换挡次数须为 ≥0 的整数","负值或小数次数不参与总时间"], ref:"第十三批：换挡次数为负时不得减少总用时或继续给估算完成，必须阻断。" },
{ slug:"automotive/analysis-diagnosis", inputs:{code1:"",code2:"",code3:"",code4:"",coolant:"",stft:"",rpm:"",tps:""}, expect:["请先填写有效数据流","故障码可留空但四项数据须齐全"], ref:"第十三批：清空数据流不得补 0 后输出正常/偏高/偏浓诊断。" },
{ slug:"automotive/qichekongtiaoxuanxing", inputs:{vol:"5",ppl:"2",amb:"35",dt:"15",cop:"2.8",sun:"0.5",ins:"1",plate:""}, expect:["铭牌充注量—（未填铭牌）","不以车室容积推算"], ref:"第十三批：未填铭牌充注量时只能显示未填，不得按车室容积×经验系数生成充注量。" },
{ slug:"automotive/qichekongtiaoxuanxing", inputs:{vol:"5",ppl:"2",amb:"40",dt:"15",cop:"2.8",sun:"0.5",ins:"1",plate:"500"}, expect:["500 g"], ref:"第十三批：铭牌充注量填写后原样显示，不做容积推算。" },
{ slug:"automotive/speed-tire", inputs:{vmax:"320"}, expect:["超 Y（>300 km/h，需 ZR/特殊认证）"], ref:"第十三批：最高车速超过 300 km/h 不得仍推荐 Y 级，须提示超 Y 与 ZR/特殊认证。" },
{ slug:"automotive/fuel-economy", inputs:{fuelL:"40",dist:"560",price:"-8",tank:"50",remain:"10",monthKm:"1500",fuelType:"gasoline",co2Factor:"2.31"}, expect:["本次油费—","月度油费—","油价须为 ≥0 的数值"], ref:"第十三批：负油价不得生成负费用或把费用卡显示为虚假零值；续航与碳排放仍可独立计算。" },
{ slug:"automotive/analysis-strength", inputs:{b:"60",h:"120",L:"1000",F:"5000",mat:"235|2.06e5|8e4",sf:"1.5",T:"50",beam:"simple"}, expect:["仅作局部参考","本页弯曲结论不包含扭转组合"], ref:"第十三批：输入扭转载荷时弯曲结论仍只判弯曲，扭转仅作局部参考并注明不做弯扭组合。" },
{ slug:"automotive/tester-10", inputs:{cylCount:"4",c1:"70",c2:"70",c3:"70",c4:"70",std:"50",tol:"5",rep:"1",dur:"60"}, expect:["整体 高于标准值 40%","不能判为“均衡良好”"], ref:"第十三批：四缸共同偏离标准值时不得因缸间均衡判良好，须提示整体偏离。" },
{ slug:"automotive/depreciation", inputs:{}, expect:["2.53 每万 km 折旧"], ref:"第十三批复核：kmY 单位为万 km，每万公里折旧 = 累计折旧÷已行驶万公里，2.53 正确。" },
{ slug:"automotive/loan-calculator", inputs:{}, clicks:["var t=String(document.getElementById('formulaBox').innerHTML);document.getElementById('__tbProbe').textContent='LOAN '+((t.indexOf('购置税与保险上牌等附加费计入落地价，不进入贷款本金')>=0)?'OK':'BAD');"], expect:["LOAN OK"], ref:"第十三批：静态公式须与 loanY=priceY−downY 对齐，购置税与附加费不进贷款本金。" },
{ slug:"automotive/shipping-cost-compare", inputs:{}, clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/automotive/shipping-cost-compare.html','utf8');var t=src;document.getElementById('__tbProbe').textContent='SHIP '+((t.indexOf('不提供零担或整车报价')>=0&&t.indexOf('四档快递')>=0)?'OK':'BAD');"], expect:["SHIP OK"], ref:"第十三批：正文须与模拟报价能力一致，只承诺四档快递参考报价。" },
{ slug:"automotive/bus-arrival-estimator", inputs:{}, clicks:["var src=__tbFs.readFileSync(process.cwd()+'/tools/automotive/bus-arrival-estimator.html','utf8');var t=src;document.getElementById('__tbProbe').textContent='BUS '+((t.indexOf('不支持录入不规则班次时刻表')>=0&&t.indexOf('固定间隔')>=0)?'OK':'BAD');"], expect:["BUS OK"], ref:"第十三批：页面须说明仅支持固定发车间隔近似，不支持不规则逐班时刻表。" },

  { slug: "automotive/container-loading", inputs: { pl: "0.1", pw: "0.1", ph: "0.1", qty: "3", wt: "15600", loss: "0", ct: "67.7|26000|40 尺高柜 40HQ", mode: "both" }, expect: ["重量法", "取整 3 个"], ref: "复核失败：3 件各 15.6t，旧公式 ceil(46.8/26)=2 柜，但每柜只能装 1 件；按件不可拆分应为 3 柜。" },

  { slug:"automotive/bus-arrival-estimator", inputs:{}, clicks:["document.getElementById('last').value='';calc();var r1=document.getElementById('result').innerHTML;document.getElementById('last').value='09:05';document.getElementById('now').value='';calc();var r2=document.getElementById('result').innerHTML;var ok=r1.indexOf('请填写 HH:MM 格式的上一班离站时刻')>=0&&r2.indexOf('请填写 HH:MM 格式的当前时刻')>=0&&r2.indexOf('还需等待--')<0;document.getElementById('__tbProbe').textContent='BUSREQ '+(ok?'OK':'BAD '+r2.slice(0,80));"], expect:["BUSREQ OK"], ref:"清空 last/now 须给出明确 HH:MM 提示并清空窗口；旧实现 now 为空时仍按 NaN 输出「还需等待-- 分钟」。" }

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

  console.log("==== automotive calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
