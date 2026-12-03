(function(){
function en(){try{if(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn&&TBKit.util.isEn())return true;}catch(e){}return /^en/i.test((typeof document!=='undefined'&&document.documentElement&&document.documentElement.lang)||'')||(typeof location!=='undefined'&&/[?&]lang=en-US/.test(location.search||''));}
var M={
pricing:[
['计算明细','Breakdown'],
['理论期货价','Theoretical futures price'],
['持有成本','Carry cost'],
['净持有成本率','Net carry rate'],
['市场类型','Market type'],
['正向市场','Contango'],
['反向市场','Backwardation'],
['现货价格 S','Spot price S'],
['无风险利率 r','Risk-free rate r'],
['存储成本率 u','Storage cost rate u'],
['便利收益率 q','Convenience yield q'],
['到期时间 T','Time to maturity T'],
['年','year'],
['净持有成本率 = r + u - q =','Net carry rate = r + u - q ='],
['计算公式','Calculation formula'],
['理论期货价格 F =','Theoretical futures price F ='],
['持有成本 = F - S =','Carry cost = F - S ='],
['基差 = S - F =','Basis = S - F ='],
['期现价差比较（模型提示，不是交易建议）','Actual vs theoretical (model hint, not trading advice)'],
['实际期货价','Actual futures price'],
['实际价 - 理论价','Actual - theoretical'],
['（视为相等）','(treated as equal)'],
['实际价与理论价基本相等，价差不足以覆盖交易成本。','Actual and theoretical prices are essentially equal; the gap does not cover trading costs.'],
['实际价高于理论价：可考虑卖出期货、买入现货；需先核实可交割现货、保证金、交易与交割成本。','Actual price is above theoretical: consider selling futures and buying spot; first verify deliverable spot, margin, trading and delivery costs.'],
['实际价低于理论价：可考虑买入期货、卖出现货；需先核实可卖出现货、保证金与交易成本。','Actual price is below theoretical: consider buying futures and selling spot; first verify sellable spot, margin and trading costs.'],
['价差仅为持有成本模型提示，未计入手续费、冲击成本、资金占用、交割限制与基差风险，不构成套利可行性结论。','The gap is only a carry-model hint; fees, impact cost, funding, delivery constraints and basis risk are excluded, so it is not an arbitrage feasibility conclusion.'],
['请填写现货价格、无风险利率、到期时间、便利收益率和存储成本率；数值不能为空','Enter spot price, risk-free rate, time to maturity, convenience yield and storage cost rate; values cannot be empty'],
['实际期货价须为 ≥0 的有限数值，或留空不做套利比较','Actual futures price must be a finite value ≥0, or left blank for no arbitrage comparison']
]
};
window.__futTr=function(h,key){if(!en())return h;var p=(M[key]||[]).slice().sort(function(a,b){return String(b[0]).length-String(a[0]).length;});for(var i=0;i<p.length;i++){h=String(h).split(p[i][0]).join(p[i][1]);}return h;};
})();
