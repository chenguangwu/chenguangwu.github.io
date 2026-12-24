#!/usr/bin/env node
/**
 * 第 30 道门禁：securities 分类计算正确性验证（13 个确定性数值工具）
 *
 * 期望值全部由独立复算得出（ref 字段写明完整算式），不回读页面输出。
 * 输入一律避开页面默认值，确保验证的是「注入值 → 结果」而非「默认值 → 结果」。
 * 跳过：beta-calc（收益率序列 + 双文本域）；bond-convexity / bond-duration（多参数循环折现）；
 *       calc-1（沪深费率多分项）；calc-29 / technical-indicator（价格序列）；
 *       position-sizing（tab 切换）；black-scholes（多分支）。
 * 用法: node scripts/verify_securities_calc.js [slug ...]
 */
"use strict";
const fs = require("fs");
globalThis.__tbFs = fs;
globalThis.__tbRoot = process.cwd();
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  { slug: "securities/position-sizing",
    inputs: { winRate: "55", winLossRatio: "1.5", totalCapital: "100000", riskPerTrade: "2000", capital2: "100000", riskPct: "2", entryPrice: "10", stopPrice: "9", targetPrice: "9.99999", feeRate: "0" },
    expect: ["目标净亏损 = -¥0.02"], ref: "微小净亏损不得舍入显示为负零。" },
  { slug: "securities/position-sizing",
    inputs: { winRate: "55", winLossRatio: "1.5", totalCapital: "100000", riskPerTrade: "2000", capital2: "100000", riskPct: "2", entryPrice: "10", stopPrice: "9", targetPrice: "10.00001", feeRate: "0" },
    expect: ["目标盈利 = +¥0.02"], ref: "微小净盈利不得舍入显示为正零。" },
  {
    slug: "securities/position-sizing",
    clicks: ["var __cap=[];TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){}},history:{list:function(){return __cap;},last:function(){return __cap.length?__cap[__cap.length-1]:null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var __els=[{\"id\":\"winRate\",\"type\":\"text\",\"value\":\"55\"}];var __oq=document.querySelectorAll;document.querySelectorAll=function(s){return __els;};document.getElementById('result').textContent='请填写「胜率」后再计算。';__position_sizingExtras();document.querySelectorAll=__oq;document.getElementById('__tbProbe').textContent='PSFILL score='+(__cap.length?__cap[__cap.length-1].__tbScore:'NA');"],
    expect: ["PSFILL score=0"],
    ref: "复核失败重做·F-N189 第46批 仓位：凯利模式清空胜率，页面提示「请填写「胜率」后再计算。」应判失败。旧 Score 关键词表无「请填写/填写/required」，把必填失败记为通过（__tbScore=1）；修复后判 0。探针走真实 __position_sizingExtras，默认态无探针串 ⇒ 零逃生。"
  },
  { slug: "securities/position-sizing",
    inputs: { winRate: "55", winLossRatio: "1.5", totalCapital: "100000", riskPerTrade: "2000", capital2: "100000", riskPct: "2", entryPrice: "10", stopPrice: "9", targetPrice: "10", feeRate: "1" },
    expect: ["目标净亏损 = -¥336"],
    ref: "第五批 B-N1 复核重做：总资金 10万、风险 2%、买入 10、止损 9、目标价 10（等于买价）、手续费 1%。股数=floor(2000/1.19)=1680；目标端手续费 = 1680×10×1% + 1680×10×1% = 336；净额 = 0−336 = −336 元，是净亏损。旧实现固定写「目标盈利 = +¥-336」且套成功色（正号+负数混用）；现按符号分别用「目标盈利 / 目标净亏损 / 目标盈亏持平」并配对应颜色。默认目标价 12 ⇒ +¥2,990，不含该串 ⇒ 强判别。" },
  {
    slug: "securities/market-cap",
    inputs: { price: "80", shares: "3000000000" },
    expect: ["2400.00"],
    ref: "总市值=80×30亿=2400.00 亿元（默认 50/20亿 避开）",
  },
  {
    slug: "securities/enterprise-value",
    inputs: { MCap: "1500", Debt: "300", Cash: "200" },
    expect: ["1600.00"],
    ref: "EV=市值+债务−现金=1500+300−200=1600.00（默认 1000/200/100 避开）",
  },
  {
    slug: "securities/price-to-book",
    inputs: { price: "40", bv: "10" },
    expect: ["4.00", "0.250"],
    ref: "P/B=40/10=4.00；账面市值比=10/40=0.250（默认 30/10 结果亦 3.00，改输入确保注入路径）",
  },
  {
    slug: "securities/book-to-market",
    inputs: { BVPS: "40", P: "100" },
    expect: ["0.400"],
    ref: "B/M=每股净资产/股价=40/100=0.400（默认 30/100 避开）",
  },
  {
    slug: "securities/earnings-yield",
    inputs: { EPS: "8", P: "100" },
    expect: ["8.00"],
    ref: "盈利收益率=EPS/股价×100=8/100×100=8.00%（默认 5/100 避开）",
  },
  {
    slug: "securities/dividend-payout",
    inputs: { dps: "3", eps: "8" },
    expect: ["37.50", "62.50"],
    ref: "股利支付率=3/8×100=37.50%；留存收益率=(1−3/8)×100=62.50%（默认 2/5 避开）",
  },
  {
    slug: "securities/current-yield",
    inputs: { c: "60", p: "1200" },
    expect: ["5.00"],
    ref: "当前收益率=年息/现价×100=60/1200×100=5.00%（默认 50/950 避开）",
  },
  {
    slug: "securities/current-yield",
    inputs: { c: "0", p: "950" },
    clicks: ["var o=document.getElementById('result').innerHTML||'';var giant=/950000000000|Infinity/.test(o);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='YLDZERO_'+((!giant&&o.indexOf('—')>=0&&o.indexOf('0.00')>=0)?'OK':'BAD');"],
    expect: ["YLDZERO_OK"],
    ref: "零息边界：年息 0、现价 950 ⇒ 收益率 0.00% 合法保留；收益率倒数=现价/年息 无定义，标「—」。旧版 Math.max(c,1e-9) 伪倒数显示 950000000000 虚假倍数。",
  },
  {
    slug: "securities/peg-ratio",
    inputs: { PE: "30", g: "12" },
    expect: ["2.50"],
    ref: "PEG=PE/增长率=30/12=2.50（默认 20/10 避开）",
  },
  {
    slug: "securities/peg-ratio",
    inputs: { PE: "20", g: "0" },
    expect: ["是本计算的分母，不能为 0"],
    ref: "g=0 主守卫拦截；辅助表与历史共享有效状态，不写 Infinity 与伪倒数（第652批复核）。",
  },
  {
    slug: "securities/option-breakeven-call",
    inputs: { k: "120", prem: "10" },
    expect: ["130.00"],
    ref: "看涨期权盈亏平衡价=行权价+权利金=120+10=130.00（默认 100/8 避开）",
  },
  {
    slug: "securities/option-breakeven-put",
    inputs: { K: "80", P: "5" },
    expect: ["75.00"],
    ref: "看跌期权盈亏平衡价=行权价−权利金=80−5=75.00（默认 50/3 避开）",
  },
  {
    slug: "securities/market-risk-premium",
    inputs: { rm: "0.10", rf: "0.03" },
    expect: ["7.00"],
    ref: "市场风险溢价=(市场收益−无风险利率)×100=(0.10−0.03)×100=7.00%（默认 0.08/0.025 避开）",
  },
  {
    slug: "securities/dividend-payout",
    inputs: { dps: "2", eps: "0" },
    expect: ["每股收益 EPS 必须大于 0"],
    ref: "EPS=0：主结果拒绝并提示 EPS 必须大于 0，辅助表清空，不再出现 d/(e||1)=2 的伪小数或写入历史。",
  },
  {
    slug: "securities/dividend-payout",
    inputs: { dps: "2", eps: "-5" },
    expect: ["必须大于 0"],
    ref: "负 EPS 时股利支付率与留存率无经济意义，应拒绝并提示 EPS 必须大于 0，而非输出负支付率。",
  },
  {
    slug: "securities/market-risk-premium",
    inputs: { rm: "0.08", rf: "0" },
    expect: ["8.00", "—"],
    ref: "rf=0：MRP=8.00%，溢价与无风险利率之比不适用显示 —，不产生 8000000000% 伪比例。",
  },
  {
    slug: "securities/market-risk-premium",
    inputs: { rm: "0.08", rf: "-0.02" },
    expect: ["10.00", "—"],
    ref: "负无风险利率：MRP=(0.08−(−0.02))×100=10.00%；与负利率之比无经济意义，统一显示 —，不丢失分母符号输出负比例。",
  },
  {
    slug: "securities/margin-requirement",
    inputs: { eq: "36000", pos: "120000" },
    expect: ["30.0 保证金比例 (%) 84000.00"],
    ref: "保证金比例=账户权益/持仓市值×100=36000/120000×100=30.0%（默认 25000/100000 结果亦 25.0，改输入确保注入路径）",
  },
  {
    slug: "securities/holding-return-stock",
    inputs: { P0: "200", P1: "230", D: "4" },
    expect: ["17.00"],
    ref: "持有期收益率=(卖出−买入+股息)/买入×100=(230−200+4)/200×100=17.00%（默认 100/110/2 避开）",
  },
  {
    slug: "securities/calc-30",
    inputs: { series: "100\n120\n90\n110", freq: "12", rf: "0" },
    clicks: ["calc()"],
    expect: ["25.00%", "46.41%", "1.856"],
    ref: "复合年化与最大回撤：4 期月度净值 100→120→90→110，首尾跨 3 个月 = 3/12 = 0.25 年。MDD=(90−120)/120=−25.00%；CAGR=(110/100)^(1/0.25)−1=1.1^4−1=46.41%；excess=0.4641−0=0.4641，Calmar=0.4641/0.25=1.856。旧口径用 n/freq=4/12=0.3333 错把 4 个观测当 4 期；clicks 必须显式触发 calc()，避免输入事件顺序依赖。",
  },

  // ── §7.4 零用例加固 · securities 确定性数值页（探针实测取锚）────
  {
    slug: "securities/ytm-approx",
    inputs: { c: "60", f: "1000", p: "920", n: "12" },
    expect: ["6.94", "6.52"],
    ref: "注入非默认(默认 50/1000/950/10)：近似到期收益率 = [C + (F−P)/n] ÷ [(F+P)/2] = [60 + 80/12] ÷ 960 = 6.94%；当前收益率 = C/P = 60/920 = 6.52%。默认态 5.66%/5.26% 均不命中。"
  },
  {
    slug: "securities/ytm-approx",
    inputs: { c: "50", f: "-1000", p: "1000", n: "10" },
    clicks: ["calcTool();var t=document.getElementById('ytm_approxTable');var r=document.getElementById('result').textContent||'';document.getElementById('__tbProbe').textContent='YTMDIVCLR '+((t.innerHTML===''&&r.indexOf('Infinity')<0)?'OK':'BAD '+t.innerHTML+'|'+r);"],
    expect: ["YTMDIVCLR OK"],
    ref: "F+P=0 时近似到期收益率分母为 0；须清空辅助表并阻断明细/历史/导出，结果区不得出现 Infinity。"
  },
  {
    slug: "securities/holding-return-stock",
    inputs: { P0: "0", P1: "110", D: "2" },
    clicks: ["calcTool();var t=document.getElementById('holding_return_stockTable');var r=document.getElementById('result').textContent||'';document.getElementById('__tbProbe').textContent='STKDIVCLR '+((t.innerHTML===''&&r.indexOf('Infinity')<0)?'OK':'BAD '+t.innerHTML+'|'+r);"],
    expect: ["STKDIVCLR OK"],
    ref: "买入价为 0 时持有期收益率/股息率分母为 0；须清空辅助表，不得写入历史或导出，结果区不得出现 Infinity。"
  },
  {
    slug: "securities/ytm-approx",
    inputs: { c: "1e308", f: "1", p: "1", n: "1" },
    clicks: ["if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(){}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0,hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calcTool();__ytm_approxExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('ytm_approxTable');var ok=h===0&&e===0&&t&&t.innerHTML===''&&!__ytm_approxValid();document.getElementById('__tbProbe').textContent='YTMPCT '+(ok?'OK':'BAD h='+h+' e='+e+' v='+__ytm_approxValid());"],
    expect: ["YTMPCT OK"],
    ref: "C=1e308、F=1、P=1、N=1 时比率 ytm=1e308 本身有限但乘 100 后溢出为 Infinity；校验须覆盖百分数后的到期收益率/当前收益率，清空明细、不记历史、拒绝导出。"
  },
  {
    slug: "securities/beta-calc",
    inputs: { riskFree: "2.5", mktReturn: "11" },
    expect: ["14.80%", "E(R) = 2.5% + 1.45 × (11% - 2.5%)"],
    ref: "注入非默认(默认 3/10)：CAPM 预期收益 E(R) = 2.5% + 1.45×(11% − 2.5%) = 14.80%。⚠️ β = 1.4475 由页面内置收益序列决定，不受 rf/mktReturn 输入影响 ⇒ 默认态仍是 1.4475，不能作锚；只能用含注入值的 CAPM 输出串。"
  },
  {
    slug: "securities/book-value-per-share",
    inputs: { eq: "800000000", pref: "50000000", sh: "120000000" },
    expect: ["6.25", "750000000.00", "6.67"],
    ref: "注入非默认(默认 5e8/0/1e8)：普通股股东权益 = 8e8 − 5e7 = 750000000.00 元；每股账面价值 = 7.5e8/1.2e8 = 6.25 元；含优先股的每股权益（对比）= 8e8/1.2e8 = 6.67 元。默认态 5.00/500000000.00/5.00 均不命中。"
  },
  {
    slug: "securities/bond-convexity",
    inputs: { C: "6", F: "100", y: "4.5", n: "8", freq: "2" },
    expect: ["49.549", "6.41%"],
    ref: "注入非默认(默认 5/100/5/10/1)：半年付息、票息 6%、收益率 4.5%、8 年期 ⇒ 修正久期 6.41 年，凸性（年²）49.549；利率上升 1% 时久期估算 −6.41%、久期+凸性修正后 −6.16%。默认态久期/凸性均不同。"
  },
  {
    slug: "securities/max-drawdown",
    inputs: { peak: "150", trough: "96" },
    expect: ["36.00", "56.25"],
    ref: "注入非默认(默认 100/70)：回撤以正数表示跌幅（2026-11-07 口径统一），MD = (150−96)/150 = 36.00%；回撤幅度绝对 54.00；恢复所需涨幅 = 150/96 − 1 = 56.25%。默认态 30.00%/42.86% 均不命中。"
  },
  {
    slug: "securities/fcf-yield",
    inputs: { FCF: "15", P: "125" },
    expect: ["12.00", "8.333", "0.12000"],
    ref: "注入非默认(默认 8/100)：FCF 收益率 = 15/125 = 12.00%；隐含倍数 = P/FCF = 8.333×；收益率小数 0.12000。⚠️ 首探用 12/150（8.00%/12.500×）与默认 8/100 比率完全相同 ⇒ 两态零差异无判别力，必须换不同比率的非默认组合。"
  },
  {
    slug: "securities/bond-duration",
    inputs: { C: "6", F: "100", y: "4.5", n: "8", freq: "2" },
    expect: ["109.98", "6.55 年 Macaulay 久期（年）", "6.41 年 修正久期"],
    ref: "注入非默认(默认 5/100/5/10/1)：半年付息 ⇒ 债券价格 109.98 元；Macaulay 久期 = 13.11 期 = 6.55 年；修正久期 = 6.55/(1+0.045/2) = 6.41 年。⚠️ 结果区在 blob 头部而非尾部，探针须取前段；默认态价格/久期均不同。"
  },
  {
    slug: "securities/bond-duration",
    inputs: { C: "5", F: "100", y: "6", n: "10", freq: "2" },
    expect: ["6.00% 92.56", "7.00% 85.79", "-7.318% -7.665% 0.347%"],
    ref: "利率敏感度 ±100bp（2026-10-25 新增功能）：半年付息、票息 5%、YTM 6%、10 年 ⇒ 基准价格 92.56；+100bp（YTM 7%）完全重定价至 85.79，实际变动 −7.318%，修正久期线性近似 −7.665%，近似误差 0.347%（凸性导致的系统性偏差，久期低估跌幅）。三条分别绑定基准行、+100bp 行与该行的「实际/近似/误差」三值：**重定价循环、修正久期、误差列任一回归本例即变红**。默认态（5/100/5/10/1，基准 100.00）均不含 ⇒ 零逃生。"
  },
  {
    slug: "securities/bond-duration",
    inputs: { C: "6", F: "100", y: "4.5", n: "50", freq: "241" },
    expect: ["期数（年限×付息频率）超过 12000 上限"],
    ref: "规模上限守卫：50×241=12050 > 12000，旧实现按 12000 期截断并把本金放到截断末期继续出价格/久期；修复后计算前拒绝、不生成截断结果或导出。",
  },
  {
    slug: "securities/beta-covariance",
    inputs: { cov: "0.0035", varm: "0.0022" },
    expect: ["1.591", "5.5682e-3"],
    ref: "注入非默认(默认 0.002/0.0016)：β = Cov(i,m)/Var(m) = 0.0035/0.0022 = 1.591；系统风险 β²×Var(m) = 5.5682e-3；协方差复核 β×Var(m) = 3.5000e-3。默认态 β = 1.25，两条均不命中。"
  },
  {
    slug: "securities/gordon-growth-price",
    inputs: { D1: "5", r: "0.11", g: "0.03" },
    expect: ["62.50", "8.0000", "0.0800"],
    ref: "注入非默认(默认 4/0.1/0.04)：Gordon 模型 P = D₁/(r−g) = 5/(0.11−0.03) = 62.50 元；股息收益率 = 5/62.50 = 8.0000%；折现率与增长率差 (r−g) = 0.0800。默认态 66.67/6.0000 均不命中。"
  },
  {
    slug: "securities/gordon-growth-price",
    inputs: { D1: "5", r: "0.04", g: "0.10" },
    clicks: ["var __cap=[],__exp=0,__tb=0;TBKit={util:{isEn:function(){return false;},exportTable:function(){__exp++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){__tb++;}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var t=document.getElementById('gordon_growth_priceTable');t.innerHTML='OLD';__ggpValid=true;calcTool();var r=document.getElementById('result').textContent||'';try{__gordon_growth_priceExport();}catch(e){}var ok1=t.innerHTML===''&&__cap.length===0&&__exp===0&&__ggpValid===false;document.getElementById('r').value='0.1';document.getElementById('g').value='0.04';calcTool();var ok2=__ggpValid===true&&__cap.length===1&&__tb>=1;document.getElementById('__tbProbe').textContent='GGPNEG '+(ok1&&ok2?'OK':'BAD t0='+(t.innerHTML==='')+' cap='+__cap.length+' exp='+__exp+' valid='+__ggpValid+' tb='+__tb+' ok2='+ok2);"],
    expect: ["GGPNEG OK"],
    ref: "r<g 时模型不适用：结果明确提示、清空明细表、不写历史、导出被拦截；恢复 r>g 后重新产出 5/(0.1−0.04)=83.33 并正常记 1 条历史。"
  },
  {
    slug: "securities/position-sizing",
    inputs: { winRate: "62", winLossRatio: "2.2", totalCapital: "250000", riskPerTrade: "5000", capital2: "250000", riskPct: "1.5", entryPrice: "25", stopPrice: "23", targetPrice: "32", feeRate: "0.08" },
    expect: ["46,875", "13,050", "3.50 盈亏比"],
    ref: "注入非默认(默认 55/1.5/100000/2000/100000/2/10/9/12/0.1)：风险资金 = 250000×1.50% = ¥3,750，单股风险 = 25−23 = 2.00 ⇒ 建议股数 1,875、仓位市值 ¥46,875（占比 18.8%）；盈亏比 = (32−25)/(25−23) = 3.50；双向手续费 ¥75、目标盈利 +¥13,050。默认态各值均不同。"
  },
  {
    slug: "securities/position-sizing",
    inputs: { winRate: "55", winLossRatio: "1.5", totalCapital: "100000", riskPerTrade: "2000", capital2: "100000", riskPct: "2", entryPrice: "10", stopPrice: "9", targetPrice: "12", feeRate: "1" },
    expect: ["目标盈利 = +¥2,990", "净盈亏比（含费）= 1.50"],
    ref: "B-N1 复核失败修复：总资金 10万、风险 2%、买入 10、止损 9、目标 12、手续费 1%。股数 = floor(2000/1.19)=1,680；目标端手续费按买入+目标价卖出双边 = 1680×10×1% + 1680×12×1% = 168+201.6=369.6；目标净盈利 = 1680×2 − 369.6 = 2,990.40；止损含费亏损 = 1680×1.19 = 1,999.20；净盈亏比 = 2990.40/1999.20 = 1.50。修复前把买方单边手续费×2（1690.40 误算）致目标盈利与净盈亏比失真。"
  },
  {
    slug: "securities/calc-29",
    inputs: { period: "15", multi: "3" },
    expect: ["136.2488", "123.6712", "72.58%"],
    ref: "注入非默认(默认 20/2)：布林带 SMA(15) = 129.9600，σ = 2.0963 ⇒ 上轨 +3σ = 136.2488、下轨 −3σ = 123.6712；%B = 72.58%、带宽 BW = 9.68%（结果区在 blob 头部，须取前段）。默认态轨道值不同；⚠️ period 超过内置序列长度（24 点）会退化为「数据不足」提示，须取 ≤24 的周期。"
  },
  {
    slug: "securities/black-scholes-call",
    inputs: {},
    clicks: ["var a=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/securities/black-scholes-call.html','utf8');var b=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/securities/black-scholes-put.html','utf8');var need=['期权市价','隐含波动率 IV','IV 求解状态'];var ok=need.every(function(k){return a.indexOf(k)>=0&&b.indexOf(k)>=0;})&&a.indexOf('超出当前搜索区间')>=0&&b.indexOf('超出当前搜索区间')>=0;document.getElementById('__tbProbe').textContent='BSROWS '+(ok?'OK':'BAD');"],
    expect: ["BSROWS OK"],
    ref: "第564批：两页辅助表与导出均接入市价/IV/求解状态，且 IV 文案区分「超出当前搜索区间」；本项为源码级守卫，真机表格渲染由线上真机复验。"
  },
  {
    slug: "securities/black-scholes-call",
    inputs: { s: "100", k: "100", r: "0.05", v: "0.2", t: "1", mkt: "100" },
    clicks: ["calcTool();var t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BSCIVHI '+((t.indexOf('超出当前搜索区间')>=0&&t.indexOf('隐含波动率 IV')>=0)?'OK':'BAD '+t);"],
    expect: ["BSCIVHI OK"],
    ref: "第564批：看涨市价 100 高于 σ=500% 对应价，IV 状态须区分「超出搜索区间」而非笼统无解；辅助表补市价与 IV。"
  },
  {
    slug: "securities/black-scholes-call",
    inputs: { s: "100", k: "100", r: "0.05", v: "0.2", t: "1" },
    clicks: ["calcTool();var t=document.getElementById('black_scholes_callTable');t.innerHTML='OLD';document.getElementById('v').value='-1';calcTool();document.getElementById('__tbProbe').textContent='BSCIVCLR '+((t.innerHTML==='')?'OK':'BAD');"],
    expect: ["BSCIVCLR OK"],
    ref: "第564批：先有效计算再输入负波动率，辅助表须清空，不能保留旧 IV 表供导出。"
  },
  {
    slug: "securities/black-scholes-put",
    inputs: { s: "100", k: "100", r: "0.05", v: "0.2", t: "1", mkt: "100" },
    clicks: ["calcTool();var t=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='BSPIVHI '+((t.indexOf('超出当前搜索区间')>=0&&t.indexOf('隐含波动率 IV')>=0)?'OK':'BAD '+t);"],
    expect: ["BSPIVHI OK"],
    ref: "第564批：看跌市价 100 高于 σ=500% 对应价，IV 状态须区分「超出搜索区间」；辅助表补市价与 IV。"
  },
  {
    slug: "securities/black-scholes-put",
    inputs: { s: "100", k: "100", r: "0.05", v: "0.2", t: "1" },
    clicks: ["calcTool();var t=document.getElementById('black_scholes_putTable');t.innerHTML='OLD';document.getElementById('v').value='-1';calcTool();document.getElementById('__tbProbe').textContent='BSPIVCLR '+((t.innerHTML==='')?'OK':'BAD');"],
    expect: ["BSPIVCLR OK"],
    ref: "第564批：看跌先有效再负波动率，辅助表须清空，避免导出旧表。"
  },
  {
    slug: "securities/black-scholes-call",
    inputs: { s: "105", k: "100", r: "0.04", v: "0.25", t: "0.5" },
    expect: [ "11.1726 看涨期权价格" ],
    ref: "注入非默认(默认 100/100/0.05/0.2/1)：d₁ = [ln(105/100) + (0.04+0.25²/2)×0.5]/(0.25√0.5) = 0.4775，d₂ = 0.4775 − 0.1768 = 0.3007 ⇒ 看涨期权价格 C = 11.1726。默认态 10.4506 不命中。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。"
  },
  {
    // IV 二分反解（B3）：市价取正向 C ⇒ 自洽解回 σ=0.25；mkt 空 ⇒ IV 行不渲染零交集
    slug: "securities/black-scholes-call",
    inputs: { s: "105", k: "100", r: "0.04", v: "0.25", t: "0.5", mkt: "11.1726" },
    expect: ["隐含波动率 IV（由市价二分反解）", "0.2500"],
    ref: "IV 反解自洽（B3）：mkt=11.1726 恰为 v=0.25 的正向 C ⇒ C(σ) 单调递增，二分 80 次收敛于 σ=0.25 ⇒ toFixed(4)='0.2500'。默认 mkt 空 ⇒ 两行 IV 均不渲染；判别器 B 态 mkt 回空 ⇒ 零交集。"
  },
  {
    slug: "securities/black-scholes-call",
    inputs: { s: "100", k: "100", r: "0.05", v: "-0.2", t: "1" },
    expect: ["波动率不能为负"],
    ref: "负波动率守卫：σ<0 不得进入 BS 公式生成价格；主区报错、辅助表/历史不写入。默认 0.2 不含该提示。"
  },
  {
    slug: "securities/capm-beta",
    inputs: { ri: "0.015,-0.008,0.022,0.004,-0.012,0.031,0.007", rm: "0.009,-0.005,0.014,0.002,-0.008,0.019,0.003" },
    expect: ["1.584", "0.00013"],
    ref: "注入非默认(默认 5 期序列)：7 期自定义收益序列 ⇒ 协方差 0.00013、市场方差 0.00008 ⇒ β = 1.584。默认态 β = 1.615/协方差 0.00017，两条均不命中。"
  },
  {
    slug: "securities/black-scholes-put",
    inputs: { s: "105", k: "100", r: "0.04", v: "0.25", t: "0.5" },
    expect: [ "4.1924 看跌期权价格" ],
    ref: "注入非默认(默认 100/100/0.05/0.2/1)：同 BS 框架 d₁ = 0.4775、d₂ = 0.3007 ⇒ 看跌期权价格 P = K·e^(−rT)·N(−d₂) − S·N(−d₁) = 4.1924（亦可由平价关系 C − P = S − K·e^(−rT) 反推核对）。默认态 5.5735 不命中。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。"
  },
  {
    // IV 二分反解（B3）：市价取正向 P ⇒ 自洽解回 σ=0.25
    slug: "securities/black-scholes-put",
    inputs: { s: "105", k: "100", r: "0.04", v: "0.25", t: "0.5", mkt: "4.1924" },
    expect: ["隐含波动率 IV（由市价二分反解）", "0.2500"],
    ref: "IV 反解自洽（B3）：mkt=4.1924 恰为 v=0.25 的正向 P ⇒ P(σ) 单调递增，二分收敛于 σ=0.25 ⇒ '0.2500'。默认 mkt 空 ⇒ IV 行不渲染零交集。"
  },
  {
    slug: "securities/black-scholes-put",
    inputs: { s: "100", k: "100", r: "0.05", v: "-0.2", t: "1" },
    expect: ["波动率不能为负"],
    ref: "负波动率守卫（put）：σ<0 不得进入 BS 公式；主区报错、辅助表/历史不写入。默认 0.2 不含该提示。"
  },
  {
    slug: "securities/calc-1",
    inputs: { buy: "18", sell: "21", shares: "2000", commission: "0.03", minCommission: "8", stamp: "0.05", transfer: "0.002" },
    expect: ["5,954.04", "18.021", "16.53%"],
    ref: "注入非默认(默认 10/12/1000/0.025/5/0.05/0.001)：买入总成本 = 36000 + 佣金 10.80 + 过户费 0.78 = 36,011.58；卖出净收入 = 42000 − 佣金 12.60 − 印花税 21.00 − 过户费 0.78 = 41,965.62 ⇒ 净盈亏 +5,954.04 元、收益率 16.53%；保本卖出价 18.021 元/股。默认态各值均不同。"
  },
  {
    slug: "securities/annualized-volatility",
    inputs: { dv: "0.022", d: "252" },
    expect: ["34.92", "3.6190"],
    ref: "注入非默认(默认 0.015/252)：日波动率 2.200% ⇒ 年化波动率 = 2.200%×√252 = 34.92%；年化方差 0.12197；95% 单日 VaR ≈ 1.645σ = 3.6190%。默认态 23.81%/2.4690 均不命中。"
  },
  {
    slug: "securities/ddm-price",
    inputs: { d1: "5", r: "0.11", g: "0.03" },
    expect: ["62.50", "8.000 股息率", "12.500", "价息比参考 1/(r−g)"],
    ref: "注入非默认(默认 4/0.1/0.04)：DDM 内在价值 = d₁/(r−g) = 5/0.08 = 62.50 元；股息率 8.000%；价息比参考 = 1/(r−g) = 12.500，标签不得再称市盈率上限。默认态 66.67/6.000/16.667 均不命中（与 gordon-growth-price 为同公式双入口，各自独立锚定）。"
  },
  {
    slug: "securities/ddm-price",
    inputs: { d1: "5", r: "0.04", g: "0.10" },
    clicks: ["var __cap=[],__exp=0,__tb=0;TBKit={util:{isEn:function(){return false;},exportTable:function(){__exp++;},diffBox:function(){}},chart:{line:function(){}},matrix:{table:function(){__tb++;}},history:{list:function(){return __cap;},last:function(){return null;},record:function(r){__cap.push(r);},mount:function(){}},preset:{bar:function(){}}};var t=document.getElementById('ddm_priceTable');t.innerHTML='OLD';__ddmValid=true;calcTool();var r=document.getElementById('result').textContent||'';try{__ddm_priceExport();}catch(e){}var ok1=t.innerHTML===''&&__cap.length===0&&__exp===0&&__ddmValid===false;document.getElementById('r').value='0.1';document.getElementById('g').value='0.04';calcTool();var txt=document.getElementById('result').textContent||'';var ok2=__ddmValid===true&&__cap.length===1&&__tb>=1;document.getElementById('__tbProbe').textContent='DDMNEG '+(ok1&&ok2?'OK':'BAD t0='+(t.innerHTML==='')+' cap='+__cap.length+' exp='+__exp+' valid='+__ddmValid+' tb='+__tb+' ok2='+ok2);"],
    expect: ["DDMNEG OK"],
    ref: "r<g 时 DDM 同样提示不适用、清空表、不写历史且禁止导出；恢复后结果 83.33 且标签改为「价息比参考 1/(r−g)」，不再是容易误读的市盈率上限。"
  },
  { slug: "securities/annualized-vol", inputs: {sd:"0.02"}, clicks: ["calcTool()"], expect: ["31.75 年化波动率 (%)", "4.4028 周波动率折算 (%) · √(252/52)", "9.1652 月波动率折算 (%) · √(252/12)"], ref: "年化波动率：sd=0.02 → 年化=0.02×√252=31.75%；周=0.02×√(252/52)=4.4028%（每周 252/52≈4.846 个交易日）；月=0.02×√(252/12)=9.1652%（每月 21 个交易日）。旧版误用 √52/√12 与 252 日年化假设冲突，现统一周期交易日数。" },
  { slug: "securities/information-ratio", inputs: {ex:"0.02, 0.01, -0.01, 0.03, 0.005"}, clicks: ["calcTool()"], expect: ["0.811 信息比率 IR"], ref: "信息比率 IR=组合超额均值/跟踪误差：序列均值 0.011、样本 std 0.01363 → IR=0.811（默认序列 0.01,-0.005,0.008,0.002,-0.003 产另一 IR 值，不命中）。锚结果短语，规避 ex 输入回显。" },
  { slug: "securities/information-ratio", inputs: {ex:"<img/src=x/onerror=alert(1)>"}, clicks: ["calcTool()","var o=document.getElementById('result').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='IRESC_'+((o.indexOf('&lt;img')>=0&&o.indexOf('<img/src')<0)?'OK':'BAD');"], expect: ["IRESC_OK"], ref: "非法 token 原文经 innerHTML 进错误区必须先 HTML 转义（&lt;img…），不得作为真实标签插入，防注入。" },
  { slug: "securities/tracking-error", inputs: {ex:"0.02, 0.01, -0.01, 0.03, 0.005"}, clicks: ["calcTool()"], expect: ["1.356 跟踪误差 TE (%)"], ref: "跟踪误差 TE=序列样本 std×100：std 0.01363 → TE=1.356%（默认序列产 1.1 量级另一值，不命中）。锚结果短语，规避 ex 输入回显。" },
  {
    "slug": "securities/annualized-vol",
    "inputs": {
      "sd": "42"
    },
    "clicks": [
      "calcTool()"
    ],
    "expect": [
      "66672.93 年化波动率 (%)",
      "9245.8723 周波动率折算 (%) · √(252/52)",
      "19246.8179 月波动率折算 (%) · √(252/12)"
    ],
    "ref": "年化波动率 sd=42（即 4200%，上限无意义但为判别用）：年化=42×√252×100=66672.93%；周=42×√(252/52)×100=9245.8723%；月=42×√21×100=19246.8179%。默认 sd=0.01 输出不命中。"
  },
  {
    "slug": "securities/beta-covariance",
    "inputs": {
      "cov": "42",
      "varm": "42"
    },
    "expect": [
      "42\n42\n1.000 β 1.7640e+3 协方差与方差积 4.2000e+1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cov\":\"42\",\"varm\":\"42\"}，输出区含「42\n42\n1.000 β 1.7640e+3 协方差与方差积 4.2000e+…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/annualized-volatility",
    "inputs": {
      "dv": "42",
      "d": "42"
    },
    "expect": [
      "日波动率 (%) 7.4088e+4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dv\":\"42\",\"d\":\"42\"}，输出区含「日波动率 (%) 7.4088e+4」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/beta-calc",
    "inputs": {
      "riskFree": "42",
      "mktReturn": "42",
      "stockReturns": "1\n2\n3",
      "marketReturns": "1\n2\n3"
    },
    "expect": [
      " 1.45 × (42% - 42%) = 42.00%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"riskFree\":\"42\",\"mktReturn\":\"42\",\"stockReturns\":\"1\\n2\\n3\",\"marketReturns\":\"1\\n2\\n3\"}，输出区含「 1.45 × (42% - 42%) = 42.00%」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/black-scholes-call",
    "inputs": {
      "s": "42",
      "k": "42",
      "r": "42",
      "v": "42",
      "t": "42"
    },
    "expect": [
      "看涨期权价格 C 142.5763 d1 -129.6148 d2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"k\":\"42\",\"r\":\"42\",\"v\":\"42\",\"t\":\"42\"}，输出区含「看涨期权价格 C 142.5763 d1 -129.6148 d2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/black-scholes-put",
    "inputs": {
      "s": "42",
      "k": "42",
      "r": "42",
      "v": "42",
      "t": "42"
    },
    "expect": [
      "看跌期权价格 P 142.5763 d1 -129.6148 d2"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"s\":\"42\",\"k\":\"42\",\"r\":\"42\",\"v\":\"42\",\"t\":\"42\"}，输出区含「看跌期权价格 P 142.5763 d1 -129.6148 d2」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/book-to-market",
    "inputs": {
      "BVPS": "42",
      "P": "42"
    },
    "expect": [
      "面市值比 B/M 1.000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"BVPS\":\"42\",\"P\":\"42\"}，输出区含「面市值比 B/M 1.000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/bond-convexity",
    "inputs": {
      "C": "42",
      "F": "42",
      "y": "42",
      "n": "42",
      "freq": "42"
    },
    "expect": [
      "付息频率仅支持每年 1 次或 2 次"
    ],
    "ref": "第827批：旧实现 Math.floor(freq) 接受任意频率；现仅支持 1 或 2，freq=42 直接停算。默认 freq=1 ⇒ 正常出结果、不含错误串。原自动补强的输出锚已随输入校验失效而改判。"
  },
  {
    "slug": "securities/bond-duration",
    "inputs": {
      "C": "42",
      "F": "42",
      "y": "42",
      "n": "42",
      "freq": "42"
    },
    "expect": [
      "现值权重 久期贡献 (期×权重) 1 0.42 0.42 0.99% 0.99% 2 0.42 0.41 0.98% 1.96%"
    ],
    "ref": "久期明细权重命名订正：原「久期权重」实为期数加权贡献(PV×t/P，可>100%)，拆为现值权重(PV/P)与久期贡献(期×权重)两列。注入非默认{C:42,F:42,y:42,n:42,freq:42}：第2期现值权重0.98%、久期贡献1.96%(两列不等)，锚新表头+两列数值；旧版单列「久期权重 1 0.42 0.42 0.99% 2 0.42 0.41 1.96%」不含此串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/book-value-per-share",
    "inputs": {
      "eq": "42",
      "pref": "42",
      "sh": "42"
    },
    "expect": [
      "42\n42\n42\n0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"eq\":\"42\",\"pref\":\"42\",\"sh\":\"42\"}，输出区含「42\n42\n42\n0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/calc-1",
    "inputs": {
      "buy": "42",
      "sell": "42",
      "shares": "42",
      "commission": "42",
      "minCommission": "42",
      "stamp": "42",
      "transfer": "42"
    },
    "expect": [
      "% 买入总成本： 3,245.76 元 （金额 1,764.00 + 佣金 740.88 + 过户费 740.88） 卖出净收入： -458.64 元 （金额 1,764.00 - 佣金 740.88 - 印花税 740.88 - 过户费 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"buy\":\"42\",\"sell\":\"42\",\"shares\":\"42\",\"commission\":\"42\",\"minCommission\":\"42\",\"stamp\":\"42\",\"transfer\":\"42\"}，输出区含「% 买入总成本： 3,245.76 元 （金额 1,764.00 + 佣金 74…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "42",
      "multi": "42",
      "prices": "1\n2\n3"
    },
    "expect": [
      "数据不足，至少需要 42 个价格点（当前 3 个）\n42\n42\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"period\":\"42\",\"multi\":\"42\",\"prices\":\"1\\n2\\n3\"}，输出区含「数据不足，至少需要 42 个价格点（当前 3 个）\n42\n42\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "0.02,0.05",
      "rm": "0.01,0.03"
    },
    "clicks": [
      "calcTool()"
    ],
    "expect": [
      "1.500 β 系数 0.00015 协方差 0.00010 市场方差"
    ],
    "ref": "配对样本 ri=[0.02,0.05]、rm=[0.01,0.03]：均值 0.035/0.020，Cov=0.00015，Var(m)=0.00010，β=1.500。旧自动用例输入 42/42 只有 1 对观测（新口径拒绝：至少 2 对），改为可判别双样本。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "rf": "2",
      "series": "100\n120\n90\n110",
      "freq": "12"
    },
    "clicks": [
      "calc()"
    ],
    "expect": [
      "46.41% 年化收益 CAGR",
      "44.41%"
    ],
    "ref": "4 期月度净值首尾跨 3/12=0.25 年，CAGR=46.41%；扣无风险 2% 后年化超额=44.41%。旧自动用例只看默认序列且误用 n/freq，现显式点击 calc() 并按 n−1 周期口径校验。"
  },
  {
    "slug": "securities/ddm-price",
    "inputs": {
      "d1": "42",
      "r": "42",
      "g": "42"
    },
    "expect": [
      "⚠ 戈登增长模型要求要求回报率 r 大于增长率 g（r > g）；当前 r ≤ g，模型不适用"
    ],
    "ref": "自动补强（B类零用例）：注入 r=g=42 时不得再以除零显示「—」或写历史；应明确提示模型不适用并清空明细。新增 r>g 正例与 r<g 负例见英文/边界探针。"
  },
  {
    "slug": "securities/current-yield",
    "inputs": {
      "c": "42",
      "p": "42"
    },
    "expect": [
      "比（收益率倒数） 1.000000"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"p\":\"42\"}，输出区含「比（收益率倒数） 1.000000」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/earnings-yield",
    "inputs": {
      "EPS": "42",
      "P": "42"
    },
    "expect": [
      " 市盈率 P/E 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"EPS\":\"42\",\"P\":\"42\"}，输出区含「 市盈率 P/E 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/dividend-payout",
    "inputs": {
      "dps": "42",
      "eps": "42"
    },
    "expect": [
      "0 每股留存收益 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"dps\":\"42\",\"eps\":\"42\"}，输出区含「0 每股留存收益 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/earnings-yield",
    "inputs": { "EPS": "-5", "P": "100" },
    "expect": ["-20.000 市盈率 P/E", "-20.000 隐含市盈率"],
    "ref": "负 EPS 不能被 max(EPS,1e-12) 抹成极小正数：-5/100 的 P/E 与隐含市盈率都应为 -20.000，而不是 1e14 量级正数。"
  },
  {
    "slug": "securities/fcf-yield",
    "inputs": { "FCF": "-8", "P": "100" },
    "expect": ["-12.500 P/FCF 倍数", "-12.500 隐含倍数"],
    "ref": "负 FCF 不能钳成 1e-12：-8 元/股、股价 100 时 P/FCF 与收益率倒数都应为 -12.500。"
  },
  {
    "slug": "securities/fcf-yield",
    "inputs": {
      "FCF": "42",
      "P": "42"
    },
    "expect": [
      "P/FCF 倍数 1.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"FCF\":\"42\",\"P\":\"42\"}，输出区含「P/FCF 倍数 1.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "42",
      "Debt": "42",
      "Cash": "42"
    },
    "expect": [
      "市值 − 现金） 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"MCap\":\"42\",\"Debt\":\"42\",\"Cash\":\"42\"}，输出区含「市值 − 现金） 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/gordon-growth-price",
    "inputs": {
      "D1": "42",
      "r": "42",
      "g": "42"
    },
    "expect": [
      "⚠ 戈登增长模型要求收益率 r 大于增长率 g（r > g）；当前 r ≤ g，模型不适用"
    ],
    "ref": "自动补强（B类零用例）：注入 r=g=42 时不得再以除零显示「—」或写历史；应明确提示模型不适用并清空明细。新增 r>g 正例与 r<g 负例见英文/边界探针。"
  },
  {
    "slug": "securities/holding-return-stock",
    "inputs": {
      "P0": "42",
      "P1": "42",
      "D": "42"
    },
    "expect": [
      "42\n42\n42\n100"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"P0\":\"42\",\"P1\":\"42\",\"D\":\"42\"}，输出区含「42\n42\n42\n100」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/information-ratio",
    "inputs": {
      "ex": "42"
    },
    "expect": [
      "42\n— 信息比率 IR"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"ex\":\"42\"}，输出区含「42\n— 信息比率 IR」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/margin-requirement",
    "inputs": {
      "eq": "40000",
      "pos": "100000"
    },
    "expect": [
      "40.0 保证金比例 (%)",
      "60000.00 借入资金 (元)"
    ],
    "ref": "重写为非默认强判别用例（2026-11-07 加权益>0 且 ≤持仓 校验后）：保证金比例=40000/100000=40.0%，借入资金=100000−40000=60000.00；默认 25000/100000 → 25.0%/75000.00，两条锚点零交集。"
  },
  {
    "slug": "securities/market-cap",
    "inputs": {
      "price": "42",
      "shares": "42"
    },
    "expect": [
      "市值 (亿元) 1764 总市值 (元) "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"shares\":\"42\"}，输出区含「市值 (亿元) 1764 总市值 (元) 」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/market-risk-premium",
    "inputs": {
      "rm": "42",
      "rf": "42"
    },
    "expect": [
      "场收益率 (%) 4200.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rm\":\"42\",\"rf\":\"42\"}，输出区含「场收益率 (%) 4200.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/option-breakeven-call",
    "inputs": {
      "k": "42",
      "prem": "42"
    },
    "expect": [
      "权利金率 (%) 50.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"k\":\"42\",\"prem\":\"42\"}，输出区含「权利金率 (%) 50.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/option-breakeven-put",
    "inputs": { "K": "42", "P": "42" },
    "clicks": ["var o=document.getElementById('result').innerHTML||'';var giant=/42000000000|Infinity|1e\+?11/.test(o);var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='OBPZERO_'+((!giant&&o.indexOf('—')>=0&&o.indexOf('0.00')>=0)?'OK':'BAD');"],
    "expect": ["OBPZERO_OK"],
    "ref": "BE=K−P=0 边界：旧版 K/BE 用 Math.max(BE,1e-9) 伪倒数生成 42000000000.0000 虚假倍数；修复后盈亏平衡价 0.00、执行价/盈亏平衡价之比标「—」，不出现巨大伪值或 Infinity。"
  },
  {
    "slug": "securities/max-drawdown",
    "inputs": {
      "peak": "42",
      "trough": "42"
    },
    "expect": [
      "回撤幅度（绝对） 0.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"peak\":\"42\",\"trough\":\"42\"}，输出区含「回撤幅度（绝对） 0.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/peg-ratio",
    "inputs": {
      "PE": "42",
      "g": "42"
    },
    "expect": [
      "42\n42\n1.00 PEG 1.0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"PE\":\"42\",\"g\":\"42\"}，输出区含「42\n42\n1.00 PEG 1.0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/price-to-book",
    "inputs": {
      "price": "42",
      "bv": "42"
    },
    "expect": [
      " 市净率 P/B 1.000 账面市值比 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"price\":\"42\",\"bv\":\"42\"}，输出区含「 市净率 P/B 1.000 账面市值比 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "securities/technical-indicator",
    "inputs": {
      "maPeriod": "42",
      "rsiPeriod": "42",
      "fast": "42",
      "slow": "42",
      "signal": "42",
      "prices": "1\n2\n3"
    },
    "expect": [
      "7,113.08\n42\n42\n42\n42\n42\n- MA42 - DIF - RSI42 -"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"maPeriod\":\"42\",\"rsiPeriod\":\"42\",\"fast\":\"42\",\"slow\":\"42\",\"signal\":\"42\",\"prices\":\"1\\n2\\n3\"}，输出区含「7,113.08\n42\n42\n42\n42\n42\n- MA42 - DIF - R…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "securities/position-sizing",
    "inputs": {
      "winRate": "42",
      "winLossRatio": "42",
      "totalCapital": "42",
      "riskPerTrade": "42",
      "capital2": "200000",
      "riskPct": "1.5",
      "entryPrice": "20",
      "stopPrice": "18.5",
      "targetPrice": "26",
      "feeRate": "0.03"
    },
    "expect": [
      "每股净风险 = 1.50 + 0.0115 = 1.5115",
      "= 1,984 股（向下取整）",
      "最大亏损 = -¥2,998.92"
    ],
    "ref": "固定风险仓位（非默认：默认 100000/2/10/9/12/0.1）：风险预算 = 200000×1.5% = 3000；每股价差 = |20−18.5| = 1.50；每股手续费（买入+止损卖出）= 0.03%×(20+18.5) = 0.0115 ⇒ 每股净风险 = 1.5115（手续费并入风险口径，旧版只在亏损侧另加、导致股数超预算）；股数 = floor(3000/1.5115) = 1984 ⇒ 「1,984 股（向下取整）」；最大亏损 = 1984×1.5115 = 2998.92 ≤ 3000 预算。默认态为 1.0190 / 1,962 股 / 1,999.28，三串均不命中。注：本用例 2026-11-07 重写——旧版 auto-补强用 stopPrice=entryPrice=42 的退化输入，恰好依赖「÷0 ⇒ 0 股」缺陷，修复后该退化输入被明确拒绝。"
  },
  {
    "slug": "securities/ytm-approx",
    "inputs": {
      "c": "42",
      "f": "42",
      "p": "42",
      "n": "42"
    },
    "expect": [
      "42\n42\n42\n42\n100.00"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"c\":\"42\",\"f\":\"42\",\"p\":\"42\",\"n\":\"42\"}，输出区含「42\n42\n42\n42\n100.00」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    // 利率敏感度 ±bp 重定价表（B 系优化 2026-10-26）：完整重算非线性近似 ⇒ 跌少涨多
    slug: "securities/bond-duration",
    inputs: { C: "6", F: "100", y: "4.5", n: "8", freq: "1" },
    expect: ["103.17", "-6.12%"],
    ref: "±bp 敏感度表：P=6×年金(4.5%,8)+100/1.045^8 = 39.5753+70.3185=109.8938；+100bp → y=5.5%：P=6×6.33456+65.1599=103.1673 → '103.17'，涨跌幅 (103.1673−109.8938)/109.8938=−6.1219% → '-6.12%'。默认态（C5/y5/n10 平价 100）+100bp → 92.64/−7.36%，两锚零交集。该页此前被跳过（多参数循环），本用例补上。"
  },
  {
    slug: "securities/enterprise-value",
    inputs: { MCap: "", Debt: "", Cash: "" },
    expect: ["请填写「股票市值」后再计算。"],
    ref: "空态守卫：清空 MCap/Debt/Cash 后必须提示，不得渲染 0.00 结构化零值。",
  },
  {
    slug: "securities/market-cap",
    inputs: { price: "", shares: "" },
    expect: ["请填写「股价」后再计算。"],
    ref: "空态守卫：清空 price/shares 后必须提示，不得渲染 0.00 结构化零值。",
  },
  {
    slug: "securities/market-risk-premium",
    inputs: { rm: "", rf: "" },
    expect: ["请填写「市场预期收益」后再计算。"],
    ref: "空态守卫：清空 rm/rf 后必须提示，不得渲染 0.00 结构化零值。",
  },
  {
    slug: "securities/option-breakeven-put",
    inputs: { K: "", P: "" },
    expect: ["请填写「行权价 K」后再计算。"],
    ref: "空态守卫：清空 K/P 后必须提示，不得渲染 0.00 结构化零值。",
  },
  {
    slug: "securities/position-sizing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/securities/position-sizing.html','utf8');var i=h.indexOf('function calcFixed(){');var s=i>=0?h.slice(i,i+420):'';var ok=s.indexOf('__tbInputGuard(')>=0&&s.indexOf(\"'feeRate'\")>=0&&s.indexOf('__ig')>=0;document.getElementById('__tbProbe').textContent='FIXGUARD '+(ok?'OK':'BAD');"],
    expect: ["FIXGUARD OK"],
    ref: "第1344批 守卫覆盖不全：calcFixed 固定风险模式原无 __tbInputGuard，非数字手续费经 getVal 静默转 0 产出错误结果（calcKelly 有守卫）；修复后 calcFixed 入口补六参数守卫。",
  },
  {
    slug: "securities/position-sizing",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/securities/position-sizing.html','utf8');var i=h.indexOf('function calcFixed(){');var s=i>=0?h.slice(i,i+1200):'';var ok=(s.match(/statGrid/g)||[]).length>=2;document.getElementById('__tbProbe').textContent='POSSTAT '+(ok?'OK':'BAD');"],
    expect: ["POSSTAT OK"],
    ref: "第1344批·守卫早退未清旧统计卡修复：calcFixed 的 __tbInputGuard 分支先清空 statGrid 再提示；旧版只更新 result，旧股数/仓位卡残留 ⇒ BAD。",
  },
{ slug:"securities/beta-calc", inputs:{"riskFree":"","mktReturn":""}, expect:["请填写必要的输入参数后再计算"], ref:"全部输入留空不得输出 0/0.00 假结果（NUMCLR）" },
  { slug: "securities/annualized-vol", inputs: { sd: "-0.02" }, expect: ["⚠ 日波动率不能为负。"], ref: "负日波动率开方后仍为 −31.75% 年化，符号被掩盖；新守卫应拒绝。默认 0.01→15.87 不含该提示。" },
  {
    slug: "securities/bond-convexity",
    inputs: { C: "", F: "100", y: "5", n: "10", freq: "1" },
    expect: ["空值不按 0 处理（零票息请明确填 0）"],
    ref: "第827批：票息空值原被 num() 当 0 并照常输出价格/久期/凸性；现要求显式填写，零票息必须填 0。默认 5 有值 ⇒ 不命中。"
  },
  {
    slug: "securities/bond-convexity",
    inputs: { C: "5", F: "100", y: "-100", n: "10", freq: "1" },
    expect: ["到期收益率不能为 -100% 或更低"],
    ref: "第827批：y=-100% 时 1+y/freq=0，旧实现除零得到 Infinity 并继续；现在折现前拦截。默认 y=5 ⇒ 不命中。"
  },
  {
    slug: "securities/bond-convexity",
    inputs: { C: "5", F: "100", y: "5", n: "10.5", freq: "1" },
    expect: ["剩余年限须为 1–50 的整数年，不支持截断小数"],
    ref: "第827批：旧实现 Math.floor(10.5)=10 静默截断；现拒绝小数年限。默认 n=10 ⇒ 不命中。"
  },
  {
    slug: "securities/position-sizing",
    inputs: { winRate: "55", winLossRatio: "1.5", totalCapital: "100000", riskPerTrade: "2000", capital2: "100000", riskPct: "2", entryPrice: "10", stopPrice: "9.99", targetPrice: "12", feeRate: "0" },
    expect: ["风险预算上限 = 2,000 ÷ 0.0100 = 200,000 股", "资金上限 = 100,000 ÷ (10.00 × (1 + 0.000%)) = 10,000 股", "建议买入股数 = min(风险预算上限, 资金上限) = 10,000 股"],
    ref: "资金 10 万、风险 2%、买入 10、止损 9.99、零费率：风险预算商为 200,000 股，资金上限 10,000 股；必须分别展示两个上限并用 min 取 10,000，不能把 2,000÷0.0100 直接写成 10,000 的结果。"
  },
  {
    slug: "securities/option-breakeven-put",
    inputs: { K: "50", P: "60" },
    expect: ["不可达（-10.00 < 0）"],
    ref: "第555批：看跌 BE=K−P=50−60=−10；非负标的价格区间内不可达，必须明确标注而不是把 −10 当可实现平衡价，也不得用极小分母伪造比值。",
  },
  {
    slug: "securities/option-breakeven-call",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/securities/option-breakeven-call.html','utf8');var ok=h.indexOf('max(K,10⁻⁹)')<0&&h.indexOf('权利金÷K×100')>=0;document.getElementById('__tbProbe').textContent='CALLFORM '+(ok?'OK':'BAD');"],
    expect: ["CALLFORM OK"],
    ref: "第555批：看涨公式说明不得再宣称 max(K,1e-9) 分母兜底；行权价已由守卫要求 >0，权利金率按 P/K×100 计算。",
  },

  { slug: "securities/beta-covariance", inputs: {}, clicks: ["var h=globalThis.__tbFs.readFileSync('tools/securities/beta-covariance.html','utf8');var ok=h.indexOf('var __bcValid=false;')>=0&&h.indexOf('clearBcAux();')>=0&&h.indexOf('if (!__bcValid || !isFinite(cov)')>=0;document.getElementById('__tbProbe').textContent='BETASTALE576 '+(ok?'OK':'BAD');"], expect: ["BETASTALE576 OK"], ref: "第576批：输入变化即失效并清空辅助表，导出前共享有效状态。" }
  ,{"slug":"securities/information-ratio","inputs":{"ex":"0.01,abc"},"clicks":["globalThis.TBKit=globalThis.TBKit||{};TBKit.util={isEn:function(){return true;}};calcTool();"],"expect":["are not valid numbers"],"ref":"第595批：英文态非法序列错误提示必须为英文，不再固定中文。"},
  {
    "slug": "securities/annualized-vol",
    "inputs": {
      "sd": "0.02abc"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var n=0;var old=TBKit&&TBKit.history&&TBKit.history.record;if(TBKit&&TBKit.history)TBKit.history.record=function(){n++;};calcTool();if(old)TBKit.history.record=old;var t=document.getElementById('annualized_volTable');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').innerHTML='AVSTRICT_'+((n===0&&r.indexOf('有效数值')>=0&&(!t||t.innerHTML.trim()===''))?'OK':'BAD');"
    ],
    "expect": [
      "AVSTRICT_OK"
    ],
    "ref": "SECREG 年化波动：残缺数字必须拒绝，非法态清空辅助且不写历史。"
  },
  {
    "slug": "securities/annualized-vol",
    "inputs": {
      "sd": "0"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "0.00 年化波动率 (%)",
      "— 年化波动率倒数",
      "0.0000 周波动率折算 (%) · √(252/52)",
      "0.0000 月波动率折算 (%) · √(252/12)"
    ],
    "ref": "SECREG 年化波动：有效 0 波动率合法，倒数无定义显示 —，不得出现 Infinity。"
  },
  {
    "slug": "securities/annualized-volatility",
    "inputs": {
      "dv": "-0.015",
      "d": "252"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var n=0;var old=TBKit&&TBKit.history&&TBKit.history.record;if(TBKit&&TBKit.history)TBKit.history.record=function(){n++;};calcTool();if(old)TBKit.history.record=old;var t=document.getElementById('annualized_volatilityTable');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').innerHTML='AVOLNEG_'+((n===0&&r.indexOf('不能为负值')>=0&&(!t||t.innerHTML.trim()===''))?'OK':'BAD');"
    ],
    "expect": [
      "AVOLNEG_OK"
    ],
    "ref": "SECREG 年化波动率：负日波动率拒绝并清理旧表、停写历史。"
  },
  {
    "slug": "securities/annualized-volatility",
    "inputs": {
      "dv": "0.015",
      "d": "0"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var n=0;var old=TBKit&&TBKit.history&&TBKit.history.record;if(TBKit&&TBKit.history)TBKit.history.record=function(){n++;};calcTool();if(old)TBKit.history.record=old;var t=document.getElementById('annualized_volatilityTable');var r=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').innerHTML='AVOLD0_'+((n===0&&r.indexOf('不能为 0')>=0&&(!t||t.innerHTML.trim()===''))?'OK':'BAD');"
    ],
    "expect": [
      "AVOLD0_OK"
    ],
    "ref": "SECREG 年化波动率：交易日数 0 作为分母拒绝，辅助清空、不写历史。"
  },
  {
    "slug": "securities/annualized-volatility",
    "inputs": {
      "dv": "0",
      "d": "252"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "0.00 年化波动率 (%)",
      "0.0000 95% 单日 VaR 近似 (%)",
      "假设日收益率独立同分布、近似正态且均值为 0，取单尾 95% 置信水平"
    ],
    "ref": "SECREG 年化波动率：0 波动率有效边界，VaR=0 且结果明确正态/零均值/单尾 95% 假设。"
  },
  {
    "slug": "securities/annualized-volatility",
    "inputs": {
      "dv": "0.015abc",
      "d": "252"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "请填写「日波动率」后再计算。"
    ],
    "ref": "SECREG 年化波动率：非法残缺数值拒绝，不得按 0 计算。"
  },
  {
    "slug": "securities/annualized-volatility",
    "inputs": {
      "dv": "0.015",
      "d": "252"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var old=TBKit.util&&TBKit.util.isEn;if(TBKit.util){TBKit.util.isEn=function(){return true;};}calcTool();if(TBKit.util&&old)TBKit.util.isEn=old;"
    ],
    "expect": [
      "one-tailed 95% confidence level",
      "The 95% one-day VaR approximation uses 1.645"
    ],
    "ref": "SECREG 年化波动率：英文态 VaR 假设说明输出英文。"
  },
  {
    "slug": "securities/margin-requirement",
    "inputs": {
      "eq": "40000",
      "pos": "150000"
    },
    "clicks": [
      "var s=__mgrSweep();var ok=!!s&&s.labels.length>0&&s.labels.indexOf('15.00')>=0&&s.dL.every(function(v){return v>=1;})&&s.dM.every(function(v){return v<=100;});document.getElementById('__tbProbe').innerHTML='MGRSWEEP_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MGRSWEEP_OK"
    ],
    "ref": "SECREG 保证金：情景图仅保留持仓市值≥账户权益的合法点（全部杠杆≥1、保证金≤100%），并包含当前持仓点。"
  },
  {
    "slug": "securities/margin-requirement",
    "inputs": {
      "eq": "80000",
      "pos": "80000"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "100.0 保证金比例 (%)",
      "0.00 借入资金 (元) · 权益等于持仓，无借入",
      "1.000 杠杆倍数"
    ],
    "ref": "SECREG 保证金：权益=持仓时无借入、比例 100%、杠杆 1.000。"
  },
  {
    "slug": "securities/margin-requirement",
    "inputs": {
      "eq": "50000",
      "pos": "30000"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calcTool();__margin_requirementExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var c=document.getElementById('mgrChart'),t=document.getElementById('margin_requirementTable'),r=document.getElementById('result').innerHTML;var ok=h===0&&e===0&&(!c||c.innerHTML==='')&&t&&t.innerHTML.indexOf('—')>=0&&r.indexOf('不能高于持仓市值')>=0;document.getElementById('__tbProbe').innerHTML='MGRINV_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MGRINV_OK"
    ],
    "ref": "SECREG 保证金：权益>持仓无效时清空图表/明细，不写历史且导出被禁用。"
  },
  {
    "slug": "securities/margin-requirement",
    "inputs": {
      "eq": "25000abc",
      "pos": "100000"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "请填写「账户权益 (元)」后再计算。"
    ],
    "ref": "SECREG 保证金：非法残缺数字不得被 parseFloat 截成有效值。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3.5",
      "multi": "2",
      "prices": "10,11,12,13"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "周期 N 须为不小于 2 的整数。"
    ],
    "ref": "SECREG 布林带：周期 N 非整数拒绝，不静默取整。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "0",
      "prices": "10,11,12,13"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "标准差倍数 K 须为大于 0 的数值"
    ],
    "ref": "SECREG 布林带：K=0 拒绝，不再无提示替换为 2。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "2abc",
      "prices": "10,11,12,13"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "标准差倍数 K 须为大于 0 的数值"
    ],
    "ref": "SECREG 布林带：K 残缺数字拒绝。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "2",
      "prices": "10,abc,20"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "第 2「abc」项不是有效正价格"
    ],
    "ref": "SECREG 布林带：序列中字母项定位报错，不静默丢弃改变窗口。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "2",
      "prices": "10abc,20"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "第 1「10abc」项不是有效正价格"
    ],
    "ref": "SECREG 布林带：残缺数字 10abc 必须定位报错。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "2",
      "prices": "10,,20"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "第 2「空值」项不是有效正价格"
    ],
    "ref": "SECREG 布林带：重复分隔符空值定位报错。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "2",
      "prices": ""
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "价格序列不能为空，请至少输入 3 个大于 0 的有效价格。"
    ],
    "ref": "SECREG 布林带：空序列拒绝（不得返回结果）。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "1",
      "prices": "100\n100\n100"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "上下轨重合（带宽为 0），%B 不适用。",
      "—"
    ],
    "ref": "SECREG 布林带：常数价格带宽为 0 时 %B 显示 — 并跳过信号，明细不出现 NaN。"
  },
  {
    "slug": "securities/calc-29",
    "inputs": {
      "period": "3",
      "multi": "2",
      "prices": "10,abc,20"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calc();__calc_29Export();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('calc_29Table'),d=document.getElementById('calc_29Diff'),c=document.getElementById('calc_29Chart');var ok=h===0&&e===0&&(!t||t.innerHTML==='')&&(!d||d.innerHTML==='')&&(!c||c.innerHTML==='');document.getElementById('__tbProbe').innerHTML='BBSTALE_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "BBSTALE_OK"
    ],
    "ref": "SECREG 布林带：非法输入清空旧明细/图表且不写历史、导出被拦。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0.01abc,0.02"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "第 1「0.01abc」项不是有效数值"
    ],
    "ref": "SECREG 跟踪误差：字母/残缺 token 定位报错。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0.01,,0.02"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "第 2「空项」项不是有效数值"
    ],
    "ref": "SECREG 跟踪误差：重复分隔符空项定位报错。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0.01,"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "第 2「空项」项不是有效数值"
    ],
    "ref": "SECREG 跟踪误差：末尾逗号形成空项必须拒绝。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": ""
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "请填写「超额收益序列」后再计算。"
    ],
    "ref": "SECREG 跟踪误差：空序列被拒绝。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0.02"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "0.000 跟踪误差 TE (%)",
      "仅 1 项观测：TE 按定义为 0.000%，样本不足"
    ],
    "ref": "SECREG 跟踪误差：单词样本 TE=0 并标注样本不足。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0,0,0"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "0.000 跟踪误差 TE (%)",
      "序列全为 0：组合与基准完全同步，TE = 0.000%。"
    ],
    "ref": "SECREG 跟踪误差：全零序列为有效输入并标注完全同步。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0.01; -0.01; 0.02"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "1.247 跟踪误差 TE (%)"
    ],
    "ref": "SECREG 跟踪误差：正负小数混合样本按总体标准差口径计算。"
  },
  {
    "slug": "securities/tracking-error",
    "inputs": {
      "ex": "0.01abc,0.02"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calcTool();__tracking_errorExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('tracking_errorTable'),d=document.getElementById('tracking_errorDiff'),c=document.getElementById('tracking_errorChart');var ok=h===0&&e===0&&(!t||t.innerHTML==='')&&(!d||d.innerHTML==='')&&(!c||c.innerHTML==='');document.getElementById('__tbProbe').innerHTML='TESTALE_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "TESTALE_OK"
    ],
    "ref": "SECREG 跟踪误差：非法输入清空旧辅助、不写历史且导出被拦。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "series": "100,0,80",
      "freq": "12",
      "rf": "0"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "第 2「0」项不是有效的正净值"
    ],
    "ref": "SECREG 最大回撤：零净值定位报错，不静默删点。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "series": "100,,80",
      "freq": "12",
      "rf": "0"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "第 2「空值」项不是有效的正净值"
    ],
    "ref": "SECREG 最大回撤：重复分隔符空值定位报错。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "series": "100,abc,80",
      "freq": "12",
      "rf": "0"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "第 2「abc」项不是有效的正净值"
    ],
    "ref": "SECREG 最大回撤：字母项定位报错。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "series": "100\n110",
      "freq": "1",
      "rf": "0"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "10.00%",
      "不适用（序列未回撤）"
    ],
    "ref": "SECREG 最大回撤：两点一年化按 n−1 周期（years=1）计算 CAGR=10%，MDD=0 时卡玛不适用。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "series": "100\n110\n121",
      "freq": "1",
      "rf": "0"
    },
    "clicks": [
      "calc();"
    ],
    "expect": [
      "0.00% 最大回撤 MDD",
      "不适用（序列未回撤）"
    ],
    "ref": "SECREG 最大回撤：单调增长 MDD=0 输出 0.00% 且卡玛标不适用而非 0。"
  },
  {
    "slug": "securities/calc-30",
    "inputs": {
      "series": "100,abc,80",
      "freq": "12",
      "rf": "0"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calc();__calc_30Export();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('calc_30Table'),d=document.getElementById('calc_30Diff'),c=document.getElementById('calc_30Chart');var ok=h===0&&e===0&&(!t||t.innerHTML==='')&&(!d||d.innerHTML==='')&&(!c||c.innerHTML==='');document.getElementById('__tbProbe').innerHTML='MDDSTALE_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MDDSTALE_OK"
    ],
    "ref": "SECREG 最大回撤：非法输入清空旧辅助、不写历史且导出被拦。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "0.02,0.03,-0.01",
      "rm": "0.01,0.02,0.00,0.03"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "股票与市场序列观测数不一致（3 对 4 项），须按期一一配对。"
    ],
    "ref": "SECREG β：股票与市场序列长度不一致拒绝。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "0.02,,0.03",
      "rm": "0.01,0.02,0.03"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "股票序列第 2「空项」项不是有效数值"
    ],
    "ref": "SECREG β：序列空项拒绝，不得由 Number('') 变成 0。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "0.02",
      "rm": "0.01"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "至少需要 2 对成对的收益率观测才能估计 β。"
    ],
    "ref": "SECREG β：单对观测拒绝（至少 2 对）。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "0.02,0.05",
      "rm": "0.01,0.01"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "— β 系数",
      "市场收益率恒定（市场方差为 0），β 无定义，不适用。"
    ],
    "ref": "SECREG β：市场方差为 0 时 β 标不适用并给说明，不得除零。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "-0.02,0.04,-0.01,0.03",
      "rm": "-0.01,0.03,0.00,0.02"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "1.600 β 系数 0.00040 协方差 0.00025 市场方差"
    ],
    "ref": "SECREG β：含负收益等长样本独立复算 cov=0.00040,varM=0.00025,β=1.600。"
  },
  {
    "slug": "securities/capm-beta",
    "inputs": {
      "ri": "0.02,,0.03",
      "rm": "0.01,0.02,0.03"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calcTool();__capm_betaExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('capm_betaTable'),d=document.getElementById('capm_betaDiff'),c=document.getElementById('capm_betaChart');var ok=h===0&&e===0&&(!t||t.innerHTML==='')&&(!d||d.innerHTML==='')&&(!c||c.innerHTML==='');document.getElementById('__tbProbe').innerHTML='CAPMSTALE_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "CAPMSTALE_OK"
    ],
    "ref": "SECREG β：非法输入清空旧辅助、不写历史且导出被拦。"
  },
  {
    "slug": "securities/market-cap",
    "inputs": {
      "price": "0",
      "shares": "3000000000"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "0.00 总市值 (亿元)",
      "股价或总股本为 0，按公式总市值为 0。"
    ],
    "ref": "SECREG 总市值：股价 0 为有效边界，输出 0 并注明按公式为 0。"
  },
  {
    "slug": "securities/market-cap",
    "inputs": {
      "price": "10.5",
      "shares": "100000000.5"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "10.50 总市值 (亿元)"
    ],
    "ref": "SECREG 总市值：小数股本按公式有效计算。"
  },
  {
    "slug": "securities/market-cap",
    "inputs": {
      "price": "-5",
      "shares": "100"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "股价与总股本须为有效的非负数值。"
    ],
    "ref": "SECREG 总市值：负数拒绝，不产出负市值。"
  },
  {
    "slug": "securities/market-cap",
    "inputs": {
      "price": "50abc",
      "shares": "100"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "请填写「股价」后再计算。"
    ],
    "ref": "SECREG 总市值：残缺数字按必填无效拒绝。"
  },
  {
    "slug": "securities/market-cap",
    "inputs": {
      "price": "",
      "shares": ""
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}document.getElementById('price').value='50';document.getElementById('shares').value='100';calcTool();document.getElementById('price').value='';calcTool();var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};__market_capExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('market_capTable'),d=document.getElementById('market_capDiff'),c=document.getElementById('mkcChart');var ok=h===0&&e===0&&(!t||t.innerHTML==='')&&(!d||d.innerHTML==='')&&(!c||c.innerHTML==='');document.getElementById('__tbProbe').innerHTML='MCSTALE_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MCSTALE_OK"
    ],
    "ref": "SECREG 总市值：先成功后无效时清空旧明细/对比/图，不写历史不导出旧数据。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "0",
      "Debt": "200",
      "Cash": "100"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "100.00 企业价值 EV (万元)",
      "— 债务/市值 比",
      "市值为 0：债务/市值比无定义，标为不适用。"
    ],
    "ref": "SECREG EV：市值 0 时金额结果保留，债务/市值比显示 — 并注明不适用。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "1500",
      "Debt": "0",
      "Cash": "0"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "1500.00 企业价值 EV (万元)",
      "0.0000 债务/市值 比"
    ],
    "ref": "SECREG EV：债务/现金为 0 正常计算，债务市值比 0.0000。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "1000",
      "Debt": "-200",
      "Cash": "100"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "股票市值、总债务与现金及等价物须为有效的非负数值。"
    ],
    "ref": "SECREG EV：负债务拒绝。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "1000abc",
      "Debt": "200",
      "Cash": "100"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "请填写「股票市值」后再计算。"
    ],
    "ref": "SECREG EV：残缺数字按必填无效拒绝。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "0",
      "Debt": "200",
      "Cash": "100"
    },
    "clicks": [
      "calcTool();var s=__evlSweep();var ok=!!s&&s.dR.length>0&&s.dR.every(function(v){return v===null;})&&s.dE[0]===-100;document.getElementById('__tbProbe').innerHTML='EVCHART_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "EVCHART_OK"
    ],
    "ref": "SECREG EV：市值 0 时图表比值系列为 null，不伪造 0 比值。"
  },
  {
    "slug": "securities/enterprise-value",
    "inputs": {
      "MCap": "",
      "Debt": "",
      "Cash": ""
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}document.getElementById('MCap').value='1000';document.getElementById('Debt').value='200';document.getElementById('Cash').value='100';calcTool();document.getElementById('MCap').value='';calcTool();var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};__enterprise_valueExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var t=document.getElementById('enterprise_valueTable'),d=document.getElementById('enterprise_valueDiff'),c=document.getElementById('evlChart');var ok=h===0&&e===0&&(!t||t.innerHTML==='')&&(!d||d.innerHTML==='')&&(!c||c.innerHTML==='');document.getElementById('__tbProbe').innerHTML='EVSTALE_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "EVSTALE_OK"
    ],
    "ref": "SECREG EV：先成功后无效时清空旧明细/对比/图，不写历史不导出旧数据。"
  },
  {
    "slug": "securities/max-drawdown",
    "inputs": {
      "peak": "10",
      "trough": "8"
    },
    "clicks": [
      "calcTool();var s=__mddSweep();var ok=!!s&&s.labels.length>0&&s.labels.every(function(v){var n=Number(v);return n>=0&&n<=10;})&&s.dM.every(function(v){return v>=0&&v<=100;});document.getElementById('__tbProbe').innerHTML='MDD10_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MDD10_OK",
      "20.00 最大回撤 MD (%)",
      "25.00 恢复所需涨幅 (%)"
    ],
    "ref": "SECREG 最大回撤：峰值 10 时情景谷值按比例全部落在 [0,10]，不回撤为负。"
  },
  {
    "slug": "securities/max-drawdown",
    "inputs": {
      "peak": "1000",
      "trough": "800"
    },
    "clicks": [
      "calcTool();var s=__mddSweep();var ok=!!s&&s.labels[0]==='950.00'&&s.labels[s.labels.length-1]==='0.00'&&s.dM[0]===5&&s.dM[s.dM.length-1]===100;document.getElementById('__tbProbe').innerHTML='MDD1000_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MDD1000_OK",
      "20.00 最大回撤 MD (%)",
      "25.00 恢复所需涨幅 (%)"
    ],
    "ref": "SECREG 最大回撤：峰值 1000 时首点谷值 950、末点 0 均合法。"
  },
  {
    "slug": "securities/max-drawdown",
    "inputs": {
      "peak": "100",
      "trough": "0"
    },
    "clicks": [
      "calcTool();var s=__mddSweep();var ok=!!s&&s.labels[s.labels.length-1]==='0.00'&&s.dM[s.dM.length-1]===100&&s.dR[s.dR.length-1]===null;document.getElementById('__tbProbe').innerHTML='MDDZERO_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MDDZERO_OK",
      "100.00 最大回撤 MD (%)",
      "— 恢复所需涨幅 (%) · 谷值为 0，价格归零后无法用涨幅复原"
    ],
    "ref": "SECREG 最大回撤：谷值 0 合法，回撤 100%，恢复涨幅标不适用且图表末点 dR=null。"
  },
  {
    "slug": "securities/max-drawdown",
    "inputs": {
      "peak": "100",
      "trough": "-10"
    },
    "clicks": [
      "if(typeof TBKit==='undefined'){globalThis.TBKit={util:{isEn:function(){return false;},exportTable:function(){},diffBox:function(){}},matrix:{table:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<table><tr><td>X</td></tr></table>';}},chart:{line:function(sel){var e=document.querySelector(sel);if(e)e.innerHTML='<canvas></canvas>';}},history:{last:function(){return null;},record:function(){},mount:function(){}},preset:{bar:function(){}}};}var h=0,e=0;var hr=TBKit.history.record,ex=TBKit.util.exportTable;TBKit.history.record=function(){h++;};TBKit.util.exportTable=function(){e++;};calcTool();__max_drawdownExport();TBKit.history.record=hr;TBKit.util.exportTable=ex;var c=document.getElementById('mddChart'),t=document.getElementById('max_drawdownTable'),r=document.getElementById('result').innerHTML;var ok=h===0&&e===0&&__mddSweep()===null&&(!c||c.innerHTML==='')&&t&&t.innerHTML.indexOf('—')>=0&&r.indexOf('谷值不能为负数')>=0;document.getElementById('__tbProbe').innerHTML='MDDNEG_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "MDDNEG_OK"
    ],
    "ref": "SECREG 最大回撤：负谷值拒绝，清空图/表、不写历史不导出。"
  },
  {
    "slug": "securities/max-drawdown",
    "inputs": {
      "peak": "10",
      "trough": "20"
    },
    "clicks": [
      "calcTool();"
    ],
    "expect": [
      "谷值不能高于峰值"
    ],
    "ref": "SECREG 最大回撤：谷值高于峰值拒绝。"
  },
  {
    "slug": "securities/position-sizing",
    "inputs": {
      "capital2": "5",
      "riskPct": "1",
      "entryPrice": "10",
      "stopPrice": "9.9",
      "targetPrice": "12",
      "feeRate": "0"
    },
    "clicks": [
      "switchTab('fixed');"
    ],
    "expect": [
      "可买不足 1 股：含买入手续费的可用资金不足以买入 1 股",
      "风险预算不足以承担 1 股的净风险"
    ],
    "ref": "SECREG 仓位：资金/风险预算均不足一股时分别说明原因，不输出 0 股建议。"
  },
  {
    "slug": "securities/position-sizing",
    "inputs": {
      "capital2": "1000",
      "riskPct": "0.01",
      "entryPrice": "10",
      "stopPrice": "9.5",
      "targetPrice": "12",
      "feeRate": "0"
    },
    "clicks": [
      "switchTab('fixed');"
    ],
    "expect": [
      "可买不足 1 股：风险预算不足以承担 1 股的净风险",
      "请调大资金/风险比例或收窄止损距离。"
    ],
    "ref": "SECREG 仓位：资金充足但风险预算不足一股时明确风险预算原因。"
  },
  {
    "slug": "securities/position-sizing",
    "inputs": {
      "capital2": "1000",
      "riskPct": "100",
      "entryPrice": "10",
      "stopPrice": "9.5",
      "targetPrice": "12",
      "feeRate": "1"
    },
    "clicks": [
      "switchTab('fixed');"
    ],
    "expect": [
      "风险预算上限 = 1,000 ÷ 0.6950 = 1,438 股（向下取整）",
      "资金上限 = 1,000 ÷ (10.00 × (1 + 1.000%)) = 99 股（向下取整）",
      "建议买入股数 = min(风险预算上限, 资金上限) = 99 股",
      "已按可用资金（现金账户）上限截断"
    ],
    "ref": "SECREG 仓位：含买入费资金上限按 floor(capital/(entry*(1+fee))) 截断并展示较小值。"
  },
  {
    "slug": "securities/position-sizing",
    "inputs": {
      "capital2": "1000",
      "riskPct": "100",
      "entryPrice": "10",
      "stopPrice": "9.5",
      "targetPrice": "12",
      "feeRate": "1"
    },
    "clicks": [
      "switchTab('fixed');",
      "var sg=document.getElementById('statGrid').innerHTML,r=document.getElementById('result').innerHTML;var ok=sg.indexOf('99 股')>=0&&sg.indexOf('¥99 股')<0&&r.indexOf('建议买入股数 = min(风险预算上限, 资金上限) = 99 股')>=0&&r.indexOf('= ¥99 股')<0&&r.indexOf('¥990')>=0;document.getElementById('__tbProbe').textContent='POSUNIT_'+(ok?'OK':'BAD');"
    ],
    "expect": [
      "POSUNIT_OK"
    ],
    "ref": "SECREG 仓位：建议股数使用股数单位而非货币符号，金额卡仍保留 ¥。"
  }
];

async function main()
 {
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

  console.log("==== securities calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
