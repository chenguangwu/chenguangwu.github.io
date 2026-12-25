#!/usr/bin node
"use strict";
const fs = require("fs");
const { runCase } = require("./verify_it_calc.js");
globalThis.__tbFs = fs;
const CASES = [
{
  "slug": "project/analysis-28",
  "inputs": {"sn0": ""},
  "clicks": ["calc();"],
  "expect": ["请填写每位干系人的名称"],
  "ref": "干系人名称必填：空名称必须阻止分级与策略，旧版只在 DOM 取名称时兜底，空名称会被替换成默认名继续出结论。"
},
{
  "slug": "project/analysis-28",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/project/analysis-28.html','utf8');var ok=h.indexOf('highList.push(ToolBox.escHtml(name)')>=0&&h.indexOf('ToolBox.escHtml(r[0])')>=0;document.getElementById('res').innerHTML=(ok?'SAFE':'UNSAFE');"],
  "expect": ["SAFE"],
  "ref": "名称转义：重点管理清单与 CSV 表格单元格都复用 ToolBox.escHtml，尖括号名称不得进入实际标签。"
},
{
  "slug": "project/assessor-risk-9",
  "inputs": {"rn1":"供应链中断","ro1":"采购经理","rs1":"处理中","rd1":"2026-12-30","p1":"5","i1":"5"},
  "clicks": ["calc();"],
  "expect": ["供应链中断", "采购经理", "处理中", "2026-12-30", "概率5×影响5"],
  "ref": "风险明细：当前明细必须逐项包含名称、责任人、行动状态、复评日期和应对策略，不得再导出截断历史。"
},
{
  "slug": "project/checker-12",
  "inputs": {"c1": "1"},
  "expect": ["尚未完成检查"],
  "ref": "默认未检查：只设置第 1 项时其余 9 项仍为空，必须提示未完成，不得给出优秀/良好。"
},
{
  "slug": "project/checker-12",
  "clicks": ["for(var i=1;i<=10;i++)document.getElementById('c'+i).value='2';document.getElementById('c1').value='1';calc();"],
  "expect": ["95%", "良好"],
  "ref": "完成全部检查后按实际满分评级：19/20=95%，应为良好而非默认满分优秀。"
},
{
  "slug": "project/checker-12",
  "clicks": ["for(var i=1;i<=10;i++)document.getElementById('c'+i).value='2';document.getElementById('c1').value='na';calc();"],
  "expect": ["18 / 18", "不适用（不计分）"],
  "ref": "不适用项从分母扣除：一项 N/A 后满分 18，应输出 18/18。"
},
{
  "slug": "project/checker-training-hr-1",
  "inputs": {"h2": "0"},
  "expect": ["尚未完成检查"],
  "ref": "HSE 默认未检查：只设置关键项 0 分时其余项为空，必须提示未完成而不是直接一票否决。"
},
{
  "slug": "project/checker-training-hr-1",
  "clicks": ["for(var i=1;i<=10;i++)document.getElementById('h'+i).value='2';document.getElementById('h2').value='0';calc();"],
  "expect": ["不合格", "触发一票否决规则"],
  "ref": "HSE 一票否决：其余 9 项满分、关键项第 2 项 0 分，最终评级必须不合格。"
},
{
  "slug": "project/checker-training-hr-1",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/project/checker-training-hr-1.html','utf8');var ok=h.indexOf('if(snap.naCount===0&&!snap.veto.length&&')>=0;document.getElementById('res').innerHTML=(ok?'NOVBAR':'VBAR');"],
  "expect": ["NOVBAR"],
  "ref": "否决时隐藏参考标尺：触发一票否决后不再渲染只按总分显示“优秀”的参考条，避免同屏矛盾。"
},
{
  "slug": "project/checker-training-hr-1",
  "clicks": ["for(var i=1;i<=10;i++)document.getElementById('h'+i).value='2';document.getElementById('h10').value='0';calc();"],
  "expect": ["HSE实施优秀（90%）"],
  "ref": "非关键项不回归：第 10 项 0 分、其余满分，90% 仍评优秀，不得误触发一票否决。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["calcEVM();"],
  "expect": ["状态日已过 30 天", "剩余计划 60 天"],
  "ref": "完工日期以状态日期为基准：默认 30 天前开工、90 天计划，应显示已过 30 天、剩余 60 天，不再从今天叠加整个总工期。"
},
{ slug:"project/manager-cost", inputs:{}, clicks:["updatePeriod(0,'ev','0');updatePeriod(1,'ev','0');updatePeriod(2,'ev','0');calcEVM();"], expect:["EV 为 0，CPI=0","预计完工总成本：不可用","预计完工日期：不可用（EV 为 0，SPI=0"], ref:"EV=0、AC>0 时 CPI=0 不是未定义；EAC 不可计算，且 SPI=0 不能预测剩余工期，也不能报 PV=0。" },
{
  "slug": "project/manager-cost",
  "clicks": ["updatePeriod(0,'ac','0');updatePeriod(1,'ac','0');updatePeriod(2,'ac','0');"],
  "expect": ["预计完工总成本：不可用", "CPI 无定义"],
  "ref": "AC 为零时 CPI/EAC/ETC/VAC 必须不可用，不得把 EAC 回退为 BAC 或输出伪预测。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["updatePeriod(0,'pv','');"],
  "expect": ["第1期 PV 须填写非负数"],
  "ref": "周期空值拦截：直接清空第一期 PV 后必须报第 1 期 PV 缺失，不得沿用上一次有效数值继续计算。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/project/manager-cost.html','utf8');var ok=h.indexOf('累计 PV')>=0&&h.indexOf('累计 EV')>=0&&h.indexOf('累计 AC')>=0&&h.indexOf('剩余预测天数')>=0&&h.indexOf('汇总')>=0&&h.indexOf('成本偏差 CV')>=0;document.getElementById('kpiGrid').innerHTML=(ok?'EVMHEAD OK':'BAD');"],
  "expect": ["已过 60 天", "总工期 93 天"],
  "ref": "状态日期口径：开始 2026-01-01、状态 2026-03-02 为 60 天，剩余 30 天按 SPI 0.92 推 33 天，预测总工期 93 天（默认计划 90 天）。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/project/manager-cost.html','utf8');var ok=h.indexOf('累计 PV')>=0&&h.indexOf('累计 EV')>=0&&h.indexOf('累计 AC')>=0&&h.indexOf('剩余预测天数')>=0&&h.indexOf('汇总')>=0&&h.indexOf('成本偏差 CV')>=0;document.getElementById('kpiGrid').innerHTML=(ok?'EVMHEAD OK':'BAD');"],
  "expect": ["EVMHEAD OK"],
  "ref": "中文 CSV 表头：导出按页面语言生成中文表头、剩余预测天数与汇总行，旧版固定 Period/Cum PV/Summary。"
},
{
  "slug": "project/analysis-28",
  "clicks": ["document.getElementById('sn0').value='';syncSh();calc();var c=document.getElementById('anChart').innerHTML.trim();document.getElementById('res').innerHTML=(c===''?'CHART-CLEARED':'CHART-DRAWN');"],
  "expect": ["CHART-CLEARED"],
  "ref": "空名称阻止出图：名称为空时旧图必须清除，包装层不得再用 S1 兜底继续绘制矩阵图。"
},
{
  "slug": "project/analysis-28",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/project/analysis-28.html','utf8');var ok=h.indexOf('<button type=\"button\" class=\"sh-del\"')>=0&&h.indexOf('role=\"group\"')>=0&&h.indexOf('powAria')>=0&&h.indexOf('intAria')>=0&&h.indexOf('delAria')>=0;document.getElementById('res').textContent=ok?'A11Y-OK':'A11Y-BAD';"],
  "expect": ["A11Y-OK"],
  "ref": "干系人行控件可访问性：删除项必须是原生 button 且带含干系人序号/名称的 aria-label，权力/利益下拉必须有关联可访问名称。"
},
{
  "slug": "project/analysis-28",
  "inputs": {"sn0":"审计调查组","sp0":"4","si0":"4"},
  "clicks": ["calc();"],
  "expect": ["审计调查组", "重点管理"],
  "ref": "有效态回归：自定义高权高利干系人必须正常分级入表，图表与结论不被空态守卫拦截。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["updatePeriod(0,'name','里程碑一期');calcEVM();"],
  "expect": ["里程碑一期"],
  "ref": "周期改名同步：修改周期名称后汇总表/图表必须使用新名称，不得残留旧名。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["delPeriod(2);var html=document.getElementById('evTableBody').innerHTML;document.getElementById('kpiGrid').textContent='ROWS='+periods.length+' '+(html.indexOf('第3期')<0?'NO-OLD-PERIOD':'HAS-OLD-PERIOD');"],
  "expect": ["ROWS=2", "NO-OLD-PERIOD"],
  "ref": "删周期同步：删除第 3 期后明细表必须只剩两期，旧周期数据不得残留在汇总/图表快照。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["document.getElementById('startDate').value='2026-01-01';document.getElementById('statusDate').value='2026-04-01';periods.forEach(function(p){p.pv=100;p.ev=100;p.ac=100;});calcEVM();"],
  "expect": ["计划工期已到或已过"],
  "ref": "预测原因区分：状态日已超过计划工期、剩余计划 0 天且 SPI=1 时，不得误报 EV=0/SPI=0，应说明计划期限已到或已过。"
},
{
  "slug": "project/manager-cost",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/project/manager-cost.html','utf8');var ok=h.indexOf('<button type=\"button\" class=\"del-btn\"')>=0&&h.indexOf('delAria')>=0&&h.indexOf('删除周期')>=0;document.getElementById('kpiGrid').textContent=ok?'DELBTN-OK':'DELBTN-BAD';"],
  "expect": ["DELBTN-OK"],
  "ref": "周期删除键盘语义：删除入口必须是原生 button（可 Tab 聚焦、Enter/空格触发），aria-label 含周期序号/名称。"
},
{
  "slug": "project/checker-training-hr-1",
  "clicks": ["for(var i=1;i<=10;i++)document.getElementById('h'+i).value='2';document.getElementById('checkNote').value='现场照片 A-12';document.getElementById('checkOwner').value='李工/HSE';calc();var __rows=[];globalThis.TBKit={util:{isEn:function(){return false;},exportCsv:function(n,r){__rows=r;}}};__checker_training_hr_1Export();var flat=__rows.map(function(r){return r.join('|');}).join('||');document.getElementById('res').innerHTML=(flat.indexOf('优秀')>=0&&flat.indexOf('A-12')>=0&&flat.indexOf('李工/HSE')>=0&&flat.indexOf('自评限制')>=0?'CSV-FULL':'CSV-MISSING');try{delete globalThis.TBKit;}catch(e){}"],
  "expect": ["CSV-FULL"],
  "ref": "HSE 导出完整快照：CSV 必须包含得分/达标率/最终评级/备注/责任人/自评限制，不能只从 DOM 表格反推丢失结论字段。"
},
{
  "slug": "project/checker-training-hr-1",
  "clicks": ["for(var i=1;i<=10;i++)document.getElementById('h'+i).value='2';calc();document.getElementById('checkNote').value='备注同步探针 77';document.getElementById('checkNote').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('checkOwner').value='责任人探针 88';document.getElementById('checkOwner').dispatchEvent(new Event('input',{bubbles:true}));"],
  "expect": ["备注同步探针 77", "责任人探针 88"],
  "ref": "备注/责任人编辑同步：评估后修改备注或责任人，界面结果必须即时更新，不得保留上一次评估的旧文案。"
},
{"slug":"project/manager-cost","clicks":["var C=[];var oc=window.confirm;window.confirm=function(m){C.push(String(m));return false;};try{document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};resetAll();}catch(e){C.push('ERR:'+e.message);}finally{window.confirm=oc;}var ok=C[0]==='Reset all data?';document.getElementById('__tbProbe').textContent='PMC '+(ok?'OK':'BAD '+JSON.stringify(C));"],"expect":["PMC OK"],"ref":"第220批：英文态项目挣值重置数据确认英文；__pmcT。"}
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
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match") + "  [" + (c.ref || "") + "]");
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== project calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
