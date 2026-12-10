# -*- coding: utf-8 -*-
"""第271批：SSA/SSB 页
- 卡片1：Ro52 特异性提示只在 Ro52 阳性（ro52/both）时输出；仅 Ro60 阳性不再触发
- 卡片3：动态结果全量中英双语（en 分支），消除英文态大段中文
- 卡片4 相关：评分标签改为「自定义加权分（非分类标准）」，删除「阳性预测值>90% / 特异性>90%」断言（评分模型本身移待裁断）
标记 SSA271
"""
import io

p = 'tools/rheumatology/ssa-ssb.html'
s = io.open(p, encoding='utf-8').read()

start = s.index("  var ssaPos=ssa!=='neg';")
end_marker = "  const __g1=html;document.getElementById('result').innerHTML="
end = s.index(end_marker)

new = r"""  var ssaPos=ssa!=='neg';
  var ssbPos=ssb==='pos';
  var en=(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false;
  function T(zh,eng){return en?eng:zh;}

  // 自定义加权分：仅作提示，非分类标准、非诊断
  var dxList=[];
  var ssScore=0;
  if(ssaPos)ssScore+=3;
  if(ssbPos)ssScore+=3;
  if(ana==='high')ssScore+=1;
  if(rf==='pos')ssScore+=1;
  if(dryeye)ssScore+=2;
  if(salivary)ssScore+=1;

  if(ssaPos&&ssbPos&&dryeye){
    dxList.push({name:T('原发性干燥综合征(pSS)','Primary Sjogren syndrome (pSS)'),prob:T('需重点排查','Priority work-up'),color:'#B91C1C',note:T('SSA+/SSB+ 对 pSS 特异性较高（具体数值随人群与检测方法变化，不能作为个人概率）。建议完善唇腺活检、Schirmer 试验与唾液流率，由风湿科综合判断。','SSA+/SSB+ is fairly specific for pSS (the exact figure depends on population and assay and is not a personal probability). Confirm with labial gland biopsy, Schirmer test and salivary flow, judged by rheumatology.')});
  }else if(ssaPos&&dryeye){
    dxList.push({name:T('原发性干燥综合征(pSS)','Primary Sjogren syndrome (pSS)'),prob:T('可能','Possible'),color:'#92400E',note:T('SSA+ 伴口干眼干，需完善唇腺活检(灶性指数≥1)、Schirmer 试验、唾液流率等进一步评估。','SSA+ with dry mouth/eyes: further assess with labial gland biopsy (focus score ≥1), Schirmer test and salivary flow.')});
  }else if(ssaPos&&!ssbPos){
    dxList.push({name:T('系统性红斑狼疮(SLE)','Systemic lupus erythematosus (SLE)'),prob:T('需排查','Consider work-up'),color:'#1D4ED8',note:T('SSA+/SSB- 模式在 SLE 中常见。建议查抗 dsDNA、抗 Sm 抗体、补体 C3/C4；SCLE 型皮疹与抗 SSA 强相关。','SSA+/SSB- is common in SLE. Check anti-dsDNA, anti-Sm and C3/C4; SCLE rash is strongly associated with anti-SSA.')});
  }

  if((ssa==='ro52'||ssa==='both')&&raynaud){
    dxList.push({name:T('系统性硬化症(SSc)重叠','Systemic sclerosis (SSc) overlap'),prob:T('需排查','Consider work-up'),color:'#8B5CF6',note:T('抗 Ro52 阳性与 SSc-ILD 相关。建议查抗 Scl-70、抗着丝点抗体，完善 HRCT 评估间质性肺病。','Anti-Ro52 is associated with SSc-ILD. Check anti-Scl-70 and anti-centromere antibodies, and consider HRCT for interstitial lung disease.')});
  }

  if(ssaPos&&comp==='low'){
    dxList.push({name:T('SLE 活动可能','Possible active SLE'),prob:T('需排查','Consider work-up'),color:'#B91C1C',note:T('SSA+ 伴补体降低需警惕 SLE。建议查抗 dsDNA 和 24h 尿蛋白。','SSA+ with low complement warrants SLE work-up: anti-dsDNA and 24-hour urine protein.')});
  }

  // 妊娠风险：群体数据，须结合既往新生儿狼疮/CHB 史与专科评估
  var pregnancyRisk='';
  if(pregnancy==='yes'&&ssaPos){
    pregnancyRisk=T(
      '抗SSA阳性妊娠管理（以下为群体层面的常规考虑，不是个人风险预测，具体方案由风湿科与产科共同决定）：\n'+
      '1. 妊娠16-26周每1-2周胎儿超声心动图监测先天性心脏传导阻滞(CHB)\n'+
      '2. 羟氯喹的使用与剂量由专科结合病情决定（观察性研究提示可能降低CHB风险）\n'+
      '3. 群体报道抗SSA+母亲CHB发生率约2%，抗Ro52阳性者风险相对更高；既往有CHB/新生儿狼疮史的妊娠风险更高，需更密切监测\n'+
      '4. 新生儿出生后查血常规和皮疹(新生儿狼疮)\n'+
      '5. 如发现一度/二度房室传导阻滞，处理方案（含是否使用可通过胎盘的药物）由胎儿心脏专科决定\n'+
      '6. 避免使用可能通过胎盘的免疫抑制剂(环磷酰胺/霉酚酸酯)',
      'Anti-SSA positive pregnancy care (population-level considerations, not a personal risk prediction; decisions are made jointly by rheumatology and obstetrics):\n'+
      '1. Fetal echocardiography every 1-2 weeks at 16-26 weeks to monitor congenital heart block (CHB)\n'+
      '2. Hydroxychloroquine use and dose are decided by the specialist (observational data suggest possible CHB risk reduction)\n'+
      '3. Reported population CHB risk in anti-SSA positive mothers is about 2%, higher with anti-Ro52; a history of CHB/neonatal lupus confers higher risk and closer monitoring\n'+
      '4. Check the newborn for cytopenias and rash (neonatal lupus)\n'+
      '5. If first-/second-degree AV block is found, management (including placental-transfer drugs) is decided by fetal cardiology\n'+
      '6. Avoid placental-transfer immunosuppressants (cyclophosphamide/mycophenolate)'
    );
  }

  var html='<div class="stat-grid">';
  html+='<div class="stat-card"><div class="val" style="color:'+(ssaPos?'#B91C1C':'#065F46')+';">'+(ssaPos?'SSA+':'SSA-')+'</div><div class="lbl">'+T('抗SSA/Ro','Anti-SSA/Ro')+'</div></div>';
  html+='<div class="stat-card"><div class="val" style="color:'+(ssbPos?'#B91C1C':'#065F46')+';">'+(ssbPos?'SSB+':'SSB-')+'</div><div class="lbl">'+T('抗SSB/La','Anti-SSB/La')+'</div></div>';
  html+='<div class="stat-card"><div class="val" style="color:'+(ssScore>=5?'#B91C1C':ssScore>=3?'#92400E':'#065F46')+';">'+ssScore+'</div><div class="lbl">'+T('自定义加权分（非分类标准）','Custom weighted score (not a classification criterion)')+'</div></div>';
  html+='</div>';

  // 抗体模式解读
  html+='<div class="ref-card"><h4>'+T('抗体模式解读','Antibody pattern')+'</h4><ul>';
  var ssaText={neg:T('阴性','Negative'),ro60:'Ro60+',ro52:'Ro52+',both:'Ro60+Ro52+'}[ssa];
  html+='<li>'+T('抗SSA/Ro：','Anti-SSA/Ro: ')+ssaText+'</li>';
  html+='<li>'+T('抗SSB/La：','Anti-SSB/La: ')+(ssbPos?T('阳性','Positive'):T('阴性','Negative'))+'</li>';
  if(ssa==='ro52'||ssa==='both'){
    html+='<li>'+T('抗Ro52阳性：与间质性肺病和新生儿狼疮(心脏传导阻滞)关联更强','Anti-Ro52 positive: stronger association with interstitial lung disease and neonatal lupus (heart block)')+'</li>';
  }
  if(ssaPos&&ssbPos){
    html+='<li><strong>'+T('SSA+/SSB+ 模式：对干燥综合征特异性较高，需结合临床与客观检查确认','SSA+/SSB+ pattern: fairly specific for Sjogren syndrome; confirm with clinical and objective tests')+'</strong></li>';
  }else if(ssaPos&&!ssbPos){
    html+='<li><strong>'+T('SSA+/SSB- 模式：SLE 可能性增大，需查 dsDNA/抗 Sm','SSA+/SSB- pattern: higher likelihood of SLE; check dsDNA/anti-Sm')+'</strong></li>';
  }
  html+='</ul></div>';

  // 疾病指向
  if(dxList.length>0){
    html+='<div class="ref-card"><h4>'+T('需排查的疾病','Conditions to evaluate')+'</h4><ul>';
    dxList.forEach(function(d){
      html+='<li><strong style="color:'+d.color+';">'+d.name+'</strong> ('+d.prob+')<br><span style="font-size:12px;color:var(--text-muted);">'+d.note+'</span></li>';
    });
    html+='</ul></div>';
  }

  // 妊娠风险
  if(pregnancyRisk){
    html+='<div class="tip-box tip-error"><strong>'+T('妊娠风险评估','Pregnancy risk assessment')+'</strong><br>'+pregnancyRisk.replace(/\n/g,'<br>')+'</div>';
  }

  // 淋巴瘤筛查
  if(ssaPos&&(salivary||fatigue)){
    html+='<div class="tip-box tip-warn"><strong>'+T('淋巴瘤风险监测','Lymphoma risk monitoring')+'</strong><br>'+T('抗SSA阳性伴唾液腺肿大/持续疲劳，需关注淋巴瘤筛查(群体研究提示风险高于一般人群)。定期查血清Ig、κ/λ轻链、LDH，超声监测唾液腺。出现持续腮腺肿大、淋巴结增大、低补体需警惕MALT淋巴瘤。','Anti-SSA positive with salivary gland enlargement or persistent fatigue warrants lymphoma vigilance (population studies show higher risk than the general population). Monitor serum immunoglobulins, kappa/lambda light chains, LDH and salivary gland ultrasound. Persistent parotid enlargement, lymphadenopathy or low complement should raise concern for MALT lymphoma.')+'</div>';
  }

  // ILD筛查
  if(ssa==='ro52'||ssa==='both'){
    html+='<div class="tip-box tip-info"><strong>'+T('间质性肺病筛查','Interstitial lung disease screening')+'</strong><br>'+T('抗Ro52阳性与间质性肺病(ILD)密切相关。建议完善高分辨率CT(HRCT)和肺功能(DLCO)，即使无症状也建议基线筛查。定期随访有助于早期发现NSIP/UIP型ILD。','Anti-Ro52 is closely associated with interstitial lung disease (ILD). Consider HRCT and pulmonary function (DLCO), including baseline screening when asymptomatic. Regular follow-up helps early detection of NSIP/UIP-pattern ILD.')+'</div>';
  }

"""
s = s[:start] + new + s[end:]

# 守卫提示英文兜底
s = s.replace("<strong>请输入抗SSA、抗SSB、ANA、RF、补体与妊娠状态后再评估临床意义。</strong>",
              "<strong>'+(function(){var e=(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false;return e?'Please select anti-SSA, anti-SSB, ANA, RF, complement and pregnancy status before assessment.':'请输入抗SSA、抗SSB、ANA、RF、补体与妊娠状态后再评估临床意义。';})()+'</strong>", 1)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('SSA271 done')
