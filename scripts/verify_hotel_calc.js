#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "hotel/currency-exchange",
  "inputs": {
    "fromCode": "CNY",
    "toCode": "USD",
    "rate": "0.138",
    "fee": "1.5",
    "amount": "10000",
    "direction": "forward"
  },
  "expect": [
    "150 手续费",
    "1,359.3 USD 到账金额"
  ],
  "ref": "原 all_default 弱用例（rate=0.138/fee=0/amount=10000 等于默认）+ expect「手续费」是 data-card 里常驻的静态标签。改为 fee=1.5（其余保持默认、方向 forward）：手续费 10000×1.5%=150、净额 9850、到账 9850×0.138=1359.3 → 显示 1,359.3 USD。默认态 fee=0 ⇒「0 手续费」、到账 1,380 USD（跨档）"
},
{
  "slug": "hotel/itinerary-planner",
  "inputs": {
    "totalDays": "4",
    "hoursPerDay": "9",
    "spotCount": "3",
    "avgHours": "2.5"
  },
  "expect": [
    "36h 总游玩时长",
    "5.4h 缓冲时间(15%)",
    "10.2h 1.13天"
  ],
  "ref": "**坏用例重写**：原 inputs 含生成器模板串残留（pri${i} 键），且 totalDays/hoursPerDay/spotCount/avgHours 四值恰等于页面默认 ⇒ 双重失效。景点行由 buildList() 运行期生成（不在静态 HTML 内），故保留 4 个静态参数并改为 totalDays=4/hoursPerDay=9/spotCount=3/avgHours=2.5：总时长 4×9=36h、缓冲 15%=5.4h、可玩 30.6h；优先级控件是运行期生成的、读不到值 ⇒ 每景回落 3、priSum=9、各景 30.6×3/9=10.2h → 10.2/9=1.13 天。默认态 40h/6h、6 景、5.67h/0.71 天"
},
{
  "slug": "hotel/occupancy-revpar",
  "inputs": {
    "totalRooms": "100",
    "soldRooms": "70",
    "revenue": "28000",
    "days": "1"
  },
  "expect": [
    "70% 出租率 OCC",
    "¥280 每可售房收入 RevPAR"
  ],
  "ref": "原 all_default 弱用例（totalRooms=120/soldRooms=96/revenue=38400/days=1 等于默认）+ expect「出租率」是 data-card 里常驻的静态标签。改为 100 间/售出 70/收入 28000/1 天：可用间夜 100、出租率 70%、ADR 28000/70=400、RevPAR 28000/100=280 ⇒ 评级「良好」（65≤occ<80）。默认态 80% / ¥400 / ¥320 /「优秀」；注意 ADR 默认与注入态同为 ¥400，故不锚 ADR"
},
{
  "slug": "hotel/tip-calculator",
  "inputs": {
    "bill": "240",
    "tipPct": "18",
    "people": "3",
    "tax": "6"
  },
  "expect": [
    "小费按输入比例 18%",
    "人均： 99.2"
  ],
  "ref": "auto-restore（去默认化：bill 240/18%/3人/税6% → tip=43.2、total=297.6、人均=99.2；默认 15%/2人 得「小费适中」+69.0）"
},
{
  "slug": "hotel/assessor-62",
  "inputs": {
    "q1": "4", "q2": "5", "q3": "5", "q4": "5", "q5": "5"
  },
  "expect": [
    "均值4.80"
  ],
  "ref": "auto-restore"
},
{
  "slug": "hotel/checker-assessor",
  "inputs": {
    "q1": "4", "q2": "5", "q3": "5", "q4": "5", "q5": "5", "q6": "5"
  },
  "expect": [
    "均值4.83"
  ],
  "ref": "auto-restore"
},
{
  "slug": "hotel/luggage-weight",
  "inputs": {
    "days": "11"
  },
  "expect": ["18.5 估算打包总重量（kg）", "10 计费有效天数", "超过 10 天按 10 天封顶估算"],
  "ref": "auto-restore"
},
{
  "slug": "hotel/occupancy-revpar",
  "inputs": { "days": "0" },
  "expect": ["统计天数需在 1–366 天之间"],
  "ref": "12-M4：days 0 原先被 `parseInt(...)||1` 静默按 1 天计算而输入框仍显示 0；现在明确拒绝。默认天数 30 合法不出现该文案。"
},
{
  "slug": "hotel/occupancy-revpar",
  "inputs": { "revenue": "-38400" },
  "expect": ["客房收入不能为负数"],
    "ref": "12-M4：负收入原先仍按 OCC 80% 判「优秀」并输出 ADR ¥-400、RevPAR ¥-320；现在拒绝。默认收入为正，不出现该文案。"
  },
  {
    "slug": "hotel/occupancy-revpar",
    "inputs": { "totalRooms": "0.5" },
    "expect": ["总房量需在 1–10000 间之间"],
    "ref": "584 批复核失败回归：总房量 0.5 间旧逻辑仅判 `<=0`，被当作合法值继续算出评级；现要求 1–10000 的整数。默认 120 间不出现该提示。"
  },
  {
    "slug": "hotel/occupancy-revpar",
    "inputs": { "revenue": "" },
    "expect": ["客房收入须填写有效数值"],
    "ref": "584 批复核失败回归：收入留空旧逻辑 `parseFloat('')||0` 静默按 0 并继续输出评级；现字段级拒绝空值。默认收入 38400 不出现该提示。"
  },
  {
    "slug": "hotel/occupancy-revpar",
    "inputs": { "soldRooms": "" },
    "expect": ["售出间夜须填写有效整数"],
    "ref": "584 批复核失败回归：售出间夜留空旧逻辑按 0 继续输出；现拒绝空值并要求整数。默认售出 96 不出现该提示。"
  },
{ slug:"hotel/luggage-weight", inputs:{"days":""}, expect:["⚠ 旅行天数须为 1–60 的整数"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"120","tipPct":"15","people":"3","tax":"10"}, clicks:["document.getElementById('billMode').value='inclusive';document.getElementById('tipBase').value='bill';calc();"], expect:["已含税（税额从账单拆出）","其中税额","总额 138","10.91"], ref:"已含税口径：税额=120×10/110=10.909→10.91，总额=120+18=138，不能把税额再加一次。默认未含税不出现该串。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"120","tipPct":"15","people":"3","tax":"10"}, clicks:["document.getElementById('billMode').value='inclusive';document.getElementById('tipBase').value='preTax';calc();"], expect:["小费基数： 税前金额","10.91","16.36","136.36"], ref:"已含税 + 税前基数：税前=109.09，小费=109.09×15%=16.36，总额=136.36；验证基数切换真正参与计算。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"10","tipPct":"0","people":"3","tax":"0"}, clicks:["calc();"], expect:["3.34","3.33","余数 1 个最小货币单位"], ref:"10 元 3 人按分精确分账：1000 分→333+333+334，每人 3.33/3.33/3.34，合计 10.00；旧实现每人 3.33 合计 9.99。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"10","tipPct":"0","people":"3","tax":"0"}, clicks:["document.getElementById('currency').value='JPY';calc();"], expect:["4","3","3"], ref:"日元 0 位小数：10 元 3 人按 1 元最小单位分为 4/3/3，合计 10；验证货币精度切换。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"2.5","tax":"0"}, expect:["用餐人数必须是 ≥1 的整数"], ref:"人数 2.5 旧实现 parseInt 截成 2 人继续算；现完整数值校验拒绝小数。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"1e2","tax":"0"}, clicks:["calc();"], expect:["100","人均"], ref:"科学计数法 1e2 是合法 100 人，不能截成 1 人；验证 Number 完整转换。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"1000000000","tax":"0"}, expect:["最多支持 1000 人"], ref:"复核失败重做·人数上限：10 亿人会同步构造 10 亿项 split 数组并冻结页面；现明确限制 1–1000 人并提示分批计算。默认 2 人不出现该提示。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"1000","tax":"0"}, expect:["…（其余 980 人）","精确分账：前 500 人各 0.12，其余 500 人各 0.11"], ref:"1000 人不再构造 1000 项分账数组：只预览前 20 项，再按「前 500 人各 0.12、其余 500 人各 0.11」摘要；11500 分×0.01 合计 115.00 精确。默认 2 人无该串。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"20","tax":"0"}, expect:["精确分账：20 人各 5.75"], ref:"边界 20 人：11500 分÷20=575 分整除，无余数；复制与页面同源只列前 20 人。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"21","tax":"0"}, expect:["…（其余 1 人）","精确分账：前 13 人各 5.48，其余 8 人各 5.47"], ref:"边界 21 人（1 人余数侧）：11500÷21=547 分余 13，前 13 人 5.48、其余 8 人 5.47，合计 115.00；旧复制逻辑访问第 21 人未生成的 split 项出 --。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"50","tax":"0"}, expect:["精确分账：50 人各 2.30"], ref:"50 人整除边界：11500÷50=230 分无余数；旧复制 limit 50 会访问第 21–50 项空数组出 --。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"100","tipPct":"15","people":"51","tax":"0"}, expect:["…（其余 31 人）","精确分账：前 25 人各 2.26，其余 26 人各 2.25"], ref:"51 人跨过旧 limit 50 上限：11500÷51=225 分余 25，前 25 人 2.26、其余 26 人 2.25，合计 115.00；旧复制第 21–51 项全部 --。" },
{ slug:"hotel/tip-calculator", inputs:{"bill":"10","tipPct":"0","people":"21","tax":"0"}, clicks:["document.getElementById('currency').value='JPY';calc();"], expect:["前 10 人各 1，其余 11 人各 0"], ref:"日元 0 位小数 ×21 人：10÷21 余 10 个最小单位，前 10 人 1、其余 11 人 0，合计 10；验证非 2 位货币下分组摘要仍无空项。" },
{ slug:"hotel/tip-calculator",
  clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hotel/tip-calculator.html','utf8');var ok=h.indexOf('tipSplitText(d,en,50)')<0&&h.indexOf('tipSplitText(d,en,20)')>=0&&h.indexOf('Math.min(limit||20,d.people,d.split.length)')>=0;document.getElementById('__tbProbe').textContent='TIPCOPY '+(ok?'OK':'BAD');"],
  expect: ["TIPCOPY OK"],
  ref: "收尾批：copyResult 不再以 limit 50 访问未生成的 split 项（上限钳到 split.length），复制与页面同源只列前 20 人 + 余数分组摘要；源码探针防回归。"
},
{ slug:"hotel/tip-calculator", inputs:{"bill":"","tipPct":"","people":"","tax":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
  { slug: "hotel/tip-calculator",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/hotel/tip-calculator.html','utf8');var ok=h.indexOf('data-zh=\"通用小费算式（本工具定义）\"')>=0&&h.indexOf('data-zh=\"支付总额 = 消费额 + 小费（本工具定义）\"')>=0&&h.indexOf('data-zh=\"人均分摊 = 支付总额 ÷ 人数（本工具定义）\"')>=0;document.getElementById('__tbProbe').textContent='TIPSRC '+(ok?'OK':'BAD');"],
    expect: ["TIPSRC OK"],
    ref: "第827批：中文态「来源 / 标准」三行原只剩英文 tip calculation/total payment/bill splitting；现补 data-zh 明示为通用小费算式（本工具定义），不冒充外部标准。默认态无源码探针 ⇒ 零逃生。"
  }
  ,{ slug: "hotel/tip-calculator", inputs: {"bill":"1.005","tipPct":"0","tax":"0","people":"1","currency":"CNY","billMode":"exclusive","tipBase":"bill"}, clicks: ["calc();var d=tipRead();var ok=d.totalMinor===101&&d.total===1.01&&d.split.length===1&&d.split[0]===1.01;document.getElementById('__tbProbe').textContent='TIP589 '+(ok?'OK':'BAD '+d.totalMinor+' '+d.total);"], expect: ["TIP589 OK"], ref: "第589批：CNY 1.005 元、税/小费为 0 时最终总额按十进制半入为 1.01（101 分），显示与分账同源。" }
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

  console.log("==== hotel calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
