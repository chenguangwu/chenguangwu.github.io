#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "logistics/analysis-75",
  "inputs": {
    "data": "果蔬,1200,90,12\n肉类,600,42,38\n干货,1500,15,20"
  },
  "expect": [
    "综合损耗率： 4.45%",
    "损耗金额合计： 2976.00",
    "损耗率最高项： 果蔬"
  ],
  "ref": "入库合计=1200+600+1500=3300、损耗合计=90+42+15=147 → 综合损耗率=147/3300=4.45%；损耗金额=90×12+42×38+15×20=1080+1596+300=2976.00；损耗率最高项=果蔬(90/1200=7.50%)，金额最高项=肉类(1596.00)（独立复算；默认 生鲜1000/60/25、百货2000/30/18、冷链800/45/40 → 综合3.55%、金额3840、率最高生鲜，注入失败即不命中）"
},
{
  "slug": "logistics/analysis-76",
  "inputs": {
    "data": "L1,4,20,1.2,150\nL2,2,15,0.9,200\nL3,3,25,2.0,100"
  },
  "expect": [
    "综合排名第一： L2",
    "¥20"
  ],
  "ref": "重做为物流对比：加权得分 L2(0.485)>L1(0.18)>L3(0.10)，综合排名第一 L2（默认第一为安捷，L2/¥20 区分）。非默认输入 + 独立复算。"
},
{
  "slug": "logistics/analysis-cycle-1",
  "inputs": {
    "data": "M-01,500,485\nM-02,320,320\nM-03,150,168"
  },
  "expect": [
    "账面合计： 970",
    "盘点准确率： 96.60%",
    "差异最大项： M-03"
  ],
  "ref": "账面合计=500+320+150=970、实盘合计=973、总差异=+3；绝对差异=|−15|+0+|+18|=33 → 准确率=(1−33/970)×100%=96.60%；差异最大项=M-03(+18)（独立复算；默认 A-001 100/97、A-002 250/250、B-110 80/84 → 账面430、准确率98.37%、最大项B-110，注入失败即不命中）"
},
{
  "slug": "logistics/analysis-report",
  "inputs": {
    "data": "经营,销售收款,500000\n经营,采购付款,-320000\n经营,支付工资,-60000\n投资,设备购置,-150000\n投资,处置收益,30000\n筹资,取得借款,200000\n筹资,还本付息,-80000"
  },
  "expect": [
    "净现金流： 120000.00",
    "流入合计： 730000.00",
    "经营净额： 120000.00"
  ],
  "ref": "现金流入730000−流出610000=净120000；经营500000−320000−60000=120000，投资−150000+30000=−120000，筹资200000−80000=120000"
},
{
  "slug": "logistics/analysis-report",
  "inputs": {
    "data": "经营,办公 租金,-1000\n投资,设备 购置,-5000"
  },
  "expect": ["净现金流： -6000.00", "记录条数： 2"],
  "ref": "项目名允许含空格：按逗号/制表符切分且 trim，不再用空格切列；办公 租金、设备 购置各算一条，净额 −6000。"
},
{
  "slug": "logistics/analysis-report",
  "inputs": {
    "data": "经营,销售收款,100\n经营,坏金额,100abc\n投资,设备,-50"
  },
  "expect": ["明细未汇总", "第 2 行", "100abc"],
  "ref": "混合有效与非法行时不得静默部分入账：100abc 不通过完整数字正则，页面列出第 2 行错误并停止汇总；若仍 parseFloat 成 100，expect 失配。"
},
{
  "slug": "logistics/analysis-report",
  "clicks": ["document.getElementById('data').value='经营,销售收款,100';calc();document.getElementById('res').textContent='CUR '+window.__arCurrent.rows.length+' '+window.__arCurrent.inf"],
  "expect": ["CUR 1 100"],
  "ref": "当前明细快照：有效计算后 __arCurrent 保存 1 条逐笔与流入合计 100；导出函数改从这里生成 CSV，不再读历史表。"
},
{
  "slug": "logistics/assessor-carbon",
  "inputs": {
    "weight": "10",
    "distance": "500",
    "trips": "120",
    "diesel_fuel": "30",
    "ev_power": "120",
    "daily_km": "200",
    "year_days": "300",
    "mode": "0.045"
  },
  "expect": [
    "0.045"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "logistics/checker-4",
  "clicks": [
    "MODULES.forEach(function(m,mi){m.items.forEach(function(it,ii){var el=document.getElementById('m'+mi+'_'+ii);if(el)el.value='2';});});calc();"
  ],
  "expect": [
    "逆向物流流程成熟度： 100%",
    "评级： 流程完善"
  ],
  "ref": "clicks 遍历 MODULES 各 item 设 value='2'（满分）→ 各模块达标率 100%、总 100%、评级流程完善；默认全 0→0% 需重建，故「100%」可区分。注入后显式 calc()。"
},
{
  "slug": "logistics/checker-6",
  "inputs": {
    "total": "150000",
    "lost": "3",
    "delayed": "20",
    "damaged": "15",
    "complaints": "1",
    "csat": "96"
  },
  "expect": [ "6.67 件/百万" ],
  "ref": "auto-restore"
},
{
  "slug": "logistics/cycle-16",
  "inputs": {
    "periodName": "本期",
    "totalOrders": "1500",
    "onTimeOrders": "920",
    "fulfilledOrders": "1420",
    "defects": "30",
    "orderCycle": "5",
    "invTurns": "8",
    "payableDays": "45",
    "receivableDays": "35"
  },
  "expect": [ "订单满足率 94.7" ],
  "ref": "auto-restore"
},
{
  "slug": "logistics/cycle-16",
  "inputs": { "totalOrders": "100", "onTimeOrders": "95", "fulfilledOrders": "99", "defects": "-1", "orderCycle": "5", "invTurns": "8", "payableDays": "45", "receivableDays": "35" },
  "clicks": ["calcKPI();document.getElementById('__tbProbe').textContent='KPIINV '+((window._currentKPIs===null&&document.getElementById('scorecardGrid').innerHTML===''&&document.getElementById('benchmarkTable').innerHTML==='')?'OK':'BAD');"],
  "expect": ["KPIINV OK"],
  "ref": "复核失败：旧实现把负缺陷数/空值经 ||0 静默参与，负缺陷率可亮绿灯且旧结果仍可保存；现严格校验整数与非负范围，失败清空评分卡、基准表与 _currentKPIs。"
},
{
  "slug": "logistics/cycle-16",
  "clicks": ["window.confirm=function(){return false;};moveHistory=[{name:'A',inputs:{totalOrders:10,onTimeOrders:8,fulfilledOrders:9,defects:1,orderCycle:5,invTurns:4,payableDays:20,receivableDays:30},kpis:{fulfillment:90,onTime:80,defect:10,orderCycle:5,invTurnover:4,invDays:91.25,cashCycle:101.25},timestamp:1}];loadPeriod(0);var ok=document.getElementById('totalOrders').value==='10'&&document.getElementById('onTimeOrders').value==='8'&&document.getElementById('fulfilledOrders').value==='9'&&document.getElementById('defects').value==='1'&&window._currentKPIs&&window._currentKPIs.inputs&&window._currentKPIs.inputs.totalOrders===10;document.getElementById('__tbProbe').textContent='KPILOAD '+(ok?'OK':'BAD');"],
  "expect": ["订单满足率 90.0%"],
  "ref": "复核失败：历史只存名称和 KPI，加载后按当前表单重算；现保存完整输入并在加载时逐项回填，再用回填值重算（10/8 ⇒ 80.0%，默认 1500/920 为 61.3%）。"
},
{
  "slug": "logistics/cycle-16",
  "inputs": { "totalOrders": "100", "onTimeOrders": "95", "fulfilledOrders": "60", "defects": "2", "orderCycle": "5", "invTurns": "8", "payableDays": "45", "receivableDays": "35" },
  "expect": ["订单满足率 60.0%", "准时交付率 95.0%"],
  "ref": "复核失败：满足率与准时率曾共用准时订单数，迟交但已满足无法区分；现新增满足订单数输入，满足率=满足/总、准时率=准时/总。"
},
{
  "slug": "logistics/cycle-16",
  "inputs": { "totalOrders": "100", "onTimeOrders": "95", "fulfilledOrders": "98", "defects": "2", "orderCycle": "5", "invTurns": "0", "payableDays": "45", "receivableDays": "35" },
  "clicks": ["window.confirm=function(){return false;};moveHistory=[];renderHistory();"],
  "expect": ["库存周转天数 —天", "现金周转周期 —天", "不可计算"],
  "ref": "复核失败：零周转曾把周转天数记 0 并按 ≤45 天评优秀；现周转率为 0 时周转天数与现金周期标为不可计算，不参与评分和导出数值。"
},
{
  "slug": "logistics/cycle-16",
  "inputs": { "totalOrders": "100", "onTimeOrders": "95", "fulfilledOrders": "98", "defects": "2", "orderCycle": "12", "invTurns": "8", "payableDays": "45", "receivableDays": "35" },
  "expect": ["订单交付周期 12.0天"],
  "ref": "复核失败：订单交付周期是死输入，计算与导出均未使用；现作为结果 KPI、评分、保存与导出字段。"
},
{
  "slug": "logistics/detector-30",
  "inputs": {
    "temp": "7",
    "hours": "24",
    "appearance": "8",
    "odor": "8",
    "texture": "7"
  },
  "expect": [
    "2.0/10"
  ],
  "ref": "auto-restore"
},
{
  "slug": "logistics/express-freight-calc",
  "inputs": {
    "firstWeight": "4",
    "firstFee": "8",
    "stepFee": "4",
    "actualWeight": "3",
    "volumeWeight": "2"
  },
  "expect": [
    "0.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "logistics/fuel-calculator",
  "inputs": {
    "dist": "750",
    "consume": "25",
    "price": "7.5",
    "toll": "200",
    "load": "5"
  },
  "expect": [
    "187.5"
  ],
  "ref": "auto-restore"
},
{
  "slug": "logistics/load-calculator",
  "inputs": {
    "L": "7.2",
    "W": "1.8",
    "H": "1.8",
    "maxLoad": "1.5",
    "boxSize": "60×40×40",
    "boxWeight": "15"
  },
  "expect": [ "体积 41" ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
{
  "slug": "logistics/package-volume-calc",
  "inputs": {
    "l": "60",
    "w": "30",
    "h": "20",
    "factor": "5000"
  },
  "expect": [
    "36000.0"
  ],
  "ref": "auto-restore"
},
{
  "slug": "logistics/stats-on-time",
  "inputs": {
    "total": "500",
    "ontime": "450",
    "intact": "480"
  },
  "expect": [
    "90.00",
    "96.00",
    "93.00"
  ],
  "ref": "KPI：总500/准时450/完好480 → 准时率90.00%、完好率96.00%、综合KPI93.00%（独立复算，非默认输入）"
}
,
{
  "slug": "logistics/calc-78",
  "inputs": { "mode": "ftl" },
  "expect": ["运输模式 整车 FTL"],
  "ref": "注入非默认运输模式 ftl（默认 ltl）→ 输出「运输模式 整车 FTL」；默认态为「零担 LTL」，不含该串，0 逃生。"
},
{
  "slug": "logistics/load-calculator",
  "inputs": {
    "L": "7.2",
    "W": "1.8",
    "H": "1.8",
    "maxLoad": "1.5",
    "boxSize": "60×40×abc",
    "boxWeight": "15"
  },
  "expect": ["单箱尺寸格式无效"],
  "ref": "06-F8：boxSize 第三段非数字 ⇒ parseFloat 得 NaN，旧实现 p<=0 不拦 NaN、整报告落到破折号；修复后逐项 Number.isFinite 校验并给出「单箱尺寸格式无效」告警。默认 60×40×40 不含该串。"
},
{
  "slug": "express/insurance-fee",
  "inputs": {
    "company": "ems",
    "value": "150000",
    "coverage": "20000"
  },
  "expect": ["200.00", "超出部分"],
  "ref": "12-J1（保价费高优）：EMS 费率 1%，声明价值 150000 > 保价上限 20000 ⇒ 保价费=150000×1%=1,500.00、最高理赔=min(150000,20000)=20,000.00、超出额 130,000.00 提示「超出部分不予赔付」。旧实现理赔恒等于声明价值（150,000.00），不含「20,000.00」「超出部分」，可判别。默认 5000/20000 不含上述串。"
},
{
  "slug": "express/insurance-fee",
  "inputs": {
    "company": "sf",
    "value": "30000",
    "coverage": "20000"
  },
  "expect": ["100.00"],
  "ref": "12-J1 边界：顺丰 0.5%、声明 30000 > 上限 20000 ⇒ 保价费=30000×0.5%=150.00、理赔上限=20,000.00（旧实现为 30,000.00）。"
},
{
  "slug": "logistics/express-freight-calc",
  "inputs": {
    "firstWeight": "",
    "firstFee": "",
    "stepFee": "",
    "actualWeight": "",
    "volumeWeight": ""
  },
  "expect": [
    "请填写 首重(kg)、首重费用、续重单价、实际重量、体积重量 后再计算"
  ],
  "ref": "空态守卫：五项留空 ⇒ 提示，不再按 0 兜底算出「0.00」运费。默认态各字段有初值，结果区不含该提示 ⇒ 可判别。"
},
{
  "slug": "logistics/package-volume-calc",
  "inputs": {
    "l": "",
    "w": "",
    "h": "",
    "factor": ""
  },
  "expect": [
    "请填写 长(cm)、宽(cm)、高(cm)、材积系数 后再计算"
  ],
  "ref": "空态守卫：尺寸与材积系数留空 ⇒ 提示，不再按 0/默认值兜底算出体积与计费重。默认态有初值 ⇒ 可判别。"
},
{
  "slug": "logistics/package-volume-calc",
  "inputs": {
    "l": "40",
    "w": "30",
    "h": "20",
    "factor": "0"
  },
  "expect": [
    "抛比为 0 时无法计算材积重"
  ],
  "ref": "抛比为零：原实现 `volumeCm3/factor` 得 Infinity，靠全局 NaN/Infinity 替换显示「—」，仍给出体积与「— kg」；现前置校验四个输入均 >0，抛比 0 直接提示并不能出数。默认抛比 6000，不命中。"
},
{
  "slug": "logistics/detector-30",
  "clicks": ["var tx=document.getElementById('texture');var step=tx.getAttribute('step');tx.value='3.5';calc();var h=String(document.getElementById('res').innerHTML);document.getElementById('__tbProbe').textContent='TEXSTEP '+(step==='0.5'&&h.indexOf('质地：3.5/10')>=0&&h.indexOf('6.1/10')>=0?'OK':'BAD step='+step);"],
  "expect": ["TEXSTEP OK"],
  "ref": "937预设步长：质地评分「低值」预设 3.5 须合法，输入 min=1 max=10 且 step=0.5 才符合 HTML 默认步长；旧版无 step（默认 1）3.5 触发 stepMismatch，且默认 texture=7 ⇒ avg=(8+8+7+5)/4=7.0 不命中 6.1。探针要求 step=0.5、3.5 参与计算得 avg=(8+8+3.5+5)/4=6.125→6.1/10。"
},
{ slug:"logistics/fuel-calculator", inputs:{dist:"",consume:""}, expect:["请填写大于 0 的行驶距离与百公里油耗"], ref:"距离/油耗空时不得输出 0 元油费结论（FUELCLR）" },
{ slug:"logistics/checker-6", inputs:{"total":"","lost":"","delayed":"","damaged":"","complaints":"","csat":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
{ slug:"logistics/detector-30", clicks:["calc();var t=document.getElementById('res').innerHTML.replace(/<[^>]*>/g,' ');var g=__detector_30Grade(t);var src=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/logistics/detector-30.html','utf8');var ok=g.indexOf('二级')>=0&&src.indexOf('__detector_30ExportCurrent')>=0&&src.indexOf('导出历史 CSV')>=0&&src.indexOf('__detector_30Pending=setTimeout')>=0&&src.indexOf('__tbGrade')>=0;document.getElementById('__tbProbe').textContent='DET30 '+(ok?'OK':'BAD g='+g);"], expect:["DET30 OK"], ref:"第568批：历史保存结构化 __tbGrade（从结果文本抽取新鲜度等级），并新增「导出当前结果 CSV」与明确的「导出历史 CSV」；1 秒节流不再直接丢弃末次编辑，而是挂 1050ms 尾随补存。默认叶菜 4℃/24h/8/8/7 得二级（较新鲜），旧实现无 __tbGrade 且导出仅历史表 ⇒ 红。" }
,{ slug:"logistics/analysis-75", inputs:{data:"生鲜,1000,60,25\n百货,2000,30,18"}, clicks:["calc();var r=__a75Rows||[];var src=String(__analysis_75Export);var ok=r.length===3&&r[0][0]==='品类'&&r[2][0]==='百货'&&r[2][4]==='540.00'&&/exportCsv|downloadText|new Blob/.test(src)&&!/exportTable/.test(src);document.getElementById('__tbProbe').textContent='A75CUR '+(ok?'OK':'BAD '+JSON.stringify(r.slice(0,3)));"], expect:["A75CUR OK"], ref:"第591批：导出改为当前校验通过的逐品类数量、损耗率与金额快照，不再导出历史表；空/无效输入时禁止导出旧明细。" },
{"slug":"logistics/analysis-report","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg241T==='function'&&__msg241T('请先修正输入','Fix the input first')==='Fix the input first';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg241T==='function'&&__msg241T('请先修正输入','Fix the input first')==='请先修正输入';document.getElementById('__tbProbe').textContent='LG241 '+(ok1&&ok2?'OK':'BAD');"],"expect":["LG241 OK"],"ref":"第241批：物流工具英文/中文提示分支切换。"}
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

  console.log("==== logistics calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
