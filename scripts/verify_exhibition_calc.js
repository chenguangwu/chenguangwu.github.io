#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "exhibition/assessor-60",
  "inputs": {
    "boothCost": "8",
    "buildCost": "4",
    "travelCost": "3",
    "days": "5",
    "visitors": "800",
    "leads": "200",
    "intents": "90",
    "deals": "36",
    "revenue": "60"
  },
  "clicks": [
    "calc()"
  ],
  "expect": [
    "4.00×",
    "300.0%",
    "单线索成本 ¥750",
    "收集线索 200 25.0%"
  ],
  "ref": "总投入 15 万、签约 60 万 ⇒ 签约额/总投入 4.00×，净 ROI=(60−15)/15=300.0%；到访→线索 200/800=25.0%，单线索成本 15×10000/200=¥750；漏斗逐层 800≥200≥90≥36 通过。默认组为 2.50×/150%/24.0%/¥833，与本例锚点不相交。"
},
{
  "slug": "exhibition/assessor-60",
  "inputs": { "boothCost": "0", "buildCost": "0", "travelCost": "0", "days": "3", "visitors": "100", "leads": "20", "intents": "10", "deals": "2", "revenue": "5" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var bar=String(document.getElementById('resRefBar').innerHTML||'');var ok=r.indexOf('总投入为 0')>=0&&bar===''&&!__60Valid;document.getElementById('__tbProbe').textContent='A60ZERO '+(ok?'OK':'BAD '+r.slice(0,120));"],
  "expect": ["A60ZERO OK"],
  "ref": "④零投入：展位/搭建/差旅全 0 属无效评估，必须清空旧标尺（resRefBar 为空）与旧结论，且不得记入历史；有效结果仍保留参考区间标尺与历史趋势图。修复前零投入仍渲染统计卡/表格，旧标尺残留。"
},
{
  "slug": "exhibition/assessor-evacuation",
  "inputs": {
    "area": "4000",
    "capacity": "1500",
    "exits": "6",
    "width": "3.5",
    "distance": "30",
    "load": "6"
  },
  "checkIds": [
    "fireAlarm",
    "sprinkler",
    "smokeExhaust",
    "emergencyLight",
    "broadcast"
  ],
  "clicks": [
    "calc()"
  ],
  "expect": [
    "未触发本页检查项",
    "1.3 出口通行时间(分)",
    "0.38 人员密度(人/m²)"
  ],
  "ref": "密度 1500/4000=0.375；总净宽 6×3.5=21.0m，需要 1500×0.6/100=9.0m，宽度通过；距离 30≤40、荷载 6≥4；5 项消防设施勾满 ⇒ 待核项 0，输出「未触发本页检查项」而非「安全合格」。出口通行时间 1500/(21×55)=1.299→1.3 分（不再乘 60）；「加权提示分」为 0 单独显示。"
},
{
  "slug": "exhibition/assessor-evacuation",
  "inputs": { "area": "-100", "capacity": "1200", "exits": "3", "width": "12", "distance": "55", "load": "6" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=(r.indexOf('不能为负数')>=0||r.indexOf('非负数字')>=0)&&r.indexOf('人员密度')<0;document.getElementById('__tbProbe').textContent='EVNEG '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["EVNEG OK"],
  "ref": "③负数必须拦截：面积 -100 不得参与密度/人均/通道宽度计算，结果区只出危险提示，不出现正常密度结论。修复前通用守卫只查空/NaN/除零，负数可通过。"
},
{
  "slug": "exhibition/assessor-evacuation",
  "inputs": { "area": "800", "capacity": "1200.5", "exits": "3", "width": "12", "distance": "55", "load": "6" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('须为整数')>=0;document.getElementById('__tbProbe').textContent='EVINT '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["EVINT OK"],
  "ref": "③人数为整数口径：1200.5 人必须拒绝并提示整数，不得按小数人数计算密度。修复前 parseFloat 直接放行小数。"
},
{
  "slug": "exhibition/assessor-evacuation",
  "inputs": { "area": "800", "capacity": "1200", "exits": "0", "width": "12", "distance": "55", "load": "6" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('至少为 1 个')>=0&&r.indexOf('不可通行')>=0;document.getElementById('__tbProbe').textContent='EVEXIT '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["EVEXIT OK"],
  "ref": "③出口数为 0 属无有效出口：必须给不可通行提示，不生成正常通行结论。"
},
{
  "slug": "exhibition/assessor-evacuation",
  "inputs": { "area": "800", "capacity": "1200", "exits": "3", "width": "0", "distance": "55", "load": "6" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('必须为正数')>=0;document.getElementById('__tbProbe').textContent='EVWID '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["EVWID OK"],
  "ref": "③通道宽度必须为正数：0 宽不生成通道人均宽度结论。"
},
{ slug:"exhibition/analysis-61", inputs:{vis:"3000",data:"场地,,1000\n场地,1000,2000,3000"}, expect:["字段数 4 个","应为 3 个"], forbidden:["预算合计： 1000.00"], ref:"连续分隔符必须保留空字段、多余字段必须报错，不能把金额左移或忽略末列后继续生成预算。" },
{
  "slug": "exhibition/analysis-61",
  "inputs": { "vis": "3000", "data": "展位费,120000,120000\n搭建费,80000,96000\n物料印刷,25000,22000\n人员差旅,40000,52000\n宣传推广,30000,28000" },
  "expect": [
    "预算合计： 295000.00",
    "实际合计： 318000.00",
    "单位观众成本： 106.00"
  ],
  "ref": "预算 120000+80000+25000+40000+30000=295000；实际 120000+96000+22000+52000+28000=318000；单位成本 318000/3000=106.00（默认 2000 人 130000/135000/67.50，避开）"
},
{
  "slug": "exhibition/analysis-pnl",
  "inputs": {
    "leads": "520",
    "conv": "15",
    "aov": "9600",
    "vcpct": "58",
    "sponsor": "45000",
    "ticket": "12000",
    "booth": "95000",
    "build": "42000",
    "travel": "15000",
    "material": "8000",
    "staff": "18000"
  },
  "expect": [
    "193,496.00",
    "108.71",
    "121,000.00"
  ],
  "ref": "展会盈亏：订单=520×15%=78 单，销售=748800；固定支出=95000+42000+15000+8000+18000=178000，直接收入=57000，待覆盖=121000；净盈亏=748800+57000−178000−434304=193496.00，ROI=193496÷178000=108.71%（独立复算；默认组为 53,200.00/35.95/110,000.00，注入失败即不命中）"
},
{
  "slug": "exhibition/analysis-pnl",
  "inputs": { "leads": "100", "conv": "0.1", "aov": "100", "vcpct": "0", "sponsor": "0", "ticket": "0", "booth": "100", "build": "0", "travel": "0", "material": "0", "staff": "0" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('缺口尚未覆盖')>=0&&r.indexOf('按当前线索量可达')<0;document.getElementById('__tbProbe').textContent='PNLBE '+(ok?'OK':'BAD '+r.slice(0,160));"],
  "expect": ["PNLBE OK"],
  "ref": "②取整误判保本反例：100 线索×0.1%=期望 0.1 单、单笔贡献 100 元，期望贡献 10 元 < 100 元缺口，净亏 90；旧实现拿 ceil(0.1)=1 与保本 1 单比较判「可达」，修复后以期望净贡献对缺口判定为未覆盖，不再出现「按当前线索量可达」。"
},
{
  "slug": "exhibition/analysis-pnl",
  "clicks": ["var src=String(__analysis_pnlExport);var ok=/exportCsv/.test(src)&&/__pnlCurrent/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='PNLEXP '+(ok?'OK':'BAD');"],
  "expect": ["PNLEXP OK"],
  "ref": "⑦明细导出必须由当前结构化快照 __pnlCurrent 生成（exportCsv），不得读限长历史表 #analysis_pnlTable（exportTable）。源码形态判别，默认态无探针串。"
},
{
  "slug": "exhibition/analysis-pnl",
  "clicks": ["var src=String(__analysis_pnlRender);var ok=/__analysis_pnlDefaults/.test(src);document.getElementById('__tbProbe').textContent='PNLRST '+(ok?'OK':'BAD');"],
  "expect": ["PNLRST OK"],
  "ref": "⑨历史回放：挂载回调必须先把全部字段恢复默认（__analysis_pnlDefaults），再回填记录缺项，避免旧记录缺项沿用当前后续输入值。源码形态判别。"
},
{
  clicks: ["calc()"],
  "slug": "exhibition/assessor-61",
  "expect": ["未完成前不生成评分与建议"],
  "ref": "默认 6 个下拉均为「请选择（未评估）」，不再把首项 5 分当默认结果；未选全时只提示待选维度。"
},
{
  "slug": "exhibition/assessor-61",
  "inputs": {"e1":"4","e2":"4","e3":"4","e4":"5","e5":"4","e6":"4","w1":"2"},
  "clicks": ["calc();"],
  "expect": ["4.14", "自评良好", "权重合计 7.0"],
  "ref": "评分 4/4/4/5/4/4，权重 2/1/1/1/1/1：加权均值=(8+4+4+5+4+4)/7=29/7=4.1429→4.14，标准化 24.9/30；≥3.5 且 <4.5 ⇒ 自评良好。默认等权 4.17 与本例零交集。"
},
{
  "slug": "exhibition/stats-12",
  "inputs": {
    "flow": "14:00,300\n15:00,180\n16:00,220",
    "dwell": "2,4,6,8,10",
    "rating": "1,2,3,4,5"
  },
    "expect": [
      "峰值时段： 14:00",
      "总流量： 700",
      "标准差 1.41"
    ],
  "ref": "流量合计300+180+220=700、峰值14:00(300)、均流233.33；停留2/4/6/8/10→均值6.00/中位6.00/极差8.00；评分1-5→均值3.00/标准差1.41（独立复算；默认 流量470/峰值10:00、停留均值6.71/中位6/极差9、评分均值4.00/标准差1.07，注入失败即不命中）"
},
{
  "slug": "exhibition/stats-12",
  "inputs": { "flow": "上午,100,200", "dwell": "2,4", "rating": "3,4" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('字段数 3 个')>=0&&r.indexOf('应为 2 个')>=0&&r.indexOf('总流量： 100')<0&&r.indexOf('总流量： 200')<0;document.getElementById('__tbProbe').textContent='ST12EX '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["ST12EX OK"],
  "ref": "①多余列不得静默忽略：流量行第三列必须按行号报字段数错误，100/200 都不得计入总流量。修复前 p.length<2 即放行、只读第二列并计 100。"
},
{
  "slug": "exhibition/stats-12",
  "inputs": { "flow": "9:00,1.5", "dwell": "2,4", "rating": "3,4" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('非负整数')>=0&&r.indexOf('总流量： 1.5')<0;document.getElementById('__tbProbe').textContent='ST12DEC '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["ST12DEC OK"],
  "ref": "⑩人数按整数口径：1.5 人次必须拒绝并提示非负整数，不得作为 1.5 人参与统计。修复前 NUM_RE 允许小数并计入。"
},
{
  "slug": "exhibition/stats-12",
  "inputs": { "flow": "9:00,-5", "dwell": "2,4", "rating": "3,4" },
  "clicks": ["calc();var r=String(document.getElementById('res').innerHTML||'');var ok=r.indexOf('不是有效数字')>=0&&r.indexOf('总流量：')<0;document.getElementById('__tbProbe').textContent='ST12NEG '+(ok?'OK':'BAD '+r.slice(0,140));"],
  "expect": ["ST12NEG OK"],
  "ref": "负数人数必须拒绝，不得进入合计统计。修复前正则先拦非数字（含负号），不参与后续分组。"
},
{
  "slug": "exhibition/stats-12",
  "inputs": { "flow": "9:00,0\n10:00,100", "dwell": "2,4", "rating": "3,4" },
  "expect": ["总流量： 100"],
  "ref": "0 人次合法：9:00 录 0 不报错，合计 0+100=100。空态/0 三态分离，0 不作为未填写。"
},
{
  "slug": "exhibition/analysis-61",
  "inputs": { "vis": "3000", "data": "场地,,1000" },
  "clicks": ["calc();var ok=__61Valid===false;document.getElementById('__tbProbe').textContent='A61BAD '+(ok?'OK':'BAD');"],
  "expect": ["A61BAD OK"],
  "ref": "⑥错误态阻断复制/导出：预算字段为空触发校验提示时 __61Valid=false，copyRes/__analysis_61Export 直接返回，复制内容不得是校验提示。"
},
{
  "slug": "exhibition/analysis-61",
  "clicks": ["var src=String(__analysis_61Export);var ok=/exportCsv/.test(src)&&/__61Current/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='A61EXP '+(ok?'OK':'BAD');"],
  "expect": ["A61EXP OK"],
  "ref": "明细导出必须由当前结构化快照 __61Current 生成（exportCsv），不得读限长历史表 #analysis_61Table（exportTable）；错误态 __61Current=null 阻断导出。"
},
{
  "slug": "exhibition/analysis-61",
  "inputs": { "vis": "3000", "data": "展位费,120000,120000\n搭建费,80000,96000" },
  "clicks": ["calc();var ok=Array.isArray(__61Current)&&__61Current.length>=5&&__61Current[1][0]==='展位费'&&__61Current[1][1]==='120000.00';document.getElementById('__tbProbe').textContent='A61SNAP '+(ok?'OK':'BAD '+JSON.stringify(__61Current));"],
  "expect": ["A61SNAP OK"],
  "ref": "正常态快照含当前有效费用项行（费用项/预算/实际/偏差/执行率），数值与页面复算一致；历史摘要不参与导出。"
},
{
  "slug": "exhibition/stats-12",
  "clicks": ["var src=String(__stats_12Export);var ok=/exportCsv/.test(src)&&/__12Current/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='ST12EXP '+(ok?'OK':'BAD');"],
  "expect": ["ST12EXP OK"],
  "ref": "明细导出必须由当前统计快照 __12Current 生成（exportCsv），不得读限长历史表 #stats_12Table；三类样本全空时快照为 null 阻断导出。"
},
{
  "slug": "exhibition/stats-12",
  "inputs": { "flow": "14:00,300\n15:00,180", "dwell": "2,4,6", "rating": "3,4,5" },
  "clicks": ["calc();var ok=Array.isArray(__12Current)&&__12Current.some(function(r){return r[0]==='总流量'&&r[1]==='480';});document.getElementById('__tbProbe').textContent='ST12SNAP '+(ok?'OK':'BAD '+JSON.stringify(__12Current));"],
  "expect": ["ST12SNAP OK"],
  "ref": "正常态快照含当前流量合计 480 与停留/评分统计；导出行来自当前输入，不混入历史记录。"
},
{
  "slug": "exhibition/analysis-61",
  "inputs": { "vis": "3000", "data": "展位费,120000,120000\n搭建费,80000,96000" },
  "clicks": ["document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';calc();var r=__pzRows(__61Current,__pzMap_analysis_61);var ok=r[0][0]==='Cost item'&&r.some(function(x){return x[0]==='Budget execution rate';});document.getElementById('__tbProbe').textContent='A61EN '+(ok?'OK':'BAD '+JSON.stringify(r[0]));"],
  "expect": ["A61EN OK"],
  "ref": "第300批：英文态导出表头与状态按当前语言生成，不再固定中文（A61EN）。"
},
{
  "slug": "exhibition/stats-12",
  "inputs": { "flow": "14:00,300\nbad,line,extra", "dwell": "2,4", "rating": "3" },
  "clicks": ["document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';calc();var r=__pzRows(__12Current,__pzMap_stats_12);var ok=r[0][0]==='Adopted this run'&&r.some(function(x){return x[0]==='Unused data items'&&x[1]==='1';})&&r.some(function(x){return x[0]==='Raw dwell samples (min)';})&&r.some(function(x){return x[0]==='Raw rating samples (1–5)';});document.getElementById('__tbProbe').textContent='ST12EN '+(ok?'OK':'BAD '+JSON.stringify(r.slice(0,4)));"],
  "expect": ["ST12EN OK"],
  "ref": "第300批：导出记录本次采用样本数、未采用数据项与停留/评分原始样本，英文态表头同步翻译（ST12EN）。"
},
{
  "slug": "exhibition/assessor-61",
  "inputs": { "e1": "4", "e2": "4", "e3": "4", "e4": "4", "e5": "4", "e6": "4" },
  "clicks": ["document.documentElement.setAttribute('lang','en-US');document.documentElement.lang='en-US';calc();var r=__pzRows(__assessor_61Current,__pzMap_assessor_61);var ok=r[0][0]==='Dimension'&&r.some(function(x){return x[0]==='Evidence / data source'&&x[1]==='(not filled)';})&&r.filter(function(x){return x[0]==='Dimension';}).length===1;document.getElementById('__tbProbe').textContent='AS61EN '+(ok?'OK':'BAD '+JSON.stringify(r.slice(-3)));"],
  "expect": ["AS61EN OK"],
  "ref": "第300批：导出改为当前评分/权重/依据明细（空依据标未填写），英文态表头翻译；历史表不再作为唯一导出内容（AS61EN）。"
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

  console.log("==== exhibition calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
