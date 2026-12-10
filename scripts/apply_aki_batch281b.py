# -*- coding: utf-8 -*-
"""第281批 part2：calc() 全量双语 + 观察完整性 + 资料不完整限制"""
import io

p = 'tools/nephrology/jixingshensunshang-kdigo-fenqi.html'
s = io.open(p, encoding='utf-8').read()
if 'AKI281CALC' in s:
    print('already'); raise SystemExit
start = s.index('function calc(){')
end = s.index('function copyRes(){')
new = r'''function calc(){
  var en=false; try{en=!!(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn&&TBKit.util.isEn());}catch(e){} /*AKI281CALC*/
  function T(z,e){return en?e:z;}
  var baseStr=document.getElementById('baseline').value.trim();
  var curStr=document.getElementById('current').value.trim();
  var wStr=document.getElementById('weight').value.trim();
  var base=parseFloat(baseStr);
  var cur=parseFloat(curStr);
  var w=parseFloat(wStr);
  var uo6Str=document.getElementById('uo6').value,uo6=uo6Str===''?null:parseFloat(uo6Str);
  var uo12Str=document.getElementById('uo12').value,uo12=uo12Str===''?null:parseFloat(uo12Str);
  var uo24Str=document.getElementById('uo24').value,uo24=uo24Str===''?null:parseFloat(uo24Str);
  var hoursStr=document.getElementById('hours').value,hours=hoursStr===''?null:parseFloat(hoursStr);
  var rrtVal=document.getElementById('rrt').value;
  var rrtNew=rrtVal==='yes';
  var rrtMaint=rrtVal==='maintenance';
  var uoComplete=!!(document.getElementById('uoComplete')&&document.getElementById('uoComplete').checked);
  var elB=document.getElementById('baseline'),elC=document.getElementById('current');
  if(rrtVal===''){
    document.getElementById('res').innerHTML='<div class="tip-box tip-info tb-guard">'+T('请选择肾脏替代治疗(RRT)状态；未开始 RRT 时还需填写基线血肌酐与当前血肌酐。','Select the renal replacement therapy (RRT) status; if RRT has not started, also enter baseline and current serum creatinine.')+'</div>';
    return;
  }
  // 仅对「已填但非法」的值报错；空值不算非法，缺失项按未评估处理，不阻断另一项独立评估。
  if(!rrtNew){
    if(baseStr!==''&&(isNaN(base)||base<=0)){elB.classList.add('input-error');document.getElementById('res').innerHTML='<p style="color:var(--danger);">'+T('请输入有效基线肌酐','Enter a valid baseline creatinine')+'</p>';return;}
    elB.classList.remove('input-error');
    if(curStr!==''&&(isNaN(cur)||cur<=0)){elC.classList.add('input-error');document.getElementById('res').innerHTML='<p style="color:var(--danger);">'+T('请输入有效当前肌酐','Enter a valid current creatinine')+'</p>';return;}
    elC.classList.remove('input-error');
  }
  if(!rrtNew&&hours!==null&&(isNaN(hours)||hours<0)){document.getElementById('hours').classList.add('input-error');document.getElementById('res').innerHTML='<p style="color:var(--danger);">'+T('请输入有效的基线采血距当前时间（小时）','Enter a valid interval from baseline sampling to now (hours)')+'</p>';return;}
  document.getElementById('hours').classList.remove('input-error');
  if(wStr!==''&&(isNaN(w)||w<=0)){document.getElementById('res').innerHTML='<p style="color:var(--danger);">'+T('体重须为大于 0 的有效数值，否则无法按 mL/kg/h 判尿量分期。','Weight must be a valid value greater than 0; otherwise urine output cannot be staged per mL/kg/h.')+'</p>';return;}
  if((uo6!==null&&(!isFinite(uo6)||uo6<0))||(uo12!==null&&(!isFinite(uo12)||uo12<0))||(uo24!==null&&(!isFinite(uo24)||uo24<0))){document.getElementById('res').innerHTML='<p style="color:var(--danger);">'+T('各时段尿量不能为负，请检查尿量输入。','Urine volumes cannot be negative; check the entries.')+'</p>';return;}
  var ratio=(isFinite(base)&&isFinite(cur)&&base>0)?cur/base:null;
  var delta=(isFinite(base)&&isFinite(cur))?cur-base:null;
  var crStage=0, crReason='', crUnknown=false, crWindow='', crAssessed=false;
  if(rrtNew){
    crStage=3;crAssessed=true;crReason=T('已开始肾脏替代治疗（RRT，本次 AKI 新启动），直接判为 3 期','RRT newly started for this AKI episode; classified as stage 3');
  }else if(rrtMaint){
    crReason=T('既往维持性透析，不属于本次 AKI 新启动 RRT，不能据此判为 3 期；肌酐分期不在本工具内计算，请由肾脏专科结合既往基线评估。尿量仍按下方输入单独评估。','Maintenance dialysis: not a new RRT start for this AKI episode, so it does not establish stage 3. Creatinine staging is not calculated here; nephrology should assess against the prior baseline. Urine output is still evaluated below.');
  }else if(!isFinite(base)||!isFinite(cur)){
    crUnknown=true;crWindow=T('缺失','missing');crReason=T('未提供有效基线/当前肌酐，无法按肌酐确认 AKI','No valid baseline/current creatinine; AKI cannot be confirmed by creatinine');
  }else if(hours===null){
    crUnknown=true;crWindow=T('缺失','missing');crReason=T('未提供基线采血距当前时间：无法判断 48 小时 / 7 天时间窗，不能仅凭肌酐确认 AKI','Interval from baseline sampling not provided: the 48-hour / 7-day window cannot be assessed, so creatinine alone cannot confirm AKI');
  }else if(hours>168){
    crUnknown=true;crWindow=T('超出7天','beyond 7 days');crReason=T('距基线 '+hours+' 小时已超过 7 天，肌酐变化不满足 KDIGO 时间窗，不能据此确认 AKI',''+hours+' h since baseline exceeds 7 days; the change does not meet the KDIGO window, so it cannot confirm AKI');
  }else{
    crAssessed=true;
    var akiConfirmed = (ratio>=1.5) || (hours<=48 && delta>=26.5);
    if(!akiConfirmed){
      crStage=0; crReason=T('肌酐变化未达到 AKI 确认标准（7 天内 <1.5 倍且 48 小时内升高 <26.5 μmol/L）','Creatinine change does not meet AKI criteria (<1.5× within 7 days and <26.5 μmol/L rise within 48 h)');
    } else if(ratio>=3 || cur>=353.6){
      crStage=3; crReason=T('已确认 AKI；肌酐升至基线 '+ratio.toFixed(2)+' 倍'+(cur>=353.6?'且 ≥353.6 μmol/L':'')+'（≥3倍 或 ≥353.6，时间窗 '+hours+'h）','AKI confirmed; creatinine '+ratio.toFixed(2)+'× baseline'+(cur>=353.6?' and ≥353.6 μmol/L':'')+' (≥3× or ≥353.6; window '+hours+' h)');
    } else if(ratio>=2){
      crStage=2; crReason=T('已确认 AKI；肌酐升至基线 '+ratio.toFixed(2)+' 倍（2.0-2.9 倍，时间窗 '+hours+'h）','AKI confirmed; creatinine '+ratio.toFixed(2)+'× baseline (2.0–2.9×; window '+hours+' h)');
    } else if(ratio>=1.5){
      crStage=1; crReason=T('已确认 AKI；肌酐升至基线 '+ratio.toFixed(2)+' 倍（1.5-1.9 倍，时间窗 '+hours+'h）','AKI confirmed; creatinine '+ratio.toFixed(2)+'× baseline (1.5–1.9×; window '+hours+' h)');
    } else {
      crStage=1; crReason=T('已确认 AKI；肌酐升高 '+delta.toFixed(1)+' μmol/L（48 小时内 ≥26.5）','AKI confirmed; creatinine rose '+delta.toFixed(1)+' μmol/L (≥26.5 within 48 h)');
    }
  }
  var uoStage=0, uoReason='', uoAssessed=false;
  if(w>0 && (uo6!==null||uo12!==null||uo24!==null)){
    uoAssessed=true;
    if(uo6!==null){var r6=uo6/(w*6); if(r6<0.5&&uoStage<1){uoStage=1;uoReason=T('近6h尿量 '+uo6+'mL（'+r6.toFixed(2)+' mL/kg/h，<0.5 持续6-12h）→ 1 期','6-h urine '+uo6+' mL ('+r6.toFixed(2)+' mL/kg/h, <0.5 for 6–12 h) → stage 1');}}
    if(uo12!==null){var r12=uo12/(w*12); if(r12<0.5&&uoStage<2){uoStage=2;uoReason=T('近12h尿量 '+uo12+'mL（'+r12.toFixed(2)+' mL/kg/h，<0.5 持续≥12h）→ 2 期','12-h urine '+uo12+' mL ('+r12.toFixed(2)+' mL/kg/h, <0.5 for ≥12 h) → stage 2');}}
    if(uo12!==null&&uo12===0&&uoStage<3){uoStage=3;uoReason=T('近12小时尿量 0 mL（无尿 ≥12h，需确认观察连续完整）→ 3 期','12-h urine 0 mL (anuria ≥12 h; observation completeness must be confirmed) → stage 3');}
    if(uo24!==null){var r24=uo24/(w*24); if(r24<0.3&&uoStage<3){uoStage=3;uoReason=T('近24h尿量 '+uo24+'mL（'+r24.toFixed(3)+' mL/kg/h，<0.3 持续≥24h）→ 3 期','24-h urine '+uo24+' mL ('+r24.toFixed(3)+' mL/kg/h, <0.3 for ≥24 h) → stage 3');} if(uo24===0&&uo12===0){uoStage=3;uoReason=T('近12/24小时尿量均为 0 mL（无尿 ≥12h，需确认观察连续完整）→ 3 期','12-h and 24-h urine both 0 mL (anuria ≥12 h; observation completeness must be confirmed) → stage 3');}}
  }else{
    uoReason=T('尿量或体重未提供：无法判断尿量分期','Urine output or weight not provided: urine staging cannot be assessed');
  }
  var finalStage=Math.max(crStage,uoStage);
  var urineConditional=(uoStage>0 && !uoComplete);
  var stageName,stageColor;
  if(finalStage===0&&crUnknown){stageName=T('未确认（肌酐时间窗'+crWindow+'）','Not confirmed (creatinine window '+crWindow+')');stageColor='var(--warning)';}
  else if(finalStage===0&&!uoAssessed){stageName=T('未确认（尿量未评估）','Not confirmed (urine output not assessed)');stageColor='var(--warning)';}
  else if(finalStage===0&&!crAssessed){stageName=T('未确认（肌酐未评估）','Not confirmed (creatinine not assessed)');stageColor='var(--warning)';}
  else if(finalStage===0){stageName=T('无 AKI','No AKI');stageColor='var(--success)';}
  else if(finalStage===1){stageName=T('AKI 1 期','AKI stage 1');stageColor='var(--info)';}
  else if(finalStage===2){stageName=T('AKI 2 期','AKI stage 2');stageColor='var(--warning)';}
  else{stageName=T('AKI 3 期','AKI stage 3');stageColor='var(--danger)';}
  if(urineConditional&&finalStage>0){
    stageName+=T('（条件性：未确认尿量观察完整）',' (conditional: urine observation completeness not confirmed)');
    if(finalStage===crStage||finalStage===uoStage) stageColor='var(--warning)';
  }
  var html='<div class="data-grid">';
  html+='<div class="data-card" style="border-color:'+stageColor+';"><div class="num" style="color:'+stageColor+';">'+stageName+'</div><div class="label">'+T('最终分期（取较重者）','Final stage (worse of the two)')+'</div></div>';
  html+='<div class="data-card"><div class="num">'+(ratio==null?'—':ratio.toFixed(2))+'</div><div class="label">'+T('肌酐倍数','Creatinine fold')+'</div></div>';
  html+='<div class="data-card"><div class="num">'+(delta==null?'—':delta.toFixed(0))+'</div><div class="label">'+T('肌酐升高 (μmol/L)','Creatinine rise (μmol/L)')+'</div></div>';
  html+='</div>';
  html+='<table style="margin-top:8px;"><thead><tr><th>'+T('指标','Item')+'</th><th>'+T('分级','Stage')+'</th><th>'+T('依据','Basis')+'</th></tr></thead><tbody>';
  html+='<tr><td>'+T('血肌酐','Serum creatinine')+'</td><td style="color:'+(crAssessed?['var(--success)','var(--info)','var(--warning)','var(--danger)'][crStage]:'var(--text-muted)')+';">'+(crAssessed?(crStage===0?T('无','None'):crStage+T(' 期','')):T('未评估','Not assessed'))+'</td><td>'+crReason+'</td></tr>';
  html+='<tr><td>'+T('尿量','Urine output')+'</td><td style="color:'+(uoAssessed?['var(--success)','var(--info)','var(--warning)','var(--danger)'][uoStage]:'var(--text-muted)')+';">'+(uoAssessed?(uoStage===0?T('无','None'):uoStage+T(' 期','')):T('未评估','Not assessed'))+'</td><td>'+uoReason+'</td></tr>';
  html+='<tr style="font-weight:600;background:var(--bg-active);"><td>'+T('综合','Overall')+'</td><td style="color:'+stageColor+';">'+stageName+'</td><td>'+T('取两者中较严重者','Worse of the two')+'</td></tr>';
  html+='</tbody></table>';
  if(finalStage>0){
    var advice=[
      '',
      T('监测尿量与肌酐，避免肾毒性药物，纠正容量','Monitor urine output and creatinine, avoid nephrotoxic drugs, correct volume status'),
      T('积极寻找病因，优化血流动力学，必要时转 ICU','Identify the cause, optimize hemodynamics, consider ICU transfer'),
      T('紧急处理：考虑肾脏替代治疗(RRT)，监测电解质与容量','Urgent management: consider renal replacement therapy (RRT); monitor electrolytes and volume')
    ];
    html+='<div class="tip-box '+(finalStage===3?'tip-error':(finalStage===2?'tip-warn':'tip-info'))+'">'+(finalStage===3?'⚠️ ':'')+advice[finalStage]+'</div>';
    var __lim=[];
    if(!crAssessed) __lim.push(T('肌酐未在本工具内完成分期','creatinine was not staged here'));
    if(!uoAssessed) __lim.push(T('尿量未评估（缺体重或尿量）','urine output was not assessed (weight or volume missing)'));
    if(__lim.length){
      html+='<div class="tip-box tip-warn">⚠️ '+T('资料不完整：'+__lim.join('、')+'；当前分期不能排除更重的分期，请补齐后复核。','Incomplete data: '+__lim.join('; ')+'. The current stage cannot exclude a more severe stage; complete the data and reassess.')+'</div>';
    }
  }else if(crUnknown){
    html+='<div class="tip-box tip-warn">⚠️ '+T('肌酐时间窗缺失或已超出 7 天，不能仅凭肌酐确认或排除 AKI；请补充基线采血距当前时间，或结合尿量与 RRT 判定。','The creatinine time window is missing or beyond 7 days; creatinine alone cannot confirm or exclude AKI. Provide the interval since baseline sampling, or combine with urine output and RRT.')+'</div>';
  }else if(!uoAssessed&&!crAssessed){
    html+='<div class="tip-box tip-warn">⚠️ '+T('肌酐未在本工具内分期，尿量也未评估，不能判定为无 AKI；请由肾脏专科结合既往基线，并补充体重与尿量后复核。','Creatinine was not staged here and urine output was not assessed; AKI cannot be excluded. Nephrology should assess against the prior baseline, and weight plus urine volumes should be added.')+'</div>';
  }else if(!uoAssessed){
    html+='<div class="tip-box tip-warn">⚠️ '+T('肌酐已按时间窗校验未达 AKI 标准，但尿量未评估，不能判定为无 AKI；请补充体重与 6/12/24 小时尿量后复核。','Creatinine did not meet AKI criteria within the time window, but urine output was not assessed, so AKI cannot be excluded. Add weight and 6/12/24-h urine volumes and reassess.')+'</div>';
  }else if(!crAssessed){
    html+='<div class="tip-box tip-warn">⚠️ '+T('尿量未达 AKI 标准，但肌酐分期未在本工具内计算（维持性透析），不能判定为无 AKI；请由肾脏专科结合既往基线评估。','Urine output did not meet AKI criteria, but creatinine was not staged here (maintenance dialysis), so AKI cannot be excluded. Nephrology should assess against the prior baseline.')+'</div>';
  }else{
    html+='<div class="tip-box tip-success">✓ '+T('当前肌酐与尿量未达 AKI 标准（肌酐已按时间窗校验），建议继续监测。','Current creatinine and urine output do not meet AKI criteria (creatinine checked against the time window); continue monitoring.')+'</div>';
  }
  const __g3=html;document.getElementById('res').innerHTML=(typeof __g3==='number'?(isFinite(__g3)?__g3:'—'):String(__g3).replace(/Infinity|NaN/g,'—'));
}
'''
s = s[:start] + new + s[end:]
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('AKI281 calc done')
