# -*- coding: utf-8 -*-
"""第277批 detector-8：calc() 动态结果全量双语
标记 D8277
"""
import io, re

p = 'tools/rheumatology/detector-8.html'
s = io.open(p, encoding='utf-8').read()
if 'D8277' in s:
    print('already applied'); raise SystemExit

start = s.index('function calc(){')
end = s.index('function copyResult(){')
new = r'''function calc(){
var en=false; try{en=!!(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn&&TBKit.util.isEn());}catch(e){} /*D8277*/
function T(z,e){return en?e:z;}
// RHEMCLR：核心检验值留空/零/负/非有限值时不得给出阴阳性结论，也不以示例对照值补齐
var __rhReq=['screen','confirm','normal','aptt','apttNormal'];
function __rhClearStale(){
  var tb=document.getElementById('detector_8Table'); if(tb) tb.innerHTML='';
  var ch=document.getElementById('detector_8Chart'); if(ch) ch.innerHTML='';
}
for(var __ri=0;__ri<__rhReq.length;__ri++){
  var __re=document.getElementById(__rhReq[__ri]);
  var __raw=__re?String(__re.value).trim():'';
  if(__raw===''){document.getElementById('res').innerHTML='<p style="color:var(--danger)">⚠ '+T('请填写筛查/确认时间、正常对照与 aPTT 及对照','Enter screening/confirm times, the normal control, and aPTT with its control')+'</p>';__rhClearStale();return;}
  var __n=Number(__raw);
  if(!isFinite(__n)||__n<=0){document.getElementById('res').innerHTML='<p style="color:var(--danger)">⚠ '+T('检验时间必须为大于 0 的有限数值，缺失/零/负值不足以判读','Clotting times must be finite values greater than 0; missing, zero, or negative values cannot be interpreted')+'</p>';__rhClearStale();return;}
}

  var screen=+document.getElementById('screen').value;
  var confirm=+document.getElementById('confirm').value;
  var normal=+document.getElementById('normal').value;
  var mixing=document.getElementById('mixing').value;
  var aptt=+document.getElementById('aptt').value;
  var apttNormal=+document.getElementById('apttNormal').value;

  var ratio=screen/confirm;
  var normalizedRatio=(screen/normal)/(confirm/normal);
  var screenPct=(screen/normal)*100;
  var confirmPct=(confirm/normal)*100;
  var apttRatio=aptt/apttNormal;

  var screenProlonged=screenPct>110;
  var ratioPositive=ratio>1.2;
  var ratioBorderline=ratio>1.1&&ratio<=1.2;
  var mixingNa=mixing==='na';
  var mixingUncorrected=mixing==='uncorrected';

  var isth1=screenProlonged;
  var isth2=mixingUncorrected;
  var isth3=ratioPositive;

  var conclusion, conColor, conDesc, scene;
  if(mixingNa){
    scene='na';
    conclusion=T('混合试验未检测——不足以判读','Mixing test not performed — insufficient for interpretation');conColor='var(--warning)';
    conDesc=T('混合试验（1:1混合血浆）未做或未回报，无法区分抑制物与因子缺乏，因此不给出 LA 阳性/阴性结论。请补做混合试验后复评；dRVVT 比值仅作参考。','The 1:1 mixing test was not performed or not reported, so an inhibitor cannot be distinguished from factor deficiency; no positive/negative LA conclusion is given. Repeat after performing the mixing test; the dRVVT ratio is for reference only.');
  }else if(isth1&&isth2&&isth3){
    scene='positive';
    conclusion=T('狼疮抗凝物（LA）阳性','Lupus anticoagulant (LA) positive');conColor='var(--danger)';
    conDesc=T('dRVVT筛查延长（'+screenPct.toFixed(0)+'%），混合试验未纠正（提示抑制物），确认试验显示磷脂依赖性（比值'+ratio.toFixed(2)+'>1.2），符合ISTH三步法LA阳性标准。','Screening dRVVT prolonged ('+screenPct.toFixed(0)+'%), mixing test not corrected (suggesting an inhibitor), confirm step shows phospholipid dependence (ratio '+ratio.toFixed(2)+' > 1.2), consistent with a positive ISTH three-step LA result.');
  }else if(isth1&&isth2&&ratioBorderline){
    scene='borderline';
    conclusion=T('狼疮抗凝物（LA）弱阳性/临界','Lupus anticoagulant (LA) weakly positive/borderline');conColor='var(--warning)';
    conDesc=T('dRVVT筛查延长，混合试验未纠正，比值临界（'+ratio.toFixed(2)+'），提示可能存在低滴度LA，建议结合其他LA检测（如aPTT-LA/SCT）并12周后复查。','Screening dRVVT prolonged, mixing test not corrected, borderline ratio ('+ratio.toFixed(2)+'), suggesting possible low-titer LA; combine with other LA assays (e.g., aPTT-LA/SCT) and retest after 12 weeks.');
  }else if(isth1&&!isth2){
    scene='factor';
    conclusion=T('因子缺乏（非LA）','Factor deficiency (not LA)');conColor='var(--success)';
    conDesc=T('dRVVT筛查延长但混合试验纠正，提示凝血因子缺乏而非狼疮抗凝物抑制物。建议检查因子II、V、X水平。','Screening dRVVT prolonged but corrected by mixing, suggesting clotting factor deficiency rather than a lupus anticoagulant inhibitor. Consider testing factors II, V, and X.');
  }else if(!isth1){
    scene='negative';
    conclusion=T('狼疮抗凝物（LA）阴性','Lupus anticoagulant (LA) negative');conColor='var(--success)';
    conDesc=T('dRVVT筛查时间正常（'+screenPct.toFixed(0)+'%≤110%），未发现LA证据。如临床高度怀疑抗磷脂综合征，建议结合aCL和anti-β2GPI抗体检测。','Screening dRVVT is normal ('+screenPct.toFixed(0)+'% ≤ 110%); no evidence of LA. If antiphospholipid syndrome is strongly suspected, combine with aCL and anti-β2GPI antibody testing.');
  }else if(isth1&&isth2&&!isth3){
    scene='nonpl';
    conclusion=T('非磷脂依赖性抑制物','Non-phospholipid-dependent inhibitor');conColor='var(--warning)';
    conDesc=T('dRVVT筛查延长且混合试验未纠正，但确认试验比值正常（'+ratio.toFixed(2)+'≤1.1），提示存在非磷脂依赖性抑制物（如特异性因子抑制物），非典型LA。','Screening dRVVT prolonged and mixing not corrected, but the confirm ratio is normal ('+ratio.toFixed(2)+' ≤ 1.1), suggesting a non-phospholipid-dependent inhibitor (e.g., a specific factor inhibitor) rather than typical LA.');
  }else{
    scene='unclear';
    conclusion=T('结果不明确','Indeterminate result');conColor='var(--warning)';
    conDesc=T('检测结果不典型，建议复查或结合其他检测综合判断。','The pattern is atypical; repeat testing or combine with other assays.');
  }

  var html='<h3 style="margin-bottom:10px;">'+T('dRVVT 检测结果判读','dRVVT result interpretation')+'</h3>';
  html+='<div class="stat-grid">'+
    '<div class="stat-card"><div class="val" style="font-size:16px;color:'+conColor+';">'+conclusion+'</div><div class="lbl">'+T('判读结论','Interpretation')+'</div></div>'+
    '<div class="stat-card"><div class="val" style="font-size:28px;color:'+(ratioPositive?'var(--danger)':ratioBorderline?'var(--warning)':'var(--success)')+';">'+ratio.toFixed(2)+'</div><div class="lbl">'+T('dRVVT比值（>1.2阳性）','dRVVT ratio (>1.2 positive)')+'</div></div>'+
    '<div class="stat-card"><div class="val" style="color:'+(screenProlonged?'var(--danger)':'var(--success)')+';">'+screenPct.toFixed(0)+'%</div><div class="lbl">'+T('筛查时间（>110%延长）','Screen time (>110% prolonged)')+'</div></div>'+
    '<div class="stat-card"><div class="val" style="color:'+(apttRatio>1.2?'var(--warning)':'var(--success)')+';">'+apttRatio.toFixed(2)+'</div><div class="lbl">'+T('aPTT比值','aPTT ratio')+'</div></div>'+
    '</div>';

  html+='<table style="margin-top:12px;"><tr><th>'+T('检测参数','Parameter')+'</th><th>'+T('结果','Result')+'</th><th>'+T('参考值/判读','Reference/interpretation')+'</th></tr>';
  html+='<tr><td>'+T('dRVVT筛查时间','dRVVT screen time')+'</td><td>'+screen+T('秒',' s')+'</td><td style="color:'+(screenProlonged?'var(--danger)':'var(--success)')+';">'+(screenProlonged?T('延长（>110%）','Prolonged (>110%)'):T('正常','Normal'))+'</td></tr>';
  html+='<tr><td>'+T('dRVVT确认时间','dRVVT confirm time')+'</td><td>'+confirm+T('秒',' s')+'</td><td>'+confirmPct.toFixed(0)+T('%对照','% of control')+'</td></tr>';
  html+='<tr style="font-weight:600;"><td>'+T('dRVVT比值（筛查/确认）','dRVVT ratio (screen/confirm)')+'</td><td>'+ratio.toFixed(2)+'</td><td style="color:'+(ratioPositive?'var(--danger)':ratioBorderline?'var(--warning)':'var(--success)')+';">'+(ratioPositive?T('>1.2 阳性','>1.2 positive'):ratioBorderline?T('1.1-1.2 临界','1.1-1.2 borderline'):T('≤1.1 阴性','≤1.1 negative'))+'</td></tr>';
  html+='<tr><td>'+T('标准化比值','Normalized ratio')+'</td><td>'+normalizedRatio.toFixed(2)+'</td><td>'+T('本页用同一正常对照，结果与筛查/确认比值相同；独立对照需实验室另行建立','This page uses one normal control, so the value equals the screen/confirm ratio; an independent control must be established by the laboratory')+'</td></tr>';
  html+='<tr><td>'+T('混合试验','Mixing test')+'</td><td>'+(mixingNa?T('未检测','Not performed'):(mixingUncorrected?T('未纠正','Not corrected'):T('纠正','Corrected')))+'</td><td style="color:'+(mixingNa?'var(--text-muted)':(mixingUncorrected?'var(--danger)':'var(--success)'))+';">'+(mixingNa?T('不足以判读','Insufficient for interpretation'):(mixingUncorrected?T('提示抑制物','Suggests an inhibitor'):T('提示因子缺乏','Suggests factor deficiency')))+'</td></tr>';
  html+='<tr><td>aPTT</td><td>'+aptt+T('秒',' s')+'</td><td style="color:'+(apttRatio>1.2?'var(--warning)':'var(--success)')+';">'+(apttRatio>1.2?T('延长','Prolonged'):T('正常','Normal'))+'</td></tr>';
  html+='</table>';

  html+='<h3 style="margin:14px 0 8px;">'+T('ISTH 三步法判读','ISTH three-step interpretation')+'</h3>';
  html+='<table><tr><th>'+T('步骤','Step')+'</th><th>'+T('标准','Criterion')+'</th><th>'+T('结果','Result')+'</th><th>'+T('符合','Met')+'</th></tr>';
  html+='<tr><td>1. '+T('筛查','Screening')+'</td><td>'+T('dRVVT延长（>110%对照）','dRVVT prolonged (>110% of control)')+'</td><td>'+screenPct.toFixed(0)+'%</td><td style="font-weight:600;color:'+(isth1?'var(--success)':'var(--danger)')+';">'+(isth1?T('是','Yes'):T('否','No'))+'</td></tr>';
  html+='<tr><td>2. '+T('混合','Mixing')+'</td><td>'+T('1:1混合不纠正','1:1 mix not corrected')+'</td><td>'+(mixingNa?T('未检测','Not performed'):(mixingUncorrected?T('未纠正','Not corrected'):T('纠正','Corrected')))+'</td><td style="font-weight:600;color:'+(mixingNa?'var(--text-muted)':(isth2?'var(--success)':'var(--danger)'))+';">'+(mixingNa?T('未检测','Not performed'):(isth2?T('是','Yes'):T('否','No')))+'</td></tr>';
  html+='<tr><td>3. '+T('确认','Confirmation')+'</td><td>'+T('磷脂依赖性（比值>1.2）','Phospholipid dependence (ratio >1.2)')+'</td><td>'+ratio.toFixed(2)+'</td><td style="font-weight:600;color:'+(isth3?'var(--success)':'var(--danger)')+';">'+(isth3?T('是','Yes'):T('否','No'))+'</td></tr>';
  html+='</table>';

  if(mixingNa){
    html+='<p style="margin-top:8px;color:var(--warning);font-weight:600;">'+T('混合试验未检测 → 三步法不完整，不作 LA 判读','Mixing test not performed → incomplete three-step workup; no LA interpretation')+'</p>';
  }else if(isth1&&isth2&&isth3){
    html+='<p style="margin-top:8px;color:var(--danger);font-weight:600;">'+T('三步法全部符合 → LA阳性','All three steps met → LA positive')+'</p>';
  }else{
    var passCount=[isth1,isth2,isth3].filter(function(x){return x;}).length;
    html+='<p style="margin-top:8px;color:var(--warning);">'+T('三步法符合 '+passCount+'/3 → '+(passCount===3?'LA阳性':passCount>=2?'部分符合，需进一步评估':'不符合LA标准'),'Three-step criteria met '+passCount+'/3 → '+(passCount===3?'LA positive':passCount>=2?'partially met; further evaluation needed':'does not meet LA criteria'))+'</p>';
  }

  var rec=[];
  if(scene==='positive'){
    rec=[T('LA阳性提示存在抗磷脂抗体，需结合临床评估抗磷脂综合征（APS）','LA positivity indicates antiphospholipid antibodies; assess for antiphospholipid syndrome (APS) in clinical context'),
      T('检查抗心磷脂抗体（aCL）和抗β2糖蛋白I抗体（anti-β2GPI）','Test anticardiolipin (aCL) and anti-β2 glycoprotein I (anti-β2GPI) antibodies'),
      T('12周后复查dRVVT，持续阳性方可确诊APS','Repeat dRVVT after 12 weeks; persistence is required to confirm APS'),
      T('如有血栓史或病理妊娠史，需抗凝治疗（华法林/肝素）','With a history of thrombosis or adverse pregnancy outcomes, anticoagulation (warfarin/heparin) is required')];
  }else if(scene==='borderline'){
    rec=[T('临界结果，建议结合其他LA检测（SCT/aPTT-LA）','Borderline result; combine with other LA assays (SCT/aPTT-LA)'),
      T('检查aCL和anti-β2GPI抗体','Test aCL and anti-β2GPI antibodies'),
      T('12周后复查dRVVT确认','Repeat dRVVT after 12 weeks to confirm'),
      T('暂不需抗凝，但需密切随访','No anticoagulation needed at present, but close follow-up is required')];
  }else if(scene==='factor'){
    rec=[T('提示凝血因子缺乏而非LA','Suggests clotting factor deficiency rather than LA'),
      T('建议检查凝血因子II、V、X水平','Consider testing factors II, V, and X'),
      T('评估维生素K缺乏或肝脏合成功能','Assess vitamin K deficiency and hepatic synthetic function'),
      T('排除口服抗凝药影响','Exclude the effect of oral anticoagulants')];
  }else{
    rec=[T('当前未发现LA证据','No current evidence of LA'),
      T('如临床高度怀疑APS，检查aCL和anti-β2GPI','If APS is strongly suspected, test aCL and anti-β2GPI'),
      T('注意抗凝药（华法林/DOACs）可能干扰dRVVT结果','Note that anticoagulants (warfarin/DOACs) may interfere with dRVVT'),
      T('必要时停药后复查','Repeat after withholding anticoagulation when appropriate')];
  }
  html+='<div class="info-box" style="margin-top:12px;border-left-color:'+conColor+';">'+
    '<strong>'+T('判读结论：','Interpretation: ')+conclusion+'</strong><br><br>'+
    '<strong>'+T('结果解读：','Result details:')+'</strong><br>'+
    conDesc+'<br><br>'+
    '<strong>'+T('临床建议：','Clinical suggestions:')+'</strong><br>'+
    rec.map(function(x,i){return (i+1)+'. '+x;}).join('<br>')+
    '</div>';

  const __g1=html;document.getElementById('res').innerHTML=(typeof __g1==='number'?(isFinite(__g1)?__g1:'—'):String(__g1).replace(/Infinity|NaN/g,'—'));
}
'''
s = s[:start] + new + s[end:]
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('D8277 done')
