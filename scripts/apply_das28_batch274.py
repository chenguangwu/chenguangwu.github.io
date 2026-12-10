# -*- coding: utf-8 -*-
"""第274批：DAS28
- 预设/回放/初始化统一同步标志物标签；切换指标保留各类型已填值、只算一次、不记中间态
- 缺项提示逐项列出（含整体健康评分 GH）
- 明细导出改为「当前评分明细」，历史另设导出；趋势改为实际 DAS28 分值，不再用 0/1 有效性
- 结果建议去掉仅凭单次评分的具体药物/减量指令，改为活动度参考 + 专科评估
标记 DAS28-274
"""
import io

p = 'tools/rheumatology/das28.html'
s = io.open(p, encoding='utf-8').read()


def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)


# A) 去掉内联 onchange，统一在监听器里处理
rep('<select id="marker" onchange="calc()">', '<select id="marker">', 'marker onchange')

# B) 缺项提示逐项列出
rep("if(__rhReq.some(function(k){var e=document.getElementById(k);return !e||String(e.value).trim()==='';})){document.getElementById('result').innerHTML='<p style=\"color:var(--danger)\">⚠ '+(en?'Please enter tender joint count, swollen joint count, and marker value.':'请填写压痛关节数、肿胀关节数与标志物值')+'</p>';return;}",
    "var __rhNames={tjc:['压痛关节数','tender joint count'],sjc:['肿胀关节数','swollen joint count'],gh:['整体健康评分 GH','overall health (GH)'],markerVal:['ESR/CRP 值','ESR/CRP value']};\n"
    "var __rhMiss=__rhReq.filter(function(k){var e=document.getElementById(k);return !e||String(e.value).trim()==='';});\n"
    "if(__rhMiss.length){document.getElementById('result').innerHTML='<p style=\"color:var(--danger)\">⚠ '+(en?('Please enter: '+__rhMiss.map(function(k){return __rhNames[k][1];}).join(', ')):('请填写：'+__rhMiss.map(function(k){return __rhNames[k][0];}).join('、')))+'</p>';return;}",
    'missing fields list')

# C) 结果建议：去具体药物/减量指令
rep("advice=en?'Disease in remission, meeting the T2T treatment target. Maintain the current regimen; consider tapering DMARDs/bDMARDs gradually with regular monitoring.':'病情缓解，达到T2T治疗目标。维持当前治疗方案，可考虑逐步减量DMARDs/bDMARDs，定期监测。';",
    "advice=en?'Remission range on this single assessment. Treatment continuation or tapering is a specialist decision based on sustained remission, prior therapy and risk.':'本次评估处于缓解区间。是否维持或减量需由专科结合持续缓解时间、既往治疗与风险决定。';",
    'advice remission')

rep("advice=en?'Low activity, close to target. Maintain current treatment with continued monitoring to achieve remission.':'低活动度，接近达标。维持当前治疗，持续监测，争取达到临床缓解。';",
    "advice=en?'Low activity on this single assessment. Continue monitoring; treatment changes are decided by the specialist.':'本次评估为低活动度。建议继续监测；治疗调整由专科决定。';",
    'advice low')

rep("advice=en?'Moderate activity, below target. Adjust the regimen: optimize DMARD dose (e.g., methotrexate), consider adding or switching to a bDMARD or JAK inhibitor.':'中等活动度，未达标。需调整治疗方案：优化DMARDs(甲氨蝶呤等)剂量，考虑加用或切换bDMARDs/JAK抑制剂。';",
    "advice=en?'Moderate activity on this single assessment. Treatment adjustment should be individualised by the specialist using baseline scores, treatment history and risk assessment.':'本次评估为中等活动度。是否调整治疗需由专科结合基线评分、治疗史与风险评估个体化决定。';",
    'advice moderate')

rep("advice=en?'High activity requiring active treatment. Intensify combined DMARD therapy; assess indication for starting a bDMARD (TNF inhibitor/IL-6 inhibitor/anti-CD20) or JAK inhibitor.':'高活动度，需积极治疗。强化DMARDs联合治疗，评估启动bDMARDs(TNF抑制剂/IL-6抑制剂/抗CD20)或JAK抑制剂指征。';",
    "advice=en?'High activity on this single assessment. Prompt specialist review is advised; drug choice and dose depend on disease history, prior therapies and risk.':'本次评估为高活动度。建议尽快由专科复评；药物选择与剂量取决于病程、既往治疗与风险。';",
    'advice high')

# C2) 记录当前分值供趋势与明细使用
rep("  das28=Math.round(das28*100)/100;",
    "  das28=Math.round(das28*100)/100;\n  window.__das28Cur={score:das28,level:null,marker:marker,markerVal:markerVal,tjc:tjc,sjc:sjc,gh:gh,formula:formula};",
    'store current')

rep("  var html='<div class=\"stat-grid\">';",
    "  window.__das28Cur.level=level;\n  var html='<div class=\"stat-grid\">';",
    'store level')

# D) 统一标签同步 + 指标切换保留各自已填值
rep("""document.getElementById('marker').addEventListener('change',function(){
  var isEsr=this.value==='esr';
  const __g2=isEsr?'ESR (mm/h)':'CRP (mg/L)';document.getElementById('markerLabel').textContent=(typeof __g2==='number'?(isFinite(__g2)?__g2:'—'):String(__g2).replace(/Infinity|NaN/g,'—'));
  document.getElementById('markerVal').value=isEsr?20:10;
  __das28_skip=true; calc(); __das28_skip=false;
});""",
"""var __das28MarkerMem={esr:'20',crp:'10'},__das28MarkerPrev='esr';
function __das28SyncMarkerLabel(){
  var sel=document.getElementById('marker'), lb=document.getElementById('markerLabel');
  if(!sel||!lb) return;
  lb.textContent=(sel.value==='esr')?'ESR (mm/h)':'CRP (mg/L)';
}
document.getElementById('marker').addEventListener('change',function(){
  var mv=document.getElementById('markerVal');
  __das28MarkerMem[__das28MarkerPrev]=mv.value;
  __das28MarkerPrev=this.value;
  __das28SyncMarkerLabel();
  mv.value=(__das28MarkerMem[this.value]!=null?__das28MarkerMem[this.value]:(this.value==='esr'?'20':'10'));
  __das28_skip=true; calc(); __das28_skip=false;
});""", 'marker change unified')

# E) 历史表：去有效性列，趋势用真实分值
rep("        var head=[en?'Time':'时间'].concat(keys).concat([en?'Verdict':'结论',rk]);",
    "        var head=[en?'Time':'时间'].concat(keys).concat([rk]);", 'history head')

rep("""            var sc=parseFloat(it.d.__tbScore);
            row.push(isFinite(sc)?(sc>=1?(en?'Pass':'通过'):(en?'Fail':'未通过')):'-');
            var r=it.d[rk];row.push(r==null?'':r);""",
"""            var r=it.d[rk];row.push(r==null?'':r);""", 'history rows')

rep("""        var nums=[],labels=[];
        for(var j=arr.length-1;j>=0;j--){
            var v=parseFloat(arr[j].d.__tbScore);
            if(isFinite(v)){nums.push(v);labels.push(__das28Time(arr[j].t));}
        }
        if(nums.length>=2){
            TBKit.chart.line('#das28Chart',{labels:labels,series:[{name:en?'Validity trend':'有效性趋势',data:nums}]});
        }""",
"""        var nums=[],labels=[];
        for(var j=arr.length-1;j>=0;j--){
            var v=parseFloat(arr[j].d.__das28Val);
            if(isFinite(v)){nums.push(v);labels.push(__das28Time(arr[j].t));}
        }
        if(nums.length>=2){
            TBKit.chart.line('#das28Chart',{labels:labels,series:[{name:en?'DAS28 score trend':'DAS28 分值趋势',data:nums}]});
        }""", 'chart trend')

# 记录真实分值
rep("    rec[rk]=res;\n    rec.__tbScore=__das28Score(res);",
    "    rec[rk]=res;\n    rec.__tbScore=__das28Score(res);\n    if(window.__das28Cur&&isFinite(window.__das28Cur.score)) rec.__das28Val=window.__das28Cur.score;",
    'record score')

# F) 导出：当前明细 / 历史
rep("""function __das28Export(){
    if (typeof TBKit === 'undefined') return;
    try{
        var box=document.querySelector('#das28Table');
        if(!box||!box.querySelector('tr')){
            var snap=__das28Snap(); var keys=Object.keys(snap);
            var en=(TBKit.util&&TBKit.util.isEn())?true:false;
            __das28Render(keys,en?'Result':'结果',en);
        }
    }catch(e){}
    try { TBKit.util.exportTable('#das28Table','das28.csv'); } catch(e){}
}""",
"""function __das28Export(){
    if (typeof TBKit === 'undefined') return;
    var cur=window.__das28Cur;
    y:try{
        if(!cur||!isFinite(cur.score)){ alert('请先完成一次有效计算'); break y; }
        var en=(TBKit.util&&TBKit.util.isEn&&TBKit.util.isEn())?true:false;
        var head=[en?'Item':'项目',en?'Value':'数值'];
        var rows=[
            [en?'Marker':'炎症指标',(cur.marker==='esr')?(en?'ESR':'ESR'):(en?'CRP':'CRP')],
            [en?'Marker value':'标志物值',cur.markerVal],
            [en?'Tender joint count':'压痛关节数',cur.tjc],
            [en?'Swollen joint count':'肿胀关节数',cur.sjc],
            [en?'Overall health (GH)':'整体健康评分 GH',cur.gh],
            [en?'DAS28 score':'DAS28 评分',cur.score],
            [en?'Activity level':'活动度',cur.level],
            [en?'Formula':'计算公式',cur.formula]
        ];
        var box=document.getElementById('das28CurrentTable');
        if(!box){box=document.createElement('div');box.id='das28CurrentTable';document.body.appendChild(box);}
        TBKit.matrix.table('#das28CurrentTable',{head:head,rows:rows});
        TBKit.util.exportTable('#das28CurrentTable',en?'das28-current.csv':'das28-当前明细.csv');
    }catch(e){}
}
function __das28ExportHistory(){
    if (typeof TBKit === 'undefined') return;
    try{
        var box=document.querySelector('#das28Table');
        if(!box||!box.querySelector('tr')){
            var snap=__das28Snap(); var keys=Object.keys(snap);
            var en=(TBKit.util&&TBKit.util.isEn())?true:false;
            __das28Render(keys,en?'Result':'结果',en);
        }
    }catch(e){}
    try { TBKit.util.exportTable('#das28Table','das28-history.csv'); } catch(e){}
}""", 'export split')

rep('onclick="__das28Export()">导出明细 CSV</button>',
    'onclick="__das28Export()">导出当前明细 CSV</button><button class="btn" type="button" onclick="__das28ExportHistory()">导出历史 CSV</button>',
    'export buttons')

# G) 预设与初始化同步标签
rep("""  {"label":"ESR·低活动","labelEn":"ESR low","values":{"marker":"esr","markerVal":"15","tjc":"2","sjc":"1","gh":"20"}}],function(){ calc(); });""",
"""  {"label":"ESR·低活动","labelEn":"ESR low","values":{"marker":"esr","markerVal":"15","tjc":"2","sjc":"1","gh":"20"}}],function(){ __das28MarkerPrev=document.getElementById('marker').value; __das28MarkerMem[__das28MarkerPrev]=document.getElementById('markerVal').value; __das28SyncMarkerLabel(); __das28_skip=true; calc(); __das28_skip=false; });""",
    'preset sync')

rep("function __das28Boot(){ try{ __das28Presets(); }catch(e){} }",
    "function __das28Boot(){ try{ __das28SyncMarkerLabel(); __das28Presets(); }catch(e){} }", 'boot sync')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('DAS28-274 done')
